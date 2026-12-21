const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const source = ['debris.js','navigation.js','slo-survey.js','route-survey.js','field-environment.js','markets.js','conversation.js','voyage.js','broker.js'].map(f=>readFileSync(join(__dirname,'..',f),'utf8')).join('\n');

function setup(saved,search='?scene=broker') {
  const nodes = new Map();
  const brush = new Proxy({}, { get: (_,key) => key === 'createRadialGradient'
    ? () => ({addColorStop(){}}) : () => {} });
  function element() {
    return { hidden:true, children:[], classList:{toggle(){}}, focus(){}, setAttribute(){},
      getContext:()=>brush, replaceChildren(){this.children=[]}, append(...els){this.children.push(...els)} };
  }
  function get(id) {
    if (!nodes.has(id)) nodes.set(id,element());
    return nodes.get(id);
  }
  const document = {getElementById:get,createElement:element};
  let storage=JSON.stringify(saved),key;
  const sessionStorage = {getItem:()=>storage,setItem:(k,value)=>{key=k;storage=value}};
  const {desk,talk,voyage} = runInNewContext(source+'\n;({desk:BrokerDesk,talk:Conversation,voyage:Voyage})',{document,sessionStorage,localStorage:sessionStorage,location:{search},URLSearchParams});
  let nearby=false;
  desk.init({canTrade:()=>nearby===true?'slo':nearby,message(){},refresh(){},resume(){}});
  const finish=()=>{for(let n=0;n<12&&!get('talkNext').hidden;n++)get('talkNext').onclick()};
  const pick=text=>get('talkChoices').children.find(b=>b.textContent.includes(text)).onclick();
  return {desk,talk,voyage,storageKey:()=>key,finish,pick,save:()=>JSON.parse(storage),get,approach(value){nearby=value},buttons:()=>get(desk.talking?'talkChoices':'offerActions').children};
}

