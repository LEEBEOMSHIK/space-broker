const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const code=['navigation','ship-modules','flight-craft','debris','hybrid','route-survey','slo-route']
  .map(name=>fs.readFileSync(require.resolve('../'+name+'.js'),'utf8')).join('\n');
const {R,H,B,F,S}=vm.runInNewContext(code+';({R:SloRoute,H:HybridFlight,B:DebrisField,F:FlightCraft,S:RouteSurvey})');
const {lesson}=vm.runInNewContext(fs.readFileSync(require.resolve('../route-chart.js'),'utf8')+';RouteChart');
const silent=()=>{};
function fixture(random=()=>0){
  const r=R.create(random),b=new B(),p={x:0,y:85,z:0,a:0,pitch:0,hull:50,vx:0,vy:0,vz:0};
  b.fireModes={};F.equip(b,'C');
  const samples=[];
  function step(){
    R.advance(r,b,p,1/60,n=>{
      const reading=S.measure(S.sites[n-1],p,b.rocks);
      if(reading)samples.push(reading);
      return !!reading;
    },(foes,boss)=>H.patrol(b.sortie,p,b.rocks,foes,boss));
  }
  function clear(id){
    assert.ok(R.choose(r,id));
    assert.equal(R.choose(r,id),false);
    b.sortie={...H.start(),channel:true,encounter:'inbound'};
    const o=r.graph[id];
    p.x=o.x;p.y=o.y;
    step();
    if(o.foes.length){
      assert.equal(r.mode,'fight');
      assert.equal(b.sortie.enemies.length,o.foes.length);
      assert.equal(R.grant(r,b,p),false);
      for(const e of b.sortie.enemies.slice()){
        if(e.role===4){
          assert.equal(e.design,r.boss);assert.equal(e.hp,210);
          b.damageRock(e,e.hp,1,0,silent);
          assert.ok(e.hp>0);assert.equal(R.grant(r,b,p),false);
          // Resolve the opening volley before the route fixture clears the hull.
          b.damageRock(e,10000,1,0,silent);
          assert.ok(e.hp>0);
          for(let tick=0;tick<120&&!e.openerFired;tick++)H.update(b.sortie,p,false,1/60,silent,b);
          assert.ok(e.openerFired);
          b.damageRock(e,10000,1,0,silent);
        }else b.damageRock(e,e.hp,1,0,silent);
      }
      step();
    }
    assert.equal(r.mode,'exit');assert.equal(b.sortie.mode,'free');
    assert.equal(r.rewards.at(-1),r.pool[id]);
    assert.equal(R.grant(r,b,p),false);
  }
  function visit(id){
    clear(id);
    p.x=r.exit.x;p.y=r.exit.y;step();
    assert.equal(r.exit,null);
    assert.equal(r.mode,'map');assert.equal(R.grant(r,b,p),false);
  }
  return {r,b,p,step,visit,clear,samples};
}
test('overhead gate avoids elevated rocks projected onto the exit and approach lane',()=>{
  function locate(rock,flat){
    const {r,b,p}=fixture();
    const node=r.graph.dock;
    Object.assign(p,{x:node.x,y:node.y});
    b.sortie={mode:'route',overhead:flat,kills:0};b.rocks=rock?[rock]:[];
    r.target='dock';r.mode='travel';
    assert.ok(R.grant(r,b,p));
    return r.exit;
  }
  const open=locate(null,true),rock={x:open.x,y:open.y,z:165,r:48,vx:-5,vy:0};
  assert.deepEqual(locate(rock,false),open);
  const other=locate(rock,true);
  assert.ok(Math.hypot(other.x-rock.x,other.y-rock.y)>other.radius+rock.r+32);
});
test('first flight waits for a real obstacle ahead, then interceptors at the survey',()=>{
  const {r,b,p,step}=fixture();
  b.sortie={...H.start(),channel:true,encounter:'inbound'};
  assert.ok(R.choose(r,'belt'));
  b.rocks=[{x:99,y:p.y,r:27}];
  assert.equal(lesson(r,b,p),undefined);
  p.x=320;p.vx=160;
  b.rocks.push({x:360,y:p.y+360,r:32});
  assert.equal(lesson(r,b,p),undefined);
  b.rocks.push({x:570,y:p.y,r:10});
  assert.equal(lesson(r,b,p),'debris');
  p.x=r.graph.belt.x;p.y=r.graph.belt.y;
  step();
  assert.equal(lesson(r,b,p),'contact');
  assert.equal(r.rewards.length,0);
  p.hull=0;
  assert.equal(lesson(r,b,p),undefined);
});
test('wait for the first reward animation and never teach a gate that was already crossed',()=>{
  const {r,b,p,clear,step}=fixture();
  clear('relay');
  assert.equal(lesson(r,b,p),undefined);
  b.sortie.after=1;
  assert.equal(lesson(r,b,p),'gate');
  p.x=r.exit.x;p.y=r.exit.y;step();
  assert.equal(lesson(r,b,p),undefined);
  clear(R.current(r).next[0]);
  b.sortie.after=0;
  assert.equal(lesson(r,b,p),undefined);
});
test('rewards apply before entry, but only crossing the visible gate unlocks the chart',()=>{
  const {r,b,p,clear,step}=fixture();
  p.vx=140;
  clear('belt');
  const {x,y,radius}=r.exit;
  assert.ok(b.routePower>0);
  assert.ok(Math.hypot(x-p.x,y-p.y)>radius*2);
  assert.ok(x<p.x||Math.abs(y-p.y)>radius);
  b.sortie.after=0;
  for(let i=0;i<600;i++){p.x+=p.vx/60;step()}
  assert.equal(r.mode,'exit');assert.equal(r.exit.x,x);assert.equal(r.exit.y,y);
  assert.equal(R.choose(r,'dock'),false);
  p.x=x+radius+1;p.y=y;step();assert.equal(r.mode,'exit');
  p.x=x+radius-1;p.z=55;step();assert.equal(r.mode,'map');
  assert.equal(r.rewards.length,1);assert.equal(r.kills,4);
  assert.ok(R.choose(r,'dock'));
});
test('destruction during free flight takes priority over opening the route picker',()=>{
  const {r,p,step,clear}=fixture();clear('relay');
  p.x=r.exit.x;p.y=r.exit.y;p.hull=0;step();
  assert.equal(r.mode,'lost');assert.equal(r.exit,null);
  assert.equal(R.choose(r,'jet'),false);
});
test('sensor reveals two connected hops only, the ship cannot skip or double back',()=>{
  const {r,visit}=fixture();
  assert.equal(R.choose(r,'gate'),false);
  assert.ok(!R.visible(r).revealed.has('dock'));
  visit('relay');
  const {reachable,revealed}=R.visible(r);
  assert.ok(revealed.has('forge')&&revealed.has('convoy')&&!revealed.has('gate'));
  assert.ok(!reachable.has('array')&&!reachable.has('belt'));
  assert.ok(!R.choose(r,'port')&&!R.choose(r,'array')&&!R.choose(r,'convoy'));
  visit('jet');
  assert.ok(!R.choose(r,'forge'));
});
test('armor and missiles always occupy opposite stops',()=>{
  const left=R.create(()=>.1),right=R.create(()=>.9);
  assert.deepEqual([left.pool.convoy,left.pool.forge],['salvo','armor']);
  assert.deepEqual([right.pool.convoy,right.pool.forge],['armor','salvo']);
  assert.deepEqual({...left.pool,convoy:'armor',forge:'salvo'},{...right.pool});
});
test('all routes of the shortest reference chart collect both surveys and lead to Slo',()=>{
  const {graph}=R.create(()=>0);let paths=0;
  function walk(id,path){
    if(id!=='slo'){
      for(const next of graph[id].next)walk(next,[...path,id]);
      return;
    }
    const {r,b,visit,samples}=fixture();
    for(const sector of path.slice(1))visit(sector);
    assert.equal(samples.length,2);
    assert.equal(r.rewards.length,7);
    assert.equal(r.rewards.at(-1),'report');
    assert.ok(b.sortie.total===1&&R.choose(r,'slo'));
    assert.equal(r.mode,'approach');
    paths++;
  }
  walk('port',[]);
  assert.equal(paths,24);
});
test('the blockade opens two lanes and two caches, and the last gate requires the flagship',()=>{
  for(const [lane,stop] of [['wreck','rack'],['lee','cache']]){
    const {r,b,p,visit}=fixture();
    for(const id of ['belt','array','forge','gate'])visit(id);
    assert.equal(r.kills,16);assert.equal(r.pool.gate,'seal');
    assert.ok(!R.choose(r,'flag')&&!R.choose(r,'slo'));
    visit(lane);p.hull=42;visit(stop);
    assert.equal(r.streak,3);assert.equal(r.level,3);
    assert.equal(p.hull,stop==='cache'?82:42);
    assert.equal(b.routePower,lane==='wreck'?1.8:1.05);
    assert.equal(b.routeGuard,lane==='lee'?.37:.27);
    assert.ok(!R.choose(r,'slo'));
    visit('flag');assert.equal(r.kills,17);
    assert.ok(R.choose(r,'slo'));
  }
});
test('only the passage flagship disperses simultaneous hits and scales with its contract',()=>{
  const s={...H.start(),encounter:'inbound',rules:{hp:1.1,armor:1.25}};
  H.patrol(s,{x:0,y:0,z:0,a:0},[],[4]);
  const e=s.enemies[0];
  assert.equal(s.total,1);assert.equal(e.hp,289);
  assert.equal(H.flagshipDamage(e,30),30);
  assert.equal(H.flagshipDamage(e,10),.8);
  e.age+=1;assert.equal(H.flagshipDamage(e,13),13);
  assert.equal(H.flagshipDamage({design:'B'},50),50);
});
test('sector rewards modify the next encounter and survive the flight',()=>{
  const {r,b,p,visit}=fixture();
  visit('belt');assert.ok(!R.visible(r).revealed.has('forge'));
  const foe={drone:true,hp:50,role:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,r:26};
  b.damageRock(foe,10,1,0,silent);assert.equal(foe.hp,35.5);
  assert.equal(p.hull,65);assert.equal(r.level,1);
  visit('array');assert.ok(b.auxLaser&&b.fireModes.laser);
  assert.equal(p.hull,95);assert.equal(r.level,2);
  const damage=F.damage(b,20);visit('forge');
  assert.equal(p.hull,100);assert.equal(r.lastGain.healed,5);assert.ok(F.damage(b,20)<damage);
  assert.equal(b.routeGuard,.27);assert.equal(b.routePower,1.05);
  p.hull=55;visit('gate');
  assert.equal(p.hull,75);assert.equal(r.level,3);assert.equal(b.routeGuard,.27);
  const other=fixture();other.visit('relay');other.visit('dock');
  assert.equal(other.p.hull,100);assert.equal(other.r.level,1);
  other.p.hull=65;other.visit('convoy');assert.ok(other.b.fireModes.missile);
  assert.equal(other.p.hull,80);assert.equal(other.r.level,2);
  assert.equal(other.b.routePower,.2);assert.equal(other.b.routeGuard,.2);
  assert.ok(other.b.launch(other.p,{x:other.p.x+240,y:other.p.y,z:0},silent));
  assert.equal(other.b.missileReload,2);
  const fast=fixture(),drive={limit:200,accel:160},before=F.drive(fast.b,drive);
  fast.visit('relay');fast.visit('jet');
  assert.equal(fast.p.hull,95);assert.equal(fast.r.level,2);
  assert.ok(F.drive(fast.b,drive).limit>before.limit);
});
test('only consecutive victories earn the extra upgrade and docking breaks the chain',()=>{
  for(const [first,next,last] of [['relay','jet','convoy'],['belt','array','forge']]){
    const {r,b,p,visit}=fixture();
    const amp=first==='belt'?35:0;
    visit(first);
    assert.equal(r.streak,1);
    assert.equal(R.reward(r,next).bonusPower,20);
    assert.equal(R.reward(r,'dock').streak,0);
    assert.equal(r.streak,1);
    visit(next);
    assert.equal(r.streak,2);assert.equal(b.routePower,(40+amp)/100);
    assert.equal(b.routeGuard,.18);
    visit(last);
    assert.equal(r.streak,3);assert.equal(b.routePower,(70+amp)/100);
    assert.equal(b.routeGuard,.27);
    assert.equal(F.damage(b,100),Math.round(100*.73*(b.routeArmor?75:100)/F.frame(b).armor));
    assert.ok(!R.grant(r,b,p));visit('gate');
    assert.equal(r.streak,3);assert.equal(b.routePower,(70+amp)/100);
    const safe=fixture();
    safe.visit(first);assert.equal(R.reward(safe.r,'dock').guard,15);
    safe.visit('dock');assert.equal(safe.b.routeGuard,.15);
    assert.equal(safe.r.streak,0);assert.equal(safe.r.level,1);
    safe.visit(last);safe.visit('gate');
    assert.equal(safe.r.streak,1);assert.equal(safe.b.routeGuard,.2);
    assert.equal(safe.b.routePower,(20+amp)/100);
  }
});
test('dock banks a guaranteed kit plus capped surplus, used once at 60 hull without reviving a wreck',()=>{
  assert.equal(R.dock.kit+R.dock.surplus,100-R.dock.threshold);
  for(const [hull,stored] of [[8,25],[50,25],[57,32],[85,40],[100,40]]){
    const {r,p,step,visit,clear}=fixture();
    visit('relay');p.hull=hull;clear('dock');
    assert.equal(r.reserve,stored);assert.equal(p.hull,Math.min(hull+50,100));
    p.hull=61;step();assert.equal(p.hull,61);
    p.hull=60;step();assert.equal(p.hull,60+stored);assert.equal(r.reserve,0);
    p.hull=44;step();assert.equal(p.hull,44);
  }
  const {r,p,step,visit,clear}=fixture();
  visit('relay');p.hull=100;clear('dock');p.hull=0;step();
  assert.equal(r.mode,'lost');assert.equal(p.hull,0);
});
test('preview is inert, matches the earned upgrades and does not change formations',()=>{
  for(const [path,count] of [
    [['relay','dock','convoy','gate'],12],[['belt','array','forge','gate'],16],
    [['relay','jet','convoy','gate'],16],[['belt','dock','forge','gate'],12],
    [['belt','dock','convoy','gate'],13],[['relay','dock','forge','gate'],11]
  ]){
    const {r,b,visit}=fixture();
    const base=F.damage(b,100);
    for(const id of path){
      const prev=JSON.stringify(r),gain=R.reward(r,id);
      assert.equal(JSON.stringify(r),prev);
      visit(id);
      assert.equal(b.routePower,gain.power/100);assert.equal(b.routeGuard,gain.guard/100);
      assert.equal(r.level,gain.level);
    }
    assert.equal(r.kills,count);assert.ok(F.damage(b,100)<base);
    const fresh=fixture();assert.equal(F.damage(fresh.b,100),base);
    assert.equal(fresh.r.level,0);assert.equal(fresh.r.reserve,0);
  }
});
test('destroyed hull cannot collect rewards or continue to Slo',()=>{
  const {r,b,p,step}=fixture();
  R.choose(r,'belt');p.hull=0;step();
  assert.equal(r.mode,'lost');assert.ok(!R.grant(r,b,p));assert.equal(r.rewards.length,0);
  assert.ok(!R.choose(r,'relay'));
});

