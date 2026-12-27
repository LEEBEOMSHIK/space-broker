const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=['world-assets','field-environment','surveyor','field-kit','gear-hud','planet','crawler','gas-forms','bank-signals','bank-events','bank-practice','bank-fx','bank-swarm','gas-defense','field-crew','field-run','voyage','slo-patrol'].map(n=>fs.readFileSync(require.resolve('../'+n+'.js'),'utf8')).join('\n');
const {game,crew,run,events,voyage,signals,arts,fx,patrol}=vm.runInNewContext(src+';({game:GasDefense,crew:FieldCrew,arts:CrewArts,run:FieldRun,events:BankEvents,voyage:Voyage,signals:BankSignals,fx:BankFx,patrol:SloPatrol})',{Image:class{},SceneGraphics:null,structuredClone});
function setup(major,minor,positions=[2,3,4]){
  const b=game.start(6);
  assert.ok(crew.equip(b,{major,minor}));game.begin(b);
  b.swarm.next=1e6;b.g.facing=0;b.p.x=20;b.p.y=12;
  for(const x of positions){
    game.spawn(b,'brine',0);
    Object.assign(b.enemies.at(-1),{x:20+x,y:12,small:true,hp:1,age:2,wait:99});
  }
  return b;
}
const idle={forward:0,side:0,run:false,fire:false};
test('without a target, each major already traces a different hammer path and emits its own pulse groups',()=>{
  const paths=new Set(),patterns=new Set(),dt=1/120;
  const groups={rush:[3],gun:[1],bot:[1,1,1],matter:[2,1],well:[1],life:[1,1],wall:[5],time:[1,1]};
  for(const id of crew.ids){
    const fresh=()=>setup(id,id==='bot'?'well':'bot',[]);
    const b=fresh(),path=[];
    b.kit.meleeId='gravity';
    let contacts=0;
    b.onGear=name=>{if(name==='crush')contacts++};
    game.tick(b,{...idle,melee:true},dt);
    const swing=b.swarm.sweep;
    for(let i=1;i<=180;i++){
      game.tick(b,idle,dt);
      if([.25,.38,.52,.68].map(t=>Math.round(t*swing.duration/dt)).includes(i)){
        const {x,y,z}=swing.trail.at(-1);
        assert.ok([x,y,z].every(Number.isFinite));
        path.push(...[x,y,z].map(n=>n.toFixed(1)));
      }
    }
    assert.equal(path.length,12);
    assert.equal(contacts,['bot','time'].includes(id)?2:1,id);
    paths.add(path.join());
    const r=fresh(),ammo=r.kit.ammo,seen=new Set(),events=[];
    for(let i=0;i<=36;i++){
      game.tick(r,i?idle:{...idle,fire:true},dt);
      const angles=[];
      for(const ray of r.swarm.bolts)if(!seen.has(ray)){
        seen.add(ray);angles.push(ray.yaw);
      }
      if(angles.length)events.push({i,angles});
    }
    assert.deepEqual(events.map(e=>e.angles.length),groups[id],id);
    assert.equal(events[0].i>0,id==='well');
    assert.equal(ammo-r.kit.ammo,1);
    patterns.add(JSON.stringify(events));
  }
  assert.equal(paths.size,8);
  assert.equal(patterns.size,8);
});
test('each hammer produces distinct world-space geometry, with fixed orientation and no simulation writes',()=>{
  const shapes=new Set();
  for(const id of crew.ids){
    const b=setup(id,id==='bot'?'well':'bot',[]);
    b.kit.meleeId='gravity';
    game.tick(b,{...idle,melee:true},1/120);
    for(let i=0;i<150&&!b.swarm.fields.length;i++)game.tick(b,idle,1/120);
    const zone=b.swarm.fields[0];
    assert.equal(zone.stroke,id);
    assert.equal(zone.beat,1);
    const render=()=>{
      const marks=[];
      let depth=0;
      const noop=()=>{},save=()=>depth++,restore=()=>depth--;
      const point=(...args)=>{assert.ok(args.every(Number.isFinite));marks.push(...args)};
      const ctx={save,restore,beginPath:noop,closePath:noop,moveTo:point,lineTo:point,fill:noop,translate:point,scale:point,rotate:point};
      const project=(x,y,h)=>[x*32,y*18-h*24];
      const path=pts=>pts.forEach(p=>point(...p));
      for(const t of [.08,.29,.62,.91]){
        b.time=zone.time+t*zone.life;
        fx.draw(ctx,b,project,1,path,(x,y,w,h)=>point(x,y,w,h));
      }
      assert.equal(depth,0);
      return marks;
    };
    const state=JSON.stringify(b.swarm),first=render();
    b.g.facing+=Math.PI;
    assert.deepEqual(render(),first);
    assert.equal(JSON.stringify(b.swarm),state);
    shapes.add(JSON.stringify(first));
  }
  assert.equal(shapes.size,8);
});
test('Sion covers nearby flanks, keeps a narrow tip and can follow through into a pulse',()=>{
  const b=setup('gun','life',[1,4,4]);
  b.enemies[0].y+=1.72;b.enemies[1].y+=2.25;
  const [near,wide,straight]=b.enemies;
  for(const e of b.enemies)e.attack=1;
  b.kit.meleeId='gravity';
  game.tick(b,{...idle,melee:true},1/120);
  step(b,.38);
  assert.equal(near.hp,0);assert.equal(straight.hp,0);assert.equal(wide.hp,1);
  const ammo=b.kit.ammo;
  step(b,.16);
  game.tick(b,{...idle,fire:true},1/120);
  assert.equal(b.kit.ammo,ammo-1);
});
test('saving between the three pulses preserves the volley and spends only one cell',()=>{
  const b=setup('bot','well',[]),ammo=b.kit.ammo;
  game.tick(b,{...idle,fire:true},1/120);
  const copy=game.start(6);
  voyage.resumeBattle(copy,voyage.battleSnapshot(b));
  const s=copy.swarm;
  assert.equal(s.bolts[0].volley,s.firing.volley);
  for(let i=0;i<23;i++)game.tick(copy,idle,1/120);
  assert.equal(s.firing,null);
  assert.equal(s.bolts.length,3);
  assert.equal(new Set(s.bolts.map(ray=>ray.volley)).size,1);
  assert.equal(ammo-copy.kit.ammo,1);
});
test('default melee recovery and five-shot cost reflect both major and secondary traits',()=>{
  for(const [major,minor] of [['bot','well'],['rush','well'],['gun','well'],['bot','rush'],['bot','gun'],['gun','rush']]){
    const close=setup(major,minor,[]);
    game.tick(close,{...idle,melee:true},1/60);
    const roles=[major,minor];
    assert.ok(Math.abs(close.swarm.meleeCycle-(major==='rush'?1.224*.82:minor==='rush'?1.224:1.36))<1e-6);
    const ranged=setup(major,minor,[]);
    let shots=0;
    ranged.onPulse=()=>shots++;
    const before=ranged.kit.ammo;
    for(let i=0;i<180&&shots<5;i++)game.tick(ranged,{...idle,fire:true},1/60);
    assert.equal(shots,5);
    assert.equal(before-ranged.kit.ammo,roles.includes('gun')?4:5);
    const pace=major==='gun'?.82:major==='bot'?.93:1;
    assert.ok(Math.abs(ranged.cycle-.42*pace)<1e-6);
  }
});
test('baton records the three parts of a mixed crowd independently and keeps the pass stable',()=>{
  const b=setup('rush','gun',[1.8,2.5,1,1,-.8]);
  b.enemies[1].type='quartz';
  b.enemies[2].y+=1.2;
  b.enemies[2].type='quartz';
  b.enemies[2].small=false;
  b.enemies[3].y-=1.2;
  b.enemies[3].type='quartz';
  game.tick(b,{...idle,melee:true},1/120);
  const fx=b.kit.fx;
  assert.equal(fx.variant,'baton');
  const lanes=Array.from(fx.sweepTargets);
  assert.ok(lanes[0]>lanes[1]+.16,lanes);
  assert.ok(lanes[2]>lanes[1],lanes);
  b.enemies.shift();
  for(let i=0;i<30;i++)game.tick(b,idle,1/120);
  assert.deepEqual(Array.from(fx.sweepTargets),lanes);
  const empty=setup('rush','gun',[-1,4]);
  game.tick(empty,{...idle,melee:true},1/120);
  assert.equal(empty.kit.fx.sweepTargets,undefined);
});
test('a secondary cannot replace main proficiency or speed up the contact clock',()=>{
  for(const major of crew.ids){
    const {melee,ranged}=crew.roster[major].proficiency;
    const scale=[null,1,.93,.82];
    for(const minor of crew.ids.filter(id=>id!==major)){
      const pair={major,minor};
      assert.ok(Math.abs(crew.tempo(pair,true)-scale[melee])<1e-6);
      assert.ok(Math.abs(crew.tempo(pair,false)-scale[ranged])<1e-6);
    }
  }
  for(const [major,minor,scale] of [['rush','gun',.82],['gun','rush',1]]){
    const b=setup(major,minor,[2]);
    game.tick(b,{...idle,melee:true},1/60);
    const swing=b.swarm.sweep;
    assert.equal(swing.duration,b.kit.fx.duration);
    assert.ok(Math.abs(swing.duration-.82*scale)<1e-6);
    while(b.time-swing.time<.28*swing.duration)game.tick(b,idle,1/120);
    assert.equal(swing.hits.size,0);
    while(b.time-swing.time<.70*swing.duration)game.tick(b,idle,1/120);
    assert.equal(swing.hits.size,1);
  }
});
const walk=(x,y)=>x<35&&y<20.2;
test('Sion escapes rear pressure along the open flank and fires back through the departure point',()=>{
  for(const fps of [30,60,72,120]){
    const b=setup('gun','bot',[-.5,-.8,-1]),a=arts.data(b);
    const open=(x,y)=>x>=18&&y>=7.5&&y<=12.1;
    b.kit.shield=50;
    assert.equal(arts.castSecond(b,()=>false),false);
    assert.equal(a.next,0);assert.equal(a.second,undefined);
    assert.ok(arts.castSecond(b,open));assert.equal(arts.castSecond(b,open),false);
    assert.equal(b.swarm.total,0);
    for(let i=0;i<fps*.4;i++){
      const previous=b.g.facing;
      b.time+=1/fps;arts.update(b,1/fps,open);
      assert.ok(Math.abs(b.g.facing-previous)<11/fps);
      if(a.step)assert.equal(b.swarm.total,0);
    }
    const beam=a.fx.find(m=>m.type==='refract');
    assert.ok(Math.abs(Math.atan2(beam.z.y-beam.p.y,beam.z.x-beam.p.x)-b.g.facing)<1e-6);
    assert.equal(b.kit.fx.yaw,b.g.facing);
    assert.ok(beam.p.y>b.p.y);
    assert.ok(b.p.y>=7.5&&b.p.y<8);
    assert.equal(b.swarm.total,3);assert.equal(b.kit.shield,56);
    assert.equal(a.step,null);assert.equal(b.hurt,0);
  }
});
test('Sion triple shot tracks the live heading and position between pulses',()=>{
  const b=setup('gun','bot',[2,4]);
  assert.ok(crew.cast(b,walk));
  crew.update(b,0,walk);
  b.time+=.14;b.p.x+=.5;b.g.facing=Math.PI/2;
  crew.update(b,.14,walk);
  const ray=b.swarm.crew.marks.filter(m=>m.type==='ray').at(-1);
  assert.equal(ray.x,b.p.x);
  assert.ok(Math.abs(ray.tx-ray.x)<1e-6&&ray.ty>ray.y);
});
test('Vega only earns shield from the second and third distinct repelled targets',()=>{
  for(const [count,gain] of [[1,0],[2,3],[3,6],[4,6]]){
    const b=setup('well','bot',[1,1.8,-2,2.7].slice(0,count));
    b.kit.shield=40;
    assert.ok(arts.castSecond(b,walk));
    arts.update(b,.016,walk);
    assert.equal(b.kit.shield,40+gain);
  }
});
test('Vega repels each attacker once, interrupts a regular charge and leaves the chief alone',()=>{
  const b=setup('well','bot',[1,1.8,-2,1.5,6]),a=arts.data(b);
  const [first,second,third,boss,late]=b.enemies;
  Object.assign(boss,{chief:{final:true},small:false,dash:.35});
  Object.assign(first,{type:'quartz',small:false,dash:.2,hp:5});
  second.attack=.3;b.kit.shield=40;
  assert.ok(arts.castSecond(b,walk));
  assert.equal(boss.dash,.35);assert.equal(first.dash,0);assert.equal(second.attack,0);
  assert.equal(a.repeller.count,3);assert.equal(b.kit.shield,46);
  assert.equal(first.hp,5);assert.ok(first.repulse&&third.repulse&&!late.repulse);
  const start=b.time;
  b.time=start+.34;arts.update(b,.34,walk);
  assert.ok(first.x>22);assert.equal(first.hp,2);assert.equal(third.hp,0);
  first.x=21;late.x=22;b.time=start+.65;arts.update(b,.016,walk);
  assert.equal(first.repulse,null);assert.ok(late.repulse);
  assert.equal(a.repeller.count,4);assert.equal(b.kit.shield,46);
  b.time=start+1.61;arts.update(b,.016,walk);
  assert.equal(a.repeller,null);assert.equal(arts.castSecond(b,walk),false);
});
test('the other four majors get both skills and their own ultimate, resetting cleanly between waves',()=>{
  for(const id of ['gun','bot','matter','life']){
    const b=setup(id,'rush'),a=arts.data(b),c=b.swarm.crew;
    assert.equal(arts.castUlt(b,walk),false);a.meter=100;
    assert.ok(arts.castSecond(b,walk));assert.ok(crew.cast(b,walk));
    assert.ok(arts.castUlt(b,walk));assert.ok(arts.status(b));
    assert.deepEqual(Array.from(a.casts),[1,1,1]);
    const restored=structuredClone(a);
    assert.equal(restored.ult.id,id);
    arts.finish(c);
    assert.equal(c.arts.meter,0);
    assert.equal(c.arts.ult,undefined);assert.equal(c.arts.events.length,0);
  }
  for(const id of ['gun','matter','life']){
    const b=setup(id,'rush',[-3]);
    assert.equal(arts.castSecond(b,walk),false);assert.equal(arts.data(b).next,0);
  }
});
test('Sion locks three independent free lines and hits after the warning',()=>{
  const b=setup('gun','rush',[2,4,-2]),a=arts.data(b),before=b.kit.ammo;
  a.meter=100;assert.ok(arts.castUlt(b,walk));
  b.g.facing=Math.PI;b.time+=.32;assert.ok(arts.castUlt(b,walk));arts.update(b,.016,walk);
  assert.equal(b.swarm.total,0);
  b.time+=.14;arts.update(b,.016,walk);assert.equal(b.swarm.total,2);
  b.time+=.35;arts.update(b,.016,walk);assert.equal(b.swarm.total,3);
  assert.ok(arts.castUlt(b,walk));b.time+=.4;
  assert.equal(arts.castUlt(b,walk),false);
  assert.equal(b.kit.ammo,before);
});
test('Mora redirects four ships to a beacon, then recalls them without adding another squad',()=>{
  const b=setup('bot','rush',[1,2,3,4]),a=arts.data(b);
  a.meter=100;arts.castUlt(b,walk);
  assert.equal(a.ult.ships.length,4);
  arts.castUlt(b,walk);assert.ok(arts.swarmCenter(b).x>b.p.x);
  arts.castUlt(b,walk);assert.equal(arts.swarmCenter(b),b.p);
  b.time+=.42;arts.update(b,.016,walk);
  assert.equal(a.ult.ships.length,4);assert.equal(a.ult.count,4);
  assert.equal(b.swarm.total,4);
});
test('Isol reads the pinned material, changes phase once, and expires without charging recursively',()=>{
  for(const quartz of [false,true]){
    const b=setup('matter','rush'),a=arts.data(b);
    b.enemies[0].type=quartz?'quartz':'brine';
    arts.castSecond(b,walk);a.meter=100;arts.castUlt(b,walk);
    assert.equal(a.ult.phase,quartz?'crystal':'ice');
    b.time+=.3;arts.update(b,.016,walk);
    assert.equal(b.swarm.total,quartz?3:0);
    assert.ok(arts.castUlt(b,walk));assert.equal(arts.castUlt(b,walk),false);
    assert.equal(a.ult.phase,quartz?'ice':'crystal');
    b.time+=.31;arts.update(b,.016,walk);
    assert.equal(b.swarm.total,3);assert.equal(a.meter,0);
    b.time+=6;arts.update(b,.016,walk);assert.equal(a.ult,null);
  }
});
test('both basic inputs trigger one major imprint per attack without a cast or extra ammunition',()=>{
  const names=new Set();
  for(const id of crew.ids)for(const melee of [false,true]){
    const b=setup(id,id==='bot'?'well':'bot',[1.7,2.2,2.8,3.3]);
    const c=b.swarm.crew,a=arts.data(b),ammo=b.kit.ammo;
    names.add(crew.roster[id].basic);
    b.kit.meleeId='gravity';
    game.tick(b,{...idle,melee,fire:!melee},1/60);
    // A kill can refund cells later. Check the actual trigger cost before pickups.
    assert.equal(b.kit.ammo,ammo-Number(!melee),id);
    let found;
    for(let i=0;i<90;i++){
      game.tick(b,idle,1/60);
      found??=a.fx.find(m=>m.type==='basic');
    }
    assert.equal(c.basics,1,id);
    assert.equal(found?.melee,melee,id);
    assert.deepEqual([...a.casts],[0,0,0]);
    assert.ok(b.kit.ammo>=ammo-Number(!melee),id);
  }
  assert.equal(names.size,8);
});
test('a delayed basic resolves at the impact point, ignores bosses and never replays itself',()=>{
  const b=setup('time','well',[2,2.6,3]),[first,next,boss]=b.enemies;
  boss.chief={hp:12};boss.hp=12;
  const attack={};
  arts.imprint(b,attack,first,0,true);
  arts.imprint(b,attack,next,0,true);
  first.hp=0;b.p.x=16;b.g.facing=Math.PI;
  b.time+=.42;arts.update(b,.016,walk);assert.equal(next.hp,1);
  b.time+=.02;arts.update(b,.016,walk);assert.equal(next.hp,0);
  assert.equal(boss.hp,12);assert.equal(arts.data(b).events.length,0);
  assert.equal(b.swarm.crew.basics,1);assert.equal(arts.data(b).meter,0);
});
test('Nari caps a six-target ring and connects a survivor after the hammer clears the front line',()=>{
  const b=setup('life','rush',[1,1.2,1.4,1.6,1.8,2]),c=b.swarm.crew;
  b.kit.shield=45;b.swarm.run={picks:['master']};
  crew.cast(b,walk);crew.update(b,1/60,walk);
  assert.equal(b.kit.shield,47);
  const [first,front,back]=b.enemies;
  first.hp=front.hp=back.hp=1;
  arts.imprint(b,{},first,0,true);
  first.hp=front.hp=0;b.time+=.15;arts.update(b,.01,walk);
  assert.ok(back.frostUntil>b.time);assert.equal(b.kit.shield,47);
  assert.equal(c.basics,1);
});
test('Nari transfers the host once and the circuit pulses at most once per second',()=>{
  const b=setup('life','rush',[1,2,3,4,5,6,7]),a=arts.data(b);
  b.kit.shield=50;arts.castSecond(b,walk);a.meter=100;arts.castUlt(b,walk);
  assert.equal(arts.linkList(b).length,6);
  arts.direct(b,b.enemies[0]);b.enemies[0].hp=0;arts.update(b,.016,walk);
  assert.ok(a.second.moved);assert.equal(a.second.hits,1);
  arts.direct(b,b.enemies[1]);
  assert.equal(a.second,null);assert.equal(b.kit.shield,52);
  assert.equal(a.ult.count,1);
  b.time+=1.01;arts.update(b,.016,walk);
  assert.equal(arts.linkList(b).length,0);
  game.spawn(b,'brine',8);
  const target=b.enemies.at(-1);
  Object.assign(target,{x:22,y:12,small:true,hp:1,age:2});
  assert.equal(arts.linkList(b)[0],target);
  arts.direct(b,target);
  assert.equal(a.ult.count,2);assert.equal(b.kit.shield,52); // No second host to transfer to.
});
test('binary collapse lifts small targets then launches them once, including automatic placement',()=>{
  for(const auto of [false,true]){
    const b=setup('well','bot',[1.4,3,4.9]),a=arts.data(b);
    a.meter=100;assert.ok(arts.castUlt(b,walk));
    if(auto){b.time+=2;arts.update(b,.016,walk)}
    else{b.g.facing=Math.PI;assert.ok(arts.castUlt(b,walk))}
    const end=a.ult.until;
    b.time=end-.55;arts.update(b,.016,walk);
    assert.ok(b.enemies.every(e=>e.suspended>0));
    assert.equal(b.swarm.total,0);
    b.time=end;arts.update(b,.016,walk);
    assert.equal(b.swarm.total,3);
    assert.ok(b.swarm.falling.every(e=>e.art==='binary'&&e.lift>2&&e.initialZ>0));
    assert.ok(b.enemies.every(e=>!e.suspended));
    b.time+=.4;arts.update(b,.016,walk);
    assert.equal(b.swarm.falling.length,3);
  }
});
test('a charged citadel moves outward in its original direction and hits each row once',()=>{
  for(const level of [0,3]){
    const b=setup('wall','bot',[1,4,7.9,-1]),a=arts.data(b);
    for(const e of b.enemies){e.hp=9;e.small=false}
    a.meter=100;assert.ok(arts.castUlt(b,walk));
    assert.equal(arts.block(b,signals.charge,{x:21,y:12}),false);
    for(let j=0;j<level;j++)assert.ok(arts.block(b,signals.contact,{x:21,y:12}));
    assert.equal(a.ult.level,level);
    assert.ok(arts.castUlt(b,walk));b.g.facing=Math.PI;
    const tick=dt=>{b.time+=dt;arts.update(b,.016,walk)};
    tick(.12);assert.equal(b.enemies[0].hp,9);
    tick(.11);assert.equal(b.enemies[0].hp,7-level);assert.equal(b.enemies[1].hp,9);
    tick(.38);tick(.25);
    assert.deepEqual(Array.from(b.enemies,e=>e.hp),[7-level,7-level,level?4:9,9]);
  }
});
test('Teo must turn into a flank and a miss never spends a barrier use',()=>{
 const b=setup('wall','bot',[]),a=arts.data(b);
 assert.ok(arts.castSecond(b,walk));
 const side={x:b.p.x+.25,y:b.p.y+1};
 assert.equal(arts.block(b,signals.contact,side),false);
 assert.equal(a.second.left,2);
 b.g.facing=Math.PI/2;
 assert.equal(arts.block(b,signals.contact,side),true);
 assert.equal(a.second.left,1);
 assert.equal(arts.block(b,signals.surge,{dx:0,dy:-1}),true);
 assert.equal(a.second,null);
});
test('Raon pins on contact, then launches each body when the front reaches its leg',()=>{
  const b=setup('rush','bot',[.5,4.4,8,13.7]),a=arts.data(b);
  a.meter=100;
  const cues=[];b.onCue=id=>cues.push(id);
  const advance=dt=>{b.time+=dt;arts.update(b,dt,walk)};
  for(let i=0;i<3;i++){
    assert.ok(arts.castUlt(b,walk));advance(.24);
    assert.equal(b.swarm.total,0);
  }
  assert.deepEqual(Array.from(b.enemies,e=>e.fuse.leg),[0,0,1,2]);
  advance(.33);assert.equal(b.swarm.total,0);
  advance(.02);assert.equal(b.swarm.total,1);
  advance(.49);assert.equal(b.swarm.total,2);
  advance(.60);assert.equal(b.swarm.total,3);
  advance(1);assert.equal(b.swarm.total,4);
  assert.equal(b.swarm.falling.filter(e=>e.launched&&e.lift>1).length,4);
  assert.equal(cues.filter(c=>c==='redlineFinalBreak').length,1);
  advance(2);assert.equal(a.chain,null);
});
test('Raon overlapping tracks hit once, and a timed out single dash still detonates',()=>{
  for(const count of [1,3]){
    const b=setup('rush','bot',[2]),a=arts.data(b),e=b.enemies[0];
    e.small=false;e.hp=10;a.meter=100;
    for(let i=0;i<count;i++){
      b.g.facing=i%2?Math.PI:0;
      assert.ok(arts.castUlt(b,walk));b.time+=.3;arts.update(b,.3,walk);
    }
    if(count===1){b.time+=5;arts.update(b,5,walk)}
    assert.ok(a.chain);assert.equal(e.hp,10);
    b.time+=2.5;arts.update(b,2.5,walk);
    assert.equal(e.hp,8);
  }
});
test('all eight deploy empty, retain partial charge across waves and cannot farm power while idle or casting',()=>{
  for(const id of crew.ids){
    const b=setup(id,id==='bot'?'well':'bot',[]),c=b.swarm.crew;
    const advance=seconds=>{
      for(let i=0;i<seconds*60;i++){b.time+=1/60;arts.update(b,1/60,walk)}
    };
    advance(4);
    assert.equal(arts.data(b).meter,0,id);
    assert.equal(arts.castUlt(b,walk),false,id);
    arts.credit(b,false,true);advance(1);
    const partial=arts.data(b).meter;
    assert.ok(partial>0&&partial<100);
    arts.finish(c);
    assert.equal(arts.data(b).meter,partial);
    for(let i=0;i<55;i++){arts.credit(b,false,true);advance(1)}
    assert.ok(arts.castUlt(b,walk),id);
    arts.credit(b,true,true);advance(.1);
    assert.equal(arts.data(b).meter,0,id);
  }
});
test('the four combat specialisations earn power in combat and keep cooldowns separate',()=>{
  for(const id of ['rush','time','well','wall']){
    const b=setup(id,'bot',[]),a=arts.data(b);
    assert.equal(a.meter,0);
    assert.equal(arts.castUlt(b,walk),false);
    for(let i=0;i<55;i++){
      arts.direct(b,{});
      for(let frame=0;frame<60;frame++){b.time+=1/60;arts.update(b,1/60,walk)}
    }
    assert.equal(a.meter,100);
    assert.ok(arts.castUlt(b,walk));step(b,.35);
    assert.ok(arts.castSecond(b,walk));step(b,.36);
    assert.ok(crew.cast(b,walk));step(b,7);
    assert.ok(!a.ult&&!a.second&&!a.returning&&!a.motion);
    assert.deepEqual(Array.from(a.casts),[1,1,1]);
    assert.equal(a.meter,0);
  }
});
test('three drafts keep a weapon link and both class choices across a save',()=>{
 for(const id of crew.ids)for(const hammer of [true,false]){
  let b=setup(id,'bot',[]);
  b.mode='intermission';b.kit.meleeId=hammer?'gravity':null;
  const picks=[hammer?'aftershock':'fork','master','specialize'];
  for(let i=0;i<3;i++){
   b.swarm.wave=i;
   assert.ok(run.offer(b,()=>.3));
   const opts=b.swarm.run.options;
   assert.equal(new Set(opts).size,4);assert.ok(opts.includes('sync'));
   const copy=game.start(6);voyage.resumeBattle(copy,voyage.battleSnapshot(b));b=copy;
   assert.ok(run.offer(b,()=>assert.fail('reroll')));
   assert.ok(run.select(b,opts.indexOf(picks[i])));
  }
  assert.deepEqual(Array.from(b.swarm.run.picks),picks);
 }
});
test('the final draft modifies each active skill, not its passive trait',()=>{
 for(const id of crew.ids){
  const b=setup(id,'bot',[1.5,2,2.5]),c=b.swarm.crew;
  b.swarm.run={picks:['specialize']};b.kit.shield=50;
  for(const e of b.enemies){e.hp=10;e.small=false}
  const ammo=b.kit.ammo;
  assert.ok(crew.cast(b,walk));
  const a=c.active,t=b.time;
  b.time+=.02;crew.update(b,.02,walk);
  switch(id){
   case 'rush':
    b.time=t+.24;crew.update(b,.22,walk);
    assert.equal(c.ready,t+5);break;
   case 'gun':assert.equal(b.kit.ammo,ammo-1);break;
   case 'bot':assert.equal(a.next,1.3);break;
   case 'matter':assert.ok(c.arts.events.some(e=>e.kind==='geode'));break;
   case 'well':
    b.time=t+2.01;crew.update(b,.01,walk);
    assert.ok(c.arts.events.some(e=>e.kind==='collapse'&&e.at===b.time+1));break;
   case 'life':assert.equal(b.kit.shield,52);break;
   case 'wall':assert.equal(c.charge,6);break;
   case 'time':assert.equal(a.next,.72);break;
  }
 }
});
test('hammer air swings and single contacts keep aftershock ready',()=>{
 for(const positions of [[],[2]]){
  const b=setup('rush','bot',positions);b.kit.meleeId='gravity';b.swarm.run={picks:['aftershock']};
  game.tick(b,{...idle,melee:true},1/60);step(b,.65);
  assert.ok(!b.swarm.aftershock);assert.ok(!b.swarm.run.procAt);
 }
});
test('a hammer aftershock stays at impact, hits once and respects cooldown',()=>{
 const b=setup('rush','gun',[1.5,2.2]);b.kit.meleeId='gravity';b.swarm.run={picks:['aftershock']};
 for(const e of b.enemies){e.small=false;e.hp=25;e.recover=6}
 game.tick(b,{...idle,melee:true},1/60);
 for(let i=0;i<70&&!b.swarm.aftershock;i++)step(b,1/60);
 const q=b.swarm.aftershock;assert.ok(q);
 b.p.x-=2;step(b,.44);assert.equal(b.swarm.aftershock,null);
 const echo=b.swarm.fields.find(f=>!f.stroke&&f.style==='gravity');
 assert.equal(echo.x,q.x);assert.equal(echo.y,q.y);
 step(b,1.25);game.tick(b,{...idle,melee:true},1/60);step(b,.89);
 assert.equal(b.swarm.run.procs,1);
});
test('a baton must contact two bodies to branch to two more',()=>{
 // Teo has a shove, so a damage-dealing class imprint cannot mask the arc limit.
 const b=setup('wall','bot',[1.3,2.6,4.5,5.1,5.8]);
 b.swarm.run={picks:['fork']};
 for(const e of b.enemies){e.small=false;e.recover=5}
 game.tick(b,{...idle,melee:true},1/60);step(b,.45);
 assert.equal(b.swarm.run.procs,1);assert.equal(b.swarm.total,4);
});
test('a primed well survives manual detonation and consumes its one bonus',()=>{
 const b=setup('well','bot',[]),a=arts.data(b);
 crew.cast(b,walk);step(b,.5);
 const p=b.swarm.crew.active.end;
 arts.hammer(b,p,{time:b.time,yaw:0});
 assert.ok(b.swarm.crew.active.primed);
 assert.ok(arts.castSecond(b,walk));
 assert.equal(a.events.filter(q=>q.kind==='collapse').length,1);
 arts.hammer(b,p,{time:b.time,yaw:0});
 assert.equal(a.combos,1);
});
test('Vega can begin the swing in the window and connect after it closes',()=>{
 const b=setup('well','bot',[]),a=arts.data(b);
 crew.cast(b,walk);step(b,3);
 arts.hammer(b,a.wellEnd,{time:b.time-.61,yaw:0});
 assert.equal(a.combos,1);
});
test('Teo spends charge only when a floor actually lands, without cancelling the hit',()=>{
 for(const charge of [0,6]){
  const b=setup('wall','bot',[4]),e=b.enemies[0],c=b.swarm.crew;
  c.charge=charge;b.kit.shield=0;
  Object.assign(e,{small:false,hp:38,chief:{final:true,hp:38},floor:{id:'mark',x:b.p.x,y:b.p.y,due:b.time}});
  step(b,.05);
  assert.equal(c.charge,0);assert.equal(b.impact.damage,14-charge);assert.equal(b.lastHit,'수압 분출');
 }
});
test('Navigator Teo cannot turn a weak floor hit into shield or negative damage',()=>{
  const b=setup('wall','bot',[4]),e=b.enemies[0],c=b.swarm.crew;
  patrol.start(b,'easy');
  Object.assign(b.p,{x:13,y:16.8});
  patrol.walk(b,game.begin);
  Object.assign(e,{x:17,y:16.8,small:false,hp:38,chief:{final:true,hp:38},floor:{id:'mark',x:b.p.x,y:b.p.y,due:b.time}});
  b.enemies=[e];b.swarm.chief=e;
  c.charge=6;b.kit.shield=30;
  step(b,.05);
  assert.equal(c.charge,0);
  assert.equal(b.impact.damage,0);
  assert.equal(b.kit.shield,30);
});
test('Broker and Hunter Teo keep shield strikes but reserve full recovery for manual blocks',()=>{
  for(const [difficulty,manual,gain,refund] of [['easy',false,1,5],['normal',false,0,2],['normal',true,1,5],['hard',false,0,2],['hard',true,1,5]]){
    const b=setup('wall','bot',[]),s=b.swarm,a=arts.data(b),c=s.crew;
    b.slo={difficulty};b.time=1;b.kit.shield=30;c.charge=12;
    if(manual)assert.ok(signals.guard(b));
    else s.guardUntil=b.time+.51;
    assert.equal(signals.blocked(b,signals.slam),false);
    assert.equal(a.counter,undefined);
    for(let i=0;i<2;i++){
      assert.ok(signals.blocked(b,signals.contact));
      arts.block(b,signals.contact,{x:21,y:12},true);
    }
    assert.equal(b.kit.shield,30+gain);
    if(difficulty!=='easy')assert.equal(s.manualCatch,manual);
    b.time+=.4;
    arts.hammer(b,b.p,{time:b.time,yaw:0});
    assert.equal(c.charge,6);
    assert.equal(b.kit.shield,30+gain+refund);
    assert.equal(a.combos,1);
    assert.equal(a.manualCounterUntil,undefined);
    arts.hammer(b,b.p,{time:b.time,yaw:0});
    assert.equal(b.kit.shield,30+gain+refund);
  }
});
test('Hunter shield extension neither double-credits a guard nor renews its full counter refund',()=>{
  const b=setup('wall','bot',[]),s=b.swarm,a=arts.data(b);
  b.slo={difficulty:'hard'};b.time=1;b.kit.shield=50;s.crew.charge=12;
  const catchWave=()=>{
    assert.ok(signals.blocked(b,signals.surge));
    arts.block(b,signals.surge,{dx:-1,dy:0},true);
  };
  signals.guard(b);catchWave();
  s.guardUntil=b.time+1.5;
  b.time+=.25;catchWave();
  const deadline=a.manualCounterUntil;
  b.time+=.85;catchWave();
  assert.equal(b.kit.shield,51);
  assert.equal(a.manualCounterUntil,deadline);
  assert.ok(a.counter>deadline);
  b.time=deadline+.01;
  arts.hammer(b,b.p,{time:b.time,yaw:0});
  assert.equal(b.kit.shield,53);
});
test('front guard respects attack direction and only a timely charged riposte cracks the ground',()=>{
  const b=setup('wall','bot',[]),c=b.swarm.crew,a=arts.data(b);
  assert.ok(arts.castSecond(b,walk));
  assert.equal(arts.block(b,signals.charge,{x:22,y:12}),false);
  assert.equal(arts.block(b,signals.contact,{x:19,y:12}),false);
  assert.equal(arts.block(b,signals.surge,{dx:1,dy:0}),false);
  assert.equal(arts.block(b,signals.surge,{dx:-1,dy:0}),true);
  assert.equal(arts.block(b,signals.contact,{x:21,y:12}),true);
  assert.equal(c.charge,8);
  const slam=()=>arts.hammer(b,b.p,{time:b.time,yaw:0});
  slam();assert.equal(a.combos,0);
  arts.block(b,signals.contact,{x:21,y:12},true);slam();
  assert.equal(c.charge,2);assert.equal(a.combos,1);
  c.charge=10;step(b,2.1);slam();assert.equal(a.combos,1);
  b.kit.shield=64;
  arts.block(b,signals.contact,{x:21,y:12},true);slam();
  assert.equal(b.kit.shield,69);
  slam();assert.equal(b.kit.shield,69);
});
test('hammer windows require the correct location, timing and specialisation',()=>{
  const b=setup('well','bot',[]),a=arts.data(b);
  crew.cast(b,walk);const center=b.swarm.crew.active.end;
  const slam=p=>arts.hammer(b,p,{time:b.time,yaw:0});
  slam(center);assert.equal(a.combos,0);
  step(b,1.75);slam(b.p);assert.equal(a.combos,0);
  slam(center);assert.equal(a.combos,1);
  step(b,.87);slam(center);assert.equal(a.combos,1);
  step(b,.14);slam(center);assert.equal(a.combos,1);
  const r=setup('rush','bot',[]);r.kit.meleeId='gravity';
  crew.cast(r,walk);game.tick(r,{...idle,melee:true},1/60);
  step(r,.7);assert.equal(arts.data(r).combos,1);
});
test('Lumi replays the original moving suit and hammer phase one second later even after swapping',()=>{
  const b=setup('time','bot',[]),a=arts.data(b);
  a.meter=100;assert.ok(arts.castUlt(b,walk));
  b.g.crewStep={phase:.125,feet:[{x:2}]};b.g.facing=.6;
  Object.assign(b.kit,{tool:0,meleeId:'gravity',fx:{tool:0,variant:'gravity',yaw:.42,life:.381,duration:1}});
  b.time+=.5;arts.update(b,.5,walk);
  b.g.crewStep.feet[0].x=6;b.kit.fx.life=.08;b.kit.meleeId='baton';b.p.x+=2;
  b.time+=.98;arts.update(b,.98,walk);assert.equal(arts.echoActors(b).length,0);
  b.time+=.02;arts.update(b,.02,walk);
  const [copy]=arts.echoActors(b);
  assert.equal(copy.kit.fx.variant,'gravity');assert.equal(copy.kit.meleeId,'gravity');
  assert.equal(copy.pose.crewStep.feet[0].x,2);assert.equal(copy.x,20);
  assert.equal(copy.tone,1);assert.equal(copy.yaw,.42);assert.equal(copy.kit.fx.life,.381);
  assert.ok(Math.abs(copy.t-b.time+1)<1e-8);
  b.time+=5;arts.update(b,5,walk);assert.equal(arts.echoActors(b).length,0);
});
test('anchored hammer animation hits the recorded spot on the delayed contact frame',()=>{
  const b=setup('time','bot',[]);b.kit.meleeId='gravity';crew.cast(b,walk);
  arts.hammer(b,b.p,{time:b.time,duration:1,yaw:0});b.p.x+=4;
  const cues=[];b.onCue=id=>cues.push(id);
  b.time+=.6;arts.update(b,.6,walk);
  const [swing]=arts.echoActors(b);
  assert.equal(swing.tone,2);assert.equal(swing.x,20);assert.ok(swing.kit.fx.life>.44);
  assert.equal(cues.length,0);
  b.time+=.4;arts.update(b,.4,walk);
  assert.ok(Math.abs(arts.echoActors(b)[0].kit.fx.life-.44)<1e-6);
  assert.deepEqual(cues,['echoBreak']);assert.equal(arts.data(b).events.length,0);
});
test('an anchored hammer echo stays put and a rewind stops when terrain blocks the path',()=>{
  const b=setup('time','bot',[]),a=arts.data(b);
  crew.cast(b,walk);arts.castSecond(b,walk);
  for(let i=0;i<12;i++){b.p.x+=.18;arts.update(b,1/60,walk)}
  arts.hammer(b,{x:24,y:12},{time:b.time,yaw:0});
  assert.equal(a.events.length,1);assert.ok(a.events[0].p.x<b.p.x);
  const guard=x=>x>=21;
  assert.ok(arts.castSecond(b,guard));arts.update(b,.2,guard);
  assert.ok(b.p.x>=21&&!a.returning);
  step(b,1.1);assert.equal(a.events.length,0);
  assert.equal(a.combos,1);
});
function step(b,t){for(let i=0;i<t*60;i++)game.tick(b,idle,1/60)}
test('eight fixed specialties each allow seven distinct secondaries, locked after deploy',()=>{
  const combos=new Set();
  for(const id of crew.ids)for(const minor of crew.ids)if(id!==minor){
    const b=setup(id,minor,[]);
    assert.equal(b.swarm.crew.major,id);assert.equal(b.swarm.crew.minor,minor);
    assert.equal(crew.equip(b,{major:minor,minor:id}),false);
    assert.ok(crew.cast(b,walk));assert.equal(b.swarm.crew.active.id,id);
    assert.equal(crew.cast(b,walk),false);
    combos.add(id+minor);
  }
  assert.equal(combos.size,56);
  const same=setup('bot','bot');assert.notEqual(same.swarm.crew.minor,'bot');
});
for(const id of crew.ids)test(id+' signature hits the bank pack and survives a mid-cast reload',()=>{
  let b=setup(id);b.kit.shield=50;
  assert.ok(crew.cast(b,walk));
  step(b,.1);
  const copy=game.start(6);voyage.resumeBattle(copy,voyage.battleSnapshot(b));b=copy;
  step(b,2.3);
  assert.ok(b.swarm.total>0,id+' missed every enemy');
  assert.equal(b.swarm.crew.kills,b.swarm.total);
  assert.ok(b.flashes.every(f=>!f.entry||Array.isArray(f.entry)));
  if(id==='rush')assert.ok(b.p.x>=24.9);
  if(id==='life')assert.ok(b.kit.shield>50);
  if(id==='gun')assert.equal(b.kit.ammo,57);
  assert.ok(!crew.cast(b,walk));
});
test('field evolution follows the pilot, expires on retry, and cannot replace a learned discipline',()=>{
  for(const id of crew.ids){
    const b=setup(id);b.mode='intermission';b.swarm.wave=1;
    run.offer(b);assert.equal(b.swarm.run.options[2],'master');run.select(b,2);
    b.mode='combat';assert.ok(crew.cast(b,walk));assert.ok(b.swarm.crew.active.master);
    const retry=setup(id);crew.cast(retry,walk);assert.equal(retry.swarm.crew.active.master,false);
  }
});
test('a blocked path limits the rush, an empty cell blocks the volley and a guard pays once',()=>{
  const b=setup('rush','wall');crew.cast(b,x=>x<21.5);step(b,.4);
  assert.ok(b.p.x<21.5);
  b.kit.shield=40;signals.guard(b);signals.blocked(b,signals.contact);signals.blocked(b,signals.contact);
  assert.equal(b.kit.shield,41);
  const g=setup('gun','bot');g.kit.ammo=2;assert.ok(!crew.cast(g,walk));assert.equal(g.swarm.crew.ready,0);
  crew.pickup(g,3);assert.ok(crew.cast(g,walk));assert.equal(g.kit.ammo,0);
});
test('secondary traits act independently and do not grant a second signature',()=>{
  const b=setup('time','life',[]);b.kit.durability=61;crew.cast(b,walk);
  for(let n=0;n<20;n++)crew.defeat(b,{type:'quartz'});
  assert.equal(b.kit.durability,61);assert.ok(Math.abs(b.swarm.crew.ready-9.6)<1e-6);
  for(let n=20;n<35;n++)crew.defeat(b,{type:'quartz'});
  assert.equal(b.kit.durability,62);
  const c=setup('gun','well',[]);c.drops.push({x:24,y:12,type:'brine',amount:2});
  step(c,1);assert.equal(c.bag.brine,2);
  const d=setup('bot','rush',[]);game.tick(d,{...idle,melee:true},1/60);
  assert.ok(d.swarm.meleeCycle<1.36);
});

