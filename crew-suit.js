// Field crew: suit patterns in metres. X forward, Y across, Z above the sole.
// Crew share hand anchors and the combat clock. Their body shapes and gait differ.
const CrewSuit=(()=>{
  const {sin,cos,PI,hypot,abs,min,max}=Math,T=PI*2;
  const fabric=8,draped=8.2,quilt=8.35,ceramic=8.6,metal=8.7,rubber=8.8,glass=8.9;
  const ink=[30,32,42],graphite=[61,66,77],brass=[224,159,75],rim=[205,207,193],cream=[246,228,194];
  // hip height offset, hip breadth, chest breadth, arm radius, boot width,
  // stride length, step height, spine pitch, lateral transfer and two suit dyes.
  const patterns={
    rush:   [.024,.178,.198,.082,.084,2.92,1.25,.18,.024,[196,62,31],[249,212,179]],
    gun:    [.135,.165,.204,.078,.078,3.14,.76,-.09,.011,[45,44,51],[221,145,48]],
    bot:    [-.146,.24,.245,.116,.134,2.03,.95,.015,.060,[46,110,175],[242,216,168]],
    matter: [.08,.19,.238,.098,.096,2.66,.94,-.04,.025,[48,94,98],[178,226,211]],
    well:   [.155,.15,.172,.081,.069,3.28,.48,-.13,.014,[71,39,101],[176,117,214]],
    life:   [-.098,.25,.255,.133,.111,2.22,.78,-.034,.048,[246,224,181],[122,150,73]],
    wall:   [.095,.285,.361,.16,.159,2.79,.62,.04,.065,[71,66,59],[243,145,27]],
    time:   [.041,.156,.177,.071,.073,2.56,1.42,-.065,.037,[112,44,89],[246,144,187]]
  };
  const unit=v=>{const l=hypot(...v)||1;return v.map(x=>x/l)};
  const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const lerp=(a,b,u)=>a.map((v,i)=>v+(b[i]-v)*u);
  const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)};
  const mix=(a,b,u)=>a+(b-a)*u;
  const wrap=a=>Math.atan2(sin(a),cos(a));
  // Relative visual load, independent of attack rate, damage and movement speed.
  const loads={baton:.04,moon:.32,coil:.48,gravity:1,
    hush:.12,prism:.21,pulse:.32,lance:.56,heavy:.68,scatter:.78,echo:.85,nova:.91};
  // Local carry poses for the eight suit proportions. Hammer: heading, pitch,
  // drop below collar, lateral bias. Baton: pitch, reach, drop. Ranged:
  // heading and pitch corrections on top of the captured running cycle.
  const carries={
    rush:   {brace:.08, twist:-.16,give:1.03, hammer:[-.71, .16,.216,.046],baton:[-.56,.24,.267],ranged:[ .13,-.21]},
    gun:    {brace:.02, twist: .11,give: .88, hammer:[-1.39,-.16,.146,.008],baton:[-.14,.10,.345],ranged:[ .16, .15]},
    bot:    {brace:.06, twist: .17,give: .72, hammer:[-1.06,.29,.163,-.02],baton:[ .05,.23,.197],ranged:[-.23, .09]},
    matter: {brace:.04, twist:-.09,give: .90, hammer:[-.86,-.12,.253,.058],baton:[-.68,.07,.302],ranged:[-.06,-.14]},
    well:   {brace:.01, twist:-.19,give:1.14, hammer:[-.64, .39,.24,.038],baton:[-.44,.18,.405],ranged:[-.25, .13]},
    life:   {brace:.07, twist: .08,give: .82, hammer:[-1.18,.07,.134,.042],baton:[-.22,.25,.224],ranged:[-.12,-.08]},
    wall:   {brace:.03, twist: .21,give: .62, hammer:[-1.11,-.225,.236,-.03],baton:[-.61,.13,.369],ranged:[-.32,-.19]},
    time:   {brace:.09, twist:-.13,give:1.19, hammer:[-.96,.34,.191,.012],baton:[ .01,.08,.306],ranged:[ .06,-.05]}
  };
  // Motion from the relay baton and the padded two-handed staff. The actor
  // and game share a footfall phase, not a frame rate or a stride length.
  function meleeRun(s,k){
    if(typeof SloMeleeRuns==='undefined'||!s.run)return null;
    const id=k.meleeId||(k.coil?'coil':'baton');
    if(id!=='baton'&&id!=='gravity')return null;
    const clip=SloMeleeRuns[id],p=s.phase*clip.length,i=Math.floor(p);
    const a=clip[i],b=clip[(i+1)%clip.length];
    const t=a.map((v,j)=>mix(v,b[j],p-i)*.001);
    const heavy=id==='gravity';
    const amount=smooth(s.run)*s.move*(1-smooth((s.stop?.time||0)/.21));
    const reach=heavy?.55*t[6]+.45*t[11]:.56*t[6]-.44*t[11];
    return {melee:true,id,amount,reach,fold:-t[7],bob:.023*t[3],
      knee:t[4],hip:t[5],yaw:(heavy?.107:.135)*t[0],roll:.044*t[1],lean:.035*t[2],
      side:t[8],angle:t[9],elbow:t[10],off:t[11],wrist:t[12],lift:-t[13]};
  }
  function equipmentLoad(k){
    if(k?.tool===0)return loads[k.meleeId||(k.coil?'coil':'baton')]??loads.baton;
    if(k?.tool!==1)return 0;
    return loads[k.echo?'echo':k.heavySelected?'heavy':k.ranged]??loads.pulse;
  }
  // Carry inertia is integrated once per physics tick. The torso responds
  // to the footfall first, then the forearms take the suspended load.
  function followLoad(s,dt,deltaSpeed){
    const a=s.arms,w=s.mass;
    const load=s.load??={press:0,pressRate:0,reach:0,reachRate:0,turn:0,turnRate:0,drop:0,dropRate:0,rock:0,rockRate:0};
    function spring(key,rate,target,hz,damping){
      const x=load[key]-target,v=load[rate],decay=hz*damping;
      const freq=Math.sqrt(hz*hz-decay*decay),phase=freq*dt;
      const p=Math.exp(-decay*dt),c=cos(phase),q=sin(phase)/freq;
      load[key]=target+p*(x*c+(v+decay*x)*q);
      load[rate]=p*(v*c-(decay*v+hz*hz*x)*q);
    }
    // A loss of speed carries the hands forward. Acceleration pulls them
    // back, with less travel because the arms are already bent.
    load.reachRate-=deltaSpeed*(deltaSpeed>0?.52:1.76)*w;
    spring('reach','reachRate',0,24-13*w,.74);
    spring('press','pressRate',a.load+.35*a.bend,40-19*w,.68);
    spring('turn','turnRate',s.bank,29-17*w,.81);
    // Two delayed responses, one vertical and one alternating with support.
    // A large suit absorbs more at the shoulder and settles sooner.
    const give=carries[s.id].give;
    spring('drop','dropRate',a.load,32-15*w*give,.57);
    spring('rock','rockRate',a.roll,26-10*w*give,.68);
    // Load passes through the planted leg before the shoulder and the grip.
    // Resolve braking in body space so a sideways stop loads the outside hip.
    const torque=w*(.35+.65*s.lever);
    const support=Math.min(1,s.move+s.brake);
    const direction=(s.stop?.dir??s.travel)-s.bearing;
    const brace=s.brake*(.44+.56*torque);
    const weight=torque*support;
    load.sink??=0;load.sinkRate??=0;
    load.bias??=0;load.biasRate??=0;
    load.check??=0;load.checkRate??=0;
    spring('sink','sinkRate',weight*(.36+.64*a.load)+brace,35-9*w,.79);
    spring('bias','biasRate',weight*(s.hand+.55*a.roll)+brace*sin(direction),27-8*w,.84);
    spring('check','checkRate',brace*cos(direction)+.56*load.reach,24-10*torque,.76);
    load.torque=torque;
    load.mass=w;
  }
  // A damped response in stride space. The two gloves share one transform
  // while the collarbones and elbow poles follow the captured arms separately.
  function followArms(s,dt){
    const take=SloSprint.cycle((s.phase+.047)%1);
    const [left,right]=take.arms;
    const track=s.track,w=(track?.amount||0)*(1-s.ready);
    const drive=mix(s.move*(right.upperVec[0]-left.upperVec[0]),track?.reach??0,w);
    const fold=mix(s.move*(right.foreVec[2]-left.foreVec[2])*.65,track?.fold??0,w);
    const bob=mix(take.bob,track?.bob??0,w);
    const motion=s.arms??={swing:0,rate:0,lift:0,speed:0,turn:0,spin:0};
    const weight=patterns[s.id][3];
    const frequency=36-66*weight-13*s.mass;
    // Exact critically damped spring for a constant target during this tick.
    function follow(key,velocity,target,hz){
      const error=motion[key]-target,v=motion[velocity]+hz*error;
      const decay=Math.exp(-hz*dt);
      motion[key]=target+(error+dt*v)*decay;
      motion[velocity]=(motion[velocity]-hz*dt*v)*decay;
    }
    follow('swing','rate',drive*.62+fold*.38,frequency);
    follow('turn','spin',s.bank,frequency*.76);
    follow('lift','speed',bob*s.move-.052*s.brake-.024*s.pitch,frequency*1.26);
    motion.drive=drive;
    motion.fold=fold;
    motion.compression=motion.lift-bob*s.move+.052*s.brake+.024*s.pitch;
  }
  // Transfer load on actual ground contact. Each boot can have a different
  // landing time, including the staggered final step when braking.
  function impactResponse(s,dt,airborne){
    const motion=s.arms;
    let load=0,roll=0,bend=0,catchUp=0;
    for(let i=0;i<2;i++){
      const foot=s.feet[i],side=i?1:-1;
      if(airborne)foot.contactAge=undefined;
      else if(foot.strike){
        foot.contactAge=foot.strike.age;
        foot.force=foot.strike.strength;
      }else if(foot.contactAge!=null)foot.contactAge+=dt;
      if(foot.contactAge==null||foot.contactAge>.34)continue;
      // Fast compression, slower recovery and one small rebound. Delays are
      // in simulation seconds, not render frames.
      const pulse=(delay,frequency)=>{
        const t=max(0,foot.contactAge-delay);
        return foot.force*1.91*Math.exp(-frequency*.51*t)*sin(frequency*t);
      };
      const shoulder=pulse(0,23);
      load+=shoulder;
      roll+=side*shoulder;
      bend+=pulse(.031,21);
      catchUp+=pulse(.055,19);
    }
    motion.load=load;
    motion.roll=roll;
    motion.bend=bend;
    motion.catchUp=catchUp;
  }
  // Turn on the supporting boot. A small change of aim need not shuffle
  // both feet. Once committed, step around the pelvis rather than through it.
  function pivotStep(s,facing,width,dt){
    const error=i=>wrap(facing-(s.feet[i].angle-(i?1:-1)*.14));
    if(!s.pivot){
      const e0=error(0),e1=error(1);
      if(max(abs(e0),abs(e1))<.14)return;
      const i=abs(abs(e0)-abs(e1))<.045?Number(e0>0):Number(abs(e1)>abs(e0));
      s.pivot={i,time:0,from:s.feet[i].angle};
    }
    const step=s.pivot,i=step.i,sign=i?1:-1,f=s.feet[i];
    const t=min(1,(step.time+=dt)/.145),u=smooth(t),lift=sin(PI*t);
    const start=step.from-sign*.14;
    const travel=wrap(facing-start);
    const a=start+travel*u;
    const d=-.04-sign*.112,l=sign*(width+.035*lift);
    f.x=s.x+cos(a)*d-sin(a)*l;
    f.y=s.y+sin(a)*d+cos(a)*l;
    f.angle=a+sign*.14;
    f.lift=.075*lift;f.roll=-.16*lift;
    s.transfer=-sign*lift;
    if(t>=1){
      f.strike={age:0,strength:min(.55,abs(travel)*.45)};
      s.pivot=null;
    }
  }
  // Sample each swing in the original capture's time domain. The controller
  // chooses the landing location, so planted feet stay fixed at any speed.
  function sideSample(take,t){
    const last=take.samples.length-1,pos=t*last,i=Math.floor(pos);
    const a=take.samples[i],b=take.samples[min(last,i+1)];
    const [travel,arc,height,roll,toe,sway,fore,bob,hip,chest,tilt,shoulders,lean,bank,left,right]=
      a.map((x,j)=>mix(x,b[j],pos-i)*.0001);
    return {travel,arc,height,roll,toe,sway,fore,bob,hip,chest,tilt,shoulders,lean,bank,left,right};
  }
  // A lateral step opens the stance, then gathers the other boot. Use
  // distance under the supporting leg, not the forward sprint's flight phase.
  function sideStep(s,dx,dy,facing,hips,rise,boot,dt){
    const c=cos(facing),sn=sin(facing);
    const across=dy*c-dx*sn,along=dx*c+dy*sn;
    const moving=abs(across)>.06*dt;
    const speed=abs(across)/dt;
    const dir=moving?Math.sign(across):s.shuffle?.dir||1;
    const inside=max(.092,boot*.91),width=hips+.055;
    const reach=mix(.44,1.17+rise*.38,smooth(speed/2.87));
    if(!s.feet.length){
      for(const sign of [-1,1]){
        const f=-.04-sign*.112,l=sign*width;
        s.feet.push({x:s.x-dx+c*f-sn*l,y:s.y-dy+sn*f+c*l,angle:facing+sign*.14,lift:0,roll:0});
      }
    }
    // Start by pushing off the trailing foot. Retain any existing contact
    // on entry, including when changing direction during a shot.
    const q=s.shuffle??={support:s.feet[0].lock?0:s.feet[1].lock?1:Number(dir<0),dir};
    const takes=dir>0?SloSideTakes.right:SloSideTakes.left;
    if(!q.from||dir!==q.dir){
      const leading=q.support!==Number(dir>0);
      const cycle=q.dir===dir&&q.take!=null?(q.take+1)%4:0;
      q.take=cycle-cycle%2+Number(!leading);
      q.dir=dir;
      const anchor=s.feet[q.support];
      const offset=(anchor.y-s.y+dy)*c-(anchor.x-s.x+dx)*sn;
      // Preserve each pair's measured opening/gathering time ratio. Land
      // the leading foot far enough ahead to support the following step.
      const clip=takes[q.take],other=takes[q.take^1];
      const frames=clip.end-clip.start;
      const cycleSpan=(clip.stride+other.stride)*.5*reach;
      const length=cycleSpan*frames/(frames+other.end-other.start);
      q.span=cycleSpan-length;
      const available=offset*dir-(leading?-inside-length:inside);
      q.distance=max(.13,min(length,available));
      q.progress=0;
      q.from={...s.feet[1-q.support]};
    }
    const stance=s.feet[q.support],i=1-q.support,sign=i?1:-1;
    const f=s.feet[i],out=sign===dir;
    stance.lock=true;stance.strike=null;stance.lift=stance.roll=0;
    const lower=s.stop||!moving;
    const rate=lower?max(abs(across)/q.distance,dt*7.5):abs(across)/q.distance;
    const t=q.progress=min(1,q.progress+rate);
    const m=sideSample(takes[q.take],t),u=m.travel;
    // Low-pass the upper body across interruptions and loop seams only.
    const blend=1-Math.exp(-dt*39);
    const body=s.sidePose??={};
    for(const key of ['sway','fore','bob','hip','chest','tilt','shoulders','lean','bank','left','right'])
      body[key]=mix(body[key]??m[key],m[key],blend);
    const d=-.035-sign*.082+max(-.19,min(.19,along/dt*.055));
    const l=sign*(inside+(out?q.span:0));
    const a=facing+sign*.12+dir*.11+.26*m.toe;
    const stop=s.stop;
    const endX=stop?stop.x+c*(-.04-sign*.112)-sn*sign*width:s.x+c*d-sn*l;
    const endY=stop?stop.y+sn*(-.04-sign*.112)+c*sign*width:s.y+sn*d+c*l;
    // Include body travel in the swing, with zero world velocity at touchdown.
    const lead=u*(1-t)/max(rate,.001);
    const forwardReach=max(-.16,min(.16,along*lead));
    f.x=mix(q.from.x,endX,u)+(stop?0:c*forwardReach-sn*across*lead)+c*m.arc;
    f.y=mix(q.from.y,endY,u)+(stop?0:sn*forwardReach+c*across*lead)+sn*m.arc;
    f.angle=q.from.angle+wrap((stop?facing+sign*.14:a)-q.from.angle)*u;
    const lift=m.height*(lower?.68:1);
    f.lift=min(.069,q.from.lift*(1-u)+lift);
    f.roll=q.from.roll*(1-u)+m.roll*.52;
    f.lock=false;f.strike=null;
    s.transfer=max(-1,min(1,body.sway*9));
    q.spread=abs((f.y-stance.y)*c-(f.x-stance.x)*sn);
    if(t>=1){
      f.lift=f.roll=0;f.lock=true;
      f.strike={age:0,strength:min(.69,.11+speed*.085)};
      q.support=i;q.from=null;
      if(stop)q.landed=(q.landed||0)+1;
    }
  }
  // Stance changes are steps in world space. A weapon lunge changes the
  // collision root even when g.speed is zero. Never attach both boots to it.
  // Each entry is [leg, lift, land, fore/aft landing in the attack frame].
  // Off-hand cuts step through with the opposite leg. Settle the second
  // foot before the link, never animate both boots back to a neutral pose.
  function steps(id,a,lead,split){
    const d=a.distance,h=id==='rush'?.31:CrewStroke.set[id].contacts[0];
    if(a.turn){
      const end=h+.075;
      return [[1,0,end*.31,d*.26,-1.35],[-1,end*.31,end*.63,d*.64,-3.72],
        [1,end*.63,end+.083,d+split*.73],[-1,end+.083,.965,d-split]];
    }
    if(id==='gun'&&!a.stage)return [[1,.018,.32,.449],[-1,.569,.731,-.71],[1,.731,.89,-.66],[-1,.89,.996,-1.15]];
    const front=a.stage%2&&!a.last?-lead:lead;
    const land=id==='rush'?.285:h*.73,close=a.last?.82:a.link-.013;
    const order=[[front,0,land,d+split+.058],[-front,land,close,d-split]];
    if(id==='gun'&&a.last)return [[front,.01,land,d+split],[-front,.5,.747,-.24],[front,.747,.95,.226]];
    return order;
  }
  function meleeFeet(b,s,previous,dt,side,input){
    const {g,kit:k,swarm}=b;
    if(!swarm.personal||typeof PropTakes==='undefined'||k.tool!==0||side||g.airborne||
       (s.speed>1.25&&(input.forward||input.side))||(s.speed>3.1&&!swarm.sweep)||swarm.crew.active){
      s.footwork=null;return;
    }
    const fx=k.fx?.tool===0?k.fx:null;
    // Hit stop belongs to the weapon. Don't freeze or accelerate a foot in flight.
    const t=fx?.retimed?PersonalArms.progress(s.id,1-fx.life/fx.duration,fx):PersonalRig.phase(fx,b.time);
    const action=PersonalRig.stroke(s.id,t,fx),stance=action.stroke;
    if(!stance?.lead)return;
    const {lead,split,width,toe}=stance,c=cos(g.facing),sn=sin(g.facing);
    const attack=swarm.sweep,offset=attack?.offset||0;
    const plan=s.footwork??={feet:(previous??s.feet).map(f=>({...f})),fx:null};
    s.stop=null;s.pivot=null;
    const start=fx&&plan.fx!==fx;
    if(start){
      plan.order=attack?.name?steps(s.id,attack,lead,split):[
        [lead,.024,CrewStroke.set[s.id].contacts[0]*.78,split+stance.step*.74],
        [lead,CrewStroke.set[s.id].contacts[0]+.12,.894,split-.035]
      ];
      // A moving attack can enter at any phase. Start from the actual
      // airborne boot, never replay an already expired plant in one tick.
      if(previous&&attack?.name&&(t>0||previous.some(f=>f.lift>.035))){
        const [left,right]=previous;
        const swing=left.lift>right.lift?-1:1;
        const support=plan.feet[swing===1?0:1];
        if(support.lift<.035)support.lift=0;
        const stop=Math.min(.31,s.speed*.072)*cos((g.walkYaw??g.facing)-g.facing);
        const end=attack.link>t+.14?attack.link:1;
        const at=Math.min(end,t+.17+(end-t)*.14);
        const reach=attack.distance+stop;
        plan.order=[];
        if(end-t>.105){
          plan.order.push([swing,t,at,reach+(swing===lead?split:-split)]);
          if(end-at>.105)plan.order.push([-swing,at,end,reach+(swing===lead?-split:split)]);
        }
      }
      // A buffered follow-up can arrive while the previous toe is still
      // landing. Don't lift its partner until the weight transfer is done.
      const first=plan.order[0];
      if(first&&fx.from&&!previous){
        const other=plan.feet[first[0]===1?0:1];
        if(other.lift>.001)first[1]=Math.min(first[2]*.48,other.lift*1.28);
      }
      plan.index=0;plan.arc=null;
    }
    plan.fx=fx;
    const goal=(sign,x)=>{
      const y=sign*max(width,patterns[s.id][4]+.044);
      return {x:s.x+c*x-sn*y,y:s.y+sn*x+c*y,angle:g.facing+sign*(sign===lead?.082:toe)};
    };
    const home=i=>goal(i?1:-1,-.035+((i?1:-1)===lead?split:-split));
    const feet=plan.feet;
    const error=i=>{
      const f=feet[i],p=home(i);
      return hypot(f.x-p.x,f.y-p.y)+.23*abs(wrap(f.angle-p.angle))+.7*f.lift;
    };
    const begin=(i,to)=>{plan.arc={i,from:{...feet[i]},to,time:0}};

    if(fx){
      const beat=plan.order[plan.index];
      if(beat&&t>=beat[1]&&!plan.arc){
        const [sign,,,x]=beat;
        const to=goal(sign,x-offset);
        if(beat[4]!=null){
          const a=g.facing+beat[4],y=sign*width;
          to.x=s.x+c*(x-offset)-sin(a)*y;
          to.y=s.y+sn*(x-offset)+cos(a)*y;
          to.angle=a;
        }
        begin(sign===1?1:0,to);
        plan.arc.beat=beat;
      }
    }else{
      if(plan.arc?.beat)plan.arc=null;
      if(!plan.arc&&max(error(0),error(1))>.034){
        // Finish the airborne stride first. The nearer boot may be the one
        // still in flight as the other one brakes on the ground.
        const i=max(feet[0].lift,feet[1].lift)>.025
          ?Number(feet[1].lift>feet[0].lift):Number(error(1)>error(0));
        begin(i,home(i));
      }
    }
    const arc=plan.arc;
    for(const f of feet){
      f.strike=null;
      f.lift=max(0,f.lift-2.15*dt);
      f.roll=f.lift?f.roll*.68:0;
      f.lock=f.lift===0;
    }
    if(arc){
      const {i,from,to,beat}=arc,f=feet[i];
      arc.time+=dt;
      const length=hypot(to.x-from.x,to.y-from.y);
      // A braking boot already over its target needs only to settle.
      // Spending a full stride here leaves the opposite leg too far behind.
      const settle=from.lift>.025?max(.06,from.lift/1.42,min(.154,.05+.42*length)):.154;
      const u=beat?min(1,(t-beat[1])/(beat[2]-beat[1])):min(1,arc.time/settle);
      const leg=action.take?.legs[i];
      const flight=sin(PI*u);
      const blend=smooth(u+.105*flight*(leg?.swing||0));
      // A late brake can leave the next boot a full stride behind. Plant
      // short instead of snapping it to an unreachable target in one tick.
      const dx=mix(from.x,to.x,blend)-f.x,dy=mix(from.y,to.y,blend)-f.y;
      const reach=min(1,14.2*dt/max(.00001,hypot(dx,dy)));
      f.x+=dx*reach;f.y+=dy*reach;
      f.angle=from.angle+wrap(to.angle-from.angle)*blend;
      // The other boot may still be landing at the exact link tick.
      f.lock=u===0&&from.lift===0;
      const height=max(.036,min(.15,.035+.105*length+.23*(leg?.lift||0)));
      f.lift=(1-blend)*from.lift+flight*max(0,height-from.lift*.74);
      f.roll=from.roll*(1-blend)+flight*(-.31+.51*u-.54*(leg?.pitch||0))*min(1,length*4);
      if(u>=1){
        f.lock=true;f.lift=f.roll=0;f.strike={age:0,strength:min(.71,length)};
        if(beat)plan.index++;
        plan.arc=null;
      }
    }
    // Let the back heel rise around its toe, while the other leg is braced.
    const rear=feet[lead===1?0:1];
    if(rear.lock)rear.roll=-(action.heel||0);
    if(fx?.turn){
      for(const f of feet)if(f.lock){
        f.angle+=wrap(fx.yaw-f.angle)*min(1,22*dt);
        f.roll=-.26*sin(PI*t);
      }
    }
    for(let i=0;i<2;i++){
      const f=feet[i];
      f.pole=(action.take?.legs[i].pole||0)*(action.take?.weight||0)*.65;
      Object.assign(s.feet[i],f,{ax:f.x,ay:f.y,release:0,exitX:f.x,exitY:f.y});
    }
  }
  // Advance on physics ticks only. Boot anchors are in map coordinates so that
  // collision response and turning the camera cannot drag a support foot.
  // Scripted travel is resolved after walk input. Plant the advancing boot
  // on the new ground instead of pinning both soles at the point of cast.
  function driveFeet(b,s,cast){
    const t=b.time-cast.start,signDash=cast.id==='rush',a=cast.yaw;
    const c=cos(a),sn=sin(a),d=cast.traveled,scale=1+.05*cast.level;
    const pulse=signDash?smooth((t-.07)/.25)-smooth((t-.43)/.29):0;
    const land=signDash?smooth((t-.72)/.23):smooth((t-1.04)/.22);
    s.stop=s.pivot=s.footwork=null;
    for(let i=0;i<2;i++){
      const f=s.feet[i],sign=i?1:-1;
      const p=(d/(1.31*scale)+.25+i*.5)%1;
      const swing=signDash?sin(PI*pulse)*max(0,(t<.41?-sign:sign)):max(0,-sin(2*PI*p));
      const stride=signDash?sign*(.35-.74*pulse):p<.5?.3275-1.31*p:-.3275+.655*smooth((p-.5)*2);
      const x=mix(stride,sign*.21,land)-.04,y=sign*(signDash?.166:.225);
      f.x=s.x+c*x-sn*y;f.y=s.y+sn*x+c*y;
      f.lift=(signDash?.16:.12)*swing*(1-land);
      f.angle=a+sign*.12;f.roll=-f.lift*1.3;f.lock=false;f.strike=null;
      f.exitX=f.x;f.exitY=f.y;f.release=0;
    }
  }
  function advance(b,previous,dt,input){
    const g=b.g,id=b.swarm?.crew?.major;
    if(!patterns[id]||!dt||typeof SloSprint==='undefined')return;
    const [rise,hips,,,boot,length,lift]=patterns[id];
    const {x,y}=b.p,dx=x-previous.x,dy=y-previous.y;
    const speed=min(g.speed||0,hypot(dx,dy)/dt,8);
    let state=g.crewStep;
    if(!state||state.id!==id||hypot(previous.x-state.x,previous.y-state.y)>.5){
      state=g.crewStep={id,x,y,phase:.07,move:0,run:0,bank:0,
        brake:0,speed:0,feet:[],pitch:0};
    }
    const previousFeet=b.swarm.personal&&b.kit.tool===0&&!state.footwork&&state.feet.length===2
      ?state.feet.map(f=>({...f})):null;
    const s=state,follow=rate=>1-Math.exp(-dt*rate);
    const dir=speed>.2?Math.atan2(dy,dx):g.facing;
    if(input.forward||input.side){
      if(s.stop&&s.shuffle){s.shuffle.landed=0;s.shuffle.from=null}
      s.stop=null;
    }
    else if((s.speed>2.7||s.shuffle)&&!s.stop&&s.feet.length){
      // Predict only where to brace. Keep the avatar on the collision path.
      const coast=1/Math.expm1(11*dt);
      // Replan the remaining swing from the current foot, not its old push-off.
      if(s.shuffle)s.shuffle.from=null;
      const [a,d]=s.feet;
      const lead=(a.x-d.x)*cos(dir)+(a.y-d.y)*sin(dir)>0?0:1;
      s.stop={time:0,force:min(1,s.speed/7),lead,dir,x:x+dx*coast,y:y+dy*coast,from:s.feet.map(f=>({...f}))};
    }
    if(s.stop)s.stop.time+=dt;
    // Travel is independent of facing when backing up, strafing or
    // braking into a reversal. Never steer the pelvis toward the rear foot.
    const turn=wrap(g.facing-(s.bearing??g.facing));
    s.bearing=g.facing;
    const open=.32*sin(dir-g.facing)*min(1,speed/3);
    const lag=wrap((s.stance??g.facing)-g.facing);
    s.stance=g.facing+max(-.53,min(.53,mix(lag,open,follow(15))));
    s.bank=mix(s.bank,max(-1,min(1,turn/(dt*6)))*min(1,speed/4),follow(13));
    const deltaSpeed=speed-s.speed,accel=deltaSpeed/dt;
    const personal=b.swarm.personal&&typeof PersonalArms!=='undefined'?
      PersonalArms.handling[id]?.[b.kit.tool]:null;
    const mass=personal?.mass??equipmentLoad(b.kit);
    const lever=personal?.lever??mass,offset=personal?.side??0;
    s.lever=mix(s.lever??lever,lever,follow(16));
    s.hand=mix(s.hand??offset,offset,follow(16));
    s.travel=dir;
    // Never rewrite gameplay equipment to select animation clips.
    const gaitKit=personal?personal.clip?
      {tool:b.kit.tool,meleeId:personal.clip,ranged:personal.clip,fx:b.kit.fx}:null:b.kit;
    s.gaitKit=personal?gaitKit:null;
    s.mass=mix(s.mass??mass,mass,follow(16));
    s.pitch=mix(s.pitch,max(-1,min(1,accel/24)),follow(10));
    s.brake=mix(s.brake,min(1,max(0,-accel/31)),follow(accel<-12?23:7));
    s.speed=speed;s.x=x;s.y=y;
    // Bridge the interval between bursts so the arms don't drop on every shot.
    const firing=input.fire&&!b.swarm.meleeMain||b.kit?.fx?.tool===1;
    s.readyTime=firing?.26:max(0,(s.readyTime||0)-dt);
    const ready=input.holdAim||s.readyTime>0;
    s.ready=mix(s.ready||0,ready?1:0,follow(ready?22:8));
    const carrying=!ready&&!b.kit?.fx&&!b.swarm.crew.active;
    const coast=s.stop?s.stop.force*(1-smooth((s.stop.time-.045-.16*s.mass)/(.16+.29*s.mass))):0;
    s.carry=mix(s.carry||0,carrying?max(coast,smooth((speed-2)/5)):0,follow(carrying?15-5*s.mass:13));
    s.move=mix(s.move,smooth(speed/3),follow(16));
    s.run=mix(s.run,smooth((speed-3.8)/3.8),follow(12));
    const rate=(1.68+.39*s.run)*(1+.095*(2.7-length));
    const step=dt*rate*min(1,speed/3);
    s.phase=(s.phase+step)%1;
    s.track=b.swarm.crew.active||!gaitKit?null:gaitKit.tool===0?meleeRun(s,gaitKit):
      typeof SloRanged!=='undefined'?SloRanged.carried(s,gaitKit):null;
    followArms(s,dt);
    const c=cos(s.stance),sn=sin(s.stance),move=s.move;
    const forward=cos(dir-s.stance),across=sin(dir-s.stance);
    const planted=s.mass*s.mass*s.carry;
    const scale=1+rise*.88,lead=.294*scale*(1+.12*planted);
    const width=mix(hips+.055,max(boot+.016,hips*.61)+planted*(.011+.10*hips)+.125*abs(across),move);
    // Shorten support on side steps so the moving hip never overtakes
    // the planted boot. Keep the normal contact time for forward runs.
    const lateralSpeed=abs(across)*speed;
    const duty=min(.32,2*lead*rate/max(1,speed),1.15*width*rate/max(.01,lateralSpeed));
    const surface=typeof PlanetSurface!=='undefined'?PlanetSurface:null;
    const ground=surface?.arena?surface.arena.meshHeight||surface.height:surface?.landingHeight||surface?.height;
    const resting=speed<.025&&move<.008&&(!s.stop||s.stop.time>=.68)&&s.feet.length===2;
    s.transfer=0;
    // A lunge, shield bash or incoming hit changes displacement after
    // movement input. Keep the strafe cycle alive under that impulse.
    const lateral=abs(sin(dir-g.facing));
    const strafeIntent=input.holdAim&&(input.forward||input.side)&&
      abs(sin(g.yaw+Math.atan2(input.side,input.forward)-g.facing))>.78;
    // A reversal may span several low-speed ticks. Don't switch to
    // the forward gait and reattach the support foot between them.
    s.stillTime=speed<=.2?(s.stillTime||0)+dt:0;
    const reversing=s.shuffle&&input.holdAim&&s.stillTime>0&&(s.stillTime<.09||s.shuffle.landed===0&&speed>.01)&&(input.forward||input.side);
    const side=!g.airborne&&(s.shuffle&&s.stop ? !resting : reversing||
      !s.stop&&speed>.2&&(strafeIntent||lateral>(s.shuffle ? .62 : .78)&&(input.holdAim||abs(turn)<dt*2)));
    s.sideWeight=mix(s.sideWeight||0,side&&!s.stop?min(1,speed/1.4):0,follow(16));
    if(!side&&s.shuffle){
      for(const f of s.feet){
        f.lock=false;f.exitX=f.x;f.exitY=f.y;f.release=0;
      }
      s.shuffle=null;
    }
    if(s.sideWeight<.001&&!side)s.sidePose=null;
    if(side){
      s.pivot=null;
      if(!(s.shuffle?.landed>=2))sideStep(s,dx,dy,g.facing,hips,rise,boot,dt);
      else for(const f of s.feet)f.strike=null;
    }else if(resting){
      for(const f of s.feet){f.strike=null;f.lock=false;f.lift=f.roll=0}
      pivotStep(s,g.facing,hips+.055,dt);
    }else if(s.pivot){
      for(const f of s.feet){f.exitX=f.x;f.exitY=f.y;f.release=0}
      s.pivot=null;
    }
    for(let i=0;!side&&!resting&&i<2;i++){
      const sign=i?1:-1,p=(s.phase+i*.5)%1;
      // Match push-off to the actual distance covered, then replay the
      // recovery arc of the captured ankle, allowing time for toe clearance.
      const swing=smooth((p-duty)/(.16));
      const u=p<duty?.047+.204*p/duty:.251+.796*(p-duty)/(1-duty);
      const f=SloSprint.cycle((u+i*.5)%1).feet[i];
      if(s.track&&!s.stop){
        const w=s.track.amount*swing*(1-smooth((p-.88)/.12));
        f.x+=.048*sign*s.track.knee*w;
        f.lift*=1+.105*sign*s.track.hip*w;
      }
      const side=sign*(width+abs(s.bank)*.05);
      const idle=-.04-sign*.112;
      const at=(stride,elapsed=0)=>{
        const d=mix(idle,stride*forward,move)-elapsed*forward;
        // The trailing boot must clear the inside of the supporting knee.
        const l=side+max(-width*.72,min(width*.72,stride*across*move))-across*elapsed;
        return [x+c*d-sn*l,y+sn*d+c*l];
      };
      const foot=s.feet[i]??={lock:false};
      foot.strike=null;
      const recovery=mix(.73,1,s.run)*(.56+.44*max(0,forward));
      const stride=mix(f.x*scale*recovery,lead+min(.082,(1-p)*speed/rate),smooth((p-.9)/.1));
      const target=at(stride);
      const contact=p<duty&&speed>1.2&&move>.28;
      if(contact&&(!foot.lock||p<step)){
        [foot.ax,foot.ay]=at(lead,p*speed/rate);
        foot.angle??=s.stance;
        if(!s.stop&&step>0)foot.strike={age:p<step?dt*p/step:0,strength:move*min(1,speed/6.5)};
      }
      if(foot.lock&&!contact){
        foot.exitX=foot.x;foot.exitY=foot.y;foot.release=0;
      }
      foot.lock=contact;
      if(contact){
        foot.x=foot.ax;foot.y=foot.ay;
      }else{
        foot.release=min(1,(foot.release??1)+dt*13);
        const blend=smooth(foot.release);
        foot.x=mix(foot.exitX??target[0],target[0],blend);
        foot.y=mix(foot.exitY??target[1],target[1],blend);
        const toe=s.stance+sign*(.14-.09*move);
        foot.angle=toe+wrap((foot.angle??toe)-toe)*Math.exp(-dt*30);
      }
      foot.lift=contact?0:move*scale*f.lift*recovery*(.85+.21*lift)*(1-.24*planted)*swing*(1-smooth((p-.94)/.06));
      foot.roll=contact?0:f.roll*(.28+.72*max(0,forward))*move*recovery*(1-.22*planted)*swing*(1-smooth((p-.94)/.06));
      // Lead with the knee during a forward firing stride. Taper to zero
      // before foot lock and preserve the captured plant and braking steps.
      if(!contact&&id==='rush'&&b.swarm.personal&&b.kit.tool===1&&!s.stop){
        const gain=s.run*s.move*max(0,cos(dir-g.facing))*(b.swarm.personal.focus||0);
        const arc=(a,h,z)=>smooth((p-a)/(h-a))*(1-smooth((p-h)/(z-h)));
        const leadArc=gain*arc(.65,.881,.996);
        const toeOff=gain*arc(duty,.424,.68);
        const stride=.31*leadArc+.058*toeOff;
        foot.x+=c*stride;foot.y+=sn*stride;
        foot.lift+=.15*leadArc+.17*toeOff;
        // Blend to ankle angles instead of adding a second full roll to the captured one.
        foot.roll=mix(foot.roll,-1.68,toeOff);
        foot.roll=mix(foot.roll,-.45,leadArc);
      }
      if(s.stop&&s.stop.time<.68){
        const {time,lead,dir,x:tx,y:ty,from}=s.stop;
        const first=i===lead,source=from[i],rest=-.04-sign*.112;
        const plantTime=first?.118:.236;
        const land=smooth(time/plantTime);
        if(time>=plantTime&&time-dt<plantTime){
          foot.strike={age:time-plantTime,strength:s.stop.force*(first?.87:.42)};
        }
        const recover=smooth((time-.312)/.234);
        const side=sign*(hips+.055);
        const weight=1-smooth((time-.554)/.126);
        const brace=first?(1-recover)*.217*scale:0;
        const offset=first?rest*recover:rest;
        const lateral=side+max(-.09,min(.09,brace*sin(dir-s.stance)));
        const along=offset+brace*cos(dir-s.stance);
        const aimX=tx+c*along-sn*lateral,aimY=ty+sn*along+c*lateral;
        foot.x=mix(foot.x,mix(source.x,aimX,land),weight);
        foot.y=mix(foot.y,mix(source.y,aimY,land),weight);
        foot.lift=source.lift*(1-land)+(first?.052:.09)*sin(PI*land)+(first?.056*sin(PI*recover):0);
        foot.roll=source.roll*(1-land);
        foot.angle=source.angle+wrap(s.stance+sign*.14-source.angle)*land;
        foot.lock=false;
      }
    }
    const cast=b.swarm.personal?.finish;
    if(cast&&(cast.id==='rush'||cast.id==='wall'))driveFeet(b,s,cast);
    else meleeFeet(b,s,previousFeet,dt,side,input);
    // A cancelled lunge or knockback can move the pelvis out of reach of
    // the planted ankle. Release that contact before passing it to leg IK.
    for(const foot of s.feet){
      const distance=hypot(foot.x-x,foot.y-y);
      if(distance>(cast?.62:1.12)){
        foot.x=x+(foot.x-x)*.62/distance;foot.y=y+(foot.y-y)*.62/distance;
        foot.exitX=foot.x;foot.exitY=foot.y;foot.release=0;foot.lock=false;
        if(distance>.72)s.footwork=null;
      }
    }
    // Physics samples a smooth elevation field, while the visible bank
    // and arenas use triangles. Fit the tread to the drawn contact plane.
    const base=ground?surface.height(x,y):0;
    s.floor=ground?ground(x,y)-base:0;
    for(const foot of s.feet){
      const z=ground?ground(foot.x,foot.y):0;
      foot.dz=z-base;
      foot.slope=foot.camber=0;
      if(ground&&foot.lift<.105){
        const u=cos(foot.angle),v=sin(foot.angle);
        const sample=(x,y)=>ground(foot.x+u*x-v*y,foot.y+v*x+u*y);
        const load=1-smooth(foot.lift/.105);
        const clamp=a=>max(-.46,min(.46,a))*load;
        foot.slope=clamp((sample(.148,0)-sample(-.07,0))/.218);
        foot.camber=clamp((sample(0,.06)-sample(0,-.06))/.12);
      }
    }
    impactResponse(s,dt,g.jump>.01);
    followLoad(s,dt,deltaSpeed);
    if(typeof SloRanged!=='undefined')SloRanged.tick(s,gaitKit,input,dt);
  }
  function locomotion(s,facing){
    const m=s.move,run=s.run,body=SloSprint.cycle((s.phase+.047)%1);
    const c=cos(facing),sn=sin(facing),turn=wrap(s.stance-facing);
    const feet=s.feet.map(f=>{
      const dx=f.x-s.x,dy=f.y-s.y;
      return {x:dx*c+dy*sn,y:dy*c-dx*sn,lift:f.lift+f.dz,roll:f.roll,
        slope:f.slope,camber:f.camber,pole:s.footwork?f.pole:0,yaw:wrap(f.angle-facing)};
    });
    const load=s.stop?smooth(s.stop.time/.148)*(1-smooth((s.stop.time-.176)/.28)):0;
    return {style:carries[s.id],feet,arms:s.arms,load:s.load,turn:s.bank,carry:s.carry,wave:body.wave*m,hipRoll:body.hipRoll*m*.64,
      stance:turn,transfer:s.transfer,
      hipYaw:turn+.82*m*body.hipYaw,
      twist:m*body.chestYaw*.64-.11*s.bank,
      roll:m*body.chestRoll*.55-.19*s.bank,
      bob:m*(body.bob-.017-.018*run)-.043*s.brake-.072*load-.048*abs(s.bank)-.023*abs(s.transfer),
      lean:m*(body.lean-.21+.09*run)+.108*s.pitch+.118*load,
      sway:.019*m*cos(T*s.phase)+.041*s.bank+.038*s.transfer};
  }
  // Exploration shares the selected pilot's rig and footwork, but not a live
  // encounter, combat weapons or a circular reference to the ground pose.
  function advanceField(g,p,kit,previous,dt,input){
    if(!g.fieldCrew)return;
    advance({g,p,kit,swarm:{crew:g.fieldCrew}},previous,dt,input);
  }
  function motion(g,k){
    const b=g.gasBattle,crew=b?.swarm?.crew??g.fieldCrew,id=crew?.major;
    if(!patterns[id]||g.first)return null;
    const [rise,hips,chest,arm,boot,length,lift,tilt,sway,dye,accent]=patterns[id];
    const t=b?.time??g.clock??0,speed=g.speed||0;
    const state=g.crewStep?.id===id&&!g.airborne?g.crewStep:null;
    const loco=state?locomotion(state,g.facing+(k?.fx?.spin||0)):null;
    const gaitKit=b?.swarm?.personal?state?.gaitKit:k;
    const take=state&&!crew.active&&k?.tool===1&&typeof SloRanged!=='undefined'?SloRanged.sample(state,gaitKit):null;
    const track=state?.track;
    if(track?.melee&&track.id===(gaitKit?.meleeId||(k?.coil?'coil':'baton'))&&k?.tool===0){
      loco.melee=track;
      const w=track.amount*state.carry;
      loco.twist=mix(loco.twist,track.yaw-.11*state.bank,w);
      loco.roll=mix(loco.roll,track.roll-.19*state.bank,w);
      loco.bob+=w*track.bob*.55;
      loco.lean+=w*track.lean;
    }
    if(take){
      loco.twist=mix(loco.twist,take.yaw,.81);
      loco.roll=.44*loco.roll+take.bank;
      // Carry a heavier prop deeper through the knees without displacing the planted boots.
      loco.bob=.64*loco.bob+take.bob-.053*state.mass*state.move*(1-take.ready);
      loco.lean=.65*loco.lean+take.lean;
      if(take.blend){
        loco.twist=mix(loco.twist,take.yaw-.11*state.bank,take.blend);
        loco.roll=mix(loco.roll,take.bank-.19*state.bank,take.blend);
      }
    }
    // Soften forward sprint motion during the shuffle. Sink into the wide
    // catch, then carry the hips across the supporting boot before push-off.
    const lateral=state?.sideWeight||0;
    if(lateral&&state.sidePose){
      const m=state.sidePose;
      const stretch=smooth(((state.shuffle?.spread||0)-.32)/.79);
      loco.sideWeight=lateral;
      loco.bob=mix(loco.bob,-.103-.019*stretch+m.bob*.87,lateral);
      loco.hipRoll=mix(loco.hipRoll,m.tilt,lateral);
      loco.hipYaw=mix(loco.hipYaw,loco.stance*.62+m.hip,lateral);
      loco.twist=mix(loco.twist,m.chest,lateral);
      loco.roll=mix(loco.roll,-.21*sin(state.stance-g.facing)+.55*m.shoulders-.65*m.bank,lateral);
      loco.lean=mix(loco.lean,m.lean,lateral);
      loco.sway=mix(loco.sway,.72*m.sway,lateral);
      loco.fore=m.fore*lateral;
      loco.feet[0].pole=m.left*lateral;
      loco.feet[1].pole=m.right*lateral;
    }
    const gait=state?.move??smooth(speed/3.25),phase=state?.phase??((g.stride||0)/(2.8*length))%1;
    const walk=loco??(gait&&typeof SloStride!=='undefined'?SloStride.pose(phase,gait,min(1,speed/6)):null);
    const wave=sin(T*phase)*gait*(1-.78*lateral),step=cos(2*T*phase)*gait;
    const a=crew.active,age=a?t-a.start:0,hand=k?.fx?0:1;
    const pulse=(up,hold,end)=>smooth(age/up)*(1-smooth((age-hold)/(end-hold)));
    const cast=a?pulse(min(.16,a.duration*.3),min(.51,a.duration*.58),min(a.duration,.94))*hand:0;
    const sustained=a?smooth(age/.2)*smooth((a.duration-age)/.22)*hand:0;
    const [bend,turn,sink]=({
      rush:[.51,-.67,.17],gun:[.14,.18,.068],bot:[-.19,-.28,.043],matter:[.24,-.65,.15],
      well:[-.25,-.38,-.055],life:[-.18,.24,.035],wall:[.42,-.28,.18],time:[-.23,-.89,-.063]
    })[id];
    const recoil=id==='gun'&&a?max(0,sin((age%.138)/.138*PI))**3*cast:0;
    // Holster angle and guard height vary at rest, returning to aim on use.
    const carry={rush:-.47,gun:.018,bot:-.32,matter:-.2,well:-.39,life:-.32,wall:-.14,time:-.49}[id];
    const carryPitch=k?.fx?0:carry*(1-(state?.ready??b?.swarm?.aimFocus??0))*(1+gait*.32+cast*.25)*smooth((t-(b?.swarm?.launch?.time??-1)-.53)/.35);
    const bounce=id==='well'?.037+.028*sin(t*2.9)+.035*sustained:
      id==='wall'?-.04*max(0,step):id==='time'?.04*gait+.039*step:.017*step;
    const settle=cast*(id==='wall'?cos(PI*min(1,age/.42)):1);
    // Transfer height from the trunk to the legs without lifting the helmet,
    // grips or planted soles. The same dimensions apply to both loadouts.
    const pelvisLift=id==='rush'?.132:id==='time'||id==='well'?.072:id==='gun'?.047:0;
    return {id,t,phase,loco,take,rise,pelvisLift,runTilt:tilt,carryPitch,gait,wave,walk,cast,sustained,recoil,hips,chest,arm,boot,dye,accent,lift,
      z:rise+(loco?loco.bob+state.floor:bounce)-sink*settle+.006*sin(t*2.6),
      lean:tilt+(loco?loco.lean-(tilt+.076)*gait:(id==='rush'?.18:id==='well'?.015:.08)*gait)+bend*settle-.17*recoil,
      twist:turn*cast+(loco?loco.twist:wave*(id==='time'?.24:id==='wall'?.15:.073)),
      sway:loco?loco.sway:wave*sway, width:chest/.24};
  }

  // The free hand leaves the fore-end for a gesture only while no tool action is active.
  function gesture(r,arm,sign){
    if(sign>0||!r.cast||r.id==='gun')return arm;
    const [x,y,z]=({
      rush:[-.46,-.22,-.24],bot:[.22,-.41,.26],matter:[.59,-.16,-.22],
      well:[.19,-.49,.3],life:[.41,.19,.13],wall:[.41,-.15,.12],time:[-.05,-.54,.18]
    })[r.id];
    const s=arm.shoulder,w=lerp(arm.wrist,[s[0]+x,s[1]+y,s[2]+z],r.cast);
    const axis=unit(sub(w,s)),pole=[-.24,-.55,-1];
    const bend=unit(cross(cross(axis,pole),axis)),h=Math.sqrt(max(.001,.326**2-(hypot(...sub(w,s))/2)**2));
    const elbow=lerp(arm.elbow,lerp(s,w,.5).map((v,i)=>v+h*bend[i]),r.cast);
    const d=unit(sub(w,elbow)),side=unit(cross(d,[0,0,1])),up=cross(side,d);
    const frame=(a,b,c)=>lerp(arm.frame(a,b,c),w.map((v,i)=>v+side[i]*a+up[i]*b+d[i]*(.094+c)),r.cast);
    return {shoulder:s,elbow,wrist:w,palmHeel:frame(0,0,-.05),frame};
  }

  function tailor(r,g,pose,bob,{world,list,tube,body,skin}){
    const {id,t,cast,sustained,gait,wave,hips,chest,arm,boot,dye,accent}=r;
    const rush=id==='rush',gun=id==='gun',bot=id==='bot',matter=id==='matter',
      well=id==='well',life=id==='life',wall=id==='wall',echo=id==='time';
    const shell=rush||wall?ceramic:fabric,trim=well||gun?brass:accent;
    function lineWorld(a,b,radius,color){
      const axis=unit(sub(b,a)),v=unit(cross(axis,[0,1,0])),w=cross(axis,v);
      skin([a,b].map(p=>[v,w,v.map(x=>-x),w.map(x=>-x)].map(d=>p.map((x,i)=>x+radius*d[i]))),color,metal);
    }
    const upper=([x,y,z])=>pose.upper([x,y,z+bob]),hip=([x,y,z])=>pose.hip([x,y,z+bob]);
    const head=([x,y,z])=>pose.head([x+(rush?.019:.037),y,z+1.72+bob-(wall?.077:rush?.052:bot?.032:life?.028:0)]);
    const ball=(p,size,color,mat=ceramic,n=14)=>body(p,size,color,mat,-1.566,1.566,PI,n);
    const line=(a,b,w,c=brass,m=metal)=>tube(a,b,w,w,c,m,7);
    const bead=(p,w,c=brass,m=metal)=>ball(p,[w,w,w],c,m,8);
    const seg=(a,b)=>{const v=sub(b,a),axis=unit(v),side=unit(cross([0,1,0],axis)),out=cross(axis,side);
      return ([x,y,z])=>a.map((k,i)=>k+v[i]*z+side[i]*x+out[i]*y)};
    const sp=(v,q)=>Math.sign(v)*abs(v)**q;
    // Keep cloth coordinates in the rest pattern. Each row shares vertices,
    // occlusion and normals, including the join on the inside of the sleeve.
    function surface(rings,color,mat,closed=false,faceted=false,span=1,length=1,shade=null){
      const n=rings[0].length,m=rings.length-1,count=closed?n:n-1;
      const normals=faceted?null:rings.map((ring,j)=>ring.map((p,i)=>unit(cross(
        sub(ring[closed?(i+1)%n:min(i+1,n-1)],ring[closed?(i+n-1)%n:max(i-1,0)]),
        sub(rings[min(j+1,m)][i],rings[max(j-1,0)][i])))));
      const start=list.length;
      skin(rings,color,mat,closed,normals);
      if(mat<8||mat>=8.85)return;
      // Values 2..3 identify patterned garments in the EVA material stream.
      const wear=[],ao=[],uv=[];
      for(let j=0;j<=m;j++){
        const v=j/m,lip=j===0||j===m;
        wear[j]=[];ao[j]=[];uv[j]=[];
        for(let i=0;i<=count;i++){
          const edge=lip||(!closed&&(i===0||i===count));
          wear[j][i]=edge?2.98:2.07;
          ao[j][i]=(shade?shade[j][i%n]:1)*(edge?.81:1);
          uv[j][i]=[i/count*span,v*length];
        }
      }
      for(let j=0;j<m;j++)for(let i=0;i<count;i++){
        const f=list[start+j*count+i];
        f.uv=[uv[j][i],uv[j][i+1],uv[j+1][i+1],uv[j+1][i]];
        f.ao=[ao[j][i],ao[j][i+1],ao[j+1][i+1],ao[j+1][i]];
        f.wear=[wear[j][i],wear[j][i+1],wear[j+1][i+1],wear[j+1][i]];
      }
    }
    function loft(place,rows,color,mat=ceramic,n=14,q=1,warp=null,faceted=false){
      if(g.inspection&&!faceted)n*=2;
      const fabricCut=mat===fabric&&rows.length>=4;
      const depth=abs(rows.at(-1)[0]-rows[0][0]);
      const shade=[],rings=[];
      const cut=([z,x,y=x,f=0,l=0])=>[z,x,y,f,l];
      const steps=fabricCut&&depth>.21?2:1;
      if(fabricCut)n=max(n,20);
      const m=(rows.length-1)*steps;
      for(let k=0;k<=m;k++){
        const j=k/steps,u=k/m,i0=Math.floor(j);
        const [z,x,y,f,l]=lerp(cut(rows[i0]),cut(rows[Math.ceil(j)]),j-i0);
        const ring=[],cavity=[];
        for(let i=0;i<n;i++){
          const a=T*i/n;
          let v=[f+x*sp(cos(a),q),l+y*sp(sin(a),q),z],occlusion=1;
          if(warp)v=warp(v,a,j);
          if(fabricCut){
            // Bias folds toward compressed ends of the cut, alternating diagonals.
            const fan=sin(u*PI*6+2.2*sin(a+.8)+.75*cos(3*a+u*4));
            const ridge=sin(u*PI*3-3*a+.9*sin(4*a));
            const compression=(.46+.54*cos(PI*u)**2)*min(1,depth*4)*sin(PI*u)**.48;
            const pinch=(.084*fan+.052*ridge-.06*max(0,-fan)**4)*compression;
            v[0]+=(v[0]-f)*pinch;v[1]+=(v[1]-l)*pinch;
            occlusion=.94+min(.095,pinch*3.5)-.085*max(0,-sin(a*4+u*1.3));
          }
          ring.push(world(place(v)));cavity.push(occlusion);
        }
        rings.push(ring);shade.push(cavity);
      }
      surface(rings,color,mat,true,faceted,max(1,Math.round(rows[1][1]*9)),max(.125,depth*1.36),shade);
      return rings;
    }
    const cuff=(place,z,h,x,y,c,m=metal,q=.82)=>loft(place,[[z,x*.92,y*.92],[z+h*.16,x,y],[z+h*.84,x,y],[z+h,x*.92,y*.92]],c,m,14,q);
    // Bevel and inset a convex piece in its own tangent plane. The dark
    // backing continues under the lip, rather than ending at the paint.
    function plate(at,outline,color,thickness=.019,mat=ceramic){
      const rim=(scale,h)=>outline.map(([u,v])=>world(at(u*scale,v*scale,h*thickness)));
      const edge=rim(1,0),lip=rim(.98,.7),top=rim(.87,1);
      skin([rim(.97,-.6),edge],ink,rubber);
      skin([edge,lip],graphite,metal);
      skin([lip,top],color,mat);
      const origin=world(at(0,0,thickness));
      for(let i=0;i<top.length;i++){
        const j=(i+1)%top.length;
        const uv=k=>outline[k].map(v=>.5+v*2);
        list.push({p:[top[i],top[j],origin],mat,color,uv:[uv(i),uv(j),[.5,.5]],
          wear:[2.94,2.94,2.05],ao:[.91,.91,1]});
      }
    }
    const pad=(w,h)=>[[-w,-h*.6],[-.69*w,-h],[.69*w,-h],[w,-.6*h],[w,h*.65],[.6*w,h],[-.6*w,h],[-w,h*.65]];
    // The brass orbit is a recurring clasp, sewn through the top panel.
    function clasp(at,size){
      const pin=(a,d=1,h=.009)=>at(size*d*cos(a),size*d*sin(a),h);
      for(let i=0;i<14;i++)line(pin(i*T/14),pin((i+1)*T/14),size*.104,brass);
      line(pin(.41,-1.45,.014),pin(.41,1.45,.014),size*.078,cream);
      bead(at(0,0,.012),size*.33,brass);
    }
    function gem(from,to,w,shade=accent){
      const at=seg(from,to);
      const facets=loft(at,[[0,.014],[.36,w,w*.71],[.7,w*.73,w*.58],[1,.001]],shade,8.94,6,1,null,true);
      const colors=[[106,168,176],[207,237,225],[143,198,209],[244,205,179],[169,182,210],[230,255,250]];
      for(let j=0;j<18;j++)list[list.length-18+j].color=colors[(j+Math.floor(j/6))%6];
      for(let j=1;j<4;j++){
        list.push({p:[facets[j-1][2],facets[j-1][3],facets[j][2]],color:rim,mat:metal});
        for(const k of [0,2,4])lineWorld(facets[j-1][k],facets[j][k],.0021,cream);
      }
    }
    const imported=typeof FieldTailoring!=='undefined'&&FieldTailoring.fit(list,world,hip,upper,r,g);
    function leg(sign,thigh,knee,heel,bootPoint){
      if(imported)return imported.leg(sign,thigh,knee,heel,bootPoint);
      const a=seg(thigh,knee),b=seg(knee,heel);
      const w=bot?.191:wall?.185:life?.149:rush?.137:echo||well?.09:.115;
      const shin=boot*(wall?1.11:bot?1.06:1.14);
      const trouser=gun||wall||rush?ink:dye;
      const fold=([x,y,z],u,j)=>{
        const edge=1+.05*sin(7*u+sign*.8+j*.36)+.036*sin(4*u-2*j);
        return [x*edge,y*edge,z+.038*sin(3*u+j)*sin(PI*z)]};
      const puff=bot||life||matter;
      loft(a,[[0,w*.83],[.17,w],[.36,w*1.02],[.52,w*.94],[.62,w*(puff?1.04:.9)],[.82,w*(puff?.96:.8)],[1,w*.72]],trouser,fabric,16,.96,puff?fold:null);
      ball(knee,[w*.79,w*.78,w*.8],ink,rubber);
      loft(b,[[0,w*.72],[.15,shin],[.3,shin*1.09],[.66,shin*.86],[.88,boot*.83],[1,boot*.72]],puff?dye:ink,fabric,14,.92,puff?fold:null);
      if(bot){
        loft(b,[[-.18,.15],[-.04,.174],[.09,.148],[.23,.185],[.37,.154],[.46,.166],[.61,.116]],dye,fabric,18,.98,fold);
        cuff(b,.54,.09,.134,.137,ink,rubber);
        cuff(a,.28,.07,.202,.207,graphite,rubber);
        ball(a([0,.18*sign,.47]),[.092,.05,.102],brass,rubber);
      }else if(wall||rush){
        const q=wall?.34:.8;
        loft(a,[[.08,w*.85],[.2,w*1.07],[.56,w],[.77,w*.85],[.8,w*.79]],dye,ceramic,16,q);
        cuff(a,.56,.08,w*1.035,w*1.03,wall?accent:cream,ceramic,q);
        for(const l of [-1,1]){
          const at=d=>[knee[0],knee[1]+l*d,knee[2]];
          tube(at(.54*w),at(.99*w),.68*w,.65*w,graphite,metal,14);
          tube(at(.98*w),at(1.02*w),.39*w,.39*w,trim,ceramic,12);
        }
        loft(b,[[-.05,shin*.77],[.15,shin*1.09],[.46,shin*1.14],[.8,shin*.98],[.88,shin*.77]],dye,ceramic,16,q);
        cuff(b,.34,.14,shin*1.15,shin*1.15,accent,ceramic,q);
        if(rush)loft(b,[[-.21,.001,.001,.25,sign*.086],[.19,.075,.023,.136,sign*.08],[.79,.023,.012,.059,sign*.075]],dye,ceramic,7,.82,null,true);
        else for(const k of [-1,1])line(b([.152,.095*k,.14]),b([.165,.095*k,.76]),.021,graphite);
      }else{
        loft(b,[[.14,shin*.89],[.2,shin*1.1],[.33,shin*1.12],[.73,shin*.94],[.86,boot*.84]],life?accent:gun?graphite:dye,ceramic,12,.73);
        cuff(b,.18,.045,shin*1.13,shin*1.13,trim);
        if(matter)gem(b([-.06,.05*sign,.61]),b([-.11,.104*sign,-.22]),.078);
        else line(b([0,sign*shin*1.11,.24]),b([0,sign*shin*.88,.8]),.009,trim);
      }
      if(wall||rush){
        // Exposed ankle pistons and overlapping heel guards.
        const size=wall?.125:.063;
        const guard=(x,h,d)=>b([shin*1.05+d,x,.53-h*2.1]);
        plate(guard,[[-size,-.09],[0,-.146],[size,-.09],[size,.096],[size*.54,.133],[-size,.118]],wall?graphite:dye);
        for(const s of [-1,1]){
          line(guard(s*size*.64,-.062,.019),guard(s*size*.64,.078,.019),.009,wall?rim:ink);
          bead(guard(s*size*.64,.08,.024),.011,brass);
        }
      }
      if(bot){
        const pocket=(x,h,d)=>a([x,sign*(.177+d),.59-h*2.16]);
        plate(pocket,pad(.097,.107),[104,66,46],.043,rubber);
        plate((x,h,d)=>pocket(x,h+.053,d+.04),pad(.105,.045),[163,101,61],.014,rubber);
        line(pocket(0,-.076,.046),pocket(0,.066,.057),.012,ink);
        bead(pocket(0,.026,.067),.015,brass);
      }
      const size=wall?.18:bot?.163:echo||well?.124:.141;
      loft(bootPoint,[[-.116,size*.95,boot*.94,.052],[-.099,size,boot,.052],[-.055,size,boot,.052],[-.043,size*.96,boot*.96,.052]],ink,rubber,16,.58);
      loft(bootPoint,[[-.046,size*.97,boot*.97,.052],[-.01,size,boot,.05],[.023,size*.93,boot*.94,.041],[.073,size*.74,boot*.9,.004],[.14,size*.68,boot*.92]],bot?cream:life?accent:dye,ceramic,16,.64);
      cuff(bootPoint,.074,.038,size*.74,boot*.98,wall?accent:gun?ink:brass);
      plate((u,v,d)=>bootPoint([.05-size-d,u,v+.008]),pad(boot*.79,.058),graphite,.014);
      for(const z of [-.01,.026])
        line(bootPoint([.033-size,-boot*.55,z]),bootPoint([.033-size,boot*.55,z]),.006,wall||bot?brass:trim);
      for(const x of [-.063,-.014,.035,.084,.133])line(bootPoint([x,-boot*.83,-.106]),bootPoint([x,boot*.83,-.106]),.013,graphite,rubber);
    }

    function garment(){
      const drape=([x,y,z],a,j)=>{
        const u=min(1,max(0,(1.09-z)/(life?.57:gun?.81:.42)));
        const fold=1+u*(.075*cos(a*8+u*.45)+.049*sin(a*5+t*3)*gait+.044*sin(a*4+u*2.8));
        const knee=max(0,...knees.map(k=>k[0]))*max(0,cos(a));
        return [x*fold+u*(knee*.72-(gun?.29:.08)*gait-.045+gait*.05*sin(t*6+a)),
          y*fold+u*wave*.022,z+u*(.019*sin(4*a)+.052*gait+(matter?.096*sin(a+1):0))];
      };
      if(life){
        // Overlapping seed pods cut into a quilted coat.
        const coat=[[.439,.364,.415],[.44,.387,.436],[.57,.384,.433],[.702,.348,.406],[.812,.328,.388],[.94,.242,.307],[1.09,.206,.25]];
        loft(hip,coat,dye,fabric,36,1,drape);
        for(let i=0;i<7;i++){
          const panels=[];
          for(let j=0;j<13;j++){
            const v=j/12,u=v*6,k=min(5,Math.floor(u)),[z,x,y]=lerp(coat[k],coat[k+1],u-k);
            const row=[];
            for(let n=0;n<=8;n++){
              const h=n/8,a=T*(i+h)/7+.96*v-.25;
              const quilt=.012+.048*sin(PI*h)*(.8+.2*sin(25*v+7*h));
              row.push(world(hip(drape([(x+quilt)*cos(a),(y+quilt)*sin(a),z],a))));
            }
            panels.push(row);
          }
          const leaf=i%3===0;
          surface(panels,leaf?accent:cream,quilt,false,false,.54,1.2);
          for(let j=2;j<panels.length;j++){
            lineWorld(panels[j-1][0],panels[j][0],.006,leaf?ink:brass);
          }
          for(let j=1;j<12;j++){
            const a=panels[j],b=panels[j+1];
            const seam=(i,k)=>list.push({p:[a[i],lerp(a[i],a[k],.115),lerp(b[i],b[k],.115),b[i]],color:leaf?cream:brass,mat:metal});
            seam(4,5);
          }
        }
      }else if(gun||well||matter||echo){
        const bottom=gun?.282:well?.59:matter?.618:.73;
        // Split rear coat with independent hem motion and piped edges.
        for(const sign of [-1,1]){
          const rows=[];
          for(let i=0;i<=9;i++){
            const u=i/9,row=[];
            for(let j=0;j<=24;j++){
              const v=j/24,opening=(gun?.25:.12)*(1-u),split=(1-u)**2*(gun?.22:.046),a=sign*(opening+v*(PI-opening-split));
              const z=bottom+(1.065-bottom)*u+(1-u)*(well?.112*cos(a*3):echo?.117*sin(a*2):matter?.092*sin(3*a):.026*cos(a*5));
              row.push(world(hip(drape([(.201+(gun?.222:echo?.1:.159)*(1-u))*cos(a),(hips+.054+(well?.165:echo?.122:.174)*(1-u))*sin(a),z],a))));
            }
            rows.push(row);
          }
          const shade=rows.map((row,j)=>row.map((p,i)=>
            (.96-.24*(j/9)**3)*(.93+.1*cos(PI*i/3+j*.06))));
          surface(rows,dye,draped,false,false,1.35,gun?1.55:.83,shade);
          for(const j of [0,21,24])for(let k=1;k<rows.length;k++)lineWorld(rows[k-1][j],rows[k][j],.004,well?trim:brass);
          if(well||matter||echo){
            // Overlapping bias-cut overskirt, anchored under the waist seal.
            for(let layer=0;layer<(well?2:1);layer++){
              const outer=[];
              for(let k=0;k<6;k++){
                outer.push(rows[0].map((p,i)=>{
                  const v=i/24;
                  const j=(3.3+layer*2.08+.91*cos(PI*v*4-.7))*(1-k/5)+8.94*k/5;
                  const a=Math.floor(j);
                  const cloth=lerp(rows[a][i],rows[a+1][i],j-a);
                  return lerp(world(hip([0,0,1.08])),cloth,1.088+layer*.046);
                }));
              }
              surface(outer,well?[91,50+layer*8,106]:echo?[167,67,110]:[81,134,130],draped,false,false,1,.53,
                outer.map((row,j)=>row.map((p,i)=>.95+.08*cos(PI*i/3)-.21*j/5)));
              for(let i=1;i<25;i++)lineWorld(outer[0][i-1],outer[0][i],.005,well?brass:rim);
            }
          }
          skin([rows[0],rows[0].map((p,i)=>lerp(p,rows[1][i],.2))],matter?accent:brass,metal,false);
        }
      }
      if(echo)tails();
    }
    function tails(){
      const physics=imported?.cloth;
      // Both streamers come from one clasp. The shorter inner layer winds
      // around the long train. Bending the centreline lifts the hem at speed.
      const pace=min(1,gait),clasp=(x,h,d)=>hip([-.122-d,x+.165,1.018+h]);
      plate(clasp,pad(.041,.046),brass,.016);
      bead(clasp(0,0,.022),.019,accent);
      for(const sign of [-1,1]){
        const rows=[];
        for(let i=0;i<=30;i++){
          const u=i/30,row=[],s=sin(PI*u),drift=3.6*t-7*u+sign*.72;
          const width=(.086*(1-u)+.207*s**.68+.017)*(sign<0?.84:1);
          const twist=.56+3.49*u+.6*sign+.32*sin(drift)*u;
          const sweep=(.55+.51*pace+.067*sign)*u+.084*sin(PI*1.8*u);
          const fall=(.857+.066*sign-.442*pace)*u;
          for(let j=0;j<=10;j++){
            const v=j/10-.5,pleat=.018*Math.sin(v*22+.74*u)*width;
            const side=width*v*cos(twist)-pleat*sin(twist),lift=width*v*sin(twist)+pleat*cos(twist);
            row.push(world(hip([-.125-sweep+.048*sign*s+lift*(.78-.59*pace),
              .174+.317*u+.088*s+sign*(.017+.108*s*cos(5*u))+.063*u*sin(drift)+side,
              1.035-fall+.044*s*sin(drift)+lift+.039*u*u*sin(drift+.6)])));
          }
          rows.push(row);
        }
        if(physics)physics.ribbon(rows,sign);
        surface(rows,sign>0?[227,111,151]:[174,72,124],8.25,false,false,1,1);
      }
    }
    const knees=[];
    function torso(){
      if(imported){
        imported.body();
        if(echo)tails();
        if(!imported.cover)collar();
        imported.helmet(head);
        return;
      }
      standardBody();
      helmet();
    }
    function standardBody(){
      const depth=wall?.257:life||bot?.20:.146,ratio=life?.93:rush||echo||well?.68:.8;
      const q=wall?.38:.86;
      ball(hip([0,0,.938]),[depth*.91,hips+.008,.135],rush||wall?ink:dye,fabric);
      loft(upper,[[.866,depth*.91,hips*.94],[.972,depth*.99,hips],[1.055,depth*.88,chest*ratio],[1.13,depth*.94,chest*ratio],[1.24,depth,chest*.94],[1.355,depth*1.06,chest*1.05],[1.46,depth*.92,chest],[1.511,depth*.69,chest*.71],[1.54,.086,.105]],rush||wall?ink:dye,shell,22,q,([x,y,z])=>rush||wall?[x*.86,y*.88,z]:[x,y,z]);
      garment();
      // Ribbed expansion joint between the independently moving hip and
      // chest plates. Tucked under a pair of sloped belt guards.
      if(wall||rush){
        loft(hip,[[.81,depth*.64,hips*.83],[.88,depth*.92,hips*1.02],[.95,depth*1.05,hips*1.06],[1.045,depth*1.03,hips*1.04]],graphite,rubber,18,.78);
        for(const side of [-1,1]){
          const belt=(x,v,d)=>hip([-depth*1.04-d+x*.38,side*(hips*.63+x),.979+v+x*.28]);
          const w=wall?.127:.083;
          plate(belt,[[-w,-.042],[w*.26,-.099],[w,-.044],[w,.069],[-w,.063]],wall?[198,120,32]:dye,.027);
          line(belt(-w*.68,.021,.028),belt(w*.71,.021,.028),.008,ink);
          bead(belt(w*.61,-.022,.029),.01,brass);
        }
      }
      cuff(upper,1.003,.073,depth*1.11,max(hips,chest*ratio)+.028,bot?dye:ink,rubber);
      cuff(upper,1.022,.016,depth*1.13,max(hips,chest*ratio)+.031,trim);
      if(rush||wall){
        for(let j=0;j<4;j++){
          const z=1.069+j*.094,d=depth*(1.04+.055*j),w=chest*(.84+.09*j);
          loft(upper,[[z,d*.92,w*.94],[z+.027,d,w],[z+.085,d,w],[z+.096,d*.88,w*.96]],wall&&j===2?accent:dye,ceramic,16,q,
            ([x,y,h])=>[x,y,h+.042*abs(y/w)]);
          ball(upper([-d,0,z+.052]),[.026,wall?.061:.035,.042],graphite,metal,9);
          if(wall)line(upper([-d-.021,-.041,z+.05]),upper([-d-.021,.041,z+.05]),.008,accent);
        }
        for(const s of [-1,1]){
          const inset=upper([-.11,s*chest*.82,1.495]),end=upper([-depth*1.08,s*.037,1.21]);
          line(inset,end,wall?.033:.018,wall?ink:cream);
          if(rush)line(upper([.11,s*.159,1.45]),upper([.15,s*.03,1.24]),.014,cream);
        }
      }
      if(rush||wall){
        for(const side of [-1,1]){
          const back=(x,h,d)=>upper([-depth*1.23-d+.42*x,side*(depth*.59+x),1.338+h]);
          const scale=wall?1:.69;
          const outline=[[-.102,.078],[.055,.162],[.19,.128],[.136,.007],[-.032,-.148],[-.093,-.09]];
          plate(back,outline.map(([u,v])=>[scale*u,v]),wall?[180,109,35]:dye,.036);
          const vent=(x,h,d)=>back(.019*scale+x,h+.05,d+.036);
          plate(vent,pad(.068*scale,.041),ink,.009,rubber);
          for(let j=-1;j<=1;j++)
            line(vent(-.045*scale,.014*j,.011),vent(.045*scale,.014*j,.011),.004,graphite);
          line(back(-.064*scale,-.061,.038),back(.112*scale,.083,.038),.009,wall?ink:cream);
          for(const k of [-1,1])bead(back(k*.052*scale,.095,.04),.008,rim);
        }
        for(let j=0;j<5;j++){
          const h=1.12+j*.087;
          const vertebra=(x,v,d)=>upper([-depth*(1.13+.052*j)-d,x,h+v]);
          plate(vertebra,pad(wall?.061:.037,.04),graphite,.029,metal);
          line(vertebra(-.019,0,.03),vertebra(.019,0,.03),.004,brass);
        }
      }
      if(bot||life||matter||echo){
        for(const s of [-1,1]){
          const strap=(x,y,z)=>upper([x,y*s,z]);
          const v=[strap(-depth*.82,.14,1.014),strap(-depth,.105,1.25),strap(-depth*.74,.157,1.45),strap(0,.169,1.507),strap(depth*.85,.15,1.406),strap(depth,.091,1.235),strap(depth*.87,.077,1.054)];
          for(let j=0;j<v.length-1;j++){
            if(bot){
              const strapBand=[v[j],v[j+1]].map(p=>[-1,1].map(k=>world([p[0]*1.05,p[1]+.029*k,p[2]+.008])));
              skin(strapBand,[94,56,37],rubber,false);
              for(const k of [0,1])lineWorld(strapBand[0][k],strapBand[1][k],.004,brass);
            }else line(v[j],v[j+1],.014,trim,rubber);
          }
          for(const p of [v[2],v[4]])bead(p,.027,brass);
        }
      }
      collar();
      // Hard seams follow each pressure segment; hardware sits on top of the fabric.
      for(const side of [-1,1]){
        const rail=(x,y,z)=>upper([x,y*side,z]);
        if(wall||rush){
          for(let j=0;j<4;j++){
            const d=depth*(1.05+.055*j),z=1.093+j*.094;
            const h=wall?.105:.055;
            line(rail(-d,.021,z),rail(-d,h,z+.019),.009,ink,rubber);
            bead(rail(-d,h,z+.02),.012,brass);
            line(rail(d,.018,z),rail(d,h,z+.019),.008,ink,rubber);
          }
        }
        if(gun||well||echo||matter){
          for(const l of [-1,1])line(rail(l*depth*.86,.07,1.05),rail(l*depth*.91,.119,1.378),.009,brass);
        }
        if(bot){
          const work=(x,h,d)=>hip([-.197+x*.47-d,(.204+x)*side,.898+h-.4*x]);
          plate(work,pad(.089,.099),[87,55,37],.042,rubber);
          plate((u,v,d)=>work(u,v+.05,d+.042),pad(.09,.04),[153,95,46],.012,rubber);
          for(const x of [-.047,.047]){
            line(work(x,-.068,.046),work(x,.058,.059),.009,graphite);
            bead(work(x,.033,.064),.01,brass);
          }
          line(rail(-.19,.06,1.054),rail(-.2,.094,1.37),.023,ink,rubber);
          line(rail(-.21,.061,1.06),rail(-.22,.094,1.37),.006,brass);
          cuff(([x,y,z])=>hip([x-.025,side*(y+.266),z]),.758,.155,.098,.072,graphite,rubber,.34);
          cuff(([x,y,z])=>hip([x-.025,side*(y+.266),z]),.862,.069,.105,.079,brass,ceramic,.38);
        }
      }
      for(const s of [-1,1]){
        const x=s*depth*1.14;
        line(upper([x,-.072,1.046]),upper([x,.072,1.046]),.032,graphite,rubber);
        for(let i=-1;i<=1;i++)line(upper([x+s*.031,.029*i,1.021]),upper([x+s*.031,.029*i,1.066]),.005,trim);
      }
      if(bot||well){
        const badge=(u,v,d)=>upper([-(bot?.206:.151)-d,u,1.31+v]);
        plate(badge,pad(.053,.059),bot?[104,59,36]:ink,.015,rubber);
        clasp((u,v,d)=>badge(u,v,d+.014),.032);
      }
    }
    const crystalSeats=[];
    function collar(){
      if(rush&&typeof FieldArms!=='undefined'&&FieldArms.ready)return FieldArms.yoke(list,world,upper);
      if(matter||echo||gun){
        const neckline=([x,y,z])=>[x,y,z+(matter?.12:.29)*y-.39*x-(matter?.096:echo?.033:0)];
        loft(upper,[[1.432,.121,.141],[1.51,.176,.183],[1.628,.213,.211],[1.64,.196,.193]],gun?dye:accent,fabric,20,.81,neckline);
        loft(upper,[[1.62,.215,.213],[1.629,.215,.213],[1.641,.197,.194]],echo?[238,164,178]:brass,metal,20,.81,neckline);
        // One shoulder mantle, with asymmetric front closure.
        const rows=[],sectors=48;
        for(let j=0;j<=14;j++){
          const u=j/14;
          rows.push(Array.from({length:sectors+1},(_,i)=>{
            const a=T*i/sectors,s=sin(a),c=cos(a);
            const d=(1-u)*(gun?.851+.305*s:echo?.79+.17*s:.63+.13*s);
            const fall=gun?.401-.182*c:echo?.237:.184,fold=.021*d*sin(a*8+u*2);
            const point=[(.163+.138*d+fold)*c-.057*d*gait,
              (.157+(gun?.308:.244)*d+fold)*s,1.526-d*(fall-.068*s+.052*cos(a*3)+.028*wave)];
            const p=upper(imported?.cover?imported.cover(point):point);
            if(matter&&j===9&&i>=8&&i<=16&&i%2===0)crystalSeats[(16-i)/2]=p;
            return world(p);
          }));
        }
        surface(rows,gun?accent:matter?[162,193,178]:[160,64,112],fabric,false,false,3,.79);
        // Use the local tangent of the moving cape for its brooch.
        const pin=rows[5][4],side=unit(sub(rows[5][3],rows[5][5])),up=unit(sub(rows[6][4],rows[4][4]));
        const out=unit(cross(side,up));
        const claspPoint=a=>pin.map((x,i)=>x+.032*(side[i]*cos(a)+up[i]*sin(a))+.012*out[i]);
        for(let i=0;i<14;i++)lineWorld(claspPoint(i*T/14),claspPoint((i+1)*T/14),.004,brass);
        lineWorld(claspPoint(.8),claspPoint(.8+PI),.005,cream);
        for(let i=0;i<sectors;i++){
          lineWorld(rows[0][i],rows[0][i+1],.006,brass);
          lineWorld(rows[1][i],rows[1][i+1],.002,gun?ink:cream);
        }
      }

      if(well){
        const funnel=([x,y,h])=>upper([x,y,h-.27*x]);
        loft(funnel,[[1.235,.144,.169],[1.351,.17,.197],[1.449,.173,.218],[1.48,.15,.156],[1.551,.095,.098],[1.65,.087,.092]],dye,draped,32);
        for(let i=0;i<3;i++)cuff(funnel,1.527+.028*i,.01,.116-.01*i,.118-.01*i,brass,metal,1);
        // A continuous raised gorget. The front folds down to the breastbone
        // while the wide sides bridge over the shoulder joints.
        const rim=(u,i)=>{
          const a=T*i/64,c=cos(a),s=sin(a),notch=max(0,1-abs(s))**4*max(0,c);
          const h=1.432+.095*Math.sqrt(u)+.014*s*s-.184*notch*(1-.46*u)-.043*c-.042*s;
          return world(upper([(.175+.171*u)*c-.052*u,(.172+.392*u)*s,
            h+.006*cos(8*PI*u)+.023*sustained*u*sin(2*a+t*4)]));
        };
        const rows=Array.from({length:25},(_,j)=>Array.from({length:64},(_,i)=>rim(j/24,i)));
        surface(rows,[95,51,104],draped,true,false,3,.63);
        for(const j of [0,6,12,18,23,24])for(let i=0;i<64;i++)
          lineWorld(rows[j][i],rows[j][(i+1)%64],j%24?.003:.007,j===23?cream:brass);
      }
      if(life){
        for(let i=0;i<3;i++){
          const z=1.433+.065*i;
          loft(upper,[[z-.04,.166,.166],[z,.227,.237],[z+.064,.229,.233],[z+.095,.172,.179]],i===2?accent:[122,130,68],quilt,22,1,
            ([x,y,h])=>[x-.037,y,h-.29*x+.299*y*sin(i*2)]);
        }
      }
      if(wall){
        const guard=([x,y,h])=>[x,y,h-.205*x-.055*max(0,x/.28)**3];
        loft(upper,[[1.409,.278,.331],[1.58,.287,.322],[1.621,.271,.319],[1.627,.221,.254],[1.54,.207,.231]],dye,ceramic,18,.55,guard);
        loft(upper,[[1.595,.284,.323],[1.611,.28,.323],[1.618,.271,.319]],rim,metal,18,.55,guard);
        for(const s of [-1,1]){
          const at=(x,v,d)=>upper([.283+d-.24*x,s*(.161+x),1.456+v+.27*x]);
          plate(at,pad(.043,.066),graphite,.019);
          for(const h of [-.033,.033])bead(at(0,h,.019),.009,brass);
        }
      }
      if(bot){
        cuff(upper,1.474,.068,.156,.164,cream,ceramic,.7);
        cuff(upper,1.526,.025,.158,.165,graphite,metal,.7);
        for(const s of [-1,1]){
          const at=(x,h,d)=>upper([.222+d-.37*x,s*(.155+x),1.36+h]);
          plate(at,pad(.041,.052),ink,.012);
          plate(at,pad(.029,.042),[230,157,52],.021);
          line(at(-.031,0,.024),at(.031,0,.024),.005,graphite);
        }
      }
      if(!well)cuff(upper,1.47,life?.068:.135,.115,.116,ink,rubber);
    }

    function helmet(){
      if(rush&&typeof FieldArms!=='undefined'&&FieldArms.ready)return FieldArms.helmet(list,world,head);
      const w=bot?.174:life?.174:wall?.159:rush?.129:.127;
      if(well||life||echo||gun){
        // Glass is trimmed to the same oval as the plated rear shell.
        const visor=([x,y,z])=>head([z,x,y]);
        loft(visor,[[-.028,w*.99,.163],[.005,w*1.03,.172],[.05,w*.979,.164],[.091,w*.79,.131],[.124,w*.48,.081],[.138,w*.23,.035],[.14,.001,.001]],ink,glass,32);
        loft(visor,[[-.04,w*.98,.163],[-.016,w*1.07,.181],[.01,w*1.061,.18],[.023,w*1.03,.173]],ink,rubber,32);
        cuff(visor,.003,.015,w*1.081,.183,echo?accent:brass,metal,1);
        if(g.inspection){
          // Pressure seal, rolled inner trim and the recessed lock lugs.
          loft(visor,[[.014,w*1.05,.176],[.023,w*1.07,.175],[.031,w*1.034,.17],[.033,w,.165]],graphite,rubber,32);
          cuff(visor,.026,.004,w*1.044,.173,echo?accent:brass,metal,1);
          for(let j=0;j<20;j++){
            const a=j*T/20;
            const lock=k=>visor([w*k*cos(a),.17*k*sin(a),.02]);
            tube(lock(.999),lock(1.04),.004,.004,brass,metal,10);
          }
          if(life||echo){
            for(const side of [-1,1]){
              const pin=u=>head([-.027,side*(w+u),-.023]);
              tube(pin(-.019),pin(.007),.031,.033,ink,rubber,28);
              tube(pin(.007),pin(.012),.029,.026,brass,metal,28);
              tube(pin(.012),pin(.014),.021,.021,graphite,ceramic,24);
              tube(pin(.014),pin(.016),.012,.011,accent,metal,16);
            }
          }
        }
        const bands=echo?[[-.155,.061],[-.071,.152],[.06,.15],[.148,.113],[.22,.062],[.29,.001]]:
          [[-.155,.078],[-.106,w*.9],[-.038,w*1.045],[.056,w*1.033],[.134,w*.73],[.185,.013]];
        loft(head,bands.map(([z,x])=>[z,x,x*1.03,echo?-.054-.13*max(0,z/.29)**2:-.056]),life?brass:echo?accent:dye,metal,20);
        if(echo)for(let i=-6;i<6;i++){
          const arc=n=>head([.144*cos(n*.213),0,.177*sin(n*.213)]);
          line(arc(i),arc(i+1),.007,accent,6);
        }
        if(gun&&g.inspection){
          // Follow the double curvature of the faceplate instead of spanning
          // its free space with a rigid, straight aiming strip.
          const sight=(a,d=0)=>visor([w*1.033*sin(a),.013,.144*cos(a)+d]);
          for(let i=-9;i<9;i++){
            const a=sight(i*.068),b=sight((i+1)*.068);
            line(a,b,.006,graphite,metal);
            if(i!==0&&i!==-1)line(sight(i*.068,.005),sight((i+1)*.068,.005),.0027,brass,6);
          }
          bead(sight(0),.007,cream,6);
        }else if(gun)line(head([.145,-.088,.013]),head([.145,.088,.013]),.005,brass,6);
      }else if(matter){
        loft(head,[[-.162,.054,.064,.078],[-.052,.162,.121],[.087,.155,.154],[.169,.108,.098,-.046],[.204,.006,.006,-.056]],accent,metal,8,.84,null,true);
        loft(head,[[-.132,.008,.006,.135],[.019,.057,.119,.119],[.125,.014,.062,.105]],ink,glass,6,.68,null,true);
        if(g.inspection){
          for(const s of [-1,1]){
            const edge=[[-.132,.008,.006,.135],[.019,.057,.119,.119],[.125,.014,.062,.105]]
              .map(([z,x,y,f])=>head([f+x*.626,s*y*.922,z]));
            line(edge[0],edge[1],.003,brass);line(edge[1],edge[2],.003,brass);
            bead(edge[1],.007,graphite);
            for(let i=0;i<3;i++){
              const z=-.01-.018*i;
              line(head([.052,s*.139,z]),head([.014,s*.154,z+.009]),.004,ink);
            }
          }
        }
      }else{
        const q=bot||wall?.55:.81;
        const shape=([x,y,z])=>[x-(rush?.16:0)*max(0,z/.17)**2,y,z+(rush?-.26*x:0)];
        loft(head,[[-.154,.064,.08],[-.111,.136,w*.9],[-.053,.163,w],[.048,.17,w*1.04],[.12,.142,w*.91],[.16,.094,w*.64],[.177,.003,.003]],bot?cream:dye,ceramic,20,q,shape);
        const h=wall?.048:bot?.108:.073;
        if(g.inspection){
          const seal=h+.013;
          loft(head,[[-seal,.05,w*.64,.104],[-seal*.72,.082,w*.955,.102],[seal*.61,.081,w*.955,.102],[seal,.054,w*.78,.096]],graphite,rubber,28,q,shape);
          for(const s of [-1,1]){
            const rail=u=>head(shape([.104+.052*sp(cos(u),q),w*.70*sp(sin(u),q),s*(h+.004)]));
            for(let i=-16;i<16;i++)line(rail(i*.089),rail((i+1)*.089),.0028,brass);
          }
        }
        loft(head,[[-h,.05,w*.63,.105],[-h*.72,.083,w*.9,.103],[h*.61,.085,w*.94,.104],[h,.054,w*.74,.097]],ink,glass,20,q,shape);
        if(wall)line(head([.194,-.086,0]),head([.194,.086,0]),.009,brass,6);
        if(rush)for(const s of [-1,1])for(let j=0;j<2;j++){
          const at=seg(head([.079,s*.108,.012-.068*j]),head([-.296,s*.14,.163-.079*j]));
          loft(at,[[0,.021],[.46,.049,.031],[1,.002]],j?dye:cream,ceramic,7,.65,null,true);
        }
      }
      if(bot||wall||rush){
        const port=(u,v,d)=>head([-(bot||wall?.165:.176)-d,u,v+.006]);
        plate(port,pad(w*.59,.055),graphite,.014,metal);
        for(let i=-1;i<=1;i++)line(port(-w*.38,i*.017,.016),port(w*.38,i*.017,.016),.004,ink);
        for(const s of [-1,1]){
          bead(port(w*.46*s,0,.017),.007,brass);
          line(head([-.144,.076*s,.106]),head([-.054,.076*s,.166]),.006,wall?ink:brass);
        }
      }
      for(const s of [-1,1]){
        const ear=x=>head([-.013,s*x,.004]);
        const scale=bot?.08:gun||well?.048:.039;
        if(!life&&!matter&&!echo){
          tube(ear(w*.91),ear(w+.019),scale,scale,ink,rubber,16);
          tube(ear(w+.018),ear(w+.026),scale*.85,scale*.82,brass,metal,16);
          tube(ear(w+.027),ear(w+.03),scale*.62,scale*.62,graphite,ceramic,12);
          if(g.inspection){
            const lug=(u,v,d)=>head([-.013+scale*u,s*(w+d),.004+scale*v]);
            tube(ear(w+.03),ear(w+.032),scale*.48,scale*.46,ink,rubber,36);
            tube(ear(w+.032),ear(w+.034),scale*.26,scale*.22,brass,metal,8);
            tube(ear(w+.034),ear(w+.035),scale*.13,scale*.13,ink,metal,6);
            for(let i=0;i<10;i++){
              const a=T*i/10,x=.71*cos(a),y=.71*sin(a);
              tube(lug(x,y,.026),lug(x,y,.028),scale*.068,scale*.068,ink,metal,8);
            }
            for(let i=-2;i<=2;i++){
              const x=i*.11;
              line(lug(x,.34,.033),lug(x,.45,.033),.0017,cream);
            }
          }
        }
        if(bot)bead(head([.19,s*.064,.002]),.014,[99,233,255],6);
      }
    }
    function bellSleeve(sign,root,elbow,hand){
      const flex=smooth((.642-hypot(...sub(hand,root)))/.25);
      const rows=[],lining=[],shade=[],cols=36,levels=20;
      for(let j=0;j<=levels;j++){
        const v=j/levels,row=[],inside=[],ao=[];
        const flare=smooth(v),mouth=sin(PI*v);
        for(let i=0;i<=cols;i++){
          const u=i/cols,w=sin(PI*u),p=lerp(elbow,hand,.76*u);
          // Creases fan out from the bracelets. Tight, diagonal compression
          // ridges at the crook relax into broad valleys at the hem.
          const fan=u+.105*w*(1-v)+.038*w*sin(PI*v);
          const phase=T*(4.1*fan+.16*v+.047*wave);
          const pleat=sin(phase)+.32*sin(2*phase+.54);
          const pinch=sin(19*v+8*u+3*u*u+flex)*Math.exp(-6*v)*(.48+flex);
          const fold=.024*pleat*(.55+.46*v)+.024*pinch;
          const drop=.317-.181*u+.247*w+.046*flex*w+.019*cos(phase);
          const gather=smooth(v/.26);
          const x=p[0]-(.03+.061*gather)*(1-u)-v*(.12+.071*gait+.032*wave)+.049*mouth*w;
          const y=p[1]+sign*(.044+.04*gather+(.58+.42*gather)*fold+.048*w+.058*flare+.012*wave*mouth);
          const z=p[2]-.018-v*drop+.011*pinch;
          row.push(world([x,y,z]));
          inside.push(world([x+.014*mouth,y-sign*mouth*(.061+.135*u),z+.019*mouth]));
          ao.push(min(1,.92+.16*pleat+.097*pinch-.12*(1-v)));
        }
        rows.push(row);lining.push(inside);shade.push(ao);
      }
      imported.cloth?.bell?.(rows,lining,sign);
      surface(rows,[114,61,109],draped,false,false,.88,1.25,shade);
      surface(lining,[68,35,75],draped,false,false,.88,1.25);
      for(const edge of [rows,lining])for(let j=0;j<levels;j++)
        lineWorld(edge[j][cols],edge[j+1][cols],.0035,brass);
      for(const j of [levels-1,levels])for(let i=0;i<cols;i++)
        lineWorld(rows[j][i],rows[j][i+1],j===levels?.0036:.0016,brass);
    }
    function sleeve(sign,root,elbow,hand){
      const a=seg(root,elbow),b=seg(elbow,hand),w=arm;
      if(imported){
        const lens=imported.sleeve(sign,root,elbow,hand);
        if(well)bellSleeve(sign,root,elbow,hand);
        // The mantle needs both posed sleeves, in the same frame as the torso.
        if(sign===1&&imported.cover)collar();
        if(lens){
          const p=world([0,0,0]),x=world([1,0,0]),y=world([0,1,0]),d=sub(lens,p);
          const dot=v=>v.reduce((sum,k,i)=>sum+(k-p[i])*d[i],0);
          bead([dot(x),dot(y),d[2]],.021,life?[173,255,92]:[90,228,255],6);
        }
        if(matter&&sign===1)crystals(b);
        return;
      }
      const fullness=well?1.65:bot?1.16:life?1.12:1;
      const cloth=([x,y,z],u,j)=>{
        const d=1+.03*sin(6*u+j*.6)+.019*cos(4*u-j);
        return [x*d,y*d,z+.024*sin(3*u-j*.74)*sin(PI*z)]};
      loft(a,[[-.33,w*.45],[-.23,w*.87],[-.14,w*1.05],[.02,w*1.16],[.25,w*1.08]],dye,life?quilt:shell,18);
      loft(a,[[0,w],[.22,w*1.12],[.38,w*1.03],[.54,w*1.06],[.76,w*fullness],[.88,w*.92*fullness],[1,w*fullness]],wall?graphite:dye,life?quilt:fabric,14,1,cloth);
      // A gathered gusset bends between the two limb axes.
      const pivot=seg(lerp(elbow,root,.34),lerp(elbow,hand,.34));
      const ew=w*fullness*.92;
      const center=sub(elbow,pivot([0,0,.5]));
      const joint=p=>pivot(p).map((x,i)=>x+center[i]);
      loft(joint,[[-.24,ew*.18],[-.016,ew*.74],[.21,ew*.94],[.46,ew*.99],[.66,ew*.96],[.91,ew*.78],[1.24,ew*.21]],
        wall||rush?graphite:dye,fabric,16);
      if(!well&&!life){
        const cap=(u,v,d)=>joint([u,sign*(ew*.86+d),.5+v*4]);
        plate(cap,pad(ew*.76,ew*.81),wall||rush?graphite:bot?cream:dye,.019);
        for(const k of [-1,1])bead(cap(k*ew*.46,0,.021),.008,brass);
      }
      loft(b,[[0,w*.91*fullness],[.19,w*fullness],[.32,w*fullness*1.04],[.64,w*fullness*.9],[.83,.081],[1,.069]],dye,fabric,14,.94,cloth);
      if(wall||rush||bot){
        loft(a,[[-.37,w*.56],[-.23,w*1.09],[.13,w*1.28],[.47,w*1.16],[.52,w]],bot?cream:dye,ceramic,16,wall?.36:.8);
        cuff(a,.2,wall?.24:.09,w*1.33,w*1.33,wall?accent:bot?brass:cream,ceramic);
        {
          const pin=x=>a([0,sign*x,.16]);
          tube(pin(w*1.18),pin(w*1.35),w*.49,w*.47,ink,rubber,12);
          tube(pin(w*1.34),pin(w*1.37),w*.38,w*.38,trim,metal,12);
          for(const side of [-1,1])line(a([side*w*.67,sign*w*.99,-.085]),a([side*w*.74,sign*w*1.084,.38]),.006,ink);
        }
      }
      if(wall){
        for(const end of [-1,1]){
          const shoulder=(x,v,d)=>a([(w*1.261+d)*end,x*sign,.08+v*2.68]);
          plate(shoulder,[[-.11,-.067],[.014,-.126],[.18,-.076],[.186,.054],[.089,.118],[-.072,.11]],accent,.029);
          for(const k of [-1,1])bead(shoulder(.038+.098*k,.069,.031),.012,graphite);
          line(shoulder(-.064,-.057,.03),shoulder(.147,-.057,.03),.009,ink);
        }
      }
      if(wall||rush||bot){
        const side=(u,v,d)=>a([u,sign*(w*1.29+d),.136+v*2.87]);
        plate(side,[[-w,-.066],[0,-.119],[w,-.068],[w*.79,.063],[0,.102],[-w*.86,.069]],wall?accent:bot?cream:dye,.026);
        plate((u,v,d)=>side(u,v,d+.026),pad(.46*w,.049),graphite,.011);
        for(let i=-1;i<=1;i++)line(side(-.31*w,.016*i,.043),side(.31*w,.016*i,.043),.004,trim);
        for(const k of [-1,1])bead(side(k*w*.72,0,.027),.009,rim);
      }
      if(!wall&&!rush&&!bot){
        cuff(a,.24,.068,w*1.2,w*1.2,trim,ceramic);
        cuff(a,.325,.036,w*1.17,w*1.17,ink,rubber);
      }
      if(wall||bot||rush||life){
        const d=wall?.193:bot?.143:life?.135:.092,q=wall?.34:.8;
        loft(b,[[.07,w*.85],[.18,d],[.47,d*1.04],[.79,d*.9],[.92,.076]],wall?accent:bot?cream:life?dye:dye,ceramic,16,q);
        cuff(b,.54,.139,d*1.05,d*1.05,life?accent:graphite,metal,q);
        if(bot||life){
          const p=b([0,sign*d,.38]);
          ball(p,[.077,.058,.069],ink,glass);
          bead(b([0,sign*(d+.057),.38]),.026,life?[173,255,92]:[90,228,255],6);
          if(bot&&!sustained)for(const s of [-1,1])line(p,b([.121*s,sign*(d+.026),.32]),.02,graphite);
        }
      }else if(well){
        loft(b,[[0,.126],[.28,.157],[.44,.188],[.49,.062]],dye,fabric,24,.87,
          (p,u,j)=>{const [x,y,z]=cloth(p,u,j);return [x*(1+.065*cos(u*8)),y,z-.08*cos(u*3)*j/3]});
        for(let j=0;j<4;j++)cuff(b,.51+j*.11,.072,.116-j*.007,.116-j*.007,brass,metal,1);
      }else cuff(b,.61,.17,.085,.085,trim);
      if(matter&&sign===1)crystals(b);
      cuff(b,.84,.068,.084,.084,ink,rubber);
      cuff(b,.89,.09,.079,.079,graphite,rubber);
      cuff(b,.93,.023,.082,.082,trim);
    }
    function crystals(b){
      for(let j=0;j<5;j++){
        // Mount the crystal fan on the moving outer seam, above the sleeve.
        const p=crystalSeats[j],axis=unit(sub(upper([-.31+j*.11,.43+.085*j,1.918-.144*j+.05*cast]),p));
        const at=d=>p.map((x,k)=>x+axis[k]*d);
        if(j)tube(crystalSeats[j-1],p,.021,.021,graphite,metal,10);
        tube(at(-.009),at(.026),.035,.029,brass,metal,12);
        gem(at(.022),at(.364-.013*j+.034*cast),.091-.006*j,[174,207,194]);
      }
      for(let j=0;j<3;j++)gem(b([0,.059,.77]),b([.119*(j-1),.157,.01-j*.11]),.072);
    }
    function gauntlet(frame){
      // Follow the hand frame instead of the forearm so the bellows tuck
      // under the cuff and the original tendon pads still flex in view.
      const seal=([x,y,z])=>frame(x,y+.004,z);
      loft(seal,[[-.108,.059,.056],[-.09,.065,.059],[-.083,.058,.05],[-.078,.064,.059],[-.072,.054,.048],[-.066,.058,.052],[-.061,.053,.046],[-.055,.052,.043]],graphite,rubber,18);
      cuff(seal,-.071,.012,.06,.051,brass,metal);
      const at=(u,v,d)=>frame(u,.043+d-.011*(u/.04)**2,v-.036);
      plate(at,pad(.036,.016),wall||rush?dye:graphite,.006);
      line(at(-.018,0,.007),at(.018,0,.007),.002,trim);
      for(const s of [-1,1])bead(at(s*.026,0,.007),.0028,brass);
      for(const u of [-.036,-.012,.015,.042]){
        const knuckle=(x,y,d)=>frame(x+u,.035+d-.002*(x/.01)**2-.23*y,y-(u<-.03?.007:.001));
        plate(knuckle,pad(.010,.01),bot?cream:trim,.003);
        line(knuckle(-.006,0,.003),knuckle(.006,0,.003),.001,graphite);
      }
    }
    return {torso,sleeve,gauntlet,leg(sign,...points){knees.push(points[1]);leg(sign,...points)}};
  }
  return {advance,advanceField,motion,tailor,gesture};
})();
