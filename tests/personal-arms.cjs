const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=['assets/motion/slo-takes','assets/motion/slo-actions','assets/motion/slo-side-takes','assets/motion/slo-sprint-takes','assets/motion/slo-sprint','assets/motion/slo-carried','assets/motion/slo-ranged-takes','assets/motion/slo-ranged','crew-suit','world-assets','field-environment','surveyor','field-kit','gear-hud','planet','crawler','gas-forms','bank-signals','bank-events','bank-practice','bank-fx','bank-swarm','slo-patrol','gas-defense','field-crew','field-run','voyage','personal-arms','assets/motion/prop-takes','personal-rig','personal-models','personal-fx'].map(n=>fs.readFileSync(require.resolve('../'+n+'.js'),'utf8')).join('\n');
const {game,crew,arms,swarm,surveyor,rig,signals,arts,planet,patrol}=vm.runInNewContext(src+';({game:GasDefense,crew:FieldCrew,arms:PersonalArms,swarm:BankSwarm,surveyor:Surveyor,rig:PersonalRig,signals:BankSignals,arts:CrewArts,planet:PlanetSurface,patrol:SloPatrol})',{Image:class{},SceneGraphics:null,structuredClone});
function setup(major,slot){
  const b=game.start(6);
  assert.ok(crew.equip(b,{major,minor:major==='bot'?'well':'bot'}));
  arms.equip(b);game.begin(b);b.g.gasBattle=b;
  b.swarm.next=1e6;b.g.facing=0;b.p.x=20;b.p.y=12;
  game.spawn(b,'brine',0);
  Object.assign(b.enemies.at(-1),{x:20+(slot?4.4:2.25),y:12,small:true,hp:20,age:2,wait:99});
  return b;
}
function attack(b,slot){
  const dt=1/72;
  for(let j=0;j<180;j++){
    b.time+=dt;b.reload=Math.max(0,b.reload-dt);
    if(b.kit.fx&&(b.kit.fx.life-=dt)<=0)b.kit.fx=null;
    swarm.weapons(b,{melee:!slot&&j<22,fire:!!slot&&(b.swarm.crew.major==='well'?j<6||j===37:j<41)},dt,0);
  }
}
test('Broker watches a charged rail release, not its needles or the returning hit',()=>{
  const b=setup('gun',1);
  b.slo={difficulty:'normal'};b.stationWeapons={gun:[3,3]};
  const e=b.swarm.chief=b.enemies[0];
  Object.assign(e,{x:27,small:false,chief:{hp:20}});
  attack(b,1);
  assert.equal(e.streak.style,'range');
  assert.equal(e.streak.count,1);
  assert.ok(e.hp<20);
  b.kit.ammo=0;
  attack(b,1);
  assert.equal(e.streak.count,1);
});
test('All 16 weapons add a separate attack at +2 and extend the pattern at +3',()=>{
  for(const id of crew.ids)for(const slot of [0,1]){
    const [base,second,third]=[1,2,3].map(rank=>{
      const b=setup(id,slot),fx=new Set(),dt=1/72;
      b.stationWeapons={[id]:slot?[0,rank]:[rank,0]};
      for(let j=0;j<215;j++){
        b.time+=dt;b.reload=Math.max(0,b.reload-dt);
        if(b.kit.fx&&(b.kit.fx.life-=dt)<=0)b.kit.fx=null;
        swarm.weapons(b,{melee:!slot&&j<90,fire:!!slot&&(id==='well'?j<6||j===37:j<140)},dt,0);
        for(const v of b.swarm.personal.fx)if(v.kind==='evolution')fx.add(v);
      }
      return Array.from(fx,v=>v.form);
    });
    assert.deepEqual(base,[]);
    assert.ok(second.length&&third.length>second.length,JSON.stringify({id,slot,second,third}));
  }
});
test('Vega +3 delays the crush, respects cover and cannot re-hit a boss with converging branches',()=>{
  const setupWell=()=>{
    const b=setup('well',0);
    b.stationWeapons={well:[3,0]};
    b.enemies[0].x=23;
    return b;
  };
  const linked=swarm.linked,update=arms.update;
  try{
    for(const mode of ['exposed','blocked','boss']){
      const b=setupWell(),e=b.enemies[0],hits=[];
      if(mode==='boss'){
        e.small=false;e.chief={hp:20};e.recover=1;
        b.swarm.chief=e;
      }
      swarm.linked=(battle,p,z)=>mode!=='blocked'||z.x<22;
      arms.update=(battle,input,dt,api)=>update(battle,input,dt,{...api,strike(...args){
        if(args[6])hits.push([battle.time,args[4]]);
        return 0;
      }});
      attack(b,0);
      if(mode==='blocked')assert.equal(hits.length,0);
      if(mode==='boss')assert.equal(hits.length,1);
      if(mode==='exposed'){
        assert.ok(hits.length>=2);
        assert.ok(hits.at(-1)[0]-hits[0][0]>.15);
        assert.equal(hits.at(-1)[1],2);
      }
    }
  }finally{arms.update=update;swarm.linked=linked}
});
test('Slo plating deflects tightly spaced follow-ups but never a hit during core recovery',()=>{
  const b=setup('gun',0),s=b.swarm,e=b.enemies[0];
  e.small=false;e.chief={hp:20};s.chief=e;b.slo={difficulty:'hard'};
  const volley=()=>{
    b.time+=.1;
    s.personal.followUps=[{event:++s.personal.serial,id:'gun',slot:0,type:'needle',p:{x:20,y:12},
      z:{x:24,y:12},r:.6,delay:0,travel:.05,power:1,rank:2,time:b.time-.1,dir:0,seen:[]}];
    swarm.weapons(b,{},1/60,0);
  };
  volley();assert.equal(e.hp,19);
  volley();assert.equal(e.hp,19);
  e.recover=1;volley();assert.equal(e.hp,17);
  e.recover=0;b.time+=1.4;volley();assert.equal(e.hp,16);
});
test('Vega and Sion only recharge once for a landed +3 strike, never on a miss',()=>{
  for(const id of ['well','gun'])for(const rank of [2,3])for(const miss of [false,true]){
    const b=setup(id,0);
    b.slo={difficulty:'normal'};
    b.stationWeapons={[id]:[rank,0]};
    b.kit.shield=30;
    if(miss)b.enemies.length=0;
    else b.enemies[0].x=23;
    attack(b,0);
    assert.equal(b.kit.shield,30+(!miss&&rank===3?(id==='well'?8:5):0),id+' '+rank);
  }
});
test('Station tuning affects all 16 personal attacks, separately from field crate bonuses',()=>{
  for(const id of crew.ids)for(const slot of [0,1]){
    const baseline=setup(id,slot),b=setup(id,slot);
    b.stationWeapons={[id]:slot?[0,3]:[3,0]};
    assert.equal(arms.tune(b,1-slot).rank,0);
    assert.equal(arms.tune(b,slot).rank,3);
    attack(baseline,slot);attack(b,slot);
    assert.ok(b.swarm.personal.hits[slot]>0,id+slot);
    assert.equal(b.swarm.personal.mods[slot],0);
    const period=s=>slot?s.cycle:s.swarm.meleeCycle;
    assert.ok(period(b)<period(baseline),id+' '+slot+' '+period(b)+' vs '+period(baseline));
  }
});
test('Locked crew cannot become the active or secondary specialization in the equipment bay',()=>{
  const b=game.start(6);b.stationRoster=['rush','well','gun'];
  assert.ok(crew.equip(b,{major:'rush',minor:'gun'}));
  assert.equal(crew.equip(b,{major:'rush',minor:'time'}),false);
  assert.equal(crew.equip(b,{major:'life',minor:'gun'}),false);
  assert.equal(b.swarm.crew.major,'rush');
  delete b.stationRoster;
  assert.ok(crew.equip(b,{major:'life',minor:'time'}));
});
test('Mora twin shots are filtered only by closed Hunter cores and closed Broker final cores',()=>{
  for(const [difficulty,exposed,expected,final=false] of [['normal',false,2],['hard',true,2],['hard',false,1],
    ['normal',false,1,true],['normal',true,2,true],['easy',false,2,true]]){
    const b=setup('bot',1),s=b.swarm,e=b.enemies[0];
    b.slo={difficulty};s.chief=e;
    Object.assign(e,{small:false,chief:{hp:20,final},recover:exposed?1:0});
    for(let volley=1;volley<=2;volley++){
      for(let j=0;j<80;j++){
        b.time+=1/72;b.reload=Math.max(0,b.reload-1/72);
        swarm.weapons(b,{fire:j===0},1/72,0);
      }
      assert.equal(s.personal.hits[1],expected*volley);
      assert.equal(b.flashes.filter(f=>f.armor).length,(2-expected)*volley);
      // Hunter shares the weak-point bonus, Broker deals two full pulse hits.
      const damage=exposed?(difficulty==='hard'?4:6):expected;
      assert.equal(e.hp,20-damage*volley);
    }
  }
});
test('Sion turns with the rail before the escape shot, even with movement and attack held',()=>{
  for(const fps of [30,60,72,120]){
    const b=setup('gun',1),a=arts.data(b),w=b.swarm.personal;
    const open=(x,y)=>x>=18&&y>=7.5&&y<=12.1;
    assert.ok(arts.castSecond(b,open));
    const m=a.step,ammo=b.kit.ammo;
    game.spawn(b,'brine',1);
    const behind=b.enemies.at(-1);
    Object.assign(behind,{x:m.end.x,y:m.end.y-.35,hp:1,small:true});
    for(let i=0;i<fps*.38;i++){
      const prev=b.g.facing;
      b.time+=1/fps;
      swarm.weapons(b,{side:1,forward:0,fire:true,melee:true},1/fps,prev,{...b.p});
      arts.update(b,1/fps,open);
      assert.equal(b.swarm.sweep,null);
      assert.ok(Math.abs(b.g.facing-prev)<11/fps);
      if(a.step)assert.equal(w.lastShot,undefined);
    }
    assert.equal(behind.hp,1);
    assert.equal(b.kit.ammo,ammo);
    const beam=a.fx.find(v=>v.type==='refract');
    assert.ok(beam.height>0);
    assert.equal(b.kit.fx.yaw,b.g.facing);
    assert.ok(Math.abs(Math.atan2(beam.z.y-beam.p.y,beam.z.x-beam.p.x)-b.g.facing)<1e-6);
  }
});
for(const id of crew.ids)test(id+' · front/rear targets, turning, held aim and directed finishers',()=>{
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  for(const yaw of [0,Math.PI,-Math.PI/2])for(const slot of [0,1]){
    const b=setup(id,slot),w=b.swarm.personal,g=b.g;
    g.facing=g.footYaw=yaw;
    const x=Math.cos(yaw),y=Math.sin(yaw),range=slot?4.4:2.25;
    const target=b.enemies[0];
    Object.assign(target,{x:b.p.x+x*range,y:b.p.y+y*range});
    const rear={...target,x:b.p.x-2*x,y:b.p.y-2*y};
    b.enemies.push(rear);
    const dt=1/72;
    let released=false;
    for(let i=0;i<110;i++){
      b.time+=dt;b.reload=Math.max(0,b.reload-dt);
      if(b.kit.fx&&(b.kit.fx.life-=dt)<=0)b.kit.fx=null;
      const fire=!!slot&&(i<(id==='gun'?32:4)||id==='well'&&i===46);
      swarm.weapons(b,{side:1,forward:0,holdAim:true,fire,melee:!slot&&i<2},dt,g.facing);
      assert.ok(Math.abs(wrap(g.facing-yaw))<1e-6);
      if(!slot&&b.swarm.sweep?.beat)released=true;
      if(slot&&w.lastShot===b.time){
        released=true;
        assert.ok(Math.abs(wrap(b.kit.fx.yaw-yaw))<1e-6);
        for(const a of w.shots)if(a.time===b.time){
          assert.ok((a.z.x-b.p.x)*x+(a.z.y-b.p.y)*y>0,id+' shot target');
          if(['rush','wall','gun'].includes(a.kind)){
            const m=surveyor.mount(g,b.kit),at=w.side<0&&m.other||m.at;
            const p=at(0,0,0),z=at(1,0,0);
            assert.ok(Math.abs(wrap(yaw+Math.atan2(z[1]-p[1],z[0]-p[0])-a.yaw))<1e-5);
          }
        }
      }
    }
    assert.ok(released);
    assert.ok(target.hp<20,id+' missed front, slot '+slot+' yaw '+yaw);
    assert.equal(rear.hp,20,id+' behind, slot '+slot+' yaw '+yaw);
  }
  const b=setup(id,1),w=b.swarm.personal;
  b.g.yaw=0;
  for(let i=0;i<20;i++){b.time+=1/60;swarm.weapons(b,{side:1,forward:0},1/60,b.g.facing)}
  assert.ok(Math.abs(wrap(b.g.facing-Math.PI/2))<1e-6);
  Object.assign(b.enemies[0],{x:22,y:14});
  w.readyUntil=b.time+2;
  assert.ok(arms.castFinish(b));
  assert.ok(Math.abs(w.finish.focus.x-b.p.x)<1e-6&&w.finish.focus.y>b.p.y);
  for(let i=0;i<120&&w.finish;i++){
    b.time+=1/60;
    swarm.weapons(b,{forward:-1,side:0},1/60,b.g.facing);
    for(const v of w.fx)if(v.time===b.time&&v.kind==='finish'&&['burst','rail'].includes(v.type)){
      const m=surveyor.mount(b.g,b.kit),at=w.side<0&&m.other||m.at;
      const p=at(0,0,0),z=at(1,0,0);
      const dir=Math.atan2(v.z.y-v.p.y,v.z.x-v.p.x);
      assert.ok(Math.abs(wrap(dir-b.kit.fx.yaw-Math.atan2(z[1]-p[1],z[0]-p[0])))<1e-5);
    }
  }
});
test('Vega winding the chain in front does not grant a rear hit on release',()=>{
  for(const fps of [30,60,120]){
    const b=setup('well',0),rear={...b.enemies[0],x:b.p.x-2},dt=1/fps;
    b.enemies.push(rear);
    for(let i=0;i<fps*1.6;i++){
      b.time+=dt;
      swarm.weapons(b,{melee:i<.65*fps},dt,b.g.facing);
    }
    assert.ok(b.enemies[0].hp<20);
    assert.equal(rear.hp,20);
  }
});
test('Raon keeps each dash aligned with its strike during opposing directional input',()=>{
  for(const ult of [false,true]){
    const b=setup('rush',0),a=arts.data(b);
    a.meter=100;b.g.yaw=0;
    assert.ok(ult?arts.castUlt(b,game.escapeStep):crew.cast(b,game.escapeStep));
    for(let i=0;i<13;i++){
      game.tick(b,{forward:-1,side:0},1/60);
      assert.equal(b.g.facing,0);
    }
    assert.ok(b.p.x>22);
    for(let i=0;i<25;i++)game.tick(b,{forward:-1,side:0},1/60);
    assert.ok(Math.cos(b.g.facing)<0);
  }
});
test('Sion and Teo get a direct core bonus with a cooldown, never on passive chains',()=>{
  for(const [id,bonus] of [['gun',3],['wall',1]]){
    const b=setup(id,1),e=b.enemies[0];
    Object.assign(e,{x:b.p.x+2.6,small:false,hp:60,chief:{hp:60,final:true},recover:1});
    swarm.skillHit(b,b.p,e,1,true);
    assert.equal(e.hp,58);
    assert.equal(e.coreBonusUntil,undefined);
    const shoot=id==='gun';
    linkSteps(b,shoot?'fire':'melee',shoot?13:3);
    linkSteps(b,null,34);
    assert.equal(e.hp,58-(shoot?3:2)-bonus);
    assert.ok(e.coreBonusUntil>b.time);
    const until=e.coreBonusUntil;
    swarm.skillHit(b,b.p,e,1,true);
    assert.equal(e.coreBonusUntil,until);
  }
});
test('Lumi anchors aim, checks position again on the beat and does not follow the pilot',()=>{
  const b=setup('time',0),c=b.swarm.crew;
  const foes=[1,2,3,4,-1,4.8].map(dx=>({...b.enemies[0],x:b.p.x+dx}));
  b.enemies=foes;
  const start=b.time;
  assert.ok(crew.cast(b,game.escapeStep));
  function tick(dt){
    b.time=start+dt;
    crew.update(b,1/60,game.escapeStep);
  }
  tick(.22);crew.syncBlade(b,foes[0]);assert.ok(!c.active.lane.armed);
  tick(.36);crew.syncBlade(b,foes[4]);assert.ok(!c.active.lane.armed);
  crew.syncBlade(b,foes[0]);assert.ok(c.active.lane.armed);
  b.g.facing=Math.PI;b.p.x=17;
  const [actor]=arts.echoActors(b);
  assert.equal(actor.x,20);assert.equal(actor.pose.facing,0);
  tick(.63);assert.ok(foes.every(e=>e.hp===20));
  tick(.65);
  assert.deepEqual(foes.map(e=>e.hp),[18,18,18,20,20,20]);
  assert.equal(c.active.lane.armed,false);
  tick(1.65);assert.deepEqual(foes.map(e=>e.hp),[17,18,18,20,20,20]);
  tick(2.36);crew.syncBlade(b,foes[1]);
  foes.forEach(e=>e.y+=2);
  tick(2.65);assert.equal(c.marks.at(-1).hits,0);
  assert.equal(c.marks.at(-1).armed,true);
  assert.equal(c.marks.at(-1).splash,0);
  assert.ok(!c.marks.some(m=>m.type==='waveLock'));
});
test('Lethal enhanced slash stops nearby survivors without splash damage or propagation',()=>{
  const b=setup('time',0),e=b.enemies[0];
  e.hp=1;
  const flank={...e,seed:21,y:14,attack:.3,wait:0},edge={...e,seed:22,y:16.25};
  const outside={...e,y:16.26},chief={...e,y:15,chief:{final:true}};
  const covered={...e,y:10},locked={...e,y:9,timeLock:{until:b.time+.72}};
  b.enemies.push(flank,edge,outside,chief,covered,locked);
  assert.ok(crew.cast(b,game.escapeStep));
  b.time+=.35;crew.syncBlade(b,e);b.time+=.30;
  const linked=swarm.linked;
  swarm.linked=(battle,a,c)=>c!==covered&&linked(battle,a,c);
  try{crew.update(b,1/60,game.escapeStep)}finally{swarm.linked=linked}
  const beat=b.swarm.crew.marks.at(-1);
  assert.equal(beat.hits,1);assert.equal(beat.held,1);
  assert.equal(beat.splash,2);assert.equal(beat.splashInterrupts,1);
  assert.equal(flank.attack,0);assert.equal(flank.hp,1);
  assert.ok(flank.timeLock.nearby);assert.equal(edge.timeLock.until,b.time+.8);
  for(const other of [outside,chief,covered])assert.ok(!other.timeLock);
  assert.ok(locked.timeLock.until<b.time+.1);
  assert.ok(swarm.skillHit(b,b.p,edge,1));
  assert.ok(!b.swarm.falling.at(-1).timeLock);
  assert.ok(!b.swarm.crew.marks.some(m=>m.type==='lock'&&m.y===edge.y));
  assert.ok(b.swarm.crew.marks.some(m=>m.type==='lock'&&m.seed===flank.seed));
  b.enemies=[flank];
  const idle={side:0,forward:0,run:false};
  for(let i=0;i<42;i++)game.tick(b,idle,1/60);
  assert.equal(flank.age,2);assert.equal(flank.y,14);
  for(let i=0;i<18;i++)game.tick(b,idle,1/60);
  assert.ok(!flank.timeLock);assert.ok(flank.age>2);assert.notEqual(flank.y,14);
});
test('Lumi lane stops at cover, retains its clock after save and needs real weapon contact',()=>{
  const b=setup('time',0),e=b.enemies[0];
  const walk=(x,y)=>x<21.6;
  assert.ok(crew.cast(b,walk));
  const c=b.swarm.crew;
  assert.ok(c.active.lane.length<1.6);
  b.time+=.4;crew.syncBlade(b,e);assert.ok(!c.active.lane.armed);
  c.active=JSON.parse(JSON.stringify(c.active));
  b.time+=.25;crew.update(b,.25,walk);
  assert.equal(e.hp,20);assert.equal(c.marks.at(-1).hits,0);
  for(const action of ['fire','melee']){
    const q=setup('time',0);
    crew.cast(q,game.escapeStep);
    linkSteps(q,null,18);linkSteps(q,action,3);linkSteps(q,null,24);
    assert.ok(q.swarm.crew.active.lane.armed,action);
  }
});
function lumiBeat(props={},armed=true){
  const b=setup('time',0),e=b.enemies[0],c=b.swarm.crew;
  Object.assign(e,{small:false,wait:0,attack:.35,line:{dx:1,dy:0,length:4}},props);
  assert.ok(crew.cast(b,game.escapeStep));
  b.time+=.35;
  if(armed)crew.syncBlade(b,e);
  b.time+=.30;
  crew.update(b,1/60,game.escapeStep);
  return {b,e,beat:c.marks.at(-1)};
}
test('Lumi interrupts a surge locally, pauses its owner and gives the next cast its full tell',()=>{
  const {b,e,beat}=lumiBeat();
  assert.equal(beat.interrupted,1);assert.equal(beat.stopped,1);
  assert.equal(e.attack,0);assert.equal(e.line,null);
  const start=b.time,age=e.age,x=e.x;
  const idle={side:0,forward:0,run:false};
  b.enemies.push({...e,x:26,y:14,wait:10,timeLock:null});
  for(let i=0;i<42;i++)game.tick(b,idle,1/60);
  assert.equal(e.x,x);assert.equal(e.age,age);assert.ok(b.enemies[1].age>age);
  assert.ok(b.time>start+.69);assert.equal(b.surges.length,0);
  for(let i=0;i<45&&!e.attack;i++)game.tick(b,idle,1/60);
  assert.equal(e.timeLock,undefined);assert.equal(e.attack,signals.surge.windup);
  assert.equal(b.surges.length,0);
});
test('Lumi cannot stop a committed boss attack, a released hazard, or an ordinary beat',()=>{
  const chief={final:true,hp:20};
  for(const extra of [{dash:.3},{floor:{due:1}},{slam:.6},{flanks:{due:1}},{rush:true},{returnWave:true},{resistUntil:99}]){
    const {e,beat}=lumiBeat({chief,...extra});
    assert.equal(beat.stopped,0);assert.equal(e.attack,.35);assert.ok(!e.timeLock);
  }
  const {e,beat}=lumiBeat({},false);
  assert.equal(beat.armed,false);assert.equal(e.attack,.35);assert.ok(!e.timeLock);
  for(const final of [true,false]){
    const {b,e,beat}=lumiBeat({chief:{final,hp:20},lanes:[{}]});
    assert.equal(beat.interrupted,1);assert.equal(e.lanes,null);
    assert.equal(e.timeLock.until,b.time+(final?.4:.55));assert.equal(e.resistUntil,b.time+(final?7:4));
  }
});
test('a lethal time cut holds only the falling mesh, then drops its resource once',()=>{
  const {b,beat}=lumiBeat({small:true,hp:1});
  assert.equal(beat.held,1);assert.equal(beat.stopped,0);assert.equal(beat.interrupted,0);
  const f=b.swarm.falling[0],start=b.time;
  assert.equal(b.kills,1);b.time=start+.48;swarm.animateFalls(b);
  assert.equal(f.x,f.x0);assert.equal(f.z,0);assert.equal(b.drops.length,0);
  b.time=start+.64;swarm.animateFalls(b);assert.ok(f.z>0);
  b.time=start+1.4;swarm.animateFalls(b);swarm.animateFalls(b);
  assert.equal(b.drops.length,1);assert.equal(b.kills,1);
});
test('Hunter pod and rail mobility tokens come from real hits and releases',()=>{
  const b=setup('life',1),host=b.enemies[0];
  b.slo={difficulty:'hard'};b.swarm.chief={};host.hp=1;
  linkSteps(b,'fire',2);
  assert.equal(b.swarm.crew.sporeUntil,undefined);
  linkSteps(b,null,40);
  assert.ok(host.hp<=0&&b.swarm.crew.sporeUntil>b.time);
  const g=setup('gun',1);
  g.slo={difficulty:'hard'};g.swarm.chief={};
  linkSteps(g,'fire',20);
  assert.equal(g.swarm.crew.railStep,undefined);
  linkSteps(g,null,1);
  assert.ok(g.swarm.crew.railStep.until>g.time);
});
test('a Nari pod rewards distinct hosts once and respects recovery after damage',()=>{
  for(const [count,recent,gain] of [[1,false,0],[3,false,3],[3,true,0]]){
    const b=setup('life',1);
    b.kit.shield=60;
    if(recent)b.impact={time:b.time};
    for(let j=1;j<count;j++)b.enemies.push({...b.enemies[0],y:12+j*.5});
    linkSteps(b,'fire',2);linkSteps(b,null,60);
    assert.equal(b.kit.shield,60+gain);
  }
});
test('Nari siphons one per hit up to the upgraded cap and never overfills',()=>{
  for(const [count,level,start,gain] of [[1,0,60,1],[8,0,60,5],[8,2,60,7],[8,2,98,2]]){
    const b=setup('life',0),w=b.swarm.personal;
    for(let j=1;j<count;j++)b.enemies.push({...b.enemies[0],y:12+.2*j});
    w.mods=[level,0];w.readyUntil=b.time+4;b.kit.shield=start;
    assert.ok(arms.castFinish(b));linkSteps(b,null,110);
    assert.equal(w.result.healed,gain);assert.equal(b.kit.shield,start+gain);
  }
});
test('Lumi clock matches its slow zone and leaves a stronger slow intact',()=>{
  for(const level of [0,2]){
    const b=setup('time',0),w=b.swarm.personal;
    w.mods=[level,0];w.readyUntil=b.time+4;
    assert.ok(arms.castFinish(b));
    const r=4.6*(1+.05*level),p=w.finish.focus;
    const [inside,outside,slow]=[r-.1,r+.1,1].map(d=>({...b.enemies[0],x:p.x+d,y:p.y,frostUntil:0}));
    slow.frostUntil=b.time+2;
    b.enemies.push(inside,outside,slow);linkSteps(b,null,2);
    assert.equal(w.finish.clockRadius,r);
    assert.ok(inside.frostUntil>b.time);assert.equal(outside.frostUntil,0);assert.ok(slow.frostUntil>b.time+1);
  }
});
test('all eight majors have unique pairs',()=>{
  assert.equal(crew.ids.length,8);
  assert.equal(new Set(crew.ids.flatMap(id=>arms.specs[id].slice(0,2))).size,16);
});
for(const id of crew.ids)for(const slot of [0,1]){
  test(id+' '+arms.specs[id][slot]+' damages the intended target, respects cover and spends only ranged ammo',()=>{
    const b=setup(id,slot),w=b.swarm.personal,ammo=b.kit.ammo;
    const sounds=[];
    b.onTargetHit=(type,armor,cue)=>sounds.push(cue);
    attack(b,slot);
    assert.ok(sounds.length);
    assert.ok(sounds.every(cue=>cue.weapon===id&&cue.melee===!slot));
    assert.ok(w.hits[slot]>0);
    assert.equal(w.hits[1-slot],0);
    assert.ok(b.enemies[0].hp<20);
    assert.equal(b.kit.ammo<ammo,!!slot);
    const blocked=setup(id,slot),cover=game.coverEnd;
    try{
      game.coverEnd=(from,to)=>to[0]>20.1?from:to;
      attack(blocked,slot);
      assert.equal(blocked.enemies[0].hp,20);
    }finally{game.coverEnd=cover}
  });
}