test('C can sell an analysis to Ruan only after recovering two different natural materials',()=>{
  const {desk,pick,finish,approach,get,save}=setup({},'?scene=voyage');
  desk.state.voyage.craft='C';
  const js=['ship-modules','flight-craft','hybrid','debris'].map(f=>readFileSync(join(__dirname,'..',f+'.js'),'utf8')).join('\n');
  const {field,pilot}=runInNewContext(js+
    '\nconst field=new DebrisField();field.rocks=[];field.sortie=HybridFlight.start();FlightCraft.equip(field,"C");'+
    '({field,pilot:{x:3000,y:10,z:0,vx:0,vy:0,vz:0,pitch:0,a:0,bank:0,hull:100}})');
  const collect=type=>{
    const rock=field.addRock(pilot.x+70,pilot.y,13,type);rock.z=0;
    field.damageRock(rock,rock.hp,1,0,()=>{});
    for(let i=0;i<24;i++)field.update(1/60,pilot,false,()=>{});
  };
  collect(2);collect(2);assert.equal(field.intel,null);
  collect(1);assert.equal(field.intel.materials.join('/'),'얼음/규산염');
  assert.ok(desk.recordSpecial(field.intel));
  approach(true);desk.open(true);finish();pick(desk.specialTitle());finish();
  assert.match(get('talkEvidence').textContent,/얼음.*규산염/);
  pick('92 아크에 넘기죠');finish();
  assert.equal(desk.credits(),107);
  const restored=setup(save(),'?scene=voyage');
  assert.equal(restored.desk.hasStock,false);
  restored.desk.open(false);
  assert.match(restored.get('archiveList').textContent,/얼음.*규산염.*92 아크 판매 완료/);
});
test('flight specialties need evidence, use local demand, and sell once at a counter',()=>{
  for(const [id,count,material,port,price] of [
    ['A',520,null,'slo',103],['B',3,null,'neve',108],
    ['C',2,['얼음','규산염'],'neve',109],['D',3,null,'tal',116],
    ['F',2,null,'neve',126],['G',4,null,'slo',112],['H',1,null,'neve',119],
    ['I',2,null,'slo',105],['J',3,null,'neve',104],['K',5,null,'tal',116],['L',5,null,'neve',135]
  ]){
    const run=setup({},'?scene=voyage'),desk=run.desk;
    desk.state.voyage.craft=id;
    const r={id,x:3000,y:110,z:0,count,materials:material};
    assert.equal(desk.hasStock,false);
    assert.equal(desk.recordSpecial({...r,count:0}),false);
    assert.equal(desk.recordSpecial(r),true);
    assert.equal(desk.recordSpecial(r),false);
    const name=desk.specialTitle();
    assert.ok(name);
    const saved=setup(run.save(),'?scene=voyage');
    assert.equal(saved.desk.specialTitle(),name);
    assert.equal(saved.desk.hasStock,true);
    saved.approach(port);saved.desk.open(true);saved.finish();
    saved.pick(name+' 제시');saved.finish();
    saved.pick(price+' 아크에 넘기죠');saved.finish();
    assert.equal(saved.desk.credits(),15+price);
    const restored=setup(saved.save(),'?scene=voyage').desk;
    assert.equal(restored.hasStock,false);
    assert.equal(restored.specialTitle(),name);
    assert.equal(restored.recordSpecial(r),false);
    assert.equal(restored.credits(),15+price);
  }
});
test('Slo cycle isolates its ledger and requires both receipts, equipment and the Neve departure',()=>{
  const scene='?scene=cycle',run=setup({},scene),{desk,voyage}=run,state=desk.state;
  const progress=()=>voyage.cycleProgress(state);
  const mods={thermal:true,cryo:true};
  assert.equal(progress().stage,0);
  assert.equal(desk.hasStock,false);
  for(const [x,y] of [[1490,85],[2240,195]])assert.ok(desk.surveyRoute({x,y,z:0},[]));
  assert.equal(progress().stage,1);
  const main=setup({},'?scene=voyage');main.desk.checkpoint();
  assert.notEqual(run.storageKey(),main.storageKey());
  state.voyage.dock={x:8,y:12};
  assert.equal(progress().stage,2);
  const report={key:'slo/liquid',x:12,y:23};
  assert.equal(desk.recordAssay(report),false);
  state.voyage.fights.push({reports:[report.key]});assert.ok(desk.recordAssay(report));
  assert.equal(progress().stage,3);
  run.approach(true);desk.open(true);run.finish();
  for(const label of ['원수 채취 지점 제시','파편 수 제시']){
    assert.equal(voyage.finishCycle(state,'neve',mods),false);
    run.pick(label);run.finish();run.pick('넘기죠');run.finish();
  }
  assert.equal(progress().stage,4);
  assert.equal(progress().earned,174);
  assert.equal(desk.credits(),189);
  assert.equal(voyage.finishCycle(state,'slo',mods),false);
  assert.equal(voyage.finishCycle(state,'neve',{thermal:true}),false);
  assert.equal(voyage.finishCycle(state,'neve',mods),true);
  assert.equal(voyage.finishCycle(state,'neve',mods),false);
  desk.checkpoint();
  const copy=setup(run.save(),scene);
  assert.equal(voyage.cycleProgress(copy.desk.state).stage,5);
  assert.equal(copy.desk.hasStock,false);
  copy.desk.reset();
  assert.equal(voyage.cycleProgress(copy.desk.state).stage,0);
  assert.equal(copy.desk.credits(),15);
});

test('the two on-site scans survive a reload and travel to the counter as one record',()=>{
  const first=setup({}), ship={x:0,y:85,z:0};
  const rocks=[{x:1490,y:4,type:2},{x:2270,y:190,type:4},{x:2300,y:180,type:3}];
  const scan=(session,x)=>session.desk.surveyRoute({...ship,x},rocks);
  first.approach(true);first.desk.open(true);
  assert.equal(first.desk.hasStock,false);assert.ok(!first.buttons().some(b=>b.textContent.endsWith('제시')));
  first.desk.close();first.desk.open();assert.equal(first.get('routePlate').hidden,true);
  first.desk.close();
  assert.equal(scan(first,0),false);assert.equal(scan(first,2240),false);
  assert.equal(scan(first,1490),true);assert.equal(scan(first,1490),false);
  assert.equal(first.desk.hasStock,false);
  const second=setup(first.save());
  assert.equal(scan(second,2240),true);assert.equal(scan(second,2240),false);
  assert.equal(second.desk.credits(),15);assert.equal(second.desk.hasStock,true);
  second.approach(true);second.desk.open(true);second.finish();second.pick('파편 수 제시');second.finish();
  assert.match(second.get('talkEvidence').textContent,/입구.*천연 파편 1개.*바깥길.*인공 잔해 2개/);
  second.buttons()[0].onclick();assert.equal(second.desk.hasStock,false);
  assert.equal(second.save().samples.length,2);assert.equal(second.desk.credits(),135);
});