function modded(id,tier,positions=[]){
 const b=setup('gun','bot',positions);
 events.equip(b,id);
 const rule=run.receivers[id];
 b.swarm.run={picks:tier===2?[rule.part,'sync']:['sync'],charges:{[id]:tier?run.interval(b,id)-1:0}};
 b.kit.ammo=50;
 return b;
}
test('each firearm can finish its recipe at the second draft without losing the class choices',()=>{
 for(const id of Object.keys(run.receivers)){
  const b=modded(id,0);
  b.mode='intermission';delete b.swarm.run;
  const s=b.swarm;
  for(const choice of ['sync',run.receivers[id].part,'specialize']){
   assert.ok(run.offer(b,()=>.79));
   const options=s.run.options;
   assert.equal(new Set(options).size,options.length);
   if(s.wave===1)assert.ok(options.includes('master'));
   assert.ok(run.select(b,options.indexOf(choice)),id);
   s.wave++;
  }
 }
});
test('one paid trigger charges once, regardless of fan size or delayed shots',()=>{
 const counts={pulse:[1,3,4],scatter:[5,7,7],heavy:[1,1,1],echo:[8,10,13],prism:[3,5,5],nova:[1,1,1]};
 for(const [id,sizes] of Object.entries(counts)){
  let cost;
  for(const [tier,n] of sizes.entries()){
   const b=modded(id,tier),s=b.swarm;
   game.tick(b,{...idle,fire:true},1/120);
   const rays=s.bolts;
   assert.equal(rays.length,n,id);
   assert.ok(rays.every(r=>r.volley.tier===tier&&r.volley===rays[0].volley));
   assert.equal(s.run.charges[id],tier?0:1);
   assert.equal(s.run.evolved||0,tier===2?1:0);
   cost??=50-b.kit.ammo;assert.ok(cost>0);assert.equal(b.kit.ammo,50-cost);
   if(tier===2&&id==='scatter')assert.ok(rays.every(r=>r.limit===3));
   if(tier===2&&id==='echo')assert.equal(rays.filter(r=>r.delay>.45).length,3);
  }
 }
});
test('dry fire, weapon swaps and a save preserve separate charges and the delayed rail',()=>{
 let b=modded('pulse',2);b.kit.ammo=0;
 game.tick(b,{...idle,fire:true},1/60);
 const r=b.swarm.run;
 assert.equal(r.charges.pulse,run.interval(b,'pulse')-1);
 events.equip(b,'echo');assert.equal(run.charge(b),0);assert.equal(r.charges.echo,1);
 events.equip(b,'pulse');b.kit.ammo=40;
 game.tick(b,{...idle,fire:true},1/60);
 const copy=game.start(6);voyage.resumeBattle(copy,voyage.battleSnapshot(b));b=copy;
 events.equip(b,'prism');b.g.facing=Math.PI;
 assert.equal(b.swarm.run.charges.echo,1);
 step(b,.22);
 const ray=b.swarm.bolts.find(q=>q.rail);
 assert.ok(ray&&ray.head>0&&ray.c>.99&&ray.limit===8);
 assert.equal(b.swarm.run.evolved,1);
});
test('ice and nova detonate on their own clock even after switching weapons',()=>{
 for(const id of ['prism','nova']){
  const b=modded(id,2,[3]);
  game.tick(b,{...idle,fire:true},1/60);
  step(b,.25);
  const zone=b.swarm.fields.find(z=>z.burstAt);
  assert.ok(zone,id);assert.equal(zone.r,id==='nova'?3.65:2.8);
  events.equip(b,'pulse');
  step(b,zone.burstAt-b.time+.04);
  assert.ok(!zone.burstAt);
  assert.ok(b.swarm.fields.some(z=>z!==zone&&z.style===(id==='nova'?'nova':'shatter')&&z.life===.4));
 }
});
test('only the primary gunner gets a faster pulse cycle and separate weapons keep their charge',()=>{
 for(const major of crew.ids){
  const b=setup(major,major==='gun'?'bot':'gun',[]);
  b.swarm.run={picks:['sync','pulse']};
  const n=major==='gun'?3:4;
  assert.equal(run.interval(b,'pulse'),n);
  for(let i=1;i<n;i++)assert.equal(run.charge(b),0);
  events.equip(b,'echo');
  for(let i=1;i<=3;i++)assert.equal(run.charge(b),i===3?1:0);
  events.equip(b,'pulse');
  assert.equal(run.charge(b),2);
  assert.equal(b.swarm.run.evolved,1);
 }
});
test('heavy pulse only chains to the fourth, distant target on an evolved trigger',()=>{
 for(const y of [8,12])for(const tier of [0,1,2]){
  const b=modded('heavy',tier,[3,3,3,3,3]);
  // The bank at y=12 blocks the two far links. At y=8 all four have clear sight.
  b.p.y=y;
  b.enemies.forEach((e,i)=>{e.y=y+[0,1.6,-1.6,2.9,4.7][i]});
  game.tick(b,{...idle,fire:true},1/60);
  step(b,.11);
  assert.equal(b.swarm.arcs.length,y===8?2+tier:2);
 }
});

