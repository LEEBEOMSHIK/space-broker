const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=['world-assets','field-environment','surveyor','field-kit','planet','lander','trike','voyage','crawler','bank-signals','bank-events','bank-swarm','gas-defense','field-run','slo-patrol']
  .map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
const {game,run,patrol,swarm,surface,events,signals,voyage}=vm.runInNewContext(src+'\n({game:GasDefense,run:FieldRun,patrol:SloPatrol,swarm:BankSwarm,surface:PlanetSurface,events:BankEvents,signals:BankSignals,voyage:Voyage})',{Image:class{},SceneGraphics:null,structuredClone});
const idle={side:0,forward:0,fire:false,run:false};
function start(difficulty){
  const b=game.start(6);
  Object.assign(b.p,{x:26,y:9});
  patrol.start(b,difficulty);
  return b;
}
test('Retry returns to the sealed site, keeping prior rewards but discarding loot taken after entry',()=>{
  const b=start(),f=b.slo,z=f.zones[1];
  f.zones[0].done=true;f.completed=1;
  b.bag.quartz=13;b.kit.durability=42;
  b.onZoneEntry=voyage.checkpointZone;
  Object.assign(b.p,{x:z.x,y:z.y});
  patrol.walk(b,game.begin);
  assert.equal(b.zoneEntry.slo.active.id,z.id);
  b.bag.quartz+=7;b.mode='lost';
  const failed=start();
  voyage.resumeBattle(failed,voyage.battleSnapshot(b));
  const fresh=start();
  assert.ok(voyage.retryZone(fresh,failed));
  assert.equal(fresh.slo.completed,1);
  assert.equal(fresh.slo.active,fresh.slo.zones[1]);
  assert.equal(fresh.mode,'combat');
  assert.equal(fresh.kit.durability,75);
  assert.equal(fresh.bag.quartz,13);
  assert.equal(voyage.retryZone(start(),fresh),false);
  fresh.mode='lost';fresh.bag.quartz=50;
  const again=start();
  assert.ok(voyage.retryZone(again,fresh));
  assert.equal(again.bag.quartz,13);
  assert.equal(again.zoneEntry.zoneEntry,undefined);
});
test('oxygen loss on a return from a cleared site keeps only the banked reward',()=>{
  for(const difficulty of ['easy','normal','hard']){
    const b=start(difficulty),f=b.slo;
    b.mode='reward';f.active=f.zones[0];b.swarm.run={cleared:0};
    b.bag.quartz=11;b.kit.air=3;
    patrol.release(b);
    voyage.checkpointZone(b);
    b.bag.quartz+=9;b.kit.air=0;b.kit.health=.01;
    game.tick(b,idle,.01);
    assert.equal(b.mode,'lost');
    assert.match(game.lossText(b),/산소 고갈.*마지막 보상/);
    const failed=start(),fresh=start();
    voyage.resumeBattle(failed,voyage.battleSnapshot(b));
    assert.ok(voyage.retryZone(fresh,failed));
    assert.equal(fresh.mode,'roam');
    assert.equal(fresh.slo.completed,1);
    assert.ok(fresh.slo.zones[0].done);
    assert.equal(fresh.bag.quartz,11);
    assert.equal(fresh.kit.air,189);
    assert.equal(fresh.rules.tier,difficulty);
    assert.ok(!fresh.loss);
    failed.slo.completed++;
    assert.equal(voyage.retryZone(start(),failed),false);
  }
});
test('the gather lesson follows the same interaction as harvesting on foot',()=>{
  const b=start(),node=b.slo.nodes[0];
  b.p.x=node.x+2.26;b.p.y=node.y;
  assert.equal(patrol.gatherTarget(b),undefined);
  b.p.x=node.x;
  assert.equal(patrol.gatherTarget(b),node);
  b.g.trike.riding=true;
  assert.equal(patrol.gatherTarget(b),undefined);
  b.g.trike.riding=false;
  b.mode='combat';
  assert.equal(patrol.gatherTarget(b),undefined);
  b.mode='roam';
  assert.equal(patrol.interact(b),'gather');
  assert.equal(patrol.gatherTarget(b),undefined);
});
test('approaching a patrol gives away no radius, waypoint or distance before the seal closes',()=>{
  const b=start(),z=b.slo.zones[0];
  const rings=[];
  const c={save(){},restore(){},beginPath(){},arc(x,y,r){rings.push(r)},stroke(){},setLineDash(){},fillRect(){},translate(){},rotate(){},moveTo(){},lineTo(){},closePath(){},fill(){}};
  b.p={x:z.x-z.r-.1,y:z.y};
  patrol.walk(b,game.begin);
  assert.equal(b.mode,'roam');
  assert.ok(b.slo.guards.length);
  assert.equal(patrol.goal(b),null);
  assert.doesNotMatch(patrol.hint(b),/취수장|봉쇄|웨이브|\d+ m/);
  patrol.map(c,b,x=>x,y=>y,1);
  assert.deepEqual(rings,[]);
  b.slo.nodes=[];
  patrol.overlay(c,b,()=>assert.fail('unexpected boundary projection'),1);
  b.p.x+=.2;patrol.walk(b,game.begin);
  assert.equal(b.mode,'combat');
  patrol.map(c,b,x=>x,y=>y,1);
  assert.deepEqual(rings,[z.r]);
});
test('200 m square, three required sites and two opt-in sites, including the far north',()=>{
  const b=start(),f=b.slo,{left,right,front,back}=patrol.bounds;
  assert.equal(right-left,200);assert.equal(back-front,200);
  assert.equal(f.nodes.length,44);
  assert.equal(f.zones.filter(z=>!z.bonus).length,patrol.required);
  assert.equal(patrol.required,3);
  assert.equal(f.zones.filter(z=>z.bonus).length,2);
  for(const n of f.nodes)assert.ok(n.x>left&&n.x<right&&n.y>front&&n.y<back);
  assert.ok(f.nodes.some(n=>n.y>190));
  patrol.upgradeMap(b);
  assert.equal(f.nodes.length,44);assert.equal(f.zones.length,5);
});
test('optional encounters wait for consent and never advance the primary patrol',()=>{
  const b=start(),f=b.slo;
  b.swarm.leg=0;
  for(const z of f.zones.filter(z=>z.bonus)){
    Object.assign(b.p,{x:z.x,y:z.y});
    patrol.walk(b,game.begin);
    assert.equal(b.mode,'roam');
    assert.equal(patrol.interact(b),'challenge');
    assert.equal(b.mode,'combat');assert.equal(f.rounds,1);
    assert.equal(patrol.leader(f,[]),null);
    b.enemies.length=0;
    patrol.cleared(b);
    assert.equal(b.mode,'reward');
    b.kit.air=230;
    Object.assign(b.p,{x:f.prize.x,y:f.prize.y});
    assert.equal(patrol.interact(b),'cache');
    assert.equal(b.mode,'roam');assert.ok(z.done);
    assert.equal(patrol.interact(b),undefined);
    assert.equal(f.completed,0);
  }
  assert.equal(f.magnetBonus,2);assert.equal(b.kit.air,600);assert.equal(b.bag.quartz,30);
  Object.assign(b.p,{x:26,y:8});
  assert.equal(patrol.interact(b),undefined);
});
test('trike travels, brakes, saves and can cross the old limit and a combat site without sealing it',()=>{
  const b=start(),v=b.g.trike;
  Object.assign(b.p,{x:v.x,y:v.y});
  assert.equal(patrol.interact(b),'ride');
  for(let i=0;i<70;i++)game.tick(b,{...idle,forward:1},1/60);
  assert.ok(v.speed>3);assert.ok(v.y>12);
  assert.equal(patrol.interact(b),undefined);
  const c=start();
  voyage.resumeBattle(c,voyage.battleSnapshot(b));
  const w=c.g.trike;
  assert.equal(w.speed,v.speed);assert.ok(w.riding);
  for(let i=0;i<90;i++)game.tick(c,{...idle,fire:true},1/60);
  assert.ok(Math.abs(w.speed)<1.5);
  for(const z of c.slo.zones){
    Object.assign(w,{x:z.x,y:z.y});
    game.tick(c,idle,1/60);
    assert.equal(c.mode,'roam');assert.ok(Math.abs(c.p.y-z.y)<.1);
  }
  assert.equal(patrol.interact(c),'park');
  assert.ok(!w.riding);assert.ok(patrol.atBike(c));
});
test('the buried station requires a decoded signal and a mineral, persists and discharges exactly once',()=>{
  const b=start(),a=b.slo.outer;
  const visit=(target,n)=>{
    Object.assign(target.p,{x:n.x,y:n.y-1.65});
    patrol.walk(target,game.begin);
    return patrol.interact(target);
  };
  const [ruin,,ore,,,vault]=a.sites;
  assert.equal(visit(b,vault),undefined);assert.ok(!vault.seen);
  assert.equal(visit(b,ruin),'salvage');
  assert.equal(visit(b,ruin),undefined);
  assert.equal(visit(b,vault),undefined);assert.ok(vault.seen&&!vault.done);
  assert.ok(!patrol.clearSite(b,vault.x,vault.y+2));
  assert.ok(!patrol.clearSite(b,ore.x,ore.y));
  assert.equal(visit(b,ore),'salvage');
  assert.ok(patrol.clearSite(b,ore.x,ore.y));
  assert.equal(visit(b,ore),undefined);
  assert.equal(a.ore,1);assert.equal(b.swarm.spareCells,8);
  const c=start();
  voyage.resumeBattle(c,voyage.battleSnapshot(b));
  assert.equal(visit(c,vault),'salvage');
  assert.equal(visit(c,vault),undefined);
  assert.equal(c.slo.outer.ore,0);assert.ok(c.slo.outer.reserve);
  assert.equal(c.slo.completed,0);
  const z=c.slo.zones[0];
  Object.assign(c.p,{x:z.x,y:z.y});
  patrol.walk(c,game.begin);
  const strike=()=>{
    c.enemies.length=0;c.kit.shield=1;c.hurt=0;
    game.spawn(c,'steam',0);
    Object.assign(c.enemies[0],{age:2,x:c.p.x-.6,y:c.p.y,dash:.28,dx:8,dy:0});
    game.tick(c,idle,1/60);
  };
  strike();assert.equal(c.kit.shield,40);assert.equal(c.slo.outer.reserve,false);
  strike();assert.equal(c.kit.shield,0);
});
test('old landings gain accessible outskirts, but neither riding past nor reloading collects them',()=>{
  const b=start();delete b.slo.outer;
  patrol.upgradeMap(b);
  const a=b.slo.outer;
  for(const n of a.sites){
    assert.ok(game.escapeStep(n.x,n.y-1.65,b));
    Object.assign(b.p,{x:n.x,y:n.y-1.65});b.g.trike.riding=true;
    patrol.walk(b,game.begin);
    assert.ok(!n.done);
  }
  patrol.upgradeMap(b);assert.equal(a,b.slo.outer);
  assert.ok(!a.signal);assert.equal(a.ore,0);
  assert.equal(b.mode,'roam');
});
test('leaving the ship is safe, each deposit feeds the real cargo bag just once',()=>{
  const b=start();
  for(let i=0;i<300;i++)game.tick(b,idle,1/30);
  assert.equal(b.mode,'roam');assert.equal(b.enemies.length,0);
  assert.equal(b.swarm.clock,0);
  for(const n of b.slo.nodes){
    Object.assign(b.p,{x:n.x,y:n.y});
    game.tick(b,idle,1/60);
    assert.equal(b.mode,'roam',JSON.stringify(n));
    const prev=b.bag[n.type];
    assert.equal(patrol.interact(b),'gather');
    assert.equal(patrol.interact(b),undefined);
    for(let i=0;i<60;i++)game.tick(b,idle,1/60);
    assert.equal(b.bag[n.type],prev+3,JSON.stringify(n));
  }
});
test('a sample in flight survives crossing the seal and repeated movement cannot restart the wave',()=>{
  const b=start(),z=b.slo.zones[0];
  const node=b.slo.nodes.find(n=>n.x===20&&n.y===25);
  const angle=Math.atan2(node.y-z.y,node.x-z.x);
  Object.assign(b.p,{x:z.x+(z.r+.15)*Math.cos(angle),y:z.y+(z.r+.15)*Math.sin(angle)});
  b.g.yaw=angle+Math.PI;
  game.tick(b,idle,1/60);
  assert.equal(patrol.interact(b),'gather');
  const sprint={...idle,forward:1,run:true};
  for(let i=0;i<15&&b.mode==='roam';i++)game.tick(b,sprint,1/60);
  assert.equal(b.mode,'combat');
  assert.equal(b.slo.active,z);
  assert.equal(b.bag.brine,0);
  assert.equal(b.drops.length,1);
  for(let i=0;i<60;i++){
    game.tick(b,{...sprint,forward:i<25?1:-1},1/60);
    assert.ok(patrol.inSeal(b,b.p.x,b.p.y));
    assert.equal(patrol.interact(b),undefined);
  }
  assert.equal(b.enemies.length,3);
  assert.ok(b.swarm.age>=1);
  assert.equal(b.bag.brine,3);
  assert.equal(b.drops.length,0);
});

