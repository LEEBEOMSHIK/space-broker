const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {runInThisContext}=require('node:vm');
function load(file,name){
  const source=(name==='SloStride'?readFileSync(join(__dirname,'../assets/motion/slo-gaits.js'),'utf8')+'\n':'')+readFileSync(join(__dirname,'..',file),'utf8');
  return runInThisContext('(()=>{'+source+';return '+name+'})()');
}
const stride=load('assets/motion/slo-stride.js','SloStride');
const cloth=load('assets/eva/cloth.js','SuitCloth');

test('walk and run advance along a planted sole, then lift and transfer support',()=>{
  for(const run of [0,1]){
    const cycle=stride.period(run),speed=stride.speed(run);
    const foot=t=>stride.foot(t,1,run,1);
    const a=foot(.14),b=foot(.21);
    assert.ok(a.contact&&b.contact);
    assert.ok(Math.abs(a.x-b.x-.07*speed*cycle)<1e-6);
    assert.ok(foot(0).roll>0);
    assert.ok(foot(run?.33:.59).roll<0);
    assert.ok(foot(.79).lift>.025);
    for(let i=0;i<120;i++){
      const {feet}=stride.pose(i/120,1,run);
      if(!run)assert.ok(feet.some(f=>f.contact));
      for(const f of feet){
        const bottom=f.z-.116*Math.cos(f.roll)+(f.roll>0?-.074:.192)*Math.sin(f.roll);
        assert.ok(Math.abs(bottom-f.lift)<1e-6);
      }
    }
  }
});

test('captured cycles keep the two sides distinct and join at heel strike',()=>{
  for(const run of [0,1]){
    const frames=Array.from({length:241},(_,i)=>stride.pose(i/240,1,run));
    const range=fn=>Math.max(...frames.map(fn))-Math.min(...frames.map(fn));
    assert.ok(range(p=>p.arms[1].lower)>.75);
    assert.ok(range(p=>p.hipRoll)>.04);
    assert.ok(range(p=>p.feet[1].flex)>.85);
    assert.ok(range(p=>p.bob)>(run?.065:.012));
    assert.ok(frames.some(p=>p.feet.every(f=>!f.contact))===!!run);
    for(let j=0;j<2;j++){
      const first=frames[0].feet[j],last=frames.at(-1).feet[j];
      for(const key of ['x','y','z','roll','upper','lower','flex']){
        assert.ok(Math.abs(first[key]-last[key])<1e-6);
        for(let i=1;i<frames.length;i++){
          const change=Math.abs(frames[i].feet[j][key]-frames[i-1].feet[j][key]);
          assert.ok(change<(key==='x'||key==='z'?.02:.105),key+' '+change);
        }
      }
    }
  }
});

test('walking into a jog preserves a continuous phase at different refresh rates',()=>{
  const end=[];
  for(const hz of [30,60,120]){
    const actor=stride.create();
    let prev=actor.tick(0,0);
    for(let i=0;i<hz*4;i++){
      const next=actor.tick(1/hz,i<hz*2?1:2);
      assert.ok((next.phase-prev.phase+1)%1<.05);
      assert.ok(next.feet.every(f=>Number.isFinite(f.x+f.y+f.z)));
      prev=next;
    }
    end.push(prev.position[0]);
  }
  assert.ok(Math.max(...end)-Math.min(...end)<.05);
});

test('a running turn bends the path, braking brings both boots to rest',()=>{
  const m=stride.create();
  function advance(n,mode){
    let f;for(let i=0;i<n;i++)f=m.tick(1/120,mode);return f;
  }
  const straight=advance(150,2);
  m.turn();
  const middle=advance(31,2),out=advance(55,2);
  assert.ok(middle.turn>.95&&middle.yaw>0&&middle.yaw<Math.PI/2);
  assert.ok(out.position[1]>straight.position[1]+1.2);
  assert.ok(Math.abs(out.yaw-Math.PI/2)<.001);
  m.stop();
  const brace=advance(17,0),pause=advance(18,0),rest=advance(150,0);
  assert.ok(brace.brake>.95&&brace.position[1]>out.position[1]);
  assert.deepEqual(pause.position,rest.position);
  assert.ok(rest.feet.every(f=>Math.abs(f.z-.116)<.0001));
});

test('the jacket retains momentum after braking, stays above the belt, and then settles',()=>{
  const solver=cloth.create(),identity=v=>v;
  const rows=[];
  for(let i=0;i<=48;i++){
    const x=Math.min(12,i)*.135;
    const offsets=solver.begin(i/24,1,[x,0,0]).solve('body',1,identity,identity,()=>0);
    const belly=offsets[13*offsets.cols];
    rows.push(belly);
    assert.ok(offsets.every(v=>v.every(Number.isFinite)));
    for(let j=0;j<=18;j++){
      const z=1.36-j*.019+offsets[j*offsets.cols][2];
      assert.ok(z>=1.014-1e-5);
      if(j>0){
        const above=1.36-(j-1)*.019+offsets[(j-1)*offsets.cols][2];
        assert.ok(above>z,'the zipper rows should not turn inside out');
      }
    }
  }
  const dist=(i,j)=>Math.hypot(...rows[i].slice(0,3).map((x,k)=>x-rows[j][k]));
  assert.ok(dist(13,12)>.009);
  assert.ok(dist(48,47)<.001);
});
