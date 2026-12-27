// Plain data travels with DebrisField in the voyage checkpoint.
const HybridFlight=(()=>{
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const axes=['x','y','z'];
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-(b.z||0));
  // Continue the first belt beyond the survey. Lay out the obstacles before they enter view.
  function channel(belt,ship){
    const s=belt.sortie;
    if(!s||s.channel||['clear','avoided'].includes(s.encounter))return;
    s.channel=true;
    const anchors=[
      [2580,-115,52,0],[2660,348,36,1],[2750,-310,62,2],[2835,26,49,2],
      [2930,310,56,0],[2945,-146,28,3],[3105,-33,45,1],[3150,240,38,2],
      [3260,83,50,0],[3355,382,65,1],[3470,189,29,3],[3570,-74,47,2],
      [3745,248,63,0],[3870,17,38,1],[4050,185,47,2],[4240,-19,44,0]
    ];
    function place(x,y,z,r,type){
      const a={x,y,z};
      if(ship&&distance(ship,a)<r+180||s.enemies.some(e=>distance(e,a)<e.r+r+50))return;
      if(belt.rocks.some(o=>distance(o,a)<o.r+r+52))return;
      const o=belt.addRock(x,y,r,type,z);
      if(r>=42)o.hp=o.maxHp=7;
    }
    for(const [x,y,r,type] of anchors)place(x,y,Math.random()*34-17,r,type);
    for(let i=0;i<112;i++){
      const x=2510+Math.random()*1860,y=Math.random()*1310-540;
      const rim=y< -190||y>375;
      const z=rim?(Math.random()-.5)*120:(Math.random()<.5?-1:1)*(70+Math.random()*66);
      place(x,y,z,rim?22+Math.random()*36:13+Math.random()*21,Math.floor(Math.random()*5));
    }
    // Loose shards are persistent targets. Lay them out once, in world space,
    // including a few on the outbound leg where the pilot learns to fire.
    for(const [x,y] of [[570,92],[764,47],[883,130],[1060,-85],[1230,270]]){
      place(x,y,0,10,0);
    }
    for(let i=0;i<76;i++){
      const x=1370+i*47+Math.random()*33,y=85+(Math.random()-.5)*930;
      place(x,y,0,7+Math.random()*4.8,i%3);
    }
  }
  function start(){
    return {mode:'route',blend:0,encounter:'pending',enemies:[],bolts:[],kills:0,hit:0};
  }
  function switchMode(s,mode){
    if(s.mode===mode)return;
    if(s.encounter==='live'&&mode!=='combat'){
      s.encounter='avoided';
      for(const e of s.enemies)e.lock=null;
    }
    s.mode=mode;
  }
  // Powered guidance. Apply bounded acceleration to the existing velocity, even on rejoining from behind.
  function guide(p,goal,scan,drive,input,dt){
    const dx=goal.x-p.x,dy=goal.y-p.y,dz=(goal.z||0)-p.z;
    const d=Math.hypot(dx,dy,dz),horizontal=Math.hypot(dx,dy);
    const yaw=horizontal>8?Math.atan2(dy,dx):p.a;
    const pitch=clamp(Math.atan2(dz,Math.max(60,horizontal)),-1.15,1.15);
    const power=input.boost?2.2:1;
    const top=drive.limit*(input.boost?1.55:input.forward>0?1:.78);
    const cap=scan?Math.sqrt(1.55*drive.accel*Math.max(0,d-62)):top;
    const speed=input.forward<0&&!input.boost?0:Math.min(top,cap);
    const side=input.side*drive.limit*.69,lift=input.lift*drive.limit*.64;
    const scale=speed/Math.max(1,d);
    const ax=dx*scale-Math.sin(yaw)*side-p.vx,ay=dy*scale+Math.cos(yaw)*side-p.vy,az=dz*scale+lift-p.vz;
    const f=Math.min(1,dt*power*drive.accel/Math.max(1,Math.hypot(ax,ay,az)));
    p.vx+=ax*f;p.vy+=ay*f;p.vz+=az*f;
    const turn=clamp(angle(yaw-p.a)*4,-2.7,2.7);
    p.a+=turn*dt;p.pitch+=clamp((pitch-p.pitch)*4,-1.3,1.3)*dt;
    p.bank+=(-turn*.12-input.side*.52-p.bank)*(1-Math.exp(-6*dt));
    return {turn,burn:clamp((ax*Math.cos(p.a)+ay*Math.sin(p.a))/45,-1,1)*.8+speed/top*.2};
  }
  // Role determines the behaviour and mesh. The id is unique for the
  // entire encounter (including wrecks, homing shots and counter windows).
  const role=e=>e.role??e.id;
  // Hull-local breakup timing. Delay for the main flash is also the audio cue.
  const failures=[
    {cue:'interceptor',delay:.035,ignite:.085},
    {cue:'salvo',delay:.072,ignite:.125},
    {cue:'field',delay:.13,ignite:.175},
    {cue:'frigate',delay:.15,ignite:.21},
    {cue:'flagship',delay:.22,ignite:.29}
  ];
  const groups=[[0,1,2,0,1,0],[3,1,0,2,0,1],[3,0,1,2,0,2]];
  const fleetSize=groups.reduce((n,g)=>n+g.length,0);
  function reinforce(s,p,rocks,formation){
    const wave=s.wave||0;
    s.wave=wave+1;s.waveAge=0;
    const group=formation||groups[wave];
    for(const [i,type] of group.entries()){
      const cruiser=type===3,r=cruiser?60:26;
      const hp=Math.round((cruiser?(wave===1?34:42):[8,7,8][type])*(s.rules?.hp??1)*(s.rules?.armor??1));
      const base=p.a+[0,-.67,.74][wave]+(i%2?1:-1)*Math.ceil(i/2)*Math.PI/3;
      const e={id:s.spawned++,role:type,drone:true,r,hp,maxHp:hp,flash:0,roll:0,age:0,
        vx:0,vy:0,vz:0,z:p.z+(cruiser?0:(i%3-1)*10),timer:cruiser?1.5:1.2+i*.39,lock:null};
      // Search outwards for an empty approach corridor. Reinforcements enter
      // from beyond the combat ring, never inside a rock or another hull.
      for(let j=0;;j++){
        const angle=base+Math.ceil((j%18)/2)*(j%2?-.12:.12);
        const radius=(wave?552:415)+28*(i%2)+Math.floor(j/18)*90;
        e.x=p.x+radius*Math.cos(angle);e.y=p.y+radius*Math.sin(angle);
        if(!rocks.some(o=>distance(e,o)<r+o.r+36)&&!s.enemies.some(o=>distance(e,o)<r+o.r+80))break;
      }
      e.angle=Math.atan2(p.y-e.y,p.x-e.x);
      s.enemies.push(e);
    }
  }
  function patrol(s,p,rocks,formation,design='B'){
    if(s.encounter!=='inbound'||!formation.length)return;
    Object.assign(s,{mode:'combat',encounter:'live',wave:0,elapsed:0,spawned:0,total:formation.length,kills:0});
    if(formation.length===1&&formation[0]===4){
      s.design=design;s.routeBoss=true;
      flagship(s,p,rocks);
      const boss=s.enemies[0];
      boss.hp=boss.maxHp=Math.round(210*(s.rules?.hp??1)*(s.rules?.armor??1));
      // The observatory already has its own damage budget and final core lock.
      if(design!=='C')boss.plate={capacity:30,last:0};
      return;
    }
    reinforce(s,p,rocks,formation);
  }
  function attack(s,p,rocks){
    if(s.assault){
      s.encounter='live';s.mode='combat';s.total=fleetSize+1;s.elapsed=0;s.spawned=0;
      if(s.duel){s.total=1;s.wave=3;s.waveAge=0;s.arrival=1.1}
      else reinforce(s,p,rocks);
      return;
    }
    s.encounter='live';s.mode='combat';
    for(const [i,[ahead,side,base]] of [[422,0,8],[-172,-351,7],[228,354,8]].entries()){
      const hp=Math.round(base*(s.rules?.hp??1)*(s.rules?.armor??1));
      const e={id:i,drone:true,r:28,hp,maxHp:hp,flash:0,roll:0,z:p.z+[0,-12,12][i],
        vx:0,vy:0,vz:0,age:0,timer:[1.2,1.82,2.44][i],lock:null};
      // Expand the search radius when a blocked approach would send the
      // flanker into the forward half of the formation.
      for(let j=0;;j++){
        const step=j%24,scale=1+Math.floor(j/24)*.23;
        const a=p.a+Math.ceil(step/2)*.14*(step%2?1:-1);
        e.x=p.x+scale*(Math.cos(a)*ahead-Math.sin(a)*side);
        e.y=p.y+scale*(Math.sin(a)*ahead+Math.cos(a)*side);
        const along=(e.x-p.x)*Math.cos(p.a)+(e.y-p.y)*Math.sin(p.a);
        if((i===0&&along<45)||(i===1&&along>-45))continue;
        if(!rocks.some(o=>distance(e,o)<o.r+e.r+25)&&!s.enemies.some(o=>distance(e,o)<160))break;
      }
      e.angle=Math.atan2(p.y-e.y,p.x-e.x);
      s.enemies.push(e);
    }
  }
  function destroy(belt,e,sound){
    const s=belt.sortie;
    s.enemies.splice(s.enemies.indexOf(e),1);s.kills++;
    belt.burst(e.x,e.y,38,'#ff9756',e.z);belt.burst(e.x,e.y,18,'#fff4c8',e.z);
    belt.impact=Math.max(.17,belt.impact);sound('break');
    for(const sign of [-1,1])belt.fragments.push({x:e.x,y:e.y,z:e.z,vx:sign*34,vy:-sign*21,vz:0,type:sign<0?3:4});
    if(s.assault&&s.encounter==='live'&&!s.enemies.length&&s.spawned===fleetSize&&s.total>fleetSize){
      s.arrival=1.7;sound('resonate');
    }
    if(e.role===4){
      s.zones=(s.zones||[]).filter(z=>!z.flagship);
      s.bolts=s.bolts.filter(b=>b.source!==e.id);
      sound('crush');
    }
    // Do not take the controls away from a pilot still threading the belt.
    if(!s.enemies.length&&s.encounter==='live'&&(!s.assault||s.spawned===s.total)){s.encounter='clear';s.after=2;s.mode=s.channel?'free':'route'}
  }
  function impact(s,e,damage,nx,ny,contact,wing=0,force=null){
    const lethal=e.hp<=0,cut=!!e.cut;
    const spot=lethal?e:contact;
    const fx={x:spot.x,y:spot.y,z:spot.z,age:0,lethal,cut,nx,ny,heavy:damage>1,wing,force:force?.kind,source:force?.source,
      vx:wing||force?0:e.vx*.43,vy:wing||force?0:e.vy*.43,vz:wing||force?0:e.vz*.43,seed:3*e.id+e.age*17};
    (s.flashes??=[]).push(fx);
    if(!lethal&&role(e)===4){
      e.roll=clamp(e.roll+(wing||.5)*.058,-.15,.15);
      return;
    }
    if(!lethal&&role(e)===3){
      // The frigate shudders without losing a queued attack to every small hit.
      e.roll=clamp(e.roll+(wing||Math.sign(nx*Math.sin(e.angle)-ny*Math.cos(e.angle)))*.18,-.45,.45);
      e.vx+=nx*28;e.vy+=ny*28;
      return;
    }
    if(!lethal){
      if(force?.kind==='chime'){
        // Resonance briefly binds the drive. Keep any queued warning visible
        // and pause its timer along with the target's motion.
        e.resonance={age:0,heading:e.angle};
        e.dodge=0;e.trail=[];e.rest=Math.max(.42,e.rest||0);
        e.vx*=.12;e.vy*=.12;e.vz*=.12;
        return;
      }
      if(wing){
        // A glancing cut throws the interceptor OUT of the pass. Its previous
        // dodge must not cancel the impulse before the player sees it.
        const across=wing*clamp(870+wing*(nx*e.vy-ny*e.vx)*.18,790,950);
        e.knock={age:0,side:wing,trace:[]};
        e.dodge=0;e.trail=[];e.rest=Math.max(.65,e.rest||0);
        e.stagger=0;e.recover=.36;
        e.vx=nx*156-ny*across;e.vy=ny*156+nx*across;
        e.roll=wing*1.19;
        return;
      }
      const side=Math.sign(Math.sin(e.angle)*nx-Math.cos(e.angle)*ny)||1;
      if(force?.kind==='ratchet'||force?.kind==='sear'){
        // Small, alternating taps leave the pilot free to dodge. Continued
        // beam contact applies forward pressure instead of another stun.
        const beam=force.kind==='sear';
        const sign=beam?side:-(e.tapSide||side);
        if(!beam)e.tapSide=sign;
        e.roll=clamp(e.roll*.46+sign*(beam?.78:.46),-1,1);
        e.angle+=sign*(beam?.115:.074);
        const kick=beam?216:68;
        e.vx+=nx*kick;e.vy+=ny*kick;e.vz+=(force.nz||0)*kick;
        return;
      }
      if(force?.kind==='crush'){
        // Pellets in one fan build a single shove without restarting hit-stop.
        const active=e.knock?.force?.kind==='crush'&&e.knock.age<.15;
        if(active){
          const addition=140/(1+e.knock.extra++*.55);
          e.vx+=nx*addition;e.vy+=ny*addition;e.vz+=(force.nz??0)*addition;
          return;
        }
      }
      if(force&&!(e.recover>0)&&!e.knock){
        // A direct counter punches straight through the previous flight vector.
        // A pressure wave throws the hull radially and retains more of its drift.
        const direct=force.kind==='counter',salvage=force.kind==='crush';
        const speed=direct?810:salvage?485:586;
        const carry=direct?.12:salvage?.21:.32;
        e.knock={age:0,side,trace:[],force,extra:0};
        e.dodge=0;e.trail=[];e.rest=Math.max(.4,e.rest||0);
        e.stagger=0;e.recover=.24;e.roll=side*1.04;
        e.vx=e.vx*carry+nx*speed;e.vy=e.vy*carry+ny*speed;e.vz=e.vz*carry+(force.nz??0)*speed;
        return;
      }
      const kick=damage>1?168:112;
      e.roll=clamp(e.roll*.48+side*(damage>1?1.16:.85),-1.34,1.34);
      e.angle+=side*(damage>1?.29:.16);
      // Let a hit interrupt pursuit, but never chain-stun a dodging interceptor.
      if(!(e.recover>0)){
        e.stagger=damage>1?.083:.05;
        e.recover=.28;
      }
      e.vx=e.vx*.68+nx*kick;e.vy=e.vy*.68+ny*kick;
      return;
    }
    // The enemy is untargetable immediately. Keep a moving visual shell until
    // the flash covers it, then vent hot fragments from inside the blast.
    const hull=role(e),large=hull>=3,profile=failures[hull];
    const axis=Math.hypot(nx,ny)>.001?Math.atan2(ny,nx):e.angle+Math.PI;
    const lateral=(contact.y-e.y)*Math.cos(e.angle)-(contact.x-e.x)*Math.sin(e.angle);
    // A missile or flyby may report a centre hit. Recover the entry side
    // from its travel direction, then use the bank if it was dead ahead.
    const side=Math.sign(lateral)||Math.sign(Math.sin(e.angle-axis))||Math.sign(e.roll)||1;
    Object.assign(fx,{hull,r:e.r,angle:e.angle,roll:e.roll,axis,side,design:e.design,open:e.open,
      frozenPose:hull===4?{age:e.age,cast:e.cast,release:e.release,pulse:e.pulse}:undefined,
      vx:e.vx,vy:e.vy,vz:e.vz,ignite:profile.ignite,duration:hull===4?2.22:large?1.65:.98});
    for(let part=0;part<3;part++){
      const wobble=.32*Math.sin(fx.seed+part*3.7);
      const a=hull===0?axis+(part-1)*.72+wobble:
        hull===2?axis+part*2.094+wobble:e.angle+side*(part-1)*1.65+wobble;
      const speed=(large?252:162)*(1+.26*Math.sin(a*4));
      const lag=Math.max(.05,profile.delay)+part*.012,life=(large?1.16:.79)+.09*part;
      (s.wrecks??=[]).push({id:role(e),part,x:e.x+e.vx*lag,y:e.y+e.vy*lag,z:e.z+e.vz*lag,
        angle:a,roll:e.roll,vx:e.vx+Math.cos(a)*speed,vy:e.vy+Math.sin(a)*speed,
        vz:e.vz+Math.sin(3.4*a)*speed*.45,spin:Math.sin(a*2)*6,lag,life,
        r:e.r*(part===1?.19:.135)});
    }
    return profile.cue;
  }
  function drift(s,dt){
    const move=(o,step=dt)=>{for(const k of axes)o[k]+=o['v'+k]*step};
    if(s.flashes)s.flashes=s.flashes.filter(f=>{
      move(f);f.age+=dt;return f.age<(f.duration||.32);
    });
    if(s.wrecks)s.wrecks=s.wrecks.filter(w=>{
      const step=Math.max(0,dt-(w.lag||0));
      w.lag=Math.max(0,(w.lag||0)-dt);
      move(w,step);w.life-=step;w.angle+=w.spin*step;w.roll+=w.spin*1.5*step;
      return w.life>0;
    });
  }
  function attackPoints(e){
    if(role(e)!==1&&role(e)!==3)return [e.lock];
    // Draw precisely the same fan that will be emitted.
    const dx=e.lock.x-e.x,dy=e.lock.y-e.y;
    const spread=role(e)===3?(e.hp<=e.maxHp/2?[-.48,-.32,-.16,0,.16,.32,.48]:[-.38,-.19,0,.19,.38]):[-.29,0,.29];
    return spread.map(t=>({x:e.lock.x-t*dy,y:e.lock.y+t*dx,z:e.lock.z}));
  }
  function threatened(e,o,r){
    const x=e.x-o.x,y=e.y-o.y,z=e.z-o.z;
    const vx=o.vx-e.vx,vy=o.vy-e.vy,vz=o.vz-e.vz;
    const t=(x*vx+y*vy+z*vz)/(vx*vx+vy*vy+vz*vz||1);
    return t>.08&&t<Math.min(.53,o.life??1)&&Math.hypot(x-vx*t,y-vy*t,z-vz*t)<r;
  }
  function evade(e,p,field,dt){
    e.dodge=Math.max(0,(e.dodge||0)-dt);
    e.rest=Math.max(0,(e.rest||0)-dt);
    if(e.dodge||e.rest||e.age<.3)return;
    // Telegraph with a bank, then commit. No change of direction mid-dodge or during a lock.
    if(e.lock)return;
    const rush=Math.hypot(p.vx,p.vy,p.vz)>330&&threatened(e,p,142);
    const beam=field?.lance?.trail.at(-1);
    const sweep=beam?.hit&&distance(beam.end,e)<=e.r+5;
    if(!rush&&!sweep&&!(e.flash>.14)&&!field?.pellets.some(v=>threatened(e,v,52)))return;
    e.dodge=.5;e.rest=2.7+role(e)*.29;e.flank=-(e.flank|| (role(e)===2?-1:1));
    e.trail=[];
  }
  function steerAround(e,rocks,dt,thrown=false){
    for(const o of rocks){
      const x=e.x-o.x,y=e.y-o.y,z=e.z-o.z,gap=o.r+e.r+5;
      if(Math.abs(x)>gap+100||Math.abs(y)>gap+100)continue;
      const d=Math.hypot(x,y,z)||1;
      if(d>=gap+100)continue;
      const nx=x/d,ny=y/d,nz=z/d,closing=-(nx*e.vx+ny*e.vy+nz*e.vz);
      if(d<gap){
        e.x+=nx*(gap-d);e.y+=ny*(gap-d);e.z+=nz*(gap-d);
        if(closing>0){
          const recoil=closing*(thrown?1.41:1);
          e.vx+=nx*recoil;e.vy+=ny*recoil;e.vz+=nz*recoil;
          if(thrown&&closing>150){
            e.knock.side*=-1;e.flash=.13;
            e.knock.bounce={x:e.x-nx*e.r,y:e.y-ny*e.r,z:e.z-nz*e.r,
              age:e.knock.age,angle:Math.atan2(ny,nx)};
          }
        }
      }else if(!thrown&&closing>0){
        const side=(nx*e.vy-ny*e.vx)>=0?1:-1;
        const f=dt*clamp(1-(d-gap)/100,0,1)*Math.min(1450,closing*11);
        e.vx+=(nx*.6-ny*side)*f;e.vy+=(ny*.6+nx*side)*f;
      }
    }
  }
  function recoil(e,rocks,dt){
    const k=e.knock;
    const prev=k.age;
    k.age+=dt;
    k.trace=k.trace.filter(o=>k.age-o.age<.145);
    if(prev>=.32){
      if(!k.trace.length)delete e.knock;
      return false;
    }
    // Brief contact hold on this target only, then drift, then braking thrust.
    const step=Math.max(0,k.age-Math.max(.045,prev));
    if(!step)return true;
    k.trace.push({x:e.x,y:e.y,z:e.z,a:e.angle,age:prev});
    const brake=clamp((k.age-.16)/.13,0,1);
    const drag=Math.exp(-(2.15+9*brake)*step);
    e.angle+=k.side*step*(9-13*brake);
    e.roll=k.side*1.19*(1-brake);
    for(const axis of axes){
      e[axis]+=e['v'+axis]*step*(1+drag)/2;
      e['v'+axis]*=drag;
    }
    steerAround(e,rocks,step,true);
    return true;
  }
  // Positions are camera offsets relative to the player. During combat the
  // ship crosses the center of the frame, rather than sliding backwards.
  function followCamera(offset,velocity,dt){
    const drag=Math.exp(-6.4*dt);
    return offset*drag-velocity*(1-drag)/6.4;
  }
  function interceptTime(o,v,r,limit){
    const x=o.x-v.x,y=o.y-v.y,z=(o.z||0)-v.z;
    const d=x*x+y*y+z*z-r*r;
    if(d<=0)return 0;
    const a=v.vx*v.vx+v.vy*v.vy+v.vz*v.vz,b=x*v.vx+y*v.vy+z*v.vz;
    if(b<=0||b*b<a*d)return Infinity;
    const t=d/(b+Math.sqrt(b*b-a*d));
    return t<=limit?t:Infinity;
  }
  function cover(rocks,v,limit){
    let t=Infinity,obj=null;
    for(const o of rocks){
      const hit=interceptTime(o,v,o.r+2,limit);
      if(hit<t){t=hit;obj=o}
    }
    return obj&&{x:v.x+t*v.vx,y:v.y+t*v.vy,z:v.z+t*v.vz,t,obj};
  }
  // Work in relative motion. A miss earns a reply only if continuing on the
  // old velocity would actually have hit and the pilot changed it recently.
  function graze(b,p,rel,dt,hull,radius){
    if(b.passed||b.source==null)return false;
    if(b.threat)b.threat.left-=dt;
    const limit=Math.min(.48,b.life);
    if((!b.threat||b.threat.left<=0)&&(hull?hull.trace(rel,limit,radius):interceptTime(p,rel,22,limit))!==Infinity){
      b.threat={left:.56,vx:p.vx,vy:p.vy,vz:p.vz};
    }
    const x=p.x-rel.x,y=p.y-rel.y,z=p.z-rel.z;
    const t=(x*rel.vx+y*rel.vy+z*rel.vz)/(rel.vx**2+rel.vy**2+rel.vz**2||1);
    if(t<0||t>dt||!b.threat||b.threat.left<=0)return false;
    b.passed=true;
    const gap=Math.hypot(x-t*rel.vx,y-t*rel.vy,z-t*rel.vz);
    return (hull||gap>22)&&gap<54&&Math.hypot(p.vx-b.threat.vx,p.vy-b.threat.vy,p.vz-b.threat.vz)>42;
  }
  // The flagship enters on a clear bearing once the escort has broken.
  function flagship(s,p,rocks){
    const r=135;
    let x,y;
    for(let j=0;;j++){
      const a=(j%16)*Math.PI/8+.16,d=505+Math.floor(j/16)*130;
      x=p.x+d*Math.cos(a);y=p.y+d*Math.sin(a);
      if(!rocks.some(o=>distance({x,y,z:p.z},o)<o.r+r+25))break;
    }
    s.enemies.push({id:s.spawned++,role:4,drone:true,x,y,z:p.z,vx:0,vy:0,vz:0,
      angle:Math.atan2(p.y-y,p.x-x),roll:0,age:0,r,flash:0,hp:156,maxHp:156,
      timer:1.3,stage:1,cycle:0,open:0,design:s.design==='B'||s.design==='C'?s.design:'A'});
  }
  // One timing check per manual maneuver. A directional brake must face
  // the source. A side jet can also escape a telegraphed area entirely.
  function tryPilotDefense(s,p,field,e,sound,cleared=false){
    const m=s.move;
    if(!m||m.used||m.cancelled||!e||!s.overhead||m.age>m.window+1e-8)return false;
    if(!m.side&&(cleared||Math.abs(angle(Math.atan2(e.y-p.y,e.x-p.x)-p.a))>m.front))return false;
    m.used=true;m.glow=1;
    if(e.design==='C'&&e.stage===2){
      const last=e.lastDefense;
      // Extrapolate the end of the jet stroke once. A change in thrust
      // during the warning must actually take the ship out of the mark.
      if(last?.side===m.side&&e.age-last.at<=12){
        const tail=m.side?.5+.5*Math.cos(Math.PI*m.age/m.duration):0;
        e.snare={x:p.x+m.dx*tail,y:p.y+m.dy*tail,r:68,left:1.12,time:1.12,side:m.side};
        sound('snap',{voice:'rift',pan:m.side*.65});
      }
      e.lastDefense={side:m.side,at:e.age};
    }
    const duration=field?.craft==='H'?1.25:.85;
    s.reply={id:e.id,left:duration,duration,chainTime:field?.craft==='H'?.42:.26,
      x:p.x,y:p.y,z:p.z,manual:m.side?'slide':'brace'};
    sound(m.side?'evade':'parry');
    return true;
  }
  // Fields and beams resolve after a spatial hit test. Only projectiles
  // can be intercepted in place. No guard or slide can undo a field hit.
  function fieldHit(s,p,field,amount,sound){
    p.hull=Math.max(0,p.hull-(field?.craft?FlightCraft.damage(field,amount):amount));
    s.hit=.45;s.reply=null;delete s.perfect;sound('impact');
  }
  const laneAngle=2*Math.PI/3;
  // A pair of *landed* manual counters exposes the return vector. The
  // observatory stores world coordinates, even as the boss drifts away.
  function readCounter(e,p,sound){
    if(e.design!=='C'||e.stage!==2)return;
    if(e.age-e.lastCounter<=12){
      const a=Math.atan2(p.y-e.y,p.x-e.x);
      // The central track catches a stationary gunner. Two mirror images
      // intersect the usual clockwise and counterclockwise orbital paths.
      const rays=[0,-1.12,1.12].map(turn=>({ux:Math.cos(a+turn),uy:Math.sin(a+turn)}));
      e.echo={x:e.x,y:e.y,rays,length:Math.max(565,distance(e,p)+125),
        r:55,time:1.16,left:1.16};
      sound('tune',{voice:'orbit',rate:1.38});
      delete e.lastCounter;
    }else e.lastCounter=e.age;
  }
  function retaliationStep(e,s,p,field,dt,sound){
    if(!s.overhead||s.encounter!=='live'){
      delete e.snare;delete e.echo;delete e.lastDefense;delete e.lastCounter;
      return;
    }
    for(const name of ['snare','echo']){
      const h=e[name];if(!h)continue;
      if(h.fired){
        h.flash=Math.max(0,h.flash-dt/.26);
        if(!h.flash)delete e[name];
        continue;
      }
      const dx=p.x-h.x,dy=p.y-h.y;
      if(name==='snare')h.inside=Math.hypot(dx,dy)<=h.r;
      else h.inside=h.rays.some(({ux,uy})=>{
        const along=dx*ux+dy*uy;
        return along>=0&&along<=h.length&&Math.abs(dx*uy-dy*ux)<=h.r;
      });
      // Mark a late crossing in world space. Passing well clear of the
      // warning, standing outside it or blocking on contact never counts.
      if(h.left<=.24+1e-8&&h.inside)h.edge={x:p.x,y:p.y};
      h.left=Math.max(0,h.left-dt);
      if(h.left>1e-8)continue;
      h.fired=true;h.flash=1;
      sound(name==='snare'?'crush':'sear',{voice:name==='snare'?'salvo':'dart',rate:.83});
      const near=!h.inside&&h.edge&&s.pilotThrust>0&&!field?.laserInstalled&&field?.craft;
      const prior=p.hull;
      if(h.inside)fieldHit(s,p,field,h.firstHit?16:name==='snare'?34:44,sound);
      const other=name==='snare'?e.echo:e.snare;
      // Resolve overlapping marks as one challenge. The first actual hit
      // softens the second, and a partial escape never earns the bonus.
      if(other&&!other.fired&&other.left<=.30+dt){
        other.firstHit=p.hull<prior;
        other.failed=h.inside;
        if(near)other.escape=h.edge;
      }else if(!h.failed&&!h.inside&&(near||h.escape)){
        s.pendingDodge=near?h.edge:h.escape;
      }
    }
  }
  const shiftStart=.33,shiftNotice=.5,echoAt=2.91,fieldReach=560,safeHalf=.68;
  const shiftWindows=[1.8,1.6,1.5];
  function recoverAllowance(e){
    const recovery=e.stage===1?7:e.misses>=2?2.5:5;
    const elapsed=Math.max(0,e.age-(e.lastHitAge??e.age));
    e.lastHitAge=e.age;
    e.allowance=Math.min(14,(e.allowance??14)+elapsed*recovery);
  }
  // Apply after positional bonuses. All simultaneous hits share the same
  // allowance, regardless of weapon, loadout or number of pellets.
  function flagshipDamage(e,raw,markedFactor=0){
    const damage=raw*Math.max(e.defense?.factor??1,markedFactor);
    // The passage flagship disperses concentrated bursts across its plates.
    // All pellets share one budget. Excess damage still reaches the hull.
    if(e.plate){
      const plate=e.plate;
      const budget=Math.min(30,plate.capacity+Math.max(0,e.age-plate.last)*13);
      const direct=Math.min(budget,damage);
      plate.capacity=budget-direct;
      plate.last=e.age;
      const dealt=direct+(damage-direct)*.08;
      // Reserve the last plate through the opening volley, even if several
      // upgraded weapons hit on the same simulation tick.
      return e.openerFired?dealt:Math.min(dealt,Math.max(0,e.hp-e.maxHp*.06));
    }
    if(e.design!=='C')return damage;
    if(e.coreOpen&&e.fractures&&damage>0){
      const bonus=3*e.fractures;e.fractures=0;
      return damage+bonus;
    }
    // Preserve the last core even across simultaneous hits in one tick.
    const cap=e.coreOpen?damage:Math.min(damage,Math.max(0,e.hp-e.maxHp/12));
    if(e.shieldBroken||cap===0)return cap;
    const deployed=e.stage===2;
    recoverAllowance(e);
    const available=e.allowance;
    e.allowance=Math.max(0,available-damage);
    if(damage<=available)return cap;
    e.absorbedAt=e.age;
    return Math.min(cap,available+(damage-available)*(deployed?.04:.10));
  }
  function previewSanctuary(a,t,yaw,sound){
    if(!a.preview){
      const from=Math.round(angle(yaw-a.heading-a.rotation)/laneAngle);
      const lane=from-a.sign;
      a.preview={lane,gate:(from+(a.sign>0?-1:0)+3)%3,
        bearing:a.heading+a.sign*1.05*shiftStart+lane*laneAngle};
      sound('tune',{voice:'orbit',rate:2.24,pan:-a.sign*.6});
    }
    a.preview.left=Math.max(0,shiftStart-t);
  }
  // The ring locks range once. The split tracks the rotating sector, never
  // the pilot. Both fields use the cast clock so a time stop freezes the cue.
  function pressureStep(e,a,t,len,bearing,s,p,field,sound){
    const start=a.rage?shiftStart:.08;
    if(t>=start&&!a.ring){
      const radius=clamp(len,180,fieldReach-44),half=a.rage?55:46;
      a.ring={inner:radius-half,outer:Math.min(fieldReach,radius+half),
        start,at:start+(a.rage?.98:1.14)};
      sound('ratchet',{voice:'latch',rate:1.14});
    }
    if(a.shift&&t>=1.59&&!a.split){
      // Cut the occupied half. Lock at the cue so a late dodge stays valid.
      const side=angle(bearing-a.shift.bearing);
      // Near the middle, leave the leading edge open to race the sweep.
      const escape=Math.abs(side)<.24?a.sign:-Math.sign(side);
      a.split={start:1.59,at:2.51,escape,lo:escape>0?-safeHalf:-.2,hi:escape>0?.2:safeHalf};
      sound('snap',{voice:'rift',pan:escape*.65});
    }
    for(const threat of [a.ring,a.split]){
      if(!threat)continue;
      const ring=threat===a.ring;
      if(!ring)threat.bearing=a.shift.bearing;
      const offset=ring?0:angle(bearing-threat.bearing);
      threat.inside=ring?len>=threat.inner&&len<=threat.outer:
        len<=fieldReach&&offset>=threat.lo&&offset<=threat.hi;
      threat.left=Math.max(0,threat.at-t);
      threat.flash=clamp(1-(t-threat.at)/.23,0,1);
      if(t<threat.at||threat.fired)continue;
      threat.fired=true;
      sound(ring?'crush':'sear',ring?{voice:'salvo',rate:.75}:{voice:'dart',rate:.72});
      if(threat.inside)fieldHit(s,p,field,ring?(a.rage?16:13):18,sound);
      else if(s.move?.side){
        const m=s.move;
        const prev=ring?distance(e,m):angle(Math.atan2(m.y-e.y,m.x-e.x)-threat.bearing);
        if(ring?prev>=threat.inner&&prev<=threat.outer:
          prev>=threat.lo&&prev<=threat.hi&&distance(e,m)<=fieldReach)tryPilotDefense(s,p,field,e,sound,true);
      }
    }
  }
  function moveSanctuary(e,a,t,yaw,len,s,p,field,sound){
    // Pick the neighbouring sector once. The connecting beam goes dark
    // while the rotating field slows, giving the pilot a clear crossing.
    if(!a.shift){
      const {lane,gate}=a.preview;
      a.shift={lane,gate,pulses:0};
      sound('snap',{voice:'rift',pan:-a.sign*.6});
    }
    const m=a.shift,shiftEnd=shiftStart+a.window;
    m.bearing=a.heading+a.rotation+m.lane*laneAngle;
    m.progress=clamp((t-shiftStart)/(shiftEnd-shiftStart),0,1);
    m.outside=len>fieldReach;
    m.safe=!m.outside&&Math.abs(angle(yaw-m.bearing))<=safeHalf;
    if((!m.pulses&&t>=shiftEnd)||(m.pulses===1&&t>=echoAt)){
      m.pulses++;
      // Grade the crossing once, at closure. The echo uses the same tier
      // but checks the ship's position again, so a late recovery still helps.
      if(m.pulses===1){
        if(!e.shieldBroken)recoverAllowance(e);
        e.misses=m.safe||m.outside?0:Math.min(3,(e.misses||0)+1);
        m.multiplier=Math.max(1,e.misses);
        // Consecutive failures delay the collapse until the next escape.
        // A broken shield never comes back, even if the pilot slips again.
        if(e.shifts>=2&&e.misses<2)e.shieldBroken=true;
      }
      sound('shock');
      if(!m.outside&&!m.safe)fieldHit(s,p,field,18*(m.multiplier||1),sound);
    }
    m.remaining=m.pulses===2?0:(m.pulses?echoAt:shiftEnd)-t;
    m.flash=m.pulses?Math.max(0,1-(t-(m.pulses===2?echoAt:shiftEnd))/.24):0;
  }
  // One firing solution per simulation step, shared by every fitted weapon and the HUD.
  function flagshipDefense(e,p,dt){
    const yaw=Math.atan2(p.y-e.y,p.x-e.x),rage=e.stage===2;
    if(e.design==='A'){
      const arc=rage?1.33:1.05,open=Math.abs(angle(yaw-e.angle))>arc;
      return {arc,open,factor:open?2.15:.32};
    }
    if(e.design==='B'){
      const radius=rage?238:282,open=distance(e,p)<radius;
      return {radius,open,factor:open?1.75:.36};
    }
    const a=e.cast,active=a?.pattern==='gravity';
    if(a?.collapse)return {center:a.collapse.bearing,charge:0,open:false,factor:.75};
    if(e.coreOpen&&!a)return {center:0,charge:1,open:true,factor:2.15};
    // The three gaps are 120 degrees apart. Charging takes continuous flight
    // in a single gap. Crossing a beam or leaving its reach loses the lock.
    const center=active?a.heading+a.rotation:0;
    const width=a?.rage?.45:.54;
    const m=a?.shift;
    const gap=m?Math.abs(angle(yaw-m.bearing)):Math.abs(angle(3*(yaw-center)))/3;
    const inside=active&&gap<width&&distance(e,p)<fieldReach;
    const prior=m&&!e.defense?.shifted?0:e.defense?.charge||0;
    const charge=inside?Math.min(1,prior+dt/.46):0;
    const open=charge===1;
    return {center,width,charge,open,shifted:!!m,factor:open?2.15:active?.36:.75};
  }
  // Each aperture locks to the pilot's bearing once, before the warning.
  // The next inversion waits for the previous flash to dissipate.
  const collapseBeats=[
    // Keep even the inner pocket clear of the extended vanes plus a full
    // refit hull. Allow additional travel time for the longer arcs.
    {time:2.24,turn:1.18,half:.47,inner:356,outer:490,power:42},
    {time:2.12,turn:-1.32,half:.42,inner:270,outer:355,power:54},
    {time:2.17,turn:1.55,half:.38,inner:377,outer:510,power:70}
  ];
  function collapseStep(e,a,yaw,len,dt,s,p,field,sound){
    let f=a.collapse;
    if(!f||f.fired&&f.flash<=0){
      const index=f?f.index+1:0;
      if(index===collapseBeats.length)return true;
      const beat=collapseBeats[index];
      // The last aperture opens against the incoming orbit. Its position
      // is fixed when shown, including when the pilot immediately reverses.
      const drift=(p.vy-e.vy)*Math.cos(yaw)-(p.vx-e.vx)*Math.sin(yaw);
      const turn=index===2&&Math.abs(drift)>45?-Math.sign(drift)*beat.turn:a.sign*beat.turn;
      f=a.collapse={...beat,index,bearing:yaw+turn,left:beat.time};
      sound('tune',{voice:'orbit',rate:2.24/beat.time,pan:Math.sign(turn)*.6});
    }
    a.rotation=a.sign*a.age*(1.4+.35*f.index);
    if(f.fired){
      f.flash=Math.max(0,f.flash-dt/.21);
      return false;
    }
    // A reversing tide fights the return to the inner ring, then pulls
    // inward on the last crossing. The aperture itself never drifts.
    if(f.index&&len>1&&len<fieldReach){
      const tide=(f.index===1?-112:164)*Math.sin(Math.PI*f.left/f.time);
      p.vx-=Math.cos(yaw)*tide*dt;
      p.vy-=Math.sin(yaw)*tide*dt;
    }
    f.left=Math.max(0,f.left-dt);
    f.safe=len>=f.inner&&len<=f.outer&&Math.abs(angle(yaw-f.bearing))<=f.half;
    if(f.left>1e-8)return false;
    f.left=0;f.fired=true;f.flash=1;
    e.pulse={at:e.age,side:a.sign,pattern:a.pattern,heading:f.bearing};
    sound('shock',{rate:1-.1*f.index});
    if(!f.safe)fieldHit(s,p,field,f.power,sound);
    else if(s.move?.side){
      const m=s.move,d=distance(e,m),offset=angle(Math.atan2(m.y-e.y,m.x-e.x)-f.bearing);
      if(d<f.inner||d>f.outer||Math.abs(offset)>f.half)tryPilotDefense(s,p,field,e,sound,true);
    }
    return false;
  }
  // Counterfields lock to the chart at the warning, even if the flagship moves.
  // Point-blank ships must cross a boundary too. A dodge does not cancel a field.
  function inCounter(a,p){
    const dx=p.x-a.x,dy=p.y-a.y,r=Math.hypot(dx,dy);
    if(r<a.inner||r>a.outer)return false;
    if(a.kind!=='pincer'||r<1)return true;
    const off=Math.abs(angle(Math.atan2(dy,dx)-a.heading));
    return off<=a.half||(a.rage&&Math.PI-off<=a.half);
  }
  function counterStep(e,s,p,field,dt,sound){
    if(!s.overhead||!e.defense){delete e.counter;e.exposure=0;return}
    if(field?.craft==='B'&&field.systemTime>0)return;
    const flank=e.design==='A',rage=e.stage===2;
    const tell=s.rules?.tell??1;
    const warn=(kind,origin,seconds,inner,outer,power)=>{
      const duration=Math.max(1,seconds*tell);
      e.counter={kind,x:origin.x,y:origin.y,inner,outer,power,rage,duration,left:duration};
      sound('primed');
    };
    const a=e.counter;
    if(a){
      a.left-=dt;
      if(!a.fired&&a.left<=0){
        a.fired=true;sound('shock');
        if(inCounter(a,p))fieldHit(s,p,field,Math.round(a.power*(s.rules?.damage??1)),sound);
      }
      if(a.left<-.24){
        // The second pulse leaves the core clear. Go back in or keep retreating.
        if(a.kind==='purge'&&a.rage)warn('rim',a,1.32,186,460,21);
        else {delete e.counter;e.counterWait=flank?2.65:4.1}
      }
      return;
    }
    e.counterWait=Math.max(0,(e.counterWait||0)-dt);
    const range=distance(e,p);
    const exposed=flank?range<145||e.defense.open&&range<495:e.defense.open;
    e.exposure=exposed?(e.exposure||0)+dt:Math.max(0,(e.exposure||0)-dt*1.6);
    if(e.counterWait||e.exposure<(flank?.28:1.05))return;
    e.exposure=0;
    if(flank){
      warn('pincer',e,1.2,0,492,rage?33:28);
      // Lead a circling ship once. Reversing the orbit after the tell beats the prediction.
      const lead=e.counter.duration*.82;
      e.counter.heading=Math.atan2(p.y-e.y+p.vy*lead,p.x-e.x+p.vx*lead);
      e.counter.half=rage?.94:1.17;
    }else warn('purge',e,1.64,0,e.defense.radius+24,rage?30:25);
  }
  // Predict a curved orbit instead of extrapolating a straight tangent.
  function leadPoint(e,p,time){
    const x=p.x-e.x,y=p.y-e.y,d=Math.max(1,Math.hypot(x,y));
    const vx=p.vx-e.vx,vy=p.vy-e.vy;
    const turn=clamp((x*vy-y*vx)/(d*d),-2.6,2.6)*time;
    const scale=clamp(1+(x*vx+y*vy)*time/(d*d),.62,1.4);
    return {x:e.x+e.vx*time+(x*Math.cos(turn)-y*Math.sin(turn))*scale,
      y:e.y+e.vy*time+(y*Math.cos(turn)+x*Math.sin(turn))*scale};
  }
  function mount(e,side){
    const span=e.r*(.36+.14*e.open)*side;
    return {x:e.x-Math.sin(e.angle)*span,y:e.y+Math.cos(e.angle)*span};
  }
  function batteryStep(e,s,p,a,t,dt,sound){
    const left=a.step*a.interval-t,side=a.sign*(a.step%2?-1:1);
    const gun=mount(e,side),speed=570;
    if(!a.lock){
      let flight=Math.hypot(p.x-gun.x,p.y-gun.y)/speed,point;
      for(let i=0;i<3;i++){
        point=leadPoint(e,p,Math.max(0,left)+flight);
        flight=Math.hypot(point.x-gun.x,point.y-gun.y)/speed;
      }
      const aim=Math.atan2(point.y-gun.y,point.x-gun.x);
      const turret=e.turrets[side];
      turret.angle+=clamp(angle(aim-turret.angle),-dt*16,dt*16);
      if(left<=.52)a.lock=true;
    }
    const bearing=e.turrets[side].angle;
    a.salvo=[];
    if(!a.lock)return;
    for(let i=a.rage?-2:-1;i<=(a.rage?2:1);i++){
      const yaw=bearing+i*.115;
      a.salvo.push({x:gun.x+e.r*.23*Math.cos(bearing),y:gun.y+e.r*.23*Math.sin(bearing),
        z:e.z,vx:speed*Math.cos(yaw),vy:speed*Math.sin(yaw),vz:0});
    }
    if(left>0)return;
    for(const v of a.salvo)s.bolts.push({...v,source:e.id,life:1.65,heavy:true,battery:true,volley:e.age});
    e.pulse={at:e.age,side,pattern:'barrage',heading:bearing,battery:true};
    if(a.rage)e.openerFired=true;
    sound('crush',{voice:'salvo',pan:-side*.78});
    a.salvo=null;a.lock=null;
    return ++a.step>=(a.rage?4:3);
  }
  function flagshipStep(e,s,p,field,rocks,dt,sound,hull){
    const vx=e.vx,vy=e.vy,heading=e.angle;
    const away=s.encounter!=='live',dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;
    const yaw=Math.atan2(dy,dx);
    if(away){e.cast=null;e.release=null;e.pulse=null}
    if(e.release&&e.age-e.release.at>.52)e.release=null;
    if(e.pulse&&e.age-e.pulse.at>.35)e.pulse=null;
    const fort=e.design==='B',anchor=e.design==='C';
    const drive=away?-310:fort?(e.cast?0:clamp((d-395)*.85,-72,125)):
      anchor?clamp((d-318)*.5,-35,72):clamp((d-308)*1.55,-147,198);
    const cross=away||fort||anchor?0:46*Math.cos(e.age*.59);
    const follow=1-Math.exp(-dt*3);
    e.vx+=((dx*drive-dy*cross)/d-e.vx)*follow;
    e.vy+=((dy*drive+dx*cross)/d-e.vy)*follow;
    e.vz+=(clamp((p.z-e.z)*1.9,-140,140)-e.vz)*follow;
    const battery=fort&&s.overhead;
    if(battery)e.turrets??={1:{angle:e.angle},'-1':{angle:e.angle}};
    const target=battery?(e.cast?.lock?e.angle:yaw):
      e.cast?.heading??(e.design==='A'&&e.release?e.release.facing:yaw);
    e.angle+=clamp(angle(target-e.angle)*3,-1.7,1.7)*dt;
    const elapsed=Math.max(dt,.001),mix=1-Math.exp(-7*dt);
    const accel=((e.vx-vx)*Math.cos(e.angle)+(e.vy-vy)*Math.sin(e.angle))/elapsed;
    const output=clamp(.28+Math.max(0,drive)*.003+accel*.0011,.12,1);
    e.thrust=(e.thrust??.65)+(output-(e.thrust??.65))*mix;
    e.trim=(e.trim||0)+(clamp((e.angle-heading)*.65/elapsed,-1,1)-(e.trim||0))*mix;
    e.roll*=Math.exp(-4*dt);
    for(const k of axes)e[k]+=e['v'+k]*dt;
    if(away)return;
    steerAround(e,rocks,dt);
    if(field?.craft==='B'&&field.systemTime>0)return;
    if(e.stage===1&&e.hp<=e.maxHp/2){
      e.stage=2;e.timer=Math.min(.55,e.timer);sound('primed');
      if(!anchor)e.openerPending=true;
    }
    const rage=e.stage===2;
    const deployed=(e.deployment??=0);
    e.deployment=Math.min(1,deployed+(rage?dt/(e.design==='B'?1.38:1.08):0));
    const tOpen=e.deployment;
    e.open=tOpen*tOpen*(3-2*tOpen);
    e.timer-=dt;
    // Finish an announced crossing (including its echo) before replacing
    // the field. The final core cannot override the two-crossing shield.
    if(anchor&&!e.coreOpen&&e.hp<=e.maxHp/4&&!e.critical){
      e.critical=true;sound('primed');
    }
    if(e.critical&&e.shieldBroken&&!e.cast&&d<620){
      e.cast={pattern:'gravity',heading:yaw,sign:-(e.polarity||1),rage:true,
        age:0,warn:.6,step:0,final:true};
      e.cycle++;sound('surge');
    }
    // Respect an existing warning, then give the deployed banks priority.
    // Their independent traverse also covers a ship circling behind us.
    const opening=e.openerPending;
    if(!e.cast&&(opening||e.timer<=0&&d<620&&
        (anchor||battery||Math.abs(angle(yaw-e.angle))<.45))){
      const series=fort?['barrage','strike']:anchor?['gravity']:['sweep','wings'];
      if(opening){e.cycle=fort?0:1;e.openerPending=false}
      const pattern=series[e.cycle++%series.length];
      const lead=anchor?0:fort?.68:.25;
      // The observatory alternates gravity direction only after deployment.
      const sign=anchor?(rage?(e.polarity=-(e.polarity||1)):1):
        (Math.floor((e.cycle-1)/2)%2?-1:1)*(e.cycle%2?1:-1);
      e.cast={pattern,age:0,heading:Math.atan2(dy+p.vy*lead,dx+p.vx*lead),
        slope:(p.z+p.vz*lead-e.z)/Math.max(155,d),sign,
        warn:rage?.81:1.12,step:0,rage};
      if(pattern==='barrage'&&battery){
        Object.assign(e.cast,{battery:true,interval:rage?.76:.88,warn:rage?.95:1.12});
      }else if(pattern==='wings'&&opening){
        const lead=leadPoint(e,p,1.06);
        Object.assign(e.cast,{cross:true,heading:Math.atan2(lead.y-e.y,lead.x-e.x),warn:.98});
      }
      const voice=pattern==='gravity'?'orbit':pattern==='barrage'?'latch':
        pattern==='sweep'?'windup':e.design==='B'?'latch':e.design==='C'?'orbit':'windup';
      sound(pattern==='gravity'?'resonate':pattern==='barrage'?'ratchet':'tune',
        {voice,rate:1.12/(pattern==='strike'?Math.max(.55,e.cast.warn-.62):e.cast.warn)});
    }
    const a=e.cast;if(!a)return;
    a.age+=dt;
    const t=a.age-a.warn;
    if(a.final){
      if(!collapseStep(e,a,Math.atan2(p.y-e.y,p.x-e.x),distance(e,p),dt,s,p,field,sound))return;
      e.critical=false;e.coreOpen=true;sound('primed');
    }else if(a.pattern==='gravity'){
      // Three moving spokes with wide safe gaps. Pull is acceleration, never
      // a teleport. Both the preview and collision use the same clipped rays.
      const life=a.rage?3.45:2.15;
      if(a.rage&&a.window==null){
        const round=e.shifts||0;
        a.window=shiftWindows[Math.min(round,shiftWindows.length-1)];e.shifts=round+1;
      }
      const crossing=a.rage?clamp(t-shiftStart,0,a.window):0;
      a.rotation=a.sign*(a.rage?1.05*Math.max(0,t)-.49*crossing:.79*Math.max(0,t));
      const phase=a.heading+Math.PI/3+a.rotation;
      a.rays=[];
      const len=Math.max(1,distance(e,p));
      const bearing=Math.atan2(p.y-e.y,p.x-e.x);
      if(a.rage&&t>=shiftStart-shiftNotice){
        previewSanctuary(a,t,bearing,sound);
        if(t>=shiftStart)moveSanctuary(e,a,t,bearing,len,s,p,field,sound);
      }
      pressureStep(e,a,t,len,bearing,s,p,field,sound);
      const repel=a.rage&&a.sign<0;
      const pull=repel?(t<0?-22:-115):t<0?22:Math.min(112,Math.max(0,(len-135)*.54));
      if(len<650)for(const k of axes)p['v'+k]+=(e[k]-p[k])*pull/len*dt;
      if(t>=0&&!a.step){a.step=1;sound('discharge',{voice:'gravity',rate:2.15/life})}
      a.cool=Math.max(0,(a.cool||0)-dt);
      for(let i=0;i<3;i++){
        const b=phase+i*2*Math.PI/3;
        const v={x:e.x,y:e.y,z:e.z,vx:Math.cos(b),vy:Math.sin(b),vz:a.slope};
        const length=cover(rocks,v,fieldReach)?.t??fieldReach;
        if(a.shift?.gate===i&&!a.shift.pulses)continue;
        a.rays.push({x:e.x+v.vx*length,y:e.y+v.vy*length,z:e.z+v.vz*length});
        if(t>=0&&!a.cool&&(hull?hull.trace(v,length,2):interceptTime(p,v,24,length))!==Infinity){
          a.cool=.83;
          fieldHit(s,p,field,8,sound);
        }
      }
      if(t<life)return;
    }else if(a.battery){
      if(!batteryStep(e,s,p,a,t,dt,sound))return;
    }else if(a.pattern==='barrage'){
      // Alternate port and starboard. Show each salvo's final bearing before release.
      const side=a.sign*(a.step%2?-1:1),yaw=a.heading;
      const x=e.x-Math.sin(yaw)*side*e.r*(.53+.26*e.open);
      const y=e.y+Math.cos(yaw)*side*e.r*(.53+.26*e.open);
      a.salvo=[];
      for(let i=-1;i<=1;i++){
        const angle=yaw-side*.235+i*.107;
        a.salvo.push({x,y,z:e.z,vx:490*Math.cos(angle),vy:490*Math.sin(angle),vz:490*a.slope});
      }
      if(t<a.step*(a.rage?.29:.42))return;
      for(const v of a.salvo)s.bolts.push({...v,source:e.id,life:1.75,heavy:true});
      if(a.rage)e.openerFired=true;
      e.pulse={at:e.age,side,pattern:a.pattern,heading:yaw};
      sound('crush',{voice:'salvo',pan:-side*.78});a.salvo=null;
      if(++a.step<(a.rage?6:4))return;
    }else if(a.pattern==='sweep'){
      const span=a.rage?.91:.68,life=a.rage?1.24:1.48;
      const beam=theta=>{
        const v={x:e.x,y:e.y,z:e.z,vx:Math.cos(theta),vy:Math.sin(theta),vz:a.slope};
        const wall=cover(rocks,v,910);
        const length=wall?wall.t:910;
        return {x:e.x+v.vx*length,y:e.y+v.vy*length,z:e.z+v.vz*length};
      };
      const pos=clamp(t/life,0,1),theta=a.heading+span*a.sign*(2*pos-1);
      a.edges=[beam(a.heading-span),beam(a.heading+span)];
      a.ray=beam(theta);
      if(t>=0){
        if(!a.step){sound('sear',{voice:'sweep',rate:1.48/life});a.step=1}
        const v={x:e.x,y:e.y,z:e.z,vx:a.ray.x-e.x,vy:a.ray.y-e.y,vz:a.ray.z-e.z};
        if(!a.hit&&(hull?hull.trace(v,1,8):interceptTime(p,v,30,1))!==Infinity){
          a.hit=true;
          fieldHit(s,p,field,13,sound);
        }
      }
      if(t<life)return;
    }else if(a.pattern==='wings'){
      if(t<a.step*.31)return;
      const side=a.sign*(a.step%2?-1:1),ang=a.heading;
      const paired=a.cross&&a.step===0;
      wingPaths(e,a,(x,y,aim)=>s.bolts.push({x,y,z:e.z,vx:365*Math.cos(aim),vy:365*Math.sin(aim),
        vz:a.slope*365,source:e.id,life:2.4,fan:true,wing:true}));
      e.pulse={at:e.age,side,pattern:a.pattern,heading:ang,paired};
      if(a.rage)e.openerFired=true;
      sound('nova',{voice:e.design==='C'?'rift':'dart',pan:-side*.68});
      if(paired)a.step++;
      if(++a.step<(a.rage?4:2))return;
    }else{
      // Paint successive positions, never move a marked zone after lock.
      if(t+.62<a.step*.34)return;
      const side=a.sign*(a.step%2?-1:1);
      e.pulse={at:e.age,side,pattern:a.pattern,heading:a.heading};
      const reach=e.design==='A'?.88:e.design==='B'?.51:0;
      (s.zones??=[]).push({x:p.x+p.vx*.31,y:p.y+p.vy*.31,z:p.z+p.vz*.31,r:86,life:1.08,flagship:true,
        design:e.design,side,fromX:e.x-Math.sin(e.angle)*side*reach*e.r,fromY:e.y+Math.cos(e.angle)*side*reach*e.r});
      sound('snap',{voice:e.design==='B'?'bomb':e.design==='C'?'rift':'dart',pan:-side*.68});
      if(++a.step<(a.rage?5:3))return;
    }
    // Keep the last facing and beat through the mechanical recovery only.
    e.release={at:e.age,facing:e.angle,pattern:a.pattern,heading:a.heading,age:a.age,warn:a.warn,
      sign:a.sign,rage:a.rage,step:a.step,rotation:a.rotation,interval:a.interval};
    e.cast=null;e.timer=a.final?2.5:rage?.68:1.12;
  }
  function wingPaths(e,a,emit){
    const side=a.sign*(a.step%2?-1:1),axis=a.cross?e.angle:a.heading;
    for(const bank of a.cross&&a.step===0?[side,-side]:[side]){
      const x=e.x-Math.sin(axis)*bank*e.r*.79,y=e.y+Math.cos(axis)*bank*e.r*.79;
      for(let i=a.rage?-3:-2;i<=(a.rage?3:2);i++)emit(x,y,a.heading+i*.22-bank*.27);
    }
  }
  // Both ships move during the tick. Sweep the deck joints relative to the
  // player's hull so even a boost across a thin wing has a point of impact.
  function collideFlagship(s,e,p,field,dt,sound,hull,start,before,boosting){
    const after=FlagshipModels.collisionParts(e);
    let first=null;
    for(let i=0;i<after.length;i++){
      const a=before.parts[i],b=after[i],x=a.x-start.x,y=a.y-start.y;
      const z=s.overhead?0:before.z-start.z;
      const vx=b.x-p.x-x,vy=b.y-p.y-y,vz=s.overhead?0:e.z-p.z-z;
      let hit;
      if(hull)hit=hull.sweep(x,y,z,vx,vy,vz,1,b.r);
      else{
        const radius=22+b.r;
        const t=interceptTime({x:0,y:0,z:0},{x,y,z,vx,vy,vz},radius,1);
        if(!Number.isFinite(t))continue;
        const u=x+vx*t,v=y+vy*t,w=z+vz*t,d=Math.hypot(u,v,w);
        hit={time:t,nx:d?u/d:1,ny:d?v/d:0,nz:d?w/d:0,gap:d-radius};
      }
      if(!hit||first&&(hit.time>first.time||hit.time===first.time&&hit.gap>=first.gap))continue;
      first={...hit,a,b,vx,vy,vz};
    }
    if(!first)return;
    const {time,gap,nx,ny,nz,vx,vy,vz,a,b}=first;
    // n points from pilot to plate, and v is plate motion relative to pilot.
    const travel=-(nx*vx+ny*vy+nz*vz);
    const approachSpeed=Math.hypot(p.vx,p.vy,p.vz);
    // Keep tangential motion. Backing away from a previous overlap must
    // neither add another hit nor pull the player back into the plate.
    const push=Math.max(0,.65-gap+(1-time)*travel);
    p.x-=nx*push;p.y-=ny*push;p.z-=nz*push;
    if(travel<=0)return;
    const speed=travel/dt;
    const rebound=Math.min(165,speed*.34);
    const inward=Math.max(0,(p.vx-e.vx)*nx+(p.vy-e.vy)*ny+(p.vz-e.vz)*nz);
    p.vx-=nx*(inward+rebound);p.vy-=ny*(inward+rebound);p.vz-=nz*(inward+rebound);
    if(speed<14||e.age<(e.nextImpactAt||0)||p.hull<=0)return;
    e.nextImpactAt=e.age+.65;
    const raw=clamp(2+speed/23,3,24)*(s.rules?.damage??1);
    const loss=field?.craft?FlightCraft.rockDamage(field,raw,sound,boosting,approachSpeed):Math.round(raw);
    const x=a.x+(b.x-a.x)*time-nx*b.r,y=a.y+(b.y-a.y)*time-ny*b.r;
    p.hull=Math.max(0,p.hull-loss);
    s.contact={x,y,life:.16};s.ram={x,y,nx,ny,loss,life:.65};s.hit=.45;
    delete s.perfect;delete s.pendingDodge;s.reply=null;
    if(field){
      field.impact=Math.max(field.impact||0,.21);
      field.burst(x,y,Math.min(32,10+loss),'#ffb561',p.z);
    }
    sound('impact');
  }
  function update(s,p,ready,dt,sound,field,previous,boosting=false){
    globalThis.CombatRate?.tick(s,dt);
    const rocks=field?.rocks||[];
    const hull=typeof BrokerArt!=='undefined'&&BrokerArt.contact(field,p);
    const initialHull=p.hull;
    if(s.ram&&(s.ram.life-=dt)<=0)delete s.ram;
    if(s.contact&&(s.contact.life-=dt)<=0)delete s.contact;
    if(s.encounter!=='live'||!s.overhead||field?.laserInstalled){
      delete s.perfect;delete s.overcharge;s.pilotThrust=0;
    }
    if(s.perfect&&(s.perfect.age+=dt)>=1.25)delete s.perfect;
    if(s.overcharge)s.overcharge=Math.max(0,s.overcharge-dt);
    s.pilotThrust=Math.max(0,(s.pilotThrust||0)-dt);
    drift(s,dt);
    if(s.after)s.after=Math.max(0,s.after-dt);
    s.guard=Math.max(0,(s.guard||0)-dt);
    s.block=Math.max(0,(s.block||0)-dt);
    s.hit=Math.max(0,s.hit-dt);
    if(s.mode==='route'&&s.encounter==='pending'&&(s.duel&&s.assault||ready&&p.x>2760&&p.x<4300))attack(s,p,rocks);
    if(s.assault&&s.encounter==='live'){
      s.elapsed+=dt;s.waveAge+=dt;
      if(s.arrival>0&&(s.arrival=Math.max(0,s.arrival-dt))===0){
        flagship(s,p,rocks);sound('surge');
      }
      if(s.wave<groups.length&&(s.enemies.length<=2||(s.waveAge>=8&&s.enemies.length<=4))){
        reinforce(s,p,rocks);sound('tune');
      }
    }
    s.blend+=((s.mode==='route'?0:1)-s.blend)*(1-Math.exp(-3*dt));
    for(const e of s.enemies){
      e.age+=dt;e.flash=Math.max(0,e.flash-dt);
      if(role(e)===4){
        const near=dt>0&&previous&&s.encounter==='live'&&
          Math.hypot(e.x-p.x,e.y-p.y)<e.r*2.5+130+Math.hypot(p.x-previous.x,p.y-previous.y);
        const before=near&&{z:e.z,parts:FlagshipModels.collisionParts(e)};
        if(e.design==='C')retaliationStep(e,s,p,field,dt,sound);
        flagshipStep(e,s,p,field,rocks,dt,sound,hull);
        if(before)collideFlagship(s,e,p,field,dt,sound,hull,previous,before,boosting);
        e.defense=s.encounter==='live'?flagshipDefense(e,p,dt):null;
        if(e.design==='A'||e.design==='B')counterStep(e,s,p,field,dt,sound);
        continue;
      }
      if(e.resonance){
        const r=e.resonance;
        r.age+=dt;
        const vibration=Math.sin(r.age*76)*Math.max(0,1-r.age/.26);
        e.angle=r.heading+.23*vibration;e.roll=1.25*vibration;
        if(r.age<.26)continue;
        delete e.resonance;
      }
      if(e.knock&&recoil(e,rocks,dt))continue;
      const type=role(e),heavy=type===3,rage=heavy&&e.hp<=e.maxHp*.5;
      const d=Math.max(1,distance(e,p)),sign=type===2?-1:1;
      const dx=(p.x-e.x)/d,dy=(p.y-e.y)/d,dz=(p.z-e.z)/d;
      const yaw=Math.atan2(dy,dx),away=s.encounter==='avoided';
      if(!away&&!heavy)evade(e,p,field,dt);
      const struck=e.stagger>0&&!away&&(!e.dodge||e.cut);
      e.stagger=Math.max(0,(e.stagger||0)-dt);e.recover=Math.max(0,(e.recover||0)-dt);
      const turn=struck?0:clamp(angle(yaw+(away?Math.PI:0)-e.angle)*5,-4,4);
      const dodging=e.dodge>0&&!away,burst=dodging&&e.dodge<.37;
      e.angle+=turn*dt;
      if(!struck)e.roll+=((dodging?e.flank*.94:-turn*.2)+.13*Math.sin(e.age*3+e.id)-e.roll)*dt*8;
      const thrust=away?-315:clamp((d-[232,193,276,308][type])*2.25,heavy?-81:-211,heavy?148:274);
      const sweep=e.flank||sign;
      const cross=away?0:burst?sweep*390:sweep*(e.lock?23:[86,152,96,53][type]);
      let separateX=0,separateY=0;
      if(!away)for(const other of s.enemies){
        if(other===e)continue;
        const gap=Math.max(1,distance(e,other));
        const push=Math.max(0,157+Math.max(0,e.r+other.r-56)-gap)*1.65/gap;
        separateX+=(e.x-other.x)*push;
        separateY+=(e.y-other.y)*push;
      }
      const follow=struck?0:1-Math.exp(-(burst?15:4)*dt);
      e.vx+=(dx*thrust-dy*cross+separateX-e.vx)*follow;
      e.vy+=(dy*thrust+dx*cross+separateY-e.vy)*follow;
      e.vz+=(dz*thrust+clamp(p.z-e.z,-65,65)-e.vz)*follow;
      for(const k of axes)e[k]+=e['v'+k]*dt;
      if(e.trail){
        e.trail=e.trail.filter(o=>(o.life-=dt)>0);
        if(burst)e.trail.push({x:e.x,y:e.y,z:e.z,life:.31});
      }
      if(away)continue;
      steerAround(e,rocks,dt);
      if(field?.craft==='B'&&field.systemTime>0)continue;
      e.timer-=dt*(e.lock?1:s.rules?.rate??1);
      const warning=[.72,.66,.8,rage?.78:1.04][type]*(s.rules?.tell??1);
      if(s.assault&&!heavy&&!e.lock&&s.enemies.filter(o=>o.lock).length>=(s.wave===3?4:3))continue;
      if(!e.lock&&!dodging&&e.timer<=warning&&d<(heavy?625:530)&&Math.abs(angle(yaw-e.angle))<.6){
        const lead=clamp(warning+d/375,.65,1.28);
        e.lock={x:p.x+p.vx*lead,y:p.y+p.vy*lead,z:p.z+p.vz*lead};
        e.timer=warning;
      }
      if(e.lock)e.blocks=attackPoints(e).map(q=>{
        const hit=cover(rocks,{x:e.x,y:e.y,z:e.z,vx:q.x-e.x,vy:q.y-e.y,vz:q.z-e.z},1);
        return hit&&{x:hit.x,y:hit.y,z:hit.z};
      });
      if(e.lock&&e.timer<=0){
        if(type===2){
          if(!e.blocks[0]){
            (s.zones??=[]).push({...e.lock,life:1.08,r:107});
            sound('tune');
          }else field.burst(e.blocks[0].x,e.blocks[0].y,12,'#e7bbff',e.blocks[0].z);
        }else{
          for(const target of attackPoints(e)){
            const bolt={life:1.95,fan:type===1,heavy,source:e.id},v=375/Math.max(1,distance(e,target));
            for(const k of axes){bolt[k]=e[k];bolt['v'+k]=(target[k]-e[k])*v}
            s.bolts.push(bolt);
          }
          sound(heavy?'nova':'pulse',heavy?undefined:{voice:'slug',rate:1.32});
        }
        e.lock=null;e.blocks=null;e.timer=[1.92,2.62,3.36,rage?2.55:3.6][type];
      }
    }
    const before=p.hull;
    const damage=raw=>{
      const scaled=raw*(s.rules?.damage??1);
      return field?.craft?FlightCraft.damage(field,scaled):Math.round(scaled);
    };
    if(s.reply){
      s.reply.left-=dt;
      if(s.reply.left<=0||s.mode!=='combat'||field?.laserInstalled||!s.enemies.some(e=>e.id===s.reply.id))s.reply=null;
    }
    let avoided;
    for(const zone of s.zones||[]){
      zone.life-=dt;
      if(zone.life<=0&&!zone.fired){
        zone.fired=true;sound('shock');
        if(distance(zone,p)<zone.r){p.hull=Math.max(0,p.hull-damage(11));s.hit=.45;sound('impact')}
      }
    }
    if(s.zones)s.zones=s.zones.filter(zone=>zone.life>-.26);
    if(s.encounter==='avoided')s.enemies=s.enemies.filter(e=>distance(e,p)<1100);
    for(const b of s.bolts){
      const step=Math.min(dt,b.life);
      const rel={x:b.x+p.vx*dt,y:b.y+p.vy*dt,z:b.z+p.vz*dt,
        vx:b.vx-p.vx,vy:b.vy-p.vy,vz:b.vz-p.vz};
      const radius=b.heavy?3.5:2;
      const t=hull?hull.trace(rel,step,radius):interceptTime(p,rel,22,step),wall=cover(rocks,b,step);
      if(wall&&wall.t<=t){
        b.life=0;wall.obj.flash=.13;
        field.burst(wall.x,wall.y,11,'#ffc48a',wall.z);
        sound('hit');
      }else if(t!==Infinity){
        b.life=0;
        if(s.move&&tryPilotDefense(s,p,field,s.enemies.find(e=>e.id===b.source),sound))continue;
        if(s.guard>0){
          s.guard=0;s.block=.38;sound('parry');
        }else{
          if(hull)s.contact={x:rel.x+t*rel.vx,y:rel.y+t*rel.vy,life:.16};
          // Wide hulls can catch all five shells at point-blank range.
          // Only hits from this same burst soften subsequent shells.
          if(b.battery)for(const shell of s.bolts){
            if(shell.battery&&shell.source===b.source&&shell.volley===b.volley&&shell!==b)
              shell.priorHits=(shell.priorHits||0)+1;
          }
          const power=b.battery&&b.priorHits>=2?6:b.heavy?9:b.fan?4:7;
          p.hull=Math.max(0,p.hull-damage(power));s.hit=.45;sound('impact');
        }
      }else if(!wall&&field?.craft==='A'&&!field.laserInstalled&&s.mode==='combat'&&graze(b,p,rel,step,hull,radius)){
        avoided=b;
      }
      for(const k of axes)b[k]+=b['v'+k]*dt;
      b.life-=dt;
    }
    s.bolts=s.bolts.filter(b=>b.life>0);
    if(s.pendingDodge){
      if(p.hull>0&&initialHull===p.hull&&s.encounter==='live'){
        const edge=s.pendingDodge;
        s.perfect={age:0,x:p.x,y:p.y,a:p.a,dir:Math.atan2(p.y-edge.y,p.x-edge.x)};
        s.overcharge=4;
        sound('perfect');
      }
      delete s.pendingDodge;
    }
    if(before!==p.hull)s.reply=null;
    else if(avoided&&!s.reply&&!s.block&&s.enemies.some(e=>e.id===avoided.source)){
      s.reply={id:avoided.source,left:.8,x:p.x,y:p.y,z:p.z};
      sound('evade');
    }
  }
  const impactTint={A:'#258bff',B:'#9234ff',C:'#ff6514',D:'#05ab89',F:'#8728ee',G:'#ff650b',H:'#15b5d5',I:'#398dff',J:'#e450bb',K:'#ff3022',L:'#0fbd83'};
  // Tileable turbulence shared by every fireball. Rendering must not consume
  // any of the random sequence used for debris, reinforcement or flight AI.
  const fireFrames=[],fireEdge=128,fireSteps=40;
  let turbulence;
  function makeTurbulence(){
    const n=fireEdge,noise=new Float32Array(n*n);
    let state=8521;
    for(let cells=4;cells<=n;cells*=2){
      const grid=new Float32Array(cells*cells),gain=.64*(4/cells)**.68;
      for(let i=0;i<grid.length;i++){
        state=(Math.imul(state,1664525)+1013904223)>>>0;
        grid[i]=(state/4294967296-.5)*gain;
      }
      const mask=cells-1;
      for(let y=0;y<n;y++){
        const v=y*cells/n,j=Math.floor(v),a=j*cells,b=((j+1)&mask)*cells;
        const fy=v-j,wy=fy*fy*(3-2*fy);
        for(let x=0;x<n;x++){
          const u=x*cells/n,i=Math.floor(u),k=(i+1)&mask,fx=u-i,wx=fx*fx*(3-2*fx);
          noise[y*n+x]+=(grid[a+i]*(1-wx)+grid[a+k]*wx)*(1-wy)+(grid[b+i]*(1-wx)+grid[b+k]*wx)*wy;
        }
      }
    }
    return noise;
  }
  function fireFrame(index,plasma=false){
    const key=index+(plasma?fireSteps:0);
    if(fireFrames[key])return fireFrames[key];
    const n=fireEdge,mask=n-1,u=index/fireSteps,canvas=document.createElement('canvas');
    canvas.width=canvas.height=n;
    const g=canvas.getContext('2d'),image=g.createImageData(n,n),pixels=image.data;
    const field=turbulence??=makeTurbulence();
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const x=i-n/2,y=j-n/2,d=Math.sqrt(x*x+y*y)*2/n;
      if(d>1)continue;
      const a=field[((j+index)&mask)*n+i];
      const b=field[((i-index*2)&mask)*n+((j+index)&mask)];
      const swirl=a+.58*b;
      const body=.72-d+swirl*.51;
      if(body<=0)continue;
      const heat=1.15-.86*d+swirl*1.37-1.5*u;
      const k=4*(j*n+i);
      if(plasma){
        pixels[k]=40+222*Math.max(0,heat)+swirl*48;
        pixels[k+1]=22+350*Math.max(0,heat-.37);
        pixels[k+2]=56+478*Math.max(0,heat)+swirl*37;
      }else{
        pixels[k]=39+635*Math.max(0,heat)+swirl*28;
        pixels[k+1]=30+356*Math.max(0,heat-.23)+swirl*18;
        pixels[k+2]=39-25*clamp(heat*3,0,1)+424*Math.max(0,heat-.58);
      }
      pixels[k+3]=255*Math.min(1,body*5,(1-d)*9)*(1-u*u)*(.63+.37*clamp(heat*4,0,1));
    }
    g.putImageData(image,0,0);
    return fireFrames[key]=canvas;
  }
  function paintExplosion(c,f,q,project,draw){
    const kind=f.hull,large=kind>=3,plasma=kind===2||f.design==='C',t=f.age,u=t/f.duration;
    const scale=clamp(q.k,.18,2.5),seed=f.seed,side=f.side||1,axis=f.axis??f.angle;
    const size=scale*(kind===4?2.26:large?1.65:1)*(1+.08*Math.sin(seed*5));
    const time=(t-failures[kind].delay)/(kind===4?1.88:large?1.42:1),flash=Math.exp(-Math.max(0,time)*14);
    const projected=angle=>{
      const tip=project(f.x+Math.cos(angle)*30,f.y+Math.sin(angle)*30,f.z);
      return tip?Math.atan2(tip.y-q.y,tip.x-q.x):angle;
    };
    const yaw=projected(f.angle),strike=projected(axis)-yaw;
    const bloom=(x,y,r,strength)=>{
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,'#fffef6');g.addColorStop(.18,plasma?'#c4a7ff':'#ffc24a');
      g.addColorStop(.45,plasma?'#733aff88':'#ff581775');g.addColorStop(1,plasma?'#743aff00':'#ff360000');
      c.globalAlpha=strength;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
    };
    function fire(x,y,r,age,life,angle,stretch=1){
      const phase=age/life;
      if(phase<0||phase>=1)return;
      const radius=r*(.2+.8*(1-(1-phase)**4));
      const frame=fireFrame(Math.floor(phase*fireSteps),plasma);
      c.save();c.globalCompositeOperation='source-over';
      c.translate(x,y);c.rotate(angle+phase*.35/stretch);c.scale(stretch,1);
      c.globalAlpha=Math.min(1,(1-phase)*2.6);
      c.drawImage(frame,-radius,-radius,2*radius,2*radius);c.restore();
    }
    // A short tapered tongue of hot gas, not a projectile or damage radius.
    function vent(x,y,a,age,life,length,width,tint){
      const v=age/life;
      if(v<0||v>=1)return;
      const reach=(.21+.79*(1-(1-v)**3))*length,root=reach*v*.7;
      c.save();c.translate(x,y);c.rotate(a);
      c.globalAlpha=(1-v)**1.6;
      const jet=c.createLinearGradient(root,0,reach,0);
      jet.addColorStop(0,'#ff590000');jet.addColorStop(.36,tint);
      jet.addColorStop(.8,'#fff8cd');jet.addColorStop(1,'#ff9c2200');
      c.fillStyle=jet;c.beginPath();c.moveTo(root,-width*(1-v));
      c.quadraticCurveTo(reach*.58,-width*.16,reach,0);
      c.quadraticCurveTo(reach*.62,width*.32,root,width*(1-v));c.fill();c.restore();
    }
    c.save();c.translate(q.x,q.y);c.rotate(yaw);c.scale(size,size);
    c.globalCompositeOperation='lighter';
    bloom(0,0,52,Math.exp(-t*23));
    const open=1-Math.exp(-Math.max(time,0)*9);
    if(time>=0)bloom(0,0,162+103*open,.77*(1-u)**4+.17*flash);
    if(kind===0){
      // A narrow breach follows the hit; the trailing fuel burns in its wake.
      c.save();c.rotate(strike);
      for(let i=5;i>=0;i--){
        const age=time-.018*i,d=i*(8+12*open);
        fire(d,Math.sin(i*2+seed)*d*.2,52-i*5,age,.72-i*.045,0,1.45);
      }
      fire(-8,0,63,time+.038,.77,seed);
      for(let i=0;i<10;i++){
        const noise=Math.sin(i*4.1+seed);
        vent(0,0,.76*noise,time-.004*i,.26,116+83*Math.cos(noise*1.9),7+i%6,'#ff6a18');
      }
      c.restore();
    }else if(kind===1){
      // Twin racks cook off along the wing line, starting on the struck side.
      for(const sign of [side,-side]){
        const age=t-(sign===side?0:.108);
        if(age<0)continue;
        const y=sign*(25+51*(1-Math.exp(-age*6)));
        fire(-8,y,53,age+.02,.68,sign*1.8,1.28);
        fire(7,y*.65,38,age-.046,.68,seed+sign);
        bloom(0,sign*24,71,Math.exp(-age*11));
        for(let i=-2;i<=2;i++){
          const a=sign*(1.56+i*.25+.09*Math.sin(seed+i));
          vent(0,sign*22,a,age-.012*(i+2),.29,128+35*Math.sin(seed+2*i),11,'#ffd54f');
        }
      }
      fire(0,0,67,time+.035,.78,seed);
    }else if(plasma){
      // Field generators collapse inward, then discharge in branching filaments.
      const pull=clamp(-time/.13,0,1);
      if(pull)bloom(0,0,26+54*pull,1-pull*.63);
      for(let i=0;i<7;i++){
        const a=seed+i*2.4,age=time-.011*(i%3);
        const radius=52*pull*pull+(19+17*Math.sin(i*4))*open;
        fire(Math.cos(a)*radius,Math.sin(a)*radius,31,age,.64,a,1.52);
        if(time>.38)continue;
        const len=pull?12+pull*78:(39+104*open)*(1+.25*Math.sin(2*i+seed));
        const jitter=Math.floor(t*30);
        c.save();c.rotate(a+.52*pull);
        c.globalAlpha=pull?.84:(1-time/.38)**1.6;
        c.beginPath();c.moveTo(0,0);
        for(let j=1;j<=7;j++){
          const x=len*j/7,y=Math.sin(seed*3+j*5.2+i*2+jitter)*len*.09;
          c.lineTo(x,y);
          if(j===4){c.lineTo(x+len*.23,y+len*.22*side);c.moveTo(x,y)}
        }
        c.strokeStyle='#7535ff96';c.lineWidth=6;c.stroke();
        c.strokeStyle='#f1caff';c.lineWidth=1.6;c.stroke();c.restore();
      }
      fire(0,0,88,time+.036,.79,seed);
    }else{
      if(kind===4)for(const sign of [-1,1])for(let i=0;i<6;i++){
        const age=t-.085*i-(sign===side?0:.12);
        fire(22-i*10,sign*(61-i*9+age*38),30+3*i,age,.93,seed+sign*i);
      }
      // A frigate ruptures from its drive pods up the keel. The two lateral
      // blowouts vent at different times and leave several rolling hot spots.
      for(const sign of [side,-side]){
        const age=t-(sign===side?0:.076);
        if(age<0)continue;
        fire(-24-48*age,sign*(18+38*age),51,age,.83,seed+sign);
        bloom(-24,sign*18,54,Math.exp(-age*17));
        vent(-22,sign*18,Math.PI-sign*.21,age,.32,113,13,'#ff6921');
        for(let i=0;i<6;i++){
          const a=sign*(.78+i*.31+.17*Math.cos(i+seed));
          vent(-9,sign*10,a,time-.014*i,.39,128+49*Math.sin(i*4+seed),14,'#ff9828');
        }
      }
      for(let i=0;i<8;i++){
        const age=time-.032*i;
        const x=(i-2)*(8+6*open),y=side*Math.sin(seed+2.5*i)*(11+32*open);
        fire(x,y,45+8*Math.cos(i+seed),age,.79,seed+i*2.4);
      }
      fire(0,0,91,time+.045,.93,seed,1.21);
    }
    if(time>=0){
      c.save();c.rotate(kind===0?strike:kind===1?Math.PI*.5:plasma?seed:0);
      c.scale(1,.043+.06*flash);
      bloom(0,0,(large?242:153)+66*(1-flash),flash);c.restore();
      bloom(0,0,53+51*(1-flash),Math.min(1,1.28*flash+.4*Math.exp(-time*5)));
    }
    c.restore();
    c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
    for(let i=0;i<(large?67:41);i++){
      const age=time-.006*(i%11),life=.25+.09*(i%8);
      if(age<0||age>=life)continue;
      const noise=Math.sin(seed+i*4.73);
      const a=kind===0&&i%4?axis+.91*noise:kind===1?f.angle+(i%2?-1:1)*1.57+.63*noise:seed+i*2.4;
      const r=age/life,d=(large?1.54:plasma?.82:1)*(.95+.25*Math.cos(a*3))*(86+21*(i%9));
      const dx=Math.cos(a)+.19*f.nx,dy=Math.sin(a)+.19*f.ny,dz=Math.sin(a*9)*.44;
      const pos=v=>project(f.x+v*dx,f.y+v*dy,f.z+v*dz);
      const dist=d*r*(1.72-.72*r);
      const tip=pos(dist),tail=pos(Math.max(0,dist-(6+5*(i%7))*(1-r)**2));
      c.globalAlpha=(1-r)**1.4;
      draw(tail,tip,plasma?'#893cff88':'#ff460871',5*size);
      draw(tail,tip,i%3?(plasma?'#c9aaff':kind===1?'#ffdf64':'#ffad46'):'#fff3b8',1.55*size);
    }
    c.restore();
  }
  function paintImpact(c,f,project,draw){
    const q=project(f.x,f.y,f.z);if(!q)return;
    if(f.lethal&&f.duration)return paintExplosion(c,f,q,project,draw);
    const t=f.age,scale=clamp(q.k,.24,2.2);
    const echo=f.force==='chime',scrap=f.force==='crush',tap=f.force==='ratchet',beam=f.force==='sear';
    const hot=f.source?FlightCraft.specs[f.source].color:echo?'#ecd1ff':scrap?'#88ffd9':f.force==='counter'?'#6fffd7':f.force==='nova'?'#e998ff':f.cut?'#62edff':'#ffb44c';
    const rim=f.source?impactTint[f.source]:echo?'#9234ff':scrap?'#05ab89':f.force==='counter'?'#0c99bd':f.force==='nova'?'#9031ff':f.cut?'#136efc':'#ff4514';
    const size=scale*(f.heavy?.94:.72),power=Math.exp(-t*13);
    c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
    const glow=(x,y,r,alpha)=>{
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,'#ffffdf');g.addColorStop(.18,hot);g.addColorStop(.47,rim+'b0');g.addColorStop(1,rim+'00');
      c.globalAlpha=alpha;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
    };
    // Align the cut or ricochet with the actual projected path, including in chase view.
    const tip=project(f.x+f.nx*36,f.y+f.ny*36,f.z);
    const yaw=tip?Math.atan2(tip.y-q.y,tip.x-q.x):0;
    if(echo){
      c.save();c.translate(q.x,q.y);c.scale(scale,scale);
      for(let i=0;i<3;i++){
        const u=(t-i*.047)/.22;
        if(u<0||u>=1)continue;
        c.globalAlpha=1-u;c.lineWidth=4*(1-u)+.8;
        const radius=34+65*(1-(1-u)**2);
        c.beginPath();c.ellipse(0,0,radius,radius*.48,i*2.094+u*1.32,0,Math.PI*2);
        c.strokeStyle=i===1?(f.source?rim:'#bb75ff'):hot;c.stroke();
      }
      c.restore();
    }
    if(tap||beam||scrap){
      const u=Math.min(1,t/(scrap?.235:beam?.18:.125));
      if(u<1){
        c.save();c.translate(q.x,q.y);c.rotate(yaw);c.scale(scale,scale);
        for(let i=0;i<(scrap?10:beam?13:6);i++){
          const a=Math.sin(f.seed+i*4.7)*(scrap?1.2:1.5)+(scrap?0:Math.PI);
          const d=(1-(1-u)**2)*(21+i*6)*(beam?1.3:1);
          c.save();c.rotate(a);c.translate(d,0);
          c.globalAlpha=1-u;c.fillStyle=i%3?hot:'#fff7db';
          if(scrap){
            c.rotate(u*7+i);c.fillRect(-6,-2,12,4);
          }else c.fillRect(0,-1,(beam?38:21)*(1-u),2.2);
          c.restore();
        }
        c.restore();
      }
      glow(q.x,q.y,(beam?48:28)*scale,1-u);
      c.restore();return;
    }
    if((f.force==='counter'||f.force==='nova')&&t<.3){
      const u=t/.3,open=1-(1-u)**3;
      c.save();c.translate(q.x,q.y);c.rotate(yaw);c.scale(scale,scale);
      // Sheared plating continues downrange after the brief white contact.
      for(let i=0;i<17;i++){
        const a=Math.sin(f.seed+2.4*i)*1.13;
        const speed=79+(i*53)%148;
        const d=speed*open,w=(1-u)*(1+i%4);
        c.save();c.rotate(a);c.translate(d,0);
        c.globalAlpha=(1-u)**1.35;
        c.beginPath();c.moveTo(-speed*.38*(1-u),0);c.lineTo(-6,w);
        c.lineTo(4,0);c.lineTo(-6,-w);
        c.fillStyle=i%3?'#ffb651':'#fffbde';c.fill();c.restore();
      }
      c.globalAlpha=(1-u)**2;c.strokeStyle=hot;c.lineWidth=6*(1-u);
      c.beginPath();c.ellipse(0,0,12+open*52,22+open*132,0,-1.5,1.5);c.stroke();
      c.restore();
    }
    if(f.wing&&t<.23){
      // The white contact flare stays at the strike. The amber fragments and
      // kicked hull travel across it, distinct from the blue engine wake.
      const u=t/.23,open=1-(1-u)**4;
      c.save();c.translate(q.x,q.y);c.rotate(yaw);c.scale(scale,scale*f.wing);
      c.globalAlpha=1-u*u;
      const reach=53+93*open;
      c.beginPath();c.moveTo(-reach,-34);
      c.quadraticCurveTo(0,54,reach,-36);
      c.quadraticCurveTo(0,30*open-21,-reach,-34);
      c.fillStyle='#ffeabb';c.fill();
      c.lineWidth=2;c.strokeStyle='#fffffc';c.stroke();
      for(let j=0;j<11;j++){
        const a=j*2.4+f.seed;
        const len=18+open*(28+j%4*12),w=(1-u)*(j%3+2);
        c.save();c.rotate(a);c.translate(12+open*41,0);
        c.beginPath();c.moveTo(0,0);c.lineTo(7,w);c.lineTo(len,0);c.lineTo(7,-w);
        c.fillStyle=j%3?'#ffb851':'#fffce8';c.fill();c.restore();
      }
      c.restore();
    }else if(!echo&&t<.19){
      const u=t/.19,front=1-(1-u)**3;
      c.save();c.translate(q.x,q.y);c.rotate(yaw);
      c.globalAlpha=(1-u)**2;c.strokeStyle=hot;c.lineWidth=(1-u)*4+.6;
      const r=size*(14+72*front);
      c.beginPath();c.ellipse(0,0,r*.66,r,0,-1.37,1.37);c.stroke();
      c.globalAlpha=1-u;
      const rays=f.cut?[0,.12,-.09]:[0,1.32,-1.32,2.85,3.54];
      for(const [i,a] of rays.entries()){
        const len=size*(f.cut?152:70)*(.55+front)*(i?.52:1);
        c.save();c.rotate(a);
        const g=c.createLinearGradient(-len,0,len,0);
        g.addColorStop(0,hot+'00');g.addColorStop(.38,hot);
        g.addColorStop(.5,'#ffffff');g.addColorStop(.72,hot);g.addColorStop(1,rim+'00');
        c.fillStyle=g;const w=size*(i?3:8)*(1-u);
        c.beginPath();c.moveTo(-len,0);c.lineTo(0,-w);c.lineTo(len,0);c.lineTo(0,w);c.fill();c.restore();
      }
      c.restore();
    }
    glow(q.x,q.y,size*(43+118*t),Math.min(1,power*1.8));
    for(let i=0;i<19;i++){
      const a=i*2.4+f.seed,life=.13*(1+.34*(i%5)),u=t/life;
      if(u>=1)continue;
      const speed=(55+13*(i%11))*(f.heavy?.69:.52);
      const dx=Math.cos(a)-f.nx*.67,dy=Math.sin(a)-f.ny*.67;
      const at=v=>project(f.x+dx*v,f.y+dy*v,f.z+Math.sin(7*a)*v*.62);
      const d=speed*(1-(1-u)**2);
      c.globalAlpha=1-u;
      draw(at(d),at(d-(1-u)*(i%4+2)*5),i%3?hot:'#fffdf3',i%4?1.35:2.6);
    }
    c.restore();
  }
  function paintKnock(c,e,project,draw){
    const k=e.knock;
    if(!k||!k.trace.length)return;
    c.save();c.globalCompositeOperation='lighter';
    const hit=k.bounce;
    if(hit){
      const f=(k.age-hit.age)/.14;
      if(f<1){
        c.globalAlpha=1-f;
        for(let i=-4;i<=4;i++){
          const a=hit.angle+i*.37,d=7+(1-(1-f)**2)*(36+13*Math.cos(i*4));
          const at=t=>project(hit.x+t*Math.cos(a),hit.y+t*Math.sin(a),hit.z);
          draw(at(d*.42),at(d),i%2?'#fffbd7':'#ff9c52',2.3);
        }
      }
    }
    for(const side of [-1,1]){
      let last;
      for(const o of k.trace){
        const pos=project(o.x-Math.sin(o.a)*side*16,o.y+Math.cos(o.a)*side*16,o.z);
        const strength=clamp(1-(k.age-o.age)/.145,0,1);
        c.globalAlpha=strength;
        draw(last,pos,'#fd5b195c',9*strength);draw(last,pos,'#ffd291',2);
        last=pos;
      }
    }
    // Fire opposing jets only while braking, not during free recoil.
    const speed=Math.hypot(e.vx,e.vy)||1;
    const brake=clamp(Math.min((k.age-.16)*17,(.32-k.age)*18),0,1);
    if(brake>0){
      const pos=d=>project(e.x+d*e.vx/speed,e.y+d*e.vy/speed,e.z);
      c.globalAlpha=brake;
      draw(pos(11),pos(19+48*brake),'#ff794a73',10);
      draw(pos(12),pos(18+40*brake),'#ffe4ac',3);
    }
    c.restore();
  }
  function windup(c,e,q,r,p){
    const obs=e.design==='C',fort=e.design==='B',side=p.side;
    const amber=fort?'#ff4722':obs?'#a364ff':'#ffae3b';
    c.save();c.translate(q.x,q.y);c.rotate(e.angle);c.scale(r,r);
    function light(x,y,width,widthY,alpha,angle=0){
      if(alpha<=.001)return;
      c.save();c.translate(x,y);c.rotate(angle);c.scale(width,widthY);
      const g=c.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,'#fffee9');g.addColorStop(.22,amber+'bf');g.addColorStop(1,amber+'00');
      c.globalAlpha=alpha;c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
    }
    if(obs){
      // Three independent collector arcs remain in register with the spokes.
      for(let j=0;j<3;j++){
        const a=p.spin+j*2*Math.PI/3;
        c.save();c.rotate(a);
        const d=.91+.12*e.open+.11*p.spread;
        light(d,0,.28,.068,p.charge);
        for(let i=0;i<13;i++){
          const b=-i*.037*(e.cast||e.release).sign;
          c.globalAlpha=p.charge*(1-i/13)*.94;
          c.strokeStyle=i?'#956aff':'#f3eaff';c.lineWidth=.012+.014*(1-i/13);
          c.beginPath();c.arc(0,0,d+.03,b-.022,b+.022);c.stroke();
          const u=(e.age*1.43+i*.294)%1,rad=1.31-u*1.08,theta=b+.75*u;
          c.fillStyle='#b19bff';c.fillRect(Math.cos(theta)*rad,Math.sin(theta)*rad,.024,.016);
        }
        c.restore();
      }
    }else if(fort){
      const sweep=p.pattern==='sweep';
      for(const s of [-1,1]){
        const y=s*(.53+.26*e.open);
        const load=sweep?p.charge:s===side?p.ready:0;
        // Sequential ignition of the firing bank, from aft to bow.
        for(let i=0;i<7;i++)light(-.73+i*.107,y,.103,.066,clamp(load*8-i,0,1));
        light(0,y,.27,.14,load);
      }
    }else{
      for(const s of [-1,1]){
        const charge=p.pattern==='sweep'?p.charge:p.paired||s===side?p.ready:0;
        if(!charge)continue;
        c.save();c.rotate(p.aim*.39);
        const tip=.86+.09*e.open;
        c.lineWidth=.015;c.strokeStyle='#ffcd74';c.globalAlpha=charge*.75;
        c.beginPath();c.moveTo(.02,s*tip);
        c.quadraticCurveTo(-.35,s*.48,-.04,0);c.stroke();
        for(let i=0;i<6;i++){
          const t=(e.age*1.5+i/6)%1;
          light(.02*(1-t)**2-.70*t*(1-t)-.04*t*t,s*(tip*(1-t)**2+.96*t*(1-t)),.09,.038,charge);
        }
        c.restore();
      }
      if(p.pattern==='sweep')light(0,0,.14+.52*p.charge,.045+.07*p.kick,p.charge,p.aim);
    }
    if(p.flash&&!p.flash.battery&&p.elapsed<.24){
      const f=p.flash,s=f.side,u=p.elapsed/.24;
      c.rotate(f.heading-e.angle);
      const y=s*(f.pattern==='barrage'?.53+.26*e.open:f.pattern==='wings'?.79:fort?.51:obs?0:.88);
      c.translate(0,y);c.rotate(-s*.24);
      light(.08,0,.52-.34*u,.19-.1*u,1-u);
      for(let j=-2;j<=2;j++){
        const a=j*(fort?.18:.29),d=.09+.54*u;
        c.save();c.rotate(a);
        c.globalAlpha=(1-u)**2;c.fillStyle='#fff0ce';
        c.beginPath();c.moveTo(d,-.027);c.lineTo(d+.29,0);c.lineTo(d,.027);c.fill();
        c.restore();
      }
    }
    c.restore();
  }
  function strikeMark(c,zone,q,r,project){
    const obs=zone.design==='C',fort=zone.design==='B',t=clamp(1-zone.life/1.08,0,1);
    const tint=obs?'#bc83ff':fort?'#ff582d':'#ffb642';
    const from=project(zone.fromX,zone.fromY,zone.z);
    c.save();c.translate(q.x,q.y);c.scale(r,r);
    c.lineWidth=1.65/r;c.strokeStyle=tint;
    c.beginPath();c.arc(0,0,1,0,Math.PI*2);c.stroke();
    const age=clamp(-zone.life/.26,0,1);
    c.globalAlpha=1-age;
    c.fillStyle=tint+(zone.fired?'55':'14');c.fill();
    c.globalCompositeOperation='lighter';c.lineWidth=2/r;
    if(fort){
      // Contracting brackets and a descending tracer for the heavy ship.
      for(let j=0;j<4;j++){
        c.rotate(Math.PI/2);
        const d=.07+.64*(1-t);
        c.beginPath();c.moveTo(d-.16,d);c.lineTo(d,d);c.lineTo(d,d-.16);c.stroke();
      }
      if(from&&!zone.fired){
        const x=(from.x-q.x)/r,y=(from.y-q.y)/r;
        const path=u=>[x*(1-u),y*(1-u)-Math.sin(Math.PI*u)*1.3];
        c.beginPath();for(let i=0;i<=9;i++)c.lineTo(...path(Math.max(0,t-i*.012)));c.stroke();
        const [a,b]=path(t);c.fillStyle='#fff3d4';c.fillRect(a-.042,b-.042,.084,.084);
      }
    }else{
      c.rotate(t*zone.side*(obs?3.7:.7));
      for(let i=0;i<(obs?3:2);i++){
        c.rotate(obs?Math.PI*2/3:Math.PI);
        const d=(1-t)*.9+.06;
        c.beginPath();
        if(obs)c.arc(0,0,d,-.96,.84);
        else{c.moveTo(d,-.49);c.quadraticCurveTo(d-.19,0,d,.49)}
        c.stroke();
      }
    }
    if(zone.fired){
      c.lineWidth=(.09-.06*age);c.strokeStyle='#fff1db';
      c.beginPath();c.arc(0,0,.09+.9*Math.sqrt(age),0,Math.PI*2);c.stroke();
    }
    c.restore();
  }
  function aperture(c,lo,hi,h){
    c.moveTo(hi*Math.cos(h),-hi*Math.sin(h));c.arc(0,0,hi,-h,h);
    c.arc(0,0,lo,h,-h,true);c.closePath();
  }
  function paintCollapse(c,f,k,extent){
    const r=fieldReach*k,lo=f.inner*k,hi=f.outer*k,h=f.half;
    const flash=f.flash||0,progress=1-f.left/f.time;
    c.save();c.rotate(f.bearing);
    const gap=()=>aperture(c,lo,hi,h);
    // The expanding ring is a timer. Only the teal aperture is safe.
    c.beginPath();c.rect(-extent,-extent,extent*2,extent*2);gap();
    c.save();c.clip('evenodd');
    c.fillStyle='rgba(245,29,65,'+(.09+.07*progress+.28*flash)+')';
    c.fillRect(-extent,-extent,2*extent,2*extent);
    c.strokeStyle='#ff617736';c.lineWidth=1.6;c.beginPath();
    for(let j=-2*extent;j<=2*extent;j+=21){c.moveTo(j-extent,-extent);c.lineTo(j+extent,extent)}
    c.stroke();
    const sweep=r*(f.fired?1-flash:f.index===1?1-progress:progress);
    for(const [width,ink] of [[26,'#ff244327'],[10,'#ff513657'],[2,'#ffaf8c']]){
      c.strokeStyle=ink;c.lineWidth=width+flash*7;
      c.beginPath();c.arc(0,0,sweep,0,Math.PI*2);c.stroke();
    }
    c.restore();
    c.beginPath();gap();
    const light=c.createRadialGradient(0,0,lo,0,0,hi);
    light.addColorStop(0,'#43ffd8ab');light.addColorStop(.19,'#00b79588');
    light.addColorStop(.52,'#008b7d9c');light.addColorStop(.82,'#00be9a88');
    light.addColorStop(1,'#43ffd8ab');
    c.fillStyle=light;c.fill();
    c.save();c.clip();
    c.lineWidth=1.25;c.strokeStyle='#aaffed51';c.beginPath();
    for(let x=lo-48;x<hi;x+=22)for(let y=-hi;y<=hi;y+=22){
      c.moveTo(x-3,y);c.lineTo(x+3,y);c.moveTo(x,y-3);c.lineTo(x,y+3);
    }
    c.stroke();
    c.restore();
    c.restore();
  }
  // Draw above the flagship so the inner aperture stays legible behind its
  // wings. Positions are in the same top-down world space as the hit test.
  function paintSanctuary(c,s,p){
    const e=s.enemies.find(o=>o.design==='C'&&o.cast?.collapse);
    if(!e||s.encounter!=='live')return;
    const f=e.cast.collapse,r=(f.inner+f.outer)/2;
    const tx=e.x+Math.cos(f.bearing)*r,ty=e.y+Math.sin(f.bearing)*r;
    const d=Math.hypot(tx-p.x,ty-p.y),heading=Math.atan2(ty-p.y,tx-p.x);
    const mint='#62ffcf',dark='#021c20',safe=f.safe;
    c.save();c.lineCap='round';c.lineJoin='round';
    c.save();c.translate(e.x,e.y);c.rotate(f.bearing);
    c.beginPath();aperture(c,f.inner,f.outer,f.half);
    c.lineWidth=9;c.strokeStyle='#001a20cb';c.stroke();
    c.shadowColor='#00ffba';c.shadowBlur=10;
    c.lineWidth=4;c.strokeStyle=safe?'#dffff2':mint;c.stroke();
    c.shadowBlur=0;
    for(const side of [-1,1]){
      c.save();c.rotate(side*f.half);
      for(const x of [f.inner,f.outer]){
        c.beginPath();c.moveTo(x+(x===f.inner?16:-16),0);c.lineTo(x,0);
        c.arc(0,0,x,0,-side*17/x,side>0);
        c.lineWidth=6;c.strokeStyle='#fff';c.stroke();
      }
      c.restore();
    }
    c.restore();
    if(!safe&&!f.fired){
      c.save();c.translate(p.x,p.y);c.rotate(heading);
      const end=d-62;
      if(end>87){
        c.beginPath();c.moveTo(78,0);c.lineTo(end,0);
        c.setLineDash([5,10]);c.lineDashOffset=-e.age*42;
        c.lineWidth=5;c.strokeStyle=dark;c.stroke();
        c.lineWidth=2.5;c.strokeStyle=mint;c.stroke();c.setLineDash([]);
      }
      for(const x of [56,69]){
        c.beginPath();c.moveTo(x-8,-10);c.lineTo(x+2,0);c.lineTo(x-8,10);
        c.lineWidth=8;c.strokeStyle=dark;c.stroke();
        c.lineWidth=4;c.strokeStyle=mint;c.stroke();
      }
      c.restore();
    }
    // A single small centre mark makes edge crossings unambiguous.
    c.beginPath();c.arc(p.x,p.y,4.5,0,Math.PI*2);
    c.lineWidth=3;c.strokeStyle=dark;c.stroke();
    c.fillStyle=safe?mint:'#ff875d';c.fill();
    c.restore();
  }
  function projectCollapse(e,f,project,draw){
    const point=(r,b)=>project(e.x+r*Math.cos(b),e.y+r*Math.sin(b),e.z);
    for(const r of [f.inner,f.outer]){
      const limit=f.half;
      let from=point(r,f.bearing-limit);
      for(let i=1;i<=48;i++){
        const to=point(r,f.bearing-limit+2*limit*i/48);
        draw(from,to,'#69ffda',3);from=to;
      }
    }
    for(const edge of [f.bearing-f.half,f.bearing+f.half])
      draw(point(f.inner,edge),point(f.outer,edge),'#69ffda',3);
  }
  function paintPressure(c,a,k){
    for(const h of [a.ring,a.split]){
      if(!h||!h.flash)continue;
      const ring=h===a.ring,color=ring?'#ffb333':'#ff548a';
      const hot=h.fired?h.flash:0,progress=1-h.left/(h.at-h.start);
      c.save();
      if(h.fired){c.globalCompositeOperation='lighter';c.globalAlpha*=hot}
      const edge=h.fired?'#fff4d0':color;
      c.strokeStyle=edge;
      if(ring){
        const inner=h.inner*k,outer=h.outer*k,mid=(inner+outer)/2;
        const fill=c.createRadialGradient(0,0,inner,0,0,outer);
        for(const [p,alpha] of [[0,'83'],[.12,'33'],[.5,'13'],[.88,'33'],[1,'83']])
          fill.addColorStop(p,color+alpha);
        c.beginPath();c.arc(0,0,mid,0,2*Math.PI);
        c.lineWidth=outer-inner;c.strokeStyle=hot?color+'bb':fill;c.stroke();
        for(const side of [-1,1]){
          c.lineWidth=1.6+hot*4;c.strokeStyle=edge;
          c.beginPath();c.arc(0,0,side<0?inner:outer,0,2*Math.PI);c.stroke();
          c.setLineDash([11,7]);c.strokeStyle='#fff4c5bb';
          c.beginPath();c.arc(0,0,mid+side*(outer-inner)*.5*(1-progress),0,2*Math.PI);c.stroke();
          c.setLineDash([]);
        }
        c.lineWidth=2;c.strokeStyle=edge;
        for(let i=0;i<24;i++){
          c.rotate(Math.PI/12);
          for(const s of [-1,1]){
            const x=mid+s*(outer-inner)*.26;
            c.beginPath();c.moveTo(x,-5);c.lineTo(x+s*5,0);c.lineTo(x,5);c.stroke();
          }
        }
      }else{
        c.rotate(h.bearing);
        const r=fieldReach*k;
        c.beginPath();c.moveTo(0,0);c.arc(0,0,r,h.lo,h.hi);c.closePath();
        c.fillStyle=color+(hot?'ac':'3c');c.fill();
        c.lineWidth=2+hot*5;c.stroke();
        c.save();c.clip();c.rotate(-.6);c.lineWidth=3;c.strokeStyle=color+'63';
        c.beginPath();
        for(let x=-r;x<r;x+=19){c.moveTo(x,-r);c.lineTo(x,r)}
        c.stroke();c.restore();
        c.rotate(h.escape*.43);
        c.lineWidth=3;c.strokeStyle='#a0ffea';
        for(const x of [210,290,370]){
          c.beginPath();c.moveTo(x*k-7,-7*h.escape);c.lineTo(x*k,0);c.lineTo(x*k+7,-7*h.escape);c.stroke();
        }
      }
      c.restore();
    }
  }
  function projectPressure(e,a,project,draw){
    const at=(r,b)=>project(e.x+Math.cos(b)*r,e.y+Math.sin(b)*r,e.z);
    for(const h of [a.ring,a.split]){
      if(!h?.flash)continue;
      const ring=h===a.ring,ink=h.fired?'#fff5da':ring?'#ffb333':'#ff548a';
      const lo=ring?0:h.bearing+h.lo,hi=ring?2*Math.PI:h.bearing+h.hi;
      for(const r of ring?[h.inner,h.outer]:[fieldReach]){
        let prev=at(r,lo);
        for(let i=1;i<=48;i++){
          const next=at(r,lo+(hi-lo)*i/48);
          draw(prev,next,ink,h.fired?6:2);prev=next;
        }
      }
      if(!ring)for(const b of [lo,hi])draw(at(0,b),at(fieldReach,b),ink,3);
    }
  }
  function paintRetaliation(c,e,project){
    for(const h of [e.snare,e.echo]){
      if(!h)continue;
      const q=project(h.x,h.y,e.z),r=h.r*q.k,progress=1-h.left/h.time;
      const col=h===e.snare?'#ff9235':'#df80ff';
      c.save();c.translate(q.x,q.y);
      c.lineWidth=2;c.lineCap='round';c.strokeStyle=col;c.fillStyle=col+'36';
      if(h.fired)c.globalAlpha=h.flash;
      if(h===e.snare){
        c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();c.stroke();
        c.lineWidth=4;c.strokeStyle='#ffe4aa';
        c.beginPath();c.arc(0,0,r+5,-Math.PI/2,progress*Math.PI*2-Math.PI/2);c.stroke();
        for(let i=0;i<4;i++){
          c.rotate(Math.PI/2);
          const d=(1-progress)*r*.77+8;
          c.beginPath();c.moveTo(d+9,-7);c.lineTo(d,0);c.lineTo(d+9,7);c.stroke();
        }
        if(h.fired){
          const g=c.createRadialGradient(0,0,0,0,0,r);
          g.addColorStop(0,'#ffffff');g.addColorStop(.56,'#ffeca4');g.addColorStop(1,'#ff511983');
          c.fillStyle=g;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();
        }
      }else for(const ray of h.rays){
        const length=h.length*q.k;
        c.save();c.rotate(Math.atan2(ray.uy,ray.ux));c.fillRect(0,-r,length,r*2);
        c.strokeRect(0,-r,length,2*r);
        c.strokeStyle='#ffe9ff';
        for(const sign of [-1,1]){
          const edge=sign*r*(1-progress);
          c.beginPath();c.moveTo(0,edge);c.lineTo(length,edge);c.stroke();
        }
        for(let x=progress*80;x<length-10;x+=40){
          c.beginPath();c.moveTo(x,-7);c.lineTo(x+10,0);c.lineTo(x,7);c.stroke();
        }
        if(h.fired)for(const [w,ink] of [[2*r,'#9b41ffc0'],[r,'#ffa4ff'],[r*.45,'#fff']]){
          c.fillStyle=ink;c.fillRect(0,-w/2,length,w);
        }
        c.restore();
      }
      c.restore();
    }
  }
  function paintCounter(c,a,project){
    const q=project(a.x,a.y,0);
    if(!q)return;
    const progress=clamp(1-a.left/a.duration,0,1),tau=Math.PI*2;
    const slice=a.kind==='pincer',arc=slice?a.half:Math.PI;
    const col=a.fired?'#ff6542':'#ffca60';
    c.save();c.translate(q.x,q.y);c.scale(q.k,q.k);
    if(a.fired)c.globalAlpha=clamp(1+a.left/.24,0,1);
    c.rotate(a.heading||0);
    for(let i=0;i<(slice&&a.rage?2:1);i++){
      c.beginPath();
      c.arc(0,0,a.outer,-arc,arc);
      if(a.inner)c.arc(0,0,a.inner,arc,-arc,true);
      else if(slice)c.lineTo(0,0);
      c.closePath();
      c.fillStyle=col+(a.fired?'64':progress>.75?'34':'20');c.fill();
      c.save();c.clip();
      // A travelling band meets the edge at detonation. Reverse for the outer lock.
      const r=a.inner+(a.outer-a.inner)*(a.inner?1-progress:progress);
      for(const [width,tint] of [[32,col+'1c'],[12,col+'42'],[2,'#fff5c2']]){
        c.beginPath();c.arc(0,0,r,0,tau);c.lineWidth=width;c.strokeStyle=tint;c.stroke();
      }
      c.restore();
      c.beginPath();c.arc(0,0,a.outer,-arc,arc);
      if(a.inner){c.moveTo(-a.inner,0);c.arc(0,0,a.inner,arc,-arc,true)}
      else if(slice)c.lineTo(0,0);
      c.closePath();
      c.lineWidth=a.fired?9:5;c.strokeStyle='#46202bb0';c.stroke();
      if(!a.fired)c.setLineDash([11,6]);
      c.lineWidth=a.fired?5:2.5;c.strokeStyle=col;c.stroke();c.setLineDash([]);
      c.rotate(Math.PI);
    }
    c.restore();
  }
  // A timing hint only. It never fires the drive, grants immunity or redirects the pilot.
  function passSignal(b,p,recharge,burst){
    const s=b.sortie;
    if(!s?.overhead||s.encounter!=='live'||s.mode!=='combat'||!FlightCraft.swift(b)||burst||!p.hull)return;
    const e=s.enemies.find(o=>role(o)===4);
    if(!e)return;
    // Aim the cutter corridor past the nearest flank. A centreline pass
    // would now ram the flagship before the second part of the cut.
    const d=distance(e,p),offset=e.r+(b.maxFit?126:112);
    if(d>610||d<offset+12)return;
    const centre=angle(Math.atan2(e.y-p.y,e.x-p.x)-p.a);
    const off=centre-(centre<0?-1:1)*Math.asin(offset/d);
    if(Math.abs(off)>1.4)return;
    const hold=e.design==='C'?!!e.cast:!!(e.counter&&!e.counter.fired);
    const aligned=Math.abs(off)<.075&&d<480;
    const go=aligned&&!hold&&recharge<=0;
    return {go,hold,off,d,aligned};
  }
  function paintPass(c,b,p,recharge,burst,clock){
    const signal=passSignal(b,p,recharge,burst);
    if(!signal)return;
    const {go,hold,off,d}=signal;
    const col=go?'#63ffdf':hold?'#ffc564':'#b5d6ff';
    const pulse=(clock*2)%1;
    c.save();c.translate(p.x,p.y);c.rotate(p.a);
    c.lineJoin='round';c.lineCap='round';
    const bracket=(x,gap,alpha)=>{
      c.save();c.globalAlpha=alpha;
      c.beginPath();
      for(const sign of [-1,1]){
        c.moveTo(x-14,(gap+12)*sign);c.lineTo(x,gap*sign);
        if(hold)c.lineTo(x+7,gap*sign);
      }
      c.lineWidth=hold?8:6;c.strokeStyle='#031324ef';c.stroke();
      c.shadowColor=col;c.shadowBlur=go?9:3;
      c.lineWidth=go||hold?3.5:2.5;c.strokeStyle=col;c.stroke();
      c.restore();
    };
    if(go){
      bracket(93,0,1);bracket(112,0,1);
      bracket(124+36*pulse,0,1-pulse);
    }else{
      c.rotate(off);
      bracket(Math.min(108,Math.max(83,d-155)),hold?16:8+Math.abs(off)*19,hold?.98:.62);
    }
    c.restore();
  }
  function paintDefense(c,e,q,frame){
    const d=e.defense;if(!d)return;
    const ice='#5effda',amber='#ff995b',tau=Math.PI*2;
    c.save();c.translate(q.x,q.y);c.lineCap='round';
    const arc=(radius,from,to,color,width)=>{
      c.beginPath();c.arc(0,0,radius*q.k,from,to);
      c.strokeStyle=color;c.lineWidth=width;c.stroke();
    };
    if(e.design==='A'){
      c.rotate(e.angle);
      for(const [w,opacity] of [[16,'19'],[7,'49'],[2.5,'f2']])
        arc(159,-d.arc,d.arc,amber+opacity,w);
      for(const sign of [-1,1]){
        c.save();c.rotate(sign*d.arc);
        arc(161,sign*.04,sign*.04+.01,ice,7);
        c.restore();
      }
      c.setLineDash([9,6]);arc(156,d.arc+.05,tau-d.arc-.05,ice+(d.open?'ea':'70'),2);
    }else if(e.design==='B'){
      const col=d.open?ice:amber;
      arc(d.radius,0,tau,col+'20',12);
      c.setLineDash([17,7]);arc(d.radius,0,tau,col+'c9',1.6);c.setLineDash([]);
      for(let j=0;j<12;j++){
        c.rotate(tau/12);const x=d.radius*q.k;
        c.strokeStyle=col;c.lineWidth=2;c.beginPath();c.moveTo(x-5,-4);c.lineTo(x-10,0);c.lineTo(x-5,4);c.stroke();
      }
    }else if(e.cast?.collapse){
      const radius=Math.hypot(frame.width/2+Math.abs(q.x-500),frame.height/2+Math.abs(q.y-300));
      paintCollapse(c,e.cast.collapse,q.k,Math.ceil(radius/21)*21);
    }else if(e.cast?.pattern==='gravity'){
      const {shift:m,preview}=e.cast;
      if(preview&&!m){
        // The amber brackets mark the destination at opening. All three
        // spokes remain active until the actual crossing starts.
        c.save();c.rotate(preview.bearing);
        c.setLineDash([7,6]);
        for(const side of [-1,1]){
          c.save();c.rotate(side*safeHalf);
          c.strokeStyle=amber;c.lineWidth=2;
          c.beginPath();c.moveTo(171*q.k,0);c.lineTo(fieldReach*q.k,0);c.stroke();c.restore();
        }
        c.setLineDash([]);
        arc(198,-safeHalf,safeHalf,amber+'44',9);
        const sweep=safeHalf*clamp(1-preview.left/shiftNotice,0,1);
        arc(198,-sweep,sweep,amber,4);
        for(const x of [222,237]){
          c.beginPath();c.moveTo(x*q.k-6,-9);c.lineTo(x*q.k+2,0);c.lineTo(x*q.k-6,9);
          c.lineWidth=3;c.strokeStyle='#ffe4a3';c.stroke();
        }
        c.restore();
      }
      if(m){
        c.save();c.rotate(m.bearing);
        const radius=fieldReach*q.k,safe=m.safe||m.outside;
        const fill=(start,end,ink)=>{
          c.beginPath();c.moveTo(0,0);c.arc(0,0,radius,start,end);c.closePath();
          c.fillStyle=ink;c.fill();
        };
        const fade=c.createRadialGradient(0,0,90*q.k,0,0,radius);
        fade.addColorStop(0,'#00eec633');fade.addColorStop(.5,'#00d7ac4a');fade.addColorStop(1,'#00ffcd27');
        fill(-safeHalf,safeHalf,fade);
        const urgency=1-clamp(m.remaining/.55,0,1);
        fill(safeHalf,tau-safeHalf,'rgba(245,38,64,'+(.034+(safe?.023:.11)*urgency+.28*m.flash)+')');
        arc(fieldReach,-safeHalf,safeHalf,ice+'b8',2);
        arc(fieldReach,safeHalf,tau-safeHalf,'#ff536a98',1.6);
        if(m.flash>0)arc(170+390*(1-m.flash),safeHalf,tau-safeHalf,'#ffb498',3+10*m.flash);
        for(const side of [-1,1]){
          c.save();c.rotate(side*safeHalf);
          const edge=c.createLinearGradient(0,0,radius,0);
          edge.addColorStop(.24,ice);edge.addColorStop(1,ice+'de');
          c.beginPath();c.moveTo(147*q.k,0);c.lineTo(radius,0);
          c.strokeStyle='#001c23';c.lineWidth=6;c.stroke();
          c.strokeStyle=edge;c.lineWidth=3;c.stroke();c.restore();
        }
        if(!m.pulses){
          // Mark the extinguished spoke with chevrons pointing into the new gap.
          const dir=e.cast.sign;
          for(let i=0;i<6;i++){
            const k=(i/6+e.age*1.25)%1;
            c.save();c.rotate(dir*(1.94-1.63*k));
            c.globalAlpha*=.3+.7*Math.sin(Math.PI*k);
            c.beginPath();c.moveTo(223*q.k,6*dir);c.lineTo(231*q.k,-2*dir);c.lineTo(239*q.k,6*dir);
            c.strokeStyle=ice;c.lineWidth=3;c.stroke();c.restore();
          }
          c.rotate(dir*laneAngle);
          const remain=(1-m.progress)*.86;
          arc(167,-.86,.86,'#ff506846',8);
          arc(167,-remain,remain,'#ff765d',4);
        }
        c.restore();
      }
      paintPressure(c,e.cast,q.k);
      c.rotate(m?m.bearing:d.center);
      for(let j=0;j<(m?1:3);j++){
        if(j)c.rotate(tau/3);
        arc(168,-d.width,d.width,ice+'42',7);
        arc(168,-d.width,d.width,ice+'b5',1.4);
        if(d.charge)arc(168,-d.width*d.charge,d.width*d.charge,ice,4);
        const sign=e.cast.sign;
        for(const edge of [-d.width,d.width]){
          c.save();c.rotate(edge);c.beginPath();c.moveTo(175*q.k,0);c.lineTo(560*q.k,0);
          c.strokeStyle=ice+'65';c.setLineDash([5,10]);c.lineWidth=1;c.stroke();c.restore();
        }
        const x=186*q.k;
        c.fillStyle=ice;c.beginPath();c.moveTo(x,8*sign);c.lineTo(x-6,-4*sign);c.lineTo(x+6,-4*sign);c.fill();
      }
    }
    c.restore();
  }
  function paintBattery(c,e,q,r){
    const a=e.cast;
    for(const side of [-1,1]){
      const t=e.turrets[side],u=mount(e,side);
      const live=a?.battery&&a.sign*(a.step%2?-1:1)===side;
      const age=e.pulse?.battery&&e.pulse.side===side?e.age-e.pulse.at:1;
      const heat=live?clamp(1-(a.warn+a.step*a.interval-a.age)/.8,0,1):0;
      c.save();c.translate(q.x+(u.x-e.x)*q.k,q.y+(u.y-e.y)*q.k);
      c.rotate(t.angle);c.scale(r,r);c.globalCompositeOperation='source-over';
      const metal=c.createLinearGradient(0,-.103,0,.103);
      ['#8796a4','#26202a','#af8072','#441d1f','#171623'].forEach((v,i)=>metal.addColorStop(i/4,v));
      c.beginPath();c.arc(0,0,.112,0,Math.PI*2);c.fillStyle=metal;c.fill();
      c.strokeStyle='#160e15';c.lineWidth=.019;c.stroke();
      c.beginPath();c.arc(0,0,.086,.67,5.61);c.lineWidth=.012;
      c.strokeStyle=live?'#ffb265':'#863c34';c.stroke();
      c.translate(-.056*Math.max(0,1-age/.19),0);
      for(const y of [-.032,.032]){
        c.fillStyle='#0d1119';c.fillRect(-.04,y-.03,.269,.06);
        c.fillStyle='#a98675';c.fillRect(.03,y-.018,.19,.025);
        c.fillStyle=metal;c.fillRect(-.048,y-.025,.159,.047);
        c.fillStyle=live?'#ffad6f':'#762a20';c.fillRect(.166,y-.02,.026,.04);
      }
      c.globalCompositeOperation='lighter';
      const flash=Math.max(0,1-age/.22);
      c.translate(.23,0);c.scale(.06+.09*heat+.46*flash,.04+.06*heat+.11*flash);
      const glow=c.createRadialGradient(0,0,0,0,0,1);
      glow.addColorStop(0,'#fffddd');glow.addColorStop(.28,'#ff732a');glow.addColorStop(1,'#ff240000');
      c.globalAlpha=Math.max(heat,flash);c.fillStyle=glow;c.fillRect(-1,-1,2,2);c.restore();
    }
  }
  function paintFlagship(c,e,q,project,draw,eye,pose){
    const a=e.cast,red=e.stage===2,ink=red?'#ff4232':'#ff942e';
    const at=(x,y,z=0)=>project(e.x+x*Math.cos(e.angle)-y*Math.sin(e.angle),
      e.y+x*Math.sin(e.angle)+y*Math.cos(e.angle),e.z+z);
    const power=a?Math.min(1,a.age/a.warn):0;
    const obs=e.design==='C',fort=e.design==='B',open=e.open||0;
    // The shell hides the far deck. Fade the projected lights at grazing angles.
    const slope=eye?(eye[2]-e.z)/Math.max(1,Math.hypot(eye[0]-e.x,eye[1]-e.y,eye[2]-e.z)):1;
    const underside=slope<0;
    const core=at(obs||fort?0:-.04*e.r,0,obs?0:(underside?-.25:.22)*e.r)||q,r=clamp(q.k,.22,2)*e.r;
    c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
    c.save();
    c.globalAlpha*=clamp((Math.abs(slope)-.07)*2.6,0,1);
    if(fort){
      const lance=at(e.r*.86,0,underside?-12:16),aft=at(-e.r*.77,0,underside?-27:21);
      if(underside)c.globalAlpha*=.35;
      draw(aft,lance,'#ff37042a',r*(.07+.23*open));
      draw(aft,lance,'#ff8a29cd',r*(.01+.04*power));
      for(const side of [-1,1])for(let i=0;i<2;i++){
        const y=side*e.r*(.31-.12*i+.32*open);
        if(!underside)draw(at((-68+60*i)*1.35,y,25),at((-36+60*i)*1.35,y,25),'#ff56195c',r*.09);
      }
    }else if(obs){
      c.save();c.translate(core.x,core.y);
      const radius=r*(.022+.202*open+.038*power);
      const halo=c.createRadialGradient(0,0,0,0,0,radius*1.82);
      halo.addColorStop(.46,'#2b139400');halo.addColorStop(.57,'#8c43ffc9');halo.addColorStop(1,'#3806ba00');
      c.fillStyle=halo;c.fillRect(-r,-r,2*r,2*r);
      c.save();c.scale(1,.18);
      const glow=c.createRadialGradient(0,0,0,0,0,radius*2.16);
      glow.addColorStop(.46,'#efe4ff');glow.addColorStop(.63,'#b96fffbd');glow.addColorStop(1,'#5c29d300');
      c.fillStyle=glow;c.fillRect(-r,-r,2*r,2*r);c.restore();
      c.globalCompositeOperation='source-over';
      c.fillStyle='#070317';c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.fill();
      c.globalCompositeOperation='lighter';c.shadowColor='#914aff';c.shadowBlur=6;
      for(let i=0;i<4;i++){
        const a=e.age*(i%2?1.9:-1)+i*2;
        c.beginPath();c.ellipse(0,0,radius*(1+.05*i),radius*(1+.038*i),0,a,a+(i?4.7:2*Math.PI));
        c.lineWidth=i?.85:1.45;c.strokeStyle=i?'#ae83ffa1':'#ffccff';c.stroke();
      }
      c.restore();
    }else{
      const rad=r*(.1+.09*open+.09*power+.012*Math.sin(e.age*8));
      const g=c.createRadialGradient(core.x,core.y,0,core.x,core.y,rad);
      g.addColorStop(0,'#fff5c1');g.addColorStop(.32,ink+'c4');g.addColorStop(1,ink+'00');
      c.fillStyle=g;c.fillRect(core.x-rad,core.y-rad,rad*2,rad*2);
      for(let i=0;i<3;i++){
        const b=i*2.094+e.age*(red?2.9:1.25);
        c.beginPath();c.ellipse(core.x,core.y,r*(.13+open*.066),.055*r,b,0,Math.PI*2);
        c.strokeStyle=red?'#ff7133':'#ffbd55';c.lineWidth=1.3*q.k;c.stroke();
      }
    }
    c.restore();
    if(pose)windup(c,e,q,r,pose);
    if(fort&&e.turrets&&!eye)paintBattery(c,e,q,r);
    if(eye&&a?.collapse)projectCollapse(e,a.collapse,project,draw);
    if(a?.rays){
      if(eye)projectPressure(e,a,project,draw);
      if(eye&&(a.shift||a.preview)){
        for(const offset of [-safeHalf,safeHalf]){
          const bearing=(a.shift||a.preview).bearing+offset;
          const end=project(e.x+Math.cos(bearing)*fieldReach,e.y+Math.sin(bearing)*fieldReach,e.z);
          draw(core,end,a.shift?'#5effda99':'#ffb74dee',2);
        }
      }
      const hot=a.age>=a.warn;
      for(const v of a.rays){
        const tip=project(v.x,v.y,v.z);
        if(hot){draw(core,tip,'#ae3fff50',27);draw(core,tip,'#7531ff',10)}
        else c.setLineDash([6,9]);
        draw(core,tip,hot?'#ffe3ff':'#d7a9ff',hot?3:1.8);c.setLineDash([]);
      }
    }
    if(a?.salvo){
      c.setLineDash([9,7]);c.lineDashOffset=-e.age*60;
      for(const v of a.salvo){
        const centre=a.battery&&v===a.salvo[a.salvo.length>>1];
        const length=a.battery?1.32:1;
        draw(project(v.x,v.y,v.z),project(v.x+v.vx*length,v.y+v.vy*length,v.z+v.vz*length),
          centre?'#ffdb8fe6':a.battery?'#ff803b9c':'#ff9554d9',centre||!a.battery?2:1.3);
      }
      c.setLineDash([]);
    }
    if(a?.ray){
      const tip=project(a.ray.x,a.ray.y,a.ray.z),fire=a.age>=a.warn;
      const edges=a.edges.map(o=>project(o.x,o.y,o.z));
      if(!fire&&edges.every(Boolean)){
        c.fillStyle='#ff352619';c.beginPath();c.moveTo(q.x,q.y);
        for(const edge of edges)c.lineTo(edge.x,edge.y);c.fill();
        c.setLineDash([9,9]);for(const edge of edges)draw(q,edge,'#ffb15eab',1.6);c.setLineDash([]);
      }
      draw(q,tip,'#ff27145a',fire?40:8*power);
      draw(q,tip,'#ff6626',fire?16:1.7);
      if(fire)draw(q,tip,'#fffbdc',6+2*Math.sin(e.age*71));
    }else if(a?.pattern==='wings'){
      c.setLineDash([8,8]);c.lineDashOffset=-e.age*62;
      wingPaths(e,a,(x,y,theta)=>draw(project(x,y,e.z),
        project(x+440*Math.cos(theta),y+440*Math.sin(theta),e.z+440*a.slope),'#ffad58ba',1.5));
    }
    c.restore();
  }
  // Nozzle positions are in local hull radii. The bow faces +X.
  const jets=[
    [[-.89,.17,.105]],
    [[-.86,.29,.135]],
    [[-.56,.35,.085]],
    [[-.75,.59,.11],[-.86,0,.165]]
  ];
  function overheadHull(c,id,hit,live,tint){
    const m=c.getTransform();
    const sprite=Art.enemySprite(id,2.25*Math.hypot(m.a,m.b));
    if(!sprite){
      for(const [face,col] of SpatialFlight.overheadMesh[id]){
        c.beginPath();for(const [x,y] of face)c.lineTo(x,y);
        c.fillStyle='rgb('+col+')';c.fill();
      }
      return;
    }
    const radius=id===3?1.08:1.16;
    if(live){
      const drive=.46+Math.min(.68,Math.hypot(live.vx,live.vy)/230)+(live.dodge>0?.42:0);
      const flicker=1+.08*Math.sin(live.age*43+live.id);
      for(const [x,y,w] of jets[id])for(const side of y?[-1,1]:[1]){
        c.save();c.translate(x*radius,side*y*radius);
        c.scale(drive*flicker*(y?.82:1.05),w*2);
        c.globalCompositeOperation='lighter';
        const flame=c.createRadialGradient(0,0,0,0,0,1);
        flame.addColorStop(0,'#fffcdb');flame.addColorStop(.21,tint);
        flame.addColorStop(.65,tint+'52');flame.addColorStop(1,tint+'00');
        c.fillStyle=flame;c.fillRect(-1,-1,1.06,2);
        c.fillStyle='#fff2cc';c.beginPath();c.moveTo(0,-.27);c.lineTo(-.54,0);c.lineTo(0,.27);c.fill();
        c.restore();
      }
    }
    c.drawImage(sprite,-radius,-radius,2*radius,2*radius);
    if(hit){
      c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=hit*.93;
      c.drawImage(sprite,-radius,-radius,2*radius,2*radius);c.restore();
    }
  }
  // Draw incoming rounds over the player, so a shot in a gap stays readable.
  function paintIncoming(c,s){
    if(s.ram?.life>.34){
      const {x,y,nx,ny,life}=s.ram,u=(.65-life)/.31;
      c.save();c.translate(x,y);c.rotate(Math.atan2(ny,nx));
      c.globalCompositeOperation='lighter';c.globalAlpha=(1-u)**2;
      const glow=c.createRadialGradient(0,0,0,0,0,47);
      glow.addColorStop(0,'#ffffee');glow.addColorStop(.26,'#ff932b');glow.addColorStop(1,'#ff320000');
      c.fillStyle=glow;c.fillRect(-47,-47,94,94);
      for(let i=0;i<18;i++){
        const side=i%2?1:-1,dist=(72+Math.sin(i*23)*40)*u;
        c.save();c.rotate(side*(1.15+(i*1.87)%1.18));
        c.lineWidth=1.5+i%3;c.strokeStyle=i%3?'#ff9024':'#fffad7';
        c.beginPath();c.moveTo(dist,0);c.lineTo(dist+26*(1-u),0);c.stroke();c.restore();
      }
      c.restore();
    }
    for(const b of s.bolts){
      const x=b.x-b.vx*.092,y=b.y-b.vy*.092;
      const color=b.heavy?'#ff4922':b.fan?'#ffb439':'#ff6350',w=b.heavy?7:4;
      const glow=c.createLinearGradient(x,y,b.x,b.y);
      glow.addColorStop(0,color+'00');glow.addColorStop(.64,color+'c4');glow.addColorStop(1,'#fff5c7');
      c.save();c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(b.x,b.y);
      c.strokeStyle='#361108a8';c.lineWidth=w+2;c.stroke();
      c.globalCompositeOperation='lighter';c.strokeStyle=glow;
      c.globalAlpha=.19;c.lineWidth=w*3;c.stroke();
      c.globalAlpha=.9;c.lineWidth=w*1.25;c.stroke();
      const pulse=c.createRadialGradient(b.x,b.y,0,b.x,b.y,w*2.8);
      pulse.addColorStop(0,'white');pulse.addColorStop(.3,color);pulse.addColorStop(1,color+'00');
      c.fillStyle=pulse;c.fillRect(b.x-w*3,b.y-w*3,w*6,w*6);c.restore();
    }
    if(s.contact){
      const {x,y,life}=s.contact;
      c.save();c.globalAlpha=life/.16;c.translate(x,y);
      c.strokeStyle='#ffca75';c.lineWidth=2;c.beginPath();
      for(let i=0;i<7;i++){
        c.rotate(2*Math.PI/7);c.moveTo(4,0);c.lineTo(20-life*70,0);
      }
      c.stroke();c.restore();
    }
  }
  function paint(c,s,p,project,frame,top=false,eye=null){
    c.save();
    const draw=(a,b,color,w)=>{
      if(!a||!b)return;
      c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.strokeStyle=color;c.lineWidth=w;c.stroke();
    };
    if(top)for(const f of s.flashes||[]){
      if(!f.lethal||!(f.age<f.ignite))continue;
      const q=project(f.x,f.y,f.z);if(!q)continue;
      const r=f.r*q.k;
      c.save();c.translate(q.x,q.y);c.rotate(f.angle);c.scale(r,r*(1-.32*Math.abs(Math.sin(f.roll))));
      if(f.hull===4)FlagshipModels.overhead(c,f);
      else overheadHull(c,f.hull,1);
      c.restore();
    }
    if(top)for(const w of s.wrecks||[]){
      if(w.lag>0)continue;
      const q=project(w.x,w.y,w.z);if(!q)continue;
      const r=w.r*q.k*Math.min(1,w.life*3);
      c.save();c.translate(q.x,q.y);c.rotate(w.angle);c.scale(r,r);
      c.globalAlpha=Math.min(1,w.life*5);
      const cos=Math.cos(w.roll),sin=Math.sin(w.roll);
      for(const [face,col] of SpatialFlight.pieces[w.part]){
        c.beginPath();for(const [x,y,z] of face)c.lineTo(x,y*cos-z*sin);
        c.fillStyle='rgb('+col+')';c.fill();
      }
      c.restore();
    }
    for(const w of s.wrecks||[]){
      if(w.lag>0)continue;
      const q=project(w.x,w.y,w.z);if(!q)continue;
      const tail=project(w.x-w.vx*.11,w.y-w.vy*.11,w.z-w.vz*.11);
      c.save();c.globalCompositeOperation='lighter';c.globalAlpha=Math.min(1,w.life**2*1.8);
      draw(q,tail,'#ff501670',w.r*q.k*1.2);draw(q,tail,'#ffcf8e',w.r*q.k*.32);c.restore();
    }
    for(const f of s.flashes||[])paintImpact(c,f,project,draw);
    if(s.guard||s.block){
      const q=project(p.x,p.y,p.z);
      if(q){
        const fade=s.block?s.block/.38:Math.min(1,s.guard*4);
        const r=clamp(q.k, .35, 2.7)*(s.block?56+44*(1-fade):56);
        c.save();c.globalCompositeOperation='lighter';c.globalAlpha=fade;
        const g=c.createRadialGradient(q.x,q.y,0,q.x,q.y,r);
        g.addColorStop(0,'#3a8fff00');g.addColorStop(.78,'#1876e111');
        g.addColorStop(1,s.block?'#aafaffbd':'#46e1ff51');
        c.fillStyle=g;c.beginPath();c.arc(q.x,q.y,r,0,Math.PI*2);c.fill();
        for(let i=0;i<6;i++){
          const a=i*Math.PI/3+s.guard*1.7;
          c.beginPath();c.arc(q.x,q.y,r,a,a+(s.block?.97:.62));
          c.strokeStyle='#8aefff';c.lineWidth=s.block?3:1.5;c.stroke();
        }
        c.restore();
      }
    }
    for(const e of s.enemies){
      const q=project(e.x,e.y,e.z),hot=!!e.lock;
      const heavy=role(e)===3;
      const tint=['#ff775c','#ffb955','#d998ff',e.hp<=e.maxHp/2?'#ff4028':'#ff9864','#ff5648'][role(e)];
      if(!q||Math.abs(q.x-500)>frame.width*.46||Math.abs(q.y-300)>frame.height*.41){
        if(s.encounter!=='live')continue;
        const dx=e.x-p.x,dy=e.y-p.y;
        const dir=q?Math.atan2(q.y-300,q.x-500):Math.atan2(.75,Math.sign(dy*Math.cos(p.a)-dx*Math.sin(p.a)));
        c.save();c.translate(500+frame.width*.38*Math.cos(dir),300+frame.height*.32*Math.sin(dir));c.rotate(dir);
        c.fillStyle=tint;c.beginPath();c.moveTo(10,0);c.lineTo(-7,-7);c.lineTo(-3,0);c.lineTo(-7,7);c.fill();
        if(hot){
          c.lineWidth=2;c.strokeStyle='#fff4d8';
          c.beginPath();c.moveTo(-14,-9);c.lineTo(-8,0);c.lineTo(-14,9);c.stroke();
        }
        c.restore();
        if(!q)continue;
      }
      const r=q.k*e.r;
      if(e.knock)paintKnock(c,e,project,draw);
      if(e.trail?.length){
        c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
        for(const side of [-1,1]){
          let prev;
          for(const o of e.trail){
            const a=project(o.x-Math.sin(e.angle)*side*12,o.y+Math.cos(e.angle)*side*12,o.z);
            c.globalAlpha=(o.life/.31)**2;
            draw(prev,a,tint+'66',7);draw(prev,a,'#fff0cc',1.8);prev=a;
          }
        }
        c.restore();
      }
      if(e.dodge>0){
        const u=e.dodge>.37?(.5-e.dodge)/.13:Math.min(1,e.dodge*6);
        const flame=d=>project(e.x-Math.sin(e.angle)*d*e.flank,e.y+Math.cos(e.angle)*d*e.flank,e.z);
        const nozzle=flame(16),tip=flame(17+u*43);
        c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
        draw(nozzle,tip,tint+'57',9);draw(nozzle,tip,tint,4);draw(nozzle,flame(17+u*29),'#fffddc',2);
        c.restore();
      }
      const pose=top&&role(e)===4?FlagshipModels.attackPose(e):null;
      if(top&&e.counter)paintCounter(c,e.counter,project);
      if(top&&role(e)===4)paintDefense(c,e,q,frame);
      if(top&&(e.snare||e.echo))paintRetaliation(c,e,project);
      if(role(e)===4)FlagshipModels.exhaust(c,e,project,top,pose);
      if(top){
        const bank=e.knock||e.resonance||e.flash?1-.32*Math.abs(Math.sin(e.roll)):1;
        c.save();c.translate(q.x,q.y);c.rotate(e.angle);c.scale(r,r*bank);
        const hit=clamp((e.flash-.12)*10,0,1);
        if(role(e)===4)FlagshipModels.overhead(c,e,pose);
        else overheadHull(c,role(e),hit,e,tint);
        c.restore();
      }
      if(role(e)===4){paintFlagship(c,e,q,project,draw,eye,pose);continue}
      if(hot){
        for(const [i,goal] of attackPoints(e).entries()){
          const target=e.blocks?.[i]||goal;
          const a=project(target.x,target.y,target.z);
          c.setLineDash(heavy?[14,5]:[7,6]);draw(q,a,tint,heavy?2.6:1.8);c.setLineDash([]);
          if(a){c.beginPath();c.arc(a.x,a.y,target!==goal?4:role(e)===2?107*a.k:7+19*e.timer,0,Math.PI*2);c.strokeStyle=tint;c.stroke()}
        }
      }
      const offset=top&&role(e)===2?-.11:.78;
      const core=project(e.x+e.r*offset*Math.cos(e.angle),e.y+e.r*offset*Math.sin(e.angle),e.z)||q;
      const size=clamp(r*(top?(hot?.55:.18):(hot?.85:.4)),3,42),glow=c.createRadialGradient(core.x,core.y,0,core.x,core.y,size);
      glow.addColorStop(0,'#fffacd');glow.addColorStop(.25,tint);glow.addColorStop(1,tint+'00');
      c.fillStyle=glow;c.fillRect(core.x-size,core.y-size,2*size,2*size);
      if(s.encounter!=='live')continue;
      if(heavy){
        const width=clamp(r*1.8,72,136),y=q.y-r*1.12-14;
        c.fillStyle='#160d1d';c.fillRect(q.x-width/2-3,y-3,width+6,11);
        for(let i=0;i<10;i++){
          c.fillStyle=e.flash>.16?'#fff6bf':tint;
          c.fillRect(q.x-width/2+i*width/10,y,(width/10-1)*clamp(10*e.hp/e.maxHp-i,0,1),5);
        }
        if(!top)for(const side of [-1,1]){
          const engine=project(e.x-e.r*(.9*Math.cos(e.angle)+side*.51*Math.sin(e.angle)),e.y-e.r*(.9*Math.sin(e.angle)-side*.51*Math.cos(e.angle)),e.z);
          if(engine){
            c.save();c.globalCompositeOperation='lighter';
            draw(engine,project(e.x-1.24*e.r*Math.cos(e.angle)-side*e.r*.51*Math.sin(e.angle),e.y-1.24*e.r*Math.sin(e.angle)+side*e.r*.51*Math.cos(e.angle),e.z),tint+'bb',8);
            c.restore();
          }
        }
        continue;
      }
      const w=clamp(r*1.36,17,65);
      c.fillStyle='#16111a';c.fillRect(q.x-21,q.y-w-5,42,5);
      c.fillStyle=hot?'#fff4dd':tint;
      const step=40/e.maxHp;
      for(let i=0;i<e.hp;i++)c.fillRect(q.x-20+step*i,q.y-w-4,step-.8,3);
      for(const sign of [-1,1]){
        c.beginPath();c.moveTo(q.x+sign*(w-5),q.y-8);c.lineTo(q.x+sign*w,q.y);c.lineTo(q.x+sign*(w-5),q.y+8);
        c.strokeStyle=e.flash?'white':tint;c.lineWidth=2;c.stroke();
      }
    }
    if(!top)for(const b of s.bolts){
      const a=project(b.x,b.y,b.z),tail=project(b.x-b.vx*.092,b.y-b.vy*.092,b.z-b.vz*.092);
      c.lineCap='round';draw(a,tail,b.heavy?'#ff2404f5':b.fan?'#ffb338c0':'#ff4822a0',b.heavy?16:9);draw(a,tail,'#ffe79e',3);
    }
    for(const zone of s.zones||[]){
      const q=project(zone.x,zone.y,zone.z);
      if(!q)continue;
      const r=Math.min(frame.height*.42,zone.r*q.k);
      if(top&&zone.design){strikeMark(c,zone,q,r,project);continue}
      if(top&&!zone.flagship){
        // Preserve the danger radius and the existing closing timing ring.
        const edge=c.createRadialGradient(q.x,q.y,0,q.x,q.y,r);
        edge.addColorStop(0,zone.fired?'#dfa6ff33':'#ad5dff08');
        edge.addColorStop(.79,zone.fired?'#c966ff77':'#ad5dff20');
        edge.addColorStop(1,zone.fired?'#f4baffb8':'#ea8fff67');
        c.save();c.translate(q.x,q.y);
        c.fillStyle=edge;c.beginPath();c.arc(0,0,r,0,2*Math.PI);c.fill();
        c.strokeStyle='#de99ff';c.lineWidth=1.6;c.stroke();
        c.strokeStyle='#f9d8ff';c.lineWidth=2;
        c.beginPath();c.arc(0,0,r*Math.max(.02,zone.life/1.08),0,2*Math.PI);c.stroke();
        c.rotate(zone.life*.7);
        for(let i=0;i<12;i++){
          c.rotate(Math.PI/6);c.fillStyle=i%3?'#dd99ffa6':'#fff0ff';c.fillRect(r-6,-1,i%3?5:10,2);
        }
        c.restore();continue;
      }
      c.beginPath();c.arc(q.x,q.y,r,0,Math.PI*2);
      c.strokeStyle=zone.flagship?'#ff714c':'#d597ff';c.lineWidth=2;c.stroke();
      if(zone.flagship){
        draw({x:q.x-10,y:q.y},{x:q.x+10,y:q.y},'#ff8457',2);
        draw({x:q.x,y:q.y-10},{x:q.x,y:q.y+10},'#ff8457',2);
        c.beginPath();c.arc(q.x,q.y,r,0,Math.PI*2);
      }
      if(!top&&zone.flagship){
        const edge=c.createRadialGradient(q.x,q.y,0,q.x,q.y,r);
        edge.addColorStop(0,'#ff512000');edge.addColorStop(.78,zone.fired?'#ff763a30':'#ff3c1d13');
        edge.addColorStop(1,zone.fired?'#ff922f9f':'#ff39174c');
        c.fillStyle=edge;
      }else c.fillStyle=zone.flagship?(zone.fired?'#ff863cbf':'#fa261731'):zone.fired?'#ebacff78':'#ce73ff26';
      c.fill();
      c.beginPath();c.arc(q.x,q.y,r*Math.max(.02,zone.life/1.08),0,Math.PI*2);
      c.strokeStyle='#ffe3ff';c.stroke();
    }
    if(s.hit>0){
      c.strokeStyle='rgba(255,74,40,'+s.hit*2+')';c.lineWidth=20;
      c.strokeRect(frame.left,frame.top,frame.width,frame.height);
    }
    c.restore();
  }
  return {start,channel,switchMode,guide,update,destroy,distance,paint,paintIncoming,paintDefense,paintSanctuary,passSignal,paintPass,impact,followCamera,flagshipDamage,readCounter,patrol};
})();
