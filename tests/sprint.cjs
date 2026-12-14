const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {runInThisContext}=require('node:vm');
const files=['slo-gaits','slo-sprint-takes','slo-sprint','slo-stride'];
const source=files.map(f=>readFileSync(join(__dirname,'../assets/motion',f+'.js'),'utf8')).join('\n');
const {SloSprint,SloStride}=runInThisContext('(()=>{'+source+';return {SloSprint,SloStride}})()');
function advance(actor,seconds,mode,hz=120){
  return Array.from({length:Math.round(seconds*hz)},()=>actor.tick(1/hz,mode));
}
test('sprint accelerates into a repeating faster gait with airborne steps',()=>{
  const m=SloStride.create();
  const launch=advance(m,1.5,3);
  const sprint=advance(m,1,3);
  assert.equal(launch[0].action,'start');
  assert.ok(sprint.every(s=>s.action==='sprint'));
  assert.ok(SloSprint.speed>SloStride.speed(1)*1.8);
  assert.ok(Math.abs(sprint.at(-1).position[0]-launch.at(-1).position[0]-SloSprint.speed)<.01);
  assert.ok(sprint.some(s=>s.feet.every(f=>f.lift>.025)));
  for(const s of sprint){
    assert.ok(s.feet.every(f=>Math.abs(f.yaw)<.3));
    assert.ok(s.arms.every(a=>[...a.upperVec,...a.foreVec].every(Number.isFinite)));
  }
});
test('the mirrored step does not repeat the launch pitch at each foot strike',()=>{
  const m=SloStride.create();
  advance(m,2,3);
  const run=advance(m,1,3,60);
  const lean=run.map(s=>s.lean);
  assert.ok(Math.max(...lean)-Math.min(...lean)<.065);
  for(let i=1;i<run.length;i++){
    assert.ok(Math.abs(run[i].lean-run[i-1].lean)<.012);
    assert.ok(Math.abs(run[i].bob-run[i-1].bob)<.01);
  }
  assert.ok(run.some(s=>s.hipRoll>.07)&&run.some(s=>s.hipRoll<-.07));
});
test('braking stays forward and settles over both feet from either lead leg',()=>{
  for(const frame of [0,5,10,15,19,24,29,34]){
    const m=SloStride.create();
    const begin=advance(m,3+frame/60,3).at(-1);
    m.stop();
    const stop=advance(m,4,0);
    const reach=s=>Math.max(...s.arms.map(a=>Math.abs(a.upperVec?.[1]||0)));
    assert.ok(stop.some(s=>s.action==='stop'&&s.bob<-.15));
    assert.ok(stop.every(s=>reach(s)<.4));
    assert.ok(stop.every(s=>Math.abs(s.yaw-begin.yaw)<.09));
    assert.ok(stop.every(s=>Math.abs(s.sideLean||0)<.1));
    const distance=stop.at(-1).position[0]-begin.position[0];
    assert.ok(distance>.55&&distance<.65);
    assert.deepEqual(stop.at(-1).position,stop[29].position);
    assert.equal(stop.at(-1).gait,0);
    assert.ok(stop.at(-1).feet.every(f=>f.contact));
  }
});
test('one locked heel arrests the sprint before the chest finishes pitching forward',()=>{
  for(const hz of [30,60,120]){
    const m=SloStride.create();
    advance(m,3,3,hz);
    m.stop();
    const states=advance(m,1.3,0,hz);
    const at=t=>states[Math.ceil(hz*t)-1];
    const hit=at(.1),lead=hit.feet[0].x>hit.feet[1].x?0:1;
    const heel=s=>{
      const f=s.feet[lead];
      return s.position[0]+f.x-.074*Math.cos(f.roll)+.116*Math.sin(f.roll);
    };
    for(const s of states.slice(Math.ceil(hz*.1)-1,Math.floor(hz*.52))){
      assert.ok(s.feet[lead].contact);
      assert.ok(Math.abs(heel(s)-heel(hit))<.001);
    }
    assert.deepEqual(at(.25).position,at(1.3).position);
    assert.ok(at(.3).lean>hit.lean+.3);
    assert.ok(at(.3).feet.every(f=>f.contact));
    assert.ok(at(.7).bob>-.03);
  }
});
test('mirrored 90 degree cuts follow the recorded bend and resume sprinting',()=>{
  for(const hz of [30,60,120]){
    const m=SloStride.create();
    advance(m,2.6,3,hz);
    for(const end of [Math.PI/2,0]){
      m.turn();
      const cut=advance(m,2,3,hz);
      assert.ok(cut.some(s=>s.action==='cut'&&s.yaw>.35&&s.yaw<1.24));
      assert.equal(cut.at(-1).action,'sprint');
      assert.ok(Math.abs(cut.at(-1).yaw-end)<.002);
      for(let i=1;i<cut.length;i++){
        const a=cut[i-1],b=cut[i];
        assert.ok(Math.hypot(b.position[0]-a.position[0],b.position[1]-a.position[1])<6/hz);
        assert.ok(Math.abs(b.yaw-a.yaw)<7/hz);
      }
    }
  }
});
test('field input drives the captured pose without overriding collisions or combat',()=>{
  const g={speed:8,yaw:0,jump:0,vx:8,vy:0,facing:0};
  for(let i=0;i<60;i++)SloSprint.field(g,1/60,1,0,true);
  assert.equal(SloSprint.player(g).action,'sprint');
  SloSprint.field(g,1/60,0,1,true);
  assert.equal(SloSprint.player(g).action,'cut');
  SloSprint.field(g,1/60,0,0,false);
  assert.equal(SloSprint.player(g).action,'stop');
  assert.equal(g.vx,8);assert.equal(g.facing,0);
  g.gasBattle={swarm:true};
  SloSprint.field(g,1/60,1,0,true);
  assert.equal(SloSprint.player(g),undefined);
});
test('field braking plants both feet and releases the pose even if input resumes early',()=>{
  for(const resume of [false,true]){
    const g={speed:8,yaw:0,jump:0};
    for(let i=0;i<60;i++)SloSprint.field(g,1/60,1,0,true);
    for(let i=0;i<18;i++){
      g.speed*=Math.exp(-11/60);
      SloSprint.field(g,1/60,0,0,false);
    }
    const {pose}=SloSprint.player(g);
    assert.ok(pose.bob<-.15&&pose.feet.every(f=>f.contact));
    if(resume)SloSprint.field(g,1/60,1,0,true);
    else for(let i=0;i<60;i++)SloSprint.field(g,1/60,0,0,false);
    assert.equal(SloSprint.player(g),undefined);
  }
});
test('river bank cuts follow real velocity without an initial turn the wrong way',()=>{
  const src=['world-assets.js','river-village.js','planet.js'].map(file=>
    readFileSync(join(__dirname,'..',file),'utf8')).join('\n');
  const surface=require('node:vm').runInNewContext(src+';PlanetSurface',
    {Image:class{},SceneGraphics:null,SloStride,SloSprint});
  for(const hz of [30,60,120])for(const sign of [-1,1]){
    const p={x:23,y:27},g=surface.start(),home={x:8,y:10};
    g.yaw=-Math.PI/2;g.facing=Math.PI;
    for(let i=0;i<Math.round(hz*71/30);i++)surface.walk(g,p,1/hz,0,-1,true,home,1,true);
    assert.ok(g.speed>6);
    let previous=0;
    for(let i=0;i<hz*.55;i++){
      surface.walk(g,p,1/hz,sign,0,true,home,1,true);
      const s=SloSprint.player(g);
      if(i<hz*.4)assert.equal(s.action,'cut');
      if(i>=hz*.5){
        assert.equal(s.action,'sprint');
        assert.equal(s.pose.turn,0);
        assert.ok(Math.abs(s.pose.sideLean)<.05);
      }
      const angle=sign*(g.facing+s.offset*s.blend-Math.PI);
      assert.ok(angle>=previous-.005&&angle<=Math.PI/2+.005);
      previous=angle;
    }
    assert.ok(previous>1.35);
  }
});

