// Neve's Naru quarter. Each carrier chooses work against shared local needs.
const SloSettlement=(()=>{
  const pump={x:22.7,y:11.8,r:.78},shelters=[{x:20,y:14.8,r:1.77},{x:23.2,y:18,r:1.77}];
  const stops={heat:{x:21.8,y:6.22,r:.44},weather:{x:27.25,y:9.65,r:.47},stock:{x:17.1,y:10.5,r:.55}};
  // The disused well is solid before the filter arrives, too.
  const west={x:16.05,y:13.57,r:.53};
  const fillDuration=site=>site===west?1.6:2.2;
  const fixtures=[...shelters,pump,west,...Object.values(stops),{x:25.65,y:15.8,r:.94},{x:25.5,y:14.7,r:.06},{x:25.5,y:17,r:.06}];
  const footprints=fixtures.slice(0,8).flatMap(({x,y,r})=>[x,y,r]);
  const occupied=(x,y,pad=0)=>fixtures.some(f=>Math.hypot(x-f.x,y-f.y)<f.r+pad);
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const heading=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
  // The load extends 0.81 m from the hips even when the carrier turns in place.
  const radius=.86;
  const atStation=(a,goal)=>goal.pickup?distance(a,goal)<.025:goal.open?distance(a,goal)<.08:distance(a,goal)<goal.r+radius+.18&&
    (goal===stops.stock?a.x>goal.x&&Math.abs(a.y-goal.y)<.16:goal===pump? a.y<12.3 : goal===shelters[0]?a.x<19.6:goal!==shelters[1]||a.x>21.9&&a.y<16);
  function destination(a){
    if(a.visit==='outlook')return a.outlook;
    if(a.visit)return stops[a.visit];
    if(a.parked)return a.parked;
    return a.mode==='deliver'||a.mode==='pour'?shelters[a.target]:a.source||pump;
  }
  const blockedBy=(a,b,o)=>{
    const dx=b.x-a.x,dy=b.y-a.y,d=dx*dx+dy*dy;
    const t=d?Math.max(0,Math.min(1,((o.x-a.x)*dx+(o.y-a.y)*dy)/d)):0;
    return (a.x+t*dx-o.x)**2+(a.y+t*dy-o.y)**2<(radius+o.r)**2;
  };
  const clear=(a,b,obstacles)=>!obstacles.some(o=>blockedBy(a,b,o));
  // Visibility graph around the inflated outlines. Stations are approached
  // from their reachable edge; a narrow gap never becomes a shortcut.
  function navigation(obstacles,around=[]){
    const nodes=[];
    for(const o of [...obstacles,...around]){
      const reach=(o.r+radius+.055)/Math.cos(Math.PI/20);
      for(let i=0;i<20;i++){
        const angle=i*Math.PI/10;
        const p={x:o.x+reach*Math.cos(angle),y:o.y+reach*Math.sin(angle),edges:[]};
        if(p.x>=16&&p.x<=28&&p.y>=7.5&&p.y<=18.5&&clear(p,p,obstacles))nodes.push(p);
      }
    }
    for(let i=0;i<nodes.length;i++)for(let j=0;j<i;j++){
      const a=nodes[i],b=nodes[j];
      if(clear(a,b,obstacles)){
        const d=distance(a,b);
        a.edges.push([j,d]);b.edges.push([i,d]);
      }
    }
    return function plan(a,goal,others){
      // A dropped pail has an exact standing point. It need not be a graph node.
      const reaches=q=>clear(q,goal,obstacles)&&clear(q,goal,others);
      if(goal.pickup&&reaches(a))return [goal];
      const cost=[],from=[],visited=new Set();
      for(const p of nodes){
        const free=clear(a,p,obstacles)&&clear(a,p,others);
        cost.push(free?distance(a,p):Infinity);from.push(-1);
      }
      for(;;){
        let best=Infinity,k=-1;
        for(let i=0;i<nodes.length;i++)if(!visited.has(i)&&cost[i]<best){best=cost[i];k=i}
        if(k<0)return [];
        const p=nodes[k];
        if(goal.pickup?reaches(p):atStation(p,goal)){
          const path=goal.pickup?[goal]:[];
          for(let i=k;i>=0;i=from[i])path.unshift({x:nodes[i].x,y:nodes[i].y});
          return path;
        }
        visited.add(k);
        for(const [j,d] of p.edges)if(best+d<cost[j]&&clear(p,nodes[j],others)){
          cost[j]=best+d;from[j]=k;
        }
      }
    };
  }
  const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
  // Trim both sides of a turn. Shorten the curve until the full pail clears
  // every obstacle, falling back to the original corner in tight spaces.
  function roundCorners(start,path,walls,pilot,other){
    if(path.length<2)return path;
    const route=[];
    for(let i=0;i<path.length-1;i++){
      const a=i?path[i-1]:start,b=path[i],c=path[i+1];
      const ab=distance(a,b),bc=distance(b,c);
      let reach=Math.min(.95,.47*ab,.47*bc);
      for(;reach>.055;reach*=.55){
        const from=mix(b,a,reach/ab),to=mix(b,c,reach/bc);
        const arc=[from],count=Math.max(4,Math.ceil(2*reach/.095));
        for(let j=1;j<=count;j++){
          const t=j/count,prev=arc[j-1],q=mix(mix(from,b,t),mix(b,to,t),t);
          if(!clear(prev,q,walls)||blockedBy(prev,q,pilot)||blockedBy(prev,q,other))break;
          arc.push(q);
        }
        if(arc.length===count+1){route.push(...arc);break}
      }
      if(reach<=.055)route.push(b);
    }
    route.push(path[path.length-1]);
    return route;
  }
  // Look part of a step ahead so the head starts a turn before the hips.
  function ahead(a,range){
    let prev=a;
    for(const node of a.path){
      const d=distance(prev,node);
      if(d>=range)return mix(prev,node,range/d);
      range-=d;prev=node;
    }
    return prev;
  }
  // Commit both carriers to opposite sides for the entire pass. Try a wider
  // sidestep for one person if the other is alongside the tank or a wall.
  function arrangePass(a,b,walls,pilot,plan){
    if(a.visit==='outlook'||b.visit==='outlook'||a.passing||b.passing||!a.path?.length||!b.path?.length)return;
    const d=distance(a,b);
    if(d>4.65||d<.01)return;
    const ux=(b.x-a.x)/d,uy=(b.y-a.y)/d;
    const towards=(person,sign)=>{
      const n=person.path[0];
      return sign*((n.x-person.x)*ux+(n.y-person.y)*uy)>.6*distance(n,person);
    };
    if(!towards(a,1)||!towards(b,-1))return;
    const lane=(side,along)=>({x:(a.x+b.x)/2+along*ux-side*uy,y:(a.y+b.y)/2+along*uy+side*ux});
    const path=(person,sign,side)=>{
      const p=lane(side,-sign*.67),q=lane(side,sign*1.1);
      return clear(person,p,walls)&&clear(p,q,walls)&&!blockedBy(person,p,pilot)&&!blockedBy(p,q,pilot)?[p,q]:null;
    };
    for(const [left,right] of [[1.1,1.1],[.55,1.65],[1.65,.55],[.04,2.16],[2.16,.04]]){
      for(const sign of [1,-1]){
        const first=path(a,1,sign*left),second=path(b,-1,-sign*right);
        if(!first||!second)continue;
        // Round the exit into the next delivery leg too.
        for(const [person,other,route] of [[a,b,first],[b,a,second]]){
          const goal=destination(person);
          route.push(...plan(route[1],goal,[pilot]));
          person.path=roundCorners(person,route,walls,pilot,other);
        }
        a.passing=b.passing=true;
        return;
      }
    }
  }
  const playerRadius=.44;
  // Check the pilot's movement as well, including a sprint during a long frame.
  function blocksPilot(start,end,people){
    function blocks(n,r){
      const dx=end.x-start.x,dy=end.y-start.y,ds=dx*dx+dy*dy;
      if(!ds)return false;
      const t=Math.min(1,((n.x-start.x)*dx+(n.y-start.y)*dy)/ds);
      return t>0&&Math.hypot(n.x-start.x-t*dx,n.y-start.y-t*dy)<r;
    }
    return people.some(n=>blocks(n,(n.name==='ruan'?.48:n.r)+playerRadius)||
      n.parked&&blocks(n.parked.spot,n.parked.spot.r+playerRadius));
  }
  function create(rocks=[]){
    const walls=[...fixtures,...rocks,{x:23.58,y:12.35,r:.10},{x:25,y:15.8,r:.49}];
    let plan,detour,anchor;

    const make=(name,x,y)=>({name,x,y,yaw:0,pace:0,steps:0,water:0,mode:'seek',wait:0,r:radius,retry:0,cold:name==='heru'?.78:.19,social:0,cool:0,blocked:0});
    const heru={...make('heru',24.64,12.21),id:'resident',label:'이주민 헤루',action:'E · 헤루와 대화'};
    const ruan={...make('ruan',25,15.8),id:'resident',label:'이주민 루안',action:'E · 루안과 대화',mode:'ledger'};
    const worker={...make('carrier',19.45,12.12),water:1,mode:'deliver',target:0};
    heru.yaw=heading(heru,pump);
    worker.yaw=heading(worker,shelters[0]);
    const people=[heru,worker,ruan];
    const carriers=[heru,worker];
    const needs={water:[.76,.94],weather:.86,stock:.38};
    let exchange=null,online=false,lift=0,started=false;
    const resetRoute=a=>{a.path=null;a.passing=false;a.retry=0;a.blocked=0};
    function selectTap(a){
      if(a.mode!=='seek'||a.parked||a.handling)return;
      const other=a===heru?worker:heru;
      if(!online){a.source=pump;return}
      // Reserve a tap for the walk as well as the fill. Retry the other side
      // when a visitor blocks the approach, without turning every frame.
      if(a.source&&a.blocked<1.4)return;
      const reserved=other.mode==='fill'||other.mode==='seek'&&!other.parked?other.source:null;
      const avoid=reserved||a.source;
      const fillCost=site=>distance(a,site)/1.22+fillDuration(site);
      a.source=avoid?(avoid===west?pump:west):fillCost(west)<fillCost(pump)?west:pump;
      resetRoute(a);
    }
    function shortage(a){
      const other=a===heru?worker:heru;
      // Don't dispatch both neighbours to fix a shortage one is already handling.
      const supply=needs.water.map((level,i)=>other.target===i&&
        (other.mode==='deliver'||other.mode==='pour')?0:level);
      if(other.mode==='fill'||other.mode==='seek')supply[supply[1]>supply[0]?1:0]=0;
      return Math.max(...supply);
    }
    // Pick a clear stretch of ground from here, rather than a fixed patrol
    // marker. A pilot, boulder or neighbour can change which way is open.
    function openGround(a,other,pilot,walkable){
      let best=0,spot;
      for(let i=0;i<24;i++){
        const angle=a.yaw+i*Math.PI/12;
        for(const d of [4.1,3,2.1]){
          const q={x:a.x+Math.cos(angle)*d,y:a.y+Math.sin(angle)*d,angle,open:true};
          if(q.x<16||q.x>28||q.y<7.5||q.y>17||!walkable(q.x,q.y)||
            !clear(a,q,walls)||blockedBy(a,q,other)||blockedBy(a,q,pilot))continue;
          const score=d+.4*Math.min(4,distance(q,other),distance(q,pilot))-.35*Math.cos(angle-heading(a,pump));
          if(score>best){best=score;spot=q}
          break;
        }
      }
      return spot;
    }
    function choose(a,pilot,walkable){
      const other=a===heru?worker:heru;
      const scores={heat:a.cold,weather:needs.weather,stock:needs.stock};
      const pressure=shortage(a);
      let best=pressure>.58?Infinity:Math.max(.34,1.65*pressure),choice=null;
      for(const [key,site] of Object.entries(stops)){
        if(other.visit===key||a.avoid===key&&a.cool>0)continue;
        const score=scores[key]-.019*distance(a,site);
        if(score>best){choice=key;best=score}
      }
      if(!choice&&pressure<.32&&!a.rested){
        a.outlook=openGround(a,other,pilot,walkable);
        if(a.outlook){choice='outlook';a.rested=38}
      }
      // Only put down an empty pail when the next job leaves the water run.
      if(choice&&!a.parked){
        const spot={x:a.x+.52*Math.cos(a.yaw),y:a.y+.52*Math.sin(a.yaw),r:.29};
        a.parked={x:a.x,y:a.y,yaw:a.yaw,pickup:true,spot};
        a.handling='lower';a.progress=0;
      }
      a.visit=choice;a.mode=choice?'visit':'seek';a.source=null;
      resetRoute(a);
    }
    function updateLife(dt,pilot,walkable){
      needs.weather=Math.min(1,needs.weather+dt*.019);
      needs.stock=Math.min(1,needs.stock+dt*.011);
      for(const a of carriers){
        a.rested=Math.max(0,(a.rested||0)-dt);
        a.cold=Math.min(1,a.cold+dt*(a.pace>.1?.017:.009));
        a.cool=Math.max(0,a.cool-dt);
        a.social=Math.max(0,a.social-dt);
        a.speech=null;a.nod=0;
        if(!a.visit||a.handling)continue;
        if(a.blocked>2.5){
          a.avoid=a.visit;a.cool=12;choose(a,pilot,walkable);
        }else if(shortage(a)>(a.visit==='outlook'?.46:.73))choose(a,pilot,walkable);
      }
      const gap=distance(heru,worker);
      const free=carriers.every(a=>a.parked&&!a.handling&&!a.water&&!a.glance&&!a.passing&&
        (a.mode==='visit'||a.mode==='seek'||a.mode==='tend')&&distance(a,pilot)>1.35);
      if(exchange&&(!free||Math.max(...needs.water)>.7))exchange=null;
      if(!exchange&&free&&gap<2.94&&gap>=radius*2&&Math.max(...needs.water)<.52&&
        carriers.every(a=>!a.social)&&clear(heru,worker,walls)&&!blockedBy(heru,worker,pilot)){
        const topic=heru.visit||worker.visit;
        const lines=topic==='heat'?['손이 꽁꽁 얼었어.','난로 옆에서 좀 녹이고 와.']:
          topic==='weather'?['오늘 바람은 좀 어때?','관측기 보고 알려 줄게.']:
          topic==='stock'?['여분 필터가 남았던가?','창고에서 확인해 볼게.']:
          ['슬로에선 이맘때 비가 왔지.','응. 지붕 소리가 그립네.'];
        const starts=topic==='heat'?heru.visit===topic:worker.visit===topic;
        exchange={time:0,first:starts?heru:worker,lines};
        for(const a of carriers){a.social=29;resetRoute(a)}
      }
      if(exchange){
        const t=exchange.time+=dt;
        if(t>5.35){exchange=null;return}
        const i=t<2.94?0:1;
        const speaker=i===0?exchange.first:carriers.find(a=>a!==exchange.first);
        if(t>.84&&Math.abs(t-2.94)>.13&&t<5.13){
          speaker.speech=exchange.lines[i];
          speaker.nod=.5-.5*Math.cos(t*8);
        }
      }
    }
    function tick(dt,player,walkable){
      for(let i=0;i<2;i++)needs.water[i]=Math.min(1,needs.water[i]+dt*(i ? .024 : .026));
      const pilot={x:player.x,y:player.y,r:playerRadius};
      updateLife(dt,pilot,walkable);
      for(const a of carriers)selectTap(a);
      if(plan&&!exchange)arrangePass(heru,worker,walls,pilot,plan);
      for(const a of people){
        const gap=distance(a,pilot);
        const close=gap<radius+playerRadius;
        if(gap>2.85)a.noticed=false;
        const obstructed=a.path?.length&&blockedBy(a,a.path[0],pilot);
        if(obstructed&&gap<2.55){
          if(!a.noticed){a.glance=.48;a.noticed=true}
          a.path=null;a.passing=false;a.retry=0;
        }
        if(a.glance>0)a.glance=Math.max(0,a.glance-dt);
        a.talking=!!exchange&&a!==ruan;
        const gesture=a.talking?(a.speech ? .82+.18*a.nod : .16):0;
        a.gesture=(a.gesture||0)+(gesture-(a.gesture||0))*(1-Math.exp(-dt*6));
        const full=a.mode==='deliver'||a.mode==='pour',goal=destination(a);
        let angle=a.yaw,travel=0;
        if(a.handling){
          angle=a.parked.yaw;
          if(Math.cos(angle-a.yaw)>.995){
            a.progress=Math.min(1,a.progress+dt/.98);
            if(a.progress>=1){
              if(a.handling==='raise')a.parked=null;
              a.handling=null;
            }
          }
        }
        else if(close||a.glance>0)angle=heading(a,player);
        else if(a===ruan)angle=distance(a,player)<3.6?heading(a,player):-.12;
        else if(exchange)angle=heading(a,a===heru?worker:heru);
        else if(a.mode==='tend'){
          angle=goal.open?goal.angle+.68*Math.sin(1.87*a.wait):heading(a,goal);
          a.wait-=dt;
          if(a.wait<=0){
            if(a.visit==='heat')a.cold=0;else if(!goal.open)needs[a.visit]=0;
            choose(a,pilot,walkable);
          }
        }
        else if(a.mode==='fill'||a.mode==='pour'){
          const fill=a.mode==='fill';
          angle=goal.open?goal.angle+.68*Math.sin(1.87*a.wait):heading(a,goal);
          // A short trip can end with the pail still pointing at the last stop.
          if(Math.cos(angle-a.yaw)>.94)a.wait-=dt;
          a.water=fill?Math.max(0,Math.min(1,1-(a.wait-.08)/(fillDuration(goal)-.32))):Math.max(0,a.water-dt*.7);
          if(a.wait<=0){
            if(fill){
              a.water=1;a.mode='deliver';
              // Keep the doorstep clear until the other carrier has retrieved
              // their pail. A full carrier cannot turn around in that aisle.
              const other=carriers.find(b=>b!==a&&(b.parked||b.mode==='deliver'||b.mode==='pour'));
              a.target=other?1-other.target:Number(needs.water[1]>needs.water[0]);
            }else{
              needs.water[a.target]=0;a.water=0;
              needs.stock=Math.min(1,needs.stock+.12);
              choose(a,pilot,walkable);
            }
          }
        }else{
          const queue=!full&&carriers.some(b=>b!==a&&b.mode==='fill'&&b.source===goal);
          angle=heading(a,goal);
          if(atStation(a,goal)){
            a.path=null;a.passing=false;
            if(goal.pickup){
              angle=goal.yaw;a.handling='raise';a.progress=0;
            }
            else if(a.visit){a.mode='tend';a.wait=a.visit==='heat'?3.8:2.9}
            else if(!queue){
              a.mode=full?'pour':'fill';a.wait=full?1.6:fillDuration(goal);
            }
          }else{
            const other=a===heru?worker:heru;
            a.retry=Math.max(0,a.retry-dt);
            if(!a.path?.length&&!a.retry){
              plan??=navigation(walls);
              const obstacles=other.parked?[other,other.parked.spot]:[other];
              a.path=goal.open?
                (clear(a,goal,walls)&&!blockedBy(a,goal,other)&&!blockedBy(a,goal,pilot)?[goal]:[]):
                plan(a,goal,obstacles);
              if(a.path.some((p,i)=>blockedBy(i?a.path[i-1]:a,p,pilot))){
                if(!anchor||distance(anchor,pilot)>.15){
                  anchor=pilot;detour=navigation(walls,[{...pilot,r:pilot.r+.22}]);
                }
                // Leave walking room beyond the hard collision limit when possible.
                const buffer=Math.min(.14,Math.max(0,gap-radius-playerRadius-.001));
                a.path=detour(a,goal,[...obstacles,{...pilot,r:pilot.r+buffer}]);
                if(!a.path.length&&buffer)a.path=detour(a,goal,[...obstacles,pilot]);
              }
              if(!a.path.length){
                a.retry=.36;a.blocked+=.36;
                // Two full carriers can trade destinations rather than face off in the aisle.
                if(full&&other.mode==='deliver'&&
                  distance(a,shelters[other.target])+distance(other,goal)<distance(a,goal)+distance(other,shelters[other.target])){
                  [a.target,other.target]=[other.target,a.target];
                  other.path=null;other.retry=0;
                }
              }else a.path=roundCorners(a,a.path,walls,pilot,other);
            }
            if(a.path?.length){
              angle=heading(a,ahead(a,.21));
              travel=full?.81:1.22;
            }
          }
        }
        const delta=Math.atan2(Math.sin(angle-a.yaw),Math.cos(angle-a.yaw));
        const turn=full?2.45:2.95;
        const rotation=Math.max(-dt*turn,Math.min(dt*turn,delta*(1-Math.exp(-dt*12))));
        a.yaw+=rotation;
        const gaze=travel?heading(a,ahead(a,.55))-a.yaw:delta;
        const lead=Math.atan2(Math.sin(gaze),Math.cos(gaze));
        a.look=(a.look||0)+(Math.max(-.43,Math.min(.43,lead))-(a.look||0))*(1-Math.exp(-dt*9));
        const last=a.pace;
        a.pace=0;
        if(!travel){a.prints=null;continue}
        const desired=travel*Math.max(0,Math.cos(delta));
        const speed=Math.min(last+dt*(full?2.2:3.4),desired);
        if(!speed)continue;
        const other=a===heru?worker:heru;
        // Spend the remaining step across short curve segments without
        // resetting velocity at each sample. Sweep even on a moving route.
        let left=speed*dt;
        while(left>1e-7&&a.path.length){
          const node=a.path[0],d=distance(a,node);
          const next=left>=d?node:mix(a,node,left/d);
          if(!clear(a,next,walls)||blockedBy(a,next,other)||blockedBy(a,next,pilot)||
              other.parked&&blockedBy(a,next,other.parked.spot)||!walkable(next.x,next.y)){
            a.path=null;a.passing=false;a.retry=.16;a.blocked+=.16;break;
          }
          a.blocked=0;
          const ds=Math.min(left,d);
          // Store only the last two plants. A turn must not rotate the
          // supporting shoe around the carrier as if it were on a turntable.
          const beat=Math.floor(a.steps);
          a.prints??=[];
          if(a.prints[beat%2]?.beat!==beat)
            a.prints[beat%2]={beat,x:a.x,y:a.y,yaw:a.yaw};
          a.x=next.x;a.y=next.y;a.steps+=ds/.37;a.pace+=ds/dt;
          if(left>=d){a.path.shift();if(!a.path.length)a.passing=false}
          left-=ds;
        }
      }
    }
    function step(dt,player,walkable,ready=false){
      lift=ready?(started?Math.min(1,lift+dt/1.42):1):0;
      started=true;
      if(ready!==online){
        online=ready;
        for(const a of carriers)if(a.mode==='seek'&&!a.parked){
          a.source=null;resetRoute(a);
        }
      }
      const n=Math.ceil(dt*60);
      for(let i=0;i<n;i++)tick(dt/n,player,walkable);
    }
    return {people,heru,ruan,step,needs,footprints,get online(){return online},get lift(){return lift},sites:[heru,ruan]};
  }
  return {create,occupied,blocksPilot,pump,west,shelters,stops};
})();
