const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const Voyage=require('node:vm').runInNewContext(readFileSync(join(__dirname,'..','voyage.js'),'utf8')+'\nVoyage',{structuredClone,Set});

test('voyage requires both local discoveries and suitable equipment before changing ports',()=>{
  const v=Voyage.fresh(),ledger={assays:[]},mods={};
  const task=()=>Voyage.task(v,ledger);
  const block=site=>Voyage.clearance(v,ledger,site,mods);
  const sample=key=>{const r={key,sold:false};ledger.assays.push(r);return r};
  assert.equal(task(),'liquid');v.fights.push({});
  const water=sample('slo/liquid');assert.equal(task(),'trade');
  water.sold=true;assert.ok(block('neve'));
  ledger.sold=true;assert.equal(task(),'depart');
  assert.ok(block('tal'));assert.ok(block('neve'));assert.equal(block('slo'),'');
  mods.thermal=true;assert.ok(block('neve'));
  mods.cryo=true;assert.equal(block('neve'),'');
  v.leg++;v.fights.push({});
  const cold=sample('neve/liquid');assert.equal(task(),'vent');
  const gas=sample('neve/vent');assert.equal(task(),'trade');
  gas.sold=true;assert.equal(task(),'depart');assert.ok(block('tal'));
  mods.pressure=true;assert.equal(block('tal'),'');
  v.leg++;v.fights.push({});assert.equal(task(),'trade');
  cold.sold=true;assert.equal(task(),'vent');
  const vent=sample('tal/vent');assert.equal(block('slo'),'');
  v.leg++;v.fights.push({});assert.equal(task(),'trade');
  ledger.convoySold=true;assert.equal(task(),'trade');
  vent.sold=true;assert.equal(task(),'done');
  assert.equal(Voyage.time(1804.92),'30분 04초');
});
test('a local sale at the lower price does not strand the pilot in Tal',()=>{
  const v=Voyage.restore({leg:2,fights:[{},{},{}]});
  const ledger={assays:[{key:'neve/liquid',sold:true,buyer:'neve'}]};
  assert.equal(Voyage.task(v,ledger),'vent');
  assert.equal(Voyage.restore({leg:2,fights:[]}).leg,0);
});

test('ship workshop spends recovered samples only on a usable repair or the next defense',()=>{
  const v=Voyage.fresh(),p={hull:90};v.hold={brine:140,quartz:22,magnetLevel:1};
  assert.equal(Voyage.craft(v,p,'repair',true),false);
  v.fights.push({});
  assert.equal(Voyage.craft(v,p,'buffer'),true);
  assert.equal(v.hold.quartz,22);
  assert.equal(Voyage.craft(v,p,'buffer',true),true);
  assert.equal(Voyage.craft(v,p,'buffer',true),false);
  assert.equal(Voyage.craft(v,p,'repair',true),true);
  assert.equal(p.hull,100);
  assert.deepEqual(v.hold,{brine:0,quartz:0,magnetLevel:1});
  v.hold={brine:500,quartz:100};
  assert.equal(Voyage.craft(v,p,'repair',true),false);
  v.leg=3;v.buffer=false;v.fights.push({},{},{});
  assert.equal(Voyage.craft(v,p,'buffer',true),false);
});
test('emergency recycling respects the shield ceiling and equipped load',()=>{
  const b={swarm:{},kit:{shield:100,ranged:'pulse'}};
  Voyage.recover(b,40);assert.equal(b.kit.shield,100);
  b.kit.shield=0;Voyage.recover(b,9);assert.equal(b.kit.shield,0);
  Voyage.recover(b,1);assert.equal(b.kit.shield,3);
  b.kit.heavySelected=true;Voyage.recover(b,10);assert.equal(b.kit.shield,4);
  Voyage.recover(b,500);assert.equal(b.kit.shield,45);
});
test('Neve frost and Tal eruptions affect only nearby regular groups',()=>{
  const b={swarm:{leg:1,clock:6.8},time:8,enemies:[{x:17,y:12,hp:1},{x:32,y:8,hp:1}]};
  Voyage.terrain(b,.02);
  assert.ok(b.enemies[0].frostUntil>b.time);assert.equal(b.enemies[1].frostUntil,undefined);
  b.swarm.leg=2;
  b.enemies=[{x:17,y:16,hp:1},{x:17,y:16,hp:20,chief:true}];
  Voyage.terrain(b,.02);
  assert.ok(b.enemies[0].x>17);assert.equal(b.enemies[1].x,17);
  assert.equal(Voyage.eruption(Voyage.zones[2][0],5.5).power,0);
});
test('combat save reattaches live actors, shared effects and callbacks without circular scene references',()=>{
  const e={x:2,y:3,hp:7,chief:true},volley={remaining:2};
  const b={g:{},kit:{durability:51},enemies:[e],swarm:{chief:e,ring:{hits:new Set([e])},
    bolts:[1,2].map(()=>({volley,limit:3,pierced:new Set([e,{}])}))}};
  b.g.gasBattle=b;
  const save=JSON.parse(JSON.stringify(Voyage.battleSnapshot(b)));
  const resumed={kit:{samples:new Map()},onGear:()=>42,get hp(){return this.kit.durability}};
  Voyage.resumeBattle(resumed,save);
  assert.equal(resumed.hp,51);assert.equal(resumed.onGear(),42);
  assert.equal(resumed.g.gasBattle,resumed);
  assert.equal(resumed.swarm.chief,resumed.enemies[0]);
  assert.ok(resumed.swarm.ring.hits.has(resumed.enemies[0]));
  assert.equal(resumed.swarm.bolts[0].limit,2);
  assert.ok(resumed.swarm.bolts[0].pierced.has(resumed.enemies[0]));
  assert.equal(resumed.swarm.bolts[0].volley,resumed.swarm.bolts[1].volley);
});
test('patrol saves retain the difficulty and resume the same sealed site and draft',()=>{
  for(const difficulty of ['easy','normal','hard']){
    const site={id:'mixed',done:false},slo={difficulty,zones:[site],active:site};
    const b={mode:'reward',slo,g:{},kit:{},enemies:[],swarm:{leg:0,bolts:[],run:{options:['fork','flux','sync']}}};
    const restored={kit:{}};
    Voyage.resumeBattle(restored,Voyage.battleSnapshot(b));
    assert.equal(restored.slo.difficulty,difficulty);
    assert.equal(restored.slo.active,restored.slo.zones[0]);
    assert.deepEqual(restored.swarm.run.options,b.swarm.run.options);
  }
});

test('Navigator recovery on Neve and Tal has a lower cap, never lowering an existing shield',()=>{
  for(const leg of [1,2]){
    const b={swarm:{leg},rules:{tier:'easy'},kit:{shield:0,ranged:'pulse'}};
    Voyage.recover(b,13);assert.equal(b.kit.shield,0);
    Voyage.recover(b,1);assert.equal(b.kit.shield,3);
    Voyage.recover(b,500);assert.equal(b.kit.shield,32);
    b.kit.shield=40;Voyage.recover(b,500);assert.equal(b.kit.shield,40);
    b.kit.shield=0;b.rules.drain=true;Voyage.recover(b,500);assert.equal(b.kit.shield,0);
  }
});
