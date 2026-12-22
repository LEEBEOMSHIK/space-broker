// Dorsal views only. Atlas bounds and hardpoints are separate for each refit.
const BrokerArt=(()=>{
  const nebula=new Image();
  nebula.src='assets/orbit/slo-nebula.png';
  const stock={},refits={};
  // [left,top,right,bottom, in-game span, nozzles [aft,side,width], optional silhouette clip]
  // Ports use a 100-unit local space with the bow facing +X.
  const base={
    A:[58,0,308,359,99,[[-32,-8,3],[-32,8,3],[-35,0,3]]],
    B:[359,5,726,345,98,[[-39,-17,4],[-39,17,4],[-44,0,3]]],
    C:[780,0,1031,356,100,[[-45,-22,6],[-45,22,6]]],
    D:[1119,0,1415,357,108,[[-46,-18,7],[-46,18,7]]],
    F:[50,361,312,721,98,[[-19,-15,3],[-19,15,3]]],
    G:[332,370,754,701,108,[[-10,-21,3],[-10,21,3],[-17,-12,3],[-17,12,3]]],
    H:[795,359,1009,722,106,[[-46,-14,4],[-30,20,4]]],
    I:[1115,365,1418,705,87,[[-44,0,6],[-25,-32,4],[-25,32,4]]],
    J:[0,724,357,1086,103,[[-37,0,3]]],
    K:[429,723,657,1077,101,[[-45,0,6]]],
    L:[710,722,1101,1084,101,[[-26,-10,3],[-26,10,3]]]
  };
  const max={
    A:[8,0,352,361,107,[[-31,-15,4],[-31,15,4],[-37,0,3]],[[8,0],[352,0],[352,361],[263,361],[178,328],[115,361],[8,361]]],
    B:[356,5,731,345,109,[[-35,-20,6],[-35,20,6]]],
    C:[736,0,1079,343,108,[[-41,-20,5],[-41,20,5]]],
    D:[1086,0,1448,340,116,[[-39,-16,6],[-39,16,6]]],
    F:[24,338,329,704,106,[[-20,-14,3],[-20,14,3]],[[24,406],[179,333],[329,402],[329,704],[24,704]]],
    G:[330,349,758,691,118,[[-9,-20,3],[-9,20,3],[-21,-13,3],[-21,13,3]],[[330,349],[734,349],[734,550],[758,585],[758,691],[330,691]]],
    H:[741,349,1078,704,111,[[-43,-25,5],[-43,25,5],[-34,0,3]],[[741,349],[1078,349],[1078,704],[741,704],[741,603],[763,586],[741,541]]],
    I:[1086,340,1448,698,99,[[-44,0,6],[-21,-25,5],[-21,25,5]]],
    J:[0,705,360,1074,113,[[-37,0,3]]],
    K:[360,693,728,1077,105,[[-39,0,6],[-31,-13,3],[-31,13,3]],[[360,693],[668,693],[694,923],[728,990],[728,1077],[360,1077]]],
    L:[696,704,1118,1077,112,[[-25,-9,4],[-25,9,4]],[[696,704],[1118,704],[1118,1077],[727,1077],[737,957],[696,904]]]
  };
  function load(file,bounds,cache){
    const atlas=new Image();
    const ready=new Promise(resolve=>{
      atlas.addEventListener('load',resolve,{once:true});
      atlas.addEventListener('error',resolve,{once:true});
    });
    atlas.onload=()=>{
      for(const [id,[x,y,x2,y2,span,ports,mask]] of Object.entries(bounds)){
        const w=x2-x,h=y2-y,scale=380/Math.max(w,h);
        const tile=document.createElement('canvas');
        tile.width=tile.height=384;
        const c=tile.getContext('2d');
        c.translate(192,192);c.rotate(Math.PI/2);c.scale(scale,scale);c.translate(-x-w/2,-y-h/2);
        if(mask){c.beginPath();for(const pt of mask)c.lineTo(...pt);c.closePath();c.clip()}
        c.drawImage(atlas,x,y,w,h,x,y,w,h);
        const small=document.createElement('canvas');
        small.width=small.height=192;
        small.getContext('2d').drawImage(tile,0,0,192,192);
        cache[id]={atlas,tile,small,span,ports,mask:HullContact.mask(small.getContext('2d').getImageData(0,0,192,192))};
      }
    };
    atlas.src='assets/orbit/'+file+'.png';
    return ready;
  }
  const stockReady=load('broker-hulls',base,stock);
  const refitsReady=load('broker-refits',max,refits);
  // Menus draw once, sometimes before the atlas has decoded. Keep their
  // existing preview on a load failure and redraw only the requested hull.
  function preview(canvas,id,maxFit,size){
    (maxFit?refitsReady:stockReady).then(()=>{
      const art=(maxFit?refits:stock)[id];
      if(!art||!canvas.isConnected)return;
      const c=canvas.getContext('2d'),{width,height}=canvas;
      c.clearRect(0,0,width,height);
      c.drawImage(size>192?art.tile:art.small,(width-size)/2,(height-size)/2,size,size);
    });
  }
  function sky(c,camera,frame){
    if(!nebula.naturalWidth)return false;
    const w=frame.width,h=frame.height;
    const k=Math.max(w/nebula.width,h/nebula.height)*1.08;
    const u=nebula.width*k-w,v=nebula.height*k-h;
    const x=.5+.44*Math.tanh((camera.x-2950)/4700);
    const y=.5+.45*Math.tanh(camera.y/1700);
    c.drawImage(nebula,frame.left-u*x,frame.top-v*y,w+u,h+v);
    return true;
  }
  const dyes={A:'#40ceff',B:'#63ffea',C:'#47bdff',D:'#ff9849',F:'#ba71ff',G:'#ff842c',
    H:'#44fff1',I:'#66dfff',J:'#ffae69',K:'#ff5538',L:'#4bffbe'};
  function glow(c,x,y,r,color,power){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'#ffffff');g.addColorStop(.24,color);g.addColorStop(1,color+'00');
    c.save();c.globalAlpha*=power;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
  }
  function plume(c,x,y,width,throttle,color,t){
    const burn=Math.max(0,throttle),boost=burn>3;
    const length=(6+burn*20)*(1+.065*Math.sin(t*36+y));
    c.save();c.translate(x,y);c.scale(length,width*(boost?2.15:1.6));
    const fire=c.createRadialGradient(0,0,0,0,0,1);
    fire.addColorStop(0,'#fff');fire.addColorStop(.17,color);fire.addColorStop(.54,color+'88');fire.addColorStop(1,color+'00');
    c.fillStyle=fire;c.fillRect(-1,-1,1,2);
    c.beginPath();c.moveTo(.01,-.32);c.lineTo(-.58,0);c.lineTo(.01,.32);c.closePath();
    c.fillStyle='#eaffffce';c.fill();c.restore();
  }
  // A pair of rigid vanes deploy behind the hull. The hinge responds to the
  // same module extension and weapon timing as the 3D fittings.
  const hinges={A:[-9,9,32,.38],B:[-12,23,32,2.5],C:[-12,25,21,1.4],D:[18,23,28,2.8],
    G:[-5,21,24,.8],H:[-3,8,17,1.8],J:[0,5,43,.85],K:[-14,8,30,.6],L:[13,7,36,1.1]};
  function vanes(c,id,amount,color){
    for(const side of [-1,1]){
      const vertices=HullContact.vane(hinges[id],amount,side);
      c.save();
      const metal=c.createLinearGradient(...vertices[0],...vertices[3]);
      for(const [at,tone] of [[0,'#445464'],[.3,'#d5c6ac'],[.5,'#908479'],[.7,'#302c36'],[1,color]])metal.addColorStop(at,tone);
      c.fillStyle=metal;c.beginPath();for(const v of vertices)c.lineTo(...v);c.closePath();c.fill();
      c.strokeStyle=color;c.lineWidth=1;c.beginPath();c.moveTo(...vertices[3]);c.lineTo(...vertices[2]);c.stroke();
      c.restore();
    }
  }
  const size=s=>1.15*(s?.hullScale??(s?.mode==='combat'?.75:1));
  function contact(b,p){
    if(!b?.sortie?.overhead||!b.craft)return null;
    const state=ExpeditionVessel.overhead;
    if(!state||state.craft!==b.craft)return null;
    const art=(state.maxFit?refits:stock)[state.craft];
    if(!art?.mask.length)return null;
    return HullContact.shape(art.mask,art.span*size(b.sortie),hinges[state.craft],state.extension,p);
  }
  function ship(c,state,t,thrust,turn,strafe,pitch,bank,dodge,angle,dodgeLight){
    const {craft:id,maxFit,extension:f}=state,art=(maxFit?refits:stock)[id];
    if(!art)return false;
    const {span,ports,tile,small}=art,color=dyes[id],m=c.getTransform();
    const image=span*Math.hypot(m.a,m.b)>190?tile:small;
    c.save();
    c.scale(...HullContact.axes(span,pitch,bank));
    if(dodge?.age<.7)dodgeLight(c,image,100,100,dodge,angle,false);
    if(hinges[id]&&f>.01)vanes(c,id,f,color);
    c.save();c.globalCompositeOperation='lighter';
    for(const [x,y,w] of ports)plume(c,x,y,w,Math.max(.045,thrust*(1+Math.sign(y)*turn*.06)),color,t);
    if(thrust<0){
      c.save();c.scale(-1,1);
      for(const side of [-1,1])plume(c,-18,side*9,2,-thrust*.65,color,t+side);
      c.restore();
    }
    c.restore();
    c.drawImage(image,-50,-50,100,100);
    c.save();c.globalCompositeOperation='lighter';
    for(const [x,y,w] of ports)glow(c,x,y,w*1.65,color,thrust>0?.9:.46);
    const core=id==='B'?-18:id==='H'?29:0;
    if(f>.02&&'BFIHL'.includes(id)){
      const r=id==='I'?41:id==='F'?18:11;
      c.save();c.translate(core,id==='H'&&!maxFit?18:0);c.rotate(t*1.7);
      c.globalAlpha*=f;c.strokeStyle=color;c.lineWidth=1.2;
      for(let i=0;i<3;i++){c.rotate(2*Math.PI/3);c.beginPath();c.arc(0,0,r,0,1.31);c.stroke();glow(c,r,0,4,color,.9)}
      glow(c,0,0,13,color,.66);c.restore();
    }
    if(Math.abs(turn)+Math.abs(strafe)>.12){
      for(const side of [-1,1]){
        const force=turn*.28*side+strafe;
        if(Math.abs(force)<.08)continue;
        c.save();c.translate(side*15,Math.sign(force)*10);c.rotate(-Math.sign(force)*Math.PI/2);
        plume(c,0,0,1.65,Math.abs(force)*.53,color,t);c.restore();
      }
    }
    c.restore();
    if(dodge?.age<.7)dodgeLight(c,image,100,100,dodge,angle,true);
    c.restore();return true;
  }
  // The selection illustrations have their own nozzles. These coordinates
  // are in the source image, independent of combat span and contact masks.
  const jets={
    A:[[482,1065,41],[603,1065,41]],B:[[540,962,63],[855,962,63],[700,1066,35]],
    C:[[238,1374,110],[848,1374,110]],D:[[378,1202,109],[798,1202,109]],
    F:[[446,741,38],[806,741,38]],G:[[484,682,43],[964,682,43],[590,736,35],[858,736,35]],
    H:[[315,1296,45],[420,1296,45],[732,1119,57]],
    I:[[164,982,67],[571,1273,92],[985,982,67]],J:[[627,1143,40]],
    K:[[542,1372,94]],L:[[532,870,34],[914,870,34]]
  };
  const originals=new Map();
  function original(id){
    if(!originals.has(id)){
      const im=new Image();
      im.src='assets/orbit/portraits/'+id+'.png';
      originals.set(id,im.decode().then(()=>im).catch(()=>null));
    }
    return originals.get(id);
  }
  function thumbnail(canvas,id,size){
    original(id).then(im=>{
      if(!im)return preview(canvas,id,false,size);
      if(!canvas.isConnected)return;
      const c=canvas.getContext('2d'),k=size/Math.max(im.width,im.height);
      c.save();c.translate(canvas.width/2,canvas.height/2);c.rotate(Math.PI/2);
      c.imageSmoothingQuality='high';
      c.drawImage(im,-im.width*k/2,-im.height*k/2,im.width*k,im.height*k);c.restore();
    });
  }
  function displayHull(id,angle,layer){
    const w=layer.width,h=layer.height,k=100/Math.max(w,h);
    // Sample the outline for framing only. Paint directly from the original.
    const probe=document.createElement('canvas');
    probe.width=probe.height=256;
    const ctx=probe.getContext('2d');
    ctx.drawImage(layer,0,0,256,256);
    const rgba=ctx.getImageData(0,0,256,256).data;
    const c=Math.cos(angle),s=Math.sin(angle);
    let l=0,r=0,b=0,t=0;
    for(let i=0;i<256*256;i++){
      if(rgba[4*i+3]<128)continue;
      const u=(127.5-(i>>8))*h*k/256,v=((i&255)-127.5)*w*k/256;
      const x=c*u-s*v,y=s*u+c*v;
      l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
    }
    const ports=jets[id].map(([x,y,d])=>[(h/2-y)*k,(x-w/2)*k,d*k]);
    return {layer,l,r,t,b,width:w*k,height:h*k,ports};
  }
  function showcase(canvas,id,animated=true){
    const c=canvas.getContext('2d'),color=dyes[id],{width:w,height:h}=canvas;
    const angle='AGHK'.includes(id)?-.38:-.25;
    let frame,stop=false,view;
    function paint(ms){
      if(stop||!canvas.isConnected)return;
      const time=animated?ms*.001:0,{layer,l,r,t,b}=view;
      const scale=Math.min(w*.68/(r-l),h*.76/(b-t));
      c.clearRect(0,0,w,h);
      c.save();c.translate(w*.521-scale*(l+r)/2,h*.47-scale*(b+t)/2+Math.sin(time)*h/150);
      c.rotate(angle+.018*Math.sin(.65*time));c.scale(scale,scale);
      c.save();c.globalCompositeOperation='lighter';
      for(const [x,y,width] of view.ports){
        c.save();c.translate(x,y);
        const reach=33+width+Math.sin(time*7+y)*1.6;
        const trail=c.createLinearGradient(-reach,0,0,0);
        trail.addColorStop(0,color+'00');trail.addColorStop(.55,color+'33');trail.addColorStop(.8,color+'be');trail.addColorStop(1,'#f5ffff');
        c.fillStyle=trail;
        for(let k=1;k<=3;k++){
          const radius=width*k*.32;
          c.globalAlpha=1/(k*k);c.beginPath();c.moveTo(0,-radius);
          c.quadraticCurveTo(-reach*.21,0,-reach,0);
          c.quadraticCurveTo(-reach*.21,0,0,radius);c.fill();
        }
        c.globalAlpha=.86;c.fillRect(-reach,0,reach,.21);
        for(let n=0;n<13;n++){
          const f=(n*.237+time*.87)%1;
          c.globalAlpha=(1-f)*.72;c.fillRect(-reach*f,Math.sin(n*7+y)*width*(.43+f),.6+f*3,.11);
        }
        c.globalAlpha=.6;c.scale(1,.62);glow(c,-width,0,width*2.8,color,.75);c.restore();
      }
      c.restore();
      c.save();c.rotate(Math.PI/2);c.imageSmoothingQuality='high';
      c.drawImage(layer,-view.width/2,-view.height/2,view.width,view.height);c.restore();
      c.globalCompositeOperation='lighter';
      for(const [x,y,width] of view.ports){
        glow(c,x,y,width*2.15,color,.75);
        c.save();c.translate(x,y);c.rotate(-angle);c.scale(4,.13);
        glow(c,0,0,width,color,.59);c.restore();
      }
      c.restore();
      if(animated)frame=requestAnimationFrame(paint);
    }
    c.clearRect(0,0,w,h);
    original(id).then(im=>{
      if(stop)return;
      if(!im)return preview(canvas,id,false,Math.min(w,h)*.8);
      canvas.dataset.art=id+' '+im.width+'x'+im.height;
      view=displayHull(id,angle,im);paint(0);
    });
    return ()=>{stop=true;cancelAnimationFrame(frame)};
  }
  return {sky,ship,preview,thumbnail,showcase,size,contact};
})();