test('all patrol tiers use the same packs, reinforcement windows and actual contact warning',()=>{
  for(const difficulty of ['easy','normal','hard']){
    const b=start(difficulty);
    b.swarm.leg=0;
    assert.equal(b.rules.tier,difficulty);
    assert.equal(b.rules.tell,1);
    assert.equal(b.rules.damage,{easy:.52,normal:.76,hard:1}[difficulty]);
    assert.equal(b.rules.shieldDamage,{easy:.8,normal:.9,hard:1}[difficulty]);
    assert.deepEqual(Array.from(patrol.packs,w=>[w.group,w.cap,w.gap,...w.seconds]),[
      [7,12,3.5,15,18],[10,18,3,18,21],[14,24,2.5,17,20,23]]);
    const site=b.slo.zones[0];
    Object.assign(b.p,{x:site.x,y:site.y});
    patrol.walk(b,game.begin);
    assert.equal(b.enemies.length,3);
    b.swarm.age=2.4;
    swarm.populate(b,game.spawn);
    assert.equal(b.enemies.length,10);
    const e=b.enemies.find(e=>e.small);
    Object.assign(e,{x:b.p.x+.4,y:b.p.y,wait:0,age:2});
    swarm.approach(b);
    assert.equal(e.attack,signals.contact.windup);
    b.enemies.length=0;
    b.slo.completed=2;b.slo.round=2;b.slo.rounds=3;
    b.swarm.wave=2;b.swarm.age=12;
    events.update(b,1/60,game.spawn);
    assert.ok(b.swarm.chief.chief.final);
    assert.equal(b.swarm.chief.hp,26);
  }
});
test('Only equipped +2/+3 branches reinforce Slo bosses, keeping spawn budgets and tell times intact',()=>{
  for(const difficulty of ['easy','normal','hard']){
    for(const [pair,extra] of [[[0,1],0],[[2,2],2],[[1,3],2],[[3,2],3],[[3,3],4]]){
      for(const completed of [1,2]){
        const b=start(difficulty),s=b.swarm,f=b.slo;
        f.completed=completed;
        Object.assign(b.p,{x:27,y:39});
        patrol.walk(b,game.begin);
        s.crew={major:'well'};
        b.stationWeapons={well:pair,bot:[3,3]};
        f.round=f.rounds-1;
        const at=completed===1?8:12;
        s.age=at-.1;
        events.update(b,1/60,game.spawn);
        assert.ok(!s.chief);
        const before=b.enemies.length;
        s.age=at;
        events.update(b,1/60,game.spawn);
        assert.equal(b.enemies.length,before+1);
        const boost=completed===1?2:{easy:4,normal:7,hard:10}[difficulty];
        assert.equal(s.chief.hp,(completed===1?13:26)+Math.round(extra*boost/4));
        assert.equal(s.chief.hp,s.chief.chief.hp);
        assert.equal(s.chief.chief.chain,difficulty==='normal'&&extra>=3);
        assert.equal(b.rules.tell,1);
        assert.equal(signals.contact.windup,1);
        assert.equal(signals.surge.windup,1.08);
        assert.equal(signals.slam.windup,1.6);
        assert.equal(signals.charge.windup,1.22);
      }
    }
  }
});
test('A charged plating counter waits for an opening then locks the standard full-length tells',()=>{
  for(const tier of ['normal','hard']){
    const {b,e,tick}=chargePractice(tier);
    Object.assign(e,{platingLoad:tier==='hard'?3:4,recover:.35,wait:20});
    tick(.1);
    assert.ok(!e.floor);
    e.recover=0;tick(.01);
    assert.ok(e.floor.reflected);
    assert.equal(e.platingLoad,0);
    assert.equal(e.floor.id,tier==='hard'?'cross':'mark');
    const {x,y,due,id}=e.floor;
    assert.ok(Math.abs(due-b.time-signals.patterns[id].windup)<1e-8);
    if(tier==='hard')assert.ok(Math.abs(e.flanks.due-b.time-signals.surge.windup)<1e-8);
    else assert.ok(!e.flanks);
    b.p.x+=3;tick(.2);
    assert.equal(e.floor.x,x);assert.equal(e.floor.y,y);
    assert.equal(e.floor.due,due);
  }
});
test('unguarded hits during a guardian fight load only the shield, with a six-second reset',()=>{
  for(const level of ['easy','normal','hard']){
    const {b,e}=chargePractice(level);
    e.wait=100;
    const strike=(after,shield=100)=>{
      b.time+=after;b.hurt=Math.max(0,b.hurt-after);b.kit.shield=shield;
      b.enemies=[e];game.spawn(b,'steam',0);
      Object.assign(b.enemies.at(-1),{age:2,x:b.p.x-.6,y:b.p.y,dash:.28,dx:8,dy:0});
      const prev=b.impact;
      game.tick(b,idle,1/60);
      if(after===.1)assert.equal(b.impact,prev);
      else assert.notEqual(b.impact,prev);
      return b.impact;
    };
    const first=strike(0);
    assert.equal(first.absorbed,{easy:6,normal:7,hard:8}[level]);
    assert.equal(first.wear,0);
    const until=e.overloadUntil;
    strike(.1);
    assert.equal(e.overloadUntil,until);
    const second=strike(1);
    assert.equal(second.overload,12);
    assert.equal(second.force,first.force);
    assert.equal(strike(1).overload,24);
    assert.equal(strike(1).overload,24);
    assert.equal(strike(6).overload,undefined);
    const spill=strike(1,1);
    assert.equal(spill.absorbed,1);
    assert.equal(spill.wear,{easy:3,normal:5,hard:7}[level]);
    assert.equal(b.kit.shield,0);
  }
});
test('field repairs stop at 75 and never reduce a healthy suit',()=>{
  for(const value of [74,75,91,100]){
    const b=start('easy');
    b.mode='reward';b.slo.active=b.slo.zones[0];b.swarm.run={cleared:0};
    b.kit.durability=value;
    patrol.release(b);
    assert.equal(b.hp,Math.max(75,value));
  }
});
test('a voyage cannot bank an incomplete patrol or leave without the water survey',()=>{
  for(const difficulty of ['easy','normal','hard']){
    const b=start(difficulty),f=b.slo,s=b.swarm;
    s.leg=0;b.bag.brine=12;
    Object.assign(b.p,{x:26,y:8});
    assert.equal(patrol.interact(b),undefined);
    f.completed=2;f.active=f.zones[2];s.run={cleared:2};b.mode='reward';
    b.kit.shield=15;b.kit.durability=30;
    patrol.release(b);
    assert.equal(b.kit.durability,difficulty==='easy'?36:35);
    assert.equal(b.kit.shield,difficulty==='easy'?27:25);
    assert.equal(patrol.interact(b),undefined);
    s.intel={keys:['slo/liquid']};
    assert.equal(patrol.interact(b),'board');
  }
});
test('a live enemy, the pause between packs, a distant core and an unconfirmed draft all keep the seal closed',()=>{
  const b=start();
  for(const i of [1,0,2]){
    const z=b.slo.zones[i];
    Object.assign(b.p,{x:z.x,y:z.y});
    patrol.walk(b,game.begin);
    assert.equal(b.mode,'combat');assert.equal(b.enemies.length,3);
    assert.equal(b.slo.rounds,b.slo.completed===2?3:2);
    for(let wave=0;wave<b.slo.rounds;wave++){
      assert.equal(b.slo.round,wave);
      b.swarm.age=b.swarm.zoneSeconds;
      if(!b.enemies.length)game.spawn(b,'quartz',0);
      swarm.finish(b);
      assert.equal(b.mode,'combat');
      b.enemies.length=0;swarm.finish(b);
      if(wave+1<b.slo.rounds){
        assert.equal(b.mode,'regroup');
        assert.equal(run.offer(b),false);
        b.time+=3;patrol.walk(b,game.begin);
      }
    }
    const outside={x:z.x-z.r-5,y:z.y};
    assert.equal(b.mode,'reward');assert.equal(b.swarm.run?.options,undefined);
    Object.assign(b.p,outside);patrol.contain(b,z);
    assert.ok(patrol.inSeal(b,b.p.x,b.p.y));
    assert.equal(patrol.interact(b),undefined);
    Object.assign(b.p,{x:b.slo.prize.x,y:b.slo.prize.y});
    assert.equal(patrol.interact(b),'draft');
    assert.equal(new Set(b.swarm.run.options).size,3);
    assert.equal(run.select(b,3),false);patrol.release(b);
    assert.equal(patrol.inSeal(b,outside.x,outside.y),false);
    assert.equal(run.select(b,0),true);
    b.kit.shield=20;b.kit.durability=50;patrol.release(b);
    assert.equal(b.kit.shield,30);assert.equal(b.kit.durability,55);
    assert.equal(patrol.inSeal(b,outside.x,outside.y),true);
    patrol.walk(b,game.begin);
    assert.equal(b.mode,'roam');assert.ok(z.done);
    assert.equal(patrol.interact(b),undefined);
  }
  assert.equal(b.slo.completed,3);
  assert.equal(new Set(b.swarm.run.picks).size,3);
  Object.assign(b.p,{x:26,y:8});
  assert.equal(patrol.interact(b),'board');
});
test('rocks at the ridge and the intake pipe expel misplaced enemies and stop charges',()=>{
  const b=start(),z=b.slo.zones[1];
  const rock=z.rocks.find(r=>Math.hypot(r.x-z.x,r.y-z.y)<z.r);
  const e={x:rock.x,y:rock.y,dash:.35};
  assert.equal(surface.walkable(e.x,e.y),false);
  patrol.separate(z,e);
  assert.equal(e.dash,0);assert.ok(e.recover>0);
  assert.ok(surface.walkable(e.x,e.y));
  for(const site of b.slo.zones){
    for(const rock of site.rocks){
      const q={x:rock.x,y:rock.y};
      patrol.separate(site,q);
      assert.ok(surface.walkable(q.x,q.y));
      assert.ok(Math.hypot(q.x-site.x,q.y-site.y)<=site.r);
    }
  }
  patrol.separate(b.slo.zones[0],Object.assign(e,{x:20,y:16.5}));
  assert.ok(Math.abs(e.y-16.5)>.44);
});
test('clearing early advances reinforcements without changing the cap',()=>{
  const b=start(),s=b.swarm;
  Object.assign(b.p,{x:13,y:17});patrol.walk(b,game.begin);
  s.age=s.next;swarm.populate(b,game.spawn);
  assert.ok(Math.abs(s.next-s.age-3.5)<1e-6);
  b.enemies.length=0;
  swarm.populate(b,game.spawn);
  assert.ok(Math.abs(s.next-s.age-.55)<1e-6);
  for(let i=0;i<3;i++){s.age=s.next;swarm.populate(b,game.spawn)}
  assert.equal(b.enemies.length,12);
});
test('visit order places a single guardian in the closing wave only',()=>{
  for(const [completed,site,at,kind] of [[1,0,8,'brine'],[1,1,8,'quartz'],[2,0,12,'brine'],[2,2,12,'brine']]){
    const b=start(),s=b.swarm,f=b.slo,z=f.zones[site];
    f.completed=completed;
    Object.assign(b.p,{x:z.x,y:z.y});patrol.walk(b,game.begin);
    s.age=at;events.update(b,1/60,game.spawn);
    assert.ok(!s.chief);
    f.round=f.rounds-1;
    events.update(b,1/60,game.spawn);events.update(b,1/60,game.spawn);
    assert.equal(b.enemies.filter(e=>e.chief).length,1);
    assert.equal(s.chief.type,kind);assert.equal(!!s.chief.chief.final,completed===2);
  }
});
test('Slo crown reacquires once after a rush, with a full warning for each attack',()=>{
  for(const hp of [26,11]){
    const b=start(),s=b.swarm,f=b.slo;
    f.completed=2;
    Object.assign(b.p,{x:27,y:39});
    patrol.walk(b,game.begin);
    f.round=2;s.age=12;events.update(b,1/60,game.spawn);
    const e=s.chief;
    Object.assign(e,{hp,x:22,y:39,pattern:1,wait:0});
    const advance=dt=>{b.time+=dt;events.attack(b,e,dt,()=>{},()=>{})};
    advance(1/60);
    assert.equal(e.attack,1.22);
    advance(1.22);
    assert.ok(e.dash>0);
    b.p.y+=3;
    advance(e.dash);
    const cross=e.floor;
    assert.equal(cross.id,'cross');
    assert.equal(cross.y,42);
    assert.ok(Math.abs(cross.due-b.time-1.12)<1e-6);
    b.p.y=39;b.p.x=24;
    advance(1.1);
    assert.equal(e.floor,cross);assert.ok(!e.flanks);
    advance(.03);
    assert.equal(e.pursuit,'closing');
    assert.equal(e.flanks.lines.length,2);
    assert.ok(Math.abs(e.flanks.due-b.time-1.08)<1e-6);
    for(const l of e.flanks.lines){
      assert.ok(Math.abs(l.x+l.dx*4.8-24)<1e-6);
      assert.ok(Math.abs(l.y+l.dy*4.8-39)<1e-6);
    }
    if(hp<13){
      assert.equal(e.floor.id,'mark');
      assert.ok(Math.abs(e.floor.due-b.time-1.22)<1e-6);
    }else assert.ok(!e.floor);
    b.p.y=44;
    advance(1.07);assert.equal(b.surges.length,0);
    advance(.02);assert.equal(b.surges.length,2);
    advance(.14);assert.equal(e.pursuit,null);
    assert.ok(!e.floor&&!e.flanks);
  }
});

