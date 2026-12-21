/* The orbit chart uses a compressed coordinate grid. Instruments use km and ship time. */
const OrbitNav=(()=>{
  const radiusKm=580,entryAltitudeKm=100,entryUnits=320;
  const kmPerUnit=(radiusKm+entryAltitudeKm)/entryUnits;
  const cruiseRate=150;
  const units=km=>km/kmPerUnit;
  const velocity=v=>v*kmPerUnit/cruiseRate;
  // Only the attitude servos settle when released. Linear momentum is independent.
  function combatTurn(rate,input,boosting,swift,dt){
    const target=input*(boosting?2.52:swift?3.84:3.45);
    const response=!input?36:rate*input<0?32:24;
    return target+(rate-target)*Math.exp(-response*dt);
  }
  // The drive limits additional thrust along its axis. Existing drift survives a turn or a change of drive mode.
  const dashLimit=4.45;
  // Top-down test option. The pilot requests a screen-space velocity and
  // the translation jets match it, without snapping the heading or position.
  function vectorDrive(p,drive,x,y,lateral,dt){
    const len=Math.hypot(x,y),speed=drive.limit*1.14;
    const turn=len?Math.atan2(Math.sin(Math.atan2(y,x)-p.a),Math.cos(Math.atan2(y,x)-p.a)):0;
    const cap=8*(drive.turn||1);
    const yaw=Math.max(-cap,Math.min(cap,turn*13));
    p.a+=yaw*dt;
    const ca=Math.cos(p.a),sa=Math.sin(p.a);
    const dx=speed*(x/Math.max(1,len)-sa*lateral)-p.vx;
    const dy=speed*(y/Math.max(1,len)+ca*lateral)-p.vy;
    const amount=Math.min(1,drive.accel*(lateral?11:len?8:9.5)*dt/(Math.hypot(dx,dy)||1));
    p.vx+=dx*amount;p.vy+=dy*amount;
    const jet=v=>Math.max(-1,Math.min(1,v/85));
    const side=jet(dy*ca-dx*sa),main=jet(dx*ca+dy*sa);
    p.bank+=(side*.32-yaw*.072-p.bank)*(1-Math.exp(-13*dt));
    return {side,main,yaw};
  }
  function thrust(ship,drive,main,lateral,boosting,dt,combat=false,swift=false){
    if(!main&&!lateral)return;
    const c=Math.cos(ship.a),s=Math.sin(ship.a),cp=Math.cos(ship.pitch),sp=Math.sin(ship.pitch);
    const forward=(ship.vx*c+ship.vy*s)*cp+ship.vz*sp;
    const side=-ship.vx*s+ship.vy*c;
    function impulse(command,current,limit,accel){
      const sign=Math.sign(command);
      return sign*Math.min(Math.abs(command)*accel*dt,Math.max(0,limit-sign*current));
    }
    const opposing=main*forward<0;
    const dash=combat&&swift&&boosting;
    const power=dash?11.2:combat?(boosting?8.6:opposing?4.1:2.35):(boosting?6.8:opposing?2.6:1);
    const axial=impulse(main,forward,drive.limit*(dash?dashLimit:boosting?3.6:main<0?.6:1),drive.accel*power);
    const cross=impulse(lateral,side,drive.limit,drive.accel*(combat?(side*lateral<0?4.8:3.25):.95));
    ship.vx+=axial*cp*c-cross*s;ship.vy+=axial*cp*s+cross*c;ship.vz+=axial*sp;
  }
  // Only the overhead camera hides depth. A guided leg has its own target altitude.
  const autoLevel=(view,guided,pitchInput)=>view===1&&!guided&&!pitchInput;
  function levelDepth(p,dt){
    const descent=Math.max(-115,Math.min(115,-p.z*1.2));
    p.vz+=(descent-p.vz)*(1-Math.exp(-5*dt));
    if(Math.abs(p.z)<.4&&Math.abs(p.vz)<1&&Math.abs(p.pitch)<.01){
      p.vz=p.z=p.pitch=0;
      return true;
    }
    return false;
  }
  const distance=km=>km.toLocaleString('ko-KR',{maximumFractionDigits:Math.abs(km)<10?1:0})+' km';
  const duration=seconds=>{
    const minutes=Math.floor(seconds/60);
    return minutes>=60?Math.floor(minutes/60)+'시간 '+minutes%60+'분':minutes?minutes+'분':Math.ceil(seconds)+'초';
  };
  function leg(p,target,edge=0){
    const dx=target.x-p.x,dy=target.y-p.y,dz=(target.z||0)-p.z;
    const r=Math.hypot(dx,dy,dz),km=Math.max(0,r-edge)*kmPerUnit;
    const closing=r?velocity((dx*p.vx+dy*p.vy+dz*p.vz)/r):0;
    return {km,eta:km===0?0:closing>.001?km/closing:null};
  }
  return {radiusKm,entryAltitudeKm,entryUnits,kmPerUnit,cruiseRate,units,velocity,distance,duration,leg,thrust,combatTurn,dashLimit,vectorDrive,autoLevel,levelDepth};
})();
