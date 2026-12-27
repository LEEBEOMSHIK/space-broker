const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {runInNewContext}=require('node:vm');

const source=['assets/geology/slo-geology','world-assets','slo-settlement','river-village','planet']
  .map(f=>readFileSync(join(__dirname,'..',f+'.js'),'utf8')).join('\n');
const {camp,planet,village}=runInNewContext(source+';({camp:SloSettlement,planet:PlanetSurface,village:RiverVillage})',
  {Image:class {},SceneGraphics:null});
const rocks=planet.pedestrianRocks(23,14,10);
const stone=rocks.find(o=>Math.hypot(o.x-22.85,o.y-13.73)<.01);

test('the recovered filter serves the west shelter without interrupting the existing tap',()=>{
  const run=camp.create(rocks),pilot={x:22,y:3},workers=run.people.slice(0,2);
  const used=new Set(),served=new Set();
  let stream=false;
  for(let i=0;i<55*24;i++){
    const ready=i>=18*24;
    run.step(1/24,pilot,planet.walkable,ready);
    const filling=workers.filter(a=>a.mode==='fill');
    assert.equal(new Set(filling.map(a=>a.source)).size,filling.length);
    for(const a of workers){
      assert.ok(!camp.occupied(a.x,a.y,a.r));
      if(!ready)assert.notEqual(a.source,camp.west);
      if(a.mode==='pour'&&ready)served.add(a.target);
      if(a.mode!=='fill')continue;
      if(ready)used.add(a.source);
      if(a.source===camp.west&&a.water>.4&&a.water<.6){
        village.campLife(i/24,planet.landingHeight,(id,pos,size)=>{
          if(id==='water'&&pos[0]<18&&size[0]>.08&&size[1]<.05)stream=true;
        },null,run.people);
      }
    }
  }
  assert.deepEqual(used,new Set([camp.west,camp.pump]));
  assert.deepEqual(served,new Set([0,1]));
  assert.ok(stream);
});

test('two empty pails can fill concurrently only after the west intake opens',()=>{
  for(const ready of [false,true]){
    const run=camp.create(rocks),[a,b]=run.people,pilot={x:22,y:3};
    Object.assign(a,{x:24.49,y:12,yaw:-3.03});
    Object.assign(b,{x:17.52,y:13.08,yaw:2.82,mode:'seek',water:0});
    run.step(.8,pilot,planet.walkable,ready);
    assert.equal(a.mode,'fill');
    assert.equal(a.source,camp.pump);
    assert.equal(b.mode==='fill',ready);
    assert.equal(b.water>0,ready);
    if(ready)assert.equal(b.source,camp.west);
  }
});

test('the visible rock between the pump and the shelter is included below the cover cutoff',()=>{
  assert.ok(stone&&stone.h>.72&&stone.r>.55);
  assert.ok(!planet.nearbyRocks(stone.x,stone.y,.01).length);
});

test('both carriers finish deliveries without crossing rocks, posts, buildings or each other',()=>{
  for(const dt of [1/24,.05,.25]){
    const run=camp.create(rocks),workers=run.people.slice(0,2),deliveries=[0,0];
    let past=false,back=false;
    for(let i=0;i<60/dt;i++){
      const before=workers.map(a=>a.mode);
      run.step(dt,{x:27.3,y:13.23},planet.walkable);
      for(const [k,a] of workers.entries()){
        if(a.mode==='pour'&&before[k]!=='pour')deliveries[k]++;
        assert.ok(!camp.occupied(a.x,a.y,a.r));
        for(const o of rocks)assert.ok(Math.hypot(a.x-o.x,a.y-o.y)>=a.r+o.r);
      }
      const [a,b]=workers;
      assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=a.r+b.r);
      if(a.mode==='deliver'&&a.water===1&&a.y>stone.y+.4)past=true;
      if(past&&a.mode==='seek'&&!a.water&&a.y<stone.y-.4)back=true;
    }
    assert.ok(past&&back&&deliveries.every(n=>n>=2),JSON.stringify({dt,deliveries,past,back}));
  }
});

test('actual swinging buckets fit inside the pedestrian collision radius, including the pour',()=>{
  const run=camp.create(rocks);
  let owner;
  for(let i=0;i<300;i++){
    run.step(1/24,{x:27.3,y:13.23},planet.walkable);
    village.campLife(i/24,planet.landingHeight,(name,pos,size,pitch,yaw)=>{
      if(name==='carrier'||name==='heru')owner=run.people.find(a=>a.name===name);
      if(name!=='pail')return;
      if(owner.parked&&!owner.handling){
        const {x,y}=owner.parked.spot;
        assert.ok(Math.hypot(pos[0]-x,pos[1]-y)<1e-6);
        assert.ok(Math.abs(pos[2]-planet.landingHeight(x,y))<.01);
        return;
      }
      for(const face of village.model(name))for(const [x,y,z] of face.p){
        const forward=x*Math.cos(pitch)-z*Math.sin(pitch);
        const dx=pos[0]-owner.x+forward*Math.cos(yaw)-y*Math.sin(yaw);
        const dy=pos[1]-owner.y+forward*Math.sin(yaw)+y*Math.cos(yaw);
        assert.ok(Math.hypot(dx,dy)<=owner.r);
      }
    },null,run.people);
  }
});