function checkGrip(id,slot,m,name){
  const chain=m[name];
  if(chain.grasp.loose)return;
  const off=name==='support';
  let grip;
  if(slot){
    if(id==='time')grip=m.at(0,0,-.065);
    else if(id==='rush')grip=(off?m.other:m.at)(0,0,-.159);
    else grip=off?m.at(...rig.fore[id]):m.at(0,0,-.159);
  }else if(id==='bot'||id==='wall'){
    grip=m.at(off?.023:-.012,(off?-1:1)*(id==='bot'?.134:.209),0);
  }else if(id==='matter'||id==='well')grip=m.at(id==='matter'?(off?-.29:.36):(off?-.21:.215));
  else grip=(off?m.other:m.at)(0);
  assert.ok(delta(grip,chain.frame(0,0,0))<1e-7);
  assert.ok(Math.abs(delta(grip,chain.frame(0,chain.grasp.r,0))-chain.grasp.r)<1e-7);
}
const delta=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
for(const id of crew.ids){
  test(id+' • palm sockets track the handle and both wrists stay connected throughout the stroke',()=>{
    for(const slot of [0,1]){
      const b=setup(id,slot),k=b.kit,g=b.g;
      k.tool=slot;
      const duration=arms.specs[id][slot?5:4];
      let previous;
      for(let i=0;i<=72;i++){
        b.time=i*duration/72;g.stride=i/8;g.speed=3;
        k.fx={tool:slot,life:duration-b.time,duration,variant:slot?'pulse':'gravity',stroke:id,pattern:slot?id:null};
        const m=surveyor.mount(g,k);
        for(const name of ['arm','support']){
          const chain=m[name];
          for(const key of ['shoulder','elbow','wrist','palmHeel'])assert.ok(chain[key].every(Number.isFinite),name+' '+key);
          assert.ok(Math.abs(delta(chain.palmHeel,chain.wrist)-.084)<1e-6);
          if(previous)assert.ok(delta(previous[name].palmHeel,chain.palmHeel)<.18,'hand teleport '+slot+' '+i);
          checkGrip(id,slot,m,name);
        }
        previous=m;
      }
    }
  });
}

