const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {runInNewContext}=require('node:vm');
const source=['ship-modules','flight-craft','debris','hybrid'].map(f=>readFileSync(join(__dirname,'..',f+'.js'),'utf8')).join('\n');
const {C,B,H,M}=runInNewContext(source+'\n;({C:FlightCraft,B:DebrisField,H:HybridFlight,M:ShipModules})');
const dt=1/60,mute=()=>{};
test('all accepted silhouettes use independent, finite cached actuators',()=>{
  assert.equal(C.ids.join(''),'ABCDFGHIJKL');
  const spans=new Set();
  for(const id of C.ids){
    const hull=M.get(id);
    const vertices=hull.flatMap(f=>f.p);
    spans.add([0,1,2].map(i=>Math.max(...vertices.map(p=>p[i]))).join(','));
    for(const mesh of [hull,...Array.from({length:11},(_,i)=>M.get(id+'-drive',i))]){
      assert.ok(mesh.length>0);
      for(const f of mesh){
        assert.ok([3.1,3.2,3.3,3.36,3.39,3.42,6].includes(f.mat));
        assert.ok(f.p.flat().every(Number.isFinite));
        if(f.normals)assert.ok(f.normals.flat().every(Number.isFinite));
      }
    }
    const drive=M.get(id+'-drive',10);
    assert.equal(M.get(id+'-drive',10),drive);
    // The hydraulic mount stays fixed. Compare the whole mechanism, including its moving end.
    const points=step=>M.get(id+'-drive',step).flatMap(face=>face.p);
    assert.notDeepEqual(points(10),points(0));
    assert.equal(M.get(id),hull);
  }
  assert.equal(spans.size,C.ids.length);
});
test('C rounds arrive earlier in combat without extending range or boosting damage',()=>{
  const {p,b}=fixture('C');
  b.fire(p,mute);
  const cruise=b.pellets[0];
  b.sortie.mode='combat';b.cooldown=0;b.fire(p,mute);
  const round=b.pellets[1];
  assert.ok(round.vx>cruise.vx*1.3);
  assert.equal(round.life*round.vx,cruise.life*cruise.vx);
  const rock=b.addRock(200,round.y,15,3);rock.z=round.z;rock.hp=4;
  b.advancePellets(.2,mute);
  assert.equal(rock.hp,3);
  assert.equal(b.pellets.length,1);
});
function fixture(id){
  const p={x:0,y:0,z:0,a:0,pitch:0,bank:0,vx:0,vy:0,vz:0,hull:100};
  const b=new B();b.rocks=[];b.sortie=H.start();C.equip(b,id);
  return {p,b,tick(n,held=true){while(n--)b.update(dt,p,held,mute)}};
}
test('only the overhead A flyby mitigates debris during boost and high-speed follow-through',()=>{
  for(const id of C.ids)for(const maxFit of [false,true]){
    const {b}=fixture(id);
    b.maxFit=maxFit;
    for(const overhead of [true,false])for(const laser of [true,false]){
      b.sortie.overhead=overhead;b.laserInstalled=laser;
      const shots=C.damage(b,40),normal=C.rockDamage(b,40,mute);
      const hit=C.rockDamage(b,40,mute,true);
      assert.equal(C.rockDamage(b,40,mute,false,450),normal);
      b.wake=[{life:.2}];
      assert.equal(C.rockDamage(b,40,mute,false,450),hit);
      assert.equal(C.rockDamage(b,40,mute,false,150),normal);
      b.wake=[];
      if(id==='A'&&overhead&&!laser){
        assert.ok(hit>0&&hit<normal/3);
        assert.ok(C.rockDamage(b,10,mute,true)<C.damage(b,10));
      }else assert.equal(hit,normal);
      assert.equal(C.damage(b,40),shots);
      assert.equal(C.rockDamage(b,40,mute),normal);
    }
  }
});
test('A stops deflecting fragments once the trail expires even when still coasting',()=>{
  const {b,p}=fixture('A');
  b.sortie.overhead=true;p.vx=400;
  C.ignite(b);C.flyby(b,{...p,x:-10},p,mute);
  const normal=C.rockDamage(b,30,mute);
  assert.ok(C.rockDamage(b,30,mute,false,p.vx)<normal);
  for(let i=0;i<26;i++)C.tick(b,p,false,1/60,mute);
  assert.equal(C.rockDamage(b,30,mute,false,p.vx),normal);
});
test('overhead fittings affect handling and damage without changing hold capacity or other views',()=>{
  for(const id of C.ids){
    const {b}=fixture(id);
    let armor=0;
    for(const max of [false,true]){
      b.maxFit=max;b.sortie.overhead=false;
      const original=C.frame(b);
      b.sortie.overhead=true;
      const f=C.frame(b),drive=C.drive(b,{limit:200,accel:160});
      assert.equal(drive.turn,f.turn);assert.equal(drive.accel,160*f.accel);
      assert.ok(f.jet>0&&f.armor>armor,id);
      assert.equal(f.slots,original.slots);
      assert.equal(C.damage(b,16),Math.round(1600/f.armor));
      assert.equal(C.rockDamage(b,10,mute),C.damage(b,10));
      assert.equal(C.rockDamage(b,40,mute)<C.damage(b,40),id==='A');
      armor=f.armor;b.sortie.overhead=false;
      assert.deepEqual(C.frame(b),original);
      assert.equal(C.rockDamage(b,40,mute),C.damage(b,40));
    }
  }
});
function maneuverDuel(id){
  const {p,b}=fixture(id),s=b.sortie;
  const e={id:7,x:300,y:0,z:0,role:4,r:135,age:0,vx:0,vy:0,vz:0,
    roll:0,angle:Math.PI,stage:2,design:'C',maxHp:156,hp:13,timer:0,shieldBroken:true};
  Object.assign(s,{overhead:true,mode:'combat',encounter:'live',enemies:[e]});
  const step=(held=false)=>{
    C.moveJets(b,p,dt);
    H.update(s,p,false,dt,mute,b);
    b.update(dt,p,held,mute);
  };
  step();
  return {b,p,s,e,step};
}
// Use a real interceptable bolt for parry tests. The boss's collapse cannot
// be blocked, so it must not double as the projectile fixture.
function interceptBolt(s,p,e,step,frames=6,held=false){
  for(let i=1;i<frames;i++)step(held);
  s.bolts.push({source:e.id,x:p.x+24,y:p.y,z:p.z,vx:-420,vy:0,vz:0,life:1});
  step(held);
}
test('all eleven frames take collapse damage in red even during a timed slide, brace or prior perfect bonus',()=>{
  for(const id of C.ids)for(const side of [-1,0,1]){
    const {e,p,b,s,step}=maneuverDuel(id),h=e.cast.collapse;
    while(h.left>.08)step();
    s.guard=1;s.overcharge=4;s.perfect={age:.1};
    assert.ok(C.maneuver(b,p,side,mute));
    while(!h.fired)step();
    assert.ok(s.move.age<=s.move.window);
    assert.equal(h.safe,false);assert.equal(p.hull,100-C.damage(b,h.power));
    assert.ok(!s.move.used&&!s.reply&&!s.perfect);
    assert.ok(s.guard>0&&s.overcharge>0);
  }
});
test('a side jet earns a collapse counter only by crossing into the actual aperture',()=>{
  const {e,p,b,s,step}=maneuverDuel('G'),h=e.cast.collapse;
  while(h.left>.14)step();
  const radius=(h.inner+h.outer)/2;
  p.a=h.bearing-h.half-.055;
  p.x=e.x+radius*Math.cos(p.a);
  p.y=e.y+radius*Math.sin(p.a);step();
  assert.equal(h.safe,false);
  C.maneuver(b,p,1,mute);
  while(!h.fired)step();
  assert.ok(h.safe);assert.equal(p.hull,100);
  assert.equal(s.reply.manual,'slide');
});
test('collapse also covers the far side of the countdown ring',()=>{
  const {e,p,step}=maneuverDuel('D'),h=e.cast.collapse;
  while(!h.fired){
    p.x=e.x+630*Math.cos(h.bearing);p.y=e.y+630*Math.sin(h.bearing);
    step();
  }
  assert.ok(!h.safe&&p.hull<100);
});
test('staying inside an orange mark or violet lane cannot earn a dodge or absorb damage',()=>{
  for(const kind of ['snare','echo'])for(const side of [0,1]){
    const {e,p,b,s,step}=maneuverDuel('G');
    H.readCounter(e,p,mute);H.readCounter(e,p,mute);
    if(kind==='snare'){delete e.echo;e.snare={x:0,y:0,r:68}}
    e[kind].left=.05;s.guard=1;s.pilotThrust=.4;
    C.maneuver(b,p,side,mute);
    while(!e[kind].fired)step();
    assert.ok(e[kind].inside&&p.hull<100&&s.guard>0);
    assert.ok(!s.overcharge&&!s.perfect&&!s.reply&&!s.move.used);
  }
});
test('observatory reads consecutive successful moves, not a direction change or a stale attempt',()=>{
  for(const [first,second,old,expected] of [[1,1,false,true],[1,-1,false,false],[0,0,false,true],[0,0,true,false]]){
    const {e,p,b,s,step}=maneuverDuel('G');
    // Seed one previous defense on this boss, then actually time the second.
    e.lastDefense={at:old?-13:0,side:first};
    C.maneuver(b,p,second,mute);
    interceptBolt(s,p,e,step);
    assert.ok(s.move.used);assert.equal(!!e.snare,expected);
    if(!expected)continue;
    const mark=e.snare;
    assert.equal(mark.side,second);
    assert.ok(Math.abs(mark.y-second*148*.96)<1e-5);
    const lock=[mark.x,mark.y];
    for(let i=0;i<25;i++)step();
    assert.equal(p.hull,100);
    p.x+=second?125:0;
    while(!mark.fired)step();
    assert.deepEqual([mark.x,mark.y],lock);
    assert.equal(p.hull===100,!!second);
    const after=p.hull;
    for(let i=0;i<18;i++)step();
    assert.equal(p.hull,after);assert.equal(e.snare,undefined);
  }
});
test('two clear manual counters lock a single echo that can be sidestepped',()=>{
  for(const mode of ['stay','exit','blocked','view','stale']){
    const {e,p,b,s,step}=maneuverDuel('I');
    H.readCounter(e,p,mute);
    assert.ok(!e.echo);
    if(mode==='stale')e.lastCounter=-15;
    C.maneuver(b,p,0,mute);
    interceptBolt(s,p,e,step);
    if(mode==='blocked')Object.assign(b.addRock(95,0,20,3),{hp:15,z:0});
    b.fire(p,mute);
    if(mode==='blocked'||mode==='stale'){assert.ok(!e.echo);continue}
    const h=e.echo;
    assert.ok(h&&h.left>1);
    if(mode==='view'){s.overhead=false;step();assert.ok(!e.echo);continue}
    if(mode==='exit')p.y+=100;
    while(!h.fired)step();
    assert.equal(h.inside,mode==='stay');
    assert.equal(p.hull===100,mode==='exit');
  }
});
test('a late powered exit from both marks earns exactly one perfect dodge and a single H recast',()=>{
  for(const id of C.ids){
    const {p,b,s,e,step}=maneuverDuel(id);
    H.readCounter(e,p,mute);H.readCounter(e,p,mute);
    e.snare={x:p.x,y:p.y,r:68,left:1.12,time:1.12};
    while(e.snare.left>.15)step();
    s.pilotThrust=.4;p.y+=90;
    while(!e.snare.fired)step();
    assert.ok(!s.perfect);
    while(!e.echo.fired)step();
    assert.equal(s.perfect.age,0);
    assert.equal(s.overcharge,4);
    assert.equal(p.hull,100);
    b.systemWait=1;
    assert.ok(C.activate(b,p));
    assert.equal(b.systemTime,C.frames[id].active*1.5);
    assert.equal(b.systemWait,C.frames[id].cycle);
    assert.ok(!C.activate(b,p));
    step();assert.ok(!s.overcharge);
  }
});
test('early exits, coasting, staying outside and partial escapes give no perfect reward',()=>{
  for(const mode of ['early','far','coast','oneHit','bothHit']){
    const {p,b,s,e,step}=maneuverDuel('G');
    H.readCounter(e,p,mute);H.readCounter(e,p,mute);
    e.snare={x:0,y:0,r:68,left:1.12,time:1.12};
    if(mode==='far')p.y=130;
    while(e.snare.left>(mode==='early'?.5:.13))step();
    if(mode!=='coast')s.pilotThrust=.4;
    if(mode!=='bothHit')p.y=mode==='oneHit'?62:100;
    while(!e.echo.fired)step();
    assert.ok(!s.perfect&&!s.overcharge);
    if(mode==='bothHit')assert.equal(p.hull,100-C.damage(b,34)-C.damage(b,16));
    if(mode==='oneHit')assert.equal(p.hull,100-C.damage(b,34));
  }
});
test('the H bonus expires and cannot transfer to another frame',()=>{
  for(const equip of [true,false]){
    const {p,b,s,step}=maneuverDuel('D');
    s.overcharge=.04;
    if(equip)C.equip(b,'G');
    else for(let i=0;i<3;i++)step();
    b.systemWait=2;
    assert.ok(!C.activate(b,p));
  }
});
test('side jets finish the same displacement at all rates and preserve inertia',()=>{
  for(const hz of [30,60,120])for(const id of ['D','G','H']){
    const {p,b,s}=maneuverDuel(id);
    p.vy=17;
    assert.ok(C.maneuver(b,p,1,mute));
    assert.ok(!C.maneuver(b,p,-1,mute));
    for(let k=0;k<hz;k++)C.moveJets(b,p,1/hz);
    assert.ok(Math.abs(p.y-({D:84*1.06,G:148*.96,H:116*1.08})[id])<1e-6);
    assert.equal(p.vy,17);
    assert.ok(s.move.left>0);
    s.mode='route';C.moveJets(b,p,dt);assert.ok(!s.move);
    assert.ok(!C.maneuver(b,p,0,mute));
  }
});
test('the echo locks both orbital flanks, leaves two gaps and hits only once at the intersection',()=>{
  for(const [turn,hit] of [[-1.12,true],[-.56,false],[.56,false],[1.12,true],[0,true]]){
    const {e,p,b,step}=maneuverDuel('D');
    H.readCounter(e,p,mute);H.readCounter(e,p,mute);
    const h=e.echo,range=turn?245:12;
    p.x=h.x-range*Math.cos(turn);p.y=h.y-range*Math.sin(turn);
    while(!h.fired)step();
    assert.equal(h.inside,hit);
    assert.equal(p.hull,hit?100-C.damage(b,44):100);
  }
});