test('loaded hand follows the sprint instead of the legacy clock and the outside boot plants',()=>{
  const source=['world-assets.js','river-village.js','field-environment.js','field-kit.js','surveyor.js','planet.js']
    .map(file=>readFileSync(join(__dirname,'..',file),'utf8')).join('\n');
  const {surface,rig}=require('node:vm').runInNewContext(source+';({surface:PlanetSurface,rig:Surveyor})',
    {Image:class{},SceneGraphics:null,SloStride,SloSprint});
  const g=surface.start(),p={x:23,y:27},home={x:8,y:10};
  g.yaw=-Math.PI/2;g.facing=Math.PI;
  const contact=[],tips=[],hands=[];
  for(let i=0;i<125;i++){
    surface.walk(g,p,1/30,i>=71?-1:0,i<71?-1:0,true,home,1,true);
    if(i<10)continue;
    const s=SloSprint.player(g),state={...g,surfaceStep:s.pose},kit={tool:0};
    const {arm,at,grip}=rig.mount(state,kit);
    assert.deepEqual(at(.85),rig.mount({...state,stride:g.stride+1.5},kit).at(.85));
    assert.ok(Math.hypot(...grip.map((v,j)=>v-arm.frame(0,-.036,0)[j]))<1e-6);
    if(i<71){tips.push(at(.85)[2]);hands.push(grip[0])}
    if(i>=70&&i<=73){
      const yaw=g.facing+s.offset,f=s.pose.feet[1];
      assert.ok(f.contact);
      contact.push([p.x+Math.cos(yaw)*f.x-Math.sin(yaw)*f.y,p.y+Math.sin(yaw)*f.x+Math.cos(yaw)*f.y]);
    }
  }
  assert.ok(Math.max(...tips)-Math.min(...tips)<.09);
  assert.ok(Math.max(...hands)-Math.min(...hands)>.09);
  for(const [x,y] of contact)assert.ok(Math.hypot(x-contact[0][0],y-contact[0][1])<.01);
});

