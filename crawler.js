// Slo's articulated field carrier. Both sections sample the same ground used for drawing.
const SloCrawler=(()=>{
  const tau=Math.PI*2, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const shop=[-19,10], station=[23,12.5], fixtureMass=240, baseMass=780, rackMass=90;
  const relief=(x,y)=>.58*Math.exp(-((x-.16*(y-10))**2)/1.9-((y-10)**4)/820);
  const ground=(x,y)=>PlanetSurface.landingHeight(x,y)+relief(x,y);
  const distance=(p,site)=>Math.hypot(p.x-site[0],p.y-site[1]);
  const angle=(v)=>Math.atan2(Math.sin(v),Math.cos(v));
  function start(){
    const v={x:shop[0],y:shop[1],yaw:0,bend:0,bendRate:0,throttle:0,brakePressure:0,accel:0,speed:0,travel:0,tread:0,rearTread:0,
      rack:false,load:'station',transfer:null,view:0,stopping:false,brakeDistance:0,lastStop:null,
      front:{},rear:{},time:0,prints:[],lastPrint:0};
    settle(v,1,true);return v;
  }
  function settle(v,dt,snap=false){
    const rearYaw=v.yaw-v.bend,arm=v.rack?1.65:1.32;
    const hx=v.x-1.45*Math.cos(v.yaw),hy=v.y-1.45*Math.sin(v.yaw);
    function body(body,x,y,yaw,loaded){
      const c=Math.cos(yaw),s=Math.sin(yaw);
      const contact=(a,b)=>ground(x+a*c-b*s,y+a*s+b*c);
      const fl=contact(.94,.66),fr=contact(.94,-.66),bl=contact(-.94,.66),br=contact(-.94,-.66);
      const pitch=Math.atan2((fl+fr-bl-br)*.5,1.88),roll=Math.atan2((fl+bl-fr-br)*.5,1.32);
      const target=(fl+fr+bl+br)/4;
      const spring=loaded?46:78,damping=loaded?9:13;
      Object.assign(body,{x,y,yaw,trackZ:target,trackPitch:pitch,trackRoll:roll});
      const weightShift=clamp(v.accel*(loaded?.032:.024),-.09,.06);
      for(const [key,value] of [['z',target+(loaded?-.085:0)],['pitch',pitch+weightShift],['roll',roll]]){
        const vel=key+'Rate';
        if(snap){body[key]=value;body[vel]=0;continue}
        body[vel]+=((value-body[key])*spring-body[vel]*damping)*dt;
        body[key]+=body[vel]*dt;
      }
    }
    body(v.front,v.x,v.y,v.yaw,false);
    body(v.rear,hx-arm*Math.cos(rearYaw),hy-arm*Math.sin(rearYaw),rearYaw,v.load==='aboard');
  }
  function available(v){
    if(v.transfer||Math.abs(v.speed)>.12)return '';
    if(distance(v,shop)<6&&!v.rack)return 'upgrade';
    if(distance(v.rear,station)<4.5&&v.rack&&v.load==='station')return 'load';
    if(distance(v.rear,[shop[0]+1.3,shop[1]-3.4])<4.5&&v.load==='aboard')return 'deliver';
    return '';
  }
  function interact(v){
    const action=available(v);
    if(action==='upgrade'){v.rack=true;return true}
    if(action){v.transfer={action,u:0};v.speed=v.throttle=v.accel=v.bendRate=0;return true}
    return false;
  }
  function step(v,input,dt){
    v.time+=dt;
    if(v.transfer){
      v.transfer.u=Math.min(1,v.transfer.u+dt/4.6);
      if(v.transfer.u===1){v.load=v.transfer.action==='load'?'aboard':'delivered';v.transfer=null}
      settle(v,dt);return;
    }
    const mass=baseMass+(v.rack?rackMass:0)+(v.load==='aboard'?fixtureMass:0);
    const old=v.speed, drive=input.drive, brake=input.brake;
    const loaded=v.load==='aboard',ratio=baseMass/mass;
    const resistance=.31+.025*old*old;
    const targetThrottle=brake?0:drive;
    if(drive*v.throttle<0)v.throttle=0;
    v.throttle+=clamp(targetThrottle-v.throttle,-1.15*dt,1.15*dt);
    v.brakePressure+=clamp(Number(brake)-v.brakePressure,-5*dt,4*dt);
    if(brake||!drive){
      v.speed=Math.sign(old)*Math.max(0,Math.abs(old)-(2.1*v.brakePressure*ratio+resistance)*dt);
      if(brake)v.throttle=0;
    }else{
      const tractive=v.throttle*(drive>0?1.58:1.30)*ratio;
      const rolling=old+(tractive-Math.sin(v.front.trackPitch)*1.2)*dt;
      v.speed=Math.sign(rolling)*Math.max(0,Math.abs(rolling)-(resistance+2.1*v.brakePressure*ratio)*dt);
      v.speed=clamp(v.speed,loaded?-1.35:-1.65,loaded?3:3.6);
    }
    if(brake&&!v.stopping&&Math.abs(old)>.18){v.stopping=true;v.brakeDistance=0}
    const error=input.turn*.65-v.bend;
    const rateLimit=(loaded?.36:.44)/(1+.08*Math.abs(old));
    const wantedRate=clamp(error*3.6,-rateLimit,rateLimit);
    v.bendRate+=clamp(wantedRate-v.bendRate,-1.25*dt,1.25*dt);
    const offset=v.bendRate*dt;
    v.bend+=offset;
    const ds=(v.speed+old)*.5*dt,arm=v.rack?1.65:1.32;
    // The steered joint rotates between two driven bogies, including in reverse.
    const dyaw=(ds*Math.sin(v.bend)+arm*offset)/(1.45*Math.cos(v.bend)+arm);
    const nx=v.x+Math.cos(v.yaw+dyaw/2)*ds,ny=v.y+Math.sin(v.yaw+dyaw/2)*ds;
    const nextYaw=v.yaw+dyaw,rearYaw=nextYaw-v.bend;
    const rx=nx-1.45*Math.cos(nextYaw)-arm*Math.cos(rearYaw),ry=ny-1.45*Math.sin(nextYaw)-arm*Math.sin(rearYaw);
    const obstacle=PlanetSurface.solidRock(nx,ny,.62)||PlanetSurface.solidRock(rx,ry,.62);
    if(obstacle||ground(nx,ny)<-1.64&&ground(nx,ny)<ground(v.x,v.y)){v.speed=0;v.bend-=offset}
    else{v.x=nx;v.y=ny;v.yaw+=dyaw;v.travel+=Math.abs(ds);v.tread+=ds;v.rearTread+=ds*Math.cos(v.bend)+1.45*dyaw*Math.sin(v.bend)}
    if(v.stopping){
      v.brakeDistance+=Math.abs(ds);
      if(v.speed===0){v.lastStop=v.brakeDistance;v.stopping=false}
      else if(!brake)v.stopping=false;
    }
    if(dt>0)v.accel+=(clamp((v.speed-old)/dt,-3,2)-v.accel)*(1-Math.exp(-dt*7));
    settle(v,dt);
    if(v.travel-v.lastPrint>=.23){
      const b=v.speed>0?v.rear:v.front;
      const end=v.speed>0?-.90:.90,c=Math.cos(b.yaw),s=Math.sin(b.yaw);
      // Store grounded vertices once. Steering changes the two impressions independently.
      const faces=[];
      for(const side of [-1,1]){
        const point=(u,w)=>{
          const x=b.x+(end+u)*c-(side*.76+w)*s,y=b.y+(end+u)*s+(side*.76+w)*c;
          return [x,y,ground(x,y)+.023];
        };
        for(const [lo,hi,shade] of [[-.15,.15,182],[-.063,-.017,55]]){
          const p=[point(lo,-.18),point(hi,-.18),point(hi+.035,.18),point(lo+.035,.18)];
          faces.push({p,color:[shade,shade*.55,shade*.40],mat:1.25});
        }
      }
      v.prints.push(faces);if(v.prints.length>120)v.prints.shift();
      v.lastPrint=v.travel;
    }
  }
  const colors={hull:[191,183,155],light:[216,207,181],edge:[75,77,73],rubber:[46,45,43],
    frame:[87,86,76],orange:[198,106,43],glass:[57,88,97],lamp:[183,222,215]};
  function shapes(){
    const faces=[];
    function face(p,color,mat=color===colors.glass?7.48:color===colors.lamp?6:
      color===colors.hull||color===colors.light?-5:color===colors.rubber?10:7){
      const f={p,color,mat};
      if(mat===-5){
        const [a,b,d]=p,ab=b.map((v,i)=>v-a[i]),ad=d.map((v,i)=>v-a[i]);
        const normal=[ab[1]*ad[2]-ab[2]*ad[1],ab[2]*ad[0]-ab[0]*ad[2],ab[0]*ad[1]-ab[1]*ad[0]].map(Math.abs);
        const major=normal.indexOf(Math.max(...normal));
        f.uv=p.map(([x,y,z])=>major===2?[.50-x*.30,.50+y*.45]:
          [major===0?.48+y*.47:.49-x*.34,1.03-(z-.68)*.71]);
      }
      faces.push(f);
    }
    const bridge=(a,b,color)=>a.forEach((p,i)=>{const j=(i+1)%a.length;face([p,a[j],b[j],b[i]],color)});
    function skin(rows,colors){
      const rings=rows.map(([x,w,b,t,wt=w])=>[[x,-w+.08,b],[x,w-.08,b],[x,w,b+.09],
        [x,wt+.028,t-.09],[x,wt-.06,t],[x,-wt+.06,t],[x,-wt-.028,t-.09],[x,-w,b+.09]]);
      face(rings[0].slice().reverse(),colors[0]);
      for(let j=1;j<rings.length;j++)bridge(rings[j-1],rings[j],colors[(j-1)%colors.length]);
      face(rings.at(-1),colors.at(-1));
    }
    function box(x,y,z,l,w,h,color){
      const ring=X=>[[X,y-w/2,z],[X,y+w/2,z],[X,y+w/2,z+h],[X,y-w/2,z+h]];
      const a=ring(x-l/2),b=ring(x+l/2);bridge(a,b,color);face(a.slice().reverse(),color);face(b,color);
    }
    function cylinder(a,b,r,color,n=12,r2=r){
      const v=b.map((x,i)=>x-a[i]),len=Math.hypot(...v),axis=v.map(x=>x/len);
      const cross=(u,w)=>[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
      const right=cross(axis,Math.abs(axis[2])>.9?[1,0,0]:[0,0,1]),u=right.map(x=>x/Math.hypot(...right)),v2=cross(axis,u);
      const ring=(pt,radius)=>Array.from({length:n},(_,i)=>pt.map((x,k)=>x+radius*(u[k]*Math.cos(tau*i/n)+v2[k]*Math.sin(tau*i/n))));
      const lo=ring(a,r),hi=ring(b,r2);bridge(lo,hi,color);face(lo.slice().reverse(),color);face(hi,color);
    }
    function profile(points,y1,y2,color){
      const a=points.map(([x,z])=>[x,y1,z]),b=points.map(([x,z])=>[x,y2,z]);
      face(a,color);face(b.slice().reverse(),color);bridge(a,b,color);
    }
    function bulb(x,y,z,rx,ry,rz,color){
      const rings=Array.from({length:9},(_,j)=>Array.from({length:18},(_,i)=>{
        const a=(i/18)*tau,b=(j/8-.5)*Math.PI;
        return [x+rx*Math.cos(b)*Math.cos(a),y+ry*Math.cos(b)*Math.sin(a),z+rz*Math.sin(b)];
      }));
      for(let i=1;i<rings.length;i++)bridge(rings[i-1],rings[i],color);
    }
    return {faces,face,skin,box,cylinder,profile,bulb};
  }
  const wheels=[[-.88,.39,.232,true],[-.34,.31,.27,false],[.30,.31,.27,false],[.86,.39,.23,true],[-.30,.585,.093,false],[.37,.585,.093,false]];
  const beltPath=[[-.89,.067],[.86,.067],[1.08,.24],[1.11,.48],[.93,.635],[-.87,.635],[-1.095,.47],[-1.08,.25]];
  let beltLength=0;
  const beltEdges=beltPath.map(([x,z],i)=>{
    const [nextX,nextZ]=beltPath[(i+1)%beltPath.length],dx=nextX-x,dz=nextZ-z;
    const length=Math.hypot(dx,dz),start=beltLength;
    beltLength+=length;
    return {x,z,start,end:beltLength,u:dx/length,v:dz/length,pitch:Math.atan2(dz,dx)};
  });
  const models=new Map(),buffers=new Map();
  let printMesh,lastStamp;
  function model(key){
    if(models.has(key))return models.get(key);
    const {faces,face,skin,box,cylinder,profile,bulb}=shapes(),c=colors;
    if(key==='cab'||key==='glazing'){
      // The eye can see through the raked windshield and both side windows into the pressure cabin.
      const glass=key==='glazing';
      const sidePoint=(x,z,side)=>[x,side*(.785-.095*(z-1.02)),z];
      const aperture=[[-.23,1.90],[.57,1.90],[1.25,1.18],[1.20,1.07],[.29,1.08],[-.24,1.38]];
      const wind=[sidePoint(1.27,1.16,-1),sidePoint(1.27,1.16,1),sidePoint(.60,1.91,1),sidePoint(.60,1.91,-1)];
      if(glass){
        face(wind,c.glass);
        for(const sign of [-1,1])face(aperture.map(([x,z])=>sidePoint(x,z,sign)),c.glass);
      }else{
        skin([[-1.25,.65,.60,.96,.70],[-1.08,.83,.52,1.03,.81],[.79,.87,.50,1.05,.79],[1.40,.79,.76,1.12,.74],[1.48,.66,.85,1.07,.68]],[c.frame,c.hull,c.hull,c.frame]);
        skin([[-1.21,.66,.96,1.72,.59],[-1.06,.75,.91,1.92,.65],[-.46,.78,.93,1.99,.68],[-.29,.77,1.0,1.90,.67]],[c.edge,c.hull,c.light]);
        box(-.20,0,.98,2.04,1.48,.08,c.rubber);
        skin([[-.48,.64,1.91,2.03,.60],[.52,.72,1.92,2.05,.68],[.66,.69,1.89,1.98,.68]],[c.hull,c.light]);
        // Seat, suited operator, steering yoke and instrument hood are separate solids.
        box(-.10,0,1.05,.47,.53,.12,c.frame);
        profile([[-.31,1.13],[-.22,1.12],[-.26,1.64],[-.39,1.69]],-.27,.27,c.rubber);
        bulb(-.04,0,1.38,.22,.24,.27,[103,101,87]);
        cylinder([-.025,0,1.55],[-.025,0,1.59],.14,c.rubber,20);
        bulb(.005,0,1.72,.167,.153,.173,[179,165,141]);
        const visor=(a,b)=>[.005+.176*Math.cos(b)*Math.cos(a),.160*Math.cos(b)*Math.sin(a),1.72+.179*Math.sin(b)];
        for(let i=0;i<14;i++)for(let j=0;j<4;j++){
          const a=-1.5+i*3/14,b=-.35+j*.18;
          face([visor(a,b),visor(a+3/14,b),visor(a+3/14,b+.18),visor(a,b+.18)],j===3?[69,80,79]:[42,46,44],7.45);
        }
        for(const sign of [-1,1]){
          cylinder([-.035,.138*sign,1.7],[-.035,.163*sign,1.7],.054,c.frame,16);
          cylinder([-.12,sign*.16,1.55],[.115,sign*.12,1.31],.027,[166,90,49]);
          bulb(.0,sign*.19,1.48,.093,.087,.09,[149,128,96]);
          cylinder([.01,sign*.20,1.50],[.17,sign*.23,1.30],.078,[113,104,83]);
          cylinder([.17,sign*.23,1.30],[.36,sign*.15,1.43],.059,[104,97,78]);
          bulb(.36,sign*.15,1.43,.069,.048,.051,c.rubber);
        }
        box(.76,0,1.12,.29,1.25,.14,c.edge);
        cylinder([.65,0,1.18],[.37,0,1.43],.034,c.rubber);
        cylinder([.36,-.19,1.43],[.36,.19,1.43],.028,c.frame);
        box(.63,-.10,1.26,.12,.36,.014,[90,147,136]);
        for(const side of [-1,1]){
          const edge=aperture.map(([x,z])=>sidePoint(x,z,side));
          edge.forEach((v,i)=>cylinder(v,edge[(i+1)%edge.length],.042,c.frame,12));
          profile([[-.32,1.04],[.26,1.04],[-.29,1.37]],side*.776,side*.795,c.hull);
          cylinder([1.24,side*.77,1.13],[.59,side*.70,1.94],.045,c.hull,12);
          box(-.69,side*.738,1.18,.30,.075,.060,c.edge);
          box(-1.12,side*.682,1.52,.21,.13,.28,c.edge);
          for(let k=0;k<5;k++)box(-1.14,side*.753,1.55+k*.042,.17,.018,.016,c.rubber);
          for(const x of [.34,.73])cylinder([x,side*.79,.86],[x,side*.96,.69],.029,c.frame);
          box(.54,side*.95,.68,.62,.14,.045,c.frame);
          box(1.33,side*.56,1.08,.12,.23,.10,c.edge);box(1.40,side*.56,1.10,.018,.18,.053,c.lamp);
          for(const z of [.81,.91])cylinder([1.34,side*.62,z],[1.46,side*.62,z],.029,c.orange);
          cylinder([1.46,side*.62,.81],[1.46,side*.62,.91],.03,c.orange);
          cylinder([-.30,side*.55,2.11],[.40,side*.55,2.11],.021,c.frame);
          for(const x of [-.30,.40])cylinder([x,side*.55,2.00],[x,side*.55,2.11],.022,c.frame);
        }
        for(const y of [-.37,.37])cylinder([1.25,y,1.18],[.86,y+.09,1.58],.016,c.rubber,8);
        box(-.35,0,2.015,.32,.53,.08,c.frame);box(-.35,0,2.09,.27,.48,.04,c.light);
        cylinder([-1.00,.44,1.86],[-1.01,.44,2.43],.014,c.frame);
      }
    }else if(key==='power'||key==='rack'){
      const rack=key==='rack',len=rack?2.80:2.02;
      box(0,0,.57,len,1.57,.21,c.frame);
      for(const side of [-1,1]){
        box(0,.81*side,.71,len-.12,.10,.11,c.hull);
        for(const x of [-.71,.61])box(x,side*.823,.70,.14,.08,.14,c.frame);
      }
      if(!rack){
        skin([[-1.0,.62,.77,1.26,.55],[-.86,.76,.76,1.43,.67],[.66,.74,.76,1.44,.65],[.97,.65,.77,1.23,.59]],[c.edge,c.hull,c.hull]);
        for(const side of [-1,1]){
          box(-.02,.735*side,1.02,.84,.068,.21,c.edge);
          for(let i=0;i<8;i++)box(-.38+i*.104,.772*side,1.04,.043,.033,.17,c.frame);
        }
      }else{
        // Hollow insulated shell with an actual rear aperture. The floor and inner liner remain visible when open.
        const section=[[.79,-1.28],[1.79,-1.28],[2.04,-1.10],[2.10,.92],[1.91,1.25],[.82,1.30]];
        const wall=section.map(([z,x])=>[x,z]);
        for(const side of [-1,1]){
          profile(wall,side*.70,side*.83,c.hull);
          const inner=wall.map(([x,z])=>[x,side*.695,z]);face(inner,[73,73,66]);
          for(const x of [-.94,.75]){
            box(x,side*.842,1.00,.10,.035,.16,c.frame);
            box(x,side*.866,1.03,.055,.035,.08,c.light);
          }
          cylinder([-1.30,side*.775,.88],[-1.30,side*.775,1.80],.045,c.frame,12);
          box(-.20,side*.843,.85,1.73,.038,.048,c.edge);
        }
        profile([[.90,2.08],[1.25,1.90],[1.30,.82],[1.18,.82],[1.13,1.86],[.90,1.98]],-.80,.80,c.hull);
        profile([[-1.28,1.80],[-1.11,2.06],[-.86,2.11],[.93,2.10],[1.03,2.0],[-1.05,1.96]],-.78,.78,c.light);
        box(.12,0,.77,2.70,1.49,.09,c.edge);
        for(const x of [-.93,-.42,.09,.60])box(x,0,.853,.047,1.30,.025,c.frame);
        for(const sign of [-1,1]){
          for(const x of [-.84,-.15,.56]){
            box(x,.678*sign,.91,.046,.045,.91,c.frame);
            cylinder([x,.676*sign,1.79],[x+.14,.676*sign,1.92],.028,c.frame);
          }
          box(-.78,.66*sign,1.94,.52,.052,.022,c.lamp);
          box(1.075,sign*.35,.94,.076,.60,.81,[99,93,78]);
        }
        box(.28,0,2.106,.55,.76,.042,c.frame);
        for(let i=0;i<7;i++)box(.05+i*.068,0,2.15,.031,.68,.027,c.rubber);
        box(-.82,-.62,2.07,.57,.27,.10,c.frame);
      }
    }else if(key==='hatch'){
      box(0,0,0,.086,1.43,1.12,c.hull);
      for(const side of [-1,1]){
        box(.058,side*.62,.025,.052,.072,1.06,c.frame);
        box(-.052,side*.46,.67,.035,.093,.18,c.edge);
      }
      for(let i=0;i<5;i++)box(.054,0,.12+i*.20,.024,1.12,.038,c.frame);
      cylinder([0,-.75,.015],[0,.75,.015],.065,c.frame,14);
    }else if(key==='tracks'){
      for(const side of [-1,1]){
        const y=side*.76;
        const outline=[[-1.08,.23],[-.91,.065],[.86,.065],[1.10,.27],[1.13,.49],[.94,.65],[-.88,.65],[-1.11,.48]];
        const wall=d=>outline.map(([x,z])=>[x,y+d,z]);
        for(let j=0;j<outline.length;j++){
          const k=(j+1)%outline.length;face([wall(-.175)[j],wall(-.175)[k],wall(.175)[k],wall(.175)[j]],c.rubber);
          const a=wall(.175*side),inner=a.map(([x,yy,z])=>[x*.94,yy,(z-.35)*.74+.35]);
          face([a[j],a[k],inner[k],inner[j]],c.rubber);
        }
        // Suspended road wheels sit below two return rollers and between raised end sprockets.
        box(0,y,.28,1.84,.20,.19,c.rubber);
        for(const x of [-.34,.30]){
          cylinder([x,side*.72,.31],[x+.25,side*.73,.56],.066,c.frame);
          cylinder([x+.25,side*.71,.53],[x+.46,side*.70,.37],.039,c.edge);
        }
      }
    }else if(key.startsWith('wheel:')){
      const [,index,hand]=key.split(':'),side=Number(hand);
      const [,,r,end]=wheels[index],x=0,y=0,z=0;
      cylinder([x,y-.132,z],[x,y+.132,z],r,c.rubber,24);
      const axle=(offset)=>y+offset*side;
      cylinder([x,axle(.11),z],[x,axle(.15),z],r*.85,c.frame,24,r*.80);
      // Shallow dished stamping, raised bead and machined axle cover.
      const hoop=(rad,depth)=>Array.from({length:32},(_,j)=>[x+rad*Math.cos(tau*j/32),axle(depth),z+rad*Math.sin(tau*j/32)]);
      let ring=hoop(r*.80,.151);
      for(const [rad,depth,color] of [[.75,.171,[133,117,93]],[.68,.167,[101,89,72]],[.54,.153,[87,77,61]],[.32,.165,[108,95,77]],[.27,.180,c.edge]]){
        const next=hoop(r*rad,depth);
        ring.forEach((a,i)=>{const k=(i+1)%32;face([a,ring[k],next[k],next[i]],color,7.09)});
        ring=next;
      }
      cylinder([x,axle(.163),z],[x,axle(.201),z],r*.265,[123,109,87],16,r*.22);
      if(r>.15)for(let k=0;k<(end?12:7);k++){
        const a=k*tau/(end?12:7),dx=x+r*.69*Math.cos(a),dz=z+r*.69*Math.sin(a);
        cylinder([dx,axle(.15),dz],[dx,axle(.165),dz],end?.022:.016,end?c.rubber:c.light,7);
      }
      // An off-centre inspection stripe and recessed vents give each revolution a readable face.
      if(r>.15){
        const plate=(coords,depth,color)=>face(coords.map(([u,v])=>[r*u,axle(depth),r*v]),color);
        for(let j=0;j<3;j++){
          const a=j*tau/3+.6,rotate=([u,v])=>[u*Math.cos(a)-v*Math.sin(a),u*Math.sin(a)+v*Math.cos(a)];
          plate([[.34,-.13],[.57,-.11],[.63,.03],[.51,.13],[.34,.09]].map(rotate),.174,[41,46,44]);
        }
        plate([[.25,-.095],[.83,-.11],[.85,.09],[.27,.12]],.184,[222,165,82]);
      }
    }else if(key==='shoe'||key==='shoe:worn'){
      const worn=key==='shoe:worn';
      const ring=y=>[[-.070,y,.006],[.070,y,.006],[.065,y,-.027],[.023,y,-.053],[-.026,y,-.053],[-.069,y,-.026]];
      const left=ring(-.203),right=ring(.203);
      for(let k=0;k<left.length;k++){
        const j=(k+1)%left.length;
        face([left[k],left[j],right[j],right[k]],k===3?(worn?[180,159,126]:[125,108,86]):c.frame);
      }
      face(left,worn?c.light:c.edge);face(right,worn?c.light:c.edge);
    }else if(key==='sheave'){
      cylinder([0,-.085,0],[0,.085,0],.084,c.frame,18);
      for(const side of [-1,1])cylinder([0,.065*side,0],[0,.102*side,0],.105,c.orange,18);
    }else if(key==='boom'||key==='ram'||key==='cable'){
      const radius=key==='cable'?.014:key==='ram'?.048:.082;
      cylinder([0,0,0],[1,0,0],radius,key==='boom'?c.orange:key==='ram'?c.light:c.edge,10);
    }else if(key==='pin'){
      cylinder([-.42,0,0],[.42,0,0],.19,c.frame);
      for(let j=0;j<6;j++)cylinder([-.30+j*.10,0,0],[-.26+j*.10,0,0],.215,c.rubber);
    }else if(key==='hose'){
      cylinder([0,0,0],[1,0,0],.049,[48,43,36],10);
    }else if(key==='piston'){
      cylinder([0,0,0],[.61,0,0],.074,c.frame,12);
      cylinder([.61,0,0],[1,0,0],.043,[160,153,134],12);
    }else if(key==='samples'){
      box(0,0,0,1.58,1.18,.105,c.frame);
      for(const y of [-.31,.31]){
        cylinder([-.67,y,.38],[.65,y,.38],.255,[160,157,136],28);
        cylinder([-.75,y,.38],[-.67,y,.38],.15,c.frame,24,.254);
        cylinder([.65,y,.38],[.74,y,.38],.255,[129,126,111],24,.15);
        for(const x of [-.54,.48])cylinder([x,y,.38],[x+.065,y,.38],.266,c.orange,18);
        cylinder([.65,y,.38],[.74,y,.38],.12,c.edge,12);
      }
    }else if(key==='workbench'){
      box(0,0,0,2.4,1.2,.14,c.edge);
      for(const x of [-.94,.94])box(x,0,.13,.26,1.04,.80,c.frame);
      box(0,0,.90,2.4,1.28,.13,c.hull);box(-.65,.10,1.03,.62,.53,.41,c.orange);
    }else if(key==='shelf'){
      const pt=(i,j)=>{const x=-3.5+i*.5,y=5+j*.5;return [x,y,ground(x,y)+.018]};
      for(let i=0;i<14;i++)for(let j=0;j<20;j++){
        const a=pt(i,j),b=pt(i+1,j),d=pt(i,j+1),e=pt(i+1,j+1);
        if(Math.max(...[a,b,d,e].map(([x,y])=>relief(x,y)))<.024)continue;
        const k=7*Math.sin(i*4.6+j*2.8);const color=[139+k,98+k,77+k];
        face([a,b,e],color,2);face([a,e,d],color,2);
      }
    }
    models.set(key,faces);return faces;
  }
  function parts(v,emit){
    const unit=[1,1,1];
    function bodyPart(key,b,track=false){
      emit(key,[b.x,b.y,track?b.trackZ:b.z],unit,track?b.trackPitch:b.pitch,track?b.trackRoll:b.roll,b.yaw);
    }
    for(const [body,key,travel] of [[v.front,'cab',v.tread],[v.rear,v.rack?'rack':'power',v.rearTread]]){
      bodyPart('tracks',body,true);
      const trackOrigin=[body.x,body.y,body.trackZ];
      const trackPoint=(x,y,z)=>Lander.rotate([x,y,z],body.trackPitch,body.trackRoll,body.yaw).map((n,i)=>n+trackOrigin[i]);
      for(const side of [-1,1]){
        const y=side*.76,distance=travel-y*body.yaw;
        for(let i=0;i<wheels.length;i++){
          const [x,z,r]=wheels[i],spin=i*2.39-distance/r;
          emit('wheel:'+i+':'+side,trackPoint(x,y,z),unit,body.trackPitch,body.trackRoll,body.yaw,spin);
        }
        for(let i=0;i<29;i++){
          const along=((i*beltLength/29-distance)%beltLength+beltLength)%beltLength;
          const edge=beltEdges.find(e=>along<e.end)||beltEdges[0],d=along-edge.start;
          const worn=i===2||i===12||i===13||i===22;
          emit(worn?'shoe:worn':'shoe',trackPoint(edge.x+d*edge.u,y,edge.z+d*edge.v),unit,body.trackPitch,body.trackRoll,body.yaw,edge.pitch);
        }
      }
      bodyPart(key,body);
    }
    const attach=(body,point)=>Lander.rotate(point,body.pitch,body.roll,body.yaw).map((k,i)=>k+[body.x,body.y,body.z][i]);
    const between=(key,a,b)=>{
      const d=b.map((k,i)=>k-a[i]),length=Math.hypot(...d);
      if(length>.001)emit(key,a,[length,1,1],Math.atan2(d[2],Math.hypot(d[0],d[1])),0,Math.atan2(d[1],d[0]));
    };
    const frontSocket=attach(v.front,[-1.13,0,.82]),backSocket=attach(v.rear,[v.rack?1.27:.94,0,.82]);
    const centre=frontSocket.map((k,i)=>(k+backSocket[i])*.5);
    emit('pin',centre,[Math.hypot(...frontSocket.map((k,i)=>k-backSocket[i]))/.84,1,1],(v.front.pitch+v.rear.pitch)*.5,0,v.yaw-v.bend*.5);
    for(const side of [-1,1]){
      between('piston',attach(v.front,[-1.1,.43*side,.72]),attach(v.rear,[v.rack?1.22:.91,.51*side,.75]));
      for(const height of [1.02,1.14]){
        const a=attach(v.front,[-1.13,.47*side,height]),b=attach(v.rear,[v.rack?1.22:.91,.49*side,height-.02]);
        let last=a;
        for(let i=1;i<=6;i++){
          const t=i/6,bow=Math.sin(Math.PI*t);
          const p=a.map((k,j)=>k+(b[j]-k)*t);p[2]-=.18*bow;
          p[0]-=.07*side*Math.sin(v.yaw)*bow;p[1]+=.07*side*Math.cos(v.yaw)*bow;
          between('hose',last,p);last=p;
        }
      }
    }
    emit('shelf',[0,0,0],unit,0,0,0);
    emit('workbench',[shop[0]-6.5,shop[1]-3.4,ground(shop[0]-6.5,shop[1]-3.4)],unit,0,0,0);
    const probeY=station[1]+2.0;
    emit('probe',[station[0],probeY,ground(station[0],probeY)+.99],[.19,.19,.19],0,0,-1.1);
    const field=[station[0],station[1],ground(...station)+.08],depot=[shop[0]+1.3,shop[1]-3.4,ground(shop[0]+1.3,shop[1]-3.4)+.08];
    const rear=v.rear,world=p=>attach(rear,p);
    const bed=world([-.10,0,.89]),lip=world([-2.02,0,.89]);
    const external=v.transfer?.action==='deliver'?depot:field;
    const side=Math.sign((external[1]-rear.y)*Math.cos(rear.yaw)-(external[0]-rear.x)*Math.sin(rear.yaw))||1;
    const mix=(a,b,t)=>a.map((k,i)=>k+(b[i]-k)*t);
    const smooth=(t,lo,hi)=>{const x=clamp((t-lo)/(hi-lo),0,1);return x*x*(3-2*x)};
    let pos=v.load==='station'?field:v.load==='aboard'?bed:depot;
    let alignment=v.load==='aboard'?1:0,door=0,grab=0;
    if(v.transfer){
      // The hoist lifts outside the pressure shell. The roller bed takes over at the rear sill.
      const t=v.transfer.action==='load'?v.transfer.u:1-v.transfer.u;
      door=smooth(t,0,.16)*(1-smooth(t,.85,1));
      const outboard=world([-2.38,side*2.1,1.22]),above=world([-2.02,0,1.24]);
      const lifted=external.map((k,i)=>k+(i===2?.62:0));
      pos=mix(external,lifted,smooth(t,.13,.26));
      pos=mix(pos,outboard,smooth(t,.26,.47));pos=mix(pos,above,smooth(t,.47,.57));
      pos=mix(pos,lip,smooth(t,.57,.66));pos=mix(pos,bed,smooth(t,.67,.84));
      alignment=smooth(t,.26,.57);
      grab=smooth(t,.02,.13)*(1-smooth(t,.65,.75));
    }
    const spin=rear.yaw*alignment,tilt=rear.pitch*alignment,roll=rear.roll*alignment;
    if(v.rack){
      emit('hatch',world([-1.31,0,.85]),unit,rear.pitch+door*Math.PI*.5,rear.roll,rear.yaw);
      if(door>.02)for(const s of [-1,1]){
        between('cable',world([-1.28,s*.72,1.78]),world([-1.31-1.02*Math.sin(door*Math.PI/2),s*.66,.85+1.02*Math.cos(door*Math.PI/2)]));
      }
      const base=world([-.83,-.50,2.15]),rest=world([-1.37,-.48,2.12]);
      const hook=mix(rest,pos.map((k,i)=>k+(i===2?.64:0)),grab);
      const tip=hook.map((k,i)=>i===2?Math.max(k+.09+grab*.52,base[2]+.09):k);
      const elbow=mix(base,tip,.51);elbow[2]+=.10+.35*grab;
      between('boom',base,elbow);between('ram',elbow,tip);between('cable',tip,hook);
      emit('sheave',tip,unit,0,0,rear.yaw);
    }
    emit('samples',pos,unit,tilt,roll,spin);
  }
  function render(v,submit){
    if(v.prints.length){
      if(submit){for(const stamp of v.prints)for(const f of stamp)submit(f)}
      else{
        if(lastStamp!==v.prints.at(-1)){lastStamp=v.prints.at(-1);printMesh=SceneGraphics.build(v.prints.flat(),printMesh)}
        SceneGraphics.draw(printMesh);
      }
    }
    parts(v,(key,pos,size,pitch,bank,yaw,localPitch=0)=>{
      const faces=key==='probe'?ScoutProbes.geometry(ScoutProbes.types[2],true,true):model(key);
      if(submit){for(const f of faces)submit({...f,p:f.p.map(p=>Lander.rotate(Lander.rotate(p.map((n,i)=>n*size[i]),localPitch,0),pitch,bank,yaw).map((n,i)=>n+pos[i]))});return}
      if(!buffers.has(key))buffers.set(key,SceneGraphics.build(faces));
      SceneGraphics.draw(buffers.get(key),pos,size,pitch,bank,yaw,undefined,localPitch);
    });
    if(!submit){
      if(!buffers.has('glazing'))buffers.set('glazing',SceneGraphics.build(model('glazing')));
      const b=v.front;
      SceneGraphics.glowPass(()=>SceneGraphics.draw(buffers.get('glazing'),[b.x,b.y,b.z],[1,1,1],b.pitch,b.roll,b.yaw));
    }
  }
  function init(keys){
    const v=start(),motion=PlanetSurface.start(),$=id=>document.getElementById(id),empty=new Set(),home={x:0,y:0,remote:true};
    const words={upgrade:'적재 프레임 장착',load:'보존 시료 인수',deliver:'정비소에 하역'};
    let cameraYaw=v.yaw,eye=null,serviceView=0;
    function toggle(){v.view=1-v.view}
    $('crawlerCam').onclick=toggle;
    $('crawlerAction').onclick=()=>interact(v);
    function refresh(){
      const action=available(v),goal=v.load==='aboard'||!v.rack?shop:station;
      $('crawlerModel').textContent=v.rack?'적재형':'기본형';
      $('crawlerSpeed').textContent=Math.round(Math.abs(v.speed)*3.6)+' km/h'+(v.speed<-.03?' · 후진':'');
      $('crawlerCargo').textContent=v.load==='aboard'?'보존 시료대 240 kg':v.rack?'적재함 비어 있음':'후방 동력부';
      $('crawlerBrake').textContent=v.stopping?'제동 '+v.brakeDistance.toFixed(1)+' m':v.lastStop!==null?'직전 제동 '+v.lastStop.toFixed(1)+' m':'';
      const range=Math.round(distance(v,goal)),relative=angle(Math.atan2(goal[1]-v.y,goal[0]-v.x)-v.yaw);
      const arrow=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(relative/(Math.PI/4))+8)%8];
      const nearBay=v.load==='aboard'?distance(v.rear,[shop[0]+1.3,shop[1]-3.4])<4.5:distance(v.rear,station)<4.5;
      $('crawlerGoal').textContent=v.transfer?(v.transfer.action==='load'?'시료대 고정 중':'시료대 하역 중'):
        v.load==='delivered'?'정비소에 시료 인계 완료':!v.rack?(range<6?'정비소 · 정차 후 적재형 개조':'시운전 · 정비소 '+arrow+' '+range+' m'):
        nearBay&&!action?'시료 인계 지점 · Space로 정차':
        (v.load==='aboard'?'정비소':'C형 탐사선')+'  '+arrow+'  '+range+' m';
      $('crawlerAction').hidden=!action;$('crawlerAction').textContent=action?'E · '+words[action]:'';
      $('crawlerCam').textContent=v.view?'V · 추적 시점':'V · 측면 시점';
    }
    function advance(dt){
      const on=(a,b)=>keys.has(a)||keys.has(b);
      const input={drive:Number(on('w','ArrowUp'))-Number(on('s','ArrowDown')),
        turn:Number(on('d','ArrowRight'))-Number(on('a','ArrowLeft')),brake:keys.has(' ')};
      const n=Math.max(1,Math.ceil(dt*90));for(let i=0;i<n;i++)step(v,input,dt/n);
      cameraYaw+=angle(v.yaw-cameraYaw)*(1-Math.exp(-dt*3.8));
      const focus=[(v.front.x+v.rear.x)*.5,(v.front.y+v.rear.y)*.5,(v.front.z+v.rear.z)*.5+1.02];
      serviceView+=((v.transfer?1:0)-serviceView)*(1-Math.exp(-dt*3.1));
      const tail=[v.rear.x-1.1*Math.cos(v.rear.yaw),v.rear.y-1.1*Math.sin(v.rear.yaw),v.rear.z+1.33];
      for(let i=0;i<3;i++)focus[i]+=(tail[i]-focus[i])*serviceView;
      const az=cameraYaw+(v.view?-1.22:-2.34)*(1-serviceView)-2.66*serviceView,dist=(v.view?5.80:7.1)+1.45*serviceView;
      const aim=[focus[0]+dist*Math.cos(az),focus[1]+dist*Math.sin(az),focus[2]+(v.view?1.05:2.45)];
      aim[2]=Math.max(aim[2],ground(aim[0],aim[1])+.65);
      eye=eye?eye.map((k,i)=>k+(aim[i]-k)*(1-Math.exp(-dt*6))):aim;
      motion.yaw=Math.atan2(focus[1]-eye[1],focus[0]-eye[0]);motion.tilt=Math.atan2(eye[2]-focus[2],Math.hypot(eye[0]-focus[0],eye[1]-focus[1]));
      motion.surveyEye=eye;motion.crawler=v;motion.conversation=true;refresh();
    }
    advance(0);
    return {advance,draw(c,w,h){c.setTransform(1,0,0,1,0,0);PlanetSurface.render(c,v,motion,false,[],empty,home,v.time,w,h,null)},
      key(key,e){if(['w','a','s','d','ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(key)){keys.add(key);e.preventDefault()}
        if(!e.repeat&&key==='e')interact(v);if(!e.repeat&&key==='v')toggle()},
      clear(){keys.clear()}};
  }
  return {init,render,start,step,interact,available,ground,shapes,colors};
})();
