const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {runInNewContext}=require('node:vm');
const files=['navigation','ship-modules','flight-craft','debris','hybrid','route-survey'];
const {H,B,Nav,R}=runInNewContext(files.map(name=>readFileSync(join(__dirname,'..',name+'.js'),'utf8')).join('\n')+
  '\n;({H:HybridFlight,B:DebrisField,Nav:OrbitNav,R:RouteSurvey})');
const dt=1/60,drive={limit:200,accel:160},neutral={side:0,lift:0,forward:0},silent=()=>{};
const ship=()=>({x:2800,y:0,z:0,vx:0,vy:0,vz:0,a:0,pitch:0,bank:0,hull:100});
function fly(p){
  for(const k of ['x','y','z'])p[k]+=dt*p['v'+k];
}
function intercept(p){
  const b=new B();b.rocks=[];b.sortie=H.start();
  H.update(b.sortie,p,false,dt,silent);assert.equal(b.sortie.encounter,'pending');
  H.update(b.sortie,p,true,dt,silent);assert.equal(b.sortie.mode,'combat');
  return b;
}
test('the departure lane contains persistent one-hit shards, not camera particles',()=>{
  const b=new B();b.sortie=H.start();H.channel(b);
  const pieces=b.rocks.filter(o=>o.r<12);
  assert.ok(pieces.some(o=>o.x<1000)&&pieces.some(o=>o.x>2500));
  assert.ok(pieces.every(o=>o.hp===1&&o.z===0));
  H.channel(b);
  assert.deepEqual(b.rocks.filter(o=>o.r<12),pieces);
});
test('overhead hits use the visible plane, including missile splash and collection',()=>{
  const b=new B(),p=ship();b.rocks=[];b.sortie=H.start();
  const rock=b.addRock(p.x+175,0,9,1,150);
  assert.equal(b.trace(p,300).target,null);
  assert.equal(B.inBlast(rock,{...p,x:rock.x}),false);
  b.sortie.overhead=true;
  assert.equal(b.trace(p,300).target,rock);
  assert.equal(B.inBlast(rock,{...p,x:rock.x},true),true);
  b.fire(p,silent);
  for(let i=0;i<25;i++)b.update(dt,p,false,silent);
  assert.equal(b.rocks.length,0);
  assert.equal(b.fragments.length,1);
  p.x=b.fragments[0].x;
  b.update(dt,p,false,silent);
  assert.equal(b.fragments.length,0);
  assert.equal(Object.values(b.cargo).reduce((s,n)=>s+n,0),1);
});
test('clipping a loose shard hurts once without stopping the ship or awarding salvage',()=>{
  const b=new B(),p=ship();b.rocks=[];b.sortie=H.start();p.vx=360;
  const shard=b.addRock(p.x+29,0,10,0,130);
  b.update(dt,p,false,silent);
  assert.equal(p.hull,100);assert.ok(b.rocks.includes(shard));
  b.sortie.overhead=true;
  b.update(dt,p,false,silent);
  assert.ok(p.vx>300&&p.vx<360&&p.hull<100);
  assert.equal(p.z,0);
  assert.equal(b.rocks.length,0);assert.equal(b.fragments.length,0);
  const remaining=p.hull;
  b.update(dt,p,false,silent);assert.equal(p.hull,remaining);
});
test('assisted turns take time, coast briefly on release and brake without reversing',()=>{
  for(const hz of [30,60,120]){
    const p=ship();
    for(let k=0;k<hz/2;k++)Nav.vectorDrive(p,drive,0,1,0,1/hz);
    assert.ok(p.vy>200&&Math.abs(p.a-Math.PI/2)<.03);
    Nav.vectorDrive(p,drive,0,-1,0,1/hz);
    assert.ok(p.vy>0&&p.a>1);
    for(let k=0;k<hz/3;k++)Nav.vectorDrive(p,drive,0,0,0,1/hz);
    assert.equal(Math.hypot(p.vx,p.vy),0);
  }
});
test('only dodging an incoming hit at close range enables a temporary answer',()=>{
  function pass(y,vy,cover=false){
    const p=ship(),b=intercept(p),s=b.sortie;
    b.craft='A';s.enemies=[s.enemies[0]];
    s.bolts=[{x:p.x+110,y,z:0,vx:-375,vy:0,vz:0,life:1,source:s.enemies[0].id}];
    if(cover)b.addRock(p.x+30,0,12,3).z=0;
    for(let n=0;n<25;n++){
      if(n===8)p.vy=vy;
      fly(p);H.update(s,p,true,dt,silent,b);
    }
    return {p,s,b};
  }
  const {p,s,b}=pass(0,200);
  assert.equal(p.hull,100);
  assert.equal(s.reply.id,s.enemies[0].id);
  assert.ok(s.reply.left>0&&s.reply.left<=.8);
  s.enemies[0].fire=5;
  for(let i=0;i<50;i++){fly(p);H.update(s,p,true,dt,silent,b)}
  assert.ok(!s.reply);
  assert.ok(!pass(30,0).s.reply);
  assert.ok(!pass(0,200,true).s.reply);
  assert.ok(!pass(0,0).s.reply);
  assert.ok(pass(0,0).p.hull<100);
});
test('the overhead combat camera trails a dash and recenters without overshooting',()=>{
  for(const hz of [30,60,120]){
    let offset=0;
    for(let i=0;i<hz/2;i++)offset=H.followCamera(offset,890,1/hz);
    assert.ok(offset< -125&&offset> -140);
    for(let i=0;i<hz;i++)offset=H.followCamera(offset,0,1/hz);
    assert.ok(offset<0&&offset>-.3);
  }
});
test('combat helm answers a reversal promptly and leaves linear drift intact on release',()=>{
  for(const hz of [30,60,120]){
    const p=ship(),step=1/hz;
    let rate=0;
    for(let i=0;i<hz/6;i++){
      rate=Nav.combatTurn(rate,1,false,false,step);
      Nav.thrust(p,drive,0,1,false,step,true);
    }
    assert.ok(rate>3.3&&p.vy>85);
    const drift=p.vy;
    for(let i=0;i<hz/20;i++)rate=Nav.combatTurn(rate,-1,false,false,step);
    assert.ok(rate<0);
    for(let i=0;i<hz;i++){
      rate=Nav.combatTurn(rate,0,false,false,step);
      Nav.thrust(p,drive,0,0,false,step,true);
    }
    assert.ok(Math.abs(rate)<1e-6);
    assert.equal(p.vy,drift);
  }
});
test('only boosted A in combat gets the faster dash and preserves speed after cutoff',()=>{
  for(const [combat,swift,limit] of [[true,true,4.45],[false,true,3.6],[true,false,3.6]]){
    const p=ship();
    for(let i=0;i<60;i++)Nav.thrust(p,drive,1,0,true,dt,combat,swift);
    assert.equal(p.vx,drive.limit*limit);
    Nav.thrust(p,drive,0,0,false,dt,combat,swift);
    assert.equal(p.vx,drive.limit*limit);
  }
});
test('destruction releases the target once, carries momentum and delays solid wreckage until ignition',()=>{
  for(const role of [0,1,2,3])for(const hz of [30,60,120]){
    const p=ship(),b=intercept(p),s=b.sortie,e=s.enemies[0],heavy=role===3;
    s.enemies=[e];
    Object.assign(e,{role,r:heavy?60:26,x:3110,y:20,z:0,vx:54,vy:30,vz:6});
    const cues=[];
    b.damageRock(e,e.hp,1,0,(id,variant)=>cues.push([id,variant]));
    assert.deepEqual(cues.filter(([id])=>id==='rupture'),[['rupture',['interceptor','salvo','field','frigate'][role]]]);
    assert.equal(s.enemies.length,0);
    assert.equal(s.kills,1);assert.equal(b.fragments.length,2);
    const fx=s.flashes[0];
    assert.equal(fx.hull,role);assert.ok(fx.ignite>0&&fx.ignite<fx.duration);
    assert.ok(s.wrecks.every(w=>w.lag>0&&w.r<e.r*.25));
    H.update(s,p,true,1/hz,silent,b);
    assert.ok(Math.abs(fx.x-3110-54/hz)<1e-8);
    assert.ok(s.wrecks.every(w=>w.lag>0));
    for(let i=1;i<hz;i++)H.update(s,p,true,1/hz,silent,b);
    assert.equal(s.flashes.length,heavy?1:0);
    for(let i=0;i<hz;i++)H.update(s,p,true,1/hz,silent,b);
    assert.equal(s.wrecks.length,0);assert.equal(s.flashes.length,0);assert.equal(s.kills,1);
  }
});
test('opposite strikes move the first rupture to the struck wing and preserve the impact heading',()=>{
  for(const side of [-1,1]){
    const p=ship(),b=intercept(p),s=b.sortie,e=s.enemies[0];
    Object.assign(e,{role:1,angle:0,roll:0});
    b.damageRock(e,e.hp,0,-side,silent,{x:e.x,y:e.y+10*side,z:e.z});
    assert.equal(s.flashes[0].side,side);
    assert.equal(s.flashes[0].axis,-side*Math.PI/2);
  }
});
test('an interceptor recoils on contact, cannot be stun locked, and resumes pursuit',()=>{
  const p=ship(),b=intercept(p),s=b.sortie,e=s.enemies[0];
  s.enemies=[e];
  Object.assign(e,{x:p.x+230,y:0,z:0,angle:Math.PI/2,roll:0,vx:0,vy:0,rest:1});
  const cues=[];
  b.damageRock(e,1,1,0,k=>cues.push(k));
  assert.ok(cues.includes('pierce')&&e.roll>.7&&e.vx>100);
  const old=e.vx;
  H.update(s,p,true,dt,silent,b);
  assert.equal(e.vx,old);
  const left=e.stagger;
  b.damageRock(e,1,1,0,silent);
  assert.equal(e.stagger,left);
  for(let i=0;i<25;i++)H.update(s,p,true,dt,silent,b);
  assert.equal(e.stagger,0);assert.equal(s.flashes.length,0);
  assert.ok(e.vx<old);
});
test('guided flight brakes in both survey volumes and rejoins after a high-speed overshoot',()=>{
  for(const x of [0,2850]){
    const p={...ship(),x,vx:310,vy:-115,z:-33};
    for(const site of R.sites){
      for(let n=0;n<1500;n++){
        const before=p.vx;
        H.guide(p,site,true,drive,n<40?{...neutral,side:1}:neutral,dt);
        assert.ok(Math.abs(p.vx-before)<=drive.accel*dt+1e-6);
        fly(p);
      }
      assert.ok(R.measure(site,p,[]));
      assert.ok(Math.hypot(p.vx,p.vy,p.vz)<.1);
    }
  }
});
test('manual signal detour retains velocity, withdrawing cancels pending attacks and cannot spawn another group',()=>{
  const p={...ship(),vx:120,vy:25},b=intercept(p);
  H.switchMode(b.sortie,'signal');
  Nav.thrust(p,drive,0,0,false,dt);fly(p);
  assert.equal(p.vx,120);assert.equal(p.vy,25);
  H.switchMode(b.sortie,'route');
  for(let i=0;i<400;i++)H.update(b.sortie,p,true,dt,silent);
  assert.equal(b.sortie.enemies.length,0);assert.equal(p.hull,100);
  assert.equal(b.sortie.encounter,'avoided');
});
test('a bright attack warning precedes hull damage and the lock stays at the original point',()=>{
  const p=ship(),b=intercept(p);
  b.sortie.enemies.length=1; // Isolate the leader from the rear fan attack.
  for(let n=0;n<40;n++)H.update(b.sortie,p,true,dt,silent);
  const lock=b.sortie.enemies[0].lock;
  assert.ok(lock);assert.equal(p.hull,100);
  const copy=JSON.parse(JSON.stringify(b.sortie));
  for(let n=0;n<122;n++){
    H.update(b.sortie,p,true,dt,silent);
    H.update(copy,{...p,y:150},true,dt,silent);
  }
  assert.equal(p.hull,93);assert.equal(copy.hit,0);assert.equal(lock.y,0);
});
test('a nearer rock blocks the interceptor and no drone is counted as survey debris',()=>{
  const p=ship(),b=intercept(p),e=b.sortie.enemies[0];
  const rock=b.addRock(p.x+132,0,32,0);
  assert.equal(b.aim(p).target,rock);
  assert.equal(b.rocks.length,1);
  b.rocks=[];assert.equal(b.aim(p).target,e);
});
test('the channel exists before combat, keeps its layout and leaves the pilot in charge after a clear',()=>{
  const b=new B(),p=ship();b.sortie=H.start();
  const s=b.sortie,initial=b.rocks.length;
  H.channel(b);const count=b.rocks.length;
  assert.ok(count>initial+10);
  assert.ok(b.rocks.some(o=>o.x>2760&&o.x<3350&&o.hp>=7));
  H.channel(b);assert.equal(b.rocks.length,count);
  H.update(s,p,true,dt,silent,b);
  assert.deepEqual(Array.from(s.enemies,e=>e.hp),[8,7,8]);
  assert.ok(s.enemies.some(e=>e.x<p.x)&&s.enemies.some(e=>e.x>p.x));
  for(const e of s.enemies)assert.ok(b.rocks.every(o=>H.distance(e,o)>o.r+e.r));
  for(const e of [...s.enemies])H.destroy(b,e,silent);
  assert.equal(s.encounter,'clear');assert.equal(s.mode,'free');
  H.switchMode(s,'route');H.update(s,p,true,dt,silent,b);
  assert.equal(s.mode,'route');assert.equal(s.enemies.length,0);
});
test('the rear interceptor retains its approach when that sector is obstructed',()=>{
  for(const yaw of [0,Math.PI/2,Math.PI,-.57]){
    const b=new B(),p=ship();b.sortie=H.start();p.a=yaw;
    b.rocks=[{x:p.x-260*Math.cos(yaw),y:p.y-260*Math.sin(yaw),z:0,r:375}];
    H.update(b.sortie,p,true,dt,silent,b);
    const e=b.sortie.enemies[1];
    assert.ok((e.x-p.x)*Math.cos(yaw)+(e.y-p.y)*Math.sin(yaw)<0);
    assert.ok(H.distance(e,b.rocks[0])>375+e.r);
  }
});
test('an incoming round triggers a bank then a committed dodge with a recovery window',()=>{
  const p=ship(),b=intercept(p),s=b.sortie;s.enemies.length=1;
  const e=s.enemies[0];e.age=.5;e.timer=3;
  b.pellets.push({x:e.x-160,y:e.y,z:e.z,vx:620,vy:0,vz:0,life:1});
  H.update(s,p,true,dt,silent,b);
  assert.equal(e.dodge,.5);assert.equal(e.trail.length,0);
  const side=e.flank;
  for(let i=0;i<18;i++)H.update(s,p,true,dt,silent,b);
  assert.ok(e.trail.length&&Math.abs(e.vy)>130);
  for(let i=0;i<20;i++)H.update(s,p,true,dt,silent,b);
  assert.equal(e.dodge,0);assert.equal(e.flank,side);assert.ok(e.rest>0);
});
test('enemy shots stop on the first obstacle and cannot hit through it, including long frames',()=>{
  for(const behind of [false,true]){
    const p=ship(),b=intercept(p),s=b.sortie;
    s.enemies=[];b.addRock(p.x+(behind?-65:65),0,25,1);
    s.bolts.push({x:p.x+120,y:0,z:0,vx:-375,vy:0,vz:0,life:1});
    H.update(s,p,true,.55,silent,b);
    assert.equal(s.bolts.length,0);
    assert.equal(p.hull,behind?93:100);
    assert.equal(b.rocks[0].flash>0,!behind);
  }
});
test('cover interrupts a zone placement and clips the visible telegraph',()=>{
  const p=ship(),b=intercept(p),s=b.sortie;
  const e=s.enemies[2];s.enemies=[e];
  Object.assign(e,{x:p.x+270,y:0,z:0,lock:{x:p.x,y:0,z:0},timer:dt*2});
  b.addRock(p.x+140,0,37,0);
  H.update(s,p,true,dt,silent,b);
  assert.ok(e.blocks[0].x>p.x+140);
  H.update(s,p,true,dt,silent,b);
  assert.equal(e.lock,null);assert.equal(s.zones?.length||0,0);
});
test('interceptors fan out and maintain separate silhouettes when the ship brakes',()=>{
  const p=ship(),s=intercept(p).sortie;
  for(let n=0;n<720;n++){
    H.update(s,p,true,dt,silent);
    for(const e of s.enemies)for(const other of s.enemies)
      if(e!==other)assert.ok(H.distance(e,other)>e.r+other.r+24);
  }
});
test('sustained directional fire clears the group after a mid-fight restore, drops cargo and rejoins the course',()=>{
  const p=ship();let b=intercept(p);
  for(let n=0;n<1800&&b.sortie.mode==='combat';n++){
    const e=b.sortie.enemies[0],t=H.distance(e,p)/620;
    const yaw=Math.atan2(e.y+e.vy*t-p.y,e.x+e.vx*t-p.x)-p.a;
    p.a+=Math.min(.033,Math.max(-.033,Math.atan2(Math.sin(yaw),Math.cos(yaw))));
    H.update(b.sortie,p,true,dt,silent);b.update(dt,p,true,silent);
    if(n===43)b=Object.assign(new B(),JSON.parse(JSON.stringify(b)));
  }
  assert.equal(b.sortie.kills,3);assert.equal(b.sortie.mode,'route');
  assert.equal(b.sortie.encounter,'clear');assert.equal(b.fragments.length,6);
  assert.ok(p.hull>0);
});
function assault(){
  const b=new B(),p=ship();
  b.sortie=H.start();b.sortie.assault=true;
  H.channel(b,p);
  H.update(b.sortie,p,true,dt,silent,b);
  return {b,p,s:b.sortie};
}
test('assault keeps the three groups intact, then waits for the flagship',()=>{
  const {p,b,s}=assault(),seen=new Set();
  for(let wave=1;wave<=3;wave++){
    assert.equal(s.wave,wave);assert.equal(s.total,19);assert.equal(s.enemies.length,6);
    const heavy=s.enemies.filter(e=>e.role===3);
    assert.deepEqual(Array.from(heavy,e=>e.maxHp),wave===1?[]:[wave===2?34:42]);
    for(const e of s.enemies){
      assert.ok(!seen.has(e.id));seen.add(e.id);
      assert.ok(H.distance(p,e)>370);
      assert.ok(b.rocks.every(o=>H.distance(e,o)>o.r+e.r));
    }
    for(const e of [...s.enemies])H.destroy(b,e,silent);
    if(wave<3)assert.equal(s.encounter,'live');
    H.update(s,p,true,dt,silent,b);
  }
  assert.equal(seen.size,18);assert.equal(s.kills,18);assert.equal(s.encounter,'live');
  assert.ok(s.arrival>0);
  for(let i=0;i<110;i++)H.update(s,p,true,dt,silent,b);
  assert.equal(s.enemies.length,1);
  const e=s.enemies[0];
  assert.equal(e.role,4);assert.ok(e.r>120&&e.hp>42*3);
  assert.ok(b.rocks.every(o=>H.distance(e,o)>o.r+e.r));
  const events=[];
  b.damageRock(e,Math.ceil(e.hp/e.defense.factor),1,0,(...args)=>events.push(args));
  assert.ok(events.some(([k,v])=>k==='rupture'&&v==='flagship'));
  assert.equal(s.kills,19);assert.equal(s.encounter,'clear');
  assert.equal(s.mode,'free');
});
function finalWave(){
  const {s,b,p}=assault();
  b.rocks=[];s.enemies=[];s.wave=3;s.kills=s.spawned=18;s.arrival=.01;
  H.update(s,p,true,dt,silent,b);
  return {s,b,p,e:s.enemies[0]};
}
test('flagship sweeps once per cast, honours cover and does not hit through rocks',()=>{
  for(const wall of [false,true]){
    const {s,b,p,e}=finalWave();
    Object.assign(e,{x:p.x-400,y:0,z:0,angle:0,vx:0,vy:0,vz:0});
    if(wall)b.rocks=[{x:p.x-121,y:0,z:0,r:55}];
    e.cast={pattern:'sweep',age:1.12+.74-dt,heading:0,slope:0,sign:1,warn:1.12,step:0,rage:false};
    for(let j=0;j<6;j++)H.update(s,p,true,dt,silent,b);
    assert.equal(p.hull,wall?100:87);
  }
});
test('flagship saves its windup, alternates patterns and escalates at half hull',()=>{
  const {s,b,p,e}=finalWave();
  const seen=new Set();
  for(let i=0;i<600;i++){
    H.update(s,p,true,dt,silent,b);
    if(e.cast)seen.add(e.cast.pattern);
    if(i===100){assert.ok(e.cast);Object.assign(e,JSON.parse(JSON.stringify(e)))}
  }
  assert.deepEqual([...seen],['sweep','wings']);
  b.damageRock(e,78/e.defense.factor,1,0,silent);
  H.update(s,p,true,dt,silent,b);
  assert.equal(e.stage,2);
  H.switchMode(s,'route');
  H.update(s,p,true,dt,silent,b);assert.equal(e.cast,null);
});
test('leaving during arrival never spawns the flagship',()=>{
  const {s,p,b}=assault();
  s.enemies=[];s.wave=3;s.spawned=18;s.arrival=.01;
  H.switchMode(s,'route');
  H.update(s,p,true,dt,silent,b);
  assert.equal(s.enemies.length,0);
});
test('assault waits for space, caps the active group at ten and honours disengage after a save',()=>{
  const {s,p,b}=assault();
  s.waveAge=9;H.update(s,p,true,dt,silent,b);assert.equal(s.wave,1);
  for(const e of s.enemies.slice(0,2))H.destroy(b,e,silent);
  H.update(s,p,true,dt,silent,b);assert.equal(s.wave,2);assert.equal(s.enemies.length,10);
  const restored=JSON.parse(JSON.stringify(s));
  H.switchMode(restored,'route');restored.waveAge=20;restored.enemies=[];
  H.update(restored,p,true,dt,silent,b);assert.equal(restored.encounter,'avoided');assert.equal(restored.spawned,12);
});
test('a frigate commits a warned salvo, changes spreads at half hull and resists stunlock',()=>{
  for(const [hp,n] of [[34,5],[17,7]]){
    const {s,p,b}=assault();
    for(const e of s.enemies.slice(0,4))H.destroy(b,e,silent);
    H.update(s,p,true,dt,silent,b);assert.equal(s.wave,2);
    const e=s.enemies.find(e=>e.role===3);
    Object.assign(e,{x:p.x+333,y:p.y,z:p.z,angle:Math.PI,hp,timer:.01});
    b.rocks=[];
    H.update(s,p,true,dt,silent,b);
    assert.equal(e.blocks.length,n);
    H.impact(s,e,1,1,0,e,0,{kind:'crush'});
    assert.ok(!e.knock&&e.lock);
    e.timer=0;
    H.update(s,p,true,dt,silent,b);
    assert.equal(s.bolts.filter(o=>o.heavy&&o.source===e.id).length,n);
  }
});
test('overlapping splash hits without vertical momentum never poison the position',()=>{
  const p=ship(),b=intercept(p),s=b.sortie,e=s.enemies[0];
  for(let j=0;j<2;j++)H.impact(s,e,1,1,0,e,0,{kind:'crush',source:'K'});
  for(let j=0;j<24;j++)H.update(s,p,true,dt,silent,b);
  assert.ok(Number.isFinite(e.x+e.y+e.z+e.vz));
});

