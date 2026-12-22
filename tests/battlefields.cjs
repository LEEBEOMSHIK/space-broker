const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const code=['voyage','lander','world-assets','field-environment','surveyor','field-kit','planet','crawler',
  'battlefields','gas-forms','bank-signals','bank-events','bank-swarm','cabin-finish','bank-cabin','gas-defense']
  .map(name=>fs.readFileSync(path.join(__dirname,'..',name+'.js'),'utf8')).join('\n');
const {fields,world,game,events,cabin,voyage,forms}=new Function('Image','SceneGraphics',code+
  '\nreturn {fields:Battlefields,world:PlanetSurface,game:GasDefense,events:BankEvents,cabin:BankCabin,voyage:Voyage,forms:GasForms}')(class{},null);

test('occluded guardians keep the moving edge of each attack and release it after landing',()=>{
  const boss={chief:{final:true},dash:.2,rush:true};
  const weight=(name,t=0,yaw=0)=>forms.attackEmphasis(boss,name,t,yaw);
  assert.equal(weight('regent-husk'),0);
  assert.equal(weight('regent-arm-hot'),1);
  assert.ok(weight('regent-shell')>.7);
  assert.equal(weight('regent-shell',0,Math.PI),0);
  Object.assign(boss,{dash:0,rush:false,slam:.7});
  assert.equal(forms.guardianLift(boss),1);
  const ring=weight('regent-halo-hot');
  assert.ok(weight('regent-arm')>ring);
  boss.slam=.04;
  assert.ok(forms.guardianLift(boss)<.5);
  assert.ok(weight('regent-halo-hot')>ring);
  Object.assign(boss,{slam:0,landedAt:2});
  assert.equal(forms.guardianLift(boss),0);
  assert.ok(weight('regent-arm',2)>weight('regent-arm',2.4));
  assert.equal(weight('regent-halo',2.4),0);
  boss.attack=.1;
  assert.ok(weight('regent-core-hot',3)>.9);
  assert.equal(weight('regent-shell',3),0);
});

test('survey readings require recovery and the local guardian, travel through saves and only leave on victory',()=>{
  const b=game.start(6),s=b.swarm;
  s.leg=1;events.prepare(b);game.begin(b);
  b.bag.quartz=12;
  voyage.survey(b,12);
  assert.equal(s.intel.elapsed,0);
  s.chiefWave=0;s.chief={hp:1};
  voyage.survey(b,12);assert.equal(s.intel.elapsed,0);
  s.chief=null;voyage.survey(b,4);
  const resumed=game.start(6);
  voyage.resumeBattle(resumed,voyage.battleSnapshot(b));
  voyage.survey(resumed,6);
  assert.deepEqual(resumed.swarm.intel.keys,['neve/liquid']);
  resumed.swarm.wave=2;resumed.swarm.chiefWave=2;
  voyage.survey(resumed,12);
  assert.equal(resumed.swarm.intel.keys.length,1);
  resumed.bag.brine=18;voyage.survey(resumed,11);
  assert.equal(voyage.reports(resumed).length,0);
  resumed.mode='lost';assert.equal(voyage.reports(resumed).length,0);
  resumed.mode='won';
  const reports=voyage.reports(resumed);
  assert.deepEqual(reports.map(r=>r.key),['neve/liquid','neve/vent']);
  assert.ok(reports.every(r=>Number.isFinite(r.x)&&Number.isFinite(r.y)));
  assert.equal(reports[0].y,world.creek(12));
});

test('Slo patrol scans after the first reward and 12 samples, even while still roaming',()=>{
  const b=game.start(6),s=b.swarm;
  s.leg=0;
  b.slo={completed:0};
  b.mode='reward';
  b.bag.quartz=9;b.bag.brine=3;
  voyage.survey(b,12);
  assert.equal(s.intel.elapsed,0);
  assert.match(voyage.surveyText(b),/첫 필수 구역.*보상/);
  b.slo.completed=1;b.mode='roam';
  b.bag.brine=2;
  voyage.survey(b,10);
  assert.match(voyage.surveyText(b),/11\/12/);
  b.bag.brine++;
  assert.match(voyage.surveyText(b),/성분 분석 0%/);
  voyage.survey(b,4);
  assert.match(voyage.surveyText(b),/성분 분석 40%/);
  const resumed=game.start(6);
  voyage.resumeBattle(resumed,voyage.battleSnapshot(b));
  voyage.survey(resumed,6);
  assert.deepEqual(resumed.swarm.intel.keys,['slo/liquid']);
  assert.equal(voyage.reportReady(resumed),false);
});

