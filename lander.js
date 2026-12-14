/* Local landing frame, metres and seconds. The hull origin is 1.65 m above
   the pads at full extension. A contact force acts only on a loaded pad. */
const Lander=(()=>{
  const gravity=3.6,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  const legs=[[-1,-1],[-1,1],[1,-1],[1,1]];
  const restSag=.12,spring=gravity/(4*restSag),damper=2.25;
  // The low-altitude station is one metre per unit. Farther up, each unit
  // covers a progressively longer flown distance without skipping an altitude.
  const orbitHeight=100000,stationTop=45+55*Math.log1p((orbitHeight-45)/55);
  const altitude=s=>s<=45?s:45+55*Math.expm1((s-45)/55);
  const metresPerUnit=s=>s<=45?1:Math.exp((s-45)/55);
  const timeScale=s=>Math.sqrt(metresPerUnit(s));
  const entryClock=10;
  const overheadClock=4;
  const approachTempo=g=>g.entryAttitude?Math.min(1,(g.entryClock??(g.overheadEntry?overheadClock:entryClock))/timeScale(g.alt)):1;
  const layer=h=>h<200?'지표 접근':h<9000?'하층 대기':h<50000?'상층 대기':'대기권 가장자리';
  const orbitSpeed=1000,orbitAngle=14*Math.PI/180;
  const horizontalSpeed=g=>Math.hypot(g.vx,g.vy)*timeScale(g.alt);
  const pathAngle=g=>Math.hypot(g.vx,g.vy,g.landingSpeed)<.12?0:Math.atan2(g.landingSpeed,Math.hypot(g.vx,g.vy));
  const canOrbit=g=>g.alt>=stationTop&&horizontalSpeed(g)>=orbitSpeed&&Math.abs(pathAngle(g))<=orbitAngle&&Math.abs(g.pitch)<20*Math.PI/180&&!g.contact;
  const sector={minX:-49,maxX:85,minY:-42,maxY:48};
  // The approach chart represents a local landing sector. At cruise altitude
  // the regional ground track is recorded separately from its chart projection.
  const chartRate=alt=>1/(1+(Math.max(0,alt-16)/27)**2);
  const dot=(a,b)=>a.reduce((sum,n,i)=>sum+n*b[i],0);
  function tangentFrame(nx,ny,nz){
    const h=Math.hypot(nx,ny),east=h>1e-8?[-ny/h,nx/h,0]:[1,0,0];
    return [east,[-nz*east[1],nz*east[0],nx*east[1]-ny*east[0]],[nx,ny,nz]];
  }
  function attitude(forward,right){
    const planar=Math.hypot(forward[0],forward[1]);
    const heading=planar>1e-7?Math.atan2(forward[1],forward[0]):Math.atan2(-right[0],right[1]);
    const pitch=Math.atan2(forward[2],planar);
    const bank=Math.atan2(dot(right,rotate([0,0,1],pitch,0,heading)),dot(right,[-Math.sin(heading),Math.cos(heading),0]));
    return {heading,pitch,bank};
  }
  function plant(g,p,height){
    g.contact=true;g.departed=false;g.gear=1;g.settled=1;g.alt=0;
    g.worldZ=height(p.x,p.y)-restSag;g.landingSpeed=g.lift=g.vx=g.vy=0;
    g.strokes=legs.map(()=>restSag);g.feet=4;g.plasma=0;g.skinGlow=0;
  }
  function pad(i,gear,stroke=0){
    const [f,s]=legs[i];
    return [f*(2.94+.56*gear),s*(1.04+.81*gear),-.1-1.55*gear+stroke];
  }
  function rotate([x,y,z],pitch,bank,heading=0){
    const cr=Math.cos(bank),sr=Math.sin(bank),cp=Math.cos(pitch),sp=Math.sin(pitch);
    const up=y*sr+z*cr,f=x*cp-up*sp,s=y*cr-z*sr,c=Math.cos(heading),h=Math.sin(heading);
    return [f*c-s*h,f*h+s*c,x*sp+up*cp];
  }
  function simulate(g,p,dt,elevator,turn,vertical,precise,height,unsafe,power,brake){
    const controlDt=dt;
    dt*=approachTempo(g);
    const ground=height(p.x,p.y);
    if(g.worldZ===null)g.worldZ=ground+g.alt;
    const airborne=!g.contact;
    const cruise=clamp((g.alt-16)/105,0,1);
    const pitchLimit=(12+54*cruise)*Math.PI/180;
    const entry=g.entryAttitude&&airborne;
    const authority=entry?Math.PI/2:pitchLimit;
    g.trim=clamp(g.trim-elevator*(precise?.20:.57)*controlDt,-authority,authority);
    if(brake&&entry)g.trim-=Math.sign(g.trim)*Math.min(Math.abs(g.trim),controlDt*.31);
    else if(brake||!airborne)g.trim*=Math.exp(-dt*3);
    g.yawRate+=((airborne?turn*(precise?.42:1.15):0)-g.yawRate)*(1-Math.exp(-controlDt*4));
    g.heading+=g.yawRate*controlDt;
    if(entry&&(brake||turn))g.entryBank*=Math.exp(-dt*(brake?.75:.45));
    const pitchCmd=airborne?g.trim:0,bankCmd=(entry?g.entryBank:0)-g.yawRate*.23;
    const mainCmd=airborne&&power&&!brake?(precise?.26:1):0;
    g.main+=(mainCmd-g.main)*(1-Math.exp(-dt*(mainCmd>g.main?2.8:5)));
    const main=g.main*(6+4*cruise),planar=Math.hypot(g.vx,g.vy);
    const radar=g.alt,down=Math.max(0,-g.landingSpeed);
    if(!g.contact&&down>.02&&radar<2+down*.52+down*down/10&&unsafe(p.x,p.y))g.abort=2.0;
    g.abort=Math.max(0,g.abort-dt);
    // Vertical speed command and engine spool. Short inputs below hover
    // thrust unload the suspension without forcing a takeoff transition.
    const finalDescent=precise?-.36-.49*clamp(radar/2.4,0,1): -5.4-8*cruise;
    const verticalTarget=g.abort?4:vertical>0?(precise?1.25:7+6*cruise):vertical<0?finalDescent:0;
    const tiltFactor=Math.cos(g.pitch)*Math.cos(g.bank);
    const hoverAuthority=1-clamp((radar-42)/110,0,1);
    const demand=g.contact&&vertical<=0?0:clamp((gravity+(verticalTarget-g.landingSpeed)*1.4)/Math.max(.55,tiltFactor),0,11.4)*hoverAuthority;
    g.lift+=(demand-g.lift)*(1-Math.exp(-dt*(demand>g.lift?2.8:3.7)));
    const deployHeight=clamp(5+down*2.2,11,32);
    const deploy=radar<deployHeight?1:radar>deployHeight+6?0:g.gearTarget;
    g.gearTarget=deploy;g.gear+=clamp(deploy-g.gear,-dt*.66,dt*.88);
    let support=0,pitchMoment=0,rollMoment=0,touches=0,clearance=Infinity,impact=0;
    for(let i=0;i<4;i++){
      const r=rotate(pad(i,g.gear),g.pitch,g.bank,g.heading);
      const floor=height(p.x+r[0],p.y+r[1]),gap=g.worldZ+1.65+r[2]-floor;
      const compression=Math.max(0,-gap);
      const fore=r[0]*Math.cos(g.heading)+r[1]*Math.sin(g.heading),side=-r[0]*Math.sin(g.heading)+r[1]*Math.cos(g.heading);
      const footV=g.landingSpeed+fore*g.pitchRate+side*g.rollRate;
      g.strokes[i]=Math.min(.49,compression);clearance=Math.min(clearance,gap);
      if(!compression)continue;
      const load=Math.max(0,spring*compression+Math.max(0,compression-.42)*90-damper*footV);
      touches++;support+=load;pitchMoment+=fore*load;rollMoment+=side*load;
      impact=Math.max(impact,-footV);
    }
    g.feet=touches;
    if(touches&&!g.contact){
      g.contact=true;g.departed=false;g.settled=0;
      g.entryAttitude=false;g.entryBank=0;
      g.damage=Math.min(40,Math.round(Math.max(0,impact-1.8)*3+Math.max(0,Math.hypot(g.vx,g.vy)-2)*1.5));
    }
    if(g.contact&&!touches&&g.landingSpeed>.08&&vertical>0&&g.lift>gravity){
      g.contact=false;g.departed=true;g.settled=0;g.damage=0;
    }
    const pitchForce=(pitchCmd-g.pitch)*(g.contact?3:13)-g.pitchRate*(g.contact?4:6.2)+pitchMoment/10;
    const rollForce=(bankCmd-g.bank)*(g.contact?3:13)-g.rollRate*(g.contact?4:6.2)+rollMoment/4;
    g.pitchRate+=pitchForce*controlDt;g.rollRate+=rollForce*controlDt;
    g.pitch=clamp(g.pitch+g.pitchRate*controlDt,-Math.PI/2,Math.PI/2);
    g.bank=clamp(g.bank+g.rollRate*controlDt,-Math.PI,Math.PI);
    const c=Math.cos(g.heading),s=Math.sin(g.heading);
    const drive=main*Math.cos(g.pitch)-g.lift*Math.sin(g.pitch),lateral=-g.lift*Math.sin(g.bank);
    const drag=g.contact?5:brake?1.8:precise?.58:.08+planar*.003;
    // Lift is perpendicular to velocity. Pulling up in a glide redirects
    // momentum, including with the main engine off.
    const speed=Math.hypot(planar,g.landingSpeed),along=g.vx*c+g.vy*s;
    const air=cruise*Math.exp(-altitude(radar)/27000);
    const lift=air*.009*Math.min(1400,planar*planar)*clamp(along/Math.max(1,planar),0,1)
      *Math.sin(2*(g.pitch-pathAngle(g)))*Math.cos(g.bank);
    const normalDrag=lift*g.landingSpeed/(Math.max(.01,speed)*Math.max(.01,planar));
    g.vx+=(drive*c-lateral*s-g.vx*(drag+normalDrag))*dt;
    g.vy+=(drive*s+lateral*c-g.vy*(drag+normalDrag))*dt;
    // Cruise assistance reduces sink as forward speed builds. Pitch changes
    // where the main engine's thrust goes, even above the hover jets' ceiling.
    const glideSupport=(1-hoverAuthority)*gravity*clamp(planar/26,0,1);
    const upperGravity=clamp((radar-stationTop)/15,0,1.5)*10+Math.max(0,g.landingSpeed)*clamp((radar-stationTop+16)/16,0,1)*.7;
    g.landingSpeed+=(g.lift*tiltFactor+main*Math.sin(g.pitch)+glideSupport+lift*planar/Math.max(.01,speed)-gravity-upperGravity+support
      +(1-hoverAuthority)*((g.abort?4:Math.min(0,vertical)*8)-g.landingSpeed)*(brake?.48:.19))*dt;
    g.worldZ+=g.landingSpeed*dt;
    const rate=chartRate(radar);
    p.x=clamp(p.x+g.vx*dt*rate,sector.minX,sector.maxX);p.y=clamp(p.y+g.vy*dt*rate,sector.minY,sector.maxY);
    if(radar<16){
      if((p.x===sector.minX&&g.vx<0)||(p.x===sector.maxX&&g.vx>0))g.vx=0;
      if((p.y===sector.minY&&g.vy<0)||(p.y===sector.maxY&&g.vy>0))g.vy=0;
    }
    const regionalScale=metresPerUnit(radar)-1;
    g.trackX+=g.vx*regionalScale*dt;g.trackY+=g.vy*regionalScale*dt;
    const farRadar=clamp((radar-32)/65,0,1);
    g.alt=Math.max(0,clearance+(g.worldZ-ground+1.55-clearance)*farRadar);
    const stable=touches>=3&&Math.abs(g.landingSpeed)<.18&&Math.hypot(g.vx,g.vy)<.45&&g.lift<gravity*.85;
    g.settled=stable?g.settled+dt:0;
    g.dust+=(Math.max(0,1-g.alt/9)*clamp(g.lift/6,0,1)-g.dust)*(1-Math.exp(-dt*2));
    const approach=g.dynamic?clamp(1-g.alt/48,0,1):0;
    const blend=approach*approach*(3-2*approach);
    g.camBlend+=(blend-g.camBlend)*(1-Math.exp(-1.4*dt));
    const follow=1-Math.exp(-3.4*dt);
    for(const [k,v] of [['camX',p.x+g.vx*.12],['camY',p.y+g.vy*.12],['camZ',g.worldZ]]){
      g[k]=g[k]==null?v:g[k]+(v-g[k])*follow;
    }
  }
  // Dust lifts from the plume's intersection with the ground and then drifts
  // independently. Sliding sideways leaves a wake at the old position.
  function downwash(g,p,dt,height){
    const rand=()=>{g.seed=(Math.imul(g.seed,1664525)+1013904223)>>>0;return g.seed/4294967296};
    g.dustCarry+=dt*68*g.dust;
    const axis=rotate([0,0,-1],g.pitch,g.bank,g.heading);
    while(g.dustCarry>=1){
      g.dustCarry--;const nozzle=Math.floor(rand()*4),a=rand()*Math.PI*2;
      const offset=rotate([nozzle<2?-2.7:2.7,nozzle%2?1.42:-1.42,-.73],g.pitch,g.bank,g.heading);
      const reach=Math.min(12,(g.alt+.92)/Math.max(.4,-axis[2]));
      const x=p.x+offset[0]+axis[0]*reach,y=p.y+offset[1]+axis[1]*reach;
      const speed=(1.4+rand()*3.6)*(.6+g.dust),life=.85+rand()*1.05;
      g.cloud.push({x,y,z:height(x,y)+.10,vx:Math.cos(a)*speed+.55,vy:Math.sin(a)*speed-.18,
        rise:.16+.35*rand(),size:.20+.25*rand(),life,max:life});
    }
    for(const d of g.cloud){d.x+=d.vx*dt;d.y+=d.vy*dt;d.z=Math.max(height(d.x,d.y)+.05,d.z+d.rise*dt);d.size+=dt*.68;d.life-=dt}
    g.cloud=g.cloud.filter(d=>d.life>0);
  }
  function step(g,p,dt,f,s,v,precise,height,unsafe,power=false,brake=false){
    const count=Math.max(1,Math.ceil(dt*120));
    for(let i=0;i<count;i++)simulate(g,p,dt/count,f,s,v,precise,height,unsafe,power,brake);
    const speed=Math.hypot(g.vx,g.vy,g.landingSpeed)*timeScale(g.alt);
    const gas=entryGlow(altitude(g.alt),speed);
    g.plasma=gas;
    const previous=g.skinGlow??0;
    const lag=gas>previous ? .28 : 1.15;
    g.skinGlow=previous+(gas-previous)*(1-Math.exp(-dt/lag));
    downwash(g,p,dt,height);
  }
  // A visual response for Slo's atmosphere, not a temperature in kelvin.
  function entryGlow(height,speed){
    const edge=clamp((orbitHeight-height)/18000,0,1);
    const fast=clamp((speed-340)/500,0,1);
    const flux=3.8*Math.exp(-Math.max(0,height)/22000)*(speed/1000)**3;
    return edge*edge*(3-2*edge)*fast*fast*(3-2*fast)*(1-Math.exp(-flux));
  }
  return {plant,pad,rotate,attitude,tangentFrame,step,altitude,metresPerUnit,timeScale,entryClock,overheadClock,approachTempo,entryGlow,stationTop,layer,orbitSpeed,orbitAngle,horizontalSpeed,pathAngle,canOrbit,sector};
})();
