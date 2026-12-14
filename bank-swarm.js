// Timed landing trial, tuned separately from the short specimen encounters.
const BankSwarm=(()=>{
  const phases=[
    {seconds:61,cap:6,group:5,gap:5.8},
    {seconds:67,cap:10,group:7,gap:5.4},
    {seconds:74,cap:14,group:9,gap:5.3},
    {seconds:81,cap:18,group:12,gap:5.1}
  ];
  const pulseCycle=.42,reach=10.5,swingTime=.82,swingCycle=1.36;
  function interval(kit,melee){
    if(melee)return kit.meleeId?FieldKit.equipped(kit,0).interval:kit.coil?1.78:swingCycle;
    const id=BankEvents.primary(kit);
    return kit.echo?.96:id==='pulse'?pulseCycle:id==='heavy'?.62:FieldKit.equipped(kit,1).interval;
  }
  function start(){
    return {wave:0,clock:0,age:0,next:.6,pack:0,total:0,melee:0,sweep:null,burst:null,fields:[],bolts:[],falling:[],arcs:[],cases:[],reserve:[],
      stats:phases.map(()=>({kills:0,peak:0,damage:0,seconds:0,multi:0,best:0,beam:0,sweep:0,chain:0,ram:0}))};
  }
  function populate(b,spawn){
    const s=b.swarm,w=phases[s.wave],free=w.cap-b.enemies.filter(e=>!e.chief).length;
    if(s.age>=BankEvents.duration(s)||s.age<s.next||free<1)return;
    const pack=s.pack++,side=pack%2===0?1:-1;
    const elite=pack%4===3&&s.age<BankEvents.duration(s)-12&&b.enemies.filter(e=>!e.small&&!e.chief).length<(s.wave>=2?2:1);
    if(elite){
      const local=s.leg===1&&pack%8===3?'brine':
        (s.leg===2||s.leg===0&&s.wave>0)&&pack%8===7?'quartz':s.form;
      spawn(b,local||(s.wave>0&&(Math.floor(pack/4)+s.wave)%2?'quartz':'brine'),pack);
      b.enemies.at(-1).wait=1.2;
    }
    const count=Math.min(pack%3===2?w.cap:w.group,free-Number(elite));
    for(let j=0;j<count;j++){
      const split=[.8,.72,.62,.52][s.leg]??.70;
      const flank=j>=Math.ceil(count*split)?-side:side;
      const rank=Math.floor(j/3),lane=j%3-1;
      const range=14.2+rank*1.60+(j%3)*.42,offset=lane*1.68+.36*(rank%2);
      const {x,y}=PlanetSurface.arena?.entrance(b.p,pack,flank,range,offset)||
        {x:b.p.x+flank*range,y:Math.max(9.6,Math.min(18.5,b.p.y+2.5*Math.sin(pack*2.4)))+offset};
      b.enemies.push({x,y,type:s.form&&(j+pack)%4?s.form:(j+pack)%3?'brine':'quartz',small:true,hp:1,seed:pack*3.31+j*.98,
        lane,side:flank,yaw:flank===1?Math.PI:0,age:0,stride:0,hit:0,wait:.6,attack:0,recover:0,dash:0,wet:0});
    }
    s.next=s.age+w.gap;
    const stats=s.stats[s.wave];stats.peak=Math.max(stats.peak,b.enemies.length);
  }
  function minor(b,e,dt,move,hurt){
    const dx=b.p.x-e.x,dy=b.p.y-e.y,d=Math.hypot(dx,dy);
    if(e.recover>0){
      const progress=Math.min(dt,e.recover)/.24;
      const recoil=.56*progress*(e.recover/.24-progress/2);
      e.x-=e.dx*recoil;e.y-=e.dy*recoil;
      e.recover=Math.max(0,e.recover-dt);
      return;
    }
    if(e.attack>0){
      e.attack=Math.max(0,e.attack-dt);
      if(!e.attack){
        if(d<BankSignals.contact.radius){
          e.dx=d?dx/d:Math.cos(e.yaw);e.dy=d?dy/d:Math.sin(e.yaw);
          e.recover=.24;
          hurt(b,b.swarm.leg>=2?5:4,'소형 군집 접촉',e,BankSignals.contact);
        }
        e.wait=1.15;
      }
      return;
    }
    if(d<1.12&&e.wait<=0){e.attack=BankSignals.contact.windup;return}
    const curl=Math.min(1,d*.19)*.40*Math.sin(e.seed+e.age*2.1);
    move(e,b.p.x+curl,b.p.y+.4*curl+(e.lane||0)*Math.min(1,d/5)*1.58,2.65+([0,0,.15,.32][b.swarm.leg]||0)+.25*Math.sin(e.seed)+.22*b.swarm.wave+(d>8?.9:0),dt);
  }
  function defeat(b,e,kind,angle){
    if(e.hp<=0)return 0;
    e.hp=0;b.kills++;b.swarm.total++;
    if(!e.small)GasDefense.dropResource(b,e);
    if(e.chief)BankEvents.fallen(b,e);
    const stats=b.swarm.stats[b.swarm.wave];stats.kills++;stats[kind]++;
    const radial=Math.atan2(e.y-b.p.y,e.x-b.p.x),swung=kind==='sweep';
    const yaw=(angle??radial)+(swung?-.45+.23*Math.sin(e.seed*2.7):.10*Math.sin(e.seed));
    if(e.small){
      const variance=.5+.5*Math.sin(e.seed*5.18),beam=kind==='beam';
      b.swarm.falling.push({...e,x0:e.x,y0:e.y,t0:b.time,kind,angle:yaw,
        distance:swung?2.5+1.9*variance:beam?1.24+.94*variance:.95+.78*variance,
        lift:swung?.82+.66*variance:beam?.47+.38*variance:.33+.30*variance,
        air:swung?.57+.19*variance:beam?.30+.11*variance:.26+.11*variance,
        tumble:(variance>.5?1:-1)*(swung?3.8:beam?2.15:1.3),roll:0,z:0,scale:1});
    }else b.flashes.push({x:e.x,y:e.y,type:e.type,life:.50,yaw});
    return 1;
  }
  function contact(b,e,attack,yaw,entry,power=1){
    if(b.practice)BankPractice.hit(b,attack,e,power);
    if(e.struckAt===b.time)return;
    const s=b.swarm,dx=Math.cos(yaw),dy=Math.sin(yaw);
    const armor=armored(e);
    const strength=armor?.56:!entry?1.25:attack.scatter?1.16:1;
    e.struckAt=b.time;e.struckYaw=yaw;
    const final=e.chief?.final,exposed=!!e.chief&&e.recover>0;
    const inset=final?(exposed?.52:1.2):e.small?.18:.48;
    b.flashes.push({x:e.x-inset*dx,y:e.y-inset*dy,type:e.type,life:.5,small:true,
      struck:true,style:attack.id||attack.style,back:attack.back,yaw,height:final?(exposed?2.23:1.68):e.chief?1.28:e.small?.44:.88,
      strength,armor,entry,chief:!!e.chief,final,exposed,melee:!!attack.hits});
    // Every target reacts, but one volley or swing only moves the camera once.
    if(!attack.connected){
      attack.connected=true;
      if(attack===s.sweep&&b.kit.fx?.tool===0)b.kit.fx.touchTime=b.time;
      s.hitCue={time:b.time,dx,dy,strength};
    }
    // The first target in a penetrating shot must not mask a later core hit.
    if((e.chief&&b.time-(s.lastChiefSound??-1)>.055)||b.time-(s.lastSound??-1)>.065){
      if(e.chief)s.lastChiefSound=b.time;
      b.onTargetHit?.(e.type,armor,{
        liquid:e.type==='brine',armor,kill:!armor&&e.hp<=damage(e,power,attack.style),
        melee:!!attack.hits,chain:!entry&&!attack.hits,chief:!!e.chief,
        exposed,final,side:(b.p.x-e.x)/9
      });
      s.lastSound=b.time;
    }
  }
  function armored(e){
    return !e.small&&e.type==='quartz'&&!e.recover&&(!e.chief||e.attack>0||e.dash>0);
  }
  function damage(e,power,style){
    if(!e.chief)return power;
    if(!e.recover)return 1;
    return style==='pulse'?3:2;
  }
  function strike(b,e,kind,angle,power=1,style){
    if(b.practice){e.hit=.23;return 0}
    if(armored(e)){e.hit=.18;return 0}
    // Boss armour normalises each hit. Clearing the surrounding pack still
    // benefits from penetration, discharge and the full resonance sweep.
    power=damage(e,power,style);
    if(e.chief?.final&&e.hp>e.chief.hp/2&&e.hp-power<=e.chief.hp/2){
      e.splitAt=b.time;
      b.swarm.rupture={start:b.time,x:e.x,y:e.y,yaw:e.yaw,scale:e.scale};
      b.onCue?.('rupture');
    }
    if(e.hp>power){e.hp-=power;e.hit=.23;return 0}
    let n=defeat(b,e,kind,angle);
    if(!e.small&&e.type==='quartz'){
      b.swarm.burst={x:e.x,y:e.y,time:b.time};
      for(const other of b.enemies)if(other.small&&Math.hypot(other.x-e.x,other.y-e.y)<4.7)n+=defeat(b,other,'chain');
    }
    return n;
  }
  function tally(b,n){
    if(n<2)return;
    const s=b.swarm,row=s.stats[s.wave];row.multi++;row.best=Math.max(row.best,n);
    s.combo={n,time:b.time};
    if(n>=3)b.onCue?.('combo');
  }
  function trample(b,e){
    let n=0;
    for(const other of b.enemies)if(other.hp>0&&other.small&&Math.hypot(other.x-e.x,other.y-e.y)<1.25)n+=defeat(b,other,'ram');
    tally(b,n);
  }
  function animateFalls(b){
    const s=b.swarm;
    s.falling=s.falling.filter(e=>{
      // Only the struck body absorbs the impulse. Movement and the wave clock run continuously.
      const hold=e.kind==='beam'?.064:e.kind==='sweep'?.036:0;
      const age=Math.max(0,b.time-e.t0-hold),u=Math.min(1,age/e.air),slide=Math.max(0,age-e.air);
      const flight=hold?1-(1-u)**2.4:u*(1.35-.35*u);
      const distance=e.distance*(flight+.11*Math.min(1,slide/.17));
      e.x=e.x0+Math.cos(e.angle)*distance;e.y=e.y0+Math.sin(e.angle)*distance;
      e.z=4*e.lift*u*(1-u);e.roll=e.tumble*flight;e.scale=Math.max(0,1-slide/.21);
      if(hold)e.breakup=u;
      if(u===1&&!e.landed){
        e.landed=true;GasDefense.dropResource(b,e);b.flashes.push({x:e.x,y:e.y,type:e.type,life:.5,small:true,yaw:e.angle});
      }
      return slide<.21;
    });
  }
  const boltSpeed=17;
  function finishRay(b,ray){
    ray.volley.kills+=ray.kills;
    if(--ray.volley.remaining===0)tally(b,ray.volley.kills);
  }
  function linked(b,a,c){
    const point=p=>[p.x,p.y,PlanetSurface.height(p.x,p.y)+.48];
    const end=point(c);
    return GasDefense.coverEnd(point(a),end,b.cabin)===end;
  }
  // Only the first unarmoured hit can branch. Branches do not trigger further branches.
  function discharge(b,ray,origin){
    ray.discharged=true;
    const distance=e=>Math.hypot(e.x-origin.x,e.y-origin.y);
    const targets=b.enemies.filter(e=>e.hp>0&&!ray.pierced.has(e)&&distance(e)<=3.4&&linked(b,origin,e));
    for(const e of targets.sort((a,c)=>distance(a)-distance(c)).slice(0,2)){
      // A branch and the continuing bolt cannot hit the same core twice.
      ray.pierced.add(e);
      ray.limit++;
      const yaw=Math.atan2(e.y-origin.y,e.x-origin.x);
      b.swarm.arcs.push({x:origin.x,y:origin.y,tx:e.x,ty:e.y,time:b.time});
      contact(b,e,ray.volley,yaw);
      ray.kills+=strike(b,e,'chain',yaw);
    }
    if(targets.length)b.onGear?.('spark');
  }
  const ringLife=.42,ringReach=4.6;
  function resonance(b){
    const s=b.swarm,w=s.ring;
    if(!w)return;
    const radius=ringReach*Math.min(1,(b.time-w.time)/ringLife);
    for(const e of b.enemies){
      if(e.hp<=0||w.hits.has(e))continue;
      const d=Math.hypot(e.x-w.x,e.y-w.y);
      if(d>radius||d<w.last-.15||!linked(b,w,e))continue;
      w.hits.add(e);
      const yaw=Math.atan2(e.y-w.y,e.x-w.x);
      contact(b,e,w,yaw);
      w.kills+=strike(b,e,'sweep',yaw);
    }
    w.last=radius;
    if(radius>=ringReach){tally(b,w.kills);s.ring=null}
  }
  // A burst can reach around the impact point only on unobstructed ground.
  function burst(b,origin,style,attack,direct){
    const ice=style==='prism',heavy=style==='gravity',r=ice?2.25:heavy?3.3:2.8;
    const zone={x:origin.x,y:origin.y,time:b.time,style,r,life:ice?1.65:.48};
    b.swarm.fields.push(zone);
    if(ice)return;
    for(const e of b.enemies){
      if(e.hp<=0||e===direct||Math.hypot(e.x-zone.x,e.y-zone.y)>r||!linked(b,zone,e))continue;
      const yaw=Math.atan2(e.y-zone.y,e.x-zone.x);
      contact(b,e,attack,yaw,null,heavy?3:2);
      attack.kills+=strike(b,e,heavy?'sweep':'chain',yaw,heavy?3:2);
    }
    b.onGear?.(heavy?'crush':'bloom');
  }
  function advanceBolts(b,dt){
    resonance(b);
    const s=b.swarm;
    s.fields=s.fields.filter(zone=>b.time-zone.time<zone.life);
    for(const zone of s.fields){
      if(zone.style!=='prism')continue;
      for(const e of b.enemies){
        if(!e.chief&&e.hp>0&&Math.hypot(e.x-zone.x,e.y-zone.y)<zone.r&&linked(b,zone,e))e.frostUntil=b.time+.28;
      }
    }
    s.arcs=s.arcs.filter(link=>b.time-link.time<.29);
    s.bolts=s.bolts.filter(ray=>{
      if(ray.delay>0){
        ray.delay-=dt;
        if(ray.delay>0)return true;
        if(!ray.volley.echoed){b.onGear?.('echo');ray.volley.echoed=true}
      }
      const prev=ray.head;ray.head=Math.min(ray.range,prev+dt*(ray.speed||boltSpeed));
      const contacts=[];
      for(const e of b.enemies){
        if(e.hp<=0||ray.pierced.has(e))continue;
        const x=e.x-ray.x,y=e.y-ray.y,along=x*ray.c+y*ray.s;
        const near=prev===0?ray.near:prev-.45;
        if(along<near||along>ray.head+.12||(ray.wall&&along>=ray.range)||Math.abs(y*ray.c-x*ray.s)>(e.chief?1.48:e.small?.81:1.05))continue;
        contacts.push({e,along});
      }
      contacts.sort((a,c)=>a.along-c.along);
      for(const {e,along} of contacts){
        if(e.hp<=0||ray.pierced.has(e))continue;
        ray.pierced.add(e);
        const armor=armored(e);
        // A spread can clear a whole pack, but a core only absorbs one hit
        // per fan. The delayed echo has its own impact window.
        if(e.chief&&ray.volley.scatter){
          const fan=ray.after?'echoCore':'core';
          if(ray.volley[fan])continue;
          ray.volley[fan]=true;
        }
        const d=Math.max(0,Math.min(along,ray.head));
        contact(b,e,ray.volley,ray.yaw,[ray.x+d*ray.c,ray.y+d*ray.s,ray.z+d*ray.slope],ray.power);
        ray.kills+=strike(b,e,'beam',ray.yaw,ray.power,ray.volley.style);
        if(!armor&&ray.style==='nova')burst(b,e,ray.style,ray,e);
        if(ray.style==='prism')burst(b,e,ray.style,ray);
        if(!armor&&ray.style!=='nova'&&ray.power>1&&!ray.discharged)discharge(b,ray,e);
        if(armor||ray.pierced.size===ray.limit){ray.head=Math.max(0,along);ray.done=true;break}
      }
      if(!ray.done&&ray.head<ray.range)return true;
      if(!ray.done&&ray.wall)b.coverHits.push({point:ray.wall,life:.16});
      if(!ray.done&&!ray.wall&&(ray.style==='nova'||ray.style==='prism')){
        burst(b,{x:ray.x+ray.range*ray.c,y:ray.y+ray.range*ray.s},ray.style,ray);
      }
      finishRay(b,ray);return false;
    });
  }
  function turnToward(from,to,dt){
    const delta=Math.atan2(Math.sin(to-from),Math.cos(to-from));
    return from+Math.sign(delta)*Math.min(Math.abs(delta),7.5*dt);
  }
  function gunLine(b){
    const yaw=b.g.facing,c=Math.cos(yaw),s=Math.sin(yaw);
    const [f,r,h]=Surveyor.muzzle(b.g,b.kit),base=PlanetSurface.height(b.p.x,b.p.y);
    const origin=[b.p.x+f*c-r*s,b.p.y+f*s+r*c,base+h];
    const shoulder=[b.p.x,b.p.y,base+1.26];
    return {origin,barrelHit:GasDefense.coverEnd(shoulder,origin,b.cabin),f,c,s};
  }
  function sightPoint(b){
    if(!b.swarm||b.mode!=='combat'||b.kit.tool!==1)return null;
    const {origin,barrelHit,f,c,s}=gunLine(b);
    if(barrelHit!==origin)return null;
    const range=Math.min((b.kit.ranged==='scatter'?7:reach)-f,4.2+2.1*(b.swarm.aimFocus||0));
    const end=[origin[0]+range*c,origin[1]+range*s,origin[2]+range*Math.tan(b.kit.aimPitch)];
    const hit=GasDefense.coverEnd(origin,end,b.cabin);
    return {origin,end:hit,contact:hit!==end};
  }
  function weapons(b,input,dt,previousFacing){
    const s=b.swarm,p=b.p;
    s.melee=Math.max(0,s.melee-dt);
    const moving=input.forward||input.side;
    const heading=moving&&!input.holdAim?b.g.yaw+Math.atan2(input.side,input.forward):previousFacing;
    b.g.facing=s.sweep?s.sweep.yaw:turnToward(previousFacing,heading,dt);
    // Gun yaw is authoritative. Let the hips catch up as the pilot changes footing.
    const facing=b.g.facing,difference=a=>Math.atan2(Math.sin(a-facing),Math.cos(a-facing));
    const lateral=b.g.speed>.2?Math.sin(difference(b.g.walkYaw??Math.atan2(b.g.vy,b.g.vx))):0;
    const hips=b.g.footYaw??previousFacing;
    b.g.footYaw=facing+Math.max(-.95,Math.min(.95,difference(turnToward(hips,facing+.48*lateral,dt*3.7))));
    b.g.lookLead=Math.max(-.32,Math.min(.32,difference(heading)));
    if(b.kit.fx)b.kit.fx.yaw=b.g.facing;
    s.aimFocus=(s.aimFocus||0)+(Number(!!input.holdAim)-(s.aimFocus||0))*(1-Math.exp(-dt*9));
    if((input.melee||s.meleeMain&&input.fire)&&!s.melee&&!s.sweep){
      const id=BankEvents.secondary(b.kit);
      const duration=id==='moon'?.76:id==='gravity'?1.08:swingTime;
      s.meleeCycle=interval(b.kit,true);
      s.sweep={sample:b.practice&&BankPractice.attempt(b),id,duration,coil:b.kit.coil,x:p.x,y:p.y,yaw:b.g.facing,time:b.time,edge:2.03,hits:new Set(),kills:0};s.melee=s.meleeCycle;b.kit.tool=0;
      b.kit.fx={tool:0,life:duration,duration,variant:id,previous:!!b.practice?.previous,yaw:b.g.facing};b.onMelee?.(!!b.kit.coil,id);
    }
    if(s.sweep){
      const swing=s.sweep,age=b.time-swing.time;
      b.g.facing=b.kit.fx.yaw=swing.yaw;
      swing.x=p.x;swing.y=p.y;
      const u=age/swing.duration;
      if(swing.id!=='gravity'){
        const [f,r,h]=Surveyor.batonTip(b.g,b.kit),c=Math.cos(facing),v=Math.sin(facing);
        swing.trail??=[];
        swing.trail.push({x:p.x+f*c-r*v,y:p.y+f*v+r*c,z:PlanetSurface.height(p.x,p.y)+h,time:b.time});
        while(swing.trail.length>1&&swing.trail[0].time<b.time-.09)swing.trail.shift();
      }
      if(swing.id==='gravity'){
        if(u>=.56&&!swing.slammed){
          swing.slammed=true;
          const center={x:p.x+2.15*Math.cos(facing),y:p.y+2.15*Math.sin(facing)};
          if(linked(b,p,center))burst(b,center,'gravity',swing);
          else b.onGear?.('plateHit');
        }
      }else if(swing.id==='moon'){
        const back=u>=.46;
        if(back&&!swing.back){swing.back=true;swing.hits.clear();swing.connected=false;swing.edge=-1.49}
        const edge=FieldKit.batonPose(u,'moon')[0];
        if(u>=.15&&u<=.80){
          for(const e of b.enemies){
            const dx=e.x-p.x,dy=e.y-p.y;
            if(e.hp<=0||swing.hits.has(e)||Math.hypot(dx,dy)>3.45)continue;
            const a=Math.atan2(dy,dx)-facing,angle=Math.atan2(Math.sin(a),Math.cos(a));
            if(angle<Math.min(swing.edge,edge)-.22||angle>Math.max(swing.edge,edge)+.22||!linked(b,p,e))continue;
            swing.hits.add(e);
            contact(b,e,swing,a+facing);
            swing.kills+=strike(b,e,'sweep',a+facing);
          }
          swing.edge=edge;
        }
      }else if(age>=.30*swingTime&&age<.74*swingTime){
        const edge=FieldKit.batonPose(age/swingTime)[0];
        for(const e of b.enemies){
          if(e.hp<=0||swing.hits.has(e))continue;
          const dx=e.x-p.x,dy=e.y-p.y;
          if(Math.hypot(dx,dy)>(swing.coil?4.1:3.7))continue;
          const theta=Math.atan2(dy,dx)-swing.yaw,angle=Math.atan2(Math.sin(theta),Math.cos(theta));
          if(angle<edge-.28||angle>swing.edge+.28)continue;
          swing.hits.add(e);
          contact(b,e,swing,Math.atan2(dy,dx),null,swing.coil?3:1);
          swing.kills+=strike(b,e,'sweep',undefined,swing.coil?3:1);
        }
        swing.edge=edge;
      }
      const release=(swing.id==='moon'||swing.id==='gravity')?.94:.75;
      if(u<release)return;
      if(swing.coil&&b.time>=(s.resonanceAt||0)){
        s.resonanceAt=b.time+3.2;
        s.ring={sample:swing.sample,x:p.x,y:p.y,time:b.time,hits:swing.hits,kills:swing.kills,last:0};
        b.onGear?.('resonate');
      }else tally(b,swing.kills);
      s.sweep=null;
    }
    if(s.meleeMain)return;
    // A quick melee can finish its recovery until an actual shot interrupts it.
    if(b.kit.tool===0){
      if(b.kit.fx&&(!input.fire||b.reload>0||!FieldKit.availableShots(b.kit)))return;
      b.kit.tool=1;b.kit.fx=null;
    }
    if(b.reload>0)return;
    const yaw=b.g.facing;
    const scatter=b.kit.ranged==='scatter',gun=FieldKit.equipped(b.kit);
    const style=b.kit.ranged,ice=style==='prism',nova=style==='nova';
    const shotReach=scatter?7:reach;
    const c=Math.cos(yaw),v=Math.sin(yaw),z=PlanetSurface.height(p.x,p.y)+1.26;
    const endZ=PlanetSurface.height(p.x+shotReach*c,p.y+shotReach*v)+.42;
    b.kit.aimPitch=Math.atan2(endZ-z,shotReach);
    if(!input.fire||!FieldKit.spendShot(b.kit))return;
    const duration=scatter?.66:.235;
    const echo=scatter&&b.kit.echo;
    b.reload=b.cycle=interval(b.kit,false);b.g.facing=yaw;
    b.kit.fx={tool:1,variant:b.kit.ranged,duration,life:duration,yaw,pitch:b.kit.aimPitch,enhanced:gun.enhanced,recoil:gun.recoil||1.1};
    const {origin:muzzle,barrelHit:atBarrel,f}=gunLine(b);
    b.onPulse?.(b.kit.ranged,!!gun.enhanced);
    if(atBarrel!==muzzle){b.coverHits.push({point:atBarrel,life:.16});return}
    const slope=Math.tan(b.kit.aimPitch),range=shotReach-f;
    const offsets=ice?[-.255,0,.255]:scatter?[-1,-.5,0,.5,1].map(i=>i*gun.spread):[0];
    // The echo stays on the original line even if the pilot turns or swaps.
    if(echo)offsets.push(-.115,0,.115);
    const volley={sample:b.practice&&BankPractice.attempt(b),style:echo?'echo':gun.enhanced?'heavy':style,kills:0,remaining:offsets.length,scatter};
    const flashEnd=[muzzle[0]+c*1.2,muzzle[1]+v*1.2,muzzle[2]+slope*1.2];
    s.launch={style:volley.style,time:b.time,muzzle,scatter,dx:c,dy:v,tip:GasDefense.coverEnd(muzzle,flashEnd,b.cabin)};
    for(const [index,offset] of offsets.entries()){
      const angle=yaw+offset,dx=Math.cos(angle),dy=Math.sin(angle);
      const end=[muzzle[0]+range*dx,muzzle[1]+range*dy,muzzle[2]+range*slope];
      const wall=GasDefense.coverEnd(muzzle,end,b.cabin);
      s.bolts.push({style,speed:nova?13:ice?26:boltSpeed,echo,delay:index>=5?.25:0,after:index>=5,x:muzzle[0],y:muzzle[1],c:dx,s:dy,yaw:angle,z:muzzle[2],slope,near:-f-.12,
        range:Math.hypot(wall[0]-muzzle[0],wall[1]-muzzle[1]),wall:wall===end?null:wall,head:0,kills:0,pierced:new Set(),limit:scatter||ice||nova?1:gun.enhanced?7:5,power:nova?2:gun.enhanced?3:1,volley});
    }
  }
  function finish(b){
    const s=b.swarm,row=s.stats[s.wave];row.seconds=s.age;
    if(s.age<BankEvents.duration(s)||b.enemies.length)return;
    for(const ray of s.bolts)finishRay(b,ray);s.bolts=[];if(s.sweep)tally(b,s.sweep.kills);
    if(s.ring)tally(b,s.ring.kills);
    s.ring=null;s.fields=[];s.arcs=[];b.kit.fx=null;s.guardUntil=0;
    b.surges=[];b.focus=null;s.sweep=null;b.kit.tool=s.meleeMain?0:1;
    if(s.wave===3){b.mode='won';return}
    b.mode='intermission';b.wait=3;
    b.kit.durability=Math.min(100,b.kit.durability+14);
    // The starter kit can put spare power back into a depleted shield.
    if(s.leg===undefined&&s.search&&!s.reserve.length&&b.kit.shield<45)
      b.kit.shield=Math.min(45,b.kit.shield+20);
  }
  function next(b){const s=b.swarm;s.wave++;s.age=0;s.next=.1;s.pack=0;b.mode='combat'}
  function draw(ctx,b,pt,scale,tracer,project,visible,bloom){
    const s=b.swarm;
    function arc(x,y,r,start,end,height,color,width){
      ctx.beginPath();
      for(let i=0;i<=30;i++){const a=start+(end-start)*i/30,p=pt(x+Math.cos(a)*r,y+Math.sin(a)*r,height);if(p)i?ctx.lineTo(...p):ctx.moveTo(...p)}
      ctx.strokeStyle=color;ctx.lineWidth=width*scale;ctx.stroke();
    }
    for(const ray of s.bolts){
      if(ray.delay>0)continue;
      const point=d=>[ray.x+d*ray.c,ray.y+d*ray.s,ray.z+d*ray.slope];
      const a=point(Math.max(0,ray.head-(ray.style==='scatter'?1.08:ray.power>1?3.35:1.8))),p=point(ray.head);
      if(ray.style==='nova'){
        tracer(a,p,[[18,'#ab198f3e'],[7,'#e136c399'],[2,'#ffabf0']]);
        tracer(point(Math.max(0,ray.head-.22)),p,[[19,'#ed3dff69'],[11,'#f657dd']]);
      }else if(ray.style==='prism')tracer(a,p,[[10,'#3199ff52'],[3,'#58caff'],[1.3,'#ffffff']]);
      else if(ray.style==='scatter'&&!ray.echo)tracer(a,p,[[10,'#ff7d1e55'],[4,'#ffb535'],[1.8,'#fffbcc']]);
      else tracer(a,p,ray.after?[[12,'#ff707786'],[6,'#ff6047'],[2,'#ffffdb']]:ray.echo?[[7,'#ffaa3a88'],[3,'#ffec96']]:ray.power>1?[[10,'#b879ff88'],[5,'#bb92ff'],[2,'#fff7ff']]:[[7,'#46e7e388'],[3.3,'#94fff4'],[1.5,'#fffde8']]);
      if((ray.style==='prism'||ray.style==='nova')&&visible(p))BankFx.head(ctx,ray,project(p),project(a),scale,b.time,bloom);
    }
    for(const link of s.arcs){
      const u=(b.time-link.time)/.29;
      ctx.save();ctx.globalAlpha=1-u*u;
      ctx.beginPath();
      for(let j=0;j<=10;j++){
        const f=j/10,n=Math.sin(f*Math.PI)*Math.sin(j*13.8+Math.floor(u*6)*4)*.11;
        const p=pt(link.x+(link.tx-link.x)*f+(link.ty-link.y)*n,
          link.y+(link.ty-link.y)*f-(link.tx-link.x)*n,.58+.43*Math.sin(Math.PI*f)+n);
        if(p)j?ctx.lineTo(...p):ctx.moveTo(...p);
      }
      for(const [color,width] of [['#8533ff73',14],['#b486ff',5],['#fff4ff',2.1]]){
        ctx.strokeStyle=color;ctx.lineWidth=width*scale;ctx.stroke();
      }
      ctx.restore();
    }
    if(s.ring){
      const w=s.ring,u=Math.min(1,(b.time-w.time)/ringLife),r=ringReach*u;
      ctx.save();ctx.globalAlpha=Math.min(1,(1-u)*4);
      arc(w.x,w.y,r,0,Math.PI*2,.28,'#ff8e3980',15);
      arc(w.x,w.y,r,0,Math.PI*2,.28,'#fff4a2',3);
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6+u*.25;
        arc(w.x,w.y,r*.87,a,a+.28,.46,'#ffc15a',5);
      }
      ctx.restore();
    }
    if(s.burst&&b.time-s.burst.time<.46){
      const u=(b.time-s.burst.time)/.46;arc(s.burst.x,s.burst.y,.4+u*4.3,0,Math.PI*2,.35,'rgba(235,172,255,'+(1-u)+')',4);
    }
    if(s.combo&&b.time-s.combo.time<.82){
      const p=pt(b.p.x,b.p.y,2.55);
      if(p&&s.rupture&&b.time-s.rupture.start<1.48){
        p[0]=Math.min(ctx.canvas.width-74*scale,p[0]+151*scale);
        p[1]+=89*scale;
      }
      if(p){ctx.textAlign='center';ctx.font='bold '+Math.round(18*scale)+'px system-ui';ctx.lineWidth=3;
        const text=s.combo.n+' 연쇄 격파';ctx.strokeStyle='#202025';ctx.strokeText(text,...p);ctx.fillStyle='#ffe29e';ctx.fillText(text,...p)}
    }
  }
  return {phases,swingCycle,interval,start,animateFalls,advanceBolts,populate,minor,weapons,trample,finish,next,draw,sightPoint};
})();
