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
  const duration=s=>s.brief?brief[s.wave]:s.leg===undefined?BankSwarm.phases[s.wave].seconds:Voyage.encounters[s.leg].seconds[s.wave];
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
    let def=chiefs[s.wave];
    const profile=s.leg===undefined?null:Voyage.encounters[s.leg];
    if(def&&profile){
      const name=def.final?['강둑의 파수꾼','빙정의 파수꾼','고압 쇄파핵','심층의 왕관'][s.leg]:def.name;
      const at=duration(s)-[16,0,49,48][s.wave];
      def={...def,name,at,type:def.final&&s.form||def.type,
        hp:Math.round(profile.hp[s.wave]*(b.rules?.hp??1)*(b.rules?.armor??1))};
    }
    if(!s.initial)s.initial=b.cabin?.primary||primary(b.kit);
    const crossed=t=>s.age>=t&&s.age-dt<t+1e-9;
    if(def&&s.chiefWave!==s.wave&&crossed(s.brief?4:def.at)){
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
    const restored=e.chief.final?Math.min(safeRecovery(b),100-b.kit.shield):0;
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
      return {x:b.p.x-4.8*dx,y:b.p.y-4.8*dy,dx,dy,length:9.6,bend:0,crown:true,pincer:true};
    });
    e.flanks={lines,due:b.time+BankSignals.surge.windup*(b.rules?.tell??1)};
    b.onCue?.('wave');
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
      warn(b,e,'cross',b.p);
    }else{
      e.lastStand=3;
      e.recover=1.35;e.wait=1.65;
    }
    return true;
  }
  function attack(b,e,dt,move,hurt){
    const p=b.p,d=distance(e,p),phase=e.chief.final&&e.hp<=e.chief.hp/2;
    const pressure=(b.swarm.leg??0)*.18;
    resolveFloor(b,e,hurt);
    if(b.mode==='lost')return;
    if(e.flanks&&b.time>=e.flanks.due){
      for(const line of e.flanks.lines)b.surges.push({...line,u:0,hit:false});
      e.flanks=null;
      b.onCue?.('wave');
    }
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
        if(!e.chief.final)warn(b,e,'cross',p);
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
        if(e.rush){
          const speed=e.chief.final?9.6:9;
          e.rammed=false;e.dx=e.line.dx*speed;e.dy=e.line.dy*speed;e.dash=e.line.length/speed;
          if(e.chief.final)b.onCue?.('crownRush');
        }else{
          for(const line of e.lanes)b.surges.push({...line,u:0,hit:false});
          if(!e.chief.final){
            // The two returning crests close across the original advance.
            const lines=[-1,1].map(sign=>{
              const dx=-Math.sin(e.yaw)*sign,dy=Math.cos(e.yaw)*sign;
              return {x:p.x-5*dx,y:p.y-5*dy,dx,dy,length:10,bend:0,flank:true};
            });
            e.flanks={lines,due:b.time+BankSignals.surge.windup*(b.rules?.tell??1)};
          }else if(!e.returnWave)warn(b,e,'mark',p);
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
    if(b.rules?.crown&&e.hp<=e.chief.hp*.7&&!e.contractPincer){
      e.contractPincer=true;
      pincer(b,e,Math.atan2(p.y-e.y,p.x-e.x));
      return;
    }
    if(e.wait<=0&&d<(e.chief.final?11.5:9.5)){
      e.yaw=Math.atan2(p.y-e.y,p.x-e.x);
      e.returnWave=!!e.repeatWave;e.repeatWave=false;
      e.rush=e.chief.final?!e.returnWave&&e.pattern++%2===1:e.type==='quartz';
      const angles=e.rush?[0]:e.returnWave?[-.34,0,.34]:phase?[-.86,-.43,0,.43,.86]:[-.55,0,.55];
      e.lanes=angles.map(a=>({x:e.x,y:e.y,dx:Math.cos(e.yaw+a),dy:Math.sin(e.yaw+a),
        length:e.rush?d+(e.chief.final?2.45:2.1):Math.max(d+2.5,9),bend:0,crown:!!e.chief.final,returnWave:e.returnWave}));
      e.line=e.lanes[Math.floor(angles.length/2)];
      e.attack=BankSignals.kind(e).windup*(b.rules?.tell??1);
      b.onCue?.(e.rush?'rush':'wave',(b.p.x-e.x)/9);
    }else if(d>3.35)move(e,p.x,p.y,d>10?3.9:2.45,dt);
  }
  return {prepare,discover,restoreCaches,update,near,cycle,take,duration,fallen,attack,equip,toggle,isMelee,primary,secondary,names,perks};
})();
