// A character owns their signature and trait. Cross-training grants only the trait.
// One timeline for the grip, body, contact frames and outgoing pulses.
// Hammer keys: phase, centre of both gloves (forward, right, height), yaw, pitch.
// Pulse groups: seconds after input, offsets from the pilot's forward axis.
const CrewStroke=(()=>{
  const guard=[.422,.055,1.145,-.34,.72];
  const set={
    rush:{name:'허리 횡베기',shot:'부채꼴 3발',duration:.97,contacts:[.46],step:.33,release:.70,cycle:1.34,
      keys:[[.18,.32,.36,1.23,1.38,.17],[.29,.28,.44,1.21,1.94,.05],[.46,.75,.05,1,.08,-.12],[.64,.36,-.37,.94,-1.74,-.08],[.75,.28,-.36,1.09,-1.98,.13],[.88,.4,-.1,1.26,-.7,.44]],
      fire:[[0,-.25,0,.25]],speed:29,limit:2,kick:1.29,cant:-.45},
    gun:{name:'직선 찌르기',shot:'장거리 단발',duration:.78,contacts:[.415],step:.29,cycle:1.29,release:.65,
      keys:[[.18,.286,.18,1.27,.08,.05],[.27,.24,.2,1.21,.12,-.03],[.415,.89,.01,1.07,0,-.09],[.53,.81,.01,1.07,0,-.09],[.73,.35,.17,1.14,.12,-.03]],
      fire:[[0,0]],speed:54,limit:8,kick:.72,cant:.055},
    bot:{name:'좌우 두 번 찍기',shot:'3연속 점사',duration:1.25,contacts:[.34,.69],step:.18,
      keys:[[.17,.33,.23,1.55,.87,1.08],[.34,.71,.17,.81,.37,-.39],[.395,.61,.15,.83,.32,-.33],[.54,.409,-.14,1.58,-.8,1.29],[.69,.7,-.14,.82,-.36,-.39],[.76,.62,-.12,.9,-.28,-.29],[.9,.43,.014,1.1,-.15,.39]],
      fire:[[0,0],[.087,0],[.174,0]],speed:27,limit:2,kick:.57,cant:-.13},
    matter:{name:'아래에서 올려치기',shot:'양옆 2발 후 중앙 1발',duration:1.0,contacts:[.43],step:.23,release:.79,
      keys:[[.18,.32,.36,.93,1.37,-.23],[.31,.43,.35,.78,1.07,-.31],[.43,.76,.08,.94,.08,-.18],[.58,.49,-.18,1.69,-.53,1.21],[.69,.36,-.18,1.72,-.64,1.52],[.82,.41,-.12,1.49,-.5,1.14]],
      fire:[[0,-.19,.19],[.14,0]],speed:24,limit:2,kick:.78,cant:.32},
    well:{name:'역방향 회전 휘두르기',shot:'응축 후 중량탄',duration:1.02,contacts:[.60],step:.24,cycle:1.38,release:.76,
      keys:[[.2,.4,-.18,1.43,-.99,.85],[.39,.26,-.39,1.22,-1.94,.32],[.49,.4,-.38,1.08,-1.36,.05],[.60,.77,-.04,.91,-.04,-.2],[.76,.32,.4,1.17,1.67,.17],[.84,.31,.32,1.35,1.66,.56]],
      fire:[[.215,0]],speed:15,limit:6,kick:1.58,cant:-.2},
    life:{name:'낮은 대각선 쓸기',shot:'좌우 교차 사격',duration:1.11,contacts:[.51],step:.28,
      keys:[[.2,.38,-.28,1.49,-1.35,.62],[.35,.38,-.34,1.37,-1.64,.32],[.51,.7,-.06,.83,-.13,-.36],[.615,.61,.2,.83,.68,-.36],[.73,.4,.36,.9,1.28,-.23],[.86,.39,.28,1.11,.63,.22]],
      fire:[[0,-.165],[.135,.165]],speed:24,limit:3,kick:.81,cant:.42},
    wall:{name:'양손 수직 내려찍기',shot:'넓은 5발 제압',duration:1.26,contacts:[.597],step:.12,release:.78,volleyRecovery:.11,
      keys:[[.21,.38,.026,1.54,-.14,1.28],[.37,.24,0,1.81,0,2.05],[.464,.28,0,1.81,0,2.02],[.53,.54,0,1.55,0,1.17],[.597,.73,0,.79,0,-.41],[.66,.66,0,.88,0,-.29],[.78,.58,0,.78,0,-.32],[.89,.45,.03,.96,-.2,.13]],
      fire:[[0,-.42,-.21,0,.21,.42]],speed:20,limit:1,kick:1.66,cant:-.04},
    time:{name:'교차 2단 베기',shot:'시간차 2연사',duration:1.14,contacts:[.335,.675],step:.22,release:.84,
      keys:[[.156,.33,.37,1.5,1.57,.64],[.335,.72,.08,1,.08,-.18],[.47,.37,-.35,.89,-1.68,-.22],[.55,.32,-.37,.91,-1.81,-.22],[.675,.75,0,1.16,0,.04],[.8,.32,.37,1.52,1.41,.62],[.91,.39,.15,1.28,.45,.65]],
      fire:[[0,0],[.235,0]],speed:33,limit:3,kick:.94,cant:.21}
  };
  for(const style of Object.values(set))style.keys=[[0,...guard],...style.keys,[1,...guard]];
  function swing(id,t){
    const style=set[id],keys=style.keys;
    const grip=Surveyor.sampleGrip(keys,t);
    const lead=Surveyor.sampleGrip(keys,Math.min(1,t+.052));
    const drive=Math.max(...style.contacts.map(x=>Math.exp(-((t-x)**2)/.012)));
    const plant=Math.min(1,t/.28,(1-t)/.22);
    const hip=Math.max(-1,Math.min(1,lead[3]*.54));
    const low=Math.max(0,1.15-grip[2]);
    const high=Math.max(0,grip[2]-1.21);
    return {grip,hip,turn:grip[3]*.44,drive,low,high,step:style.step,
      plant:plant*plant*(3-2*plant)};
  }
  return {set,swing};
})();

