const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const {readFileSync}=require('node:fs'),{join}=require('node:path');
function fixture(){
  const store=new Map();
  const src=['contracts','voyage','hybrid','slo-patrol'].map(name=>readFileSync(join(__dirname,'..',name+'.js'),'utf8')).join('\n');
  return vm.runInNewContext(src+'\n;({C:Contracts,V:Voyage,H:HybridFlight,P:SloPatrol})',{
    localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}
  });
}
test('one level per voyage and one risk contract per destination, including after reload',()=>{
  const {C,V}=fixture(),v=V.fresh();
  assert.equal(C.points(C.ids),20);
  assert.equal(C.sign(v,'normal',0,['crown'],3),false);
  assert.equal(C.sign(v,'invalid',0,[],0),false);
  assert.ok(C.sign(v,'normal',0,['armor','armor','flank'],3));
  assert.equal(C.rules(v).risk,3);
  assert.equal(C.rules(v).pay,25);
  const saved=V.restore(JSON.parse(JSON.stringify(v)));
  assert.equal(C.sign(saved,'normal',0,[],20),false);
  assert.equal(C.sign(saved,'hard',1,[],20),false);
  assert.ok(C.sign(saved,'normal',1,['shortage'],2));
  assert.equal(C.rules(saved,1).supply,.7);
  assert.equal(C.rules(saved,0).supply,1);
});
test('Slo applies only the signed risk modifiers on top of patrol stats, never flight tells',()=>{
  const {C,P}=fixture();
  for(const tier of ['easy','normal','hard']){
    const plain=P.rules(tier),boost=P.rules(tier,C.ids);
    assert.equal(plain.tell,1);
    assert.equal(boost.tell,1);
    assert.equal(boost.damage,plain.damage*1.2);
    assert.equal(boost.rate,1.2);
    assert.equal(boost.armor,1.25);
    assert.equal(boost.supply,plain.supply*.7);
    for(const flag of ['drain','elite','flank','crown'])assert.ok(boost[flag]);
    assert.equal(boost.tier,tier);
    assert.equal(C.flightRules({difficulty:tier,leg:0}).tell,C.tiers[tier].tell);
  }
});
test('completion unlocks one rank at most; the simulator never advances it',()=>{
  const {C}=fixture();
  const fresh=list=>({fights:[{}],contracts:{0:list}});
  const run=fresh([]);
  C.finish(run,true);assert.equal(C.limit(),0);
  C.finish(run,false);assert.equal(C.limit(),1);
  C.finish(fresh([]),false);assert.equal(C.limit(),1);
  const high=fresh(['flank']);
  C.finish(high,false);C.finish(high,false);assert.equal(C.limit(),2);
  C.finish(fresh(['shortage']),false);assert.equal(C.limit(),3);
  for(let i=3;i<22;i++)C.finish(fresh(C.ids),false);
  assert.equal(C.limit(),20);
});
test('market premium follows discovery leg even after returning to the first port',()=>{
  const {C}=fixture(),v={difficulty:'hard',leg:3,contracts:{0:[],1:['flank','armor','shortage'],2:[],3:C.ids},
    fights:[{reports:['slo/liquid']},{reports:['neve/liquid']},{},{}]};
  assert.equal(C.quote(v,{assay:{key:'neve/liquid'}},100),150);
  assert.equal(C.quote(v,{assay:{key:'slo/liquid'}},100),125);
  assert.equal(C.quote(v,{sold:'sold'},120),150);
  assert.equal(C.quote(v,{sold:'convoySold'},60),135);
  assert.equal(C.quote(v,{assay:{key:'unknown'}},80),80);
  assert.equal(C.quote(null,{},80),80);
});
test('Slo patrol keeps its roles and count at every difficulty, with real hull scaling',()=>{
  const {C,H}=fixture();
  for(const [level,hp] of [['easy',38],['normal',42],['hard',46]]){
    const s=H.start();s.encounter='inbound';s.rules=C.rules({difficulty:level});
    H.patrol(s,{x:0,y:0,z:0,a:0},[],[3,0,1,2]);
    assert.deepEqual(Array.from(s.enemies,e=>e.role),[3,0,1,2]);
    assert.equal(s.enemies[0].hp,hp);
  }
});
test('flight risk scales between milestones without changing enemy counts, warnings or ground rules',()=>{
  const {C,H}=fixture();
  const selections=new Map();
  for(let mask=0;mask<2**C.ids.length;mask++){
    const list=C.ids.filter((_,i)=>mask&(1<<i));
    selections.set(C.points(list),list);
  }
  assert.equal(selections.size,21);
  for(const difficulty of ['easy','normal','hard']){
    let previous;
    for(let risk=0;risk<=20;risk++){
      const list=selections.get(risk),v={difficulty,leg:0,contracts:{0:list}};
      const base=C.rules(v),r=C.flightRules(v);
      assert.deepEqual(C.rules(v),base);
      for(const k of ['risk','tier','tell','pay','supply','armor'])assert.equal(r[k],base[k]);
      if(!risk||difficulty==='hard')assert.deepEqual(r,base);
      const current=[r.damage/base.damage,r.rate/base.rate,r.hp/base.hp];
      if(previous){
        current.forEach((value,i)=>assert.ok(value+1e-9>=previous[i]));
        if(difficulty!=='hard')assert.ok(current[0]>previous[0]);
      }
      previous=current;
      const s=H.start();s.encounter='inbound';s.rules=r;
      H.patrol(s,{x:0,y:0,z:0,a:0},[],[3,0,1,2]);
      assert.deepEqual(Array.from(s.enemies,e=>e.role),[3,0,1,2]);
      assert.equal(s.enemies[0].hp,Math.round(42*r.hp*r.armor));
    }
  }
});
test('the flight preview includes the selected modifiers exactly once',()=>{
  const {C}=fixture();
  for(const [difficulty,mid,peak] of [['easy',1.03,1.10],['normal',1.10,1.15]]){
    const v={difficulty,leg:0,contracts:{0:['armor','shortage','flank'],1:C.ids}};
    const r=C.flightRules(v);
    assert.equal(r.damage,mid);assert.equal(r.risk,5);assert.equal(r.hp*r.armor,1.25);
    assert.ok(Math.abs(C.flightRules(v,1).damage-peak*1.2)<1e-9);
    assert.equal(C.rules(v).damage,C.tiers[difficulty].damage);
  }
});
test('discharge disables sample shield gains, not the base recovery on the next planet',()=>{
  const {C,V}=fixture(),v={difficulty:'normal',contracts:{0:['drain'],1:[]}};
  const b={kit:{shield:0,ranged:'pulse'},swarm:{},rules:C.rules(v,0)};
  V.recover(b,10);assert.equal(b.kit.shield,0);
  b.rules=C.rules(v,1);V.recover(b,10);assert.equal(b.kit.shield,3);
});
