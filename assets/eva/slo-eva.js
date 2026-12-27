// Slo EVA. Blender exports bind-space metres. The game owns the animated
// sockets, including mirrored limbs, glove placement and heel roll.
const SloEVA=(()=>{
  const slots=['helmet','body','sleeve','leg','reader','harness','belt','pack','patch','wrist','pocket','fieldBand','knee','boot','glove','grip'];
  let parts=null;
  function decode(buffer){
    const model=SloCarrierModel.decode(buffer,true);
    for(const name of slots){
      const part=model[name];
      if(!part?.points.length||part.uv.length!==part.points.length||part.wear.length!==part.points.length||part.ao.length!==3*part.points.length||part.normals.length!==part.points.length)
        throw Error('Missing EVA channel '+name);
    }
    model.sleeve.drape=drape(model.sleeve,true);
    model.leg.drape=drape(model.leg,false);
    if(typeof SuitCloth!=='undefined')for(const key of ['sleeve','leg','body','harness'])
      model[key].binding=SuitCloth.bind(model[key],key);
    return model;
  }
  const loading=fetch('assets/eva/slo-eva.glb?v=6').then(r=>{
    if(!r.ok)throw Error('EVA '+r.status);
    return r.arrayBuffer();
  }).then(buffer=>{parts=decode(buffer)}).catch(e=>console.warn('Using built-in suit',e));
  const blend=(a,b,t)=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2])];
  const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
  // Sample each bone once. Transform indexed positions and normals before
  // expanding triangles for the shared dynamic mesh buffer.
  function frame(transform,world){
    const place=p=>world(transform(p)),o=place([0,0,0]);
    const col=p=>place(p).map((x,i)=>x-o[i]);
    const a=col([1,0,0]),b=col([0,1,0]),c=col([0,0,1]);
    function map([x,y,z],vector){
      return [x*a[0]+y*b[0]+z*c[0]+(vector?0:o[0]),
              x*a[1]+y*b[1]+z*c[1]+(vector?0:o[1]),
              x*a[2]+y*b[2]+z*c[2]+(vector?0:o[2])];
    }
    return map;
  }
  // Precompute two pose correctives per vertex. Sleeves gather on the
  // positive X side of the elbow, trousers at the back of the knee.
  // Evaluate the displacement at seam vertices too, not just on the shell.
  function drape(mesh,sleeve){
    const data=new Float32Array(mesh.points.length*7);
    const axis=sleeve?1:-1,hinge=sleeve?.295:.423,end=sleeve?.435:.706;
    function fold(x,y,z){
      const theta=Math.atan2(y,x),q=z+hinge;
      const inside=smooth(.47+axis*x*6.6);
      const zone=Math.exp(-((q/.117)**2));
      const phase=q*120+1.7*Math.sin(theta+q*12)+.76*Math.cos(3*theta);
      // A compressed inner pleat, a broader pulled outer panel, and
      // gathering where fabric lands on the cuff or padded boot collar.
      const valley=.76*Math.cos(phase)-.24*Math.cos(2*phase);
      const ridge=.011*inside*valley-.004*(1-inside);
      const cuff=Math.exp(-(((z+end)/.048)**2));
      return zone*ridge+cuff*.005*Math.sin(z*92+theta*2);
    }
    for(let i=0;i<mesh.points.length;i++){
      const [x,y,z]=mesh.points[i],k=i*7,r=Math.max(.04,Math.hypot(x,y));
      const [nx,ny]=mesh.normals[i],out=(nx*x+ny*y)/r;
      const radius=fold(x,y,z);
      data[k]=x/r*radius;data[k+1]=y/r*radius;
      data[k+2]=-Math.max(0,radius)*.57;
      // First-order inverse transpose for the normal of the changing fold.
      data[k+3]=-out*(fold(x+.001,y,z)-fold(x-.001,y,z))*500;
      data[k+4]=-out*(fold(x,y+.001,z)-fold(x,y-.001,z))*500;
      data[k+5]=-out*(fold(x,y,z+.001)-fold(x,y,z-.001))*500;
      data[k+6]=.012*smooth((-z-.065)/.12)*smooth((end+.014+z)/.10);
    }
    return data;
  }
  function hand(list,world,handFrame,relaxed,curl=0){
    const transform=frame(([x,y,z])=>handFrame(x,y,-z),world);
    // Curl the fingers under the palm without moving the wrist seal.
    fit(list,relaxed?'glove':'grip',transform,null,null,null,{curl});
  }
  function fit(list,name,from,to=null,weight=null,tint=null,pose=null,ankle=null,cloth=null,side=1,shared=null){
    const {points,normals,batches,ao,uv,wear,drape}=parts[name];
    const p=new Array(points.length),n=new Array(points.length);
    for(let i=0;i<p.length;i++){
      let v=points[i],normal=normals[i];
      if(name==='glove'&&pose.curl&&v[2]<.008){
        const [x,y,z]=v,[nx,ny,nz]=normal;
        const a=-pose.curl*smooth((.008-z)/.068)*(1-smooth((x-.041)/.022));
        const c=Math.cos(a),s=Math.sin(a);
        v=[x,.012+(y-.012)*c-z*s,(y-.012)*s+z*c];
        normal=[nx,ny*c-nz*s,ny*s+nz*c];
      }
      const t=weight?weight(v[2]):0;
      if(drape){
        const k=i*7,c=pose.compression;
        v=[v[0]+c*drape[k],v[1]+c*drape[k+1],v[2]+c*drape[k+2]];
        normal=[normal[0]+c*drape[k+3],normal[1]+c*drape[k+4],normal[2]+c*drape[k+5]];
      }
      if(t===0||t===1){
        const f=t?to:from;
        p[i]=f(v,false);n[i]=f(normal,true);
      }else{
        p[i]=blend(from(v,false),to(v,false),t);
        n[i]=blend(from(normal,true),to(normal,true),t);
      }
      if(drape)p[i][2]-=pose.hang*drape[i*7+6];
      // Fabric tucked into the collar follows the shoe, not the swinging shin.
      if(ankle&&v[2]<-.68){
        const a=smooth((-v[2]-.68)/.092);
        p[i]=blend(p[i],ankle(v,false),a);
        n[i]=blend(n[i],ankle(normal,true),a);
      }
    }
    if(shared||cloth&&drape){
      const offset=shared||cloth.solve(name,side,from,to,weight,ankle);
      SuitCloth.deform(parts[name].binding,offset,p,n);
    }
    if(list.eva){
      list.eva.push({name,p,n,batches,tint,ao,uv,wear});
      return;
    }
    for(const {indices,color,mat} of batches){
      for(let j=0;j<indices.length;j+=3){
        const a=indices[j],b=indices[j+1],c=indices[j+2];
        list.push({p:[p[a],p[b],p[c]],normals:[n[a],n[b],n[c]],color:tint||color,mat,
          uv:[uv[a],uv[b],uv[c]],wear:[wear[a],wear[b],wear[c]],
          ao:[ao[a*3],ao[b*3],ao[c*3]]});
      }
    }
  }
  function draw(list,world,stage,pose,bob,rig,cloth){
    const socket=f=>frame(([x,y,z])=>f([x,y,z+bob]),world);
    const ribs=socket(pose.upper),waist=socket(pose.hip);
    const dark=[30,42,49];
    fit(list,'helmet',frame(([x,y,z])=>pose.head([x+.014,y*.985,1.55+(z-1.55)*.956+bob+.012]),world));
    fit(list,'reader',ribs);
    const bend=z=>smooth((z-.997)/.273);
    const jacket=cloth?.solve('body',1,waist,ribs,bend);
    fit(list,'body',waist,ribs,bend,stage>=4?dark:stage===2?[50,60,67]:null,null,null,null,1,jacket);
    if(stage===1){
      fit(list,'belt',frame(([x,y,z])=>pose.hip([x,y,z+bob+.052]),world));
      fit(list,'pack',ribs);
      fit(list,'harness',waist,ribs,bend,null,null,null,null,1,jacket);
    }
    for(const {arm,leg,boot,sign,handFrame,relaxed,curl,externalHand} of rig){
      const limb=(f,len,start=0)=>frame(([x,y,z])=>f([x,-sign*y,(-z-start)/len]),world);
      const upper=limb(arm.upper,.295),fore=limb(arm.lower,.255,.295);
      const thigh=limb(leg.upper,.423),shin=limb(leg.lower,.423,.423);
      const tint=stage===5||stage===4&&sign<0?dark:null;
      fit(list,'sleeve',upper,fore,z=>smooth((-z-.206)/.178),tint,arm,null,cloth,sign);
      const ankle=frame(([x,y,z])=>boot([x,y*sign,z+.846]),world);
      fit(list,'leg',thigh,shin,z=>smooth((-z-.318)/.21),tint,leg,ankle,cloth,sign);
      if(!externalHand)hand(list,world,handFrame,relaxed,curl);
      fit(list,'boot',frame(([x,y,z])=>boot([x*1.035,y*sign,z]),world));
      if(stage===1){
        fit(list,'patch',upper);
        fit(list,'wrist',limb(arm.lower,.255));
        fit(list,sign>0?'pocket':'fieldBand',frame(([x,y,z])=>leg.upper([x+.004,-sign*y,(-z+.014)/.423]),world));
        fit(list,'knee',limb(leg.pad,1));

      }
    }
  }
  return {draw,hand,loading,decode,get ready(){return !!parts}};
})();