test('a location assay is carried to the counter and remains a reference after sale and reload',()=>{
  const session=setup(),desk=session.desk;
  const sample={key:'neve/liquid',x:19.8,y:20.4};
  assert.equal(desk.installReader(),false);
  assert.equal(desk.recordAssay(sample),true);
  assert.equal(desk.recordAssay({...sample,x:22}),false);
  desk.open(true);assert.equal(desk.active,false);
  session.approach(true);desk.open(true);
  session.finish();session.pick('액체질소 채취 지점 제시');
  assert.equal(session.get('talkSpeaker').textContent,'나');session.finish();
  assert.equal(session.get('talkSpeaker').textContent,'루안');
  assert.equal(session.buttons()[0].textContent,'80 아크에 넘기죠.');
  assert.match(session.get('talkEvidence').textContent,/19.8 m.*20.4 m.*N₂/);
  const confirm=session.buttons()[0];session.approach(false);confirm.onclick();
  assert.equal(desk.credits(),15);session.approach(true);confirm.onclick();confirm.onclick();
  assert.equal(desk.credits(),95);assert.equal(desk.installReader(),true);assert.equal(desk.installReader(),false);
  const restored=setup(session.save()).desk;
  assert.equal(restored.credits(),55);assert.equal(restored.hasStock,false);
  assert.equal(restored.state.assays[0].x,19.8);assert.equal(restored.state.signatureReader,true);
  assert.equal(restored.recordAssay({...sample,key:'neve/vent'}),true);
});

test('a radio tip leads to different local bids; delivery ends the premium without repricing the sale',()=>{
  const s=setup(),{desk}=s;
  desk.radioTick(1);desk.radioTick(1);
  assert.deepEqual(s.save().radio.map(e=>e.id),['shortage']);
  desk.recordAssay({key:'neve/liquid',x:19,y:22});
  for(const [port,price] of [['neve',56],['slo',80],['tal',140]]){
    s.approach(port);desk.open(true);s.finish();s.pick('채취 지점 제시');s.finish();
    assert.equal(s.buttons()[0].textContent,price+' 아크에 넘기죠.');
    if(port==='tal'){
      const confirm=s.buttons()[0];s.approach('slo');confirm.onclick();assert.equal(desk.credits(),15);
      s.approach('tal');confirm.onclick();confirm.onclick();
    }
    desk.close();
  }
  assert.equal(desk.credits(),155);assert.equal(desk.hasStock,false);
  assert.deepEqual(s.save().radio.map(e=>e.id),['shortage','dispatched']);
  desk.radioTick(45);const restored=setup(s.save());restored.desk.radioTick(46);
  assert.deepEqual(restored.save().radio.map(e=>e.id),['shortage','dispatched','supplied']);
  assert.equal(restored.desk.credits(),155);
  const markets=runInNewContext(readFileSync(join(__dirname,'..','markets.js'),'utf8')+'\nMarkets');
  assert.equal(markets.quote('tal','liquidNitrogen',80,true).price,80);
  assert.equal(markets.quote('tal','nitrogen',55,false).price,55);
  assert.equal(setup({assays:[{key:'neve/liquid',x:19,y:22,sold:true}]}).desk.credits(),95);
});

test('each reply is spoken in turn and leaving during a quote preserves the information',()=>{
  const s=setup(),{desk,get}=s;
  desk.recordAssay({key:'neve/liquid',x:20,y:22});
  s.approach('tal');desk.open(true);
  assert.equal(get('brokerDesk').hidden,true);
  assert.equal(get('fieldTalk').hidden,false);
  assert.equal(get('talkSpeaker').textContent,'바루');
  s.finish();s.pick('어떤 정보');
  assert.equal(get('talkSpeaker').textContent,'나');s.finish();
  assert.match(get('talkText').textContent,/냉각통/);
  s.pick('액체질소');assert.equal(get('talkSpeaker').textContent,'나');
  s.finish();assert.match(get('talkText').textContent,/140 아크/);
  const stale=s.buttons()[0];desk.close();stale.onclick();
  assert.equal(desk.credits(),15);assert.equal(desk.hasStock,true);
  desk.open(true);s.finish();s.pick('액체질소');s.finish();s.pick('다른 항구');
  assert.equal(get('talkSpeaker').textContent,'나');s.finish();
  assert.equal(get('talkSpeaker').textContent,'바루');assert.equal(desk.hasStock,true);
});

