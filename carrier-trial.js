// Slo water carrier. Each piece is authored in the corresponding village joint's bind space.
(function(){
  const query=new URLSearchParams(location.search);
  if(query.get('scene')!=='village'||query.get('carrier')!=='trial')return;
  const tau=2*Math.PI,cos=Math.cos,sin=Math.sin;
  const teal=[39,80,85],canvas=[180,113,68],cream=[216,194,145],ink=[37,52,57],
    hide=[95,62,47],brass=[179,141,81],skin=[85,139,133],lip=[64,99,98];
  const unit=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)};
  const sub=(a,b)=>a.map((v,i)=>v-b[i]);
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const mix=(a,b,t)=>a+(b-a)*t;
  const shade=(rgb,k)=>rgb.map(x=>Math.max(0,Math.min(255,Math.round(k*x))));
  // Shared vertices and tangent-derived normals keep soft tissue and cloth smooth across face boundaries.
  function surface(mesh,around,along,point,paint,mat,closed=true){
    const rows=[];
    for(let j=0;j<=along;j++){
      const row=[];rows.push(row);
      for(let i=0;i<=around;i++)row.push(point(i/around,j/along));
    }
    const normals=rows.map((row,j)=>row.map((p,i)=>{
      const left=closed?(i+around-1)%around:Math.max(0,i-1);
      const right=closed?(i+1)%around:Math.min(around,i+1);
      return unit(cross(sub(row[right],row[left]),sub(rows[Math.min(along,j+1)][i],rows[Math.max(0,j-1)][i])));
    }));
    for(let j=0;j<along;j++)for(let i=0;i<around;i++)mesh.push({
      p:[rows[j][i],rows[j][i+1],rows[j+1][i+1],rows[j+1][i]],
      normals:[normals[j][i],normals[j][i+1],normals[j+1][i+1],normals[j+1][i]],
      ...(mat<0?{uv:[[i/around,j/along],[(i+1)/around,j/along],[(i+1)/around,(j+1)/along],[i/around,(j+1)/along]]}:{}),
      color:typeof paint==='function'?paint((i+.5)/around,(j+.5)/along):paint,mat
    });
  }
  function smoothRow(rows,t){
    const u=Math.max(0,Math.min(rows.length-1,t*(rows.length-1))),i=Math.min(rows.length-2,Math.floor(u)),f=u-i;
    const a=rows[Math.max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[Math.min(rows.length-1,i+2)];
    return b.map((v,k)=>mix(v,c[k],f)+.5*f*(1-f)*((1-f)*(2*v-a[k]-c[k])+f*(b[k]+d[k]-2*c[k])));
  }
  // Lofts use [centre x, centre y, height, x radius, y radius]. Each may also be turned into limb space.
  function loft(mesh,rows,paint,mat=8,map=p=>p,sides=32){
    const at=(u,v)=>{
      const [x,y,z,rx,ry]=smoothRow(rows,v),a=u*tau;
      return map([x+rx*cos(a),y+ry*sin(a),z],a,v);
    };
    surface(mesh,sides,(rows.length-1)*3,at,paint,mat);
    for(const v of [0,1]){
      const p=Array.from({length:sides},(_,i)=>at(i/sides,v));
      if(v===0)p.reverse();
      const n=unit(cross(sub(p[1],p[0]),sub(p[2],p[1])));
      mesh.push({p,normals:p.map(()=>n),color:typeof paint==='function'?paint(.5,v):paint,mat:mat<0?10:mat});
    }
  }
  function oval(mesh,centre,radii,color,mat=9){
    surface(mesh,20,12,(u,v)=>{
      const a=u*tau,b=(v-.5)*3.137;
      return centre.map((x,k)=>x+radii[k]*[cos(a)*cos(b),sin(a)*cos(b),sin(b)][k]);
    },color,mat);
  }
  // Tapered swept ribs also describe eyelids, gill filaments, stitching and boot laces.
  function cord(mesh,points,radii,color,mat=10,sides=8){
    const rows=points.map((p,i)=>[...p,radii[i]]);
    surface(mesh,sides,(points.length-1)*3,(u,v)=>{
      const p=smoothRow(rows,v),d=unit(sub(smoothRow(rows,Math.min(1,v+.001)).slice(0,3),smoothRow(rows,Math.max(0,v-.001)).slice(0,3)));
      const right=unit(cross(d,Math.abs(d[2])>.9?[0,1,0]:[0,0,1])),up=cross(d,right);
      return p.slice(0,3).map((n,i)=>n+p[3]*(cos(tau*u)*right[i]+sin(tau*u)*up[i]));
    },color,mat);
  }
  const head=[];
  loft(head,[[-.025,0,-.035,.10,.10],[.012,0,.04,.115,.115],[.071,0,.12,.164,.132],
    [.074,0,.19,.183,.156],[.018,0,.275,.214,.183],[-.031,0,.35,.213,.163],
    [-.052,0,.41,.148,.112],[-.087,0,.449,.012,.011]],
    (u,v)=>shade(skin,.86+.23*v+.08*sin(u*19+3*v)),-4);
  for(const side of [-1,1]){
    const signed=(x,y,z)=>[x,side*y,z];
    // Low amber eye beneath a fleshy, swept brow. The pupil and catchlight sit on its outward face.
    oval(head,signed(.102,.154,.255),[.099,.035,.054],lip);
    oval(head,signed(.12,.173,.258),[.073,.029,.040],[39,62,58]);
    oval(head,signed(.142,.194,.26),[.038,.016,.034],[217,159,74]);
    oval(head,signed(.149,.207,.261),[.013,.005,.031],[24,35,36]);
    oval(head,signed(.158,.210,.276),[.008,.004,.006],[226,235,204]);
    for(const [rise,color] of [[.042,skin],[-.032,lip]]){
      cord(head,[[.194,.15,.251],[.16,.181,.259+rise*.68],[.103,.185,.253+rise],[-.005,.178,.253+rise*.45]].map(p=>signed(...p)),
        [.002,.009,.013,.002],color,9);
    }
    cord(head,[[.249,.044,.147],[.225,.090,.143],[.166,.128,.155],[.108,.157,.182]].map(p=>signed(...p)),[.002,.004,.004,.001],[49,74,69],9);
    oval(head,signed(.226,.082,.218),[.014,.008,.006],[48,76,73]);
    cord(head,[[.204,.109,.274],[.173,.153,.297],[.125,.177,.313],[.040,.177,.302],[-.051,.17,.284]].map(p=>signed(...p)),
      [.002,.012,.019,.016,.003],skin,9);
    for(let ridge=0;ridge<3;ridge++){
      const h=.019*ridge;
      cord(head,[[.095,.143,.178+h],[.03,.157,.158+h],[-.047,.154,.155+h],[-.106,.132,.169+h]].map(p=>signed(...p)),
        [.001,.0038,.0045,.001],lip,9);
    }
    // Leaf-shaped external gills, with a ribbed membrane recessed between raised rays.
    for(let leaf=0;leaf<3;leaf++){
      const curve=(u,v)=>{
        const flare=sin(Math.PI*v)**.78,edge=2*u-1;
        return signed(-.042-(.27+.027*leaf)*v-.027*flare,
          .147+.095*v+.027*flare*(1-edge*edge)+.008*sin(4*Math.PI*u)*flare,
          .214+leaf*.048+v*(.008+leaf*.035)+edge*(.050+.004*leaf)*flare);
      };
      surface(head,14,22,curve,(u,v)=>shade(leaf===2?[120,153,145]:[175,128,100],
        .82+.19*sin(Math.PI*u)+.11*cos(8*Math.PI*u)+.09*v),9,false);
      for(const rib of [.03,.5,.97]){
        const pts=[0,.22,.5,.78,1].map(t=>curve(rib,t));
        cord(head,pts,[.009,.010,.007,.004,.001],rib===.5?cream:lip,9);
      }
    }
    for(let j=0;j<8;j++){
      const x=.044-j*.018,y=.174-.014*Math.abs(j-3)/4,z=.227+.009*sin(j*.9);
      oval(head,signed(x,y,z),[.006,.003,.0037],[194,185,129]);
    }
  }
  const coat=[];
  loft(coat,[[0,0,.46,.235,.25],[-.01,0,.52,.244,.271],[0,0,.74,.214,.259],[0,0,.85,.197,.233],
    [-.015,0,1.04,.223,.29],[-.01,0,1.19,.22,.325],[0,0,1.29,.152,.196]],
    teal,-1,([x,y,z],a,v)=>[x+.008*cos(9*a+v*2),y+.009*sin(12*a+v),z+.016*cos(5*a)*(1-v)]);
  // An asymmetric rain mantle with fan folds, a woven border, and a split over the lifting arms.
  function drape(u,v){
    const a=u*tau,c=cos(a),s=sin(a);
    const r=smoothRow([[.136,.152,1.315],[.198,.224,1.295],[.247,.333,1.238],[.264,.357,1.154],[.277,.356,1.065]],1-v);
    const hanging=(1-v)**1.55,fold=(.014*cos(9*a+v)+.012*cos(5*a-2*v))*(1-.6*v);
    return [(r[0]+fold)*c-.018*hanging,(r[1]+fold)*s,
      r[2]+hanging*(.083*c-.12*Math.max(0,-c)+.042*s+.017*cos(8*a))];
  }
  surface(coat,90,32,drape,(u,v)=>{
    const stripe=v<.044?ink:v<.095?cream:v<.136?teal:v<.19?(cos(u*tau*26+v*38)>0?cream:canvas):canvas;
    return shade(stripe,.95+.04*cos(u*tau*9+v)+.023*sin(v*41));
  },-2);
  for(const [v,color] of [[.015,hide],[.13,brass],[.21,hide]]){
    const pts=Array.from({length:46},(_,i)=>drape(i/45,v));
    cord(coat,pts,pts.map(()=>.0038),color);
  }
  loft(coat,[[0,0,1.246,.177,.192],[0,0,1.269,.183,.196],[0,0,1.291,.166,.173],[-.01,0,1.319,.154,.165],
    [-.01,0,1.334,.149,.155]],ink);
  loft(coat,[[0,0,.751,.229,.279],[0,0,.765,.233,.282],[0,0,.816,.231,.276],[0,0,.824,.227,.273]],hide,-3);
  for(const side of [-1,1]){
    const y=side*.238;
    loft(coat,[[-.068,y,.58,.068,.041],[-.070,y,.603,.086,.057],[-.065,y,.738,.087,.06],[-.064,y,.766,.077,.052]],hide,-3);
    loft(coat,[[-.063,y,.705,.093,.065],[-.064,y,.735,.095,.066],[-.07,y,.769,.086,.060]],canvas,-2);
    oval(coat,[-.058,y+side*.066,.725],[.012,.006,.012],brass,10);
    const strap=[[-.21,.16*side,.78],[-.234,.14*side,.97],[-.246,.12*side,1.18],[-.129,.172*side,1.29]];
    cord(coat,strap,[.018,.022,.023,.018],hide,10);
  }
  // A badge and load strap lie on the visible flank of the mantle.
  for(const side of [-1,1]){
    const u=side>0?.25:.75;
    const anchor=(v,du)=>{const p=drape(u+du,v);p[1]+=side*.006;return p};
    surface(coat,4,24,(w,v)=>anchor(v*.90+.045,(w-.5)*.050+.051*v-.025),hide,-3,false);
    const mount=anchor(.47,-.005);
    oval(coat,mount,[.046,.018,.053],ink,10);
    oval(coat,[mount[0],mount[1]+side*.012,mount[2]],[.037,.017,.044],brass,10);
    oval(coat,[mount[0],mount[1]+side*.026,mount[2]],[.020,.009,.028],teal,9);
  }
  // The worker carries a compact filter roll and brass end fittings on the back.
  function tankPoint([x,y,z]){return [-.256+x,z,.875+y]}
  loft(coat,[[0,0,-.232,.055,.06],[0,0,-.207,.083,.084],[0,0,.207,.083,.084],[0,0,.232,.055,.06]],teal,10,tankPoint);
  for(const side of [-1,1])loft(coat,[[0,0,.15*side-.018,.085,.087],[0,0,.15*side+.018,.085,.087]],brass,10,tankPoint);
  for(const side of [-1,1]){
    const z=.875,y=side*.233;
    oval(coat,[-.256,y,z],[.058,.009,.057],brass,10);
    oval(coat,[-.256,y+side*.008,z],[.044,.007,.044],ink,10);
    for(let j=-1;j<=1;j++)cord(coat,[[-.276,y+side*.016,z+j*.012],[-.238,y+side*.016,z+j*.012]],[.0025,.0025],brass);
  }
  function limb(rows,color){
    const mesh=[];
    loft(mesh,rows.map(([z,rx,ry])=>[0,0,z,rx,ry]),color,color===canvas?-2:color===hide?-3:-1,([x,y,z],a,v)=>{
      const fold=.027*cos(7*a+4*v)*sin(Math.PI*v);
      return [z,y*(1+fold),-x*(1+fold)];
    });
    return mesh;
  }
  function band(mesh,x1,x2,r,color,mat=10){
    loft(mesh,[[0,0,x1,r*.97,r*.97],[0,0,x1+.018,r,r],[0,0,x2-.018,r,r],[0,0,x2,r*.98,r*.98]],
      color,mat,([x,y,z])=>[z,y,-x]);
  }
  const sleeve=limb([[-1,.42,.43],[-.83,.75,.78],[-.52,.88,.94],[-.07,.83,.87],[.21,.745,.77],[.34,.8,.84],[.49,.72,.75],[.61,.75,.76],[.78,.66,.7],[1,.52,.53]],teal);
  band(sleeve,.57,.78,.77,ink);band(sleeve,.66,.715,.784,cream);
  const forearm=limb([[-1,.43,.44],[-.8,.72,.74],[-.52,.80,.77],[-.19,.76,.72],[.14,.70,.65],[.53,.58,.54],[.85,.43,.41],[1,.34,.34]],canvas);
  for(const [x,r] of [[-.41,.80],[.14,.70],[.62,.54]])band(forearm,x,x+.105,r,hide);
  band(forearm,.72,.96,.48,ink);
  const thigh=limb([[-1,.51,.57],[-.78,.82,.86],[-.38,.94,.88],[.12,.85,.78],[.47,.78,.73],[.64,.74,.68],[.79,.73,.67],[1,.50,.50]],[62,73,73]);
  const shank=limb([[-1,.50,.54],[-.76,.78,.75],[-.43,.90,.83],[.08,.78,.72],[.51,.65,.61],[.78,.58,.55],[1,.50,.49]],hide);
  for(const [x,r] of [[-.53,.89],[-.23,.88],[.12,.79],[.48,.68]])band(shank,x,x+.10,r,[115,83,61]);
  const knee=[];oval(knee,[.08,0,0],[.7,.77,.77],ink,8);
  const shoe=[];
  loft(shoe,[[.08,0,-.98,.80,.72],[.085,0,-.89,.98,.84],[.09,0,-.66,1,.86],[.09,0,-.56,.97,.84]],ink,10);
  loft(shoe,[[.09,0,-.59,.965,.83],[.05,0,-.36,.96,.81],[-.015,0,-.04,.84,.75],[-.16,0,.30,.62,.65],
    [-.24,0,.83,.485,.52],[-.24,0,.9,.45,.51]],hide,-3);
  for(let i=0;i<3;i++)cord(shoe,[[.55-i*.20,-.55,.02+i*.20],[.43-i*.20,0,.13+i*.20],[.33-i*.20,.53,.04+i*.20]],[.028,.039,.028],cream,8);
  function glove(side){
    const mesh=[];
    function digit(rows,color,mat=-3){
      loft(mesh,rows.map(([x,y,z,ry,rz])=>[side*y,z,x,ry,rz]),color,mat,([y,z,x])=>[x,y,z],20);
    }
    digit([[-.71,.32,-.03,.34,.43],[-.51,.47,-.01,.42,.50],[-.18,.52,.02,.51,.59],[.21,.53,0,.50,.64],[.49,.45,.01,.36,.60],[.64,.39,.015,.25,.47]],hide);
    for(let i=0;i<4;i++){
      const z=.42-i*.272,end=1.31-.115*Math.abs(i-1);
      digit([[.18,.56,z,.18,.13],[.48,.57,z+.04,.228,.144],[.68,.52,z+.065,.214,.137],
        [.81,.46,z+.058,.177,.119],[.92,.421,z+.045,.189,.125],[end-.09,.30,z+.01,.152,.117],
        [end,.20,z-.052,.119,.107],[end+.035,.16,z-.076,.045,.045]],[150,118,79]);
      digit([[.53,.752,z+.035,.053,.103],[.62,.76,z+.05,.069,.097],[.70,.717,z+.054,.045,.082]],ink);
    }
    digit([[-.42,.57,.07,.22,.22],[-.24,.72,.32,.23,.20],[-.02,.69,.51,.205,.177],[.19,.57,.61,.17,.16],
      [.40,.41,.65,.142,.125],[.49,.33,.63,.074,.08]],canvas);
    cord(mesh,[[-.45,side*.83,-.25],[-.19,side*.99,-.22],[.11,side*.98,-.16],[.32,side*.91,-.10]],[.022,.033,.03,.021],cream);
    return mesh;
  }
  WorldAssets.registerAssets({residents:{carrier:coat,'head.carrier':head,'sleeve.carrier':sleeve,'forearm.carrier':forearm,
    'thigh.carrier':thigh,'shank.carrier':shank,'shoe.carrier':shoe,'boot.carrier':knee,
    'gripLeft.carrier':glove(-1),'gripRight.carrier':glove(1)}});
})();
