(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const view=$('view'),ctx=view.getContext('2d'),wave=$('wave').getContext('2d');
  const TAU=2*Math.PI,keys=new Set(),approach={x:7200,y:0},beacon={x:3100,y:-950};
  const detectionRange=OrbitNav.units(3600),identifyRange=OrbitNav.units(550),surveyRange=OrbitNav.units(170);
  const merchant={id:'merchant',x:-18,y:9,label:'슬로 보급처 상인',action:'E · 상인에게 말 걸기'};
  const sites=[merchant,
    {id:'wreck',x:36,y:-6,label:'탐사선 잔해',action:'E · 관측 기록과 집속 발사기 회수'},
    {id:'ore',x:51,y:14,label:'광맥',action:'기본 도구로 채굴'},
    {id:'stone',x:24,y:8,label:'광물 조각',action:'광물 조각 줍기'},
    {id:'water',x:151,y:20+5*Math.sin(151*.065)+2*Math.cos(151*.14),label:'동쪽 하천',action:'E · 현재 물길 측량'}
  ];
  const home={x:0,y:0},dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,(a.z||0)-(b.z||0));
  let player,phase,clock,timer,items,paused,sound=false,audio,last,near,burn;
  let detected,tracking,surveyed,fieldRoute;
  const evidenceReady=()=>items.has('wreck')&&items.has('water');
  const seekingMerchant=()=>!fieldRoute&&BrokerDesk.hasStock;
  const fieldGoal=()=>entryScene==='environment'?{...home,label:'선내 시료실'}:seekingMerchant()?merchant:sites.find(s=>['wreck','water'].includes(s.id)&&!items.has(s.id))||{...home,label:'우주선'};
  const canTrade=()=>phase==='field'&&!paused&&dist(player,merchant)<3.7;
  const firstSurvey=()=>phase==='flight'&&!fieldRoute&&!tracking&&!BrokerDesk.routeReady&&entryScene!=='landing'?RouteSurvey.sites[BrokerDesk.state.samples.length]:null;
  function orbitGoal(){
    const site=firstSurvey();
    if(site)return {point:site,label:site.label,edge:0,reach:RouteSurvey.reach,color:'#ffcb82'};
    if(tracking)return {point:beacon,label:'중계기',edge:0,reach:surveyRange,color:'#ffbd8e'};
    return {point:approach,label:seekingMerchant()?'슬로 보급처 · 대기권':'대기권',edge:entryRadius,reach:entryRadius,color:'#a6e6d8'};
  }
  const drives=[{name:'MK. I',accel:160,limit:200},{name:'MK. II',accel:240,limit:300}];
  const driveCost=6;
  let belt,driveIndex,turnSpeed,beltNotice;
  let burstTime,recharge,lookX,lookY;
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
  if(entryScene==='landing'||entryScene==='takeoff')flightView=3;
  const landing=()=>phase==='landing';
  let overview=false,mapRefresh=0;
  let mapOpen=true;
  try{mapOpen=localStorage.getItem('fieldMinimapOpen')!=='0'}catch{}
  const mainChart='origin-orbit.slo.surface-chart.v1';
  let chartKey=mainChart;
  let exploredGround=new SurfaceChart(PlanetSurface.fieldLabelRange),chartDirty=false,lastChartSave=0;
  try{exploredGround.restore(JSON.parse(sessionStorage.getItem(chartKey)))}catch{}
  function recordGround(point){
    if(exploredGround.visit(point))chartDirty=true;
  }
  function saveChart(){
    if(!chartDirty)return;
    lastChartSave=performance.now();
    try{sessionStorage.setItem(chartKey,JSON.stringify([...exploredGround.rows]));chartDirty=false}catch{}
  }
  addEventListener('pagehide',saveChart);
  function switchChart(key){
    if(key===chartKey)return;
    saveChart();chartKey=key;exploredGround=new SurfaceChart(PlanetSurface.fieldLabelRange);chartDirty=false;
    try{exploredGround.restore(JSON.parse(sessionStorage.getItem(key)))}catch{}
  }
  const nearby=site=>dist(player,site)<=PlanetSurface.fieldLabelRange;
  function showSuitDetails(value){
    $('suitDetails').hidden=!value;
    $('suitToggle').setAttribute('aria-expanded',String(value));
  }
  $('suitToggle').onclick=()=>showSuitDetails($('suitDetails').hidden);
  const compactDeck=matchMedia('(max-width: 1050px), (max-height: 580px), (orientation: portrait)');
  let flightDeckChoice=null,fieldDeckOpen=false,deckGround=null;
  function syncDeck(){
    const ground=onGround(),open=ground?fieldDeckOpen:(flightDeckChoice??!compactDeck.matches);
    deckGround=ground;
    $('helm').classList.toggle('deck-open',open);
    $('instrumentDeck').hidden=!open;
    $('fieldDeck').setAttribute('aria-expanded',String(open));
    setText('fieldDeck',ground?'현장 단말':'선내 계기');
  }
  compactDeck.addEventListener('change',syncDeck);
  $('fieldDeck').onclick=()=>{
    const open=$('instrumentDeck').hidden;
    if(onGround())fieldDeckOpen=open;else flightDeckChoice=open;
    syncDeck();
  };
  function setDial(id,level,value){
    const dial=$(id+'Dial');
    if(dial.dataset.reading===value)return;
    dial.dataset.reading=value;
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
    const name=kit?.region.name||PlanetSurface.name;
    $('mapPlanet').textContent=name+' 행성';
    $('mapToggle').title=name+' 행성 지도 '+(mapOpen?'접기':'열기')+' · M';
    $('mapToggle').setAttribute('aria-label',$('mapToggle').title);
    $('mapFoldIcon').textContent=mapOpen?'▴':'▾';
  }
  function toggleMap(){
    if(!onGround()||paused||BrokerDesk.active)return;
    mapOpen=!mapOpen;
    try{localStorage.setItem('fieldMinimapOpen',mapOpen?'1':'0')}catch{}
    setOverview(false);syncMap();hud();view.focus();
  }
  $('mapToggle').onclick=toggleMap;
  $('mapZoom').onclick=()=>{setOverview(!overview);hud();view.focus()};
  function drawFieldMap(goal){
    const w=mapCanvas.width,h=mapCanvas.height;
    const bounds=exploredGround.bounds;
    const cx=overview?(bounds.left+bounds.right)/2:player.x,cy=overview?(bounds.top+bounds.bottom)/2:player.y;
    const scale=overview?Math.min(w/(bounds.right-bounds.left+18),h/(bounds.bottom-bounds.top+18)):w/85;
    const sx=x=>w/2+(x-cx)*scale,sy=y=>h/2+(y-cy)*scale;
    const ctx=mapCtx;
    // Clip the entire geographical layer, including marker outlines, to explored ground.
    ctx.fillStyle='#0b131a';ctx.fillRect(0,0,w,h);
    ctx.save();ctx.beginPath();
    for(const [y,spans] of exploredGround.rows){
      if(sy(y+1)<0||sy(y)>h)continue;
      for(const [left,right] of spans){
        if(sx(right)>0&&sx(left)<w)ctx.rect(sx(left),sy(y),(right-left)*scale,scale);
      }
    }
    ctx.clip();ctx.fillStyle='#284347';ctx.fillRect(0,0,w,h);
    const step=10**Math.ceil(Math.log10(32/scale));
    ctx.strokeStyle='#3b585b';ctx.lineWidth=1;ctx.beginPath();
    for(let x=Math.floor((cx-w/2/scale)/step)*step;sx(x)<w;x+=step){ctx.moveTo(sx(x),0);ctx.lineTo(sx(x),h)}
    for(let y=Math.floor((cy-h/2/scale)/step)*step;sy(y)<h;y+=step){ctx.moveTo(0,sy(y));ctx.lineTo(w,sy(y))}
    ctx.stroke();ctx.beginPath();ctx.strokeStyle='#72b9c1';ctx.lineWidth=Math.max(2,3*scale);
    for(let px=0;px<=w;px+=2){
      const py=sy(PlanetSurface.creek(cx+(px-w/2)/scale));
      if(!px)ctx.moveTo(px,py);else ctx.lineTo(px,py);
    }
    ctx.stroke();
    ctx.fillStyle='#e7edf1';ctx.fillRect(sx(home.x)-6,sy(home.y)-6,12,12);
    if(goal){
      ctx.save();ctx.translate(sx(goal.x),sy(goal.y));ctx.rotate(Math.PI/4);
      ctx.strokeStyle='#ffbc75';ctx.lineWidth=3;ctx.strokeRect(-7,-7,14,14);ctx.restore();
    }
    ctx.restore();
    ctx.save();ctx.translate(sx(player.x),sy(player.y));ctx.rotate(groundMotion.yaw);
    ctx.beginPath();ctx.moveTo(11,0);ctx.lineTo(-7,-7);ctx.lineTo(-4,0);ctx.lineTo(-7,7);ctx.closePath();
    ctx.fillStyle='#91ffdc';ctx.fill();ctx.strokeStyle='#163833';ctx.lineWidth=2;ctx.stroke();ctx.restore();
    ctx.font='bold 19px monospace';ctx.fillStyle='#d4e7e4';ctx.fillText('N ↑',9,21);
  }
  let stick=null;
  function releaseStick(){
    stick=null;
    if(!keys.has('f')){FieldKit.releaseDrill(kit);syncDrillSound()}
    pumpSound();
  }
  view.addEventListener('wheel',e=>{
    if(paused||phase!=='field'||groundMotion.first)return;
    e.preventDefault();
    const step=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?view.clientHeight:1);
    groundMotion.followDistance=Math.max(1.35,Math.min(6,(groundMotion.followDistance??4.25)*Math.exp(step*.0014)));
  },{passive:false});
  view.addEventListener('pointerdown',e=>{
    if(e.button!==0||paused||stick)return;
    view.setPointerCapture(e.pointerId);view.focus();
    stick={id:e.pointerId,x:e.clientX,y:e.clientY,downX:e.clientX,downY:e.clientY,moved:false,yaw:0,pitch:0};
    if(phase==='field'&&kit){
      const b=view.getBoundingClientRect(),picked=FieldKit.pick(kit,(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height);
      if(picked?.kind==='ore'){stick.vein=picked;stick.held=0}
      if(picked?.kind==='water'||picked?.kind==='gas'){
        FieldKit.select(kit,3);stick.source=picked;
      }
    }
  });
  view.addEventListener('pointermove',e=>{
    if(!stick||stick.id!==e.pointerId)return;
    if(onGround()){
      if(!stick.moved&&Math.hypot(e.clientX-stick.downX,e.clientY-stick.downY)>5){
        stick.moved=true;
        if(stick.drilling&&!keys.has('f')){FieldKit.releaseDrill(kit);syncDrillSound()}
      }
      PlanetSurface.look(groundMotion,(e.clientX-stick.x)*.005,(e.clientY-stick.y)*.004);
      stick.x=e.clientX;stick.y=e.clientY;return;
    }
    const travel=Math.min(75,view.clientWidth*.16);
    const axis=d=>Math.sign(d)*Math.min(1,Math.max(0,(Math.abs(d)-4)/(travel-4)));
    stick.yaw=axis(e.clientX-stick.x);stick.pitch=axis(stick.y-e.clientY);
  });
  view.addEventListener('pointerup',e=>{
    if(phase!=='field'||paused||!kit||!stick||stick.id!==e.pointerId||stick.moved||stick.drilling||stick.source)return;
    const b=view.getBoundingClientRect(),x=(e.clientX-b.left)/b.width,y=(e.clientY-b.top)/b.height;
    useTool(FieldKit.pick(kit,x,y),kit.clickRay?.(x,y));
    if(kit.fx?.vein&&kit.fx.runTime===0){kit.fx.tap=true;syncDrillSound()}
  });
  view.addEventListener('lostpointercapture',()=>{
    if(kit?.fx?.tap&&!stick?.drilling){stick=null;return}
    releaseStick();
  });
  const viewButtons=Array.from(document.querySelectorAll('[data-view]'));
  function chooseView(n){
    if(onGround()||landing())return;
    flightView=n;chaseYaw=player.a;
    for(const b of viewButtons)b.setAttribute('aria-pressed',String(Number(b.dataset.view)===n));
    if(!paused)view.focus();
    draw();
  }
  for(const b of viewButtons)b.onclick=()=>chooseView(Number(b.dataset.view));
  function boost(){
    if(paused||onGround()||landing()||recharge>0||burstTime>0||!player.hull)return;
    const kick=drives[driveIndex].limit*1.2;
    player.vx+=Math.cos(player.a)*Math.cos(player.pitch)*kick;player.vy+=Math.sin(player.a)*Math.cos(player.pitch)*kick;
    player.vz+=Math.sin(player.pitch)*kick;
    burstTime=1.45;recharge=5.45;effect('boost');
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
      envelope.gain.exponentialRampToValueAtTime(.0001,at+length);envelope.connect(audio.destination);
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
    if(weapon==='auger'){
      layer('noise',2200,280,.29,.42);layer('sine',138,42,.32,.35,.012);
      for(let i=0;i<4;i++)layer('noise',2600+i*340,600,.07,.14-i*.019,.08+i*.061);
    }else if(kind==='swing'){
      layer('noise',780,3000,.105,.21);layer('noise',2400,520,.12,.15,.047);
      if(enhanced)layer('sine',112,285,.16,.11);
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
  function effect(kind,weapon,enhanced=false){
    if(!sound||!audio)return;
    if(weapon==='baton'||weapon==='launcher'||weapon==='auger'){weaponSound(kind,weapon,enhanced);return}
    const tones={pulse:[1000,145,.15],hit:[620,118,.12],break:[185,30,.35],impact:[90,30,.25],touchdown:[85,32,.17],collect:[640,980,.09],boost:[52,176,.95],drill:[170,66,.16],swing:[230,49,.18]};
    const [from,to,duration]=tones[kind],now=audio.currentTime;
    const osc=audio.createOscillator(),gain=audio.createGain();
    osc.type=kind==='pulse'?'sawtooth':kind==='collect'?'sine':'triangle';osc.frequency.setValueAtTime(from,now);osc.frequency.exponentialRampToValueAtTime(to,now+duration);
    gain.gain.setValueAtTime(.07,now);gain.gain.exponentialRampToValueAtTime(.001,now+duration);
    osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(now+duration);
    if(kind==='break'||kind==='hit'||kind==='boost'){
      const buffer=audio.createBuffer(1,Math.ceil(duration*audio.sampleRate),audio.sampleRate);
      const data=buffer.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(1-i/data.length)**3;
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
    osc.connect(amp);amp.connect(audio.destination);amp.gain.setValueAtTime(.055,audio.currentTime);
    amp.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.22);osc.start();osc.stop(audio.currentTime+.22);
  }
  let engineVoice=null;
  let pumpVoice=null;
  const pumpSounds={};
  function pumpSound(){
    const mode=phase==='field'&&kit?.flow&&sound&&audio&&!paused&&!BrokerDesk.active&&
      (keys.has('f')||stick?.source&&!stick.moved)?kit.module:null;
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
    source.buffer=pumpSounds[mode];source.loop=true;source.connect(gain);gain.connect(audio.destination);
    gain.gain.setValueAtTime(.001,t);gain.gain.setTargetAtTime(.38,t,.052);
    source.onended=()=>{source.disconnect();gain.disconnect()};source.start(t);
    pumpVoice={source,gain,mode};
  }
  let drillVoice=null,drillBuffer=null;
  function syncDrillSound(){
    const fx=kit?.fx;
    const cutting=audio&&sound&&!paused&&!BrokerDesk.active&&phase==='field'&&
      fx?.vein&&!fx.broken&&!fx.released&&(keys.has('f')||(stick?.drilling&&!stick.moved)||fx.tap&&fx.runTime<.09);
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
    source.connect(volume);volume.connect(audio.destination);
    source.onended=()=>{source.disconnect();volume.disconnect()};
    source.start(now);drillVoice={source,volume};
  }
  function engineSound(){
    if(!sound||paused||BrokerDesk.active||!landing()||!audio){
      if(engineVoice){engineVoice.osc.stop();engineVoice.osc.disconnect();engineVoice.gain.disconnect();engineVoice=null}
      return;
    }
    const load=Math.max(groundMotion.lift/11.4,groundMotion.main);
    if(!engineVoice){
      const osc=audio.createOscillator(),gain=audio.createGain();osc.type='triangle';gain.gain.value=0;
      osc.connect(gain);gain.connect(audio.destination);osc.start();engineVoice={osc,gain};
    }
    engineVoice.osc.frequency.setTargetAtTime(37+load*68,audio.currentTime,.12);
    engineVoice.gain.gain.setTargetAtTime(load*.075,audio.currentTime,.12);
  }
  function reset(){
    setLabVisible(false);delete $('helm').dataset.climate;
    switchChart(entryScene==='environment'?'origin-orbit.lab.neve.chart':mainChart);
    phase='flight';clock=timer=shipSeconds=0;player={x:0,y:0,z:0,a:0,pitch:0,bank:0,vx:0,vy:0,vz:0,hull:100};items=new Set();
    for(const id of ['wreck','water'])if(BrokerDesk.state[id]||BrokerDesk.state.field)items.add(id);
    pitchRate=engine=0;levelAssist=false;groundMotion=PlanetSurface.start();kit=null;parkedPhase='field';corridor={nx:-1,ny:0,nz:0,heading:Math.PI,bank:0,pitch:0,offsetX:0,offsetY:0};Object.assign(home,{x:0,y:0,pose:null});
    releaseStick();orbitPitchLatch=false;
    detected=tracking=surveyed=fieldRoute=false;
    belt=new DebrisField();driveIndex=BrokerDesk.state.drive?1:0;turnSpeed=beltNotice=0;
    burstTime=recharge=lookX=lookY=boostGlow=strafe=chaseYaw=0;
    paused=false;near=null;burn=false;keys.clear();$('logs').replaceChildren();
    $('overlay').hidden=true;$('pause').textContent='Ⅱ 일시정지';message('항해 일지 · 슬로 보급처 위치를 지도에 표시했습니다.');
    if(entryScene==='landing'){
      phase='flight';Object.assign(player,{x:approach.x-305,y:-103,vx:81,vy:-129,a:Math.atan2(-129,81)});chaseYaw=player.a;
      message('AI · 착륙 접근 항로입니다. 행성 쪽으로 추진하면 대기권에 진입합니다.');
    }
    else if(entryScene==='surface'||entryScene==='collector'||entryScene==='environment'){
      if(entryScene==='environment')Object.assign(home,{x:20,y:13});
      enterField();
      if(entryScene==='collector'||entryScene==='environment'){
        Object.assign(player,{x:19,y:PlanetSurface.creek(19)-2.6});
        groundMotion.yaw=groundMotion.facing=Math.atan2(FieldKit.vent.y-player.y,FieldKit.vent.x-player.x);groundMotion.tilt=.23;
        FieldKit.select(kit,3);recordGround(player);
        if(entryScene==='environment'){
          kit.targets=[];kit.region=FieldEnvironment.regions.neve;openLab();
        }
      }
    }
    else if(entryScene==='takeoff'){phase='landing';player.x=player.y=0;Lander.plant(groundMotion,player,PlanetSurface.height);message('AI · 착륙 다리 네 곳 접지. R을 눌러 이륙하세요.')}
    else if(!entryScene||entryScene==='broker'){
      if(BrokerDesk.state.sold){phase='landing';Lander.plant(groundMotion,player,PlanetSurface.height)}
      else{
        player.y=85;
        if(BrokerDesk.state.samples.length){
          const lastSite=RouteSurvey.sites[BrokerDesk.state.samples.length-1];
          player.x=lastSite.x;player.y=lastSite.y;
        }
        message(BrokerDesk.routeReady?'선내에 파편대 기록이 있습니다. 슬로 보급처로 향하세요.':'항로 조사 · 파편대 입구와 바깥길에서 화물선이 만날 잔해를 측정하세요.');
      }
    }
    surveyed=!!BrokerDesk.state.source;
    for(const b of viewButtons)b.setAttribute('aria-pressed',String(Number(b.dataset.view)===flightView));
    hud();
  }
  function enterAtmosphere(){
    const r=Math.max(1,dist(player,approach));
    const nx=(player.x-approach.x)/r,ny=(player.y-approach.y)/r,nz=player.z/r;
    const radial=player.vx*nx+player.vy*ny+player.vz*nz;
    corridor={nx,ny,nz,heading:player.a,bank:player.bank,pitch:player.pitch,offsetX:0,offsetY:0};
    const localRate=OrbitNav.velocity(1)*1000/Lander.timeScale(Lander.stationTop);
    const basis=tangentBasis(),tangent=basis.map(v=>(v[0]*player.vx+v[1]*player.vy+v[2]*player.vz)*localRate);
    groundMotion=PlanetSurface.start();
    const course=Math.atan2(tangent[1],tangent[0]);
    Object.assign(groundMotion,{alt:Lander.stationTop,worldZ:Lander.stationTop-1.55,
      landingSpeed:Math.max(-28,radial*localRate),gear:0,gearTarget:0,inbound:true,
      vx:tangent[0],vy:tangent[1],heading:course,bank:player.bank*.28,
      trim:-.12,pitch:-.12,target:{x:home.x,y:home.y}});
    Object.assign(player,{x:Math.max(-40,Math.min(78,home.x-18*Math.cos(course))),y:Math.max(-36,Math.min(39,home.y-18*Math.sin(course))),z:0});
    phase='landing';tracking=false;burstTime=0;
    message('AI · 진입 속도 확인. 지도에서 착륙점을 고르세요. W/S는 기수, A/D는 선회, Space는 주엔진, X는 감속입니다.');
  }
  function tangentBasis(){
    const {nx,ny,nz}=corridor,h=Math.hypot(nx,ny);
    const east=h>.0001?[-ny/h,nx/h,0]:[1,0,0];
    return [east,[ny*east[2]-nz*east[1],nz*east[0]-nx*east[2],nx*east[1]-ny*east[0]]];
  }
  function orbitalPose(){
    const g=groundMotion,d=OrbitNav.units(OrbitNav.radiusKm+Lander.altitude(g.alt)/1000);
    const rate=Lander.timeScale(g.alt)/(1000*OrbitNav.velocity(1));
    const [east,north]=tangentBasis(),normal=[corridor.nx,corridor.ny,corridor.nz];
    const vec=(radial,x,y)=>normal.map((n,i)=>n*radial+east[i]*x+north[i]*y);
    const [x,y,z]=vec(d,corridor.offsetX,corridor.offsetY);
    const [vx,vy,vz]=vec(g.landingSpeed*rate,g.vx*rate,g.vy*rate);
    const aim=vec(Math.sin(g.pitch),Math.cos(g.pitch)*Math.cos(g.heading),Math.cos(g.pitch)*Math.sin(g.heading));
    const blend=g.inbound?Math.max(0,Math.min(1,1-(Lander.stationTop-g.alt)/50)):0;
    const heading=Math.atan2(aim[1],aim[0]),delta=corridor.heading-heading;
    return {...player,x:approach.x+x,y:approach.y+y,z,vx,vy,vz,
      a:heading+Math.atan2(Math.sin(delta),Math.cos(delta))*blend,pitch:Math.asin(Math.max(-1,Math.min(1,aim[2])))*(1-blend)+corridor.pitch*blend,bank:g.bank};
  }
  function enterField(){
    setOverview(false);syncMap();showSuitDetails(false);fieldDeckOpen=false;
    if(landing()){home.x=player.x;home.y=player.y;home.pose=groundMotion}
    phase=parkedPhase;syncDeck();groundMotion=PlanetSurface.start();groundMotion.yaw=-.65;groundMotion.facing=-.65;
    Object.assign(player,PlanetSurface.exitPoint(home),{z:0,vx:0,vy:0,vz:0,pitch:0,bank:0});
    recordGround(home);
    recordGround(player);
    const goal=fieldGoal();groundMotion.facing=groundMotion.yaw=Math.atan2(goal.y-player.y,goal.x-player.x);keys.clear();releaseStick();
    if(!kit){
      kit=FieldKit.start(player,sites.find(s=>s.id==='ore'),home,groundMotion.yaw);
      kit.coil=BrokerDesk.state.coil;
      kit.hasHeavy=kit.heavySelected=items.has('wreck');
    }
    message('하선 완료 · 현장 단말에서 의뢰를 확인할 수 있습니다.');
  }
  function canBoard(){return onGround()&&phase!=='research'&&dist(player,home)<8.8}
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
  function refreshLab(){
    const region=FieldEnvironment.regions[$('labSite').value],limit=FieldEnvironment.limits(kit.mods);
    const {materials,processes}=FieldEnvironment;
    setText('labEnvironment','지표 '+region.temperature+' K · 외압 '+region.pressure+' kPa · 대기 '+materials[region.ambient].formula);
    setText('labLimits','우주복 허용 범위 '+limit.min+'–'+limit.max+' K · 최대 외압 '+limit.pressure+' kPa');
    const risks=FieldEnvironment.hazards(region,kit.mods);
    setText('labRisk',risks.length?'경고 · '+risks.join(' / ')+' · 노출 6초 후 체력 손실':'우주복 환경 적합');
    const cargo=Object.keys(materials).filter(id=>kit.stores[id]>0).map(id=>sampleQuantity(id,kit.stores[id]));
    setText('labStock',cargo.join('　·　')||'보관 중인 시료 없음');
    const products=processes.filter(r=>kit.stores[r.output]>0).map(r=>r.product+' ×'+kit.stores[r.output]);
    setText('labResults',products.join('　·　'));
    for(const [i,button] of Array.from($('labProcesses').children).entries())button.disabled=!FieldEnvironment.available(kit.stores,processes[i]);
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
    $('labSite').disabled=entryScene!=='environment';
    for(const [id,input] of Object.entries(modInputs))input.checked=kit.mods[id];
    setLabVisible(true);refreshLab();$('labDepart').focus();
  }
  $('labSite').onchange=refreshLab;
  for(const [id,input] of Object.entries(modInputs))input.onchange=()=>{kit.mods[id]=input.checked;refreshLab()};
  $('labOpen').onclick=openLab;
  $('labDepart').onclick=()=>{
    const site=$('labSite').value;kit.region=FieldEnvironment.regions[site];
    if(entryScene==='environment'){
      switchChart('origin-orbit.lab.'+site+'.chart');Object.assign(player,{x:19,y:PlanetSurface.creek(19)-2.6});
      groundMotion=PlanetSurface.start();groundMotion.yaw=groundMotion.facing=Math.atan2(FieldKit.vent.y-player.y,FieldKit.vent.x-player.x);
      groundMotion.tilt=.23;mapRefresh=0;recordGround(home);recordGround(player);FieldKit.select(kit,3);
    }
    $('helm').dataset.climate=site;setLabVisible(false);syncMap();hud();view.focus();
  };
  function board(){
    if(paused||!canBoard())return;
    if(entryScene==='environment'){openLab();return}
    saveChart();
    parkedPhase=phase;phase='landing';groundMotion=home.pose||PlanetSurface.start();
    Object.assign(player,{x:home.x,y:home.y,z:0,vx:0,vy:0,vz:0});keys.clear();releaseStick();
    if(!home.pose)Lander.plant(groundMotion,player,PlanetSurface.height);
    groundMotion.damage=0;groundMotion.departed=false;
    FieldKit.serviceSuit(kit);
    message('탑승 완료 · 치료, 산소 보충 및 우주복 정비 완료. R로 이륙하세요.');hud();view.focus();
  }
  function recoverCrew(){
    Object.assign(player,{x:home.x,y:home.y});
    for(const target of kit.targets){target.alert=false;target.charge=0}
    near=null;board();message('비상 회수 · 선내 의료 장치에서 회복했습니다.');
  }
  $('board').onclick=board;
  function joinOrbit(){
    Object.assign(player,orbitalPose());phase='flight';tracking=false;burn=0;keys.delete(' ');
    orbitPitchLatch=keys.has('r')||keys.has('v');
    engine=pitchRate=turnSpeed=strafe=boostGlow=burstTime=0;levelAssist=false;chaseYaw=player.a;
    message('AI · 대기권 이탈. 궤도 항법으로 전환합니다. W로 추진하고 행성 쪽으로 선회하면 다시 진입합니다.');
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
  for(const b of toolsUI)b.onclick=()=>equip(Number(b.dataset.tool));
  $('useTool').onpointerdown=e=>{if(paused||phase!=='field')return;e.currentTarget.setPointerCapture(e.pointerId);keys.add('f');useTool()};
  function releaseToolKey(){
    keys.delete('f');
    if(!stick?.drilling||stick.moved){FieldKit.releaseDrill(kit);syncDrillSound()}
    pumpSound();
  }
  $('useTool').onlostpointercapture=releaseToolKey;
  $('collectorGauge').onpointerdown=e=>{
    if(paused||phase!=='field'||kit.tool!==3)return;
    e.currentTarget.setPointerCapture(e.pointerId);keys.add('f');
  };
  $('collectorGauge').onlostpointercapture=releaseToolKey;
  $('useTool').onclick=e=>{if(!e.detail)useTool()};
  $('refill').onclick=()=>{if(!paused&&phase==='field'){FieldKit.refill(kit);hud();view.focus()}};
  $('upgradeBaton').onclick=()=>{
    if(paused||phase!=='field'||!FieldKit.upgradeBaton(kit))return;
    BrokerDesk.recordCoil();message(kit.notice);ping();hud();view.focus();
  };
  $('swapLauncher').onclick=()=>{
    if(paused||phase!=='field'||!kit.hasHeavy||kit.cooldown>0)return;
    kit.heavySelected=!kit.heavySelected;equip(1);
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
    if(BrokerDesk.state.field&&onGround())return 94;
    if(onGround())return 88;
    if(landing())return Math.round(88+6*Math.min(1,groundMotion.alt/Lander.stationTop));
    const remaining=tracking?dist(player,beacon)/detectionRange:dist(player,approach)/7200;
    return Math.round(98-90*Math.min(1,remaining));
  }
  const distanceText=d=>d>=1000?(d/1000).toFixed(1)+' km':Math.round(d)+' m';
  function toggleTracking(){
    if(paused||phase!=='flight'||!detected||surveyed)return;
    tracking=!tracking;ping(620);hud();
  }
  function setText(id,value){if($(id).textContent!==value)$(id).textContent=value}
  function verticalSpeedText(){
    const speed=Math.abs(groundMotion.landingSpeed)*Lander.metresPerUnit(groundMotion.alt)/Lander.timeScale(groundMotion.alt);
    return (speed<100?speed.toFixed(1):Math.round(speed))+' m/s';
  }
  function hud(){
    const ground=onGround(),field=phase==='field',all=evidenceReady();
    const surface=ground||landing();
    $('orbitNav').hidden=surface;
    if(!surface){
      const goal=orbitGoal(),route=OrbitNav.leg(player,goal.point,goal.edge);
      const intercept=OrbitNav.leg(player,goal.point,goal.reach);
      setText('orbitNav',goal.label+'  '+OrbitNav.distance(route.km)+'\n'+
        '접근 예상  '+(intercept.eta===null?'—':OrbitNav.duration(intercept.eta))+'  ·  선내 경과 '+OrbitNav.duration(shipSeconds));
    }
    $('openDesk').disabled=ground||paused;
    setText('openDesk','선내 기록 · '+BrokerDesk.credits()+' Cr');
    $('buyDrive').disabled=paused||phase!=='flight'||driveIndex>0||BrokerDesk.credits()<100;
    $('equipment').hidden=!field;$('fieldFeedback').hidden=!field;
    $('labOpen').hidden=!field||!canBoard();
    $('collectorGauge').hidden=!field||kit.tool!==3;
    $('surveyHUD').hidden=!ground;$('signalPanel').hidden=ground;
    $('suitHud').hidden=$('fieldMap').hidden=!ground;
    view.parentElement.classList.toggle('field-view',ground);
    $('helm').classList.toggle('on-foot',ground);
    if(deckGround!==ground)syncDeck();
    if(ground){
      const goal=fieldGoal(),dx=goal.x-player.x,dy=goal.y-player.y;
      recordGround(player);
      if(chartDirty&&performance.now()-lastChartSave>1000)saveChart();
      $('surveyHUD').hidden=!overview||!nearby(goal);
      for(const [id,value] of [['hp',kit.health],['shield',kit.shield],['stamina',kit.stamina],['air',100*kit.air/FieldKit.airCapacity]]){
        const amount=Math.ceil(value);
        setDial(id,amount/100,amount+'%');
        setText(id+'Value',amount+'%');
      }
      const seconds=Math.ceil(kit.air/kit.airRate);
      setText('airTime',Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'));
      setText('suitPressure',kit.pressure.toFixed(1)+' kPa');
      setDial('pressure',kit.pressure/30,$('suitPressure').textContent);
      const risks=FieldEnvironment.hazards(kit.region,kit.mods);
      const warning=kit.air<=0?'산소 고갈':kit.pressure<18?'내압 위험':risks.length?risks.join(' · ')+' · '+(kit.exposure>6?'체력 감소':'노출 '+Math.floor(kit.exposure)+'초'):kit.leaking?'기밀 손상':kit.air<60?'산소 부족':kit.health<25?'체력 위험':kit.winded?'기력 회복 중':'';
      setText('suitWarning',warning);$('suitWarning').hidden=!warning;
      if(mapOpen&&clock>=mapRefresh){drawFieldMap(goal.id&&exploredGround.contains(goal)?goal:null);mapRefresh=clock+.1}
      setText('routeSite',goal.label+'　'+Math.round(Math.hypot(dx,dy))+' m');
      $('routeArrow').style.transform='rotate('+(Math.atan2(dy,dx)-groundMotion.yaw)+'rad)';
      setText('fieldTask',entryScene==='environment'?'채집 후 선내 시료실로':seekingMerchant()?'상인에게 기록 제시':'급수선의 새 취수지');
      $('surveyEvidence').hidden=$('fieldProof').hidden=entryScene==='environment'||seekingMerchant();
      setText('fieldContract',entryScene==='environment'?'환경 탐사':seekingMerchant()?'슬로 보급처':BrokerDesk.state.fieldSold?'판매 완료':'현장 조사');
      for(const id of ['wreck','water'])$('proof'+id).classList.toggle('logged',items.has(id));
      setText('fieldProof',(Number(items.has('wreck'))+Number(items.has('water')))+'/2');
    }
    if(field){
      for(const b of toolsUI)b.setAttribute('aria-pressed',String(Number(b.dataset.tool)===kit.tool));
      setText('suitStatus','보호막 '+kit.shield+'%');setText('supply','전지 '+kit.ammo+'발  ·  전도성 광석 '+kit.ore+'개');
      setText('collectorStores',(kit.liquidId?sampleQuantity(kit.liquidId,kit.liquidLitres):'액체통 비어 있음')+'　·　'+(kit.gasId?sampleQuantity(kit.gasId,kit.gasFill*100):'압축통 비어 있음'));
      if(kit.tool===3){
        const water=kit.module==='water',fill=water?kit.liquidLitres/4:kit.gasFill;
        const gauge=$('collectorGauge');gauge.dataset.module=kit.module;
        gauge.style.setProperty('--fill',(fill*100).toFixed(1)+'%');
        gauge.style.setProperty('--needle',(-110+fill*220+(kit.flow&&!water?Math.sin(kit.pumpTime*28)*2:0)).toFixed(1)+'deg');
        const ambient=kit.intake?.ambient,id=water?kit.region.liquid:ambient?kit.region.ambient:kit.region.vent;
        const material=FieldEnvironment.materials[id],sampleK=water?kit.region.liquidK:ambient?kit.region.temperature:kit.region.ventK;
        setText('collectorModule',kit.intake?material.name:water?'액체 호스':'기체 포집 헤드');
        setText('collectorSample',kit.intake?material.formula+' · '+material.phase+' · '+sampleK+' K · '+(ambient?'대기 흡입':material.use):'');
        setText('collectorValue',water?kit.liquidLitres.toFixed(1)+' / 4 L':Math.floor(fill*100)+'%');
        setText('collectorHint',kit.block||(!kit.intake?'채집 가능한 지점으로 접근':fill>=1?'용기 가득 참':kit.flow?(water?material.name+' 유입 중':'기체 압축 중'):'F 또는 여기 길게 누르기'));
      }
      $('refill').disabled=!kit.ore||paused;
      $('upgradeBaton').hidden=!!kit.coil;
      $('upgradeBaton').disabled=paused||kit.cooldown>0||kit.ore<FieldKit.upgradeCost;
      $('swapLauncher').hidden=!kit.hasHeavy;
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
    $('afterburner').hidden=surface;$('hullStatus').hidden=ground;$('cameraMode').hidden=!surface;
    setText('cameraMode',landing()?(groundMotion.dynamic?'동적 착륙 시점':'고정 후방 시점'):(groundMotion.first?'1인칭 · V 전환':'3인칭 · V 전환'));
    setText('groundKeys',landing()?'드래그로 피치·선회 · R/V 수직 추력 · Space 주엔진 · X 감속 / 수평':'1~4 장비 교체 · 4 채집기 · 대상 또는 F 길게 · 드래그 / 방향키 시선 · 휠 확대 · Shift 달리기 · Space 점프 · V 시점 · I 우주복 진단 · M 지도');
    if(surface){
      const poi=landing()?[{...groundMotion.target,label:'선택 착륙점'}]:[...sites.filter(s=>s.id!=='ore'),...kit.targets.filter(t=>t.kind==='ore'),{...home,label:'탐사선'}];
      const dirs=['앞','오른쪽 앞','오른쪽','오른쪽 뒤','뒤','왼쪽 뒤','왼쪽','왼쪽 앞'];
      const visible=landing()?poi:poi.filter(nearby);
      $('surfaceGuide').hidden=!visible.length;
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
      const unsafe=PlanetSurface.unsafeLanding(goal.x,goal.y);
      const outside=meet&&(meet.x<Lander.sector.minX||meet.x>Lander.sector.maxX||meet.y<Lander.sector.minY||meet.y>Lander.sector.maxY);
      const guidance=g.departed&&g.alt>55?'궤도 진입 · 100 km / 수평 '+Lander.orbitSpeed+' m/s / 상승 경로 0~14° / 기수 ±20°':
        meet?(outside?'예상 접지점이 지도 밖에 있습니다.':'현재 속도 유지 시 목표와 '+Math.round(Math.hypot(meet.x-goal.x,meet.y-goal.y))+' m 차이'):'목표까지 수평 '+Math.round(dist(player,goal))+' m';
      setText('approachData',(g.main>.02?'주엔진 '+Math.round(100*g.main)+'% · ':'')+(unsafe?'목표 지형 주의 · ':'')+guidance);
      ApproachChart.draw($('landingChart'),player,g);
    }
    near=field&&entryScene!=='environment'?sites.find(s=>s.id!=='ore'&&!items.has(s.id)&&dist(player,s)<3.7):null;
    let title,hint,action,enabled=true;
    switch(phase){
      case 'flight':{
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
          title='관측 기록을 들고 슬로 보급처로';
          hint=atPlanet?'대기권에 진입해 착륙하세요. 보급처 상인에게 다가가면 말을 걸 수 있습니다.':(!BrokerDesk.state.sold&&samples[1]?'바깥길 측정 결과 · '+RouteSurvey.reading(samples[1])+'. ':'')+'청록색 표지를 따라 첫 행성으로 비행해 상인을 찾아가세요.';
          enabled=false;
        }else if(fieldRoute&&!tracking&&!atBeacon&&!atPlanet){
          title='급수선의 새 취수지';hint='청록색 행성 표지를 따라 착륙해 옛 좌표와 현재 물길을 조사하세요.';enabled=false;
        }else if(!tracking&&!atBeacon&&!atPlanet&&!BrokerDesk.state.reportSold){
          title=BrokerDesk.state.source?'관측 기록 보관함':'슬로 항로의 정보상';
          hint=seekingMerchant()?'첫 행성에 착륙한 뒤 슬로 보급처 상인을 찾아가 보유 기록을 제시하세요.':'선내 보관함에서 관측 사진과 조사 기록을 살펴보세요.';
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
          '지도에 착륙점을 찍고 A/D로 선회하세요. W/S와 Space로 진입 각도를 바꾸고 X로 속도를 줄인 뒤 Shift + V로 접지하세요.';
        if(groundMotion.contact&&seekingMerchant())hint='E로 하선한 뒤 보급처 상인까지 걸어가 기록을 제시하세요.';
        enabled=groundMotion.contact&&groundMotion.settled>.55;
        action=enabled?'E · 하선':groundMotion.contact?'다리 하중 안정 중':Math.abs(groundMotion.landingSpeed)<.06?'고도 유지':(groundMotion.landingSpeed>0?'상승 ':'하강 ')+verticalSpeedText();break;
      case 'field':title=BrokerDesk.state.fieldSold?'자유 탐사':BrokerDesk.state.field?'수계 보고서 납품':all?'두 기록 대조':'급수선의 새 취수지';
        hint=BrokerDesk.state.fieldSold?'취수지 거래가 끝났습니다. 하천을 따라가거나 주변 광맥을 탐사하세요.':BrokerDesk.state.field?'보고서를 보급처 상인에게 가져가 제시하세요.':all?'우주선 옆에서 E를 눌러 옛 좌표와 현재 물길을 대조하세요.':'탐사선 잔해의 옛 물길과 동쪽 하천의 현재 좌표를 E로 기록하세요. 어느 쪽을 먼저 조사해도 됩니다.';
        if(seekingMerchant()){title='슬로 보급처 방문';hint='상인 앞에서 E를 누르고 팔고 싶은 기록을 고르세요. 가격을 들은 뒤 판매를 결정합니다.'}
        if(near)action=near.action;
        else if(all&&!BrokerDesk.state.field&&dist(player,home)<8.8)action='선내 수계 보고서 작성';
        else if(canBoard())action='조종석 탑승';else{action=all?'우주선에 접근':'조사 대상에 접근';enabled=false}break;
      case 'research':title='수계 보고서 작성 중';hint='옛 취수지와 현재 물길의 좌표를 대조하고 있습니다.';action='자료 대조 중 '+Math.ceil(timer)+'초';enabled=false;break;
    }
    setText('objective',title);setText('hint',hint);setText('act',action);$('act').disabled=!enabled;
    if(field&&entryScene==='collector'&&kit.tool===3){
      setText('objective','물·기체 채집 시험');setText('hint','물가에서 F를 길게 누르세요. 수증기처럼 피어오르는 분출구로 걸어가면 기체 포집 헤드가 연결됩니다.');
    }
    if(field&&entryScene==='environment'){
      setText('objective',kit.region.name+' · '+kit.region.site);
      setText('hint','F를 길게 눌러 시료를 채집하세요. 함선 곁에서 B를 누르면 하역·가공하거나 우주복을 개조할 수 있습니다.');
      setText('act',canBoard()?'E · 선내 시료실':'함선으로 복귀');$('act').disabled=!canBoard();
    }
    if(field){
      const prompt=kit.noticeTime?kit.notice:near||canBoard()?(action.startsWith('E')?action:'E · '+action):
        kit.focus&&nearby(kit.focus)?kit.focus.name+' · F '+(kit.tool===2?'채굴':'공격'):'';
      $('fieldFeedback').hidden=!prompt||kit.tool===3;setText('fieldFeedback',prompt);
    }
    engineSound();
    const drive=drives[driveIndex];
    setText('driveLevel',drive.name);setText('accel',(OrbitNav.velocity(drive.accel)*1000/OrbitNav.cruiseRate).toFixed(1)+' m/s²');setText('limit',OrbitNav.velocity(drive.limit).toFixed(2)+' km/s');
    setText('cargo',salvageTypes.map(m=>m.resource+' '+belt.cargo[m.resource]).join('  ·  '));
    setText('boost',driveIndex?'개량 완료':'U · 합금·철니켈 총 6개로 개량');
    $('boost').disabled=paused||phase!=='flight'||driveIndex>0||belt.cargo.합금+belt.cargo.철니켈<driveCost;
    setText('integrity',player.hull+'%');$('plating').value=player.hull;
    setText('hullCondition',player.hull===100?'정상':!player.hull?'외장 파손 · 비상 기동':player.hull<=35?'중파':'손상');
    $('hullStatus').classList.toggle('damaged',player.hull<100);
    $('hullStatus').classList.toggle('impact',!ground&&belt.damageFlash>0);
    const target=surface?null:belt.aim(player).target;
    $('targetInfo').hidden=!target;
    if(target){const type=salvageTypes[target.type];setText('targetInfo',type.name+(target.drifting?' 파편':'')+' · '+type.resource)}
    $('pulse').disabled=paused||ground;
    $('afterburner').disabled=paused||ground||recharge>0||!player.hull;
    setText('boostState',ground?'부스터 대기':!player.hull?'외장 파손 · 점화 잠금':burstTime>0?'부스터 점화':recharge>0?'재충전 '+recharge.toFixed(1)+'초':'부스터 준비');
    $('track').hidden=phase!=='flight'||!detected||surveyed;
    if(!$('track').hidden)setText('track',tracking?'F · 행성으로 향하기':'F · 약한 신호 추적');
    setText('signalLabel',tracking?'측면 신호 강도':'신호 강도');
    setText('title',entryScene==='environment'?'행성 환경 시험':landing()?'첫 행성 이착륙':ground?'첫 행성 탐사':'정보상 항해 일지');setText('mode',landing()?(groundMotion.contact?'착륙 태세':Lander.layer(Lander.altitude(groundMotion.alt))):ground?'지표 탐사':'궤도 비행');
    setText('level',BrokerDesk.state.field?'MK. II':'MK. I');
    setText('strength',strength()+'%');setText('motionName',landing()?'지면까지':ground?'보행 속도':'상대 속도');
    setText('speed',landing()?(groundMotion.alt<45?groundMotion.alt.toFixed(1)+' m':distanceText(Lander.altitude(groundMotion.alt))):ground?groundMotion.speed.toFixed(1)+' m/s':OrbitNav.velocity(Math.hypot(player.vx,player.vy,player.vz)).toFixed(2)+' km/s');
    $('attitude').hidden=ground;$('pitchControls').hidden=surface;
    const horizontal=landing()?Lander.horizontalSpeed(groundMotion):0;
    setText('attitude',landing()?'기수 '+Math.round(groundMotion.pitch*180/Math.PI)+'° · 경로 '+Math.round(Lander.pathAngle(groundMotion)*180/Math.PI)+'° · 수평 '+horizontal.toFixed(1)+' m/s · '+(groundMotion.landingSpeed>0?'상승 ':'하강 ')+verticalSpeedText():'피치 '+Math.round(player.pitch*180/Math.PI)+'° · 항로면 '+OrbitNav.distance(player.z*OrbitNav.kmPerUnit)+(levelAssist?' · 복귀 중':''));
    setText('ws',landing()?'기수 내림 / 올림':ground?'전진 / 후진':'추진 / 역추진');setText('ad',landing()?'좌 / 우 선회':ground?'좌 / 우 이동':'기수 회전');setText('scaleText',landing()&&groundMotion.alt>60?'비행 시간 ×'+Lander.timeScale(groundMotion.alt).toFixed(1):surface?'지표 기준':'항해 시간 ×'+OrbitNav.cruiseRate);
  }
  function interact(){
    if(entryScene==='environment'&&phase==='field'){if(canBoard())openLab();return}
    if(paused||$('act').disabled)return;
    switch(phase){
      case 'flight':
        if(firstSurvey()){
          if(BrokerDesk.surveyRoute(player,belt.rocks)){ping();hud()}
          return;
        }
        if(detected&&!surveyed&&dist(player,beacon)<surveyRange){
          surveyed=true;tracking=false;BrokerDesk.receiveRelay();openDesk();break;
        }
        openDesk();return;
      case 'landing':
        if(groundMotion.contact&&groundMotion.settled>.55)enterField();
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
    const q=groundMotion.target,b=Lander.sector;
    q.x=Math.min(b.maxX,Math.max(b.minX,q.x+2*((e.key==='ArrowRight')-(e.key==='ArrowLeft'))));
    q.y=Math.min(b.maxY,Math.max(b.minY,q.y+2*((e.key==='ArrowDown')-(e.key==='ArrowUp'))));
    hud();
  });
  function pause(value){
    paused=value;engineSound();keys.clear();releaseStick();$('overlay').hidden=!value;
    $('helm').inert=value;$('brokerDesk').inert=value;
    $('pause').textContent=value?'▷ 재개':'Ⅱ 일시정지';
    if(value)$('resume').focus();else if(BrokerDesk.active)$('leaveDesk').focus();else view.focus();
    hud();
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
    if(BrokerDesk.active)BrokerDesk.close();
    entryScene=button.dataset.scene;flightView=['takeoff','landing'].includes(entryScene)?3:1;
    pause(false);showDeck('nav');reset();
  };
  const validKeys=['w','s','a','d','z','x','r','v','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
  function level(){if(!paused&&!onGround()&&!landing())levelAssist=true}
  $('levelFlight').onclick=()=>{level();view.focus()};
  addEventListener('keydown',e=>{
    const key=e.key.length===1?e.key.toLowerCase():e.key;
    if(key==='Escape'&&!e.repeat){if(BrokerDesk.active&&!paused)BrokerDesk.close();else pause(!paused);return}
    if(paused||BrokerDesk.active||!$('fieldLab').hidden)return;
    if(onGround()&&key==='m'&&!e.repeat){toggleMap();return}
    if(onGround()&&key==='i'&&!e.repeat){showSuitDetails($('suitDetails').hidden);return}
    if(['1','2','3','4'].includes(key)&&!e.repeat){if(phase==='field')equip(Number(key)-1);else if(key!=='4')chooseView(Number(key));return}
    if(onGround()&&key==='v'&&!e.repeat){changeCamera();return}
    if(onGround()&&key===' '&&!e.target?.closest?.('button')){
      e.preventDefault();if(phase==='field'&&!e.repeat&&groundMotion.jump===0&&groundMotion.vz===0&&kit.stamina>=8){
        groundMotion.vz=4.5;kit.stamina-=8;
      }return;
    }
    if(key===' '&&landing()){e.preventDefault();keys.add(' ');return}
    if(key===' '&&e.repeat)return;
    if(key==='b'&&!e.repeat){board();return}
    if((onGround()||landing())&&key==='Shift'){keys.add(key);return}
    if(validKeys.includes(key)){e.preventDefault();keys.add(key)}
    if(key==='c')level();
    if(key==='Shift'&&!e.repeat){boost();return}
    if(key===' '&&!onGround()&&!landing()&&(!e.target?.closest?.('button')||e.target===$('pulse'))){
      e.preventDefault();keys.add(' ');if(!e.repeat)belt.fire(player,effect);
    }
    if(key==='u'&&!e.repeat)upgradeDrive();
    if(key==='e'&&!e.repeat)interact();
    if(key==='f'&&phase==='field'){e.preventDefault();keys.add('f');if(!e.repeat)useTool()}else if(key==='f'&&!e.repeat)toggleTracking();
  });
  addEventListener('keyup',e=>{
    const key=e.key.length===1?e.key.toLowerCase():e.key;
    if(key==='f')releaseToolKey();else keys.delete(key);
  });
  addEventListener('blur',()=>{keys.clear();releaseStick()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&!paused&&!BrokerDesk.active)pause(true)});
  for(const b of document.querySelectorAll('[data-key]')){
    let activeKey;
    b.onpointerdown=e=>{
      if(paused)return;
      const move={ArrowLeft:'a',ArrowRight:'d',ArrowUp:'w',ArrowDown:'s'};
      activeKey=onGround()?(move[b.dataset.key]||b.dataset.key):b.dataset.key;
      b.setPointerCapture(e.pointerId);keys.add(activeKey);
    };
    b.onlostpointercapture=()=>keys.delete(activeKey);
  }
  $('pause').onclick=()=>pause(!paused);$('resume').onclick=()=>pause(false);$('restart').onclick=()=>{
    if(BrokerDesk.active)BrokerDesk.close();
    exploredGround=new SurfaceChart(PlanetSurface.fieldLabelRange);chartDirty=true;saveChart();
    pause(false);BrokerDesk.reset();entryScene='broker';flightView=1;showDeck('nav');reset();
  };$('act').onclick=interact;
  $('track').onclick=toggleTracking;
  $('afterburner').onclick=()=>{boost();view.focus()};
  $('boost').onclick=()=>{upgradeDrive();view.focus()};
  const pulse=$('pulse');
  pulse.onpointerdown=e=>{
    if(paused||onGround())return;
    pulse.setPointerCapture(e.pointerId);keys.add(' ');belt.fire(player,effect);
  };
  pulse.onlostpointercapture=()=>keys.delete(' ');
  pulse.onclick=()=>{if(!paused&&!onGround())belt.fire(player,effect);view.focus()};
  $('sound').onclick=async()=>{
    if(!audio){const AC=window.AudioContext||window.webkitAudioContext;if(!AC){setText('sound','음향 미지원');return}audio=new AC()}
    await audio.resume();sound=!sound;syncDrillSound();$('sound').setAttribute('aria-pressed',String(sound));setText('sound',sound?'음향 켜짐':'음향 꺼짐');ping();
  };
  const pressed=(a,b)=>Number(keys.has(a)||keys.has(b));
  function advance(dt){
    clock+=dt;shipSeconds+=dt*(phase==='flight'?OrbitNav.cruiseRate:landing()?Lander.timeScale(groundMotion.alt):1);
    const lr=pressed('d','ArrowRight')-pressed('a','ArrowLeft'),ud=pressed('w','ArrowUp')-pressed('s','ArrowDown');
    burn=false;
    if(landing()){
      const vertical=Number(keys.has('r'))-Number(keys.has('v'));
      const wasDown=groundMotion.contact;
      const forward=ud||stick?.pitch||0,side=lr||stick?.yaw||0;
      const g=groundMotion;
      PlanetSurface.descend(g,player,dt,forward,side,vertical,keys.has('Shift'),keys.has(' '),keys.has('x'));
      if(g.inbound&&(g.alt<Lander.stationTop-53||g.landingSpeed>1))g.inbound=false;
      if(g.alt>Lander.stationTop-53){
        corridor.offsetX+=g.vx*.035*dt;corridor.offsetY+=g.vy*.035*dt;
      }
      if(wasDown&&!groundMotion.contact){message('AI · 착륙 다리 하중 해제. 이륙했습니다.');ping(480)}
      if(!g.inbound&&g.landingSpeed>=0&&Lander.canOrbit(g))joinOrbit();
      if(!wasDown&&groundMotion.contact){
        player.hull=Math.max(0,player.hull-groundMotion.damage);effect(groundMotion.damage?'impact':'touchdown');
        message(groundMotion.damage?'AI · 강한 접지. 외장 '+groundMotion.damage+'% 손상.':'AI · 착륙 다리 접지 확인.');
      }
    }else if(!onGround()){
      const drive=drives[driveIndex];
      const boosting=burstTime>0;
      if(!keys.has('r')&&!keys.has('v'))orbitPitchLatch=false;
      const pitchInput=(!orbitPitchLatch&&(Number(keys.has('r'))-Number(keys.has('v'))))||stick?.pitch||0;
      if(pitchInput)levelAssist=false;
      pitchRate+=(pitchInput*1.32-pitchRate)*(1-Math.exp(-7*dt));
      player.pitch=Math.max(-1.25,Math.min(1.25,player.pitch+pitchRate*dt));
      if(levelAssist)player.pitch*=Math.exp(-3*dt);
      const lateral=Number(keys.has('x'))-Number(keys.has('z'));
      strafe+=(lateral-strafe)*(1-Math.exp(-10*dt));
      const speedRatio=Math.min(1,Math.hypot(player.vx,player.vy,player.vz)/drive.limit);
      const steering=boosting?1.55:3.5-.7*speedRatio;
      const yawInput=lr||stick?.yaw||0;
      turnSpeed+=(yawInput*steering-turnSpeed)*(1-Math.exp(-(yawInput?9:15)*dt));
      player.a+=turnSpeed*dt;
      player.bank+=((-turnSpeed*.13+strafe*.15)-player.bank)*(1-Math.exp(-5*dt));
      const delta=player.a-chaseYaw;
      chaseYaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-9*dt));
      const nx=Math.cos(player.a),ny=Math.sin(player.a);
      const cp=Math.cos(player.pitch),sp=Math.sin(player.pitch),planar=player.vx*nx+player.vy*ny;
      let forward=planar*cp+player.vz*sp,up=player.vz*cp-planar*sp,side=-player.vx*ny+player.vy*nx;
      const throttle=boosting?1:ud;
      engine+=(throttle-engine)*(1-Math.exp(-(boosting?20:8)*dt));
      const spool=Math.abs(engine)>.035?engine:0;
      const top=drive.limit*(boosting?3.6:spool<0?.6:1);
      const desired=Math.sign(spool)*top;
      const braking=forward*spool<0;
      const acceleration=drive.accel*(boosting?6.8:braking?2.6:1)*Math.abs(engine);
      if(spool)forward+=Math.sign(desired-forward)*Math.min(Math.abs(desired-forward),acceleration*dt);
      else forward*=Math.exp(-.48*dt);
      const damping=Math.exp(-(throttle ? .82 : .42)*dt);
      side*=damping;up*=damping;
      side+=strafe*drive.accel*.95*dt;
      const horizontal=forward*cp-up*sp;
      player.vx=horizontal*nx-side*ny;player.vy=horizontal*ny+side*nx;
      player.vz=forward*sp+up*cp;
      if(levelAssist){
        const descent=Math.max(-115,Math.min(115,-player.z*1.2));
        player.vz+=(descent-player.vz)*(1-Math.exp(-5*dt));
        if(Math.abs(player.z)<.4&&Math.abs(player.vz)<1&&Math.abs(player.pitch)<.01){
          player.vz=player.z=player.pitch=0;levelAssist=false;
        }
      }
      burn=boosting?4.6:Math.abs(engine)>.035?engine*(driveIndex?1.5:1):0;
      boostGlow+=((boosting?1:0)-boostGlow)*(1-Math.exp(-(boosting?15:4)*dt));
      burstTime=Math.max(0,burstTime-dt);recharge=Math.max(0,recharge-dt);
      player.x+=player.vx*dt;player.y+=player.vy*dt;player.z+=player.vz*dt;
      const follow=1-Math.exp(-3*dt);
      lookX+=(player.vx*.16-lookX)*follow;lookY+=(player.vy*.16-lookY)*follow;
      const hullBefore=player.hull;
      belt.update(dt,player,keys.has(' '),effect);
      if(player.hull<hullBefore){
        burstTime=0;message('충돌 · 외부 선체 '+(hullBefore-player.hull)+'% 손상. 잔여 '+player.hull+'%.');
      }
      if(phase==='flight'){
        const upcoming=player.x>=4050?4600:1380;
        if(player.x>=upcoming-550&&player.x<upcoming+1220&&Math.abs(player.y)<480&&beltNotice!==upcoming){
          beltNotice=upcoming;message('AI · 전방 파편대. 외곽으로 돌아갈 수 있습니다. 파쇄 펄스 사용 가능.');
        }
      }
      if(phase==='flight'&&BrokerDesk.routeReady&&!detected&&dist(player,beacon)<detectionRange){
        detected=true;message('AI · 다른 방향에서 약한 신호가 잡힙니다. 행성 방위는 유지합니다. F로 발신원을 추적할 수 있습니다.');ping(880);
      }
      if(phase==='flight'&&dist(player,approach)<=entryRadius&&
        (player.x-approach.x)*player.vx+(player.y-approach.y)*player.vy+player.z*player.vz<0)enterAtmosphere();
    }else if(phase==='field'){
      PlanetSurface.look(groundMotion,(Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')))*dt*1.8,(Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp')))*dt);
      const swing=kit.fx?.tool===0?1-kit.fx.life/FieldKit.tools[0].interval:1;
      const footing=groundMotion.jump===0&&swing<.72?.24:1;
      const forward=Number(keys.has('w'))-Number(keys.has('s')),side=Number(keys.has('d'))-Number(keys.has('a'));
      const running=keys.has('Shift')&&!kit.winded&&kit.stamina>0&&Boolean(forward||side);
      PlanetSurface.walk(groundMotion,player,dt,forward,side,running,home,footing);
      FieldKit.advanceSuit(kit,dt,running&&groundMotion.speed>.2);
      if(!kit.health){recoverCrew();return}
      FieldKit.advance(kit,player,groundMotion,home,dt,clock,effect,recoverCrew);
      if(phase!=='field')return;
      if(kit.tool===3){
        const held=keys.has('f')||Boolean(stick?.source&&!stick.moved);
        FieldKit.collect(kit,player,groundMotion.yaw,held,stick?.moved?null:stick?.source,dt,groundMotion.jump);
        if(kit.flow)groundMotion.facing=Math.atan2(kit.intake.y-player.y,kit.intake.x-player.x);
      }
      PlanetSurface.updateCollectionCamera(groundMotion,kit,dt);
      if(stick?.vein&&!stick.moved){
        stick.held+=dt;
        if(stick.held>=.10&&stick.vein.hp){stick.drilling=true;useTool(stick.vein)}
      }else if(keys.has('f'))useTool();
    }
    if(phase==='research'){
      timer-=dt;
      if(timer<=0){phase='field';fieldRoute=false;BrokerDesk.fieldReport();board();openDesk()}
    }
    hud();
  }
  function drawVoyage(playerState,flying,separateHull,frame){
    const player=playerState;
    const camera={x:player.x-500+lookX,y:player.y-300+lookY};
    ctx.save();Art.space(ctx,camera,clock,player,boostGlow,frame);
    ctx.save();ctx.translate(-camera.x,-camera.y);
    if(belt.impact>0){
      const kick=belt.impact*18;ctx.translate(Math.sin(clock*95)*kick,Math.cos(clock*83)*kick);
    }
    belt.draw(ctx,player,clock);
    Art.destination(ctx,approach,clock,flying);
    if(flying){
      const site=firstSurvey();
      if(site)Art.marker(ctx,site.x,site.y,38,'#ffcb82',site.label,clock);
      if(detected&&dist(player,beacon)<identifyRange){
        Art.wreck(ctx,beacon.x,beacon.y);
        Art.marker(ctx,beacon.x,beacon.y,32,'#ffbd8e',surveyed?'기록 수신 완료':'표류 중계기',clock);
      }
    }
    if(!separateHull)Art.ship(ctx,player.x,player.y,player.a,burn,clock,1.15,turnSpeed,strafe,player.pitch,player.bank);
    const speed=Math.hypot(player.vx,player.vy);
    if(speed>25){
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
    if(flying){
      const goal=orbitGoal(),target=goal.point;
      const dx=target.x-player.x,dy=target.y-player.y;
      const edgeX=frame.width/2-95,edgeY=frame.height/2-100;
      if(Math.abs(dx)>edgeX||Math.abs(dy)>edgeY||(tracking&&Math.hypot(dx,dy,player.z)>=identifyRange)){
        const reach=Math.min(edgeX/Math.max(1,Math.abs(dx)),edgeY/Math.max(1,Math.abs(dy)),1);
        const x=500+dx*reach,y=300+dy*reach,color=goal.color;
        ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(dy,dx));Art.poly(ctx,[[11,0],[-6,-6],[-3,0],[-6,6]],color);ctx.restore();
        ctx.fillStyle=color;ctx.font='600 15px "Malgun Gothic",sans-serif';ctx.textAlign='center';
        ctx.fillText(goal.label+' · '+OrbitNav.distance(OrbitNav.leg(player,target,goal.edge).km),x,y+24);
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
    if(flightView===1)return drawVoyage(pose,flying,separateHull,frame);
    return SpatialFlight.render(ctx,{frame,mode:flightView,player:pose,belt,time:clock,yaw,glow:boostGlow,burn,turn:turnSpeed,
      approach,beacon,detected,tracking,goal:orbitGoal(),flying,separateHull,scan:phase==='scan'});
  }
  function draw(){
    const w=view.width,h=view.height,scale=Math.min(w/660,h/600);
    ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(Art.sky,0,0,w,h);
    ctx.setTransform(scale,0,0,scale,(w-1000*scale)/2,(h-600*scale)/2);
    if(onGround()||landing()){
      ctx.setTransform(scale,0,0,scale,0,0);
      const overlap=landing()&&groundMotion.alt>Lander.stationTop-53;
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
      const localHull=PlanetSurface.render(ctx,player,groundMotion,landing(),entryScene==='environment'?[]:sites,items,home,clock,w/scale,h/scale,kit,framing);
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
        const hull=ExpeditionVessel.render(localHull.az+Math.atan2(Math.sin(da),Math.cos(da))*blend,
          mix(localHull.el,orbitHull.el),mix(localHull.pitch,orbitHull.pitch),mix(localHull.bank,orbitHull.bank),size*scale);
        ctx.setTransform(scale,0,0,scale,0,0);
        const topSprite=flightView===1?Math.max(0,(blend-.86)/.14):0;
        ctx.globalAlpha=1-topSprite;ctx.drawImage(hull,x-size/2,y-size/2,size,size);
        if(topSprite){ctx.globalAlpha=topSprite;Art.ship(ctx,x,y,pose.a,burn,clock,1.15,turnSpeed,strafe,pose.pitch,pose.bank)}
        ctx.globalAlpha=1;
      }
    }else drawOrbit(player,chaseYaw,phase==='flight',w,h,scale);
    const s=strength()/100;wave.clearRect(0,0,480,80);wave.strokeStyle='#8de3cf';wave.lineWidth=1.6;wave.beginPath();
    for(let x=0;x<=480;x+=2){const env=.2+.8*Math.pow(Math.sin(x*.014-clock*1.6),6);
      const y=40+s*33*env*(Math.sin(x*.18+clock*7)+.3*Math.sin(x*.39-clock*5));
      if(x===0)wave.moveTo(x,y);else wave.lineTo(x,y);
    }wave.stroke();
  }
  function resizeView(){
    if(!view.clientWidth||!view.clientHeight)return;
    const dpr=Math.min(devicePixelRatio||1,2);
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
  function frame(now){
    const dt=Math.min(.05,(now-(last??now))/1000);last=now;if(!paused&&!BrokerDesk.active&&$('fieldLab').hidden){advance(dt);draw()}syncDrillSound();pumpSound();requestAnimationFrame(frame);
  }
  function openDesk(){
    if(paused||onGround())return;
    keys.clear();releaseStick();BrokerDesk.open();engineSound();
  }
  $('openDesk').onclick=openDesk;
  $('buyDrive').onclick=()=>{
    if(phase==='flight'&&!paused&&!driveIndex&&BrokerDesk.buyDrive()){driveIndex=1;hud();view.focus()}
  };
  BrokerDesk.init({message,canTrade,portRoute:()=>{
    fieldRoute=false;tracking=false;message('항법 · 첫 행성 착륙지의 슬로 보급처를 표시했습니다.');hud();
  },refresh:()=>{
    if(BrokerDesk.state.source){surveyed=true;tracking=false}
    hud();
  },resume:()=>{keys.clear();releaseStick();view.focus();hud()},fieldRoute:()=>{
    fieldRoute=true;tracking=false;message('항법 · 취수지 조사 지점을 표시했습니다.');hud();
  },plot:()=>{
    detected=true;tracking=true;
    message(phase==='flight'?'항법 · 서쪽 관측 중계기를 지정했습니다. 주황색 표지까지 직접 조종하세요.':'항법 · 서쪽 관측 중계기를 지정했습니다. 이륙 후 궤도에서 F로 신호를 추적하세요.');hud();
  }});
  reset();draw();
  requestAnimationFrame(frame);
})();
