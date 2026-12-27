/* The surface uses metres in the horizontal plane and positive height above it. */
const PlanetSurface = (() => {
  const tau=Math.PI*2,clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const creek=x=>20+5*Math.sin(x*.065)+2*Math.cos(x*.14);
  // Load the small geometry catalogue before any collision or GPU caches are built.
  const geology=typeof SloGeology!=='undefined'?SloGeology:null;
  function placeStrata(list,name,x,y,z,angle=0,r=1,h=1,fit=false){
    const [points,tris]=geology[name],c=Math.cos(angle),s=Math.sin(angle);
    const world=points.map(([a,b,d])=>{
      const u=x+r*(a*c-b*s),v=y+r*(a*s+b*c);
      return [u,v,(fit?villageHeight(u,v):z)+h*d];
    });
    for(const [id,a,b,c] of tris){
      const [color,mat]=geology.materials[id];
      list.push({p:[world[a],world[b],world[c]],color,mat});
    }
  }
  function terrace(x,y){
    const u=x/4,v=y/4,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
    const at=(p,q)=>geology.terrace[((p%12+12)%12)*12+(q%12+12)%12];
    return (1-Math.max(a,b))*at(i,j)+Math.min(a,b)*at(i+1,j+1)+
      (a>b?(a-b)*at(i+1,j):(b-a)*at(i,j+1));
  }
  const fieldLabelRange=8;
  // Visor glyphs are drawn in a 20-unit coordinate space around each reading.
  const tagStyles={
    ore:['#9fe8d1','M3 9 8 3h6l4 6-8 9z M3 9h15 M8 3 7 9l3 9 3-9 1-6'],
    stone:['#d6bf94','M2 13l4-7 7-2 5 8-5 4H5z M6 6l4 5 8 1'],
    drone:['#ffc39e','M2 10l4-5h8l4 5-4 5H6z M7 10l3-2 3 2-3 2z'],
    water:['#a5d9fa','M3 12q3-4 7 0t7 0 M3 16q3-4 7 0t7 0 M10 2l-3 5 3 1 3-1z'],
    gas:['#edbd89','M3 15q5 2 5-3t4-4 M7 18q5 0 5-5t5-5 M2 10q4 1 4-3t4-4'],
    merchant:['#edce96','M3 8h14l-2-5H5z M5 10v6h10v-6 M9 16v-4h3v4'],
    resident:['#a9d7c5','M3 3h14v10H9l-5 4v-4H3z'],
    wreck:['#d7b8e6','M7 7l6-2 2 7-6 2z M2 5l4-1 1 4-4 1z M14 13l3-1 1 4-3 1z'],
    ship:['#b8d4e6','M10 2l7 14-7-3-7 3z M10 6v7']
  };
  for(const style of Object.values(tagStyles))style[1]=typeof Path2D==='function'?new Path2D(style[1]):null;
  function drawContactTags(ctx,contacts,w,h){
    if(!contacts.length)return;
    // Map screen pixels back to the logical coordinates used for picking.
    const unit=clamp(ctx.canvas.width/(ctx.canvas.clientWidth*ctx.getTransform().a),.7,3);
    const width=w/unit,height=h/unit,occupied=[];
    ctx.save();ctx.scale(unit,unit);ctx.textAlign='left';ctx.textBaseline='middle';
    contacts.sort((a,b)=>a.distance-b.distance);
    for(const item of contacts){
      const ax=item.x/unit,ay=item.y/unit;
      if(ax<4||ay<4||ax>width-4||ay>height-4)continue;
      const [ink,glyph]=tagStyles[item.kind];
      const distance=item.distance.toFixed(1)+' m';
      ctx.font='600 14px "Malgun Gothic",sans-serif';
      const nameWidth=ctx.measureText(item.name).width;
      ctx.font='11px Consolas,monospace';
      const boxW=Math.max(118,Math.ceil(44+nameWidth+14+ctx.measureText(distance).width));
      const boxH=item.action?49:32;
      const right=ax+30+boxW<width-8;
      const left=clamp(right?ax+30:ax-30-boxW,6,width-boxW-6);
      let top;
      for(const offset of [-boxH-17,15,-boxH-68,67]){
        const y=clamp(ay+offset,6,height-boxH-6);
        if(!occupied.some(r=>left<r.right+4&&left+boxW>r.left-4&&y<r.bottom+4&&y+boxH>r.top-4)){top=y;break}
      }
      if(top===undefined)continue;
      occupied.push({left,top,right:left+boxW,bottom:top+boxH});
      const edge=right?left:left+boxW,joinY=top+16;
      ctx.save();
      ctx.globalAlpha=clamp((fieldLabelRange-item.distance)*1.5,.45,1);
      ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(edge+(right?-9:9),joinY);ctx.lineTo(edge,joinY);
      ctx.lineWidth=2.6;ctx.strokeStyle='#132321da';ctx.stroke();
      ctx.lineWidth=1;ctx.strokeStyle=ink;ctx.stroke();
      ctx.beginPath();ctx.arc(ax,ay,3,0,tau);ctx.fillStyle='#152428';ctx.fill();ctx.stroke();
      ctx.translate(left,top);
      const plate=ctx.createLinearGradient(0,0,boxW,boxH);
      plate.addColorStop(0,'#15272cf2');plate.addColorStop(1,'#101b20ed');
      ctx.beginPath();ctx.moveTo(7,0);ctx.lineTo(boxW,0);ctx.lineTo(boxW,boxH-6);
      ctx.lineTo(boxW-6,boxH);ctx.lineTo(0,boxH);ctx.lineTo(0,7);ctx.closePath();
      ctx.fillStyle=plate;ctx.fill();ctx.strokeStyle='#8fa8a680';ctx.stroke();
      ctx.beginPath();ctx.moveTo(0,14);ctx.lineTo(0,7);ctx.lineTo(7,0);ctx.lineTo(23,0);
      ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.stroke();
      ctx.save();ctx.translate(9,6);ctx.lineWidth=1.4;ctx.lineJoin='round';ctx.lineCap='round';
      if(glyph)ctx.stroke(glyph);ctx.restore();
      ctx.fillStyle='#f2f5f1';ctx.font='600 14px "Malgun Gothic",sans-serif';ctx.fillText(item.name,37,16);
      ctx.fillStyle=ink;ctx.font='11px Consolas,monospace';ctx.textAlign='right';ctx.fillText(distance,boxW-10,16);ctx.textAlign='left';
      if(item.action){
        ctx.fillStyle='#9bb5ad55';ctx.fillRect(37,29,boxW-47,1);
        ctx.fillStyle=ink;ctx.font='11px "Malgun Gothic",sans-serif';ctx.fillText(globalThis.PilotInput?.format?.('field',item.action)??item.action,37,39);
      }
      if(item.fraction<1){ctx.fillStyle=ink;ctx.fillRect(7,boxH-2,(boxW-18)*item.fraction,2)}
      if(item.pick)item.pick.label=[left*unit,top*unit,(left+boxW)*unit,(top+boxH)*unit];
      ctx.restore();
    }
    ctx.restore();
  }
  let arena=null;
  function setArena(value){arena=value}
  function height(x,y){
    if(arena)return arena.height(x,y);
    const base=1.5*Math.sin(x*.075)*Math.cos(y*.091)+.9*Math.sin(y*.13+x*.034);
    const side=Math.abs(y-creek(x)),bed=Math.exp(-side*side/12),pad=clamp((Math.hypot(x,y)-8)/13,0,1);
    const ripple=geology?terrace(x,y)*clamp((side-3)/3,0,1):0;
    const ground=pad*((base+ripple)*(1-bed)-2.5*bed);
    if(side>4.2)return ground;
    // A low rim contains the water even where the surrounding plain dips below it.
    const rim=side-.17*Math.sin(x*.86)-.085*Math.sin(2.4*x+y);
    const rise=clamp((rim-1.22)/1.36,0,1),fade=clamp((4.2-side)/1.18,0,1);
    return Math.max(ground,-2.55+1.14*rise*rise*(3-2*rise)*fade);
  }
  const groundColors=[[153,93,81],[158,96,83],[165,105,90],[169,110,94],[175,116,98]];
  const faces=[],props=[],boulders=[];
  // Keep the actual rock footprint for pedestrians, independent of combat cover.
  const pedestrianRocks=[];
  const noise=(a,b)=>{const n=Math.sin(a*127.1+b*311.7)*43758.5453;return n-Math.floor(n)};
  const mix=(c,k)=>c.map(t=>Math.round(clamp(t*k,0,255)));
  const skyline=new Image(),soilImage=new Image();
  skyline.src='planet-horizon.jpg';soilImage.src='regolith.jpg';
  function triangle(a,b,c,color,mat=1){faces.push({p:[a,b,c],color,mat})}
  const spacing=4;
  function corner(i,j){
    const x=i*spacing+(noise(i,j)-.5)*1.7,y=j*spacing+(noise(j,i+3)-.5)*1.7;
    return [x,y,height(x,y)];
  }
  // Subdivide only the channel. Neighbouring triangles sample identical shared edges.
  function bankPatch(a,b,c,emit,level=0){
    const dist=v=>v[1]-creek(v[0]);
    const da=dist(a),db=dist(b),dc=dist(c);
    const low=Math.min(da,db,dc),high=Math.max(da,db,dc);
    const rimDetail=geology&&level===3&&low<2.95&&high>-2.95&&(low< -1.2||high>1.2);
    if((level>=3&&!rimDetail)||low>4.2||high< -4.2){
      emit(a,b,c);return;
    }
    function mid(p,q){
      const x=(p[0]+q[0])*.5,y=(p[1]+q[1])*.5;
      const dist=Math.abs(y-creek(x));
      const influence=rimDetail?clamp(Math.min(2.95-dist,dist-1.2)*3,0,1):clamp(4.2-dist,0,1);
      return [x,y,(p[2]+q[2])*.5*(1-influence)+height(x,y)*influence];
    }
    const ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);
    bankPatch(a,ab,ca,emit,level+1);bankPatch(ab,b,bc,emit,level+1);
    bankPatch(ca,bc,c,emit,level+1);bankPatch(ab,bc,ca,emit,level+1);
  }
  const riverLevel=-1.7;
  function waterStrip(list,x){
    const edge=(u,side)=>[u,creek(u)+side*2.86,riverLevel];
    list.push({p:[edge(x,-1),edge(x+1,-1),edge(x+1,1),edge(x,1)],mat:5,color:[69,147,146]});
  }
  // Residents and their props use the same triangles as the visible riverbank.
  const villageTriangles=new Map();
  function villageHeight(x,y){
    const i=Math.floor(x/spacing),j=Math.floor(y/spacing),key=i+','+j;
    if(!villageTriangles.has(key)){
      const patch=[];
      for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
        const v=corner(a,b),w=corner(a+1,b),u=corner(a+1,b+1),s=corner(a,b+1);
        const add=(p,q,r)=>patch.push([p,q,r]);
        bankPatch(v,w,u,add);bankPatch(v,u,s,add);
      }
      villageTriangles.set(key,patch);
    }
    for(const [a,b,c] of villageTriangles.get(key)){
      const dx=x-a[0],dy=y-a[1],ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1];
      const det=ux*vy-uy*vx,u=(dx*vy-dy*vx)/det,v=(dy*ux-dx*uy)/det;
      if(u>=-1e-8&&v>=-1e-8&&u+v<=1.00000001)return a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]);
    }
    return height(x,y);
  }
  for(let i=-19;i<31;i++)for(let j=-18;j<19;j++){
    const a=corner(i,j),b=corner(i+1,j),c=corner(i+1,j+1),d=corner(i,j+1);
    const color=groundColors[Math.floor(noise(i,j)*5)];
    const add=(p,q,r)=>triangle(p,q,r,mix(color,1+(r[2]-p[2])*.065));
    bankPatch(a,b,c,add);bankPatch(a,c,d,add);
  }
  // Share the surveyed boundary vertices so the valley grows continuously out
  // of the playable riverbank. Distant ridges need progressively less geometry.
  const valley=[],outcrops=[];
  function extendEdge(a,b){
    function outer(v,k){
      const x=24+(v[0]-24)*k,y=v[1]*k;
      const ridge=.5+.5*Math.sin(x*.0027+.9*Math.sin(y*.0021))*Math.cos(y*.0041+x*.0012);
      const valleyFloor=Math.min(1,Math.abs(y-creek(x))/160);
      const terrace=clamp((ridge-.54)*4,0,1);
      const z=(ridge*ridge*48+terrace*terrace*(3-2*terrace)*36+9*Math.sin(x*.011+y*.008))*valleyFloor;
      const blend=1-1/k;
      return [x,y,v[2]*(1-blend)+z*blend];
    }
    let lastA=a,lastB=b;
    for(const k of [1.3,1.8,2.5,3.5,5,7,10,15,23,36,56,90,150,250]){
      const nextA=outer(a,k),nextB=outer(b,k);
      const color=mix(groundColors[2],.9+.14*Math.min(1,(nextA[2]+4)/42));
      valley.push({p:[lastA,nextA,nextB],color,mat:28},{p:[lastA,nextB,lastB],color,mat:28});
      // Anchor exposed boulders to the triangle that will actually be drawn.
      const seed=noise(a[0]+k,a[1]);
      if(k<36&&seed>.67){
        const u=.15+.4*noise(a[1],k),v=.12+.22*noise(k,a[0]);
        const [x,y,z]=lastA.map((n,i)=>n+u*(nextA[i]-n)+v*(nextB[i]-n));
        if(Math.abs(y-creek(x))>18){
          const r=(.54+seed**4*2.8)*Math.sqrt(k);
          rock(outcrops,x,y,z-r*.22,r,r*(.55+.46*seed),[104,82,75],seed*4);
        }
      }
      lastA=nextA;lastB=nextB;
    }
  }
  for(let i=-19;i<31;i++){
    extendEdge(corner(i,-18),corner(i+1,-18));extendEdge(corner(i+1,19),corner(i,19));
  }
  for(let j=-18;j<19;j++){
    extendEdge(corner(-19,j+1),corner(-19,j));extendEdge(corner(31,j),corner(31,j+1));
  }
  // Share the lighting normal at sector seams and between successive rings.
  const valleyNormals=new Map();
  for(const face of valley){
    const [a,b,c]=face.p,ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2];
    const vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    const normal=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx];
    face.normals=face.p.map(point=>{
      const key=point.join(',');
      if(!valleyNormals.has(key))valleyNormals.set(key,[0,0,0]);
      const sum=valleyNormals.get(key);
      for(let i=0;i<3;i++)sum[i]+=normal[i];
      return sum;
    });
  }
  for(let x=-74;x<124;x++)waterStrip(faces,x);
  function rock(target,x,y,z,r,h,color,seed){
    // Fit the replacement to the surveyed footprint. The trace index reads
    // exactly the triangles submitted here, including the recesses in each bed.
    if(geology&&target===props&&r>.17){
      const k=Math.abs(Math.floor(seed)),large=r>.7;
      let extent=r;
      if(r>.62){
        extent=0;
        for(let i=0;i<7;i++)extent=Math.max(extent,r*(.7+.35*noise(i,seed)));
      }else if(r>.33){
        // Smaller tilted stones count for villagers even below the cover cutoff.
        // Preserve the surveyed envelope, including the offset of the upper ledges.
        const n=8+Math.floor(noise(seed,16)*4),slope=noise(seed,53)-.5;
        const beds=[[1,-.31],[.988,.18],[.87,.49],[.903,.54],[.73,.785],[.45,.932]];
        extent=0;
        for(let i=0;i<n;i++){
          const a=i*tau/n+seed+.115*noise(i,seed);
          beds.forEach(([size,level],row)=>{
            const q=size*(.81+.183*noise(i,seed+51)+.071*noise(i+seed,row));
            extent=Math.max(extent,r*Math.hypot(Math.cos(a)*q+level*slope*.54,Math.sin(a)*q+.107*level));
          });
        }
      }
      const name=large?'stack'+k%6:'chip'+k%3;
      placeStrata(target,name,x,y,z,seed,extent,h);
      return;
    }
    const cover=target===props&&r>.62;
    if(!cover&&target!==outcrops&&r>.33){
      const count=8+Math.floor(noise(seed,16)*4),slope=noise(seed,53)-.5;
      const layers=[[1,-.31],[.988,.18],[.87,.49],[.903,.54],[.73,.785],[.45,.932]];
      const rings=layers.map(([size,level],row)=>Array.from({length:count},(_,i)=>{
        const a=i*tau/count+seed+.115*noise(i,seed),c=Math.cos(a),s=Math.sin(a);
        const radius=r*size*(.81+.183*noise(i,seed+51)+.071*noise(i+seed,row));
        return [x+c*radius+r*level*slope*.54,y+s*radius+r*.107*level,
          row===0?z-Math.max(.19,h*.48):z+h*(level+(slope*c*.183+.103*(noise(seed,i)-.65))*size)];
      }));
      const tint=mix(color,.84+.32*noise(seed,74));
      for(let i=0;i<count;i++){
        const k=(i+1)%count;
        for(let j=1;j<rings.length;j++){
          const a=rings[j-1],b=rings[j];
          target.push({p:[a[i],a[k],b[k],b[i]],color:mix(tint,[0,.64,.89,1.22,.92,1.025][j]*(.83+.26*noise(seed,i))),mat:2.2});
        }
        const top=rings[rings.length-1];
        target.push({p:[top[i],top[k],[x+r*.16*slope,y+r*.08,z+h]],color:mix(tint,1.12),mat:2.2});
      }
      return;
    }
    const sides=7,base=[],top=[],mat=cover?2.2:2;
    for(let i=0;i<sides;i++){
      const a=i*tau/sides+seed,rr=r*(.7+.35*noise(i,seed));
      base.push([x+Math.cos(a)*rr,y+Math.sin(a)*rr,z-.22]);
      top.push([x+Math.cos(a)*rr*.65,y+Math.sin(a)*rr*.65,z+h*(.58+.28*noise(seed,i))]);
    }
    for(let i=0;i<sides;i++){const k=(i+1)%sides;
      target.push({p:[base[i],base[k],top[k],top[i]],mat,color:mix(color,.78+.22*Math.cos(i*tau/sides))},
        {p:[top[i],top[k],[x+r*.12,y,z+h]],mat,color:mix(color,1.05+.13*Math.cos(i*tau/sides))});
    }
  }
  function buildVent(list,vent,region){
    const {x,y}=vent,z=height(x,y),cold=region?.ventK<140;
    const crust=cold?[193,218,222]:[219,178,105],stone=cold?[90,112,130]:[102,78,65];
    const seam=cold?[135,179,203]:[173,103,55],basalt=[61,57,54];
    // A broken outer apron follows the bank. The upper strata fold into the throat.
    const layers=[
      [1.03,-.09,stone],[.83,.072,basalt],[.67,.14,stone],[.54,.18,seam],
      [.57,.24,stone],[.44,.31,basalt],[.41,.36,seam],[.42,.405,crust],
      [.32,.45,stone],[.29,.52,seam],[.23,.55,crust],[.155,.50,seam],
      [.136,.39,basalt],[.09,.12,[26,24,24]],[0,.11,[16,15,17]]
    ];
    let previous;
    const count=36;
    for(const [index,[r,h,color]] of layers.entries()){
      const ring=Array.from({length:count},(_,i)=>{
        const a=tau*i/count;
        const radius=r*(1+.16*Math.sin(3*a)+.075*Math.sin(7*a)+.19*(noise(i,9)-.5)+.19*(noise(i,index)-.5));
        const px=x+radius*Math.cos(a)-.095*r,py=y+.84*radius*Math.sin(a);
        const relief=.095*(noise(i,1)-.5)+.046*Math.sin(a*4+.5)+.024*noise(i,index);
        const slope=(height(px,py)-z)*clamp(r*1.45,0,1);
        return [px,py,z+h+slope+relief*clamp(r*6,0,1)];
      });
      if(previous)for(let i=0;i<count;i++){
        const j=(i+1)%count;
        const shade=.73+.26*noise(i,13)+.18*noise(index,i);
        const tint=mix(index<12&&noise(i,19)>.79?stone:color,shade);
        const p=r?[previous[i],previous[j],ring[j],ring[i]]:[previous[i],previous[j],ring[i]];
        list.push({p,color:tint,mat:index>=12?2:12.25});
      }
      previous=ring;
    }
    for(let i=0;i<45;i++){
      const a=tau*noise(i,31),r=.49+.73*noise(i,32),size=.028+.145*noise(i,34)**2;
      const px=x+r*Math.cos(a),py=y+.8*r*Math.sin(a);
      rock(list,px,py,height(px,py)+.16*Math.max(0,1.2-r),size,size*(.58+noise(i,36)),i%5?stone:seam,i);
    }
  }
  for(let i=0;i<380;i++){
    const x=noise(i,9)*179-65,y=noise(i,13)*126-63;
    if(Math.hypot(x,y)<12||Math.abs(y-creek(x))<2)continue;
    const size=.14+noise(i,18)**3*1.75;
    const h=size*(.45+noise(i,17));
    const firstFace=props.length;
    rock(props,x,y,height(x,y),size,h,[109,79,77],i);
    if(h>.21){
      let radius=0;
      for(let j=firstFace;j<props.length;j++)for(const [u,v] of props[j].p)
        radius=Math.max(radius,Math.hypot(u-x,v-y));
      pedestrianRocks.push({x,y,r:radius,h});
    }
    if(size>.62)boulders.push({x,y,r:size*.78,h});
  }
  for(let i=0;i<94;i++){
    const x=-54+noise(i,122)*152,side=noise(i,123)>.5?1:-1;
    for(let j=0;j<5;j++){
      const u=x+1.8*noise(i,j),y=creek(u)+side*(1.3+1.19*noise(i+51,j));
      const r=.055+.21*noise(j,i)**2,z=height(u,y);
      if(z< -1.7-r||z> -1.21)continue;
      rock(props,u,y,z,r,r*.75,[94,79,68],i+j);
    }
  }
  if(geology)for(let i=0;i<34;i++){
    const x=-60+i*5.03,side=i%2?1:-1,y=creek(x)+side*(2.52+.91*noise(i,78));
    const yaw=Math.atan(.325*Math.cos(.065*x)-.28*Math.sin(.14*x));
    placeStrata(props,'scree'+i%3,x,y,0,yaw,.83+.32*noise(i,51),.85,true);
  }
  // A third-person surveyor assembled in local forward, right and up coordinates.
  function box(list,origin,yaw,x,y,z,l,w,h,color){
    const c=Math.cos(yaw),s=Math.sin(yaw),points=[];
    for(const up of [0,h])for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const f=x+u*l/2,r=y+v*w/2;
      points.push([origin[0]+f*c-r*s,origin[1]+f*s+r*c,origin[2]+z+up]);
    }
    for(const [i,shade] of [[0,.67],[1,.82],[2,.92],[3,.75]]){const k=(i+1)%4;
      list.push({p:[points[i],points[k],points[k+4],points[i+4]],color:mix(color,shade)});
    }
    list.push({p:points.slice(4),color:mix(color,1.08)});
  }
  // Keep the terrain depth for the isolated suit pass. Only visible fragments
  // contribute to the halo. Reuse a small local mask at any screen resolution.
  const auraLayers=new WeakMap();
  function suitGlow(ctx,b,w,h,center,r,id,age){
    if(!(r>1)||r>h)return;
    let state=auraLayers.get(b);
    const surface=()=>{
      const c=document.createElement('canvas');
      c.width=c.height=224;
      return c.getContext('2d');
    };
    if(!state){
      state={mask:surface(),fog:surface(),echoes:[]};
      auraLayers.set(b,state);
    }
    const {mask,fog,echoes}=state,layer=SceneGraphics.canvas;
    const size=4.8*r,x=center[0]-size/2,y=center[1]-size/2;
    const tint='rgb('+PersonalModels.emit[id].join(',')+')';
    const clock=age+Math.max(0,age-3)*1.3;
    const strength=(.77+.18*Math.cos(clock*7.854))*Math.min(1,(4-age)*14);
    mask.clearRect(0,0,224,224);
    mask.drawImage(layer,x*layer.width/w,y*layer.height/h,size*layer.width/w,size*layer.height/h,0,0,224,224);
    ctx.save();
    if(id==='time'){
      // Record the complete animated pose, not a copy of the current frame.
      if(age<state.age||b.time-state.last>.28)echoes.length=0;
      state.age=age;
      if(!echoes.length||b.time-state.last>=.055){
        const shot=echoes.length<7?surface():echoes.pop();
        shot.clearRect(0,0,224,224);shot.drawImage(mask.canvas,0,0);
        echoes.unshift(shot);state.last=b.time;
      }
      for(const d of [-1,1]){
        const sample=echoes[Math.min(echoes.length-1,d<0?3:6)];
        const shift=.8+.2*Math.sin(clock*4.2+d*.62);
        ctx.globalAlpha=strength*.79;
        ctx.drawImage(sample.canvas,x+r*d*shift,y-r*.12*shift,size,size);
      }
    }
    mask.globalCompositeOperation='source-in';
    mask.fillStyle=tint;mask.fillRect(0,0,224,224);
    mask.globalCompositeOperation='source-over';
    fog.clearRect(0,0,224,224);
    fog.filter='blur(9px)';fog.drawImage(mask.canvas,0,0);
    fog.filter='blur(2px)';fog.drawImage(mask.canvas,0,0);fog.filter='none';
    // Knock back busy monster textures just outside the actual pilot silhouette.
    ctx.globalAlpha=.92;
    ctx.shadowColor='#041126';ctx.shadowBlur=6;
    ctx.globalCompositeOperation='source-over';
    ctx.drawImage(mask.canvas,x,y,size,size);
    ctx.shadowBlur=0;ctx.shadowColor='transparent';
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=strength*.8;
    ctx.drawImage(fog.canvas,x,y,size,size);
    ctx.restore();
  }
  function astronaut(list,p,g,kit){
    Surveyor.model(list,[p.x,p.y,height(p.x,p.y)+g.jump+(g.deckLift||0)],g,kit,g.first);
  }
  const echoMeshes=[],echoCloth=new WeakMap();
  function drawReplays(g,kit,submit){
    const b=g.gasBattle;
    if(b?.swarm?.crew?.major!=='time'||typeof CrewArts==='undefined')return;
    // Keep independent cloth solvers for the stationary and moving copies.
    // Their clocks are a second apart and must never step the live coat.
    if(!echoCloth.has(b))echoCloth.set(b,[]);
    const instances=echoCloth.get(b);
    for(const f of CrewArts.echoActors(b)){
      const origin=[f.x,f.y,height(f.x,f.y)+(f.pose.jump||0)];
      const prop={...kit,...f.kit};
      const battle=instances[f.tone]??={mode:'combat',swarm:{crew:{major:'time'}}};
      battle.swarm.personal=b.swarm.personal;
      Object.assign(battle,{time:f.t,p:{x:f.x,y:f.y},kit:prop});
      const actor={...f.pose,first:false,clock:f.t,jump:0,airborne:f.pose.jump>.03,
        gasBattle:battle,yaw:f.yaw,fabricMotion:{origin,yaw:f.yaw}};
      const suit=[];
      if(!submit)suit.eva=[];
      Surveyor.model(suit,submit?origin:[0,0,0],actor,prop,false,submit?f.yaw:0);
      if(submit){
        for(const face of suit){
          const tint=f.tone===1?[26,134,164]:[168,57,141];
          submit({...face,color:tint.map((v,i)=>Math.min(255,v+.53*face.color[i]))});
        }
      }else{
        const mesh=echoMeshes[f.tone]=SceneGraphics.build(suit,echoMeshes[f.tone]);
        SceneGraphics.drawEcho(mesh,origin,f.yaw,f.tone);
      }
    }
  }
  function buyerModel(port,origin,yaw){
    const faces=[],color=Markets.ports[port].color;
    const replacement=WorldAssets.get('residents','merchant.'+port);
    if(replacement){WorldAssets.place(faces,replacement,...origin,yaw);return faces}
    Surveyor.model(faces,origin,{facing:yaw,jump:0,stride:0,speed:0},{tool:-1,mods:{thermal:port==='neve',pressure:port==='tal'}},false,yaw,false);
    for(const face of faces){
      if(face.mat===8)face.color=color.map((v,i)=>Math.round(v*.7+face.color[i]*.3));
    }
    // The port livery and enamel buyer's badge are visible on the ground and in conversation.
    box(faces,origin,yaw,.205,-.14,1.33,.05,.095,.105,color);
    box(faces,origin,yaw,.233,-.14,1.37,.01,.068,.015,[232,223,173]);
    if(port==='tal'){
      // Inspection lamp and cooling hoses on the pressure hood.
      box(faces,origin,yaw,.09,.20,1.77,.18,.09,.09,[78,83,69]);
      box(faces,origin,yaw,.185,.20,1.785,.02,.066,.05,[242,213,138]);
      for(const side of [-1,1])box(faces,origin,yaw,-.15,side*.22,1.15,.14,.08,.40,[65,76,67]);
    }else if(port==='neve'){
      box(faces,origin,yaw,-.12,.23,1.80,.06,.05,.24,[102,139,153]);
      box(faces,origin,yaw,-.12,.23,2.04,.06,.05,.025,[231,178,105]);
    }
    return faces;
  }
  const groundMesh=SceneGraphics?.build([...faces,...props]);
  const valleyMesh=SceneGraphics?.build([...valley,...outcrops]);
  // Walking streams the same height field past the local landing chart.
  const tiles=new Map(),tileSize=48;
  // Generate cover for the entire patrol before the camera visits a tile.
  // Enemies, resource placement, weapons and wheels must see the same rocks.
  const patrolBounds={left:-74,right:126,front:7.6,back:207.6};
  const patrolCover=[],patrolRocks=new Map();
  function sectorRocks(i,j,polygons,rocks){
    for(let n=0;n<18;n++){
      const x=(i+noise(i*19+n,j))*tileSize,y=(j+noise(j*23+n,i+41))*tileSize;
      if((x>=-65&&x<=114&&y>=-63&&y<=63)||Math.abs(y-creek(x))<3)continue;
      const r=.25+noise(i+n,j+27)**3*2.2,h=r*(.6+noise(j,n));
      if(geology){
        // The patrol keeps cover for every sector resident in memory. Pair
        // lower-poly Blender slabs here and trace against those same faces.
        const z=height(x,y),k=Math.abs(n+j);
        placeStrata(polygons,'chip'+k%3,x,y,z,k,r,h);
        if(r>.62)placeStrata(polygons,'chip'+(k+1)%3,x,y,z,k+.91,r*.9,h*.59);
      }else rock(polygons,x,y,height(x,y),r,h,[118,88,79],n+j);
      if(r>.62)rocks.push({x,y,r:r*.78,h});
    }
  }
  for(let i=-2;i<=2;i++)for(let j=0;j<=4;j++){
    const out=[];
    sectorRocks(i,j,out,boulders);
    patrolRocks.set(i+','+j,out);
    for(const f of out)patrolCover.push(f);
  }
  for(let i=-20;i<33;i++)for(let j=0;j<53;j++){
    if(i>=-19&&i<31&&j<19)continue;
    const a=corner(i,j),b=corner(i+1,j),c=corner(i+1,j+1),d=corner(i,j+1);
    const add=(x,y,z)=>patrolCover.push({p:[x,y,z]});
    bankPatch(a,b,c,add);bankPatch(a,c,d,add);
  }
  function nearbyTiles(x,y){
    const cx=Math.floor(x/tileSize),cy=Math.floor(y/tileSize),reuse=[];
    for(const [key,tile] of tiles)if(Math.abs(cx-tile.i)>2||Math.abs(cy-tile.j)>2){
      tiles.delete(key);reuse.push(tile.mesh);
    }
    for(let i=cx-2;i<=cx+2;i++)for(let j=cy-2;j<=cy+2;j++){
      const key=i+','+j;if(tiles.has(key))continue;
      const polygons=[],rocks=[];
      for(let a=i*12;a<(i+1)*12;a++)for(let b=j*12;b<(j+1)*12;b++){
        const v=corner(a,b),w=corner(a+1,b),u=corner(a+1,b+1),s=corner(a,b+1);
        const color=groundColors[Math.floor(noise(a,b)*5)];
        const add=(a,b,c)=>polygons.push({p:[a,b,c],color,mat:1});
        bankPatch(v,w,u,add);bankPatch(v,u,s,add);
      }
      for(let a=i*tileSize;a<(i+1)*tileSize;a++){
        const y0=creek(a);if(y0<j*tileSize||y0>=(j+1)*tileSize)continue;
        waterStrip(polygons,a);
      }
      if(patrolRocks.has(key))polygons.push(...patrolRocks.get(key));
      else sectorRocks(i,j,polygons,rocks);
      // Enclose actual vertices, including rocks and water extending across tile seams.
      let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
      for(const f of polygons)for(const [x,y,z] of f.p){
        x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);z0=Math.min(z0,z);z1=Math.max(z1,z);
      }
      const center=[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],radius=Math.hypot(x1-x0,y1-y0,z1-z0)/2+2;
      tiles.set(key,{i,j,center,radius,polygons,rocks,mesh:SceneGraphics?.build(polygons,reuse.pop())});
    }
    return tiles.values();
  }
  const baseRocks=SceneGraphics?.build(props);
  const clothStates=new WeakMap();
  let gearMesh,kitMesh,kitState='',suitMesh,suitState='',soilPattern;
  const borerParts=[];
  const villageMeshes=new Map();
  function residentMesh(name,pose,portrait=false){
    if(!villageMeshes.has(name))villageMeshes.set(name,WorldAssets.meshBuffer());
    const actor=portrait&&!WorldAssets.get('residents',name)&&RuanModel.model(name);
    return villageMeshes.get(name)(actor||RiverVillage.model(name,pose));
  }
  let approachModels;
  function prepareApproachModels(){
    if(!approachModels){
      const names=new Set();
      RiverVillage.life(6,villageHeight,name=>names.add(name));
      approachModels=[...names].filter(name=>name!=='expression.ruan');
    }
    const name=approachModels.pop();
    if(name)residentMesh(name);
  }
  let villageScenery,sceneryRevision=-1;
  let gearPose='';
  function strut(list,a,b,r,color){
    const length=Math.hypot(...b.map((v,i)=>v-a[i]))||1;
    const axis=b.map((v,i)=>(v-a[i])/length),m=Math.hypot(axis[0],axis[2]);
    const u=m?[axis[2]/m,0,-axis[0]/m]:[1,0,0],v=[axis[1]*u[2],axis[2]*u[0]-axis[0]*u[2],-axis[1]*u[0]];
    const rings=[a,b].map(c=>Array.from({length:8},(_,j)=>c.map((n,k)=>n+r*(u[k]*Math.cos(j*tau/8)+v[k]*Math.sin(j*tau/8)))));
    for(let j=0;j<8;j++){const n=(j+1)%8;list.push({p:[rings[0][j],rings[0][n],rings[1][n],rings[1][j]],color})}
    list.push({p:rings[1],color});
  }
  // A grounded survey satellite. Geometry is in the same local frame as
  // the old hull so the recovery point and approach lanes do not change.
  function wreckage(list,x,y,z){
    const origin=[x,y,z],yaw=-.4,c=Math.cos(yaw),s=Math.sin(yaw);
    const at=(f,r,h)=>[x+f*c-r*s,y+f*s+r*c,z+h];
    const paint=[216,191,140],frame=[51,60,66],rust=[179,83,44],rail=[159,152,127];
    const part=(u,v,h,l,w,d,tone,mat=13)=>{
      const start=list.length;
      box(list,origin,yaw,u,v,h,l,w,d,tone);
      for(let i=start;i<list.length;i++)list[i].mat=mat;
    };
    const pipe=(a,b,r,color)=>strut(list,at(...a),at(...b),r,color);
    const bay=WorldAssets.placeProp(list,'satellite',x,y,z,yaw);
    if(!bay){
      part(0,0,-.43,2.78,1.31,1.50,frame);
      part(-.84,0,1.06,1.04,1.18,.28,rail);
      // Service doors and louvres on the exposed end caps.
      for(const side of [-1,1]){
        part(side*1.406,0,-.12,.055,1.22,1.079,rail);
        part(side*1.447,0,.036,.051,.925,.762,frame);
        for(let k=0;k<7;k++)part(side*1.485,0,.094+k*.094,.105,.83,.045,k===5?rust:rail);
        for(const v of [-.56,.56])part(side*1.459,v,-.04,.053,.057,.92,paint);
      }
    }
    for(const side of [-1,1]){
      if(!bay){
        for(let k=0;k<5;k++){
          const u=(k-2)*.552;
          if(k!==3||side<0)part(u,.676*side,-.05,.505,.12,1.027,k===1?rust:paint);
          for(const h of [.14,.862])part(u,.748*side,h,.291,.039,.034,frame);
          part(u,0,1.068,.519,1.21,.064,k===1?rust:paint);
        }
        for(const h of [.018,1.014])pipe([-1.45,side*.729,h],[1.46,side*.729,h],.053,rail);
        for(const u of [-1.387,1.387]){
          pipe([u,side*.72,-.186],[u,side*.72,1.054],.073,frame);
          pipe([u*.881,side*.49,.65],[u*1.21,side*1.058,-.22],.047,rust);
        }
      }
      // One sheared panel droops farther than the intact wing.
      const wing=(u,t,h=0)=>at(u+.08*t,side*(.93+t*2.53),.776-t*(side>0?.66:.31)+u*t*.132+h);
      pipe([0,.65*side,.715],[0,side*1.233,.715],.131,frame);
      for(let i=0;i<6;i++)for(let j=0;j<8;j++){
        if(side>0&&((i<2&&j>=6+i)||(j===7&&i===5)||(j===3&&i===1)))continue;
        const u=(i-3)*.297,t=j/8;
        const tile=(a,b)=>wing(u+a*.283,t+b*.119);
        list.push({p:[tile(0,0),tile(1,0),tile(1,1),tile(0,1)],color:mix([49,88,130],.69+.49*noise(i,j+side)),mat:13.2});
        for(const f of [.34,.68])strut(list,tile(f,0),tile(f,1),.004,rail);
      }
      for(let i=-3;i<=3;i++){
        const u=i*.297;
        strut(list,wing(u,0),wing(u,(side>0&&i===-3)?.703:1),i%3?.012:.031,rail);
      }
      for(const t of [0,.5,1])strut(list,wing(t===1&&side>0?-.297:-.89,t),wing(.89,t),.028,frame);
    }
    for(let i=0;i<9;i++)part(-1.18+i*.084,0,1.34,.039,.91,.048,frame);
    for(let i=0;i<5;i++){
      const loose=t=>at(.3+.14*i+.41*t,.735+.31*Math.sin(t*Math.PI)*(.6+.09*i),.96-.82*t-.37*Math.sin(t*Math.PI));
      for(let k=0;k<9;k++)strut(list,loose(k/9),loose((k+1)/9),.016,i%2?frame:rust);
    }
    pipe([.73,0,1.03],[.72,0,1.54],.119,frame);
    // Ribbed parabolic receiver and feed.
    const dish=(r,a)=>at(.74+r*Math.cos(a),.803*r*Math.sin(a)-.596*r*r,
      1.53+.596*r*Math.sin(a)+.803*r*r);
    for(let j=0;j<24;j++){
      const a=tau*j/24,b=tau*(j+1)/24;
      for(let i=0;i<5;i++){
        const u=i*.112,v=u+.112;
        list.push({p:[dish(u,a),dish(v,a),dish(v,b),dish(u,b)],color:j%4?paint:rail,mat:13});
      }
      strut(list,dish(.56,a),dish(.56,b),.019,frame);
      if(j%8===0)strut(list,dish(.51,a),at(.74,-.384,2.052),.017,frame);
    }
    pipe([.74,-.356,2.021],[.74,-.451,2.124],.07,rust);
    for(let k=0;k<12;k++){
      const u=1.61+noise(37,k)*1.12,v=noise(k,41)*2.53-1.266,p=at(u,v,0);
      const debris=[p[0],p[1],villageHeight(p[0],p[1])-.048];
      box(list,debris,k*2.4,0,0,0,.10+.29*noise(k,7),.077+.14*noise(k,23),.093,k%3?frame:rust);
    }
  }
  function landingGear(gear,strokes){
    const list=[];
    for(let i=0;i<4;i++){
      const f=i<2?-1:1,s=i%2?1:-1,pad=Lander.pad(i,gear,strokes[i]),top=[f*2.9,s*.95,-.42];
      const base=[pad[0],pad[1],pad[2]+.13];
      const joint=top.map((v,k)=>v+(base[k]-v)*.56);
      strut(list,top,joint,.13,[72,83,86]);strut(list,joint,base,.076,[182,178,158]);
      const knee=[f*(2.64+.34*gear),s*(1.22+.53*gear),-.54-.35*gear+.35*strokes[i]];
      strut(list,[f*2.35,s*1.05,-.43],knee,.074,[91,98,96]);
      strut(list,knee,base,.052,[184,155,106]);
      strut(list,[knee[0]-.11,knee[1],knee[2]],[knee[0]+.11,knee[1],knee[2]],.095,[178,136,85]);
      box(list,pad,0,0,0,0,.7,.4,.09,[71,76,74]);
      for(const x of [-.21,.21])box(list,pad,0,x,0,.065,.07,.39,.045,[153,143,115]);
      strut(list,[f*2.7,s*1.42,-.28],[f*2.7,s*1.42,-.73],.22,[74,80,81]);
    }
    return list;
  }
  let dustMesh;
  function drawLandingJets(g,worldPart,time){
    if(g.main>.02)for(const y of [-1.87,1.87]){
      const len=(2+4.8*g.main)*g.main*(1+.045*Math.sin(time*38+y));
      SceneGraphics.exhaust(worldPart([-6.04,y,0]),worldPart([-6.04-len,y,0]),.46);
    }
    if(g.lift>.15)for(const x of [-2.7,2.7])for(const y of [-1.42,1.42]){
      const a=worldPart([x,y,-.73]),down=Lander.rotate([0,0,-1],g.pitch,g.bank,g.heading);
      const clearance=(a[2]-villageHeight(a[0],a[1]))/Math.max(.35,-down[2]);
      const len=Math.min(clearance,Math.min(3.4,g.lift*.40)*(.94+.06*Math.cos(time*32+x+y)));
      if(len>0)SceneGraphics.exhaust(a,a.map((v,i)=>v+len*down[i]),.20);
    }
  }
  function drawDownwash(g,eye,right,up){
    if(!g.cloud.length)return;
    const depth=d=>(d.x-eye[0])**2+(d.y-eye[1])**2+(d.z-eye[2])**2;
    const faces=g.cloud.slice().sort((a,b)=>depth(b)-depth(a)).map(d=>{
      const age=1-d.life/d.max,alpha=Math.min(1,age*7)*(1-age);
      const coords=[[-1,-1,alpha],[1,-1,alpha],[1,1,alpha],[-1,1,alpha]];
      return {p:coords.map(([x,y])=>[d.x,d.y,d.z].map((v,i)=>v+d.size*(x*right[i]*1.48+y*up[i]*.54))),
        normals:coords,color:[194,160,129],mat:27};
    });
    dustMesh=SceneGraphics.build(faces,dustMesh);SceneGraphics.draw(dustMesh);
  }
  const droneFaces=[],oreFaces=[];
  // Tapered armour, two exposed lift ducts and a raised dorsal fin keep the roll readable in silhouette.
  const armour=[179,161,124],edge=[75,87,90],bronze=[184,112,61],rubber=[45,55,59];
  const frame=(x,w,z,h)=>[[x,-w*.68,z+h],[x,-w,z+.03],[x,-w*.74,z-h],[x,w*.74,z-h],[x,w,z+.03],[x,w*.68,z+h]];
  function bridgeRings(a,b,color){
    for(let i=0;i<a.length;i++){const j=(i+1)%a.length;droneFaces.push({p:[a[i],a[j],b[j],b[i]],color})}
  }
  const nose=frame(-.54,.23,.01,.10),belt=frame(-.19,.38,.06,.21),aft=frame(.48,.24,.03,.13);
  bridgeRings(nose,belt,edge);bridgeRings(belt,aft,armour);
  droneFaces.push({p:nose,color:rubber},{p:aft,color:edge});
  const sensorStart=droneFaces.length;
  box(droneFaces,[0,0,0],0,-.55,0,.015,.038,.35,.052,[255,148,62]);
  const sensorEnd=droneFaces.length;
  for(const side of [-1,1]){
    const hub=.71*side;
    strut(droneFaces,[.04,side*.18,.22],[.14,side*.24,.42],.045,edge);
    strut(droneFaces,[.14,side*.24,.42],[.40,side*.24,.42],.04,bronze);
    strut(droneFaces,[-.22,side*.25,.025],[-.10,hub,.04],.07,edge);
    strut(droneFaces,[.32,side*.21,.11],[.12,hub,.02],.056,armour);
    const rim=(radius,z)=>Array.from({length:16},(_,i)=>[.03+radius*1.1*Math.cos(i*tau/16),hub+radius*Math.sin(i*tau/16),z]);
    const top=rim(.35,.055),lip=rim(.29,.087),inner=rim(.225,-.14),base=rim(.30,-.18);
    bridgeRings(top,lip,armour);bridgeRings(lip,inner,rubber);bridgeRings(inner,base,bronze);bridgeRings(base,top,edge);
    for(let i=0;i<7;i++){
      const a=i*tau/7,blade=(r,b)=>[.03+r*Math.cos(b),hub+r*Math.sin(b),-.05];
      droneFaces.push({p:[blade(.045,a),blade(.24,a+.18),blade(.24,a+.52),blade(.045,a+.66)],color:[104,121,122]});
    }
    strut(droneFaces,[.03,hub,-.10],[.03,hub,.04],.068,bronze);
    const fin=[[.19,side*.24,.12],[.47,side*.22,.12],[.55,side*.24,.44],[.44,side*.24,.42]];
    droneFaces.push({p:fin,color:edge},{p:fin.slice().reverse(),color:edge});
  }
  if(geology)placeStrata(oreFaces,'veinBed',0,0,0);
  else rock(oreFaces,0,0,0,1.18,.84,[96,89,78],5);
  const bedrock=oreFaces.slice();
  const crystalParts=[];
  for(let j=0;j<9;j++){
    const start=oreFaces.length;
    if(geology){
      placeStrata(oreFaces,'spire'+j,0,0,0);
      crystalParts.push(oreFaces.slice(start));
      continue;
    }
    const a=j*2.4,x=.65*Math.cos(a),y=.53*Math.sin(a),h=.42+.66*noise(3,j),ring=[],rim=[];
    const width=.22+.14*noise(21,j),lean=.12+.32*noise(j,23);
    for(let i=0;i<5;i++){
      const b=i*tau/5+a,r=width*(.65+.55*noise(i+11,j+4));
      ring.push([x+r*Math.cos(b),y+.75*r*Math.sin(b),.11]);
      rim.push([x+lean*Math.cos(a)+.82*r*Math.cos(b),y+lean*Math.sin(a)+.82*r*Math.sin(b),h+.20*noise(j+2,i+8)]);
    }
    const top=[x+lean*Math.cos(a),y+lean*Math.sin(a),h+.236];
    const inner=rim.map(v=>v.map((q,k)=>q+(top[k]-q)*.12));
    const shoulder=ring.map((v,i)=>v.map((q,k)=>q*.19+rim[i][k]*.81));
    for(let i=0;i<5;i++){
      const n=(i+1)%5,tint=mix([46,156,146],.71+.52*noise(j,i));
      oreFaces.push({p:[ring[i],ring[n],shoulder[n],shoulder[i]],color:tint,mat:11.25},
        {p:[shoulder[i],shoulder[n],rim[n],rim[i]],color:mix(tint,1.22),mat:11.25},
        {p:[rim[i],rim[n],inner[n],inner[i]],color:[167,235,210],mat:11.25},
        {p:[inner[i],inner[n],top],color:mix([121,211,187],.70+.42*noise(i,j+9)),mat:11.25});
      const edge=(row,u)=>row[i].map((v,k)=>v+(row[n][k]-v)*u+.006*(v-top[k]));
      oreFaces.push({p:[edge(ring,0),edge(ring,.034),edge(shoulder,.034),edge(shoulder,0)],color:[194,162,94],mat:13});
    }
    crystalParts.push(oreFaces.slice(start));
  }
  const wreckFaces=droneFaces.map((face,i)=>i>=sensorStart&&i<sensorEnd?{...face,color:[38,42,41]}:face);
  const uploadDrone=WorldAssets.meshBuffer(),uploadWreck=WorldAssets.meshBuffer();
  function droneModel(alive){
    const body=WorldAssets.get('drone','body');
    return alive?(body||WorldAssets.get('props','drone')||droneFaces):
      (WorldAssets.get('drone','wreck')||body||WorldAssets.get('props','droneDown')||wreckFaces);
  }
  const oreMesh=SceneGraphics?.build(oreFaces);
  const bedrockMesh=SceneGraphics?.build(bedrock);
  const crystalMeshes=crystalParts.map(faces=>SceneGraphics?.build(faces));
  // Cast toward the solid base through the same facets drawn in both renderers.
  function oreContact(t,eye,aim){
    const base=[t.x,t.y,height(t.x,t.y)],o=eye.map((v,i)=>v-base[i]);
    const ray=aim.map((v,i)=>v-eye[i]);
    const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
    let nearest=1;
    for(const {p} of oreFaces){
      const a=p[0],offset=o.map((v,i)=>v-a[i]);
      for(let j=1;j<p.length-1;j++){
        const e=p[j].map((v,i)=>v-a[i]),f=p[j+1].map((v,i)=>v-a[i]);
        const h=cross(ray,f),det=dot(e,h);if(Math.abs(det)<1e-7)continue;
        const u=dot(offset,h)/det;if(u<0||u>1)continue;
        const q=cross(offset,e),v=dot(ray,q)/det;if(v<0||u+v>1)continue;
        const d=dot(f,q)/det;if(d>=0&&d<nearest)nearest=d;
      }
    }
    return eye.map((v,i)=>v+nearest*ray[i]);
  }
  function drawBrokenOre(t,draw){
    const ground=height(t.x,t.y);
    draw(-1,[t.x,t.y,ground-.32],.79,0,0);
    for(let i=0;i<crystalParts.length;i++){
      const angle=i*2.4,age=Math.max(0,t.cut.age-i*.009),fall=Math.min(1,age/(.54+.03*(i%4)));
      const travel=(.73+.18*(i%4))*fall*(2-fall);
      const lift=(.37+.12*(i%3))*4*fall*(1-fall);
      const x=t.x+Math.cos(angle)*travel,y=t.y+Math.sin(angle)*travel;
      const bounce=clamp((age-.54-.03*(i%4))/.16,0,1);
      const z=ground+lift+fall*(height(x,y)-ground+.035)+.23*bounce*(1-bounce);
      draw(i,[x,y,z],1-.70*fall*fall,fall*(i%2?1.05:-.98),fall*Math.sin(angle)*.62);
    }
  }
  function targetPose(t){
    const ground=height(t.x,t.y);
    if(t.kind==='ore')return {xyz:[t.x,t.y,ground],size:1,pitch:0,bank:0};
    const r=t.reaction,age=r?.age??.62;
    if(t.attitude){
      const a=t.attitude,flash=Math.max(0,1-a.age/.12);
      return {xyz:[t.x,t.y,ground+t.h],size:1,yaw:a.yaw,bank:a.bank,
        pitch:t.hp?-.23*Math.sin(Math.min(1,a.age/.45)*Math.PI):0,light:flash?[flash,.64*flash,.2*flash]:undefined};
    }
    const fall=t.hp?0:Math.min(1,(age/.52)**2);
    const wobble=Math.sin(age*15)*Math.exp(-age*5.8);
    const strength=(r?.variant==='lance'?2.1:r?.variant==='scatter'?1.8:r?.tool===0?1.25:.93)*(r?.enhanced?1.45:1),deflection=r?strength*wobble:0;
    const dx=r?.dx||0,dy=r?.dy||0;
    const z=t.hp?t.h:(r?.height??.17)*(1-fall)+.17*fall;
    const sag=r&&t.hp?.28*(r.enhanced?1.6:1)*Math.sin(Math.PI*Math.min(1,age/r.stagger))**2:0;
    const flash=Math.max(0,1-age/.16)**2;
    const light=flash?(r.tool===0?[1.4,.73,.22]:[.42,.95,1.55]).map(v=>v*flash):undefined;
    return {xyz:[t.x,t.y,ground+z-sag],yaw:t.heading||0,size:1-.26*fall,light,
      pitch:-dx*deflection,bank:.39*fall-dy*deflection};
  }
  function start(){return {heading:0,yawRate:0,trim:0,main:0,plasma:0,skinGlow:0,trackX:0,trackY:0,target:null,inbound:false,yaw:.05,tilt:.15,facing:0,speed:0,vx:0,vy:0,jump:0,vz:0,stride:0,first:false,alt:22,worldZ:null,landingSpeed:-1.6,lift:3.6,dynamic:true,camBlend:0,pitch:0,bank:0,gear:0,gearTarget:0,strokes:[0,0,0,0],feet:0,pitchRate:0,rollRate:0,dust:0,dustCarry:0,cloud:[],seed:7193,departed:false,contact:false,settled:0,damage:0,abort:0,camX:null,camY:null,camZ:null}}
  function look(g,dx,dy){g.yaw+=dx;g.tilt=clamp(g.tilt+dy,-.45,.69)}
  function walkable(x,y,jump=0){
    const blocked=b=>jump+.27<b.h&&Math.abs(x-b.x)<b.r+.22&&Math.hypot(x-b.x,y-b.y)<b.r+.22;
    if(arena)return !arena.blocks.some(blocked);
    return !boulders.some(blocked)&&!tiles.get(Math.floor(x/tileSize)+','+Math.floor(y/tileSize))?.rocks.some(blocked);
  }
  function walk(g,p,dt,forward,side,run,home,footing=1,village=false,impact=null,residents=null){
    const n=Math.max(1,Math.hypot(forward,side)),speed=(run?8:4.8)*footing,c=Math.cos(g.yaw),s=Math.sin(g.yaw);
    const uphill=(height(p.x+(forward*c-side*s)/n,p.y+(forward*s+side*c)/n)-height(p.x,p.y));
    const strideSpeed=speed/(1+Math.max(0,uphill)*1.7);
    const damp=1-Math.exp(-(g.jump>.01?1.25:forward||side?7:11)*dt);
    g.vx+=((forward*c-side*s)*strideSpeed/n-g.vx)*damp;g.vy+=((forward*s+side*c)*strideSpeed/n-g.vy)*damp;
    const x=p.x+g.vx*dt,y=p.y+g.vy*dt;
    function clear(x,y){
      if(hullRadius(x,y,home)<1)return false;
      if(residents&&SloSettlement.blocksPilot(p,{x,y},residents))return false;
      if(village==='camp'?SloSettlement.occupied(x,y,.26):village&&RiverVillage.occupied(x,y,.25))return false;
      return walkable(x,y,g.jump);
    }
    const prevX=p.x,prevY=p.y;
    if(clear(x,p.y))p.x=x;
    if(clear(p.x,y))p.y=y;
    if(dt){g.vx=(p.x-prevX)/dt;g.vy=(p.y-prevY)/dt}
    // An external shove moves the suit through collision checks without driving a run cycle.
    if(impact){
      impact.vx=p.x===prevX?0:impact.vx*(1-damp);
      impact.vy=p.y===prevY?0:impact.vy*(1-damp);
    }
    const walkX=g.vx-(impact?.vx||0),walkY=g.vy-(impact?.vy||0);
    g.speed=Math.hypot(walkX,walkY);g.stride+=g.speed*dt*2.8;
    // Keep the original stride clock for game events and tool animations.
    if(typeof SloStride!=='undefined'){
      const runWeight=clamp((g.speed-4.8)/3.2,0,1);
      g.footPhase=((g.footPhase||0)+dt*clamp(g.speed/4.8,0,1)/SloStride.period(runWeight))%1;
    }
    if(g.speed>.2){
      g.walkYaw=Math.atan2(walkY,walkX);
      const d=g.walkYaw-g.facing;g.facing+=Math.atan2(Math.sin(d),Math.cos(d))*damp;
    }
    if(typeof SloSprint!=='undefined')SloSprint.field(g,dt,forward,side,run);
    g.vz-=7.3*dt;g.jump=Math.max(0,g.jump+g.vz*dt);if(!g.jump)g.vz=0;
  }
  function solidRock(x,y,padding){return (arena?.blocks||boulders).some(b=>b.h>.56&&Math.hypot(x-b.x,y-b.y)<b.r+padding)}
  function unsafeLanding(x,y,village=false){
    if(village==='camp'?SloSettlement.occupied(x,y,5.7):village&&(RiverVillage.occupied(x,y,3.6)||Math.hypot(x-RiverVillage.market.x,y-RiverVillage.market.y)<6.4))return true;
    const slope=Math.hypot(height(x+.5,y)-height(x-.5,y),height(x,y+.5)-height(x,y-.5));
    return slope>.28||Math.abs(y-creek(x))<3||boulders.some(b=>Math.hypot(x-b.x,y-b.y)<b.r+3.4)||
      Math.hypot(x-36,y+6)<5||Math.hypot(x-51,y-14)<4;
  }
  function descend(g,p,dt,forward,side,vertical,precise=false,power=false,brake=false,village=false){
    Lander.step(g,p,dt,forward,side,vertical,precise,villageHeight,(x,y)=>unsafeLanding(x,y,village),power,brake);
  }
  function hullRadius(x,y,home){
    const heading=home.pose?.heading||0,c=Math.cos(heading),s=Math.sin(heading),dx=x-home.x,dy=y-home.y;
    return ((dx*c+dy*s)/5.6)**2+((-dx*s+dy*c)/2.6)**2;
  }
  function exitPoint(home,village=false,exitToward=null){
    // After the defense, regroup on the side facing the market rather than behind the parked hull.
    const angle=exitToward?Math.atan2(exitToward.y-home.y,exitToward.x-home.x):(home.pose?.heading||0)+Math.atan2(8.5,-5.5);
    for(let i=0;i<12;i++){
      const a=angle+i*tau/12,x=home.x+9*Math.cos(a),y=home.y+9*Math.sin(a);
      if((village==='camp'?!SloSettlement.occupied(x,y,.3):!village||!RiverVillage.occupied(x,y,.3))&&walkable(x,y)&&!boulders.some(b=>Math.hypot(x-b.x,y-b.y)<b.r+.3))return {x,y};
    }
    return {x:home.x-5.5,y:home.y+8.5};
  }
  function traceEnd(a,b,home){
    const steps=Math.max(1,Math.ceil(Math.hypot(...b.map((v,i)=>v-a[i]))/.45));
    for(let i=1;i<=steps;i++){
      const k=i/steps,x=a[0]+(b[0]-a[0])*k,y=a[1]+(b[1]-a[1])*k,z=a[2]+(b[2]-a[2])*k;
      if(z<height(x,y)||hullRadius(x,y,home)+((z-height(home.x,home.y)-1.7)/1.45)**2<1||
        boulders.some(o=>Math.abs(o.x-x)<o.r&&Math.hypot(x-o.x,y-o.y)<o.r*.8&&z<height(o.x,o.y)+o.h*.85))return [x,y,z];
    }
    return b;
  }
  function clearSight(a,b,home){return traceEnd(a,b,home)===b}
  // Index the riverbank's rendered triangles once, including fixtures in this encounter.
  function createCoverTrace(fixtures){
    const cells=new Map(),cell=v=>Math.floor(v/8);
    const sub=(a,b)=>a.map((v,i)=>v-b[i]);
    const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
    for(const face of (arena?[...arena.cover,...fixtures]:[...faces,...props,...patrolCover,...fixtures])){
      if(face.mat===5)continue; // Water surface
      const points=face.p,a=points[0];
      for(let i=2;i<points.length;i++){
        const b=points[i-1],c=points[i],ab=sub(b,a),ac=sub(c,a);
        const tri={a,ab,ac,n:cross(ab,ac),top:Math.max(a[2],b[2],c[2]),bottom:Math.min(a[2],b[2],c[2])};
        for(let x=cell(Math.min(a[0],b[0],c[0]));x<=cell(Math.max(a[0],b[0],c[0]));x++)
          for(let y=cell(Math.min(a[1],b[1],c[1]));y<=cell(Math.max(a[1],b[1],c[1]));y++){
            const key=x+','+y;
            if(!cells.has(key))cells.set(key,[]);
            cells.get(key).push(tri);
          }
      }
    }
    return (from,to)=>{
      const d=sub(to,from),minZ=Math.min(to[2],from[2]),maxZ=Math.max(to[2],from[2]);
      let nearest=1;
      for(let x=cell(Math.min(from[0],to[0]));x<=cell(Math.max(from[0],to[0]));x++)
        for(let y=cell(Math.min(from[1],to[1]));y<=cell(Math.max(from[1],to[1]));y++){
          for(const tri of cells.get(x+','+y)||[]){
            if(tri.top<minZ||tri.bottom>maxZ)continue;
            const denom=dot(tri.n,d);
            if(Math.abs(denom)<1e-10)continue;
            const offset=sub(from,tri.a),t=-dot(tri.n,offset)/denom;
            if(t<0||t>=nearest)continue;
            const edge=cross(offset,d),u=-dot(edge,tri.ac)/denom,v=dot(edge,tri.ab)/denom;
            if(u>=-1e-8&&v>=-1e-8&&u+v<=1+1e-8)nearest=t;
          }
        }
      return nearest===1?to:from.map((v,i)=>v+d[i]*nearest);
    };
  }
  function updateCollectionCamera(g,kit,dt){
    if(kit.flow&&kit.intake?.kind==='water'){
      const {x,y}=kit.intake;
      g.waterWake={x,y,strength:Math.min(1,(g.waterWake?.strength||0)+dt*5)};
    }else if(g.waterWake){
      g.waterWake.strength-=dt*1.5;
      if(g.waterWake.strength<=0)g.waterWake=null;
    }
    if(g.first){g.collectBlend=0;g.collectYaw=0;return}
    const active=kit.tool===3&&kit.module==='gas'&&kit.flow>0&&!kit.intake?.ambient;
    const ease=1-Math.exp(-dt*(active?6.5:5));
    g.collectBlend=(g.collectBlend||0)+(Number(active)-(g.collectBlend||0))*ease;
    // At Slo the drying nets hang along the river side of the vent.
    const marketSide=kit.region===FieldEnvironment.regions.slo&&Math.cos(g.facing)>0;
    const offset=g.collectYaw||0,target=active?g.facing+(marketSide?1:-1)*Math.PI*.49-g.yaw:0;
    const delta=Math.atan2(Math.sin(target-offset),Math.cos(target-offset));
    g.collectYaw=Math.atan2(Math.sin(offset+delta*ease),Math.cos(offset+delta*ease));
  }
  function entryHalo(ctx,x,y,size,angle,projected,heat,time){
    if(!(heat>.004))return;
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(size,size);
    ctx.globalCompositeOperation='screen';
    for(let i=0;i<16;i++){
      const phase=i*tau/16,ripple=.015*Math.sin(3*phase+time*7);
      const px=.28*Math.cos(phase)-.12*projected,py=(.25+ripple)*Math.sin(phase);
      ctx.save();ctx.translate(px,py);ctx.scale(1+.9*projected,1);
      const glow=ctx.createRadialGradient(0,0,0,0,0,.19);
      glow.addColorStop(0,'rgba(255,189,81,'+(.62*heat)+')');
      glow.addColorStop(.47,'rgba(255,102,36,'+(.33*heat)+')');
      glow.addColorStop(1,'rgba(255,65,18,0)');
      ctx.fillStyle=glow;ctx.fillRect(-.19,-.19,.38,.38);ctx.restore();
    }
    ctx.restore();
  }
  // Test the projected suit, including airborne and falling enemies. World Y
  // alone cannot say which enemy is between the camera and the player.
  function coverPilot(b,p,g,right,up,front,fades){
    const s=b?.swarm;
    if(!s||b.mode!=='combat')return false;
    const z=height(p.x,p.y)+(g.jump||0)+(g.deckLift||0)+.94;
    function overlaps(e){
      const x=e.x-p.x,y=e.y-p.y;
      if(x*x+y*y>49)return false;
      const scale=e.scale??1;
      // Include extended claws and weapon reach in the broad phase. Only a
      // real overlap in the shared depth buffer can colour a suit pixel.
      const radius=(e.chief?2.65:e.small?.56:1.04)*scale;
      const center=e.chief?1.05+(e.slam?1.52*GasForms.guardianLift(e):0):e.small?.38:e.type==='steam'?1.6:.66;
      const dz=height(e.x,e.y)+(e.z||e.suspended||0)+(e.throwZ||0)+center*scale-z;
      const depth=x*front[0]+y*front[1]+dz*front[2];
      const lateral=x*right[0]+y*right[1];
      const vertical=x*up[0]+y*up[1]+dz*up[2];
      // Distance to the projected torso segment, including the nearest side
      // of a large shell whose centre may still be behind the player.
      const gap=Math.hypot(lateral,Math.max(0,Math.abs(vertical)-.65));
      const edge=Math.min(radius+(e.chief?2.4:.46)-gap,radius-depth);
      if(edge<=0)return false;
      if(fades){
        const t=clamp(edge/(.46+radius*.49),0,1);
        // Zero defers the guardian for the silhouette pass at full opacity.
        fades.set(e,e.chief?0:.84*t*t*(3-2*t));
      }
      return true;
    }
    if(!fades)return b.enemies.some(overlaps)||!!s.falling?.some(overlaps)||!!b.slo?.guards?.some(overlaps);
    b.enemies.forEach(overlaps);
    s.falling?.forEach(overlaps);
    b.slo?.guards?.forEach(overlaps);
    return fades.size>0;
  }
  // Fade the locator out as the camera approaches. The close view relies on
  // ordinary depth testing, even when a boss passes in front of the camera.
  function locatorStrength(depth,focus,h){
    if(depth<=.25)return 0;
    const size=2*focus/(depth*h);
    const t=clamp((.26-size)/.11,0,1);
    return t*t*(3-2*t);
  }
  // Intersect the depth-tested suit with the nearer enemy layer. No tint on
  // exposed clothing, scenery, or enemies that are behind the pilot.
  let hiddenSuit;
  const rimOffsets=Array.from({length:8},(_,i)=>[Math.cos(i*tau/8),Math.sin(i*tau/8)]);
  function captureOcclusion(w,h,locator){
    const layer=SceneGraphics.canvas,scaleX=layer.width/w,scaleY=layer.height/h;
    // Both masks use the same physical pixel grid, including on high-DPI screens.
    const side=Math.ceil(6.6*locator.r*Math.max(scaleX,scaleY));
    const x=Math.round(locator.center[0]*scaleX-side/2);
    const y=Math.round(locator.center[1]*scaleY-side/2);
    if(!hiddenSuit||hiddenSuit.suit.canvas.width<side){
      const make=()=>{
        const canvas=document.createElement('canvas');
        canvas.width=canvas.height=Math.ceil(side/128)*128;
        return canvas.getContext('2d');
      };
      hiddenSuit={suit:make(),outline:make()};
    }
    const {suit,outline}=hiddenSuit;
    const crop=target=>target.drawImage(layer,x,y,side,side,0,0,side,side);
    suit.clearRect(0,0,side,side);
    crop(suit);
    return ()=>{
      // Outline the pose before clipping it, so a passing claw cannot draw a
      // false seam across the pilot. The dark edge separates mint from flares.
      const unit=clamp(layer.height/756,.8,3);
      const coat=color=>{
        suit.globalCompositeOperation='source-in';
        suit.fillStyle=color;
        suit.fillRect(0,0,side,side);
        suit.globalCompositeOperation='source-over';
      };
      const rim=(radius,color)=>{
        coat(color);
        for(const [dx,dy] of rimOffsets)
          outline.drawImage(suit.canvas,0,0,side,side,dx*radius,dy*radius,side,side);
      };
      outline.clearRect(0,0,side,side);
      rim(3.1*unit,'#022337');
      rim(1.65*unit,'#92fff3');
      const cyan=suit.createLinearGradient(0,side*.34,0,side*.66);
      cyan.addColorStop(0,'#1ddfcb');
      cyan.addColorStop(.5,'#00bdb7');
      cyan.addColorStop(1,'#007c91');
      coat(cyan);
      outline.drawImage(suit.canvas,0,0,side,side,0,0,side,side);
      outline.globalCompositeOperation='destination-in';
      crop(outline);
      outline.globalCompositeOperation='source-over';
      locator.paint=ctx=>{
        ctx.save();
        ctx.globalAlpha=.96*locator.opacity;
        ctx.drawImage(outline.canvas,0,0,side,side,x/scaleX,y/scaleY,side/scaleX,side/scaleY);
        ctx.restore();
      };
    };
  }
  // Keep the same foreground transparency under bright trails. Sample the
  // composed scene (including the boss), never a cut-out of the player.
  let contactPatch;
  function softenTrails(ctx,{center,r,opacity}){
    const side=224,size=3.8*r,x=center[0]-size/2,y=center[1]-size/2;
    if(!contactPatch){
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=side;
      const brush=canvas.getContext('2d');
      const half=side/2;
      const mask=brush.createRadialGradient(half,half,0,half,half,half);
      mask.addColorStop(0,'#000d');mask.addColorStop(.38,'#000b');
      mask.addColorStop(1,'#0000');
      contactPatch={brush,mask};
    }
    const {brush,mask}=contactPatch;
    const m=ctx.getTransform();
    brush.clearRect(0,0,side,side);
    brush.drawImage(ctx.canvas,x*m.a+m.e,y*m.d+m.f,size*m.a,size*m.d,0,0,side,side);
    brush.globalCompositeOperation='destination-in';
    brush.fillStyle=mask;brush.fillRect(0,0,side,side);
    brush.globalCompositeOperation='source-over';
    return out=>{
      out.save();out.globalAlpha=opacity;
      out.drawImage(brush.canvas,x,y,size,size);out.restore();
    };
  }
  function render(ctx,p,g,landing,sites,items,home,time,w,h,kit,orbitFrame=null,pilot=null){
    WorldAssets.prepareFrontier();
    const contacts=[];
    const separateHull=!!orbitFrame;
    const air=landing?clamp((g.alt-40)/240,0,1):0;
    const framing=landing||g.first?0:(g.collectBlend||0);
    const yaw=landing?g.heading-.58*g.camBlend+air*g.bank*.62:g.yaw+(g.first?0:g.collectYaw||0),cy=Math.cos(yaw),sy=Math.sin(yaw),first=!landing&&g.first;
    const fx=landing?null:kit?.fx,kickAge=fx?.tool===1?(fx.duration??.24)-fx.life:0;
    const age=fx?.vein?fx.vein.cut.age:fx?.tool===0&&fx.hit?fx.contactAge:kickAge;
    const gunCameraGain=fx?.tool===1?(first?.18:0):1;
    const bump=gunCameraGain*Math.sin(Math.min(1,age/.16)*Math.PI)*Math.exp(-age*10)*(fx?.broken?1.8:fx?.vein?.48:fx?.enhanced?1.55:1);
    const sightLift=gunCameraGain*(fx?.variant==='scatter'?.083:fx?.variant==='lance'?.055:fx?.variant==='hush'?.009:kit?.fx?.enhanced?.043:.029)*Math.sin(Math.min(1,kickAge/.18)*Math.PI)*Math.exp(-kickAge*9);
    const tilt=landing?.26-.13*g.camBlend+.15*air-g.pitch*.56*air:g.tilt-sightLift+.16*framing,ct=Math.cos(tilt),st=Math.sin(tilt);
    const follow=(landing?21-5*g.camBlend:first?.27:(g.followDistance??4.25)*(1-.24*framing))+(first?.035:.21)*bump;
    const shoulder=(landing?0:first?.115:Math.min(.61,follow*.14)*(1-framing))+(fx?.tool===0?.115:.036)*bump;
    const reach=framing*Math.min(1.35,.5*Math.hypot(FieldKit.vent.x-p.x,FieldKit.vent.y-p.y));
    let eyeX=(landing?(g.camX??p.x):p.x+reach*Math.cos(g.facing))-follow*cy-shoulder*sy,eyeY=(landing?(g.camY??p.y):p.y+reach*Math.sin(g.facing))-follow*sy+shoulder*cy;
    const extraHeight=landing?Lander.altitude(g.alt)-g.alt:0;
    let eyeZ=landing?Math.max(height(eyeX,eyeY)+1.3,(g.worldZ??height(p.x,p.y)+g.alt)+extraHeight+clamp((g.camZ??g.worldZ)-g.worldZ,-1.3,1.3)+2.25+follow*Math.tan(tilt)):Math.max(height(eyeX,eyeY)+.48,height(p.x,p.y)+g.jump+(first?1.60:1.33+.58*clamp((follow-1.35)/2.9,0,1)-.65*framing)+follow*Math.sin(tilt));
    let focus=h*.9*(g.lensScale??1),front=[cy*ct,sy*ct,-st],right=[-sy,cy,0],up=[cy*st,sy*st,ct];
    // Sight along the left side of the reduction box, clear of the motor.
    if(first&&(kit?.tool===2||kit?.tool===3)&&typeof SloBorer!=='undefined'){
      eyeX+=.165*sy-.068*cy;eyeY-=.165*cy+.068*sy;
    }
    if(g.surveyEye)[eyeX,eyeY,eyeZ]=g.surveyEye;
    if(first&&kit?.tool===1&&kit.ranged==='lance')focus*=1.85;
    const mid=h*.5,dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
    if(pilot){
      // Carry the orbital eye, lens and screen orientation through entry. Ease
      // the framing in camera coordinates so the eye never crosses the hull.
      const u=clamp((Lander.altitude(g.alt)-120)/3880,0,1),k=u*u*(3-2*u);
      const mix=(a,b)=>a+(b-a)*k;
      const z=g.worldZ+1.65+extraHeight,offset=[eyeX-p.x,eyeY-p.y,eyeZ-z];
      const shift=[right,up,front].map((axis,i)=>mix(dot(offset,axis),dot(pilot.offset,[pilot.right,pilot.up,pilot.front][i])));
      const a=Math.atan2(pilot.front[1],pilot.front[0]);
      const y=yaw+Math.atan2(Math.sin(a-yaw),Math.cos(a-yaw))*k;
      const t=mix(tilt,-Math.asin(clamp(pilot.front[2],-1,1)));
      const roll=Math.atan2(pilot.right[2],pilot.up[2])*k;
      const baseR=[-Math.sin(y),Math.cos(y),0],baseU=[Math.cos(y)*Math.sin(t),Math.sin(y)*Math.sin(t),Math.cos(t)];
      front=[Math.cos(y)*Math.cos(t),Math.sin(y)*Math.cos(t),-Math.sin(t)];
      right=baseR.map((r,i)=>r*Math.cos(roll)+baseU[i]*Math.sin(roll));
      up=baseU.map((v,i)=>v*Math.cos(roll)-baseR[i]*Math.sin(roll));
      [eyeX,eyeY,eyeZ]=[p.x,p.y,z].map((v,i)=>v+right[i]*shift[0]+up[i]*shift[1]+front[i]*shift[2]);
      focus=mix(focus,pilot.focal);
    }
    function transform(v){
      const delta=[v[0]-eyeX,v[1]-eyeY,v[2]-eyeZ];
      return [dot(delta,right),dot(delta,up),dot(delta,front)];
    }
    function screen(v){return [w/2+v[0]*focus/v[2],mid-v[1]*focus/v[2]]}
    const horizon=mid-focus*Math.tan(tilt);
    const sky=ctx.createLinearGradient(0,Math.min(0,horizon-h*.5),0,Math.max(1,horizon+h*.3));
    sky.addColorStop(0,'#182842');sky.addColorStop(.55,'#706a83');sky.addColorStop(.8,'#c69b99');sky.addColorStop(1,'#e9b395');
    ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
    if(skyline.complete&&skyline.naturalWidth){
      const width=focus*3.45,height=width*skyline.naturalHeight/skyline.naturalWidth;
      const turn=(yaw/tau)%1,offset=w/2-width*(.41+turn*2);
      const top=horizon-height*.807;
      ctx.fillStyle='#23465b';ctx.fillRect(0,0,w,Math.max(0,top+1));
      const start=Math.floor(-offset/width),end=Math.ceil((w-offset)/width);
      for(let i=start;i<end;i++){
        ctx.save();ctx.translate(offset+i*width,top);
        if(Math.abs(i)%2){ctx.translate(width,0);ctx.scale(-1,1)}
        ctx.drawImage(skyline,-.7,0,width+1.4,height);ctx.restore();
      }
    }else{
    const angle=a=>Math.atan2(Math.sin(a-yaw),Math.cos(a-yaw));
    const moonX=w/2+Math.tan(angle(.42))*focus,moonY=horizon-h*.23;
    if(Math.abs(angle(.42))<1.2){
      const r=h*.088,grad=ctx.createRadialGradient(moonX-r*.4,moonY-r*.35,0,moonX,moonY,r);
      grad.addColorStop(0,'#fbe9c3');grad.addColorStop(.7,'#dcbeb0');grad.addColorStop(1,'#998d9c');
      ctx.fillStyle=grad;ctx.beginPath();ctx.arc(moonX,moonY,r,0,tau);ctx.fill();
      ctx.strokeStyle='#f4d7b6a6';ctx.lineWidth=Math.max(2,h*.007);ctx.beginPath();ctx.ellipse(moonX,moonY,r*1.52,r*.21,-.28,0,Math.PI);ctx.stroke();
    }
    for(let layer=0;layer<2;layer++){
      ctx.beginPath();ctx.moveTo(0,h);
      for(let x=0;x<=w+8;x+=8){
        const theta=yaw+Math.atan((x-w/2)/focus),freq=layer?21:13;
        const ridge=.045+.055*Math.abs(Math.sin(theta*freq+layer))+.045*Math.cos(theta*7+layer)+.015*Math.sin(theta*57);
        ctx.lineTo(x,horizon+h*(.035*layer-ridge));
      }
      ctx.lineTo(w,h);ctx.fillStyle=layer?'#926f78':'#aa8586';ctx.fill();
    }
    ctx.fillStyle='#a46c5d';ctx.fillRect(0,Math.max(0,horizon+h*.04),w,h);
    }
    if(landing)Atmosphere.draw(ctx,w,h,[eyeX+(g.trackX||0)*air,eyeY+(g.trackY||0)*air,eyeZ],cy,sy,ct,st,focus,time,orbitFrame,{front,right,up});
    // In orbital overlap the surface sector is below the far clip plane.
    // Only the projected pose is needed to composite the shared hull.
    const heating=landing&&(g.plasma>.004||g.skinGlow>.004);
    const airspeed=heating?Math.hypot(g.vx,g.vy,g.landingSpeed):0;
    const flow=airspeed?[g.vx/airspeed,g.vy/airspeed,g.landingSpeed/airspeed]:[0,0,0];
    const flowX=dot(flow,right),flowY=-dot(flow,up);
    const flowAngle=Math.atan2(flowY,flowX),projectedFlow=Math.hypot(flowX,flowY);
    if(separateHull){
      const z=g.worldZ+1.65+extraHeight,v=transform([p.x,p.y,z]),[x,y]=screen(v);
      return {x,y,flowAngle,projectedFlow,size:14*focus/v[2],az:Math.atan2(p.y-eyeY,p.x-eyeX)-g.heading,
        el:Math.atan2(eyeZ-z,Math.hypot(p.x-eyeX,p.y-eyeY)),pitch:g.pitch,bank:g.bank};
    }
    function inFrame(pos,radius){
      const [x,y,z]=transform(pos);
      // Plane normals are unnormalised in camera space.
      return z+radius>.25 && Math.abs(x)<z*w/(2*focus)+radius*Math.hypot(1,w/(2*focus))
        && Math.abs(y)<z*h/(2*focus)+radius*Math.hypot(1,h/(2*focus));
    }
    const queue=[];
    function submit(face){
      const world=face.p,dx=world[0][0]-eyeX,dy=world[0][1]-eyeY;
      const regional=face.mat===28;
      if(!regional&&(dx*cy+dy*sy< -7||dx*dx+dy*dy>11000))return;
      let verts=world.map(transform);
      if(verts.some(v=>v[2]<.25)){
        const clipped=[];
        for(let i=0;i<verts.length;i++){const a=verts[i],b=verts[(i+1)%verts.length];
          if(a[2]>=.25)clipped.push(a);
          if((a[2]<.25)!==(b[2]<.25)){const t=(.25-a[2])/(b[2]-a[2]);clipped.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,.25])}
        }
        if(clipped.length<3)return;verts=clipped;
      }
      const xy=verts.map(screen);
      if(xy.every(v=>v[0]<0)||xy.every(v=>v[0]>w)||xy.every(v=>v[1]<0)||xy.every(v=>v[1]>h))return;
      const d=verts.reduce((sum,v)=>sum+v[2],0)/verts.length;
      const fog=regional?clamp(d/4300,0,.88):clamp((d-16)/132,0,.7),rgb=face.color.map((v,i)=>Math.round(v+( [179,137,133][i]-v)*fog));
      const bayUV=face.mat===-7&&world.every(v=>transform(v)[2]>.25)?face.uv:null;
      queue.push({d,xy,world,bayUV,soil:(face.mat===1||regional&&d<520)&&verts.length===3&&world.every(v=>transform(v)[2]>.25),color:'rgb('+rgb.join(',')+')'});
    }
    const gpu=SceneGraphics?.available;
    const mode=typeof Origin==='undefined'?'fade':Origin.settings.visibility;
    let locator;
    if(gpu&&mode!=='off'&&!first&&!landing&&!g.conversation&&g.gasBattle?.mode==='combat'){
      const target=[p.x,p.y,height(p.x,p.y)+g.jump+(g.deckLift||0)+1];
      const center=transform(target);
      const opacity=locatorStrength(center[2],focus,h);
      const fades=mode==='tint'?null:new Map();
      if(opacity>0&&coverPilot(g.gasBattle,p,g,right,up,front,fades)){
        if(fades)for(const [actor,strength] of fades)fades.set(actor,strength*opacity);
        const bossMask=fades&&Array.from(fades.keys()).some(e=>e.chief);
        locator={center:screen(center),r:focus/center[2],opacity,fades,bossMask};
      }
    }
    const vent=FieldKit.vent,ventZ=height(vent.x,vent.y)+.48;
    const collecting=kit?.flow&&kit.intake;
    let nozzle;
    if(collecting){
      const tip=Surveyor.collectorNozzle(g,kit);
      const facing=first?g.yaw:g.facing,c=Math.cos(facing),s=Math.sin(facing);
      nozzle=[p.x+tip[0]*c-tip[1]*s,p.y+tip[0]*s+tip[1]*c,height(p.x,p.y)+g.jump+tip[2]];
    }
    const groundTiles=landing||arena?null:nearbyTiles(p.x,p.y);
    if(!gpu&&arena){for(const face of arena.faces)submit(face)}
    else if(!gpu){
      if(landing&&eyeZ<3500){
        for(const face of valley)submit(face);
        for(const face of outcrops)submit(face);
      }
      if(landing){for(const face of faces)submit(face)}
      else for(const tile of groundTiles)for(const face of tile.polygons)submit(face);
      for(const face of props)submit(face);
    }
    const shipX=landing?p.x:home.x,shipY=landing?p.y:home.y,pose=landing?g:home.pose;
    const shipZ=pose?.worldZ??height(shipX,shipY)+(landing?g.alt:-.12);
    const pitch=pose?.pitch||0,bank=pose?.bank||0,gear=pose?.gear??1,strokes=pose?.strokes||[.12,.12,.12,.12];
    const heading=pose?.heading||0;
    const body=[shipX,shipY,shipZ+1.65+extraHeight];
    const worldPart=local=>Lander.rotate(local,pitch,bank,heading).map((v,i)=>v+body[i]);
    if(sceneryRevision!==WorldAssets.revision){
      sceneryRevision=WorldAssets.revision;villageScenery=null;kitState='';
    }
    const state=(home.remote?'remote':kit?'field':'approach')+(kit?.region?.ventK??'')+sites.map(site=>[site.id,site.port,site.name||site.x,site.abandoned,site.ruined,site.read,items.has(site.id),site.camp?.online].join(':')).join(',');
    const detail=[];
    const atVillage=sites.some(site=>site.port==='slo');
    const camp=sites.find(s=>s.camp)?.camp;
    const inhabitants=camp?(time,h,submit,pose)=>RiverVillage.campLife(time,h,submit,pose,camp.people,camp.lift):atVillage&&RiverVillage.life;
    const villageInView=atVillage&&!sites.some(s=>s.abandoned)&&Math.hypot(eyeX-29,eyeY-14)<85&&(!landing||g.alt<70&&inFrame([29,14,2],26));
    if(gpu&&landing&&atVillage&&!villageInView&&approachModels?.length!==0)prepareApproachModels();
    if(!arena&&(!gpu||state!==kitState||!kitMesh)){
    if(camp)RiverVillage.camp(detail,villageHeight,box,camp.online);
    buildVent(detail,FieldKit.vent,kit?.region);
    for(const site of sites){
      const {x,y,id}=site,z=height(x,y);
      if(site.ruined){
        RiverVillage.ruins(detail,villageHeight,box);
      }else if(site.relic){
        if(WorldAssets.placeProp(detail,site.relic,x,y,z)){
          WorldAssets.placeProp(detail,site.read?'dataRead':'dataLive',x,y,z);
          continue;
        }
        const part=(...args)=>box(detail,[x,y,z],0,...args);
        const signal=site.read?[88,112,111]:[72,249,230];
        const relay=site.relic==='relay';
        part(0,0,-.35,.88,1.26,1.28,[44,54,65]);
        part(0,0,.92,.91,1.33,.11,[187,117,66]);
        part(.45,0,.32,.025,.91,.46,[17,33,42]);
        for(let k=0;k<4;k++)part(.48,-.32+k*.06,.38+k*.087,.02,.22+k*.12,.029,signal);
        for(const sign of [-1,1]){
          part(.46,.56*sign,.1,.07,.06,.75,signal);
          part(-.33,.56*sign,.96,.065,.056,relay?1.05+sign*.25:.15,[88,88,77]);
        }
        if(relay){
          part(-.33,0,1.75,.14,1.25,.095,[144,93,64]);
          part(-.33,-.56,1.94,.095,.095,.23,signal);
        }else for(let n=0;n<6;n++)part(0,n*.18-.45,1.03,.75,.115,.12,[111,146,149]);
      }else if(id==='merchant'){
        const counter=WorldAssets.get('buildings','counter');
        if(counter)WorldAssets.place(detail,counter,x,y,z);
        else if(site.port==='slo')RiverVillage.counter(detail,villageHeight,box,x,y,z);
        else if(WorldAssets.placeProp(detail,site.port==='neve'?'roofNeve':'roofTal',x,y,z)){
          WorldAssets.placeProp(detail,'ledger',x+.55,y,z+.035);
        }
        else{
          const part=(...args)=>box(detail,[x,y,z],0,...args);
          part(0,0,-.1,3.6,3.5,.16,[107,101,83]);
          for(const side of [-1,1])part(-1.25,side*1.45,0,.14,.14,2.6,[74,89,89]);
          part(-.25,0,2.6,3.0,3.4,.16,Markets.ports[site.port].color);
          part(.55,0,.05,.55,2,.83,[89,106,105]);
          part(.55,0,.88,.72,2.1,.09,[194,163,107]);
        }
        if(site.port==='slo'){
          if(site.abandoned){
            const shutter=(...args)=>box(detail,[x,y,z],0,...args);
            shutter(.35,0,1.19,.12,2.78,2.35,[38,49,61]);
            for(let i=0;i<13;i++)shutter(.43,0,.16+i*.175,.06,2.76,.13,[67,78,86]);
            for(const sign of [-1,1]){
              shutter(.48,sign*1.3,1.2,.1,.12,2.4,[29,34,41]);
              shutter(.55,sign*1.3,1.58,.06,.08,.52,[255,89,44]);
            }
            shutter(.48,0,1.57,.06,2.48,.13,[242,154,54]);
          }
          if(!villageScenery){
            villageScenery=[];
            RiverVillage.build(villageScenery,villageHeight,box,riverLevel);
          }
          for(const face of villageScenery)detail.push(face);
        }else detail.push(...buyerModel(site.port,[x-.25,y,z+.08],0));
      }else if(id==='wreck'){
        wreckage(detail,x,y,z);
      }else if(id==='water'){
        if(WorldAssets.placeProp(detail,'surveyMast',x,y,z))continue;
        const mast=(...args)=>box(detail,[x,y,z],0,...args);
        const level=Math.max(riverLevel,z);
        for(let k=0;k<3;k++){
          const u=x+.387*Math.cos(k*tau/3),v=y+.387*Math.sin(k*tau/3);
          strut(detail,[u,v,height(u,v)-.18],[x,y,level+.69],.047,[82,96,99]);
        }
        mast(0,0,0,.13,.13,2.3,[173,140,97]);
        for(let row=0;row<4;row++)mast(0,0,1.25+row*.24,.16,.16,.10,[232,218,180]);
        mast(0,0,2.3,.37,.37,.16,[94,186,181]);
        mast(0,0,2.46,.42,.42,.045,[49,73,81]);
        for(const sign of [-1,1]){
          mast(0,.248*sign,1.76,.08,.466,.063,[62,84,87]);
          mast(0,.434*sign,1.57,.147,.124,.4,[222,133,59]);
          mast(0,.434*sign,1.942,.165,.15,.055,[60,81,87]);
        }
      }else if(id!=='resident'&&!items.has(id)&&!(kit&&id==='ore')){
        if(id==='ore')WorldAssets.place(detail,oreFaces,x,y,z);
        else for(let n=0;n<6;n++){
          const a=n*2.4,u=x+Math.cos(a)*.66,v=y+Math.sin(a)*.52;
          const r=.13+.31*noise(723,n);
          if(WorldAssets.placeProp(detail,n%2?'rawStone':'rawMineral',u,v,villageHeight(u,v),a,r))continue;
          rock(detail,u,v,villageHeight(u,v),r,r*(.54+.51*noise(n,41)),n%2?[162,144,122]:[74,152,146],n+3);
        }
      }
    }

    for(let i=0;i<20;i++){
      const a=i*tau/20,r=7,x=Math.cos(a)*r,y=Math.sin(a)*r;
      box(detail,[x,y,height(x,y)],a,0,0,0,.16,.7,.065,[196,201,155]);
    }
    if(gpu){kitMesh=SceneGraphics.build(detail,kitMesh);kitState=state}
    }
    if(gpu){
      const eye=[eyeX,eyeY,eyeZ];
      const scale=ctx.getTransform().a;
      const actors=[],shadows=[];
      if(villageInView||camp)inhabitants(time,villageHeight,(name,pos,size,pitch,yaw,roll=0,owner)=>{
        if(!landing||inFrame(pos,3*Math.max(...size)))actors.push([name,pos,size,pitch,yaw,roll,owner]);
        if(camp?['heru','carrier','ruan'].includes(name):['carrier','buyer','vendor'].includes(name))shadows.push(pos[0],pos[1]);
      },g.ruanExpression);
      SceneGraphics.start(Math.round(w*scale),Math.round(h*scale),eye,right,up,front,[2*focus/w,2*focus/h],false,time,home.remote?[-10000,-10000,0]:[shipX,shipY,landing?g.alt:0],landing||home.remote?[-1000,-1000,0]:[p.x,p.y,g.jump]);
      if(camp&&!landing&&!kit)SceneGraphics.surfaceClimate?.('neve');
      if(kit&&!landing){
        SceneGraphics.surfaceClimate?.(kit.region===FieldEnvironment.regions.neve?'neve':kit.region===FieldEnvironment.regions.tal?'tal':'slo');
        SceneGraphics.droneShadows(kit.targets);
        if(geology&&!arena)SceneGraphics.rockShadows?.(boulders,p,kit.targets);
      }
      if(!landing&&g.gasBattle?.swarm&&(kit?.tool===0||kit?.tool===1&&g.crewStep)&&!g.jump)
        SceneGraphics.bootShadows?.(Surveyor.bootShadows(g,kit));
      if(g.trike)SceneGraphics.droneShadows([{kind:"drone",x:g.trike.x,y:g.trike.y,h:-1,heading:g.trike.yaw}]);
      if(g.crawler)SceneGraphics.droneShadows([g.crawler.front,g.crawler.rear].map(b=>({kind:'drone',x:b.x,y:b.y,h:-1,heading:b.yaw})));
      if(g.surfaceProbe){
        const q=g.surfaceProbe;
        SceneGraphics.droneShadows([{kind:'drone',x:q.x,y:q.y,h:Math.max(0,q.z-height(q.x,q.y)),heading:q.a+Math.PI/2}]);
      }
      SceneGraphics.groundShip(heading,landing?g.lift:0,landing,pilot?.sun);
      if(g.waterWake)SceneGraphics.waterWake(g.waterWake.x,g.waterWake.y,g.waterWake.strength);
      else if(!landing&&height(p.x,p.y)+g.jump< -1.58)SceneGraphics.waterWake(p.x,p.y,Math.min(1,g.speed*.42));
      if(g.gasBattle?.cabin)SceneGraphics.cabinLighting(p.x,p.y,g.gasBattle.cabin.slide);
      if(villageInView||camp)SceneGraphics.villageShadows(shadows,camp?.footprints);
      if(landing&&eyeZ<5000)SceneGraphics.draw(valleyMesh);
      if(arena){arena.mesh??=SceneGraphics.build(arena.faces);SceneGraphics.draw(arena.mesh)}
      else if(landing)SceneGraphics.draw(groundMesh);
      else {for(const tile of groundTiles)if(!g.gasBattle||inFrame(tile.center,tile.radius))SceneGraphics.draw(tile.mesh);SceneGraphics.draw(baseRocks)}
      if(!arena)SceneGraphics.draw(kitMesh);
      let drawEnemies;
      const drawLens=battle=>{
        if(battle.swarm?.crew?.major==='well')
          SceneGraphics.battleAir?.(battle,eye,right,up,front,focus*scale,transform,height);
      };
      if(g.gasBattle){
        const battle=g.gasBattle;
        if(battle.cabin)BankCabin.draw(battle.cabin,eyeZ);
        GasDefense.drawIntake();GasDefense.drawTerrain(battle);
        // Keep the dust behind targets, the gravitational lens behind the pilot.
        const major=battle.swarm?.crew?.major;
        if(major&&major!=='well')SceneGraphics.battleAir?.(battle,eye,right,up,front,focus*scale,transform,height);
        drawEnemies=GasForms.draw(battle,undefined,locator?.fades||!!locator,inFrame);
        if(!locator)drawLens(battle);
      }
      if(g.trike)SloTrike.render(g.trike);
      if(g.crawler)SloCrawler.render(g.crawler);
      if(g.surfaceProbe&&!g.sensorView){
        const q=g.surfaceProbe;
        SceneGraphics.draw(ScoutProbes.mesh(q.type,q.working,true),[q.x,q.y,q.z],[q.scale,q.scale,q.scale],q.pitch,q.bank||0,q.a);
      }
      const portrait=villageInView&&!WorldAssets.get('residents','head.ruan')&&!WorldAssets.get('residents','ruan')
        &&SceneGraphics.merchantPose(g.ruanExpression);
      const skinned=portrait&&actors.some(a=>a[0]==='ruan')&&SceneGraphics.drawRuan?.(
        [31.75,18.3,villageHeight(31.75,18.3)+.006],eye,front,right,up,[2*focus/w,2*focus/h],time,g.ruanExpression);
      for(const [name,pos,size,pitch,yaw,roll,owner] of actors){
        if(skinned&&owner==='ruan')continue;
        if(portrait&&name==='expression.ruan')continue;
        SceneGraphics.draw(residentMesh(name,g.ruanExpression,portrait),pos,size,pitch,roll,yaw);
      }
      if(!home.remote){
        if(heating)SceneGraphics.heatFlow(flow,g.skinGlow);
        ExpeditionVessel.draw(body,[.1167,.1167,.1167],pitch,bank,heading);
        if(heating)SceneGraphics.heatFlow();
        const gearKey=[gear,...strokes].map(v=>Math.round(v*70)).join(',');
        if(gearKey!==gearPose){gearMesh=SceneGraphics.build(landingGear(gear,strokes),gearMesh);gearPose=gearKey}
        SceneGraphics.draw(gearMesh,body,[1,1,1],pitch,bank,heading);
      }
      if(kit)for(const t of kit.targets){
        if(t.kind==='ore'&&!t.hp){
          if(t.cut)drawBrokenOre(t,(i,pos,size,pitch,bank)=>SceneGraphics.draw(i<0?bedrockMesh:crystalMeshes[i],pos,[size,size,size],pitch,bank,0));
          continue;
        }
        const {xyz,size,pitch,bank,yaw,light}=targetPose(t);
        const mesh=t.kind==='ore'?oreMesh:(t.hp?uploadDrone:uploadWreck)(droneModel(t.hp));
        SceneGraphics.draw(mesh,xyz,[size,size,size],pitch,bank,yaw,light);
      }
      if(!landing&&!g.conversation&&!g.trike?.riding){
        const captured=!first&&!g.crewStep&&!kit?.fx&&typeof SloSprint!=='undefined'&&SloSprint.player(g);
        const yaw=kit?.fx?.yaw??(first?g.yaw:g.facing+(captured?captured.offset*captured.blend:0));
        const pose=[first,Math.round(g.stride*5),Math.round(g.speed*2),Math.round((kit?.fx?.pitch??kit?.aimPitch??g.tilt)*36),g.jump>.03,kit?.tool,kit?.meleeId,kit?.fx?.variant,kit?.coil,kit?.heavySelected,kit?.ranged,Math.round((kit?.fx?.life||0)*(kit?.fx?.tool===0?120:45)),Math.round(Math.min(kit?.fx?.contactAge||0,.20)*45),kit?.fx?.bites,kit?.fx?.socketTarget?.map(v=>Math.round(v*40)).join('/')].join(',');
        const battle=g.gasBattle;
        const response=battle&&(battle.exposure||battle.time-(battle.impact?.time??-2)<.83)
          ?Math.floor(battle.time*60):'rest';
        const stance=battle?.swarm&&battle.mode==='combat'&&kit?.tool===1
          ?[Math.round(((g.footYaw??g.facing)-g.facing)*32),Math.round((g.lookLead||0)*32),
            Math.round(Math.cos(g.facing)*g.vx+Math.sin(g.facing)*g.vy),Math.round(-Math.sin(g.facing)*g.vx+Math.cos(g.facing)*g.vy)].join('/'):'';
        const guard=g.fieldCrew&&!first?time:battle?.swarm&&(battle.swarm.crew||kit?.tool===0)?(g.crewStep?battle.time:Math.floor(battle.time*30)):'';
        const suitKey=[typeof SuitLayers!=='undefined'?SuitLayers.stage:0,Surveyor.assetRevision,battle?.swarm?.crew?.major??g.fieldCrew?.major,pose,response,stance,guard,kit?.fx?.previous??battle?.practice?.previous,kit?.tool===3?kit.module:'',kit?.mods?.thermal,kit?.mods?.pressure,Surveyor.instrumentState(kit)].join('|');
        const origin=[p.x,p.y,height(p.x,p.y)+g.jump+(g.deckLift||0)];
        let cloth;
        if(!first&&typeof SuitCloth!=='undefined'&&typeof SloEVA!=='undefined'&&SloEVA.ready){
          cloth=clothStates.get(g);
          if(!cloth){
            cloth={solver:SuitCloth.create(),until:time+1};
            clothStates.set(g,cloth);
          }
          if(captured||suitState!==suitKey||g.speed>.01||cloth.yaw!==yaw||g.jump>.001)cloth.until=time+.85;
          cloth.yaw=yaw;
        }
        if(suitState!==suitKey||!suitMesh||(cloth&&time<cloth.until&&time!==cloth.time)){
          if(cloth)cloth.time=time;
          const suit=[];suit.eva=[];
          // Aim, jump, hit and melee poses own their foot placement.
          const freeStep=cloth&&!g.crewStep&&(captured||g.speed>.01)&&g.footPhase!=null&&g.jump<.01&&
            !kit?.fx&&!battle?.swarm&&response==='rest'&&!g.crawler&&!g.surfaceProbe;
          let surfaceStep=freeStep?SloStride.pose(g.footPhase,clamp(g.speed/4.8,0,1),clamp((g.speed-4.8)/3.2,0,1)):null;
          if(surfaceStep&&captured){
            surfaceStep=SloSprint.blend(surfaceStep,captured.pose,captured.blend);
            // Fit each boot to its own patch of slope without changing the
            // recorded pose shared with the next animation tick.
            const c=Math.cos(yaw),s=Math.sin(yaw);
            const feet=surfaceStep.feet.map(f=>{
              const ground=height(p.x+c*f.x-s*f.y,p.y+s*f.x+c*f.y);
              const dz=clamp(ground-height(p.x,p.y),-.13,.13);
              const weight=clamp(1-f.lift/.16,0,1)*captured.blend;
              return {...f,z:f.z+weight*dz};
            });
            surfaceStep={...surfaceStep,feet};
          }
          borerParts.length=0;
          Surveyor.model(suit,[0,0,0],{...g,borerParts,surfaceStep,clock:time,fabricMotion:{origin,yaw},cloth:cloth?.solver.begin(time,SuitLayers.stage,origin,yaw),
            airborne:g.jump>.03,jump:0},kit,first,0);
          suitMesh=SceneGraphics.build(suit,suitMesh,null,!!battle?.swarm);suitState=suitKey;
        }
        else if(cloth)cloth.solver.sleep(time);
        if(!first)drawReplays(g,kit);
        const charged=battle?.swarm?.personal&&PersonalArms.finishReady(battle);
        if((locator&&(mode==='tint'||locator.bossMask))||(charged&&!first)){
          ctx.drawImage(SceneGraphics.canvas,0,0,w,h);
          // Isolate colour for the aura, retaining ALL world depth.
          SceneGraphics.clearLayer(true);
        }
        if(charged){
          const age=4-(battle.swarm.personal.readyUntil-battle.time),id=battle.swarm.crew.major;
          SceneGraphics.drawChargedSuit(suitMesh,origin,yaw,PersonalModels.emit[id],age,id);
          if(!first){
            const q=transform([p.x,p.y,origin[2]+.95]);
            if(q[2]>.25)suitGlow(ctx,battle,w,h,screen(q),focus/q[2],id,age);
          }
        }else SceneGraphics.draw(suitMesh,origin,[1,1,1],0,0,yaw);
        if(borerParts.length)SloBorer.draw(borerParts,origin,yaw,kit.fx);
        if(kit?.tool===3&&kit.module==='water'&&kit.intake&&kit.valve>0){
          const head=borerParts.find(part=>part.pressure?.module==='siphon');
          if(head){
            const c=Math.cos(yaw),s=Math.sin(yaw);
            const [x,y,z]=head.at(head.pressure.nozzle);
            const [dx,dy,dz]=head.at(1).map((v,i)=>v-head.at(0)[i]);
            SloBorer.drawHose([origin[0]+c*x-s*y,origin[1]+s*x+c*y,origin[2]+z],
              [c*dx-s*dy,s*dx+c*dy,dz],[kit.intake.x,kit.intake.y,-1.7],kit.pumpTime,
              Math.min(1,kit.valve*1.8));
          }
        }
        if(locator){
          const tint=(mode==='tint'||locator.bossMask)?captureOcclusion(w,h,locator):null;
          ctx.drawImage(SceneGraphics.canvas,0,0,w,h);
          SceneGraphics.clearLayer(true);
          // In mixed crowds sample the opaque guardian before any faded mobs.
          if(mode==='tint'){drawEnemies();tint()}
          else SceneGraphics.fadeHostiles(locator.fades,drawEnemies,tint);
          drawLens(battle);
        }
      }
      if(landing)SceneGraphics.glowPass(()=>{
        drawLandingJets(g,worldPart,time);drawDownwash(g,eye,right,up);
        if(g.plasma>.004)SceneGraphics.entrySheath(g,worldPart,flow);
      });
      if(g.surfaceProbe&&!g.sensorView)SceneGraphics.glowPass(()=>{
        const q=g.surfaceProbe;
        for(const port of ScoutProbes.liftPorts(q.type)){
          const anchor=Lander.rotate(port,q.pitch,q.bank,q.a).map((v,i)=>[q.x,q.y,q.z][i]+v*q.scale);
          const length=.45+.13*q.acc[2]+.08*Math.hypot(q.acc[0],q.acc[1])+.025*Math.sin(time*14+port[0]);
          const down=Lander.rotate([0,0,-1],q.pitch,q.bank,q.a);
          SceneGraphics.exhaust(anchor,anchor.map((v,i)=>v+length*down[i]),.105);
        }
      });
      if(kit&&!landing&&!g.gasBattle&&!g.conversation&&Math.hypot(vent.x-p.x,vent.y-p.y)<42){
        const pull=collecting&&kit.module==='gas'&&!kit.intake.ambient?clamp(kit.flow*5,0,1):0;
        SceneGraphics.drawVent([vent.x,vent.y,ventZ],nozzle,pull,kit.region?.ventK<140);
      }
      ctx.drawImage(SceneGraphics.canvas,0,0,w,h);
    }else{
    if(villageInView||camp)inhabitants(time,villageHeight,(name,pos,size,pitch,yaw,roll=0)=>{
      const c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll);
      for(const face of RiverVillage.model(name,g.ruanExpression))submit({...face,p:face.p.map(([a,b,h])=>{
        const up=b*size[1]*sr+h*size[2]*cr,r=b*size[1]*cr-h*size[2]*sr,f=a*size[0]*cp-up*sp;
        return [pos[0]+f*c-r*s,pos[1]+f*s+r*c,pos[2]+a*size[0]*sp+up*cp];
      })});
    },g.ruanExpression);
    if(g.gasBattle){if(g.gasBattle.cabin)BankCabin.draw(g.gasBattle.cabin,eyeZ,submit);GasDefense.drawIntake(submit);GasDefense.drawTerrain(g.gasBattle,submit);GasForms.draw(g.gasBattle,submit)}
    if(!first&&!landing)drawReplays(g,kit,submit);
    if(g.trike)SloTrike.render(g.trike,submit);
    if(g.crawler)SloCrawler.render(g.crawler,submit);
    // The canvas renderer sorts the suit together with the scene.
    if(!landing&&!g.conversation&&!g.trike?.riding)astronaut(detail,p,g,kit);
    if(g.surfaceProbe&&!g.sensorView){
      const q=g.surfaceProbe;
      for(const f of ScoutProbes.geometry(q.type,q.working,true))submit({...f,p:f.p.map(v=>
        Lander.rotate(v,q.pitch,q.bank||0,q.a).map((k,i)=>[q.x,q.y,q.z][i]+k*q.scale))});
    }

    if(kit)for(const t of kit.targets){
      if(t.kind==='ore'&&!t.hp){
        if(t.cut)drawBrokenOre(t,(i,pos,size,pitch,bank)=>{
          for(const f of (i<0?bedrock:crystalParts[i]))detail.push({...f,p:f.p.map(point=>Lander.rotate(point,pitch,bank,0).map((v,j)=>pos[j]+v*size))});
        });
        continue;
      }
      const {xyz,size,pitch,bank,yaw,light}=targetPose(t);
      for(const f of t.kind==='ore'?oreFaces:droneModel(t.hp))detail.push({...f,
        color:light?f.color.map((v,i)=>Math.min(255,v+200*light[i])):f.color,
        p:f.p.map(point=>Lander.rotate(point,pitch,bank,yaw).map((v,i)=>xyz[i]+size*v))});

    }
    if(!home.remote)for(const face of landingGear(gear,strokes))detail.push({...face,p:face.p.map(worldPart)});
    function shadow(x,y,rx,ry){
      const ring=[];
      for(let i=0;i<16;i++){const a=i*tau/16,xx=x+rx*Math.cos(a),yy=y+ry*Math.sin(a);ring.push([xx,yy,height(xx,yy)+.035])}
      detail.push({p:ring,color:[105,73,70]});
    }
    if(kit&&!landing)for(const t of kit.targets){if(t.kind==='drone')shadow(t.x+.33*t.h,t.y+.46*t.h,.76,.6)}
    if(!home.remote)shadow(shipX+.6,shipY+.5,5.8,2.2);
    if(!landing&&!first&&!home.remote)shadow(p.x+.24,p.y+.15,.67,.35);
    for(const f of detail)submit(f);
    const vessel=transform(body);
    if(!home.remote&&vessel[2]>.7&&Math.abs(vessel[0])<vessel[2]*1.9){
      const xy=screen(vessel),size=14*focus/vessel[2];
      const az=Math.atan2(shipY-eyeY,shipX-eyeX)-heading,el=Math.atan2(eyeZ-body[2],Math.hypot(shipX-eyeX,shipY-eyeY));
      queue.push({d:vessel[2],ship:true,xy,size,az,el});
    }
    queue.sort((a,b)=>b.d-a.d);
    for(const q of queue){
      if(q.ship){
        if(heating)entryHalo(ctx,...q.xy,q.size,flowAngle,projectedFlow,g.plasma,time);
        ctx.drawImage(ExpeditionVessel.render(q.az,q.el,pitch,bank,q.size*ctx.getTransform().a),q.xy[0]-q.size/2,q.xy[1]-q.size/2,q.size,q.size);continue;
      }
      ctx.fillStyle=q.color;ctx.beginPath();for(let i=0;i<q.xy.length;i++){const v=q.xy[i];if(i)ctx.lineTo(...v);else ctx.moveTo(...v)}ctx.closePath();ctx.fill();
      if(q.bayUV)CabinFinish.drawFace(ctx,q.xy,q.bayUV);
      if(q.soil&&soilImage.complete&&soilImage.naturalWidth){
        soilPattern??=ctx.createPattern(soilImage,'repeat');
        const [a,b,c]=q.world,[A,B,C]=q.xy;
        const bx=b[0]-a[0],by=b[1]-a[1],cx=c[0]-a[0],cy=c[1]-a[1],det=bx*cy-by*cx;
        const axes=j=>[((B[j]-A[j])*cy-(C[j]-A[j])*by)/det,((C[j]-A[j])*bx-(B[j]-A[j])*cx)/det];
        const [xx,yx]=axes(0),[xy,yy]=axes(1),period=7/soilImage.naturalWidth;
        if(Math.abs(det)>1e-6){soilPattern.setTransform(new DOMMatrix([xx*period,xy*period,yx*period,yy*period,A[0]-xx*a[0]-yx*a[1],A[1]-xy*a[0]-yy*a[1]]));
          ctx.globalAlpha=.8;ctx.fillStyle=soilPattern;ctx.fill();ctx.globalAlpha=1}
      }
    }
    }
    if(g.surfaceProbe){
      ProbeSurface.overlay(ctx,g.surfaceProbe,g.sensorView,v=>{const q=transform(v);return q[2]>.25?screen(q):null},time);
      return;
    }
    if(g.gasBattle){
      const battlePoint=v=>{const q=transform(v);return q[2]>.25?screen(q):null};
      const soften=locator?.fades&&!locator.bossMask&&softenTrails(ctx,locator);
      const relief=locator&&(out=>{if(soften)soften(out);locator.paint?.(out)});
      GasDefense.overlay(ctx,g.gasBattle,battlePoint,h,[eyeX,eyeY,eyeZ],relief);
      if(!first)GasDefense.shieldImpact(ctx,g.gasBattle,battlePoint);
      return;
    }
    const project=v=>{const q=transform(v);return q[2]>.3?screen(q):null};
    function ambientLine(){
      const speaker=camp?.people.find(a=>a.speech);
      if(!speaker||!kit||landing||Math.hypot(p.x-speaker.x,p.y-speaker.y)>13)return;
      const {x,y,speech}=speaker,anchor=project([x,y,villageHeight(x,y)+1.8]);
      if(!anchor||anchor[0]<0||anchor[0]>w||anchor[1]<0||anchor[1]>h)return;
      ctx.save();
      ctx.font='600 16px "Malgun Gothic", sans-serif';
      ctx.textBaseline='middle';ctx.textAlign='center';
      const width=ctx.measureText(speech).width+32;
      const cx=clamp(anchor[0],width/2+8,w-width/2-8),cy=Math.max(44,anchor[1]-21);
      ctx.fillStyle='rgba(6,21,32,.95)';ctx.strokeStyle=speaker.name==='heru'?'#ffc785':'#89e2d2';
      ctx.beginPath();ctx.roundRect(cx-width/2,cy-17,width,34,10);ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(cx-5,cy+17);ctx.lineTo(cx+5,cy+17);ctx.lineTo(cx,cy+24);
      ctx.fillStyle=ctx.strokeStyle;ctx.fill();
      ctx.fillStyle='#f6f8ef';ctx.fillText(speech,cx,cy+1);ctx.restore();
    }
    if(g.conversation){ambientLine();return}
    function line3(a,b,color,width){
      const u=project(a),v=project(b);if(!u||!v)return;
      ctx.beginPath();ctx.moveTo(...u);ctx.lineTo(...v);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
    }
    // Project the moving packet and its wake independently so their size changes with depth.
    function drawVolley(shot){
      const scatter=shot.variant==='scatter',quiet=shot.variant==='hush';
      const rgb=scatter?'255,136,48':quiet?'118,255,176':'73,227,255';
      const tint=a=>'rgba('+rgb+','+a+')';
      function bloom(at,r,a){
        if(!at||a<=0)return;
        const glow=ctx.createRadialGradient(...at,0,...at,r);
        glow.addColorStop(0,'rgba(255,255,229,'+a+')');glow.addColorStop(.23,tint(a*.94));
        glow.addColorStop(.60,tint(a*.32));glow.addColorStop(1,tint(0));
        ctx.fillStyle=glow;ctx.fillRect(at[0]-r,at[1]-r,2*r,2*r);
      }
      ctx.save();ctx.lineCap='round';
      let nozzle=shot.origin;
      if(fx?.variant===shot.variant&&fx.origin===shot.origin){
        const [f,r,z]=Surveyor.muzzle(g,kit);
        const c=Math.cos(fx.yaw),s=Math.sin(fx.yaw);
        nozzle=[p.x+c*f-s*r,p.y+s*f+c*r,height(p.x,p.y)+g.jump+z];
      }
      const muzzle=project(nozzle),launch=Math.max(0,1-shot.age/(quiet?.10:.145));
      bloom(muzzle,Math.max(10,h*(quiet?.033:scatter?.103:.076))*(.5+.5*launch),launch);
      for(const ray of shot.rays){
        const u=Math.min(1,shot.age/ray.duration),age=shot.age-ray.duration;
        const along=f=>shot.origin.map((v,i)=>v+(ray.end[i]-v)*f);
        if(age<.065){
          const trail=quiet?.075:scatter?.098:.17;
          const tip=along(u**1.6),tail=along(Math.min(1,Math.max(0,(shot.age-trail)/ray.duration))**1.6);
          const fade=age<=0?1:1-age/.065,scale=h/520;
          line3(tail,tip,tint(.48*fade),(quiet?6:scatter?9:15)*scale);
          line3(tail,tip,tint(.98*fade),(quiet?2.4:scatter?4:7)*scale);
          line3(tail,tip,'rgba(255,255,238,'+fade+')',(quiet?1.1:2)*scale);
          const depth=transform(tip)[2];
          bloom(project(tip),clamp(focus/Math.max(.3,depth)*(quiet?.11:.23),quiet?4:7,35)*scale,fade);
        }
        if(!ray.contact||age<0||age>.32)continue;
        const q=project(ray.contact);if(!q)continue;
        const size=clamp(focus/transform(ray.contact)[2]*(scatter?.99:quiet?.68:1.5),quiet?11:22,68);
        const f=age/.32,radius=size*(quiet?1.1-.88*f:.2+1.32*f);
        bloom(q,size*(quiet?.95:scatter?.70:1.5),Math.max(0,1-age/.17));
        ctx.strokeStyle=tint((scatter?.48:1)*(1-f));ctx.lineWidth=(quiet||scatter?2:4)*(1-f)+1;
        ctx.beginPath();ctx.ellipse(...q,radius,radius*(scatter?.72:.91),-.3,0,tau);ctx.stroke();
        if(!quiet){
          for(let i=0;i<9;i++){
            const a=i*2.4+ray.end[1],reach=radius*(1.25+.42*Math.sin(i*4));
            const x=Math.cos(a),y=Math.sin(a);
            ctx.beginPath();ctx.moveTo(q[0]+x*reach*.79,q[1]+y*reach*.79);ctx.lineTo(q[0]+x*reach,q[1]+y*reach);ctx.stroke();
          }
        }
      }
      ctx.restore();
    }
    if(!gpu&&landing&&g.main>.03){
      for(const y of [-1.87,1.87]){
        const a=worldPart([-6.04,y,0]),b=worldPart([-6.04-5.4*g.main,y,0]);
        line3(a,b,'rgba(77,189,255,.48)',6);line3(a,b,'#c8f5ff',2);
      }
    }
    if(!gpu&&landing&&(g.lift>.12||g.dust>.01)){
      const strength=clamp(g.lift/7,0,1);
      for(const x of [-2.7,2.7])for(const y of [-1.42,1.42]){
        const start=worldPart([x,y,-.73]),len=Math.min(2.4,Math.max(.05,start[2]-height(start[0],start[1])))*strength*(.88+.12*Math.sin(time*38+x));
        const end=worldPart([x,y,-.73-len]);
        line3(start,end,'rgba(127,210,238,.28)',6);line3(start,end,'rgba(198,244,255,.65)',1.7);
      }
    }
    if(landing){
      ctx.save();
      if(g.alt<85){
        if(g.target){
          const t=g.target,point=a=>{const x=t.x+Math.cos(a)*2.4,y=t.y+Math.sin(a)*2.4;return [x,y,height(x,y)+.12]};
          for(let i=0;i<24;i+=2)line3(point(i*tau/24),point((i+1)*tau/24),'#ffce83',2);
        }
        const hit=ApproachChart.intercept(g,p);
        if(hit&&Math.hypot(hit.x-p.x,hit.y-p.y)<70){
          const z=height(hit.x,hit.y)+.15;
          for(const sign of [-1,1])line3([hit.x-1,hit.y-sign,z],[hit.x+1,hit.y+sign,z],'#e5f2f4',2);
        }
      }
      if(!gpu)for(const d of g.cloud){
        const q=transform([d.x,d.y,d.z]);if(q[2]<.6)continue;
        const [x,y]=screen(q),sz=d.size*focus/q[2],fade=d.life/d.max;
        const grad=ctx.createRadialGradient(x,y,0,x,y,sz);
        grad.addColorStop(0,'rgba(217,178,138,'+(.27*fade*Math.min(1,(1-fade)*7))+')');grad.addColorStop(1,'rgba(217,178,138,0)');
        ctx.fillStyle=grad;ctx.fillRect(x-sz,y-sz,2*sz,2*sz);
      }
      // The ground track makes sideways drift visible during final approach.
      const speed=Math.hypot(g.vx,g.vy);
      if(!g.contact&&g.alt<28&&speed>.65){
        const t=Math.min(2.6,speed/3.2),x=p.x+g.vx*t*.5,y=p.y+g.vy*t*.5;
        const q=project([x,y,height(x,y)+.14]);
        line3([p.x,p.y,height(p.x,p.y)+.12],[x,y,height(x,y)+.14],'#b3f1deaa',1.4);
        if(q){ctx.strokeStyle='#b3f1de';ctx.beginPath();ctx.arc(q[0],q[1],5,0,tau);ctx.stroke()}
      }
      ctx.restore();
    }
    if(kit&&!landing){
      kit.aimEye=[eyeX,eyeY,eyeZ];
      kit.clickRay=(x,y)=>{
        const side=(x-.5)*w/focus,up=(.5-y)*h/focus;
        return [eyeX+65*(cy*ct-sy*side+cy*st*up),eyeY+65*(sy*ct+cy*side+sy*st*up),eyeZ+65*(-st+ct*up)];
      };
      kit.picks=[];ctx.save();ctx.textAlign='center';ctx.font='600 13px "Malgun Gothic", sans-serif';
      const visibleVent=!gpu&&Math.hypot(vent.x-p.x,vent.y-p.y)<42&&clearSight([eyeX,eyeY,eyeZ],[vent.x,vent.y,ventZ+.32],home);
      if(visibleVent){
        for(let i=0;i<18;i++){
          const u=(time*.55+i/18)%1,a=i*2.4+time*.8;
          const plume=[vent.x+u*u*.8+Math.cos(a)*(.08+u*.27),vent.y+Math.sin(a)*(.06+u*.25),ventZ+u*2.35];
          const q=project(plume);if(!q)continue;
          const r=clamp((.13+.40*u)*focus/transform(plume)[2],1,92);
          const fog=ctx.createRadialGradient(...q,0,...q,r);
          fog.addColorStop(0,'rgba(242,221,183,'+(.38*(1-u))+')');fog.addColorStop(1,'rgba(231,212,180,0)');
          ctx.fillStyle=fog;ctx.fillRect(q[0]-r,q[1]-r,2*r,2*r);
        }
      }
      for(const source of [FieldKit.waterSource(p,g.yaw),vent]){
        const d=Math.hypot(source.x-p.x,source.y-p.y);
        if(d>fieldLabelRange)continue;
        const z=source.kind==='water'?-1.7:ventZ;
        const world=[source.x,source.y,z+.16],q=project(world);
        if(!q||!clearSight([eyeX,eyeY,eyeZ],[source.x,source.y,z+.55],home))continue;
        const pick={t:source,x:q[0]/w,y:q[1]/h,r:clamp(.7*focus/transform(world)[2],10,65),width:w,height:h};
        kit.picks.push(pick);
        if(kit.flow||kit.tool===2&&(kit.focus?.kind==='ore'||kit.fx?.vein))continue;
        const cryo=source.kind==='water'&&kit.region.liquidK<120;
        contacts.push({kind:source.kind,name:cryo?'극저온 수로':source.name,x:q[0],y:q[1],distance:d,pick,
          action:d>FieldKit.tools[3].range?'':typeof Origin!=='undefined'&&Origin.settings.autoGather?
            Origin.t(source.kind==='water'?'gatherWater':'gatherGas'):'길게 눌러 '+(source.kind==='water'?'액체 채취':'포집')});
      }
      if(collecting){
        const water=kit.module==='water';
        const facing=first?g.yaw:g.facing,c=Math.cos(facing),s=Math.sin(facing);
        const end=kit.intake.ambient?[nozzle[0]+.65*c,nozzle[1]+.65*s,nozzle[2]+.1]:[kit.intake.x,kit.intake.y,water?-1.68:ventZ];
        if(water&&(!gpu||!borerParts.some(part=>part.pressure?.module==='siphon'))){
          const hose=u=>nozzle.map((v,j)=>v+(end[j]-v)*u-(j===2?.26*Math.sin(Math.PI*u):0));
          const thick=clamp(.055*focus/Math.max(.4,transform(end)[2]),3,14);
          for(let i=0;i<12;i++){
            const a=hose(i/12),b=hose((i+1)/12);line3(a,b,'#214747',thick);
            line3(a,b,(i+Math.floor(time*15))%4===0?'#91d8cf':'#4e8d8c',thick*.50);
          }
          if(!gpu)for(let i=0;i<3;i++){
            const u=(time*.84+i/3)%1,r=.10+.62*u;
            const rim=a=>[end[0]+Math.cos(a)*r,end[1]+Math.sin(a)*r,end[2]+.025];
            for(let j=0;j<16;j++)line3(rim(j*tau/16),rim((j+1)*tau/16),'rgba(172,228,219,'+(.7*(1-u))+')',1.4);
          }
        }else if(!gpu||kit.intake.ambient){
          for(let i=0;i<16;i++){
            const u=(time*1.7+i/16)%1;
            const point=v=>end.map((n,j)=>n+(nozzle[j]-n)*v+
              (1-v)*(j===2?.24+Math.sin(i*1.4+v*4)*.19:.28*Math.cos(i*2.4+v*5+j*2)));
            line3(point(u),point(Math.min(1,u+.095)),'rgba(241,222,179,.69)',1.55);
          }
        }
      }
      for(const t of kit.targets){
        if(t.cut){
          const {end,age,yaw,bites,cracks}=t.cut,broken=!t.hp;
          const nearFace=(eyeX-end[0])*Math.cos(yaw)+(eyeY-end[1])*Math.sin(yaw)<.3;
          const visible=project(end);
          if(visible&&nearFace&&clearSight([eyeX,eyeY,eyeZ],end,home)){
            if(!broken)for(const crack of cracks){
              for(let i=1;i<crack.length;i++){
                // Never bridge two separate faces through open air or the bit.
                if(Math.hypot(...crack[i].map((v,k)=>v-crack[i-1][k]))>.185)break;
                line3(crack[i-1],crack[i],'#1c3532',2.7);
                line3(crack[i-1],crack[i],age<.15?'#ffdf97':'#85bdac',.85);
              }
            }
            const duration=broken?.83:.31;
            if(age<duration){
              const fade=1-age/duration;
              ctx.save();ctx.lineJoin='round';ctx.globalAlpha=fade;
              const depth=transform(end)[2];
              // Slow mineral chips tumble outward, finer cutting sparks travel faster.
              const contact=kit.fx?.vein===t&&!kit.fx.released&&!broken;
              const run=contact?kit.fx.runTime:age;
              if(contact||broken&&age<.16){
                const r=clamp(focus/depth*(broken?.54:.24)*(1+.16*Math.sin(run*65)),4,106);
                const glow=ctx.createRadialGradient(...visible,0,...visible,r);
                glow.addColorStop(0,'#fffbe6');glow.addColorStop(.15,'#ffd981cb');
                glow.addColorStop(.43,'#ffae462e');glow.addColorStop(1,'#ff9a3200');
                ctx.fillStyle=glow;ctx.fillRect(visible[0]-r,visible[1]-r,2*r,2*r);
              }
              for(let j=0;j<(broken?52:26);j++){
                const offset=j*.009,particleAge=broken?age:(run-offset)%.26;
                if(particleAge<0)continue;
                const batch=broken?bites:Math.floor((run-offset)/.26);
                // Eject swarf tangentially from the two moving flutes, using
                // the angle at emission so a chip does not orbit after release.
                const phase=(kit.drillAngle||0)-particleAge*(kit.drillSpeed||0)+j*Math.PI;
                const spin=contact?Math.sin(phase):0;
                const a=yaw+Math.PI+(noise(j,batch)-.5)*(contact?1.8:3.8)+spin*1.18;
                const v=(.6+2.7*noise(batch,j))*(broken?1.65:1);
                const lift=contact?.55+1.35*noise(j+7,batch)+1.86*Math.cos(phase):1.1+2.3*noise(j+7,batch);
                const x=end[0]+Math.cos(a)*v*particleAge,y=end[1]+Math.sin(a)*v*particleAge;
                const z=Math.max(height(x,y)+.035,end[2]+lift*particleAge-5.5*particleAge*particleAge);
                const pos=project([x,y,z]);if(!pos)continue;
                if(j%3===0&&particleAge<.15){
                  const streak=.026+.056*v;
                  line3([x,y,z],[x+streak*Math.cos(a),y+streak*Math.sin(a),z+(lift-11*particleAge)*.048],'#ffe2a4',1.55);
                }else{
                  const r=clamp((broken?.049:.026)*focus/depth*(.5+noise(8,j)),1.2,14);
                  ctx.save();ctx.translate(...pos);ctx.rotate(j+particleAge*(6+j%7));
                  ctx.fillStyle=['#d88444','#206065','#55c2ab','#403e42'][j%4];ctx.beginPath();ctx.moveTo(-r,-r*.30);
                  ctx.lineTo(r*.25,-r*.75);ctx.lineTo(r,r*.22);ctx.lineTo(-r*.33,r*.58);ctx.closePath();ctx.fill();
                  ctx.fillStyle=j%4?'#c5fff0':'#ffe6aa';ctx.beginPath();ctx.moveTo(-r,-r*.30);ctx.lineTo(r*.25,-r*.75);ctx.lineTo(0,0);ctx.fill();ctx.restore();
                }
              }
              for(let j=0;j<5;j++){
                const a=yaw+Math.PI+(j-2)*.44;
                const pos=project([end[0]+Math.cos(a)*age*(1+j*.3),end[1]+Math.sin(a)*age*(1+j*.3),end[2]+age*(.38+j*.24)]);
                if(!pos)continue;
                const r=clamp((.06+age*(broken?.95:.56))*focus/depth,2,78);
                const dust=ctx.createRadialGradient(...pos,0,...pos,r);
                dust.addColorStop(0,'rgba(201,170,132,.26)');dust.addColorStop(1,'rgba(166,156,123,0)');
                ctx.fillStyle=dust;ctx.fillRect(pos[0]-r,pos[1]-r,2*r,2*r);
              }
              ctx.restore();
            }
          }
        }
        if(t.kind==='drone'){
          const pose=targetPose(t),a=t.attitude;
          const part=v=>Lander.rotate(v,pose.pitch,pose.bank,pose.yaw).map((n,i)=>n+pose.xyz[i]);
          const visible=project(pose.xyz)&&Math.hypot(t.x-p.x,t.y-p.y)<42&&clearSight([eyeX,eyeY,eyeZ],pose.xyz,home);
          if(visible){
            ctx.save();ctx.lineCap='round';
            for(const side of [-1,1]){
              const duty=a?(t.hp?(a.age<.16?(side===a.side?.08:.7):.36+Math.max(0,-side*a.bank)*.95):
                Math.max(0,1-a.age/.30)*(side===a.side?.1:.7)):(t.hp?.30:0);
              if(duty<.03)continue;
              const jet=duty*(.93+.07*Math.sin(time*48+side));
              const base=part([.03,.71*side,-.16]),end=part([.03,.71*side,-.16-jet]);
              line3(base,end,'rgba(85,206,239,.38)',clamp(focus/transform(base)[2]*.12,1,14));
              line3(base,base.map((v,i)=>v+(end[i]-v)*.67),'#b4e6dc',clamp(focus/transform(base)[2]*.046,1,6));
            }
            if(a?.pod){
              for(const contact of [a.pod,a.body]){
                if(!contact)continue;
                const body=contact===a.body,u=a.age-contact.time,life=body?.64:.29;
                if(u>life)continue;
                const [cx,cy,cz]=contact.point,fade=1-u/life;
                for(let i=0;i<(body?16:7);i++){
                  const angle=i*2.4+a.yaw,spread=(body?2.1:1.1)*(.4+(i%5)*.17);
                  const at=v=>[cx+Math.cos(angle)*spread*v,cy+Math.sin(angle)*spread*v,
                    cz+.035+Math.max(0,v*((body?.78:1.35)+i%3*.35)-3.9*v*v)];
                  line3(at(Math.max(0,u-.045)),at(u),(body?'rgba(187,138,100,':'rgba(245,196,138,')+fade+')',1+i%3);
                  if(!body)continue;
                  const q=project(at(u));if(!q)continue;
                  const r=clamp(focus/transform(at(u))[2]*(.055+.32*u),1,28);
                  const dust=ctx.createRadialGradient(...q,0,...q,r);
                  dust.addColorStop(0,'rgba(188,141,106,'+.36*fade+')');dust.addColorStop(1,'rgba(161,114,86,0)');
                  ctx.fillStyle=dust;ctx.fillRect(q[0]-r,q[1]-r,2*r,2*r);
                }
              }
            }
            ctx.restore();
          }
        }
        const impact=t.reaction;
        if(impact&&impact.age<.34&&clearSight([eyeX,eyeY,eyeZ],impact.point,home)){
          const age=impact.age,melee=impact.tool===0,fade=1-age/.34;
          const count=t.hp?11:18,seed=impact.point[0]*.31+impact.point[1];
          ctx.save();ctx.lineCap='round';ctx.globalCompositeOperation='lighter';
          if(impact.enhanced){
            // A second expansion follows the baton contact; the focused pulse vents down range.
            for(let wave=0;wave<2;wave++){
              const s=age-wave*.080;if(s<0||s>.24)continue;
              const radius=.09+s*(melee?4.4:3.1),push=melee?0:s*2.8;
              const ring=a=>[impact.point[0]+push*impact.dx-radius*impact.dy*Math.cos(a),
                impact.point[1]+push*impact.dy+radius*impact.dx*Math.cos(a),impact.point[2]+radius*Math.sin(a)];
              const color=(melee?'rgba(255,185,78,':'rgba(165,163,255,')+.78*(1-s/.24)+')';
              let previous=ring(0);
              for(let j=1;j<=24;j++){const next=ring(j*tau/24);line3(previous,next,color,2.7-wave);previous=next}
            }
          }
          if(!melee&&age<.17){
            // Current crosses the hull towards both motor housings.
            const shell=targetPose(t).xyz;
            for(const side of [-1,1]){
              let last=impact.point;
              for(let j=1;j<=5;j++){
                const u=j/5;
                const node=[impact.point[0]*(1-u)+shell[0]*u+.065*Math.sin(j*4+age*58),
                  impact.point[1]*(1-u)+(shell[1]+side*.73)*u,
                  impact.point[2]*(1-u)+shell[2]*u+.13*Math.sin(j*2.7+age*51)];
                line3(last,node,'rgba(152,229,255,'+(1-age/.17)+')',2.2);last=node;
              }
            }
          }
          for(let j=0;j<count;j++){
            const angle=j*2.4+seed,speed=1.5+((j*7)%11)*.33;
            const dx=(.55*Math.cos(angle)+.72*impact.dx)*speed,dy=(.55*Math.sin(angle)+.72*impact.dy)*speed;
            const dz=.8+2.9*Math.sin(j*1.8+.6);
            const pos=s=>[impact.point[0]+dx*s,impact.point[1]+dy*s,impact.point[2]+dz*s-5*s*s];
            line3(pos(Math.max(0,age-.048)),pos(age),melee?'rgba(255,175,78,'+fade+')':'rgba(98,214,255,'+fade+')',1+j%3);
          }
          const point=project(impact.point);
          if(point&&age<.15){
            const radius=clamp(focus/transform(impact.point)[2]*.38,7,64)*(1+age*3);
            const glow=ctx.createRadialGradient(...point,0,...point,radius);
            glow.addColorStop(0,'rgba(255,253,224,'+(1-age/.15)+')');
            glow.addColorStop(.27,melee?'rgba(255,154,53,'+.7*(1-age/.15)+')':'rgba(66,195,255,'+.7*(1-age/.15)+')');
            glow.addColorStop(1,'transparent');ctx.fillStyle=glow;ctx.fillRect(point[0]-radius,point[1]-radius,2*radius,2*radius);
          }
          ctx.restore();
        }
        if(!t.hp)continue;
        const v=transform(t.kind==='ore'?[t.x,t.y,FieldKit.top(t)]:targetPose(t).xyz);if(v[2]<.6)continue;
        const [x,y]=screen(v),ore=t.kind==='ore',r=clamp(focus/v[2]*(ore?1.24:.85),8,h*.55);
        if(x+r<0||x-r>w||y+r<0||y-r>h||!clearSight([eyeX,eyeY,eyeZ],[t.x,t.y,FieldKit.top(t)],home))continue;
        const d=FieldKit.distance(p,g,t);
        const pick={t,x:x/w,y:y/h,r,width:w,height:h};
        kit.picks.push(pick);
        if(ore&&kit.fx?.vein===t&&!kit.fx.released)continue;
        if(Math.hypot(t.x-p.x,t.y-p.y)>fieldLabelRange&&!(kit.rangeTrial&&kit.focus===t))continue;
        contacts.push({kind:t.kind,name:t.name,x,y,distance:d,pick,fraction:t.hp/t.max,
          action:ore&&d<=FieldKit.tools[2].range?(typeof Origin!=='undefined'&&Origin.settings.autoGather?Origin.t('gatherOre'):'길게 눌러 채굴'):t.charge>0?'방전 준비':kit.rangeTrial?(t.alert?'경계 중':'순찰 중'):''});
        const col=t.flash?'#fff4b3':t.kind==='ore'?'#91f0d8':t.charge>0?'#ff7054':'#ffc4a3';
        if(!ore&&kit.focus===t){ctx.strokeStyle=col;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,y,r*.7,0,tau);ctx.stroke()}
      }
      const fx=kit.fx;
      if(fx?.tool===0){
        const elapsed=1-fx.life/FieldKit.tools[0].interval;
        if(elapsed>.36&&elapsed<.77){
          let previous;
          for(let i=0;i<6;i++){
            const t=clamp(elapsed-(5-i)*.027,.36,.70);
            const [f,r,z]=Surveyor.batonTip(g,{tool:0,coil:kit.coil,fx:{tool:0,life:(1-t)*FieldKit.tools[0].interval}});
            const c=Math.cos(fx.yaw),s=Math.sin(fx.yaw);
            const tip=[p.x+f*c-r*s,p.y+f*s+r*c,height(p.x,p.y)+g.jump+z];
            if(previous)line3(previous,tip,(fx.enhanced?'rgba(255,190,84,':'rgba(154,228,204,')+i*.08+')',1+i*(fx.enhanced?1.1:.6));
            previous=tip;
          }
        }
      }
      for(const shot of kit.shots)drawVolley(shot);
      if(fx?.tool===1&&fx.variant==='pulse'){
        const quiet=fx.variant==='hush',alpha=fx.life/.24,u=1-alpha;
        const color=fx.variant==='scatter'?'255,155,70':fx.variant==='lance'?'88,242,224':quiet?'136,189,151':fx.enhanced?'153,119,255':'56,171,250';
        for(const tip of fx.ends||[fx.end]){
          const tail=fx.origin.map((n,i)=>n+(tip[i]-n)*Math.min(1,u*2.2));
          line3(tail,tip,'rgba('+color+','+alpha*(quiet?.27:.52)+')',(fx.enhanced?14:fx.ends?3:quiet?1:7)*alpha+1);
          if(!quiet)line3(tail,tip,'rgba(209,251,255,'+alpha+')',2*alpha);
        }
        const muzzle=project(fx.origin);
        if(!quiet&&muzzle&&u<.42){ctx.fillStyle='rgba(208,249,255,'+alpha+')';ctx.beginPath();ctx.arc(...muzzle,3+7*alpha,0,tau);ctx.fill()}
      }
      ctx.fillStyle=kit.focus?'#9deedb':'#e2e8e4';ctx.fillRect(w/2-2,h/2-1,4,2);
      if(kit.danger>0){ctx.strokeStyle='rgba(255,108,79,'+kit.danger*2+')';ctx.lineWidth=10;ctx.strokeRect(0,0,w,h)}
      ctx.restore();
    }
    const labels=landing?(g.target&&g.alt<80&&Math.hypot(p.x-g.target.x,p.y-g.target.y)>9?[{...g.target,label:'내 표식'}]:[]):[...sites.filter(s=>!s.ruined&&(s.relic||!items.has(s.id))&&!(kit&&s.id==='ore')),{...home,label:'탐사선'}];
    ctx.font='600 13px "Malgun Gothic", sans-serif';ctx.textAlign='center';
    for(const site of labels){
      const d=Math.hypot(site.x-p.x,site.y-p.y);
      const anchorHeight={merchant:site.port==='slo'?2.15:1.6,resident:1.55,wreck:1,stone:.35,water:1.7};
      const v=transform([site.x,site.y,height(site.x,site.y)+(landing?.3:anchorHeight[site.id]??2)]);
      if(v[2]<1.3||d>(landing?86:fieldLabelRange))continue;
      const [x,y]=screen(v);
      if(!landing){
        const verbs={merchant:'E · 대화',resident:'E · 대화',wreck:'E · 기록 회수',stone:'E · 줍기',water:'E · 측량'};
        contacts.push({kind:site.id||'ship',name:site.label,x,y,distance:d,
          action:site.relic?(site.read?'복원 완료':d<3.7?site.action:''):site.abandoned?'거래 종료':site.id?(d<3.7?verbs[site.id]:''):'B · 재탑승'});
        continue;
      }
      if(x<55||x>w-55||y<55||y>h-35)continue;
      const label=site.label+'  '+Math.round(d)+' m',width=ctx.measureText(label).width+16;
      ctx.fillStyle='#182329dc';ctx.fillRect(x-width/2,y-15,width,21);ctx.fillStyle='#c8eee0';ctx.fillText(label,x,y);
    }
    drawContactTags(ctx,contacts,w,h);
    ambientLine();
  }
  // Static objects for the overhead camera use the same footprints as the landing sector.
  function overheadObjects(village){
    const objects=[...props];
    if(village){
      RiverVillage.build(objects,villageHeight,box,riverLevel);
      const counter=WorldAssets.get('buildings','counter'),{x,y}=RiverVillage.market;
      if(counter)WorldAssets.place(objects,counter,x,y,height(x,y));
      else RiverVillage.counter(objects,villageHeight,box,x,y,height(x,y));
    }
    return objects;
  }
  return {name:'슬로',patrolBounds,setArena,get arena(){return arena},start,look,walk,walkable,pedestrianRocks:(x,y,r)=>pedestrianRocks.filter(o=>Math.hypot(x-o.x,y-o.y)<r+o.r),nearbyRocks:(x,y,r)=>boulders.filter(o=>o.h>.27&&Math.hypot(x-o.x,y-o.y)<o.r+r),descend,render,coverPilot,entryHalo,overheadObjects,height,landingHeight:villageHeight,creek,fieldLabelRange,unsafeLanding,solidRock,exitPoint,traceEnd,createCoverTrace,clearSight,oreContact,updateCollectionCamera};
})();
