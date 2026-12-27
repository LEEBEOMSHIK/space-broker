const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const source = ['debris.js','navigation.js','slo-survey.js','route-survey.js','field-environment.js','markets.js','conversation.js','voyage.js','contracts.js','epilogue.js','broker.js'].map(f=>readFileSync(join(__dirname,'..',f),'utf8')).join('\n');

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
  let storage=JSON.stringify(saved),key,blocked=false;
  const sessionStorage = {getItem:()=>storage,setItem:(k,value)=>{if(blocked)throw Error('simulated quota');key=k;storage=value}};
  const account=runInNewContext(readFileSync(join(__dirname,'..','station-account.js'),'utf8')+'\nStationAccount');
  const {desk,talk,voyage} = runInNewContext(source+'\n;({desk:BrokerDesk,talk:Conversation,voyage:Voyage})',{document,sessionStorage,localStorage:sessionStorage,location:{search},URLSearchParams,StationAccount:{...account,read:()=>({board:{matched:true,endings:{}}}),lastSale:()=>({port:'tal',price:144})}});
  let nearby=false,receipts=0;
  desk.init({nearRuin:id=>nearby===id,nearSettler:()=>['heru','ruan'].includes(nearby)?nearby:null,canTrade:()=>nearby===true?'slo':nearby,message(){},refresh(){},resume(){},paid(){receipts++}});
  const finish=()=>{for(let n=0;n<12&&!get('talkNext').hidden;n++)get('talkNext').onclick()};
  const pick=text=>get('talkChoices').children.find(b=>b.textContent.includes(text)).onclick();
  return {desk,talk,voyage,blockSave:value=>blocked=value,get receipts(){return receipts},storageKey:()=>key,finish,pick,save:()=>JSON.parse(storage),get,approach(value){nearby=value},buttons:()=>get(desk.talking?'talkChoices':'offerActions').children};
}

test('Earth sale requires a local buyer and explicit confirmation, survives reload, never repeats',()=>{
  for(const [port,price] of [['slo',640],['neve',858],['tal',966]]){
    const r=reliefRun(),v=r.desk.state.voyage;
    v.journey.fit.earthSale=true;
    r.approach(port);r.desk.open(true);r.finish();
    function terms(){r.pick('지구 좌표');r.finish();r.pick('독점 판매');r.finish()}
    terms();r.pick('일단');r.finish();assert.equal(v.journey.ending,undefined);
    terms();const confirm=r.buttons().find(b=>b.textContent.includes(price+'아크')).onclick;
    r.approach(false);confirm();assert.equal(r.desk.credits(),15);
    r.approach(port);confirm();confirm();
    assert.equal(r.receipts,1);assert.equal(v.journey.trades.length,1);
    const copy=setup(r.save(),'?scene=cycle');
    assert.equal(copy.desk.credits(),15+price);
    assert.equal(copy.desk.state.voyage.journey.ending.port,port);
    copy.approach('slo');copy.desk.open(true);copy.finish();
    assert.ok(!copy.buttons().some(b=>b.textContent.includes('지구 좌표')));
  }
});

