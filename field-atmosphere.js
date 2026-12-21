// Optional, local WebGL passes for the ground battle. The suit and HUD are drawn afterwards.
const FieldAtmosphere=(()=>{
  const sat=v=>Math.min(1,Math.max(0,v));
  const mix=(a,b,f)=>({x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f});
  function binary(u,t){
    const grow=sat((t-u.start)*3.6);
    const pressure=u.z?sat(1-(u.until-t)/1.15):0;
    const f=pressure**2,mid=mix(u.p,u.z||u.p,.5);
    return {grow,f,mid,a:mix(u.p,mid,f),z:u.z&&mix(u.z,mid,f),second:u.z?sat((t-u.until+4)*4):0};
  }
  const vertex=`
    attribute vec2 corner;
    uniform vec4 rect;
    varying vec2 uv;
    void main(){
      uv=rect.xy+corner*rect.zw;
      gl_Position=vec4(uv*2.-1.,0.,1.);
    }`;
  const optics=`
    precision highp float;
    uniform sampler2D source;
    uniform vec2 size;
    uniform vec3 coreA,coreB;
    uniform float clock,pressure,age;
    varying vec2 uv;
    vec2 bend(vec3 core,float orientation,vec2 pos,inout vec3 light){
      if(core.z<.01)return vec2(0.);
      vec2 d=pos-core.xy;
      float r=length(d)/core.z;
      if(r>=1.)return vec2(0.);
      vec2 n=d/max(length(d),.001),side=vec2(-n.y,n.x)*orientation;
      float edge=1.-smoothstep(.37,1.,r);
      float phi=atan(n.y,n.x+.00001)*orientation;
      float flow=sin(3.*phi+r*13.-clock*4.);
      float band=exp(-abs(r-.39)*14.)*edge;
      vec3 tint=mix(vec3(.56,.19,1.),vec3(.04,.72,1.),step(0.,orientation));
      light+=tint*(.048*edge+.19*band*(.72+.28*flow));
      // Radial deflection plus frame dragging along the tangent. Fade to identity at the rim.
      return core.z*edge*(-n*.108/(r+.19)+side*(.086+.019*flow))*smoothstep(.02,.26,r);
    }
    void main(){
      vec2 pos=gl_FragCoord.xy,delta=vec2(0.);
      vec3 glow=vec3(0.);
      if(age<0.){
        delta=bend(coreA,-1.,pos,glow)+bend(coreB,1.,pos,glow);
        if(coreB.z>0.){
          vec2 axis=coreB.xy-coreA.xy;
          float f=clamp(dot(pos-coreA.xy,axis)/max(dot(axis,axis),.01),0.,1.);
          vec2 rel=pos-mix(coreA.xy,coreB.xy,f);
          float w=(1.-smoothstep(.0,.6,length(rel)/max(.001,coreB.z)))*sin(f*3.14159);
          delta+=w*rel*(.46+.53*pressure);
          glow+=vec3(.03,.024,.092)*w;
        }
      }else{
        vec2 d=pos-coreA.xy;
        float r=length(d)/coreA.z,front=1.-pow(max(0.,1.-age),3.);
        float wave=(r-front)*12.;
        float strength=exp(-wave*wave)*pow(1.-age,1.5);
        delta=coreA.z*d/max(.1,length(d))*.116*wave*strength;
        glow=vec3(.17,.26,.39)*strength;
      }
      vec2 coord=uv+delta/size;
      vec4 color=texture2D(source,coord);
      vec2 split=delta*.035/size;
      color.r=texture2D(source,coord+split).r;
      color.b=texture2D(source,coord-split).b;
      gl_FragColor=vec4(color.rgb+glow*color.a,color.a);
    }`;
  const dust=`
    precision highp float;
    uniform sampler2D source;
    uniform vec3 right,up,forward,origin;
    uniform vec2 facing;
    uniform float age,radius,reach,mode,intensity;
    varying vec2 uv;
    // Adjacent z slices share a bilinearly filtered texel's R and G channels.
    float noise3(vec3 p){
      vec3 i=floor(p),f=fract(p);
      f=f*f*(3.-2.*f);
      vec2 coord=i.xy+i.z*vec2(37.,17.)+f.xy;
      vec2 pair=texture2D(source,(coord+.5)/256.).rg;
      return mix(pair.x,pair.y,f.z);
    }
    float turbulence(vec3 p){
      return noise3(p)*.55+noise3(p*2.13+13.)*.30+noise3(p*4.51-7.)*.15;
    }
    void main(){
      vec2 ndc=uv*2.-1.;
      vec3 ray=normalize(forward+right*ndc.x+up*ndc.y);
      if(ray.z>=-.08)discard;
      float last=-origin.z/ray.z;
      float rise=smoothstep(.20,.83,age);
      float drift=1.-exp(-max(0.,age-.48)*2.36);
      float fade=1.-smoothstep(.82,2.24,age);
      float stage=smoothstep(.06,.42,age);
      float width=.42+.53*rise+drift*.44;
      float top=(.60+rise*2.45)*(.82+.18*reach/8.);
      float rim=radius+drift*1.35;
      vec2 foot=origin.xy+ray.xy*last;
      if(mode>0.){
        vec2 x=foot;
        if(mode==1.)x-=facing*clamp(dot(facing,x),0.,reach);
        float r=length(x);
        if(r>radius*1.45||last<=0.)discard;
        float f=r/radius;
        float a=atan(x.y,x.x+.0001);
        vec3 q=vec3(foot*1.14,age*.49);
        float n=turbulence(q),detail=noise3(q*6.7);
        float edge=1.-smoothstep(.68,1.24,f+.47*(n-.5));
        float light=0.;
        vec3 tint=vec3(0.);
        if(mode==1.){
          // A narrow incandescent trench cooling along the locked line.
          float heat=exp(-f*5.)*(.47+detail)*exp(-age*4.);
          tint=mix(vec3(.067,.017,.038),vec3(2.,.9,.19),heat*2.7);
          light=edge*1.34*(1.-smoothstep(.33,.9,age));
        }else if(mode==2.){
          // Rotating telemetry sweep on the ground below the formation.
          float sweep=pow(.5+.5*cos(a*4.-age*6.24),10.);
          light=edge*(.24+.4*sweep+.21*(.5+.5*cos(f*48.-age*5.)));
          tint=mix(vec3(.012,.06,.29),vec3(.18,1.,1.36),sweep*step(.32,f)+.21*detail);
        }else if(mode==3.){
          // Ridged ice with a changing specular band and suspended frost.
          float ridge=1.-smoothstep(.0,.042,abs(n+.057*detail-.48));
          float sheen=pow(.5+.5*cos(x.x+x.y*1.65-age*2.+n*3.),6.);
          light=edge*(.87+.18*detail);
          tint=mix(vec3(.025,.12,.23),vec3(.24,.85,.94),n*n+.21*sheen+.45*ridge);
          if(reach>0.)tint+=vec3(.13,.52,.74)*(1.-smoothstep(.0,.63,reach))*detail;
        }else{
          // Organic veins spreading beneath the living canopy.
          float flow=.5+.5*cos(f*12.-age*5.+n*2.);
          float vein=pow(.5+.5*cos(a*9.+f*2.+n*2.3),7.);
          tint=mix(vec3(.025,.13,.085),vec3(.47,1.07,.19),flow*vein+.16*detail);
          light=edge*(.44+.19*flow+.25*vein);
        }
        float opacity=clamp(light*intensity,0.,.94);
        gl_FragColor=vec4(tint*opacity,opacity);
        return;
      }
      if(last<=0.||length(foot)>rim+3.*width+top*length(ray.xy)/-ray.z)discard;
      float stride=min(last,top/-ray.z)/19.;
      float jitter=.5+.32*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5);
      vec3 p=origin+ray*(last-(19.-jitter)*stride);
      vec4 accum=vec4(0.);
      float ignition=exp(-abs(age-.62)*5.2);
      for(int i=0;i<19;i++){
        float d=length(p.xy),side=dot(p.xy,facing);
        float z=p.z/top;
        float u=(d-rim+.76*z)/width;
        if(abs(u)<1.75&&side>-.25&&accum.a<.94){
          vec2 dir=p.xy/max(d,.01);
          // Advect the density with the leading edge. Curl the cap back over the wake.
          float gust=noise3(vec3(dir*5.9,1.34+age*.23));
          u+=(.5-gust)*1.34*rise;
          vec3 q=vec3(p.xy-dir*(drift*(.65+gust)+1.28*z*z),p.z-age*(.34+gust));
          float n=turbulence(q*1.96+vec3(0.,0.,u*.31));
          float body=.84-.54*u*u-z*(1.86-gust)+(.87*gust-.43)+(n-.5)*3.26;
          float density=smoothstep(.07,.88,body)*smoothstep(-.18,1.28,side)*fade*stage;
          float shade=noise3(q*1.96+vec3(-.36,.15,.63));
          float sun=clamp(.52+(n-shade)*1.42+z*.38,.0,1.);
          vec3 clay=mix(vec3(.18,.105,.10),vec3(.92,.64,.43),sun);
          float heat=exp(-abs(u+.50)*1.45-z*2.6);
          clay+=vec3(1.85,.93,.25)*heat*(ignition*1.6+1.-rise);
          float alpha=(1.-exp(-density*stride*1.08))*(1.-accum.a);
          accum+=vec4(clay*alpha,alpha);
        }
        p+=ray*stride;
      }
      float shadow=exp(-abs(length(foot)-rim)*1.34)*smoothstep(-.2,.4,dot(foot,facing))*fade*stage;
      accum.a+=.52*shadow*(1.-accum.a);
      gl_FragColor=accum;
    }`;
  function noiseData(){
    const data=new Uint8Array(256*256*4);
    let n=817;
    for(let i=0;i<data.length;i+=4){
      n=Math.imul(n,1664525)+1013904223;
      data[i]=n>>>24;data[i+3]=255;
    }
    for(let y=0;y<256;y++)for(let x=0;x<256;x++)
      data[(x+y*256)*4+1]=data[(((x+37)&255)+((y+17)&255)*256)*4];
    return data;
  }
  function create(gl,shader,main,attribute,soil){
    const V=gl.createBuffer(),target=gl.TEXTURE_2D;
    gl.bindBuffer(gl.ARRAY_BUFFER,V);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);
    const cache={};
    function pass(key){
      if(cache[key])return cache[key];
      const lens=key==='well',program=gl.createProgram();
      gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));
      gl.attachShader(program,shader(gl.FRAGMENT_SHADER,lens?optics:dust));
      gl.bindAttribLocation(program,attribute,'corner');
      gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
      const U={};
      for(const name of ['rect','age',...(lens?['size','coreA','coreB','clock','pressure']:
        ['origin','right','up','forward','radius','reach','facing','mode','intensity'])])U[name]=gl.getUniformLocation(program,name);
      const texture=gl.createTexture();
      gl.bindTexture(target,texture);
      for(const filter of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(target,filter,gl.LINEAR);
      if(lens){
        for(const wrap of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(target,wrap,gl.CLAMP_TO_EDGE);
      }else gl.texImage2D(target,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,noiseData());
      return cache[key]={texture,program,U};
    }
    return function draw(b,eye,right,up,forward,focus,project,height){
      const {major,arts}=b.swarm.crew;
      const lens=major==='well',u=arts.ult,t=b.time;
      const mode=({gun:1,bot:2,matter:3,life:4})[major]||0;
      const m=mode===1?arts.fx.find(f=>f.type==='orbital'):mode?u:arts.fx.find(f=>f.type===(lens?'binary':'fan'));
      if(!m&&!(lens&&u))return;
      const age=m?t-m.start:-1;
      if(!mode&&(lens?age>=1:age<.16||age>=2.24))return;
      const center=mode===2?CrewArts.swarmCenter(b):mode===4?b.p:m?.p;
      const rad=[0,2.8,4.9,5.35,7.6][mode];
      const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
      let x0=w,x1=0,y0=h,y1=0;
      function locate(p,z,r){
        const [x,y,d]=project([p.x,p.y,height(p.x,p.y)+z]);
        if(d<=.25)return [0,0,0];
        const X=w*.5+x*focus/d,Y=h*.5+y*focus/d,R=r*focus/d;
        x0=Math.min(x0,X-R);x1=Math.max(x1,X+R);y0=Math.min(y0,Y-R);y1=Math.max(y1,Y+R);
        return [X,Y,R];
      }
      let a,z=[0,0,0],f=0;
      if(lens){
        if(m)a=locate(mix(m.p,m.z,.5),1.32,8.2);
        else{
          const field=binary(u,t);f=field.f;
          a=locate(field.a,1.54,3.7*field.grow);
          if(field.z)z=locate(field.z,1.54,3.7*field.second);
        }
      }else{
        if(mode){
          locate(center,0,rad*1.85);
          if(mode===1)locate(m.z,0,rad*1.85);
        }else for(let i=-4;i<=4;i++){
          const v=m.yaw+i*Math.PI/8;
          locate({x:m.p.x+m.r*Math.cos(v),y:m.p.y+m.r*Math.sin(v)},1.4,6.6);
        }
        if(!mode)locate(m.p,1,5);
      }
      x0=Math.max(0,Math.floor(x0));y0=Math.max(0,Math.floor(y0));
      x1=Math.min(w,Math.ceil(x1));y1=Math.min(h,Math.ceil(y1));
      if(x1<=x0||y1<=y0)return;
      gl.activeTexture(gl.TEXTURE0);
      try{
        const state=pass(lens?major:'ground'),{texture,program,U}=state;
        gl.useProgram(program);
        gl.bindTexture(target,texture);
        gl.uniform4f(U.rect,x0/w,y0/h,(x1-x0)/w,(y1-y0)/h);
        gl.uniform1f(U.age,age);
        if(lens){
          if(state.w!==w||state.h!==h){
            gl.texImage2D(target,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
            state.w=w;state.h=h;
          }
          // Only copy the two projected support disks and their connecting corridor.
          gl.copyTexSubImage2D(target,0,x0,y0,x0,y0,x1-x0,y1-y0);
          gl.uniform2f(U.size,w,h);
          gl.uniform3fv(U.coreA,a);gl.uniform3fv(U.coreB,z);
          gl.uniform1f(U.pressure,f);gl.uniform1f(U.clock,t);
        }else{
          gl.uniform3f(U.origin,eye[0]-center.x,eye[1]-center.y,eye[2]-height(center.x,center.y));
          gl.uniform3fv(U.right,right.map(x=>x*w/(2*focus)));
          gl.uniform3fv(U.up,up.map(x=>x*h/(2*focus)));
          gl.uniform3fv(U.forward,forward);
          const yaw=m.yaw||0;
          gl.uniform2f(U.facing,Math.cos(yaw),Math.sin(yaw));
          gl.uniform1f(U.mode,mode);
          gl.uniform1f(U.intensity,mode>1?sat(age*4)*sat((m.until-t)*3):1);
          gl.uniform1f(U.radius,mode?rad:CrewArts.front(m,t));
          gl.uniform1f(U.reach,mode===1?Math.hypot(m.z.x-m.p.x,m.z.y-m.p.y):mode===3?t-m.flip:m.r||0);
          gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
        }
        gl.disable(gl.DEPTH_TEST);
        gl.bindBuffer(gl.ARRAY_BUFFER,V);
        gl.enableVertexAttribArray(attribute);gl.vertexAttribPointer(attribute,2,gl.FLOAT,false,0,0);
        gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      }finally{
        gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
        gl.bindTexture(target,soil);gl.useProgram(main);
      }
    };
  }
  return {binary,create,noiseData};
})();
