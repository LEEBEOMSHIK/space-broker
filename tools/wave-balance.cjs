// node tools/wave-balance.cjs [number-of-pairs] > playtest/balance.json
// Same real wave ticks and inputs as the browser, without drawing. Both pilots
// compare a direct defense with a perimeter search, without reading hidden coordinates.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=['voyage','world-assets','field-environment','surveyor','field-kit','planet','crawler','battlefields','gas-forms','bank-signals','bank-events','bank-swarm','field-crew','personal-arms','field-run','cabin-finish','bank-cabin','gas-defense'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
const math=Object.create(Math);
const {swarm,arms,game,cabin,events,signals,guard,kit,voyage,world,fields,regions,crew,arts,run}=new Function('Image','SceneGraphics','Math',src+'\nreturn {swarm:BankSwarm,arms:PersonalArms,game:GasDefense,cabin:BankCabin,events:BankEvents,signals:BankSignals,guard:BankSignals.guard,kit:FieldKit,voyage:Voyage,world:PlanetSurface,fields:Battlefields,regions:FieldEnvironment.regions,crew:FieldCrew,arts:CrewArts,run:FieldRun}')(class{},null,math);
// node tools/wave-balance.cjs 7 --crew --personal --react [--evade-chiefs]
// Paired control for the contact timing change. Only the headless simulation
// gets this override. Keep the boss timings, spawn tables and pilot unchanged.
if(process.argv.includes('--short-contact'))signals.contact.windup=.4;
// --surface exercises Neve and Tal separately. Add --convoy to isolate the return defense.
const surface=process.argv.includes('--surface');
const personal=surface||process.argv.includes('--personal');
const evadeChiefs=process.argv.includes('--evade-chiefs');
const compare=process.argv.includes('--compare');
// Optional counterplay comparison. The standard --crew policy stays unchanged.
const react=surface||process.argv.includes('--react');
// --ranged chooses sync, the equipped receiver's part, then class specialization.
const ranged=process.argv.includes('--ranged');
const receiver=process.argv.find(arg=>arg.startsWith('--receiver='))?.slice(11)||'pulse';
if(ranged)assert.ok(Object.hasOwn(run.receivers,receiver));
const build=process.argv.includes('--build'); // weapon, mastery, then class specialization
// --arsenal compares pre-equipped pairs without picking up extra cells from chests.
const arsenal=process.argv.includes('--arsenal');
const pairs={moon:'prism',gravity:'nova'};
const dt=1/60;
// --difficulty runs matched Slo landings with identical input and cache RNG.
const contracts=new Function(fs.readFileSync(path.join(__dirname,'../contracts.js'),'utf8')+'\nreturn Contracts')();
let rules;
function play(seed,loadout,cadence,useGuard,leg,choice){
  let n=seed;
  math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
  world.setArena(fields.forLeg(leg));
  const b=game.start(6),s=b.swarm;
  cabin.board(b);
  if(rules)b.rules=rules;
  if(surface){b.cellFraction=0;b.onZoneEntry=voyage.checkpointZone;s.buffer=true}
  if(leg!==undefined){
    s.leg=leg;s.form=voyage.forms[leg];b.kit.region=regions[voyage.route[leg]];
    Object.assign(b.kit.mods,{thermal:true,cryo:true,pressure:true});
  }
  const pair=pairs[loadout];
  events.prepare(b,false,choice&&loadout==='hammer'?['gravity']:pair?[loadout,pair]:[]);
  if(choice)assert.ok(crew.equip(b,choice));
  for(let i=0;i<300;i++){
    if(i===75)cabin.use(b);
    if(cabin.step(b,{forward:i<75||i>=140?1:0,side:0,run:false},dt))break;
  }
  assert.ok(b.cabin.outside);
  if(choice&&personal)arms.equip(b);
  game.begin(b);
  if(pair){events.cycle(b,true);events.cycle(b,false)}
  const timed=choice&&loadout==='hammer'&&process.argv.includes('--timed');
  const history={ready:[],used:[],checkpoints:[]};
  const echoTiming=choice?.major==='time'&&personal&&process.argv.includes('--echo-timing');
  if(personal&&choice?.major==='time')history.echo={beats:0,armed:0,enhanced:0,hits:0,misses:0,stopped:0,interrupted:0,held:0,splash:0,splashInterrupts:0};
  const bearings=personal&&choice?{swings:0,shots:0,bursts:0,finishers:0,drones:0,errors:0}:null;
  function checkBearing(kind,yaw,spread=0){
    const delta=yaw-b.g.facing;
    bearings[kind]++;
    if(!(Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))<=spread+1e-6))bearings.errors++;
  }
  function auditRelease(){
    const w=s.personal;
    if(!w)return;
    // Compare the first frame only. A returning disc and delayed fields keep
    // their own world-space paths when the pilot turns away.
    const a=s.sweep;
    if(a?.front?.time===b.time)checkBearing('swings',a.yaw);
    for(const v of w.fx){
      if(v.time!==b.time)continue;
      const delta=Math.atan2(v.z.y-v.p.y,v.z.x-v.p.x);
      if(v.kind==='flare')checkBearing('shots',delta,choice.major==='rush'?.22:choice.major==='wall'?.12:0);
      if(v.kind==='finish'&&(v.type==='rail'||v.type==='burst')&&Math.hypot(v.z.y-v.p.y,v.z.x-v.p.x)>.001)
        checkBearing('bursts',delta,choice.major==='wall'?.35:choice.major==='rush'?.46:0);
    }
    for(const shot of w.shots){
      if(shot.time!==b.time)continue;
      if(shot.kind==='drone'){bearings.drones++;continue}
      if(['disc','pod','void'].includes(shot.kind))checkBearing('shots',shot.yaw);
    }
    if(w.lastShot===b.time&&choice.major==='matter'&&!w.finish)checkBearing('shots',b.kit.fx.yaw);
    if(w.finish&&w.finish!==lastFinish){lastFinish=w.finish;bearings.finishers++}
  }
  let lastFinish;
  if(bearings)history.bearings=bearings;
  let full=false,prevMode='combat',lastSkill=-10;
  if(choice){
    if(loadout==='hammer')events.cycle(b,true);
    if(!personal)assert.equal(events.secondary(b.kit),loadout==='hammer'?'gravity':'baton');
    if(ranged&&receiver!=='pulse'){
      if(!s.reserve.includes(receiver))s.reserve.push(receiver);
      events.cycle(b,false);
    }
    assert.equal(events.primary(b.kit),ranged?receiver:'pulse');
    assert.equal(arts.data(b).meter,0);
  }
  // Sweep each flank by landmarks. Only detour once a case has been seen.
  const passed=new Set();
  const route=(loadout==='crate'||loadout==='matched'?[
    [[20,12],[14,12],[20,12],[29,13],[33,17]],
    [[16,16],[15,24],[19,21],[29,19],[33,19],[30,27]],
    [[17,18],[11,21],[15,24],[19,20],[32,20],[33,24],[36,18]],
    [[14,15],[8,16],[11,19],[14,15],[34,14],[39,12],[39,19]]
  ][leg??0]:[]).map(([x,y])=>({x,y}));

  let shots=0,blocks=0,damage=0,wear=0,dry=0,hits=0,shieldMin=100,input;
  const bySource={},waveDamage=Array.from({length:4},()=>({hits:0,droneDrain:0,wear:0,bySource:{}}));
  const contact={tells:0,overlap:0,pincers:0,minAngle:180,strikes:0};
  // Count releases, not warnings. A defeat during wind-up is not an attack.
  const boss={arrival:null,defeat:null,waves:0,rushes:0,slams:0};
  b.onCue=id=>{
    if(id==='brineCoil'||id==='geodeLift'){
      contact.tells++;
      const pair=b.enemies.filter(e=>e.small&&e.hp>0&&e.attack>0);
      assert.ok(pair.length<=2);
      if(pair.length===2){
        contact.overlap++;
        const angle=e=>Math.atan2(e.y-b.p.y,e.x-b.p.x);
        const gap=Math.acos(Math.cos(angle(pair[0])-angle(pair[1])))*180/Math.PI;
        contact.minAngle=Math.min(contact.minAngle,gap);
        if(pair.every(e=>Math.hypot(e.x-b.p.x,e.y-b.p.y)<signals.contact.radius))contact.pincers++;
      }
    }
    if(id==='brineSnap'||id==='geodeSlam')contact.strikes++;
    if(id==='crownWave')boss.waves++;
    if(id==='crownRush')boss.rushes++;
    if(id==='slamHit')boss.slams++;
  };
  b.onPulse=()=>shots++;
  b.onGear=key=>{if(key==='deflect')blocks++};
  const evade=!!choice||process.argv.includes('--evade');
  let dodge,lastKills=-1,lastTime=0;
  function pilot(){
    const p=b.p,d=e=>Math.hypot(e.x-p.x,e.y-p.y);
    const angle=e=>Math.atan2(e.y-p.y,e.x-p.x);
    const turn=e=>Math.abs(Math.atan2(Math.sin(angle(e)-b.g.facing),Math.cos(angle(e)-b.g.facing)));
    const score=e=>d(e)+.88*turn(e)-(e.chief?1.3:0);
    const enemy=b.enemies.reduce((last,e)=>!last||score(e)<score(last)?e:last,null);
    if(useGuard&&(b.surges.some(f=>!f.hit&&d({x:f.x+f.u*f.dx*f.length,y:f.y+f.u*f.dy*f.length})<2.7)||
       b.enemies.some(e=>e.small&&e.attack>0&&e.attack<.25)))guard(b);
    if(route.length){
      const nearby=events.near(b);
      if(nearby){
        if(loadout==='matched')passed.add(nearby);
        else events.take(b);
      }
      if(s.cases.every(c=>c.opened!==null||passed.has(c))||s.clock>24)route.length=0;
      else if(d(route[0])<1.3)route.shift();
    }
    const found=route.length&&s.cases.find(c=>c.found&&!passed.has(c)&&c.opened===null&&d(c)<5);
    const target=found||route[0]||enemy||b.drops.reduce((last,q)=>!last||d(q)<d(last)?q:last,null)||{x:25,y:13};
    const a=angle(target),dist=d(target),error=turn(target);
    const next={side:0,forward:0,run:false,fire:false,melee:false,holdAim:false};
    const move=k=>{next.side=-k*Math.round(Math.cos(a));next.forward=k*Math.round(Math.sin(a))};
    if(route.length||!enemy){
      if(dist>1.2)move(1);next.run=dist>5;
    }else{
      // Preserve the old input policy when replaying the 5-minute baseline.
      const sweep=loadout==='moon'?3.45:loadout==='gravity'||loadout==='hammer'?4.1:b.kit.coil?(compare&&!campaign?4.8:4.1):3.7;
      next.melee=dist<sweep+.25&&error<1.4;
      next.fire=dist<10&&error<.20&&(dist>sweep+.4||s.melee>.01||!!enemy.chief);
      if(dist>sweep-.35||error>.42)move(1);
      else if(s.melee>.05&&dist<3.1){move(-1);next.holdAim=true;next.run=true}
    }
    const readyToCast=!timed||s.melee<=.12;
    if(choice&&enemy&&dist<9&&b.mode==='combat'&&b.time-lastSkill>.35){
      const a=arts.data(b),u=a.ult,id=choice.major,walk=game.escapeStep;
      const close=dist<5.5,aligned=error<.62,age=u?b.time-u.start:0;
      // Plant across an incoming lane, then backstep to draw the front
      // row into the blade. Hazard evasion below still takes precedence.
      const placeEcho=!echoTiming||(error<.31&&swarm.linked(b,p,enemy));
      const repeat=u&&({rush:aligned&&age>u.lines.length*.68,gun:aligned&&age>u.count*.89,
        well:!u.z&&age>.48,wall:age>4,bot:age>2&&!u.remote,matter:age>2&&!u.changed})[id];
      if((repeat||(!u&&a.meter>=100&&close&&aligned))&&arts.castUlt(b,walk)){
        if(!u)history.used.push(+s.clock.toFixed(2));
        lastSkill=b.time;
      }else if(!u&&close&&aligned&&readyToCast&&placeEcho&&crew.cast(b,walk))lastSkill=b.time;
      else if(!u&&!a.second&&close&&(aligned||id==='wall')&&
        (id!=='well'||!s.crew.active||!timed&&b.time-s.crew.active.start>1.5)&&arts.castSecond(b,walk))lastSkill=b.time;
    }
    if(echoTiming&&enemy&&s.crew.active?.lane){
      const {lane,p:origin,yaw}=s.crew.active;
      const dx=enemy.x-origin.x,dy=enemy.y-origin.y;
      const forward=dx*Math.cos(yaw)+dy*Math.sin(yaw);
      if(forward>0&&forward<lane.length+1&&Math.abs(dy*Math.cos(yaw)-dx*Math.sin(yaw))<lane.width&&error<.48){
        next.side=next.forward=0;next.run=false;next.holdAim=true;
        if(dist<2.7&&d(origin)<1.7)move(-1);
        const left=lane.at-b.time;
        if(!lane.armed&&left>.53&&dist>2.5)next.fire=next.melee=false;
      }
    }
    // A second policy for the two lowest clear rates. Commit to the hammer
    // during Raon's opening or just before Vega's two-second collapse.
    if(timed&&choice.major==='well'&&s.crew.active){
      const age=b.time-s.crew.active.start;
      next.melee=age>=1.30;
      if(age>.15){next.holdAim=true;next.forward=0;next.side=0}
    }
    if(timed&&choice.major==='rush'&&arts.data(b).breach>b.time){
      next.melee=true;next.fire=false;
    }
    const boss=s.chief;
    if(evade&&boss?.chief&&(boss.chief.final||evadeChiefs)){
      if(boss.slam&&d(boss)<6.25){
        const away=angle(boss)+Math.PI;
        next.side=-Math.round(Math.cos(away));next.forward=Math.round(Math.sin(away));
        next.run=true;next.holdAim=true;
      }else if(boss.rush&&(boss.attack||boss.dash)){
        const l=boss.line;
        if(dodge?.line!==l){
          // Pick a perpendicular escape side with space for a few steps.
          const room=sign=>{
            const x=p.x-sign*l.dy*3,y=p.y+sign*l.dx*3;
            if(!world.arena&&x>18&&x<27&&(p.y-16.5)*(y-16.5)<=0)return -9;
            const bounds=world.arena||{left:12,right:35,front:7.5,back:20.2};
            return Math.min(x-bounds.left,bounds.right-x,y-bounds.front,bounds.back-y);
          };
          dodge={line:l,sign:room(1)>room(-1)?1:-1};
        }
        const offset=(p.y-l.y)*l.dx-(p.x-l.x)*l.dy;
        const step=Math.abs(offset)<2.35?dodge.sign:0;
        next.side=step*Math.round(l.dy);next.forward=step*Math.round(l.dx);
        next.run=true;next.holdAim=true;
      }
    }
    if(choice||leg!==undefined){
      if(lastKills!==s.total){lastKills=s.total;lastTime=s.clock}
      if(s.clock-lastTime>9&&enemy){
        next.side=b.p.x>24?1:-1;next.forward=b.p.y>17?-1:1;next.run=true;
        if(s.clock-lastTime>10.3)lastTime=s.clock;
      }
    }
    if(react&&boss?.floor&&b.time-boss.floor.start>=.25){
      // Read the same escape arrow as the HUD after a quarter-second reaction.
      // Continue aiming while moving, with eight-way input and normal stamina.
      const exit=signals.escape(b,boss,game.escapeStep);
      if(exit){
        next.side=-Math.round(exit.dx);next.forward=Math.round(exit.dy);
        next.holdAim=true;next.run=true;
      }else if(signals.clearance(boss.floor,p.x,p.y)>0){
        next.side=next.forward=0;next.run=false;
      }
    }
    if(personal&&choice&&enemy&&dist<6&&arms.finishReady(b))arms.castFinish(b);
    return next;
  }
  for(let i=0;i<(surface?960:600)*60&&['combat','intermission'].includes(b.mode);i++){
    if(choice&&b.mode==='intermission'&&run.offer(b)){
      const options=s.run.options;
      const pick=ranged?['sync',run.receivers[receiver].part,'specialize'][s.wave]:build?[loadout==='hammer'?'aftershock':'fork','master','specialize'][s.wave]:'master';
      assert.ok(run.select(b,ranged||build||options.includes(pick)?options.indexOf(pick):0));
    }
    if(i%cadence===0)input=pilot();
    if(b.mode==='combat'&&!kit.availableShots(b.kit))dry+=dt;
    game.tick(b,input,dt);
    if(history.echo){
      for(const m of s.crew.marks)if(m.type==='beat'&&m.t===b.time){
        history.echo.beats++;
        history.echo.armed+=Number(m.armed);
        history.echo.enhanced+=Number(m.armed&&m.hits>0);
        history.echo.hits+=m.hits;
        history.echo.stopped+=m.stopped;
        history.echo.splash+=m.splash;
        history.echo.splashInterrupts+=m.splashInterrupts;
        history.echo.interrupted+=m.interrupted;
        history.echo.held+=m.held;
        history.echo.misses+=Number(!m.hits);
      }
    }
    if(bearings)auditRelease();
    if(choice){
      const a=arts.data(b);
      if(a.meter>=100&&!full)history.ready.push(+s.clock.toFixed(2));
      full=a.meter>=100;
      if(prevMode==='combat'&&b.mode!=='combat')history.checkpoints.push({time:+s.clock.toFixed(2),meter:+a.meter.toFixed(2),casts:[...a.casts],kills:s.total,shield:b.kit.shield,suit:b.hp});
      prevMode=b.mode;
    }
    if(s.chief?.lastStand)boss.lastStand=s.chief.lastStand;
    if(s.arrival&&boss.arrival===null)boss.arrival=+s.clock.toFixed(2);
    if(s.crownFall&&boss.defeat===null)boss.defeat=+s.clock.toFixed(2);
    shieldMin=Math.min(shieldMin,b.kit.shield);
    if(b.impact?.time===b.time){
      hits++;damage+=b.impact.damage;wear+=b.impact.wear;
      bySource[b.lastHit]=(bySource[b.lastHit]||0)+b.impact.damage;
      if(surface){
        const row=waveDamage[s.wave];
        row.hits++;
        row.droneDrain+=b.impact.droneDrain||0;
        row.wear+=b.impact.wear;
        row.bySource[b.lastHit]=(row.bySource[b.lastHit]||0)+b.impact.damage;
      }
    }
  }
  assert.equal(route.length,0);
  const opened=s.cases.filter(c=>c.opened!==null);
  if(loadout!=='crate')assert.equal(opened.length,0);
  for(const c of opened)assert.ok(s.reserve.includes(c.item));
  if(pair)assert.equal(events.secondary(b.kit),loadout);
  if(surface)history.waveDamage=waveDamage;
  const reports=leg===undefined?[]:voyage.reports(b);
  if(choice){
    assert.ok(['won','lost'].includes(b.mode),'timeout '+JSON.stringify({choice,seed,mode:b.mode,kills:s.total,clock:s.clock}));
    assert.equal(history.used.length,arts.data(b).casts[2]);
    Object.assign(history,{...choice,basics:s.crew.basics,combos:arts.data(b).combos,picks:s.run?.picks,procs:s.run?.procs||0,receiver:events.primary(b.kit),salvos:s.run?.salvos||0,evolved:s.run?.evolved||0,links:s.run?.links||0,linkHits:s.run?.linkHits||0,replayHits:s.run?.replayHits||0});
  }
  return {...(choice?history:{}),evade,reports,found:s.cases.filter(c=>c.found).length,opened:opened.map(c=>c.item),leg,seed,cadence,loadout,useGuard,mode:b.mode,wave:s.wave+1,seconds:Math.round(s.clock),kills:s.total,shots,blocks,hits,damage,wear,health:b.kit.health,shieldMin,shield:b.kit.shield,durability:b.hp,dry:Math.round(dry),bySource,boss,waves:s.stats,contact};
}
const out=[];
const campaign=process.argv.includes('--voyage');
const legs=campaign?voyage.route.map((_,i)=>i):[undefined];
// node tools/wave-balance.cjs 7 --crew > playtest/crew.json
// Rotate each legal minor once per seven runs. Keep the same seed and input cadence across majors.
if(surface){
  const level=process.argv.includes('--easy')?'easy':process.argv.includes('--hard')?'hard':'normal';
  const defenses=process.argv.includes('--convoy')?[3]:[1,2];
  for(let i=0;i<Number(process.argv[2]||2);i++)for(const leg of defenses)for(const major of crew.ids){
    rules=contracts.rules({difficulty:level,leg});
    const r=play((i+1)*7351,'base',[7,10,13][i%3],true,leg,{major});
    const {mode,wave,seconds,kills,hits,damage,durability,shield,shieldMin,dry,seed,bySource}=r;
    console.log(JSON.stringify({level,leg,seed,major,mode,wave,seconds,kills,hits,damage,durability,shield,shieldMin,dry,bySource,waveDamage:r.waveDamage}));
  }
  return;
}
if(process.argv.includes('--difficulty')){
  for(const level of ['easy','normal','hard'])for(const list of [[],['flank','armor','shortage'],contracts.ids]){
    rules=contracts.rules({difficulty:level,leg:0,contracts:{0:list}});
    for(let i=0;i<Number(process.argv[2]||3);i++){
      const result=play(7351*(i+1),'base',[7,10,13][i%3],true,0,{major:'rush',minor:'wall'});
      out.push({level,risk:rules.risk,...result});
      if(process.argv.includes('--progress'))console.error(level,rules.risk,i,result.mode,result.kills,result.durability);
    }
  }
}else if(process.argv.includes('--crew')){
  const ids=Object.keys(crew.roster);
  const offset=Number(process.env.CREW_SEED_OFFSET||0);
  // Spawn lanes are deterministic. Vary input cadence separately from cache / draft RNG.
  const periods=process.argv.includes('--shift-input')?[10,13,7]:[7,10,13];
  assert.ok(Number.isSafeInteger(offset)&&offset>=0);
  for(let i=0;i<Number(process.argv[2]||7);i++)for(const [j,major] of ids.entries()){
    if(process.env.CREW_ONLY&&!process.env.CREW_ONLY.split(',').includes(major))continue;
    if(process.argv.includes('--timed')&&!['well','rush'].includes(major))continue;
    const minor=ids[(j+1+i%7)%8];
    for(const loadout of process.argv.includes('--timed')?['hammer']:personal?['base']:['hammer','base']){
      const result=play((offset+i+1)*7351,loadout,periods[i%3],true,undefined,{major,minor});
      out.push(result);
      if(process.argv.includes('--progress'))console.error(major,minor,loadout,result.mode,result.seconds,result.used);
    }
  }
}else for(const leg of legs)for(let i=0;i<Number(process.argv[2]||12);i++){
  const periods=campaign?[7,10,13,9]:compare?[7,10,13,7,10,13,8,9,11,12,14,15]:[7,10,13];
  const seed=(i+1)*7351,period=periods[i%periods.length];
  const loadouts=arsenal?['base',...Object.keys(pairs)]:compare&&!campaign?['base','matched','crate']:['base','crate'];
  for(const useGuard of (arsenal||compare?[true]:[true,false]))for(const loadout of loadouts)out.push(play(seed,loadout,period,useGuard,leg));
}
console.log(JSON.stringify(out,null,2));
