const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
function account(){
  const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
  const scripts=['station-account','flight-craft','debris','slo-route','expedition']
    .map(id=>fs.readFileSync(require.resolve('../'+id+'.js'),'utf8')).join('\n');
  return {...vm.runInNewContext(scripts+';({StationAccount,FlightCraft,DebrisField,Expedition})',
    {localStorage:storage,initialBrokerCredits:15,structuredClone,HybridFlight:{impact(){}}}),storage};
}
function voyage(serial='slo',cash=281){
  return {craft:'C',completed:true,journey:{serial},receipt:{cash,sales:3,seconds:503,visits:['slo'],sectors:7,defenses:1}};
}
function play(a,serial,seconds){
  const v=voyage(serial,15);
  v.receipt.seconds=seconds;v.receipt.sales=0;
  a.embark(v,{});v.journey.launched=true;
  return v;
}
test('Faction gains settle once, reward the exclusive buyer, cap at three and carry over on a new launch',()=>{
  const {StationAccount:a,storage}=account();
  const old=a.empty();delete old.trust;storage.setItem(a.slot,JSON.stringify(old));
  const v=play(a,'aid',40);
  v.journey.trades=[{port:'neve',key:'neve/liquid',price:105},{port:'neve',key:'neve/vent',price:75},
    {port:'slo',key:'intelC',price:90},{port:'tal',key:'neve/liquid',price:140},{port:'slo',key:'tal/vent',price:40}];
  assert.equal(a.commission(v).trust.neve,2);
  assert.equal(a.read().trust.neve,0);
  a.settle(v);a.settle(v);
  assert.deepEqual({...a.read().trust},{slo:1,neve:2,tal:0});
  assert.equal(v.journey.fit.trust.neve,0);
  const next=play(a,'again',35);
  assert.equal(next.journey.fit.trust.neve,2);
  next.journey.trades=v.journey.trades;
  assert.equal(a.settle(next).trust.neve,3);
  assert.equal(a.commission(next,a.read()).trust.neve,1);
});
test('Station orders persist through aborted sales, lock on launch and pay once at the right port',()=>{
  const {StationAccount:a}=account();
  assert.equal(a.read().board.active,null);
  assert.equal(a.selectOrder('earth',null),null);
  assert.ok(a.selectOrder('tal',null));
  assert.equal(a.selectOrder('neve',null),null);
  const first=play(a,'wrong',45);
  first.receipt.sales=1;
  first.journey.trades=[{port:'neve',key:'neve/liquid',price:75}];
  assert.equal(a.settle(first).board.active,'tal');
  assert.equal(a.read().balance,0);
  assert.deepEqual(Object.keys(a.read().board.plates),[]);
  const v=play(a,'right',78);
  assert.equal(v.journey.fit.order,'tal');
  v.receipt.sales=1;
  v.journey.trades=[{port:'tal',key:'neve/liquid',price:120}];
  v.receipt.cash=135;
  a.selectOrder('neve','tal');
  a.embark(v,{});
  assert.equal(a.commission(v).bonus,110);
  assert.equal(a.read().balance,0);
  const paid=a.settle(v);
  assert.equal(paid.board.active,'neve');
  assert.equal(paid.balance,230);
  assert.equal(paid.sales,2);
  assert.equal(paid.research.data,2);
  assert.equal(a.settle(v).balance,230);
  assert.equal(a.selectOrder('tal','neve'),null);
  assert.equal(a.selectOrder(null,'neve').board.active,null);
  assert.equal(a.compare(),null);
});
test('Independent voyages merge original observations without duplicate payment or extra research credit',()=>{
  const {StationAccount:a}=account();
  for(const [i,p] of ['slo','neve','tal'].entries()){
    assert.ok(a.selectOrder(p,null));
    const v=play(a,'trip-'+p,50);
    v.receipt.sales=1;
    v.journey.trades=[{key:a.orders[p].key,port:p,price:30}];
    const saved=JSON.parse(JSON.stringify(v));
    const result=a.settle(saved);
    assert.equal(result.board.plates[p],i+1);
    assert.equal(result.board.paid[p],i+1);
    assert.equal(result.board.active,null);
    if(i<2)assert.equal(a.compare(),null);
  }
  assert.ok(a.compare().board.matched);
  const repeat=play(a,'trip-extra',60);
  repeat.receipt.sales=1;
  repeat.journey.trades=[{key:'slo/liquid',port:'slo',price:30}];
  const end=a.settle(repeat);
  assert.equal(end.board.plates.slo,1);
  assert.equal(end.history[0].commission.plates.length,0);
  assert.equal(end.balance,215);
  assert.equal(end.research.data,4);
});
test('Archive three receipts in one voyage, keep clues past history eviction and require explicit comparison',()=>{
  const {StationAccount:a}=account();
  a.selectOrder('slo',null);
  const v=play(a,'long',520);
  v.receipt.sales=3;
  v.journey.trades=Object.entries(a.orders).map(([port,{key}])=>({port,key,price:30}));
  const end=a.settle(v);
  assert.equal(end.board.active,null);
  assert.equal(end.history[0].amount,35);
  assert.equal(end.board.matched,false);
  assert.equal(a.commission(v,end).plates.length,3);
  assert.equal(a.commission(v,end).bonus,35);
  const next=play(a,'after',40);
  assert.equal(next.journey.fit.archived.length,3);
  for(let i=0;i<14;i++)a.settle(play(a,'other'+i,1));
  assert.ok(a.compare().board.matched);
  assert.equal(a.compare(),null);
  assert.equal(a.settle(v).balance,35);
  assert.equal(a.read().history.length,12);
});
test('Prepay exactly one queued tier, reject stale confirmations and refund both resources once',()=>{
  const {StationAccount:a}=account();
  a.settle(voyage());
  assert.equal(a.reserve('crew',1,null),null);
  const started=a.study('flight',0);
  assert.equal(a.reserve('flight',1,'flight1'),null);
  assert.equal(a.reserve('crew',1,'crew1'),null);
  const q=a.reserve('flight',2,'flight1');
  assert.equal(q.balance,26);
  assert.equal(q.research.data,0);
  assert.equal(a.reserve('crew',1,'flight1'),null);
  assert.equal(a.cancelReservation('flight',1),null);
  assert.deepEqual(a.cancelReservation('flight',2),started);
  assert.equal(a.cancelReservation('flight',2),null);
  assert.ok(a.reserve('crew',1,'flight1'));
});
test('Sales let a queued tier consume surplus once, including partial and exact finishes',()=>{
  for(const [seconds,sales,active,remaining,credit] of [
    [50,1,1,40,0],[90,1,2,180,0],[350,0,2,180,0],[150,1,2,120,0],
    [270,1,0,0,0],[293.6,1,0,0,23],[500,1,0,0,60]
  ]){
    const {StationAccount:a}=account();
    a.settle(voyage());
    a.study('arsenal',0);
    const paid=a.reserve('arsenal',2,'arsenal1');
    const v=play(a,'paired',seconds);v.receipt.sales=sales;
    const preview=a.progress(paid,v,seconds);
    assert.equal(preview.next.remaining,active===1?180:remaining);
    assert.equal(a.read().research.arsenal,0);
    const settled=a.settle(v),lab=settled.research;
    assert.equal(lab.job?.rank??0,active);
    assert.equal(lab.job?.remaining??0,remaining);
    assert.equal(!!lab.queue,active===1);
    assert.equal(lab.credit??0,credit);
    assert.equal(lab.arsenal,active?active-1:2);
    assert.equal(settled.history[0].finished.length,lab.arsenal);
    assert.equal(JSON.stringify(a.settle(structuredClone(v))),JSON.stringify(settled));
    if(active===2)assert.equal(a.settle(play(a,'end',remaining)).research.arsenal,2);
  }
});
test('A paid reservation survives short flights and cannot alter an already launched roster',()=>{
  const {StationAccount:a}=account();
  a.settle(voyage());a.study('arsenal',0);a.reserve('crew',1,'arsenal1');
  a.settle(play(a,'brief',35));
  const v=play(a,'sell',175);v.receipt.sales=1;
  const lab=a.settle(v).research;
  assert.equal(lab.crew,1);assert.equal(lab.arsenal,1);
  assert.ok(!v.journey.fit.roster.includes('bot'));
  assert.ok(play(a,'later',0).journey.fit.roster.includes('bot'));
  assert.equal(a.cancelReservation('crew',1),null);
});
test('Reject reservation if either cost is missing and ignore queues absent at launch',()=>{
  const {StationAccount:a}=account(),v=voyage('one',105);
  v.receipt.sales=1;a.settle(v);a.study('arsenal',0);
  assert.equal(a.reserve('crew',1,'arsenal1'),null);
  const trip=play(a,'locked',390);trip.receipt.sales=1;
  a.settle(voyage('funds'));
  a.reserve('crew',1,'arsenal1');
  const lab=a.settle(trip).research;
  assert.equal(lab.job.remaining,120);
  assert.equal(lab.credit,0);
});
test('Paired research settles six tiers across three funded departures without spending twice',()=>{
  const {StationAccount:a}=account();
  a.settle(voyage('funds'));
  for(const track of ['arsenal','flight','crew']){
    assert.ok(a.study(track,0));
    assert.ok(a.reserve(track,2,track+'1'));
    const trip=play(a,track,360);
    trip.receipt.sales=3;
    trip.receipt.cash=281;
    const state=a.settle(trip);
    assert.equal(state.research[track],2);
    assert.equal(state.history[0].finished.length,2);
    assert.equal(state.research.credit,60);
    assert.ok(!state.research.queue&&!state.research.job);
  }
  assert.equal(a.read().balance,4*266-180-240-210);
  assert.equal(a.read().research.data,3);
  assert.ok(a.unlocked(a.read(),'L')&&a.unlocked(a.read(),'time'));
});
test('Only a sale on the completing trip carries excess into one subsequent study',()=>{
  for(const [duration,sales,credit] of [[119,1,0],[144.7,1,24],[400,0,0],[400,1,60]]){
    const {StationAccount:a}=account();
    a.settle(voyage('seed',5000));
    a.study('flight',0);
    const v=play(a,'research',duration);v.receipt.sales=sales;
    const lab=a.settle(v).research;
    assert.equal(lab.credit??0,credit);
    if(duration<120){
      assert.equal(lab.job.remaining,1);
      continue;
    }
    const next=a.study('crew',0).research;
    assert.equal(next.job.remaining,120-credit);
    assert.equal(next.credit,0);
    assert.equal(a.settle(v).research.credit,0);
    assert.equal(a.read().research.job.remaining,120-credit);
  }
});
test('Fund one project. Count only launched voyage time and carry partial work across settlements',()=>{
  const {StationAccount:a}=account();
  assert.equal(a.study('crew',0),null);
  const start=a.settle(voyage());
  assert.equal(start.research.data,3);
  assert.equal(a.upgrade('bot',0,0),null);
  assert.equal(a.buy('H','plate',0),null);
  const paid=a.study('crew',0);
  assert.equal(paid.research.data,2);assert.equal(paid.balance,196);
  assert.equal(a.study('flight',0),null);
  assert.equal(a.study('crew',0),null);
  const v=play(a,'first',44);
  assert.equal(a.progress(paid,v,44).remaining,76);
  const first=a.settle(v);assert.equal(first.research.job.remaining,76);
  assert.equal(a.settle(v).research.job.remaining,76);
  assert.equal(a.progress(first,v,44).remaining,76);
  const next=play(a,'second',76);
  assert.ok(!next.journey.fit.roster.includes('bot'));
  const complete=a.settle(next);
  assert.equal(complete.research.job,undefined);
  assert.ok(a.unlocked(complete,'bot'));assert.ok(!a.unlocked(complete,'time'));
  assert.ok(play(a,'third',30).journey.fit.roster.includes('bot'));
  assert.ok(a.upgrade('bot',0,0));assert.equal(a.study('crew',0),null);
  assert.equal(a.study('crew',1).research.data,0);
});
test('All branches, all weapon caps and per-pilot launch snapshots',()=>{
  const {StationAccount:a}=account();
  const v=voyage('bank',50000);v.receipt.sales=9;
  a.settle(v);
  assert.ok(a.upgrade('well',1,0));
  assert.equal(a.upgrade('well',1,0),null);
  assert.equal(a.upgrade('well',1,1),null);
  const old=play(a,'old',0);
  for(const key of ['arsenal','crew','flight'])for(let rank=0;rank<2;rank++){
    const job=a.study(key,rank).research.job;
    const end=a.settle(play(a,key+rank,job.seconds));
    assert.equal(end.research[key],rank+1);
    assert.equal(a.study(key,rank),null);
  }
  for(const id of a.access.crew.flat())for(const slot of [0,1]){
    while(a.weaponLevel(a.read(),id,slot)<3){
      const n=a.weaponLevel(a.read(),id,slot);
      assert.ok(a.upgrade(id,slot,n));
    }
    assert.equal(a.upgrade(id,slot,3),null);
  }
  assert.equal(a.read().research.data,0);
  a.embark(old,{});
  assert.equal(old.journey.fit.weapons.well[1],1);
  assert.equal(old.journey.fit.roster.length,3);
  assert.equal(play(a,'latest',0).journey.fit.roster.length,8);
});
test('Preserve legacy hull investments, saved crew and earned data without issuing another deposit',()=>{
  const {StationAccount:a,storage}=account();
  storage.setItem(a.slot,JSON.stringify({balance:55,earned:160,sales:2,ships:{K:{drive:1}},paid:['old'],history:[{craft:'D'}]}));
  const all=a.read();
  assert.ok(a.unlocked(all,'D')&&a.unlocked(all,'K'));
  assert.equal(all.research.data,2);
  const paid=voyage('old');paid.crew={major:'bot',minor:'matter'};
  a.settle(paid);a.settle(paid);
  assert.ok(a.unlocked(a.read(),'bot')&&a.unlocked(a.read(),'matter'));
  assert.equal(a.read().research.data,2);
  const v=voyage('last',15);v.craft='H';v.crew={major:'time',minor:'life'};
  const next=a.settle(v);
  for(const id of ['time','life','H'])assert.ok(a.unlocked(next,id));
  assert.equal(next.balance,55);
});
test('Only completed voyages bank unspent proceeds once, excluding the operating allowance',()=>{
  const {StationAccount:a}=account(),v=voyage();
  assert.equal(a.settle({...v,completed:false}).balance,0);
  assert.equal(a.settle(v).balance,266);
  assert.equal(a.settle(structuredClone(v)).balance,266);
  for(const n of [0,15,16])a.settle(voyage('p'+n,n));
  const s=a.read();
  assert.equal(s.balance,267);assert.equal(s.history.length,4);assert.equal(s.sales,12);
  assert.equal(a.settle(voyage('slo',900)).balance,267);
});
test('Historical quotes follow the most recent matching intel, not another hull or unsold lead',()=>{
  const {StationAccount:a}=account();
  for(const [serial,key,price] of [['a','intelC',92],['b','intelC',103],['c','intelA',87]]){
    const v=voyage(serial);
    v.journey.trades=[{key,price,port:'slo'}];
    a.settle(v);
  }
  assert.equal(a.lastSale('intelC').price,103);
  assert.equal(a.lastSale('neve/liquid'),null);
});
test('Amplifier stacks with route bonuses against ships and leaves mining unchanged',()=>{
  const {DebrisField}=account();
  const b={craft:'C',stationFit:{craft:'C',focus:10},routePower:.5,burst(){}};
  function loss(drone){
    const target={drone,hp:100};
    DebrisField.prototype.damageRock.call(b,target,20,1,0,()=>{});
    return 100-target.hp;
  }
  assert.equal(loss(true),33);assert.equal(loss(false),20);
  b.craft='H';assert.equal(loss(true),30);
});
test('Older receipts migrate only once and later new voyages keep independent serials',()=>{
  const {StationAccount:a,Expedition:e}=account(),v=voyage();
  delete v.journey.serial;
  a.settle(v);a.settle(v);
  assert.equal(a.read().balance,266);
  const first=e.begin({}),second=e.begin({});
  assert.notEqual(first.serial,second.serial);
  for(let n=0;n<15;n++)a.settle(voyage(String(n),25));
  assert.equal(a.settle(v).balance,416);
  assert.equal(a.read().history.length,12);
});
test('Stale quotes, invalid purchases, insufficient funds and failed writes never grant an upgrade',()=>{
  const {StationAccount:a,storage}=account();
  assert.equal(a.buy('C','drive',0),null);
  a.settle(voyage());
  assert.equal(a.buy('C','drive',0).balance,176);
  for(const args of [['C','drive',0],['C','drive',1],['E','plate',0],['C','__proto__',0]])assert.equal(a.buy(...args),null);
  storage.setItem=()=>{throw Error('quota')};
  assert.throws(()=>a.buy('C','plate',0),/quota/);
  assert.throws(()=>a.settle(voyage('new')),/quota/);
  assert.equal(a.read().balance,176);assert.equal(a.fit(a.read(),'C').plate,0);
});
test('All eleven ship profiles support three capped ranks. Crew equipment alone crosses hulls.',()=>{
  const {StationAccount:a,FlightCraft:f}=account();
  a.settle(voyage('wide',100000));
  for(let rank=0;rank<2;rank++){
    a.study('flight',rank);
    const v=voyage('flight'+rank);
    a.embark(v,{});v.journey.launched=true;a.settle(v);
  }
  assert.equal(f.ids.length,11);
  for(const craft of f.ids){
    const b={craft,sortie:{overhead:true}},base=f.frame(b);
    assert.equal(a.fit(a.read(),craft).drive,0);
    for(const key of Object.keys(a.costs)){
      if(key==='collector'&&craft!=='A')continue;
      for(let n=0;n<3;n++)assert.ok(a.buy(craft,key,n));
      assert.equal(a.buy(craft,key,3),null);
    }
    a.embark({craft,journey:{}},b);
    assert.equal(b.stationFit.collector,1.5);
    const built=f.frame(b);
    assert.equal(built.armor,base.armor+24);
    assert.equal(built.slots,base.slots+6);
    assert.equal(built.speed,base.speed*1.12);
    assert.equal(built.accel,base.accel*1.12);
    assert.ok(f.damage(b,100)<f.damage({craft,sortie:b.sortie},100));
    assert.equal(b.stationFit.focus,15);
    assert.equal(f.frame({...b,stationFit:null}).armor,base.armor);
  }
});
test('Refits are locked at launch and compose with temporary route modules without stacking on reload',()=>{
  const {StationAccount:a,FlightCraft:f,Expedition:e}=account();
  const v={craft:'C'},b={craft:'C',sortie:{overhead:true}};
  const j=e.begin(v);
  a.settle(voyage());a.buy('C','drive',0);
  a.embark(v,b);j.launched=true;
  a.buy('C','plate',0);
  e.next(v,'neve');
  const other={craft:'C',sortie:b.sortie,routeDrive:true};
  a.embark(structuredClone(v),other);
  assert.equal(other.stationFit.plate,0);
  assert.equal(other.stationFit.drive,4);
  const base={limit:200,accel:160};
  assert.ok(Math.abs(f.drive(b,base).limit*1.2-f.drive(other,base).limit)<1e-7);
  a.embark({craft:'C',journey:{}},other);
  assert.equal(other.stationFit.plate,8);
});
