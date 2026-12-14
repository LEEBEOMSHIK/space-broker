// World-space root travel, anatomical facing and the camera are independent.
// Captures contain millimetres, milliradians and unit vectors scaled by 1000.
const SloSprint=(()=>{
  const takes=SloSprintTakes,rate=60,half=19;
  const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
  const mix=(x,y,t)=>x+(y-x)*t;
  const speed=takes.sprint[half][0]*.001*rate/half;
  const limbs=[11,24];
  function mirror(r){
    const result=[...r.slice(0,11),...r.slice(24),...r.slice(11,24)];
    for(const k of [1,2,4,5,6,7,9])result[k]*=-1;
    for(const start of limbs)for(const k of [1,4,5,8,11])result[start+k]*=-1;
    return result;
  }
  function interpolate(a,b,t){return a.map((v,k)=>mix(v,b[k],t))}
  function sample(rows,t){
    const i=Math.min(Math.floor(t),rows.length-2);
    return interpolate(rows[i],rows[i+1],Math.min(1,t-i));
  }
  // The fast part of take 08 contains one full push-off on each side.
  // Crossfade the four overlapping samples at the mirrored foot strike.
  function stride(t){
    const u=t%half;
    let r=sample(takes.sprint,u);
    if(u<4)r=interpolate(mirror(sample(takes.sprint,u+half)),r,smooth(u/4));
    return t%(half*2)<half?r:mirror(r);
  }
  // This take is still accelerating. Mirroring a single step repeats
  // the straightening of the spine at every strike. Keep its mean tilt
  // and filter only the upper body on a circular timeline.
  const period=half*2;
  const steps=Array.from({length:period},(_,i)=>stride(i));
  const mean=steps.reduce((n,r)=>n+r[8],0)/period;
  const loopRows=steps.map((row,i)=>row.map((value,k)=>{
    const trunk=k>=3&&k<=10;
    if(!trunk&&!(k>=18&&k<=23||k>=31))return value;
    const radius=trunk?5:3;
    let total=0;
    for(let j=-radius;j<=radius;j++)
      total+=steps[(i+j+period)%period][k]*(radius+1-Math.abs(j));
    const filtered=total/(radius+1)**2;
    if(k===8)return mean*.83+(filtered-mean)*.32;
    if(k===9||k===6)return filtered*.65;
    return filtered;
  }));
  loopRows.push(loopRows[0]);
  function cycle(t){return sample(loopRows,t%period)}
  function pose(r){
    const height=r[3]*.001;
    const feet=limbs.map((k,j)=>{
      const roll=r[k+2]*.001,lift=r[k+3]*.001;
      const z=.116*Math.cos(roll)-(roll>0?-.074:.192)*Math.sin(roll)+lift;
      const upperVec=r.slice(k+7,k+10).map(n=>n*.001);
      const foreVec=r.slice(k+10,k+13).map(n=>n*.001);
      return {x:r[k]*.001,y:r[k+1]*.001,z,lift,roll,contact:lift<.012,
        yaw:r[k+4]*.001,knee:r[k+5]*.001,flex:r[k+6]*.001,
        upperVec,foreVec,upper:Math.atan2(upperVec[0],-upperVec[2]),
        lower:Math.atan2(foreVec[0],-foreVec[2]),hand:0,wrist:0,elbow:0};
    });
    // The regular rig places the hip socket at .89 m at a full run.
    return {capture:1,phase:0,feet,arms:feet,gait:1,run:1,brake:0,turn:0,sway:0,
      wave:(feet[1].x-feet[0].x)*1.25,bob:height-.89,
      hipYaw:r[4]*.001,chestYaw:r[5]*.001,hipRoll:r[6]*.001,chestRoll:r[7]*.001,
      lean:r[8]*.00086,sideLean:r[9]*.001,headPitch:r[10]*.001};
  }
  function blend(a,b,t){
    if(t>=1)return b;
    if(t<=0)return a;
    const result={};
    for(const k of ['capture','phase','gait','run','brake','turn','sway','wave','bob','hipYaw',
      'chestYaw','hipRoll','chestRoll','lean','sideLean','headPitch','carryTurn'])result[k]=mix(a[k]||0,b[k]||0,t);
    function joint(x,y){
      const out={};
      for(const k of ['x','y','roll','lift','yaw','knee','flex','upper','lower','elbow','wrist','hand'])
        out[k]=mix(x[k]??y[k]??0,y[k]??x[k]??0,t);
      for(const k of ['upperVec','foreVec'])out[k]=x[k]&&y[k]?interpolate(x[k],y[k],t):x[k]||y[k];
      out.z=.116*Math.cos(out.roll)-(out.roll>0?-.074:.192)*Math.sin(out.roll)+out.lift;
      out.contact=out.lift<.012;
      return out;
    }
    result.feet=a.feet.map((x,j)=>joint(x,b.feet[j]));
    result.arms=a.arms===a.feet&&b.arms===b.feet?result.feet:a.arms.map((x,j)=>joint(x,b.arms[j]));
    return result;
  }
  function mismatch(a,b){
    let cost=0;
    for(const k of limbs)for(const j of [0,1,3,7,10])cost+=(a[k+j]-b[k+j])**2*(j>=7?.055:1);
    return cost;
  }
  // A single heel strike. The torso continues moving after the root stops.
  // Keep the plant and arm swing from 16_57, omit its walking strides.
  const halt=.24,plant=.10,release=.53,rest=.81;
  function brakeDistance(t,v){
    const u=Math.min(1,Math.max(0,t/halt));
    return v*halt*u*(1-u*.5);
  }
  function brakeEntry(body,runningPhase){
    const next=runningPhase==null?body:pose(cycle(runningPhase+6));
    return {from:body,right:next.feet[1].x>next.feet[0].x};
  }
  function brace(entry,t,remaining){
    const {from,right}=entry;
    const strike=smooth(t/plant),load=smooth((t-.065)/.16);
    const rise=smooth((t-.315)/.44),draw=smooth((t-release)/.25);
    const arm=sample(takes.stop,Math.min(12,t*45));
    const settle=sample(takes.stop,56+13*smooth((t-.28)/.45));
    const row=interpolate(arm,settle,smooth((t-.22)/.38));
    const body=blend(from,pose(right?mirror(row):row),smooth(t/.155));
    body.bob=mix(from.bob,-.069,strike)-.103*load+.172*rise;
    body.lean=mix(from.lean,.095,strike)+.43*smooth((t-.10)/.19)-.525*smooth((t-.305)/.48);
    body.headPitch=mix(from.headPitch,-.115,load)*(1-rise);
    body.hipRoll*=1-.85*load;
    body.chestRoll*=1-.62*load;
    body.sideLean*=1-.65*load;
    // World-space heel stays over the contact point as the ankle rolls
    // flat. Only lift the front foot again once weight is on the other leg.
    body.feet=from.feet.map((f,j)=>{
      const lead=j===Number(right),sign=j?1:-1;
      const land=lead?strike:smooth(t/.245);
      const angle=lead?.21*(1-smooth((t-plant)/.09)):0;
      const pivot=.074*(Math.cos(angle)-1)-.116*Math.sin(angle);
      const x=lead?mix(.213+Math.min(.205,remaining)+pivot,-.031,draw):-.031;
      const roll=mix(f.roll,angle,land);
      const clearance=lead?.068*Math.sin(Math.PI*draw):.057*Math.sin(Math.PI*land);
      const lift=f.lift*(1-land)+clearance;
      const z=.116*Math.cos(roll)-(roll>0?-.074:.192)*Math.sin(roll)+lift;
      const flex=mix(f.flex,lead?.51:1.16,land)+load*(lead?.87:.31);
      return {...f,x:mix(f.x,x,land),y:mix(f.y,sign*.203,land),roll,lift,z,
        yaw:f.yaw*(1-land),knee:mix(f.knee,sign*.037,land),contact:lift<.002,
        flex:mix(flex,.55,rise)+clearance*4};
    });
    body.wave=(body.feet[1].x-body.feet[0].x)*1.25;
    return body;
  }
  // Match the lead leg to the incoming action before blending. During a
  // cut the actor can look into the bend before their travel direction changes.
  function create(initial,x,y,heading){
    let t=0,action='start',flip=false,body=initial,prior=initial,fade=0;
    let phase=0,entry=heading,px=x,py=y,yaw=heading,raw=takes.start[0];
    let brake,velocity=0,last=[0,0],queued=null,finished=false,leavingPhase=null;
    function start(name,mirrored=false){
      leavingPhase=action==='sprint'?phase+t:null;
      action=name;flip=mirrored;t=0;prior=body;fade=0;entry=yaw;last=[0,0];
      if(name==='sprint'){
        let best=Infinity;
        for(let i=0;i<half*2;i++){
          const cost=mismatch(raw,cycle(i));
          if(cost<best){phase=i;best=cost}
        }
      }
    }
    function request(name){
      if(finished||action==='stop'||name==='cut'&&action==='cut')return;
      if(name==='stop'||queued!=='stop')queued=name;
    }
    function tick(dt){
      if(queued){
        const name=queued;
        queued=null;
        if(name==='stop'){
          brake=brakeEntry(body,action==='sprint'?phase+t:null);
          start(name);
        }else start(name,yaw<.25);
      }
      t+=dt*rate;
      fade+=dt;
      if(action==='stop'){
        const distance=brakeDistance(fade,velocity);
        const step=distance-last[0];
        last[0]=distance;
        px+=step*Math.cos(entry);
        py+=step*Math.sin(entry);
        body=brace(brake,fade,brakeDistance(halt,velocity)-distance);
        finished=fade>=rest;
        return {...body,action,position:[px,py,0],yaw,finished};
      }
      const loop=action==='sprint',clip=takes[action];
      let dx,dy;
      if(loop){
        raw=cycle(phase+t);
        dx=speed*dt;dy=0;
      }else{
        raw=sample(clip,t);
        if(flip)raw=mirror(raw);
        dx=(raw[0]-last[0])*.001;dy=(raw[1]-last[1])*.001;
        last=raw;
      }
      if(dt>0)velocity=Math.min(speed,Math.hypot(dx,dy)/dt);
      px+=dx*Math.cos(entry)-dy*Math.sin(entry);
      py+=dx*Math.sin(entry)+dy*Math.cos(entry);
      yaw=entry+(loop?0:raw[2]*.001);
      // Keep the outgoing leg moving through the overlap, rather than
      // holding a single frame as the next clip steps across it.
      const incoming=pose(raw);
      const duration=action==='start'?.24:action==='cut'?.19:.15;
      if(leavingPhase!==null&&fade<duration)prior=pose(cycle(leavingPhase+fade*rate));
      body=blend(prior,incoming,smooth(fade/duration));
      if(!loop&&t>=clip.length-1)start('sprint');
      return {...body,action,position:[px,py,0],yaw,finished};
    }
    return {tick,request,get action(){return action}};
  }
  // Preserve the step already under load. A field turn is much shorter
  // than the captured arc, so take only its weight transfer, not its feet.
  function corner(s,g){
    const elapsed=s.time/rate;
    const lag=(g.walkYaw??g.facing)-g.facing;
    const lead=Math.atan2(Math.sin(lag),Math.cos(lag));
    const exit=smooth((elapsed-.19)/.29);
    const weight=smooth(elapsed/.115)*(1-exit);
    const sign=s.flip?1:-1;
    s.offset=.55*lead*(1-exit);
    const body=s.pose;
    const row=sample(takes.cut,22+36*smooth(elapsed/.48));
    const bend=pose(s.flip?mirror(row):row);
    body.bob-=weight*(.058+.38*Math.max(0,-bend.bob));
    body.lean-=weight*.09;
    body.hipYaw-=sign*.105*weight;
    body.chestYaw+=sign*.16*weight;
    body.turn=sign*.61*weight;
    body.sideLean+=weight*(bend.sideLean*.35+sign*.077);
    body.chestRoll=mix(body.chestRoll,-sign*.07,weight);
    body.sway+=sign*.052*weight;
    body.feet=body.feet.map((f,j)=>{
      const outside=j===Number(!s.flip);
      const width=outside?.1:.034;
      // Drive the inside knee into the new path once the trailing toe
      // clears the floor. Let the planted leg extend as the hip passes.
      const swing=(s.phase+j*half)%period;
      const drive=outside?0:weight*smooth((swing-18)/6)*(1-smooth((swing-28)/7));
      return {...f,x:f.x+.24*drive,y:f.y+(j?1:-1)*weight*width,
        knee:f.knee+(j?1:-1)*weight*.086,
        flex:f.flex+weight*(outside?.16:.09),
        yaw:f.yaw*(1-weight)+sign*(outside?-.18:.23)*weight};
    });
    if(elapsed>=.48){s.action='sprint';s.offset=0}
  }
  function runningPose(s,g,dt){
    // Shorten stance at speed, keeping the free arm and legs on one clock.
    const cadence=Math.max(.86,Math.min(1.24,.7+g.speed*.071));
    s.phase+=dt*rate*cadence;
    const body=pose(cycle(s.phase));
    body.hipRoll*=.76;
    body.chestYaw*=.72;
    body.sideLean*=.61;
    body.chestRoll*=.72;
    body.feet=body.feet.map((f,j)=>{
      const t=(s.phase+j*half)%period;
      const stance=1-smooth((t-8)/5);
      const approach=smooth((t-period+5)/5);
      if(!stance&&!approach)return f;
      const step=t>half?t-period:t;
      const plant=.322-step*g.speed/(rate*cadence);
      const x=mix(f.x,Math.max(-.57,Math.min(.39,plant)),stance+approach);
      return {...f,x};
    });
    return body;
  }
  // Keep the support boot in the same patch of ground while the hips
  // turn. Use displacement after collision resolution, not input speed.
  function plantFeet(s,g,dt){
    const yaw=g.facing+s.offset*s.blend,c=Math.cos(yaw),sn=Math.sin(yaw);
    const dx=(g.vx||0)*dt,dy=(g.vy||0)*dt;
    s.pose.feet.forEach((f,j)=>{
      const u=(s.phase+j*half)%period;
      if(u>12||s.blend<.9){s.plants[j]=null;return}
      const lock=s.plants[j]??={x:c*f.x-sn*f.y+dx,y:sn*f.x+c*f.y+dy};
      lock.x-=dx;lock.y-=dy;
      const weight=1-smooth((u-7)/5);
      const side=j?1:-1;
      const x=c*lock.x+sn*lock.y,y=side*(c*lock.y-sn*lock.x);
      f.x=mix(f.x,Math.max(-.59,Math.min(.4,x)),weight);
      f.y=mix(f.y,side*Math.min(.32,Math.max(.08,y)),weight);
      f.z-=f.lift*weight;
      f.lift*=1-weight;
      f.contact=f.lift<.012;
    });
    s.pose.wave=(s.pose.feet[1].x-s.pose.feet[0].x)*1.25;
  }
  // The field owns travel, facing and collision. Sample only the pose
  // here so the recovery steps cannot move a player through scenery.
  const players=new WeakMap();
  function field(g,dt,forward,side,run){
    let s=players.get(g);
    if(g.first||g.jump>.01||g.gasBattle?.swarm){
      players.delete(g);
      return;
    }
    const moving=!!(forward||side);
    const direction=g.yaw+Math.atan2(side,forward);
    if(!s){
      if(!run||!moving||g.speed<.5)return;
      s={direction,time:0,phase:0,blend:0,action:'sprint',plants:[null,null]};
      players.set(g,s);
    }
    const delta=Math.atan2(Math.sin(direction-s.direction),Math.cos(direction-s.direction));
    if(!moving&&s.action!=='stop'&&s.blend>.65){
      s.brake=brakeEntry(s.pose,s.action==='sprint'?s.phase:null);
      s.action='stop';s.time=0;
    }else if(moving&&s.action==='stop'){
      players.delete(g);return;
    }else if(moving&&run&&Math.abs(delta)>1.04&&Math.abs(delta)<2.2){
      s.action='cut';s.flip=delta>0;s.time=0;
    }
    if(moving)s.direction=direction;
    const active=s.action==='stop'||run&&moving;
    s.blend=Math.max(0,Math.min(1,s.blend+dt*(active?4:-6)));
    if(!s.blend){players.delete(g);return}
    s.time+=dt*rate;
    if(s.action==='stop'){
      const elapsed=s.time/rate;
      // Ground velocity already decays at 11/s in Planet.walk.
      s.pose=brace(s.brake,elapsed,g.speed/11);
      s.offset*=1-smooth(elapsed/.20);
      s.blend=1-smooth((elapsed-.66)/.31);
      if(!s.blend)players.delete(g);
    }else{
      s.pose=runningPose(s,g,dt);s.offset=0;
      if(s.action==='cut')corner(s,g);
      plantFeet(s,g,dt);
    }
    // A short, frame-rate independent follow-through for a two-handed load.
    s.carryTurn=mix(s.carryTurn||0,s.pose.turn,1-Math.exp(-dt/.108));
    s.pose.carryTurn=s.carryTurn;
  }
  return {create,blend,speed,field,player:g=>players.get(g),cycle:phase=>pose(cycle(phase*half*2))};
})();