for(const id of crew.ids)for(const slot of [0,1]){
  test(id+' '+arms.specs[id][slot]+' keeps a planted boot and reachable grips during strafing attacks',()=>{
    const b=setup(id,slot),g=b.g,k=b.kit;
    b.enemies.length=0;
    g.yaw=0;
    b.swarm.meleeMain=!slot;
    k.tool=slot;
    const directions=new Set();
    let previous,active=0;
    for(let j=0;j<216;j++){
      const fire=slot&&id==='gun'?j%67<46:slot&&id==='well'?j%47<5:j>4;
      game.tick(b,{forward:0,side:j<55?1:j<144?-1:1,holdAim:true,fire},1/72);
      const s=g.crewStep;
      assert.ok(Math.hypot(s.x-b.p.x,s.y-b.p.y)<1e-8,'stale attack position at '+j);
      if(!s.shuffle){previous=null;continue}
      directions.add(s.shuffle.dir);
      if(k.fx?.tool===slot)active++;
      assert.ok(s.feet.some(f=>f.lock&&f.lift===0),'no stance at '+j);
      s.feet.forEach((f,i)=>{
        const last=previous?.[i];
        if(f.lock&&last?.lock)assert.ok(Math.hypot(f.x-last.x,f.y-last.y)<1e-7,'sliding boot at '+j);
      });
      previous=s.feet.map(({x,y,lock})=>({x,y,lock}));
      const m=surveyor.mount(g,k),pose=surveyor.bodyPose(g,k);
      const length=(slot&&id==='rush'?.303:.321)+.15*pose.profile.rise;
      for(const name of ['arm','support']){
        const chain=m[name];
        assert.ok(delta(chain.shoulder,chain.wrist)<=length*2+1e-6,'overextended '+name+' at '+j);
        assert.ok(Math.abs(delta(chain.palmHeel,chain.wrist)-.084)<1e-6);
        checkGrip(id,slot,m,name);
      }
    }
    assert.equal(directions.size,2);
    assert.ok(active>0,'no strafing attack');
  });
}

