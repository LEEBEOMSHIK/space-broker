/* The orbit chart uses a compressed coordinate grid. Instruments use km and ship time. */
const OrbitNav=(()=>{
  const radiusKm=580,entryAltitudeKm=100,entryUnits=320;
  const kmPerUnit=(radiusKm+entryAltitudeKm)/entryUnits;
  const cruiseRate=150;
  const units=km=>km/kmPerUnit;
  const velocity=v=>v*kmPerUnit/cruiseRate;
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
  return {radiusKm,entryAltitudeKm,entryUnits,kmPerUnit,cruiseRate,units,velocity,distance,duration,leg};
})();
