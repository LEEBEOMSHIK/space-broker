// Loose outer fabric over the pressure liner. Metres, seconds, world Z up.
// A small closed grid drives both sides of every Blender UV seam.
const SuitCloth=(()=>{
  const cols=12, tau=2*Math.PI;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=x=>clamp(x)**2*(3-2*clamp(x));
  const mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);
  const delta=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const length=v=>Math.sqrt(v[0]*v[0]+v[1]*v[1]+v[2]*v[2]);
  function normal(points,i,cols){
    const a=delta(points[next(i,1,cols)],points[next(i,-1,cols)]);
    const b=delta(points[i-cols]||points[i],points[i+cols]||points[i]);
    const n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const d=Math.max(1e-7,length(n));
    return n.map(x=>x/d);
  }
  function next(i,dir,cols=12){return i-i%cols+(i+cols+dir)%cols}
  // Depth and approximate radius of each cut, in mm. Fixed hems live
  // underneath the hard rings. Extra circumference pools just above them.
  function pattern(arm){
    const cut=arm?
      [[75,98],[112,94],[150,90],[185,86],[220,80],[255,77],[290,74],[322,80],[350,86],[378,85],[404,81],[430,77],[456,72]]:
      [[84,122],[121,122],[160,118],[200,114],[242,108],[282,101],[320,97],[359,91],[390,89],[423,90],[462,93],[500,96],[530,98],[560,103],[590,105],[620,100],[650,96],[679,91],[705,88],[734,85]];
    const nodes=[];
    for(const [depth,radius] of cut){
      const z=depth*.001;
      const free=arm?smooth((depth-198)/64)*smooth((447-depth)/48):
        smooth((depth-210)/78)*smooth((726-depth)/50)*smooth((Math.abs(depth-423)-72)/76);
      for(let j=0;j<cols;j++){
        const a=tau*j/cols;
        const slack=free*(arm?.012:.018)*(1+.28*Math.cos(2*a+z*35));
        const r=radius*.001;
        const point=rad=>[rad*Math.cos(a),rad*Math.sin(a),-z];
        nodes.push({base:point(r),loose:point(r+slack),free});
      }
    }
    return grid({arm,cut,nodes,cols});
  }
  // Elliptical sections follow the Blender quilting. Rows run downwards,
  // from the chest plate to the belt. Keep the pack and load tapes tight.
  function torso(){
    const cols=24,cut=[],nodes=[];
    for(let j=0;j<=20;j++){
      const z=1.36-j*.019;
      const chest=smooth((z-1.103)/.244);
      const x=.148+.061*chest,y=.194+.078*chest,cx=.009+.010*chest;
      cut.push([-z*1000,x,y,cx]);
      for(let k=0;k<cols;k++){
        const angle=tau*k/cols,c=Math.cos(angle),s=Math.sin(angle);
        const pack=smooth((c+.70)/.61),underHose=smooth((z-1.068)/.062)*smooth((.76-c)/.55);
        const free=smooth((z-1.016)/.063)*smooth((1.247-z)/.072)*pack*(1-.87*underHose);
        const base=[cx+x*c,y*s,z];
        const ripple=Math.sin((z-1.02)*82+2.1*s+.8*Math.cos(3*angle));
        const slack=free*(.022+.010*ripple+.006*Math.cos(angle*4+z*21));
        nodes.push({base,loose:[base[0]+slack*c,base[1]+slack*s,z-.009*free],free});
      }
    }
    return grid({body:true,cut,nodes,cols});
  }
  function grid(pattern){
    const {nodes,cols,body}=pattern,links=[];
    function edge(i,j,strength){
      const a=nodes[i],b=nodes[j];
      links.push({i,j,rest:length(delta(a.loose,b.loose)),strength});
    }
    for(let i=0;i<nodes.length;i++){
      edge(i,next(i,1,cols),body?.36:.68);
      if(i>=cols){
        edge(i,i-cols,body?.39:.59);
        edge(i,next(i-cols,1,cols),body?.066:.19);
        edge(i,next(i-cols,-1,cols),body?.066:.19);
      }
      if(i>=2*cols)edge(i,i-2*cols,body?.035:.085);
    }
    return {...pattern,links};
  }
  const patterns={sleeve:pattern(true),leg:pattern(false),body:torso()};
  function bind(mesh,name){
    const {cut,cols,body}=patterns[name==='harness'?'body':name],data=new Float32Array(mesh.points.length*4);
    mesh.points.forEach(([x,y,z],i)=>{
      const d=-z*1000;
      if(d<=cut[0][0]||d>=cut.at(-1)[0])return;
      let row=0;
      while(d>cut[row+1][0])row++;
      // The harness also contains two sewn piping strips. Exclude the rigid
      // hose, buckles and tapes, which have different bindings.
      if(body){
        if(name==='harness'&&!(x>.16&&Math.abs(y)<.018||x>.098&&x<.13&&Math.abs(y)<.21))return;
        x=(x-cut[row][3])/cut[row][1];y/=cut[row][2];
      }
      const a=(Math.atan2(y,x)/tau+1)*cols,base=row*cols+Math.floor(a)%cols;
      data.set([base,next(base,1,cols),a%1,(d-cut[row][0])/(cut[row+1][0]-cut[row][0])],i*4);
    });
    return data;
  }
  // Moving capsules. Resolve inside points along the contact normal.
  function project(p,{a,b,r}){
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
    const t=clamp(((p[0]-a[0])*x+(p[1]-a[1])*y+(p[2]-a[2])*z)/(x*x+y*y+z*z||1));
    const u=p[0]-a[0]-x*t,v=p[1]-a[1]-y*t,w=p[2]-a[2]-z*t,d=u*u+v*v+w*w;
    if(d>=r*r)return false;
    if(d<1e-16){p[0]+=r;return true}
    const s=r/Math.sqrt(d)-1;
    p[0]+=s*u;p[1]+=s*v;p[2]+=s*w;
    return true;
  }
  function create(){
    const panels=new Map();
    let last,stage,steps,h,contacts,peak,origin,c,s;
    function begin(time,level,position=[0,0,0],yaw=0){
      const dt=time-last;
      if(stage!==level||dt<0||dt>.25||length(delta(position,origin))>1.8)panels.clear();
      steps=panels.size?Math.ceil(dt*108):0;
      h=steps?dt/steps:0;
      stage=level;last=time;origin=position.slice();c=Math.cos(yaw);s=Math.sin(yaw);
      contacts=peak=0;
      return api;
    }
    function place([x,y,z]){return [origin[0]+x*c-y*s,origin[1]+x*s+y*c,origin[2]+z]}
    function local([x,y,z]){return [x*c+y*s,y*c-x*s,z]}
    function solve(name,side,from,to,weight,ankle=to){
      const {nodes,links,arm,body,cols}=patterns[name],key=name+side;
      const pose=v=>place(mix(from(v,false),to(v,false),weight(v[2])));
      const center=(f,d)=>place(f([0,0,-d],false));
      const cap=(f,a,b,r)=>({a:center(f,a),b:center(f,b),r});
      // Three overlapping capsules approximate the oval pressure liner.
      const bodies=body?[-.075,0,.075].map(y=>({
        a:pose([.011,y,1.003]),b:pose([.014,y,1.235]),r:y?.112:.143
      })):arm?
        [cap(from,.11,.289,.065),cap(to,.302,.424,.066),cap(to,.485,.52,.079)]:
        [cap(from,.115,.37,.084),cap(to,.437,.68,.077),cap(ankle,.784,.82,.093)];
      const belt=body?place(from([0,0,1.014],false))[2]:0;
      const base=nodes.map(n=>pose(n.base));
      const target=nodes.map(n=>pose(n.loose));
      // Heavier shells have less free volume under the armour.
      const space=stage===1?1:stage<=3?.69:.43;
      const mobility=nodes.map(n=>n.free*space);
      if(space<1)for(let i=0;i<target.length;i++)target[i]=mix(base[i],target[i],space);
      let panel=panels.get(key);
      if(!panel){
        panel={p:target.map(v=>v.slice()),old:target.map(v=>v.slice()),belt,v:target.map(()=>[0,0,0]),target,bodies};
        panels.set(key,panel);
      }
      const {p,v}=panel;
      const damping=Math.exp(-h*(body?9:10));
      for(let step=1;step<=steps;step++){
        const t=step/steps;
        const waistline=panel.belt+t*(belt-panel.belt);
        const obstacles=bodies.map(({a,b,r},j)=>({
          a:mix(panel.bodies[j].a,a,t),b:mix(panel.bodies[j].b,b,t),r
        }));
        const anchor=target.map((a,i)=>mix(panel.target[i],a,t));
        const old=panel.old;
        for(let i=0;i<p.length;i++)for(let k=0;k<3;k++)old[i][k]=p[i][k];
        // Semi-implicit prediction, then position-based stretch, shear,
        // bend, tether and unilateral contact constraints.
        for(let i=0;i<p.length;i++){
          const w=mobility[i];
          for(let k=0;k<3;k++){
            const supportSpeed=(target[i][k]-panel.target[i][k])/(h*steps);
            const velocity=v[i][k]*damping+supportSpeed*(1-damping);
            const spring=(anchor[i][k]-supportSpeed*h-p[i][k])*((body?175:450)+900*(1-w));
            p[i][k]=w?p[i][k]+h*(velocity+h*(spring-(k===2?9.81:0))):anchor[i][k];
          }
        }
        for(let pass=0;pass<3;pass++){
          for(const {i,j,rest,strength} of links){
            const wi=mobility[i],wj=mobility[j];
            if(!wi&&!wj)continue;
            const a=p[i],b=p[j],x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
            const d=Math.sqrt(x*x+y*y+z*z)||1;
            // Let the weave compress a little on the inside of a bend.
            const f=(1-rest/d)*strength*(d<rest?.63:1)/(wi+wj);
            a[0]+=x*f*wi;a[1]+=y*f*wi;a[2]+=z*f*wi;
            b[0]-=x*f*wj;b[1]-=y*f*wj;b[2]-=z*f*wj;
          }
          for(let i=0;i<p.length;i++){
            const w=mobility[i];
            if(!w)continue;
            const a=anchor[i],b=p[i],x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
            const d=Math.sqrt(x*x+y*y+z*z),limit=w*(body?.051:arm?.036:.048);
            if(d>limit)for(let k=0;k<3;k++)b[k]=a[k]+(b[k]-a[k])*limit/d;
            for(const obstacle of obstacles)if(project(p[i],obstacle))contacts++;
            // Outside the liner the jacket can stack on the belt but not pass through it.
            if(body&&b[2]<waistline){b[2]=waistline;contacts++}
          }
        }
        for(let i=0;i<p.length;i++){
          for(let k=0;k<3;k++)v[i][k]=(p[i][k]-old[i][k])/h;
          const speed=length(v[i]);
          if(speed>12)for(let k=0;k<3;k++)v[i][k]*=12/speed;
        }
      }
      panel.target=target;panel.bodies=bodies;panel.belt=belt;
      const offset=p.map((a,i)=>{
        const dp=local(delta(a,base[i]));
        peak=Math.max(peak,length(dp));
        const dn=local(delta(normal(p,i,cols),normal(base,i,cols)));
        // Mirroring a limb flips the grid winding.
        return [...dp,...dn.map(x=>x*side*.76)];
      });
      // The Blender shell already has raised pleats. Spread sharp cage
      // impulses over neighbouring rings so those pleats cannot flip over
      // the zipper in a hard stop. Preserve the fixed rows at both ends.
      if(body){
        for(let pass=0;pass<2;pass++){
          const prev=offset.slice();
          for(let i=cols;i<offset.length-cols;i++){
            if(!mobility[i])continue;
            const a=prev[i-cols],b=prev[i+cols];
            const l=prev[next(i,-1,cols)],r=prev[next(i,1,cols)];
            offset[i]=prev[i].map((x,k)=>.42*x+.24*(a[k]+b[k])+.05*(l[k]+r[k]));
          }
        }
        for(let i=0;i<offset.length;i++){
          if(!mobility[i])continue;
          const z=offset[i][2]*.71;
          offset[i][2]=Math.max(belt-base[i][2],Math.min(z,offset[i-cols][2]+.009));
        }
      }
      offset.cols=cols;
      return offset;
    }
    // Sleeping rigs keep the settled shape when rendering resumes.
    function sleep(time){last=time}
    const api={begin,solve,sleep,get contacts(){return contacts},get peak(){return peak}};
    return api;
  }
  function deform(binding,offset,p,n){
    const cols=offset.cols;
    for(let i=0;i<p.length;i++){
      const k=i*4,a=binding[k],b=binding[k+1];
      if(a===b)continue;
      const u=binding[k+2],v=binding[k+3];
      const A=offset[a],B=offset[b],C=offset[a+cols],D=offset[b+cols];
      for(let j=0;j<6;j++){
        const d=(A[j]+(B[j]-A[j])*u)*(1-v)+(C[j]+(D[j]-C[j])*u)*v;
        if(j<3)p[i][j]+=d;else n[i][j-3]+=d;
      }
    }
  }
  return {create,bind,deform};
})();