test('Raon fires from extension, absorbs recoil and returns without changing arm length',()=>{
  const b=setup('rush',1),k=b.kit,g=b.g;
  k.tool=1;g.speed=7.6;g.walkYaw=g.facing;
  Object.assign(b.swarm.personal,{focus:1,firedAt:{1:1}});
  const pose=t=>{
    b.time=1+t;
    const {arm,support}=surveyor.mount(g,k);
    for(const {shoulder,elbow,wrist} of [arm,support]){
      assert.ok(Math.abs(delta(shoulder,elbow)-delta(elbow,wrist))<1e-6);
    }
    return arm;
  };
  const angle=({shoulder,elbow,wrist})=>360/Math.PI*Math.asin(delta(shoulder,wrist)/(2*delta(shoulder,elbow)));
  const aim=pose(0),fire=pose(.022),absorb=pose(.082),again=pose(.31);
  assert.ok(angle(fire)>168&&angle(fire)<178);
  assert.ok(Math.abs(fire.shoulder[2]-fire.wrist[2])<.04);
  assert.ok(angle(absorb)>145&&angle(absorb)<157);
  assert.ok(fire.wrist[0]-absorb.wrist[0]>.03);
  assert.ok(Math.abs(angle(again)-angle(aim))<.1);
  for(let j=0;j<=30;j++){
    const a=pose(j*.01);
    assert.ok(Math.abs(delta(aim.shoulder,aim.elbow)-delta(a.shoulder,a.elbow))<1e-6);
  }
});

test('Raon keeps the high waist and leg proportions with either personal weapon',()=>{
  const b=setup('rush',1);
  for(const tool of [0,1]){
    b.kit.tool=tool;
    const pose=surveyor.bodyPose(b.g,b.kit);
    const hip=pose.hip([0,0,.925]),belt=pose.hip([0,0,1.024]);
    const neck=pose.upper([0,0,1.54]);
    const rise=belt[2]-hip[2],torso=neck[2]-hip[2];
    assert.ok(rise>.095&&rise<.105);
    assert.ok(torso>.39&&torso<.5);
    assert.ok(hip[2]>.97&&hip[2]<1.13);
  }
});

test('Raon dual sabres keep their own edge, close the loop and clear the floor',()=>{
  const b=setup('rush',0),g=b.g,k=b.kit;
  const poses=[];
  k.tool=0;
  for(let i=0;i<=144;i++){
    k.fx={tool:0,life:1-i/144,duration:1,variant:'gravity',stroke:'rush'};
    const m=surveyor.mount(g,k);
    const tips=[];
    for(const [hand,place] of [[m.arm,m.at],[m.support,m.other]]){
      assert.ok(hand.grasp.sabre);
      assert.ok(delta(hand.frame(),place())<1e-7);
      const fore=hand.wrist.map((x,d)=>x-hand.elbow[d]);
      const palm=hand.palmHeel.map((x,d)=>x-hand.wrist[d]);
      const cosine=fore.reduce((s,x,d)=>s+x*palm[d],0)/(Math.hypot(...fore)*Math.hypot(...palm));
      assert.ok(cosine>.999,'bent wrist');
      for(const u of [0,.33,.67,1]){
        const p=place(...rig.edgePoint(u));
        assert.ok(p[2]>.16,'edge clearance '+i+' '+p[2]);
        if(u===1)tips.push(p);
      }
    }
    poses.push(tips);
  }
  for(let i=0;i<2;i++){
    assert.ok(delta(poses[0][i],poses.at(-1)[i])<1e-6);
    const hit=poses[Math.round([.31,.63][i]*144)];
    assert.ok(hit[i][0]>1.53&&hit[1-i][0]<1.2,'crosscut reach');
  }
});

test('personal melee guards keep their lead foot, stance and grip after recovery',()=>{
  const stances=new Set();
  for(const id of crew.ids.slice(1)){
    const b=setup(id,0),k=b.kit,g=b.g;
    k.tool=0;
    const pose=surveyor.bodyPose(g,k),start=surveyor.mount(g,k);
    const feet=side=>surveyor.footPose(g,pose,side).heel;
    const right=feet(1),left=feet(-1);
    assert.equal(Math.sign(right[0]-left[0]),['gun','matter','well','time'].includes(id)?1:-1,id);
    stances.add([right[0]-left[0],right[1]-left[1]].map(n=>Math.round(n*50)).join('/'));
    k.fx={tool:0,life:0,duration:1,variant:'gravity',stroke:id};
    const end=surveyor.mount(g,k);
    for(const hand of ['arm','support']){
      assert.ok(delta(start[hand].wrist,end[hand].wrist)<.001,id);
      checkGrip(id,0,start,hand);
    }
  }
  assert.equal(stances.size,7);
});

test('flail stays continuous on release and clears the ground on recovery',()=>{
  const b=setup('well',0),k=b.kit,w=b.swarm.personal;
  k.tool=0;
  for(const spin of [.1,.3,.6,1]){
    const held=rig.flail(0,.8*spin,{winding:0,spin})[8];
    w.spin=spin;
    assert.ok(delta(held,rig.flail(0,.8*spin,w)[8])<1e-6);
    for(let j=0;j<=100;j++){
      const t=j/100;
      k.fx={tool:0,life:1-t,duration:1,variant:'gravity',stroke:'well'};
      const orb=surveyor.mount(b.g,k).at(...rig.flail(t,0,w)[8]);
      assert.ok(orb[2]>.374,'flail below ground at '+t);
    }
  }
});

test('all flail stages keep the head above ground without stretching links',()=>{
  const b=setup('well',0),k=b.kit,w=b.swarm.personal;
  k.tool=0;
  for(const stage of [0,1,2])for(let j=0;j<=100;j++){
    const t=j/100;
    k.fx={tool:0,stage,life:1-t,duration:1,variant:'gravity',stroke:'well'};
    const {at}=surveyor.mount(b.g,k),rope=rig.flail(t,0,w,k.fx,at);
    assert.ok(at(...rope[8])[2]>=.38399);
    if(j===0||j===100)assert.ok(at(...rope[8])[2]>.57,'carry the mass clear of the riverbank');
    for(let i=1;i<=8;i++)assert.ok(Math.abs(delta(rope[i],rope[i-1])-.89/8)<1e-6);
  }
});

test('personal weapons load the supporting leg and settle independently of the shared kit IDs',()=>{
  const results={};
  for(const id of crew.ids)for(const slot of [0,1]){
    const b=setup(id,slot),g=b.g,k=b.kit;
    b.swarm.meleeMain=!slot;k.tool=slot;b.enemies.length=0;g.yaw=0;
    const profile=arms.handling[id][slot];
    let compression=0,travel=0,beforeStop;
    for(let i=0;i<140;i++){
      game.tick(b,{forward:i<42?1:0,side:0,run:i<42},1/60);
      const {load,mass}=g.crewStep;
      if(i===41){
        assert.ok(Math.abs(mass-profile.mass)<.001,id+' '+slot);
        // A light blade can be far forward already at the last running step.
        // Measure travel relative to that step, not to the idle pose.
        beforeStop=b.swarm.personal.inertia.swing;
      }
      if(i>=42&&i<74){
        compression=Math.max(compression,load.sink);
        travel=Math.max(travel,b.swarm.personal.inertia.swing-beforeStop);
      }
      if(i%4===0){
        const m=surveyor.mount(g,k);
        for(const key of ['arm','support']){
          checkGrip(id,slot,m,key);
          assert.ok(m[key].elbow.every(Number.isFinite));
        }
      }
    }
    const a=g.crewStep.load;
    assert.ok(Math.hypot(a.sink,a.bias,a.check,b.swarm.personal.inertia.swing)<.012,id+' settle');
    assert.ok(compression>0&&travel>0,id+' brake');
    results[id+slot]={compression,travel};
  }
  for(const [heavy,light] of [['well0','gun0'],['wall1','time1']]){
    assert.ok(results[heavy].compression>results[light].compression*1.5);
    assert.ok(results[heavy].travel>results[light].travel*1.5);
  }
});
test('Vega and Lumi carry momentum through a sprint stop without stretching grips or chain',()=>{
  for(const id of ['well','time']){
    const b=setup(id,0),g=b.g,w=b.swarm.personal;
    b.swarm.meleeMain=true;b.kit.tool=0;b.enemies.length=0;g.yaw=0;
    let peak=0;
    for(let j=0;j<135;j++){
      game.tick(b,{forward:j<38?1:0,side:0,run:j<38},1/60);
      const {at,arm,support}=surveyor.mount(g,b.kit);
      for(const {wrist,elbow,palmHeel} of [arm,support])
        assert.ok(Math.abs(delta(elbow,wrist)+delta(wrist,palmHeel)-delta(elbow,palmHeel))<1e-6);
      if(id==='well'){
        const rope=rig.flail(0,b.time,w,null,at);
        for(let i=1;i<rope.length;i++)assert.ok(Math.abs(delta(rope[i],rope[i-1])-.89/8)<1e-6);
        assert.ok(at(...rope[8])[2]>.57);
      }
      if(j>38&&j<67)peak=Math.max(peak,w.inertia.swing);
    }
    assert.ok(peak>.045,id+' brake');
    assert.ok(Math.abs(w.inertia.swing)<.015,id+' settle');
  }
});

