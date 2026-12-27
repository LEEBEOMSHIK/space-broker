const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=['world-assets','field-environment','surveyor','field-kit','gear-hud','planet','crawler','gas-forms','bank-signals','bank-events','bank-practice','bank-fx','bank-swarm','gas-defense'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
const {game,sightPoint,hud,events,signals,fx,practice}=vm.runInNewContext(src+'\n({game:GasDefense,practice:BankPractice,fx:BankFx,events:BankEvents,signals:BankSignals,hud:GearHud,sightPoint:BankSwarm.sightPoint})',{Image:class{},SceneGraphics:null});
const idle={forward:0,side:0,run:false,fire:false};
const advance=(b,seconds,input=idle)=>{for(let i=0;i<seconds*60;i++)game.tick(b,input,1/60)};
test('the suit light follows facing, fades at cover and disappears with the guide',()=>{
 const b=swarmFixture([]);
 b.swarm.crew={};b.g.vx=-4;b.g.vy=0;
 const project=([x,y])=>[x*20,-y*10],open=(_,to)=>to;
 const draws=[],ctx={globalAlpha:1,save(){},restore(){},translate(){},
   rotate(a){this.angle=a},scale(x,y){this.reach=2*x},
   createRadialGradient(){return {addColorStop(t,c){if(t===1)assert.match(c,/,0\)$/)}}},
   fillRect(){draws.push([this.angle,this.reach])}};
 for(const yaw of [0,Math.PI/4,Math.PI/2,Math.PI,-Math.PI/2]){
   b.g.facing=yaw;draws.length=0;
   signals.bearing(ctx,b,project,1,open);
   const [angle,reach]=draws[0];
   const screenYaw=Math.atan2(-10*Math.sin(yaw),20*Math.cos(yaw));
   assert.ok(Math.cos(angle-screenYaw)>.999);
   assert.ok(Math.abs(reach-3.8*Math.hypot(20*Math.cos(yaw),10*Math.sin(yaw)))<1e-6);
 }
 draws.length=0;b.g.facing=0;
 signals.bearing(ctx,b,project,1,([x,y,h])=>[x+1,y,h]);
 assert.equal(draws[0][1],20);
 draws.length=0;b.hideGuide=true;signals.bearing(ctx,b,project,1,open);
 b.hideGuide=false;signals.bearing(ctx,b,()=>null,1,open);
 signals.bearing(ctx,b,project,1,from=>from);
 assert.equal(draws.length,0);
});
test('carbon dioxide flanks the low channel and stays below a player who retreats up the bank',()=>{
 const b=game.start();game.begin(b);b.p.y=9;advance(b,9);
 assert.equal(b.enemies.length,4);assert.ok(b.enemies.every(e=>e.y>14.5));assert.equal(b.hp,100);
 assert.ok(b.enemies.some(e=>e.side<0)&&b.enemies.some(e=>e.side>0));
});
test('steam has a brief shot window, then evaporates even while still at the pipe',()=>{
 const b=game.start(1);game.begin(b);b.spawned=4;game.spawn(b,'steam',0);const e=b.enemies[0];
 b.p.x=e.x=22;b.p.y=e.y=15.5;e.age=1;e.wait=5;
 advance(b,.5);assert.equal(e.hp,1);assert.equal(game.pick(b),null);
 advance(b,.4);assert.equal(game.pick(b),e);assert.ok(e.drop>0);
 advance(b,1.1);assert.equal(game.pick(b),null);assert.ok(e.evap>0);
 advance(b,.5,{...idle,fire:true});assert.equal(e.hp,1);
 for(let i=0;i<240&&!e.drop;i++)game.tick(b,idle,1/60);
 assert.equal(game.pick(b),e);game.tick(b,{...idle,fire:true},1/60);
 assert.equal(b.kills,1);
});
test('shooting just before condensation spends the pulse and misses the first window',()=>{
 const b=game.start(1);game.begin(b);b.spawned=4;game.spawn(b,'steam',0);const e=b.enemies[0];
 b.p.x=e.x=22;b.p.y=e.y=15.5;e.age=1;e.wait=5;
 advance(b,.80);game.tick(b,{...idle,fire:true},1/60);
 advance(b,.25,{...idle,fire:true});assert.ok(e.drop>0);assert.equal(e.hp,1);
 advance(b,.85,{...idle,fire:true});assert.equal(e.drop,0);assert.equal(e.hp,1);
});
test('a released front lingers across the low exit and disperses, with a safe uphill detour',()=>{
 const b=game.start();game.begin(b);b.spawned=4;game.spawn(b,'co2',0);
 for(let i=0;i<1200&&!b.pools.length;i++)game.tick(b,idle,1/60);
 assert.equal(b.pools.length,1);
 const pool=b.pools[0];b.enemies=[];b.p.x=pool.x-pool.side*2;b.p.y=pool.y+1;
 advance(b,3);assert.ok(b.kit.shield<100);assert.equal(b.hp,100);assert.equal(b.exposure,1);
 b.p.y=12;const shield=b.kit.shield;advance(b,2);assert.equal(b.kit.shield,shield);assert.equal(b.exposure,0);
 advance(b,4);assert.equal(b.pools.length,0);b.p.y=pool.y+1;advance(b,2);assert.equal(b.kit.shield,shield);
});
test('the fixed gather point feeds the release front, even if the pilot turns away',()=>{
 const b=game.start();game.begin(b);b.spawned=4;game.spawn(b,'co2',0);const e=b.enemies[0];
 for(let n=0;n<1200&&!e.attack;n++)game.tick(b,idle,1/60);
 const origin=[e.x,e.y];b.p.x=12;
 advance(b,.95);assert.ok(e.gather>.55);assert.equal(b.pools.length,0);
 advance(b,.65);assert.ok(e.release>.8);assert.deepEqual([b.pools[0].x,b.pools[0].y],origin);
 assert.deepEqual([e.x,e.y],origin);
});
test('a dash pushes the pilot along the incoming trajectory once per hit',()=>{
 const b=game.start(1);game.begin(b);b.spawned=4;game.spawn(b,'steam',0);const e=b.enemies[0];
 Object.assign(e,{age:2,x:b.p.x-.6,y:b.p.y,dash:.28,dx:8,dy:0});
 const x=b.p.x;game.tick(b,idle,1/60);
 assert.equal(b.impact.kind,'strike');assert.ok(b.g.vx>5);assert.equal(b.impact.dx,1);
 advance(b,.25);assert.equal(b.kit.shield,85);assert.equal(b.hp,100);assert.ok(b.p.x>x+.25);
});
test('success requires all three encounters and failed suits cannot continue firing',()=>{
 const b=game.start();game.begin(b);b.p.x=23;b.p.y=15.2;
 let seen=new Set();
 for(let i=0;i<9000&&b.mode!=='won';i++){seen.add(b.stage);game.tick(b,{...idle,fire:!!b.focus},1/60)}
 assert.equal(seen.size,3);assert.equal(b.mode,'won');assert.equal(b.kills,8);
 const loss=game.start(1);game.begin(loss);advance(loss,90);assert.equal(loss.mode,'lost');const count=loss.kills;
 advance(loss,2,{...idle,fire:true});assert.equal(loss.kills,count);
});

test('every wave enters outside pulse range, including when the pilot camps an entrance',()=>{
 let min=Infinity,max=0;
 for(const x of [12,19,23,28.8,35])for(const y of [7.5,17,20.2])for(let stage=0;stage<3;stage++){
  const b=game.start(stage);b.p={x,y};
  for(let i=0;i<8;i++){
    game.spawn(b,i%2?'steam':'co2',i);
    const e=b.enemies.at(-1),d=Math.hypot(e.x-x,e.y-y);
    min=Math.min(min,d);max=Math.max(max,d);
    assert.ok(d>=14);assert.equal(game.pick(b),null);
  }
 }
 console.log('sampled gate distances, m',min.toFixed(1),max.toFixed(1));
});
test('first telegraph follows a visible approach to a stationary player',()=>{
 for(const [stage,name] of [[0,'carbon'],[1,'vapour']]){
  const b=game.start(stage);game.begin(b);
  for(let i=0;i<1800&&!b.enemies.some(e=>e.attack);i++)game.tick(b,idle,1/60);
  assert.ok(b.enemies.some(e=>e.attack));assert.ok(b.elapsed>4.8);
  console.log(name,'first wind-up at',b.elapsed.toFixed(2),'s');
 }
});

test('brine sends a detached crest along the locked route and a side step clears it',()=>{
 function cross(stepAside){
  const b=game.start(3);game.begin(b);b.spawned=2;game.spawn(b,'brine',0);
  const e=b.enemies[0];Object.assign(e,{x:b.p.x-5,y:b.p.y,age:2,wait:0});
  game.tick(b,idle,1/60);assert.ok(e.attack>0);
  if(stepAside)b.p.y-=3.5;
  advance(b,1.12);assert.equal(b.surges.length,1);assert.equal(e.x,b.surges[0].x);
  b.enemies=[];advance(b,1.6);assert.equal(b.surges.length,0);assert.equal(b.hp,100);return b.kit.shield;
 }
 assert.equal(cross(false),88);assert.equal(cross(true),100);
});
test('quartz plates deflect a pulse until the committed rush ends and exposes the core',()=>{
 const b=game.start(4);game.begin(b);b.spawned=2;game.spawn(b,'quartz',0);
 const e=b.enemies[0];Object.assign(e,{x:b.p.x-4,y:b.p.y,age:2,wait:0});
 game.tick(b,{...idle,fire:true},1/60);assert.equal(e.hp,2);assert.ok(e.hit>0);assert.equal(game.pick(b),null);
 const y=e.y;b.p.y-=3;advance(b,1.5);assert.ok(e.dash>0);assert.equal(e.y,y);
 advance(b,.6);assert.equal(b.hp,100);assert.equal(b.kit.shield,100);assert.equal(game.pick(b),e);
 game.tick(b,{...idle,fire:true},1/60);assert.equal(e.hp,1);advance(b,2.8);assert.equal(game.pick(b),null);
});