function reliefRun(){
  const r=setup({},'?scene=cycle'),v=r.desk.state.voyage;
  Object.assign(v,{leg:1,journey:{launched:true,fit:{trust:{neve:2,tal:1}}},difficulty:'easy',contracts:{0:[],1:[]},ruanJob:true});
  v.fights.push({reports:[]},{reports:['neve/vent','neve/liquid']});
  for(const key of v.fights[1].reports)assert.ok(r.desk.recordAssay({key,x:12,y:14}));
  return r;
}
function deliver(r,port,q,price){
  r.approach(port);r.desk.open(true);r.finish();r.pick(q);r.finish();
  assert.equal(r.buttons()[0].textContent,price+' 아크에 넘기죠.');
  r.pick('넘기죠');r.finish();r.desk.close();
}
test('Trading liquid nitrogen locally discloses the lost signal without a signed commission',()=>{
  const r=reliefRun();
  r.approach('neve');r.desk.open(true);r.finish();r.pick('액체질소');
  const lines=[];
  for(let i=0;i<18&&!r.get('talkNext').hidden;i++){
    r.get('talkNext').onclick();lines.push(r.get('talkText').textContent);
  }
  assert.match(lines.join(' '),/호출 신호도 다음 항해/);
  r.pick('다른 항구');r.finish();r.desk.close();
  assert.equal(r.receipts,0);
  assert.ok(!r.desk.state.assays.find(x=>x.key==='neve/liquid').sold);
});
test('A failed sale preserves the sample and emergency without a dispatch or credit, then retries once',()=>{
  const r=reliefRun(),v=r.desk.state.voyage;
  r.approach('neve');r.desk.open(true);r.finish();r.pick('질소 기체');r.finish();
  const before=r.desk.credits(),messages=r.desk.state.radio.length;
  r.blockSave(true);r.pick('넘기죠');r.finish();
  assert.equal(r.desk.credits(),before);
  assert.equal(v.journey.trades?.length||0,0);
  assert.equal(r.desk.state.radio.length,messages);
  assert.equal(r.desk.crisis('neve').phase,'shortage');
  assert.equal(r.receipts,0);
  r.blockSave(false);r.pick('질소 기체');r.finish();r.pick('넘기죠');r.finish();
  assert.equal(r.receipts,1);
  assert.equal(r.save().voyage.journey.trades.length,1);
  assert.equal(r.desk.crisis('neve').phase,'inbound');
});
test('Expedition clocks follow play only. Correct gas and coolant buyers restart separate facilities across a reload',()=>{
  const r=reliefRun(),v=r.desk.state.voyage;
  v.journey.launched=false;r.desk.radioTick(3000);
  assert.equal(r.desk.crisis('neve').seconds,3000);
  v.journey.launched=true;v.seconds=2400;r.desk.radioTick(2400);
  assert.equal(r.desk.crisis('neve').bonus,25);
  assert.equal(r.desk.crisis('tal').bonus,10);
  deliver(r,'neve','질소 기체',103);
  assert.equal(r.desk.crisis('neve').phase,'inbound');
  assert.equal(r.desk.crisis('tal').phase,'shortage');
  v.leg=2;v.fights.push({reports:[]});
  deliver(r,'tal','액체질소',162);
  r.desk.radioTick(45);r.desk.checkpoint();
  const copy=setup(r.save(),'?scene=cycle').desk;
  assert.equal(copy.crisis('neve').seconds,15);
  assert.equal(copy.crisis('tal').seconds,45);
  copy.radioTick(15);assert.equal(copy.crisis('neve').risk,0);
  copy.radioTick(29);assert.equal(copy.crisis('tal').seconds,1);
  copy.radioTick(1);copy.radioTick(900);
  assert.equal(copy.crisis('tal').phase,'safe');
  for(const id of ['neveNeed','neveInbound','neveSafe','dispatched','supplied'])
    assert.equal(copy.state.radio.filter(e=>e.id===id).length,1);
});
test('Exclusive local sale cannot dispatch Tal. An offline observatory still buys gas without urgency pay',()=>{
  const r=reliefRun();
  r.desk.radioTick(1);deliver(r,'neve','액체질소',116);
  r.desk.radioTick(3900);
  assert.equal(r.desk.crisis('tal').phase,'offline');
  assert.equal(r.desk.crisis('neve').phase,'offline');
  assert.equal(r.desk.crisis('neve').bonus,0);
  deliver(r,'neve','질소 기체',83);
  const copy=setup(r.save(),'?scene=cycle').desk;
  copy.radioTick(60);
  assert.equal(copy.crisis('neve').phase,'safe');
  assert.equal(copy.crisis('tal').risk,100);
  assert.equal(copy.hasStock,false);
  assert.ok(copy.state.radio.some(e=>e.id==='talPassed'));
  assert.ok(!copy.state.radio.some(e=>['talLast','talLimit','dispatched'].includes(e.id)));
});
test('A pre-network voyage with a tanker in transit keeps the old remaining time',()=>{
  const r=reliefRun();deliver(r,'tal','액체질소',147);
  const saved=r.save();delete saved.crises.tal;saved.deliveryTime=47;
  const d=setup(saved,'?scene=cycle').desk;
  assert.equal(d.crisis('tal').seconds,43);
  d.radioTick(43);assert.equal(d.crisis('tal').phase,'safe');
});
test('A signed sample job flags the local offer, keeps the bonus out of ship cash and warns at the wrong port',()=>{
  const run=setup({},'?scene=cycle'),{desk}=run;
  const journey={launched:true,fit:{order:'slo',archived:[]}};
  Object.assign(desk.state.voyage,{journey,difficulty:'easy',contracts:{0:[]},ruanJob:true});
  desk.state.voyage.fights.push({reports:['slo/liquid']});
  assert.ok(desk.recordAssay({key:'slo/liquid',x:12,y:23}));
  run.approach(true);desk.open(true);run.finish();
  run.pick('◆ 의뢰');run.finish();
  assert.match(run.get('talkEvidence').textContent,/귀환 수당 \+35/);
  assert.equal(journey.trades,undefined);
  run.pick('넘기죠');run.finish();
  assert.equal(journey.trades[0].key,'slo/liquid');
  assert.equal(desk.credits(),15+journey.trades[0].price);
  desk.close();
  journey.fit.order='tal';
  desk.state.voyage.leg=1;
  desk.state.voyage.fights.push({reports:['neve/liquid']});
  assert.ok(desk.recordAssay({key:'neve/liquid',x:19,y:22}));
  run.approach('neve');desk.open(true);run.finish();
  run.pick('액체질소');run.finish();
  assert.match(run.get('talkEvidence').textContent,/바루 의뢰/);
});
test('A previous sale is a comparison only. A new deal enters the voyage ledger at the signed price.',()=>{
  const run=setup({},'?scene=cycle'),{desk}=run;
  Object.assign(desk.state.voyage,{journey:{},difficulty:'normal',contracts:{0:[]},ruanJob:true});
  desk.state.samples=[{natural:1,scrap:2},{natural:3,scrap:2}];
  run.approach(true);desk.open(true);run.finish();
  run.pick('파편 수 제시');run.finish();
  assert.match(run.get('talkEvidence').textContent,/바루 144/);
  run.pick('다른 항구');run.finish();
  assert.equal(desk.state.voyage.journey.trades,undefined);
  run.pick('파편 수 제시');run.finish();run.pick('넘기죠');run.finish();
  const entries=run.save().voyage.journey.trades;
  assert.equal(entries.length,1);
  assert.equal(entries[0].price,132);
  assert.equal(entries[0].port,'slo');
  assert.equal(entries[0].key,'sold');
});
test('the station quotes the actual Slo price and accepting creates no samples or payment',()=>{
  for(const [difficulty,risk,expected] of [['easy',[],120],['normal',[],132],['hard',['flank'],156]]){
    const run=setup({},'?scene=cycle'),{desk}=run;
    Object.assign(desk.state.voyage,{difficulty,contracts:{0:risk},ruanJob:true});
    assert.equal(desk.sloOffer().price,expected);
    assert.equal(desk.credits(),15);
    assert.equal(desk.routeReady,false);
    assert.equal(desk.hasStock,false);
    desk.checkpoint();
    assert.equal(setup(run.save(),'?scene=cycle').desk.state.voyage.ruanJob,true);
    desk.state.samples=[{natural:1,scrap:2},{natural:3,scrap:2}];
    run.approach(true);desk.open(true);run.finish();
    run.pick('파편 수 제시');run.finish();run.pick('넘기죠');run.finish();
    assert.equal(desk.credits(),15+expected);
  }
});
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
test('Slo special intel adds actual revenue without advancing the two required receipts',()=>{
  const {desk,voyage}=setup({},'?scene=cycle'),state=desk.state;
  Object.assign(state,{samples:[{},{}],sold:true,payments:{sold:120,specialSold:92},
    assays:[{key:'slo/liquid',paid:54,sold:false}]});
  Object.assign(state.voyage,{dock:{x:8,y:12},fights:[{}]});
  const progress=()=>voyage.cycleProgress(state);
  assert.equal(progress().earned,120);
  state.specialSold=true;
  assert.equal(progress().stage,3);
  assert.equal(progress().earned,212);
  state.assays[0].sold=true;
  assert.equal(progress().stage,4);
  assert.equal(progress().sales,2);
  assert.equal(progress().earned,266);
  assert.equal(desk.credits(),281);
  state.drive=true;
  assert.equal(progress().earned,266);
  assert.equal(desk.credits(),181);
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
  assert.equal(run.receipts,2);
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

function waterRun(){
  const run=setup({},'?scene=cycle'),d=run.desk;
  Object.assign(d.state.voyage,{difficulty:'easy',contracts:{0:[]},dock:{x:8,y:12},fights:[{reports:['slo/liquid']}]});
  for(const [x,y] of [[1490,85],[2240,195]])assert.ok(d.surveyRoute({x,y,z:0},[]));
  assert.ok(d.recordAssay({key:'slo/liquid',x:12,y:23}));
  run.approach(true);
  return run;
}
function sellWaterIntel(run,label,accept=true){
  run.desk.open(true);run.finish();run.pick(label);run.finish();
  const prior=run.desk.crisis().seconds;
  run.desk.radioTick(900);
  assert.equal(run.desk.crisis().seconds,prior);
  run.pick(accept?'넘기죠':'다른 항구');run.finish();run.desk.close();
}
test('the same last 90 seconds either restore Slo or permanently close this market',()=>{
  for(const accept of [false,true]){
    const run=waterRun(),d=run.desk;
    assert.equal(d.crisis().risk,20);
    d.radioTick(1200);
    assert.equal(d.sloOffer().price,132);
    d.radioTick(1110);
    assert.equal(d.crisis().risk,97);
    assert.equal(d.sloOffer().price,150);
    sellWaterIntel(run,'파편 수 제시',accept);
    assert.equal(run.receipts,Number(accept));
    d.radioTick(45);d.checkpoint();
    const again=setup(run.save(),'?scene=cycle'),restored=again.desk;
    assert.equal(restored.crisis().seconds,45);
    restored.radioTick(45);
    restored.radioTick(7000);
    assert.equal(restored.crisis().phase,accept?'safe':'lost');
    assert.equal(restored.crisis().risk,accept?0:100);
    assert.equal(restored.credits(),accept?165:15);
    assert.equal(restored.state.radio.filter(e=>e.id===(accept?'sloSafe':'sloLost')).length,1);
    assert.equal(setup(again.save(),'?scene=cycle').desk.crisis().risk,accept?0:100);
    again.approach(true);restored.open(true);
    assert.equal(restored.talking,accept);
    if(!accept){
      assert.equal(restored.sloOffer(),null);
      const progress=again.voyage.cycleProgress(restored.state);
      assert.equal(progress.earned,0);
      assert.equal(progress.sales,0);
      assert.equal(again.voyage.finishCycle(restored.state,'neve',{thermal:true,cryo:true}),false);
      again.approach('tal');restored.open(true);assert.equal(restored.talking,true);
    }
    restored.reset();
    assert.equal(restored.crisis().risk,20);
  }
});
test('a local intake halves depletion after sale and only in Slo',()=>{
  for(const buyer of [true,'tal']){
    const run=waterRun(),d=run.desk;
    d.radioTick(1200);
    run.approach(buyer);sellWaterIntel(run,'원수 채취 지점 제시');
    const again=setup(run.save(),'?scene=cycle').desk;
    assert.equal(again.crisis().seconds,buyer===true?2400:1200);
    again.radioTick(1200);
    assert.equal(again.crisis().risk,buyer===true?80:100);
    assert.equal(again.crisis('tal').phase,'normal');
  }
});
test('old receipts remain valid, a foreign sale does not dispatch a Slo tanker',()=>{
  assert.equal(setup({sold:true},'?scene=cycle').desk.crisis().phase,'safe');
  const run=waterRun();run.approach('tal');sellWaterIntel(run,'파편 수 제시');
  assert.equal(setup(run.save(),'?scene=cycle').desk.crisis().phase,'shortage');
});
test('critical water delivery can buy time, then a last-second route sale saves Slo',()=>{
  const run=waterRun(),d=run.desk;
  d.radioTick(2310);
  sellWaterIntel(run,'원수 채취 지점 제시');
  assert.equal(d.credits(),83);
  assert.equal(d.crisis().seconds,180);
  d.radioTick(90);
  assert.equal(d.crisis().risk,98);
  assert.equal(d.crisis().seconds,90);
  d.radioTick(89.95);
  assert.equal(d.crisis().risk,99);
  sellWaterIntel(run,'파편 수 제시',false);
  sellWaterIntel(run,'파편 수 제시');
  assert.equal(d.crisis().phase,'inbound');
  assert.equal(d.credits(),233);
  d.radioTick(90);
  assert.equal(d.crisis().phase,'safe');
  assert.equal(d.state.radio.some(e=>e.id==='sloLost'),false);
});
test('loss only retires Slo objectives, not combat or the next port',()=>{
  const {desk:d,voyage:v}=setup({},'?scene=voyage');
  const state=d.state,trip=state.voyage;
  d.radioTick(2400);
  const suit={thermal:true,cryo:true};
  assert.ok(v.clearance(trip,state,'neve',suit));
  trip.fights.push({reports:[]});
  assert.ok(v.clearance(trip,state,'neve',{}));
  assert.equal(v.clearance(trip,state,'neve',suit),'');
  trip.leg=1;
  assert.equal(v.task(trip,state),'liquid');
  trip.leg=3;
  assert.equal(v.task(trip,state),'defend');
  assert.equal(state.convoySold,false);
});

test('Slo evacuation opens a separate route to resettlement, two on-site findings and one in-person sale',()=>{
  let run=waterRun();
  const d=run.desk,v=run.voyage,s=d.state,trip=s.voyage;
  d.radioTick(2400);
  run.approach('relay');assert.equal(d.inspectRuin('relay'),false);
  assert.equal(v.arrive(trip,s,'neve'),true);d.arriveAtCamp();d.arriveAtCamp();
  assert.equal(s.radio.filter(r=>r.id==='neveCamp').length,1);
  run.approach('heru');d.greetResident();run.finish();
  assert.equal(d.settler,'heru');assert.ok(s.metHeru);
  run.pick('나루에 두고');run.finish();d.close();
  trip.fights.push({reports:['neve/vent','neve/liquid']});
  assert.ok(v.arrive(trip,s,'tal'));trip.fights.push({reports:['tal/vent']});
  assert.ok(v.arrive(trip,s,'slo'));
  run.approach('relay');assert.equal(d.inspectRuin('relay'),false);
  trip.fights.push({reports:[]});
  assert.equal(v.task(trip,s),'relay');
  run.approach('vault');assert.equal(d.inspectRuin('vault'),false);
  assert.equal(d.inspectRuin('relay'),false);
  run.approach('relay');assert.ok(d.inspectRuin('relay'));assert.equal(d.inspectRuin('relay'),false);
  assert.equal(v.task(trip,s),'vault');
  assert.ok(v.clearance(trip,s,'neve',{thermal:true,cryo:true}));
  run=setup(run.save(),'?scene=cycle');
  const desk=run.desk,state=desk.state,t=state.voyage;
  run.approach('vault');assert.ok(desk.inspectRuin('vault'));
  assert.equal(v.task(t,state),'depart');
  assert.equal(v.clearance(t,state,'neve',{thermal:true,cryo:true}),'');
  assert.equal(v.clearance(t,state,'tal',{thermal:true,cryo:true})!=='',true);
  assert.equal(v.arrive(t,state,'neve'),true);
  assert.equal(v.port(t),'neve');assert.equal(t.fights.length,4);
  assert.equal(v.task(t,state),'trade');
  run.approach('tal');desk.open(true);run.finish();
  assert.ok(!run.buttons().some(b=>b.textContent.includes('정수막')));desk.close();
  run.approach('neve');sellWaterIntel(run,'정수막',false);
  desk.radioTick(25);
  assert.equal(desk.intakeOnline,false);
  assert.equal(desk.credits(),15);sellWaterIntel(run,'정수막');
  assert.equal(desk.credits(),125);
  desk.radioTick(10);
  assert.equal(desk.intakeOnline,false);
  run.approach('heru');desk.greetResident();run.finish();
  desk.radioTick(100);
  assert.equal(desk.intakeOnline,false);
  run.pick('어디에 쓰나요');run.finish();desk.close();
  const copy=setup(run.save(),'?scene=cycle');
  const restored=copy.desk.state;
  assert.equal(v.port(restored.voyage),'neve');
  assert.equal(v.task(restored.voyage,restored),'done');
  assert.equal(copy.desk.credits(),125);assert.equal(copy.desk.crisis().phase,'lost');
  assert.equal(restored.sold,false);assert.equal(restored.ruinIntel,true);
  copy.approach('neve');copy.desk.open(true);copy.finish();
  assert.ok(!copy.buttons().some(b=>b.textContent.includes('정수막')));
  copy.desk.close();
  copy.desk.radioTick(7);assert.equal(copy.desk.intakeOnline,false);
  copy.desk.radioTick(1);assert.equal(copy.desk.intakeOnline,true);
  const revisit=setup(copy.save(),'?scene=cycle');
  assert.equal(revisit.desk.intakeOnline,true);
  revisit.desk.radioTick(50);
  assert.equal(revisit.desk.state.radio.filter(e=>e.id==='neveWater').length,1);
  assert.equal(revisit.desk.credits(),125);
  for(const id of ['heru','ruan']){
    revisit.approach(id);revisit.desk.greetResident();revisit.finish();
    revisit.pick('새 취수장');revisit.finish();revisit.desk.close();
  }
  copy.desk.reset();
  assert.equal(copy.desk.intakeOnline,false);
  assert.equal(copy.desk.state.ruinSold,false);assert.equal(copy.desk.state.metHeru,false);
});
test('healthy Slo still uses the original counter on return',()=>{
  const run=waterRun();sellWaterIntel(run,'파편 수 제시');
  const {desk:d,voyage:v}=run,s=d.state;
  s.voyage.leg=3;s.voyage.fights.push({},{},{});
  run.approach('relay');assert.equal(d.inspectRuin('relay'),false);
  assert.equal(v.task(s.voyage,s),'trade');assert.equal(v.nextPort(s.voyage,s),undefined);
});
test('settlers yield to a nearby pilot and make independent deliveries without sharing the tap',()=>{
  const camp=runInNewContext(readFileSync(join(__dirname,'..','slo-settlement.js'),'utf8')+';SloSettlement.create()');
  const {heru,people}=camp;
  const parked=[heru.x,heru.y];
  const seen=new Set();
  for(let i=0;i<3600;i++){
    camp.step(1/60,i<180?{x:24.6,y:12.6}:{x:50,y:50},()=>true);
    if(i<180)assert.deepEqual([heru.x,heru.y],parked);
    assert.ok(people.filter(p=>p.mode==='fill').length<=1);
    for(const p of people)if(p.mode==='pour')seen.add(p.name);
  }
  assert.deepEqual([...seen].sort(),['carrier','heru']);
});