test('melee contact follows a planted step and the same pose clock as the blade',()=>{
  for(const [index,id] of crew.ids.entries()){
    const b=setup(id,0),k=b.kit,g=b.g;
    const contact=[.31,.415,.34,.43,.6,.51,.597,.335][index];
    g.yaw=0;b.swarm.meleeMain=true;k.tool=0;
    let beat=false,previous=0;
    for(let j=0;j<=120;j++){
      const u=arms.progress(id,j/120);
      assert.ok(u>=previous&&u<=1,id);
      previous=u;
    }
    assert.equal(previous,1);
    for(let j=0;j<110;j++){
      game.tick(b,{forward:0,side:0,holdAim:true,fire:j<5},1/72);
      if(!k.fx)continue;
      const pose=surveyor.bodyPose(g,k),mount=surveyor.mount(g,k);
      assert.ok(Math.abs(pose.t-rig.phase(k.fx,b.time))<1e-8);
      for(const {wrist,elbow,palmHeel} of [mount.arm,mount.support]){
        const line=delta(elbow,wrist)+delta(wrist,palmHeel);
        assert.ok(Math.abs(line-delta(elbow,palmHeel))<1e-6,id+' wrist');
      }
      if(!beat&&b.swarm.sweep?.beat){
        beat=true;
        assert.ok(pose.t>=contact-1e-6&&pose.t<contact+.06,id+' contact');
        assert.equal(pose.action.plant,1,id+' plant');
        assert.ok(1-k.fx.life/k.fx.duration<contact,id+' earlier hit');
      }
    }
    assert.ok(beat,id);
  }
});

test('only a fresh melee tap in the last 120 ms queues one strike and changing slots cancels it',()=>{
  for(const id of crew.ids)for(const mode of ['late','early','switch']){
    const b=setup(id,0),s=b.swarm;
    b.enemies.length=0;
    s.meleeMain=true;s.melee=mode==='early'?.19:.09;
    let starts=0;
    b.onMelee=()=>starts++;
    for(let j=0;j<132;j++){
      if(j===1&&mode==='switch')s.meleeMain=false;
      game.tick(b,{forward:0,side:0,holdAim:true,fire:j===0},1/72);
    }
    assert.equal(starts,mode==='late'?1:0,id+' '+mode);
  }
});

for(const id of crew.ids){
  test(id+' carries melee through a stop, strikes on a support leg, then replants both boots',()=>{
    const b=setup(id,0),g=b.g,k=b.kit;
    k.tool=0;
    g.yaw=g.facing=g.footYaw=Math.PI;
    b.swarm.meleeMain=true;
    b.enemies.length=0;
    b.p.x=29;b.p.y=11.6;
    let sampled=0,prev,heights;
    for(let j=0;j<250;j++){
      game.tick(b,{side:0,forward:j>=10&&j<106?1:0,holdAim:true,fire:j>=120&&j<134},1/72);
      const s=g.crewStep;
      if(j>=106&&j<116&&s.footwork){
        for(const [i,f] of s.feet.entries())assert.ok(heights[i]-f.lift<=.032,'boot snapped down');
      }
      heights=s.feet.map(f=>f.lift);
      if(j<116)continue;
      const pose=surveyor.bodyPose(g,k),p=pose.profile;
      if(pose.action?.take?.weight>.1)sampled++;
      assert.ok(s.footwork&&s.feet.some(f=>f.lock),'no support at tick '+j);
      prev=p.walk.feet.map((foot,i)=>{
        const thigh=pose.hip([-.025,(i?1:-1)*p.hips*.67,.925]);
        const toe=.116*Math.sin(foot.roll);
        const ankle=[foot.x-toe*Math.cos(foot.yaw),foot.y-toe*Math.sin(foot.yaw),
          .116+foot.lift+Math.abs(Math.sin(foot.roll))*(foot.roll<0?.18:.084)];
        const len=Math.hypot(...thigh.map((v,d)=>v-ankle[d]));
        assert.ok(len<=.862+p.rise+1.22*(p.pelvisLift||0),'leg stretched at tick '+j);
        const a=s.feet[i];
        if(prev){
          const travel=Math.hypot(a.x-prev[i].x,a.y-prev[i].y);
          assert.ok(travel<.22,'foot jumped at tick '+j);
          if(a.lock&&prev[i].lock)assert.ok(travel<.001);
        }
        return {...a};
      });
    }
    assert.ok(sampled>25);
    assert.ok(g.crewStep.footwork.index>=2);
    assert.ok(prev.every(f=>f.lock&&f.lift===0));
    assert.equal(k.fx,null);
  });
}

for(const id of crew.ids){
  test(id+' performs one chain on taps or hold, with continuous grip and support',()=>{
    for(const mode of ['single','tap','hold']){
      const b=setup(id,0),k=b.kit,g=b.g,s=b.swarm;
      b.enemies.length=0;s.meleeMain=true;k.tool=0;g.yaw=g.facing=0;
      const stages=[],contacts=[];
      let last,prev,boots,done=false;
      for(let j=0;j<390;j++){
        const tap=mode==='tap'&&last&&!last.last&&Math.abs((b.time-last.time)*72-6)<.01;
        const down=!done&&(mode==='hold'?!last?.last:j===12||!!tap)&&j>=12;
        game.tick(b,{forward:0,side:0,fire:down,holdAim:true},1/72);
        const a=s.sweep,m=surveyor.mount(g,k);
        if(a&&last!==a){
          stages.push(a.stage);
          if(last){
            assert.equal(a.stage,last.stage+1);
            assert.equal(k.fx.from.stage,last.stage);
            assert.ok(delta(m.arm.wrist,prev.arm.wrist)<.19,'lead hand jumped');
            assert.ok(delta(m.support.wrist,prev.support.wrist)<.19,'off hand jumped');
          }
        }
        if(a?.beat&&contacts.at(-1)!==a.stage)contacts.push(a.stage);
        if(a){
          const feet=g.crewStep.feet;
          assert.ok(feet.some(f=>f.lock),'no planted boot at '+j);
          for(const [i,f] of feet.entries()){
            if(boots?.[i].lock&&f.lock)assert.ok(Math.hypot(f.x-boots[i].x,f.y-boots[i].y)<1e-6);
            assert.ok(Number.isFinite(f.x+f.y+f.lift));
          }
          boots=feet.map(f=>({...f}));
          checkGrip(id,0,m,'arm');checkGrip(id,0,m,'support');
        }
        if(last&&!a)done=true;
        last=a;prev=m;
        if(done&&!s.melee&&!g.crewStep.footwork?.arc)break;
      }
      const expected=mode==='single'?[0]:id==='rush'?[0,1,2,3]:[0,1,2];
      assert.deepEqual(stages,expected,mode);
      assert.deepEqual(contacts,expected);
      assert.ok(done&&g.crewStep.feet.every(f=>f.lock));
    }
  });
}

test('sprint breaks a queued attack and directional input can steer the follow-up',()=>{
  const b=setup('bot',0),s=b.swarm;
  b.enemies.length=0;s.meleeMain=true;b.g.yaw=b.g.facing=0;
  for(let i=0;i<37;i++)game.tick(b,{forward:0,side:i>7?1:0,fire:true},1/72);
  assert.equal(s.sweep.stage,1);
  assert.ok(s.sweep.yaw>1);
  game.tick(b,{side:1,forward:0,run:true,fire:false},1/72);
  assert.equal(s.sweep,null);
  for(let i=0;i<50;i++)game.tick(b,{side:0,forward:0,fire:false},1/72);
  assert.equal(s.sweep,null);
});

test('braking during a live combo plants the support leg before the next cut',()=>{
  for(const id of crew.ids){
    const b=setup(id,0),g=b.g;
    b.kit.tool=0;b.swarm.meleeMain=true;
    b.enemies.length=0;b.p.x=29;b.p.y=11.6;
    g.yaw=g.facing=g.footYaw=Math.PI;
    let prev,landed=0;
    for(let j=0;j<365;j++){
      const frame=j>>1;
      const forward=frame<39||frame>=109&&frame<156?1:0;
      const fire=frame>=(id==='well'?1:36)&&frame<90||frame>=139;
      game.tick(b,{side:0,forward,fire},1/72);
      const s=g.crewStep;
      if(!s.footwork||!b.swarm.sweep){prev=null;continue}
      assert.ok(s.feet.some(f=>f.lock),id+' off the ground '+j);
      if(prev)for(const [i,f] of s.feet.entries()){
        const d=Math.hypot(f.x-prev[i].x,f.y-prev[i].y);
        assert.ok(d<.2,id+' late step '+j);
        if(f.lock&&prev[i].lock)assert.ok(d<.001,id+' drift '+j);
      }
      prev=s.feet.map(f=>({...f}));
      landed++;
    }
    assert.ok(landed>20,id);
  }
});

