// Remote field trial. Distances are local metres and simulation time is seconds.
const ProbeSurface=(()=>{
  const home={x:0,y:0,remote:true},items=new Set(),tau=2*Math.PI,waterZ=-1.7;
  const storageKey='slo-remote-fleet-1';
  const beaconPositions=[[-13,10],[-24,23],[-37,15]];
  const sites=beaconPositions.map(([x,y])=>({id:'wreck',x,y,label:'측량 비컨'}));
  const tasks=['물길 항공 촬영','비컨 발신원 추적','원수 채취'];
  const regions=['강굽이','상류','외곽 강둑'];
  const speeds=[5.2,4.6,3.5],accels=[2.9,2.5,1.8];
  const river=x=>[x,PlanetSurface.creek(x),waterZ];
  const ground=(x,y,h)=>[x,y,PlanetSurface.landingHeight(x,y)+h];
  const bearing=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  const mix=(a,b,t)=>a+(b-a)*t;
  const angleDiff=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
  const coord=p=>p.slice(0,2).map(v=>v.toFixed(1)).join(' / ')+' m';
  function limit(v,max){
    const n=Math.hypot(...v);
    return n>max?v.map(k=>k*max/n):v;
  }
  function intersect(a,b){
    const u=[Math.cos(a.angle),Math.sin(a.angle)],v=[Math.cos(b.angle),Math.sin(b.angle)];
    const cross=(x,y)=>x[0]*y[1]-x[1]*y[0],k=cross(u,v);
    if(Math.abs(k)<1e-5)return null;
    const along=cross([b.from[0]-a.from[0],b.from[1]-a.from[1]],v)/k;
    return [a.from[0]+along*u[0],a.from[1]+along*u[1]];
  }
  function route(i,sector){
    if(i===1){
      const [x,y]=beaconPositions[sector],target=ground(x,y,1.2);
      return [{p:ground(x+8,y-4,4),target,hold:1.2},{p:ground(x+4,y+6,3.6),target,hold:1.5}];
    }
    const x=(i===0?[2,-15,-33]:[12,24,38])[sector],target=river(x);
    if(i===0)return [
      {p:ground(x+5,PlanetSurface.creek(x+5)-6,4.9),pass:true},
      {p:[x-3,target[1]-4,waterZ+5],target,hold:1.5}
    ];
    return [{p:ground(x-1,target[1]-5,3.3),pass:true},
      {p:[x,target[1],waterZ+1.25],target,hold:3.2}];
  }
  function createJob(i){
    return {pos:ground(3+i*2,3+i*1.8,1.7),vel:[0,0,0],acc:[0,0,0],
      yaw:1.45,pitch:0,bank:0,opticYaw:1.45,opticPitch:-.15,
      hoverClock:0,phase:'ready',sector:0,leg:0,dwell:0,bearings:[],results:[]};
  }
  function tickFlight(job,i,dt,onResult){
    if(job.phase==='ready')return;
    const path=route(i,job.sector),leg=path[job.leg],p=job.pos;
    const delta=leg.p.map((v,j)=>v-p[j]),distance=Math.hypot(...delta);
    job.hoverClock=(job.hoverClock||0)+dt;
    if(job.phase==='idle')delta[2]+=.045*Math.sin(job.hoverClock*1.42+i);
    const close=distance<.38&&Math.hypot(...job.vel)<.48;
    const cruise=speeds[i],force=accels[i];
    // Fly through approach gates. Final stations have a stopping envelope and a slow capture.
    const desired=limit(delta.map(v=>v*(leg.pass?2.3:1.25)),Math.min(cruise,Math.sqrt(2*force*distance)));
    const floor=Math.max(waterZ,PlanetSurface.landingHeight(p[0]+job.vel[0]*.6,p[1]+job.vel[1]*.6))+.85;
    desired[2]=Math.max(desired[2],clamp((floor-p[2])*1.7,-2.2,2.2));
    const thrust=limit(desired.map((v,j)=>(v-job.vel[j])*2.2),force);
    const change=limit(thrust.map((v,j)=>v-job.acc[j]),force*4*dt);
    for(let j=0;j<3;j++){
      job.acc[j]+=change[j];job.vel[j]+=job.acc[j]*dt;p[j]+=job.vel[j]*dt;
    }
    const speed=Math.hypot(job.vel[0],job.vel[1]),blend=1-Math.exp(-dt*3.2);
    if(speed>.38){
      const angle=angleDiff(job.yaw,Math.atan2(job.vel[1],job.vel[0]));
      job.yaw+=clamp(angle*2.4,-1.28,1.28)*dt;
    }
    const c=Math.cos(job.yaw),s=Math.sin(job.yaw);
    job.bank=mix(job.bank,Math.atan2(job.acc[0]*s-job.acc[1]*c,5.8),blend);
    job.pitch=mix(job.pitch,clamp((job.vel[2]*.14)-(job.acc[0]*c+job.acc[1]*s)*.09,-.35,.35),blend);
    const target=leg.target??path.at(-1).target;
    job.opticYaw+=clamp(angleDiff(job.opticYaw,bearing(p,target))*3,-1.65,1.65)*dt;
    job.opticPitch=mix(job.opticPitch,Math.atan2(target[2]-p[2],Math.hypot(target[0]-p[0],target[1]-p[1])),blend);
    if(job.phase==='idle')return;
    if(leg.pass){if(distance<2.2)job.leg++;return}
    if(!close)return;
    job.dwell+=dt;
    if(job.dwell<leg.hold)return;
    if(i===1)job.bearings.push({from:[...p],angle:bearing(p,target)});
    if(job.leg<path.length-1){job.leg++;job.dwell=0;return}
    const location=i===1?intersect(...job.bearings):target.slice(0,2);
    if(!location)return;
    job.results.push({sector:job.sector,xy:location.slice(0,2),litres:i===2?1:0});
    job.phase='idle';onResult(i,job);
  }
  function next(job){
    if(job.phase==='idle'){
      if(job.sector>=regions.length-1)return false;
      job.sector++;
    }else if(job.phase!=='ready')return false;
    Object.assign(job,{phase:'flying',leg:0,dwell:0,bearings:[]});return true;
  }
  function init(){
    const motion=PlanetSurface.start(),$=id=>document.getElementById(id);
    let jobs=ScoutProbes.types.map((_,i)=>createJob(i)),index=0;
    try{
      const saved=JSON.parse(localStorage.getItem(storageKey));
      if(saved?.jobs?.length===3){jobs=saved.jobs;index=saved.index}
    }catch{}
    const photos=new Map();
    for(const job of jobs)for(const result of job.results)if(result.jpeg){
      const im=new Image();im.src=result.jpeg;photos.set(result.sector,im);
    }
    let linked=false,album=false,time=0,eyeTrack=null,saveElapsed=0;
    const save=()=>{try{localStorage.setItem(storageKey,JSON.stringify({jobs,index}))}catch{}};
    window.addEventListener('pagehide',save);
    const chooser=$('groundProbes');chooser.replaceChildren();
    function select(i){
      index=i;linked=album=false;eyeTrack=null;
      const job=jobs[i];if(job.phase==='ready')next(job);
      Array.from(chooser.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
      refresh();save();
    }
    for(const [i,type] of ScoutProbes.types.entries()){
      const button=document.createElement('button');button.textContent=type.id+' · '+tasks[i];
      button.onclick=()=>select(i);chooser.append(button);
    }
    $('groundCamera').onclick=()=>{linked=!linked;album=false;refresh()};
    $('groundPhoto').onclick=()=>{album=!album;linked=false;refresh()};
    $('groundNext').onclick=()=>{if(next(jobs[index])){album=false;save();refresh()}};
    const offsets=[[-5.6,-5.4,3.2],[1.1,7.2,3.2],[5.1,4.8,2.9]];
    function cameraAnchor(job,i){return offsets[i].map((v,j)=>job.pos[j]+v+job.vel[j]*.22)}
    function paint(c,w,h,i,sensor){
      const job=jobs[i],p=job.pos,type=ScoutProbes.types[i],leg=route(i,job.sector)[job.leg];
      const q={type,x:p[0],y:p[1],z:p[2],scale:.19,a:job.yaw,pitch:job.pitch,bank:job.bank,acc:job.acc,
        target:leg.target,working:job.phase==='flying'&&!!leg.target&&job.dwell>0};
      let eye;
      if(sensor){
        const cam=ScoutProbes.camera(q);eye=[cam.x,cam.y,cam.z].map((v,j)=>mix(p[j],v,q.scale));
        motion.yaw=job.opticYaw;motion.tilt=-job.opticPitch;
      }else{
        eye=[...(eyeTrack??cameraAnchor(job,i))];
        eye[2]=Math.max(eye[2],PlanetSurface.landingHeight(eye[0],eye[1])+.65);
        motion.yaw=bearing(eye,p);motion.tilt=Math.atan2(eye[2]-p[2],Math.hypot(p[0]-eye[0],p[1]-eye[1]));
      }
      Object.assign(motion,{surveyEye:eye,surfaceProbe:q,sensorView:sensor,conversation:true});
      PlanetSurface.render(c,q,motion,false,sites,items,home,time,w,h,null);
    }
    function result(i,job){
      if(i===0){
        const photo=document.createElement('canvas');photo.width=640;photo.height=360;
        paint(photo.getContext('2d'),640,360,i,true);
        photos.set(job.sector,photo);job.results.at(-1).jpeg=photo.toDataURL('image/jpeg',.78);
      }
      save();
    }
    function refresh(){
      const job=jobs[index],type=ScoutProbes.types[index],leg=route(index,job.sector)[job.leg];
      const idle=job.phase==='idle',working=!idle&&job.dwell>0;
      const stage=idle?'현지 대기':working?['물길 촬영 중','방위 측정 중','시료 채취 중'][index]:'관측 지점으로 비행';
      const text=(id,v)=>{if($(id).textContent!==v)$(id).textContent=v};
      text('groundStatus',regions[job.sector]+' · '+stage);
      const recent=job.results.at(-1);
      let reading=index===2?'현지 시료통 '+(job.results.length+(working?Math.min(1,job.dwell/leg.hold):0)).toFixed(2)+' L':
        index===1?job.bearings.length+' / 2 방위 측정':'항공 사진 '+job.results.length+'장 수신';
      if(idle&&recent)reading=[reading, '발신 좌표 수신', '미분석 액체 · '+reading][index]+' · '+coord(recent.xy);
      text('groundReading',reading);
      $('groundProgress').value=idle?1:(job.leg+(working?Math.min(1,job.dwell/leg.hold):0))/route(index,job.sector).length;
      $('groundCamera').hidden=!type.camera;text('groundCamera',linked?'외부 시점':'탐사선 카메라');
      $('groundPhoto').hidden=index!==0||!recent;text('groundPhoto',album?'관찰로 복귀':'최근 촬영본');
      $('groundNext').hidden=!idle||job.sector>=regions.length-1;
      if(!$('groundNext').hidden)text('groundNext',regions[job.sector+1]+' 조사 지시');
      text('groundView',album?'A · 수신한 항공 사진':linked?type.id+' · 실시간 카메라':type.id+' · 외부 관찰');
    }
    function advance(dt){
      time+=dt;
      const count=Math.max(1,Math.ceil(dt*60)),step=dt/count;
      for(let n=0;n<count;n++)jobs.forEach((job,i)=>tickFlight(job,i,step,result));
      const anchor=cameraAnchor(jobs[index],index);
      eyeTrack=eyeTrack?eyeTrack.map((v,j)=>mix(v,anchor[j],1-Math.exp(-dt*3))):anchor;
      saveElapsed+=dt;if(saveElapsed>=4){save();saveElapsed=0}
      refresh();
    }
    function draw(c,w,h){
      c.setTransform(1,0,0,1,0,0);
      const photo=photos.get(jobs[0].results.at(-1)?.sector);
      if(album&&photo?.width){const s=Math.min(w/photo.width,h/photo.height);
        c.fillStyle='#101a1e';c.fillRect(0,0,w,h);c.drawImage(photo,(w-photo.width*s)/2,(h-photo.height*s)/2,photo.width*s,photo.height*s);
      }else paint(c,w,h,index,linked);
    }
    select(index);return {advance,draw,clear(){window.removeEventListener('pagehide',save);localStorage.removeItem(storageKey)}};
  }
  function overlay(c,q,sensor,project,time){
    if(!q.working)return;
    const path=(coords,color,width)=>{
      const points=coords.map(project);if(points.some(p=>!p))return;
      c.beginPath();points.forEach(([x,y],i)=>c[i?'lineTo':'moveTo'](x,y));c.strokeStyle=color;c.lineWidth=width;c.stroke();
    };
    const [x,y,z]=q.target;
    if(q.type.id==='C'){
      const port=Lander.rotate([6.1,0,-1.0],q.pitch,q.bank,q.a).map((v,i)=>[q.x,q.y,q.z][i]+v*q.scale);
      path([port,[port[0],port[1],waterZ-.03]],'#46545b',4);
      for(let n=0;n<2;n++){
        const r=.12+.49*((time*1.05+n*.5)%1);
        path(Array.from({length:25},(_,j)=>[port[0]+r*Math.cos(j*tau/24),port[1]+r*Math.sin(j*tau/24),waterZ+.025]),'#d0e8d3a1',1.5);
      }
    }else{
      const amber=q.type.id==='B',r=amber?.65+.65*(time%1):1.15;
      if(amber&&!sensor){
        path([[q.x,q.y,q.z],[x,y,z]],'#ffcf827d',1.25);
      }
      path(Array.from({length:33},(_,j)=>[x+r*Math.cos(j*tau/32),y+r*Math.sin(j*tau/32),z+.03]),amber?'#ffd599c9':'#b5fae9cc',2);
    }
  }
  return {init,overlay};
})();
