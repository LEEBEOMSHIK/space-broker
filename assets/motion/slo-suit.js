// Slo field suit. Fixed bind mesh in metres, +X forward, +Y right, +Z up.
// The web renderer consumes face lists, so skin the indexed vertices once on
// the CPU. Each section stores two joint-local bind coordinates and a weight.
const SloSuit=(()=>{
  const ink=[[26,39,50],8.8],coal=[[58,73,82],8],canvas=[[199,180,156],8],
    frost=[[215,199,173],8],ceramic=[[215,212,191],8.6],rim=[[109,128,130],8.7],
    rust=[[227,87,35],8.6],web=[[46,66,80],8.8],tab=[[237,169,71],8.7];
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const unit=([x,y,z])=>{const d=Math.hypot(x,y,z)||1;return [x/d,y/d,z/d]};
  const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
  const mix=(a,b,t)=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2])];
  const saturate=x=>Math.max(0,Math.min(1,x));
  const smooth=x=>saturate(x)**2*(3-2*saturate(x));
  function section(profile,n,weights,material){
    const vertices=[],faces=[];
    for(let i=0;i<profile.length;i++){
      const [z,rx,ry,xc=0]=profile[i];
      for(let j=0;j<n;j++){
        const theta=2*Math.PI*j/n,c=Math.cos(theta),s=Math.sin(theta);
        // Slight flattened panels on the front of the suit.
        const x=xc+rx*c*(1+.14*s*s),y=ry*s*(1+.14*c*c);
        const bind=[x,y,z],v=weights(bind);
        vertices.push({...v,bind});
        if(i){
          const b=i*n+j,d=i*n+(j+1)%n;
          const [color,mat]=material(profile[i-1][4],j,n,i);
          faces.push({indices:[b-n,d-n,d,b],color,mat});
        }
      }
    }
    return {vertices,faces,n};
  }
  // One uninterrupted mesh from the seat through the rib cage. Clothing
  // weights shift gradually from the pelvic belt to the thoracic plates.
  const trunk=section([
    [.79,.086,.134,-.01,canvas],[.823,.135,.20,-.012,canvas],
    [.89,.168,.245,-.008,canvas],[.91,.18,.249,-.006,web],
    [.957,.19,.254,-.01,ink],[.997,.19,.25,0,rim],
    [1.01,.181,.24,0,canvas],[1.043,.182,.22,.008,canvas],
    [1.062,.164,.206,.011,canvas],[1.085,.166,.214,.013,frost],
    [1.105,.177,.215,.015,canvas],[1.137,.17,.215,.017,canvas],
    [1.166,.182,.227,.021,canvas],[1.202,.199,.242,.025,canvas],
    [1.218,.205,.25,.028,canvas],[1.30,.226,.275,.03,frost],
    [1.37,.227,.28,.03,ceramic],[1.414,.219,.273,.025,rust],
    [1.428,.216,.264,.023,ceramic],[1.47,.202,.248,.017,canvas],
    [1.51,.174,.19,.012,ink],[1.544,.15,.155,.01]
  ],24,p=>({a:p,b:p,w:smooth((p[2]-.895)/.394)}),(tone,j,n,i)=>{
    const side=Math.min(j,n-1-j);
    if(i>=11&&i<=17&&side>=4&&side<=7)return side===4?coal:web;
    if(i===5&&side===2)return tab;
    return tone;
  });
  // Limb bind axis points from root to cuff. Width and depth are independent.
  // Distances are fractions of the upper or lower bone, with 1 at the hinge.
  // The fabric follows the deltoid, triceps, forearm, quadriceps and calf.
  // Third coordinate moves the centreline forward or back relative to bone.
  const sleeve=[[-.36,.022,0],[-.28,.064,0],[-.14,.098,0],[.06,.105,0],
    [.27,.096,-.003],[.51,.092,.003],[.77,.084,0],[1,.075,-.007],
    [1.21,.087,-.008],[1.42,.084,-.006],[1.68,.072,.001],[1.86,.065,0],[2,.061,0]];
  const trouser=[[-.11,.104,0],[.14,.123,0],[.32,.124,.006],[.55,.115,.007],
    [.82,.095,.007],[1,.091,0],[1.24,.099,-.007],[1.42,.104,-.009],
    [1.68,.09,-.003],[1.88,.081,0],[2,.074,0]];
  function limbMesh(profile,upper,lower){
    const arm=profile===sleeve,rows=arm?42:52,n=18;
    const rings=Array.from({length:rows+1},(_,i)=>{
      const t=profile[0][0]+(2-profile[0][0])*i/rows;
      const hi=profile.findIndex(([end],j)=>j>0&&end>=t-1e-6);
      const [u,r,x]=profile[hi-1],[v,s,y]=profile[hi],q=(t-u)/(v-u);
      return [t<1?t*upper:upper+(t-1)*lower,r+(s-r)*q,.94*(r+(s-r)*q),x+(y-x)*q,t];
    });
    const mesh=section(rings,n,bind=>{
      const [x,y,z]=bind,a=Math.atan2(y,x),t=z<upper?z/upper:1+(z-upper)/lower;
      // Bias-cut wrinkles bunch at the elbow and boot. Offset the fold peaks
      // around the limb so that creases break up before forming a full ring.
      const bunch=.31+.64*Math.exp(-(((t-.93)/.32)**2))+.7*smooth((t-1.27)/.36);
      const phase=z*(arm?99:86)+2*Math.sin(a+z*12)+1.2*Math.cos(2*a-z*13);
      const fold=Math.cos(phase)*(.75+.42*Math.cos(3*a+z*16))+.42*Math.sin(phase*1.57-a);
      const seam=.003*Math.cos(6*a+z*3);
      const dr=.011*bunch*fold+seam;
      bind[0]+=Math.cos(a)*dr;bind[1]+=Math.sin(a)*dr;
      bind[2]+=.006*bunch*Math.sin(phase*.62+a);
      return {a:[bind[0],bind[1],bind[2]/upper],b:[bind[0],bind[1],(bind[2]-upper)/lower],
        w:smooth((bind[2]-upper)/.238+.5)};
    },(t,j)=>{
      if(arm&&t>1.68)return t<1.78?web:t<1.84?rust:ink;
      if(!arm&&t>1.79)return ink;
      if(!arm&&Math.abs(t-1)<.19)return web;
      if(arm&&t>.59&&t<.66)return web;
      if(j===4||j===13)return [[165,147,126],8];
      return j===7||j===10?[[179,164,143],8]:canvas;
    });
    // Cloth at the gusset remains partly attached to the ribs or pelvis.
    // The outer shoulder patch stays on the arm.
    for(const v of mesh.vertices)
      v.rootWeight=.58*smooth((.36-v.a[2])/.56);
    mesh.span=upper;
    return mesh;
  }
  const arm=limbMesh(sleeve,.295,.255),leg=limbMesh(trouser,.423,.423);
  function draw(list,world,mesh,parent,child,anchor){
    const {vertices,faces,n}=mesh;
    const points=vertices.map(({a,b,w,bind,rootWeight})=>{
      if(anchor&&rootWeight>0)return world(mix(parent(a),anchor(bind),rootWeight));
      if(w===0)return world(parent(a));
      if(w===1)return world(child(b));
      return world(mix(parent(a),child(b),w));
    });
    // Recompute smooth normals after deformation, including the soft folds.
    const normals=points.map((p,i)=>{
      const u=sub(points[i%n===n-1?i-n+1:i+1],points[i%n===0?i+n-1:i-1]);
      const v=sub(points[i+n]||p,points[i-n]||p);
      return unit(cross(u,v));
    });
    for(const {indices,color,mat} of faces){
      const [a,b,c,d]=indices;
      list.push({p:[points[a],points[b],points[c],points[d]],color,mat,
        normals:[normals[a],normals[b],normals[c],normals[d]]});
    }
  }
  // Rotate the rest axis onto the bone without introducing arbitrary twist.
  function transport(from,to,v){
    const axis=cross(from,to),q=cross(axis,v),r=cross(axis,q);
    const d=Math.max(.000001,1+from[0]*to[0]+from[1]*to[1]+from[2]*to[2]);
    return unit(v.map((x,i)=>x+q[i]+r[i]/d));
  }
  function frame(origin,along,front){
    const side=unit(cross(unit(along),front));
    return ([x,y,z])=>[
      origin[0]+front[0]*x+side[0]*y+along[0]*z,
      origin[1]+front[1]*x+side[1]*y+along[1]*z,
      origin[2]+front[2]*x+side[2]*y+along[2]*z];
  }
  function limb(list,world,kind,start,hinge,end,anchor,rigOnly=false){
    const u=sub(hinge,start),v=sub(end,hinge);
    const front=transport([0,0,-1],unit(u),[1,0,0]);
    const upper=frame(start,u,front),lower=frame(hinge,v,transport(unit(u),unit(v),front));
    if(!rigOnly)draw(list,world,kind==='leg'?leg:arm,upper,lower,anchor);
    const midAxis=unit(mix(unit(u),unit(v),.5));
    const pad=frame(hinge,midAxis,transport(unit(u),midAxis,front));
    const ua=unit(u),va=unit(v);
    const cosine=ua[0]*va[0]+ua[1]*va[1]+ua[2]*va[2];
    return {upper,lower,pad,compression:Math.min(1,Math.sqrt(Math.max(0,1-cosine))*.87),
      hang:Math.max(0,1-midAxis[2]*midAxis[2])};
  }
  function body(list,world,pose,waist,chest){
    const hip=([x,y,z])=>pose.hip([x,y+waist[1],z+waist[2]-.94]);
    const ribs=([x,y,z])=>pose.upper([x+chest[0]-.035,y+chest[1],z+chest[2]-1.30]);
    draw(list,world,trunk,hip,ribs);
  }
  return {body,limb,meshes:{trunk,arm,leg}};
})();
