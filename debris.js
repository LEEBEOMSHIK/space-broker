// Rock positions vary within two fixed belts on the approach to the first planet.
const salvageTypes=[
  {name:'금속질 소행성',resource:'철니켈',color:'#ffbd85',sprite:0,mineral:true},
  {name:'결정질 암석',resource:'규산염',color:'#d5b9ff',sprite:8,mineral:true},
  {name:'얼음 천체',resource:'얼음',color:'#92e9ff',sprite:16,mineral:true},
  {name:'폐위성',resource:'회로',color:'#f6d773',sprite:24},
  {name:'외장 패널',resource:'합금',color:'#a6edc6',sprite:25}
];
class DebrisField {
  constructor() {
    this.rocks = [];
    this.fragments = [];
    this.sparks = [];
    this.chunks = [];
    this.cargo = Object.fromEntries(salvageTypes.map(type=>[type.resource,0]));
    this.damageFlash=0;
    this.cooldown = 0;
    this.beam = null;
    this.impact = 0;
    this.pickupTime = 0;
    this.pickupCount = 0;
    // Loose debris around the stranded ship belongs to the same world as the belts.
    for(const [x,y,r,type] of [[290,0,44,0],[-185,-116,30,3],[99,174,27,2],[-356,100,30,1],[411,-188,31,4],[680,72,19,0]]){
      this.addRock(x,y,r,type);
    }
    for (const start of [1380, 4600]) {
      for (let i = 0; i < 8; i++) {
        for (let lane = -1; lane <= 1; lane++) {
          const x = start + i * 145 + Math.random() * 48;
          const y = lane * 120 + (Math.random() - .5) * (i % 2 ? 96 : 24);
          const r = 18 + Math.random() * 19;
          this.addRock(x,y,r,Math.floor(Math.random()*salvageTypes.length));
        }
      }
    }
  }
  addRock(x,y,r,type){
    const angle=Math.random()*Math.PI*2;
    const material=salvageTypes[type],hp=r>=30?3:2;
    const rock={x,y,r,type,hp,maxHp:hp,flash:0,angle,
      spin:(Math.random()>.5?1:-1)*(.1+Math.random()*.28),
      originX:x-32*Math.sin(angle),originY:y-21*Math.cos(angle),orbit:angle,rate:.09+Math.random()*.1,
      vx:0,vy:0,texture:material.sprite+(material.mineral?Math.floor(Math.random()*8):0)};
    this.rocks.push(rock);return rock;
  }
  burst(x,y,count,color){
    for(let i=0;i<count;i++){
      const a=Math.random()*Math.PI*2,s=30+Math.random()*125;
      this.sparks.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.18+Math.random()*.24,color});
    }
  }
  aim(ship){
    const nx=Math.cos(ship.a),ny=Math.sin(ship.a);
    let range=462,target=null;
    for(const rock of this.rocks){
      const dx=rock.x-ship.x,dy=rock.y-ship.y,dz=(rock.z||0)-ship.z;
      const along=(dx*nx+dy*ny)*Math.cos(ship.pitch)+dz*Math.sin(ship.pitch);
      const across=Math.sqrt(Math.max(0,dx*dx+dy*dy+dz*dz-along*along));
      if(across>rock.r+3)continue;
      const half=Math.sqrt((rock.r+3)**2-across**2);
      if(along+half<0)continue;
      const entry=Math.max(0,along-half);
      if(entry<range){range=entry;target=rock}
    }
    return {range,target};
  }
  fire(ship,sound){
    if(this.cooldown>0)return;
    const nx=Math.cos(ship.a),ny=Math.sin(ship.a);
    const {range,target}=this.aim(ship);
    const horizontal=range*Math.cos(ship.pitch);
    const endX=ship.x+nx*horizontal,endY=ship.y+ny*horizontal,endZ=ship.z+Math.sin(ship.pitch)*range;
    this.beam={endX,endY,endZ,life:.17,hit:!!target};this.cooldown=.25;
    sound('pulse');
    if(!target)return;
    target.hp--;target.flash=.22;
    if(target.hp>0){this.burst(endX,endY,8,'#ffe6aa');sound('hit');return}
    this.rocks.splice(this.rocks.indexOf(target),1);
    this.impact=Math.max(this.impact,.19);
    this.burst(target.x,target.y,30,'#ffbf79');sound('break');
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
      this.chunks.push({x:target.x,y:target.y,r:target.r*1.15,start,angle:target.angle,
        texture:target.texture,vx:Math.cos(dir)*80+nx*20,vy:Math.sin(dir)*80+ny*20,
        spin:Math.sin(dir)*2,life:.78});
    }
    for(let i=0;i<3;i++){
      const a=i*Math.PI*2/3+target.angle;
      this.fragments.push({type:target.type,x:target.x+Math.cos(a)*12,y:target.y+Math.sin(a)*12,z:target.z||0,vz:0,vx:Math.cos(a)*29,vy:Math.sin(a)*29});
    }
  }
  update(dt,ship,firing,sound){
    this.cooldown=Math.max(0,this.cooldown-dt);this.impact=Math.max(0,this.impact-dt);
    this.damageFlash=Math.max(0,this.damageFlash-dt);
    this.pickupTime=Math.max(0,this.pickupTime-dt);
    if(this.beam){this.beam.life-=dt;if(this.beam.life<=0)this.beam=null}
    for(const rock of this.rocks){
      const prevX=rock.x,prevY=rock.y;
      rock.angle+=rock.spin*dt;
      if(rock.drifting){rock.x+=rock.vx*dt;rock.y+=rock.vy*dt}
      else{
        rock.orbit+=rock.rate*dt;
        rock.x=rock.originX+32*Math.sin(rock.orbit);
        rock.y=rock.originY+21*Math.cos(rock.orbit);
      }
      rock.vx=dt?(rock.x-prevX)/dt:0;rock.vy=dt?(rock.y-prevY)/dt:0;
      rock.flash=Math.max(0,rock.flash-dt);
      const dx=ship.x-rock.x,dy=ship.y-rock.y,dz=ship.z-(rock.z||0),d=Math.hypot(dx,dy,dz),radius=rock.r+22;
      if(d>=radius)continue;
      const nx=d?dx/d:-Math.cos(ship.a),ny=d?dy/d:-Math.sin(ship.a);
      const nz=d?dz/d:0;
      ship.x=rock.x+nx*(radius+.5);ship.y=rock.y+ny*(radius+.5);ship.z=(rock.z||0)+nz*(radius+.5);
      const inward=(ship.vx-rock.vx)*nx+(ship.vy-rock.vy)*ny+ship.vz*nz;
      if(inward>=0)continue;
      ship.vx=(ship.vx-1.24*inward*nx)*.84;ship.vy=(ship.vy-1.24*inward*ny)*.84;
      ship.vz=(ship.vz-1.24*inward*nz)*.84;
      if(inward< -15&&this.damageFlash===0){
        const damage=Math.max(1,Math.min(60,Math.round((-inward/17)*(rock.r/28))));
        ship.hull=Math.max(0,ship.hull-damage);this.damageFlash=.52;
        this.impact=.24;this.burst(rock.x+nx*rock.r,rock.y+ny*rock.r,14,'#ff9a71');sound('impact');
      }
    }
    if(firing)this.fire(ship,sound);
    for(let i=this.fragments.length-1;i>=0;i--){
      const shard=this.fragments[i],dx=ship.x-shard.x,dy=ship.y-shard.y,dz=ship.z-shard.z,d=Math.hypot(dx,dy,dz);
      if(d<27){
        this.fragments.splice(i,1);const resource=salvageTypes[shard.type].resource;this.cargo[resource]++;
        if(!this.pickupTime||this.pickupResource!==resource){this.pickupCount=0;sound('collect')}
        this.pickupResource=resource;
        this.pickupCount++;this.pickupTime=.8;continue;
      }
      if(d<145){
        const pull=340+2*(145-d);shard.vx=dx/d*pull;shard.vy=dy/d*pull;shard.vz=dz/d*pull;
      }else{const drag=Math.exp(-dt*2);shard.vx*=drag;shard.vy*=drag;shard.vz*=drag}
      shard.x+=shard.vx*dt;shard.y+=shard.vy*dt;shard.z+=shard.vz*dt;
    }
    for(const p of this.sparks){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt}
    this.sparks=this.sparks.filter(p=>p.life>0);
    for(const p of this.chunks){p.x+=p.vx*dt;p.y+=p.vy*dt;p.angle+=p.spin*dt;p.life-=dt}
    this.chunks=this.chunks.filter(p=>p.life>0);
  }
  draw(c,ship,t){
    for(const rock of this.rocks){
      if(Math.abs(rock.x-ship.x)>570||Math.abs(rock.y-ship.y)>370)continue;
      c.save();c.translate(rock.x,rock.y);c.rotate(rock.angle);
      const r=rock.r*1.15;c.drawImage(Art.rockSprites[rock.texture],-r,-r,r*2,r*2);
      if(rock.flash>0){c.globalAlpha=rock.flash*4;c.globalCompositeOperation='lighter';c.drawImage(Art.rockSprites[rock.texture],-r,-r,r*2,r*2)}
      if(rock.hp<rock.maxHp){
        c.globalAlpha=.8;c.strokeStyle=rock.flash>0?'#fff0a9':'#e69d62';c.lineWidth=2;
        c.beginPath();c.moveTo(-r*.8,-r*.2);c.lineTo(-r*.25,0);c.lineTo(-r*.1,-r*.17);c.lineTo(r*.3,r*.2);c.lineTo(r*.65,r*.14);c.stroke();
      }
      c.restore();
    }
    c.save();
    for(const s of this.fragments){
      const color=salvageTypes[s.type].color;
      c.save();c.translate(s.x,s.y);c.rotate(t*1.4);c.shadowColor=color;c.shadowBlur=8;
      Art.poly(c,[[-6,0],[0,-4],[6,-1],[1,5]],color);c.restore();
    }
    c.lineCap='round';
    for(const p of this.chunks){
      c.save();c.translate(p.x,p.y);c.rotate(p.angle);c.globalAlpha=Math.min(1,p.life*3);
      c.beginPath();c.moveTo(0,0);c.arc(0,0,p.r,p.start,p.start+Math.PI*2/3);c.closePath();c.clip();
      c.drawImage(Art.rockSprites[p.texture],-p.r,-p.r,2*p.r,2*p.r);c.restore();
    }
    if(this.beam){
      const b=this.beam,fade=b.life/.17;c.save();c.globalCompositeOperation='lighter';c.globalAlpha=fade;
      const reach=48*Math.cos(ship.pitch),muzzleX=ship.x+Math.cos(ship.a)*reach,muzzleY=ship.y+Math.sin(ship.a)*reach;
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
    for(const p of this.sparks){
      c.globalAlpha=Math.min(1,p.life*5);c.strokeStyle=p.color;c.lineWidth=2;
      c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x-p.vx*.035,p.y-p.vy*.035);c.stroke();
    }
    if(this.pickupTime>0){
      c.globalAlpha=Math.min(1,this.pickupTime*4);c.fillStyle='#a5f3cf';c.font='bold 14px "Malgun Gothic",sans-serif';
      c.textAlign='center';c.fillText(this.pickupResource+' +'+this.pickupCount,ship.x,ship.y-40);
    }
    c.restore();
  }
}