test('random charts have no dead ends, orphaned stops, skips or unreachable survey sites',()=>{
  let state=6317;
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const variants=new Set(),orders=new Set(),counts={A:0,B:0,C:0};
  const original=R.create(random),snapshot=JSON.stringify(original);
  for(let i=0;i<1200;i++){
    const r=R.create(random),{graph,total,boss}=r;
    counts[boss]++;
    assert.ok(total>=7&&total<=10);
    variants.add(total+boss);
    orders.add(Object.values(graph).map(o=>o.next.join('-')).join('/'));
    const reached=new Set(['port']);
    for(const id of reached){
      const o=graph[id];
      if(id==='slo'){assert.equal(o.depth,total+1);assert.equal(o.next.length,0);continue}
      assert.ok(o.next.length>=1&&o.next.length<=2);
      if(id!=='port')assert.ok(r.pool[id]);
      if(o.depth===1||o.depth===2)assert.ok(S.measure(S.sites[o.depth-1],{...o,z:0},[]));
      for(const dest of o.next){
        const next=graph[dest];
        assert.equal(next.depth,o.depth+1);
        assert.ok(next.x>o.x);
        if(dest==='slo')assert.equal(id,'flag');
        if(next.depth===4)assert.equal(dest,'gate');
        if(next.depth===total)assert.equal(dest,'flag');
        reached.add(dest);
      }
    }
    assert.equal(reached.size,Object.keys(graph).length);
    assert.ok(reached.has('dock')&&reached.has('slo'));
    assert.equal(graph.gate.foes.filter(f=>f===3).length,1);
    assert.equal(graph.flag.foes.join(','),'4');
  }
  assert.equal(variants.size,12);
  assert.ok(orders.size>300);
  assert.ok(Object.values(counts).every(n=>n>320&&n<480));
  assert.equal(JSON.stringify(original),snapshot);
});
test('route bosses inherit the selected design and the observatory retains its critical phase',()=>{
  for(const boss of ['A','B','C']){
    const s={...H.start(),encounter:'inbound'};
    H.patrol(s,{x:0,y:0,z:0,a:0},[],[4],boss);
    const e=s.enemies[0];
    assert.equal(e.design,boss);
    assert.equal(e.hp,210);
    assert.equal(Boolean(e.plate),boss!=='C');
    if(boss==='C'){
      e.hp=10;
      assert.equal(H.flagshipDamage(e,99),0);
      e.coreOpen=true;
      assert.ok(H.flagshipDamage(e,99)>10);
    }
  }
});
test('new inner stops grant their effects once and do not inflate the first three levels',()=>{
  for(const route of [['merchant','signal','haven'],['elite','raiders','storm']]){
    let draw=0;
    const {r,b,visit,p}=fixture(()=>++draw===2?.8:0);
    for(let i=0;i<4;i++)visit(R.current(r).next[0]);
    const {level,streak}=r,power=b.routePower,guard=b.routeGuard;
    const selected=[];
    while(!R.current(r).next.includes('flag')){
      const next=R.current(r).next;
      const id=next.find(x=>route.includes(x))||next[0];
      const gain=R.reward(r,id);
      if(id==='merchant')p.hull=30;
      visit(id);
      if(id==='merchant')assert.equal(p.hull,85);
      if(route.includes(id))selected.push(id);
      assert.equal(r.level,level);assert.equal(r.streak,streak);
      assert.equal(b.routePower,gain.power/100);
      assert.equal(b.routeGuard,gain.guard/100);
    }
    assert.equal(selected.length,3);
    assert.ok(b.routePower>=power-.1&&b.routeGuard>=guard);
    if(selected.includes('signal'))assert.ok(r.range>=3);
  }
});

test('a fast pass across the exit counts, a parallel flyby does not',()=>{
  const r=R.create(()=>0),p={x:130,y:78,hull:60};
  Object.assign(r,{mode:'exit',exit:{x:0,y:0,radius:76}});
  R.advance(r,{},p,.05,silent,silent,{x:-130,y:78});
  assert.equal(r.mode,'exit');
  R.advance(r,{},p,.05,silent,silent,{x:-130,y:0});
  assert.equal(r.mode,'map');
  assert.equal(r.exit,null);
});
