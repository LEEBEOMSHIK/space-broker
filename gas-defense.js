// Optional on-foot encounter on the dry bank of Slo. The trial owns its own kit and observations.
const GasDefense=(()=>{
  const tau=2*Math.PI,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const ground=(x,y)=>PlanetSurface.height(x,y);
  const home={x:-1000,y:-1000,remote:true},empty=new Set();
  const intake={x0:19,x1:26,y:16.5,radius:2.45};
  const intakeSite={id:'intake',x:(intake.x0+intake.x1)/2,y:intake.y};
  const names=['이산화탄소형','수증기형','혼합 군집','염수형','석영형','염수 · 석영 혼합전'];
  const waves=[
    ['co2','co2','co2','co2'],
    ['steam','steam','steam','steam'],
    ['co2','steam','co2','steam','steam','co2','steam','co2'],
    ['brine','brine'],['quartz','quartz'],['brine','quartz','brine','quartz']
  ];
  const tips=['물길 양끝에서 가스가 차오른다. 낮은 길이 잠기기 전에 둑으로 올라가자.',
    '수증기를 차가운 취수관으로 유인하자. 몸이 물방울로 맺혀 내려앉는 순간 발사한다.',
    '둑을 따라 저지대 가스층을 피하고, 취수관에 맺히는 물방울을 노리자.',
    '염수가 부풀면 물결이 지나갈 길을 보고 옆으로 빠져나가자.',
    '석영의 앞판이 닫히면 옆으로 피한다. 돌진 뒤 결정판이 벌어질 때 중심핵을 노리자.',
    '염수의 물살을 가로질러 피하고, 돌진을 끝낸 석영의 핵을 조준하자.'];
  const discoveries=['관측 기록 · 이산화탄소 군집이 흩어진 뒤에도 무거운 가스는 낮은 길에 남는다.','관측 기록 · 취수관에서 응결한 핵은 잠시 노출된 뒤 다시 증발한다.',null,
    '관측 기록 · 염수의 쇄파는 방출 순간에 경로가 고정된다.',
    '관측 기록 · 석영은 돌진을 멈출 때 결정판 사이로 핵을 드러낸다.'];
  const maxHp={co2:2,steam:1,brine:3,quartz:2};
  const gatherTime=1.50,releaseTime=1.65,spillTime=8,dropTime=1.05,pulseCycle=1.4;
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const materials={co2:'이산화탄소 시료',steam:'응결수',brine:'농축 염수',quartz:'석영 결정'};
  const emptyBag=()=>({co2:0,steam:0,brine:0,quartz:0});
  function contents(bag){
    return Object.entries(materials).filter(([id])=>bag[id]>0).map(([id,name])=>name+' ×'+bag[id]).join(' · ');
  }
  function dropResource(b,e){
    const {left,right,front,back}=limits(b);
    let x=clamp(e.x,left,right);
    const type=e.type;
    let y=clamp(e.y,front,back);
    if(PlanetSurface.solidRock(x,y,.25)){
      // Knockback can throw the body onto a boulder. Leave the sample at its foot.
      search: for(let r=.4;r<=5;r+=.4)for(let i=0;i<12;i++){
        const a=i*tau/12,px=clamp(x+r*Math.cos(a),left,right),py=clamp(y+r*Math.sin(a),front,back);
        if(!PlanetSurface.solidRock(px,py,.25)){x=px;y=py;break search}
      }
    }
    if(!PlanetSurface.arena&&x>intake.x0-.4&&x<intake.x1+.4&&Math.abs(y-intake.y)<.6)y=intake.y+(y<intake.y?-.62:.62);
    if(b.slo?.active){
      const drop={x,y};
      SloPatrol.constrain(b.slo.active,drop);
      x=drop.x;y=drop.y;
    }
    const amount=e.small?1:3;
    const pile=b.drops.find(d=>!d.pull&&d.type===type&&Math.hypot(d.x-x,d.y-y)<.85);
    if(pile)pile.amount+=amount;
    else b.drops.push({x,y,type,amount});
  }
  const magnetRadii=[3.35,6];
  // Landing pack only. Field exploration still uses its own ore-based refill.
  const supply={capacity:60,cacheCells:16,perCharge:2,between:20,backup:8,delay:3};
  function breakShield(b){
    const leg=b.swarm.leg;
    if(leg===undefined)return 0;
    const limit=leg===3&&b.rules?.tier==='hard'?22:10;
    return Math.max(0,Math.min(limit,45-b.kit.shield));
  }
  function breakHint(b){
    const s=b.swarm,parts=[],lang=language();
    const air=s.airRefillWave===s.wave?Math.round(s.airAdded||0):0;
    const shield=Number(breakShield(b).toFixed(1)),secs=Math.ceil(b.wait);
    if(air>0)parts.push(['산소 +'+air+'초','O₂ +'+air+'s','酸素 +'+air+'秒','氧气 +'+air+'秒'][lang]);
    if(shield>0)parts.push(['보호막 +'+shield+' 예정','Shield +'+shield+' next','シールド +'+shield+' 予定','护盾即将 +'+shield][lang]);
    if(!parts.length)parts.push(['정비 완료','Serviced','整備完了','整备完成'][lang]);
    parts.push(['다음 무리 '+secs+'초','Next wave in '+secs+'s','次の群れまで '+secs+'秒','下一波 '+secs+'秒'][lang]);
    return parts.join(' · ');
  }
  function recharge(b,count,source){
    // Accumulate partial cells across small pickups instead of rounding every
    // one-cell recovery back to one. Never carry overflow past a full battery.
    const scaled=count*(b.rules?.supply??1)+(b.cellFraction||0);
    const added=Math.min(Math.floor(scaled+1e-8),supply.capacity-b.kit.ammo);
    b.cellFraction=added+b.kit.ammo>=supply.capacity?0:Math.max(0,scaled-added);
    if(added<=0)return;
    b.kit.ammo+=added;
    const last=b.chargeNotice;
    const previous=last?.source===source&&b.time-last.time<.65?last.amount:0;
    b.chargeNotice={source,amount:previous+added,time:b.time};
  }
  function updatePower(b,dt){
    if(b.kit.ammo>=FieldKit.equipped(b.kit,1).cost){b.backupTime=0;return}
    b.backupTime+=dt;
    if(b.backupTime+1e-8<supply.delay)return;
    recharge(b,supply.backup,'비상');
    b.backupTime=0;
  }
  // Cost per pulse, shield gain by tier and max pulses held during contact.
  const defaultSalvage={cost:12,broker:3,hunter:2,capacity:0};
  const salvageProfiles={
    well:{cost:5,broker:7,hunter:6,capacity:2},
    wall:{cost:9,broker:5,hunter:5,capacity:2},
    life:{cost:9,broker:5,hunter:5,capacity:2},
    time:{cost:9,broker:7,hunter:4,capacity:1},
    gun:{cost:10,broker:4,hunter:3,capacity:1}
  };
  // Only a depleted suit in the current seal can recycle samples.
  function salvagePulse(b,amount){
    const c=b.swarm?.crew,k=b.kit;
    if(!c||b.mode!=='combat'||!b.slo.active||b.rules?.drain||k.shield>=35||
       !b.impact)return;
    const z=b.slo.active;
    // Gravity gathers the most exposed samples. Spore and echo pilots
    // also need to break contact before their next close-range pass.
    if(c.major==='rush'&&(c.exposedUntil>b.time||c.driveReady>b.time))return;
    const profile=salvageProfiles[c.major]||defaultSalvage;
    const {cost,capacity}=profile;
    const strength=b.slo.difficulty==='hard'?profile.hunter:profile.broker;
    if(b.time-b.impact.time<1.4){
      // Compression, spores and barrier cells can hold two pulses under
      // pressure. Collect again after escaping to actually release them.
      if(capacity)z.recycled=Math.min(cost*capacity,(z.recycled||0)+amount);
      return;
    }
    z.recycled=(z.recycled||0)+amount;
    if(z.recycled<cost)return;
    const pulse=Math.floor(z.recycled/cost);z.recycled%=cost;
    const gain=FieldCrew.heal(b,Math.min(35-k.shield,pulse*strength));
    if(gain>0)b.swarm.recovery={time:b.time,gain};
  }
  function collectNearby(b,dt){
    if(!b.drops.length)return;
    const bonus=b.swarm?.crew&&FieldCrew.has(b.swarm.crew,'well')?1.5:0;
    const radius=magnetRadii[b.magnetLevel]+(b.stationPull||0)+(b.front?FieldWeather.pull(b.front):0)+
      bonus+(b.slo?.magnetBonus||0)+(b.swarm?.run?.picks.includes('pull')?2:0);
    for(let i=b.drops.length-1;i>=0;i--){
      const d=b.drops[i];
      if(!d.pull){
        d.lift=Math.max(0,(d.lift||0)-3*dt);
        if(Math.abs(b.p.x-d.x)>radius||Math.abs(b.p.y-d.y)>radius)continue;
      }
      const range=dist(b.p,d);
      if(!d.pull&&range>radius)continue;
      const to=[b.p.x,b.p.y,ground(b.p.x,b.p.y)+.72];
      const from=[d.x,d.y,ground(d.x,d.y)+.31+(d.lift||0)];
      if(coverEnd(from,to,b.cabin)!==to){
        d.pull=0;d.lift=Math.max(0,(d.lift||0)-3*dt);
        continue;
      }
      d.pull=(d.pull||0)+dt;
      // A short lift reads at close range; then even a sprinting pilot can tow the sample in.
      const rise=clamp(d.pull/.32,0,1);
      d.lift=.66*rise*(2-rise);
      const travel=Math.min(range,dt*Math.min(14,Math.max(0,d.pull-.08)*18));
      if(range>.0001){
        d.bearing=Math.atan2(b.p.y-d.y,b.p.x-d.x);
        d.x+=(b.p.x-d.x)*travel/range;d.y+=(b.p.y-d.y)*travel/range;
      }
      if(range-travel>.22||d.pull<.28)continue;
      b.bag[d.type]+=d.amount;b.drops.splice(i,1);
      if(b.mode!=='won'){
        b.recovered+=d.amount;
        if(b.front)FieldWeather.collect(b,d.amount);
        if(b.swarm?.crew)FieldCrew.pickup(b,d.amount);
        if(!b.rules?.drain&&b.swarm?.run?.picks.includes('flux'))b.kit.shield=Math.min(100,b.kit.shield+2);
        // Only the sample's emergency charge is shared. The two recovery
        // meters keep fractional progress, including single-unit pickups.
        const charge=b.swarm?.crew?.major==='bot'?d.amount*FieldCrew.sampleCharge(b):d.amount;
        if(charge>0){
          if(b.slo&&b.slo.difficulty!=='easy')salvagePulse(b,charge);
          else if(!b.slo&&b.swarm?.leg!==undefined)Voyage.recover(b,charge);
        }
        if(b.swarm&&['heavy','nova','echo'].includes(BankEvents.primary(b.kit))){
          b.swarm.reclaim=(b.swarm.reclaim||0)+d.amount;
          if(b.swarm.reclaim>=6){recharge(b,Math.floor(b.swarm.reclaim/6),'전지 재생');b.swarm.reclaim%=6}
        }
        recharge(b,Math.floor(b.recovered/supply.perCharge),'회수');
        b.recovered%=supply.perCharge;
      }
      if(!b.receipt||b.time-b.receipt.time>1.25){
        b.receipt={items:emptyBag(),time:b.time};b.onPickup?.();
      }
      b.receipt.items[d.type]+=d.amount;b.receipt.time=b.time;
    }
  }
  function nearIntake(e){
    return Math.hypot(e.x-clamp(e.x,intake.x0,intake.x1),e.y-intake.y)<intake.radius;
  }
  function start(stage=0){
    const p={x:28.8,y:18.1},g=PlanetSurface.start(),kit=FieldKit.start(p,{x:1,y:1},null);
    g.yaw=Math.PI/2;g.facing=g.yaw;g.tilt=.72;
    kit.tool=1;kit.targets=[];kit.ranged='pulse';kit.ammo=supply.capacity;
    if(stage===6)kit.aimPitch=-.09;
    return {p,g,kit,stage,intakeSite,supply,recovered:0,backupTime:0,cycle:pulseCycle,magnetLevel:0,swarm:stage===6?BankSwarm.start():null,mode:'ready',
      get hp(){return kit.durability},time:0,elapsed:0,next:0,spawned:0,kills:0,
      enemies:[],surges:[],flashes:[],shots:[],coverHits:[],pools:[],drops:[],bag:emptyBag(),exposure:0,reload:0,hurt:0,wait:0,focus:null};
  }
  function begin(b){
    b.mode='combat';b.exposure=0;b.elapsed=0;b.next=0;b.spawned=0;b.kills=0;b.focus=null;b.shots=[];b.flashes=[];b.pools=[];b.surges=[];
  }
  function spawn(b,type,i){
    const side=i%4<2?(i%2?-1:1):(i%2?1:-1);
    // Fixed approaches along both ends of the bank. Reject near entrances, including
    // when the player is standing on the edge; never clamp a spawn back towards them.
    const xs=side>0?[27,34,41,48,55,62]:[20,13,6,-1,-8,-15];
    const ys=type==='co2'?[17.2,19.5]:[12.3,20.5];
    const gates=xs.flatMap(x=>ys.map((_,j)=>({x,y:ys[(j+i)%ys.length]})))
      .filter(q=>side*(q.x-b.p.x)>=14);
    const gate=b.slo?SloPatrol.entrance(b,i,side,0):PlanetSurface.arena?.entrance(b.p,i,side,16,0)||gates.find(q=>b.enemies.every(e=>dist(q,e)>2.7))||gates[0];
    b.enemies.push({type,...gate,hp:Math.max(1,Math.round(maxHp[type]*(b.rules?.hp??1)))+Number(!!b.rules?.elite),seed:i*2.399+b.stage*.71,
      age:0,stride:i*.67,yaw:side>0?Math.PI:0,wet:0,hit:0,attack:0,dash:0,recover:0,
      drop:0,evap:0,wait:1.3+i*.12,dx:0,dy:0,side,mark:null});
  }
  function move(e,x,y,speed,dt){
    const dx=x-e.x,dy=y-e.y,d=Math.hypot(dx,dy),s=Math.min(1,speed*dt/Math.max(.001,d));
    if(d>.08){
      const turn=Math.atan2(dy,dx)-e.yaw;
      e.yaw+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*5));
    }
    e.stride+=d*s;e.x+=dx*s;e.y+=dy*s;
  }
  function hurt(b,n,source,attacker,attack){
    const defended=BankSignals.blocked(b,attack);
    if(defended&&b.slo?.difficulty==='normal'&&b.swarm?.chief)BankEvents.guarded(b);
    if(defended&&b.swarm?.personal)PersonalArms.parry(b,attacker);
    if(b.swarm?.crew&&typeof CrewArts!=='undefined'&&CrewArts.block(b,attack,attacker,defended))return;
    if(defended)return;
    if(b.hurt>0)return;
    if(b.slo&&!attacker?.small)n=Math.max(1,Math.round(n*.52));
    // Navigator gives the strongest protection to a depleted suit. The
    // extra load on a charged shield must never spill into durability.
    const outer=!b.slo&&b.swarm?.leg>0&&b.rules?.tier==='easy';
    const shieldHit=b.slo&&b.rules?.shieldDamage?Math.round(n*b.rules.shieldDamage):outer?Math.round(n*.96):0;
    if(outer)n*=1.14;
    // Ease the spike on the return escort without changing tells, spawn
    // budgets, contact pressure or the relative cost of lethal contracts.
    if(!b.slo&&b.swarm?.leg===3&&b.rules?.tier==='hard'&&attacker&&!attacker.small){
      n*=b.swarm.wave===3 ? .82 : .88;
    }
    if(b.rules)n=Math.max(1,Math.round(n*b.rules.damage));
    const shieldLoad=Math.max(0,shieldHit-n);
    const crew=b.swarm?.crew;
    let breachBonus=0;
    if(crew?.major==='rush'&&crew.exposedUntil>b.time&&attacker){
      const repeat=(b.slo?.difficulty??b.rules?.tier)==='hard'&&crew.overextended;
      breachBonus=Math.round(n*(repeat?.75:.4));
      n+=breachBonus;
      crew.exposedUntil=0;
      b.swarm.notice={trait:true,text:repeat?'연속 돌파 피격 · 피해 +75%':'돌파 중 피격 · 피해 +40%',until:b.time+1};
    }
    let braced=0;
    if(crew?.major==='well'&&crew.arts?.braceUntil>b.time&&attacker&&!attacker.small&&n>1){
      braced=Math.min(9,Math.floor(n/2));
      n-=braced;
      crew.arts.braceUntil=0;
      b.swarm.notice={trait:true,text:'중력 완충 · 피해 −'+braced,until:b.time+1};
      b.onGear?.('plateHit');
    }
    // Teo's stored charge buffers one floor hit, never a successful dodge or a charge.
    if(crew?.major==='wall'&&crew.charge>=6&&attacker?.floor){
      crew.charge-=6;
      const reduction=Math.min(n,6);
      n-=reduction;
      b.swarm.notice={text:'장벽 완충 · 충전 6 소모 · 피해 −'+reduction,until:b.time+1.1};
      b.onGear?.('plateHit');
    }
    // Consecutive heavy hits in a guardian fight overload the shield. A
    // clean six-second window resets the chain. Never amplify knockback.
    const pressure=guardianLoad(b,attacker,n);
    // Phase equipment draws two extra shield units per unguarded hit.
    // The surcharge can never overflow into suit wear.
    if(b.slo&&crew?.major==='matter')n+=Math.min(2,Math.max(0,b.kit.shield-n));
    // Mora shares shield power with active drone systems. Resolve only
    // unblocked attacks, and keep the physical impulse at its original size.
    const drain=crew?.major==='bot'&&attacker
      ?Math.min(FieldCrew.droneLoad(b),Math.max(0,b.kit.shield-n)):0;
    const load=n>0?Math.min(shieldLoad+pressure,Math.max(0,b.kit.shield-n-drain)):0;
    const {absorbed,wear}=FieldKit.damageSuit(b.kit,n+drain+load);
    const broken=absorbed>0&&b.kit.shield===0;
    if(b.swarm?.crew?.major==='wall')b.swarm.crew.charge=Math.min(20,b.swarm.crew.charge+absorbed);
    // Only unshielded force from the final guardian injures the pilot.
    const injury=attacker?.chief?.final||attacker?.crown?Math.min(b.kit.health,wear):0;
    b.kit.health-=injury;
    if(b.swarm?.buffer&&b.kit.shield===0&&b.hp>0){
      b.swarm.buffer=false;b.kit.shield=25;
      b.swarm.notice={text:'긴급 보호막 작동 · 25% 복구',until:b.time+2.5};
      b.onGear?.('guard');
    }
    if(b.slo?.outer?.reserve&&b.kit.shield===0&&b.hp>0){
      b.slo.outer.reserve=false;b.kit.shield=40;
      b.swarm.notice={text:'축전소 예비 보호막 · 40% 복구',until:b.time+2.5,trait:true};
      b.onGear?.('guard');
    }
    b.hurt=attacker?.small ? .52 : .70;b.lastHit=source;
    const length=attacker?Math.hypot(attacker.dx,attacker.dy)||1:1;
    const dx=attacker?attacker.dx/length:0,dy=attacker?attacker.dy/length:0;
    b.impact={time:b.time,dx,dy,damage:n+load,absorbed,wear,injury,kind:attacker?'strike':'exposure',
      material:attacker?.type,small:!!attacker?.small,broken};
    if(load>shieldLoad)b.impact.overload=load-shieldLoad;
    if(breachBonus)b.impact.breachBonus=breachBonus;
    if(braced)b.impact.braced=braced;
    if(drain){
      b.impact.droneDrain=drain;
      b.impact.damage+=drain;
      b.swarm.notice={trait:true,text:'드론 전력 공유 · 보호막 추가 −'+drain,until:b.time+1};
    }
    if(attacker){
      const force=clamp(n/19,.32,1),speed=1.1+5.7*force;
      const angle=Math.atan2(dy,dx)-(b.g.footYaw??b.g.facing);
      const foot=Math.sin(angle)-.65*Math.cos(angle)>=0?1:-1;
      Object.assign(b.impact,{force,foot,vx:dx*speed,vy:dy*speed,travel:0,x:b.p.x-.31*dx,y:b.p.y-.31*dy});
      b.g.vx+=dx*speed;b.g.vy+=dy*speed;
    }
    if(b.swarm)b.swarm.stats[b.swarm.wave].damage+=n+drain+load;
    if(b.onCue)b.onCue(b.impact.broken?'shieldCrack':wear?'suitHit':'shieldHit',-dx*.65);
    else b.onImpact?.(Boolean(attacker));
    if(!b.hp||!b.kit.health){
      b.loss={cause:!b.hp?'suit':'injury',source};
      b.mode='lost';
    }
  }
  const losses={
    air:['산소 고갈','Oxygen depleted','酸素切れ','氧气耗尽'],
    pressure:['우주복 감압','Suit pressure lost','スーツ減圧','宇航服失压'],
    exposure:['환경 노출','Exposure','環境ダメージ','环境伤害'],
    suit:['우주복 파손','Suit disabled','スーツ破損','宇航服损坏'],
    injury:['치명상','Fatal injury','致命傷','致命伤'],
    zone:['완료 구역 유지','Cleared areas saved','制圧済み区域を維持','保留已完成区域'],
    wave:['이전 보상 유지','Prior rewards saved','前の報酬を維持','保留先前奖励'],
    roam:['마지막 보상부터','Last reward','直前の報酬から','从上次奖励处继续'],
    cabin:['선내 복귀','Back to cabin','船内へ','返回船舱'],
    retry:['재도전','Retry','再挑戦','重试'],
    resume:['탐사 재개','Resume survey','探索再開','继续探索']
  };
  const language=()=>typeof Origin==='undefined'?0:Math.max(0,['ko','en','ja','zh-Hans'].indexOf(Origin.settings?.language));
  const lossLabel=key=>losses[key][language()];
  function lossText(b){
    const cause=b.loss?.cause||(!b.kit.air?'air':!b.hp?'suit':'injury');
    const detail=!language()&&b.loss?.source?' · '+b.loss.source:'';
    const saved=!b.zoneEntry?'cabin':b.zoneEntry.mode==='roam'?'roam':b.slo?'zone':'wave';
    return lossLabel(cause)+detail+' · '+lossLabel(saved);
  }
  function guardianLoad(b,attacker,n){
    const boss=b.swarm?.chief;
    if(!boss||!attacker||attacker.small||n<=0)return 0;
    if(!b.slo){
      if(!(b.swarm.leg>0)||b.rules?.tier!=='easy')return 0;
      // Two large hits in a short window tax only the remaining shield.
      const repeated=b.time<boss.overloadUntil;
      boss.overloadUntil=b.time+6;
      return repeated?8:0;
    }
    boss.overload=b.time<boss.overloadUntil?Math.min(24,boss.overload+12):0;
    boss.overloadUntil=b.time+6;
    return boss.overload;
  }
  // A brine front detaches from the body. The route is fixed at wind-up, including
  // a shallow bend in the bank. Its foam crest and contact check use the same curve.
  function frontPoint(line,u){
    const bend=Math.sin(Math.PI*u)*line.bend;
    return {x:line.x+line.dx*line.length*u-line.dy*bend,y:line.y+line.dy*line.length*u+line.dx*bend};
  }
  function advanceSurges(b,dt){
    for(const f of b.surges){
      f.u=Math.min(1,f.u+dt*5.6/f.length);
      const q=frontPoint(f,f.u),d=frontPoint(f,f.u+.001);
      const a=Math.atan2(d.y-q.y,d.x-q.x),dx=Math.cos(a),dy=Math.sin(a);
      const x=b.p.x-q.x,y=b.p.y-q.y;
      if(!f.hit&&Math.abs(x*dx+y*dy)<.52&&Math.abs(-x*dy+y*dx)<BankSignals.surge.radius){
        if(f.bossWave&&BankSignals.active(b))BankEvents.guarded(b);
        f.hit=true;hurt(b,f.returnWave?14:f.crown?27:12,f.intercept?'회피로 차단':f.pincer?'왕관 협공':f.undertow?'회수 쇄파':f.flank?'협공 쇄파':f.returnWave?'후속 쇄파':f.crown?'왕관 쇄파':'염수형 쇄파',{dx,dy,crown:f.crown},BankSignals.surge);
      }
    }
    b.surges=b.surges.filter(f=>f.u<1);
  }
  function advanceMaterial(b,e,dt){
    const brine=e.type==='brine',d=dist(e,b.p);
    if(e.recover>0){
      if(e.struck){
        const age=2.65-e.recover;
        const rebound=.047*(Math.exp(-age*12)-Math.exp(-(age+dt)*12));
        e.x-=e.dx*rebound;e.y-=e.dy*rebound;
      }
      e.recover=Math.max(0,e.recover-dt);return;
    }
    if(e.dash>0){
      const step=Math.min(e.dash,dt);
      e.x+=e.dx*step;e.y+=e.dy*step;e.dash=Math.max(0,e.dash-step);
      if(b.swarm)BankSwarm.trample(b,e);
      if(!e.struck&&dist(e,b.p)<BankSignals.charge.radius){
        e.struck=true;e.dash=0;
        hurt(b,19,'석영형 돌진',e,BankSignals.charge);
      }
      if(!e.dash){e.recover=2.65;e.wait=3.6}
      return;
    }
    if(e.attack>0){
      e.attack=Math.max(0,e.attack-dt);
      if(!e.attack){
        if(brine){
          b.surges.push({...e.line,u:0,hit:false});e.recover=.84;e.wait=3.4;
        }else{
          e.dash=e.line.length/8.4;e.dx=e.line.dx*8.4;e.dy=e.line.dy*8.4;e.struck=false;
        }
      }
      return;
    }
    const attackRange=b.swarm?(brine?(b.swarm.wave?12.0:8.2):9.2):(brine?6.7:6);
    if(d<attackRange&&PlanetSurface.arena?.flankCover?.(e,b.p,dt,move,()=>BankSwarm.linked(b,e,b.p)))return;
    if(e.wait<=0&&d<attackRange){
      e.yaw=Math.atan2(b.p.y-e.y,b.p.x-e.x);
      e.line={x:e.x,y:e.y,dx:Math.cos(e.yaw),dy:Math.sin(e.yaw),length:d+1.8,bend:brine?.72*e.side:0};
      e.attack=BankSignals.kind(e).windup*(b.rules?.tell??1);
      b.onCue?.(brine?'wave':'rush',(b.p.x-e.x)/9);
    }else if(d>(brine?4.2:2.5)){
      move(e,b.p.x,b.p.y,brine?2.75:2.16+.55*Math.cos(e.stride*3),dt);
    }
  }
  function advanceEnemy(b,e,dt){
    const p=b.p,t=b.time,co2=e.type==='co2';
    if(e.timeLock){
      if(t<e.timeLock.until)return;
      delete e.timeLock;
    }
    e.hit=Math.max(0,e.hit-dt);e.wait=Math.max(0,e.wait-dt*(b.rules?.rate??1));
    e.age+=dt;
    if(e.age<.85)return;
    if(e.staggerEnd>b.time||e.throwMove)return;
    if(!e.chief&&e.frostUntil>b.time&&!e.attack&&!e.dash&&!e.recover)dt*=.36;
    if(b.slo&&SloPatrol.bypass(b,e,dt,move))return;
    // Commit to both corners of the intake. Releasing a flanker at the
    // first corner sends it straight back into the obstruction.
    if(b.swarm&&!PlanetSurface.arena&&!e.attack&&!e.dash&&!e.recover&&!e.fuse&&!e.suspended&&
       (e.small||e.type==='brine')&&(!e.chief||!e.chief.final&&!e.floor&&!e.flanks)){
      const bank=Math.sign(p.y-intake.y),across=(e.y-intake.y)*bank;
      if(e.detour&&(e.detour.bank!==bank||across>=.62))delete e.detour;
      if(!e.detour&&across<0&&across>-3.5&&e.x>intake.x0-.5&&e.x<intake.x1+.5&&
         (!e.chief||!BankSwarm.linked(b,p,e))){
        e.detour={bank,x:e.x+p.x<intake.x0+intake.x1?intake.x0-.85:intake.x1+.85};
      }
      if(e.detour){
        const route=e.detour;
        if(Math.abs(e.x-route.x)<.24)route.rounded=true;
        move(e,route.x,intake.y+bank*(route.rounded?.82:-.82),2.8,dt);
        return;
      }
    }
    if(e.chief){BankEvents.attack(b,e,dt,move,hurt);return}
    if(e.small){BankSwarm.minor(b,e,dt,move,hurt);return}
    if(e.type==='brine'||e.type==='quartz'){advanceMaterial(b,e,dt);return}
    if(co2){
      // Settle at a choke point on this side of the pilot. The released gas stays
      // in the hollow even if the pilot doubles back or disperses its source.
      if(e.release>0){
        e.release=Math.max(0,e.release-dt/releaseTime);
        if(!e.release)e.reform=.82;
        return;
      }
      e.reform=Math.max(0,(e.reform||0)-dt);
      if(e.attack>0){
        e.attack=Math.max(0,e.attack-dt);
        e.gather=1-e.attack/gatherTime;
        if(!e.attack){
          e.gather=0;e.release=1;b.onCue?.('carbonVent',e.side*.56);
          b.pools.push({x:e.x,y:e.y,side:e.side,seed:e.seed,life:spillTime});
          e.wait=5.8;
        }
        return;
      }
      const choke=b.front?.port==='tal'?p.x+e.side*2.8:clamp(p.x+e.side*3.6,12,35);
      const lane=b.front?.port==='tal'?p.y+.65*Math.sin(e.seed):17.6+.45*Math.sin(e.seed+e.x*.25);
      move(e,choke,lane,dist(e,{x:choke,y:lane})>6?2.25:1.7,dt);
      if(e.wait<=0&&Math.abs(e.x-choke)<1.1){
        e.attack=gatherTime;b.onCue?.('carbonDraw',e.side*.56);
      }
      return;
    }
    if(e.drop>0){
      e.drop=Math.max(0,e.drop-dt);
      if(e.drop===0)e.evap=2.2;
      return;
    }
    if(e.evap>0){
      e.evap=Math.max(0,e.evap-dt);
      e.wet=Math.max(0,e.wet-dt*2.3);
    }else{
      e.wet=clamp(e.wet+(nearIntake(e)?1.18:b.front?.port==='slo'&&e.recover>0?2.2:-1.6)*dt,0,1);
      if(e.wet>=1){
        e.drop=dropTime;e.dash=0;e.attack=0;e.recover=0;e.wait=.8;
        return;
      }
    }
    if(e.recover>0){e.recover=Math.max(0,e.recover-dt);return}
    if(e.attack>0){
      e.attack=Math.max(0,e.attack-dt);
      if(!e.attack){
        e.dx=(e.mark.x-e.x)/.44;e.dy=(e.mark.y-e.y)/.44;e.dash=.44;
        e.wait=2.6;b.onCue?.('steamJet',-Math.cos(e.yaw)*.58);
      }
      return;
    }
    if(e.dash>0){
      const step=Math.min(e.dash,dt);e.x+=e.dx*step;e.y+=e.dy*step;e.dash-=step;
      if(dist(p,e)<1.15)hurt(b,15,'수증기형 돌진',e);
      if(e.dash<=0)e.recover=.57;
      return;
    }
    const drift=.70*Math.sin(t*1.7+e.seed);
    move(e,p.x+drift,p.y,2.26-.70*e.wet,dt);
    if(e.wait<=0&&dist(p,e)<4.25){
      e.yaw=Math.atan2(p.y-e.y,p.x-e.x);
      e.mark={x:e.x+5.1*Math.cos(e.yaw),y:e.y+5.1*Math.sin(e.yaw)};
      e.attack=.94;b.onCue?.('steamSeal',-Math.cos(e.yaw)*.58);
    }
  }

  function spreadPack(enemies,dt){
    // Keep approaching bodies apart without pushing an attack off its telegraph.
    for(let i=0;i<enemies.length;i++)for(let j=i+1;j<enemies.length;j++){
      const a=enemies[i],b=enemies[j];
      if(a.small&&b.small){
        const dx=a.x-b.x,dy=a.y-b.y;
        if(Math.abs(dx)>1.75||Math.abs(dy)>1.75)continue;
        const d=Math.hypot(dx,dy);
        const space=1.50+.24*Math.abs(dx)/(d||1);
        if(d<space){
          const force=(space-d)*Math.min(.5,dt*11);
          const x=d?dx/d:Math.cos(a.seed),y=d?dy/d:Math.sin(a.seed);
          // A queued attacker has planted its feet. Only the incoming
          // ranks yield, so crowd pressure cannot slide its warning away.
          if(!a.fuse&&!a.attack&&!a.timeLock){a.x+=force*x;a.y+=force*y}
          if(!b.fuse&&!b.attack&&!b.timeLock){b.x-=force*x;b.y-=force*y}
        }
        continue;
      }
      if(a.throwMove||b.throwMove||a.type!==b.type||a.drop||b.drop||a.release||b.release||a.slam||b.slam||a.attack||b.attack||a.dash||b.dash||a.recover||b.recover)continue;
      const spacing=a.type==='co2'?2.30:1.52,dx=a.x-b.x,dy=a.y-b.y,d=Math.hypot(dx,dy);
      if(d>=spacing)continue;
      const force=(spacing-d)*Math.min(.5,dt*2.4);
      const x=d?dx/d:Math.cos(a.seed),y=d?dy/d:Math.sin(a.seed);
      if(!a.timeLock){a.x+=force*x;a.y+=force*y}
      if(!b.timeLock){b.x-=force*x;b.y-=force*y}
    }
  }
  function pick(b){
    let nearest=null,best=Infinity;
    for(const e of b.enemies){
      if(e.age<.85||e.hp<=0||e.type==='steam'&&e.drop<=0||!e.small&&e.type==='quartz'&&e.recover<=0)continue;
      const d=dist(b.p,e);if(d>=(b.swarm?10.5:8))continue;
      const priority=d-(e.drop>0||e.type==='quartz'&&e.recover>0?8:0);
      if(priority<best){best=priority;nearest=e}
    }
    return nearest;
  }
  function fire(b,target){
    if(!FieldKit.spendShot(b.kit))return;
    const {p,g}=b;
    const shield=!target&&b.enemies.filter(e=>e.type==='quartz'&&e.age>.85&&dist(e,p)<8)
      .sort((a,c)=>dist(a,p)-dist(c,p))[0];
    const aim=target||shield;
    const yaw=aim?Math.atan2(aim.y-p.y,aim.x-p.x):g.facing;
    const h=ground(p.x,p.y)+1.36;
    const end=aim?[aim.x,aim.y,ground(aim.x,aim.y)+GasForms.height(aim,b.time)]:
      [p.x+Math.cos(yaw)*6,p.y+Math.sin(yaw)*6,h];
    g.facing=yaw;
    const origin=[p.x+.48*Math.cos(yaw),p.y+.48*Math.sin(yaw),h];
    const obstruction=coverEnd([p.x,p.y,h],origin);
    const impact=obstruction===origin?coverEnd(origin,end):obstruction;
    b.shots.push({origin:obstruction===origin?origin:[p.x,p.y,h],end:impact,life:.19});b.reload=pulseCycle;b.onPulse?.();
    b.kit.fx={tool:1,variant:'pulse',duration:.22,life:.22,yaw,pitch:Math.atan2(end[2]-h,Math.max(.5,Math.hypot(end[0]-p.x,end[1]-p.y))),recoil:1};
    if(impact!==end){b.coverHits.push({point:impact,life:.16});return}
    if(shield)shield.hit=.23;
    if(!target)return;
    const before=target.hp;
    target.hp=target.drop>0?0:target.hp-1;target.hit=.23;
    globalThis.CombatRate?.hit(b,before,before-target.hp);
    if(target.hp===0){
      dropResource(b,target);
      b.kills++;b.flashes.push({x:target.x,y:target.y,type:target.type,life:.50});
    }
  }
  // Sweep successive lobes down the bank. Rendering and exposure sample the same footprint.
  function lobes(pool,visit){
    const age=spillTime-pool.life;
    for(let j=0;j<6;j++){
      const fill=clamp((age-j*.17)/.74,0,1)*clamp(pool.life/1.45,0,1);
      if(fill<=0)continue;
      const x=pool.x-pool.side*j*.79,y=pool.y+.46*j+.24*Math.sin(pool.seed+j);
      visit(x,y,(1.65+.1*j)*fill,(1.10+.11*j)*fill,j);
    }
  }
  function gasContact(b){
    if(ground(b.p.x,b.p.y)>.42)return false;
    let inside=false;
    for(const pool of b.pools)lobes(pool,(x,y,rx,ry)=>{
      if(((b.p.x-x)/rx)**2+((b.p.y-y)/ry)**2<1)inside=true;
    });
    return inside;
  }
  function tick(b,input,dt){
    const previousFacing=b.g.facing;
    let previousPosition;
    b.time+=dt;
    globalThis.CombatRate?.tick(b,dt);
    if(b.swarm&&(b.mode==='combat'||b.mode==='intermission'))b.swarm.clock+=dt;
    for(const list of [b.shots,b.flashes,b.pools,b.coverHits]){
      for(let i=list.length-1;i>=0;i--){list[i].life-=dt;if(list[i].life<=0)list.splice(i,1)}
    }
    if(b.swarm)BankSwarm.animateFalls(b);
    if(b.kit.fx&&(b.kit.fx.life-=dt)<=0)b.kit.fx=null;
    if(b.practice){BankPractice.step(b,input,dt);return}
    // Refill before walking, so a player who clears a wave on their last
    // breath survives the break. Saving mid-break cannot grant it twice.
    if(b.mode==='intermission'&&!b.slo&&b.swarm?.leg>0&&b.onZoneEntry&&
        b.swarm.airRefillWave!==b.swarm.wave){
      b.swarm.airRefillWave=b.swarm.wave;
      b.swarm.airAdded=Math.min(60,FieldKit.airCapacity-b.kit.air);
      b.kit.air+=b.swarm.airAdded;
    }
    if(['combat','intermission','won','roam','regroup','reward'].includes(b.mode)){
      if(b.slo&&b.g.trike?.riding){
        previousPosition={...b.p};
        SloPatrol.drive(b,input,dt);
      }else previousPosition=walkBank(b,input,dt);
      if(b.mode==='lost'){
        b.loss={cause:!b.kit.air?'air':b.kit.pressure<18?'pressure':'exposure'};
        return;
      }
      if(b.slo){SloPatrol.contain(b,previousPosition);SloPatrol.walk(b,begin)}
      if(b.swarm?.search)BankEvents.discover(b);
      if(b.front){
        if(b.mode==='combat')FieldWeather.tick(b,dt,escapeStep);
        else delete b.front.band;
      }
      collectNearby(b,dt);
      if(b.swarm?.leg!==undefined)Voyage.survey(b,dt);
    }
    if(b.mode==='intermission'){
      b.reload=0;
      if(b.swarm)b.swarm.melee=0;
      b.wait-=dt;
      if(b.wait<=0){
        if(!b.swarm?.search)recharge(b,supply.between,'보급');
        b.backupTime=0;
        if(b.swarm){
          b.kit.shield+=breakShield(b);
          BankSwarm.next(b);
          // The draft and intermission recharge are already resolved. Never
          // carry a failed wave's loot into another attempt.
          if(!b.slo&&b.swarm.leg>0)b.onZoneEntry?.(b);
        }else{b.stage++;begin(b)}
      }
      return;
    }
    if(b.mode!=='combat')return;
    if(!b.swarm?.search)updatePower(b,dt);
    else if(b.swarm.spareCells>0&&!FieldKit.availableShots(b.kit)){
      const cells=Math.min(b.swarm.spareCells,supply.capacity-b.kit.ammo);
      b.swarm.spareCells-=cells;
      recharge(b,cells,'장비함 예비분');
    }
    b.hurt=Math.max(0,b.hurt-dt);b.reload=Math.max(0,b.reload-dt);b.elapsed+=dt;
    if(b.swarm){b.swarm.age+=dt;BankSwarm.populate(b,spawn);BankEvents.update(b,dt,spawn)}
    else if(b.spawned<waves[b.stage].length&&b.elapsed>=b.next){
      spawn(b,waves[b.stage][b.spawned],b.spawned);b.spawned++;
      b.next=b.elapsed+(b.stage>=3?(b.spawned===1?1.4:3.2):b.spawned%2===1?.22:b.stage===2?1.35:2.5);
    }
    if(b.swarm?.leg!==undefined)Voyage.terrain(b,dt);
    if(b.swarm)BankSwarm.approach(b);
    for(const e of b.enemies){if(e.hp>0)advanceEnemy(b,e,dt);if(b.mode==='lost')return}
    advanceSurges(b,dt);if(b.mode==='lost')return;
    spreadPack(b.enemies,dt);
    if(b.slo)for(const e of b.enemies)SloPatrol.separate(b.slo.active,e);
    if(PlanetSurface.arena)for(const e of b.enemies)PlanetSurface.arena.separate(e);
    const exposed=gasContact(b);
    b.exposure=clamp(b.exposure+(exposed?1:-2.8)*dt,0,1);
    if(exposed&&b.exposure>=1)hurt(b,7,'저지대 가스층 체류');
    if(b.mode==='lost')return;
    b.focus=b.swarm?null:pick(b);
    if(b.swarm){BankSwarm.weapons(b,input,dt,previousFacing,previousPosition);BankSwarm.advanceBolts(b,dt)}
    else if(input.fire&&b.reload===0)fire(b,b.focus);
    if(b.swarm?.crew)FieldCrew.update(b,dt,(x,y)=>escapeStep(x,y,b));
    if(b.slo)SloPatrol.contain(b,previousPosition);
    b.enemies=b.enemies.filter(e=>e.hp>0);
    if(b.swarm){BankSwarm.finish(b);return}
    if(b.kills===waves[b.stage].length){
      b.mode=b.stage%3===2?'won':'intermission';b.wait=3.6;b.focus=null;b.pools=[];b.surges=[];
      b.g.speed=0;b.g.vx=b.g.vy=0;
    }
  }
  const limits=b=>b?.slo?SloPatrol.bounds:PlanetSurface.arena||{left:12,right:35,front:7.5,back:20.2};
  function escapeStep(x,y,b){
    if(b?.slo&&(!SloPatrol.inSeal(b,x,y)||!SloPatrol.clearSite(b,x,y)))return false;
    const {left,right,front,back}=limits(b);
    if(x<left||x>right||y<front||y>back)return false;
    if(!PlanetSurface.arena&&x>intake.x0-.35&&x<intake.x1+.35&&Math.abs(y-intake.y)<.44)return false;
    return PlanetSurface.walkable(x,y);
  }
  function walkBank(b,input,dt){
    const previous={...b.p};
    const hit=b.impact?.kind==='strike'&&b.time-b.impact.time<.68?b.impact:null;
    const running=input.run&&!b.kit.winded&&b.kit.stamina>0&&Boolean(input.forward||input.side);
    const art=b.swarm?.crew?.arts;
    const pace=b.swarm?.personal?.finish||art?.returning||art?.motion?0:b.swarm?.personal?.charge ? .72 :b.swarm?.crew?.major==='wall'&&art?.second?.left ? .84 : 1;
    // A sighted side step has to fit between the boots. Leave free runs
    // and fore/aft movement alone, including with a rotated camera.
    let footing=1;
    if(b.swarm?.crew&&input.holdAim&&(input.side||input.forward)){
      const angle=b.g.yaw+Math.atan2(input.side,input.forward)-b.g.facing;
      const lateral=Math.abs(Math.sin(angle));
      const limit=running?3.24/8:2.25/4.8;
      footing=1-(1-limit)*lateral**4;
    }
    if(b.swarm?.crew&&(b.slo||b.swarm.leg>0&&b.swarm.crew.major==='time')){
      const boost=FieldCrew.escapeCombo(b,input);
      // A fired rail shot can power a lateral step even under aim lock.
      if(b.swarm.crew.slideUntil>b.time&&boost>1)footing=1;
      footing*=boost;
    }
    PlanetSurface.walk(b.g,b.p,dt,input.forward*pace,input.side*pace,running&&pace===1,home,footing,false,hit);
    if(b.mode!=='won'){
      FieldKit.advanceSuit(b.kit,dt,running&&b.g.speed>.2);
      if(!b.kit.health)b.mode='lost';
    }
    if(!PlanetSurface.arena&&b.p.x>intake.x0-.35&&b.p.x<intake.x1+.35&&Math.abs(b.p.y-intake.y)<.44){
      if(Math.abs(previous.y-intake.y)>=.44)b.p.y=previous.y;
      else b.p.x=previous.x;
    }
    const {left,right,front,back}=limits(b);
    b.p.x=clamp(b.p.x,left,right);b.p.y=clamp(b.p.y,front,back);
    if(b.mode!=='combat'&&b.swarm?.crew&&typeof CrewSuit!=='undefined')CrewSuit.advance(b,previous,dt,input);
    if(b.slo&&!SloPatrol.clearSite(b,b.p.x,b.p.y)){
      if(SloPatrol.clearSite(b,previous.x,b.p.y))b.p.x=previous.x;
      else if(SloPatrol.clearSite(b,b.p.x,previous.y))b.p.y=previous.y;
      else Object.assign(b.p,previous);
    }
    if(hit&&dt){
      if(previous.x===b.p.x)b.g.vx=hit.vx=0;
      if(previous.y===b.p.y)b.g.vy=hit.vy=0;
      hit.travel+=dt*(hit.vx*hit.dx+hit.vy*hit.dy);
    }
    return previous;
  }

  let pipeMesh,pipeFaces,bankTrace,landedTrace;
  function intakeFaces(){
    if(!pipeFaces){
      const q=SloCrawler.shapes(),metal=[93,119,119],frost=[159,218,211],ring=[58,80,82];
      const location=(x,y=intake.y)=>[x,y,ground(x,y)+.48];
      for(let i=0;i<7;i++){
        const x=intake.x0+i,a=location(x),b=location(x+1);
        q.cylinder(a,b,.22,i%3?metal:frost,16);q.cylinder(a,a.map((n,j)=>n+(b[j]-n)*.091),.264,ring,16);
        if(i%2===0){q.box(x,intake.y,ground(x,intake.y)-.09,.30,.67,.43,ring);
          q.box(x,intake.y,a[2]+.19,.11,.19,.06,frost)}
      }
      for(const x of [19,26]){
        const a=location(x);q.box(x,intake.y,a[2]-.2,.48,.61,.59,metal);
        q.box(x,intake.y,a[2]+.39,.36,.46,.07,ring);q.box(x,intake.y,a[2]+.46,.16,.22,.04,frost);
      }
      // Secondary coolant line, collar bolts and pressure gauges on the two pump heads.
      const rubber=[26,44,51],brass=[195,133,64],pale=[186,206,194];
      const trimStart=q.faces.length;
      for(let i=0;i<7;i++){
        const x=19+i,a=location(x),b=location(x+1);
        const along=(f,dy,dz)=>[x+f,intake.y+dy,a[2]+(b[2]-a[2])*f+dz];
        q.cylinder(along(0,-.155,.13),along(1,-.155,.13),.048,rubber,8);
        for(const u of [.16,.80]){
          q.cylinder(along(u,0,0),along(u+.067,0,0),.232,brass,14);
          q.cylinder(along(u+.01,-.155,.13),along(u+.065,-.155,.13),.065,pale,7);
        }
        for(let j=0;j<8;j++){
          const y=.24*Math.cos(tau*j/8),z=.24*Math.sin(tau*j/8);
          q.cylinder(along(-.026,y,z),along(.115,y,z),.026,pale,6);
        }
      }
      for(const x of [19,26]){
        const h=location(x)[2],y=intake.y;
        const front=(d,z)=>[x,y-d,h+z];
        q.box(x,y,h-.51,.62,.75,.16,rubber);
        for(const d of [-1,1])q.box(x+d*.205,y,h-.36,.076,.68,.68,ring);
        q.cylinder(front(.30,.13),front(.38,.13),.182,rubber,12);
        q.cylinder(front(.38,.13),front(.395,.13),.135,pale,12);
        q.cylinder(front(.4,.13),[x+.073,y-.403,h+.19],.018,[163,43,30],5);
        q.cylinder([x,y,h+.46],[x,y,h+.56],.13,brass,10);
        q.cylinder([x,y,h+.56],[x,y,h+.60],.09,[98,247,238],10);
      }
      for(const f of q.faces.slice(trimStart))f.mat=f.color[1]===247?6:6.85;
      pipeFaces=q.faces;
    }
    return pipeFaces;
  }
  function coverEnd(from,to,cabin){
    const arena=PlanetSurface.arena;
    if(arena){
      const key=cabin?.outside?'landedTrace':'trace';
      arena[key]??=PlanetSurface.createCoverTrace(cabin?.outside?BankCabin.exteriorFaces():[]);
      return arena[key](from,to);
    }
    if(cabin?.outside){
      landedTrace??=PlanetSurface.createCoverTrace([...intakeFaces(),...BankCabin.exteriorFaces()]);
      return landedTrace(from,to);
    }
    bankTrace??=PlanetSurface.createCoverTrace(intakeFaces());
    return bankTrace(from,to);
  }
  const relief=new Map();
  function drawTerrain(b,submit){
    if(b.slo)return SloPatrol.terrain(b,submit);
    const leg=b.swarm?.leg;
    if(leg===undefined||!Voyage.zones[leg].length||b.mode==='ready')return;
    if(!relief.has(leg)){
      const q=SloCrawler.shapes();
      for(const z of Voyage.zones[leg]){
        // Follow the ground under each radial slice.
        const point=(i,r,h)=>{
          const a=tau*i/32,x=z.x+Math.cos(a)*r,y=z.y+Math.sin(a)*r;
          return [x,y,(PlanetSurface.arena?.meshHeight(x,y)??ground(x,y))+h];
        };
        for(let i=0;i<32;i++){
          const reach=j=>z.r*(.96+.04*Math.sin(j*2.7));
          if(z.ice){
            for(let j=0;j<5;j++){
              const tile=(a,k)=>point(a,reach(a%32)*k/5,.061+.006*Math.sin(a*5+k));
              const tint=Math.floor(5*Math.cos(i*3+j*4)+j*9);
              q.face([tile(i,j),tile(i,j+1),tile(i+1,j+1),tile(i+1,j)],[69+tint,134+tint,176+tint],7.44);
            }
            // Irregular frozen fracture lines with a pale lip over the deep ice.
            const rim=reach(i),next=reach((i+1)%32);
            q.face([point(i,rim-.085,.078),point(i,rim,.076),point(i+1,next,.076),
              point(i+1,next-.085,.078)],[191,234,247],7.44);
            if(i%3===0){
              let a=i,r=rim*.95;
              for(let k=0;k<4;k++){
                const angle=a+.92*Math.sin(i*3.91+k*2.6),rr=r-rim*(.1+.13*Math.abs(Math.sin(i+k)));
                q.face([point(a,r,.087),point(a+.14,r,.087),point(angle+.06,rr,.087),point(angle,rr,.087)],[51,116,158],7);
                q.face([point(a+.14,r,.087),point(a+.20,r,.087),point(angle+.11,rr,.087),point(angle+.06,rr,.087)],[231,250,255],7.44);
                a=angle;r=rr;
              }
            }
            if(i%4===0){
              const a=point(i,rim,0),top=point(i+.36,rim+.11,.15+.24*Math.cos(i)**2);
              q.cylinder(a,top,.14,[194,230,245],5,.022);
            }
          }else{
            const lip=j=>point(j,.61+.12*Math.sin(j*5),.17+.11*Math.cos(j*1.6));
            const bank=j=>point(j,1.03+.19*Math.sin(j*3.07),.064);
            const rim=j=>point(j,.32+.045*Math.sin(j*1.5),.095);
            q.face([lip(i),bank(i),bank(i+1),lip(i+1)],[114,71,41],2.2);
            q.face([rim(i),lip(i),lip(i+1),rim(i+1)],[65,38,35],2.2);
            q.face([point(i,.15,.075),rim(i),rim(i+1),point(i+1,.15,.075)],[211,81,25],7);
            if(i%2===0){
              const p=point(i,.74+.15*Math.sin(i*2),.07);
              q.cylinder(p,point(i+.12,.8,.18+.10*Math.cos(i*1.5)),.117,[79,49,42],5,.074);
            }
            if(i%5===0){
              const r=1.2+.33*Math.cos(i*2.16);
              q.face([point(i,.97,.09),point(i+.45,.95,.09),point(i+.82,r,.078)],[255,143,49],6);
            }
          }
        }
        if(!z.ice)q.cylinder(point(0,0,0),point(0,0,.08),.20,[255,198,87],16,.19);
      }
      relief.set(leg,{faces:q.faces});
    }
    const asset=relief.get(leg);
    if(submit){for(const f of asset.faces)submit(f)}
    else{asset.mesh??=SceneGraphics.build(asset.faces);SceneGraphics.draw(asset.mesh)}
  }
  function drawIntake(submit){
    if(PlanetSurface.arena)return;
    if(submit){for(const f of intakeFaces())submit(f);return}
    pipeMesh??=SceneGraphics.build(intakeFaces());SceneGraphics.draw(pipeMesh);
  }
  // Paint only the struck portion of the visor shield. Its rim must remain
  // visible after the isolated pilot pass without covering the suit itself.
  function shieldImpact(ctx,b,project){
    const hit=b.impact;
    if(!hit?.absorbed)return;
    const age=b.time-hit.time,u=age/(hit.broken?.46:.32);
    if(u<0||u>=1)return;
    const {x,y}=b.p,z=ground(x,y)+(b.g.jump||0)+(b.g.deckLift||0)+.95;
    const center=project([x,y,z]),source=project([x-hit.dx,y-hit.dy,z]),right=project([x+1,y,z]);
    if(!center||!source||!right)return;
    const r=clamp(Math.hypot(right[0]-center[0],right[1]-center[1]),18,ctx.canvas.height*.13);
    const yaw=hit.kind==='exposure'?Math.PI/2:Math.atan2(source[1]-center[1],source[0]-center[0]);
    const fade=(1-u)**1.4,press=.34*Math.sin(Math.PI*Math.min(1,u*2.7));
    const color=hit.broken?'255,150,66':'80,223,255';
    ctx.save();ctx.translate(...center);ctx.rotate(yaw);ctx.scale(r,r);
    const node=(a,d)=>{
      const length=d-press*Math.exp(-a*a*7);
      return [length*Math.cos(a),length*Math.sin(a)];
    };
    ctx.lineJoin='round';
    for(let i=-5;i<=5;i++){
      const a=i*.24,weight=fade*(1-Math.abs(i)*.135);
      if(Math.abs(a)>u*6+.35)continue;
      const gap=hit.broken?u*u*(1.2+.35*Math.sin(i*7)):0;
      const point=(da,d)=>node(a+da,1.06+gap+d+.23*u);
      ctx.beginPath();
      for(const p of [point(-.112,0),point(-.1,.19),point(0,.26),point(.1,.19),point(.112,0),point(0,-.1)])ctx.lineTo(...p);
      ctx.closePath();ctx.fillStyle='rgba('+color+','+.47*weight+')';ctx.fill();
      ctx.strokeStyle='rgba('+color+','+.91*weight+')';ctx.lineWidth=.038;ctx.stroke();
    }
    ctx.globalCompositeOperation='lighter';
    const core=node(0,1.17+.21*u),glow=ctx.createRadialGradient(...core,0,...core,.87);
    glow.addColorStop(0,'rgba(255,255,255,'+fade+')');glow.addColorStop(.4,'rgba('+color+','+fade*.64+')');
    glow.addColorStop(1,'rgba('+color+',0)');ctx.fillStyle=glow;ctx.fillRect(core[0]-1,-1,2,2);
    for(let i=0;i<16;i++){
      const a=(i-7.5)*.22,d=(.78+.46*Math.sin(i*17))*Math.sqrt(u)*1.9;
      ctx.beginPath();ctx.moveTo(core[0]+d*.69*Math.cos(a),d*.69*Math.sin(a));
      ctx.lineTo(core[0]+d*Math.cos(a),d*Math.sin(a));ctx.lineWidth=i%3?.028:.06;
      ctx.strokeStyle='rgba('+color+','+fade+')';ctx.stroke();
    }
    ctx.restore();
  }
  function overlay(ctx,b,project,h,eye,paintPilot){
    const t=b.time,z=ground,pt=(x,y,dz)=>project([x,y,z(x,y)+dz]),scale=clamp(h/620,.63,1.6);
    if(b.cabin&&b.mode==='ready'){
      const current=BankCabin.station(b);
      ctx.save();ctx.textAlign='center';ctx.font='600 '+Math.round(13*scale)+'px system-ui';
      for(const [id,name,xyz] of [['locker','장비함',[28.65,1.5,5.55]],['door','후방 출입문',[26,4.6,6.28]]]){
        if(current!==id)continue;
        const q=project(xyz);if(!q)continue;
        const title=current===id?(globalThis.PilotInput?.binding?.('wave','E')??'E')+'  '+name:name,width=ctx.measureText(title).width+16;
        ctx.fillStyle='#102124df';ctx.fillRect(q[0]-width/2,q[1]-16*scale,width,20*scale);
        ctx.fillStyle=current===id?'#ffce88':'#c3e2d9';ctx.fillText(title,q[0],q[1]-scale);
      }
      ctx.restore();return;
    }
    ctx.save();
    if(b.slo)SloPatrol.overlay(ctx,b,pt,scale);
    function visible(point){
      const block=coverEnd(eye,point,b.cabin);
      return block===point||Math.hypot(...block.map((v,i)=>v-point[i]))<.012;
    }
    function tracer(a,c,strokes){
      const delta=c.map((v,i)=>v-a[i]),count=Math.max(1,Math.ceil(Math.hypot(...delta)/.16));
      const at=u=>a.map((v,i)=>v+u*delta[i]);
      let start=-1;
      for(let i=0;i<=count;i++){
        const clear=i<count&&visible(at((i+.5)/count));
        if(clear&&start<0)start=i;
        if(!clear&&start>=0){
          const segment=[project(at(start/count)),project(at(i/count))];
          for(const [width,color] of strokes)path(segment,color,width*scale);
          start=-1;
        }
      }
    }
    function path(points,color,width,closed=false){
      if(points.some(p=>!p))return;
      ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
      if(closed)ctx.closePath();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
    }
    function bloom(x,y,rx,ry,rgb,alpha){
      if(rx<.01||ry<.01)return;
      ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);
      const g=ctx.createRadialGradient(0,0,.02,0,0,1);
      g.addColorStop(0,'rgba('+rgb+','+alpha+')');g.addColorStop(.44,'rgba('+rgb+','+(alpha*.72)+')');g.addColorStop(1,'rgba('+rgb+',0)');
      ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
    }
    function label(x,y,dz,text,color){
      if(b.hideGuide)return;
      const p=pt(x,y,dz);if(!p)return;
      ctx.font='600 '+Math.max(11,12*scale)+'px system-ui';ctx.textAlign='center';
      const width=ctx.measureText(text).width+13;
      const hero=b.swarm?.personal&&pt(b.p.x,b.p.y,.98);
      if(hero&&Math.abs(p[0]-hero[0])<width/2+62*scale&&Math.abs(p[1]-hero[1])<66*scale){
        const dx=p[0]<hero[0]?-1:1,end=hero[0]+dx*71*scale;
        const y=Math.max(p[1],hero[1]+24*scale);
        path([p,[end,y-5*scale]],'#ffe7b36b',1.1*scale);
        p[0]=end+dx*width/2;p[1]=y;
      }
      ctx.fillStyle='#132120d9';ctx.fillRect(p[0]-width/2,p[1]-15*scale,width,19*scale);
      ctx.fillStyle=color;ctx.fillText(text,p[0],p[1]);
    }
    if(b.front)FieldWeather.draw(ctx,b,pt,path,label,scale);
    if(b.swarm?.leg!==undefined){
      for(const z of Voyage.zones[b.swarm.leg]){
        const center=pt(z.x,z.y,.09);
        if(!center)continue;
        const polar=(a,r,h)=>pt(z.x+r*Math.cos(a),z.y+r*Math.sin(a),h);
        if(z.ice){
          for(let i=0;i<19;i++){
            const a=i*2.4,phase=t*.72+i*2.5,r=z.r*(.23+i*.038);
            const f=polar(a+.05*Math.sin(phase),r,.13+.11*Math.sin(phase));
            if(f)bloom(f[0],f[1],(5+3*Math.sin(phase))*scale,3*scale,'182,238,255',.8);
            if(i%2)path([polar(a,.94*z.r,.065),polar(a+.075,.72*z.r,.065),polar(a-.15,.64*z.r,.065)],'rgba(196,235,255,.65)',scale);
          }
        }else{
          const {warning,power}=Voyage.eruption(z,b.swarm.clock);
          const r=z.r*(power?Math.min(1,power*2):1-.78*warning);
          if(warning>0)path(Array.from({length:48},(_,i)=>polar(tau*i/48,r,.075)),
            'rgba(255,193,104,'+(.16+.62*warning)+')',1.7*scale,true);
          bloom(center[0],center[1],scale*(17+31*warning),scale*(8+18*warning),'255,143,47',.7);
          for(let i=0;i<26;i++){
            const u=(t*1.43+i*.618)%1;
            const f=polar(i*2.4,.18+u*(.32+power*1.1),.16+u*(.68+3.2*power));
            if(f)bloom(f[0],f[1],(6+u*19)*scale,(8+power*18)*scale,'255,221,179',(.13+.51*power)*(1-u));
          }
        }
      }
    }
    const chief=b.swarm?.chief;
    const breaking=(b.swarm?.rupture&&t-b.swarm.rupture.start<1.48)||
      (chief&&(chief.slam||chief.dash||chief.rush&&chief.attack||dist(b.p,chief)<5));
    const focusCase=b.swarm&&BankEvents.near(b);
    for(const c of b.swarm?.cases||[]){
      if(!c.found||c.opened!==null||dist(b.p,c)>4||!visible([c.x,c.y,z(c.x,c.y)+.5]))continue;
      const foot=pt(c.x,c.y,.06),hue=BankEvents.isMelee(c.item)?'100,243,238':'255,198,88';
      if(!foot)continue;
      const radius=.84;
      path(Array.from({length:32},(_,i)=>pt(c.x+radius*Math.cos(i*tau/32),c.y+radius*Math.sin(i*tau/32),.06)),
        'rgba('+hue+','+(.57+.26*Math.sin(t*5))+')',1.8*scale,true);
      bloom(foot[0],foot[1],46*scale,18*scale,hue,.24);
      const marker=pt(c.x,c.y,1.26+.10*Math.sin(t*4));
      if(marker){
        bloom(marker[0],marker[1],9*scale,29*scale,hue,.52);
        if(!breaking&&(c===focusCase||dist(b.p,c)<3.3))
          label(c.x,c.y,1.62,(c===focusCase?(globalThis.PilotInput?.binding?.('wave','E')??'E')+'  ':'')+(b.swarm.personal?'전용 무기 개조':BankEvents.names[c.item])+' · 전지','rgb('+hue+')');
      }
    }
    let nearest=null,near=3.6;
    for(const d of b.drops){
      const r=dist(b.p,d);
      if(r<near&&visible([d.x,d.y,z(d.x,d.y)+.38])){nearest=d;near=r}
    }
    if(nearest&&!breaking&&!b.enemies.some(e=>!e.small&&(e.attack||e.dash)))label(nearest.x,nearest.y,.66+(nearest.lift||0),materials[nearest.type]+' ×'+nearest.amount,'#c4ffcf');
    if(b.stage<3&&(b.stage>0||b.mode==='ready')){
      // The dashed footprint is the suit's thermal overlay for the cooled pipe.
      const pts=[];
      for(let i=0;i<=18;i++){
        const a=-Math.PI/2+i*Math.PI/18;
        pts.push(pt(intake.x1+intake.radius*Math.cos(a),intake.y+intake.radius*Math.sin(a),.08));
      }
      for(let i=0;i<=18;i++){
        const a=Math.PI/2+i*Math.PI/18;
        pts.push(pt(intake.x0+intake.radius*Math.cos(a),intake.y+intake.radius*Math.sin(a),.08));
      }
      ctx.setLineDash([5*scale,6*scale]);path(pts,'#b0f4ef99',scale,true);ctx.setLineDash([]);
      label(19,16.5,1.15,'냉각 취수관','#b7fff4');
    }
    if(b.stage===0||b.stage===2)label(23.2,12.0,.12,'둑 위','#ffe0aa');
    for(const q of b.pools)lobes(q,(x,y,rx,ry,j)=>{
      // The visor resolves the otherwise invisible gas as overlapping ground-hugging currents.
      const a=pt(x,y,.12),wide=pt(x+rx,y,.12),deep=pt(x,y+ry,.12);
      if(!a||!wide||!deep)return;
      const w=Math.hypot(a[0]-wide[0],a[1]-wide[1]),d=Math.hypot(a[0]-deep[0],a[1]-deep[1]);
      const fade=clamp(rx,0,1);
      GasForms.cloud(ctx,j%4,...a,w,d*.91,.80*fade);
      const vent=clamp((spillTime-q.life-j*.17)/.74,0,1);
      if(vent<1){
        for(let i=-2;i<=2;i++){
          const wind=u=>pt(x-q.side*rx*u,y+ry*(i*.32+.12*Math.sin(i+u*4)),.09+.19*(1-u));
          path([wind(.14),wind(.66),wind(1)],'rgba(255,213,133,'+.75*(1-vent)+')',scale*2);
        }
      }
      // Only the low, exposed parts of the plume can hit the suit.
      const locked=ground(b.p.x,b.p.y)<=.42&&BankSignals.late(b,Math.max(1-b.exposure,b.hurt),
        (px,py)=>(Math.hypot((px-x)/rx,(py-y)/ry)-1)*Math.min(rx,ry));
      const edge=[];
      for(let i=0;i<=36;i++){
        const angle=i*Math.PI/18,px=x+rx*Math.cos(angle),py=y+ry*Math.sin(angle);
        if(ground(px,py)<=.42)edge.push(pt(px,py,.1));
        else edge.push(null);
        if(i&&edge[i-1]&&edge[i]){
          const pair=[edge[i-1],edge[i]];
          path(pair,'#15111e',4*scale);path(pair,locked?BankSignals.red:BankSignals.yellow,2*scale);
        }
      }
      const drift=(t*.41+j*.37)%1;
      const eddy=pt(x+q.side*rx*(.55-drift),y+ry*(.14+.32*drift),.12);
      if(eddy)GasForms.cloud(ctx,(j+1)%4,...eddy,w*.76,d*.60,.44*fade*Math.sin(Math.PI*drift));
    });
    function atRoute(line,u,side,h){
      const a=frontPoint(line,u),next=frontPoint(line,u+.001),angle=Math.atan2(next.y-a.y,next.x-a.x);
      return pt(a.x-Math.sin(angle)*side,a.y+Math.cos(angle)*side,h);
    }
    if(b.swarm){
      BankFx.draw(ctx,b,pt,scale,path,bloom);
      BankFx.swing(ctx,b,pt,scale,path,bloom,project);
    }
    for(const f of b.surges){
      if(f.crown){
        for(let j=-6;j<=6;j++){
          const v=j/6,u=(t*2.9+j*.618)%1;
          const point=atRoute(f,Math.max(0,f.u-.16*u/f.length),v*BankSignals.surge.radius,
            .26+.74*(1-v*v)+.38*Math.sin(Math.PI*u));
          if(!point)continue;
          const base=atRoute(f,f.u,v*BankSignals.surge.radius,.12);
          path([base,point],'rgba(54,218,248,.68)',scale*7);
          bloom(...point,10*scale,13*scale,'180,255,244',.76);
        }
      }
      for(let band=0;band<5;band++){
        const ridge=[];
        for(let i=-9;i<=9;i++){
          const v=i/9;
          ridge.push(atRoute(f,Math.max(0,f.u-(band*.15+v*v*.47)/f.length),v*BankSignals.surge.radius,
            (.12+.40*(1-v*v))*(1-band*.18)+.04*Math.sin(i+t*12)));
        }
        path(ridge,band===0?'#e0ffef':band===1?'#80d1bc':'#408e89bb',(band<2?3:4)*scale);
      }
    }
    // Shock propagation is sampled against terrain, independent of frame rate.
    function shock(source,split){
      if(!source)return;
      const age=t-source.start-(split?.22:.47);
      if(age<-.47||age>2.25)return;
      const {x,y}=source,front=age*(split?8:10),fade=clamp(1-age/2.25,0,1);
      const wet=(x,y)=>!PlanetSurface.arena&&Math.abs(y-PlanetSurface.creek(x))<1.75&&ground(x,y)<-1.69;
      const center=pt(x,y,split?2.22:.32);
      if(center){
        const flash=age<0?clamp(1+age/.46,0,1):Math.max(0,1-age/.34);
        if(flash>0){
          bloom(...center,(split?150:224)*scale,106*scale,split?'255,79,18':'255,187,63',flash*.73);
          bloom(...center,201*scale,6*scale,'255,248,186',flash*.94);
        }
      }
      if(!split)for(let i=0;i<13;i++){
        const a=i*2.4,points=[];
        for(let k=0;k<10;k++){
          const r=.65+k*(.51+.16*Math.sin(i*7));
          if(r>front+4.1)break;
          const angle=a+.09*Math.sin(k*35+i),px=x+Math.cos(angle)*r,py=y+Math.sin(angle)*r;
          if(wet(px,py))break;
          points.push(pt(px,py,.05));
        }
        const glow=clamp(1-age/.87,0,1);
        path(points,'rgba(44,17,31,'+.68*fade+')',4*scale*fade);
        if(glow)path(points,'rgba(255,198,85,'+glow+')',scale*1.6*glow);
      }
      if(age<0)return;
      const radius=front+1;
      for(let i=0;i<68;i++){
        const a=tau*i/68,r=radius*(1+.042*Math.sin(i*7));
        const px=x+r*Math.cos(a),py=y+r*Math.sin(a);
        if(wet(px,py))continue;
        const q=pt(px,py,.18+.28*Math.sin(i)**2);
        if(!q)continue;
        const size=scale*(.74+.34*Math.sin(i*17))*(27+age*23);
        bloom(...q,size,.63*size,split?'255,118,61':'241,178,116',.46*fade**2);
      }
      if(age<.82){
        const arc=Array.from({length:64},(_,i)=>pt(x+radius*Math.cos(tau*i/64),y+radius*Math.sin(tau*i/64),.17));
        path(arc,'rgba(255,222,157,'+.69*(1-age/.82)+')',scale*2.8,true);
      }
      if(!PlanetSurface.arena)for(let i=-40;i<=40;i++){
        const px=x+i*.39,py=PlanetSurface.creek(px)+1.08*Math.sin(i*.42);
        const d=Math.hypot(px-x,py-y),u=(front+1-d)/6;
        if(u<=0||u>=1||!wet(px,py))continue;
        const h=4*u*(1-u)*(.84+.58*Math.cos(i*21))*(split?.75:1.23);
        const point=(dx,dz)=>project([px+dx,py,-1.65+dz]);
        const top=point(.16*Math.sin(i),h);
        path([point(0,0),point(.08*Math.sin(i),h*.71),top],'rgba(171,240,248,'+.8*(1-u)+')',scale*(6-4*u));
        if(top)bloom(...top,10*scale,11*scale,'228,255,255',.73*(1-u));
        path([point(-.64*u,.05),point(0,.15),point(.64*u,.05)],'rgba(215,255,255,'+(1-u)+')',scale*2);
      }
    }
    shock(b.swarm?.arrival,false);
    shock(b.swarm?.rupture,true);
    const slamHit=b.swarm?.slamHit;
    if(slamHit&&t-slamHit.time<.76){
      const age=t-slamHit.time,u=age/.76,fade=1-u;
      const point=(a,d,h)=>pt(slamHit.x+Math.cos(a)*d,slamHit.y+Math.sin(a)*d,h);
      const radius=BankSignals.slam.radius*(1-(1-u)**7);
      const disk=Array.from({length:64},(_,j)=>point(j*tau/64,radius,.12));
      path(disk,'rgba(255,83,10,'+fade+')',12*scale*fade,true);
      path(disk,'rgba(255,245,170,'+fade+')',4*scale*fade,true);
      for(let i=0;i<45;i++){
        const a=i*2.4,r=radius*(.81+.17*Math.sin(i*7));
        const h=u*(1-u)*(2+i%7);
        const end=point(a,r,h);
        if(!end)continue;
        const f=point(a,r*.91,.2);
        if(f)bloom(...f,scale*(15+27*u),scale*(15+30*u),'254,159,82',.58*fade);
        path([point(a,.9*r,.81*h),end],'rgba(255,241,155,'+fade+')',2*scale);
        if(i%3===0)path([point(a,.32*r,.1),point(a+.12,.55*r,.09),point(a,.95*r,.09)],
          'rgba(94,27,13,'+fade+')',3*scale);
      }
    }
    const fall=b.swarm?.crownFall;
    if(fall&&t-fall.start<1.18){
      const u=(t-fall.start)/1.18,origin=pt(fall.x,fall.y,1.8);
      if(origin)bloom(...origin,145*scale,81*scale,'255,183,79',Math.max(0,1-2.6*u));
      const r=.52+3.65*(1-(1-u)**3);
      path(Array.from({length:48},(_,i)=>pt(fall.x+r*Math.cos(i*tau/48),fall.y+r*Math.sin(i*tau/48),.13)),
        'rgba(255,213,127,'+(.85*(1-u)**2)+')',3*scale,true);
    }
    const entities=b.enemies.slice().sort((a,c)=>c.y-a.y);
    for(const e of entities){
      const gas=e.type==='co2',height=GasForms.height(e,t);
      const p=pt(e.x,e.y,height),side=pt(e.x+.88,e.y,height);if(!p||!side)continue;
      const r=clamp(Math.abs(side[0]-p[0]),5,h*.12),[x,y]=p,flash=e.hit/.23;
      // Small silhouettes at the margin precede off-screen arrivals on narrow displays.
      const width=ctx.canvas.width;
      if(e.small&&(x<19||x>width-19||y<12||y>h-12))continue;
      if(x<19||x>width-19||y<12||y>h-12){
        const edgeX=clamp(x,18,width-18),edgeY=clamp(y,22,h-26);
        ctx.save();ctx.translate(edgeX,edgeY);ctx.scale(scale,scale);
        ctx.fillStyle=gas?'#58414a':'#99ced0';ctx.strokeStyle=gas?'#e4b390':'#e6fcf7';
        ctx.beginPath();
        if(e.type==='quartz'){ctx.moveTo(-9,4);ctx.lineTo(-7,-3);ctx.lineTo(0,-10);ctx.lineTo(8,-4);ctx.lineTo(10,4);ctx.lineTo(0,7)}
        else if(e.type==='brine'){ctx.moveTo(-11,4);ctx.quadraticCurveTo(-5,6,0,-3);ctx.quadraticCurveTo(9,-11,9,0);ctx.quadraticCurveTo(5,-3,5,3);ctx.lineTo(10,5)}
        else if(gas){ctx.moveTo(-11,2);ctx.lineTo(-8,-3);ctx.lineTo(0,-5);ctx.lineTo(8,-3);ctx.lineTo(11,2);ctx.lineTo(6,0);ctx.lineTo(9,5);ctx.lineTo(0,2);ctx.lineTo(-9,5);ctx.lineTo(-6,0)}
        else{ctx.moveTo(0,-9);ctx.bezierCurveTo(5,-4,9,0,6,3);ctx.lineTo(2,3);ctx.lineTo(0,9);ctx.lineTo(-2,3);ctx.lineTo(-6,3);ctx.bezierCurveTo(-8,0,-5,-4,0,-9)}
        ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();continue;
      }
      if(e.chief){
        const final=e.chief.final,open=e.recover>0,hot=final&&e.hp<=e.chief.hp*.5;
        const pulse=1+.14*Math.sin(t*(hot?13:6)),tone=open?'255,245,165':hot?'255,62,29':'255,162,67';
        const core=pt(e.x,e.y,e.scale*(final?1.47:1.28));
        if(final&&e.dash>0){
          const travel=Math.hypot(e.x-e.line.x,e.y-e.line.y);
          for(let j=0;j<9;j++){
            const offset=(j-4)*.32,length=Math.min(travel,2.8+.96*Math.sin(j*7));
            const point=u=>pt(e.x-e.line.dx*length*u-e.line.dy*offset,
              e.y-e.line.dy*length*u+e.line.dx*offset,.24+.23*(j%4)+.28*u);
            path([point(.1),point(.62),point(1)],'#ff5f1877',scale*7);
            path([point(.1),point(.76)],'#ffdd8e',scale*1.7);
          }
        }
        if(core&&!e.slam)bloom(...core,r*(open?.99:.67)*pulse,r*.63,tone,open?.64:.32);
        if(final){
          if(e.age<.52)continue;
          if(hot&&core){
            for(let j=0;j<5;j++){
              const a=j*tau/5+t*1.72;
              const points=Array.from({length:8},(_,k)=>{
                const r=.64+.26*k,v=a+.105*Math.sin(k*41+j+Math.floor(t*19));
                return pt(e.x+Math.cos(v)*r,e.y+Math.sin(v)*r,2.5+.39*Math.sin(v*2+k*.42));
              });
              path(points,'rgba(255,51,12,.38)',4*scale);
              path(points,'rgba(255,198,87,.88)',scale);
            }
          }
          for(let j=0;j<12;j++){
            const a=j*2.4+t*.84,u=(j*.618+t*(hot?.67:.39))%1,d=2.44*(1-.45*u);
            const spark=pt(e.x+d*Math.cos(a),e.y+d*Math.sin(a),.12+3.32*u);
            if(spark)bloom(...spark,2.8*scale,4.6*scale,tone,.86*Math.sin(u*Math.PI));
          }
        }
      }
      if(e.small&&(e.attack||e.recover)){
        const pose=GasForms.assault(e);
        if(pose){
          const {fluid,coil,strike,back}=pose,c=Math.cos(e.yaw),s=Math.sin(e.yaw);
          const local=(f,l,z)=>pt(e.x+c*f-s*l,e.y+s*f+c*l,z);
          const tint=e.attack?(BankSignals.contactLate(b,e)?'255,41,61':'255,229,28'):fluid?'60,251,255':'244,151,255';
          // Keep the windup on the body, leaving one marker near the pilot.
          for(const sign of [-1,1]){
            const tip=local(-.44+pose.x,sign*.35,.67+pose.z+coil*.43);
            if(tip)bloom(...tip,10*scale,9*scale,tint,.5*coil+.7*strike);
            if(strike>.04){
              const trail=Array.from({length:9},(_,i)=>{
                const u=i/8;
                return local(-1.2+u*1.95,sign*(.28+.32*(1-u)),fluid?.19+1.2*Math.sin(u*2.4):1.67*(1-u*u)+.12);
              });
              path(trail,'rgba('+tint+','+strike*.46+')',8*scale);
              path(trail,'rgba(245,255,255,'+strike+')',2*scale);
            }
          }
          if(e.recover)for(let i=0;i<12;i++){
            const a=i*2.4,r=.31+back*(.85+.26*Math.sin(i));
            const start=local(.56+Math.cos(a)*r,Math.sin(a)*r,.13+back*(1-back)*(fluid?3.8:1.6));
            if(start)bloom(...start,3*scale,scale*(fluid?5:3),tint,1-back);
          }
        }
      }
      if(!e.small&&!e.chief?.final&&e.type==='brine'){
        const c=Math.cos(e.yaw),s=Math.sin(e.yaw);
        for(let j=0;j<3;j++){
          const u=(t*.92+j/3+e.seed)%1,foam=[];
          for(let i=-6;i<=6;i++){
            const v=i/6,along=-.55-1.45*u-.40*(1-v*v),across=v*(.72+.48*u);
            foam.push(pt(e.x+along*c-across*s,e.y+along*s+across*c,.055));
          }
          path(foam,'rgba(145,219,206,'+(.65*(1-u))+')',scale*1.5);
        }
      }
      if(gas){
        GasForms.carbon(ctx,e,t,pt,r);
        if(e.gather>0)for(let i=0;i<11;i++){
          const a=i*2.4+t*2,u=(t*1.9+i*.62)%1,d=2.25-1.94*u;
          const q=pt(e.x+Math.cos(a)*d,e.y+Math.sin(a)*d,.08+u*u*1.47*e.gather);
          if(q)GasForms.cloud(ctx,i%4,...q,.50*r,.21*r,e.gather*Math.sin(u*Math.PI),a);
        }
      }
      if(!gas&&e.wet>.12&&!e.drop){
        for(let i=0;i<5;i++){
          const phase=(t*1.3+i*.2)%1,angle=e.seed+i*2.4;
          const at=pt(e.x+.45*Math.cos(angle),e.y+.45*Math.sin(angle),height+.12-.56*phase);
          if(at)bloom(...at,2.8*scale,4.3*scale,'205,255,253',e.wet*Math.sin(Math.PI*phase));
        }
      }
      if(!gas&&e.drop>0){
        const age=1-e.drop/1.05;
        for(let i=0;i<5;i++){
          const at=pt(e.x+.40*Math.cos(i*2.4),e.y+.40*Math.sin(i*2.4),height-.65*((age*2+i*.25)%1));
          if(at)bloom(...at,3*scale,6*scale,'220,255,251',.94);
        }
      }
      if(e.type==='steam'&&(e.attack||e.dash)&&e.mark){
        if(e.dash){
          const across=[-.35*Math.sin(e.yaw),.35*Math.cos(e.yaw)];
          const wake=pt(e.x-.105*e.dx,e.y-.105*e.dy,height+.42);
          path([wake,p],'#dffbffc9',4*scale);
          const length=Math.min(.44-e.dash,.24);
          for(let j=0;j<14;j++){
            const f=(j*.618+t*4)%1,s=Math.sin(j*8),l=length*f;
            const q=pt(e.x-e.dx*l+across[0]*s*f*2,e.y-e.dy*l+across[1]*s*f*2,height+f*(.55+.52*Math.cos(j*5)));
            if(!q)continue;
            bloom(...q,r*(.12+.3*f),r*(.16+.33*f),'193,246,255',.78*(1-f));
            if(j%3===0)path([q,p],'rgba(226,255,255,'+.84*(1-f)+')',scale*2.4);
          }
        }
      }
      if(!e.small&&e.type==='quartz'&&flash>0&&!e.recover&&(!e.chief||e.attack||e.dash))label(e.x,e.y,height+1.15,'결정판에 튕김','#efd7aa');
      if(flash>0)bloom(x,y,r*.96,r*.76,'255,238,178',flash);
      if(b.focus===e&&!e.small){
        label(e.x,e.y,height+(gas?1.16:1.05),({co2:'CO₂  ·  밀도 영상',steam:'H₂O  ·  응결핵',brine:'염수  ·  액체막',quartz:'석영  ·  노출된 핵'})[e.type],gas?'#ffdda3':'#c1f7f3');
        if(b.reload>0){
          ctx.beginPath();ctx.arc(x,y,r*1.03,-Math.PI/2,-Math.PI/2+tau*(1-b.reload/b.cycle));
          ctx.strokeStyle='#bbd8d4ad';ctx.lineWidth=2*scale;ctx.stroke();
        }
        ctx.strokeStyle='#f8f3c9';ctx.lineWidth=1.4*scale;
        for(let i=0;i<4;i++){ctx.beginPath();ctx.arc(x,y,r*.91,i*Math.PI/2+.12,i*Math.PI/2+.52);ctx.stroke()}
        const max=maxHp[e.type];
        for(let i=0;i<max;i++){ctx.fillStyle=i<e.hp?'#f5dd99':'#222a2b';ctx.fillRect(x+(i-max/2)*6*scale,y-r*.91,4.3*scale,2.5*scale)}
      }
    }
    function drawContact(f,seconds){
      const point=[f.x,f.y,z(f.x,f.y)+f.height];
      const target=project(point);
      if(!target||!visible(point))return;
      const entry=f.entry&&visible(f.entry)?project(f.entry):null;
      const dir=f.yaw+(f.armor?Math.PI:0);
      const forward=pt(f.x+Math.cos(dir),f.y+Math.sin(dir),f.height);
      if(!forward)return;
      const angle=Math.atan2(forward[1]-target[1],forward[0]-target[0]);
      const crystal=f.type==='quartz',rgb=!f.armor&&BankFx.tones[f.style]||(crystal?'255,161,61':'75,236,255');
      const cut=f.style==='moon'&&!f.armor;
      const size=scale*f.strength*(b.practice?.68:f.chief?1.23:1);
      if(seconds<.41){
        const u=seconds/.41,alpha=(1-u)**1.6,metal=crystal||f.chief;
        ctx.save();ctx.translate(...target);ctx.rotate(angle);
        if(u<.52){
          ctx.strokeStyle='rgba('+(f.exposed?'255,105,33':rgb)+','+(1-u/.52)+')';
          ctx.lineWidth=(1-u/.52)*3.8*size;
          ctx.beginPath();ctx.ellipse(0,0,size*(6+36*u),size*(8+92*u),0,0,tau);ctx.stroke();
        }
        for(let i=0;i<(f.chief?19:7);i++){
          const a=i*2.4+f.x,travel=size*(32+57*Math.sin(i*17)**2)*(1-(1-u)**3);
          ctx.save();
          ctx.translate(travel*(.83*Math.cos(a)+(f.armor?-.48:.39)),travel*Math.sin(a)+42*size*u*u);
          ctx.rotate(a+u*(i%2?9:-7));ctx.globalAlpha=alpha;
          const r=size*(metal?3.7:2.7)*(1-.47*u);
          ctx.fillStyle=metal?(f.exposed?'#ff6238':'#422d45'):'#35cbdf';
          ctx.beginPath();ctx.moveTo(-2*r,0);ctx.lineTo(r,-r);ctx.lineTo(1.6*r,r);ctx.closePath();ctx.fill();
          path([[-2*r,0],[r,-r]],metal?'#ffda85':'#e5ffff',size*1.25);ctx.restore();
        }
        ctx.restore();
      }
      const flash=Math.max(0,1-seconds/.145);
      if(flash>0){
        // A grazing hit spans the distance from the pulse to the visible surface.
        const x=entry?(entry[0]+target[0])*.5:target[0],y=entry?(entry[1]+target[1])*.5:target[1];
        const radius=size*(29+14*(1-flash));
        ctx.save();ctx.translate(x,y);ctx.rotate(cut?(f.back?-.74:.74):angle);
        if(cut)ctx.scale(1.3,.33);
        bloom(0,0,radius*1.42,radius,rgb,.82*flash);
        ctx.globalCompositeOperation='lighter';
        bloom(0,0,radius*.78,radius*.74,'255,222,155',flash);
        ctx.scale(size*Math.sqrt(flash),size*Math.sqrt(flash));
        ctx.globalAlpha=Math.sqrt(flash);ctx.fillStyle='#fff8d9';
        ctx.beginPath();
        ctx.moveTo(-39,0);ctx.lineTo(-6,-4);ctx.lineTo(2,-20);ctx.lineTo(6,-5);
        ctx.lineTo(42,0);ctx.lineTo(6,4);ctx.lineTo(-3,23);ctx.lineTo(-7,4);ctx.fill();
        ctx.restore();
      }
      const u=seconds/(cut?.215:.29);
      if(u>=1)return;
      ctx.save();ctx.translate(...target);ctx.rotate(angle);
      ctx.globalAlpha=(1-u)**1.4;
      if(cut)ctx.rotate(f.back?1.13:-1.13);
      for(let i=0;i<12;i++){
        const a=(i%2?1:-1)*(.12+.21*(i%6))+(i>=10?Math.PI:0);
        const length=size*(36+37*(.5+.5*Math.sin(i*7.2)));
        const tip=length*(1-(1-u)**3),tail=length*u;
        const width=(crystal?2.7:4.2)*size*(1-u);
        ctx.save();ctx.rotate(a);
        ctx.fillStyle=crystal?'#ffbf69':'#82fff5';
        ctx.beginPath();ctx.moveTo(tail,0);ctx.lineTo(tip-width*2,-width);
        ctx.lineTo(tip,0);ctx.lineTo(tip-width*2,width);ctx.fill();
        path([[tail,0],[tip,0]],'#fffce7',1.6*size);
        ctx.restore();
      }
      ctx.restore();
    }
    const launch=b.swarm?.launch;
    if(launch&&t-launch.time<.095&&visible(launch.muzzle)){
      const fade=1-(t-launch.time)/.095;
      const m=project(launch.muzzle),size=scale*(launch.scatter?26:19);
      if(m){
        const tip=project(launch.tip);
        const tint=BankFx.tones[launch.style]||'121,247,255';
        bloom(...m,size*1.3,size*1.3,tint,fade);
        if(tip){
          ctx.save();ctx.translate(...m);ctx.rotate(Math.atan2(tip[1]-m[1],tip[0]-m[0]));
          const length=Math.hypot(tip[0]-m[0],tip[1]-m[1]);
          ctx.scale(Math.min(1,length/(size*1.85)),1);
          ctx.globalAlpha=Math.sqrt(fade);
          bloom(size*.6,0,size*1.18,size*.36,tint,.94);
          ctx.fillStyle='#ffffdf';ctx.beginPath();ctx.moveTo(-3,0);
          ctx.lineTo(size*.32,-size*.25);ctx.lineTo(size*1.85*fade,0);ctx.lineTo(size*.32,size*.25);ctx.fill();
          ctx.restore();
        }
      }
    }
    for(const f of b.flashes){
      const p=pt(f.x,f.y,f.type==='co2'?.44:1),age=1-f.life/.5;
      if(!p)continue;
      if(f.small){
        if(f.struck){
          if(!f.personal)drawContact(f,age*.5);
          continue;
        }
        const count=6;
        for(let i=0;i<count;i++){
          const a=f.yaw+(i-(count-1)/2)*.53,reach=age*(1.05+.43*(i%3));
          const shard=pt(f.x+reach*Math.cos(a),f.y+reach*Math.sin(a),.25+1.9*age*(1-age));
          if(!shard)continue;
          const size=scale*(4.0-2.9*age);
          ctx.save();ctx.translate(...shard);ctx.rotate(a+age*(i-3)*2);ctx.globalAlpha=1-age;
          ctx.fillStyle=f.type==='quartz'?'#f2bdff':'#8af4df';
          if(f.type==='quartz'){ctx.beginPath();ctx.moveTo(-size*1.7,0);ctx.lineTo(size,-size);ctx.lineTo(size*.7,size);ctx.fill()}
          else{ctx.beginPath();ctx.ellipse(0,0,size*1.7,size*.72,0,0,tau);ctx.fill()}
          ctx.restore();
        }
        continue;
      }
      for(let i=0;i<12;i++){
        const a=i*tau/12+i*.10,r=scale*(7+age*30);
        bloom(p[0]+Math.cos(a)*r,p[1]+Math.sin(a)*r*.62,r*.21,r*.16,f.type==='co2'?'232,164,95':'185,253,249',1-age);
      }
    }
    for(const ray of b.shots){
      const age=1-ray.life/.19,tip=Math.min(1,age*2.6+.1);
      const point=u=>ray.origin.map((n,i)=>n+(ray.end[i]-n)*u);
      const tail=point(Math.max(0,tip-.51+age*.3)),head=point(tip);
      tracer(tail,head,[[5,'rgba(60,235,224,'+(1-age)+')'],[1.8,'rgba(246,255,228,'+(1-age)+')']]);
      const p=project(head);if(p&&visible(head))bloom(...p,8*scale,8*scale,'131,255,236',1-age);
    }
    if(b.swarm){
      const sight=(!b.swarm.crew||b.practice)&&BankSwarm.sightPoint(b);
      if(!b.hideGuide&&sight&&visible(sight.end)){
        const point=project(sight.end);
        if(point){
          const [x,y]=point,fx=b.kit.fx;
          const expansion=fx?.tool===1?Math.max(0,1-(fx.duration-fx.life)/.16):0;
          const gap=(3.6+2.2*expansion)*scale,arm=4.4*scale;
          for(const side of [-1,1]){
            const mark=[[x+side*(gap+arm),y-scale],[x+side*gap,y-scale],[x+side*gap,y+scale]];
            path(mark,'#22292cd9',2.7*scale);path(mark,'#e9e6d7df',1.2*scale);
          }
        }
      }
      BankSwarm.draw(ctx,b,pt,scale,tracer,project,visible,bloom);
      if(b.swarm.crew)CrewArt.effects(ctx,b,pt,scale);
    }
    if(b.practice)BankPractice.markers(ctx,b,pt,scale,path);
    BankSignals.bearing(ctx,b,project,scale,coverEnd);
    // Keep the warning outlines and guard badges above the player's effects.
    BankSignals.draw(ctx,b,pt,atRoute,scale,path,bloom);
    for(const hit of b.coverHits){
      const p=project(hit.point);if(!p||!visible(hit.point))continue;
      const fade=hit.life/.16,r=scale*(3+8*(1-fade));
      bloom(...p,r,r,'255,202,123',fade);
      for(const angle of [-2.8,-2.05,-1.24,-.36]){
        const dx=Math.cos(angle)*r,dy=Math.sin(angle)*r;
        path([[p[0]+dx*.6,p[1]+dy*.6],[p[0]+dx*1.45,p[1]+dy*1.45]],'rgba(255,226,168,'+fade+')',1.5*scale);
      }
    }
    if(b.exposure>.05){
      const a=b.exposure;
      const tint=ctx.createLinearGradient(0,h*.78,0,h);
      tint.addColorStop(0,'rgba(146,106,106,0)');tint.addColorStop(1,'rgba(146,106,106,'+a*.38+')');
      ctx.fillStyle=tint;ctx.fillRect(0,h*.78,ctx.canvas.width,h*.22);
    }
    if(b.impact){
      const hit=b.impact,age=t-hit.time,strike=hit.kind==='strike';
      const at=pt(b.p.x,b.p.y,1.34);
      if(at&&age<.82){
        const alpha=clamp((.82-age)/.24,0,1);
        ctx.save();ctx.globalAlpha=alpha;
        if(strike&&age<.32){
          const contact=pt(hit.x,hit.y,1.05);
          if(contact&&age<.10)bloom(...contact,17*scale,13*scale,'255,212,157',hit.force*(1-age/.10));
          ctx.globalAlpha=1-age/.32;
          for(let i=0;i<4+7*hit.force;i++){
            const a=Math.atan2(-hit.dy,-hit.dx)+1.52*Math.sin(i*4.8);
            const speed=(1.6+i%4)*(.5+.5*hit.force);
            const spark=t=>pt(hit.x+Math.cos(a)*speed*t,hit.y+Math.sin(a)*speed*t,1.05+(i%5-1)*t-8*t*t);
            const p=spark(Math.max(0,age-.038)),q=spark(age);
            if(p&&q)path([p,q],i%2?'#ffdb9e':'#fff6d8',1.45*scale);
          }
          ctx.globalAlpha=alpha;
        }
        ctx.textAlign='center';ctx.font='bold '+Math.round(15*scale)+'px system-ui';
        const msg=[hit.absorbed&&(hit.overload?'보호막 과부하 −':'보호막 −')+hit.absorbed,hit.wear&&(hit.injury?'체력·내구도 −':'내구도 −')+hit.wear].filter(Boolean).join('  ·  ');
        const w=ctx.measureText(msg).width+12*scale;
        const x=breaking?clamp(at[0]-152*scale,w/2+6,ctx.canvas.width-w/2-6):
          b.swarm?.personal?Math.min(at[0]+86*scale+w/2,ctx.canvas.width-w/2-6):at[0];
        const y=breaking?at[1]+scale*38:at[1]-scale*(38+age*17);
        ctx.fillStyle=hit.wear?'#302023dc':'#11243bef';ctx.fillRect(x-w/2,y-15*scale,w,20*scale);
        ctx.fillStyle=hit.wear?'#ffb59a':'#b5d8ff';ctx.fillText(msg,x,y);ctx.restore();
      }
    }
    // Keep the escape direction and the footprint legible over the suit.
    paintPilot?.(ctx);
    BankSignals.drawExit(ctx,b,pt,scale,path, (x,y)=>escapeStep(x,y,b));
    ctx.restore();
  }
  function init(keys,onImpact,onPulse,onMelee,onCabin,onCue,mission){
    const magnetCost=mission?20:2;
    const wave=mission?(mission.v.leg===0&&mission.v.sloPatrol?'roam':'swarm'):new URLSearchParams(location.search).get('wave');
    const demoLeg=mission?0:['','pass','crater','terminal'].indexOf(wave);
    const demo=demoLeg>0;
    const hammerMode=!mission&&wave==='swarm'&&new URLSearchParams(location.search).get('hammer');
    const weapons=new URLSearchParams(location.search).get('weapons');
    const roam=wave==='roam';
    const selected=mission?mission.rules?.tier:new URLSearchParams(location.search).get('difficulty');
    const patrolLevel=selected==='hard'||selected==='easy'?selected:'normal';
    const individual=(mission||roam||wave==='swarm')&&hammerMode!=='1'&&weapons!=='legacy';
    const compare=!mission&&individual&&weapons==='compare';
    const hammerTrial=hammerMode==='1'||hammerMode==='full'||compare;
    if(demo)PlanetSurface.setArena(Battlefields.forLeg(demoLeg));
    const firstStage=demo||roam?6:new Map([['mixed',2],['liquid',3],['mineral',4],['materials',5],['swarm',6],['surge',6],['arsenal',6],['practice',6]]).get(wave)??0;
    let b=start(firstStage),hideGuide=false;
    let owned=[];
    const hold=emptyBag(),saveKey=roam?'slo-patrol.hold.v1':demo?'origin-orbit.arena.hold.'+demoLeg:wave==='surge'?'slo-surge-demo.v1':'slo-bank-materials.v1';
    try{
      const saved=mission?mission.v.hold:hammerTrial||wave==='arsenal'||wave==='practice'?null:JSON.parse(localStorage.getItem(saveKey));
      if(Array.isArray(saved?.equipment))owned=saved.equipment;
      b.magnetLevel=saved?.magnetLevel===1?1:0;
      for(const id of Object.keys(hold))if(Number.isSafeInteger(saved?.[id])&&saved[id]>0)hold[id]=saved[id];
    }catch{}
    // Refinery deliveries during combat must reach the same hold as the cabin.
    if(mission)mission.v.hold=Object.assign(hold,{equipment:owned,magnetLevel:b.magnetLevel});
    function saveEquipment(){
      if(mission){
        Object.assign(hold,{equipment:owned,magnetLevel:b.magnetLevel});
        mission.save();return;
      }
      if(hammerTrial||wave==='arsenal'||wave==='practice')return;
      try{localStorage.setItem(saveKey,JSON.stringify({...hold,equipment:owned,magnetLevel:b.magnetLevel}))}catch{}
    }
    const $=id=>document.getElementById(id),action=$('gasAction');
    const preference='origin-orbit.field-crew.v1';
    let pairing=mission?.v.crew;
    if(!mission)try{pairing=JSON.parse(localStorage.getItem(preference))}catch{}
    function openCrew(){
      if(!b.swarm?.crew||b.mode!=='ready')return;
      keys.clear();
      CrewHud.open(b,choice=>{
        if(choice&&FieldCrew.equip(b,choice)){
          pairing=choice;
          if(mission){mission.v.crew=choice;mission.save()}
          else try{localStorage.setItem(preference,JSON.stringify(choice))}catch{}
          onCabin?.('locker');
        }
        keys.clear();refresh();$('view').focus();
      });
    }
    $('crewCall').onclick=openCrew;
    function board(){
      BankCabin.board(b);b.onCue=onCue;
      if(roam){b.patrol=true;b.patrolLevel=patrolLevel}
      const fit=mission?.v.journey?.fit;
      if(fit){b.stationRoster=fit.roster;b.stationWeapons=fit.weapons}
      FieldCrew.equip(b,pairing);
      if(mission){
        b.rules=mission.rules;b.cellFraction=0;
        const f=mission.v.journey?.frontier;
        if(f){
          const p=Voyage.port(mission.v);
          b.front=Frontier.field(mission.v,p);
        }
        b.stationPull=mission.v.journey?.fit?.collector||0;
        b.kit.region=mission.region;
        Object.assign(b.kit.mods,mission.v.mods);
        b.swarm.leg=mission.v.leg;
        b.swarm.buffer=!!mission.v.buffer;
        b.swarm.form=Voyage.forms[mission.v.leg];
      }else if(demo){
        b.kit.region=FieldEnvironment.regions[Voyage.route[demoLeg]];
        Object.assign(b.kit.mods,{thermal:true,pressure:true,cryo:true});
        b.swarm.leg=demoLeg;b.swarm.form=Voyage.forms[demoLeg];
        document.querySelector('.gas-mission small').textContent=b.kit.region.name+'　/　'+PlanetSurface.arena.name+' 방어';
        $('gasHUD').setAttribute('aria-label',PlanetSurface.arena.name+' 방어전');
      }
      BankEvents.prepare(b,wave==='surge'||wave==='arsenal',hammerTrial?['gravity']:owned,wave==='arsenal');
      if(individual)PersonalArms.equip(b);
      b.onGear=onCabin;
    }
    let range;
    if(wave==='practice'){
      b.onCue=onCue;deploy();
      range=BankPractice.mount(b,keys);
    }else if(b.swarm)board();
    function equipPrimary(value){
      if(b.swarm.personal)return;
      if(!b.cabin?.atLocker||b.mode!=='ready')return;
      if(b.kit.ranged!==value){onCabin?.('locker');b.cabin.drawAge=0}
      b.kit.echo=false;FieldKit.selectRanged(b.kit,value);b.cabin.primary=b.kit.ranged;
    }
    function deploy(resuming=false){
      if(!resuming&&b.cabin?.outside)b.g.tilt=.72;
      if(mission&&(roam||mission.v.journey&&mission.v.leg>0))b.onZoneEntry=Voyage.checkpointZone;
      b.onCue=onCue;b.onGear=onCabin;b.onImpact=onImpact;b.onPulse=onPulse;b.onMelee=onMelee;
      b.onPickup=()=>onCabin?.('collect');
      b.onTargetHit=(type,armor,impact)=>onCabin?.(armor?'plateHit':type==='quartz'?'crystalHit':'brineHit',impact);
      if(!resuming){if(roam)SloPatrol.start(b,patrolLevel,mission?.v.contracts?.[0]);else begin(b)}
      if(!resuming&&compare){
        Object.assign(b.p,{x:25,y:13});
        const s=b.swarm;
        s.wave=3;s.next=.1;s.cases=[];
        if(!s.meleeMain)BankEvents.toggle(b);
        s.notice=null;
      }
      if(!resuming&&hammerTrial&&!b.swarm.personal){
        const s=b.swarm;
        BankEvents.equip(b,'gravity');
        if(hammerMode==='full'){
          s.notice={text:'중력 망치 · 1웨이브 · 궁극기 0%',until:b.time+2};
          return;
        }
        s.wave=3;s.cases=[];
        if(!s.meleeMain)BankEvents.toggle(b);
        const arts=CrewArts.data(b);
        if(arts)arts.meter=100;
        s.notice={text:'중력 망치 비교 · 4웨이브 · 궁극기 충전',until:b.time+2};
      }
    }
    function use(){
      if(b.slo&&b.mode!=='lost'){
        const action=SloPatrol.interact(b);
        if(action==='ride'||action==='park')keys.clear();
        if(action==='cache'||action==='salvage'){
          b.onZoneEntry?.(b);
          mission?.save();
        }
        if(action==='draft'){
          keys.clear();SurfaceHud.open(b,choose);return;
        }
        if(action!=='board'){refresh();return}
        b.mode='won';
      }
      if(b.swarm&&(b.mode==='combat'||b.mode==='intermission'||b.mode==='won'&&BankEvents.near(b))){
        BankEvents.take(b);refresh();return;
      }
      if(b.mode==='won'||b.mode==='lost'){
        if(b.mode==='won'){
          if(b.swarm?.leg!==undefined&&!Voyage.reportReady(b))return;
          for(const id of Object.keys(materials))hold[id]+=b.bag[id];
          if(b.swarm)owned=b.swarm.reserve.slice();
          if(mission)Object.assign(hold,{equipment:owned,magnetLevel:b.magnetLevel});else saveEquipment();
        }
        if(mission){
          if(b.mode==='won'){mission.success(b);return}
          mission.v.attempts++;
        }
        const failed=b,primary=b.kit.ranged,level=b.magnetLevel;
        b=start(b.mode==='lost'?b.stage:firstStage);
        b.magnetLevel=level;
        if(mission&&Voyage.retryZone(b,failed)){
          keys.clear();BankEvents.restoreCaches(b);deploy(true);
          mission.save();refresh();$('view').focus();return;
        }
        if(b.swarm){keys.clear();board();if(mission)mission.save();if(!b.swarm.trial&&['pulse','scatter'].includes(primary)){FieldKit.selectRanged(b.kit,primary);b.cabin.primary=b.kit.ranged}refresh();$('view').focus();return}
      }
      if(b.mode==='ready'){if(b.cabin){const at=BankCabin.station(b);BankCabin.use(b);if(at)onCabin?.(at==='door'?'hatch':'locker')}else deploy()}
      refresh();$('view').focus();
    }
    function refresh(){
      showBattle();
      if(!range&&globalThis.PilotInput?.format){
        for(const id of ['gasHint','gasControls','gasAction']){
          const node=$(id),value=PilotInput.format('wave',node.textContent);
          if(value!==node.textContent)node.textContent=value;
        }
      }
    }
    function showBattle(){
      if(roam){
        const z=b.slo?.active;
        const name=z?(z.bonus?'선택 · ':'필수 · ')+z.name:b.g.trike?.riding?'정찰 트라이크':b.slo?'자유 탐사':'착륙선';
        const label=RiskMenu.t(patrolLevel)+'  /  '+name;
        const header=document.querySelector('.gas-mission small');
        if(header.textContent!==label)header.textContent=label;
      }
      SurfaceHud.wave(b);
      CrewHud.refresh(b);
      const rate=$('fieldDps');
      rate.hidden=b.mode!=='combat'||!!b.practice;
      if(!rate.hidden)rate.textContent='DPS  '+CombatRate.read(b).toFixed(1);
      if(range){range.refresh();return}
      GearHud.update(b.kit,b);
      const chief=b.swarm?.chief;
      GearHud.wave(b,hideGuide);
      $('bankLeader').hidden=!chief||b.mode!=='combat';
      if(chief){
        const def=chief.chief;
        $('leaderTitle').textContent=def.name;
        $('leaderHealth').style.width=(100*chief.hp/def.hp)+'%';
        $('leaderPhase').textContent=chief.flanks?.intercept?'회피로 차단 · 반대쪽으로':chief.floor?.combo?chief.floor.combo:chief.lastStand===1?'최종 연계 · 분출과 협공':chief.lastStand===2?'최종 연계 · 대각선 이탈':chief.pursuit==='crack'?'추격 균열 · 대각선 이탈':chief.pursuit==='closing'?(chief.floor?'협공 · 원 밖으로':'협공 · 쇄파 사이로'):chief.floor?.counter&&chief.floor.id==='cross'?'선회 차단 · 방향 전환':chief.floor?BankSignals.patterns[chief.floor.id].label:chief.flanks?.undertow?'회수 쇄파 · 안쪽 접근':chief.flanks?'협공 쇄파 · 양옆 주의':
          chief.slam?'왕관 강타 · 범위 이탈':chief.splitAt!=null&&b.time-chief.splitAt<1.42&&!chief.attack&&!chief.dash?
          (chief.recover?'외피 파열 · 핵 노출':'외피 파열 · 격류 단계'):chief.recover?'핵 노출 · 추가 피해':chief.dash?'돌진 중':chief.attack?
          (chief.rush?'돌진 경고':chief.returnWave?'후속 쇄파 · 옆으로':chief.lanes.length+'갈래 쇄파'):def.final&&chief.hp<=def.hp/2?'격류 단계':'접근 중';
      }
      b.hideGuide=hideGuide;
      action.disabled=false;
      const cargo=$('gasCargo'),inShip=b.mode==='ready';
      const scan=$('gasSurvey');
      scan.hidden=b.swarm?.leg===undefined||b.mode==='lost';
      if(!scan.hidden)scan.textContent=Voyage.surveyText(b);
      const packed=contents(inShip?hold:b.bag);
      const receipt=b.receipt&&b.time-b.receipt.time<1.25;
      cargo.hidden=!packed&&!b.drops.length;
      cargo.textContent=inShip?'선내 보관 · '+packed:receipt?'회수 + '+contents(b.receipt.items):
        packed?'배낭 · '+packed:'시료 가까이 이동 · 자동 견인';
      if(b.cabin&&b.mode==='ready'){
        const c=b.cabin,at=BankCabin.station(b);
        $('gasWave').textContent='착륙 완료 · 후방 장비실'+(b.swarm.buffer?' · 긴급 보호막 준비됨':'');
        $('gasCount').textContent='휴대 장비 · '+(b.swarm.personal?PersonalArms.specs[b.swarm.crew.major].slice(0,2).join(' / '):BankEvents.names[BankEvents.primary(b.kit)]+' / '+FieldKit.equipped(b.kit,0).name);
        $('gasHint').hidden=false;
        const [basic,enhanced]=magnetRadii.map(r=>r+(b.stationPull||0));
        $('gasHint').textContent=c.atLocker?(b.magnetLevel?'개량형 회수 자석 장착 · 반경 '+enhanced+' m':'회수 자석 개량 · '+basic+' → '+enhanced+' m · 석영 결정 '+hold.quartz+' / '+magnetCost):at==='locker'?'E · 장비함 열기':at==='door'?(c.opening?'E · 출입문 닫기':'E · 출입문 열기'):c.opening?'경사로로 하선 · '+(roam?'슬로 자유 탐사':PlanetSurface.arena?.name||'취수장'):'장비함에서 준비한 뒤 후방 출입문으로';
        $('gasControls').textContent=b.swarm.personal?'V 대원 선택 · W 후방 문으로 · E 사용':c.atLocker?'1 관통 · 2 산탄'+(b.swarm.reserve.length?' · Q / T 장비 선택':'')+' · E 닫기':b.swarm.trial?'장비 체험 · 저장 안 됨 · W 후방 문으로':'WASD / 방향키 이동';
        action.hidden=!c.atLocker||!!b.magnetLevel;
        if(!action.hidden){action.disabled=hold.quartz<magnetCost;action.textContent='회수 자석 개량 · U'}
        return;
      }
      if(b.slo&&b.mode!=='lost'){
        const f=b.slo,live=b.mode==='combat';
        $('gasHint').hidden=false;
        $('gasHint').textContent=SloPatrol.hint(b);
        $('gasControls').textContent=live?'F 근접 · Space 공격 · G 방어 · Q 연계':
          b.g.trike?.riding?(globalThis.PilotInput?.pad?'LS 주행 · Space 제동 · E 하차':'W/S 전후진 · A/D 조향 · Space 제동 · E 하차'):'WASD 이동 · Shift 달리기 · M 지도';
        $('gasWave').textContent=f.active?f.active.name+' 봉쇄':'슬로 자유 탐사';
        $('gasCount').textContent='필수 '+f.completed+' / '+SloPatrol.required+' · 선택 '+f.zones.filter(z=>z.bonus&&z.done).length+' / 2';
        action.hidden=true;return;
      }
      if(b.swarm){
        const s=b.swarm,sec=Math.floor(s.clock),time=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
        $('gasWave').textContent=(s.wave+1)+' / 4　'+(s.trial?'장비 체험':s.brief?'빠른 체험':'군집 방어')+'　'+time;
        $('gasCount').textContent='격파 '+s.total+'　·　접근 '+b.enemies.length+(b.mode==='combat'?'　·　증원 '+Math.max(0,Math.ceil(BankEvents.duration(s)-s.age))+'초':'');
        const chest=BankEvents.near(b);
        const waiting=s.leg!==undefined&&b.mode==='won'&&!Voyage.reportReady(b);
        const tip=b.mode==='won'&&!chest?(waiting?Voyage.surveyText(b):mission?'조사 완료 · E로 정보를 보관하고 마을로 이동':s.trial?'장비 체험 완료 · 전리품 저장 안 됨':'방어 완료 · 복귀하면 획득 장비와 시료 보관'):
          b.mode==='lost'?lossText(b):
          chief?.slam?'왕관 강타 · 방어 불가 · 원 밖으로 이동':
          chief?.dash||chief?.rush&&chief.attack?'돌진 · 방어 불가 · 경로 옆으로 이동':
          chief?.attack?'쇄파 · 도달 직전 G 또는 경로 이탈':
          chest&&s.personal?'E 개조 · '+PersonalArms.slot(b,BankEvents.isMelee(chest.item)?0:1):
          chest?'E 교체  ·  '+(BankEvents.isMelee(chest.item)?FieldKit.equipped(b.kit,0).name:BankEvents.names[BankEvents.primary(b.kit)])+' → '+BankEvents.names[chest.item]:
          b.mode==='intermission'?breakHint(b):
          s.notice?.until>b.time?s.notice.text:
          chief?.repeatWave?'핵 노출 · 곧 후속 쇄파가 옵니다':
          chief?.recover?'핵 노출 · 집중 공격':
          s.age>=BankEvents.duration(s)?'마지막 무리를 정리하자.':
          s.clock<15?BankSignals.legend:
          s.trial?'F 근접 한 번 · C 조준 고정 · Shift 달리기':
          s.cases.some(c=>c.found&&c.opened===null)?'발견한 장비함은 지도에 표시 · 가까이서 E':'C 조준 고정 · Shift 달리기';
        $('gasHint').textContent=tip;$('gasHint').hidden=hideGuide&&!chest&&b.mode==='combat';
        $('gasControls').textContent=s.personal?(chest?'전용 부품 · 전지 보충':'F 근접 · Space 공격 · R 전환 · '+BankSignals.status(b)):chest?BankEvents.perks[chest.item]+' · 전지 +'+Math.round(supply.cacheCells*(b.rules?.supply??1))+' (초과분 예비 보관)':'Space 공격 · R '+(s.meleeMain?'원거리':'근접')+' · Q 원거리 교체 · T 근접 교체 · '+BankSignals.status(b);
        if(b.mode==='lost'){
          $('gasControls').textContent='';
          action.hidden=false;
          action.textContent=lossLabel(b.zoneEntry?.mode==='roam'?'resume':b.zoneEntry?'retry':'cabin')+' · '+(globalThis.PilotInput?.label('e')||'E');
          return;
        }
        action.hidden=waiting||!!chest||!['won','lost'].includes(b.mode);
        if(!action.hidden)action.textContent=mission?'정보 보관 후 마을로 · E':s.trial?'다시 체험 · E':'회수품 싣고 복귀 · E';
        return;
      }
      $('gasWave').textContent=(b.stage%3+1)+' / 3　'+(hideGuide?'강둑 방어':names[b.stage]);
      $('gasCount').textContent=b.mode==='won'?'취수장 방어 완료':'해산 '+b.kills+' / '+waves[b.stage].length;
      $('gasControls').textContent=b.stage>=3?'WASD 이동 · Space 발사 · '+BankSignals.status(b)+' · Shift 달리기':
        'WASD 이동 · Space 펄스 발사 · Shift 달리기 · H 설명';
      let tip=tips[b.stage];
      if(b.mode==='combat'&&b.focus?.drop>0)tip='응결 포착 · 지금 펄스로 분산시킬 수 있다.';
      if(b.mode==='combat'&&b.hurt>.15)tip='피격 · '+b.lastHit;
      if(b.mode==='intermission')tip=discoveries[b.stage]+'　다음 교전 '+Math.ceil(b.wait)+'초';
      if(b.mode==='won'&&b.stage>=3)tip='방어 성공 · 염수의 쇄파와 석영의 결정핵 노출을 관측했다.';
      if(b.mode==='won'&&b.stage<3)tip='방어 성공 · 저지대 가스층과 취수관 응결, 두 가지 행동을 관측했다.';
      if(b.mode==='lost')tip='우주복 가동 중단 · 현재 교전부터 다시 시도할 수 있다.';
      $('gasHint').textContent=tip;$('gasHint').hidden=hideGuide;
      action.hidden=!['ready','won','lost'].includes(b.mode);
      action.textContent=b.mode==='lost'?'현재 교전 재시도 · E':b.mode==='won'?'회수품 싣고 다시 시작 · E':'방어 시작 · E';
    }
    function installMagnet(){
      if(b.mode!=='ready'||!b.cabin?.atLocker||b.magnetLevel||hold.quartz<magnetCost)return;
      hold.quartz-=magnetCost;b.magnetLevel=1;saveEquipment();onCabin?.('locker');refresh();$('view').focus();
    }
    action.onclick=()=>b.cabin?.atLocker&&b.mode==='ready'?installMagnet():use();
    function choose(i){
      if(!FieldRun.select(b,i))return;
      if(b.slo){
        SloPatrol.release(b);
        if(b.mode==='roam')b.onZoneEntry?.(b);
      }
      keys.clear();onCabin?.('locker');
      SurfaceHud.close();refresh();mission?.save();$('view').focus();
    }
    function advance(dt){
      if(b.swarm?.run?.options)return;
      if(range?.fitting.active){range.fitting.tick(dt);return}
      const on=(a,k)=>keys.has(a)||keys.has(k);
      const input={forward:Number(on('w','ArrowUp'))-Number(on('s','ArrowDown')),side:Number(on('d','ArrowRight'))-Number(on('a','ArrowLeft')),run:keys.has('Shift'),fire:keys.has(' ')};
      if(b.swarm){input.melee=keys.has('f');input.holdAim=keys.has('c')}
      // A restore draw must never resolve hits or spend a draft while paused.
      const n=Math.ceil(dt*60);for(let i=0;i<n;i++){
        if(b.cabin&&b.mode==='ready'){
          if(BankCabin.step(b,input,dt/n))deploy();
          if(b.cabin.stepDistance>=.80){b.cabin.stepDistance-=.80;onCabin?.('deckStep')}
        }else tick(b,input,dt/n);
        if(b.mode==='intermission'&&FieldRun.offer(b)){
          keys.clear();SurfaceHud.open(b,choose);
          if(dt)mission?.save();
          break;
        }
      }
      const {p,g}=b;g.gasBattle=b;
      // A stable oblique view keeps both approaches and the cooling station in sight.
      const shake=typeof Origin==='undefined'?1:(Origin.settings?.shake??100)/100;
      const impulse=b.impact,age=impulse?b.time-impulse.time:1;
      const kick=impulse?.kind==='strike'&&age<.32?.14*shake*impulse.force*Math.sin(Math.PI*age/.32)*Math.exp(-age*8):0;
      if(b.slo){
        const target=g.trike?.riding?1:0;
        g.rideBlend=(g.rideBlend??target)+(target-(g.rideBlend??target))*(1-Math.exp(-dt*5));
      }
      const follow=b.cabin&&b.mode==='ready'?BankCabin.framing(b):b.swarm?
        13.7+(g.rideBlend||0)*(-4.6+.38*Math.abs(g.trike?.speed||0)):10.4;
      g.surveyEye=[p.x+kick*(impulse?.dx||0),p.y-follow+kick*(impulse?.dy||0),ground(p.x,p.y)+g.jump+(g.deckLift||0)+follow*(b.swarm?12.2/13.7:10/10.4)-(b.cabin?.outside===false?.60*(13.7-follow)/10.05:0)+kick*.30];
      if(b.cabin&&b.swarm&&!range){
        const lift=BankCabin.clearance(b);
        if(b.mode!=='ready')g.tilt=.72;
        if(lift>0){
          g.tilt+=lift;
          const dz=follow*12.2/13.7;
          g.surveyEye[1]+=follow*(1-Math.cos(lift))+dz*Math.sin(lift);
          g.surveyEye[2]+=follow*Math.sin(lift)-dz*(1-Math.cos(lift));
        }
      }
      if(range)range.camera();
      const launch=b.swarm?.launch;
      if(launch&&b.time-launch.time<.115){
        const u=(b.time-launch.time)/.115;
        const recoil=shake*(launch.scatter?.084:.045)*Math.sin(Math.PI*u)*(1-u);
        g.surveyEye[0]+=launch.dx*recoil;g.surveyEye[1]+=launch.dy*recoil;
      }
      const cue=b.swarm?.hitCue;
      if(cue){
        const u=clamp((b.time-cue.time)/.18,0,1);
        const punch=shake*cue.strength*Math.min(1,u*7)*(1-u*u)**3;
        const nudge=.154*punch;
        g.lensScale=1+.014*punch;
        g.surveyEye[0]-=cue.dx*nudge;g.surveyEye[1]-=cue.dy*nudge;
      }
      const boss=b.swarm?.chief;
      if(boss?.chief.final&&boss.age<3.8){
        // Keep the pilot on screen during the reveal, including narrower views.
        const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
        const f=ease(boss.age/.49)*ease((3.8-boss.age)/2.2);
        g.surveyEye[0]+=f*(boss.x-p.x)*.39;
        g.surveyEye[1]+=f*(boss.y-p.y)*.39;
        g.lensScale=(cue?g.lensScale:1)*(1-.26*f);
      }else if(!cue)g.lensScale=1;
      const art=b.swarm?.crew?.arts,flash=art?.impact;
      if(art?.ult){
        const u=art.ult;
        const pressure=Math.min(1,(b.time-u.start)*3.7,Math.max(0,(u.until-b.time)*3.7));
        g.lensScale*=1+(u.id==='time'?.115:u.id==='well'?-.045:.037)*pressure;
      }
      if(art&&(b.swarm.crew.major==='well'||b.swarm.crew.major==='wall')){
        const active=art.ult,burst=art.fx.find(m=>m.type==='binary'||m.type==='fan');
        const field=burst||active;
        if(field){
          const binary=field.id==='well'||field.type==='binary';
          const scale=burst?clamp(1-(b.time-burst.start-.55)/.86,0,1):clamp((b.time-active.start)*2.6,0,1);
          const yaw=burst?burst.yaw:g.facing;
          const aim=binary&&field.z?[(field.p.x+field.z.x)*.5-p.x,(field.p.y+field.z.y)*.5-p.y]:
            binary?[0,0]:[3.1*Math.cos(yaw),3.1*Math.sin(yaw)];
          const follow=scale*(binary?(burst?1:clamp((b.time-active.until+4)*2,0,1))*.66:.92);
          g.surveyEye[0]+=follow*clamp(aim[0],-5,5);
          g.surveyEye[1]+=follow*clamp(aim[1],-4,4);
          g.lensScale*=1-scale*(binary?.038:.133);
        }
      }
      if(art?.chain){
        const chain=art.chain,origin=chain.lines[0][0];
        const ease=v=>{v=clamp(v,0,1);return v*v*(3-2*v)};
        const pull=ease((b.time-chain.start)/.36)*ease((chain.end+1.18-b.time)/1.06);
        g.lensScale*=1-.135*pull;
        g.surveyEye[0]+=clamp(origin.x-p.x,-7,7)*.28*pull;
        g.surveyEye[1]+=clamp(origin.y-p.y,-4,4)*.28*pull;
      }
      if(flash&&b.time-flash.t<.28){
        const f=(b.time-flash.t)/.28,kick=shake*flash.force*Math.sin(Math.PI*Math.sqrt(f))*Math.exp(-2.9*f);
        g.lensScale*=1+.037*kick;
        g.surveyEye[2]+=.155*kick;
        g.surveyEye[0]-=.088*Math.cos(flash.dir)*kick;
        g.surveyEye[1]-=.088*Math.sin(flash.dir)*kick;
      }
      // Frame the lifted arms below the boss bar, then settle after contact.
      if(boss?.slam||boss?.landedAt!=null&&b.time-boss.landedAt<.58){
        const u=boss.slam?clamp((BankSignals.slam.windup-boss.slam)/.64,0,1)
          :clamp(1-(b.time-boss.landedAt)/.58,0,1);
        const room=u*u*(3-2*u)*clamp((9-dist(p,boss))/4,0,1);
        g.surveyEye[2]+=1.85*room;
        g.lensScale*=1-.11*room;
      }
      if(b.swarm?.slamHit){
        const age=b.time-b.swarm.slamHit.time;
        if(age<.42)g.surveyEye[2]+=shake*.31*Math.sin(27*age)*Math.exp(-age*7);
      }
      const quake=b.swarm?.rupture||b.swarm?.arrival;
      if(quake){
        const dt=b.time-quake.start-(b.swarm.rupture ? .22 : .47);
        if(dt>=0&&dt<.65)g.surveyEye[2]+=shake*.26*Math.sin(26*dt)*Math.exp(-dt*6);
      }

      refresh();
    }
    if(mission?.saved){
      const defaultCrew=b.swarm.crew;
      Voyage.resumeBattle(b,mission.saved);
      if(mission.v.journey?.frontier&&!b.front?.gear)b.front=Frontier.field(mission.v,Voyage.port(mission.v));
      if(b.slo){
        SloPatrol.upgradeMap(b);
        b.rules=SloPatrol.rules(patrolLevel,mission.v.contracts?.[0]);
        b.slo.difficulty=b.rules.tier;
      }
      b.swarm.crew??=defaultCrew;
      BankEvents.restoreCaches(b);
      if(b.mode!=='ready')deploy(true);
      if(b.swarm.run?.options)SurfaceHud.open(b,choose);
    }
    advance(0);
    return {get battle(){return b},timed:!!b.swarm,advance,draw(ctx,w,h){ctx.setTransform(1,0,0,1,0,0);if(range?.fitting.active){range.fitting.draw(ctx,w,h);return}PlanetSurface.render(ctx,b.p,b.g,false,[],empty,home,b.time,w,h,b.kit)},
      get choosing(){return !!b.swarm?.run?.options},
      key(k,e){
        if(this.choosing){e.preventDefault();if(!e.repeat)SurfaceHud.key(k);return}
        if(range){range.key(k,e);return}
        if(b.slo&&b.mode==='roam'&&k==='r'&&SloPatrol.atBike(b)&&!b.g.trike.riding){
          e.preventDefault();
          if(!e.repeat){SloPatrol.toggleRide(b);keys.clear();refresh()}
          return;
        }
        if(b.g.trike?.riding&&!['w','a','s','d','ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','e'].includes(k))return;
        if(b.swarm?.crew&&(k==='v'||b.mode==='ready'&&k==='f'||b.mode==='combat'&&k==='1')){
          e.preventDefault();
          if(e.repeat)return;
          if(b.mode==='ready')openCrew();
          else FieldCrew.cast(b, (x,y)=>escapeStep(x,y,b));
          return;
        }
        if(b.swarm?.crew&&b.mode==='combat'&&(k==='2'||k==='3'||k==='u')){
          e.preventDefault();
          if(!e.repeat){
            if(k==='2')CrewArts.castSecond(b, (x,y)=>escapeStep(x,y,b));
            else CrewArts.castUlt(b, (x,y)=>escapeStep(x,y,b));
          }
          return;
        }
        if(b.stage>=3&&k==='g'){
          if(!e.repeat&&BankSignals.guard(b)&&b.swarm?.personal)PersonalArms.cancel(b);
          e.preventDefault();return;
        }
        if(b.swarm&&k==='r'&&!e.repeat){
          BankEvents.toggle(b);refresh();e.preventDefault();return;
        }
        if(b.swarm?.personal&&b.mode==='combat'&&k==='q'){
          if(!e.repeat)PersonalArms.castFinish(b);
          e.preventDefault();return;
        }
        if(b.swarm&&!b.swarm.personal&&(k==='q'||k==='t')&&!e.repeat){
          BankEvents.cycle(b,k==='t');refresh();e.preventDefault();return;
        }
        if(b.swarm&&b.mode==='ready'){
          if(['w','a','s','d','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Shift'].includes(k)){keys.add(k);e.preventDefault()}
          if(k==='1'||k==='2'){equipPrimary(k==='1'?'pulse':'scatter');refresh();e.preventDefault()}
          if(k==='u'&&!e.repeat){installMagnet();e.preventDefault()}
          if(k==='e'&&!e.repeat){use();e.preventDefault()}
          return;
        }
        if((b.swarm&&(k==='f'||k==='c'))||['w','a','s','d','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Shift',' '].includes(k)){keys.add(k);e.preventDefault()}
        if(k==='h'&&!e.repeat){hideGuide=!hideGuide;refresh()}
        if(k==='e'&&!e.repeat)use()},clear(){keys.clear()}};
  }
  return {init,start,begin,tick,spawn,pick,drawTerrain,drawIntake,coverEnd,overlay,shieldImpact,dropResource,escapeStep,lossText,breakHint};
})();
