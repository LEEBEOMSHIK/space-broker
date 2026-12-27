/* Playtest equipment and targets live in the same metre coordinates as the surveyor. */
const FieldKit=(()=>{
  const tools=[
    {assetId:'baton',name:'충격봉',range:1.95,interval:.82,damage:2,hold:.075,push:.96,stagger:.30},
    {assetId:'pulse',name:'펄스 발사기',range:38,interval:.36,damage:3,cost:1,push:.84,stagger:.23},
    {assetId:'drill',name:'채광 드릴',range:3.6,interval:.23},
    {assetId:'collector',name:'휴대용 채집기',range:3.2}
  ];
  const coilBaton={...tools[0],assetId:'coilBaton',name:'공진 충격봉',damage:3,hold:.110,push:1.8,stagger:.46,enhanced:true};
  const heavyPulse={...tools[1],assetId:'heavyPulse',name:'집속 펄스 발사기',damage:5,cost:2,interval:.50,push:2.45,stagger:.48,enhanced:true};
  const closeTools={
    moon:{...tools[0],assetId:'moon',name:'월광검',interval:.88},
    gravity:{...tools[0],assetId:'gravity',name:'중력 망치',interval:1.62}
  };
  const ranged={
    prism:{...tools[1],assetId:'prism',name:'빙결 프리즘',cost:2,interval:.58,recoil:.72},
    nova:{...tools[1],assetId:'nova',name:'성운 투사기',cost:3,interval:.91,recoil:1.62},
    scatter:{assetId:'scatter',name:'산탄 펄스',range:15,interval:.72,damage:3,cost:2,speed:53,push:.57,stagger:.48,spread:.27,noise:21,recoil:1.55},
    lance:{assetId:'lance',name:'정밀 광선총',range:95,interval:1.15,damage:6,cost:3,speed:225,push:3.25,stagger:.54,noise:24,recoil:1.25},
    hush:{assetId:'hush',name:'저소음 위상침',range:25,interval:.85,damage:2,unawareBonus:3,cost:2,speed:70,push:.16,stagger:.18,noise:0,recoil:.25}
  };
  const upgradeCost=3;
  function equipped(k,slot=k.tool){
    if(slot===0&&Object.hasOwn(closeTools,k.meleeId))return closeTools[k.meleeId];
    if(slot===0&&k.coil)return coilBaton;
    if(slot===1&&ranged[k.ranged])return ranged[k.ranged];
    if(slot===1&&k.hasHeavy&&k.heavySelected)return heavyPulse;
    return tools[slot];
  }
  function availableShots(k){return Math.floor((k.ammo||0)/equipped(k,1).cost)}
  // One trigger action, even for a spread or a shot that hits cover.
  function spendShot(k){
    const cost=equipped(k,1).cost;
    if(k.ammo<cost)return false;
    k.ammo-=cost;
    return true;
  }
  function selectRanged(k,id){
    if(k.cooldown>0||!(id==='pulse'||Object.hasOwn(ranged,id)))return false;
    select(k,1);k.ranged=id;k.heavySelected=false;k.fx=null;
    notify(k,equipped(k).name+' 장착');return true;
  }
  function upgradeBaton(k){
    if(k.coil||k.cooldown>0||k.ore<upgradeCost)return false;
    k.ore-=upgradeCost;k.coil=true;select(k,0);
    notify(k,'공진 코일 장착 · 충격봉 개량 완료');return true;
  }
  function salvageLauncher(k){
    if(k.hasHeavy)return false;
    k.hasHeavy=true;k.heavySelected=true;k.ranged='pulse';select(k,1);
    notify(k,'잔해에서 집속 펄스 발사기 회수 · 1회 발사에 전지 2개');return true;
  }
  const airCapacity=600,normalPressure=30;
  function serviceSuit(k){
    Object.assign(k,{health:100,shield:100,durability:100,stamina:100,air:airCapacity,
      pressure:normalPressure,airRate:1,leaking:false,winded:false,exposure:0});
  }
  // Field and wave loadouts use separate objects. Transfer damage only, never
  // wave-specific weapons, temporary perks, or spare-ammo counters.
  function suitCondition(k){
    const condition={};
    for(const key of ['health','durability','shield']){
      if(Number.isFinite(k[key]))condition[key]=Math.max(0,Math.min(100,k[key]));
    }
    return condition;
  }
  function damageSuit(k,damage){
    const absorbed=Math.min(k.shield,damage);
    k.shield-=absorbed;
    const wear=Math.min(k.durability,damage-absorbed);
    k.durability-=wear;
    return {absorbed,wear};
  }
  function hitSuit(k,damage){
    const {absorbed}=damageSuit(k,damage);
    const injury=damage-absorbed;
    if(injury>0){
      k.health=Math.max(0,k.health-injury);
      k.leaking=true;
    }
  }
  function advanceSuit(k,dt,running){
    const risks=FieldEnvironment.hazards(k.region,k.mods);
    k.exposure=Math.max(0,k.exposure+(risks.length?dt:-dt*2));
    if(k.exposure>6&&risks.length){
      k.health=Math.max(0,k.health-dt*3*risks.length);
      if(k.region.pressure>FieldEnvironment.limits(k.mods).pressure)k.leaking=true;
    }
    k.stamina=Math.max(0,Math.min(100,k.stamina+(running?-8:6)*dt));
    if(!k.stamina)k.winded=true;
    if(k.stamina>=20)k.winded=false;
    k.airRate=(running?1.6:1)+(k.leaking?1:0);
    k.air=Math.max(0,k.air-k.airRate*dt);
    if(k.leaking)k.pressure=Math.max(12,k.pressure-.45*dt);
    if(!k.air||k.pressure<18)k.health=Math.max(0,k.health-4*dt);
  }
  function drone(x,y){
    return {kind:'drone',name:'경계 드론',x,y,bx:x,by:y,h:1.35,hp:5,max:5,flash:0,alert:false,charge:0,wait:0};
  }
  function start(p,ore,home,yaw=0){
    const node=(x,y)=>({kind:'ore',name:'전도성 광맥',x,y,h:.85,hp:6,max:6,flash:0});
    const g={jump:0};let first=node(p.x+2.7,p.y-.7);
    if(home)for(let i=0;i<12;i++){
      const angle=yaw+.34+i*Math.PI/6,candidate=node(p.x+3.2*Math.cos(angle),p.y+3.2*Math.sin(angle));
      if(clear(p,g,candidate,home)){first=candidate;break}
    }
    const kit={tool:0,ranged:'pulse',ammo:8,shots:[],ore:0,cooldown:0,fx:null,notice:'',noticeTime:0,
      targets:[first,node(ore.x,ore.y),drone(p.x+12,p.y+1.4),drone(ore.x-7,ore.y-4)],
      picks:[],focus:null,danger:0,region:FieldEnvironment.regions.slo,mods:{thermal:false,pressure:false,cryo:false},stores:{},
      liquidSample:null,gasSample:null,samples:new Map(),analysis:null,liquidLitres:0,gasFill:0,module:'water',flow:0,pumpTime:0,intake:null,block:''};
    serviceSuit(kit);
    return kit;
  }
  function startRange(k,p,g,home){
    // Choose a firing lane with a clear view of every station on this terrain.
    for(let i=0;i<32;i++){
      const yaw=i*Math.PI/16,c=Math.cos(yaw),s=Math.sin(yaw);
      const targets=[[10,-1.7],[10,0],[10,1.7],[19,-6],[20,-9],[66,8]].map(([forward,side])=>
        drone(p.x+c*forward-s*side,p.y+s*forward+c*side));
      k.targets=targets;g.yaw=g.facing=yaw;
      if(targets.every(t=>clear(p,g,t,home)))break;
    }
    g.first=true;g.tilt=0;k.rangeTrial=true;k.ammo=60;selectRanged(k,'scatter');
  }
  function notify(k,text){k.notice=text;k.noticeTime=1.4}
  const vent={kind:'gas',name:'기체 분출구',x:25,y:19.4};
  function waterSource(p,yaw){
    const x=p.x+Math.cos(yaw)*.85,mid=PlanetSurface.creek(x);
    return {kind:'water',name:'수로 · 액체 채취 지점',x,y:mid+Math.max(-.85,Math.min(.85,p.y-mid))};
  }
  function collect(k,p,yaw,held,selected,dt,jump=0){
    const auto=k.autoTarget;
    const result=sampleSource(k,p,yaw,held||!!auto,auto||selected,dt,jump);
    if(auto&&!k.flow)stopGather(k);
    // Trigger release and mechanical run-down continue after the valve closes.
    const active=!!k.flow;
    k.valve=Math.max(0,Math.min(1,(k.valve||0)+dt*(active?4.9:-3.9)));
    const gas=k.module==='gas';
    const speed=active?(gas?17+10*k.gasFill:10.6):0;
    k.motor=(k.motor||0)+(speed-(k.motor||0))*(1-Math.exp(-dt*(active?15:gas?5:10)));
    if(k.motor<.025)k.motor=0;
    k.rotor=((k.rotor||0)+k.motor*dt)%(Math.PI*2);
    return result;
  }
  function sampleSource(k,p,yaw,held,selected,dt,jump){
    const water=waterSource(p,yaw);
    const distance=t=>Math.hypot(t.x-p.x,t.y-p.y,
      (t.kind==='water'?-1.7:PlanetSurface.height(t.x,t.y)+.32)-PlanetSurface.height(p.x,p.y)-jump);
    const ventDistance=distance(vent);
    let target=selected||(ventDistance<1.9||ventDistance<distance(water)?vent:water);
    k.flow=0;k.intake=null;k.block='';
    if(k.tool!==3)return;
    if(distance(target)>tools[3].range){
      if(selected||k.region.pressure<5)return;
      target={kind:'gas',ambient:true,x:p.x+Math.cos(yaw),y:p.y+Math.sin(yaw)};
    }
    k.intake=target;k.module=target.kind;
    const liquid=target.kind==='water',sample=FieldEnvironment.reading(k.region,liquid?'liquid':target.ambient?'ambient':'vent');
    const storage=liquid?k.liquidSample:k.gasSample;
    if(liquid&&sample.temperature<120&&!k.mods.cryo)k.block='극저온 채집 키트 필요';
    else if(storage&&storage.key!==sample.key)k.block='다른 채취원의 시료 보관 중 · 먼저 하역하세요';
    if(k.block)return;
    if(!held)return;
    if(target.kind==='water'&&k.liquidLitres<4){
      if(!storage)k.liquidSample={...sample,x:target.x,y:target.y};
      k.flow=.9;k.liquidLitres=Math.min(4,k.liquidLitres+k.flow*dt);
      if(k.liquidLitres===4)k.flow=0;
    }else if(target.kind==='gas'&&k.gasFill<1){
      if(!storage)k.gasSample={...sample,x:target.ambient?p.x:target.x,y:target.ambient?p.y:target.y};
      k.flow=(target.ambient?.035:.20)*(1+.21*Math.sin(k.pumpTime*13))*(1-.42*k.gasFill);
      k.gasFill=Math.min(1,k.gasFill+k.flow*dt);
      if(k.gasFill===1)k.flow=0;
    }
    if(k.flow)k.pumpTime+=dt;
    const collected=liquid?k.liquidSample:k.gasSample;
    if(collected&&!FieldEnvironment.identified(k,collected)&&FieldEnvironment.recognizes(k,collected)){
      const previous=k.samples.get(collected.key);
      if(previous?.pending)k.stores[collected.id]=(k.stores[collected.id]||0)+previous.pending;
      k.samples.set(collected.key,{sample:collected,pending:0,identified:true});
      if(k.analysis?.key===collected.key)k.analysis=null;
      return collected;
    }
  }
  // Hand and baton share one pose curve in both cameras and in hit detection.
  const poses=[[0,.16,.26],[.30,1.98,.95],[.38,1.57,.84],[.62,-1.21,-.27],[.72,-1.48,-.33],[1,.16,.26]];
  const moonPoses=[[0,.16,.26],[.15,1.49,.68],[.41,-1.49,-.24],[.49,-1.49,-.22],[.76,1.48,.48],[1,.16,.26]];
  const hammerPoses=[[0,.16,.26],[.35,.46,1.29],[.43,.23,1.21],[.57,0,-.83],[.72,0,-.83],[1,.16,.26]];
  function batonPose(t,id){
    const path=id==='moon'?moonPoses:id==='gravity'?hammerPoses:poses;
    const end=path.findIndex((v,i)=>i>0&&v[0]>=t);
    if(end<0)return path[0].slice(1);
    const a=path[end-1],b=path[end],u=Math.max(0,(t-a[0])/(b[0]-a[0])),s=u*u*(3-2*u);
    return [a[1]+(b[1]-a[1])*s,a[2]+(b[2]-a[2])*s];
  }
  function top(t){return PlanetSurface.height(t.x,t.y)+t.h}
  function strikeDrone(t,p,tool,weapon,effect){
    const yaw=Math.atan2(t.y-p.y,t.x-p.x),x=Math.cos(yaw),y=Math.sin(yaw);
    const melee=tool===0,center=top(t);
    const point=[t.x-.40*x,t.y-.40*y,center+.04];
    const damage=weapon.damage+(t.alert?0:weapon.unawareBonus||0);
    t.hp=Math.max(0,t.hp-damage);t.alert=true;t.flash=.22;
    // A sweeping contact throws the shell sideways; a pulse pushes it down range.
    t.charge=0;
    t.reaction={age:0,tool,enhanced:weapon.enhanced,point,height:t.h,push:weapon.push,stagger:weapon.stagger,
      dx:melee?.52*x+.85*y:x,dy:melee?.52*y-.85*x:y};
    effect(t.hp?'hit':'break',melee?'baton':weapon===ranged.hush?'hush':'launcher',weapon.enhanced);
    return point;
  }
  // Roll is measured around the drone's longitudinal axis. Keep angular momentum
  // across hits so a second volley can interrupt a recovery already in progress.
  function scatterContact(t,ray){
    const r=t.reaction,side=ray.side,previous=t.attitude;
    t.attitude={yaw:Math.atan2(r.dy,r.dx),side,bank:previous?.bank||0,
      rate:(previous?.rate||0)-side*(t.hp?10:3.9),vz:(previous?.vz||0)-.9,
      age:0,hover:previous?.hover??t.h,groundAge:null,grounded:false};
    r.point=[t.x-.24*r.dx-.66*side*r.dy,t.y-.24*r.dy+.66*side*r.dx,top(t)+.04];
  }
  // The rim and the raised armour shoe use the same local coordinates as the mesh.
  function crashOffset(a,body){
    const x=body?.18:.03,y=(body?.24:1.06)*a.side,z=body?.46:.055;
    const lateral=y*Math.cos(a.bank)-z*Math.sin(a.bank);
    return [x*Math.cos(a.yaw)-lateral*Math.sin(a.yaw),x*Math.sin(a.yaw)+lateral*Math.cos(a.yaw),
      y*Math.sin(a.bank)+z*Math.cos(a.bank)];
  }
  function pinRim(t,a){
    const [x,y,z]=crashOffset(a,false);
    t.x=a.pod.point[0]-x;t.y=a.pod.point[1]-y;
    t.h=a.pod.point[2]-z-PlanetSurface.height(t.x,t.y);
  }
  function advanceWreck(t,a,h){
    if(!a.pod){
      a.rate+=(-a.side*4-a.rate*2.2)*h;a.bank+=a.rate*h;
      a.vz-=(a.age<.16?2.8:8.8)*h;t.h+=a.vz*h;
      const [ox,oy,oz]=crashOffset(a,false),x=t.x+ox,y=t.y+oy,z=PlanetSurface.height(x,y);
      if(top(t)+oz>z)return 0;
      a.pod={point:[x,y,z],time:a.age};a.grounded=true;a.groundAge=0;
      a.vz=0;a.rate=-a.side*Math.max(1.55,Math.abs(a.rate)*.54);
      pinRim(t,a);return 1;
    }
    a.groundAge+=h;
    if(a.settled)return 0;
    // The first rim remains planted. Gravity accelerates the centre of mass over it.
    a.rate-=a.side*(2.8+5*Math.max(0,-Math.cos(a.bank)))*h;
    const previous=a.bank;
    a.bank+=a.rate*h;pinRim(t,a);
    function shoe(){
      const [ox,oy,oz]=crashOffset(a,true),x=t.x+ox,y=t.y+oy,z=PlanetSurface.height(x,y);
      return {point:[x,y,z],gap:top(t)+oz-z};
    }
    if(shoe().gap>0)return 0;
    // Resolve the contact angle on uneven ground instead of sinking the armour through it.
    let clear=previous,inside=a.bank;
    for(let i=0;i<8;i++){
      a.bank=(clear+inside)*.5;pinRim(t,a);
      if(shoe().gap>0)clear=a.bank;else inside=a.bank;
    }
    a.bank=clear;pinRim(t,a);
    if(!a.body){
      a.body={point:shoe().point,time:a.age};a.rate*=-.19;return 2;
    }
    a.settled=true;a.rate=0;return 0;
  }
  function updateAttitude(t,dt){
    const a=t.attitude;
    let landed=0;
    if(a.settled&&a.age-a.body.time>1)return 0;
    const count=Math.max(1,Math.ceil(dt*120)),h=dt/count;
    for(let i=0;i<count;i++){
      a.age+=h;
      if(t.hp){
        const restoring=a.age>.18;
        const acceleration=restoring?-37*a.bank-5.9*a.rate:-6.4*a.rate;
        a.rate+=acceleration*h;a.bank+=a.rate*h;
        a.vz+=((restoring?19*(a.hover-t.h):0)-4*a.vz-4*Math.abs(Math.sin(a.bank)))*h;
        t.h+=a.vz*h;
      }else{
        landed|=advanceWreck(t,a,h);
      }
    }
    if(t.hp&&a.age>1.22&&Math.abs(a.bank)<.055&&Math.abs(a.rate)<.36)t.attitude=null;
    return landed;
  }
  function advanceImpact(t,dt,home){
    const r=t.reaction,prev=r.age;
    r.age+=dt;
    // Integrate a braking impulse over the frame. Picking, range and rendering now share the displaced position.
    const remaining=age=>Math.max(0,1-age/r.stagger)**3;
    const travel=r.push*(remaining(prev)-remaining(r.age));
    if(travel>0&&!t.attitude?.pod){
      const x=t.x+r.dx*travel,y=t.y+r.dy*travel,z=top(t);
      if(PlanetSurface.clearSight([t.x,t.y,z],[x+r.dx*.45,y+r.dy*.45,z],home)){t.x=x;t.y=y}
    }
    if(r.age>=.68)t.reaction=null;
    return r.age<r.stagger;
  }
  function clear(p,g,t,home){
    return PlanetSurface.clearSight([p.x,p.y,PlanetSurface.height(p.x,p.y)+g.jump+1.4],[t.x,t.y,top(t)],home);
  }
  function usable(k,p,g,t,home){
    if(!t||!t.hp||k.tool===3||(k.tool===2)!==(t.kind==='ore'))return false;
    return distance(p,g,t)<=equipped(k).range&&clear(p,g,t,home);
  }
  function distance(p,g,t){
    const horizontal=Math.max(0,Math.hypot(t.x-p.x,t.y-p.y)-(t.kind==='ore'?1:0));
    return Math.hypot(horizontal,top(t)-PlanetSurface.height(p.x,p.y)-g.jump-1.4);
  }
  function focus(k,p,g,home){
    let best=null,score=Infinity;
    for(const t of k.targets){
      if(!usable(k,p,g,t,home))continue;
      const dx=t.x-p.x,dy=t.y-p.y,d=Math.hypot(dx,dy);
      const bearing=Math.abs(Math.atan2(Math.sin(Math.atan2(dy,dx)-g.yaw),Math.cos(Math.atan2(dy,dx)-g.yaw)));
      const pitch=Math.abs(Math.atan2(top(t)-PlanetSurface.height(p.x,p.y)-g.jump-1.4,d)+g.tilt);
      if(bearing>(k.tool===1?.21:k.tool===2?1.45:.88)||(k.tool!==2&&pitch>(k.tool===1?.32:.95)))continue;
      const rank=bearing+pitch*.25+d*.004;if(rank<score){score=rank;best=t}
    }
    return best;
  }
  function stopGather(k){
    if(!k?.autoTarget)return;
    k.autoTarget=null;
    k.flow=0;
    releaseDrill(k);
  }
  function toggleGather(k,p,g,home,target){
    if(k.autoTarget){stopGather(k);return}
    if(target?.kind==='ore')select(k,2);
    else if(target?.kind==='water'||target?.kind==='gas')select(k,3);
    if(k.tool===2){
      const vein=target||focus(k,p,g,home);
      if(vein?.kind==='ore'&&usable(k,p,g,vein,home))k.autoTarget=vein;
    }else if(k.tool===3){
      // Resolve once, before pumping. Looking around must not change the
      // recorded source or start sampling the atmosphere after a full tank.
      sampleSource(k,p,g.yaw,false,target,0,g.jump);
      if(k.intake&&!k.block&&(k.module==='water'?k.liquidLitres<4:k.gasFill<1))k.autoTarget=k.intake;
    }
  }
  function select(k,index){stopGather(k);if(k.tool!==index){k.fx=null;k.intake=null;k.flow=0;k.motor=k.valve=0}k.tool=index;k.focus=null;k.noticeTime=0}
  function refill(k){
    if(k.ore===0){notify(k,'채광한 광석 1개가 필요합니다');return false}
    k.ore--;k.ammo+=4;notify(k,'전지 4개 충전');return true;
  }
  function alignDrill(fx,p,g){
    const dx=fx.end[0]-p.x,dy=fx.end[1]-p.y,c=Math.cos(fx.yaw),s=Math.sin(fx.yaw);
    fx.socketTarget=[c*dx+s*dy,-s*dx+c*dy,fx.end[2]-PlanetSurface.height(p.x,p.y)-g.jump];
    g.facing=fx.yaw;
  }
  function releaseDrill(k){
    const fx=k?.fx;
    if(!fx?.vein||fx.broken||fx.released)return;
    fx.released=true;
    fx.life=Math.min(fx.life,.12);
  }
  function cutOre(k,p,g,t,effect,onOre){
    const yaw=Math.atan2(t.y-p.y,t.x-p.x),c=Math.cos(yaw),s=Math.sin(yaw);
    // Drill the exposed central spire above the smaller surrounding crystals.
    const ground=PlanetSurface.height(t.x,t.y),eye=[p.x+.39*c-.29*s,p.y+.39*s+.29*c,PlanetSurface.height(p.x,p.y)+g.jump+1.14];
    const aim=[t.x,t.y,ground+(typeof SloGeology==='undefined'?.42:.81)],end=PlanetSurface.oreContact(t,eye,aim);
    const previous=k.fx,continuing=previous?.vein===t&&!previous.released&&previous.life>0;
    t.hp--;
    const bites=t.max-t.hp;
    k.fx={tool:2,life:.36,vein:t,continuing,runTime:continuing?previous.runTime:0,bites,end,hit:true,yaw,pitch:0,broken:!t.hp};
    alignDrill(k.fx,p,g);
    const cracks=t.cut?.cracks||[];
    const angle=bites*2.4;
    const crack=[end];
    for(let i=1;i<=5;i++){
      const radius=i*(.065+bites*.012),side=radius*Math.cos(angle)+.055*Math.sin(i*2.5+bites);
      crack.push(PlanetSurface.oreContact(t,eye,[aim[0]-side*s,aim[1]+side*c,aim[2]+radius*Math.sin(angle)]));
    }
    cracks.push(crack);
    t.cut={age:0,end,cracks,yaw,bites};
    t.flash=.16;
    if(t.hp){notify(k,'채굴 '+Math.round(100*bites/t.max)+'%');return}
    effect('fracture','auger');
    stopGather(k);
    k.ore+=3;onOre();notify(k,'광맥 채굴 완료 · 전도성 광석 +3');
  }
  function use(k,p,g,home,effect,onOre,selected,aim){
    if(k.cooldown>0)return;
    if(selected?.kind==='ore'&&k.tool!==2)select(k,2);
    if(k.tool===3)return;
    const auto=selected===undefined,t=auto?focus(k,p,g,home):selected;
    const hit=usable(k,p,g,t,home),tool=equipped(k);
    if(k.tool===2&&!hit){
      if(t?.kind==='ore'&&t.hp){
        const d=distance(p,g,t);
        notify(k,d>tool.range?'광맥까지 '+d.toFixed(1)+' m · 작업 거리 '+tool.range+' m 이내로 접근':'광맥이 가려져 있습니다 · 옆으로 이동하세요');
      }else notify(k,'드릴 · 가까운 광맥을 바라보고 F를 유지하세요');
      return;
    }
    if(k.tool===1&&!spendShot(k)){notify(k,'전지 부족 · '+tool.name+' 발사에 '+tool.cost+'개 필요');return}
    k.cooldown=tool.interval;
    if(k.tool===2&&hit){cutOre(k,p,g,t,effect,onOre);return}
    if(k.tool===0){
      const yaw=selected?.hp?Math.atan2(selected.y-p.y,selected.x-p.x):g.yaw;
      k.fx={tool:0,weapon:tool,life:tool.interval,yaw,hit:false,enhanced:tool.enhanced};
      g.facing=yaw;return;
    }
    const target=t?[t.x,t.y,top(t)]:aim;
    const yaw=target?Math.atan2(target[1]-p.y,target[0]-p.x):g.yaw;
    g.facing=yaw;
    const z=PlanetSurface.height(p.x,p.y)+g.jump+1.32;
    const pitch=target?Math.atan2(target[2]-z,Math.hypot(target[0]-p.x,target[1]-p.y)):-g.tilt;
    const muzzle=Surveyor.muzzle(g,{...k,fx:{tool:k.tool,life:.24,pitch}});
    const origin=[p.x+muzzle[0]*Math.cos(yaw)-muzzle[1]*Math.sin(yaw),p.y+muzzle[0]*Math.sin(yaw)+muzzle[1]*Math.cos(yaw),z-1.32+muzzle[2]];
    let end=hit?[t.x,t.y,top(t)]:[origin[0]+Math.cos(yaw)*tool.range*Math.cos(g.tilt),origin[1]+Math.sin(yaw)*tool.range*Math.cos(g.tilt),z-Math.sin(g.tilt)*tool.range];
    if(!hit){
      if(aim){const dir=aim.map((v,i)=>v-origin[i]),len=Math.hypot(...dir)||1;end=origin.map((v,i)=>v+dir[i]*tool.range/len)}
      end=PlanetSurface.traceEnd(origin,end,home);
    }
    const duration=k.ranged==='scatter'?.66:.24;
    k.fx={tool:k.tool,life:duration,duration,origin,end,hit,yaw,pitch,enhanced:tool.enhanced,recoil:tool.recoil,variant:k.ranged};
    effect(k.tool===1?'pulse':'drill',k.tool===1?(ranged[k.ranged]?k.ranged:'launcher'):undefined,tool.enhanced);
    if(k.tool===1){
      const radius=tool.noise??16;
      for(const other of k.targets){
        if(other.kind==='drone'&&other.hp&&radius>0&&Math.hypot(other.x-p.x,other.y-p.y)<=radius)other.alert=true;
      }
    }
    if(ranged[k.ranged]){
      const shot={variant:k.ranged,weapon:tool,origin,source:{x:p.x,y:p.y},age:0,rays:[],hits:0};
      const addRay=(end,target=null,side=0)=>{
        const distance=Math.hypot(...end.map((v,i)=>v-origin[i]));
        shot.rays.push({end,target,side,duration:Math.max(.045,distance/tool.speed),arrived:false});
      };
      k.shots.push(shot);
      if(!tool.spread){addRay(end,hit?t:null);return}

      const axis=[Math.cos(yaw)*Math.cos(pitch),Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch)];

      for(const other of k.targets){
        if(other.kind!=='drone'||!usable(k,p,g,other,home))continue;
        const delta=[other.x-p.x,other.y-p.y,top(other)-z];
        if(delta.reduce((sum,v,i)=>sum+v*axis[i],0)<Math.hypot(...delta)*Math.cos(tool.spread))continue;
        // Intersect the sight line with the target plane to retain which pod was aimed at.
        const eye=aim&&k.aimEye?k.aimEye:origin,through=aim||target||end;
        const f=Math.cos(yaw),s=Math.sin(yaw),vx=through[0]-eye[0],vy=through[1]-eye[1];
        const depth=((other.x-eye[0])*f+(other.y-eye[1])*s)/Math.max(.01,vx*f+vy*s);
        const offset=-(eye[0]+depth*vx-other.x)*s+(eye[1]+depth*vy-other.y)*f;
        const side=Math.sign(offset)||1;
        addRay([other.x-.5*s*side,other.y+.5*f*side,top(other)],other,side);
      }

      for(const offset of [-.23,-.12,0,.12,.23]){
        const a=yaw+offset,b=pitch+.045*Math.sin(offset*12);
        const tip=[origin[0]+tool.range*Math.cos(a)*Math.cos(b),origin[1]+tool.range*Math.sin(a)*Math.cos(b),origin[2]+tool.range*Math.sin(b)];
        addRay(PlanetSurface.traceEnd(origin,tip,home));
      }
      return;
    }
    if(!hit){notify(k,k.tool===2?'광맥에 접근해 조준하세요':t?'사거리 또는 시야 밖':'빗나감');return}
    k.fx.end=strikeDrone(t,p,1,tool,effect);notify(k,t.hp?'드론 피격 · '+t.hp+' / '+t.max:'드론 정지');
  }
  function advance(k,p,g,home,dt,time,effect,retreat){
    if(k.autoTarget?.kind==='ore'&&!usable(k,p,g,k.autoTarget,home))stopGather(k);
    k.cooldown=Math.max(0,k.cooldown-dt);k.noticeTime=Math.max(0,k.noticeTime-dt);k.danger=Math.max(0,k.danger-dt);
    const fx=k.fx;
    if(k.tool===2||k.drillSpeed){
      // Integrate rotor inertia independently from the repeated cutting hits.
      const drive=fx?.vein&&!fx.released&&!fx.broken&&fx.life>.08;
      const target=drive?20.6:0,tau=drive?.055:.105;
      const delta=(k.drillSpeed||0)-target,decay=Math.exp(-dt/tau);
      k.drillAngle=((k.drillAngle||0)+target*dt+delta*tau*(1-decay))%(2*Math.PI);
      k.drillSpeed=target+delta*decay;
      if(k.drillSpeed<.02)k.drillSpeed=0;
    }
    if(fx?.vein){
      if(!fx.broken&&!usable(k,p,g,fx.vein,home))releaseDrill(k);
      fx.runTime+=dt;
      alignDrill(fx,p,g);
    }
    let animationDt=dt;
    if(fx?.tool===0){
      if(fx.hit)fx.contactAge+=dt;
      const held=Math.min(fx.hold||0,dt);
      fx.hold=(fx.hold||0)-held;animationDt-=held;
      const duration=tools[0].interval,prev=1-fx.life/duration,next=prev+animationDt/duration;
      if(prev<.36&&next>=.36)effect('swing','baton',fx.enhanced);
      if(!fx.hit&&next>=.38&&prev<=.62){
        const a=batonPose(Math.max(.38,prev))[0],b=batonPose(Math.min(.62,next))[0];
        for(const t of k.targets){
          if(!usable(k,p,g,t,home))continue;
          const direction=Math.atan2(t.y-p.y,t.x-p.x)-fx.yaw;
          const angle=Math.atan2(Math.sin(direction),Math.cos(direction));
          if(angle<b-.30||angle>a+.30)continue;
          fx.hit=true;fx.contactAge=0;fx.end=strikeDrone(t,p,0,fx.weapon,effect);
          fx.hold=fx.weapon.hold;k.cooldown+=fx.hold;
          notify(k,t.hp?'충격봉 명중 · 드론 '+t.hp+' / '+t.max:'드론 정지');break;
        }
      }
      g.facing=fx.yaw;
      if(!fx.hit&&prev<.64&&next>=.64)notify(k,'충격봉 · 빗나감');
    }
    if(fx&&(fx.life-=animationDt)<=0)k.fx=null;
    let groundContact=0;
    for(const t of k.targets){
      if(t.attitude)groundContact|=updateAttitude(t,dt);
      if(t.cut)t.cut.age=Math.min(1.5,t.cut.age+dt);
      t.flash=Math.max(0,t.flash-dt);
      if(t.kind==='drone'&&t.hp&&!t.attitude)t.heading=Math.atan2(t.y-p.y,t.x-p.x);
      if(t.reaction&&advanceImpact(t,dt,home))continue;
      if(t.kind!=='drone'||!t.hp)continue;
      if(t.attitude)continue;
      t.h=1.35+.16*Math.sin(time*2.2+t.bx);
      if(!t.alert){t.x=t.bx+1.1*Math.sin(time*.65+t.bx);t.y=t.by+.7*Math.cos(time*.7);continue}
      const dx=p.x-t.x,dy=p.y-t.y,d=Math.hypot(dx,dy);
      t.wait=Math.max(0,t.wait-dt);
      if(t.charge>0){
        t.charge-=dt;
        if(t.charge<=0){t.wait=1.7;if(d<2.8&&clear(p,g,t,home)){
          hitSuit(k,18);k.danger=.35;effect('impact');
          if(!k.health){retreat();return}
        }}
      }else if(d>1.8){t.x+=dx/d*Math.min(d-1.8,dt*2.8);t.y+=dy/d*Math.min(d-1.8,dt*2.8)}
      else if(!t.wait)t.charge=.8;
    }
    if(groundContact&1)effect('rim','scatter');
    if(groundContact&2)effect('ground','scatter');
    for(const shot of k.shots){
      shot.age+=dt;
      let impactSound='';
      for(const ray of shot.rays){
        if(ray.arrived||shot.age<ray.duration)continue;
        ray.arrived=true;
        const t=ray.target;
        if(!t?.hp||Math.hypot(t.x-ray.end[0],t.y-ray.end[1],top(t)-ray.end[2])>1.35)continue;
        strikeDrone(t,shot.source,1,shot.weapon,kind=>{if(impactSound!=='break')impactSound=kind});
        t.reaction.variant=shot.variant;
        if(shot.variant==='scatter')scatterContact(t,ray);
        else t.attitude=null;
        ray.contact=t.reaction.point;
        shot.hits++;
        notify(k,shot.variant==='scatter'?'산탄 명중 · 드론 '+shot.hits+'기':t.hp?'드론 피격 · '+t.hp+' / '+t.max:'드론 정지');
      }
      if(impactSound&&shot.age-(shot.lastSound??-1)>.075){
        effect(impactSound,shot.variant);shot.lastSound=shot.age;
      }
      if(!shot.finished&&shot.rays.every(ray=>ray.arrived)){
        shot.finished=true;
        if(!shot.hits)notify(k,'빗나감');
      }
    }
    k.shots=k.shots.filter(shot=>shot.rays.some(ray=>shot.age<ray.duration+.32));
    k.focus=focus(k,p,g,home);
  }
  function pick(k,x,y){
    let closest=null,min=Infinity;
    for(const o of k.picks){
      const px=x*o.width,py=y*o.height;
      if(o.label&&px>=o.label[0]&&px<=o.label[2]&&py>=o.label[1]&&py<=o.label[3])return o.t;
      const d=Math.hypot((x-o.x)*o.width,(y-o.y)*o.height)/o.r;
      if(d<=1&&d<min){closest=o.t;min=d}
    }
    return closest;
  }
  return {tools,equipped,availableShots,spendShot,upgradeBaton,upgradeCost,salvageLauncher,start,startRange,selectRanged,top,distance,advance,refill,select,use,pick,batonPose,
    airCapacity,serviceSuit,suitCondition,damageSuit,hitSuit,advanceSuit,releaseDrill,collect,waterSource,vent,stopGather,toggleGather};
})();
