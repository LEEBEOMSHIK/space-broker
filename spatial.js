// Both cameras project the same world coordinates used by the flight simulation.
const SpatialFlight = (() => {
  const tau=Math.PI*2,near=12;
  const ivory=[219,215,200],steel=[103,119,128],graphite=[57,67,76],orange=[199,110,67];

  // Rings are cross-sections of a solid running along the longitudinal X axis.
  function shell(mesh,sections,sides,materials,cy=0,cz=0){
    const rings=sections.map(([x,w,h])=>Array.from({length:sides},(_,i)=>{
      const a=tau*(i+.5)/sides;return [x,cy+w*Math.cos(a),cz+h*Math.sin(a)];
    }));
    mesh.push([rings[0].slice().reverse(),materials[0]]);
    for(let j=1;j<rings.length;j++)for(let i=0;i<sides;i++){
      const k=(i+1)%sides;
      mesh.push([[rings[j-1][i],rings[j-1][k],rings[j][k],rings[j][i]],materials[(j-1)%materials.length]]);
    }
    mesh.push([rings.at(-1),materials.at(-1)]);
  }
  function box(mesh,x,y,z,l,w,h,mat){
    shell(mesh,[[x-l/2,w*.7071,h*.7071],[x+l/2,w*.7071,h*.7071]],4,[mat],y,z);
  }
  function rockMesh(type,variant){
    const mesh=[];
    if(type===3){
      shell(mesh,[[-.35,.23,.24],[-.25,.33,.34],[.21,.33,.34],[.31,.23,.24]],8,[steel,[199,153,77],ivory]);
      box(mesh,0,0,0,.08,2.18,.08,steel);
      for(const s of [-1,1]){
        for(let bay=0;bay<(s<0?1:2);bay++){
          const cy=s*(.54+.40*bay);
          box(mesh,0,cy,0,.64,.39,.038,[179,176,148]);
          for(const x of [-.20,0,.20])for(const dy of [-.09,.09]){
            box(mesh,x,cy+dy,.026,.181,.157,.015,[37+bay*9,64,107+bay*19]);
            box(mesh,x,cy+dy,-.026,.181,.157,.015,[50,73,99]);
          }
        }
      }
      shell(mesh,[[.29,.06,.06],[.40,.08,.08],[.55,.25,.25],[.57,.25,.25]],14,[graphite,steel,ivory]);
      box(mesh,.56,0,0,.35,.025,.025,copperFoil);
      box(mesh,-.17,0,.52,.027,.027,.52,ivory);return mesh;
    }
    if(type===4){
      const plate=[[-.83,-.40,0],[.69,-.39,0],[.82,.11,.08],[.46,.14,.12],[.38,.39,.16],[-.70,.34,0]];
      mesh.push([plate,ivory],[plate.map(([x,y,z])=>[x,y,z-.08]).reverse(),steel]);
      for(let i=0;i<plate.length;i++){const a=plate[i],b=plate[(i+1)%plate.length];mesh.push([[a,b,[b[0],b[1],b[2]-.08],[a[0],a[1],a[2]-.08]],graphite]);}
      for(const x of [-.61,-.36,-.11,.14,.39])box(mesh,x,-.06,-.11,.042,.62,.10,steel);
      box(mesh,-.55,-.035,.014,.13,.66,.025,orange);
      box(mesh,-.12,-.31,.038,.76,.047,.04,graphite);
      for(const x of [-.25,-.12,.01,.14])box(mesh,x,-.04,.037,.052,.30,.034,steel);
      shell(mesh,[[-.87,.034,.034],[-.25,.047,.047],[.66,.034,.034]],8,[copperFoil,graphite],.24,-.12);return mesh;
    }
    let seed=variant*1237+71;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const rows=[],n=type===2?16:20,bands=type===2?9:12,palette=[[151,123,92],[115,105,133],[126,174,192]][type];
    const phase=rand()*tau,stretch=.87+.37*rand(),width=.61+.36*rand();
    const pits=Array.from({length:5},()=>{const a=rand()*tau,z=rand()*1.7-.85,h=Math.sqrt(1-z*z);return [h*Math.cos(a),h*Math.sin(a),z,.13+rand()*.20]});
    for(let row=0;row<=bands;row++){
      const lat=(row/bands-.5)*Math.PI,ring=[];
      for(let i=0;i<n;i++){
        const a=tau*(i+(row%2)*.38)/n,x=Math.cos(a)*Math.cos(lat),y=Math.sin(a)*Math.cos(lat),z=Math.sin(lat);
        let r=.87+.16*Math.sin(3*x+phase)*Math.cos(4*y-2*z)+.11*Math.sin(5*z+phase)+.085*(rand()-.5)*Math.cos(lat);
        for(const [px,py,pz,radius] of pits){const d=Math.hypot(x-px,y-py,z-pz)/(radius*1.3);r+=.08*Math.exp(-((d-1)**2)*9)-.24*Math.exp(-d*d*1.5);}
        const ridge=type===2?Math.min(.61+.14*x,.84*z*r):z*r;
        ring.push([x*r*stretch+.14*z*z,y*r*width,ridge+.18*x*y]);
      }
      rows.push(ring);
    }
    for(let j=1;j<=bands;j++)for(let i=0;i<n;i++){
      const k=(i+1)%n,a=rows[j-1][i],b=rows[j-1][k],d=rows[j][i],e=rows[j][k];
      const mat=palette.map(x=>x*(.93+.12*rand()));
      if(j>1)mesh.push([[a,b,e],mat,true]);if(j<bands)mesh.push([[a,e,d],mat,true]);
      // Embedded mineral seams follow the face as the stone tumbles.
      if(j>1&&j<bands&&rand()>.95){
        const vein=(u,v)=>a.map((n,i)=>(n+(b[i]-n)*u+(e[i]-n)*v)*1.013);
        mesh.push([[vein(.1,.14),vein(.69,.1),vein(.21,.28)],type===2?[186,236,246]:type===1?[184,164,198]:[184,134,98]]);
      }
    }
    return mesh;
  }
  const copperFoil=[181,117,67];
  const meshes=Array.from({length:26},(_,i)=>rockMesh(i<24?Math.floor(i/8):i-21,i));
  let grainPattern;
  const regolith=new Image();
  regolith.onload=()=>{
    const tile=document.createElement('canvas');tile.width=tile.height=256;
    const ctx=tile.getContext('2d');
    ctx.filter='grayscale(1) contrast(1.8) brightness(1.3)';ctx.drawImage(regolith,0,0,256,256);
    grainPattern=ctx.createPattern(tile,'repeat');
  };
  regolith.src='regolith.jpg';
  function camera(player,mode,a,boost,inspect=false,sensor=null){
    const chase=mode===3,slip=-Math.sin(a)*player.vx+Math.cos(a)*player.vy;
    const yaw=sensor?sensor.a:chase?a-.09+.22*Math.tanh(slip/115):inspect?-2.03:-.96;
    const ca=Math.cos(yaw),sa=Math.sin(yaw),tilt=chase?player.pitch:0;
    const ct=Math.cos(tilt),st=Math.sin(tilt);
    const pitch=sensor?-sensor.pitch:chase?.045-tilt:inspect?.54:.77,cp=Math.cos(pitch),sp=Math.sin(pitch);
    const focal=chase?405-26*boost:2320;
    const arm=chase?116+22*boost:inspect?500:1800,above=chase?41:0,shoulder=chase?-14:0;
    const back=chase?arm*ct+above*st:arm*cp;
    const eye=sensor?[sensor.x,sensor.y,sensor.z]:[player.x-ca*back-sa*shoulder,player.y-sa*back+ca*shoulder,
      player.z+(chase?above*ct-arm*st:arm*sp)];
    const roll=(chase&&!sensor) ? .23*player.bank : 0,cr=Math.cos(roll),sr=Math.sin(roll);
    const front=[ca*cp,sa*cp,-sp];
    const right=[-sa*cr+ca*sp*sr,ca*cr+sa*sp*sr,cp*sr];
    const up=[ca*sp*cr+sa*sr,sa*sp*cr-ca*sr,cp*cr];
    const dot=(v,x,y,z)=>v[0]*x+v[1]*y+v[2]*z;
    function transform(x,y,z=0){
      x-=eye[0];y-=eye[1];z-=eye[2];return [dot(right,x,y,z),dot(up,x,y,z),dot(front,x,y,z)];
    }
    function project(p){
      const scale=focal/p[2];
      return {x:500+p[0]*scale,y:300-p[1]*scale,k:scale};
    }
    const elevation=Math.atan2(eye[2]-player.z,Math.hypot(player.x-eye[0],player.y-eye[1]));
    const hullYaw=Math.atan2(player.y-eye[1],player.x-eye[0]);
    const hullUp=[Math.cos(hullYaw)*Math.sin(elevation),Math.sin(hullYaw)*Math.sin(elevation),Math.cos(elevation)];
    const hullRoll=Math.atan2(dot(right,...hullUp),dot(up,...hullUp));
    return {transform,project,hullYaw,hullRoll,chase,elevation,focal,front,up,right,eye};
  }
  // Sample directions on the celestial sphere. Only camera attitude moves this sky.
  const stars=Array.from({length:2600},(_,i)=>{
    const z=1-2*(i+.5)/2600,r=Math.sqrt(1-z*z);
    const lon=i*2.3999632297+Math.sin(i*77.31)*.023;
    return [Math.cos(lon)*r,Math.sin(lon)*r,z,(i*79%113)/113];
  });
  function chaseSky(c,cam,frame){
    c.fillStyle='#080c19';c.fillRect(frame.left,frame.top,frame.width,frame.height);
    function direction(x,y,z){
      const d=x*cam.front[0]+y*cam.front[1]+z*cam.front[2];
      if(d<.20)return null;
      return cam.project([x*cam.right[0]+y*cam.right[1]+z*cam.right[2],
        x*cam.up[0]+y*cam.up[1]+z*cam.up[2],d]);
    }
    // Overlapping clouds trace a tilted band anchored to the same directions as the stars.
    for(let i=0;i<72;i++){
      const a=i*tau/72,lat=.34*Math.sin(a+.25)+.065*Math.sin(i*1.7);
      const p=direction(Math.cos(a)*Math.cos(lat),Math.sin(a)*Math.cos(lat),Math.sin(lat));
      if(!p)continue;
      const r=p.k*(.10+.08*(1+Math.sin(i*1.4)));
      const g=c.createRadialGradient(p.x,p.y,0,p.x,p.y,r);
      g.addColorStop(0,i%3?'rgba(98,81,132,.15)':'rgba(67,102,133,.18)');g.addColorStop(1,'rgba(50,52,90,0)');
      c.fillStyle=g;c.fillRect(p.x-r,p.y-r,r*2,r*2);
    }
    for(const [x,y,z,v] of stars){
      const p=direction(x,y,z);
      if(!p||p.x<frame.left||p.x>frame.left+frame.width||p.y<frame.top||p.y>frame.top+frame.height)continue;
      c.globalAlpha=.22+.73*v*v;c.fillStyle=v>.96?'#fff0ce':'#c9d8f5';
      const size=.75+1.15*v*v*v;c.fillRect(p.x,p.y,size,size);
    }
    c.globalAlpha=1;
  }
  let hardware;
  const shadowSpheres=new Float32Array(16);
  function buildPlanet(){
    const faces=[],ring=(i,j)=>{
      const lon=i*tau/48,lat=(j/32-.5)*Math.PI;
      return [Math.cos(lon)*Math.cos(lat),Math.sin(lon)*Math.cos(lat),Math.sin(lat)];
    };
    for(let j=0;j<32;j++)for(let i=0;i<48;i++){
      const p=[ring(i,j),ring(i+1,j),ring(i+1,j+1),ring(i,j+1)];
      faces.push({p,normals:p,color:ivory,mat:25});
    }
    return SceneGraphics.build(faces);
  }
  function buildDust(){
    const faces=[],corners=[[-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0]];
    let seed=14917;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    for(let i=0;i<1800;i++){
      const center=[random()*1500,random()*1500,random()*800];
      faces.push({p:[center,center,center,center],normals:corners,color:[174,192,206],mat:26});
    }
    return SceneGraphics.build(faces);
  }
  function orbitalMeshes(){
    const build=(mesh,material)=>SceneGraphics.build(mesh.map(([p,color,mineral])=>{
      if(!mineral)return {p,color,mat:material};
      const u=p[1].map((v,i)=>v-p[0][i]),v=p[2].map((n,i)=>n-p[0][i]);
      const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],len=Math.hypot(...n)||1;
      const flat=material===18?.76:.64;
      return {p,color,mat:material,normals:p.map(vertex=>n.map((f,i)=>flat*f/len+(1-flat)*vertex[i]))};
    }));
    const rocks=meshes.map((m,i)=>build(m,i<24?16+Math.floor(i/8):20));
    function emitter(rings,color,material){
      const mesh=[];shell(mesh,rings,16,[color]);return build(mesh,material);
    }
    const plume=emitter([[0,.74,.74],[.08,1,1],[.24,.68,.68],[.46,.58,.58],[.71,.32,.32],[1,.012,.012]],[75,173,254],22);
    const core=emitter([[0,.72,.72],[.14,.82,.82],[.43,.48,.48],[1,.015,.015]],[151,240,255],22);
    const laser=emitter([[0,.92,.92],[1,.92,.92]],[255,167,61],23);
    const casing=[];
    shell(casing,[[0,.7,.7],[.09,1,1],[.2,.87,.87],[.61,.87,.87],[.7,.85,.85],[.84,.72,.72],[1,.06,.06]],12,[graphite,steel,ivory,orange,ivory,graphite]);
    for(const [y,z] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const fin=[[.01,y*.7,z*.7],[0,y*1.75,z*1.75],[.17,y*1.48,z*1.48],[.32,y*.75,z*.75]];
      casing.push([fin,steel],[fin.slice().reverse(),steel]);
    }
    const missileBody=build(casing,0);
    const ion=emitter([[0,.8,.8],[1,1,1]],[250,153,70],23);
    return {rocks,plume,core,laser,missileBody,ion,planet:buildPlanet(),dust:buildDust()};
  }
  function drawOrbitalSolids(c,s,cam,local){
    hardware??=orbitalMeshes();
    const {frame,belt,player}=s,ratio=c.getTransform().a;
    SceneGraphics.start(Math.round(frame.width*ratio),Math.round(frame.height*ratio),cam.eye,cam.right,cam.up,cam.front,
      [2*cam.focal/frame.width,2*cam.focal/frame.height],false,s.time,[0,0,0],[0,0,0],true,[player.vx,player.vy,player.vz]);
    if(cam.chase){
      const r=OrbitNav.units(OrbitNav.radiusKm);
      if(!s.regionalSky)SceneGraphics.draw(hardware.planet,[s.approach.x,s.approach.y,0],[r,r,r]);
      const range=o=>(o.x-player.x)**2+(o.y-player.y)**2+(o.z-player.z)**2;
      const nearby=belt.rocks.filter(o=>salvageTypes[o.type].mineral&&range(o)<280**2);
      nearby.sort((a,b)=>range(a)-range(b));shadowSpheres.fill(0);
      nearby.slice(0,4).forEach((o,i)=>shadowSpheres.set([o.x,o.y,o.z,o.r*.80],i*4));
      SceneGraphics.orbitShadows(shadowSpheres);
    }
    function rock(texture,x,y,z,r,yaw,roll,flash=0){
      const [u,v,d]=cam.transform(x,y,z);
      if(d+r*1.4<near||d>10000||Math.abs(u)>d*frame.width/(2*cam.focal)+2*r||Math.abs(v)>d*frame.height/(2*cam.focal)+2*r)return;
      SceneGraphics.draw(hardware.rocks[texture],[x,y,z],[r,r,r],0,roll,yaw,[flash*3,flash*1.9,flash*.85]);
    }
    for(const o of belt.rocks)rock(o.texture,o.x,o.y,o.z||0,o.r,o.angle,o.angle*.41,o.flash);
    for(const o of belt.chunks)rock(o.texture,o.x,o.y,o.z||0,o.r*.4*Math.min(1,o.life*4),o.angle,o.angle*.6);
    for(const o of belt.fragments)rock(salvageTypes[o.type].sprite,o.x,o.y,o.z,5,s.time*.8,s.time*.44);
    if(s.detected)rock(24,s.beacon.x,s.beacon.y,0,28,-.38,.3);
    if(!s.separateHull)SceneGraphics.draw(ExpeditionVessel.mesh,[player.x,player.y,player.z],[1,1,1],player.pitch,player.bank,player.a);
    for(const p of s.probes||[])if(p.type!==s.sensorType)
      SceneGraphics.draw(ScoutProbes.mesh(p.type),[p.x,p.y,p.z],[1,1,1],p.pitch,0,p.a);
    function shaft(mesh,a,b,r){
      const [x,y,z]=b.map((v,i)=>v-a[i]),length=Math.hypot(x,y,z);
      if(length>.01)SceneGraphics.draw(mesh,a,[length,r,r],Math.atan2(z,Math.hypot(x,y)),0,Math.atan2(y,x));
    }
    function exhaust(x,y,dx,dy,r){
      const a=local(x,y,0),lengthPulse=1+.055*Math.sin(s.time*43+y);
      shaft(hardware.plume,a,local(x+dx*lengthPulse,y+dy*lengthPulse,0),r);
      shaft(hardware.core,a,local(x+dx*.50,y+dy*.50,0),r*.66);
    }
    const m=belt.missile;
    if(m){
      const last=m.age>=.2&&m.trail.at(-2),dx=last?m.x-last.x:Math.cos(m.yaw)*Math.cos(m.pitch),dy=last?m.y-last.y:Math.sin(m.yaw)*Math.cos(m.pitch),dz=last?m.z-last.z:Math.sin(m.pitch);
      const length=Math.hypot(dx,dy,dz)||1;
      shaft(hardware.missileBody,[m.x,m.y,m.z],[m.x+dx/length*23,m.y+dy/length*23,m.z+dz/length*23],4.6);
    }
    SceneGraphics.glowPass(()=>{
      for(const shot of belt.pellets)shaft(hardware.laser,[shot.x-shot.vx*.012,shot.y-shot.vy*.012,shot.z-shot.vz*.012],[shot.x,shot.y,shot.z],2.8);
      if(m&&m.age>=.2)for(let i=1;i<m.trail.length;i++){
        const a=m.trail[i-1],b=m.trail[i];
        shaft(hardware.ion,[a.x,a.y,a.z],[b.x,b.y,b.z],.7+2.6*i/m.trail.length);
      }
      if(cam.chase)SceneGraphics.draw(hardware.dust);
      for(const side of [-1,1]){
        if(s.burn>0)exhaust(-52,side*16,-s.burn*19,0,3.9+s.glow*1.6);
        else if(s.burn<0)exhaust(-16,side*16,-s.burn*15,0,1.6);
      }
      if(Math.abs(s.turn)>.12){
        const sign=Math.sign(s.turn);
        for(const [x,y] of [[29,-sign*9],[-30,sign*22]])exhaust(x,y,0,Math.sign(y)*(3+Math.abs(s.turn)*3),1.15);
      }
      if(Math.abs(s.strafe)>.10)for(const x of [-26,21]){
        const sign=-Math.sign(s.strafe);
        exhaust(x,sign*(x<0?22:9),0,sign*17*Math.abs(s.strafe),1.35);
      }
      for(const p of belt.sparks){
        shaft(hardware.laser,[p.x,p.y,p.z||0],[p.x-p.vx*.035,p.y-p.vy*.035,(p.z||0)+1],1.05);
      }
      if(belt.beam){
        const {x,y,z}=ShipModules.muzzle(player,'laser'),a=[x,y,z],b=[belt.beam.endX,belt.beam.endY,belt.beam.endZ];
        shaft(hardware.laser,a,b,1.8);shaft(hardware.core,a,b,.72);
      }
    });
    c.drawImage(SceneGraphics.canvas,frame.left,frame.top,frame.width,frame.height);
  }
  function clipFace(points){
    const out=[];
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length],inside=a[2]>=near;
      if(inside)out.push(a);
      if(inside!==(b[2]>=near)){
        const u=(near-a[2])/(b[2]-a[2]);
        out.push([a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,near]);
      }
    }
    return out;
  }
  function render(c,s){
    const {player,belt,time,mode,frame}=s,cam=camera(player,mode,s.yaw,s.glow,s.inspect,s.sensor);
    const queue=[];
    function point(x,y,z=0){
      const p=cam.transform(x,y,z);return p[2]>=near?cam.project(p):null;
    }
    function add(mesh,x,y,z,r,angle,roll=0,flash=0){
      const mid=cam.transform(x,y,z),p=cam.project(mid);
      if(mid[2]+r*2<near||mid[2]>10000)return;
      if(mid[2]>r*2+near&&(Math.abs(p.x-500)>frame.width/2+50+2*r*p.k||Math.abs(p.y-300)>frame.height/2+50+2*r*p.k))return;
      const ca=Math.cos(angle),sa=Math.sin(angle),cr=Math.cos(roll),sr=Math.sin(roll);
      for(const [face,color,mineral] of mesh){
        const pts=face.map(([lx,ly,lz])=>{
          const lateral=ly*cr-lz*sr;
          return cam.transform(x+(lx*ca-lateral*sa)*r,y+(lx*sa+lateral*ca)*r,z+(ly*sr+lz*cr)*r);
        });
        const clipped=clipFace(pts);if(clipped.length<3)continue;
        const poly=clipped.map(cam.project),[u,v,w]=poly;
        if((v.x-u.x)*(w.y-u.y)-(v.y-u.y)*(w.x-u.x)<0)continue;
        const a=pts[0],b=pts[1],d=pts[2],ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];
        const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
        const light=.74+.44*(-nx*.45+ny*.7-nz*.55)/(Math.hypot(nx,ny,nz)||1);
        const fill='rgb('+color.map(k=>Math.min(255,Math.round(k*light+flash*230))).join(',')+')';
        let grain;
        if(mineral&&grainPattern&&r*p.k>11&&pts.every(v=>v[2]>=near)){
          const [a,b,d]=face;
          // Local planar UVs stay attached to the tumbling face.
          const e1=b.map((v,i)=>v-a[i]),e2=d.map((v,i)=>v-a[i]),l=Math.hypot(...e1)||1;
          const offset=e2.reduce((sum,v,i)=>sum+v*e1[i],0)/l;
          const height=Math.sqrt(Math.max(.0001,e2.reduce((sum,v)=>sum+v*v,0)-offset*offset));
          const dx=(v.x-u.x)/l,dy=(v.y-u.y)/l;
          grain=new DOMMatrix([dx/165,dy/165,(w.x-u.x-dx*offset)/(165*height),(w.y-u.y-dy*offset)/(165*height),u.x,u.y]);
        }
        queue.push({depth:clipped.reduce((a,p)=>a+p[2],0)/clipped.length,poly,fill,grain});
      }
    }
    function sprite(x,y,z,width,image){
      const p=point(x,y,z);if(!p)return;
      queue.push({depth:cam.transform(x,y,z)[2],draw:()=>c.drawImage(image,p.x-width*p.k/2,p.y-width*p.k/2,width*p.k,width*p.k)});
    }
    function line(x,y,z,ex,ey,ez,color,width){
      const a=cam.transform(x,y,z),b=cam.transform(ex,ey,ez);
      if(a[2]<near&&b[2]<near)return;
      if(a[2]<near||b[2]<near){
        const behind=a[2]<near?a:b,front=behind===a?b:a,u=(near-behind[2])/(front[2]-behind[2]);
        for(let i=0;i<3;i++)behind[i]+=(front[i]-behind[i])*u;
      }
      const u=cam.project(a),v=cam.project(b);
      queue.push({depth:(a[2]+b[2])/2,draw:()=>{c.strokeStyle=color;c.lineWidth=Math.max(.7,Math.min(22,width*u.k));c.beginPath();c.moveTo(u.x,u.y);c.lineTo(v.x,v.y);c.stroke()}});
    }
    c.save();
    const wrap=(v,n)=>((v%n)+n)%n;
    if(cam.chase){
      chaseSky(c,cam,frame);
      const dx=player.x-s.approach.x,dy=player.y-s.approach.y,dz=player.z;
      const radius=Math.hypot(dx,dy,dz),km=radius*OrbitNav.kmPerUnit-OrbitNav.radiusKm;
      if(!s.sensor&&Atmosphere.available&&km<2400&&km>0){
        const basis=Lander.tangentFrame(dx/radius,dy/radius,dz/radius);
        const axes=localCamera(cam,player,basis);
        const blend=Math.max(0,Math.min(1,(2400-km)/800));
        // The distant survey mesh stays behind the approaching atmospheric limb.
        if(blend<1){
          const r=OrbitNav.units(OrbitNav.radiusKm);
          if(SceneGraphics?.available){
            hardware??=orbitalMeshes();
            const ratio=c.getTransform().a;
            SceneGraphics.start(Math.round(frame.width*ratio),Math.round(frame.height*ratio),cam.eye,cam.right,cam.up,cam.front,
              [2*cam.focal/frame.width,2*cam.focal/frame.height],false,time,[0,0,0],[0,0,0],true);
            SceneGraphics.draw(hardware.planet,[s.approach.x,s.approach.y,0],[r,r,r]);
            c.drawImage(SceneGraphics.canvas,frame.left,frame.top,frame.width,frame.height);
          }else{
            const p=cam.transform(s.approach.x,s.approach.y,0);
            if(p[2]>near){const q=cam.project(p);c.drawImage(Art.planet,q.x-r*q.k,q.y-r*q.k,2*r*q.k,2*r*q.k)}
          }
        }
        c.save();c.translate(frame.left,frame.top);c.globalAlpha=blend*blend*(3-2*blend);
        Atmosphere.draw(c,frame.width,frame.height,[axes.offset[0],axes.offset[1],km*1000+axes.offset[2]],1,0,1,0,cam.focal,time,null,axes);
        c.restore();s.regionalSky=true;
      }
    }
    else{
      const tileWidth=2*frame.height;
      const offset=wrap(player.x*.025,tileWidth*2);
      for(let tile=Math.floor((frame.left+offset)/tileWidth);tile*tileWidth-offset<frame.left+frame.width;tile++){
        c.save();c.translate(tile*tileWidth-offset,frame.top);
        if(tile%2){c.translate(tileWidth,0);c.scale(-1,1)}
        c.drawImage(Art.sky,0,0,tileWidth,frame.height);c.restore();
      }
      // A wrapping star layer conveys heading even when the ship rotates at rest.
      const starPhase=player.x*.035;
      for(let i=0;i<120;i++){
        const x=frame.left+wrap(i*267.37-starPhase,frame.width),y=frame.top+(i*i*7.39+i*19.7)%frame.height;
        c.fillStyle=i%6?'#c4ced894':'#f6e1cbd9';c.fillRect(x,y,i%6?1:2,1.4);
      }
    }
    if(!s.sensor&&belt.impact>0)c.translate(Math.sin(time*95)*belt.impact*16,Math.cos(time*83)*belt.impact*16);
    // Local dust provides optic flow against the distant star field.
    const native=SceneGraphics?.available;
    if(!cam.chase||!native)for(let i=0;i<130;i++){
      const x=player.x+wrap(i*823.71+time*5-player.x,2200)-1100;
      const y=player.y+wrap(i*i*23.51+time*2-player.y,1700)-850;
      const z=player.z+wrap(i*53.37-player.z,260)-130,len=.009+s.glow*.050;
      line(x,y,z,x+(player.vx-9)*len,y+(player.vy-5)*len,z+player.vz*len,'#a7ced760',.85);
    }
    if(!cam.chase)sprite(s.approach.x+145,s.approach.y-92,-100,230,Art.planet);
    else if(!native&&!s.regionalSky)sprite(s.approach.x,s.approach.y,0,2*OrbitNav.units(OrbitNav.radiusKm),Art.planet);
    if(!native){
      for(const o of belt.rocks){
        const p=point(o.x,o.y,o.z||0);
        if(cam.chase&&p&&p.k*o.r<6)sprite(o.x,o.y,o.z||0,o.r*2,Art.rockSprites[o.texture]);
        else add(meshes[o.texture],o.x,o.y,o.z||0,o.r,o.angle,o.angle*.41,o.flash);
      }
      if(s.detected)add(meshes[24],s.beacon.x,s.beacon.y,0,28,-.38,.3);
      for(const o of belt.chunks)add(meshes[o.texture],o.x,o.y,o.z,o.r*.4*Math.min(1,o.life*4),o.angle);
      for(const o of belt.fragments)sprite(o.x,o.y,o.z,14,Art.rockSprites[salvageTypes[o.type].sprite]);
    }
    if(!native)for(const p of belt.sparks)line(p.x,p.y,p.z,p.x-p.vx*.035,p.y-p.vy*.035,p.z+2,p.color,2);
    const ca=Math.cos(player.a),sa=Math.sin(player.a),cp=Math.cos(player.pitch),sp=Math.sin(player.pitch);
    function local(x,y,z){
      const cr=Math.cos(player.bank),sr=Math.sin(player.bank),side=y*cr-z*sr,up=y*sr+z*cr;
      const f=x*cp-up*sp;
      return [player.x+f*ca-side*sa,player.y+f*sa+side*ca,player.z+x*sp+up*cp];
    }
    const center=point(player.x,player.y,player.z);
    function hullPoint(x,y,z){
      const world=local(x,y,z),dx=world[0]-player.x,dy=world[1]-player.y,dz=world[2]-player.z;
      const forward=dx*Math.cos(cam.hullYaw)+dy*Math.sin(cam.hullYaw);
      const sx=center.k*(-dx*Math.sin(cam.hullYaw)+dy*Math.cos(cam.hullYaw));
      const sy=-center.k*(forward*Math.sin(cam.elevation)+dz*Math.cos(cam.elevation));
      const cr=Math.cos(cam.hullRoll),sr=Math.sin(cam.hullRoll);
      return [center.x+cr*sx-sr*sy,center.y+sr*sx+cr*sy];
    }
    function jet(x,y,dx,dy,r){
      if(!center)return;
      const a=hullPoint(x,y,0),b=hullPoint(x+dx,y+dy,0),vx=b[0]-a[0],vy=b[1]-a[1],len=Math.hypot(vx,vy);
      if(len<.2)return;
      queue.push({depth:cam.transform(...local(x+dx*.5,y+dy*.5,0))[2],draw:()=>{
        c.save();c.translate(...a);c.rotate(Math.atan2(vy,vx));
        for(const [length,radius,core] of [[len,r*center.k,false],[len*.59,r*center.k*.59,true]]){
          const fill=c.createLinearGradient(0,0,length,0);
          fill.addColorStop(0,core?'#f4ffff':'#a1eafd');fill.addColorStop(.30,core?'#b9f2ff':'#6ac3f6c0');fill.addColorStop(1,'#497ed100');
          c.fillStyle=fill;c.beginPath();c.moveTo(0,-radius);c.quadraticCurveTo(length*.28,-radius,length,0);
          c.quadraticCurveTo(length*.28,radius,0,radius);c.closePath();c.fill();
        }c.restore();
      }});
    }
    if(native)queue.push({depth:0,draw:()=>drawOrbitalSolids(c,s,cam,local)});
    if(!native&&center&&!s.separateHull){
      const size=ExpeditionVessel.width*center.k;
      const image=ExpeditionVessel.render(cam.hullYaw-player.a,cam.elevation,player.pitch,player.bank,size*c.getTransform().a);
      queue.push({depth:cam.transform(player.x,player.y,player.z)[2],draw:()=>{
        c.save();c.translate(center.x,center.y);c.rotate(cam.hullRoll);c.drawImage(image,-size/2,-size/2,size,size);c.restore();
      }});
    }
    if(!native&&s.burn)for(const side of [-1,1]){
      const y=side*16,x=s.burn>0?-52:-16,len=s.burn>0?-s.burn*21:-s.burn*15;
      jet(x,y,len,0,s.burn>0?3.9+s.glow*1.6:1.6);
    }
    if(!native&&Math.abs(s.turn)>.12){
      const sign=Math.sign(s.turn);for(const [x,y] of [[29,-sign*10],[-30,sign*22]])
        jet(x,y,0,Math.sign(y)*(3+Math.abs(s.turn)*3),1.15);
    }
    if(!native&&Math.abs(s.strafe)>.10)for(const x of [-26,21]){
      const sign=-Math.sign(s.strafe);jet(x,sign*(x<0?22:9),0,sign*17*Math.abs(s.strafe),1.35);
    }
    if(s.scan){
      const start=queue.length,radius=(time*110)%160;
      for(let i=0;i<32;i++){
        const a=i*tau/32,b=(i+1)*tau/32;
        line(player.x+radius*Math.cos(a),player.y+radius*Math.sin(a),player.z,player.x+radius*Math.cos(b),player.y+radius*Math.sin(b),player.z,'#9fe5d788',1.3);
      }
      if(native)for(const item of queue.slice(start))item.depth=-1;
    }
    if(!native&&belt.beam){
      const beam=belt.beam;for(const [width,color] of [[9,'#ff8e377c'],[3,'#fff6ad']]){
        const {x,y,z}=ShipModules.muzzle(player,'laser');
        line(x,y,z,beam.endX,beam.endY,beam.endZ,color,width);
      }
    }
    queue.sort((a,b)=>b.depth-a.depth);
    for(const item of queue){
      if(item.draw){item.draw();continue}
      c.beginPath();item.poly.forEach((v,i)=>i?c.lineTo(v.x,v.y):c.moveTo(v.x,v.y));c.closePath();
      c.fillStyle=c.strokeStyle=item.fill;c.fill();c.lineWidth=.6;c.stroke();
      if(item.grain){
        grainPattern.setTransform(item.grain);c.save();c.globalCompositeOperation='soft-light';c.fillStyle=grainPattern;c.fill();c.restore();
      }
    }
    if(!native)for(const p of s.probes||[]){
      const spot=point(p.x,p.y,p.z);
      if(spot&&p.type!==s.sensorType)ScoutProbes.marker(c,p,spot.x,spot.y,Math.max(5,21*spot.k));
    }
    if(s.sensor){c.restore();return}
    if(s.flying)belt.drawFlightCues(c,player,point,false,native);
    const aim=belt.aim(player),ret=point(aim.endX,aim.endY,aim.endZ);
    const speed=Math.hypot(player.vx,player.vy,player.vz);
    if(speed>18){
      const lead=230/speed,fp=point(player.x+player.vx*lead,player.y+player.vy*lead,player.z+player.vz*lead);
      if(fp){c.strokeStyle='#8de4d5ad';c.lineWidth=1.3;c.beginPath();c.arc(fp.x,fp.y,5,0,tau);c.moveTo(fp.x-12,fp.y);c.lineTo(fp.x-5,fp.y);c.moveTo(fp.x+5,fp.y);c.lineTo(fp.x+12,fp.y);c.stroke()}
    }
    if(ret){
      c.strokeStyle=aim.target?'#ffc690':'#a5dfdba8';c.lineWidth=1.5;
      for(let i=0;i<4;i++){c.beginPath();c.arc(ret.x,ret.y,9,i*Math.PI/2+.12,i*Math.PI/2+1.05);c.stroke()}
    }
    if(belt.pickupTime>0){
      const h=point(player.x,player.y,player.z+25);
      if(h){c.fillStyle='#a5f3cf';c.font='bold 14px sans-serif';c.textAlign='center';c.fillText(belt.pickupResource+' +'+belt.pickupCount,h.x,h.y-16)}
    }
    if(s.flying){
      const goal=s.goal.point;
      const v=cam.transform(goal.x,goal.y),gp=point(goal.x,goal.y);
      let x=gp?.x??500,y=gp?.y??300;
      if(!gp||Math.abs(x-500)>frame.width/2-90||Math.abs(y-300)>frame.height/2-100){
        const sx=v[0],sy=v[2]<near?Math.max(100,Math.abs(v[1])):-v[1],lim=Math.min((frame.width/2-90)/(Math.abs(sx)||1),(frame.height/2-100)/(Math.abs(sy)||1));
        x=500+sx*lim;y=300+sy*lim;
      }
      const label=s.goal.label+' · '+OrbitNav.distance(OrbitNav.leg(player,goal,s.goal.edge).km);
      c.font='600 15px "Malgun Gothic",sans-serif';
      const margin=Math.min(frame.width/2,c.measureText(label).width/2+10);
      x=Math.max(frame.left+margin,Math.min(frame.left+frame.width-margin,x));
      c.save();
      if(cam.chase&&goal===s.approach)c.globalAlpha*=Math.max(0,Math.min(1,OrbitNav.leg(player,goal,s.goal.edge).km/130));
      Art.marker(c,x,y,12,s.goal.color,label,time);c.restore();
    }
    c.restore();
    if(s.separateHull&&center)return {x:center.x,y:center.y,size:ExpeditionVessel.width*center.k,
      az:cam.hullYaw-player.a,el:cam.elevation,pitch:player.pitch,bank:player.bank,screenRoll:cam.hullRoll};
  }
  function planetView(player,mode,approach){
    const cam=camera(player,mode,player.a,0);
    const pos=cam.chase?cam.transform(approach.x,approach.y,0):cam.transform(approach.x+145,approach.y-92,-100);
    if(pos[2]<near)return {x:500,y:1250,r:145};
    const p=cam.project(pos);return {x:p.x,y:p.y,r:(cam.chase?OrbitNav.units(OrbitNav.radiusKm):115)*p.k};
  }
  function localCamera(cam,player,basis){
    const project=v=>basis.map(axis=>axis.reduce((s,n,i)=>s+n*v[i],0));
    const offset=cam.eye.map((n,i)=>(n-[player.x,player.y,player.z][i])*.1167);
    return {front:project(cam.front),right:project(cam.right),up:project(cam.up),offset:project(offset),sun:project([-.48,-.67,.58]),focal:cam.focal};
  }
  function entryCamera(player,basis,yaw,boost){return localCamera(camera(player,3,yaw,boost),player,basis)}
  function aimPoint(player,mode,yaw,boost,inspect,x,y,depth){
    const cam=camera(player,mode,yaw,boost,inspect);
    const ray=cam.front.map((v,i)=>v+(x-500)/cam.focal*cam.right[i]-(y-300)/cam.focal*cam.up[i]);
    const distance=mode===3?cam.transform(player.x,player.y,player.z)[2]+depth:(player.z-cam.eye[2])/ray[2];
    if(!Number.isFinite(distance)||distance<=near)return null;
    const [wx,wy,wz]=cam.eye.map((v,i)=>v+ray[i]*distance);
    return {x:wx,y:wy,z:wz};
  }
  return {render,planetView,entryCamera,aimPoint};
})();