for (const [record,price,saved] of [
  ['슬로 항로 입구와 바깥길의 파편 수',120,{samples:[{id:'entrance',natural:2,scrap:1},{id:'edge',natural:1,scrap:0}]}],
  ['갈대자리 서쪽에서 푸른 점을 다시 찾을 구역',95,{sold:true,source:'relay',compared:true}],
  ['슬로 동쪽 하천의 새 취수 지점',65,{sold:true,field:true}]
]) test(record+' requires a visit, a proposal and a single confirmed sale',()=>{
  const {desk,approach,buttons,finish}=setup(saved),original=desk.credits();
  const find=name=>buttons().find(button=>button.textContent===name);
  desk.open();
  assert.ok(!buttons().some(b=>/제시|아크에 넘기죠./.test(b.textContent)));
  desk.close();desk.open(true);assert.equal(desk.active,false);
  approach(true);desk.open(true);finish();find(record+' 제시').onclick();finish();
  find('다른 항구도 알아볼게요.').onclick();finish();assert.equal(desk.credits(),original);
  find(record+' 제시').onclick();finish();
  const confirm=find(price+' 아크에 넘기죠.');
  approach(false);confirm.onclick();assert.equal(desk.credits(),original);
  approach(true);confirm.onclick();confirm.onclick();
  assert.equal(desk.credits(),original+price);
  assert.ok(!find(record+' 제시'));
});

test('Ruan follows the evidence, reassesses the pilot and holds the bid through the decision',()=>{
  const {desk,talk,approach,finish,pick}=setup({});
  desk.recordAssay({key:'neve/liquid',x:19.8,y:22.1});
  approach(true);desk.open(true);finish();
  pick('액체질소 채취 지점 제시');
  const settle=(seconds)=>{for(let t=0;t<seconds;t+=.05)talk.tick(.05)};
  settle(.30);assert.ok(talk.expression.read>.7&&talk.expression.scan===0);
  settle(1.2);assert.ok(talk.expression.scan>.85);
  talk.next();settle(.8);assert.ok(talk.expression.assess>.95&&talk.expression.read<.05);
  finish();settle(3);assert.ok(talk.expression.bid>.99&&talk.expression.assess<.01);
  pick('다른 항구');settle(1);assert.ok(talk.expression.bid<.01);
  desk.close();assert.ok(Object.values(talk.expression).every(v=>v===0));
});

test('the Slo river run earns its own water-source sale and preserves the existing ledger',()=>{
  const previous={signatureReader:true,assays:[{key:'slo/liquid',x:2,y:7,sold:true}]};
  const run=setup(previous,'?scene=slo-run');
  const {desk}=run;
  assert.equal(desk.hasStock,false);
  desk.radioTick(.05);
  assert.equal(desk.state.radio[0].id,'riverWater');
  desk.recordAssay({key:'slo/liquid',x:12.4,y:22.5});
  run.approach(true);desk.open(true);run.finish();run.pick('원수 채취 지점 제시');run.finish();
  assert.equal(run.buttons()[0].textContent,'54 아크에 넘기죠.');
  run.pick('다른 항구');run.finish();assert.equal(desk.hasStock,true);
  run.pick('원수 채취 지점 제시');run.finish();run.pick('54 아크에 넘기죠');
  assert.equal(desk.credits(),69);assert.equal(desk.hasStock,false);
  assert.deepEqual(run.save(),previous);
});

test('Slo pilot sells personal observations on foot, commissions once and keeps the new receiver after reload',()=>{
  const run=setup({},'?scene=slo-survey'),desk=run.desk;
  const fix={id:'fix',x:4810,y:120},lane={id:'lane',x:4890,y:-365,left:75,right:81};
  assert.equal(desk.recordFlight('lane',lane),false);
  assert.ok(desk.recordFlight('fix',fix));assert.equal(desk.recordFlight('fix',fix),false);
  run.approach(true);desk.open(true);run.finish();run.pick('발신 위치');run.finish();run.pick('넘기죠');run.finish();
  assert.equal(desk.credits(),105);run.pick('개조 ·');run.finish();run.pick('다음에');assert.equal(desk.credits(),105);
  run.pick('개조 ·');run.finish();run.pick('개조 의뢰 확정');run.finish();assert.equal(desk.credits(),10);
  assert.ok(!run.buttons().some(b=>b.textContent.includes('개조 ·')));
  const loaded=setup(run.save(),'?scene=slo-survey');
  assert.equal(loaded.desk.credits(),10);assert.equal(loaded.desk.state.observations.fix.x,4810);
  assert.ok(loaded.desk.recordFlight('lane',lane));loaded.approach(true);loaded.desk.open(true);loaded.finish();
  loaded.pick('안전 통과 방위');loaded.finish();loaded.pick('넘기죠');loaded.finish();assert.equal(loaded.desk.credits(),195);
});

