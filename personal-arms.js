// The simulation owns every damaging trajectory. Art reads the same world coordinates.
const PersonalArms=(()=>{
  const specs={
    rush:['플라즈마 쌍검','양손 기관권총','좌우 · 교차 · 회전 돌파','좌우 교대 연사',.78,.19,10],
    gun:['고주파 단검','전자기 레일건','찌르기 · 역수 · 급소','길게 눌렀다 놓기',.71,.65,17],
    bot:['변형 기계팔','드론 지휘 발사기','강타 · 견인 · 분쇄','표적 지정 · 교차 사격',.98,.91,11],
    matter:['결정 대낫','극저온 분사기','횡베기 · 되베기 · 회전','회전하며 연속 분사',1.04,.36,6.4],
    well:['중력 철퇴','특이점 발사기','횡타 · 회전 · 지면 분쇄','다시 눌러 고정',1.12,1.18,11],
    life:['생체 채찍','기생 포자 발사기','채찍 · 휘감기 · 포자 폭발','곡사 · 포자 지대',.9,.82,10],
    wall:['충격 방패','개틀링건','가격 · 밀치기 · 돌진','연사 가속 · 선회 감소',1.02,.24,11],
    time:['시간 분열검','시간차 차크람','사선 · 올려베기 · 연참','이동으로 회수 경로 조절',.82,1.26,9]
  };
  const {cos,sin,atan2,hypot,PI}=Math;
  const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y),pos=p=>({x:p.x,y:p.y});
  const towards=(p,a,r)=>({x:p.x+r*cos(a),y:p.y+r*sin(a)});
  const angle=(p,q)=>atan2(q.y-p.y,q.x-p.x);
  const visible=(b,p,q)=>BankSwarm.linked(b,p,q);
  const slot=(b,i)=>specs[b.swarm.crew.major][i];
  // Station upgrades are frozen at launch. Field crates still use personal.mods.
  const tuning={
    rush:[['arc',4],['spread',10]],gun:[['stab',.18],['pierce',1]],
    bot:[['hook',.35],['drone',3]],matter:[['reach',.16],['cone',2]],
    well:[['slam',.2],['well',.2]],life:[['reach',.25],['pod',.18]],
    wall:[['guard',.04],['spread',12]],time:[['echo',.25],['return',3]]
  };
  function tune(b,i){
    const id=b.swarm.crew.major,rank=b.stationWeapons?.[id]?.[i]||0;
    const [key,step]=tuning[id][i];
    return {rank,[key]:step*rank};
  }
  // Both pistols converge on the pilot's heading at the same point as the meshes.
  const crossAngle=g=>g.speed>2?-.096:-.067;
  // Relative carried mass, leverage about the grip, lateral load (+right).
  // Clip IDs select an existing base gait only. Combat still uses the kit slots.
  const load=(mass,lever,side,clip)=>({mass,lever,side,clip});
  const handling={
    rush:  [load(.24,.35,0),           load(.29,.18,.09)],
    gun:   [load(.11,.13,.84,'baton'),load(.73,.92,-.31,'lance')],
    bot:   [load(.68,.31,.26),        load(.57,.38,.18,'heavy')],
    matter:[load(.76,.98,-.53,'gravity'),load(.64,.62,-.26,'scatter')],
    well:  [load(.95,1,-.38,'gravity'),load(.82,.79,-.29,'nova')],
    life:  [load(.31,.44,.71,'baton'),load(.45,.51,-.16,'pulse')],
    wall:  [load(.87,.28,0),          load(1,.89,-.41,'scatter')],
    time:  [load(.37,.56,.72,'baton'),load(.21,.11,.76)]
  };
  function equip(b){
    b.swarm.personal={fx:[],shots:[],rpm:0,serial:0,mods:[0,0],hits:[0,0]};
    const k=b.kit;k.ranged='pulse';k.echo=k.coil=k.heavySelected=false;k.meleeId='gravity';
  }
  function clear(b){
    const w=b.swarm.personal;
    if(w)b.swarm.personal={fx:[],shots:[],coolUntil:w.coolUntil,serial:w.serial,mods:w.mods,hits:w.hits,rpm:0};
  }
  function clip(b,p,yaw,d){
    if(visible(b,p,towards(p,yaw,d)))return d;
    let l=0,h=d;
    for(let i=0;i<11;i++){
      const x=(l+h)*.5;
      if(visible(b,p,towards(p,yaw,x)))l=x;else h=x;
    }
    return l;
  }
  function move(b,p,yaw,d){
    const q=towards(p,yaw,d);
    if((p===b.p?GasDefense.escapeStep(q.x,q.y,b):PlanetSurface.walkable(q.x,q.y))&&visible(b,p,q))Object.assign(p,q);
  }
  const line=(p,z,e)=>{
    const dx=z.x-p.x,dy=z.y-p.y;
    const t=Math.max(0,Math.min(1,((e.x-p.x)*dx+(e.y-p.y)*dy)/(dx*dx+dy*dy||1)));
    return hypot(e.x-p.x-t*dx,e.y-p.y-t*dy);
  };
  function effect(b,kind,p,z,life,size=1,yaw=0){
    const v={kind,p:pos(p),z:pos(z),life,size,yaw,time:b.time};
    b.swarm.personal.fx.push(v);return v;
  }
  function nearest(b,yaw,r,width){
    const p=b.p,z=towards(p,yaw,r);
    return b.enemies.filter(e=>e.hp>0&&dist(e,p)<=r&&line(p,z,e)<width+(e.chief?.8:0)&&
      cos(angle(p,e)-yaw)>.2&&visible(b,p,e)).sort((a,c)=>dist(p,a)-dist(p,c))[0];
  }
  // Attack stop, finishing stop, load into the body, horizontal / vertical impulse.
  const inertia={
    rush:[.028,.054,.54,1.02,.81],gun:[.033,.045,.32,.7,.49],
    bot:[.057,.093,1.07,1.12,1.19],matter:[.043,.069,.78,.98,1.26],
    well:[.068,.104,1.17,1.21,1.34],life:[.018,.036,.26,.83,.73],
    wall:[.053,.079,.97,1.32,.48],time:[.03,.049,.5,.89,.94]
  };
  // Only attacks started during the current weapon turn can prime or cash in
  // a link. Returning discs and persistent clouds still deal ordinary damage.
  function beginTurn(w,melee){
    if(w.turnMelee!==melee){
      w.turnMelee=melee;
      w.turnId=(w.turnId||0)+1;
    }
    return w.turnId;
  }
  function linkReady(b,melee){
    const w=b.swarm.personal;
    return w.open?.melee!==melee&&w.open?.until>b.time&&
      !(w.lockout?.[melee?0:1]>b.time);
  }
  function nextLinkInput(b){
    const s=b.swarm,w=s.personal;
    if(!w.open||w.open.pressed||w.finish||w.coolUntil>b.time||w.readyUntil>b.time||!linkReady(b,!w.open.melee))return;
    if(!w.open.melee)return 'F';
    if(b.kit.ammo)return s.meleeMain?'R → Space':'Space';
  }
  const techniques={
    rush:['교차 돌파','도약 난사'],gun:['약점 관통','반동 이탈'],
    bot:['견인 강타','공중 요격'],matter:['쇄빙 수확','서리 감옥'],
    well:['중력 압착','궤도 구속'],life:['포자 흡수','감염 전이'],
    wall:['방패 돌파','제압 사격'],time:['궤적 도약','시차 절단']
  };
  const title=(b,m)=>techniques[b.swarm.crew.major][m?0:1];
  const balance=e=>e.chief?.final?4:2;
  // An attack can be guarded without being interruptible, and vice versa.
  // Once a dash, shock front or floor field is released it is autonomous.
  function interruptible(b,e){
    if(!b.swarm?.personal||e.dash>0||e.slam>0||e.floor||(e.flanks&&!e.flanks.intercept)||e.resistUntil>b.time)return false;
    return e.attack>0&&!(e.chief?.final&&(e.rush||e.returnWave));
  }
  function stagger(b,e,force,seconds){
    if(e.hp<=0||e.slam>0||e.dash>0||e.floor||(e.flanks&&!e.flanks.intercept)||e.resistUntil>b.time)return false;
    const winding=e.attack>0;
    if(winding&&!interruptible(b,e))return false;
    if(e.chief){
      e.strain=Math.min(balance(e),(e.strain||0)+force);
      if(!winding||e.strain<balance(e))return false;
      e.strain=0;e.resistUntil=b.time+(e.chief.final?7:4);
      e.recover=e.chief.final?1.08:1.48;
      e.rush=false;e.lanes=null;
      if(e.flanks?.intercept)e.flanks=null;
      e.dodgeStart=null;
    }else{
      if(!e.small)seconds*=.65;
      e.staggerEnd=b.time+seconds;
      e.staggerStart=b.time;
      if(!e.small)e.resistUntil=b.time+seconds+.65;
      if(e.type==='quartz'&&!e.small)e.recover=Math.max(e.recover,.66);
    }
    if(winding){
      e.attack=0;e.line=null;e.gather=0;e.mark=null;
      b.swarm.personal.interruptAt=b.time;
      effect(b,'break',e,e,.44,e.chief?2:1,e.yaw);
      b.onGear?.('plateHit');
    }
    e.wait=Math.max(e.wait,(e.recover||seconds)+(winding?.52:0),.4);
    return true;
  }
  // G has a short manual counter window inside its longer block. An auto
  // guard granted by a shield swing cannot create a chain of free counters.
  function parry(b,attacker){
    const w=b.swarm.personal;
    // A shield catch vents once per guard. Clear a step of space without
    // granting a free weapon link or cancelling a chief's attack.
    if(b.swarm.crew.major==='wall'&&w.ventGuard!==b.swarm.guardUntil){
      w.ventGuard=b.swarm.guardUntil;
      for(const e of b.enemies){
        if(e.small&&e.hp>0&&!e.fuse&&!e.suspended&&!e.throwMove&&dist(b.p,e)<2.25&&visible(b,b.p,e))
          control(b,e,angle(b.p,e),1.65,.16,1,.44);
      }
      effect(b,'deflect',b.p,b.p,.36,1,b.g.facing);
    }
    if(!(w.parryUntil>=b.time))return;
    delete w.parryUntil;
    w.counterUntil=b.time+1.25;
    if(attacker?.hp>0&&!attacker.chief)stagger(b,attacker,1,.67);
    if(b.swarm.crew.major!=='wall')effect(b,'deflect',b.p,b.p,.36,1,b.g.facing);
  }
  function propel(b,e,dir,len,lift=0){
    if(e.chief||e.dash>0)return;
    const size=e.small?1:.52;
    const d=clip(b,e,dir,len*size);
    delete e.shove;delete e.repulse;
    e.throwMove={from:pos(e),dir,d,lift:lift*size,start:b.time,travel:.18+.055*d,
      wall:d<len*size-.025,ram:len>=2.5};
  }
  function carry(b,e){
    const push=e.throwMove;
    if(!push)return;
    const {from,dir,d,lift,start,travel}=push;
    const u=Math.min(1,(b.time-start)/travel),r=d*(1-(1-u)**2);
    const prev=pos(e);
    let blocked=false;
    // Substeps keep a fast shield bash from jumping a low wall.
    const step=Math.max(0,r-(push.r||0));
    for(let rest=step;rest>0;rest-=.18){
      const q=towards(e,dir,Math.min(rest,.18));
      if(!GasDefense.escapeStep(q.x,q.y,b)||!visible(b,e,q)){blocked=true;break}
      Object.assign(e,q);
    }
    push.r=r;
    e.throwZ=4*lift*u*(1-u);
    if(push.ram&&!push.collided&&r>.24){
      const other=b.enemies.find(o=>o!==e&&o.hp>0&&!o.chief&&!o.throwMove&&
        !o.dash&&!(o.staggerEnd>b.time)&&line(prev,e,o)<.96&&
        cos(angle(from,o)-dir)>.6&&visible(b,e,o));
      if(other&&stagger(b,other,1,.66)){
        push.collided=true;
        propel(b,other,dir,1.28,.39);
        effect(b,'crash',other,other,.31,1,dir);
        b.onGear?.('crush');
      }
    }
    if(blocked||u>=1){
      delete e.throwMove;e.throwZ=0;
      if(push.ram&&(blocked||push.wall)){
        effect(b,'crash',e,e,.34,1.26,dir);
        if(e.hp>0)BankSwarm.skillHit(b,from,e,1,true);
        b.onGear?.('crush');
      }
    }
  }
  function control(b,e,dir,d,lift,force,seconds){
    if(stagger(b,e,force,seconds)&&(d||lift))propel(b,e,dir,d,lift);
  }
  // Resolve the linked hit before base damage. Most pack members have just
  // one HP, so an impulse must travel with the falling body after the kill.
  function prepareLink(b,a,e,m){
    const w=b.swarm.personal,id=b.swarm.crew.major;
    if(!a.turnId||a.turnId!==w.turnId||a.returning||b.practice)return;
    const counter=m&&a.counter&&!a.counterSpent;
    if(!counter&&!linkReady(b,m))return;
    if(e.slam||e.floor||e.dash>0||e.attack&&!interruptible(b,e))return;
    const dir=a.yaw;
    const force=counter?3:m?2:1;
    const plated=!e.small&&e.type==='quartz'&&!e.recover;
    if(e.chief||plated){
      if(!counter&&w.open.pressed)return;
      if(w.open)w.open.pressed=true;
      stagger(b,e,force,.65);
      if(e.type==='quartz'&&!e.recover&&(!e.chief||e.attack)){
        if(counter)a.counterSpent=true;
        return;
      }
    }
    if(counter)a.counterSpent=true;
    const focus=pos(e),mark=w.open;
    const name=counter?'반격 · '+title(b,true):title(b,m);
    const v=effect(b,'tech',b.p,focus,.48,1,dir);
    Object.assign(v,{id,m,counter,arms:[]});
    const targets=[];
    const point=(o,angle,d,lift=0,hold=.61)=>{
      if(o===e&&plated&&!e.chief)propel(b,o,angle,d,lift);
      else if(o!==e||!o.chief)control(b,o,angle,d,lift,force,counter?hold+.22:hold);
      v.arms.push(pos(o));
    };
    const nearby=b.enemies.filter(o=>o.hp>0&&o!==e&&dist(o,e)<4.15&&visible(b,e,o));
    const arc=nearby.filter(o=>!o.chief&&cos(angle(b.p,o)-dir)>.38&&dist(b.p,o)<5.25);
    const pull=(o,to,min)=>point(o,angle(o,to),Math.max(0,dist(o,to)-min),.14);
    if(m){
      if(id==='wall'){
        for(const o of [e,...arc])point(o,dir+.35*sin(angle(b.p,o)-dir),counter?6.3:5.4,.58,.86);
      }else if(id==='rush'){
        for(const o of [e,...arc])point(o,dir+.91*(sin(angle(b.p,o)-dir)>0?1:-1),2.8,.39);
      }else if(id==='gun'){
        point(e,dir,1.24,.18,.94);
        if(counter||mark?.key===e.weaponKey)a.weakSpot=true;
      }else if(id==='bot'||id==='life'){
        pull(e,b.p,1.36);
        if(id==='life'&&e.infectedUntil>b.time){
          v.healed=FieldCrew.heal(b,4);
          e.infectedUntil=0;
        }
      }else if(id==='matter'){
        for(const o of [e,...nearby])if(o===e||o.frostUntil>b.time){
          point(o,angle(b.p,o),2.5,.42);
          if(o.frostUntil>b.time)targets.push(o);
        }
      }else if(id==='well'){
        for(const o of [e,...nearby]){
          if(!o.chief)point(o,angle(o,focus),dist(o,focus)*.87,.63,.93);
          if(dist(o,focus)<2.5)targets.push(o);
        }
      }else if(id==='time'){
        point(e,dir,1.15,.28);
        w.afterCut={p:pos(b.p),z:focus,at:b.time+.26};
      }
    }else{
      const side=dir+PI/2;
      const left=towards(e,side,clip(b,e,side,3.15)),right=towards(e,side+PI,clip(b,e,side+PI,3.15));
      if(id==='gun'||id==='rush'){
        const leap=id==='rush';
        w.retreat={dir:dir+PI,start:b.time,len:leap?1.18:2.5,r:0};
        if(leap){
          if(!(b.g.jump>.01))b.g.vz=2.22;
          w.volley={dir,at:b.time+.058,left:2};
        }
        effect(b,'crosscut',left,right,.39,1.25,side).center=focus;
        for(const o of [e,...nearby])if(line(left,right,o)<=1.25){
          point(o,angle(b.p,o),leap?3.75:1,.43);
          targets.push(o);
        }
      }else if(id==='bot'){
        point(e,dir,.44,1.47,.84);
        w.salvo={at:b.time+.16,key:e.weaponKey,p:focus,yaw:dir};
      }else if(id==='wall'){
        for(const o of [e,...nearby])if(cos(angle(b.p,o)-dir)>.79){
          point(o,dir,2.9,.27,.72);targets.push(o);
        }
        w.rpm=1;
      }else if(id==='time'){
        point(e,dir,.25);
        w.afterCut={p:pos(a.p),z:focus,at:b.time+.29};
      }else if(id==='well'){
        for(const o of [e,...nearby])pull(o,focus,.18);
        w.trap={p:focus,until:b.time+1.1};
      }else if(id==='matter'){
        for(const o of [e,...nearby]){
          o.frostUntil=b.time+2.2;
          point(o,dir,0,0,1.12);
        }
      }else if(id==='life'){
        for(const o of [e,...nearby]){
          o.infectedUntil=b.time+4;
          o.frostUntil=Math.max(o.frostUntil||0,b.time+1.65);
        }
        point(e,dir,0);
      }
    }
    a.tech={name,counter,targets,focus};
    (w.lockout??=[0,0])[m?0:1]=b.time+5;
  }
  function linkHit(b,a,e,melee,api){
    const w=b.swarm.personal;
    if(!a.turnId||a.turnId!==w.turnId||a.returning)return;
    w.open={melee,until:b.time+2.4,key:e.weaponKey,p:pos(e)};
    if(!melee&&b.swarm.crew.major==='life')e.infectedUntil=b.time+4;
    if(!a.tech)return;
    const {name,counter,targets,focus}=a.tech;
    delete a.tech;
    const cells=melee?Math.max(0,Math.min(2,b.supply.capacity-b.kit.ammo)):0;
    if(melee){
      b.kit.ammo+=cells;
      effect(b,'reclaim',e,b.p,.43,1,a.yaw);
    }
    let count=1;
    for(const other of targets){
      if(other.hp<=0||api.armored(other)||!visible(b,focus,other))continue;
      const dir=other===e?a.yaw:angle(focus,other);
      api.contact(b,other,{style:'special'},dir,null,1);
      a.kills+=api.strike(b,other,'chain',dir,1,'special',true);
      if(other!==e)count++;
    }
    w.lastLink={kind:melee?'reclaim':'crosscut',time:b.time,name,counter,cells,targets:count};
    armFinish(b,w.lastLink);
  }
  // Q belongs to the two weapons, not to the officer's skill/ultimate timers.
  // Keep only serializable coordinates and stable enemy ids in this state.
  const finishes={
    rush:['섬광 난무',1.18],gun:['처형 사격',1.21],bot:['강철 폭격',1.32],
    matter:['절대영도',1.23],well:['중력 붕괴',1.44],life:['생체 침식',1.33],
    wall:['철벽 진군',1.43],time:['시간 단절',1.27]
  };
  const finishName=b=>finishes[b.swarm.crew.major][0];
  function armFinish(b,link){
    const w=b.swarm.personal,t=b.time;
    if(link.counter||w.finish||w.coolUntil>t||w.readyUntil>t||b.mode!=='combat')return;
    w.readyUntil=t+4;
    b.onCue?.('linkReady');
  }
  // Input, HUD and suit lighting share the same availability window.
  function finishReady(b){
    const s=b?.swarm,w=s?.personal,a=s?.crew?.arts;
    return !!w&&b.mode==='combat'&&!b.practice&&!w.finish&&w.readyUntil>b.time&&
      !(w.coolUntil>b.time)&&!a?.ult&&!a?.motion&&!a?.returning&&!a?.step&&!(a?.snapUntil>b.time)&&s.crew.active?.id!=='rush';
  }
  function castFinish(b){
    if(!finishReady(b))return false;
    const s=b.swarm,w=s.personal,t=b.time,id=s.crew.major;
    if(s.sweep)BankSwarm.tally(b,s.sweep.kills);
    cancel(b);
    const remaining=w.readyUntil-t;
    w.readyUntil=0;w.coolUntil=t+8;w.open=null;
    w.charge=w.rpm=0;delete w.throwStart;delete w.volley;delete w.retreat;
    w.turnId=(w.turnId||0)+1;
    const yaw=b.g.facing,from=pos(b.p),level=Math.min(4,w.mods[0]+w.mods[1]);
    const targets=b.enemies.filter(e=>e.hp>0&&dist(from,e)<13&&visible(b,from,e));
    const aim=targets.filter(e=>cos(angle(from,e)-yaw)>.62)
      .sort((a,c)=>dist(from,a)-dist(from,c))[0];
    // Range assistance may shorten the cast, never slew the pilot sideways.
    const range=Math.min(7.4,aim?dist(from,aim):4.6);
    const focus=towards(from,yaw,clip(b,from,yaw,range));
    const f=w.finish={id,start:t,remaining,yaw,from,focus,level,len:finishes[id][1],next:0,
      hits:0,kills:0,bonus:0,healed:0,tagged:[],seen:[],traveled:0};
    b.kit.fx=null;
    b.onCue?.('link-'+id);
    return true;
  }
  function updateFinish(b,dt,api){
    const s=b.swarm,w=s.personal,k=b.kit,f=w.finish;
    const {id,start,from,yaw,focus,level}=f,t=b.time-start;
    const reach=1+.05*level;
    const alive=(p,r)=>b.enemies.filter(e=>e.hp>0&&dist(p,e)<=r&&visible(b,p,e));
    const key=e=>e.weaponKey??=++w.serial;
    const front=e=>cos(angle(from,e)-yaw);
    const visual=(type,p,z,life=.4,size=1,dir=yaw,extra={})=>
      Object.assign(effect(b,'finish',p,z,life,size,dir),{type,id},extra);
    function swing(stage,duration,turn=false){
      k.tool=0;
      k.fx={stroke:id,stage,turn,retimed:true,variant:'gravity',tool:0,duration,life:duration,yaw};
      b.onMelee?.({id,stage,last:stage===2,turn,wind:duration*beats[id][2][0]},'personal');
    }
    function fire(dir){
      k.tool=1;
      k.fx={tool:1,pattern:id,variant:'pulse',yaw:b.g.facing,pitch:-.08,duration:.24,life:.24};
      w.side=-(w.side||1);w.lastShot=b.time;
      if(id==='wall'||id==='rush')steerBarrel(w,b.time,w.side,dir-b.g.facing);
      (w.firedAt??={})[w.side]=b.time;
      w.kicks=[...(w.kicks||[]).filter(a=>b.time-a<.68),b.time];
      b.onPulse?.('personal',{id,side:w.side,fallback:'pulse',boost:true});
    }
    function impact(p,heavy=false){
      const dir=angle(b.p,p);
      s.hitCue={time:b.time,dx:cos(dir),dy:sin(dir),strength:heavy?1.48:.88};
      b.onCue?.('finish-'+id,Math.max(-.68,Math.min(.68,(p.x-b.p.x)*.1)));
      if(k.fx?.tool===0)k.fx.brace={age:0,time:b.time,seconds:heavy?.069:.037,power:heavy?1.4:.83};
    }
    function deal(e,origin,power,dir,knock=0,melee=false){
      if(e.hp<=0||!visible(b,origin,e))return;
      const before=e.hp;
      if(!f.seen.includes(key(e))){
        f.seen.push(key(e));
        if(e.chief||!e.small||knock)control(b,e,dir,knock,.39,2,.58);
      }
      // Repeated slices and pellets do not erase a boss phase.
      if(e.chief){
        if((f.bossHits||0)>=2)return;
        f.bossHits=(f.bossHits||0)+1;
      }
      const n=power+Number(level>=2);
      api.contact(b,e,{style:'special',personalWeapon:id,personalMelee:melee},dir,null,n);
      f.kills+=api.strike(b,e,'chain',dir,n,'special',true);
      if(before===e.hp)return;
      if(!f.hits++){
        const a=CrewArts.data(b);
        f.bonus=Math.min(100-a.meter,5+level);
        a.meter+=f.bonus;
      }
      visual('break',e,e,.31,melee?1.16:.84,dir);
      return true;
    }
    function dash(distance){
      const delta=distance-f.traveled;
      for(let left=delta;left>.0001;left-=.13){
        const q=towards(b.p,yaw,Math.min(.13,left));
        if(!GasDefense.escapeStep(q.x,q.y,b)||!visible(b,b.p,q))break;
        Object.assign(b.p,q);
      }
      f.traveled=distance;
    }
    function ray(p,dir,r,width,kind,n){
      const {origin,barrelHit}=api.gunLine(b);
      if(barrelHit!==origin){b.coverHits.push({point:barrelHit,life:.16});return}
      const muzzle={x:origin[0],y:origin[1]};
      const start=towards(muzzle,dir,-dist(p,muzzle));
      const end=towards(muzzle,dir,clip(b,muzzle,dir,Math.max(0,r-dist(p,muzzle))));
      visual(kind,muzzle,end,.31,width,dir,{height:origin[2]-PlanetSurface.height(muzzle.x,muzzle.y)});
      for(const e of alive(p,r+.1))if(line(start,end,e)<=width&&cos(angle(p,e)-dir)>0)
        deal(e,p,n,dir,kind==='rail'?2.1:1.1);
    }
    function cut(p,r,dir,spread=PI){
      visual('crescent',p,p,.39,r,dir,{spread});
      for(const e of alive(p,r))if(cos(angle(p,e)-dir)>=cos(spread))
        deal(e,p,2,angle(p,e),3,true);
    }
    function hold(e,until,lift){
      if(e.chief||e.dash>0||e.slam||api.armored(e))return;
      if(!f.tagged.includes(key(e))){
        if(!stagger(b,e,1,until-t))return;
        f.tagged.push(key(e));delete e.throwMove;delete e.repulse;
      }
      if(lift)e.throwZ=lift;
    }
    function atMark(e){return f.tagged.includes(key(e))}
    if(k.fx?.brace)k.fx.brace.age=b.time-k.fx.brace.time;
    // Steps must be listed in time order. Drain all crossed deadlines at low FPS.
    const step=(at,fn)=>{if(t>=at&&f.next<=at){f.next=at+.000001;fn()}};
    if(id==='rush'){
      step(0,()=>{swing(2,.48);visual('drive',from,from,.86,1,yaw)});
      const prev=pos(b.p);
      dash(reach*(3.4*easeStep((t-.07)/.25)+3.45*easeStep((t-.43)/.29)));
      if(dist(prev,b.p)>.001){
        FieldCrew.breach(b,f);
        visual('wake',prev,b.p,.23,.85,yaw);
        for(const e of alive(b.p,1.95))if(!f.seen.includes(key(e)))deal(e,b.p,1,yaw,2.9,true);
      }
      step(.14,()=>{cut(b.p,3.15*reach,yaw,1.63);impact(b.p)});
      step(.39,()=>swing(3,.55,true));
      step(.68,()=>{cut(b.p,3.45*reach,yaw);impact(b.p,true)});
      for(let i=0;i<4;i++)step(.82+i*.073,()=>{
        const dir=yaw+[.46,-.46,.14,-.14][i];
        fire(dir);ray(b.p,dir,9,.69,'burst',1);
      });
    }else if(id==='gun'){
      step(0,()=>{
        k.tool=1;w.railLoad=1;
        const list=alive(from,16*reach).filter(e=>front(e)>.27)
          .sort((a,c)=>front(c)-front(a)).slice(0,4);
        f.locks=list.map(e=>({key:key(e),...pos(e)}));
        for(const q of f.locks)visual('lock',q,q,.46,1,yaw,{key:q.key});
      });
      for(let i=0;i<4;i++)step(.31+i*.223,()=>{
        const list=alive(from,16*reach).filter(e=>front(e)>.24);
        const target=list.find(e=>e.weaponKey===f.locks[i]?.key)||list[0];
        const dir=target?angle(from,target):yaw+[0,-.2,.2,0][i];
        b.g.facing=f.aim=dir;fire(dir);ray(b.p,dir,17*reach,.67,'rail',3);impact(target||focus,i===3);
      });
    }else if(id==='bot'){
      step(0,()=>{swing(1,.77);visual('hook',b.p,focus,.58,1,yaw)});
      const r=4.3*reach;
      if(t>.18&&t<.67)for(const e of alive(focus,r)){
        hold(e,1.1,1.92*easeStep((t-.18)/.42));
        if(atMark(e))move(b,e,angle(e,focus),Math.min(dt*5,dist(e,focus)));
      }
      for(let i=0;i<4;i++)step(.57+i*.158,()=>{
        const q=alive(focus,r).find(atMark)||alive(focus,r)[0]||focus;
        const start=towards(focus,yaw+i*1.57,clip(b,focus,yaw+i*1.57,3.25));
        fire(yaw);visual('bomb',start,q,.33,1.7,yaw,{h:q.throwZ||0});
        for(const e of alive(q,1.74*reach))deal(e,q,2,angle(q,e),1.27);
        impact(q,i===3);
      });
      if(t>.69)for(const e of b.enemies)if(atMark(e)&&!e.throwMove)e.throwZ=1.92*(1-easeStep((t-.69)/.45));
    }else if(id==='matter'){
      const r=6.25*reach;
      step(0,()=>{k.tool=1;visual('frostfront',from,from,.72,r,yaw);fire(yaw)});
      if(t<.64)for(const e of alive(from,r*easeStep(t/.47))){
        hold(e,1.22,0);
        if(atMark(e)&&!f.ice?.includes(key(e))){
          (f.ice??=[]).push(key(e));visual('ice',e,e,.85-t,1,yaw);
        }
      }
      step(.31,()=>swing(2,.77,true));
      step(.78,()=>{
        visual('crescent',from,from,.43,r,yaw,{spread:PI});
        for(const e of alive(from,r)){
          visual('shards',e,e,.45,1,angle(from,e));
          deal(e,from,atMark(e)?3:1,angle(from,e),2.65,true);
        }
        impact(from,true);
      });
    }else if(id==='well'){
      const r=6.2*reach;
      step(0,()=>{fire(yaw);visual('gravity',focus,focus,1.03,r,yaw)});
      step(.23,()=>swing(2,1.16));
      if(t<.84){
        for(const e of alive(focus,r)){
          hold(e,1.07,2.03*easeStep(t/.45)*(1-easeStep((t-.66)/.18)));
          if(atMark(e))move(b,e,angle(e,focus),Math.min(dt*9,dist(e,focus)*.28));
        }
      }
      step(.84,()=>{
        visual('collapse',focus,focus,.59,r*.79,yaw);
        for(const e of alive(focus,r*.79)){
          e.throwZ=0;deal(e,focus,4,angle(focus,e),3.52,true);
        }
        impact(focus,true);
      });
    }else if(id==='life'){
      step(0,()=>{swing(2,1.06);f.nodes=[focus];visual('vine',b.p,focus,.68,1,yaw)});
      for(let i=0;i<4;i++)step(.12+.135*i,()=>{
        const seeds=f.nodes.slice();
        for(const p of seeds)for(const e of alive(p,3.88*reach)){
          if(atMark(e)||f.tagged.length>=12+level||dist(from,e)>11)continue;
          f.tagged.push(key(e));f.nodes.push(pos(e));
          e.infectedUntil=b.time+4;e.frostUntil=b.time+.68;
          visual('vine',p,e,.8-t,1,angle(p,e));
        }
      });
      step(.78,()=>{
        for(const e of b.enemies)if(e.hp>0&&atMark(e)){
          visual('spores',e,b.p,.52,1,angle(e,b.p));
          deal(e,e,2,angle(b.p,e),1.15,true);
        }
        // This one-off siphon pays for marked targets even in close contact.
        // The ordinary whip and passive regeneration still require a safe gap.
        f.healed=Math.min(100-k.shield,5+level,f.hits);
        k.shield+=f.healed;
        impact(focus,true);
      });
    }else if(id==='wall'){
      step(0,()=>{swing(2,.85);visual('shield',from,from,1.08,1,yaw)});
      step(.1,()=>{s.guardUntil=Math.max(s.guardUntil||0,start+1.08)});
      const prev=pos(b.p);
      dash(6.55*reach*easeStep((t-.12)/.92));
      if(t>=.1&&t<1.08){
        if(dist(prev,b.p)>.001)visual('wake',prev,b.p,.24,1.6,yaw);
        for(const e of alive(b.p,2.85*reach))if(cos(angle(b.p,e)-yaw)>.18&&!f.seen.includes(key(e))){
          deal(e,b.p,2,yaw,5.3,true);impact(e,true);
        }
      }
      for(let i=0;i<9;i++)step(.54+i*.087,()=>{
        const dir=yaw+.35*sin(i*2.27);
        w.rpm=1;fire(dir);ray(b.p,dir,10,.7,'burst',1);
      });
    }else if(id==='time'){
      f.clockRadius??=4.6*reach;
      step(0,()=>{
        swing(2,1.06);visual('clock',focus,focus,1.18,f.clockRadius,yaw);
        f.ghosts=[-1,1].map(sign=>{
          const dir=yaw+sign*PI/2;
          const p=towards(focus,dir,clip(b,focus,dir,2.51));
          return {...p,yaw:angle(p,focus)};
        });
      });
      if(t<.92)for(const e of alive(focus,f.clockRadius))if(!e.chief&&!e.dash)e.frostUntil=Math.max(e.frostUntil||0,b.time+.4);
      step(.35,()=>{cut(b.p,4.25*reach,yaw,1.9);impact(b.p)});
      for(let i=0;i<2;i++)step(.58+i*.23,()=>{
        const q=f.ghosts[i];
        cut(q,4.15*reach,q.yaw,1.5);impact(q,true);
      });
    }
    if(t>=f.len){
      w.result={name:finishName(b),time:b.time,hits:f.hits,kills:f.kills,bonus:f.bonus,healed:f.healed};
      api.tally(b,f.kills);
      for(const e of b.enemies)if(atMark(e)&&!e.throwMove)e.throwZ=0;
      delete w.finish;k.fx=null;k.tool=s.meleeMain?0:1;
    }
    api.step?.();
  }
  function steerBarrel(w,time,side,offset){
    (w.barrels??={})[side]={time,offset};
  }
  function followThrough(b,dt,api){
    const w=b.swarm.personal,t=b.time;
    for(const e of b.enemies)if(e.hp>0&&e.throwMove)carry(b,e);
    if(w.retreat){
      const v=w.retreat,u=Math.min(1,(t-v.start)/.29),r=v.len*easeStep(u);
      move(b,b.p,v.dir,r-v.r);v.r=r;
      if(u===1)delete w.retreat;
    }
    if(w.volley&&t>=w.volley.at){
      const v=w.volley;
      if(b.kit.tool!==1||w.winding!=null)delete w.volley;
      else{
        const side=v.left===2?-1:1,dir=b.g.facing+side*.22;
        w.side=side;
        steerBarrel(w,t,side,side*.22);
        const hand=api.gunLine(b),p={x:hand.origin[0],y:hand.origin[1]};
        if(hand.origin===hand.barrelHit&&visible(b,b.p,p)){
          const len=clip(b,p,dir,8);
          const height=hand.origin[2]-PlanetSurface.height(p.x,p.y)+(b.g.jump||0);
          w.shots.push({kind:'rush',time:t,p,z:towards(p,dir,len),q:pos(p),yaw:dir,source:pos(b.p),
            speed:36,len,radius:.76,height,power:1,kills:0,limit:2,style:'pulse'});
          effect(b,'flare',p,towards(p,dir,.78),.1,1).height=height;
          b.onPulse?.('personal',{id:'rush',side,fallback:'pulse'});
          (w.firedAt??={})[side]=t;
        }
        v.at=t+.07;
        if(!--v.left)delete w.volley;
      }
    }
    if(w.trap){
      const {p,until}=w.trap;
      if(t>until)delete w.trap;
      else for(const e of b.enemies)if(e.hp>0&&!e.chief&&!e.attack&&!e.dash&&!e.throwMove&&
        dist(p,e)<3.6&&visible(b,p,e))move(b,e,angle(e,p),Math.min(dt*6,dist(e,p)));
    }
    if(w.afterCut&&t>=w.afterCut.at){
      const {p,z}=w.afterCut;delete w.afterCut;
      const dir=angle(p,z);
      effect(b,'echoEdge',p,z,.34,1,dir);
      let n=0;
      for(const e of b.enemies)if(e.hp>0&&line(p,z,e)<=1.38&&visible(b,p,e)){
        api.contact(b,e,{style:'special'},dir,null,1);
        n+=api.strike(b,e,'chain',dir,1,'special',true);
      }
      api.tally(b,n);b.onGear?.('echo');
    }
    if(w.salvo&&t>=w.salvo.at){
      const {p,key,yaw}=w.salvo;delete w.salvo;
      const local=b.enemies.filter(e=>e.hp>0&&dist(e,p)<4.5&&visible(b,p,e)&&visible(b,b.p,e));
      const target=local.find(e=>e.weaponKey===key)||local[0];
      if(target){
        let n=0;
        for(const side of [-1,1]){
          const dir=yaw+side*1.54;
          const from=towards(p,dir,clip(b,p,dir,2.6));
          if(!visible(b,from,target))continue;
          effect(b,'intercept',from,target,.24,1,dir).h=target.throwZ||0;
          if(target.hp<=0)continue;
          api.contact(b,target,{style:'special'},dir,null,1);
          n+=api.strike(b,target,'chain',angle(from,target),1,'special',true);
        }
        api.tally(b,n);
      }
    }
  }
  // One victim per pass. Use stable IDs so a returning blade can survive a save/load.
  function hit(b,a,e,power,yaw,api){
    const s=b.swarm,w=s.personal,m=!!a.hits||a.cord||a.kind==='echo';
    if(e.hp<=0)return;
    e.weaponKey??=++w.serial;
    const seen=a.seen??=[];
    if(seen.includes(e.weaponKey))return;
    seen.push(e.weaponKey);
    // Closed cores filter twin shots on Hunter and the Broker final guardian.
    // Keep both trajectories live for the rest of the pack and exposed cores.
    const dronePair=a.kind==='drone'&&e.chief&&s.crew.major==='bot'&&
      (b.slo?.difficulty==='hard'||b.slo?.difficulty==='normal'&&e.chief.final);
    if(dronePair&&!(e.recover>0)&&e.lastDroneVolley===a.time){
      api.contact(b,e,a,yaw,null,0,true);
      return;
    }
    const hp=e.hp,entry=m?null:[e.x,e.y,PlanetSurface.height(e.x,e.y)+.7];
    // The tether, blade echoes and ranged projectiles have no swing handle.
    prepareLink(b,a,e,m);
    if(a.weakSpot){power+=2;delete a.weakSpot}
    a.personalWeapon=s.crew.major;
    a.personalMelee=m;
    api.contact(b,e,a,yaw,entry,power);
    if(!api.armored(e))CrewArts.imprint(b,a,e,yaw,m,m?pos(e):null);
    if(a.hits)a.hits.add(e);
    if(m&&e.small){
      const [stop,finish,,travel,lift]=inertia[s.crew.major];
      e.impulse={stage:a.stage,weapon:s.crew.major,finisher:!!a.last,
        stop:a.last?finish:stop,travel,lift,
        heavy:a.stroke==='wall'||a.stroke==='well'||a.stroke==='bot'};
    }
    a.kills+=api.strike(b,e,m?'sweep':'beam',yaw,power,m?'personal':'pulse');
    if(a.hits)api.modHit(b,a,e);
    if(a.cord&&!a.proc){
      const swing={id:'gravity',hits:new Set([e])};
      api.modHit(b,swing,e);
      a.proc=!!swing.proc;
    }
    if(e.hp<hp){
      if(dronePair)e.lastDroneVolley=a.time;
      w.hits[m?0:1]++;
      if(s.crew.major==='time'&&(a.hits||a.kind==='disc'))FieldCrew.syncBlade(b,e);
      if((b.slo||s.leg>0)&&s.crew.major==='time'&&(a.kind==='echo'||a.kind==='disc'&&a.returning)){
        // Ordinary echoes return less shield than a timed blade release.
        FieldCrew.refraction(b,2);
      }
      // A multi-host spore pod can restore a little shield after Nari
      // breaks contact. Count actual damage, not objects inside the cloud.
      // A lethal pod hit still leaves a viable spore after the host disappears.
      if(a.kind==='pod'&&b.slo?.difficulty==='hard'&&s.chief&&s.crew.major==='life')s.crew.sporeUntil=b.time+5;
      if(a.kind==='pod'&&(a.hosts=(a.hosts||0)+1)===2&&!(w.transferUntil>b.time)){
        const healed=FieldCrew.heal(b,3);
        if(healed){
          w.transferUntil=b.time+5;
          effect(b,'reclaim',e,b.p,.43,1,a.yaw);
        }
      }
      linkHit(b,a,e,m,api);
      if(!m){
        const size={rush:.56,gun:1.38,bot:.75,matter:.74,well:1.23,life:.93,wall:.87,time:1.07}[s.crew.major];
        const v=effect(b,'strikeJet',e,e,.17+.093*size,size,yaw);
        Object.assign(v,{height:e.small?.51:e.chief?1.28:.83,seed:e.weaponKey,liquid:e.type==='brine'});
      }
      if(m){
        const heavy=a.last||a.stroke==='well'||a.stroke==='wall'||a.stroke==='bot';
        // Pause the local attack clock once per blow. Neither the victim list
        // nor the number of targets may change the length of the stop.
        const first=!a.felt;
        a.felt=true;
        if(first&&a.beat&&a===s.sweep&&b.kit.fx?.tool===0){
          const [stop,finish,weight]=inertia[a.stroke];
          a.stop=a.last?finish:stop;
          b.kit.fx.brace={time:b.time,seconds:a.stop,power:weight*(a.last?1.24:1)};
        }
        const v=effect(b,'impact',e,e,heavy?.39:.285,first?(heavy?1.35:1):.78,yaw);
        Object.assign(v,{height:e.small?(e.type==='quartz'?.49:.35):e.chief?1.25:.78,
          sign:a.stage%2?-1:1,seed:e.weaponKey,first,last:a.last,liquid:e.type==='brine',stage:a.stage});
      }
    }
    return true;
  }
  // World-space samples also carry the local terrain offset. A broad blade
  // sweeps a sheet, a moving hinge or a whip sweeps a much narrower wake.
  function trace(b,a,t,times){
    const {g,kit,p,time}=b,w=b.swarm.personal,id=a.stroke,y=kit.fx?.yaw??a.yaw;
    const ground=PlanetSurface.height(p.x,p.y)+(g.jump||0)+(g.deckLift||0);
    let mount;
    for(let i=0;i<times.length;i++){
      const phase=t-times[i];
      if(phase<-(a.turn?.32:.204)||phase>.208)continue;
      mount??=Surveyor.mount(g,kit);
      const place=id==='rush'&&(a.stage===1||i===1)?mount.other:mount.at;
      const point=(...xyz)=>{
        const [f,r,h]=place(...xyz);
        const x=p.x+cos(y)*f-sin(y)*r,z=p.y+sin(y)*f+cos(y)*r;
        return {x,y:z,h:h+ground-PlanetSurface.height(x,z)};
      };
      let tip,heel;
      if(id==='matter'){tip=point(.152,-.909,0);heel=point(1.082,-.21)}
      else if(id==='bot'){
        const x=PersonalRig.claw(t,kit.fx).travel+1.08;
        tip=point(x,0,.09);heel=point(x,0,-.09);
      }else if(id==='life'){
        tip=point(...PersonalRig.lash(1,t,kit.fx));heel=point(...PersonalRig.lash(.72,t,kit.fx));
      }else if(id==='rush'){
        tip=point(...PersonalRig.edgePoint(1));
        heel=point(...PersonalRig.edgePoint(.07));
      }else if(id==='wall'){
        const x=.55+PersonalRig.piston(t);
        tip=point(x,.34,.44);heel=point(x,.34,-.44);
      }else if(id==='well'){
        const [x,d,z]=PersonalRig.flail(t,time,w,kit.fx,place)[8];
        tip=point(x+.27,d,z);heel=point(x-.21,d,z);
      }else{
        const len=id==='gun'?.446:1.20;
        tip=point(len,id==='time'?.121:-.01);heel=point(len*.41,0);
      }
      const trails=w.traces??=[];
      if(trails[i]?.start!==a.started)trails[i]={start:a.started,samples:[]};
      trails[i].samples.push({tip,heel,time});
    }
  }
  // Wall-clock fraction -> authored pose fraction. Use one curve for the
  // damage window, footwork, blade, articulated parts, trails and echo.
  // The recovery still consumes the original cooldown.
  const beats={
    rush:  [[.102,.164],[.208,.31],[.338,.44],[.496,.63],[.665,.761]],
    gun:   [[.147,.161],[.303,.415],[.379,.543],[.55,.718]],
    bot:   [[.173,.148],[.261,.34],[.351,.407],[.624,.626]],
    matter:[[.169,.241],[.311,.43],[.438,.575],[.663,.731]],
    well:  [[.223,.275],[.368,.6],[.49,.742],[.743,.838]],
    life:  [[.216,.271],[.314,.51],[.431,.689],[.645,.78]],
    wall:  [[.212,.423],[.323,.597],[.417,.684],[.674,.817]],
    time:  [[.099,.158],[.254,.335],[.396,.478],[.603,.642]]
  };
  for(const keys of Object.values(beats)){keys.unshift([0,0]);keys.push([1,1])}
  function progress(id,t,cut){
    if(cut?.turn){
      const ratio=beats[id][2][0];
      t=t<.62?t*ratio/.62:ratio+(t-.62)*(1-ratio)/.38;
    }
    const keys=beats[id];
    if(!keys||t<=0||t>=1)return Math.min(1,Math.max(0,t));
    let i=1;
    while(t>keys[i][0])i++;
    const [start,a]=keys[i-1],[end,b]=keys[i],u=(t-start)/(end-start);
    const slope=(j,k)=>(keys[k][1]-keys[j][1])/(keys[k][0]-keys[j][0]);
    const m=slope(Math.max(0,i-2),i),n=slope(i-1,Math.min(keys.length-1,i+1));
    return a+(b-a)*u*u*(3-2*u)+(end-start)*u*(1-u)*(m*(1-u)-n*u);
  }
  const easeStep=x=>x<0?0:x>=1?1:x*x*(3-2*x);
  // Integrate the root displacement between ticks so lunges end in the
  // same place at 30/60/120 Hz. Let the planted foot catch the torso.
  // Name, full stroke length, earliest link (pose phase), root travel,
  // reach and half-angle. Each stage owns its own victim set.
  const chains={
    rush:[['좌베기',.63,.456,.43,3.15,1.52],['우베기',.59,.483,.37,3.25,1.57],
      ['교차 베기',.72,.526,.32,3.6,1.27],['회전 돌파',.88,1,1.02,3.85,PI]],
    gun:[['속찌르기',.71,.565,.14,3.4,.25],['역수 베기',.59,.59,.21,2.93,1.43],['급소 찌르기',.79,1,.52,3.8,.25]],
    bot:[['강철 주먹',.84,.535,.12,3.4,.87],['집게 견인',.94,.636,.07,5,1],['지면 분쇄',1,1,.25,3.6,1.9]],
    matter:[['횡베기',.96,.609,.18,4.15,1.9],['되베기',.87,.602,.16,4.1,1.82],['회전 수확',1.08,1,.31,4.5,PI]],
    well:[['횡타',1.04,.75,.12,3.55,1.76],['회전 강타',1.02,.789,.19,3.8,PI],['지면 분쇄',1.18,1,.23,3.5,PI]],
    life:[['후려치기',.86,.663,.09,5.7,.61],['휘감기',.84,.677,0,5.8,1.35],['포자 폭발',1,1,.18,5.9,1.22]],
    wall:[['방패 가격',.93,.735,.36,3.35,1.07],['어깨 밀치기',.82,.75,.51,3.45,1.32],['방패 돌진',1.01,1,1.13,3.75,1.13]],
    time:[['사선 베기',.78,.524,.18,3.5,1.42],['올려베기',.73,.545,.2,3.35,1.28],['분열 연참',.93,1,.41,3.7,1.6]]
  };
  const contact=id=>id==='rush'?.31:CrewStroke.set[id].contacts[0];
  function startCut(b,stage,from){
    const s=b.swarm,id=s.crew.major,k=b.kit,yaw=b.g.facing;
    const w=s.personal,counter=w.counterUntil>b.time;
    const linked=counter||linkReady(b,true);
    if(counter)delete w.counterUntil;
    if(linked&&stage===0&&id==='rush')stage=2;
    if(linked&&stage===0&&id==='wall')stage=1;
    let [name,seconds,link,distance,reach,arc]=chains[id][stage];
    // Keep the full combo finisher and weapon switches. Basic cuts need
    // a closer line-up and cannot sweep both flanks on every beat.
    if(b.slo&&id==='rush'&&!linked&&stage<3){
      reach*=.88;arc*=.78;seconds*=1.1;
    }
    if(linked){
      if(id==='bot')reach=5.35;
      if(id==='life')arc=.74;
      const extra={rush:2.7,wall:2.2,gun:1.25,time:3.25}[id]||0;
      let target=nearest(b,yaw,reach+extra,1.8);
      if(id==='time'&&!counter){
        // A dash follows the actual chakram strike, never an unseen enemy
        // behind the pilot. Do not steer or pull the camera to a new heading.
        const q=w.open.p;
        target=q&&cos(angle(b.p,q)-yaw)>.94&&visible(b,b.p,q)?q:null;
      }
      if(extra&&target){
        distance=Math.min(extra,Math.max(.04,dist(b.p,target)-1.45));
        if(distance>.5)effect(b,'lunge',b.p,towards(b.p,yaw,clip(b,b.p,yaw,distance)),.37,distance,yaw);
      }
      seconds*=counter?.74:id==='wall'?.86:.94;
    }
    const mod=tune(b,0);
    if(mod.arc&&arc<PI/2)arc=Math.min(PI/2,arc+mod.arc*PI/180);
    reach+=(mod.reach||0)+(stage===1?mod.hook||0:mod.stab||0);
    const last=stage===chains[id].length-1,turn=arc===PI&&!(id==='well'&&last);
    const duration=seconds*FieldCrew.tempo(s.crew,true)*(1-.03*mod.rank);
    s.melee=s.meleeCycle=duration+(s.run?.picks.includes('edge')?.025:.135);
    s.sweep={counter,turnId:beginTurn(s.personal,true),id:'gravity',stroke:id,stage,name,last,link,distance,reach,arc,turn,main:s.meleeMain,
      hits:new Set(),duration,yaw,time:b.time,started:b.time,kills:0};
    k.tool=0;
    k.fx={stroke:id,stage,from,turn,retimed:true,variant:'gravity',tool:0,duration,life:duration,yaw};
    if(b.slo?.difficulty==='normal'&&s.chief)BankEvents.brokerAttack(b,'sweep');
    if(id==='wall'&&!(s.guardUntil>b.time)&&!(w.braceReady>b.time)){
      s.guardUntil=b.time+.51+(mod.guard||0);w.braceReady=b.time+2.6;
    }
    b.onMelee?.({id,stage,last,turn,wind:duration*(turn?.62:beats[id][2][0])},'personal');
  }
  function cancel(b){
    const s=b.swarm,w=s?.personal;
    if(!w)return;
    w.queuedUntil=w.spin=0;delete w.winding;
    if(s.sweep){
      s.sweep=null;s.melee=.13;b.kit.fx=null;
      b.kit.tool=s.meleeMain?0:1;
    }
  }
  function advanceStrike(b,a,t){
    const h=contact(a.stroke);
    let offset=a.distance*easeStep((t-.045)/(h+.036));
    if(a.stroke==='gun'&&(!a.stage||a.last)&&!a.next)
      offset-=(a.last?.49:1.01)*easeStep((t-(a.last?.56:.568))/.394);
    const delta=offset-(a.offset||0);
    const drive=b.slo&&a.stroke==='rush'&&a.distance>=1&&!a.exposed;
    const before=drive&&pos(b.p);
    for(let left=Math.abs(delta);left>0;left-=.16)
      move(b,b.p,a.yaw+(delta<0?PI:0),Math.min(left,.16));
    if(drive){
      a.advanced=(a.advanced||0)+dist(before,b.p);
      if(a.advanced>.5)FieldCrew.breach(b,a);
    }
    a.offset=offset;
    if(a.turn&&b.kit.fx){
      const u=Math.min(1,t/(h+.075));
      const spin=-2*PI*easeStep(u);
      b.kit.fx.yaw=a.yaw+spin;
      b.kit.fx.spin=spin;
    }
  }
  // Resolve the near and far parts of a stroke on successive ticks. Keep
  // stable target ids and check cover again as the cutting edge reaches them.
  function sweepFront(b,a,shape,origin,impact,yaw,n,api){
    const span=shape==='spin'?PI:Math.min(PI/2,a.arc);
    const blastRadius=shape==='slam'?2.75+(tune(b,0).slam||0):2.32;
    const sign=a.stage%2?1:-1;
    const pass=effect(b,'swing',origin,impact,a.last?.4:.275,a.reach,yaw);
    Object.assign(pass,{shape,span,sign,last:a.last,stage:a.stage});
    const front=a.front={time:b.time,origin:pos(origin),impact:pos(impact),shape,queue:[]};
    const w=b.swarm.personal;
    for(const e of b.enemies){
      if(e.hp<=0||!visible(b,origin,e))continue;
      const d=dist(origin,e),delta=angle(origin,e)-yaw;
      const angleOff=atan2(sin(delta),cos(delta));
      const local=dist(impact,e);
      const burst=shape==='slam'||shape==='spore';
      const inside=burst?local<blastRadius&&visible(b,impact,e):
        shape==='stab'?line(origin,impact,e)<.79&&cos(delta)>0:
        d<=a.reach&&Math.abs(angleOff)<=span;
      if(!inside)continue;
      const straight=shape==='stab'||shape==='ram';
      const phase=burst?local/Math.max(2.75,blastRadius):straight?d/a.reach:
        .67*(.5+.5*sign*angleOff/span)+.33*d/a.reach;
      const dir=burst?angle(impact,e):straight?yaw+angleOff*.5:angle(origin,e)+sign*.43;
      e.weaponKey??=++w.serial;
      front.queue.push({key:e.weaponKey,dir,phase,n:n+Number(a.stroke==='matter'&&e.frostUntil>b.time)});
    }
    front.queue.sort((p,q)=>p.phase-q.phase);
    if(!front.queue.length)return;
    const first=front.queue[0].phase;
    const range=Math.max(.39,front.queue.at(-1).phase-first);
    const wave=a.turn?.134:a.last?.106:a.stroke==='rush'?.056:.079;
    for(const v of front.queue)v.at=b.time+wave*(v.phase-first)/range;
  }
  function connect(b,a,api){
    const f=a.front;
    while(f?.queue.length&&f.queue[0].at<=b.time){
      const {key,dir,n}=f.queue.shift();
      const e=b.enemies.find(e=>e.weaponKey===key&&e.hp>0);
      if(!e||!visible(b,b.p,e)||!visible(b,f.origin,e))continue;
      if((f.shape==='slam'||f.shape==='spore')&&!visible(b,f.impact,e))continue;
      if(!hit(b,a,e,n,dir,api)||e.chief||e.throwMove||api.armored(e)||e.hp<=0)continue;
      const gather=a.stroke==='matter'&&!a.last;
      const length=gather?Math.min(.8,dist(e,b.p)*.4):
        (a.last?.93:a.stroke==='wall'?.49:.13)*inertia[a.stroke][3];
      e.shove={dir:gather?angle(e,b.p):dir,length,time:b.time};
    }
  }
  // These follow-ups own a fixed launch point. They neither spend another
  // cell nor arm links, stack mastery, or turn with the player after firing.
  function evolve(b,slot,origin,yaw,length,rank,stage=0){
    if(rank<2)return;
    const s=b.swarm,w=s.personal,id=s.crew.major,max=rank>=3;
    const q=w.followUps??=[];
    const end=(p,dir,len)=>towards(p,dir,clip(b,p,dir,len));
    const tip=(len,dir=0)=>end(origin,yaw+dir,len);
    const event=++w.serial;
    const emit=(type,p,z,r,delay,travel,mode='hit',power=1)=>{
      if(p!==z&&dist(p,z)<.001)return;
      const v={event,id,slot,type,p,z,r,delay,travel,mode,power,rank,time:b.time,dir:angle(p,z),seen:[]};
      q.push(v);
    };
    const ray=(type,start,dir,len,width,delay,travel,mode,power)=>
      emit(type,start,end(start,dir,len),width,delay,travel,mode,power);
    const burst=(type,p,r,delay,mode,power)=>emit(type,p,p,r,delay,.26,mode,power);
    const sides=[-1,1],side=stage%2?1:-1;
    if(!slot){
      switch(id){
        case 'rush':
          ray('blade',tip(1.3,-side*1.14),yaw+side*.42,4.2,.69,.04,.14);
          if(max)ray('blade',tip(1.3,side*1.14),yaw-side*.42,4.2,.76,.16,.14);
          break;
        case 'gun':
          ray('needle',origin,yaw,4.65,.42,.06,.09);
          if(max)burst('cut',tip(3.4),1.52,.22,'hit',2);
          break;
        case 'bot':
          for(const j of sides)ray('clamp',tip(2.65,j*.86),yaw-j*1.55,2.05,.8,.06,.18,'pull');
          if(max)burst('crush',tip(1.9),2.1,.31,'push',2);
          break;
        case 'matter':
          ray('ice',tip(3,-side*.83),yaw+side*1.57,4.4,.92,.06,.23,'frost');
          if(max)for(const j of [-1,0,1])burst('shard',tip(3,j*.63),1.14,.32+.08*j,'frost');
          break;
        case 'well':
          ray('fault',origin,yaw,5.75,1.04,.025,.32,'push');
          if(max){
            const center=tip(3.3);
            for(const j of sides)ray('fault',tip(3.9,j*.76),yaw-j*1.4,2.75,.94,.11,.24,'pull');
            burst('crush',center,2.85,.39,'push',2);
          }
          break;
        case 'life':
          ray('vine',origin,yaw+side*.41,4.8,.87,.06,.2,'pull');
          if(max)for(const j of sides)burst('seed',tip(3.4,j*.46),1.8,.38,'pull');
          break;
        case 'wall':
          ray('shield',origin,yaw,3.85,1.48,.05,.21,'push');
          if(max)for(const j of sides)ray('shield',tip(2),yaw+j*.79,3,1,.29,.19,'push');
          break;
        case 'time':
          ray('blade',origin,yaw,4.2,1.22,.24,.14);
          if(max)ray('blade',tip(4.2),yaw+PI,4.2,1.36,.48,.19,'pull');
          break;
      }
      return;
    }
    switch(id){
      case 'rush':
        ray('round',origin,yaw-side*.16,length,.4,.07,.25);
        if(max)ray('round',origin,yaw+side*.16,length,.42,.12,.24);
        break;
      case 'gun':
        for(const j of sides)ray('needle',tip(.62,j*1.52),yaw,length,.32,.07,.11);
        if(max)ray('needle',tip(length),yaw+PI,length,.62,.28,.16,'return');
        break;
      case 'bot':
        ray('round',tip(2,side*1.54),yaw-side*.22,length,.55,.14,.25);
        if(max)burst('crush',tip(length),2.23,.41,'push');
        break;
      case 'matter':
        ray('ice',origin,yaw,length+.84,.68,.09,.24,'frost');
        if(max)burst('shard',tip(length*.7),2.07,.36,'frost',2);
        break;
      case 'life':
        for(const j of sides)burst('seed',tip(2.04,j*1.44),1.63,.15,'pull');
        if(max)burst('seed',origin,3.22,.65,'push',2);
        break;
      case 'well':
        for(const j of sides)burst('orbit',tip(2.7,j*1.57),2.2,.14,'pull');
        if(max)burst('collapse',origin,4.35,.67,'push',2);
        break;
      case 'wall':
        ray('round',origin,yaw+side*.12,length,.47,.04,.2);
        if(max&&stage%4===0)ray('shield',origin,yaw,length*.8,1,.11,.24,'push',2);
        break;
      case 'time':
        for(const j of sides)ray('disc',origin,yaw+j*.31,length,.65,.06,.45);
        if(max)for(const j of sides)ray('disc',tip(length,j*.31),yaw+j*.31+PI,length,.72,.54,.43,'pull');
        break;
    }
  }
  // Closed guardian plating sheds repeated secondary impacts. The exposed
  // core still rewards a timed volley. Direct weapon hits are independent.
  function deflectFollowUp(b,e){
    if(!b.slo||!e.chief||e.recover>0)return false;
    if(e.chief.final&&b.slo.difficulty!=='easy'&&!(e.returnReady>b.time)){
      e.platingLoad=(e.platingLoad||0)+1;
    }
    if(e.platingUntil>b.time)return true;
    const hard=b.slo.difficulty==='hard',easy=b.slo.difficulty==='easy';
    e.platingUntil=b.time+(easy?.68:hard?1.35:1.05);
    return false;
  }
  function recoverFollowUp(b,v,e){
    const w=b.swarm.personal;
    if(!b.slo||v.rank!==3||w.recoveryUntil>b.time)return;
    const rail=v.id==='gun'&&(v.type==='cut'||v.mode==='return');
    const gravity=v.id==='well'&&v.type!=='orbit';
    const barrier=v.id==='wall'&&v.type==='shield'&&v.mode==='push';
    if(!rail&&!gravity&&!barrier)return;
    const gained=FieldCrew.heal(b,gravity?8:rail?5:2);
    if(gained){
      w.recoveryUntil=b.time+3.5;
      effect(b,'reclaim',e,b.p,.43,1,v.dir);
    }
  }
  function advanceFollowUps(b,api){
    const w=b.swarm.personal;
    if(!w.followUps?.length)return;
    w.followUps=w.followUps.filter(v=>{
      const dt=b.time-v.time-v.delay;
      if(dt<0)return true;
      const u=Math.min(1,dt/v.travel),last=v.u||0;
      const point=t=>({x:v.p.x+(v.z.x-v.p.x)*t,y:v.p.y+(v.z.y-v.p.y)*t});
      const old=point(last),head=point(u),circle=dist(v.p,v.z)<.001;
      if(v.u==null){
        const fx=effect(b,'evolution',v.p,v.z,v.travel+.22,v.r,v.dir);
        Object.assign(fx,{form:v.type,travel:v.travel,rank:v.rank,circle});
      }
      v.u=u;
      let kills=0;
      for(const e of b.enemies){
        if(e.hp<=0||v.seen.includes(e.weaponKey))continue;
        if(circle?dist(v.p,e)>v.r*u:line(old,head,e)>v.r||
          (e.x-v.p.x)*cos(v.dir)+(e.y-v.p.y)*sin(v.dir)<0)continue;
        if(!visible(b,v.p,e)||!visible(b,head,e))continue;
        e.weaponKey??=++w.serial;
        v.seen.push(e.weaponKey);
        // Multiple branches can catch different targets. A single cast only
        // hits a boss once, including its delayed return.
        const dir=circle?angle(v.p,e):v.dir,armored=api.armored(e);
        if(!armored&&e.chief)for(const other of w.followUps){
          if(other.event===v.event&&!other.seen.includes(e.weaponKey))other.seen.push(e.weaponKey);
        }
        if(!armored&&deflectFollowUp(b,e)){
          e.hit=.18;
          b.onGear?.('plateHit');
          continue;
        }
        if(!armored&&!e.chief){
          if(v.mode==='frost')e.frostUntil=b.time+1.55;
          if(e.small&&v.mode==='pull')move(b,e,angle(e,v.z),Math.min(1.3,dist(e,v.z)*.72));
          if(e.small&&v.mode==='push')e.shove={dir,length:.96,time:b.time};
        }
        const hp=e.hp;
        kills+=api.strike(b,e,v.slot?'beam':'sweep',dir,v.power,v.slot?'pulse':'personal',true);
        if(e.hp<hp)recoverFollowUp(b,v,e);
        const jet=effect(b,'strikeJet',e,e,.24,.86,dir);
        Object.assign(jet,{height:e.small?.53:.88,seed:e.weaponKey,liquid:e.type==='brine'});
      }
      if(kills)api.tally(b,kills);
      return u<1;
    });
  }
  function melee(b,a,dt,api){
    const s=b.swarm,w=s.personal,id=a.stroke,y=a.yaw,p=b.p,t=progress(id,(b.time-a.time)/a.duration,a);
    const h=contact(id),power=1+Math.min(2,w.mods[0])+Number(a.last),fx=b.kit.fx;
    if(fx?.brace)fx.brace.age=b.time-fx.brace.time;
    advanceStrike(b,a,t);
    api.step?.();
    if(id==='well'&&a.stage===0&&w.spin>=.3&&t<.36){
      // The chain winds around the haft in front of Vega, not around her
      // waist. Match the lateral phase and fade of PersonalRig.freeChain.
      const theta=y+.56*cos(9*(w.spin*.8+t*.48))*(1-easeStep(t/.36));
      for(const e of b.enemies)if(dist(p,e)<3.15&&cos(angle(p,e)-theta)>.78&&visible(b,p,e))
        hit(b,a,e,1,theta,api);
    }
    if(b.g.gasBattle&&typeof PersonalRig!=='undefined'&&fx)
      trace(b,a,PersonalRig.phase(fx,b.time),id==='rush'&&a.stage>=2?[h,h]:[h]);
    if(!a.beat&&t>=h){
      a.beat=1;
      if(id==='well')a.seen=[];
      const r=a.reach,target=nearest(b,y,r,id==='bot'?1.35:1.7);
      const inArc=target&&cos(angle(p,target)-y)>=cos(Math.min(a.arc,PI/2));
      const end=towards(p,y,clip(b,p,y,r));
      const blast=(id==='well'||id==='bot')&&a.last;
      const center=blast?towards(p,y,clip(b,p,y,1.8)):inArc?pos(target):end;
      evolve(b,0,pos(p),y,r,tune(b,0).rank,a.stage);
      if(id==='bot'&&a.stage===1){
        effect(b,'claw',p,center,.34,r,y);
        if(inArc){
          if(target.small&&!target.chief)move(b,target,angle(target,p),Math.max(0,dist(target,p)-1.55));
          hit(b,a,target,power+1,y+PI,api);
        }
      }else if(id==='life'&&a.stage===1){
        if(inArc){
          target.weaponKey??=++w.serial;
          w.shots.push({kind:'tether',stage:a.stage,p:pos(p),z:center,host:target.weaponKey,time:b.time,
            end:b.time+.87,seen:[],kills:0,yaw:y,style:'personal',cord:true,power});
        }
      }else{
        const stab=id==='gun'&&a.stage!==1;
        const shape=blast?'slam':stab?'stab':id==='life'&&a.last?'spore':
          id==='wall'||id==='bot'?'ram':a.turn?'spin':'slash';
        sweepFront(b,a,shape,p,stab?end:center,y,power+Number(id==='well'||stab),api);
        if(blast&&!a.front.queue.length)b.onMelee?.({id,ground:true},'personal');
        if(id==='time'&&a.last){
          w.epoch={...pos(p),yaw:y,stroke:id,start:b.time+.22-beats.time[2][0]*a.duration,retimed:true,duration:a.duration};
          for(const delay of [.22,.42])w.shots.push({kind:'echo',stage:a.stage,p:pos(p),z:end,yaw:y,time:b.time,end:b.time+delay,kills:0,power:power-1});
        }
      }
      CrewArts.hammer(b,center,a);
      CrewArts.record(b,center,center,2.4,1);
    }
    connect(b,a,api);
    if(t>=1-1e-6){api.tally(b,a.kills);s.sweep=null;b.kit.fx=null;w.spin=0}
  }
  function launch(b,id,yaw,charged,api){
    const s=b.swarm,w=s.personal,k=b.kit,p=b.p,spec=specs[id];
    if(!FieldKit.spendShot(k))return;
    if(FieldCrew.has(s.crew,'gun')&&++s.crew.shots%5===0)k.ammo++;
    const tier=s.run?.picks.includes('sync')?FieldRun.charge(b):0;
    const range=spec[6]+(w.mods[1]?1:0);
    // Short rail bursts cycle sooner, trading penetration for a flank response.
    const gap=b.slo&&id==='rush'?.23:id==='wall'?.29-.18*w.rpm:id==='gun'?spec[5]-.23*Math.max(0,1-2*charged):spec[5];
    const mod=tune(b,1);
    b.reload=b.cycle=gap*FieldCrew.tempo(s.crew,false)*(s.run?.picks.includes('pulse')?.85:1)*(1-.03*mod.rank);
    const life=Math.min(.5,gap+.045);
    k.fx={tool:1,pattern:id,variant:'pulse',yaw,pitch:k.aimPitch,duration:life,life};
    w.side=-(w.side||1);
    w.lastShot=b.time;
    if(b.slo?.difficulty==='normal'&&s.chief)BankEvents.brokerAttack(b,'beam');
    w.kicks=[...(w.kicks||[]).filter(t=>b.time-t<.69),b.time];
    if(id==='gun')w.railLoad=charged;
    if(id==='rush')(w.firedAt??={})[w.side]=b.time;
    const spread=(id==='rush'?w.side*crossAngle(b.g):id==='wall'?sin(b.time*89)*.12:0)*(1-(mod.spread||0)/100);
    if(id==='rush'||id==='wall')steerBarrel(w,b.time,w.side,spread);
    const hand=api.gunLine(b);
    const origin={x:hand.origin[0],y:hand.origin[1]};
    const muzzleH=hand.origin[2]-PlanetSurface.height(origin.x,origin.y);
    if(hand.barrelHit!==hand.origin||!visible(b,p,origin)){
      b.coverHits.push({point:hand.barrelHit,life:.16});return;
    }
    const turnId=beginTurn(w,false);
    const sound={gun:'lance',bot:'pulse',matter:'prism',life:'nova',well:'nova',wall:'pulse',rush:'pulse',time:'hush'};
    b.onPulse?.('personal',{id,side:id==='rush'?w.side:0,fallback:sound[id],boost:id==='gun'||id==='wall'});
    const target=nearest(b,yaw,range,id==='bot'?1.65:1.05);
    const power=1+Number(tier>0)+Number(w.mods[1]>1);
    if(tier===2)CrewArts.linkShot(b,'pulse',yaw,range);
    function shot(kind,from,dir,d,speed,radius,extra={}){
      const len=clip(b,from,dir,d);
      const a={turnId,kind,p:pos(from),z:towards(from,dir,len),q:pos(from),time:b.time,yaw:dir,
        speed,len,radius,power,kills:0,style:'pulse',height:muzzleH,tier,source:pos(b.p),...extra};
      w.shots.push(a);
      return a;
    }
    const far=Math.max(.2,range-hand.f);
    const aim=target?Math.min(far,dist(origin,target)):far;
    const path=towards(origin,yaw,clip(b,origin,yaw,far));
    if(id!=='life'&&id!=='well'){
      w.volleyCount=(w.volleyCount||0)+1;
      evolve(b,1,pos(origin),yaw,id==='bot'&&target?dist(origin,target):far,mod.rank,w.volleyCount);
    }
    if(id==='gun'){
      effect(b,'rail',origin,path,.21,1,yaw).height=muzzleH;
      FieldCrew.railKick(b,yaw);
    }
    CrewArts.record(b,p,path,1,1);
    if(id==='bot'){
      const mark=target?pos(target):path;
      effect(b,'mark',origin,mark,.32);
      for(const side of [-1,1]){
        const dir=yaw+side*1.84;
        const drone=towards(p,dir,clip(b,p,dir,1.65));
        shot('drone',drone,angle(drone,mark),dist(drone,mark)+.3,27+mod.drone,.78,{height:2.12});
      }
    }else if(id==='matter'){
      const stream=effect(b,'frost',origin,path,.37,far,yaw);
      stream.rays=[];
      const step=.084+mod.cone*PI/900;
      for(let j=-5;j<=5;j++){
          const a=yaw+step*j;
        stream.rays.push(towards(origin,a,clip(b,origin,a,far)));
      }
      const blast={turnId,kills:0,style:'prism'};
      for(const e of b.enemies)if(e.hp>0&&dist(p,e)<=range&&cos(angle(p,e)-yaw)>cos(step*5)&&visible(b,origin,e)){
        if(!e.chief)e.frostUntil=b.time+1.4;
        hit(b,blast,e,power,yaw,api);
      }
      api.tally(b,blast.kills);
    }else if(id==='life')shot('pod',origin,yaw,Math.max(.4,aim),13,2.65+mod.pod);
    else if(id==='well')shot('void',origin,yaw,far,6.5,3.15+mod.well);
    else if(id==='time')shot('disc',origin,yaw,far,18,.75);
    else{
      shot(id,origin,yaw+spread,far,id==='gun'?79:id==='wall'?36:29,id==='gun'?.89+.25*charged:.76,
        {power:power+(id==='gun'?1+Math.floor(charged*2):0),limit:id==='gun'?3+mod.pierce+Math.floor(7*charged):tier?5:b.slo&&id==='rush'?1:2});
      if(id==='rush'){
        const brass=effect(b,'brass',origin,origin,.68,1,yaw);
        Object.assign(brass,{side:w.side,height:muzzleH,back:1.29+.34*sin(77*b.time)});
      }
      effect(b,'flare',origin,towards(origin,yaw+spread,.78),id==='rush'?.092:.12,id==='gun'?1.7:1).height=muzzleH;
    }
  }
  function stepShot(b,a,dt,api){
    const {p,z,yaw,kind,power}=a,t=b.time-a.time;
    if(kind==='echo'){
      if(b.time<a.end)return true;
      const radius=3.5+(tune(b,0).echo||0);
      effect(b,'cut',p,z,.29,radius,yaw).flip=1;
      for(const e of b.enemies)if(dist(p,e)<radius&&cos(angle(p,e)-yaw)>.47&&visible(b,p,e))
        hit(b,a,e,power,angle(p,e),api);
      // The delayed cut has its own impact. Only play a faint pass on a miss.
      if(!a.seen?.length)b.onGear?.('echo');
      return false;
    }
    if(kind==='tether'){
      const host=b.enemies.find(e=>e.weaponKey===a.host&&e.hp>0);
      if(!host||b.time>a.end||dist(host,b.p)>8||!visible(b,b.p,host))return false;
      a.p=pos(b.p);a.z=pos(host);
      for(const e of b.enemies)if(e!==host&&line(b.p,host,e)<.63&&visible(b,b.p,e))
        hit(b,a,e,power,yaw,api);
      if(b.time+dt>=a.end||t>=.54)hit(b,a,host,power+1,yaw,api);
      return true;
    }
    const old=pos(a.q),back=a.returning;
    const age=t*a.speed;
    if(back){
      const dir=angle(old,b.p),len=Math.min(dist(old,b.p),dt*(23+(tune(b,1).return||0)));
      a.q=towards(old,dir,clip(b,old,dir,len));
      if(dist(old,a.q)+.001<len||t>1.65)return false;
    }else a.q=towards(p,yaw,Math.min(age,a.len));
    if(kind==='pod'||kind==='void'){
      const well=kind==='void';
      if(!a.landed&&(age>=a.len||a.stop)){
        a.landed=b.time;a.z=pos(a.q);a.len=dist(p,a.q);
        evolve(b,1,pos(a.z),yaw,0,tune(b,1).rank);
        b.onGear?.(well?'resonate':'bloom');
      }
      if(!a.landed)return true;
      const u=b.time-a.landed;
      for(const e of b.enemies){
        const d=dist(a.z,e);
        if(d>a.radius||e.hp<=0||!visible(b,a.z,e))continue;
        if(well&&e.small&&!e.attack&&d>.4)move(b,e,angle(e,a.z),Math.min(dt*6,d*.4));
        if(!well||u>=.54)hit(b,a,e,power+Number(well),angle(a.z,e),api);
      }
      if(well&&u>=.54){effect(b,'crater',a.z,a.z,.36,a.radius);b.onGear?.('crush');return false}
      return u<1.58;
    }
    // A wide projectile's rounded start cap must not clip behind the shooter.
    // Use the firing position, not the pilot's position after a dodge.
    const source=!back&&kind!=='drone'&&a.source;
    const candidates=b.enemies.filter(e=>e.hp>0&&line(old,a.q,e)<a.radius+(e.chief?.58:0)&&
      (!source||(e.x-source.x)*cos(yaw)+(e.y-source.y)*sin(yaw)>0)&&visible(b,old,e));
    candidates.sort((a,c)=>dist(old,a)-dist(old,c));
    for(const e of candidates){
      if(!hit(b,a,e,power,back?angle(old,a.q):yaw,api))continue;
      if(a.limit&&a.seen.length>=a.limit)return false;
    }
    if(kind==='disc'){
      if(back&&dist(a.q,b.p)<=.25)b.swarm.personal.caught=b.time;
      if(!back&&age>=a.len){
        // A second hit rewards lining up the return path while sidestepping.
        a.returning=true;a.radius=.46;a.seen=[];b.onGear?.('echo');
      }
      return !back||dist(a.q,b.p)>.25;
    }
    return age<a.len;
  }
  // Advance inertia once on the combat clock. Rendering, grip IK, echoes and
  // contact traces can all sample the same pose without advancing it again.
  function advanceCarry(g,w,profile,dt){
    if(!(dt>0))return;
    const bearing=g.walkYaw??g.facing,speed=Math.min(10,g.speed||0);
    const vx=speed*cos(bearing),vy=speed*sin(bearing);
    const m=w.inertia??={vx,vy,yaw:g.facing,swing:0,roll:0,ds:0,dr:0};
    const c=cos(g.facing),s=sin(g.facing),dx=vx-m.vx,dy=vy-m.vy;
    const turn=atan2(sin(g.facing-m.yaw),cos(g.facing-m.yaw));
    const weight=profile.mass,pendulum=weight*(.48+.52*profile.lever);
    const phase=g.crewStep?.phase!=null?g.crewStep.phase*2*PI:g.stride||0;
    const step=sin(phase-.48)*Math.min(1,speed/6);
    const rate=18-9.5*pendulum,damping=rate*(1.18-.35*pendulum);
    // Project the change of velocity across the grip. A turn draws the
    // suspended mass outward, braking sends it through the resting pose.
    m.ds-= (dx*c+dy*s)*(.24+.22*pendulum);
    m.dr-= (dy*c-dx*s)*(.19+.18*weight)+turn*(1.4+2.1*pendulum);
    const count=Math.ceil(Math.min(dt,.12)*120),h=Math.min(dt,.12)/count;
    for(let j=0;j<count;j++){
      m.ds+=((step*(.27-.15*weight)-m.swing)*rate*rate-damping*m.ds)*h;
      m.dr+=((step*.074-m.roll)*rate*rate-damping*m.dr)*h;
      m.swing=Math.max(-.43,Math.min(.43,m.swing+h*m.ds));
      m.roll=Math.max(-.48,Math.min(.48,m.roll+h*m.dr));
    }
    m.vx=vx;m.vy=vy;m.yaw=g.facing;
  }
  function update(b,input,dt,api){
    const s=b.swarm,w=s.personal,k=b.kit,id=s.crew.major,yaw=b.g.facing;
    advanceCarry(b.g,w,handling[id][k.tool===0?0:1],dt);
    followThrough(b,dt,api);
    for(const e of b.enemies)if(e.shove&&!(e.timeLock?.until>b.time)){
      const {time,length,dir}=e.shove,u=(b.time-time)/.156;
      const kick=t=>1-(1-Math.max(0,Math.min(1,t)))**3;
      move(b,e,dir,length*(kick(u)-kick(u-dt/.156)));
      if(u>=1)delete e.shove;
    }
    const down=input.melee||s.meleeMain&&input.fire,fire=input.fire&&!s.meleeMain&&!down;
    {
      const aimed=fire||b.time-(w.lastShot??-10)<.39;
      w.focus=Math.max(0,Math.min(1,(w.focus||0)+dt*(aimed?8:-3.8)));
    }
    // A tap reserves one continuation. Holding checks the button at the
    // actual link, so releasing during a wind-up never starts another cut.
    const evade=!!(input.run&&(input.side||input.forward));
    if((evade&&!w.evading||input.dodge)&&(s.sweep||w.winding!=null)){
      if(s.sweep)api.tally(b,s.sweep.kills);
      cancel(b);
    }
    w.evading=evade;
    const fresh=down&&!w.meleeHeld;
    if(fire||w.queuedMain!==s.meleeMain)w.queuedUntil=0;
    if(s.sweep){
      const a=s.sweep;
      if(a.stop>0){
        const drag=Math.min(dt,a.stop);
        a.stop-=drag;a.time+=drag;s.melee+=drag;
        if(k.fx?.tool===0)k.fx.life+=drag;
      }
      // Take up the last part of a landed swing faster when the player is
      // already squeezing the trigger. Keep impact pause and footwork intact.
      if(fire&&a.felt&&!a.stop&&!a.front?.queue.length&&linkReady(b,false)&&
        b.time-a.time>.61*a.duration){
        const trim=Math.min(dt*.85,Math.max(0,a.duration-b.time+a.time));
        a.time-=trim;s.melee=Math.max(0,s.melee-trim);
        if(k.fx?.tool===0)k.fx.life-=trim;
      }
      const u=progress(id,(b.time-a.time)/a.duration,a);
      if(a.main!==s.meleeMain||fire)a.cutOff=true;
      if(!a.cutOff&&!a.last&&u<a.link&&fresh)a.next=true;
      if(!a.cutOff&&!a.last&&(a.next||down)&&u>=a.link&&a.beat&&!a.front?.queue.length&&u<.92){
        const phase=b.kit.fx&&typeof PersonalRig!=='undefined'?PersonalRig.phase(b.kit.fx,b.time):u;
        api.tally(b,a.kills);w.spin=0;
        startCut(b,a.stage+1,{stage:a.stage,phase});
      }
    }
    if(fresh&&s.melee>0&&s.melee<=.12){
      w.queuedUntil=b.time+.12+dt;
      w.queuedMain=s.meleeMain;
    }
    w.meleeHeld=!!down;
    const press=fire&&!w.fire;w.fire=!!fire;
    const orb=w.shots.find(a=>a.kind==='void'&&!a.landed);
    if(id==='well'&&press&&orb)orb.stop=true;
    w.fx=w.fx.filter(v=>b.time-v.time<v.life);
    for(const ribbon of w.traces||[])if(ribbon)ribbon.samples=ribbon.samples.filter(p=>b.time-p.time<.147);
    w.shots=w.shots.filter(a=>{
      const live=stepShot(b,a,dt,api);
      if(!live)api.tally(b,a.kills);
      return live;
    });
    advanceFollowUps(b,api);
    if(w.finish){updateFinish(b,dt,api);return}
    if(s.crew.arts?.step||s.crew.arts?.snapUntil>b.time){
      k.tool=1;api.step?.();return;
    }
    if(id==='matter')w.pressure=Math.max(0,Math.min(1,(w.pressure||0)+dt*(fire&&k.ammo?5:-3)));
    w.rpm=id==='wall'?Math.max(0,Math.min(1,w.rpm+dt*(fire&&k.ammo?1.4:-2.2))):0;
    if(id==='wall')w.rotor=((w.rotor||0)+dt*w.rpm*21)%(PI*2);
    if(down||s.meleeMain){w.charge=0;delete w.throwStart}
    if(w.winding!=null&&!s.meleeMain&&!down&&fire)delete w.winding;
    if(!s.sweep&&s.melee===0&&(down||w.winding!=null||w.queuedUntil>b.time)){
      w.queuedUntil=0;
      if(id==='well'&&down&&(w.winding==null||b.time-w.winding<.82)){
        w.winding??=b.time;w.spin=Math.min(1,(b.time-w.winding)/.8);k.tool=0;k.fx=null;api.step?.();
        return;
      }
      delete w.winding;
      startCut(b,0);
    }
    if(s.sweep){melee(b,s.sweep,dt,api);return}
    k.tool=s.meleeMain?0:1;
    api.step?.();
    if(k.tool===0||b.reload>0)return;
    k.aimPitch=-.08;
    if(id==='gun'){
      if(fire&&k.ammo){w.charge=Math.min(1,(w.charge||0)+dt/.69);return}
      if(!w.charge)return;
      launch(b,id,yaw,w.charge,api);w.charge=0;
    }else if(id==='time'){
      if(fire&&k.ammo&&!w.shots.some(a=>a.kind==='disc'))w.throwStart??=b.time;
      if(w.throwStart!=null&&b.time-w.throwStart>=.16){
        launch(b,id,yaw,0,api);delete w.throwStart;
      }
    }else if(fire&&!orb)launch(b,id,yaw,0,api);
  }
  return {finishName,finishReady,castFinish,title,balance,parry,carry,interruptible,linkReady,nextLinkInput,chains,cancel,specs,slot,equip,update,clear,crossAngle,progress,handling,tuning,tune};
})();