function thrustTrial(mode){
  const b=setup('gun',0),s=b.swarm,dt=1/72;
  s.meleeMain=true;b.kit.tool=0;b.g.yaw=0;
  const near=b.enemies[0];
  Object.assign(near,{x:21.4,y:12,hp:20});
  const far={...near,x:23.08,seed:2.3};
  b.enemies.push(far);
  if(mode==='miss')b.enemies.length=0;
  const cover=game.coverEnd;
  let first,second,hold=0;
  try{
    for(let j=0;j<70;j++){
      b.time+=dt;b.reload=Math.max(0,b.reload-dt);
      if(b.kit.fx&&(b.kit.fx.life-=dt)<=0)b.kit.fx=null;
      swarm.weapons(b,{melee:j<3},dt,0);
      const a=s.sweep;
      if(a?.stop>0)hold+=Math.min(dt,a.stop);
      if(near.hp<20&&!first){
        first=b.time;
        if(mode==='cover')game.coverEnd=(from,to)=>to[0]>22.7?from:to;
      }
      if(far.hp<20&&!second)second=b.time;
    }
  }finally{game.coverEnd=cover}
  return {first,second,hold,hits:s.personal.hits[0]};
}
test('a piercing blade hits front to back with a single attacker pause',()=>{
  const {first,second,hold,hits}=thrustTrial();
  assert.ok(second-first>.035);
  assert.ok(Math.abs(hold-.033)<1e-6);
  assert.equal(hits,2);
});
test('pending contact respects new cover and a miss never triggers impact stop',()=>{
  const blocked=thrustTrial('cover');
  assert.ok(blocked.first);
  assert.equal(blocked.second,undefined);
  assert.equal(blocked.hits,1);
  const miss=thrustTrial('miss');
  assert.equal(miss.hold,0);
  assert.equal(miss.hits,0);
});

test('only empty ground slams play the terrain cue and never cause hit stop',()=>{
  for(const id of crew.ids){
    const b=setup(id,0),cues=[];
    b.enemies.length=0;
    b.swarm.meleeMain=true;b.kit.tool=0;
    b.onMelee=(info,weapon)=>{if(info.ground)cues.push([info.id,weapon])};
    for(let j=0;j<420;j++){
      game.tick(b,{forward:0,side:0,fire:true},1/72);
      assert.ok(!b.swarm.sweep?.stop);
      if(b.swarm.sweep?.last&&b.swarm.sweep.beat)break;
    }
    assert.deepEqual(cues,['well','bot'].includes(id)?[[id,'personal']]:[]);
  }
});

test('both Raon pistols reach shoulder height before alternating fire',()=>{
  const b=setup('rush',1);
  b.kit.tool=1;b.time=1;b.swarm.personal.focus=1;
  const {support}=surveyor.mount(b.g,b.kit);
  assert.ok(support.wrist[0]-support.shoulder[0]>.49);
  assert.ok(Math.abs(support.wrist[2]-support.shoulder[2])<.10);
});
test('charged rail braces down and forward before release',()=>{
  const b=setup('gun',1);b.kit.tool=1;b.time=1;
  const shoulder=()=>surveyor.mount(b.g,b.kit).arm.shoulder;
  const rest=shoulder();b.swarm.personal.charge=1;
  assert.ok(shoulder()[2]<rest[2]-.035);
  assert.ok(shoulder()[0]>rest[0]+.018);
});
test('continuous sprayer resists pressure without a rifle kick on every tick',()=>{
  const b=setup('matter',1);b.kit.tool=1;
  const pts=[];
  for(let j=0;j<96;j++){
    const dt=1/72;
    b.time+=dt;b.reload=Math.max(0,b.reload-dt);
    if(b.kit.fx&&(b.kit.fx.life-=dt)<=0)b.kit.fx=null;
    swarm.weapons(b,{fire:true},dt,0);
    if(j>35)pts.push(surveyor.mount(b.g,b.kit).at()[0]);
  }
  assert.ok(Math.max(...pts)-Math.min(...pts)<.05);
});

test('ranged impact motion starts at a damaged target and never follows a miss',()=>{
  for(const id of crew.ids){
    const b=setup(id,1),w=b.swarm.personal;
    b.swarm.meleeMain=false;
    for(let j=0;j<140&&!w.hits[1];j++){
      b.time+=1/72;b.reload=Math.max(0,b.reload-1/72);
      swarm.weapons(b,{fire:id==='well'?j<6||j===37:j<44},1/72,0);
      assert.equal(w.fx.some(f=>f.kind==='strikeJet'),w.hits[1]>0,id);
    }
    assert.ok(w.hits[1],id);
  }
});

function linkSteps(b,key,frames){
  const dt=1/72;
  for(let i=0;i<frames;i++){
    b.time+=dt;b.reload=Math.max(0,b.reload-dt);
    b.swarm.melee=Math.max(0,b.swarm.melee-dt);
    if(b.kit.fx&&(b.kit.fx.life-=dt)<=0)b.kit.fx=null;
    swarm.weapons(b,key?{[key]:true}:{},dt,0);
  }
}
for(const id of crew.ids)test('weapon link both ways · '+id,()=>{
  const b=setup(id,0),w=b.swarm.personal;
  function bullet(){
    linkSteps(b,'fire',id==='gun'?24:5);
    if(id==='well'){linkSteps(b,null,4);linkSteps(b,'fire',1)}
    linkSteps(b,null,74);
  }
  b.kit.ammo=30;
  bullet();
  assert.equal(w.hits[1]>0,true);
  assert.equal(w.lastLink,undefined);
  const before=b.kit.ammo;
  linkSteps(b,'melee',8);linkSteps(b,null,93);
  assert.equal(w.lastLink?.kind,'reclaim');
  assert.equal(b.kit.ammo,before+2);
  Object.assign(b.enemies[0],{x:b.p.x+2.25,y:b.p.y,hp:20});
  bullet();
  assert.equal(w.lastLink?.kind,'crosscut');
  assert.ok(w.lastLink.targets>0);
});
test('weapon link needs damage within the window and never overfills cells',()=>{
  const b=setup('rush',0),w=b.swarm.personal;
  linkSteps(b,'fire',2);linkSteps(b,null,10);
  linkSteps(b,'melee',5);linkSteps(b,null,51);
  assert.equal(w.lastLink?.cells,1);
  assert.equal(b.kit.ammo,b.supply.capacity);
  const first=w.lastLink;
  linkSteps(b,null,180);linkSteps(b,'fire',3);linkSteps(b,null,6);
  assert.equal(w.lastLink,first);
  linkSteps(b,'melee',6);linkSteps(b,null,60);
  assert.equal(w.lastLink,first);
  arms.clear(b);
  assert.equal(b.swarm.personal.lastLink,undefined);
  b.enemies[0].y=24;
  linkSteps(b,'fire',5);linkSteps(b,null,14);
  b.enemies[0].y=12;
  linkSteps(b,'melee',6);linkSteps(b,null,60);
  assert.equal(b.swarm.personal.lastLink,undefined);
});

test('weapon link stops at cover and only cuts once per volley',()=>{
  const b=setup('gun',0),w=b.swarm.personal;
  linkSteps(b,'melee',5);linkSteps(b,null,68);
  const anchor=b.enemies[0];
  Object.assign(anchor,{x:b.p.x+4.5,y:b.p.y});
  for(const y of [-2,2]){
    game.spawn(b,'brine',0);
    Object.assign(b.enemies.at(-1),{x:anchor.x,y:anchor.y+y,hp:8,small:true});
  }
  const cover=game.coverEnd;
  try{
    game.coverEnd=(from,to)=>to[1]>anchor.y+1?from:to;
    linkSteps(b,'fire',28);linkSteps(b,null,12);
    assert.equal(w.lastLink?.targets,2);
    assert.equal(b.enemies[1].hp,7);
    assert.equal(b.enemies[2].hp,8);
    assert.equal(w.fx.filter(v=>v.kind==='crosscut').length,1);
  }finally{game.coverEnd=cover}
});
test('weapon link ignores a lingering spore after a melee hit',()=>{
  const b=setup('life',0),w=b.swarm.personal;
  linkSteps(b,'fire',1);linkSteps(b,null,22);
  assert.equal(w.hits[1],1);
  linkSteps(b,'melee',8);linkSteps(b,null,38);
  assert.equal(w.lastLink?.kind,'reclaim');
  game.spawn(b,'brine',0);
  Object.assign(b.enemies.at(-1),{x:22.25,y:12,hp:8,small:true});
  linkSteps(b,null,5);
  assert.equal(w.hits[1],2);
  assert.equal(w.lastLink?.kind,'reclaim');
  assert.ok(arms.linkReady(b,false));
});

