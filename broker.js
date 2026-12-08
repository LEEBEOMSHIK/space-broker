/* A tab keeps its brokerage ledger when the pilot changes playtest scenes. */
const BrokerDesk=(()=>{
  const $=id=>document.getElementById(id);
  const storageKey='origin-orbit.broker.v1';
  const fresh=()=>({samples:[],sold:false,contact:false,source:'',compared:false,reportSold:false,field:false,fieldSold:false,drive:false,coil:false,wreck:false,water:false});
  let state=fresh();
  try{
    const saved=JSON.parse(sessionStorage.getItem(storageKey));
    if(saved){
      for(const key of Object.keys(state))if(typeof state[key]==='boolean')state[key]=saved[key]===true;
      state.samples=RouteSurvey.restore(saved.samples);
      state.source=['merchant','relay'].includes(saved.source)?saved.source:'';
    }
  }catch{/* A private session still supports the complete trade. */}
  const credits=()=>15+120*state.sold-80*(state.source==='merchant')+95*state.reportSold+65*state.fieldSold-100*state.drive;
  const desk=$('brokerDesk'),canvas=$('observationPlate');
  let mode='a',notice='',hooks,atCounter=false,offered=null;
  const routeReady=()=>state.sold||state.samples.length===RouteSurvey.sites.length;
  const surveyRows=()=>state.samples.map((s,i)=>[RouteSurvey.sites[i].label,RouteSurvey.reading(s)]);
  const goods=[
    {name:'슬로 항로 파편대 관측 기록',price:120,sold:'sold',ready:routeReady,reply:'입구와 바깥길을 모두 재셨군요. 다음 화물선이 어느 쪽으로 갈지 정하는 데 쓰겠습니다.'},
    {name:'푸른 점의 관측 구역',price:95,sold:'reportSold',ready:()=>state.compared,reply:'측량선이 이 구역에서 다시 촬영할 수 있겠어요.'},
    {name:'지표 수계 보고서',price:65,sold:'fieldSold',ready:()=>state.field,reply:'바뀐 물길을 확인하셨군요. 급수선에 필요한 좌표예요.'}
  ];
  const available=()=>goods.filter(item=>item.ready()&&!state[item.sold]);
  const points=[{x:209,y:121},{x:348,y:153},{x:263,y:231}];
  const records={
    a:{label:'항로 관측판 A',region:'갈대자리 서쪽',date:'첫 항로 조사',station:'내 우주선 · 슬로 파편대',dot:[462,242]},
    merchant:{label:'측광 관측판 B',region:'갈대자리 서쪽',date:'항해력 218.06',station:'미라의 측광선',dot:[481,235]},
    relay:{label:'중계기 관측판 C',region:'갈대자리 서쪽',date:'항해력 218.07',station:'서쪽 관측 중계기',dot:[490,232]}
  };
  function store(){
    try{sessionStorage.setItem(storageKey,JSON.stringify(state))}catch{/* Memory-only play is available. */}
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
  function counter(){
    $('deskTitle').textContent='보급처 상인과 거래';
    $('deskFrom').textContent='슬로 보급처 · 기록 매입상';
    $('offerTitle').textContent=offered?offered.name:'어떤 정보를 보여줄까?';
    $('offerText').textContent=offered?'“'+offered.reply+' '+offered.price+' Cr에 사겠습니다.”':
      available().length?'가져온 기록 중 상인에게 제시할 정보를 고르세요.':'지금 팔 수 있는 새 기록이 없습니다.';
    meta(offered?[...(offered===goods[0]?surveyRows():[]),['매입가',offered.price+' Cr'],['거래 후','원본은 내 보관함에 유지']]:[]);
    if(!offered){
      for(const item of available())button(item.name+' 제시',()=>{offered=item;notice='';render()});
      return;
    }
    const item=offered;
    button(item.price+' Cr에 판매',()=>{
      if(!atCounter||!hooks.canTrade()||offered!==item||!available().includes(item))return;
      offered=null;commit({[item.sold]:true},item.name+' 판매 완료 · +'+item.price+' Cr');
    });
    button('이번에는 보관하기',()=>{offered=null;render()});
  }
  function render(){
    $('offerActions').replaceChildren();$('wallet').textContent=credits()+' Cr';
    const archive=[];
    if(routeReady())archive.push(goods[0].name+(state.sold?' · 판매 완료':''));
    else if(state.samples.length)archive.push('슬로 항로 조사 중 · 1/2');
    if(state.source)archive.push(records[state.source].label);
    if(state.compared)archive.push('푸른 점의 관측 구역'+(state.reportSold?' · 판매 완료':''));
    if(state.field)archive.push('지표 수계 보고서'+(state.fieldSold?' · 판매 완료':''));
    $('archiveList').textContent=archive.join('　/　')||'아직 수집한 기록이 없습니다.';$('deskNotice').textContent=notice;
    desk.classList.toggle('counter',atCounter);
    $('deskLocation').textContent=atCounter?'슬로 보급처　/　상인 앞':'원점 궤도　/　선내 단말';
    $('leaveDesk').textContent=atCounter?'대화 마치기':'조종석으로 돌아가기';
    $('otherContracts').hidden=atCounter||state.field;
    $('routePlate').hidden=!routeReady();
    if(atCounter){counter();return}
    $('plateTools').hidden=!state.source||!state.sold;
    let from,title,body,rows;
    if(!routeReady()){
      from='첫 항로 · 현장 조사';title=state.samples.length?'입구 측정 완료 · 바깥길 조사 남음':'첫 항로에서 무엇을 알아낼까?';
      body='화물선이 슬로 항로를 지날 때 만날 파편을 조사하세요. 조종석의 표지를 따라 두 지점으로 비행해 각각 E로 스캔하면 기록 한 건이 완성됩니다.';
      rows=surveyRows();
    }else if(!state.sold){
      from='내 기록 · 슬로 항로';title=goods[0].name;
      body='두 구역에서 직접 측정한 결과와 촬영 원본입니다. 첫 행성에 착륙해 슬로 보급처 상인에게 이 기록을 제시할 수 있습니다.';
      rows=surveyRows();
    }else if(!state.source){
      from=state.contact?'송신 연결 · 정보상 미라':'선내 보관함 · 슬로 항로';
      title=state.contact?'미라의 사진에도 같은 별 셋이 있다':'사진 오른쪽의 푸른 점은 뭘까?';
      body=state.contact?'“같은 별 무리를 다른 자리에서 찍었어요. 견본부터 보세요.” 원본을 사면 두 사진 속 푸른 점의 위치를 비교할 수 있습니다.':'항로 기록을 팔고 남겨 둔 사진에 희미한 점이 보입니다. 다른 곳에서 찍은 사진에도 보일까요? 미라에게 사진을 사거나 중계기로 날아가 기록을 받아 보세요.';
      rows=state.contact?[['관측 구역',records.merchant.region],['촬영 시점',records.merchant.date],['원본 가격','80 Cr']]:[...surveyRows(),['자료 보유처','정보상 미라 / 서쪽 관측 중계기']];
      if(!state.contact)button('미라에게 후속 기록 문의',()=>{mode='preview';commit({contact:true},'미라가 촬영 목록과 미리보기를 보냈습니다.')});
      else{
        button(credits()<80?'잔액 부족 · 원본 80 Cr':'관측 원본 구매 · −80 Cr',()=>{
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
    if(!state.field)button('취수지 조사 항로 설정',()=>{close();hooks.fieldRoute()},false,jobs);
    if(available().length)button('슬로 보급처 길 안내',()=>{close();hooks.portRoute()});
    $('deskTitle').textContent=state.reportSold?'푸른 점 조사 완료':state.source&&state.sold&&!state.compared?'사진 대조':state.sold&&!state.source?'푸른 점 추적':'선내 기록 보관함';
    $('deskFrom').textContent=from;$('offerTitle').textContent=title;$('offerText').textContent=body;meta(rows);if(routeReady())drawPlate();
  }
  function select(value){mode=value;render()}
  function open(merchant=false){
    if(!desk.hidden)return;
    if(merchant&&!hooks.canTrade())return;
    atCounter=merchant;offered=null;notice='';
    mode=!state.sold?'a':state.source?(state.compared?'both':'b'):state.contact?'preview':'a';
    render();$('helm').hidden=true;desk.hidden=false;
    $('otherContracts').open=false;
    desk.scrollTop=0;$('leaveDesk').focus();
    if($('otherContracts').open)$('contractActions').querySelector('button')?.focus();
  }
  function close(){
    if(desk.hidden)return;
    desk.hidden=true;atCounter=false;offered=null;$('helm').hidden=false;hooks.resume();
  }
  function init(callbacks){
    hooks=callbacks;$('leaveDesk').onclick=close;
    for(const [id,value] of [['plateA','a'],['plateB','b'],['plateBoth','both']])$(id).onclick=()=>select(value);
  }
  function receiveRelay(){
    if(!state.source){mode='b';commit({source:'relay'},'중계기에서 촬영 위치와 관측 원본을 직접 회수했습니다.')}
  }
  function buyDrive(){if(!state.drive&&credits()>=100){commit({drive:true},'정비 대금 100 Cr 지급. 추진기 MK. II 장착 완료.');return true}return false}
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
  function reset(){state=fresh();mode='a';notice='';store()}
  return {init,open,close,reset,receiveRelay,buyDrive,fieldReport,recordSite,recordCoil(){state.coil=true;store()},surveyRoute,credits,get routeReady(){return routeReady()},get hasStock(){return available().length>0},get state(){return state},get active(){return !desk.hidden}};
})();
