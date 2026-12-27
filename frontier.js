// Persistent discoveries live in the station ledger. A voyage snapshots them once.
const Frontier=(()=>{
  const ports=['slo','neve','tal'];
  const worlds={
    slo:{name:'슬로',guild:'나루 급수 조합',chart:'범람원 지하수 지도',value:84,
      weather:['수위 하강','염류 범람'],boss:'나루의 조수핵',tip:'밀려오는 물결 사이로 이동하세요.',
      reply:'옛 물길 아래에 우물이 남아 있었어요. 아이들이 물통을 두고 학교에 갑니다.'},
    neve:{name:'네브',guild:'관측 연합',chart:'빙하 균열의 진동 기록',value:112,
      weather:['극야','빙정 폭풍'],boss:'빙하의 쌍날',tip:'두 번 연속 돌진합니다. 첫 돌진 뒤에 멈추지 마세요.',
      reply:'빙판이 갈라지기 전에 관측소를 옮겼습니다. 망원경도, 야간 근무자도 무사합니다.'},
    tal:{name:'탈',guild:'수송 길드',chart:'감압 통로 기압표',value:140,
      weather:['정압기 점검','압력 역전'],boss:'분지의 압력종',tip:'기압 파동이 넓게 퍼집니다. 바깥쪽 틈으로 빠지세요.',
      reply:'격벽을 열 시간이 생겼어요. 마지막 수송선까지 안전하게 지나갔습니다.'}
  };
  const encounters=[
    ['조난 호출','구명정으로 가는 길이 파편에 막혔습니다.','선체 −8 · 중계기 / 자료 1','구조정의 중계기가 함선에 연결됐습니다.'],
    ['무인 화물선','봉인된 화물칸을 열려면 석영을 태워야 합니다.','석영 −2 · 가속 코일','화물칸에서 과열되지 않은 가속 코일을 건졌습니다.'],
    ['사략선의 거래','밀수꾼이 항로를 지나는 대가로 장갑판을 요구합니다.','선체 −12 · 가속 코일','밀수꾼은 약속대로 코일을 보냈습니다.'],
    ['떠돌이 수리공','남는 염수를 정비선의 냉각수로 교환할 수 있습니다.','염수 −2 · 선체 +25 · 중계기','정비선이 주파수를 공유합니다.'],
    ['무명의 유산','신호가 끊긴 관측소에서 두 장치가 동시에 응답합니다.','선체 −15 · 두 장치 모두','사라진 항해자의 마지막 좌표를 복원했습니다.']
  ];
  function hash(s){
    let n=2166136261;
    for(const c of s)n=Math.imul(n^c.charCodeAt(0),16777619);
    return n>>>0;
  }
  function ledger(a){
    return a.network??={published:[],facilities:[],wrecks:0,rescues:0,leaks:0,rare:0};
  }
  function start(v,a){
    const j=v.journey;
    if(!j?.launched||v.completed||v.returning||j.frontier)return j?.frontier;
    const old=ledger(a),seed=hash(j.serial||'legacy');
    j.frontier={version:1,seed,urgent:ports[seed%3],public:[...old.published],built:[...old.facilities],
      scans:{},choices:{},log:[],rescue:0,rare:0,loss:0,archive:Math.min(3,old.wrecks),kit:[],intel:0,
      escort:old.rescues>0,ruin:old.rare>0};
    const f=j.frontier;
    expedition(f,old);
    if(f.escort)log(f,'구조정 통신사 소하 · 이번 항해에서 첫 조우 피해를 최대 6만큼 막아 드릴게요.');
    if(f.ruin)log(f,'이전 항해에서 복원한 관측소의 설계도가 정거장 연구실에 보관돼 있습니다.');
    return f;
  }
  const active=v=>!v?.completed&&!v?.returning&&v?.journey?.launched&&v.journey.frontier;
  const weather=(f,p)=>Number(p===f.urgent);
  function event(v){
    const f=active(v),j=v?.journey,r=j?.route;
    if(!f||r.mode!=='map'||j.ending||r.deepLeg||r.path.at(-1)==='flag'||r.rewards.length%2)return;
    const key=j.sectors+'/'+r.rewards.length+'/'+j.visits.length;
    if(f.choices[key])return;
    const roll=hash(f.seed+'@'+key);
    const id=roll%13===0?4:roll%4;
    const hit=Math.max(0,[8,0,12,0,15][id]-(f.escort?6:0));
    const lines=encounters[id].slice();
    if(f.escort&&hit)lines[2]=lines[2].replace(/선체 −\d+/,'소하 지원 · 선체 −'+hit);
    return {key,id,lines,hit};
  }
  function log(f,msg){
    f.revision=(f.revision||0)+1;f.log.unshift(msg);f.log.length=Math.min(12,f.log.length);
    return msg;
  }
  function tune(v,b){
    const f=v.journey.frontier;
    b.relay=f.kit.includes('relay');b.coilBoost=f.kit.includes('coil');
    b.echoRound=b.relay&&b.coilBoost;
    b.blackBox=f.archive;
    const a=expedition(f),has=k=>a.gear.includes(k);
    b.sprintDrive=has('vector')?(b.coilBoost?1.18:1.10):1;
    b.rackCycle=has('barrage')?(has('vector')?.58:.8):1;
    b.shellGuard=has('shell')?(has('cell')?.82:.9):1;
    b.prismPower=has('prism')?(b.relay?1.18:1.09):1;
    b.echoPeriod=has('prism')&&b.echoRound?3:4;
  }
  // One side contract per flight. Only flying through an exit commits a sector.
  const devices={
    vector:['벡터 노즐','최고 속도 +10%','가속 코일과 함께 +18%'],
    barrage:['분할 급탄기','미사일 재장전 시간 −20%','벡터 노즐과 함께 −42%'],
    shell:['편광 장갑','선체 피해 −10%','축전 셀과 함께 −18%'],
    cell:['축전 셀','전투 시료 12개마다 보호막 +3','편광 장갑과 함께 8개마다 +3'],
    tether:['견인 렌즈','지상 회수 반경 +1.4 m','축전 셀과 함께 +2.4 m'],
    prism:['분광 격자','대함 피해 +9% · 현상 측정 시간 절반','중계기와 함께 +18% · 공명탄 주기 3발']
  };
  const missions={
    convoy:['실종된 선단','교전 구역 두 곳을 돌파해 선단의 발신기를 찾으세요.',2],
    drift:['유령 주파수','구역 세 곳의 출구를 통과해 간섭파를 삼각 측량하세요.',3],
    salvage:['무인 구조정','전투 없이 통과할 수 있는 구역의 출구에서 구조 신호를 회수하세요.',1]
  };
  const phenomena={
    slo:['역류하는 염수','염수 이동 시각표','물결 위에서 시료를 더 멀리서 끌어옵니다.',65],
    neve:['빙정 응결','빙정 응결 온도 분포','빙정 안의 일반 적은 이동이 느려집니다.',90],
    tal:['감압 분출','감압 분출 주기','맥동이 일반 적을 바깥으로 밀어냅니다.',115]
  };
  function expedition(f,old={}){
    return f.arc??={blueprints:[...(old.blueprints||[])],published:[...(old.observations||[])],
      gear:[],samples:{},completed:0,offers:[],legacy:false};
  }
  function track(v){
    const f=active(v);
    if(!f)return;
    const a=expedition(f),j=v.journey,r=j.route,leg=j.sectors;
    const mission=a.mission?.leg===leg?a.mission:null;
    const options=[];
    if(!mission&&!j.ending&&!r.deepLeg&&r.mode==='map'&&r.graph&&r.path.at(-1)!=='flag'){
      // Check reachable branches, including asymmetric forks, without revealing their locations.
      const visited=new Set(),todo=[...r.graph[r.path.at(-1)].next];
      const battles=new Set(),layers=new Set();let quiet=false;
      for(const id of todo){
        if(visited.has(id)||id==='slo')continue;
        visited.add(id);
        const node=r.graph[id];layers.add(node.depth);
        if(node.foes.length)battles.add(node.depth);else quiet=true;
        todo.push(...node.next);
      }
      if(battles.size>=2)options.push('convoy');
      if(layers.size>=3)options.push('drift');
      if(quiet)options.push('salvage');
      options.sort((x,y)=>hash(x+f.seed+leg)-hash(y+f.seed+leg));
    }
    return {a,mission,options:options.slice(0,2),leg};
  }
  function select(v,b,cmd){
    const t=track(v);
    if(!t)return false;
    const {a,options,leg}=t,f=v.journey.frontier,r=v.journey.route;
    const [action,id]=cmd.split('/');
    if(action==='track'&&options.includes(id)){
      a.mission={id,leg,count:0,last:r.rewards.length};
      log(f,missions[id][0]+' · '+missions[id][1]);return true;
    }
    if(!Object.hasOwn(devices,id)||a.gear.includes(id))return false;
    if(action==='inherit'&&a.blueprints.length>=3&&a.blueprints.includes(id)&&!a.legacy&&
        r.mode==='map'&&leg===0&&r.rewards.length===0){
      a.legacy=true;
    }else if(action==='take'&&a.offers[0]?.includes(id)){
      a.offers.shift();
    }else return false;
    a.gear.push(id);tune(v,b);
    log(f,devices[id][0]+' 장착 · '+devices[id][1]);
    return true;
  }
  function reward(f,reason){
    const a=expedition(f),taken=new Set([...a.gear,...a.offers.flat()]);
    const available=Object.keys(devices).filter(k=>!taken.has(k));
    const seed=f.seed+'/'+reason+'/'+a.completed;
    available.sort((x,y)=>hash(seed+x)-hash(seed+y));
    if(!available.length){f.intel++;log(f,reason+' · 중복 설계 분석 자료 +1');return}
    a.offers.push(available.slice(0,2));
    log(f,reason+' · 항해 수첩에서 희귀 장치를 선택하세요.');
  }
  function exit(v){
    const f=active(v),r=v.journey.route;
    if(!f||r.mode!=='map'||!r.rewards.length)return;
    const {mission:m,a}=track(v);
    if(!m||m.done||m.last>=r.rewards.length)return;
    m.last=r.rewards.length;
    const hostile=r.graph[r.path.at(-1)].foes.length>0;
    if(m.id==='drift'||(m.id==='convoy')===hostile)m.count++;
    if(m.count>=missions[m.id][2]){
      m.done=true;a.completed++;reward(f,missions[m.id][0]);
    }else if(r.path.at(-1)==='flag'){
      m.failed=true;log(f,missions[m.id][0]+' · 신호 소실. 다음 항로에서 새 작전이 열립니다.');
    }else log(f,missions[m.id][0]+' · '+m.count+' / '+missions[m.id][2]);
    return f.log[0];
  }
  function field(v,p){
    const f=active(v),a=expedition(f);
    // Publications made on this leg only go online with the next departure.
    const linked=a.published.filter(k=>a.samples[k]?.status!=='share').length;
    return {port:p,storm:p===f.urgent,seed:f.seed,gear:[...a.gear],calibrated:linked===ports.length,accuracy:linked,
      surveyed:!!a.samples[p]||a.published.includes(p),progress:0};
  }
  function returnSample(v,front){
    const f=active(v),p=front?.port;
    if(!f||!front?.collected||!ports.includes(p))return false;
    const a=expedition(f);
    if(a.samples[p]||a.published.includes(p))return false;
    a.samples[p]={status:'ready'};
    reward(f,phenomena[p][1]);return true;
  }
  function value(v,p){
    const f=active(v);
    if(!f||f.arc?.samples[p]?.status!=='ready')return 0;
    return Math.round(phenomena[p][3]*(1+weather(f,p)*.35+(v.journey.fit?.trust?.[p]||0)*.05));
  }
  function deliver(v,p,mode){
    const price=value(v,p);
    if(!price||!['sell','share'].includes(mode))return false;
    const f=active(v),a=f.arc,s=a.samples[p],name=phenomena[p][1];
    if(mode==='sell'){
      s.price=price;s.status='sold';
      (v.journey.trades??=[]).push({key:'weather/'+p,port:p,price,name});
      log(f,name+' · '+price+' 아크 입금');
    }else{
      s.status='share';a.published.push(p);
      log(f,worlds[p].guild+'에 관측값 전달 · 다음 항해부터 지역 자료 공개');
    }
    return true;
  }
  // Use recovered hull metals at a stop, before the next sector snapshot.
  function patchQuote(v,b,p){
    const f=active(v),j=v?.journey,c=b?.cargo;
    if(!f||!c||!p||j.route.mode!=='map'||!j.route.rewards.length||
       f.patched===j.sectors||!(p.hull>0&&p.hull<=50))return;
    if(![c.합금??0,c.철니켈??0].every(n=>Number.isSafeInteger(n)&&n>=0))return;
    const price=6,metal=(c.합금||0)+(c.철니켈||0);
    return {metal,price,hull:Math.min(25,65-p.hull)};
  }
  function patch(v,b,p){
    const q=patchQuote(v,b,p);
    if(!q||q.metal<q.price)return false;
    const c=b.cargo,take=Math.min(c.철니켈||0,q.price);
    c.철니켈=(c.철니켈||0)-take;c.합금=(c.합금||0)-(q.price-take);
    p.hull+=q.hull;
    const f=v.journey.frontier;f.patched=v.journey.sectors;
    log(f,'외판 응급 보수 · 선체 +'+Math.round(q.hull)+' · 다음 행성으로 출발하면 다시 사용 가능');
    return true;
  }
  function choose(v,b,p,key,action){
    const ev=event(v),f=active(v);
    if(!ev||ev.key!==key||!['take','pass','strip'].includes(action))return false;
    const id=ev.id;
    if(action==='take'){
      const hit=ev.hit,mat=id===1?'quartz':id===3?'brine':null;
      if(p.hull<=hit||mat&&!(v.hold[mat]>=2))return false;
      if(mat)v.hold[mat]-=2;
      if(hit&&f.escort)f.escort=false;
      p.hull=Math.min(100,p.hull-hit+(id===3?25:0));
      if(id===0){f.rescue++;f.intel++}
      if(id===4)f.rare++;
      for(const mod of id===4?['coil','relay']:[id===0||id===3?'relay':'coil']){
        if(!f.kit.includes(mod))f.kit.push(mod);
        else f.intel++;
      }
      log(f,ev.lines[3]);
    }else if(action==='strip'){
      v.hold.quartz=(v.hold.quartz||0)+2;v.hold.brine=(v.hold.brine||0)+2;
      log(f,'주변 잔해 회수 · 석영 +2 / 염수 +2');
    }else log(f,ev.lines[0]+' · 통과');
    f.choices[key]=action;tune(v,b);return true;
  }
  function loss(v){
    const f=active(v),r=v.journey.route;
    if(f&&r.mode==='lost'&&!r.recorder){
      r.recorder=true;
      f.loss=Math.min(3,f.loss+1);
      log(f,'격추 기록 회수 · 귀환 정산 후 다음 항해부터 방호 보정 (최대 3단계)');
    }
  }
  function record(v,p,source){
    const f=active(v);
    if(!f||!ports.includes(p)||f.scans[p]||f.public.includes(p))return false;
    f.scans[p]={source,status:'ready'};
    log(f,worlds[p].chart+' · 현지 상인에게 제시 가능');
    return true;
  }
  function ready(v,p){
    const f=active(v);
    return !!f&&f.scans[p]?.status==='ready';
  }
  function quote(v,p){
    if(!ready(v,p))return 0;
    const f=active(v);
    return Math.round(worlds[p].value*(1+weather(f,p)*.35+(v.journey.fit?.trust?.[p]||0)*.05));
  }
  function trade(v,p,mode){
    if(!ready(v,p)||!['sell','bid','share'].includes(mode))return false;
    const f=active(v),s=f.scans[p],value=quote(v,p);
    s.status=mode;
    if(mode==='share'){
      f.public.push(p);log(f,worlds[p].reply);
    }else if(mode==='bid'){
      s.reserve=value;s.due=v.seconds+60;s.bids=[];
      log(f,worlds[p].chart+' · 경매 접수. 정산 전까지 60초 필요');
    }else pay(v,p,value);
    return true;
  }
  function pay(v,p,price){
    const f=active(v),s=f.scans[p];
    s.status='sold';s.price=price;
    (v.journey.trades??=[]).push({key:'atlas/'+p,name:worlds[p].chart+(s.bids?' · '+s.bids[2].name:''),port:p,price});
    log(f,worlds[p].chart+' · '+price+' 아크 입금');
  }
  function order(v,p,id){
    const f=active(v),h=v.hold;
    if(!f||!ports.includes(p)||!['probe','mill','lab'].includes(id))return false;
    const facility=id==='probe'?'probe':'mill';
    if(id!=='lab'&&!f.built.includes(facility)){
      if(!(h.quartz>=6))return false;
      h.quartz-=6;f.built.push(facility);
      log(f,(id==='probe'?'무인 탐사선 격납고':'선내 정제 시설')+' 설치 · 정산 후 유지');return true;
    }
    if(f.job)return false;
    if(id==='lab'){
      if(f.intel<1||f.kit.length===2)return false;
      f.intel--;
    }else if(id==='probe'){
      if(f.scans[p]||f.public.includes(p)||!(h.brine>=2))return false;
      h.brine-=2;
    }else{
      if(!(h.brine>=4))return false;
      h.brine-=4;
    }
    f.job={id,p,due:v.seconds+({probe:45,mill:30,lab:40})[id]};
    log(f,'선내 작업 시작 · '+worlds[p].name);return true;
  }
  function tick(v){
    const f=active(v);
    if(!f)return;
    const revision=f.revision;
    for(const p of ports){
      const s=f.scans[p];
      if(s?.status!=='bid')continue;
      const roll=hash(f.seed+'/bid/'+p);
      const leak=roll%4===0;
      const bidders=['측량선 미라','황혼 항로 조합','외곽 기상대'];
      const offers=leak?[.68,.79,.85]:[.88,1.04,1.2+roll%41/100];
      s.bids??=[];
      while(s.bids.length<3&&v.seconds>=s.due-45+s.bids.length*20){
        const i=s.bids.length,price=Math.round(s.reserve*offers[i]),name=bidders[(roll+i)%3];
        s.bids.push({name,price});
        log(f,worlds[p].name+' · '+name+' 입찰 '+price+' 아크');
      }
      if(v.seconds<s.due)continue;
      s.leak=leak;
      pay(v,p,s.bids[2].price);
      if(leak)log(f,worlds[p].name+' · 입찰자에게 사본 유출. 정산 시 신뢰 −1');
    }
    const job=f.job;
    if(job&&v.seconds>=job.due){
      delete f.job;
      if(job.id==='mill'){
        v.hold.quartz=(v.hold.quartz||0)+3;log(f,'정제 완료 · 석영 +3');
      }else if(job.id==='lab'){
        const mod=['coil','relay'].find(m=>!f.kit.includes(m));
        if(mod)f.kit.push(mod);else f.intel++;
        log(f,'분석 완료 · '+(mod==='coil'?'가속 코일':mod?'중계기':'자료 반환'));
      }else if(!record(v,job.p,'무인 탐사선')){
        f.intel++;log(f,'중복 탐사 자료를 연구에 사용합니다. 자료 +1');
      }
    }
    return f.revision!==revision?f.log[0]:null;
  }
  function amounts(v){
    const f=v?.journey?.frontier;
    const scans=[...Object.values(f?.scans||{}),...Object.values(f?.arc?.samples||{})];
    return {cash:scans.reduce((n,s)=>n+(s.price||0),0),sales:scans.filter(s=>s.status==='sold').length};
  }
  function settle(a,v){
    const f=v.journey.frontier;
    if(!f)return;
    const n=ledger(a);
    if(f.arc){
      const arc=f.arc;
      n.blueprints=[...new Set([...(n.blueprints||[]),...arc.gear])];
      n.missions=(n.missions||0)+arc.completed;
      n.observations??=[];
      for(const p of ports)if(arc.samples[p]?.status==='share'&&!n.observations.includes(p)){
        n.observations.push(p);a.research.data+=2;
      }
    }
    n.facilities=[...new Set([...n.facilities,...f.built])];
    n.wrecks=Math.min(3,n.wrecks+f.loss);n.rescues+=f.rescue;n.rare+=f.rare;
    for(const p of ports){
      const s=f.scans[p];
      if(s?.leak){a.trust[p]=Math.max(0,a.trust[p]-1);n.leaks++}
      if(s?.status==='share'&&!n.published.includes(p)){
        n.published.push(p);a.trust[p]=Math.min(3,a.trust[p]+1);a.research.data++;
      }
    }
    a.research.data+=f.intel+f.rare;
    if(n.published.length===3)a.board.endings.network??={kind:'network',number:a.paid.length+1,craft:v.craft};
  }
  return {ports,worlds,start,event,choose,tune,loss,record,ready,trade,quote,order,tick,amounts,settle,weather,
    patchQuote,patch,devices,missions,phenomena,track,select,exit,field,returnSample,value,deliver};
})();