function playSteps(b,n,input={}){
  for(let j=0;j<n;j++)game.tick(b,{forward:0,side:0,...input},1/72);
}
function prepareAttack(b,options={}){
  const e=b.enemies[0];
  Object.assign(e,{small:false,x:b.p.x+2.35,y:b.p.y,wait:0,attack:1,age:2,
    line:{x:b.p.x+2.35,y:b.p.y,dx:-1,dy:0,length:5,bend:0},...options});
  b.swarm.personal.open={melee:false,until:b.time+2.4};
  return e;
}
test('tactical link interrupts the actual windup, not an already released wave',()=>{
  const b=setup('wall',0),e=prepareAttack(b);
  playSteps(b,5,{melee:true});playSteps(b,74);
  assert.equal(e.attack,0);assert.equal(e.line,null);assert.equal(b.surges.length,0);
  assert.ok(e.x>23);
  const c=setup('wall',0);prepareAttack(c,{attack:.01});
  playSteps(c,4,{melee:true});playSteps(c,18);
  assert.equal(c.surges.length,1);
});
test('tactical link breaks a quartz plate only during a valid opening',()=>{
  const b=setup('rush',0),e=prepareAttack(b,{type:'quartz'});
  playSteps(b,4,{melee:true});playSteps(b,17);
  assert.ok(e.recover>0&&e.hp<20&&!e.attack);
  const d=setup('rush',0),o=prepareAttack(d,{type:'quartz',attack:0,dash:.9,dx:0,dy:0});
  playSteps(d,5,{melee:true});playSteps(d,18);
  assert.equal(o.hp,20);assert.ok(o.dash>0);
});
test('tactical link requires more pressure on a crown and protects committed attacks',()=>{
  for(const [final,rush,strain,broken] of [[false,true,0,true],[true,false,0,false],[true,false,2,true],[true,true,4,false]]){
    const b=setup('rush',0),e=prepareAttack(b,{chief:{final,hp:20},rush,strain});
    linkSteps(b,'melee',6);linkSteps(b,null,22);
    assert.equal(e.attack===0,broken);
    if(broken){
      assert.ok(e.recover>0&&e.resistUntil>b.time);
      e.attack=1;
      assert.equal(arms.interruptible(b,e),false);
    }
  }
});
test('Teo can still guard after a shield swing and pushes out both flanks only once',()=>{
  const b=setup('wall',0),e=b.enemies[0];
  playSteps(b,2,{melee:true});
  assert.ok(b.swarm.guardUntil>b.time);
  assert.ok(signals.guard(b));
  Object.assign(e,{x:b.p.x+.95,attack:.03});
  game.spawn(b,'quartz',1);
  const rear=b.enemies[1];
  Object.assign(rear,{x:b.p.x-1,y:b.p.y,small:true,hp:1,age:2,attack:.67});
  playSteps(b,6);
  assert.equal(b.kit.shield,100);
  assert.ok(rear.throwMove&&e.throwMove);
  assert.equal(rear.attack,0);
  const push=rear.throwMove;
  arms.parry(b,rear);
  assert.equal(rear.throwMove,push);
});
test('tactical link manual parry opens one counter, passive and early guard do not',()=>{
  for(const time of [.08,.35]){
    const b=setup('wall',0),w=b.swarm.personal,e=b.enemies[0];
    Object.assign(e,{x:b.p.x+.9,attack:time,dx:1,dy:0});
    assert.ok(signals.guard(b));playSteps(b,30);
    assert.equal(b.kit.shield,100);
    assert.equal(w.counterUntil>b.time,time<.18);
    if(time<.18){
      playSteps(b,7,{melee:true});playSteps(b,20);
      assert.equal(w.counterUntil,undefined);
      assert.equal(w.lastLink?.counter,true);
    }
  }
});
test('tactical link a defeated front enemy can knock down a second rank once',()=>{
  const b=setup('wall',0);
  const e=prepareAttack(b,{small:true,hp:1});
  game.spawn(b,'brine',1);
  const o=b.enemies[1];
  Object.assign(o,{x:e.x+3.38,y:e.y,hp:8,small:true,attack:.9});
  linkSteps(b,'melee',5);
  for(let j=0;j<56;j++){
    linkSteps(b,null,1);
    swarm.animateFalls(b);
  }
  assert.equal(o.attack,0);
  assert.ok(o.staggerEnd>0&&o.x>e.x+3.4);
  assert.equal(b.swarm.total,1);
});

test('tactical link all 16 techniques have distinct names and physical effects',()=>{
  const names=new Set();
  for(const id of crew.ids){
    const b=setup(id,0),w=b.swarm.personal,e=b.enemies[0];
    const startX=b.p.x;
    e.hp=80;e.weaponKey=++w.serial;
    b.kit.shield=65;
    if(id==='life')e.infectedUntil=3;
    if(id==='matter')e.frostUntil=3;
    if(id==='bot'||id==='time')e.x+=2;
    w.open={melee:false,until:2.4,key:e.weaponKey,p:{x:e.x,y:e.y}};
    linkSteps(b,'melee',7);
    for(let j=0;j<95&&!w.lastLink;j++)linkSteps(b,null,1);
    assert.equal(w.lastLink?.name,arms.title(b,true),id);
    names.add(w.lastLink.name);
    if(id==='life')assert.equal(b.kit.shield,69);
    if(id==='well')assert.ok(e.throwMove.lift>.5);
    if(id==='gun')assert.ok(e.hp<=76);
    if(id==='wall')assert.ok(e.throwMove.ram&&e.throwMove.d>=4);
    if(id==='rush')assert.ok(b.p.x>startX+.48);
    if(id==='time')assert.ok(w.afterCut&&b.p.x>startX+1);
    if(id==='bot')assert.ok(Math.cos(e.throwMove.dir)<0);
    if(id==='matter')assert.ok(e.hp<=77);
    const c=setup(id,1),v=c.swarm.personal,o=c.enemies[0];
    v.open={melee:true,until:2.4};
    linkSteps(c,'fire',id==='gun'?20:4);
    if(id==='well'){linkSteps(c,null,4);linkSteps(c,'fire',1)}
    for(let j=0;j<120&&!v.lastLink;j++)linkSteps(c,null,1);
    assert.equal(v.lastLink?.name,arms.title(c,false),id);
    names.add(v.lastLink.name);
    if(id==='rush')assert.ok(v.volley&&c.g.vz>0);
    if(id==='gun')assert.ok(v.retreat.len>2);
    if(id==='wall')assert.ok(v.rpm>.94);
    if(id==='matter')assert.ok(o.staggerEnd>c.time+.99);
    if(id==='bot')assert.ok(o.throwMove.lift>1&&v.salvo);
    if(id==='well')assert.ok(v.trap);
    if(id==='life')assert.ok(o.infectedUntil>c.time+3);
    if(id==='time')assert.ok(v.afterCut);
  }
  assert.equal(names.size,16);
});
test('tactical link stops shield knockback at rock cover and deals one impact',()=>{
  const b=setup('wall',0),e=prepareAttack(b,{small:true,hp:20});
  const cover=game.coverEnd;
  try{
    game.coverEnd=(from,to)=>to[0]>24?from:to;
    linkSteps(b,'melee',5);linkSteps(b,null,30);
    const hp=e.hp;
    linkSteps(b,null,45);
    assert.ok(e.x<=24&&e.x>23.8);
    assert.equal(e.hp,hp-1);
  }finally{game.coverEnd=cover}
});