test('a player walking into the delivery route is given room without blocking the delivery',()=>{
  for(const dt of [1/24,.05]){
    const run=camp.create(rocks),a=run.heru,pilot={x:22.65,y:7.7};
    Object.assign(a,{x:18.35,y:9.24,mode:'deliver',target:1,water:1});
    let yielded=false,passed=false;
    for(let t=0;t<20&&a.mode!=='pour';t+=dt){
      pilot.y=Math.min(9.86,7.7+Math.max(0,t-1.1)*4.3);
      run.step(dt,pilot,planet.walkable);
      assert.ok(Math.hypot(a.x-pilot.x,a.y-pilot.y)>=a.r+.44);
      if(a.glance>0&&!a.pace)yielded=true;
      // Once the player has been acknowledged, keep walking through the bend.
      if(t>=4&&t<9)assert.ok(a.pace>.6,'paused in a clear detour');
      if(a.x>pilot.x&&a.y<pilot.y-1.3)passed=true;
    }
    assert.ok(yielded&&passed);
    assert.equal(a.mode,'pour');
    assert.equal(a.target,1);
  }
});

test('oncoming loaded carriers take separate lanes and finish their original deliveries',()=>{
  for(const dt of [1/24,.05,.25]){
    const run=camp.create(rocks),a=run.heru,b=run.people[1];
    Object.assign(a,{x:20.85,y:8.55,yaw:0,mode:'deliver',target:1,water:1});
    Object.assign(b,{x:26.4,y:8.55,yaw:Math.PI});
    let crossed=false,first=false,second=false;
    const angles=new Set();
    for(let t=0;t<16;t+=dt){
      const previous={x:a.x,y:a.y};
      run.step(dt,{x:23.6,y:4},planet.walkable);
      if(t>1&&t<8){
        assert.ok(a.pace>.5&&b.pace>.5,'stopped to face the next waypoint');
        angles.add(Math.round(180*Math.atan2(a.y-previous.y,a.x-previous.x)/Math.PI));
      }
      assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=a.r+b.r);
      if(a.x>b.x&&a.y>9&&b.y<8)crossed=true;
      if(a.mode==='pour'&&a.target===1)first=true;
      if(b.mode==='pour'&&b.target===0)second=true;
    }
    assert.ok(angles.size>10,'expected a continuous turn through the passing lane');
    assert.ok(crossed&&first&&second);
  }
});

test('a blocked single-file aisle is retried after the pilot leaves',()=>{
  const run=camp.create(rocks),a=run.heru;
  Object.assign(a,{x:24.38,y:11.63,yaw:Math.PI/2,mode:'deliver',water:1,target:1});
  for(let i=0;i<120;i++)run.step(.05,{x:24.25,y:14},planet.walkable);
  assert.equal(a.mode,'deliver');
  assert.equal(a.pace,0);
  assert.ok(a.y<12.7);
  for(let i=0;i<120;i++)run.step(.05,{x:27,y:12},planet.walkable);
  assert.equal(a.mode,'pour');
});

test('the pilot cannot sprint through residents and can always step back',()=>{
  const run=camp.create(rocks),a=run.heru;
  const at=dx=>({x:a.x+dx,y:a.y});
  assert.ok(camp.blocksPilot(at(-2),at(2),run.people));
  assert.ok(camp.blocksPilot(at(-1.35),at(-1.23),run.people));
  assert.ok(!camp.blocksPilot(at(-1.2),at(-1.6),run.people));

  Object.assign(a,{x:22,y:8.55});
  const g={jump:0,yaw:0,vx:0,vy:0,vz:0,stride:0,facing:0},pilot={x:19,y:8.55};
  const sprint=dir=>planet.walk(g,pilot,1/24,dir,0,true,{x:0,y:0,yaw:0},1,'camp',null,run.people);
  for(let i=0;i<24;i++)sprint(1);
  assert.ok(pilot.x>20.3&&pilot.x<=a.x-a.r-.44);
  for(let i=0;i<12;i++)sprint(-1);
  assert.ok(pilot.x<19);
});

function afterFirstRun(){
  const campState=camp.create(rocks);
  const pilot={x:22,y:3},heru=campState.heru;
  const tick=()=>campState.step(1/24,pilot,planet.walkable);
  for(let i=0;i<192;i++)tick();
  assert.equal(heru.mode,'pour');
  return {campState,heru,tick,pilot};
}

test('same carrier and location lead to different decisions as personal or shared needs change',()=>{
  for(const choice of ['heat','weather','outlook']){
    const {campState,heru,tick}=afterFirstRun();
    if(choice!=='heat'){
      heru.cold=.03;
      campState.needs.stock=0;
      campState.needs.water[0]=choice==='weather'?.99:.02;
    }
    for(let i=0;i<30;i++)tick();
    assert.equal(heru.visit,choice);
    if(choice==='weather')assert.equal(campState.people[1].mode,'seek');
    if(choice==='outlook'){
      const point=heru.outlook;
      assert.ok(planet.walkable(point.x,point.y));
      assert.ok(!camp.occupied(point.x,point.y,heru.r));
      for(let i=0;i<150&&heru.mode!=='tend';i++)tick();
      assert.equal(heru.mode,'tend');
      assert.ok(Math.hypot(heru.x-point.x,heru.y-point.y)<.08);
    }
  }
});

