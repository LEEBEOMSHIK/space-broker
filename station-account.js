// One account per browser profile. A voyage has its own operating cash.
const StationAccount=(()=>{
  const slot='origin-orbit.station.v1';
  const costs={drive:[90,180,350],plate:[110,210,400],focus:[140,260,480],rack:[60,120,220],collector:[100,200,360]};
  const access={
    flight:[['A','B','C'],['D','F','G','H'],['I','J','K','L']],
    crew:[['rush','gun','well'],['bot','matter','wall'],['life','time']]
  };
  const programs={
    flight:[[80,1,120],[160,2,240]],
    crew:[[70,1,120],[140,2,240]],
    arsenal:[[60,1,90],[120,2,180]]
  };
  const weaponPrices=[45,85,150];
  const modules={atlas:[80,1],lens:[140,1],jump:[240,2]};
  function installed(a,id){
    const parts=a.ships[id]?.interstellar;
    if(!a.board.matched||!unlocked(a,id)||!Array.isArray(parts)||!parts.includes('atlas'))return [];
    return Object.keys(modules).filter(k=>parts.includes(k));
  }
  function develop(id,part){
    const a=read();
    if(!a.board.matched||!validCraft(id)||!unlocked(a,id)||!Object.hasOwn(modules,part))return null;
    const parts=installed(a,id),[cost,data]=modules[part];
    if(parts.includes(part)||(!parts.length&&part!=='atlas')||a.balance<cost||a.research.data<data)return null;
    a.balance-=cost;a.research.data-=data;
    (a.ships[id]??={}).interstellar=[...parts,part];
    return save(a);
  }
  // The receiver, not the origin of the sample, identifies the commission.
  const orders={
    slo:{key:'slo/liquid',bonus:35},
    neve:{key:'neve/vent',bonus:70},
    tal:{key:'neve/liquid',bonus:110}
  };
  const ports=Object.keys(orders);
  const earthKey='earth/coordinates';
  const earthBids={slo:640,neve:780,tal:920};
  function earthBid(v,p){
    const j=v?.journey;
    if(!ports.includes(p)||!j?.launched||!j.fit?.earthSale||v.completed||v.returning||
       j.ending||j.earth||j.trades?.some(t=>t.key===earthKey))return 0;
    return Math.round(earthBids[p]*(100+rank(j.fit.trust,p)*trustRate)/100);
  }
  const trustCap=3,trustRate=5;
  function rank(trust,p){
    return ports.includes(p)&&validAmount(trust?.[p])?Math.min(trustCap,trust[p]):0;
  }
  // A single information licence can only benefit one buyer.
  function earnsTrust(p,key){
    return ports.includes(p)&&(key===orders[p].key||p==='neve'&&key==='neve/liquid'||/^intel[ABCDFGHIJKL]$/.test(key));
  }
  function gains(v,trust){
    const seen=new Set(),result={};
    if(!v.journey?.launched||!Array.isArray(v.journey.trades))return result;
    for(const t of v.journey.trades){
      if(!t||!validAmount(t.price)||seen.has(t.key))continue;
      seen.add(t.key);
      if(earnsTrust(t.port,t.key)&&rank(trust,t.port)+(result[t.port]||0)<trustCap)
        result[t.port]=(result[t.port]||0)+1;
    }
    return result;
  }
  function selectOrder(port,expected){
    const a=read(),board=a.board;
    if(board.active!==expected||port!==null&&(!ports.includes(port)||board.paid[port]))return null;
    board.active=port;
    return save(a);
  }
  function compare(){
    const a=read(),board=a.board;
    if(board.matched||!ports.every(p=>board.plates[p]))return null;
    board.matched=true;
    return save(a);
  }
  function deliveries(v){
    const j=v.journey;
    if(!j?.launched||!Array.isArray(j.trades))return [];
    return ports.filter(p=>j.trades.some(t=>t?.port===p&&t.key===orders[p].key&&validAmount(t.price)));
  }
  function commission(v,a){
    const j=v.journey,port=j?.fit?.order;
    if(!j)return {bonus:0,plates:[]};
    if(a?.paid.includes(j.serial)){
      return a.history.find(row=>row.serial===j.serial)?.commission||{bonus:0,plates:[]};
    }
    const received=deliveries(v);
    const bonus=received.includes(port)&&!a?.board.paid[port]?orders[port].bonus:0;
    return {port,bonus,plates:received.filter(p=>!a?.board.plates[p]),trust:gains(v,a?.trust||j.fit?.trust)};
  }
  function migrate(a){
    if(!a.research){
      const old=a.history.map(r=>r.craft).concat(Object.keys(a.ships));
      a.research={data:a.sales,flight:0,crew:0,arsenal:0,legacy:[...new Set(old.filter(validCraft))],weapons:{}};
    }
    a.board??={active:null,paid:{},plates:{},matched:false};
    a.board.endings??={};
    if(!a.board.endings.visit&&a.board.arrivals){
      const prior=Object.entries(a.board.arrivals).filter(([route,r])=>['lens','jump'].includes(route)&&r)
        .sort((a,b)=>a[1].number-b[1].number)[0];
      if(prior)a.board.endings.visit={kind:'visit',route:prior[0],number:prior[1].number,craft:prior[1].craft};
    }
    a.trust=Object.fromEntries(ports.map(p=>[p,rank(a.trust,p)]));
    return a;
  }
  const validCraft=id=>typeof id==='string'&&/^[ABCDFGHIJKL]$/.test(id);
  const validAmount=n=>Number.isSafeInteger(n)&&n>=0;
  const net=receipt=>Math.max(0,receipt.cash-initialBrokerCredits);
  function empty(){
    return migrate({balance:0,earned:0,sales:0,ships:{},collector:0,paid:[],history:[]});
  }
  function read(){
    const raw=localStorage.getItem(slot);
    if(raw===null)return empty();
    const a=JSON.parse(raw);
    if(![a.balance,a.earned,a.sales].every(validAmount)||a.balance>a.earned||!a.ships||
       !Array.isArray(a.paid)||!Array.isArray(a.history))throw Error('Invalid station account');
    return migrate(a);
  }
  function save(a){
    localStorage.setItem(slot,JSON.stringify(a));
    return a;
  }
  // Pre-account saves only contain a single completed voyage.
  const settlementId=v=>v.journey.serial||'first-legacy-settlement';
  function retire(){
    const key=Expedition.slot,raw=localStorage.getItem(key),v=JSON.parse(raw)?.voyage;
    if(!v?.completed)return;
    const a=settle(v);
    if(!v.journey||!a.paid.includes(settlementId(v)))throw Error('Unsettled expedition');
    if(localStorage.getItem(key)===raw)localStorage.removeItem(key);
  }
  function settle(v){
    const a=read(),r=v.receipt;
    if(!v.completed||!r||!v.journey||!validAmount(r.cash)||!validAmount(r.sales)||!validCraft(v.craft))return a;
    const id=settlementId(v);
    const lab=a.research;
    const before=lab.legacy.length;
    // Preserve a pre-lab pilot, minor and hull when their old voyage returns.
    if(!v.journey.fit?.roster){
      for(const key of [v.craft,v.crew?.major,v.crew?.minor]){
        if(accessLevel(key)>0&&!unlocked(a,key))lab.legacy.push(key);
      }
    }
    const board=a.board,ending=v.journey.ending,prior=board.endings.sale;
    // Two old snapshots can contain the same exclusive licence under different
    // serials. Reconcile the displayed receipt too, even after a reload.
    if(ending?.kind==='sale'&&prior&&a.paid[prior.number-1]!==id&&validAmount(ending.price)){
      r.cash=Math.max(0,r.cash-ending.price);
      r.sales=Math.max(0,r.sales-1);
      v.journey.trades=(v.journey.trades||[]).filter(t=>t.key!==earthKey);
      delete v.journey.ending;
    }
    if(a.paid.includes(id))return lab.legacy.length===before?a:save(a);
    const delivery=commission(v,a),trades=v.journey.trades||[];
    for(const [p,n] of Object.entries(delivery.trust))a.trust[p]+=n;
    for(const p of delivery.plates)board.plates[p]=a.paid.length+1;
    if(delivery.bonus){
      board.paid[delivery.port]=a.paid.length+1;
      if(board.active===delivery.port)board.active=null;
    }
    const amount=net(r)+delivery.bonus;
    const route=v.journey.earth;
    const reached=route==='lens'||route==='jump';
    if(reached)(a.board.arrivals??={})[route]??={number:a.paid.length+1,craft:v.craft};
    if(reached){
      board.endings.visit??={kind:'visit',route,...(board.endings.sale?{buyer:board.endings.sale.port}:{}),craft:v.craft,number:a.paid.length+1};
    }else if(ending?.kind==='sale'&&ports.includes(ending.port)&&validAmount(ending.price)&&
       trades.some(t=>t.key===earthKey&&t.price===ending.price&&t.port===ending.port)){
      board.endings.sale??={kind:'sale',port:ending.port,price:ending.price,craft:v.craft,number:a.paid.length+1};
    }
    if(v.journey.frontier)Frontier.settle(a,v);
    lab.data+=r.sales;
    const study=progress(a,v,r.seconds,r.sales);
    a.paid.push(id);
    const finished=[];
    if(study){
      if(study.remaining>0)lab.job.remaining=study.remaining;
      else{
        for(const task of [study,study.next]){
          if(!task||task.remaining>0)break;
          lab[task.track]=task.rank;
          finished.push({track:task.track,rank:task.rank});
        }
        delete lab.job;
        if(lab.queue){
          if(study.next.remaining>0)lab.job=study.next;
          delete lab.queue;
        }
        lab.credit=!lab.job&&r.sales>0?study.excess:0;
      }
    }
    a.balance+=amount;a.earned+=amount;a.sales+=r.sales;
    a.history.unshift({number:a.paid.length,serial:id,commission:delivery,craft:v.craft,amount,sales:r.sales,seconds:r.seconds,
      ...(reached?{earth:route}:{}),
      visits:r.visits.slice(),sectors:r.sectors,defenses:r.defenses,trades,
      ...(finished.length?{completed:finished[0].track}:{}),finished});
    a.history.length=Math.min(12,a.history.length);
    return save(a);
  }
  function accessLevel(id){
    return (validCraft(id)?access.flight:access.crew).findIndex(group=>group.includes(id));
  }
  function unlocked(a,id){
    const n=accessLevel(id);
    return n>=0&&(n<=a.research[validCraft(id)?'flight':'crew']||a.research.legacy.includes(id));
  }
  function study(track,expected){
    if(!Object.hasOwn(programs,track))return null;
    const a=read(),lab=a.research,rank=lab[track],plan=programs[track][rank];
    if(!plan||lab.job||rank!==expected)return null;
    const [price,data,seconds]=plan;
    if(a.balance<price||lab.data<data)return null;
    a.balance-=price;lab.data-=data;
    const credit=Math.min(60,Math.max(0,lab.credit||0));
    lab.credit=0;
    lab.job={track,rank:rank+1,seconds,remaining:seconds-credit,credit};
    return save(a);
  }
  const key=task=>task?task.track+task.rank:null;
  function nextRank(lab,track){
    return lab[track]+Number(lab.job?.track===track)+1;
  }
  // Reserve the exact next tier, even if tier I is still running.
  function reserve(track,rank,active){
    const a=read(),lab=a.research;
    if(!lab.job||lab.queue||key(lab.job)!==active||!Object.hasOwn(programs,track)||
       nextRank(lab,track)!==rank)return null;
    const plan=programs[track][rank-1];
    if(!plan)return null;
    const [price,data,seconds]=plan;
    if(a.balance<price||lab.data<data)return null;
    a.balance-=price;lab.data-=data;
    lab.queue={track,rank,price,data,seconds,remaining:seconds};
    return save(a);
  }
  function cancelReservation(track,rank){
    const a=read(),lab=a.research,q=lab.queue;
    if(!q||q.track!==track||q.rank!==rank)return null;
    a.balance+=q.price;lab.data+=q.data;
    delete lab.queue;
    return save(a);
  }
  // Preview and settlement share one timeline. A sale unlocks surplus for the
  // prepaid task, then at most 60 unused seconds can go into the next study.
  function progress(a,v,elapsed=v.seconds,sales=v.receipt?.sales??v.journey?.trades?.length??0){
    const job=a.research.job;
    if(!job)return null;
    const fit=v.journey?.fit,q=a.research.queue;
    const running=fit?.study===key(job)&&v.journey.launched&&!a.paid.includes(v.journey.serial);
    const left=job.remaining-(running&&Number.isFinite(elapsed)?Math.max(0,elapsed):0);
    const surplus=Math.max(0,-left);
    const next=q&&{...q,remaining:Math.max(0,q.seconds-(fit?.queue===key(q)&&sales>0?surplus:0))};
    const excess=Math.max(0,surplus-(next?.seconds??0));
    return {...job,remaining:Math.max(0,left),next,excess:Math.min(60,Math.floor(excess))};
  }
  function weaponLevel(a,id,index){
    return a.research.weapons[id]?.[index]||0;
  }
  function upgrade(id,index,expected){
    const a=read();
    if(!access.crew.flat().includes(id)||!unlocked(a,id)||![0,1].includes(index))return null;
    const rank=weaponLevel(a,id,index),cost=weaponPrices[rank];
    if(rank!==expected||rank>a.research.arsenal||!cost||a.balance<cost)return null;
    a.balance-=cost;
    (a.research.weapons[id]??=[0,0])[index]=rank+1;
    return save(a);
  }
  function lastSale(key){
    try{
      for(const r of read().history){
        const entry=r.trades?.find(t=>t.key===key);
        if(entry&&['slo','neve','tal'].includes(entry.port)&&validAmount(entry.price))return entry;
      }
    }catch{/* A missing station ledger must not block an in-person sale. */}
    return null;
  }
  function level(a,id,key){
    const n=key==='collector'?a.collector:a.ships[id]?.[key];
    return Number.isInteger(n)&&n>=0&&n<=3?n:0;
  }
  function buy(id,key,expected){
    if(!validCraft(id)||!Object.hasOwn(costs,key))return null;
    const a=read(),n=level(a,id,key),cost=costs[key][n];
    if(expected!==n||!cost||a.balance<cost||key!=='collector'&&!unlocked(a,id))return null;
    a.balance-=cost;
    if(key==='collector')a.collector=n+1;
    else (a.ships[id]??={})[key]=n+1;
    return save(a);
  }
  // A snapshot travels with the ship through retries, saves and planet changes.
  function fit(a,id,crew){
    const lab=a.research,job=lab.job;
    const roster=access.crew.flat().filter(k=>unlocked(a,k)||k===crew?.major||k===crew?.minor);
    return {craft:id,roster,weapons:structuredClone(lab.weapons),study:key(job),queue:key(lab.queue),order:a.board.active,
      archived:ports.filter(p=>a.board.plates[p]),trust:{...a.trust},interstellar:installed(a,id),
      ...(a.board.endings.sale?{earthBuyer:a.board.endings.sale.port}:{}),
      returned:a.paid.length>0,earthVisited:!!a.board.endings.visit,
      matched:!!a.board.matched,earthSale:!!a.board.matched&&!a.board.endings.sale,
      drive:level(a,id,'drive')*4,plate:level(a,id,'plate')*8,
      focus:level(a,id,'focus')*5,rack:level(a,id,'rack')*2,collector:level(a,id,'collector')*.5};
  }
  function embark(v,belt){
    if(!v.journey)return;
    if(!v.journey.launched||!v.journey.fit){
      try{v.journey.fit=fit(read(),v.craft,v.crew)}catch{return}
    }
    belt.stationFit=v.journey.fit;
  }
  return {slot,read,settle,retire,net,costs,level,buy,fit,embark,lastSale,orders,selectOrder,compare,deliveries,commission,
    rank,trustCap,trustRate,gains,earnsTrust,modules,installed,develop,earthBid,earthKey,earthBids,
    empty,access,accessLevel,unlocked,programs,study,key,nextRank,reserve,cancelReservation,progress,weaponLevel,weaponPrices,upgrade};
})();
