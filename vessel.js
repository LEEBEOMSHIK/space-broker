// One model for native perspective rendering on the surface and orbital camera views.
const ExpeditionVessel=(()=>{
  const ivory=[212,202,179],dark=[47,52,55],metal=[120,121,113],copper=[158,101,63],glass=[35,81,91];
  const vertices=[],triangles=[],normals=[];
  function tube(stations,sides,colors,cy=0,cz=0,paint=false){
    let previous=[];
    for(let j=0;j<stations.length;j++){
      const [x,w,h]=stations[j],ring=[];
      for(let i=0;i<sides;i++){
        const a=(i+.5)*2*Math.PI/sides;
        ring.push(vertices.length);vertices.push([x,cy+w*Math.cos(a),cz+h*Math.sin(a)]);
        const left=stations[Math.max(0,j-1)],right=stations[Math.min(stations.length-1,j+1)];
        const dx=right[0]-left[0]||1,cs=Math.cos(a),sn=Math.sin(a);
        const n=[-((right[1]-left[1])*cs*cs+(right[2]-left[2])*sn*sn)/dx,cs,sn*w/h];
        normals.push(sides>4?n.map(v=>v/Math.hypot(...n)):null);
      }
      if(j===0||j===stations.length-1){
        const color=j?colors.at(-1):colors[0];
        for(let i=1;i<sides-1;i++)triangles.push(j?[ring[0],ring[i],ring[i+1],color,false,true]:[ring[0],ring[i+1],ring[i],color,false,true]);
      }
      if(j)for(let i=0;i<sides;i++){
        const k=(i+1)%sides,color=colors[(j-1)%colors.length];
        triangles.push([previous[i],previous[k],ring[k],color,paint],[previous[i],ring[k],ring[i],color,paint]);
      }
      previous=ring;
    }
  }
  function box(x,y,z,l,w,h,color){
    tube([[x-l/2,w/Math.SQRT2,h/Math.SQRT2],[x+l/2,w/Math.SQRT2,h/Math.SQRT2]],4,[color],y,z);
  }
  // Long pressure cabin, compression collars, tapered bridge and glazed nose.
  tube([[-39,7,6],[-34,10,9],[-23,12,11],[-20,14.5,13],[1,14.5,13],[8,13,11],[13,10.2,9],[26,9.4,7],[40,7.8,5.7],[49,3.7,3],[51,1.3,1.6]],24,
    [dark,metal,dark,ivory,ivory,metal,ivory,ivory,glass,ivory],0,0,true);
  const pressureShellEnd=triangles.length;
  for(const x of [-20,5]){
    tube([[x-2,14,12.6],[x-1.5,15,13.5],[x+1.3,15,13.5],[x+2,14,12.6]],24,[metal,dark,metal]);
  }
  tube([[29,5,1],[32,7.8,3],[41,6,2.8],[48,2,1]],12,[metal,glass,glass],0,4.5,true);
  tube([[-43,4,4],[-42,6,6],[-40,5.5,5.5],[-38,6,6]],20,[metal,dark,metal]);
  // A service lock sits between the two bells, visible from the pilot's chase camera.
  tube([[-43.8,3.8,3.8],[-43.5,4.7,4.7],[-42.9,4.9,4.9]],20,[dark,copper,metal]);
  for(const z of [-2,-1,0,1,2])box(-43.9,0,z,.35,5.5-Math.abs(z)*.54,.44,metal);
  for(const side of [-1,1]){
    tube([[-38,1.25,1.25],[-34,1.65,1.65],[-22,1.45,1.45]],12,[copper,dark],side*7.5,4.8);
    for(const x of [-35,-29,-23])box(x,side*7.5,6.05,.7,3.7,.65,ivory);
  }
  for(const side of [-1,1]){
    const y=side*16;
    box(-27,side*12,0,16,14,4,dark);
    box(-25,side*12,2.4,11,13,1.4,ivory);
    tube([[-51,4.6,4.6],[-49,4.2,4.2],[-45,3.8,3.8],[-43,5.3,5.3],[-39,6.2,6.2],[-34,6.4,6.4],[-30,6.4,6.4],[-24,6,6],[-19,4.7,4.7],[-15,1,1]],22,
      [metal,dark,copper,dark,ivory,copper,ivory,metal,dark],y,0,true);
    // Recessed exhaust face: multiple concentric metal rings and turbine vanes.
    for(const [x,r,mat] of [[-51.2,4.6,dark],[-51.35,4.15,metal],[-51.5,3.65,dark],[-51.7,2.7,[71,118,124]],[-51.8,1.5,[135,221,224]]])
      tube([[x-.1,r,r],[x,r,r]],22,[mat],y);
    for(const x of [-44,-42,-40])tube([[x,5.5,5.5],[x+.5,5.6,5.6]],18,[metal],y);
    for(const z of [-3,0,3])tube([[-41,1,1],[-37,1.2,1.2],[-24,1,1]],8,[copper,metal],side*6.7,z);
    for(const x of [-14,-6,2])box(x,side*13.8,2,3.8,1.25,2.1,glass);
    box(-28,side*8.2,4.8,12,2.6,2.1,metal);
    box(-27,side*8.2,6,9,2,.6,dark);
    for(const x of [-30,-28,-26,-24])box(x,side*8.2,6.5,.6,2,.5,copper);
  }
  box(-7,0,13.1,6.8,6.8,1.2,metal);box(-7,0,14,5.2,5.2,1,ivory);
  // Surface hardware has its own geometry so hatches and windows stay sharp close up.
  for(const side of [-1,1]){
    for(const x of [-15,-9,-3,2]){
      box(x,side*14.28,1.8,3.6,.9,2.85,dark);
      box(x,side*14.82,1.84,2.98,.28,2.18,glass);
      box(x,side*15.02,2.53,2.6,.12,.17,[155,210,209]);
    }
    box(12,side*10,-1,6,.7,6.6,metal);box(12,side*10.45,-1,5.2,.4,5.8,ivory);
    box(12,side*10.78,.2,1.9,.35,1.25,glass);
    box(12,side*10.8,-2.25,2.4,.32,.3,copper);
    for(const x of [-36,-34,-32,-30])box(x,side*17,6.02,1.1,4,.32,metal);
    for(const x of [-21,6])box(x,side*13.5,5.8,.6,2,1.75,copper);
  }
  // Radiators and slotted nozzle petals interrupt the silhouette around the aft section.
  for(const side of [-1,1]){
    const y=side*16;
    for(let i=0;i<16;i++){
      const angle=i*Math.PI/8,cs=Math.cos(angle),sn=Math.sin(angle);
      tube([[-51.1,.38,.38],[-46.5,.54,.54],[-44,.22,.22]],6,[metal,copper],y+4.7*cs,4.7*sn);
    }
    for(const x of [-35,-31,-27,-23]){
      box(x,side*23.5,1.2,2.2,5,.65,dark);box(x,side*23.5,1.6,1.3,4.8,.2,metal);
    }
    for(const x of [-17,-12,-7,-2,3]){
      box(x,side*11.8,8,3.1,.75,.6,metal);box(x,side*11.9,8.4,.6,.75,.35,copper);
    }
    box(-23,side*21.7,1.1,1.4,1.1,.9,side<0?[255,102,72]:[95,231,198]);
  }
  box(-9,0,14.5,12,7,1,dark);box(-9,0,15.15,10.7,5.6,.75,ivory);
  for(const y of [-3,3])tube([[-14,.28,.28],[-4,.28,.28]],8,[metal],y,16);
  const model=triangles.map(([i,j,k,color,paint,cap])=>({p:[vertices[i],vertices[j],vertices[k]],normals:!cap&&normals[i]?[normals[i],normals[j],normals[k]]:null,color,mat:color===glass?4:paint&&color===ivory?3:0}));
  const laserHull=model.filter((f,i)=>i>=pressureShellEnd||f.p.some(([x])=>x<8));
  const upload=WorldAssets.meshBuffer();
  const driveUpload=WorldAssets.meshBuffer();
  const ports={
    base:[[-52,-16,0,3.95],[-52,16,0,3.95]],
    A:[[-34,-8.5,.9,2.65],[-34,8.5,.9,2.65]],
    B:[[-40,-6,0,2.9],[-40,0,0,3],[-40,6,0,2.9]],
    C:[[-47,-18,0,5.6],[-47,18,0,5.6]],
    F:[0,1,2].map(i=>[-32,-7*Math.sin(i*Math.PI*2/3),-7*Math.cos(i*Math.PI*2/3),2.8]),
    G:[[-33,-7,0,2.35],[-33,7,0,2.35]],
    H:[[-47,-11,0,8],[-35,15,0,4]],
    I:[[-32,-17,-8,5],[-32,17,-8,5]],
    J:[[-46,0,0,2.55]],
    K:[-9,0,9].map(z=>[-40,0,z,4.32]),
    L:[[-22,0,-1,4]],
    D:[-19,19].flatMap(y=>[-5,5].map(z=>[-51,y,z,3.4]))
  };
  let craft='C',maxFit=false,fleetActive=false,extension=0,driveStep=0,lastDrive;
  function profile(){
    return maxFit||craft!=='C'||(fleetActive&&!WorldAssets.get('ship','hull')&&(!fitting||fitting==='base')&&weapon!=='laser');
  }
  const refitPorts={B:[[-41,-12,0,6.4],[-41,12,0,6.4]],H:[[-50,-19,0,6.2],[-50,19,0,6.2]]};
  function engines(){return maxFit&&refitPorts[craft]||ports[profile()?craft:'base']}
  // Finer detents keep the long refit wings from jumping at the tips.
  function detent(value){
    const divisions=maxFit&&ShipModules.replacement(craft)?30:10;
    return Math.round(value*divisions)*10/divisions;
  }
  function actuate(b,burst,dt,pilot){
    if(!fleetActive)return;
    const target=FlightCraft.deployment(b,burst,pilot);
    const rate=craft==='A'||craft==='K'?22:craft==='J'||craft==='L'?5:11;
    extension+=(target-extension)*(1-Math.exp(-rate*dt));
    driveStep=detent(extension);
  }
  // Showroom motion must never leave the simulation in its extended pose.
  function preview(amount,az,el,bank,size,time=0){
    const saved=driveStep;
    driveStep=detent(Math.max(0,Math.min(1,amount)));
    try{return render(az,el,0,bank,size,0,time)}
    finally{driveStep=saved}
  }
  function drive(){return profile()?ShipModules.get(craft+(maxFit&&ShipModules.replacement(craft)?'-max-drive':'-drive'),driveStep):null}
  function draw(...args){
    SceneGraphics.draw(upload(hull()),...args);
    const moving=drive();
    if(moving)SceneGraphics.draw(driveUpload(moving),...args);
  }
  function setCraft(id,upgraded=false){
    if(!Object.hasOwn(ports,id)||id==='base')throw new RangeError('Unknown ship');
    if(maxFit!==upgraded)extension=driveStep=0;
    maxFit=upgraded;
    if(!fleetActive||craft!==id){fleetActive=true;craft=id;assembled=null;extension=driveStep=0}
  }
  let fitting=null,weapon=null,sourceHull,assembled,deployment=0,deploymentStep=0;
  function setWeapon(id){
    if(![null,'popgun','laser'].includes(id))throw new RangeError('Unknown ship weapon');
    if(id!==weapon){weapon=id;assembled=null}
  }
  function moveAntenna(raised,dt){
    if(fitting!=='antenna')return;
    deployment=Math.max(0,Math.min(1,deployment+(raised?1:-1)*dt/1.4));
    const step=Math.round(deployment*24);
    if(step!==deploymentStep){deploymentStep=step;assembled=null}
  }
  function setFitting(id){
    if(id!==null&&!['base','antenna','cargo','surveyor'].includes(id))throw new RangeError('Unknown ship fitting');
    if(id!==fitting){fitting=id;assembled=null;deployment=0;deploymentStep=0}
  }
  function hull(){
    if(profile())return ShipModules.get(maxFit?craft+'-max':craft);
    const base=WorldAssets.get('ship','hull')||model;
    if((!fitting||fitting==='base')&&!weapon)return base;
    if(!assembled||sourceHull!==base){
      sourceHull=base;
      // Set the stock bridge back between the two receiver booms.
      const skin=weapon==='laser'&&base===model?laserHull:base;
      const body=fitting==='surveyor'&&base===model?skin.map(f=>f.p.some(v=>v[0]>13)?
        {...f,p:f.p.map(([x,y,z])=>[x>13?13+(x-13)*.58:x,y,z])}:f):skin;
      assembled=body.concat(fitting?ShipModules.get(fitting,deploymentStep):[],weapon?ShipModules.get(weapon):[]);
    }
    return assembled;
  }
  let lastHull,rasterVertices,rasterTriangles;
  function prepareRaster(faces){
    rasterVertices=vertices;rasterTriangles=triangles;
    if(faces===model)return;
    rasterVertices=[];rasterTriangles=[];
    for(const face of faces){
      const start=rasterVertices.length;
      for(const vertex of face.p)rasterVertices.push(vertex);
      for(let i=1;i+1<face.p.length;i++)rasterTriangles.push([start,start+i,start+i+1,face.color,face.mat===3]);
    }
  }
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  const sheet=expeditionPaint(),paintWidth=sheet.width,paintHeight=sheet.height;
  const paintData=sheet.getContext('2d').getImageData(0,0,paintWidth,paintHeight).data;
  let lastPose='',pixels,depth;
  function render(azimuth,elevation,pitch,bank,diameter=264,power=0,time=0){
    const faces=hull();
    if(lastHull!==faces){lastHull=faces;lastPose='';rasterVertices=null}
    const span=power>0?224:120;
    const resolution=Math.ceil(Math.min(1536,Math.max(192,diameter*span/120))/32)*32,scale=resolution/span;
    const pose=[azimuth,elevation,pitch,bank];
    const angles=SceneGraphics?.available?pose:pose.map(v=>Math.round(v*90)/90);
    const key=[resolution,...angles,driveStep,power,power?time:0].join(',');if(key===lastPose)return canvas;lastPose=key;
    if(canvas.width!==resolution||canvas.height!==resolution){canvas.width=canvas.height=resolution;pixels=null}
    const [az,el,tilt,roll]=angles,ca=Math.cos(az),sa=Math.sin(az),ce=Math.cos(el),se=Math.sin(el);
    const ct=Math.cos(tilt),st=Math.sin(tilt),cr=Math.cos(roll),sr=Math.sin(roll);
    if(SceneGraphics?.available){
      // Pull the orbit-camera basis into ship space, including pitch and bank.
      const local=(x,y,z)=>[ct*x+st*z,cr*y+sr*(-st*x+ct*z),-sr*y+cr*(-st*x+ct*z)];
      const front=local(ca*ce,sa*ce,-se),up=local(ca*se,sa*se,ce),right=local(-sa,ca,0);
      SceneGraphics.start(resolution,resolution,front.map(v=>-v*180),right,up,front,[2/span,2/span],true,time,[0,0,0],[0,0,0]);
      draw();
      if(power)SceneGraphics.glowPass(()=>{
        for(const [x,y,z,r] of engines())SceneGraphics.exhaust([x,y,z],[x-(17+40*power)*power,y,z],r);
      });
      ctx.clearRect(0,0,resolution,resolution);ctx.drawImage(SceneGraphics.canvas,0,0);return canvas;
    }
    if(!pixels){pixels=ctx.createImageData(resolution,resolution);depth=new Float32Array(resolution*resolution)}
    if(!rasterVertices||lastDrive!==drive()){
      lastDrive=drive();prepareRaster(lastDrive?faces.concat(lastDrive):faces);
    }
    const screen=rasterVertices.map(([x,y,z])=>{
      const side=y*cr-z*sr,up=y*sr+z*cr,forward=x*ct-up*st,high=x*st+up*ct;
      const f=forward*ca+side*sa;
      return [resolution/2+scale*(-forward*sa+side*ca),resolution/2-scale*(f*se+high*ce),-f*ce+high*se];
    });
    const data=pixels.data;data.fill(0);depth.fill(-Infinity);
    for(const [i,j,k,rgb,paint] of rasterTriangles){
      const [a,b,c]=[screen[i],screen[j],screen[k]];
      const ax=b[0]-a[0],ay=b[1]-a[1],bx=c[0]-a[0],by=c[1]-a[1],area=ax*by-ay*bx;
      if(Math.abs(area)<.04)continue;
      const v=rasterVertices[i],u=rasterVertices[j],w=rasterVertices[k];
      const ex=u[0]-v[0],ey=u[1]-v[1],ez=u[2]-v[2],fx=w[0]-v[0],fy=w[1]-v[1],fz=w[2]-v[2];
      const nx=ey*fz-ez*fy,ny=ez*fx-ex*fz,nz=ex*fy-ey*fx,n=Math.hypot(nx,ny,nz)||1;
      const shade=.62+.43*Math.max(0,(-.44*nx-.43*ny+.79*nz)/n)+.12*Math.abs(nz/n);
      const xmin=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),xmax=Math.min(resolution-1,Math.ceil(Math.max(a[0],b[0],c[0])));
      const ymin=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),ymax=Math.min(resolution-1,Math.ceil(Math.max(a[1],b[1],c[1])));
      for(let y=ymin;y<=ymax;y++)for(let x=xmin;x<=xmax;x++){
        const dx=x+.5-a[0],dy=y+.5-a[1],s=(dx*by-dy*bx)/area,t=(ax*dy-ay*dx)/area;
        if(s<0||t<0||s+t>1)continue;
        const idx=y*resolution+x,z=a[2]+s*(b[2]-a[2])+t*(c[2]-a[2]);if(z<=depth[idx])continue;
        depth[idx]=z;
        const lx=v[0]+ex*s+fx*t,ly=v[1]+ey*s+fy*t,lz=v[2]+ez*s+fz*t;
        const tx=Math.min(paintWidth-1,Math.max(0,Math.round((.5+lx/104)*paintWidth)));
        const ty=Math.min(paintHeight-1,Math.max(0,Math.round((.5+Math.atan2(lz,ly)/(2*Math.PI))*paintHeight)));
        const uv=(ty*paintWidth+tx)*4,tex=paint&&(faces!==model||rgb===ivory);
        const grain=1+.035*Math.sin(lx*14+ly*17+lz*27),light=shade*grain;
        for(let channel=0;channel<3;channel++)data[idx*4+channel]=(tex?paintData[uv+channel]:rgb[channel])*light;
        data[idx*4+3]=255;
      }
    }
    ctx.putImageData(pixels,0,0);return canvas;
  }
  return {render,preview,draw,actuate,setCraft,setFitting,setWeapon,moveAntenna,get engines(){return engines()},get profile(){return profile()},
    get overhead(){return fleetActive&&profile()?{craft,maxFit,extension}:null},
    get fitting(){return fitting},get weapon(){return weapon},get mesh(){return upload(hull())},width:120};
})();
