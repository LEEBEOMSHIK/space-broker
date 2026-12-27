const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
function campaign(){
  const files=['station-account','slo-route','voyage','expedition','station-orders','deep-space','voyage-guide'];
  const store=new Map(),Origin={settings:{language:'ko'}};
  const game=vm.runInNewContext(files.map(k=>fs.readFileSync(require.resolve('../'+k+'.js'),'utf8')).join('\n')+
    ';({A:StationAccount,E:Expedition,V:Voyage,G:VoyageGuide,D:DeepSpace})',
    {Origin,structuredClone,initialBrokerCredits:15,localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}});
  const {A,E,V}=game;
  function launch(serial){
    const v=V.fresh();v.craft='C';
    const j=E.begin(v);j.serial=serial;A.embark(v,{});j.launched=true;j.trades=[];
    return {voyage:v,assays:[]};
  }
  function sale(s,job,port=job){
    const key=A.orders[job].key;
    s.assays.push({key,sold:true,buyer:port});
    s.voyage.journey.trades.push({port,key,price:120});
  }
  function settle(s){
    const v=s.voyage;
    v.receipt=E.report(s,15+v.journey.trades.length*120);v.completed=true;
    return A.settle(v);
  }
  return {...game,launch,sale,settle,Origin};
}
test('One ledger across voyages: observations, comparison, development, sale, then a visit',()=>{
  const {launch,sale,settle,G,A,D}=campaign();
  let s=launch('start');
  assert.equal(G.progress(s).focus,'slo');
  assert.doesNotMatch(G.render(s),/지구|EARTH/);
  sale(s,'slo');sale(s,'neve');
  assert.equal(G.progress(s).count,2);
  assert.equal(G.progress(s).rows[0].state,'acquired');
  assert.equal(A.compare(),null);
  const a=settle(s);
  assert.equal(a.balance,240);
  s=launch('second');
  assert.equal(G.progress(s).rows[0].state,'stored');
  assert.equal(G.portPlan(s),'');
  sale(s,'tal');
  assert.match(G.portPlan(s),/귀환/);
  assert.match(G.progress(s).hint,/귀환/);
  const b=settle(s);
  assert.match(G.progress(s,b).hint,/기준별/);
  assert.equal(A.develop('C','atlas'),null);
  const c=A.compare();assert.equal(G.progress(s,c).tab,'deep');
  assert.ok(A.develop('C','atlas'));
  const built=A.develop('C','lens');assert.equal(built.balance,140);
  s=launch('sell');
  const price=A.earthBid(s.voyage,'slo');
  assert.ok(price>0);
  const j=s.voyage.journey;
  j.ending={kind:'sale',port:'slo',price};
  j.trades.push({port:'slo',key:A.earthKey,price});
  assert.equal(G.progress(s).tab,'log');
  const sold=settle(s);
  assert.equal(A.settle(s.voyage).balance,sold.balance);
  s=launch('visit');
  assert.equal(A.earthBid(s.voyage,'slo'),0);
  assert.ok(G.progress(s).ready);
  const trip=s.voyage.journey;
  trip.route.path.push('flag');
  assert.ok(D.choices(trip.route,trip.fit).includes('lens'));
  trip.earth='lens';trip.ending={kind:'visit'};
  const done=settle(s);
  assert.equal(done.board.endings.sale.number,3);
  assert.equal(done.board.endings.visit.number,4);
  assert.equal(trip.fit.earthBuyer,'slo');
  assert.equal(done.board.endings.visit.buyer,'slo');
  assert.equal(G.progress(s,done).tab,'log');
  assert.match(G.progress(s,done).hint,/두 결말/);
  assert.equal(G.progress(s,sold).tab,'deep');
  delete done.board.endings.sale;
  assert.match(G.progress(s,done).hint,/지구 좌표/);
});
test('Only the correct destination can award a clue. Lost opportunities do not block a later voyage',()=>{
  const {launch,sale,settle,G}=campaign();
  const s=launch('miss');
  s.crises={slo:{phase:'lost'}};
  s.voyage.leg=1;
  sale(s,'tal','neve');
  s.assays.push({key:'neve/vent',sold:false});
  const g=G.progress(s);
  assert.equal(g.focus,'neve');
  assert.equal(g.count,0);
  assert.equal(g.rows[0].state,'lost');
  assert.equal(g.rows[1].state,'available');
  assert.equal(g.rows[2].state,'lost');
  assert.match(g.rows[2].detail,/다른 상인/);
  settle(s);
  assert.ok(G.progress(launch('retry')).rows.every(r=>r.state==='find'));
});
test('Log is read-only, localized and does not disclose Earth before comparison',()=>{
  const {launch,G,Origin,sale}=campaign();
  const s=launch('locale');
  for(const p of ['slo','neve','tal'])sale(s,p);
  const before=JSON.stringify(s);
  for(const lang of ['ko','en','ja','zh-Hans']){
    Origin.settings.language=lang;
    assert.doesNotMatch(G.render(s),/undefined|지구|EARTH|地球/);
  }
  assert.equal(JSON.stringify(s),before);
});
