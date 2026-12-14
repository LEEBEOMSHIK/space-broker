// A moving observer above the landing site's tangent plane. All distances in
// the panorama shader are kilometres, including the two cloud-shell radii.
const Atmosphere=(()=>{
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false});
  let program,uniforms;
  if(gl){
    const vs='attribute vec2 point; varying vec2 uv; void main(){uv=point;gl_Position=vec4(point,0.,1.);}';
    const fs=`
      precision highp float;
      varying vec2 uv;
      uniform vec3 eye,front,up,right;
      uniform vec2 lens;
      uniform float time;
      uniform vec4 framing;
      uniform sampler2D grain;
      const float radius=${OrbitNav.radiusKm.toFixed(1)};
      float noise(vec2 p){return texture2D(grain,(p+.5)/256.).r;}
      float relief(vec2 p){return .50*noise(p)+.27*noise(p*2.11)+.15*noise(p*4.27)+.08*noise(p*9.13);}
      // Signed distance to the first shell surface along this ray.
      float shell(vec3 o,vec3 d,float r){
        float b=dot(o,d),c=dot(o,o)-r*r,k=b*b-c;
        if(k<0.)return -1.;
        float s=sqrt(k);return c<0.?-b+s:-b-s;
      }
      void main(){
        vec3 d=normalize(front+right*uv.x/lens.x+up*uv.y/lens.y);
        vec3 o=vec3(0.,0.,radius+eye.z);
        vec2 projected=(uv-framing.xy)/lens;
        vec3 overhead=normalize(vec3(projected.y,projected.x,-1.));
        d=normalize(mix(d,overhead,framing.w));
        o.z=mix(o.z,max(radius+eye.z,framing.z),framing.w);
        float h=eye.z,air=exp(-h/11.),horizon=-sqrt(max(0.,1.-radius*radius/dot(o,o)));
        float above=d.z-horizon;
        vec3 night=vec3(.027,.038,.077);
        float star=noise(floor(vec2(atan(d.y,d.x),asin(d.z))*820.));
        night+=vec3(smoothstep(.990,1.,star))*(1.-air)*.67;
        vec3 daylight=mix(vec3(.78,.56,.49),vec3(.19,.34,.51),smoothstep(-.04,.48,above));
        vec3 sky=mix(night,daylight,air);
        sky+=vec3(.27,.43,.61)*exp(-abs(above)/(.012+.055*air))*(1.-air);
        float land=shell(o,d,radius);
        vec3 rgb=sky;
        if(land>0.){
          vec3 pos=o+d*land;
          vec2 p=pos.xy+eye.xy;
          float swell=relief(p*.044+vec2(59.,19.));
          float fold=relief(p*.18+vec2(swell*8.,swell*3.));
          float ridge=1.-abs(2.*fold-1.);
          float detail=relief(p*2.7);
          vec3 soil=mix(vec3(.30,.17,.16),vec3(.78,.48,.32),smoothstep(.13,.9,swell*.54+ridge*.33+detail*.13));
          float slope=relief((p+vec2(.55,.36))*.18+vec2(swell*8.,swell*3.))-fold;
          soil*=clamp(1.+slope*2.7,.64,1.32);
          float strata=sin(p.y*15.+relief(p*3.)*11.+p.x*2.);
          soil+=vec3(.073,.047,.034)*(detail-.5+strata*.41)*exp(-land*.09);
          float channel=abs(p.y-.020-.6*sin(p.x*.41)-1.2*sin(p.x*.104));
          soil=mix(vec3(.18,.33,.33),soil,smoothstep(.005,.06+land*.0005,channel));
          float sun=clamp(dot(normalize(pos),normalize(vec3(-.7,-.55,.6))),.05,1.);
          rgb=soil*(.60+.60*sun);
          rgb=mix(rgb,vec3(.69,.55,.51),min(.78,(1.-exp(-land*.013))*(.12+.64*air)));
        }
        for(int i=0;i<2;i++){
          bool high=(i==0)==(h<4.45);
          float level=high?6.6:2.3,thick=high?.44:.29;
          for(int j=0;j<3;j++){
            float slice=level+(float(j)-1.)*thick*(h<level?-1.:1.);
            float reach=shell(o,d,radius+slice);
            if(reach>0.&&(land<0.||reach<land)){
              vec2 p=(o+d*reach).xy+eye.xy;p.x+=time*(high?.018:.009);
              p=vec2(p.x*.42+p.y*.12,p.y*.78)*.25+vec2(high?49.:12.,19.);
              float n=relief(p),edge=relief(p+vec2(.085,.050))-n;
              float cover=smoothstep(.45,.68,n)*exp(-reach*.0025)*(high?.27:.41);
              vec3 cloud=mix(vec3(.53,.55,.60),vec3(1.,.92,.81),clamp(.48+edge*3.+(n-.49)*2.,0.,1.));
              rgb=mix(rgb,cloud,cover);
            }
          }
          float immersion=1.-smoothstep(0.,thick*1.8,abs(h-level));
          vec2 at=eye.xy+vec2(time*(high?.018:.009),0.);
          float localCover=relief(vec2(at.x*.42+at.y*.12,at.y*.78)*.25+vec2(high?49.:12.,19.));
          rgb=mix(rgb,vec3(.82,.81,.78),immersion*smoothstep(.46,.67,localCover)*.57);
        }
        gl_FragColor=vec4(rgb,1.);
      }`;
    const compile=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);return s};
    program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vs));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);
    if(gl.getProgramParameter(program,gl.LINK_STATUS)){
      gl.useProgram(program);
      const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
      const a=gl.getAttribLocation(program,'point');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
      uniforms={};for(const n of ['eye','front','right','up','lens','time','framing'])uniforms[n]=gl.getUniformLocation(program,n);
      const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
      const pixels=new Uint8Array(256*256);let seed=413;
      for(let i=0;i<pixels.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;pixels[i]=seed>>>24}
      gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,256,256,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,pixels);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    }
  }
  function draw(ctx,w,h,eye,cy,sy,ct,st,focus,time,frame,axes){
    if(eye[2]<45)return;
    ctx.save();ctx.globalAlpha*=Math.min(1,(eye[2]-45)/180);
    if(uniforms&&!gl.isContextLost()){
      const width=Math.min(900,Math.ceil(w)),height=Math.ceil(width*h/w);
      if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
      gl.viewport(0,0,width,height);
      gl.uniform3f(uniforms.eye,eye[0]/1000,eye[1]/1000,eye[2]/1000);
      gl.uniform3fv(uniforms.front,axes?.front||[cy*ct,sy*ct,-st]);gl.uniform3fv(uniforms.right,axes?.right||[-sy,cy,0]);gl.uniform3fv(uniforms.up,axes?.up||[cy*st,sy*st,ct]);
      gl.uniform2f(uniforms.lens,2*focus/w,2*focus/h);gl.uniform1f(uniforms.time,time);
      if(frame){
        const distance=OrbitNav.radiusKm*Math.hypot(1,focus/Math.max(1,frame.r));
        gl.uniform4f(uniforms.framing,2*frame.x/w-1,1-2*frame.y/h,distance,frame.zoom);
      }else gl.uniform4f(uniforms.framing,0,0,OrbitNav.radiusKm,0);
      gl.drawArrays(gl.TRIANGLES,0,3);ctx.drawImage(canvas,0,0,w,h);
    }else{
      const height=eye[2],r=h*(1.2+14/Math.sqrt(1+height/1200));
      const horizon=h*.24+h*.36*Math.min(1,height/100000);
      ctx.drawImage(Art.sky,0,0,w,h);
      const zoom=frame?.zoom||0,size=r+(frame?frame.r-r:0)*zoom;
      const cx=(w*.5-eye[1]*.0003)*(1-zoom)+(frame?.x||0)*zoom;
      const cy=(horizon+r)*(1-zoom)+(frame?.y||0)*zoom;
      ctx.drawImage(Art.planet,cx-size,cy-size,2*size,2*size);
      const haze=ctx.createLinearGradient(0,0,0,h);haze.addColorStop(0,'transparent');haze.addColorStop(1,'#a98a7b');
      ctx.globalAlpha*=Math.exp(-height/12000);ctx.fillStyle=haze;ctx.fillRect(0,0,w,h);
    }
    ctx.restore();
  }
  return {draw,get available(){return !!uniforms&&!gl.isContextLost()}};
})();