function linkedPilot(id,gun){
 const b=setup(id,id==='bot'?'gun':'bot',[]);
 b.p.y=8;
 events.equip(b,gun);
 b.swarm.run={picks:['sync',run.receivers[gun].part],charges:{[gun]:run.interval(b,gun)-1}};
 b.kit.ammo=50;
 return b;
}
test('all 48 pilot and firearm pairs use one signature per evolved trigger',()=>{
 const shape={rush:'cut',gun:'sight',bot:'wing',matter:'freeze',well:'pull',life:'drain',wall:'push',time:'replay'};
 for(const id of crew.ids)for(const gun of Object.keys(run.receivers)){
  const b=linkedPilot(id,gun),s=b.swarm;
  assert.ok(crew.cast(b,walk));
  game.tick(b,{...idle,fire:true},1/60);
  step(b,.24); // Vega releases her first pulse after winding up for 215 ms.
  const a=s.crew.arts;
  assert.equal(s.run.links,1,id+'/'+gun);
  assert.equal(a.linkShots[0].kind,shape[id]);
  assert.ok(a.linkShots.every(q=>q.gun===gun));
  assert.ok(!a.link);
  step(b,1.1);
  assert.equal(a.linkShots.length,0);
  s.run.charges[gun]=run.interval(b,gun)-1;
  game.tick(b,{...idle,fire:true},1/60);
  assert.equal(s.run.evolved,2);
  assert.equal(s.run.links,1);
 }
});
test('skill link requires both parts and a paid shot within the six second window',()=>{
 const b=linkedPilot('gun','pulse');
 b.swarm.run.picks.pop();assert.ok(crew.cast(b,walk));
 assert.ok(!b.swarm.crew.arts.link);
 const q=linkedPilot('gun','pulse');
 assert.ok(crew.cast(q,walk));q.kit.ammo=0;
 game.tick(q,{...idle,fire:true},1/60);
 assert.equal(q.swarm.crew.arts.link.gun,'pulse');
 step(q,6);q.kit.ammo=10;
 game.tick(q,{...idle,fire:true},1/60);
 assert.equal(q.swarm.run.evolved,1);assert.ok(!q.swarm.run.links);
});
test('a weapon swap cannot borrow a link and the saved time anchor keeps its own firing lane',()=>{
 const b=linkedPilot('time','echo');
 const x=b.p.x;
 b.swarm.run.picks.push('pulse');assert.ok(crew.cast(b,walk));
 events.equip(b,'pulse');b.swarm.run.charges.pulse=3;
 game.tick(b,{...idle,fire:true},1/60);
 assert.ok(!b.swarm.run.links);step(b,.7);
 const q=game.start(6);voyage.resumeBattle(q,voyage.battleSnapshot(b));
 events.equip(q,'echo');q.p.x+=3;
 game.tick(q,{...idle,fire:true},1/60);
 assert.equal(q.swarm.run.links,1);
 const copy=game.start(6);voyage.resumeBattle(copy,voyage.battleSnapshot(q));
 const replay=copy.swarm.crew.arts.linkShots[0];
 assert.equal(replay.p.x,x);assert.equal(replay.kind,'replay');
 copy.g.facing=Math.PI;events.equip(copy,'pulse');
 step(copy,.38);assert.ok(!replay.fired);step(copy,.11);assert.ok(replay.fired);
 assert.equal(copy.swarm.run.links,1);
});
test('a linked beam only hurts a boss during recovery and resolves once per pass',()=>{
 const b=linkedPilot('gun','pulse');
 game.spawn(b,'brine',0);
 const e=b.enemies[0];
 Object.assign(e,{x:22,y:8,hp:20,age:2,chief:{hp:20,final:true},recover:0});
 crew.cast(b,walk);
 arts.linkShot(b,'pulse',0,14);
 b.time+=.16;arts.update(b,1/60,walk);
 assert.equal(e.hp,20);
 e.recover=.5;
 b.time+=.22;arts.update(b,1/60,walk);
 assert.ok(e.hp<20);assert.equal(b.swarm.run.linkHits,1);
 b.time+=.05;arts.update(b,1/60,walk);
 assert.equal(b.swarm.run.linkHits,1);
});
test('the life circuit cannot collect shield repeatedly from one surviving target',()=>{
 const b=linkedPilot('life','nova');
 game.spawn(b,'brine',0);
 Object.assign(b.enemies[0],{x:22,y:8,hp:20,age:2});
 b.kit.shield=50;
 crew.cast(b,walk);arts.linkShot(b,'nova',0,10.5);
 b.time+=.2;arts.update(b,1/60,walk);
 assert.equal(b.kit.shield,51);
 b.time+=.12;arts.update(b,1/60,walk);
 assert.equal(b.kit.shield,51);
});
test('Mora needs a live drone for a hammer dive, and routine intercepts wait for the boss core',()=>{
 const b=setup('bot','rush',[3]),a=arts.data(b),boss=b.enemies[0];
 Object.assign(boss,{small:false,hp:20,chief:{final:true,hp:20},recover:0});
 const slam=()=>arts.hammer(b,b.p,{time:b.time,yaw:0});
 slam();assert.equal(a.combos,0);
 assert.ok(crew.cast(b,walk));crew.update(b,1/60,walk);
 assert.equal(boss.hp,20);
 b.time+=1.85;boss.recover=.5;crew.update(b,1/60,walk);
 assert.ok(boss.hp<20);
 slam();assert.equal(a.combos,1);
 assert.equal(a.events.filter(q=>q.kind==='dive').length,1);
});
test('Nari can drain three distinct targets but heals once per evolved trigger',()=>{
 const b=linkedPilot('life','pulse');b.kit.shield=40;
 for(let i=0;i<4;i++){
  game.spawn(b,'brine',i);
  Object.assign(b.enemies.at(-1),{x:22+i*1.1,y:8,small:true,hp:10,age:2});
 }
 crew.cast(b,walk);arts.linkShot(b,'pulse',0,10);
 b.time+=.4;arts.update(b,.02,walk);
 assert.equal(b.swarm.run.linkHits,3);
 assert.equal(b.kit.shield,41);
});
test('Lumi fires earlier, clips a crossing target during the trail and cannot double-hit after a save',()=>{
 const b=linkedPilot('time','pulse');
 for(let i=0;i<3;i++){
  game.spawn(b,'brine',i);
  Object.assign(b.enemies.at(-1),{x:22+i*.5,y:8+(i?2.8:1.32),small:true,hp:10,age:2});
 }
 crew.cast(b,walk);arts.linkShot(b,'pulse',0,10);
 b.time+=.41;arts.update(b,.02,walk);
 assert.equal(b.enemies[0].hp,10);
 b.time+=.02;arts.update(b,.02,walk);
 assert.equal(b.enemies[0].hp,8);
 const copy=game.start(6);voyage.resumeBattle(copy,voyage.battleSnapshot(b));
 copy.enemies[1].y=8;copy.time+=.1;arts.update(copy,.02,walk);
 assert.equal(copy.enemies[0].hp,8);assert.equal(copy.enemies[1].hp,8);
 copy.enemies[2].y=8;copy.time+=.12;arts.update(copy,.02,walk);
 assert.equal(copy.enemies[2].hp,10);
 assert.equal(copy.swarm.run.replayHits,1);assert.equal(copy.swarm.run.linkHits,2);
});
test('Mora must turn to intercept a rear attacker with her escort',()=>{
 const b=setup('bot','rush',[-2,2]);
 const [rear,front]=b.enemies;
 assert.ok(crew.cast(b,walk));crew.update(b,1/60,walk);
 assert.equal(front.hp,0);assert.equal(rear.hp,1);
 b.g.facing=Math.PI;b.time+=1.9;crew.update(b,1/60,walk);
 assert.equal(rear.hp,0);
});
test('Nari receives shield every two seconds only when a circuit has a second host',()=>{
 const b=setup('life','rush',[1,2]),a=arts.data(b);
 b.kit.shield=40;a.meter=100;
 for(const e of b.enemies)e.hp=50;
 assert.ok(arts.castUlt(b,walk));
 for(const [t,shield] of [[0,41],[1.05,41],[2.1,42]]){
  b.time=t;arts.direct(b,b.enemies[0]);assert.equal(b.kit.shield,shield);
 }
 b.time=4.2;b.enemies[1].hp=0;arts.direct(b,b.enemies[0]);
 assert.equal(b.kit.shield,42);
});