test('two-handed field carries keep both gloves attached through sprint, cut and stop',()=>{
  const src=['world-assets.js','field-environment.js','field-kit.js','surveyor.js','planet.js']
    .map(file=>readFileSync(join(__dirname,'..',file),'utf8')).join('\n');
  const {surface,rig}=require('node:vm').runInNewContext(src+';({surface:PlanetSurface,rig:Surveyor})',
    {Image:class{},SceneGraphics:null,SloStride,SloSprint});
  const gap=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
  for(const sign of [-1,1]){
    const p={x:23,y:27},g=surface.start(),home={x:8,y:10};
    g.yaw=-Math.PI/2;g.facing=Math.PI;g.tilt=.31;
    let peak=0,delayed=0;
    for(let i=0;i<148;i++){
      surface.walk(g,p,1/30,i>=71&&i<118?sign:0,i<71?-1:0,i<118,home);
      const state=SloSprint.player(g);
      if(!state)continue;
      const base=SloStride.pose(g.footPhase,Math.min(1,g.speed/4.8),Math.max(0,(g.speed-4.8)/3.2));
      const step=SloSprint.blend(base,state.pose,state.blend);
      peak=Math.max(peak,Math.abs(step.turn));
      delayed=Math.max(delayed,Math.abs(step.turn-step.carryTurn));
      for(const ranged of ['pulse','scatter','lance','hush']){
        const kit={tool:1,ranged},actor={...g,surfaceStep:step};
        const m=rig.mount(actor,kit);
        for(const a of [m.arm,m.support]){
          assert.ok(gap(a.palmHeel,a.frame(-.045,.012,-.022))<1e-6);
          assert.ok(Math.abs(gap(a.shoulder,a.elbow)-.365)<1e-6);
          assert.ok(Math.abs(gap(a.elbow,a.palmHeel)-.397)<1e-6);
        }
        assert.ok(Math.abs(gap(m.at(0),m.at(1))-1)<1e-6);
        assert.deepEqual(m.grip,rig.mount({...actor,stride:100},kit).grip);
      }
    }
    assert.ok(peak>.5&&delayed>.15);
  }
});
