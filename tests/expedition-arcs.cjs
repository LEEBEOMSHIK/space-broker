const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
function setup(){
  const store=new Map();
  const files=['slo-route','expedition','station-account','frontier','field-weather','flight-craft'];
  const {F,E,A,W,C,R}=vm.runInNewContext(files.map(k=>fs.readFileSync(require.resolve('../'+k+'.js'),'utf8')).join('\n')+
    ';({F:Frontier,E:Expedition,A:StationAccount,W:FieldWeather,C:FlightCraft,R:SloRoute})',
    {initialBrokerCredits:15,structuredClone,localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}});
  function start(serial){
    const v={craft:'C',leg:0,hold:{},seconds:0,fights:[]};
    const j=E.begin(v);j.serial='arc-'+serial;A.embark(v,{});j.launched=true;F.start(v,A.read());
    let seed=serial+1;
    j.route=R.create(()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296));
    return v;
  }
  function settle(v){
    v.receipt=E.report({voyage:v,assays:[]},15+F.amounts(v).cash);
    v.completed=true;
    const a=A.settle(v);
    assert.equal(JSON.stringify(a),JSON.stringify(A.settle(v)));
    return a;
  }
  return {F,E,A,W,C,R,start,settle};
}
test('Contract progress follows actual exits, not combat wins, retries, or repeated map visits',()=>{
  const {F,R,start}=setup(),ids=new Set(),prizes=new Set();
  for(let i=0;i<120;i++){
    let v=start(i);
    const options=F.track(v).options;
    assert.equal(options.length,2);
    const id=options[i%2];ids.add(id);
    const b={sortie:{kills:3,encounter:'clear'},fireModes:{},rocks:[]},p={hull:65,z:0,vx:0,vy:0};
    assert.ok(F.select(v,b,'track/'+id));
    assert.ok(!F.select(v,b,'track/'+options[1]));
    for(let j=0;j<12&&!F.track(v).mission.done;j++){
      const r=v.journey.route;
      const choices=R.current(r).next;
      const next=choices.find(k=>(r.graph[k].foes.length>0)===(id!=='salvage'))||choices[0];
      assert.notEqual(next,'slo');
      assert.ok(R.choose(r,next));
      Object.assign(p,{x:r.graph[next].x,y:r.graph[next].y});
      const tick=()=>R.advance(r,b,p,.02,()=>true,()=>{});
      tick();if(r.mode==='fight')tick();
      assert.equal(r.mode,'exit');
      const before=F.track(v).mission.count;
      assert.equal(F.exit(v),undefined);
      r.mode='lost';F.exit(v);r.mode='exit';
      assert.equal(F.track(v).mission.count,before);
      Object.assign(p,{x:r.exit.x,y:r.exit.y});tick();assert.equal(r.mode,'map');
      F.exit(v);v=structuredClone(v);assert.equal(F.exit(v),undefined);
    }
    const a=F.track(v).a;
    assert.equal(a.completed,1);assert.equal(a.offers[0].length,2);
    const [pick,other]=a.offers[0];prizes.add(pick);
    assert.equal(F.select(v,b,'take/unknown'),false);
    assert.ok(F.select(v,b,'take/'+pick));assert.ok(!F.select(v,b,'take/'+other));
  }
  assert.equal(ids.size,3);assert.equal(prizes.size,6);
});
test('A missed rescue stays failed until the next route. The Earth approach has no side objectives',()=>{
  const {F,E,start}=setup();
  let v;
  for(let i=0;i<32;i++){
    v=start(i);
    if(F.track(v).options.includes('salvage'))break;
  }
  assert.ok(F.select(v,{},'track/salvage'));
  const r=v.journey.route;
  r.path.push('flag');r.rewards.push('report');F.exit(v);
  assert.equal(F.track(v).mission.failed,true);
  assert.equal(F.track(v).a.offers.length,0);
  E.next(v,'neve');
  assert.equal(F.track(v).mission,null);
  assert.equal(F.track(v).options.length,2);
  v.journey.route.deepLeg=true;
  assert.equal(F.track(v).options.length,0);
});
test('Six devices stack once and their paired upgrades affect flight and field stats',()=>{
  const {F,C,W,start}=setup(),v=start(3),f=v.journey.frontier,b={craft:'C'};
  f.arc.gear=Object.keys(F.devices);f.kit=['coil','relay'];
  const base=C.drive(b,{limit:100,accel:1}),raw=C.damage(b,100);
  F.tune(v,b);F.tune(v,b);
  assert.equal(C.drive(b,{limit:100,accel:1}).limit,base.limit*1.18);
  assert.ok(C.damage(b,100)<raw);
  assert.equal(b.rackCycle,.58);assert.equal(b.echoPeriod,3);assert.equal(b.prismPower,1.18);
  const field={front:F.field(v,'neve'),kit:{shield:59}};
  W.collect(field,7);assert.equal(field.kit.shield,59);
  W.collect(field,1);assert.equal(field.kit.shield,62);assert.equal(W.pull(field.front),2.4);
  field.rules={drain:true};W.collect(field,16);assert.equal(field.kit.shield,62);
});
test('Three different local effects, interruptible readings, one weather transaction and retained data',()=>{
  const {F,W,start,settle}=setup(),v=start(8);
  for(const p of F.ports){
    const b={front:F.field(v,p),mode:'combat',swarm:{leg:1},time:6,p:{x:1,y:1},g:{},enemies:[]};
    W.tick(b,3.5,()=>true);const z=b.front.band;
    Object.assign(b.p,{x:z.x,y:z.y});
    const e={x:z.x+.5,y:z.y,hp:1},boss={...e,chief:true};b.enemies=[e,boss];
    W.tick(b,1.1,()=>true);
    assert.equal(boss.x,z.x+.5);assert.equal(boss.frostUntil,undefined);
    if(p==='slo')assert.equal(W.pull(b.front),2.8);
    if(p==='tal')assert.ok(e.x>boss.x);
    if(p==='neve')assert.ok(e.frostUntil>b.time);
    b.p.x+=9;const partial=b.front.progress;W.tick(b,.5,()=>true);
    assert.equal(b.front.progress,partial);assert.ok(!F.returnSample(v,b.front));
    b.front=structuredClone(b.front);b.p.x=z.x;W.tick(b,1.4,()=>true);
    assert.ok(b.front.collected);assert.ok(!F.value(v,p));
    assert.ok(F.returnSample(v,b.front));assert.ok(!F.returnSample(v,b.front));
    assert.ok(F.value(v,p)>0);assert.ok(F.deliver(v,p,p==='slo'?'sell':'share'));
    assert.ok(!F.deliver(v,p,'sell'));
    assert.equal(F.field(v,p).accuracy,0);
    const [device]=F.track(v).a.offers[0];assert.ok(F.select(v,{},'take/'+device));
  }
  const a=settle(v);
  assert.equal(a.network.blueprints.length,3);assert.equal(a.network.observations.length,2);
  assert.equal(a.sales,1);assert.equal(a.research.data,5);assert.equal(a.balance,v.journey.trades[0].price);
  const second=start(12),[one,two]=a.network.blueprints;
  assert.ok(F.select(second,{},'inherit/'+one));assert.ok(!F.select(second,{},'inherit/'+two));
  assert.ok(F.field(second,'tal').surveyed);
  assert.equal(F.field(second,'slo').accuracy,2);
  const third=start(17);third.journey.route.rewards.push('seal');assert.ok(!F.select(third,{},'inherit/'+one));
});
test('Old saves can open the tracker. Public observation network charges only once inside each band',()=>{
  const {F,W,start}=setup(),v=start(0),f=v.journey.frontier;
  delete f.arc;F.tune(v,{});assert.equal(F.track(v).a.gear.length,0);
  f.arc.published=['slo','neve','tal'];
  const b={front:F.field(v,'slo'),mode:'combat',p:{x:1,y:1},g:{},swarm:{leg:0},enemies:[],kit:{shield:66}};
  W.tick(b,4,()=>false);W.tick(b,.5,()=>false);
  assert.equal(b.kit.shield,71);assert.ok(!b.front.collected);
});

test('Emergency repairs spend only salvaged metal at a cleared exit and reset on departure',()=>{
  const {F,start}=setup(),v=start(1),j=v.journey,p={hull:30},b={cargo:{철니켈:4,합금:1,석영:99}};
  assert.equal(F.patch(v,b,p),false);
  j.route.rewards.push('relay');
  assert.equal(F.patch(v,b,p),false);
  b.cargo.합금=14;
  j.route.mode='fight';
  assert.equal(F.patch(v,b,p),false);
  j.route.mode='map';
  assert.equal(F.patch(v,b,p),true);
  assert.equal(p.hull,55);
  assert.deepEqual(b.cargo,{철니켈:0,합금:12,석영:99});
  p.hull=5;
  assert.equal(F.patch(JSON.parse(JSON.stringify(v)),b,p),false);
  j.sectors++;
  p.hull=50;
  assert.equal(F.patch(v,b,p),true);
  assert.equal(p.hull,65);
  v.returning=true;p.hull=22;
  assert.equal(F.patch(v,b,p),false);
});
