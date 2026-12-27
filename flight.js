(function startFlight(titleContext,fromTitle,claimed) {
  'use strict';
  Origin.translate();
  if (Origin.title) { Origin.show(startFlight); PilotInput.start(()=>FirstVoyage.active?'story':'menu');return }
  if(!claimed&&!fromTitle&&!titleContext&&new URLSearchParams(location.search).get('scene')==='expedition'){
    Origin.exclusive(()=>startFlight(null,false,true));return;
  }
  BrokerDesk??=createBrokerDesk();
  const {t:tr,time:elapsed,settings:preferences}=Origin;
  const $=id=>document.getElementById(id);
  const view=$('view'),ctx=view.getContext('2d'),wave=$('wave').getContext('2d');
  const zoneGuide=ZoneGuide.create();
  PilotInput.start(()=>FrontierUI.active||Epilogue.active||$('voyageReceipt')||$('stationWorks')?'menu':FirstVoyage.walking?'deck':FirstVoyage.active?'story':RiskMenu.open?'menu':journey&&passageChart?.open&&!$('passage').querySelector('.pass-signal')?'chart':zoneGuide.active||passageChart?.open?'guide':paused||!$('fieldLab').hidden?'menu':
    BrokerDesk.talking?'talk':BrokerDesk.active?'menu':groundTrial?.choosing?'guide':groundTrial?'wave':
    landing()?'land':onGround()?'field':missileCursor?'aim':'flight');
  const TAU=2*Math.PI,keys=new Set(),approach={x:7200,y:0},beacon={x:3100,y:-950};
  const detectionRange=OrbitNav.units(3600),identifyRange=OrbitNav.units(550),surveyRange=OrbitNav.units(170);
  function buyerSite(port,x,y){
    const buyer=Markets.ports[port];
    return {id:'merchant',port,x,y,label:buyer.role+' '+buyer.name,action:'E · '+buyer.name+'에게 말 걸기'};
  }
  const merchant=buyerSite('slo',RiverVillage.market.x,RiverVillage.market.y);
  const carrier={id:'resident',x:merchant.x-5.2,y:merchant.y-2.8,label:'물지게꾼 헤루',action:'E · 헤루에게 말 걸기'};
  const outposts={slo:merchant,neve:buyerSite('neve',31,17),tal:buyerSite('tal',34,15)};
  const orbits={slo:{x:7200,y:0},neve:{x:1850,y:1650},tal:{x:5300,y:1650}};
  let destination=null,radioCaptionSeconds=0;
  const regionId=()=>Object.keys(FieldEnvironment.regions).find(id=>FieldEnvironment.regions[id]===kit?.region)||(trip?voyagePort():'slo');
  const sites=[merchant,carrier,
    {id:'wreck',x:36,y:-6,label:'탐사선 잔해',action:'E · 관측 기록과 집속 발사기 회수'},
    {id:'ore',x:51,y:14,label:'광맥',action:'기본 도구로 채굴'},
    {id:'stone',x:24,y:8,label:'광물 조각',action:'광물 조각 줍기'},
    {id:'water',x:151,y:20+5*Math.sin(151*.065)+2*Math.cos(151*.14),label:'동쪽 하천',action:'E · 현재 물길 측량'}
  ];
  const home={x:0,y:0},dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,(a.z||0)-(b.z||0));
  let blockage=0,exitAge=0;
  let player,phase,clock,timer,items,paused,sound=false,audio=titleContext,last,near,burn;
  let nextApproachReadout=0;
  let detected,tracking,surveyed,fieldRoute;
  const evidenceReady=()=>items.has('wreck')&&items.has('water');
  const seekingMerchant=()=>!fieldRoute&&BrokerDesk.hasStock;
  const expedition=()=>!!trip||riverRun||entryScene==='environment'||regionId()!=='slo';
  const sloLost=()=>BrokerDesk.state.crises?.slo?.phase==='lost';
  const closedMarket={...merchant,abandoned:true,label:'나루 시장 · 주민 철수'};
  const camp=SloSettlement.create(PlanetSurface.pedestrianRocks(23,14,10));
  const campPort={...outposts.neve,camp};
  const relay={id:'wreck',relic:'relay',x:32,y:18.3,label:'나루 시장 · 비상 기록기',action:'E · 마지막 교신 복원'};
  const vault={id:'wreck',relic:'vault',x:32.52,y:12.14,label:'저수조 · 정수막 보관함',action:'E · 회수 좌표와 재가동 절차 복원'};
  const haven=()=>sloLost()&&regionId()==='neve';
  const settlement=()=>haven()?'camp':regionId()==='slo';
  function localSites(){
    if(!expedition())return sites;
    if(haven())return [campPort,...camp.sites];
    if(regionId()!=='slo')return [outposts[regionId()]];
    if(!sloLost())return [merchant,carrier];
    if(trip.leg!==3)return [closedMarket];
    const {ruinRelay,ruinIntel}=BrokerDesk.state;
    return [{...closedMarket,ruined:true},{...relay,read:ruinRelay},...(ruinRelay?[{...vault,read:ruinIntel}]:[])];
  }
  function nearestSite(){
    return localSites().filter(s=>!s.abandoned&&!s.read&&s.id!=='ore'&&(s.relic||!items.has(s.id))&&dist(player,s)<3.7)
      .sort((a,b)=>dist(player,a)-dist(player,b))[0];
  }
  const unsoldAssays=()=>BrokerDesk.state.assays.some(r=>!r.sold);
  const riverBank={x:12,y:12,label:'슬로 강둑'};
  function riverGoal(){
    const assay=BrokerDesk.state.assays.find(r=>r.key==='slo/liquid');
    if(assay)return merchant;
    if(kit?.liquidSample||kit?.samples.has('slo/liquid'))return {...home,label:'선내 시료실'};
    return {x:riverBank.x,y:PlanetSurface.creek(riverBank.x)-2,label:'강둑 물가'};
  }
  function surveyFieldGoal(){
    const state=BrokerDesk.state;
    if(state.surveyHull&&!state.lane)return {...home,label:'우주선'};
    return BrokerDesk.hasStock||state.fixSold&&!state.surveyHull?merchant:{...home,label:'우주선'};
  }
  const fieldGoal=()=>trip?taskTarget():surveyRun?surveyFieldGoal():riverRun?riverGoal():expedition()?(unsoldAssays()&&localSites()[0]||{...home,label:'선내 시료실'}):seekingMerchant()?merchant:sites.find(s=>['wreck','water'].includes(s.id)&&!items.has(s.id))||{...home,label:'우주선'};
  const canTrade=()=>phase==='field'&&!paused&&localSites().find(s=>!s.abandoned&&s.id==='merchant'&&dist(player,s)<3.7)?.port;
  const firstSurvey=()=>phase==='flight'&&!belt?.sortie?.duel&&!destination&&(!expedition()||trip)&&!fieldRoute&&!tracking&&!BrokerDesk.routeReady&&entryScene!=='landing'?RouteSurvey.sites[BrokerDesk.state.samples.length]:null;
  function orbitGoal(){
    if(passage?.mode==='deep')return DeepSpace.goal(passage.deep,player);
    if(onPassage()&&passage.mode!=='approach'){
      if(passage.exit){
        const point=passage.exit;
        return {point,label:RouteChart.label('gateway'),edge:point.radius,reach:point.radius,color:'#83fff1',gate:true};
      }
      const id=passage.target||SloRoute.current(passage).id;
      return {point:passage.graph[id],label:RouteChart.label(id),edge:0,reach:112,color:'#ffcd83'};
    }
    if(surveyRun){
      const site=surveyTarget();
      if(observing&&site)return {...site,edge:0,color:site.id==='lane'?'#87e9e3':'#ffc47e'};
      return {point:approach,label:'슬로 나루 시장',edge:entryRadius,reach:entryRadius,color:'#a6e6d8'};
    }
    if(destination&&!(trip&&tracking))return {point:approach,label:Markets.ports[destination].port,edge:entryRadius,reach:entryRadius,color:'#a6e6d8'};
    const site=firstSurvey();
    if(site)return {point:site,label:site.label,edge:0,reach:RouteSurvey.reach,color:'#ffcb82'};
    if(tracking)return {point:beacon,label:'중계기',edge:0,reach:surveyRange,color:'#ffbd8e'};
    if(riverRun)return {point:approach,label:'슬로 강둑 접근 항로',edge:entryRadius,reach:entryRadius,color:'#a6e6d8'};
    return {point:approach,label:seekingMerchant()?'슬로 보급처 · 대기권':'대기권',edge:entryRadius,reach:entryRadius,color:'#a6e6d8'};
  }
  const drives=[{name:'MK. I',accel:160,limit:200},{name:'MK. II',accel:240,limit:300}];
  const driveCost=6;
  let belt,driveIndex,turnSpeed,beltNotice;
  let burstTime,recharge,lookX,lookY;
  let orbitMapOpen=true,orbitZoom=1;
  let boostGlow=0,strafe=0;
  let flightView=1,chaseYaw=0;
  let pitchRate=0,engine=0,levelAssist=false;
  let groundMotion=PlanetSurface.start(),kit=null,parkedPhase='field';
  const entryRadius=OrbitNav.entryUnits,orbitLayer=document.createElement('canvas');
  let shipSeconds=0;
  let corridor,orbitPitchLatch=false;
  const gearLights=Array.from(document.querySelectorAll('#gearStatus i'));
  const toolsUI=Array.from(document.querySelectorAll('[data-tool]'));
  let entryScene=new URLSearchParams(location.search).get('scene');
  const journey=entryScene==='expedition'?Expedition.begin(BrokerDesk.state.voyage):null;
  let passage=journey?.route||(entryScene==='slo-route'?SloRoute.create():null);
  const onPassage=()=>passage&&phase==='flight'&&passage.mode!=='landed';
  if(passage){if(!journey)entryScene='cycle';orbits[passage.destination||'slo'].x=passage.graph.slo.x}
  const hybridDemo=entryScene==='hybrid';
  if(hybridDemo)entryScene='cycle';
  const probeScreen=$('probeFeed').getContext('2d');
  let groundTrial=null,waveMix,orbitMix;
  const groundAudio=()=>groundTrial?.battle?.enemies?waveMix:null;
  let fieldEffects;
  function fieldOutput(){
    if(!fieldEffects){
      fieldEffects=audio.createGain();
      fieldEffects.gain.value=preferences.fx/100;
      fieldEffects.connect(audio.destination);
    }
    return fieldEffects;
  }
  const audioOutput=()=>(mixed()?orbitMix:groundAudio())?.effects||fieldOutput();
  function syncWaveAudio(){
    const enabled=sound&&!paused&&!groundTrial?.choosing&&!document.hidden;
    const sortie=mixed();
    const briefing=FirstVoyage.active||campaign&&!passage&&sortie&&!trip.seconds&&paused;
    const surface=groundTrial||RiskMenu.open||passageChart?.open?'':BrokerDesk.talking?'market':
      onGround()?'shore':landing()?groundMotion.contact?'shore':groundMotion.departed?'ascent':'descent':'';
    if(DepartureAudio.flying&&(!sortie||sortie.encounter==='live'||(passage&&!onPassage())))DepartureAudio.scene('');
    if(surface&&!DepartureAudio.connected&&sound)DepartureAudio.scene(surface);
    if(sound&&!DepartureAudio.connected&&(surface||briefing||RiskMenu.open||passageChart?.open||DepartureAudio.flying)){
      DepartureAudio.connect(audio);
      if(DepartureAudio.connected)mixLevels();
    }
    DepartureAudio.update(sound,!document.hidden&&(!paused||briefing||RiskMenu.open||passageChart?.open));
    DepartureAudio.surface(surface,groundMotion);
    if(sound&&sortie&&!orbitMix){orbitMix=OrbitAudio.create(audio);mixLevels()}
    orbitMix?.update(sortie,enabled);
    waveMix?.update(groundTrial?.battle,enabled&&!sortie);
  }
  function mixLevels(){
    const fx=preferences.fx/100,bgm=preferences.bgm/100;
    if(fieldEffects)fieldEffects.gain.value=fx;
    waveMix?.levels(fx,bgm);orbitMix?.levels(fx,bgm);DepartureAudio.levels(fx,bgm);
  }
  document.addEventListener('visibilitychange',syncWaveAudio);
  let selectedProbe=ScoutProbes.types[0],probeOpen=false,probeLinked=false,probeFrameAt=-1;
  let probeDeployed=false,shownProbePicture=null;
  function patrol(){
    return entryScene==='probe-link'&&phase==='flight'?ScoutProbes.types.map(t=>ScoutProbes.locate(t,belt,clock)).filter(Boolean):[];
  }
  function syncProbeConsole(){
    const available=entryScene==='probe-link'&&phase==='flight';
    if(!available){probeOpen=false;probeLinked=false}
    $('probeOpen').hidden=!available;
    $('probeOpen').setAttribute('aria-expanded',String(probeOpen));
    $('probeConsole').hidden=!probeOpen;
    if(!probeOpen)return;
    for(const button of $('probeChoices').children)button.setAttribute('aria-pressed',String(button.dataset.id===selectedProbe.id));
    const pose=ScoutProbes.locate(selectedProbe,belt,clock);
    const live=probeLinked&&!!pose&&!!selectedProbe.camera;
    $('probeInspection').hidden=live;
    if(!live){
      const picture=ScoutProbes.picture(selectedProbe,probeDeployed);
      if(shownProbePicture!==picture){
        $('probeModel').getContext('2d').drawImage(picture,0,0);
        shownProbePicture=picture;
      }
      $('probeDeploy').setAttribute('aria-pressed',String(probeDeployed));
      setText('probeDeploy',probeDeployed?'장비 접기':'장비 전개');
    }
    $('probeOptics').hidden=!live;
    $('probeLink').hidden=!selectedProbe.camera;
    $('probeLink').disabled=!pose;
    setText('probeLink',live?'영상 연결 해제':'카메라 연결');
    setText('probeStatus',!pose?'관측 대상 탐색 중':selectedProbe.task+' · '+(selectedProbe.camera||'상태 교신 전용'));
    setText('probeFeedLabel','LIVE  /  '+selectedProbe.id+'  '+selectedProbe.camera);
    if(!live||clock-probeFrameAt<.09)return;
    probeFrameAt=clock;
    const scale=probeScreen.canvas.width/1000,h=probeScreen.canvas.height/scale;
    probeScreen.setTransform(scale,0,0,scale,0,(h/2-300)*scale);
    SpatialFlight.render(probeScreen,{player,belt,approach,beacon,detected,time:clock,mode:3,yaw:player.a,glow:0,
      burn,turn:turnSpeed,strafe,frame:{width:1000,height:h,left:0,top:300-h/2},probes:patrol(),sensorType:selectedProbe,
      sensor:ScoutProbes.camera(pose)});
  }
  for(const type of ScoutProbes.types){
    const button=document.createElement('button');button.type='button';button.dataset.id=type.id;button.textContent=type.id+' '+type.name;
    button.onclick=()=>{
      if(type!==selectedProbe){selectedProbe=type;probeLinked=false;probeDeployed=false;probeFrameAt=-1}
      syncProbeConsole();view.focus();
    };
    $('probeChoices').append(button);
  }
  $('probeOpen').onclick=()=>{probeOpen=!probeOpen;if(!probeOpen)probeLinked=false;syncProbeConsole();view.focus()};
  $('probeClose').onclick=()=>{probeOpen=false;probeLinked=false;syncProbeConsole();view.focus()};
  $('probeLink').onclick=()=>{probeLinked=!probeLinked;probeFrameAt=-1;syncProbeConsole();view.focus()};
  $('probeDeploy').onclick=()=>{probeDeployed=!probeDeployed;syncProbeConsole();view.focus()};
  const trip=BrokerDesk.state.voyage;
  const cycle=entryScene==='cycle';
  const campaign=!!trip&&!hybridDemo;
  const passageChart=campaign?RouteChart.create(passage,launchPassage,journey?{home:returnToStation,retry:retrySector,cross:crossSpace}:null):null;
  // Keep old runs in progress on the standard ruleset. Never open a new
  // contract over a restored battle or allow re-signing a failed landing.
  if(campaign&&!trip.difficulty&&(trip.dock||trip.seconds||trip.completed||trip.leg||BrokerDesk.state.samples.length)){
    trip.difficulty='normal';trip.contracts={};
    for(let i=0;i<=trip.leg+Number(!!trip.resume?.destination&&!cycle);i++)trip.contracts[i]=[];
  }
  function settleRisk(){
    if(!campaign||passage||sloLost()||trip.riskResult!=null)return;
    if(cycle?trip.completed:voyageTask()==='done'){
      Contracts.finish(trip,false);
      BrokerDesk.checkpoint();
    }
  }
  const chartPrefix=journey?'origin-orbit.expedition.chart.':passage?'origin-orbit.passage.':hybridDemo?'origin-orbit.hybrid.':cycle?'origin-orbit.cycle.':'origin-orbit.voyage.';
  const mixed=()=>phase==='flight'&&belt?.sortie;
  const refitQuery=new URLSearchParams(location.search);
  function configureFit(enabled){
    if(!hybridDemo||!mixed()||trip.seconds||trip.dock)return;
    if(enabled&&!belt.maxFit)belt.stockDrive=driveIndex;
    belt.maxFit=enabled;
    if(!belt.sortie.duel)belt.sortie.assault=refitQuery.has('fleet')?refitQuery.get('fleet')==='assault':enabled;
    driveIndex=enabled?1:(belt.stockDrive??driveIndex);
    belt.auxLaser=enabled||!!BrokerDesk.state.shipLaser;
    ExpeditionVessel.setCraft(belt.craft,enabled);
    syncHangar();hud();draw();
  }
  $('fitBase').onclick=()=>configureFit(false);
  $('fitMax').onclick=()=>configureFit(true);
  for(const mode of ['assault','patrol'])$(mode+'Fight').onclick=()=>{
    if(!hybridDemo||!mixed()||trip.seconds||trip.dock)return;
    belt.sortie.duel=false;belt.sortie.assault=mode==='assault';syncHangar();hud();draw();
  };
  const bossOptions=Array.from($('flagshipChoice').querySelectorAll('button'));
  for(const button of [...bossOptions,$('bossDuel')])button.onclick=()=>{
    if(!hybridDemo||!mixed()||trip.seconds||trip.dock)return;
    const s=belt.sortie;
    if(button.dataset.boss)s.design=button.dataset.boss;
    else s.duel=!s.duel;
    s.assault=true;syncHangar();hud();draw();
  };
  const bossLabel=s=>tr(s.design==='B'?'citadel':s.design==='C'?'observatory':'eclipse');
  function returnToBay(){
    const url=new URL(location.href);
    url.searchParams.set('boss',belt.sortie.design||'A');url.searchParams.set('duel','1');
    url.searchParams.set('hull',belt.craft);url.searchParams.set('fit',belt.maxFit?'max':'base');
    location.replace(url.href);
  }
  let paintReady=false;
  if(hybridDemo)FlagshipModels.preload().then(()=>{
    paintReady=true;
    if(belt?.sortie)syncFlagship(belt.sortie);
  });
  function syncFlagship(s){
    if(paused&&cycle&&!trip.seconds)cycleBrief();
    $('bossDuel').setAttribute('aria-pressed',String(!!s.duel));
    for(const b of bossOptions){
      const id=b.dataset.boss;
      b.setAttribute('aria-pressed',String(s.assault&&(s.design||'A')===id));
      const canvas=b.querySelector('canvas');
      if(canvas.dataset.ready||!paintReady)continue;
      const c=canvas.getContext('2d');c.translate(112,id==='A'?69:73);
      c.rotate(Math.PI/2);c.scale(59,59);
      FlagshipModels.overhead(c,{design:id,open:0});
      b.querySelector('span').dataset.code=id;canvas.dataset.ready='1';
    }
  }
  function syncFireModes(){
    const panel=$('firePanel'),rack=$('fireOptions');
    panel.hidden=!mixed();
    if(panel.hidden)return;
    const home=$('hangar').hidden?$('inFlightModes'):$('hangar');
    if(home===$('hangar'))$('fitDelta').after(panel);
    else if(panel.parentNode!==home)home.append(panel);
    const modes=belt.fireModes??={...preferences.fireModes};
    rack.replaceChildren();rack.setAttribute('role','group');rack.setAttribute('aria-label',tr('fitControls'));
    for(const [slot,key,title] of [['main','Space','attack'+belt.craft],['laser','L','laserFit'],['missile','Q','fitMissile'],['drone','Y','fitDrone']]){
      if(slot==='drone'&&!belt.maxFit||slot==='laser'&&!belt.auxLaser)continue;
      const button=document.createElement('button'),state=document.createElement('b');
      button.type='button';button.dataset.slot=slot;
      button.append(PilotInput.label(key)+' · '+tr(title),state);
      const update=()=>{
        state.textContent=tr(modes[slot]?'fitAuto':'fitManual');
        button.setAttribute('aria-pressed',String(!!modes[slot]));
      };
      button.onclick=()=>{
        modes[slot]=!modes[slot];preferences.fireModes={...modes};Origin.save();update();
      };
      update();rack.append(button);
    }
  }
  function selectCraft(id){
    if(journey&&id!==trip.craft)return;
    trip.craft=id;
    preferences.craft=id;Origin.save();
    FlightCraft.equip(belt,id);
    ExpeditionVessel.setCraft(id,belt.maxFit);
    belt.cooldown=0;
    syncHangar();hud();draw();saveVoyage();
  }
  const showroom=$('craftView'),turntable=showroom.querySelector('canvas');
  let orbitAngle=2.15,orbitHeight=.55,dragShip=null,previewFrame=0;
  const deployButton=$('previewDeployment');
  let inspectionPose=0,inspectionStart=0,inspectionFrom=0;
  deployButton.onclick=()=>{
    const expand=deployButton.getAttribute('aria-pressed')!=='true';
    deployButton.setAttribute('aria-pressed',String(expand));
    inspectionFrom=inspectionPose;inspectionStart=performance.now();
    if(!previewFrame)previewFrame=requestAnimationFrame(previewCraft);
  };
  function previewCraft(){
    previewFrame=0;
    if(showroom.hidden||$('hangar').hidden)return;
    const c=turntable.getContext('2d'),id=belt.craft;
    const size=hybridDemo?752:1000-220*Math.max(0,Math.sin(orbitHeight)*Math.abs(Math.cos(orbitAngle))-.36)*1.56;
    const target=Number(deployButton.getAttribute('aria-pressed')==='true');
    const t=preferences.motion?Math.min(1,(performance.now()-inspectionStart)/720):1;
    inspectionPose=inspectionFrom+(target-inspectionFrom)*t*t*(3-2*t);
    if(t<1&&inspectionFrom!==target)previewFrame=requestAnimationFrame(previewCraft);
    const img=ExpeditionVessel.preview(inspectionPose,orbitAngle,orbitHeight,0,size);
    c.clearRect(0,0,960,750);
    c.drawImage(img,480-size/2,375-size/2,size,size);
    showroom.style.setProperty('--accent',FlightCraft.specs[id].color);
    setText('craftLabel',id+'　'+tr('hull'+id)+' · '+tr('attack'+id));
    for(const [button,step] of [['prevCraft',-1],['nextCraft',1]]){
      const ids=FlightCraft.ids,other=ids[(ids.indexOf(id)+step+ids.length)%ids.length];
      $(button).setAttribute('aria-label',tr('hull'+other));
      $(button).onclick=()=>selectCraft(other);
    }
  }
  $('inspectCraft').onclick=()=>{
    showroom.hidden=!showroom.hidden;
    $('craftList').hidden=!showroom.hidden;
    $('inspectCraft').setAttribute('aria-expanded',String(!showroom.hidden));
    setText('inspectCraft',tr(showroom.hidden?'hullInspect':'hullList'));
    if(!showroom.hidden){previewCraft();turntable.focus({preventScroll:true})}
  };
  function orbitCraft(dx,dy){
    orbitAngle+=dx;
    orbitHeight=Math.max(-1.56,Math.min(1.56,orbitHeight+dy));
    if(!previewFrame)previewFrame=requestAnimationFrame(previewCraft);
  }
  turntable.onpointerdown=e=>{
    turntable.setPointerCapture(e.pointerId);dragShip=e;
  };
  turntable.onlostpointercapture=()=>{dragShip=null};
  turntable.onpointermove=e=>{
    if(dragShip?.pointerId!==e.pointerId)return;
    orbitCraft((e.clientX-dragShip.clientX)*.014,(e.clientY-dragShip.clientY)*.013);
    dragShip=e;
  };
  turntable.onkeydown=e=>{
    if(e.key==='Escape'){$('inspectCraft').click();$('inspectCraft').focus()}
    else if(e.key.startsWith('Arrow'))orbitCraft((Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft'))*.17,
      (Number(e.key==='ArrowUp')-Number(e.key==='ArrowDown'))*.14);
    else return;
    e.preventDefault();e.stopPropagation();
  };
  const skillDescription=id=>tr((belt.maxFit&&'GHI'.includes(id)?'maxSys':'sys')+id);
  function syncHangar(){
    const rack=$('craftList'),id=belt.craft;
    $('refitChoice').hidden=!hybridDemo;
    $('patrolFight').setAttribute('aria-pressed',String(!belt.sortie?.assault));
    $('assaultFight').setAttribute('aria-pressed',String(!!belt.sortie?.assault&&!belt.sortie.duel));
    if(hybridDemo&&belt.sortie)syncFlagship(belt.sortie);
    $('fitBase').setAttribute('aria-pressed',String(!belt.maxFit));
    $('fitMax').setAttribute('aria-pressed',String(!!belt.maxFit));
    $('fitDelta').hidden=!belt.maxFit;
    setText('fitDelta',belt.maxFit?tr('fit'+id):'');
    syncFireModes();
    const version=(belt.maxFit?'max':'stock')+(flightView===1?'-2d':'');
    if(rack.dataset.version!==version){
      rack.dataset.version=version;rack.replaceChildren();
      for(const key of FlightCraft.ids){
        const button=document.createElement('button');
        button.type='button';button.dataset.craft=key;
        button.style.setProperty('--accent',FlightCraft.specs[key].color);
        const sample=document.createElement('canvas');
        sample.width=480;sample.height=270;sample.setAttribute('aria-hidden','true');
        ExpeditionVessel.setCraft(key,belt.maxFit);
        const image=ExpeditionVessel.render(2.15,.55,0,0,640);
        const size=hybridDemo?390:key==='B'?444:486;
        sample.getContext('2d').drawImage(image,240-size/2,135-size/2,size,size);
        if(flightView===1)BrokerArt.preview(sample,key,belt.maxFit,268);
        const name=document.createElement('b'),title=document.createElement('span');
        name.textContent=key+'　'+tr('hull'+key);title.textContent=tr('attack'+key);
        button.append(sample,name,title);button.onclick=()=>selectCraft(key);
        rack.append(button);
      }
      ExpeditionVessel.setCraft(id,belt.maxFit);
    }
    for(const button of rack.children)button.setAttribute('aria-pressed',String(id===button.dataset.craft));
    $('hangar').querySelector('small').textContent=String(FlightCraft.ids.indexOf(id)+1).padStart(2,'0')+'　/　'+FlightCraft.ids.length;
    const f=FlightCraft.frame({...belt,sortie:{overhead:flightView===1}});
    $('hangar').style.setProperty('--accent',FlightCraft.specs[id].color);
    setText('frameStats',[tr('statSpeed')+' '+Math.round(100*f.speed*(driveIndex?1.5:1))+'%',tr('statArmor')+' '+f.armor,tr('statSlots')+' '+f.slots].join('　 /　 '));
    setText('craftInfo',tr('play'+id));
    setText('frameAbility','H　'+tr('module'+id)+' · '+skillDescription(id));
    setText('frameTask','◇　'+tr('intel'+id));
    if(!showroom.hidden)previewCraft();
  }
  function craftHud(grounded){
    const gauge=$('craftGauge'),id=belt.craft;
    gauge.hidden=grounded||!id||phase!=='flight';
    if(gauge.hidden)return;
    const config=FlightCraft.specs[id],laser=belt.laserInstalled;
    const seconds=laser?.25:config.delay;
    gauge.style.setProperty('--accent',config.color);
    setText('craftGun',id+'　'+(laser?tr('laserFit'):tr('attack'+id)));
    const dash=FlightCraft.swift(belt);
    const marks=dash?FlightCraft.marked(belt):[];
    const surge=id==='C'&&!laser&&belt.sortie?.encounter==='live';
    gauge.classList.toggle('primed',!!marks.length||!!(surge&&belt.cap===config.capacity));
    if(marks.length||surge){
      const value=marks.length?Math.min(...marks.map(e=>e.cut.time))/config.window:
        belt.lance?belt.lance.life/config.duration:(belt.cap||0)/config.capacity;
      gauge.querySelector('i').style.transform='scaleX('+value+')';
      setText('craftState',marks.length?tr('cutCount',{n:marks.length}):belt.lance?tr('surging'):
        belt.cap===config.capacity?tr('surgeKey'):'Space  ·  '+(belt.cap||0)+' / '+config.capacity);
      return;
    }
    const filled=1-Math.min(1,dash?recharge/config.recharge:belt.cooldown/seconds);
    const charging=id==='B'&&!laser&&(keys.has(' ')||belt.charge>0)&&!belt.cooldown;
    gauge.querySelector('i').style.transform='scaleX('+(charging?belt.charge:filled)+')';
    const guard=belt.sortie?.block?tr('blockA'):belt.sortie?.guard?tr('guardA'):'';
    setText('craftState',dash?((guard?guard+' · ':'')+(recharge>0?'Shift · '+recharge.toFixed(1)+' s':'Shift')):
      charging?tr('linked',{n:belt.locks.length,limit:FlightCraft.lockLimit(belt)}):belt.pull>0?tr('pulling'):
      belt.cooldown>.14?belt.cooldown.toFixed(1)+' s':belt.auxLaser?'L · '+tr('laserFit'):tr('holdKey'));
  }
  function combatHint(){
    if(FlightCraft.swift(belt)&&flightView===1)return belt.sortie.assisted?'hyVector':'hyDrift';
    if(FlightCraft.swift(belt))return 'hyPass';
    return belt.craft==='C'&&!belt.laserInstalled?'hySweep':'hyEvade';
  }
  function setFlightMode(mode){
    if(!mixed())return;
    HybridFlight.switchMode(belt.sortie,mode);
    tracking=mode==='signal';
    levelAssist=false;
    ping(mode==='route'?650:455);
  }
  function toggleFlightMode(){
    if(onPassage())return;
    if(!mixed()||paused||BrokerDesk.active)return;
    if(hybridDemo&&belt.sortie.duel){returnToBay();return}
    setFlightMode(belt.sortie.mode==='route'?'free':'route');hud();view.focus();
  }
  const cycleNames=Array.from({length:5},(_,i)=>tr('step'+i));
  function cycleBrief(){
    const {stage,scans,sales,fight,earned,water,special}=Voyage.cycleProgress(BrokerDesk.state);
    const finished=trip.completed,first=!trip.seconds&&!scans&&!trip.dock;
    const steps=$('cycleSteps').children;
    if(trip.sloPatrol){
      cycleNames[2]=RiskMenu.t('roam');
      steps[2].querySelector('b').textContent=cycleNames[2];
      steps[2].querySelector('span').textContent=RiskMenu.t('sites');
    }
    const summary=VoyageLoadout.summary(trip);
    $('cycleBrief').querySelector('.cycle-sky small').textContent=summary||tr('game')+'　/　SLO — 01';
    for(let i=0;i<steps.length;i++)steps[i].dataset.status=i<stage?'past':i===stage?'now':'next';
    $('cycleBrief').hidden=false;
    $('game').classList.toggle('cycle-end',!!finished);
    $('game').classList.toggle('cycle-start',first);
    setText('cycleName',tr(finished?'complete':first?'leg0':'paused'));
    setText('cycleLead',finished?tr('score',{time:elapsed(trip.seconds),earn:earned,cash:BrokerDesk.credits()}):
      first?tr(mixed()?'hyLead':'lead'):$('runHint').textContent);
    const counts=BrokerDesk.state.samples.map(r=>r.natural+r.scrap);
    const info=[
      tr('counts',{a:counts[0],b:counts[1]}),
      tr('landed'),
      fight?tr('defended',{n:fight.kills,wear:Math.round(fight.wear),r:trip.attempts}):'',
      tr(special?'salesSpecial':'sales',{n:sales,a:BrokerDesk.state.sold?(BrokerDesk.state.payments?.sold??120):0,b:water?.sold?water.paid:0,c:special}),
      tr('mods',{n:Math.round(player.hull)})
    ];
    for(let i=0;i<stage;i++)steps[i].querySelector('span').textContent=info[i];
    setText('cycleNote',tr(saveFailed?'failed':finished?'finishNote':hybridDemo?'hyDemo':'help'));
    if(sloLost()){
      steps[3].querySelector('b').textContent='나루 시장 폐쇄';
      steps[3].querySelector('span').textContent='주민 철수 · 미판매 의뢰 만료';
      if(finished){
        setText('cycleName','슬로 철수 · 급수 의뢰 실패');
        setText('cycleLead','실제 판매 수입 '+earned+' 아크 · 잔액 '+BrokerDesk.credits()+' 아크');
        if(!saveFailed)setText('cycleNote','이번 항해의 슬로 거래 기회가 사라졌습니다. 새 항해에서 다시 도전할 수 있습니다.');
      }
    }
    $('resume').hidden=!!finished;
    $('resumeDock').hidden=!trip.dock||!!finished;
    $('restart').hidden=first;
    setText('restart',tr('retry'));
    if(first)setText('resume',tr('launch')+'　→');
    if(finished)$('restart').focus();
    const practice=hybridDemo&&mixed()&&belt.sortie.duel;
    $('cycleSteps').hidden=!!practice;
    if(practice){
      const s=belt.sortie;
      setText('cycleName',bossLabel(s));
      setText('cycleLead',tr('tactic'+s.design));
      setText('resume',tr(first?'startDuel':'resume')+'　→');
      setText('restart',tr('bossSelect'));
      if(s.result){
        setText('cycleLead',tr(s.result)+'　/　'+Math.round(player.hull)+'%');
        $('resume').hidden=true;$('restart').hidden=false;$('restart').focus();
      }
    }
  }
  const voyagePort=()=>Voyage.port(trip);
  const nextPort=()=>Voyage.nextPort(trip,BrokerDesk.state);
  const shortCycle=()=>cycle&&(!sloLost()||trip.completed);
  const voyageTask=()=>Voyage.task(trip,BrokerDesk.state);
  let saveFailed=false,lastSave=0,resetArmed=false;
  function captureProgress(){
    if(groundTrial?.battle){
      return {type:'battle',battle:Voyage.battleSnapshot(groundTrial.battle)};
    }
    if(phase!=='flight'&&!(landing()&&(destination||!groundMotion.contact)))return null;
    return {type:'flight',phase,player:{...player},motion:structuredClone(groundMotion),corridor:{...corridor},
      destination,port:regionId(),approach:{...approach},clock,shipSeconds,flightView,detected,tracking,
      engine,pitchRate,turnSpeed,strafe,levelAssist,burstTime,recharge,boostGlow,chaseYaw,
      belt:JSON.parse(JSON.stringify(belt))};
  }
  function restoreProgress(s){
    if(s?.type==='battle'&&trip.dock&&trip.fights.length===trip.leg&&s.battle?.swarm?.leg===trip.leg){
      startDefense(s.battle);
    }else if(s?.type==='flight'&&s.player&&s.belt&&s.motion&&FieldEnvironment.regions[s.port]){
      phase=s.phase;destination=s.destination;
      if(trip.dock){
        initFieldKit();
        kit.region=FieldEnvironment.regions[s.port];$('helm').dataset.climate=s.port;
        switchChart(chartPrefix+s.port);
      }
      Object.assign(approach,s.approach);Object.assign(belt,s.belt);
      if(belt.craft){
        belt.maxFit=!!(hybridDemo&&belt.maxFit);
        belt.auxLaser=!!(journey&&s.belt.auxLaser)||belt.maxFit||!!BrokerDesk.state.shipLaser;
        belt.laserInstalled=false;
        ExpeditionVessel.setCraft(belt.craft,belt.maxFit);
      }
      if(phase!=='flight'||destination&&!onPassage())delete belt.sortie;
      else if(belt.sortie&&s.tracking)HybridFlight.switchMode(belt.sortie,'signal');
      HybridFlight.channel(belt,s.player);
      player={...s.player};groundMotion=structuredClone(s.motion);corridor={...s.corridor};
      ({clock,shipSeconds,flightView,detected,tracking,engine,pitchRate,turnSpeed,strafe,
        levelAssist,burstTime,recharge,boostGlow,chaseYaw}=s);
    }else return;
    // Hold simulation until the pilot has control, including on a slow first frame.
    lastSave=trip.seconds;pause(true);
    if(!cycle||trip.seconds)setText('resume',tr(groundTrial?'battle':'flight'));
  }
  function saveVoyage(){
    if(!trip||(campaign&&!trip.difficulty))return;
    if(kit){
      trip.mods={...kit.mods};trip.stores={...kit.stores};
      trip.pending=[...kit.samples.values()].filter(r=>!r.identified&&r.pending>0);
      trip.ore=kit.ore;
      trip.carried={...FieldKit.suitCondition(kit),liquidSample:kit.liquidSample,liquidLitres:kit.liquidLitres,gasSample:kit.gasSample,gasFill:kit.gasFill};
    }
    trip.cargo={...belt.cargo};trip.engine=driveIndex;
    if(onGround()||(landing()&&groundMotion.contact&&groundMotion.settled>.55))trip.hull=player.hull;
    if(passage&&!journey){lastSave=trip.seconds;return}
    if(journey&&(!journey.launched||trip.completed)){saveFailed=!BrokerDesk.checkpoint();return}
    const prior=trip.resume;
    try{
      trip.resume=captureProgress();
      saveFailed=!BrokerDesk.checkpoint();
    }catch{saveFailed=true}
    // A failed large snapshot must not replace the last playable save with an empty resume.
    if(saveFailed)trip.resume=prior;
    lastSave=trip.seconds;
  }
  // Keep the landing available independently of the live autosave.
  function dockVoyage(){
    Voyage.arrive(trip,BrokerDesk.state,regionId());
    if(journey)Expedition.arrive(trip,regionId());
    if(haven())BrokerDesk.arriveAtCamp();
    const {heading,pitch,bank,worldZ}=groundMotion;
    trip.dock={x:player.x,y:player.y,pose:{heading,pitch,bank,worldZ}};
    saveVoyage();
  }
  function startDefense(saved=null){
    PlanetSurface.setArena(Battlefields.forLeg(trip.leg));
    if(PlanetSurface.arena)switchChart(chartPrefix+'arena.'+trip.leg);
    keys.clear();releaseStick();setOverview(false);showSuitDetails(false);
    const mission={saved,v:trip,rules:campaign?Contracts.rules(trip):null,region:FieldEnvironment.regions[voyagePort()],save:saveVoyage,success(b){
      if(trip.fights.length!==trip.leg||!Voyage.reportReady(b))return;
      const reports=Voyage.reports(b);
      trip.buffer=false;
      trip.fights.push({reports:reports.map(r=>r.key),kills:b.swarm.total,seconds:b.swarm.clock,wear:b.hp,shield:b.kit.shield,
        damage:b.swarm.stats.reduce((sum,s)=>sum+s.damage,0)});
      for(const report of reports){
        BrokerDesk.recordAssay(report);
        const sample={...FieldEnvironment.byKey.get(report.key),...report};
        kit?.samples.set(report.key,{sample,pending:0,identified:true});
      }
      keys.clear();groundTrial=null;
      PlanetSurface.setArena(null);
      switchChart(chartPrefix+voyagePort());
      $('gasHUD').hidden=true;
      $('helm').classList.remove('probe-ground');
      player.hull=Math.min(100,player.hull+35);
      if(journey?.frontier){
        Frontier.record(trip,regionId(),'구역 방어');
        Frontier.returnSample(trip,b.front);
      }
      enterField();
      Object.assign(kit,FieldKit.suitCondition(b.kit));
      if(haven())BrokerDesk.arriveAtCamp();
      message(voyageTask()==='relay'?'나루 폐허 · 시장 비상 기록기에 신호가 남아 있습니다.':Voyage.surveyText(b)+' · '+(voyageTask()==='trade'?'마을 매입상에게 E로 정보 제시':'함선에서 다음 항로 준비'));
      saveVoyage();hud();view.focus();
    }};
    groundTrial=makeDefense(mission);
    $('helm').classList.add('probe-ground');
    $('gasHUD').hidden=false;
    $('gasHUD').setAttribute('aria-label',mission.region.name+' 방어전');
    if(!groundTrial.battle.patrol)document.querySelector('.gas-mission small').textContent=RiskMenu.t(mission.rules?.tier||'normal')+'　/　'+Battlefields.sites[trip.leg].name+' 방어';
    SloSoundtrack.preload();
    if(sound&&!waveMix){waveMix=BankAudio.create(audio);mixLevels()}
    syncMap();hud();view.focus();
  }
  function taskTarget(){
    const task=voyageTask();
    // The west-bank house and canopy posts obstruct the direct bearing.
    // Point at the west entrance until the pilot can take the market aisle.
    if((cycle||journey)&&!trip.leg&&phase==='field'&&home.x<17&&home.y<17&&
       ((task==='trade'&&player.x<20&&player.y<15.6)||
        (task==='depart'&&player.x>20&&!canBoard()))){
      return {x:18.6,y:17.45,label:'시장 서쪽 통로',via:true};
    }
    if(task==='relay')return relay;
    if(task==='vault')return vault;
    if(task==='trade')return outposts[voyagePort()];
    const key=voyagePort()+'/'+task;
    if(task==='liquid'||task==='vent'){
      if(kit?.liquidSample?.key!==key&&kit?.gasSample?.key!==key&&!kit?.samples.has(key)){
        return task==='liquid'?{x:12,y:PlanetSurface.creek(12)-2,label:'수로'}:{...FieldKit.vent,label:'분출구'};
      }
    }
    return {...home,label:'선내 시료실'};
  }
  function voyageOrders(){
    const task=voyageTask(),next=nextPort(),b=groundTrial?.battle;
    const name=FieldEnvironment.regions[destination||regionId()].name;
    const leg=(destination||regionId()!==voyagePort())?Math.min(3,trip.leg+1):trip.leg;
    const progress=shortCycle()?Voyage.cycleProgress(BrokerDesk.state):null;
    const title=journey&&task==='done'?Expedition.text('free'):sloLost()&&trip.completed?'슬로 철수 · 의뢰 실패':sloLost()&&trip.leg===3?
      (trip.atHaven?'네브 · 나루 정착지':'슬로 · 나루 폐허'):shortCycle()?(trip.completed?tr('complete'):(progress.stage+1)+' / 5　'+cycleNames[progress.stage]):(leg+1)+' / 4　'+tr('leg'+leg);
    const total=trip.fights.reduce((n,f)=>n+f.kills,0)+(b?.swarm?.total||0);
    const summary=Voyage.time(trip.seconds)+' · '+total+'기 격파 · 잔액 '+BrokerDesk.credits()+' 아크';
    setText('title',BrokerDesk.stale?Expedition.text('stale'):saveFailed?tr('failed'):tr('status',{place:tr(destination||regionId()),time:elapsed(trip.seconds),cash:BrokerDesk.credits()}));
    setText('runTitle',title);
    let hint=$('hint').textContent;
    if(b){
      hint=b.mode==='ready'?(b.patrol?'슬로 자유 탐사':Battlefields.sites[trip.leg].name)+' · 왼쪽 장비함 E / W로 출입문까지 이동 → E로 열고 경사로로 나가기':
        b.mode==='lost'?GasDefense.lossText(b)+' · '+PilotInput.label('e')+' '+tr('retry'):b.mode==='won'?(Voyage.reportReady(b)?'조사 성공 · E로 정보를 보관하고 마을로 이동':Voyage.surveyText(b)):
        b.slo?SloPatrol.hint(b):
        b.swarm.clock<20?'전장 외곽의 장비함에서 E로 보급 · '+BankSignals.legend:
        b.rules?.drain?'방전 지대 · 시료 회수 시 전지만 충전':
        b.swarm.clock%24<12?['보호막 45% 미만 · 시료 10개당 +'+Voyage.recoveryRate(b.kit)+'% 복구 · 중보스 격파 후 자동 분석','빙결 지대 · 얼음 위에서 군집이 느려집니다. 빙판 너머로 유인하세요.','고압 분출구 · 주황빛이 모이면 가스가 분출하며 적을 밀어냅니다.','양쪽에서 군집이 접근합니다. 측면을 확인하세요.'][trip.leg]:
        BankSignals.legend+' · 시료를 모아 보호막과 전지 충전';
    }else if(landing()&&destination){
      const g=groundMotion,h=Lander.altitude(g.alt),angle=Math.round(g.pitch*180/Math.PI);
      hint=h<65?name+'행 · R로 65 m까지 상승':
        h<93000?(angle<25?'S로 기수를 25~35°까지 들고 Space로 가속':angle>35?'W로 기수를 조금 낮추세요':'Space 유지 · 100 km 부근에서 W로 수평 전환'):
        'Space 유지 · W/S로 기수 ±20°와 상승 경로 0~14° 유지';
    }else if(landing()&&groundMotion.contact&&!destination&&groundMotion.settled>.55){
      hint=trip.fights[trip.leg]?'E로 다시 하선 · 함선 옆에서 E로 시료실 열기':passage?RouteChart.label('touch').replace(tr('slo'),tr(regionId())):cycle?tr('cabin'):Battlefields.sites[trip.leg].name+' 방어 · E로 후방 장비실에 입장 · 접지 지점 자동 저장';
      setText('act',trip.fights[trip.leg]?'E · 하선':'E · 장비실');
    }else if(landing()&&!groundMotion.contact&&!groundMotion.abort){
      hint=tr('descend');
    }else if(phase==='field'){
      const goal=taskTarget(),d=dist(player,goal);
      const a=Math.atan2(goal.y-player.y,goal.x-player.x)-groundMotion.yaw;
      const turn=Math.atan2(Math.sin(a),Math.cos(a));
      const bearing=d<2?'도착':(Math.abs(turn)<.25?'정면':turn>0?'오른쪽 ↻':'왼쪽 ↺')+' '+Math.round(d)+' m';
      const trade=trip.atHaven?'이렌에게 정수막 회수 정보 판매':['루안에게 파편 수와 원수 채취 지점 판매','이렌에게 기체 질소 좌표 판매 · 액체질소는 탈에서 더 비쌉니다','바루에게 액체질소 채취 지점 판매','루안에게 탈 분출구와 수송선 통과 시점 판매'][trip.leg];
      const goalText=task==='relay'||task==='vault'?goal.label+' · '+goal.action:task==='done'?(journey||sloLost()?title:'순환 항해 완료'):task==='trade'?trade+' · E 대화':task==='depart'?FieldEnvironment.regions[next].name+'행 · E로 시료실에서 항로 설정':
        goal.label==='선내 시료실'?'E로 시료실 열고 성분 분석':goal.label+' · 4번 채집기 · '+gatherKey();
      const closer=journey&&task==='depart'?VoyageGuide.portPlan(BrokerDesk.state):'';
      hint=(closer||goalText)+'　/　'+bearing;
      if(!$('fieldLab').hidden)hint=task==='depart'?($('labSite').value===next?Voyage.clearance(trip,BrokerDesk.state,next,kit.mods)||'개조 확인 완료 · 아래의 항로 설정 버튼으로 조종석 탑승':'항해 목적지에서 '+FieldEnvironment.regions[next].name+' 선택 · 환경에 맞게 개조 후 탑승'):task==='trade'?'현재 행성에서 하선 · '+trade:'시료를 분석한 뒤 현재 행성에서 다시 하선하세요.';
      if(task==='done'){
        settleRisk();
        hint='순환 항해 완료　'+summary+' · '+RiskMenu.t('unlock')+' '+Contracts.limit();
      }
      setText('fieldTask',closer||goalText);setText('fieldContract',title);
      $('surveyEvidence').hidden=$('fieldProof').hidden=true;
    }
    if(shortCycle()||(cycle||journey)&&!trip.leg){
      if(phase==='flight'&&!tracking&&!trip.completed){
        const target=firstSurvey()||approach;
        const angle=Math.atan2(target.y-player.y,target.x-player.x)-player.a;
        const turn=Math.atan2(Math.sin(angle),Math.cos(angle))*180/Math.PI;
        if(Math.abs(player.z)>24||Math.abs(player.vz)>8){
          hint=tr(levelAssist||flightView===1?'leveling':'level',{d:OrbitNav.distance(Math.abs(player.z)*OrbitNav.kmPerUnit)});
        }else if(firstSurvey()&&dist(player,target)<=RouteSurvey.reach)hint=tr('measure');
        else if(Math.abs(turn)>18)hint=tr('turn',{key:turn>0?'D':'A',n:Math.round(Math.abs(turn))});
        else hint=tr(firstSurvey()?'scan':'approach');
      }
      if(b?.mode==='combat'&&b.swarm.clock<20)hint=tr('collect');
      if(progress&&phase==='field'&&task==='trade'&&!b&&$('fieldLab').hidden){
        const stock=[!BrokerDesk.state.sold&&'파편 수',!progress.water?.sold&&'원수 채취 지점'].filter(Boolean);
        hint=hint.replace('파편 수와 원수 채취 지점',stock.join('와 '));
      }
      if(!b&&phase==='field'&&task==='depart'&&$('fieldLab').hidden)
        hint=hint.replace('네브행 · E로 시료실에서 항로 설정','함선으로 복귀 · E 시료실 · 네브 선택 후 단열층과 단열 호스 장착');
      if(phase==='field'&&!b&&$('fieldLab').hidden&&taskTarget().via){
        hint='시장 서쪽 통로를 따라 '+(task==='trade'?'루안에게 이동':'함선으로 복귀')+'　/　'+hint.split('　/　').at(-1);
        setText('fieldTask','시장 서쪽 통로');
      }
    }
    if(cycle&&trip.completed)hint=tr('complete');
    if(journey&&task==='done'&&phase==='field')hint='의뢰 완료 · 함선으로 돌아가 다음 목적지를 선택하거나 정거장으로 귀환하세요.';
    if(sloLost()&&task==='done'&&!trip.freePort)hint=(BrokerDesk.intakeOnline?'네브 · 서쪽 취수장 가동':'네브 · 정수막 회수 중')+'　'+summary;
    else if(sloLost()&&trip.completed)hint='나루 시장 폐쇄 · 급수 의뢰 실패　'+summary;
    else if(!b&&phase==='field'&&haven()&&!trip.atHaven&&!BrokerDesk.state.metHeru&&$('fieldLab').hidden)
      hint+='　/　관측소 서쪽 · 이주민 헤루 '+Math.round(dist(player,camp.heru))+' m';
    else if(!b&&phase==='field'&&sloLost()&&task==='depart'&&trip.leg===3)hint='정수막 정보 확보 · '+hint;
    else if(sloLost()&&!b&&phase==='field'&&!trip.leg)hint='주민 철수 · '+hint;
    const sortie=mixed();
    $('flightMode').hidden=!sortie;
    if(sortie){
      const auto=sortie.mode==='route',site=firstSurvey();
      const inRange=site&&HybridFlight.distance(player,site)<=RouteSurvey.reach;
      const mode=auto?'hyRoute':tracking?'hySignal':sortie.mode==='combat'?'hyFight':'hyFree';
      const stage=site?tr('hyScan',{n:BrokerDesk.state.samples.length+1}):tr('slo');
      setText('runTitle',tr(mode,{n:sortie.enemies.length})+'　/　'+stage);
      setText('flightMode',tr(auto?'hyOff':'hyOn'));
      hint=sortie.hit?tr('hyHit',{n:player.hull}):inRange?tr('hyRead'):tracking?tr('hyLocate'):
        !auto?tr(sortie.mode==='combat'?combatHint():sortie.encounter==='clear'?'hyClear':'hyManual'):
        detected&&!surveyed?tr('hyFork'):tr('hyHelm');
      setText('ad',tr(auto?'hySide':'hyTurn'));
      setText('ws',tr(auto?'hyThrottle':'hyThrust'));
      setText('gunFit',tr(belt.laserInstalled?'hyHold':'play'+belt.craft));
    }
    setText('runHint',hint);
    setText('objective',title);setText('hint',hint);
    if(sortie?.duel){
      setText('runTitle',tr('bossDuel')+'　/　'+bossLabel(sortie));
      setText('objective',bossLabel(sortie));
      setText('flightMode','T　'+tr('bossSelect'));
      setText('runHint',tr('tactic'+sortie.design));setText('hint',tr('tactic'+sortie.design));
    }
    if(onPassage()){
      const id=passage.target||SloRoute.current(passage).id;
      const d=OrbitNav.leg(player,passage.graph[id],id==='slo'?entryRadius:0);
      const fighting=passage.mode==='fight',name=journey&&id==='slo'?tr(destination||'slo'):RouteChart.label(id);
      const info=exitAge>5&&passage.exit?RouteChart.label(belt.sortie?.assisted?'aimGate':'steerGate'):passage.mode==='travel'&&blockage>=1.5?RouteChart.label('bypass'):fighting&&id==='flag'?tr('tactic'+passage.boss):RouteChart.label(passage.exit?'enterGate':fighting?'fight':'fly');
      $('flightMode').hidden=true;
      setText('title',(journey?tr(destination||'slo')+' · 2D':tr('sloRoute'))+'　/　'+belt.craft+' · '+tr('hull'+belt.craft));
      const targetName=id==='flag'?bossLabel({design:passage.boss}):RouteChart.label(passage.pool[id]||'pass');
      setText('runTitle',passage.exit?sortie.clearNotice:name+'　'+(fighting?targetName:OrbitNav.distance(d.km)));
      setText('runHint',info);setText('objective',name);setText('hint',info);
      if(passage.deepLeg||passage.mode==='deep')setText('title',DeepSpace.t('course')+'　/　'+belt.craft+' · '+tr('hull'+belt.craft));
      if(passage.mode==='deep'){
        const [objective,tip]=DeepSpace.readout(passage.deep,player);
        setText('runTitle',objective);setText('objective',objective);
        setText('runHint',tip);setText('hint',tip);
      }
      $('act').disabled=true;$('openDesk').disabled=true;
    }
    if(paused)setText('voyageSummary',BrokerDesk.stale?Expedition.text('stale'):summary+' · 재도전 '+trip.attempts+'회　/　'+(saveFailed?'저장 실패':(trip.resume?'현재 진행 위치 저장됨':'마지막 접지 지점까지 저장됨')));
  }
  const riverRun=entryScene==='slo-run';
  const surveyRun=entryScene==='slo-survey';
  let observing=true,scanProgress=0,scanStatus='approach';
  const surveyTarget=()=>SloSurvey.site(BrokerDesk.state,belt.elapsed);
  function switchBearing(){
    if(paused||BrokerDesk.active||phase!=='flight'||!surveyRun||!surveyTarget())return;
    observing=!observing;scanProgress=0;scanStatus='approach';hud();view.focus();
  }
  $('surveyBearing').onclick=switchBearing;
  if(trip){
    if(cycle)$('game').classList.add('cycle');
    if(journey){
      $('returnPort').hidden=false;$('returnPort').textContent=Expedition.text('home');
      $('returnPort').onclick=returnToStation;
      $('pauseGoals').textContent=VoyageGuide.t('tab');
      $('pauseGoals').onclick=()=>FrontierUI.show(trip,belt,player,regionId(),()=>{},true);
      $('saveExit').hidden=false;$('saveExit').textContent=Expedition.text('save');
      $('saveExit').onclick=()=>{saveVoyage();if(BrokerDesk.stale)return showReceipt();if(!saveFailed)location.assign('?');else setText('saveExit',tr('failed'))};
    }
    $('voyageStart').hidden=true;$('voyageSummary').hidden=false;
    $('resumeDock').hidden=false;$('resumeDock').onclick=()=>{
      if(passage?.mode==='deep'){
        $('overlay').hidden=true;passage.mode='lost';retrySector(true);return;
      }
      removeEventListener('pagehide',saveVoyage);
      if(journey){passage.mode='landed';passage.target=null;passage.exit=null}
      trip.resume=null;BrokerDesk.checkpoint();location.reload();
    };
    // Register autosave only once the full checkpoint has been restored.
  }
  if(trip||riverRun||surveyRun){
    $('runOrders').hidden=false;$('game').classList.add('river-run');
  }
  if(riverRun||entryScene==='landing'||entryScene==='takeoff')flightView=3;
  if(entryScene==='ship-modules')flightView=2;
  if(surveyRun)flightView=2;
  if(new URLSearchParams(location.search).get('view')==='2d')flightView=1;
  if(new URLSearchParams(location.search).get('view')==='3d')flightView=3;
  if(passage)flightView=1;
  function warmOverhead(){
    const prepare=()=>{if(flightView===1)TopDownEntry.prepare(regionId()==='slo')};
    if(window.requestIdleCallback)window.requestIdleCallback(prepare,{timeout:1500});else setTimeout(prepare,0);
  }
  if(flightView===1)warmOverhead();
  const landing=()=>phase==='landing';
  let overview=false,mapRefresh=0;
  let mapOpen=true;
  try{mapOpen=localStorage.getItem('fieldMinimapOpen')!=='0'}catch{}
  const chartStore=()=>trip?localStorage:sessionStorage;
  const mainChart=trip?chartPrefix+'slo':riverRun?'origin-orbit.slo.run-chart':'origin-orbit.slo.surface-chart.v1';
  let chartKey=mainChart;
  let exploredGround=new SurfaceChart(PlanetSurface.fieldLabelRange),chartDirty=false,lastChartSave=0;
  try{if(!riverRun)exploredGround.restore(JSON.parse(chartStore().getItem(chartKey)))}catch{}
  function recordGround(point){
    if(exploredGround.visit(point))chartDirty=true;
  }
  function saveChart(){
    if(!chartDirty)return;
    if(riverRun){chartDirty=false;lastChartSave=performance.now();return}
    lastChartSave=performance.now();
    try{chartStore().setItem(chartKey,JSON.stringify([...exploredGround.rows]));chartDirty=false}catch{}
  }
  addEventListener('pagehide',saveChart);
  function switchChart(key){
    if(key===chartKey)return;
    saveChart();mapRefresh=0;chartKey=key;exploredGround=new SurfaceChart(PlanetSurface.fieldLabelRange);chartDirty=false;
    try{exploredGround.restore(JSON.parse(chartStore().getItem(key)))}catch{}
  }
  const nearby=site=>dist(player,site)<=PlanetSurface.fieldLabelRange;
  function showSuitDetails(value){
    $('suitDetails').hidden=!value;
    $('suitToggle').setAttribute('aria-expanded',String(value));
  }
  $('suitToggle').onclick=()=>showSuitDetails($('suitDetails').hidden);
  const compactDeck=matchMedia('(max-width: 1050px), (max-height: 580px), (orientation: portrait)');
  let flightDeckChoice=null,fieldDeckOpen=false,deckGround=null,combatDeckOpen=false,deckCombat=false;
  function syncDeck(){
    const ground=onGround();
    deckCombat=!!mixed()&&OrbitFeedback.active(player,belt);
    const open=ground?fieldDeckOpen:deckCombat?combatDeckOpen:(flightDeckChoice??!compactDeck.matches);
    deckGround=ground;
    $('helm').classList.toggle('deck-open',open);
    $('instrumentDeck').hidden=!open;
    $('fieldDeck').setAttribute('aria-expanded',String(open));
    setText('fieldDeck',ground?'현장 단말':'선내 계기');
  }
  compactDeck.addEventListener('change',syncDeck);
  $('fieldDeck').onclick=()=>{
    const open=$('instrumentDeck').hidden;
    if(onGround())fieldDeckOpen=open;
    else if(deckCombat)combatDeckOpen=open;
    else flightDeckChoice=open;
    syncDeck();
  };
  function setDial(id,level,value){
    const dial=$(id+'Dial');
    if(dial.dataset.reading===value)return;
    dial.dataset.reading=value;
    const meter=$(id+'Meter');
    if(id==='shield')$('suitToggle').style.setProperty('--sweep',Math.max(0,Math.min(100,level*100))+'%');
    if(meter){
      meter.style.setProperty('--level',Math.max(0,Math.min(100,level*100))+'%');
      meter.querySelector('b').textContent=value;
      meter.classList.toggle('depleted',level<=0);
    }
    dial.style.setProperty('--sweep',(Math.max(0,Math.min(1,level))*296)+'deg');
    dial.setAttribute('aria-label',dial.title+' '+value);
    dial.setAttribute('role','img');
  }
  const mapCanvas=$('mapCanvas'),mapCtx=mapCanvas.getContext('2d');
  function setOverview(value){
    overview=value;mapRefresh=0;
    $('fieldMap').classList.toggle('expanded',value);
    $('mapZoom').setAttribute('aria-pressed',String(value));
    $('mapZoom').textContent=value?'축소':'확대';
  }
  function syncMap(){
    $('fieldMap').classList.toggle('folded',!mapOpen);
    $('mapToggle').setAttribute('aria-expanded',String(mapOpen));
    const name=groundTrial?.battle?.kit.region.name||kit?.region.name||PlanetSurface.name;
    $('mapPlanet').textContent=name+' 행성';
    $('mapToggle').title=name+' 행성 지도 '+(mapOpen?'접기':'열기')+' · M';
    $('mapToggle').setAttribute('aria-label',$('mapToggle').title);
    $('mapFoldIcon').textContent=mapOpen?'▴':'▾';
  }
  function toggleMap(){
    if(!(onGround()||groundTrial?.battle)||paused||BrokerDesk.active)return;
    mapOpen=!mapOpen;
    try{localStorage.setItem('fieldMinimapOpen',mapOpen?'1':'0')}catch{}
    setOverview(false);syncMap();hud();view.focus();
  }
  function surfaceShortcut(key,e){
    if(key!=='i'&&key!=='m')return false;
    if(!e.repeat){
      if(key==='m')toggleMap();
      else showSuitDetails($('suitDetails').hidden);
    }
    return true;
  }
  $('mapToggle').onclick=toggleMap;
  $('mapZoom').onclick=()=>{setOverview(!overview);hud();view.focus()};
  function drawFieldMap(position,heading,ship,goal){
    const circular=!!groundTrial?.battle?.swarm&&!groundTrial.battle.practice&&!overview;
    const height=circular?mapCanvas.width:234;
    if(mapCanvas.height!==height)mapCanvas.height=height;
    const w=mapCanvas.width,h=mapCanvas.height;
    const bounds=exploredGround.bounds;
    const cx=overview?(bounds.left+bounds.right)/2:position.x,cy=overview?(bounds.top+bounds.bottom)/2:position.y;
    const combat=groundTrial?.battle?.swarm&&!groundTrial.battle.practice;
    const scale=overview?Math.min(w/(bounds.right-bounds.left+18),h/(bounds.bottom-bounds.top+18)):w/(combat?49:85);
    const sx=x=>w/2+(x-cx)*scale,sy=y=>h/2+(y-cy)*scale;
    const ctx=mapCtx;
    // The bank camera faces +Y. Rotate the entire chart, fog and bearing
    // together so a site on the right also appears on the right of the map.
    ctx.save();
    if(groundTrial?.battle?.patrol){ctx.translate(w,h);ctx.rotate(Math.PI)}
    // Clip the entire geographical layer, including marker outlines, to explored ground.
    ctx.fillStyle=circular?'#071526':'#0b131a';ctx.fillRect(0,0,w,h);
    ctx.save();ctx.beginPath();
    for(const [y,spans] of exploredGround.rows){
      if(sy(y+1)<0||sy(y)>h)continue;
      for(const [left,right] of spans){
        if(sx(right)>0&&sx(left)<w)ctx.rect(sx(left),sy(y),(right-left)*scale,scale);
      }
    }
    ctx.clip();ctx.fillStyle=circular?'#1b4456':'#284347';ctx.fillRect(0,0,w,h);
    const step=10**Math.ceil(Math.log10(32/scale));
    ctx.strokeStyle='#3b585b';ctx.lineWidth=1;ctx.beginPath();
    for(let x=Math.floor((cx-w/2/scale)/step)*step;sx(x)<w;x+=step){ctx.moveTo(sx(x),0);ctx.lineTo(sx(x),h)}
    for(let y=Math.floor((cy-h/2/scale)/step)*step;sy(y)<h;y+=step){ctx.moveTo(0,sy(y));ctx.lineTo(w,sy(y))}
    ctx.stroke();
    const arena=PlanetSurface.arena;
    if(arena){
      ctx.strokeStyle='#86b8bf';ctx.lineWidth=1.5;
      ctx.strokeRect(sx(arena.left),sy(arena.front),(arena.right-arena.left)*scale,(arena.back-arena.front)*scale);
      for(const obj of [...arena.blocks,...Voyage.zones[arena.leg]]){
        ctx.fillStyle=obj.ice?'#a1dcfa':obj.h?'#101c21':'#ed9557';
        ctx.beginPath();ctx.arc(sx(obj.x),sy(obj.y),obj.r*scale,0,Math.PI*2);ctx.fill();
      }
    }else{
      ctx.beginPath();ctx.strokeStyle='#72b9c1';ctx.lineWidth=Math.max(2,3*scale);
      for(let px=0;px<=w;px+=2){
        const py=sy(PlanetSurface.creek(cx+(px-w/2)/scale));
        if(!px)ctx.moveTo(px,py);else ctx.lineTo(px,py);
      }
      ctx.stroke();
    }
    if(combat){
      if(groundTrial.battle.slo)SloPatrol.map(ctx,groundTrial.battle,sx,sy,scale);
      for(const e of groundTrial.battle.enemies){
        if(e.hp<=0||!exploredGround.contains(e))continue;
        const x=sx(e.x),y=sy(e.y);
        ctx.beginPath();
        if(e.chief){
          ctx.moveTo(x,y-10);ctx.lineTo(x+10,y);ctx.lineTo(x,y+10);ctx.lineTo(x-10,y);ctx.closePath();
        }else ctx.arc(x,y,e.small?3.6:5.4,0,2*Math.PI);
        ctx.fillStyle=e.chief?'#ff795e':'#ffa087';ctx.fill();
        ctx.strokeStyle=e.chief?'#fff3de':'#32151c';ctx.lineWidth=1.8;ctx.stroke();
      }
    }
    if(ship){ctx.fillStyle='#e7edf1';ctx.fillRect(sx(ship.x)-6,sy(ship.y)-6,12,12)}
    for(const c of groundTrial?.battle?.swarm?.cases||[]){
      if(!c.found||c.opened!==null)continue;
      ctx.fillStyle='#11202a';ctx.fillRect(sx(c.x)-4,sy(c.y)-4,8,8);
      ctx.strokeStyle=BankEvents.isMelee(c.item)?'#83f9f5':'#ffce77';ctx.lineWidth=2;
      ctx.strokeRect(sx(c.x)-4,sy(c.y)-4,8,8);
    }
    if(goal){
      ctx.save();ctx.translate(sx(goal.x),sy(goal.y));ctx.rotate(Math.PI/4);
      ctx.strokeStyle='#ffbc75';ctx.lineWidth=3;ctx.strokeRect(-7,-7,14,14);ctx.restore();
    }
    ctx.restore();
    ctx.save();ctx.translate(sx(position.x),sy(position.y));ctx.rotate(heading);
    ctx.beginPath();ctx.moveTo(11,0);ctx.lineTo(-7,-7);ctx.lineTo(-4,0);ctx.lineTo(-7,7);ctx.closePath();
    ctx.fillStyle='#91ffdc';ctx.fill();ctx.strokeStyle='#163833';ctx.lineWidth=2;ctx.stroke();ctx.restore();
    ctx.restore();
    if(!circular){ctx.font='bold 19px monospace';ctx.fillStyle='#d4e7e4';ctx.fillText('N ↑',9,21)}
  }
  let stick=null;
  let missileCursor=null;
  function clearMissileAim(){
    missileCursor=null;
    if(belt)belt.aimPoint=null;
    view.classList.remove('aiming-missile');
    $('missileGuide').hidden=true;
  }
  function updateMissilePoint(){
    if(!missileCursor)return;
    const scale=Math.min(view.width/660,view.height/600)*(flightView===1?orbitZoom:1);
    const x=500+(missileCursor.u-.5)*view.width/scale,y=300+(missileCursor.v-.5)*view.height/scale;
    const kick=belt.impact*18*preferences.shake/100;
    belt.aimPoint=flightView===1?{x:player.x+lookX+x-500-Math.sin(clock*95)*kick,
      y:player.y+lookY+y-300-Math.cos(clock*83)*kick,z:player.z}:
      SpatialFlight.aimPoint(player,flightView,chaseYaw,boostGlow,entryScene==='ship-modules',x,y,missileCursor.depth,belt.sortie?.blend,belt.sortie?.focus);
    const p=belt.aimPoint;
    setText('aimDistance',p?'거리 '+OrbitNav.distance(Math.hypot(p.x-player.x,p.y-player.y,p.z-player.z)*OrbitNav.kmPerUnit):'시야 밖');
  }
  function pointMissileAt(e){
    const r=view.getBoundingClientRect();
    missileCursor.u=(e.clientX-r.left)/r.width;missileCursor.v=(e.clientY-r.top)/r.height;
    updateMissilePoint();
  }
  function changeAimDepth(amount){
    if(!missileCursor||flightView!==3)return;
    missileCursor.depth=Math.max(85,Math.min(600,missileCursor.depth+amount));updateMissilePoint();draw();
  }
  function releaseStick(cancelGather=true){
    stick=null;
    if(cancelGather)FieldKit.stopGather(kit);
    if(!keys.has('f')&&!kit?.autoTarget){FieldKit.releaseDrill(kit);syncDrillSound()}
    pumpSound();
  }
  view.addEventListener('wheel',e=>{
    if(missileCursor&&flightView===3){e.preventDefault();changeAimDepth(Math.sign(e.deltaY)*35);return}
    if(paused||phase!=='field'||groundMotion.first)return;
    e.preventDefault();
    const step=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?view.clientHeight:1);
    groundMotion.followDistance=Math.max(1.35,Math.min(6,(groundMotion.followDistance??4.25)*Math.exp(step*.0014)));
  },{passive:false});
  view.addEventListener('pointerdown',e=>{
    if(groundTrial||e.button!==0||paused||stick)return;
    if(missileCursor){e.preventDefault();pointMissileAt(e);launchMissile();return}
    view.setPointerCapture(e.pointerId);view.focus();
    stick={id:e.pointerId,x:e.clientX,y:e.clientY,downX:e.clientX,downY:e.clientY,moved:false,yaw:0,pitch:0};
    if(phase==='field'&&kit){
      const b=view.getBoundingClientRect(),picked=FieldKit.pick(kit,(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height);
      if(preferences.autoGather&&(kit.autoTarget||['ore','water','gas'].includes(picked?.kind))){
        // Wait for pointerup so dragging to look around never toggles a job.
        stick.gather=picked||kit.autoTarget;return;
      }
      if(picked?.kind==='ore'){stick.vein=picked;stick.held=0}
      if(picked?.kind==='water'||picked?.kind==='gas'){
        FieldKit.select(kit,3);stick.source=picked;
      }
    }
  });
  view.addEventListener('pointermove',e=>{
    if(missileCursor){pointMissileAt(e);return}
    if(!stick||stick.id!==e.pointerId)return;
    if(onGround()){
      if(!stick.moved&&Math.hypot(e.clientX-stick.downX,e.clientY-stick.downY)>5){
        stick.moved=true;
        if(stick.drilling&&!keys.has('f')){FieldKit.releaseDrill(kit);syncDrillSound()}
      }
      lookAround((e.clientX-stick.x)*.005,(e.clientY-stick.y)*.004);
      stick.x=e.clientX;stick.y=e.clientY;return;
    }
    const travel=Math.min(75,view.clientWidth*.16);
    const axis=d=>Math.sign(d)*Math.min(1,Math.max(0,(Math.abs(d)-4)/(travel-4)));
    stick.yaw=axis(e.clientX-stick.x);stick.pitch=axis(stick.y-e.clientY);
  });
  view.addEventListener('pointerup',e=>{
    if(phase!=='field'||paused||!kit||!stick||stick.id!==e.pointerId||stick.moved||stick.drilling||stick.source)return;
    if(stick.gather){toggleGather(stick.gather);return}
    const b=view.getBoundingClientRect(),x=(e.clientX-b.left)/b.width,y=(e.clientY-b.top)/b.height;
    if(preferences.autoGather&&(kit.tool===2||kit.tool===3))return;
    useTool(FieldKit.pick(kit,x,y),kit.clickRay?.(x,y));
    if(kit.fx?.vein&&kit.fx.runTime===0){kit.fx.tap=true;syncDrillSound()}
  });
  view.addEventListener('lostpointercapture',()=>{
    if(kit?.fx?.tap&&!stick?.drilling){stick=null;return}
    releaseStick(false);
  });
  const viewButtons=Array.from(document.querySelectorAll('[data-view]'));
  const fittingControls=$('fittingControls');
  const antennaButton=$('antennaDeployment');
  let antennaRaised=false;
  function setAntennaTarget(raised){
    antennaRaised=raised;
    antennaButton.textContent=raised?'안테나 접기':'안테나 펼치기';
    antennaButton.setAttribute('aria-pressed',String(raised));
  }
  function showFitting(id){
    if(id!==ExpeditionVessel.fitting)setAntennaTarget(false);
    ExpeditionVessel.setFitting(id);
    antennaButton.hidden=id!=='antenna';
    for(const button of fittingControls.querySelectorAll('[data-fitting]')){
      button.setAttribute('aria-pressed',String(button.dataset.fitting===id));
    }
  }
  function fitWeapon(id){
    if(trip){
      belt.auxLaser=!!belt.maxFit||!!BrokerDesk.state.shipLaser||!!passage?.rewards.includes('laser');
      if(id==='laser')id='popgun';
    }
    if(belt.laserInstalled!==(id==='laser')){
      if(belt.craft)FlightCraft.equip(belt,belt.craft);
    }
    belt.laserInstalled=id==='laser';
    ExpeditionVessel.setWeapon(id);
    for(const button of fittingControls.querySelectorAll('[data-weapon]')){
      button.setAttribute('aria-pressed',String(button.dataset.weapon===id));
    }
  }
  fittingControls.onclick=e=>{
    if(e.target===antennaButton){setAntennaTarget(!antennaRaised);view.focus();return}
    const weapon=e.target.closest('[data-weapon]');
    if(weapon){fitWeapon(weapon.dataset.weapon);view.focus();hud();draw();return}
    const button=e.target.closest('[data-fitting]');
    if(!button)return;
    showFitting(button.dataset.fitting);view.focus();draw();
  };
  function chooseView(n){
    if(onPassage())return;
    if(onGround()||landing())return;
    clearMissileAim();
    flightView=n;chaseYaw=player.a;
    if(belt.sortie)belt.sortie.overhead=n===1;
    if(n===1)warmOverhead();
    for(const b of viewButtons)b.setAttribute('aria-pressed',String(Number(b.dataset.view)===n));
    if(!paused)view.focus();
    draw();
  }
  for(const b of viewButtons)b.onclick=()=>chooseView(Number(b.dataset.view));
  function useSystem(){
    if(paused||phase!=='flight'||missileCursor||!FlightCraft.activate(belt,player))return;
    if(belt.craft==='A'){
      const cooldown=recharge;
      burstTime=recharge=0;
      boost();
      recharge=cooldown;
    }else{
      const cue={B:'tune',C:'primed',D:'salvage',F:'resonate',G:'rush',H:'tune',I:'nova',J:'shear',K:'snap',L:'chime'};
      effect(cue[belt.craft]);
    }
    message(tr('module'+belt.craft)+' · '+skillDescription(belt.craft));hud();
  }
  function boost(){
    if(paused||onGround()||landing()||recharge>0||burstTime>0||!player.hull)return;
    const limit=FlightCraft.drive(belt,drives[driveIndex]).limit,cp=Math.cos(player.pitch);
    const nx=Math.cos(player.a)*cp,ny=Math.sin(player.a)*cp,nz=Math.sin(player.pitch);
    const forward=player.vx*nx+player.vy*ny+player.vz*nz;
    const dash=FlightCraft.swift(belt)&&belt.sortie?.mode==='combat';
    const kick=Math.min(limit*(dash?1.66:1.2),Math.max(0,limit*(dash?OrbitNav.dashLimit:3.6)-forward));
    player.vx+=nx*kick;player.vy+=ny*kick;player.vz+=nz*kick;
    if(FlightCraft.swift(belt)){
      FlightCraft.ignite(belt,player);
      burstTime=dash&&belt.sortie.assisted&&flightView===1?.28:FlightCraft.specs.A.burn;recharge=FlightCraft.specs.A.recharge;
    }else{burstTime=1.45;recharge=5.45}
    effect('boost');
    if(dash)effect('rush',{cutter:true});
  }
  function upgradeDrive(){
    if(paused||phase!=='flight'||driveIndex!==0||belt.cargo.합금+belt.cargo.철니켈<driveCost)return;
    const alloy=Math.min(belt.cargo.합금,driveCost);
    belt.cargo.합금-=alloy;belt.cargo.철니켈-=driveCost-alloy;driveIndex=1;
    message('추진기 개량 완료 · 같은 선체에서 최대 추력이 50% 증가했습니다.');ping(820);hud();
  }
  function weaponSound(kind,weapon,enhanced){
    const now=audio.currentTime;
    function layer(type,from,to,length,level,delay=0){
      const at=now+delay,envelope=audio.createGain();
      envelope.gain.setValueAtTime(.0001,at);envelope.gain.exponentialRampToValueAtTime(level,at+.004);
      envelope.gain.exponentialRampToValueAtTime(.0001,at+length);envelope.connect(audioOutput());
      let source;
      if(type==='noise'){
        const buffer=audio.createBuffer(1,Math.ceil(length*audio.sampleRate),audio.sampleRate);
        const data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
        source=audio.createBufferSource();source.buffer=buffer;
        const filter=audio.createBiquadFilter();filter.type='bandpass';filter.Q.value=.9;
        filter.frequency.setValueAtTime(from,at);filter.frequency.exponentialRampToValueAtTime(to,at+length);
        source.connect(filter);filter.connect(envelope);
      }else{
        source=audio.createOscillator();source.type=type;source.frequency.setValueAtTime(from,at);
        source.frequency.exponentialRampToValueAtTime(to,at+length);source.connect(envelope);
      }
      source.start(at);source.stop(at+length);
    }
    if(kind==='crystalHit'||kind==='brineHit'||kind==='deflect'||kind==='resonate')waveMix?.duck();
    if(kind==='crystalHit'||kind==='brineHit'){
      // A dry crack, then the low impact and the debris breaking loose.
      layer('noise',3800,880,.046,.49);
      layer('triangle',174,75,.135,.23,.005);
      layer('sine',104,43,.31,.32,.012);
      if(waveMix)layer('noise',710,140,.33,.48,.023);
    }
    if(kind==='plateHit'){
      layer('noise',5900,2300,.055,.34);layer('triangle',2180,1810,.17,.115);
      layer('triangle',1240,920,.24,.074,.016);
    }else if(kind==='crystalHit'){
      layer('triangle',1620,970,.11,.13);
      for(let i=0;i<4;i++){
        layer('noise',5400-i*580,2100,.09,.28-i*.035,.048+.031*i);
        layer('sine',1930+i*483,1580+i*370,.135,.09-i*.014,.05+.031*i);
      }
    }else if(kind==='brineHit'){
      layer('noise',1820,300,.28,.61,.025);
      layer('noise',720,3200,.23,.38,.072);
      layer('sine',388,166,.088,.12,.068);layer('sine',620,324,.071,.09,.118);
    }else if(kind==='hatch'){
      layer('noise',2200,750,.08,.20);layer('sine',118,52,.12,.17);
      layer('noise',3400,850,.41,.13,.085);layer('triangle',94,66,.67,.085,.16);
      layer('noise',650,190,.13,.14,.85);layer('sine',96,39,.15,.18,.86);
    }else if(kind==='deckStep'){
      layer('noise',850,250,.065,.12);layer('sine',104,57,.105,.09,.012);
    }else if(kind==='guard'){
      layer('sine',270,1020,.16,.13);layer('sine',480,650,.38,.08,.05);
    }else if(kind==='deflect'){
      layer('noise',1200,4600,.08,.24);layer('triangle',440,1340,.16,.16);
    }else if(kind==='spark'){
      for(let i=0;i<3;i++)layer('noise',5600,800,.07,.23,i*.047);
      layer('triangle',1240,630,.11,.056);
    }else if(kind==='echo'){
      layer('triangle',880,170,.13,.24);layer('noise',2400,600,.15,.22);
    }else if(kind==='resonate'){
      layer('sine',142,34,.43,.35);layer('noise',1300,220,.31,.32);
      layer('triangle',245,137,.25,.095,.06);layer('noise',710,180,.35,.27,.02);
    }else if(kind==='locker'){
      layer('noise',2380,720,.07,.13);layer('triangle',275,105,.12,.065,.035);
    }else if(kind==='rim'&&weapon==='scatter'){
      layer('noise',3900,1400,.04,.36);layer('triangle',736,441,.13,.14);layer('triangle',323,176,.09,.10);
    }else if(kind==='ground'&&weapon==='scatter'){
      layer('noise',1930,240,.19,.44);layer('sine',148,46,.23,.34);layer('triangle',285,103,.12,.16,.009);
      layer('triangle',510,183,.12,.09,.055);layer('noise',2180,580,.14,.12,.14);
    }else if(['scatter','lance','hush'].includes(weapon)&&kind!=='pulse'){
      const quiet=weapon==='hush';
      layer('noise',quiet?3100:4900,quiet?1500:650,quiet?.045:.095,quiet?.13:.43);
      layer('triangle',quiet?870:560,quiet?420:115,.17,quiet?.09:.27,.008);
      if(!quiet)layer('sine',167,55,.20,.30,.014);
      if(kind==='break'){
        layer('triangle',640,67,.38,quiet?.105:.18,.035);
        layer('noise',1730,420,.15,quiet?.08:.21,.17);
      }
    }else if(weapon==='hush'){
      layer('noise',3900,2000,.035,.12);layer('sine',1300,490,.11,.115);
    }else if(weapon==='scatter'){
      layer('noise',4200,490,.16,.50);layer('triangle',315,76,.12,.23);
      layer('sine',158,46,.21,.32);layer('noise',2100,680,.09,.17,.052);
    }else if(weapon==='lance'){
      layer('noise',4900,1450,.055,.36);layer('triangle',2150,480,.19,.23);
      layer('sine',240,50,.22,.31);layer('sine',720,310,.20,.10,.047);
    }else if(weapon==='auger'){
      layer('noise',2200,280,.29,.42);layer('sine',138,42,.32,.35,.012);
      for(let i=0;i<4;i++)layer('noise',2600+i*340,600,.07,.14-i*.019,.08+i*.061);
    }else if(kind==='swing'){
      layer('noise',780,3000,.105,.21);layer('noise',2400,520,.12,.15,.047);
      if(enhanced)layer('sine',112,285,.16,.11);
    }else if(kind==='pulse'&&waveMix){
      layer('noise',4600,820,.092,.34);layer('triangle',295,134,.09,.17);
      layer('sine',144,58,.16,.24,.008);
      if(enhanced){
        layer('noise',940,220,.26,.29,.015);layer('sine',87,41,.27,.27);
        layer('triangle',910,770,.115,.046,.019);
      }
    }else if(kind==='pulse'){
      layer('sine',235,52,.15,.19);layer('triangle',1580,310,.082,.12);layer('noise',4200,1200,.045,.23);
      if(enhanced){layer('sine',122,38,.24,.21);layer('triangle',920,410,.16,.10,.035)}
    }else{
      const blunt=weapon==='baton';
      // A short, broadband edge reads on small speakers; the lower body arrives just behind it.
      layer('noise',blunt?3800:5200,blunt?1100:1800,.036,.48);
      layer('triangle',blunt?212:370,blunt?82:145,.105,blunt?.18:.13,.009);
      layer('sine',blunt?148:290,blunt?45:88,.21,blunt?.31:.19,.012);
      layer('noise',blunt?2400:4600,780,blunt?.13:.087,.29,.017);
      layer('triangle',blunt?746:1280,blunt?601:620,.19,.085);
      if(enhanced){
        layer('sine',blunt?102:196,blunt?37:55,.22,.19,blunt?.077:.034);
        layer('triangle',blunt?492:1730,blunt?263:780,.24,.085,.06);
      }
      if(kind==='break'){layer('noise',2800,280,.29,.28,.026);layer('triangle',410,71,.27,.13,.035)}
    }
  }
  // Mechanical transients and a low, longer pressure tail. Keep noise out of
  // the simulation RNG and leave headroom for several simultaneous contacts.
  function hullSound(kind,t,out){
    const layers={
      counter:[[0,3900,580,.11,.21],[.018,510,75,.38,.21],[.076,1920,370,.18,.069]],
      nova:[[0,1380,140,.23,.23],[.025,370,56,.63,.26],[.103,2680,510,.29,.078]],
      rupture:[[0,2180,215,.16,.16],[.057,640,68,.47,.24],[.16,3700,510,.19,.088],[.23,590,98,.31,.125]],
      snap:[[0,5010,752,.067,.21],[.016,860,102,.27,.16]],
      ripple:[[0,1230,220,.126,.113]]
    }[kind];
    if(!layers)return;
    let seed=719;
    for(const [delay,from,to,len,level] of layers){
      const start=t+delay,filter=audio.createBiquadFilter(),env=audio.createGain();
      const noise=audio.createBufferSource(),buffer=audio.createBuffer(1,Math.ceil(len*audio.sampleRate),audio.sampleRate);
      const data=buffer.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=(seed=Math.imul(seed,16807))/2147483648;
      noise.buffer=buffer;filter.type='bandpass';filter.Q.value=.65;
      filter.frequency.setValueAtTime(from,start);
      filter.frequency.exponentialRampToValueAtTime(to,start+len*.85);
      env.gain.setValueAtTime(0,start);env.gain.linearRampToValueAtTime(level,start+.002);
      env.gain.exponentialRampToValueAtTime(level*.41,start+len*.29);
      env.gain.exponentialRampToValueAtTime(.0001,start+len);
      noise.connect(filter);filter.connect(env);env.connect(out);noise.start(start);
    }
  }
  function effect(kind,weapon,enhanced=false){
    if(!sound||!audio)return;
    if(mixed()&&orbitMix?.effect(kind,weapon,belt.laserInstalled?null:belt.craft))return;
    if(groundAudio()?.effect(kind,weapon,enhanced))return;
    if(['recall','snap','primed','surge','sear','parry','shear','pierce','rupture','discharge','rush','evade','counter','nova','ripple','perfect'].includes(kind)){
      const cues={
        perfect:[[0,2350,285,.125,.062],[.014,110,49,.22,.13],[.06,587,587,.27,.07],[.122,880,880,.32,.062],[.176,1175,1175,.5,.05]],
        evade:[[0,480,1450,.16,.056],[.049,1050,1890,.23,.034],[0,176,59,.2,.09]],
        ripple:[[0,690,145,.12,.069],[.003,163,72,.24,.122]],
        counter:[[0,2260,153,.13,.07],[0,218,40,.29,.18],[.029,120,61,.32,.1],[.037,1300,670,.18,.046],[.062,249,94,.36,.085]],
        nova:[[0,144,39,.57,.182],[0,815,97,.25,.05],[.04,171,71,.32,.09],[.083,302,82,.57,.086]],
        rush:[[0,228,54,.24,.12],[0,94,220,.44,.046],[.052,482,104,.42,.032]],
        shear:[[0,4170,340,.075,.078],[.004,231,43,.28,.18],[.018,1690,302,.18,.06],[.052,118,38,.38,.14],[.068,3130,1550,.24,.024]],
        pierce:[[0,2340,180,.066,.073],[.003,172,44,.16,.132],[.026,849,283,.1,.036]],
        rupture:weapon==='frigate'||weapon==='flagship'?
          [[0,410,98,.16,.11],[.076,550,74,.18,.1],[.15,240,42,.48,.21],[.156,890,87,.28,.078],[.22,112,33,.76,.15]]:
          weapon==='salvo'?[[0,1630,138,.11,.081],[.072,264,47,.3,.159],[.108,1270,104,.14,.083],[.119,152,36,.37,.134]]:
          weapon==='field'?[[0,180,1180,.13,.068],[.13,750,73,.18,.093],[.134,148,40,.44,.17],[.14,1600,860,.35,.042]]:
          [[0,820,122,.09,.085],[.035,330,57,.22,.15],[.053,112,35,.49,.16],[.092,780,80,.23,.045]],
        discharge:[[0,922,133,.048,.043],[0,246,67,.115,.089]],
        parry:[[0,1350,280,.18,.06],[.025,260,1650,.34,.048],[0,133,46,.32,.115]],
        recall:[[0,150,1040,.18,.061],[.045,330,1680,.15,.04]],
        snap:[[0,206,35,.34,.145],[.014,2520,180,.156,.046],[.043,790,64,.31,.068]],
        primed:[[0,660,660,.14,.044],[.082,990,990,.24,.045],[.15,1320,1320,.24,.024]],
        surge:[[0,490,66,.86,.074],[0,1460,156,.23,.044],[.026,90,51,.92,.12],[.03,155,92,.82,.044]],
        sear:[[0,223,45,.22,.08],[.012,820,64,.14,.04]]
      };
      const out=audioOutput(),t=audio.currentTime;
      hullSound(kind,t,out);
      if(kind==='shear'||kind==='rush'){
        const slash=kind==='shear',len=slash?.17:.56;
        const buffer=audio.createBuffer(1,Math.ceil(len*audio.sampleRate),audio.sampleRate);
        const samples=buffer.getChannelData(0);
        // Local noise avoids changing asteroid generation when audio is enabled.
        let seed=817;
        for(let i=0;i<samples.length;i++)samples[i]=((seed=Math.imul(seed,16807))|0)/2147483648;
        const noise=audio.createBufferSource(),tone=audio.createBiquadFilter(),env=audio.createGain();
        noise.buffer=buffer;tone.type='bandpass';tone.Q.value=slash?1.1:.7;
        tone.frequency.setValueAtTime(slash?6600:440,t);
        tone.frequency.exponentialRampToValueAtTime(slash?1830:2400,t+len*.34);
        tone.frequency.exponentialRampToValueAtTime(slash?480:180,t+len);
        env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(slash?.22:.105,t+(slash?.004:.12));
        env.gain.exponentialRampToValueAtTime(.0001,t+len);
        noise.connect(tone);tone.connect(env);
        if(slash&&audio.createStereoPanner){
          const pan=audio.createStereoPanner();pan.pan.value=.58*(weapon||0);
          env.connect(pan);pan.connect(out);
        }else env.connect(out);
        noise.start(t);
      }
      for(const [delay,f,to,len,volume] of cues[kind]){
        const osc=audio.createOscillator(),env=audio.createGain(),start=t+delay;
        osc.type=kind==='primed'||f<245?'sine':'triangle';
        osc.frequency.setValueAtTime(f,start);osc.frequency.exponentialRampToValueAtTime(to,start+len);
        env.gain.setValueAtTime(0,start);env.gain.linearRampToValueAtTime(volume,start+Math.min(.008,len*.04));
        if(kind==='surge'&&len>.5)env.gain.linearRampToValueAtTime(volume*.68,start+len*.8);
        env.gain.exponentialRampToValueAtTime(.0001,start+len);
        osc.connect(env);env.connect(out);osc.start(start);osc.stop(start+len);
      }
      return;
    }

    if(groundAudio()&&kind==='collect'){waveMix.cue('pickup');return}
    if(['hatch','deckStep','locker','brineHit','crystalHit','plateHit','guard','deflect','spark','resonate','echo'].includes(kind)){weaponSound(kind);return}
    if(['baton','launcher','auger','scatter','lance','hush','pulse'].includes(weapon)){weaponSound(kind,weapon,enhanced);return}
    const tones={chime:[1120,660,.34],ratchet:[1700,430,.06],crush:[360,39,.29],slice:[1450,80,.29],ripple:[730,172,.095],tune:[295,960,.55],salvage:[166,32,.36],hatch:[142,54,.82],locker:[230,95,.16],pop:[265,84,.075],pulse:[1000,145,.15],missile:[130,610,.28],shock:[120,27,.48],hit:[620,118,.12],break:[185,30,.35],impact:[90,30,.25],touchdown:[85,32,.17],collect:[640,980,.09],boost:[52,176,.95],drill:[170,66,.16],swing:[230,49,.18]};
    const [from,to,duration]=tones[kind],now=audio.currentTime;
    const osc=audio.createOscillator(),gain=audio.createGain();
    osc.type=kind==='pulse'?'sawtooth':kind==='collect'?'sine':'triangle';osc.frequency.setValueAtTime(from,now);osc.frequency.exponentialRampToValueAtTime(to,now+duration);
    gain.gain.setValueAtTime(.07,now);gain.gain.exponentialRampToValueAtTime(.001,now+duration);
    osc.connect(gain);gain.connect(audioOutput());osc.start(now);osc.stop(now+duration);
    if(kind==='break'||kind==='hit'||kind==='boost'||kind==='shock'||kind==='hatch'||kind==='salvage'){
      const buffer=audio.createBuffer(1,Math.ceil(duration*audio.sampleRate),audio.sampleRate);
      const data=buffer.getChannelData(0);
      let seed=391;
      for(let i=0;i<data.length;i++)data[i]=((seed=Math.imul(seed,16807))/2147483648)*(1-i/data.length)**3;
      const noise=audio.createBufferSource(),filter=audio.createBiquadFilter();
      noise.buffer=buffer;filter.type='lowpass';filter.frequency.value=kind==='break'?1800:3400;
      noise.connect(filter);filter.connect(gain);noise.start(now);
    }
  }
  function message(txt){
    const row=document.createElement('article'),time=document.createElement('time');
    time.textContent=String(Math.floor(clock/60)).padStart(2,'0')+':'+String(Math.floor(clock%60)).padStart(2,'0');
    row.append(time,txt);$('logs').prepend(row);while($('logs').children.length>3)$('logs').lastChild.remove();
  }
  function ping(f=520){
    if(!sound||!audio)return;
    const osc=audio.createOscillator(),amp=audio.createGain();osc.frequency.value=f;
    osc.connect(amp);amp.connect(audioOutput());amp.gain.setValueAtTime(.055,audio.currentTime);
    amp.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.22);osc.start(audio.currentTime);osc.stop(audio.currentTime+.22);
  }
  let pumpVoice=null;
  const pumpSounds={};
  function pumpSound(){
    const mode=phase==='field'&&kit?.flow&&sound&&audio&&!paused&&!BrokerDesk.active&&
      (kit.autoTarget||keys.has('f')||stick?.source&&!stick.moved)?kit.module:null;
    if(mode=== (pumpVoice?.mode??null))return;
    if(pumpVoice){
      const {source,gain}=pumpVoice,t=audio.currentTime;
      gain.gain.setTargetAtTime(.0001,t,.018);source.stop(t+.11);pumpVoice=null;
    }
    if(!mode)return;
    if(!pumpSounds[mode]){
      const buffer=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate),samples=buffer.getChannelData(0);
      let grain=0;
      for(let i=0;i<samples.length;i++){
        const t=i/audio.sampleRate,a=t*TAU,white=Math.random()*2-1;
        grain+=.14*(white-grain);
        const bubble=(t*7)%1,stroke=(.5+.5*Math.cos(a*6.5))**3;
        samples[i]=mode==='water'?grain*.55+.20*Math.sin(a*73)+.27*Math.exp(-bubble*6)*Math.sin(bubble*(100+40*bubble)):
          (white-grain)*(.14+.26*stroke)+(.16+.30*stroke)*Math.sin(a*94+.45*Math.sin(a*6.5));
      }
      pumpSounds[mode]=buffer;
    }
    const source=audio.createBufferSource(),gain=audio.createGain(),t=audio.currentTime;
    source.buffer=pumpSounds[mode];source.loop=true;source.connect(gain);gain.connect(fieldOutput());
    gain.gain.setValueAtTime(.001,t);gain.gain.setTargetAtTime(.38,t,.052);
    source.onended=()=>{source.disconnect();gain.disconnect()};source.start(t);
    pumpVoice={source,gain,mode};
  }
  let drillVoice=null,drillBuffer=null;
  function syncDrillSound(){
    const fx=kit?.fx;
    const cutting=audio&&sound&&!paused&&!BrokerDesk.active&&phase==='field'&&
      fx?.vein&&!fx.broken&&!fx.released&&(kit.autoTarget||keys.has('f')||(stick?.drilling&&!stick.moved)||fx.tap&&fx.runTime<.09);
    if(Boolean(cutting)===Boolean(drillVoice))return;
    const now=audio.currentTime;
    if(!cutting){
      const {source,volume}=drillVoice;
      volume.gain.cancelAndHoldAtTime(now);
      volume.gain.setTargetAtTime(.0001,now,.017);
      source.playbackRate.cancelAndHoldAtTime(now);
      source.playbackRate.setTargetAtTime(.44,now,.026);
      source.stop(now+.10);drillVoice=null;return;
    }
    if(!drillBuffer){
      // Whole revolutions in the loop keep the motor and tooth chatter in phase.
      drillBuffer=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate);
      const data=drillBuffer.getChannelData(0),tau=Math.PI*2;
      let grain=0;
      for(let i=0;i<data.length;i++){
        const t=i/audio.sampleRate,wobble=.22*Math.sin(t*tau*3.5)+.12*Math.sin(t*tau*5);
        const motor=t*tau*97+wobble,rattle=t*tau*27+wobble;
        const tooth=(.5+.5*Math.cos(rattle))**3;
        grain+=.38*(Math.random()*2-1-grain);
        data[i]=.24*Math.sin(motor)+.13*Math.sin(2*motor)+.07*Math.sin(4*motor)+
          (.22+.9*tooth)*grain+.22*tooth*Math.sin(motor*3+.4);
      }
    }
    const source=audio.createBufferSource(),volume=audio.createGain();
    source.buffer=drillBuffer;source.loop=true;
    source.playbackRate.setValueAtTime(.54,now);source.playbackRate.exponentialRampToValueAtTime(1,now+.09);
    volume.gain.setValueAtTime(.001,now);volume.gain.exponentialRampToValueAtTime(.55,now+.055);
    source.connect(volume);volume.connect(fieldOutput());
    source.onended=()=>{source.disconnect();volume.disconnect()};
    source.start(now);drillVoice={source,volume};
  }
  function makeDefense(mission){return GasDefense.init(keys,strike=>strike?effect('shock'):ping(238),(weapon,enhanced)=>effect('pulse',weapon,enhanced),(enhanced,id)=>effect('swing',id||'baton',enhanced),(kind,impact)=>{if(!impact||!sound||!waveMix?.hit(impact))effect(kind)},(id,side)=>waveMix?.cue(id,side),mission)}
  function reset(){
    CrewHud.close();
    SurfaceHud.close();
    groundTrial=entryScene==='gas-defense'?makeDefense():entryScene==='trike'?SloTrike.init(keys):entryScene==='crawler'?SloCrawler.init(keys):entryScene==='probe-surface'?ProbeSurface.init():null;
    if(groundTrial?.battle?.enemies)SloSoundtrack.preload();
    $('helm').classList.toggle('probe-ground',!!groundTrial);
    $('gasHUD').hidden=entryScene!=='gas-defense';
    $('probeGround').hidden=entryScene!=='probe-surface';
    $('crawlerHUD').hidden=!['trike','crawler'].includes(entryScene);
    clearMissileAim();
    nextApproachReadout=0;
    radioCaptionSeconds=0;$('radioCaption').hidden=true;
    destination=null;Object.assign(approach,orbits[entryScene==='environment'?'neve':'slo']);
    setLabVisible(false);delete $('helm').dataset.climate;
    switchChart(PlanetSurface.arena?'origin-orbit.arena.chart.'+PlanetSurface.arena.leg:entryScene==='environment'?'origin-orbit.lab.neve.chart':mainChart);
    phase='flight';clock=timer=shipSeconds=0;player={x:0,y:0,z:0,a:0,pitch:0,bank:0,vx:0,vy:0,vz:0,hull:100};items=new Set();
    for(const id of ['wreck','water'])if(BrokerDesk.state[id]||BrokerDesk.state.field)items.add(id);
    pitchRate=engine=0;levelAssist=false;groundMotion=PlanetSurface.start();kit=null;parkedPhase='field';corridor={nx:-1,ny:0,nz:0,heading:Math.PI,bank:0,pitch:0,offsetX:0,offsetY:0};Object.assign(home,{x:0,y:0,pose:null});
    releaseStick();orbitPitchLatch=false;
    detected=tracking=surveyed=fieldRoute=false;
    belt=new DebrisField();fitWeapon(BrokerDesk.state.shipLaser?'laser':'popgun');driveIndex=BrokerDesk.state.drive?1:0;turnSpeed=beltNotice=0;
    if(journey?.fit)belt.stationFit=journey.fit;
    if(trip){
      FlightCraft.equip(belt,trip.craft||(!trip.seconds&&!trip.dock?preferences.craft:'C'));
      trip.craft=belt.craft;
      belt.fireModes={main:false,laser:true,missile:false,drone:true,...preferences.fireModes};
      ExpeditionVessel.setCraft(belt.craft);
    }
    selectedProbe=ScoutProbes.types[0];probeOpen=entryScene==='probe-link';probeLinked=false;probeDeployed=false;probeFrameAt=-1;
    burstTime=recharge=lookX=lookY=boostGlow=strafe=chaseYaw=0;
    orbitZoom=1;
    paused=false;near=null;burn=false;keys.clear();$('logs').replaceChildren();
    $('overlay').hidden=true;$('pause').textContent='Ⅱ '+tr('pause');message('항해 일지 · 슬로 보급처 위치를 지도에 표시했습니다.');
    const inspect=entryScene==='ship-modules';
    fittingControls.hidden=!inspect;
    showFitting(surveyRun&&BrokerDesk.state.surveyHull?'surveyor':inspect?'base':null);
    if(probeOpen){
      message('탐사선 연동 시험 · 기체를 선택하고 카메라를 연결하세요. 연결 중에도 모선을 조종할 수 있습니다.');
    }else if(inspect){
      message('선체 모듈 비교 · 장착할 부품을 골라 같은 기체에서 확인하세요.');
    }else if(surveyRun){
      SloSurvey.seed(belt);
      Object.assign(player,{x:4230,y:80});Object.assign(home,riverBank);
      observing=!BrokerDesk.state.fix||BrokerDesk.state.surveyHull;
      scanProgress=0;scanStatus='approach';
      message('슬로행 · 파편대에서 옛 측량선 신호 수신. G로 관측 방위와 시장 항로를 바꿉니다.');
    }else if(riverRun){
      Object.assign(player,{x:4020,y:0});Object.assign(home,riverBank);
      message('슬로 나루 시장 · 급수선에 알려 줄 원수 채취 지점을 조사하세요.');
      const start=new URLSearchParams(location.search).get('start');
      if(start==='entry'){
        Object.assign(player,{x:approach.x-entryRadius-OrbitNav.units(1000),y:approach.y,vx:drives[driveIndex].limit});
        message('슬로 대기권 접근 중 · 진입 후 S로 기수를 들고 X로 감속하세요.');
      }else if(start==='final'){
        phase='landing';player.x=riverBank.x-4;player.y=riverBank.y;
        const station=106; // About 156 metres above the west bank.
        Object.assign(groundMotion,{alt:station,worldZ:PlanetSurface.landingHeight(player.x,player.y)+station-1.55,
          landingSpeed:-3});
        message('슬로 강둑 최종 접근 · V로 하강하고, 지면 가까이에서는 Shift + V로 천천히 내리세요.');
      }
    }else if(entryScene==='landing'){
      phase='flight';Object.assign(player,{x:approach.x-305,y:-103,vx:81,vy:-129,a:Math.atan2(-129,81)});chaseYaw=player.a;
      message('AI · 착륙 접근 항로입니다. 행성 쪽으로 추진하면 대기권에 진입합니다.');
    }
    else if(['surface','range','collector','environment','village'].includes(entryScene)){
      if(entryScene==='village')Object.assign(home,{x:8,y:10});
      if(entryScene==='environment')Object.assign(home,{x:20,y:13});
      enterField();
      if(entryScene==='range'){
        Object.assign(player,{x:90,y:66});
        FieldKit.startRange(kit,player,groundMotion,home);
        recordGround(player);message('무기 시험장 · 5 산탄 / 6 정밀 / 7 저소음 · 드론을 클릭해 발사');
      }
      if(entryScene==='village'){
        const atCounter=location.hash==='#ruan';
        Object.assign(player,atCounter?{x:32.25,y:14.8}:{x:15,y:16});kit.targets=kit.targets.filter(t=>t.kind==='ore');
        groundMotion.yaw=groundMotion.facing=Math.atan2(merchant.y-player.y,merchant.x-player.x);
        if(atCounter)groundMotion.first=true;
        groundMotion.tilt=atCounter?.33:.1;recordGround(player);
        message(atCounter?'슬로 나루 시장 · 루안에게 다가가 E로 대화하세요.':'슬로 나루 마을 · 물탱크를 지나 시장에서 루안을 만날 수 있습니다.');
      }
      if(entryScene==='collector'||entryScene==='environment'){
        Object.assign(player,{x:19,y:PlanetSurface.creek(19)-2.6});
        groundMotion.yaw=groundMotion.facing=Math.atan2(FieldKit.vent.y-player.y,FieldKit.vent.x-player.x);groundMotion.tilt=.23;
        FieldKit.select(kit,3);recordGround(player);
        if(entryScene==='environment'){
          kit.targets=[];kit.region=FieldEnvironment.regions.neve;openLab();
        }
      }
    }
    else if(entryScene==='takeoff'){phase='landing';player.x=player.y=0;Lander.plant(groundMotion,player,PlanetSurface.landingHeight);message('AI · 착륙 다리 네 곳 접지. R을 눌러 이륙하세요.')}
    else if(trip){
      if(!trip.dock&&!trip.completed&&!trip.leg){
        belt.sortie=HybridFlight.start();
        belt.sortie.overhead=flightView===1;
        if(hybridDemo){
          const design=refitQuery.get('boss');
          belt.sortie.design=design==='C'||design==='B'?design:'A';
          belt.sortie.duel=refitQuery.get('duel')==='1';
          belt.sortie.assault=belt.sortie.duel||refitQuery.get('fleet')==='assault';
        }
        HybridFlight.channel(belt);
      }
      player.hull=trip.hull??100;Object.assign(belt.cargo,trip.cargo);driveIndex=trip.engine||driveIndex;
      if(trip.dock){
        const port=voyagePort();
        Object.assign(approach,orbits[port]);Object.assign(player,{x:trip.dock.x,y:trip.dock.y});
        $('helm').dataset.climate=port;switchChart(chartPrefix+port);
        phase='landing';Lander.plant(groundMotion,player,PlanetSurface.landingHeight);
        Object.assign(groundMotion,trip.dock.pose);
        message('항해 재개 · '+Markets.ports[port].port+' 접지 지점');
      }else{
        const lastSite=RouteSurvey.sites[BrokerDesk.state.samples.length-1];
        Object.assign(player,{x:lastSite?.x||0,y:lastSite?.y||85});
      }
    }
    else if(!entryScene||entryScene==='broker'){
      if(BrokerDesk.state.sold){phase='landing';Lander.plant(groundMotion,player,PlanetSurface.landingHeight)}
      else{
        player.y=85;
        if(BrokerDesk.state.samples.length){
          const lastSite=RouteSurvey.sites[BrokerDesk.state.samples.length-1];
          player.x=lastSite.x;player.y=lastSite.y;
        }
        message(BrokerDesk.routeReady?'선내에 파편대 기록이 있습니다. 슬로 보급처로 향하세요.':'항로 조사 · 파편대 입구와 바깥길에서 화물선이 만날 잔해를 측정하세요.');
      }
    }
    if(groundTrial?.battle){setOverview(false);syncMap();showSuitDetails(false)}
    surveyed=!!BrokerDesk.state.source;
    if(trip&&!trip.completed)restoreProgress(trip.resume);
    for(const b of viewButtons)b.setAttribute('aria-pressed',String(Number(b.dataset.view)===flightView));
    hud();
  }
  function enterAtmosphere(){
    if(onPassage()){
      passage.mode='landed';
      delete passage.start;
      $('game').classList.remove('passage-flight');
    }
    delete belt.sortie;
    clearMissileAim();
    if(destination){
      kit.region=FieldEnvironment.regions[destination];$('helm').dataset.climate=destination;
      switchChart(trip?chartPrefix+destination:destination==='slo'&&entryScene!=='environment'?mainChart:'origin-orbit.lab.'+destination+'.chart');
      Object.assign(home,{x:expedition()?20:0,y:expedition()?13:0,pose:null});
      destination=null;
    }
    const r=Math.max(1,dist(player,approach));
    const nx=(player.x-approach.x)/r,ny=(player.y-approach.y)/r,nz=player.z/r;
    const radial=player.vx*nx+player.vy*ny+player.vz*nz;
    corridor={nx,ny,nz,cameraLag:Math.atan2(Math.sin(chaseYaw-player.a),Math.cos(chaseYaw-player.a)),offsetX:0,offsetY:0};
    const localRate=OrbitNav.velocity(1)*1000/Lander.timeScale(Lander.stationTop);
    const basis=tangentBasis(),tangent=basis.map(v=>(v[0]*player.vx+v[1]*player.vy+v[2]*player.vz)*localRate);
    groundMotion=PlanetSurface.start();
    const local=v=>[...basis,[nx,ny,nz]].map(axis=>axis.reduce((sum,n,i)=>sum+n*v[i],0));
    const attitude=Lander.attitude(local(Lander.rotate([1,0,0],player.pitch,player.bank,player.a)),
      local(Lander.rotate([0,1,0],player.pitch,player.bank,player.a)));
    const course=attitude.heading;
    Object.assign(groundMotion,{alt:Lander.stationTop,worldZ:Lander.stationTop-1.55,
      landingSpeed:radial*localRate,gear:0,gearTarget:0,inbound:true,overheadEntry:flightView===1,entryClock:trip?Lander.entryClock:undefined,
      vx:tangent[0],vy:tangent[1],...attitude,entryBank:attitude.bank,entryAttitude:true,
      main:Math.max(0,engine),lift:0,trim:attitude.pitch});
    // The Slo route enters over the west bank. Keep the entry velocity and heading
    // under pilot control without moving the approach sector to the other shore.
    Object.assign(player,{x:trip||riverRun||surveyRun?riverBank.x-4:Math.max(-40,Math.min(78,home.x-18*Math.cos(course))),
      y:trip||riverRun||surveyRun?riverBank.y:Math.max(-36,Math.min(39,home.y-18*Math.sin(course))),z:0});
    groundMotion.worldZ+=PlanetSurface.landingHeight(player.x,player.y);
    phase='landing';tracking=false;burstTime=0;
    message('AI · 대기권 진입. S로 기수를 들고 X로 감속하세요. 속도와 진입 각도는 선내 계기에 표시됩니다.');
  }
  function tangentBasis(){
    return Lander.tangentFrame(corridor.nx,corridor.ny,corridor.nz).slice(0,2);
  }
  function orbitalPose(){
    const g=groundMotion,d=OrbitNav.units(OrbitNav.radiusKm+Lander.altitude(g.alt)/1000);
    const rate=Lander.timeScale(g.alt)/(1000*OrbitNav.velocity(1));
    const [east,north]=tangentBasis(),normal=[corridor.nx,corridor.ny,corridor.nz];
    const vec=(radial,x,y)=>normal.map((n,i)=>n*radial+east[i]*x+north[i]*y);
    const [x,y,z]=vec(d,corridor.offsetX,corridor.offsetY);
    const [vx,vy,vz]=vec(g.landingSpeed*rate,g.vx*rate,g.vy*rate);
    const world=axis=>{const [e,n,r]=Lander.rotate(axis,g.pitch,g.bank,g.heading);return vec(r,e,n)};
    const att=Lander.attitude(world([1,0,0]),world([0,1,0]));
    return {...player,x:approach.x+x,y:approach.y+y,z,vx,vy,vz,a:att.heading,pitch:att.pitch,bank:att.bank};
  }
  function initFieldKit(){
    if(!kit){
      kit=FieldKit.start(player,sites.find(s=>s.id==='ore'),home,groundMotion.yaw);
      kit.signatureReader=BrokerDesk.state.signatureReader;
      for(const r of BrokerDesk.state.assays){
        const sample={...FieldEnvironment.byKey.get(r.key),x:r.x,y:r.y};
        kit.samples.set(r.key,{sample,pending:0,identified:true});
      }
      if(trip){
        kit.region=FieldEnvironment.regions[voyagePort()];Object.assign(kit.mods,trip.mods);
        kit.stores={...trip.stores};kit.ore=trip.ore||0;Object.assign(kit,trip.carried);
        for(const r of trip.pending)if(!kit.samples.has(r.sample.key))kit.samples.set(r.sample.key,r);
      }
      if(trip||riverRun){kit.targets=kit.targets.filter(t=>t.kind==='ore');FieldKit.select(kit,3)}
      kit.coil=BrokerDesk.state.coil;
      kit.hasHeavy=kit.heavySelected=items.has('wreck');
    }
    if(trip){
      FieldKit.select(kit,3);
      if(trip.hold.equipment?.includes('coil'))kit.coil=true;
      if(trip.hold.equipment?.includes('heavy'))kit.hasHeavy=true;
    }
  }
  function enterField(){
    destination=null;
    setOverview(false);syncMap();showSuitDetails(false);fieldDeckOpen=false;
    if(landing()){home.x=player.x;home.y=player.y;home.pose=groundMotion}
    phase=parkedPhase;syncDeck();groundMotion=PlanetSurface.start();groundMotion.yaw=-.65;groundMotion.facing=-.65;
    if(trip)groundMotion.fieldCrew={major:VoyageLoadout.draft(trip).major};
    const marketExit=trip&&voyageTask()==='trade'
      ?(!trip.leg&&home.x<17&&home.y<17?{x:18.6,y:17.45}:outposts[voyagePort()])
      :null;
    Object.assign(player,PlanetSurface.exitPoint(home,settlement(),marketExit),{z:0,vx:0,vy:0,vz:0,pitch:0,bank:0});
    recordGround(home);
    recordGround(player);
    const goal=fieldGoal();groundMotion.facing=groundMotion.yaw=Math.atan2(goal.y-player.y,goal.x-player.x);keys.clear();releaseStick();
    initFieldKit();
    message('하선 완료 · 현장 단말에서 의뢰를 확인할 수 있습니다.');
  }
  function canBoard(){return onGround()&&phase!=='research'&&dist(player,home)<=9.25}
  function setLabVisible(visible){
    const panel=$('fieldLab');panel.hidden=!visible;
    for(const child of panel.parentElement.children)if(child!==panel)child.inert=visible;
    $('instrumentDeck').inert=visible;$('fieldDeck').parentElement.inert=visible;
  }
  const modInputs={thermal:$('modThermal'),pressure:$('modPressure'),cryo:$('modCryo')};
  function sampleQuantity(id,amount){
    const material=FieldEnvironment.materials[id];
    return material.name+' '+(material.phase==='액체'?amount.toFixed(1)+' L':'압축통 '+Math.floor(amount+1e-8)+'%');
  }
  function sampleName(sample){
    return FieldEnvironment.recognizes(kit,sample)?FieldEnvironment.materials[sample.id].name:'미분석 '+sample.phase;
  }
  function bottleLabel(sample,amount){
    return sampleName(sample)+' · '+sample.origin+' '+(sample.phase==='액체'?amount.toFixed(1)+' L':Math.floor(amount*100)+'%');
  }
  function showSamples(){
    const list=$('labSamples');list.replaceChildren();
    for(const {sample,pending,identified} of kit.samples.values()){
      const row=document.createElement('div'),label=document.createElement('span');
      label.textContent=sample.origin+' · '+sampleName(sample)+' · '+FieldEnvironment.coordinates(sample);
      row.append(label);
      if(identified){
        const material=FieldEnvironment.materials[sample.id],details=document.createElement('small');
        const report=BrokerDesk.state.assays.find(r=>r.key===sample.key);
        details.textContent=[material.formula,sample.temperature+' K',material.use,report?.sold?'판매 완료 · 원본 보관':report?'상인에게 제시 가능':'개인 분석 · 가공용'].join(' · ');row.append(details);
      }else{
        label.textContent+=' · '+(sample.phase==='액체'?pending.toFixed(1)+' L':Math.floor(pending)+'% 통');
        const button=document.createElement('button');button.textContent=kit.analysis?.key===sample.key?'분석 중':'성분 분석';
        button.disabled=Boolean(kit.analysis);
        button.onclick=()=>{if(FieldEnvironment.startAnalysis(kit,sample.key))refreshLab()};
        row.append(button);
      }
      list.append(row);
    }
    $('labAnalysis').hidden=!kit.analysis;
  }
  function refreshBench(){
    if(journey?.frontier){
      $('fieldOps').hidden=false;setText('fieldOps',FrontierUI.caption(trip,true));
    }
    const {brine=0,quartz=0}=trip.hold;
    $('shipBench').hidden=false;
    setText('benchStock','선내 가공대　/　농축 염수 '+brine+' · 석영 '+quartz+' · 선체 '+player.hull+'%');
    for(const [id,button,title] of [['buffer','craftBuffer',trip.buffer?'긴급 보호막 준비됨':'긴급 보호막 제작'],['repair','repairHull','선체 수리 +30%']]){
      const cost=Voyage.recipes[id];
      setText(button,title+' · 염수 '+cost.brine+' / 석영 '+cost.quartz);
      $(button).disabled=!Voyage.craft(trip,player,id);
      $(button).hidden=id==='buffer'&&trip.leg===3;
    }
    setText('benchHint',trip.leg===3?'선체는 최대 100%까지 복구됩니다.':'다음 방어전에서 보호막이 소진되면 25%를 한 번 복구합니다. 자석 개량에는 석영 20개가 필요합니다.');
  }
  for(const [id,button] of [['buffer','craftBuffer'],['repair','repairHull']]){
    $(button).onclick=()=>{
      if(!trip||paused||$('fieldLab').hidden||!Voyage.craft(trip,player,id,true))return;
      refreshLab();ping();
    };
  }
  function refreshLab(){
    const region=FieldEnvironment.regions[$('labSite').value],limit=FieldEnvironment.limits(kit.mods);
    const {materials,processes}=FieldEnvironment;
    const ambient=FieldEnvironment.reading(region,'ambient');
    setText('labEnvironment','지표 '+region.temperature+' K · 외압 '+region.pressure+' kPa · 대기 '+(FieldEnvironment.identified(kit,ambient)?materials[ambient.id].formula:'성분 미확인'));
    setText('labLimits','우주복 허용 범위 '+limit.min+'–'+limit.max+' K · 최대 외압 '+limit.pressure+' kPa');
    const risks=FieldEnvironment.hazards(region,kit.mods);
    setText('labPosition','현재 정박 · '+kit.region.name);
    setText('labDepart',region===kit.region?'장비를 착용하고 하선':region.name+' 항로 설정 · 조종석 탑승');
    setText('labRisk',risks.length?'경고 · '+risks.join(' / ')+' · 노출 6초 후 체력 손실':'우주복 환경 적합');
    const cargo=Object.keys(materials).filter(id=>kit.stores[id]>0).map(id=>sampleQuantity(id,kit.stores[id]));
    showSamples();
    const reader=$('upgradeReader'),balance=BrokerDesk.credits();
    reader.disabled=kit.signatureReader||balance<BrokerDesk.readerCost;
    reader.textContent=kit.signatureReader?'성분 식별기 장착됨':'성분 식별기 장착 · '+BrokerDesk.readerCost+' 아크';
    setText('readerInfo','잔액 '+balance+' 아크 · 분석한 성분은 채집 현장에서 식별합니다.');
    $('sampleTradeHint').hidden=!unsoldAssays()||sloLost()&&regionId()==='slo';
    if(riverRun){
      $('sampleTradeHint').hidden=!BrokerDesk.state.assays.some(r=>r.key==='slo/liquid'&&!r.sold);
      setText('sampleTradeHint','원수 채취 좌표와 분석 결과를 가지고 나루 시장의 루안에게 가세요.');
      riverOrders();
    }
    if(trip){
      const site=$('labSite').value,next=nextPort();
      const reason=Voyage.clearance(trip,BrokerDesk.state,site,kit.mods);
      $('labDepart').disabled=!!reason;
      const roaming=journey&&voyageTask()==='done';
      for(const opt of $('labSite').options)opt.disabled=!roaming&&opt.value!==regionId()&&opt.value!==next;
      $('voyagePlan').hidden=false;refreshBench();
      const plan=roaming?'의뢰 완료 · 자유 항해 또는 정거장 귀환':next?'다음 항로 · '+Markets.ports[next].port:'마지막 정박 · '+Markets.ports[voyagePort()].port;
      const priority=journey?VoyageGuide.portPlan(BrokerDesk.state):'';
      setText('voyagePlan',priority||plan+'　/　'+(reason||'회수 장비 '+(trip.hold.equipment?.length||0)+'종'));
      $('returnPort').classList.toggle('recommended',!!priority);
      $('sampleTradeHint').hidden=true;
      saveVoyage();voyageOrders();
    }
    setText('labStock',cargo.length?'가공 가능 · '+cargo.join('　·　'):kit.samples.size?'':'현장에서 시료를 채취한 뒤 이곳으로 가져오세요.');
    const products=processes.filter(r=>kit.stores[r.output]>0).map(r=>r.product+' ×'+kit.stores[r.output]);
    setText('labResults',products.join('　·　'));
    for(const [i,button] of Array.from($('labProcesses').children).entries()){
      button.hidden=!Object.keys(processes[i].input).every(id=>Object.hasOwn(kit.stores,id));
      button.disabled=!FieldEnvironment.available(kit.stores,processes[i]);
    }
  }
  for(const recipe of FieldEnvironment.processes){
    const button=document.createElement('button');
    const needs=Object.entries(recipe.input).map(([id,n])=>FieldEnvironment.materials[id]?sampleQuantity(id,n):
      FieldEnvironment.processes.find(r=>r.output===id).product+' ×'+n);
    button.textContent=recipe.name+' · '+needs.join(' + ');
    button.onclick=()=>{FieldEnvironment.process(kit.stores,recipe);refreshLab()};
    $('labProcesses').append(button);
  }
  function openLab(){
    if(!kit||!canBoard()||paused)return;
    keys.clear();releaseStick();FieldEnvironment.unload(kit);FieldKit.serviceSuit(kit);pumpSound();
    $('labSite').value=Object.keys(FieldEnvironment.regions).find(id=>FieldEnvironment.regions[id]===kit.region);
    $('labSite').disabled=riverRun;
    if(journey&&voyageTask()==='depart'&&nextPort())$('labSite').value=nextPort();
    if(riverRun)$('labSite').closest('label').hidden=true;
    for(const [id,input] of Object.entries(modInputs))input.checked=kit.mods[id];
    setLabVisible(true);refreshLab();$('labDepart').focus();
  }
  $('labSite').onchange=refreshLab;
  for(const [id,input] of Object.entries(modInputs))input.onchange=()=>{kit.mods[id]=input.checked;refreshLab()};
  $('labOpen').onclick=openLab;
  $('upgradeReader').onclick=()=>{
    if(paused||$('fieldLab').hidden||!BrokerDesk.installReader())return;
    kit.signatureReader=true;refreshLab();
  };
  $('labDepart').onclick=()=>{
    const site=$('labSite').value;
    if(trip&&Voyage.clearance(trip,BrokerDesk.state,site,kit.mods))return;
    if(site!==regionId()){
      const depart=()=>{
        destination=site;setLabVisible(false);board(true);
        if(trip)saveVoyage();
        message('항로 설정 · '+Markets.ports[site].port+'. R로 이륙한 뒤 기수를 들어 주엔진으로 가속하세요.');
      };
      // The cycle ends at orbital insertion. Only the continuing voyage has
      // another playable leg after Slo.
      if(campaign&&!shortCycle()&&trip.leg<3&&!trip.contracts?.[trip.leg+1]){
        keys.clear();releaseStick();
        RiskMenu.show(trip,trip.leg+1,false,depart,()=>$('labDepart').focus());syncWaveAudio();
      }else depart();
      return;
    }
    $('helm').dataset.climate=site;setLabVisible(false);syncMap();hud();view.focus();
  };
  function board(forVoyage=false){
    if(paused||!canBoard())return;
    if(cycle&&!destination){openLab();return}
    if(expedition()&&forVoyage!==true){openLab();return}
    saveChart();
    parkedPhase=phase;phase='landing';groundMotion=home.pose||PlanetSurface.start();
    Object.assign(player,{x:home.x,y:home.y,z:0,vx:0,vy:0,vz:0});keys.clear();releaseStick();
    if(!home.pose)Lander.plant(groundMotion,player,PlanetSurface.landingHeight);
    groundMotion.damage=0;groundMotion.departed=false;
    FieldKit.serviceSuit(kit);
    message('탑승 완료 · 치료, 산소 보충 및 우주복 정비 완료. R로 이륙하세요.');hud();view.focus();
  }
  function recoverCrew(){
    Object.assign(player,{x:home.x,y:home.y});
    for(const target of kit.targets){target.alert=false;target.charge=0}
    near=null;board();message('비상 회수 · 선내 의료 장치에서 회복했습니다.');
  }
  $('board').onclick=()=>board(true);
  function joinOrbit(){
    Object.assign(player,orbitalPose());phase='flight';tracking=false;burn=0;keys.delete(' ');
    if(surveyRun){observing=true;scanProgress=0;scanStatus='approach'}
    if(destination)Object.assign(approach,orbits[destination]);
    orbitPitchLatch=keys.has('r')||keys.has('v');
    engine=pitchRate=turnSpeed=strafe=boostGlow=burstTime=0;levelAssist=false;chaseYaw=player.a;
    if(journey&&destination){nextFlight();return}
    if(shortCycle()&&Voyage.finishCycle(BrokerDesk.state,destination,kit?.mods)){settleRisk();pause(true);return}
    message(destination?'항법 · '+Markets.ports[destination].port+' 접근 표지를 따라 비행하세요.':'AI · 대기권 이탈. 궤도 항법으로 전환합니다. W로 추진하고 행성 쪽으로 선회하면 다시 진입합니다.');
  }
  function useTool(selected,aim){
    if(paused||phase!=='field')return;
    FieldKit.use(kit,player,groundMotion,home,effect,()=>{
      if(!items.has('ore'))message('채광 · 전도성 광석을 확보했습니다. 장비 탭에서 충격봉을 개량하거나 전지를 충전하세요.');
      items.add('ore');keys.delete('f');
    },selected,aim);
    syncDrillSound();
  }
  function equip(index){if(paused||phase!=='field')return;releaseStick();FieldKit.select(kit,index);syncDrillSound();hud();view.focus()}
  function equipRanged(id){
    if(paused||phase!=='field'||!FieldKit.selectRanged(kit,id))return;
    releaseStick();syncDrillSound();hud();view.focus();
  }
  $('rangedChoice').onchange=e=>equipRanged(e.target.value);
  for(const b of toolsUI)b.onclick=()=>equip(Number(b.dataset.tool));
  const movementKeys=['w','s','a','d'];
  function lookAround(dx,dy){
    const gain=preferences.sensitivity/100;
    PlanetSurface.look(groundMotion,dx*gain,dy*gain*(preferences.invertY?-1:1));
  }
  function gatherKey(){
    return tr(kit?.autoTarget?'gatherStop':preferences.autoGather?'gatherTapKey':'gatherHoldKey');
  }
  function toggleGather(target){
    keys.delete('f');
    if(!kit.autoTarget&&(movementKeys.some(key=>keys.has(key))||groundMotion.jump>0||groundMotion.vz>0)){
      message(tr('gatherMoving'));return;
    }
    FieldKit.toggleGather(kit,player,groundMotion,home,target);
    syncDrillSound();pumpSound();
  }
  function pressTool(){
    if(preferences.autoGather&&(kit.tool===2||kit.tool===3)){toggleGather();return}
    keys.add('f');useTool();
  }
  $('useTool').onpointerdown=e=>{if(paused||phase!=='field')return;e.currentTarget.setPointerCapture(e.pointerId);pressTool()};
  function releaseToolKey(){
    keys.delete('f');
    if(!kit?.autoTarget&&(!stick?.drilling||stick.moved)){FieldKit.releaseDrill(kit);syncDrillSound()}
    pumpSound();
  }
  $('useTool').onlostpointercapture=releaseToolKey;
  $('collectorGauge').onpointerdown=e=>{
    if(paused||phase!=='field'||kit.tool!==3)return;
    e.currentTarget.setPointerCapture(e.pointerId);pressTool();
  };
  $('collectorGauge').onlostpointercapture=releaseToolKey;
  for(const id of ['useTool','collectorGauge'])$(id).onclick=e=>{
    if(e.detail||paused||phase!=='field')return;
    if(preferences.autoGather&&(kit.tool===2||kit.tool===3))toggleGather();
    else if(id==='useTool')useTool();
  };
  $('refill').onclick=()=>{if(!paused&&phase==='field'){FieldKit.refill(kit);hud();view.focus()}};
  $('upgradeBaton').onclick=()=>{
    if(paused||phase!=='field'||!FieldKit.upgradeBaton(kit))return;
    BrokerDesk.recordCoil();message(kit.notice);ping();hud();view.focus();
  };
  $('swapLauncher').onclick=()=>{
    if(paused||phase!=='field'||!kit.hasHeavy||kit.cooldown>0)return;
    kit.ranged='pulse';kit.heavySelected=!kit.heavySelected;equip(1);
  };
  function changeCamera(){
    if(paused)return;
    if(landing())groundMotion.dynamic=!groundMotion.dynamic;
    else if(onGround())groundMotion.first=!groundMotion.first;
    hud();view.focus();
  }
  $('cameraMode').onclick=changeCamera;
  function onGround(){return ['field','research'].includes(phase)}
  function strength(){
    if(surveyRun&&phase==='flight'){
      const target=surveyTarget();
      if(!target||!observing)return 0;
      const range=BrokerDesk.state.surveyHull?1750:940;
      return Math.round(100/(1+(dist(player,target.emitter||target.point)/range)**2*4));
    }
    if(BrokerDesk.state.field&&onGround())return 94;
    if(onGround())return 88;
    if(landing())return Math.round(88+6*Math.min(1,groundMotion.alt/Lander.stationTop));
    const remaining=tracking?dist(player,beacon)/detectionRange:dist(player,approach)/7200;
    return Math.round(98-90*Math.min(1,remaining));
  }
  const distanceText=d=>d>=1000?(d/1000).toFixed(1)+' km':Math.round(d)+' m';
  function toggleTracking(){
    if(paused||phase!=='flight'||!detected||surveyed)return;
    if(mixed()){setFlightMode(tracking?'route':'signal');hud();return}
    tracking=!tracking;ping(620);hud();
  }
  const controlHints=new Set(['cameraMode','flightMode','gunFit','pulse','runHint','hint','craftState','frameAbility','craftInfo','act','fieldTask','routeSite','useTool','collectorHint','groundKeys','fieldFeedback','track','surveyBearing','levelFlight','weaponHint','routeHint']);
  function setText(id,value){
    if(controlHints.has(id)&&typeof value==='string'){
      const profile=groundTrial?'wave':phase==='flight'?'flight':landing()?'land':'field';
      value=PilotInput.format(profile,value);
    }
    if($(id).textContent!==value)$(id).textContent=value;
  }
  function verticalSpeedText(){
    const speed=Math.abs(groundMotion.landingSpeed)*Lander.metresPerUnit(groundMotion.alt)/Lander.timeScale(groundMotion.alt);
    return (speed<100?speed.toFixed(1):Math.round(speed))+' m/s';
  }
  function riverOrders(){
    let title,hint;
    if(phase==='flight'){
      const passed=player.x>5800;
      title=passed?'슬로 대기권 접근':'나루행 파편대';
      hint=passed?'청록색 슬로 표지를 향해 계속 추진':'W 추진 · A/D 선회 · Space 파쇄 · Shift 부스터';
    }else if(landing()){
      title='슬로 강둑 착륙';
      hint=groundMotion.contact?'기체가 안정되면 E로 하선':groundMotion.abort?'장애물 감지 · R로 상승해 평평한 곳으로 이동':'지도에서 강둑 선택 · W/S 기수 · Space 주엔진 · X 감속 · V 하강';
    }else{
      const assay=BrokerDesk.state.assays.find(r=>r.key==='slo/liquid');
      const goal=riverGoal();
      const bearing=Math.atan2(goal.y-player.y,goal.x-player.x)-groundMotion.yaw;
      const direction=['정면','오른쪽 앞','오른쪽','오른쪽 뒤','뒤','왼쪽 뒤','왼쪽','왼쪽 앞'][(Math.round(bearing/(TAU/8))%8+8)%8];
      const distance=Math.round(dist(player,goal))+' m · '+direction;
      if(assay?.sold){
        title='거래 완료';hint='슬로 원수 채취 좌표 · 루안에게 '+assay.paid+' 아크 수령';
      }else if(assay){
        title='나루 시장 · 루안';hint=$('fieldLab').hidden?'시장까지 '+distance+' · 루안 앞에서 E로 원수 채취 지점 제시':'성분 확인 완료 · 하선해 나루 시장의 루안에게 좌표 제시';
      }else if(kit?.liquidSample||kit?.samples.has('slo/liquid')){
        title='선내 시료 분석';hint=$('fieldLab').hidden?'우주선까지 '+distance+' · 선체 곁에서 E로 시료실 열기':'시료 분석에서 성분 분석 선택 · 결과가 나올 때까지 대기';
      }else{
        title='강물 시료 채취';hint='물가까지 '+distance+' · 4번 액체 채집기 · '+gatherKey();
      }
      setText('objective',title);setText('hint',hint);
      setText('fieldTask',title);setText('fieldContract','슬로 강둑 조사');
      $('surveyEvidence').hidden=$('fieldProof').hidden=true;
    }
    setText('runTitle',title);setText('runHint',hint);
  }
  function surveyOrders(){
    const state=BrokerDesk.state,site=surveyTarget(),button=$('surveyBearing');
    const ground=phase==='field';
    button.hidden=phase!=='flight'||BrokerDesk.active||!site;
    $('surveyReceiver').hidden=phase!=='flight';
    if(phase==='flight'){
      setText('receiverName',state.surveyHull?'쌍수신기 / 교차 관측':'단일 수신기 / 근접 관측');
      setText('receiverValue',!site||!observing?'항법 대기':scanStatus==='reading'?'신호 고정 '+Math.round(scanProgress*100)+'%':scanStatus==='brake'?'상대 속도 초과':scanStatus==='cross'?'횡단 대기':'발신 방위 추적');
      $('receiverLock').value=scanProgress;
      const impact=SloSurvey.collisionCourse(player,belt.rocks);
      setText('receiverRisk',impact===null?'':'충돌 접근 · '+impact.toFixed(1)+'초');
    }
    if(!button.hidden)setText('surveyBearing',observing?'G · 슬로로 향하기':'G · '+site.label);
    let title,hint;
    if(phase==='flight'){
      if(site&&observing){
        title=site.label;
        hint=scanStatus==='reading'?'수신 중 '+Math.round(scanProgress*100)+'% · 현재 항로 유지':
          scanStatus==='brake'?'상대 속도가 높습니다 · S 역추진으로 감속':
          scanStatus==='cross'?'발신원을 옆에 두고 외곽 표지를 가로지르세요 · W 추진 / Z·X 횡추진':
          site.id==='lane'?'파편대 외곽의 청록 표지를 가로질러 두 수신기로 방위를 대조하세요':
          site.id==='track'?'회전 중인 잔해의 끝을 살피며 두 번째 방위로 이동하세요':'주황 표지로 접근해 측량선과 속도를 맞추세요 · W 추진 / S 역추진';
      }else{title='슬로 나루 시장';hint='행성으로 직접 비행해 착륙하세요. 루안이 관측 정보를 매입합니다.'}
    }else if(ground){
      const goal=fieldGoal();
      title=goal===merchant?'나루 시장 · 루안':'정박 중인 내 우주선';
      hint=(goal===merchant?(state.fixSold&&!state.surveyHull?'루안에게 관측선 개조 의뢰':'루안 앞에서 E · 관측 정보 제시'):'선체 곁에서 B · 탑승 후 R로 이륙')+' · '+Math.round(dist(player,goal))+' m';
    }else{
      title=state.surveyHull?'쌍수신기 관측선':'슬로 강둑 접근';
      hint=$('hint').textContent;
    }
    setText('runTitle',title);setText('runHint',hint);
    if(ground){setText('fieldTask',title);setText('fieldContract','슬로 관측 항해')}
    if(ground||phase==='flight'){setText('objective',title);setText('hint',hint)}
  }
  function updateSuit(suit){
    for(const [id,value] of [['durability',suit.durability],['hp',suit.health],['shield',suit.shield],['stamina',suit.stamina],['air',100*suit.air/FieldKit.airCapacity]]){
      const amount=Math.ceil(value);
      setDial(id,amount/100,amount+'%');
      setText(id+'Value',amount+'%');
    }
    const seconds=Math.ceil(suit.air/suit.airRate);
    setText('airTime',Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'));
    setText('suitPressure',suit.pressure.toFixed(1)+' kPa');
    setDial('pressure',suit.pressure/30,$('suitPressure').textContent);
    const risks=FieldEnvironment.hazards(suit.region,suit.mods);
    const warning=suit.air<=0?'산소 고갈':suit.pressure<18?'내압 위험':risks.length?risks.join(' · ')+' · '+(suit.exposure>6?'체력 감소':'노출 '+Math.floor(suit.exposure)+'초'):suit.durability<=0?'우주복 가동 중단':suit.durability<=25?'우주복 내구도 위험':suit.leaking?'기밀 손상':suit.air<90?'산소 약 '+Math.ceil(suit.air/suit.airRate)+'초':suit.health<25?'체력 위험':suit.winded?'기력 회복 중':'';
    setText('suitWarning',warning);$('suitWarning').hidden=!warning;
    setText('durabilityPercent',$('durabilityValue').textContent);
    const level=suit.durability<=25?'critical':suit.durability<=50?'low':'normal';
    if($('suitHud').dataset.integrity!==level)$('suitHud').dataset.integrity=level;
  }
  function surfaceInstruments(suit,position,heading,ship,goal){
    updateSuit(suit);
    recordGround(position);
    if(chartDirty&&performance.now()-lastChartSave>1000)saveChart();
    if(mapOpen&&clock>=mapRefresh){
      drawFieldMap(position,heading,ship,goal?.id&&exploredGround.contains(goal)?goal:null);
      mapRefresh=clock+.1;
    }
  }
  function bankInstruments(b){
    if(b.practice)return;
    surfaceInstruments(b.kit,b.p,b.g.facing,b.cabin?.location,b.slo?SloPatrol.goal(b):PlanetSurface.arena?null:b.intakeSite);
  }
  function orbitalEntry(){
    if(flightView!==1||phase!=='flight'||groundTrial)return null;
    const dx=player.x-approach.x,dy=player.y-approach.y,dz=player.z;
    const r=Math.max(1,Math.hypot(dx,dy,dz));
    const alt=Math.max(0,(r*OrbitNav.kmPerUnit-OrbitNav.radiusKm)*1000);
    if(alt>=1050000)return null;
    const axis=Lander.rotate([1,0,0],player.pitch,player.bank,player.a);
    const pitch=Math.asin(Math.max(-1,Math.min(1,(dx*axis[0]+dy*axis[1]+dz*axis[2])/r)));
    const speed=OrbitNav.velocity((dx*player.vx+dy*player.vy+dz*player.vz)/r);
    return '고도 '+(alt/1000).toFixed(1)+' km · 기수 '+Math.round(pitch*180/Math.PI)+'° · '+(speed<=0?'하강 ':'상승 ')+Math.abs(speed).toFixed(2)+' km/s';
  }
  function hud(){
    const ground=onGround(),field=phase==='field',all=evidenceReady();
    const inCombat=!!mixed()&&OrbitFeedback.active(player,belt);
    view.parentElement.classList.toggle('intercept-hud',inCombat);
    if(!groundTrial)GearHud.update(field?kit:null);
    const surface=ground||landing();
    craftHud(surface);
    $('orbitNav').hidden=surface;
    if(!surface){
      const goal=orbitGoal(),route=OrbitNav.leg(player,goal.point,goal.edge);
      const intercept=OrbitNav.leg(player,goal.point,goal.reach);
      setText('orbitNav',goal.label+'  '+OrbitNav.distance(route.km)+'\n'+
        '접근 예상  '+(intercept.eta===null?'—':OrbitNav.duration(intercept.eta))+'  ·  선내 경과 '+OrbitNav.duration(shipSeconds));
    }
    $('openDesk').disabled=ground||paused;
    setText('openDesk','선내 기록 · '+BrokerDesk.credits()+' 아크');
    $('buyDrive').disabled=paused||phase!=='flight'||driveIndex>0||BrokerDesk.credits()<100;
    $('equipment').hidden=!field;$('fieldFeedback').hidden=!field;
    $('labOpen').hidden=!field||!canBoard();
    $('collectorGauge').hidden=!field||kit.tool!==3;
    $('surveyHUD').hidden=!ground;$('signalPanel').hidden=ground;
    const battle=groundTrial?.battle;
    const parked=landing()&&groundMotion.contact&&groundMotion.settled>.55&&!destination;
    SurfaceHud.location(!groundTrial&&(ground||parked)&&!BrokerDesk.active&&$('fieldLab').hidden
      ?{region:FieldEnvironment.regions[regionId()],mods:kit?.mods||trip?.mods||{},parked,
        hull:player.hull,heading:groundMotion.yaw,position:player,home}
      :null);
    view.parentElement.classList.toggle('wave-view',!!battle?.swarm&&!battle.practice);
    $('suitHud').hidden=$('fieldMap').hidden=!ground&&!battle;
    if(battle)bankInstruments(battle);
    view.parentElement.classList.toggle('field-view',ground);
    $('helm').classList.toggle('on-foot',ground);
    if(deckGround!==ground||deckCombat!==inCombat)syncDeck();
    if(ground){
      const goal=fieldGoal(),dx=goal.x-player.x,dy=goal.y-player.y;
      surfaceInstruments(kit,player,groundMotion.yaw,home,goal);
      $('surveyHUD').hidden=!overview||!nearby(goal);
      setText('routeSite',goal.label+'　'+Math.round(Math.hypot(dx,dy))+' m');
      $('routeArrow').style.transform='rotate('+(Math.atan2(dy,dx)-groundMotion.yaw)+'rad)';
      setText('fieldTask',expedition()?(unsoldAssays()?'현지 매입상과 대화':'채집 후 선내 시료실로'):seekingMerchant()?'상인에게 탐사 정보 제시':'급수선의 새 취수지');
      $('surveyEvidence').hidden=$('fieldProof').hidden=entryScene==='environment'||seekingMerchant();
      setText('fieldContract',entryScene==='environment'?'환경 탐사':seekingMerchant()?'슬로 보급처':BrokerDesk.state.fieldSold?'판매 완료':'현장 조사');
      for(const id of ['wreck','water'])$('proof'+id).classList.toggle('logged',items.has(id));
      setText('fieldProof',(Number(items.has('wreck'))+Number(items.has('water')))+'/2');
    }
    if(field){
      for(const b of toolsUI)b.setAttribute('aria-pressed',String(Number(b.dataset.tool)===kit.tool));
      setText('useTool',kit.tool>=2?gatherKey():'F · 장비 사용');
      setText('suitStatus','보호막 '+kit.shield+'%');setText('supply','전지 '+kit.ammo+'개  ·  전도성 광석 '+kit.ore+'개');
      setText('collectorStores',(kit.liquidSample?bottleLabel(kit.liquidSample,kit.liquidLitres):'액체통 비어 있음')+'　·　'+(kit.gasSample?bottleLabel(kit.gasSample,kit.gasFill):'압축통 비어 있음'));
      if(kit.tool===3){
        const water=kit.module==='water',fill=water?kit.liquidLitres/4:kit.gasFill;
        const gauge=$('collectorGauge');gauge.dataset.module=kit.module;
        gauge.style.setProperty('--fill',(fill*100).toFixed(1)+'%');
        gauge.style.setProperty('--needle',(-110+fill*220+(kit.flow&&!water?Math.sin(kit.pumpTime*28)*2:0)).toFixed(1)+'deg');
        const sample=FieldEnvironment.reading(kit.region,water?'liquid':kit.intake?.ambient?'ambient':'vent');
        const material=FieldEnvironment.materials[sample.id],known=FieldEnvironment.recognizes(kit,sample);
        setText('collectorModule',kit.intake?sampleName(sample):water?'액체 호스':'기체 포집 헤드');
        setText('collectorSample',kit.intake?sample.origin+' · '+sample.temperature+' K'+(known?' · '+material.formula:''):'');
        setText('collectorValue',water?kit.liquidLitres.toFixed(1)+' / 4 L':Math.floor(fill*100)+'%');
        const help=kit.block||(!kit.intake?'채집 가능한 지점으로 접근':fill>=1?'용기 가득 참':
          kit.autoTarget?tr('sampleActive')+' · '+tr('gatherStop'):kit.flow?(water?'액체 유입 중':'기체 압축 중'):
          tr(preferences.autoGather?'gatherTapHere':'gatherHoldHere'));
        setText('collectorHint',help);
        gauge.setAttribute('aria-label',sampleName(sample)+' · '+$('collectorHint').textContent);
      }
      $('refill').disabled=!kit.ore||paused;
      $('upgradeBaton').hidden=!!kit.coil;
      $('upgradeBaton').disabled=paused||kit.cooldown>0||kit.ore<FieldKit.upgradeCost;
      $('swapLauncher').hidden=!kit.hasHeavy;
      $('rangedChoice').value=kit.ranged||'pulse';
      $('rangedChoice').disabled=paused||kit.cooldown>0;
      $('swapLauncher').disabled=paused||kit.cooldown>0;
      $('weaponHint').hidden=!!kit.hasHeavy;
      setText('swapLauncher',kit.heavySelected?'기본 펄스 장착 · 전지 1개/발':'집속 펄스 장착 · 전지 2개/발');
      for(const i of [0,1]){
        const label=(i+1)+' '+FieldKit.equipped(kit,i).name;
        if(toolsUI[i].textContent!==label)toolsUI[i].textContent=label;
      }
    }
    $('board').hidden=!canBoard();$('landingKeys').hidden=!landing();
    $('gearStatus').hidden=!landing();
    if(landing()){
      gearLights.forEach((l,i)=>{l.style.opacity=String(.24+Math.min(1,groundMotion.strokes[i]/.12)*.76)});
      setText('gearText',groundMotion.feet?'접지 '+groundMotion.feet+' / 4':groundMotion.gear>.98?'다리 전개':groundMotion.gear<.02?'다리 수납':'다리 작동');
    }
    $('viewModes').hidden=surface;$('drivePanel').hidden=surface;$('surfaceGuide').hidden=!surface;
    $('groundKeys').hidden=!surface;$('strafeControls').hidden=surface;$('laserKey').hidden=surface;
    $('afterburner').hidden=surface;$('hullStatus').hidden=ground;$('cameraMode').hidden=!surface||(landing()&&flightView===1);
    setText('cameraMode',landing()?(groundMotion.dynamic?'동적 착륙 시점':'고정 후방 시점'):(groundMotion.first?'1인칭 · V 전환':'3인칭 · V 전환'));
    setText('groundKeys',landing()?'드래그로 피치·선회 · R/V 수직 추력 · Space 주엔진 · X 감속 / 수평':'1~4 장비 교체 · 3 채광 / 4 채집 · '+gatherKey()+' · 드래그 / 방향키 시선 · 휠 확대 · Shift 달리기 · Space 점프 · V 시점 · I 우주복 진단 · M 지도');
    if(surface){
      const poi=landing()?(groundMotion.target?[{...groundMotion.target,label:'내 표식'}]:[]):[...localSites().filter(s=>!s.abandoned&&s.id!=='ore'),...kit.targets.filter(t=>t.kind==='ore'),{...home,label:'탐사선'}];
      const dirs=['앞','오른쪽 앞','오른쪽','오른쪽 뒤','뒤','왼쪽 뒤','왼쪽','왼쪽 앞'];
      const visible=landing()?poi:poi.filter(nearby);
      $('surfaceGuide').hidden=!landing()&&!visible.length;
      setText('landmarks',visible.map(s=>{
        const label=s.label||s.name;
        if(s.hp===0||items.has(s.id))return label+'   ✓ 회수';
        const a=Math.atan2(s.y-player.y,s.x-player.x)-(landing()?groundMotion.heading:groundMotion.yaw);
        return label+'   '+Math.round(dist(player,s))+' m · '+dirs[(Math.round(a/(Math.PI/4))+8*100)%8];
      }).join('\n'));
    }
    $('chartPanel').hidden=!landing();
    if(landing()){
      const g=groundMotion,goal=g.target,meet=ApproachChart.intercept(g,player);
      const floor=meet||player;
      const unsafe=PlanetSurface.unsafeLanding(floor.x,floor.y,settlement());
      $('clearLandingPin').hidden=!goal;
      const outside=meet&&(meet.x<Lander.sector.minX||meet.x>Lander.sector.maxX||meet.y<Lander.sector.minY||meet.y>Lander.sector.maxY);
      const guidance=g.departed&&g.alt>55?'궤도 진입 · 100 km / 수평 '+Lander.orbitSpeed+' m/s / 상승 경로 0~14° / 기수 ±20°':
        outside?'예상 접지점이 지도 밖에 있습니다.':
        goal?'내 표식까지 수평 '+Math.round(dist(player,goal))+' m':g.contact?'현재 위치에 착륙':'안전한 지면을 골라 착륙하세요.';
      setText('approachData',(g.main>.02?'주엔진 '+Math.round(100*g.main)+'% · ':'')+(unsafe?(meet?'예상 접지 지형 주의 · ':'기체 아래 지형 주의 · '):'')+guidance);
      ApproachChart.draw($('landingChart'),player,g);
    }
    near=field?nearestSite():null;
    let title,hint,action,enabled=true;
    switch(phase){
      case 'flight':{
        if(surveyRun){title='슬로 관측 항해';hint='';action='관측 장비 자동 수신';enabled=false;break}
        if(riverRun){
          title='슬로 강둑 접근 항로';hint='W를 놓으면 현재 속도로 표류합니다. A/D로 기수를 돌린 뒤 W로 밀거나 Z/X 횡추진으로 파편을 피하세요. S는 역추진입니다.';
          enabled=false;action='대기권까지 '+OrbitNav.distance(Math.max(0,dist(player,approach)-entryRadius)*OrbitNav.kmPerUnit);break;
        }
        if(destination&&!(trip&&tracking)){
          title=Markets.ports[destination].port+' 접근';hint='청록색 표지를 향해 기수를 맞추고 추진하세요. 진입 후 안전한 지면을 골라 내리세요.';
          action='대기권까지 '+OrbitNav.distance(Math.max(0,dist(player,approach)-entryRadius)*OrbitNav.kmPerUnit);enabled=false;break;
        }
        const site=firstSurvey(),samples=BrokerDesk.state.samples;
        if(site){
          title='첫 항로 조사 · '+samples.length+'/2';
          hint=(samples.length?'입구 측정 결과 · '+RouteSurvey.reading(samples[0])+'. ':'W로 추진하고 A/D로 기수를 돌리세요. ')+site.label+'의 금색 표지에 접근해 E로 주변 파편을 스캔하세요.';
          enabled=dist(player,site)<=RouteSurvey.reach;
          action=enabled?'E · '+site.label+' 스캔':site.label+'까지 '+OrbitNav.distance(dist(player,site)*OrbitNav.kmPerUnit);
          break;
        }
        const distance=dist(player,approach),atPlanet=distance<entryRadius+230,atBeacon=detected&&!surveyed&&dist(player,beacon)<surveyRange;
        title=tracking?'서쪽 관측 중계기':distance<600?'첫 행성 궤도 비행':'첫 행성으로 항해';
        hint=tracking?'주황색 표지를 따라 비행하세요. 중계기와의 거리가 170 km 이내가 되면 E로 원본을 수신하세요.':
          detected&&!surveyed?'측면에서 다른 신호가 잡혔습니다. 행성으로 계속 가거나 수신기를 전환해 발신원을 찾아보세요.':
          surveyed?'후속 관측 기록은 선내 보관함에서 대조할 수 있습니다. 청록색 방위를 따라 첫 행성으로 향하세요.':
          '청록색 방위가 행성을 가리킵니다. W 또는 ↑를 눌러 추진하세요.';
        if(atPlanet)hint='청록색 접근점을 향해 비행하세요. 대기권 경계를 통과하면 V로 하강할 수 있습니다.';
        if(!tracking&&beltNotice&&Math.abs(player.y)<480&&player.x>=beltNotice-550&&player.x<beltNotice+1220){
          title='파편대 통과';hint='Z·X로 파편을 비키거나 Space로 파쇄하세요. 큰 암석은 갈라진 조각을 다시 부숴야 자원을 회수할 수 있습니다.';
        }
        action=atBeacon?'중계기 기록 수신':tracking?'신호 강도 '+strength()+'%':'대기권까지 '+OrbitNav.distance(Math.max(0,distance-entryRadius)*OrbitNav.kmPerUnit);
        if(seekingMerchant()&&!tracking&&!atBeacon){
          title='관측 자료를 들고 슬로 보급처로';
          hint=atPlanet?'대기권에 진입해 착륙하세요. 보급처 상인에게 다가가면 말을 걸 수 있습니다.':(!BrokerDesk.state.sold&&samples[1]?'바깥길 측정 결과 · '+RouteSurvey.reading(samples[1])+'. ':'')+'청록색 표지를 따라 첫 행성으로 비행해 상인을 찾아가세요.';
          enabled=false;
        }else if(fieldRoute&&!tracking&&!atBeacon&&!atPlanet){
          title='급수선의 새 취수지';hint='청록색 행성 표지를 따라 착륙해 옛 좌표와 현재 물길을 조사하세요.';enabled=false;
        }else if(!tracking&&!atBeacon&&!atPlanet&&!BrokerDesk.state.reportSold){
          title=BrokerDesk.state.source?'관측 기록 보관함':'슬로 항로의 정보상';
          hint=seekingMerchant()?'첫 행성에 착륙한 뒤 슬로 보급처 상인을 찾아가 탐사 정보를 제시하세요.':'선내 보관함에서 관측 사진과 조사 기록을 살펴보세요.';
          action='선내 기록 열기';enabled=true;
        }else enabled=atBeacon;
        break;
      }
      case 'landing':
        title=groundMotion.contact?(groundMotion.lift>.6?'이륙 추력 형성 중':'착륙 다리 접지'):
          groundMotion.alt>60?Lander.layer(Lander.altitude(groundMotion.alt))+' 비행':groundMotion.landingSpeed<-.1?'수동 착륙 접근':'지표 비행';
        hint=groundMotion.contact?(groundMotion.damage?'외장 '+groundMotion.damage+'% 손상. ':'')+'R로 이륙한 뒤 S로 기수를 들고 Space로 가속하세요. E로 하선할 수 있습니다.':
          groundMotion.abort?'착륙면에 장애물이 있습니다. 상승 후 착륙지를 다시 고르세요.':
          groundMotion.departed?(groundMotion.alt>Lander.stationTop-75?'Space로 속도를 유지하고 W/S로 기수를 수평에 가깝게 맞추세요. 경로각은 실제 속도 방향입니다.':'R은 저고도 수직 추진기입니다. S로 기수를 25~35° 들어 올린 뒤 Space를 유지해 전방과 위쪽으로 가속하세요.'):
          flightView===1?(Lander.altitude(groundMotion.alt)>520?'왼쪽 아래에서 고도와 하강 속도를 확인하세요. S로 기수를 들고 X로 감속하세요.':'×는 현재 속도로 내려갈 위치입니다. 안전한 지면 위에서 X로 감속하고 Shift + V로 내리세요.'):
          '안전한 지면을 찾아 A/D로 선회하세요. W/S와 Space로 진입 각도를 바꾸고 X로 속도를 줄인 뒤 Shift + V로 접지하세요.';
        if(parked&&groundMotion.lift<=.6){
          title=FieldEnvironment.regions[regionId()].name+' 착륙 완료';
          if(trip&&!trip.fights[trip.leg])hint=Battlefields.sites[trip.leg].name+' 방어 · 장비실에서 준비하고 후방 출입문으로 나가세요.';
          else if(seekingMerchant())hint='하선 후 보급처 상인에게 탐사 정보를 제시하세요.';
          else hint='하선해 주변을 조사하거나 '+PilotInput.binding('land','R')+' 키로 다시 이륙하세요.';
        }else if(destination&&groundMotion.contact)hint=Markets.ports[destination].port+'행 · R로 이륙하고 S로 기수를 들어 Space로 가속하세요.';
        else if(groundMotion.contact&&seekingMerchant())hint='E로 하선한 뒤 보급처 상인까지 걸어가 탐사 정보를 제시하세요.';
        enabled=groundMotion.contact&&groundMotion.settled>.55;
        action=enabled?'E · 하선':groundMotion.contact?'다리 하중 안정 중':Math.abs(groundMotion.landingSpeed)<.06?'고도 유지':(groundMotion.landingSpeed>0?'상승 ':'하강 ')+verticalSpeedText();break;
      case 'field':title=BrokerDesk.state.fieldSold?'자유 탐사':BrokerDesk.state.field?'새 취수 지점 알리기':all?'두 기록 대조':'급수선의 새 취수지';
        hint=BrokerDesk.state.fieldSold?'취수지 거래가 끝났습니다. 하천을 따라가거나 주변 광맥을 탐사하세요.':BrokerDesk.state.field?'보급처 상인에게 새 취수 지점을 알려주세요.':all?'우주선 옆에서 E를 눌러 옛 좌표와 현재 물길을 대조하세요.':'탐사선 잔해의 옛 물길과 동쪽 하천의 현재 좌표를 E로 기록하세요. 어느 쪽을 먼저 조사해도 됩니다.';
        if(seekingMerchant()){title='슬로 보급처 방문';hint='상인 앞에서 E를 누르고 팔고 싶은 정보를 고르세요. 가격을 들은 뒤 판매를 결정합니다.'}
        if(near)action=near.action;
        else if(all&&!BrokerDesk.state.field&&canBoard())action='선내 수계 보고서 작성';
        else if(canBoard())action='조종석 탑승';else{action=all?'우주선에 접근':'조사 대상에 접근';enabled=false}break;
      case 'research':title='수계 보고서 작성 중';hint='옛 취수지와 현재 물길의 좌표를 대조하고 있습니다.';action='자료 대조 중 '+Math.ceil(timer)+'초';enabled=false;break;
    }
    setText('objective',title);setText('hint',hint);setText('act',action);$('act').disabled=!enabled;
    if(field&&entryScene==='village'&&regionId()==='slo'){
      setText('objective','슬로 나루 마을');setText('hint','물지게꾼 헤루에게 시장 위치를 물어보세요. 황토색 차양 아래에서 루안이 탐사 정보를 삽니다.');
    }
    if(field&&entryScene==='collector'&&kit.tool===3){
      setText('objective','물·기체 채집 시험');setText('hint','물가에서 '+gatherKey()+' · 분출구로 걸어가면 기체 포집 헤드가 연결됩니다.');
    }
    if(field&&entryScene==='range'){
      const alive=kit.targets.filter(t=>t.hp);
      setText('objective','원거리 무기 시험장');
      setText('hint','5 산탄 · 6 정밀 · 7 저소음. 드론을 클릭해 발사하세요. Esc 메뉴에서 시험장을 다시 시작할 수 있습니다.');
      setText('act','가동 '+alive.length+'기 · 경계 '+alive.filter(t=>t.alert).length+'기');$('act').disabled=true;
    }
    if(field&&expedition()){
      setText('objective',kit.region.name+' · '+kit.region.site);
      setText('hint',unsoldAssays()?'매입상 곁에서 E로 대화하세요. 다른 행성으로 가려면 함선의 시료실에서 목적지를 지정하세요.':'시료 채취 · '+gatherKey()+' · 함선 곁에서 E로 시료실을 열어 분석하세요.');
      setText('act',near?.action||(canBoard()?'E · 선내 시료실':'함선으로 복귀'));$('act').disabled=!(canBoard()||near);
    }
    if(riverRun)riverOrders();
    if(surveyRun)surveyOrders();
    if(field){
      const prompt=kit.autoTarget?.kind==='ore'?tr('miningActive')+' · '+tr('gatherStop'):
        near?.relic?near.action:kit.noticeTime?kit.notice:entryScene==='range'?'5 산탄 · 6 정밀 · 7 저소음　|　경계 '+kit.targets.filter(t=>t.hp&&t.alert).length+'기':near||canBoard()?(action.startsWith('E')?action:'E · '+action):
        kit.focus&&nearby(kit.focus)?kit.focus.name+' · '+(kit.tool===2?gatherKey():'F 공격'):'';
      $('fieldFeedback').hidden=!prompt||kit.tool===3&&!near?.relic;setText('fieldFeedback',prompt);
    }
    const drive=FlightCraft.drive(belt,drives[driveIndex]);
    setText('driveLevel',drive.name);setText('accel',(OrbitNav.velocity(drive.accel)*1000/OrbitNav.cruiseRate).toFixed(1)+' m/s²');setText('limit',OrbitNav.velocity(drive.limit).toFixed(2)+' km/s');
    const prefix=belt.craft?tr('statSlots')+' '+FlightCraft.slots(belt)+' / '+FlightCraft.frame(belt).slots+'　':'';
    setText('cargo',prefix+salvageTypes.map(m=>m.resource+' '+belt.cargo[m.resource]).join('  ·  '));
    if(belt.craft){
      releaseOre.hidden=phase!=='flight'||FlightCraft.slots(belt)<FlightCraft.frame(belt).slots;
      if(!releaseOre.hidden)for(const btn of releaseOre.children)btn.hidden=!belt.cargo[btn.dataset.resource];
    }
    setText('boost',driveIndex?'개량 완료':'U · 합금·철니켈 총 6개로 개량');
    $('boost').disabled=paused||phase!=='flight'||driveIndex>0||belt.cargo.합금+belt.cargo.철니켈<driveCost;
    setText('integrity',player.hull+'%');$('plating').value=player.hull;
    setText('hullCondition',player.hull===100?'정상':!player.hull?'외장 파손 · 비상 기동':player.hull<=35?'중파':'손상');
    $('hullStatus').classList.toggle('damaged',player.hull<100);
    $('hullStatus').classList.toggle('impact',!ground&&belt.damageFlash>0);
    const target=surface?null:belt.aim(player).target;
    $('targetInfo').hidden=!target||target.role===4;
    if(target?.drone)setText('targetInfo',tr('hyDrone',{n:Math.ceil(target.hp),max:target.maxHp}));
    else if(target){const type=salvageTypes[target.type];setText('targetInfo',type.name+(target.drifting?' 파편':'')+' · '+type.resource)}
    const gun=belt.laserInstalled?tr('laserFit'):belt.craft?tr('attack'+belt.craft):'기본 단발포';
    setText('pulse',(FlightCraft.swift(belt)&&!FlightCraft.marked(belt).length?tr('pulseA'):gun)+' · Space');setText('shipGunName',gun);setText('gunFit',belt.laserInstalled?tr('hyHold'):belt.craft?tr((belt.maxFit?'fit':'play')+belt.craft):'한 번 눌러 한 발 · 슬로 나루 시장에서 레이저 장착');
    $('pulse').disabled=paused||phase!=='flight';
    const missileReady=!surface&&!belt.missileReload;
    $('shipMissile').hidden=phase!=='flight';
    $('shipMissile').disabled=paused||BrokerDesk.active||!missileReady;
    setText('shipMissile',PilotInput.label('Q')+' · '+(belt.missileReload?'재장전 '+belt.missileReload.toFixed(1)+'초':missileCursor?'지정 지점 발사':'미사일 조준'));
    $('afterburner').disabled=paused||ground||recharge>0||!player.hull;
    setText('boostState',ground?'부스터 대기':!player.hull?'외장 파손 · 점화 잠금':burstTime>0?'부스터 점화':recharge>0?'재충전 '+recharge.toFixed(1)+'초':'부스터 준비');
    $('track').hidden=phase!=='flight'||!detected||surveyed;
    if(!$('track').hidden)setText('track',tracking?'F · 행성으로 향하기':'F · 약한 신호 추적');
    setText('signalLabel',tracking?'측면 신호 강도':'신호 강도');
    setText('title',battle?.practice?'슬로 강둑 · 무기 연습장':riverRun?'슬로 강둑 조사':entryScene==='environment'?'행성 환경 시험':landing()?'첫 행성 이착륙':ground?'첫 행성 탐사':'정보상 항해 일지');setText('mode',landing()?(groundMotion.contact?'착륙 태세':Lander.layer(Lander.altitude(groundMotion.alt))):ground?'지표 탐사':'궤도 비행');
    setText('level',surveyRun?(BrokerDesk.state.surveyHull?'DUAL':'MONO'):BrokerDesk.state.field?'MK. II':'MK. I');
    setText('strength',strength()+'%');setText('motionName',landing()?'지면까지':ground?'보행 속도':'상대 속도');
    setText('speed',landing()?(groundMotion.alt<45?groundMotion.alt.toFixed(1)+' m':distanceText(Lander.altitude(groundMotion.alt))):ground?groundMotion.speed.toFixed(1)+' m/s':OrbitNav.velocity(Math.hypot(player.vx,player.vy,player.vz)).toFixed(2)+' km/s');
    $('attitude').hidden=ground;$('pitchControls').hidden=surface;
    const horizontal=landing()?Lander.horizontalSpeed(groundMotion):0;
    const entry=orbitalEntry();
    view.parentElement.classList.toggle('entry-hud',!!entry||landing());
    setText('attitude',entry||(landing()?'기수 '+Math.round(groundMotion.pitch*180/Math.PI)+'° · 경로 '+Math.round(Lander.pathAngle(groundMotion)*180/Math.PI)+'° · 수평 '+horizontal.toFixed(1)+' m/s · '+(groundMotion.landingSpeed>0?'상승 ':'하강 ')+verticalSpeedText():'피치 '+Math.round(player.pitch*180/Math.PI)+'° · 항로면 '+OrbitNav.distance(player.z*OrbitNav.kmPerUnit)+(levelAssist?' · 복귀 중':'')));
    setText('ws',landing()?'기수 내림 / 올림':ground?'전진 / 후진':'추진 / 역추진');setText('ad',landing()?'좌 / 우 선회':ground?'좌 / 우 이동':'기수 회전');setText('scaleText',landing()&&groundMotion.alt>60?'비행 시간 ×'+(Lander.timeScale(groundMotion.alt)*Lander.approachTempo(groundMotion)).toFixed(1):surface?'지표 기준':'항해 시간 ×'+cruiseClock().toFixed(1));
    if(trip)voyageOrders();
  }
  function interact(){
    if(!paused&&passage?.mode==='deep'&&DeepSpace.use(passage.deep,player)){
      ping(820);saveVoyage();hud();return;
    }
    if(onPassage())return;
    if(!paused&&phase==='field'&&!BrokerDesk.active)near=nearestSite();
    if(!paused&&phase==='field'&&near?.relic&&!BrokerDesk.active){
      if(BrokerDesk.inspectRuin(near.relic)){ping();saveVoyage();hud()}
      return;
    }
    if(!paused&&phase==='field'&&near?.id==='resident'&&!BrokerDesk.active){
      keys.clear();releaseStick();BrokerDesk.greetResident();return;
    }
    if(expedition()&&phase==='field'){
      if(canTrade()){keys.clear();releaseStick();BrokerDesk.open(true)}else if(canBoard())openLab();
      return;
    }
    if(paused||$('act').disabled)return;
    switch(phase){
      case 'flight':
        if(firstSurvey()){
          if(BrokerDesk.surveyRoute(player,belt.rocks)){ping();hud()}
          return;
        }
        if(detected&&!surveyed&&dist(player,beacon)<surveyRange){
          surveyed=true;tracking=false;setFlightMode('route');BrokerDesk.receiveRelay();openDesk();break;
        }
        openDesk();return;
      case 'landing':
        if(groundMotion.contact&&groundMotion.settled>.55){
          if(trip&&!trip.fights[trip.leg])startDefense();else enterField();
        }
        break;
      case 'field':
        if(canTrade()){keys.clear();releaseStick();BrokerDesk.open(true);return}
        if(near){
          items.add(near.id);BrokerDesk.recordSite(near.id);
          message({wreck:'옛 관측판 회수 · 급수선이 사용했던 물길의 좌표가 남아 있습니다.',water:'현장 측량 완료 · 현재 흐르는 물길의 좌표를 기록했습니다.',stone:'채집 · 지표에서 규산염 조각을 주웠습니다.'}[near.id]);
          if(near.id==='wreck'&&FieldKit.salvageLauncher(kit))message(kit.notice);
        }
        else if(evidenceReady()&&!BrokerDesk.state.field&&canBoard()){phase='research';timer=4;keys.clear();message('선내 분석 · 옛 취수지와 현장 측량 좌표를 대조합니다.')}else if(canBoard())board();break;
      default:return;
    }
    ping();hud();
  }
  const chart=$('landingChart');
  $('clearLandingPin').onclick=()=>{
    if(!landing()||paused)return;
    groundMotion.target=null;hud();chart.focus();
  };
  chart.addEventListener('pointerdown',e=>{
    if(!landing()||paused||e.button!==0)return;
    const r=chart.getBoundingClientRect();
    groundMotion.target=ApproachChart.position((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);
    hud();view.focus();e.preventDefault();
  });
  chart.addEventListener('keydown',e=>{
    if(!e.key.startsWith('Arrow'))return;
    e.preventDefault();e.stopPropagation();
    if(!landing()||paused)return;
    const q=groundMotion.target??={x:player.x,y:player.y},b=Lander.sector;
    q.x=Math.min(b.maxX,Math.max(b.minX,q.x+2*((e.key==='ArrowRight')-(e.key==='ArrowLeft'))));
    q.y=Math.min(b.maxY,Math.max(b.minY,q.y+2*((e.key==='ArrowDown')-(e.key==='ArrowUp'))));
    hud();
  });
  function pause(value){
    if(RiskMenu.open||FirstVoyage.active)return;
    if(passageChart?.open)return;
    if(zoneGuide.active)return;
    if(!value&&hybridDemo&&belt?.sortie?.duel&&belt.sortie.result){returnToBay();return}
    if(cycle&&trip.completed&&!value)return;
    if(campaign&&!passage&&mixed()&&!trip.seconds&&trip.difficulty){
      DepartureAudio.scene(value?'chart':'launch',Contracts.rules(trip,0).risk);
      if(paused&&!value)DepartureAudio.cue('launch');
    }
    if(value&&belt){belt.wind=0;belt.winding=false}
    if(trip){setText('resume',tr('resume'));resetArmed=false;setText('restart',tr('retry'));saveVoyage()}
    clearMissileAim();
    $('testScenes').hidden=true;
    $('testToggle').setAttribute('aria-expanded','false');
    $('frameRate').hidden=true;
    paused=value;syncWaveAudio();keys.clear();releaseStick();$('overlay').hidden=!value;
    $('helm').inert=value;$('brokerDesk').inert=value;
    $('pause').textContent=value?'▷ '+tr('resume'):'Ⅱ '+tr('pause');
    if(value)$('resume').focus();else if(BrokerDesk.talking)($('talkChoices').firstElementChild||$('talkNext')).focus();else if(BrokerDesk.active)$('leaveDesk').focus();else view.focus();
    hud();
    if(cycle&&value){
      cycleBrief();
      if(sloLost()&&!trip.completed){
        $('cycleSteps').hidden=true;setText('cycleName',$('runTitle').textContent);
        setText('cycleNote','나루 시장 철수 · 주민들은 네브 저온 관측소 서쪽에 정착합니다.');
      }
    }
    if(campaign&&value&&trip.difficulty){
      const leg=Math.min(3,trip.leg+Number(!!destination&&!cycle));
      $('riskStatus').hidden=false;
      const research=journey?StationLab.status(trip):'';
      const order=journey?StationOrders.status(trip):'';
      setText('riskStatus',RiskMenu.describe(Contracts.rules(trip,leg))+
        (trip.riskResult!=null?'　·　'+RiskMenu.t('unlock')+' '+trip.riskResult:'')+
        (research?'　·　'+research:'')+(order?'　·　'+order:''));
    }
    if(journey&&value){
      $('pauseGoals').hidden=!journey.launched;
      $('resumeDock').hidden=!trip.dock&&passage.mode!=='deep';
      if(passage.mode==='deep')setText('resumeDock',DeepSpace.t('back'));
      $('restart').hidden=true;
    }
    if(passage&&!journey&&value){
      $('cycleSteps').hidden=true;if(!sloLost())setText('cycleNote',RouteChart.label('demo'));
      if(onPassage()){
        setText('cycleName',RouteChart.label(passage.target));setText('cycleLead',$('runHint').textContent);
        setText('resume',tr('resume'));
      }
      $('restart').hidden=false;$('resumeDock').hidden=true;
    }
    $('hangar').hidden=campaign||!(value&&trip&&mixed()&&!trip.seconds&&!trip.dock&&!BrokerDesk.state.samples.length);
    if(!$('hangar').hidden)syncHangar();
    else if(value)syncFireModes();
  }
  const deckPages={nav:['.mission','#surfaceGuide','#signalPanel'],gear:['#drivePanel','#equipment'],radio:['.log']};
  const pageButtons=document.querySelectorAll('[data-page]');
  function showDeck(page){
    for(const [key,selectors] of Object.entries(deckPages))
      for(const selector of selectors)document.querySelector(selector).classList.toggle('off-page',page!==key);
    for(const button of pageButtons)button.setAttribute('aria-pressed',String(button.dataset.page===page));
    document.querySelector('.deck').scrollTop=0;
  }
  for(const button of pageButtons)button.onclick=()=>showDeck(button.dataset.page);
  showDeck('nav');
  $('helpToggle').onclick=()=>{
    $('pilotKeys').hidden=!$('pilotKeys').hidden;
    $('helpToggle').setAttribute('aria-expanded',String(!$('pilotKeys').hidden));
  };
  for(const button of document.querySelectorAll('[data-scene]'))button.onclick=()=>{
    if(trip||button.dataset.scene==='cycle'||button.dataset.scene==='voyage'||groundTrial||['probe-surface','crawler','trike','gas-defense'].includes(button.dataset.scene)){location.assign('?scene='+button.dataset.scene+(button.dataset.wave?'&wave='+button.dataset.wave:''));return}
    if(surveyRun||button.dataset.scene==='slo-survey'||riverRun||button.dataset.scene==='slo-run'){location.assign('?scene='+button.dataset.scene+(button.dataset.wave?'&wave='+button.dataset.wave:''));return}
    if(BrokerDesk.active)BrokerDesk.close();
    entryScene=button.dataset.scene;flightView=entryScene==='ship-modules'?2:['takeoff','landing'].includes(entryScene)?3:1;
    pause(false);showDeck('nav');reset();
  };
  const releaseOre=document.createElement('div');
  releaseOre.id='releaseOre';releaseOre.hidden=true;$('cargo').after(releaseOre);
  for(const {resource} of salvageTypes){
    const btn=document.createElement('button');btn.dataset.resource=resource;
    btn.textContent=resource+' '+tr('eject');btn.type='button';
    btn.onclick=()=>{
      if(paused||phase!=='flight'||!belt.cargo[resource])return;
      belt.cargo[resource]--;hud();view.focus();
    };
    releaseOre.append(btn);
  }
  const validKeys=['w','s','a','d','z','x','r','v','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
  function level(){if(!paused&&!onGround()&&!landing())levelAssist=true}
  $('levelFlight').onclick=()=>{level();view.focus()};
  function contextualGuides(){
    if(paused||zoneGuide.active||CrewHud.opened||BrokerDesk.active||!$('fieldLab').hidden)return;
    const b=groundTrial?.battle;
    if(campaign&&!groundTrial?.choosing){
      const descending=!groundTrial&&landing()&&!groundMotion.contact&&!groundMotion.departed&&
        groundMotion.alt<Lander.stationTop-53&&regionId()==='slo';
      const trading=!groundTrial&&canTrade()==='slo'&&BrokerDesk.hasStock;
      const stage=RouteChart.surfaceLesson(b,descending,trading);
      if(stage&&passageChart.surface(stage,b,resumeCourse)){
        paused=true;keys.clear();releaseStick();clearMissileAim();$('helm').inert=true;
        hud();syncWaveAudio();return;
      }
      if(groundTrial)return;
    }
    if(groundTrial)presentLinkGuide();
    else if(mixed())presentZoneGuide();
  }
  function presentLinkGuide(manual=false){
    if(paused||CrewHud.opened||!zoneGuide.beginLink(groundTrial?.battle,view,manual))return;
    paused=true;keys.clear();releaseStick();
    view.focus({preventScroll:true});syncWaveAudio();
    zoneGuide.paint(ctx,view.width,view.height,tr);
  }
  function presentZoneGuide(){
    if(paused||!player.hull||flightView!==1||!zoneGuide.begin(mixed(),view))return;
    paused=true;
    keys.clear();releaseStick();clearMissileAim();
    belt.wind=0;belt.winding=false;
    view.focus({preventScroll:true});syncWaveAudio();
    zoneGuide.paint(ctx,view.width,view.height,tr);
  }
  function navigateZoneGuide(dir){
    if(zoneGuide.navigate(dir)){
      paused=false;last=undefined;view.style.cursor='';
      keys.clear();view.focus({preventScroll:true});syncWaveAudio();draw();
    }else zoneGuide.paint(ctx,view.width,view.height,tr);
  }
  addEventListener('keydown',e=>{
    if($('voyageReceipt'))return;
    if(passageChart?.open){
      if(e.ctrlKey||e.metaKey||e.altKey||e.key==='Tab')return;
      if((e.key==='Enter'||e.key===' ')&&e.target?.closest?.('[data-nav-audio]'))return;
      if(e.key==='Enter'&&e.target?.closest?.('#passage a,#returnRoute,#chartOps,#passage [data-stop]'))return;
      e.preventDefault();e.stopImmediatePropagation();
      if(!e.repeat)passageChart.key(e.key);
      return;
    }
    if(!zoneGuide.active)return;
    e.stopImmediatePropagation();
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    e.preventDefault();
    if(e.repeat)return;
    if(e.key==='ArrowLeft'||e.key==='Backspace')navigateZoneGuide(-1);
    if(e.key==='ArrowRight'||e.key==='Enter')navigateZoneGuide(1);
  },true);
  for(const type of ['pointerdown','pointerup','pointermove','click','wheel']){
    addEventListener(type,e=>{
      if(!zoneGuide.active)return;
      e.stopImmediatePropagation();
      if(e.cancelable)e.preventDefault();
      const dir=zoneGuide.hit(view,e.clientX,e.clientY);
      view.style.cursor=dir?'pointer':'default';
      if(type==='click'&&dir&&e.button===0)navigateZoneGuide(dir);
    },{capture:true,passive:false});
  }
  addEventListener('keydown',e=>{
    if($('voyageReceipt'))return;
    const key=PilotInput.logical(e);
    if(missileCursor&&key==='Escape'){e.preventDefault();clearMissileAim();hud();return}
    if(groundTrial&&CrewHud.opened&&!paused){
      e.preventDefault();if(!e.repeat)CrewHud.key(key);return;
    }
    if(key==='Escape'&&!e.repeat){if(BrokerDesk.active&&!paused)BrokerDesk.close();else pause(!paused);return}
    if(groundTrial){
      if(paused)return;
      if(key==='h'&&groundTrial.battle?.swarm?.personal&&!groundTrial.battle.practice){
        if(!e.repeat)presentLinkGuide(true);
        e.preventDefault();return;
      }
      if(!groundTrial.choosing&&groundTrial.battle&&!groundTrial.battle.practice&&surfaceShortcut(key,e))return;
      groundTrial.key?.(key,e);return;
    }
    if(BrokerDesk.talking&&!paused){
      const buttons=Array.from($('talkChoices').children);
      if(key==='e'||key===' '||key==='Enter'){
        e.preventDefault();if(!e.repeat){
          if(buttons.includes(document.activeElement)||document.activeElement===$('talkExit'))document.activeElement.click();
          else Conversation.next();
        }
      }else if(buttons.length&&['ArrowUp','ArrowDown'].includes(key)){
        e.preventDefault();const n=buttons.indexOf(document.activeElement);
        buttons[(n+(key==='ArrowDown'?1:-1)+buttons.length)%buttons.length].focus();
      }
      return;
    }
    if(paused||BrokerDesk.active||!$('fieldLab').hidden)return;
    if(key==='m'&&phase==='flight'&&!e.repeat){orbitMapOpen=!orbitMapOpen;e.preventDefault();return}
    if(key==='h'&&mixed()&&!e.repeat){useSystem();return}
    if(key==='j'&&flightView===1&&mixed()&&!e.repeat){
      belt.sortie.assisted=!belt.sortie.assisted;hud();return;
    }
    if(key==='t'&&mixed()&&!e.repeat){toggleFlightMode();return}
    if(mixed()&&!e.repeat){
      if(key==='l'&&belt.auxLaser){FlightCraft.laser(belt,player,effect);return}
      if(key==='y'&&belt.maxFit){FlightCraft.intercept(belt,player,effect);return}
    }
    if(missileCursor&&key.startsWith('Arrow')){
      e.preventDefault();
      missileCursor.u=Math.max(.02,Math.min(.98,missileCursor.u+.025*((key==='ArrowRight')-(key==='ArrowLeft'))));
      missileCursor.v=Math.max(.02,Math.min(.98,missileCursor.v+.025*((key==='ArrowDown')-(key==='ArrowUp'))));
      updateMissilePoint();return;
    }
    if(onGround()&&surfaceShortcut(key,e))return;
    if(phase==='field'&&(movementKeys.includes(key)||key===' '&&!e.target?.closest?.('button')))FieldKit.stopGather(kit);
    if(phase==='field'&&['5','6','7'].includes(key)&&!e.repeat){equipRanged({'5':'scatter','6':'lance','7':'hush'}[key]);return}
    if(['1','2','3','4'].includes(key)&&!e.repeat){if(phase==='field')equip(Number(key)-1);else if(key!=='4')chooseView(Number(key));return}
    if(onGround()&&key==='v'&&!e.repeat){changeCamera();return}
    if(onGround()&&key===' '&&!e.target?.closest?.('button')){
      e.preventDefault();if(phase==='field'&&!e.repeat&&groundMotion.jump===0&&groundMotion.vz===0&&kit.stamina>=8){
        groundMotion.vz=4.5;kit.stamina-=8;
      }return;
    }
    if(key===' '&&landing()){e.preventDefault();keys.add(' ');return}
    if(key===' '&&e.repeat)return;
    if(key==='b'&&!e.repeat){board(true);return}
    if((onGround()||landing())&&key==='Shift'){keys.add(key);return}
    if(validKeys.includes(key)){e.preventDefault();keys.add(key)}
    if(key==='g'&&!e.repeat)switchBearing();
    if(key==='c'){
      if(flightView===1&&mixed()?.mode==='combat'&&belt.craft&&!belt.laserInstalled&&!missileCursor){
        e.preventDefault();
        if(!e.repeat)FlightCraft.maneuver(belt,player,Number(keys.has('x'))-Number(keys.has('z')),effect);
      }else level();
    }
    if(key==='Shift'&&!e.repeat){boost();return}
    if(key===' '&&!onGround()&&!landing()&&(!e.target?.closest?.('button')||e.target===$('pulse'))){
      e.preventDefault();keys.add(' ');if(!e.repeat)belt.fire(player,effect);
    }
    if(key==='u'&&!e.repeat)upgradeDrive();
    if(key==='q'&&!e.repeat)launchMissile();
    if(key==='e'&&!e.repeat)interact();
    if(key==='f'&&phase==='field'){e.preventDefault();if(!e.repeat)pressTool()}else if(key==='f'&&!e.repeat)toggleTracking();
  });
  addEventListener('keyup',e=>{
    const key=PilotInput.logical(e);
    if(key==='f'&&!groundTrial)releaseToolKey();else keys.delete(key);
  });
  addEventListener('blur',()=>{keys.clear();if(belt){belt.wind=0;belt.winding=false}releaseStick()});
  for(const b of document.querySelectorAll('[data-key]')){
    let activeKey;
    b.onpointerdown=e=>{
      if(paused)return;
      const move={ArrowLeft:'a',ArrowRight:'d',ArrowUp:'w',ArrowDown:'s'};
      activeKey=onGround()?(move[b.dataset.key]||b.dataset.key):b.dataset.key;
      if(phase==='field'&&movementKeys.includes(activeKey))FieldKit.stopGather(kit);
      b.setPointerCapture(e.pointerId);keys.add(activeKey);
    };
    b.onlostpointercapture=()=>keys.delete(activeKey);
  }
  $('testToggle').onclick=()=>{
    $('testScenes').hidden=!$('testScenes').hidden;
    $('testToggle').setAttribute('aria-expanded',String(!$('testScenes').hidden));
  };
  $('pauseOptions').onclick=()=>{
    if(!paused)return;
    SettingsMenu.open($('pauseOptions'),key=>{
      if(key==='sound'&&sound!==preferences.sound)toggleSound();
      if(key==='fx'||key==='bgm')mixLevels();
      if(key==='scale'||key==='quality')resizeView();
      if(key==='fps'&&!preferences.fps)$('frameRate').hidden=true;
      if(key==='language'){
        cycleNames.forEach((_,i)=>cycleNames[i]=tr('step'+i));
        setText('resume',tr('resume'));setText('restart',tr('retry'));
        setText('sound',tr('sound')+' '+tr(sound?'on':'off'));
        setText('pause','▷ '+tr('resume'));
        DepartureAudio.buttonState();
      }
      if(key==='autoGather'||key==='language'||key==='bindings'){
        hud();
        if(cycle&&!trip.completed){
          if(key==='language')cycleBrief();
          else setText('cycleLead',$('runHint').textContent);
        }
      }
      if(key==='fireModes'||key==='language'||key==='bindings')syncFireModes();
    },belt?.fireModes);
  };
  $('pause').onclick=()=>pause(!paused);$('resume').onclick=()=>pause(false);$('restart').onclick=()=>{
    if(passage&&!journey){location.reload();return}
    if(trip){
      if(hybridDemo&&belt?.sortie?.duel){returnToBay();return}
      if(!resetArmed){resetArmed=true;setText('restart',tr('confirm'));return}
      removeEventListener('pagehide',saveVoyage);removeEventListener('pagehide',saveChart);
      for(let i=1;i<Voyage.route.length;i++)chartStore().removeItem(chartPrefix+'arena.'+i);
      for(const id of new Set(Voyage.route))chartStore().removeItem(chartPrefix+id);
      BrokerDesk.reset();location.reload();return;
    }
    if(groundTrial){groundTrial.clear();pause(false);reset();return}
    if(surveyRun){BrokerDesk.reset();location.reload();return}
    if(riverRun){location.reload();return}
    if(BrokerDesk.active)BrokerDesk.close();
    exploredGround=new SurfaceChart(PlanetSurface.fieldLabelRange);chartDirty=true;saveChart();
    pause(false);BrokerDesk.reset();entryScene='broker';flightView=1;showDeck('nav');reset();
  };$('act').onclick=interact;
  $('track').onclick=toggleTracking;
  $('flightMode').onclick=toggleFlightMode;
  $('afterburner').onclick=()=>{boost();view.focus()};
  $('boost').onclick=()=>{upgradeDrive();view.focus()};
  function launchMissile(){
    if(paused||phase!=='flight'||BrokerDesk.active||belt.missileReload)return;
    if(!missileCursor){
      releaseStick();
      missileCursor={u:flightView===1?.67:.5,v:.47,depth:320};
      view.classList.add('aiming-missile');$('missileGuide').hidden=false;
      $('aimDepth').hidden=flightView!==3;
    }else{
      updateMissilePoint();
      if(belt.launch(player,belt.aimPoint,effect))clearMissileAim();
    }
    updateMissilePoint();hud();draw();view.focus();
  }
  $('shipMissile').onclick=launchMissile;
  $('aimNear').onclick=()=>changeAimDepth(-50);
  $('aimFar').onclick=()=>changeAimDepth(50);
  $('aimCancel').onclick=()=>{clearMissileAim();hud();view.focus()};
  const pulse=$('pulse');
  pulse.onpointerdown=e=>{
    if(paused||onGround())return;
    pulse.setPointerCapture(e.pointerId);keys.add(' ');belt.fire(player,effect);
  };
  pulse.onlostpointercapture=()=>keys.delete(' ');
  pulse.onclick=e=>{if(e.detail===0&&!paused&&phase==='flight')belt.fire(player,effect);view.focus()};
  async function toggleSound(){
    if(!audio){const AC=window.AudioContext||window.webkitAudioContext;if(!AC){setText('sound','음향 미지원');return}audio=new AC()}
    const resumed=audio.resume();
    const preparing=RiskMenu.open||passageChart?.open;
    if(groundTrial?.battle?.enemies&&!waveMix){
      waveMix=BankAudio.create(audio);mixLevels();
    }
    sound=!sound;syncWaveAudio();syncDrillSound();$('sound').setAttribute('aria-pressed',String(sound));setText('sound',tr('sound')+' '+tr(sound?'on':'off'));
    preferences.sound=sound;Origin.save();
    DepartureAudio.buttonState();
    if(!preparing)ping();
    await resumed;
  }
  $('sound').onclick=toggleSound;
  DepartureAudio.bind(()=>{
    if(preferences.sound&&!sound){
      preferences.sound=false;Origin.save();DepartureAudio.buttonState();
    }else toggleSound();
  });
  if(preferences.sound&&!titleContext){
    function unlock(e){
      removeEventListener('pointerdown',unlock,true);removeEventListener('keydown',unlock,true);
      if(!sound&&!$('sound').contains(e.target)&&!e.target?.closest?.('[data-nav-audio]'))toggleSound();
    }
    addEventListener('pointerdown',unlock,true);addEventListener('keydown',unlock,true);
  }
  const pressed=(a,b)=>Number(keys.has(a)||keys.has(b));
  function dockAtOrigin(){
    FirstVoyage.inbound(trip,()=>{
      trip.receipt=trip.returning;delete trip.returning;
      trip.completed=true;trip.resume=null;
      saveFailed=!BrokerDesk.checkpoint();
      if(!saveFailed&&!sloLost()&&trip.fights.length&&BrokerDesk.state.sold&&BrokerDesk.state.assays.some(r=>r.key==='slo/liquid'&&r.sold))Contracts.finish(trip,false);
      showReceipt();
    });
  }
  function showReceipt(){
    if(BrokerDesk.stale){
      paused=true;keys.clear();releaseStick();
      const notice=document.createElement('section');
      notice.id='voyageReceipt';notice.setAttribute('role','alertdialog');
      notice.setAttribute('aria-label',Expedition.text('stale'));
      notice.innerHTML='<article><p class="accountNote"></p><footer><button></button></footer></article>';
      notice.querySelector('p').textContent=Expedition.text('stale');
      const leave=notice.querySelector('button');
      leave.textContent=Expedition.text('reload');
      leave.onclick=()=>location.assign('?');
      $('game').inert=true;document.body.append(notice);leave.focus();
      return;
    }
    Expedition.panel(BrokerDesk.state,receipt=>{
      trip.returning=receipt;
      saveFailed=!BrokerDesk.checkpoint();
      if(saveFailed){
        delete trip.returning;
        showReceipt();
        if(!BrokerDesk.stale)$('voyageReceipt').querySelector('.accountNote').textContent=tr('failed');
        return;
      }
      dockAtOrigin();
    },()=>{last=undefined},()=>{
      location.assign('?launch=next');
    });
  }
  function returnToStation(){
    if(!journey||trip.completed||$('voyageReceipt'))return;
    if(!['map','lost','earth'].includes(passage.mode)&&$('fieldLab').hidden&&
        !(paused&&trip.dock&&!groundTrial&&phase!=='flight'&&!destination))return;
    saveVoyage();keys.clear();releaseStick();showReceipt();
  }
  function showEnding(){
    const ending=journey?.ending;
    if(!ending||ending.seen||trip.completed||trip.returning)return;
    keys.clear();releaseStick();
    Epilogue.show(ending,$('game'),saveVoyage,()=>{last=undefined;keys.clear();releaseStick()});
  }
  function crossSpace(id){
    if(journey.ending||!DeepSpace.choices(passage,journey.fit).includes(id)){passageMap();return}
    if(id==='jump'){nextFlight(true);return}
    passage.mode='deep';passage.target='slo';
    passage.deep=DeepSpace.begin(id,player,belt.rocks);
    launchPassage();
  }
  function nextFlight(solar=false){
    passage=Expedition.next(trip,destination);
    if(solar)passage.deepLeg=true;
    passage.contractLeg=solar?0:Math.min(3,trip.leg+1);
    passageChart.setRoute(passage);
    const carry=belt;
    belt=new DebrisField();
    FlightCraft.equip(belt,trip.craft);
    StationAccount.embark(trip,belt);
    Object.assign(belt,{cargo:carry.cargo,fireModes:carry.fireModes,auxLaser:!!BrokerDesk.state.shipLaser});
    belt.sortie={...HybridFlight.start(),overhead:true,assisted:carry.sortie?.assisted,
      encounter:'inbound',rules:Contracts.flightRules(trip,passage.contractLeg)};
    HybridFlight.channel(belt);
    Object.assign(approach,{x:passage.graph.slo.x,y:0});
    Object.assign(player,{x:0,y:85,z:0,vx:0,vy:0,vz:0,a:0,pitch:0,bank:0});
    flightView=1;chaseYaw=0;recharge=0;
    $('game').classList.add('passage-flight');passageMap();
  }
  function retrySector(abort=false){
    if(!journey||passage.mode!=='lost')return;
    if(!abort)trip.attempts++;
    delete passage.deep;
    delete passage.recorder;
    const start=passage.start;
    Object.assign(player,start.player);
    belt=new DebrisField();
    Object.assign(belt,structuredClone(start.belt));
    Object.assign(passage,start.progress);
    passage.mode='map';passage.target=null;passage.exit=null;delete passage.start;
    burstTime=recharge=0;passageMap();
  }
  function initFrontier(){
    if(!journey?.launched||trip.completed||trip.returning)return;
    if(!journey.frontier){
      let a;
      try{a=StationAccount.read()}catch{return}
      Frontier.start(trip,a);
    }
    Frontier.tune(trip,belt);
  }
  function showOps(){
    if(!journey?.frontier)return;
    FrontierUI.show(trip,belt,player,regionId(),()=>{
      if(!$('fieldLab').hidden)refreshLab();
      else if(!FrontierUI.active)passageMap();
      else saveVoyage();
      return !saveFailed;
    });
  }
  $('fieldOps').onclick=showOps;
  function passageMap(){
    initFrontier();
    if(journey?.frontier)Frontier.loss(trip);
    // Load only this route's hull while the player is looking at the chart.
    if(passage.path.length===1)FlagshipModels.preload(passage.boss);
    paused=true;keys.clear();releaseStick();clearMissileAim();
    $('helm').inert=true;
    if(journey)saveVoyage();
    passageChart.show(belt,player);syncWaveAudio();
    if(journey?.frontier&&passage.mode==='map')FrontierUI.mount(trip,showOps,belt,player);
  }
  function launchPassage(){
    // Retain the ship, momentum, debris, cooldowns and all earned modules.
    // Encounter-local hazards and aim locks cannot follow across sectors.
    const prev=belt.sortie;
    if(journey){
      // A wreck on the way to the exit must also roll back the just-earned reward.
      const {path,rewards,range,kills,level,streak,reserve,lastGain}=passage;
      const progress={path:[...path],rewards:[...rewards],range,kills,level,streak,reserve,lastGain:lastGain||null};
      passage.start={player:{...player},belt:JSON.parse(JSON.stringify(belt)),progress};
    }
    belt.sortie={...HybridFlight.start(),rules:prev.rules,overhead:flightView===1,assisted:prev.assisted,channel:true,encounter:'inbound'};
    if(passage.mode==='deep')belt.sortie.mode='free';
    SloRoute.corridor(passage,belt,player);
    belt.pellets=[];belt.missile=null;belt.locks=[];belt.wind=0;belt.winding=false;
    lookX=lookY=0;burstTime=0;last=undefined;
    DepartureAudio.scene('launch',belt.sortie.rules?.risk||0);
    pause(false);DepartureAudio.cue('launch');
  }
  function resumeCourse(){
    paused=false;last=undefined;keys.clear();releaseStick();
    $('helm').inert=false;view.focus({preventScroll:true});
    hud();syncWaveAudio();
  }
  function stepPassage(dt,previous){
    const before=passage.mode;
    if(before==='deep'&&player.hull>0){
      const d=passage.deep,stage=d.stage,trace=d.trace;
      DeepSpace.step(d,player,dt);
      if(d.stage==='arrived'){
        passage.mode='earth';journey.earth=d.kind;
        journey.ending={kind:'visit',route:d.kind,step:0,...(journey.fit?.earthBuyer?{buyer:journey.fit.earthBuyer}:{})};
        Expedition.arrive(trip,'earth');delete passage.start;
        DepartureAudio.scene('');DepartureAudio.cue('tune');passageMap();showEnding();
      }else if(d.stage!==stage||d.trace!==trace){
        if(d.stage==='transit')DepartureAudio.cue('launch');
        else if(d.stage==='trace'||d.stage==='align')DepartureAudio.cue('tune');
        else ping(990);
        saveVoyage();
      }
      return;
    }
    const reserve=passage.reserve;
    SloRoute.advance(passage,belt,player,dt,
      n=>BrokerDesk.state.samples.length>=n||BrokerDesk.surveyRoute(player,belt.rocks),
      (formation,boss)=>HybridFlight.patrol(belt.sortie,player,belt.rocks,formation,boss),previous);
    if(reserve&&!passage.reserve){
      passageChart.loadout();
      message(RouteChart.label('reserve')+' +'+reserve);
    }
    if(passage.mode===before)return;
    if(passage.mode==='fight'){DepartureAudio.scene('');message(tr(combatHint()))}
    if(passage.mode==='exit'){
      belt.sortie.clearNotice=RouteChart.label('secured')+'　+ '+RouteChart.label(passage.rewards.at(-1));
      if(passage.lastGain.healed)belt.sortie.clearNotice+=' · '+RouteChart.label('hull')+' +'+passage.lastGain.healed;
      passageChart.loadout();
      ping(915);message(belt.sortie.clearNotice+' · '+RouteChart.label('enterGate'));
    }
    if(passage.mode==='map'||passage.mode==='lost'){
      if(journey&&passage.mode==='map'){
        if(journey.frontier)Frontier.exit(trip);
        delete passage.start;
      }
      ping(passage.mode==='map'?905:165);passageMap();
    }
  }
  function cruiseClock(){
    if(passage?.mode==='deep')return OrbitNav.cruiseRate;
    const dx=player.x-approach.x,dy=player.y-approach.y,dz=player.z,r=Math.hypot(dx,dy,dz);
    const t=Math.max(0,Math.min(1,(r-entryRadius)*OrbitNav.kmPerUnit/680));
    const outbound=Math.max(0,Math.min(1,(dx*player.vx+dy*player.vy+dz*player.vz)/(Math.max(1,r)*20)));
    const entryRate=!trip&&flightView===1?Lander.overheadClock:Lander.entryClock;
    const boundary=entryRate+outbound*(Lander.timeScale(Lander.stationTop)-entryRate);
    const cruise=boundary+(OrbitNav.cruiseRate-boundary)*t*t*(3-2*t);
    if(flightView!==1)return cruise;
    const km=Math.max(0,(r-entryRadius)*OrbitNav.kmPerUnit);
    const approachRate=entryRate+(26-entryRate)*TopDownEntry.smooth(km/700);
    const local=(1-outbound)*(1-TopDownEntry.smooth((km-900)/1000));
    return cruise+(Math.min(cruise,approachRate)-cruise)*local;
  }
  function advance(dt){
    if(zoneGuide.active||passageChart?.open)return;
    if(groundTrial){
      groundTrial.advance(dt);
      if(groundTrial.battle){clock+=dt;bankInstruments(groundTrial.battle)}
      return;
    }
    if(phase==='field'&&haven())camp.step(dt,player,PlanetSurface.walkable,BrokerDesk.intakeOnline);
    const rate=phase==='flight'?cruiseClock():landing()?Lander.timeScale(groundMotion.alt)*Lander.approachTempo(groundMotion):1;
    clock+=dt;shipSeconds+=dt*rate;
    if(passage?.mode==='deep'&&passage.deep.stage==='transit'){stepPassage(dt);return}
    const lr=pressed('d','ArrowRight')-pressed('a','ArrowLeft'),ud=pressed('w','ArrowUp')-pressed('s','ArrowDown');
    burn=false;
    if(landing()){
      const vertical=Number(keys.has('r'))-Number(keys.has('v'));
      const wasDown=groundMotion.contact;
      const forward=ud||stick?.pitch||0,side=lr||stick?.yaw||0;
      const g=groundMotion;
      corridor.cameraLag=(corridor.cameraLag||0)*Math.exp(-9*dt);
      PlanetSurface.descend(g,player,dt,forward,side,vertical,keys.has('Shift'),keys.has(' '),keys.has('x'),settlement());
      if(g.inbound&&(g.alt<Lander.stationTop-53||g.landingSpeed>1))g.inbound=false;
      if(g.alt>Lander.stationTop-53){
        corridor.offsetX+=g.vx*.035*dt;corridor.offsetY+=g.vy*.035*dt;
      }
      if(trip&&!destination&&g.contact&&g.settled>.55&&!g.savedDock){
        g.savedDock=true;dockVoyage();nextApproachReadout=0;
      }
      if(wasDown&&!groundMotion.contact){g.savedDock=false;message('AI · 착륙 다리 하중 해제. 이륙했습니다.');ping(480)}
      if(!g.inbound&&g.landingSpeed>=0&&Lander.canOrbit(g))joinOrbit();
      if(!wasDown&&groundMotion.contact){
        player.hull=Math.max(0,player.hull-groundMotion.damage);effect(groundMotion.damage?'impact':'touchdown');
        message(groundMotion.damage?'AI · 강한 접지. 외장 '+groundMotion.damage+'% 손상.':'AI · 착륙 다리 접지 확인.');
      }
    }else if(!onGround()){
      const manualExit=onPassage()&&['exit','deep'].includes(passage.mode);
      const assisted=belt.sortie?.assisted&&flightView===1&&(belt.sortie.mode==='combat'||manualExit);
      if(!assisted&&ud<0&&burstTime>0&&FlightCraft.swift(belt))burstTime=0;
      const boosting=burstTime>0;
      if(!keys.has('r')&&!keys.has('v'))orbitPitchLatch=false;
      const pitchInput=(!orbitPitchLatch&&(Number(keys.has('r'))-Number(keys.has('v'))))||stick?.pitch||0;
      const travelDt=phase==='flight'?dt*rate/OrbitNav.cruiseRate:dt;
      const sortie=mixed(),guided=sortie&&sortie.mode==='route',combat=sortie?.mode==='combat'||manualExit;
      // Depth is hidden overhead. Let pitch input take priority, then cancel
      // out-of-plane drift without latching manual levelling in another view.
      const autoLevel=phase==='flight'&&OrbitNav.autoLevel(flightView,guided,pitchInput);
      if(pitchInput)levelAssist=false;
      const previous=sortie?{x:player.x,y:player.y,z:player.z}:null;
      if(sortie){
        sortie.vector=!!assisted;sortie.overhead=flightView===1;
        const target=sortie.mode==='combat'?.75:1;
        const scale=sortie.hullScale??1;
        sortie.hullScale=scale+Math.max(-dt,Math.min(dt,target-scale));
      }
      const drive=FlightCraft.drive(belt,drives[driveIndex]);
      exitAge=flightView===1&&passage?.mode==='exit'?exitAge+dt:0;
      if(!guided||passage?.mode!=='travel')blockage=0;
      if(guided){
        const site=onPassage()?(passage.mode==='approach'?null:passage.graph[passage.target]):firstSurvey();
        strafe=lr||stick?.yaw||Number(keys.has('x'))-Number(keys.has('z'));
        const stalled=flightView===1&&passage?.mode==='travel'&&ud>=0&&Math.hypot(player.vx,player.vy)<drive.limit*.22
          &&belt.rocks.some(o=>Math.hypot(o.x-player.x,o.y-player.y)<o.r+110);
        blockage=stalled?Math.min(2.5,blockage+dt):Math.max(0,blockage-dt*1.3);
        const control=HybridFlight.guide(player,site||approach,!!site,drive,
          {side:strafe,lift:pitchInput,forward:ud,boost:boosting},travelDt);
        turnSpeed=control.turn;engine=control.burn;pitchRate=0;levelAssist=false;
      }else if(assisted&&!boosting){
        const side=Number(keys.has('x'))-Number(keys.has('z'));
        const jets=OrbitNav.vectorDrive(player,drive,lr||stick?.yaw||0,-ud,side,travelDt);
        turnSpeed=jets.yaw;engine=jets.main;strafe=jets.side;
        sortie.jets={side:strafe,yaw:turnSpeed/8,main:engine};
        pitchRate=0;player.pitch*=Math.exp(-9*dt);
        player.vz+=(pitchInput*drive.limit*.7-player.vz)*(1-Math.exp(-9*dt));
      }else{
        pitchRate+=(pitchInput*(combat?2.02:1.32)-pitchRate)*(1-Math.exp(-(combat?24:7)*dt));
        player.pitch=Math.max(-1.25,Math.min(1.25,player.pitch+pitchRate*dt));
        if(levelAssist||autoLevel)player.pitch*=Math.exp(-3*dt);
        const lateral=Number(keys.has('x'))-Number(keys.has('z'));
        if(Math.sign(strafe)!==lateral)strafe=0;
        strafe+=(lateral-strafe)*(1-Math.exp(-(combat?29:10)*dt));
        const speedRatio=Math.min(1,Math.hypot(player.vx,player.vy,player.vz)/drive.limit);
        const steering=boosting?1.55:3.5-.7*speedRatio;
        const yawInput=assisted?0:(lr||stick?.yaw||0)*(drive.turn||1);
        if(combat)turnSpeed=OrbitNav.combatTurn(turnSpeed,yawInput,boosting,FlightCraft.swift(belt),dt);
        else turnSpeed+=(yawInput*steering-turnSpeed)*(1-Math.exp(-(yawInput?9:15)*dt));
        player.a+=turnSpeed*dt;
        const roll=combat?Math.max(-.64,Math.min(.64,-turnSpeed*.16+strafe*.32)):-turnSpeed*.13+strafe*.15;
        player.bank+=(roll-player.bank)*(1-Math.exp(-(combat?14:5)*dt));
        const throttle=boosting?1:ud;
        if(Math.sign(engine)!==throttle)engine=0;
        engine+=(throttle-engine)*(1-Math.exp(-(combat?28:boosting?20:8)*dt));
        OrbitNav.thrust(player,drive,engine,strafe,boosting,travelDt,combat,combat&&FlightCraft.swift(belt));
        if(combat)sortie.jets={side:strafe,yaw:turnSpeed/3.8,main:engine};
        // Active counterthrust during the recovery window. Letting go preserves drift.
        if(ud<0&&!boosting&&recharge>0&&FlightCraft.swift(belt)){
          const speed=Math.hypot(player.vx,player.vy,player.vz);
          if(speed>drive.limit*.45){
            const f=Math.max(drive.limit*.45,speed-(combat?10:8)*drive.accel*travelDt)/speed;
            player.vx*=f;player.vy*=f;player.vz*=f;
          }
        }
      }
      const delta=player.a-chaseYaw;
      chaseYaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-(combat?16:9)*dt));
      if((levelAssist||autoLevel)&&OrbitNav.levelDepth(player,dt))levelAssist=false;
      burn=boosting?4.6:Math.abs(engine)>.035?engine*(driveIndex?1.5:1):0;
      boostGlow+=((boosting?1:0)-boostGlow)*(1-Math.exp(-(boosting?15:4)*dt));
      burstTime=Math.max(0,burstTime-dt);recharge=Math.max(0,recharge-dt);
      const passStart=boosting&&FlightCraft.swift(belt)?{x:player.x,y:player.y,z:player.z,
        speed:Math.hypot(player.vx,player.vy,player.vz)}:null;
      player.x+=player.vx*travelDt;player.y+=player.vy*travelDt;player.z+=player.vz*travelDt;
      if(sortie?.move)FlightCraft.moveJets(belt,player,travelDt);
      if(combat&&sortie.overhead&&(boosting||ud||keys.has('z')||keys.has('x')||
          (sortie.move?.side&&sortie.move.age<sortie.move.duration)))sortie.pilotThrust=.4;
      const flagship=combat&&sortie?.enemies.find(o=>o.role===4);
      if(flagship||sortie?.focus){
        const f=sortie.focus??={x:0,y:0,z:0,amount:0},mix=1-Math.exp(-dt*4);
        for(const k of ['x','y','z'])f[k]+=((flagship?(flagship[k]-player[k])*.46:0)-f[k])*mix;
        f.amount+=(Number(!!flagship)-f.amount)*mix;
        if(!flagship&&f.amount<.002)delete sortie.focus;
      }
      const boss=flightView===1&&flagship;
      const gate=manualExit&&(passage.exit||DeepSpace.target(passage.deep,player));
      const zoom=boss?Math.min(.86,452/(Math.abs(boss.y-player.y)+235),535/(Math.abs(boss.x-player.x)+275)):
        gate?Math.min(1,300/(Math.abs(gate.y-player.y)*.66+114),430/(Math.abs(gate.x-player.x)*.66+114)):1;
      orbitZoom+=(Math.max(.62,zoom)-orbitZoom)*(1-Math.exp(-dt*3));
      if(boss){
        const follow=1-Math.exp(-dt*4);
        lookX+=((boss.x-player.x)*.48-lookX)*follow;
        lookY+=((boss.y-player.y)*.49-lookY)*follow;
      }else if(gate){
        // Keep the ring in view as the pilot coasts past. Never steer the ship.
        const follow=1-Math.exp(-dt*4);
        lookX+=(Math.max(-150,Math.min(150,(gate.x-player.x)*.34))-lookX)*follow;
        lookY+=(Math.max(-110,Math.min(110,(gate.y-player.y)*.34))-lookY)*follow;
      }else if(combat||sortie?.after>0){
        lookX=HybridFlight.followCamera(lookX,player.vx,dt);
        lookY=HybridFlight.followCamera(lookY,player.vy,dt);
      }else{
        const follow=1-Math.exp(-3*dt);
        lookX+=(player.vx*.16-lookX)*follow;lookY+=(player.vy*.16-lookY)*follow;
      }
      const hullBefore=player.hull;
      const prior=sortie?.encounter;
      if(sortie){
        ExpeditionVessel.actuate(belt,burstTime,dt,player);
        HybridFlight.update(sortie,player,BrokerDesk.routeReady,travelDt,effect,belt,previous,boosting);
      }
      if(sortie?.perfect?.age===0)recharge=0;
      if(passStart)FlightCraft.flyby(belt,passStart,player,effect);
      belt.update(travelDt,player,keys.has(' '),effect,previous,boosting);
      if(belt.recoverBoost){
        belt.recoverBoost=false;
        if(FlightCraft.swift(belt))recharge=Math.min(recharge,.38);
      }
      if(!sortie)ExpeditionVessel.actuate(belt,burstTime,dt,player);
      if(sortie&&belt.intel&&!BrokerDesk.state.special&&BrokerDesk.recordSpecial(belt.intel)){
        ping(845);message(tr('intelReady')+' · '+BrokerDesk.specialTitle());
      }
      if(sortie&&player.hull<hullBefore)sortie.reply=null;
      if(sortie&&prior!==sortie.encounter){
        if(sortie.encounter==='live'){ping(285);message(tr(combatHint()))}
        if(sortie.encounter==='clear'&&!onPassage()){ping(915);message(tr(sortie.duel?'bossWin':'hyClear'))}
      }
      if(onPassage()){
        stepPassage(dt,previous);
        if(passageChart.open)return;
        if(passageChart.teach(belt,player,resumeCourse)){
          paused=true;keys.clear();releaseStick();clearMissileAim();
          $('helm').inert=true;hud();syncWaveAudio();
          return;
        }
      }
      if(sortie?.duel&&(!player.hull||sortie.encounter==='clear'&&!sortie.after)){
        sortie.result=player.hull?'bossWin':'bossLost';
        pause(true);return;
      }
      if(surveyRun&&observing){
        const site=surveyTarget();
        if(site){
          const reading=SloSurvey.sample(site,player,dt,scanProgress);
          scanProgress=reading.progress;scanStatus=reading.status;
          if(scanProgress===1&&BrokerDesk.recordFlight(site.id,SloSurvey.capture(site.id,player,belt.elapsed))){
            if(site.id==='fix'){belt.sweepStart=belt.elapsed;message('AI · 회전 잔해가 진입로를 가로지릅니다. 안쪽을 계속 조사하려면 옆으로 우회하세요.')}
            message(SloSurvey.receipts.find(r=>r.id===site.id).name+' 확보 · 슬로의 루안에게 제시 가능');
            ping();observing=false;scanProgress=0;scanStatus='approach';
          }
        }
      }
      if(player.hull<hullBefore&&sortie?.hit>0){
        burstTime=0;belt.damageFlash=.45;belt.impact=.2;
        message(sortie.ram?.life===.65?tr('hyRam',{n:sortie.ram.loss}):tr('hyHit',{n:player.hull}));
      }else if(player.hull<hullBefore){
        burstTime=0;message('충돌 · 외부 선체 '+(hullBefore-player.hull)+'% 손상. 잔여 '+player.hull+'%.');
      }
      if(phase==='flight'){
        const upcoming=player.x>=4050?4600:1380;
        if(player.x>=upcoming-550&&player.x<upcoming+1220&&Math.abs(player.y)<480&&beltNotice!==upcoming){
          beltNotice=upcoming;message(sortie?tr('hyHelm'):'AI · 전방 파편대. 외곽으로 돌아갈 수 있습니다. '+(belt.laserInstalled?'레이저로 파쇄하세요.':'Space를 한 번씩 눌러 단발포를 쏘세요.'));
        }
      }
      if(phase==='flight'&&!onPassage()&&(!destination||trip)&&BrokerDesk.routeReady&&!detected&&dist(player,beacon)<detectionRange){
        detected=true;message('AI · 다른 방향에서 약한 신호가 잡힙니다. 행성 방위는 유지합니다. F로 발신원을 추적할 수 있습니다.');ping(880);
      }
      if(phase==='flight'&&(!onPassage()||passage.mode==='approach')&&(!trip||BrokerDesk.routeReady)&&dist(player,approach)<=entryRadius&&
        (player.x-approach.x)*player.vx+(player.y-approach.y)*player.vy+player.z*player.vz<0)enterAtmosphere();
    }else if(phase==='field'){
      lookAround((Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')))*dt*1.8,(Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp')))*dt);
      const swing=kit.fx?.tool===0?1-kit.fx.life/FieldKit.tools[0].interval:1;
      const footing=groundMotion.jump===0&&swing<.72?.24:1;
      const forward=Number(keys.has('w'))-Number(keys.has('s')),side=Number(keys.has('d'))-Number(keys.has('a'));
      if(forward||side||groundMotion.jump>0)FieldKit.stopGather(kit);
      const running=keys.has('Shift')&&!kit.winded&&kit.stamina>0&&Boolean(forward||side);
      const previous=groundMotion.fieldCrew&&{x:player.x,y:player.y};
      PlanetSurface.walk(groundMotion,player,dt,forward,side,running,home,footing,settlement(),null,haven()?camp.people:null);
      if(previous)CrewSuit.advanceField(groundMotion,player,kit,previous,dt,{forward,side});
      FieldKit.advanceSuit(kit,dt,running&&groundMotion.speed>.2);
      if(!kit.health){recoverCrew();return}
      FieldKit.advance(kit,player,groundMotion,home,dt,clock,effect,recoverCrew);
      if(phase!=='field')return;
      if(kit.tool===3){
        const held=!preferences.autoGather&&(keys.has('f')||Boolean(stick?.source&&!stick.moved));
        const matched=FieldKit.collect(kit,player,groundMotion.yaw,held,stick?.moved?null:stick?.source,dt,groundMotion.jump);
        if(matched&&BrokerDesk.recordAssay(matched))message('현장 식별 · '+matched.origin+' 분석 기록 보관');
        if(kit.flow)groundMotion.facing=Math.atan2(kit.intake.y-player.y,kit.intake.x-player.x);
      }
      PlanetSurface.updateCollectionCamera(groundMotion,kit,dt);
      if(kit.autoTarget?.kind==='ore')useTool(kit.autoTarget);
      else if(stick?.vein&&!stick.moved){
        stick.held+=dt;
        if(stick.held>=.10&&stick.vein.hp){stick.drilling=true;useTool(stick.vein)}
      }else if(keys.has('f')&&(!preferences.autoGather||kit.tool<2))useTool();
    }
    if(phase==='research'){
      timer-=dt;
      if(timer<=0){phase='field';fieldRoute=false;BrokerDesk.fieldReport();board();openDesk()}
    }
    if(!landing()||clock>=nextApproachReadout){
      hud();
      nextApproachReadout=landing()?clock+.08:0;
    }
  }
  function drawVoyage(playerState,flying,separateHull,frame,descent=null,surfacePoint=home){
    const player=playerState;
    const camera={x:player.x-500+lookX,y:player.y-300+lookY};
    ctx.save();Art.space(ctx,camera,clock,player,boostGlow,frame);
    ctx.save();ctx.translate(-camera.x,-camera.y);
    if(belt.impact>0){
      const kick=belt.impact*18*preferences.shake/100;ctx.translate(Math.sin(clock*95)*kick,Math.cos(clock*83)*kick);
    }
    const dx=approach.x-player.x,dy=approach.y-player.y;
    const alt=descent?Math.max(0,Lander.altitude(descent.alt)):Math.max(0,(Math.hypot(dx,dy,player.z)*OrbitNav.kmPerUnit-OrbitNav.radiusKm)*1000);
    ctx.save();ctx.translate(camera.x+frame.left,camera.y+frame.top);
    if(!passage?.deepLeg&&!passage?.deep)TopDownEntry.planet(ctx,frame.width,frame.height,dx,dy,alt,surfacePoint,lookX,lookY,clock,(destination||regionId())==='slo');
    ctx.restore();
    if(!descent)belt.draw(ctx,player,clock,camera,frame);
    if(flying&&(belt.sortie||belt.craft)){
      ctx.save();ctx.translate(camera.x,camera.y);
      const project=(x,y)=>({x:x-camera.x,y:y-camera.y,k:1});
      OrbitFeedback.drift(ctx,player,belt,frame,project,null,boostGlow);
      if(belt.sortie)HybridFlight.paint(ctx,belt.sortie,player,project,frame,true);
      if(belt.craft)FlightCraft.paint(ctx,belt,player,project,true);
      OrbitFeedback.boostArc(ctx,project(player.x,player.y),belt,burstTime,recharge);
      ctx.restore();
    }
    if(flying){
      const site=surveyRun||onPassage()?null:firstSurvey();
      if(onPassage()&&passage.exit)RouteChart.paintExit(ctx,passage.exit,clock);
      if(passage?.mode==='deep')DeepDisplay.paint(ctx,passage.deep,player,clock);
      if(surveyRun||onPassage()&&passage.mode==='travel'){const g=orbitGoal();Art.marker(ctx,g.point.x,g.point.y,42,g.color,g.label,clock)}
      if(site)Art.marker(ctx,site.x,site.y,38,'#ffcb82',site.label,clock);
      if(detected&&dist(player,beacon)<identifyRange){
        Art.wreck(ctx,beacon.x,beacon.y);
        Art.marker(ctx,beacon.x,beacon.y,32,'#ffbd8e',surveyed?'기록 수신 완료':'표류 중계기',clock);
      }
    }
    if(!separateHull)Art.ship(ctx,player.x,player.y,player.a,burn,clock,BrokerArt.size(flying&&belt.sortie),turnSpeed,strafe,player.pitch,player.bank,flying?belt.sortie?.perfect:null);
    if(flying&&belt.sortie&&!separateHull)HybridFlight.paintIncoming(ctx,belt.sortie);
    for(const p of patrol())ScoutProbes.marker(ctx,p,p.x,p.y);
    if(!descent)belt.drawBeam(ctx,player);
    if(flying&&belt.sortie&&!separateHull)HybridFlight.paintSanctuary(ctx,belt.sortie,player);
    if(flying&&belt.sortie&&!separateHull)HybridFlight.paintPass(ctx,belt,player,recharge,burstTime,clock);
    const speed=Math.hypot(player.vx,player.vy);
    if(speed>25&&(!separateHull||flying)){
      ctx.save();ctx.translate(player.x,player.y);ctx.rotate(Math.atan2(player.vy,player.vx));
      ctx.strokeStyle='#a0eee0c5';ctx.lineWidth=1.6;
      const lead=64+Math.min(60,speed*.09);
      ctx.beginPath();ctx.arc(lead,0,4,0,TAU);ctx.moveTo(lead-10,0);ctx.lineTo(lead-4,0);ctx.stroke();ctx.restore();
    }
    if(phase==='flight'&&beltNotice&&Math.abs(player.y)<450&&Math.abs(player.x-beltNotice-500)<1100){
      ctx.save();ctx.translate(player.x,player.y);ctx.rotate(player.a);
      ctx.strokeStyle='#ffc68a99';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(95,-4);ctx.lineTo(100,0);ctx.lineTo(95,4);ctx.stroke();ctx.restore();
    }
    ctx.restore();
    if(flying&&belt.sortie?.mode!=='combat'){
      const goal=orbitGoal(),target=goal.point;
      const dx=target.x-player.x-(goal.gate?lookX:0),dy=target.y-player.y-(goal.gate?lookY:0);
      const edgeX=frame.width/2-95,edgeY=frame.height/2-100;
      const framingPlanet=target===approach&&alt<1050000;
      const outside=goal.gate?Math.abs(dx)>frame.width/2||Math.abs(dy)>frame.height/2:
        Math.abs(dx)>edgeX||Math.abs(dy)>edgeY||(tracking&&Math.hypot(dx,dy,player.z)>=identifyRange);
      if(!framingPlanet&&outside){
        const reach=Math.min(edgeX/Math.max(1,Math.abs(dx)),edgeY/Math.max(1,Math.abs(dy)),1);
        const x=500+dx*reach,y=300+dy*reach,color=goal.color;
        ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(dy,dx));Art.poly(ctx,[[11,0],[-6,-6],[-3,0],[-6,6]],color);ctx.restore();
        ctx.fillStyle=color;ctx.font='600 15px "Malgun Gothic",sans-serif';ctx.textAlign='center';
        const label=goal.label+' · '+OrbitNav.distance(OrbitNav.leg(player,target,goal.edge).km);
        const margin=ctx.measureText(label).width/2+8;
        ctx.fillText(label,Math.max(frame.left+margin,Math.min(frame.left+frame.width-margin,x)),y+24);
      }
    }
    ctx.restore();
    if(separateHull)return {x:player.x-camera.x,y:player.y-camera.y,size:117,
      az:-Math.PI/2-player.a,el:Math.PI/2,pitch:player.pitch,bank:player.bank};
  }
  function drawOrbit(pose,yaw,flying,w,h,scale,separateHull=false){
    ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(Art.sky,0,0,w,h);
    ctx.setTransform(scale,0,0,scale,(w-1000*scale)/2,(h-600*scale)/2);
    const frame={width:w/scale,height:h/scale,left:500-w/(2*scale),top:300-h/(2*scale)};
    const z=flightView===1&&flying&&!separateHull?orbitZoom:1;
    const wide={width:frame.width/z,height:frame.height/z,left:500-frame.width/(2*z),top:300-frame.height/(2*z)};
    if(z!==1){ctx.save();ctx.translate(500,300);ctx.scale(z,z);ctx.translate(-500,-300)}
    const hull=flightView===1?drawVoyage(pose,flying,separateHull,wide):
      SpatialFlight.render(ctx,{frame,mode:flightView,inspect:entryScene==='ship-modules',player:pose,belt,time:clock,yaw,glow:boostGlow,burn,turn:turnSpeed,strafe,
      approach,beacon,detected,tracking,goal:orbitGoal(),flying,separateHull,probes:patrol(),scan:phase==='scan',burstTime,recharge});
    if(z!==1)ctx.restore();
    if(flying&&!separateHull){
      const hudFrame=OrbitFeedback.layout(view.clientWidth||w,view.clientHeight||h,preferences.hudScale/100);
      const combat=OrbitFeedback.active(pose,belt);
      ctx.save();
      ctx.setTransform(w/hudFrame.width,0,0,h/hudFrame.height,0,0);
      ctx.translate(-hudFrame.left,-hudFrame.top);
      if(orbitMapOpen){
        const goal=orbitGoal(),deep=passage?.mode==='deep';
        OrbitFeedback.map(ctx,pose,belt,hudFrame,deep?goal.point:approach,deep?0:entryRadius,
          deep?goal.label:passage?.deepLeg?DeepSpace.t('course'):destination||regionId(),goal,tr,combat);
      }
      if(combat)OrbitFeedback.instruments(ctx,pose,belt,hudFrame,burstTime,recharge,FlightCraft.drive(belt,drives[driveIndex]),tr,keys.has(' '),orbitMapOpen);
      ctx.restore();
      if(passage?.mode==='deep'&&passage.deep.stage==='transit')DeepDisplay.transit(ctx,passage.deep,w,h);
    }
    return hull;
  }
  function drawOverheadApproach(w,h,scale){
    const g=groundMotion,pose=orbitalPose(),width=w/scale,height=h/scale;
    const left=500-width/2,top=300-height/2;
    ctx.save();ctx.translate(-left,-top);
    drawVoyage(pose,false,true,{width,height,left,top},g,player);
    ctx.restore();
    TopDownEntry.render(ctx,width,height,player,g,clock,pose.a,lookX,lookY);
  }
  function draw(){
    if(zoneGuide.active){zoneGuide.paint(ctx,view.width,view.height,tr);return}
    if(groundTrial){groundTrial.draw(ctx,view.width,view.height);return}
    updateMissilePoint();
    const w=view.width,h=view.height,scale=Math.min(w/660,h/600);
    ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(Art.sky,0,0,w,h);
    ctx.setTransform(scale,0,0,scale,(w-1000*scale)/2,(h-600*scale)/2);
    if(landing()&&flightView===1&&!BrokerDesk.talking){
      ctx.setTransform(scale,0,0,scale,0,0);
      drawOverheadApproach(w,h,scale);
    }else if(onGround()||landing()){
      ctx.setTransform(scale,0,0,scale,0,0);
      if(BrokerDesk.talking){
        const sites=localSites(),settler=BrokerDesk.settler,npc=settler?camp[settler]:BrokerDesk.visitingResident?carrier:sites.find(s=>s.id==='merchant');
        const angle=settler?npc.yaw-.15:BrokerDesk.visitingResident?-.5:regionId()==='slo'?-.24:.18;
        const isRuan=!BrokerDesk.visitingResident&&regionId()==='slo';
        const distance=isRuan?1.32:1.7;
        const camera={x:npc.x+distance*Math.cos(angle),y:npc.y+distance*Math.sin(angle)};
        const shot={...groundMotion,conversation:true,ruanExpression:isRuan?Conversation.expression:undefined,
          first:true,yaw:Math.PI+angle,tilt:settler==='heru'?.28:isRuan?.136:.18,jump:PlanetSurface.height(npc.x,npc.y)-PlanetSurface.height(camera.x,camera.y),collectBlend:0};
        PlanetSurface.render(ctx,camera,shot,false,sites,items,home,clock,w/scale,h/scale,null);
        return;
      }
      const continuous=landing()&&flightView===3&&SceneGraphics?.available&&Atmosphere.available;
      const overlap=landing()&&!continuous&&groundMotion.alt>Lander.stationTop-53;
      const pose=overlap?orbitalPose():null;
      const energy=groundMotion.inbound?1:Math.min(1,Lander.horizontalSpeed(groundMotion)/Lander.orbitSpeed,
        (.35/Math.max(.001,Math.abs(groundMotion.pitch))),
        Lander.orbitAngle/Math.max(.001,Math.abs(Lander.pathAngle(groundMotion))));
      const t=overlap?Math.min(1,(groundMotion.alt-Lander.stationTop+53)/53)*energy:0;
      let framing=null;
      if(overlap){
        framing=flightView===1?{x:500+approach.x+78-pose.x-lookX,y:300+approach.y-85-pose.y-lookY,r:115}:SpatialFlight.planetView(pose,flightView,approach);
        framing.x+=(w/scale-1000)/2;framing.y+=(h/scale-600)/2;
        const z=Math.min(1,t/.77);framing.zoom=z*z*(3-2*z);
      }
      let pilot=null;
      if(continuous&&Lander.altitude(groundMotion.alt)>120){
        const orbit=orbitalPose(),basis=Lander.tangentFrame(corridor.nx,corridor.ny,corridor.nz);
        pilot=SpatialFlight.entryCamera(orbit,basis,orbit.a+(corridor.cameraLag||0),boostGlow);
      }
      const localHull=PlanetSurface.render(ctx,player,groundMotion,landing(),localSites(),items,home,clock,w/scale,h/scale,kit,framing,pilot);
      if(overlap){
        // Both views keep running through the overlapping navigation scales.
        if(orbitLayer.width!==w||orbitLayer.height!==h){orbitLayer.width=w;orbitLayer.height=h}
        const oc=orbitLayer.getContext('2d');oc.drawImage(view,0,0);
        const orbitHull=drawOrbit(pose,pose.a,true,w,h,scale,true),blend=t*t*(3-2*t);
        const backgroundBlend=Math.max(0,(t-.77)/.23);
        ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1-backgroundBlend*backgroundBlend*(3-2*backgroundBlend);
        ctx.drawImage(orbitLayer,0,0);ctx.globalAlpha=1;
        const mix=(a,b)=>a+(b-a)*blend;
        const x=mix(localHull.x,orbitHull.x+(w/scale-1000)/2),y=mix(localHull.y,orbitHull.y+(h/scale-600)/2);
        const size=mix(localHull.size,orbitHull.size),da=orbitHull.az-localHull.az;
        const power=SceneGraphics?.available&&groundMotion.main>.02?groundMotion.main:0;
        const hull=ExpeditionVessel.render(localHull.az+Math.atan2(Math.sin(da),Math.cos(da))*blend,
          mix(localHull.el,orbitHull.el),mix(localHull.pitch,orbitHull.pitch),mix(localHull.bank,orbitHull.bank),size*scale,power,clock);
        ctx.setTransform(scale,0,0,scale,0,0);
        const topSprite=flightView===1?Math.max(0,(blend-.86)/.14):0;
        PlanetSurface.entryHalo(ctx,x,y,size,localHull.flowAngle,localHull.projectedFlow,groundMotion.plasma,clock);
        ctx.save();ctx.globalAlpha=1-topSprite;ctx.translate(x,y);ctx.rotate((orbitHull.screenRoll||0)*blend);
        const diameter=size*(power?224/120:1);
        ctx.drawImage(hull,-diameter/2,-diameter/2,diameter,diameter);ctx.restore();
        if(topSprite){ctx.globalAlpha=topSprite;Art.ship(ctx,x,y,pose.a,groundMotion.main,clock,1.15,turnSpeed,strafe,pose.pitch,pose.bank)}
        ctx.globalAlpha=1;
      }
    }else drawOrbit(player,chaseYaw,phase==='flight',w,h,scale);
    syncProbeConsole();
    const s=strength()/100;wave.clearRect(0,0,480,80);wave.strokeStyle='#8de3cf';wave.lineWidth=1.6;wave.beginPath();
    for(let x=0;x<=480;x+=2){const env=.2+.8*Math.pow(Math.sin(x*.014-clock*1.6),6);
      const y=40+s*33*env*(Math.sin(x*.18+clock*7)+.3*Math.sin(x*.39-clock*5));
      if(x===0)wave.moveTo(x,y);else wave.lineTo(x,y);
    }wave.stroke();
  }
  function resizeView(){
    if(!view.clientWidth||!view.clientHeight)return;
    const dpr=Math.min(devicePixelRatio||1,2*preferences.quality)*preferences.scale;
    const w=Math.max(1,Math.round(view.clientWidth*dpr)),h=Math.max(1,Math.round(view.clientHeight*dpr));
    if(w===view.width&&h===view.height)return;
    view.width=w;view.height=h;draw();
  }
  new ResizeObserver(resizeView).observe(view);
  function watchDensity(){
    matchMedia('(resolution: '+devicePixelRatio+'dppx)').addEventListener('change',()=>{
      resizeView();watchDensity();
    },{once:true});
  }
  watchDensity();
  const waterPanel=campaign?SloStatus.mount(BrokerDesk):null;
  let fpsStart=0,fpsFrames=0;
  let pausedFlightInput;
  function frame(now){
    if(FrontierUI.active||Epilogue.active){last=now;requestAnimationFrame(frame);return}
    if(preferences.fps&&!paused){
      if(!fpsFrames)fpsStart=now;
      fpsFrames++;
      if(now-fpsStart>=500){
        setText('frameRate',Math.round(1000*(fpsFrames-1)/(now-fpsStart))+' FPS');
        $('frameRate').hidden=false;fpsFrames=0;
      }
    }else fpsFrames=0;
    waterPanel?.update(!paused&&!BrokerDesk.active&&!RiskMenu.open&&!FirstVoyage.active&&!passageChart?.open&&!zoneGuide.active&&$('fieldLab').hidden);
    if(RiskMenu.open||FirstVoyage.active||$('voyageReceipt')){last=now;requestAnimationFrame(frame);return}
    if(passageChart?.open){
      // Refresh the frozen instruments too when changing devices inside a lesson.
      const input=PilotInput.buttons[0]+'/'+PilotInput.pad+'/'+PilotInput.revision;
      if(input!==pausedFlightInput&&onPassage()&&phase==='flight'&&passage.mode!=='map'&&passage.mode!=='lost'){
        hud();draw();
      }
      pausedFlightInput=input;last=now;
      passageChart.hints();requestAnimationFrame(frame);return;
    }
    pausedFlightInput=undefined;
    // Landing integrates its suspension and engines in 120 Hz substeps, so a
    // late display frame can still cover the elapsed approach time safely.
    const dt=Math.min(groundTrial?.timed?.25:landing()?.10:.05,(now-(last??now))/1000);last=now;
    if(zoneGuide.active){
      zoneGuide.paint(ctx,view.width,view.height,tr,dt);
      requestAnimationFrame(frame);return;
    }
    if(!paused&&ExpeditionVessel.fitting==='antenna')ExpeditionVessel.moveAntenna(antennaRaised,dt);
    if(CrewHud.opened&&!paused){CrewHud.hints();requestAnimationFrame(frame);return}
    if(groundTrial?.choosing&&!paused){
      SurfaceHud.hints();
      syncWaveAudio();requestAnimationFrame(frame);return;
    }
    const playing=!paused&&!document.hidden&&!BrokerDesk.active&&$('fieldLab').hidden;
    if(trip&&playing){
      if(journey||voyageTask()!=='done')trip.seconds+=dt;
      if(journey?.frontier){
        const news=Frontier.tick(trip);
        if(news){Frontier.tune(trip,belt);message(news);ping(925);saveVoyage()}
      }
      if(trip.seconds-lastSave>5)saveVoyage();
      if(groundTrial)voyageOrders();
    }
    if(trip&&!paused&&!$('fieldLab').hidden)voyageOrders();
    if(!paused&&BrokerDesk.talking){clock+=dt;Conversation.tick(dt);draw()}
    else if(!paused&&!BrokerDesk.active){
      if(playing)BrokerDesk.radioTick(dt);
      if(radioCaptionSeconds>0){
        radioCaptionSeconds=Math.max(0,radioCaptionSeconds-dt);
        $('radioCaption').hidden=!radioCaptionSeconds||!$('fieldLab').hidden;
      }
      if(kit?.analysis){
        const record=kit.samples.get(kit.analysis.key);
        const complete=FieldEnvironment.advanceAnalysis(kit,dt);
        if(complete&&BrokerDesk.recordAssay(record.sample))message(record.sample.origin+' 분석 완료 · 채취 좌표와 성분 기록 보관');
        if(!$('fieldLab').hidden){
          if(complete){refreshLab();if(riverRun)riverOrders()}else $('labAnalysis').value=3-kit.analysis.remaining;
        }
      }
      if($('fieldLab').hidden){advance(dt);draw();contextualGuides()}
    }
    syncWaveAudio();syncDrillSound();pumpSound();requestAnimationFrame(frame);
  }
  function openDesk(){
    if(onPassage())return;
    if(paused||onGround())return;
    clearMissileAim();
    keys.clear();releaseStick();BrokerDesk.open();
  }
  $('openDesk').onclick=openDesk;
  $('buyDrive').onclick=()=>{
    if(phase==='flight'&&!paused&&!driveIndex&&BrokerDesk.buyDrive()){driveIndex=1;hud();view.focus()}
  };
  function readRadio(id){
    if(!sound)return;
    ping(620);
    // Native speech may bypass the browser audio mixer on Windows.
    if(!navigator.webdriver&&window.speechSynthesis){
      const voice=speechSynthesis.getVoices().find(v=>v.lang.startsWith('ko'));
      if(voice){const line=new SpeechSynthesisUtterance(Markets.messages[id].text);line.voice=voice;line.lang='ko-KR';speechSynthesis.speak(line)}
    }
  }
  function showRadio(){
    for(const id of ['labRadio','shipRadio']){
      const list=$(id);list.replaceChildren();
      for(const event of [...BrokerDesk.state.radio].reverse()){
        const news=Markets.messages[event.id],row=document.createElement('p');
        row.textContent=new Date(event.time).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'})+' · '+news.from+'　“'+news.text+'”';
        if(window.speechSynthesis){
          const replay=document.createElement('button');replay.type='button';replay.textContent='다시 수신';
          replay.onclick=()=>presentRadio(event.id);row.append(' ',replay);
        }
        list.append(row);
      }
    }
  }
  function presentRadio(id){
    const news=Markets.messages[id];
    setText('radioCaption',news.from+'　“'+news.text+'”');radioCaptionSeconds=12;
    $('radioCaption').hidden=!$('fieldLab').hidden;message('우주 라디오 · '+news.from+' · '+news.text);readRadio(id);
  }
  BrokerDesk.init({message,canTrade,ending:showEnding,refit:()=>{showFitting('surveyor');message('선수 쌍수신기 개조 완료 · 외곽 교차 관측 가능')},nearRuin:id=>phase==='field'&&!paused&&nearestSite()?.relic===id,
    nearSettler:()=>phase==='field'&&!paused&&haven()&&nearestSite()?.name,
    nearResident:()=>!sloLost()&&phase==='field'&&!paused&&regionId()==='slo'&&dist(player,carrier)<3.7,dialogue:visible=>{
    view.inert=visible;$('instrumentDeck').inert=visible;$('fieldDeck').parentElement.inert=visible;
    keys.clear();releaseStick();draw();
  },paid:()=>DepartureAudio.cue('tune'),radio:id=>{
    showRadio();presentRadio(id);
  },portRoute:()=>{
    fieldRoute=false;tracking=false;message('항법 · 첫 행성 착륙지의 슬로 보급처를 표시했습니다.');hud();
  },refresh:()=>{
    if(belt&&entryScene!=='ship-modules')fitWeapon(BrokerDesk.state.shipLaser?'laser':'popgun');
    if(BrokerDesk.state.source){surveyed=true;tracking=false}
    hud();
  },resume:()=>{keys.clear();releaseStick();view.focus();hud()},fieldRoute:()=>{
    fieldRoute=true;tracking=false;message('항법 · 취수지 조사 지점을 표시했습니다.');hud();
  },plot:()=>{
    detected=true;tracking=true;
    setFlightMode('signal');
    message(phase==='flight'?'항법 · 서쪽 관측 중계기를 지정했습니다. 주황색 표지까지 직접 조종하세요.':'항법 · 서쪽 관측 중계기를 지정했습니다. 이륙 후 궤도에서 F로 신호를 추적하세요.');hud();
  }});
  document.documentElement.classList.remove('loading-cycle');
  reset();showRadio();draw();
  if(trip)addEventListener('pagehide',saveVoyage);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&!paused&&!BrokerDesk.active)pause(true)});
  function readyVoyage(){
    if(campaign&&belt.sortie)belt.sortie.rules=Contracts.flightRules(trip,journey?.route.contractLeg??trip.leg);
    if(journey){
      StationAccount.embark(trip,belt);
      if(!journey.launched){
        paused=true;keys.clear();releaseStick();saveFailed=!BrokerDesk.checkpoint();
        FirstVoyage.station(trip,false,()=>{
          StationAccount.embark(trip,belt);
          journey.launched=true;passage.ruanJob=true;last=undefined;openChart();
        });
      }else if(onPassage()){
        $('game').classList.add('passage-flight');
        if(['map','lost','earth'].includes(passage.mode)){
          $('overlay').hidden=true;passageMap();
        }
      }else if(!paused)pause(true);
      return;
    }
    if(campaign&&!passage)BrokerDesk.checkpoint();
    settleRisk();
    if(campaign&&cycle&&(!passage||fromTitle)&&!trip.seconds&&!trip.dock&&!trip.completed&&!BrokerDesk.state.samples.length){
      paused=true;keys.clear();releaseStick();
      FirstVoyage.station(trip,!!passage,()=>{
        last=undefined;
        if(passage){
          passage.ruanJob=true;
          openChart();
        }else pause(false);
      });
      syncWaveAudio();return;
    }
    openChart();
  }
  function openChart(){
    if(passage){
      $('game').classList.add('passage-flight');
      belt.sortie.encounter='inbound';
      passageMap();
    }else if((cycle||trip&&mixed()&&!trip.seconds)&&!paused)pause(true);
  }
  if(journey&&trip.returning){paused=true;dockAtOrigin()}
  else if(journey&&trip.completed){paused=true;showReceipt()}
  else if(campaign&&!trip.difficulty)RiskMenu.show(trip,0,!!passage&&!journey,()=>{
    FlightCraft.equip(belt,trip.craft);
    ExpeditionVessel.setCraft(belt.craft);
    preferences.craft=belt.craft;Origin.save();
    readyVoyage();
  },()=>location.assign('?'));
  else readyVoyage();
  if(journey?.launched){initFrontier();showEnding()}
  if(titleContext&&preferences.sound)toggleSound();
  if(hybridDemo&&mixed()&&!trip.seconds&&(refitQuery.get('fit')==='max'||belt.sortie.duel)){
    const id=refitQuery.get('hull');
    if(FlightCraft.ids.includes(id))selectCraft(id);
    if(refitQuery.get('fit')==='max')configureFit(true);
    if(showroom.hidden)$('inspectCraft').click();
  }
  requestAnimationFrame(frame);
})();
