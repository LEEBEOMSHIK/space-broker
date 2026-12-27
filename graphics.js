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
  const evaMaps=gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)>=10&&gl.getExtension('OES_standard_derivatives');
  const vertex=`
    attribute vec3 position, normal, tint;
    attribute float material;
    attribute vec3 texCoord;
    uniform vec3 origin, scale, eye, right, up, front, impactLight, drift;
    uniform vec2 lens;
    uniform mat3 attitude;
    uniform float ortho, space;
    uniform vec4 heatFlow;
    uniform vec4 intake;
    uniform float time;
    uniform vec3 groundDrive;
    varying vec3 pos,local,n,col,tailoring;
    varying float mat,depth;
    void main(){
      local=position;pos=attitude*(position*scale)+origin;n=normalize(attitude*(normal/max(abs(scale),vec3(.0001))));
      tailoring=material< -39.?texCoord:vec3(0.,0.,-1.);
      if(material<0.&&material>= -39.)local=vec3(texCoord.xy,0.);
      // Painted eye layers share a blink axis encoded in the material fraction.
      if(material>9.21 && material<9.24){
        float centre=(material-9.2)*10.;
        float phase=abs(mod(time+centre*37.,3.4+centre*2.)-.19);
        float blink=1.-smoothstep(.012,.121,phase);
        pos+=attitude[2]*(centre-position.z)*scale.z*blink*.965;
      }
      if(material>31.5){
        // Pack phase, seed and stream in the centre vertex of each mist billboard.
        float seed=position.y;
        bool captured=position.z>.5;
        float speed=captured?1.63:.47+.16*seed;
        float age=fract(position.x+time*speed);
        float pulse=.82+.18*sin(4.6*(time-age/speed)+1.2*sin(time*1.9));
        float spin=seed*31.+age*6.8;
        vec2 swirl=vec2(cos(spin),sin(spin));
        float radius,opacity;
        vec3 centre;
        if(captured){
          float u=age*age*(3.-2.*age);
          centre=mix(origin,intake.xyz,u);
          centre.z+=sin(age*3.14159)*.32;
          centre.xy+=swirl*.106*(1.-u);
          radius=mix(.225,.072,u);
          opacity=.57*intake.w*smoothstep(0.,.12,age)*(1.-smoothstep(.84,1.,age));
        }else{
          float rise=age*(2.-age);
          centre=origin+vec3(swirl*(.035+.31*age*age),rise*(1.62+.79*seed)*pulse);
          centre.xy+=rise*rise*vec2(.96+.23*sin(2.*time-5.*age),.23*cos(time*1.4-4.*age));
          radius=.115+age*(.39+.40*seed);
          opacity=(.26+.24*seed)*pulse*(1.-.59*intake.w)*(1.-smoothstep(.04,.89,age));
        }
        pos=centre+radius*(right*normal.x+up*normal.y*1.24);
        local=vec3(normal.xy,seed);n=vec3(0.,0.,opacity);
      }else if(material>30.5){
        // Each quad samples one parcel in the flow around the ellipsoid.
        vec3 flow=vec3(dot(attitude[0],heatFlow.xyz),dot(attitude[1],heatFlow.xyz),dot(attitude[2],heatFlow.xyz));
        vec3 pole=normalize(flow/scale);
        vec3 tangent=normalize(cross(pole,abs(pole.z)<.8?vec3(0.,0.,1.):vec3(0.,1.,0.)));
        float age=fract(position.y+time*(.75+.19*position.z));
        float angle=position.x+.09*sin(age*8.+position.z*19.);
        vec3 flank=tangent*cos(angle)+cross(pole,tangent)*sin(angle);
        float latitude=mix(.53,-.77,age);
        vec3 skin=flank*sqrt(1.-latitude*latitude)+pole*latitude;
        vec3 center=origin+attitude*(skin*scale)*(1.05+.21*age)
                  -heatFlow.xyz*age*age*(2.+4.*heatFlow.w);
        vec2 trail=vec2(dot(-heatFlow.xyz,right),dot(-heatFlow.xyz,up));
        vec2 along=length(trail)>.001?normalize(trail):vec2(cos(angle),sin(angle));
        vec2 wide=vec2(-along.y,along.x);
        float radius=mix(.34,.62,age)*min(scale.y,1.7);
        vec2 offset=radius*(normal.x*wide+normal.y*along*(1.+(1.+2.1*age)*length(trail)));
        pos=center+right*offset.x+up*offset.y;
        local=vec3(normal.xy,age);n=vec3(position.z,0.,0.);
      }else if(material>28.5){
        float wind=dot(n,heatFlow.xyz);
        float lee=1.-smoothstep(-.92,.65,wind);
        float twist=sin(9.*normal.y+6.*normal.z+time*6.);
        pos+=n*(.09+.10*heatFlow.w+lee*.16*twist)
             -heatFlow.xyz*lee*lee*(.18+.65*heatFlow.w)*(1.+.16*twist);
      }else if(material>26.5&&material<27.5)local=normal;
      else if(material>25.5&&material<26.5){
        vec3 span=vec3(1500.,1500.,800.);
        vec3 q=mod(position-eye+span*.5,span)-span*.5;
        vec3 edge=abs(q)/(span*.5);
        local=vec3(normal.xy,1.-smoothstep(.77,1.,max(edge.z,max(edge.x,edge.y))));
        pos=eye+q+.64*(right*normal.x+up*normal.y)-drift*((normal.y+1.)*.009);
      }
      col=tint+impactLight*(.38+.62*abs(dot(n,normalize(eye-pos))));mat=material< -39.?-material-40.:material;
      vec3 r=pos-eye;float d=dot(r,front);depth=d;
      vec2 xy=vec2(dot(r,right),dot(r,up))*lens;
      if(ortho>.5)gl_Position=vec4(xy,d/500.,1.);
      else gl_Position=vec4(xy,mix(1.00016,1.000012,max(space,groundDrive.z))*d-.24,d);
    }`;
  const ruanMap=gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)>=11&&gl.getParameter(gl.MAX_TEXTURE_SIZE)>=2048;
  const faceShader=`    uniform sampler2D merchantAtlas;
    uniform vec4 appraisal;
    // Head UVs are in portrait pixels. Keep the rim fixed while eyelids,
    // pupils and the corners of the mouth respond to the dialogue cues.
    vec2 merchantFace(vec2 uv){
      vec2 size=vec2(1024.,1536.),p=uv*size;
      float readCue=appraisal.x,scan=appraisal.y,assess=appraisal.z,bid=appraisal.w;
      float side=p.x<509.?-1.:1.;
      vec2 q=p-vec2(side<0.?453.:565.,261.);
      q.y+=side*q.x*.44;
      float blink=1.-smoothstep(.018,.128,abs(mod(time,4.13)-.25));
      float lid=(1.-smoothstep(21.,41.,abs(q.x)))*(1.-smoothstep(12.,29.,abs(q.y)));
      float gaze=-7.*readCue+13.*scan+5.*assess+3.*bid;
      float iris=1.-smoothstep(11.,28.,abs(q.x-gaze));
      float narrow=blink*1.6+.24*readCue+(side>0.?.64:-.16)*assess+.10*bid;
      p.x-=gaze*lid*iris;
      p.y+=lid*(side*gaze*.44*iris+clamp(q.y*narrow,-13.,13.)-4.*readCue+2.*assess);
      p.y-=blink*lid*14.;
      float smile=(1.-smoothstep(18.,41.,abs(p.x-512.)))*(1.-smoothstep(5.,16.,abs(p.y-323.)));
      p.y+=smile*(bid*4.-readCue*2.-assess*side*2.)*abs(p.x-512.)/22.;
      return p/size;
    }
`;
  const fragment=(ruanMap?'#define RUAN_MAP\n':'')+(evaMaps?'#extension GL_OES_standard_derivatives : enable\n#define EVA_MAPS\n':'')+`
    precision highp float;
    varying vec3 pos,local,n,col,tailoring;
    varying float mat,depth;
    uniform vec3 eye, ship, walker;
    uniform vec4 bootContact[2];
    #ifdef EVA_MAPS
    uniform sampler2D evaFinish,evaDetail;
    // The exported UV follows the cloth even as the vertices skin across
    // joints. Derive a tangent frame after deformation and mirroring.
    vec3 evaLight(vec3 P,inout vec3 N,vec3 V,vec3 L,vec3 tint,float kind,bool inspect){
      vec3 a=texture2D(evaFinish,tailoring.xy).rgb;
      vec3 d=texture2D(evaDetail,tailoring.xy).rgb;
      vec3 dx=dFdx(P),dy=dFdy(P);
      vec2 uvx=dFdx(tailoring.xy),uvy=dFdy(tailoring.xy);
      vec3 T=dx*uvy.y-dy*uvx.y,B=dy*uvx.x-dx*uvy.x;
      float inv=sign(uvx.x*uvy.y-uvx.y*uvy.x)*inversesqrt(max(1.e-16,max(dot(T,T),dot(B,B))));
      N=faceforward(N,-V,N);
      bool cloth=kind<8.5,rubber=kind>8.75;
      float alloy=step(8.66,kind)*(1.-step(8.75,kind));
      // Wear is packed in the fractional channel. 2 denotes tailoring, 4 hand equipment.
      bool raon=tailoring.z>7.5;
      float surfaceWear=tailoring.z-(raon?6.:0.);
      bool equipment=surfaceWear>3.5;
      bool crew=surfaceWear>1.5&&!equipment;
      float exposure=smoothstep(.29,.99,surfaceWear-(equipment?4.:crew?2.:0.));
      float grit=clamp(a.b*1.44+.55*d.b,0.,1.);
      float scuffs=texture2D(evaDetail,tailoring.xy*.48).b;
      float pits=texture2D(evaFinish,tailoring.xy*.46).b;
      float flake=smoothstep(.14,.51,grit+.55*pits+exposure*.16);
      float polish=clamp(1.28*exposure*flake+.9*smoothstep(.15,.54,scuffs)+.36*smoothstep(.38,.78,pits)+.13*exposure,0.,1.);
      float bare=cloth?0.:rubber?.12*polish:polish;
      if(equipment)bare*=rubber?.12:.08+.41*exposure;
      float metal=cloth||rubber?0.:mix(.13+.59*alloy,.96,bare);
      float rough=clamp(a.g+(cloth?.22:rubber?.14:-.09)-.22*bare,.21,.94);
      vec2 slope=(d.rg-.488)*(cloth?.93:rubber?.39:.16);
      // Folds are anchored to cut panels. Suppress the fine stitch and twill
      // above their pixel footprint so distant wearers do not sparkle.
      float cavity=1.;
      if(crew){
        vec2 uv=tailoring.xy;
        vec2 footprint=fwidth(uv);
        float band=6.2831853*uv.x;
        if(cloth){
          bool hanging=kind>8.1;
          bool quilt=kind>8.28;
          float bias=sin(2.*band+uv.y*8.)+1.45*cos(band-uv.y*4.);
          float phase=uv.y*29.+bias*2.+.66*sin(uv.y*20.+band*3.);
          float wave=hanging?band*3.+sin(band*2.+uv.y*1.3)+.45*bias:phase;
          float fold=sin(wave)+.48*sin(1.93*wave+.8*bias);
          float clear=1.-smoothstep(.019,.066,max(footprint.y,footprint.x));
          float seam=abs(fract(uv.x+.5)-.5);
          float aa=max(.001,footprint.x);
          float stitch=(1.-smoothstep(.001,.006+aa,abs(seam-.018)))*
             smoothstep(-.34,.24,sin(uv.y*362.))*(1.-smoothstep(.002,.01,footprint.y));
          float pressure=hanging?.72:.35+.45*smoothstep(-.3,.8,cos(band+uv.y*3.));
          cavity=1.+clear*pressure*(.08*fold-.16*smoothstep(.69,1.38,-fold));
          if(!hanging)cavity*=1.-.4*(1.-smoothstep(.002,.011+aa,seam))+.37*stitch;
          if(inspect){
            float run=sin(uv.y*445.);
            float border=abs(seam-.028);
            float sewing=(1.-smoothstep(.001,.005+aa,border))*smoothstep(-.7,.1,run);
            float hem=1.-smoothstep(.0,.013+aa,border);
            cavity*=1.+clear*(.82*sewing-.32*hem+.11*(a.r-.64));
            slope.x+=.2*clear*hem*sign(seam-.028);
          }
          if(quilt){
            vec2 dart=vec2(uv.x+uv.y,uv.x-uv.y)*3.8;
            vec2 tuck=abs(fract(dart+.5)-.5);
            float seamDist=min(tuck.x,tuck.y);
            cavity*=1.-.42*(1.-smoothstep(.001,.044+aa,seamDist))*clear;
            slope+=.19*sin(dart*6.2831853)*clear;
          }
          float thread=sin(uv.x*883.+uv.y*512.)*(1.-smoothstep(.001,.005,aa+footprint.y));
          float ridge=.28*cos(wave)+.16*cos(1.93*wave+.8*bias);
          slope+=vec2(.12*thread)+clear*pressure*(hanging?vec2(ridge,.06*sin(phase)):vec2(.14*cos(wave+band),ridge));
          slope+=.38*(texture2D(evaDetail,uv*2.8).rg-.49);
          vec3 nap=texture2D(evaFinish,uv*1.8).rgb;
          cavity*=clamp(.57+.65*nap.r-.43*nap.b,.55,1.16);
          // Lofted coats have a warp running from the yoke to the hem.
          if(hanging&&!quilt){
            float pleat=sin(band*4.+.79*cos(uv.y*3.+band)+.4*bias);
            cavity*=1.-.19*pow(max(0.,pleat),4.)*clear;
            slope.x+=.23*pleat*clear;
          }
          rough=.82;
        }else{
          cavity=.96+.16*(a.r-.6)-.31*grit;
          slope*=rubber?1.:1.85;
          rough=clamp(rough-.09+grit*.23,.24,.85);
        }
      }
      if(equipment){
        // The glove pads are matte. Keep wear on metal edges, under a fine satin grain.
        vec3 grain=texture2D(evaDetail,tailoring.xy*vec2(2.2,5.3)).rgb;
        float pad=cloth||rubber?1.:0.;
        cavity=clamp(.94+.21*(a.r-.46)+.12*(grain.r-.5)-.17*grit,.68,1.1);
        slope+=(grain.rg-.5)*mix(.16,.54,pad);
        rough=mix(clamp(.36+.28*grain.b-.12*bare+.06*a.r,.29,.6),.71,pad);
      }
      N=normalize(N+inv*(slope.x*T+slope.y*B));
      vec3 H=normalize(V+L),R=reflect(-V,N);
      float nh=max(0.,dot(N,H)),nv=clamp(dot(N,V),.001,1.),nl=max(0.,dot(N,L));
      float boot=1.-smoothstep(.09,.65,local.z);
      float dirt=grit*(.27+.59*boot);
      vec3 paint=tint*(cloth?.45+.84*a.r:.70+.46*a.r);
      paint=mix(paint,vec3(.46,.232,.098),dirt*(cloth?.60:.84));
      paint=mix(paint,vec3(.40,.18,.064),bare*.67);
      paint=mix(paint,vec3(.95,.84,.66),smoothstep(.48,.96,bare)*.92);
      // GGX distribution with Schlick geometry and Fresnel terms.
      vec3 f0=mix(vec3(.04),paint*paint,metal);
      vec3 fres=f0+(1.-f0)*pow(1.-clamp(dot(H,V),0.,1.),5.);
      float a2=rough*rough*rough*rough,k=(rough+1.)*(rough+1.)*.125;
      float den=nh*nh*(a2-1.)+1.;
      float D=a2/(3.14159*den*den);
      float vis=.25/((nv*(1.-k)+k)*(nl*(1.-k)+k));
      float rim=pow(1.-nv,3.);
      float sky=.5+.5*R.z;
      vec3 env=mix(vec3(.28,.16,.09),vec3(.53,.68,.88),sky);
      env+=vec3(.54,.46,.34)*exp(-abs(R.z-.26)*12.);
      vec3 diff=paint*paint*(1.-.76*metal);
      vec3 bounce=vec3(.21,.23,.28)*(.72+.28*N.z)+vec3(.09,.044,.018)*max(0.,-N.z);
      vec3 radiance=diff*bounce+env*env*(f0+(.5-.38*rough)*rim)*(.8-.4*rough);
      radiance+=(diff+3.14159*D*vis*fres)*vec3(1.06,.914,.74)*nl;
      radiance+=vec3(.16,.23,.33)*max(0.,dot(N,normalize(vec3(-.55,-.74,.44))))*(.3+rim);
      if(crew){
        vec3 edgeLight=vec3(1.,.72,.45)*pow(max(0.,dot(N,normalize(vec3(.32,.84,.45)))),3.);
        radiance=radiance*(cloth?.87:.82)+edgeLight*(.035+rim*.38);
        radiance+=env*env*(cloth?.075:.19)*rim;
        if(inspect&&!cloth&&!rubber){
          float strip=exp(-abs(R.z-.51)*33.);
          float key=exp(-abs(R.y+.67+.23*R.z)*20.)*smoothstep(-.2,.42,R.z);
          radiance+=vec3(.46,.69,.91)*(.13*strip+.22*key)*(.35+metal)*(1.-grit*.7);
        }
      }
      if(equipment){
        // Grazing reflections separate a cutting bevel from the dark receiver.
        float strip=exp(-abs(R.z-.48)*9.);
        float horizon=exp(-abs(R.z+.078)*19.);
        float window=exp(-abs(R.z-.61)*27.);
        float steelMask=alloy*(.23+.77*exposure);
        radiance+=steelMask*(vec3(.86,.52,.32)*horizon+vec3(.69,.88,1.)*window)*(.22+.36*rim);
        radiance+=vec3(.54,.69,.84)*steelMask*.096*pow(1.-nv,1.4);
        float key=max(0.,dot(N,normalize(vec3(-.29,.71,.64))));
        radiance+=vec3(1.,.73,.54)*(.065*key*key+.18*rim)*(.18+metal);
        radiance+=vec3(.59,.73,.94)*(.016+.19*strip*metal)*(.34+nv);
      }
      if(raon){
        // The red enamel has a warm clear coat over a dark, matte undersuit.
        float paintMask=smoothstep(.035,.22,tint.r-tint.g);
        vec3 coat=mix(vec3(.90,.77,.68),vec3(.92,.67,.44),paintMask);
        vec3 edgeKey=vec3(1.,.65,.39)*pow(max(0.,dot(R,normalize(vec3(.23,.62,.86)))),13.);
        float band=exp(-8.*abs(R.z-.52));
        float facing=max(0.,N.z);
        radiance=radiance*coat*(.58+.40*facing+.22*nl)+(.032+.13*paintMask)*edgeKey;
        radiance+=paint*paint*(.117+.147*facing)+(.035+.23*metal)*rim*vec3(1.,.68,.49);
        // Broad, low leather highlights and a narrow break along enamel edges.
        float leather=cloth||rubber?1.:0.;
        float skyEdge=exp(-18.*abs(R.z-.36));
        radiance*=mix(.87,.68,leather);
        radiance+=vec3(.99,.79,.61)*(.042+.078*paintMask)*skyEdge*(1.-leather*.85)*(.32+.68*nl);
        radiance+=vec3(.51,.65,.78)*.04*pow(1.-nv,3.)*leather;
        if(!cloth&&!rubber)radiance+=vec3(.96,.81,.67)*(.048*band+.23*edgeKey)*(.22+metal+paintMask*.19);
      }
      return sqrt(max(radiance,vec3(0.)))*cavity;
    }
    vec3 evaGlass(vec3 normal,vec3 eyeDir){
      vec3 r=reflect(-eyeDir,normal);
      float h=r.z+.065+.16*r.x;
      float ridge=.04*sin(12.*r.y+3.*r.x)+.019*sin(36.*r.y)+.009*sin(76.*r.y);
      float sky=smoothstep(-.005,.018,h-ridge);
      float flare=pow(max(0.,dot(r,normalize(vec3(.963,.21,-.173)))),80.);
      float star=pow(max(0.,dot(r,normalize(vec3(.963,.21,-.173)))),720.);
      vec3 earth=vec3(.071,.048,.054)+vec3(.23,.112,.039)*exp(-abs(h)*5.)*(.67+.33*sin(h*51.+ridge*32.));
      vec3 top=mix(vec3(.22,.20,.255),vec3(.046,.068,.119),smoothstep(.08,.85,h));
      vec3 rgb=mix(earth,top,sky);
      rgb+=vec3(1.,.46,.131)*exp(-abs(h-.045)*23.)*(.29+.45*sky);
      rgb+=vec3(.92,.48,.18)*flare+vec3(1.,.96,.87)*star;
      rgb+=vec3(.89,.90,1.)*pow(max(0.,dot(r,normalize(vec3(.89,.27,.38)))),425.);
      return rgb+vec3(.17,.23,.3)*pow(1.-abs(dot(normal,eyeDir)),3.);
    }
    #endif
    uniform float fittingRoom;
    uniform vec3 up;
    uniform sampler2D suitDepth;
    float contactShade(vec3 point,vec3 normal){
      vec3 p=point-vec3(0.,0.,.99),toward=vec3(up.z,0.,-up.x);
      vec2 uv=vec2(-p.y,dot(p,up))*.43+.5;
      float d=dot(p,toward),occ=0.;
      vec2 dir=vec2(.8,.6);
      for(int i=0;i<24;i++){
        float t=(float(i)+.5)/24.;
        vec2 delta=(.007+.14*t*t)*dir;
        vec2 packedZ=texture2D(suitDepth,uv+.43*delta).rg;
        float z=2.*(packedZ.x+packedZ.y/255.)-1.-d;
        vec3 v=toward*z+up*delta.y-vec3(0.,delta.x,0.);
        float len=length(v);
        occ+=max(0.,(dot(normal,v)-.0016)/len-.07)*(1.-smoothstep(.04,.23,len));
        dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
      }
      return exp(-.185*occ);
    }
    uniform vec3 disturbance;
    uniform int droneCount;
    uniform vec4 droneCaster[6];
    uniform vec4 ledge[8];
    uniform int ledgeCount;
    uniform vec3 entrySun;
    uniform vec4 heatFlow;
    uniform vec3 groundDrive;
    uniform vec3 origin;
    uniform vec4 orbitCasters[4];
    uniform float castShadows;
    uniform float village, surfaceClimate, titleLight;
    uniform vec2 residents[3];
    uniform vec3 campObjects[8];
    uniform float time, ortho,space;
    uniform vec3 echoTint;
    uniform vec4 linkAura;
    uniform vec2 enemyStyle; // ordinary enemy fade, guardian attack light
    uniform float linkStyle;
    uniform sampler2D soil,panels,dorsal,carrierAtlas,crawlerEnamel,surveyCloth,bayAtlas;
    #ifdef RUAN_MAP
    ${faceShader}
    #endif
    uniform vec4 bayState;
    uniform mat3 attitude;
    float terrainNoise(vec3 p){
      vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      float tile=dot(i,vec3(1.,57.,113.));
      vec4 layers=tile+vec4(0.,57.,113.,170.);
      vec4 a=fract(sin(layers)*4375.23),b=fract(sin(layers+1.)*4375.23);
      vec4 v=mix(a,b,f.x);
      return mix(mix(v.x,v.y,f.y),mix(v.z,v.w,f.y),f.z);
    }
    // Advect the different wave scales along the surveyed channel.
    vec3 liquidSurface(vec3 normal,vec3 view,vec3 sun){
      float x=pos.x;
      float bank=pos.y-20.-5.*sin(.065*x)-2.*cos(.14*x);
      float tangent=.325*cos(.065*x)-.28*sin(.14*x);
      vec2 uv=vec2(x,bank);
      float clock=time*.72;
      vec2 flow=vec2(uv.x-clock,uv.y);
      float swell=terrainNoise(vec3(flow*vec2(.85,1.8),time*.21));
      float chop=terrainNoise(vec3(flow*vec2(2.7,5.3)+swell*1.5,time*.43));
      float fine=terrainNoise(vec3((uv-vec2(clock*.78,0.))*vec2(6.,13.)+chop,time*.72));
      float detail=1.-smoothstep(16.,50.,depth);
      vec2 slope=vec2(.21*(swell-.5)+.19*(fine-.5)*detail,.37*(chop-.5)+.15*(swell-.5));
      float ground=1.5*sin(.075*x)*cos(.091*pos.y)+.9*sin(.13*pos.y+.034*x);
      float bed=exp(-bank*bank/12.);
      float column=max(.0,-1.7-mix(ground,-2.5,bed)*clamp((length(pos.xy)-8.)/13.,0.,1.));
      float rim=abs(bank)-.17*sin(.86*x)-.085*sin(2.4*x+pos.y);
      column=min(column,max(0.,.85-1.14*smoothstep(1.22,2.58,rim)));
      float edge=column;
      slope.x-=slope.y*tangent;
      vec2 delta=pos.xy-disturbance.xy;
      delta.x*=.82;
      float distanceToWake=length(delta);
      float wake=disturbance.z*exp(-distanceToWake*1.55);
      float ring=sin(distanceToWake*22.-time*8.+chop*2.35+swell);
      slope+=delta/max(.01,distanceToWake)*ring*wake*.24;
      vec3 gravel=texture2D(soil,pos.xy*.43+slope*.22).rgb;
      vec3 bottom=mix(gravel*vec3(.81,.94,.93),vec3(.105,.46,.42),smoothstep(.0,.48,column));
      vec3 body=mix(bottom,vec3(.028,.215,.258),smoothstep(.17,.95,column));
      body+=vec3(.045,.105,.105)*(swell+chop-.8);
      float froth=1.-smoothstep(.0,.16,edge+.085*(fine-.55));
      float foam=froth*smoothstep(.28,.69,chop*.64+fine*.36)*.8;
      foam+=.37*smoothstep(.71,.92,fine*.45+chop*.55)*detail+.42*wake*smoothstep(.64,1.,ring);
      vec3 N=normalize(normal+vec3(slope,0.));
      vec3 reflected=reflect(-view,N);
      float fresnel=.055+.82*pow(1.-clamp(dot(view,N),0.,1.),3.5);
      vec3 sky=mix(vec3(.89,.69,.55),vec3(.38,.65,.83),smoothstep(.04,.72,reflected.z));
      sky=mix(vec3(.28,.16,.13),sky,smoothstep(-.03,.19,reflected.z+.10*(swell-.5)));
      float sunSpot=max(0.,dot(reflected,sun));
      float sheen=smoothstep(.67,.95,reflected.z)*smoothstep(.43,.72,chop+.25*(fine-.5));
      vec3 water=mix(body,sky,fresnel)+vec3(.27,.35,.38)*sheen;
      water+=vec3(1.,.91,.74)*(.45*pow(sunSpot,36.)+.95*pow(sunSpot,240.));
      return mix(water,vec3(.85,.97,.93),clamp(foam,0.,.94));
    }
    void shadeSurface(){
      float upperAir=groundDrive.z*smoothstep(200.,12000.,eye.z);
      vec3 N=normalize(n),L=normalize(mix(vec3(-.48,-.67,.58),entrySun,upperAir)),V=normalize(eye-pos);
      // A single opaque depth-tested pass preserves every finger, visor and
      // armour seam of the original mesh. The rim is view dependent.
      if(echoTint.g>0.){
        float rim=pow(1.-abs(dot(N,V)),2.);
        float scan=.5+.5*cos(pos.z*54.-time*7.);
        float wash=pow(max(.0,dot(col,vec3(.21,.66,.13))),.68);
        float light=.24+.38*max(.0,dot(N,L))+.48*wash;
        vec3 energy=echoTint*(light+.48*rim+.14*scan)+.34*col;
        gl_FragColor=vec4(energy+vec3(.44*rim+.12*scan*wash),1.);
        return;
      }
      if(fittingRoom>.5)L=normalize(vec3(.67,.51,.82));
      // Single-layer woven film. Light along the warp stays bright at a
      // grazing angle even where the background shows through the weave.
      if(abs(mat-8.25)<.008 && tailoring.z>=0.){
        vec2 st=tailoring.xy;
        float edge=min(st.x,1.-st.x);
        float grazing=1.-min(1.,abs(dot(N,V)));
        float glint=pow(1.-abs(dot(N,normalize(V+L))),4.);
        float threads=0.,aa=.028;
        #ifdef EVA_MAPS
          aa=max(.0005,fwidth(st.x));
          vec3 tangent=dFdy(pos)*dFdx(st.x)-dFdx(pos)*dFdy(st.x);
          tangent*=inversesqrt(max(1.e-16,dot(tangent,tangent)));
          float halfDot=dot(tangent,normalize(V+L));
          glint=pow(max(0.,1.-halfDot*halfDot),14.);
          threads=pow(.5+.5*cos(100.531*st.x),4.)*(1.-smoothstep(.018,.063,aa));
        #endif
        float trim=1.-smoothstep(.012,.021+aa,edge);
        float veil=.26+.16*(1.-st.y)+.19*grazing+.14*glint;
        float alpha=mix(veil,.91,max(.74*threads,trim));
        vec3 rose=mix(col,vec3(1.,.53,.72),.49)*(.79+.32*abs(dot(N,L)));
        vec3 silk=rose+vec3(1.,.68,.62)*(.24*glint+.33*threads+.44*trim+.14*grazing);
        gl_FragColor=vec4(silk*alpha,alpha);
        return;
      }
      vec3 H=normalize(L+V),base=col,light=vec3(1.);
      float spec=0.;
      if(mat< -11.5){
        if(mat> -12.5){
          float falloff=.56+.42*abs(dot(N,V));
          float pulse=.95+.05*sin(time*4.+pos.x*.09);
          gl_FragColor=vec4(col*falloff*pulse+vec3(.06,.04,.015),1.);return;
        }
        vec3 bounce=normalize(vec3(.15,.65,-.82));
        float rim=pow(max(0.,1.-abs(dot(N,V))),3.);
        float specular=pow(max(0.,dot(N,normalize(V+bounce))),33.);
        vec3 lit=col*(.38+.7*max(0.,dot(N,L))+.52*max(0.,dot(N,bounce)));
        gl_FragColor=vec4(lit+vec3(.53,.73,1.)*(.19*rim+.39*specular),1.);return;
      }else if(mat< -9.5){
        vec3 plate=texture2D(panels,local.xy).rgb;
        float wear=dot(plate,vec3(.22,.68,.10));
        float edge=pow(max(0.,1.-abs(dot(N,V))),3.);
        vec3 fill=normalize(vec3(.16,.74,-.84));
        bool lower=mat< -10.5;
        float diffuse=lower?.59+.37*max(0.,dot(N,fill))+.48*max(0.,dot(N,L)):.76+.41*max(0.,dot(N,L));
        float shine=pow(max(0.,dot(N,lower?normalize(fill+V):H)),26.+48.*wear);
        vec3 metal=plate*diffuse+vec3(.74,.86,1.)*(.22*edge+.43*shine)*(.18+wear);
        gl_FragColor=vec4(metal+col,1.);return;
      }else if(mat>31.5){
        vec2 q=local.xy;
        if(dot(q,q)>1.||n.z<=.001)discard;
        vec3 samplePos=vec3(q*2.4+local.z*16.,time*.64+local.z*4.);
        float eddy=terrainNoise(samplePos);
        float wisps=terrainNoise(samplePos*2.75+eddy*1.7);
        float density=1.-smoothstep(.0,1.,length(q)+.55*(.5-eddy)+.26*(.5-wisps));
        float alpha=n.z*density*(.58+.63*wisps);
        vec3 mist=col*(.83+.19*eddy+.14*q.y);
        gl_FragColor=vec4(mist*alpha,alpha);return;
      }else if(mat>30.5){
        float r=dot(local.xy,local.xy);
        if(r>=1.)discard;
        float age=local.z,fade=smoothstep(0.,.16,age)*(1.-smoothstep(.48,1.,age));
        float curl=terrainNoise(vec3(local.xy*2.+n.x*7.,age*4.));
        float core=exp(-3.*r);
        float alpha=heatFlow.w*fade*(1.-r)*(1.-r)*(.14+.28*curl);
        vec3 glow=mix(vec3(1.,.26,.075),vec3(1.,.88,.52),core*(1.-age)*heatFlow.w);
        gl_FragColor=vec4(glow*alpha,alpha);return;
      }else if(mat>28.5){
        float wind=dot(N,heatFlow.xyz),lee=1.-smoothstep(-.9,.5,wind);
        vec3 flow=vec3(dot(attitude[0],heatFlow.xyz),dot(attitude[1],heatFlow.xyz),dot(attitude[2],heatFlow.xyz));
        vec3 across=local-flow*dot(local,flow);
        float strands=terrainNoise(across*13.+local*2.+flow*time*4.);
        float eddies=terrainNoise(local*5.+flow*time*6.+strands*1.8);
        float rim=pow(1.-abs(dot(N,V)),1.45);
        float front=smoothstep(-.28,.75,wind);
        float bright=clamp(.18+front*.63+strands*.35+rim*.19,0.,1.);
        vec3 fire=mix(vec3(1.,.115,.024),vec3(1.,.63,.17),bright*bright);
        fire=mix(fire,vec3(1.,.94,.73),smoothstep(.76,.99,bright)*heatFlow.w);
        float alpha=heatFlow.w*(.08+rim*.48)*smoothstep(-.55,.65,wind)*(.42+.58*eddies);
        if(mat>29.5)alpha*=.17;
        gl_FragColor=vec4(fire*alpha,alpha);return;
      }else if(mat>27.5){
        vec2 p=pos.xy;
        float broad=texture2D(soil,p*.00053).r;
        float strata=texture2D(soil,vec2(p.x+.32*p.y,p.y)*vec2(.003,.013)).g;
        vec2 uv=p*.15;
        vec3 gravel=mix(texture2D(soil,uv).rgb,texture2D(soil,vec2(-uv.y,uv.x)*.36+.21).rgb,.26);
        float distanceFromSite=length(p-vec2(24.,0.));
        float regional=smoothstep(110.,680.,distanceFromSite);
        vec3 earth=gravel*vec3(.97,.90,.89);
        vec2 tilted=vec2(.83*p.x+.56*p.y,-.56*p.x+.83*p.y);
        float deposits=texture2D(soil,tilted*.00081+vec2(broad*.35,strata*.09)).g;
        earth=mix(earth,vec3(.50,.31,.235)*(.40+.52*strata+.40*broad+.64*deposits),regional*.85);
        float exposed=smoothstep(.08,.36,length(N.xy));
        float seams=sin(pos.z*.38+5.*deposits);
        earth*=1.+regional*(.72*(broad-.50)+.64*(deposits-.48)+.065*exposed*seams);
        vec3 rollingNormal=normalize(mix(vec3(0.,0.,1.),N,.72));
        earth*=vec3(.60,.635,.72)+vec3(.62,.54,.42)*max(0.,dot(rollingNormal,L));
        float spread=smoothstep(85.,920.,abs(p.x));
        float channel=20.+5.*sin(p.x*.065)+2.*cos(p.x*.14)
          +spread*(41.*sin(p.x*.0037)+78.*sin(p.x*.0016)-5.*sin(p.x*.065));
        float bank=abs(p.y-channel),width=1.65+spread*6.;
        earth=mix(earth,vec3(.52,.35,.23)*(.76+.38*strata),1.-smoothstep(width,width+2.+spread*10.,bank));
        earth=mix(earth,vec3(.23,.38,.37)*(.86+.28*broad),1.-smoothstep(width*.72,width+.24,bank));
        earth=mix(earth,vec3(.66,.49,.41),smoothstep(33.,107.,depth)*mix(.48,.12,regional));
        earth=mix(earth,vec3(.69,.49,.43),1.-exp(-depth*.00035));
        float coverage=(1.-smoothstep(2200.,5000.,eye.z))*(1.-smoothstep(7500.,15500.,depth));
        gl_FragColor=vec4(earth*coverage,coverage);return;
      }else if(mat>26.5){
        float puff=1.-smoothstep(.06,1.,length(local.xy));
        float eddy=.62+.38*terrainNoise(pos*vec3(2.4,2.4,5.)+time*.18);
        float alpha=.34*local.z*puff*eddy;
        gl_FragColor=vec4(col*alpha,alpha);return;
      }else if(mat>25.5){
        float alpha=.60*local.z*(1.-smoothstep(.1,1.,length(local.xy)));
        gl_FragColor=vec4(col*alpha,alpha);return;
      }else if(mat>24.5){
        vec3 s=normalize(local);
        vec2 uv=vec2(atan(s.y,s.x)/6.283185+.5,asin(clamp(s.z,-1.,1.))/3.141593+.5);
        float continental=terrainNoise(s*4.+11.);
        float ridges=terrainNoise(s*11.+2.*continental),fine=terrainNoise(s*29.+ridges);
        float height=.65*continental+.24*ridges+.11*fine;
        vec3 surface=mix(vec3(.12,.17,.23),vec3(.68,.33,.18),smoothstep(.46,.51,height));
        surface=mix(surface,vec3(.86,.64,.41),smoothstep(.53,.74,height));
        surface*=.80+.48*texture2D(soil,uv*vec2(9.,7.)).g;
        float cloud=terrainNoise(s*vec3(8.,8.,17.)+2.*ridges+time*.0002);
        surface=mix(surface,vec3(.83,.80,.75),smoothstep(.57,.80,cloud)*.68);
        float sun=dot(N,L),rim=pow(1.-max(0.,dot(V,N)),3.8);
        gl_FragColor=vec4(surface*(.095+.98*max(0.,sun))+
            vec3(.29,.48,.66)*rim*smoothstep(-.38,.54,sun),1.);return;
      }else if(mat>21.5){
        float axial=clamp(local.x,0.,1.),edge=pow(abs(dot(N,V)),.95);
        float wave=.84+.16*cos(24.*axial-time*23.);
        float alpha=mat>22.5?.18+.72*edge:(.06+.65*edge)*pow(1.-axial,.65)*wave;
        vec3 glow=mix(col,vec3(.93,1.,1.),edge*(1.-.8*axial));
        gl_FragColor=vec4(glow*alpha,alpha);return;
      }else if(mat>15.5){
        vec2 uv=vec2(local.y+.43*local.x,local.z-.59*local.x);
        float grain=texture2D(soil,uv*1.6).g,stone=texture2D(soil,uv*.48+.37).r;
        float rim=pow(1.-abs(dot(N,V)),3.);
        if(mat<19.5){
          float strata=local.z+.28*local.x-.20*local.y;
          float coarse=texture2D(soil,uv*.23+.53).r;
          float band=abs(sin(strata*9.+4.*stone+grain*2.));
          vec2 slopes=vec2(texture2D(soil,uv*1.6+vec2(.009,0.)).g,
                           texture2D(soil,uv*1.6+vec2(0.,.009)).g)-grain;
          N=normalize(N+attitude*vec3(slopes*2.5,-.65*slopes.x));
          float surface=clamp((stone-.42)*2.6+(grain-.30)*1.8+.62,0.,1.);
          base*=mix(.43,1.41,surface);
          if(mat>17.5){
            float fracture=abs(fract(strata*2.2+coarse*.58+stone*.24)-.48);
            base=mix(base,vec3(.10,.28,.37),.78*(1.-smoothstep(.015,.048,fracture)));
            base=mix(base,vec3(.70,.83,.84),.81*smoothstep(.59,.82,surface));
            spec=.34*pow(max(0.,dot(N,H)),57.)+.08*rim;
          }else{
            base=mix(base,mat<16.5?vec3(.61,.32,.15):vec3(.62,.54,.72),.68*(1.-smoothstep(.025,.22,band)));
            spec=.27*stone*pow(max(0.,dot(N,H)),22.);
          }
        }else{
          base*=.79+.37*grain;
          spec=.42*pow(max(0.,dot(N,H)),32.)+.10*rim;
        }
      }else if(mat<1.5 && mat>.5){
        vec2 uv=pos.xy*.15;
        vec3 t=texture2D(soil,uv).rgb, b=texture2D(soil,vec2(-uv.y,uv.x)*.36+.21).rgb;
        base=mix(t,b,.26)*vec3(.97,.90,.89);
        if(surfaceClimate<.5){
          // Wind sorts dark gravel into troughs between pale fans of silt.
          float bend=terrainNoise(vec3(pos.xy*.14,.52));
          vec2 drift=vec2(dot(pos.xy,vec2(.4,.91)),dot(pos.xy,vec2(-.91,.4)));
          vec2 sand=drift*vec2(.16,.62)+bend*.43;
          float grit=texture2D(soil,sand).g;
          float wash=smoothstep(.29,.73,bend+.55*(grit-.4)+.3*(b.g-.42));
          float ridge=sin(drift.y*18.+bend*33.+grit*4.);
          float nearDetail=1.-smoothstep(5.,17.,length(eye-pos));
          base*=mix(vec3(.72,.74,.82),vec3(1.09,1.22,1.31),wash);
          base*=1.+nearDetail*(.64*(grit-.39)+.055*ridge*wash);
          base+=vec3(.085,.074,.058)*smoothstep(.56,.69,grit)*nearDetail;
          float shade=0.;
          for(int i=0;i<8;i++){
            if(i>=ledgeCount)break;
            vec4 rock=ledge[i];
            vec2 rel=(pos.xy-rock.xy)/rock.z;
            vec2 tail=rel-vec2(.42,.58)*rock.w/rock.z;
            float shadow=.41*(1.-smoothstep(.44,1.32,length(rel)))+.34*(1.-smoothstep(.38,1.21,length(tail)));
            shade=max(shade,shadow*(1.-smoothstep(9.,17.,distance(rock.xy,walker.xy))));
          }
          base*=1.-shade*vec3(.97,.85,.69);
        }
        if(surfaceClimate>.5){
          float grain=dot(base,vec3(.38,.48,.14));
          float warp=terrainNoise(vec3(uv*.85,.42));
          float seam=abs(sin(1.45*pos.y+.53*pos.x+warp*13.+.55*t.g));
          if(surfaceClimate<1.5){
            float drift=smoothstep(.27,.73,warp+.46*(b.g-.36));
            base=mix(vec3(.17,.32,.41),vec3(.74,.87,.94),drift)*(.58+grain);
            base*=.80+.20*smoothstep(.01,.095,seam);
            spec=.3*pow(max(0.,dot(N,H)),18.);
          }else{
            float salt=smoothstep(.42,.69,warp+.16*t.r);
            base=mix(vec3(.30,.20,.17),vec3(.79,.55,.27),salt)*(.42+1.32*grain);
            base+=vec3(.25,.16,.07)*(1.-smoothstep(.04,.27,seam))*salt;
          }
        }
        if(pos.z< -1.24&&abs(pos.y-20.-5.*sin(pos.x*.065)-2.*cos(pos.x*.14))<3.3){
          float damp=1.-smoothstep(-1.74,-1.31,pos.z+.16*(t.g-.4));
          float fade=1.-smoothstep(2.28,3.3,abs(pos.y-20.-5.*sin(pos.x*.065)-2.*cos(pos.x*.14)));
          base*=mix(vec3(1.),vec3(.51,.61,.68),damp*fade);
        }
        if(mat>1.2)base*=mix(.60,.96,col.r);
        vec2 axis=vec2(cos(groundDrive.x),sin(groundDrive.x)),beam=vec2(-axis.y,axis.x);
        vec2 offset=pos.xy-ship.xy-(ship.z+1.5)*vec2(.83,1.15);
        vec2 q=vec2(dot(offset,axis),dot(offset,beam));
        vec2 s=q/(vec2(5.4,1.55)+ship.z*.095);
        vec2 pods=(q-vec2(-3.5,sign(q.y)*1.87))/(vec2(1.75,.85)+ship.z*.09);
        float shadow=max(exp(-dot(s,s)*1.22),exp(-dot(pods,pods)*1.35))*.67/(1.+ship.z*.12);
        vec2 a=(pos.xy-walker.xy-vec2(.28,.38))/vec2(.52,.61);
        vec2 boots=(pos.xy-walker.xy)/vec2(.32,.31);
        float contact=.49*exp(-dot(boots,boots)*1.27)*(1.-smoothstep(.0,.47,walker.z));
        if(bootContact[0].w>0.){
          contact=0.;
          for(int i=0;i<2;i++){
            vec4 foot=bootContact[i];
            vec2 delta=pos.xy-foot.xy,axis=vec2(cos(foot.z),sin(foot.z));
            vec2 d=vec2(dot(delta,axis)/.25,dot(delta,vec2(-axis.y,axis.x))/.142);
            contact=max(contact,.73*foot.w*exp(-dot(d,d)*1.35));
          }
        }
        base*=(1.-shadow)*(1.-contact-.31*exp(-dot(a,a)*1.5)/(1.+walker.z*1.2));
        for(int i=0;i<6;i++){
          if(i>=droneCount)break;
          vec4 d=droneCaster[i];
          if(d.z<0.){
            vec2 axis=vec2(cos(d.w),sin(d.w)),side=vec2(-axis.y,axis.x);
            vec2 offset=pos.xy-d.xy;
            vec2 contact=vec2(dot(offset,axis),dot(offset,side));
            vec2 hull=abs(contact)-vec2(.87,.65);
            vec2 shadowOffset=pos.xy-(d.xy+vec2(.49,.66));
            vec2 penumbra=abs(vec2(dot(shadowOffset,axis),dot(shadowOffset,side)))-vec2(.87,.60);
            float shade=.38*(1.-smoothstep(.0,.47,length(max(hull,0.))))+.25*(1.-smoothstep(.02,.69,length(max(penumbra,0.))));
            base*=1.-shade;continue;
          }
          vec2 v=pos.xy-d.xy-d.z*vec2(.33,.46),axis=vec2(cos(d.w),sin(d.w));
          vec2 localShadow=vec2(dot(v,axis),dot(v,vec2(-axis.y,axis.x)));
          localShadow/=vec2(.55,1.03)+.16*d.z;
          base*=1.-.62*exp(-2.*dot(localShadow,localShadow))/(1.+.46*d.z);
        }
        vec2 deck=pos.xy-ship.xy;
        vec2 spots=abs(vec2(dot(deck,axis),dot(deck,beam)))-vec2(2.7,1.42);
        base+=vec3(.10,.16,.19)*min(1.,groundDrive.y/5.)*exp(-dot(spots,spots)/(1.+ship.z*.10)-ship.z*.24);
      }else if(mat>1.5&&mat<2.5){
        float v=texture2D(soil,pos.xy*.43+pos.z*.14).g;
        base*=.78+.47*v+.07*sin(26.*pos.z+v*6.);
        if(mat>2.30&&mat<2.39){
          // Project onto the dominant cliff plane to keep seams continuous on vertical cuts.
          vec2 uv=vec2(dot(pos.xy,vec2(.73,.68)),pos.z)+pos.yx*.13;
          float grain=texture2D(soil,uv*1.57).g;
          float coarseness=texture2D(soil,vec2(pos.x-pos.y,pos.z)*.62).r;
          float worn=smoothstep(.32,.92,N.z+.31*(grain-.4));
          float layer=pos.z*5.8+dot(pos.xy,vec2(.42,-.21))+.63*v+.122*grain+.16*sin(pos.x*8.+pos.y);
          float cut=abs(fract(layer)-.5);
          float crack=1.-smoothstep(.01,.125,cut);
          float quartz=1.-smoothstep(.016,.085,abs(cut-.14));
          base*=.43+1.38*grain+.30*coarseness;
          if(mat<2.34){
            base*=1.-.29*crack*(1.-worn);
            base+=vec3(.135,.083,.041)*(worn+quartz*coarseness);
          }else{
            base+=vec3(.22,.33,.30)*smoothstep(.25,.57,grain)*quartz+vec3(.125,.11,.092)*coarseness;
            base+=vec3(.48,.235,.106)*smoothstep(.56,.79,coarseness)*crack;
            base*=.66+.34*smoothstep(.35,.87,length(local.xy));
            spec=.28*pow(max(0.,dot(N,H)),19.)*coarseness;
          }
          base*=.79+.21*smoothstep(-.22,.6,N.z);
        }else if(mat>2.1){
          vec2 st=pos.xy+vec2(.47,-.71)*pos.z;
          float fine=texture2D(soil,st*2.1).r;
          float layers=sin(dot(pos,vec3(3.,-1.5,24.))+8.*v+1.5*fine+3.*sin(pos.x+pos.z*3.));
          float crust=smoothstep(.45,.95,N.z);
          base*=.71+.46*fine+.095*layers+.09*crust;
          base+=vec3(.11,.066,.035)*crust+.041*smoothstep(.91,1.,layers);
        }
        if(surfaceClimate>.5&&surfaceClimate<1.5){
          float frost=smoothstep(.44,.86,N.z+.66*(v-.41));
          base=mix(base*vec3(.64,.93,1.26),vec3(.62,.75,.81)*(.62+v),frost);
        }
      }else if(mat>3.05&&mat<3.45){
        // Fleet paint, brushed hardware and canopy glass share a hull-space panel grid.
        vec3 axis=abs(N*attitude);
        vec2 uv=axis.z>axis.y&&axis.z>axis.x?local.xy:axis.y>axis.x?local.xz:local.yz;
        vec3 key=normalize(vec3(.44,-.52,.86));
        float rim=pow(1.-min(1.,abs(dot(N,V))),3.);
        float gleam=max(0.,dot(N,normalize(V+key)));
        float sun=max(0.,dot(N,key));
        float bounce=max(0.,dot(N,vec3(-.7,.57,.38)));
        vec3 rgb=base*(vec3(.25,.27,.32)+vec3(.83,.76,.69)*sun+vec3(.22,.26,.34)*bounce);
        float under=mix(.69,1.,smoothstep(-7.,4.,local.z));
        if(mat>3.405){
          // Volumetric-looking plasma bands stay anchored to the sphere as it opens.
          vec3 g=normalize(local+vec3(10.,0.,0.));
          float twist=sin(dot(g,vec3(3.,4.,7.))+time*.94);
          float whirl=sin(8.*g.z+4.*twist+3.*g.y-time*.75);
          float thread=pow(1.-abs(whirl),3.);
          rgb=mix(vec3(.20,.06,.49),vec3(.72,.35,1.),.5+.5*twist);
          rgb+=vec3(.23,.58,.83)*thread+vec3(.53,.78,1.)*pow(1.-rim,6.)*.69;
          rgb+=vec3(.59,.33,.81)*smoothstep(.28,.8,rim);
        }else if(mat>3.345){
          // Thin film shifts with view angle. No steel panel joints on membranes.
          bool foil=mat<3.375;
          float inc=abs(dot(N,V));
          float grain=sin(local.y*.63+sin(local.x*.54)*1.6+local.z*.79);
          vec3 shift=.5+.5*cos(vec3(.4,2.4,4.9)+inc*10.+grain*.94);
          if(foil){
            vec2 grid=vec2(abs(local.x)+abs(local.y),abs(local.x)-abs(local.y))*.55;
            vec2 lines=smoothstep(vec2(.445),vec2(.5),abs(fract(grid)-.5));
            float gleamLine=pow(abs(cos(grain*.21+inc*3.+local.z*.09)),12.);
            rgb=vec3(.105,.076,.145)+shift*vec3(.11,.086,.112)+base*sun*.62;
            rgb+=vec3(1.,.69,.28)*(.32*gleamLine+.056*(lines.x+lines.y)+.54*rim);
          }else{
            rgb=base*(.41+.53*sun)+(.15+.13*grain)*shift+.34*pow(gleam,26.);
            rgb+=vec3(.49,.83,.78)*rim;
          }
        }else if(mat>3.25){
          vec3 R=reflect(-V,N);
          float horizon=smoothstep(.0,.95,R.z);
          vec2 panes=fract(vec2(uv.x*.32,uv.y*.17)+R.xy*.23);
          float cabin=smoothstep(.35,.44,panes.y)*(1.-smoothstep(.49,.54,panes.y))
            *step(.24,panes.x)*step(.2,fract(uv.x*1.4));
          cabin*=1.-smoothstep(.45,.91,axis.z);
          rgb=base*(.29+.57*horizon)+vec3(.035,.11,.16)*horizon;
          rgb+=vec3(1.,.52,.13)*(.54*cabin+.14)*(1.-horizon);
          rgb+=vec3(.08,.14,.17)*smoothstep(.27,.43,R.z)*(1.-smoothstep(.43,.62,R.z));
          rgb+=vec3(.45,.68,.75)*pow(max(0.,1.-abs(R.z-.24)),36.)+.3*rim;
          rgb+=vec3(1.,.89,.74)*pow(gleam,85.);
        }else{
          bool metal=mat>3.15;
          vec2 cell=(uv+vec2(1.4,.75))/(metal?vec2(5.3,3.6):vec2(10.4,6.75));
          cell.x+=mod(floor(cell.y),2.)*.37;
          vec2 edge=min(fract(cell),1.-fract(cell));
          float joint=min(edge.x*1.55,edge.y);
          float part=fract(sin(dot(floor(cell),vec2(43.1,9.3)))*234.7);
          float grit=fract(sin(dot(floor(uv*5.),vec2(12.78,57.11)))*483.1);
          rgb*=under*(.89+.13*part+.08*grit);
          rgb*=.39+.61*smoothstep(.001,.035,joint);
          rgb*=1.-.36*grit*(1.-smoothstep(.014,.14,joint));
          rgb+=vec3(.11,.09,.07)*(1.-smoothstep(.003,.012,abs(joint-.041)));
          rgb*=.55+.45*smoothstep(.008,.027,length(edge-vec2(.055,.079)));
          rgb+=vec3(.25,.21,.15)*step(.91,grit)*(1.-smoothstep(.02,.095,joint));
          rgb+=vec3(1.,.9,.76)*(metal?.74:.38)*pow(gleam,metal?42.:22.);
          rgb+=vec3(.53,.73,1.)*(rim*.32+bounce*bounce*(metal?.23:.08));
        }
        if(titleLight>.5){
          // Low sun over Slo, with a cool reflected fill on the engine side.
          vec3 stellar=normalize(vec3(.96,.13,.44));
          float keyLight=max(0.,dot(N,stellar));
          float glint=max(0.,dot(N,normalize(V+stellar)));
          float faceLight=clamp(.43+.44*N.z+.09*local.z,0.,1.);
          rgb*=mix(vec3(.23,.29,.35),vec3(.60,.61,.62),faceLight);
          rgb+=vec3(1.,.59,.28)*(.69*keyLight*base+.91*pow(glint,42.)+.79*rim*keyLight);
          rgb+=vec3(.06,.20,.34)*max(0.,-N.x)*smoothstep(17.,51.,-local.x);
        }
        gl_FragColor=vec4(rgb,1.);return;
      }else if(mat>2.5&&mat<3.5){
        float a=.5-atan(local.z,local.y)/6.283185;
        base=texture2D(panels,vec2(clamp(.5+local.x/104.,.001,.999),a)).rgb;
        vec4 paint=texture2D(dorsal,vec2((local.x+52.)/104.,.5+local.y/52.));
        base=mix(base,paint.rgb,paint.a*smoothstep(.12,.78,dot(N,attitude[2]))*.88);
        spec=.20*pow(max(0.,dot(N,H)),26.);
      }else if(mat>3.5&&mat<4.5){
        float f=pow(1.-abs(dot(N,V)),3.);
        base=mix(vec3(.04,.105,.15),vec3(.53,.72,.75),f+.21*max(0.,N.z));
        spec=.82*pow(max(0.,dot(N,H)),64.);
      }else if(mat>4.5&&mat<5.5){
        vec3 surface=liquidSurface(faceforward(N,-V,N),V,L);
        if(surfaceClimate>.5&&surfaceClimate<1.5)surface=surface*vec3(.68,.87,1.1)+vec3(.11,.21,.31);
        if(surfaceClimate>1.5)surface=surface*vec3(1.1,.78,.45)+vec3(.12,.08,.03);
        gl_FragColor=vec4(mix(surface,vec3(.66,.49,.41),.62*smoothstep(33.,107.,depth)),1.);
        return;
      }else if(mat>5.5&&mat<6.5){
        vec3 lightColor=col;
        if(fittingRoom>1.5&&tailoring.z>=0.){
          float edge=pow(1.-abs(dot(N,V)),2.);
          float key=pow(max(0.,dot(reflect(-V,N),normalize(vec3(.72,.33,.61)))),12.);
          lightColor=col*(.84+.16*N.z)+vec3(.37*edge+.67*key);
        }
        gl_FragColor=vec4(lightColor,1.);return;
      }
      else if(mat>6.5&&mat<6.98){
        // Battle surfaces: premultiplied ground contact, brine skin, quartz and dock alloy.
        if(mat<6.6){
          gl_FragColor=vec4(vec3(.012,.022,.04)*col.r,col.r);return;
        }
        N=faceforward(N,-V,N);
        float rim=pow(1.-clamp(dot(N,V),0.,1.),2.);
        if(mat<6.7){
          vec3 stream=local*vec3(2.3,4.,3.)+vec3(time*1.8,0.,0.);
          float bend=terrainNoise(stream);
          float ribbon=sin(local.y*19.+local.z*5.+bend*6.+local.x*4.);
          float foam=smoothstep(.86,1.,ribbon)*smoothstep(.15,.52,local.z);
          float gloss=pow(max(0.,dot(H,N)),32.);
          base=mix(col*.83,col*1.38,clamp(.5*bend+.5*N.z,0.,1.));
          base+=vec3(.15,.64,.69)*(rim+.31*foam);
          spec=.83*gloss+.23*foam;
        }else if(mat<6.8){
          float band=local.z*15.+local.x*7.+local.y*4.;
          float shard=.5+.5*sin(band+1.4*terrainNoise(local*4.));
          float facet=pow(max(0.,dot(N,H)),13.);
          base=col*(.73+.38*shard)+vec3(.36,.28,.63)*rim;
          base+=vec3(.18,.12,.25)*smoothstep(.965,1.,shard);
          spec=.56*facet;
        }else{
          vec2 uv=vec2(pos.x+.37*pos.y,pos.y+pos.z*.83);
          vec2 grain=texture2D(soil,uv*.52).rg;
          float fine=texture2D(soil,uv*6.).r;
          float dirt=texture2D(soil,uv*.095).r;
          base=col*clamp(.44+.65*grain.g+.34*fine+.39*dirt,.54,1.24);
          float chip=smoothstep(.70,.88,fine+.27*grain.g);
          base=mix(base,vec3(.55,.56,.53),chip*.45);
          if(mat>6.9){
            vec2 seam=abs(fract((pos.xy+vec2(2.,.5))/vec2(4.,3.))-.5);
            float border=max(seam.x,seam.y);
            float track=abs(abs(pos.x-23.)-2.35);
            float wheel=1.-smoothstep(.12,.55,track+.15*(fine-.44));
            base*=1.-.34*wheel-.47*smoothstep(.456,.50,border);
            base+=vec3(.12,.14,.15)*(1.-smoothstep(.0,.005,abs(border-.472)));
            base*=1.-.38*smoothstep(22.,27.,pos.y);
          }
          spec=(.06+.18*grain.r)*pow(max(0.,dot(N,H)),24.);
        }
      }
      else if(mat>6.5&&mat<7.5){
        float wear=texture2D(soil,local.xy*2.5+local.z*.8).r;
        base*=.91+.17*wear;
        spec=.32*pow(max(0.,dot(N,H)),42.);
        if(mat>7.47){
          N=faceforward(N,-V,N);
          vec3 reflection=reflect(-V,N);
          float sky=smoothstep(-.12,.35,reflection.z);
          float grazing=pow(1.-abs(dot(V,N)),3.);
          float alpha=.32+.43*grazing;
          vec3 glass=mix(vec3(.14,.12,.09),vec3(.47,.57,.60),sky);
          gl_FragColor=vec4(glass*alpha,alpha);return;
        }else if(mat>7.4){
          float rim=pow(1.-abs(dot(N,V)),3.);
          vec3 reflected=reflect(-V,N);
          float sky=smoothstep(.24,.76,reflected.z);
          float glint=smoothstep(.89,.985,dot(reflected,normalize(vec3(.76,.34,-.55))));
          base=mix(col*1.16,vec3(.76,.88,.85),.32*sky+.28*rim+.38*glint);
          spec=.70*pow(max(0.,dot(N,H)),78.);
        }else if(mat>7.2){
          float dust=terrainNoise(local*1.34);
          float pits=smoothstep(.79,.97,terrainNoise(local*18.));
          base=col*(.96+.05*dust-.115*pits);
          base=mix(base,vec3(.42,.36,.28),.16*smoothstep(.61,.84,dust));
          spec=.095*pow(max(0.,dot(N,H)),25.);
        }else if(mat>7.1){
          vec2 uv=vec2(local.x+.37*local.y,local.z+.61*local.y);
          float grit=texture2D(soil,uv*1.9).g;
          float dust=(1.-smoothstep(.62,1.6,local.z))*(.18+.38*grit);
          base=mix(col*(.90+.22*grit),vec3(.38,.275,.20),dust);
          spec=.16*pow(max(0.,dot(N,H)),32.);
        }else if(mat>7.08){
          vec2 uv=local.xz*3.9+local.y*.32;
          float grit=texture2D(soil,uv).r;
          base=mix(col*(.65+.67*grit),vec3(.40,.29,.21),.22+.18*grit);
          spec=.23*pow(max(0.,dot(N,H)),28.);
        }
      }
      #ifdef RUAN_MAP
      else if(mat< -7.5){
        vec2 uv=mat< -8.5?merchantFace(local.xy):local.xy;
        base=texture2D(merchantAtlas,uv).rgb;
        spec=.065*pow(max(0.,dot(N,H)),38.);
      }
      #endif
      else if(mat< -6.5){
        base=texture2D(bayAtlas,local.xy).rgb;
        spec=.09*pow(max(0.,dot(N,H)),42.);
      }else if(mat< -5.5){
        vec3 dye=texture2D(surveyCloth,local.xy).rgb;
        base=dye*(.90+.12*col);
        spec=.032*pow(1.-abs(dot(N,V)),2.);
      }else if(mat< -4.5){
        vec3 coat=texture2D(crawlerEnamel,local.xy).rgb;
        base=coat*(.86+.14*col);
        spec=.17*pow(max(0.,dot(N,H)),36.);
      }else if(mat<-.5){
        vec2 quadrant=vec2(mat< -3.5 || (mat< -1.5 && mat> -2.5)?1.:0.,mat< -2.5?1.:0.);
        vec2 uv=.5*(quadrant+mix(vec2(.004),vec2(.996),clamp(local.xy,0.,1.)));
        vec3 dye=texture2D(carrierAtlas,uv).rgb;
        vec3 reference=mat< -3.5?vec3(.22,.31,.22):mat< -2.5?vec3(.29,.18,.12):mat< -1.5?vec3(.46,.31,.14):vec3(.13,.19,.20);
        vec3 fibre=clamp(dye/reference,.36,1.83);
        float contrast=mat< -3.5?.52:mat< -2.5?.59:mat< -1.5?.50:.46;
        base=col*mix(vec3(1.),fibre,contrast);
        float relief=dot(dye-texture2D(carrierAtlas,uv+vec2(.001,-.001)).rgb,vec3(.28,.55,.17));
        base*=1.+.4*clamp(relief,-.18,.18);
        spec=(mat< -3.5?.21:mat< -2.5?.14:.045)*pow(max(0.,dot(N,H)),mat< -3.5?33.:18.);
      }
      else if(mat>11.53&&mat<11.98){
        // Body-space machining marks travel with the spindle. Reflections
        // stay in world space as the flats turn past the sky and sun.
        vec2 uv=vec2(local.x+.31*local.z,local.y+.57*local.z);
        float wear=texture2D(soil,uv*9.).r;
        float grit=texture2D(soil,uv*21.).g;
        float grazing=pow(1.-min(1.,abs(dot(N,V))),3.);
        float shine=max(0.,dot(N,H));
        if(mat<11.7){
          vec3 reflection=reflect(-V,N);
          float polishing=.5+.5*sin(2100.*local.x+grit*9.);
          float sky=smoothstep(-.3,.34,reflection.z+grit*.09);
          vec3 env=mix(vec3(.47,.34,.31),vec3(.74,.88,1.13),sky);
          float streak=exp(-abs(reflection.z-.28)*14.)+.42*exp(-abs(reflection.z+.37)*25.);
          base*=env*(.77+.41*wear+.12*polishing)+vec3(streak*.62);
          spec=.13*grazing+.09*streak+pow(shine,mat>11.59?78.:32.)*.81;
          if(mat>11.64)base*=vec3(1.32,.99,.75);
        }else if(mat<11.79){
          base=mix(base,vec3(.48,.48,.45),smoothstep(.64,.85,wear+.2*(grit-.3)));
          base*=.71+.48*grit;
          spec=.23*pow(shine,19.);
        }else if(mat<11.9){
          float weave=sin(uv.x*1670.)*sin(uv.y*2090.);
          base*=.67+.46*wear+.33*grit+.079*weave;
          spec=.046*grazing+.067*pow(shine,11.);
        }else{base*=1.65;spec=.14;}
      }
      else if(mat>11.5){
        vec2 uv=abs(N.z)>.65?pos.xy:vec2(abs(N.x)>abs(N.y)?pos.y:pos.x,pos.z);
        float patina=texture2D(soil,uv*.39).g,grain=texture2D(soil,uv*2.6).r;
        if(mat>12.1&&mat<12.4){
          float pits=terrainNoise(pos*24.);
          float strata=terrainNoise(pos*vec3(9.,9.,49.)+2.*pits);
          float salt=smoothstep(.58,.84,strata+.19*(grain-.5));
          base*=.49+.65*grain+.28*pits+.23*strata;
          base=mix(base,base*1.3+vec3(.18,.16,.12),salt);
          spec=.19*salt*pow(max(0.,dot(N,H)),14.);
        }else if(mat<12.5){
          base*=.64+.48*patina+.27*grain;
          base=mix(base,col*.64,.18*smoothstep(.8,.97,fract(uv.y*3.+.16*patina)));
        }else if(mat<12.8){
          float fibres=texture2D(soil,uv*vec2(.32,3.7)).r;
          float ring=sin(uv.y*138.+8.*patina+2.*fibres);
          base*=.69+.41*fibres+.16*patina+.045*ring;
          spec=.085*pow(max(0.,dot(N,H)),13.);
        }else if(mat<13.1){
          base=mix(base*.75,base*1.2,grain);
          base=mix(base,vec3(.20,.35,.32),.46*smoothstep(.36,.63,patina));
          spec=.31*pow(max(0.,dot(N,H)),18.);
        }else if(mat<13.3){
          vec3 reflected=reflect(-V,N);
          float edge=pow(1.-abs(dot(N,V)),3.);
          base*=.89+.23*grain+.06*sin(pos.z*180.+patina*4.);
          spec=.17*edge+.082*smoothstep(.02,.13,reflected.z)+.72*pow(max(0.,dot(N,H)),56.);
        }else if(mat<13.5){
          base*=1.16+.22*grain;
          spec=.15;
        }else if(mat<14.5){
          N=faceforward(N,-V,N);
          float weave=sin(uv.x*97.)*sin(uv.y*119.);
          if(mat>14.3){
            float row=pos.z*64.;
            float stake=(pos.x+pos.y)*39.;
            weave=sin(row*6.283+sin(stake)*1.34)+.64*cos(stake*2.+floor(row)*3.14159);
            base*=.95+.17*weave;
          }else if(mat>14.1){
            base+=vec3(.064,.094,.03)*max(0.,dot(-N,L));
          }
          base*=.83+.25*grain+.065*weave*(1.-smoothstep(3.,12.,depth));
          if(village>.5 && mat<14.1 && N.z>.9 && abs(pos.x-29.)<.87){
            // Soft contact shadows beneath the glazed pots on each runner.
            float k=clamp(floor((pos.x-29.)/.536+.5),-1.,1.);
            vec2 pot=pos.y>18.?vec2(29.+k*.536,22.1+.047*cos((k+1.)*3.)):vec2(29.63,14.5);
            vec2 q=(pos.xy-pot)/vec2(.168,.132);
            base*=1.-.61*exp(-dot(q,q))-.24*exp(-.46*dot(q-.93,q-.93));
          }
        }else if(mat>=15.02&&mat<=15.22){
          // Naru workshop finishes. Use local coordinates for moving fittings.
          vec3 axis=abs(N*attitude);
          vec2 sheet=axis.z>max(axis.x,axis.y)?local.xy:axis.x>axis.y?local.yz:local.xz;
          float brushed=texture2D(soil,sheet*vec2(.68,7.8)).g;
          float spots=texture2D(soil,sheet*.83).r;
          float steel=step(15.15,mat),paint=step(15.05,mat)-steel;
          float rim=pow(1.-clamp(dot(N,V),0.,1.),3.);
          float sky=smoothstep(-.24,.58,reflect(-V,N).z);
          base*=.74+.36*spots+.12*brushed;
          base=mix(base,vec3(.39,.32,.26),paint*.36*smoothstep(.61,.77,spots)*smoothstep(.38,.61,brushed));
          base+=steel*(vec3(.095,.137,.16)*sky+.11*(brushed-.5));
          spec=(.06+.25*paint+.64*steel)*pow(max(0.,dot(N,H)),18.+27.*steel)+rim*(.036+.118*steel);
        }else base*=.65+.43*grain+.27*patina;
      }
      else if(mat>11.34&&mat<11.45){
        vec3 R=reflect(-V,N);
        vec2 uv=vec2(local.x-.7*local.y,local.z+.24*local.y);
        float grain=texture2D(soil,uv*2.8).g;
        float edge=pow(1.-min(1.,abs(dot(V,N))),3.);
        float flare=pow(max(0.,dot(N,H)),78.);
        float sky=smoothstep(.04,.36,R.z);
        float band=exp(-abs(R.z-.28)*21.);
        if(mat>11.405){
          base*=.53+.47*sky+.41*grain;
          base+=vec3(1.,.68,.31)*(.42*band+.28*edge);
          spec=flare;
        }else{
          // Growth planes behind the polished exterior, parallax relative to its edges.
          float plane=uv.y*7.+uv.x*3.4+dot(V,vec3(.32,.09,.45))+.29*grain;
          float split=1.-smoothstep(.0,.073,abs(fract(plane)-.5));
          float silk=smoothstep(.91,1.,sin(uv.x*223.+uv.y*18.+grain*4.));
          float clear=smoothstep(.25,1.23,local.z);
          base*=.46+.39*clear+.36*grain+.23*sky;
          base*=.53+.47*smoothstep(.30,.62,local.z);
          base+=vec3(.26,.91,.83)*(.21*clear+.17*split+.08*silk+.38*edge);
          base=mix(base,vec3(.76,1.,.97),.31*band+(mat>11.38?.15:0.));
          spec=.15*edge+.9*flare+.17*band;
        }
      }
      else if(mat>10.5){
        vec2 uv=vec2(local.x+.47*local.y,local.z-.21*local.y);
        float grain=texture2D(soil,uv*2.3).g;
        float seam=abs(sin(17.*uv.y+6.*uv.x+grain*4.));
        base*=.67+.61*grain;
        base=mix(base,vec3(.52,.38,.22),.58*(1.-smoothstep(.035,.19,seam)));
        spec=(.13+.22*grain)*pow(max(0.,dot(N,H)),27.);
        if(mat>11.1){
          float grazing=pow(1.-abs(dot(N,V)),2.);
          float split=smoothstep(.95,.99,abs(sin(dot(local,vec3(8.,5.,23.))+grain*2.)));
          vec3 sky=mix(vec3(.09,.34,.37),vec3(.61,.97,.91),smoothstep(.12,.32,reflect(-V,N).z));
          base=mix(base,sky,.12+.32*grazing)+vec3(.07,.19,.19)*split;
          spec+=.12*grazing+.55*pow(max(0.,dot(N,H)),52.);
        }
      }
      else if(mat>7.5){
        float grain=texture2D(soil,(local.xy+local.z*vec2(.39,.73))*2.7).g;
        if(mat>8.54 && mat<8.96){
          // The survey suit and field kit share fired enamel, machined trim,
          // grip rubber and a sky-reflecting optical coating.
          N=faceforward(N,-V,N);
          vec3 ray=reflect(-V,N);
          float edge=pow(1.-abs(dot(V,N)),3.);
          float wear=texture2D(soil,(local.xz+local.yy*vec2(.67,-.44))*4.).g;
          float sky=smoothstep(-.12,.42,ray.z);
          if(mat>8.92){
            // Thin-film colour shifts with angle on the grown mineral plates.
            float f=abs(dot(N,V));
            vec3 tint=.5+.5*cos(vec3(1.8,3.9,5.4)+f*10.+2.8*wear+.8*sin(local.z*27.));
            vec3 shell=mix(vec3(.36,.34,.34),col,.34+.44*sky);
            base=shell*(.84+.15*tint)+vec3(.12,.14,.16)*edge+vec3(.065,.022,.008);
            spec=.19*exp(-abs(ray.z-.35)*7.)+.23*pow(max(0.,dot(N,H)),32.)+.07*edge;
            base*=.88;
          }else if(mat>8.85){
            float ridge=.011*sin(ray.x*13.+ray.y*7.);
            float h=ray.z+.04-ridge+.095*ray.x;
            float sun=pow(max(0.,dot(ray,normalize(vec3(.83,.56,-.122)))),142.);
            vec3 reflected=mix(vec3(.083,.054,.049),vec3(.051,.096,.16),sky);
            reflected+=vec3(.46,.188,.07)*exp(-abs(h)*9.);
            reflected+=vec3(.35,.146,.071)*exp(-abs(h)*54.);
            reflected+=vec3(.054,.074,.11)*smoothstep(.16,.95,ray.z);
            base=reflected+vec3(.07,.118,.154)*edge;
            spec=.13*edge+.94*sun+.38*pow(max(0.,dot(ray,normalize(vec3(.8,-.41,.48)))),85.);
          }else if(mat>8.75){
            base*=.73+.32*wear+.09*grain;
            spec=.05*edge+.037*pow(max(0.,dot(N,H)),12.);
          }else{
            float steel=step(8.65,mat);
            vec2 along=vec2(local.x+local.y*.64,local.z-local.y*.27);
            float polish=texture2D(soil,along*vec2(.48,8.)).g;
            float scuff=smoothstep(.51,.71,wear)*smoothstep(.36,.63,grain);
            float dust=(1.-smoothstep(.04,.51,local.z))*(.12+.37*wear);
            base=mix(col,vec3(.36,.29,.23),min(.64,scuff*.61+dust));
            base*=.78+.29*grain+.13*wear+steel*(polish-.46)*.23;
            base+=vec3(.056,.085,.115)*sky*(.52+steel);
            float band=exp(-abs(ray.z-.32)*5.);
            spec=(.14+.19*steel)*edge+(.20+.32*steel)*pow(max(0.,dot(N,H)),32.+40.*steel);
            spec+=(.032+steel*.15)*band;
            if(abs(mat-8.63)<.006||abs(mat-8.73)<.006){
              float gloss=pow(max(0.,1.-abs(ray.z-.17)),12.);
              float streak=texture2D(soil,along*vec2(3.,21.)).r;
              base*=.68+.25*wear+.17*grain;
              base+=vec3(.35,.39,.44)*smoothstep(.61,.79,streak)*smoothstep(.38,.68,wear);
              spec+=gloss*(.11+.25*steel)+edge*.13;
            }
          }
        }else if(mat>9.05 && mat<9.45){
          N=faceforward(N,-V,N);
          float edge=pow(1.-abs(dot(V,N)),2.);
          if(mat<9.15){
            float cap=smoothstep(.24,.46,local.z);
            float chin=1.-smoothstep(.115,.235,local.z);
            float fleck=texture2D(soil,local.yz*1.6+local.xx*.57).r;
            base=mix(base,vec3(.15,.32,.38),cap*.54);
            base=mix(base,vec3(.89,.77,.54),chin*.46);
            base*=1.12+.18*(grain-.5)+.24*(fleck-.5);
            spec=.13*edge+.11*pow(max(0.,dot(N,H)),24.);
          }else{
            base*=mat<9.25?1.52:1.16;
            spec=.08*edge+.28*pow(max(0.,dot(N,H)),42.);
          }
        }else if(mat<8.5){
          float twill=sin((local.z+local.x*.28)*245.)*sin((local.y-local.x*.4)*175.);
          base*=.72+.35*grain+.055*twill*(1.-smoothstep(2.,7.,depth));
          if(mat>8.1){
            N=faceforward(N,-V,N);
            base*=.98+.18*texture2D(soil,local.yz*.85+local.xx*.37).r;
          }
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
      light=mix(light,vec3(.24,.31,.41)+vec3(.94,.82,.65)*lam+
        vec3(.16,.24,.34)*max(0.,dot(N,normalize(vec3(.44,.65,.62)))),max(space,upperAir));
      if(mat< -7.5)light=mix(vec3(1.04),light,.36);
      vec3 rgb=base*light+vec3(spec);
      if(mat>8.54 && mat<8.96){
        rgb+=base*(.12+.07*max(0.,N.z));
        if(mat<8.85)rgb*=.81+.19*smoothstep(-.84,.42,N.z);
      }
      #ifdef EVA_MAPS
      if(tailoring.z>=0. && mat>7.9){
        if(mat>8.85){
          rgb=evaGlass(N,V);
          if(mat>8.925&&mat<8.99){
            vec3 r=reflect(-V,N);
            float gold=1.-step(8.955,mat);
            vec3 hue=mix(vec3(.65,.145,.32),vec3(1.,.54,.14),gold);
            float highlight=pow(max(0.,dot(r,normalize(vec3(.56,.62,.54)))),14.);
            rgb=rgb*(.48+hue)+hue*(.085+.36*gold*smoothstep(.05,.68,r.z)+.65*highlight);
          }
        }
        else rgb=evaLight(pos,N,V,L,col,mat,fittingRoom>1.5);
      }
      #endif
      if(fittingRoom>.5){
        float studioRim=pow(1.-abs(dot(N,V)),3.);
        float side=pow(max(0.,dot(N,normalize(vec3(-.49,-.65,.46)))),2.);
        float occ=mix(.53,1.,smoothstep(-.93,.21,N.z));
        float weave=texture2D(soil,(local.zy+local.xx*.63)*7.55).r;
        rgb*=mix(occ,1.,tailoring.z>=0.?.57:0.)*(.86+.24*weave)*(.73+.27*smoothstep(-.04,.36,pos.z));
        rgb+=vec3(.19,.30,.39)*side+studioRim*vec3(.16,.18,.22);
        float fleck=fract(sin(dot(floor(local*800.),vec3(12.34,7.93,3.48)))*487.21);
        float grain=tailoring.z>=0.?.976+.048*fleck:.873+.255*fleck;
        if(fittingRoom>1.5)grain=mix(1.,grain,.34);
        rgb*=grain*contactShade(pos,faceforward(N,-V,N));
        rgb*=vec3(1.12,1.035,.97);
        if(fittingRoom>1.5){
          if(mat>8.85&&mat<9.5&&tailoring.z>=0.){
            // The glass mirrors the curved limb and the hangar strip lights.
            vec3 r=reflect(-V,N);
            float limb=r.z+.12+.16*r.x+.18*r.y*r.y;
            float slash=abs(r.y-.62+.26*r.z);
            float window=(1.-smoothstep(.04,.059,slash))*smoothstep(.12,.19,r.z)*(1.-smoothstep(.63,.68,r.z));
            rgb+=vec3(.12,.24,.35)*exp(-abs(limb)*51.)+vec3(.42,.59,.72)*window*(.5+.5*r.x);
            rgb+=vec3(.77,.9,1.)*exp(-abs(slash-.087)*140.)*smoothstep(.12,.19,r.z)*(1.-smoothstep(.64,.7,r.z));
          }
          vec3 sunDir=normalize(vec3(-.52,.83,.37));
          float back=pow(max(0.,dot(N,sunDir)),2.);
          float edge=pow(1.-abs(dot(N,V)),1.8);
          float glint=pow(max(0.,dot(reflect(-sunDir,N),V)),16.);
          rgb=rgb*vec3(.88,.92,1.03)+vec3(1.,.61,.31)*(back*(.46+.78*edge)+.55*glint);
          rgb+=vec3(.21,.47,.67)*edge*max(0.,-N.y);
        }
        rgb=rgb/(1.+.46*max(rgb-.67,vec3(0.)));
      }
      if(bayState.w>.5 && abs(pos.x-26.)<3.85 && pos.y>-2.9 && pos.y<4.94 && pos.z>2.95){
        vec3 bay=pos-vec3(26.,0.,3.45);
        float ceilingWash=exp(-.54*pow(abs(bay.x)-1.45,2.))*(.6+.4*max(N.z,0.));
        float rimLight=exp(-1.65*abs(abs(bay.x)-2.95))*(.6+.4*abs(N.x));
        float contact=(1.-smoothstep(0.,.52,bay.z))*smoothstep(2.3,3.3,abs(bay.x));
        float jamb=4.6-bay.y,aperture=bayState.z*1.22;
        float sunlit=smoothstep(-.06,.22,aperture-abs(bay.x-.24*jamb)) * bayState.z
                    * exp(-.49*max(0.,jamb)) * (.35+.65*abs(N.z));
        vec2 boot=(pos.xy-bayState.xy)/vec2(.45,.33);
        float shadow=.56*exp(-dot(boot,boot))*(1.-smoothstep(.04,.30,abs(bay.z)));
        vec3 normal=faceforward(N,-V,N);
        vec3 key=normalize(vec3(1.7-bay.x,-2.2,3.3-bay.z));
        vec3 fill=normalize(vec3(-3.1-bay.x,1.2,1.9-bay.z));
        float keyDiffuse=max(0.,dot(normal,key)),fillDiffuse=max(0.,dot(normal,fill));
        float sheen=pow(max(0.,dot(normal,normalize(key+V))),38.);
        vec3 lamps=vec3(.27,.33,.37)+(.40+.61*ceilingWash)*keyDiffuse*vec3(1.,.94,.78)
                   +(.25+.29*rimLight)*fillDiffuse*vec3(.55,.81,1.)+.11*ceilingWash;
        rgb=base*(lamps*(1.-contact*.34)*(1.-shadow)+sunlit*vec3(1.32,.83,.40))
            +vec3(.17,.16,.135)*sheen+vec3(spec*.50);
      }
      if(heatFlow.w>0.){
        float hot=smoothstep(-.24,.85,dot(N,heatFlow.xyz))*heatFlow.w;
        rgb+=vec3(1.,.24,.045)*hot*.84+vec3(.38,.34,.18)*hot*hot*hot;
      }
      if(castShadows>.5){
        float shade=0.;
        for(int i=0;i<4;i++){
          vec4 caster=orbitCasters[i];
          vec3 ray=caster.xyz-pos;
          float ahead=dot(ray,L);
          if(caster.w>0. && ahead>0. && distance(caster.xyz,origin)>1.){
            float width=length(ray-ahead*L)/caster.w;
            shade=max(shade,(1.-smoothstep(.70,1.10,width))*(1.-smoothstep(120.,280.,ahead)));
          }
        }
        rgb=mix(rgb,base*vec3(.19,.23,.29),shade*.86);
      }
      if(village>.5 && (abs(mat-1.)<.1 || (village<1.5&&abs(mat-15.)<.01))){
        float shade=0.;
        for(int k=0;k<3;k++){
          vec2 d=pos.xy-residents[k];
          vec2 s=(d-vec2(.32,.42))/vec2(.52,.77);
          shade=max(shade,.32*exp(-dot(s,s)*1.8)+.30*exp(-dot(d,d)*12.));
        }
        if(village>1.5){
          // Neve uses the same footprints as the pedestrian navigation graph.
          for(int k=0;k<8;k++){
            vec3 o=campObjects[k];
            vec2 d=(pos.xy-o.xy)/o.z;
            float contact=1.-smoothstep(.76,1.25,length(d));
            vec2 projected=(d-vec2(.33,.47))/vec2(1.13,1.2);
            shade=max(shade,.34*contact+.31*(1.-smoothstep(.75,1.31,length(projected))));
          }
          vec2 roof=abs(pos.xy-vec2(31.34,17.71));
          shade=max(shade,.34*(1.-smoothstep(1.36,2.06,max(roof.x,roof.y))));
        }else{
          vec2 a=(pos.xy-vec2(24.,13.3))/vec2(2.65,2.8);
          vec2 b=(pos.xy-vec2(31.9,12.2))/vec2(2.,1.9);
          vec2 c=(pos.xy-vec2(32.8,19.1))/vec2(2.4,2.);
          shade=max(shade,.40*exp(-min(dot(a,a),min(dot(b,b),dot(c,c)))));
          vec2 canopy=abs(pos.xy-vec2(24.15,18.5))-vec2(1.95,1.65);
          shade=max(shade,.31*(1.-smoothstep(-.35,.43,max(canopy.x,canopy.y))));
          vec2 bench=abs(vec2(pos.x-29.,abs(pos.y-18.3)-3.8));
          shade=max(shade,.48*(1.-smoothstep(-.11,.33,max(bench.x-.91,bench.y-.42))));
          shade=max(shade,.44*(1.-smoothstep(1.38,2.15,distance(pos.xy,vec2(31.,11.3)))));
          shade=max(shade,.36*(1.-smoothstep(1.7,2.9,distance(pos.xy,vec2(32.,18.3)))));
        }
        rgb*=1.-shade;
      }
      if(mat>2.5&&mat<4.5)rgb+=vec3(.09,.13,.16)*pow(1.-abs(dot(N,V)),3.);
      float fog=space>.5||ortho>.5?0.:smoothstep(33.,107.,depth)*mix(.62,.48,groundDrive.z);
      float terrainFade=1.;
      if(mat>.5&&mat<1.5&&ortho<.5)
        terrainFade=groundDrive.z>.5?1.-smoothstep(2200.,5000.,eye.z):1.-smoothstep(110.,360.,depth);
      gl_FragColor=vec4(mix(rgb,vec3(.66,.49,.41),fog)*terrainFade,terrainFade);
    }
    void main(){
      shadeSurface();
      if(bayState.w>1.5){
        vec2 d=pos.xy-bayState.xy;
        vec2 bay=(pos.xy-vec2(7.,4.3))/vec2(6.3,2.5);
        vec2 radio=pos.xy-vec2(-8.,1.3);
        vec3 grade=vec3(.85,.94,1.06)+vec3(0.,.23,.31)*exp(-.1*dot(radio,radio))
          +vec3(.27,.1,.02)*exp(-abs(pos.x-7.)*.55);
        if(pos.z<.04){
          grade*=1.-.72*exp(-dot(bay,bay));
          if(village>.5){
            float shadow=0.;
            for(int i=0;i<3;i++){
              vec2 offset=pos.xy-residents[i];
              shadow=max(shadow,.77*exp(-dot(offset,offset)*4.8));
            }
            vec2 desk=pos.xy-vec2(-10.95,1.14);
            grade*=1.-max(shadow,.69*exp(-dot(desk,desk)*5.));
          }
        }
        if(abs(pos.z-bayState.z)<.095)grade*=1.-.85*exp(-dot(d,d)*3.7);
        if(pos.z>bayState.z+.10){
          float key=exp(-dot(d,d)*1.36);
          grade+=key*vec3(.58,.49,.44);
          gl_FragColor.rgb+=vec3(.04,.052,.064)*key*gl_FragColor.a;
        }
        gl_FragColor.rgb*=grade;
      }
      if(enemyStyle.x>0.)gl_FragColor*=1.-enemyStyle.x;
      if(enemyStyle.y>0.)gl_FragColor.rgb+=vec3(.10,.062,.018)*enemyStyle.y*gl_FragColor.a;
      // Shade only the pilot's suit and weapon. Keep fabric and painted
      // surfaces visible inside the moving highlights.
      if(linkAura.w>0.){
        vec3 v=normalize(eye-pos);
        float grazing=1.-min(1.,abs(dot(normalize(n),v)));
        float rim=grazing*grazing;
        float age=linkAura.w;
        float tempo=age+max(0.,age-3.)*1.3;
        float beat=.5-.5*cos(tempo*7.854);
        vec3 p=pos-origin;
        // Energy travelling over actual posed surfaces, in suit space.
        float phase=tempo*7.854;
        float w=0.;
        if(linkStyle<.5)w=abs(dot(p.xy,vec2(.8,.6)))*9.-p.z*6.+phase*1.7;
        else if(linkStyle<1.5)w=length(p-vec3(0.,0.,1.3))*10.+phase;
        else if(linkStyle<2.5)w=p.z*10.-phase*1.6;
        else if(linkStyle<3.5)w=dot(floor(p*9.),vec3(1.9,3.3,2.1))-phase*.61;
        else if(linkStyle<4.5)w=atan(p.y,p.x+.0001)*2.+p.z*5.-phase;
        else if(linkStyle<5.5)w=sin(p.x*7.+p.z*4.)*2.+p.z*5.-phase*.77;
        else if(linkStyle<6.5)w=floor(p.z*5.)*1.27+phase;
        else w=p.z*13.+floor(tempo*7.)*1.47;
        float band=smoothstep(.4,.99,cos(w));
        float gain=(.86+.2*beat+.37*exp(-age*5.))*smoothstep(0.,.07,4.-age);
        vec3 energy=linkAura.xyz;
        vec3 shine=energy*(.26+.56*rim+.18*band)+vec3(.32*rim*rim+.05*band);
        gl_FragColor.rgb+=shine*gain*gl_FragColor.a;
      }
    }`;
  function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
  const pg=gl.createProgram();gl.attachShader(pg,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(pg,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(pg);
  if(!gl.getProgramParameter(pg,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pg));gl.useProgram(pg);
  const U={};for(const k of ['origin','scale','eye','right','up','front','lens','attitude','ortho','space','time','ship','walker','soil','panels','dorsal','impactLight','drift'])U[k]=gl.getUniformLocation(pg,k);
  const attrs=['position','normal','tint','material'].map(k=>gl.getAttribLocation(pg,k));
  const texCoord=gl.getAttribLocation(pg,'texCoord');
  const climateUniform=gl.getUniformLocation(pg,'surfaceClimate');
  const titleLight=gl.getUniformLocation(pg,'titleLight');
  function surfaceClimate(site){gl.uniform1f(climateUniform,site==='neve'?1:site==='tal'?2:0)}
  const villageFlag=gl.getUniformLocation(pg,'village'),villagers=gl.getUniformLocation(pg,'residents[0]');
  const groundDrive=gl.getUniformLocation(pg,'groundDrive');
  const disturbance=gl.getUniformLocation(pg,'disturbance');
  function waterWake(x,y,strength){gl.uniform3f(disturbance,x,y,strength)}
  const entrySun=gl.getUniformLocation(pg,'entrySun'),sunDirection=[-.48,-.67,.58];
  function groundShip(heading,lift,landing=false,sun=sunDirection){
    gl.uniform3f(groundDrive,heading,lift,Number(landing));gl.uniform3fv(entrySun,sun);
  }
  const droneCount=gl.getUniformLocation(pg,'droneCount'),droneCaster=gl.getUniformLocation(pg,'droneCaster[0]');
  const studioLight=gl.getUniformLocation(pg,'fittingRoom');
  const bootUniform=gl.getUniformLocation(pg,'bootContact[0]'),noFeet=new Float32Array(8);
  function bootShadows(v){gl.uniform4fv(bootUniform,v)}
  const ledgeCount=gl.getUniformLocation(pg,'ledgeCount'),ledge=gl.getUniformLocation(pg,'ledge[0]');
  function rockShadows(rocks,p,targets){
    const d=r=>(r.x-p.x)**2+(r.y-p.y)**2;
    const near=rocks.filter(r=>d(r)<289);
    for(const t of targets)if(t.kind==='ore'&&d(t)<289)near.push({x:t.x,y:t.y,r:t.hp?1.12:.86,h:t.hp?.96:.22});
    near.sort((a,b)=>d(a)-d(b));
    if(near.length>8)near.length=8;
    gl.uniform1i(ledgeCount,near.length);
    if(near.length)gl.uniform4fv(ledge,near.flatMap(r=>[r.x,r.y,r.r,r.h]));
  }
  function droneShadows(targets){
    const values=[];
    for(const t of targets){
      if(t.kind==='drone')values.push(t.x,t.y,t.h,t.attitude?.yaw??t.heading??0);
      if(values.length===24)break;
    }
    gl.uniform1i(droneCount,values.length/4);
    if(values.length)gl.uniform4fv(droneCaster,values);
  }
  const shadowFlag=gl.getUniformLocation(pg,'castShadows'),casters=gl.getUniformLocation(pg,'orbitCasters[0]');
  function orbitShadows(spheres){gl.uniform1f(shadowFlag,1);gl.uniform4fv(casters,spheres)}
  const campObjects=gl.getUniformLocation(pg,'campObjects[0]');
  function villageShadows(actors,footprints){
    gl.uniform1f(villageFlag,footprints?2:1);gl.uniform2fv(villagers,actors);
    if(footprints)gl.uniform3fv(campObjects,footprints);
  }
  // Reuse the hull sampler during the flagship draw on 8-unit WebGL devices.
  let defaultPanels;
  function armorTexture(atlas){
    gl.activeTexture(gl.TEXTURE1);
    if(!atlas||atlas.gpu){
      gl.bindTexture(gl.TEXTURE_2D,atlas?atlas.gpu:defaultPanels);
      return;
    }
    const tile=document.createElement('canvas');
    tile.width=2048;tile.height=1024;
    tile.getContext('2d').drawImage(atlas.image,0,0,2048,1024);
    texture(1,tile,atlas);
  }
  let soilMap;
  function texture(slot,source,atlas){
    gl.activeTexture(gl.TEXTURE0+slot);const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([157,116,88,slot===2?0:255]));
    if(slot===0)soilMap=t;
    if(atlas)atlas.gpu=t;else if(slot===1)defaultPanels=t;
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
    return upload;
  }
  texture(0,'regolith.jpg');texture(1,expeditionPaint());texture(2,'expedition-ship.png');
  const suitMaps=['finish','detail'],standardMaps=[];
  const materialReady=evaMaps?Promise.all(suitMaps.map((name,i)=>new Promise(resolve=>{
    const slot=8+i,im=new Image();
    gl.uniform1i(gl.getUniformLocation(pg,i?'evaDetail':'evaFinish'),slot);
    const upload=texture(slot,new ImageData(new Uint8ClampedArray(i?[125,125,0,255]:[171,142,0,255]),1),standardMaps[i]={});
    im.onload=()=>{upload(im);resolve(true)};
    im.onerror=()=>resolve(false);
    im.src='assets/eva/'+name+'.png';
  }))).then(flags=>flags.every(Boolean)):Promise.resolve(false);
  // Keep the two extra mip chains resident only while choosing a crew member.
  let inspection=null;
  function inspectMaterials(){
    if(!evaMaps||gl.getParameter(gl.MAX_TEXTURE_SIZE)<4096)return Promise.resolve(false);
    if(inspection)return inspection.ready;
    const maps=inspection=[];
    maps.ready=Promise.all([materialReady,...suitMaps.map(async name=>{
      const im=new Image();im.src='assets/eva/'+name+'-4k.png';
      await im.decode();return im;
    })]).then(([, ...images])=>{
      if(maps!==inspection||gl.isContextLost())return false;
      images.forEach((im,i)=>texture(8+i,im,maps[i]={}));
      return true;
    }).catch(()=>{if(maps===inspection)endInspection();return false});
    return maps.ready;
  }
  function endInspection(mesh){
    if(mesh)gl.deleteBuffer(mesh.buf);
    inspection?.forEach(({gpu},i)=>{
      gl.activeTexture(gl.TEXTURE0+8+i);
      gl.bindTexture(gl.TEXTURE_2D,standardMaps[i].gpu);gl.deleteTexture(gpu);
    });
    inspection=null;
  }
  gl.uniform1i(U.dorsal,2);
  gl.uniform1i(U.soil,0);gl.uniform1i(U.panels,1);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
  let merchantLoaded=false;
  const drawRuan=ruanMap&&typeof RuanRig!=="undefined"?RuanRig.create(gl,shader,pg,faceShader):null;
  const appraisal=gl.getUniformLocation(pg,'appraisal');
  function merchantPose({read=0,scan=0,assess=0,bid=0}={}){
    if(!merchantLoaded)return false;
    gl.uniform4f(appraisal,read,scan,assess,bid);
    return true;
  }
  if(ruanMap&&new URLSearchParams(location.search).get('ruan')!=='classic'){
    const portrait=new Image();
    portrait.onload=()=>{
      const tile=document.createElement('canvas');
      tile.width=1024;tile.height=2048;
      tile.getContext('2d').drawImage(portrait,0,0,tile.width,tile.height);
      gl.uniform1i(gl.getUniformLocation(pg,'merchantAtlas'),10);
      texture(10,tile);
      merchantLoaded=true;
    };
    portrait.src='assets/ruan/merchant.png';
  }
  let carrierTextureReady=false,crawlerTextureReady=false,surveyTextureReady=false,bayTextureReady=false;
  const bayState=gl.getUniformLocation(pg,'bayState');
  function berthLighting(x,y,z){gl.uniform4f(bayState,x,y,z,2)}
  function cabinLighting(x,y,open){gl.uniform4f(bayState,x,y,open,1)}
  // Reuse a staging buffer for animated meshes. bufferData copies its
  // contents on upload, so the next frame can overwrite this storage.
  let animatedVertices=new Float32Array(0);
  // Blender exports share vertex indices. Remap within one material only:
  // a seam can reuse positions while changing the tint or finish.
  const indexedField=gl.getExtension('OES_element_index_uint');
  const remaps=new WeakMap();
  function remap(indices){
    let entry=remaps.get(indices);
    if(!entry){
      const ids=new Map(),order=new Uint32Array(indices.length);
      for(let i=0;i<indices.length;i++){
        const id=indices[i];
        if(!ids.has(id))ids.set(id,ids.size);
        order[i]=ids.get(id);
      }
      entry={unique:Uint32Array.from(ids.keys()),order};
      remaps.set(indices,entry);
    }
    return entry;
  }
  function prepareIndices(mesh,groups){
    const prev=mesh.groups;
    if(prev?.length===groups.length&&groups.every((g,i)=>g===prev[i]))return;
    let total=0;
    for(const group of groups)total+=group.order.length;
    const ids=new Uint32Array(total);
    let offset=0,start=0;
    for(const group of groups){
      for(const i of group.order)ids[start++]=i+offset;
      offset+=group.unique.length;
    }
    mesh.elements??=gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,mesh.elements);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ids,gl.STATIC_DRAW);
    mesh.groups=groups;mesh.elementCount=total;
  }
  function build(faces,existing,refine,field=false){
    const mapped=!!faces.eva?.length||faces.some(f=>f.uv);
    let count=0;
    let silk=0;
    for(const face of faces){
      const size=Math.max(0,face.p.length-2)*3;
      count+=size;
      if(face.mat===8.25&&face.wear)silk+=size;
    }
    const parts=faces.eva||[];
    const prefix=count;
    const groups=field&&indexedField&&parts.length&&!refine?[]:null;
    for(const part of parts)for(const batch of part.batches){
      if(groups){const g=remap(batch.indices);groups.push(g);count+=g.unique.length}
      else count+=batch.indices.length;
    }
    const length=count*(mapped?13:10);
    if(existing&&length>animatedVertices.length) animatedVertices=new Float32Array(length);
    const raw=existing?animatedVertices.subarray(0,length):new Float32Array(length);
    // Put the small translucent section first to keep its indices 16 bit,
    // even when the opaque suit is subdivided for inspection.
    let cursor=silk*13,filmCursor=0;
    if(mapped&&!bayTextureReady&&faces.some(f=>f.mat===-7)){
      texture(6,CabinFinish.texture());gl.uniform1i(gl.getUniformLocation(pg,'bayAtlas'),6);bayTextureReady=true;
    }
    if(mapped&&!crawlerTextureReady&&faces.some(f=>f.mat===-5)){
      texture(4,'assets/crawler/field-enamel.jpg');gl.uniform1i(gl.getUniformLocation(pg,'crawlerEnamel'),4);crawlerTextureReady=true;
    }
    if(mapped&&!surveyTextureReady&&faces.some(f=>f.mat===-6)){
      texture(5,'assets/trike/survey-suit.jpg');gl.uniform1i(gl.getUniformLocation(pg,'surveyCloth'),5);surveyTextureReady=true;
    }
    if(mapped&&!carrierTextureReady&&faces.some(f=>f.uv&&!f.wear&&f.mat>=-4)){
      texture(3,'carrier-materials.jpg');gl.uniform1i(gl.getUniformLocation(pg,'carrierAtlas'),3);carrierTextureReady=true;
    }
    for(const f of faces){
      const film=f.mat===8.25&&f.wear;
      const resume=cursor;
      if(film)cursor=filmCursor;
      const a=f.p[0],c=f.color;
      for(let i=1;i<f.p.length-1;i++){
        const b=f.p[i],d=f.p[i+1];
        const ax=b[0]-a[0],ay=b[1]-a[1],az=b[2]-a[2];
        const bx=d[0]-a[0],by=d[1]-a[1],bz=d[2]-a[2];
        const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
        const len=Math.hypot(nx,ny,nz)||1;
        for(let j=0;j<3;j++){
          const index=j===0?0:i+j-1,p=f.p[index],n=f.normals?.[index];
          raw[cursor++]=p[0];raw[cursor++]=p[1];raw[cursor++]=p[2];
          raw[cursor++]=n?n[0]:nx/len;raw[cursor++]=n?n[1]:ny/len;raw[cursor++]=n?n[2]:nz/len;
          const shade=(f.ao?.[index]??1)/255;
          raw[cursor++]=c[0]*shade;raw[cursor++]=c[1]*shade;raw[cursor++]=c[2]*shade;raw[cursor++]=f.wear?-40-f.mat:(f.mat||0);
          if(mapped){
            const uv=f.uv?.[index];
            raw[cursor++]=uv?.[0]??0;raw[cursor++]=uv?.[1]??0;raw[cursor++]=f.wear?.[index]??0;
          }
        }
      }
      if(film){filmCursor=cursor;cursor=resume}
    }
    // Stream the skinned Blender geometry from indexed vertex channels.
    // Avoid allocating temporary face objects and arrays on every stride.
    let group=0;
    for(const {p,n,batches,tint,ao,uv,wear,raon,name} of parts){
      const finishOffset=raon||name?.startsWith('rush.')?6:0;
      for(const batch of batches){
        const {color,mat}=batch,indices=groups?groups[group++].unique:batch.indices;
        const c=tint||color;
        for(let i=0;i<indices.length;i++){
          const j=indices[i],v=p[j],normal=n[j],shade=(mat===6?1:ao[j*3])/255;
          raw[cursor++]=v[0];raw[cursor++]=v[1];raw[cursor++]=v[2];
          raw[cursor++]=normal[0];raw[cursor++]=normal[1];raw[cursor++]=normal[2];
          raw[cursor++]=c[0]*shade;raw[cursor++]=c[1]*shade;raw[cursor++]=c[2]*shade;
          raw[cursor++]=-40-mat;
          raw[cursor++]=uv[j][0];raw[cursor++]=uv[j][1];raw[cursor++]=wear[j]+finishOffset;
        }
      }
    }
    const mesh=existing||{buf:gl.createBuffer()};
    gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buf);
    const vertices=refine&&mapped?refine(raw):raw;
    gl.bufferData(gl.ARRAY_BUFFER,vertices,existing?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);
    mesh.mapped=mapped;mesh.count=vertices.length/(mapped?13:10);
    if(silk&&refine){
      silk=0;
      while(silk<mesh.count&&vertices[silk*13+9]===-48.25)silk+=3;
    }
    mesh.indexed=!!groups;
    if(groups){mesh.prefix=prefix;prepareIndices(mesh,groups)}
    mesh.filmCount=silk;
    if(silk){
      const size=silk/3;
      if(mesh.film?.order.length!==size)mesh.film={
        order:Array.from({length:size},(_,i)=>i),depth:new Float32Array(size),
        indices:new Uint16Array(silk),centres:new Float32Array(silk)
      };
      const {centres}=mesh.film;
      for(let i=0;i<silk;i+=3)for(let j=0;j<3;j++){
        const k=i*13+j;
        centres[i+j]=(vertices[k]+vertices[k+13]+vertices[k+26])/3;
      }
    }
    return mesh;
  }
  // Orthographic fitting camera only. Store eye-space distance at higher
  // precision than a single colour channel, independently of display size.
  let studioView=null,studioPass,viewFront,filmBuffer;
  function drawFilm({order,indices,depth,centres},attitude,scale){
    // Sort the two twisting hems together, in camera space. Keep depth
    // testing against the pilot, weapons and terrain, but never write depth.
    const [x,y,z]=viewFront;
    const axis=i=>scale[i]*(x*attitude[3*i]+y*attitude[3*i+1]+z*attitude[3*i+2]);
    const a=axis(0),b=axis(1),c=axis(2);
    for(let j=0;j<order.length;j++){
      const i=j*3;
      depth[j]=a*centres[i]+b*centres[i+1]+c*centres[i+2];
    }
    order.sort((i,j)=>depth[j]-depth[i]||i-j);
    for(let j=0;j<order.length;j++){
      const i=j*3,k=order[j]*3;
      indices[i]=k;indices[i+1]=k+1;indices[i+2]=k+2;
    }
    filmBuffer??=gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,filmBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STREAM_DRAW);
    glowPass(()=>gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0));
  }
  function makeStudioPass(){
    const target=gl.createFramebuffer(),depth=gl.createRenderbuffer(),map=gl.createTexture();
    const size=Math.min(2048,gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)),pass=gl.createProgram();
    gl.attachShader(pass,shader(gl.VERTEX_SHADER,`
      attribute vec3 position;
      uniform mat3 attitude;
      uniform vec3 scale,up;
      varying float d;
      void main(){
        vec3 p=attitude*(position*scale)-vec3(0.,0.,.99);
        float z=dot(p,vec3(up.z,0.,-up.x));
        gl_Position=vec4(vec2(-p.y,dot(p,up))*.86,-z,1.);
        d=.5+.5*z;
      }`));
    gl.attachShader(pass,shader(gl.FRAGMENT_SHADER,`
      precision highp float;
      varying float d;
      void main(){gl_FragColor=vec4(floor(d*255.)/255.,fract(d*255.),0.,1.);}`));
    gl.bindAttribLocation(pass,attrs[0],'position');
    gl.linkProgram(pass);
    if(!gl.getProgramParameter(pass,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pass));
    const transform=gl.getUniformLocation(pass,'attitude'),stretch=gl.getUniformLocation(pass,'scale'),up=gl.getUniformLocation(pass,'up');
    gl.activeTexture(gl.TEXTURE0+7);
    gl.bindTexture(gl.TEXTURE_2D,map);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    for(const filter of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D,filter,gl.NEAREST);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindFramebuffer(gl.FRAMEBUFFER,target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,map,0);
    gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
    gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,size,size);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
    gl.bindRenderbuffer(gl.RENDERBUFFER,null);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.uniform1i(gl.getUniformLocation(pg,'suitDepth'),7);
    return (first,count,attitude,scale)=>{
      gl.useProgram(pass);
      gl.bindFramebuffer(gl.FRAMEBUFFER,target);
      gl.viewport(0,0,size,size);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix3fv(transform,false,attitude);
      gl.uniform3fv(stretch,scale);
      gl.uniform3fv(up,studioView);
      gl.drawArrays(gl.TRIANGLES,first,count);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.useProgram(pg);
    };
  }
  function start(w,h,eye,right,up,front,lens,orthographic,time,ship,walker,space=false,drift=unlit,fitting=false){
    studioView=fitting?up:null;
    viewFront=front;
    gl.uniform1f(studioLight,fitting==='manifest'?2:fitting?1:0);
    gl.uniform1f(titleLight,typeof Origin!=='undefined'&&Origin.title?1:0);
    waterWake(0,0,0);
    gl.uniform1f(U.space,space?1:0);
    gl.uniform4f(bayState,0,0,0,0);
    surfaceClimate();gl.uniform1f(villageFlag,0);gl.uniform1i(droneCount,0);gl.uniform1i(ledgeCount,0);bootShadows(noFeet);
    groundShip(0,0);
    gl.uniform1f(shadowFlag,0);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    for(const [k,v] of Object.entries({eye,right,up,front,ship,walker,drift}))gl.uniform3fv(U[k],v);
    gl.uniform2fv(U.lens,lens);gl.uniform1f(U.ortho,orthographic?1:0);gl.uniform1f(U.time,time);
  }
  const unlit=[0,0,0];
  const heatUniform=gl.getUniformLocation(pg,'heatFlow');
  function heatFlow(direction=unlit,intensity=0){
    gl.uniform4f(heatUniform,direction[0],direction[1],direction[2],intensity);
  }
  function draw(mesh,origin=[0,0,0],scale=[1,1,1],pitch=0,bank=0,yaw=0,impactLight=unlit,localPitch=0){
    const cp=Math.cos(pitch),sp=Math.sin(pitch),cb=Math.cos(bank),sb=Math.sin(bank);
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const attitude=[cp*c,cp*s,sp,-sp*sb*c-cb*s,-sp*sb*s+cb*c,cp*sb,-sp*cb*c+sb*s,-sp*cb*s-sb*c,cp*cb];
    if(localPitch){
      const cos=Math.cos(localPitch),sin=Math.sin(localPitch);
      for(let i=0;i<3;i++){
        const forward=attitude[i],up=attitude[i+6];
        attitude[i]=forward*cos+up*sin;
        attitude[i+6]=up*cos-forward*sin;
      }
    }
    gl.uniformMatrix3fv(U.attitude,false,attitude);
    gl.uniform3fv(U.impactLight,impactLight);gl.uniform3fv(U.origin,origin);gl.uniform3fv(U.scale,scale);gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buf);
    const stride=mesh.mapped?52:40;
    if(mesh.mapped){gl.enableVertexAttribArray(texCoord);gl.vertexAttribPointer(texCoord,3,gl.FLOAT,false,stride,40)}
    else gl.disableVertexAttribArray(texCoord);
    attrs.forEach((attr,i)=>{gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,i===3?1:3,gl.FLOAT,false,stride,i*12)});
    const first=mesh.filmCount||0;
    if(studioView){
      studioPass??=makeStudioPass();
      studioPass(first,mesh.count-first,attitude,scale);
    }
    if(mesh.indexed){
      if(mesh.prefix>first)gl.drawArrays(gl.TRIANGLES,first,mesh.prefix-first);
      // Local indices keep the topology reusable when procedural faces vary.
      const base=mesh.prefix*stride;
      for(let i=0;i<attrs.length;i++)gl.vertexAttribPointer(attrs[i],i===3?1:3,gl.FLOAT,false,stride,base+i*12);
      gl.vertexAttribPointer(texCoord,3,gl.FLOAT,false,stride,base+40);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,mesh.elements);
      gl.drawElements(gl.TRIANGLES,mesh.elementCount,gl.UNSIGNED_INT,0);
      // The translucent coat uses indices into the leading section.
      if(first){
        for(let i=0;i<attrs.length;i++)gl.vertexAttribPointer(attrs[i],i===3?1:3,gl.FLOAT,false,stride,i*12);
        gl.vertexAttribPointer(texCoord,3,gl.FLOAT,false,stride,40);
      }
    }else gl.drawArrays(gl.TRIANGLES,first,mesh.count-first);
    if(first)drawFilm(mesh.film,attitude,scale);
  }
  const linkAura=gl.getUniformLocation(pg,'linkAura');
  const enemyStyle=gl.getUniformLocation(pg,'enemyStyle');
  function fadeHostiles(amount,drawActors,afterChief){
    try{
      drawActors(actor=>{
        gl.uniform2f(enemyStyle,actor.chief?0:amount.get(actor),0);
        if(actor.chief)return strength=>gl.uniform2f(enemyStyle,0,strength);
      },afterChief);
    }finally{gl.uniform2f(enemyStyle,0,0)}
  }
  const linkStyle=gl.getUniformLocation(pg,'linkStyle');
  const auraStyles={rush:0,gun:1,bot:2,matter:3,well:4,life:5,wall:6,time:7};
  function drawChargedSuit(mesh,origin,yaw,color,age,id){
    gl.uniform1f(linkStyle,auraStyles[id]??0);
    gl.uniform4f(linkAura,color[0]/255,color[1]/255,color[2]/255,Math.max(.001,age));
    try{draw(mesh,origin,[1,1,1],0,0,yaw)}
    finally{gl.uniform4f(linkAura,0,0,0,0)}
  }
  const echoColor=gl.getUniformLocation(pg,'echoTint');
  function drawEcho(mesh,origin,yaw,tone){
    gl.uniform3fv(echoColor,tone===1?[.17,.92,1]:[1,.38,.91]);
    try{draw(mesh,origin,[1,1,1],0,0,yaw)}
    finally{gl.uniform3f(echoColor,0,0,0)}
  }
  let plumeMesh;
  const ventMist=new Map(),intakeUniform=gl.getUniformLocation(pg,'intake');
  function drawVent(source,nozzle,pull,cold){
    if(!ventMist.has(cold)){
      const faces=[],corners=[[-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0]];
      for(const [stream,count] of [[0,48],[1,30]]){
        for(let i=0;i<count;i++){
          const p=[i/count,(i*.618034)%1,stream];
          faces.push({p:[p,p,p,p],normals:corners,color:cold?[188,222,255]:[241,231,206],mat:32});
        }
      }
      ventMist.set(cold,build(faces));
    }
    gl.uniform4f(intakeUniform,...(nozzle||source),pull);
    glowPass(()=>draw(ventMist.get(cold),source));
  }
  let sheath,halo,wake;
  function wakeMesh(){
    const faces=[],quad=[[-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0]];
    for(let i=0;i<38;i++)for(let j=0;j<8;j++){
      const seed=(i*.618034+j*.414214)%1;
      const p=[(i+.36*seed)*2*Math.PI/38,(j+seed)/8,seed];
      faces.push({p:[p,p,p,p],normals:quad,color:[255,170,90],mat:31});
    }
    return build(faces);
  }
  function sheathMesh(mat){
    const faces=[],rings=15,sides=32;
    function point(i,j){
      const phi=Math.PI*i/rings,a=Math.PI*2*j/sides;
      return [Math.cos(phi),Math.sin(phi)*Math.cos(a),Math.sin(phi)*Math.sin(a)];
    }
    for(let i=0;i<rings;i++)for(let j=0;j<sides;j++){
      const ring=[point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)];
      faces.push({p:ring,normals:ring,color:[255,160,60],mat});
    }
    return build(faces);
  }
  function entrySheath(g,worldPart,flow){
    sheath??=sheathMesh(29);halo??=sheathMesh(30);wake??=wakeMesh();
    heatFlow(flow,g.plasma);
    function wrap(center,length,width,height){
      const origin=worldPart(center);
      draw(halo,origin,[length*1.08,width*1.20,height*1.20],g.pitch,g.bank,g.heading);
      draw(sheath,origin,[length,width,height],g.pitch,g.bank,g.heading);
      draw(wake,origin,[length,width,height],g.pitch,g.bank,g.heading);
    }
    wrap([.45,0,0],5.95,2.04,1.91);
    for(const side of [-1,1])wrap([-3.86,side*1.87,0],2.33,.89,.89);
    heatFlow();
  }
  function exhaust(a,b,r){
    if(!plumeMesh){
      const faces=[],profile=[[0,.85],[.12,1],[.38,.70],[.66,.44],[1,.015]];
      for(let j=1;j<profile.length;j++)for(let i=0;i<14;i++){
        const point=(k,a)=>[profile[k][0],profile[k][1]*Math.cos(a*Math.PI/7),profile[k][1]*Math.sin(a*Math.PI/7)];
        faces.push({p:[point(j-1,i),point(j-1,i+1),point(j,i+1),point(j,i)],color:[95,192,249],mat:22});
      }
      plumeMesh=build(faces);
    }
    const [x,y,z]=b.map((v,i)=>v-a[i]),length=Math.hypot(x,y,z);
    if(length<.06)return;
    const pitch=Math.atan2(z,Math.hypot(x,y)),yaw=Math.atan2(y,x);
    draw(plumeMesh,a,[length,r,r],pitch,0,yaw);
    draw(plumeMesh,a,[length*.53,r*.52,r*.52],pitch,0,yaw);
  }
  // Reuse the camera and material state for a transparent foreground layer.
  function clearLayer(keepDepth=false){gl.clear(keepDepth?gl.COLOR_BUFFER_BIT:gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)}
  function glowPass(paint){
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
    try{paint()}finally{gl.depthMask(true);gl.disable(gl.BLEND)}
  }
  let atmosphere;
  function battleAir(b,...camera){
    const crew=b.swarm?.crew;
    if(!crew?.arts||!['well','wall','gun','bot','matter','life'].includes(crew.major)||typeof FieldAtmosphere==='undefined'||atmosphere===false)return;
    try{
      atmosphere??=FieldAtmosphere.create(gl,shader,pg,attrs[0],soilMap);
      atmosphere(b,...camera);
    }catch(error){
      atmosphere=false;
      console.warn('Ground atmosphere disabled',error);
    }
  }
  return {fadeHostiles,battleAir,armorTexture,clearLayer,drawChargedSuit,drawEcho,drawRuan,merchantPose,materialReady,inspectMaterials,endInspection,surfaceClimate,build,start,draw,drawVent,cabinLighting,berthLighting,exhaust,entrySheath,heatFlow,glowPass,groundShip,waterWake,villageShadows,rockShadows,droneShadows,bootShadows,orbitShadows,canvas,get available(){return !gl.isContextLost()}};
})();
