// Indexed Blender pieces are fitted to the same sockets as the field pilot.
// The editable rest pose has an 810 mm inseam. Scale bone lengths, not widths.
const FieldTailoring=(()=>{
  const ids=['rush','gun','bot','matter','well','life','wall','time'];
  const coats=new Set(['gun','matter','well','life','time']);
  let library;
  function decode(data){
    const meshes=SloCarrierModel.decode(data,true);
    for(const id of ids){
      for(const part of ['body','helmet','leg','boot','sleeve',...(coats.has(id)?['coat']:[])]){
        const key=id+'.'+part,m=meshes[key],size=m?.points.length;
        if(!size||m.normals.length!==size||m.uv.length!==size||m.ao.length!==size*3||
          m.wear.length!==size||!m.batches.length)throw Error('Incomplete pattern '+key);
      }
    }
    return meshes;
  }
  const loading=fetch('assets/eva/field-crew.glb?v=6').then(r=>{
    if(!r.ok)throw Error('Field wardrobe '+r.status);
    return r.arrayBuffer();
  }).then(buffer=>{library=decode(buffer)}).catch(e=>console.warn('Using standard field patterns',e));
  const diff=(a,b)=>a.map((x,i)=>x-b[i]);
  const norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)};
  const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
  const smooth=u=>u<=0?0:u>=1?1:u*u*(3-2*u);
  function frame(at){
    const p=at([0,0,0]);
    return {p,x:diff(at([1,0,0]),p),y:diff(at([0,1,0]),p),z:diff(at([0,0,1]),p)};
  }
  function bone(start,end,side,sign,offset){
    const delta=diff(start,end),z=delta.map(k=>k/.405),x=norm(cross(side,z)),y=norm(cross(z,x));
    return {p:start.map((k,i)=>k+z[i]*offset),x,y:y.map(k=>k*sign),z};
  }
  // Pool per wearer and mirrored side. SceneGraphics.build copies to the
  // vertex buffer synchronously before the next combat pose.
  const posed=new Map();
  function emit(list,name,side,from,to,weight,deflect){
    const src=library[name],key=name+side,count=src.points.length;
    let mesh=posed.get(key);
    if(!mesh){
      const vectors=()=>Array.from({length:count},()=>[0,0,0]);
      mesh={name,p:vectors(),n:vectors(),batches:src.batches,uv:src.uv,wear:src.wear,ao:src.ao};
      posed.set(key,mesh);
    }
    for(let i=0;i<count;i++){
      const v=src.points[i],n=src.normals[i],p=mesh.p[i],normal=mesh.n[i];
      const w=to?weight(v[2]):0;
      const a=w===1?to:from;
      let x=v[0],y=v[1],z=v[2];
      if(deflect){
        const q=deflect(v);
        x+=q[0];y+=q[1];z+=q[2];
      }
      for(let j=0;j<3;j++){
        let u=a.x[j],b=a.y[j],c=a.z[j],o=a.p[j];
        if(w>0&&w<1){
          u+=(to.x[j]-u)*w;b+=(to.y[j]-b)*w;
          c+=(to.z[j]-c)*w;o+=(to.p[j]-o)*w;
        }
        p[j]=x*u+y*b+z*c+o;
        normal[j]=n[0]*u+n[1]*b+n[2]*c;
      }
    }
    list.eva.push(mesh);
    return mesh;
  }
  // Unwrap the moving shoulders onto a conical grid around the neckline.
  // Each cell stores the furthest surface along an outward/upward diagonal.
  // This includes the Blender guard rims and seams, even during an arm lift.
  function shoulderFit(chest){
    const cols=48,rows=24,scale=cols/(2*Math.PI);
    const envelope=new Float32Array(cols*rows);
    const u=cross(chest.y,chest.z),v=cross(chest.z,chest.x),w=cross(chest.x,chest.y);
    const inv=1/(u[0]*chest.x[0]+u[1]*chest.x[1]+u[2]*chest.x[2]);
    function sample(p){
      const a=p[0]-chest.p[0],b=p[1]-chest.p[1],c=p[2]-chest.p[2];
      const z=(a*w[0]+b*w[1]+c*w[2])*inv-1.36;
      if(z<-.205)return;
      const x=(a*u[0]+b*u[1]+c*u[2])*inv,y=(a*v[0]+b*v[1]+c*v[2])*inv;
      const radius=Math.sqrt(x*x+y*y);
      if(radius<.125)return;
      const col=scale*Math.atan2(y,x)+cols,row=(radius*.72-z+.15)*30;
      const h=radius+.72*z;
      for(let j=Math.max(0,Math.floor(row)-1);j<=Math.min(rows-1,row+2);j++){
        for(let i=Math.floor(col)-1;i<=col+2;i++){
          const at=j*cols+i%cols;
          // A continuous, broad contact pad prevents flicker across bin edges.
          const d=(i-col)**2+(j-row)**2;
          envelope[at]=Math.max(envelope[at],h+.026-.009*d);
        }
      }
    }
    function cover([x,y,z]){
      const r=Math.hypot(x,y),col=scale*Math.atan2(y,x)+cols;
      const row=(r*.72-z+1.51)*30;
      let top=0;
      for(let j=Math.max(0,Math.floor(row)-3);j<=Math.min(rows-1,row+4);j++){
        for(let i=Math.floor(col)-3;i<=col+4;i++){
          top=Math.max(top,envelope[j*cols+i%cols]-.005*((i-col)**2+(j-row)**2));
        }
      }
      const delta=top-r-.72*(z-1.36);
      const lift=.5*(delta+Math.sqrt(delta*delta+.00012))/(1+.72**2);
      return [x*(1+lift/r),y*(1+lift/r),z+.72*lift];
    }
    return {sample,cover};
  }
  function fit(list,world,hip,upper,r,g){
    if(!library||!list.eva||!ids.includes(r.id))return null;
    const name=r.id+'.',base=frame(v=>world(hip(v))),chest=frame(v=>world(upper(v)));
    const cloth=coats.has(r.id)&&typeof FieldCloth!=='undefined'&&FieldCloth.begin(g,r);
    const knees=[];
    const shoulders=['gun','time','matter'].includes(r.id)?shoulderFit(chest):null;
    function leg(sign,thigh,knee,heel,shoe){
      const a=world(thigh),b=world(knee),c=world(heel);
      const foot=frame(([x,y,z])=>world(shoe([x,y*sign,z])));
      const dir=norm(base.y.map((y,i)=>y+foot.y[i]*sign));
      const top=bone(a,b,dir,sign,0),bottom=bone(b,c,dir,sign,.405);
      if(cloth){
        const radius={gun:.119,life:.159,matter:.139,well:.111,time:.106}[r.id];
        cloth.capsule(a,b,radius);
        cloth.capsule(b,c,radius*.84);
      }
      knees.push([diff(b,a),diff(c,a)]);
      emit(list,name+'leg',sign,top,bottom,z=>smooth((-z-.318)/.174));
      emit(list,name+'boot',sign,foot);
    }
    function sleeve(sign,root,elbow,wrist){
      const a=world(root),b=world(elbow),c=world(wrist);
      // Transport the shoulder frame along the two bones. Using world up
      // here would flip the cuff when a hand points toward the camera.
      function segment(start,end,prior,offset){
        const d=diff(start,end),axis=norm(d),old=norm(prior.z);
        const v=cross(old,axis),cos=old.reduce((sum,x,i)=>sum+x*axis[i],0);
        const t=cross(v,prior.x),s=cross(v,t);
        const x=norm(prior.x.map((x,i)=>x+t[i]+s[i]/Math.max(.001,1+cos)));
        const y=norm(cross(axis,x)).map(y=>y*sign);
        return {p:start.map((k,i)=>k+d[i]*offset),x:norm(cross(y,axis)).map(k=>k*sign),
          y,z:d.map(x=>x/.326)};
      }
      const top=segment(a,b,chest,0),fore=segment(b,c,top,1);
      const cap=frame(([x,y,z])=>world(upper([x+.035,(y+r.chest*1.083)*sign,1.395+z])));
      // Fade the clavicle edge into the chest. Keep the outer deltoid and
      // all hard inserts on the raised arm side of the transition.
      const dual=r.id==='rush'&&g.gasBattle?.swarm?.personal&&g.gasBattle.kit.tool===1&&typeof FieldArms!=='undefined'&&FieldArms.ready;
      // Fan the raglan pleats towards the inside of the bend. Use the
      // authored sleeve coordinates so its seams move with the fabric.
      const flex=r.id==='well'?smooth((.645-Math.hypot(...diff(a,c)))/.25):0;
      const underlay=dual?([x,y,z])=>{
        const trim=.325+.125*smooth((-z-.334)/.067)+.036*smooth((z+.182)/.097);
        return [-trim*x,-trim*y,0];
      }:flex?([x,y,z])=>{
        const gather=flex*smooth((z+.5)/.124)*smooth((-.076-z)/.151);
        const phase=(z+.318+.027*Math.sin(24*x+8*y)+.012*flex)*117;
        const fold=(.113*Math.sin(phase)-.041*Math.sin(phase*2+.52))*gather;
        return [x*fold,y*fold,.007*gather*Math.cos(phase)];
      }:null;
      const mesh=emit(list,name+'sleeve',sign,top,fore,z=>smooth((-z-.258)/.136),underlay);
      const points=library[mesh.name].points;
      for(let i=0;i<points.length;i++){
        const [x,y,z]=points[i];
        if(z<-.112)continue;
        const w=smooth((z+.112)/.196)*smooth((.025-y)/(r.arm*1.25));
        if(!w)continue;
        for(let k=0;k<3;k++){
          const pos=cap.p[k]+cap.x[k]*x+cap.y[k]*y+cap.z[k]*z;
          mesh.p[i][k]+=(pos-mesh.p[i][k])*w;
          const n=library[mesh.name].normals[i];
          mesh.n[i][k]+=(cap.x[k]*n[0]+cap.y[k]*n[1]+cap.z[k]*n[2]-mesh.n[i][k])*w;
        }
      }
      if(shoulders){
        for(let i=0;i<points.length;i++)if(points[i][2]>-.29)shoulders.sample(mesh.p[i]);
      }
      if(r.id==='bot'||r.id==='life'){
        const v=[0,.15,-.452];
        return wrist.map((_,k)=>fore.p[k]+fore.y[k]*v[1]+fore.z[k]*v[2]);
      }
    }
    function body(){
      // Ease the raised pelvic frame into the ribs over a longer interval.
      // Compressing the whole rise at the belt folds the front under itself.
      const blend=r.pelvisLift?z=>smooth((z-.978)/.386):z=>smooth((z-.953)/.235);
      emit(list,name+'body',0,base,chest,blend);
      if(!coats.has(r.id))return;
      if(cloth){
        const key=name+'coat';
        cloth.coat(library[key],emit(list,key,0,base),base);
        return;
      }
      const reach=knees.map(([k,h])=>[k,h].map(v=>v.reduce((sum,x,i)=>sum+x*base.x[i],0)));
      const delta=[0,0,0];
      emit(list,name+'coat',0,base,null,null,([x,y,z])=>{
        const hem=smooth((1.04-z)/.46),side=smooth(.5+3*y),front=smooth((x+.14)/.35);
        const knee=reach[0][0]*(1-side)+reach[1][0]*side;
        const foot=reach[0][1]*(1-side)+reach[1][1]*side;
        const swing=knee+(foot-knee)*smooth((.56-z)/.4);
        const shift=Math.max(0,swing-.066)*front+Math.min(0,swing+.08)*(1-front);
        delta[0]=hem*(shift*1.05-r.gait*.068*(1-front)+.027*r.wave*Math.sin(8*y));
        delta[1]=hem*(r.wave*.034+Math.sign(y)*Math.min(.042,Math.abs(swing)*.15));
        delta[2]=hem*(Math.abs(shift)*.27+.028*r.gait);
        return delta;
      });
    }
    function helmet(head){
      emit(list,name+'helmet',0,frame(p=>world(head(p))));
    }
    return {leg,body,helmet,sleeve,cloth,cover:shoulders?.cover};
  }
  return {fit,loading,decode,get ready(){return !!library}};
})();
