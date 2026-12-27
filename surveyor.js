// Suit and hand tools share one articulated model in both surface cameras.
const Surveyor=(()=>{
  const tau=Math.PI*2, chalk=[220,212,187],shell=[176,183,169],seal=[24,34,43],
    metal=[107,128,137],orange=[220,84,38],brass=[215,152,78],lit=[112,233,232],
    fabric=8,alloy=8.7,leather=8.8,fold=[58,71,78],palm=[43,49,53],
    enamel=8.6,visor=8.9,midnight=[35,59,75],ice=[216,239,231],cyan=[37,149,165];
  const plus=(a,b)=>a.map((v,i)=>v+b[i]);
  const between=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit=v=>{const length=Math.hypot(...v)||1;return v.map(n=>n/length)};
  const ease=t=>{const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u)};
  const offset=(origin,axis,distance)=>origin.map((v,i)=>v+axis[i]*distance);
  // Hips release before the shoulders; the recovery deliberately takes longer than contact.
  function loadCurve(t,release,finish){
    return ease(t/.29)-1.95*ease((t-release)/(finish-release))+.95*ease((t-.69)/.31);
  }
  // Authored channels are normalised to a whole swing, including the return to guard.
  // Each joint can lead or trail the contact without moving the damage window.
  function motion(t,id,form){
    if(form){
      const stroke=CrewStroke.swing(form,t);
      const {hip,turn,drive,low,high,plant}=stroke;
      return {stroke,hips:hip,shoulders:turn,plant,drive,slam:true,raise:high*1.5,
        shift:[.154*drive-.083*high,.103*hip,-.072-.31*low-.042*drive+.054*high],
        tilt:.13+.85*low+.125*drive-.46*high};
    }
    const pulse=(a,b,c,d)=>ease((t-a)/(b-a))*(1-ease((t-c)/(d-c)));
    const moon=id==='moon',slam=id==='gravity',coil=id==='coil';
    if(slam){
      const raise=pulse(0,.35,.39,.57),plant=pulse(.12,.38,.75,1);
      const drop=pulse(.39,.585,.63,.94),sink=pulse(.46,.60,.68,.94);
      const recoil=pulse(.57,.64,.65,.77);
      return {hips:.4*raise-.43*drop,shoulders:.48*raise-.22*drop,drive:drop,plant,
        shift:[-.062*raise+.148*drop,.04*raise-.048*drop,-.072+.047*raise-.156*sink+.024*recoil],
        tilt:.13-.26*raise+.54*drop-.09*recoil,raise,slam};
    }
    const hips=moon?
      .65*pulse(0,.115,.115,.30)-.89*pulse(.115,.345,.385,.61)+.65*pulse(.41,.685,.7,1):
      pulse(0,.25,.25,.53)-.95*pulse(.28,.52,.63,.98);
    const shoulders=moon?
      .78*pulse(0,.152,.152,.365)-.96*pulse(.17,.39,.445,.69)+.72*pulse(.48,.72,.736,1):
      pulse(0,.32,.32,.59)-.94*pulse(.345,.615,.675,1);
    const drive=moon?pulse(.10,.309,.35,.535)+.83*pulse(.48,.666,.72,.965):
      pulse(.282,.53,.635,.95);
    const plant=moon?pulse(.035,.228,.73,.985):pulse(.09,.375,.685,.986);
    const load=moon?.60:coil?1.1:1;
    return {hips,shoulders,drive,plant,slam:false,raise:0,
      shift:[-.083*load*hips+.077*drive,.082*hips,-.066-.047*load*hips*hips-.032*drive],
      tilt:.125+.18*drive-.056*hips};
  }
  // Build the boot around a contact point on its sole, not the ankle.
  // The trailing foot can roll and pivot while its toe stays put.
  function footPose(g,pose,sign){
    const {plant,raise,stroke}=pose.action;
    const guard=stroke?.lead?stroke:null;
    const lead=guard?sign===guard.lead:sign<0;
    const pace=Math.min(1,(g.speed||0)/4.8),stride=g.stride||0;
    const liftPhase=Math.sin(Math.PI*plant),roll=pose.drive*(1-pace);
    const distance={baton:passes[pose.profile?.id]?.step??.18,moon:.12,coil:.21,gravity:pose.action.stroke?.step??.20}[pose.variant]??.18;
    const baseYaw=guard?sign*(lead?.082:guard.toe):lead?-.11:.33;
    const yaw=(1-pace)*baseYaw-(lead?0:(guard?sign:1)*.24*roll);
    const pivot=lead?.06:.19;
    const x=-.035+(lead?1:-1)*(guard?.split??.1808)+(lead?distance*plant+(pose.track?.travel||0):0)+pivot*Math.cos(baseYaw);
    const y=sign*(guard?.width??.23)+pivot*Math.sin(baseYaw);
    const p=g.gasBattle?.p,c=Math.cos(g.facing||0),s=Math.sin(g.facing||0);
    const terrain=p&&typeof PlanetSurface!=='undefined'?PlanetSurface.height:null;
    const ground=(u,v)=>terrain?terrain(p.x+u*c-v*s,p.y+u*s+v*c):0;
    const level=ground(x,y)-ground(0,0);
    const slope=Math.atan2(ground(x-.16*Math.cos(yaw),y-.16*Math.sin(yaw))-ground(x+.16*Math.cos(yaw),y+.16*Math.sin(yaw)),.32);
    const lift=lead?(guard?Math.min(.092,.026+.17*distance):.074)*liftPhase:0;
    const stepUp=lead&&pose.take ? .034*liftPhase*pose.take.fade : 0;
    const pitch=(1-pace)*(slope+(lead?-.22*liftPhase*(2*plant-1):.37*roll+.044*raise));
    const u=[Math.cos(yaw),Math.sin(yaw),0],v=[-u[1],u[0],0];
    const forward=[u[0]*Math.cos(pitch),u[1]*Math.cos(pitch),-Math.sin(pitch)];
    const normal=cross(forward,v);
    const ankle=offset(offset([x,y,level+lift+stepUp],forward,-pivot),normal,.116);
    const walk=[-.035+.26*sign*Math.sin(stride),sign*.157,.12+.13*Math.max(0,sign*Math.cos(stride))];
    const heel=between(ankle,walk,pace);
    pose.catchStep(sign,heel,[0,0,0]);
    const point=([a,b,h])=>offset(offset(offset(heel,forward,a),v,b),normal,h);
    return {heel,point,yaw,roll:!lead?(pose.action.heel||0)*(1-pace):0,weight:Math.max(.12,1-7*Math.max(0,point([.07,0,-.116])[2]-level))};
  }
  // Finish the braking step before the boots turn to the melee stance.
  function stepWeight(g,k){
    const step=g.crewStep;
    if(!step||step.footwork||k.tool!==0||step.shuffle||(!k.fx&&step.pivot))return 1;
    const brake=step.stop?1-ease((step.stop.time-.32)/.25):0;
    return Math.max(ease(step.move/.36),brake);
  }
  function bootShadows(g,k){
    const feet=g.crewStep?.feet;
    if(feet&&g.crewStep.id===g.gasBattle.swarm?.crew?.major&&(stepWeight(g,k)>.5)){
      return feet.flatMap(f=>[f.x+.066*Math.cos(f.angle),f.y+.066*Math.sin(f.angle),
        f.angle,Math.max(.04,1-f.lift*6)]);
    }
    const pose=bodyPose(g,k),p=g.gasBattle.p;
    const a=k.fx?.yaw??g.facing,c=Math.cos(a),s=Math.sin(a);
    return [-1,1].flatMap(sign=>{
      const foot=footPose(g,pose,sign),[x,y]=foot.point([.08,0,-.116]);
      return [p.x+x*c-y*s,p.y+x*s+y*c,a+foot.yaw,foot.weight];
    });
  }
  // The suit has bulky shoulders and short arms. Retarget the captured
  // spine and limb directions, leaving contact constraints to the rig below.
  function capture(id,t){
    const rows=typeof SloTakes!=='undefined'&&SloTakes[id];
    if(!rows||t<=0||t>=1)return null;
    const f=t*(rows.length-1),i=Math.floor(f),j=Math.min(i+1,rows.length-1);
    const v=between(rows[i],rows[j],f-i).map(n=>n*.001);
    const slam=id==='gravity',low=id==='coil',moon=id==='moon';
    const fade=ease(t/(moon?.126:.226))*(1-ease((t-(moon?.785:.74))/(moon?.215:.26)));
    const [pelvis,chest,bank,bend,gaze,x,y,z]=v;
    const facing=moon?.31:low?.59:slam?.16:.075;
    const turn=chest-facing;
    return {fade,hip:(pelvis-facing)*(slam?.47:.64),chest:turn*(slam?.62:moon?.79:1.07),
      bank:bank*.64,bend,gaze,root:[x,y,z],wrist:v.slice(8,11),
      elbow:unit(v.slice(11,14)),off:unit(v.slice(14,17)),fore:unit(v.slice(17,20)),
      knee:[v[20],v[21]]};
  }
  function fieldCarry(g,k){
    const step=g.surfaceStep;
    if(!step||k?.tool!==1||k.fx||g.first||g.gasBattle?.swarm)return 0;
    return ease(step.gait)*(.32+.68*step.run);
  }
  function bodyPose(g,k){
    const fx=k?.fx,baton=fx?.tool===0,rifle=k?.tool===1;
    const t=baton?(fx.bite||fx.retimed?PersonalRig.phase(fx,g.gasBattle.time):Math.max(0,1-fx.life/(fx.duration||FieldKit.tools[0].interval))):0;
    const variant=baton&&fx.variant||k?.meleeId||(k?.coil?'coil':'baton');
    const active=k?.tool===0&&!!(g.gasBattle?.swarm||k?.meleeId||baton&&fx.variant);
    const dedicated=g.gasBattle?.swarm?.personal&&g.gasBattle.swarm.crew.major;
    const form=dedicated|| (baton&&variant==='gravity'?fx.stroke:null);
    const movement=phase=>dedicated?PersonalRig.stroke(dedicated,phase,baton?fx:null):motion(phase,variant,form);
    const action=active?movement(t):null;
    const previous=fx?.previous??g.gasBattle?.practice?.previous;
    const track=action&&!form&&!previous&&typeof SloActions!=='undefined'?SloActions.sample(variant,t):null;
    const take=action&&!form&&!fx?.classic?capture(variant,t):null;
    const mix=(a,b,amount=1)=>a+(b-a)*take.fade*amount;
    const hips=action?.hips??loadCurve(t,.28,.54),shoulders=action?.shoulders??loadCurve(t,.37,.62);
    const drive=action?.drive??ease((t-.29)/.28)*(1-ease((t-.69)/.31));
    const age=fx?.tool===1?Math.max(0,(fx.duration??.24)-fx.life):0;
    const major=g.gasBattle?.swarm?.crew?.major??g.fieldCrew?.major;
    const style=major==='rush'?1:major==='gun'?-1:0;
    const weaponMotion=dedicated&&rifle?PersonalRig.firingPose(dedicated,g.gasBattle.swarm.personal,g.gasBattle.time):null;
    const pattern=fx?.pattern&&CrewStroke.set[fx.pattern];
    const personalKick={rush:.77,gun:1.38,bot:.34,matter:.2,well:1.03,life:1.13,wall:.52,time:.22};
    const impulse=pattern?pattern.kick:(fx?.recoil??(fx?.enhanced?1.4:1))*(1+.34*style);
    const recoilAt=(peak,len)=>dedicated&&pattern?
      personalKick[dedicated]*ease(age/peak)*(1-ease((age-peak)/len)):
      pattern?pattern.fire.reduce((v,[start])=>{
      const elapsed=age-start;
      return v+ease(elapsed/peak)*(1-ease((elapsed-peak)/len));
    },0)*impulse:0;
    const heavy=fx?.variant==='scatter';
    const carriage=heavy?ease(age/.032)*(1-ease((age-.07)/.28)):0;
    // The stock loads one shoulder before the rib cage yields. The support hand
    // then takes the falling fore-end and lifts it back onto the sight line.
    const compression=heavy?ease((age-.015)/.054)*(1-ease((age-.135)/.25)):0;
    const foldArm=heavy?ease((age-.042)/.095)*(1-ease((age-.17)/.255)):0;
    const sag=heavy?ease((age-.135)/.14)*(1-ease((age-.402)/.195)):0;
    const lift=heavy?ease((age-.315)/.10)*(1-ease((age-.51)/.15)):0;
    const kick=pattern?recoilAt(.034,.117):heavy?1.12*ease((age-.032)/.063)*(1-ease((age-.115)/.16)):rifle&&fx?.tool===1?impulse*ease(age/.042)*(1-ease((age-.042)/.195)):0;
    const absorb=weaponMotion?0:pattern?recoilAt(.072,.158):heavy?1.18*ease((age-.056)/.083)*(1-ease((age-.16)/.33)):rifle&&fx?.tool===1?impulse*ease(age/.083)*(1-ease((age-.083)/.157)):0;
    const brace=rifle?1:0,runTime=fx?.runTime??0;
    const load=fx?.vein?ease(runTime/(usesBorer(k) ? .17 : .065))*ease(fx.life/.12):0;
    const hammer=load*(.34*Math.sin(runTime*77)+.19*Math.sin(runTime*43)+
      (fx?.broken?1.15*Math.sin(fx.vein.cut.age*38)*Math.exp(-fx.vein.cut.age*14):0));
    const shift=action?.shift??[-.115*hips-(heavy?.016:.048)*absorb+.105*load-.035*hammer,.155*hips+.029*absorb,-.10*Math.abs(hips)-.045*brace-.038*absorb-.105*load];
    const battle=g.gasBattle,impact=battle?.impact;
    // Breathing and trailing motion use the simulation clock. Contact only
    // interrupts the pose when the swing actually connected with something.
    const clock=battle?.time||0,elapsed=clock-(fx?.touchTime??-1);
    const settle=active?ease(elapsed/.038)*(1-ease((elapsed-.038)/.115))*(1-ease((t-.84)/.16)):0;
    const rest=active?(1-ease(t/.18)+ease((t-.81)/.19))*(1-Math.min(1,(g.speed||0)/4.8)):0;
    const breath=rest*Math.sin(clock*2.47),swayIdle=rest*Math.sin(clock*1.37);
    const delay=.058*(track?1-ease((t-.88)/.12):1);
    const lag=active?movement(Math.max(0,t-delay)):null;
    let roll=active?.093*shoulders-.14*drive+.066*lag.drive+.018*swayIdle:0;
    if(action){
      const transfer=Math.sin(Math.PI*action.plant);
      shift[0]+=.012*swayIdle-.023*transfer-.022*settle;
      shift[1]+=.031*transfer+.016*swayIdle-.038*lag.drive;
      shift[2]+=.007*breath-.029*transfer-.023*settle;
    }
    if(take){
      const {root,fade}=take;
      roll=mix(roll,take.bank,.76);
      const travel=1-.68*Math.min(1,(g.speed||0)/4.8);
      const sink=variant==='gravity'?.034*drive:variant==='coil'?.034:.021;
      shift[0]+=travel*fade*(.055*drive+.52*root[0]-.04*action.raise);
      shift[1]+=travel*fade*(.66*root[1]-.035*drive);
      shift[2]+=fade*(.72*root[2]-sink+.045*action.raise);
    }
    if(track){
      const scale=1-.7*Math.min(1,(g.speed||0)/4.8);
      for(let i=0;i<3;i++)shift[i]+=scale*track.move[i];
      roll+=track.bank;
    }
    const shouldered=!!(rifle&&battle?.swarm&&battle.mode==='combat');
    const footOffset=(g.footYaw??g.facing)-g.facing;
    const hipTurn=shouldered?Math.atan2(Math.sin(footOffset),Math.cos(footOffset)):0;
    const ageHit=impact?battle.time-impact.time:2;
    // A small hit can rock the shoulders without adding stun, slide or camera kick.
    const force=impact?.kind==='strike'?(impact.small?(impact.material==='quartz'?.84:.69):impact.force??1):0;
    const pulse=(start,peak,end)=>force*ease((ageHit-start)/(peak-start))*(1-ease((ageHit-peak)/(end-peak)));
    // The chest takes the blow first. Weight settles on the catching leg later.
    const recoil=pulse(0,.082,.32)-.27*pulse(.20,.36,.59);
    const shock=pulse(.045,.21,.61),nod=pulse(.06,.15,.37);
    const strain=(battle?.exposure||0)*(.64+.25*Math.sin((battle?.time||0)*7));
    const facing=k?.fx?.yaw??g.facing??0;
    const push=Math.cos(facing)*(impact?.dx||0)+Math.sin(facing)*(impact?.dy||0);
    const sway=-Math.sin(facing)*(impact?.dx||0)+Math.cos(facing)*(impact?.dy||0);
    const weight=.074*shock-.12*pulse(0,.065,.19);
    shift[0]+=weight*push;shift[1]+=weight*sway;shift[2]-=.18*shock+.19*strain;
    let hipYaw=take?mix(.29*hips+.055,take.hip,.79):action ? .29*hips+.055 : .47*hips-.10*brace+hipTurn;
    let torsoYaw=take?mix(.65*shoulders+.09,take.chest,.82):action ? .65*shoulders+.09 : 1.06*shoulders+(shouldered?.52:rifle&&k.ranged==='scatter'?.38:-.31)*brace+(heavy?.055:.19)*absorb+.36*hipTurn;
    if(track){hipYaw+=track.hip;torsoYaw+=track.turn}
    if(form&&action){
      hipYaw=(dedicated?.64:.43)*hips+.055;torsoYaw=shoulders+.09;
      roll=dedicated?.062*hips+action.bank:.16*hips-.074*drive;
    }else if(action&&style){
      // Stagger the hip lead, chest rotation and return around the same contact phase.
      const load=ease(t/.29)*(1-ease((t-.29)/.19));
      const pass=ease((t-.36)/.21)*(1-ease((t-.64)/.31));
      const weight=ease((t-.14)/.26)*(1-ease((t-.54)/.36));
      torsoYaw+=style*(.25*load-.25*pass);
      hipYaw+=style*(.14*load-.19*pass);
      shift[0]+=style*(.037*pass-.029*load);
      shift[1]+=style*(.056*load-.075*pass);
      shift[2]-=(style>0?.052:-.03)*weight;
      roll+=style*(.105*load-.125*pass);
    }else if(rifle&&style&&!weaponMotion){
      torsoYaw+=style*(.095+.14*absorb);
      shift[1]+=style*.047*absorb;
      shift[2]-=style*.032*absorb;
    }
    if(weaponMotion){
      const r=weaponMotion;
      torsoYaw+=r.twist;hipYaw+=r.twist*.29;
      shift[0]+=.38*r.reach-.046*r.load;
      shift[1]+=.036*r.twist;
      shift[2]-=r.sink;
    }else if(pattern){
      const load=ease(age/.098)*(1-ease((age-.20)/.215));
      const braced=fx.pattern==='well'?load:fx.pattern==='wall'?absorb*.45:0;
      torsoYaw+=pattern.cant*(.65*absorb+.24*load);
      shift[0]+=.102*braced-.055*absorb;
      shift[2]-=.13*braced+.036*absorb;
      roll+=pattern.cant*load*.42;
    }
    const walk=g.locomotion||g.surfaceStep,carryWeight=fieldCarry(g,k);
    if(walk){
      const {wave,gait,run,sway,turn,brake}=walk;
      hipYaw+=walk.hipYaw-.065*turn;
      torsoYaw+=walk.chestYaw+.16*turn;
      if(carryWeight){
        hipYaw+=.10*carryWeight;
        const twist=k.ranged==='scatter'?.20:.15;
        torsoYaw+=carryWeight*(twist+.58*walk.chestYaw+.28*turn-torsoYaw);
        shift[2]+=.037*carryWeight;
      }
      shift[0]+=.068*brake;
      shift[1]+=sway;
      shift[2]+=.032-.034*gait-.033*run*gait-.108*brake+.003*Math.sin((g.clock||0)*2.5);
    }else if(g.fitting){
      shift[2]+=.035-.046*g.gait;
    }
    const profile=!assets.character&&typeof CrewSuit!=='undefined'?CrewSuit.motion(g,k):null;
    if(action&&variant==='baton'&&passes[profile?.id]){
      const {turn,drop}=passes[profile.id];
      const load=ease(t/.29)-ease((t-.31)/.205);
      const follow=ease((t-.39)/.215)*(1-ease((t-.66)/.31));
      const pass=ease((t-.27)/.22)*(1-ease((t-.565)/.25));
      torsoYaw+=turn*(load-follow);
      hipYaw+=turn*.42*(load-follow);
      roll+=drop*(.21*follow-.24*load);
      shift[0]+=.19*turn*pass;
      shift[2]+=.12*drop*(follow-load);
    }
    const running=profile?.loco;
    const arms=running?.arms;
    const recorded=profile?.take;
    const swing=recorded?Math.max(profile.gait,running.carry)*(1-recorded.ready):
      arms&&shouldered&&!fx?running.carry:0;
    const strideLoad=action&&arms?Math.max(profile.gait,running.carry)*(1-ease(t/.22)+ease((t-.73)/.27)):0;
    const inertia=running?.load;
    const carrying=swing+strideLoad;
    const fit=running?.style;
    const weightBias=(inertia?.mass||0)*carrying;
    const runBrace=fit?carrying*(fit.brace+.69*profile.runTilt)+weightBias*fit.give*(.058*arms.load-.042*inertia.drop):0;
    const overrun=carrying*(inertia?.reach||0);
    const press=weightBias*(inertia?.press||0);
    if(profile){
      // Keep the pelvis over the feet, let the ribs tip into the load and
      // check the forward travel before the hands finish settling.
      shift[0]-=.057*weightBias+.096*overrun;
      shift[2]+=profile.z-.054*weightBias-.024*press-.042*overrun;
      shift[1]+=profile.sway;
      if(carrying&&fit){
        shift[2]-=weightBias*(fit.brace*.48+.026*arms.load*fit.give);
        // Short legs have less vertical travel before the trailing knee
        // meets the ground. Limit the extra squat, retaining the foot lock.
        const shortLeg=Math.max(0,Math.min(1,(-profile.rise-.052)/.084));
        shift[2]+=shortLeg*weightBias*(.081+.036*arms.load);
        shift[1]+=.031*weightBias*(arms.roll-.48*inertia.rock);
        torsoYaw+=carrying*fit.twist+.064*weightBias*fit.give*inertia.rock;
      }
      shift[0]-=profile.recoil*.08;
      torsoYaw+=profile.twist;
      if(recorded){
        torsoYaw-=.15+.10*recorded.ready;
        shift[1]-=.031*recorded.bank;
      }
      hipYaw-=profile.twist*.23;
      if(strideLoad){
        hipYaw+=strideLoad*running.hipYaw;
        torsoYaw+=strideLoad*((.19*inertia.mass-.17)*arms.drive-.09*arms.swing)
          -weightBias*(.71*running.twist+.23+.13*inertia.turn);
      }
      if(profile.loco&&!action){
        hipYaw+=profile.loco.hipYaw-hipTurn;
        torsoYaw-=.36*hipTurn+(shouldered?.13:0)*profile.gait;
        if(swing)torsoYaw-=swing*(1-(recorded?.blend||0))*((.24+.7*inertia.mass)*running.twist+.033*arms.drive+.025*arms.fold+.12*(running.turn-arms.turn)+.026*arms.roll)
          +weightBias*(.19+.085*inertia.turn);
      }
    }
    const dual=dedicated==='rush'&&rifle&&profile;
    const pair=dual?battle.swarm.personal:null;
    const wrist=side=>PersonalRig.response(pair,battle.time,side);
    const follow=dual?wrist(1).shoulder:0,returning=dual?wrist(-1).shoulder:0;
    const focus=pair?.focus||0;
    if(dual){
      // Decouple the sight line from the existing two-handed rifle kick.
      torsoYaw=.22+.272*focus+.079*(follow-returning)+.042*profile.wave;
      hipYaw=.046+.17*profile.wave+(running?.stance??.38*hipTurn);
      shift[0]=-.047-.017*(follow+returning)-.067*profile.gait+.015*profile.wave;
      shift[1]=.032*profile.wave+.038*(running?.transfer||0)+.032*(running?.turn||0);
      shift[2]=profile.z-.018-.026*focus-.014*(follow+returning);
    }
    if(running?.sideWeight&&!action){
      const w=running.sideWeight;
      shift[0]+=running.fore;
      if(dual){
        shift[1]+=(running.sway-shift[1])*w;
        hipYaw+=w*(.046+running.hipYaw-hipYaw);
        torsoYaw+=.72*running.twist*w;
      }
    }
    if(running&&!action){
      // Ribs follow the pivot at a shorter delay than the belt. The hands
      // still use the weapon bearing, even when the pilot is backing away.
      torsoYaw+=.32*running.stance;
    }
    // Counterbalance the moving grip over the support polygon before solving
    // the legs. Leave the world-space boot anchors and the aim vector alone.
    const balance=inertia?.sink!=null?inertia:null;
    const free=balance?(action?1-ease(t/.19)+ease((t-.79)/.21):1-.84*(g.crewStep?.ready||0)):0;
    if(balance){
      const bias=balance.bias*free,check=balance.check*free;
      shift[0]-=.032*check;
      shift[1]-=.036*bias;
      shift[2]-=.033*balance.sink*(.35+.65*free);
      hipYaw+=.078*bias;
      torsoYaw-=.12*bias+.071*free*balance.torque*balance.turn;
      roll+=.057*bias;
    }
    const contact=Math.min(1,(fx?.contactAge||0)/.20);
    const check=Math.sin(contact*Math.PI)*(1-contact)*(fx?.enhanced?1.35:1);
    const lean=action?action.tilt+(track?.tilt||0)+(take?take.fade*(.39*take.bend+.034*drive-.11*action.raise):0)+.47*strain+.11*shock-.072*settle-.022*breath:.19*drive+(shouldered?.24:.105)*brace-(heavy?.080:.29)*absorb-.18*check+.28*load-.13*hammer+.47*strain+.11*shock;
    function frame([x,y,z],a,b){
      const h=z-.94,forward=x*Math.cos(b)+h*Math.sin(b);
      return [shift[0]+forward*Math.cos(a)-y*Math.sin(a),shift[1]+forward*Math.sin(a)+y*Math.cos(a),
        .94+shift[2]+h*Math.cos(b)-x*Math.sin(b)];
    }
    // Keep a slight knee bend at full reach. A world-locked boot on the
    // downhill side must pull the pelvis with it, not stretch the shin.
    if(action&&dedicated&&profile?.loco&&g.crewStep?.footwork){
      const len=.862+profile.rise+1.22*(profile.pelvisLift||0)-.014;
      for(let pass=0;pass<3;pass++){
        for(const [i,foot] of profile.loco.feet.entries()){
          const y=(i?1:-1)*profile.hips*.67;
          const hip=frame([-.025,y,.925+(profile.pelvisLift||0)+y*profile.loco.hipRoll],hipYaw,0);
          const toe=.116*Math.sin(foot.roll);
          const dx=hip[0]-foot.x+toe*Math.cos(foot.yaw),dy=hip[1]-foot.y+toe*Math.sin(foot.yaw);
          const dz=hip[2]-.116-foot.lift-Math.abs(Math.sin(foot.roll))*(foot.roll<0?.18:.084);
          const span=Math.hypot(dx,dy,dz);
          if(span<=len)continue;
          const correction=(span-len)/span;
          shift[0]-=dx*correction;
          shift[1]-=dy*correction;
          shift[2]-=dz*correction;
        }
      }
    }
    const upper=p=>{
      // Hinge the ribs at the waist. Keep the pelvis on its own rotation.
      const h0=p[2]-.94;
      const ribs=action?[p[0],p[1]*Math.cos(roll)-h0*Math.sin(roll),
        .94+h0*Math.cos(roll)+p[1]*Math.sin(roll)+.006*breath]:p;
      const dip=action&&profile?.id==='rush'?-.18*drive:swing ? swing*(.031*arms.load-.016*arms.catchUp-.136) : 0;
      const v=frame(ribs,torsoYaw+.22*sway*recoil,dual?.11+.081*profile.gait+.72*(running?.sideWeight||0)*(running?.lean||0)-.047*(follow+returning)+.47*strain:lean+(weaponMotion?.bend||0)+dip+runBrace+.156*weightBias+.26*overrun+.045*press+(profile?.lean||0)+(walk?.lean||0)-.115*carryWeight);
      if(walk){
        v[1]+=(p[2]-.94)*(.215*walk.turn-.31*walk.sway-walk.chestRoll+(walk.sideLean||0));
        v[2]+=p[1]*walk.chestRoll;
      }
      if(profile?.loco){
        v[1]-=h0*profile.loco.roll;
        v[2]+=p[1]*profile.loco.roll;
        if(swing){
          const roll=swing*(.045*arms.fold-.024*arms.drive-.047*arms.roll);
          v[1]-=h0*roll;
          v[2]+=p[1]*roll-h0*swing*(.31*arms.compression+.022*arms.load);
        }
      }
      if(!recoil)return v;
      // Rotate around the waist in the incoming direction, independent of stance yaw.
      const along=(v[0]-shift[0])*push+(v[1]-shift[1])*sway,h=v[2]-.94-shift[2];
      const angle=.43*recoil,delta=along*(Math.cos(angle)-1)+h*Math.sin(angle);
      v[0]+=delta*push;v[1]+=delta*sway;v[2]+=h*(Math.cos(angle)-1)-along*Math.sin(angle);
      return v;
    };
    const head=p=>{
      if(dual){
        const neck=upper([.015,0,1.54]),pitch=.105+.073*focus-.027*follow;
        const yaw=.051+.029*profile.wave+.58*(g.lookLead||0);
        const h=p[2]-1.54,x=(p[0]-.015)*Math.cos(pitch)+h*Math.sin(pitch);
        return [neck[0]+.018+x*Math.cos(yaw)-p[1]*Math.sin(yaw),
          neck[1]+x*Math.sin(yaw)+p[1]*Math.cos(yaw),
          neck[2]+h*Math.cos(pitch)-(p[0]-.015)*Math.sin(pitch)];
      }
      if(action){
        const neck=upper([.015,0,1.54]),yaw=.064*shoulders-.095*(shoulders-lag.shoulders)+.12*(g.lookLead||0)+.029*swayIdle;
        const pitch=(dedicated?.165+.15*action.raise:.083)+(track?.look||0)+(take?.fade||0)*.30*(take?.gaze||0)+.13*lag.drive-.075*action.raise+.23*nod+.048*settle-.012*breath;
        const h=p[2]-1.54,x=(p[0]-.015)*Math.cos(pitch)+h*Math.sin(pitch);
        return [neck[0]+x*Math.cos(yaw)-p[1]*Math.sin(yaw),neck[1]+x*Math.sin(yaw)+p[1]*Math.cos(yaw),
          neck[2]+h*Math.cos(pitch)-(p[0]-.015)*Math.sin(pitch)];
      }
      if(walk){
        const neck=upper([.015,0,1.54]);
        const a=.26*walk.turn+.027*walk.wave,pitch=.23*walk.lean+.5*walk.headPitch,h=p[2]-1.54;
        const x=(p[0]-.015)*Math.cos(pitch)+h*Math.sin(pitch);
        return [neck[0]+x*Math.cos(a)-p[1]*Math.sin(a),neck[1]+x*Math.sin(a)+p[1]*Math.cos(a),
          neck[2]+h*Math.cos(pitch)-(p[0]-.015)*Math.sin(pitch)];
      }
      if(!shouldered)return upper(p);
      const neck=upper([.015,0,1.55]),a=(g.lookLead||0)+.18*nod*sway;
      if(swing){
        // Steady the gaze while the shoulders compress and rotate underneath.
        neck[1]-=.065*swing;
        neck[2]+=swing*(.015*arms.load+.013-.32*running.bob);
      }
      const tilt=.24*nod+(recorded?.head||0)+(swing ? .035*swing*arms.bend : 0),x=p[0]-.015,h=p[2]-1.55,dx=x*Math.cos(tilt)+h*Math.sin(tilt);
      return [neck[0]+.083+dx*Math.cos(a)-p[1]*Math.sin(a),neck[1]+.076+dx*Math.sin(a)+p[1]*Math.cos(a),neck[2]+h*Math.cos(tilt)-x*Math.sin(tilt)-.036];
    };
    function socket(point,sign){
      const pos=upper(profile?[point[0],point[1]*profile.width,point[2]]:point);
      if(balance){
        pos[0]+=free*(.054*balance.check-.018*balance.torque*arms.bend);
        pos[2]-=free*balance.torque*(.019*arms.load+.012*sign*arms.roll-.012*arms.catchUp);
      }
      if(dual){
        const load=sign>0?follow:returning;
        pos[0]+=(sign>0?.038:-.008)*focus-.042*load;
        pos[2]+=(sign>0?.038:.031)*focus+.007*load;
        return pos;
      }
      if(action){
        const reach=sign>0?drive:-.54*lag.drive+.36*shoulders;
        pos[0]+=.057*reach-.028*settle;
        pos[2]+=.046*action.raise+.019*reach+.007*breath-.014*settle;
      }
      if(shouldered){pos[2]+=(sign===1?.074:.036);pos[0]+=sign<0?.085:.042}
      if(recorded){
        const arm=sign>0?recorded.right:recorded.left;
        pos[0]+=.045*arm[0]+.026*recorded.forward;
        pos[2]+=.036*arm[2]+.019*recorded.ready;
      }
      if(strideLoad){
        pos[0]+=sign*.061*arms.drive*(strideLoad-.85*weightBias);
        pos[2]+=strideLoad*(sign*.016*arms.fold-.023*arms.load+.009*arms.bend);
      }
      if(swing){
        pos[0]+=swing*(sign*.034*arms.drive-.021+.021*arms.load-.015*arms.catchUp);
        pos[1]-=sign*.021*swing;
        pos[2]+=swing*(sign*.015*arms.fold-.022-.017*arms.load+.012*arms.bend);
      }
      if(carrying){
        pos[0]+=(sign<0?.054:-.014)*weightBias+.055*overrun;
        pos[2]-=.024*weightBias+.034*press+.028*overrun;
      }
      if(weaponMotion){
        const r=weaponMotion;
        pos[0]+=sign>0?r.reach-.061*r.load:-.32*r.reach+.027*r.load;
        pos[2]-=sign>0?.034*r.load:.014*r.load;
      }
      if(k?.ranged==='scatter'&&rifle){
        if(sign===1){pos[0]-=.090*compression;pos[2]-=.024*foldArm}
        else{pos[0]+=.11-.025*foldArm;pos[1]+=.075}
      }
      return pos;
    }
    function catchStep(sign,heel,knee){
      if(!force||ageHit>=.61)return;
      const lead=sign===impact.foot;
      const progress=ease((ageHit-(lead?.022:.188))/(lead?.19:.22));
      const lift=Math.sin(Math.PI*progress)*force;
      const lag=Math.min(lead?.25:.37,impact.travel||0)*(1-progress);
      const reach=lead?.15*force*progress*(1-ease((ageHit-.31)/.30)):0;
      const stride=reach-lag;
      heel[0]+=stride*push;heel[1]+=stride*sway;heel[2]+=.145*lift;
      knee[0]+=.5*stride*push+.086*lift;knee[1]+=.5*stride*sway;knee[2]+=.09*lift;
    }
    return {profile,weaponMotion,strideLoad,action,variant,sweepTargets:fx?.sweepTargets,take,track,previous,lag,breath,swayIdle,settle,shouldered,hipTurn,head,shock,strain,catchStep,hip:p=>frame([p[0],p[1],p[2]+(profile?.pelvisLift||0)+p[1]*(walk?.hipRoll??profile?.loco?.hipRoll??0)],hipYaw,0),upper,socket,compression,foldArm,sag,lift,
      hips,shoulders,drive,kick,absorb,carriage,t,brace,load,hammer};
  }
  // Carry the entire hand from the forearm. The shaft passes across the curled
  // fingers; its sweep comes from the upper arm and forearm turning together.
  // Grip centres in suit space. Monotone cubic tangents keep a pass moving through
  // the strike while allowing each component to turn at a different instant.
  // Neutral contact relative to the suit waist, lead step, chest turn and
  // pitch through the pass. Keep these independent of combat tempo and range.
  const passes={
    rush:  {level:.07,step:.25,turn: .20,drop: .01},
    gun:   {level:.02,step:.10,turn:-.13,drop:-.42},
    bot:   {level:.10,step:.12,turn:-.19,drop: .26},
    matter:{level:.04,step:.21,turn: .12,drop:-.21},
    well:  {level:.00,step:.18,turn: .09,drop: .39},
    life:  {level:.09,step:.15,turn:-.11,drop:-.10},
    wall:  {level:.14,step:.13,turn: .22,drop:-.32},
    time:  {level:.00,step:.26,turn: .27,drop: .19}
  };
  const guard=[.395,.335,1.125,.09,.78];
  const swings={
    // Both start and finish at guard. Raon sweeps low through the waist,
    // Sion lifts close to the shoulder and cuts back on a steep diagonal.
    sweep:[[0,...guard],[.17,.14,.58,1.10,1.21,.39],[.31,-.08,.71,.98,2.02,-.215],
      [.405,.36,.75,1.01,1.58,-.13],[.515,.86,.085,.98,.12,-.22],
      [.645,.62,-.36,1.055,-1.34,.18],[.705,.54,-.32,1.05,-1.56,-.08],
      [.86,.43,.055,1.085,-.46,.25],[1,...guard]],
    diagonal:[[0,...guard],[.19,.32,.45,1.27,.68,.63],[.285,.28,.49,1.34,1.73,.52],
      [.41,.48,.44,1.15,1.40,-.05],[.515,.70,.11,1.06,.12,-.33],
      [.624,.52,-.12,.95,-1.07,-.66],[.712,.45,-.09,.99,-1.32,-.71],
      [.86,.395,.24,1.09,-.25,.13],[1,...guard]],
    // Compact rising return, measured cross-body pass, lifting circle,
    // tucked guard, heavy shoulder lead and fast, long follow-through.
    bot:[[0,...guard],[.28,.18,.49,.95,1.73,-.18],[.417,.46,.55,.96,1.24,-.19],
      [.515,.68,.14,1.06,.06,-.09],[.63,.54,-.15,1.22,-1.32,.33],
      [.77,.48,.02,1.23,-.93,.55],[1,...guard]],
    matter:[[0,...guard],[.23,.24,.60,1.31,1.42,.47],[.345,.12,.71,1.32,1.99,.15],
      [.42,.43,.64,1.21,1.44,-.05],[.515,.84,.08,1.14,.11,-.2],
      [.657,.59,-.31,1.01,-1.42,-.30],[.79,.48,-.02,1.06,-.86,.03],[1,...guard]],
    well:[[0,...guard],[.2,.31,.48,1.12,.94,.21],[.318,.10,.67,1.01,1.85,-.17],
      [.424,.42,.67,1.02,1.41,-.26],[.515,.78,.12,1.16,.08,-.08],
      [.65,.55,-.24,1.39,-1.39,.4],[.76,.49,-.16,1.42,-1.14,.55],[1,...guard]],
    life:[[0,...guard],[.21,.30,.45,1.18,1.08,.28],[.36,.28,.55,1.13,1.77,.18],
      [.44,.44,.52,1.05,1.20,.01],[.515,.71,.15,1.01,.04,-.12],
      [.61,.61,-.16,.96,-1.19,-.25],[.71,.49,-.13,1.02,-1.35,-.18],
      [.82,.36,.19,1.09,-.15,.46],[1,...guard]],
    wall:[[0,...guard],[.22,.18,.63,1.31,1.17,.66],[.36,-.04,.73,1.42,2.03,.45],
      [.433,.38,.74,1.32,1.55,.10],[.515,.79,.13,1.17,.13,-.16],
      [.654,.61,-.29,1.01,-1.36,-.42],[.747,.55,-.26,.98,-1.46,-.34],
      [.88,.43,.15,1.08,-.23,.32],[1,...guard]],
    time:[[0,...guard],[.19,.16,.64,1.12,1.66,.18],[.30,.07,.71,1.16,2,.12],
      [.415,.44,.70,.99,1.48,-.22],[.505,.87,.12,1.04,.10,-.16],
      [.61,.58,-.36,1.22,-1.32,.15],[.69,.51,-.30,1.23,-1.56,.25],
      [.805,.46,.12,1.06,-.24,.25],[1,...guard]],
    baton:[[0,...guard],[.19,.205,.54,1.19,.9,.52],[.30,.06,.66,1.19,1.88,.23],
      [.405,.382,.67,1.12,1.53,-.1],[.515,.75,.095,1.055,.12,-.325],
      [.635,.534,-.284,1.005,-1.19,-.36],[.705,.452,-.266,1.01,-1.39,-.38],
      [.846,.465,.057,1.108,-.52,.12],[1,...guard]],
    moon:[[0,...guard],[.15,.24,.609,1.396,1.39,.71],[.285,.73,.117,1.17,.08,-.055],
      [.414,.496,-.291,.997,-1.33,-.28],[.473,.468,-.255,.999,-1.43,-.17],
      [.625,.759,.083,1.165,-.12,.08],[.755,.32,.615,1.321,1.27,.44],
      [.825,.27,.577,1.294,1.34,.63],[1,...guard]],
    coil:[[0,...guard],[.13,.36,.445,1.026,.54,.56],[.295,.059,.637,1.325,1.84,.71],
      [.382,.203,.718,1.35,1.68,.48],[.523,.773,.086,1.068,.07,-.11],
      [.643,.543,-.315,.918,-1.25,-.24],[.723,.452,-.237,.961,-1.33,-.28],
      [.865,.445,.035,1.043,-.43,.015],[1,...guard]],
    gravity:[[0,.422,.055,1.145,-.34,.72],[.115,.382,.101,1.074,-.35,.59],
      [.30,.38,.116,1.55,-.32,1.39],[.387,.302,.066,1.746,-.23,1.86],
      [.448,.493,.025,1.648,-.11,1.61],[.515,.717,0,1.078,-.052,.45],
      [.565,.735,0,.813,-.035,-.405],[.613,.701,0,.836,-.035,-.347],
      [.67,.663,0,.816,-.036,-.401],[.77,.582,.036,.856,-.15,-.24],
      [.91,.421,.086,1.036,-.32,.29],[1,.422,.055,1.145,-.34,.72]]
  };
  function gripCurve(id,t){
    return sampleGrip(swings[id]||swings.baton,t);
  }
  function sampleGrip(path,t){
    const i=path.findIndex(row=>row[0]>t);
    if(i<=0)return path.at(-1).slice(1);
    const left=path[i-1],right=path[i],dt=right[0]-left[0],u=(t-left[0])/dt;
    function slope(j,c){
      const a=path[j-1],b=path[j],d=path[j+1];
      if(!a||!d)return 0;
      const p=(b[c]-a[c])/(b[0]-a[0]),q=(d[c]-b[c])/(d[0]-b[0]);
      return p*q<=0?0:2*p*q/(p+q);
    }
    return left.slice(1).map((v,j)=>v+(right[j+1]-v)*ease(u)+
      dt*u*(1-u)*((1-u)*slope(i-1,j+1)-u*slope(i,j+1)));
  }
  function swingMount(g,pose){
    const {variant:id,t,action}=pose;
    const slam=action.slam;
    const pace=Math.min(1,(g.speed||0)/4.8),step=Math.sin(g.stride||0)*pace;
    const lead=pose.profile?.id;
    const style=id==='baton'?passes[lead]:null;
    const path=!style?id:lead==='rush'?'sweep':lead==='gun'?'diagonal':lead;
    const [x,y,z,turn,angle]=action.stroke?.grip||gripCurve(path,t);
    const {lag,settle,breath,swayIdle,take}=pose;
    // Lift the return arc before the two axes can become collinear.
    const returnLift=id==='moon'?.49*ease((t-.30)/.13)*(1-ease((t-.61)/.125)):0;
    const arc=!pose.track?0:id==='moon'?.34*ease((t-.30)/.11)*(1-ease((t-.54)/.14)):
      id==='coil'?-.19*ease((t-.32)/.09)*(1-ease((t-.47)/.10)):0;
    // Blend out of the travelling pose during the wind-up. At the
    // attack's contact frame the authored arc is always at full weight.
    const carry=pose.strideLoad,arms=pose.profile?.loco?.arms;
    const pump=arms?.swing||0,fold=arms?.fold||0,bend=arms?.bend||0;
    const load=pose.profile?.loco?.load;
    const mass=load?.mass||0,drag=load?.reach||0,press=load?.press||0;
    const freedom=1-mass;
    const clip=pose.profile?.loco?.melee;
    const blend=clip?.id===id?clip.amount:0;
    const fit=pose.profile?.loco?.style,give=fit?.give??1;
    const [headingBase,headAngle,depth,lateralBias]=fit?.hammer??[-1.08,-.045,.163,.084];
    const [handPitch,reach,drop]=id==='baton'&&fit?fit.baton:[-.27,.14,.322];
    // The wrists move with the chest on contact. The far end keeps
    // descending until both elbows recover, alternating with the lead leg.
    const rock=give*(load?.rock||0),lagDrop=give*(load?.drop||0);
    const travelYaw=slam?headingBase-.23*(load?.turn||0)+.31*drag-.139*rock:id==='moon'?.32:id==='coil'?.38:.24;
    const clearance=Math.max(0,-(pose.profile?.rise||0));
    const travelPitch=slam?headAngle+.065*give*(arms?.load||0)-.192*lagDrop+.077*rock-.33*drag:
      id==='moon'?-.19:id==='coil'?-.29:handPitch;
    const heading=blend?travelYaw+.06*clip.side+.045*clip.reach:travelYaw;
    const elevation=blend?(slam?.046+.14*clip.angle+.032*clip.wrist:
      -.19+.22*clip.angle+.07*clip.fold)+.45*clearance-.10*drag:0;
    const yaw=turn+.045*swayIdle+carry*(travelYaw-turn+.084*pump+blend*(heading-travelYaw));
    let pitch=angle+arc+returnLift+.034*breath+(slam?0:.081*settle)
      +carry*(travelPitch-angle+(.025+.26*freedom*give)*pump*(1-blend)-.043*bend
        +blend*(elevation-travelPitch));
    const center=[x-.046*step,y+.037*step,z+.038*pace*Math.cos(2*(g.stride||0))];
    // The grip follows a stagger or a crouch without applying the torso yaw twice.
    center[0]+=.014*swayIdle-.045*settle;
    center[1]+=.009*breath;
    center[2]+=.022*breath-.15*pose.shock-.24*pose.strain-(slam?0:.027*settle);
    // Keep the trailing forearm outside the curved chest plate on the return.
    const across=slam?0:id==='moon'?ease((t-.216)/.185)*(1-ease((t-.48)/.182)):
      ease((t-.422)/.186)*(1-ease((t-.724)/.187));
    center[0]+=.154*across;
    center[1]+=.052*across;
    if(take){
      const [f,r,h]=take.wrist;
      // The captured hand path contributes height and lateral travel.
      // Keep the virtual grip on its designed arc for the contact frame.
      const free=take.fade*(1-.8*pose.drive);
      center[0]+=free*(.20*(f-.24)-.046*action.raise);
      center[1]+=free*(slam?.11:.28)*r;
      center[2]+=free*(slam?.16*(h-.26):.43*(h-.18))+.54*take.fade*take.root[2];
    }
    if(pose.track)for(let i=0;i<3;i++)center[i]+=pose.track.grip[i];
    if(carry){
      const pivot=pose.socket([.035,.26,1.395],1);
      const travel=slam?[pivot[0]+.316+.035*pump+.19*drag-.034*lagDrop,
          lateralBias+.027*fold+.052*rock-.055*load.turn,
          pivot[2]-depth+.042*arms.load-.052*lagDrop-.018*bend-.047*drag]:
        [pivot[0]+reach+(.13+.149*freedom)*give*pump+.04*fold+.16*drag,pivot[1]+.165+.035*pump,
          pivot[2]-drop+(.053+.065*freedom)*give*pump-.027*bend-.041*mass*press+.38*clearance];
      if(blend){
        // Transfer the measured wrist motion to one rigid virtual handle.
        // For the staff use the near guard for both hands, not the occluded wrist.
        const recorded=slam?
          [pivot[0]+.33+.046*clip.reach+.19*drag,.08+.04*clip.side-.055*load.turn,
           pivot[2]-.18+.045*clip.fold+.021*clip.lift-.038*press-.023*bend]:
          [pivot[0]+.18+.152*clip.reach+.16*drag,pivot[1]+.145+.033*clip.side,
           pivot[2]-.307+.076*clip.fold+.048*clip.lift-.027*bend+.38*clearance];
        for(let i=0;i<3;i++)travel[i]+=blend*(recorded[i]-travel[i]);
      }
      for(let i=0;i<3;i++)center[i]+=(travel[i]-center[i])*carry;
    }
    if(slam&&carry){
      // Bring the head up before the low corner would drag through the ground.
      const minPitch=Math.asin(Math.max(-1,Math.min(1,(.52-center[2])/1.18)));
      if(pitch<minPitch)pitch+=carry*(minPitch-pitch);
    }
    if(id==='baton'){
      // The suit determines the main arc. Only adjust near the contact,
      // leaving the entry and follow-through free to rise or fall.
      const rise=pose.profile?.rise||0;
      const level=.94+rise+(style?.level||0);
      const phase=Math.max(-1,Math.min(1,(t-.515)/.113));
      const pass=ease((t-.308)/.14)*(1-ease((t-.561)/.126));
      const targets=pose.sweepTargets;
      const guide=targets?targets[1]+ease(Math.abs(phase))*(targets[phase<0?0:2]-targets[1]):
        level;
      const adjust=Math.max(-.24,Math.min(.29,.68*(guide-level)));
      const height=level+adjust+phase*(style?.drop||0);
      center[2]+=pass*(.55*rise+.32*adjust);
      const target=Math.asin(Math.max(-.86,Math.min(.86,(height-center[2])/.85)));
      pitch+=pass*(target-pitch);
    }
    const axis=[Math.cos(pitch)*Math.cos(yaw),Math.cos(pitch)*Math.sin(yaw),Math.sin(pitch)];
    const shoulder=sign=>arms?pose.socket([.035,sign*.26,1.395],sign):
      pose.socket([.035+.052*pace,sign*.26+.037*step,1.395+.038*pace*Math.cos(2*(g.stride||0))],sign);
    const handOffset=slam?.103+.042*carry:0;
    const sub=(a,b)=>a.map((v,i)=>v-b[i]);
    const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
    // Both glove anchors belong to the same rigid handle. Project the handle
    // into reach first, so neither arm stretches at the top of the lift.
    const hands=slam?[1,-1]:[1];
    // Keep clearance for a folded forearm as the shoulder rolls through.
    // Shift the rigid handle as one piece, then project onto both reach spheres.
    const unfold=slam?ease((t-.404)/.11)*(1-ease((t-.73)/.19)):across;
    if(lead&&unfold>0){
      const ahead=shoulder(1)[0]+handOffset*axis[0]+(slam?.265:.16);
      const gap=ahead-center[0];
      center[0]+=unfold*.5*(gap+Math.hypot(gap,.048));
    }
    const upper=.295,lower=.255+.091;
    for(let j=0;j<4;j++)for(const sign of hands){
      const reach=sub(offset(center,axis,-sign*handOffset),shoulder(sign));
      const excess=Math.hypot(...reach)-(upper+lower-.037);
      if(excess>0){
        const dir=unit(reach);
        for(let i=0;i<3;i++)center[i]-=excess*dir[i];
      }
    }
    // After reach projection keep the lowest corner of the hammer on
    // or above the local ground plane throughout the impact and rebound.
    if(lead&&slam){
      const floor=.399*Math.cos(pitch)-(pitch<0?1.21:.73)*Math.sin(pitch);
      center[2]=Math.max(center[2],floor);
    }
    function elbowFor(socket,target,sign){
      const v=sub(target,socket),dir=unit(v),dist=Math.max(.001,Math.hypot(...v));
      const along=(upper**2-lower**2+dist**2)/(2*dist);
      const bend=Math.sqrt(Math.max(0,upper**2-along**2));
      const pole=slam?[-.54,sign*(.94+.26*lag.raise),-.88]:[-.59-.25*lag.drive+1.42*across,.91+.23*lag.shoulders,-.83+.25*lag.drive];
      const key=take?between(pole,sign>0?take.elbow:take.off,.18*take.fade):pole;
      const brace=slam?[-.84-.45*press,sign*(.46+.43*press+.29*drag+.33*lagDrop+.29*sign*rock+depth),-1+.21*bend+.27*lagDrop]:
        [-1+.16*pump,sign*.34,-.56-.16*pump];
      if(blend){
        brace[0]+=.31*blend*(sign>0?clip.elbow:clip.off);
        brace[2]+=.18*blend*clip.lift;
      }
      const guide=between(key,brace,carry);
      // As the arms go overhead, keep the bend guide away from the
      // shoulder-to-hand line, including on broad-shouldered suits.
      if(lead&&slam){
        guide[0]+=.78*ease((dir[2]+.08)/.72);
        guide[1]+=sign*.43;
      }
      const normal=unit(offset(guide,dir,-dot(dir,guide)));
      return offset(offset(socket,dir,along),normal,bend);
    }
    function solve(sign){
      const socket=shoulder(sign),grip=offset(center,axis,-sign*handOffset);
      // First find which side of the handle the glove lies on. Solve again
      // to the palm centre so the cuff, wrist and knuckles stay collinear.
      const guide=elbowFor(socket,grip,sign);
      const raw=cross(axis,sub(grip,guide)).map(n=>n*sign);
      let side=unit(raw);
      if(lead){
        // The forearm may align with the shaft. Bias the unnormalised
        // cross product with the glove roll in handle space. Near alignment
        // its influence then fades to zero instead of reversing the hand.
        const ramp=(a,b)=>ease((t-a)/(b-a));
        const roll=slam
          ?sign<0?-1.66+.42*(ramp(.41,.59)-ramp(.69,.9)):
            -.33+.26*ramp(.1,.24)-2.25*ramp(.33,.60)+1.99*ramp(.68,.96)
          :id==='moon'?-1.20-1.14*ramp(.16,.31)+2.08*ramp(.31,.439)-.94*ramp(.59,.74)
          :-.24-1.32*ramp(.12,.31)-.88*ramp(.33,.48)+2.20*ramp(.67,.94);
        const lateral=[-Math.sin(yaw),Math.cos(yaw),0],normal=cross(axis,lateral);
        const target=lateral.map((v,i)=>v*Math.cos(roll)+normal[i]*Math.sin(roll));
        side=unit(offset(raw,target,.48));
      }
      const palm=offset(grip,side,.036);
      const elbow=elbowFor(socket,palm,sign);
      const forward=unit(sub(palm,elbow));
      const wrist=offset(elbow,forward,.255);
      const alongGrip=dot(axis,forward);
      const knuckles=unit(offset(axis,forward,-.82*alongGrip));
      const frame=(u,v,w)=>offset(offset(offset(palm,knuckles,u),side,v),forward,w);
      return {shoulder:socket,elbow,wrist,palmHeel:frame(0,0,-.052),frame,side};
    }
    // Anchor the head and blade to the authored swing plane, even at the pole
    // where the forearm momentarily lines up with the grip.
    const arm=solve(1),side=[-Math.sin(yaw),Math.cos(yaw),0];
    const up=cross(axis,side);
    const at=(f,s=0,h=0)=>offset(offset(offset(center,axis,f),side,s),up,h);
    // Counterbalance with the off arm. The elbow trails the chest, while
    // the palm keeps moving briefly as the torso returns to neutral.
    function freeArm(){
      const root=shoulder(-1),wind=lag.shoulders,open=lag.drive;
      const upperDir=unit([.12+.46*wind-.42*open-.26*step,-.34-.53*open,-.96+.21*open]);
      const openAngle=pose.track?.open||0;
      const armDir=take?unit(between(upperDir,take.off,.38*take.fade)):upperDir;
      const rotate=([x,y,z],a)=>[x*Math.cos(a)-z*Math.sin(a),y,z*Math.cos(a)+x*Math.sin(a)];
      const runArm=unit([-.23-.91*give*pump,-.34,-.97+.25*fold]);
      const off=blend?between(runArm,unit([-.18+.78*clip.off,-.34,-.96+.19*clip.wrist]),blend):runArm;
      const direction=between(rotate(armDir,openAngle),off,carry);
      if(lead){
        const radial=sub(root,pose.upper([.035,0,1.16]));
        const radius=Math.max(.001,Math.hypot(...radial)),outer=unit(radial);
        // Keep the free sleeve outside the breastplate on narrow suits.
        const limit=Math.min(1,(.298**2-upper**2-radius**2)/(2*upper*radius));
        const dir=unit(direction),projection=dot(dir,outer);
        if(projection<limit){
          const tangent=unit(offset(dir,outer,-projection));
          for(let j=0;j<3;j++)direction[j]=outer[j]*limit+tangent[j]*Math.sqrt(1-limit**2);
        }
      }
      const elbow=offset(root,unit(direction),upper);
      let fore=unit([.92-.29*open,.24+.16*wind-.31*open,.15+.37*wind+.21*open+.13*breath-.21*settle]);
      if(take)fore=unit(between(fore,take.fore,.39*take.fade));
      const foreRun=unit([.87,.13-.16*pump,.51-.83*give*pump+.13*bend]);
      const foreClip=blend?between(foreRun,unit([.86+.2*clip.wrist,.13-.16*clip.reach,.51-.66*clip.lift+.13*bend]),blend):foreRun;
      fore=unit(between(rotate(fore,openAngle*.59),foreClip,carry));
      const wrist=offset(elbow,fore,.255),palm=offset(wrist,fore,.091);
      const outside=unit(cross(fore,[0,.14+.22*wind,1])),thumb=cross(outside,fore);
      const frame=(u,v,w)=>offset(offset(offset(palm,thumb,u),outside,v),fore,w);
      return {shoulder:root,elbow,wrist,palmHeel:frame(0,0,-.052),frame};
    }
    return {at,grip:center,progress:t,kick:0,arm,support:slam?solve(-1):null,free:slam?null:freeArm()};
  }
  function batonMount(g,pose){
    if(pose.action)return swingMount(g,pose);
    const progress=pose.t,[restYaw,lift]=FieldKit.batonPose(progress,pose.variant);
    const walk=g.surfaceStep;
    const stride=g.stride||0,pace=Math.min(1,(g.speed||0)/4.8);
    const step=walk?walk.wave:Math.sin(stride)*pace;
    // Keep the loaded elbow bent. The free arm swings through the full
    // stride while this forearm absorbs the shoulder's vertical travel.
    const weight=walk?.gait||0;
    const drive=weight*(.32+.68*(walk?.run||0));
    const yaw=restYaw+drive*(.105-.12*(walk?.turn||0));
    const wind=ease(progress/.30)*(1-ease((progress-.38)/.23));
    const carry=1-ease(progress/.28)*(1-ease((progress-.69)/.31));
    const ready=g.first?carry:0;
    const pitch=walk?lift+drive*(.425-.48*walk.bob-.028*step):lift+.13*step*carry+.32*ready;
    const shaft=[Math.cos(yaw)*Math.cos(pitch),Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch)];
    const side=[-Math.sin(yaw),Math.cos(yaw),0],vertical=cross(shaft,side);
    const roll=-.15*wind-.90*pose.drive-.18*drive;
    const forearm=vertical.map((v,i)=>-v*Math.cos(roll)+side[i]*Math.sin(roll));
    const back=cross(shaft,forearm);
    const socket=walk?[.035,.26,1.395+walk.bob]:
      [.035+.052*pace,.26+.037*step,1.395+.038*pace*Math.cos(2*stride)];
    const upperArm=unit([-.12-.34*wind+1.17*pose.drive-.42*step*carry+.55*ready,
      .26+.86*wind+.32*pose.drive,-1+.99*wind+.68*pose.drive]);
    const shoulder=pose.upper(socket);
    const loaded=walk?unit([-.12-.33*drive-.18*step+.58*walk.chestYaw,
      .26+.15*drive-.19*walk.turn,-1]):upperArm;
    const elbow=walk?offset(shoulder,loaded,.295):pose.upper(offset(socket,upperArm,.295));
    const wrist=offset(elbow,forearm,.255),palm=offset(wrist,forearm,.091);
    const frame=(u,v,w)=>offset(offset(offset(palm,shaft,u),back,v),forearm,w);
    const grip=frame(0,-.036,0);
    const at=(f,s=0,z=0)=>offset(offset(offset(grip,shaft,f),back,s),forearm,-z);
    return {at,grip,progress,kick:0,arm:{shoulder,elbow,wrist,palmHeel:frame(0,0,-.052),frame}};
  }
  // The front hand carries the fore-end. First solve its height from the elbow
  // and forearm, then pivot the rigid gun about the stock to meet that hand.
  function supportLoad(pose,shoulder,stock,forward,lateral,vertical,aim){
    const upper=.365,lower=.397;
    const flat=forward*Math.cos(aim)-vertical*Math.sin(aim);
    const rise=forward*Math.sin(aim)+vertical*Math.cos(aim);
    const rest=[stock[0]+flat,stock[1]+lateral,stock[2]+rise];
    const d=rest.map((v,i)=>v-shoulder[i]),dist=Math.hypot(...d),axis=unit(d);
    // Lowest comfortable elbow on the two-link reach circle.
    const along=(upper*upper-lower*lower+dist*dist)/(2*dist);
    const bend=Math.sqrt(Math.max(0,upper*upper-along*along));
    const restZ=shoulder[2]+along*axis[2]-bend*Math.hypot(axis[0],axis[1]);
    const elbowZ=restZ-.058*pose.sag+.088*pose.lift;
    // During the catch the elbow starts driving up while the forearm yields.
    // Hand height holds briefly; extension of the forearm then lifts the load.
    const armRise=rest[2]-restZ-.139*pose.sag-.079*pose.lift;
    const handZ=elbowZ+armRise;
    const radius=Math.hypot(forward,vertical);
    const pitch=Math.asin(Math.max(-.999,Math.min(.999,(handZ-stock[2])/radius)))-Math.atan2(vertical,forward);
    const palm=[stock[0]+forward*Math.cos(pitch)-vertical*Math.sin(pitch),stock[1]+lateral,handZ];
    // The elbow lies on the intersection of the upper and lower arm spheres.
    const reach=palm.map((v,i)=>v-shoulder[i]),length=Math.hypot(...reach),dir=unit(reach);
    const center=(upper*upper-lower*lower+length*length)/(2*length);
    const r=Math.sqrt(Math.max(0,upper*upper-center*center));
    const horizontal=Math.hypot(dir[0],dir[1])||1;
    const down=[dir[0]*dir[2]/horizontal,dir[1]*dir[2]/horizontal,-horizontal];
    const drop=Math.max(-r,Math.min(r,(shoulder[2]+center*dir[2]-elbowZ)/horizontal));
    const outward=Math.sqrt(Math.max(0,r*r-drop*drop)),side=[dir[1]/horizontal,-dir[0]/horizontal,0];
    const elbow=shoulder.map((v,i)=>v+center*dir[i]+drop*down[i]+outward*side[i]);
    return {pitch,shoulder,elbow,palmHeel:palm,wrist:offset(palm,unit(elbow.map((v,i)=>v-palm[i])),.080)};
  }
  // Both the fitted gloves and the skeleton use the prop's local frame.
  function gripFrame(at,tool,sign,k,pose){
    if(sign===1)return (u,v,w)=>at(-.015+.25*u+w,.034+v,-.104+u);
    if(tool===1&&pose.profile?.loco){
      // The supporting glove wraps under the prop. Its cuff faces the
      // underside of the forearm instead of sticking out sideways.
      const wide=k.ranged==='scatter';
      return (u,v,w)=>at((wide?.31:.275)+u,(wide?-.018:0)-.82*(v+.032)-.572*w,
        (wide?-.17:-.08)-.572*(v+.032)+.82*w);
    }
    if(tool===1&&k.ranged==='scatter')return (u,v,w)=>at(.310+u,-.018-w,-.170-.033-v);
    return (u,v,w)=>at((pose.shouldered?.285:.235)+u,-w,-.080-.033-v);
  }
  function restArm(shoulder,palmHeel,sign,pose,scatter,carrying=false,hand=between(palmHeel,shoulder,.145)){
    const axis=unit(hand.map((v,i)=>v-shoulder[i]));
    const pole=scatter?[-.32-.97*pose.foldArm,.72-.40*pose.foldArm,-.94+.22*pose.foldArm]:carrying?[-1,sign*.18,-.28]:
      pose.shouldered&&sign>0?[-.64,1.02+.25*pose.kick,-.31]:[-.45,sign*(.55+.30*pose.kick),-.78];
    const dot=pole.reduce((sum,v,i)=>sum+v*axis[i],0);
    const bend=unit(pole.map((v,i)=>v-dot*axis[i]));
    const half=Math.hypot(...hand.map((v,i)=>v-shoulder[i]))*.5;
    const depth=Math.sqrt(Math.max(.0009,(carrying?.288:.365)**2-half**2));
    const elbow=between(shoulder,hand,.5).map((v,i)=>v+bend[i]*depth);
    return {elbow,wrist:hand};
  }
  // Only the field locomotion renderer uses this pose. Both gloves follow
  // the same rigid prop, while the elbows can move independently of it.
  function carryMount(g,k,pose,weight,aim){
    const take=pose.profile?.take;
    const walk=pose.profile?.loco??g.surfaceStep,heavy=k.ranged==='scatter';
    const bob=pose.profile?.loco?0:walk.bob;
    const shoulder=sign=>pose.socket([.035,.26*sign,1.395+bob],sign);
    const rear=shoulder(1),front=shoulder(-1);
    const arms=pose.profile?.loco?.arms;
    const flex=take?1:arms?ease(weight/.36):1;
    const follow=arms?arms.turn:heavy?(walk.carryTurn??walk.turn):walk.turn;
    const lag=walk.turn-follow;
    const step=walk.wave;
    const style=pose.profile?.id;
    const gun=style==='gun',rush=style==='rush';
    const load=walk.load,bulk=load?.mass||0;
    const mass=heavy||k.ranged==='nova'||k.heavySelected;
    const compact=k.ranged==='hush'||k.ranged==='prism';
    // Pivot the whole prop from the moving collar. Keep the pad by the
    // shoulder while changing elevation, even during the braking step.
    const stride=take?1-take.ready:arms?ease(weight/.82):weight;
    const carryYaw=arms?(mass?-.64:compact?-.42:gun?-.39:-.49):(heavy?-.76:-.60);
    const tracked=take?.blend||0,track=take?.track;
    let yaw=stride*(carryYaw+(take?.swing??arms?.swing??0)*(.088-.051*bulk)-.19*lag+.049*follow+(arms?0:.041*step)
      +.14*(load?.reach||0)-bulk*.11*(walk.turn-(load?.turn||0)));
    const drop=mass?-.37:k.ranged==='lance'?-.31:rush?-.46:gun?-.28:-.39;
    const basePitch=arms?aim*(1-stride)+stride*(drop+(.087-.06*bulk)*arms.swing+.032*arms.fold
      -bulk*.097*load.press-.20*load.reach
      -.036*arms.bend+.024*arms.catchUp-.042*Math.abs(follow)):
      aim*(1-weight)+weight*((heavy?-.33:-.44)-.48*walk.bob+(heavy?.012:.022)*step-.085*Math.abs(follow));
    let pitch=take?basePitch+stride*(.18*take.rise+.24*take.lift-.044)
      -.175*pose.sag+.086*pose.lift:basePitch;
    if(tracked){
      const lateral=heavy?-.54:-.45;
      const damping=heavy?.52:1;
      yaw+=tracked*(lateral+damping*(.085*track.side+.046*track.fold)-.16*lag-yaw);
      pitch+=tracked*((heavy?-.60+.39*(track.pitch+.60):track.pitch)-.058*load.press-.15*load.reach-pitch);
    }
    if(walk.style&&stride){
      const {give,ranged}=walk.style;
      const travel=stride*weight;
      yaw+=travel*(ranged[0]+.077*give*load.rock);
      pitch+=travel*(ranged[1]+.05*give*arms.load-.097*bulk*give*load.drop);
    }
    const roll=(heavy?-.12:0)-stride*(.10+.058*follow+(arms?.swing||0)*.049);
    const dir=[Math.cos(pitch)*Math.cos(yaw),Math.cos(pitch)*Math.sin(yaw),Math.sin(pitch)];
    const flat=[-Math.sin(yaw),Math.cos(yaw),0],vertical=cross(dir,flat);
    const right=flat.map((v,i)=>v*Math.cos(roll)+vertical[i]*Math.sin(roll));
    const up=cross(dir,right);
    const kick=take?pose.kick:0;
    const extension=heavy?.45-.045*weight-.071*pose.carriage-.041*pose.foldArm:.38-.055*kick;
    const grip=offset(offset(rear,dir,extension),up,-.04);
    grip[0]+=weight*(.075-.045*step);
    grip[1]+=.042*weight;
    grip[2]-=weight*((heavy?.123:.085)+.38*walk.bob+.044*Math.abs(follow));
    if(arms){
      const fore=.446+(.043-.018*bulk)*arms.swing-.016*arms.bend+.012*arms.catchUp+.064*load.reach;
      const target=offset(offset(rear,dir,fore),up,-.018);
      target[0]+=.109+.012*arms.fold;
      target[1]+=.016-.015*lag;
      if(take){
        target[0]+=(.12-.045*bulk)*take.forward+(.105-.10*bulk)*take.swing;
        target[1]+=.106*take.side;
        target[2]+=.052*take.rise;
        if(tracked){
          const motion=heavy?.034:.145;
          const center=offset(rear,dir,.462+motion*track.reach+.07*load.reach);
          center[1]+=.012+(heavy?.015:.034)*track.side;
          center[2]+=(heavy?.018:.042)*track.lift-.018;
          for(let j=0;j<3;j++)target[j]+=tracked*(center[j]-target[j]);
        }
        // Clamp the movement of the back of the prop to the collar padding.
        const pad=offset(target,dir,-.39);
        const gap=Math.hypot(...pad.map((v,i)=>v-rear[i]));
        if(gap>.186)for(let i=0;i<3;i++)target[i]+=(rear[i]-pad[i])*(1-.186/gap);
      }
      target[2]+=.041+.52*arms.compression+.012*arms.load-.025*bulk*load.press;
      for(let j=0;j<3;j++)grip[j]+=(target[j]-grip[j])*stride;
    }
    const at=(f,s=0,z=0)=>grip.map((v,i)=>v+dir[i]*f+right[i]*s+up[i]*z);
    // During the first step the shoulders are still turning. Bring the
    // entire prop inward before either elbow reaches full extension.
    const frames=[-1,1].map(sign=>gripFrame(at,1,sign,k,pose));
    for(const [i,socket] of [front,rear].entries()){
      const delta=frames[i](-.045,.012,-.022).map((v,j)=>v-socket[j]);
      const span=Math.hypot(...delta);
      if(span>.736)for(let j=0;j<3;j++)grip[j]-=delta[j]*flex*(1-.736/span);
    }
    function solve(sign){
      const socket=sign>0?rear:front;
      const frame=frames[sign>0?1:0];
      const palmHeel=frame(-.045,.012,-.022);
      const d=palmHeel.map((v,i)=>v-socket[i]),span=Math.hypot(...d),axis=unit(d);
      const upper=.365,lower=.397;
      const along=(span*span+upper*upper-lower*lower)/(2*span);
      const radius=Math.sqrt(Math.max(0,upper*upper-along*along));
      const pole=[sign>0?-.64:-.25,sign*(.42+.12*weight),-1];
      if(arms){
        const pump=weight*(1-.72*tracked);
        pole[0]+=pump*(sign*(.35*arms.drive+.13*arms.swing)-.28-.24*arms.bend+.14*arms.catchUp);
        pole[1]+=pump*(sign*(.19+.27*arms.bend+.31*bulk*load.press+.26*load.reach)-.28*arms.fold+.18*lag);
        pole[2]+=pump*(.16-sign*.14*arms.swing);
      }
      if(take){
        const lead=sign>0?take.right:take.left;
        for(let i=0;i<3;i++)pole[i]=.57*pole[i]+.86*lead[i]*(1-(heavy?.47:0)*tracked);
        pole[1]+=sign*(.19+.22*kick);
        pole[0]-=.44*pose.foldArm;
      }
      const bend=unit(offset(pole,axis,-pole.reduce((n,v,i)=>n+v*axis[i],0)));
      const elbow=offset(offset(socket,axis,along),bend,radius);
      const wrist=offset(palmHeel,unit(elbow.map((v,i)=>v-palmHeel[i])),.08);
      if(flex<1){
        // Match the resting sleeve before the carry solver hands it back.
        const rest=restArm(socket,palmHeel,sign,pose,heavy);
        return {shoulder:socket,elbow:between(rest.elbow,elbow,flex),
          wrist:between(rest.wrist,wrist,flex),palmHeel,frame};
      }
      return {shoulder:socket,elbow,wrist,palmHeel,frame};
    }
    return {at,grip,arm:solve(1),support:solve(-1),kick,progress:0};
  }
  // Local tool coordinates: the grip is the origin and the barrel points forward.
  function mount(g,kit,pose=bodyPose(g,kit)){
    const fx=kit?.fx,tool=kit?.tool??-1,live=fx?.tool===tool;
    const personal=g.gasBattle?.swarm?.personal;
    if(personal&&(tool===0||tool===1))return PersonalRig.mount(g,kit,pose);
    if(tool===0)return batonMount(g,pose);
    const kick=pose.kick;
    const walking=pose.profile?.loco?0:g.surfaceStep?.wave??(Math.sin(g.stride||0)*Math.min(1,(g.speed||0)/4));
    if(tool===3&&typeof CollectorAsset!=='undefined'&&usesBorer(kit)){
      const pressure=SloBorer.sampling(kit);
      const {load,kick,buzz,force,fill}=pressure,water=kit.module==='water';
      const weight=water?fill:0;
      const grip=[.408+.044*load-.012*kick,.27-.027*load+.002*buzz,
        1.277+.014*walking-.025*weight+.007*kick+.002*buzz+load*(water?-.047:.04)];
      const pitch=-.18+load*(water?-.24:.14)-weight*.045+.016*kick-.012*force;
      const dir=unit([Math.cos(pitch),-.18,Math.sin(pitch)]);
      const right=unit(cross([0,0,1],dir)),up=cross(dir,right);
      const at=(f,s=0,z=0)=>grip.map((v,i)=>v+dir[i]*f+right[i]*s+up[i]*z);
      return {at,grip,kick:0,borer:pressure};
    }
    if(tool===2&&usesBorer(kit)){
      const rest=[.416,.292,1.29+.014*walking],load=pose.load;
      // Extend first, then let the arms lean into the anchored cutter.
      const reach=fx?.vein?ease(fx.runTime/.095)*ease(fx.life/.12):0;
      const pressure=SloBorer.response(kit);
      const {kick,buzz,torque}=pressure;
      const grip=between(rest,pose.upper([.374-.012*pose.hammer,.295,1.254]),load);
      grip[0]-=.031*kick+.003*buzz;
      grip[1]+=.0024*torque;
      grip[2]+=.006*kick+.0015*buzz;
      const pitch=-(g.tilt||0)+.025*walking;
      const idle=unit([Math.cos(pitch),-.18,Math.sin(pitch)]);
      const delta=fx?.socketTarget?.map((v,i)=>v-grip[i]);
      const dir=delta?unit(between(idle,unit(delta),reach)):idle;
      const right=unit(cross([0,0,1],dir)),up=cross(dir,right);
      const at=(f,s=0,z=0)=>grip.map((v,i)=>v+dir[i]*f+right[i]*s+up[i]*z);
      const length=delta ? .82+(Math.hypot(...delta)-.82)*reach : .82;
      if(length<.62)for(let i=0;i<3;i++)grip[i]-=dir[i]*(.62-length);
      return {at,grip,kick:0,borer:pressure,drillLength:Math.max(.62,length)};
    }
    if(tool===2&&fx?.socketTarget){
      const grip=pose.upper([.33-.085*pose.hammer,.19,1.22+.015*walking]);
      const delta=fx.socketTarget.map((v,i)=>v-grip[i]),dir=unit(delta);
      const right=unit(cross([0,0,1],dir)),up=cross(dir,right);
      const at=(f,s=0,z=0)=>grip.map((v,i)=>v+dir[i]*f+right[i]*s+up[i]*z);
      const length=.76+(Math.hypot(...delta)-.76)*pose.load;
      return {at,grip,kick:0,drillLength:Math.max(.58,length)};
    }
    const scatter=tool===1&&kit.ranged==='scatter';
    const aim=((live?fx.pitch:(kit?.aimPitch??-g.tilt))||0)+(scatter?.155*kick:kick*.23);
    const travel=pose.profile?.loco;
    const delivery=live&&fx.pattern&&CrewStroke.set[fx.pattern];
    if(tool===1&&pose.profile?.take&&!delivery)return carryMount(g,kit,pose,.82*(1-pose.profile.take.ready),aim);
    const carry=travel&&tool===1&&!fx&&travel.carry>.01?travel.carry*.82:fieldCarry(g,kit);
    if(carry)return carryMount(g,kit,pose,carry,aim+(pose.profile?.carryPitch||0));
    const age=delivery?fx.duration-fx.life:0;
    const load=delivery?ease(age/.076)*ease(fx.life/.14):0;
    const swivel=delivery&&fx.pattern==='life'?-.165+.33*ease(age/.135)-.165*ease((age-.14)/.16):0;
    const cant=delivery?delivery.cant*load:scatter?-.12-.045*kick:pose.profile?.id==='rush'?-.18*kick:0;
    const shoulder=pose.socket([.035,.26,1.395+(g.surfaceStep?.bob??(.015*walking))],1);
    const forward=scatter?.45-.071*pose.carriage-.041*pose.foldArm:.38-.055*kick;
    let support=null;
    if(scatter){
      const pace=Math.min(1,(g.speed||0)/4.8);
      const offShoulder=pose.socket(g.surfaceStep?[.035,-.26,1.395+g.surfaceStep.bob]:
        [.035+.052*pace,-.26,1.395+.038*pace*Math.cos(2*(g.stride||0))],-1);
      // Palm heel is offset behind the fingers around the underside of the grip.
      const y=.004,z=-.255;
      support=supportLoad(pose,offShoulder,shoulder,forward+.265,y*Math.cos(cant)-z*Math.sin(cant),y*Math.sin(cant)+z*Math.cos(cant),aim);
    }
    const pitch=support?.pitch??(aim+(tool===1?(pose.profile?.carryPitch||0):0));
    const dir=[Math.cos(pitch)*Math.cos(swivel),Math.cos(pitch)*Math.sin(swivel),Math.sin(pitch)];
    const right=offset(offset([0,0,0],[-Math.sin(swivel),Math.cos(swivel),0],Math.cos(cant)),
      [-Math.sin(pitch)*Math.cos(swivel),-Math.sin(pitch)*Math.sin(swivel),Math.cos(pitch)],Math.sin(cant)),up=cross(dir,right);
    const grip=tool===1?shoulder.map((n,i)=>n+forward*dir[i]-.04*up[i]):
      [.36,.245,1.32+.015*walking];
    const at=(f,s=0,z=0)=>grip.map((n,i)=>n+f*dir[i]+s*right[i]+z*up[i]);
    return {at,grip,kick,support,progress:0};
  }
  // Optional render assets. Decode files once, then publish the complete pack atomically.
  const limbBones=['thigh','shin','foot','upperArm','forearm','hand'];
  const characterBones=new Set(['pelvis','chest','head',...['Left','Right'].flatMap(side=>limbBones.map(bone=>bone+side))]);
  let assets={},assetRevision=0;
  function registerAssets(pack={}){
    const vector=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
    const checkMesh=WorldAssets.validateMesh;
    if(pack.character){
      const parts=Object.entries(pack.character);
      if(!parts.length)throw new TypeError('Empty character asset');
      for(const [bone,faces] of parts){
        if(!characterBones.has(bone))throw new TypeError('Unknown character bone: '+bone);
        checkMesh(faces);
      }
    }
    const equipment=new Map();
    function addItem(id,item){
      checkMesh(item.faces);
      for(const part of ['carriage','pad','bit'])if(item[part]!==undefined)checkMesh(item[part]);
      for(const socket of ['muzzle','tip','nozzle']){
        if(item[socket]!==undefined&&!vector(item[socket]))throw new TypeError('Invalid '+id+' '+socket+' socket');
      }
      equipment.set(id,item);
    }
    if(pack.scatter)addItem('scatter',pack.scatter);
    if(pack.equipment!==undefined){
      if(!pack.equipment||typeof pack.equipment!=='object'||Array.isArray(pack.equipment))
        throw new TypeError('Expected equipment keyed by asset ID');
      for(const [id,item] of Object.entries(pack.equipment))addItem(id,item);
    }
    assets={character:pack.character,equipment};assetRevision++;
  }
  function usesBorer(k){
    return typeof SloBorer!=='undefined'&&!equipmentAsset(k);
  }
  function equipmentAsset(k){
    const items=assets.equipment;
    if(!items?.size)return;
    const id=FieldKit.equipped(k)?.assetId;
    if(id==='collector')return items.get(k.module==='water'?'collectorWater':'collectorGas')??items.get(id);
    return items.get(id);
  }
  function muzzle(g,k){
    if(g.gasBattle?.swarm?.personal){
      const {crew,personal}=g.gasBattle.swarm,m=mount(g,k);
      const outlet=personal.side<0&&m.other||m.at;
      if(crew.major==='rush'&&typeof FieldArms!=='undefined'&&FieldArms.ready)return outlet(.213,0,-.06);
      return outlet(PersonalModels.tips[crew.major]);
    }
    const local=equipmentAsset(k)?.muzzle??[k.ranged==='lance'?.96:.72,0,0];
    return mount(g,k).at(...local);
  }
  function batonTip(g,k){
    return mount(g,k).at(...(equipmentAsset(k)?.tip??(k.fx?.variant==='moon'?[1.38,.21,0]:k.fx?.variant==='gravity'?[.97,0,0]:[.85,0,0])));
  }
  function collectorNozzle(g,k){
    const pose=mount(g,k);
    return pose.at(...(equipmentAsset(k)?.nozzle??[pose.borer?.nozzle??.52,0,0]));
  }
  const bars=(v,count)=>Math.max(0,Math.min(count,Math.ceil(v*count)));
  const airBars=k=>bars((k?.air??FieldKit.airCapacity)/FieldKit.airCapacity,6);
  const sampleBars=k=>bars(k.module==='water'?(k.liquidLitres||0)/4:(k.gasFill||0),8);
  function instrumentState(k){
    return [airBars(k),k?.mods?.cryo,k?.tool===2&&k.drillAngle,k?.tool===3&&sampleBars(k),k?.tool===3&&k.signatureReader,
      k?.tool===3&&k.rotor,k?.tool===3&&k.valve,
      k?.tool===1&&Math.min(5,FieldKit.availableShots(k))].join('/');
  }
  function boneFrame(origin,end){
    const z=unit(end.map((v,i)=>v-origin[i]));
    const x=unit(cross(Math.abs(z[1])<.98?[0,1,0]:[1,0,0],z)),y=cross(z,x);
    return ([a,b,c])=>origin.map((v,i)=>v+x[i]*a+y[i]*b+z[i]*c);
  }
  function model(list,base,g,k,armsOnly=false,yaw=k?.fx?.yaw??(g.first?g.yaw:g.facing),player=true){
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const pose=bodyPose(g,k);
    let joint=null;
    const world=p=>{const [f,r,z]=joint?joint(p):p;return [base[0]+c*f-s*r,base[1]+s*f+c*r,base[2]+z]};
    const character=player&&assets.character;
    const fit=player&&!armsOnly&&pose.profile;
    const skinned=player&&!fit&&!character&&!armsOnly&&typeof SloSuit!=='undefined'&&
      !pose.previous;
    const stage=skinned&&typeof SuitLayers!=='undefined'?(g.suitStage||SuitLayers.stage):0;
    const tailored=stage&&typeof SloEVA!=='undefined'&&SloEVA.ready;
    const rig=[],fused=s=>stage===5||stage===4&&s<0;
    const tint=(start,marine,vest=false)=>{
      if(!marine&&!vest)return;
      for(let j=start;j<list.length;j++){
        const face=list[j];
        if(face.mat===fabric||face.mat===enamel||face.mat===alloy)
          face.color=marine?[29,41,46]:[50,63,72];
      }
    };
    function mesh(faces,place){
      if(!faces)return;
      const transform=v=>world(place(v)),origin=transform([0,0,0]);
      const axes=[[1,0,0],[0,1,0],[0,0,1]].map(v=>transform(v).map((n,i)=>n-origin[i]));
      for(const f of faces){
        const result={...f,p:f.p.map(transform)};
        if(f.normals)result.normals=f.normals.map(n=>unit(origin.map((_,i)=>axes[0][i]*n[0]+axes[1][i]*n[1]+axes[2][i]*n[2])));
        list.push(result);
      }
    }
    function skin(rings,color,mat=0,closed=true,normals=null){
      const n=rings[0].length;
      for(let j=1;j<rings.length;j++)for(let i=0;i<(closed?n:n-1);i++){
        const b=(i+1)%n;
        list.push({p:[rings[j-1][i],rings[j-1][b],rings[j][b],rings[j][i]],color,mat,
          normals:normals&&[normals[j-1][i],normals[j-1][b],normals[j][b],normals[j][i]]});
      }
    }
    function tube(a,b,r1,r2,color,mat=0,n=8){
      const axis=unit(b.map((v,i)=>v-a[i])),side=unit(cross(Math.abs(axis[2])>.9?[0,1,0]:[0,0,1],axis)),up=cross(axis,side);
      const rings=[a,b].map((p,j)=>Array.from({length:n},(_,i)=>world(p.map((v,d)=>v+(j?r2:r1)*(side[d]*Math.cos(tau*i/n)+up[d]*Math.sin(tau*i/n))))));
      let normals=null;
      if(n>=12 && r1>0 && (mat===alloy||mat===enamel||mat===leather)){
        const center=world(a),end=world(b),d=end.map((v,i)=>v-center[i]);
        const taper=(r1-r2)/Math.max(1e-8,d[0]*d[0]+d[1]*d[1]+d[2]*d[2]);
        const row=rings[0].map(p=>unit(p.map((v,i)=>(v-center[i])/r1+d[i]*taper)));
        normals=[row,row];
      }
      skin(rings,color,mat,true,normals);list.push({p:rings[1],color,mat},{p:rings[0].slice().reverse(),color,mat});
    }
    function body(center,radii,color,mat=0,lo=-1.55,hi=1.55,arc=Math.PI,n=12){
      const closed=arc===Math.PI;
      const centerWorld=world(center),basis=[[1,0,0],[0,1,0],[0,0,1]].map(a=>world(plus(center,a)).map((n,i)=>n-centerWorld[i]));
      const normals=[];
      const rows=n>=20?10:5;
      const rings=Array.from({length:rows+1},(_,j)=>{const phi=lo+(hi-lo)*j/rows;normals[j]=[];
        return Array.from({length:closed?n:n+1},(_,i)=>{const a=-arc+2*arc*i/n;
          const u=Math.cos(phi)*Math.cos(a),v=Math.cos(phi)*Math.sin(a),h=Math.sin(phi);
          normals[j].push(unit(basis[0].map((b,d)=>b*u/radii[0]+basis[1][d]*v/radii[1]+basis[2][d]*h/radii[2])));
          return world(plus(center,[radii[0]*u,radii[1]*v,radii[2]*h]));});});
      skin(rings,color,mat,closed,normals);
    }
    // Connected cross-sections follow the limb through its bend. Small asymmetries
    // in each section suggest gathered cloth instead of separate rigid cylinders.
    function sweep(points,radii,color,mat,sides=10,flat=1){
      const tangents=points.map((p,i)=>unit(points[Math.min(i+1,points.length-1)].map((v,d)=>v-points[Math.max(0,i-1)][d])));
      let ref=Math.abs(tangents[0][1])<.86?[0,1,0]:[0,0,1];
      const rings=points.map((p,i)=>{
        const tangent=tangents[i],side=unit(cross(ref,tangent)),up=cross(tangent,side);
        ref=up;
        return Array.from({length:sides},(_,j)=>{
          const a=tau*j/sides,wrinkle=mat===fabric?1+.066*Math.sin(3*a+i*.79)+.036*Math.cos(2*a-i*.57):1;
          return world(p.map((n,d)=>n+radii[i]*wrinkle*(side[d]*Math.cos(a)+flat*up[d]*Math.sin(a))));
        });
      });
      const normals=rings.map((ring,i)=>ring.map((v,j)=>{
        const prev=ring[(j+sides-1)%sides],next=ring[(j+1)%sides];
        const along=rings[Math.min(i+1,rings.length-1)][j].map((b,d)=>b-rings[Math.max(0,i-1)][j][d]);
        return unit(cross(next.map((b,d)=>b-prev[d]),along));
      }));
      skin(rings,color,mat,true,normals);list.push({p:rings[0].slice().reverse(),color,mat},{p:rings.at(-1),color,mat});
    }
    function limb(root,hinge,end,r,color,hideUpper=false){
      const points=[root,between(root,hinge,.19),between(root,hinge,.49),between(root,hinge,.62),between(root,hinge,.69),between(root,hinge,.77)];
      if(!hideUpper){
        sweep(points,[.81,1.06,1,.91,.98,.84].map(v=>v*r),color,fabric,12);
        tube(between(root,hinge,.42),between(root,hinge,.55),r*1.075,r*1.053,midnight,leather,14);
        tube(between(root,hinge,.45),between(root,hinge,.485),r*1.086,r*1.081,orange,enamel,14);
      }
      const start=points.at(-1),finish=between(hinge,end,.27);
      const pleats=Array.from({length:11},(_,i)=>{const t=i/10;return between(between(start,hinge,t),between(hinge,finish,t),t)});
      if(hideUpper){
        // Continue the undersleeve below the bottom edge of the near view.
        const base=plus(hinge,[-.07,0,-.20]);
        sweep([base,between(base,hinge,.59),hinge,between(hinge,finish,.46),finish],
          [r,r*.88,r*.915,r*.93,r*.84],fold,leather,12);
      }else sweep(pleats,pleats.map((_,i)=>(i%2?.77:.95)*r),fold,leather,12);
      sweep([finish,between(hinge,end,.34),between(hinge,end,.51),between(hinge,end,.60),between(hinge,end,.69),end],
        [.83,.98,.94,.84,.90,.72].map(v=>v*r),chalk,fabric,12);
      for(const [a,b,d,tone] of [[.32,.39,1.026,midnight],[.394,.422,1.032,brass],[.69,.77,.936,fold]]){
        tube(between(hinge,end,a),between(hinge,end,b),d*r,(d-.034)*r,tone,alloy,14);
      }
    }
    function glove(frame,relaxed){
      const tip=(u,v,w)=>frame(u*1.12,v*1.07,w);
      const profiles=[[-.058,.028,.012],[-.045,.047,.023],[.006,.057,.027],[.044,.053,.024],[.06,.039,.012]];
      const rings=profiles.map(([u,width,depth])=>Array.from({length:10},(_,j)=>{
        const a=tau*j/10;return world(tip(u,.011+depth*Math.cos(a),-.013+width*Math.sin(a)));
      }));
      skin(rings,fold,leather);list.push({p:rings.at(-1),color:fold,mat:leather},{p:rings[0].slice().reverse(),color:fold,mat:leather});
      for(const u of [-.031,-.004,.024]){
        sweep([tip(u-.005,.028,-.029),tip(u+.003,.037,-.012),tip(u+.006,.030,.014)],
          [.011,.012,.009],chalk,enamel,7);
      }
      for(let i=0;i<4;i++){
        const u=.044-i*.029,len=[.96,1.04,.95,.8][i];
        const curl=relaxed&&pose.action?.25+.082*i+.31*pose.lag.drive+.06*pose.breath:0;
        const path=relaxed
          ? [[.016,.011],[.010,.039],[.002,.059],[-.009,.077],[-.024,.086],[-.036,.088]]
          : [[.016,.011],[.007,.038],[-.010,.052],[-.032,.055],[-.054,.040],[-.067,.022]];
        const finger=path.map(([v,w],j)=>{
          const bend=curl*(j/5)**2;
          return tip(u+(j/5)*(.004-i*.001), (v-.042*bend)*len,(w-.056*bend)*len);
        });
        sweep(finger,[.015,.016,.014,.014,.012,.009].map(v=>v*len),palm,leather,7);
        sweep(finger.slice(0,3),[.016,.017,.014].map(v=>v*len),chalk,fabric,8);
        tube(finger[0],between(finger[0],finger[1],.46),.017*len,.018*len,i===0?orange:metal,enamel);
        tube(finger[3],between(finger[3],finger[4],.74),.0146*len,.013*len,shell,fabric);
      }
      const thumb=[[.012,.021,-.04],[.039,.010,-.060],[.061,-.012,-.053],[.074,-.032,-.034],[.067,-.055,-.012]];
      sweep(thumb.map(q=>tip(...q)),[.023,.021,.018,.016,.012],palm,leather,8);
      sweep([tip(-.039,.036,-.033),tip(.012,.040,-.031),tip(.043,.031,-.018)],[.006,.007,.005],orange,enamel,7);
      sweep(thumb.slice(1,3).map(q=>tip(...q)),[.022,.019],chalk,enamel,8);
    }
    const stride=fit?.loco?fit.phase*Math.PI*2:g.stride||0,pace=Math.min(1,(g.speed||0)/4.8),air=g.airborne||g.jump>.03;
    const bob=fit?.loco?0:(g.locomotion||g.surfaceStep)?.bob??(pace*(g.fitting?.019:.038)*Math.cos(2*stride)),step=fit?.loco?fit.wave:(g.locomotion||g.surfaceStep)?.wave??(Math.sin(stride)*pace);
    const suit=fit&&CrewSuit.tailor(fit,g,pose,bob,{world,list,tube,body,skin});
    const waist=[-.025,(fit?.loco||g.locomotion||g.surfaceStep)?0:-.024*step,.94+bob],chest=(fit?.loco||g.locomotion||g.surfaceStep)?[.035,0,1.30+bob]:[.035+.052*pace,.037*step,1.30+bob];
    if(!armsOnly){
      for(const sign of [-1,1]){
        const swing=step*sign,phase=Math.cos(stride)*sign;
        const thigh=pose.hip(plus(waist,[0,sign*(fit?fit.hips*.67:.135),-.015]));
        const stance=(pose.action?1.13:k?.tool===0?.46:k?.tool===1?1:k?.tool===2?.45+.55*pose.load:0)*(1-pace);
        const knee=[.09+.16*swing+(air?.10:0)-sign*.09*stance+.11*Math.abs(pose.hips)+.06*pose.absorb,
          sign*.165+.085*pose.hips,.51+.075*Math.max(0,swing)+bob-.07*Math.abs(pose.hips)];
        knee[0]+=.17*(pose.shock+pose.strain);knee[2]-=.12*(pose.shock+pose.strain);
        const heel=[-.035+.26*swing-sign*.16*stance,sign*(.157+.065*stance),.12+(air?.11:.13*pace*Math.max(0,phase))];
        if(pose.shouldered){
          const ca=Math.cos(pose.hipTurn),sa=Math.sin(pose.hipTurn);
          const travel=(g.speed||0)>.2?(g.walkYaw??Math.atan2(g.vy,g.vx))-g.facing:0;
          for(const [pt,strideLength] of [[knee,.16],[heel,.26]]){
            const fore=pt[0]-strideLength*swing-sign*.09,lateral=pt[1]+sign*.05;
            pt[0]=ca*fore-sa*lateral+strideLength*swing*Math.cos(travel);
            pt[1]=sa*fore+ca*lateral+strideLength*swing*Math.sin(travel);
          }
        }
        const planted=pose.action&&!air?footPose(g,pose,sign):null;
        const foot=(g.locomotion||g.surfaceStep)?.feet[sign>0?1:0];
        if(foot||g.fitting){
          heel[0]=foot?.x??(.29*swing-.035);
          heel[1]=foot?.y??(sign*.15);
          heel[2]=foot?.z??(.116+.108*g.gait*Math.max(0,phase)**1.8);
          const delta=heel.map((v,i)=>v-thigh[i]),axis=unit(delta);
          const curve=foot?.knee??0;
          const lateral=sign*.137+curve*.9;
          const bend=unit(offset([1,lateral,0],axis,-axis[0]-lateral*axis[1]));
          const span=Math.hypot(...delta);
          const upper=.43,lower=.426;
          const reach=(span*span+upper*upper-lower*lower)/(2*span);
          // The measured bend keeps the pole away from the straight-leg
          // singularity, even if the suit's sole differs from the actor's.
          const geometric=Math.sqrt(Math.max(.00036,upper*upper-reach*reach));
          const measured=foot?.flex!=null?.425*Math.sin(foot.flex*.5):geometric;
          const plantedTurn=foot?.contact?Math.abs(g.surfaceStep?.turn||0):0;
          const flex=geometric+(measured-geometric)*(.76-plantedTurn)*(g.locomotion?.gait??g.surfaceStep?.gait??0);
          for(let i=0;i<3;i++)knee[i]=thigh[i]+axis[i]*reach+bend[i]*flex;
        }else if(planted){
          for(let i=0;i<3;i++)heel[i]=planted.heel[i];
          const delta=heel.map((v,i)=>v-thigh[i]),span=Math.hypot(...delta),axis=unit(delta);
          const flexion=pose.take?pose.take.fade*pose.take.knee[sign<0?0:1]:0;
          const pole=[1,sign*(.29+.88*flexion)+.13*pose.hips,0],bend=unit(offset(pole,axis,-(axis[0]+axis[1]*pole[1])));
          const flex=Math.sqrt(Math.max(.001,.423**2-span**2/4));
          for(let i=0;i<3;i++)knee[i]=(heel[i]+thigh[i])*.5+bend[i]*flex;
        }else if(!air)pose.catchStep(sign,heel,knee);
        const bootPoint=planted?.point??(v=>{
          if(foot||g.fitting){
            const roll=foot?.roll??(g.gait*Math.max(0,phase)*(.4*swing-.18));
            const cos=Math.cos(roll),sin=Math.sin(roll);
            v=[v[0]*cos-v[2]*sin,v[1],v[0]*sin+v[2]*cos];
          }
          const a=pose.hipTurn+(foot?.yaw??(foot?sign*(.17-.115*(g.locomotion||g.surfaceStep).gait):g.fitting?sign*(.26-.18*g.gait):0)),c=Math.cos(a),s=Math.sin(a);
          return [heel[0]+v[0]*c-v[1]*s,heel[1]+v[0]*s+v[1]*c,heel[2]+v[2]];
        });
        if(suit){
          const foot=fit.walk?.feet[sign>0?1:0],move=fit.gait,travel=(g.walkYaw??g.facing)-g.facing;
          const spread=fit.hips*(fit.id==='wall'?1.19:1)+.064*(1-move);
          const turn=pose.hipTurn,dx=foot?.x??0;
          const tracked=fit.loco&&!air;
          const balance=planted?stepWeight(g,k):1;
          if(tracked){
            heel[0]+=(foot.x-heel[0])*balance;
            heel[1]+=(foot.y-heel[1])*balance;
            heel[2]+=(.116+foot.lift-heel[2])*balance;
            pose.catchStep(sign,heel,knee);
          }else if(!air&&(!planted||move)){
            heel[0]=-.04-sign*.11*(1-move)-sign*spread*Math.sin(turn)+dx*Math.cos(travel);
            heel[1]=sign*spread*Math.cos(turn)+dx*Math.sin(travel);
            heel[2]=.116+(foot?.lift||0)*fit.lift+(fit.id==='well'?.051+.021*Math.sin(3*fit.t):0);
            pose.catchStep(sign,heel,knee);
          }
          const baseAngle=planted?.yaw??(turn+sign*.12);
          const deltaYaw=tracked?foot.yaw-baseAngle:0;
          const angle=baseAngle+Math.atan2(Math.sin(deltaYaw),Math.cos(deltaYaw))*balance;
          const roll=(planted?.roll||0)*(1-balance)+(tracked?foot.roll*balance:(foot?.roll||0)*.65);
          // Rotate around the sole using the fore-aft and transverse gradients.
          const pitch=tracked?Math.atan(foot.slope*balance):0;
          const bank=tracked?Math.atan(foot.camber*balance*Math.cos(pitch)):0;
          const cp=Math.cos(pitch),sp=Math.sin(pitch),cb=Math.cos(bank),sb=Math.sin(bank);
          const cr=Math.cos(roll),sr=Math.sin(roll),ca=Math.cos(angle),sa=Math.sin(angle);
          const shoe=([x,y,z])=>{
            const u=x*cr-z*sr,h=.116+z*cr+x*sr+Math.abs(sr)*(roll<0?.18:.084);
            const v=y*cb-h*sb,w=y*sb+h*cb,along=u*cp-w*sp;
            return [heel[0]+along*ca-v*sa,heel[1]+along*sa+v*ca,heel[2]-.116+u*sp+w*cp];
          };
          // The boot rotates about the sole. Its moving ankle must also
          // be the endpoint of the shin when the heel lifts off the ground.
          const ankle=fit.id==='rush'||pitch||bank||roll?shoe([0,0,0]):heel;
          const delta=ankle.map((v,i)=>v-thigh[i]),span=Math.hypot(...delta);
          // Project the knee pole onto the plane normal to the hip-ankle
          // line. Crouching changes the bend, not the length of the leg.
          const kneeYaw=angle+(foot?.pole||0)*.68;
          const axis=unit(delta),pole=[Math.cos(kneeYaw),Math.sin(kneeYaw),0];
          const bend=unit(offset(pole,axis,-axis[0]*pole[0]-axis[1]*pole[1]));
          const segment=.431+fit.rise*.5;
          // Raon's higher pelvis gives more of the extra reach to the shin.
          // Solve both lengths against the rolled boot, keeping the knee
          // forward on the recovery arc without translating the contact foot.
          const femur=segment+(fit.pelvisLift||0)*.4;
          const shin=segment+(fit.pelvisLift||0)*.82;
          const along=span*.5+(femur**2-shin**2)/(2*Math.max(span,.001));
          const flex=Math.sqrt(Math.max(.001,femur**2-along**2));
          for(let j=0;j<3;j++)knee[j]=thigh[j]+axis[j]*along+flex*bend[j];
          suit.leg(sign,thigh,knee,ankle,shoe);
          continue;
        }
        if(character){
          const side=sign===1?'Right':'Left';
          mesh(character['thigh'+side],boneFrame(thigh,knee));
          mesh(character['shin'+side],boneFrame(knee,heel));
          mesh(character['foot'+side],bootPoint);
          continue;
        }
        const start=list.length;
        const bones=skinned&&SloSuit.limb(list,world,'leg',thigh,knee,heel,
          ([x,y,z])=>pose.hip(plus(waist,[x,sign*.135-y,-.015-z])),tailored);
        if(stage)rig.push({leg:bones,sign,boot:bootPoint});
        tint(start,fused(sign));
        if(!bones)limb(thigh,knee,heel,.141,chalk);
        if(k?.mods?.pressure){
          const outer=[0,sign*.116,0];
          tube(plus(between(thigh,knee,.50),outer),plus(knee,outer),.027,.040,metal,alloy);
          tube(plus(knee,outer),plus(between(knee,heel,.50),outer),.039,.024,metal,alloy);
          body(plus(knee,outer),[.071,.040,.073],orange,alloy);
        }
        if(!stage){
          if(bones)joint=p=>{
            const [x,y,z]=p.map((a,i)=>a-knee[i]);
            return bones.pad([x,-y,-z]);
          };
          body(plus(knee,[.076,0,.004]),[.076,.119,.119],seal,leather);
          body(plus(knee,[.105,0,.008]),[.059,.105,.099],chalk,enamel);
          tube(plus(knee,[.148,-.056,.021]),plus(knee,[.148,.056,.021]),.012,.012,orange,enamel);
          if(bones)joint=p=>bones.lower([p[0]-knee[0],knee[1]-p[1],(knee[2]-p[2])/.423]);
          const shin=t=>bones?plus(knee,[.09,0,-.423*t]):plus(between(knee,heel,t),[.105,0,0]);
          sweep([shin(.33),shin(.46),shin(.73),shin(.85)],[.074,.103,.089,.062],midnight,enamel,10,.38);
          joint=null;
        }
        if(stage)continue;
        {
          const pouch=bones?bones.upper([0,-sign*.105,.36]):plus(between(thigh,knee,.385),[0,sign*.102,0]);
          body(pouch,[.123,.08,.13],fold,leather);
          tube(plus(pouch,[-.078,sign*.067,.017]),plus(pouch,[.078,sign*.067,.017]),.021,.021,orange,leather);
        }
        if(skinned)joint=v=>{
          const [x,y,z]=v.map((n,i)=>n-heel[i]);
          const local=[.92*x,.89*y,z];
          return pose.action||pose.shouldered?bootPoint(local):plus(heel,local);
        };
        else if(pose.shouldered||pose.action)joint=v=>bootPoint(v.map((n,i)=>n-heel[i]));
        body(plus(heel,[.055,0,.004]),[.174,.106,.106],fold,leather);
        body(plus(heel,[.088,0,-.054]),[.192,.118,.062],seal,leather);
        body(plus(heel,[.171,0,.001]),[.105,.108,.076],midnight,enamel);
        tube(plus(heel,[0,0,.033]),plus(heel,[0,0,.087]),.111,.109,orange,leather,14);
        if(pose.action){
          // A flat lugged sole makes the heel-to-toe roll visible in profile.
          const sole=[[-.094,.064],[-.066,.101],[.04,.104],[.155,.11],[.215,.096],[.261,.055]];
          const rows=sole.map(([x,w],i)=>{
            const z=i===5?.041:i===4?.008:0;
            return [[-1,-.074],[-.94,-.112],[.94,-.112],[1,-.074],[.82,-.051],[-.82,-.051]]
              .map(([y,h])=>world(plus(heel,[x,y*w,h+z])));
          });
          skin(rows,seal,leather);
          list.push({p:rows[0].slice().reverse(),color:seal,mat:leather},{p:rows.at(-1),color:seal,mat:leather});
          for(const x of [-.058,-.007,.062,.115,.166])
            tube(plus(heel,[x,-.099,-.103]),plus(heel,[x,.099,-.103]),.013,.013,fold,leather);
        }
        for(const f of [-.029,.032,.099,.155])tube(plus(heel,[f,-.10,-.071]),plus(heel,[f,.10,-.071]),.015,.015,palm,leather);
        joint=null;
      }
      if(character){
        mesh(character.pelvis,v=>pose.hip(plus(waist,v)));
        mesh(character.chest,v=>pose.upper(plus(chest,v)));
        mesh(character.head,v=>pose.head(plus([.045,0,1.73+bob],v)));
      }else if(suit)suit.torso();
      else if(!tailored)drawSuit();
      function drawSuit(){
        const start=list.length;
        // The harness and pack share the same rib transform as the pressure layer.
        if(skinned)SloSuit.body(list,world,pose,waist,stage?[.035,0,1.30+bob]:chest);
        tint(start,stage>=4,stage===2);
        joint=pose.hip;
        if(!skinned)body(waist,[.20,.277,.185],seal,leather);
        for(const side of [-1,1]){
          const strap=plus(waist,[.05,.235*side,.013]);
          body(strap,[.12,.073,.075],midnight,leather);
          tube(plus(strap,[-.064,.064*side,0]),plus(strap,[.05,.064*side,0]),.02,.02,brass,alloy);
        }
        joint=pose.upper;
        if(!skinned)body(chest,[.23,.305,.315],chalk,fabric);
        if(!skinned)body(plus(chest,[0,0,.11]),[.235,.307,.139],shell,fabric);
        tube([.01,0,1.51+bob],[.01,0,1.57+bob],stage?.147:.19,stage?.15:.205,seal);
        const head=[.045,0,1.73+bob];
        joint=skinned?p=>pose.head(between([.045,0,(stage?1.519:1.60)+bob],p,stage?.64:.84)):pose.head;
        body(head,[.252,.251,.262],chalk,enamel,-1.55,1.55,Math.PI,24);
        // Raised rear shell rib and contrasting locator lamp are legible in chase view.
        const spine=[[-.13,0,1.94],[-.205,0,1.86],[-.221,0,1.76],[-.207,0,1.66]];
        for(let j=1;j<spine.length;j++)tube(plus(spine[j-1],[0,0,bob]),plus(spine[j],[0,0,bob]),.035,.034,metal);
        tube([-.212,-.13,1.70+bob],[-.212,.13,1.70+bob],.023,.023,seal);
        tube([-.232,-.063,1.70+bob],[-.232,.063,1.70+bob],.012,.012,lit,6);
        body(plus(head,[.009,0,0]),[.259,.258,.269],seal,leather,-.57,.69,1.78,24);
        body(plus(head,[.012,0,0]),[.261,.260,.271],brass,alloy,-.492,.602,1.694,26);
        body(plus(head,[.015,0,0]),[.262,.261,.273],[19,66,85],visor,-.461,.567,1.653,32);
        const crown=(t,w)=>plus(head,[.256*Math.cos(t)*Math.cos(w),.255*Math.sin(w),.266*Math.sin(t)*Math.cos(w)]);
        for(const sign of [-1,1]){
          const rings=Array.from({length:18},(_,i)=>[.13,.249,.277].map(w=>world(crown(.731+i*.157,w*sign))));
          for(let i=1;i<rings.length;i++)for(let j=0;j<2;j++)
            list.push({p:[rings[i-1][j],rings[i-1][j+1],rings[i][j+1],rings[i][j]],mat:enamel,color:j?midnight:orange});
        }
        for(const sign of [-1,1]){
          const ear=d=>[.003,sign*d,1.719+bob];
          for(const [d,r,h,tone,m] of [[.224,.102,.042,seal,leather],[.263,.092,.017,metal,alloy],
            [.28,.078,.012,orange,enamel],[.292,.067,.008,midnight,enamel],[.30,.035,.007,lit,6]]){
            tube(ear(d),ear(d+h),r,r*.97,tone,m,16);
          }
          for(let i=0;i<4;i++){
            const a=tau*(i+.5)/4,q=[.052*Math.sin(a),0,.052*Math.cos(a)];
            tube(plus(ear(.297),q),plus(ear(.304),q),.008,.008,shell,alloy,6);
          }
        }
        joint=pose.upper;
        if(!stage)for(const sign of [-1,1]){
          const tank=[-.26,sign*.18,1.23+bob];
          body(tank,[.112,.108,.294],midnight,enamel);
          const neck=h=>plus(tank,[0,0,h]);
          tube(neck(-.188),neck(.185),.11,.11,k?.mods?.cryo?cyan:chalk,enamel,14);
          for(const h of [-.17,.117]){
            tube(neck(h),neck(h+.049),.117,.117,seal,leather,14);
            tube(neck(h+.012),neck(h+.034),.12,.12,orange,enamel,14);
          }
          tube(neck(.242),neck(.3),.066,.056,brass,alloy);
          tube(neck(.3),neck(.321),.056,.051,metal,alloy);
        }
        // The pack is a chamfered service case, with an inset access cover and webbing.
        function pack(x,y,z,depth,width,h,color,mat){
          const outline=[[-.76,-1],[.76,-1],[1,-.8],[1,.82],[.76,1],[-.76,1],[-1,.82],[-1,-.80]];
          const rings=[[0,.86],[.10,1],[.88,1],[1,.90]].map(([t,scale])=>
            outline.map(([r,v])=>world([x+depth*t,y+r*width*scale,z+v*h*scale+bob])));
          skin(rings,color,mat);list.push({p:rings[0].slice().reverse(),color,mat},{p:rings.at(-1),color,mat});
        }
        if(!stage){
          pack(-.414,0,1.25,.24,.184,.277,midnight,leather);
          pack(-.432,0,1.34,.025,.157,.111,chalk,enamel);
          pack(-.447,0,1.344,.023,.125,.06,seal,leather);
          for(let i=0;i<6;i++)
            pack(-.451,(i-2.5)*.035,1.344,.007,.012,.024,i<airBars(k)?(airBars(k)<=2?orange:lit):fold,i<airBars(k)?6:leather);
          for(const side of [-1,1]){
            pack(-.442,side*.15,1.116,.045,.026,.116,orange,enamel);
            pack(-.429,side*.141,1.468,.059,.036,.031,metal,alloy);
          }
          pack(-.435,0,1.014,.034,.11,.018,chalk,enamel);
          if(k?.mods?.thermal){
            pack(-.466,0,1.23,.046,.163,.182,[177,151,94],alloy);
            for(const side of [-1,1]){
              sweep([[-.46,side*.12,1.35+bob],[-.33,side*.218,1.49+bob],[-.09,side*.252,1.50+bob],[.08,side*.24,1.42+bob]],
                [.023,.025,.024,.021],[179,158,110],fabric,8);
            }
          }
        }
        // Chest survey unit. The lens, sample reader and status bars travel with the torso.
        pack(.185,-.018,1.326,.072,.159,.102,midnight,enamel);
        pack(.244,-.018,1.326,.027,.145,.087,chalk,enamel);
        pack(.261,-.074,1.335,.022,.07,.055,seal,leather);
        const sensor=d=>[d,.061,1.335+bob];
        tube(sensor(.264),sensor(.29),.058,.055,orange,enamel,14);
        tube(sensor(.291),sensor(.307),.046,.042,midnight,alloy,14);
        tube(sensor(.307),sensor(.31),.033,.033,cyan,visor,16);
        for(let j=0;j<3;j++)pack(.284,-.125+j*.013,1.354-j*.018,.006,.048-j*.013,.004,j?lit:brass,6);
        if(stage){
          if(stage<5){
            pack(.171,0,.967,.05,.078,.052,metal,alloy);
            pack(.22,0,.967,.012,.051,.03,midnight,alloy);
          }
          return;
        }
        pack(.179,0,1.036,.051,.094,.054,metal,alloy);
        pack(.225,0,1.036,.018,.062,.03,orange,enamel);
        for(const sign of [-1,1]){
          const strap=[[.115,sign*.21,1.48],[.158,sign*.184,1.40],[.211,sign*.15,1.27],[.169,sign*.152,1.13]];
          sweep(strap.map(pt=>plus(pt,[0,0,bob])),[.03,.032,.031,.028],fold,fabric,8,.62);
          tube([.190,sign*.14,1.22+bob],[.190,sign*.175,1.22+bob],.012,.012,metal,alloy);
        }
        for(const sign of [-1,1]){
          sweep([[.12,sign*.205,1.47+bob],[.014,sign*.223,1.53+bob],[-.16,sign*.221,1.50+bob],[-.34,sign*.168,1.46+bob]],
            [.027,.030,.030,.026],fold,fabric,8,.65);
          tube([-.439,sign*.115,1.29+bob],[-.439,sign*.115,1.32+bob],.015,.015,metal,alloy);
        }
        tube([-.435,-.110,1.425+bob],[-.435,.078,1.425+bob],.009,.009,orange,enamel);
        for(let j=0;j<4;j++)pack(-.432,0,1.066+j*.035,.022,.095,.009,metal,alloy);
        tube([-.27,-.16,1.45+bob],[-.30,-.16,1.75+bob],.013,.009,metal);
        // Helmet umbilical curves back to the air pack.
        const hose=[[-.115,-.207,1.61],[-.22,-.269,1.54],[-.29,-.281,1.44],[-.32,-.215,1.37]];
        sweep(hose.map(h=>plus(h,[0,0,bob])),[.033,.032,.031,.032],seal,leather);
        for(let j=1;j<hose.length;j++)for(const t of [.16,.59]){
          const ring=v=>plus(between(hose[j-1],hose[j],v),[0,0,bob]);
          tube(ring(t),ring(t+.11),.034,.034,t<.2?metal:orange,alloy);
        }
      }
    }
    joint=null;
    const tool=k?.tool??-1,{at,other,arm,support,free,borer,drillLength=.76}=mount(g,k,pose);
    function otherArm(sign){
      if(sign===-1&&support?.grasp)return support;
      if(sign===-1&&free)return free;
      const shoulder=pose.socket(plus(chest,[0,sign*.26,.095]),sign);
      if(borer){
        const [x,y,z]=SloBorer.grip(sign);
        const palmHeel=at(x-.068,y+.039*sign,z);
        const brace=sign<0?1:.7;
        const wrist=at(x-.108-.009*borer.wrist*brace,
          y+sign*(.049+.006*borer.wrist*brace),z-.009-.007*borer.wrist+.0014*borer.torque);
        const chain=restArm(shoulder,palmHeel,sign,pose,false,false,wrist);
        // Rotate the elbow pole around the shoulder-wrist axis. Neither
        // segment length nor the contact frame changes during recoil.
        const axis=unit(wrist.map((v,i)=>v-shoulder[i]));
        const bend=chain.elbow.map((v,i)=>v-shoulder[i]);
        const a=sign*brace*(.125*borer.elbow+.006*borer.buzz);
        const dot=bend.reduce((sum,v,i)=>sum+v*axis[i],0);
        const turn=cross(axis,bend);
        chain.elbow=shoulder.map((v,i)=>v+dot*axis[i]+(bend[i]-dot*axis[i])*Math.cos(a)+turn[i]*Math.sin(a));
        return {shoulder,palmHeel,...chain};
      }
      if(g.fitting||(g.surfaceStep&&(tool<0||tool===0&&sign<0))){
        shoulder[2]+=.009;
        shoulder[1]+=sign*.012;
        const walk=g.locomotion||g.surfaceStep;
        const track=walk?.arms[sign>0?1:0],w=walk?.gait||0,run=walk?.run||0;
        // Rebuild the shoulder-to-elbow and elbow-to-wrist directions
        // independently. Leave room for the suit's flank and utility belt.
        const upper=-.23+w*((track?.upper??0)+.15)+.14*(walk?.brake||0);
        const fore=.18+w*((track?.lower??0)*(.77+.16*run)-.18)+.18*(walk?.brake||0);
        const side=sign*(.317+.08*run)+w*(track?.elbow??0)*1.15;
        const capture=walk?.capture||0;
        let armDir=unit([Math.sin(upper),side,-Math.cos(upper)]);
        if(capture){
          const [x,y,z]=track.upperVec;
          const reach=unit([x,sign*Math.max(.21,sign*y+.18),z]);
          armDir=unit(between(armDir,reach,capture));
        }
        const elbow=offset(shoulder,armDir,.291);
        // Hands only sweep in towards the chest after clearing the hip pockets.
        const inside=Math.min(1,Math.max(0,(elbow[0]+.25*Math.sin(fore)-.105)/.22));
        const acrossBody=sign*(.12-run*.48*inside)+w*(track?.wrist??0)*.60;
        let dir=unit([Math.sin(fore),acrossBody,-Math.cos(fore)]);
        if(capture){
          const [x,y,z]=track.foreVec;
          const reach=unit([x,sign*Math.max(sign*y,elbow[0]+x*.25>.27?-.56:-.09),z]);
          dir=unit(between(dir,reach,capture));
        }
        const wrist=offset(elbow,dir,.25);
        const handAngle=fore-.12+w*.18*Math.sin((track?.hand??0)-fore);
        const drop=unit(between([Math.sin(handAngle),dir[1]*.65,-Math.cos(handAngle)],dir,capture));
        const center=offset(wrist,drop,.083);
        // In a hanging hand the thumb is forward on both sides.
        const across=unit(cross(drop,[0,1,0])),outside=unit(cross(across,drop)).map(v=>v*sign);
        const frame=(u,v,w)=>offset(offset(offset(center,across,u),outside,v),drop,w);
        return {shoulder,elbow,wrist,palmHeel:frame(0,0,-.052),frame};
      }
      const holding=tool>0;
      const carrying=tool===0;
      const loose=pose.upper([.045-sign*.19*step+.23*Math.abs(pose.shoulders),sign*(.335+.15*pose.drive),(carrying?.825:.90)+bob+.31*Math.abs(pose.shoulders)]);
      const frame=holding?gripFrame(at,tool,sign,k,pose):(u,v,w)=>[loose[0]+u,loose[1]+v*sign,loose[2]-w];
      if(sign===-1&&support)return {...support,frame:support.frame||frame};
      // The wrist enters the palm opposite the knuckles. The pommel is beside
      // the little finger, so it must not be used as the wrist attachment.
      const palmHeel=carrying?frame(-.009,.014,-.053):frame(-.045,.012,-.022);
      const hand=carrying?frame(-.039,.014,-.104):undefined;
      return {shoulder,palmHeel,frame,...restArm(shoulder,palmHeel,sign,pose,tool===1&&k.ranged==='scatter',carrying,hand)};
    }
    for(const sign of [-1,1]){
      const chain=sign===1&&arm?arm:otherArm(sign);
      const {shoulder,elbow,wrist:hand,palmHeel,frame}=suit&&!chain.grasp&&!borer?CrewSuit.gesture(fit,chain,sign):chain;
      if(borer&&armsOnly){
        SloBorer.cuff(elbow,hand,g.borerParts,mesh);
        continue;
      }
      if(borer){
        tube(hand,palmHeel,.056,.038,seal,leather,16);
        tube(between(elbow,hand,.90),hand,.064,.060,seal,leather,20);
        tube(between(elbow,hand,.924),between(elbow,hand,.961),.065,.065,metal,alloy,20);
      }
      if(suit){
        suit.sleeve(sign,shoulder,elbow,hand);
        if(borer)continue;
        if(chain.grasp){
          PersonalRig.glove(chain,tube,skin,sweep,world,fit.id,pose.kick,list,sign);
          continue;
        }
        tube(hand,palmHeel,.057,.039,seal,leather,16);
        const relaxed=tool<0||sign===-1&&(tool===0&&!support||fit.id!=='gun'&&fit.cast>.4);
        if(typeof SloEVA!=='undefined'&&SloEVA.ready){
          SloEVA.hand(list,world,frame,relaxed,fit.gait*.38*(1-fit.cast));
          suit.gauntlet(frame);
        }else glove(frame,relaxed);
        continue;
      }
      if(character){
        const side=sign===1?'Right':'Left';
        mesh(character['upperArm'+side],boneFrame(shoulder,elbow));
        mesh(character['forearm'+side],boneFrame(elbow,hand));
        if(borer)continue;
        // Glove frames include a grip shear. Use an orthonormal wrist basis for authored geometry.
        if(character['hand'+side]){
          const fingers=unit(frame(.05,0,0).map((v,i)=>v-frame(0,0,0)[i]));
          const across=unit(cross(fingers,frame(0,0,.05).map((v,i)=>v-frame(0,0,0)[i])));
          const up=cross(fingers,across);
          mesh(character['hand'+side],([x,y,z])=>palmHeel.map((v,i)=>v+x*fingers[i]+y*across[i]+z*up[i]));
        }else glove(frame,tool<0||(tool===0&&sign===-1&&!support));
        continue;
      }
      // In first person the eye is just behind the joint. Keep the wrists
      // and hands on their actual poses without drawing the near shoulder.
      const start=list.length;
      const bones=skinned&&SloSuit.limb(list,world,'arm',shoulder,elbow,hand,
        ([x,y,z])=>pose.upper(plus(chest,[x,sign*.26-y,.095-z])),tailored);
      if(stage)rig[sign===-1?0:1].arm=bones;
      tint(start,fused(sign));
      if(bones&&!stage){
        // Hard enamel shoulder patch follows the upper bone, not the camera.
        const patch=(d,x=0,z=0)=>bones.upper([x,-sign*d,.085+z]);
        tube(patch(.105),patch(.119),.071,.069,midnight,enamel,16);
        tube(patch(.119),patch(.123),.055,.055,orange,enamel,16);
        for(const j of [-1,0,1])tube(patch(.125,j*.021-.007,.073),patch(.125,j*.021+.006,-.055),.005,.005,ice,enamel,6);
        tube(bones.upper([0,0,.42]),bones.upper([0,0,.465]),.103,.104,midnight,leather,16);
      }else if(!armsOnly&&!stage){
        body(shoulder,[.134,.139,.144],midnight,leather);
        const cap=plus(shoulder,[0,.051*sign,.025]);
        body(cap,[.14,.11,.132],chalk,enamel,-.76,1.55,Math.PI,16);
        const badge=(h,d)=>plus(cap,[0,d*sign,h]);
        tube(badge(.006,.09),badge(.006,.113),.073,.068,midnight,enamel,14);
        tube(badge(.006,.114),badge(.006,.117),.056,.056,orange,enamel,14);
        for(const i of [-1,0,1])tube(plus(cap,[i*.022-.007,.12*sign,-.014]),plus(cap,[i*.022+.007,.12*sign,.025]),.005,.005,ice,enamel,5);
      }
      if(!bones)limb(shoulder,elbow,hand,.110,chalk,armsOnly);
      if(borer){
        if(tailored)rig[sign===-1?0:1].externalHand=true;
        continue;
      }
      tube(between(elbow,hand,.79),between(elbow,hand,.88),.081,.076,seal,leather,12);
      tube(between(elbow,hand,.88),between(elbow,hand,.93),.078,.073,metal,alloy,12);
      sweep([hand,between(hand,palmHeel,.36),between(hand,palmHeel,.65),palmHeel],
        [.069,.065,.053,.041],fold,fabric,12,.88);
      const relaxed=tool<0||(tool===0&&sign===-1&&!support);
      if(armsOnly&&chain.grasp)PersonalRig.glove(chain,tube,skin,sweep,world,g.gasBattle.swarm.crew.major,pose.kick,list,sign);
      else if(tailored)Object.assign(rig[sign===-1?0:1],{handFrame:frame,relaxed,curl:g.fitting&&g.locomotion?g.locomotion.gait*(.25+.59*g.locomotion.run):0});
      else if(armsOnly&&player&&!pose.previous&&typeof SloEVA!=='undefined'&&SloEVA.ready)
        SloEVA.hand(list,world,frame,relaxed);
      else glove(frame,relaxed);
      if(tool===1&&k.ranged==='scatter'&&sign===-1){
        // A contrasting cuff edge stays visible below the fore-end in profile.
        tube(between(elbow,hand,.80),between(elbow,hand,.85),.081,.078,orange,leather,12);
      }
    }
    if(tailored)SloEVA.draw(list,world,stage,pose,bob,rig,g.cloth);
    if(stage&&(!tailored||stage>1))SuitLayers.draw(stage,pose,bob,rig,{world,skin,list,tube,body,sweep,plus,between,unit,cross,tailored});
    if(tool<0)return;
    if(g.gasBattle?.swarm?.personal&&tool<=1){
      PersonalModels.draw({g,k,at,other,body,tube,skin,list,world});return;
    }
    const barrel=(a,b,r1,r2,color,mat=0)=>tube(at(a),at(b),r1,r2,color,mat,12);
    // Hull sections are authored along the tool's axis, independent of
    // the arm pose. A narrow inlay must never turn inside out at a bevel.
    function panels(sections,color,mat=enamel){
      const rim=[[.68,-1],[1,-.56],[1,.58],[.61,1],[-.61,1],[-1,.58],[-1,-.56],[-.68,-1]];
      const rings=sections.map(([f,w,h,dy=0,dz=0])=>rim.map(([y,z])=>world(at(f,dy+y*w,dz+z*h))));
      skin(rings,color,mat);list.push({p:rings[0].slice().reverse(),color,mat},{p:rings.at(-1),color,mat});
    }
    function housing(a,b,w,h,color,y=0,z=0,mat=enamel){
      const e=Math.min(.035,(b-a)*.21,w*.65,h*.65);
      panels([[a,w*.86,h*.84,y,z],[a+e,w,h,y,z],[b-e,w,h,y,z],[b,w*.83,h*.81,y,z]],color,mat);
    }
    function disc(x,y,z,r,tone,mat=alloy,axis=1){
      const p=at(x,y,z),step=axis===1?at(x,y+Math.sign(y)*.007,z):at(x-.006,y,z);
      tube(p,step,r,r*.92,tone,mat,10);
    }
    function band(a,b,r,tone,mat=alloy){
      barrel(a,b,r,r,tone,mat);
    }
    function display(x,h,width,level,count,tone){
      housing(x,x+.038,width,.027,seal,0,h,leather);
      const u=width*1.65/count;
      for(let i=0;i<count;i++){
        const y=u*(i-(count-1)*.5);
        tube(at(x-.002,y,h-.011),at(x-.002,y,h+.011),u*.31,u*.31,i<level?tone:fold,i<level?6:alloy,5);
      }
    }
    function drillHead(bit){
      const chuck=drillLength-.26,stroke=chuck-.36;
      for(let j=0;j<3;j++){
        const start=.36+stroke*j/3,stop=start+stroke/3,r=.075-j*.014;
        barrel(start,stop,r,r-.006,metal,alloy);barrel(start,start+.024,r+.018,r+.018,j===0?orange:seal);
      }
      const turn=(k.fx?.runTime??0)*39;
      if(bit){
        const c=Math.cos(turn),s=Math.sin(turn);
        mesh(bit,([x,y,z])=>at(x+drillLength-.76,c*y-s*z,s*y+c*z));
        return;
      }
      barrel(chuck-.03,chuck+.03,.075,.091,brass,alloy);
      barrel(chuck,drillLength,.073,.019,seal,alloy);
      band(chuck+.017,chuck+.035,.097,midnight);
      for(let flute=0;flute<2;flute++){
        const spiral=Array.from({length:21},(_,i)=>{
          const u=i/20,a=turn+flute*Math.PI+u*6.9,r=.072-.051*u;
          const tooth=(x,dr)=>world(at(chuck+.022+.223*u+x,(r+dr)*Math.cos(a),(r+dr)*Math.sin(a)));
          return [tooth(-.023,-.009),tooth(-.008,.026-.014*u),tooth(.001,.027-.014*u),tooth(.014,-.009)];
        });
        skin(spiral.map(([a,b,c,d])=>[c,d,a,b]),flute?brass:metal,alloy,false);
        skin(spiral.map(row=>row.slice(1,3)),ice,alloy,false);
      }
      barrel(drillLength-.037,drillLength,.039,.008,shell,alloy);
    }
    if(borer){
      SloBorer.model(at,drillLength,k.drillAngle||0,g.borerParts,mesh,borer);
      return;
    }
    const item=equipmentAsset(k);
    if(item){
      mesh(item.faces,v=>at(...v));
      if(tool===2)drillHead(item.bit);
      if(tool===1&&k.ranged==='scatter'){
        mesh(item.carriage,([x,y,z])=>at(x-.083*pose.carriage,y,z));
        mesh(item.pad,([x,y,z])=>at(x+.071*pose.carriage+.041*pose.foldArm,y,z));
      }
      return;
    }
    if(tool===0){
      const melee=pose.variant==='moon'||pose.variant==='gravity'?pose.variant:null;
      if(melee){
        const light=melee==='moon'?[102,255,208]:[255,166,49];
        barrel(-.16,.24,.041,.038,seal,leather);
        for(let i=0;i<8;i++)band(-.15+i*.045,-.14+i*.045,.044,i%3?metal:brass);
        if(melee==='moon'){
          housing(.18,.26,.19,.043,midnight);
          housing(.205,.23,.195,.047,light,0,0,6);
          panels([[.24,.078,.035],[.52,.105,.041],[1,.073,.033,.068],[1.38,.008,.008,.21]],metal,alloy);
          for(const s of [-1,1]){
            tube(at(.28,s*.067,0),at(.95,.06+s*.072,0),.031,.024,light,6);
            tube(at(.95,.06+s*.072,0),at(1.38,.21,0),.024,.005,light,6);
          }
        }else{
          barrel(.22,1,.046,.059,metal,alloy);
          band(.32,.67,.049,midnight);band(.67,.73,.064,light,6);
          housing(.8,1.14,.16,.16,midnight);
          for(const s of [-1,1]){
            housing(.75,1.19,.123,.193,metal,0,s*.203);
            housing(.78,1.16,.13,.021,light,0,s*.278,6);
            housing(.73,1.21,.146,.049,midnight,0,s*.35);
            disc(.97,s*.165,0,.113,brass);disc(.97,s*.176,0,.077,light,6);
          }
        }
        return;
      }
      barrel(-.13,-.109,.041,.036,metal,alloy);barrel(-.11,.15,.033,.031,seal,leather);
      for(let i=0;i<6;i++)barrel(-.092+i*.039,-.085+i*.039,.034,.034,fold,leather);
      barrel(.15,.19,.045,.039,metal,alloy);barrel(.19,.53,.036,.029,metal,alloy);
      barrel(.53,.68,.026,.025,shell,alloy);barrel(.65,.70,.041,.061,metal,alloy);
      barrel(.70,.865,.059,.049,seal,alloy);barrel(.865,.878,.051,.043,metal,alloy);
      for(const sign of [-1,1])tube(at(.72,sign*.05,.012),at(.83,sign*.048,.012),.009,.007,brass,alloy);
      barrel(.701,.708,.058,.060,lit,6);
      const accent=k.coil?[255,172,68]:lit;
      band(-.137,-.116,.044,orange,enamel);
      band(.16,.182,.053,brass);
      band(.203,.24,.043,midnight);
      band(.242,.254,.041,orange,enamel);
      band(.514,.553,.039,midnight);
      band(.612,.654,.035,orange,enamel);
      for(const s of [-1,1]){
        panels([[.244,.007,.014,s*.031],[.294,.011,.022,s*.031],[.465,.01,.018,s*.026],[.53,.005,.011,s*.021]],midnight);
        tube(at(.29,s*.043,0),at(.451,s*.037,0),.004,.004,accent,6);
      }
      for(let i=0;i<4;i++){
        const angle=i*tau/4+.785,c=Math.cos(angle),s=Math.sin(angle);
        const rib=(f,r)=>at(f,r*c,r*s);
        tube(rib(.648,.038),rib(.708,.067),.012,.018,shell,enamel);
        tube(rib(.708,.067),rib(.836,.062),.018,.015,k.coil?brass:metal,alloy);
        tube(rib(.714,.082),rib(.816,.077),.005,.005,accent,6);
      }
      band(.845,.867,.068,midnight,enamel);
      band(.868,.876,.056,accent,6);
      band(.876,.883,.041,seal);
      if(k.coil){
        // Two luminous, floating resonance hoops expand as the swing lands.
        for(const f of [.735,.84]){
          const radius=(f<.8?.15:.18)+(k.fx?.tool===0?.04:0);
          for(let i=0;i<12;i++){
            const rim=a=>at(f,radius*Math.cos(a),radius*Math.sin(a));
            tube(rim(i*tau/12),rim((i+1)*tau/12),.021,.021,i%3?accent:midnight,i%3?6:alloy,5);
          }
        }
        for(const d of [.69,.74,.79,.84])barrel(d,d+.022,.067,.067,brass,alloy);
        for(const side of [-1,1])tube(at(.69,side*.062,0),at(.85,side*.062,0),.009,.009,[247,171,77],6);
      }
    }else if(tool===1){
      const focused=k.hasHeavy&&k.heavySelected&&k.ranged!=='scatter'&&k.ranged!=='hush'&&k.ranged!=='lance';
      const accent=({prism:[96,219,255],nova:[255,111,228],scatter:[255,156,62],lance:[99,218,250],hush:[116,221,160]})[k.ranged]||(focused?[197,147,255]:lit);
      const padTravel=k.ranged==='scatter'?.071*pose.carriage+.041*pose.foldArm:0;
      housing(-.39+padTravel,-.33+padTravel,.063,.088,seal);
      housing(-.384+padTravel,-.368+padTravel,.067,.094,metal,0,0,alloy);
      panels([[-.363+padTravel,.053,.07,0,.014],[-.276+padTravel,.048,.049,0,.041],[-.103,.037,.031,0,.046]],midnight);
      tube(at(-.35,0,.032),at(-.11,0,.018),.039,.041,metal,alloy);
      tube(at(-.34,0,-.057),at(-.11,0,-.012),.027,.029,fold,alloy);
      barrel(-.13,.33,.064,.067,seal,alloy);
      housing(-.11,.34,.068,.075,midnight);barrel(.34,.65,.042,.037,metal,alloy);
      for(const side of [-1,1]){
        tube(at(.20,.061*side,.049),at(.56,.043*side,.033),.016,.014,metal,alloy);
        for(const d of [.055,.11,.165])tube(at(d,side*.067,.037),at(d+.023,side*.069,-.003),.006,.006,seal);
      }
      for(const d of [.39,.45,.51,.57])barrel(d,d+.018,.047,.046,seal,alloy);
      barrel(.63,.72,.052,.049,seal,alloy);barrel(.72,.727,.032,.032,k.fx?lit:metal,k.fx?6:alloy);
      if(k.ranged==='scatter'){
        const gunmetal=[61,72,76],ceramic=k.echo?[222,77,57]:[172,150,111],copper=k.echo?[238,150,51]:[167,98,54],travel=.083*pose.carriage;
        if(k.echo)for(const sign of [-1,1]){
          panels([[.06,.008,.01,sign*.11,.08],[.29,.038,.06,sign*.15,.13],[.55,.016,.028,sign*.17,.18]],ceramic);
          tube(at(.24,sign*.19,.13),at(.55,sign*.18,.18),.017,.009,[255,206,94],6);
        }
        housing(-.30,-.13,.079,.071,gunmetal);
        housing(-.32+padTravel,-.17+padTravel,.076,.024,fold,0,.074);
        housing(-.14,.26,.123,.093,gunmetal);
        // Split shoulder armour exposes an inset moving charge carriage down the spine.
        housing(-.10-travel,.32-travel,.067,.036,metal,0,.113);
        for(const side of [-1,1]){
          housing(-.115,.24,.032,.039,ceramic,side*.091,.087);
          housing(.27,.65,.041,.064,gunmetal,side*.084,.035);
          tube(at(.32,side*.084,.039),at(.712,side*.084,.039),.052,.056,copper,alloy);
          tube(at(.67,side*.084,.039),at(.725,side*.084,.039),.063,.060,seal,alloy);
          for(const d of [-.074,.015,.104,.193]){
            tube(at(d,side*.102,.119),at(d+.030,side*.086,.124),.008,.008,seal,alloy);
          }
          tube(at(-.17,side*.076,.081),at(-.135,side*.076,.091),.012,.012,[231,151,68],6);
        }
        housing(.31,.54,.103,.039,fold,0,-.044);
        for(const d of [.226,.403])tube(at(d,-.018,-.072),at(d,-.018,-.169),.019,.021,gunmetal,alloy);
        tube(at(.219,-.018,-.170),at(.411,-.018,-.170),.034,.034,fold,leather,12);
        for(const d of [-.057,.029,.115,.201])housing(d-travel,d+.026-travel,.054,.012,copper,0,.151);
        for(const s of [-1,1]){
          panels([[-.13,.012,.036,s*.118,.035],[-.08,.023,.072,s*.118,.026],
            [.15,.026,.081,s*.118,.018],[.239,.011,.045,s*.12,.028]],[186,77,40]);
          housing(-.068,.151,.009,.048,seal,s*.142,.026,leather);
          for(let i=0;i<4;i++){
            const x=-.038+i*.043;
            tube(at(x,s*.153,-.001),at(x+.019,s*.153,.055),.009,.009,i===3?accent:metal,i===3?6:alloy,6);
          }
          disc(-.081,s*.141,.066,.012,brass);
          panels([[.295,.014,.04,s*.124,.034],[.349,.033,.072,s*.124,.034],
            [.556,.025,.059,s*.125,.033],[.62,.008,.037,s*.127,.037]],ceramic);
          for(const u of [.38,.491])housing(u,u+.025,.032,.076,gunmetal,s*.125,.035);
          tube(at(.628,s*.084,.039),at(.649,s*.084,.039),.059,.058,accent,6);
          tube(at(.724,s*.084,.039),at(.73,s*.084,.039),.044,.041,midnight,leather,14);
          housing(-.249+padTravel,-.151+padTravel,.014,.022,ceramic,s*.074,.063);
        }
        display(-.147-travel,.11,.062,FieldKit.availableShots(k),5,accent);
      }else if(k.ranged==='lance'){
        barrel(.68,.96,.035,.029,metal,alloy);
        tube(at(-.09,0,.12),at(.21,0,.12),.053,.062,fold,alloy);
        barrel(.89,.93,.042,.042,[111,208,220],alloy);
        housing(-.061,.203,.043,.029,midnight,0,.092);
        for(const [u,v,r,tone] of [[-.147,-.088,.063,midnight],[-.092,-.052,.066,metal],[-.05,.133,.061,chalk],[.147,.215,.076,midnight],[.217,.242,.078,cyan]])
          tube(at(u,0,.133),at(v,0,.133),r,r,tone,enamel,16);
        disc(-.149,0,.133,.052,cyan,visor,0);
        disc(-.156,0,.133,.028,[65,151,185],alloy,0);
        for(const s of [-1,1]){
          panels([[-.11,.011,.029,s*.065,.036],[-.013,.019,.067,s*.064,.016],
            [.234,.017,.057,s*.062,.02],[.367,.013,.036,s*.055,.055],[.701,.005,.011,s*.035,.046]],ice);
          tube(at(.268,s*.072,.029),at(.654,s*.048,.048),.007,.004,accent,6);
          housing(-.064,.089,.006,.022,midnight,s*.082,.034);
          for(let i=0;i<3;i++)disc(-.03+i*.038,s*.087,.034,.01,i===2?accent:metal,i===2?6:alloy);
        }
        for(const d of [.753,.798,.849])band(d,d+.019,.042,midnight);
        band(.925,.951,.049,midnight);band(.908,.921,.045,accent,6);
      }else if(k.ranged==='hush'){
        barrel(.46,.72,.067,.059,fold,alloy);
        for(const d of [.52,.59,.66])barrel(d,d+.012,.068,.064,[111,166,135],alloy);
        const patina=[66,118,106];
        panels([[-.177,.044,.049,0,.032],[-.087,.083,.101,0,.018],[.186,.082,.096,0,.017],
          [.37,.061,.053,0,.033],[.477,.048,.037,0,.03]],patina);
        for(const s of [-1,1]){
          panels([[-.112,.012,.035,s*.079,.037],[.004,.012,.066,s*.081,.023],[.126,.01,.048,s*.078,.044],[.24,.006,.012,s*.078,.063]],seal,leather);
          for(let j=0;j<3;j++)tube(at(-.06+.04*j,s*.093,.015),at(-.031+.04*j,s*.093,.052),.007,.007,j?patina:accent,j?alloy:6,6);
          tube(at(.217,s*.08,.041),at(.442,s*.048,.012),.009,.005,brass,alloy);
        }
        housing(-.147,.141,.03,.018,seal,0,.112);
        display(-.155,.109,.033,FieldKit.availableShots(k),5,accent);
        band(.493,.52,.071,patina);band(.66,.71,.068,midnight);band(.684,.69,.069,accent,6);
      }else if(k.hasHeavy&&k.heavySelected){
        for(const side of [-1,1]){
          panels([[.09,.018,.03,side*.08,.065],[.26,.064,.077,side*.15,.078],
            [.50,.048,.062,side*.17,.085],[.79,.011,.015,side*.13,.065]],midnight);
          tube(at(.24,side*.205,.108),at(.51,side*.21,.11),.022,.017,accent,6);
          tube(at(.51,side*.21,.11),at(.79,side*.13,.065),.017,.007,accent,6);
          tube(at(.18,side*.078,0),at(.62,side*.065,0),.037,.027,metal,alloy);
          tube(at(.23,side*.109,.004),at(.53,side*.091,.004),.010,.008,[173,156,236],6);
        }
        barrel(.61,.71,.077,.068,seal,alloy);barrel(.69,.707,.072,.070,[173,156,236],6);
      }
      if(k.ranged==='prism'){
        for(const sign of [-1,1]){
          panels([[.11,.034,.054,sign*.081,0],[.35,.061,.085,sign*.153,0],[.66,.038,.053,sign*.22,.012],[.81,.008,.009,sign*.261,.025]],metal,alloy);
          tube(at(.28,sign*.159,.076),at(.79,sign*.256,.035),.033,.009,accent,6);
        }
        band(.55,.72,.074,accent,6);
      }else if(k.ranged==='nova'){
        barrel(.28,.45,.091,.219,midnight,alloy);
        barrel(.45,.59,.219,.148,accent,6);
        barrel(.59,.68,.148,.08,metal,alloy);
        for(let i=0;i<6;i++){
          const p=(x,r)=>at(x,r*Math.cos(i*1.047),r*Math.sin(i*1.047));
          tube(p(.29,.11),p(.44,.225),.045,.055,metal,alloy);
          tube(p(.44,.225),p(.72,.157),.055,.024,midnight,alloy);
          tube(p(.72,.157),p(.78,.13),.024,.013,accent,6);
        }
      }
      if(k.ranged!=='scatter'&&k.ranged!=='lance'&&k.ranged!=='hush'){
        const trim=focused?[109,86,155]:orange;
        panels([[-.164,.056,.034,0,.041],[-.082,.081,.053,0,.061],[.216,.081,.045,0,.06],[.303,.073,.038,0,.041]],trim);
        for(const s of [-1,1]){
          panels([[-.126,.013,.029,s*.069,.016],[-.067,.027,.074,s*.071,.014],
            [.123,.023,.064,s*.074,.02],[.209,.011,.047,s*.066,.036]],chalk);
          housing(-.056,.121,.008,.032,midnight,s*.096,.014);
          tube(at(-.025,s*.106,.014),at(.082,s*.106,.014),.008,.008,accent,6);
          disc(-.059,s*.095,.062,.012,metal);
          panels([[.245,.023,.062,s*.071,.011],[.301,.029,.068,s*.069,.017],
            [.47,.022,.05,s*.064,.015],[.515,.01,.02,s*.06,.033]],trim);
          for(const d of [.292,.337,.382])tube(at(d,s*.097,.049),at(d+.019,s*.097,.005),.01,.009,seal,leather,6);
        }
        housing(-.11,.17,.049,.022,seal,0,.106);
        display(-.132,.109,.049,FieldKit.availableShots(k),5,accent);
        if(!focused){band(.612,.684,.062,chalk,enamel);band(.682,.697,.06,accent,6)}
      }
      tube(at(.015,0,.080),at(.13,0,.080),.025,.029,seal,alloy);
      tube(at(.08,.070,.012),at(.139,.070,.012),.005,.005,lit,6);
      tube(at(.008,0,-.024),at(-.037,0,-.188),.039,.030,seal,leather,12);
      tube(at(.15,0,-.080),at(.32,0,-.080),.034,.034,palm,leather,12);
    }else if(tool===3){
      const water=k.module==='water',stripe=water?[31,151,170]:[223,138,49];
      const signal=water?lit:[255,185,69],level=sampleBars(k);
      housing(-.19,.20,.115,.112,midnight);barrel(.19,.30,.115,.088,seal,alloy);
      tube(at(.01,0,-.04),at(-.04,0,-.18),.038,.03,seal,leather);
      tube(at(.12,0,-.08),at(.30,0,-.08),.036,.034,palm,leather);
      barrel(.30,.49,.087,water?.055:.12,stripe,alloy);
      barrel(.48,.52,water?.065:.128,water?.065:.128,seal,alloy);
      panels([[-.121,.08,.053,0,.072],[-.025,.121,.081,0,.076],
        [.152,.12,.076,0,.052],[.25,.09,.043,0,.044]],water?ice:stripe);
      for(const s of [-1,1]){
        housing(.007,.177,.015,.042,seal,s*.12,.019,leather);
        for(let i=0;i<4;i++)disc(.037+i*.036,s*.134,.021,.012,i?metal:signal,i?alloy:6);
      }
      // Reservoir sight glass and a matching readout facing the wearer.
      const can=(a,b,r,c,m)=>tube(at(-.132,.113,a),at(-.132,.113,b),r,r,c,m,16);
      can(-.183,.152,.077,midnight,alloy);
      for(const z of [-.188,.115]){
        can(z,z+.035,.086,water?chalk:metal,enamel);
        can(z+.009,z+.023,.089,stripe,enamel);
      }
      for(let i=0;i<8;i++){
        const z=-.142+i*.031;
        can(z,z+.025,.079,i<level?stripe:fold,alloy);
        housing(-.163,-.101,.008,.008,i<level?signal:metal,.192,z+.012,i<level?6:alloy);
      }
      for(const x of [-.194,-.07])tube(at(x,.166,-.16),at(x,.166,.124),.009,.009,metal,alloy);
      display(-.198,.117,.075,level,8,signal);
      housing(-.207,-.18,.093,.072,fold);
      housing(-.213,-.205,.084,.064,seal,0,0,leather);
      for(const y of [-.066,.066])for(const z of [-.042,.042])disc(-.214,y,z,.008,metal,alloy,0);
      disc(-.215,0,0,.053,metal,alloy,0);
      disc(-.221,0,0,.044,midnight,enamel,0);
      disc(-.228,0,0,.033,stripe,enamel,0);
      if(water){
        tube(at(-.236,0,.02),at(-.236,0,-.008),.002,.014,ice,enamel,8);
        disc(-.236,0,-.008,.014,ice,enamel,0);
      }else{
        for(const [y,z] of [[0,.012],[-.013,-.009],[.013,-.009]])disc(-.236,y,z,.009,ice,enamel,0);
      }
      can(.15,.157,.065,seal,leather);can(.157,.165,.049,metal,alloy);
      can(.165,.171,.035,stripe,enamel);
      for(const z of [-.119,-.057,.005,.067])housing(-.214,-.204,.014,.005,metal,.112,z);
      for(const s of [-1,1])tube(at(-.151,s*.066,.109),at(.076,s*.066,.153),.011,.01,metal,alloy);
      band(.242,.274,.11,metal);band(.275,.29,.104,signal,6);
      if(water){
        for(let i=0;i<4;i++)band(.32+i*.039,.335+i*.039,.093-i*.006,i===3?ice:metal);
        band(.489,.507,.07,ice,enamel);
      }else{
        for(let i=0;i<10;i++){
          const a=i*tau/10,radial=(x,r)=>at(x,r*Math.cos(a),r*Math.sin(a));
          tube(radial(.3,.095),radial(.487,.128),.01,.014,midnight,alloy,6);
        }
        band(.484,.497,.14,metal);band(.499,.509,.135,signal,6);
      }
      if(k.signatureReader){
        housing(.025,.173,.052,.04,midnight,0,.165);
        tube(at(.142,0,.171),at(.207,0,.171),.049,.043,chalk,enamel,12);
        tube(at(.206,0,.171),at(.214,0,.171),.035,.028,cyan,visor,12);
        disc(.024,0,.167,.025,lit,6,0);
      }
    }else{
      const ochre=[228,143,37];
      housing(-.20,.22,.129,.124,midnight);barrel(.19,.39,.118,.082,metal,alloy);
      panels([[-.21,.089,.067,0,.031],[-.145,.137,.085,0,.06],
        [.074,.14,.097,0,.056],[.181,.113,.072,0,.051],[.247,.092,.05,0,.032]],ochre);
      band(.218,.254,.129,seal);band(.258,.28,.121,ochre,enamel);
      band(.324,.354,.105,seal);band(.357,.373,.1,brass);
      housing(-.219,-.185,.101,.069,fold);
      disc(-.219,0,0,.058,seal,leather,0);
      disc(-.226,0,0,.042,brass,alloy,0);
      disc(-.233,0,0,.028,midnight,alloy,0);
      tube(at(.007,0,-.040),at(-.037,0,-.186),.038,.031,seal,leather,12);
      tube(at(.09,0,-.12),at(.31,0,-.12),.044,.042,seal,leather);
      for(const side of [-1,1]){
        panels([[-.204,.01,.03,side*.104,-.05],[-.129,.022,.07,side*.12,-.04],
          [.098,.022,.06,side*.12,-.043],[.204,.012,.044,side*.107,-.026]],metal);
        housing(-.133,.035,.009,.045,seal,side*.141,.004);
        for(let j=0;j<4;j++){
          const x=-.122+.034*j;
          tube(at(x,side*.153,-.025),at(x+.023,side*.153,.034),.008,.008,j===3?orange:fold,enamel,6);
        }
        disc(.112,side*.136,.019,.061,midnight);
        disc(.112,side*.144,.019,.046,brass);
        disc(.112,side*.152,.019,.032,seal);
        disc(.112,side*.16,.019,.016,lit,6);
        tube(at(-.162,side*.089,.09),at(-.096,side*.089,.166),.016,.016,metal,alloy);
        tube(at(-.096,side*.089,.166),at(.112,side*.089,.166),.016,.016,midnight,leather);
        tube(at(.112,side*.089,.166),at(.212,side*.089,.071),.016,.016,metal,alloy);
      }
      housing(-.134,.09,.048,.009,fold,0,.152);
      for(let j=0;j<4;j++)housing(-.113+j*.044,-.095+j*.044,.039,.007,metal,0,.166);
      drillHead();
    }
  }
  return {model,mount,sampleGrip,bodyPose,bootShadows,footPose,muzzle,batonTip,collectorNozzle,instrumentState,registerAssets,get assetRevision(){return assetRevision+(typeof SloEVA!=='undefined'&&SloEVA.ready?1:0)+(typeof FieldTailoring!=='undefined'&&FieldTailoring.ready?2:0)+(typeof FieldArms!=='undefined'&&FieldArms.ready?4:0)}};
})();
