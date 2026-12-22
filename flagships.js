// Authored in ship space (+X bow, +Y port, +Z dorsal), 100 units per collision radius.
// A joint is a rigid transform of real closed surfaces. All cameras share its pose.
const FlagshipModels=(()=>{
  const tau=Math.PI*2,ink=[20,24,33],iron=[57,65,78],steel=[119,130,144],
    bone=[216,202,175],gold=[192,137,72],red=[166,49,33],wine=[94,34,30],
    silver=[184,190,207],ice=[133,201,255],amber=[255,152,48],violet=[188,110,255];
  const light=col=>col===ice||col===amber||col===violet;
  const polar=(a,d)=>[Math.cos(a)*d,Math.sin(a)*d];
  const models=new Map();
  const atlases=new Map();
  // The reference sheets supply only UV samples on raised, articulated hull
  // surfaces. No background or image planes are in the scene.
  function preload(design){
    if(typeof Image==='undefined')return Promise.resolve();
    return Promise.all(['A-crescent','B-citadel','C-occultation'].map(file=>{
      const id=file[0];
      if(design&&id!==design)return;
      if(atlases.has(id))return atlases.get(id).ready;
      const sheet={};atlases.set(id,sheet);
      sheet.ready=new Promise(resolve=>{
        const img=new Image();
        img.onload=()=>{
          const canvas=document.createElement('canvas');
          canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
          const ctx=canvas.getContext('2d');
          ctx.drawImage(img,0,0);
          try{
            sheet.data=ctx.getImageData(0,0,canvas.width,canvas.height).data;
            sheet.image=img;
            // Rebuild provisional hangar previews only; the joints stay intact.
            for(const p of models.get(id)||[])p.bake=null;
          }catch(error){if(error.name!=='SecurityError')throw error}
          resolve();
        };
        img.onerror=()=>resolve();
        img.src='assets/flagships/'+file+'.png';
      });
      return sheet.ready;
    }));
  }

  function model(id){
    if(models.has(id))return models.get(id);
    const parts=[];
    let m;
    function part(name,joint=()=>[0,0,0]){
      m=[];parts.push({name,joint,mesh:m});
    }
    function bridge(a,b,color,flip=false){
      for(let i=0;i<a.length;i++){
        const j=(i+1)%a.length;
        const face=[a[i],a[j],b[j],b[i]];
        m.push([flip?face.reverse():face,typeof color==='function'?color(i):color]);
      }
    }
    // Cross sections are defined by longitudinal position, inner/outer
    // edges, deck height and thickness. Bevels create an actual plate lip.
    function loft(rows,col,s=1){
      // Interpolate the curved ceramic sections, preserving the final tip.
      if(id!=='B'&&rows.length>=4){
        const smooth=[];
        for(let i=0;i<rows.length-1;i++){
          const a=rows[Math.max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[Math.min(rows.length-1,i+2)];
          for(let k=0;k<4;k++){
            const t=k/4;
            const row=b.map((v,j)=>{
              const slope=c[j]-v;
              const u=j?(c[j]-a[j])*.5:slope,w=j?(d[j]-v)*.5:slope;
              return v+t*(u+t*(3*slope-2*u-w+t*(u+w-2*slope)));
            });
            row[2]=Math.max(row[1]+.25,row[2]);row[4]=Math.max(.25,row[4]);
            smooth.push(row);
          }
        }
        rows=[...smooth,rows.at(-1)];
      }
      let prev;
      for(const [x,l,r,z,h] of rows){
        const ring=[[1,-.54],[1,.48],[.92,.83],[.67,.99],[.1,1.06],[-.71,1],[-.94,.82],[-1,.42],[-1,-.54],[-.79,-1],[.76,-1]]
          .map(([v,w])=>[x,s*((l+r)/2+v*(r-l)/2),z+w*h]);
        if(prev)bridge(prev,ring,col,s<0);
        else m.push([s>0?ring.slice().reverse():ring,col]);
        prev=ring;
      }
      m.push([s<0?prev.slice().reverse():prev,col]);
    }
    function block(x,y,z,l,w,h,col,a=0){
      const u=Math.cos(a),v=Math.sin(a);
      function slice(d){
        return [[1,-1],[1,1],[-1,1],[-1,-1]].map(([i,j])=>
          [x+d*u-i*w*v/2,y+d*v+i*w*u/2,z+j*h/2]);
      }
      const left=slice(-l/2),right=slice(l/2);
      bridge(left,right,col);m.push([left.reverse(),col],[right,col]);
    }
    function rail(x,y,X,Y,z,w,col,h=w){
      block((x+X)/2,(y+Y)/2,z,Math.hypot(X-x,Y-y),w,h,col,Math.atan2(Y-y,X-x));
    }
    function arc(x,y,z,r,R,h,col,from=0,to=tau,steps=48){
      let prev;
      for(let k=0;k<=steps;k++){
        const a=from+(to-from)*k/steps;
        const ring=[[R,0],[R,h*.62],[R-(R-r)*.14,h],[r+(R-r)*.1,h],[r,h*.67],[r,0]]
          .map(([d,t])=>[x+Math.cos(a)*d,y+Math.sin(a)*d,z+t]);
        if(prev)bridge(prev,ring,col,true);
        else m.push([ring.slice(),col]);
        prev=ring;
      }
      m.push([prev.reverse(),col]);
    }
    function lens(x,y,z,r,col){
      arc(x,y,z,.1,r,2,ink);
      arc(x,y,z+2,.75*r,r,2,gold);
      arc(x,y,z+2,.1,.65*r,3,col);
    }
    function drive(x,y,w){
      loft([[x,y-w*.76,y+w*.76,0,6],[x+6,y-w,y+w,0,12],[x+19,y-w,y+w,0,13],[x+37,y-w*.78,y+w*.78,1,9]],iron);
      block(x+10,y,13,18,w*1.44,2,ink);
      for(let j=0;j<6;j++)block(x+3+j*2.7,y,14.4,1.05,w*1.24,1,amber);
      for(const t of [-1,1])block(x+13,y+t*w*.82,11,19,1.4,3,steel);
      block(x-1,y,0,2,w*1.2,8,amber);
    }
    // Each cross-section is measured in the concept atlas. The upper and
    // lower decks share an outline but have different thickness and finish.
    // Map only the deck, with separate UVs for each independently moving plate.
    // A second shell follows each moving plate. A recessed service deck lies
    // between the two lips. All dimensions here are in local hull units.
    function skirt(ref,rows,s,top,depth,metal){
      const [cx,cy,scale]=ref;
      const trim=id==='A'?gold:id==='B'?red:silver;
      const lamp=id==='C'?ice:amber;
      // edge fraction, distance below deck, material on the following band
      const profile=[[.02,0,trim],[0,.08,metal],[.013,.19,ink],[.064,.24,iron],
        [.064,.49,ink],[.012,.54,trim],[.005,.60,metal],[.05,.73,steel],
        [.14,.87,metal],[.35,.98,metal],[.55,1,metal],[.81,.94,metal],
        [.93,.79,trim],[.97,.64,iron],[.985,.32,ink],[.965,0,iron]];
      let prev;
      for(const [index,[py,l,r]] of rows.entries()){
        const x=(py-cy)/scale,w=(r-l)/scale;
        const h=Math.min(depth,5+w*1.08);
        const p=profile.map(([f,t])=>[x,(r/scale-f*w)*s,top-t*h]);
        const uv=profile.map(([f])=>[(cx-(r-(r-l)*f)*s)/1672,py/941]);
        if(prev){
          for(let i=0;i<profile.length;i++){
            const j=(i+1)%profile.length;
            const face=[prev.p[i],prev.p[j],p[j],p[i]];
            const tex=i===3?machinery(index):i>=6&&i<=12?[prev.uv[i],prev.uv[j],uv[j],uv[i]]:null;
            if(s>0){face.reverse();tex?.reverse()}
            m.push([face,profile[i][2],tex]);
          }
          const a=prev.p[3],b=p[3],d=Math.hypot(b[0]-a[0],b[1]-a[1]);
          if(d>3&&h>10){
            const pt=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
            const z=(a[2]+b[2]+p[4][2]+prev.p[4][2])*.25;
            const count=Math.max(1,Math.floor(d/4));
            for(let k=0;k<count;k++){
              const f=k/count;
              if((k+index)%5===1)continue;
              rail(...pt(f+.16/count),...pt(f+.67/count),z,.84,lamp,.58);
            }
            if(index%2===0)block(...pt(.02),z,h*.063,1.7,h*.32,trim,Math.atan2(b[1]-a[1],b[0]-a[0]));
          }
        }else m.push([s<0?p.slice().reverse():p.slice(),iron]);
        prev={p,uv};
      }
      m.push([s<0?prev.p.slice():prev.p.slice().reverse(),iron]);
    }
    // Thin strips of dark machinery from each ship's own panel sheet.
    function machinery(i){
      const [x,y]=id==='A'?[287,369]:id==='B'?[1178,157]:[378,117];
      const u=x+(i%3)*13,v=y+(i%7)*8;
      return [[u,v],[u+19,v],[u+19,v+46],[u,v+46]].map(([a,b])=>[a/1672,b/941]);
    }
    function collar(x,y,z,r,accent,n){
      arc(x,y,z,r*.64,r,5,ink,0,tau,n*3);
      arc(x,y,z-1,r*.89,r*.97,3,steel,0,tau,n*3);
      arc(x,y,z-2,r*.61,r*.69,3,accent,0,tau,n*3);
      for(let j=0;j<n;j++){
        const a=tau*j/n,b=a+tau/n*.8;
        arc(x,y,z-2.6,r*.71,r*.86,4,j%3?iron:gold,a,b,3);
        if(j%2===0)arc(x,y,z-3,r*.74,r*.78,1,accent,a,b,3);
      }
    }
    // Cylindrical aft bells with a recessed hot throat and longitudinal ribs.
    function bell(x,y,w){
      let prev;
      for(const [dx,d,col] of [[3,1,iron],[-2,.92,steel],[-3,.85,ink],[-6,.82,iron],
        [-7,.9,steel],[-8,.9,ink],[-8,.7,gold],[-6,.65,amber],[-5,.57,ink],[-5,.04,amber]]){
        const p=Array.from({length:24},(_,k)=>[x+dx,y+w*d*Math.cos(tau*k/24),w*d*Math.sin(tau*k/24)]);
        if(prev)bridge(prev,p,col,true);
        prev=p;
      }
      for(let j=0;j<12;j++){
        const a=tau*j/12;
        block(x+4,y+w*.92*Math.cos(a),w*.92*Math.sin(a),15,1.4,1.4,steel);
      }
    }
    function underside(name,ref,coords,s,base,colour){
      const depth=name.startsWith('talon')?23:name.startsWith('radiator')?39:
        name.startsWith('keel')?41:name==='mantle'?24:name.startsWith('petal')?33:
        name.startsWith('vane')?21:name.startsWith('iris')?36:0;
      if(depth)skirt(ref,coords,s,base-1,depth,colour);
    }
    function ventral(build){
      const first=m.length;
      build();
      for(let i=first;i<m.length;i++)m[i][3]=true;
    }
    function panel(ref,coords,side,base,h,colour){
      ventral(()=>underside(parts.at(-1).name,ref,coords,side,base,colour));
      const [cx,cy,scale]=ref;
      let prev;
      const rim=[0,.026,.095,.28,.5,.72,.905,.974,1];
      for(const [py,l,r,lift=0] of coords){
        const points=[],uv=[];
        const width=(r-l)/scale;
        for(const f of rim){
          const d=l+f*(r-l),crown=Math.sqrt(Math.max(0,1-(2*f-1)**2));
          const z=base+lift+Math.min(h,width*.44)*crown;
          points.push([(py-cy)/scale,d*side/scale,z]);
          uv.push([(cx-d*side)/1672,py/941]);
        }
        points.push([(py-cy)/scale,side*r/scale,base+lift-5],[(py-cy)/scale,side*l/scale,base+lift-5]);
        if(prev){
          for(let i=0;i<points.length;i++){
            const j=(i+1)%points.length;
            const p=[prev.points[i],points[i],points[j],prev.points[j]];
            const tex=i<rim.length-1?[prev.uv[i],uv[i],uv[j],prev.uv[j]]:null;
            if(side<0){p.reverse();tex?.reverse()}
            m.push([p,tex?colour:iron,tex]);
          }
        }else m.push([side>0?points.slice():points.slice().reverse(),iron]);
        prev={points,uv};
      }
      m.push([side>0?prev.points.slice().reverse():prev.points.slice(),iron]);
    }
    function rotor(ref,r1,r2,z,h,start,end,steps,colour,offset=0){
      const [cx,cy,scale]=ref;
      let prev;
      for(let i=0;i<=steps;i++){
        const a=start+(end-start)*i/steps;
        const rings=[[r1,0],[r1+.1*(r2-r1),h*.6],[r1+.38*(r2-r1),h],[r1+.84*(r2-r1),h*.85],[r2,0],[r2,-5],[r1,-5]];
        const p=rings.map(([d,b])=>[offset+Math.cos(a)*d,Math.sin(a)*d,z+b]);
        const uv=rings.map(([d])=>[(cx-Math.sin(a)*d*scale)/1672,(cy+Math.cos(a)*d*scale)/941]);
        if(prev)for(let j=0;j<rings.length;j++){
          const k=(j+1)%rings.length;
          const face=[prev.p[j],prev.p[k],p[k],p[j]];
          m.push([face,j<4?colour:ink,j<4?[prev.uv[j],prev.uv[k],uv[k],uv[j]]:null]);
        }
        else m.push([p.slice().reverse(),iron]);
        prev={p,uv};
      }
      m.push([prev.p,iron]);
    }
    function lowerRing(ref,r1,r2,z,h,start,end,steps,colour,offset=0){
      // Mirror the radial cross-section, including its normals and UV order.
      const first=m.length;
      rotor(ref,r1,r2,z,h,start,end,steps,colour,offset);
      const visited=new Set();
      for(let i=first;i<m.length;i++){
        const [face,,uv]=m[i];
        for(const v of face)if(!visited.has(v)){visited.add(v);v[2]=2*z-v[2]}
        face.reverse();uv?.reverse();
      }
    }
    function nozzle(x,y,w){
      drive(x,y,w);
      bell(x,y,w);
    }
    if(id==='A'){
      const ref=[417,355,3.32],hub=[1253,342,3.32];
      part('mantle');
      ventral(()=>{
        const ref=[1253,342,3.32];
        lowerRing(ref,1,30,-19,3,0,tau,60,iron,-4);
        collar(-4,0,-23,26,amber,16);
        arc(-4,0,-24,5,11,3,gold);
        arc(-4,0,-25,.12,6,4,amber);
        for(const s of [-1,1]){
          rail(-62,s*24,-21,s*11,-15,6,iron,6);
          rail(-58,s*24,-21,s*11,-18,1.1,gold,1.3);
          for(let j=0;j<7;j++){
            const x=-40+j*6,y=(29+j*4)*s;
            rail(x,y,x+7,y+10*s,-15,3.7,ink,4);
            rail(x,y,x+7,y+10*s,-17,1.1,j%3?steel:amber,1);
          }
        }
      });
      for(const s of [-1,1]){
        nozzle(-79,26*s,11);
        loft([[-64,6,22,0,6],[-56,4,45,0,8],[-39,5,72,0,10],[-7,4,93,0,11],
          [7,9,98,0,11],[18,45,99,0,10],[36,87,98,0,6],[44,92,95,0,3]],iron,s);
        panel(ref,[[91,78,97],[103,66,110],[126,59,124],[158,54,130],[183,56,121],[201,60,98]],s,13,5,iron);
        panel(ref,[[179,38,102],[221,10,137],[257,6,198],[325,12,309],[368,3,328],
          [398,2,308],[418,9,123],[449,23,54],[487,17,25]],s,8,4,iron);
        for(const x of [-23,9]){
          rail(x,15*s,x+7,71*s,16,7,ink);rail(x,16*s,x+7,71*s,20,3,gold);
          lens(x+4,39*s,18,4,steel);
        }
      }
      loft([[-80,-3,3,0,3],[-63,-9,9,0,11],[-21,-13,13,0,15],[16,-15,15,0,13],[49,-1,1,0,3]],ink);
      for(const s of [-1,1])panel(ref,[[85,12,18],[126,7,24],[161,0,30],[205,0,34],[254,0,27],[285,0,17]],s,17,6,steel);
      rotor(hub,2,36,16,5,0,tau,72,iron,-4);
      rotor(hub,10,23,22,4,0,tau,48,gold,-4);
      lens(-4,0,22,9,amber);
      for(const s of [-1,1]){
        part('talon'+s,t=>[-3*t,s*12*t,-s*t*.09]);
        panel(ref,[[158,127,130],[171,105,153],[192,111,186],[220,132,224],[253,163,257],
          [288,188,289],[323,199,311],[351,189,325],[375,161,336],[394,133,342],
          [413,116,345],[424,185,348],[439,225,349],[458,253,349],[478,271,348],
          [503,285,346],[535,295,341],[565,296,335],[596,291,326],[626,283,312],
          [650,275,296],[676,265,270]],s,12,9,bone);
        part('outer shield'+s,t=>[-7*t,s*8*t,-s*.19*t]);
        panel(ref,[[166,35,49],[176,36,94],[192,43,129],[214,60,166],[238,77,182],
          [266,118,197],[295,140,184],[322,160,175]],s,19,7,bone);
        part('iris'+s,t=>[t*14,s*t*30,s*t*.29]);
        panel(ref,[[222,26,29],[240,20,47],[265,19,73],[289,30,87],[313,44,107],
          [335,53,136],[358,52,163],[380,46,177],[391,40,145],[403,30,109],
          [422,18,83],[445,17,54],[470,20,25]],s,24,6,bone);
      }
    }else if(id==='B'){
      const ref=[410,387,3.21],spine=[1255,385,3.21];
      part('spine');
      ventral(()=>{
        loft([[-99,-11,11,-5,6],[-68,-21,21,-12,11],[-4,-18,18,-16,14],
          [46,-12,12,-13,11],[99,-2,2,-3,4]],wine);
        for(const s of [-1,1]){
          for(let j=0;j<10;j++){
            const x=-70+j*13,z=-29+.11*Math.abs(x);
            block(x,s*8,z,11,11,4,iron);
            block(x,s*14,z+1,10,2.4,6,steel);
            block(x,s*15,z+1,7,1.4,2,ink);
            block(x,s*8,z-2,1.2,9,1,steel);
            block(x,s*4,z-2,9,1.3,1,amber);
            block(x,s*11,z-2,7,3,1.6,j%3?steel:red);
          }
          rail(-89,s*47,-18,s*38,-12,8,ink,9);
          rail(-89,s*47,-18,s*38,-17,2,steel,2);
        }
      });
      loft([[-105,-39,39,0,7],[-87,-67,67,0,12],[-50,-59,59,0,14],[4,-39,39,0,16],
        [47,-23,23,0,13],[95,-6,6,0,6],[121,-1,1,0,1]],ink);
      for(const s of [-1,1]){
        nozzle(-103,s*31,13);nozzle(-96,s*56,8);
        panel(spine,[[42,0,13],[83,0,76],[143,0,82],[210,0,74],[293,0,64],[426,0,51],[536,0,44],[659,0,25],[766,0,2]],s,12,6,wine);
        panel(ref,[[30,68,91],[41,56,119],[59,52,154],[86,53,188],[117,46,207],[151,52,203]],s,15,6,iron);
      }
      for(const s of [-1,1]){
        part('keel'+s,t=>[0,s*17*t,-s*.035*t]);
        loft([[-103,4,18,6,8],[-79,3,31,9,11],[-23,2,34,10,10],[53,2,16,8,9],[118,1,2,2,2]],iron,s);
        panel(ref,[[18,23,32],[39,8,57],[75,0,101],[127,0,113],[201,2,111],
          [292,2,120],[381,2,116],[468,1,96],[519,1,83],[578,0,67],[651,0,46],
          [705,0,29],[774,0,2]],s,20,6,iron);
        for(let j=0;j<2;j++){
          const x=-80+j*61,y=50-j*12;
          part('piston'+j+':'+s,t=>[0,s*t*18,0]);
          for(const n of [0,21]){
            ventral(()=>{
              rail(x+n,3*s,x+n+7,s*(y+8),-6,9,iron,11);
              rail(x+n,3*s,x+n+7,s*(y+8),-12,4,steel,2);
            });
            rail(x+n,15*s,x+n+7,s*(y+10),20,6,steel);
            rail(x+n,15*s,x+n+7,s*(y+10),23,3,ink);
            lens(x+n+5,y*s,21,4,gold);
          }
          part('radiator'+j+':'+s,t=>[t*(j?4:-2),s*t*(31+j*2),s*t*(j?.14:-.12)]);
          for(let k=0;k<9;k++){
            block(x+5+k*5,s*(y-22),18,4,15,5,ink);
            block(x+5+k*5,s*(y-22),21,1.7,13,1,amber);
          }
          panel(ref,j?[[283,108,148],[305,82,158],[340,67,175],[374,59,170],[436,52,148],
            [490,48,129],[538,53,105],[589,54,71],[618,50,55]]:
            [[70,155,194],[84,129,217],[114,102,251],[155,84,265],[201,76,270],
            [234,71,231],[246,70,187],[273,68,162],[295,78,153],[312,91,133]],s,25,5,red);
        }
      }
    }else{
      const ref=[413,356,3.02];
      part('observatory');
      ventral(()=>{
        lowerRing(ref,33,78,-12,2,0,tau,96,iron);
        collar(0,0,-16,54,violet,24);
        arc(0,0,-18,33,34,8,violet,0,tau,96);
        for(let j=0;j<12;j++){
          const a=j*tau/12;
          arc(0,0,-16,55,58,3,steel,a,a+.44,7);
          arc(0,0,-17,56,57,2,ice,a,a+.28,6);
        }
        for(let i=0;i<30;i++){
          const a=i*tau/30,b=a+tau/35;
          arc(0,0,-11,68,74,18,iron,a,b,3);
          arc(0,0,-4,74,75,1.35,i%3?ice:violet,a,b,3);
        }
      });
      arc(0,0,-9,34,71,11,ink,0,tau,96);
      rotor(ref,33,72,3,6,0,tau,108,iron);
      rotor(ref,34,42,9,2,0,tau,90,steel);
      for(let k=0;k<3;k++){
        const a=tau*k/3;
        part('guide'+k,()=>[0,0,a]);
        loft([[32,-5,5,7,4],[52,-10,10,8,6],[86,-8,8,7,5],[103,-1,1,4,2]],iron);
        // A separate swept shell nests under the collar and slides past it.
        // Its source sector is centred at 120 degrees on the deployed sheet.
        part('vane'+k,t=>[...polar(a,42*t-34),a-tau/3]);
        panel([1244,350,3.02],[[18,107,110],[43,133,164],[73,157,209],
          [109,171,247],[145,172,279],[178,161,301],[217,137,320],
          [249,163,334],[271,195,341],[289,246,347],[302,272,351],
          [319,296,354],[348,321,357],[373,338,357],[407,350,355],[424,353,354]],1,10,5,silver);
        part('petal'+k,t=>[...polar(a,12*t),a+.055*t]);
        rotor(ref,56,93,16,6,-1.037,1.037,42,silver);
        ventral(()=>{
          arc(0,0,-10,60,90,26,ink,-1.037,1.037,42);
          lowerRing(ref,55,93,-11,3,-1.037,1.037,42,silver);
          for(let j=0;j<16;j++){
            const a=-1.036+j*.1295,b=a+.116;
            arc(0,0,-9,88,92,7,silver,a,b,3);
            arc(0,0,6,88,93,8,steel,a,b,3);
            arc(0,0,0,90,91,2,j%4?ice:violet,a,b-.012,3);
            arc(0,0,-16,61,64,2,j%3?iron:violet,a,b,3);
          }
        });
        for(const s of [-1,1]){
          panel(ref,[[453,0,14],[502,0,20],[548,0,24],[599,0,37],[629,0,41],
            [656,0,24],[k?674:704,0,9],[k?683:721,0,2]],s,20,5,steel);
        }
      }
    }
    for(const p of parts){
      const seen=new Set();
      for(const [face] of p.mesh)for(const v of face)if(!seen.has(v)){
        seen.add(v);for(let i=0;i<3;i++)v[i]/=100;
      }
    }
    models.set(id,parts);return parts;
  }
  // Bake an orthographic depth and material pass once per rigid part. The
  // moving joints remain independent, and no concept art is used as a sprite.
  function bake(mesh,atlas){
    const unit=330;
    let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
    for(const [face] of mesh)for(const [x,y] of face){
      x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
    }
    x0-=.01;y0-=.01;
    const canvas=document.createElement('canvas'),w=canvas.width=Math.ceil((x1-x0+.01)*unit),
      h=canvas.height=Math.ceil((y1-y0+.01)*unit),ctx=canvas.getContext('2d'),pixels=ctx.createImageData(w,h);
    const z=new Float32Array(w*h).fill(-1),data=pixels.data;
    for(const [face,col,uv] of mesh)for(let j=2;j<face.length;j++){
      const [a,b,c]=[face[0],face[j-1],face[j]].map(([x,y,h])=>[(x-x0)*unit,(y-y0)*unit,h]);
      const u=b[0]-a[0],v=b[1]-a[1],s=c[0]-a[0],t=c[1]-a[1],area=u*t-s*v;
      if(area<=.0001)continue;
      const dz=b[2]-a[2],ez=c[2]-a[2],nx=(v*ez-dz*t)*unit/area,ny=(dz*s-u*ez)*unit/area;
      const n=Math.hypot(nx,ny,1),lit=(.68-.44*nx+.57*ny)/n;
      const spec=Math.pow(Math.max(0,(.941-.2*nx+.27*ny)/n),35)*85;
      const diffuse=.36+.85*Math.max(0,lit);
      const rgb=light(col)?col.map(v=>v*1.3):col.map(v=>v*diffuse+spec);
      const mapped=uv&&atlas?.data;
      const A=uv?.[0],B=uv?.[j-1],C=uv?.[j];
      const maxX=Math.ceil(Math.max(a[0],b[0],c[0])),maxY=Math.ceil(Math.max(a[1],b[1],c[1]));
      for(let y=Math.floor(Math.min(a[1],b[1],c[1]));y<=maxY;y++)
        for(let x=Math.floor(Math.min(a[0],b[0],c[0]));x<=maxX;x++){
          const ax=x-a[0],ay=y-a[1],p=(ax*t-ay*s)/area,q=(ay*u-ax*v)/area;
          if(p<-.0001||q<-.0001||p+q>1.0001)continue;
          const d=a[2]+p*dz+q*ez,k=y*w+x;
          if(z[k]>=d)continue;
          z[k]=d;data[k*4+3]=255;
          if(mapped){
            const sx=Math.floor(1672*(A[0]+p*(B[0]-A[0])+q*(C[0]-A[0])));
            const sy=Math.floor(941*(A[1]+p*(B[1]-A[1])+q*(C[1]-A[1])));
            const i=(sy*1672+sx)*4;
            for(let l=0;l<3;l++){
              const texel=mapped[i+l];
              data[k*4+l]=texel*(.74+.33*diffuse)+spec*.24+rgb[l]*.045;
            }
          }else for(let l=0;l<3;l++)data[k*4+l]=rgb[l];
        }
    }
    let rand=735;
    for(let i=0;i<z.length;i++)if(z[i]>-1){
      const grain=(((rand=Math.imul(1664525,rand)+1013904223)>>>0)/4294967296-.5)*17;
      let shade=1,edge=0;
      for(const off of [1,-1,w,-w]){
        if(z[i+off]<z[i]-.009)edge+=26;
        if(z[i+off*4]>z[i]+.016)shade*=.82;
        if(z[i+off*12]>z[i]+.035)shade*=.92;
      }
      for(let l=0;l<3;l++)data[i*4+l]=data[i*4+l]*shade+edge+grain;
    }
    ctx.putImageData(pixels,0,0);
    return {canvas,x0,y0,w:w/unit,h:h/unit};
  }
  const saturate=x=>Math.min(1,Math.max(0,x));
  const ease=x=>(x=saturate(x),x*x*(3-2*x));
  // Animation reads the attack clock and the last actual emission. There is
  // no independent timer to drift during hit stop, pause or save/restore.
  function attackPose(e){
    const a=e.cast||e.release;
    if(!a)return null;
    const {pattern,sign,rage}=a,age=a.age,dt=age-a.warn;
    const recovery=e.cast?0:Math.max(0,e.age-a.at);
    const weight=1-ease(recovery/.51);
    const charge=ease(age/(pattern==='strike'?a.warn-.62:a.warn));
    const flash=e.pulse,elapsed=flash?e.age-flash.at:1;
    const hit=flash?ease(elapsed/.044)*(1-ease((elapsed-.044)/.26)):0;
    const side=sign*(a.step%2?-1:1);
    const interval=a.interval??(pattern==='barrage'?(rage?.29:.42):pattern==='wings'?.31:.34);
    const beat=dt+(pattern==='strike'?.62:0)-interval*a.step;
    const ready=e.cast?ease(1+beat/(a.step?interval:pattern==='strike'?a.warn-.62:a.warn)):0;
    const bearing=a.heading-(a.facing??e.angle);
    const turn=Math.atan2(Math.sin(bearing),Math.cos(bearing));
    const pose={pattern,weight,charge:charge*weight,side,ready,flash,elapsed,hit,spin:0,spread:0,aim:0,kick:0,
      paired:a.cross&&a.step===0};
    if(pattern==='sweep'){
      const progress=saturate(dt/(rage?1.24:1.48));
      pose.aim=(turn+sign*(rage?.91:.68)*(2*progress-1))*ease(age/(a.warn*.86))*weight;
      pose.kick=ease(dt/.075)*(1-ease((dt-.075)/.32))*weight;
      pose.spread=(ease(dt/.15)*1.45-.64)*pose.charge;
    }else if(pattern==='gravity'){
      // Lock the three apertures to the exact ray bearings at ignition.
      // On release coast, then settle into the nearest equivalent 120° slot.
      const speed=rage?1.05:.79;
      const phase=turn+sign*tau/6+(a.rotation??sign*speed*Math.max(0,dt));
      const coast=phase+sign*speed*recovery*.45;
      pose.spin=e.cast?phase*charge:coast*weight+Math.round(phase/(tau/3))*tau/3*(1-weight);
      pose.spread=pose.charge*(.65+.35*ease(dt/.18));
    }else{
      pose.spread=pose.charge;
      pose.spin=sign*tau/3*ease(age/(a.warn+(pattern==='strike'?-.62:0)+interval*(rage?(pattern==='strike'?4:3):(pattern==='strike'?2:1))));
    }
    return pose;
  }
  function jointMotion(id,part,t,p){
    let [x,y,a]=part.joint(t);
    if(!p)return [x,y,a];
    const name=part.name,s=name.endsWith('-1')?-1:1;
    const recoil=p.flash?.side===s?p.hit:0;
    const load=p.paired||p.side===s?p.ready:0;
    if(id==='A'){
      const sweep=p.pattern==='sweep';
      if(name.startsWith('talon')){
        // Rotate about the shoulder, not about the centre of the ship.
        const bend=sweep?s*p.spread*.54+p.aim*.34:s*(.34*load-.58*recoil);
        const px=-18,py=s*75;
        x+=px*(1-Math.cos(bend))+py*Math.sin(bend)-p.kick*14;
        y+=py*(1-Math.cos(bend))-px*Math.sin(bend)+s*(load*6-recoil*9);
        a+=bend;
      }else if(name.startsWith('iris')){
        x+=11*p.charge-22*p.kick-14*recoil;
        y+=s*(sweep?p.spread*16:load*14);
        a+=p.aim*.72+s*(.37*p.spread-.31*recoil);
      }else if(name.startsWith('outer shield')){
        x-=p.charge*11;y+=s*(9*p.charge+7*load);a+=p.aim*.32-s*.27*p.charge;
      }
    }else if(id==='B'){
      const brace=p.charge,slide=load*13-recoil*29;
      if(name.startsWith('radiator')){
        const front=name.startsWith('radiator1');
        x+=front?slide+7*brace:-10*brace+slide*.4;
        y+=s*(13*brace+(front?5:1)*load);a+=s*(front?.1:-.2)*brace;
      }else if(name.startsWith('piston')){
        x+=slide*.47;y+=s*7*brace;
      }else if(name.startsWith('keel')){
        x+=p.pattern==='sweep'?21*brace-29*p.kick:slide*.73;
        y+=s*6*brace;a+=p.aim*.22;
      }
    }else if(name!=='observatory'){
      const k=Number(name.at(-1)),radial=k*tau/3;
      const vane=name.startsWith('vane'),guide=name.startsWith('guide');
      const twist=vane?-p.spin:p.spin;
      const reach=(vane?19:guide?4:11)*p.spread+(vane?0:recoil*4);
      const u=x+reach*Math.cos(radial),v=y+reach*Math.sin(radial);
      x=u*Math.cos(twist)-v*Math.sin(twist);y=u*Math.sin(twist)+v*Math.cos(twist);
      a+=twist;
    }
    return [x,y,a];
  }
  function each(e,callback,pose=null){
    const t=e.open??0;
    for(const part of model(e.design||'A')){
      const [dx,dy,a]=jointMotion(e.design||'A',part,t,pose);
      callback(part,dx/100,dy/100,a);
    }
  }
  // Fit overlapping discs to the solid deck of each rigid part once. A single
  // bounding sphere would close the crescent and the gaps between the petals.
  // Keep this independent of textures, canvas resolution and load order.
  const contacts=new WeakMap();
  function deck(part){
    if(contacts.has(part))return contacts.get(part);
    const n=96,scale=32,mid=n/2,grid=new Float32Array(n*n);
    for(const [face,,,underside] of part.mesh){
      if(underside)continue;
      for(let j=2;j<face.length;j++){
        const [a,b,c]=[face[0],face[j-1],face[j]];
        const u=b[0]-a[0],v=b[1]-a[1],s=c[0]-a[0],t=c[1]-a[1],det=u*t-s*v;
        if(det<=0)continue;
        const x0=Math.ceil(scale*Math.min(a[0],b[0],c[0])),x1=scale*Math.max(a[0],b[0],c[0]);
        const y0=Math.ceil(scale*Math.min(a[1],b[1],c[1])),y1=scale*Math.max(a[1],b[1],c[1]);
        for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
          const dx=x/scale-a[0],dy=y/scale-a[1],m=dx*t-dy*s,k=dy*u-dx*v;
          if(m>=0&&k>=0&&m+k<=det)grid[(mid+y)*n+mid+x]=n;
        }
      }
    }
    // Two distance-transform passes give the inscribed radius at each sample.
    for(const dir of [1,-1])for(let i=dir>0?n+1:grid.length-n-2;i>n&&i<grid.length-n-1;i+=dir){
      if(grid[i])grid[i]=Math.min(grid[i],grid[i-dir]+1,grid[i-dir*n]+1,
        grid[i-dir*n-1]+Math.SQRT2,grid[i-dir*n+1]+Math.SQRT2);
    }
    const candidates=[],discs=[];
    for(let i=0;i<grid.length;i++)if(grid[i]>=2){
      candidates.push({x:(i%n-mid)/scale,y:(Math.floor(i/n)-mid)/scale,r:(grid[i]-.55)/scale});
    }
    candidates.sort((a,b)=>b.r-a.r);
    for(const o of candidates){
      if(!discs.some(d=>Math.hypot(o.x-d.x,o.y-d.y)+o.r<=d.r+.035))discs.push(o);
    }
    contacts.set(part,discs);
    return discs;
  }
  function collisionParts(e){
    const result=[],c=Math.cos(e.angle),s=Math.sin(e.angle);
    each(e,(part,x,y,a)=>{
      const cx=e.x+e.r*(c*x-s*y),cy=e.y+e.r*(s*x+c*y);
      const u=e.r*Math.cos(e.angle+a),v=e.r*Math.sin(e.angle+a);
      for(const o of deck(part))result.push({x:cx+u*o.x-v*o.y,y:cy+v*o.x+u*o.y,r:o.r*e.r});
    },attackPose(e));
    return result;
  }
  function overhead(c,e,pose=attackPose(e.frozenPose?{...e,...e.frozenPose}:e)){
    each(e,(part,x,y,a)=>{
      const b=part.bake??=bake(part.mesh.filter(f=>!f[3]),atlases.get(e.design||'A'));
      c.save();c.translate(x,y);c.rotate(a);
      c.drawImage(b.canvas,b.x0,b.y0,b.w,b.h);c.restore();
    },pose);
  }
  function spatial(e,render){
    const atlas=atlases.get(e.design||'A');
    const textured=!render&&atlas?.image;
    if(textured)SceneGraphics.armorTexture(atlas);
    const ca=Math.cos(e.angle),sa=Math.sin(e.angle),r=e.r;
    each(e,(p,x,y,a)=>{
      const origin=[e.x+r*(x*ca-y*sa),e.y+r*(x*sa+y*ca),e.z];
      if(render)render(p.mesh,...origin,r,e.angle+a,0,(e.flash||0)*1.2);
      else{
        const key=textured?'plated':'gpu';
        p[key]??=SceneGraphics.build(p.mesh.map(([points,color,uv,under])=>uv&&textured?
          {p:points,color:[0,0,0],mat:under?-11:-10,uv}:{p:points,color,mat:light(color)?-12:-13}));
        const f=e.flash||0;
        SceneGraphics.draw(p[key],origin,[r,r,r],0,0,e.angle+a,[f*1.8,f*.81,f*.31]);
      }
    });
    if(textured)SceneGraphics.armorTexture(null);
  }
  // [local x, y, altitude, exit half width, steering, bank]
  function outlets(e,pose=null){
    const ports=[];
    for(const side of [-1,1]){
      if(e.design==='C'){
        const a=side*tau/3,t=e.open||0;
        for(let j=0;j<3;j++){
          const spin=pose?.spin||0,f=a+spin+.055*t+side*(.29+.17*j),d=.92+.18*t;
          const offset=.12*t+.11*(pose?.spread||0);
          ports.push([d*Math.cos(f)+offset*Math.cos(a+spin),d*Math.sin(f)+offset*Math.sin(a+spin),
            .16,.042,side*(.39-.14*j)-.055*t,j,spin]);
        }
      }else if(e.design==='B'){
        ports.push([-1.1,.31*side,0,.092,.022*side,0],[-1.03,.56*side,0,.054,.085*side,1]);
      }else ports.push([-.86,.26*side,0,.069,.046*side,0]);
    }
    return ports;
  }
  function exhaust(c,e,project,top,pose=null){
    const cold=e.design==='C',heavy=e.design==='B',time=e.age||0;
    const ca=Math.cos(e.angle),sa=Math.sin(e.angle);
    const bank=top&&(e.knock||e.resonance||e.flash)?1-.32*Math.abs(Math.sin(e.roll)):1;
    const at=(x,y,z)=>project(e.x+e.r*(x*ca-y*bank*sa),e.y+e.r*(x*sa+y*bank*ca),e.z+e.r*z);
    const outer=cold?'#5145ff':heavy?'#ff3808':'#ff7912',inner=cold?'#58dfff':heavy?'#ff9322':'#ffda85';
    c.save();c.globalCompositeOperation='lighter';
    const center=at(0,0,0),rear=at(-1,0,0);
    // When looking down the nose the engines are behind the hull.
    if(!top&&center&&rear&&rear.k<center.k){
      const offset=Math.hypot(rear.x-center.x,rear.y-center.y)/(e.r*rear.k);
      c.globalAlpha*=Math.min(1,Math.max(0,(offset-.24)/.44));
    }
    const visibility=c.globalAlpha;
    for(const [x,y,z,w,splay,j,spin=0] of outlets(e,pose)){
      const origin=at(x,y,z),tip=at(x-Math.cos(spin)-splay*Math.sin(spin),y-Math.sin(spin)+splay*Math.cos(spin),z);
      if(!origin||!tip)continue;
      const side=Math.sign(y),phase=time*17+side*2+j*4.7;
      const throttle=Math.min(1,Math.max(.08,(e.thrust??.62)-side*(e.trim||0)*.32));
      const burn=.22+.78*throttle+.05*Math.sin(phase)+.033*Math.sin(phase*2.7);
      const cycle=.5+.5*Math.sin(time*7-j*2+side);
      const length=(cold?.45:heavy?(j?.53:.86):.99)*burn*(.78+.32*cycle);
      const size=e.r*origin.k,dx=tip.x-origin.x,dy=tip.y-origin.y;
      if(!(size>0))continue;
      c.save();c.translate(origin.x,origin.y);c.rotate(Math.atan2(dy,dx));
      c.scale(Math.min(size*1.3,Math.hypot(dx,dy))*length,w*size*(.79+.24*burn));
      c.globalAlpha=visibility*Math.min(1,.5+.55*burn);
      // Broad translucent plume around the faster moving hot jet.
      c.save();c.scale(.86,2.2);
      const mist=c.createRadialGradient(0,0,0,0,0,1);
      mist.addColorStop(0,inner+'90');mist.addColorStop(.36,outer+'52');mist.addColorStop(1,outer+'00');
      c.fillStyle=mist;c.fillRect(0,-1,1,2);c.restore();
      // Shear layers roll off the two edges of the hot core at different speeds.
      for(let k=0;k<3;k++){
        const h=[1.56,.93,.52][k],l=[1,.83,.48][k];
        const grad=c.createLinearGradient(0,0,l,0);
        grad.addColorStop(0,[outer+'65',inner+'dd','#ffffff'][k]);
        grad.addColorStop(.28,[outer+'44',inner+'99','#fffeebd4'][k]);
        grad.addColorStop(1,outer+'00');
        c.fillStyle=grad;c.beginPath();
        for(const sign of [-1,1])for(let n=0;n<=14;n++){
          const u=sign===1?n/14:1-n/14;
          const wave=Math.sin(u*15-phase+sign*2)+.52*Math.sin(u*37-phase*1.9);
          c.lineTo(u*l,h*sign*(1-u)*(.83+.3*u+.21*u*wave)+.13*u*Math.sin(phase-u*10));
        }
        c.fill();
      }
      for(let i=0;i<4;i++){
        const hot=.05+i*.131+.016*Math.sin(phase*1.9+i);
        const width=.38-.06*i;
        c.fillStyle=['#ffffffd8',inner+'ba',inner+'8a',inner+'48'][i];
        c.beginPath();c.moveTo(hot-.05,0);c.lineTo(hot,width);c.lineTo(hot+.11,0);c.lineTo(hot,-width);c.fill();
      }
      for(let n=0;n<6;n++){
        const u=(time*(1.7+.18*n)+n*.42+j*.12)%1;
        c.fillStyle=inner;c.globalAlpha=visibility*(1-u)*.8;
        c.fillRect(u,.9*Math.sin(n*4+side+j)*(1-u*.4),.065+.07*u,.055);
      }
      c.restore();
      const radius=size*w*(2.5+burn);
      const glow=c.createRadialGradient(origin.x,origin.y,0,origin.x,origin.y,radius);
      glow.addColorStop(0,'#ffffff');glow.addColorStop(.18,inner+'de');
      glow.addColorStop(.45,outer+'59');glow.addColorStop(1,outer+'00');
      c.fillStyle=glow;c.fillRect(origin.x-radius,origin.y-radius,2*radius,2*radius);
    }
    c.restore();
  }
  return {model,each,overhead,spatial,preload,outlets,exhaust,attackPose,collisionParts};
})();