function counterFight(radius,turn=0,move,difficulty){
  const b=start(difficulty),s=b.swarm,f=b.slo;
  f.completed=2;Object.assign(b.p,{x:27,y:39});
  patrol.walk(b,game.begin);f.round=2;s.age=12;
  events.update(b,1/60,game.spawn);
  const e=s.chief;
  Object.assign(e,{x:27,y:39,wait:1,pattern:0});
  for(let i=0;i<24;i++){
    b.p.x=27+radius*Math.cos((i-23)*turn);
    b.p.y=39+radius*Math.sin((i-23)*turn);
    move?.(b.p,i);
    b.time+=.1;e.wait=Math.max(0,e.wait-.1);
    events.attack(b,e,.1,()=>{},()=>{});
    if(e.floor)break;
  }
  return {e,b,field:e.floor};
}
// Reset only the space between attacks so each example can turn the
// boss through 180 degrees without changing its learned behaviour.
function chargePractice(level){
  const b=start(level),s=b.swarm,f=b.slo;
  f.completed=2;Object.assign(b.p,{x:27,y:39});
  patrol.walk(b,game.begin);f.round=2;s.age=12;events.update(b,1/60,game.spawn);
  const e=s.chief;
  const tick=dt=>{b.time+=dt;events.attack(b,e,dt,()=>{},()=>{})};
  function aim(facing=1){
    Object.assign(b.p,{x:27,y:39});
    Object.assign(e,{x:27-facing*4,y:39,dash:0,recover:0,pattern:1,attack:0,
      floor:null,flanks:null,pursuit:null,wait:0});
    tick(.01);
    assert.equal(e.attack,signals.chiefCharge.windup);
  }
  function dodge(side,facing=1,hit=false){
    aim(facing);
    if(hit)b.impact={time:b.time};
    b.p.y+=side*facing*3;
    tick(e.attack);
  }
  return {b,e,tick,aim,dodge};
}
function tacticPractice(level='hard'){
  const rig=chargePractice(level);
  const {b,e}=rig;
  Object.assign(e,{x:24,y:39,wait:99});
  return rig;
}
test('one manual guard against multiple waves counts once; two guards draw two separate ground marks',()=>{
  const {b,e,tick}=tacticPractice();
  assert.ok(signals.guard(b));
  events.guarded(b);events.guarded(b);
  tick(.1);assert.ok(!e.floor);
  b.time+=3;
  assert.ok(signals.guard(b));
  events.guarded(b);tick(.01);
  const first=e.floor;
  assert.equal(first.response,'guard');
  assert.equal(first.id,'mark');
  assert.ok(!signals.patterns[first.id].guardable);
  b.p.x+=3;
  tick(1.21);assert.equal(first,e.floor);
  tick(.02);assert.notEqual(first,e.floor);
  assert.equal(e.floor.x,b.p.x);
  assert.ok(Math.abs(e.floor.due-b.time-1.22)<1e-6);
  tick(1.23);assert.ok(!e.floor);
});
test('the escape strip follows two hit-and-run moves, not boss travel or a knockback',()=>{
  const {b,e,tick}=tacticPractice();
  events.weaponHit(b,e,'sweep');e.x-=3;tick(.6);assert.ok(!e.tactics.exitAt);
  e.x=24;events.weaponHit(b,e,'sweep');b.p.x+=3;b.impact={time:b.time};tick(.6);
  assert.ok(!e.tactics.exitAt);
  for(let i=0;i<2;i++){
    b.p.x=27;events.weaponHit(b,e,'sweep');b.p.x=30;tick(.6);
    if(!i)assert.ok(!e.floor);
  }
  const f=e.floor;
  assert.equal(f.response,'retreat');
  assert.ok(Math.abs(f.due-b.time-1.12)<1e-6);
  assert.ok(signals.clearance(f,33,39)<0);
  assert.ok(signals.clearance(f,30,41)>0);
  b.p.y=41;tick(.8);assert.equal(f.y,39);
});
test('sustained ranged fire draws inward waves, a single volley or broken distance does not',()=>{
  const {b,e,tick}=tacticPractice();
  b.p.x=31;
  events.weaponHit(b,e,'beam');events.weaponHit(b,e,'beam');tick(1.7);
  assert.ok(!e.floor);
  b.p.x=27;tick(.01);assert.ok(!e.tactics.fire);
  b.p.x=31;events.weaponHit(b,e,'beam');tick(.7);events.weaponHit(b,e,'beam');
  tick(.8);assert.ok(!e.floor);tick(.11);
  assert.equal(e.floor.response,'range');
  assert.ok(Math.abs(e.floor.due-b.time-1.14)<1e-6);
  assert.ok(Math.abs(e.flanks.due-b.time-1.08)<1e-6);
  assert.equal(e.flanks.lines.length,3);
  assert.ok(e.flanks.lines.every(l=>l.dx<0&&l.x>b.p.x));
  assert.ok(signals.clearance(e.floor,28,39)>0);
});
test('Broker keeps Hunter tactics separate and lets the player break a streak by switching weapons',()=>{
  const {b,e,tick}=tacticPractice('normal');
  for(let i=0;i<2;i++){
    b.p.x=27;events.brokerAttack(b,'sweep');b.p.x=31;tick(.5);
    events.brokerAttack(b,'beam');tick(.8);events.brokerAttack(b,'beam');tick(1.5);
  }
  assert.ok(!e.tactics&&!e.floor&&!e.flanks);
});
test('Broker recognises close and ranged streaks with separate fully warned, fixed footprints',()=>{
  for(const [kind,range,pattern,style] of [['sweep',2,'burst','close'],['beam',7,'siege','range']]){
    const {b,e,tick}=tacticPractice('normal');
    b.p.x=e.x+range;
    for(let i=0;i<2;i++){
      events.brokerAttack(b,kind);
      for(let j=0;j<6;j++)events.weaponHit(b,e,kind);
      tick(.5);
      assert.ok(!e.floor);
    }
    e.recover=.25;
    events.brokerAttack(b,kind);tick(.25);
    assert.ok(!e.floor);
    tick(.01);
    const f=e.floor;
    assert.equal(f.id,pattern);
    assert.equal(f.response,'broker-'+style);
    assert.ok(Math.abs(f.due-b.time-signals.patterns[pattern].windup)<1e-6);
    assert.ok(Math.abs(e.flanks.due-b.time-signals.surge.windup)<1e-6);
    assert.ok(signals.clearance(f,b.p.x,b.p.y)<0);
    const snapshot=JSON.stringify([f,e.flanks]);
    b.p.x=e.x+(range===2?6:3);
    assert.ok(signals.clearance(f,b.p.x,b.p.y)>0);
    tick(.5);
    assert.equal(JSON.stringify([e.floor,e.flanks]),snapshot);
    events.brokerAttack(b,kind);
    assert.equal(e.streak,null);
  }
});
test('Broker needs two separate successful manual guards and ignores shield swings',()=>{
  const {b,e,tick}=tacticPractice('normal');
  b.swarm.guardUntil=b.time+1;
  events.guarded(b);
  assert.equal(e.blocks,undefined);
  for(let i=0;i<2;i++){
    b.time+=3;
    assert.ok(signals.guard(b));
    events.guarded(b);events.guarded(b);
    tick(.01);
    if(i===0)assert.ok(!e.floor);
  }
  assert.equal(e.floor.response,'broker-guard');
  assert.equal(e.floor.id,'mark');
  assert.ok(Math.abs(e.floor.due-b.time-1.22)<1e-6);
  assert.ok(!e.floor.secondMark);
});
test('Idle gaps and changing distance defeat Broker reads. Navigator never builds them',()=>{
  for(const tier of ['easy','normal']){
    const {b,e,tick}=tacticPractice(tier);
    for(let i=0;i<2;i++){events.brokerAttack(b,'sweep');tick(.45)}
    tick(2.5);events.brokerAttack(b,'sweep');tick(.4);
    assert.ok(!e.floor);
    if(tier==='easy')assert.equal(e.streak,undefined);
    else assert.equal(e.streak.count,1);
    for(let i=0;i<3;i++){b.p.x=31;events.brokerAttack(b,'beam');b.p.x=26;tick(.5)}
    assert.ok(!e.floor);
  }
});
test('Hunter predicts two matching sidesteps relative to the lane and locks its full tell',()=>{
  for(const side of [-1,1]){
    const {b,e,dodge,aim,tick}=chargePractice('hard');
    dodge(side);dodge(side,-1);
    assert.equal(e.intercepts,undefined);
    aim();
    const pending=e.flanks;
    assert.ok(pending.intercept);
    const locked={...pending.lines[0]};
    assert.equal(locked.dy,-side);
    assert.ok(Math.abs(pending.due-b.time-signals.surge.windup)<1e-7);
    b.p.y-=side*3;
    tick(signals.surge.windup-.01);
    assert.deepEqual({...e.flanks.lines[0]},locked);
    assert.equal(b.surges.length,0);
    tick(.02);
    assert.equal(b.surges.length,1);
    assert.equal(b.surges[0].dy,-side);
    tick(e.attack);
    assert.equal(e.habit.count,1);
    aim();
    assert.ok(!e.flanks);
  }
});
test('a rush-only habit is saved for the next rush, not spent on a volley',()=>{
  const {b,e,dodge,aim,tick}=chargePractice('hard');
  dodge(1);dodge(1);
  Object.assign(e,{x:23,y:39,pattern:0,dash:0,recover:0,wait:0,pursuit:null});
  Object.assign(b.p,{x:27,y:39});
  tick(.01);
  assert.equal(e.attack,signals.surge.windup);
  assert.ok(!e.flanks);
  tick(e.attack);
  aim();
  assert.ok(e.flanks.intercept);
  tick(e.attack);
  assert.equal(e.habit,null);
});
test('normal, opposite steps, a shove, expired memory and blocked exits do not trigger a read',()=>{
  for(const mode of ['normal','reverse','hit','wait','wall','idle']){
    const {b,e,dodge,aim}=chargePractice(mode==='normal'?'normal':'hard');
    dodge(1);
    dodge(mode==='reverse'?-1:mode==='idle'?0:1,1,mode==='hit');
    if(mode==='wait')b.time+=17;
    if(mode==='wall')Object.assign(b.slo.active,{x:27,y:39,r:1});
    aim();
    assert.ok(!e.flanks,mode);
    assert.equal(e.intercepts,undefined);
    if(mode==='normal')assert.equal(e.habit,undefined);
  }
});
test('Hunter pairs each range response with locked lanes and preserves the default tell',()=>{
  for(const [radius,turn] of [[3,0],[5,0],[8,0],[5,.06],[5,-.06]]){
    const normal=counterFight(radius,turn);
    const {b,e,field}=counterFight(radius,turn,null,'hard');
    assert.equal(normal.b.slo.difficulty,'normal');
    assert.equal(normal.field.combo,undefined);
    assert.equal(normal.e.flanks?.lines.length??0,turn?1:0);
    assert.equal(field.id,normal.field.id);
    assert.equal(field.due,normal.field.due);
    assert.ok(field.combo);
    assert.equal(e.flanks.lines.length,2);
    assert.ok(Math.abs(e.flanks.due-b.time-signals.surge.windup)<1e-6);
    const locked=JSON.stringify([field,e.flanks]);
    b.p.x+=2;b.p.y-=3;b.time+=.8;
    events.attack(b,e,.8,()=>{},()=>{});
    assert.equal(JSON.stringify([e.floor,e.flanks]),locked);
    assert.equal(e.chief.hp,normal.e.chief.hp);
  }
});
test('Hunter midbosses pair waves and ground attacks without final boss damage flags',()=>{
  for(const site of [0,1]){
    const b=start('hard'),s=b.swarm,f=b.slo,z=f.zones[site];
    f.completed=1;
    Object.assign(b.p,{x:z.x,y:z.y});patrol.walk(b,game.begin);
    f.round=f.rounds-1;s.age=8;events.update(b,1/60,game.spawn);
    const e=s.chief;
    Object.assign(e,{x:z.x-4,y:z.y,wait:0});
    const tick=dt=>{b.time+=dt;events.attack(b,e,dt,()=>{},()=>{})};
    tick(.01);tick(e.attack);
    if(e.dash)tick(e.dash);
    assert.equal(e.floor.id,site?'cross':'mark');
    assert.ok(e.floor.combo);
    assert.equal(e.flanks.lines.length,2);
    assert.ok(e.flanks.lines.every(l=>l.flank&&!l.crown));
    assert.ok(Math.abs(e.floor.due-b.time-signals.patterns[e.floor.id].windup)<1e-6);
  }
});
test('A reinforced Broker ring resolves before the second full warning with no Hunter tracking',()=>{
  for(const chain of [false,true]){
    const {b,e,tick}=chargePractice('normal');
    e.chief={...e.chief,chain};
    Object.assign(e,{hp:9,slamUsed:true,slam:.1,wait:20});
    tick(.1);
    assert.equal(e.floor.id,'tide');
    b.p.y+=2;
    tick(signals.patterns.tide.windup);
    if(!chain){
      assert.ok(!e.floor);
      continue;
    }
    const locked=b.p.y;
    assert.equal(e.floor.id,'cross');
    assert.ok(Math.abs(e.floor.due-b.time-signals.patterns.cross.windup)<1e-6);
    b.p.y+=1;tick(.2);
    assert.equal(e.floor.y,locked);
    assert.ok(!e.pursuit);
  }
});
test('Hunter locks the follow-up on ring resolution before starting the last stand',()=>{
  const {b,e}=counterFight(5,0,null,'hard');
  Object.assign(e,{floor:null,flanks:null,hp:5,slamUsed:true,slam:.1});
  const tick=dt=>{b.time+=dt;events.attack(b,e,dt,()=>{},()=>{})};
  tick(.1);
  assert.equal(e.floor.id,'tide');
  b.p.y+=2;tick(signals.patterns.tide.windup);
  assert.equal(e.floor.id,'cross');
  assert.equal(e.floor.y,b.p.y);
  assert.ok(!e.lastStand);
  b.p.y-=2;tick(signals.patterns.cross.windup);
  assert.equal(e.lastStand,1);
  tick(signals.patterns.mark.windup);
  assert.equal(e.lastStand,2);
  assert.equal(e.floor.id,'cross');
  assert.ok(e.floor.combo);
  assert.equal(e.flanks.lines.length,2);
});
test('crown reads recent distance, leaving a neutral band for mixed play',()=>{
  const close=counterFight(3),far=counterFight(8),mixed=counterFight(5);
  assert.equal(close.field.counter,'close');
  assert.equal(close.field.x,close.e.x);
  assert.equal(close.field.id,'burst');
  assert.ok(Math.abs(close.field.due-close.b.time-1.22)<1e-7);
  assert.equal(far.field.counter,'far');
  assert.ok(Math.abs(far.field.due-far.b.time-1.14)<1e-7);
  assert.ok(signals.clearance(far.field,35,39)<0);
  assert.ok(signals.clearance(far.field,32,39)>0);
  assert.ok(signals.clearance(far.field,38,39)>0);
  assert.equal(mixed.field.id,'mark');
  far.b.p.x=30;far.b.time+=.4;
  events.attack(far.b,far.e,.4,()=>{},()=>{});
  assert.equal(far.field.radius,10.6);
  assert.equal(far.field.x,27);
});
test('orbital cut leads either turn direction and locks its destination for a full tell',()=>{
  for(const sign of [-1,1]){
    const {b,e,field}=counterFight(3.2,.096*sign);
    assert.equal(field.counter,sign<0?'cw':'ccw');
    assert.equal(field.id,'cross');
    assert.ok((field.y-b.p.y)*sign>0);
    assert.ok(Math.abs(field.due-b.time-1.12)<1e-7);
    assert.ok(Math.abs(e.flanks.due-b.time-1.08)<1e-7);
    const q={...field};
    b.p.y-=sign*3;b.time+=.4;
    events.attack(b,e,.4,()=>{},()=>{});
    assert.deepEqual({...field},q);
  }
});
test('short sustained arcs trigger orbital interception, straight passes and reversals do not',()=>{
  for(const sign of [1,-1]){
    assert.equal(counterFight(5,.035*sign).field.counter,sign>0?'ccw':'cw');
    const pass=counterFight(5,0,(p,i)=>{p.y=39+sign*(i-10)*.4});
    assert.equal(pass.field.id,'mark');
    const reversal=counterFight(5,0,(p,i)=>{
      const yaw=sign*Math.sin(i*.6)*.14;
      p.x=27+5*Math.cos(yaw);p.y=39+5*Math.sin(yaw);
    });
    assert.equal(reversal.field.id,'mark');
  }
});
