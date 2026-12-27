const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=['station-account','expedition','voyage','broker']
  .map(id=>fs.readFileSync(require.resolve('../'+id+'.js'),'utf8')).join('\n');

function world(){
  const db=new Map(),storage={
    getItem:key=>db.get(key)??null,
    setItem:(key,value)=>db.set(key,value),
    removeItem:key=>db.delete(key)
  };
  const {A,E,desk}=vm.runInNewContext(source+';({A:StationAccount,E:Expedition,desk:createBrokerDesk})',{
    localStorage:storage,URLSearchParams,structuredClone,location:{search:'?scene=expedition'},
    document:{getElementById:()=>({})},Origin:{title:true},RouteSurvey:{restore:()=>[]},
    Markets:{restoreCrises:()=>({})},SloRoute:{create:()=>({rewards:[]})}
  });
  const account=A.empty();account.board.matched=true;
  storage.setItem(A.slot,JSON.stringify(account));
  function open(){
    const b=desk(),v=b.state.voyage;
    if(!v.journey){
      const j=E.begin(v);
      v.craft='A';j.launched=true;j.fit=A.fit(A.read(),v.craft);
    }
    return {b,v};
  }
  function finish({b,v}){
    v.receipt=E.report(b.state,b.credits());v.completed=true;
  }
  return {A,E,storage,open,finish};
}

test('A stale receipt cannot overwrite the empty slot or the next launch on pagehide',()=>{
  const {A,E,storage,open,finish}=world();
  const first=open();finish(first);
  assert.ok(first.b.checkpoint());
  const old=open();
  A.retire();
  assert.equal(storage.getItem(E.slot),null);
  assert.ok(!old.b.checkpoint()&&old.b.stale);
  const next=open();assert.ok(next.b.checkpoint());
  assert.ok(!first.b.checkpoint()&&first.b.stale);
  assert.equal(open().v.journey.serial,next.v.journey.serial);
  assert.equal(A.read().paid.length,1);
});

test('Only the latest snapshot can advance the same voyage, including after a failed write',()=>{
  const {storage,open}=world();
  const a=open(),otherLaunch=open();
  assert.ok(a.b.checkpoint());
  assert.ok(!otherLaunch.b.checkpoint());
  const stale=open();
  const write=storage.setItem;storage.setItem=()=>{throw Error('quota')};
  a.v.seconds=60;assert.ok(!a.b.checkpoint()&&!a.b.stale);
  storage.setItem=write;assert.ok(a.b.checkpoint());
  stale.v.seconds=20;
  assert.ok(!stale.b.checkpoint()&&stale.b.stale);
  const resumed=open();assert.equal(resumed.v.seconds,60);
  resumed.v.seconds=70;assert.ok(resumed.b.checkpoint());
});

test('Starting the next voyage never removes a newer snapshot written during settlement',()=>{
  const {A,E,storage,open,finish}=world();
  const first=open(),next=open();finish(first);assert.ok(first.b.checkpoint());
  const write=storage.setItem;
  storage.setItem=(k,v)=>{
    write(k,v);
    if(k===A.slot)write(E.slot,JSON.stringify(next.b.state));
  };
  A.retire();
  assert.equal(open().v.journey.serial,next.v.journey.serial);
});

test('An exclusive Earth sale in two different receipts pays only once and preserves unrelated trades',()=>{
  const {A,open,finish}=world();
  const first=open(),second=open();
  for(const [tab,port] of [[first,'slo'],[second,'tal']]){
    const j=tab.v.journey,price=A.earthBid(tab.v,port);
    j.ending={kind:'sale',port,price};
    j.trades=[{key:A.earthKey,port,price}];
  }
  second.b.state.sold=true;
  second.v.journey.trades.push({key:'route',port:'slo',price:120});
  finish(first);finish(second);
  const original=structuredClone(second.v);
  assert.equal(A.settle(first.v).balance,640);
  const paid=A.settle(second.v);
  assert.equal(paid.balance,760);
  assert.equal(paid.sales,2);assert.equal(paid.research.data,2);
  assert.equal(paid.board.endings.sale.port,'slo');
  assert.equal(paid.history[0].amount,120);
  assert.equal(paid.history[0].trades.length,1);
  assert.equal(second.v.receipt.cash,135);
  assert.equal(second.v.receipt.sales,1);
  assert.ok(!second.v.journey.ending);
  assert.equal(A.settle(second.v).balance,760);
  assert.equal(A.settle(original).balance,760);
  assert.equal(original.receipt.cash,135);
  assert.equal(A.settle(first.v).balance,760);
  assert.equal(first.v.journey.ending.price,640);
});

test('A failed deposit preserves the original save and can be retried from the title',()=>{
  const {A,E,storage,open,finish}=world();
  const tab=open();finish(tab);assert.ok(tab.b.checkpoint());
  const write=storage.setItem,raw=storage.getItem(E.slot);
  storage.setItem=()=>{throw Error('quota')};
  assert.throws(()=>A.retire(),/quota/);
  assert.equal(storage.getItem(E.slot),raw);
  storage.setItem=write;
  A.retire();A.retire();
  assert.equal(storage.getItem(E.slot),null);
  assert.equal(A.read().paid.length,1);
});

test('Retirement skips ongoing voyages, preserves incomplete receipts and accepts pre-serial records',()=>{
  const {A,E,storage,open,finish}=world();
  const tab=open();assert.ok(tab.b.checkpoint());
  A.retire();assert.equal(open().v.journey.serial,tab.v.journey.serial);
  tab.v.completed=true;
  assert.ok(tab.b.checkpoint());
  assert.throws(()=>A.retire(),/Unsettled/);
  assert.ok(storage.getItem(E.slot));
  delete tab.v.journey.serial;finish(tab);
  assert.ok(tab.b.checkpoint());
  A.retire();
  assert.equal(storage.getItem(E.slot),null);
  assert.equal(A.read().paid.length,1);
});