function swarmFixture(units){
 const b=game.start(6);game.begin(b);b.swarm.next=1e5;
 b.g.facing=0;
 for(const [dx,dy,type,small=true,hp=1] of units){
  game.spawn(b,type,b.enemies.length);
  Object.assign(b.enemies.at(-1),{x:b.p.x+dx,y:b.p.y+dy,small,hp,age:2,wait:99});
 }
 return b;
}
test('one draft per cleared wave, no repeats, including after a voyage reload',()=>{
 const {run,voyage}=vm.runInNewContext(['field-run','voyage'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n')+';({run:FieldRun,voyage:Voyage})',{structuredClone});
 for(let i=0;i<27;i++){
   let b=swarmFixture([]);
   assert.equal(run.offer(b),false);
   b.mode='intermission';
   for(let wave=0;wave<3;wave++){
     b.swarm.wave=wave;
     assert.ok(run.offer(b,()=>.82));
     const {options,picks}=b.swarm.run;
     assert.equal(new Set([...picks,...options]).size,wave+3);
     const copy=game.start(6);
     voyage.resumeBattle(copy,voyage.battleSnapshot(b));b=copy;
     assert.ok(run.offer(b,()=>assert.fail('rerolled')));
     assert.equal(options.join(),b.swarm.run.options.join());
     assert.ok(run.select(b,Math.floor(i/3**wave)%3));
     assert.ok(!run.select(b,0)&&!run.offer(b));
   }
   b.swarm.wave=3;assert.ok(!run.offer(b));
   assert.equal(game.start(6).swarm.run,undefined);
 }
});
test('field modifications affect actual cooldowns, resource pull, power and guard',()=>{
 const b=swarmFixture([]),base=swarmFixture([]);
 b.swarm.run={picks:['pulse','ward']};b.kit.shield=50;
 for(const x of [base,b])game.tick(x,{...idle,fire:true},1/60);
 assert.equal(b.cycle,base.cycle*.85);
 signals.guard(b);signals.blocked(b,signals.contact);signals.blocked(b,signals.contact);
 assert.equal(b.kit.shield,53);
 const scav=swarmFixture([]);
 scav.swarm.run={picks:['flux','pull']};scav.kit.shield=50;
 Object.assign(scav.p,{x:23,y:12});scav.drops.push({x:28,y:12,type:'quartz',amount:2});
 advance(scav,1);assert.equal(scav.bag.quartz,2);assert.equal(scav.kit.shield,52);
 const blade=swarmFixture([[1.5,0,'brine'],[1.5,.5,'brine'],[1.5,-.5,'brine']]);
 blade.swarm.run={picks:['edge','recycle']};blade.kit.ammo=14;
 game.tick(blade,{...idle,melee:true},1/60);
 assert.equal(blade.swarm.meleeCycle,1.36*.82);
 advance(blade,1);assert.equal(blade.kit.ammo,15);
});
test('bank impacts, repair and the shared suit readout use the same durability',()=>{
 const b=swarmFixture([[-1.2,0,'quartz',false,2]]);
 b.kit.shield=0;
 Object.assign(b.enemies[0],{dash:.4,dx:8.4,dy:0});
 game.tick(b,idle,1/60);
 assert.equal(b.kit.durability,81);assert.equal(b.hp,b.kit.durability);
 assert.deepEqual([b.kit.health,b.kit.shield],[100,0]);
 b.enemies=[];b.swarm.age=62;game.tick(b,idle,1/60);
 assert.equal(b.mode,'intermission');assert.equal(b.kit.durability,95);
 assert.equal(b.hp,95);assert.equal(b.kit.shield,0);
});
test('bank impacts use shield first and only spill the remainder into the suit',()=>{
 for(const [shield,durability,remaining,after] of [[100,100,81,100],[19,100,0,100],[2,100,0,83],[0,100,0,81],[2,10,0,0]]){
  const b=swarmFixture([[-1.2,0,'quartz',false,2]]);
  Object.assign(b.kit,{shield,durability});
  Object.assign(b.enemies[0],{dash:.4,dx:8.4,dy:0});
  game.tick(b,idle,1/60);
  assert.equal(b.kit.shield,remaining);assert.equal(b.hp,after);
  assert.equal(b.impact.absorbed,shield-remaining);
  assert.equal(b.impact.wear,durability-after);
  assert.equal(b.kit.health,100);
  assert.equal(b.mode,after?'combat':'lost');
 }
});
test('bank suit gauges track exertion on foot, not the time spent preparing',()=>{
 const b=game.start(6),air=b.kit.air;
 advance(b,1);assert.equal(b.kit.air,air);
 game.begin(b);b.swarm.next=100;
 advance(b,.5,{...idle,run:true,side:1});
 assert.ok(b.kit.stamina<100);assert.ok(b.kit.air<air-.5);
 advance(b,1);assert.equal(b.kit.stamina,100);
});
test('a solid charge stops at contact and knockback does not drive the walk cycle',()=>{
 const b=swarmFixture([[-1.2,0,'quartz',false,2]]),e=b.enemies[0];
 Object.assign(e,{dash:.4,dx:8.4,dy:0});
 game.tick(b,idle,1/60);
 const x=e.x,player=b.p.x,stride=b.g.stride;
 assert.equal(e.dash,0);assert.equal(b.kit.shield,81);assert.equal(b.hp,100);
 advance(b,.35);
 assert.ok(e.x<x&&b.p.x>player+.3);
 assert.ok(Math.abs(b.g.stride-stride)<1e-6);
 assert.equal(b.g.facing,0);
 const light=swarmFixture([[-1,0,'quartz']]);
 light.enemies[0].attack=.01;
 game.tick(light,idle,1/60);advance(light,.35);
 assert.equal(light.kit.shield,96);assert.equal(light.hp,100);assert.ok(light.p.x>player&&light.p.x<b.p.x);
});
test('the sight shares the fired round origin and axis, stops at cover and switches off for the baton',()=>{
 const b=swarmFixture([]);Object.assign(b.p,{x:26,y:8.4});b.g.facing=0;
 game.tick(b,{...idle,fire:true},1/60);
 const ray=b.swarm.bolts[0],beam=sightPoint(b);
 assert.deepEqual(Array.from(beam.origin),[ray.x,ray.y,ray.z]);
 assert.ok(beam.contact);assert.deepEqual(Array.from(beam.end),Array.from(ray.wall));
 b.kit.tool=0;assert.equal(sightPoint(b),null);
});
test('a shot during a turn follows the visible muzzle and keeps its original bearing',()=>{
 const b=swarmFixture([]),dt=1/60;
 game.tick(b,{...idle,forward:1,fire:true},dt);
 const ray=b.swarm.bolts[0],launch=b.g.facing;
 assert.ok(launch>0&&launch<Math.PI/2);
 assert.equal(b.kit.fx.yaw,launch);
 assert.equal(ray.c,Math.cos(launch));assert.equal(ray.s,Math.sin(launch));
 advance(b,.1,{...idle,forward:1});
 assert.ok(b.g.facing>launch);assert.equal(b.kit.fx.yaw,b.g.facing);assert.equal(ray.yaw,launch);
});
test('stopping holds the last facing and a nearby enemy cannot steer subsequent shots',()=>{
 const b=swarmFixture([[-4,0,'brine',false,3]]),threat=b.enemies[0];threat.recover=3;
 advance(b,.5,{...idle,forward:1,side:-1});
 const stopped=b.g.facing,shots=[];b.onPulse=()=>shots.push(b.kit.fx.yaw);
 advance(b,1.1,{...idle,fire:true});
 assert.ok(Math.abs(stopped-Math.PI/4)<.001);
 assert.ok(shots.length>=3&&shots.every(yaw=>yaw===stopped));assert.equal(threat.hp,3);
});
test('travelling pulse strikes successive ranks on different ticks and stops at armor',()=>{
 const b=swarmFixture([[2,0,'brine'],[4,.1,'quartz'],[7,0,'quartz',false,2],[9,0,'brine'],[-2,0,'brine']]);
 const sounds=[];b.onTargetHit=(type,armor)=>sounds.push([type,armor]);
 game.tick(b,{...idle,fire:true},1/60);
 assert.equal(b.swarm.total,0);assert.equal(b.swarm.bolts.length,1);
 assert.ok(b.swarm.launch);assert.equal(b.swarm.hitCue,undefined);assert.equal(sounds.length,0);
 advance(b,.10);assert.equal(b.swarm.total,1);assert.equal(b.swarm.falling[0].type,'brine');
 const firstHit=b.swarm.hitCue;assert.ok(firstHit);
 advance(b,.13);assert.equal(b.swarm.total,2);
 assert.ok(b.swarm.falling[1].t0-b.swarm.falling[0].t0>.045);
 advance(b,.3);assert.equal(b.enemies.length,3);assert.equal(b.swarm.bolts.length,0);
 assert.equal(b.swarm.hitCue,firstHit,'only the first contact of a piercing shot nudges the view');
 assert.deepEqual(sounds,[['brine',false],['quartz',false],['quartz',true]]);
 assert.equal(b.swarm.stats[0].beam,2);assert.equal(b.swarm.stats[0].best,2);
 assert.equal(b.enemies.find(e=>!e.small).hp,2);
});
test('holding aim preserves the muzzle bearing while retreating and releases into the next turn',()=>{
 const b=swarmFixture([]),before=b.p.x;
 advance(b,.40,{...idle,side:1,holdAim:true,fire:true});
 assert.ok(b.p.x<before-.2);assert.equal(b.g.facing,0);
 assert.ok(b.swarm.bolts.some(ray=>ray.c===1));
 advance(b,.45,{...idle,side:1,fire:true});assert.ok(Math.cos(b.g.facing)<-.99);
});
test('the equipped scatter gun sends five short diverging pellets and stops each at the first creature',()=>{
 const b=swarmFixture([[4,0,'brine',false,12],[6,0,'brine',false,12]]);
 b.enemies.forEach(e=>e.recover=3);b.kit.ranged='scatter';
 game.tick(b,{...idle,fire:true},1/60);
 const rays=b.swarm.bolts;
 assert.equal(rays.length,5);assert.equal(b.kit.fx.variant,'scatter');
 assert.ok(rays[0].s<-.2&&rays[4].s>.2);assert.ok(rays.every(ray=>ray.limit===1&&ray.range<7));
 advance(b,.4);assert.ok(b.enemies[0].hp<12);assert.equal(b.enemies[1].hp,12);
});
test('a bank boulder stops a piercing round after the exposed enemy and before the sheltered one',()=>{
 const b=swarmFixture([]);
 Object.assign(b.p,{x:26,y:8.4});
 for(const x of [28.6,34]){
   game.spawn(b,'brine',0);
   Object.assign(b.enemies.at(-1),{x,y:8.4,hp:1,age:1,recover:4});
 }
 const sheltered=b.enemies[1],fire={...idle,fire:true};
 game.tick(b,fire,1/60);
 const wall=b.swarm.bolts[0].wall;
 assert.ok(wall[0]>30&&wall[0]<31);
 advance(b,.20);
 assert.equal(b.swarm.total,1);assert.equal(sheltered.hp,1);
 assert.ok(b.coverHits.some(hit=>hit.point===wall));assert.equal(b.swarm.bolts.length,0);
 Object.assign(b.p,{x:29,y:13.4});b.g.facing=-Math.PI/4;advance(b,.3);
 advance(b,.55,{...idle,fire:true});assert.equal(sheltered.hp,0);
});
test('a muzzle extending into the boulder cannot spawn a round on the far side',()=>{
 const b=swarmFixture([]);Object.assign(b.p,{x:30.42,y:8.45});
 game.tick(b,{...idle,fire:true},1/60);
 assert.equal(b.swarm.bolts.length,0);assert.equal(b.coverHits.length,1);
 assert.ok(b.coverHits[0].point[0]<31);
});
test('the intake housing stops a low shot but leaves a clear path above the lid',()=>{
 const low=[26,15,.53],high=[26,15,2],to=[26,18,2];
 const hit=game.coverEnd(low,[26,18,low[2]]);
 assert.ok(hit[1]<16.5&&hit[1]>16);assert.equal(game.coverEnd(high,to),to);
});
test('ordinary encounter fire stops at the same boulder as the piercing pulse',()=>{
 const b=game.start(3);game.begin(b);b.spawned=20;
 Object.assign(b.p,{x:26.5,y:8.4});
 game.spawn(b,'brine',0);const e=b.enemies[0];
 Object.assign(e,{x:34,y:8.4,age:1,hp:2,recover:.8});
 game.tick(b,{...idle,fire:true},1/60);
 assert.equal(e.hp,2);assert.equal(b.coverHits.length,1);
 assert.equal(b.shots[0].end,b.coverHits[0].point);
});
test('after a sweep the first rifle round leaves the muzzle along the visible facing',()=>{
 const b=swarmFixture([]),dt=1/60;
 game.tick(b,{...idle,melee:true},dt);
 advance(b,.50,{...idle,forward:1});
 let last=b.kit.fx.yaw;
 for(let i=0;i<70&&!b.swarm.bolts.length;i++){
   game.tick(b,{...idle,forward:1,fire:true},dt);
   const yaw=b.kit.fx?.yaw??b.g.facing;
   assert.ok(Math.abs(Math.atan2(Math.sin(yaw-last),Math.cos(yaw-last)))<.16);
   last=yaw;
 }
 const ray=b.swarm.bolts[0];
 assert.equal(ray.yaw,b.g.facing);assert.equal(ray.slope,Math.tan(b.kit.fx.pitch));
 assert.ok((ray.x-b.p.x)*ray.c+(ray.y-b.p.y)*ray.s>.6,'projectile should start at the muzzle');
 advance(b,.24,{...idle,forward:1});
 assert.equal(b.kit.fx,null);assert.equal(b.kit.aimPitch,Math.atan(ray.slope));
});
test('baton contacts follow its arc; bodies fly apart, land, then leave the renderer',()=>{
 const b=swarmFixture([[1.6,1.7,'brine'],[1.5,-1.7,'quartz'],[2.3,.05,'brine'],[-3,0,'brine']]);
 let hits=0;b.onTargetHit=()=>hits++;
 game.tick(b,{...idle,melee:true},1/60);assert.equal(b.kit.tool,0);
 advance(b,.16);assert.equal(b.swarm.total,0);assert.equal(hits,0);advance(b,.43);
 const falls=b.swarm.falling;assert.equal(falls.length,3);
 assert.ok(hits>0);assert.equal(b.swarm.hitCue.time,falls[0].t0);
 assert.ok(falls[0].t0<falls[1].t0&&falls[1].t0<falls[2].t0);
 assert.ok(falls[0].angle-falls[2].angle>.5);
 assert.ok(falls.every(f=>f.z>0&&Math.hypot(f.x-f.x0,f.y-f.y0)>.1));
 advance(b,1.4);assert.equal(b.swarm.stats[0].sweep,3);assert.equal(b.swarm.stats[0].best,3);
 assert.equal(b.swarm.falling.length,0);assert.equal(b.kit.tool,1);
});
test('core shatter counts once for each nearby small creature and leaves distant ones alive',()=>{
 const b=swarmFixture([[3,0,'quartz',false,1],[3,2,'brine'],[3,-2,'quartz'],[8,3,'brine']]);
 b.enemies[0].recover=1;
 game.tick(b,{...idle,fire:true},1/60);advance(b,.70);
 assert.equal(b.swarm.total,3);assert.equal(b.swarm.stats[0].chain,2);
 assert.equal(b.swarm.stats[0].best,3);assert.equal(b.enemies.length,1);
});
test('the landing clock excludes ready time, waits for survivors and ends after the fourth wave',()=>{
 const b=game.start(6);advance(b,1.2);assert.equal(b.swarm.clock,0);game.begin(b);
 b.swarm.wave=3;b.swarm.age=82;b.swarm.next=0;
 game.spawn(b,'quartz',0);game.tick(b,idle,1/60);assert.equal(b.mode,'combat');
 assert.equal(b.enemies.length,1);b.enemies=[];game.tick(b,idle,1/60);
 assert.equal(b.mode,'won');const end=b.swarm.clock;advance(b,1);assert.equal(b.swarm.clock,end);
});

test('fallen enemies leave typed materials until the pilot walks over after the last wave',()=>{
 const b=swarmFixture([[3.5,0,'brine'],[5,0,'quartz']]);
 b.swarm.wave=3;b.swarm.age=82;
 game.tick(b,{...idle,fire:true},1/60);advance(b,2);
 assert.equal(b.mode,'won');assert.equal(b.kills,2);
 assert.deepEqual(Array.from(b.drops,d=>d.type).sort(),['brine','quartz']);
 assert.equal(b.bag.brine+b.bag.quartz,0);
 advance(b,1.8,{...idle,side:-1});
 assert.equal(b.drops.length,0);assert.equal(b.bag.brine,1);assert.equal(b.bag.quartz,1);
 advance(b,1);assert.equal(b.bag.brine+b.bag.quartz,2);
});
test('a single-species encounter yields a larger specimen and keeps it through intermission',()=>{
 const b=game.start();game.begin(b);b.spawned=4;b.kills=3;
 game.spawn(b,'co2',0);Object.assign(b.enemies[0],{x:b.p.x+3,y:b.p.y,age:2,hp:1,wait:9});
 game.tick(b,{...idle,fire:true},1/60);
 assert.equal(b.mode,'intermission');assert.equal(b.drops[0].type,'co2');
 advance(b,1,{...idle,side:-1});
 assert.equal(b.bag.co2,3);assert.equal(b.drops.length,0);
 advance(b,3);assert.equal(b.stage,1);assert.equal(b.bag.co2,3);
});

test('the suit draws nearby samples into the moving pilot and credits each on arrival',()=>{
 const b=game.start(6);b.mode='won';Object.assign(b.p,{x:23,y:12});
 const brine={x:26,y:12,type:'brine',amount:2},far={x:17,y:12,type:'quartz',amount:1};
 b.drops.push(brine,far);advance(b,.25);
 assert.ok(brine.x<26&&brine.x>24&&brine.lift>.35);
 assert.equal(b.bag.brine,0);assert.equal(far.x,17);assert.ok(!far.pull);
 advance(b,.9,{...idle,forward:1});
 assert.equal(b.bag.brine,2);assert.equal(b.drops.length,1);assert.equal(b.drops[0],far);
 advance(b,1);assert.equal(b.bag.brine,2);
});
test('a pipe blocks magnetic retrieval until the pilot comes around it',()=>{
 const b=game.start(6);b.mode='won';Object.assign(b.p,{x:25,y:15.4});
 const item={x:25,y:17.5,type:'quartz',amount:2};b.drops.push(item);
 advance(b,1);assert.equal(item.y,17.5);assert.equal(b.bag.quartz,0);
 Object.assign(b.p,{x:26.9,y:17.5});advance(b,1.2);
 assert.equal(b.bag.quartz,2);assert.equal(b.drops.length,0);
});

test('only the upgraded suit reaches a five-metre sample; its six-metre edge still leaves distant piles',()=>{
 for(const level of [0,1]){
   const b=game.start(6);b.mode='won';b.magnetLevel=level;Object.assign(b.p,{x:23,y:12});
   b.drops.push({x:28,y:12,type:'quartz',amount:2},{x:16.8,y:12,type:'brine',amount:1});
   advance(b,2);
   assert.equal(b.bag.quartz,2*level);assert.equal(b.bag.brine,0);
 }
});

test('station magnet adds to both the basic and ship-improved collector radius',()=>{
  for(const level of [0,1])for(const bonus of [0,.5]){
    const b=game.start(6);b.mode='won';b.magnetLevel=level;b.stationPull=bonus;
    Object.assign(b.p,{x:23,y:12});
    b.drops.push({x:23+(level?6.25:3.6),y:12,type:'quartz',amount:2});
    advance(b,2);
    assert.equal(b.bag.quartz,bonus?2:0);
  }
});

test('landing HUD counts whole shots and charges one cost per volley, including misses',()=>{
  for(const [type,cost] of [['pulse',1],['scatter',2]]){
    const b=swarmFixture([]);b.kit.ranged=type;
    const read=()=>hud.read(b.kit,b);
    assert.equal(read().count,String(60/cost));
    game.tick(b,{...idle,fire:true},1/60);
    assert.equal(b.kit.ammo,60-cost);
    assert.equal(read().count,String(60/cost-1));
    assert.equal(read().fill,0);
    advance(b,.2,{...idle,fire:true});
    assert.equal(b.kit.ammo,60-cost);
    assert.ok(read().fill>0&&read().fill<1);
    advance(b,1);
    assert.equal(read().fill,1);
  }
});
test('an odd cell cannot launch a spread, the baton still works and backup charge takes three seconds',()=>{
  const b=swarmFixture([]);b.kit.ranged='scatter';b.kit.ammo=1;
  const input={...idle,fire:true};
  advance(b,1,input);
  assert.equal(b.kit.ammo,1);assert.equal(b.swarm.launch,undefined);
  assert.equal(hud.read(b.kit,b).tone,'empty');
  game.tick(b,{...input,melee:true},1/60);
  assert.ok(b.swarm.sweep);assert.equal(b.kit.ammo,1);
  advance(b,1.95);
  assert.equal(b.kit.ammo,1);
  advance(b,.05);
  assert.equal(b.kit.ammo,9);assert.equal(hud.read(b.kit,b).count,'4');
  game.tick(b,input,1/60);
  assert.equal(b.kit.ammo,7);
});
test('sample recovery credits the shared pack without spending samples and cancels a pending backup',()=>{
  const b=swarmFixture([]);b.kit.ammo=0;
  const loot=amount=>{b.drops.push({...b.p,type:'quartz',amount});advance(b,.5)};
  loot(1);assert.equal(b.kit.ammo,0);
  loot(1);assert.equal(b.kit.ammo,1);assert.equal(b.backupTime,0);
  advance(b,4);assert.equal(b.kit.ammo,1);
  loot(5);assert.equal(b.kit.ammo,3);assert.equal(b.bag.quartz,7);
  b.kit.ammo=59;loot(5);assert.equal(b.kit.ammo,60);
});
test('short encounters spend cells, pause during the break, and restock only at wave start',()=>{
  const b=game.start();game.begin(b);
  game.tick(b,{...idle,fire:true},1/60);assert.equal(b.kit.ammo,59);
  b.mode='intermission';b.wait=1;b.kit.ammo=5;
  advance(b,.5,{...idle,fire:true});assert.equal(b.kit.ammo,5);
  advance(b,.6);assert.equal(b.kit.ammo,25);assert.equal(b.reload,0);
  advance(b,1);assert.equal(b.kit.ammo,25);
  b.kit.ammo=0;advance(b,1,{...idle,fire:true});assert.equal(b.shots.length,0);
});
test('regular HUD stays independent of hit prompts, and yields to collection gauges',()=>{
  const k=game.start().kit;k.ammo=8;
  for(const [ranged,count] of [['pulse','8'],['lance','2'],['scatter','4'],['hush','4']]){
    Object.assign(k,{ranged,noticeTime:1,notice:'hit'});
    assert.equal(hud.read(k).count,count);
  }
  k.tool=0;assert.equal(hud.read(k).id,'baton');
  k.tool=2;k.focus={kind:'ore',hp:3,max:6};assert.equal(hud.read(k).count,'50');
  k.tool=3;assert.equal(hud.read(k),null);assert.equal(hud.read(null),null);
});

test('bank cases require a nearby pilot and grant one swap plus a capped refill, keeping both slots',()=>{
 const b=swarmFixture([]);events.prepare(b);const [gun,baton]=b.swarm.cases;
 assert.equal(gun.item,'heavy');assert.equal(baton.item,'coil');
 Object.assign(b.p,{x:26,y:8});b.kit.ammo=31;
 advance(b,.1);events.take(b);assert.equal(gun.opened,null);
 Object.assign(b.p,{x:gun.x,y:gun.y});advance(b,.05);events.take(b);
 assert.equal(events.primary(b.kit),'heavy');assert.equal(b.kit.ammo,47);
 events.take(b);assert.equal(b.kit.ammo,47);
 events.cycle(b,false);assert.equal(events.primary(b.kit),'pulse');
 events.cycle(b,false);assert.equal(events.primary(b.kit),'heavy');
 Object.assign(b.p,{x:baton.x,y:baton.y});advance(b,.05);events.take(b);
 assert.equal(b.kit.ammo,60);assert.equal(b.kit.coil,true);
 assert.equal(events.primary(b.kit),'heavy');events.cycle(b,true);assert.equal(b.kit.coil,false);
});
test('a full pack keeps the recovered cells for one later refill',()=>{
 const b=swarmFixture([]);events.prepare(b);
 const c=b.swarm.cases[0];
 Object.assign(b.p,{x:c.x,y:c.y});advance(b,.05);events.take(b);
 assert.equal(b.kit.ammo,60);assert.equal(b.swarm.spareCells,16);
 assert.match(hud.read(b.kit,b).supply,/예비 16/);
 b.kit.ammo=1;advance(b,.05);assert.equal(b.kit.ammo,17);assert.equal(b.swarm.spareCells,0);
 b.kit.ammo=0;advance(b,4);assert.equal(b.kit.ammo,0);
});
test('staying by the ramp through wave changes gives no loot, supply drops or free cells',()=>{
 const b=swarmFixture([]);events.prepare(b);Object.assign(b.p,{x:26,y:8});
 b.kit.ammo=0;b.magnetLevel=1;
 const initial=JSON.stringify(b.swarm.cases);
 for(let wave=0;wave<4;wave++){
  Object.assign(b.swarm,{wave,age:11.99});
  advance(b,4);events.take(b);
  assert.equal(b.kit.ammo,0);assert.equal(b.swarm.reserve.length,0);
  assert.equal(JSON.stringify(b.swarm.cases),initial);
 }
 b.mode='intermission';b.wait=.01;b.swarm.wave=1;
 advance(b,.02);assert.equal(b.kit.ammo,0);
 assert.ok(!hud.read(b.kit,b).alert.includes('비상'));
});
test('chiefs arrive once on top of full standard packs and hold the wave open past timeout',()=>{
 for(const [wave,at,cap,seconds] of [[0,51,6,61],[2,31,14,74],[3,36,18,81]]){
  const b=swarmFixture([]),s=b.swarm;Object.assign(s,{wave,age:at-.01,next:0,pack:2});
  advance(b,.2);assert.equal(events.duration(s),seconds);
  assert.equal(b.enemies.filter(e=>!e.chief).length,cap);
  assert.equal(b.enemies.filter(e=>e.chief).length,1);
  b.enemies=[s.chief];s.age=seconds;advance(b,.1);assert.equal(b.mode,'combat');
  b.kit.shield=12;
  Object.assign(s.chief,{hp:1,x:b.p.x+3,y:b.p.y,age:2,wait:30});
  advance(b,.3,{...idle,fire:true});assert.equal(s.chief,null);
  assert.equal(b.mode,wave===3?'won':'intermission');
  assert.equal(b.kit.shield,wave===3?24:12);
  assert.equal(s.cases.length,0);
 }
});
test('only the final chief disturbs the ground, anchored at its entry point',()=>{
 for(const wave of [0,2,3]){
  const b=swarmFixture([]);events.prepare(b,true);
  Object.assign(b.swarm,{wave,age:3.99});
  advance(b,.1);
  const {chief,arrival}=b.swarm;
  assert.ok(chief);
  if(wave!==3){assert.equal(arrival,undefined);continue}
  assert.equal(arrival.x,chief.x);assert.equal(arrival.y,chief.y);
  advance(b,1.25);
  assert.notEqual(chief.x,arrival.x);
 }
});
test('the crown splits once when a precision pulse crosses half health',()=>{
 const b=swarmFixture([[4,0,'brine',false,20]]);
 const e=b.enemies[0],sounds=[],hits=[];
 Object.assign(e,{chief:{hp:38,final:true},recover:1,scale:1.68});
 b.swarm.chief=e;
 b.onCue=id=>sounds.push(id);
 b.onTargetHit=(kind,armor,info)=>hits.push(info);
 const shot=()=>{game.tick(b,{...idle,fire:true},1/60);advance(b,.32)};
 shot();
 assert.equal(e.hp,17);
 assert.equal(b.swarm.rupture.start,e.splitAt);
 assert.ok(hits[0].exposed&&hits[0].chief);
 assert.ok(b.flashes.some(f=>f.struck&&f.height>2));
 const origin={...b.swarm.rupture};
 e.x+=.5;e.recover=0;b.reload=0;
 shot();
 assert.equal(e.hp,16);
 assert.equal(hits[1].exposed,false);
 assert.deepEqual({...b.swarm.rupture},origin);
 assert.equal(sounds.filter(s=>s==='rupture').length,1);
});
test('the final chief alternates wave fronts and rushes and adds two fronts at half health',()=>{
 const b=swarmFixture([]);events.prepare(b,true);b.swarm.wave=3;b.swarm.age=3.99;
 advance(b,.1);const e=b.swarm.chief;assert.ok(e.chief.final);
 Object.assign(e,{x:b.p.x+5,y:b.p.y,age:1,wait:0});advance(b,.1);assert.equal(e.lanes.length,3);
 advance(b,1.1);assert.ok(e.recover>0);assert.equal(b.surges.length,3);
 assert.equal(e.floor.id,'mark');
 e.hp=18;e.wait=e.recover=0;advance(b,.1);assert.equal(e.attack,0);
 advance(b,e.floor.due-b.time+.05);assert.equal(e.rush,true);
 advance(b,1.25);assert.ok(e.dash>0);
 advance(b,.8);assert.ok(e.recover>0);
 e.wait=e.recover=0;advance(b,.1);assert.equal(e.lanes.length,5);
});

test('a brine chief warns both flanks before sending a guardable pair across the original lane',()=>{
 const b=swarmFixture([[-5,0,'brine',false,13]]),e=b.enemies[0];
 Object.assign(e,{chief:{hp:13},wait:0,pattern:0});
 advance(b,1.17);
 const {lines,due}=e.flanks;
 assert.equal(lines.length,2);
 assert.ok(Math.abs(lines[0].dx*e.line.dx+lines[0].dy*e.line.dy)<1e-6);
 assert.ok(Math.abs(lines[0].dy+lines[1].dy)<1e-6);
 assert.ok(due-b.time>.9);
 const x=lines[0].x;
 b.p.x+=2;advance(b,.8);
 assert.ok(!b.surges.some(f=>f.flank));
 advance(b,.3);
 assert.equal(e.flanks,null);
 assert.equal(b.surges.filter(f=>f.flank).length,2);
 assert.equal(b.surges.find(f=>f.flank).x,x);
});
test('crystal fissures follow the completed charge and leave four diagonal exits',()=>{
 const b=swarmFixture([[-3,0,'quartz',false,16]]),e=b.enemies[0];
 Object.assign(e,{chief:{hp:16},wait:0,pattern:0});
 advance(b,1.2);assert.ok(!e.floor);
 advance(b,.39);
 const f=e.floor;
 assert.equal(f.id,'cross');
 assert.ok(signals.clearance(f,f.x+3,f.y)<0);
 assert.ok(signals.clearance(f,f.x+2,f.y-2)>0);
 const arrow=signals.escape(b,e,()=>true);
 assert.ok(arrow&&signals.clearance(f,arrow.x,arrow.y)>0);
 b.p.x=f.x+2;b.p.y=f.y-2;
 const shield=b.kit.shield;
 advance(b,1.22);
 assert.equal(b.kit.shield,shield);assert.equal(e.floor,null);
});
test('a locked vent is evadable, ignores guard, and cannot hit again or outlive the owner',()=>{
 for(const action of ['stay','leave','kill']){
  const b=swarmFixture([[-6,0,'brine',false,38]]),e=b.enemies[0];
  Object.assign(e,{chief:{hp:38,final:true},wait:0,pattern:0});
  b.swarm.chief=e;
  advance(b,1.18);
  assert.equal(e.floor.id,'mark');
  b.surges=[]; // Isolate the delayed ground hit from the already released crests.
  if(action==='leave')b.p.y-=3;
  if(action==='kill'){e.hp=0;events.fallen(b,e)}
  advance(b,.61);signals.guard(b);
  assert.equal(b.kit.shield,100);
  advance(b,signals.patterns.mark.windup-.6);assert.equal(b.kit.shield,action==='stay'?100-signals.patterns.mark.power:100);
  if(action==='stay')assert.equal(b.lastHit,'수압 분출');
  advance(b,.8);assert.equal(b.kit.shield,action==='stay'?100-signals.patterns.mark.power:100);
 }
});
test('after a slam, only the annulus is dangerous and both rims are safe exits',()=>{
 for(const d of [3,6.3,9.6]){
  const b=swarmFixture([[-6,0,'brine',false,18]]),e=b.enemies[0];
  Object.assign(e,{chief:{hp:38,final:true},slam:.01,slamUsed:true,pattern:0,wait:4});
  advance(b,.04);
  assert.equal(e.floor.id,'tide');
  b.p.x=e.floor.x+d;
  advance(b,.88);assert.equal(b.kit.shield,100);
  advance(b,.31);
  assert.equal(b.kit.shield,d===6.3?100-signals.patterns.tide.power:100);
 }
});
test('the first tide adds two fully signalled side waves with two open radial exits',()=>{
 for(const [step,returnEarly] of [[-2.5,false],[0,false],[2.5,false],[2.5,true]]){
  const b=swarmFixture([[-6.3,0,'brine',false,18]]),e=b.enemies[0];
  Object.assign(e,{chief:{hp:38,final:true},slam:.01,slamUsed:true,pattern:0,wait:4});
  game.tick(b,idle,1/60);
  assert.equal(e.flanks.lines.length,2);
  assert.ok(Math.abs(e.flanks.due-b.time-signals.surge.windup)<1e-6);
  assert.equal(e.flanks.lines[0].dy,-e.flanks.lines[1].dy);
  b.p.x+=step;
  advance(b,1.05);assert.equal(b.surges.length,0);
  advance(b,.10);assert.equal(b.surges.filter(f=>f.pincer).length,2);
  // Stepping back too early catches the crests. A stationary pilot has
  // already taken the ring hit and still has its ordinary hit immunity.
  if(returnEarly)b.p.x-=step;
  advance(b,.93);
  assert.equal(b.kit.shield,returnEarly?73:step?100:100-signals.patterns.tide.power);
  if(returnEarly)assert.equal(b.lastHit,'왕관 협공');
  e.slam=.01;advance(b,.04);assert.equal(e.flanks,null);
 }
});
test('the last quarter respects the exposed core, re-aims once, then opens for retaliation',()=>{
 const b=swarmFixture([[-5,0,'brine',false,10]]),e=b.enemies[0];
 Object.assign(e,{chief:{final:true,hp:38},slamUsed:true,splitAt:-5,pattern:0});
 b.swarm.chief=e;
 advance(b,.1);assert.ok(!e.lastStand);
 e.hp=9;e.recover=.4;
 advance(b,.3);assert.ok(!e.lastStand);
 advance(b,.15);
 assert.equal(e.lastStand,1);assert.equal(e.floor.id,'mark');
 assert.equal(e.flanks.lines.filter(l=>l.pincer).length,2);
 const origin=e.floor.x;
 b.p.x-=3;
 advance(b,signals.patterns.mark.windup-.1);assert.equal(e.lastStand,1);assert.ok(!e.attack);
 advance(b,.13);
 assert.equal(e.lastStand,2);assert.equal(e.floor.id,'cross');
 assert.equal(e.floor.x,origin-3);assert.equal(b.surges.length,2);
 b.p.x-=2;b.p.y-=2;
 advance(b,1.15);
 assert.ok(e.recover>1);assert.equal(e.lastStand,3);
 assert.equal(b.kit.shield,100);
 advance(b,1.8);
 assert.ok(e.attack>0);assert.ok(!e.floor);assert.ok(!e.flanks);
});
test('a pilot can break the last sequence by killing the crown in its first tell',()=>{
 const b=swarmFixture([[3,0,'brine',false,1]]),e=b.enemies[0];
 Object.assign(e,{chief:{final:true,hp:38},slamUsed:true,splitAt:-4,pattern:0});
 b.swarm.chief=e;
 advance(b,.06);assert.equal(e.lastStand,1);
 game.tick(b,{...idle,fire:true},1/60);
 advance(b,2.4);
 assert.equal(b.swarm.chief,null);assert.equal(b.surges.length,0);
 assert.equal(b.kit.shield,100);
});
test('undertow only flanks distant pilots and stops short of the exposed core',()=>{
 for(const [d,side] of [[3,0],[6,-1],[6,1]]){
  const b=swarmFixture([[-d,0,'brine',false,14]]),e=b.enemies[0];
  Object.assign(e,{chief:{final:true,hp:38},attack:.01,returnWave:true,lanes:[],pattern:1,slamUsed:true,yaw:0,rush:false});
  advance(b,.05);
  if(d===3){assert.ok(!e.flanks);continue}
  assert.ok(e.flanks.undertow);
  assert.equal(e.flanks.lines.length,3);
  const center=e.flanks.lines[1];
  assert.ok(center.x>b.p.x&&center.dx<0);
  assert.ok(Math.abs(center.x+center.dx*center.length-e.x-3.35)<1e-6);
  b.p.y+=4*side;advance(b,.85);
  assert.equal(b.surges.length,0);
  advance(b,.22);
  assert.equal(b.surges.filter(l=>l.undertow).length,3);
  assert.equal(b.surges[1].y,center.y);
  // The upper boundary clips a move toward +y, leaving the pilot in the outer lane.
  advance(b,1);assert.equal(b.kit.shield,side<0?100:86);
  if(side>0)assert.equal(b.lastHit,'회수 쇄파');
 }
});
test('the split crown telegraphs a separate return front before its next charge',()=>{
 const b=swarmFixture([[5,0,'brine',false,16]]),e=b.enemies[0];
 Object.assign(e,{chief:{hp:38,final:true},slamUsed:true,pattern:0,wait:0,age:1});
 b.swarm.chief=e;
 advance(b,.1);assert.equal(e.lanes.length,5);
 advance(b,1.1);assert.ok(e.repeatWave);
 advance(b,e.floor.due-b.time+.1);assert.ok(e.returnWave&&e.attack>.75&&!e.rush);
 assert.ok(e.lanes.every(l=>l.returnWave));
 advance(b,1.1);assert.ok(!e.repeatWave);
 advance(b,1.2);assert.ok(e.rush&&!e.returnWave);
});
test('discovery needs a clear approach, then a close interaction even with a magnet',()=>{
 const b=swarmFixture([]);events.prepare(b);b.magnetLevel=1;
 const c=b.swarm.cases[0];Object.assign(c,{x:22,y:17.3});
 Object.assign(b.p,{x:22,y:15.7});advance(b,.1);
 assert.equal(c.found,false);events.take(b);assert.equal(c.opened,null);
 Object.assign(b.p,{x:22,y:19.5});advance(b,.1);
 assert.equal(c.found,true);events.take(b);assert.equal(c.opened,null);
 b.p.y=17.4;advance(b,.1);assert.equal(c.opened,null);
 b.p.y=15.7;events.take(b);assert.equal(c.opened,null);
 b.p.y=17.4;events.take(b);assert.notEqual(c.opened,null);
});
test('an enhanced sweep reaches the outer ring and keeps its original power during a swap',()=>{
 const b=swarmFixture([[4.05,0,'brine',false,3]]);
 b.swarm.reserve=['coil'];events.cycle(b,true);
 game.tick(b,{...idle,melee:true},1/60);
 events.cycle(b,true);assert.equal(b.kit.coil,false);
 advance(b,.6);assert.equal(b.swarm.total,1);
});

test('crossfire overlaps full tells from opposite sides with two separate shield impacts',()=>{
 for(const fps of [30,60,72,120])for(const wave of [0,1,2,3]){
  const b=swarmFixture([[-1,0,'brine'],[1,0,'quartz']]),cues=[];
  b.swarm.wave=wave;
  b.onCue=id=>cues.push({id,t:b.time});
  for(const e of b.enemies)e.wait=0;
  const yellow=new Map();
  let overlap=0;
  for(let j=0;j<fps*2;j++){
   game.tick(b,idle,1/fps);
   if(b.enemies.every(e=>e.attack>0))overlap+=1/fps;
   for(const e of b.enemies)if(e.attack>0&&!signals.contactLate(b,e))
     yellow.set(e.type,(yellow.get(e.type)||0)+1/fps);
  }
  const hits=cues.filter(c=>c.id==='shieldHit');
  assert.deepEqual(cues.map(c=>c.id),['brineCoil','geodeLift','brineSnap','shieldHit','geodeSlam','shieldHit']);
  assert.ok(overlap>.15);
  for(const [i,j] of [[0,2],[1,4]])assert.ok(Math.abs(cues[j].t-cues[i].t-1)<1.1/fps);
  for(const type of ['brine','quartz'])assert.ok(yellow.get(type)>=.75,type+' at '+fps+' fps');
  const gap=hits[1].t-hits[0].t;
  assert.ok(gap>=.60-1e-6&&gap<=.78+1/fps);
  assert.equal(b.kit.shield,92);assert.equal(b.hp,100);
 }
});
test('only outer lanes gain pace on the late approach and both keep the full contact tell',()=>{
 const sample=(lane,wave)=>{
   const b=swarmFixture([[5,0,'brine']]),e=b.enemies[0];
   b.swarm.wave=wave;e.wait=0;e.lane=lane;
   const {x,y}=e;
   game.tick(b,idle,1/60);
   const speed=Math.hypot(e.x-x,e.y-y)*60,dy=e.y-y;
   for(let i=0;i<240&&!e.attack;i++)game.tick(b,idle,1/60);
   assert.ok(Math.abs(e.attack+1/60-1)<1e-6);
   return {speed,dy};
 };
 const first=sample(0,0),mid=sample(0,3),left=sample(-1,3),right=sample(1,3);
 assert.ok(Math.abs(mid.speed-first.speed-.66)<.001);
 assert.ok(left.dy*right.dy<0);
 assert.ok(Math.abs(left.speed-mid.speed-.78)<.001);
 assert.ok(Math.abs(right.speed-left.speed)<.001);
});
test('same-side ranks wait, and a third attacker cannot stack a simultaneous warning',()=>{
 for(const third of [false,true]){
  const b=swarmFixture([[.93,0,'brine'],[.95,.14,'quartz'],[-1.1,0,'quartz']]);
  b.swarm.wave=3;
  for(const e of b.enemies)e.wait=0;
  if(!third)b.enemies.pop();
  // Freeze the formation to test the scheduler independently of separation.
  for(let i=0;i<54;i++){
   b.enemies[0].x=b.p.x+.93;b.enemies[0].y=b.p.y;
   b.enemies[1].x=b.p.x+.95;b.enemies[1].y=b.p.y+.14;
   game.tick(b,idle,1/60);
  }
  assert.equal(b.enemies.filter(e=>e.attack>0).length,third?2:1);
  assert.equal(b.enemies[1].attack,0);
 }
});
test('a perpendicular step clears both converging attacks after both tells appear',()=>{
 const b=swarmFixture([[-1,0,'brine'],[1,0,'quartz']]);
 b.swarm.wave=3;
 for(const e of b.enemies)e.wait=0;
 advance(b,.66);
 assert.ok(b.enemies.every(e=>e.attack>0));
 advance(b,1.1,{...idle,forward:1});
 assert.equal(b.kit.shield,100);
});
test('an isolated brine unit rounds the intake instead of firing across the pipe forever',()=>{
 const b=swarmFixture([[0,0,'brine',false,3]]),e=b.enemies[0];
 Object.assign(b.p,{x:24,y:15.8});
 Object.assign(e,{x:24.2,y:17.05,wait:0});
 advance(b,.5);assert.equal(e.attack,0);assert.ok(e.x>25);
 advance(b,.5);assert.ok(e.x>=26.5);
 advance(b,.65);assert.ok(e.y<16&&e.attack>0);
});
test('the brine chief rounds the intake between casts without changing a committed warning',()=>{
 const b=swarmFixture([[0,0,'brine',false,13]]),e=b.enemies[0];
 Object.assign(b.p,{x:24,y:15.8});
 Object.assign(e,{chief:{hp:13},x:24.2,y:17.05,wait:0});
 advance(b,.5);
 assert.ok(e.detour&&e.x>25);assert.equal(e.attack,0);
 advance(b,1.1);
 assert.ok(e.y<16&&e.attack>0);
 const warning=e.attack,x=e.x,y=e.y;
 b.p.y=17.3;
 advance(b,.1);
 assert.ok(Math.abs(e.attack-warning+.1)<.02);
 assert.equal(e.x,x);assert.equal(e.y,y);
});
test('crowd separation cannot push a planted attacker out of its own warning',()=>{
 for(const sign of [-1,1]){
  const b=swarmFixture([[sign*.8,0,'brine'],[sign*.98,0,'quartz']]);
  const e=b.enemies[1],origin=[e.x,e.y];e.wait=0;
  for(let i=0;i<45;i++){
   game.tick(b,idle,1/60);
   assert.ok(e.attack>0);
   assert.deepEqual([e.x,e.y],origin);
  }
  advance(b,.34);
  assert.equal(b.kit.shield,96);
 }
});
test('the player can notice a contact tell for half a second then leave on foot',()=>{
 for(const fps of [30,60,72,120])for(const type of ['brine','quartz']){
  const b=swarmFixture([[-1,0,type]]),e=b.enemies[0];
  e.wait=0;
  const cues=[];b.onCue=id=>cues.push(id);
  for(let j=0;j<fps*1.1;j++){
   if(j===fps/2){assert.ok(e.attack>0);assert.equal(signals.contactLate(b,e),false)}
   game.tick(b,j<fps/2?idle:{...idle,forward:1},1/fps);
  }
  assert.ok(cues.includes(type==='brine'?'brineSnap':'geodeSlam'));
  assert.equal(b.kit.shield,100);
  assert.equal(b.impact,undefined);
 }
});
test('contact immunity is short, guard and distance still avoid damage and large attacks retain protection',()=>{
 const b=swarmFixture([[-1,0,'quartz']]),e=b.enemies[0];
 b.kit.shield=4;e.attack=.01;b.swarm.buffer=true;
 const cues=[];b.onCue=id=>cues.push(id);
 game.tick(b,idle,1/60);
 assert.ok(b.impact.broken);assert.equal(b.hurt,.52);assert.ok(cues.includes('shieldCrack'));
 assert.equal(b.kit.shield,25,'emergency recharge follows the break');
 assert.equal(b.hp,100);
 const other=swarmFixture([[-1,0,'brine']]);
 other.enemies[0].attack=.01;other.p.x+=2;
 game.tick(other,idle,1/60);
 assert.equal(other.kit.shield,100);assert.equal(other.hurt,0);
 const heavy=swarmFixture([[-1,0,'quartz',false,4]]);
 Object.assign(heavy.enemies[0],{dash:.4,dx:6,dy:0});
 game.tick(heavy,idle,1/60);assert.equal(heavy.hurt,.70);
});
test('G blocks both contact and incoming fronts, without consuming the suit shield or starting hit immunity',()=>{
 const b=swarmFixture([[-1,0,'brine']]);b.enemies[0].attack=.01;
 assert.equal(signals.guard(b),true);assert.equal(signals.guard(b),false);
 game.tick(b,idle,1/60);assert.ok(b.swarm.blockAt>0);b.enemies=[];
 const crest=()=>b.surges.push({x:b.p.x-.1,y:b.p.y,dx:1,dy:0,bend:0,length:6,u:0,hit:false});
 crest();advance(b,.2);assert.equal(b.kit.shield,100);assert.equal(b.hurt,0);
 assert.equal(b.impact,undefined);assert.equal(b.surges[0].hit,true);
 advance(b,.75);assert.equal(signals.guard(b),false);
 crest();advance(b,.1);assert.equal(b.kit.shield,88);
 advance(b,1.7);assert.equal(signals.guard(b),true);
});
test('ordinary and chief rushes ignore G but still drain the passive shield first',()=>{
 for(const boss of [false,true]){
  const b=swarmFixture([[-1.2,0,boss?'brine':'quartz',false,12]]);
  const e=b.enemies[0];Object.assign(e,{dash:.4,dx:8.4,dy:0});
  if(boss)Object.assign(e,{chief:{final:true,hp:38},rush:true});
  assert.equal(signals.kind(e).guardable,false);
  signals.guard(b);game.tick(b,idle,1/60);
  assert.equal(b.kit.shield,boss?70:81);assert.equal(b.kit.durability,100);
  assert.equal(b.swarm.blockAt,undefined);
 }
});
test('crown rush continues through the pilot to the end of its marked lane, hitting only once',()=>{
 const b=swarmFixture([[-4,0,'brine',false,38]]);
 const e=b.enemies[0];
 Object.assign(e,{chief:{hp:38,final:true},pattern:1,wait:0});
 advance(b,.05);
 assert.ok(e.rush&&e.attack>0);
 const end=e.line.x+e.line.dx*e.line.length;
 advance(b,1.55);
 assert.equal(b.kit.shield,70);
 assert.ok(e.rammed&&e.dash>0);
 advance(b,.5);
 assert.ok(e.recover>0);
 assert.ok(Math.abs(e.x-end)<.001);
 assert.equal(b.kit.shield,70);
});
test('rupture does not cancel a committed lane, then the crown warns once before hitting the disk',()=>{
 const b=swarmFixture([[-4,0,'brine',false,19]]);
 const e=b.enemies[0],cues=[];
 b.onCue=id=>cues.push(id);
 Object.assign(e,{chief:{hp:38,final:true},pattern:1,wait:0});
 advance(b,.05);e.splitAt=b.time;
 advance(b,1.28);
 assert.ok(e.dash&&!e.slam);
 advance(b,.65);
 assert.ok(e.slam>1);
 advance(b,e.slam-.55);signals.guard(b);
 advance(b,.37);
 assert.equal(b.kit.shield,70);
 advance(b,.27);
 assert.equal(b.kit.shield,32);assert.equal(b.lastHit,'왕관 강타');
 assert.ok(e.recover&&b.time<b.swarm.guardUntil);
 advance(b,1.7);
 assert.deepEqual(cues.filter(id=>id.startsWith('slam')),['slamWarn','slamHit']);
});
test('contact warning tracks time, momentum and stamina independently of guard',()=>{
 const b=swarmFixture([[.9,0,'brine']]),e=b.enemies[0];
 e.attack=.4;
 assert.equal(signals.contactLate(b,e),false);
 e.attack=.16;
 assert.equal(signals.contactLate(b,e),false);
 b.kit.winded=true;
 assert.equal(signals.contactLate(b,e),true);
 assert.ok(signals.guard(b));assert.equal(signals.contactLate(b,e),true);
 b.g.vx=-7;
 assert.equal(signals.contactLate(b,e),false);
 b.g.vx=0;e.attack=.02;b.p.x-=2;
 assert.equal(signals.contactLate(b,e),false);
});
test('guardable fronts and unguardable charges both change colour on arrival, never for a safe bystander',()=>{
 const b=swarmFixture([]);
 const line={x:b.p.x-4,y:b.p.y,dx:1,dy:0,length:8,bend:0};
 for(const [rule,speed] of [[signals.surge,5.6],[signals.charge,8.4],[signals.chiefCharge,9.6]]){
   assert.equal(signals.laneLate(b,line,rule,0,0,speed),false);
   assert.equal(signals.laneLate(b,line,rule,0,.47,speed),true);
   assert.equal(signals.laneLate(b,line,rule,0,.85,speed),false);
   assert.equal(signals.laneLate(b,{...line,y:line.y+2},rule,0,.47,speed),false);
 }
 const tide={id:'tide',x:b.p.x,y:b.p.y};
 const margin=(x,y)=>signals.clearance(tide,x,y);
 assert.equal(signals.late(b,.01,margin),false);
 b.p.x+=6;
 assert.equal(signals.late(b,.8,margin),false);
 assert.equal(signals.late(b,.05,margin),true);
});
test('projected monster warnings use yellow then red without changing guard dashes',()=>{
 const b=swarmFixture([]),pt=(x,y)=>[x*24,y*24];
 const ctx={canvas:{width:1280,height:720},measureText:()=>({width:100})};
 for(const method of ['save','restore','beginPath','moveTo','lineTo','closePath','fill','stroke','translate','scale','fillText','fillRect','rect','ellipse','clip'])ctx[method]=()=>{};
 const line={x:b.p.x-.35,y:b.p.y,dx:1,dy:0,length:6,bend:0};
 const route=(l,u,v)=>pt(l.x+u*l.length,l.y+v);
 for(const type of ['quartz','steam','brine','slam','mark']){
   for(const locked of [false,true]){
     const time=locked?.02:.9;
     const e={...line,type,hp:1,attack:time,line,mark:{x:line.x+6,y:line.y}};
     if(type==='slam')e.slam=locked?.02:signals.slam.windup;
     if(type==='mark')e.floor={...line,id:'mark',due:b.time+time,start:b.time+time-signals.patterns.mark.windup};
     b.enemies=[e];
     const colors=[],dashes=[];
     ctx.setLineDash=a=>{if(a.length)dashes.push(a)};
     signals.draw(ctx,b,pt,route,1,(_,c)=>colors.push(c),()=>{});
     assert.ok(colors.includes(locked?signals.red:signals.yellow),type);
     assert.equal(dashes.length>0,type==='brine');
   }
 }
});
test('the slam circle is stationary and a sprint can clear it during the warning',()=>{
 const b=swarmFixture([[2,0,'brine',false,19]]);
 b.p.x=26;b.p.y=12;
 const e=b.enemies[0];
 Object.assign(e,{chief:{hp:38,final:true},x:28,y:12,splitAt:-1,pattern:0});
 advance(b,.12);
 assert.ok(e.slam>1);
 assert.equal(signals.kind(e),signals.slam);
 advance(b,.45);
 assert.ok(e.slam>0);assert.equal(signals.late(b,e.slam,(x,y)=>Math.hypot(x-e.x,y-e.y)-signals.slam.radius),false);
 advance(b,signals.slam.windup-.5,{...idle,side:1,run:true});
 assert.ok(b.p.x<28-signals.slam.radius);
 assert.equal(b.swarm.slamHit.x,28);
 assert.equal(b.kit.shield,100);
});
test('a final rush injures only through shield overflow and ordinary surges still only dent the suit',()=>{
 const b=swarmFixture([[-1.2,0,'brine',false,38]]);
 const e=b.enemies[0];
 Object.assign(e,{chief:{final:true,hp:38},rush:true,dash:.4,dx:9.6,dy:0});
 b.kit.shield=12;
 game.tick(b,idle,1/60);
 assert.deepEqual([b.kit.shield,b.kit.durability,b.kit.health],[0,82,82]);
 b.enemies=[];
 for(const crown of [false,true]){
  advance(b,.8);
  b.surges.push({x:b.p.x-.1,y:b.p.y,dx:1,dy:0,bend:0,length:6,u:0,hit:false,crown});
  advance(b,.05);
  assert.equal(b.kit.health,crown?55:82);
 }
});
test('escape guide routes across a charge and clears the slam radius, skipping blocked terrain',()=>{
 const p={x:21,y:12},b={p};
 const e={x:17,y:12,attack:.8,rush:true,line:{x:17,y:12,length:6,dx:1,dy:0}};
 const escape=()=>signals.escape(b,e,(x,y)=>y<=12);
 const lane=escape();
 assert.ok(lane.y<12-signals.chiefCharge.radius);
 p.y=10;
 assert.equal(escape(),null);
 p.y=12;e.slam=1;e.x=21;
 const disk=escape();
 assert.ok(disk.d>signals.slam.radius&&disk.y<=12);
 assert.equal(signals.escape(b,e,()=>false),null);
 // Another charge crossing the previous way out must invalidate that hint.
 const cross={x:disk.x-2,y:disk.y,dx:1,dy:0,length:4,bend:0};
 b.enemies=[e,{type:'quartz',line:cross,attack:.7}];
 const alternate=escape();
 assert.ok(alternate&&Math.hypot(alternate.x-disk.x,alternate.y-disk.y)>signals.charge.radius);
 e.slam=0;e.rush=false;
 assert.equal(escape(),null);
});
test('only the enhanced pulse jumps sideways, limited to two neighbours per shot',()=>{
 for(const heavy of [false,true]){
  const b=swarmFixture([[4,0,'brine'],[4,2,'brine'],[4,-2,'quartz'],[4,3.2,'quartz']]);
  if(heavy){b.swarm.reserve=['heavy'];events.cycle(b,false)}
  game.tick(b,{...idle,fire:true},1/60);advance(b,.29);
  assert.equal(b.swarm.arcs.length,heavy?2:0);assert.equal(b.swarm.total,heavy?3:1);
  assert.equal(b.kit.ammo,heavy?58:59);
 }
});
test('the coil creates a travelling rear shockwave and does not double-hit a direct target',()=>{
 for(const coil of [true,false]){
  const b=swarmFixture([[2.3,0,'brine',false,8],[-4.3,0,'brine',false,1]]);
  b.kit.coil=coil;game.tick(b,{...idle,melee:true},1/60);
  advance(b,.80);assert.equal(b.enemies.length,2);
  advance(b,.29);assert.equal(b.enemies.length,coil?1:2);assert.equal(b.enemies[0].hp,coil?5:7);
 }
});

test('a coil can swing while its radial discharge is still recharging',()=>{
 const b=swarmFixture([[6,0,'brine',false,8]]);
 b.kit.coil=true;
 let rings=0;b.onGear=id=>{if(id==='resonate')rings++};
 const swing=()=>{game.tick(b,{...idle,melee:true},1/60);assert.ok(b.swarm.sweep);advance(b,1.8)};
 swing();assert.equal(rings,1);
 swing();assert.equal(rings,1);
 swing();assert.equal(rings,2);
});
test('the echo case launches a delayed second fan that keeps its heading through a swap',()=>{
 const b=swarmFixture([]);b.kit.ranged='scatter';b.swarm.initial='scatter';b.swarm.reserve=['echo'];
 events.cycle(b,false);assert.equal(hud.read(b.kit,b).name,'잔향 산탄');
 game.tick(b,{...idle,fire:true},1/60);
 const rays=b.swarm.bolts,after=rays.filter(r=>r.after);
 assert.equal(rays.length,8);assert.equal(after.length,3);assert.equal(b.kit.ammo,58);
 assert.ok(after.every(r=>r.head===0&&r.delay>0));
 events.cycle(b,false);assert.equal(events.primary(b.kit),'scatter');
 advance(b,.29,{...idle,forward:1});
 assert.ok(after.every(r=>r.head>0&&Math.abs(r.yaw)<=.115));
 assert.equal(b.kit.ammo,58);
});

test('boss armour limits direct loadout damage until the core opens, without changing ordinary targets',()=>{
 for(const heavy of [false,true])for(const open of [false,true]){
  const b=swarmFixture([[4,0,'brine',false,13]]);
  const e=b.enemies[0];e.chief={hp:13};e.recover=open?1:0;
  if(heavy){b.swarm.reserve=['heavy'];events.cycle(b,false)}
  game.tick(b,{...idle,fire:true},1/60);advance(b,.3);
  assert.equal(e.hp,open?(heavy?11:10):12);
 }
 const b=swarmFixture([[4,0,'brine',false,3]]);
 b.swarm.reserve=['heavy'];events.cycle(b,false);
 game.tick(b,{...idle,fire:true},1/60);advance(b,.3);
 assert.equal(b.swarm.total,1);
});
test('the audio cue follows the same windup as the lane and separates shield hits from suit wear',()=>{
 for(const type of ['brine','quartz']){
  const b=swarmFixture([[-4,0,type,false,3]]),heard=[];
  b.onCue=(kind,side)=>heard.push([kind,side]);
  b.enemies[0].wait=0;b.kit.shield=type==='quartz'?0:100;
  advance(b,.1);
  assert.equal(heard.length,1);
  assert.equal(heard[0][0],type==='quartz'?'rush':'wave');assert.ok(heard[0][1]>0);
  advance(b,2.2);
  assert.equal(heard[1][0],type==='quartz'?'suitHit':'shieldHit');
 }
});

test('arsenal starts with both new slots and R keeps melee equipped through consecutive attacks',()=>{
 const b=swarmFixture([[2,0,'brine',false,9]]);
 events.prepare(b,true,[],true);
 assert.equal(events.primary(b.kit),'prism');assert.equal(events.secondary(b.kit),'moon');
 events.toggle(b);
 const ammo=b.kit.ammo;
 advance(b,.34,{...idle,fire:true});assert.equal(b.enemies[0].hp,8);
 advance(b,.35);assert.equal(b.enemies[0].hp,7);
 advance(b,.95,{...idle,fire:true});
 assert.equal(b.enemies[0].hp,5);assert.equal(b.kit.tool,0);assert.equal(b.kit.ammo,ammo);
 assert.equal(hud.read(b.kit,b).id,'moon');
 events.cycle(b,true);assert.equal(hud.read(b.kit,b).id,'gravity');
 events.toggle(b);events.cycle(b,false);
 assert.equal(hud.read(b.kit,b).id,'nova');assert.equal(b.kit.tool,1);
});
test('hammer waits for the downswing then strikes an area in front, never spending a cell',()=>{
 const b=swarmFixture([[2,1.9,'brine',false,4],[2,-1.9,'brine',false,4],[-3,0,'brine',false,4]]);
 b.swarm.reserve=['gravity'];events.cycle(b,true);
 const ammo=b.kit.ammo;
 game.tick(b,{...idle,melee:true},1/60);advance(b,.54);
 assert.ok(b.enemies.every(e=>e.hp===4));
 advance(b,.2);assert.equal(b.swarm.fields.length,1);
 assert.equal(b.enemies[0].hp,1);assert.equal(b.enemies[1].hp,1);assert.equal(b.enemies[2].hp,4);
 advance(b,.5);assert.equal(b.kit.tool,1);assert.equal(b.kit.ammo,ammo);
});
test('nova detonates once at contact and does not also chain from the impact',()=>{
 const b=swarmFixture([[5,0,'brine',false,5],[5,2,'brine',false,5],[5,-3.6,'brine',false,5]]);
 b.kit.ranged='nova';b.kit.ammo=4;
 game.tick(b,{...idle,fire:true},1/60);
 assert.equal(b.kit.ammo,1);assert.equal(b.enemies[0].hp,5);
 advance(b,.37);
 assert.equal(b.swarm.arcs.length,0);assert.equal(b.swarm.fields.length,1);
 assert.equal(b.enemies[0].hp,3);assert.equal(b.enemies[1].hp,3);assert.equal(b.enemies[2].hp,5);
});
test('prism fires a single paid fan and its cold ground expires after slowing incoming movement',()=>{
 const b=swarmFixture([[6,0,'brine',true,6]]);
 b.kit.ranged='prism';b.kit.ammo=5;
 game.tick(b,{...idle,fire:true},1/60);
 assert.equal(b.swarm.bolts.length,3);assert.equal(b.kit.ammo,3);
 advance(b,.28);const e=b.enemies[0],x=e.x;
 assert.ok(e.frostUntil>b.time);
 advance(b,.5);assert.ok(x-e.x<.68&&x-e.x>.22);
 advance(b,2);assert.equal(b.swarm.fields.length,0);assert.ok(e.frostUntil<b.time);
});
test('the two search caches survive chiefs and remain available after the last wave',()=>{
 const b=swarmFixture([]);events.prepare(b);
 const initial=JSON.stringify(b.swarm.cases);
 for(const type of ['brine','quartz'])events.fallen(b,{type,chief:{name:'test'},x:23,y:11});
 assert.equal(JSON.stringify(b.swarm.cases),initial);
 assert.equal(b.swarm.reserve.length,0);
 b.mode='won';const c=b.swarm.cases[1];
 Object.assign(b.p,{x:c.x,y:c.y});advance(b,.1);events.take(b);
 assert.equal(events.secondary(b.kit),c.item);
});
test('a basic baton cannot sweep through the intake or double damage on the open crown',()=>{
 for(const behind of [false,true]){
  const b=swarmFixture([[2,0,'brine',false,16]]),e=b.enemies[0];
  Object.assign(b.p,{x:26,y:15.25});b.g.facing=Math.PI/2;
  Object.assign(e,{x:26,y:behind?17.45:16,chief:{final:true,hp:38},recover:2,slamUsed:true});
  game.tick(b,{...idle,melee:true},1/60);
  advance(b,.72);
  assert.equal(e.hp,behind?16:15);
 }
});
test('a nova impact cannot blast through the intake and a hammer cannot land on the far side',()=>{
 for(const id of ['nova','gravity']){
  const b=swarmFixture([]);Object.assign(b.p,{x:26,y:15.25});b.g.facing=Math.PI/2;
  for(const y of [16,17.45]){
   game.spawn(b,'brine',0);Object.assign(b.enemies.at(-1),{x:26,y,age:1,recover:3,hp:6});
  }
  const rear=b.enemies[1];b.swarm.reserve=[id];events.cycle(b,id==='gravity');
  game.tick(b,{...idle,fire:id==='nova',melee:id==='gravity'},1/60);
  advance(b,.75);
  assert.equal(rear.hp,6);assert.equal(b.swarm.fields.length,0);
  if(id==='nova')assert.ok(b.enemies[0].hp<6);
 }
});

test('new equipment renders deterministic trails without changing the simulation or leaving a canvas transform',()=>{
 const b=swarmFixture([]);
 const marks=[];
 const finite=(...v)=>{assert.ok(v.every(Number.isFinite));marks.push(...v)};
 let stack=0;
 const ctx={save(){stack++},restore(){assert.ok(stack>0);stack--},beginPath(){},closePath(){},fill(){},stroke(){},
  lineTo:finite,moveTo:finite,arc:finite,ellipse:finite,translate:finite,rotate:finite,scale:finite};
 const project=([x,y,z])=>[x*32,y*18-z*24],pt=(...p)=>project(p);
 const path=(points,tint,w)=>{for(const p of points)finite(...p);finite(w);marks.push(tint)};
 const bloom=(x,y,w,h,rgb,a)=>{finite(x,y,w,h,a);marks.push(rgb)};
 const draw=()=>{
   marks.length=0;
   fx.draw(ctx,b,pt,1,path,bloom);
   fx.swing(ctx,b,pt,1,path,bloom,project);
   assert.equal(stack,0);
   return marks.slice();
 };
 for(const style of ['nova','gravity','prism']){
   b.swarm.fields=[{x:24,y:12,style,time:b.time-.12,life:.48,r:2.4}];
   const before=JSON.stringify(b.swarm.fields),frame=draw();
   assert.ok(frame.length>25);
   assert.deepEqual(draw(),frame);
   assert.equal(JSON.stringify(b.swarm.fields),before);
 }
 b.swarm.fields=[];
 for(const id of ['moon','gravity','coil','baton']){
   const trial=swarmFixture([]);
   trial.swarm.reserve=[id];if(id!=='baton')events.cycle(trial,true);
   game.tick(trial,{...idle,melee:true},1/60);
   advance(trial,.36);
   fx.swing(ctx,trial,pt,1,path,bloom,project);
   assert.equal(stack,0);
 }
 for(const style of ['prism','nova']){
   fx.head(ctx,{style},[28,75],[21,64],1,3,bloom);
   assert.equal(stack,0);
 }
});
test('effects retain their original style after changing equipment during flight',()=>{
 const b=swarmFixture([[5,0,'brine',false,8]]);
 events.prepare(b,true,[],true);
 game.tick(b,{...idle,fire:true},1/60);
 events.cycle(b,false);
 assert.equal(events.primary(b.kit),'nova');assert.equal(b.swarm.launch.style,'prism');
 advance(b,.24);
 assert.ok(b.flashes.some(f=>f.struck&&f.style==='prism'));
 assert.ok(b.swarm.fields.some(z=>z.style==='prism'));
});

function practiceFixture(group=2,distance=2.6,index=0){
 const b=swarmFixture([]);
 practice.start(b);
 Object.assign(b.practice,{group,distance});
 practice.select(b,index);
 return b;
}
test('the range runs all ten actual bank attacks once with no supply, wave or hostile side effects',()=>{
 const b=practiceFixture(),t=b.practice;
 const used=new Set(),before=b.kit.ammo;
 assert.deepEqual([...practice.slots].sort(),Object.keys(events.names).sort());
 assert.equal(practice.slots.filter(events.isMelee).length,4);
 practice.demo(b);
 for(let i=0;i<20*60;i++){
   game.tick(b,idle,1/60);
   used.add(b.swarm.meleeMain?events.secondary(b.kit):events.primary(b.kit));
 }
 assert.equal(used.size,10);assert.equal(t.auto,false);
 assert.equal(t.board.filter(v=>v?.damage>0).length,10);
 assert.equal(b.enemies.length,7);assert.equal(b.swarm.cases.length,0);
 assert.equal(b.kit.ammo,before);assert.equal(b.kit.shield,100);assert.equal(b.swarm.total,0);
 assert.equal(b.drops.length,0);assert.equal(b.swarm.wave,0);
});
test('the range distinguishes a double strike from two separate targets, and keeps layouts independent',()=>{
 const b=practiceFixture(0,2.6,2),t=b.practice;
 game.tick(b,{...idle,fire:true},1/60);advance(b,1);
 assert.equal(t.board[2].hits,2);assert.equal(t.board[2].targets.size,1);
 t.distance=5.2;practice.select(b,2);assert.equal(t.board[2],undefined);
 game.tick(b,{...idle,fire:true},1/60);advance(b,1);
 assert.equal(t.board[2].hits,0);
 t.distance=2.6;practice.select(b,2);assert.equal(t.board[2].damage,2);
 t.group=1;practice.select(b,4);
 game.tick(b,{...idle,fire:true},1/60);advance(b,1);
 assert.equal(t.board[4].targets.size,5);assert.equal(t.board[4].damage,5);
});
test('a trial interrupted during the echo cannot leave a partial result or attack the next set',()=>{
 const b=practiceFixture(0,2.6,7),t=b.practice;
 game.tick(b,{...idle,fire:true},1/60);advance(b,.19);
 assert.ok(t.inFlight[0].hits>0);assert.equal(t.board[7],undefined);
 practice.select(b,3);advance(b,2);
 assert.equal(b.swarm.bolts.length,0);assert.equal(t.board[7],undefined);
 assert.equal(b.enemies[0].readout,undefined);
});
test('moving targets register prism slow, restore on reselection and keep repeated volleys separate',()=>{
 const b=practiceFixture(3,2.6,8);
 game.tick(b,{...idle,fire:true},1/60);advance(b,.45);
 assert.ok(b.enemies[0].phase<.4);
 practice.select(b,4);assert.equal(b.swarm.fields.length,0);assert.equal(b.enemies[0].phase,0);
 b.practice.group=1;practice.select(b,4);
 advance(b,2,{...idle,fire:true});assert.equal(b.practice.board[4].damage,5);
});
