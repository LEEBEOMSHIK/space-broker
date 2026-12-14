// Loan craft in the orbital link trial. Each patrol and camera share one world pose.
const ScoutProbes=(()=>{
  const types=[
    {id:'A',name:'근거리 정찰형',target:0,task:'암석 표면 관측',camera:'광학 카메라',lens:[6.64,.48,-.44]},
    {id:'B',name:'신호 추적형',target:3,task:'폐위성 신호 추적',camera:'항법 카메라',lens:[8.12,-3.94,-.64]},
    {id:'C',name:'시료 회수형',target:2,task:'얼음 천체 접근',camera:null}
  ];
  function locate(type,belt,time){
    const target=belt.rocks.find(r=>r.type===type.target);
    if(!target)return null;
    const slot=types.indexOf(type),phase=time*(slot===1?.087:.132)+slot*2.1+.47;
    const range=target.r*(slot===1?3.9:2.8)+20;
    const x=target.x+Math.cos(phase)*range,y=target.y+Math.sin(phase)*range;
    const z=target.z+range*(.26+.18*Math.sin(phase*.73));
    return {x,y,z,a:Math.atan2(target.y-y,target.x-x),pitch:Math.atan2(target.z-z,range),type};
  }
  function camera(p){
    if(!p?.type.lens)return null;
    const [x,y,z]=p.type.lens,cp=Math.cos(p.pitch),sp=Math.sin(p.pitch),ca=Math.cos(p.a),sa=Math.sin(p.a);
    const f=x*cp-z*sp;
    return {x:p.x+ca*f-sa*y,y:p.y+sa*f+ca*y,z:p.z+x*sp+z*cp,a:p.a,pitch:p.pitch};
  }
  const models=new Map(),buffers=new Map(),previews=new Map();
  const ivory=[218,208,185],porcelain=[231,221,198],graphite=[44,48,47],alloy=[113,111,101],
    orange=[211,122,40],seal=[29,33,32],glass=[76,121,123];
  const tau=2*Math.PI;
  const unit=v=>{const d=Math.hypot(...v)||1;return v.map(k=>k/d)};
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const signed=(x,p)=>Math.sign(x)*Math.pow(Math.abs(x),p);

  // Four lift bells form a removable surface-flight kit. Mounts are in hull coordinates.
  function liftPorts(type){
    const width=type.id==='A'?3.5:type.id==='B'?4.55:4.25;
    return [[-3.1,-width,-1.3],[-3.1,width,-1.3],[2.1,-width,-1.3],[2.1,width,-1.3]];
  }
  function geometry(type,working,surface=false){
    const key=type.id+working+surface;
    if(models.has(key))return models.get(key);
    const faces=[];
    function face(p,color,mat=0,normals){
      if(mat===7&&(color===ivory||color===porcelain))mat=7.3;
      if(mat===7&&(color===glass||color===opticEdge))mat=7.45;
      faces.push({p,color,mat,normals});
    }
    // Station dimensions are half-width, half-height, centre height and lateral offset.
    function ring([x,w,h,z=0,y=0],power,n){
      return Array.from({length:n},(_,i)=>{
        const a=tau*i/n;
        return [x,y+w*signed(Math.cos(a),power),z+h*signed(Math.sin(a),power)];
      });
    }
    function connect(a,b,color,mat=0,smooth=true){
      const n=a.length;
      for(let i=0;i<n;i++){
        const k=(i+1)%n;
        const normal=j=>{
          const u=a[(j+n-1)%n],v=a[(j+1)%n];
          return unit(cross(v.map((x,l)=>x-u[l]),b[j].map((x,l)=>x-a[j][l])));
        };
        const ni=smooth&&normal(i),nk=smooth&&normal(k);
        face([a[i],a[k],b[k],b[i]],color,mat,smooth?[ni,nk,nk,ni]:undefined);
      }
    }
    function skin(stations,colors,power=.78,n=32,close=true){
      const rows=stations.map(st=>ring(st,power,n));
      face(rows[0].slice().reverse(),graphite);
      for(let j=1;j<rows.length;j++)connect(rows[j-1],rows[j],colors[(j-1)%colors.length],7);
      if(close)face(rows.at(-1),colors.at(-1),7);
      return rows.at(-1);
    }
    function box(x,y,z,l,w,h,color){
      skin([[x-l/2,w/2,h/2,z,y],[x+l/2,w/2,h/2,z,y]],[color],.16,16);
    }
    function strut(a,b,r,color){
      const axis=unit(b.map((v,i)=>v-a[i])),u=unit(cross(axis,Math.abs(axis[2])>.9?[0,1,0]:[0,0,1])),v=cross(axis,u);
      const ends=[a,b].map(p=>Array.from({length:10},(_,i)=>p.map((val,k)=>val+r*(Math.cos(tau*i/10)*u[k]+Math.sin(tau*i/10)*v[k]))));
      connect(...ends,color,7);face(ends[1],color);
    }
    function handle(x,y,z,length,r=.14,height=.7){
      const pts=[[x-length/2,y,z],[x-length/2+.17,y,z+height-.13],[x-length/2+.35,y,z+height],
        [x+length/2-.35,y,z+height],[x+length/2-.12,y,z+height-.18],[x+length/2,y,z]];
      for(let j=1;j<pts.length;j++)strut(pts[j-1],pts[j],r,alloy);
      for(const end of [-1,1])box(x+end*length/2,y,z,.64,.51,.19,graphite);
    }
    const opticEdge=[46,83,84];
    function lens(x,y,z,r){
      // Nested optical cell and convex glass inside the black recess.
      const stations=[[x-.48,r*1.18],[x-.19,r*1.24],[x-.15,r*1.07],[x-.24,r*.99],[x-.21,r*.92],[x-.06,r*.68],[x,r*.30]];
      skin(stations.map(([sx,sr])=>[sx,sr,sr,z,y]),[graphite,alloy,seal,alloy,opticEdge,glass],1,32);
      skin([[x+.012,r*.14,r*.075,z+r*.38,y-r*.37],[x+.027,r*.12,r*.065,z+r*.38,y-r*.37]],[[169,210,203]],1,14);
    }
    function plate(x,y,z,length,width,color){
      box(x,y,z,length,width,.10,graphite);box(x,y,z+.065,length-.12,width-.10,.08,color);
      for(const a of [-1,1])for(const b of [-1,1])
        box(x+a*(length/2-.18),y+b*(width/2-.13),z+.115,.084,.084,.03,alloy);
    }
    // Put service covers and their fasteners on the actual curved skin.
    function plating(stations,power){
      function surface(x,a,lift){
        const j=stations.findIndex(st=>st[0]>=x);
        const b=stations[Math.max(1,j)],c=stations[Math.max(0,j-1)];
        const t=(x-c[0])/(b[0]-c[0]),at=i=>(c[i]||0)+((b[i]||0)-(c[i]||0))*t;
        return [x,at(4)+(at(1)+lift)*signed(Math.cos(a),power),at(3)+(at(2)+lift)*signed(Math.sin(a),power)];
      }
      function band(x0,x1,a0,a1,lift,color){
        const cuts=[x0,...stations.map(s=>s[0]).filter(x=>x>x0&&x<x1),x1];
        for(let j=1;j<cuts.length;j++)for(let i=0;i<8;i++){
          const a=a0+(a1-a0)*i/8,b=a0+(a1-a0)*(i+1)/8;
          face([surface(cuts[j-1],a,lift),surface(cuts[j-1],b,lift),surface(cuts[j],b,lift),surface(cuts[j],a,lift)],color,7);
        }
      }
      return (x0,x1,a0,a1,color=ivory,vent=false)=>{
        band(x0,x1,a0,a1,.058,graphite);
        band(x0+.045,x1-.045,a0+.014,a1-.014,.075,color);
        if(vent){
          for(let i=0;i<7;i++){const x=x0+.15+(x1-x0-.42)*i/6;band(x,x+.075,a0+.09,a1-.09,.12,seal)}
        }else for(const x of [x0+.16,x1-.16])for(const a of [a0+.055,a1-.055]){
          band(x-.041,x+.041,a-.016,a+.016,.1,alloy);
        }
      };
    }
    function jet(y){
      const rows=[[-6.95,1.08],[-6.8,1.17],[-6.6,1.08],[-6.2,1.02],[-6.1,1.15],[-5.8,1.08],[-5.4,.92],[-4.8,.86]];
      skin(rows.map(([x,r])=>[x,r,r,-.11,y]),[alloy,graphite,alloy,seal,alloy,graphite,jointMetal],1);
      for(const x of [-6.87,-6.45,-6.2])skin([[x-.045,1.12,1.12,-.11,y],[x+.045,1.12,1.12,-.11,y]],[graphite],1);
    }
    const jointMetal=[88,87,83];
    if(type.id==='A'){
      for(const y of [-1.67,1.67])jet(y);
      const body=[[-5.25,2.55,2.0,.29],[-4.72,3.27,2.4,.26],[-3.9,3.55,2.57,.21],
        [-1.2,3.63,2.61,.13],[-1.15,3.60,2.57,.13],[-1.09,3.63,2.61,.13],
        [2.2,3.38,2.43,.05],[4.18,2.95,2.06,-.08],[5.7,2.56,1.72,-.24],[6.88,2.2,1.50,-.35]];
      const fairingStart=faces.length;
      const rim=skin(body,[graphite,ivory,ivory,alloy,ivory,porcelain,ivory,porcelain,ivory],.78,40,false);
      const cover=plating(body,.78);
      cover(-4.58,-2.73,2.59,3.13,alloy,true);cover(-2.45,1.52,2.45,3.43);
      cover(-.93,5.47,.91,2.15,porcelain);cover(1.75,4.91,2.45,3.22);
      const aperture=ring([6.92,1.95,1.27,-.35],.77,40);
      connect(rim,aperture,ivory);
      const well=ring([5.96,1.83,1.20,-.35],.77,40);connect(aperture,well,graphite);
      face(well,seal);
      // Rake the entire nose opening, its well and service panels together.
      const skinVertices=new Set(faces.slice(fairingStart).flatMap(f=>f.p));
      for(const p of skinVertices)p[0]-=.47*Math.max(0,Math.min(1,(p[0]-2)/4))*(p[2]+.3);
      lens(...type.lens,.90);lens(6.49,-1.14,-.26,.34);lens(6.41,-1.05,-.85,.23);
      plate(-1.95,0,2.74,3.3,1.33,ivory);handle(-3.1,0,2.81,2.2);
      box(.93,-1.50,2.48,1.12,.54,.25,graphite);box(.94,-1.5,2.63,.85,.46,.18,orange);
      for(const side of [-1,1]){
        for(let i=0;i<5;i++)box(-3.93+i*.20,side*3.46,.5,.094,.12,.6,graphite);
        strut([-.55,side*3.66,.06],[1.21,side*3.47,.03],.11,alloy);
      }
      if(working){strut([-2.5,.85,2.76],[-2.68,.88,6.2],.052,alloy);strut([-2.68,.88,6.2],[-2.7,.88,6.46],.078,glass)}
    }else if(type.id==='B'){
      skin([[-6.3,3.45,1.08,.12],[-5.8,4.4,1.34,.14],[-3.4,4.35,1.22,.10],[-2.53,3.45,1.04,-.04]],[jointMetal,ivory,graphite],.42);
      box(-2.49,0,.04,.26,4.8,.89,seal);
      for(const side of [-1,1]){
        const prong=[[ -6.1,1.12,1.48,0,2.95],[-5.48,1.59,1.60,.05,3.14],[-2.05,1.51,1.54,.00,3.45],
          [-1.97,1.47,1.50,-.02,3.45],[-1.91,1.50,1.53,-.02,3.46],[2.75,1.19,1.24,-.27,3.81],
          [6.85,.91,.97,-.53,3.94],[7.98,.82,.83,-.64,3.94]];
        const spar=prong.map(([x,w,h,z,y])=>[x,w,h,z,y*side]);
        const rim=skin(spar,[alloy,ivory,graphite,ivory,porcelain,ivory,jointMetal],.45,32,false);
        const bore=ring([7.99,.68,.66,-.64,side*3.94],.65,32);
        connect(rim,bore,graphite);connect(bore,ring([7.60,.64,.63,-.64,side*3.94],.65,32),seal);
        const cover=plating(spar,.45);
        cover(-1.77,3.21,.74,2.34);cover(3.41,6.74,1.01,2.22,porcelain);
        cover(-5.24,-3.28,2.66,3.22,alloy,true);
        cover(-1.51,5.68,side<0?-.37:2.79,side<0?.37:3.51,jointMetal);
        lens(type.lens[0],side*3.94,type.lens[2],.5);
        handle(-4.0,side*3.19,1.62,1.85,.12,.67);
        box(4.92,side*3.85,.65,.96,.37,.18,orange);
        strut([-2.61,side*1.57,.69],[-.45,side*2.57,-.78],.14,alloy);
        if(working){
          const point=(u,v)=>[-3.55+u+v*.23,side*(3.25+v*.75),1.41+v*.94];
          const outline=[[-1.1,0],[1,0],[1.55,2.5],[1.03,3.4],[-1.35,3.0],[-1.6,2]];
          const edge=outline.map(([u,v])=>point(u,v));
          face(edge,[121,117,96],7);
          edge.forEach((p,i)=>strut(p,edge[(i+1)%edge.length],.07,alloy));
          for(let i=-4;i<5;i++)strut(point(i*.22,.19),point(i*.22,2.94),.025,graphite);
          for(let j=1;j<9;j++)strut(point(-1.04,j*.32),point(1.04,j*.32),.022,graphite);
        }
      }
      plate(-4.35,0,1.5,1.5,1.16,orange);
      box(-2.21,0,.24,.52,1.61,.97,alloy);box(-1.93,0,.24,.08,1.37,.76,seal);
      for(const y of [-.32,.32])box(-1.87,y,.51,.07,.33,.08,[129,207,200]);
    }else{
      const body=[[-5.55,3.52,3.2],[-5.15,4.05,3.66],[-4.72,4.17,3.79],[-4.56,4.13,3.74],
        [-4.41,4.23,3.83],[-1.04,4.31,3.97],[-.97,4.23,3.88],[-.89,4.31,3.97],
        [2.9,4.30,3.88],[4.45,4.0,3.45],[5.01,3.71,3.07]];
      const rim=skin(body,[graphite,alloy,seal,alloy,ivory,seal,alloy,porcelain,ivory,ivory],.77,40,false);
      const cover=plating(body,.77);
      cover(-4.10,-1.31,2.16,2.65,alloy,true);cover(-.61,2.75,2.47,3.63);
      cover(-.64,2.78,.80,1.44);cover(3.02,4.82,1.11,2.01,alloy);
      cover(-4.08,-1.38,2.88,3.70);
      const trayZ=-.24,front=ring([5.03,2.91,1.03,trayZ],.27,40),well=ring([4.25,2.87,.98,trayZ],.27,40);
      const cheeks=ring([5.22,3.24,2.24,-.1],.57,40);
      connect(rim,cheeks,ivory,7);connect(cheeks,front,jointMetal,7);connect(front,well,seal);face(well,seal);
      const extend=working?2.25:0;
      box(4.72+extend*.5,0,-.45,1+extend,5.45,1.05,alloy);
      box(5.22+extend,0,-.47,.18,4.93,.66,jointMetal);
      box(5.37+extend,0,-.44,.18,2.35,.45,orange);
      if(working){
        for(const side of [-1,1]){
          const y=side*.79;
          skin([[4.65,.55,.54,.37,y],[4.78,.61,.61,.37,y],[6.24,.61,.61,.37,y],[6.38,.54,.54,.37,y]],
            [alloy,[127,158,151],alloy],.8,20);
          box(5.47,y,.98,.46,.5,.055,porcelain);
          box(5.71,side*2.31,.08,2.25,.13,.31,alloy);
        }
      }
      box(5.06,0,1.21,.13,1.12,.13,[140,225,218]);
      handle(-1.73,0,3.94,3.11,.22,1.04);
      plate(.83,0,3.96,1.55,1.32,alloy);
      for(const side of [-1,1]){
        for(let k=0;k<6;k++)strut([-.01+k*.22,3.17*side,2.77],[.02+k*.22,3.61*side,2.21],.071,graphite);
        box(-2.6,side*4.17,-.6,.68,.31,.65,orange);
      }
      for(const [x,y] of [[3.1,-2.5],[3.1,2.5],[-4,0]]){
        const foot=[x+(x>0?.6:-.7),y*(working?1.34:1.05),working?-5.43:-3.93];
        strut([x,y,-2.55],foot,.24,alloy);strut([x-.55,y*.93,-2.6],foot,.1,graphite);
        box(foot[0],foot[1],foot[2],1.05,.8,.28,graphite);
      }
    }
    if(surface)for(const [x,y,z] of liftPorts(type)){
      const side=Math.sign(y);
      box(x,y-side*.42,z+.79,1.68,1.55,.83,jointMetal);
      const rim=(h,r)=>Array.from({length:16},(_,k)=>[x+Math.cos(k*tau/16)*r,y+Math.sin(k*tau/16)*r,z+h]);
      const top=rim(.95,.73),joint=rim(.43,.87),neck=rim(.21,.57),lip=rim(0,.78),bore=rim(.08,.58);
      face(top,ivory);connect(top,joint,ivory,7);connect(joint,neck,graphite,7);
      connect(neck,lip,alloy,7);connect(lip,bore,graphite,7);face(bore,[83,132,141],7);
    }
    models.set(key,faces);return faces;
  }

  function mesh(type,working=type.id!=='C',surface=false){
    const key=type.id+working+surface;
    if(!buffers.has(key))buffers.set(key,SceneGraphics.build(geometry(type,working,surface)));
    return buffers.get(key);
  }
  function picture(type,working,top=false){
    const key=type.id+working+(top?'top':'inspect');
    if(previews.has(key))return previews.get(key);
    const canvas=document.createElement('canvas');canvas.width=top?128:800;canvas.height=top?128:440;
    const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
    const eye=top?[0,0,1]:unit([.91,-.72,.57]);
    const right=top?[1,0,0]:unit([eye[1],-eye[0],0]),up=cross(right,eye);
    const dot=(p,v)=>p[0]*v[0]+p[1]*v[1]+p[2]*v[2];
    const scale=top?w/21:h/15.6;
    if(!top){
      const backdrop=c.createLinearGradient(0,0,0,h);backdrop.addColorStop(0,'#e2d9cf');backdrop.addColorStop(1,'#b8b0a9');
      c.fillStyle=backdrop;c.fillRect(0,0,w,h);
      c.save();c.translate(w*.49,h*.84);c.scale(1,.19);
      const shadow=c.createRadialGradient(0,0,0,0,0,w*.29);shadow.addColorStop(0,'#29232152');shadow.addColorStop(1,'#29232100');
      c.fillStyle=shadow;c.fillRect(-w*.3,-w*.3,w*.6,w*.6);c.restore();
    }
    if(SceneGraphics?.available){
      SceneGraphics.start(w,h,eye.map(v=>v*35),right,up,eye.map(v=>-v),[2*scale/w,2*scale/h],true,0,[0,0,0],[0,0,0]);
      SceneGraphics.draw(mesh(type,working));c.drawImage(SceneGraphics.canvas,0,0);
    }else{
      const polygons=geometry(type,working).map(f=>({f,depth:f.p.reduce((d,p)=>d+dot(p,eye),0)/f.p.length}));
      polygons.sort((a,b)=>a.depth-b.depth);
      for(const {f} of polygons){
        const [a,b,d]=f.p,n=unit(cross(b.map((v,i)=>v-a[i]),d.map((v,i)=>v-a[i])));
        const light=.65+.4*Math.max(0,dot(n,[-.38,-.65,.65]));
        c.fillStyle='rgb('+f.color.map(k=>Math.round(k*light)).join(',')+')';
        c.beginPath();f.p.forEach((p,i)=>c[i?'lineTo':'moveTo'](w/2+scale*dot(p,right),h/2-scale*dot(p,up)));
        c.closePath();c.fill();
      }
    }
    previews.set(key,canvas);return canvas;
  }
  function marker(c,p,x,y,size=21){
    c.save();c.translate(x,y);c.rotate(p.a);
    c.drawImage(picture(p.type,p.type.id!=='C',true),-size/2,-size/2,size,size);c.restore();
    c.save();c.fillStyle='#d4eeea';c.font='12px monospace';c.fillText(p.type.id,x+size*.48,y-4);c.restore();
  }
  return {types,locate,camera,mesh,geometry,marker,picture,liftPorts};
})();