test('Only Nari needs two seconds free from hits to restart skill recovery',()=>{
 const b=setup('life','rush',[]);
 b.kit.shield=40;b.impact={time:b.time};b.time+=1.99;
 assert.equal(crew.heal(b,3),0);assert.equal(b.kit.shield,40);
 b.impact={time:b.time};b.time+=1;
 assert.ok(Math.abs(crew.healWait(b)-1)<1e-8);assert.equal(crew.heal(b,3),0);
 b.time=b.impact.time+2;
 assert.equal(crew.heal(b,3),3);assert.equal(b.kit.shield,43);
 b.kit.shield=100;assert.equal(crew.heal(b,3),0);
 const wall=setup('wall','life',[]);
 wall.kit.shield=40;wall.impact={time:wall.time};
 assert.equal(crew.heal(wall,3),3);
});

test('Mora only covers the blind side of a basic attack inside a hammer impact',()=>{
 for(const [offset,slam,hit] of [[-2,false,false],[-2,true,true],[-3,true,false],[2,false,true]]){
  const b=setup('bot','rush',[1,offset]),[target,other]=b.enemies;
  b.swarm.crew.basics=2;
  arts.imprint(b,{},target,0,slam,slam?b.p:null);
  b.time+=.21;arts.update(b,.02,walk);
  assert.equal(other.hp,hit?0:1);
 }
});