test('a chance meeting produces alternating lines, then both residents finish their own work',()=>{
  const {campState,heru,tick}=afterFirstRun(),other=campState.people[1];
  const speakers=new Set();
  let heated=false,stocked=false;
  for(let i=0;i<24*24;i++){
    tick();
    const active=[heru,other].filter(n=>n.speech);
    if(active.length){
      assert.equal(active.length,1);
      speakers.add(active[0].name);
      for(const n of [heru,other]){
        assert.equal(n.pace,0);
        assert.equal(n.water,0);
      }
    }
    if(heru.mode==='tend'&&heru.visit==='heat')heated=true;
    if(other.mode==='tend'&&other.visit==='stock')stocked=true;
  }
  assert.deepEqual([...speakers],['heru','carrier']);
  assert.ok(heated&&stocked);
  assert.ok(heru.cold<.1&&campState.needs.stock<.2);
  // The empty pail must be fetched from the shelter before refilling.
  const parked=heru.parked;
  assert.ok(parked);
  let lifted=false;
  for(let i=0;i<15*24&&heru.mode!=='fill';i++){
    tick();
    if(heru.handling==='raise'){
      assert.ok(Math.hypot(heru.x-parked.x,heru.y-parked.y)<.025);
      lifted=true;
    }
  }
  assert.ok(lifted);
  assert.equal(heru.parked,null);
  assert.equal(heru.mode,'fill');
});

test('urgent water demand interrupts a conversation without directing either actor',()=>{
  const {campState,heru,tick}=afterFirstRun();
  for(let i=0;i<24*6;i++)tick();
  assert.ok(heru.speech);
  campState.needs.water.fill(1);
  tick();
  for(const a of campState.people.slice(0,2)){
    assert.ok(!a.speech);
    assert.equal(a.mode,'seek');
    assert.equal(a.visit,null);
  }
});

test('a pail stays on the doorstep through off-duty activities until its owner lifts it',()=>{
  const run=camp.create(rocks),pilot={x:22,y:3},[heru,carrier]=run.people;
  const jobs=new Set(),phases=new Set();
  let base,meters=0,drawer=0,far=0;
  for(let i=0;i<24*31;i++){
    run.step(1/24,pilot,planet.walkable);
    if(carrier.handling)phases.add(carrier.handling);
    if(i%3)continue;
    let buckets=0,owner;
    village.campLife(i/24,planet.landingHeight,(name,pos)=>{
      if(name==='carrier'||name==='heru')owner=name;
      if(name==='meter'){
        assert.equal(owner,'carrier');
        assert.equal(carrier.visit,'weather');
        assert.ok(carrier.parked);
        meters++;
      }
      if(name==='filterTray'&&pos[0]>camp.stops.stock.x+.8){
        assert.equal(carrier.visit,'stock');
        drawer++;
      }
      if(name!=='pail')return;
      buckets++;
      const n=owner==='carrier'?carrier:heru;
      if(!n.parked||n.handling)return;
      if(n.mode==='tend')jobs.add(n.visit);
      const spot=n.parked.spot;
      assert.ok(Math.hypot(pos[0]-spot.x,pos[1]-spot.y)<1e-6);
      assert.ok(Math.abs(pos[2]-planet.landingHeight(spot.x,spot.y))<.01);
      if(n===carrier){
        base??=pos;
        assert.deepEqual(pos,base);
        far=Math.max(far,Math.hypot(n.x-spot.x,n.y-spot.y));
      }
    },null,run.people);
    assert.equal(buckets,2);
  }
  assert.ok(meters>5&&drawer>3&&far>5);
  assert.deepEqual([...phases],['lower','raise']);
  assert.deepEqual([...jobs].sort(),['heat','stock','weather']);
  assert.equal(carrier.parked,null);
  assert.equal(carrier.mode,'fill');
});

test('separate doorstep reservations keep both water runs operating over multiple cycles',()=>{
  const run=camp.create(rocks),[a,b]=run.people,counts=[0,0];
  for(let i=0;i<600;i++){
    const before=[a.mode,b.mode];
    run.step(.2,{x:22,y:3},planet.walkable);
    for(const [k,n] of [a,b].entries()){
      if(n.mode==='pour'&&before[k]!=='pour')counts[k]++;
      if(n.mode==='fill'||n.mode==='deliver')assert.ok(!n.parked);
    }
    if(a.parked&&b.parked){
      const x=a.parked.spot,y=b.parked.spot;
      assert.ok(Math.hypot(x.x-y.x,x.y-y.y)>=x.r+y.r);
    }
  }
  assert.ok(counts.every(n=>n>=3),JSON.stringify(counts));
});
