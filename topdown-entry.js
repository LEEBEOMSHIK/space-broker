// Orthographic approach. All ground features and both landing cues share one local metre grid.
const TopDownEntry=(()=>{
  const soil=new Image(),maps=new Map(),patterns=new WeakMap(),tau=2*Math.PI;
  soil.src='regolith.jpg';
  const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
  const mix=(a,b,t)=>a+(b-a)*t;
  // Periodic noise sheets give the orbital view kilometre-scale ridges and
  // cloud shadows. Sample at a different scale from the local regolith.
  let satellite,clouds;
  function makeSheets(){
    const n=512,layer=()=>Object.assign(document.createElement('canvas'),{width:n,height:n});
    satellite=layer();clouds=layer();
    const base=satellite.getContext('2d'),air=clouds.getContext('2d');
    const stone=base.createImageData(n,n),vapour=air.createImageData(n,n);
    const seeds=new Float32Array(128*128);
    let state=324501;
    for(let i=0;i<seeds.length;i++){state=(Math.imul(state,1664525)+1013904223)>>>0;seeds[i]=state/4294967296}
    function noise(x,y,f){
      x=x*f/n;y=y*f/n;
      const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j),mask=f-1;
      const a=(i&mask)*128,b=((i+1)&mask)*128,k=j&mask,l=(j+1)&mask;
      return mix(mix(seeds[a+k],seeds[b+k],u),mix(seeds[a+l],seeds[b+l],u),v);
    }
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const i=4*(y*n+x),warp=noise(x,y,4),xx=x+80*warp,yy=y+55*noise(y,x,8);
      const folds=noise(xx,yy,16)*.52+noise(xx,yy,32)*.3+noise(xx,yy,64)*.18;
      const ridge=Math.pow(1-Math.abs(2*folds-1),4);
      const light=warp*.43+folds*.64+ridge*.26,shadow=noise(x,y,8);
      stone.data.set([70+light*134,52+light*84+shadow*13,47+light*58+shadow*12,255],i);
      const plume=.46*noise(y+90*warp,x,8)+.29*noise(yy,xx,16)+.15*noise(x,y,32)+.10*noise(x,y,64);
      const opacity=smooth((plume-.39)/.34);
      vapour.data.set([206+42*plume,185+58*plume,171+67*plume,opacity*220],i);
    }
    base.putImageData(stone,0,0);air.putImageData(vapour,0,0);
  }
  function sheet(c,image,period,left,top,width,height,alpha,dx=0,dy=0){
    if(alpha<.002)return;
    let textures=patterns.get(c);
    if(!textures){textures=new Map();patterns.set(c,textures)}
    if(!textures.has(image))textures.set(image,c.createPattern(image,'repeat'));
    const texture=textures.get(image);
    texture.setTransform(new DOMMatrix().translate(dx,dy).scale(period/image.width,period/image.height));
    c.globalAlpha=alpha;c.fillStyle=texture;c.fillRect(left,top,width,height);
  }
  let mapRevision=-1;
  function siteMap(village){
    if(mapRevision!==WorldAssets.revision){maps.clear();mapRevision=WorldAssets.revision}
    if(maps.has(village))return maps.get(village);
    const canvas=document.createElement('canvas');
    canvas.width=1440;canvas.height=960;
    const c=canvas.getContext('2d');
    c.setTransform(7,0,0,7,560,450);
    const pieces=PlanetSurface.overheadObjects(village);
    const z=f=>f.p.reduce((sum,p)=>sum+p[2],0)/f.p.length;
    pieces.sort((a,b)=>z(a)-z(b));
    for(const face of pieces){
      c.fillStyle='rgb('+face.color.join(',')+')';c.beginPath();
      face.p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();
    }
    maps.set(village,canvas);return canvas;
  }
  function terrain(c,w,h,p,zoom,village,alt,time){
    if(!satellite)makeSheets();
    c.save();c.translate(w/2,h/2);c.scale(zoom,zoom);c.translate(-p.x,-p.y);
    const left=p.x-w/(2*zoom),top=p.y-h/(2*zoom),width=w/zoom,height=h/zoom;
    c.fillStyle='#a16851';c.fillRect(left,top,width,height);
    const detail=period=>smooth((period*zoom-16)/125);
    const regional=detail(12000);
    if(regional<1){
      sheet(c,satellite,940000,left,top,width,height,1,268000,-119000);
      sheet(c,satellite,128000,left,top,width,height,.72*detail(128000),-27500,7700);
    }
    sheet(c,satellite,12000,left,top,width,height,regional,3800,-1800);
    sheet(c,satellite,640,left,top,width,height,.31*detail(640),57,110);
    if(soil.complete&&soil.naturalWidth)
      sheet(c,soil,53,left,top,width,height,.59*(1-smooth(alt/9500)));
    c.globalAlpha=1;
    // Keep the surveyed creek exact inside the sector; use broad meanders upstream.
    const localX=x=>Math.min(124,Math.max(-74,x));
    const bank=x=>{
      const d=x-localX(x);
      return PlanetSurface.creek(localX(x))+105*Math.sin(d*.0017)+54*Math.sin(d*.0028)+18*Math.sin(d*.006);
    };
    const stride=Math.max(.8,2/zoom);
    c.beginPath();
    for(let x=left-stride;x<=left+width+stride;x+=stride){
      const y=bank(x);
      if(x===left-stride)c.moveTo(x,y);else c.lineTo(x,y);
    }
    for(const [breadth,color] of [[7.5,'#947457'],[5.6,'#b19772'],[3.4,'#477a79'],[1.6,'#61928a']]){
      c.strokeStyle=color;c.lineWidth=breadth;c.stroke();
    }
    c.drawImage(siteMap(village),-80,-450/7,1440/7,960/7);
    const cloud=smooth((alt-1700)/7800);
    if(cloud){
      sheet(c,clouds,790000,left,top,width,height,.78*cloud,194000+time*5,-155000-time*3);
      sheet(c,clouds,110000,left,top,width,height,.56*cloud*detail(110000),-38000+time*5,18600-time*3);
      sheet(c,clouds,7200,left,top,width,height,.75*cloud*detail(7200),-1500+time*5,900-time*3);
      sheet(c,clouds,1950,left,top,width,height,.39*cloud*detail(1950),430+time*2,-520);
    }
    c.restore();
  }
  function glow(c,x,y,size,flow,projection,heat,time){
    if(heat<.005)return;
    c.save();c.translate(x,y);c.rotate(flow);c.scale(size,size);
    c.save();c.scale(.56,.34);
    const corona=c.createRadialGradient(0,0,.28,0,0,1.45);
    corona.addColorStop(0,'rgba(255,224,141,'+(.79*heat)+')');
    corona.addColorStop(.48,'rgba(255,138,42,'+(.83*heat)+')');
    corona.addColorStop(.69,'rgba(244,74,22,'+(.61*heat)+')');
    corona.addColorStop(1,'rgba(244,60,14,0)');
    c.fillStyle=corona;c.fillRect(-1.45,-1.45,2.9,2.9);c.restore();
    c.globalCompositeOperation='screen';
    for(let i=0;i<30;i++){
      const a=i*tau/30,side=Math.sin(a),wind=Math.cos(a);
      const bow=.43*wind,edge=.26*side;
      const bend=Math.sin(time*7+i*2.4)*.06;
      const len=(.16+.65*projection)*heat*(.65+.35*Math.sin(time*5+i*.7));
      const gradient=c.createLinearGradient(bow,edge,bow-len,edge);
      gradient.addColorStop(0,'rgba(255,207,109,'+heat*(.34+.25*Math.max(0,wind))+')');
      gradient.addColorStop(.33,'rgba(255,117,48,'+heat*.48+')');
      gradient.addColorStop(1,'rgba(255,67,32,0)');
      c.fillStyle=gradient;c.beginPath();c.moveTo(bow,edge-.045);
      c.quadraticCurveTo(bow-len*.33,edge+side*.15,bow-len,edge+side*.19+bend);
      c.quadraticCurveTo(bow-len*.45,edge+side*.04,bow,edge+.045);c.fill();
    }
    c.restore();
  }
  const orbitScale=1/(OrbitNav.kmPerUnit*1000),radius=OrbitNav.radiusKm*1000;
  const groundScale=alt=>orbitScale+8.5/Math.pow(1+alt/75,1.15);
  // The landing basin has one address on the visible disk, at every magnification.
  // Finish framing the basin before the flight integrator switches to its local frame.
  function projection(w,h,dx,dy,alt,p,lookX,lookY){
    const zoom=groundScale(alt),lock=smooth((1050000-alt)/900000);
    const offsetX=(dx-lookX-radius*.38*orbitScale)*(1-lock);
    const offsetY=(dy-lookY-radius*.13*orbitScale)*(1-lock);
    const eye={x:p.x*lock-offsetX/zoom,y:p.y*lock-offsetY/zoom};
    return {eye,zoom,cx:w/2+(radius*.38-eye.x)*zoom,cy:h/2+(radius*.13-eye.y)*zoom,r:radius*zoom};
  }
  function planet(c,w,h,dx,dy,alt,p,lookX,lookY,time,village){
    const {eye,zoom,cx,cy,r}=projection(w,h,dx,dy,alt,p,lookX,lookY);
    if(cx+r*1.08<0||cy+r*1.08<0||cx-r*1.08>w||cy-r*1.08>h)return;
    const far=Math.hypot(Math.max(Math.abs(cx),Math.abs(w-cx)),Math.max(Math.abs(cy),Math.abs(h-cy)));
    const limb=far>r*.94;
    c.save();
    if(limb){
      const air=c.createRadialGradient(cx,cy,r*.99,cx,cy,r*1.06);
      air.addColorStop(0,'#a8ccd3a0');air.addColorStop(.28,'#85aec75c');air.addColorStop(1,'#5889b300');
      c.fillStyle=air;c.fillRect(0,0,w,h);
      c.beginPath();c.arc(cx,cy,r,0,tau);c.clip();
    }
    terrain(c,w,h,eye,zoom,village,alt,time);
    const night=c.createRadialGradient(cx-r*.34,cy-r*.27,r*.22,cx-r*.34,cy-r*.27,r*1.45);
    night.addColorStop(0,'rgba(12,13,29,0)');night.addColorStop(.52,'rgba(12,13,29,.10)');
    night.addColorStop(.83,'rgba(12,13,29,.76)');night.addColorStop(1,'rgba(12,13,29,.96)');
    c.fillStyle=night;c.fillRect(0,0,w,h);
    if(limb){
      const rim=c.createRadialGradient(cx,cy,r*.95,cx,cy,r);
      rim.addColorStop(0,'rgba(148,190,209,0)');rim.addColorStop(1,'rgba(155,205,218,.48)');
      c.fillStyle=rim;c.fillRect(0,0,w,h);
    }
    c.restore();
  }
  function render(c,w,h,p,g,time,orbitAngle,offsetX,offsetY){
    const alt=Math.max(0,Lander.altitude(g.alt));
    const descent=smooth((100000-alt)/92000);
    const x=w/2-offsetX*(1-descent),y=h/2-offsetY*(1-descent);
    const a=orbitAngle+Math.atan2(Math.sin(g.heading-orbitAngle),Math.cos(g.heading-orbitAngle))*descent;
    const size=mix(1.15,.98,descent),horizontal=Math.hypot(g.vx,g.vy);
    const projection=horizontal/Math.max(.01,Math.hypot(horizontal,g.landingSpeed));
    const flow=horizontal>.12?Math.atan2(g.vy,g.vx):a;
    if(alt<65){
      const f=1-smooth(alt/65);c.save();c.translate(x+18*(1-f),y+7+28*(1-f));c.rotate(a);
      c.scale(43,18);const shadow=c.createRadialGradient(0,0,0,0,0,1.2);
      shadow.addColorStop(0,'rgba(30,19,21,'+(.55*f)+')');shadow.addColorStop(1,'transparent');
      c.fillStyle=shadow;c.fillRect(-1.2,-1.2,2.4,2.4);c.restore();
    }
    glow(c,x,y,92*size,flow,projection,g.plasma,time);
    Art.ship(c,x,y,a,g.main,time,size,g.yawRate,0,g.pitch*.47*descent,g.bank*.4*descent);
    if(alt<520){
      const zoom=groundScale(alt);
      const mark=(q)=>[w/2+(q.x-p.x)*zoom,h/2+(q.y-p.y)*zoom];
      const hit=ApproachChart.intercept(g,p);
      c.save();c.globalAlpha=smooth((520-alt)/260);
      if(g.target)Art.marker(c,...mark(g.target),Math.max(12,zoom*3),'#ffcd7f','내 표식',time);
      if(hit){
        const [hx,hy]=mark(hit);c.strokeStyle='#d6fff4';c.lineWidth=1.5;c.setLineDash([3,5]);
        c.beginPath();c.moveTo(w/2,h/2);c.lineTo(hx,hy);c.stroke();c.setLineDash([]);
        c.beginPath();c.moveTo(hx-5,hy-5);c.lineTo(hx+5,hy+5);c.moveTo(hx+5,hy-5);c.lineTo(hx-5,hy+5);c.stroke();
      }
      c.restore();
    }
    if(horizontal>.3&&descent>.6){
      c.save();c.translate(x,y);c.rotate(flow);c.strokeStyle='#bcffea';c.lineWidth=2;
      const d=56+Math.min(40,horizontal);c.beginPath();c.moveTo(d-6,-4);c.lineTo(d,0);c.lineTo(d-6,4);c.stroke();c.restore();
    }
    readout(c,h,alt,g.pitch,g.landingSpeed*Lander.timeScale(g.alt),g.contact?g.feet:null);
  }
  function readout(c,h,alt,pitch,speed,feet){
    c.save();
    c.fillStyle='#0d1b25d9';c.fillRect(14,h-53,236,40);c.fillStyle='#bdede3';
    c.font='600 14px "Malgun Gothic",sans-serif';c.textAlign='left';
    const elevation=alt>=1000?(alt/1000).toFixed(1)+' km':alt.toFixed(1)+' m';
    c.fillText('고도 '+elevation+'    기수 '+Math.round(pitch*180/Math.PI)+'°',24,h-36);
    c.fillStyle='#e4edef';c.fillText(feet!==null?'접지 '+feet+' / 4':(speed<=0?'하강 ':'상승 ')+Math.abs(speed).toFixed(1)+' m/s',24,h-19);
    c.restore();
  }
  function prepare(village){
    if(!satellite)makeSheets();
    siteMap(village);
  }
  return {planet,projection,render,smooth,prepare,readout};
})();