test('Slo repel catches a single surge, leaving floor and charge attacks intact',()=>{
  const b=setup('well','bot',[1.4,2.5,4.05]);
  b.slo={};b.kit.shield=40;
  assert.ok(arts.castSecond(b,()=>true));
  const field=arts.data(b).repeller;
  assert.equal(field.count,3);
  assert.equal(field.until-field.start,2);
  assert.equal(b.kit.shield,50);
  assert.equal(arts.block(b,signals.patterns.mark,{},false),false);
  assert.equal(arts.block(b,signals.chiefCharge,{},false),false);
  assert.equal(arts.block(b,signals.surge,{},false),true);
  assert.equal(b.kit.shield,58);
  assert.equal(arts.block(b,signals.surge,{},false),false);
  assert.equal(b.kit.shield,58);
});
test('Hunter Vega trades only crowd recovery, retaining the full surge parry',()=>{
  for(const [difficulty,gain] of [['normal',5],['hard',3]]){
    const b=setup('well','bot',[1,6,7,8]);
    b.slo={difficulty};b.kit.shield=40;
    assert.ok(arts.castSecond(b,walk));
    const field=arts.data(b).repeller;
    assert.equal(field.until-field.start,2);
    assert.equal(field.r,4.15);
    assert.equal(b.kit.shield,40);
    for(let i=1;i<=3;i++){
      b.enemies[i].x=b.p.x+4;
      b.time+=.04;
      arts.update(b,.04,walk);
      assert.equal(field.count,i+1);
      assert.equal(b.kit.shield,40+Math.min(i,2)*gain);
    }
    assert.ok(arts.block(b,signals.surge,{},false));
    assert.equal(arts.block(b,signals.surge,{},false),false);
    assert.equal(b.kit.shield,48+2*gain);
  }
});
test('Slo phase equipment only taxes the remaining shield on contact',()=>{
  // Four contact damage costs four shield, but only three unshielded
  // durability in Broker. Phase equipment never spills into wear.
  for(const [start,left,wear] of [[20,14,0],[5,0,0],[3,0,0],[2,0,1],[0,0,3]]){
    const b=setup('matter','gun',[]);
    patrol.start(b);
    const z=b.slo.zones[0];
    b.p.x=z.x;b.p.y=z.y;
    patrol.walk(b,game.begin);
    b.kit.shield=start;
    Object.assign(b.enemies[0],{x:z.x+.65,y:z.y,attack:.001,age:3});
    game.tick(b,idle,1/60);
    assert.equal(b.kit.shield,left);
    assert.equal(b.kit.durability,100-wear);
  }
});
test('Hunter Mora counts live support systems, not drone count or recalls',()=>{
  const b=setup('bot','gun',[]),c=b.swarm.crew,a=arts.data(b);
  b.slo={difficulty:'hard'};
  assert.equal(crew.droneLoad(b),0);
  c.active={id:'bot',start:b.time,duration:6,master:true};
  assert.equal(crew.droneLoad(b),3);
  a.second={until:b.time+5};
  assert.equal(crew.droneLoad(b),7);
  a.ult={id:'bot',until:b.time+7,remote:true};
  assert.equal(crew.droneLoad(b),11);
  a.ult.remote=false;
  assert.equal(crew.droneLoad(b),11);
  b.time+=5;assert.equal(crew.droneLoad(b),7);
  b.time++;assert.equal(crew.droneLoad(b),3);
  b.time++;assert.equal(crew.droneLoad(b),0);
});
test('Mora shares shield power by tier on every surface and never in practice',()=>{
  for(const [tier,single,pair,triple] of [['easy',0,2,4],['normal',2,6,10],['hard',3,7,11]]){
    for(const leg of [0,1,2,3]){
      const b=setup('bot','gun',[]),c=b.swarm.crew,a=arts.data(b);
      b.rules={tier};a.second={until:b.time+3};
      assert.equal(crew.droneLoad(b),0);
      b.swarm.leg=leg;
      if(!leg)b.slo={difficulty:tier};
      assert.equal(crew.droneLoad(b),single);
      c.active={id:'bot',start:b.time,duration:6,master:true};
      assert.equal(crew.droneLoad(b),pair);
      a.ult={id:'bot',until:b.time+5};
      assert.equal(crew.droneLoad(b),triple);
      b.time+=3;assert.equal(crew.droneLoad(b),pair);
      b.time+=2;assert.equal(crew.droneLoad(b),single);
      b.time++;assert.equal(crew.droneLoad(b),0);
    }
  }
});
test('Mora only shares shield after a real hit and loses no extra suit durability or impulse',()=>{
  let force;
  for(const [mode,start,drain,wear,guard] of [
    ['normal',20,2,0],['hard',20,3,0],['hard',5,1,0],['hard',3,0,1],['hard',0,0,4],['hard',20,0,0,true]
  ]){
    const b=setup('bot','gun',[]);
    patrol.start(b,mode);
    const z=b.slo.zones[0];
    Object.assign(b.p,{x:z.x,y:z.y});patrol.walk(b,game.begin);
    b.kit.shield=start;
    // Keep the escort active between volleys so the contact actually lands.
    b.swarm.crew.active={id:'bot',start:b.time,duration:6,next:1,ticks:0};
    if(guard)assert.ok(signals.guard(b));
    Object.assign(b.enemies[0],{x:z.x+.65,y:z.y,attack:.001,age:3});
    game.tick(b,idle,1/60);
    assert.equal(b.kit.durability,100-wear);
    assert.equal(b.kit.shield,guard?start:Math.max(0,start-4-drain));
    if(guard){assert.ok(!b.impact);continue}
    assert.equal(b.impact.droneDrain||0,drain);
    assert.equal(b.impact.damage,4+drain);
    force??=b.impact.force;
    assert.equal(b.impact.force,force);
    if(drain)assert.match(patrol.hint(b),/전력 공유/);
  }
});
test('Broker Mora shares only emergency sample charge with live support across every planet',()=>{
  for(const leg of [0,1,2,3]){
    const b=setup('bot','gun',[]);
    b.swarm.leg=leg;
    if(!leg){
      patrol.start(b,'normal');
      const z=b.slo.zones[0];
      Object.assign(b.p,{x:z.x,y:z.y});patrol.walk(b,game.begin);
    }else b.rules={tier:'normal',damage:1,tell:1,rate:1};
    b.impact={time:b.time-2};
    b.kit.shield=10;b.kit.ammo=0;
    const c=b.swarm.crew;
    c.active={id:'bot',start:b.time,duration:6,next:5,ticks:0};
    const progress=()=>leg?b.swarm.recycle:b.slo.active.recycled;
    const pick=amount=>{
      b.drops.push({x:b.p.x,y:b.p.y,type:'brine',amount,pull:.3});
      game.tick(b,idle,1/60);
    };
    pick(1);
    assert.equal(progress(),.5);
    const saved=voyage.battleSnapshot(b);
    assert.equal(leg?saved.swarm.recycle:saved.slo.active.recycled,.5);
    const restored=game.start(6);
    voyage.resumeBattle(restored,saved);
    assert.equal(leg?restored.swarm.recycle:restored.slo.active.recycled,.5);
    pick(5);
    assert.equal(progress(),3);
    assert.equal(b.bag.brine,6);
    assert.equal(b.kit.ammo,5);
    assert.equal(b.kit.shield,10);
    const a=arts.data(b);
    assert.ok(arts.castSecond(b,walk));
    assert.equal(crew.sampleCharge(b),0);
    pick(24);
    assert.equal(progress(),3);
    assert.equal(b.kit.shield,10);
    assert.equal(b.bag.brine,30);
    assert.equal(b.kit.ammo,25);
    a.second=null;
    assert.equal(crew.sampleCharge(b),.5);
    c.active=null;
    assert.equal(crew.sampleCharge(b),1);
    pick(leg?7:9);
    assert.equal(progress(),0);
    assert.equal(b.kit.shield,13);
  }
});
test('overlapping drones only pause the Broker emergency meter and never apply a negative charge',()=>{
  for(const tier of ['easy','normal','hard']){
    const b=setup('bot','gun',[]),c=b.swarm.crew,a=arts.data(b);
    b.swarm.leg=3;b.rules={tier};
    const until=b.time+1;
    c.active={id:'bot',start:b.time,duration:1};
    a.second={until};a.ult={id:'bot',until};
    assert.equal(crew.sampleCharge(b),tier==='normal'?0:1);
    b.time=until;
    assert.equal(crew.sampleCharge(b),1);
  }
});
test('sample charge is preserved outside Broker, with a robotics minor, and when support expires',()=>{
  for(const [major,tier,active] of [['bot','easy',true],['bot','hard',true],['gun','normal',true],['bot','normal',false]]){
    const b=setup(major,major==='bot'?'gun':'bot',[]);
    b.swarm.leg=1;b.rules={tier,damage:1,tell:1,rate:1};
    b.kit.shield=10;
    if(major==='bot')b.swarm.crew.active={id:'bot',start:b.time-6,duration:active?7:6,next:8,ticks:0};
    b.drops.push({x:b.p.x,y:b.p.y,type:'brine',amount:3,pull:.3});
    game.tick(b,idle,1/60);
    assert.equal(b.swarm.recycle,3);
  }
});
test('Mora pays for a live escort after Hunter finale mitigation, never on guard or from the suit',()=>{
  for(const [shield,guard] of [[80,false],[27,false],[12,false],[80,true]]){
    const b=setup('bot','gun',[]);
    b.rules={tier:'hard',damage:1.25,rate:1.15,tell:.95};
    b.swarm.leg=3;b.swarm.wave=3;b.kit.shield=shield;
    b.swarm.crew.active={id:'bot',start:b.time,duration:6,next:1,ticks:0};
    b.surges=[{x:b.p.x-.1,y:b.p.y,dx:1,dy:0,bend:0,length:6,u:0,hit:false,crown:true}];
    if(guard)assert.ok(signals.guard(b));
    game.tick(b,idle,1/60);
    const hit=guard?0:Math.round(27*.82*1.25);
    const drain=guard?0:Math.min(3,Math.max(0,shield-hit));
    assert.equal(b.impact?.droneDrain||0,drain);
    assert.equal(b.kit.shield,Math.max(0,shield-hit-drain));
    assert.equal(b.kit.durability,100-Math.max(0,hit-shield));
  }
});
test('Slo Raon exposes only the first hit of a committed drive, and never a backward step',()=>{
  const b=setup('rush','gun',[]);
  patrol.start(b);
  const z=b.slo.zones[0],c=b.swarm.crew;
  Object.assign(b.p,{x:z.x,y:z.y});
  patrol.walk(b,game.begin);
  function contact(){
    Object.assign(b.enemies[0],{x:b.p.x+.65,y:b.p.y,attack:.001,age:3,recover:0});
    b.hurt=0;
    const before=b.impact;
    game.tick(b,idle,1/60);
    assert.notEqual(b.impact,before);
    return b.impact.damage;
  }
  const move={};
  crew.breach(b,move);
  assert.equal(contact(),5);
  assert.equal(b.impact.breachBonus,1);
  crew.breach(b,move);
  assert.equal(contact(),4);
  assert.equal(b.impact.breachBonus,undefined);
  crew.breach(b,{});b.time+=.86;
  assert.equal(contact(),4);
  assert.ok(arts.castSecond(b,walk));
  b.time+=.16;arts.update(b,.16,walk);
  assert.ok(c.exposedUntil<b.time);
});
test('Hunter Raon pays once for chaining distinct drives, and can wait out the warning',()=>{
  const b=setup('rush','gun',[]),c=b.swarm.crew;
  patrol.start(b,'hard');
  const z=b.slo.zones[0];
  Object.assign(b.p,{x:z.x,y:z.y});
  patrol.walk(b,game.begin);
  function contact(){
    Object.assign(b.enemies[0],{x:b.p.x+.65,y:b.p.y,attack:.001,age:3,recover:0});
    b.hurt=0;
    const before=b.impact;
    game.tick(b,idle,1/60);
    return b.impact!==before?b.impact.damage:0;
  }
  const first={};
  crew.breach(b,first);
  const cutoff=c.driveReady;
  b.time+=.2;crew.breach(b,first);
  assert.equal(c.driveReady,cutoff);
  assert.equal(contact(),6);
  assert.match(patrol.hint(b),/40%/);
  // Damage consumes exposure, but does not reset the gap between drives.
  b.time+=1;
  crew.breach(b,{});
  assert.equal(c.exposedUntil,b.time+1.25);
  assert.match(patrol.hint(b),/75%/);
  assert.ok(signals.guard(b));
  assert.equal(contact(),0);
  b.time+=.96;
  assert.equal(contact(),7);
  assert.equal(b.impact.breachBonus,3);
  assert.equal(contact(),4);
  b.time=c.driveReady;
  crew.breach(b,{});
  assert.equal(c.overextended,false);
  assert.equal(c.exposedUntil,b.time+.85);
  b.time+=.9;
  assert.equal(contact(),4);
  assert.match(patrol.hint(b),/연속 돌파 주의/);
  b.time=c.driveReady;
  assert.doesNotMatch(patrol.hint(b),/연속 돌파/);
});
test('Slo Nari needs movement and a link, then sheds one wave without absorbing a floor attack',()=>{
  const b=setup('life','gun',[1]),e=b.enemies[0],c=b.swarm.crew;
  b.slo={};b.swarm.chief=e;e.flanks={due:b.time+1.08};
  const forward={...idle,forward:1};
  assert.equal(crew.escapeCombo(b,forward),1);
  e.infectedUntil=b.time+4;
  assert.equal(crew.escapeCombo(b,idle),1);
  assert.equal(c.shell,undefined);
  assert.ok(crew.escapeCombo(b,forward)>1);
  assert.equal(arts.block(b,signals.patterns.cross,{},false),false);
  assert.ok(arts.block(b,signals.surge,{dx:1,dy:0},false));
  assert.equal(arts.block(b,signals.surge,{dx:1,dy:0},false),false);
  b.time+=2;
  assert.equal(crew.escapeCombo(b,forward),1);
  assert.equal(c.shell,false);
});
test('spore escape sheds guardian overload once and respects the shield transfer delay',()=>{
  for(const age of [.8,1.5,6.1]){
    const b=setup('life','gun',[1]),e=b.enemies[0];
    b.slo={difficulty:'normal'};b.swarm.chief=e;
    b.kit.shield=41;b.impact={time:b.time-age};
    Object.assign(e,{flanks:{due:b.time+1},infectedUntil:b.time+4,overload:12,overloadUntil:b.time-age+6});
    const move={...idle,forward:1};
    assert.equal(crew.escapeCombo(b,idle),1);
    assert.equal(e.overload,12);
    assert.ok(crew.escapeCombo(b,move)>1);
    assert.ok(e.overloadUntil<=b.time);
    assert.equal(b.kit.shield,age===1.5?49:41);
    e.overloadUntil=b.time+4;
    crew.escapeCombo(b,move);
    assert.equal(e.overloadUntil,b.time+4);
  }
});
test('Hunter spore reserve survives a lethal hit, requires a threat and only clears small bodies once',()=>{
  const b=setup('life','gun',[1,2,3]),c=b.swarm.crew;
  b.slo={difficulty:'hard'};b.swarm.chief=b.enemies[2];
  const move={...idle,forward:1};
  c.sporeUntil=b.time+5;
  assert.equal(crew.escapeCombo(b,move),1);
  b.enemies[0].attack=.72;b.enemies[1].small=false;
  assert.equal(crew.escapeCombo(b,idle),1);
  assert.ok(crew.escapeCombo(b,move)>1);
  assert.equal(b.enemies[0].shove.length,2.1);
  assert.equal(b.enemies[0].attack,.72);
  assert.ok(!b.enemies[1].shove);
  assert.equal(c.sporeUntil,0);
  b.time+=4.1;
  assert.equal(crew.escapeCombo(b,move),1);
  c.sporeUntil=b.time+5;b.slo.difficulty='normal';
  assert.equal(crew.escapeCombo(b,move),1);
});
test('Max rail step extends to Broker and clears overload only after Sion repositions',()=>{
  for(const difficulty of ['normal','hard']){
    const b=setup('gun','rush',[3]),c=b.swarm.crew;
    b.slo={difficulty};b.stationWeapons={gun:[0,3]};b.g.yaw=0;
    const chief=b.swarm.chief=b.enemies[0];
    chief.overloadUntil=b.time+6;chief.overload=12;b.kit.shield=20;
    crew.railKick(b,0);
    assert.equal(crew.escapeCombo(b,{...idle,forward:1}),1);
    assert.equal(b.kit.shield,20);
    b.time+=1.2;
    assert.ok(crew.escapeCombo(b,{...idle,side:1})>1);
    assert.equal(c.slideReady,b.time+2.6);
    assert.equal(chief.overload,0);assert.equal(b.kit.shield,27);
    crew.railKick(b,0);b.time+=1;
    assert.equal(crew.escapeCombo(b,{...idle,side:-1}),1);
    assert.equal(b.kit.shield,27);
    b.time+=2;
    chief.overloadUntil=b.time+6;
    crew.railKick(b,0);
    assert.ok(crew.escapeCombo(b,{...idle,side:1})>1);
    assert.equal(chief.overloadUntil,b.time);
    assert.equal(b.kit.shield,27,'the first hit only arms the timer');
  }
});
test('Hunter rail step requires a clear flank after firing and respects expiry and cooldown',()=>{
  const b=setup('gun','rush',[3]),c=b.swarm.crew;
  const right={...idle,side:1},forward={...idle,forward:1};
  b.slo={difficulty:'normal'};b.swarm.chief=b.enemies[0];b.g.yaw=0;
  crew.railKick(b,0);assert.equal(c.railStep,undefined);
  b.slo.difficulty='hard';crew.railKick(b,0);
  const chief=b.swarm.chief;
  chief.overloadUntil=b.time+6;chief.overload=12;b.kit.shield=20;
  assert.equal(crew.escapeCombo(b,forward),1);
  assert.equal(crew.escapeCombo(b,idle),1);
  b.slo.active={...b.p,r:.22};assert.equal(crew.escapeCombo(b,right),1);
  assert.equal(chief.overload,12);assert.equal(b.kit.shield,20);
  b.slo.active=null;assert.ok(crew.escapeCombo(b,right)>1);
  assert.equal(chief.overload,0);assert.equal(chief.overloadUntil,b.time);
  assert.equal(b.kit.shield,26);
  assert.ok(!c.railStep);
  b.time+=.61;crew.railKick(b,0);
  assert.equal(crew.escapeCombo(b,right),1);
  b.time+=2.1;assert.equal(crew.escapeCombo(b,right),1);
  crew.railKick(b,0);assert.ok(crew.escapeCombo(b,{...idle,forward:-1})>1);
});
test('Lumi discharges the guardian chain only on a safe jump in Broker and Hunter',()=>{
  for(const difficulty of ['easy','normal','hard']){
    const b=setup('time','gun',[3]),move={...idle,forward:1};
    b.slo={difficulty};b.g.yaw=0;b.kit.shield=40;
    const e=b.swarm.chief={floor:{id:'mark',x:20,y:12,due:b.time+.25},overloadUntil:b.time+4,overload:12};
    crew.escapeCombo(b,move);
    assert.equal(b.kit.shield,40);assert.equal(e.overload,12);
    crew.refraction(b,4);
    crew.escapeCombo(b,move);
    assert.equal(e.overload,difficulty==='easy'?12:0);
    assert.equal(b.kit.shield,difficulty==='easy'?44:52);
    assert.equal(b.hurt,0);
  }
});
test('Slo Lumi moves only on a charged, directed escape with a clear route out of a locked warning',()=>{
  const b=setup('time','gun',[3]),c=b.swarm.crew;
  b.slo={};b.g.yaw=0;
  const f={id:'mark',x:20,y:12,due:b.time+1.22};
  b.swarm.chief={floor:f};
  const forward={...idle,forward:1};
  crew.refraction(b,4);
  crew.escapeCombo(b,forward);assert.equal(b.p.x,20);
  b.time+=1;
  crew.escapeCombo(b,idle);assert.equal(b.p.x,20);
  // Intake pipe at y=16.5 blocks a blink out of an otherwise open circle.
  f.y=b.p.y=15;
  crew.escapeCombo(b,{...idle,side:1});assert.equal(b.p.y,15);
  assert.ok(c.traceUntil>b.time);
  f.y=b.p.y=12;
  crew.escapeCombo(b,forward);
  assert.ok(b.p.x>22.5&&b.p.x<=23);
  assert.equal(b.p.y,12);assert.equal(c.traceUntil,0);
  assert.equal(f.x,20);assert.equal(f.due,1.22);
  assert.equal(b.hurt,0);
  crew.refraction(b,4);
  b.p.x=20;crew.escapeCombo(b,forward);assert.equal(b.p.x,20);
});
test('Lumi can cross a charge line on later planets but cannot jump into another warning',()=>{
  for(const leg of [1,2,3]){
    const b=setup('time','gun',[]),s=b.swarm;
    b.g.yaw=0;s.leg=leg;
    const e=s.chief={x:16,y:12,rush:true,line:{x:16,y:12,dx:1,dy:0,length:7},attack:.4};
    const move={...idle,side:1};
    crew.refraction(b,2);
    crew.escapeCombo(b,move);assert.equal(b.p.y,12);
    e.attack=.31;
    e.floor={id:'mark',x:20,y:15,due:b.time+.8};
    crew.escapeCombo(b,move);assert.equal(b.p.y,12);
    assert.ok(s.crew.traceUntil>b.time);
    e.floor=null;
    crew.escapeCombo(b,{...idle,forward:1});assert.equal(b.p.x,20);
    crew.escapeCombo(b,move);
    assert.ok(b.p.y>13.87&&b.p.y<=15);
    assert.equal(s.crew.traceUntil,0);
    assert.equal(e.attack,.31);assert.equal(b.hurt,0);
  }
});
test('Slo life link doubles its base transfer after 1.4 seconds free from hits',()=>{
  const b=setup('life','gun',[1,1.5,2,2.5]);
  b.slo={};b.kit.shield=40;b.impact={time:b.time};
  b.time+=1.39;assert.equal(crew.heal(b,1),0);
  b.time+=.02;assert.ok(crew.cast(b,walk));
  crew.update(b,.016,walk);
  assert.equal(b.kit.shield,44);
});

