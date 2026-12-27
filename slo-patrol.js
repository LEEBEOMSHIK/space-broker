// Slo free sortie. Coordinates use the existing riverbank and ramp frame.
// The seal belongs to a site, not to a wave timer or a HUD window.
const SloPatrol=(()=>{
  const ramp={id:'ramp',x:26,y:7.8};
  const canBoard=b=>distance(b.p,ramp)<1.35&&(b.swarm.leg===0
    ?b.slo.completed===sites.length&&b.swarm.intel?.keys.includes('slo/liquid')
    :b.slo.completed||Object.values(b.bag).some(Boolean));
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const sites=[
    ['강둑 취수장',13,16.8,9,'brine'],
    ['석영 능선',94,64,9.6,'quartz'],
    ['북쪽 퇴적지',27,39,11,null]
  ];
  const excursions=[
    ['염호 중계소',52,32,8,'brine','relay','회수 자석 +2 m'],
    ['극지 보급창',-29,144,10,'quartz','depot','산소 충전 · 석영 30개']
  ];
  function site([name,x,y,r,type,id,bonus]){
    const z={id:id||type||'mixed',name,x,y,r,type,done:false,bonus};
    z.rocks=PlanetSurface.nearbyRocks(x,y,r+1);
    z.guards=[0,1,2].map(i=>guard(z,i));
    return z;
  }
  const park=()=>SloTrike.start({x:29,y:11.3,yaw:Math.atan2(58.7,65)});
  // Locations identify the console/vein, with bulkier machinery behind it.
  const outskirts=[
    ['ruin',62,94,'침묵한 전파탑'],['ruin',-48,86,'동쪽 관측탑 잔해'],
    ['ore',62,139,'성휘석 광맥'],['ore',-52,178,'성휘석 광맥'],['ore',111,111,'성휘석 광맥'],
    ['vault',82,181,'매몰된 축전소']
  ];
  function frontier(){
    return {sites:outskirts.map(([kind,x,y,name])=>({kind,x,y,name})),ore:0};
  }
  const visible=(a,n)=>n.kind!=='vault'||a.signal;
  function outskirtsStep(b){
    const a=b.slo.outer;
    for(const n of a.sites){
      if(!visible(a,n)||n.seen||distance(b.p,n)>12)continue;
      n.seen=true;n.found=b.time;
      b.onGear?.('locker');
    }
  }
  function clearSite(b,x,y,pad=.26){
    const a=b.slo.outer;
    if(!a)return true;
    return !a.sites.some(n=>{
      if(!visible(a,n)||Math.abs(n.x-x)>5||Math.abs(n.y-y)>7)return false;
      const dx=x-n.x,dy=y-n.y;
      if(n.kind==='ore')return !n.done&&Math.hypot(dx,dy)<.83+pad;
      if(n.kind==='vault')return Math.hypot(dx,dy-2.3)<2.52+pad;
      return Math.hypot(dx,dy)<.6+pad||Math.hypot(dx,dy-3.2)<2.21+pad||
        Math.hypot(dx+3.2,dy-1.2)<.79+pad;
    });
  }
  function nearbySite(b,r){
    const a=b.slo.outer;
    return a.sites.find(n=>!n.done&&visible(a,n)&&distance(n,b.p)<r);
  }
  function objective(b){
    const a=b.slo.outer;
    if(a.installed)return '';
    if(!a.signal){
      const tower=a.sites.find(n=>n.kind==='ruin'&&distance(n,b.p)<56);
      return tower?'미약한 교신 · '+bearing(b.p,tower)+'쪽':'';
    }
    const n=a.sites.filter(q=>!q.done&&q.kind===(a.ore?'vault':'ore'))
      .sort((v,w)=>distance(v,b.p)-distance(w,b.p))[0];
    return (a.ore?'축전소':'성휘석')+' · '+bearing(b.p,n)+'쪽 '+Math.ceil(distance(b.p,n))+' m';
  }
  function actionText(a,n){
    if(n.kind==='ruin')return a.signal?'예비 전지 회수':'폐허의 교신 복원';
    if(n.kind==='ore')return '성휘석 채굴';
    return a.ore?'성휘석 1개 투입 · 예비 보호막 제작':'성휘석 1개 필요';
  }
  function salvage(b,n){
    const a=b.slo.outer;
    let msg;
    if(n.kind==='ruin'){
      msg=a.signal?'관측탑 잔해 · 예비 전지 +12':'교신 복원  /  북부 축전소 가동에 성휘석 필요';
      if(a.signal)b.swarm.spareCells=(b.swarm.spareCells||0)+12;
      a.signal=true;
    }else if(n.kind==='ore'){
      a.ore++;
      b.swarm.spareCells=(b.swarm.spareCells||0)+8;
      msg='성휘석 +1  ·  예비 전지 +8';
      b.onCue?.('crystalBreak');
    }else{
      if(!a.ore)return;
      a.ore--;a.installed=true;a.reserve=true;
      msg='예비 보호막 장착  /  소진 시 1회 40% 복구';
    }
    n.done=true;n.used=b.time;
    a.last={msg,time:b.time,x:n.x,y:n.y};
    b.onGear?.(n.kind==='vault'?'guard':'collect');
    return 'salvage';
  }
  function upgradeMap(b){
    b.slo.outer??=frontier();
    const f=b.slo;
    if(!f.expanded){
      // Preserve any original sealed site, its reward and the old landing's route.
      f.zones.push(...excursions.map(site));
      const extra=[[63,42],[79,56],[98,84],[62,88],[88,118],[110,145],[95,181],
        [52,193],[76,155],[38,164],[31,121],[16,93],[8,62],[-12,83],[-52,62],
        [-39,25],[-14,37],[-55,113],[-15,124],[-61,168],[-18,187],[12,193],
        [108,35],[72,22],[116,101],[53,61],[82,73],[-46,137],[-16,151],[5,146]];
      for(const [i,[x,y]] of extra.entries()){
        const p=safe({x,y});
        if(f.zones.some(z=>distance(z,p)<z.r+2.25))continue;
        f.nodes.push({...p,type:i%3===0?'brine':'quartz',taken:false});
      }
      f.expanded=true;
    }
    if(typeof SloTrike!=='undefined')b.g.trike??=park();
  }
  function point(z,a,r){
    return {x:z.x+Math.cos(a)*r,y:z.y+Math.sin(a)*r};
  }
  function usable(q){
    return PlanetSurface.walkable(q.x,q.y)&&!PlanetSurface.solidRock(q.x,q.y,.55)&&
      !(q.x>18.3&&q.x<26.7&&Math.abs(q.y-16.5)<1);
  }
  function safe(q){
    if(usable(q))return {x:q.x,y:q.y};
    for(let i=1;i<81;i++){
      const v=point(q,i*2.4,Math.sqrt(i)*.45);
      if(usable(v))return v;
    }
    return q;
  }
  function guard(z,i){
    const a=i*2.1+.45;
    return {...safe(point(z,a,2.4)),type:z.type||(i%2?'brine':'quartz'),small:true,
      hp:1,age:1,stride:0,seed:i*3.31,side:i%2?1:-1,lane:i-1,yaw:a,hit:0,wait:1,attack:0,recover:0,dash:0,wet:0};
  }
  // Patrol difficulty changes the pilot's margin for mistakes. Keep the
  // authored pack sizes, windups and Hunter behaviour independent of flight.
  function rules(difficulty,contracts=[]){
    if(!['easy','hard'].includes(difficulty))difficulty='normal';
    // Apply signed modifiers once, on neutral multipliers. Flight tier scaling
    // must not shorten the patrol's warnings or double the Hunter penalties.
    const risk=contracts.length?Contracts.rules({leg:0,difficulty:'normal',contracts:{0:contracts}}):{};
    const easy=difficulty==='easy',normal=difficulty==='normal';
    const scale=risk.damage??1;
    return {...risk,tier:difficulty,tell:1,damage:(easy ? .52 : normal ? .76 : 1)*scale,
      shieldDamage:(easy ? .80 : normal ? .90 : 1)*scale,
      supply:(easy ? 1.3 : 1)*(risk.supply??1),repair:easy?6:5,recharge:easy?12:10};
  }
  function start(b,difficulty='normal',contracts=[]){
    b.rules=rules(difficulty,contracts);
    difficulty=b.rules.tier;
    const zones=sites.map(site);
    const nodes=[[25,11.35],[33,14],[24,20],[20,25],[32,24],[7,29],[41,31],[55,13],
      [1,12],[7,41],[44,39],[39,49],[15,48],[56,46]].map(([x,y],i)=>({
        ...safe({x,y}),type:[2,3,4,5,6].includes(i)?'brine':'quartz',taken:false
      }));
    b.slo={difficulty,zones,nodes,active:null,completed:0,round:0,guards:[],release:null};
    upgradeMap(b);
    b.swarm.cases=[];
    b.mode='roam';
  }
  function near(b){
    return b.slo.nodes.find(n=>!n.taken&&distance(n,b.p)<2.25);
  }
  function gatherTarget(b){
    if(!b?.slo||b.mode!=='roam'||b.g.trike?.riding||inside(b)?.bonus||nearbySite(b,2.5))return;
    return near(b);
  }
  function inSeal(b,x,y){
    const z=b.slo.active;
    return !z||Math.hypot(x-z.x,y-z.y)<=z.r;
  }
  function constrain(z,p){
    const d=distance(p,z);
    if(d<=z.r)return;
    const scale=(z.r-.01)/d;
    p.x=z.x+(p.x-z.x)*scale;p.y=z.y+(p.y-z.y)*scale;
  }
  // Keep the winding side until the line to the player clears the rock.
  function bypass(b,e,dt,move){
    if(e.attack||e.dash||e.recover||e.slam||e.floor||e.flanks||e.fuse||e.suspended)return false;
    const z=b.slo.active,dx=b.p.x-e.x,dy=b.p.y-e.y,d=Math.hypot(dx,dy);
    if(d<.1)return false;
    let rock,near=Infinity;
    for(const r of z.rocks){
      const x=r.x-e.x,y=r.y-e.y,t=(x*dx+y*dy)/d;
      if(t<=0||t>=d||t>near||t>r.r+2.4)continue;
      if(Math.abs(x*dy-y*dx)/d<r.r+.29){rock=r;near=t}
    }
    if(!rock){e.around=null;return false}
    const a=Math.atan2(e.y-rock.y,e.x-rock.x),r=rock.r+.46;
    if(e.around!==rock){
      e.around=rock;
      const cost=q=>distance(q,b.p)+Math.max(0,distance(q,z)-z.r+.1)*10;
      e.winding=cost(point(rock,a+.92,r))<cost(point(rock,a-.92,r))?1:-1;
    }
    const next=point(rock,a+.48*e.winding,r);
    move(e,next.x,next.y,e.small?3.65:2.7,dt);
    return true;
  }
  function separate(z,e){
    // Re-project after crowd separation and again after weapon displacement.
    for(let pass=0;pass<6;pass++){
      constrain(z,e);
      let hit=false;
      for(const r of z.rocks){
        const radius=r.r+.25;
        if(Math.abs(e.x-r.x)>=radius||distance(e,r)>=radius)continue;
        const a=Math.atan2(e.y-r.y,e.x-r.x);
        let q=point(r,a,radius+.01);
        if(distance(q,z)>z.r)q=point(r,Math.atan2(z.y-r.y,z.x-r.x),radius+.01);
        Object.assign(e,q);hit=true;
      }
      if(e.x>18.6&&e.x<26.4&&Math.abs(e.y-16.5)<.48){
        if(e.x<19.08-Math.abs(e.y-16.5))e.x=18.6;
        else e.y=e.y<16.5?16.02:16.98;
        hit=true;
      }
      if(!hit)return;
      if(e.dash>0){e.dash=0;e.recover=e.chief?1.12:2.65;e.wait=e.chief?1.45:3.6}
    }
    // Narrow gaps between intersecting rocks can have no valid projection.
    for(let i=1;i<=120;i++){
      const q=point(e,i*2.4,.36*Math.sqrt(i));
      if(distance(q,z)<z.r&&usable(q)){Object.assign(e,q);return}
    }
    Object.assign(e,safe(z));
  }
  const packs=[
    {cap:12,group:7,gap:3.5,seconds:[15,18]},
    {cap:18,group:10,gap:3,seconds:[18,21]},
    {cap:24,group:14,gap:2.5,seconds:[17,20,23]}
  ];
  function leader(f,chiefs){
    if(f.active?.bonus||!f.completed||f.round+1!==f.rounds)return null;
    const def=chiefs[f.completed===2?3:f.active.type==='brine'?0:2];
    return {...def,at:def.final?12:8,hp:def.final?26:13};
  }
  function contain(b,prior){
    const z=b.slo.active;
    if(!z)return;
    constrain(z,b.p);
    // A clipped sprint must not end inside a boulder or the intake pipe.
    if(inSeal(b,prior.x,prior.y)&&(!PlanetSurface.walkable(b.p.x,b.p.y)||
      b.p.x>18.65&&b.p.x<26.35&&Math.abs(b.p.y-16.5)<.44))Object.assign(b.p,prior);
    for(const e of b.enemies)separate(z,e);
  }
  function round(b,begin){
    const s=b.swarm,f=b.slo;
    begin(b);
    s.wave=f.active.bonus?(f.active.id==='relay'?0:1):f.completed;
    s.age=0;s.pack=0;s.next=f.round ? .25 : 2.4;
    s.form=f.active.type;
    const times=f.active.bonus?[f.active.id==='relay'?18:24]:packs[f.completed].seconds;
    f.rounds=times.length;
    s.zoneSeconds=times[f.round];
    if(!f.round)b.enemies.push(...f.active.guards);
    b.onGear?.('hatch');
  }
  const inside=b=>b.slo.zones.find(z=>!z.done&&distance(b.p,z)<=z.r);
  function enter(b,z,begin){
    const f=b.slo;
    f.guards=[];f.active=z;f.round=0;f.release=null;
    round(b,begin);
    b.onZoneEntry?.(b);
  }
  function walk(b,begin){
    const f=b.slo;
    if(b.mode==='roam'){
      outskirtsStep(b);
      const z=inside(b);
      if(!f.watch||distance(f.watch,b.p)>4){
        f.watch={x:b.p.x,y:b.p.y};
        f.guards=f.zones.filter(a=>!a.done&&distance(a,b.p)<32).flatMap(a=>a.guards);
      }
      if(!z||z.bonus||b.g.trike?.riding)return;
      enter(b,z,begin);
    }else if(b.mode==='regroup'){
      if(b.time>=f.next){f.round++;round(b,begin)}
    }
  }
  // Spread reinforcements along the far rim. Keep the pilot's escape lane clear.
  function entrance(b,pack,flank,offset){
    const z=b.slo.active;
    const a=Math.atan2(z.y-b.p.y,z.x-b.p.x)+flank*(.85+.37*Math.sin(pack*3.7))+offset*.16;
    let best,score=-1;
    for(let i=0;i<24;i++){
      const q=point(z,a+(i%2?1:-1)*i*.14,z.r-.5-i%3*.44);
      if(!usable(q)||distance(q,b.p)<6)continue;
      const gap=Math.min(2,...b.enemies.map(e=>distance(e,q)));
      if(gap>score){best=q;score=gap}
      if(gap>=1.4)break;
    }
    return best||point(z,a,z.r-.5);
  }
  function cleared(b){
    const f=b.slo;
    if(f.round+1<f.rounds){
      b.mode='regroup';f.next=b.time+2.6;
    }else{
      b.mode='reward';f.prize={...safe(f.active),id:'core'};
      b.onPickup?.();
    }
  }
  const atBike=b=>b.g.trike&&distance(b.p,b.g.trike)<2.25;
  function drive(b,input,dt){
    const v=b.g.trike;
    const clear=(x,y)=>GasDefense.escapeStep(x,y,b)&&clearSite(b,x,y,.65)&&!PlanetSurface.solidRock(x,y,.64)&&
      !(x>18&&x<27&&Math.abs(y-16.5)<1.25);
    const n=Math.max(1,Math.ceil(dt*120));
    for(let i=0;i<n;i++)SloTrike.step(v,input.forward,input.side,input.fire,dt/n,clear);
    b.p.x=v.x;b.p.y=v.y;b.g.facing=v.yaw;
    FieldKit.advanceSuit(b.kit,dt,false);
    if(!b.kit.health)b.mode='lost';
  }
  function toggleRide(b){
    const v=b.g.trike;
    if(v.riding){
      if(Math.abs(v.speed)>1.5)return;
      const exits=[1,-1,2,0,1.5,-1.5,.5,-.5].map(i=>point(v,v.yaw+i*Math.PI/2,1.65));
      const p=exits.find(q=>GasDefense.escapeStep(q.x,q.y,b)&&usable(q)&&clearSite(b,q.x,q.y));
      if(!p)return;
      Object.assign(b.p,p);
      v.speed=0;v.riding=false;
    }else{
      b.p.x=v.x;b.p.y=v.y;v.riding=true;v.pilot=b.swarm.crew?.major;
    }
    Object.assign(b.g,{vx:0,vy:0,speed:0,facing:v.yaw,jump:0,vz:0});
    b.onGear?.('locker');
    return v.riding?'ride':'park';
  }
  function interact(b){
    const f=b.slo;
    if(b.mode==='reward'){
      if(distance(b.p,f.prize)>2.35)return;
      if(f.active.bonus){
        if(f.active.id==='relay')f.magnetBonus=2;
        else {b.kit.air=FieldKit.airCapacity;b.bag.quartz+=30}
        unlock(b);b.onGear?.('collect');
        return 'cache';
      }
      if(FieldRun.offer(b))return 'draft';
    }else if(b.mode==='roam'){
      if(b.g.trike?.riding)return toggleRide(b);
      const z=inside(b);
      if(z?.bonus){enter(b,z,GasDefense.begin);return 'challenge'}
      const site=nearbySite(b,2.5);
      if(site)return salvage(b,site);
      const n=gatherTarget(b);
      if(n){
        n.taken=true;
        b.drops.push({x:n.x,y:n.y,type:n.type,amount:3,lift:.4});
        return 'gather';
      }
      if(canBoard(b))return 'board';
      if(atBike(b))return toggleRide(b);
    }
  }
  function release(b){
    const f=b.slo,s=b.swarm;
    if(b.mode!=='reward'||!f.active||f.active.bonus||s.run?.cleared!==f.completed||s.run.options)return;
    f.completed++;
    unlock(b);
  }
  function unlock(b){
    const f=b.slo,s=b.swarm;
    delete b.zoneEntry;
    f.active.done=true;f.release={site:f.active,time:b.time};f.watch=null;
    f.active=null;f.prize=null;f.guards=[];s.form=null;s.zoneSeconds=null;
    s.age=0;b.mode='roam';
    // Field patches stabilize damaged suits. Only full servicing erases all wear.
    b.kit.durability+=Math.min(b.rules.repair,Math.max(0,75-b.kit.durability));
    b.kit.shield=Math.min(100,b.kit.shield+b.rules.recharge);
  }
  function goal(b){
    const f=b.slo;
    if(f.prize)return f.prize;
    return f.completed===sites.length?ramp:null;
  }
  function bearing(p,q){
    // The field camera maps positive X to the left.
    return ['서','북서','북','북동','동','남동','남','남서'][(Math.round(Math.atan2(q.y-p.y,q.x-p.x)*4/Math.PI)+8)%8];
  }
  function guidance(b){
    const f=b.slo;
    const next=f.zones.filter(z=>!z.bonus&&!z.done).sort((a,c)=>distance(a,b.p)-distance(c,b.p))[0];
    return next?'필수 신호 · '+bearing(b.p,next)+'쪽':'착륙선 · '+bearing(b.p,ramp)+'쪽';
  }
  function hint(b){
    const f=b.slo,z=f.active;
    if(b.mode==='regroup')return '봉쇄 유지  ·  '+(f.round+2)+'차 군집 도착까지 '+Math.ceil(f.next-b.time)+'초';
    if(b.mode==='reward')return distance(b.p,f.prize)<=2.35?(z.bonus?'E  '+z.bonus+' 획득 · 봉쇄 해제':'E  보상 열기  ·  개조를 하나 선택하면 봉쇄 해제'):'봉쇄 유지  ·  금빛 보상 코어로 이동  '+Math.ceil(distance(b.p,f.prize))+' m';
    if(b.mode==='combat'){
      const {crew,notice}=b.swarm;
      const exposed=crew?.exposedUntil>b.time;
      if(f.difficulty==='hard'&&crew?.driveReady>b.time){
        if(!exposed&&notice?.trait&&notice.until>b.time)return notice.text;
        const seconds=(Math.ceil((crew.driveReady-b.time)*10)/10).toFixed(1);
        const risk=exposed?(crew.overextended?'피격 +75%':'피격 +40%'):'';
        return (risk?risk+'  ·  ':'')+'연속 돌파 주의 '+seconds+'초';
      }
      if(exposed)return '돌파 · 반격에 취약';
      if((notice?.echo||notice?.trait)&&notice.until>b.time)return notice.text;
      const recovery=b.swarm.recovery;
      if(recovery&&b.time-recovery.time<.85)return '시료 회수 · 보호막 +'+recovery.gain;
      if(crew?.major==='bot'&&b.kit.shield>0){
        const drain=FieldCrew.droneLoad(b);
        if(drain)return '드론 가동 · 피격 시 보호막 추가 −'+drain;
      }
    }
    if(b.mode==='combat')return z.name+' 봉쇄  ·  '+(f.round+1)+' / '+f.rounds+' 웨이브';
    if(b.mode!=='roam')return '';
    const n=near(b),target=goal(b),v=b.g.trike,area=inside(b);
    const a=f.outer,site=nearbySite(b,v?.riding?9:2.5),lead=objective(b);
    if(v?.riding){
      const stop=Math.abs(v.speed)>1.5?'Space 제동':'E 하차';
      const tip=area?(area.bonus?'선택 · '+area.name:'필수 · 하차 시 교전'):site?site.name:n?'채집 지점 · 하차 후 E':lead||guidance(b);
      return Math.abs(v.speed).toFixed(1)+' m/s  ·  '+tip+'  /  '+stop;
    }
    if(area?.bonus)return '선택  ·  '+area.name+'  /  E 도전 · '+area.bonus+(atBike(b)?'  /  R 탑승':'');
    if(site)return (site.kind==='vault'&&!a.ore?'':'E  ')+actionText(a,site)+(atBike(b)?'  /  R 탑승':'');
    if(a.last&&b.time-a.last.time<3)return a.last.msg;
    if(n)return 'E  '+(n.type==='brine'?'농축 염수 채취':'석영 결정 채집')+'  ×3';
    if(f.release&&b.time-f.release.time<3)return (f.release.site.bonus||'개조 완료')+'  ·  '+f.release.site.name+' 봉쇄 해제';
    if(canBoard(b))return 'E  회수품 싣고 복귀';
    if(atBike(b))return 'E  정찰 트라이크 탑승';
    if(b.swarm.leg===0&&f.completed===sites.length&&!b.swarm.intel?.keys.includes('slo/liquid'))return Voyage.surveyText(b);
    if(b.swarm.leg===0&&distance(b.p,ramp)<2.3&&f.completed)return '복귀 전 남은 구역 해제  ·  '+f.completed+' / '+sites.length;
    if(distance(b.p,ramp)<2.3&&!f.completed)return 'W  강둑으로 이동  ·  보라색 결정 근처에서 E';
    if(target===ramp)return '필수 구역 해제  ·  '+guidance(b)+'  '+Math.ceil(distance(b.p,ramp))+' m';
    return lead?lead+'  /  '+guidance(b):guidance(b)+'  /  빛나는 자원 근처에서 E';
  }
  const models=new Map();
  function landmark(type,q){
    const {box,cylinder:tube,face}=q;
    const iron=[43,48,58],edge=[146,139,119],stone=[99,65,56],clay=[179,96,53],black=[22,32,42],
      green=[100,255,227],gold=[255,173,47],hot=[255,236,150],ivory=[212,197,164],teal=[28,110,126];
    const tau=Math.PI*2,lit=type.endsWith('+'),light=lit?green:gold;
    const ring=(x,y,z,r,i,count=20)=>[x+r*Math.cos(i*tau/count),y+r*Math.sin(i*tau/count),z];
    const disk=(x,y,z,r,h,col,r2=r)=>tube([x,y,z],[x,y,z+h],r,col,20,r2);
    const crystal=(x,y,z,dx,dy,h,r)=>{
      const pts=(s,w)=>Array.from({length:6},(_,i)=>ring(x+dx*s,y+dy*s,z+h*s,w,i,6));
      const a=pts(0,r),m=pts(.34,r*1.14),b=pts(.79,r*.8),tip=[x+dx,y+dy,z+h];
      for(let i=0;i<6;i++){
        const j=(i+1)%6;
        face([a[i],a[j],m[j],m[i]],[iron,[136,55,24],clay][i%3],7);
        face([m[i],m[j],b[j],b[i]],[gold,[255,110,32],hot][i%3],6);
        face([b[i],b[j],tip],i%2?hot:ivory,6);
      }
    };
    if(type.startsWith('ore')){
      for(let i=0;i<13;i++){
        const [x,y]=ring(0,0,0,.29+.047*i,i*5,13),r=.25+.11*Math.cos(i*7);
        tube([x,y,-.33],[x*1.06,y*1.16,.12+.13*(i%3)],r+.1,[iron,stone,black][i%3],5,r*.75);
        if(!lit&&i<9)crystal(x*.58,y*.58,.13,x*1.3,y*1.1,1.9-i*.14,.24-i*.013);
      }
      if(!lit)crystal(0,0,.09,-.25,.18,2.5,.34);
      return;
    }
    if(type.startsWith('ruin')){
      // Fractured parabolic receiver, torn panels and exposed radial trusses.
      const dish=(r,i)=>{const a=i*tau/24,h=.79*r*r;
        return [Math.cos(a)*r*3.35-.48*h,3.3+Math.sin(a)*r*1.62-.84*h,3.18+Math.sin(a)*r*2.75+.54*h]};
      disk(0,3.2,-1,2.45,1.6,stone,1.83);disk(0,3.2,.6,1.86,.22,edge);
      for(const i of [-1,1]){
        tube([i*1.62,3.2,.55],[i*.5,3.2,3.2],.36,iron,6);
        tube([i*1.62,3,.55],[i*.5,3,3.2],.2,clay,6);
      }
      for(let i=0;i<24;i++){
        const len=[2,3,10,16,17].includes(i)?.39:i===4||i===11?.68:1;
        tube(dish(.1,i),dish(i===3?.5:1,i),.057,black,5);
        for(let j=0;j<3;j++){
          const a=.13+j*.29,z=Math.min(len,a+.28);
          if(z<=a)break;
          const quad=[dish(a,i+.06),dish(z,i+.06),dish(z,i+.94),dish(a,i+.94)];
          face(quad,[edge,ivory,iron,ivory,clay,edge][(i+(j===2?3:0))%6]);
          tube(quad[1],quad[2],.035,iron,4);
        }
        if(len===1)tube(dish(1,i),dish(1,i+1),.085,i%4?iron:clay,6);
        if(i%6===0)tube(dish(.93,i),[-.5,1.35,4.4],.055,iron,5);
      }
      tube([0,3.3,3.18],[-.5,1.35,4.4],.21,black,8,.4);
      tube([-.5,1.35,4.4],[-.56,1.18,4.5],.36,light,10);
      for(let i=0;i<4;i++)box(-3.2,1.2,-.35+i*.59,1.22,1.2,.56,i%2?stone:iron);
      for(let i=0;i<6;i++)tube([-3.6+i*.16,1.2,1.9],[-3.9+i*.24,1.3,2.32+(i%3)*.32],.055,edge,5);
      for(let i=0;i<9;i++)box(2.4+Math.sin(i*2.4)*1.1,1.8+i*.38,-.42,.94,.63,.57+.34*Math.cos(i),i%2?iron:clay);
      disk(0,0,-.65,.79,.98,iron,.51);box(0,0,.33,1.12,.86,.71,black);
      box(0,-.44,.55,.84,.06,.32,teal);box(0,0,1.04,.96,.69,.065,light);
      for(let i=0;i<4;i++)box(-.31+i*.2,-.49,.64,.13,.06,.06,light);
      return;
    }
    // Recessed power station with a segmented pressure collar and three insulated coils.
    const y=2.3;
    for(const [z,r,h,c,end] of [[-.84,3.18,1,iron,2.96],[.16,2.96,.17,edge],[.33,2.77,.44,black],[.77,2.78,.1,light],[.87,2.8,.32,iron,2.45],[1.19,2.34,.1,edge],[1.29,1.94,.17,black]])
      disk(0,y,z,r,h,c,end);
    for(let i=0;i<20;i++){
      const a=ring(0,y,.08,2.87,i),d=ring(0,y,1.15,2.38,i);
      tube(a,d,.28,i%4?ivory:clay,6,.22);
      tube(ring(0,y,1.26,2.25,i),ring(0,y,1.26,1.95,i),.069,i%2?light:iron,5);
    }
    for(let i=0;i<3;i++){
      const [x,v]=ring(0,y,0,1.34,i+.25,3);
      disk(x,v,1.28,.44,1.97,iron);
      for(let j=0;j<8;j++)disk(x,v,1.5+j*.19,.47,.12,j%2?light:clay);
      disk(x,v,3.18,.51,.26,edge,.33);
      tube([x,v,3.37],[0,y,3.86],.1,black,8);
    }
    disk(0,y,3.74,.7,.25,iron);disk(0,y,3.98,.5,.09,light);
    for(let i=0;i<3;i++)box(0,-.63+i*.23,-.34,1.72,.3,.51+i*.12,edge);
    box(0,-.28,.28,1.34,.62,.96,black);box(0,-.61,.52,1.13,.05,.55,light);
  }
  function model(type){
    if(models.has(type))return models.get(type);
    const q=SloCrawler.shapes(),metal=[39,56,74],trim=[201,158,92],gold=[255,217,104];
    if(['ore','vault','ruin'].includes(type.replace('+','')))landmark(type,q);
    else if(type==='quartz'){
      for(let i=0;i<7;i++){
        const x=Math.cos(2.4*i)*.14*Math.sqrt(i),y=Math.sin(2.4*i)*.14*Math.sqrt(i);
        const h=.88-.08*i;
        q.cylinder([x,y,-.19],[x*1.6,y*1.6,h],.15,[112,101,202],5,.115);
        q.cylinder([x*1.6,y*1.6,h],[x*1.75,y*1.75,h+.21],.115,[218,189,255],5,.004);
      }
    }else{
      const prize=type==='prize',r=prize?.77:.53;
      const glow=prize?gold:[82,243,246];
      for(const [i,c] of [metal,trim,metal,glow].entries())
        q.cylinder([0,0,i*.12-.17],[0,0,i*.12+.02],r*(1-i*.12),c,8);
      for(let i=0;i<4;i++){
        const x=r*.62*Math.cos(i*Math.PI/2),y=r*.62*Math.sin(i*Math.PI/2);
        q.box(x,y,.39,.14,.14,.55,metal);
        q.box(x,y,.68,.14,.14,.09,glow);
      }
      if(prize){
        q.cylinder([0,0,.69],[0,0,1.23],.01,gold,5,.38);
        q.cylinder([0,0,1.23],[0,0,1.73],.38,[255,245,182],5,.01);
      }else q.cylinder([0,0,.33],[0,0,.76],.22,glow,10,.19);
    }
    models.set(type,q);return q;
  }
  function terrain(b,submit){
    const f=b.slo;
    for(const n of f.outer.sites){
      if(!visible(f.outer,n)||distance(b.p,n)>36)continue;
      const m=model(n.kind+(n.done?'+':''));
      const lift=n.kind==='vault'?4.2*(1-Math.min(1,(b.time-(n.found??b.time))/1.45))**2:0;
      const pos=[n.x,n.y,PlanetSurface.height(n.x,n.y)-lift];
      if(submit){
        for(const face of m.faces)submit({...face,p:face.p.map(v=>v.map((x,i)=>x+pos[i]))});
      }else{
        m.mesh??=SceneGraphics.build(m.faces);
        SceneGraphics.draw(m.mesh,pos);
      }
    }
    for(const n of f.prize?[...f.nodes,f.prize]:f.nodes){
      if(n.taken||distance(b.p,n)>36)continue;
      const m=model(n.type||'prize'),pos=[n.x,n.y,PlanetSurface.height(n.x,n.y)];
      if(submit){
        for(const face of m.faces)submit({...face,p:face.p.map(v=>v.map((x,i)=>x+pos[i]))});
      }else{
        m.mesh??=SceneGraphics.build(m.faces);
        SceneGraphics.draw(m.mesh,pos);
      }
    }
  }
  function overlay(c,b,pt,scale){
    const f=b.slo,t=b.time;
    c.save();
    const line=(a,v,width,color)=>{
      if(!a||!v)return;
      c.beginPath();c.moveTo(...a);c.lineTo(...v);c.strokeStyle=color;c.lineWidth=width*scale;c.stroke();
    };
    // Only a physical seal is visible. A dormant encounter has no marker.
    const z=f.active||f.release?.site;
    const opening=f.release?1-(t-f.release.time)/.78:0;
    if(f.active||opening>0){
      const color=f.active?'#ff7645':'#74ffdb';
      const at=(i,h)=>{
        const p=point(z,i*Math.PI/48,z.r);
        return pt(p.x,p.y,h);
      };
      c.globalAlpha=f.active?1:opening;
      for(let i=0;i<96;i++){
        const a=at(i,.09),v=at(i+1,.09);
        if(!a||!v)continue;
        const h=.85+.18*Math.sin(i*.58-t*3);
        const lo=at(i,h),hi=at(i+1,h);
        if(!lo||!hi)continue;
        const g=c.createLinearGradient(...a,...lo);
        g.addColorStop(0,color+'72');g.addColorStop(1,color+'00');
        c.fillStyle=g;c.beginPath();for(const p of [a,v,hi,lo])c.lineTo(...p);c.fill();
        if(i%3===0)line(a,lo,1.3,color+'92');
        if(f.active&&i%2===0){
          const wave=(t*.85+i*.381)%1;
          if(z.type==='brine'||!z.type&&i%4===0){
            const crest=at(i,.22+.72*wave),foam=at(i,.12+.65*wave);
            c.globalAlpha=1-wave;line(foam,crest,2.5,'#8bfff5');c.globalAlpha=1;
          }else if(i%4===2){
            const tip=at(i,h*.78),left=at(i-.49,.08),right=at(i+.49,.08);
            if(tip&&left&&right){
              c.beginPath();c.moveTo(...left);c.lineTo(...tip);c.lineTo(...right);
              c.fillStyle='#be84ff88';c.fill();line(left,tip,1.45,'#edd2ff');
            }
          }
        }
        line(a,v,6,color+'46');line(a,v,1.7,color);
      }
      c.globalAlpha=1;
    }
    function beacon(n,prize){
      const d=distance(n,b.p);
      if(!prize&&(d>11||n.taken||f.active))return;
      const ink=prize?'#ffda75':n.type==='brine'?'#77fff0':'#dfb8ff';
      const top=pt(n.x,n.y,(prize?2.75:1.4)+.1*Math.sin(t*3+n.x)),low=pt(n.x,n.y,.54);
      if(!top||!low)return;
      c.save();
      c.shadowColor=ink;c.shadowBlur=8;
      if(prize){
        line(low,top,23,ink+'28');line(low,top,3,ink);
        for(let i=0;i<12;i++){
          const a=i*2.4+t*1.5,v=(i/12+t*.64)%1;
          const p=pt(n.x+Math.sin(a)*.64,n.y+Math.cos(a)*.64,v*2.8);
          if(p){c.fillStyle=ink;c.fillRect(p[0],p[1],2.3*scale,2.3*scale)}
        }
      }
      c.translate(...top);c.rotate(Math.PI/4);c.scale(scale,scale);
      const r=prize?9:4.5;
      c.fillStyle='#081529df';c.fillRect(-r,-r,2*r,2*r);
      c.strokeStyle=ink;c.lineWidth=2;c.strokeRect(-r,-r,2*r,2*r);
      c.fillStyle=ink;c.fillRect(-r*.48,-r*.48,r*.96,r*.96);
      c.restore();
    }
    if(!f.active&&f.outer){
      const a=f.outer,ink='#ffe2a0',cyan='#88ffed';
      function tag(p,title,accent){
        if(!p)return;
        c.save();c.translate(...p);c.scale(scale,scale);
        c.textAlign='center';c.textBaseline='middle';
        c.font='bold 15px "Malgun Gothic", sans-serif';
        const w=c.measureText(title).width/2+18;
        c.fillStyle='#041426eb';c.beginPath();
        for(const [x,y] of [[-w,-15],[w-6,-15],[w,-9],[w,15],[-w+6,15],[-w,9]])c.lineTo(x,y);
        c.closePath();c.fill();
        c.fillStyle=accent;c.fillRect(-w+6,14,2*w-6,1.7);c.fillText(title,0,0);
        c.restore();
      }
      for(const n of a.sites){
        if(!n.seen||distance(n,b.p)>18)continue;
        const ore=n.kind==='ore',mast=n.kind==='ruin',accent=n.done?cyan:ink;
        if(!n.done||t-n.used<2.1){
          const burst=n.done&&ore,dt=t-n.used;
          c.save();c.globalCompositeOperation='lighter';
          for(let i=0;i<(burst?48:23);i++){
            const v=burst?dt/1.48:(i*.618+t*.53)%1,az=i*2.4+t*.68,r=(ore?.92:1.3)*(burst?.4+v*2.5:.23+i%5*.18);
            if(v>=1)continue;
            const x=n.x+r*Math.cos(az),y=n.y+Math.sin(az)*r+(ore||mast?0:2.3);
            const h=burst?.22+v*(7+i%8)-v*v*13:.15+v*(ore?3:mast?2.2:4.6);
            if(h<0)continue;
            c.globalAlpha=burst?1-v:Math.sin(Math.PI*v)*.84;
            line(pt(x,y,h),pt(x+.05*Math.cos(az),y,h+(burst?.23:.09)),burst?3:1.8,burst?ink:accent);
          }
          if(n.done&&!ore){
            for(let i=0;i<2;i++){
              const v=(dt*.74+i*.5)%1,r=.35+v*(mast?4:3);
              c.globalAlpha=1-v;
              let prev;
              for(let k=0;k<=40;k++){
                const angle=k*Math.PI/20;
                const q=pt(n.x+Math.cos(angle)*r,n.y+(mast?1.35:2.3)+Math.sin(angle)*r,4.2+v);
                line(prev,q,2.3,cyan);prev=q;
              }
            }
          }
          c.restore();
        }
        if(!n.done&&distance(n,b.p)<11)
          tag(pt(n.x,n.y+(ore?0:2),ore?3.5:mast?7.1:5.4),n.name,accent);
      }
      if(a.last&&t-a.last.time<2.85){
        c.save();c.globalAlpha=Math.min(1,(2.85-t+a.last.time)*3);
        tag([c.canvas.width*.5,c.canvas.height*.19],a.last.msg,cyan);
        c.restore();
      }
    }
    if(f.prize)beacon(f.prize,true);
    for(const n of f.nodes)beacon(n,false);
    const v=b.g.trike;
    if(v?.riding&&Math.abs(v.speed)>1){
      const speed=Math.abs(v.speed),yaw=v.yaw+(v.speed<0?Math.PI:0);
      const wet=PlanetSurface.height(v.x,v.y)<-1.6;
      for(let i=0;i<26;i++){
        const age=(v.time*1.8+i*.618)%1,side=i%2?1:-1;
        const along=-.8-speed*.38*age,across=side*(.54+.85*age)+.19*Math.sin(i*8);
        const q=pt(v.x+along*Math.cos(yaw)-across*Math.sin(yaw),v.y+along*Math.sin(yaw)+across*Math.cos(yaw),.18+age*.48);
        if(!q)continue;
        const radius=(4+age*18)*scale,g=c.createRadialGradient(...q,0,...q,radius);
        g.addColorStop(0,wet?'#b6faff':'#f8c293');g.addColorStop(1,wet?'#b6faff00':'#f8c29300');
        c.globalAlpha=.33*Math.min(1,speed/6)*(1-age);c.fillStyle=g;
        c.fillRect(q[0]-radius,q[1]-radius,2*radius,2*radius);
      }
      c.globalAlpha=1;
    }
    if(v&&!v.riding&&!f.active&&distance(v,b.p)<12){
      const q=pt(v.x,v.y,2.05+.07*Math.sin(t*3));
      if(q){
        c.translate(...q);
        c.font='bold '+Math.round(13*scale)+'px sans-serif';
        c.textAlign='center';c.textBaseline='middle';
        const alternate=inside(b)?.bonus||nearbySite(b,2.5)||near(b)||canBoard(b);
        const key=globalThis.PilotInput?.binding?.('wave',alternate?'R':'E')??(alternate?'R':'E');
        const label=(atBike(b)?key+'  ':'')+'트라이크';
        const width=c.measureText(label).width+20*scale;
        c.fillStyle='#071728e6';c.fillRect(-width/2,-13*scale,width,26*scale);
        c.fillStyle='#ffce80';c.fillRect(-width/2,12*scale,width,1.5*scale);
        c.fillText(label,0,0);
      }
    }
    c.restore();
  }
  function map(c,b,sx,sy,scale){
    c.save();
    const z=b.slo.active;
    if(z){
      c.beginPath();c.arc(sx(z.x),sy(z.y),z.r*scale,0,Math.PI*2);
      c.strokeStyle='#ff7756';
      c.lineWidth=2;c.setLineDash([]);c.stroke();
    }
    for(const n of b.slo.nodes){
      if(n.taken)continue;
      c.fillStyle=n.type==='brine'?'#78ffff':'#d7b1ff';
      c.fillRect(sx(n.x)-2,sy(n.y)-2,4,4);
    }
    const v=b.g.trike;
    for(const n of b.slo.outer.sites){
      if(!n.seen||n.done&&n.kind==='ore')continue;
      const x=sx(n.x),y=sy(n.y);
      c.fillStyle=n.done?'#87b6bc':'#ffda8c';
      c.fillRect(x-4,y-4,8,8);
      c.fillStyle='#122638';c.fillRect(x-2,y-2,4,4);
    }
    if(v&&!v.riding){
      const x=sx(v.x),y=sy(v.y);
      c.translate(x,y);c.rotate(v.yaw);
      c.beginPath();c.moveTo(6,0);c.lineTo(-4,5);c.lineTo(-4,-5);c.closePath();
      c.fillStyle='#ffce80';c.fill();c.strokeStyle='#081728';c.lineWidth=1.4;c.stroke();
    }
    c.restore();
  }
  return {rules,packs,leader,bypass,separate,get bounds(){return PlanetSurface.patrolBounds},required:sites.length,
    start,clearSite,upgradeMap,atBike,toggleRide,drive,walk,contain,entrance,constrain,inSeal,cleared,interact,gatherTarget,release,goal,hint,terrain,overlay,map};
})();
