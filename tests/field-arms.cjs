const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const glb=fs.readFileSync(require.resolve('../assets/eva/field-arms.glb'));
const scripts=['slo-carrier-model','personal-models','personal-rig','assets/eva/field-arms']
  .map(n=>fs.readFileSync(require.resolve('../'+n+'.js'),'utf8')).join('\n');
const {arms,models,rig}=vm.runInNewContext(scripts+';({arms:FieldArms,models:PersonalModels,rig:PersonalRig})',{
  URLSearchParams,location:{search:''},TextDecoder,console,
  fetch:async()=>({ok:true,arrayBuffer:()=>glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.length)})
});
const at=(x,y,z)=>[x,y,z],world=p=>p;
test('Raon pistols keep both grips fixed while only the firing slide recoils',async()=>{
  await arms.loading;
  const personal={shots:[],firedAt:{1:1}},swarm={personal,crew:{major:'rush'}};
  const extent=(m,d)=>Math.max(...m.p.map(v=>v[d]))-Math.min(...m.p.map(v=>v[d]));
  function sample(time){
    const list=[];
    models.draw({g:{gasBattle:{time,swarm}},k:{tool:1},at,other:(x,y,z)=>[x,y+1,z],world,list});
    const [frame]=list.eva;
    assert.ok(extent(frame,0)<.31&&extent(frame,1)<.09);
    return list.eva.map(m=>m.p[0][0]);
  }
  const rest=sample(.95),peak=sample(1.022);
  assert.ok(Math.abs(rest[2]-peak[2]-.032)<1e-5);
  for(const i of [0,1,3])assert.equal(rest[i],peak[i]);
  assert.deepEqual(sample(1.18),rest);
  assert.ok(rig.response(personal,1.035,1).press>.95);
  assert.equal(rig.response(personal,1.035,-1).press,0);
});
function draw(major,tool,phase=.5,shots=[]){
  const list=[];
  const g={gasBattle:{time:3,swarm:{crew:{major},personal:{shots,rotor:2}}}};
  models.draw({g,k:{tool,fx:{duration:1,life:1-phase}},at,other:(x,y,z)=>[x,y+1,z],world,list});
  return list.eva||[];
}
function check(mesh){
  const {p,n,wear,batches}=mesh;
  assert.equal(wear.length,p.length);
  assert.ok(wear.every(v=>v>=4&&v<=5));
  assert.ok(n.every(v=>v.every(Number.isFinite)));
  assert.ok(p.every(v=>v.every(x=>Number.isFinite(x)&&Math.abs(x)<4)));
  assert.ok(batches.every(b=>b.indices.length%3===0&&b.indices.every(i=>i<p.length)));
}
test('All sixteen weapons render their Blender assemblies through the live weapon mount',async()=>{
  await arms.loading;
  assert.ok(arms.ready);
  for(const id of Object.keys(models.colors))for(const tool of [0,1]){
    const output=draw(id,tool);
    assert.ok(output.length);
    output.forEach(check);
    if(id==='rush')assert.ok(Math.abs(output[1].p[0][1]-output[0].p[0][1]-1)<1e-5);
  }
  assert.equal(draw('time',1,.5,[{kind:'disc'}]).length,0);
  const pivot=draw('well',1)[1].p.map(v=>v[0]);
  assert.ok(Math.abs((Math.max(...pivot)+Math.min(...pivot))/2-.616)<.01);
  const tip=t=>Math.max(...draw('bot',0,t).at(-1).p.map(v=>v[0]));
  assert.ok(Math.abs(tip(.4)-tip(0)-1.48)<.001);
});
test('Glove interpolation preserves fingers, with isolated trigger travel',async()=>{
  await arms.loading;
  function pose(trigger,amount){
    const list=[];
    arms.glove(list,world,{grasp:{trigger,loose:amount},frame:at},'rush',amount/2,1);
    check(list.eva[0]);
    return list.eva[0].p.map(v=>v.slice());
  }
  for(const trigger of [true,false]){
    const rest=pose(trigger,0),middle=pose(trigger,.5),end=pose(trigger,1);
    let moved=0,max=0;
    rest.forEach((p,i)=>{
      const delta=Math.hypot(...p.map((x,j)=>x-end[i][j]));
      if(delta>.0001)moved++;
      max=Math.max(max,delta);
      assert.ok(p.every((x,j)=>Math.abs(middle[i][j]-(x+end[i][j])/2)<1e-6));
    });
    assert.ok(moved>60);
    if(trigger)assert.ok(max>.009&&max<.018,'index travel '+max);
    else assert.ok(max>.07&&max<.17,'opening travel '+max);
  }
});

test('Raon trigger curls independently of the supporting fingers and wrist guard',async()=>{
  await arms.loading;
  function sample(press,sign){
    const list=[];
    const chain={press,grasp:{trigger:true},frame:at,shoulder:[.01,.08,-.73],
      elbow:[-.047,.05,-.408],wrist:[0,.028,-.127],palmHeel:[0,.028,-.043]};
    arms.glove(list,world,chain,'rush',0,sign);
    assert.equal(list.eva.length,5);
    list.eva.forEach(check);
    return list.eva.map(part=>part.p.map(p=>p.slice()));
  }
  for(const side of [1,-1]){
    const rest=sample(0,side),pulled=sample(1,side);
    assert.deepEqual(rest.slice(1),pulled.slice(1));
    const travel=rest[0].map((p,i)=>p[2]-pulled[0][i][2]);
    assert.ok(Math.max(...travel)>.009&&Math.max(...travel)<.016);
    assert.ok(travel.some(v=>Math.abs(v)<.0001));
  }
});

test('Melee contact slows the pose locally then rejoins the clock before a second cut',()=>{
  const fx={duration:.78,bite:{time:1,duration:.039,phase:.31}};
  for(const t of [0,.02,.04,.08,.12,.2]){
    const clock=.31+t/fx.duration;
    fx.life=(1-clock)*fx.duration;
    const pose=rig.phase(fx,1+t);
    assert.ok(pose>=.31-1e-8&&pose<=clock+1e-8);
    if(t===.02)assert.ok(pose<.315);
    if(t>=.12)assert.ok(Math.abs(pose-clock)<1e-8);
    assert.ok(Math.abs(rig.phase({...fx,bite:null},1+t)-clock)<1e-8);
  }
});
test('Gravity chain hangs below the handle at rest, extends on impact and cannot stretch',()=>{
  for(let j=0;j<=100;j++){
    const rope=rig.flail(j/100,j/100,{});
    for(let i=1;i<rope.length;i++){
      const length=Math.hypot(...rope[i].map((x,k)=>x-rope[i-1][k]));
      assert.ok(Math.abs(length-.89/8)<1e-7);
    }
    if(j===0)assert.ok(rope.at(-1)[2]<-.78);
    if(j===60)assert.ok(rope.at(-1)[0]>1.42);
  }
});
test('Pincers close before retraction, vine and ram return to idle',()=>{
  const open=rig.claw(.24),closed=rig.claw(.4);
  assert.ok(open.spread>.9&&closed.spread<0&&closed.travel>1.47);
  assert.equal(rig.claw(1).travel,0);
  assert.equal(rig.piston(.597),.16);
  assert.equal(rig.piston(1),0);
  const start=rig.lash(1,0),end=rig.lash(1,1);
  assert.ok(rig.lash(1,.51)[0]>2.9);
  assert.ok(start.every((v,i)=>Math.abs(v-end[i])<1e-6));
});
