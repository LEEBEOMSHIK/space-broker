// Persistent identity lives on the voyage. Only transient attack state travels with the belt.
const FlightCraft=(()=>{
  const specs={
    A:{color:'#73dcff',range:115,delay:.55,port:[0,30,2],span:170,overSpan:198,minCut:220,fastCut:480,burn:.9,recharge:1.6,window:1.65,chainTime:5,chainMax:2},
    B:{color:'#c6a0ff',range:540,delay:.37,lockTime:.42,grace:.18,bufferTime:2.2,port:[21,8,2]},
    C:{color:'#ffcd84',range:650,delay:.145,capacity:3,duration:.86,beamStep:.23},
    D:{color:'#7cf5c2',range:315,delay:.72,port:[44,17,1]},
    F:{color:'#d3a3ff',range:490,delay:.65,port:[48,0,1],cue:'nova',hit:'chime',samples:2,tail:.042,width:10},
    G:{color:'#ffac53',range:470,delay:.32,fastDelay:.24,threshold:100,port:[-15,23,3],cue:'discharge',hit:'ratchet',samples:4,tail:.039,width:3},
    H:{color:'#6bf6ef',range:960,delay:.9,focus:300,port:[25,15,0],cue:'surge',hit:'sear',samples:1,tail:.12,width:5},
    I:{color:'#95d4ff',range:325,delay:.59,near:210,expanded:260,port:[0,0,0],cue:'ripple',hit:'crush',samples:2,tail:.02,width:5},
    J:{color:'#ffd3ec',range:650,delay:.56,port:[0,32,6],cue:'shear',hit:'sear',samples:3,tail:.085,width:4},
    K:{color:'#ff806d',range:620,delay:.66,spacing:.135,port:[47,0,-4],cue:'snap',hit:'ratchet',samples:5,tail:.044,width:5},
    L:{color:'#8affcf',range:515,delay:.79,port:[0,17,7],cue:'resonate',hit:'chime',samples:5,tail:.065,width:3}
  };
  const ids=Object.keys(specs);
  // Relative drive tuning. Hull and repair values remain percentages in old saves.
  const frames={
    A:{speed:1.22,accel:1.36,turn:1.19,armor:85,slots:5,active:1.25,cycle:5},
    B:{speed:1.04,accel:1.08,turn:1.09,armor:95,slots:8,active:2.2,cycle:8},
    C:{speed:1,accel:1,turn:1,armor:115,slots:12,active:3,cycle:9},
    D:{speed:.82,accel:.71,turn:.79,armor:145,slots:18,active:2.8,cycle:8},
    F:{speed:.94,accel:.91,turn:1.04,armor:122,slots:8,active:3,cycle:9},
    G:{speed:1.18,accel:1.24,turn:1.28,armor:82,slots:6,active:2,cycle:7},
    H:{speed:.95,accel:.89,turn:.93,armor:106,slots:14,active:3,cycle:10},
    I:{speed:.86,accel:1.05,turn:1.32,armor:139,slots:10,active:3,cycle:8},
    J:{speed:1.16,accel:.93,turn:.88,armor:94,slots:11,active:3,cycle:9},
    K:{speed:1.26,accel:1.21,turn:.91,armor:90,slots:7,active:2,cycle:9},
    L:{speed:.91,accel:.88,turn:1.07,armor:101,slots:9,active:3,cycle:10}
  };
  // Overhead only. Calibrated on deployed silhouette area and exposure while
  // firing. Keep these static: folding a wing must never change damage mid-hit.
  // Stock and final entries are [armour, thrust response, yaw, side jet travel].
  const handling={
    A:[[ 88,1.36,1.19,1.02],[112,1.36,1.19,1.06]],
    B:[[108,1.13,1.13,1.07],[122,1.14,1.12,1.09]],
    C:[[119,1.07,1.05,1.04],[137,1.10,1.06,1.10]],
    D:[[146, .76, .84,1.06],[159, .81, .87,1.12]],
    F:[[124,1.02,1.12,1.05],[143,1.04,1.13,1.06]],
    G:[[ 78,1.24,1.25, .96],[ 96,1.28,1.26,1.00]],
    H:[[151,1.09,1.02,1.08],[164,1.12,1.05,1.15]],
    I:[[ 79,1.01,1.22, .96],[ 98,1.03,1.24,1.00]],
    J:[[133,1.05, .98,1.08],[146,1.08,1.01,1.12]],
    K:[[ 92,1.23, .96,1.00],[111,1.26,1.00,1.04]],
    L:[[125,1.02,1.14,1.09],[142,1.06,1.17,1.14]]
  };
  const plans=Object.fromEntries(Object.entries(handling).map(([id,levels])=>[id,
    levels.map(([armor,accel,turn,jet],i)=>({...frames[id],armor,accel,turn,jet,
      slots:frames[id].slots+i*(id==='D'?8:id==='C'?6:2)}))]));
  // Derive the visible mechanism from what the pilot is doing, independent of FPS.
  function deployment(b,burst,p){
    if(!b.craft||b.laserInstalled)return 0;
    if(b.systemTime>0)return 1;
    const clamp=x=>Math.max(0,Math.min(1,x||0));
    switch(b.craft){
      case 'A':return clamp(burst*8);
      case 'B':return b.maxFit&&b.arcs?.length?1:clamp(b.charge);
      case 'C':return b.lance?1:clamp(b.cap/3);
      case 'D':return clamp(b.pull*3);
      case 'F':return b.pellets?.some(v=>v.kind==='F')?.92:clamp(b.cooldown);
      case 'G':return burst>0?1:clamp(.32*Math.abs(p?.bank||0)+Math.hypot(p?.vx||0,p?.vy||0,p?.vz||0)/300);
      case 'H':return b.sortie?.mode==='combat'?1-.65*clamp((b.cooldown-.6)*4):0;
      case 'I':return p&&b.sortie?.enemies.some(e=>HybridFlight.distance(e,p)<230)?.85:clamp(b.cooldown);
      case 'J':return b.sortie?.mode==='combat'?.17:burst>0?1:.76;
      case 'K':return burst>0?1:b.train>0?.92:clamp((b.cooldown-.1)*2);
      case 'L':return b.pellets?.some(v=>v.guided)?.85:b.sortie?.mode==='combat'?.36:0;
      default:return 0;
    }
  }
  // The pilot retains steering, boosts and the H skill in every fire mode.
  function frame(b){
    const base=baseFrame(b),fit=b.stationFit;
    if(!base||!fit||fit.craft!==b.craft)return base;
    return {...base,armor:base.armor+fit.plate,slots:base.slots+fit.rack,
      speed:base.speed*(1+fit.drive/100),accel:base.accel*(1+fit.drive/100)};
  }
  function baseFrame(b){
    const f=frames[b.craft];
    if(f&&b.sortie?.overhead)return plans[b.craft][b.maxFit?1:0];
    if(!b.maxFit||!f)return f;
    const extra=b.craft==='D'?8:b.craft==='C'?6:2;
    return {...f,armor:f.armor+20,slots:f.slots+extra};
  }
  function laser(b,p,sound,automatic=false){
    if(!b.auxLaser||b.laserWait>0||!p.hull)return false;
    const origin=ShipModules.muzzle(p,'laser');
    const {range,target}=b.trace({...origin,a:p.a,pitch:p.pitch},416);
    if(automatic&&!target?.drone)return false;
    const x=Math.cos(p.a),y=Math.sin(p.a),d=range*Math.cos(p.pitch);
    const end={x:origin.x+x*d,y:origin.y+y*d,z:origin.z+range*Math.sin(p.pitch)};
    b.beam={endX:end.x,endY:end.y,endZ:end.z,life:.17,hit:!!target};
    b.laserWait=1.2;sound('pulse');
    if(target)b.damageRock(target,2,x,y,sound,end,0,{kind:'sear'});
    return true;
  }
  function intercept(b,p,sound){
    if(!b.maxFit||b.droneWait>0||!p.hull)return false;
    const bolts=b.sortie?.bolts;
    if(!bolts?.length)return false;
    let pick=-1,dist=155;
    for(const [i,o] of bolts.entries()){
      const d=HybridFlight.distance(p,o);
      if(d<dist&&b.trace({...p,a:Math.atan2(o.y-p.y,o.x-p.x),pitch:Math.atan2(o.z-p.z,Math.hypot(o.x-p.x,o.y-p.y))},d).target===null){
        dist=d;pick=i;
      }
    }
    if(pick<0)return false;
    const [o]=bolts.splice(pick,1);
    b.intercept={x:o.x,y:o.y,z:o.z,life:.19};b.droneWait=2.4;
    b.burst(o.x,o.y,9,'#85f6ff',o.z);sound('parry');return true;
  }
  function assist(b,p,dt,sound,manual){
    b.laserWait=Math.max(0,(b.laserWait||0)-dt);
    b.droneWait=Math.max(0,(b.droneWait||0)-dt);
    if(b.intercept&&(b.intercept.life-=dt)<=0)b.intercept=null;
    const s=b.sortie,auto=b.fireModes;
    if(!auto||!p.hull||s?.mode!=='combat'||s.encounter!=='live')return false;
    if(auto.drone)intercept(b,p,sound);
    if(auto.laser)laser(b,p,sound,true);
    if(auto.missile&&!b.aimPoint&&!b.missileReload){
      const targets=s.enemies.filter(e=>DebrisField.canLaunchAt(p,e)&&visible(b,p,e));
      const first=targets.sort((a,z)=>HybridFlight.distance(p,a)-HybridFlight.distance(p,z))[0];
      if(first)b.launch(p,{x:first.x,y:first.y,z:first.z},sound);
    }
    if(manual||!auto.main||b.laserInstalled||!s.enemies.length)return false;
    if(b.craft==='A'){
      if(marked(b).length)trigger(b,sound);
      else if(!b.cooldown&&s.enemies.some(e=>HybridFlight.distance(p,e)<=specs.A.range+e.r&&visible(b,p,e)))start(b,p,sound);
      return false;
    }
    if(b.craft==='C'&&b.cap===specs.C.capacity&&b.aim(p).target?.drone)trigger(b,sound);
    if(b.craft==='B')return acquire(b,p).some(o=>o.drone);
    const reach=specs[b.craft].range;
    return s.enemies.some(e=>HybridFlight.distance(p,e)<=reach+e.r&&visible(b,p,e));
  }
  function paintEscort(c,b,p,point,line){
    const a=b.elapsed*2.3,q=point({x:p.x+46*Math.cos(a),y:p.y+46*Math.sin(a),z:p.z+12});
    if(!q)return;
    if(b.intercept)line(q,point(b.intercept),'#82ffff',2.4);
    c.save();c.translate(q.x,q.y);c.rotate(a);
    c.fillStyle='#243647';c.strokeStyle=b.droneWait?'#7b90a2':'#8afcff';
    c.lineWidth=1.5;c.beginPath();c.moveTo(7,0);c.lineTo(-5,5);c.lineTo(-3,0);c.lineTo(-5,-5);c.lineTo(7,0);c.fill();c.stroke();
    c.restore();
  }
  // Side jets add a finite displacement on top of the pilot's existing
  // velocity. Integrate the thrust and braking halves even on a slow frame.
  function maneuver(b,p,side,sound){
    const s=b.sortie,f=frames[b.craft];
    if(!f||b.laserInstalled||!p.hull||!s?.overhead||s.mode!=='combat'||
       s.encounter!=='live'||s.move?.left>0)return false;
    const light=f.speed>=1.15,heavy=f.armor>=130;
    const quick=side?(light?1.5:heavy?3.1:2.2):(heavy?3.45:light?4.8:4);
    const cooldown=quick+(side?1.35:2.2);
    const length=side?(light?148:heavy?84:116)*(frame(b).jet??1):0;
    const window=side?(light?.21:heavy?.1:.15):(heavy?.34:light?.14:.21);
    s.move={side,age:0,window,quick,cooldown,left:cooldown,duration:side?.29:window+.16,
      dx:-Math.sin(p.a)*side*length,dy:Math.cos(p.a)*side*length,
      x:p.x,y:p.y,z:p.z,trail:[],front:heavy?.82:.61};
    sound(side?'rush':'ratchet',{voice:'latch',rate:side?1.3:.85});
    return true;
  }
  function moveJets(b,p,dt){
    const s=b.sortie,m=s?.move;
    if(!m)return;
    if(s.mode!=='combat'||s.encounter!=='live'){delete s.move;return}
    const old=m.age;
    m.age+=dt;m.left=Math.max(0,m.cooldown-m.age);
    if(!m.left){delete s.move;return}
    if(m.used)m.glow=Math.max(0,m.glow-dt/.38);
    m.trail=m.trail.filter(o=>m.age-o.at<.26);
    if(!s.overhead){m.cancelled=true;return}
    if(m.cancelled||old>=m.duration)return;
    if(m.side){
      const curve=t=>.5-.5*Math.cos(Math.PI*Math.min(1,t/m.duration));
      const step=curve(m.age)-curve(old);
      m.trail.push({x:p.x,y:p.y,z:p.z,at:old,a:p.a});
      p.x+=step*m.dx;p.y+=step*m.dy;
    }else{
      const brake=Math.exp(-7*Math.min(dt,m.duration-old));
      p.vx*=brake;p.vy*=brake;
    }
  }
  function drive(b,base){
    const f=frame(b);
    if(b.sprintDrive>1)base={...base,limit:base.limit*b.sprintDrive};
    if(b.coilBoost)base={...base,accel:base.accel*1.18};
    if(b.routeDrive)base={...base,limit:base.limit*1.2,accel:base.accel*1.2};
    return f?{...base,limit:base.limit*f.speed,accel:base.accel*f.accel,turn:f.turn}:base;
  }
  function damage(b,raw){
    return raw>0?Math.max(1,Math.round(raw*(b.shellGuard||1)*(1-(b.blackBox||0)*.025)*(1-(b.routeGuard||0))*(b.routeArmor?75:100)/frame(b).armor)):0;
  }
  const slots=b=>Object.values(b.cargo).reduce((n,count)=>n+Math.ceil(count/4),0);
  function fits(b,resource){
    return !b.craft||b.cargo[resource]%4!==0||slots(b)<frame(b).slots;
  }
  function activate(b,p){
    const s=b.sortie,id=b.craft;
    const charged=s?.overhead&&s.overcharge>0;
    if(!frames[id]||(b.systemWait>0&&!charged)||!p.hull||s?.mode!=='combat'||s.encounter!=='live'||b.laserInstalled)return false;
    b.systemDuration=frames[id].active*(charged?1.5:1);
    b.systemTime=b.systemDuration;b.systemWait=frames[id].cycle;
    if(charged)s.overcharge=0;
    if(id==='B'){
      b.buffer=specs.B.bufferTime;
      for(const e of s.enemies){e.lock=null;e.blocks=null;e.timer=Math.max(e.timer,.84)}
    }else if(id==='D'){
      const dist=126*Math.cos(p.pitch);
      b.well={x:p.x+dist*Math.cos(p.a),y:p.y+dist*Math.sin(p.a),z:p.z+126*Math.sin(p.pitch)};
    }
    return true;
  }
  // Only debris contact can spend a survey pulse. Multiple links refresh one charge.
  function rockDamage(b,raw,sound,boosting=false,speed=0){
    // The leading edges of the flyby cutter absorb part of a high-speed
    // collision. Preserve normal damage on slow contacts and enemy fire.
    if(b.sortie?.overhead&&swift(b)){
      if(raw>14)raw=14+(raw-14)*(b.maxFit?.38:.65);
      // The short 2D dash can end before the nose clears the debris.
      // Carry protection through the cutter wake only at flyby speed.
      if(boosting||(speed>=specs.A.minCut&&b.wake?.length))raw*=.28;
    }
    const value=damage(b,raw);
    if(b.craft!=='B'||b.laserInstalled||!(b.buffer>0)||value<2)return value;
    b.buffer=0;b.absorbed=.42;
    sound('ripple');
    return Math.ceil(value*.4);
  }
  function approach(b,p){
    // Use the same footprint for the sensor warning as for contact.
    const hull=typeof BrokerArt!=='undefined'&&BrokerArt.contact(b,p);
    let soonest=1,rock=null;
    for(const o of b.rocks){
      const flat=b.sortie?.overhead;
      const x=o.x-p.x,y=o.y-p.y,z=flat?0:(o.z||0)-p.z;
      const u=p.vx-(o.vx||0),v=p.vy-(o.vy||0),w=flat?0:p.vz-(o.vz||0);
      const speed2=u*u+v*v+w*w,closing=x*u+y*v+z*w;
      if(closing<=0||speed2<225)continue;
      if(hull){
        const hit=hull.sweep(x,y,z,-u,-v,-w,soonest,o.r);
        if(hit){soonest=hit.time;rock=o}
        continue;
      }
      const disc=closing*closing-speed2*(x*x+y*y+z*z-(o.r+22)**2);
      if(disc<=0)continue;
      const time=(closing-Math.sqrt(disc))/speed2;
      if(time>=0&&time<soonest){soonest=time;rock=o}
    }
    return rock&&{rock,time:soonest};
  }
  function systems(b,dt){
    if(b.craft==='B'){
      b.buffer=Math.max(0,(b.buffer||0)-dt);
      b.absorbed=Math.max(0,(b.absorbed||0)-dt);
    }
    b.systemTime=Math.max(0,(b.systemTime||0)-dt);
    b.systemWait=Math.max(0,(b.systemWait||0)-dt);
    if(!b.systemTime){b.well=null;return}
    if(b.craft==='D'&&b.well){
      for(const e of b.sortie?.enemies||[]){
        const d=HybridFlight.distance(b.well,e);
        if(d>=(b.maxFit?395:300)||d<5||e.knock||!visible(b,b.well,e))continue;
        const k=(1-d/(b.maxFit?395:300))*Math.min(1,dt*7);
        for(const axis of ['x','y','z'])e['v'+axis]+=((b.well[axis]-e[axis])*2.5-e['v'+axis])*k;
      }
    }
  }
  function evidence(b,p,count){
    if(b.sortie&&!b.intel&&Number.isFinite(count))
      b.intel={id:b.craft,x:Math.round(p.x),y:Math.round(p.y),z:Math.round(p.z),count};
  }
  function recover(b,p,type){
    if(!b.sortie||b.intel)return;
    if(b.craft==='C'&&salvageTypes[type].mineral){
      b.minerals??=[];
      if(!b.minerals.includes(type))b.minerals.push(type);
      if(b.minerals.length>=2){
        evidence(b,p,b.minerals.length);
        b.intel.materials=b.minerals.map(t=>salvageTypes[t].resource);
      }
    }
    if(b.craft==='D'&&!salvageTypes[type].mineral){
      b.scrap=(b.scrap||0)+1;
      if(b.scrap>=3)evidence(b,p,b.scrap);
    }
  }
  function paintSystem(c,b,p,point){
    const id=b.craft,t=(b.systemDuration||frames[id].active)-b.systemTime,q=point(b.well||p);
    if(!q)return;
    c.save();c.globalCompositeOperation='lighter';c.strokeStyle=specs[id].color;
    const k=q.k||1;
    c.translate(q.x,q.y);
    if(id==='B'||id==='D'){
      const jam=id==='B',r=k*(jam?235:172);
      for(let i=0;i<4;i++){
        const u=(i/4+t*.8)%1;
        c.globalAlpha=.65*Math.sin(Math.PI*u);c.lineWidth=1+u*2;
        c.beginPath();
        for(let j=0;j<=76;j++){
          const a=j*Math.PI/38+3*t,dist=r*(jam?u:1-u)*(jam?1+.025*Math.sin(17*a+22*t):1);
          c.lineTo(Math.cos(a)*dist,Math.sin(a)*dist*(jam?1:.72));
        }
        c.stroke();
      }
      if(jam)for(const enemy of b.sortie.enemies){
        const at=point(enemy);if(!at)continue;
        c.globalAlpha=.84;c.lineWidth=2;
        for(const sign of [-1,1]){
          c.beginPath();c.arc(at.x-q.x,at.y-q.y,32*(at.k||1),t*6+sign*1.57,t*6+sign*1.57+1.8);c.stroke();
        }
      }
    }else if(id==='K'){
      for(let i=0;i<5;i++){
        const u=(t*2+i*.2)%1;
        c.globalAlpha=1-u;c.lineWidth=2.3;
        for(const side of [-1,1]){
          c.beginPath();c.arc(0,0,(41+u*33)*k,side*1.57+t*5,side*1.57+t*5+1.1);c.stroke();
        }
      }
    }else{
      // Align the signature with the projected nose in all three camera modes.
      const nose=point(ShipModules.muzzle(p,null,[50,0,0]));
      if(nose)c.rotate(Math.atan2(nose.y-q.y,nose.x-q.x));
      const scale=Math.max(.3,Math.min(2,k));
      c.scale(scale,scale);
      c.globalAlpha=Math.min(1,b.systemTime*6,.86);
      c.fillStyle=specs[id].color;c.lineWidth=2;
      const wave=(t*2.4)%1;
      if(id==='F'||id==='I'||id==='L'){
        const n=id==='I'?12:id==='F'?3:5;
        c.rotate(t*(id==='F'?-1.7:2.2));
        for(let j=0;j<n;j++){
          c.rotate(2*Math.PI/n);
          const r=54+8*Math.sin(7*t+j);
          if(id==='I'){
            c.beginPath();c.arc(0,0,52+wave*20,-.19,.19);c.stroke();
            c.fillRect(52+wave*20,-1,12,2);
          }else if(id==='L'){
            c.beginPath();c.ellipse(r,0,3,7,0,0,Math.PI*2);c.fill();
            c.beginPath();c.arc(0,0,r,-.74,0);c.stroke();
          }else{
            c.beginPath();c.moveTo(72,0);c.lineTo(-36,62);c.stroke();
            c.fillRect(68,-4,8,8);
          }
        }
      }else{
        for(const side of [-1,1]){
          c.save();c.scale(1,side);
          if(id==='A'||id==='G'){
            const wing=id==='A'?135:52;
            for(let j=0;j<3;j++){
              const u=(wave+j/3)%1;
              c.globalAlpha=(1-u)*.9;
              c.beginPath();c.moveTo(12,26);c.lineTo(-26-u*58,wing);
              c.lineTo(-80-u*89,wing-14);c.lineTo(-26-u*58,wing-5);c.fill();
            }
          }else if(id==='C'){
            for(let i=0;i<4;i++){
              const x=(wave+i/4)%1;
              c.globalAlpha=.25+.75*x;
              c.fillRect(-40+78*x,40-18*x,11,3);
            }
          }else if(id==='J'){
            for(let i=0;i<3;i++){
              const h=78+12*Math.sin(7*t)-14*i;
              c.beginPath();c.moveTo(27,25);c.quadraticCurveTo(12,h,-74,h);
              c.quadraticCurveTo(-25,24,-11,27);c.stroke();
            }
          }else if(id==='H'){
            c.beginPath();c.moveTo(40,16);c.lineTo(63,16);c.lineTo(80,9);
            c.lineTo(110+27*wave,9);c.stroke();
            c.fillRect(94+27*wave,6,3,8);
          }
          c.restore();
        }
      }
    }
    c.restore();
  }
  function equip(b,id){
    const next=ids.includes(id)?id:'C';
    if(b.craft!==next){
      b.systemWait=0;b.minerals=[];b.scrap=0;b.intel=null;b.readings=0;b.train=0;
    }
    b.systemTime=0;b.well=null;b.signatures=[];
    b.craft=next;
    b.charge=0;b.grace=0;b.buffer=0;b.absorbed=0;b.arcs=[];b.locks=[];b.pull=0;
    b.wake=[];b.dashStart=null;b.pulse=null;b.cap=0;b.lance=null;
    b.winding=false;b.returnArc=null;b.wind=0;b.recoverBoost=false;
    b.chain=0;b.chainLeft=0;b.chainPass=null;
    if(b.sortie){
      b.sortie.reply=null;delete b.sortie.move;
      delete b.sortie.perfect;delete b.sortie.overcharge;delete b.sortie.pilotThrust;
    }
    for(const e of b.sortie?.enemies||[]){delete e.cut;delete e.fuse}
  }
  function port(p,id,side=0){
    return ShipModules.muzzle(p,null,specs[id].port.map((v,i)=>i===1?v*side:v));
  }
  function pellet(b,p,side,angle,tilt,speed){
    const a=p.a+angle,t=p.pitch+tilt;
    const vx=p.vx+speed*Math.cos(a)*Math.cos(t),vy=p.vy+speed*Math.sin(a)*Math.cos(t),vz=p.vz+speed*Math.sin(t);
    b.pellets.push({...port(p,b.craft,side),vx,vy,vz,a:Math.atan2(vy,vx),
      pitch:Math.atan2(vz,Math.hypot(vx,vy)),kind:b.craft,life:specs[b.craft].range/speed});
  }
  // Evaluate visibility before any hit. Breaking a rock cannot expose another target to the same discharge.
  const lockLimit=b=>b.maxFit?4:3;
  function acquire(b,p){
    const eye=port(p,'B'),cp=Math.cos(p.pitch),sp=Math.sin(p.pitch),ca=Math.cos(p.a),sa=Math.sin(p.a);
    const candidates=[];
    for(const obj of b.rocks.concat(b.sortie?.enemies||[])){
      const x=obj.x-eye.x,y=obj.y-eye.y,z=obj.z-eye.z,d=Math.hypot(x,y,z);
      if(d<1||d>specs.B.range)continue;
      const facing=((x*ca+y*sa)*cp+z*sp)/d;
      // The sensor opens into a fan as it charges. Keep the central cone
      // for debris so rocks at its edges cannot crowd out a flanking ship.
      const cone=obj.drone&&b.systemTime>0?-.1:.86-(obj.drone?.54*b.charge:0);
      if(facing<cone)continue;
      const a=Math.atan2(y,x),pitch=Math.atan2(z,Math.hypot(x,y));
      candidates.push({obj,a,pitch,d,score:facing-d*.00015+(obj.drone?1:0)});
    }
    const result=[];
    for(const entry of candidates.sort((a,b)=>b.score-a.score)){
      const {obj,a,pitch,d}=entry;
      if(b.trace({...eye,a,pitch},d+1).target===obj)result.push(obj);
      if(result.length===lockLimit(b))break;
    }
    return result;
  }
  const swift=b=>b.craft==='A'&&!b.laserInstalled;
  function visible(b,o,t,ignore){
    const dx=t.x-o.x,dy=t.y-o.y,dz=t.z-o.z;
    return b.trace({...o,a:Math.atan2(dy,dx),pitch:Math.atan2(dz,Math.hypot(dx,dy))},
      Math.hypot(dx,dy,dz)+1,ignore).target===t;
  }
  function ignite(b,p){
    b.passId=(b.passId||0)+1;
    b.wake=[];
    b.dashStart=p?{...pos(p),a:p.a,age:0}:null;
  }
  // Sweep only the strip actually crossed this frame. A turn alone cannot trigger a hit.
  function flyby(b,from,p,sound){
    // A collision may already have reflected the velocity. Cut only along
    // the distance actually travelled, at the speed entering that step.
    const speed=from.speed??Math.hypot(p.vx,p.vy,p.vz);
    if(!swift(b)||!b.passId||speed<specs.A.minCut)return;
    const dx=p.x-from.x,dy=p.y-from.y,dz=p.z-from.z,len=Math.hypot(dx,dy,dz);
    if(!len)return;
    const axis={...p,a:Math.atan2(dy,dx),pitch:Math.atan2(dz,Math.hypot(dx,dy))};
    const extension=b.maxFit&&speed>=specs.A.fastCut?24+12*(b.chain||0):0;
    const span=(b.systemTime>0?specs.A.overSpan:specs.A.span)+extension;
    b.wake.push({span,x:p.x,y:p.y,z:p.z,a:axis.a,pitch:axis.pitch,bank:p.bank,life:.42,speed});
    const hits=[];
    for(const obj of b.rocks.concat(b.sortie?.enemies||[])){
      if(obj.lastPass===b.passId)continue;
      const x=obj.x-from.x,y=obj.y-from.y,z=obj.z-from.z;
      const along=(x*dx+y*dy+z*dz)/len;
      if(along< -obj.r||along>len+obj.r*.5)continue;
      const t=Math.max(0,Math.min(1,along/len));
      const o={x:from.x+t*dx,y:from.y+t*dy,z:from.z+t*dz};
      const side=Math.sign(y*dx-x*dy)||1;
      if(Math.hypot(x-t*dx,y-t*dy,z-t*dz)>span+obj.r||!visible(b,o,obj))continue;
      hits.push({obj,side});
    }
    if(hits.length)sound('slice',{arm:'A'});
    for(const {obj,side} of hits){
      obj.lastPass=b.passId;
      b.arcs.push({from:port(p,'A',side),x:obj.x,y:obj.y,z:obj.z,dx:dx/len,dy:dy/len,dz:dz/len,life:.32,side,drone:!!obj.drone,r:obj.r});
      b.burst(obj.x,obj.y,14,specs.A.color,obj.z);
      if(obj.drone){
        evidence(b,p,Math.round(speed));
        obj.cut={time:specs.A.window,pass:b.passId,fast:speed>=specs.A.fastCut,bonus:b.chain||0,overdrive:b.systemTime>0,side,dx:dx/len,dy:dy/len,dz:dz/len};
        // A mark on exposed flagship plating keeps its opening through the fuse.
        if(obj.role===4&&obj.defense?.open)obj.cut.markedFactor=obj.defense.factor;
        if(b.maxFit){
          imprint(b,'scar',obj,.35,{a:axis.a});
          imprint(b,'echo',obj,.16,{id:obj.id,a:axis.a});
        }
        obj.roll+=side*.68;
      }
      b.damageRock(obj,obj.drone?2+(b.chain||0):4,dx/len,dy/len,sound,obj,side);
    }
  }
  const marked=b=>(b.sortie?.enemies||[]).filter(e=>e.cut&&e.fuse==null);
  function answer(b,p,sound){
    const s=b.sortie,r=s.reply;
    if(!r||r.left<=0)return false;
    const target=s.enemies.find(e=>e.id===r.id);
    if(!target)return false;
    s.reply=null;b.winding=false;b.wind=0;
    // Trace at the instant of the reply: rocks and other hulls can still block it.
    const dx=target.x-p.x,dy=target.y-p.y,dz=target.z-p.z,d=Math.hypot(dx,dy,dz)||1;
    const hit=b.trace({...p,a:Math.atan2(dy,dx),pitch:Math.atan2(dz,Math.hypot(dx,dy))},d+1);
    const end={x:p.x+dx*hit.range/d,y:p.y+dy*hit.range/d,z:p.z+dz*hit.range/d};
    const locked=hit.target===target&&target.critical&&!target.coreOpen&&target.hp<=target.maxHp/12;
    const id=b.craft,m=s.move;
    // Reward a quick second input, including a buffered one. Cover still
    // prevents damage. A later press keeps the counter but not the refund.
    const chained=!!(r.manual&&m?.used&&r.duration-r.left<=r.chainTime+1e-8);
    if(chained){
      m.cooldown=m.quick;m.left=Math.max(0,m.quick-m.age);
      sound('chime');
    }
    b.returnArc={x:p.x,y:p.y,z:p.z,end,life:.34,blocked:hit.target!==target,locked,chained,ports:specs[id].port?[port(p,id,-1),port(p,id,1)]:[ShipModules.muzzle(p,'popgun')]};
    b.cooldown=.24;sound('counter');
    if(r.manual&&s.overhead&&hit.target===target&&target.design==='C')HybridFlight.readCounter(target,p,sound);
    // Store energy on a locked core. Only a later hit after it opens can cash it in.
    if(locked)target.fractures=Math.min(2,(target.fractures||0)+1);
    else if(hit.target)b.damageRock(hit.target,r.manual?4:3,dx/d,dy/d,sound,end,0,{kind:'counter',nz:dz/d});
    return true;
  }
  function pulse(b,p,sound,charged){
    const radius=charged?255:specs.A.range;
    b.pulse={x:p.x,y:p.y,z:p.z,life:charged?.37:.23,charged,radius};
    b.cooldown=charged?.74:specs.A.delay;sound(charged?'nova':'ripple',{arm:'A'});
    if(charged&&b.sortie){
      // Snapshot cover before the wave can break it. Only clear shots already
      // inside the blast on release, leaving ground zones and later shots live.
      const cleared=b.pulse.cleared=[];
      b.sortie.bolts=b.sortie.bolts.filter(shot=>{
        const dx=shot.x-p.x,dy=shot.y-p.y,dz=shot.z-p.z,d=Math.hypot(dx,dy,dz);
        if(d>radius||b.trace({...p,a:Math.atan2(dy,dx),pitch:Math.atan2(dz,Math.hypot(dx,dy))},d).target)return true;
        cleared.push({x:shot.x,y:shot.y,z:shot.z,a:Math.atan2(dy,dx)});
        return false;
      });
      if(cleared.length)sound('parry');
    }
    const targets=b.rocks.concat(b.sortie?.enemies||[]).filter(o=>
      Math.hypot(o.x-p.x,o.y-p.y,o.z-p.z)<=radius+o.r&&visible(b,p,o));
    for(const o of targets){
      const d=Math.hypot(o.x-p.x,o.y-p.y,o.z-p.z)||1;
      const nx=(o.x-p.x)/d,ny=(o.y-p.y)/d,nz=(o.z-p.z)/d;
      const hit={x:o.x-o.r*nx,y:o.y-o.r*ny,z:o.z-o.r*nz};
      b.damageRock(o,charged?2:1,nx,ny,sound,hit,0,charged?{kind:'nova',nz}:null,'A');
    }
  }
  // Consume specials on a new press only. Holding fire must never spend a charge.
  function trigger(b,sound){
    if(b.laserInstalled||b.sortie?.encounter!=='live')return false;
    if(b.craft==='A'){
      const queue=marked(b).sort((a,z)=>z.cut.time-a.cut.time);
      if(!queue.length)return false;
      queue.forEach((e,i)=>{e.fuse=.09+i*.14});
      if(queue.length>=2)b.sortie.guard=2;
      sound('recall',{arm:'A'});b.cooldown=.38;return true;
    }
    if(b.craft==='C'&&b.cap===specs.C.capacity&&!b.lance){
      b.cap=0;b.lance={life:specs.C.duration,trail:[],delay:0};
      b.cooldown=specs.C.duration+.36;sound('surge',{voice:'sustain'});return true;
    }
    return false;
  }
  function load(b,sound){
    if(b.craft!=='C'||b.laserInstalled||b.lance||b.sortie?.encounter!=='live')return;
    if((b.cap||0)>=specs.C.capacity)return;
    b.cap=(b.cap||0)+1;
    if(b.cap===specs.C.capacity)sound('primed');
  }
  function tickCuts(b,dt,sound){
    for(const e of [...(b.sortie?.enemies||[])]){
      if(!e.cut||e.hp<=0)continue;
      if(b.sortie.encounter!=='live'){delete e.cut;delete e.fuse;continue}
      if(e.fuse==null){
        e.cut.time-=dt;
        if(e.cut.time<=0)delete e.cut;
      }else if((e.fuse-=dt)<=0){
        sound(e.cut.overdrive?'counter':'snap',{arm:'A',hit:true});
        b.recoverBoost=true;
        // Several detonations in the same pass grant a single step.
        if(e.cut.pass!=null&&b.chainPass!==e.cut.pass){
          b.chainPass=e.cut.pass;
          b.chain=Math.min(b.maxFit?4:specs.A.chainMax,(b.chain||0)+1);
          b.chainLeft=specs.A.chainTime;
        }
        // A fast recall carries the cut to nearby hulls, but never through cover.
        // Use the chain at the instant of the pass, not the number of queued fuses.
        const cut=e.cut,bonus=cut.bonus||0;
        if(b.maxFit&&cut.fast){
          const span=260+20*bonus;
          // A single interception covers the exit. Another pass refreshes it.
          b.sortie.guard=Math.max(b.sortie.guard||0,bonus?1.6:.95);
          const nearby=b.sortie.enemies.filter(o=>o!==e&&HybridFlight.distance(e,o)<span+o.r&&visible(b,e,o,e))
            .sort((a,z)=>HybridFlight.distance(e,a)-HybridFlight.distance(e,z)).slice(0,2);
          for(const o of nearby){
            const dx=o.x-e.x,dy=o.y-e.y,d=Math.hypot(dx,dy)||1;
            imprint(b,'cleave',o,.29,{from:pos(e),a:Math.atan2(dy,dx)});
            b.damageRock(o,3+Math.min(3,bonus),dx/d,dy/d,sound,o,0,{kind:'sear',source:'A'});
          }
        }
        const edge=b.maxFit&&cut.fast?1+Math.min(2,bonus):0;
        const flagship=e.role===4;
        const detonation=(cut.overdrive?6:3)+(cut.fast?2:0)+bonus+edge;
        const breach=flagship?{kind:'breach',source:'A',markedFactor:cut.markedFactor}:null;
        b.damageRock(e,detonation+(flagship&&cut.fast?3:0),cut.dx,cut.dy,sound,e,0,breach);
        delete e.cut;delete e.fuse;
      }
    }
  }
  function sweep(b,p,dt,sound){
    const beam=b.lance;
    if(!beam)return;
    beam.life-=dt;
    if(beam.life<=0){b.lance=null;return}
    for(const ray of beam.trail)ray.age+=dt;
    beam.trail=beam.trail.filter(r=>r.age<.115);
    const origin=ShipModules.muzzle(p,'popgun');
    const {range,target}=b.trace({...origin,a:p.a,pitch:p.pitch},specs.C.range);
    const dx=Math.cos(p.a)*Math.cos(p.pitch),dy=Math.sin(p.a)*Math.cos(p.pitch);
    const end={x:origin.x+dx*range,y:origin.y+dy*range,z:origin.z+Math.sin(p.pitch)*range};
    beam.trail.push({origin,end,age:0,hit:!!target});
    if(b.maxFit)splitSweep(b,p,beam,target,dt,sound);
    beam.delay-=dt;
    if(target&&beam.delay<=0){
      beam.delay=b.maxFit?.15:specs.C.beamStep;
      b.damageRock(target,2,dx,dy,sound,end,0,{kind:'sear',nz:Math.sin(p.pitch)});
    }
  }
  // Shots retain their launch configuration even if a system expires mid-flight.
  function volley(b,p,sound){
    const id=b.craft,s=specs[id],on=b.systemTime>0;
    b.cooldown=s.delay;
    function fire(side,angle,speed,power=1,tilt=0){
      pellet(b,p,side,angle,tilt,speed);
      const v=b.pellets.at(-1);
      Object.assign(v,{power,on,side,launch:{x:p.x,y:p.y,z:p.z},age:0,
        speed:Math.hypot(p.vx,p.vy,p.vz)});
      if(b.maxFit){
        if(id==='H')v.origin=pos(v);
        if(id==='L'||id==='J')v.axis=p.a;
        if(id==='J')v.wave=Math.abs(angle)*2.6;
      }
      return v;
    }
    switch(id){
      case 'F':
        fire(0,0,590,on?4:3);
        break;
      case 'G':{
        const pair=b.volleyId=(b.volleyId||0)+1;
        for(const side of [-1,1])fire(side,-side*.084,1070).pair=pair;
        const speed=Math.hypot(p.vx,p.vy,p.vz);
        if(b.maxFit&&(on||speed>=s.threshold))imprint(b,'wings',p,.105);
        b.cooldown=s.delay-(s.delay-s.fastDelay)*Math.min(1,speed/s.threshold);
        break;
      }
      case 'H':
        fire(1,0,1860,on?6:4);
        break;
      case 'I':{
        const n=(on?20:16)+(b.maxFit?8:0),ring=b.volleyId=(b.volleyId||0)+1;
        for(let i=0;i<n;i++){
          const a=i*2*Math.PI/n;
          fire(0,a,512,1,-p.pitch*(1-Math.cos(a))).ring=ring;
        }
        break;
      }
      case 'J':
        for(const side of [-1,1]){
          fire(side,-side*.13,860,2);
          if(b.maxFit||on)fire(side,side*.16,860,1).outer=true;
          if(b.maxFit&&on)fire(side,side*.36,860,1).outer=true;
        }
        break;
      case 'K':
        b.train=2;b.interval=s.spacing;b.trainPower=on?3:1;
        b.sequence=b.volleyId=(b.volleyId||0)+1;
        Object.assign(fire(0,0,1170),{sequence:b.sequence,beat:1});
        break;
      case 'L':{
        const lock=b.maxFit&&cruiserLock(b,p);
        for(let i=b.maxFit?-3:-2;i<=(b.maxFit?3:2);i++)if(i||on){
          const shard=fire(i/2,i*.24,685);
          if(lock){
            shard.focusId=lock.id;
            shard.fanTime=Math.min(.125,HybridFlight.distance(shard,lock)/2800);
          }
        }
        if(lock)imprint(b,'lock',lock,.48,{id:lock.id,r:lock.r});
        break;
      }
    }
    const voice={G:'twin',H:'rail',K:'slug'}[id];
    sound(s.cue,{voice,arm:id,beat:id==='K'?1:0});
  }
  // Refit events only store world coordinates and numeric ids. Checkpoints can
  // resume between a hit and its follow-up without retaining object pointers.
  const pos=o=>({x:o.x,y:o.y,z:o.z||0});
  function cruiserLock(b,p){
    const {target}=b.trace({...port(p,'L'),a:p.a,pitch:p.pitch},specs.L.range);
    return target?.role===3?target:null;
  }
  function imprint(b,type,o,duration,props={}){
    (b.signatures??=[]).push({...pos(o),type,age:0,duration,...props});
  }
  function signatureTick(b,p,dt,sound){
    const enemies=b.sortie?.enemies||[];
    const active=b.signatures||[];
    b.signatures=[];
    for(const f of active){
      f.age+=dt;
      if(f.type==='lock'||f.type==='charge'){
        const host=enemies.find(e=>e.id===f.id);
        if(host)Object.assign(f,pos(host));
        else if(f.type==='lock')continue;
      }
      if(f.type==='vortex'){
        const remain=1-f.age/f.duration;
        for(const e of enemies){
          const d=HybridFlight.distance(f,e);
          if(d<2||d>f.radius||!visible(b,f,e))continue;
          const pull=(1-d/f.radius)*Math.min(1,dt*10);
          for(const a of ['x','y','z'])e['v'+a]+=((f[a]-e[a])*3.5-e['v'+a])*pull;
        }
        if(remain<=0){
          imprint(b,'nova',f,.38,{radius:f.radius});sound('ripple',{arm:'F',beat:2});
          const caught=enemies.filter(e=>HybridFlight.distance(f,e)<f.radius*.62&&visible(b,f,e));
          for(const e of caught){
            const d=HybridFlight.distance(f,e)||1;
            b.damageRock(e,1,(e.x-f.x)/d,(e.y-f.y)/d,sound,e,0,{kind:'chime',source:'F'});
          }
        }
      }
      if(f.age<f.duration){b.signatures.push(f);continue}
      if(f.type==='twin'){
        // The other barrel fires at the first contact point, not a homing target.
        const from=port(p,'H',-1),x=f.x-from.x,y=f.y-from.y,z=f.z-from.z;
        const d=Math.hypot(x,y,z);
        const forward=(x*Math.cos(p.a)+y*Math.sin(p.a))*Math.cos(p.pitch)+z*Math.sin(p.pitch);
        if(d<1||d>specs.H.range||forward<.65*d)continue;
        const a=Math.atan2(y,x),pitch=Math.atan2(z,Math.hypot(x,y));
        const {target,range}=b.trace({...from,a,pitch},Math.min(specs.H.range,d+95));
        const end={x:from.x+x*range/d,y:from.y+y*range/d,z:from.z+z*range/d};
        imprint(b,'reprise',end,.29,{from:pos(from),hit:!!target});
        sound('discharge',{voice:'rail',arm:'H',beat:2});
        if(target)b.damageRock(target,f.focused?4:2,x/d,y/d,sound,end,0,{kind:'sear',source:'H',nz:z/d});
      }
      if(f.type==='charge'){
        // The planted charge survives destruction of its carrier.
        const host=enemies.find(e=>e.id===f.id);
        const caught=enemies.filter(e=>HybridFlight.distance(f,e)<f.radius&&(e===host||visible(b,f,e,host)));
        imprint(b,'eruption',f,.52,{a:f.a,radius:f.radius});
        sound('nova',{arm:'K',beat:4});
        for(const e of caught){
          const d=HybridFlight.distance(f,e);
          const nx=d?(e.x-f.x)/d:Math.cos(f.a),ny=d?(e.y-f.y)/d:Math.sin(f.a);
          b.damageRock(e,d<85?4:2,nx,ny,sound,e,0,{kind:'crush',source:'K'});
        }
      }
      if(f.type==='echo'){
        const e=enemies.find(e=>e.id===f.id);
        if(!e||HybridFlight.distance(f,e)>125||!visible(b,f,e))continue;
        imprint(b,'scar',e,.36,{a:f.a+1.48,echo:true,r:e.r});
        b.damageRock(e,1,Math.cos(f.a),Math.sin(f.a),sound,e,0,{kind:'sear',source:'A'});
      }
      if(f.type==='wings'&&b.sortie?.encounter==='live'){
        for(const side of [-1,1]){
          pellet(b,p,side*1.95,-side*.21,0,1240);
          Object.assign(b.pellets.at(-1),{power:1,side,age:0,echo:true,speed:0});
        }
        sound('discharge',{arm:'G'});
      }
    }
  }
  function relayLocks(b,hits,sound){
    // Resolve the whole path against the same cover, before the first target breaks.
    const drones=hits.filter(o=>o.drone),linked=new Set();
    for(const e of drones)imprint(b,'node',e,.46);
    for(let i=1;i<drones.length;i++){
      const a=drones[i-1],z=drones[i];
      if(visible(b,a,z,a)){imprint(b,'link',z,.43,{from:pos(a)});linked.add(z)}
    }
    // A single lock can relay once around the flight path, but the two
    // interceptors must still have an unobstructed path to one another.
    if(drones.length===1){
      const from=drones[0],relay=b.sortie.enemies.filter(e=>e!==from&&
        HybridFlight.distance(from,e)<specs.B.range&&visible(b,from,e,from))
        .sort((a,z)=>HybridFlight.distance(from,a)-HybridFlight.distance(from,z))[0];
      if(relay){
        const d=HybridFlight.distance(from,relay)||1;
        imprint(b,'link',relay,.43,{from:pos(from)});
        imprint(b,'node',relay,.46);
        b.damageRock(relay,1,(relay.x-from.x)/d,(relay.y-from.y)/d,sound,relay,0,{kind:'chime',source:'B'});
      }
    }
    if(linked.size)sound('chime');
    return linked;
  }
  function splitSweep(b,p,beam,center,dt,sound){
    const u=1-beam.life/specs.C.duration;
    const angle=.055+.42*Math.sin(u*Math.PI);
    beam.fans=[];
    beam.auxDelay=(beam.auxDelay||0)-dt;
    const targets=new Set([center]);
    for(const side of [-1,1]){
      const origin=ShipModules.muzzle(p,null,[24,side*29,10]),a=p.a+side*angle;
      const {target,range}=b.trace({...origin,a,pitch:p.pitch},specs.C.range);
      const dx=Math.cos(a)*Math.cos(p.pitch),dy=Math.sin(a)*Math.cos(p.pitch);
      const end={x:origin.x+range*dx,y:origin.y+range*dy,z:origin.z+range*Math.sin(p.pitch)};
      beam.fans.push({origin,end,hit:!!target});
      if(!target||targets.has(target)||beam.auxDelay>0)continue;
      targets.add(target);
      b.damageRock(target,1,dx,dy,sound,end,0,{kind:'sear',source:'C'});
    }
    if(targets.size>1)beam.auxDelay=.18;
  }
  function rayBreak(b,v,o,range,sound){
    const speed=Math.hypot(v.vx,v.vy,v.vz),dir={x:v.vx/speed,y:v.vy/speed,z:v.vz/speed};
    const reach=Math.max(0,specs.H.range-range);
    const {target,range:d}=b.trace(v,reach,o);
    const end={x:v.x+dir.x*d,y:v.y+dir.y*d,z:v.z+dir.z*d};
    const focused=range>=specs.H.focus;
    imprint(b,'rail',end,.39,{from:v.origin||v.launch,focus:pos(v),focused});
    if(v.origin)imprint(b,'twin',v,.15,{focused});
    if(target?.drone)b.damageRock(target,focused?5:2,dir.x,dir.y,sound,end,0,{kind:'sear',source:'H',nz:dir.z});
  }
  function foldNet(v,dt){
    v.age+=dt;
    const a=v.axis+v.lane*.128*Math.cos(v.age*5.5);
    const lateral=Math.hypot(v.vx,v.vy);
    v.vx=lateral*Math.cos(a);v.vy=lateral*Math.sin(a);v.a=a;
    (v.ribbon??=[]).push(pos(v));if(v.ribbon.length>13)v.ribbon.shift();
  }
  function refractShot(b,v,dt){
    const turnTo=(a,pitch=v.pitch)=>{
      const speed=Math.hypot(v.vx,v.vy,v.vz);
      v.vx=speed*Math.cos(a)*Math.cos(pitch);v.vy=speed*Math.sin(a)*Math.cos(pitch);
      v.vz=speed*Math.sin(pitch);v.a=a;v.pitch=pitch;
    };
    if(v.kind==='I'&&!v.inward&&v.life<=dt){
      v.inward=true;v.life=.52;
      const o=v.launch;
      turnTo(Math.atan2(o.y-v.y,o.x-v.x),Math.atan2(o.z-v.z,Math.hypot(o.x-v.x,o.y-v.y)));
    }
    if(v.kind==='J'){
      const u=Math.min(1,v.age/.7);
      turnTo(v.axis+(v.outer?1:-1)*v.side*v.wave*Math.cos(u*2*Math.PI));
    }
    if(v.kind==='J'||v.kind==='L'||v.kind==='G'||v.kind==='K'||v.kind==='H'){
      const trace=v.ribbon??=[];
      trace.push(pos(v));if(trace.length>22)trace.shift();
    }
    if(v.kind==='L'&&v.age<(v.fanTime??.19))turnTo(v.axis+v.side*(1.1-v.age*5));
  }
  function steer(b,v,dt){
    v.age+=dt;
    if(b.maxFit)refractShot(b,v,dt);
    if(v.kind!=='L')return;
    const trail=v.trail??=[];
    if(!trail.length||v.age-trail.at(-1).age>=.024){
      trail.push({x:v.x,y:v.y,z:v.z,age:v.age});
      if(trail.length>7)trail.shift();
    }
    if(v.age<(b.maxFit?(v.fanTime??.19):.09))return;
    if(b.maxFit){
      const targets=(b.sortie?.enemies||[]).filter(e=>HybridFlight.distance(v,e)<specs.L.range&&visible(b,v,e));
      const focus=v.focusId==null?null:targets.find(e=>e.id===v.focusId&&e.role===3);
      if(!focus)delete v.focusId;
      const target=focus??targets.find(e=>e.id===v.seek)??targets[Math.abs(Math.round(v.side*2))%targets.length];
      if(!target)return;
      v.guided=true;v.seek=target.id;
      const d=HybridFlight.distance(v,target)||1,k=1-Math.exp(-dt*(focus?29:v.on?19:14));
      for(const a of ['x','y','z'])v['v'+a]+=(685*(target[a]-v[a])/d-v['v'+a])*k;
      v.a=Math.atan2(v.vy,v.vx);v.pitch=Math.atan2(v.vz,Math.hypot(v.vx,v.vy));
      return;
    }
    let best=v.on?-.15:.68,target;
    const speed=Math.hypot(v.vx,v.vy,v.vz);
    for(const e of b.sortie?.enemies||[]){
      const d=HybridFlight.distance(v,e);
      if(d<1||d>specs.L.range)continue;
      const cos=((e.x-v.x)*v.vx+(e.y-v.y)*v.vy+(e.z-v.z)*v.vz)/(speed*d);
      if(cos>best&&visible(b,v,e)){target=e;best=cos}
    }
    if(!target)return;
    v.guided=true;
    const k=1-Math.exp(-(v.on?13:5)*dt),d=HybridFlight.distance(v,target);
    for(const a of ['x','y','z'])v['v'+a]+=(speed*(target[a]-v[a])/d-v['v'+a])*k;
    v.a=Math.atan2(v.vy,v.vx);v.pitch=Math.atan2(v.vz,Math.hypot(v.vx,v.vy));
  }
  function gravityHit(b,v,o){
    if(!v.bank||!b.well||!o.drone||o.lastBank===v.bank||
       HybridFlight.distance(b.well,o)>172||!visible(b,b.well,o))return 1;
    o.lastBank=v.bank;
    b.arcs.push({x:o.x,y:o.y,z:o.z,from:{...b.well},life:.24,gravity:true});
    return 2;
  }
  function contact(b,v,o,sound){
    const id=v.kind;
    const range=id==='H'?HybridFlight.distance(v.launch,v):0;
    const qualifies=id==='G'?v.speed>=specs.G.threshold:id==='H'?range>=specs.H.focus:
      id==='I'?HybridFlight.distance(v.launch,v)<=175:id==='L'?v.guided:true;
    // Keep volley numbers on each target so a save between impacts preserves the combo.
    if(o.drone){
      let fx;
      if(id==='G'&&(qualifies||v.on)&&v.pair){
        if(o.lastPair===v.pair){
          const flare=v.on&&qualifies;
          v.power+=(flare?3:1)+(b.maxFit&&qualifies?1:0);v.impactKind='sear';fx=flare?'flare':'cross';
        }
        else o.lastPair=v.pair;
      }
      if(id==='H'){
        if(qualifies){
          fx='focus';
          if(b.maxFit){
            v.power+=4;
            if(b.craft==='H'&&!b.laserInstalled)b.cooldown=Math.max(0,b.cooldown-.32);
          }
        }
        else{
          v.power=range<specs.H.focus/2?2:3;
          if(v.on&&b.craft==='H'&&!b.laserInstalled)b.cooldown=Math.max(0,b.cooldown-.3);
        }
      }
      if(id==='I'&&v.ring&&o.lastRing!==v.ring&&
         HybridFlight.distance(v.launch,v)<=(v.on?specs.I.expanded:specs.I.near)){
        o.lastRing=v.ring;v.power++;fx='ring';
      }
      if(id==='L'&&v.guided)fx='pearl';
      if(id==='J'&&v.outer)fx='sail';
      if(id==='K'&&v.sequence){
        if(v.beat===1)o.firstBeat=v.sequence;
        if(v.beat===2&&o.firstBeat===v.sequence)o.secondBeat=v.sequence;
        if(v.beat===3&&o.secondBeat===v.sequence){
          v.power+=b.maxFit?4:2;v.impactKind='crush';fx='finish';
        }
      }
      if(fx)b.arcs.push({x:o.x,y:o.y,z:o.z,fx,side:v.side,life:.32});
    }
    if(b.maxFit&&o.drone){
      if(id==='H')rayBreak(b,v,o,range,sound);
      if(id==='G'&&v.pair===o.lastPair&&v.impactKind==='sear')imprint(b,'fork',v,.33,{a:v.a});
      if(id==='K'&&v.beat===3){
        const radius=v.impactKind==='crush'?183:98;
        if(v.impactKind==='crush'){
          imprint(b,'charge',o,.22,{id:o.id,a:v.a,radius});
        }else imprint(b,'flare',v,.32,{a:v.a,radius});
        const near=b.sortie.enemies.filter(e=>e!==o&&HybridFlight.distance(v,e)<radius&&visible(b,v,e,o));
        for(const e of near){
          const d=HybridFlight.distance(v,e)||1;
          b.damageRock(e,1,(e.x-v.x)/d,(e.y-v.y)/d,sound,e,0,{kind:'crush',source:'K'});
        }
      }
      if(id==='L'&&v.guided)imprint(b,v.focusId!=null&&v.focusId===o.id?'needle':'bloom',v,.34,{a:v.a});
    }
    if(o.drone&&qualifies&&!b.intel&&b.craft===id){
      b.readings=(b.readings||0)+1;
      if(b.readings>=specs[id].samples)evidence(b,v,b.readings);
    }
    if(id==='F'){
      const r=(v.on?174:95)*(b.maxFit?1.5:1);
      if(b.maxFit)imprint(b,'vortex',v,.5,{radius:r});
      b.arcs.push({...v,r,life:.32});
      const others=(b.sortie?.enemies||[]).filter(t=>t!==o&&HybridFlight.distance(t,v)<r&&visible(b,v,t,o.drone?o:null));
      for(const e of others){
        const d=HybridFlight.distance(e,v)||1;
        b.damageRock(e,2,(e.x-v.x)/d,(e.y-v.y)/d,sound,e,0,{kind:'chime',source:'F'});
      }
    }
  }
  function paintVolley(c,b,point,line){
    const s=specs[b.craft],tint=s.color;
    for(const v of b.pellets){
      if(!v.power)continue;
      const a=point(v);if(!a)continue;
      const fast=v.kind==='G'&&v.speed>=specs.G.threshold;
      const tail=Math.min(v.age,fast?.098:s.tail),z=point({x:v.x-v.vx*tail,y:v.y-v.vy*tail,z:v.z-v.vz*tail});
      const k=Math.min(2,a.k||1),w=s.width*k*(v.beat===3?1.75:1);
      const heading=z?Math.atan2(a.y-z.y,a.x-z.x):0;
      if(v.kind==='L'){
        let prev=a;
        for(let i=(v.trail?.length||0)-1;i>=0;i--){
          const next=point(v.trail[i]),f=(i+1)/v.trail.length;
          line(prev,next,tint+'59',w*f*2.3);line(prev,next,tint,w*f);
          prev=next;
        }
      }else if(v.kind!=='I'){
        line(a,z,tint+'42',w*3);line(a,z,tint,w);line(a,z,'#ffffff',w*.38);
      }
      light(c,a,w*2.6,tint);
      c.save();c.translate(a.x,a.y);c.rotate(heading);c.scale(k,k);
      c.strokeStyle=tint;c.lineWidth=1.8;
      if(v.kind==='F'){
        for(let j=0;j<3;j++){
          c.beginPath();c.ellipse(0,0,17,6,v.age*7+j*2.094,0,Math.PI*2);c.stroke();
        }
      }else if(v.kind==='I'){
        const r=12+Math.min(1,v.age*4)*22;
        for(const dx of [0,-6]){
          c.beginPath();c.arc(dx-r,0,r,-.48,.48);c.stroke();
        }
      }else if(v.kind==='H'){
        for(let i=0;i<3;i++){
          const x=-38*i-14;
          if(v.age*1860< -x)break;
          c.beginPath();c.ellipse(x,0,3,9+i*3,0,0,Math.PI*2);c.stroke();
        }
      }else if(v.kind==='J'){
        for(const sign of [-1,1]){
          c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-22,sign*10,-46,0);c.stroke();
        }
      }else if(v.kind==='G'){
        c.beginPath();c.moveTo(-4,0);c.lineTo(fast?-48:-23,(fast?15:9)*v.side);c.stroke();
        if(fast){
          c.lineTo(-14,0);c.closePath();c.fillStyle='#ffb94c9a';c.fill();
        }
      }else if(v.kind==='L'||v.kind==='K'){
        const r=v.beat===3?(v.power>1?19:15):v.kind==='K'?9:6;
        if(v.beat===3&&v.power>1){
          for(const sign of [-1,1]){
            c.beginPath();c.moveTo(5,0);c.quadraticCurveTo(-21,sign*29,-69,sign*14);
            c.strokeStyle='#ffd398';c.lineWidth=3;c.stroke();
          }
        }
        for(let i=0;i<v.beat;i++){
          const x=-r*2-10*i;
          c.beginPath();c.moveTo(x-5,-9);c.lineTo(x,0);c.lineTo(x-5,9);c.stroke();
        }
        c.fillStyle=v.guided?'#ffffff':tint;c.beginPath();
        c.moveTo(r,0);c.lineTo(-3,-r*.69);c.lineTo(-r*2,0);c.lineTo(-3,r*.69);c.fill();
      }
      c.restore();
    }
    for(const o of b.arcs){
      const q=point(o);if(!q)continue;
      c.globalAlpha=o.life/.32;c.lineWidth=5*c.globalAlpha;c.strokeStyle=tint;
      if(o.fx){
        const u=1-c.globalAlpha**3,k=Math.min(2,q.k||1);
        c.save();c.translate(q.x,q.y);c.scale(k,k);
        if(o.fx==='ring'){
          for(let j=0;j<8;j++){
            c.rotate(Math.PI/4);
            c.beginPath();c.arc(0,0,24+64*u,-.31,.31);c.stroke();
            line({x:28+50*u,y:0},{x:48+69*u,y:0},'#ceefff',2);
          }
        }else if(o.fx==='pearl'||o.fx==='sail'){
          const sail=o.fx==='sail';
          c.rotate(sail?o.side*.8:u*1.2);
          for(let j=0;j<(sail?2:5);j++){
            c.rotate(sail?Math.PI:Math.PI*.4);
            const r=(sail?78:42)*u;
            c.beginPath();c.moveTo(8,0);c.quadraticCurveTo(r,-13,r+18,0);c.quadraticCurveTo(r,8,8,0);
            c.lineWidth=1.6;c.stroke();
          }
        }else if(o.fx==='cross'||o.fx==='flare'){
          if(o.fx==='flare'){
            c.lineWidth=3;c.strokeStyle='#fff6ac';
            for(let j=0;j<4;j++){
              const a=j*Math.PI/2;
              c.beginPath();c.arc(0,0,32+64*u,a-.42,a+.42);c.stroke();
            }
          }
          for(const sign of [-1,1]){
            c.save();c.rotate(sign*.66);
            const reach=32+78*u;
            c.fillStyle=tint;c.beginPath();c.moveTo(-reach,0);c.lineTo(0,-7);c.lineTo(reach,0);c.lineTo(0,7);c.fill();
            line({x:-reach*.77,y:0},{x:reach*.77,y:0},'#fff6b0',2);c.restore();
          }
        }else if(o.fx==='finish'){
          for(let j=0;j<3;j++){
            c.rotate(2*Math.PI/3);
            c.lineWidth=11*(1-u)+3;
            c.beginPath();c.arc(0,0,25+62*u,-.82,.82);c.stroke();
            line({x:23+28*u,y:0},{x:38+79*u,y:0},'#ffb38c',6);
          }
        }else{
          for(let i=0;i<2;i++){
            c.beginPath();c.ellipse(0,0,35+u*85,10+u*24,i*Math.PI/2,0,Math.PI*2);c.stroke();
          }
        }
        c.restore();continue;
      }
      const r=o.r*(1-c.globalAlpha**3)*(q.k||1);
      c.beginPath();c.arc(q.x,q.y,r,0,Math.PI*2);c.stroke();
      if(o.on){
        c.save();c.translate(q.x,q.y);c.rotate(o.life*4);
        for(let i=0;i<6;i++){
          c.rotate(Math.PI/3);
          line({x:r*.65,y:-r*.375},{x:r*.65,y:r*.375},'#fcd8ff',2.4);
          line({x:r*.69,y:0},{x:r,y:0},'#c287ff',1.6);
        }
        c.restore();
      }
    }
  }
  function start(b,p,sound){
    if(b.cooldown>0)return;
    const id=b.craft;
    if(id==='A'){
      if(marked(b).length)return;
      // Local pulse for breaking debris without committing to a boost.
      pulse(b,p,sound,false);
    }else if(id==='D'){
      const bank=b.volleyId=(b.volleyId||0)+1;
      const width=b.maxFit?6:4;
      for(let i=-width;i<=width;i++){
        pellet(b,p,i<0?-1:1,i*.098,i%2*.035,520);
        if(b.well)b.pellets.at(-1).bank=bank;
        if(b.maxFit){
          const shot=b.pellets.at(-1);
          shot.net=true;shot.axis=p.a;shot.lane=i;shot.age=0;
        }
      }
      b.cooldown=specs.D.delay;b.pull=1.22;sound('salvage',{arm:'D'});
    }else if(specs[id].cue)volley(b,p,sound);
  }
  function tick(b,p,held,dt,sound){
    if(b.returnArc&&(b.returnArc.life-=dt)<=0)b.returnArc=null;
    if(b.maxFit&&b.signatures?.length)signatureTick(b,p,dt,sound);
    if(b.craft==='C'){
      sweep(b,p,dt,sound);
      if(held&&!b.lance)b.fire(p,sound,false);
      return;
    }
    if(b.train>0)b.interval-=dt;
    while(b.train>0&&b.interval<=0){
      b.train--;b.interval+=specs.K.spacing;
      pellet(b,p,0,0,0,1170);
      Object.assign(b.pellets.at(-1),{age:0,power:b.train?1:(b.trainPower||1),sequence:b.sequence,beat:3-b.train});
      sound(b.train?'discharge':'snap',{voice:'slug',arm:'K',beat:3-b.train});
    }
    b.pull=Math.max(0,b.pull-dt);
    b.arcs=b.arcs.filter(a=>(a.life-=dt)>0);
    if(b.craft!=='B'){
      if(b.craft==='A'){
        b.chainLeft=b.sortie?.encounter==='live'?Math.max(0,(b.chainLeft||0)-dt):0;
        if(!b.chainLeft)b.chain=0;
        tickCuts(b,dt,sound);
        if(b.dashStart&&(b.dashStart.age+=dt)>.43)b.dashStart=null;
        b.wake=(b.wake||[]).filter(w=>(w.life-=dt)>0);
        if(b.pulse&&(b.pulse.life-=dt)<=0)b.pulse=null;

        if(b.sortie?.mode==='combat'){
          if(b.winding&&held){
            const last=b.wind;
            b.wind=Math.min(1,b.wind+dt/.6);
            if(last<1&&b.wind===1)sound('primed');
          }else if(!held){
            if(b.winding&&b.wind===1)pulse(b,p,sound,true);
            b.wind=0;b.winding=false;
          }
          return;
        }
        b.wind=0;b.winding=false;
      }
      if(held)start(b,p,sound);
      return;
    }
    if(!held||b.cooldown>0){b.locks=[];b.charge=0;b.grace=0;return}
    const hits=acquire(b,p);
    b.locks=hits.map(o=>({x:o.x,y:o.y,z:o.z,r:o.r,drone:!!o.drone}));
    if(!hits.length){
      b.grace=Math.max(0,b.grace-dt);
      if(!b.grace)b.charge=0;
      return;
    }
    b.grace=specs.B.grace;
    if(!b.charge)sound('tune',{arm:'B',beat:2});
    b.charge=Math.min(1,b.charge+dt/(b.maxFit?.28:specs.B.lockTime));
    if(b.charge<1)return;
    if(hits.length>=2&&hits.some(o=>o.drone)){
      evidence(b,p,hits.length);
      b.buffer=specs.B.bufferTime;
    }
    b.arcs=b.locks.map(o=>({...o,life:.24}));
    b.locks=[];b.charge=0;b.cooldown=specs.B.delay;sound('resonate',{arm:'B'});
    const eye=port(p,'B');
    const linked=b.maxFit?relayLocks(b,hits,sound):null;
    for(const o of hits){
      const d=HybridFlight.distance(o,eye)||1;
      const nx=(o.x-eye.x)/d,ny=(o.y-eye.y)/d;
      b.damageRock(o,o.drone&&o!==hits[0]&&!linked?.has(o)?1:2,nx,ny,sound,o,0,{kind:'chime',source:'B',pan:2*(ny*Math.cos(p.a)-nx*Math.sin(p.a))});
    }
  }
  function paintSurvey(c,b,p,point,line){
    const threat=approach(b,p),q=point(p);
    if(!q||(!threat&&!b.buffer&&!b.absorbed))return;
    c.save();
    const k=Math.min(2,q.k||1),flash=(b.absorbed||0)/.42;
    if(b.buffer||flash){
      const span=flash?1:Math.min(1,b.buffer/specs.B.bufferTime);
      c.strokeStyle=flash?'#fff1d8':'#ae9aff';
      c.globalAlpha=flash||.74;c.lineWidth=flash?2+6*flash:2;
      const radius=(flash?56+65*(1-flash):56)*k;
      for(let i=0;i<3;i++){
        const a=i*2.094+b.elapsed*.85;
        c.beginPath();c.arc(q.x,q.y,radius,a,a+1.82*span);c.stroke();
      }
    }
    const t=threat&&point(threat.rock);
    if(t){
      const a=Math.atan2(t.y-q.y,t.x-q.x),r=(threat.rock.r+8)*(t.k||1);
      const ink=threat.time<.4?'#ff6747':'#ffbf67';
      c.globalAlpha=.95;c.strokeStyle=ink;c.lineWidth=3;
      c.beginPath();c.arc(t.x,t.y,r,a+2.14,a+4.14);c.stroke();
      for(let i=0;i<2;i++){
        const d=(68+i*12)*k;
        const tip={x:q.x+d*Math.cos(a),y:q.y+d*Math.sin(a)};
        for(const side of [-1,1])line(tip,{x:tip.x-13*k*Math.cos(a+side*.74),y:tip.y-13*k*Math.sin(a+side*.74)},ink,3);
      }
    }
    c.restore();
  }
  // World-space paths are shared by all cameras. Never consume simulation RNG
  // while painting, even when a projected endpoint is outside the view.
  function paintSignatures(c,b,p,point,line,top){
    c.save();c.globalCompositeOperation='lighter';c.lineJoin='round';
    const id=b.craft,tau=2*Math.PI,ink=specs[id].color;
    function ray(a,z,col,w){
      line(a,z,col+'26',w*4.7);line(a,z,col+'9e',w*1.9);line(a,z,'#fffffa',w*.54);
    }
    function arc(x,y,r,angle,len,w,col){
      c.beginPath();c.arc(x,y,r,angle,angle+len);c.lineWidth=w;c.strokeStyle=col;c.stroke();
    }
    function petal(len,width,col){
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(len*.35,width,len,0);
      c.quadraticCurveTo(len*.48,-width*.48,0,0);c.fillStyle=col;c.fill();
    }
    function local(a,theta){
      c.save();c.translate(a.x,a.y);c.rotate(theta);const k=Math.min(1.7,a.k||1);c.scale(k,k);
    }
    if(id==='L'&&b.sortie?.encounter==='live'&&!b.signatures?.some(f=>f.type==='lock')){
      const aim=cruiserLock(b,p),q=aim&&point(aim);
      if(q){
        local(q,0);
        for(let i=0;i<6;i++){
          c.rotate(tau/6);
          arc(0,0,aim.r+9,-.15,.3,1.8,'#77ffcaae');
        }
        c.restore();
      }
    }
    for(const f of b.signatures||[]){
      const q=point(f);if(!q)continue;
      if(top&&id==='A'&&f.type==='scar'){
        // The first edge is drawn with the live impact. The delayed cut
        // only appears if signatureTick found the target a second time.
        if(f.echo)cutFlash(c,q,f.a-.38,f.age/f.duration,f.r,true);
        continue;
      }
      const u=f.age/f.duration,t=1-(1-u)**3;
      c.save();c.globalAlpha=Math.min(1,2.3*(1-u));
      if(f.type==='link'){
        const a=point(f.from);
        if(a){
          ray(a,q,'#b248ff',5);
          for(let j=0;j<4;j++){
            const v=(u*1.5+j*.25)%1;
            light(c,{x:a.x+v*(q.x-a.x),y:a.y+v*(q.y-a.y)},14,'#e676ff');
          }
        }
      }else if(f.type==='cleave'){
        const a=point(f.from);
        if(a){
          const x=q.x-a.x,y=q.y-a.y;
          const tip={x:a.x+t*x,y:a.y+t*y};
          const bend={x:(a.x+tip.x)/2-y*.19,y:(a.y+tip.y)/2+x*.19};
          for(const [width,color] of [[19,'#137aff44'],[8,'#32ceff99'],[2.6,'#dfffff']]){
            c.beginPath();c.moveTo(a.x,a.y);c.quadraticCurveTo(bend.x,bend.y,tip.x,tip.y);
            c.lineWidth=width*(1-u);c.strokeStyle=color;c.stroke();
          }
          light(c,tip,24*(1-u),'#9cffff');
        }
      }else if(f.type==='twin'){
        const a=point(port(p,'H',-1));
        if(a){
          light(c,a,14+28*u,'#168cff');
          local(a,Math.atan2(q.y-a.y,q.x-a.x));
          for(let i=0;i<6;i++){
            c.rotate(tau/6);
            line({x:52-40*u,y:0},{x:64-48*u,y:0},'#9ffaff',2);
          }
          c.restore();
        }
      }else if(f.type==='reprise'){
        const a=point(f.from);
        if(a){
          const dx=q.x-a.x,dy=q.y-a.y,len=Math.hypot(dx,dy);
          local(a,Math.atan2(dy,dx));
          const span=len/Math.min(1.7,a.k||1);
          for(const s of [-1,1]){
            c.beginPath();c.moveTo(0,0);
            c.bezierCurveTo(span*.25,s*36*(1-t),span*.72,-s*24*(1-t),span,0);
            c.strokeStyle='#148cff88';c.lineWidth=8;c.stroke();
            c.strokeStyle='#a6ffff';c.lineWidth=1.5;c.stroke();
          }
          c.restore();
          ray(a,q,'#268aff',10*(1-u)+1);
          light(c,q,55*(1-u),'#3cadff');
          if(f.hit){
            local(q,Math.atan2(dy,dx));
            for(let i=0;i<16;i++){
              const h=Math.sin(i*27)*t*44,w=t*(36+(i*43)%86);
              line({x:w*(.28+u*.7),y:h*.7},{x:w,y:h},i%2?'#2ebcff':'#c5ffff',1.7);
            }
            c.restore();
          }
        }
      }else if(f.type==='charge'){
        local(q,u*2.2);
        for(let i=0;i<3;i++){
          c.rotate(tau/3);
          arc(0,0,68-52*u,-.79,1.58,4,'#ff591f');
          line({x:60-52*u,y:0},{x:82-52*u,y:0},'#ffdd83',3);
        }
        c.restore();
        light(c,q,19+43*u,'#ff4915');
      }else if(f.type==='eruption'){
        local(q,f.a);
        const r=f.radius*t;
        light(c,{x:0,y:0},132*(1-u),'#ff480d');
        // Lobes of hot gas, a broken pressure front and fast cooling fragments.
        for(let i=0;i<13;i++){
          c.rotate(2.4);
          const reach=r*(.38+.39*Math.sin(i*43)**2);
          c.save();c.translate(reach*.5,0);
          c.scale(1,.48+.23*Math.sin(i));
          c.globalAlpha*=.65*(1-u);
          light(c,{x:0,y:0},(39+i%4*10)*(1-u)+6,'#ff3609');
          c.restore();
          petal(reach,28*(1-u),i%2?'#ff4d1366':'#ffb42c77');
          const edge=r*(.92+.06*Math.sin(i));
          arc(0,0,edge,0,.22,1+6*(1-u),'#ff713c66');
          c.save();
          c.translate(edge*.77,0);c.rotate(i*9+u*4);
          c.globalAlpha*=.62*(1-t*.7);
          light(c,{x:0,y:0},10+(i%5)*6,'#ef3706');
          c.restore();
        }
        for(let i=0;i<38;i++){
          c.rotate(2.4);
          const end=(.36+(i*13%29)/32)*r;
          line({x:end*(.49+.5*u),y:0},{x:end,y:0},i%3?'#ff712c':'#ffe699',.8+i%3);
          c.fillStyle=i%2?'#ffac39':'#ff5211';
          c.fillRect(end*.84,11*Math.sin(i),2+i%5,1+i%3);
        }
        c.restore();
      }else if(f.type==='lock'){
        local(q,.55*t);
        for(let i=0;i<6;i++){
          c.rotate(tau/6);
          const r=f.r+9+28*(1-t);
          arc(0,0,r,-.22,.44,1.6,'#82ffe1');
          line({x:r-6,y:0},{x:r+4,y:0},'#c2ffdb',2.5);
        }
        c.restore();
      }else if(f.type==='needle'){
        local(q,f.a);
        for(const s of [-1,1]){
          line({x:-12*t,y:0},{x:-45*t,y:s*24*t},'#8affde',2*(1-u));
        }
        petal(62*t,11*(1-u),'#a6ffbf');
        c.restore();
        light(c,q,30*(1-u),'#26ffa8');
      }else if(f.type==='rail'){
        const a=point(f.from),mid=point(f.focus);
        ray(a,q,'#17dfff',7*(1-u)+1);
        if(f.focused&&mid){
          const head={x:mid.x+t*(q.x-mid.x),y:mid.y+t*(q.y-mid.y)};
          ray(mid,head,'#5affdb',9*(1-u)+1);
          light(c,head,30*(1-u),'#abffeb');
        }
        if(a&&mid){
          const angle=Math.atan2(mid.y-a.y,mid.x-a.x);
          local(mid,angle);
          for(let i=0;i<4;i++){
            c.beginPath();c.ellipse(-22*i,0,4+t*8,12+35*t+i*6,0,0,tau);
            c.strokeStyle=i%2?'#8efffc':'#28aaff';c.lineWidth=2;c.stroke();
          }
          c.restore();
        }
      }else{
        local(q,f.a||0);
        if(f.type==='scar'||f.type==='fork'){
          c.rotate(f.type==='scar'?.54:.86);
          for(let i=0;i<(f.type==='fork'?2:1);i++){
            const r=50+t*84;
            ray({x:-r,y:0},{x:r,y:0},i?'#ff4c1a':ink,6*(1-u)+1);
            for(const s of [-1,1]){
              c.scale(s,s);petal(r*1.25,24*(1-u),i?'#ff4a0777':ink+'88');c.scale(s,s);
            }
            c.rotate(-1.57);
          }
        }else if(f.type==='node'){
          c.rotate(u*1.45);
          for(let i=0;i<6;i++){
            c.rotate(tau/6);
            line({x:34*t,y:-20*t},{x:34*t,y:20*t},'#efa2ff',3);
            arc(0,0,30+t*44,i*.1,.65,2,'#b65bff');
            petal(50*t,16,'#ab54ff55');
          }
        }else if(f.type==='vortex'||f.type==='nova'){
          const imploding=f.type==='vortex',r=f.radius*(imploding?1-u:t);
          if(imploding){
            c.globalAlpha=1;
            c.globalCompositeOperation='source-over';
            const g=c.createRadialGradient(0,0,0,0,0,r+1);
            g.addColorStop(0,'#0b011afa');g.addColorStop(.32,'#241039aa');g.addColorStop(1,'#37126900');
            c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.globalCompositeOperation='lighter';
          }
          for(let j=0;j<8;j++){
            c.rotate(tau/8);
            arc(0,0,r*.92,u*5,.62,imploding?2:4,'#b883ff');
            if(imploding){
              c.rotate(-u*3);
              c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-r*.35,r*.74,r*.86,0);
              c.strokeStyle='#aa62ffac';c.lineWidth=2.5;c.stroke();c.rotate(u*3);
            }
          }
          light(c,{x:0,y:0},imploding?16+26*u:118*(1-u),'#9e43fa');
        }else if(f.type==='flare'||f.type==='bloom'){
          const fire=f.type==='flare',r=fire?f.radius:65;
          c.rotate(t*.6);
          for(let i=0;i<(fire?12:6);i++){
            c.rotate(tau/(fire?12:6));
            petal(r*t*(i%2?.66:1),fire?40:21,fire?'#f5301499':'#34ffb686');
            arc(0,0,r*t,0,fire?.31:.64,2,fire?'#ffaf55':'#caffca');
          }
        }
        c.restore();
      }
      c.restore();
    }
    if(id==='C'&&b.lance?.fans){
      const m=point(ShipModules.muzzle(p,'popgun'));
      for(const fan of b.lance.fans){
        const a=point(fan.origin),z=point(fan.end);
        if(!a||!z||!m)continue;
        const center=point(b.lance.trail.at(-1).end);
        if(center){
          const g=c.createLinearGradient(m.x,m.y,z.x,z.y);
          g.addColorStop(0,'#ff711f48');g.addColorStop(1,'#ff842000');
          c.beginPath();c.moveTo(a.x,a.y);c.lineTo(z.x,z.y);c.lineTo(center.x,center.y);c.closePath();
          c.fillStyle=g;c.fill();
        }
        ray(a,z,'#ff7311',4);light(c,a,26,'#ff8215');
        if(fan.hit)light(c,z,37,'#ffba44');
      }
    }
    const colors={D:'#18db92',G:'#ff731c',H:'#22ccff',J:'#ff54b6',K:'#fb3417',L:'#22eba8'};
    for(const v of b.pellets){
      if(v.kind!==id)continue;
      const q=point(v);if(!q)continue;
      if(v.ribbon){
        const col=id==='J'&&v.side<0?'#749eff':id==='G'&&v.echo?'#ff3544':colors[id];
        const width=id==='K'&&v.beat===3?10:id==='H'?7:id==='D'?1.6:id==='J'||v.echo||v.focusId!=null?5:3;
        let prev=q;
        for(let i=v.ribbon.length-1;i>=0;i--){
          const z=point(v.ribbon[i]),f=(i+1)/v.ribbon.length;
          c.globalAlpha=f;
          line(prev,z,col+'46',width*3*f);line(prev,z,col,width*f);
          if(v.focusId!=null)line(prev,z,'#fffdd5',1.7*f);
          prev=z;
        }
        c.globalAlpha=1;
        if(id==='H'&&v.origin)ray(point(v.origin),q,col,3);
        if(id==='J'&&v.ribbon.length>4){
          const start=point(v.ribbon[0]);
          if(start){
            const g=c.createLinearGradient(start.x,start.y,q.x,q.y);
            g.addColorStop(0,col+'00');g.addColorStop(.8,col+'65');g.addColorStop(1,'#fff9fd');
            c.beginPath();
            for(let i=0;i<v.ribbon.length;i++){
              const z=point(v.ribbon[i]);if(z)c.lineTo(z.x,z.y);
            }
            c.lineTo(q.x,q.y);c.fillStyle=g;c.fill();
          }
        }
      }
      const back=point({x:v.x-v.vx*.02,y:v.y-v.vy*.02,z:v.z-v.vz*.02});
      if(!back)continue;
      local(q,Math.atan2(q.y-back.y,q.x-back.x));
      if(id==='I'){
        const col=v.inward?'#ff85ac':'#538fff';
        for(const sign of [-1,1]){
          const tip={x:-28,y:sign*18};
          line(tip,{x:3,y:0},col+'52',9);line(tip,{x:3,y:0},col,2.5);
        }
      }else if(id==='K'&&v.beat===3){
        c.rotate(Math.PI);
        for(const side of [-1,1]){
          c.save();
          for(let j=0;j<4;j++){
            c.rotate(side*.22);
            petal(127-j*19,26-j*3,j%2?'#ff6219bd':'#df1518d6');
          }
          c.restore();
        }
      }else if(id==='D'){
        line({x:4,y:0},{x:-10,y:7},ink,2);line({x:4,y:0},{x:-10,y:-7},ink,2);
      }else if(id==='L'){
        c.rotate(Math.PI);petal(41,14,'#85ffd997');
      }else if(id==='G'&&v.echo){
        c.rotate(Math.PI-v.side*.45);petal(67,24,'#ff472cda');
      }else if(id==='F'){
        c.rotate(v.age*6);
        for(let i=0;i<3;i++){
          c.rotate(tau/3);arc(0,0,31,.03,1.68,3,'#9d67ff');petal(39,24,'#7138ffa6');
        }
      }
      c.restore();
    }
    c.restore();
  }
  function paint(c,b,p,project,top=false){
    if(!b.craft||b.laserInstalled)return;
    c.save();c.lineCap='round';
    const line=(a,z,color,w)=>{
      if(!a||!z)return;
      c.beginPath();c.moveTo(a.x,a.y);c.lineTo(z.x,z.y);c.lineWidth=w;c.strokeStyle=color;c.stroke();
    };
    const point=o=>project(o.x,o.y,o.z);
    const tint=specs[b.craft].color;
    if(b.sortie?.move)paintMove(c,p,b.sortie.move,point,line);
    if(b.maxFit)paintSignatures(c,b,p,point,line,top);
    if(b.craft!=='A'&&(b.sortie?.reply||b.returnArc))paintResponse(c,b,p,point,line);
    if(b.maxFit&&b.sortie?.mode==='combat')paintEscort(c,b,p,point,line);
    if(b.systemTime>0)paintSystem(c,b,p,point);
    if(b.craft==='B'&&b.sortie?.mode==='combat')paintSurvey(c,b,p,point,line);
    if(b.sortie?.mode==='combat'&&b.sortie.jets)paintJets(c,b,p,point,line);
    if(b.craft==='C'){
      paintSurge(c,b,p,point,line);
      c.restore();return;
    }
    if(b.craft==='A'){
      paintWings(c,b,p,point,line,top);
      paintCuts(c,b,point,line);
      paintResponse(c,b,p,point,line);
      c.restore();return;
    }
    c.globalCompositeOperation='lighter';
    if(specs[b.craft].cue){paintVolley(c,b,point,line);c.restore();return}
    if(b.craft==='D'&&b.cooldown>specs.D.delay-.22){
      const u=(specs.D.delay-b.cooldown)/.22;
      for(const sign of [-1,1]){
        const nozzle=point(port(p,'D',sign));
        c.globalAlpha=(1-u)**2;
        light(c,nozzle,42*(1-u),tint);
        for(let i=0;i<6;i++){
          const at=d=>point(ShipModules.muzzle(p,null,[44+d,sign*(17+i*d*.116),1]));
          const tip=98*(1-(1-u)**3);
          line(at(tip*.44),at(tip),i%2?tint:'#eefff5',4*(1-u));
        }
      }
      c.globalAlpha=1;
    }
    for(const v of b.pellets){
      if(!v.kind)continue;
      const tail=.033;
      const a=point(v),z=project(v.x-v.vx*tail,v.y-v.vy*tail,v.z-v.vz*tail);
      line(a,z,tint+'55',7);line(a,z,tint,2.6);line(a,z,'#f5fffc',1);
    }
    for(const o of b.locks){
      const a=point(o);if(!a)continue;
      const r=Math.min(70,Math.max(15,(o.r+7)*a.k));
      c.beginPath();c.arc(a.x,a.y,r,-Math.PI/2,Math.PI*(2*b.charge-.5));
      const primary=o===b.locks[0]&&o.drone;
      c.strokeStyle=primary?'#fff7d3':tint;c.lineWidth=primary?4:2.8;c.stroke();
      const radius=r*(1.9-.86*b.charge);
      for(let i=0;i<3;i++){
        const angle=b.elapsed*4+i*Math.PI*2/3;
        c.beginPath();c.arc(a.x,a.y,radius,angle,angle+.92);
        c.strokeStyle='#c280ffb3';c.lineWidth=2;c.stroke();
      }
      for(const sign of [-1,1]){
        const emitter=point(port(p,'B',sign));
        line(emitter,a,'#b881ff51',1.6);
        light(c,emitter,5+21*b.charge,tint);
      }
    }
    for(const o of b.arcs){
      c.globalAlpha=Math.min(1,o.life*8);
      if(o.gravity){
        const a=point(o.from),z=point(o);
        line(a,z,'#53ffc65c',14);line(a,z,'#c1fff0',3);
        if(z){c.beginPath();c.arc(z.x,z.y,180*o.life*(z.k||1),0,Math.PI*2);c.strokeStyle=tint;c.lineWidth=3;c.stroke()}
        continue;
      }
      for(const side of [-1,1]){
        const a=point(port(p,'B',side)),z=point(o);
        if(!a||!z)continue;
        const dx=z.x-a.x,dy=z.y-a.y,length=Math.hypot(dx,dy)||1;
        c.beginPath();c.moveTo(a.x,a.y);
        for(let i=1;i<=40;i++){
          const u=i/40,wave=side*18*Math.sin(u*Math.PI)*Math.cos(6*Math.PI*u-o.life*32);
          c.lineTo(a.x+dx*u-wave*dy/length,a.y+dy*u+wave*dx/length);
        }
        c.strokeStyle=tint+'55';c.lineWidth=12;c.stroke();
        c.strokeStyle=tint;c.lineWidth=3;c.stroke();
        line(a,z,'#fffaff',1.7);
      }
    }
    if(b.pull>0){
      for(const shard of b.fragments){
        const d=HybridFlight.distance(shard,p);
        if(d>320||d<30)continue;
        const a=point(shard),z=project(shard.x-shard.vx*.06,shard.y-shard.vy*.06,shard.z-shard.vz*.06);
        line(a,z,tint+'a8',1.8);
      }
    }
    c.restore();
  }
  function light(c,q,r,color){
    if(!q)return;
    const g=c.createRadialGradient(q.x,q.y,0,q.x,q.y,r);
    g.addColorStop(0,'#fffdf1');g.addColorStop(.19,color);g.addColorStop(1,color+'00');
    c.fillStyle=g;c.fillRect(q.x-r,q.y-r,2*r,2*r);
  }
  function paintMove(c,p,m,point,line){
    if(m.cancelled||m.age>m.duration+.29&&!m.glow)return;
    const q=point(p);if(!q)return;
    const ink=m.side?'#64eaff':'#ffb55e',k=q.k,t=Math.min(1,m.age/m.duration);
    c.save();c.globalCompositeOperation='lighter';
    if(m.side){
      const path=[...m.trail,{...p,at:m.age}];
      for(const side of [-1,1]){
        let last;
        for(const sample of path){
          const node=point({x:sample.x+Math.cos(sample.a)*side*24,y:sample.y+Math.sin(sample.a)*side*24,z:sample.z});
          if(last&&node){
            const w=Math.max(0,1-(m.age-sample.at)/.26);
            c.globalAlpha=w*w;
            line(last,node,ink+'50',14*k*w);line(last,node,ink,4*k*w);line(last,node,'#eeffff',1.4*k*w);
          }
          last=node;
        }
      }
      c.globalAlpha=Math.sin(Math.PI*t);
      light(c,q,75*k,ink);
    }else{
      c.translate(q.x,q.y);c.rotate(p.a);
      c.globalAlpha=Math.max(0,1-t*t);
      const r=k*(55+11*Math.sin(Math.PI*t));
      for(const [radius,width,color] of [[r,15,ink+'35'],[r,3,ink],[r-6,1.7,'#fff7d9']]){
        c.beginPath();c.arc(0,0,radius,-m.front,m.front);c.strokeStyle=color;c.lineWidth=width*k;c.stroke();
      }
      for(let j=-4;j<=4;j++){
        const a=m.front*j/4;
        c.beginPath();c.moveTo(r*Math.cos(a),r*Math.sin(a));c.lineTo((r+6)*Math.cos(a),(r+6)*Math.sin(a));
        c.lineWidth=2;c.strokeStyle=ink;c.stroke();
      }
      c.rotate(-p.a);c.translate(-q.x,-q.y);
    }
    if(m.glow>0){
      c.globalAlpha=m.glow;
      for(let i=0;i<14;i++){
        const dir=i*2.4,r=(48+(1-m.glow)*(i%4*17+48))*k;
        const at=d=>({x:q.x+Math.cos(dir)*d,y:q.y+Math.sin(dir)*d});
        line(at(r),at(r+17*k*m.glow),i%3?ink:'#fff',2*k);
      }
    }
    c.restore();
  }
  function paintResponse(c,b,p,point,line){
    const q=point(p);
    if(!q)return;
    const s=b.sortie,reply=s?.reply,arc=b.returnArc;
    c.save();c.globalCompositeOperation='lighter';
    const ring=(o,r,start,len,col,w)=>{
      c.beginPath();c.arc(o.x,o.y,r,start,start+len);
      c.strokeStyle=col;c.lineWidth=w;c.stroke();
    };
    if(b.wind>.14){
      const charge=b.wind,color=charge===1?'#fff7b5':'#c698ff';
      const r=54*q.k;
      // Draw energy in from the edge before the wave is released.
      for(let i=0;i<18;i++){
        const f=(b.elapsed*1.86+i*.618)%1,a=i*2.4+charge*.43;
        const at=d=>({x:q.x+r*d*Math.cos(a),y:q.y+r*d*Math.sin(a)});
        c.globalAlpha=Math.sin(Math.PI*f)*charge;
        line(at(2.5-1.65*f),at(2.8-1.65*f),i%3?'#d479ff':'#ffe8ff',1.9);
      }
      c.globalAlpha=1;
      for(let j=0;j<3;j++){
        const a=b.elapsed*5+2*Math.PI*j/3;
        ring(q,r,a,charge*1.9,color,2.5);
        light(c,{x:q.x+r*Math.cos(a),y:q.y+r*Math.sin(a)},6+charge*8,'#bf78ff');
      }
      light(c,q,54*q.k*charge,'#853dff');
    }
    if(reply){
      const source=s.enemies.find(e=>e.id===reply.id),to=source&&point(source),at=point(reply);
      const u=reply.left/(reply.duration||.8);
      if(at){
        c.globalAlpha=u*u;
        ring(at,(38+90*(1-u))*at.k,0,Math.PI*2,'#74ffd5',3);
      }
      c.globalAlpha=1;
      ring(q,52*q.k,-Math.PI/2,Math.PI*2*u,'#84ffe0',3);
      if(to){
        c.setLineDash([4,9]);line(q,to,'#66ffdcb3',1.7);c.setLineDash([]);
        for(let i=0;i<4;i++)ring(to,source.r*to.k*1.45,i*Math.PI/2+.25,1.05,'#8bffcd',3);
      }
    }
    if(arc){
      const a=point(arc),z=point(arc.end);
      if(a&&z){
        const f=arc.life/.34,tone=arc.blocked?'#ff955b':'#44ffc0';
        const dx=z.x-a.x,dy=z.y-a.y;
        const power=f**3,k=Math.min(2,a.k);
        // Two short broadside discharges converge at the actual contact point.
        for(const sign of [-1,1]){
          const port=arc.ports?.[sign<0?0:1]??arc.ports?.[0];
          const origin=(port&&point(port))||a;
          const bow=sign*(.11+.45*(1-f));
          c.beginPath();c.moveTo(origin.x,origin.y);
          c.quadraticCurveTo(a.x+dx*.5+dy*bow,a.y+dy*.5-dx*bow,z.x,z.y);
          c.globalAlpha=f*f;c.strokeStyle=tone+'64';c.lineWidth=21*k*f;c.stroke();
          c.strokeStyle=tone;c.lineWidth=5*k*f;c.stroke();
          c.strokeStyle='#ffffe9';c.lineWidth=2*k*f;c.stroke();
          light(c,origin,34*k*power,tone);
        }
        c.globalAlpha=power;
        line(a,z,tone+'48',46*k*f);line(a,z,'#fffdec',11*k*power);
        c.globalAlpha=f;light(c,z,56*k*f,tone);
        ring(z,(28+89*(1-f))*k,0,Math.PI*2,tone,3*power);
      }
    }
    c.restore();
  }
  function paintCuts(c,b,point,line){
    const tagged=(b.sortie?.enemies||[]).filter(e=>e.cut);
    c.globalAlpha=1;
    for(let i=1;i<tagged.length;i++){
      const a=point(tagged[i-1]),z=point(tagged[i]);if(!a||!z)continue;
      const t=(b.elapsed*3)%1;
      line(a,z,'#239cff42',5);line(a,z,'#67eaffac',1);
      light(c,{x:a.x+(z.x-a.x)*t,y:a.y+(z.y-a.y)*t},6,'#53ccff');
    }
    for(const e of tagged){
      const q=point(e);if(!q)continue;
      const h=e.cut,t=h.time/specs.A.window,fire=e.fuse!=null;
      if(e.knock?.age<.21&&!fire)continue;
      const r=Math.max(14,Math.min(68,e.r*q.k*1.38));
      const edge=d=>point({x:e.x+h.dx*d,y:e.y+h.dy*d,z:e.z+h.dz*d});
      const a=edge(-36),z=edge(36);
      c.globalAlpha=1;
      line(a,z,'#0a69ff80',10);line(a,z,h.fast?'#fff3aa':'#73ffff',h.fast?4:2);
      c.beginPath();c.arc(q.x,q.y,r,-Math.PI/2,Math.PI*(2*t-.5));
      c.strokeStyle=fire?'#fffdda':t<.3?'#ff8260':'#74ddff';c.lineWidth=2;c.stroke();
      for(let i=0;i<3;i++){
        const angle=i*Math.PI*2/3+t*3,rad=fire?r*e.fuse*4:r+5;
        c.save();c.translate(q.x,q.y);c.rotate(angle);
        c.beginPath();c.moveTo(rad+7,-4);c.lineTo(rad,0);c.lineTo(rad+7,4);
        c.lineWidth=2;c.stroke();c.restore();
      }
      if(fire)light(c,q,r*(1.1-e.fuse*3),'#38caff');
    }
  }
  function paintJets(c,b,p,point,line){
    const {side,yaw,main}=b.sortie.jets;
    const at=(x,y)=>point(ShipModules.muzzle(p,null,[x,y,2]));
    c.save();c.globalCompositeOperation='lighter';
    function plume(origin,tip,amount){
      if(!origin||!tip||amount<.06)return;
      c.globalAlpha=Math.min(1,amount);
      const g=c.createLinearGradient(origin.x,origin.y,tip.x,tip.y);
      g.addColorStop(0,'#dcffff');g.addColorStop(.42,'#51dfffad');g.addColorStop(1,'#077aff00');
      line(origin,tip,g,5*amount);line(origin,tip,g,1.6);
      light(c,origin,7*amount,'#1bafff');
    }
    // Fore and aft jets oppose each other on turns, and fire together to strafe.
    for(const sign of [-1,1]){
      const cmd=-side-sign*yaw,amount=Math.min(1,Math.abs(cmd)),dir=Math.sign(cmd);
      const x=sign*22,y=dir*(sign>0?14:23);
      plume(at(x,y),at(x-4,y+dir*28*amount),amount);
      if(main<0)plume(at(2,sign*21),at(2-30*main,sign*27),-main);
    }
    c.restore();
  }
  function paintSurge(c,b,p,point,line){
    c.globalCompositeOperation='lighter';
    const muzzle=point(ShipModules.muzzle(p,'popgun'));
    for(const v of b.pellets){
      if(v.kind)continue;
      const q=point(v),tail=t=>point({x:v.x-v.vx*t,y:v.y-v.vy*t,z:v.z-v.vz*t});
      line(q,tail(.064),'#ff5e153a',6);line(q,tail(.039),'#ffb838',2.4);
      line(q,tail(.017),'#fff8cb',1.8);
    }
    if(!b.lance&&b.cooldown>.075&&b.cooldown<=specs.C.delay){
      const f=(b.cooldown-.075)/.07;
      light(c,muzzle,24*f,'#ff8520');
      for(const sign of [-1,1]){
        const end=point(ShipModules.muzzle(p,null,[34+20*f,7+sign*12*f,16.6]));
        line(muzzle,end,'#ff91277a',5*f);line(muzzle,end,'#fff3b9',1.6*f);
      }
    }
    if(b.sortie?.encounter==='live'&&!b.lance){
      const ready=b.cap===specs.C.capacity;
      for(const sign of [-1,1])for(let i=0;i<(b.cap||0);i++){
        const node=x=>point(ShipModules.muzzle(p,null,[x,sign*(27-i*3),10]));
        const a=node(-14+i*16),z=node(-3+i*16);
        line(a,z,'#fb50104d',7);line(a,z,'#ffdf80',2.6);
        if(ready)light(c,z,5+2*Math.sin(b.elapsed*15+i),'#ffbd49');
      }
    }
    const beam=b.lance;
    if(!beam)return;
    for(const ray of beam.trail){
      const a=point(ray.origin),z=point(ray.end);
      if(!a||!z)continue;
      const fade=Math.min(1,beam.life*8);
      if(ray.age>0){
        c.globalAlpha=.15*fade*(1-ray.age/.115);line(a,z,'#ff661d',6);continue;
      }
      const w=fade*(1+.15*Math.sin(beam.life*81));
      if(ray.hit&&b.systemTime>0){
        const angle=Math.atan2(z.y-a.y,z.x-a.x);
        c.save();c.translate(z.x,z.y);c.rotate(angle);
        for(let j=0;j<3;j++){
          const u=(b.elapsed*6+j/3)%1;
          c.globalAlpha=(1-u)*fade;c.strokeStyle='#ffbb53';c.lineWidth=3;
          c.beginPath();c.ellipse(-u*28,0,7+6*u,9+u*42,0,0,Math.PI*2);c.stroke();
        }
        c.restore();
      }
      c.globalAlpha=1;
      for(const [r,tint] of [[37,'#f434101c'],[19,'#ff600f58'],[9,'#ff9326d4'],[4,'#fff7c0']])
        line(a,z,tint,w*r);
      const dx=z.x-a.x,dy=z.y-a.y,len=Math.hypot(dx,dy)||1;
      for(const side of [-1,1]){
        c.beginPath();
        for(let i=0;i<=45;i++){
          const t=i/45,d=side*w*(6+5*Math.sin(t*22+beam.life*38))*Math.sin(t*Math.PI);
          c.lineTo(a.x+t*dx-dy/len*d,a.y+t*dy+dx/len*d);
        }
        c.lineWidth=1.3;c.strokeStyle='#ffdd87';c.stroke();
        const port=point(ShipModules.muzzle(p,null,[4,side*25,11]));
        line(port,a,'#ff6b2a66',8);line(port,a,'#fff8aa',2);
      }
      light(c,a,24*w,'#ff943a');
      if(ray.hit)light(c,z,36*w,'#ff731c');
    }
  }
  // Top-down cutter effects stay in world space. The wake is shared with
  // collision checks, so drawing must never resample it in place.
  function streak(c,x,y,length,width,color){
    c.fillStyle=color;c.beginPath();
    c.moveTo(x,y);c.lineTo(x+length*.68,y-width);
    c.lineTo(x+length,y);c.lineTo(x+length*.73,y+width);c.fill();
  }
  function cutFlash(c,q,heading,t,r,echo){
    const fade=1-t,reach=64+Math.min(132,r||24),tip=reach*(1.35-1.9*fade**6);
    const ink=echo?'#ff942b':'#159fff',edge=echo?'#ffe594':'#9bffff';
    c.save();c.translate(q.x,q.y);c.rotate(heading);c.globalAlpha=fade;
    const start=-reach*(.68+.4*fade);
    for(const [width,col] of [[23,ink+'31'],[10,ink+'89'],[4,edge],[1.8,'#ffffff']])
      streak(c,start,0,tip-start,width*fade,col);
    light(c,{x:tip,y:0},36*fade,ink);
    streak(c,tip-52*fade,0,76*fade,3*fade,'#ffffff');
    for(let i=0;i<15;i++){
      const s=i%2?1:-1,phase=Math.sin(i*89+q.x);
      const x=reach*.45*Math.cos(i*47)+t*reach*.56;
      const y=s*(.8-fade**3*.8)*(.65+phase*.36)*reach;
      c.save();c.translate(x,y);c.rotate(s*(.85+phase*.57));
      streak(c,0,0,(15+14*phase)*fade,1.8*fade,i%3?edge:'#fff4ba');c.restore();
    }
    c.restore();
  }
  function paintFin(c,span,hot,elite){
    // Each layer shares a leading edge and tapers to the same cutting tip.
    c.save();c.translate(-6,22);c.scale(.55+.45*hot,hot*(span-22)/160);
    c.globalAlpha=hot;
    const blade=(depth,base,mid,tip)=>{
      const g=c.createLinearGradient(0,0,0,160);
      g.addColorStop(0,base);g.addColorStop(.48,mid);g.addColorStop(1,tip);
      c.fillStyle=g;c.beginPath();c.moveTo(0,0);
      c.quadraticCurveTo(-7,72,-120,160);
      c.quadraticCurveTo(-7-depth,72,-depth*.64,0);c.fill();
    };
    blade(106,'#104cfe70','#133dff4f','#003aff00');
    blade(52,'#43d6ffad','#0778ff91','#2adfff2e');
    blade(21,'#afffff','#10bfff','#2288ff70');
    blade(5,'#ffffff','#c6ffff','#83ffff');
    light(c,{x:-9,y:10},23,'#229fff');
    for(let i=0;i<4;i++){
      c.save();c.translate(-25-i*16,i*23+8);c.rotate(2.34+i*.11);
      streak(c,0,0,79-i*7,4-i*.8,elite?'#ff992ac7':'#33dfffaa');
      streak(c,0,0,64-i*6,1.5,elite?'#fff0a4':'#cfffff');c.restore();
    }
    c.restore();
  }
  function paintDash(c,b,p,point){
    const ignition=b.dashStart,origin=ignition&&point(ignition);
    if(origin){
      const t=ignition.age/.43,fade=1-t;
      c.save();c.translate(origin.x,origin.y);c.rotate(ignition.a);
      c.globalAlpha=fade**2;
      for(const side of [-1,1]){
        light(c,{x:-32,y:side*13},48*fade,'#178eff');
        for(let i=0;i<10;i++){
          c.save();c.translate(-28,side*14);c.rotate(side*(.13+i*.137));
          const d=64+51*Math.cos(i*72);
          streak(c,-t*d*2,0,-d*fade,3*fade,i%3?'#42caff':'#fffdda');c.restore();
        }
      }
      c.restore();
    }
    const wake=b.wake||[],head=wake.at(-1),q=head&&point(p);
    if(q){
      // After burnout the ship coasts beyond the last cutting sample.
      // Retract the fins at the hull, leaving just the exhaust behind.
      const gap=Math.hypot(p.x-head.x,p.y-head.y);
      const hot=Math.max(0,Math.min(1-gap/104,(head.life-.27)*9));
      const path=wake.map(w=>({q:point(w),w,s:Math.sin(w.a),co:Math.cos(w.a),u:w.life/.42})).filter(v=>v.q);
      if(gap>0)path.push({q,w:head,s:Math.sin(head.a),co:Math.cos(head.a),u:head.life/.42*hot});
      // Two exhaust streams and finer wing contrails. Fade both width
      // and brightness with sample age, independent of the frame rate.
      const ribbon=(x,y,width,color)=>{
        c.fillStyle=color;c.beginPath();
        for(const sign of [-1,1])for(let i=0;i<path.length;i++){
          const {q,w,s,co,u}=path[sign<0?i:path.length-1-i];
          const offset=y(w)+width*sign*u*u;
          c.lineTo(q.x+x*co-offset*s,q.y+x*s+offset*co);
        }
        c.fill();
      };
      c.save();c.globalAlpha=(head.life/.42)**2;
      for(const side of [-1,1]){
        const port=()=>side*12;
        ribbon(-32,port,21,'#0848ff53');
        ribbon(-32,port,9,'#128aff9d');
        ribbon(-32,port,3.3,'#95ffff');
        ribbon(-126,w=>side*w.span,2.5,'#46bfff91');
        ribbon(-87,w=>side*w.span*.54,1.4,b.maxFit?'#ffab4c94':'#71faff66');
        c.save();c.translate(q.x,q.y);c.rotate(head.a);c.scale(1,side);
        if(hot>0)paintFin(c,head.span,hot,b.maxFit);
        const thrust=Math.min(1.35,head.speed/specs.A.fastCut);
        c.globalAlpha=hot;
        streak(c,-31,12,-139*thrust,11,'#087aff9c');
        streak(c,-31,12,-95*thrust,5,'#80ffff');
        streak(c,-31,12,-60*thrust,3,'#ffffff');
        c.restore();
      }
      c.restore();
    }
    for(const hit of b.arcs){
      const at=point(hit);
      if(at)cutFlash(c,at,Math.atan2(hit.dy,hit.dx)+hit.side*.15,1-hit.life/.32,hit.r,false);
    }
  }
  function paintWings(c,b,p,point,line,top){
    c.globalCompositeOperation='lighter';
    const wake=b.wake||[],head=wake.at(-1);
    const path=(pts,width,color)=>{
      c.beginPath();let drawing=false;
      for(const v of pts){
        if(!v){drawing=false;continue}
        if(drawing)c.lineTo(v.x,v.y);else c.moveTo(v.x,v.y);
        drawing=true;
      }
      c.lineWidth=width;c.strokeStyle=color;c.stroke();
    };
    if(top)paintDash(c,b,p,point);
    else for(const side of [-1,1]){
      if(!head)break;
      let last;
      for(const w of wake){
        const at=point(ShipModules.muzzle(w,null,[-42,side*17,1])),u=w.life/.42;
        c.globalAlpha=u*u;
        line(last,at,'#087eff66',14*u);line(last,at,'#64eeff',3*u);
        last=at;
      }
      const shape=(w,t,depth=0)=>point(ShipModules.muzzle(w,null,[-18+90*t-126*t*t-depth*(1-t),side*(27+((w.span||specs.A.span)-27)*t),2]));
      const blade=Array.from({length:17},(_,i)=>shape(head,i/16));
      // Let the engine wake linger, but extinguish the cutting edge on loss of thrust.
      c.globalAlpha=Math.max(0,Math.min(1,(head.life-.27)*9));
      for(const depth of [32,18,8]){
        const edge=blade.concat(blade.map((_,i)=>shape(head,1-i/16,depth)));
        if(!edge.every(Boolean))continue;
        c.beginPath();for(const v of edge)c.lineTo(v.x,v.y);
        c.fillStyle='#1daaff37';c.fill();
      }
      path(blade,15,'#076bfc47');path(blade,6,'#1dcaff99');path(blade,2.2,'#c2ffff');
      if(b.maxFit){
        // The warm trailing blade follows the dash path, then catches the
        // first blade across its tip just before the second cut.
        const echo=wake[Math.max(0,wake.length-7)];
        const second=Array.from({length:20},(_,i)=>{
          const t=i/19;
          return point(ShipModules.muzzle(echo,null,[-45-95*Math.sin(t*2.6)+102*t*t,side*(22+t*(echo.span-22)),3]));
        });
        path(second,23,'#ff592533');path(second,8,'#ff8f13ab');path(second,2.4,'#fff5ac');
        for(const t of [.64,.87,1]){
          path(wake.slice(-14).map(w=>shape(w,t)),t*4,'#ffbc4975');
        }
      }
      for(const f of [.44,.74,1]){
        const trail=wake.map(w=>shape(w,f));
        const a=trail.find(Boolean),z=trail.at(-1);
        if(!a||!z||a===z)continue;
        const gradient=c.createLinearGradient(a.x,a.y,z.x,z.y);
        gradient.addColorStop(0,'#066aff00');gradient.addColorStop(.7,'#069cff80');gradient.addColorStop(1,'#92fdff');
        c.globalAlpha=(head.life/.42)**2*f;
        path(trail,f===1?2.7:1,gradient);
      }
    }
    if(!top)for(const hit of b.arcs){
      const u=hit.life/.32,at=t=>point({x:hit.x+hit.dx*t,y:hit.y+hit.dy*t,z:hit.z+hit.dz*t});
      c.globalAlpha=u;
      const center=point(hit);
      if(center){
        const r=8+34*(1-u);
        const flash=c.createRadialGradient(center.x,center.y,0,center.x,center.y,r);
        flash.addColorStop(0,'#ffffff');flash.addColorStop(.35,'#57e6ffbc');flash.addColorStop(1,'#007fff00');
        c.fillStyle=flash;c.fillRect(center.x-r,center.y-r,2*r,2*r);
      }
      line(point(hit.from),point(hit),'#9ceeff',3*u);
      const sweep=1-u**5;
      const start=at(-68+34*sweep),end=at(20+(hit.drone?144:75)*sweep);
      for(const [w,col] of [[28,'#059fff55'],[9,'#23eaff'],[3,'#ffffff']])
        line(start,end,col,w*u*u);
      if(hit.drone&&center){
        // Branching ribbons shear off on the struck wing's side, along the pass axis.
        for(let j=0;j<9;j++){
          const shard=t=>{
            const f=t*(42+(j*47)%132),r=hit.side*t*(26+(j*29)%114);
            return point({x:hit.x+hit.dx*f-hit.dy*r,y:hit.y+hit.dy*f+hit.dx*r,
              z:hit.z+hit.dz*f+(j%3-1)*t*48});
          };
          const out=1-u**2.4;
          line(shard(out*.64),shard(out),j%3?'#7adeff':'#fff0b6',2.5*u);
        }
        if(end)light(c,end,24*u,'#39cfff');
      }
    }
    if(b.pulse){
      const o=b.pulse,u=o.life/(o.charged?.37:.23),r=(o.radius||specs.A.range)*(1-u**4);
      c.globalAlpha=u;
      const wave=scale=>Array.from({length:73},(_,i)=>point({x:o.x+r*scale*Math.cos(i*Math.PI/36),y:o.y+r*scale*Math.sin(i*Math.PI/36),z:o.z}));
      const edge=wave(1),tint=o.charged?'#b34dff':'#22baff';
      path(edge,32*u,tint+'34');path(edge,14*u,tint+'92');
      path(edge,o.charged?5:3,o.charged?'#ffdeff':'#78eeff');
      path(wave(.93-.42*(1-u)),3*u,tint);
      const polar=(v,a,d)=>point({x:v.x+d*Math.cos(a),y:v.y+d*Math.sin(a),z:v.z});
      for(let i=0;i<(o.charged?44:19);i++){
        const a=i*2.4,span=.07+.24*(.5+.5*Math.sin(i*71));
        const tip=r*(.81+.19*Math.cos(i*53));
        c.globalAlpha=u*u;
        line(polar(o,a,tip*(1-span)),polar(o,a,tip),i%4?tint:'#fff9dc',i%3?2:5);
      }
      if(o.charged){
        for(const shot of o.cleared||[]){
          for(let i=-2;i<=2;i++){
            const a=shot.a+.49*i;
            const d=(86-i*i*11)*(1-u**3);
            c.globalAlpha=u;
            line(polar(shot,a,d),polar(shot,a,d+27*u),'#ffdb8b',4*u);
          }
        }
        c.globalAlpha=u*u;light(c,point(o),100*u,'#c895ff');
      }
    }
  }
  return {ids,specs,lockLimit,frames,frame,assist,laser,intercept,deployment,maneuver,moveJets,drive,damage,rockDamage,approach,slots,fits,activate,systems,recover,equip,port,start,tick,paint,swift,ignite,flyby,marked,trigger,load,answer,steer,foldNet,contact,gravityHit};
})();