const FieldCrew=(()=>{
  const roster={
    rush:['라온','선봉대원','#ff9361','돌파','전방 5 m를 돌파하며 경로의 적을 벤다.',7,'근접 재사용 시간 10% 단축','돌파 끝에 반경 3 m 충격파','뒤로 물러날 길은 내가 열게.','shear'],
    gun:['시온','사격 전문가','#ffe494','삼중 관통','전지 3개로 정면에 관통 광선 3회 연속 방출.',9,'원거리 5회 발사마다 전지 1개 환급','관통 광선 3회 → 5회','셋을 셀 테니, 사선만 비워 줘.','snap'],
    bot:['모라','로봇공학자','#73dcff','쌍성 편대','드론 두 기가 6초간 전방을 요격한다. 보스는 핵 노출 중에만 공격한다.',14,'자원 3개 회수마다 전지 1개 충전','요격 드론 2기 → 3기','둘 다 이름이 있어. 부품 번호로 부르지 마.','primed'],
    matter:['이솔','물질공학자','#81fff0','상전이','마지막 처치가 석영이면 결정 폭발, 그 외에는 서리 지대를 만든다.',10,'공격에 살아남은 일반 적을 1초간 둔화','서리와 결정 폭발 동시 발동','저 결정, 단면을 좀 볼 수 있을까?','ripple'],
    well:['베가','중력 연구원','#cca0ff','인력 우물','전방에 2초간 작은 적을 끌어모은 뒤 중심을 붕괴시킨다.',12,'회수 자석 반경 1.5 m 증가','인력 범위 5 m → 7 m','흩어져 있으면 세기가 힘들거든.','resonate'],
    life:['나리','생명공학자','#a5f284','생명 고리','최대 4체 · 2체당 보호막 +1(최대 2). 피격 후 2초간 기술 회복 중단.',14,'35마리 직접 격파마다 내구도 1 회복','연결 대상 4체 → 6체','유리병 안에서도 저 빛은 계속 맥박을 쳤어.','chime'],
    wall:['테오','방어 전문가','#ffbd62','반발 장벽','보호막이 흡수한 피해를 모아 방출한다. 충전량에 따라 범위와 위력이 커진다. 지면 피격 시 충전 6을 써서 피해 6을 줄인다.',10,'순간 방어 성공 시 보호막 1 회복','방출할 때 충전량의 15%를 보호막으로 환원','난 제일 마지막에 나갈 거야.','parry'],
    time:['루미','시공간 연구원','#ffa8d7','시간 잔상','분홍 선이 모일 때 범위 안의 적을 맞히면 최대 3명을 벤다. 첫 적중 지점 주변 4.25m의 일반 적도 0.8초간 멈춘다.',12,'5마리 직접 격파마다 전용 기술 대기 0.6초 단축','잔상 지속 4초 → 6초','방금 지나간 나한테도 인사해 줘.','recall']
  };
  const ids=Object.keys(roster);
  // Main discipline only. Minor training still grants the listed trait.
  const ranks={rush:[3,1],gun:[1,3],bot:[1,2],matter:[2,1],well:[1,2],life:[2,2],wall:[2,1],time:[2,2]};
  const basic={
    rush:'쇄도 · 전방으로 넓게 갈라지는 균열',
    gun:'직렬 관통 · 적 뒤로 6.8 m 추가 관통',
    bot:'교차 지원 · 전방의 이웃을 감속, 3타째 드론 추격',
    matter:'상변화 · 석영은 파편, 나머지는 서리',
    well:'압축 · 주변을 모으고 중심부 추가 타격',
    life:'뿌리 연결 · 이웃 하나의 이동 속도 감소',
    wall:'방패 밀기 · 앞줄의 작은 적을 밀어냄',
    time:'초침 · 0.43초 뒤 같은 자리에 추가 타격'
  };
  const reduction=[0,0,7,18];
  function tempo(c,melee){
    const skill=roster[c?.major]?.proficiency;
    return skill?1-reduction[melee?skill.melee:skill.ranged]/100:1;
  }
  for(const id of ids){
    const [name,role,color,skill,desc,cd,trait,mastery,line,sound]=roster[id];
    const trim=color.slice(1).match(/../g).map(hex=>parseInt(hex,16));
    const [melee,ranged]=ranks[id];
    roster[id]={basic:basic[id],proficiency:{melee,ranged},id,name,role,color,trim,skill,desc,cd,trait,mastery,line,sound};
  }
  const pair=(major,minor)=>({major,minor});
  function equip(b,choice){
    if(!b.swarm||b.practice||b.mode!=='ready')return false;
    const major=ids.includes(choice?.major)?choice.major:'rush';
    const minor=ids.includes(choice?.minor)&&choice.minor!==major?choice.minor:major==='gun'?'rush':'gun';
    if(b.stationRoster&&(!b.stationRoster.includes(major)||!b.stationRoster.includes(minor)))return false;
    b.swarm.crew={major,minor,ready:0,charge:0,kills:0,shots:0,units:0,last:'brine',marks:[]};
    return true;
  }
  const has=(c,id)=>c?.major===id||c?.minor===id;
  function healWait(b){
    return b.swarm?.crew?.major==='life'&&b.impact?Math.max(0,(b.slo?1.4:2)-(b.time-b.impact.time)):0;
  }
  function heal(b,n){
    // Nari has to break contact to restart biological shield transfer.
    if(healWait(b)>0)return 0;
    const before=b.kit.shield;
    b.kit.shield=Math.min(100,before+n);
    return b.kit.shield-before;
  }
  const cell=b=>{b.kit.ammo=Math.min(b.supply.capacity,b.kit.ammo+1)};
  function defeat(b,e){
    const c=b.swarm.crew;
    c.last=e.type;
    c.kills++;
    if(has(c,'life')&&c.kills%35===0)b.kit.durability=Math.min(100,b.kit.durability+1);
    if(has(c,'time')&&c.kills%5===0)c.ready=Math.max(b.time,c.ready-.6);
  }
  function pickup(b,n){
    const c=b.swarm.crew;
    if(has(c,'bot')){
      c.units+=n;
      while(c.units>=3){cell(b);c.units-=3}
    }
  }
  const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
  const xy=(p,yaw,d)=>({x:p.x+d*Math.cos(yaw),y:p.y+d*Math.sin(yaw)});
  const targets=(b,p,r)=>b.enemies.filter(e=>e.hp>0&&dist(p,e)<=r&&BankSwarm.linked(b,p,e))
    .sort((a,d)=>dist(a,p)-dist(d,p));
  function ahead(b,p,yaw,length,walk){
    let end=p;
    for(let i=1;i<=length*8;i++){
      const q=xy(p,yaw,i/8);
      if(!walk(q.x,q.y)||!BankSwarm.linked(b,p,q))break;
      end=q;
    }
    return {x:end.x,y:end.y};
  }
  // Freeze the blade path at cast time. Targets are sampled again on each
  // beat, so neither a marked enemy nor a turn can steer the afterimage.
  function bladeLane(b,p,yaw,walk){
    return {length:dist(p,ahead(b,p,yaw,4.5,walk)),width:1.15,window:.38,at:b.time+.64,armed:false};
  }
  function inLane(b,a,e){
    const x=e.x-a.p.x,y=e.y-a.p.y,dx=Math.cos(a.yaw),dy=Math.sin(a.yaw);
    const d=x*dx+y*dy;
    return d>0&&d<=a.lane.length&&Math.abs(x*dy-y*dx)<=a.lane.width&&BankSwarm.linked(b,a.p,e);
  }
  // Slo movement traits share the regular warning geometry. Never retarget
  // a committed attack or assign hurt immunity to a character.
  function breach(b,move){
    const c=b.swarm?.crew;
    if(c?.major!=='rush'||move.exposed)return;
    const tier=b.slo?.difficulty??b.rules?.tier;
    if(!b.slo&&(!(b.swarm.leg>0)||!tier||tier==='easy'))return;
    move.exposed=true;
    // Measure separate committed advances, never frames or enemies hit.
    // Taking the first unblocked hit consumes the penalty, not the repeat window.
    if(tier==='hard'){
      c.overextended=c.driveReady>b.time;
      c.driveReady=b.time+2.4;
      if(c.overextended){
        // The thruster cannot trigger a shield break or spend the emergency cell.
        if(b.kit.shield>=2)b.kit.shield--;
        c.exposedUntil=b.time+1.25;
        return;
      }
    }
    c.exposedUntil=b.time+.85;
  }
  // Count support systems, not individual drones or volleys. A formation
  // change during the ultimate doesn't open another power channel.
  const droneCosts={easy:[0,2,4],normal:[2,6,10],hard:[3,7,11]};
  function supportCount(b){
    const c=b.swarm?.crew,t=b.time;
    if(c?.major!=='bot')return 0;
    const escort=c.active?.id==='bot'&&t<c.active.start+c.active.duration;
    return Number(escort)+Number(c.arts?.second?.until>t)+Number(c.arts?.ult?.until>t);
  }
  const missionTier=b=>b.slo?.difficulty??(b.swarm?.leg>0?b.rules?.tier:null);
  function droneLoad(b){
    return droneCosts[missionTier(b)]?.[supportCount(b)-1]??0;
  }
  function sampleCharge(b){
    return missionTier(b)==='normal'?Math.max(0,1-.5*supportCount(b)):1;
  }
  function railKick(b,yaw){
    const tuned=b.stationWeapons?.gun?.[1]===3;
    if(b.swarm.chief&&(b.slo?.difficulty==='hard'||tuned&&b.slo?.difficulty==='normal'))
      b.swarm.crew.railStep={yaw,until:b.time+1.4};
  }
  // Clear the current guardian's chain only after a successful escape.
  // A fresh shield pulse still obeys the pilot's recovery restrictions.
  function ventShield(b,e,amount){
    if(!b.slo||!(e.overloadUntil>b.time))return false;
    e.overloadUntil=b.time;e.overload=0;
    heal(b,amount);
    return true;
  }
  function escapeCombo(b,input){
    const s=b.swarm,c=s?.crew,e=s?.chief,t=b.time;
    if(!c||!e||b.mode!=='combat'||(!input.forward&&!input.side)||s.personal?.finish||c.arts?.returning)return 1;
    const f=e.floor,hunter=b.slo?.difficulty==='hard';
    if(c.major==='gun'&&(hunter||b.slo?.difficulty==='normal')){
      const tuned=b.stationWeapons?.gun?.[1]===3;
      const shot=c.railStep;
      if(shot?.until>t&&!(c.slideReady>t)&&!c.arts?.step&&!(c.arts?.snapUntil>t)){
        const yaw=b.g.yaw+Math.atan2(input.side,input.forward);
        if(Math.cos(yaw-shot.yaw)<.5){
          const q=xy(b.p,yaw,.55);
          if(GasDefense.escapeStep(q.x,q.y,b)&&BankSwarm.linked(b,b.p,q)){
            c.railStep=null;c.slideReady=t+2.6;c.slideUntil=t+.52;
            c.marks.push({type:'railStep',x:b.p.x,y:b.p.y,yaw,t,life:.58});
            // A single hit opens the chain timer but adds no overload.
            // Sliding can reset that timer. Only banked load restores charge.
            const vent=ventShield(b,e,e.overload>0?(tuned?7:6):0);
            s.notice={trait:true,text:vent?'반동 활주 · 과부하 해제':'반동 활주 · 사선 이탈',until:t+.86};
            b.onGear?.('recall');
          }
        }
      }
      return c.slideUntil>t?1+.65*Math.min(1,(c.slideUntil-t)/.2):1;
    }
    if(c.major==='life'){
      const trapped=hunter&&b.enemies.some(o=>o.small&&o.hp>0&&o.attack>0&&dist(b.p,o)<2.1);
      if((f||e.flanks||e.slam||hunter&&e.rush&&e.attack>0||trapped)&&!(c.sproutReady>t)){
        const host=b.enemies.find(o=>o.hp>0&&o.infectedUntil>t&&dist(b.p,o)<=8&&BankSwarm.linked(b,b.p,o));
        if(host||c.linkUntil>t||hunter&&c.sporeUntil>t){
          c.sproutReady=t+4;c.bloomUntil=t+1.9;c.shell=true;
          // Shed the guardian's charge with the spore shell. Biological
          // recovery still needs Nari to break contact for 1.4 seconds.
          const vent=ventShield(b,e,8);
          if(hunter){
            c.sporeUntil=0;
            c.marks.push({type:'sporeBurst',x:b.p.x,y:b.p.y,t,life:.72});
            for(const o of b.enemies){
              if(!o.small||o.hp<=0||dist(b.p,o)>3.4||!BankSwarm.linked(b,b.p,o))continue;
              o.shove={dir:Math.atan2(o.y-b.p.y,o.x-b.p.x),length:2.1,time:t};
            }
          }
          const origin=host||b.p;
          c.marks.push({type:'siphon',x:b.p.x,y:b.p.y,tx:origin.x,ty:origin.y,t,life:.46});
          s.notice={trait:true,text:vent?'포자 탈피 · 과부하 해제':'포자 탈피 · 가속과 쇄파 차단',until:t+1.3};
          b.onGear?.('chime');
        }
      }
      return c.bloomUntil>t?(hunter&&c.bloomUntil-t>1.38?1.6:1.32):1;
    }
    if(c.major!=='time'||!(c.traceUntil>t)||c.stepReady>t)return 1;
    const charge=e.rush&&e.line&&e.attack>0;
    const imminent=left=>left>0&&left<=.32;
    if(!(f&&imminent(f.due-t)&&BankSignals.clearance(f,b.p.x,b.p.y)<0||
      imminent(e.slam)&&dist(e,b.p)<BankSignals.slam.radius||
      charge&&imminent(e.attack)&&BankSignals.chargeClearance(e,b.p.x,b.p.y)<0))return 1;
    // Blink only along the requested direction, stopping at the first
    // safe patch. A blocked path doesn't spend the stored echo.
    const yaw=b.g.yaw+Math.atan2(input.side,input.forward);
    for(let i=1;i<=25;i++){
      const q=xy(b.p,yaw,i*.12);
      if(!GasDefense.escapeStep(q.x,q.y,b)||!BankSwarm.linked(b,b.p,q))break;
      if(f&&BankSignals.clearance(f,q.x,q.y)<.36||
        e.slam>0&&dist(e,q)<BankSignals.slam.radius+.36||
        (charge||e.rush&&e.line&&e.dash&&!e.rammed)&&BankSignals.chargeClearance(e,q.x,q.y)<.36)continue;
      c.marks.push({type:'waveLock',x:b.p.x,y:b.p.y,r:1.4,t,life:.4});
      c.marks.push({type:'slash',x:b.p.x,y:b.p.y,tx:q.x,ty:q.y,yaw,t,life:.32});
      b.p.x=q.x;b.p.y=q.y;
      c.traceUntil=0;c.stepReady=t+3;
      const vent=b.slo?.difficulty!=='easy'&&ventShield(b,e,8);
      s.notice={trait:true,text:vent?'잔상 도약 · 과부하 해제':'잔상 도약 · 위험 구역 이탈',until:t+1};
      b.onGear?.('recall');
      break;
    }
    return 1;
  }
  // A returned disc and both echoes of one finisher share one shield pulse.
  function refraction(b,amount){
    const c=b.swarm.crew;
    if(b.slo||b.swarm.leg>0)c.traceUntil=b.time+4;
    if(c.echoReady>b.time)return;
    const gain=heal(b,amount);
    if(!gain)return;
    c.echoReady=b.time+2.8;
    b.swarm.notice={echo:true,text:'잔상 회수 · 보호막 +'+gain,until:b.time+1};
    b.onGear?.('echo');
  }
  function syncBlade(b,e){
    const a=b.swarm.crew.active,l=a?.lane;
    if(!l||l.armed||b.time<l.at-l.window||b.time>l.at||l.at>=a.start+a.duration||!inLane(b,a,e))return;
    l.armed=true;
  }
  function stopTime(b,e,beat,nearby=false){
    // Resolve only after damage was confirmed. Never erase an independent
    // hazard, a committed dash, or a scripted boss sequence.
    const t=b.time;
    if(e.dash>0||e.slam||e.floor||e.flanks||e.release>0||e.throwMove||e.suspended||
       e.resistUntil>t||e.timeLock?.until>t||e.chief?.final&&(e.rush||e.returnWave))return;
    const alive=e.hp>0,casting=e.attack>0;
    if(!alive&&!e.small)return;
    const duration=alive?(e.chief?(e.chief.final?.4:.55):.8):.52;
    const lock={start:t,until:t+duration,attack:e.attack||0,nearby};
    if(alive){
      e.timeLock=lock;
      delete e.shove;delete e.repulse;
      if(e.chief)e.resistUntil=t+(e.chief.final?7:4);
      if(casting){
        e.attack=0;e.gather=0;e.line=e.lanes=e.mark=null;e.rush=false;
        e.wait=Math.max(e.wait||0,.4);
        if(b.swarm.personal)b.swarm.personal.interruptAt=t;
        beat.interrupted++;
      }
      beat.stopped++;
    }else{
      // A one-HP swarm body already counted as a kill. Hold just its
      // falling model, without occupying a spawn slot or awarding two kills.
      const body=b.swarm.falling.at(-1);
      if(!body||body.t0!==t||body.seed!==e.seed)return;
      body.timeLock=lock;body.t0=lock.until;
      beat.held++;
    }
    b.swarm.crew.marks.push({type:'lock',t,life:duration+.19,duration,x:e.x,y:e.y,seed:e.seed,nearby,fallen:!alive,
      scale:e.chief?(e.scale||1)*1.18:e.small?.65:1,interrupted:casting&&alive});
  }
  function cast(b,walk){
    if(b.swarm?.personal?.finish)return false;
    const c=b.swarm?.crew;
    if(!c||b.mode!=='combat'||b.time<c.ready||c.active||c.arts?.motion)return false;
    const id=c.major,d=roster[id],master=!!b.swarm.run?.picks.includes('master');
    const yaw=b.g.facing,p={x:b.p.x,y:b.p.y};
    if(id==='gun'){
      if(b.kit.ammo<3){b.swarm.notice={text:'삼중 관통 · 전지 3개 필요',until:b.time+1.5};return false}
      b.kit.ammo-=3;
    }
    const end=['rush','well','matter'].includes(id)?ahead(b,p,yaw,id==='rush'?5:3.5,walk):p;
    const duration={rush:.24,gun:master?.72:.46,bot:6,matter:2.6,well:2,life:.64,wall:.62,time:master?6:4}[id];
    c.active={id,start:b.time,p,yaw,end,duration,next:0,ticks:0,master,material:id==='matter'&&c.arts?.second?.material||c.last,charge:c.charge};
    if(id==='time')c.active.lane=bladeLane(b,p,yaw,walk);
    c.ready=b.time+d.cd;c.charge=0;
    CrewArts.onPrimary(b);
    b.onGear?.(d.sound);
    return true;
  }
  function orbit(b,a,i){
    // Keep a visibly separated wing on each side of the fixed oblique camera.
    if(!i&&b.swarm.crew.arts?.second?.p)return b.swarm.crew.arts.second.p;
    const phase=(b.time-a.start)*2.1+i*Math.PI;
    const q=i===2?{x:b.p.x,y:b.p.y+1.55}:
      {x:b.p.x+(i?1:-1)*(1.56+.24*Math.sin(phase)),y:b.p.y+.48*Math.cos(phase)};
    return BankSwarm.linked(b,b.p,q)?q:{x:b.p.x,y:b.p.y};
  }
  function update(b,dt,walk){
    const c=b.swarm.crew,a=c.active,t=b.time;
    if(c.marks.length)c.marks=c.marks.filter(m=>t-m.t<m.life);
    CrewArts.update(b,dt,walk);
    if(!a)return;
    const {id,p,yaw,end,duration,master}=a,age=t-a.start,done=age>=duration;
    const spec=b.swarm.run?.picks.includes('specialize');
    const mark=(type,from,to,r=0,life=.36)=>c.marks.push({type,x:from.x,y:from.y,tx:to.x,ty:to.y,r,t,life});
    const hit=(from,e,power=1)=>{
      if(!e.hp||!BankSwarm.linked(b,from,e))return false;
      return BankSwarm.skillHit(b,from,e,power);
    };
    function burst(o,r,power,type){
      mark(type,o,o,r,.53);
      for(const e of targets(b,o,r))hit(o,e,power);
    }
    if(id==='rush'){
      const u=Math.min(1,age/duration),q=xy(p,yaw,dist(p,end)*u*(2-u));
      if(walk(q.x,q.y)&&BankSwarm.linked(b,b.p,q)){b.p.x=q.x;b.p.y=q.y}
      if(!a.ticks++)mark('slash',p,end,0,.48);
      if(dist(p,b.p)>.5)breach(b,a);
      for(const e of targets(b,b.p,1.64))if(e.cutAt!==a.start){e.cutAt=a.start;if(hit(b.p,e,2)&&spec)a.cuts=(a.cuts||0)+1}
      if(done&&master)burst(b.p,3,2,'ring');
      if(done&&a.cuts>=2)c.ready=Math.max(t,c.ready-2);
    }else if(id==='gun'&&age>=a.next&&a.ticks<(master?5:3)){
      a.ticks++;a.next+=.138;
      // Each pulse leaves the current stance, even during a strafe or turn.
      const p=b.p,yaw=b.g.facing;
      const far=xy(p,yaw,14),point=o=>[o.x,o.y,PlanetSurface.height(o.x,o.y)+.72];
      const [x,y]=GasDefense.coverEnd(point(p),point(far),b.cabin);
      mark('ray',p,{x,y},0,.18);
      if(a.ticks===(master?5:3)&&dist(p,{x,y})>.55)railKick(b,yaw);
      const arts=c.arts;
      if(a.ticks===1&&arts?.hammerSpot){
        const spot=arts.hammerSpot;
        if(BankSwarm.linked(b,p,spot))CrewArts.extend(b,spot,yaw);
        arts.hammerSpot=null;
      }
      let hits=0;
      for(const e of targets(b,p,dist(p,{x,y}))){
        const dx=e.x-p.x,dy=e.y-p.y;
        if(dx*Math.cos(yaw)+dy*Math.sin(yaw)>=0&&Math.abs(dy*Math.cos(yaw)-dx*Math.sin(yaw))<.86&&hit(p,e,2))hits++;
      }
      if(hits>=2)CrewArts.credit(b,true);
      if(spec&&hits>=2&&!a.refunded){cell(b);cell(b);a.refunded=true}
    }else if(id==='bot'&&age>=a.next){
      a.next+=spec?1.3:1.82;
      const chosen=new Set();
      for(let i=0;i<(master?3:2);i++){
        const o=orbit(b,a,i);
        // The escort protects the pilot's forward half. Use a beacon for the rear.
        const e=targets(b,o,5.8).find(e=>(!e.chief||e.recover>0)&&!chosen.has(e)&&
          (e.x-b.p.x)*Math.cos(b.g.facing)+(e.y-b.p.y)*Math.sin(b.g.facing)>=0&&BankSwarm.linked(b,b.p,e));
        if(e){chosen.add(e);CrewArts.wing(b,o,e);hit(o,e)}
      }
    }else if(id==='matter'){
      const stone=master||a.material==='quartz';
      if(!a.ticks++){
        if(stone&&targets(b,end,1.8).length)CrewArts.credit(b,true);
        burst(end,stone?4.8:3.2,stone?3:1,stone?'shards':'ring');
        if(spec)CrewArts.shatter(b,end);
      }
      if(!stone||master){
        for(const e of targets(b,end,4.2))if(!e.chief)e.frostUntil=Math.max(e.frostUntil||0,t+.35);
      }else c.active=null;
    }else if(id==='well'){
      for(const e of targets(b,end,master?7:5)){
        if(!e.small||e.attack||e.dash)continue;
        const q=xy(e,Math.atan2(end.y-e.y,end.x-e.x),Math.min(dist(e,end),dt*4.9));
        if(walk(q.x,q.y)){e.x=q.x;e.y=q.y}
      }
      if(done){burst(end,3.35,3,'ring');CrewArts.collapse(b,end)}
    }else if(id==='life'&&!a.ticks++){
      mark('ring',p,p,5.5);
      const ext=c.arts?.extension;
      const list=targets(b,p,5.5),extra=ext&&b.enemies.find(e=>e.hp>0&&e.fieldId===ext.target&&dist(e,p)<=10&&BankSwarm.linked(b,p,e));
      if(extra&&!list.includes(extra))list.unshift(extra);
      c.arts.extension=null;
      let hits=0;
      for(const e of list.slice(0,master?6:4)){
        mark('siphon',p,e,0,.55);if(hit(p,e))hits++
      }
      if(b.slo&&hits)c.linkUntil=t+4;
      heal(b,(b.slo?2:1)*Math.min(2,Math.floor(hits/2))+(spec&&hits>=3?1:0));
      if(hits>=3)CrewArts.credit(b,true);
    }else if(id==='wall'&&!a.ticks++){
      burst(p,3+a.charge*.18,1+Math.floor(a.charge/7),'barrier');
      if(master)heal(b,Math.floor(a.charge*.15));
      if(spec)c.charge=Math.min(20,c.charge+6);
    }else if(id==='time'){
      a.next=spec?.72:1;
      const l=a.lane??=bladeLane(b,p,yaw,walk);
      if(l.at<a.start+duration&&t>=l.at-l.window){
        const foes=b.enemies.filter(e=>e.hp>0&&inLane(b,a,e));
        for(const e of foes)if(!e.chief)e.frostUntil=Math.max(e.frostUntil||0,t+.15);
        if(t+1e-8>=l.at){
          const tip=xy(p,yaw,l.length);
          const beat={type:'beat',x:p.x,y:p.y,tx:tip.x,ty:tip.y,yaw,hits:0,armed:l.armed,t,life:.34,
            stopped:0,interrupted:0,held:0,splash:0,splashInterrupts:0};
          const struck=[];
          for(const e of foes.sort((x,y)=>dist(p,x)-dist(p,y))){
            if(!hit(p,e,l.armed?2:1))continue;
            if(l.armed){struck.push(e);stopTime(b,e,beat)}
            e.echoHit=t;
            if(++beat.hits===(l.armed?3:1))break;
          }
          if(struck.length){
            // One pulse at first contact, even on a lethal hit. Never chain
            // off secondary victims or let a near miss interrupt a boss.
            if(b.slo||b.swarm.leg>0)refraction(b,8);
            const origin=struck[0],r=4.25;
            const {stopped,interrupted}=beat;
            c.marks.push({type:'waveLock',x:origin.x,y:origin.y,r,t,life:.56});
            for(const e of targets(b,origin,r)){
              if(!e.chief&&!struck.includes(e))stopTime(b,e,beat,true);
            }
            beat.splash=beat.stopped-stopped;
            beat.splashInterrupts=beat.interrupted-interrupted;
          }
          c.marks.push(beat);
          if(beat.hits){
            if(l.armed)CrewArts.credit(b,true);
            b.onCue?.(beat.stopped||beat.held?'timeLock':'echoBreak');
          }else b.onGear?.('echo');
          l.last=l.at;l.armed=false;
          do l.at+=a.next;while(l.at<=t);
        }
      }
    }
    if(done)c.active=null;
  }
  return {ids,roster,tempo,healWait,heal,equip,pair,has,cast,update,defeat,pickup,orbit,syncBlade,refraction,breach,droneCosts,droneLoad,sampleCharge,railKick,escapeCombo};
})();

