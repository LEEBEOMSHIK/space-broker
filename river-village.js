// Slo's riverside market. All footprints are relative to the public counter.
const RiverVillage=(()=>{
  const market={x:32,y:18.3};
  const houses=[[-9,-6,2.2],[-4,9,2.5],[4,10,2.1],[10,1,2.5],[5,-9,2.3]];
  const tank=[-1,-7,1.45];
  const buildings=[...houses,tank];
  const marketPosts=[[20.4,15.1],[24.9,14.85],[25.6,19.65],[22,19.8],[30.4,16.6],[33.7,16.6],[33.7,20],[30.4,20]];
  const shells=[[199,170,133],[179,151,123],[212,181,149]];
  const copper=[164,102,65],teal=[72,129,124],dark=[63,72,68];
  function occupied(x,y,pad=0){
    const dx=x-market.x,dy=y-market.y;
    return buildings.some(([a,b,r])=>Math.hypot(dx-a,dy-b)<r+pad)||
      marketPosts.some(([a,b])=>Math.hypot(x-a,y-b)<.07+pad)||
      Math.hypot(x-25.65,y-12.3)<.43+pad||
      (Math.abs(dx+3)<.9+pad&&Math.abs(Math.abs(dy)-3.8)<.4+pad);
  }
  // Joined oval sections form the shell dwellings, cistern bands and the inhabitants' crests.
  function profile(faces,x,y,z,rings,color,n=16,mat=0){
    for(let j=1;j<rings.length;j++){
      const [prev,next]=rings.slice(j-1,j+1);
      for(let i=0;i<n;i++){
        const vertex=(s,k)=>[x+Math.cos(k*2*Math.PI/n)*s[1],y+Math.sin(k*2*Math.PI/n)*s[2],z+s[0]];
        const face={p:[vertex(prev,i),vertex(prev,i+1),vertex(next,i+1),vertex(next,i)],color,mat};
        if(n>=16&&next[0]>prev[0]){
          function normal(k){
            const a=k*2*Math.PI/n,c=Math.cos(a),s=Math.sin(a);
            const nz=-((next[1]-prev[1])*c*c+(next[2]-prev[2])*s*s)/(next[0]-prev[0]);
            const len=Math.hypot(c,s,nz);return [c/len,s/len,nz/len];
          }
          const a=normal(i),b=normal(i+1);face.normals=[a,b,b,a];
        }
        faces.push(face);
      }
    }
  }
  function beam(faces,a,b,r,color,n=6){
    const delta=b.map((v,i)=>v-a[i]),length=Math.hypot(...delta);
    if(length<.001)return;
    const [x,y,z]=delta.map(v=>v/length),flat=Math.hypot(x,y);
    const u=flat?[-y/flat,x/flat,0]:[1,0,0],v=[-z*u[1],z*u[0],x*u[1]-y*u[0]];
    function edge(p,i){const t=2*Math.PI*i/n;return p.map((q,k)=>q+r*(u[k]*Math.cos(t)+v[k]*Math.sin(t)))}
    for(let i=0;i<n;i++)faces.push({p:[edge(a,i),edge(a,i+1),edge(b,i+1),edge(b,i)],color});
  }
  function sail(faces,corners,stripes){
    const [a,b,c,d]=corners;
    function seam(u,v){
      const p=a.map((_,k)=>blend(blend(a[k],b[k],u),blend(d[k],c[k],u),v));
      const hem=Math.sin(Math.PI*u),span=Math.hypot(a[0]-b[0],a[1]-b[1]);
      const sag=Math.min(1,span*.27);
      p[2]-=sag*(.31*hem+.17*Math.sin(Math.PI*v)+.038*Math.sin(8*u*Math.PI)*v);
      return p;
    }
    for(let i=0;i<16;i++)for(let j=0;j<4;j++){
      const u=i/16,v=j/4,next=(i+1)/16;
      faces.push({p:[seam(u,v),seam(next,v),seam(next,v+.25),seam(u,v+.25)],mat:14,color:stripes[i%stripes.length]});
      if(j===3){
        const l=seam(u,1),r=seam(next,1);
        const drop=(p,h)=>[p[0],p[1],p[2]-h],mid=seam((u+next)*.5,1);
        faces.push({p:[l,r,drop(r,.146),drop(l,.146)],mat:14,color:stripes[i%stripes.length]},
          {p:[drop(l,.107),drop(r,.107),drop(r,.137),drop(l,.137)],mat:14,color:brass},
          {p:[drop(l,.145),drop(r,.145),drop(mid,.211)],mat:14,color:i%2?navy:copper});
        beam(faces,l,r,.018,umber,5);
      }
    }
    for(const u of [0,.5,1])for(let j=0;j<4;j++)beam(faces,seam(u,j/4),seam(u,(j+1)/4),.018,[115,82,58]);
  }
  const villagers={
    ruan:{coat:[46,59,89],skin:[91,164,153],fin:[222,121,94],width:.89,faceHeight:1.07,shoulders:.90},
    heru:{coat:[65,107,99],skin:[102,145,118],fin:[139,173,119],width:1.21,faceHeight:.84,shoulders:1.24},
    carrier:{coat:[85,103,139],skin:[93,145,154],fin:[116,159,179],width:.96,faceHeight:.94,shoulders:1.11},
    vendor:{coat:[166,94,62],skin:[126,148,117],fin:[206,137,96],width:1.08,faceHeight:.98,shoulders:1.06},
    buyer:{coat:[117,83,133],skin:[99,143,156],fin:[160,135,174],width:.88,faceHeight:1.12,shoulders:.88},
    fisher:{coat:[91,97,126],skin:[86,144,133],fin:[199,161,104],width:1.04,faceHeight:.94,shoulders:1.03}
  };
  // Hip and neck are joint heights in world metres. The same proportions fit the clothes and the skeleton.
  const builds={
    heru:   {hip:.53,neck:1.15,waist:1.65,depth:1.43,arm:.35,upper:.157,fore:.138,thigh:.15,shin:.115,stance:.225,foot:.21},
    ruan:   {hip:.87,neck:1.57,waist:.77,depth:.91,arm:.40,upper:.095,fore:.074,thigh:.100,shin:.074,stance:.133,foot:.173},
    carrier:{hip:.63,neck:1.31,waist:.91,depth:1.24,arm:.365,upper:.153,fore:.123,thigh:.151,shin:.109,stance:.199,foot:.216},
    vendor: {hip:.67,neck:1.23,waist:1.54,depth:1.33,arm:.35,upper:.126,fore:.111,thigh:.12,shin:.09,stance:.183,foot:.185},
    buyer:  {hip:.96,neck:1.46,waist:.76,depth:.86,arm:.38,upper:.087,fore:.064,thigh:.105,shin:.069,stance:.119,foot:.159},
    fisher: {hip:.77,neck:1.38,waist:.85,depth:.94,arm:.46,upper:.096,fore:.081,thigh:.103,shin:.078,stance:.178,foot:.22}
  };
  function bodyHeight(rig,z){return z<=.66?z*rig.hip/.66:rig.hip+(z-.66)*(rig.neck-rig.hip)/.56}
  // Ruan wears a split navigator's mantle. The long panel hangs behind the presenting arm.
  function ruanMantle(mesh){
    const ink=villagers.ruan.coat, gold=[222,168,92], lining=[36,110,121];
    profile(mesh,0,0,0,[[.43,.19,.26],[.50,.22,.28],[.69,.20,.26],[.81,.163,.21],[1.02,.204,.28],[1.14,.205,.33],[1.24,.11,.15]],ink,28,8);
    profile(mesh,0,0,0,[[.748,.187,.245],[.78,.188,.242],[.811,.175,.231]],[153,79,54],24,8);
    profile(mesh,0,0,0,[[.786,.188,.243],[.799,.184,.240]],gold,24);
    // A crescent hem with a pale shoulder, indigo folds and a teal underside.
    function cloth(u,t,inset=0){
      const a=.22+u*5.45,spread=Math.sin(Math.PI*u),wing=(1+Math.sin(a))*.5;
      const fold=Math.sin(6*a+.55*t)*.035*t;
      const zHem=.70-.47*spread-.14*wing+.10*Math.cos(2*a);
      const shoulder=Math.sin(Math.PI*Math.min(1,t/.24))*.055;
      return [Math.cos(a)*(.152+.221*t**.58+shoulder+fold-inset)-.13*t,
        Math.sin(a)*(.178+(.18+.24*wing)*t**.45+shoulder+fold-inset),
        blend(1.264+.062*wing,zHem,t)];
    }
    const levels=[0,.15,.23,.28,.33,.74,.94,.966,1];
    const palette=[[237,213,164],[202,180,143],[232,171,90],[59,99,107],ink,ink,gold,lining];
    for(let i=0;i<32;i++){
      const a=i/32,b=(i+1)/32;
      for(let j=0;j<levels.length-1;j++){
        const t=levels[j],v=levels[j+1];
        mesh.push({p:[cloth(a,t),cloth(b,t),cloth(b,v),cloth(a,v)],mat:8,color:palette[j]},
          {p:[cloth(a,v,.009),cloth(b,v,.009),cloth(b,t,.009),cloth(a,t,.009)],mat:8,color:lining});
        if(i===0||i===31){const edge=i===0?a:b;beam(mesh,cloth(edge,t),cloth(edge,v),.009,gold);}
      }
    }
    // The stitched route sweeps around the hem like the course on a pilot's sky chart.
    for(let i=0;i<38;i++){
      const stitch=k=>{const u=.035+.93*k/38;return cloth(u,.73+.13*Math.sin(2*Math.PI*u+.5),-.006);};
      beam(mesh,stitch(i),stitch(i+1),.0038,[195,155,104],5);
      if([1,8,17,25,34].includes(i)){
        const [x,y,z]=stitch(i);
        profile(mesh,x,y,z,[[0,.004,.004],[.014,.013,.013],[.028,.002,.002]],gold,8);
      }
    }
    // Braided collar and a loop of hanging chart beads.
    profile(mesh,0,0,0,[[1.157,.19,.29],[1.20,.177,.263],[1.24,.145,.215],[1.253,.13,.19]],lining,30,8.2);
    for(let i=0;i<2;i++){
      const chain=t=>{
        const a=t*1.21+.12;
        return [(.264+.015*i)*Math.cos(a),(.394+.019*i)*Math.sin(a),1.119-.123*Math.sin(t*Math.PI)+.044*t-.046*i];
      };
      cord(mesh,chain,.005,gold,20);
      for(let k=1;k<=9;k++)bead(mesh,chain(k/10),.009,k%2===0?shell:gold);
    }
    // The brass chart clasp is mounted face-on where the two lapels part.
    function clasp(r,a,x){return [x,-.018+r*Math.cos(a),1.15+r*Math.sin(a)];}
    for(let i=0;i<16;i++)beam(mesh,clasp(.060,i*Math.PI/8,.219),clasp(.060,(i+1)*Math.PI/8,.219),.007,gold);
    for(let i=0;i<8;i++)mesh.push({p:[clasp(0,0,.241),clasp(i%2?.015:.051,i*Math.PI/4,.224),clasp(i%2?.051:.015,(i+1)*Math.PI/4,.224)],color:i%2?lining:gold});
  }

  // Moving section centres give the chin, cheek ridge and brow different profiles.
  const ruanSections=[[1.216,-.016,.075,.094],[1.270,.030,.120,.119],[1.307,.064,.143,.138],
    [1.352,.064,.164,.186],[1.403,.040,.190,.223],[1.455,.021,.217,.269],
    [1.510,.008,.229,.266],[1.563,-.011,.225,.237],[1.626,-.026,.195,.201],
    [1.674,-.047,.141,.152],[1.703,-.055,.058,.068],[1.710,-.058,.002,.003]];
  const brass=[235,177,92],shell=[255,231,180],ink=[21,39,52];
  const dye=(a,b,t)=>a.map((c,k)=>Math.round(blend(c,b[k],t)));
  // Follow the skin through the jaw, cheekbones and temples. Each section
  // stores height, forward offset, depth and half-width in the unscaled rig.
  const skulls={
    heru:[[1.19,0,.11,.14],[1.27,.04,.16,.19],[1.32,.08,.188,.242],[1.36,.08,.202,.275],
      [1.395,.065,.207,.304],[1.45,.041,.222,.327],[1.51,.022,.22,.317],[1.565,.002,.21,.281],
      [1.615,-.024,.174,.22],[1.65,-.05,.115,.15],[1.667,-.065,.001,.001]],
    vendor:[[1.19,0,.09,.13],[1.26,.065,.132,.157],[1.31,.072,.161,.214],[1.345,.063,.188,.241],
      [1.395,.054,.202,.271],[1.452,.023,.22,.29],[1.52,-.006,.231,.275],[1.59,-.036,.205,.25],
      [1.65,-.072,.146,.17],[1.69,-.104,.002,.003]],
    buyer:[[1.19,0,.083,.101],[1.26,.039,.106,.108],[1.304,.076,.133,.124],[1.36,.065,.16,.158],
      [1.41,.033,.19,.201],[1.48,.003,.217,.255],[1.55,-.023,.208,.239],[1.62,-.058,.186,.20],
      [1.686,-.105,.147,.142],[1.74,-.166,.002,.002]],
    fisher:[[1.19,0,.08,.12],[1.27,.036,.147,.147],[1.335,.096,.168,.176],[1.383,.103,.184,.214],
      [1.42,.066,.186,.249],[1.475,.017,.214,.278],[1.54,-.017,.222,.273],[1.61,-.037,.18,.204],
      [1.666,-.042,.002,.002]]
  };
  function sectionAt(sections,z){
    let j=1;
    while(j<sections.length-1&&sections[j][0]<z)j++;
    const lo=sections[j-1],hi=sections[j],t=clamp01((z-lo[0])/(hi[0]-lo[0]));
    return lo.map((v,i)=>blend(v,hi[i],t));
  }
  const clamp01=t=>Math.max(0,Math.min(1,t));
  function skinAt(sections,y,z,lift=0){
    const [,x,rx,ry]=sectionAt(sections,z);
    return [x+rx*Math.sqrt(Math.max(.002,1-(y/ry)**2))+lift,y,z];
  }
  function sculpt(mesh,sections,skin){
    const point=([z,c,rx,ry],a)=>[c+rx*Math.cos(a),ry*Math.sin(a),z];
    const rings=sections.map((section,j)=>Array.from({length:40},(_,i)=>{
      const angle=i*Math.PI/20,c=Math.cos(angle),s=Math.sin(angle);
      const lo=sections[Math.max(0,j-1)],hi=sections[Math.min(j+1,sections.length-1)];
      const x=c*section[3]/section[2],slope=((hi[1]-lo[1])*x+(hi[2]-lo[2])*c*x+(hi[3]-lo[3])*s*s)/(hi[0]-lo[0]);
      return {p:point(section,angle),n:[x,s,-slope]};
    }));
    for(let j=1;j<rings.length;j++)for(let i=0;i<40;i++){
      const k=(i+1)%40,a=rings[j-1],b=rings[j],quad=[a[i],a[k],b[k],b[i]];
      mesh.push({p:quad.map(v=>v.p),normals:quad.map(v=>v.n),color:skin,mat:9.1});
    }
  }
  function cord(mesh,path,r,color,n=12){
    let last=path(0);
    for(let i=1;i<=n;i++){
      const next=path(i/n);
      beam(mesh,last,next,typeof r==='function'?r((i-.5)/n):r,color,6);
      last=next;
    }
  }
  function bead(mesh,[x,y,z],r,color,stretch=1){
    profile(mesh,x,y,z,[[-1,.12],[-.6,.82],[0,1],[.6,.82],[1,.12]].map(([h,w])=>[h*r*stretch,w*r,w*r]),color,9,9.4);
  }
  function ribbon(mesh,path,color,n=20,mat=9.35){
    for(let i=0;i<n;i++){
      const a=i/n,b=(i+1)/n;
      mesh.push({p:[path(a,-1),path(b,-1),path(b,1),path(a,1)],color,mat});
    }
  }
  // Fin lobes roll away from the cheek. The leading ray runs all the way
  // to the pale tip; smaller ribs fan out from the same joint.
  function plume(mesh,root,tip,width,color,edge){
    const point=(t,v)=>{
      const spread=width*Math.sin(Math.PI*t)**.75;
      return [blend(root[0],tip[0],t)-.04*Math.sin(t*Math.PI)+spread*.44*(1-v*v),
        blend(root[1],tip[1],t)+Math.sign(root[1])*.025*Math.sin(t*Math.PI),
        blend(root[2],tip[2],t)+spread*(v+.22)];
    };
    for(const v of [-1,-.55,0,.55]){
      const tone=dye(color,v<0?ink:shell,v<0?.34:.13);
      ribbon(mesh,(t,k)=>point(t,v+(k+1)*(v===-1||v===.55?.225:.275)),tone,11);
    }
    cord(mesh,t=>point(t,0),t=>.009-.006*t,edge,10);
    cord(mesh,t=>point(t,1),.0035,edge,10);
    for(let i=0;i<4;i++)bead(mesh,point(.46+.115*i,-.46),.006-i*.0008,shell);
  }
  function villageFace(mesh,id){
    const {skin,fin,faceHeight}=villagers[id],sections=skulls[id];
    const heru=id==='heru',buyer=id==='buyer',vendor=id==='vendor';
    const pigment=dye(skin,ink,.64),light=dye(skin,shell,.55);
    const [center,span,high,slant,eyeZ,iris]={
      heru:[.171,.084,.044,.004,1.485,[247,170,52]],
      vendor:[.14,.081,.039,-.008,1.48,[117,225,190]],
      buyer:[.121,.086,.052,.027,1.491,[237,145,87]],
      fisher:[.143,.079,.031,.013,1.481,[234,205,115]]
    }[id];
    sculpt(mesh,sections,skin);
    const face=(y,z,lift)=>skinAt(sections,y,z,lift);
    const blinkMat=9.2+(eyeZ-1.22)*faceHeight*.1;
    for(const s of [-1,1]){
      const eye=(t,z,h)=>face(s*(center+span*t),eyeZ+t*slant+z,h);
      const arch=t=>Math.sqrt(Math.max(0,1-t*t));
      const lid=(t,k)=>high*arch(t)*(k>0?1:-.84);
      // Painted orbital patches, a recessed rim, an iris, slit and catchlights.
      ribbon(mesh,(u,k)=>eye(u*2.44-1.22,(k*.074+.005)*Math.sin(Math.PI*u)**.65,.006),pigment);
      ribbon(mesh,(u,k)=>eye(u*2.36-1.18,(.067+k*.013)*Math.sin(Math.PI*u)**.7+.009,.012),light);
      ribbon(mesh,(u,k)=>eye(2*u-1,1.19*lid(2*u-1,k),.014),ink,24,blinkMat);
      const glass=(radius,offset,lift,tone,up,down,shift=0)=>{
        ribbon(mesh,(u,k)=>{
          const t=offset+radius*(2*u-1);
          const z=shift+high*(k>0?up:-down)*arch(2*u-1);
          return eye(t,Math.max(lid(t,-1),Math.min(lid(t,1),z)),lift+.009*(1-t*t));
        },tone,16,blinkMat);
      };
      glass(1,0,.019,dye(iris,ink,.49),1,.84);
      glass(.57,-.085,.024,iris,1.04,1);
      glass(buyer?.38:.29,-.085,.029,ink,1.1,.99);
      glass(.123,-.085+s*.19,.03,[255,255,240],.21,.21,high*.37);
      glass(.05,-.085-s*.23,.03,shell,.085,.085,-high*.42);
      for(let j=0;j<(buyer?1:vendor?2:3);j++){
        const h=1.414-j*.018;
        ribbon(mesh,(u,k)=>face(s*(center-.038+.025*j+u*(heru?.118:.084)),
          h+.024*u*u+k*.006*Math.sin(u*Math.PI),.009),j===0?light:pigment,12);
      }
      for(let i=0;i<(vendor?0:heru?9:4);i++){
        const y=s*(center-.086+.021*(i%5)),z=1.42-.018*Math.floor(i/5)+.006*Math.sin(i*2.5);
        bead(mesh,face(y,z,.004),.004+(i%3)*.0016,i%3===1?brass:shell);
      }
      ribbon(mesh,(t,k)=>face(s*(.012+t*.025),1.416+.009*t+k*.006*Math.sin(Math.PI*t),.006),pigment,8);
      const lobes=heru?[[.55,1.65],[.64,1.48],[.53,1.295]]:
        buyer?[[.39,1.62],[.46,1.425],[.365,1.23]]:vendor?[[.46,1.663],[.51,1.49],[.395,1.34]]:
        [[.425,1.48],[.41,1.303]];
      lobes.forEach(([y,z],i)=>plume(mesh,[.005,s*(heru?.273:.21),1.488-.039*i],
        [buyer?-.36:-.194,s*y,z],heru?.081:.073,dye(fin,pigment,i*.17),light));
      if(buyer){
        const feeler=t=>[-.05-.25*t+.125*t*t,s*(.084+.13*t+.05*Math.sin(t*Math.PI)),1.625+.28*t-.085*t*t];
        cord(mesh,feeler,t=>.023-.017*t,skin);
        bead(mesh,feeler(1),.019,brass,1.6);
      }
      if(buyer||s===1){
        const anchor=[.065,s*(heru?.31:buyer?.225:.268),1.413];
        const loop=t=>[anchor[0]+.01*Math.sin(6.28*t),anchor[1]+s*.034*Math.sin(6.28*t),anchor[2]-.045+.045*Math.cos(6.28*t)];
        cord(mesh,loop,.005,brass,16);bead(mesh,loop(.5),.015,buyer?shell:brass,1.6);
      }
    }
    const mouth=heru?.147:vendor?.107:.081;
    ribbon(mesh,(t,k)=>face((2*t-1)*mouth,1.352+(heru?.023:.014)*(2*t-1)**2+
      (vendor?.016:buyer?.006:0)*t+.005*k*Math.sin(t*Math.PI),.007),ink);
    ribbon(mesh,(t,k)=>face((2*t-1)*mouth*.76,1.34+.013*(2*t-1)**2+.005*k*Math.sin(t*Math.PI),.005),light);
    headDress(mesh,id,face);
  }
  function headDress(mesh,id,face){
    if(id==='fisher'){
      // Woven reed hat with a bound brim and a darker underside.
      profile(mesh,-.045,0,0,[[1.561,.428,.527],[1.586,.441,.545],[1.635,.341,.424],
        [1.72,.24,.271],[1.807,.087,.103],[1.821,.002,.002]],[197,154,89],40,8.2);
      profile(mesh,-.045,0,0,[[1.553,.122,.133],[1.561,.43,.528],[1.589,.445,.55]],[91,64,49],40,8);
      profile(mesh,-.045,0,0,[[1.669,.31,.373],[1.706,.261,.308]],[43,102,107],40,8);
      for(let i=0;i<24;i++){
        const a=i*Math.PI/12;
        beam(mesh,[-.045+.441*Math.cos(a),.545*Math.sin(a),1.586],
          [-.045+.34*Math.cos(a),.427*Math.sin(a),1.638],.004,[242,202,123]);
      }
    }else if(id==='vendor'){
      const saffron=[229,126,56],wine=[133,48,47];
      profile(mesh,-.064,0,0,[[1.568,.229,.26],[1.62,.254,.28],[1.696,.228,.252],
        [1.744,.189,.209],[1.781,.119,.135],[1.799,0,0]],wine,32,8.2);
      for(let i=0;i<3;i++){
        const wrap=(t,v)=>{
          const a=t*Math.PI*2,h=1.605+i*.042+.043*Math.sin(a+i*1.9);
          const r=.266-.018*i+.014*Math.cos(a*4);
          return [-.054+r*Math.cos(a),(r+.031)*Math.sin(a),h+v*.038];
        };
        ribbon(mesh,wrap,[saffron,[169,62,41],wine][i],36,8.2);
        cord(mesh,t=>wrap(t,-1),.006,i?brass:shell,36);
      }
      bead(mesh,[.207,-.033,1.659],.049,brass);
      bead(mesh,[.23,-.035,1.661],.036,[56,166,153]);
      for(const s of [-1,1])plume(mesh,[-.18,-.19,1.71],[-.43,-.345+.08*s,1.83+.105*s],.058,saffron,shell);
    }else{
      const heru=id==='heru';
      for(const s of [-1,1]){
        for(let j=0;j<3;j++)ribbon(mesh,(t,k)=>{
          const y=.012+.117*t+.024*j;
          return face(s*y,1.542+.056*t-.014*j+.006*k*Math.sin(Math.PI*t),.006);
        },j===1?brass:[48,91,93]);
      }
      if(heru){
        for(let i=-2;i<=2;i++){
          const r=.044-.006*Math.abs(i);
          profile(mesh,-.034,i*.073,1.622-.008*i*i,[[0,.119,r],[r,.088,r*.8],[r*1.33,.035,.002]],[98,152,124],18,9.1);
        }
      }else{
        bead(mesh,face(0,1.592,.007),.017,brass,1.6);
        for(const side of [-1,1])plume(mesh,[-.08,.12*side,1.605],[-.44,.193*side,1.728],.085,[154,109,163],shell);
      }
    }
  }
  // The shoulder folds follow the body's actual section at each stitch.
  function workwear(mesh,id,trunk){
    const heru=id==='heru',vendor=id==='vendor',buyer=id==='buyer';
    const main=heru?[178,80,48]:vendor?[46,96,96]:buyer?[53,125,147]:[189,137,62];
    const trim=heru?[247,181,91]:vendor?[231,165,75]:[200,223,190];
    const leather=[99,52,40],lining=dye(main,ink,.45);
    const sections=trunk.map(([z,x,y])=>[z,0,x,y]);
    const at=(a,z,lift)=>{
      const [,,rx,ry]=sectionAt(sections,z);
      return [(rx+lift)*Math.cos(a),(ry+lift)*Math.sin(a),z];
    };
    if(!buyer){
      // Wrap with a low, asymmetric front and a turned edge.
      const scarf=(t,u)=>{
        const a=t*2*Math.PI,fold=.008*Math.sin(6*a+.9*u);
        const hem=1.078-.121*Math.max(0,Math.cos(a+.42))**4+.043*Math.sin(a);
        const puff=.054*Math.sin(Math.PI*u)+fold;
        return [(.16+.085*u+puff)*Math.cos(a),(.206+.139*u+puff)*Math.sin(a),blend(1.268,hem,u)];
      };
      const bands=[0,.11,.22,.34,.50,.67,.80,.85,.91,.94,1];
      const tones=[lining,main,dye(main,ink,.16),main,dye(main,shell,.11),main,trim,lining,trim,main];
      for(let i=1;i<bands.length;i++)ribbon(mesh,(t,v)=>scarf(t,bands[i-(v<0?1:0)]),tones[i-1],40,8.2);
      for(const u of [.21,.68,.999])cord(mesh,t=>scarf(t,u),.005,u<.9?lining:trim,40);
      for(let i=0;i<15;i++){
        const p=scarf((i-7)/40,.94);
        bead(mesh,p,.0085,trim,1.75);
      }
    }
    const strap=(t,v)=>at(-.97+1.8*t+.137*v,1.15-.435*t,.031);
    ribbon(mesh,strap,leather,24,8.2);
    for(const s of [-1,1])cord(mesh,t=>strap(t,s),.0035,brass,24);
    if(!buyer){
      const apron=(u,v)=>{
        const a=(u-.5)*(1.48+.27*v),z=blend(.55+.03*Math.cos(6*u),.857,.5+.5*v);
        return at(a,z,.044+.008*Math.sin(14*a));
      };
      for(let row=0;row<8;row++)ribbon(mesh,(u,v)=>apron(u,(row+(v+1)*.5)/4-1),lining,26,8.2);
      for(const h of [-.92,-.81,.63])cord(mesh,t=>apron(t,h),.006,trim,22);
    }
    const buckle=at(.79,.765,.045);
    bead(mesh,buckle,.046,brass);
    bead(mesh,[buckle[0]+.026,buckle[1]+.018,.765],.025,ink);
    // A worn, stitched belt pouch.
    const y=buyer?-.233:-.26;
    profile(mesh,.101,y,.617,[[0,.029,.058],[.023,.07,.085],[.126,.07,.088],[.166,.05,.07],[.17,0,0]],leather,18,8.2);
    profile(mesh,.101,y,.705,[[0,.076,.093],[.052,.075,.089],[.08,.06,.075]],[157,85,49],18,8.2);
    bead(mesh,[.179,y,.722],.015,brass);
  }
  function ruanSurface(y,z,lift){return skinAt(ruanSections,y,z,lift)}
  // Sample narrow ribbons on the cheek itself, so the lids follow the eyes even in profile.
  function faceRibbon(mesh,path,upper,lower,color,lift,n=16){
    function point(t,edge){const [y,z]=path(t);return ruanSurface(y,z+edge(t),lift);}
    for(let i=0;i<n;i++){
      const a=i/n,b=(i+1)/n;
      mesh.push({p:[point(a,lower),point(b,lower),point(b,upper),point(a,upper)],color,mat:9.35});
    }
  }
  function ruanFeatures(mesh,{read=0,scan=0,assess=0,bid=0}={}){
    const wave=t=>Math.sin(Math.PI*t),deep=[32,63,72];
    for(const side of [-1,1]){
      const nearLens=side===1;
      const squeeze=.31*read+(nearLens?-.13:.56)*assess+.20*bid;
      const center=t=>1.467+.050*t+.009*wave(t)-.009*read;
      const eye=t=>[side*(.046+.186*t),center(t)];
      const top=t=>.036*(1-squeeze)*wave(t),bottom=t=>-.029*(1-.20*assess)*wave(t);
      const eyeStart=mesh.length;
      faceRibbon(mesh,eye,t=>top(t)+.010*wave(t),t=>bottom(t)-.006*wave(t),deep,.008);
      faceRibbon(mesh,eye,top,bottom,[243,212,141],.014);
      // Define the iris relative to the lids. Even at full squint the pupil stays inside the eye.
      const gaze=.44+side*(-.19*read+.30*scan+.16*assess+.105*bid);
      const down=-.59*read+.13*assess+.08*bid;
      function irisBand(offset,radius,high,low,color,lift){
        const u=t=>gaze+offset+radius*(2*t-1);
        const base=down*.021;
        const clip=(t,h)=>Math.max(bottom(u(t))+.001,Math.min(top(u(t))-.001,h));
        faceRibbon(mesh,t=>eye(u(t)),t=>clip(t,base+high*wave(t)**.55),
          t=>clip(t,base-low*wave(t)**.55),color,lift);
      }
      irisBand(0,.205,.041,.036,ink,.018);
      irisBand(0,.178,.036,.033,[42,172,159],.022);
      irisBand(0,.098,.036,.03,[10,26,42],.026);
      irisBand(side*.068,.044,.018,-.003,[249,250,221],.031);
      irisBand(-side*.089,.021,-.009,.015,[234,240,207],.031);
      for(let i=eyeStart;i<mesh.length;i++)mesh[i].mat=9.2+.1*(1.49-1.22)*villagers.ruan.faceHeight;
      const browLift=(nearLens?.035:-.024)*assess+(nearLens?.019:-.004)*bid;
      faceRibbon(mesh,t=>[side*(.039+.188*t),1.506+.054*t+.011*wave(t)+(nearLens?.008:0)
        +browLift*(1-.6*t)-.009*read],t=>.019*wave(t),t=>-.004*wave(t),[42,99,102],.010);
    }
    const smile=t=>[(t-.5)*(.155-.025*read),1.36+.010*(2*t-1)**2+.008*t
      -.012*read*t+.023*bid*t*t-.007*assess*(1-t)];
    faceRibbon(mesh,smile,t=>(.004+.004*bid)*wave(t),t=>(-.005-.003*read)*wave(t),[48,76,76],.009);
  }
  function ruanFace(mesh){
    const skin=villagers.ruan.skin,gold=[235,183,100],pearl=[199,232,199],sections=ruanSections;
    const front=ruanSurface,wave=t=>Math.sin(Math.PI*t);
    sculpt(mesh,sections,skin);
    for(const side of [-1,1]){
      for(let j=0;j<2;j++)faceRibbon(mesh,t=>[side*(.122+j*.020+.096*t),1.412-j*.018+.048*t*t],
        t=>.006*wave(t),t=>-.006*wave(t),pearl,.009);
      for(let i=0;i<5;i++)bead(mesh,front(side*(.063+.019*i),1.422+.008*Math.cos(i),.005),.004+.001*(i%2),gold);
      const root=[-.012,side*.205,1.47];
      plume(mesh,root,[-.315,side*.463,1.747],.088,[214,88,68],gold);
      plume(mesh,root,[-.337,side*.50,1.572],.079,[195,69,74],gold);
      plume(mesh,root,[-.279,side*.373,1.38],.056,[148,54,69],gold);
      const gem=[.023,side*.246,1.426];
      bead(mesh,gem,.018,gold);
      const l=side<0?.164:.096;
      cord(mesh,t=>[gem[0]+.021*t,gem[1]+side*.012*t,gem[2]-t*l],.004,gold,4);
      bead(mesh,[.044,side*.258,gem[2]-l],.016,pearl,1.7);
      ribbon(mesh,(t,k)=>front(side*(.012+t*.017),1.425+.009*t+k*.004*wave(t),.007),ink,9);
      // A filigree brow band follows the swept crest.
      cord(mesh,t=>front(side*t*.189,1.574+.055*wave(t*.85)-.03*t,.007),.004,gold,20);
      for(let i=0;i<4;i++)bead(mesh,front(side*(.04+.027*i),1.621+.026*wave(i*.23),.006),.005,pearl);
    }
    bead(mesh,front(0,1.584,.006),.019,gold,1.6);
    bead(mesh,front(0,1.584,.02),.012,[42,155,142],1.5);
    const rim=a=>front(.136+.099*Math.cos(a),1.489+.040*Math.cos(a)+.061*Math.sin(a),.030);
    for(let i=0;i<32;i++)beam(mesh,rim(i*Math.PI/16),rim((i+1)*Math.PI/16),.0055,gold);
    beam(mesh,rim(.10),[-.105,.261,1.532],.008,gold);
    // Three overlapping, swept crown blades have a rolled leading edge and a raked tip.
    for(let blade=0;blade<3;blade++){
      const mid=blade===1,side=blade-1;
      const rib=(t,v)=>[.133-.50*t-.052*v+.022*side,.081*side+.137*t+(.086-.034*t)*v*Math.sin(Math.PI*t),
        1.59+.145*Math.sin(Math.PI*t)+.158*t+(mid?.093:.060)*v*Math.sin(Math.PI*t)-.044*Math.abs(side)];
      for(let i=0;i<16;i++){
        const a=i/16,b=(i+1)/16;
        for(const [low,high,color] of [[-1,0,[151,72,78]],[0,1,mid?[234,145,102]:[196,103,91]]]){
          mesh.push({p:[rib(a,low),rib(b,low),rib(b,high),rib(a,high)],color});
        }
        beam(mesh,rib(a,1),rib(b,1),.006,[246,182,126]);
      }
    }
  }
  function resident(faces,id){
    const look=villagers[id],{coat,skin}=look,mesh=[];
    if(id==='ruan'){
      ruanMantle(mesh);
      const headStart=mesh.length;
      ruanFace(mesh);
      finishResident(faces,id,mesh,headStart);
      return;
    }
    const trunk=[[.47,.235,.285],[.53,.24,.287],[.65,.224,.257],[.78,.186,.232],[.96,.21,.286],[1.13,.197,.32],[1.24,.12,.185]];
    if(id==='heru')trunk.splice(0,4,[.49,.19,.235],[.57,.255,.26],[.70,.263,.28],[.82,.236,.265]);
    if(id==='carrier')trunk.splice(0,4,[.57,.182,.22],[.66,.191,.223],[.78,.185,.23],[.89,.209,.268]);
    if(id==='buyer')trunk.splice(0,4,[.63,.196,.298],[.69,.182,.261],[.77,.158,.223],[.84,.162,.231]);
    profile(mesh,0,0,0,trunk,coat,30);
    const facing=[106,164,157];
    if(id==='buyer')profile(mesh,0,0,0,[[1.10,.203,.326],[1.14,.222,.341],[1.18,.213,.32],[1.23,.15,.24],[1.255,.115,.19]],facing,24);
    const belt=trunk[3];
    profile(mesh,0,0,0,[[belt[0]-.024,belt[1]+.012,belt[2]+.013],[belt[0]+.024,belt[1]+.012,belt[2]+.013]],dark,28);
    workwear(mesh,id,trunk);
    if(id==='buyer'){
      for(const side of [-1,1])for(let j=0;j<12;j++){
        const panel=(k,bottom)=>{
          const a=(.13+k*.071)*Math.PI;
          const hem=.57+.045*Math.cos(a*3);
          return [Math.cos(a)*(bottom?.30:.184)-(bottom?.095:0),side*Math.sin(a)*(bottom?.39:.24),bottom?hem:.82];
        };
        mesh.push({p:[panel(j,false),panel(j+1,false),panel(j+1,true),panel(j,true)],color:j===1?look.fin:coat});
        beam(mesh,panel(j,true),panel(j+1,true),.012,[158,192,184]);
      }
    }
    if(id==='buyer'){
      for(let row=0;row<2;row++){
        const strand=t=>{
          const a=(t-.5)*2.9;
          return [.253*Math.cos(a),.343*Math.sin(a),1.205-.167*Math.sin(t*Math.PI)-.043*row];
        };
        cord(mesh,strand,.005,brass,24);
        for(let i=0;i<13;i++)bead(mesh,strand((i+1)/14),i===6?.021:.008,i%2?brass:shell,i===6?1.63:1.1);
      }
      // The wrap crosses the chest and falls over just one shoulder, exposing the opposite arm.
      const top=[173,202,179];
      const wrap=(u,hem)=>{
        const a=u*2*Math.PI,s=Math.sin(a),c=Math.cos(a),sweep=(1+s)*.5;
        const r=hem?.185+.098*sweep:.132;
        return [c*r,s*(r+(hem?.10:.045)),hem?1.12-.30*sweep:1.252];
      };
      for(let i=0;i<32;i++){
        const u=i/32,v=(i+1)/32,a=wrap(u,true),b=wrap(v,true);
        mesh.push({p:[a,b,wrap(v,false),wrap(u,false)],color:[73,129,130]});
        beam(mesh,a,b,.010,top);
      }
    }
    const headStart=mesh.length;
    if(id!=='carrier'){
      villageFace(mesh,id);
      finishResident(faces,id,mesh,headStart);
      return;
    }
    sculpt(mesh,skulls.fisher,skin);
    for(const side of [-1,1]){
      bead(mesh,[.17,.186*side,1.476],.041,ink);
      bead(mesh,[.199,.188*side,1.476],.023,brass);
      plume(mesh,[.015,side*.215,1.45],[-.34,side*.32,1.54],.088,look.fin,shell);
    }
    finishResident(faces,id,mesh,headStart);
  }
  function finishResident(faces,id,mesh,headStart){
    const look=villagers[id],coat=look.coat;
    const rig=builds[id];
    for(const [i,f] of mesh.entries()){
      const head=i>=headStart;
      const width=z=>blend(rig.waist,look.shoulders,ease(z,.74,1.12));
      faces.push({head,color:f.color,mat:f.mat||(f.color===coat?8:9),
        normals:f.normals?.map(([a,b,c],k)=>head?[a,b/look.width,c/look.faceHeight]:
          [a/rig.depth,b/width(f.p[k][2]),c*.56/(rig.neck-rig.hip)]),
        p:f.p.map(([a,b,z])=>head?[a,b*look.width,(z-1.22)*look.faceHeight]:
          [a*rig.depth,b*width(z),bodyHeight(rig,z)])});
    }
  }
  // Materials used by the market, pottery and riverside workshops.
  const wood=12.65,glaze=13.2,reed=14.38,cloth=14,lamp=13.38;
  const oak=[132,75,48],umber=[70,44,36],navy=[31,62,74],jade=[36,133,130],saffron=[224,137,64];
  function block(faces,box,origin,yaw){
    return (x,y,z,l,w,h,color,mat=wood)=>{
      const first=faces.length;
      box(faces,origin,yaw,x,y,z,l,w,h,color);
      for(let i=first;i<faces.length;i++)faces[i].mat=mat;
    };
  }
  function turned(faces,[x,y,z],sections,color,mat=13,n=20){
    profile(faces,x,y,z,sections.map(([h,r])=>[h,r,r]),color,n,mat);
  }
  function lantern(faces,[x,y,z],s){
    const base=[x,y,z];
    const spin=(path,tone,mat)=>turned(faces,base,path.map(([h,r])=>[h*s,r*s]),tone,mat,12);
    spin([[0,0],[.06,.10],[.11,.115],[.125,.081]],navy,13);
    spin([[.1,.085],[.16,.13],[.33,.13],[.41,.082]],[255,175,74],lamp);
    spin([[.385,.102],[.405,.153],[.445,.124],[.495,.054],[.5,0]],copper,13);
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3;
      beam(faces,[x+.109*s*Math.cos(a),y+.109*s*Math.sin(a),z+.1*s],
        [x+.144*s*Math.cos(a),y+.144*s*Math.sin(a),z+.405*s],.009*s,umber,4);
    }
    for(const h of [.14,.34])spin([[h,.135],[h+.014,.135]],brass,13);
  }
  function pot(faces,[x,y,z],scale,style){
    const body=[jade,[185,81,43],[41,83,114]][style],trim=style===1?navy:shell;
    const [w,h]=[[.17,.44],[.193,.31],[.139,.54]][style];
    const r=w*scale,t=h*scale;
    const shape=(path,tone,mat=glaze)=>turned(faces,[x,y,z],path.map(([a,b])=>[a*t,b*r]),tone,mat,24);
    shape([[0,.53],[.055,.62],[.115,.62],[.29,.87],[.495,1],[.64,.965],[.75,.8],
      [.84,.51],[.92,.50],[.936,.59],[.977,.61],[1,.56],[1,.434]],body);
    shape([[1,.434],[.83,.43],[.65,.79],[.56,0]],dye(body,ink,.72),12);
    shape([[.045,.62],[.077,.65],[.10,.636],[.12,.63]],brass,13);
    shape([[.94,.604],[.98,.62],[1,.575],[1.005,.43]],trim);
    shape([[.344,.925],[.506,1.017],[.632,.99]],trim);
    shape([[.38,.956],[.498,1.025],[.60,1.009]],navy);
    const point=(u,v)=>[x+r*1.033*Math.cos(u),y+r*1.033*Math.sin(u),z+t*v];
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12;
      faces.push({p:[point(a,.49),point(a+.13,.594),point(a+.262,.49),point(a+.13,.394)],color:i%2?brass:body,mat:glaze});
    }
    for(const side of [-1,1]){
      if(style===1&&side<0)continue;
      cord(faces,u=>[x+side*r*(.48+.786*Math.sin(2.55*u)),y,z+t*(.897-.45*u)],r*.099,body,10);
    }
  }
  function wovenBasket(faces,x,y,z){
    const spin=(path,color,mat=reed)=>turned(faces,[x,y,z],path,color,mat,22);
    spin([[0,.31],[.04,.338],[.28,.385],[.59,.443],[.64,.456],[.656,.415],[.62,.402],[.09,.281],[.08,0]],[188,119,62]);
    for(const h of [.04,.18,.24,.48,.57,.62]){
      const r=.337+.19*h;
      spin([[h-.016,r-.015],[h,r+.011],[h+.025,r+.008],[h+.034,r-.012]],h===.18||h===.57?navy:[216,151,87]);
    }
    for(let k=0;k<18;k++){
      const a=k*Math.PI/9,c=Math.cos(a),s=Math.sin(a);
      beam(faces,[x+.34*c,y+.34*s,z+.03],[x+.454*c,y+.454*s,z+.63],.011,[119,72,42],4);
    }
    for(const sign of [-1,1])cord(faces,t=>[x+sign*.447,y+.113*Math.cos(t*Math.PI),z+.54+.19*Math.sin(t*Math.PI)],.022,umber,10);
  }
  // Ruan's astrolabe shares the compass rose on the chart clasp.
  function counter(faces,height,box,x,y,z){
    const part=block(faces,box,[x,y,z],0);
    const at=(u,v,h)=>[x+u,y+v,z+h];
    for(let i=-5;i<=5;i++)part(0,i*.315,-.085,3.56,.304,.144,dye(oak,umber,.22+.09*Math.cos(i*4)));
    for(const side of [-1,1]){
      part(0,side*1.708,-.19,3.6,.076,.26,umber);
      for(const dx of [-1.68,0,1.68]){
        const foot=height(x+dx,y+side*1.62)-z-.26;
        if(foot<0)part(dx,side*1.62,foot,.17,.17,-foot,umber);
      }
    }
    part(.55,0,.04,.56,2,.845,navy,13);
    for(const h of [.09,.767,.85])part(.56,0,h,.617,2.042,.053,h===.767?brass:umber,13);
    for(let i=-5;i<=5;i++)part(.844,i*.17,.172,.03,.159,.576,dye(oak,copper,.15+.075*i));
    for(const side of [-1,1]){
      part(.55,side*.943,.103,.651,.11,.77,umber);
      for(const h of [.145,.696])part(.55,side*.943,h,.67,.134,.067,brass,13);
    }
    part(.55,0,.891,.74,2.135,.077,[170,101,61]);
    part(.919,0,.902,.018,2.13,.026,brass,13);
    // Embroidered runner folds over the front of the counter.
    part(.56,0,.968,.741,.784,.007,navy,cloth);
    part(.935,0,.204,.017,.784,.773,navy,cloth);
    for(const h of [.239,.292,.825])part(.947,0,h,.014,.755,.014,brass,cloth);
    for(const sign of [-1,1])part(.947,sign*.352,.222,.014,.019,.753,saffron,cloth);
    const pivot=(t,r,u=.96)=>at(u,Math.sin(t)*r,.563+Math.cos(t)*r);
    for(const r of [.178,.221])cord(faces,t=>pivot(t*2*Math.PI,r),.007,brass,32);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      faces.push({p:[pivot(a,i%2?.127:.254),pivot(a-.65,.057),pivot(a,0),pivot(a+.65,.057)],color:i%2?saffron:shell,mat:13});
    }
    bead(faces,at(.974,0,.563),.034,jade);
    for(let i=-7;i<=7;i++)beam(faces,at(.94,i*.049,.218),at(.94,i*.049,.15-.02*(i%2)),.009,brass,4);
    // Charts and book spines stay below the conversation camera.
    for(let i=0;i<3;i++){
      part(.56,.693,.971+i*.043,.365,.412,.041,[navy,umber,copper][i]);
      part(.743,.693,.978+i*.043,.008,.353,.022,shell,14);
    }
    part(.539,0,.979,.36,.542,.008,[230,194,135],14);
    for(let i=0;i<4;i++)cord(faces,t=>at(.43+.059*i+.031*Math.sin(t*7+i),-.24+.48*t,.989),.003,oak,9);
    const hub=at(.537,.684,1.313);
    turned(faces,at(.537,.684,1.10),[[0,.147],[.021,.15],[.05,.076],[.08,.036],[.13,.03]],brass);
    for(let i=0;i<3;i++){
      const a=i*1.01+.28,r=.148+.023*i;
      cord(faces,t=>[hub[0]+r*Math.sin(a)*Math.cos(t*6.283),hub[1]+r*Math.cos(a)*Math.cos(t*6.283),hub[2]+r*Math.sin(t*6.283)],.008,brass,24);
    }
    turned(faces,hub,[[-.091,.005],[-.06,.069],[0,.09],[.063,.065],[.09,.004]],jade,glaze);
    lantern(faces,at(.52,-.834,.97),.93);
    for(let i=0;i<3;i++){
      const p=at(.342+.168*i,-.547,.968);
      turned(faces,p,[[0,.06],[.035,.069],[.184,.069],[.214,.04],[.242,.04]],i===1?jade:navy,glaze,12);
      turned(faces,p,[[.228,.05],[.263,.051],[.263,0]],brass,13,12);
      turned(faces,p,[[.079,.071],[.132,.071]],i===1?shell:saffron,14,12);
    }
  }
  function build(faces,height,box,waterLevel=-1.7){
    for(const [i,[dx,dy,r]] of houses.entries()){
      const x=market.x+dx,y=market.y+dy,ground=height(x,y);
      const door=Math.atan2(-dy,-dx);
      const replacement=WorldAssets.get('buildings','house'+i)||WorldAssets.get('buildings','house');
      if(replacement){WorldAssets.place(faces,replacement,x,y,ground,door);continue}
      const z=Math.max(ground,waterLevel+.22);
      const body=shells[i%shells.length],roof=i%2?teal:copper;
      const wallTop=1.95+(i===1?.58:i===3?.33:0),crown=i%2?.98:1.38;
      profile(faces,x,y,z,[[-1.7,r*.90,r*.91],[.08,r*1.02,r*1.02],[.38,r,r],[wallTop,r*.96,r*.96]],body,30,12);
      for(let band=0;band<5;band++){
        const lo=band/5,hi=(band+1)/5,outer=t=>r*(1.12-.94*t**1.5);
        const ring=(t,a,lip)=>[x+(outer(t)+lip)*Math.cos(a),y+(outer(t)+lip)*Math.sin(a),z+wallTop+t*crown];
        for(let k=0;k<28;k++){
          const a=(k+band*.5)*Math.PI/14,b=a+Math.PI/14;
          const patina=.86+.17*(.5+.5*Math.sin(27*k+band*8+i));
          const color=roof.map(v=>Math.round(v*patina));
          faces.push({p:[ring(lo,a,.07),ring(lo,b,.07),ring(hi,b,0),ring(hi,a,0)],color,mat:13});
          const e=ring(lo,a,.07),f=ring(lo,b,.07);
          faces.push({p:[e,f,[f[0],f[1],f[2]-.072],[e[0],e[1],e[2]-.072]],color:dark});
        }
      }
      const chimney=z+wallTop+crown;
      profile(faces,x,y,chimney,[[-.1,r*.2,r*.2],[.13,.31,.31],[.18,.24,.24],[.36+i*.065,.24,.24]],dark,18,13);
      profile(faces,x,y,chimney,[[.30+i*.065,.37,.37],[.39+i*.065,.36,.36],[.51+i*.065,.07,.07],[.51+i*.065,0,0]],roof,18,13);
      for(const h of [.55,1.74])turned(faces,[x,y,z+h],[[-.023,r*.96],[0,r*1.018],[.074,r*1.018],[.088,r*.96]],dark,13,40);
      const plank=block(faces,box,[x,y,z],door);
      plank(r*.98,0,-.26,.22,1.19,1.96,umber);
      for(let k=0;k<8;k++)plank(r+.10,(k-3.5)*.121,-.09,.036,.114,1.66,dye(oak,roof,.35+.13*Math.sin(k*4)));
      for(const h of [.22,1.28,1.51])plank(r+.13,0,h,.052,1.08,.072,navy,13);
      plank(r+.18,0,-.12,.48,1.37,.21,[134,108,86],12);
      plank(r*1.025,0,1.67,.45,1.47,.10,roof,13);
      for(let k=1;k<8;k++){
        const a=door+k*Math.PI/4;
        box(faces,[x,y,z],a,r*.98,0,.06,.09,.09,1.75,copper);
        if(k%2){
          const window=block(faces,box,[x,y,z],a);
          window(r,0,.91,.13,.94,.67,umber);
          window(r+.07,0,.964,.04,.81,.535,[245,161,87],lamp);
          for(const m of [-.32,-.16,0,.16,.32])window(r+.10,m,.965,.047,.029,.535,navy,13);
          for(const h of [.91,1.34,1.555])window(r+.09,0,h,.204,.985,.038,oak);
          window(r+.147,0,1.58,.39,1.12,.085,roof,13);
        }
      }
      const porch=(f,s,h)=>[x+f*Math.cos(door)-s*Math.sin(door),y+f*Math.sin(door)+s*Math.cos(door),z+h];
      if(ground<z){
        for(let k=0;k<5;k++)plank(r+.09+.168*k,0,-.096,.161,1.74,.117,dye(oak,umber,.1*k));
        for(const s of [-.77,.77])plank(r+.38,s,-.186,.942,.118,.107,umber);
      }
      for(const s of [-.77,.77]){
        const p=porch(r+.67,s,0);
        beam(faces,[p[0],p[1],height(p[0],p[1])-.24],porch(r+.67,s,1.76),.052,umber);
        for(const h of [.23,1.41,1.61])turned(faces,porch(r+.67,s,h),[[0,.063],[.065,.063]],brass,13,10);
        plank(r+.094,s*.719,-.02,.165,.117,1.71,roof,13);
        bead(faces,porch(r+.162,s*.16,.857),.044,brass);
      }
      plank(r-.017,-.852,.86,.19,.253,.09,umber);
      lantern(faces,porch(r+.034,-.852,.945),.95);
      sail(faces,[porch(r-.14,-.82,2.02),porch(r-.14,.82,2.02),porch(r+.70,.82,1.78),porch(r+.70,-.82,1.78)],[roof,roof,body,roof]);
      // Glazed river motifs and a dark stone plinth follow the shell around the bank.
      for(let j=0;j<36;j++){
        const onWall=(u,h,rad)=>[x+rad*Math.cos(u),y+rad*Math.sin(u),z+h];
        const a=j*Math.PI/18,b=a+Math.PI/18;
        const base=[onWall(a,-1.32,r*.92),onWall(b,-1.32,r*.92),onWall(b,.21,r*1.025),onWall(a,.21,r*1.025)];
        faces.push({p:base,color:j%4?[102,92,77]:[115,103,86],mat:15});
        const rad=r*1.016+.035;
        faces.push({p:[onWall(a,1.75,rad),onWall(b,1.75,rad),onWall(b,1.88,rad),onWall(a,1.88,rad)],color:teal,mat:13});
        faces.push({p:[onWall(a,1.85,rad+.012),onWall(b,1.85,rad+.012),onWall((a+b)/2,1.77,rad+.012)],color:[214,172,111],mat:13});
      }
      if(i===0||i===3){
        // A potter's drying gallery occupies the shaded side of the house.
        const sideDoor=door+Math.PI*.76;
        const place=(f,s,h)=>[x+f*Math.cos(sideDoor)-s*Math.sin(sideDoor),y+f*Math.sin(sideDoor)+s*Math.cos(sideDoor),z+h];
        const shelf=block(faces,box,[x,y,z],sideDoor);
        for(const s of [-1.11,1.11]){
          for(const f of [r+.11,r+.94]){
            const p=place(f,s,0);
            beam(faces,[p[0],p[1],height(p[0],p[1])-.14],place(f,s,f>r+.5?2.04:2.32),.067,umber);
            for(const h of [.45,1.04,1.86])turned(faces,place(f,s,h),[[0,.076],[.063,.076]],brass,13,10);
          }
          beam(faces,place(r+.94,s,1.60),place(r+.40,s,2.185),.037,oak);
        }
        const lip=[place(r-.27,-1.28,2.41),place(r-.27,1.28,2.41),place(r+1,1.28,2.04),place(r+1,-1.28,2.04)];
        sail(faces,lip,[[147,74,46],[169,95,52],[195,150,87],[144,73,46],[154,82,48]]);
        for(const h of [.55,1.14]){
          shelf(r+.5,0,h,.91,2.28,.086,oak);
          shelf(r+.951,0,h+.015,.03,2.27,.039,brass,13);
          shelf(r+.46,0,h+.086,.64,2.16,.009,navy,cloth);
          for(const s of [-1.09,1.09])shelf(r+.51,s,h-.08,.924,.085,.08,umber);
          for(let j=-2;j<=2;j++){
            const [px,py,pz]=place(r+.41,j*.41,h+.095),s=.80+.19*Math.cos(j+i+h*9);
            pot(faces,[px,py,pz],s,(j+i+3)%3);
          }
        }
      }
      if(i===1||i===4){
        const top=z+wallTop+crown;
        for(const sign of [-1,1]){
          const ventX=x+r*.59,ventY=y+sign*.42;
          profile(faces,ventX,ventY,top-.57,[[0,.20,.20],[1.18,.16,.16],[1.26,.22,.22],[1.33,.21,.21],[1.33,.13,.13]],copper,18,13);
        }
      }
    }
    const [dx,dy,r]=tank,x=market.x+dx,y=market.y+dy,z=height(x,y);
    const cistern=WorldAssets.get('buildings','cistern')||WorldAssets.get('props','cistern');
    if(cistern)WorldAssets.place(faces,cistern,x,y,z);
    else{
      turned(faces,[x,y,z],[[-1.3,r],[.28,r],[.37,r*.97],[2.76,r*.97],[2.93,r*.943],[3.14,r*.74],[3.24,.51],[3.24,0]],teal,13,40);
      for(const h of [.35,1.65,2.8]){
        turned(faces,[x,y,z+h],[[-.03,r-.08],[0,r+.034],[.131,r+.034],[.16,r-.10]],navy,13,40);
        turned(faces,[x,y,z+h],[[.094,r+.039],[.119,r+.039]],brass,13,40);
      }
      const radial=(a,h,d)=>[x+Math.cos(a)*d,y+Math.sin(a)*d,z+h];
      for(let k=0;k<20;k++){
        const a=k*Math.PI/10,post=block(faces,box,[x,y,z],a);
        post(r-.028,0,.39,.061,.049,2.42,k%5===0?copper:navy,13);
        for(const h of [.411,1.713,2.855])bead(faces,radial(a,h,r+.042),.026,brass);
        beam(faces,radial(a,2.91,1.406),radial(a,3.251,.465),.024,brass,5);
      }
      for(const a of [2.36,3.77]){
        const gauge=block(faces,box,[x,y,z],a);
        gauge(1.456,0,.58,.113,.29,1.912,navy,13);
        for(let j=0;j<14;j++){
          gauge(1.52,.037,.69+j*.117,.014,.101,.085,j<9?[92,223,213]:[48,97,103],j<9?lamp:13);
          gauge(1.52,-.067,.69+j*.117,.017,j%3?.041:.09,.023,brass,13);
        }
        for(const h of [.56,2.43])gauge(1.481,0,h,.116,.34,.089,copper,13);
      }
      for(const a of [1.99,3.48,4.52]){
        const p=radial(a,-.33,1.565);
        turned(faces,p,[[0,.096],[3.234,.096],[3.3,.081]],copper,13,12);
        for(const h of [.45,1.92,3.08])turned(faces,p,[[h,.127],[h+.081,.127]],brass,13,12);
        beam(faces,radial(a,2.92,1.565),radial(a,2.92,1.21),.095,navy,10);
      }
      for(const s of [-.28,.28])beam(faces,[x+.5+s,y-1.38,z-.15],[x+.5+s,y-1.38,z+3.48],.048,copper);
      for(let j=0;j<10;j++)beam(faces,[x+.22,y-1.38,z+.18+j*.32],[x+.78,y-1.38,z+.18+j*.32],.029,dark);
      profile(faces,x,y,z,[[3.13,.50,.50],[3.42,.35,.35],[4.6,.20,.20],[4.72,.28,.28]],copper,20,13);
      beam(faces,[x,y,z+4.55],[x-.71,y,z+4.55],.095,dark);
    }
    const tapZ=height(28.75,y)+1.52;
    beam(faces,[x-1.31,y,tapZ+.08],[x-1.8,y,tapZ+.08],.082,copper,16);
    beam(faces,[x-1.38,y,tapZ+.08],[x-1.51,y,tapZ+.08],.159,brass,16);
    turned(faces,[x-1.8,y,tapZ],[[-.11,.065],[-.07,.091],[.1,.091],[.16,.06],[.16,0]],brass);
    turned(faces,[x-1.61,y,tapZ],[[.09,.063],[.33,.043],[.357,0]],navy);
    const valve=t=>[x-1.61+.17*Math.cos(t*2*Math.PI),y+.17*Math.sin(t*2*Math.PI),tapZ+.31];
    cord(faces,valve,.026,[186,59,33],20);
    for(let k=0;k<3;k++)beam(faces,valve(k/6),valve(.5+k/6),.014,copper);
    const basinX=25.65,basinY=12.3,basinZ=height(basinX,basinY);
    profile(faces,basinX,basinY,basinZ,[[-.25,.32,.34],[.48,.46,.48],[.52,.46,.48],[.52,.39,.41],[.16,.27,.29]],shells[1]);
    turned(faces,[basinX,basinY,basinZ],[[.32,.35],[.32,0]],[79,169,175],5,24);
    turned(faces,[basinX,basinY,basinZ],[[.41,.475],[.49,.49],[.536,.467],[.536,.39],[.47,.386]],jade,glaze,28);
    // Woven baskets surround the bundles as they are picked up and put away.
    wovenBasket(faces,26.07,16.45,height(26.07,16.45)-.067);
    const stock=[];
    wovenBasket(stock,0,0,0);
    // Keep the basket on the shelf, clear of the vendor's torso.
    const shelfZ=height(29,14.5)+.755;
    for(const f of stock)faces.push({...f,p:f.p.map(([a,b,h])=>[28.51+.62*a,14.32+.51*b,shelfZ+.37*h])});
    // Low market tables are set out between the homes, leaving the central lane open.
    for(const side of [-1,1]){
      const x=market.x-3,y=market.y+side*3.8,z=Math.max(height(x,y),waterLevel-.11);
      const part=block(faces,box,[x,y,z],0);
      for(const u of [-.73,.73])for(const v of [-.29,.29]){
        const base=Math.min(.1,height(x+u,y+v)-z-.42);
        part(u,v,base,.145,.145,.68-base,umber);
        part(u,v,.45,.128,.128,.067,brass,13);
        beam(faces,[x+u,y+v,z+.218],[x+u*.45,y+v,z+.644],.043,oak);
      }
      for(let k=0;k<5;k++)part(0,(k-2)*.16,.65,1.84,.153,.09,dye(oak,copper,k/5));
      for(const sign of [-1,1]){
        part(0,sign*.315,.509,1.59,.075,.115,umber);
        part(sign*.89,0,.628,.067,.804,.12,copper,13);
      }
      part(0,0,.741,1.67,.621,.012,navy,cloth);
      for(const sign of [-1,1])part(0,sign*.271,.754,1.66,.018,.005,brass,cloth);
      if(side>0){
        for(const u of [-.73,.73]){
          part(u,0,.088,.171,.794,.104,umber);
          for(const v of [-.29,.29])part(u,v,.205,.155,.151,.063,copper,13);
        }
        for(let k=0;k<3;k++)pot(faces,[x+(k-1)*.536,y+.047*Math.cos(k*3),z+.755],1.07,k);
      }else pot(faces,[x+.63,y,z+.755],.72,1);
    }
    // Flat paving follows the same terrain that the player walks on.
    for(let i=0;i<19;i++){
      const x=market.x-16+i*.88,y=market.y-.1*(market.x-x);
      for(const side of [-1,1]){
        const p=[[x-.39,y+.76*side],[x+.39,y+.76*side],[x+.39,y+.05*side],[x-.39,y+.05*side]];
        if(side<0)p.reverse();
        const rim=p.flatMap(([a,b],j)=>[3,1].map(off=>{
          const [c,d]=p[(j+off)%4],t=.045+.028*Math.sin(i+j);
          return [blend(a,c,t),blend(b,d,t)];
        }));
        const top=rim.map(([a,b])=>[a,b,height(a,b)+.061]);
        const centre=[x,y+.405*side,height(x,y+.405*side)+.072];
        for(let j=0;j<8;j++){
          const a=top[j],b=top[(j+1)%8];
          faces.push({p:[centre,b,a],color:i%3?[165,147,122]:[192,159,128],mat:15},
            {p:[a,b,[b[0],b[1],b[2]-.105],[a[0],a[1],a[2]-.105]],color:[104,83,67],mat:15});
        }
      }
    }
    // Dyed awnings and suspended drying lines mark the route from the bank to the stalls.
    const awning=(name,points,palette)=>{
      const elevation=Math.max(...points.map(([a,b])=>height(a,b)));
      const tips=points.map(([a,b,h])=>[a,b,elevation+h]);
      const replacement=WorldAssets.get('buildings',name);
      if(replacement){
        const x=points.reduce((sum,p)=>sum+p[0],0)/points.length,y=points.reduce((sum,p)=>sum+p[1],0)/points.length;
        WorldAssets.place(faces,replacement,x,y,height(x,y));return tips;
      }
      for(const [i,tip] of tips.entries()){
        const [x,y,z]=tip;
        beam(faces,[x,y,height(x,y)-.2],tip,.064,umber,10);
        for(const h of [-.59,-.51,-.14,0])turned(faces,[x,y,z+h],[[0,.082],[.057,.082]],brass,13,10);
        const sign=i<2?1:-1;
        beam(faces,[x,y,z-.52],[x,y+.45*sign,z-.095],.036,oak);
        beam(faces,[x,y,z-.09],[x,y+.51*sign,z-.09],.038,oak);
        if(i%2===0){
          beam(faces,[x,y+.38*sign,z-.17],[x,y+.38*sign,z-.38],.013,umber);
          lantern(faces,[x,y+.38*sign,z-.836],.94);
        }
      }
      sail(faces,tips,palette);
      return tips;
    };
    const counterTop=awning('counterAwning',[[30.4,16.6,3.15],[33.7,16.6,3.35],[33.7,20.0,3.18],[30.4,20.0,2.94]],
      [[167,82,51],[189,110,61],[215,164,98],[184,97,54]]);
    const arcadeTop=awning('arcadeAwning',[[20.4,15.1,2.96],[24.9,14.85,2.88],[25.6,19.65,2.62],[22.0,19.8,2.95]],
      [[54,101,99],[72,133,125],[198,166,104],[69,121,114],[65,113,109],[65,113,109]]);
    const lineStart=arcadeTop[1],lineEnd=counterTop[0];
    const hanging=u=>lineStart.map((v,k)=>blend(v,lineEnd[k],u)-(k===2?.48*Math.sin(u*Math.PI):0));
    for(let i=0;i<12;i++){
      const a=hanging(i/12),b=hanging((i+1)/12);beam(faces,a,b,.022,dark);
      if(i%2===0)faces.push({p:[a,b,[b[0]-.1,b[1]+.12,b[2]-.43]],mat:14,color:i%4?teal:[204,135,69]});
    }
    // Floats and netting identify the river landing from the street.
    // The eastern rack is beyond both the outcrop and the roundhouse eaves.
    for(const [rackX,rackY] of [[22.4,20.35],[45.6,19.74]]){
      const top=height(rackX,rackY)+1.76;
      const node=(i,j)=>{
        const x=rackX+i*.23+.10*(j%2),u=i/12;
        return [x,rackY+.14*Math.sin(Math.PI*u+j*.16),top-.25*j-.29*Math.sin(Math.PI*u)];
      };
      for(const i of [0,12]){
        const [x,y]=node(i,0);beam(faces,[x,y,height(x,y)-.24],[x,y,top+.23],.062,umber);
        for(const h of [-.16,-.085,.074])turned(faces,[x,y,top+h],[[0,.076],[.052,.076]],saffron,reed,10);
        turned(faces,[x,y,top+.20],[[0,.086],[.051,.087],[.085,.004]],jade,glaze,10);
      }
      for(let i=0;i<12;i++){
        beam(faces,node(i,0),node(i+1,0),.032,copper);
        if(i%3===1){
          const p=node(i,0);
          turned(faces,p,[[-.126,.024],[-.082,.078],[0,.105],[.074,.083],[.122,.026],[.122,0]],i%2?saffron:jade,glaze,12);
          turned(faces,p,[[-.023,.103],[0,.111],[.023,.103]],shell,14,12);
        }
        for(let j=0;j<4;j++){
          beam(faces,node(i,j),node(i,j+1),.014,[135,109,76],4);
          if(i>0)beam(faces,node(i,j),node(i+(j%2?1:-1),j+1),.014,[135,109,76],4);
        }
      }
    }
    // Clumps grow above the waterline. Short cut stalks alternate with flowering heads.
    for(let k=0;k<62;k++){
      const a=9+k*.68,b=20+5*Math.sin(a*.065)+2*Math.cos(a*.14)+(k%3?1:-1)*(2.45+.66*Math.sin(k*2.9));
      if(Math.hypot(a-29,b-22)<1.8)continue;
      for(let j=0;j<7;j++){
        const theta=k*2.1+j*2.4,dx=Math.cos(theta),dy=Math.sin(theta);
        const px=a+dx*.24,py=b+dy*.24,pz=height(px,py),h=.38+.42*(.5+.5*Math.sin(theta*6));
        const blade=(t,v)=>{
          const w=.052*(1-t*t)*v,len=(.17+.21*Math.sin(theta)**2)*t*t;
          return [px+dx*len+dy*w,py+dy*len-dx*w,pz-.07+h*(1.31*t-.31*t*t)-Math.abs(w)*.52];
        };
        for(const side of [-1,1])ribbon(faces,(t,v)=>blade(t,side*(v+1)*.5),side<0?[69,109,84]:j%3?[143,162,92]:[211,164,83],4,14.2);
        if(j===2&&k%3===0){
          beam(faces,[px,py,pz-.07],[px,py,pz+h+.23],.014,[109,116,67],4);
          turned(faces,[px,py,pz+h+.21],[[0,.019],[.048,.051],[.17,.029],[.23,0]],saffron,14.2,6);
        }
      }
    }
  }
  const skin=[87,151,141],water=[151,222,237],unit=[1,1,1];
  const models=new Map();
  let featureKey='',features;
  function expressionMesh(pose={}){
    const key=['read','scan','assess','bid'].map(k=>Math.round((pose[k]||0)*32)).join(',');
    if(key!==featureKey){
      const strips=[];
      ruanFeatures(strips,pose);
      features=[];
      finishResident(features,'ruan',strips,0);
      featureKey=key;
    }
    return features;
  }
  function model(name,pose){
    if(name==='carrier'&&typeof SloCarrierModel!=='undefined')SloCarrierModel.prepare();
    const replacement=WorldAssets.get('residents',name)||WorldAssets.get('props',name);
    if(replacement)return replacement;
    if(name==='expression.ruan')return expressionMesh(pose);
    if(models.has(name))return models.get(name);
    const mesh=[];
    const [part,id]=name.split('.');
    if(part==='gripLeft'||part==='gripRight')return model('cuff');
    if(id&&['boot','shoe','cuff'].includes(part))return model(part);
    if(villagers[name]||part==='head'){
      const owner=id||name,body=[];
      resident(body,owner);
      models.set(owner,body.filter(f=>!f.head));
      models.set('head.'+owner,body.filter(f=>f.head));
      return models.get(name);
    }else if(['sleeve','thigh','shank','forearm'].includes(part)){
      const coat=villagers[id].coat,skinTone=villagers[id].skin;
      const lower=part==='shank'||part==='forearm';
      const rings=lower?[[-1,.53,.57],[-.67,.88,.92],[-.29,1,1],[.32,.71,.75],[.84,.49,.54],[1,.46,.46]]:
        [[-1,.50,.53],[-.78,.91,.93],[-.34,1,1],[.32,.85,.90],[.86,.69,.75],[1,.58,.66]];
      if(part==='sleeve'&&id==='ruan')rings.splice(3,3,[.30,.96,.97],[.83,1.20,1.28],[1,.96,1.05]);
      if(part==='thigh'&&id==='carrier')rings.splice(1,2,[-.78,1.06,1.10],[-.30,1.12,1.15]);
      const fabric=part==='thigh'?coat.map(v=>Math.round(v*.65)):coat;
      profile(mesh,0,0,0,rings,part==='forearm'?skinTone:part==='shank'?dark:fabric,18,part==='forearm'?9.35:8.2);
      if(part==='sleeve'){
        const accent=id==='buyer'?[125,196,181]:id==='vendor'?[47,110,112]:[197,138,69];
        profile(mesh,0,0,0,[[-.69,.96,.97],[-.56,1.01,1.02],[-.43,1.03,1.04]],accent,18,8.2);
        profile(mesh,0,0,0,[[-.49,1.03,1.04],[-.43,1.04,1.05]],shell,18,9.4);
        if(id!=='ruan'){
          profile(mesh,0,0,0,[[.49,.84,.88],[.59,.906,.93],[.79,.87,.91],[.86,.74,.78]],dye(coat,ink,.5),18,8.2);
          profile(mesh,0,0,0,[[.69,.906,.94],[.76,.89,.925]],accent,18,8);
        }
      }
      if(part==='forearm'){
        profile(mesh,0,0,0,[[.065,.863,.895],[.14,.884,.93],[.42,.789,.819],[.49,.691,.739]],[74,50,44],18,8.2);
        for(const [z,r] of [[.104,.893],[.37,.825]])
          profile(mesh,0,0,0,[[z,r,r+.045],[z+.058,r-.012,r+.033]],brass,18,9.4);
      }
      if(id==='ruan'&&part==='sleeve'){
        profile(mesh,0,0,0,[[.69,1.155,1.201],[.79,1.199,1.265]],[60,122,128],18,8);
        profile(mesh,0,0,0,[[.79,1.199,1.265],[.83,1.211,1.291]],[219,173,104],18);
      }
      profile(mesh,0,0,0,[[.76,lower?.54:.76,lower?.60:.81],[.86,lower?.54:.76,lower?.60:.81]],lower?dark:fabric,16,8);
      // The limb renderer aims the local X axis at the next joint.
      for(const face of mesh){
        const axial=([x,y,z])=>[z,y,-x];
        face.p=face.p.map(axial);face.normals=face.normals?.map(axial);
      }
    }else if(name==='cuff'){
      profile(mesh,0,0,0,[[-1,.90,.9],[-.82,1,1],[.82,1,1],[1,.91,.91]],[99,62,44],18,8.2);
      for(const h of [-.89,.63])profile(mesh,0,0,0,[[h,1.025,1.025],[h+.25,1.025,1.025]],brass,18,9.4);
      for(const f of mesh){
        f.p=f.p.map(([x,y,z])=>[z,y,-x]);
        f.normals=f.normals.map(([x,y,z])=>[z,y,-x]);
      }
    }else if(name==='shoe'){
      profile(mesh,.04,0,0,[[-1,.96,.92],[-.74,1,.99],[-.57,.99,.95]],[63,57,52],18);
      profile(mesh,-.03,0,0,[[-.57,.96,.95],[-.16,.97,.93],[.38,.70,.79],[.78,.48,.65],[.78,0,0]],[96,76,62],18);
      profile(mesh,-.20,0,0,[[.26,.56,.78],[.40,.52,.76]],copper,16);
    }else if(name==='rotor'){
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4,tip=(r,s,f)=>[f,r*Math.cos(a+s),r*Math.sin(a+s)];
        beam(mesh,tip(.09,0,0),tip(1.24,.11,0),.024,copper);
        mesh.push({p:[tip(.35,0,0),tip(1.24,.10,0),tip(1.15,.50,.12),tip(.56,.41,.09)],color:i%2?[186,114,70]:[113,155,142],mat:13});
      }
    }
    else if(name==='pail'){
      profile(mesh,0,0,0,[[0,.18,.18],[.09,.26,.26],[.44,.28,.28],[.47,.29,.29],[.47,.24,.24],[.06,.18,.18]],[209,163,98]);
      for(const h of [.09,.39])profile(mesh,0,0,0,[[h,.28,.28],[h+.035,.28,.28]],dark);
      for(let i=0;i<16;i++){
        const a=i*Math.PI/8;
        beam(mesh,[.258*Math.cos(a),.258*Math.sin(a),.112],[.283*Math.cos(a),.283*Math.sin(a),.393],.004,[141,86,52]);
      }
    }else if(name==='meter'){
      profile(mesh,0,0,0,[[-.044,.097,.106],[0,.137,.16],[.035,.122,.15],[.035,0,0]],navy,8);
      profile(mesh,0,0,.036,[[0,.095,.113],[.008,.095,.113],[.008,0,0]],[75,225,230],8,lamp);
      for(const t of [-1,1])beam(mesh,[.11,.126*t,.01],[.21,.126*t,.05],.014,copper);
      for(let i=-2;i<3;i++)beam(mesh,[-.06,i*.03,.046],[.038+.018*Math.cos(i*4),i*.03,.046],.008,navy);
    }else if(name==='filterHead'){
      const light=[86,244,255];
      for(let j=0;j<3;j++){
        const a=j*2*Math.PI/3,cap=[.207*Math.cos(a),.207*Math.sin(a),-.76];
        turned(mesh,cap,[[0,.146],[.08,.149],[.14,.116],[.62,.116],[.68,.145],[.78,.145],[.84,.084],[.84,0]],[206,207,185]);
        for(const h of [.17,.32,.47])turned(mesh,cap,[[h,.123],[h+.096,.123]],light,6);
      }
      turned(mesh,[0,0,0],[[0,.41],[.07,.41],[.15,.29],[.18,0]],teal);
      turned(mesh,[0,0,0],[[.035,.42],[.07,.42]],light,6);
    }else if(name==='tapBarrel'){
      beam(mesh,[-1,0,0],[1,0,0],1,[179,132,82],12);
    }else if(name==='filterTray'){
      for(const h of [-.076,.067])beam(mesh,[0,-.30,h],[0,.30,h],.044,copper,8);
      for(const s of [-1,1])beam(mesh,[-.53,s*.26,-.046],[0,s*.26,-.046],.034,navy);
      for(let i=-1;i<=1;i++){
        profile(mesh,-.12,i*.18,-.08,[[0,.085,.085],[.16,.085,.085],[.19,.066,.066],[.19,0,0]],i?jade:saffron,12);
        beam(mesh,[-.12,i*.18,.104],[-.12,i*.18,.14],.049,navy);
      }
    }else if(name==='bail'){
      cord(mesh,t=>[.278*Math.cos(t*Math.PI),0,.404+.306*Math.sin(Math.PI*t)],.018,dark,18);
      beam(mesh,[-.096,0,.708],[.096,0,.708],.031,[139,74,42],12);
      for(const s of [-1,1])bead(mesh,[s*.28,0,.408],.029,brass);
    }else if(name==='lineCoil'){
      for(let j=0;j<3;j++)for(let k=0;k<18;k++){
        const loop=i=>[.025*Math.cos(i*.349)+j*.024,.16*Math.sin(i*Math.PI/9),-.19+.205*Math.cos(i*Math.PI/9)];
        beam(mesh,loop(k),loop(k+1),.016,[188,154,98],6);
      }
    }else if(name==='parcel'){
      profile(mesh,0,0,0,[[-.13,0,0],[-.13,.17,.22],[-.09,.20,.25],[.10,.20,.25],[.14,.17,.22],[.14,0,0]],[219,141,64],12,8.2);
      profile(mesh,0,0,0,[[-.035,.206,.257],[.035,.206,.257]],[46,97,91],12,8);
      for(const angle of [0,Math.PI/2]){
        const path=[[0,.15],[.86,.146],[1.026,.104],[1.026,-.095],[.86,-.136],[0,-.136]];
        for(const side of [-1,1])cord(mesh,t=>{
          const [r,z]=path[Math.round(5*t)];
          return [side*.20*r*Math.cos(angle),side*.25*r*Math.sin(angle),z];
        },.009,shell,5);
      }
      bead(mesh,[0,0,.16],.039,[144,45,37],.55);
    }else{
      const colors={arm:skin,boot:dark,water};
      profile(mesh,0,0,0,[[-1,.04,.04],[-.76,.68,.68],[-.35,.96,.96],[.35,.96,.96],[.76,.68,.68],[1,.04,.04]],part==='arm'&&id?villagers[id].skin:colors[name],part==='arm'?16:10,part==='arm'?9.35:0);
      if(name==='water')for(const face of mesh)face.mat=6;
    }
    models.set(name,mesh);return mesh;
  }
  const blend=(a,b,t)=>a+(b-a)*t;
  function ease(time,start,end){
    const u=Math.max(0,Math.min(1,(time-start)/(end-start)));return u*u*(3-2*u);
  }
  function walkProgress(time,start,end){
    const u=Math.max(0,Math.min(1,(time-start)/(end-start))),ramp=.16;
    if(u<ramp)return u*u/(2*ramp*(1-ramp));
    if(u>1-ramp)return 1-(1-u)**2/(2*ramp*(1-ramp));
    return (u-ramp/2)/(1-ramp);
  }
  // The station and the market share body proportions, limb IK and planted feet.
  function performers(time,height,submit,expression){
    let owner;
    const draw=(name,pos,size,pitch,yaw,roll)=>submit(name,pos,size,pitch,yaw,roll,owner);
    function point(x,y,z,yaw,f,r,h){
      return [x+f*Math.cos(yaw)-r*Math.sin(yaw),y+f*Math.sin(yaw)+r*Math.cos(yaw),z+h];
    }
    function link(name,a,b,r){
      const [dx,dy,dz]=b.map((v,i)=>v-a[i]);
      draw(name,a.map((v,i)=>(v+b[i])/2),[Math.hypot(dx,dy,dz)/2+r*.45,r,r],Math.atan2(dz,Math.hypot(dx,dy)),Math.atan2(dy,dx));
    }
    function person(name,x,y,yaw,step,lift,grips,bend=0,feet=null,fingers=null,counterLean=0,gesture=0,look=0){
      owner=name;
      const accessory=part=>WorldAssets.get('residents',part+'.'+name)?part+'.'+name:part;
      const rig=builds[name],ground=height(x,y),z=ground+lift-bend*.16;
      const local=(f,r,h)=>point(x,y,z,yaw,f,r,h);
      const bodyPitch=-bend*.12+counterLean,twist=step*(name==='buyer'?.15:.075),breath=.009*Math.sin(time*2.2+(name==='buyer'?2:0));
      draw(name,local(bend*.17,0,breath),unit,bodyPitch,yaw-twist,step*.035);
      const headPos=local(bend*.17-rig.neck*Math.sin(bodyPitch),0,rig.neck*Math.cos(bodyPitch)+breath);
      let pitch=bodyPitch*.32+.017*step,angle=yaw+look+twist*.32+.035*Math.sin(time*1.16),roll=0;
      if(name==='ruan'&&expression){
        const {read,scan,assess,bid}=expression;
        pitch-=.31*read*read+.045*assess-.035*bid;
        angle+=-.14*read+.20*scan+.18*assess+.10*bid;
        roll=.105*assess-.04*bid;
      }
      // Eyes lead the hands to the parcel, then return to the other person.
      if(name==='buyer'||name==='vendor'){
        const buyer=name==='buyer',phase=time%14;
        const watch=ease(phase,buyer?3.35:2.33,buyer?4.42:3.28)*(1-ease(phase,buyer?6.14:5.2,buyer?7:6.26));
        const nod=Math.sin(Math.PI*ease(phase,buyer?6.82:7.25,buyer?7.5:8.17));
        pitch-=watch*(buyer?.31:.225)+nod*.12;
        angle+=(buyer?.10:-.30)*watch*(1-ease(phase,3.3,4.57));
        roll+=watch*(buyer?.097:-.058);
      }else if(name==='heru'){
        roll+=.09*gesture;
        pitch+=.06*gesture;
      }else if(name==='fisher')pitch-=.145*gesture;
      draw('head.'+name,headPos,unit,pitch,angle,roll);
      if(name==='ruan')draw('expression.ruan',headPos,unit,pitch,angle,roll);
      for(const side of [-1,1]){
        const rest=local(.07,side*rig.stance,0);
        const contact=feet?feet(side):{pos:[rest[0],rest[1],height(rest[0],rest[1])+.085],yaw,pitch:0};
        const foot=contact.pos,hip=local(-side*twist*.15,side*rig.stance,rig.hip);
        const ankle=point(...foot,contact.yaw,-.045,0,.033);
        const axis=ankle.map((v,k)=>v-hip[k]),length=Math.hypot(...axis),dir=axis.map(v=>v/length);
        const forward=[Math.cos(yaw),Math.sin(yaw),0],projection=dir[0]*forward[0]+dir[1]*forward[1];
        const pole=forward.map((v,k)=>v-dir[k]*projection),poleLen=Math.hypot(...pole)||1;
        const femur=(rig.hip-.035)*.52,tibia=(rig.hip-.035)*.50;
        const along=Math.min(length,(length*length+femur**2-tibia**2)/(2*length));
        const offset=Math.sqrt(Math.max(0,femur**2-along**2));
        const knee=hip.map((v,k)=>v+dir[k]*along+pole[k]*offset/poleLen);
        link('thigh.'+name,hip,knee,rig.thigh);link('shank.'+name,knee,ankle,rig.shin);
        draw(accessory('boot'),knee,[rig.shin,rig.shin,rig.shin],0,yaw);
        draw(accessory('shoe'),foot,[rig.foot,rig.shin*1.13,.085],contact.pitch,contact.yaw);
        const collar=bodyHeight(rig,1.12);
        const shoulder=local(bend*.17-Math.sin(bodyPitch)*collar,side*.30*villagers[name].shoulders,collar*Math.cos(bodyPitch)),hand=grips(side);
        const arm=hand.map((v,k)=>v-shoulder[k]),reach=Math.hypot(...arm)||.001;
        const axisArm=arm.map(v=>v/reach);
        const away=[-Math.sin(yaw)*side*.60,Math.cos(yaw)*side*.60,-1];
        const parallel=away.reduce((sum,v,k)=>sum+v*axisArm[k],0);
        const flex=away.map((v,k)=>v-parallel*axisArm[k]),normal=Math.hypot(...flex)||1;
        const upper=reach*.49,flexion=Math.sqrt(Math.max(.001,rig.arm**2-upper**2));
        const elbow=shoulder.map((v,k)=>v+axisArm[k]*upper+flex[k]*flexion/normal);
        link('sleeve.'+name,shoulder,elbow,rig.upper);link('forearm.'+name,elbow,hand,rig.fore);
        if(fingers){
          const wrist=hand.map((v,i)=>blend(v,elbow[i],.23));
          const fore=hand.map((v,k)=>v-elbow[k]),radius=rig.fore*.765;
          draw(accessory('cuff'),wrist,[.032,radius,radius],Math.atan2(fore[2],Math.hypot(fore[0],fore[1])),Math.atan2(fore[1],fore[0]));
          const closure=fingers(side);
          const palmOut=side<0&&(name==='ruan'||name==='heru')?gesture:0;
          draw('arm.'+name,hand,[.083,.063+.011*palmOut,.067-.024*palmOut],0,yaw);
          for(const spread of [-.035,.012,.055]){
            const fan=name==='ruan'?.66+.34*palmOut:palmOut;
            const root=point(...hand,yaw,blend(spread,.051,fan),side*blend(.014,spread,fan),-.024+.02*palmOut);
            const knuckle=point(...root,yaw,.025+.040*palmOut,side*(.03-.024*closure)*(1-palmOut),-.056+.064*palmOut);
            const tip=point(...knuckle,yaw,.029+(.036-Math.abs(spread)*.35)*palmOut,-side*.067*closure,-.036+.024*closure+.050*palmOut);
            link('arm.'+name,root,knuckle,.022);link('arm.'+name,knuckle,tip,.020);
          }
          link('arm.'+name,point(...hand,yaw,.046,0,.012),point(...hand,yaw,.083,-side*.043*closure,.047),.028);
        }else{
          const grip=(side>0?'gripRight.':'gripLeft.')+name;
          draw(WorldAssets.get('residents',grip)?grip:accessory('cuff'),hand,[.083,.074,.076],0,yaw);
        }
      }
      owner=undefined;
    }
    // Sample fixed footprints from the path, including steps that turn in place.
    // The two feet have overlapping stance intervals, with heel lift only on the swing foot.
    function footfalls(beat,last,route,spread,clearance){
      return side=>{
        const parity=side>0?0:1,start=2*Math.floor((beat+parity)/2)-parity;
        const bound=u=>Math.max(0,Math.min(last,u));
        function print(at){
          const [x,y,yaw]=route(bound(at)),p=point(x,y,0,yaw,.07,side*spread,0);
          return [p[0],p[1],yaw];
        }
        const a=print(start),b=print(start+2);
        const from=Math.max(0,start+1.08),to=Math.min(last,start+1.98);
        const swing=to>from?ease(beat,from,to):0;
        const x=blend(a[0],b[0],swing),y=blend(a[1],b[1],swing);
        const rise=Math.sin(Math.PI*swing);
        const yaw=a[2]+swing*Math.atan2(Math.sin(b[2]-a[2]),Math.cos(b[2]-a[2]));
        const hx=.15*Math.cos(yaw),hy=.15*Math.sin(yaw);
        const slope=Math.atan2(height(x+hx,y+hy)-height(x-hx,y-hy),.30);
        return {pos:[x,y,height(x,y)+.085+clearance*rise],yaw,pitch:slope+rise*(swing-.42)*.54};
      };
    }
    return {point,person,footfalls,draw,link};
  }
  function life(time,height,submit,expression){
    const {point,person,footfalls,draw,link}=performers(time,height,submit,expression);
    // Empty pail under the tap, full pail to the doorstep, empty pail back.
    const t=time%19,out=walkProgress(t,4.35,9.65),back=walkProgress(t,13.75,17.15),trip=out-back;
    const cx=blend(28.75,26.4,trip),cy=blend(11.3,12.3,trip),cz=height(cx,cy);
    const heading=Math.atan2(1,-2.35),turnOut=ease(t,2.99,4.65),turnBack=ease(t,12.35,14.0);
    const yaw=heading*turnOut+(Math.PI-heading)*ease(t,9.35,9.85)+heading*turnBack+(Math.PI-heading)*ease(t,17.1,18.25);
    const fill=ease(t,.35,2.9)-ease(t,10.35,11.95);
    const returning=t>=13.1,progress=returning?back:out,steps=returning?6:8;
    const beat=progress*steps,stance=Math.sin(beat*Math.PI);
    const sway=stance*(returning?.025:.067),hip=point(cx,cy,cz,yaw,0,sway,0);
    const footBeat=3*turnOut+8*out+3*turnBack+6*back+2*ease(t,17.1,18.25);
    const plantedFoot=footfalls(footBeat,22,k=>{
      const u=Math.min(1,Math.max(0,(k-3)/8))-Math.min(1,Math.max(0,(k-14)/6));
      const turn=heading*ease(k,0,3)+(Math.PI-heading)*ease(k,10,11)+heading*ease(k,11,14)+(Math.PI-heading)*ease(k,20,22);
      return [blend(28.75,26.4,u),blend(11.3,12.3,u),turn];
    },builds.carrier.stance,returning?.125:.083);
    const lift=ease(t,3.10,4.10),brace=ease(t,2.78,3.16)*(1-lift);
    const pour=ease(t,9.8,10.8)-ease(t,12,12.9);
    const bend=1-lift+.42*brace+.45*fill*lift+.48*pour+ease(t,18.2,19);
    const bob=(returning?.052:.026)*stance**2;
    const pitch=-1.12*pour+stance*(returning?.13:.028);
    const carrying=lift*(1-pour)*(1-ease(t,18.1,19));
    const pail=point(cx,cy,cz+bob*(returning?1:.42),yaw,.45+.14*carrying,stance*(returning?.085:.025),.39+.15*lift+.24*pour-.048*brace-.15*ease(t,18.2,19));
    const pailPoint=(f,r,h)=>point(pail[0],pail[1],pail[2],yaw,f*Math.cos(pitch)-h*Math.sin(pitch),r,f*Math.sin(pitch)+h*Math.cos(pitch));
    person('carrier',hip[0],hip[1],yaw,stance,bob,side=>pailPoint(0,side*.255,.36),bend,plantedFoot,null,.145*fill*carrying);
    draw('pail',pail,unit,pitch,yaw);
    if(fill>.01)draw('water',pailPoint(0,0,.09+fill*.32),[.19+.05*fill,.19+.05*fill,.018],pitch,yaw);
    if(t>.35&&t<2.9)link('water',[29.2,11.3,height(28.75,11.3)+1.41],pailPoint(0,0,.09+fill*.32),.028+.007*Math.sin(t*27));
    if(t>10.4&&t<12)link('water',pailPoint(.245,0,.45),[25.65,12.3,height(25.65,12.3)+.34],.034+.008*Math.sin(t*24));

    // A single wrapped parcel travels from the seller's stock to the customer's hands.
    const trade=time%14,away=1-ease(trade,0,2.6)+ease(trade,8.4,11.3);
    const vx=29,vy=13.67,bx=29-2.55*away,by=15.33+.98*away;
    const buyerYaw=-Math.PI/2+1.14*(1-ease(trade,2,3))
      -1.92*(ease(trade,7.65,8.65)-ease(trade,12.45,13.95))+1.14*ease(trade,12.45,13.95);
    const vg=height(vx,vy),bg=height(bx,by),across=[29,14.50,height(29,14.5)+1.08];
    const offer=ease(trade,2.7,4.5),lower=ease(trade,11.35,12.45);
    const buyerClose=side=>ease(trade,5.05+(side>0?.22:0),5.58+(side>0?.22:0));
    const bothGripping=buyerClose(-1)*buyerClose(1);
    const sellerOpens=bothGripping*ease(trade,6.38,6.82);
    const withdraw=sellerOpens*ease(trade,6.64,7.25);
    const take=withdraw*ease(trade,7.25,8.12),unpack=ease(trade,12.25,12.85);
    const shelf=[28.51,14.32,height(29,14.5)+.97],bag=point(bx,by,bg,buyerYaw,.40,0,.85-.42*lower);
    const mixPoint=(a,b,f)=>a.map((v,i)=>blend(v,b[i],f));
    const parcel=mixPoint(mixPoint(shelf,across,offer),bag,take);
    parcel[2]-=.044*bothGripping*(1-take);
    const idle=(x,y,z,yaw,side)=>point(x,y,z,yaw,.26,side*.39,.84);
    const vendorYaw=Math.PI/2;
    person('vendor',vx,vy,vendorYaw,0,0,side=>{
      const hand=point(...parcel,vendorYaw,-.092,side*(.193+.09*sellerOpens),-.006);
      return mixPoint(hand,idle(vx,vy,vg,vendorYaw,side),withdraw);
    },.38*offer*(1-withdraw),null,()=>1-sellerOpens);
    const inbound=1-ease(trade,0,2.6),outbound=ease(trade,8.4,11.3);
    const buyerBeat=4*(1-inbound)+2*ease(trade,2.6,3.3)+4*ease(trade,7.65,8.65)+4*outbound+4*ease(trade,12.45,13.95);
    const buyerFeet=footfalls(buyerBeat,18,k=>{
      const dist=1-Math.min(1,k/4)+Math.max(0,Math.min(1,(k-10)/4));
      const a=-Math.PI/2+1.14*(1-ease(k,4,6))-1.92*ease(k,6,10)+3.06*ease(k,14,18);
      return [29-2.55*dist,15.33+.98*dist,a];
    },builds.buyer.stance,.155);
    const gait=Math.sin(buyerBeat*Math.PI);
    const greeting=ease(trade,2.2,2.85)*(1-ease(trade,3.36,3.93));
    person('buyer',bx,by,buyerYaw,gait,Math.abs(gait)*.053,side=>{
      const reach=ease(trade,3.92+(side>0?.21:0),5.04+(side>0?.21:0));
      const grip=point(...parcel,buyerYaw,-.103,side*(.23-.038*buyerClose(side)),-.036);
      const swing=point(bx,by,bg,buyerYaw,.09+side*gait*.26,side*(.28+.069*Math.abs(gait)),.85+.06*gait*gait);
      const hand=side>0?mixPoint(swing,point(bx,by,bg,buyerYaw,.22,.075,1.24),greeting):swing;
      return mixPoint(hand,grip,reach*(1-unpack));
    },.26*greeting+.39*ease(trade,4,5.5)*(1-take)+.4*lower*(1-unpack),buyerFeet,side=>buyerClose(side)*(1-unpack));
    if(trade<12.5)draw('parcel',parcel,unit,0,buyerYaw+Math.PI/2);
    const ruanX=31.75,ruanY=18.3,ruanZ=height(ruanX,ruanY),greet=time%9;
    const invite=ease(greet,1.8,2.8)*(1-ease(greet,4.4,5.65));
    const offerHand=side=>point(ruanX,ruanY,ruanZ,0,side<0?.245+.295*invite:.26,
      side<0?-.215-.095*invite:.265,side<0?1.17+.14*invite:1.05);
    person('ruan',ruanX,ruanY,0,0,.045,offerHand,.14*invite,null,()=>.25-.19*invite,0,invite);

    const heruX=26.8,heruY=15.5,heruYaw=-.5,heruZ=height(heruX,heruY),hello=time%11;
    const wave=ease(hello,.7,1.55)*(1-ease(hello,3.3,4.2));
    const jug=point(heruX,heruY,heruZ,heruYaw,.305,.52,.188);
    person('heru',heruX,heruY,heruYaw,0,0,side=>side>0?point(...jug,heruYaw,0,0,.597):
      point(heruX,heruY,heruZ,heruYaw,.22+.04*wave,-.52-wave*(.05+.08*Math.sin(hello*6)),.57+.62*wave),
      .14,null,side=>side>0?.85:.18,0,wave);
    draw('pail',jug,[.80,.80,.84],0,heruYaw);
    draw('bail',jug,[.80,.80,.84],0,heruYaw);

    // The net tender pauses to draw in a loose coil between deliberate strides along the shore.
    const fish=time%18,outward=walkProgress(fish,.4,4.8),homeward=walkProgress(fish,10.3,14.8);
    const reverse=ease(fish,7.9,10.2),reset=ease(fish,15.7,17.9);
    const beatNet=4*outward+4*reverse+4*homeward+4*reset;
    const netRoute=k=>{
      const pos=Math.min(1,k/4)-Math.min(1,Math.max(0,(k-8)/4));
      return [39.5+2.3*pos,27.2-.46*pos,-.197+Math.PI*(ease(k,4,8)+ease(k,12,16))];
    };
    const [fx,fy,fa]=netRoute(beatNet),fz=height(fx,fy),strideNet=Math.sin(beatNet*Math.PI);
    const pull=ease(fish,5.2,6.65)*(1-ease(fish,7,8.1));
    const netHand=side=>point(fx,fy,fz,fa,.31+.15*strideNet*side+.20*pull*side,side*.26,.65+.25*pull*(side>0?1:-.35));
    person('fisher',fx,fy,fa,strideNet,.018*strideNet**2,netHand,.47,
      footfalls(beatNet,16,netRoute,builds.fisher.stance,.082),()=>.74,0,pull);
    draw('lineCoil',netHand(-1),unit,-.15,fa);
    draw('rotor',[30.32,11.3,height(31,11.3)+4.55],unit,0,0,time*.52);
  }
  function campLife(time,height,submit,expression,people,lift=0){
    const {person,point,draw,footfalls,link}=performers(time,height,submit,expression);
    const well=SloSettlement.west;
    const wind=SloSettlement.stops.weather;
    if(WorldAssets.get('props','anemometer'))
      draw('anemometer',[wind.x,wind.y,height(wind.x,wind.y)+1.95],unit,0,time*2.4+.31*Math.sin(time*1.27));
    if(lift>0)draw('filterHead',[well.x,well.y,height(well.x,well.y)+1.08+.94*ease(lift,0,1)],unit,0,0);
    const locker=SloSettlement.stops.stock;
    const checking=people.find(a=>a.visit==='stock'&&a.mode==='tend');
    const elapsed=checking?2.9-checking.wait:0;
    const drawer=ease(elapsed,.52,1.06)*(1-ease(elapsed,1.83,2.42));
    const closed=WorldAssets.get('props','filterTray') ? .406 : .67;
    const handle=[locker.x+blend(closed,.88,drawer),locker.y,height(locker.x,locker.y)+.78];
    draw('filterTray',handle,unit,0,0);
    for(const a of people){
      const {name,x,y,yaw,steps,pace,water}=a,z=height(x,y);
      const stride=Math.min(1,pace*1.4),step=Math.sin(steps*Math.PI)*stride;
      if(name==='ruan'){
        person(name,x,y,yaw,0,.04,s=>point(x,y,z,yaw,.4+.055*Math.sin(time*2.2),s*.18,1.08+.05*s),.11);
        continue;
      }
      const feet=footfalls(steps+4,steps+8,k=>{
        const beat=k-4,print=a.prints?.[beat%2];
        if(print?.beat===beat)return [print.x,print.y,print.yaw];
        return point(x,y,0,yaw,(beat-steps)*.37*stride,0,yaw);
      },builds[name].stance,.095*stride);
      const {parked,handling}=a;
      // Lower and lift use the same motion in reverse. The hands release
      // after ground contact, and close before the base starts to rise.
      const phase=handling==='lower'?a.progress:handling==='raise'?1-a.progress:parked?1:0;
      const down=ease(phase,0,.53),held=1-ease(phase,.56,.92);
      const crouch=down*(1-ease(phase,.62,1));
      const free=1-held,task=a.mode==='tend'?a.visit:null;
      const length=task==='heat'?3.8:2.9,elapsed=length-a.wait;
      const work=task&&!a.talking?ease(elapsed,.06,.62)*ease(a.wait,0,.48):0;
      const clock=elapsed*2*Math.PI;
      const heat=task==='heat'?work:0,stock=task==='stock'?work:0;
      const read=task==='weather'?work:0;
      const talk=a.talking?a.gesture:0;
      const bend=(a.mode==='fill'?.28:a.mode==='pour'?.4:water*.18)+
        crouch*1.05+.31*heat+.65*stock+.21*read;
      const tilt=a.mode==='pour'?-.8*Math.sin(Math.PI*Math.min(1,a.wait/1.6)):.036*step;
      const raised=point(x,y,z,yaw,.52+.31*Math.sin(tilt),0,
        (name==='heru'?.24:.35)+.04*step*step-(handling?0:bend*.19));
      let pail=raised;
      if(parked){
        const ground=point(parked.x,parked.y,0,parked.yaw,.52,0,0);
        ground[2]=height(ground[0],ground[1])+.006;
        pail=ground.map((v,i)=>blend(raised[i],v,down));
      }
      const rig=builds[name],waist=rig.hip+.11;
      const warming=ease(elapsed,.76,1.23)*(1-ease(elapsed,2.42,2.84));
      const mixPoint=(u,v,t)=>u.map((q,i)=>blend(q,v[i],t));
      const local=(f,r,h)=>point(x,y,z,yaw,f,r,h);
      const reader=local(.47,-.115,waist+.21+.025*Math.sin(clock));
      const grip=s=>{
        const carry=point(...pail,parked?.yaw??yaw,-Math.sin(tilt)*.36,s*.255,.36*Math.cos(tilt));
        if(!free)return carry;
        const swing=step*s;
        let hand=local(.13-.225*swing,s*(.37+.025*stride),waist+.04*swing*swing);
        if(talk)hand=mixPoint(hand,local(s<0?.5:.31,s*(.26+.05*Math.sin(time*5)),
          waist+(s<0?.4+.06*Math.sin(time*8):.18)),talk);
        if(heat){
          // Spread palms toward the grate, then rub them together and repeat.
          const rub=Math.sin(clock*2.15);
          hand=mixPoint(hand,local(.65-warming*(.29+s*.07*rub),
            s*blend(.21,.069,warming),waist+.14+.07*warming+.03*s*rub),heat);
        }
        if(read){
          // Stabilise the instrument with one hand and tap its face with the other.
          const tap=(1+Math.cos(clock*1.9))*.5;
          hand=mixPoint(hand,point(...reader,yaw,s<0?-.04:.012,
            s<0?-.093:.069+.11*tap,s<0?-.045:.068+.128*tap),read);
        }
        if(stock){
          const inspect=ease(elapsed,1,1.35)*(1-ease(elapsed,1.65,2));
          hand=mixPoint(hand,s>0?[handle[0]+.04,handle[1]-.13,handle[2]]:
            mixPoint(local(.54,-.24,waist+.16),[handle[0]-.065,handle[1]+.095,handle[2]+.135],inspect),stock);
        }
        if(task==='outlook'&&s<0)hand=mixPoint(hand,local(.36,-.15,rig.neck+.24),work);
        return mixPoint(carry,hand,free);
      };
      const lift=step*step*.03-.14*crouch-.094*stock;
      const open=free*clamp01(heat+read+talk+stock);
      person(name,x,y,yaw,step,lift,grip,bend,feet,free>.005?
        s=>1-free*(.6+.32*heat+.22*read-(s>0?.33*stock:0)):null,.1*water,open,a.look);
      if(read>.01)draw('meter',mixPoint(grip(-1),reader,read),[read,read,read],-.42,yaw);
      draw('pail',pail,unit,tilt,parked?.yaw??yaw);
      if(a.mode==='fill'&&a.source){
        const tap=a.source,h=height(tap.x,tap.y)+1.16;
        const t=ease(water,0,.14)*ease(a.wait,0,.23);
        // Swing out from the manifold toward the actual rim, even on a slope.
        const r=Math.hypot(pail[0]-tap.x,pail[1]-tap.y);
        const travel=blend(tap.r*.78,r,t)/Math.max(.01,r);
        const nozzle=[tap.x+(pail[0]-tap.x)*travel,tap.y+(pail[1]-tap.y)*travel,h];
        link('tapBarrel',[tap.x,tap.y,h],nozzle,.049);
        link('tapBarrel',nozzle,[nozzle[0],nozzle[1],h-.13],.064);
        if(t>.89){
          const top=pail[2]+.1+.28*water;
          link('water',[nozzle[0],nozzle[1],h-.13],[pail[0],pail[1],top],.035+.006*Math.sin(time*28));
          for(let j=0;j<5;j++){
            const f=(time*4+j*.2)%1;
            draw('water',[pail[0]+.11*f*Math.cos(j*5),pail[1]+.11*f*Math.sin(j*5),top+.32*f*(1-f)],[.014,.014,.023],0,0);
          }
        }
      }
      if(water>.02)draw('water',point(...pail,yaw,-Math.sin(tilt)*.28,0,(.1+.28*water)*Math.cos(tilt)),[.21,.21,.018],tilt,yaw);
    }
  }
  function camp(faces,height,box,online=false){
    const brass=[193,125,64],ivory=[206,207,185],steel=[56,76,90],lamp=[255,187,74];
    // A radiant stove, wind instrument and spare-filter locker at the actual
    // navigation targets. All three footprints participate in path finding.
    for(const [key,site] of Object.entries(SloSettlement.stops)){
      const {x,y}=site,z=height(x,y),base=[x,y,z];
      if(WorldAssets.placeProp(faces,key,...base))continue;
      const dark=[40,62,74],hot=[254,138,43],dial=[106,241,218];
      if(key==='heat'){
        turned(faces,base,[[-.45,.38],[.1,.41],[.16,.34],[.28,.32],[.35,.37],[.39,.34]],steel);
        turned(faces,base,[[.39,.28],[.93,.28]],hot,lamp);
        for(let j=0;j<12;j++){
          const t=j*Math.PI/6;
          box(faces,base,t,.32,0,.36,.055,.036,.62,dark);
        }
        for(const h of [.44,.67,.9])turned(faces,base,[[h,.335],[h+.03,.335]],brass);
        turned(faces,base,[[.96,.4],[1.03,.39],[1.14,.2],[1.19,.2],[1.19,0]],dark);
        turned(faces,base,[[1.14,.14],[1.38,.14],[1.42,.2],[1.45,0]],brass);
      }else if(key==='weather'){
        turned(faces,base,[[-.4,.38],[.25,.41],[.48,.23],[.6,.17],[1.2,.15]],teal);
        beam(faces,[x,y,z+.45],[x,y,z+2.25],.062,ivory);
        for(let j=0;j<4;j++){
          const t=j*Math.PI/2;
          box(faces,base,t,.2,0,.81,.11,.37,.46,dark);
          box(faces,base,t,.26,0,.91,.02,.27,.15,dial);
          box(faces,base,t,.18,0,1.92,.38,.034,.038,steel);
          box(faces,base,t,.37,0,1.86,.12,.19,.14,brass);
        }
        lantern(faces,[x,y,z+2.16],.49);
      }else{
        box(faces,base,0,0,0,-.32,.62,.8,1.43,steel);
        for(let i=0;i<3;i++){
          box(faces,base,0,.32,0,.13+.32*i,.04,.72,.29,teal);
          box(faces,base,0,.36,0,.31+.32*i,.064,.3,.052,ivory);
        }
        box(faces,base,0,0,0,1.09,.68,.83,.095,brass);
        lantern(faces,[x,y-.24,z+1.18],.68);
      }
    }
    for(const {x,y} of SloSettlement.shelters){
      const z=height(x,y),o=[x,y,z];
      if(WorldAssets.placeProp(faces,'shelter',...o))continue;
      profile(faces,x,y,z,[[-1,1.6,1.6],[.3,1.66,1.66],[1.83,1.61,1.61],[2.14,1.47,1.47],[2.5,.82,.82],[2.52,0,0]],ivory,28,12);
      for(const h of [.29,1.58,2.12])profile(faces,x,y,z,[[h,1.72,1.72],[h+.13,1.69,1.69]],h>2?teal:brass,28);
      for(let i=0;i<12;i++){
        const t=i*Math.PI/6,c=Math.cos(t),s=Math.sin(t);
        beam(faces,[x+c*1.69,y+s*1.69,z-.35],[x+c*1.6,y+s*1.6,z+2.21],.047,steel);
        beam(faces,[x+c*1.6,y+s*1.6,z+2.21],[x+c*.43,y+s*.43,z+2.57],.04,steel);
        if(i)box(faces,o,t,1.64,0,1.1,.08,.54,.27,[44,118,129]);
      }
      box(faces,o,0,1.58,0,0,.25,1.22,1.85,steel);
      box(faces,o,0,1.72,0,1.65,.05,1,.09,lamp);
      lantern(faces,[x+1.79,y+.69,z+1.48],.74);
    }
    const {x,y}=SloSettlement.pump,z=height(x,y);
    if(!WorldAssets.placeProp(faces,'intake',x,y,z)){
      profile(faces,x,y,z,[[-.75,.73,.73],[.23,.78,.78],[.45,.61,.61],[2.14,.6,.6],[2.35,.31,.31],[2.38,0,0]],teal,24,12);
      for(let i=0;i<5;i++)profile(faces,x,y,z,[[.35+i*.43,.67,.67],[.44+i*.43,.67,.67]],brass);
    }
    // A second, visibly idle well becomes a filter bank when the salvage arrives.
    const west=SloSettlement.west,base=[west.x,west.y,height(west.x,west.y)];
    if(!WorldAssets.placeProp(faces,online?'westOn':'westOff',...base)){
      const signal=online?[86,244,255]:[206,98,41];
      turned(faces,base,[[-.65,.47],[.11,.53],[.19,.49],[.24,.4],[.89,.39],[1,.44],[1.21,.4],[1.29,.34],[1.3,0]],steel);
      for(const h of [.15,.91,1.21])turned(faces,base,[[h,.455],[h+.055,.455]],brass);
      for(let j=0;j<8;j++){
        const angle=j*Math.PI/4;
        box(faces,base,angle,.4,0,.31,.055,.19,.49,online?ivory:teal);
        box(faces,base,angle,.436,0,.37,.022,.092,online?.42:.055,signal);
      }
    }
    const counter=[25.65,15.8,height(25.65,15.8)];
    if(!WorldAssets.placeProp(faces,'ledger',...counter)){
      box(faces,counter,0,0,0,-.35,.62,1.7,1.25,steel);
      box(faces,counter,0,0,0,.9,.79,1.85,.1,brass);
      box(faces,counter,0,-.12,0,1,.43,.63,.04,ivory);
    }
    lantern(faces,[25.65,16.47,counter[2]+1.03],.8);
    for(const y of [14.7,17]){
      beam(faces,[25.5,y,counter[2]-.4],[25.5,y,counter[2]+2.72],.058,steel);
      beam(faces,[22,y,counter[2]+2.67],[25.5,y,counter[2]+2.72],.045,steel);
    }
    sail(faces,[[22,14.7,counter[2]+2.67],[25.5,14.7,counter[2]+2.72],[25.5,17,counter[2]+2.72],[22,17,counter[2]+2.67]],[brass,ivory,teal]);
  }
  function ruins(faces,height,box){
    const ash=[72,62,57],rust=[134,81,54],sand=[162,129,99];
    for(const [i,[dx,dy,r]] of houses.entries()){
      const x=market.x+dx,y=market.y+dy,z=height(x,y);
      for(let k=0;k<24;k++){
        const a=k*Math.PI/12,c=Math.cos(a),s=Math.sin(a);
        const h=.17+Math.pow(.5+.5*Math.sin(a*2+i),2)*1.73+.18*Math.cos(13*a);
        box(faces,[x,y,z],a,r,0,-1,.25,r*.275,1+h,k%3? sand:ash);
        if(k%4===0)beam(faces,[x+c*r,y+s*r,z+h],[x+c*(r-.45),y+s*r,z+h+.42],.055,rust);
      }
    }
    const z=height(32,18.3);
    for(const [x,y,h] of [[30.4,16.6,1.88],[33.7,16.6,.63],[30.4,20,2.77],[33.7,20,1.68]]){
      beam(faces,[x,y,z-.72],[x-.26,y,z+h],.096,ash);
      beam(faces,[x-.26,y,z+h],[x-.33,y,z+h+.16],.057,rust);
    }
    beam(faces,[30.14,20,z+2.76],[33.44,20,z+1.67],.104,rust);
    beam(faces,[30.14,20,z+2.76],[30.14,16.6,z+1.88],.085,ash);
    for(let i=0;i<7;i++){
      const x=30.15+i*.28,h=z+2.75-i*.091;
      faces.push({p:[[x,20,h],[x+.279,20,h-.09],[x+.32,19.3,h-.72-(i%3)*.14],[x,19.25,h-.62]],color:i%2?rust:sand});
    }
    const tz=height(31,11.3);
    profile(faces,31,11.3,tz,[[-1,1.46,1.46],[1.4,1.42,1.42],[1.5,1.32,1.32],[1.48,1.24,1.24],[.2,1.24,1.24]],ash,24);
    for(let h of [.16,.94,1.36])profile(faces,31,11.3,tz,[[h,1.48,1.48],[h+.12,1.47,1.47]],rust,24);
    for(let i=0;i<100;i++){
      const x=22+16*(.5+.5*Math.sin(31.45*i)),y=10+10*(.5+.5*Math.cos(i*3.9));
      box(faces,[x,y,height(x,y)],i*2.3,0,0,-.13,.18+i%6*.12,.13+i%3*.07,.16+i%7*.038,[rust,ash,sand][i%3]);
    }
  }
  return {market,occupied,build,counter,life,model,performers,camp,campLife,ruins};
})();
