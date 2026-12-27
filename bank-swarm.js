// Timed landing trial, tuned separately from the short specimen encounters.
const BankSwarm=(()=>{
  const phases=[
    {seconds:61,cap:6,group:5,gap:5.8},
    {seconds:67,cap:10,group:7,gap:5.4},
    {seconds:74,cap:14,group:9,gap:5.3},
    {seconds:81,cap:18,group:12,gap:5.1}
  ];
  const pulseCycle=.42,reach=10.5,swingTime=.82,swingCycle=1.36;
  function interval(kit,melee){
    if(melee)return kit.meleeId?FieldKit.equipped(kit,0).interval:kit.coil?1.78:swingCycle;
    const id=BankEvents.primary(kit);
    return kit.echo?.96:id==='pulse'?pulseCycle:id==='heavy'?.62:FieldKit.equipped(kit,1).interval;
  }
  function start(){
    return {wave:0,clock:0,age:0,next:.6,pack:0,total:0,melee:0,sweep:null,burst:null,fields:[],bolts:[],falling:[],arcs:[],cases:[],reserve:[],
      stats:phases.map(()=>({kills:0,peak:0,damage:0,seconds:0,multi:0,best:0,beam:0,sweep:0,chain:0,ram:0}))};
  }
  function populate(b,spawn){
    const s=b.swarm,w=(b.slo?SloPatrol.packs:phases)[s.wave],free=w.cap-b.enemies.filter(e=>!e.chief).length;
    if(b.slo&&s.pack&&free===w.cap)s.next=Math.min(s.next,s.age+.55);
    if(s.age>=BankEvents.duration(s)||s.age<s.next||free<1)return;
    const pack=s.pack++,side=pack%2===0?1:-1;
    const elite=b.slo?pack===0&&(s.wave>0||b.slo.round>0):pack%4===3&&s.age<BankEvents.duration(s)-12&&b.enemies.filter(e=>!e.small&&!e.chief).length<(s.wave>=2?2:1);
    if(elite){
      const local=b.slo?(b.slo.round%2?(s.form==='quartz'?'brine':'quartz'):s.form):s.leg===1&&pack%8===3?'brine':
        (s.leg===2||s.leg===0&&s.wave>0)&&pack%8===7?'quartz':s.form;
      const gas=b.front?.port==='tal'&&pack%8===3?'co2':
        b.front?.port==='slo'&&b.slo?.round===1?'steam':null;
      spawn(b,gas||local||(s.wave>0&&(Math.floor(pack/4)+s.wave)%2?'quartz':'brine'),pack);
      b.enemies.at(-1).wait=1.2;
    }
    const count=Math.min(pack%3===2?w.cap:w.group,free-Number(elite));
    for(let j=0;j<count;j++){
      const split=b.front?.storm||b.rules?.flank ? .5 : b.slo ? .70 : ([.8,.72,.62,.52][s.leg]??.70);
      const flank=j>=Math.ceil(count*split)?-side:side;
      const rank=Math.floor(j/3),lane=j%3-1;
      const range=14.2+rank*1.60+(j%3)*.42,offset=lane*1.68+.36*(rank%2);
      const {x,y}=b.slo?SloPatrol.entrance(b,pack,flank,offset):PlanetSurface.arena?.entrance(b.p,pack,flank,range,offset)||
        {x:b.p.x+flank*range,y:Math.max(9.6,Math.min(18.5,b.p.y+2.5*Math.sin(pack*2.4)))+offset};
      b.enemies.push({x,y,type:b.front?.storm&&(j+pack)%5===0?(s.form==='brine'?'quartz':'brine'):s.form&&(j+pack)%4?s.form:(j+pack)%3?'brine':'quartz',small:true,hp:1,seed:pack*3.31+j*.98,
        lane,side:flank,yaw:flank===1?Math.PI:0,age:0,stride:0,hit:0,wait:.6,attack:0,recover:0,dash:0,wet:0});
    }
    s.next=s.age+w.gap;
    const stats=s.stats[s.wave];stats.peak=Math.max(stats.peak,b.enemies.length);
  }
  // Two different flanks may wind up together. The second has its own
  // full tell and lands after the first contact's damage immunity.
  function approach(b){
    const s=b.swarm;
    if(b.time<s.nextContact)return;
    const spacing=Math.max(.54,[.78,.70,.64,.60][s.wave]/(b.rules?.rate??1));
    const windup=BankSignals.contact.windup*(b.rules?.tell??1);
    let lead=null;
    for(const e of b.enemies){
      if(!e.small||e.hp<=0||!e.attack)continue;
      if(lead||e.attack>windup-spacing+1e-6)return;
      lead=e;
    }
    const axis=lead?Math.atan2(b.p.y-lead.y,b.p.x-lead.x):s.contactAngle;
    let best=null,score=-Infinity;
    for(const e of b.enemies){
      if(!e.small||e.hp<=0||e.age<.85||e.staggerEnd>b.time||e.suspended||e.fuse||e.throwMove)continue;
      if(e.attack||e.recover||e.wait>0||e.timeLock?.until>b.time)continue;
      const dx=b.p.x-e.x,dy=b.p.y-e.y,d=Math.hypot(dx,dy);
      if(d>=1.24)continue;
      const facing=Math.atan2(dy,dx);
      const alignment=Math.cos(facing-(axis??facing));
      if(lead&&alignment>-.17)continue;
      const rank=-d-.46*alignment;
      if(rank>score&&linked(b,b.p,e)){best=e;score=rank}
    }
    if(!best)return;
    const e=best;
    e.attack=windup;
    e.yaw=s.contactAngle=Math.atan2(b.p.y-e.y,b.p.x-e.x);
    s.nextContact=b.time+spacing;
    b.onCue?.(e.type==='quartz'?'geodeLift':'brineCoil',-Math.cos(e.yaw)*.68);
  }
  function minor(b,e,dt,move,hurt){
    if(e.suspended&&b.swarm.crew?.arts?.ult?.id==='well')return;
    if(e.fuse){
      const art=b.swarm.crew?.arts;
      if(art?.ult?.id==='rush'||art?.chain?.next<art?.chain?.nodes.length)return;
      delete e.fuse;
    }
    const dx=b.p.x-e.x,dy=b.p.y-e.y,d=Math.hypot(dx,dy);
    if(e.recover>0){
      const progress=Math.min(dt,e.recover)/.24;
      const recoil=.56*progress*(e.recover/.24-progress/2);
      e.x-=e.dx*recoil;e.y-=e.dy*recoil;
      e.recover=Math.max(0,e.recover-dt);
      return;
    }
    if(e.attack>0){
      if(d>.01)e.yaw=Math.atan2(dy,dx);
      e.attack=Math.max(0,e.attack-dt);
      if(!e.attack){
        e.dx=d?dx/d:Math.cos(e.yaw);e.dy=d?dy/d:Math.sin(e.yaw);
        e.recover=.24;
        b.onCue?.(e.type==='quartz'?'geodeSlam':'brineSnap',-e.dx*.66);
        if(d<BankSignals.contact.radius&&linked(b,b.p,e)){
          hurt(b,b.swarm.leg>=2?5:4,'소형 군집 접촉',e,BankSignals.contact);
        }
        e.wait=1.15;
      }
      return;
    }
    if(d<.98)return;
    const curl=Math.min(1,d*.19)*.40*Math.sin(e.seed+e.age*2.1);
    // Outer lanes round the player on opposite arcs, then close inward.
    const curve=(e.lane||0)*Math.min(1,(d-.98)*1.4,Math.max(0,8-d)*.5);
    const offset=curve*.78;
    // Match the centre rank's arrival despite taking the longer outside arc.
    const flankPace=Math.abs(curve)*[0,.28,.55,.78][b.swarm.wave];
    move(e,b.p.x+curl-dy*offset,b.p.y+.4*curl+dx*offset+(e.lane||0)*Math.min(1,d/5)*1.58,
      2.65+([0,0,.15,.32][b.swarm.leg]||0)+.25*Math.sin(e.seed)+.22*b.swarm.wave+(d>8?.9:flankPace),dt);
  }
  function defeat(b,e,kind,angle,extra=false){
    if(e.hp<=0)return 0;
    if(kind!=='ram')globalThis.CombatRate?.hit(b,e.hp,e.hp);
    e.hp=0;b.kills++;b.swarm.total++;
    // A follow-up can kill a frozen survivor before thaw. Release its
    // indicator and let the new hit drive the falling body immediately.
    if(e.timeLock){
      const crew=b.swarm.crew;
      if(crew)crew.marks=crew.marks.filter(m=>m.type!=='lock'||m.t!==e.timeLock.start||m.seed!==e.seed);
      delete e.timeLock;
    }
    if(!extra&&b.swarm.crew&&kind!=='ram')FieldCrew.defeat(b,e);
    if(!e.small)GasDefense.dropResource(b,e);
    if(e.chief)BankEvents.fallen(b,e);
    const stats=b.swarm.stats[b.swarm.wave];stats.kills++;stats[kind]++;
    const radial=Math.atan2(e.y-b.p.y,e.x-b.p.x),swung=kind==='sweep';
    const blow=swung&&e.impulse;
    const yaw=(angle??radial)+(blow?.21*Math.sin(e.seed*3.73):swung?-.45+.23*Math.sin(e.seed*2.7):.10*Math.sin(e.seed));
    if(e.small){
      const variance=.5+.5*Math.sin(e.seed*5.18),beam=kind==='beam';
      const travel=blow?.travel??1,height=blow?.lift??1;
      b.swarm.falling.push({...e,x0:e.x,y0:e.y,t0:b.time,kind,angle:yaw,initialZ:e.throwZ||e.suspended||0,suspended:0,throwZ:0,
        distance:swung?travel*((b.swarm.sweep?.last?4.6:2.5)+1.9*variance):beam?1.24+.94*variance:.95+.78*variance,
        lift:swung?height*((b.swarm.sweep?.last?1.3:.82)+.66*variance):beam?.47+.38*variance:.33+.30*variance,
        air:e.throwMove?.travel??(swung?Math.sqrt(height)*(.57+.19*variance):beam?.30+.11*variance:.26+.11*variance),
        tumble:(variance>.5?1:-1)*(swung?3.8:beam?2.15:1.3),roll:0,z:0,scale:1});
    }else b.flashes.push({x:e.x,y:e.y,type:e.type,life:.50,yaw});
    return 1;
  }
  function contactHeight(e){
    return e.chief?.final?(e.recover>0?2.23:1.68):e.chief?1.28:e.small?.44:.88;
  }
  // Snapshot the right, centre and left of the pass. An enemy at the edge
  // cannot pull the whole animation down when a different one is in front.
  function sweepTargets(b,yaw){
    const nearest=[Infinity,Infinity,Infinity],heights=[];
    const ground=PlanetSurface.height(b.p.x,b.p.y);
    for(const e of b.enemies){
      const x=e.x-b.p.x,y=e.y-b.p.y,d=Math.hypot(x,y);
      if(e.hp<=0||d>3.7)continue;
      const a=Math.atan2(y,x)-yaw,angle=Math.atan2(Math.sin(a),Math.cos(a));
      if(angle< -1.76||angle>2.31)continue;
      const lane=angle>.52?0:angle<-.52?2:1;
      if(d>=nearest[lane])continue;
      nearest[lane]=d;
      const core=e.chief?contactHeight(e):e.small?(e.type==='brine'?.58:.71):
        typeof GasForms!=='undefined'?GasForms.height(e,b.time)+.14:contactHeight(e);
      heights[lane]=Math.max(.5,Math.min(1.55,core+PlanetSurface.height(e.x,e.y)-ground));
    }
    if(!heights.length)return;
    const mid=heights[1]??(nearest[0]<nearest[2]?heights[0]:heights[2]);
    return [heights[0]??mid,mid,heights[2]??mid];
  }
  function contact(b,e,attack,yaw,entry,power=1,deflected=false){
    if(b.practice)BankPractice.hit(b,attack,e,power);
    if(!deflected&&e.struckAt===b.time)return;
    const s=b.swarm,dx=Math.cos(yaw),dy=Math.sin(yaw);
    const armor=deflected||armored(e);
    const strength=armor?.56:!entry?1.25:attack.scatter?1.16:1;
    if(!deflected){e.struckAt=b.time;e.struckYaw=yaw}
    const final=e.chief?.final,exposed=!!e.chief&&e.recover>0;
    const inset=final?(exposed?.52:1.2):e.small?.18:.48;
    let height=contactHeight(e);
    if(attack.id==='baton'&&attack.trail?.length){
      const z=attack.trail.at(-1).z-PlanetSurface.height(e.x,e.y);
      const upper=e.chief?height+.24:e.small?(e.type==='brine'?.72:.87):height+.35;
      height=Math.min(upper,Math.max(.35,z));
    }
    b.flashes.push({x:e.x-inset*dx,y:e.y-inset*dy,type:e.type,life:.5,small:true,
      // Finishers already place a material spark at each target. Avoid a second white flash.
      struck:true,personal:!!(attack.name||attack.personalWeapon)&&!armor,style:attack.id||attack.style,back:attack.back,yaw,height,
      strength,armor,entry,chief:!!e.chief,final,exposed,melee:!!attack.hits});
    // A ricochet gets a spark, never a second hit reaction or combo credit.
    if(deflected)return;
    // Every target reacts, but one volley or swing only moves the camera once.
    if(!attack.connected){
      attack.connected=true;
      if(attack===s.sweep&&b.kit.fx?.tool===0)b.kit.fx.touchTime=b.time;
      s.hitCue={time:b.time,dx,dy,strength};
    }
    // The first target in a penetrating shot must not mask a later core hit.
    const personal=!!attack.personalWeapon,melee=personal?attack.personalMelee:!!attack.hits;
    // A sweep gets one foreground hit even in a crowd. Let a charged flail
    // strike again on release and keep the boss armour cue independent.
    const pass=attack.beat||0;
    const fresh=personal&&melee&&attack.soundPass!==pass;
    if((e.chief&&b.time-(s.lastChiefSound??-1)>.055)||fresh||
        (!(personal&&melee)&&b.time-(s.lastSound??-1)>.065)){
      if(personal&&melee)attack.soundPass=pass;
      if(e.chief)s.lastChiefSound=b.time;
      b.onTargetHit?.(e.type,armor,{
        weapon:attack.personalWeapon,implement:!personal&&melee?attack.id:undefined,stage:attack.stage,finisher:attack.last,
        secondary:attack.cord||attack.kind==='echo',material:e.type,liquid:e.type==='brine',armor,kill:!armor&&e.hp<=damage(e,power,attack.style),
        melee,chain:!entry&&!melee,chief:!!e.chief,
        exposed,final,side:(b.p.x-e.x)/9
      });
      s.lastSound=b.time;
    }
  }
  function armored(e){
    return !e.small&&e.type==='quartz'&&!e.recover&&(!e.chief||e.attack>0||e.dash>0);
  }
  function damage(e,power,style){
    if(!e.chief)return power;
    if(!e.recover||e.chief.final&&style==='baton')return 1;
    return style==='pulse'?3:2;
  }
  function strike(b,e,kind,angle,power=1,style,extra=false){
    if(b.practice){e.hit=.23;return 0}
    if(armored(e)){e.hit=.18;return 0}
    if(b.swarm.crew&&FieldCrew.has(b.swarm.crew,'matter')&&!e.chief)e.frostUntil=b.time+1;
    // Boss armour normalises each hit. Clearing the surrounding pack still
    // benefits from penetration, discharge and the full resonance sweep.
    if(b.swarm.crew&&typeof CrewArts!=='undefined'&&!extra){
      if(kind==='beam'||kind==='sweep')CrewArts.direct(b,e);
      else CrewArts.credit(b);
    }
    if(b.slo?.difficulty==='hard'&&e.chief&&!extra&&(kind==='beam'||kind==='sweep'))BankEvents.weaponHit(b,e,kind);
    power=damage(e,power,style);
    // A heavy gravity strike takes about a second. A direct hit by the
    // fully upgraded head or singularity can crack a closed guardian core.
    // Never grant this to the secondary faults or an automatic effect.
    if(b.slo&&e.chief&&!extra&&b.swarm.personal&&b.swarm.crew?.major==='well'&&
       (style==='personal'&&kind==='sweep'||style==='pulse'&&kind==='beam')&&
       b.stationWeapons?.well?.[Number(kind==='beam')]===3&&!(e.gravityCrackUntil>b.time)){
      power+=2;
      e.gravityCrackUntil=b.time+1.25;
    }
    // Let both drones connect during an opening, but award the exposed
    // core bonus once per firing window, including a rapid follow-up pair.
    if(b.slo?.difficulty==='hard'&&b.swarm.personal&&b.swarm.crew?.major==='bot'&&
       e.chief&&e.recover>0&&!extra&&kind==='beam'&&style==='pulse'){
      if(e.droneCoreUntil>b.time)power=1;
      else e.droneCoreUntil=b.time+.72;
    }
    // The paired pistols and blades share one weak-point bonus per burst.
    // Keep every normal hit and let finishers and skills deal full damage.
    if(b.slo&&e.chief?.final&&e.recover>0&&b.swarm.crew?.major==='rush'&&
       (style==='pulse'||style==='personal')){
      if(e.coreBonusUntil>b.time)power=1;
      else {power=2;e.coreBonusUntil=b.time+.72}
    }
    // Reward manually hitting the exposed core. Secondary effects cannot
    // repeatedly cash in a single opening.
    if(e.chief?.final&&e.recover>0&&!extra&&b.swarm.personal&&!(e.coreBonusUntil>b.time)){
      const id=b.swarm.crew.major;
      if(b.slo&&id==='well'&&(kind==='beam'||kind==='sweep')){
        power+=2;
        e.coreBonusUntil=b.time+1.2;
      }else if(id==='gun'&&(kind==='beam'||kind==='sweep')||id==='wall'&&kind==='sweep'){
        power+=id==='gun'?3:1;
        e.coreBonusUntil=b.time+.9;
      }
    }
    if(e.chief?.final&&e.hp>e.chief.hp/2&&e.hp-power<=e.chief.hp/2){
      e.splitAt=b.time;
      b.swarm.rupture={start:b.time,x:e.x,y:e.y,yaw:e.yaw,scale:e.scale};
      b.onCue?.('rupture');
    }
    if(e.hp>power){globalThis.CombatRate?.hit(b,e.hp,power);e.hp-=power;e.hit=.23;return 0}
    let n=defeat(b,e,kind,angle,extra);
    if(n&&kind==='sweep'&&b.swarm.run?.picks.includes('recycle')){
      const run=b.swarm.run;
      run.cuts=(run.cuts||0)+1;
      if(run.cuts%3===0)b.kit.ammo=Math.min(b.supply.capacity,b.kit.ammo+1);
    }
    if(!e.small&&e.type==='quartz'){
      b.swarm.burst={x:e.x,y:e.y,time:b.time};
      for(const other of b.enemies)if(other.small&&Math.hypot(other.x-e.x,other.y-e.y)<4.7)n+=defeat(b,other,'chain',undefined,extra);
    }
    return n;
  }
  function skillHit(b,from,e,power,extra=false){
    const yaw=Math.atan2(e.y-from.y,e.x-from.x),hp=e.hp;
    contact(b,e,{style:'special'},yaw,null,power);
    strike(b,e,'chain',yaw,power,'special',extra);
    return e.hp<hp;
  }
  function tally(b,n){
    if(n<2)return;
    const s=b.swarm,row=s.stats[s.wave];row.multi++;row.best=Math.max(row.best,n);
    s.combo={n,time:b.time};
    if(n>=3)b.onCue?.('combo');
  }
  function trample(b,e){
    let n=0;
    for(const other of b.enemies)if(other.hp>0&&other.small&&Math.hypot(other.x-e.x,other.y-e.y)<1.25)n+=defeat(b,other,'ram');
    tally(b,n);
  }
  function animateFalls(b){
    const s=b.swarm;
    s.falling=s.falling.filter(e=>{
      // Only the struck body absorbs the impulse. Movement and the wave clock run continuously.
      const shock=e.kind==='sweep'&&e.impulse;
      const hold=e.kind==='beam'?.064:shock?(shock.stop??.032):e.kind==='sweep'?.036:0;
      const age=Math.max(0,b.time-e.t0-hold),u=Math.min(1,age/e.air),slide=Math.max(0,age-e.air);
      const flight=shock?1-(1-u)**(shock.heavy?2.38:1.91):hold?1-(1-u)**2.4:e.launched?u*(1.68-.68*u):u*(1.35-.35*u);
      const distance=e.distance*(flight+.11*Math.min(1,slide/.17));
      if(e.throwMove){
        e.linkFlight=true;
        PersonalArms.carry(b,e);
      }else if(!e.linkFlight){
        e.x=e.x0+Math.cos(e.angle)*distance;e.y=e.y0+Math.sin(e.angle)*distance;
      }
      e.z=(e.initialZ||0)*(1-u)+4*e.lift*u*(1-u);e.roll=e.tumble*flight;e.scale=Math.max(0,1-slide/.21);
      if(e.launched&&slide>0){
        const bounce=Math.min(1,slide/.2);
        e.z=.96*bounce*(1-bounce);
        e.roll+=bounce*Math.sign(e.tumble)*1.46;
        e.scale=1-bounce**3;
      }
      if(hold)e.breakup=shock?Math.max(0,(u-.19)/.81):u;
      if(u===1&&!e.landed){
        e.landed=true;GasDefense.dropResource(b,e);b.flashes.push({x:e.x,y:e.y,type:e.type,life:.5,small:true,yaw:e.angle});
      }
      return slide<.21;
    });
  }
  const boltSpeed=17;
  function finishRay(b,ray){
    ray.volley.kills+=ray.kills;
    if(--ray.volley.remaining===0)tally(b,ray.volley.kills);
  }
  function linked(b,a,c){
    const point=p=>[p.x,p.y,PlanetSurface.height(p.x,p.y)+.48];
    const end=point(c);
    return GasDefense.coverEnd(point(a),end,b.cabin)===end;
  }
  // Only the first unarmoured hit can branch. Branches do not trigger further branches.
  function discharge(b,ray,origin){
    const level=ray.volley.style==='heavy'?ray.volley.tier||0:0;
    ray.discharged=true;
    const distance=e=>Math.hypot(e.x-origin.x,e.y-origin.y);
    const targets=b.enemies.filter(e=>e.hp>0&&!ray.pierced.has(e)&&distance(e)<=(level===2?5.2:3.4)&&linked(b,origin,e));
    for(const e of targets.sort((a,c)=>distance(a)-distance(c)).slice(0,2+level)){
      // A branch and the continuing bolt cannot hit the same core twice.
      ray.pierced.add(e);
      ray.limit++;
      const yaw=Math.atan2(e.y-origin.y,e.x-origin.x);
      b.swarm.arcs.push({tier:level,x:origin.x,y:origin.y,tx:e.x,ty:e.y,time:b.time});
      contact(b,e,ray.volley,yaw);
      ray.kills+=strike(b,e,'chain',yaw);
    }
    if(targets.length)b.onGear?.('spark');
  }
  // Only one proc per sweep. Use the original hit set for chain exclusions.
  function modHit(b,swing,target){
    const s=b.swarm,run=s.run;
    if(!run||b.practice||b.time<(run.procAt??0)||swing.proc)return;
    if(swing.id==='gravity'){
      const required=s.personal&&['bot','life'].includes(s.crew.major)?1:2;
      if(!run.picks.includes('aftershock')||swing.hits.size<required)return;
      s.aftershock={x:target.x,y:target.y,at:b.time+.4};
    }else{
      if(!run.picks.includes('fork')||swing.hits.size<2)return;
      const branch={volley:swing,pierced:swing.hits,kills:0,limit:0};
      discharge(b,branch,target);
      if(!branch.limit)return;
      swing.kills+=branch.kills;
    }
    swing.proc=true;run.procAt=b.time+(swing.id==='gravity'?7:8);
    run.procs=(run.procs||0)+1;
  }
  const ringLife=.42,ringReach=4.6;
  function resonance(b){
    const s=b.swarm,w=s.ring;
    if(!w)return;
    const radius=ringReach*Math.min(1,(b.time-w.time)/ringLife);
    for(const e of b.enemies){
      if(e.hp<=0||w.hits.has(e))continue;
      const d=Math.hypot(e.x-w.x,e.y-w.y);
      if(d>radius||d<w.last-.15||!linked(b,w,e))continue;
      w.hits.add(e);
      const yaw=Math.atan2(e.y-w.y,e.x-w.x);
      contact(b,e,w,yaw);
      w.kills+=strike(b,e,'sweep',yaw);
    }
    w.last=radius;
    if(radius>=ringReach){tally(b,w.kills);s.ring=null}
  }
  // A burst can reach around the impact point only on unobstructed ground.
  function burst(b,origin,style,attack,direct){
    const ice=style==='prism',heavy=style==='gravity',tier=attack.volley?.tier||0;
    const r=ice?(tier?2.8:2.25):heavy?3.3:tier?3.65:2.8;
    const zone={x:origin.x,y:origin.y,time:b.time,style,r,life:ice?1.65:.48};
    if(heavy&&attack.stroke){
      // Freeze the strike in world space, even if the pilot turns or swaps tools.
      zone.stroke=attack.stroke;
      zone.yaw=attack.yaw;
      zone.beat=attack.beat;
      zone.life=attack.stroke==='well'?.65:attack.stroke==='time'?.61:.48;
    }
    b.swarm.fields.push(zone);
    if(tier===2&&(ice||style==='nova')){
      // Keep just coordinates. Impacts can occur after a switch or save.
      zone.burstAt=b.time+(ice?1.15:.42);
      zone.shot=attack.volley.shot;
    }
    if(ice)return;
    for(const e of b.enemies){
      if(heavy&&attack.stroke&&attack.hits.has(e))continue;
      if(e.hp<=0||e===direct||Math.hypot(e.x-zone.x,e.y-zone.y)>r||!linked(b,zone,e))continue;
      const yaw=Math.atan2(e.y-zone.y,e.x-zone.x);
      if(heavy&&attack.stroke){
        const front=(e.x-b.p.x)*Math.cos(attack.yaw)+(e.y-b.p.y)*Math.sin(attack.yaw);
        const side=(e.y-b.p.y)*Math.cos(attack.yaw)-(e.x-b.p.x)*Math.sin(attack.yaw);
        // A narrow thrust, rising wedge and crossing blows have different footprints.
        // The backwash clears the shoulders, then narrows along the thrust.
        if(attack.stroke==='gun'&&(front<-.75||Math.abs(side)>Math.max(1.28,3.1-.46*front)))continue;
        if(attack.stroke==='matter'&&Math.abs(side)>1.55+.38*Math.max(0,front))continue;
        if(attack.stroke==='bot'&&Math.abs(side-(attack.beat===1?.96:-.96))>1.48)continue;
        if(attack.stroke==='time'&&Math.abs(side-(front-2)*(attack.beat===1?-.55:.55))>1.68)continue;
      }
      if(heavy&&attack.stroke)attack.hits.add(e);
      contact(b,e,attack,yaw,null,heavy?3:2);
      if(b.swarm.crew&&heavy&&!armored(e))CrewArts.imprint(b,attack,e,attack.yaw,true,origin);
      attack.kills+=strike(b,e,heavy?'sweep':'chain',yaw,heavy?3:2);
    }
    b.onGear?.(heavy?'crush':'bloom');
  }
  function advanceBolts(b,dt){
    resonance(b);
    const s=b.swarm;
    if(s.aftershock&&b.time>=s.aftershock.at){
      const q=s.aftershock;
      s.aftershock=null;
      s.fields.push({x:q.x,y:q.y,time:b.time,style:'gravity',r:3.3,life:.48});
      for(const e of b.enemies)if(e.hp>0&&Math.hypot(e.x-q.x,e.y-q.y)<=3.3&&linked(b,q,e))skillHit(b,q,e,1,true);
      b.onGear?.('crush');
    }
    let shattered=false;
    for(const zone of s.fields){
      if(zone.burstAt==null||b.time<zone.burstAt)continue;
      delete zone.burstAt;
      const ice=zone.style==='prism';
      for(const e of b.enemies){
        if(e.hp<=0||e.lastShatter===zone.shot||Math.hypot(e.x-zone.x,e.y-zone.y)>zone.r||!linked(b,zone,e))continue;
        e.lastShatter=zone.shot;
        skillHit(b,zone,e,ice?1:2,true);
      }
      s.fields.push({style:ice?'shatter':'nova',time:b.time,x:zone.x,y:zone.y,r:zone.r,life:.4});
      if(!ice)b.onGear?.('bloom');
      else if(!shattered){shattered=true;b.onGear?.('chime')}
    }
    s.fields=s.fields.filter(zone=>b.time-zone.time<zone.life);
    for(const zone of s.fields){
      if(zone.style!=='prism')continue;
      for(const e of b.enemies){
        if(!e.chief&&e.hp>0&&Math.hypot(e.x-zone.x,e.y-zone.y)<zone.r&&linked(b,zone,e))e.frostUntil=b.time+.28;
      }
    }
    s.arcs=s.arcs.filter(link=>b.time-link.time<.29);
    s.bolts=s.bolts.filter(ray=>{
      if(ray.delay>0){
        ray.delay-=dt;
        if(ray.delay>0)return true;
        if(ray.rail)b.onGear?.('resonate');
        else if(ray.volley.echoed!==ray.stage){ray.volley.echoed=ray.stage;b.onGear?.('echo')}
      }
      const prev=ray.head;ray.head=Math.min(ray.range,prev+dt*(ray.speed||boltSpeed));
      const contacts=[];
      for(const e of b.enemies){
        if(e.hp<=0||ray.pierced.has(e))continue;
        const x=e.x-ray.x,y=e.y-ray.y,along=x*ray.c+y*ray.s;
        const near=prev===0?ray.near:prev-.45;
        if(along<near||along>ray.head+.12||(ray.wall&&along>=ray.range)||Math.abs(y*ray.c-x*ray.s)>(e.chief?1.48:e.small?.81:1.05))continue;
        contacts.push({e,along});
      }
      contacts.sort((a,c)=>a.along-c.along);
      for(const {e,along} of contacts){
        if(e.hp<=0||ray.pierced.has(e))continue;
        if(ray.pulse){
          const key=ray.rail?'lastRail':'lastPulse';
          if(e[key]===ray.volley.id)continue;
          e[key]=ray.volley.id;
        }
        ray.pierced.add(e);
        const armor=armored(e);
        // A spread can clear a whole pack, but a core only absorbs one hit
        // per fan. The delayed echo has its own impact window.
        if(e.chief&&ray.volley.scatter){
          const fan=ray.stage===2?'thirdCore':ray.after?'echoCore':'core';
          if(ray.volley[fan])continue;
          ray.volley[fan]=true;
        }
        const d=Math.max(0,Math.min(along,ray.head));
        contact(b,e,ray.volley,ray.yaw,[ray.x+d*ray.c,ray.y+d*ray.s,ray.z+d*ray.slope],ray.power);
        if(s.crew&&!armor)CrewArts.imprint(b,ray.volley,e,ray.yaw,false);
        ray.kills+=strike(b,e,'beam',ray.yaw,ray.power,ray.rail?'rail':ray.volley.style);
        if(!armor&&ray.style==='nova')burst(b,e,ray.style,ray,e);
        if(ray.style==='prism')burst(b,e,ray.style,ray);
        if(!armor&&ray.style!=='nova'&&ray.power>1&&!ray.discharged)discharge(b,ray,e);
        if(armor||ray.pierced.size===ray.limit){ray.head=Math.max(0,along);ray.done=true;break}
      }
      if(!ray.done&&ray.head<ray.range)return true;
      if(!ray.done&&ray.wall)b.coverHits.push({point:ray.wall,life:.16});
      if(!ray.done&&!ray.wall&&(ray.style==='nova'||ray.style==='prism')){
        burst(b,{x:ray.x+ray.range*ray.c,y:ray.y+ray.range*ray.s},ray.style,ray);
      }
      finishRay(b,ray);return false;
    });
  }
  function turnToward(from,to,dt){
    const delta=Math.atan2(Math.sin(to-from),Math.cos(to-from));
    return from+Math.sign(delta)*Math.min(Math.abs(delta),7.5*dt);
  }
  function gunLine(b){
    const yaw=b.g.facing,c=Math.cos(yaw),s=Math.sin(yaw);
    const [f,r,h]=Surveyor.muzzle(b.g,b.kit),base=PlanetSurface.height(b.p.x,b.p.y);
    const origin=[b.p.x+f*c-r*s,b.p.y+f*s+r*c,base+h];
    const shoulder=[b.p.x,b.p.y,base+1.26];
    return {origin,barrelHit:GasDefense.coverEnd(shoulder,origin,b.cabin),f,c,s};
  }
  function sightPoint(b){
    if(!b.swarm||b.mode!=='combat'||b.kit.tool!==1)return null;
    const {origin,barrelHit,f,c,s}=gunLine(b);
    if(barrelHit!==origin)return null;
    const range=Math.min((b.kit.ranged==='scatter'?7:reach)-f,4.2+2.1*(b.swarm.aimFocus||0));
    const end=[origin[0]+range*c,origin[1]+range*s,origin[2]+range*Math.tan(b.kit.aimPitch)];
    const hit=GasDefense.coverEnd(origin,end,b.cabin);
    return {origin,end:hit,contact:hit!==end};
  }
  // A pulse group is released by the live muzzle at its own simulation time.
  // One trigger costs one cell and can damage a given actor only once.
  function pulseRays(b,seq,index){
    const pattern=CrewStroke.set[seq.id],tier=seq.volley.tier;
    const angles=pattern.fire[index].slice(1);
    const rays=angles.map(angle=>({angle}));
    if(!index&&tier){
      rays.push({angle:-.165,wing:true},{angle:.165,wing:true});
      if(tier===2)rays.push({angle:0,rail:true});
    }
    return rays;
  }
  function releasePulse(b){
    const s=b.swarm,seq=s.firing;
    if(!seq)return;
    if(b.kit.fx?.pattern!==seq.id||b.kit.tool!==1){s.firing=null;return}
    const pattern=CrewStroke.set[seq.id];
    while(seq.index<pattern.fire.length){
      const due=pattern.fire[seq.index][0];
      if(b.time+1e-8<seq.start+due)return;
      const rays=pulseRays(b,seq,seq.index);
      const {origin:muzzle,barrelHit,f}=gunLine(b);
      if(!seq.index++)b.onPulse?.('pulse',false);
      else b.onCue?.('repeat-'+seq.id);
      const range=seq.range-f,slope=Math.tan(b.kit.aimPitch);
      const primary=seq.yaw+(rays.length===1?rays[0].angle:0);
      const dx=Math.cos(primary),dy=Math.sin(primary);
      const point=(u,v,d)=>[muzzle[0]+u*d,muzzle[1]+v*d,muzzle[2]+slope*d];
      if(barrelHit!==muzzle){
        b.coverHits.push({point:barrelHit,life:.16});
        seq.volley.remaining-=rays.length;
        if(!seq.volley.remaining)tally(b,seq.volley.kills);
        continue;
      }
      if(seq.index===1&&seq.volley.tier===2)CrewArts.linkShot(b,'pulse',seq.yaw,seq.range);
      s.launch={style:'pulse',time:b.time,muzzle,dx,dy,tip:GasDefense.coverEnd(muzzle,point(dx,dy,1.2),b.cabin)};
      for(const {angle,wing,rail} of rays){
        const yaw=seq.yaw+angle,c=Math.cos(yaw),sin=Math.sin(yaw);
        const end=point(c,sin,range),wall=GasDefense.coverEnd(muzzle,end,b.cabin);
        if(seq.id==='time')CrewArts.record(b,{x:muzzle[0],y:muzzle[1]},{x:wall[0],y:wall[1]},.72,1);
        s.bolts.push({style:'pulse',pulse:seq.id,rail,wing,delay:rail?.18:0,speed:rail?54:pattern.speed,x:muzzle[0],y:muzzle[1],z:muzzle[2],
          yaw,c,s:sin,slope,near:-f-.12,range:Math.hypot(wall[0]-muzzle[0],wall[1]-muzzle[1]),
          wall:wall===end?null:wall,head:0,kills:0,pierced:new Set(),limit:rail?8:wing?2:pattern.limit,power:1,volley:seq.volley});
      }
    }
    s.firing=null;
  }
  function weapons(b,input,dt,previousFacing,previousPosition){
    const s=b.swarm,p=b.p;
    s.melee=Math.max(0,s.melee-dt);
    const moving=input.forward||input.side;
    const heading=moving&&!input.holdAim?b.g.yaw+Math.atan2(input.side,input.forward):previousFacing;
    const arts=s.crew?.arts,returnShot=arts?.step||arts?.snapUntil>b.time;
    const dashYaw=s.crew?.active?.id==='rush'?s.crew.active.yaw:arts?.motion?.yaw;
    if(s.personal&&s.sweep&&moving&&!input.holdAim&&dashYaw==null){
      // Steer the recovery and wind-up. Hold the bearing through contact.
      const a=s.sweep,phase=(b.time-a.time)/a.duration;
      const speed=a.beat||phase<.15?1:.25;
      a.yaw=turnToward(a.yaw,heading,dt*speed);
    }
    if(dashYaw!=null&&s.sweep)s.sweep.yaw=dashYaw;
    b.g.facing=returnShot?(arts.step?CrewArts.stepYaw(arts.step,b.time):previousFacing):
      dashYaw!=null?dashYaw:
      s.personal?.finish?(s.personal.finish.aim??s.personal.finish.yaw):s.sweep?s.sweep.yaw:s.firing?s.firing.yaw:turnToward(previousFacing,heading,dt*(1-.61*(s.personal?.rpm||0)));
    // Gun yaw is authoritative. Let the hips catch up as the pilot changes footing.
    const facing=b.g.facing,difference=a=>Math.atan2(Math.sin(a-facing),Math.cos(a-facing));
    const lateral=b.g.speed>.2?Math.sin(difference(b.g.walkYaw??Math.atan2(b.g.vy,b.g.vx))):0;
    const hips=b.g.footYaw??previousFacing;
    b.g.footYaw=facing+Math.max(-.95,Math.min(.95,difference(turnToward(hips,facing+.48*lateral,dt*3.7))));
    b.g.lookLead=returnShot||dashYaw!=null?0:Math.max(-.32,Math.min(.32,difference(heading)));
    // Personal strokes can also move the pilot. Pose once after the lunge
    // or retreat, before sampling the blade or the muzzle.
    const step=previousPosition&&s.crew&&typeof CrewSuit!=='undefined'
      ?()=>CrewSuit.advance(b,previousPosition,dt,input):null;
    if(!s.personal)step?.();
    if(b.kit.fx)b.kit.fx.yaw=b.g.facing;
    s.aimFocus=(s.aimFocus||0)+(Number(!!input.holdAim)-(s.aimFocus||0))*(1-Math.exp(-dt*9));
    if(s.personal)return PersonalArms.update(b,input,dt,{contact,strike,armored,modHit,tally,gunLine,step});
    if(returnShot)return;
    if(s.firing){releasePulse(b);return}
    if((input.melee||s.meleeMain&&input.fire)&&!s.melee&&!s.sweep){
      const id=BankEvents.secondary(b.kit);
      const pace=s.crew?FieldCrew.tempo(s.crew,true):1;
      const stroke=id==='gravity'&&s.crew?.major;
      const duration=(stroke?CrewStroke.set[stroke].duration:id==='moon'?.76:id==='gravity'?1.08:swingTime)*pace;
      const cycle=stroke&&CrewStroke.set[stroke].cycle||interval(b.kit,true);
      s.meleeCycle=cycle*pace*(s.run?.picks.includes('edge')?.82:1);
      if(s.crew&&FieldCrew.has(s.crew,'rush'))s.meleeCycle*=.9;
      s.sweep={stroke,sample:b.practice&&BankPractice.attempt(b),id,duration,coil:b.kit.coil,x:p.x,y:p.y,yaw:b.g.facing,time:b.time,edge:2.03,hits:new Set(),kills:0};s.melee=s.meleeCycle;b.kit.tool=0;
      b.kit.fx={stroke,tool:0,life:duration,duration,variant:id,previous:!!b.practice?.previous,yaw:b.g.facing};
      if(id==='baton')b.kit.fx.sweepTargets=sweepTargets(b,facing);
      if(id!=='gravity'&&s.crew?.major==='time')CrewArts.record(b,p,p,3.4,1);
      b.onMelee?.(!!b.kit.coil,id);
    }
    if(s.sweep){
      const swing=s.sweep,age=b.time-swing.time;
      b.g.facing=b.kit.fx.yaw=swing.yaw;
      swing.x=p.x;swing.y=p.y;
      const u=age/swing.duration;
      if(swing.id!=='gravity'){
        const [f,r,h]=Surveyor.batonTip(b.g,b.kit),c=Math.cos(facing),v=Math.sin(facing);
        swing.trail??=[];
        let angle=Math.atan2(r,f);
        if(swing.id==='baton'){
          // Follow the glove through the centre. At either end the outer
          // energy arc covers the full sector even for a short follow-through.
          const outer=FieldKit.batonPose(u)[0];
          const fade=Math.min(1,Math.max(0,(.43-u)/.13,(u-.53)/.115));
          angle=Math.min(swing.edge,angle+(outer-angle)*fade*fade*(3-2*fade));
        }
        swing.trail.push({x:p.x+f*c-r*v,y:p.y+f*v+r*c,z:PlanetSurface.height(p.x,p.y)+h,time:b.time,angle});
        const window=swing.id==='baton'?.225*swing.duration:.09;
        while(swing.trail.length>1&&swing.trail[1].time<b.time-window)swing.trail.shift();
      }
      if(swing.id==='gravity'){
        const form=swing.stroke&&CrewStroke.set[swing.stroke],beats=form?.contacts||[.56];
        if(form){
          const [x,y,z]=Surveyor.batonTip(b.g,b.kit),c=Math.cos(facing),v=Math.sin(facing);
          swing.trail??=[];
          swing.trail.push({x:p.x+c*x-v*y,y:p.y+v*x+c*y,z:PlanetSurface.height(p.x,p.y)+z,time:b.time});
          while(swing.trail.length&&swing.trail[0].time<b.time-.125)swing.trail.shift();
        }
        while(!swing.slammed&&u>=beats[swing.beat||0]){
          const beat=swing.beat||0;
          swing.beat=beat+1;swing.slammed=swing.beat===beats.length;
          const grip=form&&Surveyor.sampleGrip(form.keys,beats[beat]);
          const yaw=facing+(grip?grip[3]:0);
          const reach=swing.stroke==='gun'?2.35:2.15;
          const center={x:p.x+reach*Math.cos(yaw),y:p.y+reach*Math.sin(yaw)};
          if(linked(b,p,center)){
            burst(b,center,'gravity',swing);
            modHit(b,swing,center);
            if(s.crew&&typeof CrewArts!=='undefined'&&!beat){
              CrewArts.hammer(b,center,swing);
              CrewArts.record(b,center,center,3.3,1);
            }
          }else b.onGear?.('plateHit');
        }
      }else if(swing.id==='moon'){
        const back=u>=.46;
        if(back&&!swing.back){swing.back=true;swing.hits.clear();swing.connected=false;swing.edge=-1.49}
        const edge=FieldKit.batonPose(u,'moon')[0];
        if(u>=.15&&u<=.80){
          for(const e of b.enemies){
            const dx=e.x-p.x,dy=e.y-p.y;
            if(e.hp<=0||swing.hits.has(e)||Math.hypot(dx,dy)>3.45)continue;
            const a=Math.atan2(dy,dx)-facing,angle=Math.atan2(Math.sin(a),Math.cos(a));
            if(angle<Math.min(swing.edge,edge)-.22||angle>Math.max(swing.edge,edge)+.22||!linked(b,p,e))continue;
            swing.hits.add(e);
            contact(b,e,swing,a+facing);
            if(s.crew&&!armored(e))CrewArts.imprint(b,swing,e,swing.yaw,true);
            swing.kills+=strike(b,e,'sweep',a+facing);
            modHit(b,swing,e);
          }
          swing.edge=edge;
        }
      }else if(u>=.30&&u<.74){
        const edge=swing.id==='baton'?Math.min(swing.edge,swing.trail.at(-1).angle):FieldKit.batonPose(u)[0];
        for(const e of b.enemies){
          if(e.hp<=0||swing.hits.has(e))continue;
          const dx=e.x-p.x,dy=e.y-p.y;
          if(Math.hypot(dx,dy)>(swing.coil?4.1:3.7))continue;
          const theta=Math.atan2(dy,dx)-swing.yaw,angle=Math.atan2(Math.sin(theta),Math.cos(theta));
          if(angle<edge-.28||angle>swing.edge+.28||!linked(b,p,e))continue;
          swing.hits.add(e);
          contact(b,e,swing,Math.atan2(dy,dx),null,swing.coil?3:1);
          if(s.crew&&!armored(e))CrewArts.imprint(b,swing,e,swing.yaw,true);
          swing.kills+=strike(b,e,'sweep',undefined,swing.coil?3:1,swing.id);
          modHit(b,swing,e);
        }
        swing.edge=edge;
      }
      const release=swing.stroke?CrewStroke.set[swing.stroke].release??.94:
        (swing.id==='moon'||swing.id==='gravity')?.94:.75;
      if(u<release)return;
      if(swing.coil&&b.time>=(s.resonanceAt||0)){
        s.resonanceAt=b.time+3.2;
        s.ring={sample:swing.sample,x:p.x,y:p.y,time:b.time,hits:swing.hits,kills:swing.kills,last:0};
        b.onGear?.('resonate');
      }else tally(b,swing.kills);
      s.sweep=null;
    }
    if(s.meleeMain)return;
    // A quick melee can finish its recovery until an actual shot interrupts it.
    if(b.kit.tool===0){
      if(b.kit.fx&&(!input.fire||b.reload>0||!FieldKit.availableShots(b.kit)))return;
      b.kit.tool=1;b.kit.fx=null;
    }
    if(b.reload>0)return;
    const yaw=b.g.facing;
    const scatter=b.kit.ranged==='scatter',gun=FieldKit.equipped(b.kit);
    const style=b.kit.ranged,ice=style==='prism',nova=style==='nova';
    const shotReach=scatter?7:reach;
    const c=Math.cos(yaw),v=Math.sin(yaw),z=PlanetSurface.height(p.x,p.y)+1.26;
    const endZ=PlanetSurface.height(p.x+shotReach*c,p.y+shotReach*v)+.42;
    b.kit.aimPitch=Math.atan2(endZ-z,shotReach);
    if(!input.fire||!FieldKit.spendShot(b.kit))return;
    if(s.crew&&FieldCrew.has(s.crew,'gun')&&++s.crew.shots%5===0)b.kit.ammo++;
    const tier=s.run?.picks.includes('sync')?FieldRun.charge(b):0;
    const pattern=s.crew&&style==='pulse'&&!gun.enhanced?s.crew.major:null;
    const duration=pattern?CrewStroke.set[pattern].fire.at(-1)[0]+.24:scatter?.66:.235;
    const echo=scatter&&b.kit.echo;
    const recovery=pattern?CrewStroke.set[pattern].volleyRecovery||0:0;
    b.reload=b.cycle=(interval(b.kit,false)+recovery)*(s.crew?FieldCrew.tempo(s.crew,false):1)*(s.run?.picks.includes('pulse')?.85:1);b.g.facing=yaw;
    b.kit.fx={tool:1,variant:b.kit.ranged,duration,life:duration,yaw,pitch:b.kit.aimPitch,enhanced:gun.enhanced,recoil:gun.recoil||1.1};
    if(pattern){
      const spec=CrewStroke.set[pattern];
      b.kit.fx.pattern=pattern;
      const total=spec.fire.reduce((n,group)=>n+group.length-1,0);
      s.triggerId=(s.triggerId||0)+1;
      s.firing={id:pattern,start:b.time,yaw,index:0,range:pattern==='gun'?14:pattern==='wall'?8:shotReach,
        volley:{id:s.triggerId,style:'pulse',tier,kills:0,remaining:total+(tier?1+tier:0),scatter:false}};
      releasePulse(b);return;
    }
    const {origin:muzzle,barrelHit:atBarrel,f}=gunLine(b);
    b.onPulse?.(b.kit.ranged,!!gun.enhanced);
    if(atBarrel!==muzzle){b.coverHits.push({point:atBarrel,life:.16});return}
    const slope=Math.tan(b.kit.aimPitch),range=shotReach-f;
    if(s.crew?.major==='time'){
      const end=GasDefense.coverEnd(muzzle,[muzzle[0]+range*c,muzzle[1]+range*v,endZ],b.cabin);
      CrewArts.record(b,{x:muzzle[0],y:muzzle[1]},{x:end[0],y:end[1]},scatter?1.25:.72,1);
    }
    const offsets=ice?[-.255,0,.255]:scatter?[-1,-.5,0,.5,1].map(i=>i*gun.spread):[0];
    // The echo stays on the original line even if the pilot turns or swaps.
    if(echo){
      offsets.push(-.115,0,.115);
      if(tier)offsets.push(-.23,.23);
      if(tier===2)offsets.push(-.08,0,.08);
    }else if(tier&&scatter)offsets.push(-.78,.78);
    else if(tier&&ice)offsets.push(-.51,.51);
    const volley={tier,shot:tier?(s.triggerId=(s.triggerId||0)+1):0,sample:b.practice&&BankPractice.attempt(b),style:echo?'echo':gun.enhanced?'heavy':style,kills:0,remaining:offsets.length,scatter};
    const flashEnd=[muzzle[0]+c*1.2,muzzle[1]+v*1.2,muzzle[2]+slope*1.2];
    if(tier===2)CrewArts.linkShot(b,volley.style,yaw,shotReach);
    s.launch={style:volley.style,time:b.time,muzzle,scatter,dx:c,dy:v,tip:GasDefense.coverEnd(muzzle,flashEnd,b.cabin)};
    for(const [index,offset] of offsets.entries()){
      const stage=echo&&index>=5?(index>=10?2:1):0;
      const angle=yaw+offset,dx=Math.cos(angle),dy=Math.sin(angle);
      const end=[muzzle[0]+range*dx,muzzle[1]+range*dy,muzzle[2]+range*slope];
      const wall=GasDefense.coverEnd(muzzle,end,b.cabin);
      s.bolts.push({style,speed:nova?13:ice?26:boltSpeed,echo,stage,delay:stage*.25,after:stage>0,x:muzzle[0],y:muzzle[1],c:dx,s:dy,yaw:angle,z:muzzle[2],slope,near:-f-.12,
        range:Math.hypot(wall[0]-muzzle[0],wall[1]-muzzle[1]),wall:wall===end?null:wall,head:0,kills:0,pierced:new Set(),limit:scatter&&!echo&&tier===2?3:scatter||ice||nova?1:gun.enhanced?7:5,power:nova?2:gun.enhanced?3:1,volley});
    }
  }
  function finish(b){
    const s=b.swarm,row=s.stats[s.wave];row.seconds=s.age;
    if(s.age<BankEvents.duration(s)||b.enemies.length)return;
    for(const ray of s.bolts)finishRay(b,ray);s.bolts=[];if(s.sweep)tally(b,s.sweep.kills);
    if(s.ring)tally(b,s.ring.kills);
    s.firing=null;s.ring=null;s.aftershock=null;s.fields=[];s.arcs=[];b.kit.fx=null;s.guardUntil=0;
    b.surges=[];b.focus=null;s.sweep=null;b.kit.tool=s.meleeMain?0:1;
    if(s.crew){s.crew.active=null;s.crew.marks=[];if(typeof CrewArts!=='undefined')CrewArts.finish(s.crew)}
    if(s.personal)PersonalArms.clear(b);
    if(b.slo){SloPatrol.cleared(b);return}
    if(s.wave===3){b.mode='won';return}
    b.mode='intermission';b.wait=3;
    b.kit.durability=Math.min(100,b.kit.durability+14);
    // The starter kit can put spare power back into a depleted shield.
    if(s.leg===undefined&&s.search&&!s.reserve.length&&b.kit.shield<45)
      b.kit.shield=Math.min(45,b.kit.shield+20);
  }
  function next(b){const s=b.swarm;s.wave++;s.age=0;s.next=.1;s.pack=0;b.mode='combat'}
  function draw(ctx,b,pt,scale,tracer,project,visible,bloom){
    const s=b.swarm;
    function arc(x,y,r,start,end,height,color,width){
      ctx.beginPath();
      for(let i=0;i<=30;i++){const a=start+(end-start)*i/30,p=pt(x+Math.cos(a)*r,y+Math.sin(a)*r,height);if(p)i?ctx.lineTo(...p):ctx.moveTo(...p)}
      ctx.strokeStyle=color;ctx.lineWidth=width*scale;ctx.stroke();
    }
    for(const ray of s.bolts){
      if(ray.delay>0)continue;
      const point=d=>[ray.x+d*ray.c,ray.y+d*ray.s,ray.z+d*ray.slope];
      const a=point(Math.max(0,ray.head-(ray.style==='scatter'?1.08:ray.power>1?3.35:1.8))),p=point(ray.head);
      if(ray.rail){
        tracer(point(Math.max(0,ray.head-5.4)),p,[[21,'#ff773b50'],[8,'#ffc55c'],[3,'#ffffed']]);
        const pos=visible(p)&&project(p);
        if(pos)bloom(...pos,21*scale,14*scale,'255,183,68',.92);
      }else if(ray.wing)tracer(a,p,[[9,'#6dffff59'],[3,'#7cfff8'],[1,'#ffffff']]);
      else if(ray.pulse){
        const ink=FieldCrew.roster[ray.pulse].color;
        const w=ray.pulse==='well'?2.3:ray.pulse==='gun'?1.45:1;
        tracer(a,p,[[11*w,ink+'45'],[4*w,ink],[1.55*w,'#ffffff']]);
        if(visible(p)){const pos=project(p);if(pos)bloom(...pos,9*scale*w,8*scale*w,FieldCrew.roster[ray.pulse].trim,.7)}
      }else if(ray.style==='nova'){
        tracer(a,p,[[18,'#ab198f3e'],[7,'#e136c399'],[2,'#ffabf0']]);
        tracer(point(Math.max(0,ray.head-.22)),p,[[19,'#ed3dff69'],[11,'#f657dd']]);
      }else if(ray.style==='prism')tracer(a,p,[[10,'#3199ff52'],[3,'#58caff'],[1.3,'#ffffff']]);
      else if(ray.stage===2)tracer(a,p,[[16,'#ff498a70'],[6,'#ff6188'],[2,'#fffadc']]);
      else if(ray.style==='scatter'&&ray.volley.tier===2&&!ray.echo)tracer(point(Math.max(0,ray.head-1.7)),p,[[13,'#ff571668'],[6,'#ff8835'],[2,'#fffde1']]);
      else if(ray.style==='scatter'&&!ray.echo)tracer(a,p,[[10,'#ff7d1e55'],[4,'#ffb535'],[1.8,'#fffbcc']]);
      else tracer(a,p,ray.after?[[12,'#ff707786'],[6,'#ff6047'],[2,'#ffffdb']]:ray.echo?[[7,'#ffaa3a88'],[3,'#ffec96']]:ray.power>1?[[10,'#b879ff88'],[5,'#bb92ff'],[2,'#fff7ff']]:[[7,'#46e7e388'],[3.3,'#94fff4'],[1.5,'#fffde8']]);
      if((ray.style==='prism'||ray.style==='nova')&&visible(p))BankFx.head(ctx,ray,project(p),project(a),scale,b.time,bloom);
    }
    for(const link of s.arcs){
      const u=(b.time-link.time)/.29;
      ctx.save();ctx.globalAlpha=1-u*u;
      ctx.beginPath();
      for(let j=0;j<=10;j++){
        const f=j/10,n=Math.sin(f*Math.PI)*Math.sin(j*13.8+Math.floor(u*6)*4)*.11;
        const p=pt(link.x+(link.tx-link.x)*f+(link.ty-link.y)*n,
          link.y+(link.ty-link.y)*f-(link.tx-link.x)*n,.58+.43*Math.sin(Math.PI*f)+n);
        if(p)j?ctx.lineTo(...p):ctx.moveTo(...p);
      }
      for(const [color,width] of link.tier===2?[['#9229ff88',19],['#f592ff',7],['#fff5ff',2.5]]:[['#8533ff73',14],['#b486ff',5],['#fff4ff',2.1]]){
        ctx.strokeStyle=color;ctx.lineWidth=width*scale;ctx.stroke();
      }
      ctx.restore();
    }
    if(s.ring){
      const w=s.ring,u=Math.min(1,(b.time-w.time)/ringLife),r=ringReach*u;
      ctx.save();ctx.globalAlpha=Math.min(1,(1-u)*4);
      arc(w.x,w.y,r,0,Math.PI*2,.28,'#ff8e3980',15);
      arc(w.x,w.y,r,0,Math.PI*2,.28,'#fff4a2',3);
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6+u*.25;
        arc(w.x,w.y,r*.87,a,a+.28,.46,'#ffc15a',5);
      }
      ctx.restore();
    }
    if(s.burst&&b.time-s.burst.time<.46){
      const u=(b.time-s.burst.time)/.46;arc(s.burst.x,s.burst.y,.4+u*4.3,0,Math.PI*2,.35,'rgba(235,172,255,'+(1-u)+')',4);
    }
    if(s.personal)PersonalFx.draw(ctx,b,pt,scale,bloom);
    if(s.combo&&b.time-s.combo.time<.82){
      const p=pt(b.p.x,b.p.y,2.55);
      if(p&&s.personal&&!(s.rupture&&b.time-s.rupture.start<1.48)){
        p[0]=Math.max(66*scale,p[0]-132*scale);
      }
      if(p&&s.rupture&&b.time-s.rupture.start<1.48){
        p[0]=Math.min(ctx.canvas.width-74*scale,p[0]+151*scale);
        p[1]+=89*scale;
      }
      if(p){ctx.textAlign='center';ctx.font='bold '+Math.round(18*scale)+'px system-ui';ctx.lineWidth=3;
        const text=s.combo.n+' 연쇄 격파';ctx.strokeStyle='#202025';ctx.strokeText(text,...p);ctx.fillStyle='#ffe29e';ctx.fillText(text,...p)}
    }
  }
  return {tally,approach,phases,swingCycle,interval,start,animateFalls,advanceBolts,populate,minor,weapons,trample,finish,next,draw,gunLine,sightPoint,linked,skillHit};
})();
