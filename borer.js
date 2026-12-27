// Rigid machinery with two independently skinned gloves in local grip space.
const SloBorer=(()=>{
  const parts=new Map(),buffers=new Map();
  const moving=new Map();
  function faces(name){
    if(!parts.has(name)){
      const asset=BorerAsset.parts[name]?BorerAsset:CollectorAsset;
      const [rest,indices,rig]=asset.parts[name];
      // Continue the first-person liner behind the elbow when the eye
      // pitches down over the intake. Preserve the wrist and plate lengths.
      const vertices=name==='cuff'?rest.map(([x,y,z])=>[x<-.06?x-.20:x,y,z]):
        rig?rest.map(p=>p.slice()):rest;
      if(rig)moving.set(name,{rest,vertices,...rig});
      parts.set(name,indices.map(([material,...ids])=>{
        const [color,mat]=asset.palette[material];
        return {p:ids.map(i=>vertices[i]),color,mat};
      }));
    }
    return parts.get(name);
  }
  function smooth(t){
    const a=Math.min(1,Math.max(0,t));return a*a*(3-2*a);
  }
  function response(k){
    const fx=k.fx?.vein?k.fx:null;
    const t=fx?.runTime||0,age=fx?.vein.cut.age||0;
    // The supporting arm takes each axial kick before the elbow settles.
    // Release pressure over the last part of the coast, not between bites.
    const hold=fx?smooth(fx.life/(fx.broken?.30:.12)):0;
    const pulse=delay=>{
      const u=Math.max(0,age-delay);
      return Math.sin(u*39)*Math.exp(-u*18)*hold*(fx?.broken?1.48:1);
    };
    const speed=(k.drillSpeed||0)/20.6,phase=k.drillAngle||0;
    const buzz=speed*Math.sin(phase*2);
    const fingers=side=>[0,1,2,3,4].map(i=>{
      const trigger=side>0&&i===0;
      const lag=(side>0?[0,.025,.041,.063,.04]:[.04,.01,.026,.057,.068])[i];
      const close=smooth((t-lag)/(trigger ? .075 : .138))*hold;
      const squeeze=trigger ? 1 : .88+.25*pulse(.008+lag)+.035*buzz;
      return Math.min(1,close*squeeze);
    });
    return {left:fingers(-1),right:fingers(1),kick:pulse(0),wrist:pulse(.016),
      elbow:pulse(.038),buzz,torque:speed*Math.cos(phase)};
  }
  function sampling(k){
    const gas=k.module==='gas',fill=gas?k.gasFill||0:(k.liquidLitres||0)/4;
    const v=k.valve||0,angle=k.rotor||0,speed=k.motor||0;
    const load=smooth(v),stroke=gas?(k.pumpTime||0)*13:angle;
    // The liquid pump has a long stroke. The compressor pulses faster
    // against a rising back pressure and its rotor coasts after release.
    const force=load*(gas?.35+.65*fill:.74);
    const pulse=delay=>force*Math.sin(stroke-delay);
    const buzz=Math.sin(2*angle)*speed/27;
    function close(sign){
      const lead=sign>0;
      return [0,1,2,3,4].map(i=>{
        if(lead&&i===0)return smooth(v*2.6);
        const delay=(lead?[0,.08,.15,.24,.12]:[.26,.13,.2,.32,.35])[i];
        const tighten=smooth((v-delay)/.63);
        const grip=lead?.72:.64+.17*force;
        return Math.min(1,tighten*(grip+(lead?.085:.17)*pulse(.32+i*.15)+.03*buzz));
      });
    }
    return {module:gas?'compressor':'siphon',angle,fill,load,force,buzz,
      right:close(1),left:close(-1),torque:buzz,wrist:pulse(.34),elbow:pulse(.79),
      kick:pulse(0),nozzle:gas?.545:.559};
  }
  function flex(name,tension){
    const shape=faces(name);
    const {rest,vertices,pivots,weights}=moving.get(name);
    const side=name==='right'?1:-1;
    // Compose the three hinge rotations about their Blender rest pivots.
    // The final column raises the thumb as it opens in opposition.
    const matrices=pivots.map(()=>null);
    for(let digit=0;digit<5;digit++){
      const slack=1-tension[digit],thumb=digit===4;
      const range=thumb?[-.11,-.155,-.106]:[.158,.23,.14];
      const gain=thumb?1:(side>0?[1.17,.41,.43,.72]:[.83,.44,.51,.94])[digit];
      let c=1,s=0,dx=0,dy=0,dz=0;
      for(let j=0;j<3;j++){
        const index=digit*3+j,[x,y]=pivots[index];
        const a=side*range[j]*slack*gain,ca=Math.cos(a),sa=Math.sin(a);
        const u=c*ca-s*sa,v=s*ca+c*sa;
        dx+=(c-u)*x-(s-v)*y;dy+=(s-v)*x+(c-u)*y;
        dz+=slack*(thumb?.0029:(1.45-digit)*.00075);
        c=u;s=v;
        matrices[index]=[c,s,dx,dy,dz];
      }
    }
    for(let i=0;i<vertices.length;i++){
      if(!weights[i].length)continue;
      const [x,y,z]=rest[i],p=vertices[i];
      let u=x,v=y,h=z;
      for(const [joint,w] of weights[i]){
        const [c,s,dx,dy,dz]=matrices[joint];
        u+=w*((c-1)*x-s*y+dx);v+=w*(s*x+(c-1)*y+dy);h+=w*dz;
      }
      // Keep the compressed palm outside the rubber cylinder.
      const r=Math.hypot(u,v),limit=Math.min(.025,Math.hypot(x,y));
      const scale=r<limit?limit/Math.max(1e-6,r):1;
      p[0]=u*scale;p[1]=v*scale;p[2]=h;
    }
    return shape;
  }
  function grip(sign){return sign>0?[0,0,-.146]:[.214,-.217,-.057]}
  function assemble(at,length,angle,pressure,submit){
    submit(pressure.module?'manifold':'drive',at(0));
    submit('trigger',at(.024+.011*(1-pressure.right[0]),0,-.102));
    if(!pressure.module)submit('fan',at(0),1,angle);
    for(const sign of [1,-1])submit(sign>0?'right':'left',at(...grip(sign)));
    if(pressure.module){
      const {module,angle,fill,kick}=pressure,level=.178*fill;
      submit(module,at(0));
      if(level>.0001)submit(module+'Level',at(.001),level);
      submit(module+'Float',at(.001+level));
      submit('dial',at(-.126),1,Math.PI*(7/6-4*fill/3)+kick*.055);
      if(module==='compressor')submit('impeller',at(0),1,angle);
      else submit('piston',at(.361+.036*(1-Math.cos(angle))));
      return;
    }
    const stop=length-.34,extension=(stop-.264)/3;
    for(let i=0;i<3;i++){
      const start=.264+i*extension;
      submit('feed'+i,at(start),extension+.012);
      submit('seal'+i,at(start+extension));
    }
    submit('cutter',at(length),1,angle);
  }
  function cuff(elbow,wrist,queue,mesh){
    const axis=wrist.map((v,i)=>v-elbow[i]),scale=Math.hypot(...axis)/.30;
    const a=Math.atan2(axis[1],axis[0]),pitch=Math.atan2(axis[2],Math.hypot(axis[0],axis[1]));
    const c=Math.cos(a),s=Math.sin(a),p=Math.cos(pitch),q=Math.sin(pitch);
    const at=(x,y=0,z=0)=>[elbow[0]+c*(x*p-z*q)-s*y,elbow[1]+s*(x*p-z*q)+c*y,elbow[2]+x*q+z*p];
    if(queue)queue.push({at,cuffScale:scale});
    else mesh(faces('cuff'),([x,y,z])=>at(x*scale,y,z));
  }
  function model(at,length,angle,queue,mesh,pressure){
    // Store one local mount per pose, not thousands of transformed vertices.
    if(queue){queue.push({at,length,angle,pressure});return}
    assemble((f,s=0,z=0)=>[f,s,z],length,angle,pressure,(id,[f,s,z],scale=1,roll=0)=>{
      const c=Math.cos(roll),b=Math.sin(roll);
      const shape=pressure[id]?flex(id,pressure[id]):faces(id);
      mesh(shape,([x,y,h])=>at(f+x*scale,s+y*c-h*b,z+y*b+h*c));
    });
  }
  function draw(queue,origin,yaw,fx){
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const flash=fx?.vein&&!fx.released ? Math.exp(-fx.vein.cut.age*16)*.46 : 0;
    for(const {at,length,angle,cuffScale,pressure} of queue){
      const zero=at(0),[x,y,z]=at(1).map((v,i)=>v-zero[i]);
      const pitch=Math.atan2(z,Math.hypot(x,y)),heading=yaw+Math.atan2(y,x);
      function submit(id,[f,r,h],scale=1,roll=0){
        if(pressure?.[id])buffers.set(id,SceneGraphics.build(flex(id,pressure[id]),buffers.get(id)));
        else if(!buffers.has(id))buffers.set(id,SceneGraphics.build(faces(id)));
        SceneGraphics.draw(buffers.get(id),[origin[0]+c*f-s*r,origin[1]+s*f+c*r,origin[2]+h],
          [scale,1,1],pitch,roll,heading,id==='cutter'?[flash,flash*.45,flash*.13]:undefined);
      }
      if(cuffScale)submit('cuff',zero,cuffScale);
      else assemble(at,length,angle,pressure,submit);
    }
  }
  // A short tangent out of the coupling keeps the hose off the front grip.
  function drawHose(start,axis,end,phase,extension){
    const span=Math.hypot(...end.map((x,i)=>x-start[i]));
    const curve=u=>start.map((x,i)=>{
      const a=Math.min(.38,span*.21)*axis[i];
      const b=end[i]-x;
      return x+3*a*u*(1-u)**2+(b-(i===2?-.28:.19*b))*3*u*u*(1-u)+b*u**3;
    });
    const count=Math.max(1,Math.ceil(span*extension/.057));
    for(const id of ['hose','inlet']){
      if(!buffers.has(id))buffers.set(id,SceneGraphics.build(faces(id)));
    }
    let p=start;
    for(let j=1;j<=count;j++){
      const u=extension*j/count,q=curve(u),d=q.map((x,i)=>x-p[i]);
      const pitch=Math.atan2(d[2],Math.hypot(d[0],d[1])),yaw=Math.atan2(d[1],d[0]);
      const glint=.32*Math.max(0,Math.sin(u*span*18+phase*13))**6;
      SceneGraphics.draw(buffers.get('hose'),p,[Math.hypot(...d)/.06,1,1],pitch,0,yaw,[0,glint,glint]);
      if(j===count)SceneGraphics.draw(buffers.get('inlet'),q,[1,1,1],pitch,0,yaw);
      p=q;
    }
  }
  return {grip,model,draw,cuff,response,sampling,drawHose};
})();
