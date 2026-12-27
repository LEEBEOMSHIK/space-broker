const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'), vm=require('node:vm');
const code=['slo-route','voyage','expedition'].map(name=>fs.readFileSync(require.resolve('../'+name+'.js'),'utf8')).join('\n');
const {Voyage:V,Expedition:E}=vm.runInNewContext(code+';({Voyage,Expedition})');
function setup(){
  const voyage=V.fresh();
  E.begin(voyage);
  return {voyage,assays:[]};
}
test('A save keeps the chart, choices and boss, even before landing',()=>{
  const v=setup().voyage,j=v.journey;
  j.route.rewards.push('drive');
  const saved=JSON.parse(JSON.stringify(v));
  const loaded=V.restore(saved);
  assert.equal(E.begin(loaded),saved.journey);
  assert.equal(JSON.stringify(loaded.journey),JSON.stringify(j));
  assert.notEqual(E.slot,'origin-orbit.cycle.v1');
  assert.notEqual(E.slot,'origin-orbit.voyage.v1');
});
test('Selling at Slo and launching a second flight never ends the voyage',()=>{
  const s=setup(),v=s.voyage;
  E.arrive(v,'slo');E.arrive(v,'slo');
  v.fights.push({});v.journey.route.rewards.push('laser','patch');
  assert.ok(V.clearance(v,s,'neve',{}));
  s.sold=true;s.specialSold=true;s.assays.push({key:'slo/liquid',sold:true},{key:'tal/vent',sold:false});
  assert.equal(V.clearance(v,s,'neve',{thermal:true,cryo:true}),'');
  const prev=v.journey.route;
  const next=E.next(v,'neve');
  assert.notEqual(prev,next);assert.equal(next.destination,'neve');
  assert.equal(V.port(v),'slo');
  assert.equal(V.arrive(v,s,'neve'),true);
  E.arrive(v,'neve');
  next.rewards.push('salvo');
  const report=E.report(s,191);
  assert.equal(report.visits.join(','),'slo,neve');
  assert.equal(report.sectors,3);assert.equal(report.sales,3);
  assert.equal(report.defenses,1);assert.equal(report.cash,191);
  assert.ok(!v.completed);
});
test('The last defense opens free navigation while original practice keeps its own rules',()=>{
  const s=setup(),v=s.voyage;
  Object.assign(v,{leg:3,fights:[{},{},{},{}]});
  s.convoySold=true;s.assays.push({key:'tal/vent',sold:true});
  assert.equal(V.task(v,s),'done');
  assert.ok(V.clearance(v,s,'tal',{}));
  assert.equal(V.clearance(v,s,'tal',{pressure:true}),'');
  assert.equal(V.arrive(v,s,'tal'),true);
  assert.equal(V.port(v),'tal');assert.equal(V.task(v,s),'done');
  assert.equal(V.arrive(v,s,'neve'),true);
  assert.equal(V.arrive(v,s,'slo'),true);
  assert.equal(v.fights.length,4);assert.ok(!v.completed);
  const practice={...v,journey:null};
  assert.ok(V.clearance(practice,s,'tal',{pressure:true}));
});
