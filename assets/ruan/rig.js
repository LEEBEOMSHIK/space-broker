// Local TripoSR mesh with a custom three-digit hand rig. All transforms are
// absolute in the Slo frame, with each pivot carried by its parent.
const RuanRig=(()=>{
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const sub=(a,b)=>a.map((x,i)=>x-b[i]);
  const add=(a,b)=>a.map((x,i)=>x+b[i]);
  const mul=(v,k)=>v.map(x=>x*k);
  const unit=v=>mul(v,1/(Math.hypot(...v)||1));
  const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
  const turn=(m,p)=>m.map(row=>dot(row,p));
  const transpose=m=>m.map((_,i)=>m.map(r=>r[i]));
  const product=(a,b)=>transpose(transpose(b).map(col=>turn(a,col)));
  const I=[[1,0,0],[0,1,0],[0,0,1]];
  function rotate(axis,t){
    const n=unit(axis),c=Math.cos(t),s=Math.sin(t);
    return transpose(I.map(v=>add(add(mul(v,c),mul(cross(n,v),s)),mul(n,dot(v,n)*(1-c)))));
  }
  function basis(along,side){
    const a=unit(along),b=unit(cross(a,side));
    return [a,cross(b,a),b];
  }
  const orient=(a,b,c,d)=>product(transpose(basis(c,d)),basis(a,b));
  const smooth=t=>(t=Math.min(1,Math.max(0,t)),t*t*(3-2*t));
  function decode(buffer){
    const header=new DataView(buffer);
    if(header.getUint32(0,true)!==0x46546c67||header.getUint32(8,true)!==buffer.byteLength)
      throw Error('Invalid local merchant GLB');
    const len=header.getUint32(12,true);
    const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,len)));
    const primitive=doc.meshes[0].primitives[0];
    function data(index){
      const a=doc.accessors[index],v=doc.bufferViews[a.bufferView];
      const T={5121:Uint8Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
      return new T(buffer,28+len+v.byteOffset,v.byteLength/T.BYTES_PER_ELEMENT);
    }
    const attrib=Object.fromEntries(Object.entries(primitive.attributes).map(([name,index])=>[name,data(index)]));
    const inverse=data(doc.skins[0].inverseBindMatrices),joints={};
    const bones=doc.skins[0].joints.map((id,index)=>{
      const i=index*16+12;
      const b={index,name:doc.nodes[id].name,origin:[-inverse[i],inverse[i+2],-inverse[i+1]]};
      joints[b.name]=b;return b;
    });
    if(bones.length!==33||!joints['outer3.L']||!joints['thumb2.R']||!attrib._PORTRAIT)throw Error('Unexpected merchant bind');
    return {attrib,indices:data(primitive.indices),bones,joints,rows:new Float32Array(bones.length*12)};
  }
  function pose(rig,time,cue={}){
    const {joints:j,rows}=rig;
    const {read=0,scan=0,assess=0,bid=0}=cue;
    function set(b,parent,m){
      b.rotation=m;
      b.pivot=parent?add(turn(parent.rotation,b.origin),parent.offset):b.origin;
      b.offset=sub(b.pivot,turn(m,b.origin));
      for(let k=0;k<3;k++)rows.set([...m[k],b.offset[k]],b.index*12+k*4);
    }
    set(j.root,null,I);
    const phase=(time+7)%8;
    const reach=d=>smooth((phase-d)/1.15)*(1-smooth((phase-3.1-d)/1.34));
    function present(delay){
      const idle=reach(delay)*(1-read)*(1-assess)*(1-bid);
      const age=cue.bidAge;
      const reveal=age==null?1:smooth((age-delay)/.69)*(1-.38*smooth((age-delay-1.96)/.77));
      return Math.max(idle,bid*reveal);
    }
    const offer=present(0);
    set(j.chest,j.root,rotate(I[1],.022*offer+.057*read+.012*Math.sin(time*2)));
    const head=product(rotate(I[2],.055+.034*Math.sin(time*1.12)-.145*read+.19*scan+.11*assess),
      product(rotate(I[1],.26*read+.046*assess-.05*bid-.038),rotate(I[0],.093*assess-.042*bid)));
    set(j.head,j.chest,head);
    for(const s of [-1,1]){
      const find=name=>j[name+(s===1?'.R':'.L')];
      const arm=find('shoulder'),elbow=find('elbow'),twist=find('twist'),hand=find('wrist');
      const active=s<0?offer:.48*read+.28*assess;
      const lift=active+.03*Math.sin(time*2+s);
      const d=sub(elbow.origin,arm.origin),fore=sub(hand.origin,elbow.origin);
      const study=s<0?.64*read+.53*assess:.27*read;
      const reachOut=lift+study;
      const foreAim=unit([.37+.68*reachOut,s*(.23-.32*lift-.85*study),-.91+1.19*lift+1.22*study]);
      set(arm,j.chest,orient(d,I[0],[.08+.45*reachOut,s*(.43-.19*lift),-1],I[0]));
      const swing=s<0?present(.145):active;
      const palmAim=unit(add(foreAim,[-.22+.18*reachOut,-s*(.12+.13*study),-.14-.09*swing+.036*Math.sin(time*3)*swing]));
      // Rotate around the forearm, avoiding a flip as the hand turns palm-up.
      const roll=s*(-1.11+2.98*swing+2.87*study);
      const thumbAxis=turn(rotate(foreAim,-roll),unit(cross(foreAim,I[1])));
      const radial=[.84,-.54*s,0];
      set(elbow,arm,orient(fore,radial,foreAim,[.86,-s*.48+.63*s*reachOut,.66]));
      const wristRot=orient(fore,radial,palmAim,thumbAxis);
      set(twist,elbow,orient(fore,radial,foreAim,thumbAxis));
      set(hand,twist,wristRot);
      const palm=basis(palmAim,thumbAxis),up=mul(palm[2],s);
      for(const [i,name] of ['outer','index','thumb'].entries()){
        const open=s<0?present(.24+i*.123):active;
        const pinch=s<0?read*.27+assess*.18:assess*.17;
        let parent=hand,rot=wristRot;
        for(let k=0;k<(i===2?3:4);k++){
          const bone=find(name+k);
          const curl=(1-open)*[.06,.143,.113,.064][k]+pinch+.023*Math.sin(3.1*time+i-k*.5);
          const flex=rotate(palm[1],-s*(i===2?.7:i===1?.86:1)*curl);
          rot=product(flex,rot);
          if(!k)rot=product(rotate(up,s*(open*[-.068,.029,.143][i]-(i===2?pinch*1.18:0))),rot);
          set(bone,parent,rot);parent=bone;
        }
      }
    }
    return rows;
  }
  const vs=`
    precision highp float;
    attribute vec3 position,normal,paint,detail;
    attribute vec4 links,weights;
    uniform vec4 bones[99];
    uniform vec3 origin,eye,front,right,up;
    uniform vec2 lens;
    varying vec3 N,C,T,V;
    varying float height;
    void main(){
      int i=int(links.x)*3,j=int(links.y)*3;
      vec4 a=bones[i]*weights.x+bones[j]*weights.y;
      vec4 b=bones[i+1]*weights.x+bones[j+1]*weights.y;
      vec4 c=bones[i+2]*weights.x+bones[j+2]*weights.y;
      vec4 p=vec4(position.x,-position.z,position.y,1.);
      vec3 n=vec3(normal.x,-normal.z,normal.y);
      vec3 r=origin+vec3(dot(a,p),dot(b,p),dot(c,p))-eye;
      height=position.y/.0015;
      N=normalize(vec3(dot(a.xyz,n),dot(b.xyz,n),dot(c.xyz,n)));
      C=paint;T=detail;V=-r;
      float z=dot(r,front);
      gl_Position=vec4(vec2(dot(r,right),dot(r,up))*lens,1.00016*z-.24,z);
    }`;
  function create(gl,shader,original,faceShader){
    let mesh,program,locations,uniforms,triangles,indexBuffer,started=false;
    const choice=new URLSearchParams(location.search).get('ruan');
    function prepare(rig){
      const fs=`precision highp float;
        varying vec3 N,C,T,V;
        varying float height;
        uniform float time;
        ${faceShader}
        void main(){
          vec3 n=normalize(N),v=normalize(V);
          float key=max(0.,dot(n,normalize(vec3(.5,-.57,.78))));
          float rim=pow(1.-clamp(dot(n,v),0.,1.),3.);
          vec3 c=C;
          if(T.z>0.){
            vec2 uv=T.y<.23?merchantFace(T.xy):T.xy;
            c=mix(C,texture2D(merchantAtlas,uv).rgb,T.z);
          }
          vec3 lit=c*(vec3(.73,.77,.83)+key*vec3(.40,.34,.26));
          lit+=vec3(.065,.12,.13)*rim+.07*pow(key,26.);
          if(height<204.){
            float band=min(abs(height-26.),min(abs(height-130.),abs(height-178.)));
            float facing=clamp(dot(n,v),0.,1.);
            vec3 leather=vec3(.126,.132,.221)*(.67+.47*key)+.21*pow(key,20.)+.08*rim;
            vec3 brass=vec3(.84,.61,.31)*(.71+.44*key+.16*sin(facing*13.));
            leather*=.52+.48*smoothstep(19.,25.,height);
            lit=mix(lit,mix(brass,leather,smoothstep(3.3,5.3,band)),1.-smoothstep(185.,204.,height));
          }else if(T.z<-.5){
            vec3 halfDir=normalize(v+normalize(vec3(.48,-.26,.85)));
            float shine=max(0.,dot(n,halfDir));
            if(T.z> -1.5){
              vec2 uv=T.xy*vec2(.37,.41);
              uv.x+=.5*mod(floor(uv.y),2.);
              float mote=1.-smoothstep(.04,.40,length(fract(uv)-.5));
              float grain=fract(sin(dot(floor(uv),vec2(1.738,5.387)))*4123.);
              float pearl=mote*smoothstep(.62,.96,grain);
              lit+=vec3(.17,.21,.32)*pearl*(.23+rim+.32*key);
              lit+=vec3(.24,.33,.34)*pow(shine,34.)*(.57+pearl+max(0.,T.z+1.)*4.);
              lit+=vec3(.095,.02,.085)*rim;
            }else if(T.z> -2.5){
              lit=C*(.59+.57*key+.2*sin(14.*dot(n,v)))+vec3(1.,.86,.63)*(.64*pow(shine,26.)+.42*rim);
            }else{
              lit+=.009*cos(T.x*3.7)*cos(T.y*3.7)+.066*pow(shine,9.);
            }
          }
          gl_FragColor=vec4(mix(lit,vec3(.66,.49,.41),.6*smoothstep(33.,107.,length(V))),1.);
        }`;
      program=gl.createProgram();
      gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));
      gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
      uniforms={};
      for(const key of ['eye','front','right','up','lens','time','origin','bones[0]','merchantAtlas','appraisal'])
        uniforms[key]=gl.getUniformLocation(program,key);
      locations=Object.entries({position:'POSITION',normal:'NORMAL',paint:'COLOR_0',detail:'_PORTRAIT',links:'JOINTS_0',weights:'WEIGHTS_0'})
        .map(([name,attr])=>{
          const buffer=gl.createBuffer(),data=rig.attrib[attr];
          gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
          return [gl.getAttribLocation(program,name),buffer,attr.endsWith('_0')&&name!=='paint'?4:3,
            data instanceof Uint8Array?gl.UNSIGNED_BYTE:gl.FLOAT];
        });
      indexBuffer=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,rig.indices,gl.STATIC_DRAW);
      triangles=rig.indices.length;
      mesh={joints:rig.joints,rows:rig.rows};
    }
    return function draw(origin,eye,front,right,up,lens,time,cue={}){
      if(!started){
        started=true;
        if(!choice&&gl.getExtension('OES_element_index_uint')){
          fetch('assets/ruan/ruan-local.glb').then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()})
            .then(decode).then(prepare).catch(e=>console.warn('Ruan local model unavailable',e));
        }
      }
      if(!mesh)return false;
      const transforms=pose(mesh,time,cue);
      gl.useProgram(program);
      for(const [name,v] of Object.entries({origin,eye,front,right,up}))gl.uniform3fv(uniforms[name],v);
      gl.uniform2fv(uniforms.lens,lens);
      gl.uniform4fv(uniforms['bones[0]'],transforms);
      gl.uniform1i(uniforms.merchantAtlas,10);
      gl.uniform1f(uniforms.time,time);
      gl.uniform4f(uniforms.appraisal,cue.read||0,cue.scan||0,cue.assess||0,cue.bid||0);
      for(const [loc,buffer,size,type] of locations){
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc,size,type,false,0,0);
      }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);
      gl.drawElements(gl.TRIANGLES,triangles,gl.UNSIGNED_INT,0);
      for(const [loc] of locations)gl.disableVertexAttribArray(loc);
      gl.useProgram(original);
      return true;
    };
  }
  return {create,decode,pose};
})();