test('landing sites lengthen the survey without changing the standalone reinforcement windows',()=>{
  const windows=leg=>[0,1,2,3].map(wave=>events.duration({wave,leg}));
  assert.deepEqual(windows(undefined),[61,67,74,81]);
  for(const [leg,name] of voyage.route.entries()){
    assert.equal(windows(leg).reduce((a,b)=>a+b,0),339+20*leg,name);
    const b=game.start(6),s=b.swarm;
    s.leg=leg;events.prepare(b);game.begin(b);
    voyage.survey(b,.1);
    assert.equal(voyage.reportReady(b),false);
    b.mode='won';assert.equal(voyage.reportReady(b),leg===3);
  }
});

test('inland terrain replaces the river, intake collision and cover only during its sortie',()=>{
  const creek=world.creek(22);
  const riverHeight=world.height(22,creek);
  assert.ok(riverHeight<0);
  const pipe=world.height(22,16.5)+.48;
  const from=[22,15,pipe],to=[22,18,pipe];
  assert.notEqual(game.coverEnd(from,to),to);
  for(const leg of [1,2,3]){
    const a=fields.forLeg(leg);
    world.setArena(a);
    assert.ok(world.height(22,creek)>0);
    assert.ok(!a.faces.some(f=>f.mat===5));
    const toAtHeight=[22,18,2.6];
    assert.equal(game.coverEnd([22,15,2.6],toAtHeight),toAtHeight);
    for(const o of a.blocks){
      assert.ok(world.solidRock(o.x,o.y,.15));
      const end=[o.x+2,o.y,world.height(o.x,o.y)+.5];
      assert.notEqual(game.coverEnd([o.x-2,o.y,end[2]],end),end);
      const b=game.start(6);
      game.dropResource(b,{...o,type:'brine'});
      assert.ok(!world.solidRock(b.drops[0].x,b.drops[0].y,.25));
    }
    const b=game.start(6);
    game.dropResource(b,{x:22,y:16.5,type:'brine'});
    assert.equal(b.drops[0].y,16.5);
  }
  world.setArena(fields.forLeg(0));
  assert.equal(world.height(22,creek),riverHeight);
  assert.notEqual(game.coverEnd(from,to),to);
});
test('all inland sorties allow ramp exit and keep supplies accessible and entry ranks distant',()=>{
  for(const leg of [1,2,3]){
    const a=fields.forLeg(leg);
    world.setArena(a);
    const b=game.start(6);
    cabin.board(b);b.swarm.leg=leg;events.prepare(b);
    for(let i=0;i<300;i++){
      if(i===75)cabin.use(b);
      if(cabin.step(b,{forward:i<75||i>=140?1:0,side:0,run:false},1/60))break;
    }
    assert.ok(b.cabin.outside);
    assert.equal(b.swarm.cases.length,2);
    for(const c of b.swarm.cases)assert.ok(!world.solidRock(c.x,c.y,.7));
    for(const x of [a.left,26,a.right])for(const y of [a.front,a.back]){
      for(let pack=0;pack<20;pack++)for(const side of [-1,1]){
        const gate=a.entrance({x,y},pack,side,14.2,1.68);
        assert.ok(Math.hypot(gate.x-x,gate.y-y)>=14);
      }
    }
    game.dropResource(b,{x:a.right+4,y:a.back+6,type:'quartz'});
    assert.ok(b.drops[0].y>20.2&&b.drops[0].y<=a.back&&b.drops[0].x<=a.right);
  }
  world.setArena(null);
});

