// One stride is the interval between two contacts of the same heel.
// The room camera follows the pelvis. Fabric sees the actual travelled path.
const SloStride=(()=>{
  const tau=Math.PI*2;
  const clamp=x=>Math.min(1,Math.max(0,x));
  const smooth=x=>clamp(x)**2*(3-2*clamp(x));
  const mix=(a,b,t)=>a+(b-a)*t;
  const period=run=>mix(132,91,run)/120;
  const speed=run=>mix(1.17,2.57,run);
  // Cyclic cubic interpolation. Each frame stores the pelvis and torso,
  // followed by separate eleven-channel left/right limb tracks.
  function sample(table,phase){
    const n=table.length,frame=phase*n,lo=Math.floor(frame),u=frame-lo;
    const a=table[(lo+n-1)%n],b=table[lo%n],c=table[(lo+1)%n],d=table[(lo+2)%n];
    return b.map((v,i)=>(v+.5*u*(c[i]-a[i]+u*(2*a[i]-5*v+4*c[i]-d[i]+u*(3*(v-c[i])+d[i]-a[i]))))*.001);
  }
  function leg(row,sign,t,run,bob){
    const j=sign<0?8:19,stance=run?.345:.608;
    const length=period(run)*speed(run);
    const u=clamp((t-stance)/(1-stance));
    // Remap the actor's flexible shoe to rigid boots. The tread is flat
    // in mid-stance, with separate rear and front pivots for heel/toe roll.
    const rawPitch=row[j+3]+.26;
    const strike=run?.125:.226;
    const plant=strike*(1-smooth(t/.12))-(run?.88:.87)*smooth((t-(stance-.108))/.211);
    const roll=mix(mix(plant,rawPitch*.90,smooth((t-stance)/.125)),strike,smooth((u-.76)/.24));
    const pivot=roll>0?-.074:.192;
    const correction=pivot*(1-Math.cos(roll))-.116*Math.sin(roll);
    const start=run?.171:.322;
    const trailing=start-length*t+correction,leading=trailing+length;
    // Use the measured ankle path while airborne, locking to the distance
    // travelled while the heel or toe supports the character.
    const x=mix(mix(trailing,row[j],smooth((t-stance+.015)/.13)),leading,smooth((u-.77)/.23));
    const sole=.116*Math.cos(roll)-pivot*Math.sin(roll);
    const clearance=row[j+2]+(run?1.002:1.014)+bob-sole;
    const lift=(Math.max(0,clearance)+.008)*smooth(u/.18)*smooth((1-u)/.17);
    return {x,y:row[j+1]+sign*.069,roll,lift,contact:t<stance,
      knee:row[j+4],flex:row[j+5],upper:row[j+6],lower:row[j+7],
      elbow:row[j+8],wrist:row[j+9],hand:row[j+10]};
  }
  function pose(phase,gait,run,brake=0,turn=0){
    const walk=sample(SloGaits.walk,phase),jog=sample(SloGaits.run,phase);
    const channel=k=>mix(walk[k],jog[k],run)*gait;
    const bob=channel(1);
    const feet=[-1,1].map(sign=>{
      const t=(phase+(sign<0?.5:0))%1;
      const a=leg(walk,sign,t,0,walk[1]),b=leg(jog,sign,t,1,jog[1]);
      const v=k=>mix(a[k],b[k],run);
      const roll=v('roll')*gait,lift=v('lift')*gait;
      return {x:mix(-.031,v('x'),gait),y:mix(sign*.203,v('y'),gait),roll,lift,
        z:.116*Math.cos(roll)-(roll>0?-.074:.192)*Math.sin(roll)+lift,contact:lift<.001,
        knee:v('knee'),flex:v('flex'),upper:v('upper'),lower:v('lower'),
        elbow:v('elbow'),wrist:v('wrist'),hand:v('hand')};
    });
    const wave=(feet[1].x-feet[0].x)*1.49;
    return {wave,bob,run,gait,turn,brake,phase,feet,arms:feet,
      hipYaw:channel(2)*.91,chestYaw:channel(3)+.095*wave,hipRoll:channel(4),chestRoll:channel(5),
      lean:(.056+.118*run)*gait+.81*channel(6)+.18*brake,headPitch:channel(7),
      sway:1.34*channel(0)+.016*gait*Math.sin(phase*tau-.14)+turn*.044};
  }
  function foot(phase,sign,run,weight){return pose(phase,weight,run).feet[sign>0?1:0]}
  function create(){
    let phase=.27,gait=0,run=0,x=0,y=0,yaw=0,corner=0,turnTime=1,stopTime=1,startSpeed=0;
    let stopFeet,turnSign=1;
    let state=pose(phase,gait,run),fast=null,recovery=null,recoverTime=0;
    function stop(){
      if(fast){fast.request('stop');return}
      if(gait<.01||stopTime<.7)return;
      startSpeed=speed(run)*gait;
      stopFeet=state.feet;
      stopTime=0;
    }
    function turn(){
      if(fast){fast.request('cut');return}
      if(turnTime<1)return;
      corner=yaw;turnSign=yaw>.1?-1:1;turnTime=0;
    }
    function tick(dt,mode){
      if(mode===3&&(!fast||fast.action==='stop')){
        fast=SloSprint.create(state,x,y,yaw);recovery=null;
      }
      if(fast){
        if(mode===0)fast.request('stop');
        state=fast.tick(dt);
        [x,y]=state.position;yaw=state.yaw;
        if(!state.finished&&(mode===3||mode===0))return state;
        recovery=state;recoverTime=0;fast=null;
        stopTime=turnTime=1;gait=mode?1:0;run=mode===2?1:0;
        phase=state.feet[1].x>state.feet[0].x?0:.5;
      }
      const fit=(a,b,rate)=>mix(a,b,1-Math.exp(-dt*rate));
      if(mode)stopTime=1;
      else if(stopTime===1&&gait>.01)stop();
      const prev=turnTime;
      turnTime=clamp(turnTime+dt/.51);
      const angle=corner+turnSign*Math.PI*.5*smooth(turnTime);
      if(prev<1)yaw=angle;
      const side=turnSign*Math.sin(Math.PI*turnTime)*gait;
      const advance=v=>{x+=v*Math.cos(yaw);y+=v*Math.sin(yaw)};
      if(stopTime<1){
        // Front boot catches the body. A second, shorter step recovers balance.
        const elapsed=stopTime;
        stopTime=Math.min(1,stopTime+dt);
        const t=stopTime;
        const distance=t=>startSpeed*(Math.min(.15,t)-Math.min(.15,t)**2/.30);
        advance(distance(t)-distance(elapsed));
        const brake=smooth(t/.127)*(1-smooth((t-.16)/.38))*clamp(startSpeed/2.57);
        gait*=Math.exp(-dt*7.5);run*=Math.exp(-dt*6);
        if(t===1){gait=0;run=0}
        state=pose(phase,gait,run,brake,side);
        const front=stopFeet[0].x>stopFeet[1].x?0:1;
        state.feet=stopFeet.map((f,j)=>{
          const lead=j===front,s=j?1:-1;
          const land=smooth((t-(lead?0:.055))/(lead?.13:.30));
          const reset=lead?smooth((t-.33)/.36):smooth((t-.08)/.31);
          const lift=Math.sin(Math.PI*(lead?reset:land))**2*(lead?.047:.096);
          const reach=lead?Math.max(.08,f.x-distance(.15)):-.154;
          const catchX=f.x-distance(t);
          return {
            x:mix(mix(catchX,reach,land),-.031,reset),
            y:mix(f.y,s*.203,lead?reset:land),roll:f.roll*(1-land),
            z:mix(f.z,.116,land)+lift,lift:lift+f.lift*(1-land),contact:land===1&&lift<.002
          };
        });
      }else{
        gait=fit(gait,mode?1:0,mode?7.5:7);
        run=fit(run,mode===2?1:0,5.1);
        phase=(phase+dt*gait/period(run))%1;
        advance(dt*speed(run)*gait);
        state=pose(phase,gait,run,0,side);
      }
      if(recovery){
        recoverTime+=dt;
        state=SloSprint.blend(recovery,state,smooth(recoverTime/.32));
        if(recoverTime>=.32)recovery=null;
      }
      return {...state,yaw,position:[x,y,0]};
    }
    return {tick,turn,stop};
  }
  return {create,pose,foot,period,speed};
})();
