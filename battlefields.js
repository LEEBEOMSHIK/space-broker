// The intake is part of the original Slo survey map. Later sorties have their
// own terrain but share the lander's local frame (ramp foot at 26, 7.8).
const Battlefields=(()=>{
  const sites=[
    {name:'강둑 취수장',left:12,right:35,front:7.5,back:20.2},
    {name:'빙하 고개',left:12,right:35,front:7.5,back:29},
    {name:'고압 분화구',left:9,right:38,front:7.5,back:26},
    {name:'화물 터미널',left:6,right:41,front:7.5,back:22}
  ];
  const cache=new Map();
  const {sin,cos,abs,max,min,hypot}=Math;
  function build(leg){
    const ice=leg===1,dock=leg===3,site=sites[leg];
    const q=SloCrawler.shapes(),blocks=[];
    // Keep the cabin exit level. The slopes outside the pass and crater
    // increase with distance, leaving the middle open for large groups.
    function height(x,y){
      if(dock)return 1.8;
      const d=ice?max(0,abs(x-23.5+1.5*sin(.23*y))-11,y-29):max(0,hypot(x-23.5,1.28*(y-15))-15);
      const slope=min(8,d)*(.39+.18*sin(.52*y)*cos(.54*x));
      const relief=ice?.18*sin(x*.51+y*.24)+.22*cos(y*.39):.33*cos(.32*hypot(x-24,y-15))+.11*sin(.52*x-.27*y);
      return 1.8+min(1,max(0,(y-8)*.28))*relief+slope;
    }
    // Interpolate on the same two triangles as the ground mesh. Decals
    // sampled on the continuous height function sink into concave slopes.
    function meshHeight(x,y){
      const i=2*Math.floor(x/2),j=2*Math.floor(y/2),u=(x-i)/2,v=(y-j)/2;
      return height(i,j)*(1-max(u,v))+height(i+2,j+2)*min(u,v)
        +abs(u-v)*(u>v?height(i+2,j):height(i,j+2));
    }
    const point=(x,y,h=0)=>[x,y,height(x,y)+h];
    for(let x=-20;x<68;x+=2)for(let y=-16;y<60;y+=2){
      const a=point(x,y),b=point(x+2,y),c=point(x+2,y+2),d=point(x,y+2);
      const shade=sin(.28*x+.48*y)*6+cos(.4*x-.2*y)*7;
      const color=(dock?[47,61,68]:ice?[157,196,219]:[117,75,62]).map(v=>Math.round(v+shade));
      q.face([a,b,c],color,dock?7:1);q.face([a,c,d],color,dock?7:1);
    }
    // Faceted inclined ice ridges and stacks of columnar basalt.
    function ridge(x,y,r,h){
      // Slanted fracture planes, a dark foot and broken layers along the cap.
      const seed=x*4.7+y*2.1,n=ice?7:6,base=height(x,y),lean=ice?.22*sin(seed)*h:.08*h;
      const ring=(level,width,tilt)=>Array.from({length:n},(_,i)=>{
        const a=i*2*Math.PI/n+seed,rad=r*width*(1+.19*sin(seed+3.6*i));
        return [x+lean*level+cos(a)*rad,y+sin(a)*rad*(ice?.8:1),
          base+level*h+tilt*(.53*cos(a)+.36*sin(seed+i*3.4))];
      });
      const bands=ice?[
        [ring(-.6,1.32,0),[37,93,127]],
        [ring(.25,1,.21*h),[60,139,172]],
        [ring(.72,.68,.29*h),[115,189,208]],
        [ring(.89,.62,.36*h),[165,212,230]],
        [ring(1,.45,.34*h),[205,233,243]]
      ]:[
        [ring(-.58,1.15,0),[47,35,40]],
        [ring(.43,1,.33*h),[80,52,48]],
        [ring(.68,.94,.27*h),[215,80,24]],
        [ring(.71,.92,.27*h),[62,46,46]],
        [ring(.88,.93,.24*h),[125,80,55]],
        [ring(1,.77,.21*h),[99,65,53]]
      ];
      for(let j=1;j<bands.length;j++){
        const [lo,tint]=bands[j-1],hi=bands[j][0];
        for(let i=0;i<n;i++){
          const k=(i+1)%n,color=tint.map(c=>Math.round(c*(.9+.1*sin(seed+i))));
          const mat=ice?2:2.2;
          q.face([lo[i],lo[k],hi[k]],color,mat);
          q.face([lo[i],hi[k],hi[i]],color,mat);
        }
      }
      const [rim,tint]=bands.at(-1);
      for(let i=0;i<n;i++)q.face([rim[i],rim[(i+1)%n],[x+lean,y,base+h*1.06]],tint,ice?2:2.2);
    }
    const steel=[43,53,62],trim=[130,148,147],amber=[232,152,51],light=[108,232,252];
    const iron=[23,34,44],enamel=[187,196,186];
    function cargo(x,y,z,paint){
      const panel=(dx,h,w,d,l,color)=>q.box(x+dx,y-1.04,z+h,w,d,l,color);
      q.box(x,y,z,4,2,2,iron);
      for(const side of [-1,1]){
        const dx=side*.94;
        panel(dx,.11,1.78,.07,1.78,paint);
        for(let i=-3;i<=3;i++)panel(dx+i*.205,.23,.085,.16,1.5,paint);
        for(const a of [.33,1.49]){
          const X=x+side*a;
          q.cylinder([X,y-1.18,z+.12],[X,y-1.18,z+1.84],.033,trim,6);
          for(const h of [.24,1.56])panel(side*a,h,.13,.37,.09,iron);
          panel(side*(a-.11),.72,.32,.37,.056,enamel);
        }
        panel(side*1.89,.06,.15,.22,1.89,steel);
        for(const h of [0,1.82]){
          panel(side*1.88,h,.24,.30,.18,trim);
          panel(side*1.88,h+.04,.12,.33,.09,iron);
        }
        for(const h of [.1,.9,1.61])panel(side*1.75,h,.26,.29,.10,steel);
      }
      panel(0,.06,.065,.24,1.83,iron);
      panel(.86,1.24,.72,.205,.39,iron);
      panel(.74,1.31,.34,.226,.24,amber);
      for(let j=0;j<3;j++)panel(1.05,1.30+.09*j,.19,.23,.034,enamel);
      panel(-.93,.38,.74,.205,.21,enamel);
      for(let j=0;j<8;j++)panel(-1.18+.069*j,.4,.022+.014*(j%3),.22,.16,iron);
    }
    function capstan(x,y){
      const band=(z,h,r,c,r2=r)=>q.cylinder(point(x,y,z),point(x,y,z+h),r,c,16,r2);
      band(.02,.17,1.06,iron);band(.19,.12,1.04,trim,.94);
      band(.31,.78,.9,steel);band(.95,.14,.95,amber);
      band(1.09,.12,.99,iron);band(1.21,.074,.96,trim,.9);
      band(1.284,.025,.78,iron);band(1.31,.04,.48,steel);band(1.35,.03,.27,amber);
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6,at=(r,h)=>point(x+r*cos(a),y+r*sin(a),h);
        q.cylinder(at(.89,.28),at(.89,.98),.072,iron,5);
        q.cylinder(at(.84,1.276),at(.84,1.32),.046,steel,6);
        q.cylinder(at(.33,1.31),at(.72,1.31),.035,trim,5);
      }
      for(const d of [-1,1]){
        q.box(x+d*.39,y-.82,point(x,y,.5)[2],.24,.16,.31,iron);
        q.box(x+d*.39,y-.91,point(x,y,.63)[2],.16,.032,.085,light);
      }
    }
    if(dock){
      // Recessed rails and marked loading lanes.
      const paint=(x,y,w,d,color,z=.015,mat=7)=>q.face([point(x-w/2,y-d/2,z),point(x+w/2,y-d/2,z),
        point(x+w/2,y+d/2,z),point(x-w/2,y+d/2,z)],color,mat);
      for(let y=4;y<=32;y+=3)for(let x=-4;x<=52;x+=4){
        paint(x,y,3.95,2.95,[(x+y)%9+70,86,92],.015,6.95);
        paint(x+1.67,y+1.2,.27,.1,steel,.024);
      }
      for(const x of [13.25,32.75]){
        for(let i=0;i<9;i++){
          const y=6+i*2.65;
          paint(x,y,.56,2.55,iron,.042);
          for(let j=-7;j<=7;j++)paint(x,y+j*.16,.5,.068,trim,.047);
          for(const d of [-1,1])paint(x+d*.21,y+1.23,.075,.075,amber,.048);
        }
      }
      for(const x of [9,18,28,37])for(const y of [10,20]){
        paint(x,y,2.18,.074,enamel,.03);
        for(const d of [-1,1])paint(x+d*1.05,y+(y<15?.27:-.27),.074,.55,enamel,.03);
        for(let i=0;i<6;i++)paint(x-.79+.16*i,y+(y<15?.23:-.23),.076,.16,amber,.035);
      }
      for(let x=0;x<50;x+=4)for(let y=4;y<=28;y+=3){
        for(const dx of [-1.76,1.76])for(const dy of [-1.29,1.29]){
          paint(x+dx,y+dy,.115,.115,iron,.031);
          paint(x+dx,y+dy,.055,.064,trim,.034);
        }
      }
      for(const y of [8.4,21.5]){
        paint(23,y,50,.74,steel,.03);
        for(let x=1;x<47;x+=.72){
          q.face([point(x,y-.29,.04),point(x+.34,y-.29,.04),point(x+.68,y+.29,.04),point(x+.34,y+.29,.04)],amber,7);
        }
      }
      for(const x of [14,32]){
        paint(x,15,.64,23,steel,.03);paint(x,15,.17,23,trim,.04);
        for(let y=6;y<27;y+=2)paint(x+.56,y,.14,1.1,light,.04,6);
      }
      for(let y=10;y<21;y+=2)paint(23,y,.15,1.1,[207,215,196],.04);
    }
    for(const [x,y] of (ice?[[13.5,17],[32.5,22],[19,27]]:dock?[[10,11],[36,18],[16,20]]:[[12,15],[26,23],[36,12]])){
      blocks.push({x,y,r:1,h:1.34});
      if(!dock)ridge(x,y,1.05,ice?1.34:.94);
      else capstan(x,y);
    }
    const cover=dock?q.faces.filter(f=>f.p.some(p=>p[2]>1.86)||f.p[0][2]===1.8):q.faces.slice();
    if(dock){
      // Continue the freight apron beyond both ends of the camera's travel.
      q.face([[-75,-22,1.76],[121,-22,1.76],[121,90,1.76],[-75,90,1.76]],steel,6.95);
      for(const side of [-1,1]){
        const x=24+side*28;
        q.box(x,17,1.8,2.5,42,.12,iron);
        for(let i=0;i<45;i++){
          const y=i*.85;
          q.cylinder([x-1.12,y,1.92],[x+1.12,y,1.92],.21,steel,7);
          if(i%4===0)q.box(x-side*1.29,y,1.85,.09,.57,.065,light);
        }
        for(const d of [-1,1])q.box(x+d*1.15,17,1.86,.13,42,.29,trim);
        for(let i=0;i<4;i++){
          const cx=x+side*(5.5+(i%2)*.85),cy=13+i*6.7;
          const drum=(z,h,r,color)=>q.cylinder([cx,cy,z],[cx,cy,z+h],r,color,16);
          drum(1.8,4.2,2.8,steel);
          drum(2.2,3.2,2.86,trim);
          drum(4.7,.41,2.88,amber);
          drum(5.9,.36,2.91,iron);
          drum(6.26,.12,2.24,steel);
          drum(6.38,.22,.87,trim);
        }
      }
      const colors=[[163,65,37],[44,116,127],[180,129,60],[86,102,121]];
      for(let i=0;i<12;i++){
        const x=-2+i*4.24,y=26+(i*7%4)*1.12;
        for(let n=0;n<1+(i*11%3);n++)cargo(x,y,1.8+n*2.05,colors[(i+n)%4]);
      }
      for(const x of [5,19,33,47]){
        q.box(x,25,1.8,.62,.7,8,steel);
        q.box(x,25,1.81,1.26,1.26,.38,iron);
        q.box(x,25,2.18,1,1,1.28,amber);
        q.box(x,24.47,2.44,.69,.10,.81,steel);
        for(const side of [-1,1]){
          q.box(x+side*.32,24.59,3.47,.12,.16,5.87,trim);
          q.cylinder([x+side*.34,25,6.24],[x+side*3.2,25,8.7],.13,amber,5);
        }
        q.box(x,24.56,4,.64,.29,.47,iron);
        q.box(x,24.38,4.12,.49,.045,.16,light);
        q.box(x,25,9.8,14,1,.5,amber);
        q.box(x,24.56,7,.82,.24,.22,amber);
        for(let i=-3;i<4;i++)q.cylinder([x+i*2,25,9.8],[x+i*2+1,25,8.8],.1,steel,5);
        q.box(x,25,8.6,14,.54,.24,steel);
        q.box(x,25,8.52,2.1,.6,.1,light);
      }
      for(const f of q.faces){
        if(f.color===light)f.mat=6;
        else if(f.mat===7&&f.p.some(v=>v[2]>1.82))f.mat=6.85;
      }
    }else{
      for(let i=0;i<42;i++){
        const a=i*2.4,r=21+2.6*(1+sin(i*1.3));
        const x=ice?23.5+(i%2?1:-1)*(18.4+1.9*sin(a)):23.5+r*cos(a);
        const y=ice?8+i*.97:15+r*.79*sin(a);
        if(y<10)continue;
        ridge(x,y,2.1+.66*cos(i),1.55+(ice?1.6:1.2)*(1+sin(i*.78)));
        ridge(x+1.05,y-1.25,1.1,.88+.6*cos(i*1.23));
      }
      if(ice)for(let i=0;i<14;i++){
        const x=2+i*3.15;
        if(abs(x-23)>4)ridge(x,39+3*cos(i),3.4,4+3*sin(i*1.4));
      }
      // Survey stakes mark the accessible perimeter without a solid wall.
      const stake=(x,y)=>{
        q.cylinder(point(x,y,-.15),point(x,y,.63),.068,steel,6);
        q.cylinder(point(x,y,.46),point(x,y,.61),.084,ice?amber:light,6);
      };
      for(let x=site.left;x<=site.right;x+=4){
        if(abs(x-26)>2)stake(x,site.front);
        stake(x,site.back);
      }
      for(let y=11;y<site.back;y+=4){stake(site.left,y);stake(site.right,y)}
    }
    // Pull the entry axis back through the arena when the pilot reaches
    // its far edge. The last rank should never appear beside the ramp.
    function entrance(p,pack,flank,range,offset){
      const angle=ice?1.12+.32*sin(pack):dock?.19*sin(pack):.68+.65*sin(pack*2.4);
      const reverse=p.y>(ice?21:19)&&pack%3!==1;
      const x=p.x+flank*(range*cos(angle)-offset*sin(angle));
      const y=p.y+(reverse?-1:1)*(range*sin(angle)+offset*cos(angle));
      const gateY=max(y,abs(x-26)<7?7.6:4);
      return {x:p.x+flank*max(abs(x-p.x),Math.sqrt(max(0,range*range-(gateY-p.y)**2))),y:gateY};
    }
    // Ranged guards can already be inside their firing radius on the far
    // side of cover. Follow one contour until the actual sight ray clears.
    function flankCover(e,p,dt,move,visible){
      const dx=p.x-e.x,dy=p.y-e.y,d=hypot(dx,dy);
      if(d<.1)return false;
      for(let i=0;i<blocks.length;i++){
        const o=blocks[i],x=o.x-e.x,y=o.y-e.y;
        const along=(x*dx+y*dy)/d,cross=x*dy-y*dx;
        if(along<=0||along>=d||along>o.r+3.5||abs(cross)>d*(o.r+.35))continue;
        if(visible()){delete e.coverTurn;return false}
        if(e.coverTurn?.index!==i)e.coverTurn={index:i,sign:cross>0?-1:1};
        const angle=Math.atan2(-y,-x)+e.coverTurn.sign*.46;
        const radius=o.r+.58;
        move(e,o.x+radius*cos(angle),o.y+radius*sin(angle),2.65,dt);
        return true;
      }
      delete e.coverTurn;
      return false;
    }
    function separate(e){
      for(const o of blocks){
        const dx=e.x-o.x,dy=e.y-o.y,r=o.r+(e.small?.24:.42);
        if(abs(dx)>=r||abs(dy)>=r)continue;
        const d=hypot(dx,dy);
        if(d>=r)continue;
        // Slide around the contour instead of pushing straight through it.
        const a=Math.atan2(dy,dx)+(e.side||1)*min(.2,(r-d)/r);
        e.x=o.x+cos(a)*r;e.y=o.y+sin(a)*r;
      }
    }
    return {...site,leg,height,meshHeight,blocks,faces:q.faces,cover,entrance,separate,flankCover};
  }
  function forLeg(leg){
    if(!leg)return null;
    if(!cache.has(leg))cache.set(leg,build(leg));
    return cache.get(leg);
  }
  return {sites,forLeg};
})();
