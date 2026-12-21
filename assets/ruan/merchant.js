// Slo merchant. X is forward and +Y is the monocle side. The portrait is
// 1024 x 1536. Only the forward panels use the face and coat artwork.
const RuanModel=(()=>{
  const tau=2*Math.PI,uv=(x,y)=>[x/1024,y/1536];
  const gold=[229,167,78],skin=[58,144,149],indigo=[45,49,85];
  const mix=(a,b,t)=>a+(b-a)*t;
  const unit=v=>{const l=Math.hypot(...v)||1;return v.map(n=>n/l)};
  const diff=(a,b)=>a.map((v,i)=>v-b[i]);
  const cross=([a,b,c],[u,v,w])=>unit([b*w-c*v,c*u-a*w,a*v-b*u]);
  // Profile rows run from crown to base. Share tangent normals across UV seams.
  function shell(mesh,rows,point,paint,segments=64){
    const rings=rows.map(row=>Array.from({length:segments},(_,i)=>point(row,i*tau/segments)));
    const normals=rings.map((ring,j)=>ring.map((p,i)=>cross(
      diff(rings[Math.min(j+1,rows.length-1)][i],rings[Math.max(j-1,0)][i]),
      diff(ring[(i+1)%segments],ring[(i+segments-1)%segments]))));
    for(let j=1;j<rows.length;j++)for(let i=0;i<segments;i++){
      const k=(i+1)%segments,ids=[[j-1,i],[j,i],[j,k],[j-1,k]];
      const p=ids.map(([r,s])=>rings[r][s]);
      const front=Math.cos((i+.5)*tau/segments)>0;
      mesh.push({p,normals:ids.map(([r,s])=>normals[r][s]),
        ...paint(front,ids.map(([r,s],t)=>[rows[r],s*tau/segments,p[t]]))});
    }
  }
  function pipe(mesh,path,radius,color){
    const rings=path.map((p,i)=>{
      const tangent=unit(diff(path[Math.min(i+1,path.length-1)],path[Math.max(i-1,0)]));
      const a=cross([1,0,0],tangent),b=cross(tangent,a);
      return Array.from({length:8},(_,j)=>{
        const n=a.map((x,k)=>x*Math.cos(j*tau/8)+b[k]*Math.sin(j*tau/8));
        return {p:p.map((x,k)=>x+radius*n[k]),n};
      });
    });
    for(let i=1;i<rings.length;i++)for(let j=0;j<8;j++){
      const k=(j+1)%8,v=[rings[i-1][j],rings[i-1][k],rings[i][k],rings[i][j]];
      mesh.push({p:v.map(x=>x.p),normals:v.map(x=>x.n),color,mat:9.4});
    }
  }
  // Rows: source Y, half width in artwork, front-to-back radius and centre.
  const skull=[[141,2,.005,-.043],[145,29,.069,-.043],[153,49,.115,-.04],
    [166,68,.153,-.034],[185,85,.185,-.025],[207,98,.205,-.017],
    [227,107,.217,-.008],[243,110,.221,0],[257,109,.22,.003],
    [270,106,.216,.008],[284,99,.206,.016],[296,91,.193,.023],
    [309,78,.176,.035],[322,65,.159,.045],[336,51,.135,.052],
    [349,36,.102,.062],[356,21,.061,.067],[359,1,.004,.07]];
  const scale=.00205;
  function facePoint([v,w,d,c],a){
    const x=w*Math.sin(a),f=Math.cos(a);
    const bump=(u,y,r,h)=>Math.exp(-(((Math.abs(x)-u)/r)**2+((v-y)/h)**2));
    const relief=.021*bump(56,237,29,15)+.016*bump(58,287,25,16)
      +.022*bump(0,295,15,18)+.012*bump(0,322,34,12)-.01*bump(56,261,27,13);
    return [c+d*f+relief*Math.max(0,f),x*scale,(362-v)*scale];
  }
  function faceAt(x,v){
    const j=skull.findIndex(row=>row[0]>=v),a=skull[j-1],b=skull[j];
    const row=a.map((n,i)=>mix(n,b[i],(v-a[0])/(b[0]-a[0])));
    return facePoint(row,Math.asin(Math.min(.999,x/row[1])));
  }
  function head(){
    const mesh=[];
    shell(mesh,skull,facePoint,(front,corners)=>({mat:front?-9:-8,color:skin,
      uv:corners.map(([[v,w],a])=>front?uv(506+(v-240)*.055-w*.954*Math.sin(a),Math.max(153,Math.min(351,v))):
        uv(507+Math.sin(a)*38,184+Math.cos(a)*19+(v-240)*.075))}));
    const rim=Array.from({length:65},(_,i)=>{
      const a=i*tau/64,v=259+25*Math.cos(a)+34*Math.sin(a);
      const p=faceAt((506+(v-240)*.055-446-48*Math.cos(a))/.954,v);
      p[0]+=.004;return p;
    });
    pipe(mesh,rim,.004,gold);
    // Ribbed ear fans, swept back from the temples with scalloped margins.
    for(const side of [-1,1]){
      const fan=(t,u)=>{
        const rib=Math.cos(t*tau*5),swell=Math.sin(t*Math.PI);
        return [.007-.119*u+.022*swell+.009*rib*u,
          side*(.185+.017*swell+u*(.176-.10*t-.012*(1-rib))),
          .308-.122*t+u*(.143-.148*t-.018*swell)];
      };
      for(let j=0;j<40;j++)for(let k=0;k<5;k++){
        const pt=(i,s)=>fan((j+i)/40,(k+s)/5);
        const glow=12*k+12*Math.cos((j+.5)*tau/8);
        mesh.push({p:[pt(0,0),pt(1,0),pt(1,1),pt(0,1)],mat:9,
          color:[176+glow,69+glow,66+glow*.84]});
      }
      for(let i=0;i<=5;i++)pipe(mesh,[fan(i/5,0),fan(i/5,.6),fan(i/5,1)],.0038,[244,143,101]);
    }
    // Tapered coral spines have independent bases across the cranium.
    for(const [x,y,height,rake] of [[-.045,.104,.156,.117],[.047,.032,.242,.107],[-.068,-.046,.162,.081]]){
      shell(mesh,[1,.965,.83,.6,.28,0],(t,a)=>[
        x-.11*t+(.006+.066*(1-t))*Math.cos(a),y+rake*t+(.005+.045*(1-t))*Math.sin(a),
        .385+t*height],(_,corners)=>{
          const [t,a]=corners[0],shine=22*Math.cos(a*3)+t*66;
          return {mat:9,color:[162+shine,54+shine*.86,57+shine*.64]};
        },24);
    }
    return mesh;
  }
  function coat(){
    const mesh=[];
    // Source Y, height, radius, left/right outlines. The mantle flares
    // over the presenting shoulder, then narrows into the sash.
    const rows=[[349,1.644,.103,437,547],[368,1.61,.136,426,554],
      [393,1.558,.153,389,568],[420,1.499,.181,353,591],
      [449,1.455,.201,317,607],[467,1.425,.206,305,609],
      [495,1.37,.197,321,610],[531,1.30,.181,360,607],
      [566,1.24,.168,385,602],[615,1.149,.16,397,596],
      [642,1.098,.154,400,596],[650,1.09,.165,400,596],
      [683,1.023,.17,400,596],[692,1.016,.159,399,595],
      [724,.96,.171,381,611],[773,.88,.185,366,625],
      [805,.83,.18,368,624],[911,.66,.206,336,657],[968,.57,.223,325,667],
      [1066,.45,.228,324,668]];
    shell(mesh,rows,([v,z,d,l,r],a)=>{
      const s=Math.sin(a),c=Math.cos(a),w=(s>0?512-l:r-512)*.00191;
      const shoulder=(s>0?0:.106)*Math.exp(-(((z-1.437)/.114)**2));
      const pouch=Math.exp(-(((v-744)/51)**2+((Math.abs(s)-.73)/.24)**2));
      return [d*c+.036*pouch*Math.max(c,0),(w+shoulder*s**4)*s,z+(v>970?.118*Math.abs(s):0)];
    },(front,corners)=>({color:indigo,mat:-8,uv:corners.map(([[v,z,d,l,r],a])=>{
      const s=Math.sin(a);
      if(!front)return uv(427+18*s,605+25*Math.cos(a));
      const x=mix(512,s>0?l:r,Math.abs(s));
      return uv(x,v>970?1058-.64*Math.abs(x-480):Math.max(v,369-23*Math.abs(s)));
    })}));
    pipe(mesh,Array.from({length:41},(_,i)=>[.205,-.032+.058*Math.cos(tau*i/40),1.457+.056*Math.sin(tau*i/40)]),.004,gold);
    return mesh;
  }
  // The village IK scales local X from the shoulder to the elbow or wrist.
  // Flared cuffs sit on the moving forearm, never on the torso.
  function sleeve(lower){
    const mesh=[];
    const rows=lower?[[1,.32],[.84,.56],[.53,.68],[.45,.78],[.43,1.03],
      [.37,1.07],[.29,1.09],[.13,1.12],[.06,1.12],[.02,1.09],
      [-.08,1.03],[-.23,1.17],[-.32,1.11],[-.53,1.25],[-.77,1.24],[-.96,.97],[-1.12,.16]]:
      [[1.12,.04],[1.03,.68],[.88,.92],[.69,.99],[.49,.88],[.42,.94],[.3,.9],
        [.07,.98],[-.30,.96],[-.56,1.01],[-.8,1.09],[-.97,1.04],[-1.14,.77],[-1.24,.04]];
    shell(mesh,rows,([x,r],a)=>[x,r*Math.sin(a),-r*Math.cos(a)],(_,corners)=>{
      const x=corners[0][0][0];
      if(lower&&x>.45)return {mat:9.35,color:skin};
      if(lower&&x>.02)return x===.37||x===.13?{mat:8.2,color:[52,144,147]}:{mat:9.4,color:gold};
      return {mat:-8,color:indigo,uv:corners.map(([[t],a])=>uv(682+26*Math.sin(a)+t*11,598+t*21))};
    },24);
    return mesh;
  }
  const factories=new Map([['ruan',coat],['head.ruan',head],
    ['sleeve.ruan',()=>sleeve(false)],['forearm.ruan',()=>sleeve(true)]]);
  const parts=new Map();
  function model(name){
    if(!factories.has(name))return;
    if(!parts.has(name))parts.set(name,factories.get(name)());
    return parts.get(name);
  }
  return {model};
})();
