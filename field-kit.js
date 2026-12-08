/* Playtest equipment and targets live in the same metre coordinates as the surveyor. */
const FieldKit=(()=>{
  const tools=[
    {name:'충격봉',range:1.95,interval:.82,damage:2,hold:.075,push:.96,stagger:.30},
    {name:'펄스 발사기',range:38,interval:.36,damage:3,cost:1,push:.84,stagger:.23},
    {name:'채광 드릴',range:3.6,interval:.23},
    {name:'휴대용 채집기',range:3.2}
  ];
  const coilBaton={...tools[0],name:'공진 충격봉',damage:3,hold:.110,push:1.8,stagger:.46,enhanced:true};
  const heavyPulse={...tools[1],name:'집속 펄스 발사기',damage:5,cost:2,interval:.50,push:2.45,stagger:.48,enhanced:true};
  const upgradeCost=3;
  function equipped(k,slot=k.tool){
    if(slot===0&&k.coil)return coilBaton;
    if(slot===1&&k.hasHeavy&&k.heavySelected)return heavyPulse;
    return tools[slot];
  }
  function upgradeBaton(k){
    if(k.coil||k.cooldown>0||k.ore<upgradeCost)return false;
    k.ore-=upgradeCost;k.coil=true;select(k,0);
    notify(k,'공진 코일 장착 · 충격봉 개량 완료');return true;
  }
  function salvageLauncher(k){
    if(k.hasHeavy)return false;
    k.hasHeavy=true;k.heavySelected=true;select(k,1);
    notify(k,'잔해에서 집속 펄스 발사기 회수 · 1회 발사에 전지 2개');return true;
  }
  const airCapacity=600,normalPressure=30;
  function serviceSuit(k){
    Object.assign(k,{health:100,shield:100,stamina:100,air:airCapacity,
      pressure:normalPressure,airRate:1,leaking:false,winded:false,exposure:0});
  }
  function hitSuit(k,damage){
    const absorbed=Math.min(k.shield,damage);
    k.shield-=absorbed;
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
  function start(p,ore,home,yaw=0){
    const node=(x,y)=>({kind:'ore',name:'전도성 광맥',x,y,h:.85,hp:6,max:6,flash:0});
    const drone=(x,y)=>({kind:'drone',name:'경계 드론',x,y,bx:x,by:y,h:1.35,hp:5,max:5,flash:0,alert:false,charge:0,wait:0});
    const g={jump:0};let first=node(p.x+2.7,p.y-.7);
    if(home)for(let i=0;i<12;i++){
      const angle=yaw+.34+i*Math.PI/6,candidate=node(p.x+3.2*Math.cos(angle),p.y+3.2*Math.sin(angle));
      if(clear(p,g,candidate,home)){first=candidate;break}
    }
    const kit={tool:0,ammo:8,ore:0,cooldown:0,fx:null,notice:'',noticeTime:0,
      targets:[first,node(ore.x,ore.y),drone(p.x+12,p.y+1.4),drone(ore.x-7,ore.y-4)],
      picks:[],focus:null,danger:0,region:FieldEnvironment.regions.slo,mods:{thermal:false,pressure:false,cryo:false},stores:{},
      liquidId:null,gasId:null,liquidLitres:0,gasFill:0,module:'water',flow:0,pumpTime:0,intake:null,block:''};
    serviceSuit(kit);
    return kit;
  }
  function notify(k,text){k.notice=text;k.noticeTime=1.4}
  const vent={kind:'gas',name:'기체 분출구',x:25,y:19.4};
  function waterSource(p,yaw){
    const x=p.x+Math.cos(yaw)*.85,mid=PlanetSurface.creek(x);
    return {kind:'water',name:'물길 · 채수 지점',x,y:mid+Math.max(-.85,Math.min(.85,p.y-mid))};
  }
  function collect(k,p,yaw,held,selected,dt,jump=0){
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
    const liquid=target.kind==='water',id=liquid?k.region.liquid:target.ambient?k.region.ambient:k.region.vent;
    const storage=liquid?k.liquidId:k.gasId;
    if(FieldEnvironment.materials[id].cryo&&!k.mods.cryo)k.block='극저온 채집 키트 필요';
    else if(storage&&storage!==id)k.block='다른 성분 보관 중 · 선내 하역 필요';
    if(k.block)return;
    if(!held)return;
    if(target.kind==='water'&&k.liquidLitres<4){
      k.liquidId=id;
      k.flow=.9;k.liquidLitres=Math.min(4,k.liquidLitres+k.flow*dt);
      if(k.liquidLitres===4)k.flow=0;
    }else if(target.kind==='gas'&&k.gasFill<1){
      k.gasId=id;
      k.flow=(target.ambient?.035:.20)*(1+.21*Math.sin(k.pumpTime*13))*(1-.42*k.gasFill);
      k.gasFill=Math.min(1,k.gasFill+k.flow*dt);
      if(k.gasFill===1)k.flow=0;
    }
    if(k.flow)k.pumpTime+=dt;
  }
  // Hand and baton share one pose curve in both cameras and in hit detection.
  const poses=[[0,.16,.26],[.30,1.98,.95],[.38,1.57,.84],[.62,-1.21,-.27],[.72,-1.48,-.33],[1,.16,.26]];
  function batonPose(t){
    const end=poses.findIndex((v,i)=>i>0&&v[0]>=t);
    if(end<0)return poses[0].slice(1);
    const a=poses[end-1],b=poses[end],u=Math.max(0,(t-a[0])/(b[0]-a[0])),s=u*u*(3-2*u);
    return [a[1]+(b[1]-a[1])*s,a[2]+(b[2]-a[2])*s];
  }
  function top(t){return PlanetSurface.height(t.x,t.y)+t.h}
  function strikeDrone(t,p,tool,weapon,effect){
    const yaw=Math.atan2(t.y-p.y,t.x-p.x),x=Math.cos(yaw),y=Math.sin(yaw);
    const melee=tool===0,center=top(t);
    const point=[t.x-.40*x,t.y-.40*y,center+.04];
    t.hp=Math.max(0,t.hp-weapon.damage);t.alert=true;t.flash=.22;
    // A sweeping contact throws the shell sideways; a pulse pushes it down range.
    t.charge=0;
    t.reaction={age:0,tool,enhanced:weapon.enhanced,point,height:t.h,push:weapon.push,stagger:weapon.stagger,
      dx:melee?.52*x+.85*y:x,dy:melee?.52*y-.85*x:y};
    effect(t.hp?'hit':'break',melee?'baton':'launcher',weapon.enhanced);
    return point;
  }
  function advanceImpact(t,dt,home){
    const r=t.reaction,prev=r.age;
    r.age+=dt;
    // Integrate a braking impulse over the frame. Picking, range and rendering now share the displaced position.
    const remaining=age=>Math.max(0,1-age/r.stagger)**3;
    const travel=r.push*(remaining(prev)-remaining(r.age));
    if(travel>0){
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
    return distance(p,g,t)<=tools[k.tool].range&&clear(p,g,t,home);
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
  function select(k,index){if(k.tool!==index){k.fx=null;k.intake=null;k.flow=0}k.tool=index;k.focus=null;k.noticeTime=0}
  function refill(k){
    if(k.ore===0){notify(k,'채광한 광석 1개가 필요합니다');return false}
    k.ore--;k.ammo+=4;notify(k,'전지 4발 충전');return true;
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
    const ground=PlanetSurface.height(t.x,t.y),eye=[p.x+.25*c-.20*s,p.y+.25*s+.20*c,PlanetSurface.height(p.x,p.y)+g.jump+1.16];
    const aim=[t.x,t.y,ground+.42],end=PlanetSurface.oreContact(t,eye,aim);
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
    if(k.tool===1&&k.ammo<tool.cost){notify(k,'전지 부족 · '+tool.name+' 발사에 '+tool.cost+'개 필요');return}
    k.cooldown=tool.interval;
    if(k.tool===2&&hit){cutOre(k,p,g,t,effect,onOre);return}
    if(k.tool===0){
      const yaw=selected?.hp?Math.atan2(selected.y-p.y,selected.x-p.x):g.yaw;
      k.fx={tool:0,weapon:tool,life:tool.interval,yaw,hit:false,enhanced:tool.enhanced};
      g.facing=yaw;return;
    }
    if(k.tool===1)k.ammo-=tool.cost;
    const target=t?[t.x,t.y,top(t)]:aim;
    const yaw=target?Math.atan2(target[1]-p.y,target[0]-p.x):g.yaw;
    g.facing=yaw;
    const z=PlanetSurface.height(p.x,p.y)+g.jump+1.32;
    const pitch=target?Math.atan2(target[2]-z,Math.hypot(target[0]-p.x,target[1]-p.y)):-g.tilt;
    const muzzle=Surveyor.mount(g,{tool:k.tool,fx:{tool:k.tool,life:.24,pitch}}).at(.72);
    const origin=[p.x+muzzle[0]*Math.cos(yaw)-muzzle[1]*Math.sin(yaw),p.y+muzzle[0]*Math.sin(yaw)+muzzle[1]*Math.cos(yaw),z-1.32+muzzle[2]];
    let end=hit?[t.x,t.y,top(t)]:[origin[0]+Math.cos(yaw)*tool.range*Math.cos(g.tilt),origin[1]+Math.sin(yaw)*tool.range*Math.cos(g.tilt),z-Math.sin(g.tilt)*tool.range];
    if(!hit){
      if(aim){const dir=aim.map((v,i)=>v-origin[i]),len=Math.hypot(...dir)||1;end=origin.map((v,i)=>v+dir[i]*tool.range/len)}
      end=PlanetSurface.traceEnd(origin,end,home);
    }
    k.fx={tool:k.tool,life:.24,origin,end,hit,yaw,pitch,enhanced:tool.enhanced};
    effect(k.tool===1?'pulse':'drill',k.tool===1?'launcher':undefined,tool.enhanced);
    if(!hit){notify(k,k.tool===2?'광맥에 접근해 조준하세요':t?'사거리 또는 시야 밖':'빗나감');return}
    k.fx.end=strikeDrone(t,p,1,tool,effect);notify(k,t.hp?'드론 피격 · '+t.hp+' / '+t.max:'드론 정지');
  }
  function advance(k,p,g,home,dt,time,effect,retreat){
    k.cooldown=Math.max(0,k.cooldown-dt);k.noticeTime=Math.max(0,k.noticeTime-dt);k.danger=Math.max(0,k.danger-dt);
    const fx=k.fx;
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
    for(const t of k.targets){
      if(t.cut)t.cut.age=Math.min(1.5,t.cut.age+dt);
      t.flash=Math.max(0,t.flash-dt);
      if(t.reaction&&advanceImpact(t,dt,home))continue;
      if(t.kind!=='drone'||!t.hp)continue;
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
  return {tools,equipped,upgradeBaton,upgradeCost,salvageLauncher,start,top,distance,advance,refill,select,use,pick,batonPose,
    airCapacity,serviceSuit,hitSuit,advanceSuit,releaseDrill,collect,waterSource,vent};
})();
