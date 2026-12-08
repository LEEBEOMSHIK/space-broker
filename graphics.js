/* Cylindrical paint atlas. Both the ground and orbital cameras use this finish. */
function expeditionPaint(){
  const sheet=document.createElement('canvas');
  sheet.width=2048;sheet.height=1024;
  const c=sheet.getContext('2d');
  c.fillStyle='#c5c0a9';c.fillRect(0,0,2048,1024);
  let seed=9871;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let y=0;y<1024;y+=128)for(let x=-128+(y%256?100:0);x<2048;x+=204){
    const v=Math.floor(178+rand()*24);
    c.fillStyle='rgb('+[v+12,v+7,v-9].join(',')+')';c.fillRect(x,y,204,128);
    c.strokeStyle='#73746d';c.lineWidth=3;c.strokeRect(x+3,y+3,198,122);
    c.strokeStyle='#ebe3cb';c.lineWidth=1;c.strokeRect(x+5,y+5,194,118);
    c.fillStyle='#676b66';
    for(const xx of [x+12,x+190])for(const yy of [y+12,y+114]){c.beginPath();c.arc(xx,yy,2,0,Math.PI*2);c.fill()}
    if(rand()>.7){c.fillStyle='#62665e';for(let j=0;j<7;j++)c.fillRect(x+23+j*5,y+89,2,16)}
  }
  for(const x of [361,401,1208]){c.fillStyle='#a65132';c.fillRect(x,0,x===361?28:10,1024)}
  for(const y of [95,466,837]){
    c.fillStyle='#354448';c.fillRect(707,y,325,74);c.fillStyle='#f2e7d2';
    c.font='bold 44px Arial';c.fillText('ORBIT   07',727,y+52);
    c.fillStyle='#aa512b';c.fillRect(1040,y,14,74);
    c.fillStyle='#33474c';c.fillRect(1256,y+25,104,28);c.fillStyle='#efe4bd';c.font='bold 17px monospace';c.fillText('AIRLOCK',1268,y+46);
  }
  for(let i=0;i<12000;i++){c.fillStyle=rand()>.5?'#393d3a1b':'#fff4cb26';c.fillRect(rand()*2048,rand()*1024,rand()*3+.4,.8)}
  return sheet;
}
const SceneGraphics=(()=>{
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});
  if(!gl)return null;
  const vertex=`
    attribute vec3 position, normal, tint;
    attribute float material;
    uniform vec3 origin, scale, eye, right, up, front, impactLight;
    uniform vec2 lens;
    uniform mat3 attitude;
    uniform float ortho;
    varying vec3 pos,local,n,col;
    varying float mat,depth;
    void main(){
      local=position;pos=attitude*(position*scale)+origin;n=attitude*normal;
      col=tint+impactLight*(.38+.62*abs(dot(n,normalize(eye-pos))));mat=material;
      vec3 r=pos-eye;float d=dot(r,front);depth=d;
      vec2 xy=vec2(dot(r,right),dot(r,up))*lens;
      if(ortho>.5)gl_Position=vec4(xy,d/500.,1.);
      else gl_Position=vec4(xy,1.00016*d-.24,d);
    }`;
  const fragment=`
    precision highp float;
    varying vec3 pos,local,n,col;
    varying float mat,depth;
    uniform vec3 eye, ship, walker;
    uniform float time, ortho;
    uniform sampler2D soil,panels;
    void main(){
      vec3 N=normalize(n),L=normalize(vec3(-.48,-.67,.58)),V=normalize(eye-pos);
      vec3 H=normalize(L+V),base=col,light=vec3(1.);
      float spec=0.;
      if(mat<1.5 && mat>.5){
        vec2 uv=pos.xy*.15;
        vec3 t=texture2D(soil,uv).rgb, b=texture2D(soil,vec2(-uv.y,uv.x)*.36+.21).rgb;
        base=mix(t,b,.26)*vec3(.97,.90,.89);
        vec2 s=(pos.xy-ship.xy-vec2(.5,.72))/vec2(5.3,2.05);
        float shadow=exp(-dot(s,s)*1.5)*(.52/(1.+ship.z*.15));
        vec2 a=(pos.xy-walker.xy-vec2(.28,.38))/vec2(.52,.61);
        base*=1.-shadow-.23*exp(-dot(a,a)*2.);
      }else if(mat>1.5&&mat<2.5){
        float v=texture2D(soil,pos.xy*.43+pos.z*.14).g;
        base*=.78+.47*v+.07*sin(26.*pos.z+v*6.);
      }else if(mat>2.5&&mat<3.5){
        float a=.5-atan(local.z,local.y)/6.283185;
        base=texture2D(panels,vec2(clamp(.5+local.x/104.,.001,.999),a)).rgb;
        spec=.20*pow(max(0.,dot(N,H)),26.);
      }else if(mat>3.5&&mat<4.5){
        float f=pow(1.-abs(dot(N,V)),3.);
        base=mix(vec3(.04,.105,.15),vec3(.53,.72,.75),f+.21*max(0.,N.z));
        spec=.82*pow(max(0.,dot(N,H)),64.);
      }else if(mat>4.5&&mat<5.5){
        float ripple=sin(pos.x*8.+sin(pos.y*9.)+time*.7);
        base=mix(vec3(.11,.26,.28),vec3(.32,.49,.50),.5+.32*ripple);
        spec=.32*pow(1.-abs(dot(N,V)),4.);
      }else if(mat>5.5&&mat<6.5){gl_FragColor=vec4(col,1.);return;}
      else if(mat>6.5&&mat<7.5){
        float wear=texture2D(soil,local.xy*2.5+local.z*.8).r;
        base*=.91+.17*wear;
        spec=.32*pow(max(0.,dot(N,H)),42.);
      }
      else if(mat>10.5){
        vec2 uv=vec2(local.x+.47*local.y,local.z-.21*local.y);
        float grain=texture2D(soil,uv*2.3).g;
        float seam=abs(sin(17.*uv.y+6.*uv.x+grain*4.));
        base*=.67+.61*grain;
        base=mix(base,vec3(.52,.38,.22),.58*(1.-smoothstep(.035,.19,seam)));
        spec=(.13+.22*grain)*pow(max(0.,dot(N,H)),27.);
      }
      else if(mat>7.5){
        float grain=texture2D(soil,(local.xy+local.z*vec2(.39,.73))*2.7).g;
        if(mat<8.5){
          float twill=sin((local.z+local.x*.28)*245.)*sin((local.y-local.x*.4)*175.);
          base*=.89+.18*grain+.036*twill*(1.-smoothstep(2.,7.,depth));
          spec=.042*pow(1.-abs(dot(N,V)),2.);
        }else if(mat<9.5){
          base*=.88+.18*grain;
          spec=(.23+.14*grain)*pow(max(0.,dot(N,H)),32.)+.08*pow(1.-abs(dot(N,V)),3.);
        }else{
          base*=.83+.24*grain;spec=.06*pow(max(0.,dot(N,H)),12.);
        }
      }
      else spec=.13*pow(max(0.,dot(N,H)),28.);
      float lam=max(0.,dot(N,L));
      light=vec3(.50,.55,.64)+vec3(.62,.54,.42)*lam+vec3(.10,.085,.08)*max(0.,N.z);
      vec3 rgb=base*light+vec3(spec);
      if(mat>2.5&&mat<4.5)rgb+=vec3(.09,.13,.16)*pow(1.-abs(dot(N,V)),3.);
      float fog=ortho>.5?0.:smoothstep(33.,107.,depth)*.62;
      float terrainFade=(mat>.5 && mat<1.5 && ortho<.5)?1.-smoothstep(110.,360.,depth):1.;
      gl_FragColor=vec4(mix(rgb,vec3(.66,.49,.41),fog)*terrainFade,terrainFade);
    }`;
  function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
  const pg=gl.createProgram();gl.attachShader(pg,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(pg,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(pg);
  if(!gl.getProgramParameter(pg,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pg));gl.useProgram(pg);
  const U={};for(const k of ['origin','scale','eye','right','up','front','lens','attitude','ortho','time','ship','walker','soil','panels','impactLight'])U[k]=gl.getUniformLocation(pg,k);
  const attrs=['position','normal','tint','material'].map(k=>gl.getAttribLocation(pg,k));
  function texture(slot,source){
    gl.activeTexture(gl.TEXTURE0+slot);const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([157,116,88,255]));
    function upload(im){
      gl.activeTexture(gl.TEXTURE0+slot);gl.bindTexture(gl.TEXTURE_2D,t);
      try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im)}
      catch(e){if(e.name!=='SecurityError')throw e}
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      const ext=gl.getExtension('EXT_texture_filter_anisotropic');
      if(ext)gl.texParameterf(gl.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    }
    if(typeof source==='string'){const im=new Image();im.onload=()=>{const tile=document.createElement('canvas');tile.width=tile.height=1024;tile.getContext('2d').drawImage(im,0,0,1024,1024);upload(tile)};im.src=source}else upload(source);
  }
  texture(0,'regolith.jpg');texture(1,expeditionPaint());
  gl.uniform1i(U.soil,0);gl.uniform1i(U.panels,1);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
  function build(faces,existing){
    const raw=[];
    for(const f of faces){
      const a=f.p[0],c=f.color;
      for(let i=1;i<f.p.length-1;i++){
        const b=f.p[i],d=f.p[i+1],x=b.map((v,j)=>v-a[j]),y=d.map((v,j)=>v-a[j]);
        let n=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];
        const len=Math.hypot(...n)||1;n=n.map(v=>v/len);
        for(const index of [0,i,i+1])raw.push(...f.p[index],...(f.normals?.[index]||n),c[0]/255,c[1]/255,c[2]/255,f.mat||0);
      }
    }
    const mesh=existing||{buf:gl.createBuffer()};gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(raw),existing?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);mesh.count=raw.length/10;return mesh;
  }
  function start(w,h,eye,right,up,front,lens,orthographic,time,ship,walker){
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    for(const [k,v] of Object.entries({eye,right,up,front,ship,walker}))gl.uniform3fv(U[k],v);
    gl.uniform2fv(U.lens,lens);gl.uniform1f(U.ortho,orthographic?1:0);gl.uniform1f(U.time,time);
  }
  const unlit=[0,0,0];
  function draw(mesh,origin=[0,0,0],scale=[1,1,1],pitch=0,bank=0,yaw=0,impactLight=unlit){
    const cp=Math.cos(pitch),sp=Math.sin(pitch),cb=Math.cos(bank),sb=Math.sin(bank);
    const c=Math.cos(yaw),s=Math.sin(yaw);
    gl.uniformMatrix3fv(U.attitude,false,[cp*c,cp*s,sp,-sp*sb*c-cb*s,-sp*sb*s+cb*c,cp*sb,-sp*cb*c+sb*s,-sp*cb*s-sb*c,cp*cb]);
    gl.uniform3fv(U.impactLight,impactLight);gl.uniform3fv(U.origin,origin);gl.uniform3fv(U.scale,scale);gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buf);
    attrs.forEach((attr,i)=>{gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,i===3?1:3,gl.FLOAT,false,40,i*12)});
    gl.drawArrays(gl.TRIANGLES,0,mesh.count);
  }
  return {build,start,draw,canvas,get available(){return !gl.isContextLost()}};
})();
