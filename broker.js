/* A tab keeps its brokerage ledger when the pilot changes playtest scenes. */
// The title can open a fresh passage without reloading the document.
const initialBrokerCredits=15;
let BrokerDesk=typeof Origin!=='undefined'&&(Origin.title||Origin.exclusive&&new URLSearchParams(location.search).get('scene')==='expedition')?null:createBrokerDesk();
function createBrokerDesk(){
  const $=id=>document.getElementById(id);
  const practice=typeof location!=='undefined'&&new URLSearchParams(location.search).get('scene')==='slo-run';
  const surveyRun=typeof location!=='undefined'&&new URLSearchParams(location.search).get('scene')==='slo-survey';
  const scene=typeof location!=='undefined'&&new URLSearchParams(location.search).get('scene');
  const demo=scene==='hybrid'||scene==='slo-route';
  const voyage=demo||[null,'voyage','cycle','expedition'].includes(scene);
  const planetaryTime=voyage&&scene!=='hybrid';
  const storageKey=scene==='expedition'?Expedition.slot:scene==='cycle'?'origin-orbit.cycle.v1':voyage?'origin-orbit.voyage.v1':surveyRun?'origin-orbit.slo-survey.v1':'origin-orbit.broker.v1';
  const storage=()=>(voyage||surveyRun)&&typeof localStorage!=='undefined'?localStorage:sessionStorage;
  const fresh=()=>({samples:[],assays:[],radio:[],deliveryTime:0,signatureReader:false,sold:false,contact:false,source:'',compared:false,reportSold:false,field:false,fieldSold:false,drive:false,shipLaser:false,coil:false,wreck:false,water:false});
  const specialties={
    A:{name:'슬로 요격기 근접 통과 지점과 속도',price:76,
      line:'요격기 옆을 통과할 때 위치와 속도를 쟀어요. 실제 비행 자료입니다.',
      reply:'우리 특급선도 그 지점을 지나요. 같은 속도를 낼 수 있는지 확인해 보죠.'},
    B:{name:'슬로 요격 신호와 주변 반사파의 구분 자료',price:72,
      line:'요격기와 주변 표적에 동시에 공명파를 보냈어요. 반사 신호를 비교할 수 있습니다.',
      reply:'항로에 떠 있는 물체가 요격기인지 판단할 때 쓰겠어요.'},
    C:{name:'슬로 파편대의 천연 자원 조성',price:84,
      line:'서로 다른 천연 파편을 회수해서 성분을 대조했어요. 두 종류 모두 확인했습니다.',
      reply:'채집선에 어떤 처리 설비를 실을지 정할 수 있겠군요.'},
    D:{name:'슬로 인공 잔해에서 복원한 부품 목록',price:80,
      line:'회수한 인공 잔해 세 조각의 식별 표시를 맞춰 부품 목록을 복원했어요.',
      reply:'부품을 찾는 정비선들이 있어요. 인양할 가치가 있는지 먼저 알려줘야겠군요.'},
    F:{name:'슬로 공역의 충격파 전파 지점',price:90,samples:2,
      line:'두 번의 충돌에서 충격파가 퍼진 지점을 찍어 왔어요.',reply:'파편대를 지나는 선단에 간격을 넓히라고 전할게요.'},
    G:{name:'슬로 고속 항로의 요격 구간',price:80,samples:4,
      line:'속도를 유지한 채 네 번 접촉한 구간이에요.',reply:'특급선이 감속할 구간을 미리 알 수 있겠네요.'},
    H:{name:'슬로 외곽 요격기의 원거리 위치',price:85,samples:1,
      line:'멀리서 관측한 요격기 위치를 확인했어요.',reply:'관측소가 놓친 경계 구역부터 살펴볼게요.'},
    I:{name:'슬로 근거리 포위 지점',price:70,samples:2,
      line:'코앞까지 들어온 요격기를 두 번 포착한 곳이에요.',reply:'화물선은 여기서 선회할 공간을 남겨야겠군요.'},
    J:{name:'슬로 교차광 관측 좌표',price:80,samples:3,
      line:'양쪽 돛에서 보낸 빛이 세 번 닿았어요. 마지막 접촉 좌표입니다.',reply:'우리 돛의 정렬을 확인할 때 쓰겠어요.'},
    K:{name:'슬로 연속 접촉 구간',price:80,samples:5,
      line:'연속으로 보낸 신호 중 다섯 번 반응이 온 위치예요.',reply:'중계 신호가 닿는 구간과 대조해 볼게요.'},
    L:{name:'슬로 추적 신호 수신 지점',price:90,samples:5,
      line:'수신판이 요격기의 방향을 잡은 뒤 다섯 번 접촉했어요.',reply:'항로를 벗어나는 신호까지 잡을 수 있는 곳이군요.'}
  };
  function validIntel(r){
    if(!r||!Object.hasOwn(specialties,r.id)||![r.x,r.y,r.z,r.count].every(Number.isSafeInteger))return false;
    if(r.id==='C')return r.count===2&&Array.isArray(r.materials)&&r.materials.length===2&&
      new Set(r.materials).size===2&&r.materials.every(m=>salvageTypes.some(t=>t.mineral&&t.resource===m));
    return r.id==='A'?r.count>=220:r.id==='B'?[2,3].includes(r.count):r.count===(specialties[r.id].samples||3);
  }
  function recordSpecial(r){
    if(!voyage||state.special||state.voyage.craft!==r?.id||!validIntel(r))return false;
    state.special={...r};store();return true;
  }
  function specialTitle(){return specialties[state.special?.id]?.name||''}
  function details(){
    const r=state.special;
    const measurement={A:OrbitNav.velocity(r.count).toFixed(2)+' km/s',B:'동시 신호 '+r.count+'개',
      C:r.materials?.join(' + '),D:'식별 표식 '+r.count+'개'}[r.id]||'요격기 접촉 '+r.count+'회';
    return r.id+' · '+measurement+' · '+[r.x,r.y,r.z].map(v=>Math.round(v*OrbitNav.kmPerUnit)).join(' / ')+' km';
  }
  const laserCost=70;
  const readerCost=40;
  const recoverySeconds=18;
  const intakeOnline=()=>!!state.ruinSold&&state.filterTime>=recoverySeconds;
  let state=fresh(),checkpointRaw,stale=false;
  function surveyLedger(){return {fix:false,track:false,lane:false,fixSold:false,trackSold:false,laneSold:false,surveyHull:false,observations:{}}}
  if(voyage)Object.assign(state,{voyage:Voyage.fresh(),convoySold:false,ruinRelay:false,ruinIntel:false,ruinSold:false,metHeru:false});
  if(surveyRun)Object.assign(state,surveyLedger());
  try{
    const raw=!practice&&!demo&&storage().getItem(storageKey);
    if(scene==='expedition')checkpointRaw=raw;
    const saved=raw&&JSON.parse(raw);
    if(saved){
      if(voyage)state.voyage=Voyage.restore(saved.voyage);
      for(const key of Object.keys(state))if(typeof state[key]==='boolean')state[key]=saved[key]===true;
      if(surveyRun)for(const {id} of SloSurvey.receipts){
        const r=saved.observations?.[id];
        if(r?.id===id&&[r.x,r.y,...(id==='lane'?[r.left,r.right]:[])].every(Number.isFinite))state.observations[id]=r;
      }
      state.samples=RouteSurvey.restore(saved.samples);
      state.source=['merchant','relay'].includes(saved.source)?saved.source:'';
      if(voyage&&validIntel(saved.special)&&state.voyage.craft===saved.special.id){
        state.special=saved.special;
        state.specialSold=saved.specialSold===true;
      }
      for(const id of ['sold','fieldSold','reportSold','specialSold','convoySold','ruinSold']){
        const paid=saved.payments?.[id];
        if(state[id]&&Number.isSafeInteger(paid)&&paid>=0)(state.payments??={})[id]=paid;
      }
      for(const event of Array.isArray(saved.radio)?saved.radio:[]){
        if(event&&Object.hasOwn(Markets.messages,event.id)&&Number.isFinite(event.time)&&!state.radio.some(e=>e.id===event.id))
          state.radio.push({id:event.id,time:event.time});
      }
      if(saved.buyers?.sold&&Object.hasOwn(Markets.ports,saved.buyers.sold))state.buyers={sold:saved.buyers.sold};
      state.deliveryTime=Math.max(0,Number(saved.deliveryTime)||0);
      if(state.ruinSold)state.filterTime=Number.isFinite(saved.filterTime)?Math.max(0,Math.min(recoverySeconds,saved.filterTime)):0;
      for(const r of Array.isArray(saved.assays)?saved.assays:[]){
        if(r&&FieldEnvironment.byKey.has(r.key)&&Number.isFinite(r.x)&&Number.isFinite(r.y)&&!state.assays.some(a=>a.key===r.key))
          state.assays.push({key:r.key,x:r.x,y:r.y,sold:r.sold===true,paid:Number.isSafeInteger(r.paid)&&r.paid>=0?r.paid:undefined,buyer:Object.hasOwn(Markets.ports,r.buyer)?r.buyer:undefined});
      }
      if(planetaryTime)state.crises=Markets.restoreCrises(saved.crises,state);
    }
  }catch{/* A private session still supports the complete trade. */}
  if(planetaryTime&&!state.crises)state.crises=Markets.restoreCrises(null,state);
  function crisis(port='slo'){
    // Expedition.begin runs after the desk is constructed.
    if(planetaryTime&&state.voyage.journey&&!state.crises.neve)state.crises=Markets.restoreCrises(state.crises,state);
    const c=Markets.crisisStatus(state.crises,port);
    const f=state.voyage?.journey?.frontier;
    if(f&&c.phase==='shortage'&&f.urgent===port)c.seconds=Math.ceil(c.seconds/1.15);
    return c;
  }
  function waterNews(){
    const {phase,risk,diverted}=crisis();
    if(phase==='safe')return '저수조가 가득 찼어요. 이제 선착장에 빈 물통을 줄 세우지 않아도 돼요.';
    if(phase==='inbound')return '알려 주신 길로 급수선이 오고 있어요. 배가 닿으면 물을 나눌 수 있어요.';
    return '슬로 멸망도 '+risk+'%. '+(diverted?'새 취수장 덕에 시간을 벌었어요.':'원수 채취 지점을 알면 비축수를 아낄 수 있어요.')+' 급수선에 파편대 두 곳의 관측값을 보내야 해요.';
  }
  const assayPrice=r=>FieldEnvironment.prices[FieldEnvironment.byKey.get(r.key).id];
  const credits=()=>initialBrokerCredits+(state.voyage?.journey?.frontier?Frontier.amounts(state.voyage).cash:0)+(state.ruinSold?state.payments?.ruinSold??110:0)+(state.convoySold?state.payments?.convoySold??60:0)+(state.payments?.sold??120)*state.sold-80*(state.source==='merchant')+(state.payments?.reportSold??95)*state.reportSold+(state.payments?.fieldSold??65)*state.fieldSold-100*state.drive-readerCost*state.signatureReader-laserCost*state.shipLaser+
    (state.voyage?.journey?.ending?.kind==='sale'?state.voyage.journey.ending.price:0)+
    (state.specialSold?state.payments?.specialSold||0:0)+
    state.assays.reduce((sum,r)=>sum+(r.sold?(r.paid??assayPrice(r)):0),0)+
    (surveyRun?SloSurvey.receipts.reduce((sum,r)=>sum+(state[r.id+'Sold']?r.price:0),0)-(state.surveyHull?SloSurvey.price:0):0);
  const desk=$('brokerDesk'),canvas=$('observationPlate');
  let mode='a',notice='',hooks,atCounter=false,offered=null;
  const routeReady=()=>state.sold||state.samples.length===RouteSurvey.sites.length;
  const surveyRows=()=>state.samples.map((s,i)=>[RouteSurvey.sites[i].label,RouteSurvey.reading(s)]);
  const goods=[
    {name:'슬로 항로 입구와 바깥길의 파편 수',price:120,sold:'sold',ready:routeReady,reply:'입구와 바깥길을 모두 재셨군요. 다음 화물선이 어느 쪽으로 갈지 정하는 데 쓰겠습니다.'},
    {name:'갈대자리 서쪽에서 푸른 점을 다시 찾을 구역',price:95,sold:'reportSold',ready:()=>state.compared,reply:'측량선이 이 구역에서 다시 촬영할 수 있겠어요.'},
    {name:'슬로 동쪽 하천의 새 취수 지점',price:65,sold:'fieldSold',ready:()=>state.field,reply:'바뀐 물길을 확인하셨군요. 급수선에 필요한 좌표예요.'}
  ];
  const recoveryTitle='슬로 정수막 회수 좌표와 저온 재가동 절차';
  if(voyage)goods.push({name:recoveryTitle,price:110,sold:'ruinSold',port:'neve',
    ready:()=>state.ruinIntel&&state.voyage.atHaven&&crisis().phase==='lost',
    reply:'좌표만으로는 얼어붙은 막을 떼어낼 수 없었어요. 이 온도 순서대로라면 손상 없이 옮길 수 있겠군요.'});
  if(voyage)goods.push({name:'세 행성의 군집 출현 구역과 수송선 통과 시점',price:60,sold:'convoySold',
    ready:()=>state.voyage.fights.length===4,reply:'귀항길까지 확인하셨군요. 수송선이 군집을 피해서 출항할 수 있겠어요.'});
  if(voyage)for(const [id,item] of Object.entries(specialties))
    goods.push({...item,market:'intel'+id,sold:'specialSold',ready:()=>state.special?.id===id});
  function assayTitle(r){
    const s=FieldEnvironment.byKey.get(r.key),material=FieldEnvironment.materials[s.id];
    const place=s.origin.replace(' · ',' ');
    if(s.key.endsWith('/ambient'))return place+'의 조성 · '+material.formula;
    return place+'의 '+material.name+' 채취 지점';
  }
  const assayUses={
    liquidNitrogen:'검출기 냉각재를 구하는 배에 이 수로를 안내할 수 있겠군요.',
    nitrogen:'시료관 세척용 질소를 어디서 채울지 알겠군요.',
    water:'급수선이 이 좌표에서 원수를 받아 정수할 수 있겠군요.',
    carbon:'재배실에 쓸 이산화탄소를 여기서 모을 수 있겠군요.',
    air:'산소 분리기를 실은 보급선에 이곳을 알려줘야겠군요.'
  };
  const surveyGoods=()=>SloSurvey.receipts.filter(r=>state[r.id]&&!state[r.id+'Sold']).map(r=>({...r,sold:r.id+'Sold',ready:()=>state[r.id]}));
  const available=()=>(surveyRun?surveyGoods():goods.filter(item=>(!item.port||item.port===atCounter)&&item.ready()&&!state[item.sold])).concat(state.assays.filter(r=>!r.sold).map(r=>({
    assay:r,name:assayTitle(r),price:assayPrice(r),reply:assayUses[FieldEnvironment.byKey.get(r.key).id]
  })));
  const points=[{x:209,y:121},{x:348,y:153},{x:263,y:231}];
  const records={
    a:{label:'항로 관측판 A',region:'갈대자리 서쪽',date:'첫 항로 조사',station:'내 우주선 · 슬로 파편대',dot:[462,242]},
    merchant:{label:'측광 관측판 B',region:'갈대자리 서쪽',date:'항해력 218.06',station:'미라의 측광선',dot:[481,235]},
    relay:{label:'중계기 관측판 C',region:'갈대자리 서쪽',date:'항해력 218.07',station:'서쪽 관측 중계기',dot:[490,232]}
  };
  function store(){
    if(demo)return true;
    if(practice)return;
    if(stale)return false;
    try{
      const db=storage(),next=JSON.stringify(state);
      // Another tab may have advanced this same voyage or launched the next
      // one. Never let a late autosave or pagehide replace its checkpoint.
      if(scene==='expedition'&&db.getItem(storageKey)!==checkpointRaw){
        stale=true;
        return false;
      }
      db.setItem(storageKey,next);
      if(scene==='expedition')checkpointRaw=next;
      return true;
    }catch{/* A failed write keeps the previous checkpoint available for retry. */}
  }
  function received(id){return state.radio.some(event=>event.id===id)}
  function broadcast(id){
    if(received(id))return;
    state.radio.push({id,time:Date.now()});store();hooks.radio?.(id);
  }
  function radioTick(dt){
    if(atCounter||!desk.hidden||!Number.isFinite(dt)||dt<=0)return;
    const j=state.voyage?.journey;
    if(j){
      if(!j.launched||state.voyage.completed)return;
      crisis();
      if(!received('neveNeed')&&state.voyage.seconds>=45&&crisis('neve').phase==='shortage')broadcast('neveNeed');
    }
    if(surveyRun){if(!received('surveyTow'))broadcast('surveyTow');return}
    if(practice){
      if(!received('riverWater'))broadcast('riverWater');
      return;
    }
    if(!received('shortage'))broadcast('shortage');
    if(state.crises&&!state.voyage.completed){
      // Flight checkpoints save the clock. Persist milestone crossings immediately.
      for(const id of Markets.advanceCrises(state.crises,dt,j?.frontier?.urgent)){
        if(!received('talPassed')||!['talLimit','talLast'].includes(id))broadcast(id);
      }
    }
    if(state.ruinSold&&!intakeOnline()){
      const before=state.filterTime||0;
      state.filterTime=Math.min(recoverySeconds,before+dt);
      if(intakeOnline())broadcast('neveWater');
      else if(Math.floor(before/5)!==Math.floor(state.filterTime/5))store();
    }
    if(state.crises?.tal||!received('dispatched')||received('supplied'))return;
    const previous=state.deliveryTime;state.deliveryTime+=dt;
    if(state.deliveryTime>=90)broadcast('supplied');
    else if(Math.floor(previous/5)!==Math.floor(state.deliveryTime/5))store();
  }
  function star(c,x,y,r,color){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  function drawPlate(){
    const preview=mode==='preview',both=mode==='both',record=records[state.source||'merchant'];
    const current=mode==='a'?records.a:record;
    // Preview pixels are sampled at the merchant's transmitted resolution.
    canvas.width=preview?144:720;canvas.height=preview?84:420;
    const c=canvas.getContext('2d');c.scale(canvas.width/720,canvas.height/420);
    const fog=c.createRadialGradient(285,180,18,340,180,435);
    fog.addColorStop(0,'#20383d');fog.addColorStop(.63,'#11232e');fog.addColorStop(1,'#080e18');
    c.fillStyle=fog;c.fillRect(0,0,720,420);
    let seed=4325;
    const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
    for(let i=0;i<390;i++){const x=rand()*720,y=rand()*420,r=.28+rand()**4*1.8;star(c,x,y,r,'rgba(217,232,237,'+(.2+rand()*.55)+')')}
    for(const {x,y} of points){
      const halo=c.createRadialGradient(x,y,.4,x,y,12);halo.addColorStop(0,'#f9ecc5');halo.addColorStop(.18,'#d4d2b6aa');halo.addColorStop(1,'#d4d2b600');
      c.fillStyle=halo;c.fillRect(x-12,y-12,24,24);star(c,x,y,1.8,'#fff3cf');
    }
    star(c,...current.dot,preview?2.7:2.2,'#a5dceb');
    if(both){
      star(c,...records.a.dot,2.6,'#f1b37e');
      c.strokeStyle='#aedfdc99';c.setLineDash([3,3]);c.beginPath();c.moveTo(...records.a.dot);c.lineTo(...record.dot);c.stroke();c.setLineDash([]);
      for(const {x,y} of points){c.strokeStyle='#a3dec966';c.strokeRect(x-7,y-7,14,14)}
      if(state.compared){
        const left=Math.min(records.a.dot[0],record.dot[0])-24;
        const top=Math.min(records.a.dot[1],record.dot[1])-22;
        const width=Math.abs(record.dot[0]-records.a.dot[0])+48;
        const height=Math.abs(record.dot[1]-records.a.dot[1])+44;
        c.fillStyle='#66c4be16';c.fillRect(left,top,width,height);
        c.strokeStyle='#88cfc5';c.strokeRect(left,top,width,height);
        c.font='bold 15px sans-serif';c.fillStyle='#c8eee5';c.fillText('다음 관측 구역',left-8,top-12);
      }
      c.font='bold 15px sans-serif';
      c.fillStyle='#f5c397';c.textAlign='right';c.fillText('첫 사진',records.a.dot[0]-8,records.a.dot[1]+18);
      c.fillStyle='#9eebe0';c.textAlign='left';c.fillText('두 번째 사진',record.dot[0]+8,record.dot[1]-5);
    }
    c.strokeStyle='#89bcc04d';for(let x=18;x<709;x+=20){c.beginPath();c.moveTo(x,400);c.lineTo(x,400+(x%100===18?8:3));c.stroke()}
    $('plateLabel').textContent=both?'기준별 정렬 · 두 관측판':current.label;
    $('plateFormat').textContent=preview?'144 × 84 · 견본':'720 × 420 · 원본';
    $('plateCaption').textContent=both?'사진 두 장을 포개면 밝은 별 셋은 겹칩니다. 주황과 청록 표시는 같은 푸른 점이 각 사진에서 보인 자리입니다.':preview?'미라가 보낸 견본입니다. 내 사진과 같은 별 셋이 찍혔는지 비교해 보세요.':current.station+' / '+current.region+' / '+current.date;
    for(const [id,value] of [['plateA','a'],['plateB','b'],['plateBoth','both']])$(id).setAttribute('aria-pressed',String(mode===value));
  }
  function meta(rows){
    $('offerMeta').replaceChildren();
    for(const [key,value] of rows){const term=document.createElement('dt'),detail=document.createElement('dd');
      term.textContent=key;detail.textContent=value;$('offerMeta').append(term,detail)}
  }
  function button(label,callback,disabled=false,parent=$('offerActions')){
    const el=document.createElement('button');el.type='button';el.textContent=label;el.disabled=disabled;el.onclick=callback;parent.append(el);
  }
  function commit(update,text){
    Object.assign(state,update);notice=text;store();hooks.message(text);render();hooks.refresh();
  }
  function reply(text){const buyer=Markets.ports[atCounter];return {name:buyer.name,role:buyer.port+' · '+(state.voyage?.journey&&typeof StationOrders!=='undefined'?StationOrders.t(atCounter+'Faction'):buyer.role),text}}
  function supplyNews(port){
    const local=crisis(port),neve=port==='neve';
    if(local.phase==='safe')return neve?'질소 공급이 정상으로 돌아왔어요. 관측을 다시 시작했어요.':'냉각통은 도착했어요. 검출기가 안정됐습니다.';
    if(local.phase==='inbound')return (neve?'채집반이 출발했어요. ':'헤른을 보냈습니다. ')+local.seconds+'초 뒤 공급을 마칩니다.';
    if(!neve&&received('talPassed'))return '좌표를 다른 곳에 넘기셨군요. 이번에는 헤른을 보낼 수 없겠어요.';
    return (neve?'시료관에 쓸 기체 질소 분출구 위치가 필요해요.':'네브의 액체질소 수로 좌표를 주시면 수송선을 띄울 수 있어요.')+
      (local.phase==='offline'?' 가동이 멈춰서 긴급 수당은 끝났지만 아직 복구할 수 있어요.':local.bonus?' 지금은 '+local.bonus+'% 더 드려요.':'');
  }
  function pilot(text){return {name:'나',text,pilot:true}}
  function offerPhenomenon(){
    const v=state.voyage,p=atCounter,price=Frontier.value(v,p);
    if(!price||hooks.canTrade()!==p)return;
    const [phenomenon,name]=Frontier.phenomena[p];
    $('talkEvidence').textContent=name+' · '+price+' 아크';
    function pick(mode){
      if(!mode){$('talkEvidence').textContent='';topics();return}
      if(atCounter!==p||hooks.canTrade()!==p||crisis(p).phase==='lost'||price!==Frontier.value(v,p))return;
      const backup=structuredClone(v.journey.frontier),previous=v.journey.trades?.slice();
      if(!Frontier.deliver(v,p,mode))return;
      if(!store()){
        v.journey.frontier=backup;
        if(previous)v.journey.trades=previous;else delete v.journey.trades;
        Conversation.say([reply(Epilogue.t('failed'))],topics);return;
      }
      $('talkEvidence').textContent='';hooks.refresh();hooks.paid?.();
      Conversation.say([reply(mode==='sell'?name+' 매입 대금으로 '+price+' 아크를 보냈습니다.':{
        slo:'지금 바로 급수선에 밀물 시간을 알릴게요. 밤에도 배를 댈 수 있겠어요.',
        neve:'빙정이 맺히기 전에 관측대의 렌즈를 덮을 수 있겠어요.',
        tal:'다음 분출까지 남은 시간을 수송대의 헬멧에 보내겠습니다.'
      }[p])],topics);
    }
    Conversation.say([pilot(phenomenon+' 현장에서 직접 측정했습니다.'),
      reply('저희에게 팔거나 주민에게 공개할 수 있어요. 공개하면 정거장에서 연구 자료 두 개를 받지만 다시 팔 수 없습니다.')],
      ()=>Conversation.choices([['보류',()=>pick(null)],['독점 판매 · '+price+' 아크',()=>pick('sell')],['주민 공개 · 연구 자료 +2',()=>pick('share')]]));
  }
  function offerSurvey(){
    const v=state.voyage,p=atCounter,w=Frontier.worlds[p],price=Frontier.quote(v,p);
    if(!price||hooks.canTrade()!==p)return;
    $('talkEvidence').textContent=w.chart+' · '+price+' 아크';
    function pick(mode){
      if(hooks.canTrade()!==p||atCounter!==p||crisis(p).phase==='lost')return;
      const backup=structuredClone(v.journey);
      if(!Frontier.trade(v,p,mode))return;
      if(!store()){
        Object.assign(v.journey,backup);
        if(!backup.trades)delete v.journey.trades;
        Conversation.say([reply(Epilogue.t('failed'))],topics);return;
      }
      hooks.refresh();hooks.paid?.();$('talkEvidence').textContent='';
      Conversation.say([reply(v.journey.frontier.log[0])],topics);
    }
    Conversation.say([pilot(w.chart+'입니다. 누구에게 넘기는 게 좋을까요?'),
      reply('저희가 직접 사거나 60초 동안 경매에 부칠 수 있어요. 유출되면 가격은 15% 낮아지고 신뢰도 한 단계 떨어집니다.'),
      reply('마을에 무료로 공개하면 누구나 쓸 수 있어요. 정산 때 신뢰와 연구 자료를 하나씩 얻지만 이 지도는 다시 팔지 못합니다.')],()=>{
      Conversation.choices([['보류',()=>{$('talkEvidence').textContent='';topics()}],
        ['직거래 · '+price+' 아크',()=>pick('sell')],['경매 · 조기 귀환 시 유찰',()=>pick('bid')],
        ['주민에게 영구 공개',()=>pick('share')]]);
    });
  }
  function offerEarth(){
    const v=state.voyage,j=v.journey,p=atCounter,price=StationAccount.earthBid(v,p);
    if(!price||hooks.canTrade()!==p||crisis(p).phase==='lost')return;
    const t=Epilogue.t;
    $('talkEvidence').textContent=t('parcel')+' · '+price+' ARC';
    const decline=()=>{$('talkEvidence').textContent='';Conversation.say([pilot(t('hold'))],topics)};
    function confirm(){
      if(atCounter!==p||hooks.canTrade()!==p||crisis(p).phase==='lost'||StationAccount.earthBid(v,p)!==price)return;
      const failed=()=>Conversation.say([reply(t('failed'))],decline);
      try{
        const board=StationAccount.read().board;
        if(!board.matched||board.endings.sale)return failed();
      }catch{return failed()}
      const trade={key:StationAccount.earthKey,name:t('parcel'),port:p,price};
      (j.trades??=[]).push(trade);
      j.ending={kind:'sale',port:p,price,step:0};
      if(!store()){
        j.trades.pop();delete j.ending;
        return failed();
      }
      $('talkEvidence').textContent='';
      close();hooks.paid?.();hooks.refresh();hooks.ending?.();
    }
    Conversation.say([{...pilot(t('ask')),cue:'read'},{...reply(t(p)),cue:'assess'},
      {...reply(t('bid').replace('{n}',price)),cue:'bid'}],()=>{
      Conversation.choices([[t('hold'),decline],[t('deal'),()=>{
        Conversation.say([reply(t('warn'))],()=>Conversation.choices([
          [t('hold'),decline],[t('sell').replace('{n}',price),confirm]
        ]));
      }]]);
    });
  }
  function topics(){
    const needs={
      slo:state.crises?waterNews():'요즘 급수선이 자주 들어와요. 원수를 뜰 곳을 아시면 값을 더 드리죠.',
      neve:'저기 보이는 수로에서도 질소가 나요. 여긴 질소 좌표에 큰돈을 쓰는 배가 드물어요.',
      tal:received('supplied')?'냉각통은 도착했어요. 이제 액체질소 좌표는 통상가로 삽니다.':'관측소 냉각통이 비었어요. 수송선은 준비됐는데, 어디로 보낼지를 모르겠네요.'
    };
    if(state.voyage?.journey&&atCounter!=='slo')needs[atCounter]=supplyNews(atCounter);
    const ask='요즘 어떤 정보가 필요한가요?';
    const options=[[ask,()=>Conversation.say([pilot(ask),reply(needs[atCounter])],topics)]];
    if(state.voyage?.journey?.frontier&&Frontier.value(state.voyage,atCounter))
      options.push(['◇ '+Frontier.phenomena[atCounter][1]+' 제시',offerPhenomenon]);
    if(state.voyage?.journey?.frontier&&Frontier.ready(state.voyage,atCounter))
      options.push(['◇ '+Frontier.worlds[atCounter].chart+' 거래',offerSurvey]);
    for(const item of available())options.push([(jobOffer(item)?'◆ 의뢰 · ':'')+item.name+' 제시',()=>propose(item)]);
    if(state.voyage?.journey&&StationAccount.earthBid(state.voyage,atCounter))
      options.push(['✦ '+Epilogue.t('offer'),offerEarth]);
    if(surveyRun&&atCounter==='slo'&&(state.fixSold||state.trackSold)&&!state.surveyHull&&credits()>=SloSurvey.price){
      const order='쌍수신기 관측선 개조 · '+SloSurvey.price+' 아크';
      options.push([order,()=>Conversation.say([pilot('선수 양쪽을 독립 수신기로 개조하려고요.'),reply('정박 중인 배에 작업할 수 있어요. 다음엔 외곽을 옆으로 가로지르며 양쪽 신호를 비교해 보세요.')],()=>{
        Conversation.choices([['개조 의뢰 확정',()=>{
          if(hooks.canTrade()!=='slo'||state.surveyHull||credits()<SloSurvey.price)return;
          state.surveyHull=true;store();hooks.refit?.();hooks.refresh();
          Conversation.say([reply('두 수신기의 기준선을 맞췄어요. 배로 돌아가 확인해 보세요.')],topics);
        }],['다음에 할게요',topics]]);
      })]);
    }
    if(atCounter==='slo'&&!state.shipLaser){
      options.push(['함선 파쇄 레이저 장착 · '+laserCost+' 아크',()=>{
        const balance=credits();
        if(balance<laserCost){
          Conversation.say([reply('레이저 장착에는 '+laserCost+'아크가 들어요. 지금은 '+(laserCost-balance)+'아크가 더 필요하겠네요.')],topics);
          return;
        }
        Conversation.say([reply(state.voyage?'보조 파쇄 레이저를 달아 드릴까요? 기존 장비도 그대로 쓰고, L로 직접 쏘거나 일시정지 메뉴에서 자동으로 설정할 수 있어요.':'단발포 자리에 파쇄 레이저를 달아 드릴까요? 빔이 더 멀리 닿고, 발사 키를 누른 채로 파편을 계속 깰 수 있어요.')],()=>{
          Conversation.choices([['레이저 장착 확정 · '+laserCost+' 아크',()=>{
            if(state.shipLaser||hooks.canTrade()!=='slo'||credits()<laserCost)return;
            state.shipLaser=true;store();hooks.refresh();
            hooks.message('함선 파쇄 레이저 장착 · 잔액 '+credits()+' 아크');
            Conversation.say([reply('정비가 끝났어요. 다음 항해에서 시험해 보세요.')],topics);
          }],['단발포를 더 쓸게요',topics]]);
        });
      }]);
    }
    options.push(['그럼 이만 갈게요.',()=>Conversation.say([pilot('그럼 이만 갈게요.'),reply('안전한 항해 되세요.')],close)]);
    Conversation.choices(options);
  }
  function offerAt(port,item){
    const sample=item.assay&&FieldEnvironment.byKey.get(item.assay.key);
    const quote=Markets.quote(port,sample?.id||item.market||item.sold,item.price,received('supplied'));
    const local=crisis(port);
    const route=item.sold==='sold',intake=item.assay?.key==='slo/liquid';
    if(port==='slo'&&local.phase==='shortage'&&(route||intake)){
      quote.reply=route?'이 관측값이면 급수선을 바로 띄울 수 있어요. 하역까지 90초예요.':'정수장에 이 위치를 알려 주면 비축수 소모를 절반으로 줄일 수 있어요.';
      quote.bonus=local.bonus;
      quote.price=Math.round(quote.price*(100+local.bonus)/100);
    }
    const j=state.voyage?.journey;
    if(j){
      const key=item.assay?.key;
      if(port==='neve'&&key==='neve/liquid'){
        quote.price=105;
        quote.reply='관측 연합이 냉각용으로 독점 매입할게요. 여기서 팔면 탈의 바루에게는 이 정보를 팔 수 없어요.';
      }
      if((port==='neve'&&key==='neve/vent')||(port==='tal'&&key==='neve/liquid')){
        quote.price=port==='neve'?75:140;
        quote.reply=supplyNews(port);
        quote.bonus=local.bonus;
        quote.price=Math.round(quote.price*(100+local.bonus)/100);
      }
      const A=StationAccount;
      const rank=A.rank(j.fit?.trust,port);
      quote.premium=rank*A.trustRate;
      quote.price=Math.round(quote.price*(100+quote.premium)/100);
      quote.earns=A.earnsTrust(port,saleKey(item))&&rank+(A.gains(state.voyage,j.fit?.trust)[port]||0)<A.trustCap;
    }
    const price=state.voyage?.difficulty?Contracts.quote(state.voyage,item,quote.price):quote.price;
    return {...item,...quote,price,basePrice:quote.price};
  }
  const sloOffer=()=>crisis().phase==='lost'?null:offerAt('slo',goods.find(item=>item.sold==='sold'));
  // Compare only the same discovery or the same craft's specialty.
  const saleKey=item=>item.assay?.key||item.market||item.sold;
  function jobOffer(item){
    const fit=state.voyage?.journey?.fit;
    return fit?.order===atCounter&&StationAccount.orders?.[atCounter]?.key===saleKey(item);
  }
  function propose(item){
    const sample=item.assay&&FieldEnvironment.byKey.get(item.assay.key);
    offered=offerAt(atCounter,item);
    const surveyed=sample&&voyage&&state.voyage.fights.some(f=>f.reports?.includes(sample.key));
    const line=sample?sample.origin.replace(' · ',' ')+(surveyed?'의 군집 시료와 관측값을 대조했어요. ':'에서 직접 시료를 가져왔어요. ')+FieldEnvironment.materials[sample.id].name+' 성분을 확인했고, 채취 좌표도 있습니다.':
      {ruinSold:'철수할 때 남긴 정수막을 찾았어요. 회수 좌표와 네브에서 다시 가동하는 순서까지 복원했습니다.',convoySold:'네 번의 방어전에서 확인한 출현 시각과 구역입니다. 지금이 출항할 기회예요.',fixSold:'파편 사이에서 폐측량선의 발신 위치를 직접 쟀어요.',trackSold:'다른 방위에서 한 번 더 쟀어요. 표류 방향도 알 수 있어요.',laneSold:'두 수신기로 바깥쪽을 훑었어요. 노출을 줄일 수 있는 통과 방위입니다.',sold:'슬로 항로를 지나왔어요. 입구와 바깥길에서 파편이 얼마나 잡혔는지 확인해 보세요.',reportSold:'푸른 점이 두 사진에서 움직였어요. 다음에 망원경을 겨눌 구역을 좁혔습니다.',fieldSold:'슬로 동쪽 하천을 따라가 봤어요. 지금 물을 뜰 수 있는 지점을 찾았습니다.'}[item.sold];
    $('talkEvidence').textContent=sample?FieldEnvironment.coordinates(item.assay)+' · '+FieldEnvironment.materials[sample.id].formula+' · '+sample.temperature+' K':
      item.sold==='specialSold'?details():item.sold==='sold'?surveyRows().map(row=>row.join(' · ')).join(' / '):item.name;
    if(surveyRun&&item.id)$('talkEvidence').textContent=SloSurvey.describe(state.observations[item.id],state.observations.fix)||item.name;
    if(offered.bonus)$('talkEvidence').textContent+=(atCounter==='slo'?' · 급수 위기 +':' · 긴급 수당 +')+offered.bonus+'%';
    if(offered.premium)$('talkEvidence').textContent+=' · 신뢰 우대 +'+offered.premium+'%';
    if(offered.earns)$('talkEvidence').textContent+=' · 귀환 시 신뢰 +1';
    if(offered.price>offered.basePrice)$('talkEvidence').textContent+=' · 계약 보너스 +'+(offered.price-offered.basePrice)+' 아크';
    if(state.voyage?.journey){
      const last=StationAccount.lastSale(saleKey(item));
      if(last)$('talkEvidence').textContent+=' · 지난 거래 '+Markets.ports[last.port].name+' '+last.price+' 아크';
      const order=state.voyage.journey.fit?.order;
      if(jobOffer(item))$('talkEvidence').textContent+=' · 귀환 수당 +'+StationAccount.orders[order].bonus+' 아크';
      else if(order&&StationAccount.orders[order].key===saleKey(item))
        $('talkEvidence').textContent+=' · 지금 팔면 '+Markets.ports[order].name+' 의뢰를 이번 항해에서 완료할 수 없습니다.';
    }
    const exclusive=state.voyage?.journey&&atCounter!=='tal'&&saleKey(item)==='neve/liquid';
    const missing=exclusive&&!state.voyage.journey.fit?.archived?.includes('tal');
    const accept=offered.price+' 아크에 넘기죠.',decline='다른 항구도 알아볼게요.';
    Conversation.say([{...pilot(item.line||line),cue:'read'},{...reply(offered.reply),cue:'assess'},
      {...reply('그 정보라면 '+offered.price+' 아크에 사겠습니다.'),cue:'bid'},
      ...(exclusive?[reply(missing?'여기서 넘기면 이번 항해에는 탈에 냉각재를 보낼 수 없어요. 바루가 복원할 호출 신호도 다음 항해로 미뤄집니다.':
        '여기서 넘기면 이번 항해에는 탈에 냉각재를 보낼 수 없어요. 바루에게 팔 기회도 사라집니다.')]:[])],()=>{
      const current=offered;
      Conversation.choices([[accept,()=>sell(current,accept)],[decline,()=>{
        offered=null;$('talkEvidence').textContent='';
        Conversation.say([pilot(decline),reply('그러세요. 마음이 바뀌면 다시 들러요.')],topics);
      }]]);
    });
  }
  function sell(item,answer){
    if(crisis(atCounter).phase==='lost'||!item||offered!==item||hooks.canTrade()!==atCounter)return;
    if(item.assay?item.assay.sold:state[item.sold]||!item.ready())return;
    offered=null;
    // Dispatches and the buyer's receipt share the same save as the sale.
    const journey=state.voyage?.journey,events=[];
    const before=journey&&{...state,assays:state.assays.map(r=>({...r})),payments:{...state.payments},
      radio:state.radio.slice(),crises:{...state.crises,[atCounter]:{...state.crises[atCounter]}}};
    const previous=journey?.trades;
    if(journey){
      journey.trades=[...(previous||[])];
      journey.trades.push({key:saleKey(item),name:item.name,port:atCounter,price:item.price});
    }
    if(item.assay){
      Object.assign(item.assay,{sold:true,paid:item.price,buyer:atCounter});
      if(state.crises?.tal&&atCounter!=='tal'&&item.assay.key==='neve/liquid')events.push('talPassed');
      if(!state.crises?.tal&&atCounter==='tal'&&FieldEnvironment.byKey.get(item.assay.key).id==='liquidNitrogen'&&!received('supplied'))events.push('dispatched');
    }else{
      if(item.sold==='sold')state.buyers={sold:atCounter};
      state[item.sold]=true;(state.payments??={})[item.sold]=item.price;
    }
    if(item.sold==='ruinSold'){state.filterTime=0;events.push('neveFilters')}
    const dispatch=Markets.supply(state.crises,atCounter,item);
    if(dispatch)events.push(dispatch);
    const news=events.filter(id=>!received(id));
    for(const id of news)state.radio.push({id,time:Date.now()});
    if(!store()&&journey){
      if(previous)journey.trades=previous;else delete journey.trades;
      for(const k of Object.keys(state))if(!Object.hasOwn(before,k))delete state[k];
      Object.assign(state,before);
      $('talkEvidence').textContent='';
      Conversation.say([reply('거래를 저장하지 못했어요. 정보는 그대로 남아 있으니 다시 제시해 주세요.')],topics);
      return;
    }
    for(const id of news)hooks.radio?.(id);
    hooks.paid?.();hooks.message(item.name+' 판매 완료 · +'+item.price+' 아크');
    $('talkEvidence').textContent='+'+item.price+' 아크 입금 · 잔액 '+credits()+' 아크';
    hooks.refresh();
    const lines=[pilot(answer),reply(dispatch?(atCounter==='slo'?waterNews():supplyNews(atCounter)):'대금을 보냈습니다. 다음 탐사에서도 좋은 소식 기다릴게요.')];
    const fit=state.voyage?.journey?.fit;
    if(fit&&!fit.archived?.includes(atCounter)&&StationAccount.orders?.[atCounter]?.key===saleKey(item)){
      lines.push(reply({
        slo:'급수선이 찍은 사진도 한 장 보낼게요. 갈대자리 서쪽에 이상한 점이 하나 있어요. 정거장에 돌아가면 다른 관측 자료와 맞춰 보세요.',
        neve:'이제 시료관을 비울 수 있겠네요. 같은 구역에서 관측한 빛의 스펙트럼을 드릴게요. 물이 있는 곳을 찾는 분이죠?',
        tal:'냉각을 기다리는 동안 지난번에 복원한 신호를 보내 드릴게요. 잡음 사이로 누군가 부르는 소리가 들려요.'
      }[atCounter]));
    }
    Conversation.say(lines,()=>{
      $('talkEvidence').textContent='';topics();
    });
  }
  function render(){
    $('offerActions').replaceChildren();$('wallet').textContent=credits()+' 아크';
    const archive=[];
    if(routeReady())archive.push(goods[0].name+(state.sold?' · 판매 완료':''));
    else if(state.samples.length)archive.push('슬로 항로 조사 중 · 1/2');
    if(state.ruinRelay)archive.push('나루 철수 기록 · 저수조 보관함 확인');
    if(state.ruinIntel)archive.push(recoveryTitle+(state.ruinSold?' · 이렌에게 판매 완료':' · 네브 이렌 매입'));
    if(voyage&&state.voyage.fights.length===4)archive.push('수송선 통과 시점'+(state.convoySold?' · 판매 완료':''));
    if(state.special)archive.push(specialTitle()+' · '+details()+(state.specialSold?' · '+state.payments.specialSold+' 아크 판매 완료':''));
    if(state.source)archive.push(records[state.source].label);
    if(state.compared)archive.push('갈대자리 서쪽에서 푸른 점을 다시 찾을 구역'+(state.reportSold?' · 판매 완료':''));
    if(state.field)archive.push('슬로 동쪽 하천의 새 취수 지점'+(state.fieldSold?' · 판매 완료':''));
    for(const r of state.assays)archive.push(assayTitle(r)+' ('+FieldEnvironment.coordinates(r)+')'+(r.sold?' · '+(r.buyer?Markets.ports[r.buyer].port+' '+r.paid+' 아크 판매 완료':'판매 완료'):''));
    $('archiveList').textContent=archive.join('　/　')||'아직 수집한 기록이 없습니다.';$('deskNotice').textContent=notice;
    $('deskLocation').textContent='원점 궤도　/　선내 단말';
    $('leaveDesk').textContent='조종석으로 돌아가기';
    $('otherContracts').hidden=voyage||state.field;
    $('routePlate').hidden=!routeReady();

    $('plateTools').hidden=!state.source||!state.sold;
    if(surveyRun){
      const flights=SloSurvey.receipts.filter(r=>state[r.id]);
      $('routePlate').hidden=$('otherContracts').hidden=true;
      $('deskFrom').textContent=state.surveyHull?'쌍수신기 관측선':'기본 탐사선';
      $('offerTitle').textContent='슬로 항로 관측 일지';
      $('offerText').textContent=flights.length?'루안에게 제시한 정보와 원본 관측값을 확인할 수 있습니다.':'파편대에서 측량선의 신호에 접근하면 첫 좌표를 남길 수 있습니다.';
      $('archiveList').textContent=flights.map(r=>r.name+(state[r.id+'Sold']?' · 판매 완료':' · 미판매')).join('　/　')||'관측 대기';
      meta(flights.map(r=>[r.name,SloSurvey.describe(state.observations[r.id],state.observations.fix)]));
      return;
    }
    let from,title,body,rows;
    if(!routeReady()){
      from='첫 항로 · 현장 조사';title=state.samples.length?'입구 측정 완료 · 바깥길 조사 남음':'첫 항로에서 무엇을 알아낼까?';
      body='화물선이 슬로 항로를 지날 때 만날 파편을 조사하세요. 조종석의 표지를 따라 두 지점으로 비행해 각각 E로 스캔하면 기록 한 건이 완성됩니다.';
      rows=surveyRows();
    }else if(!state.sold){
      from='내 기록 · 슬로 항로';title=goods[0].name;
      body='두 구역에서 직접 측정한 결과와 촬영 원본입니다. 첫 행성에 착륙해 슬로 보급처 상인에게 두 구간의 파편 수를 알려줄 수 있습니다.';
      rows=surveyRows();
    }else if(!state.source){
      from=state.contact?'송신 연결 · 정보상 미라':'선내 보관함 · 슬로 항로';
      title=state.contact?'미라의 사진에도 같은 별 셋이 있다':'사진 오른쪽의 푸른 점은 뭘까?';
      body=state.contact?'“같은 별 무리를 다른 자리에서 찍었어요. 견본부터 보세요.” 원본을 사면 두 사진 속 푸른 점의 위치를 비교할 수 있습니다.':'파편대 정보를 팔고 남겨 둔 사진에 희미한 점이 보입니다. 다른 곳에서 찍은 사진에도 보일까요? 미라에게 사진을 사거나 중계기로 날아가 기록을 받아 보세요.';
      rows=state.contact?[['관측 구역',records.merchant.region],['촬영 시점',records.merchant.date],['원본 가격','80 아크']]:[...surveyRows(),['자료 보유처','정보상 미라 / 서쪽 관측 중계기']];
      if(!state.contact)button('미라에게 후속 기록 문의',()=>{mode='preview';commit({contact:true},'미라가 촬영 목록과 미리보기를 보냈습니다.')});
      else{
        button(credits()<80?'잔액 부족 · 원본 80 아크':'관측 원본 구매 · −80 아크',()=>{
          if(!state.source&&credits()>=80){mode='b';commit({source:'merchant'},'원본과 촬영 위치를 수신했습니다.')}
        },credits()<80);
        button(mode==='a'?'판매자 미리보기':'내가 보관한 원본 보기',()=>{mode=mode==='a'?'preview':'a';render()});
      }
      button('중계기로 직접 비행',()=>{close();hooks.plot()});
    }else if(!state.compared){
      from='선내 분석기 · 갈대자리 서쪽';title=mode==='both'?'별은 겹치는데, 푸른 점은 두 곳에 보인다':'두 사진에서 푸른 점 찾기';
      body=mode==='both'?'주황 표시와 청록 표시 사이를 측정하세요. 측량선이 망원경으로 다시 살펴볼 구역을 기록할 수 있습니다.':'두 사진에 공통으로 찍힌 밝은 별 셋을 맞춰 포개 보세요. 그러면 푸른 점이 두 자리에서 어떻게 보였는지 비교할 수 있습니다.';
      rows=[['첫 촬영',records.a.station],['후속 촬영',records[state.source].station]];
      if(mode!=='both')button('별 셋에 맞춰 사진 겹치기',()=>select('both'));
      else button('두 위치를 측정해 관측 구역 기록',()=>{if(!state.compared){mode='both';commit({compared:true},'관측 구역을 선내 보관함에 추가했습니다.')}});
    }else{
      from='내 기록 · 관측 구역';
      title=state.reportSold?'관측 구역 판매 완료':'푸른 점을 다시 찾을 구역을 기록했습니다';
      body=state.reportSold?'이 기록은 이미 판매했습니다. 두 원본은 언제든 다시 대조할 수 있습니다.':'두 사진으로 관측할 구역을 좁혔습니다. 원본을 보관하거나 구역 정보를 슬로 보급처로 가져가 상인에게 가격을 물어보세요.';
      rows=[['거래 정보','갈대자리 서쪽 · 푸른 점을 다시 찾을 구역'],['촬영 원본','선내에 2장 보관']];
    }
    const jobs=$('contractActions');jobs.replaceChildren();
    $('contractBrief').textContent='첫 행성의 옛 물길과 현재 좌표를 대조하면 새 수계 보고서를 만들 수 있습니다.';
    if(!voyage&&!state.field)button('취수지 조사 항로 설정',()=>{close();hooks.fieldRoute()},false,jobs);
    if(!voyage&&available().length)button('슬로 보급처 길 안내',()=>{close();hooks.portRoute()});
    $('deskTitle').textContent=state.reportSold?'푸른 점 조사 완료':state.source&&state.sold&&!state.compared?'사진 대조':state.sold&&!state.source?'푸른 점 추적':'선내 기록 보관함';
    $('deskFrom').textContent=from;$('offerTitle').textContent=title;$('offerText').textContent=body;meta(rows);if(routeReady())drawPlate();
  }
  function select(value){mode=value;render()}
  function beginTalk(){
    $('fieldTalk').hidden=false;$('talkEvidence').textContent='';
    $('helm').classList.toggle('talking',true);hooks.dialogue?.(true);
  }
  function arriveAtCamp(){
    if(crisis().phase==='lost'&&Voyage.port(state.voyage)==='neve')broadcast('neveCamp');
  }
  function inspectRuin(id){
    const v=state.voyage;
    if(!v||atCounter||!desk.hidden||crisis().phase!=='lost'||v.leg!==3||v.atHaven||
      !v.fights[3]||Voyage.task(v,state)!==id||!hooks.nearRuin?.(id))return false;
    if(id==='relay')state.ruinRelay=true;
    else if(id==='vault')state.ruinIntel=true;
    else return false;
    broadcast(id==='relay'?'sloRelay':'sloVault');
    hooks.refresh();return true;
  }
  function greetResident(){
    const settler=hooks.nearSettler?.();
    if(settler&&crisis().phase==='lost'&&Voyage.port(state.voyage)==='neve'&&!atCounter&&desk.hidden){
      atCounter=settler;beginTalk();
      const heru=settler==='heru';
      const line=text=>({name:heru?'헤루':'루안',role:'네브 · 나루 정착민',text});
      if(heru){state.metHeru=true;store()}
      const greeting=intakeOnline()?(heru?'오늘은 해 뜨기 전에 두 집 다 물을 채웠어요. 서쪽 취수장 덕이죠.':'오늘 처음으로 배급표에 시간을 적지 않았어요. 물 받으러 새벽부터 줄 설 일이 없거든요.'):
        state.ruinSold?'이렌이 회수팀을 꾸렸어요. 나루에서 쓰던 정수막이 여기까지 오게 됐네요.':
        state.ruinIntel?'정수막을 찾았군요. 그 자료는 저기 관측소의 이렌에게 전해 주세요.':
        heru?'물 한 통 받으러 줄을 섰는데, 앞사람도 뒷사람도 다 나루 사람이더라고요.':'가게 열쇠를 아직 주머니에 넣고 다녀요. 여기서는 이주한 사람들 명부를 정리하고 있어요.';
      Conversation.say([line(greeting)],()=>{
        const [ask,answer]=intakeOnline()?['새 취수장은 어디예요?',heru?'서쪽 숙소 옆에 푸른 불이 켜진 곳이에요. 물이 흐를 때마다 나루에서 듣던 소리가 나요.':'서쪽 숙소 옆이에요. 거기서 받은 첫 물로 헤루가 우리 모두에게 차를 끓여 줬어요.']:
          state.ruinSold?['정수막은 어디에 쓰나요?','서쪽 숙소 옆에 못 쓰던 취수장이 있어요. 정수막을 달면 양쪽에서 동시에 물을 받을 수 있죠.']:
          state.ruinIntel?['이렌은 어디 있나요?','여기서 동쪽으로 가면 관측소가 있어요. 이렌이라면 회수선을 보낼 수 있을 거예요.']:
          ['나루에 두고 온 게 있나요?','정수막을 떼어낼 시간이 없었어요. 다시 슬로에 간다면 무너진 시장의 비상 기록기를 찾아봐요. 마지막 당직자가 거기에 기록을 남겼을 거예요.'];
        Conversation.choices([[ask,()=>Conversation.say([pilot(ask),line(answer)],close)],['다음에 또 올게요.',close]]);
      });
      return;
    }
    if(crisis().phase==='lost'||atCounter||!desk.hidden||!hooks.nearResident?.())return;
    atCounter='resident';beginTalk();
    const heru=text=>({name:'헤루',role:'나루 마을 · 물지게꾼',text});
    Conversation.say([heru('물통을 좀 내려놓을게요. 시장을 찾으세요?')],()=>{
      const question='여기서 탐사 정보를 사는 사람이 있나요?';
      Conversation.choices([[question,()=>Conversation.say([pilot(question),heru('저기 황토색 차양 아래, 한쪽 눈에 황동 테를 낀 이가 루안이에요. 급수선이 올 때면 나한테도 물길이 바뀌었느냐고 꼭 물어요.')],close)],['고마워요. 둘러볼게요.',close]]);
    });
  }
  function open(merchant=false){
    if(atCounter||!desk.hidden)return;
    const port=merchant&&hooks.canTrade();
    if(merchant&&(!Object.hasOwn(Markets.ports,port)||crisis(port).phase==='lost'))return;
    atCounter=port;offered=null;notice='';
    if(port){
      beginTalk();
      Conversation.say([reply(port==='slo'&&state.crises?waterNews():Markets.ports[port].hello)],topics);return;
    }
    mode=!state.sold?'a':state.source?(state.compared?'both':'b'):state.contact?'preview':'a';
    render();$('helm').hidden=true;desk.hidden=false;
    $('otherContracts').open=false;
    desk.scrollTop=0;$('leaveDesk').focus();
    if($('otherContracts').open)$('contractActions').querySelector('button')?.focus();
  }
  function close(){
    if(atCounter){
      Conversation.clear();$('fieldTalk').hidden=true;$('helm').classList.toggle('talking',false);
      atCounter=false;offered=null;hooks.dialogue?.(false);hooks.resume();return;
    }
    if(desk.hidden)return;
    desk.hidden=true;atCounter=false;offered=null;$('helm').hidden=false;hooks.resume();
  }
  function init(callbacks){
    hooks=callbacks;$('talkNext').onclick=Conversation.next;$('talkExit').onclick=close;$('leaveDesk').onclick=close;
    for(const [id,value] of [['plateA','a'],['plateB','b'],['plateBoth','both']])$(id).onclick=()=>select(value);
  }
  function receiveRelay(){
    if(!state.source){mode='b';commit({source:'relay'},'중계기에서 촬영 위치와 관측 원본을 직접 회수했습니다.')}
  }
  function buyDrive(){if(!state.drive&&credits()>=100){commit({drive:true},'정비 대금 100 아크 지급. 추진기 MK. II 장착 완료.');return true}return false}
  function fieldReport(){if(!state.field)commit({field:true},'지표 조사 자료를 통합해 판매 가능한 수계 보고서를 작성했습니다.')}
  function recordSite(id){if(id==='wreck'||id==='water'){state[id]=true;store()}}
  function surveyRoute(ship,rocks){
    if(routeReady())return false;
    const site=RouteSurvey.sites[state.samples.length],sample=RouteSurvey.measure(site,ship,rocks);
    if(!sample)return false;
    state.samples.push(sample);store();
    hooks.message(site.label+' · '+RouteSurvey.reading(sample)+(routeReady()?' · 두 측정값과 관측 사진을 보관했습니다.':' · 입구 측정값을 보관했습니다.'));
    return true;
  }
  function recordFlight(id,observation){
    if(!surveyRun||state[id]||!SloSurvey.receipts.some(r=>r.id===id))return false;
    if(id==='track'&&!state.fix||id==='lane'&&!state.surveyHull)return false;
    state[id]=true;state.observations[id]=observation;store();return true;
  }
  function reset(){state=fresh();if(voyage)state.crises=Markets.restoreCrises(null,state);if(voyage)Object.assign(state,{voyage:Voyage.fresh(),convoySold:false,ruinRelay:false,ruinIntel:false,ruinSold:false,metHeru:false});if(surveyRun)Object.assign(state,surveyLedger());mode='a';notice='';store()}
  function recordAssay(sample){
    if(!FieldEnvironment.byKey.has(sample.key)||!Number.isFinite(sample.x)||!Number.isFinite(sample.y)||state.assays.some(r=>r.key===sample.key))return false;
    if(voyage){
      const fight=state.voyage.fights[state.voyage.leg];
      // Older saves without reports still need to finish their manual surveys.
      if(!fight||fight.reports&&!fight.reports.includes(sample.key))return false;
    }
    state.assays.push({key:sample.key,x:sample.x,y:sample.y,sold:false});store();return true;
  }
  function installReader(){
    if(state.signatureReader||credits()<readerCost)return false;
    state.signatureReader=true;store();return true;
  }
  return {get stale(){return stale},get intakeOnline(){return intakeOnline()},
    arriveAtCamp,inspectRuin,get settler(){return ['heru','ruan'].includes(atCounter)?atCounter:null},init,open,close,reset,crisis,sloOffer,checkpoint:store,greetResident,radioTick,recordFlight,recordSpecial,specialTitle,recordAssay,installReader,readerCost,receiveRelay,buyDrive,fieldReport,recordSite,recordCoil(){state.coil=true;store()},surveyRoute,credits,get routeReady(){return routeReady()},get hasStock(){return available().length>0},get state(){return state},get visitingResident(){return atCounter==='resident'},get talking(){return Boolean(atCounter)},get active(){return Boolean(atCounter)||!desk.hidden}};
}
