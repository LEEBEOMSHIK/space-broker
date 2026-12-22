// Blender assemblies are exported in metres, relative to the gameplay grip sockets.
const FieldArms=(()=>{
  let library;
  const pool=new Map();
  const clamp=x=>Math.max(0,Math.min(1,x));

  // UV seams split vertices. Use the common triangle corners to pair glove poses.
  function pair(a,b){
    const match=new Int32Array(a.points.length).fill(-1);
    a.batches.forEach(({indices},i)=>{
      const target=b.batches[i].indices;
      if(target.length!==indices.length)throw Error('Incompatible glove topology');
      for(let j=0;j<indices.length;j++)match[indices[j]]=target[j];
    });
    if(match.includes(-1))throw Error('Unpaired glove vertex');
    a.morph={match,b};
  }
  async function prepare(){
    if(typeof fetch==='undefined')return;
    try{
      const response=await fetch('assets/eva/field-arms.glb?v=10');
      if(!response.ok)throw Error(response.status);
      const parts=SloCarrierModel.decode(await response.arrayBuffer(),true);
      pair(parts['rush.index'],parts['rush.press']);
      pair(parts['glove.index'],parts['glove.press']);
      pair(parts['glove.grasp'],parts['glove.open']);
      library=parts;
    }catch(error){console.warn('Blender field weapons',error)}
  }

  function place(list,world,at,name,key='',blend=0,paint=null,bend=null){
    const src=library[name],parts=list.eva??=[];
    const cacheKey=name+key;
    let mesh=pool.get(cacheKey);
    if(!mesh||parts.includes(mesh)){
      const vectors=()=>src.points.map(()=>[0,0,0]);
      mesh={p:vectors(),n:vectors(),ao:src.ao,uv:src.uv,wear:src.wear.map(v=>v+4),batches:src.batches.map(b=>({...b}))};
      pool.set(cacheKey,mesh);
    }
    if(paint)src.batches.forEach(({color},i)=>{
      if(color[0]===118&&color[1]===65&&color[2]===53)mesh.batches[i].color=paint;
    });
    const o=world(at(0,0,0)),axis=(...q)=>world(at(...q)).map((v,i)=>v-o[i]);
    const X=axis(1,0,0),Y=axis(0,1,0),Z=axis(0,0,1);
    const normal=v=>{const l=v[0]**2+v[1]**2+v[2]**2;return v.map(x=>x/l)};
    const A=normal(X),B=normal(Y),C=normal(Z);
    for(let i=0;i<src.points.length;i++){
      const point=src.points[i],n=src.normals[i],p=mesh.p[i],q=mesh.n[i];
      let [x,y,z]=point,[a,b,c]=n;
      if(blend){
        const j=src.morph.match[i],v=src.morph.b.points[j],w=src.morph.b.normals[j];
        x+=blend*(v[0]-x); y+=blend*(v[1]-y); z+=blend*(v[2]-z);
        a+=blend*(w[0]-a); b+=blend*(w[1]-b); c+=blend*(w[2]-c);
      }
      if(bend)[x,y,z]=bend(x,y,z);
      for(let d=0;d<3;d++){
        p[d]=o[d]+x*X[d]+y*Y[d]+z*Z[d];
        q[d]=a*A[d]+b*B[d]+c*C[d];
      }
    }
    mesh.raon=name.startsWith('rush.')||paint===PersonalModels.colors.rush;
    parts.push(mesh);
  }
  function helmet(list,world,head){
    place(list,world,(x,y,z)=>head([x*1.024,y,z*1.049-.04]),'rush.helm');
  }
  function yoke(list,world,upper){
    place(list,world,(x,y,z)=>upper([x*.83+.027,y,z*.91+1.512]),'rush.yoke');
    place(list,world,(x,y,z)=>upper([x,y,z*.88+1.37]),'rush.torso','',0,null,(x,y,z)=>{
      const rib=Math.min(1,Math.max(0,(-z+.045)/.218));
      return [x*(1-.13*rib),y*(1.026-.23*rib),z];
    });
  }
  function vambrace(list,world,chain,sign){
    const {elbow,wrist,palmHeel}=chain;
    const sub=(a,b)=>a.map((v,i)=>v-b[i]);
    const unit=v=>v.map(x=>x/Math.hypot(...v));
    const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
    place(list,world,(x,y,z)=>chain.shoulder.map((v,i)=>v+[x*.92-.009,sign*(y*.80-.009),z*.92-.019-.13*x][i]),'rush.pauldron',sign);
    place(list,world,chain.frame,'rush.knuckles',sign);
    const fore=sub(wrist,elbow),palm=sub(palmHeel,wrist);
    const X=unit(fore),Y=unit(cross([0,0,1],X)),Z=cross(X,Y);
    const pass=(p,a,b,c)=>(x,y,z)=>p.map((v,j)=>v+x*a[j]+y*b[j]+z*c[j]);
    // Tuck the flared opening over the existing sleeve at the elbow.
    place(list,world,pass(elbow,fore.map(x=>x/.27),Y.map(v=>v*.728),Z.map(v=>v*.731)),'rush.bracer',sign);
    const axis=unit(palm),side=unit(cross(Z,axis));
    place(list,world,pass(wrist,axis,side.map(v=>v*.86),cross(axis,side).map(v=>v*.9)),'rush.cuff',sign);
  }
  function glove(list,world,chain,id,kick,sign){
    const {trigger,loose}=chain.grasp;
    if(chain.grasp.sabre){
      place(list,world,chain.frame,'rush.curl',sign);
      vambrace(list,world,chain,sign);
      return;
    }
    if(id==='rush'&&trigger&&chain.press!=null){
      // Sculpted to the pistol grip. Only the trigger finger flexes.
      place(list,world,chain.frame,'rush.index',sign,chain.press);
      vambrace(list,world,chain,sign);
      return;
    }
    // Fit the cuff to the actual forearm rather than continuing the rigid
    // finger frame behind the palm when a long handle twists in the hand.
    let taper;
    if(!trigger&&chain.wrist){
      const origin=chain.frame();
      const project=dir=>{
        const axis=chain.frame(...dir);
        return axis.reduce((d,x,i)=>d+(x-origin[i])*(chain.wrist[i]-origin[i]),0);
      };
      const target=[project([1,0,0]),project([0,1,0]),project([0,0,1])];
      const delta=[target[0],target[1]-.033,target[2]+.106];
      taper=(x,y,z)=>{
        const u=clamp((-z-.041)/.065);
        const blend=u*u*(3-2*u);
        return [x+delta[0]*blend,y+delta[1]*blend,z+delta[2]*blend];
      };
    }
    place(list,world,chain.frame,trigger?'glove.index':'glove.grasp',sign,
      clamp(trigger?(kick||0)*2:loose||0),PersonalModels.colors[id],taper);
  }
  function draw({g,k,at,other,list,world}){
    const b=g.gasBattle,id=b.swarm.crew.major,w=b.swarm.personal;
    const slot=id+(k.tool===0?'.M':'.R');
    if(slot==='time.R'&&w.shots.some(s=>s.kind==='disc'))return;
    const part=(suffix,frame,key='',bend)=>place(list,world,frame,slot+suffix,key,0,null,bend);
    part('',at);
    if(id==='rush')part('',other,'offhand');
    const phase=PersonalRig.phase(k.fx,b.time);
    const spin=(a,pivot=0)=>(x,y,z)=>at(x+pivot,y*Math.cos(a)-z*Math.sin(a),z*Math.cos(a)+y*Math.sin(a));
    if(slot==='rush.R'){
      for(const sign of [1,-1]){
        const barrel=sign>0?at:other;
        const travel=typeof PersonalRig==='undefined'?0:PersonalRig.response(w,b.time,sign).slide;
        part('.slide',(x,y,z)=>barrel(x-travel,y,z),sign);
      }
    }
    switch(slot){
      case 'bot.M':{
        const {travel,spread}=PersonalRig.claw(phase,k.fx);
        for(let i=0;i<3;i++)part('.stage'+i,(x,y,z)=>at(x+travel*(i+(x-.455)/.175)/3,y,z));
        part('.claw',(x,y,z)=>at(x+.63+travel,y,z),'',(x,y,z)=>{
          const radius=Math.hypot(y,z)||1;
          const scale=1+spread*clamp((x-.06)/.38)*.137/radius;
          return [x,y*scale,z*scale];
        });
        break;
      }
      case 'well.M':{
        const rope=PersonalRig.flail(phase,b.time,w,k.fx,at);
        for(let j=0;j<7;j++){
          const p=rope[j],d=rope[j+1].map((v,i)=>v-p[i]);
          const yaw=Math.atan2(d[1],d[0]),pitch=Math.atan2(d[2],Math.hypot(d[0],d[1]));
          const c=Math.cos(yaw),s=Math.sin(yaw),h=Math.cos(pitch),r=Math.sin(pitch);
          part('.link',(u,v,t)=>{
            if(j%2)[v,t]=[t,-v];
            u+=.055;
            return at(p[0]+c*(u*h-t*r)-s*v,p[1]+s*(u*h-t*r)+c*v,p[2]+u*r+t*h);
          },j);
        }
        const [x,y,z]=rope[8],roll=phase*2*Math.PI;
        part('.orb',(u,v,t)=>at(x+u,y+v*Math.cos(roll)-t*Math.sin(roll),z+t*Math.cos(roll)+v*Math.sin(roll)));
        break;
      }
      case 'well.R':part('.gimbal',spin(1.75*b.time,.616));break;
      case 'life.M':
        part('.vine',at,'',(x,y,z)=>{
          const p=PersonalRig.lash(x/1.224,phase,k.fx);
          return [p[0],p[1]+y,p[2]+z];
        });break;
      case 'wall.M':part('.rams',(x,y,z)=>at(x+PersonalRig.piston(phase),y,z));break;
      case 'wall.R':part('.rotor',spin(w.rotor||0));break;
    }
  }
  return {loading:prepare(),get ready(){return !!library},glove,draw,helmet,yoke};
})();
