// Scene textures and the bundled ship sprite work offline.
const Art = (() => {
  let seed = 61027;
  const random = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const layer = (w,h) => Object.assign(document.createElement('canvas'),{width:w,height:h});
  const sky=layer(1200,760), planet=layer(384,384), ground=layer(1000,600);
  const skyCtx=sky.getContext('2d'), groundCtx=ground.getContext('2d');
  const grid=Float32Array.from({length:65536},random);
  function noise(x,y){
    const i=Math.floor(x),j=Math.floor(y),at=(a,b)=>grid[(b&255)*256+(a&255)];
    let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);
    return (at(i,j)*(1-u)+at(i+1,j)*u)*(1-v)+(at(i,j+1)*(1-u)+at(i+1,j+1)*u)*v;
  }
  function mist(x,y){return noise(x,y)*.53+noise(2*x,2*y)*.26+noise(4*x,4*y)*.13+noise(9*x,9*y)*.08}
  function texture(canvas,fn){
    const c=canvas.getContext('2d'),im=c.createImageData(canvas.width,canvas.height);
    for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
      const rgb=fn(x,y),k=(y*canvas.width+x)*4;
      if(rgb){im.data[k]=rgb[0];im.data[k+1]=rgb[1];im.data[k+2]=rgb[2];im.data[k+3]=255}
    }
    c.putImageData(im,0,0);
  }
  texture(sky,(x,y)=>{
    const f=mist(x/190+10,y/130+30),band=(y-520+x*.28+80*(f-.5))/150;
    const cloud=Math.max(0,f-.21)*Math.exp(-band*band);
    return [9+cloud*65+f*6,12+cloud*39+f*4,25+cloud*85+f*9];
  });
  for(let i=0;i<1650;i++){
    const x=random()*1200,y=random()*760,r=random(),a=.15+r*.72;
    skyCtx.fillStyle='rgba(214,222,249,'+a+')';skyCtx.fillRect(x,y,r>.97?2:1,r>.97?2:1);
    if(r>.993){skyCtx.fillStyle='#d9d8ff44';skyCtx.fillRect(x-3,y,8,1);skyCtx.fillRect(x,y-3,1,8)}
  }
  texture(planet,(px,py)=>{
    const x=(px-192)/190,y=(py-192)/190,d=x*x+y*y;if(d>1)return;
    const z=Math.sqrt(1-d),lon=Math.atan2(x,z)*9+27,lat=Math.asin(y)*9+21;
    const f=mist(lon,lat),ridge=mist(lon+4*f,lat*2+3*f),bands=Math.sin(lat*1.7+f*8+ridge*3);
    const rock=22*bands+46*(ridge-.5)+19*(noise(lon*18,lat*18)-.5);
    const light=Math.max(0,-x*.79-y*.45+z*.34),edge=Math.pow(1-z,3)*Math.max(0,light);
    return [31+(176+rock)*light+55*edge,28+(91+rock)*light+52*edge,45+(51+rock*.8)*light+53*edge];
  });
  texture(ground,(x,y)=>{
    const n=mist(x/105+50,y/90+30),fine=noise(x*.65,y*.65),ridge=Math.sin(19*n+y*.012);
    return [66+58*n+9*ridge+fine*6,49+33*n+6*ridge,53+30*n+3*ridge];
  });
  for(let i=0;i<550;i++){
    const x=random()*1000,y=random()*600,r=1+random()**3*8;
    groundCtx.fillStyle='#2f253b77';groundCtx.beginPath();groundCtx.ellipse(x+2,y+2,r*1.4,r*.65,.2,0,Math.PI*2);groundCtx.fill();
    groundCtx.fillStyle=random()>.5?'#916c66':'#795d60';groundCtx.beginPath();groundCtx.moveTo(x-r,y);groundCtx.lineTo(x-r*.4,y-r);groundCtx.lineTo(x+r*.65,y-r*.8);groundCtx.lineTo(x+r,y+r*.2);groundCtx.closePath();groundCtx.fill();
  }
  function poly(c,points,color){
    c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();
  }
  const hull = new Image();
  hull.src = 'expedition-ship.png';
  function exhaust(c,x,y,length,radius,t){
    const reach=length*(1+.065*Math.sin(t*37+y));
    c.save();
    c.translate(x,y);
    c.scale(reach,radius);
    const glow=c.createRadialGradient(0,0,0,0,0,1);
    glow.addColorStop(0,'#eaffff');glow.addColorStop(.22,'#a2eeeae8');
    glow.addColorStop(.55,'#53c7dd75');glow.addColorStop(1,'#3487dd00');
    c.fillStyle=glow;c.fillRect(-1,-1,1.06,2);c.restore();
  }
  // Reuse the actual ship silhouette, including its current deployed modules.
  let dodgeMask;
  function dodgeLight(c,image,width,height,dodge,angle,front){
    if(!dodgeMask){
      dodgeMask=document.createElement('canvas');
      dodgeMask.width=dodgeMask.height=256;
    }
    const u=dodge.age/.7,fade=(1-u)**1.6;
    const m=dodgeMask.getContext('2d');
    m.globalCompositeOperation='copy';m.drawImage(image,0,0,256,256);
    m.globalCompositeOperation='source-in';
    c.save();c.globalCompositeOperation='lighter';
    if(!front){
      m.fillStyle='#29ffe6';m.fillRect(0,0,256,256);
      const yaw=dodge.dir-angle,dx=Math.cos(yaw),dy=Math.sin(yaw);
      for(const sign of [-1,1])for(let i=1;i<=3;i++){
        const d=(1-(1-u)**4)*i*24+5;
        c.globalAlpha=fade*(.48-i*.09);
        c.drawImage(dodgeMask,-dx*d-sign*dy*d*.46-width/2,-dy*d+sign*dx*d*.46-height/2,width,height);
      }
      c.rotate(yaw);
      for(let i=0;i<16;i++){
        const side=i%2?1:-1,y=side*(19+(i*13%33)),x=34-u*(60+i*6);
        c.globalAlpha=fade*.9;c.fillStyle=i%3?'#54ffdc':'#efffff';
        c.beginPath();c.moveTo(x,y);c.lineTo(x-22-i*2,y+side*5);
        c.lineTo(x-6,y+side*2);c.fill();
      }
    }else{
      const x=-60+420*Math.min(1,u*1.55),g=m.createLinearGradient(x-68,0,x+68,0);
      g.addColorStop(0,'#00ffe000');g.addColorStop(.43,'#1debe1');
      g.addColorStop(.55,'#ffffff');g.addColorStop(1,'#00ffe000');
      m.fillStyle=g;m.fillRect(0,0,256,256);
      c.globalAlpha=Math.min(1,fade*2);
      c.drawImage(dodgeMask,-width/2,-height/2,width,height);
    }
    c.restore();
  }
  function ship(c,x,y,angle,thrust,t,size=1,turn=0,strafe=0,pitch=0,bank=0,dodge=null){
    const replacement=ExpeditionVessel.profile||WorldAssets.get('ship','hull')||ExpeditionVessel.fitting||ExpeditionVessel.weapon;
    c.save();c.translate(x,y);c.rotate(angle);c.scale(size*(replacement?1:Math.cos(pitch)),size*(replacement?1:Math.cos(bank)));
    const craft=ExpeditionVessel.overhead;
    if(craft&&BrokerArt.ship(c,craft,t,thrust,turn,strafe,pitch,bank,dodge,angle,dodgeLight)){
      c.restore();return;
    }
    if(replacement||hull.complete && hull.naturalWidth){
      const width=replacement?104:92,height=replacement?width:width*hull.naturalHeight/hull.naturalWidth;
      if(thrust>0)for(const [px,py,pz,r] of ExpeditionVessel.engines){
        const ox=px*104/120,oy=(py*Math.cos(bank)-pz*Math.sin(bank))*104/120;
        exhaust(c,ox,oy,32*thrust,r*(thrust>3?2.2:1.28),t);
        if(thrust>3){
          c.save();c.translate(ox,oy);c.globalCompositeOperation='lighter';
          const len=88+8*Math.sin(t*48);
          poly(c,[[0,-3],[-len*.4,-2],[-len,0],[-len*.4,2],[0,3]],'#c8edffbf');c.restore();
        }
      }
      if(thrust<0)for(const side of [-1,1])exhaust(c,-15,side*14.8,-14,2.7,t);
      if(Math.abs(turn)>.12){
        const side=Math.sign(turn);
        for(const [jx,jy,sign] of [[26,-side*8,side],[-32,side*21,-side]]){
          c.save();c.translate(jx,jy);c.rotate(sign*Math.PI/2);exhaust(c,0,0,7+3*Math.abs(turn),2.2,t);c.restore();
        }
      }
      if(Math.abs(strafe)>.12){
        const side=Math.sign(strafe);
        for(const x of [-25,18]){
          c.save();c.translate(x,-side*(x<0?20:9));c.rotate(side*Math.PI/2);
          exhaust(c,0,0,21*Math.abs(strafe),3,t);c.restore();
        }
      }
      c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
      const image=replacement?ExpeditionVessel.render(-Math.PI/2,Math.PI/2,pitch,bank,256):hull;
      if(dodge?.age<.7)dodgeLight(c,image,width,height,dodge,angle,false);
      c.drawImage(image,-width/2,-height/2,width,height);
      if(dodge?.age<.7)dodgeLight(c,image,width,height,dodge,angle,true);
      c.restore();return;
    }
    for(const side of [-1,1]){
      c.save();c.scale(1,side);
      if(thrust>0)exhaust(c,-18,12,20,3,t);
      poly(c,[[-18,6],[-22,18],[-10,17],[4,10],[12,4]],'#7f929c');
      poly(c,[[-18,7],[-18,15],[-11,14],[5,6]],'#d7d3c5');
      poly(c,[[-21,9],[-20,15],[-14,15],[-11,9]],'#b97557');
      poly(c,[[-15,0],[-13,7],[3,9],[23,2],[27,0]],'#eee7d7');
      poly(c,[[-12,4],[-9,6],[4,7],[13,4]],'#9ba9ae');
      c.restore();
    }
    poly(c,[[2,-4],[12,-3],[17,0],[10,3],[2,4]],'#426977');poly(c,[[4,-3],[11,-2],[14,0],[4,0]],'#8ee1dc');
    c.fillStyle='#b5664b';c.fillRect(-9,-3,7,6);c.restore();
  }
  function marker(c,x,y,r,color,label,t){
    c.save();c.strokeStyle=color;c.lineWidth=1.6;
    for(let i=0;i<4;i++){c.beginPath();c.arc(x,y,r+Math.sin(t*2)*1.5,i*Math.PI/2+.12,i*Math.PI/2+.72);c.stroke()}
    c.font='600 15px "Malgun Gothic",sans-serif';c.textAlign='center';c.fillStyle='#0c111bd9';
    const w=c.measureText(label).width+16;c.fillRect(x-w/2,y+r+7,w,22);c.fillStyle=color;c.fillText(label,x,y+r+23);c.restore();
  }
  // A nearer star layer moves faster than the distant cloud bank.
  const nearStars=layer(1000,600),starCtx=nearStars.getContext('2d');
  for(let i=0;i<125;i++){
    const radius=.45+random()*1.25;
    starCtx.fillStyle=i%5?'#c6d6e291':'#fde2bdbc';
    starCtx.beginPath();starCtx.arc(random()*1000,random()*600,radius,0,Math.PI*2);starCtx.fill();
  }
  const dust=Array.from({length:46},()=>({x:random()*1000,y:random()*600,depth:.4+random()*.6}));
  function space(c,camera,t,ship,boostGlow,frame){
    const dx=Math.sin(camera.x/4100)*88,dy=Math.sin(camera.y/3800)*62;
    const cover=Math.max((frame.width+200)/1200,(frame.height+160)/760);
    if(!BrokerArt.sky(c,camera,frame))c.drawImage(sky,500+dx-600*cover,300+dy-380*cover,1200*cover,760*cover);
    const ox=((-camera.x*.68%1000)+1000)%1000,oy=((-camera.y*.68%600)+600)%600;
    const startX=ox+1000*Math.floor((frame.left-ox)/1000),startY=oy+600*Math.floor((frame.top-oy)/600);
    c.save();c.globalAlpha*=.56;
    for(let x=startX;x<frame.left+frame.width;x+=1000)
      for(let y=startY;y<frame.top+frame.height;y+=600)c.drawImage(nearStars,x,y);
    c.restore();c.save();
    for(const mote of dust){
      const z=mote.depth;
      const x=frame.left+((mote.x*frame.width/1000+(t*13-camera.x)*z)%frame.width+frame.width)%frame.width;
      const y=frame.top+((mote.y*frame.height/600+(t*5-camera.y)*z)%frame.height+frame.height)%frame.height;
      c.strokeStyle='rgba(186,217,228,'+(.16+z*.28+boostGlow*.3)+')';c.lineWidth=z*1.6;
      const streak=z*(.026+.11*boostGlow);
      c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(x+(ship.vx-13)*streak,y+(ship.vy-5)*streak);c.stroke();
    }
    c.restore();
  }
  function destination(c,approach,t,located){
    const x=approach.x+78,y=approach.y-85,r=115;
    const halo=c.createRadialGradient(x,y,r-4,x,y,r+33);halo.addColorStop(0,'#efab7d55');halo.addColorStop(.32,'#b5786021');halo.addColorStop(1,'#b5786000');
    c.fillStyle=halo;c.fillRect(x-r-35,y-r-35,2*r+70,2*r+70);
    c.drawImage(planet,x-r,y-r,r*2,r*2);
    c.save();c.strokeStyle='#d7b39232';c.setLineDash([3,8]);c.beginPath();c.ellipse(x,y,190,116,-.41,0,Math.PI*2);c.stroke();c.restore();
    if(located)marker(c,approach.x,approach.y,28,'#a6e6d8','착륙 접근점',t);
  }
  function surface(c){c.drawImage(ground,0,0)}
  function wreck(c,x,y){
    c.save();c.translate(x,y);c.rotate(-.38);
    for(const s of [-1,1]){c.fillStyle='#b28e76';c.fillRect(-3,0,6,s*26);c.fillStyle='#484a69';c.fillRect(-17,s*26-5,34,10);c.strokeStyle='#a99b91';c.strokeRect(-17,s*26-5,34,10)}
    poly(c,[[-12,-8],[7,-10],[15,1],[8,10],[-11,6]],'#c0ac92');c.fillStyle='#676371';c.fillRect(-7,-4,10,8);c.restore();
  }
  function ore(c,x,y){for(const [dx,dy,s] of [[-8,2,9],[4,-4,14],[13,9,6]]){poly(c,[[x+dx-s,y+dy],[x+dx-2,y+dy-s],[x+dx+s,y+dy-3],[x+dx+4,y+dy+6]],'#86acaa');poly(c,[[x+dx-2,y+dy-s],[x+dx+s,y+dy-3],[x+dx+1,y+dy]],'#c1e2cd')}}
  // Bake the fractured faces once; each rotating rock shares a sprite.
  const rockSprites=Array.from({length:24},(_,index)=>{
    const family=Math.floor(index/8),sprite=layer(112,112),c=sprite.getContext('2d'),n=[11,8,7][family];
    c.translate(56,56);
    const rim=[],ridge=[];
    for(let j=0;j<n;j++){
      const a=(j+random()*.32)*2*Math.PI/n,r=40+random()*13;
      const height=[.92,.65,.79][family];
      rim.push([Math.cos(a)*r,Math.sin(a)*r*height]);
      ridge.push([Math.cos(a+.16)*r*.58-4,Math.sin(a+.16)*r*.58*height-6]);
    }
    function face(points){
      const [x,y]=points.reduce(([a,b],[u,v])=>[a+u/3,b+v/3],[0,0]);
      const l=Math.max(18,Math.min(64,45-x*.3-y*.36+random()*17-8));
      const shade=['hsl(22 24% '+l+'%)','hsl(252 18% '+l+'%)','hsl(192 59% '+(l+19)+'%)'][family];
      poly(c,points,shade);c.lineWidth=1;c.strokeStyle=shade;c.stroke();
    }
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      face([rim[i],rim[j],ridge[i]]);face([ridge[i],rim[j],ridge[j]]);
      face([ridge[i],ridge[j],[-8,1]]);
    }
    c.save();c.beginPath();rim.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip();
    for(let i=0;i<600;i++){
      c.fillStyle=i%3?'#18152138':'#e1cbb854';c.fillRect(random()*110-55,random()*110-55,random()*2+.5,1);
    }
    for(let i=0;i<7;i++){
      const x=random()*66-33,y=random()*44-22;
      if(family===0){c.fillStyle='#bd8966';c.beginPath();c.ellipse(x,y,4+random()*6,2,-.5,0,Math.PI*2);c.fill()}
      if(family===1){poly(c,[[x-7,y+6],[x-2,y-13],[x+4,y-17],[x+6,y-4],[x,y+9]],'#afa7c5');}
      if(family===2){c.strokeStyle='#dbfcffbb';c.beginPath();c.moveTo(x-12,y+8);c.lineTo(x,y);c.lineTo(x+2,y-7);c.stroke()}
    }
    c.restore();return sprite;
  });
  for(const satellite of [true,false]){
    const sprite=layer(112,112),c=sprite.getContext('2d');c.translate(56,56);
    if(satellite){
      c.fillStyle='#ceb48b';c.fillRect(-43,-3,80,6);
      for(const x of [-49,16]){
        c.fillStyle='#7387a9';c.fillRect(x,-15,31,32);c.fillStyle='#243b6d';c.fillRect(x+2,-13,27,28);
        c.strokeStyle='#779ed2';c.lineWidth=1;
        for(let i=0;i<3;i++){c.strokeRect(x+2+i*9,-13,9,14);c.strokeRect(x+2+i*9,1,9,14)}
      }
      poly(c,[[-15,-13],[0,-21],[14,-9],[11,15],[-10,19]],'#d8ae67');
      c.fillStyle='#5b554e';c.fillRect(-6,-9,12,18);c.strokeStyle='#e1ddc3';c.beginPath();c.moveTo(1,-16);c.lineTo(6,-42);c.stroke();
    }else{
      poly(c,[[-48,-16],[-22,-30],[12,-25],[44,-16],[23,-3],[38,9],[8,24],[-11,15],[-23,20]],'#adb7ba');
      poly(c,[[-42,-12],[-20,-25],[10,-19],[2,-6],[-25,3]],'#657882');
      poly(c,[[-21,-25],[-11,-23],[-26,4],[-35,0]],'#d88d59');
      c.strokeStyle='#d1bd88';c.lineWidth=2;c.beginPath();c.moveTo(20,8);c.quadraticCurveTo(37,31,45,20);c.stroke();
    }
    rockSprites.push(sprite);
  }
  // Atlas coordinates follow the visible outlines, not equal-width cells.
  // Keep the procedural sprites available during loading and for the 3D LODs.
  const fleet=[],salvage=[],scrap=[];
  function sprites(atlas,rects,ships=0){
    return rects.map(([x,y,w,h],id)=>{
      const tile=layer(320,320),c=tile.getContext('2d');
      c.translate(160,160);
      if(id<ships)c.rotate(Math.PI/2);
      const fit=Math.min(1,308/Math.max(w,h));
      c.scale(fit,fit);
      c.drawImage(atlas,x,y,w,h,-w/2,-h/2,w,h);
      // Downsample once so the thin armor seams don't flicker during rotation.
      const levels=[tile];
      for(const size of [160,80,40]){
        const small=layer(size,size);
        small.getContext('2d').drawImage(levels.at(-1),0,0,size,size);
        levels.push(small);
      }
      return levels;
    });
  }
  const atlas=new Image(),wreckage=new Image();
  atlas.onload=()=>{
    const tiles=sprites(atlas,[
      [30,8,291,298],[350,14,264,292],[630,11,309,295],[945,0,309,307],
      [2,315,310,301],[317,315,304,301],[623,313,315,309],[942,313,310,306],
      [3,624,303,310],[308,625,316,309],[625,625,316,310],[942,623,311,310],
      [2,939,307,310],[311,939,311,310],[624,958,314,255],[941,940,313,302]
    ],4);
    fleet.push(...tiles.slice(0,4));
    // Preserve the eight texture indices per mineral in existing saves.
    for(let i=0;i<24;i++)salvage.push(tiles[i<16?4+4*(i>>3)+(i%4):12+i%2]);
    salvage.push(tiles[14],tiles[15]);
  };
  wreckage.onload=()=>scrap.push(...sprites(wreckage,[
    [8,50,400,314],[425,10,399,370],[852,22,402,343],
    [4,420,402,377],[423,430,400,355],[844,428,406,361],
    [6,827,383,392],[416,830,407,390],[850,827,404,403]
  ]));
  atlas.src='assets/orbit/slo-fleet.png';
  wreckage.src='assets/orbit/slo-scrap.png';
  function tileAt(levels,pixels){
    return levels[pixels<=36?3:pixels<=72?2:pixels<=144?1:0];
  }
  function debrisSprite(index,diameter,variant=0){
    const extra=variant&&scrap[(index===24?0:3)+variant-1];
    const levels=extra||salvage[index];
    return levels?tileAt(levels,diameter):rockSprites[index];
  }
  return {sky,planet,space,destination,surface,ship,marker,wreck,ore,poly,rockSprites,
    debrisSprite,enemySprite:(id,diameter)=>fleet[id]&&tileAt(fleet[id],diameter)};
})();
