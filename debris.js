// Rock positions vary within two fixed belts on the approach to the first planet.
const salvageTypes=[
  {name:'금속질 소행성',resource:'철니켈',color:'#ffbd85',sprite:0,mineral:true},
  {name:'결정질 암석',resource:'규산염',color:'#d5b9ff',sprite:8,mineral:true},
  {name:'얼음 천체',resource:'얼음',color:'#92e9ff',sprite:16,mineral:true},
  {name:'폐위성',resource:'회로',color:'#f6d773',sprite:24},
  {name:'외장 패널',resource:'합금',color:'#a6edc6',sprite:25}
];
// Keep the wreck's appearance stable across saves without consuming simulation RNG.
function wreckVariant(rock){
  if(rock.type<3)return 0;
  return Math.abs(Math.round(rock.originX*11+rock.originY*17))%(rock.type===3?4:7);
}
function orientMineral(c,texture){
  if(texture>=24)return;
  if(texture&4)c.scale(-1,1);
  if(texture>=16&&(texture&2))c.scale(1,-1);
}
class DebrisField {
  constructor() {
    this.rocks = [];
    this.fragments = [];
    this.sparks = [];
    this.chunks = [];
    this.cargo = Object.fromEntries(salvageTypes.map(type=>[type.resource,0]));
    this.damageFlash=0;
    this.elapsed=0;
    this.cooldown = 0;
    this.beam = null;
    this.laserInstalled=false;
    this.pellets=[];
    this.missile=null;
    this.missileReload=0;
    this.shock=null;
    this.impact = 0;
    this.pickupTime = 0;
    this.pickupCount = 0;
    // Loose debris around the stranded ship belongs to the same world as the belts.
    for(const [x,y,r,type] of [[290,0,44,0],[-185,-116,30,3],[99,174,27,2],[-356,100,30,1],[411,-188,31,4],[680,72,19,0]]){
      this.addRock(x,y,r,type);
    }
    for (const start of [1380,4600]) this.populateBelt(start);
  }
  populateBelt(start){
    const between=(low,high)=>low+(high-low)*Math.random();
    const uniform=()=>[start+between(0,1110),between(-310,310),between(-150,150)];
    // The route skims the first pocket. Others may sit beside or above one another.
    const centers=[[start+between(55,170),between(-70,95),between(-50,50)]];
    const pockets=Math.floor(between(3,6));
    for(let attempt=0;centers.length<pockets&&attempt<64;attempt++){
      const p=uniform();
      if(centers.every(q=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])>260))centers.push(p);
    }
    const scatter=(count,sample)=>{
      let placed=0;
      for(let attempt=0;placed<count&&attempt<count*24;attempt++){
        const [x,y,z]=sample(),r=between(14,40);
        if(x<start-55||x>start+1180||Math.abs(y)>360||Math.abs(z)>170)continue;
        if(this.rocks.some(o=>Math.hypot(o.x-x,o.y-y,o.z-z)<o.r+r+15))continue;
        this.addRock(x,y,r,Math.floor(Math.random()*salvageTypes.length),z);placed++;
      }
    };
    for(const [cx,cy,cz] of centers){
      const angle=between(0,Math.PI*2),ca=Math.cos(angle),sa=Math.sin(angle);
      const long=between(95,175),short=between(60,105),height=between(45,100);
      scatter(Math.floor(between(4,8)),()=>{
        const a=between(0,Math.PI*2),u=between(-1,1),rad=Math.cbrt(Math.random());
        const span=rad*Math.sqrt(1-u*u),dx=long*span*Math.cos(a),dy=short*span*Math.sin(a);
        return [cx+dx*ca-dy*sa,cy+dx*sa+dy*ca,cz+height*rad*u];
      });
    }
    scatter(Math.floor(between(5,10)),uniform);
  }
  addRock(x,y,r,type,z=0){
    const angle=Math.random()*Math.PI*2;
    const material=salvageTypes[type],hp=r<12?1:r>=30?3:2;
    const rock={x,y,z,r,type,hp,maxHp:hp,flash:0,angle,
      spin:(Math.random()>.5?1:-1)*(.1+Math.random()*.28),
      originX:x-32*Math.sin(angle),originY:y-21*Math.cos(angle),orbit:angle,rate:.09+Math.random()*.1,
      vx:0,vy:0,texture:material.sprite+(material.mineral?Math.floor(Math.random()*8):0)};
    this.rocks.push(rock);return rock;
  }
  burst(x,y,count,color,z=0){
    for(let i=0;i<count;i++){
      const a=Math.random()*Math.PI*2,s=30+Math.random()*125;
      this.sparks.push({x,y,z,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.18+Math.random()*.24,color});
    }
  }
  aim(ship){
    const special=this.craft&&this.craft!=='C'&&!this.laserInstalled;
    const origin=special?FlightCraft.port(ship,this.craft,this.craft==='H'?1:0):ShipModules.muzzle(ship,this.laserInstalled?'laser':'popgun');
    const hit=this.trace({...origin,a:ship.a,pitch:ship.pitch},special?FlightCraft.specs[this.craft].range:this.sortie?650:this.laserInstalled?416:250);
    const horizontal=hit.range*Math.cos(ship.pitch);
    return {...hit,origin,endX:origin.x+Math.cos(ship.a)*horizontal,endY:origin.y+Math.sin(ship.a)*horizontal,endZ:origin.z+Math.sin(ship.pitch)*hit.range};
  }
  trace(ship,reach,ignore){
    const nx=Math.cos(ship.a),ny=Math.sin(ship.a);
    let range=reach,target=null;
    for(const rock of this.sortie?this.rocks.concat(this.sortie.enemies):this.rocks){
      if(rock===ignore)continue;
      const flat=this.sortie?.overhead&&!rock.drone;
      const dx=rock.x-ship.x,dy=rock.y-ship.y,dz=flat?0:(rock.z||0)-ship.z;
      const along=flat?dx*nx+dy*ny:(dx*nx+dy*ny)*Math.cos(ship.pitch)+dz*Math.sin(ship.pitch);
      const across=Math.sqrt(Math.max(0,dx*dx+dy*dy+dz*dz-along*along));
      if(across>rock.r+3)continue;
      const half=Math.sqrt((rock.r+3)**2-across**2);
      if(along+half<0)continue;
      const entry=Math.max(0,along-half);
      if(entry<range){range=entry;target=rock}
    }
    return {range,target};
  }
  fire(ship,sound,pressed=true,buffer=true){
    // A fresh press near impact can precede the parry. Held and automatic
    // fire never arm it. A miss falls back to the original press once.
    const move=this.sortie?.move;
    if(pressed&&buffer&&move&&!move.used&&!move.cancelled&&move.age<move.window&&
       !this.sortie.reply&&!this.laserInstalled){
      move.buffer=.12;
      return;
    }
    if(pressed&&this.craft&&!this.laserInstalled&&this.sortie?.mode==='combat'&&
       (this.craft==='A'||this.sortie.reply?.manual)&&FlightCraft.answer(this,ship,sound))return;
    if(pressed&&this.craft==='A'&&!this.laserInstalled&&this.sortie?.mode==='combat'){
      if(!FlightCraft.marked(this).length&&!this.cooldown){this.winding=true;this.wind=0}
    }
    if(pressed&&this.craft&&FlightCraft.trigger(this,sound))return;
    if(this.cooldown>0)return;
    if(this.craft&&this.craft!=='C'&&!this.laserInstalled)return FlightCraft.start(this,ship,sound);
    const nx=Math.cos(ship.a),ny=Math.sin(ship.a);
    if(!this.laserInstalled){
      const cp=Math.cos(ship.pitch),sp=Math.sin(ship.pitch);
      const rapid=this.craft==='C'&&this.sortie?.mode==='combat';
      const speed=rapid?860:620;
      const vx=(ship.vx||0)+speed*nx*cp,vy=(ship.vy||0)+speed*ny*cp,vz=(ship.vz||0)+speed*sp;
      this.pellets.push({...ShipModules.muzzle(ship,'popgun'),
        vx,vy,vz,a:Math.atan2(vy,vx),pitch:Math.atan2(vz,Math.hypot(vx,vy)),life:(this.sortie?650:250)/speed,craft:this.craft});
      this.cooldown=rapid&&this.systemTime>0?.115:this.sortie?.145:.38;sound(rapid?'discharge':'pop',{voice:'slug',arm:this.craft});return;
    }
    const {endX,endY,endZ,target}=this.aim(ship);
    this.beam={endX,endY,endZ,life:.17,hit:!!target};this.cooldown=.25;
    sound('pulse');
    if(!target)return;
    this.damageRock(target,2,nx,ny,sound,{x:endX,y:endY,z:endZ});
  }
  advancePellets(dt,sound){
    // The prism shortens the interval without counting its own tracers.
    if(this.echoRound){
      const extra=[];
      for(const s of this.pellets){
        if(s.relayCounted||s.net)continue;
        s.relayCounted=true;
        this.relayShots=((this.relayShots||0)+1)%(this.echoPeriod||4);
        if(this.relayShots)continue;
        for(const angle of [-.11,.11]){
          const a=s.a+angle,speed=Math.hypot(s.vx,s.vy);
          extra.push({x:s.x,y:s.y,z:s.z,vx:speed*Math.cos(a),vy:speed*Math.sin(a),vz:s.vz,
            a,pitch:s.pitch,life:Math.min(.65,s.life),craft:this.craft,relayCounted:true,echoTracer:true});
        }
      }
      if(extra.length){this.pellets.push(...extra);sound('discharge',{voice:'slug',arm:this.craft})}
    }
    for(const shot of this.pellets){
      if(shot.power)FlightCraft.steer(this,shot,dt);
      else if(shot.net)FlightCraft.foldNet(shot,dt);
      const step=Math.min(dt,shot.life),speed=Math.hypot(shot.vx,shot.vy,shot.vz);
      const hit=this.trace(shot,step*speed);
      const travel=hit.target?hit.range/speed:step;
      shot.x+=shot.vx*travel;shot.y+=shot.vy*travel;shot.z+=shot.vz*travel;
      shot.life-=step;
      if(hit.target){
        shot.life=0;
        const craft=shot.kind||shot.craft||this.craft;
        if(hit.target.drone&&craft==='C')FlightCraft.load(this,sound);
        if(shot.power)FlightCraft.contact(this,shot,hit.target,sound);
        const force=shot.power?{kind:shot.impactKind||FlightCraft.specs[craft].hit,nz:shot.vz/speed,source:craft}:
          craft==='D'?{kind:'crush',source:craft,nz:shot.vz/speed}:craft==='C'?{kind:'ratchet',source:craft}:null;
        const power=craft==='D'&&shot.bank?FlightCraft.gravityHit(this,shot,hit.target):shot.power||1;
        this.damageRock(hit.target,power,shot.vx/speed,shot.vy/speed,sound,shot,0,force);
      }
    }
    this.pellets=this.pellets.filter(s=>s.life>0);
  }
  damageRock(target,damage,nx,ny,sound,contact=target,wing=0,force=null,arm=null){
    if(target.drone&&this.relay)damage*=1.1;
    if(target.drone&&this.prismPower)damage*=this.prismPower;
    if(target.drone&&this.routePower)damage*=1+this.routePower;
    if(target.drone&&this.stationFit&&this.stationFit.craft===this.craft)damage*=1+this.stationFit.focus/100;
    if(target.role===4)damage=HybridFlight.flagshipDamage(target,damage,force?.markedFactor);
    if(target.drone)globalThis.CombatRate?.hit(this.sortie,target.hp,damage);
    target.hp-=damage;target.flash=.22;
    const signature=wing||arm||(force&&['chime','ratchet','sear','crush'].includes(force.kind));
    if(signature){
      const pan=wing||force?.pan;
      arm=wing?'A':arm||force?.source;
      sound(wing?'shear':force?.kind||'hit',arm?{arm,hit:true,pan}:pan);
    }
    if(target.drone){
      const rupture=HybridFlight.impact(this.sortie,target,damage,nx,ny,contact,wing,force);
      if(target.hp<=0)sound('rupture',rupture);
      else if(!target.cut&&!signature)sound('pierce');
    }
    if(target.hp>0){this.burst(contact.x,contact.y,8,'#ffe6aa',contact.z);if(!signature)sound('hit');return}
    if(target.drone)return HybridFlight.destroy(this,target,sound);
    const index=this.rocks.indexOf(target);
    if(index<0)return;
    this.rocks.splice(index,1);
    if(target.r<12){
      this.burst(target.x,target.y,12,salvageTypes[target.type].color,target.z);
      this.burst(target.x,target.y,5,'#ffe6aa',target.z);
      this.impact=Math.max(this.impact,.10);sound('break');
      this.fragments.push({type:target.type,x:target.x,y:target.y,z:target.z,vx:nx*36,vy:ny*36,vz:0});
      return;
    }
    this.impact=Math.max(this.impact,.19);
    this.burst(target.x,target.y,30,'#ffbf79',target.z);sound('break');
    if(target.r>=30&&salvageTypes[target.type].mineral){
      for(let i=0;i<3;i++){
        const dir=target.angle+i*Math.PI*2/3,dx=Math.cos(dir),dy=Math.sin(dir);
        const child=this.addRock(target.x+dx*target.r*.52,target.y+dy*target.r*.52,target.r*.43,target.type);
        child.vx=target.vx+dx*42;child.vy=target.vy+dy*42;
        child.z=target.z||0;child.drifting=true;child.hp=child.maxHp=1;
      }
      return;
    }
    // Small pieces and scrap crumble into collectible material.
    for(let i=0;i<3;i++){
      const start=i*Math.PI*2/3,dir=target.angle+start+Math.PI/3;
      this.chunks.push({x:target.x,y:target.y,z:target.z,r:target.r*1.15,start,angle:target.angle,
        texture:target.texture,variant:wreckVariant(target),vx:Math.cos(dir)*80+nx*20,vy:Math.sin(dir)*80+ny*20,
        spin:Math.sin(dir)*2,life:.78});
    }
    for(let i=0;i<3;i++){
      const a=i*Math.PI*2/3+target.angle;
      this.fragments.push({type:target.type,x:target.x+Math.cos(a)*12,y:target.y+Math.sin(a)*12,z:target.z||0,vz:0,vx:Math.cos(a)*29,vy:Math.sin(a)*29});
    }
  }
  static blastRadius=90;
  static inBlast(rock,point,overhead=false){
    return Math.hypot(rock.x-point.x,rock.y-point.y,overhead&&!rock.drone?0:rock.z-point.z)<DebrisField.blastRadius+rock.r;
  }
  static canLaunchAt(ship,point){
    if(!point)return false;
    const distance=Math.hypot(point.x-ship.x,point.y-ship.y,point.z-ship.z);
    return distance>=65&&distance<=640;
  }
  launch(ship,point,sound){
    if(this.missileReload>0||!DebrisField.canLaunchAt(ship,point))return false;
    const side=[-Math.sin(ship.a),Math.cos(ship.a)];
    const start={x:ship.x+12*Math.cos(ship.a)+18*side[0],y:ship.y+12*Math.sin(ship.a)+18*side[1],z:ship.z+4};
    const eject={x:start.x+side[0]*24,y:start.y+side[1]*24,z:start.z+5};
    const dx=point.x-eject.x,dy=point.y-eject.y,dz=point.z-eject.z;
    const span=Math.hypot(dx,dy,dz),flat=Math.hypot(dx,dy);
    let nx=flat>1?-dy/flat:side[0],ny=flat>1?dx/flat:side[1];
    if(nx*side[0]+ny*side[1]<0){nx=-nx;ny=-ny}
    const arc=Math.min(145,span*.46);
    // The first handle continues the ejection animation; the second bows
    // the trail away from the chord even for a broadside designation.
    const first={x:eject.x+arc*side[0],y:eject.y+arc*side[1],z:eject.z+arc*5/24};
    const second={x:eject.x+.63*dx+arc*nx,y:eject.y+.63*dy+arc*ny,z:eject.z+.63*dz+arc*.35};
    this.missile={...start,start,eject,first,second,trail:[start],age:0,target:{x:point.x,y:point.y,z:point.z},yaw:ship.a,pitch:ship.pitch,
      duration:.53+span/465};
    this.missileReload=(this.routeSalvo?2:3.5)*(this.rackCycle||1);sound('missile');return true;
  }
  advanceMissile(dt,sound){
    this.missileReload=Math.max(0,this.missileReload-dt);
    if(this.shock){this.shock.age+=dt;if(this.shock.age>=.62)this.shock=null}
    const m=this.missile;if(!m)return;
    m.age+=dt;
    const separating=m.age<.2;
    const t=separating?m.age/.2:Math.min(1,(m.age-.2)/(m.duration-.2));
    const u=t*(.45+.55*t),v=1-u;
    for(const axis of ['x','y','z']){
      m[axis]=separating?m.start[axis]+(m.eject[axis]-m.start[axis])*t:
        v**3*m.eject[axis]+3*v*v*u*m.first[axis]+3*v*u*u*m.second[axis]+u**3*m.target[axis];
    }
    m.trail=m.trail.filter(p=>m.age-(p.age||0)<.38);
    m.trail.push({x:m.x,y:m.y,z:m.z,age:m.age});
    if(separating||t<1)return;
    this.missile=null;
    this.shock={x:m.x,y:m.y,z:m.z,age:0};
    const flat=this.sortie?.overhead;
    const victims=this.rocks.concat(this.sortie?.enemies||[]).filter(r=>DebrisField.inBlast(r,m,flat));
    for(const rock of victims)this.damageRock(rock,Math.hypot(rock.x-m.x,rock.y-m.y,flat&&!rock.drone?0:rock.z-m.z)<=rock.r+20?3:2,Math.cos(m.yaw),Math.sin(m.yaw),()=>{});
    this.burst(m.x,m.y,28,'#c8a5ff',m.z);this.impact=Math.max(this.impact,.32);sound('shock');
  }
  update(dt,ship,firing,sound,previous,boosting=false){
    this.elapsed+=dt;
    const hull=typeof BrokerArt!=='undefined'&&BrokerArt.contact(this,ship);
    this.cooldown=Math.max(0,this.cooldown-dt);this.impact=Math.max(0,this.impact-dt);
    if(this.craft)FlightCraft.systems(this,dt);
    this.fullAlert=Math.max(0,(this.fullAlert||0)-dt);
    this.damageFlash=Math.max(0,this.damageFlash-dt);
    this.pickupTime=Math.max(0,this.pickupTime-dt);
    if(this.beam){this.beam.life-=dt;if(this.beam.life<=0)this.beam=null}
    const flat=this.sortie?.overhead;
    for(let i=0;i<this.rocks.length;i++){
      const rock=this.rocks[i];
      const prevX=rock.x,prevY=rock.y,prevZ=rock.z;
      rock.angle+=rock.spin*dt;
      if(rock.trajectory)Object.assign(rock,rock.trajectory(this.elapsed));
      else if(rock.drifting){rock.x+=rock.vx*dt;rock.y+=rock.vy*dt}
      else{
        rock.orbit+=rock.rate*dt;
        rock.x=rock.originX+32*Math.sin(rock.orbit);
        rock.y=rock.originY+21*Math.cos(rock.orbit);
      }
      rock.vx=dt?(rock.x-prevX)/dt:0;rock.vy=dt?(rock.y-prevY)/dt:0;
      rock.flash=Math.max(0,rock.flash-dt);
      const dx=ship.x-rock.x,dy=ship.y-rock.y,dz=flat?0:ship.z-(rock.z||0),d=Math.hypot(dx,dy,dz),radius=rock.r+22;
      let nx,ny,nz;
      if(hull){
        const start=previous||ship;
        const x=prevX-start.x,y=prevY-start.y,z=flat?0:prevZ-start.z;
        const vx=-dx-x,vy=-dy-y,vz=-dz-z;
        const hit=hull.sweep(x,y,z,vx,vy,vz,1,rock.r);
        if(!hit)continue;
        nx=-hit.nx;ny=-hit.ny;nz=-hit.nz;
        // Cancel only the inward part of the remaining step, preserving a slide.
        const push=.5-hit.gap+Math.max(0,(1-hit.time)*(nx*vx+ny*vy+nz*vz));
        ship.x+=nx*push;ship.y+=ny*push;ship.z+=nz*push;
      }else{
        if(d>=radius)continue;
        nx=d?dx/d:-Math.cos(ship.a);ny=d?dy/d:-Math.sin(ship.a);nz=d?dz/d:0;
        ship.x=rock.x+nx*(radius+.5);ship.y=rock.y+ny*(radius+.5);
        if(!flat)ship.z=(rock.z||0)+nz*(radius+.5);
      }
      const inward=(ship.vx-rock.vx)*nx+(ship.vy-rock.vy)*ny+ship.vz*nz;
      if(inward>=0)continue;
      const speed=Math.hypot(ship.vx,ship.vy,ship.vz);
      // Small fragments shatter on the hull instead of stopping the ship.
      // Only a weapon hit leaves a recoverable sample.
      if(rock.r<12){
        this.rocks.splice(i--,1);
        ship.vx-=.08*inward*nx;ship.vy-=.08*inward*ny;ship.vz-=.08*inward*nz;
        if(inward< -15&&!this.damageFlash){
          const raw=Math.min(4,1+Math.floor(-inward/210));
          ship.hull=Math.max(0,ship.hull-(this.craft?FlightCraft.rockDamage(this,raw,sound,boosting,speed):raw));
          this.damageFlash=.12;
        }
        this.burst(rock.x,rock.y,16,'#ffa865',rock.z);this.impact=Math.max(this.impact,.12);sound('impact');
        continue;
      }
      ship.vx=(ship.vx-1.24*inward*nx)*.84;ship.vy=(ship.vy-1.24*inward*ny)*.84;
      ship.vz=(ship.vz-1.24*inward*nz)*.84;
      if(inward< -15&&this.damageFlash===0){
        const damage=Math.max(1,Math.min(60,Math.round((-inward/17)*(rock.r/28))));
        const loss=this.craft?FlightCraft.rockDamage(this,damage,sound,boosting,speed):damage;
        ship.hull=Math.max(0,ship.hull-loss);this.damageFlash=.52;
        this.impact=.24;this.burst(rock.x+nx*rock.r,rock.y+ny*rock.r,14,'#ff9a71',rock.z+nz*rock.r);sound('impact');
      }
    }
    this.advanceMissile(dt,sound);
    this.advancePellets(dt,sound);
    if(this.craft&&!this.laserInstalled){
      const move=this.sortie?.move;
      if(move?.buffer>0){
        move.buffer-=dt;
        if(this.sortie.reply?.manual||move.age>=move.window||move.buffer<=0||move.cancelled){
          move.buffer=0;
          if(ship.hull)this.fire(ship,sound,true,false);
        }else firing=false;
      }
      const assist=FlightCraft.assist(this,ship,dt,sound,firing);
      FlightCraft.tick(this,ship,firing||assist,dt,sound);
    }
    else if(firing&&(this.laserInstalled||this.sortie||this.craft))this.fire(ship,sound);
    for(let i=this.fragments.length-1;i>=0;i--){
      const shard=this.fragments[i],dx=ship.x-shard.x,dy=ship.y-shard.y,dz=flat?0:ship.z-shard.z,d=Math.hypot(dx,dy,dz);
      const resource=salvageTypes[shard.type].resource;
      const fits=!this.craft||FlightCraft.fits(this,resource);
      if(!fits&&d<60)this.fullAlert=1.5;
      if(d<27&&fits){
        this.fragments.splice(i,1);this.cargo[resource]++;
        if(this.craft)FlightCraft.recover(this,ship,shard.type);
        if(!this.pickupTime||this.pickupResource!==resource){this.pickupCount=0;sound('collect')}
        this.pickupResource=resource;
        this.pickupCount++;this.pickupTime=.8;continue;
      }
      const radius=!fits?0:this.well?485:this.pull>0?320:145;
      if(d<radius){
        const pull=340+2*(radius-d);shard.vx=dx/d*pull;shard.vy=dy/d*pull;shard.vz=dz/d*pull;
      }else{const drag=Math.exp(-dt*2);shard.vx*=drag;shard.vy*=drag;shard.vz*=drag}
      shard.x+=shard.vx*dt;shard.y+=shard.vy*dt;shard.z+=shard.vz*dt;
    }
    for(const p of this.sparks){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt}
    this.sparks=this.sparks.filter(p=>p.life>0);
    for(const p of this.chunks){p.x+=p.vx*dt;p.y+=p.vy*dt;p.angle+=p.spin*dt;p.life-=dt}
    this.chunks=this.chunks.filter(p=>p.life>0);
  }
  drawBeam(c,ship){
    if(!this.beam)return;
    const b=this.beam,fade=b.life/.17;c.save();c.lineCap='round';c.globalCompositeOperation='lighter';c.globalAlpha=fade;
    const {x:muzzleX,y:muzzleY}=ShipModules.muzzle(ship,'laser');
    c.beginPath();c.moveTo(muzzleX,muzzleY);c.lineTo(b.endX,b.endY);
    for(const [width,color] of [[21,'#ff651524'],[10,'#ff872f99'],[4,'#fff6b6']]){
      c.lineWidth=width*(.45+.55*fade);c.strokeStyle=color;c.stroke();
    }
    for(const [x,y,r] of [[muzzleX,muzzleY,13],[b.endX,b.endY,b.hit?32:4]]){
      const glow=c.createRadialGradient(x,y,0,x,y,r);glow.addColorStop(0,'#ffffe9');glow.addColorStop(.22,'#ffd386');glow.addColorStop(1,'#ff722800');
      c.fillStyle=glow;c.fillRect(x-r,y-r,r*2,r*2);
    }
    c.restore();
  }
  drawFlightCues(c,ship,project,overhead,native=false){
    c.save();
    if(!native)for(const shot of this.pellets){
      if(shot.kind)continue;
      const p=project(shot.x,shot.y,shot.z);
      const length=this.sortie?.049:.012;
      const tail=project(shot.x-shot.vx*length,shot.y-shot.vy*length,shot.z-shot.vz*length);
      if(!p||!tail)continue;
      if(shot.echoTracer){
        c.strokeStyle='#27d6f164';c.lineWidth=Math.max(4,8*p.k);
        c.beginPath();c.moveTo(tail.x,tail.y);c.lineTo(p.x,p.y);c.stroke();
      }
      c.strokeStyle=shot.echoTracer?'#bdffff':'#edba7b';c.lineWidth=Math.max(2,3*p.k);c.beginPath();c.moveTo(tail.x,tail.y);c.lineTo(p.x,p.y);c.stroke();
      c.fillStyle='#fff2c9';c.beginPath();c.arc(p.x,p.y,Math.max(1.7,2.4*p.k),0,Math.PI*2);c.fill();
    }
    const threat=SloSurvey.approachingDebris(ship,this.rocks);
    if(threat){
      const r=threat.rock,p=project(r.x,r.y,r.z),v=project(r.x+(r.vx-ship.vx)*.85,r.y+(r.vy-ship.vy)*.85,r.z-ship.vz*.85);
      if(p){
        const radius=Math.max(10,p.k*r.r*1.22);
        c.strokeStyle='#ff9f77';c.lineWidth=2;
        c.beginPath();c.arc(p.x,p.y,radius,-2.8,-.35);c.stroke();
        if(overhead&&v){c.setLineDash([5,5]);c.beginPath();c.moveTo(p.x,p.y);c.lineTo(v.x,v.y);c.stroke();c.setLineDash([])}
        if(!overhead){
          c.fillStyle='#ffbe91';c.font='bold 12px sans-serif';c.textAlign='center';
          c.fillText('접근 '+threat.seconds.toFixed(1)+'초',p.x,p.y-radius-6);
        }
      }
    }
    const mark=this.aimPoint||this.missile?.target;
    if(mark){
      const p=project(mark.x,mark.y,mark.z);
      if(p){
        const valid=DebrisField.canLaunchAt(ship,mark),armed=!!this.aimPoint;
        const r=p.k*DebrisField.blastRadius;
        const color=!armed?'#ffc782':valid?'#b2f6e8':'#ffa4a0';
        let count=0;
        if(armed&&valid)for(const rock of this.rocks){
          if(!DebrisField.inBlast(rock,mark,this.sortie?.overhead))continue;
          count++;
          const q=project(rock.x,rock.y,rock.z);if(!q)continue;
          c.strokeStyle='#adf1e0';c.lineWidth=1.4;
          for(let i=0;i<4;i++){
            c.beginPath();c.arc(q.x,q.y,Math.max(4,q.k*rock.r+3),i*Math.PI/2+.14,i*Math.PI/2+.53);c.stroke();
          }
        }
        c.fillStyle=armed?'#6adac812':'#f0a14e12';c.strokeStyle=color;c.lineWidth=1.6;
        c.beginPath();c.arc(p.x,p.y,r,0,Math.PI*2);c.fill();c.setLineDash([8,5]);c.stroke();c.setLineDash([]);
        c.beginPath();c.moveTo(p.x-8,p.y);c.lineTo(p.x+8,p.y);c.moveTo(p.x,p.y-8);c.lineTo(p.x,p.y+8);c.stroke();
        c.fillStyle=color;c.font='bold 12px sans-serif';c.textAlign='center';
        c.fillText(!armed?'지정 지점':valid?'파쇄 범위 · 파편 '+count+'개':'발사 범위 밖',p.x,p.y-r-6);
      }
    }
    const m=this.missile;
    if(m&&!native){
      let prev=null;
      for(const sample of m.trail){
        const p=project(sample.x,sample.y,sample.z);
        if(p&&prev&&m.age>=.2){
          c.strokeStyle='#ffbb77';c.lineWidth=Math.max(2,3.6*p.k);c.beginPath();c.moveTo(prev.x,prev.y);c.lineTo(p.x,p.y);c.stroke();
        }
        prev=p;
      }
      const last=m.age<.2?{x:m.x-3*Math.cos(m.yaw),y:m.y-3*Math.sin(m.yaw),z:m.z-3*Math.sin(m.pitch)}:m.trail.at(-2);
      const tip=project(m.x,m.y,m.z),back=last&&project(last.x,last.y,last.z);
      if(tip){
        c.save();c.translate(tip.x,tip.y);c.rotate(back?Math.atan2(tip.y-back.y,tip.x-back.x):m.yaw);
        const k=Math.max(.52,Math.min(2,tip.k));c.scale(k,k);
        if(m.age>=.2)Art.poly(c,[[-14,-4],[-30,0],[-14,4]],'#ffc091');
        Art.poly(c,[[-15,-5],[-5,-3],[5,-3],[11,0],[5,3],[-5,3],[-15,5],[-12,0]],'#e4e3ee');
        Art.poly(c,[[-4,-3],[2,-3],[2,3],[-4,3]],'#c9663a');c.restore();
      }
    }
    if(this.shock){
      const b=this.shock,p=project(b.x,b.y,b.z);
      if(p){
        const t=b.age/.62,radius=Math.max(3,p.k*(12+93*Math.sqrt(t)));
        c.globalAlpha=1-t;c.globalCompositeOperation='lighter';
        const glow=c.createRadialGradient(p.x,p.y,0,p.x,p.y,radius);
        glow.addColorStop(0,'#ffe9ffbb');glow.addColorStop(.26,'#d08aff88');glow.addColorStop(1,'#835cff00');
        c.fillStyle=glow;c.fillRect(p.x-radius,p.y-radius,radius*2,radius*2);
        c.strokeStyle='#d7abff';c.lineWidth=1.5+3*(1-t);c.beginPath();c.arc(p.x,p.y,radius,0,Math.PI*2);c.stroke();
      }
    }
    c.restore();
  }
  draw(c,ship,t,camera,frame){
    const scale=c.getTransform().a;
    const cx=camera.x+500,cy=camera.y+300;
    for(const rock of this.rocks){
      if(Math.abs(rock.x-cx)>frame.width/2+rock.r*1.3||Math.abs(rock.y-cy)>frame.height/2+rock.r*1.3)continue;
      c.save();c.translate(rock.x,rock.y);c.rotate(rock.angle);
      orientMineral(c,rock.texture);
      c.globalAlpha=this.sortie?.overhead?1:Math.max(.46,1-Math.max(0,Math.abs(rock.z-ship.z)-rock.r)/235);
      const r=rock.r*1.15,sprite=Art.debrisSprite(rock.texture,2*r*scale,wreckVariant(rock));
      c.drawImage(sprite,-r,-r,r*2,r*2);
      if(rock.flash>0){c.globalAlpha=rock.flash*4;c.globalCompositeOperation='lighter';c.drawImage(sprite,-r,-r,r*2,r*2)}
      if(rock.hp<rock.maxHp){
        const color=salvageTypes[rock.type].color;
        c.globalAlpha=.9;c.strokeStyle=color+'88';c.lineWidth=3;
        c.beginPath();c.moveTo(-r*.57,-r*.12);c.lineTo(-r*.25,0);c.lineTo(-r*.1,-r*.17);c.lineTo(r*.3,r*.2);c.lineTo(r*.55,r*.14);
        c.moveTo(-r*.1,-r*.17);c.lineTo(-r*.12,-r*.36);c.lineTo(r*.03,-r*.54);c.stroke();
        c.strokeStyle=rock.flash>0?'#fff0a9':color;c.lineWidth=1;c.stroke();
      }
      c.restore();
    }
    c.save();
    for(const s of this.fragments){
      const color=salvageTypes[s.type].color;
      c.save();c.translate(s.x,s.y);c.rotate(t*1.4);
      const glow=c.createRadialGradient(0,0,0,0,0,15);
      glow.addColorStop(0,color);glow.addColorStop(.42,color+'72');glow.addColorStop(1,color+'00');
      c.fillStyle=glow;c.fillRect(-15,-15,30,30);
      c.strokeStyle=color;c.lineWidth=1.5;c.strokeRect(-5,-5,10,10);
      c.fillStyle='#fff';c.fillRect(-2,-2,4,4);c.restore();
    }
    c.lineCap='round';
    for(const p of this.chunks){
      c.save();c.translate(p.x,p.y);c.rotate(p.angle);c.globalAlpha=Math.min(1,p.life*3);
      c.beginPath();c.moveTo(0,0);c.arc(0,0,p.r,p.start,p.start+Math.PI*2/3);c.closePath();c.clip();
      orientMineral(c,p.texture);
      c.drawImage(Art.debrisSprite(p.texture,2*p.r*scale,p.variant),-p.r,-p.r,2*p.r,2*p.r);c.restore();
    }
    for(const p of this.sparks){
      c.globalAlpha=Math.min(1,p.life*5);c.strokeStyle=p.color;c.lineWidth=2;
      c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x-p.vx*.035,p.y-p.vy*.035);c.stroke();
    }
    if(this.pickupTime>0){
      c.globalAlpha=Math.min(1,this.pickupTime*4);c.fillStyle='#a5f3cf';c.font='bold 14px "Malgun Gothic",sans-serif';
      c.textAlign='center';c.fillText(this.pickupResource+' +'+this.pickupCount,ship.x,ship.y-40);
    }
    c.restore();
    this.drawFlightCues(c,ship,(x,y)=>({x,y,k:1}),true);
  }
}
