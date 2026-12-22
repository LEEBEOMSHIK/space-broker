// Real-time field garments. Position based dynamics in metres, Z up.
// A low-resolution lining carries the detailed Blender panels and their trim.
// Solver state belongs to the battle, never to the shared GLB.
const FieldCloth=(()=>{
  const states=new WeakMap(), bindings=new WeakMap();
  const {max,min,cos,sin,PI,sqrt}=Math;
  const clamp=t=>min(1,max(0,t));
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const len=v=>sqrt(v[0]*v[0]+v[1]*v[1]+v[2]*v[2]);
  function grid(nodes,cols,rows,closed=false){
    const links=[];
    function link(i,j,k){
      const length=len(sub(nodes[i],nodes[j]));
      if(length>.0001)links.push([i,j,length,k]);
    }
    for(let i=0;i<nodes.length;i++){
      const u=i%cols,v=Math.floor(i/cols)%rows;
      const right=k=>i+(u+k)%cols-u;
      if(closed||u+1<cols){
        link(i,right(1),.88);
        if(v){
          link(i,right(1)-cols,.36);
          link(i-cols,right(1),.36);
        }
      }
      if(closed||u+2<cols)link(i,right(2),.13);
      if(v)link(i,i-cols,.97);
      if(v>1)link(i,i-2*cols,.24);
    }
    return {nodes,links,cols,rows};
  }
  function bind(mesh,id){
    if(bindings.has(mesh))return bindings.get(mesh);
    const closed=id==='life',cols=closed?24:13,rows=11;
    const nodes=[],weights=[];
    const [belt,drop,waist,flare]={
      gun:[1.023,.75,.149,.19],matter:[1.023,.52,.158,.236],
      well:[1.023,.59,.115,.21],life:[1.151,.748,.25,.169],time:[1.023,.54,.114,.188]
    }[id];
    // Split coats have disconnected edges at both the vent and front opening.
    for(const sign of closed?[1]:[-1,1])for(let j=0;j<rows;j++){
      const t=j/(rows-1),radius=waist+flare*(closed?sin(t*1.91):t**.72);
      for(let i=0;i<cols;i++){
        const a=sign*(closed?2*PI*i/cols:PI*i/(cols-1));
        nodes.push([radius*.91*cos(a)-.04*t,radius*sin(a),belt-t*drop]);
      }
    }
    for(const [x,y,z] of mesh.points){
      const t=clamp((belt-z)/drop);
      const angle=Math.atan2(y,x+.04*t);
      const u=closed?(angle<0?angle+PI*2:angle)*cols/(2*PI):Math.abs(angle)*(cols-1)/PI;
      const v=t*(rows-1),j=min(rows-2,Math.floor(v)),i=min(closed?cols-1:cols-2,Math.floor(u));
      const start=(!closed&&y>=0?rows*cols:0)+j*cols;
      const a=start+i,b=start+(i+1)%cols;
      weights.push([a,b,a+cols,b+cols,u-i,v-j]);
    }
    const pattern={...grid(nodes,cols,rows,closed),weights};
    bindings.set(mesh,pattern);
    return pattern;
  }
  function project(p,segment){
    const [a,x,y,z,inv,r]=segment;
    const t=clamp(((p[0]-a[0])*x+(p[1]-a[1])*y+(p[2]-a[2])*z)*inv);
    const dx=p[0]-a[0]-t*x,dy=p[1]-a[1]-t*y,dz=p[2]-a[2]-t*z;
    const d=dx*dx+dy*dy+dz*dz;
    if(d>=r*r)return;
    const f=r/sqrt(max(d,1e-12))-1;
    p[0]+=dx*f;p[1]+=dy*f;p[2]+=dz*f;
  }
  // Verlet integration with interpolated pins. Resolve stretch, shear, bend
  // and contact each substep. All velocities are derived from simulation time.
  function solve(state,pattern,target,clock,segments,floor,tail,sleeve=false){
    const {rows,cols,links}=pattern;
    const dt=clock-state.time;
    if(!state.p||dt<0||dt>.18||len(sub(target[0],state.target[0]))>1.8){
      state.p=target.map(v=>v.slice());state.old=target.map(v=>v.slice());
      state.target=target;state.time=clock;state.step=1/90;
      state.free=target.map((_,i)=>min(1,(Math.floor(i/cols)%rows)*.4));
      return state.p;
    }
    if(dt<.00001)return state.p;
    const {p,old,free}=state;
    const count=Math.ceil(dt*90),h=dt/count;
    for(let s=1;s<=count;s++){
      const t=s/count,damping=Math.exp(-(tail?4.6:6.8)*h)*h/state.step;
      for(let i=0;i<p.length;i++){
        const a=p[i],b=old[i],prev=state.target[i],goal=target[i],w=free[i];
        // Elastic cut memory holds the silhouette of stiff cloth near the waist.
        const spring=(sleeve?96:tail?22:54)+245*(1-w);
        for(let k=0;k<3;k++){
          const q=prev[k]+(goal[k]-prev[k])*t,now=a[k];
          const acceleration=spring*(q-now)-(k===2?9.81:0);
          a[k]=w?now+(now-b[k])*damping+h*h*acceleration:q;
          b[k]=now;
        }
      }
      state.step=h;
      for(let pass=0;pass<5;pass++){
        for(let l=0;l<links.length;l++){
          const edge=links[l],i=edge[0],j=edge[1],a=p[i],b=p[j],weight=free[i]+free[j];
          if(!weight)continue;
          const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
          const d=sqrt(x*x+y*y+z*z);
          if(d<.000001)continue;
          const scale=edge[3]*(1-edge[2]/d)/weight,sa=scale*free[i],sb=scale*free[j];
          a[0]+=x*sa;a[1]+=y*sa;a[2]+=z*sa;
          b[0]-=x*sb;b[1]-=y*sb;b[2]-=z*sb;
        }
        for(let i=0;i<p.length;i++)if(free[i]){
          const a=p[i],prev=state.target[i],goal=target[i];
          const v=(Math.floor(i/cols)%rows)/(rows-1);
          const limit=.018+(sleeve?.154:tail?.55:.29)*v;
          const x=a[0]-prev[0]-(goal[0]-prev[0])*t,y=a[1]-prev[1]-(goal[1]-prev[1])*t,z=a[2]-prev[2]-(goal[2]-prev[2])*t;
          const d=x*x+y*y+z*z;
          if(d>limit*limit){
            const f=1-limit/sqrt(d);
            a[0]-=x*f;a[1]-=y*f;a[2]-=z*f;
          }
          for(let j=0;j<segments.length;j++)project(a,segments[j]);
          a[2]=max(floor+.023,a[2]);
        }
      }
    }
    state.time=clock;state.target=target;
    return p;
  }
  function begin(g,r){
    const view=g.fabricMotion;
    if(!view||!g.gasBattle)return null;
    const {origin,yaw}=view,c=cos(yaw),s=sin(yaw);
    const global=([x,y,z])=>[origin[0]+c*x-s*y,origin[1]+s*x+c*y,origin[2]+z];
    const segments=[],localSegments=[];
    function capsule(a,b,radius){
      const p=global(a),[x,y,z]=sub(global(b),p);
      const inv=1/max(1e-8,x*x+y*y+z*z);
      segments.push([p,x,y,z,inv,radius]);
      localSegments.push([a,...sub(b,a),inv,radius-.004]);
    }
    let state=states.get(g.gasBattle);
    if(!state||state.id!==r.id){
      state={id:r.id,coat:{},left:{},right:{}};
      states.set(g.gasBattle,state);
    }
    function offsets(memory,pattern,fitted,tail,sleeve=false){
      const target=fitted.map(global);
      const p=solve(memory,pattern,target,r.t,segments,origin[2],tail,sleeve);
      return p.map((v,i)=>{
        const [x,y,z]=sub(v,target[i]);
        return [x*c+y*s,y*c-x*s,z];
      });
    }
    function coat(src,mesh,base){
      const pattern=bind(src,r.id);
      const rest=pattern.nodes.map(([x,y,z])=>base.p.map((o,k)=>o+x*base.x[k]+y*base.y[k]+z*base.z[k]));
      const d=offsets(state.coat,pattern,rest,false);
      for(let i=0;i<mesh.p.length;i++){
        const w=pattern.weights[i],a=d[w[0]],b=d[w[1]],e=d[w[2]],f=d[w[3]];
        const normal=mesh.n[i];
        let bend=0;
        for(let k=0;k<3;k++){
          const top=a[k]+(b[k]-a[k])*w[4],bottom=e[k]+(f[k]-e[k])*w[4];
          mesh.p[i][k]+=top+(bottom-top)*w[5];
          bend+=normal[k]*(bottom-top);
        }
        // Carry the sculpted normal along the changing vertical tangent.
        const tilt=max(-.82,min(.82,bend/(pattern.nodes[w[0]][2]-pattern.nodes[w[2]][2])));
        for(let k=0;k<3;k++)normal[k]+=base.z[k]*tilt;
        // A boot can pass between two lining samples. Check the actual cut
        // against the same limb volumes, including the inside of the slit.
        if(src.points[i][2]<.956)for(const leg of localSegments)project(mesh.p[i],leg);
      }
    }
    function ribbon(rows,sign){
      const part=sign<0?state.left:state.right;
      const nodes=rows.flat();
      part.pattern??=grid(nodes.map(p=>p.slice()),rows[0].length,rows.length);
      const d=offsets(part,part.pattern,nodes,true);
      for(let i=0;i<nodes.length;i++)for(let k=0;k<3;k++)nodes[i][k]+=d[i][k];
    }
    // A small lining grid follows the arm, leaving the stitched folds sharp.
    // Apply its displacement to both surfaces so the hem never separates.
    function bell(rows,lining,sign){
      const part=sign<0?(state.cuffL??={}):(state.cuffR??={});
      const cols=7,levels=6,end=rows.length-1,width=rows[0].length-1;
      const nodes=Array.from({length:levels*cols},(_,i)=>
        rows[Math.round(Math.floor(i/cols)*end/(levels-1))][Math.round(i%cols*width/(cols-1))]);
      part.pattern??=grid(nodes.map(p=>p.slice()),cols,levels);
      const d=offsets(part,part.pattern,nodes,false,true);
      rows.forEach((row,j)=>row.forEach((p,i)=>{
        const u=i*(cols-1)/width,v=j*(levels-1)/end;
        const x=min(cols-2,Math.floor(u)),y=min(levels-2,Math.floor(v)),a=x+cols*y;
        for(let k=0;k<3;k++){
          const top=d[a][k]+(d[a+1][k]-d[a][k])*(u-x);
          const low=d[a+cols][k]+(d[a+cols+1][k]-d[a+cols][k])*(u-x);
          const delta=top+(low-top)*(v-y);
          p[k]+=delta;lining[j][i][k]+=delta;
        }
      }));
    }
    return {coat,ribbon,capsule,bell};
  }
  return {begin};
})();