// Secondary actions, persistent fields and delayed strikes have separate clocks.
// All state on the crew is plain data so battle snapshots can resume mid-cast.
const CrewArts=(()=>{
  const specs={
    gun:['초점 이동',5,'궤도 정렬','측면 이탈 중 출발 지점으로 돌아서 관통 사격 · 3명 적중 시 보호막 +6','4초간 3회 조준 · 0.45초 뒤 관통','망치 중심에 맞은 적 뒤로 삼중 관통 연장'],
    bot:['유도 표지',9,'군집 지휘','5초간 전방위 요격 · 보스는 핵 노출 때만','7초간 4기 증원 · 재입력으로 편대 전환','드론 활동 중 강타하면 편대 강하 · 표지가 있으면 이동'],
    matter:['시료 고정',8,'임계 반응','앞의 시료 반응 고정 · 재입력으로 해제','6초간 서리와 결정 전환 · 재입력으로 가속','서리 위에서 쇄빙 · 결정 상태에서 파편 방출'],
    life:['공생 표식',9,'생태 회로','숙주에 2회 적중 시 파동 · 보호막 +1','7초간 최대 6체 연결 · 전이 시 2초마다 보호막 +1','숙주 강타로 다음 생명 고리의 범위 확장'],
    rush:['반전 보법',9,'개척선','옆으로 빠지며 원래 자리를 벤다','5초 내 3번 돌파 · 지나온 길 연쇄 폭발','돌파 중 또는 직후 망치로 전방 강타'],
    well:['척력파',6,'쌍성 붕괴','우물 조기 붕괴 · 1.6초간 일반 적을 밀쳐 2명째와 3명째에 보호막 +3씩','두 지점 지정 · 4초간 끌어당긴 뒤 붕괴','우물에 망치 충격을 저장하거나 붕괴 후 0.68초 안에 휘둘러 추가 붕괴'],
    wall:['전진 방벽',11,'성채 전개','2초간 전방 120° 방어 2회 · 충전 +4','6초간 전방 120° 방어 · 재입력으로 방출','순간 방어 후 2초 안에 강타 · 충전 6 사용 · 보호막 5 회복'],
    time:['시간 표지',9,'겹친 시간','3초 내 다시 누르면 지나온 길로 복귀','5초간 이동과 공격을 1초 뒤 재현','잔상이 1초 뒤 망치로 추가 강타']
  };
  const pos=({x,y})=>({x,y});
  const sub=(a,b)=>({x:a.x-b.x,y:a.y-b.y});
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const along=(a,z,u)=>({x:a.x+(z.x-a.x)*u,y:a.y+(z.y-a.y)*u});
  function nearest(a,z,p){
    const d=sub(z,a),v=sub(p,a);
    return along(a,z,Math.max(0,Math.min(1,(v.x*d.x+v.y*d.y)/(d.x*d.x+d.y*d.y||1))));
  }
  function data(b){
    const c=b.swarm?.crew;
    if(!specs[c?.major])return;
    return c.arts??={meter:0,next:0,bonusAt:0,directAt:0,events:[],fx:[],casts:[0,0,0],combos:0};
  }
  function tell(b,text){
    const a=data(b);a.cue={text,time:b.time};
    b.swarm.notice={text,until:b.time+1.1};
  }
  function mark(b,type,p,z=p,r=0,life=.55,yaw=b.g.facing){
    const fx={type,p:pos(p),z:pos(z),r,life,yaw,start:b.time};
    data(b).fx.push(fx);return fx;
  }
  const chargeRate={rush:1.45,gun:1,bot:1,matter:1,well:1.28,life:1.12,wall:1.12,time:1};
  function credit(b,bonus=false,direct=false){
    const a=data(b);
    if(!a||a.ult||b.mode!=='combat')return;
    a.engaged=b.time+3;
    if(direct&&b.time+1e-8>=a.directAt){a.directAt=b.time+1;a.meter++}
    if(bonus&&b.time+1e-8>=a.bonusAt){a.bonusAt=b.time+5;a.meter+=4}
    a.meter=Math.min(100,a.meter);
  }
  // A volley (including delayed pellets) or a complete swing owns one imprint.
  // Resolve after the original hit so that kills, charge and on-hit traits never recurse.
  function imprint(b,attack,e,yaw,melee,center){
    const c=b.swarm.crew;
    if(!c||b.practice||attack.imprinted)return;
    attack.imprinted=true;
    const a=data(b),id=c.major;
    const p=id==='well'&&center?rayEnd(b,center,yaw,1.6):pos(center||e);
    const reach=melee?4.7:3.6;
    const line=(angle,length)=>rayEnd(b,p,angle,length);
    let z=p,delay=.09,r=0;
    switch(id){
      case 'rush':z=line(yaw,reach);r=melee?1.3:.84;break;
      case 'gun':z=line(yaw,6.8);r=.52;delay=.06;break;
      case 'matter':
        r=e.type==='quartz'?2.75:3.25;delay=.15;break;
      case 'well':r=center?(b.swarm.personal?3.65:4.65):3.15;delay=center?.12:.18;break;
      case 'wall':r=attack.id==='baton'?1.85:3.15;delay=.065;break;
      case 'time':z=line(yaw,melee?1.45:3.7);r=center?(b.swarm.personal?1.12:2.15):melee?1.25:.72;delay=.43;break;
      case 'bot':case 'life':delay=id==='bot'?.19:.13;break;
    }
    const v=queue(b,delay,'basic',p,z,r,1);
    v.id=id;v.yaw=yaw;v.melee=melee;v.stone=e.type==='quartz';v.slam=!!center;
    v.exclude=key(a,e);
    v.baton=attack.id==='baton';

    if(id==='time'||id==='well')mark(b,'wind',p,z,r,delay,yaw);
    v.volley=c.basics=(c.basics||0)+1;
  }
  function resolveBasic(b,v,walk){
    const {id,p,z,r,yaw,melee}=v;
    const m=mark(b,'basic',p,z,r,id==='well'?.51:.33,yaw);
    m.stone=v.stone;m.melee=melee;m.slam=v.slam;
    const hit=e=>BankSwarm.skillHit(b,p,e,1,true);
    // Let the pull finish before checking the hammer's compression zone.
    if(v.slam&&id==='well')m.compressAt=b.time+.23;
    if(id==='bot'||id==='life'){
      // Relay to a surviving neighbour. No free damage on an isolated boss.
      // The hammer marks its local impact zone. Otherwise drones cover the forward arc.
      const other=nearby(b,p,id==='bot'?5.6:4.3).find(q=>{
        if(q.fieldId===v.exclude||q.chief)return false;
        if(id==='life'||(v.slam&&dist(q,p)<=2.8))return true;
        return (q.x-b.p.x)*Math.cos(yaw)+(q.y-b.p.y)*Math.sin(yaw)>=0;
      });
      if(!other)return;
      m.z=pos(other);
      if(id==='life')other.frostUntil=Math.max(other.frostUntil||0,b.time+.4);
      else if(v.volley%3===0)hit(other);
      else other.frostUntil=Math.max(other.frostUntil||0,b.time+.6);
      return;
    }
    for(const e of b.enemies){
      if(e.hp<=0||e.chief||!BankSwarm.linked(b,p,e))continue;
      const d=dist(e,p);
      if(dist(nearest(p,z,e),e)>r)continue;
      const forward=(e.x-p.x)*Math.cos(yaw)+(e.y-p.y)*Math.sin(yaw);
      if(id==='well'){
        if(e.small&&!e.attack&&!e.dash){
          const end=along(e,p,Math.min(.78,1.5/(d||1)));
          if(walk(end.x,end.y)&&BankSwarm.linked(b,e,end)){
            e.repulse={end,until:b.time+.22};
            if(v.slam)e.frostUntil=Math.max(e.frostUntil||0,b.time+.85);
          }
        }
        if(!v.slam&&d<1.45)hit(e);
      }else if(id==='wall'){
        if(!e.small||e.attack||e.dash||forward<-.45)continue;
        e.repulse={end:safe(b,e,yaw,v.baton?.85:1.6,walk),until:b.time+.17};
      }else if(id==='matter'){
        if(v.stone){if(forward>=0)hit(e)}
        else e.frostUntil=b.time+1.35;
      }else if(id==='gun'){
        if(e.fieldId!==v.exclude&&forward>0)hit(e);
      }else if(id==='rush'||id==='time')hit(e);
    }
  }
  function direct(b,e){
    const c=b.swarm.crew,a=data(b);
    if(!a)return;
    const near=c.major==='well'&&c.active&&dist(c.active.end,e)<=2;
    const follow=c.major==='rush'&&e.cutAt!=null&&b.time-e.cutAt<=2;
    const echo=c.major==='time'&&b.time-e.echoHit<2;
    if(c.major==='time'&&!b.swarm.personal)FieldCrew.syncBlade(b,e);
    e.crewHit=b.time;
    let bonus=near||follow||echo;
    if(c.major==='gun'){
      const focus=a.second&&a.second.target===e.fieldId;
      if(focus){
        const yaw=Math.atan2(e.y-b.p.y,e.x-b.p.x);
        const burst=queue(b,.09,'refract',e,rayEnd(b,e,yaw,4.5),.82,1);
        burst.exclude=key(a,e);
      }
      bonus=focus||a.multiAt===b.time&&a.multiId!==key(a,e);
      a.multiAt=b.time;a.multiId=key(a,e);
    }else if(c.major==='life')linkedHit(b,a,e);
    else if(c.major==='bot'){
      bonus=b.time-(a.wingAt??-10)<=2&&(key(a,e)!==a.wingId||b.enemies.filter(x=>x.hp>0).length<=1);
      a.handAt=b.time;a.handId=key(a,e);
    }else if(c.major==='matter')bonus=e.frostUntil>b.time;
    credit(b,bonus,true);
  }
  function area(b,p,r,power,z=p,cone=null,echo=false,exclude=null){
    let hits=0;
    for(const e of b.enemies){
      const o=nearest(p,z,e);
      if(e.hp<=0||e.fieldId===exclude||dist(o,e)>r||!BankSwarm.linked(b,o,e))continue;
      if(cone!=null&&Math.cos(Math.atan2(e.y-p.y,e.x-p.x)-cone)<0)continue;
      if(BankSwarm.skillHit(b,o,e,power,true)){
        hits++;
        if(echo){e.echoHit=b.time;if(b.time-e.crewHit<=2)credit(b,true)}
      }
    }
    return hits;
  }
  function safe(b,p,yaw,length,walk){
    let q=pos(p);
    for(let i=1,n=Math.ceil(length*8);i<=n;i++){
      const x=p.x+Math.cos(yaw)*length*i/n,y=p.y+Math.sin(yaw)*length*i/n;
      if(!walk(x,y)||!BankSwarm.linked(b,p,{x,y}))break;
      q={x,y};
    }
    return q;
  }
  function queue(b,delay,kind,p,z,r,power){
    const event={at:b.time+delay,kind,p:pos(p),z:pos(z),r,power};
    data(b).events.push(event);return event;
  }
  // Preserve the same pose inputs the suit renderer saw at the original tick.
  // Never copy the battle, renderer, player or input queues into a recording.
  function sample(b,t){
    const g=b.g,k=b.kit;
    return {...pos(b.p),t,yaw:k.fx?.yaw??g.facing,
      pose:{facing:g.facing,footYaw:g.footYaw??g.facing,walkYaw:g.walkYaw,
        vx:g.vx||0,vy:g.vy||0,jump:g.jump||0,speed:g.speed||0,stride:g.stride||0,
        lookLead:g.lookLead,tilt:g.tilt,crewStep:g.crewStep?structuredClone(g.crewStep):null},
      kit:{tool:k.tool,meleeId:k.meleeId,coil:k.coil,ranged:k.ranged,heavySelected:k.heavySelected,
        echo:k.echo,aimPitch:k.aimPitch,fx:k.fx?structuredClone(k.fx):null}};
  }
  function echoActors(b){
    const c=b.swarm?.crew,a=c?.arts,t=b.time;
    if(c?.major!=='time'||!a||b.mode!=='combat')return [];
    const fin=b.swarm.personal?.finish;
    if(fin?.ghosts)return fin.ghosts.flatMap((p,i)=>{
      const age=t-fin.start-.34-.23*i;
      if(age<0||age>=.71)return [];
      const yaw=p.yaw,fx={tool:0,stroke:'time',stage:2,variant:'gravity',retimed:true,duration:.71,life:.71-age,yaw};
      return [{...p,t,tone:i+1,pose:{facing:yaw,footYaw:yaw,jump:0,speed:0,stride:0,vx:0,vy:0},
        kit:{tool:0,meleeId:'gravity',fx}}];
    });
    const ghostCut=b.swarm.personal?.epoch;
    const actors=[],lane=c.active?.lane;
    let s=ghostCut&&t>=ghostCut.start&&t<ghostCut.start+ghostCut.duration?ghostCut:a.anchorSwing;
    if(lane&&b.swarm.personal){
      // Keep the planted swordswoman facing the cast direction even when
      // the live pilot starts a different combo behind her.
      const at=t-lane.last<.34?lane.last:lane.at;
      s=at<c.active.start+c.active.duration?{...c.active.p,yaw:c.active.yaw,start:at-.27,
        duration:.61,retimed:true,stroke:'time',stage:0}:null;
    }
    const ghost=a.ult?.ghost;
    if(ghost)actors.push({...ghost,tone:1});
    const swing=s&&t>=s.start&&t<s.start+s.duration;
    if(c.active||swing||s&&t<s.start){
      const loc=swing||!c.active?s:c.active.end;
      const yaw=swing||!c.active?s.yaw:c.active.yaw;
      const fx=swing?{tool:0,variant:'gravity',stroke:s.stroke,stage:s.stage,retimed:s.retimed,duration:s.duration,life:s.duration-(t-s.start),yaw}:null;
      actors.push({...pos(loc),t,yaw,tone:2,pose:{facing:yaw,footYaw:yaw,jump:0,speed:0,stride:0,vx:0,vy:0},
        kit:swing||lane&&b.swarm.personal?{tool:0,meleeId:'gravity',fx}:{...a.anchorKit,fx:null}});
    }
    return actors;
  }
  function impact(b,key,p,force=1){
    const a=data(b);
    const dir=Math.atan2(p.y-b.p.y,p.x-b.p.x);
    a.impact={t:b.time,dir,force,key};
    b.onCue?.(key,Math.min(.64,Math.max(-.64,(p.x-b.p.x)*.095)));
  }
  // V arms one evolved trigger. Store world positions only, never actor references.
  function armLink(b,a,c){
    const run=b.swarm.run;
    if(!run?.picks.includes('sync'))return;
    const gun=FieldRun.receiver(b);
    if(!run.picks.includes(FieldRun.receivers[gun]?.part))return;
    const skill=c.active;
    a.link={gun,start:b.time,until:b.time+6,p:pos(skill.p),end:pos(skill.end),charge:skill.charge,stone:skill.material==='quartz'};
  }
  function linkShot(b,gun,yaw,reach){
    const c=b.swarm.crew,a=c?.arts,l=a?.link;
    if(!l||l.gun!==gun||b.time>=l.until)return;
    delete a.link;
    // Clip at the same height as the damage trace, just inside the near side of cover.
    function lane(from,length){
      const end=rayEnd(b,from,yaw,length);
      if(BankSwarm.linked(b,from,end))return end;
      let lo=0,hi=1;
      for(let i=0;i<9;i++){
        const mid=(lo+hi)/2;
        if(BankSwarm.linked(b,from,along(from,end,mid)))lo=mid;else hi=mid;
      }
      return along(from,end,lo);
    }
    const run=b.swarm.run,id=c.major,p=pos(b.p),z=lane(p,reach);
    run.links=(run.links||0)+1;
    const spread=gun==='echo'||gun==='scatter';
    const width=spread?1.55:gun==='heavy'?1.05:.76;
    const radius=gun==='nova'?3.65:gun==='prism'?2.8:2.4;
    // Aimed effects stop at the first enemy in the reticle or the end of the lane.
    const target=nearby(b,p,dist(p,z)).find(e=>dist(e,nearest(p,z,e))<width);
    const focus=pos(target||z);
    const shots=a.linkShots??=[];
    function add(from,to,r,delay,kind){
      if(!BankSwarm.linked(b,from,to))return;
      shots.push({id,gun,p:pos(from),z:pos(to),r,kind,start:b.time,at:b.time+delay});
    }
    switch(id){
      case 'rush':
        // The first cut retraces the dash. The second follows the new heading.
        add(l.end,l.p,1.75,.09,'cut');add(p,z,width+.38,.28,'cut');break;
      case 'gun':
        add(p,z,width,.15,'sight');
        add(p,z,width*.67,.37,'sight');break;
      case 'bot': {
        const used=new Set();
        for(const i of [0,1]){
          const wing=FieldCrew.orbit(b,l,i);
          const victim=nearby(b,wing,reach).find(e=>!used.has(e)&&e!==target&&BankSwarm.linked(b,p,e));
          if(victim)used.add(victim);
          add(wing,victim||focus,.63,.13+i*.15,'wing');
        }
        break;
      }
      case 'matter':
        add(focus,focus,radius+.5,.09,'freeze');
        add(focus,focus,radius,.62,l.stone?'crystal':'break');break;
      case 'well':
        add(focus,focus,radius+1.6,.08,'pull');
        add(focus,focus,radius,.46,'collapse');break;
      case 'life': {
        let from=focus;
        const used=new Set();
        for(let i=0;i<3;i++){
          const e=nearby(b,from,4.35).find(q=>!used.has(q)&&q!==target&&!q.chief);
          if(!e)break;
          used.add(e);add(from,e,.84,.12+i*.11,'drain');from=e;
        }
        if(!used.size)add(p,focus,.84,.12,'drain');
        break;
      }
      case 'wall': {
        const tip=lane(p,Math.min(6,reach));
        add(p,tip,1.95+Math.min(1,l.charge/15),.19,'push');break;
      }
      case 'time':
        add(l.p,lane(l.p,reach),width+.74,.42,'replay');break;
    }
    b.onGear?.(FieldCrew.roster[id].sound);
  }
  function updateLinks(b,a,walk){
    if(a.link&&b.time>=a.link.until)delete a.link;
    if(!a.linkShots?.length)return;
    a.linkShots=a.linkShots.filter(v=>{
      if(v.fired&&(v.trailUntil==null||b.time>v.trailUntil))return b.time-v.at<.38;
      if(b.time<v.at)return true;
      v.fired=true;
      const {kind,p,z,r}=v;
      const drain=kind==='drain',wing=kind==='wing';
      let hits=0;
      const replay=kind==='replay';
      if(replay){v.impacts??=[];v.trailUntil??=v.at+.2}
      for(const e of b.enemies){
        // Extra hits on either boss require the exposed recovery window.
        // The regular projectile and skill retain their own damage rules.
        if(e.hp<=0||e.chief&&(!e.recover||drain))continue;
        const q=drain||wing?z:nearest(p,z,e);
        if(dist(e,q)>r||!BankSwarm.linked(b,q,e)||!BankSwarm.linked(b,p,e))continue;
        if(kind==='freeze'){
          if(!e.chief)e.frostUntil=Math.max(e.frostUntil||0,b.time+1.35);
          continue;
        }
        if(kind==='pull'||kind==='push'){
          if(e.small&&!e.attack&&!e.dash){
            const end=kind==='pull'?along(e,z,.78):safe(b,e,Math.atan2(z.y-p.y,z.x-p.x),2.4,walk);
            if(walk(end.x,end.y)&&BankSwarm.linked(b,e,end))e.repulse={end,until:b.time+.26};
          }
          if(kind==='pull')continue;
        }
        if((drain||wing)&&e.linkTarget===b.swarm.run.links)continue;
        if(replay&&v.impacts.includes(e.fieldId))continue;
        if(BankSwarm.skillHit(b,p,e,kind==='crystal'||kind==='replay'?2:1,true)){
          hits++;
          if(replay)v.impacts.push(key(a,e));
          if(kind==='push')b.swarm.crew.charge=Math.min(20,b.swarm.crew.charge+1);
          if(drain||wing)e.linkTarget=b.swarm.run.links;
          if(drain){
            const run=b.swarm.run;
            if(run.restoredLink!==run.links){
              run.restoredLink=run.links;
              if(FieldCrew.heal(b,1))v.returnTo=pos(b.p);
            }
            break;
          }
          if(wing)break;
        }
      }
      if(hits){
        const run=b.swarm.run;run.linkHits=(run.linkHits||0)+hits;
        if(replay){
          if(v.impacts.length>hits)return true;
          run.replayHits=(run.replayHits||0)+1;
        }
        b.onGear?.(kind==='replay'?'recall':kind==='collapse'?'resonate':kind==='cut'?'shear':kind==='drain'?'chime':'snap');
      }
      return true;
    });
  }
  function onPrimary(b){
    const a=data(b),c=b.swarm.crew;
    if(!a)return;
    a.casts[0]++;
    armLink(b,a,c);
    if(c.major==='rush')a.breach=b.time+.72;
    if(c.major==='time'){
      const k=b.kit;
      a.anchorKit={tool:k.tool,meleeId:k.meleeId,ranged:k.ranged,coil:k.coil,heavySelected:k.heavySelected,echo:k.echo};
      a.anchorSwing=null;
    }
    tell(b,FieldCrew.roster[c.major].skill);
  }
  function shatter(b,p){
    queue(b,.65,'geode',p,p,3.6,2);
  }
  function collapse(b,p){
    const a=data(b);
    a.wellEnd={...pos(p),time:b.time};
    if(b.swarm.run?.picks.includes('specialize'))queue(b,1,'collapse',p,p,4.5,2);
    if(b.swarm.crew.active?.primed){
      queue(b,.42,'collapse',p,p,3.65,2);
      a.wellEnd.used=true;
    }
    mark(b,'implosion',p,p,4.5,.57);
    b.onGear?.('resonate');
  }
  const barrierCos=.5; // Half-angle 60 degrees. CrewArt uses the same arc.
  function block(b,attack,attacker,instant){
    const a=data(b),c=b.swarm?.crew;
    if(!a||!attack?.guardable)return false;
    if(instant){
      if(c.major==='wall'){
        a.counter=b.time+2;
        // A later automatic block may extend the attack, not the refund.
        if(b.swarm.manualGuardUntil>b.time)a.manualCounterUntil=a.counter;
      }
      credit(b,c.major==='wall');return false;
    }
    if(b.slo&&c.major==='life'&&attack===BankSignals.surge&&c.shell&&c.bloomUntil>b.time){
      c.shell=false;
      mark(b,'parry',b.p,b.p,2,.33,attacker?Math.atan2(-attacker.dy,-attacker.dx):b.g.facing);
      b.swarm.notice={trait:true,text:'포자 탈피 · 쇄파 흡수',until:b.time+1};
      b.onGear?.('deflect');
      return true;
    }
    const fieldWave=a.repeller;
    if((b.slo||b.swarm.leg>0)&&c.major==='well'&&attack===BankSignals.surge&&fieldWave&&
       fieldWave.until>b.time&&!fieldWave.deflected){
      fieldWave.deflected=true;fieldWave.spark=b.time;
      recoverShield(b,8);
      tell(b,'척력파 · 쇄파 상쇄');
      b.onGear?.('deflect');
      return true;
    }
    if(c.major!=='wall'||!attacker)return false;
    const field=a.ult||a.second;
    if(!field||b.time>=field.until)return false;
    const d=attacker.x!=null?sub(attacker,b.p):{x:-attacker.dx,y:-attacker.dy};
    const forward=d.x*Math.cos(b.g.facing)+d.y*Math.sin(b.g.facing);
    if(forward<barrierCos*Math.hypot(d.x,d.y))return false;
    if(a.ult){
      field.level=Math.min(3,field.level+1);field.flash=b.time;
      field.side=Math.atan2(d.y,d.x);
      impact(b,'citadelBlock',b.p,.36);
    }
    else{
      c.charge=Math.min(20,c.charge+4);
      if(--field.left===0)a.second=null;
    }
    credit(b,true);mark(b,'parry',b.p,b.p,2,.33,Math.atan2(d.y,d.x));
    b.onGear?.('deflect');return true;
  }
  // Resolve targets from live actors. Keep only numbers and positions in saved skill state.
  function key(a,e){
    if(!e.fieldId)e.fieldId=a.serial=(a.serial||0)+1;
    return e.fieldId;
  }
  const live=(b,id)=>id&&b.enemies.find(e=>e.hp>0&&e.fieldId===id);
  function nearby(b,p,r){
    return b.enemies.filter(e=>e.hp>0&&dist(e,p)<=r&&BankSwarm.linked(b,p,e)).sort((x,y)=>dist(x,p)-dist(y,p));
  }
  function sight(b){
    const v=b.g.facing;
    return nearby(b,b.p,13).find(e=>{
      const {x,y}=sub(e,b.p);
      return x*Math.cos(v)+y*Math.sin(v)>0&&Math.abs(y*Math.cos(v)-x*Math.sin(v))<.91+.19*dist(b.p,e);
    });
  }
  function rayEnd(b,p,yaw,r){
    const point=o=>[o.x,o.y,PlanetSurface.height(o.x,o.y)+.72];
    const [x,y]=GasDefense.coverEnd(point(p),point({x:p.x+r*Math.cos(yaw),y:p.y+r*Math.sin(yaw)}),b.cabin);
    return {x,y};
  }
  function beacon(b,p,duration){
    const a=data(b);
    a.second={p:pos(p),until:b.time+duration,next:b.time+.65};
    mark(b,'uplink',p,p,2.1,.52);
  }
  function phase(b){
    const a=data(b);
    return (a.second?.material||b.swarm.crew.last)==='quartz'?'crystal':'ice';
  }
  function flank(b,walk){
    const p=b.p,threats=nearby(b,p,8);
    let best=-Infinity,end=null;
    // Check the whole slide against cover. Prefer a clear flank over backing into a crowd.
    for(const offset of [1,-1,1.5,-1.5,2]){
      const q=safe(b,p,b.g.facing+offset*Math.PI/2,4.6,walk);
      if(dist(p,q)<.8)continue;
      let score=dist(p,q)-.38*(Math.abs(offset)-1);
      for(const e of threats){
        score-=Math.max(0,3.4-dist(e,q));
        if(e.line&&(e.attack||e.dash)&&!e.small){
          const l=e.line,z={x:l.x+l.dx*l.length,y:l.y+l.dy*l.length};
          if(dist(q,nearest(l,z,q))<1.6)score-=6;
        }
      }
      if(score>best){best=score;end=q}
    }
    return end;
  }
  function secondary(b,a,id,walk){
    const t=b.time,p=b.p,v=b.g.facing;
    if(id==='bot')beacon(b,safe(b,p,v,5,walk),5);
    else{
      const e=sight(b)||(id==='gun'&&nearby(b,p,2.5)[0]);
      if(!e){tell(b,'전방에 대상이 없습니다');return false}
      if(id==='gun'){
        const end=flank(b,walk);
        if(!end){tell(b,'이탈 경로가 막혔습니다');return false}
        const delta=Math.atan2(p.y-end.y,p.x-end.x)-v;
        a.step={p:pos(p),end,start:t,from:v,turn:Math.atan2(Math.sin(delta),Math.cos(delta))};
        const swarm=b.swarm;
        if(swarm.sweep)BankSwarm.tally(b,swarm.sweep.kills);
        if(swarm.personal){
          PersonalArms.cancel(b);
          swarm.personal.charge=0;
          delete swarm.personal.retreat;
        }
        swarm.sweep=swarm.firing=null;
        b.kit.tool=1;b.kit.fx=null;
        mark(b,'sidestep',p,end,1,.33);
      }
      a.second={p:pos(e),target:key(a,e),until:t+(id==='gun'?4:5),hits:0};
      if(id==='matter')a.second.material=e.type;
    }
    b.onCue?.('tag-'+id);
    return true;
  }
  function linkList(b){
    return nearby(b,b.p,7.6).slice(0,6);
  }
  function linkedHit(b,a,e){
    const t=b.time,s=a.second,u=a.ult;
    if(s&&s.target===e.fieldId&&s.until>t){
      e.hostHit=t;
      if(++s.hits===2){
        queue(b,.08,'seedPulse',e,e,2.65,1);FieldCrew.heal(b,1);credit(b,true);
        a.second=null;
      }
    }
    if(!u||t<u.next)return;
    const nodes=linkList(b);
    if(!nodes.includes(e))return;
    const other=nodes.filter(n=>n!==e&&BankSwarm.linked(b,n,e)).sort((x,y)=>dist(y,e)-dist(x,e))[0];
    u.next=t+1;u.count++;
    const m=mark(b,'transfer',e,other||b.p,0,.67);
    m.returnTo=pos(b.p);
    if(other){
      const shot=queue(b,.21,'seedPulse',other,other,2.45,2);
      shot.target=key(a,other);shot.from=pos(e);
    }else queue(b,.21,'seedPulse',b.p,b.p,0,0);
    // A transfer has to travel to another host. Solo swings still build the wave.
    if(other&&t>=(u.healAt||0)){
      FieldCrew.heal(b,1);u.healAt=t+2;
    }
    b.onCue?.('sap');
  }
  function wing(b,p,e){
    const a=data(b);
    if(b.time-(a.handAt??-10)<=2&&(a.handId!==key(a,e)||b.enemies.filter(q=>q.hp>0).length<=1))credit(b,true);
    a.wingAt=b.time;a.wingId=key(a,e);
    const m=mark(b,'wingRay',p,e,0,.3);
    const i=a.ult?.ships?.indexOf(p);
    if(i>=0)m.ship=i;
  }
  function swarmCenter(b){
    const a=data(b),u=a.ult;
    return u?.remote&&(a.second?.p||u.beacon)||b.p;
  }
  function drone(b,i){
    const u=data(b).ult,p=swarmCenter(b);
    const age=b.time-u.start,v=age*1.56+i*Math.PI/2;
    const r=3.38*Math.min(1,age*3.3)+.19*Math.sin(v*2);
    const q={x:p.x+r*Math.cos(v),y:p.y+r*Math.sin(v)};
    return BankSwarm.linked(b,p,q)?q:p;
  }
  function moveWings(b,u,dt){
    u.ships??=Array.from({length:4},()=>pos(b.p));
    const t=b.time;
    u.ships.forEach((p,i)=>{
      const q=drone(b,i),step=along(p,q,1-Math.exp(-10*dt));
      Object.assign(p,BankSwarm.linked(b,p,step)?step:pos(b.p));
    });
    if(t<u.next)return;
    u.next=t+1.15;
    const chosen=new Set();
    for(const p of u.ships){
      const e=nearby(b,p,6.4).find(e=>!chosen.has(e)&&BankSwarm.linked(b,swarmCenter(b),e));
      if(!e)continue;
      chosen.add(e);wing(b,p,e);
      if(BankSwarm.skillHit(b,p,e,2,true))u.count++;
    }
    if(chosen.size)impact(b,'squadBreak',swarmCenter(b),.55);
  }
  function changePhase(b,u){
    u.changed=true;u.phase=u.phase==='ice'?'crystal':'ice';
    u.flip=b.time;
    if(u.phase==='ice'){
      mark(b,'freeze',u.p,u.p,5.35,.68);
      impact(b,'glacier',u.p,.82);
    }else queue(b,.23,'geode',u.p,u.p,5.35,3);
  }
  function activate(b,u,walk){
    const t=b.time,a=data(b);
    if(u.id==='gun'){
      if(u.count>=3||t<(u.next||0))return false;
      const end=rayEnd(b,b.p,b.g.facing,16);
      mark(b,'lane',b.p,end,1.57,.45);
      queue(b,.45,'orbital',b.p,end,1.57,4);
      u.count++;u.next=t+.26;b.onCue?.('orbitalLock');
    }else if(u.id==='bot'){
      if(!u.ships){u.next=t+.38;u.ships=Array.from({length:4},()=>pos(b.p))}
      else{
        u.remote=!u.remote;
        if(u.remote)u.beacon=pos(a.second?.p||safe(b,b.p,b.g.facing,5,walk));
        mark(b,'uplink',swarmCenter(b),swarmCenter(b),3.55,.71);
        b.onCue?.('reform');
      }
    }else if(u.id==='matter'){
      if(u.changed)return false;
      if(!u.phase){
        u.phase=phase(b);u.flip=t;
        u.p=safe(b,b.p,b.g.facing,3.65,walk);
        if(u.phase==='crystal')queue(b,.23,'geode',u.p,u.p,5.35,3);
        else mark(b,'freeze',u.p,u.p,5.35,.68);
      }else changePhase(b,u);
    }else if(u.id==='life'){
      if(u.next!=null)return false;
      u.next=t;mark(b,'seedPulse',b.p,b.p,7.6,.93);
    }
    return true;
  }
  // Face the departure point just before landing. The pose, sight light and
  // hit test sample this same heading, independently of the movement keys.
  function stepYaw(m,t){
    const u=Math.max(0,Math.min(1,(t-m.start)/.235));
    return m.from+m.turn*u*u*(3-2*u);
  }
  function specialists(b,a,id,dt,walk){
    const t=b.time,u=a.ult,s=a.second;
    if(a.step){
      const m=a.step,f=Math.min(1,(t-m.start)/.28),q=along(m.p,m.end,f*(2-f));
      if(!walk(q.x,q.y)||!BankSwarm.linked(b,b.p,q)){a.step=null;return}
      Object.assign(b.p,q);
      b.g.facing=stepYaw(m,t);
      if(f>=1){
        a.step=null;
        const yaw=b.g.facing,reach=dist(q,m.p)+3.6;
        a.snapUntil=t+.13;
        b.kit.tool=1;
        b.kit.fx={tool:1,pattern:'gun',variant:'pulse',duration:.18,life:.18,yaw,pitch:0};
        const w=b.swarm.personal;
        if(w){
          w.lastShot=t;w.railLoad=1;w.kicks=[t];
        }
        const {origin,barrelHit,f}=BankSwarm.gunLine(b);
        if(barrelHit!==origin){b.coverHits.push({point:barrelHit,life:.16});return}
        const muzzle={x:origin[0],y:origin[1]},z=rayEnd(b,muzzle,yaw,Math.max(0,reach-f));
        FieldCrew.railKick(b,yaw);
        const flash=mark(b,'refract',muzzle,z,1.24,.23,yaw);
        flash.height=origin[2]-PlanetSurface.height(muzzle.x,muzzle.y);
        if(area(b,q,1.24,2,z,yaw)>=3)recoverShield(b,6);
        impact(b,'orbitSnap',m.p,.58);
      }
    }
    if(s?.target){
      const target=live(b,s.target);
      if(target)s.p=pos(target);
      else if(id==='life'){
        const next=!s.moved&&nearby(b,s.p,5.5)[0];
        if(next){
          mark(b,'transfer',s.p,next,0,.42);
          s.target=key(a,next);s.p=pos(next);s.moved=true;
        }else a.second=null;
      }else if(id==='gun')a.second=null;
    }
    if(id==='bot'&&s&&t>=s.next){
      s.next=t+1.42;
      const e=nearby(b,s.p,5.4).find(e=>!e.chief||e.recover>0);
      if(e){wing(b,s.p,e);BankSwarm.skillHit(b,s.p,e,1,true)}
    }
    if(!u||t>=u.until)return;
    if(id==='bot')moveWings(b,u,dt);
    if(id==='matter'){
      if(!u.changed&&t>=u.start+3)changePhase(b,u);
      if(u.phase==='ice')for(const e of nearby(b,u.p,5.35)){
        if(e.chief)continue;
        e.frostUntil=t+.35;
        if(!e.small||e.dash||e.attack)continue;
        const q=along(e,u.p,Math.min(1,dt*3.45/(dist(e,u.p)||1)));
        if(walk(q.x,q.y))Object.assign(e,q);
      }
    }
  }
  function discharge(b,e){
    const dict={orbital:'orbitBreak',geode:'crystalBreak',seedPulse:'bloomBreak',dive:'diveBreak',refract:'orbitSnap',freeze:'glacier'};
    if(!dict[e.kind])return false;
    if(e.target){
      const q=live(b,e.target);
      if(q&&BankSwarm.linked(b,e.from,q))e.p=e.z=pos(q);
    }
    const yaw=Math.atan2(e.z.y-e.p.y,e.z.x-e.p.x),first=b.swarm.falling.length;
    const m=mark(b,e.kind,e.p,e.z,e.r,e.kind==='geode'?1.43:e.kind==='orbital'?.93:.74,yaw);
    if(e.kind==='geode'&&nearby(b,e.p,1.8).length)credit(b,true);
    m.hits=e.power?area(b,e.p,e.r,e.power,e.z,e.cone??null,false,e.exclude):0;
    if(e.kind==='freeze')for(const q of nearby(b,e.p,e.r))if(!q.chief)q.frostUntil=b.time+1.4;
    const at=along(e.p,e.z,.5);
    for(let i=first;i<b.swarm.falling.length;i++){
      const q=b.swarm.falling[i],f=.5+.5*Math.sin(q.seed*6.78+i);
      const alongBeam=e.kind==='orbital'||e.kind==='refract';
      const s=Math.sign((q.y-e.p.y)*Math.cos(yaw)-(q.x-e.p.x)*Math.sin(yaw))||1;
      const angle=alongBeam?yaw+s*(.46+f*.77):Math.atan2(q.y-at.y,q.x-at.x)+.42*(f-.5);
      Object.assign(q,{launched:true,art:e.kind,angle,distance:(alongBeam?4.1:2.6)+2*f,
        lift:(e.kind==='geode'?2.85:e.kind==='seedPulse'?1.8:1.16)+f,air:.61+.25*f,tumble:s*(4+5*f)});
    }
    impact(b,dict[e.kind],at,({orbital:1.42,geode:1.7,dive:1.22,seedPulse:.85})[e.kind]||.52);
    return true;
  }
  function status(b){
    const a=data(b),u=a?.ult;
    if(!u)return null;
    return {gun:'조준 '+u.count+'/3',bot:u.remote?'표지 집결':'엄호 편대',matter:u.phase==='ice'?'서리':'결정',life:'연결 '+(u.id==='life'?linkList(b).length:0)+'/6'}[u.id];
  }
  function recoverShield(b,amount){
    const gain=FieldCrew.heal(b,amount);
    if(gain>0){
      mark(b,'recharge',b.p,b.p,1,.48);
      tell(b,'포위 돌파 · 보호막 +'+gain);
    }
  }
  const repelGain=difficulty=>difficulty==='hard'?3:5;
  function repel(b,field,walk){
    const p=b.p,t=b.time;
    for(const e of b.enemies){
      if(e.hp<=0||e.chief||e.suspended||e.throwMove||e.fuse||e.repelAt===field.start||
         dist(e,p)>field.r||!BankSwarm.linked(b,p,e))continue;
      const yaw=Math.atan2(e.y-p.y,e.x-p.x);
      const end=safe(b,e,yaw,e.small?3.55:2.35,walk);
      const interrupted=e.dash>0||e.attack>0;
      const power=interrupted?3:1;
      // A stopped quartz rush exposes the core. Do not close a core that
      // was already exposed or strip armour from an idle quartz.
      if(!e.small&&e.type==='quartz'){
        if(interrupted)e.recover=Math.max(e.recover||0,.85);
      }else e.recover=0;
      e.attack=e.dash=0;
      e.staggerStart=t;
      e.repelAt=field.start;
      e.staggerEnd=t+(e.small ? .86 : .65);
      e.wait=Math.max(e.wait||0,1.25);
      e.repulse={end,until:t+.32,power,from:pos(p)};
      e.struckAt=t;e.struckYaw=yaw;
      field.count++;
      // Compress two distinct hostiles into one short-lived impact buffer.
      if(field.count===2&&(b.slo||b.swarm.leg>0))data(b).braceUntil=t+4;
      if(field.count===2||field.count===3){
        recoverShield(b,b.slo?repelGain(b.slo.difficulty):3);
      }
    }
  }
  function castSecond(b,walk){
    if(b.swarm?.personal?.finish)return false;
    const a=data(b),c=b.swarm.crew,t=b.time,p=b.p,yaw=b.g.facing;
    if(!a||b.mode!=='combat')return false;
    if(c.major==='matter'&&a.second&&t<a.second.until){
      const q=safe(b,p,yaw,3,walk);
      queue(b,.08,phase(b)==='ice'?'freeze':'geode',q,q,2.45,1);
      a.second=null;tell(b,'고정 해제');return true;
    }
    if(c.major==='time'&&a.second&&t<a.second.until&&!a.returning){
      a.returning=a.second.path.reverse();a.second=null;
      tell(b,'시간 표지 · 복귀');b.onGear?.('recall');return true;
    }
    if(t<a.next||a.motion||a.returning||c.active?.id==='rush')return false;
    const spec=specs[c.major];
    if(c.major==='rush'){
      const dir=b.g.speed>.5?(b.g.walkYaw??Math.atan2(b.g.vy,b.g.vx)):yaw+Math.PI;
      const end=safe(b,p,dir,2.5,walk);
      if(dist(p,end)<.25)return false;
      a.motion={from:pos(p),end,start:t,back:true};
    }else if(c.major==='well'){
      if(c.active){
        const o=c.active.end;
        area(b,o,3.35,3);collapse(b,o);c.active=null;
      }
      a.repeller={start:t,until:t+(b.slo?2:1.6),r:b.slo?4.15:3.55,count:0};
      mark(b,'repel',p,p,5,.52);
      impact(b,'artCrack',p,.68);
    }else if(c.major==='wall')a.second={until:t+2,left:2};
    else if(c.major==='time')a.second={until:t+3,path:[pos(p)]};
    else if(!secondary(b,a,c.major,walk))return false;
    a.next=t+spec[1];a.casts[1]++;tell(b,spec[0]);
    if(c.major==='well')repel(b,a.repeller,walk);
    b.onGear?.(FieldCrew.roster[c.major].sound);return true;
  }
  // The first swept contact owns a small target, even if later legs cross it.
  // Direct attacks still work while it is pinned. Only the moving front deals ult damage.
  function prime(b,u,p,q){
    for(const e of b.enemies){
      if(!e.small||e.hp<=0||e.fuse)continue;
      const foot=nearest(p,q,e);
      if(dist(foot,e)>1.65||!BankSwarm.linked(b,foot,e))continue;
      e.fuse={leg:u.lines.length-1,at:b.time};
      e.attack=e.recover=0;
      e.struckAt=b.time;e.struckYaw=Math.atan2(e.y-foot.y,e.x-foot.x);
    }
  }
  function ignite(b,u){
    const nodes=[];
    let at=b.time+.34;
    u.lines.forEach(([p,q],leg)=>{
      const count=Math.max(1,Math.ceil(dist(p,q)/1.26));
      for(let i=0;i<count;i++){
        const last=i===count-1,final=last&&leg===u.lines.length-1;
        if(final)at+=.11;
        const start=along(p,q,i/count),end=along(p,q,(i+1)/count);
        nodes.push({start,end,p:final?q:along(start,end,.5),leg,at,last,final});
        at+=last?.16:.115;
      }
    });
    data(b).chain={start:b.time,lines:u.lines,nodes,next:0,hits:0,end:nodes.at(-1).at};
    b.onCue?.('redlineCharge');
  }
  function detonate(b,chain,n){
    const {start,end,p,leg,final}=n;
    const yaw=Math.atan2(end.y-start.y,end.x-start.x);
    const [a,z]=chain.lines[leg];
    const falls=b.swarm.falling,first=falls.length;
    for(const e of b.enemies){
      if(e.hp<=0||e.lastLine===chain.start)continue;
      const foot=nearest(start,end,e);
      if(e.fuse){
        if(e.fuse.leg!==leg||dist(nearest(a,z,e),foot)>.001)continue;
        delete e.fuse;
      }
      if(dist(e,foot)>(final?4.1:2.1)||!BankSwarm.linked(b,foot,e))continue;
      if(BankSwarm.skillHit(b,p,e,2,true)){
        e.lastLine=chain.start;
        chain.hits++;
      }
    }
    // Includes any fragments of a pack caught by a quartz chain reaction.
    for(let i=first;i<falls.length;i++){
      const e=falls[i],v=.5+.5*Math.sin(e.seed*13.7+i*2.4);
      const side=(e.y-p.y)*Math.cos(yaw)-(e.x-p.x)*Math.sin(yaw);
      const normal=Math.abs(side)<.16?(v>.5?1:-1):Math.sign(side);
      const angle=final?Math.atan2(e.y-p.y,e.x-p.x):yaw+normal*(1.02+.87*v);
      Object.assign(e,{launched:true,angle,air:.68+.22*v+(final?.14:0),
        lift:1.4+1.28*v+(final?.85:0),distance:4.1+2*Math.cos(i*3+e.seed)+(final?2:0),
        tumble:normal*(4.7+v*4.8)});
    }
    impact(b,final?'redlineFinalBreak':n.last?'redlineBreak':'redlinePop'+leg,p,final?1.85:n.last?.88:.27);
  }
  function advanceChain(b,a){
    const chain=a.chain;
    while(chain.next<chain.nodes.length&&b.time>=chain.nodes[chain.next].at){
      detonate(b,chain,chain.nodes[chain.next++]);
    }
    if(b.time>chain.end+1.65)a.chain=null;
  }
  // Use the actual falling actors produced by strike(), retaining loot and kill accounting.
  function launchPack(b,first,m){
    const falls=b.swarm.falling,binary=m.type==='binary',center=along(m.p,m.z,.5);
    for(let i=first;i<falls.length;i++){
      const e=falls[i],s=.5+.5*Math.sin(e.seed*7.13+i*2.71);
      const radial=Math.atan2(e.y-center.y,e.x-center.x);
      const delta=Math.atan2(Math.sin(radial-m.yaw),Math.cos(radial-m.yaw));
      const angle=binary?radial+.28+s*.64:m.yaw+.56*delta+.28*(s-.5);
      Object.assign(e,{launched:true,art:m.type,angle,air:(binary?.91:.6)+.24*s,
        lift:(binary?2.56:1.03)+1.14*s,
        distance:(binary?2.85:3.32+.56*m.level)+2.2*(.5+.5*Math.sin(e.seed+i*4)),
        tumble:(s>.5?1:-1)*(4.9+3.8*s)});
    }
  }
  function pullBinary(b,u,dt,walk){
    const left=u.until-b.time,center=along(u.p,u.z,.5);
    const squeeze=Math.max(0,Math.min(1,1-left/1.15));
    for(const e of b.enemies){
      if(!e.small||e.chief||e.dash||e.hp<=0)continue;
      const q=nearest(u.p,u.z,e),d=dist(q,e);
      if(d>5||!BankSwarm.linked(b,q,e)||e.attack)continue;
      const target=along(q,center,squeeze*squeeze);
      const step=along(e,target,Math.min(1,(5+9*squeeze)*dt/(dist(e,target)||1)));
      if(walk(step.x,step.y)&&BankSwarm.linked(b,e,step))Object.assign(e,step);
      if(squeeze&&d<=3.3)e.suspended=(.84+.46*Math.sin(e.seed+b.time*6))*Math.sin(squeeze*2.5);
    }
  }
  // The same radius drives both the moving shield plates and the damage test.
  function front(m,t){
    return m.r*Math.min(1,Math.max(0,(t-m.start-.16)/.41))**.82;
  }
  function sweepFront(b,m){
    if(m.done||b.time<m.start+.16)return;
    const r=front(m,b.time),first=b.swarm.falling.length;
    if(!m.fired){
      m.fired=true;
      impact(b,'citadelBreak',{x:m.p.x+Math.cos(m.yaw),y:m.p.y+Math.sin(m.yaw)},1.15+.17*m.level);
    }
    for(const e of b.enemies){
      if(e.hp<=0||e.wallHit===m.start||dist(e,m.p)>r)continue;
      if((e.x-m.p.x)*Math.cos(m.yaw)+(e.y-m.p.y)*Math.sin(m.yaw)<0||!BankSwarm.linked(b,m.p,e))continue;
      e.wallHit=m.start;
      if(BankSwarm.skillHit(b,m.p,e,2+m.level,true))m.hits++;
    }
    launchPack(b,first,m);
    if(r>=m.r){
      m.done=true;
      impact(b,'citadelCrash',{x:m.p.x+Math.cos(m.yaw),y:m.p.y+Math.sin(m.yaw)},.65+.18*m.level);
    }
  }
  function release(b){
    const a=data(b),u=a.ult,p=b.p;
    if(u.id==='rush'){
      ignite(b,u);
    }else if(u.id==='well'){
      const m=mark(b,'binary',u.p,u.z,3.3,1.67),first=b.swarm.falling.length;
      m.hits=area(b,u.p,3.3,3,u.z);
      launchPack(b,first,m);
      for(const e of b.enemies)delete e.suspended;
      impact(b,'binaryBreak',along(u.p,u.z,.5),1.8);
    }else if(u.id==='wall'){
      const m=mark(b,'fan',p,p,5+u.level,2.24);
      m.level=u.level;m.hits=0;
      b.onCue?.('citadelLatch');
    }
    a.ult=null;if(['rush','well','wall'].includes(u.id))b.onGear?.('crush');
  }
  function castUlt(b,walk){
    if(b.swarm?.personal?.finish)return false;
    const c=b.swarm.crew,a=data(b),t=b.time,p=b.p,yaw=b.g.facing;
    if(!a||b.mode!=='combat'||a.motion||c.active?.id==='rush')return false;
    const name=specs[c.major][2];
    let u=a.ult;
    if(!u){
      if(a.meter<100){tell(b,name+' · '+Math.floor(a.meter)+'%');return false}
      const duration={rush:5,well:2,wall:6,time:6,gun:4,bot:7,matter:6,life:7}[c.major];
      const end=safe(b,p,yaw,5,walk);
      if(c.major==='rush'&&dist(p,end)<.25)return false;
      u=a.ult={id:c.major,start:t,until:t+duration,p:end,lines:[],level:0,track:[],count:0};
      a.meter=0;a.casts[2]++;tell(b,name);b.onGear?.(FieldCrew.roster[c.major].sound);
      b.onCue?.('ascend-'+c.major);mark(b,'awake',p,p,2.7,.59);
      if(c.major!=='rush'&&!['gun','bot','matter','life'].includes(c.major))return true;
    }
    if(t>=u.until)return false;
    if(['gun','bot','matter','life'].includes(u.id))return activate(b,u,walk);
    if(u.id==='rush'&&u.lines.length<3){
      const end=safe(b,p,yaw,5,walk);
      if(dist(p,end)<.25)return false;
      a.motion={from:pos(p),end,start:t,yaw};
      u.lines.push([pos(p),end]);a.breach=t+.72;
      mark(b,'slash',p,end,1,.52);impact(b,'redline',end,.47);b.onGear?.('shear');
      return true;
    }
    if(u.id==='well'&&!u.z){
      const z=safe(b,p,yaw,5,walk);
      if(dist(u.p,z)<.6||!BankSwarm.linked(b,u.p,z))return false;
      u.z=z;u.until=t+4;return true;
    }
    if(u.id==='wall'){release(b);return true}
    return false;
  }
  function record(b,p,z,r,power){
    const a=data(b),u=a?.ult;
    if(u?.id!=='time'||b.time-u.start>=5||u.count>=5)return;
    u.count++;
    queue(b,1,'copy',p,z,r,power);
  }
  function extend(b,p,yaw){
    queue(b,.092,'refract',p,rayEnd(b,p,yaw,7),.95,2);
  }
  function hammer(b,p,swing){
    const a=data(b),c=b.swarm.crew,t=b.time;
    if(!a)return;
    const yaw=swing.yaw;
    let shieldReturn=0;
    if(c.major==='gun'){
      const e=b.enemies.filter(e=>e.crewHit===t&&dist(p,e)<=2.15).sort((x,y)=>dist(x,p)-dist(y,p))[0];
      if(!e)return;
      a.hammerSpot=pos(e);mark(b,'focus',e,e,.74,2.2);
    }else if(c.major==='bot'){
      // A hammer can steer the wing, but cannot refresh a free automated turret.
      if(!a.second&&!a.ult?.ships&&!c.active)return;
      if(a.second)beacon(b,p,Math.max(.35,a.second.until-t));
      const ships=a.ult?.ships||[];
      ships.forEach((q,i)=>{mark(b,'wingRay',q,p,0,.37).ship=i});
      queue(b,.25,'dive',p,p,ships.length?4.7:2.8,ships.length?3:1);
    }else if(c.major==='matter'){
      if(a.ult?.phase==='ice'&&dist(a.ult.p,p)<=5.35||c.active&&c.active.material!=='quartz'&&dist(c.active.end,p)<=4.2)
        queue(b,.16,'geode',p,p,4.5,2);
      else if((a.ult?.phase||phase(b))==='crystal')queue(b,.18,'geode',p,p,5.5,2).cone=yaw;
      else return;
    }else if(c.major==='life'){
      const host=b.enemies.find(e=>e.crewHit===t&&e.hostHit===t&&dist(p,e)<=3.3);
      if(!host)return;
      const far=nearby(b,host,7).filter(e=>e!==host&&dist(b.p,e)<=10&&BankSwarm.linked(b,b.p,e)).at(-1);
      if(!far)return;
      a.extension={target:key(a,far)};mark(b,'transfer',host,far,0,.8);
    }else if(c.major==='rush'&&swing.time<=a.breach){
      const end=safe(b,p,yaw,3.7,PlanetSurface.walkable);
      queue(b,.13,'rift',p,end,1.4,1);a.breach=0;
    }else if(c.major==='well'){
      const active=c.active,center=active?.end||a.wellEnd;
      const left=active?active.start+active.duration-t:(a.wellEnd?.time??-10)-t;
      // An early hit stores momentum on this well, including manual detonation.
      // A late input is judged at wind-up, with contact and line of sight still required.
      if(!center||dist(center,p)>3.3||!BankSwarm.linked(b,p,center))return;
      if(active){
        if(active.primed||t-active.start<.35)return;
        active.primed=true;
      }else{
        if(center.used||swing.time>center.time+.68||left< -1.31)return;
        center.used=true;
      }
      mark(b,'implosion',center,center,5,.6);
      if(!active)queue(b,.42,'collapse',center,center,3.65,2);
    }else if(c.major==='wall'&&a.counter>=t&&c.charge>=6){
      c.charge-=6;a.counter=0;
      const strict=b.slo?.difficulty==='hard'||b.slo?.difficulty==='normal';
      const manual=a.manualCounterUntil>=t;
      if(strict)delete a.manualCounterUntil;
      shieldReturn=FieldCrew.heal(b,strict&&!manual?2:5);
      const end=safe(b,p,yaw,4.2,PlanetSurface.walkable);
      queue(b,.21,'fault',p,end,1.9,2);
    }else if(c.major==='time'&&c.active&&!b.swarm.personal){
      const origin=c.active.end,q=safe(b,origin,yaw,2.15,PlanetSurface.walkable);
      mark(b,'crack',q,q,3.3,1);
      const duration=swing.duration||1.08;
      a.anchorSwing={...pos(origin),yaw,duration,stroke:swing.stroke,start:t+1-(swing.stroke?CrewStroke.set[swing.stroke].contacts[0]:.56)*duration};
      queue(b,1,'echo',q,q,3.3,1);
    }else return;
    a.combos++;a.comboAt=t;
    const title={gun:'연장 관통',bot:'편대 강하',life:'외곽 연결',matter:'결정 파열',rush:'돌파 강타',well:'역방향 수축',wall:'반격 균열',time:'잔상 강타'}[c.major];
    if(c.major==='wall'&&(b.slo?.difficulty==='hard'||b.slo?.difficulty==='normal')){
      tell(b,title+(shieldReturn?' · 보호막 +'+shieldReturn:''));
      b.swarm.notice.trait=true;
    }else tell(b,(b.swarm.personal?PersonalArms.slot(b,0):'중력 망치')+' · '+(c.active?.primed?'붕괴 충전 완료':title));
  }
  function update(b,dt,walk){
    const a=data(b);
    if(!a)return;
    const t=b.time,p=b.p,c=b.swarm.crew,u=a.ult;
    if(!u&&a.engaged>t)a.meter=Math.min(100,a.meter+dt*chargeRate[c.major]);
    a.fx=a.fx.filter(m=>t-m.start<m.life);
    if(a.second){
      if(t>=a.second.until)a.second=null;
      else if(a.second.path&&dist(a.second.path.at(-1),p)>.08)a.second.path.push(pos(p));
    }
    if(['gun','bot','matter','life'].includes(c.major))specialists(b,a,c.major,dt,walk);
    if(a.returning){
      let remaining=dt*31;
      while(a.returning.length&&remaining>0){
        const q=a.returning[0],d=dist(p,q),next=along(p,q,Math.min(1,remaining/(d||1)));
        if(!walk(next.x,next.y)||!BankSwarm.linked(b,p,next)){a.returning=[];break}
        Object.assign(p,next);if(d<=remaining)a.returning.shift();remaining-=d;
      }
      if(!a.returning.length)a.returning=null;
    }
    if(a.motion){
      const m=a.motion,x=Math.min(1,(t-m.start)/.23),q=along(m.from,m.end,x*(2-x));
      if(walk(q.x,q.y)&&BankSwarm.linked(b,p,q)){
        if(!m.back&&u){
          prime(b,u,p,q);
          if(dist(m.from,q)>.5)FieldCrew.breach(b,m);
        }
        Object.assign(p,q);
      }
      if(x>=1){
        if(m.back)area(b,m.from,2.3,2,p);
        else if(u)u.lines.at(-1)[1]=pos(p);
        if(m.back)mark(b,'reversal',p,m.from,2.3,.48);
        a.motion=null;
        if(!m.back&&u?.lines.length===3)release(b);
      }
    }
    if(u&&a.ult){
      if(u.id==='well'){
        if(!u.z&&t>=u.until){
          u.z=safe(b,u.p,Math.atan2(p.y-u.p.y,p.x-u.p.x),dist(p,u.p),walk);u.until=t+4;
        }
        if(u.z){
          if(!u.orbit){u.orbit=true;b.onCue?.('binaryOrbit')}
          pullBinary(b,u,dt,walk);
        }
      }else if(u.id==='time'){
        if(t-u.start<=5+1e-8)u.track.push(sample(b,t));
        while(u.track.length&&u.track[0].t<=t-1+1e-8)u.ghost=u.track.shift();
      }
      if(t>=u.until&&!a.motion)release(b);
    }
    if(a.chain)advanceChain(b,a);
    updateLinks(b,a,walk);
    for(const m of a.fx){
      if(m.type==='fan')sweepFront(b,m);
      if(m.compressAt!=null&&t>=m.compressAt){
        delete m.compressAt;
        for(const e of nearby(b,m.p,3.3))if(!e.chief)BankSwarm.skillHit(b,m.p,e,1,true);
      }
    }
    if(a.repeller){
      if(t>=a.repeller.until)a.repeller=null;
      else repel(b,a.repeller,walk);
    }
    for(const e of b.enemies)if(e.repulse){
      const v=e.repulse,q=along(e,v.end,Math.min(1,dt/Math.max(dt,v.until-t)));
      if(walk(q.x,q.y)&&BankSwarm.linked(b,e,q))Object.assign(e,q);
      if(t>=v.until){
        e.repulse=null;
        if(v.power&&e.hp>0)BankSwarm.skillHit(b,v.from,e,v.power,true);
      }
    }
    a.events=a.events.filter(e=>{
      if(t<e.at)return true;
      if(e.kind==='basic'){resolveBasic(b,e,walk);return false}
      if(discharge(b,e))return false;
      const echo=e.kind==='echo'||e.kind==='copy';

      mark(b,e.kind,e.p,e.z,e.r,echo?.64:.76);
      if(echo)impact(b,'echoBreak',e.p,.77);
      else impact(b,'artCrack',e.z,.52);
      area(b,e.p,e.r,e.power,e.z,null,echo);b.onGear?.(echo?'recall':'crush');return false;
    });
  }
  function finish(c){
    if(!c.arts)return;
    const {meter,next,casts,combos}=c.arts;
    c.arts={meter,next,casts,combos,events:[],fx:[],directAt:0,bonusAt:0};
  }
  return {barrierArc:2*Math.acos(barrierCos),repelGain,stepYaw,specs,front,data,credit,imprint,direct,extend,status,linkList,swarmCenter,wing,rayEnd,onPrimary,linkShot,block,castSecond,castUlt,hammer,record,update,collapse,shatter,finish,echoActors};
})();
