// Fitted field suit attachments. All measurements in the same bind space as
// SloSuit. Hard parts follow individual bones. Cables bridge moving endpoints.
const SuitLayers=(()=>{
  const names=['기본 탐사복','강화 탐사복','동력 강화복','외계 기술 융합복','초고대 기술 융합복'];
  const notes=['쌍발 산소통과 직물 압력복','시료 수납 조끼와 세라믹 보호대','등짐에서 발목까지 이어지는 동력 외골격','기계식 외골격에 결합한 외계 장갑','진주층 외피와 초승달 관측 센서'];
  const valid=n=>Number.isInteger(n)&&n>=1&&n<=5;
  let current=1;
  try{const n=Number(localStorage.getItem('slo-suit-stage'));if(valid(n))current=n}catch{}
  function wear(n){
    if(!valid(n))return;
    current=n;
    try{localStorage.setItem('slo-suit-stage',String(n))}catch{}
  }
  const shell=[216,204,177],white=[229,225,207],orange=[197,79,33],iron=[77,89,96],
    dark=[27,37,46],black=[15,22,29],steel=[155,164,161],copper=[198,121,63],
    gold=[244,175,100],aqua=[67,241,224],pearl=[221,211,192],marine=[39,86,93];
  const metal=8.7,rubber=8.8,paint=8.6,light=6,nacre=8.94;
  function draw(stage,pose,bob,rig,{world,skin,list,tube,body,sweep,plus,between,unit,cross,tailored}){
    const upper=([x,y,z])=>pose.upper([x,y,z+bob]);
    const belt=([x,y,z])=>pose.hip([x,y,z+bob]);
    const sub=(a,b)=>a.map((x,i)=>x-b[i]);
    const along=(p,d,t)=>p.map((x,i)=>x+d[i]*t);
    const metalLine=(p,q,r,color=iron)=>tube(p,q,r,r,color,metal,10);
    function cable(points,r,color=dark,material=rubber){
      sweep(points,points.map(()=>r),color,material,8);
    }
    // Chamfered hard cases, pockets and rail sections.
    function box(f,x,y,z,a,b,h,color,mat=paint){
      const edge=[[-.74,-1],[.74,-1],[1,-.74],[1,.74],[.74,1],[-.74,1],[-1,.74],[-1,-.74]];
      const rings=[[-1,.86],[-.76,1],[.76,1],[1,.86]].map(([d,r])=>
        edge.map(([u,v])=>world(f([x+a*d,y+b*u*r,z+h*v*r]))));
      skin(rings,color,mat);
      list.push({p:rings[0].slice().reverse(),color,mat},{p:rings[3],color,mat});
    }
    function boss(f,x,y,z,side,r){
      const at=d=>f([x,y+side*r*d,z]);
      for(const [l,h,w,c] of [[0,.35,1,dark],[.35,.49,.88,steel],[.49,.57,.76,orange],[.57,.68,.63,iron],[.68,.72,.37,black],[.72,.77,.25,copper]])
        tube(at(l),at(h),w*r,w*r,c,metal,14);
    }
    // Tapered, curved plates. Each station is centre, half-width vector and
    // outward crown vector. A rolled edge encloses the smooth face.
    function plate(f,stations,color=pearl,material=nacre,edge=copper,lit=false){
      const rows=[],normals=[];
      const N=8;
      // Interpolate the broad sensor curves, keeping both tips anchored.
      if(stations.length>=5&&stations.length<=7){
        const refined=[];
        for(let i=0;i<stations.length-1;i++){
          const a=stations[Math.max(0,i-1)],b=stations[i],c=stations[i+1],d=stations[Math.min(i+2,stations.length-1)];
          for(const t of [0,1/3,2/3])refined.push(b.map((v,j)=>v+.5*t*(c[j]-a[j]+t*(2*a[j]-5*v+4*c[j]-d[j]+t*(3*(v-c[j])+d[j]-a[j])))));
        }
        stations=refined.concat([stations.at(-1)]);
      }
      for(const [cx,cy,cz,dx,dy,dz,nx,ny,nz] of stations){
        const row=[];
        for(let j=0;j<=N;j++){
          const u=2*j/N-1,h=1-u*u;
          row.push(f([cx+u*dx+h*nx,cy+u*dy+h*ny,cz+u*dz+h*nz]));
        }
        rows.push(row);
      }
      const points=rows.map(r=>r.map(world));
      for(let i=0;i<rows.length;i++)normals.push(points[i].map((p,j)=>unit(cross(
        sub(points[i][Math.min(j+1,N)],points[i][Math.max(0,j-1)]),
        sub(points[Math.min(i+1,rows.length-1)][j],points[Math.max(i-1,0)][j])))));
      skin(points,color,material,false,normals);
      if(edge)cable(rows.map(r=>r[0]),.006,edge,metal);
      if(lit)cable(rows.map(r=>r[N]),.004,aqua,light);
    }
    function pod(s){
      const p=(z,x=-.31)=>upper([x,s*.112,z]);
      for(const [a,b,r,t,c] of [[1.03,1.07,.072,.092,iron],[1.07,1.11,.093,.093,orange],[1.11,1.45,.092,.092,shell],[1.45,1.478,.094,.094,iron],[1.478,1.498,.093,.093,orange],[1.498,1.539,.092,.078,shell],[1.539,1.562,.078,.04,white],[1.562,1.59,.038,.038,iron],[1.59,1.603,.04,.035,copper]])
        tube(p(a),p(b),r,t,c,paint,18);
      box(upper,-.404,s*.112,1.31,.008,.022,.075,iron);
      box(upper,-.413,s*.112,1.316,.003,.008,.054,aqua,light);
      cable([p(1.05),p(.975),upper([-.263,s*.174,.946]),upper([-.18,s*.204,.988]),upper([-.135,s*.174,1.08])],.019);
    }
    function powerPack(){
      box(upper,-.301,0,1.285,.15,.318,.29,dark,rubber);
      box(upper,-.448,0,1.283,.037,.231,.221,iron,metal);
      box(upper,-.477,0,1.304,.024,.193,.176,shell);
      box(upper,-.505,0,1.315,.013,.147,.113,dark);
      for(let i=0;i<6;i++)box(upper,-.524,0,1.25+i*.026,.009,.113,.006,steel,metal);
      box(upper,-.512,0,1.154,.014,.124,.014,orange);
      for(const s of [-1,1]){
        const y=s*.29;
        box(upper,-.33,y,1.305,.124,.066,.225,iron,metal);
        box(upper,-.424,y,1.346,.044,.062,.15,orange);
        box(upper,-.47,y,1.33,.012,.046,.119,dark);
        box(upper,-.486,y,1.317,.006,.012,.072,aqua,light);
        box(upper,-.31,s*.127,1.549,.106,.091,.071,iron);
        box(upper,-.424,s*.127,1.551,.018,.077,.044,copper);
        const path=[[-.45,.28,1.48],[-.39,.305,1.575],[-.28,.27,1.628],[-.185,.196,1.574]];
        cable(path.map(([x,y,z])=>upper([x,s*y,z])),.024);
        for(const z of [1.16,1.454])metalLine(upper([-.504,s*.159,z]),upper([-.518,s*.159,z]),.011);
        const a=upper([-.29,s*.19,1.05]),b=belt([-.154,s*.128,.929]);
        cable([a,plus(between(a,b,.56),[-.064,s*.02,-.054]),b],.027);
      }
      cable([[-.28,-.109,1.58],[-.28,-.093,1.666],[-.28,.093,1.666],[-.28,.109,1.58]].map(upper),.02,orange,paint);
      for(let i=0;i<4;i++)box(upper,-.258,0,.948+.048*i,.077,.095,.019,i===1?orange:steel,metal);
    }
    if(!tailored){
      for(const [z,r,tone] of [[1.504,.172,iron],[1.52,.165,copper],[1.531,.162,dark]]){
        tube(upper([.013,0,z]),upper([.013,0,z+.014]),r,r-.002,tone,metal,24);
      }
      for(const y of [-.125,-.108,.113]){
        box(upper,.251,y,1.414,.019,.005,.017,iron,metal);
        box(upper,.253,y,1.241,.019,.005,.012,copper,metal);
      }
      const lens=x=>upper([x,.061,1.335]);
      tube(lens(.303),lens(.318),.04,.04,black,rubber,20);
      body(lens(.318),[.016,.033,.033],marine,8.9,-1.55,1.55,Math.PI,16);
      tube(lens(.331),lens(.335),.013,.013,aqua,light,14);
      for(const y of [-.14,.108])for(const z of [1.263,1.39])
        metalLine(upper([.268,y,z]),upper([.276,y,z]),.006);
    }else if(stage<5){
      box(belt,.187,0,.967,.034,.078,.05,iron,metal);
      box(belt,.222,0,.967,.008,.05,.03,dark);
    }
    if(stage<=2){
      box(upper,-.192,0,1.27,.072,.206,.222,dark);
      pod(-1);pod(1);
    }else if(stage<5)powerPack();
    // Survey harness, belt fasteners and individual sample pouches.
    if(stage!==5)for(const s of [-1,1]){
      // Flat webbing over the collar and a return line to the waist.
      const harness=[[.151,.122,1.01],[.157,.146,1.079],[.177,.15,1.172],[.211,.145,1.26],
        [.224,.17,1.351],[.197,.185,1.423],[.154,.195,1.474],[.081,.19,1.521],
        [-.024,.188,1.532],[-.149,.182,1.495],[-.22,.15,1.413]];
      const strap=(x,y,z,d)=>upper([x-d*.39,s*(y+d),z]);
      skin(harness.map(p=>[-.028,.028].map(d=>world(strap(...p,d)))),dark,rubber,false);
      for(const d of [-.029,.029])cable(harness.map(p=>strap(...p,d)),.005,iron,rubber);
      for(const [x,y,z] of [[.161,.144,1.079],[.188,.15,1.18],[.21,.185,1.422]]){
        box(upper,x,s*y,z,.015,.039,.018,iron,metal);
        box(upper,x+.016,s*y,z,.003,.025,.009,black,rubber);
        box(upper,x+.021,s*y,z,.002,.02,.003,copper,metal);
      }
      cable([[.221,.135,1.275],[.226,.14,1.215],[.202,.137,1.159],
        [.146,.204,1.104],[-.039,.213,1.091],[-.202,.196,1.159]].map(([x,y,z])=>upper([x,s*y,z])),.015,black);
      if(stage===1||stage===3){
        cable([[.189,.01,1.013],[.193,.01,1.065],[.196,.01,1.12],[.21,.01,1.206],[.228,.01,1.254]].map(([x,y,z])=>upper([x,s*y,z])),.005,iron);
      }
      for(let j=-1;j<=1;j++){
        const z=.961+j*.023;
        box(belt,.071,s*.29,z,.053,.021,.009,iron,metal);
      }
      box(belt,.231,s*.054,.967,.006,.009,.034,stage===3?orange:steel,metal);
      box(upper,.17,s*.19,1.428,.02,.032,.024,steel,metal);
      box(upper,.193,s*.19,1.431,.005,.021,.009,black);
      box(upper,.188,s*.159,1.22,.025,.035,.028,iron,metal);
      box(upper,.215,s*.159,1.22,.008,.019,.014,orange);
      for(let i=0;i<3;i++)box(upper,.217,s*.159,1.254+.013*i,.006,.023,.003,copper);
      box(belt,.14,s*.17,.953,.042,.074,.052,dark,rubber);
      box(belt,.182,s*.17,.962,.008,.058,.024,iron);
      box(belt,.194,s*.17,.961,.005,.01,.015,copper);
      if(stage===2){
        box(upper,.186,s*.076,1.15,.045,.069,.062,dark,rubber);
        box(upper,.23,s*.076,1.176,.014,.065,.027,iron,rubber);
        box(upper,.245,s*.076,1.154,.008,.012,.023,orange);
      }
    }
    // Mineral shell fused into the backpack. The ribbing and C-shaped
    // scanner arms share shoulder anchors, staying clear of the helmet.
    if(stage>=4){
      const half=stage===4;
      for(const s of [-1,1]){
        const f=([x,y,z])=>upper([x,s*y,z]);
        const vane=([x,y,z])=>f(half?[x-.072,.143+y*.55,1.374+(z-1.35)*.48]:[x,y,1.35+(z-1.35)*.91]);
        plate(vane,[
          [-.19,.2,1.354,.029,.012,0,-.02,.01,0],
          [-.206,.317,1.51,.039,.027,.016,-.033,.01,0],
          [-.191,.388,1.675,.042,.037,.01,-.034,.02,0],
          [-.152,.38,1.82,.061,.057,-.035,-.033,.019,0],
          [-.104,.324,1.916,.048,.045,-.043,-.023,.015,0],
          [-.054,.244,1.982,.027,.023,-.026,-.016,.007,0],
          [-.021,.162,2.026,.003,.003,-.001,-.003,0,0]
        ],pearl,nacre,gold,true);
        if(!half){
          plate(f,[[-.141,.213,1.521,.022,.015,0,-.007,0,0],
            [-.225,.15,1.457,.044,.103,.033,-.087,0,0],
            [-.243,.11,1.353,.031,.102,.048,-.084,0,0],
            [-.21,.088,1.211,.028,.064,.038,-.067,0,0],
            [-.185,.016,.986,0,.008,.012,-.023,0,0]],pearl,nacre,copper,true);
          for(let i=0;i<5;i++){
            const z=1.29-i*.066;
            metalLine(f([-.273,.012,z-.042]),f([-.244,.091,z+.014]),.016,copper);
          }
        }
        if(!half||s<0){
          plate(f,[[.074,.215,1.51,.022,.008,.01,.01,.01,0],
            [.174,.207,1.428,.051,-.021,-.011,.033,.034,0],
            [.195,.175,1.319,.037,-.056,.02,.041,.045,0],
            [.209,.112,1.207,.016,-.053,.036,.032,.026,0],
            [.198,.016,1.126,.007,-.008,.003,.003,.006,0]],pearl,nacre,gold,true);
          if(half)for(let j=0;j<2;j++){
            const h=j*.085;
            plate(f,[[.11,.196,1.211-h,.005,0,.009,.01,.012,0],
              [.148,.158,1.126-h,.02,-.009,.058,.038,.03,0],
              [.176,.074,1.059-h,.006,-.008,.052,.038,.014,0],
              [.187,-.057,.976-h,.003,0,.004,.012,0,0]],pearl,nacre,copper,true);
          }
        }
      }
      if(!half){
        // Continuous blade from the right ribs across the hips. The bottom
        // follows the pelvis as the chest rotates in the opposite direction.
        const wrap=p=>between(belt(p),upper(p),Math.min(1,Math.max(0,(p[2]-.88)/.32)));
        for(const i of [0,1]){
          const dz=.078*i;
          plate(wrap,[
            [.122,-.193,1.28-dz,-.013,-.009,-.009,.015,0,0],
            [.19,-.148,1.178-dz,.019,.002,.034,.047,-.011,0],
            [.206,-.035,1.093-dz,.01,.014,.047,.051,0,0],
            [.191,.107,1.017-dz,.012,.016,.054,.047,.015,0],
            [.149,.204,.924-dz,.006,.029,.049,.031,.028,0],
            [.112,.249,.816-dz,0,.007,.009,.004,.007,0]
          ],pearl,nacre,gold,i===0);
        }
        const p=x=>upper([x,0,1.38]);
        for(const [a,b,r,c] of [[-.209,-.299,.13,iron],[-.299,-.326,.113,copper],[-.326,-.341,.097,black],[-.341,-.355,.083,gold]])
          tube(p(a),p(b),r,r*.99,c,metal,24);
        body(p(-.352),[.036,.074,.074],marine,8.9,-1.55,1.55,Math.PI,18);
        body(p(-.384),[.01,.036,.036],aqua,light);
      }
    }
    for(const {sign:s,leg,arm,boot} of rig){
      const fused=stage===5||stage===4&&s<0;
      const exo=stage>=3&&!fused;
      // All component coordinates are expressed relative to their own bone:
      // x forward, y outboard, z distance along the bone in metres.
      const map=(bone,len)=>([x,y,z])=>bone([x,-s*y,z/len]);
      const thigh=map(leg.upper,.423),shin=map(leg.lower,.423);
      const shoulder=map(arm.upper,.295),forearm=map(arm.lower,.255);
      const pad=map(leg.pad,1);
      if(fused){
        plate(pad,[[.077,0,-.117,0,.008,0,.018,.01,0],
          [.105,.013,-.047,0,.081,.039,.04,.012,0],
          [.106,.006,.029,0,.078,.024,.035,.009,0],
          [.08,-.025,.137,0,.006,.001,.018,.01,0]],pearl,nacre,gold,true);
      }else{
        // Curved, nested knee cups with an exposed padded border.
        const cup=(x,w,h,tone,mat)=>plate(pad,[
          [x+.012,0,-h,0,w*.61,0,.017,0,0],[x,0,-h*.74,0,w*.93,0,.045,0,0],
          [x,0,-.012,0,w,0,.055,0,0],[x,0,h*.73,0,w*.88,0,.041,0,0],
          [x+.015,0,h,0,w*.56,0,.018,0,0]],tone,mat,null);
        cup(.076,.1,.103,dark,rubber);
        cup(.085,.086,.083,stage===1?iron:stage===2?orange:shell,paint);
        for(const y of [-.062,.062])for(const z of [-.044,.044])
          metalLine(pad([.105,y,z]),pad([.115,y,z]),.006,black);
        box(pad,.133,0,.035,.006,.043,.006,stage===2?dark:copper);
        const pocket=([x,y,z])=>thigh([.82*x-.57*y,.57*x+.82*y,z]);
        const cloth=[184,158,131];
        box(pocket,.118,0,.181,.024,.082,.086,exo?dark:cloth,8);
        box(pocket,.142,0,.129,.01,.085,.025,exo?iron:shell,8);
        for(const y of [-.069,.069]){
          cable([.12,.154,.208,.258].map(z=>pocket([.144,y,z])),.003,exo?iron:shell,8);
          metalLine(pocket([.151,y,.132]),pocket([.156,y,.132]),.005,dark);
        }
        box(pocket,.153,.008,.133,.004,.036,.009,s===1?dark:orange);
        const webbing=[belt([.156,s*.139,.94]),thigh([.122,.036,.046]),thigh([.123,.057,.108])];
        for(const dy of [-.014,0,.014])cable(webbing.map(pt=>plus(pt,[0,dy,0])),.009,dark);
        box(thigh,.128,.052,.068,.005,.029,.009,steel,metal);
      }
      // Last, rubber welt, toe guard, ankle gusset and paired eyelets.
      const hide=[68,58,51],welt=[127,95,67];
      if(!tailored){
        const last=[
          [-.114,-.093,.217,.083,black],[-.097,-.102,.23,.098,dark],
          [-.075,-.101,.231,.099,welt],[-.066,-.1,.227,.098,black],
          [-.05,-.098,.223,.097,exo?orange:iron],[-.023,-.094,.217,.094,exo?orange:hide],
          [-.006,-.092,.2,.091,hide],[.006,-.091,.162,.087,hide],
          [.045,-.089,.105,.084,dark],[.08,-.09,.085,.085,welt],
          [.092,-.086,.081,.083,black],[.117,-.079,.078,.079,black]
        ];
        const rows=last.map(([z,heel,toe,width])=>Array.from({length:20},(_,i)=>{
          const a=i*Math.PI/10,u=Math.cos(a),v=Math.sin(a);
          const x=(heel+toe+(toe-heel)*u*(1+.28*v*v))*.5;
          return world(boot([x,width*v*(1+.35*u*u+.07*u),z+Math.max(x-.164,0)*.24]));
        }));
        for(let i=1;i<rows.length;i++)skin([rows[i-1],rows[i]],last[i-1][4],i===5?paint:rubber);
        list.push({p:rows[0].slice().reverse(),color:black,mat:rubber});
        for(const side of [-1,1]){
          for(const x of [-.055,.002,.066,.118,.166])
            box(boot,x,side*.087,-.095,.018,.011,.017,black,rubber);
          for(let i=0;i<4;i++){
            const x=.089+i*.02,z=.079-.021*i;
            const eye=boot([x-.007,side*.052,z-.005]);
            metalLine(eye,plus(eye,[.01,0,.007]),.007,copper);
            cable([eye,boot([x+.014,0,z]),boot([x+.012,-side*.049,z-.019])],.005,welt,8);
          }
        }
      }
      if(exo){
        for(const f of [thigh,shin]){
          box(f,0,.134,.196,.052,.029,.183,iron,metal);
          box(f,.006,.162,.189,.033,.01,.14,shell);
          metalLine(f([-.069,.138,.045]),f([-.069,.138,.341]),.019,dark);
          metalLine(f([-.069,.138,.235]),f([-.069,.138,.362]),.013,steel);
          box(f,-.056,.147,.174,.028,.018,.032,orange);
        }
        boss(thigh,0,.127,.035,1,.077);
        boss(shin,0,.101,.001,1,.098);
        boss(shin,0,.103,.363,1,.056);
        // Rolled shoulder shell wraps the deltoid and clears the elbow.
        for(const [offset,tone] of [[0,dark],[.014,orange]]){
          const arch=[];
          for(const [z,r] of [[-.109,.04],[-.084,.089],[-.044,.124],[.004,.14],[.055,.146],[.088,.15]]){
            const radius=r+offset;
            arch.push(Array.from({length:15},(_,i)=>{
              const a=-.31+i*.27;
              return shoulder([radius*Math.cos(a),radius*Math.sin(a),z-.022*Math.cos(a)-offset]);
            }));
          }
          skin(arch.map(row=>row.map(world)),tone,paint,false);
          cable(arch.at(-1),.006,iron,metal);
        }
        for(const z of [-.022,.03])for(const a of [.24,2.87])
          metalLine(shoulder([.138*Math.cos(a),.138*Math.sin(a),z]),shoulder([.161*Math.cos(a),.161*Math.sin(a),z]),.007,black);
        const strut=upper([-.181,s*.244,1.458]),epaulet=shoulder([0,.097,-.069]);
        const saddle=plus(between(strut,epaulet,.5),[0,0,.042]);
        cable([strut,saddle,epaulet],.029,dark);
        metalLine(strut,saddle,.022,copper);
        for(let i=0;i<5;i++)box(upper,-.315,s*.356,1.188+.035*i,.062,.008,.009,black);
        box(upper,-.29,s*.364,1.443,.036,.012,.023,shell);
        metalLine(shoulder([0,.125,.106]),shoulder([0,.11,.289]),.021,steel);
        boss(shoulder,0,.081,.283,1,.055);
        box(forearm,.008,.094,.129,.071,.041,.089,iron);
        box(forearm,.008,.13,.119,.062,.016,.057,orange);
        box(forearm,.007,.147,.112,.034,.007,.041,dark);
        box(forearm,.007,.156,.113,.01,.003,.027,aqua,light);
      }
      if(stage>=2&&!fused){
        for(const [f,r,d] of [[shin,.12,.32],[forearm,.098,.208]]){
          plate(f,[[r*.78,0,.042,0,r*.56,0,.022,0,0],
            [r*.68,0,.088,0,r,.008,.07,0,0],
            [r*.72,0,d*.8,0,r*.82,.013,.049,0,0],
            [r*.72,0,d,0,r*.58,.004,.034,0,0]],shell,paint,iron);
          for(const z of [.079,d*.77])metalLine(f([r*.99,0,z]),f([r*1.3,0,z]),.009,iron);
        }
      }
      if(fused){
        // Spiralling overlapping plates, swept over the curved textile layer.
        function spiral(f,r,d,phase){
          const path=[],bead=[];
          for(let j=0;j<=14;j++){
            const t=j/14,a=phase+1.97*(t-.5),x=Math.cos(a),y=Math.sin(a);
            const w=r*(.025+.71*Math.sin(Math.PI*t)**.83),z=d*t;
            const radius=r*(.91+.126*Math.sin(Math.PI*t)-.13*t);
            const foot=radius-.32*w;
            path.push([x*foot,y*foot,z,-y*w,x*w,-w*.39,x*w*.51,y*w*.51,0]);
            bead.push(f([x*foot+y*w,y*foot-x*w,z+w*.39]));
          }
          plate(f,path,pearl,nacre,gold,true);
          cable(bead,.0025,steel,metal);
        }
        for(const [f,r,d] of [[thigh,.132,.429],[shin,.115,.427],[forearm,.097,.25],[shoulder,.108,.297]]){
          for(let i=0;i<4;i++)spiral(f,r,d,.4+i*Math.PI/2);
        }
        plate(shoulder,[[0,.04,-.112,.025,0,.006,0,.057,-.018],
          [0,.102,-.068,.128,0,0,0,.069,-.024],
          [-.023,.14,.014,.152,.006,0,0,.05,-.018],
          [-.075,.164,.063,.123,.009,0,0,.035,0],
          [-.181,.185,.117,.009,.004,0,0,.006,0]],pearl,nacre,gold,true);
        boss(forearm,0,.103,.172,1,.038);
      }
      if(!fused){
        for(const [f,z,h,r,c] of [[shoulder,.175,.019,.095,dark],[forearm,.174,.018,.08,iron],
          [forearm,.202,.013,.082,orange],[shin,.31,.017,.098,dark],[shin,.341,.009,.091,welt]]){
          tube(f([0,0,z]),f([0,0,z+h]),r,r-.003,c,rubber,16);
        }
        box(shoulder,.013,.095,.183,.036,.011,.022,iron,metal);
        box(shoulder,.013,.106,.183,.021,.003,.012,copper,metal);
        // Double-stitched gaiter seams and small adjusters on the shin guards.
        if(stage>=2){
          for(const side of [-1,1]){
            cable([[.093,.063,.067],[.112,.069,.112],[.095,.065,.238],[.094,.056,.3]]
              .map(([x,y,z])=>shin([x,y*side,z])),.004,steel,metal);
            for(const z of [.123,.254]){
              const x=z<.2?.136:.122;
              metalLine(shin([x-.018,side*.049,z]),shin([x+.002,side*.049,z]),.007,dark);
            }
          }
          box(shin,.151,0,.112,.006,.029,.006,copper,metal);
        }
      }
      const y=fused?.186:exo?.159:.106;
      // Retain the three expedition bars even after the alien retrofit.
      box(shoulder,.008,y,.002,.054,.008,.037,orange);
      for(let j=-1;j<=1;j++)metalLine(shoulder([j*.023-.009,y+.011,.022]),shoulder([j*.023+.009,y+.011,-.018]),.005,white);
    }
  }
  return {names,notes,wear,draw,get stage(){return current}};
})();