test('both C counter trails originate at its single muzzle',()=>{
  const {p,b,e,s,step}=maneuverDuel('C');
  C.maneuver(b,p,0,mute);
  interceptBolt(s,p,e,step);
  b.fire(p,mute);
  assert.equal(b.returnArc.ports.length,1);
  s.move=null; // Isolate the return trails from the brake effect.
  const origins=[];
  let start;
  const ctx={save(){},restore(){},beginPath(){},arc(){},stroke(){},lineTo(){},fillRect(){},
    createRadialGradient(){return {addColorStop(){}}},
    moveTo(x,y){start=[x,y]},quadraticCurveTo(){origins.push(start)}};
  C.paint(ctx,b,p,(x,y)=>({x,y,k:1}));
  const {x,y}=b.returnArc.ports[0];
  assert.deepEqual(origins,[[x,y],[x,y]]);
});

test('a facing brake times one hit, a late press counters, and blocked replies stop at debris',()=>{
  for(const id of C.ids){
    const {p,b,e,s,step}=maneuverDuel(id);
    assert.ok(C.maneuver(b,p,0,mute));
    interceptBolt(s,p,e,step);
    assert.equal(p.hull,100);assert.equal(s.reply.manual,'brace');
    b.fire(p,mute);
    assert.equal(s.reply,null);
    assert.ok(!b.returnArc.blocked);
    assert.equal(e.fractures,1);assert.equal(e.hp,13);
    b.fire(p,mute);
    assert.equal(e.fractures,1);
    e.coreOpen=true;
    assert.equal(H.flagshipDamage(e,4),6);
    assert.equal(H.flagshipDamage(e,4),3);
  }
  const {p,b,e,s,step}=maneuverDuel('H');
  C.maneuver(b,p,0,mute);
  interceptBolt(s,p,e,step);
  assert.ok(s.reply.left>1);
  Object.assign(b.addRock(95,0,20,3),{hp:15,z:0});
  b.fire(p,mute);
  assert.ok(b.returnArc.blocked);assert.ok(!e.fractures);
});
test('only an immediate reply earns the short cooldown, with more time for H',()=>{
  for(const id of ['H','D','G'])for(const delay of [0,.32,.55]){
    const {s,e,p,b,step}=maneuverDuel(id);
    C.maneuver(b,p,id==='G'?1:0,mute);
    const full=s.move.cooldown;
    interceptBolt(s,p,e,step);
    for(let n=0;n<delay*60;n++)step();
    assert.ok(s.reply);
    b.fire(p,mute);
    const quick=delay<(id==='H'?.42:.26);
    assert.equal(b.returnArc.chained,quick);
    assert.equal(s.move.cooldown,quick?s.move.quick:full);
  }
});
test('only a fresh press buffers a counter and a backward guard fails',()=>{
  for(const mode of ['held','early','rear','late']){
    const {p,b,e,s,step}=maneuverDuel('D');
    if(mode==='rear')p.a=Math.PI;
    C.maneuver(b,p,0,mute);
    if(mode==='late')b.fire(p,mute);
    for(let i=0;i<10;i++)step(mode==='held');
    if(mode==='early')b.fire(p,mute);
    interceptBolt(s,p,e,step,6,mode==='held');
    assert.equal(!!b.returnArc,mode==='early');
    assert.equal(!!s.reply,mode==='held'||mode==='late');
    assert.equal(p.hull<100,mode==='rear');
  }
});
test('A sweeps both sides only at speed and only once per pass across save/load',()=>{
  const {p,b}=fixture('A'),from={...p,x:-24};
  for(const [x,y,z] of [[-13,90,0],[-11,-110,0],[65,0,0],[0,10,190],[0,170,0]]){
    const o=b.addRock(x,y,12,3);o.hp=10;o.z=z;
  }
  C.ignite(b);p.vx=170;C.flyby(b,from,p,mute);
  assert.ok(b.rocks.every(o=>o.hp===10));
  p.vx=580;C.flyby(b,from,p,mute);
  assert.deepEqual(Array.from(b.rocks,o=>o.hp),[6,6,10,10,10]);
  const copy=Object.assign(new B(),JSON.parse(JSON.stringify(b)));
  C.flyby(copy,from,p,mute);assert.equal(copy.rocks[0].hp,6);
  C.ignite(copy);C.flyby(copy,from,p,mute);assert.equal(copy.rocks[0].hp,2);
});
test('A pulse is local and a rock screens the far side of the wing',()=>{
  const {p,b}=fixture('A');
  for(const [x,y] of [[0,52],[0,108],[200,0]]){
    const o=b.addRock(x,y,14,3);o.hp=6;o.z=0;
  }
  b.fire(p,mute);assert.equal(b.pellets.length,0);
  assert.deepEqual(Array.from(b.rocks,o=>o.hp),[5,6,6]);
  C.ignite(b);p.vx=500;C.flyby(b,{...p,x:-10},p,mute);
  assert.deepEqual(Array.from(b.rocks,o=>o.hp),[1,6,6]);
});
test('all frames retain drive upgrades and change agility, hull loss and cargo limits',()=>{
  const stats=C.ids.map(id=>{
    const {b}=fixture(id);
    const base=C.drive(b,{accel:160,limit:200}),up=C.drive(b,{accel:240,limit:300});
    assert.ok(Math.abs(up.limit/base.limit-1.5)<1e-6);
    assert.equal(C.slots(b),0);
    b.cargo['합금']=C.frames[id].slots*4-1;
    assert.equal(C.fits(b,'합금'),true);
    assert.equal(C.fits(b,'얼음'),false);
    b.cargo['합금']++;
    assert.equal(C.fits(b,'합금'),false);
    return [base.limit,C.damage(b,40),C.frames[id].slots];
  });
  for(let i=1;i<4;i++){
    assert.ok(stats[i-1][0]>stats[i][0]);
    assert.ok(stats[i-1][1]>stats[i][1]);
    assert.ok(stats[i-1][2]<stats[i][2]);
  }
});
test('systems are combat-only, persist their cooldown and have distinct effects',()=>{
  for(const id of C.ids){
    const {b,p}=fixture(id);
    assert.equal(C.activate(b,p),false);
    p.x=2800;H.update(b.sortie,p,true,dt,mute,b);
    const e=b.sortie.enemies[0];
    Object.assign(e,{x:p.x+225,y:p.y,z:p.z,vx:0,vy:0,vz:0,lock:{x:p.x,y:p.y,z:p.z},timer:.01});
    assert.ok(C.activate(b,p));
    assert.equal(C.activate(b,p),false);
    assert.equal(C.activate(JSON.parse(JSON.stringify(b)),p),false);
    if(id==='B'){
      H.update(b.sortie,p,true,dt,mute,b);
      assert.equal(e.lock,null);assert.equal(b.sortie.bolts.length,0);
    }
    if(id==='C'){b.fire(p,mute);assert.equal(b.cooldown,.115)}
    if(id==='D'){C.systems(b,dt);assert.ok(e.vx<0)}
    C.systems(b,C.frames[id].cycle);
    assert.equal(b.systemTime,0);assert.equal(b.well,null);assert.equal(b.systemWait,0);
  }
});
test('a full hold leaves salvage in space, and repeated samples do not count as two materials',()=>{
  const {b,p,tick}=fixture('C');
  b.cargo['합금']=48;
  b.fragments=[{x:0,y:0,z:0,vx:0,vy:0,vz:0,type:2}];
  tick(1,false);assert.equal(b.fragments.length,1);assert.ok(b.fullAlert);
  b.cargo['합금']=0;
  tick(1,false);assert.equal(b.fragments.length,0);
  C.recover(b,p,2);assert.equal(b.intel,null);
  C.recover(b,p,0);assert.equal(b.intel.materials.length,2);
  const d=fixture('D').b;
  C.recover(d,p,0);C.recover(d,p,4);C.recover(d,p,3);assert.equal(d.intel,null);
  C.recover(d,p,4);assert.equal(d.intel.count,3);
});
function formation(id){
  const f=fixture(id);
  f.p.x=2800;
  H.update(f.b.sortie,f.p,true,dt,mute);
  return f;
}
test('F–L have distinct volleys and earn their own readings only on valid interceptor contact',()=>{
  for(const [id,n,d] of [['F',1,205],['G',2,250],['H',1,415],['I',16,130],['J',2,230],['K',1,260],['L',4,270]]){
    const {p,b}=formation(id),e=b.sortie.enemies[0];
    b.sortie.enemies=[e];
    Object.assign(e,{x:p.x+d,y:0,z:0,hp:200});
    if(id==='G')p.vx=147;
    b.fire(p,mute);
    assert.equal(b.pellets.length,n,id);
    assert.equal(b.intel,null);
    for(let i=0;i<360&&!b.intel;i++){
      b.cooldown=Math.max(0,b.cooldown-dt);
      C.tick(b,p,true,dt,mute);b.advancePellets(dt,mute);
    }
    assert.equal(b.intel?.id,id,id);
    assert.equal(b.intel.count,C.specs[id].samples);
    assert.ok(e.hp<200);
  }
});
test('speed, distance and guidance matter even on a direct hit',()=>{
  for(const [id,d] of [['G',250],['H',100],['I',260],['L',65]]){
    const {b,p}=formation(id),e=b.sortie.enemies[0];
    b.sortie.enemies=[e];Object.assign(e,{x:p.x+d,y:0,z:0,hp:200});
    b.fire(p,mute);
    for(let i=0;i<80;i++)b.advancePellets(dt,mute);
    assert.ok(e.hp<200,id);
    assert.equal(b.readings,0,id);
  }
});
test('F shockwave leaves the struck drone but does not travel through cover',()=>{
  for(const cover of [false,true]){
    const {b,p}=formation('F'),[first,next]=b.sortie.enemies;
    b.sortie.enemies=[first,next];
    Object.assign(first,{x:p.x+200,y:0,z:0,hp:9});
    Object.assign(next,{x:p.x+256,y:0,z:0,hp:9});
    if(cover)b.addRock(p.x+229,0,9,3).z=0;
    b.fire(p,mute);
    for(let i=0;i<30;i++)b.advancePellets(dt,mute);
    assert.equal(first.hp,6);assert.equal(next.hp,cover?9:7);
  }
});
test('actuators use flight state, respect overrides and stay within the ten-step mesh cache',()=>{
  for(const id of C.ids){
    const {b,p}=formation(id);
    b.fire(p,mute);
    const amount=C.deployment(b,0,p);
    assert.ok(amount>=0&&amount<=1,id);
    if(id==='G'){p.vx=240;assert.ok(C.deployment(b,0,p)>amount)}
    if(id==='L'){b.pellets[0].guided=true;assert.ok(C.deployment(b,0,p)>amount)}
    if(id==='J'){b.sortie.mode='travel';assert.ok(C.deployment(b,0,p)>amount)}
    b.systemTime=.5;
    assert.equal(C.deployment(b,0,p),1);
    b.laserInstalled=true;
    assert.equal(C.deployment(b,0,p),0);
  }
});
test('K completes the triple burst at the power level it started with',()=>{
  const {b,p}=formation('K');
  b.systemTime=.01;b.fire(p,mute);b.systemTime=0;
  C.tick(b,p,false,.16,mute);
  assert.deepEqual(Array.from(b.pellets,v=>v.beat),[1,2]);
  C.tick(b,p,false,.14,mute);
  assert.equal(b.pellets[2].beat,3);
  assert.deepEqual(Array.from(b.pellets,v=>v.power),[1,1,3]);
  for(const v of b.pellets)C.contact(b,v,b.sortie.enemies[0],mute);
  assert.deepEqual(Array.from(b.pellets,v=>v.power),[1,1,5]);
});
test('A answers the shooter once on a fresh press and respects intervening debris',()=>{
  for(const cover of [false,true]){
    const {p,b}=formation('A'),s=b.sortie,e=s.enemies[0],hp=e.hp;
    s.enemies=[e];Object.assign(e,{x:p.x+200,y:0,z:0});
    if(cover)b.addRock(p.x+100,0,18,3).z=0;
    s.reply={id:e.id,left:.8};
    b.fire(p,mute);b.fire(p,mute);
    assert.equal(e.hp,hp-(cover?0:3));
    assert.equal(b.returnArc.blocked,cover);
    assert.ok(!s.reply&&!b.winding);
  }
});
test('counter throws the shooter along the impact direction, then jets restore control',()=>{
  for(const hz of [30,60,120]){
    const {p,b}=formation('A'),s=b.sortie,e=s.enemies[0];
    s.enemies=[e];Object.assign(e,{x:p.x+200,y:0,z:0,vx:-130,vy:0,timer:.95});
    s.reply={id:e.id,left:.8};
    b.fire(p,mute);
    H.update(s,p,true,1/hz,mute,b);
    assert.equal(e.x,p.x+200);
    for(let i=1;i<hz*.27;i++)H.update(s,p,true,1/hz,mute,b);
    assert.ok(e.x>p.x+310&&e.vx<400);
    for(let i=0;i<hz*.35;i++)H.update(s,p,true,1/hz,mute,b);
    assert.equal(e.knock,undefined);
    assert.ok(e.timer<.95);
  }
});
test('full pulse pushes outward and clears only exposed nearby bolts at release',()=>{
  const {p,b,tick}=formation('A'),s=b.sortie;
  const [left,right]=s.enemies;s.enemies=[left,right];
  for(const [e,sign] of [[left,-1],[right,1]])Object.assign(e,{x:p.x+sign*180,y:0,z:0});
  const rock=b.addRock(p.x,90,23,0);rock.z=0;rock.hp=2;
  const bolt=y=>({x:p.x,y,z:0,vx:0,vy:140,vz:0,life:1});
  const behind=bolt(146),outside=bolt(-330);
  s.bolts=[behind,outside,bolt(-120)];s.zones=[{life:1}];
  b.fire(p,mute);tick(37);
  assert.equal(s.bolts.length,3);
  tick(1,false);
  assert.equal(s.bolts.length,2);
  assert.ok(s.bolts.includes(behind)&&s.bolts.includes(outside));
  assert.equal(s.zones.length,1);
  assert.ok(left.vx< -500&&right.vx>500);
  s.bolts.push(bolt(-50));tick(1,false);
  assert.equal(s.bolts.length,3);
});
test('A pulses immediately, then emits one wide pulse only on a fully charged release',()=>{
  for(const ticks of [9,36,100]){
    const {p,b}=formation('A'),events=[],sound=x=>events.push(x);
    b.fire(p,sound);
    for(let i=0;i<ticks;i++)b.update(dt,p,true,sound);
    assert.ok(!events.includes('nova'));
    b.update(dt,p,false,sound);b.update(dt,p,false,sound);
    assert.equal(events.filter(x=>x==='ripple').length,1);
    assert.equal(events.filter(x=>x==='nova').length,ticks>=36?1:0);
    assert.equal(b.wind,0);
  }
});
test('a cut briefly holds only the struck hull, then kicks it out of the pass before AI recovery',()=>{
  for(const side of [-1,1]){
    const {p,b}=formation('A'),s=b.sortie,e=s.enemies[0];
    s.enemies=[e];b.rocks=[];
    Object.assign(e,{x:p.x,y:side*95,z:0,dodge:.32,vy:-side*390,timer:.9});
    p.vx=670;C.ignite(b);C.flyby(b,{...p,x:p.x-11},p,mute);
    const at=e.y,step=()=>H.update(s,p,true,dt,mute,b);
    step();step();assert.equal(e.y,at);assert.equal(e.dodge,0);
    for(let n=2;n<16;n++)step();
    assert.ok((e.y-at)*side>110);assert.ok(e.knock.trace.length>1);
    for(let n=16;n<35;n++)step();
    assert.equal(e.knock,undefined);assert.ok(e.timer<.9);
  }
});
test('a thrown interceptor bounces off cover and a remote burst does not trigger another cut',()=>{
  const {p,b,tick}=formation('A'),s=b.sortie,e=s.enemies[0];
  s.enemies=[e];b.rocks=[];
  Object.assign(e,{x:p.x,y:92,z:0});
  p.vx=600;C.ignite(b);C.flyby(b,{...p,x:p.x-10},p,mute);
  const rock=b.addRock(p.x+13,202,30,0);rock.z=0;
  for(let i=0;i<12;i++){
    H.update(s,p,true,dt,mute,b);
    assert.ok(H.distance(e,rock)>=e.r+rock.r);
  }
  assert.ok(e.knock.bounce&&e.vy<0);
  const old=e.knock;b.fire(p,mute);tick(8,false);
  assert.equal(e.knock,old);assert.equal(e.cut,undefined);
});
test('A marks only crossed drones, requires a fresh press and detonates in sequence after restore',()=>{
  const {p,b,tick}=formation('A'),s=b.sortie;
  for(const [i,y] of [-85,85,235].entries())Object.assign(s.enemies[i],{x:p.x,y,z:0,hp:4});
  const sides=[];
  C.ignite(b);p.vx=550;C.flyby(b,{...p,x:p.x-12},p,(kind,detail)=>{
    if(kind==='shear'){assert.equal(detail.arm,'A');assert.ok(detail.hit);sides.push(detail.pan)}
  });
  assert.deepEqual(sides,[-1,1]);
  assert.ok(s.enemies[0].vy<0&&s.enemies[1].vy>0);
  tick(8,true);assert.equal(C.marked(b).length,2);
  assert.deepEqual(Array.from(s.enemies,e=>e.hp),[2,2,4]);
  b.fire(p,mute);assert.equal(s.guard,2);
  tick(7,false);assert.equal(s.kills,1);
  const copy=Object.assign(new B(),JSON.parse(JSON.stringify(b)));
  for(let i=0;i<10;i++)copy.update(dt,p,false,mute);
  assert.equal(copy.sortie.kills,2);assert.equal(copy.sortie.wrecks.length,6);
  assert.equal(copy.sortie.enemies[0].hp,4);
  assert.equal(copy.chain,1);
  const bolt={x:p.x,y:0,z:0,vx:375,vy:0,vz:0,life:1};
  copy.sortie.bolts.push({...bolt},{...bolt});
  H.update(copy.sortie,p,true,dt,mute);
  assert.equal(p.hull,93);assert.equal(copy.sortie.guard,0);
  assert.ok(copy.sortie.block>0);
});
test('A expired marks cannot be remotely detonated',()=>{
  const {p,b,tick}=formation('A'),e=b.sortie.enemies[0];
  Object.assign(e,{x:p.x,y:70,z:0});
  p.vx=500;C.ignite(b);C.flyby(b,{...p,x:p.x-10},p,mute);
  tick(102,false);assert.equal(C.marked(b).length,0);
  p.x+=500;b.fire(p,mute);tick(20,false);
  assert.equal(e.hp,e.maxHp-2);assert.equal(b.sortie.guard,0);
});
test('C stores hits until a fresh press and steers a short beam blocked by intervening debris',()=>{
  const {p,b,tick}=formation('C');
  const [a,z]=b.sortie.enemies;
  Object.assign(a,{x:p.x+130,y:7,z:16});Object.assign(z,{x:p.x-7,y:210,z:16});
  tick(28,true);assert.equal(b.cap,3);assert.equal(b.lance,null);
  const rock=b.addRock(p.x-7,115,32,3);rock.rate=0;rock.hp=12;rock.z=16;
  p.a=Math.PI/2;b.fire(p,mute);tick(10,false);
  assert.equal(b.cap,0);assert.equal(z.hp,z.maxHp);assert.equal(rock.hp,10);
  b.rocks=[];tick(8,false);assert.equal(z.hp,z.maxHp-2);
  p.a=Math.PI;tick(45,false);assert.equal(b.lance,null);assert.equal(z.hp,z.maxHp-2);
});
test('max refits preserve stock meshes and frame data',()=>{
  for(const id of C.ids){
    const stock=M.get(id),refit=M.get(id+'-max');
    assert.equal(refit,M.get(id+'-max'));
    if(id==='B'||id==='H'){
      const stockPanels=new Set(stock);
      assert.ok(refit.length>0&&!refit.some(f=>stockPanels.has(f)));
    }else{
      assert.ok(refit.length>stock.length);
      assert.equal(refit[0],stock[0]);
    }
    for(const f of refit){
      assert.ok(f.p.flat().every(Number.isFinite));
      assert.ok(!f.normals||f.normals.flat().every(Number.isFinite));
    }
    const base=C.frame({craft:id}),full=C.frame({craft:id,maxFit:true});
    assert.equal(full.armor,base.armor+20);
    assert.equal(full.slots-base.slots,id==='D'?8:id==='C'?6:2);
    assert.equal(M.get(id),stock);
  }
});
test('B and H replace the folding rig, clear the preview frame and open wider in combat',()=>{
  for(const id of C.ids)assert.equal(M.replacement(id),['B','H'].includes(id));
  for(const id of ['B','H']){
    const rig=id+'-max-drive';
    const wingSpan=mesh=>2*Math.max(...mesh.flatMap(f=>f.p.map(p=>Math.abs(p[1]))));
    const bounds=mesh=>{
      for(const f of mesh){
        assert.ok(f.p.every(p=>Math.hypot(...p)<60));
        if(f.normals)assert.ok(f.normals.flat().every(Number.isFinite));
      }
    };
    bounds(M.get(id+'-max'));
    assert.notEqual(M.get(id+'-drive',10),M.get(rig,10));
    let width=0;
    for(const step of [0,1/3,2,5,7,9,10]){
      const parts=M.get(rig,step);
      assert.equal(M.get(rig,step),parts);
      bounds(parts);
      const span=wingSpan(parts);
      assert.ok(span>width);width=span;
    }
    assert.ok(width>wingSpan(M.get(rig,0))+25);
  }
  const {b}=formation('B');
  b.maxFit=true;b.charge=0;b.arcs=[{life:.19}];
  assert.equal(C.deployment(b,0),1);
  b.arcs=[];assert.equal(C.deployment(b,0),0);
});
test('max volleys keep the H upgrade and stock counts separate',()=>{
  for(const [id,normal,boost] of [['D',13,13],['I',24,28],['J',4,6],['L',6,7]]){
    for(const on of [false,true]){
      const {p,b}=formation(id);
      b.maxFit=true;
      if(on)C.activate(b,p);
      b.fire(p,mute);assert.equal(b.pellets.length,on?boost:normal,id);
    }
  }
  const {p,b}=formation('C'),e=b.sortie.enemies[0];
  b.maxFit=true;b.sortie.enemies=[e];Object.assign(e,{x:p.x+140,y:7,z:16,hp:40});
  b.cap=3;b.fire(p,mute);
  for(let i=0;i<60;i++)C.tick(b,p,false,dt,mute);
  assert.equal(e.hp,28);
});
test('independent fire modes preserve the primary and H, manual aim, and cooldowns',()=>{
  const {b,p}=formation('G'),e=b.sortie.enemies[0];
  b.auxLaser=b.maxFit=true;b.sortie.enemies=[e];Object.assign(e,{x:p.x+200,y:8,z:2,hp:50});
  b.fireModes={laser:true,main:false,missile:false,drone:false};
  b.sortie.bolts.push({x:p.x+100,y:10,z:0});
  const s=b.sortie;
  s.mode='route';assert.equal(C.assist(b,p,dt,mute,false),false);
  assert.ok(!b.beam&&!b.missile);
  s.mode='combat';assert.equal(C.assist(b,p,dt,mute,false),false);
  assert.ok(b.beam&&!b.missile&&!b.laserInstalled);assert.equal(e.hp,48);
  assert.equal(b.cooldown,0);assert.equal(s.bolts.length,1);
  assert.equal(C.laser(b,p,mute),false);
  assert.ok(C.activate(b,p));b.fire(p,mute);assert.equal(b.pellets.length,2);
  b.fireModes={main:true,missile:true,drone:true,laser:false};
  b.aimPoint={x:p.x+320,y:55,z:0};assert.equal(C.assist(b,p,dt,mute,false),true);
  assert.ok(!b.missile);assert.equal(s.bolts.length,0);
  b.aimPoint=null;C.assist(b,p,dt,mute,false);assert.ok(b.missile);
  assert.equal(C.assist(b,p,dt,mute,true),false);
});
test('final A rewards a fast recall, extends the next sweep and respects cover',()=>{
  for(const speed of [360,550]){
    const {b,p}=formation('A'),[mark,open,hidden]=b.sortie.enemies;
    b.maxFit=true;p.vx=speed;
    for(const [e,x] of [[mark,0],[open,-160],[hidden,160]]){
      Object.assign(e,{x:p.x+x,y:90,z:0,hp:20});
    }
    b.addRock(p.x+80,90,16,0,0);
    C.ignite(b);C.flyby(b,{...p,x:p.x-10},p,mute);
    assert.equal(C.marked(b).length,1);
    assert.ok(C.trigger(b,mute));
    C.tick(b,p,false,.10,mute);
    assert.equal(mark.hp,speed===550?12:15);
    assert.equal(open.hp,speed===550?17:20);
    assert.equal(hidden.hp,20);
    assert.equal(!!b.sortie.guard,speed===550);
    if(speed===550){
      const span=b.wake.at(-1).span;
      C.ignite(b);C.flyby(b,{...p,x:p.x-10},p,mute);
      assert.ok(b.wake.at(-1).span>span);
    }
  }
});
test('a secondary cut killing another armed mark cannot remove an unrelated ship',()=>{
  const {b,p}=formation('A'),[first,second,other]=b.sortie.enemies;
  b.maxFit=true;
  for(const [i,e] of [first,second,other].entries()){
    Object.assign(e,{x:p.x+[0,100,600][i],y:0,z:0,hp:1});
    if(i<2)Object.assign(e,{fuse:.01,cut:{pass:1,fast:true,dx:1,dy:0}});
  }
  C.tick(b,p,false,dt,mute);
  assert.equal(b.sortie.kills,2);
  assert.equal(b.sortie.enemies.length,1);
  assert.equal(b.sortie.enemies[0],other);
});
test('A chains distinct passes, caps the damage bonus and loses it after five seconds',()=>{
  const {b,p}=formation('A'),e=b.sortie.enemies[0];
  b.sortie.enemies=[e];p.vx=550;e.hp=90;
  for(const damage of [7,9,11,11]){
    const hp=e.hp;
    Object.assign(e,{x:p.x,y:70,z:0});
    C.ignite(b);C.flyby(b,{...p,x:p.x-12},p,mute);
    assert.ok(C.trigger(b,mute));
    C.tick(b,p,false,.12,mute);
    assert.equal(hp-e.hp,damage);
  }
  assert.equal(b.chain,2);
  for(let i=0;i<301;i++)C.tick(b,p,false,dt,mute);
  assert.equal(b.chain,0);
});
test('G stores system state on launch, with a stronger cross at high speed',()=>{
  for(const speed of [0,99,100,145]){
    const {b,p}=formation('G'),e=b.sortie.enemies[0];
    p.vx=speed;C.activate(b,p);b.fire(p,mute);
    b.systemTime=0;
    const [one,two]=b.pellets;
    C.contact(b,one,e,mute);C.contact(b,two,e,mute);
    assert.equal(one.power+two.power,speed>=100?5:3);
  }
});
test('L adds a central shard during tracking and C lands four sustained beam ticks',()=>{
  const {b,p}=formation('L');
  C.activate(b,p);b.fire(p,mute);assert.equal(b.pellets.length,5);
  const f=formation('C'),e=f.b.sortie.enemies[0];
  f.b.sortie.enemies=[e];Object.assign(e,{x:f.p.x+140,y:7,z:16,hp:40});
  f.b.cap=3;f.b.fire(f.p,mute);
  for(let i=0;i<60;i++)C.tick(f.b,f.p,false,dt,mute);
  assert.equal(e.hp,32);
});
test('A overdrive survives in the mark and readies the next dash only on detonation',()=>{
  const {b,p,tick}=formation('A'),e=b.sortie.enemies[0];
  b.sortie.enemies=[e];Object.assign(e,{x:p.x,y:70,z:0,hp:10});
  C.activate(b,p);C.ignite(b);p.vx=550;
  C.flyby(b,{...p,x:p.x-12},p,mute);
  assert.equal(e.hp,8);assert.equal(b.recoverBoost,false);
  b.systemTime=0;b.fire(p,mute);tick(8,false);
  assert.equal(e.hp,0);assert.equal(b.recoverBoost,true);
});
test('D requires a clear line to the well and adds one impact per fan per enemy',()=>{
  const {b,p}=formation('D'),e=b.sortie.enemies[0];
  b.sortie.enemies=[e];Object.assign(e,{x:p.x+220,y:0,z:0,hp:20});
  C.activate(b,p);b.fire(p,mute);
  b.addRock(p.x+170,0,10,3).z=0;
  assert.equal(C.gravityHit(b,b.pellets[0],e),1);
  b.rocks=[];
  assert.equal(C.gravityHit(b,b.pellets[1],e),2);
  assert.equal(C.gravityHit(b,b.pellets[2],e),1);
  b.cooldown=0;b.fire(p,mute);
  assert.equal(C.gravityHit(b,b.pellets.at(-1),e),2);
});
test('F direct power follows launch state while J outer beams are weaker than its crossing pair',()=>{
  for(const id of ['F','J']){
    const {p,b}=formation(id);
    C.activate(b,p);b.fire(p,mute);b.systemTime=0;
    assert.deepEqual(Array.from(b.pellets,v=>v.power),id==='F'?[4]:[2,1,2,1]);
    b.cooldown=0;b.pellets=[];b.fire(p,mute);
    assert.deepEqual(Array.from(b.pellets,v=>v.power),id==='F'?[3]:[2,2]);
  }
});
test('final H earns its reload on distant hits and the second impact stops at debris',()=>{
  for(const blocked of [false,true]){
    const {b,p}=formation('H'),[first,second]=b.sortie.enemies;
    b.maxFit=true;b.sortie.enemies=[first,second];
    b.fire(p,mute);
    const v=b.pellets[0];
    for(const [e,d] of [[first,390],[second,610]]){
      Object.assign(e,{x:v.x+d,y:v.y,z:v.z,hp:20});
    }
    if(blocked)b.addRock(v.x+490,v.y,25,0,v.z);
    b.advancePellets(.25,mute);
    assert.equal(first.hp,12);
    assert.equal(second.hp,blocked?20:15);
    assert.equal(b.cooldown,C.specs.H.delay-.32);
    assert.ok(b.signatures.some(f=>f.type==='rail'&&f.focused));
  }
});
test('base H refunds cooldown only for boosted hits below focus range, never for rocks',()=>{
  for(const [range,on,drone,refund] of [[299,true,true,.3],[300,true,true,0],[140,false,true,0],[160,true,false,0]]){
    const {p,b}=formation('H');
    if(on)C.activate(b,p);
    b.fire(p,mute);
    const v=b.pellets[0];Object.assign(v,v.launch);v.x+=range;
    C.contact(b,v,{drone},mute);
    assert.equal(b.cooldown,C.specs.H.delay-refund);
  }
});
test('I grants one bonus per enemy per wave, preserving the short-range evidence threshold',()=>{
  for(const [range,on,bonus] of [[175,false,1],[210,false,1],[211,false,0],[260,true,1],[261,true,0]]){
    const {p,b}=formation('I'),[a,z]=b.sortie.enemies;
    if(on)C.activate(b,p);
    b.fire(p,mute);
    for(const [i,o] of [a,a,z].entries()){
      const v=b.pellets[i];Object.assign(v,v.launch);v.x+=range;
      C.contact(b,v,o,mute);
      assert.equal(v.power,i===1?1:1+bonus);
    }
    assert.equal(!!b.intel,range<=175);
  }
});
test('B predicts only approaching debris, with relative velocity and clearance on all axes',()=>{
  const {p,b}=fixture('B');
  p.vx=120;
  const rock=(x,y,z,vx=0)=>({x,y,z,r:18,vx});
  b.rocks=[rock(60,0,0,180),rock(80,0,41),rock(90,42,0),rock(200,0,0)];
  assert.equal(C.approach(b,p),null);
  const early=rock(120,0,0,-40);
  b.rocks.push(rock(140,0,0),early);
  const result=C.approach(b,p);
  assert.equal(result.rock,early);
  assert.equal(result.time,.5);
});
test('B can absorb one debris impact, without affecting hostile attacks or stacking charges',()=>{
  const {b,p}=formation('B'),cues=[];
  assert.ok(C.activate(b,p));
  assert.equal(C.damage(b,19),20);
  const copy=Object.assign(new B(),JSON.parse(JSON.stringify(b)));
  assert.equal(C.rockDamage(copy,19,k=>cues.push(k)),8);
  assert.equal(C.rockDamage(copy,19,mute),20);
  assert.deepEqual(cues,['ripple']);
  C.systems(b,C.specs.B.bufferTime+.01);
  assert.equal(C.rockDamage(b,19,mute),20);
  b.buffer=1;C.equip(b,'K');
  assert.equal(b.buffer,0);
});
test('B retains charge briefly out of sight but releases only against a visible target',()=>{
  const {p,b,tick}=fixture('B');
  const t=b.addRock(170,0,17,3);t.rate=0;t.hp=5;
  tick(24);const charge=b.charge;
  p.a=Math.PI;tick(7);assert.equal(b.charge,charge);assert.equal(b.locks.length,0);
  assert.equal(t.hp,5);
  p.a=0;tick(2);assert.equal(t.hp,3);
  tick(35);assert.ok(b.charge>0);
  p.a=Math.PI;tick(12);assert.equal(b.charge,0);
});
test('G only rewards both wings of the same high speed pair on one interceptor',()=>{
  for(const speed of [0,99,100,145]){
    const {b,p}=formation('G'),[e,z]=b.sortie.enemies;
    p.vx=speed;b.fire(p,mute);
    const [first,second]=b.pellets;
    C.contact(b,first,e,mute);C.contact(b,second,e,mute);
    assert.equal(second.power,speed>=100?2:1);
    assert.equal(b.arcs.length,speed>=100?1:0);
    if(speed>=100)assert.equal(b.cooldown,C.specs.G.fastDelay);
    b.cooldown=0;b.fire(p,mute);
    C.contact(b,b.pellets[2],e,mute);C.contact(b,b.pellets[3],z,mute);
    assert.equal(b.pellets[2].power+b.pellets[3].power,2);
  }
});
test('H uses the actual flight distance from launch, with the system boost only at long range',()=>{
  for(const [distance,normal,boosted] of [[149,2,2],[150,3,3],[299,3,3],[300,4,6]]){
    for(const on of [false,true]){
      const {b,p}=formation('H');
      b.systemTime=+on;b.fire(p,mute);b.systemTime=0;
      const v=b.pellets[0];Object.assign(v,v.launch);v.x+=distance;p.x+=999;
      C.contact(b,v,b.sortie.enemies[0],mute);
      assert.equal(v.power,on?boosted:normal);
      assert.equal(b.arcs.length,distance>=300?1:0);
    }
  }
});
test('K third hit requires an uninterrupted same-target burst, including across a save',()=>{
  for(const split of [true,false]){
    const {b,p}=formation('K');
    b.fire(p,mute);
    C.contact(b,b.pellets.shift(),b.sortie.enemies[0],mute);
    const copy=Object.assign(new B(),JSON.parse(JSON.stringify(b)));
    C.tick(copy,p,false,.15,mute);
    C.contact(copy,copy.pellets.shift(),copy.sortie.enemies[+split],mute);
    C.tick(copy,p,false,.14,mute);
    const last=copy.pellets.shift();C.contact(copy,last,copy.sortie.enemies[0],mute);
    assert.equal(last.power,split?1:3);
    assert.equal(last.impactKind,split?undefined:'crush');
  }
});
test('B requires sustained contact and strikes only visible targets in the forward sector',()=>{
  const {b,tick}=fixture('B');
  const targets=[[165,0],[330,0],[230,95],[205,-80],[-190,0]].map(([x,y])=>{
    const o=b.addRock(x,y,17,3);o.rate=0;o.hp=5;return o;
  });
  tick(20);assert.equal(b.locks.length,3);tick(1,false);assert.equal(b.charge,0);
  tick(25);assert.ok(targets.every(t=>t.hp===5));
  tick(1);assert.deepEqual(targets.map(t=>t.hp),[3,5,3,3,5]);
  assert.equal(b.arcs.length,3);
  assert.equal(b.buffer,0); // Debris alone cannot refresh the buffer.
});
test('B widens its lock, draws the wave and holds multiple pilots without resetting their attack',()=>{
  const {p,b}=formation('B'),s=b.sortie,cues=[];
  for(const [i,e] of s.enemies.entries())Object.assign(e,{x:p.x+148,y:(i-1)*198,z:0,timer:1});
  const step=()=>b.update(dt,p,true,k=>cues.push(k));
  step();assert.equal(b.locks.length,1);
  for(let i=1;i<26;i++)step();
  assert.ok(s.enemies.every(e=>e.resonance));
  assert.deepEqual(Array.from(s.enemies,e=>e.maxHp-e.hp),[1,2,1]);
  assert.equal(cues.filter(k=>k==='chime').length,3);
  assert.ok(!cues.includes('pierce')&&!cues.includes('hit'));
  assert.equal(b.buffer,C.specs.B.bufferTime);
  let lines=0;
  const ctx={save(){},restore(){},beginPath(){},arc(){},moveTo(){},lineTo(x,y){
    assert.ok(Number.isFinite(x+y));lines++;
  },stroke(){}};
  C.paint(ctx,b,p,(x,y)=>({x,y,k:1}));
  assert.ok(lines>=240);
  for(let i=0;i<12;i++)H.update(s,p,true,dt,mute,b);
  assert.ok(s.enemies.every(e=>e.timer===1));
  for(let i=0;i<7;i++)H.update(s,p,true,dt,mute,b);
  assert.ok(s.enemies.every(e=>!e.resonance&&e.timer<1));
});
test('C alternating impacts preserve dodge, and the charged beam exerts sustained pressure',()=>{
  const {p,b}=formation('C'),e=b.sortie.enemies[0],cues=[],sound=k=>cues.push(k);
  Object.assign(e,{x:p.x+140,y:7,z:16,dodge:.31,vx:0,roll:0});
  b.fire(p,sound);b.advancePellets(.2,sound);
  const tap=e.vx,roll=e.roll;
  assert.ok(tap>0&&cues.includes('ratchet')&&!e.knock&&e.dodge===.31);
  b.cooldown=0;b.fire(p,sound);b.advancePellets(.2,sound);
  assert.ok(roll*e.roll<0);
  b.cap=3;b.fire(p,sound);const before=e.vx;
  C.tick(b,p,false,dt,sound);
  assert.ok(e.vx-before>tap*2&&cues.includes('sear')&&!e.knock);
});
test('D clusters add momentum to one shove without repeatedly stopping the target',()=>{
  const {p,b}=formation('D'),s=b.sortie,e=s.enemies[0],cues=[],sound=k=>cues.push(k);
  s.enemies=[e];Object.assign(e,{x:p.x+160,y:0,z:0,hp:20});
  b.fire(p,sound);b.advancePellets(.34,sound);
  assert.ok(cues.includes('salvage')&&cues.filter(k=>k==='crush').length>1);
  assert.ok(e.knock.extra>=1&&e.vx>500);
  const shove=e.knock;
  H.update(s,p,true,dt,mute,b);
  b.damageRock(e,1,1,0,sound,e,0,{kind:'crush',nz:0});
  assert.equal(e.knock,shove);assert.equal(e.knock.age,dt);
});
test('C has a straight sustained stream and no committed burst',()=>{
  const {b,tick}=fixture('C');
  tick(34);assert.equal(b.pellets.length,4);
  assert.ok(b.pellets.every(v=>v.vy===0&&v.vz===0));
  tick(15,false);assert.equal(b.pellets.length,4);
});
test('D fans out close and retrieves distant material only during its pickup window',()=>{
  const {b,p,tick}=fixture('D');
  const put=()=>b.fragments.push({x:242,y:0,z:0,vx:0,vy:0,vz:0,type:4});
  put();tick(10,false);assert.equal(b.fragments[0].x,242);
  b.fire(p,mute);assert.equal(b.pellets.length,9);
  assert.ok(b.pellets[0].vy<0&&b.pellets[8].vy>0);
  tick(40,false);assert.equal(b.cargo['합금'],1);assert.equal(b.pellets.length,0);
  tick(40,false);put();tick(20,false);assert.equal(b.fragments[0].x,242);
});
test('all three replacement bodies have finite mesh data and distinct spans',()=>{
  const spans=new Set();
  for(const id of ['A','B','D']){
    const mesh=M.get(id),vertices=mesh.flatMap(f=>f.p);
    assert.ok(vertices.length>500);
    assert.ok(mesh.every(f=>[...f.p,...(f.normals||[])].flat().every(Number.isFinite)));
    spans.add(Math.max(...vertices.map(v=>v[1])));
  }
  assert.equal(spans.size,3);
});
test('leader, flanker and zone controller produce different threats, delayed zone can be escaped',()=>{
  const {p,b}=fixture('C'),s=b.sortie;p.x=2800;
  H.update(s,p,true,dt,mute);
  for(const e of s.enemies){e.timer=.01;e.lock={x:p.x,y:p.y,z:0}}
  H.update(s,p,true,dt,mute);
  assert.equal(s.bolts.filter(v=>v.fan).length,3);
  assert.equal(s.bolts.filter(v=>!v.fan).length,1);
  assert.equal(s.zones.length,1);assert.equal(p.hull,100);
  s.bolts=[];s.enemies=[];const alt=JSON.parse(JSON.stringify(s)),moving={...p,y:155};
  for(let n=0;n<68;n++){H.update(s,p,true,dt,mute);H.update(alt,moving,true,dt,mute)}
  assert.equal(p.hull,89);assert.equal(moving.hull,100);
});

