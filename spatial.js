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
      box(mesh,0,0,0,.48,.52,.63,[193,152,83]);
      box(mesh,0,0,0,.08,1.8,.08,steel);
      for(const s of [-1,1]){
        box(mesh,0,s*.66,0,.64,.68,.045,steel);
        for(const x of [-.16,.12])for(const y of [-.2,0,.2])box(mesh,x,s*.66+y,.03,.25,.18,.016,[52,87,144]);
      }
      box(mesh,0,0,.5,.034,.034,.56,ivory);return mesh;
    }
    if(type===4){
      box(mesh,0,0,0,1.5,.7,.14,steel);box(mesh,.27,-.24,.1,.65,.68,.12,ivory);
      box(mesh,-.47,0,.09,.14,.65,.1,orange);box(mesh,-.36,.42,-.08,.93,.09,.15,graphite);return mesh;
    }
    let seed=variant*1237+71;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const rows=[],n=type===2?11:14,palette=[[143,119,102],[120,117,135],[129,162,174]][type];
    for(let row=0;row<7;row++){
      const lat=(row-3)*Math.PI/6,ring=[];
      for(let i=0;i<n;i++){
        const a=tau*(i+(row%2)*.38)/n,r=.84+rand()*.2;
        ring.push([Math.cos(a)*Math.cos(lat)*r,Math.sin(a)*Math.cos(lat)*r*(type===1?.76:.95),Math.sin(lat)*r*(type===2?1.12:.83)]);
      }
      rows.push(ring);
    }
    for(let j=1;j<7;j++)for(let i=0;i<n;i++){
      const k=(i+1)%n,a=rows[j-1][i],b=rows[j-1][k],d=rows[j][i],e=rows[j][k];
      const mat=palette.map(x=>x*(.93+.12*rand()));
      if(j>1)mesh.push([[a,b,e],mat,true]);if(j<6)mesh.push([[a,e,d],mat,true]);
      // Embedded mineral seams follow the face as the stone tumbles.
      if(j>1&&rand()>.38){
        const vein=(u,v)=>a.map((n,i)=>(n+(b[i]-n)*u+(e[i]-n)*v)*1.013);
        mesh.push([[vein(.1,.14),vein(.69,.1),vein(.21,.28)],type===2?[186,236,246]:type===1?[184,164,198]:[184,134,98]]);
      }
    }
    return mesh;
  }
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
  function camera(player,mode,a,boost){
    const chase=mode===3, yaw=chase?a-.14:-.96, pitch=chase?.44-player.pitch:.77;
    const ca=Math.cos(yaw),sa=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
    const lead=chase?100:0,distance=chase?287+boost*38:1800;
    function transform(x,y,z=0){
      const dx=x-player.x,dy=y-player.y,f=dx*ca+dy*sa-lead*Math.cos(player.pitch);
      z-=player.z+lead*Math.sin(player.pitch);
      return [-dx*sa+dy*ca,f*sp+z*cp,distance+f*cp-z*sp];
    }
    function project(p){
      const scale=chase?505/p[2]:1.08;
      return {x:500+p[0]*scale,y:305-p[1]*scale,k:scale};
    }
    const elevation=Math.atan2(distance*sp+lead*Math.sin(player.pitch),distance*cp-lead*Math.cos(player.pitch));
    return {transform,project,yaw,chase,elevation};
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
    const {player,belt,time,mode,frame}=s,cam=camera(player,mode,s.yaw,s.glow);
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
    const offset=cam.chase?wrap(cam.yaw/tau*2400,2400):wrap(player.x*.025,2400);
    const tileWidth=2*frame.height;
    for(let tile=Math.floor((frame.left+offset)/tileWidth);tile*tileWidth-offset<frame.left+frame.width;tile++){
      c.save();c.translate(tile*tileWidth-offset,frame.top);
      if(tile%2){c.translate(tileWidth,0);c.scale(-1,1)}
      c.drawImage(Art.sky,0,0,tileWidth,frame.height);c.restore();
    }
    // A wrapping star layer conveys heading even when the ship rotates at rest.
    const starPhase=cam.chase?cam.yaw*160:player.x*.035;
    for(let i=0;i<120;i++){
      const x=frame.left+wrap(i*267.37-starPhase,frame.width),y=frame.top+(i*i*7.39+i*19.7)%frame.height;
      c.fillStyle=i%6?'#c4ced894':'#f6e1cbd9';c.fillRect(x,y,i%6?1:2,1.4);
    }
    if(belt.impact>0)c.translate(Math.sin(time*95)*belt.impact*16,Math.cos(time*83)*belt.impact*16);
    // Local dust provides optic flow against the distant star field.
    for(let i=0;i<130;i++){
      const x=player.x+wrap(i*823.71+time*5-player.x,2200)-1100;
      const y=player.y+wrap(i*i*23.51+time*2-player.y,1700)-850;
      const z=player.z+wrap(i*53.37-player.z,260)-130,len=.012+s.glow*.085;
      line(x,y,z,x+(player.vx-9)*len,y+(player.vy-5)*len,z+player.vz*len,'#bbd8e68a',1.3);
    }
    sprite(s.approach.x+145,s.approach.y-92,-100,230,Art.planet);
    for(const o of belt.rocks){
      const p=point(o.x,o.y);
      if(cam.chase&&p&&p.k*o.r<6)sprite(o.x,o.y,0,o.r*2,Art.rockSprites[o.texture]);
      else add(meshes[o.texture],o.x,o.y,0,o.r,o.angle,o.angle*.41,o.flash);
    }
    if(s.detected)add(meshes[24],s.beacon.x,s.beacon.y,0,28,-.38,.3);
    for(const o of belt.chunks)add(meshes[o.texture],o.x,o.y,0,o.r*.4*Math.min(1,o.life*4),o.angle);
    for(const o of belt.fragments)sprite(o.x,o.y,o.z,14,Art.rockSprites[salvageTypes[o.type].sprite]);
    for(const p of belt.sparks)line(p.x,p.y,0,p.x-p.vx*.035,p.y-p.vy*.035,2,p.color,2);
    const ca=Math.cos(player.a),sa=Math.sin(player.a),cp=Math.cos(player.pitch),sp=Math.sin(player.pitch);
    function local(x,y,z){
      const cr=Math.cos(player.bank),sr=Math.sin(player.bank),side=y*cr-z*sr,up=y*sr+z*cr;
      const f=x*cp-up*sp;
      return [player.x+f*ca-side*sa,player.y+f*sa+side*ca,player.z+x*sp+up*cp];
    }
    function jet(x,y,z,ex,ey,ez,color,width){
      line(...local(x,y,z),...local(ex,ey,ez),color,width);
    }
    const center=point(player.x,player.y,player.z);
    if(center&&!s.separateHull){
      const size=ExpeditionVessel.width*center.k;
      const image=ExpeditionVessel.render(cam.yaw-player.a,cam.elevation,player.pitch,player.bank,size*c.getTransform().a);
      queue.push({depth:cam.transform(player.x,player.y,player.z)[2],draw:()=>c.drawImage(image,center.x-size/2,center.y-size/2,size,size)});
    }
    if(s.burn)for(const side of [-1,1]){
      const y=side*16,x=s.burn>0?-52:-16,len=s.burn>0?-s.burn*21:-s.burn*15;
      jet(x,y,0,x+len,y,0,'#4ebcec69',7);jet(x,y,0,x+len*.8,y,0,'#a5efffc4',3.4);jet(x,y,0,x+len*.36,y,0,'#ecffff',2);
    }
    if(Math.abs(s.turn)>.12){
      const sign=Math.sign(s.turn);for(const [x,y] of [[29,-sign*10],[-30,sign*22]])
        jet(x,y,0,x,y+Math.sign(y)*Math.abs(s.turn)*3,0,'#aeedffae',2);
    }
    if(s.scan){
      const radius=(time*110)%160;
      for(let i=0;i<32;i++){
        const a=i*tau/32,b=(i+1)*tau/32;
        line(player.x+radius*Math.cos(a),player.y+radius*Math.sin(a),player.z,player.x+radius*Math.cos(b),player.y+radius*Math.sin(b),player.z,'#9fe5d788',1.3);
      }
    }
    if(belt.beam){
      const beam=belt.beam;for(const [width,color] of [[9,'#ff8e377c'],[3,'#fff6ad']]){
        line(...local(49,0,0),beam.endX,beam.endY,beam.endZ,color,width);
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
    const aim=belt.aim(player),ret=point(...local(aim.range,0,0));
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
      Art.marker(c,x,y,12,s.goal.color,s.goal.label+' · '+OrbitNav.distance(OrbitNav.leg(player,goal,s.goal.edge).km),time);
    }
    c.restore();
    if(s.separateHull&&center)return {x:center.x,y:center.y,size:ExpeditionVessel.width*center.k,
      az:cam.yaw-player.a,el:cam.elevation,pitch:player.pitch,bank:player.bank};
  }
  function planetView(player,mode,approach){
    const cam=camera(player,mode,player.a,0);
    const pos=cam.transform(approach.x+145,approach.y-92,-100);
    if(pos[2]<near)return {x:500,y:1250,r:145};
    const p=cam.project(pos);return {x:p.x,y:p.y,r:115*p.k};
  }
  return {render,planetView};
})();
