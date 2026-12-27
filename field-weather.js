// Local phenomena are part of the battle snapshot. Only a completed defense exports a reading.
const FieldWeather=(()=>{
  const tau=2*Math.PI;
  function tick(b,dt,clear){
    const f=b.front;
    if(!f?.gear||b.mode!=='combat'||(b.slo&&!b.slo.active)||!(dt>0))return;
    const zone=b.slo?.active?.id||'arena';
    const period=f.storm?15:20;
    if(f.site!==zone){
      f.site=zone;f.elapsed=-2;delete f.band;
    }
    f.elapsed+=dt;
    if(f.elapsed<0)return;
    const cycle=Math.floor(f.elapsed/period),age=f.elapsed-cycle*period;
    if(age>=12){delete f.band;return}
    if(!f.band||f.band.cycle!==cycle){
      const phase=(f.seed%73+cycle*2.4+b.swarm.leg*1.75)%tau;
      let center;
      for(let i=0;i<18;i++){
        const a=phase+i*2.4,d=i<9?4.2:2.6,x=b.p.x+d*Math.cos(a),y=b.p.y+d*Math.sin(a);
        if(clear(x,y,b)){center={x,y};break}
      }
      if(!center)center={x:b.p.x,y:b.p.y};
      f.band={...center,cycle,phase,age,r:0,inside:false};
    }
    const z=f.band;
    z.age=age;
    z.r=(f.storm?3.7:3.15)*Math.min(1,age/1.4,(12-age)/1.2);
    const distance=p=>Math.hypot(p.x-z.x,p.y-z.y);
    z.inside=z.r>.5&&distance(b.p)<=z.r&&!b.g.trike?.riding;
    if(z.inside&&f.calibrated&&!z.recharged&&!b.rules?.drain&&b.kit.shield<100){
      z.recharged=true;
      b.kit.shield=Math.min(100,b.kit.shield+5);
      b.swarm.notice={text:'공동 관측망 · 보호막 충전 +5',until:b.time+1.5};
    }
    if(z.inside&&!f.surveyed){
      const rate=(f.gear.includes('prism')?2:1)*(1+.15*(f.accuracy||0));
      f.progress=Math.min(1,f.progress+dt*rate/2.4);
      if(f.progress>=1){
        f.surveyed=f.collected=true;
        b.swarm.notice={text:Frontier.phenomena[f.port][1]+' · 방어 완료 시 보관',until:b.time+2.6};
        b.onGear?.('collect');
      }
    }
    if(f.port==='slo')return;
    const pulse=(age%2.5)/2.5;
    for(const e of b.enemies){
      if(e.chief||e.hp<=0||e.dash||e.attack||e.throwMove||e.timeLock)continue;
      const d=distance(e);
      if(d>=z.r)continue;
      if(f.port==='neve')e.frostUntil=Math.max(e.frostUntil||0,b.time+.35);
      else if(pulse<.32&&d>.001){
        const push=dt*5.2*(1-pulse/.32);
        const x=e.x+(e.x-z.x)/d*push,y=e.y+(e.y-z.y)/d*push;
        if(clear(x,y,b)){e.x=x;e.y=y}
      }
    }
  }
  function pull(f){
    if(!f?.gear)return 0;
    return (f.gear.includes('tether')?(f.gear.includes('cell')?2.4:1.4):0)+
      (f.port==='slo'&&f.band?.inside?2.8:0);
  }
  function collect(b,n){
    const f=b.front;
    if(!f?.gear?.includes('cell')||b.rules?.drain)return;
    const cost=f.gear.includes('shell')?8:12;
    f.cells=(f.cells||0)+n;
    const charge=Math.floor(f.cells/cost);
    f.cells%=cost;
    b.kit.shield=Math.min(100,b.kit.shield+charge*3);
  }
  function draw(ctx,b,pt,path,label,scale){
    const f=b.front,z=f?.band;
    if(!z||z.r<.1||b.mode!=='combat'||b.g.firstPerson)return;
    const {age:t,r}=z,water=f.port==='slo',ice=f.port==='neve';
    const hue=water?'73,250,202':ice?'149,207,255':'255,181,114';
    const rgb=a=>'rgba('+hue+','+a+')';
    const point=(a,u,h=.08)=>pt(z.x+Math.cos(a)*u*r,z.y+Math.sin(a)*u*r,h);
    const curve=(a,span,u,n=32)=>Array.from({length:n+1},(_,i)=>point(a+span*i/n,u));
    ctx.save();
    const rim=curve(0,tau,1,48);
    if(rim.every(Boolean)){
      path(rim,rgb(.46),1.3*scale,true);
      ctx.fillStyle=rgb(.085);ctx.fill();
    }
    if(water){
      for(let i=0;i<8;i++){
        const u=(i%4)*.19+.28,a=z.phase+t*(1.2-u)+i*2.4;
        path(curve(a,1.4,u,12),rgb(.46),1.7*scale);
        path(curve(a-.1,.35,u+.047,5),rgb(.68),scale);
      }
    }else if(ice){
      for(let i=0;i<6;i++){
        const a=z.phase+i*tau/6;
        path([point(a,.12),point(a,.88)],rgb(.43),1.2*scale);
        for(const side of [-1,1])path([point(a,.49),point(a+side*.28,.67)],rgb(.58),1.1*scale);
        path(curve(a,.8,.86+.035*Math.cos(t*3),7),rgb(.45),scale);
      }
    }else{
      const pulse=t%2.5/2.5;
      for(let i=0;i<3;i++){
        const u=(pulse*3.125+i*.18)%1;
        path(curve(0,tau,u),rgb((1-u)*(pulse<.32?.9:.28)),2*scale);
      }
      for(let i=0;i<10;i++){
        const a=i*tau/10;
        path([point(a,.85),point(a,1.02)],rgb(.64),1.5*scale);
      }
    }
    if(!f.surveyed){
      if(f.progress>0)path(curve(-Math.PI/2,tau*f.progress,1.04),rgb(.99),3*scale);
      label(z.x,z.y,.28,Frontier.phenomena[f.port][0]+' · '+(z.inside||f.progress?Math.floor(f.progress*100)+'%':'관측'),rgb(1));
    }
    ctx.restore();
  }
  return {tick,collect,pull,draw};
})();