for(const id of crew.ids)test('Q finisher · '+id+' · manual, charged by link, independent, ends and locks',()=>{
  const b=setup(id,0),w=b.swarm.personal,art=arts.data(b);
  assert.equal(arms.castFinish(b),false);
  b.kit.ammo=25;art.meter=23;
  linkSteps(b,'fire',id==='gun'?20:5);
  if(id==='well'){linkSteps(b,null,4);linkSteps(b,'fire',1)}
  linkSteps(b,null,73);linkSteps(b,'melee',8);linkSteps(b,null,80);
  assert.ok(w.readyUntil>b.time&&!w.finish);
  assert.ok(arms.finishReady(b));
  const ammo=b.kit.ammo,charge=art.meter,next=art.next;
  Object.assign(b.enemies[0],{x:b.p.x+2.6,y:b.p.y,hp:60,attack:0,wait:99,throwMove:null});
  assert.ok(arms.castFinish(b));
  assert.equal(arms.finishReady(b),false);
  assert.equal(arms.castFinish(b),false);
  assert.equal(arts.castSecond(b,game.escapeStep),false);
  assert.equal(crew.cast(b,game.escapeStep),false);
  assert.equal(art.meter,charge);
  assert.equal(art.next,next);
  linkSteps(b,null,38);
  if(id==='time')assert.equal(arts.echoActors(b).length,1);
  linkSteps(b,null,85);
  assert.ok(!w.finish&&w.result.hits>0);
  assert.equal(art.meter,charge+5);
  assert.equal(w.result.bonus,5);
  assert.equal(b.kit.ammo,ammo);
  assert.ok(w.coolUntil>b.time);
  assert.equal(arms.castFinish(b),false);
});
for(const id of ['rush','wall'])test('Q finisher · '+id+' · feet travel with the drive, including recovery',()=>{
  const b=setup(id,0);
  b.enemies.length=0;b.g.yaw=0;
  const tick=()=>game.tick(b,{forward:0,side:0},1/72);
  for(let j=0;j<30;j++)tick();
  const start=b.p.x;
  b.swarm.personal.readyUntil=b.time+4;
  assert.ok(arms.castFinish(b));
  for(let j=0;j<145;j++){
    tick();
    for(const foot of b.g.crewStep.feet){
      assert.ok(Math.hypot(foot.x-b.p.x,foot.y-b.p.y)<.7,'boot left behind at tick '+j);
    }
  }
  assert.ok(b.p.x-start>5);
  assert.ok(!b.swarm.personal.finish);
});
test('Q auras use eight moving geometries with identical ink and grip, only during readiness',()=>{
  // Record geometry only. Deliberately strip out gradients and ink changes.
  const {draw}=vm.runInNewContext(fs.readFileSync(require.resolve('../personal-fx.js'),'utf8')+';PersonalFx',{
    PersonalArms:arms,PersonalModels:{emit:Object.fromEntries(crew.ids.map(id=>[id,[255,255,255]]))},
    PlanetSurface:{height:()=>0},Surveyor:{mount:()=>({at:()=>[.32,.23,1]})}
  });
  const shapes=new Set(),motions=new Set();
  for(const id of crew.ids){
    const b=setup(id,1),w=b.swarm.personal;
    b.kit.tool=1;b.swarm.crew.active=null;
    const capture=()=>{
      const path=[],record=(...p)=>{assert.ok(p.every(Number.isFinite));path.push(...p)};
      const ctx={lineTo:record,moveTo:record,arc:record,createRadialGradient:()=>({addColorStop(){}})};
      for(const method of ['save','restore','beginPath','closePath','fill','stroke','fillRect'])ctx[method]=()=>{};
      draw(ctx,b,(x,y,z)=>[(x-b.p.x)*80,(y-b.p.y)*40-z*67],1,()=>{});
      return path;
    };
    const base=capture();
    w.readyUntil=b.time+3;
    const a=capture().slice(base.length);
    b.time+=.18;
    const next=capture().slice(base.length);
    assert.ok(a.length>80&&next.length>80,id);
    assert.notDeepEqual(a,next,id);
    shapes.add(JSON.stringify(a));
    motions.add(JSON.stringify(next.map((v,i)=>v-(a[i]||0))));
    w.readyUntil=b.time;
    assert.equal(capture().length,base.length,id);
  }
  assert.equal(shapes.size,8);assert.equal(motions.size,8);
});
test('crowd visibility follows the camera, including a thrown enemy crossing the suit',()=>{
  const b=setup('rush',1),p=b.p;
  const testView=(dir=1)=>planet.coverPilot(b,p,b.g,[dir,0,0],[0,.6*dir,.8],[0,.8*dir,-.6]);
  assert.ok(!testView());
  const e=b.enemies[0];
  Object.assign(e,{x:p.x,y:p.y-2,throwZ:1});
  assert.ok(testView());
  assert.ok(!testView(-1));
  b.swarm.falling=[b.enemies.shift()];
  assert.ok(testView());
  e.throwZ=6;
  assert.ok(!testView());
  e.throwZ=0;e.x=p.x+3;
  assert.ok(!testView());
});
test('link direction and all eight casts have distinct motion even with a single ink',()=>{
  const {draw}=vm.runInNewContext(fs.readFileSync(require.resolve('../personal-fx.js'),'utf8')+';PersonalFx',{
    PersonalArms:arms,PersonalModels:{emit:Object.fromEntries(crew.ids.map(id=>[id,[180,180,180]]))}
  });
  const shapes=new Set();
  for(const id of crew.ids){
    const b=setup(id,1),w=b.swarm.personal;
    b.kit.tool=1;
    function trace(){
      const path=[],record=(...args)=>{assert.ok(args.every(Number.isFinite));path.push(...args)};
      const ctx={globalAlpha:1,lineTo:record,arc:record,createRadialGradient:()=>({addColorStop(){}})};
      for(const key of ['save','restore','beginPath','closePath','fill','stroke','fillRect'])ctx[key]=()=>{};
      draw(ctx,b,(x,y,z)=>[(x-b.p.x)*35,(y-b.p.y)*24-z*28],1,()=>{});
      return path;
    }
    const tech={kind:'tech',id,m:true,p:b.p,z:b.enemies[0],time:b.time-.15,life:.48,yaw:0,arms:[b.enemies[0]]};
    w.fx=[tech];
    const close=trace();
    tech.m=false;
    assert.notDeepEqual(close,trace(),id);
    w.fx=[];w.readyUntil=b.time+2;
    assert.ok(arms.castFinish(b));
    b.time+=.42;
    const a=trace();
    b.time+=.12;
    assert.notDeepEqual(a,trace(),id);
    shapes.add(JSON.stringify(a));
  }
  assert.equal(shapes.size,8);
});
test('Q aura follows actual availability while exclusive actions run and through timeout',()=>{
  const b=setup('rush',0),w=b.swarm.personal,art=arts.data(b);
  w.readyUntil=b.time+4;
  for(const key of ['ult','motion','returning']){
    art[key]={};
    assert.equal(arms.finishReady(b),false);
    assert.equal(arms.castFinish(b),false);
    delete art[key];
    assert.ok(arms.finishReady(b));
  }
  b.swarm.crew.active={id:'rush'};
  assert.equal(arms.finishReady(b),false);
  b.swarm.crew.active=null;
  w.coolUntil=b.time+1;
  assert.equal(arms.finishReady(b),false);
  b.time+=1;
  assert.ok(arms.finishReady(b));
  b.time+=3;
  assert.equal(arms.finishReady(b),false);
  assert.equal(arms.castFinish(b),false);
});
test('Q finisher · expiry, obstruction, miss, upgrade, and no ultimate stacking',()=>{
  const b=setup('gun',1),w=b.swarm.personal,art=arts.data(b);
  w.readyUntil=b.time+.1;
  linkSteps(b,null,9);assert.equal(arms.castFinish(b),false);
  w.readyUntil=b.time+4;art.ult={id:'gun'};
  assert.equal(arms.castFinish(b),false);
  art.ult=null;w.mods=[2,2];art.meter=12;
  const cover=game.coverEnd;
  try{
    game.coverEnd=(from,to)=>to[0]>21?from:to;
    assert.ok(arms.castFinish(b));
    linkSteps(b,null,113);
    assert.equal(w.result.hits,0);assert.equal(art.meter,12);
  }finally{game.coverEnd=cover}
  linkSteps(b,null,490);
  w.readyUntil=b.time+4;
  assert.ok(arms.castFinish(b));linkSteps(b,null,108);
  assert.equal(w.result.bonus,9);assert.equal(art.meter,21);
});
test('Slo Raon keeps the fourth slash and narrows only the basic opening strokes',()=>{
  const baseline=setup('rush',0),patrol=setup('rush',0);
  patrol.slo={};
  for(const b of [baseline,patrol])swarm.weapons(b,{melee:true},1/60,0);
  const a=baseline.swarm.sweep,r=patrol.swarm.sweep;
  assert.ok(r.reach<a.reach&&r.arc<a.arc&&r.duration>a.duration);
  assert.equal(arms.chains.rush[3][5],Math.PI);
});
test('Lumi earns one pulse and a jump charge on real echo hits in all away defenses',()=>{
  for(const leg of [1,2,3]){
    const b=setup('time',0),s=b.swarm;
    s.leg=leg;b.kit.shield=80;b.time=1;
    for(let i=0;i<2;i++)s.personal.shots.push({kind:'echo',p:{x:20,y:12},z:{x:23,y:12},yaw:0,time:0,end:.1,kills:0,power:1});
    swarm.weapons(b,{},1/60,0);
    assert.equal(b.kit.shield,82);
    assert.equal(s.crew.traceUntil,5);
  }
});
test('Lumi recovers once for a pair of delayed hits and cannot bank excess shield',()=>{
  const b=setup('time',0),e=b.enemies[0],s=b.swarm;
  b.slo={};b.kit.shield=80;
  const echo=()=>({kind:'echo',p:{x:20,y:12},z:{x:23,y:12},yaw:0,time:0,end:.1,kills:0,power:1});
  b.time=1;
  s.personal.shots.push(echo(),echo());
  swarm.weapons(b,{},1/60,0);
  assert.equal(e.hp,18);
  assert.equal(b.kit.shield,82);
  b.time+=2.79;crew.refraction(b,8);assert.equal(b.kit.shield,82);
  b.time+=.02;crew.refraction(b,8);assert.equal(b.kit.shield,90);
  b.time+=2.81;crew.refraction(b,8);assert.equal(b.kit.shield,98);
  b.time+=2.81;crew.refraction(b,8);assert.equal(b.kit.shield,100);
  b.time+=2.81;e.y=19;s.personal.shots.push(echo());
  b.kit.shield=20;swarm.weapons(b,{},1/60,0);assert.equal(b.kit.shield,20);
});

test('regroup renders only live personal effects, even after the weapon update stops',()=>{
  const {draw}=vm.runInNewContext(fs.readFileSync(require.resolve('../personal-fx.js'),'utf8')+';PersonalFx',{
    PersonalArms:arms,PersonalModels:{emit:{well:[170,130,255]}},
    PlanetSurface:{height:()=>0},Surveyor:{mount:()=>({at:()=>[.32,.23,1]})}
  });
  const b=setup('well',1),w=b.swarm.personal;
  b.mode='regroup';b.time=125.9153999999967;
  const crash={kind:'crash',p:b.p,z:b.p,yaw:0,time:125.53954999999678,life:.34};
  let gradients=0;
  const ctx={createRadialGradient(...args){
    assert.ok(Number.isFinite(args[5])&&args[5]>0,'positive radius');
    gradients++;return {addColorStop(){}};
  }};
  for(const key of ['save','restore','beginPath','closePath','lineTo','moveTo','fill','stroke','arc','fillRect'])ctx[key]=()=>{};
  const paint=()=>draw(ctx,b,(x,y,z)=>[x*80,y*40-z*67],1,()=>{});
  w.fx=[];paint();const base=gradients;
  w.fx=[crash,{...crash,time:b.time+1},{...crash,life:0}];
  gradients=0;paint();assert.equal(gradients,base);
  w.fx.push({...crash,time:b.time-.12});gradients=0;paint();
  assert.equal(gradients,base+1);
});

test('sealed Slo sites only convert newly collected samples after a clean escape',()=>{
  for(const [major,tier,cost,gain] of [['well','normal',5,7],['life','hard',9,5],['rush','normal',12,3],['time','easy',9,0]]){
    const b=game.start(6);
    crew.equip(b,{major});
    arms.equip(b);
    patrol.start(b,tier);
    const z=b.slo.zones[0];
    Object.assign(b.p,{x:z.x,y:z.y});
    patrol.walk(b,game.begin);
    b.swarm.next=999;
    b.kit.shield=0;
    const sample=n=>{
      b.drops.push({x:b.p.x,y:b.p.y,amount:n,type:'quartz',pull:.3});
      game.tick(b,{forward:0,side:0},1/60);
      assert.equal(b.drops.length,0);
    };
    b.impact={time:b.time};
    sample(cost);
    assert.equal(b.kit.shield,0);
    b.impact.time-=1.5;
    b.rules.drain=true;sample(cost);b.rules.drain=false;
    const banked=major==='life'||major==='well';
    sample(cost-1);
    assert.equal(b.kit.shield,banked?gain:0);
    sample(1);
    assert.equal(b.kit.shield,banked?2*gain:gain);
    if(gain)assert.match(patrol.hint(b),/보호막/);
    b.kit.shield=34;sample(cost*2);
    assert.equal(b.kit.shield,gain?35:34);
    assert.equal(b.bag.quartz,cost*5);
  }
});

test('Navigator consecutive impacts drain the shield and never overcharge suit wear',()=>{
  const b=setup('rush',1);
  b.rules={tier:'easy',damage:.7,supply:1.3};
  b.enemies=[];
  b.swarm.leg=1;
  b.swarm.chief={};
  function crest(time){
    b.time=time;b.hurt=0;
    b.surges=[{x:b.p.x-.1,y:b.p.y,dx:1,dy:0,bend:0,length:6,u:0,hit:false}];
    game.tick(b,{side:0,forward:0},1/60);
    return b.impact;
  }
  assert.equal(crest(1).absorbed,12);
  assert.equal(crest(2).absorbed,20);
  assert.equal(crest(9).absorbed,12);
  b.kit.shield=4;
  const impact=crest(10);
  assert.equal(impact.absorbed,4);
  assert.equal(impact.wear,6);
  assert.equal(b.kit.durability,94);
});