test('each landing saves the same hidden and discovered stores with no duplicate reward',()=>{
  const items=[['heavy','coil'],['prism','moon'],['nova','gravity'],['echo','coil']];
  for(const [leg,pair] of items.entries()){
    world.setArena(fields.forLeg(leg));
    const b=game.start(6);b.swarm.leg=leg;events.prepare(b);game.begin(b);
    const [first,other]=b.swarm.cases;
    assert.deepEqual([first.item,other.item],pair);
    assert.ok(Math.hypot(first.x-other.x,first.y-other.y)>12);
    for(const c of b.swarm.cases)assert.ok(!c.found&&Math.hypot(c.x-26,c.y-7.8)>8);
    Object.assign(b.p,{x:first.x,y:first.y});events.discover(b);
    assert.ok(first.found&&!other.found);
    const restored=game.start(6);
    voyage.resumeBattle(restored,voyage.battleSnapshot(b));events.restoreCaches(restored);
    assert.deepEqual(restored.swarm.cases,b.swarm.cases);
    events.take(restored);events.take(restored);
    assert.equal(restored.swarm.spareCells,16);
    assert.deepEqual(restored.swarm.reserve,[pair[0]]);
  }
  world.setArena(null);
});

test('combat meshes articulate on the canvas path and leave undiscovered caches invisible',()=>{
  world.setArena(fields.forLeg(3));
  const b=game.start(6);
  b.swarm.leg=3;events.prepare(b);game.begin(b);
  const render=()=>{
    const faces=[];
    forms.draw(b,f=>faces.push(f));
    for(const f of faces)for(const p of f.p)assert.ok(p.every(Number.isFinite));
    return faces;
  };
  const bare=render().length;
  b.swarm.cases[0].found=true;
  assert.ok(render().length>bare);
  b.swarm.cases[0].found=false;
  for(const type of ['brine','quartz']){
    const e={type,x:20,y:12,age:2,seed:1.3,yaw:0,stride:.2,small:true};
    b.enemies=[e];
    const a=render();
    e.stride=1.4;b.time+=.3;
    const next=render();
    assert.ok(a.length>bare);
    assert.equal(a.length,next.length);
    assert.ok(a.some((f,i)=>Math.abs(f.p[0][2]-next[i].p[0][2])>.02));
  }
  world.setArena(null);
});

test('gas bodies gather vertically and condense into a lower droplet',()=>{
  const b=game.start(2);
  const e={type:'co2',x:20,y:12,age:2,seed:1.3,yaw:0,recover:0,wet:0};
  b.enemies=[e];
  function top(){
    let z=-Infinity;
    forms.draw(b,f=>{for(const p of f.p)z=Math.max(z,p[2])});
    assert.ok(Number.isFinite(z));
    return z;
  }
  const spread=top();
  e.gather=1;
  assert.ok(top()>spread+.3);
  e.type='steam';
  const vapor=top();
  e.drop=1;
  assert.ok(top()<vapor-.3);
});

test('chiefs have distinct articulated bodies and a fallen crown clears after impact',()=>{
  const b=game.start(6);
  events.prepare(b);game.begin(b);
  function mesh(){
    const faces=[];
    forms.draw(b,f=>faces.push(f));
    for(const f of faces)for(const p of f.p)assert.ok(p.every(Number.isFinite));
    return faces;
  }
  const empty=mesh().length;
  for(const type of ['brine','quartz']){
    const e={type,x:20,y:12,age:2,seed:1.3,yaw:0,stride:.2,recover:0,hp:38};
    b.enemies=[e];
    const normal=mesh();
    e.chief={hp:38,final:false};
    const mid=mesh();
    assert.notEqual(mid.length,normal.length);
    e.attack=.32;
    const windup=mesh();
    assert.notDeepEqual(windup,mid);
  }
  const boss=b.enemies[0];
  boss.type='brine';
  boss.chief.final=true;
  const charging=mesh();
  Object.assign(boss,{hp:19,attack:0,recover:.8});
  assert.notDeepEqual(mesh(),charging);
  boss.splitAt=b.time;
  b.swarm.rupture={x:boss.x,y:boss.y,start:b.time,yaw:0,scale:1.68};
  b.swarm.arrival={...b.swarm.rupture,start:b.time-.6};
  const plates=mesh();
  b.time+=.45;
  const flying=mesh();
  assert.notDeepEqual(plates,flying);
  b.time+=1.6;
  assert.ok(mesh().length<flying.length);
  events.fallen(b,boss);
  b.enemies=[];
  b.time+=.3;
  assert.ok(mesh().length>empty);
  b.time+=1;
  assert.equal(mesh().length,empty);
});
