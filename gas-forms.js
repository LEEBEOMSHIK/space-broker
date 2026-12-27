// Articulated inhabitants of the Slo gas encounter. +X is forward, Z is up.
// Identical geometry and poses are used by the GPU and the canvas fallback.
const GasForms=(()=>{
  const tau=2*Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const mist=[117,172,179],pearl=[208,235,222],ice=[178,239,236],deep=[68,117,138];
  const models=new Map(),buffers=new Map();
  // Tapered oval cross sections along a curved spine give the limbs and vanes thickness.
  function sweep(q,rows,color,n=12){
    let prev;
    rows.forEach(([x,y,z,width,depth],i)=>{
      const a=rows[Math.max(0,i-1)],b=rows[Math.min(rows.length-1,i+1)];
      const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],horizontal=Math.hypot(dx,dy);
      const sx=horizontal?-dy/horizontal:0,sy=horizontal?dx/horizontal:1;
      const len=Math.hypot(dx,dy,dz)||1;
      const ax=-dz*sy/len,ay=dz*sx/len,az=(dx*sy-dy*sx)/len;
      const ring=Array.from({length:n},(_,j)=>{
        const c=width*Math.cos(j*tau/n),s=depth*Math.sin(j*tau/n);
        return [x+sx*c+ax*s,y+sy*c+ay*s,z+az*s];
      });
      if(!prev)q.face(ring.slice().reverse(),color);
      else for(let j=0;j<n;j++){const k=(j+1)%n;q.face([prev[j],prev[k],ring[k],ring[j]],color)}
      if(i===rows.length-1)q.face(ring,color);
      prev=ring;
    });
  }
  // These materials share the combat surface branch in graphics.js.
  const liquid=6.65,mineral=6.75,alloy=6.85;
  function finish(q,mat,build){
    const start=q.faces.length;
    build();
    for(let i=start;i<q.faces.length;i++)if(q.faces[i].mat!==6)q.faces[i].mat=mat;
  }
  function shard(q,base,tip,r,shade,seed=0){
    const [x,y,z]=base,n=5;
    const rings=[[0,.78],[.25,1],[.79,.65]].map(([h,w])=>
      Array.from({length:n},(_,i)=>{
        const a=i*tau/n+seed;
        return [x+(tip[0]-x)*h+r*w*Math.cos(a),y+(tip[1]-y)*h+r*w*Math.sin(a),
          z+(tip[2]-z)*h+.09*r*Math.sin(3*a)];
      }));
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      for(let k=0;k<2;k++){
        const a=rings[k],b=rings[k+1],f=(k?.98:.55)+.21*Math.cos(i*3+seed);
        q.face([a[i],a[j],b[j],b[i]],shade.map(c=>Math.min(255,c*f)),mineral);
      }
      q.face([rings[2][i],rings[2][j],tip],[217,193,251],mineral);
    }
  }
  function tide(q,key){
    const teal=[14,131,149],foam=[140,255,234],dark=[12,55,85];
    if(key==='tide-fin'||key==='tide-left'){
      // Curved, fluted rays. The swept-back trailing edge splits into three tips.
      const row=(u,j)=>{
        const v=j/10,gap=Math.sin(v*3*Math.PI)**2;
        return [.72-1.56*v-u*(.86+.33*v)-.26*gap*u*u,
          (key==='tide-left'?-1:1)*u*(1.04+.34*Math.sin(v*Math.PI)+.21*gap),
          .12+.25*Math.sin(Math.PI*u)+.12*gap*u+.18*(1-v)];
      };
      for(let j=0;j<10;j++)for(let i=0;i<5;i++){
        const u=[0,.35,.68,.87,.94,1],a=u[i],b=u[i+1];
        q.face([row(a,j),row(a,j+1),row(b,j+1),row(b,j)],i===3?foam:i===4?dark:j%3===0?[39,201,194]:teal,i===3?6:liquid);
      }
    }else if(key==='tide-tail'){
      for(const d of [-1,1]){
        sweep(q,[[0,0,.12,.14,.08],[-.42,d*.11,.14,.09,.085],[-.98,d*.19,.27,.063,.046],[-1.55,d*.38,.17,.019,.012]],teal,6);
        sweep(q,[[-.68,d*.14,.246,.03,.04],[-1.1,d*.24,.29,.065,.07],[-1.57,d*.38,.17,.008,.008]],foam,6);
      }
    }else{
      finish(q,liquid,()=>sweep(q,[[-1.36,0,.21,.05,.05],[-.91,0,.31,.37,.25],[-.21,0,.46,.77,.37],
        [.54,0,.53,.88,.48],[.96,0,.53,.70,.43],[1.32,0,.44,.29,.22],[1.4,0,.42,.02,.06]],dark,12));
      for(const d of [-1,1]){
        const side=(rows,color)=>sweep(q,rows.map(([x,y,z,w,h])=>[x,y*d,z,w,h]),color,7);
        finish(q,liquid,()=>side([[-1.33,.02,.3,.04,.04],[-.65,.31,.59,.19,.15],[.1,.48,.77,.24,.23],
          [.57,.55,.8,.24,.18],[1.09,.41,.68,.15,.11],[1.39,.23,.38,.035,.04]],teal));
        finish(q,6,()=>side([[-1.29,.05,.32,.02,.016],[-.42,.52,.73,.052,.03],[.25,.65,.92,.054,.042],
          [.61,.62,.98,.042,.024],[.99,.46,.8,.018,.014]],foam));
        finish(q,6,()=>side([[.68,.71,.66,.02,.04],[.91,.64,.65,.10,.074],[1.24,.34,.58,.026,.04]],[255,191,72]));
      }
      finish(q,liquid,()=>sweep(q,[[-1.13,0,.45,.022,.04],[-.64,0,.83,.105,.19],[-.18,0,1.14,.16,.23],
        [.26,0,1.19,.16,.13],[.58,0,1.02,.06,.07]],[86,220,207],8));
    }
  }
  function geode(q,key){
    if(key==='geode-foot'){
      finish(q,mineral,()=>sweep(q,[[0,0,0,.09,.08],[.18,.02,.13,.14,.12],[.33,.02,.09,.085,.067],
        [.46,0,-.20,.064,.085],[.56,-.04,-.24,.02,.014]],[88,53,127],5));
      shard(q,[.10,0,.05],[.32,0,.39],.13,[158,100,207]);
      return;
    }
    const ember=[255,143,43];
    for(const d of [-1,1]){
      for(let i=0;i<3;i++){
        const x=.31-i*.32;
        shard(q,[x,d*.21,-.12],[x-.23,d*(.41+i*.035),.45+.28*Math.sin(i*1.5)],.26,[140,87,184],i);
      }
      shard(q,[.29,d*.15,-.14],[.64,d*.26,.27],.19,[97,73,160]);
      finish(q,6,()=>sweep(q,[[.35,d*.33,.19,.034,.032],[.53,d*.22,.22,.062,.05],[.62,d*.05,.12,.022,.025]],ember,5));
    }
    finish(q,6,()=>sweep(q,[[-.54,0,.09,.08,.11],[-.18,0,.21,.19,.3],[.12,0,.21,.22,.26],[.58,0,.14,.11,.12]],ember,8));
    shard(q,[-.14,0,.17],[-.43,0,1.04],.21,[191,135,238]);
    shard(q,[.19,0,.21],[.10,0,.61],.16,[163,100,215]);
  }
  // Batch soft contact patches into a single streamed mesh, conforming to the slope.
  let shadows;
  function contact(b,submit,inFrame){
    const faces=[],ground=PlanetSurface.arena?.meshHeight||PlanetSurface.height;
    function patch(x,y,rx,ry,alpha){
      if(Math.abs(x-b.p.x)>24||Math.abs(y-b.p.y)>26)return;
      if(inFrame&&!inFrame([x,y,ground(x,y)],Math.max(rx,ry)+2))return;
      const point=(u,v)=>[u,v,ground(u,v)+.075];
      const center=point(x,y),ring=[];
      for(let j=0;j<12;j++)ring.push(point(x+rx*Math.cos(j*tau/12),y+ry*Math.sin(j*tau/12)));
      if(submit){submit({p:ring,color:[40,47,53]});return}
      for(let j=0;j<12;j++)faces.push({p:[center,ring[j],ring[(j+1)%12]],ao:[alpha,0,0],color:[255,255,255],mat:6.55});
    }
    if(b.mode!=='ready')patch(b.p.x+.13,b.p.y+.13,.78,.62,.81);
    for(const e of b.enemies){
      if(e.type==='co2'&&e.release)continue;
      const r=(e.chief?.final?2.1:e.small?.95:1.55)*(e.scale||1)*clamp(.2+e.age*1.2,.2,1);
      patch(e.x+.12*r,e.y+.14*r,r,r*.83,e.type==='steam'?.26:.78);
    }
    for(const d of b.drops)if(!d.pull)patch(d.x,d.y,.42,.32,.65);
    for(const c of b.swarm?.cases||[])if(c.found&&(c.opened===null||b.time-c.opened<=1.2))patch(c.x,c.y,1.36,.91,.86);
    for(const o of PlanetSurface.arena?.blocks||[])patch(o.x+.23,o.y+.33,1.92,1.84,.91);
    if(!submit&&faces.length){
      shadows=SceneGraphics.build(faces,shadows);
      SceneGraphics.glowPass(()=>SceneGraphics.draw(shadows));
    }
  }
  function cloudshell(q,key){
    const mistBlue=[43,138,192],frost=[180,247,255],cinder=[255,156,62],ink=[59,44,66];
    const cord=(points,color,mat,n=7)=>finish(q,mat,()=>sweep(q,points,color,n));
    if(key==='vortex-fold'){
      // Low, curved lobes make the silhouette wider at the foot of the column.
      const rows=[],seam=[],crest=[];
      for(let i=0;i<=16;i++){
        const u=i/16,a=2.7*u,r=.15+1.29*u,w=Math.sin(Math.PI*u)**.7;
        const x=r*Math.cos(a),y=r*Math.sin(a),z=.60-.50*u+.12*Math.sin(tau*u);
        rows.push([x,y,z,.06+.29*w,.047+.21*w]);
        seam.push([x,y,z+.052+.215*w,.009+.035*w,.016+.039*w]);
        crest.push([x,y,z+.024+.24*w,.01+.12*w,.02+.068*w]);
      }
      cord(rows,ink,7.44,10);cord(crest,[140,85,73],alloy);cord(seam,cinder,6);
    }else if(key==='vortex-heart'){
      finish(q,7.44,()=>q.bulb(0,0,0,.53,.53,.52,[71,39,60]));
      for(let i=0;i<8;i++){
        const a=i*tau/8,c=Math.cos(a),s=Math.sin(a);
        cord([[.38*c,.38*s,-.29,.07,.06],[.55*c,.55*s,.09,.13,.1],
          [.29*c,.29*s,.53,.077,.08],[.39*c,.39*s,.78,.016,.018]],[115,72,88],mineral);
      }
      finish(q,6,()=>q.bulb(0,0,.45,.28,.28,.19,cinder));
      finish(q,6,()=>q.bulb(0,0,.54,.16,.16,.14,[255,244,168]));
    }else if(key==='vapor-frill'){
      const fill=[],lip=[];
      for(let i=0;i<=12;i++){
        const u=i/12,w=Math.sin(u*Math.PI)**.88;
        fill.push([.91*u,.12*w,.47*w-.30*u,.02+.22*w,.02+.072*w]);
        lip.push([.91*u,.12*w,.47*w-.30*u+.072*w,.013+.026*w,.014+.027*w]);
      }
      cord(fill,mistBlue,7.44,8);cord(lip,frost,6);
    }else if(key==='vapor-stream'){
      cord([[0,0,0,.086,.075],[.16,0,-.33,.11,.078],[.11,.064,-.81,.06,.045],
        [.23,.13,-1.17,.05,.03],[.08,.17,-1.54,.016,.011]],mistBlue,7.44);
      finish(q,6,()=>q.bulb(.08,.17,-1.53,.045,.045,.077,frost));
    }else if(key==='vapor-orb'){
      finish(q,liquid,()=>q.bulb(0,0,0,.40,.40,.47,mistBlue));
      finish(q,6,()=>q.bulb(0,0,.32,.235,.235,.26,frost));
      for(let i=0;i<18;i++){
        const p=(j,r)=>[r*Math.cos(j*tau/18),r*Math.sin(j*tau/18),.093];
        q.face([p(i,.408),p(i,.464),p(i+1,.464),p(i+1,.408)],frost,6);
      }
    }
  }
  function vortex(e,t,put,grow){
    const release=e.release||0,gather=e.gather||release**10;
    const weight=release?release**2:1-(e.reform||0)/.82;
    if(weight<.012)return;
    const z=PlanetSurface.height(e.x,e.y),phase=t*1.68+e.seed;
    const burst=release?Math.sin(Math.PI*(1-release))**.65:0;
    const width=(1-.57*gather+2.35*burst)*grow*weight,lift=(1+1.68*gather)*grow*weight/(1+2.3*burst);
    for(let j=0;j<4;j++){
      const a=phase+tau*j/4+.41*gather;
      put('vortex-fold',[e.x,e.y,z+.07],[width,width,lift],.08*Math.sin(phase+j),0,a);
    }
    const k=grow*weight*(.73+.45*gather);
    put('vortex-heart',[e.x,e.y,z+.49*lift],[k,k,k],0,0,-phase*.53);
  }
  // Rigid pieces pivot around their own local sockets. The crown and claws
  // articulate separately from the core, so the exposed phase is legible from above.
  function sovereign(q,key){
    const voidBlue=[26,26,53],obsidian=[54,42,82],gold=[226,145,61],edge=[255,223,139];
    const hot=key.endsWith('-hot'),fire=hot?[255,48,24]:[255,152,34];
    const arc=(points,color,mat=alloy,n=7)=>finish(q,mat,()=>sweep(q,points,color,n));
    if(key.startsWith('regent-shell')){
      // Eight plates share the same irregular fracture line at each seam.
      const rows=[[.45,-.61,0],[.91,-.22,.065],[.95,.18,-.052],[.81,.54,.048],[.49,.77,-.02]];
      function vertex(j,side,depth=0){
        const [r,z,twist]=rows[j],a=twist+side*.382;
        return [(r-depth)*Math.cos(a),(r-depth)*Math.sin(a),z];
      }
      const splitting=key.endsWith('split');
      for(let j=0;j<4;j++){
        const band=(a,b,d=0)=>[vertex(j,a,d),vertex(j,b,d),vertex(j+1,b,d),vertex(j+1,a,d)];
        q.face(band(-1,1),j%2?obsidian:voidBlue,mineral);
        q.face(band(1,-1,.12),splitting?[246,58,15]:voidBlue,splitting?6:mineral);
        for(const s of [-1,1]){
          q.face([vertex(j,s),vertex(j+1,s),vertex(j+1,s,.12),vertex(j,s,.12)],splitting?edge:gold,splitting?6:alloy);
          q.face(band(s*.83,s,-.012),splitting?[255,103,21]:gold,splitting?6:alloy);
        }
        q.face(band(-.12,.12,-.027),j===2?edge:gold,alloy);
        if(splitting){
          const k=[-.3,.45,-.21,.59,-.4];
          q.face([vertex(j,k[j]-.07,-.04),vertex(j,k[j]+.07,-.04),
            vertex(j+1,k[j+1]+.07,-.04),vertex(j+1,k[j+1]-.07,-.04)],edge,6);
        }
      }
      for(const j of [0,4])q.face([vertex(j,1),vertex(j,-1),vertex(j,-1,.12),vertex(j,1,.12)],gold,alloy);
    }else if(key==='regent-stone'){
      shard(q,[0,0,-.18],[.11,0,.31],.22,[109,69,56],1.6);
    }else if(key==='regent-husk'){
      const layers=[[.03,-.85],[.48,-.56],[.71,-.14],[.66,.15],[.47,.49],[.29,.53]];
      const ring=(j,i)=>{
        const [r,z]=layers[j],a=i*tau/12;
        return [r*Math.cos(a),r*Math.sin(a),z+.06*(i%2)];
      };
      for(let i=0;i<12;i++)for(let j=0;j<5;j++){
        q.face([ring(j,i),ring(j,i+1),ring(j+1,i+1),ring(j+1,i)],j===4?gold:i%2?voidBlue:obsidian,j===4?alloy:mineral);
      }
      for(let i=0;i<6;i++){
        const a=i*tau/6;
        const at=(r,z)=>[r*Math.cos(a),r*Math.sin(a),z];
        q.cylinder(at(.51,-.54),at(.75,-.09),.043,gold,6);
        q.cylinder(at(.75,-.09),at(.51,.5),.045,edge,6);
      }
    }else if(key.startsWith('regent-halo')){
      // Two offset gold rails interrupted by engraved black segments.
      const p=(a,r,z)=>[Math.cos(a)*r,Math.sin(a)*r,z];
      for(let i=0;i<48;i++){
        const a=i*tau/48,b=a+tau/48;
        if(i%6===5)continue;
        for(const [lo,hi,h,c,m] of [[1.11,1.14,.04,fire,6],[1.21,1.39,0,voidBlue,7],[1.215,1.24,.015,edge,6],[1.35,1.39,.02,gold,alloy]]){
          q.face([p(a,lo,h),p(a,hi,h),p(b,hi,h),p(b,lo,h)],c,m);
        }
        q.face([p(a,1.39,0),p(a,1.39,-.09),p(b,1.39,-.09),p(b,1.39,0)],gold,alloy);
        if(i%6===2){
          q.face([p(a,1.22,.03),p(a+.058,1.58,.16),p(b,1.22,.03)],edge,6);
          q.cylinder(p(a+.06,1.3,-.06),p(a+.06,1.5,.44),.072,gold,6,.012);
        }
      }
    }else if(key.startsWith('regent-arm')){
      arc([[0,0,0,.095,.13],[.28,0,.12,.22,.22],[.71,0,.29,.17,.25],[1.15,0,.47,.23,.31],[1.64,0,.45,.19,.21],[1.98,0,.25,.10,.11],[2.31,0,-.26,.008,.018]],voidBlue,mineral);
      arc([[.11,0,.14,.06,.07],[.62,0,.48,.101,.107],[1.19,0,.78,.082,.09],[1.67,0,.64,.074,.071],[1.98,0,.35,.01,.016]],gold);
      for(const sign of [-1,1]){
        arc([[.5,.17*sign,.17,.025,.02],[1.14,.24*sign,.41,.034,.045],[1.61,.18*sign,.39,.042,.03],[2.29,0,-.23,.012,.01]],fire,6,5);
      }
      for(let i=0;i<3;i++){
        const x=.61+i*.35,z=.35+i*.07;
        q.cylinder([x,0,z],[x+.22,0,z+.48+i*.08],.126,obsidian,5,.012);
      }
    }else if(key==='regent-spire'){
      arc([[0,0,0,.19,.15],[.14,0,.38,.22,.19],[.32,0,.85,.135,.16],[.28,0,1.37,.01,.02]],voidBlue,mineral);
      arc([[.145,0,.08,.08,.12],[.32,0,.49,.115,.115],[.43,0,.91,.065,.06],[.28,0,1.38,.009,.015]],gold);
      arc([[-.09,0,.1,.05,.04],[.08,0,.52,.066,.068],[.21,0,1.13,.014,.02]],edge,6);
    }else if(key.startsWith('regent-core')){
      finish(q,6,()=>q.bulb(0,0,0,.38,.38,.45,fire));
      finish(q,6,()=>q.bulb(0,0,.23,.287,.287,.31,[255,244,185]));
      for(let i=0;i<8;i++){
        const a=i*tau/8,c=Math.cos(a),s=Math.sin(a);
        q.cylinder([.31*c,.31*s,-.18],[.44*c,.44*s,.25],.066,obsidian,5,.035);
      }
    }else if(key==='regent-fan'){
      // Flexible tidal spines on the first guardian.
      arc([[0,0,.01,.15,.15],[.52,0,.36,.27,.29],[1.05,0,.54,.22,.18],[1.57,0,.33,.095,.095],[1.96,0,.22,.01,.02]],[17,83,117],liquid);
      arc([[0,0,.14,.05,.07],[.52,0,.63,.11,.095],[.99,0,.74,.13,.055],[1.56,0,.42,.07,.05],[1.94,0,.24,.02,.02]],[118,248,230],6);
      for(let i=0;i<4;i++)shard(q,[.41+i*.24,0,.36],[.56+i*.29,0,1.25-i*.16],.122,[68,161,194],i);
    }else if(key==='regent-talon'){
      arc([[0,0,0,.16,.17],[.51,0,.23,.28,.21],[.89,0,.27,.24,.21],[1.22,0,-.14,.134,.10],[1.38,0,-.59,.018,.035]],[67,43,100],mineral);
      shard(q,[.48,0,.14],[1.29,0,1.05],.34,[187,111,232]);
      shard(q,[.96,0,.03],[1.64,0,.44],.23,[117,79,176]);
      arc([[.33,0,.19,.034,.035],[.72,0,.5,.072,.071],[1.14,0,.18,.05,.045],[1.36,0,-.49,.018,.022]],edge,6);
    }
  }
  function guardianLift(e){
    if(!e.slam)return 0;
    const lift=clamp((BankSignals.slam.windup-e.slam)/.66,0,1);
    return lift*(1-clamp(1-e.slam/.22,0,1)**2);
  }
  function guardian(e,t,part){
    const final=e.chief.final,hot=final&&e.hp<=e.chief.hp*.5;
    const charge=e.attack?clamp(1-e.attack/BankSignals.kind(e).windup,0,1):0;
    const duration=final?(e.rush?1.18:1.12):(e.rush?2.35:1.65);
    const open=e.recover?clamp(Math.min(duration-e.recover,e.recover)*5,0,1):0;
    const pulse=Math.sin(t*4.7+e.seed),walk=Math.sin(e.stride*3.1);
    const label=hot?'-hot':'',rush=e.dash>0;
    if(final){
      const u=clamp((e.age-.19)/.62,0,1),rise=u*u*(3-2*u);
      const split=hot?t-(e.splitAt??-10):-1;
      const burst=hot?clamp((split-.19)/.36,0,1):0;
      const recoil=t-e.struckAt;
      const jolt=recoil>=0&&recoil<.31?Math.sin(Math.min(1,recoil/.04)*1.57)*(1-recoil/.31)**2:0;
      const fall=e.slam?clamp(1-e.slam/.22,0,1)**2:0;
      const press=e.landedAt==null?0:clamp(1-(t-e.landedAt)/.31,0,1)**2;
      const raised=guardianLift(e);
      const z=1.52*raised-.49*(fall+press)+1.02+.07*pulse-.26*open+.25*charge-(rush?.24:0)
        -2.3*(1-rise)+.44*Math.sin(Math.PI*rise)-.19*jolt+.22*burst;
      const tilt=rush?-.56:e.attack?.21*charge:-.09;
      const flare=.93+.42*raised+.14*charge+(hot?.16:0)+.21*open;
      part('regent-husk',0,0,z,.96,.96,1,tilt);
      if(!hot||split<.22){
        for(let i=0;i<8;i++){
          const a=i*tau/8;
          const hit=Math.max(0,-Math.cos(a+e.yaw-(e.struckYaw||0)));
          const f=(hot?.11*split/.22:0)+.23*open-.14*jolt*hit;
          part(hot?'regent-shell-split':'regent-shell',f*Math.cos(a),f*Math.sin(a),z+.04,1,1,1,
            .24*open+.25*jolt*hit,0,a);
        }
      }
      part('regent-halo'+label,-.12,0,z+.38,flare,flare,1,0,0,t*.56-e.yaw);
      const heart=1.02+.12*pulse+.74*open+.18*charge+.44*burst-.29*jolt;
      part('regent-core'+label,.12+.23*open,0,z+.45+.11*open,heart,heart,heart);
      for(let i=0;i<7;i++){
        const a=1.13+4.02*i/6,x=Math.cos(a),y=Math.sin(a);
        const reach=.62+.22*open+.11*charge+.37*burst;
        const h=.58+.47*(1-Math.abs(3-i)/3)+.14*(i%2===1);
        part('regent-spire',reach*x,reach*y,z+.10, .81,.88,h*(1+.29*burst),.19-.87*open-.38*charge-.17*burst,0,a);
      }
      for(const side of [-1,1]){
        const swing=rush?.38:1.17+.51*raised-.87*(1-rise)+.25*burst+.21*jolt+.12*pulse+.76*open+(e.rush?.68:-.59)*charge;
        part('regent-arm'+label,0,.56*side,z-.36,.88+.17*burst,.92,.92,
          rush?.05:.27*charge-.14*open+.89*raised-.26*(fall+press),side*.12,side*swing);
        for(let j=0;j<3;j++){
          const a=side*(1.45+.49*j-.25*charge);
          part('regent-spire',.31*Math.cos(a),.31*Math.sin(a),z-.34,.59,.53,.63,-1.79+.18*pulse+.21*j,0,a);
        }
      }
    }else if(e.type==='brine'){
      part('tide-body',.21,0,.14,1,.95,1.06+.22*charge,-.12+.21*charge);
      part('tide-tail',-.93,0,.18,1.14,1.45,1.23,0,0,.34*walk);
      for(const side of [-1,1]){
        part(side>0?'tide-fin':'tide-left',-.11,side*.46,.26,1.18,1.2,1.24,0,.30*pulse*side);
        for(let i=0;i<2;i++)part('regent-fan',.26-.54*i,side*.38,.24,.94-.20*i,1,.92-.24*i,
          .25+.40*charge-.41*open+.12*walk,0,side*(1.32+.74*i+.19*pulse-.47*charge));
      }
      part('regent-core',.14,0,1.36,.65+open,.65+open,.65+open);
    }else{
      part('geode',0,0,.48,1.39,1.41,1.55-.4*open,.11*walk);
      for(const side of [-1,1])for(let i=0;i<3;i++){
        const beat=Math.sin(e.stride*3.5+i*2.1+side*1.57);
        const a=side*(.85+.87*i+.18*beat+.45*open-.49*charge);
        part('regent-talon',.39-.42*i,side*.39,.54+.12*beat,1.06-.14*i,1,1,
          .16*beat+.29*charge-.30*open,0,a);
      }
      const heart=.75+.16*pulse+.85*open;
      part('regent-core',.26,0,1.04+.16*open,heart,heart,heart);
    }
  }
  function model(key){
    if(models.has(key))return models.get(key);
    const q=SloCrawler.shapes(),{bulb}=q;
    if(key.startsWith('vortex-')||key.startsWith('vapor-'))cloudshell(q,key);
    else if(key.startsWith('regent-'))sovereign(q,key);
    else if(key.startsWith('tide-'))tide(q,key);
    else if(key.startsWith('geode'))geode(q,key);
    else if(key.startsWith('locker-')){
      const steel=[54,68,80],edge=[115,132,138],ink=[24,33,42];
      const stripe=key.endsWith('ice')?[41,183,185]:[213,126,45];
      const lamp=key.endsWith('ice')?[132,255,251]:[255,222,116];
      // Chamfered pressure case with protected hinge, corner shoes and a recessed latch.
      const shell=(y,z,w,d,h,c)=>{
        const a=w/2,b=d/2,r=.092;
        const ring=Z=>[[-a+r,-b],[a-r,-b],[a,-b+r],[a,b-r],[a-r,b],[-a+r,b],[-a,b-r],[-a,-b+r]].map(([u,v])=>[u,y+v,Z]);
        const lo=ring(z),hi=ring(z+h);
        for(let i=0;i<8;i++)q.face([lo[i],lo[(i+1)%8],hi[(i+1)%8],hi[i]],i%2?edge:c,alloy);
        q.face(hi,c,alloy);q.face(lo.reverse(),c,alloy);
      };
      if(key.includes('lid')){
        shell(.43,0,1.58,.92,.14,steel);
        shell(.43,.14,1.41,.77,.07,stripe);
        shell(.43,.21,.78,.56,.043,ink);
        for(const d of [-1,1]){
          q.face([[0,.23,.256],[d*.25,.54,.256],[d*.13,.54,.256],[0,.39,.256]],lamp,6);
          q.box(d*.59,.43,.16,.18,.9,.12,steel);
          q.box(d*.59,.43,.278,.051,.78,.01,edge);
          for(let j=0;j<3;j++)q.box(d*.46,.27+j*.16,.212,.07,.063,.024,ink);
        }
        shell(.43,-.021,1.33,.68,.027,ink);
        q.box(0,.43,-.033,.68,.058,.023,stripe);
      }else{
        shell(0,-.04,1.48,.83,.51,ink);
        shell(0,.09,1.53,.88,.30,stripe);
        shell(0,.41,1.57,.90,.076,edge);
        shell(0,.49,1.3,.68,.012,ink);
        for(let i=-3;i<=3;i++)q.cylinder([i*.16,-.26,.506],[i*.16,.26,.506],.062,i%2?steel:stripe,8);
        for(const d of [-1,1]){
          q.box(d*.59,0,-.05,.19,.965,.54,steel);
          q.box(d*.59,-.49,.16,.113,.047,.29,edge);
          q.box(d*.59,-.515,.25,.074,.018,.12,ink);
          for(let i=0;i<3;i++)q.box(d*.4,-.447,.16+i*.066,.12,.026,.026,ink);
          q.cylinder([d*.49,-.43,.49],[d*.69,-.43,.49],.066,ink,8);
        }
        q.box(0,0,.14,.57,.92,.29,steel);
        q.box(0,-.469,.19,.46,.034,.17,ink);
        q.face([[-.17,-.49,.24],[.17,-.49,.24],[.17,-.49,.32],[-.17,-.49,.32]],lamp,6);
      }
    }else if(key==='sample-trail'){
      q.cylinder([-.04,0,0],[-1,0,.04],.055,[144,231,217],6,.003);
    }else if(key==='sample-brine'||key==='sample-steam'||key==='sample-co2'){
      const tint=key==='sample-brine'?[57,192,153]:key==='sample-steam'?[134,212,251]:[204,177,121];
      const axis=(lo,hi,r,color,r2=r)=>q.cylinder([0,0,lo],[0,0,hi],r,color,10,r2);
      axis(0,.06,.14,deep,.17);axis(.06,.30,.16,tint);
      axis(.30,.36,.16,pearl,.095);axis(.36,.42,.092,deep);
      q.box(.154,0,.12,.017,.078,.12,pearl);
    }else if(key==='quartz-plate'||key==='quartz-core'){
      const core=key==='quartz-core',n=core?6:7,colors=core?[[255,175,84],[255,215,127],[219,117,68]]:[[92,79,112],[138,122,150],[81,77,98]];
      const ring=(rad,z,j)=>{const a=j*tau/n,r=rad*(1+.12*Math.sin(j*4));return [r*Math.cos(a),r*Math.sin(a)*.78,z+.075*Math.cos(j*3)]};
      for(let j=0;j<n;j++){
        const k=(j+1)%n,v=ring(.59,.12,j),w=ring(.59,.12,k),u=ring(.47,.70,j),h=ring(.47,.70,k);
        q.face([ring(.32,-.24,j),ring(.32,-.24,k),w,v],colors[2]);
        q.face([v,w,h,u],colors[j%3],core?6:mineral);
        if(!core){
          const at=(a,b,t)=>a.map((n,i)=>n+(b[i]-n)*t+(i<2?.005*n:0));
          const seam=.28+.09*Math.cos(j);
          q.face([at(v,u,seam),at(w,h,seam+.13),at(w,h,seam+.16),at(v,u,seam+.032)],[177,158,177],9);
        }
        q.face([u,h,[.14,-.06,1.12]],colors[(j+1)%3],core?6:mineral);
      }
    }else if(key==='drop'){
      // Broad liquid base tapering into a drawn-out neck.
      const profile=[[0,.035],[.12,.29],[.32,.39],[.53,.33],[.71,.18],[.93,.035],[1.02,.008]];
      for(let i=1;i<profile.length;i++)for(let j=0;j<20;j++){
        const point=(row,k)=>[row[1]*Math.cos(k*tau/20),row[1]*Math.sin(k*tau/20),row[0]-.42];
        q.face([point(profile[i-1],j),point(profile[i-1],j+1),point(profile[i],j+1),point(profile[i],j)],j<3?pearl:j>12?deep:ice);
      }
    }else if(key==='mantle'){
      // The hollow inverted bell is cut into petal tips around the central lantern.
      const rings=[];
      for(let i=0;i<6;i++){
        const r=[.055,.33,.56,.66,.65,.61][i],z=[.79,.70,.49,.19,.01,-.13][i];
        rings.push(Array.from({length:48},(_,j)=>{
          const a=j*tau/48,lobe=.5+.5*Math.cos(a*6);
          return [r*(.88+.12*lobe)*Math.cos(a),r*(.88+.12*lobe)*Math.sin(a),z-(i===5?.23*lobe:0)];
        }));
      }
      for(let i=1;i<rings.length;i++)for(let j=0;j<48;j++){
        const slot=j%8;
        if(i>=2&&slot>=2&&slot<=5)continue;
        if(key==='condensate'&&i===5&&(slot===3||slot===4))continue;
        const k=(j+1)%48;
        q.face([rings[i-1][j],rings[i][j],rings[i][k],rings[i-1][k]],slot===0?pearl:i===5?deep:mist,7.44);
      }
      bulb(0,0,-.17,.16,.16,.34,deep);
      bulb(0,0,.59,.11,.11,.25,pearl);
    }else if(key==='vane'){
      sweep(q,[[0,0,.02,.08,.06],[.15,0,.34,.19,.07],[.37,0,.54,.18,.045],
        [.62,0,.72,.092,.03],[.72,0,.88,.009,.009]],pearl);
    }
    models.set(key,q.faces);return q.faces;
  }
  // The wind-up and the recoil use the same clock as the contact check.
  // These are local mesh offsets. Only the collision body moves the pack.
  function assault(e){
    if(!e.small||e.hp<=0||e.throwMove||(!e.attack&&!e.recover))return;
    const fluid=e.type==='brine',u=e.attack?1-e.attack/BankSignals.contact.windup:1;
    const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
    const back=e.attack?0:1-e.recover/.24,follow=1-ease(back);
    // Spend the extra warning time gathering weight. The actual strike
    // still lands in a short beat instead of playing the whole clip slowly.
    const wind=ease(u/.72),snap=ease((u-(fluid?.79:.84))/(fluid?.21:.16));
    const coil=wind*(1-snap),strike=snap*follow;
    const travel=fluid?.68:.35,hop=fluid?Math.sin(Math.PI*ease((u-.74)/.35)):.46;
    return {fluid,coil,strike,back,
      x:-.64*coil+travel*strike,
      z:fluid?(1.16*hop+.22*snap)*follow:.58*coil+.09*Math.sin(back*Math.PI),
      pitch:fluid?.54*coil-.43*strike:.56*coil-.38*strike,
      claws:1.06*coil-.16*strike};
  }
  function height(e,t){
    if(e.small)return .38;
    if(e.type==='brine')return .46+.23*(e.attack?1-e.attack/1.08:0);
    if(e.type==='quartz')return .86;
    if(e.type==='co2')return .43+.68*(e.gather||0)+.68*(e.release||0)**10+.05*Math.sin(t*2+e.seed);
    const liquid=e.drop>0?1:e.wet;
    return 1.77+.24*Math.sin(t*2.7+e.seed)*(1-liquid)-1.04*liquid+.72*(e.attack?1-e.attack/.94:0)-(e.dash>0?.63:0);
  }
  function draw(b,submit,deferActors=false,inFrame){
    contact(b,submit,inFrame);
    function put(name,pos,scale,pitch,roll,yaw,light){
      const faces=model(name);
      if(submit){
        for(const f of faces)submit({...f,p:f.p.map(p=>Lander.rotate(p.map((n,i)=>n*scale[i]),pitch,roll,yaw).map((n,i)=>pos[i]+n))});
      }else{
        if(!buffers.has(name))buffers.set(name,SceneGraphics.build(faces));
        SceneGraphics.draw(buffers.get(name),pos,scale,pitch,roll,yaw,light);
      }
    }
    for(const c of b.swarm?.cases||[]){
      if(!c.found||c.opened!==null&&b.time-c.opened>1.2)continue;
      const id=BankEvents.isMelee(c.item)?'ice':'sun',z=PlanetSurface.height(c.x,c.y)+.055;
      const u=c.opened===null?0:clamp((b.time-c.opened)/.37,0,1);
      put('locker-'+id,[c.x,c.y,z],[1,1,1],0,0,0);
      put('locker-lid-'+id,[c.x,c.y-.43,z+.50],[1,1,1],0,1.86*(1-(1-u)**3),0);
    }
    for(const d of b.drops){
      const pos=[d.x,d.y,PlanetSurface.height(d.x,d.y)+.05+(d.lift||0)],turn=d.x*.9+d.y;
      if(inFrame&&!inFrame(pos,d.pull?2:1))continue;
      if(d.pull>.14)put('sample-trail',[pos[0],pos[1],pos[2]+.19],[Math.min(.98,(d.pull-.14)*2.6),1,1],0,0,d.bearing||0);
      if(d.type==='quartz')put('quartz-core',pos,[.49,.51,.47],.21,.10,turn);
      else put('sample-'+d.type,pos,[1.32,1.32,1.32],0,0,turn);
    }
    // Detached matter stays in world space even as the boss changes course.
    const quake=b.swarm?.arrival;
    if(quake){
      const age=b.time-quake.start;
      if(age<2.4)for(let i=0;i<31;i++){
        const a=i*2.4,r=1.2+(i%7)*.83,u=(age-.43-r*.076)/(.58+.09*(i%6));
        if(u<0||u>1)continue;
        const x=quake.x+Math.cos(a)*(r+u*1.3),y=quake.y+Math.sin(a)*(r+u*1.3);
        const floor=PlanetSurface.height(x,y);
        if(!PlanetSurface.arena&&Math.abs(y-PlanetSurface.creek(x))<1.75)continue;
        const scale=(.38+.13*(i%5))*Math.sin(Math.PI*u)**.36;
        put('regent-stone',[x,y,floor+u*(1-u)*(3+i%7)],[scale,scale,scale],u*7,a+u*4,a);
      }
    }
    const rupture=b.swarm?.rupture;
    if(rupture){
      const u=(b.time-rupture.start-.22)/1.27;
      if(u>=0&&u<1)for(let i=0;i<8;i++){
        const a=rupture.yaw+i*tau/8,v=Math.min(1,u*(1.26+.21*Math.sin(i*5)));
        const r=.18+(3.3+.94*Math.sin(i*4))*(1-(1-u)**3);
        const x=rupture.x+Math.cos(a)*r,y=rupture.y+Math.sin(a)*r;
        const h=(PlanetSurface.height(rupture.x,rupture.y)+1.62)*(1-v)+
          (PlanetSurface.height(x,y)+.23)*v+v*(1-v)*(5+i%4);
        const k=rupture.scale*(1-u**2);
        put('regent-shell-split',[x,y,h],[k,k,k],v*(2+i%3),v*Math.sin(a)*4,a+v*2);
      }
    }
    const remnant=b.swarm?.crownFall;
    if(remnant){
      const u=clamp((b.time-remnant.start)/1.18,0,1);
      if(u<1){
        const {x,y,yaw}=remnant;
        const ground=PlanetSurface.height(x,y);
        const expand=1-(1-u)**3;
        const ring=1.65*(1-u)**1.6;
        put('regent-halo-hot',[x,y,ground+2.16-1.84*expand],[ring,ring,ring],u*.93,0,u*5);
        if(u<.36){
          const core=2.4*(1-u/.36);
          put('regent-core-hot',[x,y,ground+1.95],[core,core,core],0,0,0);
        }
        for(let j=0;j<12;j++){
          const angle=yaw+j*2.4,r=1.05+expand*(1.56+.65*Math.sin(j*4.1));
          const px=x+Math.cos(angle)*r,py=y+Math.sin(angle)*r;
          const size=(.66+.31*Math.sin(j*3.8))*(1-u**3);
          const h=Math.max(.12,1.7+Math.sin(j)*.37+u*2.1-8*u*u);
          put('regent-spire',[px,py,PlanetSurface.height(px,py)+h],[size,size,size],
            -1.55*expand,Math.cos(angle)*3.2*expand,angle);
        }
      }
    }
    // Draw opaque creatures with the terrain so they remain visible through
    // a nearer translucent one. Tint mode defers the entire enemy layer.
    const all=b.swarm?b.enemies.concat(b.swarm.falling,b.slo?.guards||[]):b.enemies;
    // Leave bosses, attack poses and airborne fragments in the full pass.
    // Cull only the mesh. Warnings, simulation and target selection stay live.
    const actors=inFrame?all.filter(e=>!e.small||e.attack||e.breakup||e.throwZ||e.suspended||
      inFrame([e.x,e.y,PlanetSurface.height(e.x,e.y)+(e.z||0)+.5],3*(e.scale||1))):all;
    if(deferActors){
      const late=[],opaque=[];
      for(const e of actors)(deferActors===true||deferActors.has(e)?late:opaque).push(e);
      if(opaque.length)drawActors(b,put,opaque);
      const chief=late.find(e=>e.chief);
      return (beginActor,afterChief)=>{
        if(chief&&afterChief){
          drawActors(b,put,[chief],beginActor);
          afterChief(chief);
          drawActors(b,put,late.filter(e=>e!==chief),beginActor);
        }else drawActors(b,put,late,beginActor);
      };
    }
    drawActors(b,put,actors);
  }
  function drawActors(b,put,actors,beginActor){
    // Break the shell along its flight path. Each piece has its own arc and spin.
    function fragments(e,t){
      const liquid=e.type==='brine',u=e.breakup;
      const count=liquid?8:5;
      const c=Math.cos(e.angle),s=Math.sin(e.angle);
      const spread=Math.min(1,u*4);
      for(let i=0;i<count;i++){
        const phase=i*2.4+e.seed;
        const side=Math.sin(phase)*(.17+u*.92)*spread;
        const along=Math.cos(phase)*(.18+u*.72)*spread;
        const x=e.x+c*along-s*side,y=e.y+s*along+c*side;
        const arc=4*u*(1-u)*(.34+.5*Math.sin(phase*1.7));
        const size=(liquid?.34:.38)*(.82+.3*Math.cos(phase))*spread*(1-.46*u)*e.scale;
        const height=PlanetSurface.height(x,y)+Math.max(size*.45,.26+e.z+arc-.28*u);
        const spin=phase+t*(i%2?1:-1)*(6+i);
        put(liquid?'drop':'quartz-plate',[x,y,height],
          [size,size,liquid?size*(1.8-u):size*1.24],spin,spin*.72,e.angle+phase);
      }
    }
    for(const actor of actors){
      const setPart=beginActor?.(actor);
      // The gameplay warning is already cancelled. Retain its pose only
      // on the frozen mesh, including the wind-up of a defeated swimmer.
      const lock=actor.timeLock?.until>b.time?actor.timeLock:null;
      const e=lock?{...actor,hp:Math.max(1,actor.hp),attack:lock.attack}:actor;
      const grow=(.20+.80*clamp(e.age/.75,0,1))*(e.scale??1),t=lock?lock.start:b.time;
      if(e.type==='co2'){vortex(e,t,put,grow);continue}
      const base=[e.x,e.y,PlanetSurface.height(e.x,e.y)+height(e,t)*grow];
      if(e.type==='brine'||e.type==='quartz'){
        const ground=PlanetSurface.height(e.x,e.y),c=Math.cos(e.yaw),s=Math.sin(e.yaw);
        const impactAge=t-e.struckAt;
        const flinch=impactAge>=0&&impactAge<.23?Math.sin(Math.min(1,impactAge/.036)*Math.PI/2)*(1-impactAge/.23)**2:0;
        const shock=e.impulse&&e.kind==='sweep';
        const offBalance=e.hp>0&&e.staggerEnd>t?Math.sin(Math.PI*(t-e.staggerStart)/(e.staggerEnd-e.staggerStart)):0;
        const recoil=flinch*(shock?1.46:e.chief?1.65:1)+offBalance*1.28;
        const pushX=recoil*Math.cos(e.struckYaw||0),pushY=recoil*Math.sin(e.struckYaw||0);
        const compression=e.type==='brine'&&!e.chief?1-.48*flinch:shock?1-.27*flinch:1;
        const pose=assault(e);
        const power=pose?pose.coil*.77+pose.strike*.54:0;
        const light=lock?(actor.hp<=0?[.58,.12,.45]:[.10,.52,.62]):power?[power,power*.43,power*.11]:undefined;
        function part(name,f,l,z,sx,sy,sz,pitch=0,roll=0,turn=0){
          if(e.chief&&setPart)setPart(attackEmphasis(e,name,t,turn));
          if(pose){
            const {coil,strike,fluid}=pose;
            f+=pose.x;z+=pose.z;
            if(name!=='geode-foot'){
              pitch+=pose.pitch;
              sx*=1-.28*coil+.22*strike;
              sy*=1+.31*coil-.11*strike;
              sz*=1-(fluid?.45:.12)*coil+.16*strike;
            }
          }
          put(name,[e.x+(f*c-l*s)*grow+.24*pushX,e.y+(f*s+l*c)*grow+.24*pushY,ground+z*grow+(e.z||e.suspended||0)+(e.throwZ||0)],
            [sx*grow*(shock?1+.24*flinch:1),sy*grow,sz*grow*compression],pitch+(e.roll||0)*.64-.23*(pushX*c+pushY*s),roll+offBalance*(e.small?1.1:.34)+(e.roll||0)*.76+.24*(pushY*c-pushX*s),e.yaw+turn,light);
        }

        function swimmer(length,width,lift,beat){
          const flex=.28*beat+.08*Math.sin(7*t+e.seed);
          part('tide-body',0,0,.045,length,width,lift,.05*beat,.05*beat);
          for(const d of [-1,1]){
            part(d===1?'tide-fin':'tide-left',0,d*.37*width,.19*lift,length,width,lift,0,d*flex);
          }
          part('tide-tail',-length,0,.07,length,width,lift,-.11*beat,0,.24*Math.sin(6*t+e.seed));
        }
        if(e.chief){guardian(e,t,part);continue}
        if(e.small){
          if(e.breakup>0){
            fragments(e,impactAge);
            const split=clamp((e.breakup-.06)*4,0,1);
            const coreSize=(e.type==='brine'?.63:.42)*grow*split*(1-e.breakup*.66);
            if(coreSize>0)put(e.type==='brine'?'drop':'quartz-core',[e.x,e.y,ground+e.z+.23],
              [coreSize,coreSize,coreSize],e.roll,0,e.angle);
            if(split===1)continue;
          }
          const sway=Math.sin(e.stride*3+e.seed),brace=pose?.coil||0;
          const shell=1-clamp(((e.breakup||0)-.06)*4,0,1);
          if(e.type==='brine'){
            const beat=Math.sin(e.stride*2.8+e.seed+1.5*t)+1.5*brace-(pose?.strike||0);
            swimmer((.48+.03*beat)*shell,(.49+.08*brace)*shell,(.59+.21*brace)*shell,beat);
          }else{
            const lift=.28+.048*Math.abs(sway);
            part('geode',0,0,lift,shell,shell,(.87+.17*brace)*shell,.08*sway,.11*sway);
            for(const d of [-1,1])for(const end of [-1,1]){
              const phase=e.stride*4.6+e.seed+(d===end?Math.PI:0),step=Math.sin(phase);
              const front=pose&&end>0,claw=front?pose.claws:0;
              const lift=pose?(front?claw:-pose.z):.145*Math.max(0,step);
              part('geode-foot',end*.26+(front?.39*pose.strike:0),d*(.26+.13*brace),.25+lift,
                (.95+(front?.48*(brace+pose.strike):0))*shell,shell,shell,claw+.14*Math.max(0,step),0,d*((end>0?.76:2.38)+.34*Math.cos(phase)));
            }
          }
          continue;
        }
        if(e.type==='brine'){
          const charge=e.attack?1-e.attack/(e.rush?1.22:1.08):0,beat=Math.sin(t*4.3+e.seed);
          swimmer(1.10-.25*charge+.06*beat,1+.34*charge,1+.80*charge-.32*Math.min(1,e.recover/.84),beat);
          for(let j=0;j<5;j++){
            const phase=(t*1.5+j*.2)%1;
            part('drop',.75+.52*phase,(j-2)*.23,.71+.73*charge+.30*Math.sin(Math.PI*phase),.13,.13,.18+.15*phase);
          }
        }else{
          const open=e.recover?Math.min(1,(2.65-e.recover)*5,e.recover*4):0;
          const tuck=e.attack?1-e.attack/1.22:0,rock=e.dash?.15*Math.sin(t*32):.09*Math.sin(e.stride*3);
          part('quartz-core',0,0,.56+.30*open,.84,.84,1);
          for(let j=0;j<6;j++){
            const a=j*tau/6,x=Math.cos(a),y=Math.sin(a),reach=.60+.43*open;
            part('quartz-plate',x*reach,y*reach,.48+rock*x-.10*tuck,1,.87,1.1-.30*open,.30-.99*open+.20*tuck,0,a);
            part('quartz-plate',x*.93,y*.93,.20+.10*Math.max(0,Math.sin(e.stride*3+j)),.54,.48,.55,.80,0,a);
          }
        }
        continue;
      }
      const pitch=e.drop>0?0:
        e.dash>0?-1.37:e.attack?.19+.39*(1-e.attack/.94):-.27-.15*Math.cos(t*2.7+e.seed)-.60*e.recover/.57;
      const roll=.16*Math.sin(t*2.2+e.seed);
      function attach(point){
        return Lander.rotate(point.map(n=>n*grow),pitch,roll,e.yaw).map((n,i)=>base[i]+n);
      }
      const wet=e.drop>0?1:e.wet,fold=e.dash>0?1:e.attack?1-e.attack/.94:0;
      const beat=Math.sin(t*3.4+e.seed),furl=1-.81*wet;
      const pressure=e.dash?Math.sin(Math.PI*e.dash/.44):0;
      const width=grow*(.94+.085*beat-.43*fold-.20*pressure)*furl;
      const spin=e.yaw+.27*Math.sin(t*2+e.seed);
      if(!e.drop){
        put('mantle',base,[width,width,grow*furl*(1-.32*fold+.49*pressure)],pitch,roll,spin);
        put('vapor-orb',attach([0,0,.4*furl]),[grow*.86,grow*.86,grow*.9],pitch,roll,spin);
        for(let j=0;j<7;j++){
          const a=j*tau/7+.26*Math.sin(t+e.seed),along=Math.cos(a),across=Math.sin(a);
          const radius=.32*furl*grow;
          const pos=attach([.42*furl*along,.42*furl*across,.17*furl]);
          put('vapor-frill',pos,[furl*grow*(.87-.32*fold),furl*grow,furl*grow],
            pitch*along+.22*beat-.54*fold,roll-pitch*across,e.yaw+a);
          put('vapor-stream',attach([.34*furl*along,.34*furl*across,-.04]),
            [width,width,grow*(.94+.07*Math.sin(3*t+a))*furl],pitch*along+.18*Math.cos(t*3+a),-pitch*across+.24*Math.sin(t*3+a),e.yaw+a);
          if(j%2===0)put('vane',pos,[radius*1.54,radius*1.85,radius*1.3],-.33*beat,roll,e.yaw+a);
        }
      }
      if(wet>.02){
        const wobble=.07*Math.sin(14*(e.drop||0)),size=wet*grow;
        put('drop',base,[size*(1.55+wobble),size*(1.55+wobble),size*(1.35-wobble)],0,0,t*.72);
        for(let i=0;i<5;i++){
          const a=t*2.8+i*tau/5,r=.76+.16*Math.cos(t*4+i);
          put('drop',attach([r*Math.cos(a),r*Math.sin(a),.12+.24*Math.sin(t*4+i)]),
            [.18*size,.18*size,.22*size],0,0,a);
        }
      }
    }
  }
  // Alpha and shading come from the same density field. Generate a small atlas once,
  // then advect overlapping slices in world space without a per-frame pixel readback.
  const clouds=[];
  function cloudStamp(index){
    if(clouds[index])return clouds[index];
    const size=112,canvas=document.createElement('canvas');canvas.width=canvas.height=size;
    const brush=canvas.getContext('2d'),pixels=brush.createImageData(size,size);
    const lattice=new Float32Array(4096);let seed=37+index*301;
    for(let i=0;i<lattice.length;i++){
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;lattice[i]=seed/4294967296;
    }
    function noise(x,y){
      const i=Math.floor(x),j=Math.floor(y);
      let u=x-i,v=y-j;u*=u*(3-2*u);v*=v*(3-2*v);
      const ix=i&63,jy=(j&63)*64,k=(i+1)&63,m=((j+1)&63)*64;
      return (lattice[jy+ix]*(1-u)+lattice[jy+k]*u)*(1-v)+(lattice[m+ix]*(1-u)+lattice[m+k]*u)*v;
    }
    const field=new Float32Array(size*size);
    for(let j=0;j<size;j++)for(let i=0;i<size;i++){
      const x=i/size*2-1,y=j/size*2-1;
      const bend=noise(x*2+7,y*2+4)*2.5;
      const u=x*3.4+bend,v=y*3.4+noise(x*2,y*2)*2.5;
      const turbulence=.55*noise(u,v)+.28*noise(2*u,2*v)+.13*noise(4*u,4*v)+.04*noise(8*u,8*v);
      field[j*size+i]=Math.max(0,1-Math.hypot(x,y)*1.43+(turbulence-.42)*1.40);
    }
    for(let n=0;n<field.length;n++){
      const d=field[n];if(!d)continue;
      const slope=field[Math.max(0,n-size-1)]-d;
      const shade=clamp(.31-slope*2.15+.38*d,0,1),k=n*4;
      pixels.data[k]=63+153*shade;pixels.data[k+1]=64+138*shade;pixels.data[k+2]=76+118*shade;
      pixels.data[k+3]=203*clamp(d*1.7,0,1)*clamp(d*5,0,1);
    }
    brush.putImageData(pixels,0,0);clouds[index]=canvas;return canvas;
  }
  function cloud(ctx,index,x,y,w,h,opacity,angle=0){
    if(w<.3||h<.3||opacity<=0)return;
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalAlpha*=opacity;
    ctx.drawImage(cloudStamp(index),-w,-h,2*w,2*h);ctx.restore();
  }
  function carbon(ctx,e,t,pt,r){
    // Three coiling folds share a root. At discharge the same folds unroll
    // down the low route, with the pooled gas taking over as they fade.
    const release=e.release||0,unroll=1-release;
    const gather=e.gather||release**10;
    const size=(.22+.78*clamp(e.age/.8,0,1))*(1+.10*e.hit/.23);
    const yaw=e.yaw,c=Math.cos(yaw),s=Math.sin(yaw),phase=t*1.75+e.seed;
    const base=(x,y,h)=>pt(e.x+size*x,e.y+size*y,h*size);
    function point(arm,u,edge=0){
      const a=arm*tau/3+.60*Math.sin(phase*.62)+u*(2.9+3.1*gather)+phase*.34;
      const reach=(.19+1.58*u)*(1-.66*gather);
      const width=(.18+.39*Math.sin(Math.PI*u))*(1-.28*gather);
      const along=reach*Math.cos(a)-u*u*(1.12-.98*gather)+edge*width*Math.cos(a+1.57);
      const across=reach*Math.sin(a)+edge*width*Math.sin(a+1.57);
      let x=along*c-across*s,y=along*s+across*c;
      let h=.11+(.47+1.37*gather)*(1-u)+.14*Math.sin(Math.PI*u)+edge*.075;
      if(release>0){
        const flow=Math.min(1,unroll*3.3),advance=unroll*u;
        x=x*(1-flow)-e.side*(4.12*advance+flow*.34);
        y=y*(1-flow)+2.36*advance+flow*((arm-1)*(.32+u*.68)+edge*width+.13*Math.sin(4*u+arm));
        h=h*(1-flow)+flow*(.11+.22*(1-u)+.09*Math.sin(Math.PI*u));
      }
      return base(x,y,h);
    }
    // The dark inner face and the thin sunlit crest give each fold a continuous silhouette.
    const alpha=release?clamp(release*3,0,1):1-(e.reform||0)/.82;
    const arms=[0,1,2].map(i=>({i,tip:point(i,.76)})).sort((a,b)=>(a.tip?.[1]||0)-(b.tip?.[1]||0));
    for(const {i} of arms){
      const left=[],right=[];
      for(let k=0;k<=22;k++){left.push(point(i,k/22,-1));right.push(point(i,k/22,1))}
      if(left.some(p=>!p)||right.some(p=>!p))continue;
      const tail=left[22],root=right[0];
      const shade=ctx.createLinearGradient(...root,...tail);
      shade.addColorStop(0,'#514c59');shade.addColorStop(.36,'#787580');shade.addColorStop(.78,'#b3a79a');shade.addColorStop(1,'rgba(179,165,149,.12)');
      ctx.save();ctx.globalAlpha*=alpha*(release?.64:.29);
      ctx.beginPath();ctx.moveTo(...left[0]);for(const p of left.slice(1))ctx.lineTo(...p);
      for(let k=22;k>=0;k--)ctx.lineTo(...right[k]);ctx.closePath();ctx.fillStyle=shade;ctx.fill();
      ctx.beginPath();ctx.moveTo(...left[0]);for(const p of left.slice(1))ctx.lineTo(...p);
      ctx.lineWidth=Math.max(.85,r*.045);ctx.strokeStyle='rgba(241,219,181,.45)';ctx.stroke();ctx.restore();
      for(let k=0;k<12;k++){
        const u=(k/12+1-(phase*.14%1))%1,p=point(i,u);
        if(p)cloud(ctx,(i+k)%4,...p,r*size*(.58+.34*u),r*size*(.31+.21*gather),alpha*(release?.67:.37),.17*Math.sin(phase+u));
      }
    }
    const core=base(0,0,.38+1.04*gather);
    if(core)cloud(ctx,2,...core,r*size*(.65-.17*gather),r*size*(.32+.34*gather),alpha*(release?.87:.23));

  }
  // Match the parts animated by guardian(). The leading plates telegraph a
  // charge, the two claws rise and strike, and the halo carries the pulse.
  function attackEmphasis(e,name,t,turn=0){
    const arm=name.startsWith('regent-arm')||name==='regent-talon'||name==='regent-fan';
    const halo=name.startsWith('regent-halo');
    const impact=e.landedAt==null?0:clamp(1-(t-e.landedAt)/.35,0,1);
    if(e.slam||impact){
      const strike=e.slam?1-clamp(e.slam/.48,0,1):impact;
      return arm?.78+.22*strike:halo?.35+.58*strike:0;
    }
    if(e.dash||e.attack){
      const power=e.dash?1:.55+.45*clamp(1-e.attack/1.2,0,1);
      if(e.rush||e.dash){
        if(arm)return power;
        if(name.startsWith('regent-shell')&&Math.cos(turn)>.6)return power*.82;
      }else if(halo||name.startsWith('regent-core')||arm&&!e.chief.final)return power;
    }
    return arm?.26:0;
  }
  return {draw,height,carbon,cloud,assault,attackEmphasis,guardianLift};
})();