// Disable the primary cast here to isolate the independent area warnings.
function counterDuel(design,stage=1){
  const {s,b,p,e}=finalWave();
  s.overhead=true;b.craft='C';
  Object.assign(e,{design,stage,angle:Math.PI,x:p.x-178,y:0,z:0,vx:0,vy:0,vz:0,timer:60});
  const step=()=>H.update(s,p,true,dt,silent,b);
  const until=condition=>{
    for(let i=0;i<180&&!condition();i++)step();
    assert.ok(condition());
  };
  return {s,b,p,e,step,until};
}
test('Eclipse locks a predicted bearing once and only closes the opposite flank in stage two',()=>{
  for(const stage of [1,2]){
    const {p,e,until,step}=counterDuel('A',stage);
    p.vy=160;
    until(()=>e.counter);
    const a=e.counter;
    assert.equal(a.kind,'pincer');assert.ok(a.heading>.45&&a.duration>=1);
    const heading=a.heading;
    p.vy=0;p.x=a.x-230*Math.cos(heading);p.y=a.y-230*Math.sin(heading);
    until(()=>a.fired);
    assert.equal(a.heading,heading);
    const hp=p.hull;
    assert.equal(hp<100,stage===2);
    for(let i=0;i<10;i++)step();
    assert.equal(p.hull,hp);
  }
});
test('Citadel locks the warning center, then leaves the center clear during the second blast',()=>{
  for(const returnInside of [true,false]){
    const {p,e,until,s}=counterDuel('B',2);
    until(()=>e.counter);
    const a=e.counter;
    assert.equal(a.kind,'purge');
    p.x=a.x+a.outer+12;
    until(()=>e.counter?.kind==='rim');
    assert.equal(p.hull,100);assert.equal(e.counter.x,a.x);
    if(returnInside)p.x=a.x+100;
    until(()=>e.counter.fired);
    assert.equal(p.hull===100,returnInside);
    assert.equal(s.enemies.length,1);
  }
});
test('switching out of overhead combat clears the announced counter',()=>{
  const {e,s,p,step,until}=counterDuel('B');
  until(()=>e.counter);
  H.switchMode(s,'route');step();
  assert.equal(e.counter,undefined);
  for(let i=0;i<120;i++)step();
  assert.equal(p.hull,100);
});
test('A dash cue waits through casts, cooldowns and misalignment without changing the ship',()=>{
  const {b,p,e}=counterDuel('C');
  b.craft='A';p.a=Math.PI;e.x=p.x-400;e.y=p.y;
  assert.equal(H.passSignal(b,p,0,0).go,false);
  p.a-=Math.asin((e.r+112)/400);
  const before={...p};
  assert.ok(H.passSignal(b,p,0,0).go);
  assert.deepEqual(p,before);
  assert.ok(!H.passSignal(b,p,.1,0).go);
  assert.equal(H.passSignal(b,p,0,.2),undefined);
  e.cast={pattern:'gravity'};
  assert.ok(H.passSignal(b,p,0,0).hold&&!H.passSignal(b,p,0,0).go);
  e.cast=null;p.a+=.32;
  assert.equal(H.passSignal(b,p,0,0).go,false);
  p.a=Math.PI;e.design='B';e.counter={kind:'purge',left:1};
  assert.equal(H.passSignal(b,p,0,0).go,false);
  b.craft='I';assert.equal(H.passSignal(b,p,0,0),undefined);
});
