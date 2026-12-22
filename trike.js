// Slo riverbank survey trike. Lengths are metres; positive local Y is rider's right.
const SloTrike=(()=>{
  const tau=2*Math.PI,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const terrain=(x,y)=>PlanetSurface.landingHeight(x,y);
  const layout=[[.84,-.63,.365],[.84,.63,.365],[-.90,0,.39]];
  const slab={x:-13.0,y:9.37,rx:.94,ry:.43,h:.235};
  const outline=a=>1+.07*Math.cos(3*a+.4)+.035*Math.sin(5*a);
  const crown=r=>r<.37?1-r*.22:Math.max(0,(1-r)*.9186/.63);
  function relief(x,y){
    const dx=(x-slab.x)/slab.rx,dy=(y-slab.y)/slab.ry;
    return slab.h*crown(Math.hypot(dx,dy)/outline(Math.atan2(dy,dx)));
  }
  const approach=(a,b,s)=>a+clamp(b-a,-s,s);
  function start(parking){
    const v={x:-18,y:10,yaw:0,speed:0,steer:0,z:0,pitch:0,roll:0,vz:0,vp:0,vr:0,time:0,view:0,eye:null,lookYaw:0,absorb:0,absorbRate:0,oneSide:0,
      wheels:layout.map(()=>({spin:0})),lastTarget:{},peak:0};
    if(parking)Object.assign(v,parking,{patrol:true,riding:false});
    settle(v,0,true);
    return v;
  }
  function wheelPositions(v){
    const c=Math.cos(v.yaw),s=Math.sin(v.yaw);
    layout.forEach(([x,y,r],i)=>{
      const w=v.wheels[i];
      w.x=v.x+x*c-y*s;w.y=v.y+x*s+y*c;
      w.steer=i===2?0:Math.atan2(Math.sin(v.steer),Math.cos(v.steer)-y*Math.sin(v.steer)/1.74);
      // Sample the rolling circle so the tire climbs a lip before its axle crosses it.
      const a=v.yaw+w.steer;
      w.z=-Infinity;
      for(let k=-5;k<=5;k++){
        const d=r*k/6,px=w.x+d*Math.cos(a),py=w.y+d*Math.sin(a);
        w.z=Math.max(w.z,terrain(px,py)+(v.patrol?0:relief(px,py))+Math.sqrt(r*r-d*d));
      }
    });
  }
  function settle(v,dt,snap=false){
    wheelPositions(v);
    const [l,r,b]=v.wheels;
    const front=(l.z+r.z)*.5-layout[0][2],back=b.z-layout[2][2];
    const pitch=Math.atan2(front-back,1.74),roll=Math.atan2(r.z-l.z,1.26);
    const height=back+(front-back)*.90/1.74;
    for(const [key,vel,target,k,damping] of [['z','vz',height,81,13],['pitch','vp',pitch,67,11],['roll','vr',roll,55,10]]){
      if(snap)v[key]=target;
      else if(dt>0){
        const roadRate=(target-v.lastTarget[key])/dt;
        v[vel]+=((target-v[key])*k+(.58*roadRate-v[vel])*damping)*dt;
        v[key]+=v[vel]*dt;
      }
      v.lastTarget[key]=target;
    }
    layout.forEach(([x,y,r],i)=>{
      const ref=Lander.rotate([x,y,r],v.pitch,v.roll,0);
      v.wheels[i].compression=v.wheels[i].z-(v.z+ref[2]);
    });
    // A short compression pulse bends the rider forward, then releases with damping.
    const compression=Math.max(l.compression,r.compression);
    const load=clamp((compression-.015)*6.1+Math.max(0,v.vp)*.28,0,1);
    v.absorbRate+=((load-v.absorb)*134-17*v.absorbRate)*dt;
    v.absorb+=v.absorbRate*dt;
    v.oneSide+=(clamp((l.compression-r.compression)*6,-1,1)-v.oneSide)*(1-Math.exp(-dt*12));
    v.peak=Math.max(v.peak,v.wheels[0].compression);
  }
  function step(v,drive,turn,brake,dt,canDrive){
    v.time+=dt;
    const cruise=v.patrol&&Math.abs(v.speed)>7;
    v.steer=approach(v.steer,turn*(cruise?2.6/Math.abs(v.speed):.56),dt*(v.patrol?2.6:1.7));
    const old=v.speed,opposing=drive&&drive*old<0;
    if(v.patrol){
      const crossing=Math.abs(v.y-PlanetSurface.creek(v.x))<2.8;
      v.speed=approach(old,brake?0:drive>0?(crossing?6:14):drive<0?-4:0,
        dt*(brake?18:opposing?12:drive?7:3.8));
    }else v.speed=approach(old,brake?0:drive>0?6.2:drive<0?-2.3:0,dt*(brake?5.8:opposing?4.4:drive?2.45:1.05));
    const ds=(old+v.speed)*.5*dt,dyaw=ds*Math.tan(v.steer)/1.74,mid=v.yaw+dyaw/2;
    const nx=v.x+ds*Math.cos(mid),ny=v.y+ds*Math.sin(mid);
    if(canDrive?!canDrive(nx,ny):PlanetSurface.solidRock(nx,ny,.61)||Math.hypot(nx,ny)>128||terrain(nx,ny)<-1.9&&terrain(nx,ny)<terrain(v.x,v.y))v.speed=0;
    else {
      v.x=nx;v.y=ny;v.yaw+=dyaw;
      layout.forEach(([,y,r],i)=>{v.wheels[i].spin-=(ds-y*dyaw)/(r*Math.cos(v.wheels[i].steer))});
    }
    settle(v,dt);
  }

  const sand=[159,150,122],orange=[203,107,51],dark=[47,51,49],rubber=[39,38,36],
    tread=[62,58,50],alloy=[139,141,130],gold=[222,154,61],suit=[179,168,143],visor=[38,69,78];
  const models=new Map(),buffers=new Map(),unit=[1,1,1];
  // A loft follows the longitudinal stations drawn for each panel. Shared tangent
  // normals keep the highlight continuous across the nose and shoulder of the panel.
  const normalized=a=>{const n=Math.hypot(...a)||1;return a.map(x=>x/n)};
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const minus=(a,b)=>a.map((x,i)=>x-b[i]);
  function curvedPatch(faces,point,finish,rows,cols){
    const grid=[];
    for(let i=0;i<=rows;i++){
      const row=[],u=i/rows;
      for(let j=0;j<=cols;j++){
        const v=j/cols,e=.00015;
        const du=minus(point(Math.min(1,u+e),v),point(Math.max(0,u-e),v));
        const dv=minus(point(u,v+e),point(u,v-e));
        row.push({p:point(u,v),n:normalized(cross(dv,du))});
      }
      grid.push(row);
    }
    for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
      const q=[grid[i][j],grid[i][j+1],grid[i+1][j+1],grid[i+1][j]];
      const [color,mat,tile]=finish((i+.5)/rows,(j+.5)/cols);
      const f={p:q.map(v=>v.p),normals:q.map(v=>v.n),color,mat};
      if(mat===-5){
        // Unwrap each panel separately in the enamel atlas, carrying wear around both shoulders.
        const uv=(x,y)=>[.609+.377*x,.10+.33*(1-Math.cos(y*tau))*.5];
        f.uv=[uv(i/rows,j/cols),uv(i/rows,(j+1)/cols),uv((i+1)/rows,(j+1)/cols),uv((i+1)/rows,j/cols)];
      }
      if(mat===-6){
        const uv=(x,y)=>[(tile%2)*.5+.013+.474*y,Math.floor(tile/2)*.5+.013+.474*x];
        f.uv=[uv(i/rows,j/cols),uv(i/rows,(j+1)/cols),uv((i+1)/rows,(j+1)/cols),uv((i+1)/rows,j/cols)];
      }
      faces.push(f);
    }
  }
  function loft(faces,stations,finish,round=.78,origin=[0,0,0]){
    const pow=n=>Math.sign(n)*Math.pow(Math.abs(n),round),end=stations.length-1;
    function point(u,v){
      const t=u*end,i=Math.min(end-1,Math.floor(t)),f=t-i,a=stations[i],b=stations[i+1];
      const [x,w,z,h]=a.map((value,k)=>{
        const prev=stations[Math.max(0,i-1)][k],next=stations[Math.min(end,i+2)][k],d=b[k]-value;
        const tangent=(p,q)=>p*q>0?2*p*q/(p+q):0;
        const m=i?tangent(value-prev,d):d,n=i+1<end?tangent(d,next-b[k]):d;
        return value+(m+(3*d-2*m-n+(m+n-2*d)*f)*f)*f;
      });
      return [x+origin[0],origin[1]+w*pow(Math.cos(v*tau)),z+origin[2]+h*pow(Math.sin(v*tau))];
    }
    curvedPatch(faces,point,finish,end*4,36);
    for(const u of [0,1]){
      const ring=Array.from({length:36},(_,k)=>point(u,k/36));
      faces.push({p:u?ring:ring.reverse(),color:finish(u,.5)[0],mat:7.28});
    }
  }

  function model(key){
    if(models.has(key))return models.get(key);
    const {faces,box,cylinder,profile,face}=SloCrawler.shapes();
    const rod=(a,b,r,c,r2=r)=>cylinder(a,b,r,c,12,r2);
    function oval(center,r,color,mat,tile=0){
      curvedPatch(faces,(u,v)=>{
        const a=tau*v,b=(u-.5)*3.137,rad=Math.cos(b);
        return [center[0]+r[0]*Math.sin(b),center[1]+r[1]*rad*Math.cos(a),center[2]+r[2]*rad*Math.sin(a)];
      },()=>[color,mat,tile],12,24);
    }
    if(key==='frame'){
      const cream=[219,205,175],leather=[128,78,50],paint=()=>[cream,-5],metal=()=>[dark,7.09];
      // A low structural spine supports two distinct shells, leaving the step-through open.
      loft(faces,[[-1.08,.12,.49,.07],[-.75,.215,.51,.13],[-.49,.24,.48,.16],[-.20,.19,.34,.065],[.26,.18,.33,.052],[.48,.17,.45,.09],[.68,.17,.63,.12],[.90,.12,.68,.07]],metal);
      loft(faces,[[.38,.093,.77,.055],[.50,.204,.828,.088],[.70,.255,.85,.103],[.94,.243,.824,.105],[1.15,.21,.782,.091],[1.275,.17,.748,.053],[1.30,.134,.74,.027]],(u,v)=>{
        const h=Math.sin(v*tau);
        return h<-.47?[dark,7.09]:u>.74&&u<.87&&h>.48?[orange,7.15]:[cream,-5];
      },.70);
      loft(faces,[[-1.23,.11,.765,.023],[-1.12,.224,.782,.051],[-.92,.245,.738,.097],[-.71,.254,.644,.137],[-.46,.232,.551,.153],[-.31,.18,.47,.116],[-.24,.13,.415,.061]],(u,v)=>Math.sin(v*tau)<-.44?[sand,7.09]:u>.27&&u<.41?[orange,7.15]:[cream,-5]);
      loft(faces,[[-.75,.055,.826,.042],[-.69,.177,.824,.078],[-.53,.221,.783,.068],[-.34,.215,.768,.050],[-.20,.168,.774,.054],[-.135,.087,.784,.028]],(u,v)=>Math.sin(v*tau)<-.05?[[68,52,42],9]:[leather,9],.88);
      rod([.62,0,.70],[.37,0,.98],.052,dark);
      rod([.47,0,.875],[.38,0,.98],.037,alloy);
      loft(faces,[[1.263,.136,.743,.033],[1.296,.168,.742,.040],[1.313,.15,.74,.030]],metal);
      for(let j=-4;j<=4;j++)box(1.311,j*.03,.728,.009,.025,.017,[211,229,215]);
      for(const sign of [-1,1]){
        const s=sign;
        const rail=[[-.76,.56],[-.54,.60],[-.38,.46],[-.23,.295],[.22,.286],[.35,.35],[.50,.59],[.66,.758]];
        for(let i=1;i<rail.length;i++)rod([rail[i-1][0],s*.245,rail[i-1][1]],[rail[i][0],s*.245,rail[i][1]],.032,[93,83,66]);
        loft(faces,[[-.40,.04,.377,.032],[-.29,.084,.328,.040],[-.15,.103,.316,.028],[.235,.097,.317,.026],[.34,.074,.353,.033],[.405,.043,.429,.033]],paint,.73,[0,s*.244,0]);
        for(let j=0;j<8;j++)box(-.215+j*.058,s*.257,.343,.028,.126,.007,dark);
        // Belt case with inspection cover beside the rear wheel.
        loft(faces,[[-1.07,.024,.397,.042],[-1.0,.036,.40,.116],[-.89,.043,.402,.141],[-.70,.044,.415,.096],[-.48,.042,.458,.08],[-.39,.03,.467,.065]],()=>[[100,96,83],7.09],.86,[0,s*.194,0]);
        rod([-.91,s*.225,.41],[-.91,s*.247,.41],.082,[109,106,94]);
        for(const [x,z] of [[-.98,.47],[-.98,.34],[-.66,.36],[-.48,.49],[.49,.81],[.98,.846]])
          rod([x,s*(x>0?.222:.23),z],[x,s*(x>0?.233:.241),z],.012,alloy);
        rod([.68,s*.20,.61],[.98,s*.36,.81],.025,alloy);
        rod([1.12,s*.14,.64],[.98,s*.36,.81],.026,dark);
        rod([.98,s*.32,.81],[.98,s*.40,.81],.041,dark);
      }
      // Under-seat electronics bridge the saddle to the spine. The stamped cheeks
      // protect the belt and the external sample rack while leaving the footwell open.
      loft(faces,[[-.72,.146,.68,.080],[-.57,.186,.661,.108],[-.40,.178,.638,.112],[-.25,.136,.618,.089],[-.18,.092,.60,.045]],metal);
      for(const s of [-1,1]){
        const outline=[[-1.12,.78],[-1.03,.816],[-.92,.803],[-.67,.614],[-.43,.534],[-.42,.485],[-.71,.529],[-.91,.655]];
        profile(outline,s*.244,s*.255,[186,132,81]);
        for(const [x,z] of [[-1.03,.785],[-.69,.577],[-.47,.51]])rod([x,s*.252,z],[x,s*.265,z],.011,alloy);
        for(let j=0;j<5;j++)rod([-.56+j*.045,s*.184,.57],[-.54+j*.045,s*.184,.618],.008,[123,117,98]);
      }
      // Clamp the sample flasks behind the saddle, clear of the rider's back.
      box(-.89,0,.82,.20,.43,.025,dark);
      for(const y of [-.13,0,.13]){
        rod([-.89,y,.85],[-.89,y,1.055],.042,[149,136,94]);
        rod([-.89,y,.877],[-.89,y,.964],.044,[109,158,153]);
        rod([-.89,y,1.044],[-.89,y,1.077],.046,alloy);
      }
      rod([-.947,-.196,.925],[-.947,.196,.925],.014,alloy);
    }else if(key==='bars'){
      rod([0,0,-.21],[0,0,-.035],.042,dark);
      for(const s of [-1,1]){
        rod([0,0,-.035],[-.08,.25*s,.045],.024,alloy);
        rod([-.08,.25*s,.045],[-.13,.37*s,.056],.029,rubber);
      }
      for(const s of [-1,1]){
        rod([-.052,.24*s,.046],[-.059,.345*s,.035],.008,alloy);
        for(let j=0;j<4;j++)rod([-.092-j*.009,(.28+j*.018)*s,.050],[-.095-j*.009,(.286+j*.018)*s,.050],.029,dark);
      }
      box(.012,0,.018,.10,.19,.040,dark);
      box(.007,0,.059,.071,.136,.004,visor);
    }else if(key==='wheel'){
      // Rounded tire shoulder, tread blocks, open spoke web and a deep hub.
      const bands=[[-.31,.69],[-.33,.84],[-.24,.965],[-.13,1],[.13,1],[.24,.965],[.33,.84],[.31,.69]];
      const ring=(a,y,r)=>[r*Math.cos(a),y,r*Math.sin(a)];
      for(let n=0;n<36;n++){
        const a=tau*n/36,b=tau*(n+1)/36;
        for(let k=1;k<bands.length;k++){
          const [y,r]=bands[k-1],[yy,rr]=bands[k];
          face([ring(a,y,r),ring(b,y,r),ring(b,yy,rr),ring(a,yy,rr)],rubber);
        }
        for(const s of [-1,1]){
          const block=(rad,spread)=>[ring(a+.012,s*.015,rad),ring(a+spread,s*.015,rad),ring(a+spread+.047,s*.247,rad-.073),ring(a+.058,s*.275,rad-.087)];
          const root=block(.986,.118),top=block(1.039,.108);
          face(top,n%5?tread:[83,75,61],10);
          for(let j=0;j<4;j++)face([root[j],root[(j+1)%4],top[(j+1)%4],top[j]],rubber,10);
          for(const [r0,r1,y,color] of [[.91,.84,.30,rubber],[.83,.75,.325,[73,64,52]],[.73,.65,.322,alloy],[.65,.59,.30,dark],[.52,.40,.259,[118,108,89]]])
            face([ring(a,s*y,r0),ring(b,s*y,r0),ring(b,s*y,r1),ring(a,s*y,r1)],color,7.09);
          if(n%6===0){
            const web=[ring(a,s*.29,.62),ring(a+.17,s*.29,.62),ring(a+.47,s*.33,.21),ring(a+.15,s*.33,.21)];
            face(web,[96,89,75],7.09);
            const pin=ring(a,s*.36,.22);rod(pin,[pin[0],s*.39,pin[2]],.028,alloy);
          }
        }
      }
      for(const s of [-1,1]){
        for(let j=0;j<48;j++){
          const a=tau*j/48,b=tau*(j+1)/48;
          for(const [radius,width,depth,color] of [[.625,.038,.303,[109,104,89]],[.535,.054,.317,[118,115,100]],[.303,.065,.334,[76,72,61]]])
            face([ring(a,s*depth,radius),ring(b,s*depth,radius),ring(b,s*depth,radius-width),ring(a,s*depth,radius-width)],color,7.09);
          if(j%3===0)rod(ring(a,s*.347,.444),ring(a,s*.355,.444),.019,dark);
        }
        rod([0,s*.369,0],[0,s*.408,0],.208,[93,86,72]);
        rod([0,s*.409,0],[0,s*.438,0],.142,alloy);
        rod([0,s*.439,0],[0,s*.449,0],.093,[92,88,77]);
      }
      rod([0,-.39,0],[0,.39,0],.235,dark);
      for(const s of [-1,1])rod([0,s*.38,0],[0,s*.42,0],.135,alloy);
    }else if(key==='fender'){
      // Stamped guard with a crowned centre, rolled lip and short overhangs.
      const shell=(u,v)=>{
        const a=.54+u*1.88,half=.119+.029*Math.pow(Math.sin(Math.PI*u),.7),w=(v-.5)*2;
        const r=.417+.021*(1-w*w);
        return [r*Math.cos(a),w*half,r*Math.sin(a)];
      };
      curvedPatch(faces,shell,(u,v)=>Math.abs(v-.5)>.45?[[144,131,106],7.09]:
        u<.155?[orange,7.15]:[[221,205,173],-5],28,10);
      for(const s of [-1,1]){
        const side=s>0?0:1;
        for(let i=0;i<28;i++){
          const a=shell(i/28,side),b=shell((i+1)/28,side);
          face([a,b,[b[0],b[1],b[2]-.014],[a[0],a[1],a[2]-.014]],sand);
        }
        for(const u of [.20,.78]){
          const [x,y,z]=shell(u,s*.38+.5);
          rod([x,y,z-.002],[x,y,z+.006],.008,alloy);
        }
      }
    }else if(key==='shock'){
      // Normalized axial span, constant radial diameter when the mounts approach.
      rod([0,0,0],[1,0,0],.022,alloy);
      rod([.02,0,0],[.39,0,0],.049,dark);
      const point=t=>[.12+.76*t,.052*Math.cos(7*tau*t),.052*Math.sin(7*tau*t)];
      for(let i=0;i<70;i++)rod(point(i/70),point((i+1)/70),.011,gold);
    }else if(key==='link'||key==='fork'){
      rod([0,0,0],[1,0,0],key==='link'?.021:.034,key==='link'?alloy:dark);
    }else if(key==='rider'){
      const chest=[196,185,155],web=[74,70,56];
      oval([-.012,0,.072],[.153,.184,.125],suit,-6,1);
      oval([.007,0,.255],[.157,.189,.227],chest,-6,2);
      oval([.025,0,.375],[.150,.202,.110],suit,-6,2);
      for(const s of [-1,1]){
        for(const [a,b] of [[[.043,s*.132,.444],[.145,s*.115,.354]],[[.145,s*.115,.354],[.146,s*.108,.245]],[[.146,s*.108,.245],[.106,s*.14,.136]]])rod(a,b,.017,web);
        oval([.085,s*.172,.382],[.076,.043,.087],orange,8);
        rod([-.138,s*.139,.126],[-.150,s*.139,.38],.055,alloy);
        rod([-.14,s*.14,.208],[-.145,s*.14,.240],.060,web);
      }
      for(const s of [-1,1]){
        // A soft chest pocket and its bound flap sit underneath the webbing.
        oval([.141,s*.067,.292],[.025,.059,.062],[157,140,108],8);
        rod([.163,s*.022,.316],[.160,s*.106,.316],.008,dark);
        oval([.020,s*.191,.348],[.058,.009,.029],[116,86,58],8);
      }
      for(const z of [.11,.135])oval([-.002,0,z],[.153,.184,.024],web,9);
      box(.142,-.039,.12,.020,.062,.031,alloy);
      oval([-.178,0,.25],[.088,.143,.183],dark,-6,3);
      box(-.239,0,.145,.049,.216,.19,sand);
      for(const y of [-.077,.077])box(-.266,y,.154,.015,.022,.18,web);
      rod([.013,0,.444],[.017,0,.51],.09,dark);
    }else if(key==='helmet'){
      const flesh=[160,116,86],gasket=[52,54,49],bone=[221,211,186];
      oval([.013,0,.001],[.116,.099,.134],flesh,8);
      for(const s of [-1,1]){
        oval([.095,.052*s,.013],[.023,.032,.010],[74,57,44],8);
        oval([.10,.055*s,.027],[.025,.035,.009],[94,70,51],8);
        oval([.086,.063*s,-.028],[.027,.032,.031],flesh,8);
      }
      oval([.126,0,-.004],[.022,.018,.033],flesh,8);
      oval([.109,0,-.058],[.016,.033,.006],[108,73,60],8);
      const crown=(u,v)=>{
        const a=tau*v,front=Math.max(0,Math.cos(a)),rim=-.85+1.10*front;
        const lat=rim+(1.566-rim)*u,c=Math.cos(lat);
        return [-.014+.157*c*Math.cos(a),.136*c*Math.sin(a),.004+.167*Math.sin(lat)];
      };
      curvedPatch(faces,crown,(u,v)=>u<.08?[gasket,9]:u<.16?[sand,7.09]:v>.44&&v<.56?[orange,7.15]:[bone,7.28],16,50);
      for(const s of [-1,1]){
        rod([-.010,s*.116,-.014],[-.010,s*.144,-.014],.057,gasket);
        rod([-.010,s*.142,-.014],[-.010,s*.151,-.014],.046,sand);
        rod([-.010,s*.150,-.014],[-.010,s*.155,-.014],.027,alloy);
        rod([.022,s*.116,-.037],[.054,s*.083,-.106],.014,gasket);
      }
      // Lifted amber sun visor follows the brow.
      oval([.084,0,.087],[.081,.111,.031],[78,78,62],7.44);
    }else if(key==='sleeve'||key==='trouser'){
      const sleeve=key==='sleeve',r=sleeve?.062:.086;
      const stations=[[0,.72],[.09,1.02],[.23,1.10],[.39,1.0],[.55,.90],[.61,.98],[.66,.87],[.76,.91],[.85,.77],[.91,.80],[1,.69]];
      loft(faces,stations.map(([x,w])=>[x,r*w,0,r*w*.94]),(u,v)=>u>.88?[dark,9]:
        sleeve&&u>.12&&u<.43&&Math.cos(v*tau)>.1?[orange,8]:u>.66&&u<.71?[sand,8]:[suit,-6,sleeve?0:1],.91);
    }else if(key==='boot'){
      oval([-.011,0,.042],[.075,.078,.085],[92,85,70],-6,3);
      oval([.051,0,.004],[.143,.079,.063],[97,87,68],9);
      for(const x of [.018,.051,.080])rod([x,-.061,.042],[x+.007,.062,.047],.007,dark);
      box(.043,0,-.071,.22,.14,.029,rubber);
    }else if(key==='glove'||key==='joint'){
      if(key==='glove'){
        oval([-.013,0,.014],[.068,.046,.038],[82,74,59],9);
        for(let j=0;j<4;j++){
          const y=(j-1.5)*.016;
          oval([.028,y,.009],[.027,.011,.026],dark,9);
          oval([.032,y,-.011],[.015,.010,.020],dark,9);
        }
      }else oval([0,0,0],[.076,.074,.070],suit,-6,1);
    }else if(key==='stone'){
      const rings=[1.05,1,.70,.37,0],point=(r,i)=>{
        const a=i*tau/24,dx=r*slab.rx*outline(a)*Math.cos(a),dy=r*slab.ry*outline(a)*Math.sin(a);
        return [dx,dy,terrain(slab.x+dx,slab.y+dy)-terrain(slab.x,slab.y)+slab.h*crown(r)-(r>1?.07:0)];
      };
      for(let k=1;k<rings.length;k++)for(let i=0;i<24;i++){
        const a=point(rings[k-1],i),b=point(rings[k-1],i+1),c=point(rings[k],i+1),d=point(rings[k],i);
        const tint=(i*13+k*5)%18,col=[132+tint,100+tint,83+tint];
        face([a,b,c],col,7.28);if(rings[k])face([a,c,d],col,7.28);
      }
    }
    for(const f of faces){
      if(f.color===visor)f.mat=7.44;
      else if(f.color===suit&&f.mat!==-6)f.mat=8;
      else if(f.color===rubber||f.color===tread)f.mat=10;
      else if(f.color===orange)f.mat=7.15;
    }
    models.set(key,faces);return faces;
  }
  const plus=(a,b)=>a.map((n,i)=>n+b[i]);
  // Solve in the vehicle heading frame; hands stay on both rotating grips while
  // the shoulders move with the sprung rider and the elbows swing out and down.
  function riderPose(v){
    const seat=Lander.rotate([-.355,0,.812],v.pitch,v.roll,0);
    const pitch=.84*v.pitch-.16-.37*v.absorb-.14*Math.abs(v.steer);
    const roll=.80*v.roll-.08*v.oneSide;
    const upper=p=>plus(seat,Lander.rotate(p,pitch,roll,v.steer*.85));
    const bars=Lander.rotate([.374,0,1.015],v.pitch,v.roll,0);
    const arms=[-1,1].map(s=>{
      const hand=plus(bars,Lander.rotate([-.117,s*.313,.054],v.pitch,v.roll,v.steer));
      const rest=upper([.029,s*.177,.391]),offset=minus(hand,rest);
      const axis=normalized(offset),upperLength=.330,lowerLength=.310;
      const reach=Math.max(0,Math.hypot(...offset)-upperLength-lowerLength+.004);
      const shoulder=rest.map((n,i)=>n+axis[i]*reach),gap=Math.hypot(...minus(hand,shoulder));
      const pole=[-.24,s*.43,-1],dot=pole.reduce((d,n,i)=>d+n*axis[i],0);
      const out=normalized(pole.map((n,i)=>n-dot*axis[i]));
      const along=clamp((gap*gap+upperLength**2-lowerLength**2)/(2*gap),0,upperLength);
      const bend=Math.sqrt(Math.max(0,upperLength**2-along**2));
      const elbow=shoulder.map((n,i)=>n+along*axis[i]+bend*out[i]);
      return {hand,elbow,shoulder};
    });
    return {seat,pitch,roll,upper,bars,arms};
  }

  // Keep the crew's suit colours on the seated rig. Do not recolour the chassis.
  const cloth={rush:[167,63,40],gun:[52,65,88],bot:[205,151,54],matter:[105,157,176],
    well:[104,57,145],life:[68,136,102],wall:[70,100,135],time:[159,176,203]};
  function render(v,submit){
    let pilot;
    function put(key,pos,size=unit,pitch=0,bank=0,yaw=0,spin=0){
      const id=pilot?key+'-'+pilot:key;
      if(pilot&&!models.has(id)){
        const dye=cloth[pilot];
        models.set(id,model(key).map(f=>{
          const [r,g,b]=f.color;
          return r>135&&g>110&&r>b&&r-g<75?{...f,color:dye.map(n=>Math.min(255,Math.round(n*r/175)))}:f;
        }));
      }
      const faces=pilot?models.get(id):model(key);
      if(submit){
        for(const f of faces)submit({...f,p:f.p.map(p=>plus(pos,Lander.rotate(Lander.rotate(p.map((n,i)=>n*size[i]),spin,0),pitch,bank,yaw)))});
      }else{
        if(!buffers.has(id))buffers.set(id,SceneGraphics.build(faces));
        SceneGraphics.draw(buffers.get(id),pos,size,pitch,bank,yaw,undefined,spin);
      }
    }
    function span(key,a,b){
      const [x,y,z]=b.map((n,i)=>n-a[i]),len=Math.hypot(x,y,z);
      if(len>.001)put(key,a,[len,1,1],Math.atan2(z,Math.hypot(x,y)),0,Math.atan2(y,x));
    }
    const body=[v.x,v.y,v.z],mount=p=>plus(body,Lander.rotate(p,v.pitch,v.roll,v.yaw));
    const fixed=(key,p)=>put(key,mount(p),unit,v.pitch,v.roll,v.yaw);
    if(!v.patrol)put('stone',[slab.x,slab.y,terrain(slab.x,slab.y)]);
    fixed('frame',[0,0,0]);
    for(let i=0;i<3;i++){
      const w=v.wheels[i],[x,y,r]=layout[i],s=Math.sign(y),hub=[w.x,w.y,w.z],heading=v.yaw+w.steer;
      put('wheel',hub,[r,r,r],0,0,heading,w.spin);
      put('fender',plus(hub,[0,0,i===2?.032:0]),unit,0,0,heading);
      if(i===2){
        for(const side of [-1,1])span('fork',mount([-.32,side*.17,.42]),plus(hub,Lander.rotate([0,side*.17,0],0,0,heading)));
        continue;
      }
      const knuckle=h=>plus(hub,Lander.rotate([0,-s*.11,h],0,0,heading));
      for(const [chassisZ,hubZ] of [[.52,.064],[.31,-.077]]){
        const joint=knuckle(hubZ);
        for(const offset of [-.20,.16])span('fork',mount([x+offset,s*.18,chassisZ]),joint);
      }
      span('shock',mount([.98,s*.36,.81]),knuckle(-.055));
    }
    const pose=riderPose(v),world=p=>plus(body,Lander.rotate(p,0,0,v.yaw));
    put('bars',world(pose.bars),unit,v.pitch,v.roll,v.yaw+v.steer);
    if(v.patrol&&!v.riding)return;
    if(cloth[v.pilot])pilot=v.pilot;
    put('rider',world(pose.seat),unit,pose.pitch,pose.roll,v.yaw+v.steer*.85);
    put('helmet',world(pose.upper([.022,0,.610])),unit,.62*pose.pitch,.65*pose.roll,v.yaw+v.steer*.24);
    for(let i=0;i<2;i++){
      const s=i*2-1,knee=mount([.013,.193*s,.721]),ankle=mount([.103,.233*s,.413]);
      span('trouser',mount([-.315,.124*s,.84]),knee);span('trouser',knee,ankle);
      put('joint',knee);fixed('boot',[.098,.231*s,.420]);
      const {shoulder,elbow,hand}=pose.arms[i];
      span('sleeve',world(shoulder),world(elbow));span('sleeve',world(elbow),world(hand));
      put('joint',world(elbow),[.79,.80,.81]);put('glove',world(hand),unit,v.pitch,v.roll,v.yaw+v.steer);
    }
  }
  function init(keys){
    let v=start();
    const motion=PlanetSurface.start(),empty=new Set(),home={x:0,y:0,remote:true};
    const el=id=>document.getElementById(id);
    const cam=el('crawlerCam'),reset=el('crawlerAction');
    function toggle(){v.view=(v.view+1)%4}
    function retry(){v=start();keys.clear()}
    cam.onclick=toggle;reset.hidden=false;reset.textContent='R · 다시 시승';reset.onclick=retry;
    function advance(dt){
      const held=(a,b)=>keys.has(a)||keys.has(b);
      const drive=Number(held('w','ArrowUp'))-Number(held('s','ArrowDown'));
      const turn=Number(held('d','ArrowRight'))-Number(held('a','ArrowLeft'));
      const n=Math.max(1,Math.ceil(dt*120));
      for(let i=0;i<n;i++)step(v,drive,turn,keys.has(' '),dt/n);
      const riderView=v.view===3;
      const targetYaw=v.yaw+(riderView?-1.37:v.view===2?-2.91:v.view===1?-.32:-1.02);
      if(!v.eye)v.lookYaw=targetYaw;
      v.lookYaw+=Math.atan2(Math.sin(targetYaw-v.lookYaw),Math.cos(targetYaw-v.lookYaw))*(1-Math.exp(-dt*5));
      const close=v.view===1,dist=riderView?3.10:close?2.15:v.view===2?4.3:4.65;
      const offset=close?.71:riderView?-.16:0;
      const x=v.x+offset*Math.cos(v.yaw),y=v.y+offset*Math.sin(v.yaw);
      const eye=[x+Math.cos(v.lookYaw)*dist,y+Math.sin(v.lookYaw)*dist,v.z+(riderView?1.47:close?.85:v.view===2?2.25:1.63)];
      eye[2]=Math.max(terrain(eye[0],eye[1])+.44,eye[2]);
      v.eye=v.eye?v.eye.map((val,i)=>val+(eye[i]-val)*(1-Math.exp(-dt*12))):eye;
      const dx=x-v.eye[0],dy=y-v.eye[1];
      motion.surveyEye=v.eye;motion.yaw=Math.atan2(dy,dx);motion.tilt=Math.atan2(v.eye[2]-(v.z+(riderView?1.0:close?.50:.74)),Math.hypot(dx,dy));
      motion.lensScale=riderView?1.57:v.view===0?1.52:1;motion.trike=v;motion.conversation=true;
      const delta=slab.x-v.wheels[0].x;
      el('crawlerGoal').textContent=Math.abs(v.y-slab.y)>3?'강둑 자유 주행':delta>1?'왼쪽 앞바퀴로 돌 넘기 · '+Math.ceil(delta)+' m':delta>=-1?'왼쪽 앞바퀴 · 돌 통과 구간':'강둑 자유 주행';
      el('crawlerSpeed').textContent=Math.round(Math.abs(v.speed)*3.6)+' km/h'+(v.speed<-.05?' · 후진':'');
      el('crawlerModel').textContent='탐사 트라이크';
      const mm=w=>Math.round(w.compression*1000);
      el('crawlerCargo').textContent='앞 서스펜션 변위　좌 '+mm(v.wheels[0])+' / 우 '+mm(v.wheels[1])+' mm';
      el('crawlerBrake').textContent='';
      cam.textContent=['V · 서스펜션 확대','V · 추적 시점','V · 탑승자 측면','V · 차체 시점'][v.view];
    }
    advance(0);
    return {advance,draw(c,w,h){c.setTransform(1,0,0,1,0,0);PlanetSurface.render(c,v,motion,false,[],empty,home,v.time,w,h,null)},
      key(k,e){if(['w','a','s','d','ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(k)){keys.add(k);e.preventDefault()}
        if(!e.repeat&&k==='v')toggle();if(!e.repeat&&k==='r')retry()},
      clear(){keys.clear()}};
  }
  return {init,start,step,render,riderPose};
})();
