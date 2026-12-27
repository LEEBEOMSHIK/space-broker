const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
function setup(){
  const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
  const src=['station-account','frontier','slo-route','expedition','markets','debris'].map(k=>fs.readFileSync(require.resolve('../'+k+'.js'),'utf8')).join('\n');
  const {F,A,E,M,D}=vm.runInNewContext(src+';({F:Frontier,A:StationAccount,E:Expedition,M:Markets,D:DebrisField})',
    {localStorage:storage,structuredClone,initialBrokerCredits:15});
  function begin(serial){
    const v={craft:'C',seconds:0,hold:{quartz:20,brine:20},fights:[]};
    const j=E.begin(v);A.embark(v,{});j.serial=serial;j.launched=true;F.start(v,A.read());return v;
  }
  function end(v){
    v.receipt=E.report({voyage:v,assays:[]},15+F.amounts(v).cash);v.completed=true;
    A.settle(v);return A.settle(v);
  }
  return {F,A,E,M,D,begin,end};
}
test('Planetary bosses preserve the native warning times while changing lane patterns',()=>{
  const src=['bank-signals','bank-events'].map(k=>fs.readFileSync(require.resolve('../'+k+'.js'),'utf8')).join('\n');
  const {events,signals}=vm.runInNewContext(src+';({events:BankEvents,signals:BankSignals})');
  function sample(port,pattern){
    const b={front:{port},p:{x:5,y:0},swarm:{leg:1},time:10,rules:{tell:1.25}};
    const e={x:0,y:0,chief:{hp:30,final:true},hp:30,pattern,wait:0};
    events.attack(b,e,.01,()=>{},()=>{});
    assert.equal(e.attack,signals.kind(e).windup*1.25);
    return e.lanes.length;
  }
  assert.deepEqual([0,1,2].map(i=>sample('slo',i)),[3,1,3]);
  assert.deepEqual([0,1,2].map(i=>sample('neve',i)),[3,1,1]);
  assert.deepEqual([0,1,2].map(i=>sample('tal',i)),[5,5,1]);
});
test('Catalog stays synchronized with the prototype and excludes private models and test captures',()=>{
  const tools=require('../tools/export-prototype.cjs'),catalog=tools.build();
  assert.deepEqual(catalog,JSON.parse(fs.readFileSync(require.resolve('../handoff/OrbitCatalog.json'),'utf8')));
  assert.ok(tools.audit()>0);
  assert.ok(!catalog.models.some(x=>/ruan|playtest/i.test(x.path)));
  assert.equal(new Set(catalog.crew.flatMap(x=>[x.melee,x.ranged])).size,16);
});
test('All encounter types have a stable price, only one decision and no reroll on reload',()=>{
  const {F,begin}=setup(),seen=new Set();
  for(let i=0;i<150;i++){
    const v=begin('encounter'+i),b={},p={hull:70},e=F.event(v);
    seen.add(e.id);
    assert.equal(F.event(structuredClone(v)).id,e.id);
    assert.ok(F.choose(v,b,p,e.key,'take'));
    assert.equal(F.choose(v,b,p,e.key,'take'),false);
    assert.equal(F.event(v),undefined);
    if(e.id===4)assert.equal(b.echoRound,true);
    const r=v.journey.route;r.rewards.push('scan');assert.equal(F.event(v),undefined);
    r.rewards.push('patch');assert.ok(F.event(v));
  }
  assert.equal(seen.size,5);
});
test('No resource overdraft, no choice after departure and no repeated wreck credit',()=>{
  const {F,begin,end}=setup(),v=begin('old'),r=v.journey.route,e=F.event(v);
  v.hold={};assert.equal(F.choose(v,{},{hull:1},e.key,'take'),false);
  r.mode='lost';assert.equal(F.choose(v,{},{hull:100},e.key,'strip'),false);
  F.loss(v);F.loss(v);assert.equal(end(v).network.wrecks,1);
  const next=begin('next');assert.equal(next.journey.frontier.archive,1);
});
test('Rescued crew assists a later flight once and the promised cost matches the actual hull change',()=>{
  const {F,begin,end}=setup();
  function find(id){
    for(let i=0;i<100;i++){
      const v=begin('rescue'+i);
      if(F.event(v).id===id)return v;
    }
  }
  const v=find(0);F.choose(v,{}, {hull:100},F.event(v).key,'take');end(v);
  const second=find(2),p={hull:100},ev=F.event(second);
  assert.equal(ev.hit,6);assert.ok(F.choose(second,{},p,ev.key,'take'));
  assert.equal(p.hull,94);assert.equal(second.journey.frontier.escort,false);
});
test('A fourth pellet generates exactly two tracers and never recursively splits',()=>{
  const {D}=setup(),b=Object.create(D.prototype);
  b.trace=()=>({});b.craft='C';b.echoRound=true;
  b.pellets=Array.from({length:4},()=>({x:0,y:0,z:0,a:0,pitch:0,vx:300,vy:0,vz:0,life:1}));
  b.advancePellets(.01,()=>{});b.advancePellets(.01,()=>{});
  assert.equal(b.pellets.length,6);assert.ok(b.pellets[4].vy*b.pellets[5].vy<0);
});
test('Probe remains assigned through a reload and only returns data, plant persists across voyages',()=>{
  const {F,begin,end}=setup();let v=begin('a');
  assert.ok(F.order(v,'tal','probe'));assert.ok(F.order(v,'tal','probe'));
  assert.ok(!F.order(v,'slo','probe'));assert.equal(v.hold.quartz,14);
  v.seconds=44.9;F.tick(v);assert.ok(!F.ready(v,'tal'));
  v=structuredClone(v);v.seconds=45;F.tick(v);assert.ok(F.ready(v,'tal'));assert.ok(!F.ready(v,'slo'));
  assert.equal(F.order(v,'tal','probe'),false);
  F.order(v,'tal','mill');F.order(v,'tal','mill');
  v.seconds+=30;F.tick(v);F.tick(v);assert.equal(v.hold.quartz,11);
  end(v);const next=begin('b');F.order(next,'slo','probe');assert.equal(next.hold.quartz,20);
  assert.equal(next.journey.frontier.job.id,'probe');
});
test('Research cannot finish by visiting the UI or duplicate a module',()=>{
  const {F,begin}=setup(),v=begin('research'),f=v.journey.frontier;
  assert.equal(F.order(v,'slo','lab'),false);f.intel=2;
  for(let i=0;i<2;i++){
    assert.ok(F.order(v,'slo','lab'));F.tick(v);assert.equal(f.kit.length,i);
    v.seconds+=40;F.tick(v);F.tick(v);assert.equal(f.kit.length,i+1);
  }
  const b={};F.tune(v,b);assert.ok(b.echoRound);
});
test('Auctions mature once, include both leaked and premium outcomes and never pay for an early return',()=>{
  const {F,begin,end}=setup(),outcomes=new Set();
  for(let i=0;i<18;i++){
    const v=begin('bid'+i);F.record(v,'neve','defense');
    const base=F.quote(v,'neve');assert.ok(F.trade(v,'neve','bid'));assert.ok(!F.trade(v,'neve','sell'));
    v.seconds=15;F.tick(v);assert.equal(v.journey.frontier.scans.neve.bids.length,1);
    v.seconds=59;F.tick(v);assert.equal(v.journey.frontier.scans.neve.bids.length,3);assert.equal(F.amounts(v).cash,0);
    if(!i){assert.equal(end(v).balance,0);continue}
    v.seconds=60;F.tick(v);F.tick(v);
    outcomes.add(F.amounts(v).cash>base);assert.equal(v.journey.trades.length,1);
    assert.equal(F.amounts(v).sales,1);
  }
  assert.equal(outcomes.size,2);
});
test('Publishing across multiple voyages unlocks a separate story, retains Earth rights and never repeats',()=>{
  const {F,begin,end}=setup();
  for(const id of F.ports){
    const v=begin(id);F.record(v,id,'defense');
    assert.ok(F.trade(v,id,'share'));assert.equal(F.trade(v,id,'sell'),false);
    const a=end(v);assert.equal(a.trust[id],1);assert.equal(a.balance,0);
    assert.equal(!!a.board.endings.network,id==='tal');
    assert.equal(a.board.endings.sale,undefined);
  }
  const next=begin('d');assert.equal(F.record(next,'slo','probe'),false);
});
test('Only the selected emergency hastens. Transit is unaffected and local demand changes the quote',()=>{
  const {F,M,begin}=setup(),v=begin('storm'),id=v.journey.frontier.urgent;
  const crises=M.restoreCrises(null,{voyage:v,assays:[],radio:[]});
  M.advanceCrises(crises,100,id);
  for(const p of F.ports){
    assert.ok(Math.abs(crises[p].strain-(id===p?115:100))<.0001);
    F.record(v,p,'probe');assert.equal(F.quote(v,p),Math.round(F.worlds[p].value*(id===p?1.35:1)));
  }
});
