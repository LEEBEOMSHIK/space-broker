// Slo's landing encounters run on the combat clock. Inventory belongs to one sortie.
const BankEvents=(()=>{
  const distance=(p,q)=>Math.hypot(q.x-p.x,q.y-p.y);
  const isMelee=id=>['baton','coil','moon','gravity'].includes(id);
  const secondary=k=>k.meleeId||(k.coil?'coil':'baton');
  const names={moon:'월광검',gravity:'중력 망치',prism:'빙결 프리즘',nova:'성운 투사기',echo:'잔향 산탄',pulse:'관통 펄스',scatter:'산탄 펄스',heavy:'집속 펄스',coil:'공진 충격봉',baton:'충격봉'};
  const perks={moon:'정면을 왕복으로 두 번 베기',gravity:'전방 지면 강타 · 반경 3.3 m',
    prism:'세 갈래 냉기 · 이동 둔화 · 전지 2개',nova:'접촉 시 반경 2.8 m 폭발 · 전지 3개',echo:'넓은 5갈래 뒤 좁은 잔향 3갈래 · 전지 2개',heavy:'연쇄 방전 2체 · 0.62초 간격 · 전지 2개',scatter:'부채꼴 5갈래 · 전지 2개',
    pulse:'5체 관통 · 노출된 핵에 3배 · 전지 1개',coil:'반경 4.6 m 충격파 · 재충전 3.2초'};
  const chiefs=[
    {name:'해일의 등뼈',type:'brine',hp:13,at:51,scale:1.48},
    null,
    {name:'수정 문지기',type:'quartz',hp:16,at:31,scale:1.48},
    {name:'심층의 왕관',type:'brine',hp:38,at:36,scale:1.68,final:true}
  ];
  const brief=[18,15,20,28];
  const duration=s=>s.zoneSeconds??(s.brief?brief[s.wave]:s.leg===undefined?BankSwarm.phases[s.wave].seconds:Voyage.encounters[s.leg].seconds[s.wave]);
  const active=b=>b.mode==='combat'||b.mode==='intermission';
  const primary=k=>k.heavySelected?'heavy':k.echo?'echo':k.ranged;
  // Separate search areas, in local landing coordinates. Never follow the pilot.
  const caches=[
    {west:[[13.6,10.5],[15.2,13.1],[13.5,14.7]],east:[[33.5,18.7],[32,16.8],[33.8,15.3]],items:['heavy','coil']},
    {west:[[14,23],[16,25.5],[13.5,20.6]],east:[[33.4,18.5],[31,26.5],[29,27.4]],items:['prism','moon']},
    {west:[[11,21],[15.5,23.7],[10.8,18.2]],east:[[35,22],[36.7,17.5],[32,24.5]],items:['nova','gravity']},
    {west:[[7.6,15],[10,19.7],[12.4,18.6]],east:[[39.4,19],[38,11],[39,15]],items:['echo','coil']}
  ];
  function stock(b){
    const s=b.swarm,area=caches[s.leg??0];
    const sides=Math.random()<.5?[area.west,area.east]:[area.east,area.west];
    s.cases=area.items.map((item,i)=>{
      const spots=sides[i].filter(([x,y])=>!PlanetSurface.solidRock(x,y,.85));
      const [x,y]=spots[Math.floor(Math.random()*spots.length)];
      return {x,y,item,found:false,opened:null};
    });
    s.search=true;s.spareCells=0;
  }
  function accessible(b,c){
    const p=b.p;
    if(!PlanetSurface.arena){
      const n=Math.ceil(distance(p,c)*5);
      for(let i=1;i<n;i++){
        const x=p.x+(c.x-p.x)*i/n,y=p.y+(c.y-p.y)*i/n;
        if(x>18.65&&x<26.35&&Math.abs(y-16.5)<.44)return false;
      }
    }
    const end=[c.x,c.y,PlanetSurface.height(c.x,c.y)+.5];
    return GasDefense.coverEnd([p.x,p.y,PlanetSurface.height(p.x,p.y)+1.1],end,b.cabin)===end;
  }
  function discover(b){
    for(const c of b.swarm.cases){
      if(c.found||c.opened!==null||distance(b.p,c)>4||!accessible(b,c))continue;
      c.found=true;
      b.onGear?.('hatch');
    }
  }
  function restoreCaches(b){
    const s=b.swarm;
    if(s.search||s.trial)return;
    // Keep equipment already obtained on a pre-search save. Retire old air drops.
    stock(b);
    for(const c of s.cases)if(s.reserve.includes(c.item))c.opened=b.time-2;
    s.notice=null;
    b.backupTime=0;
  }
  function prepare(b,brief=false,owned=[],trial=false){
    const s=b.swarm;
    s.brief=brief;
    s.trial=trial;
    s.reserve=trial?['pulse','scatter','heavy','echo','coil','moon','gravity','prism','nova']:
      owned.filter(id=>Object.hasOwn(names,id)&&id!=='baton');
    s.cases=[];
    if(trial){
      s.initial='pulse';
      equip(b,'prism');equip(b,'moon');
      return;
    }
    stock(b);
    s.notice=null;
  }
  function note(b,text){b.swarm.notice={text,until:b.time+2.1}}
  function equip(b,id){
    const k=b.kit,s=b.swarm;
    if(isMelee(id)){
      k.meleeId=id==='moon'||id==='gravity'?id:null;
      k.coil=id==='coil';
    }else{
      k.echo=id==='echo';k.heavySelected=id==='heavy';
      k.ranged=k.echo?'scatter':k.heavySelected?'pulse':id;
      if(k.heavySelected)k.hasHeavy=true;
    }
    if(!s.sweep)k.fx=null;
    b.onGear?.('locker');
  }
  function cycle(b,melee){
    if(b.swarm?.firing)return;
    if(!active(b)&&!(b.mode==='ready'&&b.cabin?.atLocker))return;
    const k=b.kit,s=b.swarm;

    if(melee){
      const options=['baton',...s.reserve.filter(isMelee)];
      if(options.length<2)return;
      equip(b,options[(options.indexOf(secondary(k))+1)%options.length]);
    }else{
      const options=[...new Set([s.initial||b.cabin?.primary||primary(k),...s.reserve.filter(id=>!isMelee(id))])];
      if(options.length<2)return;
      equip(b,options[(options.indexOf(primary(k))+1)%options.length]);
    }
    const id=melee?secondary(k):primary(k);
    note(b,names[id]+' · '+(perks[id]||'전방 횡베기'));
  }
  function toggle(b){
    if(!active(b)||b.swarm.firing)return;
    const s=b.swarm,k=b.kit;
    s.meleeMain=!s.meleeMain;
    if(!s.sweep){k.tool=s.meleeMain?0:1;k.fx=null}
    note(b,s.personal?PersonalArms.slot(b,s.meleeMain?0:1)+' · '+PersonalArms.slot(b,s.meleeMain?2:3):names[s.meleeMain?secondary(k):primary(k)]+' · Space 연속 공격');
    b.onGear?.('locker');
  }
  function near(b){
    if(!active(b)&&b.mode!=='won')return;
    return b.swarm.cases.find(c=>c.found&&c.opened===null&&distance(b.p,c)<=1.7&&accessible(b,c));
  }
  function take(b){
    if(b.swarm?.firing)return;
    const c=near(b);if(!c)return;
    const s=b.swarm,k=b.kit;

    c.opened=b.time;
    if(!s.personal&&!s.reserve.includes(c.item))s.reserve.push(c.item);
    if(s.personal)s.personal.mods[isMelee(c.item)?0:1]++;
    else equip(b,c.item);
    const stock=Math.round(b.supply.cacheCells*(b.rules?.supply??1));
    const cells=Math.min(stock,b.supply.capacity-k.ammo);
    s.spareCells=(s.spareCells||0)+stock-cells;
    k.ammo+=cells;
    if(FieldKit.availableShots(k))b.backupTime=0;
    if(s.personal){
      const slot=isMelee(c.item)?0:1;
      return note(b,PersonalArms.slot(b,slot)+' 개조 +'+s.personal.mods[slot]+' · 전지 +'+stock);
    }
    note(b,names[c.item]+' 장착 · 전지 +'+stock+'  /  '+(isMelee(c.item)?'T 근접 전환':'Q 원거리 전환'));
  }
  function update(b,dt,spawn){
    const s=b.swarm;
    let def=b.slo?SloPatrol.leader(b.slo,chiefs):chiefs[s.wave];
    // The first landing uses patrol rounds, even when it belongs to a voyage.
    const profile=b.slo||s.leg===undefined?null:Voyage.encounters[s.leg];
    if(def&&profile){
      const name=def.final?['강둑의 파수꾼','빙정의 파수꾼','고압 쇄파핵','심층의 왕관'][s.leg]:def.name;
      const at=duration(s)-[16,0,49,48][s.wave];
      def={...def,name,at,type:def.final&&s.form||def.type,
        hp:Math.round(profile.hp[s.wave]*(b.rules?.hp??1)*(b.rules?.armor??1))};
    }
    if(!s.initial)s.initial=b.cabin?.primary||primary(b.kit);
    const crossed=t=>s.age>=t&&s.age-dt<t+1e-9;
    if(def&&s.chiefWave!==s.wave&&crossed(s.brief?4:def.at)){
      // Only equipped station tiers that generate extra attacks reinforce the
      // guardians. Neither reinforcement timers nor ordinary packs change.
      if(b.slo){
        const pair=b.stationWeapons?.[s.crew?.major];
        const branches=pair?.reduce((sum,n)=>sum+Math.max(0,n-1),0)??0;
        const budget=def.final?(b.slo.difficulty==='easy'?4:b.slo.difficulty==='hard'?10:7):2;
        const raised=def.hp+Math.round(branches*budget/4);
        def={...def,hp:Math.round(raised*(b.rules?.armor??1)),
          chain:b.slo.difficulty==='normal'&&branches>=3};
      }
      if(b.front&&def.final){
        const w=Frontier.worlds[b.front.port];
        def={...def,name:w.boss};
        note(b,w.weather[Number(b.front.storm)]+' · '+w.tip);
      }
      s.chiefWave=s.wave;
      spawn(b,def.type,b.p.x>23?1:0);
      const e=b.enemies.at(-1);
      Object.assign(e,{chief:def,hp:def.hp,scale:def.scale,wait:1.4,pattern:0});
      s.chief=e;
      if(def.final)s.arrival={x:e.x,y:e.y,start:b.time};
      else b.onGear?.('hatch');
    }
  }
  function safeRecovery(b){return [22,18,15,12][b.swarm.leg]??12}
  function fallen(b,e){
    if(e.chief.final)b.swarm.crownFall={x:e.x,y:e.y,yaw:e.yaw,start:b.time};
    b.swarm.chief=null;b.onCue?.('fallen');
    // The last pack keeps moving after the crown breaks. Give the pilot a shield buffer.
    const restored=e.chief.final&&!b.slo?Math.min(safeRecovery(b),100-b.kit.shield):0;
    b.kit.shield+=restored;
    note(b,e.chief.name+' 격파'+(restored?' · 보호막 +'+restored:''));
  }
  // Lock the footprint when the warning starts. Only the owner can resolve it.
  function warn(b,e,id,center){
    const {windup}=BankSignals.patterns[id];
    e.floor={id,x:center.x,y:center.y,dx:Math.cos(e.yaw),dy:Math.sin(e.yaw),start:b.time,due:b.time+windup*(b.rules?.tell??1)};
    b.onCue?.('floorWarn');
  }
  function resolveFloor(b,e,hurt){
    const field=e.floor;
    if(!field||b.time<field.due)return;
    e.floor=null;
    const rule=BankSignals.patterns[field.id];
    b.swarm.floorHit={...field,start:b.time};
    b.onCue?.('floorHit');
    if(BankSignals.clearance(field,b.p.x,b.p.y)>=0)return;
    const yaw=Math.atan2(b.p.y-field.y,b.p.x-field.x);
    hurt(b,rule.power,rule.source,{dx:Math.cos(yaw),dy:Math.sin(yaw),floor:true,crown:!!e.chief.final},rule);
  }
  // Far from an open core, the bank behind the pilot sends a front back in.
  // Leave the inner approach clear. Lock its bearing before the warning appears.
  function undertow(b,e){
    const d=distance(b.p,e);
    if(d<4.25||e.floor||e.flanks)return;
    const dx=(e.x-b.p.x)/d,dy=(e.y-b.p.y)/d;
    const lines=[-2,0,2].map(side=>({
      x:b.p.x-dx*4.6-dy*side,y:b.p.y-dy*4.6+dx*side,
      dx,dy,length:d+4.6-3.35,bend:0,crown:true,returnWave:true,undertow:true
    }));
    e.flanks={lines,due:b.time+BankSignals.surge.windup*(b.rules?.tell??1),undertow:true};
    b.onCue?.('wave');
  }
  // Lock both crests across the old position, leaving both radial exits.
  function pincer(b,e,yaw){
    const lines=[1,-1].map(sign=>{
      const dx=-Math.sin(yaw)*sign,dy=Math.cos(yaw)*sign;
      return {x:b.p.x-4.8*dx,y:b.p.y-4.8*dy,dx,dy,length:9.6,bend:0,crown:!!e.chief.final,pincer:!!e.chief.final,flank:!e.chief.final};
    });
    e.flanks={lines,due:b.time+BankSignals.surge.windup*(b.rules?.tell??1)};
    b.onCue?.('wave');
  }
  // Hunter layers existing tells. Put the crests on a cross arm so the
  // diagonal exits stay open, or across a ring to leave both radial exits.
  function hunterCross(b,e,yaw,label){
    warn(b,e,'cross',b.p);
    e.floor.dx=Math.cos(yaw);e.floor.dy=Math.sin(yaw);
    e.floor.combo=label;
    pincer(b,e,yaw);
  }
  function hunterVolley(b,e){
    const f=e.floor;
    if(f.id==='cross'){
      // Orbit prediction already sent one tangent. Mirror it at the
      // predicted intersection, never retarget the pilot mid-warning.
      const [line]=e.flanks.lines;
      e.flanks.lines.push({...line,x:2*f.x-line.x,y:2*f.y-line.y,dx:-line.dx,dy:-line.dy});
      f.combo='선회 협공 · 방향 전환';
    }else{
      pincer(b,e,Math.atan2(b.p.y-e.y,b.p.x-e.x));
      f.combo=f.id==='siege'?'고리 협공 · 안팎 이탈':f.id==='burst'?'폭쇄 협공 · 뒤로 이탈':'표식 협공 · 원 밖으로';
    }
  }
  // Slo: a stopped rush cracks the escape lane. Reacquire only once,
  // after the cross resolves. Both crests then travel on fixed bearings.
  function pursuit(b,e,phase){
    if(e.pursuit==='rush'&&!e.dash){
      e.pursuit='crack';
      warn(b,e,'cross',b.p);
    }else if(e.pursuit==='crack'&&!e.floor){
      e.pursuit='closing';
      if(b.slo?.difficulty==='hard'&&!phase){
        hunterCross(b,e,e.yaw+Math.PI/4,'회전 균열 · 대각선 이탈');
      }else{
        pincer(b,e,e.yaw+Math.PI/4);
        if(phase)warn(b,e,'mark',b.p);
      }
    }else if(e.pursuit==='closing'&&!e.floor&&!e.flanks){
      e.pursuit=null;
      e.recover=.82;
    }
  }
  // One last sequence. Each beat locks a fresh target and has its own full tell.
  // Never cancel a committed rush, split slam or exposed core to start it.
  function lastStand(b,e){
    if(!e.chief.final||e.hp>e.chief.hp/4||!e.slamUsed||e.floor||e.flanks||e.lastStand===3)return false;
    if(!e.lastStand){
      e.lastStand=1;
      e.rush=false;
      e.yaw=Math.atan2(b.p.y-e.y,b.p.x-e.x);
      warn(b,e,'mark',b.p);
      pincer(b,e,e.yaw);
    }else if(e.lastStand===1){
      e.lastStand=2;
      if(b.slo?.difficulty==='hard')hunterCross(b,e,e.yaw+Math.PI/4,'최종 협공 · 대각선 이탈');
      else warn(b,e,'cross',b.p);
    }else{
      e.lastStand=3;
      e.recover=1.35;e.wait=1.65;
    }
    return true;
  }
  // Sample displacement of the pilot, not the change of bearing caused
  // by the guardian rushing past a stationary target.
  function observe(b,e){
    const p=b.p,t=b.time,track=e.trailSample??=[];
    const prev=track.at(-1);
    if(prev&&t-prev.t<.099)return;
    const x=p.x-e.x,y=p.y-e.y,d=Math.hypot(x,y);
    let arc=0,heading=0;
    if(prev&&!e.dash&&d>1.7&&prev.d>1.7){
      const vx=p.x-prev.x,vy=p.y-prev.y;
      if(Math.hypot(vx,vy)<1.4){
        arc=(x*vy-y*vx)/(d*d);
        heading=Math.atan2(vy,vx);
      }
    }
    track.push({t,x:p.x,y:p.y,d,arc,heading});
    while(track.length&&track[0].t<t-2.4)track.shift();
  }
  // Measure a sustained arc, not a single lateral dash across the line of sight.
  function orbit(track){
    const now=track.at(-1).t;
    for(const span of [1.4,2.4]){
      let turn=0,total=0;
      for(const q of track){
        if(now-q.t>span)continue;
        turn+=q.arc;total+=Math.abs(q.arc);
      }
      if(Math.abs(turn)<(span<2?.48:.64)||Math.abs(turn)<.68*total)continue;
      let first,count=0,bend=false;
      const sign=Math.sign(turn);
      for(const q of track){
        if(now-q.t>span||q.arc*sign<.018)continue;
        first??=q;
        count++;
        const heading=(q.heading-first.heading)*sign;
        if(Math.sin(heading)>.26)bend=true;
      }
      if(count>=5&&bend)return sign>0?'ccw':'cw';
    }
  }
  function readStyle(e){
    const track=e.trailSample;
    if(!track||track.length<15)return;
    let near=0,far=0;
    for(const q of track){
      if(q.d<=4)near++;
      if(q.d>=6.2)far++;
    }
    const d=track.at(-1).d;
    const direction=d>2&&orbit(track);
    if(direction)return direction;
    if(near>=track.length*.65&&d<4.6)return 'close';
    if(far>=track.length*.65&&d>5.5)return 'far';
  }
  function counterVolley(b,e){
    const style=readStyle(e);
    if(!style)return false;
    const p=b.p,d=distance(e,p),yaw=Math.atan2(p.y-e.y,p.x-e.x);
    if(style==='close'){
      warn(b,e,'burst',e);
    }else if(style==='far'){
      // The observed orbit becomes a fixed annulus. Both edges are exits.
      warn(b,e,'siege',e);
      e.floor.inner=d-2.6;e.floor.radius=d+2.6;
    }else{
      // Lead the turn by a short arc. Reverse or cut inward to evade.
      const sign=style==='ccw'?1:-1;
      const a=yaw+sign*Math.min(.85,3.6/d),dx=Math.cos(a),dy=Math.sin(a);
      const q={x:e.x+d*dx,y:e.y+d*dy};
      warn(b,e,'cross',q);
      e.floor.dx=dx;e.floor.dy=dy;
      const line={x:q.x-sign*dy*3,y:q.y+sign*dx*3,dx:sign*dy,dy:-sign*dx,
        length:9,bend:0,crown:true};
      e.flanks={lines:[line],due:b.time+BankSignals.surge.windup*(b.rules?.tell??1)};
      b.onCue?.('wave');
    }
    e.floor.counter=style;
    return true;
  }
  // Sample one sidestep per committed rush or volley, in the frozen
  // attack frame. A pass through the player never flips the remembered side.
  function readDodge(b,e){
    const start=e.dodgeStart;
    e.dodgeStart=null;
    if(!start)return;
    // Spend a prediction even on a failed read. Only a fresh sidestep
    // can renew it. A hit during the warning cannot teach a direction.
    const prev=e.habit;
    if(start.predicted)e.habit=null;
    if(b.impact?.time>=start.t)return;
    const x=b.p.x-start.x,y=b.p.y-start.y;
    const across=y*start.dx-x*start.dy;
    if(Math.abs(across)<1.6||Math.abs(across)<Math.hypot(x,y)*.6)return;
    const side=Math.sign(across);
    const repeat=prev?.side===side&&b.time-prev.t<=16;
    // Two escapes from the same attack teach a habit specific to that
    // attack. Mixed evidence applies to either wind-up.
    e.habit={side,t:b.time,count:repeat?2:1,rush:e.rush,specific:repeat&&prev.rush===e.rush};
  }
  function anticipate(b,e){
    const {dx,dy}=e.line,p=b.p,h=e.habit;
    e.dodgeStart={x:p.x,y:p.y,dx,dy,t:b.time};
    if(!h||h.count<2||b.time-h.t>16||(h.specific&&h.rush!==e.rush))return;
    const sx=-dy*h.side,sy=dx*h.side;
    // Don't close the only exit along an arena edge or a rock wall.
    for(let i=1;i<=12;i++){
      const d=i*.2;
      if(!GasDefense.escapeStep(p.x-sx*d,p.y-sy*d,b))return;
    }
    e.dodgeStart.predicted=true;
    // A rush has a longer wind-up than a volley. Offset the start so
    // the crest crosses the escape route as the boss starts moving.
    const reach=3.8+5.6*(e.attack-BankSignals.surge.windup*(b.rules?.tell??1));
    const line={x:p.x+sx*reach,y:p.y+sy*reach,dx:-sx,dy:-sy,
      length:reach-.6,bend:0,crown:!!e.chief.final,intercept:true};
    e.flanks={lines:[line],due:b.time+BankSignals.surge.windup*(b.rules?.tell??1),intercept:true};
    e.intercepts=(e.intercepts||0)+1;
    b.onCue?.('wave');
  }
  // Broker reads repeated commitments, not the direction of the next input.
  // Sample weapon releases rather than damage. A split projectile, delayed
  // echo or a missed shot behind a guard must not multiply the evidence.
  function brokerRead(b,e,style){
    const t=b.time;
    if(e.readReady>t)return;
    const key=style==='guard'?'blocks':'streak';
    const prev=e[key],gap=style==='guard'?6:2.4;
    if(!prev||prev.style!==style||t-prev.at>gap){
      e[key]={style,at:t,count:1};
    }else if(t-prev.at>=.36){
      prev.count++;prev.at=t;
    }
  }
  function brokerAttack(b,kind){
    const e=b.swarm.chief;
    if(!e||b.slo?.difficulty!=='normal')return;
    const d=distance(b.p,e);
    if(kind==='sweep'&&d<=4)brokerRead(b,e,'close');
    else if(kind==='beam'&&d>=4.5)brokerRead(b,e,'range');
    else e.streak=null;
  }
  function answerBroker(b,e,d){
    const t=b.time,p=b.p;
    if(e.pursuit||e.repeatWave||e.readReady>t)return false;
    const guard=e.blocks?.count>=2&&t-e.blocks.at<=4;
    const fire=e.streak;
    if(!guard&&!(fire?.count>=3&&t-fire.at<=2.4))return false;
    const style=guard?'guard':fire.style;
    if(!guard&&(style==='close'?d>4.1:d<4.5))return false;
    const yaw=Math.atan2(p.y-e.y,p.x-e.x);
    if(guard){
      warn(b,e,'mark',p);
      e.floor.combo='반복 방어 · 원 밖으로';
    }else if(style==='close'){
      warn(b,e,'burst',e);
      e.floor.combo='근접 견제 · 바깥으로';
    }else{
      warn(b,e,'siege',e);
      e.floor.inner=d-2.4;e.floor.radius=d+2.4;
      e.floor.combo='사격 견제 · 거리 변경';
    }
    // The crests stay tangent to the ring. Both radial exits remain open.
    if(e.chief.final)pincer(b,e,yaw);
    e.floor.response='broker-'+style;
    e.readReady=t+6;
    e.blocks=e.streak=null;
    return true;
  }
  // Evidence belongs to this boss alone. One manual guard can catch a fan.
  function guarded(b){
    const s=b.swarm,e=s.chief;
    if(!e||!(s.manualGuardUntil>b.time))return;
    if(b.slo?.difficulty==='normal'){
      if(e.blockWindow===s.manualGuardUntil)return;
      e.blockWindow=s.manualGuardUntil;
      return brokerRead(b,e,'guard');
    }
    if(b.slo?.difficulty!=='hard')return;
    const m=e.tactics??={};
    if(m.guardWindow===s.manualGuardUntil)return;
    m.guardWindow=s.manualGuardUntil;
    if(m.guardAt!=null&&b.time-m.guardAt<=16){
      m.guardDue=b.time+6;
      m.guardAt=null;
    }else m.guardAt=b.time;
  }
  function weaponHit(b,e,kind){
    if(b.slo?.difficulty!=='hard'||e!==b.swarm.chief)return;
    const m=e.tactics??={},p=b.p,d=distance(p,e);
    if(kind==='sweep'&&d<=3.6){
      m.cut={x:p.x,y:p.y,t:b.time,d};
    }else if(kind==='beam'&&d>=6){
      // Don't mistake pellets or several ticks of one beam for sustained fire.
      if(!m.fire)m.fire={since:b.time,last:b.time,hits:1};
      else if(b.time-m.fire.last>=.45){m.fire.last=b.time;m.fire.hits++}
    }
  }
  function study(b,e,d){
    const m=e.tactics;
    if(!m)return;
    const t=b.time,cut=m.cut;
    if(m.fire&&(d<5.4||t-m.fire.last>3))m.fire=null;
    if(!cut)return;
    if(t-cut.t>2.4||b.impact?.time>=cut.t){m.cut=null;return}
    const x=b.p.x-cut.x,y=b.p.y-cut.y,len=Math.hypot(x,y);
    if(len<1.9||d<4.2||d<cut.d+1.35)return;
    m.cut=null;
    if(m.exitAt!=null&&t-m.exitAt<=16){
      m.retreat={dx:x/len,dy:y/len,until:t+4};
      m.exitAt=null;
    }else m.exitAt=t;
  }
  function answerStyle(b,e,d){
    const m=e.tactics,t=b.time,p=b.p;
    if(!m||m.ready>t)return false;
    let style;
    if(m.guardDue>t){
      style='guard';
      m.guardDue=0;
      warn(b,e,'mark',p);
      e.floor.secondMark=true;
      e.floor.combo='방어 파훼 · 두 번 이동';
    }else if(m.retreat?.until>t){
      style='retreat';
      const {dx,dy}=m.retreat;
      m.retreat=null;
      warn(b,e,'trail',{x:p.x+dx*1.4,y:p.y+dy*1.4});
      Object.assign(e.floor,{dx,dy,combo:'퇴로 절단 · 옆으로'});
    }else if(m.fire?.hits>=2&&t-m.fire.since>=1.6&&d>=5.4){
      style='range';
      m.fire=null;
      // The outer front sweeps in behind the firing position. It ends at
      // the inner safe rim. Keep the outer exit in reach at blocked banks.
      const dx=(e.x-p.x)/d,dy=(e.y-p.y)/d;
      let open=true;
      for(let i=1;i<=15;i++)if(!GasDefense.escapeStep(p.x+dx*i*.2,p.y+dy*i*.2,b)){open=false;break}
      warn(b,e,'siege',e);
      e.floor.inner=d-2.4;e.floor.radius=d+(open?4.6:2.4);
      e.floor.combo=open?'사거리 압축 · 안으로':'사거리 압축 · 고리 이탈';
      const lines=[-2,0,2].map(side=>({
        x:p.x-dx*4.6-dy*side,y:p.y-dy*4.6+dx*side,
        dx,dy,bend:0,length:7,crown:!!e.chief.final,returnWave:true,undertow:true
      }));
      e.flanks={lines,due:t+BankSignals.surge.windup*(b.rules?.tell??1),undertow:true};
      b.onCue?.('wave');
    }else return false;
    e.floor.response=style;
    m.ready=t+5;
    return true;
  }
  function attack(b,e,dt,move,hurt){
    if(b.slo&&e.chief.final)observe(b,e);
    const p=b.p,d=distance(e,p),phase=e.chief.final&&e.hp<=e.chief.hp/2;
    const pressure=(b.swarm.leg??0)*.18;
    const hunter=b.slo?.difficulty==='hard';
    if(hunter)study(b,e,d);
    const repeatMark=hunter&&e.floor?.secondMark;
    // A broker with both branches evolved and at least one maxed gets
    // the second beat, but no Hunter tracking or adaptive flank prediction.
    const tide=(hunter||e.chief.chain)&&e.floor?.id==='tide';
    resolveFloor(b,e,hurt);
    if(b.mode==='lost')return;
    // Reacquire only after the ring has resolved. The second beat gets
    // the entire standard warning, including when the core just hit 25%.
    if(repeatMark&&!e.floor){
      warn(b,e,'mark',p);
      e.floor.combo='방어 파훼 · 다시 이탈';
    }
    if(tide&&!e.floor){
      warn(b,e,'cross',p);
      const a=Math.atan2(p.y-e.y,p.x-e.x)+Math.PI/4;
      e.floor.dx=Math.cos(a);e.floor.dy=Math.sin(a);
      e.floor.combo='반류 균열 · 대각선 이탈';
    }
    if(e.flanks&&b.time>=e.flanks.due){
      for(const line of e.flanks.lines)b.surges.push({...line,u:0,hit:false,bossWave:hunter});
      e.flanks=null;
      b.onCue?.('wave');
    }
    if(e.pursuit&&!e.dash)pursuit(b,e,phase);
    // A ruptured crown answers once, after the plates clear. Finish any
    // committed lane first so a dodge never turns into an unannounced hit.
    if(e.slam){
      e.slam=Math.max(0,e.slam-dt);
      if(!e.slam){
        const rule=BankSignals.slam;
        e.landedAt=b.time;b.swarm.slamHit={x:e.x,y:e.y,time:b.time};
        b.onCue?.('slamHit');
        if(d<rule.radius){
          const a=d?Math.atan2(p.y-e.y,p.x-e.x):e.yaw;
          hurt(b,38,'왕관 강타',{dx:Math.cos(a),dy:Math.sin(a),crown:true},rule);
        }
        e.recover=1.05;e.wait=1.05;
        if(b.mode==='combat'){
          warn(b,e,'tide',e);
          if(!e.tidePincer&&!e.flanks){
            e.tidePincer=true;
            pincer(b,e,Math.atan2(p.y-e.y,p.x-e.x));
          }
        }
      }
      return;
    }
    if(phase&&!e.floor&&!e.flanks&&e.lastStand!==1&&e.lastStand!==2&&e.splitAt!=null&&(!e.slamUsed||e.followSlam)&&!e.attack&&!e.dash&&b.time-e.splitAt>=.72){
      e.followSlam=false;
      e.slamUsed=true;e.recover=0;e.rush=false;
      e.slam=BankSignals.slam.windup*(b.rules?.tell??1);
      b.onCue?.('slamWarn');
      return;
    }
    if(e.recover>0){e.recover=Math.max(0,e.recover-dt);return}
    if(e.dash>0){
      const step=Math.min(dt,e.dash);
      e.x+=step*e.dx;e.y+=step*e.dy;e.dash=Math.max(0,e.dash-step);
      BankSwarm.trample(b,e);
      if(!e.rammed&&distance(e,p)<BankSignals.chiefCharge.radius){
        hurt(b,e.chief.final?30:17,'결정 돌진',e,BankSignals.chiefCharge);
        e.rammed=true;
        if(!e.chief.final)e.dash=0;
      }
      if(!e.dash){
        if(!e.chief.final&&(hunter||e.chief.chain))hunterCross(b,e,e.yaw,'결정 협공 · 대각선 이탈');
        else if(!e.chief.final)warn(b,e,'cross',p);
        else if(e.pursuit)pursuit(b,e,phase);
        else if(!phase)undertow(b,e);
        e.recover=e.chief.final?1.18:2.35;
        e.wait=e.chief.final?(phase?1.18:1.45-pressure):2.9-pressure;
        if(phase&&e.slamUsed)e.followSlam=true;
      }
      return;
    }
    if(e.attack>0){
      e.attack=Math.max(0,e.attack-dt);
      if(!e.attack){
        if(hunter)readDodge(b,e);
        if(e.rush){
          const speed=e.chief.final?9.6:9;
          e.rammed=false;e.dx=e.line.dx*speed;e.dy=e.line.dy*speed;e.dash=e.line.length/speed;
          if(b.slo&&e.chief.final)e.pursuit='rush';
          if(e.chief.final)b.onCue?.('crownRush');
        }else{
          for(const line of e.lanes)b.surges.push({...line,u:0,hit:false,bossWave:hunter});
          if(!e.chief.final){
            // The two returning crests close across the original advance.
            const lines=[-1,1].map(sign=>{
              const dx=-Math.sin(e.yaw)*sign,dy=Math.cos(e.yaw)*sign;
              return {x:p.x-5*dx,y:p.y-5*dy,dx,dy,length:10,bend:0,flank:true};
            });
            e.flanks={lines,due:b.time+BankSignals.surge.windup*(b.rules?.tell??1)};
            if(hunter){
              warn(b,e,'mark',p);
              e.floor.combo='염수 협공 · 원 밖으로';
            }
          }else if(!e.returnWave){
            if(!b.slo||!counterVolley(b,e))warn(b,e,'mark',p);
            if(hunter)hunterVolley(b,e);
          }
          else undertow(b,e);
          // The second front gets a new bearing and a full warning after
          // the first core opening. A single guard cannot cover both.
          e.repeatWave=phase&&e.slamUsed&&!e.returnWave;
          e.recover=e.chief.final?1.12:1.65;
          e.wait=e.chief.final?(phase?1.12:1.63-pressure):3.05-pressure;
          if(e.chief.final)b.onCue?.('crownWave');
        }
      }
      return;
    }
    if(e.floor||e.flanks||lastStand(b,e))return;
    if(b.slo?.difficulty==='normal'&&answerBroker(b,e,d))return;
    if(hunter&&answerStyle(b,e,d))return;
    // A sustained volley into closed plating feeds a counter. Leave existing
    // warnings and recovery windows intact and lock aim at the new tell.
    if(b.slo&&e.chief.final&&e.platingLoad>=(hunter?3:4)&&
        !e.pursuit&&!e.repeatWave&&!(e.returnReady>b.time)){
      const yaw=Math.atan2(p.y-e.y,p.x-e.x);
      e.platingLoad=0;e.returnReady=b.time+(hunter?6:10);
      if(hunter)hunterCross(b,e,yaw,'장갑 반격 · 대각선 이탈');
      else{
        warn(b,e,'mark',p);
        if(e.chief.chain)pincer(b,e,yaw);
      }
      e.floor.reflected=true;
      return;
    }
    if(b.rules?.crown&&e.hp<=e.chief.hp*.7&&!e.contractPincer){
      e.contractPincer=true;
      pincer(b,e,Math.atan2(p.y-e.y,p.x-e.x));
      return;
    }
    if(e.wait<=0&&d<(e.chief.final?11.5:9.5)){
      e.yaw=Math.atan2(p.y-e.y,p.x-e.x);
      e.returnWave=!!e.repeatWave;e.repeatWave=false;
      e.rush=e.chief.final?!e.returnWave&&e.pattern++%2===1:e.type==='quartz';
      const local=e.chief.final&&b.front?.port;
      if(local==='neve')e.rush=!e.returnWave&&e.pattern%3!==1;
      if(local==='tal')e.rush=!e.returnWave&&e.pattern%3===0;
      const angles=e.rush?[0]:local==='tal'&&!e.returnWave?
        (phase?[-1.17,-.78,-.39,0,.39,.78,1.17]:[-1,-.5,0,.5,1]):e.returnWave?[-.34,0,.34]:phase?[-.86,-.43,0,.43,.86]:[-.55,0,.55];
      e.lanes=angles.map(a=>({x:e.x,y:e.y,dx:Math.cos(e.yaw+a),dy:Math.sin(e.yaw+a),
        length:e.rush?d+(e.chief.final?2.45:2.1):Math.max(d+2.5,9),bend:0,crown:!!e.chief.final,returnWave:e.returnWave}));
      e.line=e.lanes[Math.floor(angles.length/2)];
      e.attack=BankSignals.kind(e).windup*(b.rules?.tell??1);
      if(hunter)anticipate(b,e);
      b.onCue?.(e.rush?'rush':'wave',(b.p.x-e.x)/9);
    }else if(d>3.35)move(e,p.x,p.y,d>10?3.9:2.45,dt);
  }
  return {prepare,discover,restoreCaches,update,near,cycle,take,duration,fallen,attack,guarded,brokerAttack,weaponHit,equip,toggle,isMelee,primary,secondary,names,perks};
})();
