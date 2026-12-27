// One ledger owns the four landings. Progress follows discoveries and receipts.
const Voyage=(()=>{
  const route=['slo','neve','tal','slo'];
  const titles=['급수선의 길','얼음 아래의 질소','냉각재 부족','마지막 수송선'];
  const forms=['brine','quartz','brine',null];
  // Reinforcement windows exclude intermissions and clearing surviving enemies.
  const encounters=[
    {seconds:[73,80,90,96],hp:[13,0,16,34]},
    {seconds:[78,85,95,101],hp:[14,0,18,38]},
    {seconds:[83,90,100,106],hp:[15,0,18,38]},
    {seconds:[88,95,105,111],hp:[16,0,20,44]}
  ];
  // Samples calibrate the ship's remote scan. Their drop coordinates are
  // unrelated to the source on the settlement map.
  const scans=[
    [{key:'slo/liquid',label:'수로',count:12,wave:0}],
    [{key:'neve/liquid',label:'극저온 수로',count:12,wave:0},
     {key:'neve/vent',label:'분출구',count:30,wave:2}],
    [{key:'tal/vent',label:'고압 분출구',count:24,wave:2}],
    []
  ];
  function scanUnlocked(b,goal){
    const s=b.swarm;
    // A patrol's first site has no guardian. Accepting its reward releases
    // the seal, while s.wave stays at zero until the next site is entered.
    if(b.slo)return b.slo.completed>goal.wave;
    return s.wave>goal.wave||s.wave===goal.wave&&
      (b.mode==='intermission'||s.chiefWave===goal.wave&&!s.chief);
  }
  function survey(b,dt){
    const s=b.swarm;
    const plan=scans[s.leg];
    if(!plan)return;
    const log=s.intel??={keys:[],elapsed:0};
    const goal=plan[log.keys.length];
    if(!goal)return;
    const count=b.bag.brine+b.bag.quartz;
    if(count<goal.count||!scanUnlocked(b,goal))return;
    log.elapsed+=dt;
    if(log.elapsed>=10){
      log.keys.push(goal.key);log.elapsed=0;
      const m=FieldEnvironment.materials[FieldEnvironment.byKey.get(goal.key).id];
      s.notice={text:goal.label+' · '+m.name+' 확인 · 승리 시 좌표 저장',until:b.time+4};
      b.onGear?.('collect');
    }
  }
  function reportReady(b){
    const s=b.swarm;
    return b.mode==='won'&&s.leg!==undefined&&s.intel?.keys.length===scans[s.leg].length;
  }
  function surveyText(b){
    const s=b.swarm,plan=scans[s.leg],log=s.intel;
    if(!plan.length)return '수송선 통과 시점 · '+(b.mode==='won'?4:s.wave+Number(b.mode==='intermission'))+'/4 구간 관측';
    const goal=plan[log?.keys.length||0];
    if(!goal)return plan.map(g=>FieldEnvironment.materials[FieldEnvironment.byKey.get(g.key).id].name).join(' · ')+' 좌표 확보';
    const count=b.bag.brine+b.bag.quartz;
    const label=goal.label+'  /  ';
    if(count<goal.count)return label+'시료 회수 '+count+'/'+goal.count;
    if(!scanUnlocked(b,goal))return label+(b.slo?'첫 필수 구역 보상 필요':(goal.wave+1)+'차 중보스 격파 필요');
    return label+'성분 분석 '+Math.floor((log?.elapsed||0)*10)+'%';
  }
  function reports(b){
    if(!reportReady(b))return [];
    return b.swarm.intel.keys.map(key=>{
      const point=key.endsWith('/vent')?FieldKit.vent:{x:12,y:PlanetSurface.creek(12)};
      return {key,x:point.x,y:point.y};
    });
  }
  // These coordinates are in the combat map's ground plane, in metres.
  const zones=[
    [],
    [{x:17,y:12,r:2.6,ice:true},{x:30,y:16,r:2.25,ice:true}],
    [{x:16,y:16,r:2.7,offset:0},{x:24,y:10,r:2.35,offset:2.4},{x:31,y:14,r:2.7,offset:4.8}],
    []
  ];
  function eruption(zone,clock){
    const phase=(clock+zone.offset)%7.2;
    return {warning:Math.max(0,Math.min(1,(phase-5)/1.35)),power:Math.max(0,Math.sin(Math.PI*Math.max(0,phase-6.35)/.85))};
  }
  function terrain(b,dt){
    for(const z of zones[b.swarm.leg]){
      const push=z.ice?0:eruption(z,b.swarm.clock).power;
      if(!z.ice&&!push)continue;
      for(const e of b.enemies){
        if(e.chief||e.dash||e.hp<=0)continue;
        const dx=e.x-z.x,dy=e.y-z.y,d=Math.hypot(dx,dy);
        if(d>=z.r)continue;
        if(z.ice)e.frostUntil=Math.max(e.frostUntil||0,b.time+.25);
        else{
          const step=dt*push*8;
          e.x+=step*(d?dx/d:1);e.y+=step*(d?dy/d:0);
        }
      }
    }
  }
  // Only depleted shields can draw emergency power from recovered samples.
  // The unmodified kit can divert more charge to the suit.
  function recoveryRate(k){
    if(k.meleeId==='gravity'||k.ranged==='nova')return 2;
    return !k.coil&&!k.meleeId&&!k.heavySelected&&!k.echo&&['pulse','scatter'].includes(k.ranged)?3:1;
  }
  function recover(b,amount){
    const early=b.swarm.leg>0&&b.rules?.tier==='easy';
    const ceiling=early?32:45,units=early?14:10;
    if(b.kit.shield>=ceiling||b.rules?.drain)return;
    const charge=(b.swarm.recycle||0)+amount;
    b.swarm.recycle=charge%units;
    b.kit.shield=Math.min(ceiling,b.kit.shield+recoveryRate(b.kit)*Math.floor(charge/units));
  }
  // Keep transient callbacks and scene pointers out of localStorage. Sets hold
  // references to live actors, so save their indices instead of cloning actors.
  function checkpointZone(b){
    delete b.zoneEntry;
    b.zoneEntry=battleSnapshot(b);
  }
  function retryZone(fresh,failed){
    const entry=failed.zoneEntry;
    if(!entry||failed.mode!=='lost')return false;
    const patrol=entry.slo?.active&&entry.slo.active.id===failed.slo?.active?.id;
    // A pilot can exhaust oxygen on the way back to the ship too. Only
    // restore the last banked reward, not pickups from the failed journey.
    const roam=entry.mode==='roam'&&entry.slo&&failed.slo&&!entry.slo.active&&!failed.slo.active&&
      entry.slo.completed===failed.slo.completed&&entry.swarm.leg===failed.swarm.leg;
    const wave=!entry.slo&&!failed.slo&&entry.mode==='combat'&&entry.swarm?.leg>0&&
      entry.swarm.leg===failed.swarm?.leg&&entry.swarm.wave>0&&entry.swarm.wave===failed.swarm.wave;
    if(!patrol&&!wave&&!roam)return false;
    resumeBattle(fresh,entry);
    fresh.kit.region=failed.kit.region;
    fresh.zoneEntry=entry;
    fresh.kit.durability=Math.max(75,fresh.kit.durability);
    fresh.kit.health=Math.max(75,fresh.kit.health);
    fresh.kit.shield=100;
    // An empty checkpoint used to make the same death unavoidable. Allow
    // one sprint through the reinforcement window and a 45 s cleanup.
    const window=wave?encounters[entry.swarm.leg].seconds[entry.swarm.wave]:90;
    fresh.kit.air=Math.max(fresh.kit.air,Math.ceil(window*1.6)+45);
    return true;
  }
  function battleSnapshot(b){
    const volleys=[];
    const {hp,supply,...data}=b;
    const swarm={...b.swarm,chief:undefined,bolts:b.swarm.bolts.map(ray=>{
      if(!volleys.includes(ray.volley))volleys.push(ray.volley);
      return {...ray,limit:ray.limit-[...ray.pierced].filter(e=>!b.enemies.includes(e)).length,volley:volleys.indexOf(ray.volley)};
    })};
    const json=JSON.stringify({...data,swarm,volleys},function(key,value){
      // Only the field kit's sample Map and region are external. Weapon
      // trails also use "samples" for their time-stamped tip positions.
      if(key==='gasBattle'||this===b.kit&&(key==='samples'||key==='region'))return undefined;
      if(value instanceof Set)return {actors:[...value].map(e=>b.enemies.indexOf(e)).filter(i=>i>=0)};
      return value;
    });
    return JSON.parse(json);
  }
  function resumeBattle(b,saved){
    const {kit,volleys,...data}=structuredClone(saved);
    Object.assign(b.kit,kit); // b.hp closes over the original kit
    Object.assign(b,data);
    const s=b.swarm;
    // Before scoped serialization, a saved trail could be {start} alone.
    for(const trace of s.personal?.traces||[])if(trace&&!Array.isArray(trace.samples))trace.samples=[];
    // JSON loses the shared site identity used to release a patrol seal.
    if(b.slo?.active)b.slo.active=b.slo.zones.find(z=>z.id===b.slo.active.id);
    s.chief=b.enemies.find(e=>e.chief)||null;
    const actors=ref=>new Set(ref.actors.map(i=>b.enemies[i]));
    if(s.sweep)s.sweep.hits=actors(s.sweep.hits);
    if(s.ring)s.ring.hits=actors(s.ring.hits);
    for(const ray of s.bolts){
      ray.pierced=actors(ray.pierced);
      ray.volley=volleys[ray.volley];
    }
    // Delayed groups and pulses already in flight share one trigger's hit budget.
    if(s.firing){
      const volley=volleys.find(v=>v.id===s.firing.volley.id);
      if(volley)s.firing.volley=volley;
    }
    b.g.gasBattle=b;
  }
  const recipes={
    buffer:{brine:100,quartz:10},
    repair:{brine:40,quartz:12}
  };
  function craft(v,p,id,commit=false){
    const cost=recipes[id],hold=v.hold;
    if(!cost||!v.fights[v.leg])return false;
    if(id==='buffer'&&(v.buffer||v.leg>=route.length-1))return false;
    if(id==='repair'&&p.hull>=100)return false;
    if(!(hold.brine>=cost.brine&&hold.quartz>=cost.quartz))return false;
    if(commit){
      hold.brine-=cost.brine;hold.quartz-=cost.quartz;
      if(id==='buffer')v.buffer=true;
      else p.hull=Math.min(100,p.hull+30);
    }
    return true;
  }
  function fresh(){
    return {leg:0,seconds:0,hold:{},fights:[],dock:null,stores:{},pending:[],mods:{},attempts:0};
  }
  function restore(data){
    if(!data||!Number.isInteger(data.leg)||!route[data.leg]||!Array.isArray(data.fights)||
       data.fights.length<data.leg||data.fights.length>data.leg+1)return fresh();
    return {...fresh(),...data};
  }
  // A return to Neve reuses the four completed defenses, with no fifth wave.
  const displaced=state=>state.crises?.slo?.phase==='lost';
  const port=v=>v.freePort|| (v.atHaven?'neve':route[v.leg]);
  const nextPort=(v,state)=>v.freePort||v.atHaven?undefined:route[v.leg+1]||
    (displaced(state)&&v.leg===3&&state.ruinIntel?'neve':undefined);
  function arrive(v,state,site){
    if(v.journey&&task(v,state)==='done'&&site!==port(v)&&route.includes(site)){
      v.freePort=site;return true;
    }
    if(site===port(v)||site!==nextPort(v,state))return false;
    if(v.leg===3)v.atHaven=true;
    else v.leg++;
    return true;
  }
  function task(v,state){
    if(v.freePort)return 'done';
    const record=key=>state.assays.find(r=>r.key===key);
    const lost=state.crises?.slo?.phase==='lost';
    if(lost&&!v.leg)return 'depart';
    if(lost&&v.leg===route.length-1){
      if(v.atHaven)return state.ruinSold?'done':'trade';
      if(!v.fights[3])return 'defend';
      if(!state.ruinRelay)return 'relay';
      return state.ruinIntel?'depart':'vault';
    }
    if(!v.leg){
      if(!record('slo/liquid'))return 'liquid';
      if(!state.sold||!record('slo/liquid').sold)return 'trade';
    }else if(v.leg===1){
      if(!record('neve/liquid'))return 'liquid';
      if(!record('neve/vent'))return 'vent';
      if(!record('neve/vent').sold)return 'trade';
    }else if(v.leg===2){
      if(!record('neve/liquid')?.sold)return 'trade';
      if(!record('tal/vent'))return 'vent';
    }else{
      return state.convoySold&&record('tal/vent')?.sold?'done':'trade';
    }
    return 'depart';
  }
  function clearance(v,state,site,mods){
    if(site===port(v))return '';
    if(!(v.journey&&route.includes(site)&&task(v,state)==='done')&&(!site||site!==nextPort(v,state)||task(v,state)!=='depart'||!v.fights[v.leg]))return '현재 항구의 조사를 먼저 마치세요.';
    if(site==='neve'&&(!mods.thermal||!mods.cryo))return '극저온 단열층과 단열 호스를 모두 장착하세요.';
    if(site==='tal'&&!mods.pressure)return '내압 관절을 장착하세요.';
    return '';
  }
  function time(seconds){
    return Math.floor(seconds/60)+'분 '+String(Math.floor(seconds%60)).padStart(2,'0')+'초';
  }
  // The short run uses the normal first contract, including its departure checks.
  function cycleProgress(state){
    const v=state.voyage,water=state.assays.find(a=>a.key==='slo/liquid');
    const fight=v.fights[0],scans=state.samples.length;
    const sales=Number(!!state.sold)+Number(!!water?.sold);
    const stage=scans<2&&state.crises?.slo?.phase!=='lost'?0:!v.dock?1:!fight?2:sales<2&&state.crises?.slo?.phase!=='lost'?3:v.completed?5:4;
    // A hull-specific observation earns money but cannot replace either required receipt.
    const special=state.specialSold?(state.payments?.specialSold??0):0;
    const earned=(state.sold?state.payments?.sold??120:0)+(water?.sold?water.paid??0:0)+special;
    return {stage,scans,sales,fight,water,special,earned};
  }
  function finishCycle(state,destination,mods){
    const v=state.voyage;
    if(displaced(state)||destination!=='neve'||cycleProgress(state).stage!==4||clearance(v,state,destination,mods))return false;
    v.completed=true;
    return true;
  }
  return {port,nextPort,arrive,cycleProgress,finishCycle,encounters,survey,surveyText,reportReady,reports,recipes,craft,battleSnapshot,resumeBattle,checkpointZone,retryZone,route,titles,forms,zones,eruption,terrain,recoveryRate,recover,fresh,restore,task,clearance,time};
})();