// Refit shots are tested through the same tick, trace and damage calls as flight.
function rangeSetup(id,coords,max=true){
  const f=formation(id),{p,b}=f;
  b.maxFit=max;
  b.sortie.enemies=b.sortie.enemies.slice(0,coords.length);
  coords.forEach(([x,y],i)=>Object.assign(b.sortie.enemies[i],{x:p.x+x,y,z:0,r:16,hp:80}));
  return {...f,targets:b.sortie.enemies};
}
test('A keeps the better flagship opening through recall and rewards fast passes only on flagships',()=>{
  for(const [role,speed,atMark,atBurst,want] of [
    [4,550,2.15,.36,8*2.15],[4,550,.36,2.15,8*2.15],
    [4,550,.36,.36,8*.36],[4,310,1,1,3],[3,550,1,1,5]
  ]){
    const {b,p,targets:[e]}=rangeSetup('A',[[0,104]],false);
    Object.assign(e,{role,design:'A',defense:{open:atMark>1,factor:atMark}});
    p.vx=speed;C.ignite(b);C.flyby(b,{...p,x:p.x-6},p,mute);
    assert.ok(e.cut);const hp=e.hp;
    assert.ok(C.trigger(b,mute));
    Object.assign(e,JSON.parse(JSON.stringify(e)),{defense:{factor:atBurst}});
    for(let i=0;i<8;i++)C.tick(b,p,false,dt,mute);
    assert.ok(Math.abs(hp-e.hp-want)<1e-6);
    assert.equal(e.cut,undefined);
  }
});
test('A leaves a delayed crosscut and equip clears pending follow-ups',()=>{
  const {b,p,targets:[e]}=rangeSetup('A',[[0,104]]);
  C.ignite(b);p.vx=550;
  C.flyby(b,{...p,x:p.x-6},p,mute);
  const hp=e.hp;
  for(let i=0;i<8;i++)C.tick(b,p,false,dt,mute);
  assert.equal(e.hp,hp);
  for(let i=0;i<4;i++)C.tick(b,p,false,dt,mute);
  assert.equal(e.hp,hp-1);
  C.equip(b,'B');assert.equal(b.signatures.length,0);
});
test('B can relay outside its cone once but the path between targets must be clear',()=>{
  for(const covered of [false,true]){
    const {p,b,targets:[first,other]}=rangeSetup('B',[[220,0],[-45,175]]);
    if(covered)b.addRock(p.x+88,88,24,3,0);
    for(let j=0;j<18;j++)C.tick(b,p,true,dt,mute);
    assert.equal(first.hp,78);
    assert.equal(other.hp,covered?80:79);
    assert.equal(b.signatures.some(f=>f.type==='link'),!covered);
  }
});
test('C spreads its two extra beams out to each flank, without stacking on the main target',()=>{
  const {p,b,targets:[center,l,r]}=rangeSetup('C',[[275,0],[251,-140],[251,140]]);
  b.cap=3;b.fire(p,mute);
  for(let j=0;j<51;j++)C.tick(b,p,false,dt,mute);
  assert.equal(center.hp,68);assert.ok(l.hp<80&&r.hp<80);
});
test('D pulls inward even in the extended fringe and turns the outside shots back in',()=>{
  const {p,b,targets:[e]}=rangeSetup('D',[[480,0]]);
  C.activate(b,p);C.systems(b,dt);assert.ok(e.vx<0);
  b.fire(p,mute);const outer=b.pellets.at(-1);assert.ok(outer.vy>0);
  for(let i=0;i<23;i++)b.advancePellets(dt,mute);
  assert.ok(outer.vy<0);
});
test('F collapses a second time after half a second and G follows with a second pair only at speed',()=>{
  const {p,b,targets:[e]}=rangeSetup('F',[[200,0]]);
  b.fire(p,mute);b.advancePellets(.31,mute);
  const hp=e.hp;
  for(let j=0;j<27;j++)C.tick(b,p,false,dt,mute);
  assert.equal(e.hp,hp);
  for(let j=0;j<6;j++)C.tick(b,p,false,dt,mute);
  assert.equal(e.hp,hp-1);
  for(const speed of [0,180]){
    const {b,p}=rangeSetup('G',[]);p.vx=speed;b.fire(p,mute);
    for(let i=0;i<8;i++)C.tick(b,p,false,dt,mute);
    assert.equal(b.pellets.length,speed?4:2);
  }
});
test('H continues past only the first interceptor, never through debris',()=>{
  for(const cover of [false,true]){
    const {p,b,targets:[a,z,third]}=rangeSetup('H',[[400,15],[610,15],[710,15]]);
    if(cover)b.addRock(p.x+500,15,22,3,0);
    b.fire(p,mute);b.advancePellets(.25,mute);
    assert.equal(a.hp,72);assert.equal(z.hp,cover?80:75);assert.equal(third.hp,80);
    assert.ok(b.signatures[0].x<=p.x+(cover?500:610));
  }
});
test('I returns only unspent waves and J changes direction mid-flight',()=>{
  for(const id of ['I','J']){
    const {p,b}=rangeSetup(id,[]);
    b.fire(p,mute);const first=b.pellets[0],vy=first.vy;
    for(let i=0;i<(id==='I'?42:19);i++)b.advancePellets(dt,mute);
    if(id==='I')assert.ok(first.inward&&first.vx<0);
    else assert.ok(first.vy*vy<0);
    for(let i=0;i<60;i++)b.advancePellets(dt,mute);
    assert.equal(b.pellets.length,0);
  }
});
test('K bursts on beat three and L distributes its swarm across reachable enemies',()=>{
  const {p,b,targets:[a,z]}=rangeSetup('K',[[212,0],[215,76]]);
  b.fire(p,mute);
  for(let i=0;i<35;i++){
    b.advancePellets(dt,mute);C.tick(b,p,false,dt,mute);
    if(i<20)assert.equal(z.hp,80);
  }
  assert.equal(a.hp,73);assert.equal(z.hp,79);
  const l=rangeSetup('L',[[320,110],[320,-110]]);
  l.b.fire(l.p,mute);
  for(let i=0;i<15;i++)l.b.advancePellets(dt,mute);
  assert.equal(new Set(l.b.pellets.map(v=>v.seek)).size,2);
});
test('final H rechecks cover at the second barrel and cannot fire backwards',()=>{
  for(const mode of ['open','blocked','turned','stock']){
    const {p,b,targets:[e]}=rangeSetup('H',[[400,15]],mode!=='stock');
    b.fire(p,mute);b.advancePellets(.25,mute);
    const hp=e.hp;
    if(mode==='blocked')b.addRock(p.x+165,-6,26,0);
    if(mode==='turned')p.a=Math.PI;
    for(let i=0;i<8;i++)C.tick(b,p,false,dt,mute);
    assert.equal(e.hp,hp);
    C.tick(b,p,false,dt,mute);
    assert.equal(e.hp,mode==='open'?hp-4:hp,mode);
  }
});
test('final K plants one delayed blast on a complete burst and respects cover',()=>{
  for(const blocked of [true,false]){
    const {p,b,targets:[e,near]}=rangeSetup('K',[[212,0],[212,126]]);
    b.fire(p,mute);
    for(let i=0;i<35;i++){b.advancePellets(dt,mute);C.tick(b,p,false,dt,mute)}
    const hp=near.hp;
    assert.equal(b.signatures.filter(f=>f.type==='charge').length,1);
    if(blocked)b.addRock(e.x,63,18,0);
    b.signatures=JSON.parse(JSON.stringify(b.signatures));
    for(let i=0;i<15;i++)C.tick(b,p,false,dt,mute);
    assert.equal(e.hp,69);assert.equal(near.hp,blocked?hp:hp-2);
    assert.equal(b.signatures.filter(f=>f.type==='eruption').length,1);
  }
  const {b,targets:[e]}=rangeSetup('K',[[212,0]]);
  C.contact(b,{...e,kind:'K',sequence:5,beat:3,power:1,a:0},e,mute);
  assert.ok(!b.signatures.some(f=>f.type==='charge'));
});
test('final L commits the fan only to a cruiser inside the clear firing line, then reacquires',()=>{
  for(const mode of ['aimed','off-axis','blocked','stock','flagship']){
    const {p,b,targets:[e,wing]}=rangeSetup('L',[[340,mode==='off-axis'?96:0],[275,-145]],mode!=='stock');
    e.role=mode==='flagship'?4:3;e.r=60;
    if(mode==='blocked')b.addRock(p.x+190,0,24,0);
    b.fire(p,mute);
    assert.equal(b.pellets.filter(v=>v.focusId!=null).length,mode==='aimed'?6:0,mode);
    if(mode!=='aimed')continue;
    for(let i=0;i<10;i++)b.advancePellets(dt,mute);
    assert.equal(b.pellets.length,6);
    assert.ok(b.pellets.every(v=>v.guided&&v.seek===e.id));
    b.sortie.enemies=[wing];b.advancePellets(dt,mute);
    assert.ok(b.pellets.every(v=>v.focusId==null&&v.seek===wing.id));
  }
});
