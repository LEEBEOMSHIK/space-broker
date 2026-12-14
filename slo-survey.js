// A derelict's broken truss sweeps across the inner approach. Each segment is an
// ordinary visible, collidable piece of salvage and can be cleared by the pilot.
const SloSurvey=(()=>{
  const inner={x:4860,y:80,z:0},outer={x:4890,y:-365,z:0};
  const receipts=[
    {id:'fix',name:'슬로 폐측량선의 발신 위치',price:90,reply:'구조선이 이 좌표부터 찾아보면 되겠어요.'},
    {id:'track',name:'폐측량선의 표류 방향과 이동 경로',price:155,reply:'다음번에 어디를 통과할지 예인선에 알려 줄 수 있겠네요.'},
    {id:'lane',name:'슬로 파편대 외곽의 안전 통과 방위',price:185,reply:'이 방위라면 급수선도 파편대 안으로 들어갈 필요가 없겠군요.'}
  ];
  function source(t){return {x:inner.x+58*Math.sin(t*.12),y:inner.y+33*Math.cos(t*.12),z:0,
    vx:6.96*Math.cos(t*.12),vy:-3.96*Math.sin(t*.12)}}
  function site(state,t){
    if(state.surveyHull&&!state.lane)return {id:'lane',point:outer,emitter:source(t),label:'외곽 교차 관측선',reach:135};
    if(!state.fix)return {id:'fix',point:source(t),label:'폐측량선 · 발신 위치',reach:148};
    if(!state.track){
      const p=source(t);
      return {id:'track',point:{...p,x:p.x+215,y:p.y+65},label:'두 번째 관측 방위',reach:108};
    }
    return null;
  }
  function sample(target,p,dt,progress){
    const q=target.point,outerScan=target.id==='lane',r=Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z);
    const speed=Math.hypot(p.vx-(q.vx||0),p.vy-(q.vy||0),p.vz);
    let transverse=false;
    if(outerScan){
      const dx=target.emitter.x-p.x,dy=target.emitter.y-p.y;
      const across=Math.abs(p.vx*dy-p.vy*dx)/Math.max(1,Math.hypot(dx,dy));
      transverse=across>24&&across>speed*.65;
    }
    const status=r>target.reach?'approach':outerScan&&!transverse?'cross':speed>(outerScan?155:85)?'brake':'reading';
    return {status,progress:Math.max(0,Math.min(1,progress+(status==='reading'?dt/(outerScan?1.6:2.2):-dt*.18)))};
  }
  function capture(id,p,t){
    const q=source(t),angle=(x,y)=>(Math.atan2(y,x)*180/Math.PI+360)%360;
    const data={id,x:q.x,y:q.y};
    if(id==='lane'){
      data.x=p.x;data.y=p.y;
      const dx=q.x-p.x,dy=q.y-p.y;
      const bx=-Math.sin(p.a)*18,by=Math.cos(p.a)*18;
      data.left=angle(dx+bx,dy+by);data.right=angle(dx-bx,dy-by);
    }
    return data;
  }
  function describe(record,first){
    if(!record)return '';
    const xy=[record.x,record.y].map(v=>Math.round(v*OrbitNav.kmPerUnit).toLocaleString('ko-KR')).join(' / ')+' km';
    if(record.id==='lane')return '항로 좌표 '+xy+' · 좌 '+record.left.toFixed(1)+'° / 우 '+record.right.toFixed(1)+'°';
    if(record.id==='track'&&first)return '두 관측 사이 이동 '+OrbitNav.distance(Math.hypot(record.x-first.x,record.y-first.y)*OrbitNav.kmPerUnit)+' · 후속 좌표 '+xy;
    return '항로 좌표 '+xy;
  }
  function seed(field){
    field.rocks=field.rocks.filter(r=>Math.hypot(r.x-outer.x,r.y-outer.y)>190);
    const hull=field.addRock(inner.x,inner.y,39,3);
    hull.trajectory=t=>source(t);
    for(const radius of [62,106,153,200]){
      const piece=field.addRock(inner.x,inner.y,18,4);
      piece.trajectory=t=>{
        // The pilot sees these panels before the first fix. A slow drift then
        // carries their pivot across the inbound lane, leaving a gap aft.
        const u=field.sweepStart==null?0:Math.min(1,Math.max(0,(t-field.sweepStart)/12));
        const drift=u*u*(3-2*u);
        return {x:inner.x+100-185*drift+radius*Math.cos(.26*t+1.1),
          y:inner.y-32+80*drift+radius*Math.sin(.26*t+1.1)};
      };
    }
    for(let i=0;i<7;i++){
      const r=field.addRock(0,0,15+i%3*4,i%3,Math.sin(i*2)*26);
      r.trajectory=t=>({x:inner.x+185+Math.cos(.19*t+i*.85)*160,y:inner.y+85+Math.sin(.19*t+i*.85)*96});
    }
    for(const rock of field.rocks)if(rock.trajectory)Object.assign(rock,rock.trajectory(0));
  }
  function approachingDebris(p,rocks){
    let soonest=3,rock=null;
    for(const r of rocks){
      const dx=r.x-p.x,dy=r.y-p.y,dz=(r.z||0)-p.z;
      const vx=p.vx-r.vx,vy=p.vy-r.vy,vz=p.vz;
      const v2=vx*vx+vy*vy+vz*vz;
      if(v2<16)continue;
      const t=(dx*vx+dy*vy+dz*vz)/v2;
      if(t<=0||t>=soonest)continue;
      if(Math.hypot(dx-vx*t,dy-vy*t,dz-vz*t)<r.r+27){soonest=t;rock=r}
    }
    return rock?{rock,seconds:soonest}:null;
  }
  function collisionCourse(p,rocks){return approachingDebris(p,rocks)?.seconds??null}
  return {receipts,site,sample,seed,approachingDebris,collisionCourse,capture,describe,price:95};
})();
