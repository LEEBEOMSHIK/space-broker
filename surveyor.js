// Suit and hand tools share one articulated model in both surface cameras.
const Surveyor=(()=>{
  const tau=Math.PI*2, chalk=[201,194,171],shell=[149,150,133],seal=[48,53,52],
    metal=[112,120,117],orange=[154,86,54], brass=[163,133,86],lit=[142,201,181],
    fabric=8,alloy=9,leather=10,fold=[91,94,86],palm=[75,72,62];
  const plus=(a,b)=>a.map((v,i)=>v+b[i]);
  const between=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit=v=>{const length=Math.hypot(...v)||1;return v.map(n=>n/length)};
  const ease=t=>{const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u)};
  const offset=(origin,axis,distance)=>origin.map((v,i)=>v+axis[i]*distance);
  // Hips release before the shoulders; the recovery deliberately takes longer than contact.
  function loadCurve(t,release,finish){
    return ease(t/.29)-1.95*ease((t-release)/(finish-release))+.95*ease((t-.69)/.31);
  }
  function bodyPose(g,k){
    const fx=k?.fx,baton=fx?.tool===0,rifle=k?.tool===1;
    const t=baton?Math.max(0,1-fx.life/FieldKit.tools[0].interval):0;
    const hips=loadCurve(t,.28,.54),shoulders=loadCurve(t,.37,.62);
    const drive=ease((t-.29)/.28)*(1-ease((t-.69)/.31));
    const age=fx?.tool===1?Math.max(0,.24-fx.life):0;
    const impulse=fx?.enhanced?1.4:1;
    const kick=rifle&&fx?.tool===1?impulse*ease(age/.042)*(1-ease((age-.042)/.195)):0;
    const absorb=rifle&&fx?.tool===1?impulse*ease(age/.083)*(1-ease((age-.083)/.157)):0;
    const brace=rifle?1:0,runTime=fx?.runTime??0;
    const load=fx?.vein?ease(runTime/.065)*ease(fx.life/.12):0;
    const hammer=load*(.34*Math.sin(runTime*77)+.19*Math.sin(runTime*43)+
      (fx?.broken?1.15*Math.sin(fx.vein.cut.age*38)*Math.exp(-fx.vein.cut.age*14):0));
    const shift=[-.115*hips-.048*absorb+.105*load-.035*hammer,.155*hips+.029*absorb,-.10*Math.abs(hips)-.045*brace-.038*absorb-.105*load];
    const hipYaw=.47*hips-.10*brace,torsoYaw=1.06*shoulders-.31*brace+.19*absorb;
    const contact=Math.min(1,(fx?.contactAge||0)/.20);
    const check=Math.sin(contact*Math.PI)*(1-contact)*(fx?.enhanced?1.35:1);
    const lean=.19*drive+.105*brace-.29*absorb-.18*check+.28*load-.13*hammer;
    function frame([x,y,z],a,b){
      const h=z-.94,forward=x*Math.cos(b)+h*Math.sin(b);
      return [shift[0]+forward*Math.cos(a)-y*Math.sin(a),shift[1]+forward*Math.sin(a)+y*Math.cos(a),
        .94+shift[2]+h*Math.cos(b)-x*Math.sin(b)];
    }
    return {hip:p=>frame(p,hipYaw,0),upper:p=>frame(p,torsoYaw,lean),
      hips,shoulders,drive,kick,absorb,t,brace,load,hammer};
  }
  // Carry the entire hand from the forearm. The shaft passes across the curled
  // fingers; its sweep comes from the upper arm and forearm turning together.
  function batonMount(g,pose){
    const progress=pose.t,[yaw,lift]=FieldKit.batonPose(progress);
    const stride=g.stride||0,pace=Math.min(1,(g.speed||0)/4.8),step=Math.sin(stride)*pace;
    const wind=ease(progress/.30)*(1-ease((progress-.38)/.23));
    const carry=1-ease(progress/.28)*(1-ease((progress-.69)/.31));
    const pitch=lift+.13*step*carry;
    const shaft=[Math.cos(yaw)*Math.cos(pitch),Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch)];
    const side=[-Math.sin(yaw),Math.cos(yaw),0],vertical=cross(shaft,side);
    const roll=-.15*wind-.90*pose.drive;
    const forearm=vertical.map((v,i)=>-v*Math.cos(roll)+side[i]*Math.sin(roll));
    const back=cross(shaft,forearm);
    const socket=[.035+.052*pace,.26+.037*step,1.395+.038*pace*Math.cos(2*stride)];
    const upperArm=unit([-.12-.34*wind+1.17*pose.drive-.42*step*carry,
      .26+.86*wind+.32*pose.drive,-1+.99*wind+.68*pose.drive]);
    const shoulder=pose.upper(socket),elbow=pose.upper(offset(socket,upperArm,.295));
    const wrist=offset(elbow,forearm,.255),palm=offset(wrist,forearm,.091);
    const frame=(u,v,w)=>offset(offset(offset(palm,shaft,u),back,v),forearm,w);
    const grip=frame(0,-.036,0);
    const at=(f,s=0,z=0)=>offset(offset(offset(grip,shaft,f),back,s),forearm,-z);
    return {at,grip,progress,kick:0,arm:{shoulder,elbow,wrist,palmHeel:frame(0,0,-.052),frame}};
  }
  // Local tool coordinates: the grip is the origin and the barrel points forward.
  function mount(g,kit,pose=bodyPose(g,kit)){
    const fx=kit?.fx,tool=kit?.tool??-1,live=fx?.tool===tool;
    if(tool===0)return batonMount(g,pose);
    const kick=pose.kick;
    const walking=Math.sin(g.stride||0)*Math.min(1,(g.speed||0)/4);
    if(tool===2&&fx?.socketTarget){
      const grip=pose.upper([.33-.085*pose.hammer,.19,1.22+.015*walking]);
      const delta=fx.socketTarget.map((v,i)=>v-grip[i]),dir=unit(delta);
      const right=unit(cross([0,0,1],dir)),up=cross(dir,right);
      const at=(f,s=0,z=0)=>grip.map((v,i)=>v+dir[i]*f+right[i]*s+up[i]*z);
      const length=.76+(Math.hypot(...delta)-.76)*pose.load;
      return {at,grip,kick:0,drillLength:Math.max(.58,length)};
    }
    const pitch=((live?fx.pitch:-g.tilt)||0)+kick*.23;
    const dir=[Math.cos(pitch),0,Math.sin(pitch)],right=[0,1,0],up=cross(dir,right);
    const shoulder=pose.upper([.035,.26,1.395+.015*walking]);
    const grip=tool===1?shoulder.map((n,i)=>n+(.38-.055*kick)*dir[i]-.04*up[i]):
      [.36,.245,1.32+.015*walking];
    const at=(f,s=0,z=0)=>grip.map((n,i)=>n+f*dir[i]+s*right[i]+z*up[i]);
    return {at,grip,kick,progress:0};
  }
  function model(list,base,g,k,armsOnly=false,yaw=k?.fx?.yaw??(g.first?g.yaw:g.facing)){
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const pose=bodyPose(g,k);
    let joint=null;
    const world=p=>{const [f,r,z]=joint?joint(p):p;return [base[0]+c*f-s*r,base[1]+s*f+c*r,base[2]+z]};
    function skin(rings,color,mat=0,closed=true,normals=null){
      const n=rings[0].length;
      for(let j=1;j<rings.length;j++)for(let i=0;i<(closed?n:n-1);i++){
        const b=(i+1)%n;
        list.push({p:[rings[j-1][i],rings[j-1][b],rings[j][b],rings[j][i]],color,mat,
          normals:normals&&[normals[j-1][i],normals[j-1][b],normals[j][b],normals[j][i]]});
      }
    }
    function tube(a,b,r1,r2,color,mat=0,n=8){
      const axis=unit(b.map((v,i)=>v-a[i])),side=unit(cross(Math.abs(axis[2])>.9?[0,1,0]:[0,0,1],axis)),up=cross(axis,side);
      const rings=[a,b].map((p,j)=>Array.from({length:n},(_,i)=>world(p.map((v,d)=>v+(j?r2:r1)*(side[d]*Math.cos(tau*i/n)+up[d]*Math.sin(tau*i/n))))));
      skin(rings,color,mat);list.push({p:rings[1],color,mat},{p:rings[0].slice().reverse(),color,mat});
    }
    function body(center,radii,color,mat=0,lo=-1.55,hi=1.55,arc=Math.PI,n=12){
      const closed=arc===Math.PI;
      const centerWorld=world(center),basis=[[1,0,0],[0,1,0],[0,0,1]].map(a=>world(plus(center,a)).map((n,i)=>n-centerWorld[i]));
      const normals=[];
      const rings=Array.from({length:6},(_,j)=>{const phi=lo+(hi-lo)*j/5;normals[j]=[];
        return Array.from({length:closed?n:n+1},(_,i)=>{const a=-arc+2*arc*i/n;
          const u=Math.cos(phi)*Math.cos(a),v=Math.cos(phi)*Math.sin(a),h=Math.sin(phi);
          normals[j].push(unit(basis[0].map((b,d)=>b*u/radii[0]+basis[1][d]*v/radii[1]+basis[2][d]*h/radii[2])));
          return world(plus(center,[radii[0]*u,radii[1]*v,radii[2]*h]));});});
      skin(rings,color,mat,closed,normals);
    }
    // Connected cross-sections follow the limb through its bend. Small asymmetries
    // in each section suggest gathered cloth instead of separate rigid cylinders.
    function sweep(points,radii,color,mat,sides=10,flat=1){
      const tangents=points.map((p,i)=>unit(points[Math.min(i+1,points.length-1)].map((v,d)=>v-points[Math.max(0,i-1)][d])));
      let ref=Math.abs(tangents[0][1])<.86?[0,1,0]:[0,0,1];
      const rings=points.map((p,i)=>{
        const tangent=tangents[i],side=unit(cross(ref,tangent)),up=cross(tangent,side);
        ref=up;
        return Array.from({length:sides},(_,j)=>{
          const a=tau*j/sides,wrinkle=mat===fabric?1+.066*Math.sin(3*a+i*.79)+.036*Math.cos(2*a-i*.57):1;
          return world(p.map((n,d)=>n+radii[i]*wrinkle*(side[d]*Math.cos(a)+flat*up[d]*Math.sin(a))));
        });
      });
      const normals=rings.map((ring,i)=>ring.map((v,j)=>{
        const prev=ring[(j+sides-1)%sides],next=ring[(j+1)%sides];
        const along=rings[Math.min(i+1,rings.length-1)][j].map((b,d)=>b-rings[Math.max(0,i-1)][j][d]);
        return unit(cross(next.map((b,d)=>b-prev[d]),along));
      }));
      skin(rings,color,mat,true,normals);list.push({p:rings[0].slice().reverse(),color,mat},{p:rings.at(-1),color,mat});
    }
    function limb(root,hinge,end,r,color){
      const points=[root,between(root,hinge,.19),between(root,hinge,.49),between(root,hinge,.62),between(root,hinge,.69),between(root,hinge,.77)];
      sweep(points,[.81,1.06,1,.91,.98,.84].map(v=>v*r),color,fabric,12);
      const start=points.at(-1),finish=between(hinge,end,.27);
      const pleats=Array.from({length:11},(_,i)=>{const t=i/10;return between(between(start,hinge,t),between(hinge,finish,t),t)});
      sweep(pleats,pleats.map((_,i)=>(i%2?.77:.95)*r),fold,fabric,12);
      sweep([finish,between(hinge,end,.34),between(hinge,end,.51),between(hinge,end,.60),between(hinge,end,.69),end],
        [.83,.98,.94,.84,.90,.72].map(v=>v*r),shell,fabric,12);
    }
    // Glove dimensions are in the handle's coordinates. The palm sits outside
    // the handle; the four fingers curl around it and the thumb closes opposite.
    function gripFrame(at,tool,sign){
      if(sign===1)return (u,v,w)=>at(-.015+.25*u+w,.034+v,-.104+u);
      return (u,v,w)=>at(.235+u,-w,-.080-.033-v);
    }
    function glove(frame,relaxed){
      const tip=(u,v,w)=>frame(u*1.12,v*1.07,w);
      const profiles=[[-.058,.028,.012],[-.045,.047,.023],[.006,.057,.027],[.044,.053,.024],[.06,.039,.012]];
      const rings=profiles.map(([u,width,depth])=>Array.from({length:10},(_,j)=>{
        const a=tau*j/10;return world(tip(u,.011+depth*Math.cos(a),-.013+width*Math.sin(a)));
      }));
      skin(rings,shell,fabric);list.push({p:rings.at(-1),color:shell,mat:fabric},{p:rings[0].slice().reverse(),color:shell,mat:fabric});
      for(const u of [-.031,-.004,.024]){
        sweep([tip(u-.005,.028,-.029),tip(u+.003,.037,-.012),tip(u+.006,.030,.014)],
          [.009,.011,.008],chalk,fabric,7);
      }
      for(let i=0;i<4;i++){
        const u=.044-i*.029,len=[.96,1.04,.95,.8][i];
        const path=relaxed
          ? [[.016,.011],[.010,.039],[.002,.059],[-.009,.077],[-.024,.086],[-.036,.088]]
          : [[.016,.011],[.007,.038],[-.010,.052],[-.032,.055],[-.054,.040],[-.067,.022]];
        const finger=path.map(([v,w],j)=>tip(u+(j/5)*(.004-i*.001),v*len,w*len));
        sweep(finger,[.015,.016,.014,.014,.012,.009].map(v=>v*len),palm,leather,7);
        sweep(finger.slice(0,3),[.016,.017,.014].map(v=>v*len),shell,fabric,7);
      }
      const thumb=[[.012,.021,-.04],[.039,.010,-.060],[.061,-.012,-.053],[.074,-.032,-.034],[.067,-.055,-.012]];
      sweep(thumb.map(q=>tip(...q)),[.023,.021,.018,.016,.012],palm,leather,8);
      sweep([tip(-.039,.036,-.033),tip(.012,.040,-.031),tip(.043,.031,-.018)],[.005,.006,.004],shell,fabric,6);
    }
    const stride=g.stride||0,pace=Math.min(1,(g.speed||0)/4.8),air=g.airborne||g.jump>.03;
    const bob=pace*.038*Math.cos(2*stride),step=Math.sin(stride)*pace;
    const waist=[-.025,-.024*step,.94+bob],chest=[.035+.052*pace,.037*step,1.30+bob];
    if(!armsOnly){
      for(const sign of [-1,1]){
        const swing=step*sign,phase=Math.cos(stride)*sign;
        const thigh=pose.hip(plus(waist,[0,sign*.135,-.015]));
        const stance=(k?.tool===0?.46:k?.tool===1?1:k?.tool===2?.45+.55*pose.load:0)*(1-pace);
        const knee=[.09+.16*swing+(air?.10:0)-sign*.09*stance+.11*Math.abs(pose.hips)+.06*pose.absorb,
          sign*.165+.085*pose.hips,.51+.075*Math.max(0,swing)+bob-.07*Math.abs(pose.hips)];
        const heel=[-.035+.26*swing-sign*.16*stance,sign*(.157+.065*stance),.12+(air?.11:.13*pace*Math.max(0,phase))];
        limb(thigh,knee,heel,.141,chalk);
        if(k?.mods?.pressure){
          const outer=[0,sign*.116,0];
          tube(plus(between(thigh,knee,.50),outer),plus(knee,outer),.027,.040,metal,alloy);
          tube(plus(knee,outer),plus(between(knee,heel,.50),outer),.039,.024,metal,alloy);
          body(plus(knee,outer),[.071,.040,.073],orange,alloy);
        }
        body(plus(knee,[.076,0,.004]),[.066,.111,.102],shell,leather);
        body(plus(heel,[.055,0,.004]),[.174,.106,.106],fold,leather);
        body(plus(heel,[.088,0,-.054]),[.192,.118,.062],seal,leather);
        for(const f of [-.029,.032,.099,.155])tube(plus(heel,[f,-.10,-.071]),plus(heel,[f,.10,-.071]),.015,.015,palm,leather);
      }
      joint=pose.hip;body(waist,[.20,.277,.185],seal);
      joint=pose.upper;body(chest,[.23,.305,.315],chalk,fabric);
      body(plus(chest,[0,0,.11]),[.235,.307,.139],shell,fabric);
      tube([.01,0,1.51+bob],[.01,0,1.57+bob],.19,.205,seal);
      const head=[.045,0,1.73+bob];
      body(head,[.252,.251,.262],chalk,7,-1.55,1.55,Math.PI,18);
      // Raised rear shell rib and contrasting locator lamp are legible in chase view.
      const spine=[[-.13,0,1.94],[-.205,0,1.86],[-.221,0,1.76],[-.207,0,1.66]];
      for(let j=1;j<spine.length;j++)tube(plus(spine[j-1],[0,0,bob]),plus(spine[j],[0,0,bob]),.035,.034,metal);
      tube([-.212,-.13,1.70+bob],[-.212,.13,1.70+bob],.023,.023,seal);
      tube([-.232,-.063,1.70+bob],[-.232,.063,1.70+bob],.012,.012,lit,6);
      body(plus(head,[.009,0,0]),[.259,.258,.269],seal,0,-.57,.69,1.78,16);
      body(plus(head,[.013,0,0]),[.260,.259,.270],[50,88,98],4,-.46,.58,1.68,16);
      for(const sign of [-1,1]){
        body([.01,sign*.242,1.72+bob],[.088,.032,.094],metal);
        body([.05,sign*.26,1.75+bob],[.039,.021,.032],lit,6);
        const tank=[-.26,sign*.18,1.23+bob];
        body(tank,[.115,.108,.283],shell);
        tube(plus(tank,[0,0,-.05]),plus(tank,[0,0,.01]),.115,.115,orange);
        tube(plus(tank,[0,0,.13]),plus(tank,[0,0,.155]),.106,.103,seal);
      }
      // The pack is a chamfered service case, with an inset access cover and webbing.
      function pack(x,y,z,depth,width,h,color,mat){
        const outline=[[-.76,-1],[.76,-1],[1,-.8],[1,.82],[.76,1],[-.76,1],[-1,.82],[-1,-.80]];
        const rings=[[0,.86],[.10,1],[.88,1],[1,.90]].map(([t,scale])=>
          outline.map(([r,v])=>world([x+depth*t,y+r*width*scale,z+v*h*scale+bob])));
        skin(rings,color,mat);list.push({p:rings[0].slice().reverse(),color,mat},{p:rings.at(-1),color,mat});
      }
      pack(-.414,0,1.25,.24,.184,.277,fold,fabric);
      pack(-.432,0,1.34,.025,.157,.111,shell,7);
      if(k?.mods?.thermal){
        pack(-.466,0,1.23,.046,.163,.182,[177,151,94],alloy);
        for(const side of [-1,1]){
          sweep([[-.46,side*.12,1.35+bob],[-.33,side*.218,1.49+bob],[-.09,side*.252,1.50+bob],[.08,side*.24,1.42+bob]],
            [.023,.025,.024,.021],[179,158,110],fabric,8);
        }
      }
      pack(.185,-.037,1.33,.065,.16,.082,fold,fabric);
      pack(.236,-.055,1.35,.022,.103,.045,seal,alloy);
      tube([.26,-.13,1.35+bob],[.26,-.076,1.35+bob],.006,.006,lit,6);
      for(const sign of [-1,1]){
        const strap=[[.115,sign*.21,1.48],[.158,sign*.184,1.40],[.211,sign*.15,1.27],[.169,sign*.152,1.13]];
        sweep(strap.map(pt=>plus(pt,[0,0,bob])),[.03,.032,.031,.028],fold,fabric,8,.62);
        tube([.190,sign*.14,1.22+bob],[.190,sign*.175,1.22+bob],.012,.012,metal,alloy);
      }
      for(const sign of [-1,1]){
        sweep([[.12,sign*.205,1.47+bob],[.014,sign*.223,1.53+bob],[-.16,sign*.221,1.50+bob],[-.34,sign*.168,1.46+bob]],
          [.027,.030,.030,.026],fold,fabric,8,.65);
        tube([-.439,sign*.115,1.29+bob],[-.439,sign*.115,1.32+bob],.015,.015,metal,alloy);
      }
      tube([-.435,-.110,1.40+bob],[-.435,.078,1.40+bob],.009,.009,orange);
      body([-.437,.095,1.40+bob],[.009,.015,.009],lit,6);
      for(let j=0;j<4;j++)tube([-.42,-.09,1.06+j*.035+bob],[-.42,.09,1.06+j*.035+bob],.009,.009,seal,leather);
      tube([-.27,-.16,1.45+bob],[-.30,-.16,1.75+bob],.013,.009,metal);
      // Helmet umbilical curves back to the air pack.
      const hose=[[-.115,-.207,1.61],[-.22,-.269,1.54],[-.29,-.281,1.44],[-.32,-.215,1.37]];
      for(let j=1;j<hose.length;j++)tube(plus(hose[j-1],[0,0,bob]),plus(hose[j],[0,0,bob]),.029,.029,seal);
    }
    joint=null;
    const tool=k?.tool??-1,{at,arm,drillLength=.76}=mount(g,k,pose);
    function otherArm(sign){
      const shoulder=pose.upper(plus(chest,[0,sign*.26,.095]));
      const holding=tool>0;
      const carrying=tool===0;
      const loose=pose.upper([.045-sign*.19*step+.23*Math.abs(pose.shoulders),sign*(.335+.15*pose.drive),(carrying?.825:.90)+bob+.31*Math.abs(pose.shoulders)]);
      const frame=holding?gripFrame(at,tool,sign):(u,v,w)=>[loose[0]+u,loose[1]+v*sign,loose[2]-w];
      // The wrist enters the palm opposite the knuckles. The pommel is beside
      // the little finger, so it must not be used as the wrist attachment.
      const palmHeel=carrying?frame(-.009,.014,-.053):frame(-.045,.012,-.022);
      const hand=carrying?frame(-.039,.014,-.104):between(palmHeel,shoulder,.145);
      const axis=unit(hand.map((v,i)=>v-shoulder[i]));
      const pole=carrying?[-1,sign*.18,-.28]:[-.45,sign*(.55+.30*pose.kick),-.78];
      const dot=pole.reduce((sum,v,i)=>sum+v*axis[i],0);
      const bend=unit(pole.map((v,i)=>v-dot*axis[i]));
      const half=Math.hypot(...hand.map((v,i)=>v-shoulder[i]))*.5;
      const depth=Math.sqrt(Math.max(.0009,(carrying?.288:.365)**2-half**2));
      const elbow=between(shoulder,hand,.5).map((v,i)=>v+bend[i]*depth);
      return {shoulder,elbow,wrist:hand,palmHeel,frame};
    }
    for(const sign of [-1,1]){
      const {shoulder,elbow,wrist:hand,palmHeel,frame}=sign===1&&arm?arm:otherArm(sign);
      body(shoulder,[.127,.132,.139],chalk,fabric);
      limb(shoulder,elbow,hand,.110,chalk);
      tube(between(elbow,hand,.79),between(elbow,hand,.88),.081,.076,seal,leather,12);
      tube(between(elbow,hand,.88),between(elbow,hand,.93),.078,.073,metal,alloy,12);
      sweep([hand,between(hand,palmHeel,.36),between(hand,palmHeel,.65),palmHeel],
        [.069,.065,.053,.041],fold,fabric,12,.88);
      glove(frame,tool<0||(tool===0&&sign===-1));
    }
    if(tool<0)return;
    const barrel=(a,b,r1,r2,color,mat=0)=>tube(at(a),at(b),r1,r2,color,mat,12);
    function housing(a,b,w,h,color){
      const rim=[[.68,-1],[1,-.56],[1,.58],[.61,1],[-.61,1],[-1,.58],[-1,-.56],[-.68,-1]];
      const rings=[[a,.83],[a+.035,1],[b-.04,1],[b,.78]].map(([f,scale])=>rim.map(([y,z])=>world(at(f,y*w*scale,z*h*scale))));
      skin(rings,color,alloy);list.push({p:rings[0].slice().reverse(),color,mat:alloy},{p:rings[3],color,mat:alloy});
    }
    if(tool===0){
      barrel(-.13,-.109,.041,.036,metal,alloy);barrel(-.11,.15,.033,.031,seal,leather);
      for(let i=0;i<6;i++)barrel(-.092+i*.039,-.085+i*.039,.034,.034,fold,leather);
      barrel(.15,.19,.045,.039,metal,alloy);barrel(.19,.53,.036,.029,metal,alloy);
      barrel(.53,.68,.026,.025,shell,alloy);barrel(.65,.70,.041,.061,metal,alloy);
      barrel(.70,.865,.059,.049,seal,alloy);barrel(.865,.878,.051,.043,metal,alloy);
      for(const sign of [-1,1])tube(at(.72,sign*.05,.012),at(.83,sign*.048,.012),.009,.007,brass,alloy);
      barrel(.701,.708,.058,.060,lit,6);
      if(k.coil){
        for(const d of [.69,.74,.79,.84])barrel(d,d+.022,.067,.067,brass,alloy);
        for(const side of [-1,1])tube(at(.69,side*.062,0),at(.85,side*.062,0),.009,.009,[247,171,77],6);
      }
    }else if(tool===1){
      housing(-.39,-.33,.063,.088,seal);
      tube(at(-.35,0,.032),at(-.11,0,.018),.039,.041,metal,alloy);
      tube(at(-.34,0,-.057),at(-.11,0,-.012),.027,.029,fold,alloy);
      barrel(-.13,.33,.064,.067,seal,alloy);
      housing(-.11,.34,.068,.075,shell);barrel(.34,.65,.042,.037,metal,alloy);
      for(const side of [-1,1]){
        tube(at(.20,.061*side,.049),at(.56,.043*side,.033),.016,.014,metal,alloy);
        for(const d of [.055,.11,.165])tube(at(d,side*.067,.037),at(d+.023,side*.069,-.003),.006,.006,seal);
      }
      for(const d of [.39,.45,.51,.57])barrel(d,d+.018,.047,.046,seal,alloy);
      barrel(.63,.72,.052,.049,seal,alloy);barrel(.72,.727,.032,.032,k.fx?lit:metal,k.fx?6:alloy);
      if(k.hasHeavy&&k.heavySelected){
        for(const side of [-1,1]){
          tube(at(.18,side*.078,0),at(.62,side*.065,0),.037,.027,metal,alloy);
          tube(at(.23,side*.109,.004),at(.53,side*.091,.004),.010,.008,[173,156,236],6);
        }
        barrel(.61,.71,.077,.068,seal,alloy);barrel(.69,.707,.072,.070,[173,156,236],6);
      }
      tube(at(.015,0,.080),at(.13,0,.080),.025,.029,seal,alloy);
      tube(at(.08,.070,.012),at(.139,.070,.012),.005,.005,lit,6);
      tube(at(.008,0,-.024),at(-.037,0,-.188),.039,.030,seal,leather,12);
      tube(at(.15,0,-.080),at(.32,0,-.080),.034,.034,palm,leather,12);
    }else if(tool===3){
      const water=k.module==='water',stripe=water?[87,183,190]:[221,154,79];
      housing(-.19,.20,.115,.112,metal);barrel(.19,.30,.115,.088,seal,alloy);
      tube(at(.01,0,-.04),at(-.04,0,-.18),.038,.03,seal,leather);
      tube(at(.12,0,-.08),at(.30,0,-.08),.036,.034,palm,leather);
      barrel(.30,.49,.087,water?.055:.12,stripe,alloy);
      barrel(.48,.52,water?.065:.128,water?.065:.128,seal,alloy);
      tube(at(-.14,.093,-.19),at(-.14,.093,.15),.077,.077,stripe,alloy,12);
      for(const z of [-.14,.09])tube(at(-.14,.093,z),at(-.14,.093,z+.032),.085,.085,seal,alloy);
      for(let i=0;i<4;i++)barrel(.32+i*.039,.33+i*.039,.091,.091,metal,alloy);
    }else{
      housing(-.20,.22,.129,.124,orange);barrel(.19,.39,.118,.082,metal,alloy);
      tube(at(.007,0,-.040),at(-.037,0,-.186),.038,.031,seal,leather,12);
      tube(at(.09,0,-.12),at(.31,0,-.12),.044,.042,seal,leather);
      for(const side of [-1,1]){
        tube(at(-.15,side*.13,.055),at(.19,side*.13,.055),.016,.018,metal,alloy);
        for(const x of [-.10,-.04,.02])tube(at(x,side*.128,.02),at(x+.025,side*.13,-.05),.009,.009,seal);
      }
      const chuck=drillLength-.26,stroke=chuck-.36;
      for(let j=0;j<3;j++){
        const start=.36+stroke*j/3,stop=start+stroke/3,r=.075-j*.014;
        barrel(start,stop,r,r-.006,metal,alloy);barrel(start,start+.024,r+.018,r+.018,j===0?orange:seal);
      }
      barrel(chuck-.03,chuck+.03,.075,.091,brass,alloy);
      barrel(chuck,drillLength,.076,.024,seal,alloy);
      const turn=(k.fx?.runTime??0)*39;
      for(let flute=0;flute<2;flute++)for(let j=0;j<9;j++){
        const helix=n=>{const u=n/9,r=.076-.041*u,a=turn+flute*Math.PI+u*5.6;return at(chuck+.24*u,r*Math.cos(a),r*Math.sin(a))};
        tube(helix(j),helix(j+1),.021,.015,flute?brass:shell,alloy,5);
      }
    }
  }
  return {model,mount,bodyPose};
})();