test('inner salvage drifts continuously across the entrance while the dual receiver needs a transverse pass',()=>{
  const sim=['debris.js','slo-survey.js'].map(f=>readFileSync(join(__dirname,'..',f),'utf8')).join('\n');
  const {mission,field}=runInNewContext(sim+';({mission:SloSurvey,field:new DebrisField()})');
  mission.seed(field);
  const truss=field.rocks.filter(r=>r.trajectory)[1],before=truss.trajectory(10);
  field.sweepStart=10;
  assert.deepEqual(truss.trajectory(10),before);
  const moved=truss.trajectory(22);delete field.sweepStart;
  const original=truss.trajectory(22);
  assert.equal(Math.round(original.x-moved.x),185);
  const target=mission.site({surveyHull:true,fix:true},0),p={...target.point,vx:0,vy:0,vz:0};
  assert.equal(mission.sample(target,p,1,0).progress,0);
  p.vy=70;assert.equal(mission.sample(target,p,1,0).status,'cross');
  p.vy=0;p.vx=70;assert.ok(mission.sample(target,p,1,0).progress>0);
  const threat={x:p.x+120,y:p.y,z:0,vx:0,vy:0,r:20};
  assert.ok(mission.collisionCourse(p,[threat])<2);
  p.vx=-70;assert.equal(mission.collisionCourse(p,[threat]),null);
});

test('an older ledger starts with the popgun and a local laser purchase survives reload exactly once',()=>{
  const fresh=setup({});fresh.approach(true);fresh.desk.open(true);fresh.finish();
  fresh.pick('함선 파쇄 레이저');fresh.finish();assert.equal(fresh.desk.state.shipLaser,false);assert.equal(fresh.desk.credits(),15);
  const run=setup({fix:true,fixSold:true},'?scene=slo-survey');
  run.approach(true);run.desk.open(true);run.finish();run.pick('함선 파쇄 레이저');run.finish();run.pick('단발포를 더');
  assert.equal(run.desk.credits(),105);
  run.pick('함선 파쇄 레이저');run.finish();run.pick('레이저 장착 확정');run.finish();
  assert.equal(run.desk.credits(),35);assert.ok(!run.buttons().some(b=>b.textContent.includes('함선 파쇄 레이저')));
  const restored=setup(run.save(),'?scene=slo-survey');
  assert.ok(restored.desk.state.shipLaser);assert.equal(restored.desk.credits(),35);
});

test('the default voyage takes only secured wave readings to the counter and keeps one sale on reload',()=>{
  const v=setup({},''),sample={key:'slo/liquid',x:12,y:23.3};
  assert.equal(v.desk.recordAssay(sample),false);
  v.desk.state.voyage.fights.push({reports:['slo/liquid']});
  assert.equal(v.desk.recordAssay({...sample,key:'slo/vent'}),false);
  assert.equal(v.desk.recordAssay(sample),true);
  v.approach(true);v.desk.open(true);v.finish();v.pick('원수 채취 지점 제시');v.finish();
  v.buttons()[0].onclick();
  const restored=setup(v.save(),'?scene=voyage').desk;
  assert.equal(restored.state.assays[0].sold,true);
  assert.equal(restored.recordAssay(sample),false);
});
test('voyage pays once for the full convoy survey, in person, after four defenses',()=>{
  const scene='?scene=voyage',v=setup({},scene);
  const log=v.desk.state.voyage;
  assert.equal(v.desk.hasStock,false);
  log.fights.push({kills:530},{kills:515},{kills:510});log.leg=3;
  assert.equal(v.desk.hasStock,false);
  log.fights.push({kills:520});v.desk.checkpoint();
  const resumed=setup(v.save(),scene);
  assert.equal(resumed.desk.hasStock,true);
  resumed.desk.open(true);assert.equal(resumed.desk.active,false);
  resumed.approach(true);resumed.desk.open(true);resumed.finish();
  resumed.pick('수송선 통과 시점');resumed.finish();resumed.buttons()[0].onclick();
  const finished=setup(resumed.save(),scene);
  assert.equal(finished.desk.hasStock,false);
  assert.equal(finished.desk.credits(),75);
  assert.equal(finished.desk.state.voyage.fights.length,4);
  finished.desk.reset();assert.equal(finished.desk.credits(),15);
  assert.equal(finished.desk.state.voyage.leg,0);
  assert.equal(finished.desk.state.voyage.fights.length,0);
  assert.equal(setup(resumed.save()).desk.state.voyage,undefined);
});
