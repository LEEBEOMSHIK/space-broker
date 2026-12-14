const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {runInThisContext}=require('node:vm');
const cloth=runInThisContext('(()=>{'+readFileSync(join(__dirname,'../assets/eva/cloth.js'),'utf8')+';return SuitCloth})()');
const identity=p=>p;
const step=(state,i,x=0,level=1)=>state.begin(i/24,level,[x,0,0]).solve('leg',1,identity,identity,()=>0);

test('the cuff stays pinned, the free panel coasts past a stop, rebounds and settles',()=>{
  const solver=cloth.create(),samples=[];
  for(let i=0;i<=66;i++){
    const nodes=step(solver,i,.044*Math.min(12,Math.max(0,i-12)));
    assert.deepEqual(nodes.at(-1).slice(0,3),[0,0,0]);
    samples.push(nodes[16*12][0]);
  }
  assert.ok(samples[25]>samples[24]+.01);
  assert.ok(samples[27]<samples[24]-.004);
  assert.ok(Math.abs(samples[65]-samples[66])<.0001);
  assert.ok(Math.abs(samples[66]-samples[12])<.001);
});

test('a moving boot collar pushes the lower garment out of its collision volume',()=>{
  const solver=cloth.create();
  const boot=([x,y,z])=>[x+.064,y,z+.084];
  const run=(i,foot)=>solver.begin(i/60,1).solve('leg',1,identity,identity,()=>0,foot);
  for(let i=0;i<5;i++)run(i,identity);
  const nodes=run(5,boot);
  assert.ok(solver.contacts>0);
  const [x,y,z]=nodes[17*12];
  assert.ok(Math.hypot(x+.091-.064,y,z-.679+.700)>=.093-1e-7);
  assert.ok(x>.052);
});

test('stage changes, time discontinuities and teleporting do not carry over momentum',()=>{
  const solver=cloth.create();
  step(solver,0);
  step(solver,1,.055);
  assert.deepEqual(step(solver,2,.06,4),step(cloth.create(),2,.06,4));
  assert.deepEqual(step(solver,3,25,4),step(cloth.create(),3,25,4));
  assert.deepEqual(step(solver,44,25,4),step(cloth.create(),44,25,4));
});

test('duplicate seam vertices deform identically and hardware outside the grid stays rigid',()=>{
  const mesh={points:[[.10,0,-.62],[.1,0,-.62],[0,0,-.85]]};
  const map=cloth.bind(mesh,'leg'),solver=cloth.create();
  const p=mesh.points.map(a=>a.slice()),n=p.map(()=>[1,0,0]);
  cloth.deform(map,step(solver,0),p,n);
  assert.deepEqual(p[0],p[1]);
  assert.deepEqual(n[0],n[1]);
  assert.ok(p[0][0]>.11);
  assert.deepEqual(p[2],mesh.points[2]);
});
