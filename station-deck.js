// Berth 07. +Y is into the hangar, +Z is up. The same layout supplies
// collision, clearance, on-screen directions and the physical gangway.
const StationDeck=(()=>{
  const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
  const smooth=n=>{n=clamp(n);return n*n*(3-2*n)};
  const radio={x:-8,y:1.4},hatch={x:7,y:1.1},foot=-4,deck=1.36;
  const pallets=[[-13,1.4,2],[-12,-2,1],[-3.27,.6,1],[-2,.45,1],[-3,-7.7,1],[1,-7.7,1],[12,-7.7,2],[14,-1.65,1]];
  const blocks=[...StationShift.posts,[-10.95,1.14,.62,.62],...pallets.map(([x,y])=>[x,y,1.08,1]),[radio.x,radio.y+.53,2.1,.95]];
  function start(){
    return {p:{x:-11,y:-6.7},vx:0,vy:0,facing:1.2,speed:0,z:0,time:0,slide:0,lift:0,boarding:false};
  }
  const height=(x,y)=>Math.abs(x-hatch.x)<1.23?deck*clamp((y-foot)/(hatch.y-foot)):0;
  // Once a broker has returned, the docking licence survives new trips.
  // No fictitious acceptance of Ruan's original job in the new ledger.
  const cleared=trip=>!!(trip.ruanJob||trip.journey?.fit?.returned);
  function clear(x,y,accepted){
    if(x< -14.6||x>14.6||y< -8.9||y>2.9)return false;
    const side=Math.abs(x-hatch.x);
    if(y>foot-.22&&side<1.56){
      if(side>.91||!accepted||y>hatch.y-.16)return false;
    }else if(x>-.65&&y> -1.35)return false;
    return !blocks.some(([a,b,l,w])=>Math.abs(x-a)<l&&Math.abs(y-b)<w);
  }
  function nearby(s){
    if(s.boarding)return;
    if(Math.hypot(s.p.x-radio.x,s.p.y-radio.y)<2.08&&s.p.y<radio.y)return 'radio';
    if(Math.abs(s.p.x-hatch.x)<1.02&&s.p.y>=hatch.y-1.42)return 'board';
    if(Math.hypot(s.p.x-hatch.x,s.p.y-foot)<1.95)return 'ramp';
  }
  function board(s,accepted){
    if(!accepted||nearby(s)!=='board')return false;
    s.boarding=true;s.start={...s.p};s.vx=s.vy=0;return true;
  }
  function step(s,dt,keys,accepted){
    const p=s.p,ox=p.x,oy=p.y;
    s.time+=dt;
    const mid=code=>Number(keys.has(code));
    const side=mid('d')-mid('a'),forward=mid('w')-mid('s');
    const run=keys.has('Shift');
    if(!s.boarding){
      const speed=(run?5.5:3.1)/Math.max(1,Math.hypot(side,forward));
      const k=1-Math.exp(-dt*(side||forward?9:14));
      s.vx+=(side*speed-s.vx)*k;s.vy+=(forward*speed-s.vy)*k;
      if(clear(p.x+s.vx*dt,p.y,accepted))p.x+=s.vx*dt;else s.vx=0;
      if(clear(p.x,p.y+s.vy*dt,accepted))p.y+=s.vy*dt;else s.vy=0;
    }else{
      s.lift+=dt;
      p.x=s.start.x+(hatch.x-s.start.x)*smooth(s.lift/.75);
      p.y=s.start.y+(hatch.y+1.38-s.start.y)*smooth((s.lift-.22)/1.55);
    }
    s.slide=clamp(s.slide+(accepted&&(s.boarding?s.lift<1.68:nearby(s)==='board')?1:-1)*dt*1.8);
    s.z=height(p.x,p.y);
    s.speed=Math.hypot(p.x-ox,p.y-oy)/dt;
    if(s.speed>.085||s.boarding){
      const angle=(s.boarding?Math.PI/2:Math.atan2(p.y-oy,p.x-ox))-s.facing;
      s.facing+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-16*dt));
    }
    return {forward,side,run};
  }
  // Static scenery is batched once per visit. Door leaves, clamps, hull,
  // personnel and traffic have their own transforms.
  const steel=[70,86,103],dark=[24,34,46],shadow=[10,16,22],ivory=[171,182,180],amber=[223,139,47],
    cool=[123,244,255],hot=[255,180,77],red=[255,67,46],white=[237,247,250];
  const luminous=new Set([hot,cool,white,red]);
  function geometry(build){
    const q=SloCrawler.shapes();
    build(q);
    for(const f of q.faces)if(luminous.has(f.color))f.mat=6;
    return SceneGraphics.build(q.faces);
  }
  function decal(q,x,y,z,w,h,id){
    CabinFinish.decal(q,[[x+w/2,y,z+h],[x-w/2,y,z+h],[x-w/2,y,z],[x+w/2,y,z]],id);
  }
  function crate(q,x,y,z,i){
    const col=[amber,steel,ivory,[59,114,122]][i%4],box=q.box;
    box(x,y,z,1.46,1.28,1.18,col);
    for(const dz of [.015,1.08])box(x,y,z+dz,1.51,1.33,.09,dark);
    for(const side of [-1,1]){
      box(x+side*.61,y,z,.11,1.35,1.19,dark);
      box(x+side*.61,y-.688,z+.79,.102,.03,.18,ivory);
    }
    decal(q,x,y-.65,z+.15,1.03,.88,i%2?4:3);
    box(x+.35,y-.67,z+.92,.23,.05,.036,hot);
  }
  function buildDeck(q){
    const {box,cylinder:rod}=q;
    box(0,0,-.36,38,28,.3,shadow);
    for(let i=-9;i<=9;i++)for(let j=-6;j<=6;j++){
      const x=i*2,y=j*2;
      box(x,y,-.065,1.968,1.967,.065,j%3===0?[67,83,97]:[53,68,83]);
      if(i%4===0||j===-4||j===0){
        CabinFinish.decal(q,[[x+.96,y+.96,.004],[x-.96,y+.96,.004],[x-.96,y-.96,.004],[x+.96,y-.96,.004]],0);
      }else{
        for(const a of [-1,1])for(const b of [-1,1])box(x+.82*a,y+.83*b,.002,.104,.036,.006,dark);
      }
    }
    for(const y of [-6.76,-4.59]){
      box(0,y,.009,35,.105,.006,amber);
      box(0,y-.17,.009,35,.035,.006,ivory);
      for(let i=-8;i<=8;i++)box(i*2,y+.18,.008,.66,.064,.012,i%3===0?hot:dark);
    }
    for(const x of [-9.43,-6.57,5.55,8.45]){
      box(x,-2.4,.018,.06,3.9,.01,ivory);
      for(let j=0;j<5;j++)box(x,-.9-.72*j,.025,.085,.17,.006,x<0?cool:hot);
    }
    // Pressurized window, ceiling truss, service walkway and bay doors.
    for(let i=-3;i<=3;i++){
      const x=i*6;
      if(x>0)continue;
      box(x,10,0,.57,1.12,14,steel);box(x,9.4,0,.27,.22,14,dark);
      box(x,9.25,1,.062,.1,7,cool);
      for(const side of [-1,1]){
        rod([x,9.5,6.5],[x+side*2.44,9.5,10],.19,dark,6);
        rod([x,9.4,3],[x+side*1.68,9.4,.6],.11,steel,6);
      }
      for(const z of [1.6,6.35,9.6])box(x,9.32,z,.91,1,.37,amber);
      box(x,5.7,9.7,.85,10,.67,steel);
      box(x,5.5,9.62,.25,7,.09,white);
    }
    for(const z of [.38,10.6,11.8])box(0,13,z,42,.82,.42,dark);
    for(const y of [4.8,8.7])for(const z of [11.95,12.42])rod([-20,y,z],[20,y,z],.095,amber,10);
    for(let i=-18;i<18;i++){
      const x=i+.5;
      if(x>0)continue;
      box(x,9,0,.98,.8,1.25,steel);
      box(x,8.51,.17,.81,.22,.73,dark);
      box(x,8.35,1.02,.53,.1,.074,i%3?white:hot);
      if(i%2===0)box(x,8.5,1.26,.06,.06,.86,steel);
    }
    for(const z of [1.68,2.13])box(-9,8.5,z,18,.08,.06,amber);
    for(const side of [-1,1]){
      const x=side*16;
      if(side<0)box(x,0,-.04,.8,24,13,dark);
      else{
        box(x,-6.6,0,.8,10.8,11,dark);
        box(x,5.4,0,.8,13,1.15,steel);
        for(let j=0;j<12;j++)box(x-.13,j,.94,1,.21,.3,j%2?hot:cool);
        for(const y of [-1.32,12.5]){
          box(x,y,0,1,1,12,dark);box(x-.57,y,0,.16,.23,11,hot);
        }
      }
      for(let i=-5;i<(side<0?5:0);i++){
        box(x-side*.48,2*i,.06,.3,1.9,7,steel);
        box(x-side*.67,2*i,1.65,.14,1.82,.33,amber);
        box(x-side*.68,2*i,3,.16,1.46,.12,white);
      }
    }
    StationShift.build(q);
    for(let i=0;i<pallets.length;i++){
      const [x,y,n]=pallets[i];
      for(let j=0;j<n;j++)crate(q,x,y,j*1.19,i*3+j);
    }
    // Guard rail at the edge of the service pit.
    for(const [x,l,y] of [[-8.13,15.3,3.63],[2.26,6.47,-.84],[12.22,7.5,-.84]]){
      for(const z of [.06,.53,1.02])box(x,y,z,l,.08,.075,z===1.02?amber:steel);
      for(let a=-l/2;a<=l/2;a+=1.5){
        box(x+a,y,0,.09,.14,1.08,steel);box(x+a,y,1.065,.11,.16,.07,hot);
      }
    }
    // Radio console with aerials, shielded wire runs and a live spectrum.
    const x=radio.x,y=radio.y;
    box(x,y+.55,0,3.5,1.1,.19,dark);box(x,y+.62,.18,3.18,.78,2.73,steel);
    box(x,y+.17,1.21,2.82,.18,1.51,shadow);box(x,y+.02,1.32,2.59,.1,1.26,[9,53,66]);
    for(const sign of [-1,1]){
      const a=x+1.53*sign;
      box(a,y,0,.31,.54,3.2,dark);
      box(a,y-.3,.42,.16,.07,2.52,cool);
      box(a,y,3.1,.38,.66,.17,ivory);
      rod([a,y,3.14],[a,y,4.08],.052,steel);
      box(a,y,4.06,.11,.09,.13,red);
      decal(q,x+sign*.69,y+.21,.12,1.24,1,5);
    }
    box(x,y,1.02,2.85,.73,.16,steel);box(x,y-.372,1.13,2.72,.032,.035,cool);
    for(let i=0;i<18;i++)box(x-1.22+i*.145,y-.22,1.18,.08,.12,.018,i%3?dark:hot);
    // Flight deck. A rotating beacon marks the line the pilot must not cross.
    for(const x of [4.7,9.3]){
      box(x,5.24,.03,1.34,2.34,.46,dark);
      for(const a of [-1,1])rod([x+.39*a,5.24,.41],[x,5.24,2.1],.12,ivory);
      box(x,5.24,1.87,1.13,1.36,.37,amber);
    }
    for(let i=0;i<18;i++){
      const a=i*Math.PI/9,b=a+.28;
      const line=(u,r)=>[7+Math.cos(u)*r,4.2+Math.sin(u)*r*.61,.031];
      q.face([line(a,8),line(a,8.15),line(b,8.15),line(b,8)],i%3?amber:hot);
    }
  }
  function gangway(q){
    const {x,y}=hatch;
    const step=(side,t,dz=0)=>[x+side,foot+(y-foot)*t,deck*t+dz];
    q.face([step(-1.2,0),step(1.2,0),step(1.2,1),step(-1.2,1)],dark);
    for(let j=0;j<21;j++){
      const u=j/21,v=u+.043;
      q.face([step(-1.12,u,.012),step(1.12,u,.012),step(1.12,v,.012),step(-1.12,v,.012)],j%7===0?amber:steel);
    }
    for(const sign of [-1,1]){
      const a=sign*1.15;
      for(const [dz,r,color] of [[0,.087,steel],[.13,.033,hot],[.55,.032,steel],[.96,.055,amber]]){
        q.cylinder(step(a,0,dz),step(a,1,dz),r,color,8);
      }
      for(let j=0;j<=5;j++)q.cylinder(step(a,j/5),step(a,j/5,.96),.049,dark,8);
      q.box(x+a,y+.94,0,.38,2,deck+2.53,steel);
      q.box(x+a,y-.11,deck,.19,.06,2.37,cool);
      q.box(x+a,y-.11,.18,.32,.16,1.06,amber);
    }
    q.box(x,y+1,deck-.16,2.5,2.5,.16,dark);
    q.box(x,y+1,deck+2.28,2.54,2.5,.33,dark);
    q.box(x,y-.32,deck+2.34,2.36,.12,.076,hot);
    q.box(x,y+1.64,deck,2.5,.25,2.5,shadow);
    for(const side of [-1,1]){
      q.box(x+side*.94,y+.54,deck,.08,1.12,2.25,dark);
      q.box(x+side*.76,y+1.48,deck+.11,.026,.07,2,cool);
    }
  }
  function create(trip,canvas){
    const s=start(),keys=new Set(),gfx=SceneGraphics;
    const g={speed:0,stride:0,gait:0,facing:s.facing,jump:0,clock:0,vx:0,vy:0};
    const major=FieldCrew.ids.includes(trip.crew?.major)?trip.crew.major:'rush';
    const b={p:s.p,g,kit:{tool:-1},time:0,swarm:{crew:{major}}};
    g.gasBattle=b;
    const ctx=canvas.getContext('2d'),sky=new Image();
    sky.src='assets/slo-limb.png';
    ExpeditionVessel.setCraft(trip.craft);
    const scale=.136;
    let berthY=4.95;
    // Leave a clear entry between the forward edge of the lock and the widest engine pod.
    for(const face of ShipModules.get(trip.craft))for(const point of face.p)berthY=Math.max(berthY,2.05-point[1]*scale);
    let env,ramp,panels,avatar,shift,screen,gate;
    if(gfx?.available){
      env=geometry(buildDeck);ramp=geometry(gangway);
      panels=[-1,1].map(sign=>geometry(q=>{
        q.box(sign*.5,0,0,1,.14,2.28,dark);
        decal(q,sign*.5,-.075,.03,.98,2.22,sign>0?2:1);
      }));
      gate=geometry(q=>{
        q.box(0,0,0,2.26,.15,.26,dark);
        for(let i=-4;i<=4;i++)q.box(i*.24,-.081,.02,.14,.02,.22,i%2?red:amber);
      });
      screen=geometry(q=>q.box(0,0,0,.05,.023,1,cool));
      shift=StationShift.create(trip.craft,geometry);
    }
    function stop(){
      keys.clear();s.vx=s.vy=s.speed=0;
    }
    function update(dt){
      const n=Math.max(1,Math.ceil(dt*60));
      for(let i=0;i<n;i++){
        const prev={...s.p},input=step(s,dt/n,keys,cleared(trip));
        g.speed=s.speed;g.facing=s.facing;g.walkYaw=s.facing;g.stride+=s.speed*dt/n*2.8;
        g.vx=s.vx;g.vy=s.vy;g.clock=b.time=s.time;
        CrewSuit.advance(b,prev,dt/n,input);
      }
    }
    function render(intro=1){
      const w=canvas.width,h=canvas.height,t=s.time,p=s.p;
      const close=smooth((s.lift-1.7)/1.7),rise=smooth((s.lift-2.8)/2);
      const away=clamp((s.lift-4)/2)**2;
      const pull=smooth(intro/.69),settle=smooth((intro-.51)/.49);
      const frame=(initial,wide,normal)=>(initial+(wide-initial)*pull)*(1-settle)+normal*settle;
      const camX=frame(-5.88,.1,clamp(p.x,-11.6,11.6)+close*1.2-(s.arriving?away*4:0));
      const cy=frame(-7.28,-17.2,p.y-8.15-6.4*close),cz=frame(1.65,6.33,4.81+s.z+close*1.7);
      const tilt=frame(.057,.208,.335-.13*close),f=Math.min(h*.99,w*.87),c=Math.cos(tilt),a=Math.sin(tilt);
      function project(x,y,z){
        const d=(y-cy)*c-(z-cz)*a;
        return [w/2+f*(x-camX)/d,h/2-f*((y-cy)*a+(z-cz)*c)/d];
      }
      ctx.fillStyle='#050d1a';ctx.fillRect(0,0,w,h);
      const bg=sky.naturalWidth?sky:Art.sky;
      const size=Math.max(1.35*w/bg.width,1.33*h/bg.height);
      ctx.drawImage(bg,(w-bg.width*size)*.5-w*camX*.009,-.49*h,bg.width*size,bg.height*size);
      for(let i=0;i<260;i++){
        ctx.fillStyle=i%3===0?'#b6e2ffac':'#fff5ce73';
        ctx.fillRect((w*(i*431%997)/997-camX*2+w)%w,(i*719%1001)*h/2400,1.5,1.5);
      }
      if(!gfx?.available){plan(ctx,w,h);return}
      gfx.start(w,h,[camX,cy,cz],[1,0,0],[0,a,c],[0,c,-a],[2*f/w,2*f/h],false,t,[1000,1000,0],[p.x,p.y,s.z]);
      gfx.berthLighting(p.x,p.y,s.z);
      const flashes=shift.render(t,p);
      gfx.draw(env);
      for(let i=-15;i<=15;i++){
        const height=.055+.64*Math.pow(Math.sin(i*7+t*2.6)*Math.cos(i*.11),2);
        gfx.draw(screen,[radio.x+i*.075,radio.y-.05,1.94-height*.5],[1,1,height]);
      }
      const down=(s.arriving?smooth((s.lift-1.58)/.91):smooth((s.lift-2.26)/1.29))*(deck+2.75);
      gfx.draw(ramp,[0,0,-down]);
      if(!cleared(trip))gfx.draw(gate,[hatch.x,foot,.7]);
      for(const [i,m] of panels.entries())gfx.draw(m,[hatch.x+(i?1:-1)*smooth(s.slide),hatch.y,deck-down]);

      const ship=[7+away*(s.arriving?-19:19),berthY,2.97+rise*1.58+away*(s.arriving?4.9:1.8)],pitch=.09*rise;
      ExpeditionVessel.draw(ship,[scale,scale,scale],pitch,0,0);
      const power=smooth((s.lift-3.52)/.98)*(s.arriving?.18+.4*away:1);
      if(power)gfx.glowPass(()=>{
        for(const [x,y,z,r] of ExpeditionVessel.engines){
          const point=u=>[ship[0]+scale*(u*Math.cos(pitch)-z*Math.sin(pitch)),
            ship[1]+scale*y,ship[2]+scale*(u*Math.sin(pitch)+z*Math.cos(pitch))];
          gfx.exhaust(point(x),point(x-power*(30+3*Math.sin(t*39)+away*26)),scale*r*power);
        }
      });
      if(s.arriving?s.lift<.82:s.lift<1.68){
        const faces=[];faces.eva=[];
        Surveyor.model(faces,[0,0,0],g,b.kit);
        avatar=gfx.build(faces,avatar);
        gfx.draw(avatar,[p.x,p.y,s.z+.025]);
      }
      ctx.drawImage(gfx.canvas,0,0,w,h);
      const beacon=(x,y,z,color,r)=>{
        const [px,py]=project(x,y,z),radius=f*r/(y-cy);
        const glow=ctx.createRadialGradient(px,py,0,px,py,radius);
        glow.addColorStop(0,color+'90');glow.addColorStop(.15,color+'48');glow.addColorStop(1,color+'00');
        ctx.fillStyle=glow;ctx.fillRect(px-radius,py-radius,radius*2,radius*2);
      };
      ctx.save();ctx.globalCompositeOperation='lighter';
      for(const sign of [-1,1]){
        beacon(-8+sign*1.53,1.4,4.1,'#ff5533',.19+.19*Math.sin(t*4)**2);
        if(!close)beacon(7+sign*1.15,foot,.14,'#ff9d3b',.5);
      }
      ctx.restore();
      StationShift.weld(ctx,project,beacon,flashes,t);
      if(!s.boarding&&!s.arriving&&intro===1){
        if(cleared(trip)&&Math.abs(p.x-7)>1.28){
          // Lead back around the freight pallets before pointing at the ramp.
          for(let i=0;i<21;i++){
            const x=-8+Math.max(0,i-5)*.94,y=-5.53+Math.max(0,5-i)*.97;
            if(Math.hypot(x-p.x,y-p.y)<.69||i<5&&p.x>-5.5)continue;
            const pulse=(t*5-i+42)%7;
            beacon(x,y,.06,'#ffad3f',.11+.27*Math.exp(-pulse));
          }
        }
        if(!cleared(trip))mark(ctx,project(-8,1.38,3.7),w,h,'◈  COM · 01','#8bf7ec');
        else mark(ctx,project(7,1.1,4.6),w,h,'07  /  '+trip.craft,'#ffce80');
      }
    }
    function mark(c,[x,y],w,h,text,color){
      const k=clamp(h/800,.7,2.5);
      c.save();c.translate(clamp(x,75*k,w-75*k),clamp(y,h*.18,h*.67));c.scale(k,k);
      c.fillStyle='#031020da';c.fillRect(-61,-22,122,33);c.fillStyle=color;
      c.fillRect(-61,10,122,2);c.font='bold 16px monospace';c.textAlign='center';c.fillText(text,0,1);
      if(x>w-75*k)c.rotate(-Math.PI/2);else if(x<75*k)c.rotate(Math.PI/2);
      const v=x>w-75*k||x<75*k?64:16;
      c.beginPath();c.moveTo(-5,v);c.lineTo(5,v);c.lineTo(0,v+6);c.fill();c.restore();
    }
    function plan(c,w,h){
      c.save();c.translate(w/2,h/2);const k=Math.min(w/33,h/22);c.scale(k,k);
      c.fillStyle='#081628e8';c.fillRect(-16,-8,32,18);
      c.fillStyle='#527080';for(const [x,y,r,d] of blocks)c.fillRect(x-r,-y-d,2*r,2*d);
      c.fillStyle='#75ede1';c.fillRect(-9,-1.6,2,.6);
      c.fillStyle=cleared(trip)?'#dbb869':'#8a4433';c.fillRect(6,-1,2,5);
      function ship(craft,x,y,size){
        c.save();c.translate(x,-y);c.scale(size,size);
        BrokerArt.ship(c,{craft,extension:0},s.time,0,0,0,0,0);c.restore();
      }
      function icon(x,y,color,r){
        c.fillStyle=color;c.beginPath();c.arc(x,-y,r,0,2*Math.PI);c.fill();
      }
      const [one,two]=StationShift.neighbors(trip.craft);
      ship(one,-4.8,5.9,.074);ship(two,-12,5.9,.062);
      ship(trip.craft,7+(s.arriving?-19:19)*clamp((s.lift-4)/2)**2,4,.108);
      for(const route of StationShift.lines){
        const {pose:[x,y,angle],grip}=StationShift.loadAt(route,s.time);
        icon(x,y,'#70ccbe',.32);
        if(grip>.5)icon(x+.46*Math.cos(angle),y+.46*Math.sin(angle),'#ffe08d',.22);
      }
      icon(-10.95,1.14,'#beb8ff',.32);
      icon(-4.6,2.75,'#ffad60',.34);icon(2.9,-2.68,'#ffad60',.34);
      if(s.lift<1.68)icon(s.p.x,s.p.y,'#fff',.43);
      c.restore();
    }
    return {s,keys,stop,update,render,near:()=>nearby(s),board:()=>board(s,cleared(trip))};
  }
  return {start,clear,step,nearby,board,cleared,create};
})();
