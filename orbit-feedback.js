// Cosmetic chips use a separate, deterministic field. They never enter the collision or loot lists.
const OrbitFeedback=(()=>{
  const clamp=x=>Math.max(0,Math.min(1,x));
  function hash(x,y,z){
    let n=Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791);
    n=Math.imul(n^(n>>>16),0x45d9f3b);
    return ((n^(n>>>16))>>>0)/4294967296;
  }
  function intensity(p,glow){
    return clamp((Math.hypot(p.vx,p.vy,p.vz)-190)/550)*(.42+.58*glow);
  }
  function drift(c,p,b,frame,project,cam,glow){
    if(!b.sortie?.channel)return;
    const t=b.elapsed,zone=clamp((p.x-2100)/380)*clamp((4850-p.x)/400);
    if(!zone)return;
    const power=intensity(p,glow),w=frame.width/2,h=frame.height/2;
    const origin=project(p.x,p.y,p.z);
    if(!origin)return;
    c.save();c.lineCap='round';
    function chip(x,y,dx,dy,size,seed,opacity){
      const u=(x-500)/w,v=(y-300)/h;
      if(Math.abs(u)>1.15||Math.abs(v)>1.15)return;
      const edge=clamp((Math.hypot(x-origin.x,y-origin.y)-94)/175);
      const alpha=opacity*zone*(.12+.88*edge);
      if(alpha<.025)return;
      const len=Math.hypot(dx,dy);
      if(len>1){
        const g=c.createLinearGradient(x,y,x+dx,y+dy);
        g.addColorStop(0,seed<.36?'#ffcf95':'#acdeff');g.addColorStop(1,'#75baff00');
        c.globalAlpha=alpha*(size<3?.46:.74)*(.32+.68*power);c.lineWidth=Math.min(4.5,size*.58);
        c.strokeStyle=g;c.beginPath();c.moveTo(x,y);c.lineTo(x+dx,y+dy);c.stroke();
      }
      if(size<3){
        c.globalAlpha=alpha;c.fillStyle='#d5eaff';c.fillRect(x-size*.6,y-size*.5,size*1.2,size);
        return;
      }
      c.save();c.translate(x,y);c.rotate(seed*23+t*(seed-.5)*2);
      c.scale(size,size*(.43+.39*seed));
      c.globalAlpha=alpha;
      c.beginPath();c.moveTo(-1,-.1);c.lineTo(-.53,-.85);c.lineTo(.47,-.74);
      c.lineTo(1,.15);c.lineTo(.21,.8);c.lineTo(-.65,.55);c.closePath();
      c.fillStyle=seed<.36?'#af7852':'#596b87';c.fill();
      c.beginPath();c.moveTo(-1,-.1);c.lineTo(-.53,-.85);c.lineTo(.47,-.74);c.lineTo(.03,-.2);
      c.fillStyle=seed<.36?'#ffc688':'#9cbedd';c.fill();
      c.beginPath();c.moveTo(.03,-.2);c.lineTo(1,.15);c.lineTo(.21,.8);c.lineTo(-.65,.55);
      c.fillStyle='#151b2c';c.fill();c.restore();
    }
    if(cam?.chase){
      // Fixed 3D cells: turning rotates the whole field, thrust generates true optical flow.
      const step=106;
      for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++)for(let k=-3;k<=3;k++){
        const X=Math.floor(p.x/step)+i,Y=Math.floor(p.y/step)+j,Z=Math.floor(p.z/step)+k;
        const seed=hash(X,Y,Z);
        const x=(X+seed)*step,y=(Y+hash(X,Y,Z+19))*step,z=(Z+hash(X,Y,Z-31))*step;
        const d=Math.hypot(x-p.x,y-p.y,z-p.z);
        if(d>315)continue;
        const q=project(x,y,z);
        if(!q||q.k>9)continue;
        const a=project(x+p.vx*.041,y+p.vy*.041,z+p.vz*.041);
        if(!a)continue;
        chip(q.x,q.y,a.x-q.x,a.y-q.y,Math.min(17,q.k*(seed>.83?2.7:.66)),seed,
          clamp((315-d)/95)*clamp((9-q.k)/3)*(.16+.75*power));
      }
    }else{
      const vx=project(p.x+p.vx,p.y+p.vy,p.z+p.vz);
      // Project world motion onto two planes between the camera and the playable belt.
      // A cell keeps its shape and position when braking or reversing across a boundary.
      for(const [layer,parallax,step] of [[1,2.1,98],[2,4.8,121]]){
        const world=step/parallax,px=p.x,py=p.y;
        const bx=cam?cam.right:[1,0,0],by=cam?cam.up:[0,-1,0];
        const dot=v=>px*v[0]+py*v[1]+p.z*v[2];
        const sx=(dot(bx)+t*2)/world,sy=(dot(by)-t)/world;
        const dx=(origin.x-vx.x)*.046*parallax,dy=(origin.y-vx.y)*.046*parallax;
        for(let i=Math.floor(sx-w/step)-2;i<=sx+w/step+2;i++)
          for(let j=Math.floor(sy-h/step)-2;j<=sy+h/step+2;j++){
            const seed=hash(i,j,layer);
            const x=origin.x+(i+hash(i,j,layer+11)-sx)*step;
            const y=origin.y-(j+hash(i,j,layer+17)-sy)*step;
            const stone=hash(i,j,layer+21);
            const size=stone>.84?(5+12*hash(i,j,layer+23))*layer*.76:.8+seed*1.35;
            const trail=(.42+.58*seed)*(stone>.84?.45:1);
            chip(x,y,dx*trail,dy*trail,size,seed,(.19+power*.8)*(stone>.84?1:.56+.44*seed));
          }
      }
    }
    c.restore();
  }
  function active(p,b){
    const s=b.sortie;
    return !!b.craft&&s?.channel&&(s.mode==='combat'||(s.encounter==='clear'&&(s.after>0||!!s.clearNotice))||
      (s.mode==='route'&&s.encounter==='pending'&&p.x>2520&&p.x<2760));
  }
  const brass='#dfb477',paper='#fff1d3',aqua='#6cf4f1',tau=2*Math.PI;
  function line(c,x,y,u,v,ink,w=1){
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=w;c.strokeStyle=ink;c.stroke();
  }
  function ring(c,x,y,r,ink,w=1,start=0,end=tau){
    c.beginPath();c.arc(x,y,r,start,end);c.strokeStyle=ink;c.lineWidth=w;c.stroke();
  }
  function star(c,x,y,size){
    c.save();c.translate(x,y);c.beginPath();
    for(let i=0;i<8;i++){
      const a=i*tau/8,r=size*(i%2?.28:1);
      c.lineTo(r*Math.cos(a),r*Math.sin(a));
    }
    c.closePath();c.fillStyle=brass;c.fill();
    c.fillStyle=paper;c.fillRect(-1,-1,2,2);c.restore();
  }
  function casework(c,x,y,w,h,r){
    const g=c.createLinearGradient(0,y,0,y+h);
    g.addColorStop(0,'#16263bf7');g.addColorStop(.46,'#061324f5');g.addColorStop(1,'#030b19ef');
    c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=g;c.fill();
    c.lineWidth=1;c.strokeStyle=brass;c.stroke();
    c.beginPath();c.roundRect(x+3,y+3,w-6,h-6,Math.max(1,r-3));
    c.strokeStyle='#cc9d584d';c.stroke();
  }
  function graduations(c,x,y,r,start,sweep,n){
    for(let i=0;i<=n;i++){
      const a=start+sweep*i/n,u=Math.cos(a),v=Math.sin(a),len=i%5?3:7;
      line(c,x+u*r,y+v*r,x+u*(r-len),y+v*(r-len),i%5?'#c8a16b8c':brass,i%5?.75:1.25);
    }
  }
  function speedDial(c,x,y,f,lit){
    const start=-Math.PI,sweep=Math.PI;
    c.save();c.translate(x,y);c.fillStyle='#061322';
    c.beginPath();c.arc(0,0,58,start,0);c.lineTo(58,19);c.lineTo(-58,19);c.fill();
    ring(c,0,0,58,brass,1.3,start,0);ring(c,0,0,55,'#936e48',.8,start,0);
    graduations(c,0,0,53,start,sweep,40);
    for(let i=0;i<32;i++){
      const t=start+sweep*i/32;
      ring(c,0,0,41,i<32*f?(lit?paper:aqua):'#294054',5,t,t+.073);
    }
    c.save();c.rotate(start+sweep*f);c.beginPath();c.moveTo(-5,-2);c.lineTo(49,0);c.lineTo(-5,2);
    c.fillStyle=paper;c.fill();c.restore();
    ring(c,0,0,4,brass,2);star(c,0,-58,7);c.restore();
  }
  function receiver(c,x,y,progress,ready){
    c.save();c.translate(x,y);
    // A dish and a trace whose solid length represents the actual sample count.
    c.fillStyle=brass;c.beginPath();c.arc(0,0,8,.25*Math.PI,1.25*Math.PI);c.fill();
    line(c,-5,10,0,3,brass,2);line(c,-9,10,-1,10,brass,2);
    line(c,-2,2,4,-4,paper);ring(c,1,-1,9,brass,1,-1.37,-.2);ring(c,1,-1,12,brass,1,-1.37,-.2);
    c.translate(7,26);
    c.shadowColor='#a044ff';c.shadowBlur=6;
    const trace=new Path2D();
    for(let j=0;j<=162;j++){
      const u=j%54-27;
      trace.lineTo(j,1.3*Math.sin(j*Math.PI/9)-13*Math.exp(-.076*u*u)-3*Math.exp(-.01*u*u));
    }
    c.lineWidth=1.6;c.strokeStyle='#bfa5df';c.setLineDash([2,3]);c.stroke(trace);
    c.beginPath();c.rect(0,-20,162*(ready?1:progress),25);c.clip();
    c.strokeStyle='#edcbff';c.setLineDash([]);c.stroke(trace);
    c.restore();
  }
  // Independent from world zoom. Leave a central lane for boss and counter cues.
  function layout(width,height){
    const scale=Math.min(1.24,Math.max(.94,height/930),width/906,height/668);
    const w=width/scale,h=height/scale;
    return {scale,width:w,height:h,left:500-w/2,top:300-h/2};
  }
  function instruments(c,p,b,frame,burst,recharge,drive,tr,held,mapOpen=true){
    const s=b.sortie,id=b.craft,spec=FlightCraft.specs[id],swift=FlightCraft.swift(b),tags=FlightCraft.marked(b);
    const surge=id==='C'&&!b.laserInstalled,charging=id==='B'&&!b.laserInstalled&&(held||b.charge>0)&&!b.cooldown;
    const cyan=aqua,white=paper,amber='#ffca7e',red='#ff8169',dim='#bccbd9';
    const tint=spec.color,lit=burst>0,heat=lit?burst/(swift?(s.vector?.28:spec.burn):1.45):1-recharge/(swift?spec.recharge:5.45);
    const speed=Math.hypot(p.vx,p.vy,p.vz),maxSpeed=drive.limit*(swift?OrbitNav.dashLimit:3.6);
    const left=frame.left+17,right=frame.left+frame.width-17,top=frame.top+16,base=frame.top+frame.height-16;
    c.save();c.textBaseline='middle';c.lineJoin='round';
    function text(value,x,y,size,color=white,align='left',width=195){
      const pixels=Math.max(size,Math.min(15,11.5/(frame.scale||1)));
      c.font='bold '+pixels+'px '+(size>=15?'Georgia,"Batang","Malgun Gothic",serif':'"Segoe UI","Malgun Gothic",sans-serif');
      c.fillStyle=color;c.textAlign=align;c.fillText(value,x,y,width);
    }
    function panel(x,y,width,height,color,sign=1){
      c.save();c.translate(x,y);c.scale(sign,1);
      casework(c,0,0,width,height,Math.min(21,height/2));
      star(c,0,height/2,5);star(c,width,height/2,5);c.restore();
    }
    function bar(x,y,w,h,f,count,color){
      c.save();c.translate(x,y);
      if(count===1||count>=20){
        c.beginPath();c.roundRect(0,0,w,h,h/2);c.fillStyle='#253347';c.fill();
        c.strokeStyle='#dcaf7066';c.lineWidth=.8;c.stroke();c.clip();
        c.fillStyle=color;c.fillRect(0,0,w*clamp(f),h);c.restore();return;
      }
      const step=w/count;
      for(let i=0;i<count;i++){
        c.fillStyle='#344458';c.fillRect(i*step,0,step-2,h);
        c.fillStyle=color;c.fillRect(i*step,0,(step-2)*clamp(f*count-i),h);
      }
      c.restore();
    }
    const hull=s.hit||p.hull<=30?red:p.hull<60?amber:cyan;
    const clear=s.encounter==='clear',pending=s.encounter==='pending';
    if(!pending){
      casework(c,right-119,top+102,119,26,13);
      text('DPS',right-105,top+115,12,brass);
      text(CombatRate.read(s).toFixed(1),right-15,top+115,16,white,'right',56);
    }
    panel(right,top,204,93,cyan,-1);
    line(c,right-194,top+60,right-10,top+60,'#98764a');
    star(c,right-102,top+93,6);
    text(s.assault||s.routeBoss?tr('fleetKills'):tr('hudSquad'),right-188,top+76,12,dim,'left',60);
    text(s.kills+' / '+(pending?'–':s.total??s.kills+s.enemies.length),right-14,top+76,14,clear?cyan:white,'right',52);
    let noticeY=top;
    if(s.assault||s.routeBoss){
      const wave=s.wave||0;
      if(s.duel)text(tr('bossDuel'),right-103,top+76,11,amber,'center',78);
      else if(s.assault)for(let i=0;i<3;i++)bar(right-139+25*i,top+73,24,6,clamp((s.kills-i*6)/6),6,i<wave-1?cyan:amber);
      if(!pending&&!clear){
        const boss=s.enemies.find(e=>e.role===4);
        if(boss||s.arrival){
          const col=boss?.stage===2?'#ff654d':amber;
          const span=Math.min(422,frame.width-482),x=500-span/2;
          const threat=[boss?.cast?.split,boss?.cast?.ring].find(h=>h&&!h.fired);
          const collapse=boss?.cast?.collapse;
          const height=collapse?69:threat?89:boss?.defense?64:49;
          const shade=c.createLinearGradient(x,0,x+span,0);
          for(const [u,color] of [[0,'#030b1900'],[.1,'#030b19ea'],[.9,'#030b19ea'],[1,'#030b1900']])shade.addColorStop(u,color);
          c.fillStyle=shade;c.fillRect(x,top-5,span,height+6);
          line(c,x,top+35,x+span,top+35,brass);
          star(c,x+5,top+35,6);star(c,x+span-5,top+35,6);
          let row=top+height+3;
          for(const h of [boss?.snare,boss?.echo]){
            if(!h||h.fired)continue;
            const ink=h===boss.snare?'#ffb860':'#eea6ff';
            panel(x,row,span,23,ink);
            text(tr(h===boss.echo?'echoC':h.side?'snareC':'braceC'),x+12,row+15,12,ink,'left',span-76);
            text((Math.ceil(h.left*10)/10).toFixed(1)+'s',x+span-13,row+15,12,white,'right',46);
            row+=25;
          }
          noticeY=row+5;
          if(boss){
            const label=tr(collapse?'collapseBoss':boss.critical?'criticalC':boss.coreOpen&&!boss.cast?'coreC':(boss.cast?.pattern||'idle')+'Boss');
            const emblem=x+span*.385;
            ring(c,emblem,top+16,8,brass,1.4);c.fillStyle='#040815';c.fill();
            star(c,emblem-8,top+16,5);
            text(tr(boss.design==='C'?'observatory':boss.design==='B'?'citadel':'eclipse')+'  '+(boss.stage===2?'Ⅱ':'Ⅰ'),x+12,top+16,16,white,'left',span*.32-6);
            text(label,500+span*.09,top+16,12,white,'center',span*.26);
            text(Math.ceil(boss.hp)+' / '+boss.maxHp,x+span-12,top+16,13,col,'right',span*.24);
            bar(x+13,top+31,span-26,8,boss.hp/boss.maxHp,24,col);
            if(collapse){
              const h=collapse,ok=h.safe;
              const color=ok?cyan:amber;
              text((h.index+1)+' / 3        '+(Math.ceil(h.left*10)/10).toFixed(1)+'s',
                500,top+52,13,color,'center',span-20);
              if(boss.fractures)text('◆ ×'+boss.fractures,x+14,top+52,11,cyan,'left',span*.18);
              bar(x+13,top+62,span-26,3,h.left/h.time,1,color);
            }else if(boss.defense){
              const d=boss.defense;
              const m=boss.cast?.shift;
              const preview=!m&&boss.cast?.preview;
              const absorbing=!boss.shieldBroken&&boss.age-boss.absorbedAt<.22;
              const pulse=boss.counter&&!boss.counter.fired?boss.counter:null;
              const signal=swift&&HybridFlight.passSignal(b,p,recharge,burst);
              const hint=pulse?pulse.kind:signal?.go?'passNow':signal?.hold&&!m&&!preview?'passWait':preview?'previewC':m&&!m.safe&&!m.outside?'shiftC':d.open?'bossExposed':
                m?.safe?'holdC':boss.design==='C'&&boss.cast?.sign<0?'bossRepel':'counter'+boss.design;
              const left=pulse?pulse.left:preview?preview.left:m?.remaining;
              const clock=left>0?'   '+(Math.ceil(left*10-1e-7)/10).toFixed(1)+'s':'';
              const ink=pulse||signal?.hold||preview?amber:signal?.go||d.open||m?.safe?cyan:m?red:white;
              const held=boss.misses>=2&&!boss.shieldBroken;
              const tier=m?.pulses===1?m.multiplier:
                (preview||m&&!m.pulses)?Math.min(3,(boss.misses||0)+1):1;
              const sideWidth=span*.19;
              text((s.overhead&&(preview||m)&&!d.open?'':tr(hint))+clock,500,top+51,12,ink,'center',
                held||absorbing||tier>1?span-2*sideWidth-30:span-20);
              if(held||absorbing)text(tr(held?'holdShieldC':'absorbC'),x+12,top+51,10,amber,'left',sideWidth);
              if(tier>1)text(tr('shockTierC')+' ×'+tier,x+span-12,top+51,11,red,'right',sideWidth);
              if(threat){
                const split=threat===boss.cast.split;
                const color=threat.inside?(split?'#ff79a7':'#ffcb62'):cyan;
                const message=tr(split?'splitC':'ringC')+'   '+(Math.ceil(threat.left*10-1e-7)/10).toFixed(1)+'s';
                text(message,500,top+71,12,color,'center',span-22);
                bar(x+13,top+81,span-26,3,threat.left/(threat.at-threat.start),1,color);
              }
            }
          }else{
            text(tr('incomingBoss'),500,top+17,16,red,'center',span-16);
            bar(x+13,top+31,span-26,6,1-s.arrival/1.7,24,red);
          }
        }else{
        const cruiser=s.enemies.find(e=>e.role===3);
        const label=cruiser?tr('frigate')+'  '+cruiser.hp+' / '+cruiser.maxHp:tr('reinforced');
        const col=cruiser&&cruiser.hp<=cruiser.maxHp*.5?red:amber;
        noticeY=top+(cruiser?55:40);
        panel(374,top,252,cruiser?46:31,col);
        text(tr('squadWave')+' '+wave+'/3',387,top+16,13,cyan,'left',91);
        text(label,613,top+16,13,col,'right',129);
        if(cruiser)bar(388,top+30,226,6,cruiser.hp/cruiser.maxHp,20,col);
        }
      }
    }else for(let i=0;i<3;i++){
      const e=s.enemies.find(o=>o.id===i);
      bar(right-139+25*i,top+73,24,6,e?e.hp/e.maxHp:0,e?.maxHp||8,
        e?.flash>.15?white:['#ff775c','#ffb955','#d998ff'][i]);
    }
    const hot=lit?white:recharge?amber:cyan;
    const key=k=>PilotInput.label(k);
    casework(c,left,base-67,292,67,28);
    speedDial(c,left+59,base-25,clamp(speed/maxSpeed),lit);
    text(OrbitNav.velocity(speed).toFixed(2)+' km/s',left+59,base-12,15,white,'center',95);
    ring(c,left+119,base-34,17,brass);c.fillStyle='#071322';c.fill();
    text(id,left+119,base-34,18,tint,'center',25);
    text(s.ram?tr('hyRam',{n:s.ram.loss}):tr('hull'+id),left+144,base-50,15,s.ram?red:white,'left',78);
    text(p.hull+'%',left+277,base-50,16,hull,'right',54);
    bar(left+144,base-37,131,6,p.hull/100,1,hull);
    text(key('Shift'),left+144,base-16,11,hot,'left',32);
    bar(left+180,base-19,47,6,heat,5,hot);
    text(lit?burst.toFixed(1)+'s':recharge?recharge.toFixed(1)+'s':tr('hudReady'),left+277,base-16,11,hot,'right',45);
    star(c,left+292,base-34,6);
    if(s.overhead){
      const helmY=mapOpen?top+182:top;
      panel(left,helmY,174,23,cyan);
      text(key('J')+'   /   '+tr(s.assisted?'helmVector':'helmDrift'),left+87,helmY+12,12,s.assisted?amber:cyan,'center',151);
    }
    const blade=swift&&lit&&!tags.length;
    const ability=b.laserInstalled?'laserFit':blade?'hudSlash':swift&&!tags.length?'pulseA':'attack'+id;
    let signal='';
    if(!b.laserInstalled){
      if(id==='G')signal=speed>=spec.threshold?'◆  × 2   + '+(b.systemTime>0?(b.maxFit?4:3):(b.maxFit?2:1)):b.systemTime>0?'◆  × 2   + 1':'◇  ≥ '+OrbitNav.velocity(spec.threshold).toFixed(2)+' km/s';
      if(id==='K')signal=b.train?'● '.repeat(3-b.train)+'○ '.repeat(b.train):
        b.cooldown>0?'● ● ●   '+b.cooldown.toFixed(1)+' s':'SPACE   ○ ○ ○';
      if(id==='H'){
        const hit=b.aim(p);
        const d=HybridFlight.distance(p,{x:hit.endX,y:hit.endY,z:hit.endZ});
        signal=hit.target?.drone?((d>=spec.focus?'◆ ':'◇ ')+Math.round(d*OrbitNav.kmPerUnit)+' km'):
          '≥ '+Math.round(spec.focus*OrbitNav.kmPerUnit)+' km';
      }
    }
    const state=signal?signal:tags.length?tr('cutCount',{n:tags.length}):b.lance?tr('surging'):
      surge&&b.cap===spec.capacity?tr('surgeKey'):charging?tr('linked',{n:b.locks.length,limit:FlightCraft.lockLimit(b)}):b.pull>0?tr('pulling'):
      surge?'SPACE   '+b.cap+' / '+spec.capacity:b.cooldown>.06?b.cooldown.toFixed(1)+' s':'SPACE';
    const fill=tags.length?Math.min(...tags.map(e=>e.cut.time))/spec.window:b.lance?b.lance.life/spec.duration:
      surge?b.cap/spec.capacity:charging?b.charge:1-b.cooldown/(b.laserInstalled?.25:spec.delay);
    const wind=swift&&b.wind>.14,charged=wind||b.pulse?.charged,accent=charged?'#e2bcff':tint;
    panel(right,base-67,223,67,accent,-1);
    text(tr(charged?'chargePulse':ability),right-141,base-49,16,white,'center',136);
    bar(right-209,base-37,134,6,wind?b.wind:blade?heat:fill,surge&&!b.lance?3:1,accent);
    const status=wind?(b.wind===1?tr('releasePulse'):Math.floor(b.wind*100)+'%'):blade?'Shift':state.replace('SPACE','Space');
    text(PilotInput.pad?PilotInput.flightHint(status):status,right-141,base-16,12,white,'center',137);
    ring(c,right-36,base-34,29,brass);ring(c,right-36,base-34,25,'#846648');
    for(let i=-1;i<=1;i++)line(c,right-48+i*4,base-28+i*6,right-24+i*4,base-40+i*6,i?accent:paper,2.5);
    let statusY=base-83;
    if(s.guard||s.block){
      text(tr(s.block?'blockA':'guardA'),right-10,statusY,14,cyan,'right');
      statusY-=23;
    }
    if(id==='B'&&!b.laserInstalled&&(b.buffer||b.absorbed)){
      text(b.absorbed?tr('bufferHit'):tr('bufferB')+'  '+b.buffer.toFixed(1)+' s',right-10,statusY,14,b.absorbed?amber:tint,'right',181);
      statusY-=23;
    }
    if(swift&&b.chain>0){
      const y=statusY-7;
      text(tr('chainA',{n:b.chain})+'   '+b.chainLeft.toFixed(1)+' s',right-10,y,14,cyan,'right',180);
      bar(right-163,y+9,150,3,b.chainLeft/spec.chainTime,1,cyan);
      statusY=y-23;
    }
    if(!b.laserInstalled&&s.encounter==='live'){
      const live=b.systemTime>0,wait=b.systemWait>0,charged=s.overcharge>0;
      const boosted=live&&b.systemDuration>FlightCraft.frames[id].active;
      const ink=charged||boosted?cyan:live?white:wait?dim:tint;
      panel(left,base-129,209,32,ink);
      text(key('H')+'　'+tr('module'+id)+(charged||boosted?'  ×1.5':''),left+12,base-114,13,ink,'left',122);
      text(charged?s.overcharge.toFixed(1)+' s':wait?(live?b.systemTime:b.systemWait).toFixed(1)+' s':tr('hudReady'),left+194,base-114,13,ink,'right',54);
      bar(left+13,base-104,180,2,charged?s.overcharge/4:live?b.systemTime/(b.systemDuration||FlightCraft.frames[id].active):
        1-(b.systemWait||0)/FlightCraft.frames[id].cycle,1,ink);
    }
    const amount=spec.samples?' '+Math.min(b.readings||0,spec.samples)+'/'+spec.samples:
      id==='C'?' '+(b.minerals?.length||0)+'/2':id==='D'?' '+(b.scrap||0)+'/3':'';
    const samples=spec.samples?b.readings:id==='C'?b.minerals?.length:b.scrap;
    const total=spec.samples||(id==='C'?2:id==='D'?3:1);
    receiver(c,right-182,top+18,clamp((samples||0)/total),!!b.intel);
    text(b.fullAlert?tr('cargoFull'):b.intel?tr('intelReady'):tr('intel'+id)+amount,
      right-13,top+18,13,b.fullAlert?amber:b.intel?cyan:white,'right',149);
    if(s.encounter==='live'&&b.fireModes&&(b.auxLaser||b.maxFit||b.fireModes.main||b.fireModes.missile)){
      const modes=b.fireModes;
      const slot=(k,id,t)=>key(k)+(modes[id]?' ◆':'')+(t>0?' '+t.toFixed(1):'');
      const labels=[slot('SP','main',0),b.auxLaser&&slot('L','laser',b.laserWait),slot('Q','missile',b.missileReload),b.maxFit&&slot('Y','drone',b.droneWait)];
      text(labels.filter(Boolean).join('   '),right-10,statusY,12,cyan,'right',215);
    }
    if(s.overhead&&s.encounter==='live'&&!b.laserInstalled){
      const m=s.move,ink=m?.used&&m.glow?cyan:m?.left?amber:white;
      panel(left,base-169,209,32,ink);
      text(PilotInput.hint(tr('pilotMove')),left+11,base-155,12,ink,'left',m?138:184);
      if(m)text(m.left.toFixed(1)+'s',left+194,base-155,12,ink,'right',46);
      bar(left+13,base-144,180,2,m?1-m.left/m.cooldown:1,1,ink);
    }
    if(s.perfect){
      const age=s.perfect.age,w=Math.min(308,frame.width-440);
      const y=base-119+9*Math.min(1,age*8);
      c.save();c.globalAlpha=Math.min(1,(1.25-age)*4);
      panel(500-w/2,y,w,48,cyan);
      text(tr('perfectDodge'),500,y+18,18,cyan,'center',w-18);
      text(tr('perfectBonus'),500,y+37,12,white,'center',w-18);
      c.restore();
    }
    if(s.reply||b.returnArc){
      const quick=s.reply?.manual&&s.reply.duration-s.reply.left<=s.reply.chainTime;
      const col=quick?'#ffda76':b.returnArc?.blocked?amber:'#80ffd6';
      const msg=tr(s.reply?s.reply.manual==='brace'?'braceAlert':'slipAlert':
        b.returnArc.blocked?'returnBlock':b.returnArc.locked?'storedHit':'returnHit');
      const w=Math.min(frame.width-470,264);
      c.fillStyle='#031421ec';c.fillRect(500-w/2,base-55,w,38);
      const feedback=quick?tr('quickReply'):msg;
      text(PilotInput.pad?PilotInput.flightHint(feedback):feedback,500,base-37,16,col,'center',w-14);
      if(!s.perfect&&!s.reply&&b.returnArc?.chained)text(tr('moveReset'),500,base-69,13,cyan,'center',w-14);
      c.fillStyle=col;c.fillRect(500-w/2,base-19,w*(s.reply?s.reply.left/(s.reply.duration||.8):1),3);
    }
    if(tags.length||clear&&(!s.clearNotice||s.after>0)){
      c.save();c.translate(0,noticeY-top);
      const msg=clear?(s.clearNotice||tr(s.duel?'bossWin':'hyClear')):tr('hudSlash')+'  × '+tags.length;
      const width=Math.min(frame.width-440,clear?430:174);
      c.fillStyle='#061529e8';c.fillRect(500-width/2,top,width,32);
      text(msg,500,top+16,14,cyan,'center',width-22);
      c.fillStyle=cyan;c.fillRect(500-width/2,top+31,width*(clear?1:clamp(fill)),2);c.restore();
    }
    c.restore();
  }
  function boostArc(c,q,b,burst,recharge){
    if(!q||b.sortie?.mode!=='combat'||!FlightCraft.swift(b))return;
    const lit=burst>0,level=lit?burst/(b.sortie.vector?.28:FlightCraft.specs.A.burn):1-recharge/FlightCraft.specs.A.recharge;
    const r=Math.max(66,Math.min(136,55*q.k+11));
    const a=Math.PI/2-.37;
    c.save();c.lineCap='round';
    for(const [width,length,col] of [[5,1,'#071222c9'],[2,1,'#728da577'],[2.6,level,lit?'#ffffff':recharge?'#ffc574':'#75ebff']]){
      c.beginPath();c.arc(q.x,q.y,r,a,a+.74*clamp(length));c.strokeStyle=col;c.lineWidth=width;c.stroke();
    }
    c.restore();
  }
  // Fixed orbital plane, not camera-relative. Distant waypoints clamp to the rim.
  function map(c,p,b,frame,planet,edge,port,goal,tr,combat){
    const x=frame.left+104,y=frame.top+(combat?103:Math.min(346,Math.max(194,88+125*frame.height/(c.canvas.clientHeight||frame.height))));
    c.save();c.translate(x,y);
    c.beginPath();c.arc(0,0,84,0,tau);c.fillStyle='#051425f5';c.fill();
    ring(c,0,0,84,brass,1.5);ring(c,0,0,81,'#94724a');
    graduations(c,0,0,79,0,tau,100);
    for(const sign of [-1,1]){star(c,sign*84,0,5);star(c,0,sign*84,9)}
    ring(c,0,0,70,'#b2905a77');
    c.save();c.beginPath();c.arc(0,0,70,0,tau);c.clip();
    for(const r of [22,47,69])ring(c,0,0,r,'#a997694f',.7);
    line(c,-70,0,70,0,'#b5935b45');line(c,0,-70,0,70,'#b5935b45');
    for(let i=0;i<47;i++){
      c.fillStyle=i%7?'#fff1de66':brass;
      c.fillRect(hash(i,7,12)*142-71,hash(i,13,27)*142-71,1.3,1.3);
    }
    c.textBaseline='middle';c.textAlign='center';c.font='bold 12px "Malgun Gothic",sans-serif';
    c.fillStyle='#061322ed';c.fillRect(-60,-51,120,22);
    line(c,-60,-29,60,-29,'#ca9e5c90');
    c.fillStyle=paper;c.fillText(tr(port)+'   '+OrbitNav.distance(OrbitNav.leg(p,planet,edge).km),0,-40,98);
    c.translate(0,11);
    function loc(o,rim){
      const dx=(o.x-p.x)*.065,dy=(o.y-p.y)*.065;
      const k=Math.max(1,Math.hypot(dx,dy)/51,-dy/32);
      return rim?[dx/k,dy/k]:[dx,dy];
    }
    c.fillStyle='#90a7bb93';
    for(const rock of b.rocks){
      const [x,y]=loc(rock);if(y< -39||Math.hypot(x,y+11)>67)continue;
      c.beginPath();c.arc(x,y,Math.max(1,rock.r*.052),0,Math.PI*2);c.fill();
    }
    function route(to,color){
      const [x,y]=loc(to,true);
      c.beginPath();c.moveTo(0,0);c.lineTo(x,y);c.strokeStyle=color;c.lineWidth=1.3;
      c.setLineDash([4,4]);c.stroke();c.setLineDash([]);return [x,y];
    }
    const [tx,ty]=route(planet,paper);
    const g=c.createRadialGradient(tx-3,ty-3,0,tx,ty,10);
    g.addColorStop(0,'#ffdfa0');g.addColorStop(.5,'#ee8352');g.addColorStop(1,'#542939');
    c.beginPath();c.arc(tx,ty,8,0,Math.PI*2);c.fillStyle=g;c.fill();
    c.strokeStyle='#b4fff1';c.stroke();
    if(goal.point!==planet){
      const [x,y]=route(goal.point,goal.gate?goal.color:'#ffd074');
      if(goal.gate)ring(c,x,y,5,goal.color,2);
      else {c.save();c.translate(x,y);c.rotate(.785);c.strokeStyle='#ffcf6c';c.strokeRect(-4,-4,8,8);c.restore()}
    }
    for(const enemy of b.sortie?.enemies||[]){
      const [x,y]=loc(enemy,true);
      const size=enemy.role===4?6:enemy.role===3?4:2.4;
      c.save();c.translate(x,y);c.rotate(.785);c.fillStyle='#ff5748';c.fillRect(-size,-size,2*size,2*size);
      if(enemy.role===4){c.strokeStyle='#ffefbe';c.strokeRect(-size,-size,2*size,2*size)}
      c.restore();
    }
    c.save();c.rotate(p.a);c.beginPath();c.moveTo(9,0);c.lineTo(-6,-6);c.lineTo(-3,0);c.lineTo(-6,6);
    c.closePath();c.strokeStyle='#071621';c.lineWidth=3;c.stroke();c.fillStyle='#76fff4';c.fill();c.restore();
    c.restore();
    c.fillStyle='#071424';c.fillRect(-34,54,68,15);
    c.fillStyle=brass;c.font='bold 11px "Malgun Gothic",sans-serif';c.textAlign='center';
    c.fillText(PilotInput.label('M')+'  '+tr('navMap'),0,62,66);
    c.restore();
  }
  return {drift,intensity,active,instruments,boostArc,map,layout};
})();
