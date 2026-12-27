'use strict';
// From the repository root, run node tools/slo-patrol-balance.cjs > playtest/slo.ndjson
// --easy selects Navigator, --hard selects Hunter. --one runs one case. Default = 8 crew x 6 site orders x 3 input policies.
// --dodge uses instant reactions. --delay adds defensive latency, --reaction also
// misses inputs. --alert starts reacting earlier with the same errors as --reaction.
// These deterministic pilots know the map, pick the first card, and use the
// simulation's visible windup timers. They measure tuning, not human win rates.
const fs=require('node:fs');
const createResponse=require('./slo-response.cjs');
const modules=['voyage','world-assets','field-environment','surveyor','field-kit','planet','crawler','battlefields','gas-forms','bank-signals','bank-events','bank-swarm','field-crew','personal-arms','field-run','cabin-finish','bank-cabin','slo-patrol','gas-defense'];
const math=Object.create(Math);
const {arts,game,crew,arms,run,patrol,cabin,events,kit,signals}=new Function('Image','SceneGraphics','Math',modules.map(x=>fs.readFileSync(x+'.js','utf8')).join('\n')+'\nreturn {arts:CrewArts,game:GasDefense,crew:FieldCrew,arms:PersonalArms,run:FieldRun,patrol:SloPatrol,cabin:BankCabin,events:BankEvents,kit:FieldKit,signals:BankSignals}')(class{},null,math);
// --sidesteps compares identical approaches up to the visible intercept.
const sidesteps=process.argv.includes('--sidesteps');
const responses=process.argv.includes('--responses');
const difficulty=responses||sidesteps||process.argv.includes('--hard')?'hard':process.argv.includes('--easy')?'easy':'normal';
const orders=['012','021','102','120','201','210'];
// --rank=3 equips both of the pilot's station weapons. Crate mods stay separate.
const rank=Number(process.argv.find(a=>a.startsWith('--rank='))?.slice(7)??0);
if(!Number.isInteger(rank)||rank<0||rank>3)throw Error('Invalid station weapon rank');
// Each series keeps the same six orders and input policy for all eight pilots.
const series=Number(process.argv.find(a=>a.startsWith('--series='))?.slice(9)??0);
if(!Number.isSafeInteger(series)||series<0||series>65535)throw Error('Invalid series');
function trial(major,order,style){
  let seed=12358+series*65536+orders.indexOf(order);
  math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const b=game.start(6),s=b.swarm,p=b.p,dt=1/60;
  if(rank)b.stationWeapons={[major]:[rank,rank]};
  const trait={rush:'exposedUntil',gun:'slideReady',life:'sproutReady',time:'stepReady'}[major];
  let lastTrait=0;
  const empty={side:0,forward:0,fire:false,melee:false,run:false,holdAim:false};
  cabin.board(b);crew.equip(b,{major});events.prepare(b,false,[]);arms.equip(b);
  for(let i=0;i<305;i++){
    if(i===84)cabin.use(b);
    if(cabin.step(b,{...empty,forward:1},dt))break;
  }
  if(!b.cabin.outside)throw Error('boarding');
  if(process.argv.includes('--voyage'))s.leg=0;
  patrol.start(b,difficulty);
  if([0,1].some(i=>arms.tune(b,i).rank!==rank))throw Error('Unexpected weapon level');
  const f=b.slo,zones=[],rec={difficulty,major,order,style,rank,series,zones},d=q=>Math.hypot(p.x-q.x,p.y-q.y);
  const dir=q=>{const a=Math.atan2(q.y-p.y,q.x-p.x);return {...empty,side:-Math.round(Math.cos(a)),forward:Math.round(Math.sin(a))}};
  function walk(q,r){
    let last={...p},turn=0;
    for(let i=0;i<360;i++){
      if(d(q)<=r||b.mode==='combat')return true;
      let input=dir(q);
      if(i&&d(last)<.105){
        const c=++turn%3?1:-1;
        input={...empty,side:c*input.forward,forward:-c*input.side};
        for(let j=0;j<26;j++)game.tick(b,input,dt);
      }
      last={...p};
      for(let j=0;j<6;j++)game.tick(b,input,dt);
    }
    return false;
  }
  walk(f.nodes[0],1.25);patrol.interact(b);
  for(let j=0;j<35;j++)game.tick(b,empty,dt);
  let prev,stamp;
  for(const id of order){
    const z=f.zones[id];
    // Approach each site via the free strip between the ridges.
    if(prev!==undefined){
      // Leave the distant ridge south of the northern seal before turning west.
      if(prev==='1')walk({x:48,y:24},1.15);
      if(prev==='0'||id==='0')walk({x:21,y:26.4},1.15);
      if(id==='1')walk({x:33,y:26},1.15);
    }
    if(id==='2'&&prev===undefined){walk({x:29,y:13},.9);walk({x:29,y:20},.9)}
    if(id==='2')walk({x:27,y:26},1.25);
    walk(z,1);
    if(f.active!==z) return {...rec,fail:'navigation',at:[p.x,p.y],id};
    const first=s.total,began=b.time;
    const row={id,leg:f.completed+1,shieldIn:b.kit.shield,armorIn:b.hp,hits:0,damage:0,minArmor:b.hp,minShield:b.kit.shield,peak:0,rounds:[],drought:0,dry:0};
    zones.push(row);
    let input=empty,last=s.total,switched=0,escape=0,detours=0;row.elites=0;row.maxAge=0;const guardSeen=new Set();
    const cadence=style==='basic'?22:6;
    const alert=style==='alert';
    const delayed=style==='reaction'||style==='delay'||alert;
    const controls=delayed&&createResponse(0x76da419b+series*7919+orders.indexOf(order)*97+Number(id),style==='delay'?0:.16,row.inputs=[]);
    const guards=new WeakSet();
    let slamTell;
    let runTo=null,until=0,holdUntil=0,aim,goal,response;
    for(let i=0;i<260*60&&['regroup','combat'].includes(b.mode);i++){
      if(last!==s.total){switched=i;last=s.total}
      if(i-switched>390&&b.enemies.length&&b.enemies.some(e=>e.age>5)){
        switched=i;escape=i+80;detours++;
      }
      if(i%cadence===0){
        const enemy=b.enemies.slice().sort((a,c)=>d(a)-d(c))[0];
        const drop=b.drops.filter(n=>d(n)>2.6).sort((a,c)=>d(a)-d(c))[0];
        if(!enemy){
          input=style!=='basic'&&drop&&d(drop)<9?dir(drop):d(z)>3?dir(z):empty;
        }else{
          const dist=d(enemy);
          input=dir(enemy);
          input.melee=dist<3.05||!kit.availableShots(b.kit);
          input.fire=!input.melee;
          if(style!=='basic'){
            if(arms.finishReady(b))arms.castFinish(b);
            if(controls){
              for(const e of b.enemies){
                if(!(e.attack>0)){guards.delete(e);continue}
                if(e.attack>=(alert?.8:.32)||d(e)>=3.5||guards.has(e))continue;
                guards.add(e);
                if(b.time>=(s.readyAt??0))controls.notice(i,'guard',{},()=>{
                  if(!signals.guard(b))return false;
                  arms.cancel(b);return true;
                });
              }
            }else if(!(responses&&s.chief)&&b.enemies.some(e=>e.attack>0&&e.attack<.32&&d(e)<3.5)&&signals.guard(b))arms.cancel(b);
            const step=(x,y)=>game.escapeStep(x,y,b);
            if(s.chief&&i%30===0&&arts.data(b).meter>=100)arts.castUlt(b,step);
            if(dist<3.2&&i%30===0)crew.cast(b,step);
            if(dist<4&&i%90===0)arts.castSecond(b,step);
            if(!s.chief?.slam)slamTell=undefined;
            if(s.chief?.slam&&d(s.chief)<5){
              if(controls){
                const a=Math.atan2(p.y-s.chief.y,p.x-s.chief.x);
                const retreat={x:p.x+4*Math.cos(a),y:p.y+4*Math.sin(a)};
                const clearAt=i+Math.ceil(60*s.chief.slam);
                controls.notice(i,'slam',slamTell??={},tick=>{
                  runTo=retreat;until=tick+40;if(alert)holdUntil=clearAt;return true;
                });
              }else{input=dir(s.chief);input.forward*=-1;input.side*=-1;input.run=true}
            }
          }
          if(i%(cadence*36)>=cadence*32){
            input.side=p.x>z.x?1:-1;
            input.forward=p.y>z.y?-1:1;
          }
        }
      }
      if((style==='dodge'||sidesteps||controls)&&i%cadence===0&&i>=until&&i>=holdUntil){
        const target=b.enemies.find(e=>!e.small&&e.attack>0&&(alert||e.attack<.55)&&e.line&&(e.rush||!e.chief&&e.type==='quartz'));
        if(target){
          const line=target.line;
          const side=(p.x-target.x)*line.dy-(p.y-target.y)*line.dx>0?1:-1;
          const to=sign=>({x:p.x+sign*line.dy*3.4,y:p.y-sign*line.dx*3.4});
          const destination=game.escapeStep(to(side).x,to(side).y,b)?to(side):to(-side);
          const clearAt=i+Math.ceil(60*target.attack);
          if(controls)controls.notice(i,'step',line,tick=>{
            runTo=destination;until=tick+40;if(alert)holdUntil=clearAt;return true;
          });
          else{runTo=destination;until=i+40}
        }
      }
      if(controls)controls.apply(i);
      if(i<until&&d(runTo)>.5) input={...dir(runTo),run:true};
      else if(i<holdUntil)input=empty;
      if(sidesteps&&s.chief?.attack>0&&s.chief.line){
        const e=s.chief,line=e.line;
        if(aim!==line){
          aim=line;
          const side=style==='switch'&&e.flanks?.intercept?-1:1;
          goal={x:p.x+line.dy*side*3.2,y:p.y-line.dx*side*3.2};
        }
        if(e.attack<.73)input=d(goal)>.45?{...dir(goal),run:d(goal)>1}:empty;
      }
      // Resume ordinary combat after provoking the counter, exhausting ammunition
      // or spending 35 seconds on a tactic that this loadout cannot sustain.
      if(responses&&s.chief&&i%cadence===0&&s.chief.age<35&&
         !row.responses?.includes(style)&&(style!=='range'||kit.availableShots(b.kit))){
        const e=s.chief,r=d(e),toward=dir(e),away={...empty,forward:-toward.forward,side:-toward.side,run:true};
        if(style==='range'){
          const a=Math.atan2(e.y-p.y,e.x-p.x)-b.g.facing;
          const err=Math.abs(Math.atan2(Math.sin(a),Math.cos(a)));
          input=r<7.15?{...away,holdAim:err<.34,fire:err<.34}:r>10||err>.39?{...toward,fire:true}:{...empty,fire:true};
        }else if(style==='retreat'){
          input=e.tactics?.cut?away:{...toward,melee:r<=3.15,run:r>3.15};
        }else{
          input=r>2.5?{...toward,run:r>4}:r<1.6?away:{...empty,melee:i%60<18};
          const incoming=b.surges.some(a=>a.bossWave&&!a.hit&&d({x:a.x+a.u*a.length*a.dx,y:a.y+a.u*a.length*a.dy})<2.15);
          if((incoming||!e.rush&&e.attack>0&&e.attack<.2&&r<3.5)&&signals.guard(b))arms.cancel(b);
        }
        const tip=signals.escape(b,e,(x,y)=>game.escapeStep(x,y,b));
        if(tip&&((e.floor&&e.floor.due-b.time<.86)||e.slam&&e.slam<1.1||e.rush&&e.attack>0&&e.attack<.55)){
          input={...dir({x:p.x+tip.dx,y:p.y+tip.dy}),run:true};
        }
      }
      // If repeated circling never ended the fight, use basic fire from
      // outside melee reach. The original benchmark used to time out here.
      if(i>=165*60&&b.enemies.length&&kit.availableShots(b.kit)){
        const target=b.enemies.reduce((a,e)=>d(e)<d(a)?e:a);
        const toward=dir(target);
        input=i%150<35&&d(target)<4
          ?{...empty,side:-toward.side,forward:-toward.forward,run:true}
          :{...toward,fire:true};
        row.extended=true;
      }else if(i<escape){
        const toward=dir(z),turn=detours%2?1:-1;
        const x=turn*toward.forward+toward.side,y=-turn*toward.side+toward.forward;
        input={...empty,side:Math.sign(x)||turn,forward:Math.sign(y),run:true};
      }
      if(b.mode==='combat'){
        for(const e of b.enemies){
          if(!e.small&&!e.chief)guardSeen.add(e);
          if(e.chief){
            row.boss=e.chief.name;row.hpLeft=e.hp;
            if(e.intercepts)row.intercepts=e.intercepts;
            if(e.floor?.response&&response!==e.floor){
              response=e.floor;
              (row.responses??=[]).push(response.response);
            }
            if(e.splitAt!=null)row.split=true;
            if(e.slam||e.slamUsed)row.slam=true;
            if(e.pursuit==='crack')row.crack=true;
            if(e.pursuit==='closing')row.closing=true;
            if(e.pursuit==='closing'&&e.floor)row.mark=true;
            if(e.lastStand)row.stand=true;
            if(e.floor?.reflected)row.reflected=true;
            if(e.floor?.combo)(row.combos??={})[e.floor.combo]=true;
            if(e.floor?.counter)(row.counters??={})[e.floor.counter]=true;
          }
          if((Math.abs(e.y-16.5)<.44&&e.x>18.65&&e.x<26.35)||z.rocks.some(r=>Math.abs(e.x-r.x)<r.r+.22&&Math.hypot(e.x-r.x,e.y-r.y)<r.r+.22))row.stuck=(row.stuck||0)+1;
          row.maxAge=Math.max(row.maxAge,e.age);
        }
        if(!kit.availableShots(b.kit))row.dry+=dt;
        if(!b.enemies.length){row.drought+=dt}
        row.peak=Math.max(row.peak,b.enemies.length);
      }
      game.tick(b,input,dt);
      // Count new windows, not the number of frames spent inside one.
      if(trait&&s.crew[trait]>b.time&&s.crew[trait]!==lastTrait){
        lastTrait=s.crew[trait];row.traits=(row.traits||0)+1;
        if(s.crew.overextended)row.repeats=(row.repeats||0)+1;
      }
      if(b.impact&&stamp!==b.impact){
        stamp=b.impact;row.hits++;row.sources??={};
        row.sources[b.lastHit]=(row.sources[b.lastHit]||0)+stamp.damage;row.damage+=stamp.damage;
        if(stamp.droneDrain){
          row.drainHits=(row.drainHits||0)+1;
          row.droneDrain=(row.droneDrain||0)+stamp.droneDrain;
        }
        if(stamp.breachBonus){
          row.breachHits=(row.breachHits||0)+1;
          row.breachDamage=(row.breachDamage||0)+stamp.breachBonus;
        }
      }
      if(s.crew.arts?.repeller?.deflected)row.deflected=true;
      if(s.crew.echoReady>b.time)row.echoShield=true;
      row.minArmor=Math.min(row.minArmor,b.hp);
      row.minShield=Math.min(row.minShield,b.kit.shield);
      if(b.mode==='regroup'&&row.rounds.length===f.round)row.rounds.push(s.total-first-row.rounds.reduce((a,b)=>a+b,0));
    }
    Object.assign(row,{detours,elites:guardSeen.size,kills:s.total-first,secs:b.time-began,armor:b.hp,shield:b.kit.shield,ammo:b.kit.ammo,result:b.mode,remain:b.enemies.length});
    row.rounds.push(row.kills-row.rounds.reduce((a,b)=>a+b,0));
    if(b.mode!=='reward')return {...rec,fail:b.mode==='lost'?'lost':'timeout',remain:b.enemies.map(e=>[e.type,e.x,e.y,e.hp,e.age]),pos:[p.x,p.y]};
    walk(f.prize,1.75);
    if(patrol.interact(b)!=='draft')return {...rec,fail:'pickup',pos:[p.x,p.y]};
    if(!run.select(b,0))throw Error('no card');
    patrol.release(b);
    row.afterReward={armor:b.hp,shield:b.kit.shield};
    if(b.mode!=='roam')throw Error('still locked');
    prev=id;
  }
  if(s.leg===0){
    rec.intel=s.intel?.keys;
    if(!rec.intel?.includes('slo/liquid'))rec.fail='survey';
    else if(!walk({x:32,y:12},1.3)||!walk(patrol.goal(b),.9)||patrol.interact(b)!=='board')rec.fail='return';
  }
  rec.picks=s.run.picks;return rec;
}
const only=process.argv.find(a=>a.startsWith('--crew='))?.slice(7);
const profile=process.argv.find(a=>['--delay','--reaction','--dodge','--alert'].includes(a))?.slice(2);
if(only&&!crew.ids.includes(only))throw Error('Unknown crew: '+only);
for(const style of profile?[profile]:responses?['guard','retreat','range']:sidesteps?['repeat','switch']:['basic','active','dodge'])for(const order of responses?['012','102']:orders)for(const m of crew.ids){
  if(only&&m!==only)continue;
  const r=trial(m,order,style);
  if(r.fail&&r.fail!=='lost'||r.zones.some(z=>z.stuck))process.exitCode=1;
  console.log(JSON.stringify(r));
  if(process.argv.includes('--one'))return;
}
