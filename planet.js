/* The surface uses metres in the horizontal plane and positive height above it. */
const PlanetSurface = (() => {
  const tau=Math.PI*2,clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const creek=x=>20+5*Math.sin(x*.065)+2*Math.cos(x*.14);
  const fieldLabelRange=8;
  // Visor glyphs are drawn in a 20-unit coordinate space around each reading.
  const tagStyles={
    ore:['#9fe8d1','M3 9 8 3h6l4 6-8 9z M3 9h15 M8 3 7 9l3 9 3-9 1-6'],
    stone:['#d6bf94','M2 13l4-7 7-2 5 8-5 4H5z M6 6l4 5 8 1'],
    drone:['#ffc39e','M2 10l4-5h8l4 5-4 5H6z M7 10l3-2 3 2-3 2z'],
    water:['#a5d9fa','M3 12q3-4 7 0t7 0 M3 16q3-4 7 0t7 0 M10 2l-3 5 3 1 3-1z'],
    gas:['#edbd89','M3 15q5 2 5-3t4-4 M7 18q5 0 5-5t5-5 M2 10q4 1 4-3t4-4'],
    merchant:['#edce96','M3 8h14l-2-5H5z M5 10v6h10v-6 M9 16v-4h3v4'],
    wreck:['#d7b8e6','M7 7l6-2 2 7-6 2z M2 5l4-1 1 4-4 1z M14 13l3-1 1 4-3 1z'],
    ship:['#b8d4e6','M10 2l7 14-7-3-7 3z M10 6v7']
  };
  for(const style of Object.values(tagStyles))style[1]=typeof Path2D==='function'?new Path2D(style[1]):null;
  function drawContactTags(ctx,contacts,w,h){
    if(!contacts.length)return;
    // Map screen pixels back to the logical coordinates used for picking.
    const unit=clamp(ctx.canvas.width/(ctx.canvas.clientWidth*ctx.getTransform().a),.7,3);
    const width=w/unit,height=h/unit,occupied=[];
    ctx.save();ctx.scale(unit,unit);ctx.textAlign='left';ctx.textBaseline='middle';
    contacts.sort((a,b)=>a.distance-b.distance);
    for(const item of contacts){
      const ax=item.x/unit,ay=item.y/unit;
      if(ax<4||ay<4||ax>width-4||ay>height-4)continue;
      const [ink,glyph]=tagStyles[item.kind];
      const distance=item.distance.toFixed(1)+' m';
      ctx.font='600 14px "Malgun Gothic",sans-serif';
      const nameWidth=ctx.measureText(item.name).width;
      ctx.font='11px Consolas,monospace';
      const boxW=Math.max(118,Math.ceil(44+nameWidth+14+ctx.measureText(distance).width));
      const boxH=item.action?49:32;
      const right=ax+30+boxW<width-8;
      const left=clamp(right?ax+30:ax-30-boxW,6,width-boxW-6);
      let top;
      for(const offset of [-boxH-17,15,-boxH-68,67]){
        const y=clamp(ay+offset,6,height-boxH-6);
        if(!occupied.some(r=>left<r.right+4&&left+boxW>r.left-4&&y<r.bottom+4&&y+boxH>r.top-4)){top=y;break}
      }
      if(top===undefined)continue;
      occupied.push({left,top,right:left+boxW,bottom:top+boxH});
      const edge=right?left:left+boxW,joinY=top+16;
      ctx.save();
      ctx.globalAlpha=clamp((fieldLabelRange-item.distance)*1.5,.45,1);
      ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(edge+(right?-9:9),joinY);ctx.lineTo(edge,joinY);
      ctx.lineWidth=2.6;ctx.strokeStyle='#132321da';ctx.stroke();
      ctx.lineWidth=1;ctx.strokeStyle=ink;ctx.stroke();
      ctx.beginPath();ctx.arc(ax,ay,3,0,tau);ctx.fillStyle='#152428';ctx.fill();ctx.stroke();
      ctx.translate(left,top);
      const plate=ctx.createLinearGradient(0,0,boxW,boxH);
      plate.addColorStop(0,'#15272cf2');plate.addColorStop(1,'#101b20ed');
      ctx.beginPath();ctx.moveTo(7,0);ctx.lineTo(boxW,0);ctx.lineTo(boxW,boxH-6);
      ctx.lineTo(boxW-6,boxH);ctx.lineTo(0,boxH);ctx.lineTo(0,7);ctx.closePath();
      ctx.fillStyle=plate;ctx.fill();ctx.strokeStyle='#8fa8a680';ctx.stroke();
      ctx.beginPath();ctx.moveTo(0,14);ctx.lineTo(0,7);ctx.lineTo(7,0);ctx.lineTo(23,0);
      ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.stroke();
      ctx.save();ctx.translate(9,6);ctx.lineWidth=1.4;ctx.lineJoin='round';ctx.lineCap='round';
      if(glyph)ctx.stroke(glyph);ctx.restore();
      ctx.fillStyle='#f2f5f1';ctx.font='600 14px "Malgun Gothic",sans-serif';ctx.fillText(item.name,37,16);
      ctx.fillStyle=ink;ctx.font='11px Consolas,monospace';ctx.textAlign='right';ctx.fillText(distance,boxW-10,16);ctx.textAlign='left';
      if(item.action){
        ctx.fillStyle='#9bb5ad55';ctx.fillRect(37,29,boxW-47,1);
        ctx.fillStyle=ink;ctx.font='11px "Malgun Gothic",sans-serif';ctx.fillText(item.action,37,39);
      }
      if(item.fraction<1){ctx.fillStyle=ink;ctx.fillRect(7,boxH-2,(boxW-18)*item.fraction,2)}
      if(item.pick)item.pick.label=[left*unit,top*unit,(left+boxW)*unit,(top+boxH)*unit];
      ctx.restore();
    }
    ctx.restore();
  }
  function height(x,y){
    const base=1.5*Math.sin(x*.075)*Math.cos(y*.091)+.9*Math.sin(y*.13+x*.034);
    const bed=Math.exp(-((y-creek(x))**2)/12),pad=clamp((Math.hypot(x,y)-8)/13,0,1);
    return pad*(base*(1-bed)-2.5*bed);
  }
  const groundColors=[[153,93,81],[158,96,83],[165,105,90],[169,110,94],[175,116,98]];
  const faces=[],props=[],boulders=[];
  const noise=(a,b)=>{const n=Math.sin(a*127.1+b*311.7)*43758.5453;return n-Math.floor(n)};
  const mix=(c,k)=>c.map(t=>Math.round(clamp(t*k,0,255)));
  const skyline=new Image(),soilImage=new Image();
  skyline.src='planet-horizon.jpg';soilImage.src='regolith.jpg';
  function triangle(a,b,c,color,mat=1){faces.push({p:[a,b,c],color,mat})}
  const spacing=4;
  function corner(i,j){
    const x=i*spacing+(noise(i,j)-.5)*1.7,y=j*spacing+(noise(j,i+3)-.5)*1.7;
    return [x,y,height(x,y)];
  }
  for(let i=-19;i<31;i++)for(let j=-18;j<19;j++){
    const a=corner(i,j),b=corner(i+1,j),c=corner(i+1,j+1),d=corner(i,j+1);
    const color=groundColors[Math.floor(noise(i,j)*5)];
    triangle(a,b,c,mix(color,1+(c[2]-a[2])*.065));triangle(a,c,d,mix(color,.995+(d[2]-a[2])*.06));
  }
  // Continue the surveyed terrain into a coarse plain beyond the playable area.
  function extendEdge(a,b){
    const outer=v=>[24+(v[0]-24)*12,v[1]*12,-3];
    const c=outer(b),d=outer(a);
    triangle(a,c,b,groundColors[2]);triangle(a,d,c,groundColors[2]);
  }
  for(let i=-19;i<31;i++){
    extendEdge(corner(i,-18),corner(i+1,-18));extendEdge(corner(i+1,19),corner(i,19));
  }
  for(let j=-18;j<19;j++){
    extendEdge(corner(-19,j+1),corner(-19,j));extendEdge(corner(31,j),corner(31,j+1));
  }
  for(let x=-74;x<124;x+=2){
    const point=(u,side)=>[u,creek(u)+side*(1.55+.25*Math.sin(u*.36)),-1.7];
    const a=point(x,-1),b=point(x+2,-1),c=point(x+2,1),d=point(x,1);
    triangle(a,b,c,[78,152,151],5);triangle(a,c,d,[90,164,159],5);
  }
  function rock(target,x,y,z,r,h,color,seed){
    const sides=7,base=[],top=[];
    for(let i=0;i<sides;i++){
      const a=i*tau/sides+seed,rr=r*(.7+.35*noise(i,seed));
      base.push([x+Math.cos(a)*rr,y+Math.sin(a)*rr,z-.22]);
      top.push([x+Math.cos(a)*rr*.65,y+Math.sin(a)*rr*.65,z+h*(.58+.28*noise(seed,i))]);
    }
    for(let i=0;i<sides;i++){const k=(i+1)%sides;
      target.push({p:[base[i],base[k],top[k],top[i]],mat:2,color:mix(color,.78+.22*Math.cos(i*tau/sides))},
        {p:[top[i],top[k],[x+r*.12,y,z+h]],mat:2,color:mix(color,1.05+.13*Math.cos(i*tau/sides))});
    }
  }
  for(let i=0;i<380;i++){
    const x=noise(i,9)*179-65,y=noise(i,13)*126-63;
    if(Math.hypot(x,y)<12||Math.abs(y-creek(x))<2)continue;
    const size=.14+noise(i,18)**3*1.75;
    const h=size*(.45+noise(i,17));
    rock(props,x,y,height(x,y),size,h,[109,79,77],i);
    if(size>.62)boulders.push({x,y,r:size*.78,h});
  }
  // A third-person surveyor assembled in local forward, right and up coordinates.
  function box(list,origin,yaw,x,y,z,l,w,h,color){
    const c=Math.cos(yaw),s=Math.sin(yaw),points=[];
    for(const up of [0,h])for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const f=x+u*l/2,r=y+v*w/2;
      points.push([origin[0]+f*c-r*s,origin[1]+f*s+r*c,origin[2]+z+up]);
    }
    for(const [i,shade] of [[0,.67],[1,.82],[2,.92],[3,.75]]){const k=(i+1)%4;
      list.push({p:[points[i],points[k],points[k+4],points[i+4]],color:mix(color,shade)});
    }
    list.push({p:points.slice(4),color:mix(color,1.08)});
  }
  function astronaut(list,p,g,kit){
    Surveyor.model(list,[p.x,p.y,height(p.x,p.y)+g.jump],g,kit,g.first);
  }
  const groundMesh=SceneGraphics?.build([...faces,...props]);
  // Walking streams the same height field past the local landing chart.
  const tiles=new Map(),tileSize=48;
  function nearbyTiles(x,y){
    const cx=Math.floor(x/tileSize),cy=Math.floor(y/tileSize),reuse=[];
    for(const [key,tile] of tiles)if(Math.abs(cx-tile.i)>2||Math.abs(cy-tile.j)>2){
      tiles.delete(key);reuse.push(tile.mesh);
    }
    for(let i=cx-2;i<=cx+2;i++)for(let j=cy-2;j<=cy+2;j++){
      const key=i+','+j;if(tiles.has(key))continue;
      const polygons=[],rocks=[];
      for(let a=i*12;a<(i+1)*12;a++)for(let b=j*12;b<(j+1)*12;b++){
        const v=corner(a,b),w=corner(a+1,b),u=corner(a+1,b+1),s=corner(a,b+1);
        const color=groundColors[Math.floor(noise(a,b)*5)];
        polygons.push({p:[v,w,u],color,mat:1},{p:[v,u,s],color,mat:1});
      }
      for(let a=i*tileSize;a<(i+1)*tileSize;a+=2){
        const y0=creek(a);if(y0<j*tileSize||y0>=(j+1)*tileSize)continue;
        const y1=creek(a+2);
        polygons.push({p:[[a,y0-1.6,-1.7],[a+2,y1-1.6,-1.7],[a+2,y1+1.6,-1.7],[a,y0+1.6,-1.7]],mat:5,color:[78,152,151]});
      }
      for(let n=0;n<18;n++){
        const x=(i+noise(i*19+n,j))*tileSize,y=(j+noise(j*23+n,i+41))*tileSize;
        if((x>=-65&&x<=114&&y>=-63&&y<=63)||Math.abs(y-creek(x))<3)continue;
        const r=.25+noise(i+n,j+27)**3*2.2,h=r*(.6+noise(j,n));
        rock(polygons,x,y,height(x,y),r,h,[118,88,79],n+j);
        if(r>.62)rocks.push({x,y,r:r*.78,h});
      }
      tiles.set(key,{i,j,polygons,rocks,mesh:SceneGraphics?.build(polygons,reuse.pop())});
    }
    return tiles.values();
  }
  const baseRocks=SceneGraphics?.build(props);
  let gearMesh,kitMesh,kitState='',suitMesh,suitState='',soilPattern;
  let gearPose='';
  function strut(list,a,b,r,color){
    const length=Math.hypot(...b.map((v,i)=>v-a[i]))||1;
    const axis=b.map((v,i)=>(v-a[i])/length),m=Math.hypot(axis[0],axis[2])||1;
    const u=[axis[2]/m,0,-axis[0]/m],v=[axis[1]*u[2],axis[2]*u[0]-axis[0]*u[2],-axis[1]*u[0]];
    const rings=[a,b].map(c=>Array.from({length:8},(_,j)=>c.map((n,k)=>n+r*(u[k]*Math.cos(j*tau/8)+v[k]*Math.sin(j*tau/8)))));
    for(let j=0;j<8;j++){const n=(j+1)%8;list.push({p:[rings[0][j],rings[0][n],rings[1][n],rings[1][j]],color})}
    list.push({p:rings[1],color});
  }
  function landingGear(gear,strokes){
    const list=[];
    for(let i=0;i<4;i++){
      const f=i<2?-1:1,s=i%2?1:-1,pad=Lander.pad(i,gear,strokes[i]),top=[f*2.9,s*.95,-.42];
      const base=[pad[0],pad[1],pad[2]+.13];
      const joint=top.map((v,k)=>v+(base[k]-v)*.56);
      strut(list,top,joint,.13,[72,83,86]);strut(list,joint,base,.076,[182,178,158]);
      strut(list,[f*2.35,s*1.05,-.63],base,.044,[134,124,107]);
      box(list,pad,0,0,0,0,.7,.4,.09,[71,76,74]);
      strut(list,[f*2.7,s*1.42,-.28],[f*2.7,s*1.42,-.73],.22,[74,80,81]);
    }
    return list;
  }
  const droneFaces=[],oreFaces=[];
  for(const sign of [-1,1]){
    box(droneFaces,[0,0,0],0,0,sign*.6,-.14,.53,.38,.32,[84,96,99]);
    box(droneFaces,[0,0,0],0,.02,sign*.6,-.16,.36,.27,.06,[103,209,196]);
    box(droneFaces,[0,0,0],0,0,sign*.36,0,.2,.52,.12,[115,121,114]);
  }
  rock(droneFaces,0,0,-.16,.53,.52,[172,150,115],.7);
  box(droneFaces,[0,0,0],0,-.38,0,.03,.15,.38,.16,[254,136,75]);
  rock(oreFaces,0,0,0,1.18,.84,[96,89,78],5);
  const bedrock=oreFaces.slice();
  const crystalParts=[];
  for(let j=0;j<9;j++){
    const start=oreFaces.length;
    const a=j*2.4,x=.65*Math.cos(a),y=.53*Math.sin(a),h=.42+.66*noise(3,j),ring=[],rim=[];
    const width=.22+.14*noise(21,j),lean=.12+.32*noise(j,23);
    for(let i=0;i<5;i++){
      const b=i*tau/5+a,r=width*(.65+.55*noise(i+11,j+4));
      ring.push([x+r*Math.cos(b),y+.75*r*Math.sin(b),.11]);
      rim.push([x+lean*Math.cos(a)+.82*r*Math.cos(b),y+lean*Math.sin(a)+.82*r*Math.sin(b),h+.20*noise(j+2,i+8)]);
    }
    const top=[x+lean*Math.cos(a),y+lean*Math.sin(a),h+.17];
    for(let i=0;i<5;i++){
      const n=(i+1)%5,tint=mix([67,129,117],.73+.42*noise(j,i));
      oreFaces.push({p:[ring[i],ring[n],rim[n],rim[i]],color:tint,mat:11},
        {p:[rim[i],rim[n],top],color:mix([153,176,149],.73+.32*noise(i,j+9)),mat:11});
    }
    crystalParts.push(oreFaces.slice(start));
  }
  const droneMesh=SceneGraphics?.build(droneFaces),oreMesh=SceneGraphics?.build(oreFaces);
  const bedrockMesh=SceneGraphics?.build(bedrock);
  const crystalMeshes=crystalParts.map(faces=>SceneGraphics?.build(faces));
  // Cast toward the solid base through the same facets drawn in both renderers.
  function oreContact(t,eye,aim){
    const base=[t.x,t.y,height(t.x,t.y)],o=eye.map((v,i)=>v-base[i]);
    const ray=aim.map((v,i)=>v-eye[i]);
    const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
    let nearest=1;
    for(const {p} of oreFaces){
      const a=p[0],offset=o.map((v,i)=>v-a[i]);
      for(let j=1;j<p.length-1;j++){
        const e=p[j].map((v,i)=>v-a[i]),f=p[j+1].map((v,i)=>v-a[i]);
        const h=cross(ray,f),det=dot(e,h);if(Math.abs(det)<1e-7)continue;
        const u=dot(offset,h)/det;if(u<0||u>1)continue;
        const q=cross(offset,e),v=dot(ray,q)/det;if(v<0||u+v>1)continue;
        const d=dot(f,q)/det;if(d>=0&&d<nearest)nearest=d;
      }
    }
    return eye.map((v,i)=>v+nearest*ray[i]);
  }
  function drawBrokenOre(t,draw){
    const ground=height(t.x,t.y);
    draw(-1,[t.x,t.y,ground-.32],.79,0,0);
    for(let i=0;i<crystalParts.length;i++){
      const angle=i*2.4,age=Math.max(0,t.cut.age-i*.009),fall=Math.min(1,age/(.54+.03*(i%4)));
      const travel=(.38+.16*(i%4))*Math.sin(fall*Math.PI/2);
      const lift=(.65+.14*(i%3))*4*fall*(1-fall);
      const pos=[t.x+Math.cos(angle)*travel,t.y+Math.sin(angle)*travel,ground+lift+.12*fall];
      draw(i,pos,1-.60*fall,fall*(i%2?.83:-.83),fall*Math.sin(angle)*.62);
    }
  }
  function targetPose(t){
    const ground=height(t.x,t.y);
    if(t.kind==='ore')return {xyz:[t.x,t.y,ground],size:1,pitch:0,bank:0};
    const r=t.reaction,age=r?.age??.62;
    const fall=t.hp?0:Math.min(1,(age/.52)**2);
    const wobble=Math.sin(age*15)*Math.exp(-age*5.8);
    const strength=(r?.tool===0?1.25:.93)*(r?.enhanced?1.45:1),deflection=r?strength*wobble:0;
    const dx=r?.dx||0,dy=r?.dy||0;
    const z=t.hp?t.h:(r?.height??.17)*(1-fall)+.17*fall;
    const sag=r&&t.hp?.28*(r.enhanced?1.6:1)*Math.sin(Math.PI*Math.min(1,age/r.stagger))**2:0;
    const flash=Math.max(0,1-age/.16)**2;
    const light=flash?(r.tool===0?[1.4,.73,.22]:[.42,.95,1.55]).map(v=>v*flash):undefined;
    return {xyz:[t.x,t.y,ground+z-sag],size:1-.26*fall,light,
      pitch:-dx*deflection,bank:.39*fall-dy*deflection};
  }
  function start(){return {heading:0,yawRate:0,trim:0,main:0,trackX:0,trackY:0,target:{x:0,y:0},inbound:false,yaw:.05,tilt:.15,facing:0,speed:0,vx:0,vy:0,jump:0,vz:0,stride:0,first:false,alt:22,worldZ:null,landingSpeed:-1.6,lift:3.6,dynamic:true,camBlend:0,pitch:0,bank:0,gear:0,gearTarget:0,strokes:[0,0,0,0],feet:0,pitchRate:0,rollRate:0,dust:0,dustCarry:0,cloud:[],seed:7193,departed:false,contact:false,settled:0,damage:0,abort:0,camX:null,camY:null,camZ:null}}
  function look(g,dx,dy){g.yaw+=dx;g.tilt=clamp(g.tilt+dy,-.45,.69)}
  function walk(g,p,dt,forward,side,run,home,footing=1){
    const n=Math.max(1,Math.hypot(forward,side)),speed=(run?8:4.8)*footing,c=Math.cos(g.yaw),s=Math.sin(g.yaw);
    const uphill=(height(p.x+(forward*c-side*s)/n,p.y+(forward*s+side*c)/n)-height(p.x,p.y));
    const strideSpeed=speed/(1+Math.max(0,uphill)*1.7);
    const damp=1-Math.exp(-(g.jump>.01?1.25:forward||side?7:11)*dt);
    g.vx+=((forward*c-side*s)*strideSpeed/n-g.vx)*damp;g.vy+=((forward*s+side*c)*strideSpeed/n-g.vy)*damp;
    const x=p.x+g.vx*dt,y=p.y+g.vy*dt;
    function clear(x,y){
      if(hullRadius(x,y,home)<1)return false;
      const blocked=b=>g.jump+.27<b.h&&Math.abs(x-b.x)<b.r+.22&&Math.hypot(x-b.x,y-b.y)<b.r+.22;
      return !boulders.some(blocked)&&!tiles.get(Math.floor(x/tileSize)+','+Math.floor(y/tileSize))?.rocks.some(blocked);
    }
    const prevX=p.x,prevY=p.y;
    if(clear(x,p.y))p.x=x;
    if(clear(p.x,y))p.y=y;
    if(dt){g.vx=(p.x-prevX)/dt;g.vy=(p.y-prevY)/dt}
    g.speed=Math.hypot(g.vx,g.vy);g.stride+=g.speed*dt*2.8;
    if(g.speed>.2){const d=Math.atan2(g.vy,g.vx)-g.facing;g.facing+=Math.atan2(Math.sin(d),Math.cos(d))*damp}
    g.vz-=7.3*dt;g.jump=Math.max(0,g.jump+g.vz*dt);if(!g.jump)g.vz=0;
  }
  function unsafeLanding(x,y){
    const slope=Math.hypot(height(x+.5,y)-height(x-.5,y),height(x,y+.5)-height(x,y-.5));
    return slope>.28||Math.abs(y-creek(x))<3||boulders.some(b=>Math.hypot(x-b.x,y-b.y)<b.r+3.4)||
      Math.hypot(x-36,y+6)<5||Math.hypot(x-51,y-14)<4;
  }
  function descend(g,p,dt,forward,side,vertical,precise=false,power=false,brake=false){
    Lander.step(g,p,dt,forward,side,vertical,precise,height,unsafeLanding,power,brake);
  }
  function hullRadius(x,y,home){
    const heading=home.pose?.heading||0,c=Math.cos(heading),s=Math.sin(heading),dx=x-home.x,dy=y-home.y;
    return ((dx*c+dy*s)/5.6)**2+((-dx*s+dy*c)/2.6)**2;
  }
  function exitPoint(home){
    const angle=(home.pose?.heading||0)+Math.atan2(8.5,-5.5);
    for(let i=0;i<12;i++){
      const a=angle+i*tau/12,x=home.x+9*Math.cos(a),y=home.y+9*Math.sin(a);
      if(!boulders.some(b=>Math.hypot(x-b.x,y-b.y)<b.r+.3))return {x,y};
    }
    return {x:home.x-5.5,y:home.y+8.5};
  }
  function traceEnd(a,b,home){
    const steps=Math.max(1,Math.ceil(Math.hypot(...b.map((v,i)=>v-a[i]))/.45));
    for(let i=1;i<=steps;i++){
      const k=i/steps,x=a[0]+(b[0]-a[0])*k,y=a[1]+(b[1]-a[1])*k,z=a[2]+(b[2]-a[2])*k;
      if(z<height(x,y)||hullRadius(x,y,home)+((z-height(home.x,home.y)-1.7)/1.45)**2<1||
        boulders.some(o=>Math.abs(o.x-x)<o.r&&Math.hypot(x-o.x,y-o.y)<o.r*.8&&z<height(o.x,o.y)+o.h*.85))return [x,y,z];
    }
    return b;
  }
  function clearSight(a,b,home){return traceEnd(a,b,home)===b}
  function updateCollectionCamera(g,kit,dt){
    if(g.first){g.collectBlend=0;g.collectYaw=0;return}
    const active=kit.tool===3&&kit.module==='gas'&&kit.flow>0&&!kit.intake?.ambient;
    const ease=1-Math.exp(-dt*(active?6.5:5));
    g.collectBlend=(g.collectBlend||0)+(Number(active)-(g.collectBlend||0))*ease;
    const offset=g.collectYaw||0,target=active?g.facing-Math.PI*.49-g.yaw:0;
    const delta=Math.atan2(Math.sin(target-offset),Math.cos(target-offset));
    g.collectYaw=Math.atan2(Math.sin(offset+delta*ease),Math.cos(offset+delta*ease));
  }
  function render(ctx,p,g,landing,sites,items,home,time,w,h,kit,orbitFrame=null){
    const contacts=[];
    const separateHull=!!orbitFrame;
    const air=landing?clamp((g.alt-40)/240,0,1):0;
    const framing=landing||g.first?0:(g.collectBlend||0);
    const yaw=landing?g.heading-.66*g.camBlend+air*g.bank*.62:g.yaw+(g.first?0:g.collectYaw||0),cy=Math.cos(yaw),sy=Math.sin(yaw),first=!landing&&g.first;
    const fx=landing?null:kit?.fx,kickAge=fx?.tool===1?.24-fx.life:0;
    const age=fx?.vein?fx.vein.cut.age:fx?.tool===0&&fx.hit?fx.contactAge:kickAge;
    const bump=Math.sin(Math.min(1,age/.16)*Math.PI)*Math.exp(-age*10)*(fx?.broken?1.8:fx?.vein?.48:fx?.enhanced?1.55:1);
    const sightLift=(kit?.fx?.enhanced?.043:.029)*Math.sin(Math.min(1,kickAge/.18)*Math.PI)*Math.exp(-kickAge*9);
    const tilt=landing?.24+.16*g.camBlend-.14*g.camBlend**4+.30*air:g.tilt-sightLift,ct=Math.cos(tilt),st=Math.sin(tilt);
    const follow=(landing?24-5*g.camBlend:first?.27:(g.followDistance??4.25)*(1-.24*framing))+(first?.035:.21)*bump;
    const shoulder=(landing?0:first?.115:Math.min(.61,follow*.14)*(1-framing))+(fx?.tool===0?.115:.036)*bump;
    const reach=framing*Math.min(1.35,.5*Math.hypot(FieldKit.vent.x-p.x,FieldKit.vent.y-p.y));
    const eyeX=(landing?(g.camX??p.x):p.x+reach*Math.cos(g.facing))-follow*cy-shoulder*sy,eyeY=(landing?(g.camY??p.y):p.y+reach*Math.sin(g.facing))-follow*sy+shoulder*cy;
    const extraHeight=landing?Lander.altitude(g.alt)-g.alt:0;
    const eyeZ=landing?(g.worldZ??height(p.x,p.y)+g.alt)+extraHeight+clamp((g.camZ??g.worldZ)-g.worldZ,-1.3,1.3)+7+5.8*air+3*g.camBlend-4*g.camBlend**4:Math.max(height(eyeX,eyeY)+.48,height(p.x,p.y)+g.jump+(first?1.60:1.33+.58*clamp((follow-1.35)/2.9,0,1)-.65*framing)+follow*Math.sin(tilt));
    const focus=h*.9,mid=h*.5;
    function transform(v){
      const dx=v[0]-eyeX,dy=v[1]-eyeY,dz=v[2]-eyeZ,forward=dx*cy+dy*sy;
      return [dy*cy-dx*sy,dz*ct+forward*st,forward*ct-dz*st];
    }
    function screen(v){return [w/2+v[0]*focus/v[2],mid-v[1]*focus/v[2]]}
    const horizon=mid-focus*Math.tan(tilt);
    const sky=ctx.createLinearGradient(0,Math.min(0,horizon-h*.5),0,Math.max(1,horizon+h*.3));
    sky.addColorStop(0,'#182842');sky.addColorStop(.55,'#706a83');sky.addColorStop(.8,'#c69b99');sky.addColorStop(1,'#e9b395');
    ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
    if(skyline.complete&&skyline.naturalWidth){
      const width=focus*3.45,height=width*skyline.naturalHeight/skyline.naturalWidth;
      const turn=(yaw/tau)%1,offset=w/2-width*(.41+turn*2);
      const top=horizon-height*.807;
      ctx.fillStyle='#23465b';ctx.fillRect(0,0,w,Math.max(0,top+1));
      const start=Math.floor(-offset/width),end=Math.ceil((w-offset)/width);
      for(let i=start;i<end;i++){
        ctx.save();ctx.translate(offset+i*width,top);
        if(Math.abs(i)%2){ctx.translate(width,0);ctx.scale(-1,1)}
        ctx.drawImage(skyline,0,0,width+.6,height);ctx.restore();
      }
      for(let i=start;i<end;i++){
        ctx.save();ctx.translate(offset+i*width,top+height-.5);
        if(Math.abs(i)%2){ctx.translate(width,0);ctx.scale(-1,1)}
        ctx.drawImage(skyline,0,skyline.naturalHeight-2,skyline.naturalWidth,2,0,0,width+.6,h);ctx.restore();
      }
    }else{
    const angle=a=>Math.atan2(Math.sin(a-yaw),Math.cos(a-yaw));
    const moonX=w/2+Math.tan(angle(.42))*focus,moonY=horizon-h*.23;
    if(Math.abs(angle(.42))<1.2){
      const r=h*.088,grad=ctx.createRadialGradient(moonX-r*.4,moonY-r*.35,0,moonX,moonY,r);
      grad.addColorStop(0,'#fbe9c3');grad.addColorStop(.7,'#dcbeb0');grad.addColorStop(1,'#998d9c');
      ctx.fillStyle=grad;ctx.beginPath();ctx.arc(moonX,moonY,r,0,tau);ctx.fill();
      ctx.strokeStyle='#f4d7b6a6';ctx.lineWidth=Math.max(2,h*.007);ctx.beginPath();ctx.ellipse(moonX,moonY,r*1.52,r*.21,-.28,0,Math.PI);ctx.stroke();
    }
    for(let layer=0;layer<2;layer++){
      ctx.beginPath();ctx.moveTo(0,h);
      for(let x=0;x<=w+8;x+=8){
        const theta=yaw+Math.atan((x-w/2)/focus),freq=layer?21:13;
        const ridge=.045+.055*Math.abs(Math.sin(theta*freq+layer))+.045*Math.cos(theta*7+layer)+.015*Math.sin(theta*57);
        ctx.lineTo(x,horizon+h*(.035*layer-ridge));
      }
      ctx.lineTo(w,h);ctx.fillStyle=layer?'#926f78':'#aa8586';ctx.fill();
    }
    ctx.fillStyle='#a46c5d';ctx.fillRect(0,Math.max(0,horizon+h*.04),w,h);
    }
    if(landing)Atmosphere.draw(ctx,w,h,[eyeX+(g.trackX||0)*air,eyeY+(g.trackY||0)*air,eyeZ],cy,sy,ct,st,focus,time,orbitFrame);
    const queue=[];
    function submit(face){
      const world=face.p,dx=world[0][0]-eyeX,dy=world[0][1]-eyeY;
      if(dx*cy+dy*sy< -7||dx*dx+dy*dy>11000)return;
      let verts=world.map(transform);
      if(verts.some(v=>v[2]<.25)){
        const clipped=[];
        for(let i=0;i<verts.length;i++){const a=verts[i],b=verts[(i+1)%verts.length];
          if(a[2]>=.25)clipped.push(a);
          if((a[2]<.25)!==(b[2]<.25)){const t=(.25-a[2])/(b[2]-a[2]);clipped.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,.25])}
        }
        if(clipped.length<3)return;verts=clipped;
      }
      const xy=verts.map(screen);
      if(xy.every(v=>v[0]<0)||xy.every(v=>v[0]>w)||xy.every(v=>v[1]<0)||xy.every(v=>v[1]>h))return;
      const d=verts.reduce((sum,v)=>sum+v[2],0)/verts.length;
      const fog=clamp((d-16)/132,0,.7),rgb=face.color.map((v,i)=>Math.round(v+( [179,137,133][i]-v)*fog));
      queue.push({d,xy,world,soil:face.mat===1&&verts.length===3&&world.every(v=>transform(v)[2]>.25),color:'rgb('+rgb.join(',')+')'});
    }
    const gpu=SceneGraphics?.available;
    const groundTiles=landing?null:nearbyTiles(p.x,p.y);
    if(!gpu){
      if(landing){for(const face of faces)submit(face)}
      else for(const tile of groundTiles)for(const face of tile.polygons)submit(face);
      for(const face of props)submit(face);
    }
    const shipX=landing?p.x:home.x,shipY=landing?p.y:home.y,pose=landing?g:home.pose;
    const shipZ=pose?.worldZ??height(shipX,shipY)+(landing?g.alt:-.12);
    const pitch=pose?.pitch||0,bank=pose?.bank||0,gear=pose?.gear??1,strokes=pose?.strokes||[.12,.12,.12,.12];
    const heading=pose?.heading||0;
    const body=[shipX,shipY,shipZ+1.65+extraHeight];
    const worldPart=local=>Lander.rotate(local,pitch,bank,heading).map((v,i)=>v+body[i]);
    const state=(kit?'field':'approach')+sites.map(site=>items.has(site.id)?1:0).join('');
    const detail=[];
    if(!gpu||state!==kitState||!kitMesh){
    const vent=FieldKit.vent;
    for(let i=0;i<11;i++){
      const a=i*tau/11,r=.44+.15*noise(i,4),x=vent.x+r*Math.cos(a),y=vent.y+r*Math.sin(a);
      rock(detail,x,y,height(x,y),.38+.12*noise(3,i),.32+.42*noise(i,6),[152,118,82],i+.3);
    }
    for(const site of sites){
      const {x,y,id}=site,z=height(x,y);
      if(id==='merchant'){
        const part=(...args)=>box(detail,[x,y,z],0,...args);
        part(0,0,-.1,3.6,3.5,.16,[107,101,83]);
        for(const side of [-1,1])part(-1.25,side*1.45,0,.14,.14,2.6,[74,89,89]);
        part(-.25,0,2.6,3.0,3.4,.16,[177,107,59]);
        part(.55,0,.05,.55,2,.83,[89,106,105]);
        part(.55,0,.88,.72,2.1,.09,[194,163,107]);
        astronaut(detail,{x:x-.25,y},{facing:0,jump:.08,stride:0,speed:0},null);
      }else if(id==='wreck'){
        const part=(...args)=>box(detail,[x,y,z],-.4,...args);
        part(0,0,0,3,1.5,1.15,[163,155,131]);part(-.8,0,1.12,.65,1.4,.28,[91,100,104]);
        for(const side of [-1,1]){part(0,side*2.2,.78,1.8,2.7,.12,[72,99,118]);for(let n=-1;n<=1;n++)part(n*.55,side*2.2,.905,.035,2.6,.015,[193,171,123])}
        part(.94,0,1.1,.09,.09,1.45,[223,196,151]);
      }else if(id==='water'){
        const mast=(...args)=>box(detail,[x,y,z],0,...args);
        mast(0,0,0,.13,.13,2.3,[173,140,97]);
        for(let row=0;row<4;row++)mast(0,0,1.25+row*.24,.16,.16,.10,[232,218,180]);
        mast(0,0,2.3,.37,.37,.16,[94,186,181]);
      }else if(!items.has(id)&&!(kit&&id==='ore')){
        for(let n=0;n<(id==='ore'?6:3);n++)rock(detail,x+Math.cos(n*2.1)*.85,y+Math.sin(n*2.1)*.65,z,.4+n*.07,id==='ore'?.8+n*.21:.35,[id==='ore'?76:167,166,156],n+3);
      }
    }

    for(let i=0;i<20;i++){
      const a=i*tau/20,r=7,x=Math.cos(a)*r,y=Math.sin(a)*r;
      box(detail,[x,y,height(x,y)],a,0,0,0,.16,.7,.065,[196,201,155]);
    }
    if(gpu){kitMesh=SceneGraphics.build(detail,kitMesh);kitState=state}
    }
    if(gpu){
      const eye=[eyeX,eyeY,eyeZ],up=[cy*st,sy*st,ct],front=[cy*ct,sy*ct,-st];
      const scale=ctx.getTransform().a;
      SceneGraphics.start(Math.round(w*scale),Math.round(h*scale),eye,[-sy,cy,0],up,front,[2*focus/w,2*focus/h],false,time,[shipX,shipY,landing?g.alt:0],landing?[-1000,-1000,0]:[p.x,p.y,g.jump]);
      if(landing)SceneGraphics.draw(groundMesh);
      else {for(const tile of groundTiles)SceneGraphics.draw(tile.mesh);SceneGraphics.draw(baseRocks)}
      SceneGraphics.draw(kitMesh);
      if(!separateHull)SceneGraphics.draw(ExpeditionVessel.mesh,body,[.1167,.1167,.1167],pitch,bank,heading);
      const gearKey=[gear,...strokes].map(v=>Math.round(v*70)).join(',');
      if(gearKey!==gearPose){gearMesh=SceneGraphics.build(landingGear(gear,strokes),gearMesh);gearPose=gearKey}
      if(!separateHull)SceneGraphics.draw(gearMesh,body,[1,1,1],pitch,bank,heading);
      if(kit)for(const t of kit.targets){
        if(t.kind==='ore'&&!t.hp){
          if(t.cut)drawBrokenOre(t,(i,pos,size,pitch,bank)=>SceneGraphics.draw(i<0?bedrockMesh:crystalMeshes[i],pos,[size,size,size],pitch,bank,0));
          continue;
        }
        const {xyz,size,pitch,bank,light}=targetPose(t);SceneGraphics.draw(t.kind==='ore'?oreMesh:droneMesh,xyz,[size,size,size],pitch,bank,0,light);
      }
      if(!landing){
        const yaw=kit?.fx?.yaw??(first?g.yaw:g.facing);
        const pose=[first,Math.round(g.stride*5),Math.round(g.speed*2),Math.round((kit?.fx?.pitch??g.tilt)*36),g.jump>.03,kit?.tool,kit?.coil,kit?.heavySelected,Math.round((kit?.fx?.life||0)*45),Math.round(Math.min(kit?.fx?.contactAge||0,.20)*45),kit?.fx?.bites,kit?.fx?.socketTarget?.map(v=>Math.round(v*40)).join('/')].join(',');
        const suitKey=[pose,kit?.tool===3?kit.module:'',kit?.mods?.thermal,kit?.mods?.pressure].join('|');
        if(suitState!==suitKey||!suitMesh){
          const suit=[];Surveyor.model(suit,[0,0,0],{...g,airborne:g.jump>.03,jump:0},kit,first,0);suitMesh=SceneGraphics.build(suit,suitMesh);suitState=suitKey;
        }
        SceneGraphics.draw(suitMesh,[p.x,p.y,height(p.x,p.y)+g.jump],[1,1,1],0,0,yaw);
      }
      ctx.drawImage(SceneGraphics.canvas,0,0,w,h);
    }else{
    if(!landing)astronaut(detail,p,g,kit);

    if(kit)for(const t of kit.targets){
      if(t.kind==='ore'&&!t.hp){
        if(t.cut)drawBrokenOre(t,(i,pos,size,pitch,bank)=>{
          for(const f of (i<0?bedrock:crystalParts[i]))detail.push({...f,p:f.p.map(point=>Lander.rotate(point,pitch,bank,0).map((v,j)=>pos[j]+v*size))});
        });
        continue;
      }
      const {xyz,size,pitch,bank,light}=targetPose(t),cp=Math.cos(pitch),sp=Math.sin(pitch),cb=Math.cos(bank),sb=Math.sin(bank);
      for(const f of t.kind==='ore'?oreFaces:droneFaces)detail.push({...f,color:light?f.color.map((v,i)=>Math.min(255,v+200*light[i])):f.color,p:f.p.map(([x,y,z])=>{
        const lift=y*sb+z*cb;
        return [xyz[0]+size*(x*cp-lift*sp),xyz[1]+size*(y*cb-z*sb),xyz[2]+size*(x*sp+lift*cp)];
      })});
    }
    if(!separateHull)for(const face of landingGear(gear,strokes))detail.push({...face,p:face.p.map(worldPart)});
    function shadow(x,y,rx,ry){
      const ring=[];
      for(let i=0;i<16;i++){const a=i*tau/16,xx=x+rx*Math.cos(a),yy=y+ry*Math.sin(a);ring.push([xx,yy,height(xx,yy)+.035])}
      detail.push({p:ring,color:[105,73,70]});
    }
    shadow(shipX+.6,shipY+.5,5.8,2.2);
    if(!landing&&!first)shadow(p.x+.24,p.y+.15,.67,.35);
    for(const f of detail)submit(f);
    const vessel=transform(body);
    if(!separateHull&&vessel[2]>.7&&Math.abs(vessel[0])<vessel[2]*1.9){
      const xy=screen(vessel),size=14*focus/vessel[2];
      const az=Math.atan2(shipY-eyeY,shipX-eyeX)-heading,el=Math.atan2(eyeZ-body[2],Math.hypot(shipX-eyeX,shipY-eyeY));
      queue.push({d:vessel[2],ship:true,xy,size,az,el});
    }
    queue.sort((a,b)=>b.d-a.d);
    for(const q of queue){
      if(q.ship){ctx.drawImage(ExpeditionVessel.render(q.az,q.el,pitch,bank,q.size*ctx.getTransform().a),q.xy[0]-q.size/2,q.xy[1]-q.size/2,q.size,q.size);continue}
      ctx.fillStyle=q.color;ctx.beginPath();for(let i=0;i<q.xy.length;i++){const v=q.xy[i];if(i)ctx.lineTo(...v);else ctx.moveTo(...v)}ctx.closePath();ctx.fill();
      if(q.soil&&soilImage.complete&&soilImage.naturalWidth){
        soilPattern??=ctx.createPattern(soilImage,'repeat');
        const [a,b,c]=q.world,[A,B,C]=q.xy;
        const bx=b[0]-a[0],by=b[1]-a[1],cx=c[0]-a[0],cy=c[1]-a[1],det=bx*cy-by*cx;
        const axes=j=>[((B[j]-A[j])*cy-(C[j]-A[j])*by)/det,((C[j]-A[j])*bx-(B[j]-A[j])*cx)/det];
        const [xx,yx]=axes(0),[xy,yy]=axes(1),period=7/soilImage.naturalWidth;
        if(Math.abs(det)>1e-6){soilPattern.setTransform(new DOMMatrix([xx*period,xy*period,yx*period,yy*period,A[0]-xx*a[0]-yx*a[1],A[1]-xy*a[0]-yy*a[1]]));
          ctx.globalAlpha=.8;ctx.fillStyle=soilPattern;ctx.fill();ctx.globalAlpha=1}
      }
    }
    }
    const project=v=>{const q=transform(v);return q[2]>.3?screen(q):null};
    function line3(a,b,color,width){
      const u=project(a),v=project(b);if(!u||!v)return;
      ctx.beginPath();ctx.moveTo(...u);ctx.lineTo(...v);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
    }
    if(landing&&!separateHull&&g.main>.03){
      for(const y of [-1.65,1.65]){
        const a=worldPart([-5,y,.1]),b=worldPart([-5-3.6*g.main,y,.1]);
        line3(a,b,'rgba(77,189,255,.48)',6);line3(a,b,'#c8f5ff',2);
      }
    }
    if(landing&&!separateHull&&(g.lift>.12||g.dust>.01)){
      const strength=clamp(g.lift/7,0,1);
      for(const x of [-2.7,2.7])for(const y of [-1.42,1.42]){
        const start=worldPart([x,y,-.73]),len=Math.min(2.4,Math.max(.05,start[2]-height(start[0],start[1])))*strength*(.88+.12*Math.sin(time*38+x));
        const end=worldPart([x,y,-.73-len]);
        line3(start,end,'rgba(127,210,238,.28)',6);line3(start,end,'rgba(198,244,255,.65)',1.7);
      }
    }
    if(landing){
      ctx.save();
      if(g.alt<85){
        const t=g.target,point=a=>{const x=t.x+Math.cos(a)*2.4,y=t.y+Math.sin(a)*2.4;return [x,y,height(x,y)+.12]};
        for(let i=0;i<24;i+=2)line3(point(i*tau/24),point((i+1)*tau/24),'#ffce83',2);
        const hit=ApproachChart.intercept(g,p);
        if(hit&&Math.hypot(hit.x-p.x,hit.y-p.y)<70){
          const z=height(hit.x,hit.y)+.15;
          for(const sign of [-1,1])line3([hit.x-1,hit.y-sign,z],[hit.x+1,hit.y+sign,z],'#e5f2f4',2);
        }
      }
      for(const d of g.cloud){
        const q=transform([d.x,d.y,d.z]);if(q[2]<.6)continue;
        const [x,y]=screen(q),sz=d.size*focus/q[2],fade=d.life/d.max;
        const grad=ctx.createRadialGradient(x,y,0,x,y,sz);
        grad.addColorStop(0,'rgba(217,178,138,'+(.27*fade*Math.min(1,(1-fade)*7))+')');grad.addColorStop(1,'rgba(217,178,138,0)');
        ctx.fillStyle=grad;ctx.fillRect(x-sz,y-sz,2*sz,2*sz);
      }
      // The ground track makes sideways drift visible during final approach.
      const speed=Math.hypot(g.vx,g.vy);
      if(!g.contact&&g.alt<28&&speed>.65){
        const t=Math.min(2.6,speed/3.2),x=p.x+g.vx*t*.5,y=p.y+g.vy*t*.5;
        const q=project([x,y,height(x,y)+.14]);
        line3([p.x,p.y,height(p.x,p.y)+.12],[x,y,height(x,y)+.14],'#b3f1deaa',1.4);
        if(q){ctx.strokeStyle='#b3f1de';ctx.beginPath();ctx.arc(q[0],q[1],5,0,tau);ctx.stroke()}
      }
      ctx.restore();
    }
    if(kit&&!landing){
      kit.clickRay=(x,y)=>{
        const side=(x-.5)*w/focus,up=(.5-y)*h/focus;
        return [eyeX+65*(cy*ct-sy*side+cy*st*up),eyeY+65*(sy*ct+cy*side+sy*st*up),eyeZ+65*(-st+ct*up)];
      };
      kit.picks=[];ctx.save();ctx.textAlign='center';ctx.font='600 13px "Malgun Gothic", sans-serif';
      const vent=FieldKit.vent,ventZ=height(vent.x,vent.y)+.48;
      const visibleVent=Math.hypot(vent.x-p.x,vent.y-p.y)<42&&clearSight([eyeX,eyeY,eyeZ],[vent.x,vent.y,ventZ+.32],home);
      if(visibleVent){
        for(let i=0;i<18;i++){
          const u=(time*.55+i/18)%1,a=i*2.4+time*.8;
          const plume=[vent.x+u*u*.8+Math.cos(a)*(.08+u*.27),vent.y+Math.sin(a)*(.06+u*.25),ventZ+u*2.35];
          const q=project(plume);if(!q)continue;
          const r=clamp((.13+.40*u)*focus/transform(plume)[2],1,92);
          const fog=ctx.createRadialGradient(...q,0,...q,r);
          fog.addColorStop(0,'rgba(242,221,183,'+(.38*(1-u))+')');fog.addColorStop(1,'rgba(231,212,180,0)');
          ctx.fillStyle=fog;ctx.fillRect(q[0]-r,q[1]-r,2*r,2*r);
        }
      }
      for(const source of [FieldKit.waterSource(p,g.yaw),vent]){
        const d=Math.hypot(source.x-p.x,source.y-p.y);
        if(d>fieldLabelRange)continue;
        const z=source.kind==='water'?-1.7:ventZ;
        const world=[source.x,source.y,z+.16],q=project(world);
        if(!q||!clearSight([eyeX,eyeY,eyeZ],[source.x,source.y,z+.55],home))continue;
        const pick={t:source,x:q[0]/w,y:q[1]/h,r:clamp(.7*focus/transform(world)[2],10,65),width:w,height:h};
        kit.picks.push(pick);
        if(source.kind==='gas'&&framing>.4&&kit.flow)continue;
        const cryo=source.kind==='water'&&kit.region.liquid==='liquidNitrogen';
        contacts.push({kind:source.kind,name:cryo?'극저온 수로':source.name,x:q[0],y:q[1],distance:d,pick,
          action:d<=FieldKit.tools[3].range?'길게 눌러 '+(cryo?'액체 채취':source.kind==='water'?'채수':'포집'):''});
      }
      if(kit.flow&&kit.intake){
        const water=kit.module==='water',tip=Surveyor.mount(g,kit).at(.52);
        const facing=first?g.yaw:g.facing,c=Math.cos(facing),s=Math.sin(facing);
        const nozzle=[p.x+tip[0]*c-tip[1]*s,p.y+tip[0]*s+tip[1]*c,height(p.x,p.y)+g.jump+tip[2]];
        const end=kit.intake.ambient?[nozzle[0]+.65*c,nozzle[1]+.65*s,nozzle[2]+.1]:[kit.intake.x,kit.intake.y,water?-1.68:ventZ];
        if(water){
          const hose=u=>nozzle.map((v,j)=>v+(end[j]-v)*u-(j===2?.26*Math.sin(Math.PI*u):0));
          const thick=clamp(.055*focus/Math.max(.4,transform(end)[2]),3,14);
          for(let i=0;i<12;i++){
            const a=hose(i/12),b=hose((i+1)/12);line3(a,b,'#214747',thick);
            line3(a,b,(i+Math.floor(time*15))%4===0?'#91d8cf':'#4e8d8c',thick*.50);
          }
          for(let i=0;i<3;i++){
            const u=(time*.84+i/3)%1,r=.10+.62*u;
            const rim=a=>[end[0]+Math.cos(a)*r,end[1]+Math.sin(a)*r,end[2]+.025];
            for(let j=0;j<16;j++)line3(rim(j*tau/16),rim((j+1)*tau/16),'rgba(172,228,219,'+(.7*(1-u))+')',1.4);
          }
        }else{
          for(let i=0;i<16;i++){
            const u=(time*1.7+i/16)%1;
            const point=v=>end.map((n,j)=>n+(nozzle[j]-n)*v+
              (1-v)*(j===2?.24+Math.sin(i*1.4+v*4)*.19:.28*Math.cos(i*2.4+v*5+j*2)));
            line3(point(u),point(Math.min(1,u+.095)),'rgba(241,222,179,.69)',1.55);
          }
        }
      }
      for(const t of kit.targets){
        if(t.cut){
          const {end,age,yaw,bites,cracks}=t.cut,broken=!t.hp;
          const nearFace=(eyeX-end[0])*Math.cos(yaw)+(eyeY-end[1])*Math.sin(yaw)<.3;
          const visible=project(end);
          if(visible&&nearFace&&clearSight([eyeX,eyeY,eyeZ],end,home)){
            if(!broken)for(const crack of cracks){
              for(let i=1;i<crack.length;i++){
                line3(crack[i-1],crack[i],'#1c3532',2.7);
                line3(crack[i-1],crack[i],age<.15?'#ffdf97':'#85bdac',.85);
              }
            }
            const duration=broken?.83:.31;
            if(age<duration){
              const fade=1-age/duration;
              ctx.save();ctx.lineJoin='round';ctx.globalAlpha=fade;
              const depth=transform(end)[2];
              // Slow mineral chips tumble outward, finer cutting sparks travel faster.
              const contact=kit.fx?.vein===t&&!kit.fx.released&&!broken;
              const run=contact?kit.fx.runTime:age;
              for(let j=0;j<(broken?34:16);j++){
                const offset=j*.014,particleAge=broken?age:(run-offset)%.26;
                if(particleAge<0)continue;
                const batch=broken?bites:Math.floor((run-offset)/.26);
                const a=yaw+Math.PI+(noise(j,batch)-.5)*3.8,v=(.6+2.7*noise(batch,j))*(broken?1.65:1);
                const lift=1.1+2.3*noise(j+7,batch),x=end[0]+Math.cos(a)*v*particleAge,y=end[1]+Math.sin(a)*v*particleAge;
                const z=Math.max(height(x,y)+.035,end[2]+lift*particleAge-5.5*particleAge*particleAge);
                const pos=project([x,y,z]);if(!pos)continue;
                if(j%3===0&&particleAge<.15){
                  line3([x,y,z],[x+.10*Math.cos(a),y+.10*Math.sin(a),z+.055],'#ffe2a4',1.7);
                }else{
                  const r=clamp((broken?.078:.047)*focus/depth*(.5+noise(8,j)),1.2,14);
                  ctx.save();ctx.translate(...pos);ctx.rotate(j+particleAge*(6+j%7));
                  ctx.fillStyle=j%3?'#659f91':'#b79671';ctx.beginPath();ctx.moveTo(-r,-r*.30);
                  ctx.lineTo(r*.25,-r*.75);ctx.lineTo(r,r*.22);ctx.lineTo(-r*.33,r*.58);ctx.closePath();ctx.fill();
                  ctx.fillStyle='#b9ddbb';ctx.beginPath();ctx.moveTo(-r,-r*.30);ctx.lineTo(r*.25,-r*.75);ctx.lineTo(0,0);ctx.fill();ctx.restore();
                }
              }
              for(let j=0;j<5;j++){
                const a=yaw+Math.PI+(j-2)*.44;
                const pos=project([end[0]+Math.cos(a)*age*(1+j*.3),end[1]+Math.sin(a)*age*(1+j*.3),end[2]+age*(.38+j*.24)]);
                if(!pos)continue;
                const r=clamp((.06+age*(broken?.95:.56))*focus/depth,2,78);
                const dust=ctx.createRadialGradient(...pos,0,...pos,r);
                dust.addColorStop(0,'rgba(201,170,132,.26)');dust.addColorStop(1,'rgba(166,156,123,0)');
                ctx.fillStyle=dust;ctx.fillRect(pos[0]-r,pos[1]-r,2*r,2*r);
              }
              ctx.restore();
            }
          }
        }
        const impact=t.reaction;
        if(impact&&impact.age<.34&&clearSight([eyeX,eyeY,eyeZ],impact.point,home)){
          const age=impact.age,melee=impact.tool===0,fade=1-age/.34;
          const count=t.hp?11:18,seed=impact.point[0]*.31+impact.point[1];
          ctx.save();ctx.lineCap='round';ctx.globalCompositeOperation='lighter';
          if(impact.enhanced){
            // A second expansion follows the baton contact; the focused pulse vents down range.
            for(let wave=0;wave<2;wave++){
              const s=age-wave*.080;if(s<0||s>.24)continue;
              const radius=.09+s*(melee?4.4:3.1),push=melee?0:s*2.8;
              const ring=a=>[impact.point[0]+push*impact.dx-radius*impact.dy*Math.cos(a),
                impact.point[1]+push*impact.dy+radius*impact.dx*Math.cos(a),impact.point[2]+radius*Math.sin(a)];
              const color=(melee?'rgba(255,185,78,':'rgba(165,163,255,')+.78*(1-s/.24)+')';
              let previous=ring(0);
              for(let j=1;j<=24;j++){const next=ring(j*tau/24);line3(previous,next,color,2.7-wave);previous=next}
            }
          }
          if(!melee&&age<.17){
            // Current crosses the hull towards both motor housings.
            const shell=targetPose(t).xyz;
            for(const side of [-1,1]){
              let last=impact.point;
              for(let j=1;j<=5;j++){
                const u=j/5;
                const node=[impact.point[0]*(1-u)+shell[0]*u+.065*Math.sin(j*4+age*58),
                  impact.point[1]*(1-u)+(shell[1]+side*.73)*u,
                  impact.point[2]*(1-u)+shell[2]*u+.13*Math.sin(j*2.7+age*51)];
                line3(last,node,'rgba(152,229,255,'+(1-age/.17)+')',2.2);last=node;
              }
            }
          }
          for(let j=0;j<count;j++){
            const angle=j*2.4+seed,speed=1.5+((j*7)%11)*.33;
            const dx=(.55*Math.cos(angle)+.72*impact.dx)*speed,dy=(.55*Math.sin(angle)+.72*impact.dy)*speed;
            const dz=.8+2.9*Math.sin(j*1.8+.6);
            const pos=s=>[impact.point[0]+dx*s,impact.point[1]+dy*s,impact.point[2]+dz*s-5*s*s];
            line3(pos(Math.max(0,age-.048)),pos(age),melee?'rgba(255,175,78,'+fade+')':'rgba(98,214,255,'+fade+')',1+j%3);
          }
          const point=project(impact.point);
          if(point&&age<.15){
            const radius=clamp(focus/transform(impact.point)[2]*.38,7,64)*(1+age*3);
            const glow=ctx.createRadialGradient(...point,0,...point,radius);
            glow.addColorStop(0,'rgba(255,253,224,'+(1-age/.15)+')');
            glow.addColorStop(.27,melee?'rgba(255,154,53,'+.7*(1-age/.15)+')':'rgba(66,195,255,'+.7*(1-age/.15)+')');
            glow.addColorStop(1,'transparent');ctx.fillStyle=glow;ctx.fillRect(point[0]-radius,point[1]-radius,2*radius,2*radius);
          }
          ctx.restore();
        }
        if(!t.hp)continue;
        const v=transform(t.kind==='ore'?[t.x,t.y,FieldKit.top(t)]:targetPose(t).xyz);if(v[2]<.6)continue;
        const [x,y]=screen(v),ore=t.kind==='ore',r=clamp(focus/v[2]*(ore?1.24:.85),8,h*.55);
        if(x+r<0||x-r>w||y+r<0||y-r>h||!clearSight([eyeX,eyeY,eyeZ],[t.x,t.y,FieldKit.top(t)],home))continue;
        const d=FieldKit.distance(p,g,t);
        const pick={t,x:x/w,y:y/h,r,width:w,height:h};
        kit.picks.push(pick);
        if(Math.hypot(t.x-p.x,t.y-p.y)>fieldLabelRange)continue;
        contacts.push({kind:t.kind,name:t.name,x,y,distance:d,pick,fraction:t.hp/t.max,
          action:ore&&d<=FieldKit.tools[2].range?'길게 눌러 채굴':t.charge>0?'방전 준비':''});
        const col=t.flash?'#fff4b3':t.kind==='ore'?'#91f0d8':t.charge>0?'#ff7054':'#ffc4a3';
        if(kit.focus===t){ctx.strokeStyle=col;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,y,r*.7,0,tau);ctx.stroke()}
      }
      const fx=kit.fx;
      if(fx?.tool===0){
        const elapsed=1-fx.life/FieldKit.tools[0].interval;
        if(elapsed>.36&&elapsed<.77){
          let previous;
          for(let i=0;i<6;i++){
            const t=clamp(elapsed-(5-i)*.027,.36,.70);
            const pose=Surveyor.mount(g,{tool:0,fx:{tool:0,life:(1-t)*FieldKit.tools[0].interval}});
            const [f,r,z]=pose.at(.85),c=Math.cos(fx.yaw),s=Math.sin(fx.yaw);
            const tip=[p.x+f*c-r*s,p.y+f*s+r*c,height(p.x,p.y)+g.jump+z];
            if(previous)line3(previous,tip,(fx.enhanced?'rgba(255,190,84,':'rgba(154,228,204,')+i*.08+')',1+i*(fx.enhanced?1.1:.6));
            previous=tip;
          }
        }
      }
      if(fx?.tool===1){
        const alpha=fx.life/.24,end=project(fx.end);
          const u=1-alpha,tail=fx.origin.map((n,i)=>n+(fx.end[i]-n)*Math.min(1,u*2.2));
          line3(tail,fx.end,(fx.enhanced?'rgba(153,119,255,':'rgba(56,171,250,')+alpha*.52+')',(fx.enhanced?14:7)*alpha+1);
          line3(tail,fx.end,'rgba(209,251,255,'+alpha+')',2.3*alpha);
          const muzzle=project(fx.origin);
          if(muzzle&&u<.42){ctx.fillStyle='rgba(208,249,255,'+alpha+')';ctx.beginPath();ctx.arc(...muzzle,3+7*alpha,0,tau);ctx.fill()}
      }
      ctx.fillStyle=kit.focus?'#9deedb':'#e2e8e4';ctx.fillRect(w/2-2,h/2-1,4,2);
      if(kit.danger>0){ctx.strokeStyle='rgba(255,108,79,'+kit.danger*2+')';ctx.lineWidth=10;ctx.strokeRect(0,0,w,h)}
      ctx.restore();
    }
    const labels=landing?(g.alt<80?[{...g.target,label:'선택 착륙점'}]:[]):[...sites.filter(s=>!items.has(s.id)&&!(kit&&s.id==='ore')),{...home,label:'탐사선'}];
    ctx.font='600 13px "Malgun Gothic", sans-serif';ctx.textAlign='center';
    for(const site of labels){
      const d=Math.hypot(site.x-p.x,site.y-p.y);
      const anchorHeight={merchant:1.6,wreck:1,stone:.35,water:1.7};
      const v=transform([site.x,site.y,height(site.x,site.y)+(landing?.3:anchorHeight[site.id]??2)]);
      if(v[2]<1.3||d>(landing?86:fieldLabelRange))continue;
      const [x,y]=screen(v);
      if(!landing){
        const verbs={merchant:'E · 대화',wreck:'E · 기록 회수',stone:'E · 줍기',water:'E · 측량'};
        contacts.push({kind:site.id||'ship',name:site.label,x,y,distance:d,
          action:site.id?(d<3.7?verbs[site.id]:''):'B · 재탑승'});
        continue;
      }
      if(x<55||x>w-55||y<55||y>h-35)continue;
      const label=site.label+'  '+Math.round(d)+' m',width=ctx.measureText(label).width+16;
      ctx.fillStyle='#182329dc';ctx.fillRect(x-width/2,y-15,width,21);ctx.fillStyle='#c8eee0';ctx.fillText(label,x,y);
    }
    drawContactTags(ctx,contacts,w,h);
    if(separateHull){
      const v=transform(body),[x,y]=screen(v);
      return {x,y,size:14*focus/v[2],az:Math.atan2(shipY-eyeY,shipX-eyeX)-heading,
        el:Math.atan2(eyeZ-body[2],Math.hypot(shipX-eyeX,shipY-eyeY)),pitch,bank};
    }
  }
  return {name:'슬로',start,look,walk,descend,render,height,creek,fieldLabelRange,unsafeLanding,exitPoint,traceEnd,clearSight,oreContact,updateCollectionCamera};
})();