test('Hunter drive cost follows commits across planets without breaking an empty shield',()=>{
  const b=setup('rush','gun',[]),c=b.swarm.crew;
  b.rules={tier:'hard'};b.swarm.leg=2;b.kit.shield=10;
  const drive={};
  crew.breach(b,drive);
  assert.equal(c.driveReady,2.4);
  b.time=2.1;crew.breach(b,drive);
  assert.equal(b.kit.shield,10);
  const repeat={};
  crew.breach(b,repeat);crew.breach(b,repeat);
  assert.equal(b.kit.shield,9);
  assert.equal(c.exposedUntil,b.time+1.25);
  b.kit.shield=1;crew.breach(b,{});
  assert.equal(b.kit.shield,1);
  b.time=c.driveReady;crew.breach(b,{});
  assert.equal(c.overextended,false);
  assert.equal(c.exposedUntil,b.time+.85);
  const easy=setup('rush','gun',[]);
  easy.swarm.leg=3;easy.rules={tier:'easy'};
  crew.breach(easy,{});
  assert.equal(easy.swarm.crew.exposedUntil,undefined);
});
test('Vega stores one heavy impact after repelling two distinct targets on the return escort',()=>{
  const b=setup('well','gun',[1,1.7]);
  b.swarm.leg=3;b.rules={tier:'hard',damage:1.25,rate:1.15,tell:.95};
  const a=arts.data(b);
  assert.ok(arts.castSecond(b,walk));
  assert.equal(a.braceUntil,b.time+4);
  b.enemies.length=0;
  function hit(){
    b.hurt=0;
    b.surges=[{x:b.p.x-.1,y:b.p.y,dx:1,dy:0,bend:0,length:6,u:0,hit:false,crown:true}];
    game.tick(b,idle,1/60);
  }
  hit();
  assert.equal(b.impact,undefined);
  assert.ok(a.repeller.deflected);
  assert.ok(a.braceUntil>b.time);
  hit();
  assert.equal(b.impact.braced,9);
  assert.equal(b.impact.damage,21);
  hit();
  assert.equal(b.impact.braced,undefined);
  assert.equal(b.impact.damage,30);
  const solo=setup('well','gun',[1]);
  solo.swarm.leg=2;
  arts.castSecond(solo,walk);
  assert.equal(arts.data(solo).braceUntil,undefined);
});
