const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {runInNewContext}=require('node:vm');
const source=['assets/motion/slo-takes.js','assets/motion/slo-actions.js','assets/motion/slo-suit.js',
  'assets/motion/slo-layers.js','surveyor.js'].map(file=>readFileSync(join(__dirname,'..',file),'utf8')).join('\n');
function load(storage){
  return runInNewContext(source+'\n;({layers:SuitLayers,rig:Surveyor})',{localStorage:storage});
}
test('suit selection survives a reload, rejects unknown stages and tolerates blocked storage',()=>{
  let choice='2';
  const storage={getItem:()=>choice,setItem:(_,v)=>choice=v};
  const {layers}=load(storage);
  assert.equal(layers.stage,2);
  layers.wear(5);layers.wear(6);
  assert.equal(load(storage).layers.stage,5);
  const offline=load({getItem(){throw Error()},setItem(){throw Error()}}).layers;
  assert.equal(offline.stage,1);
  offline.wear(3);assert.equal(offline.stage,3);
});
test('all five suit meshes follow both walk and field poses without changing the grip',()=>{
 const {layers,rig}=load();
 const counts=new Set();
 let grip;
 for(let stage=1;stage<=5;stage++){
  layers.wear(stage);
  const walk={fitting:true,clock:1,gait:1,stride:1.2,speed:4.8,facing:0};
  const field={gasBattle:{swarm:{},time:1},facing:0};
  const kit={tool:0,fx:{variant:'gravity',tool:0,life:.64,duration:1}};
  for(const [g,k] of [[walk,{tool:-1}],[field,kit]]){
   const faces=[];rig.model(faces,[0,0,0],g,k,false,0);
   assert.ok(faces.every(f=>f.p.every(p=>p.every(Number.isFinite))));
   const fins=faces.filter(f=>f.mat===8.94);
   assert.equal(fins.length>0,stage>=4);
   if(g===walk)counts.add(faces.length);
  }
  const palm=rig.mount(field,kit).grip;
  grip??=palm;
  assert.deepEqual(palm,grip);
 }
 assert.equal(counts.size,5);
});

test('fitting pose plants both boots and preserves helmet height under the sensor vanes',()=>{
  const {rig}=load();
  for(let stage=1;stage<=5;stage++){
    const faces=[];
    rig.model(faces,[0,0,0],{suitStage:stage,fitting:true,clock:1,stride:0,gait:0,speed:0,facing:0},{tool:-1},false,0);
    const feet=new Set();
    let crown=0;
    for(const {p,mat} of faces)for(const [,y,z] of p){
      assert.ok(z>=-.002);
      if(z<.006)feet.add(Math.sign(y));
      if(mat===8.6)crown=Math.max(z,crown);
    }
    assert.equal(feet.size,2);
    assert.ok(crown>1.83 && crown<1.89);
  }
});
