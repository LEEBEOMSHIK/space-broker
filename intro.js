// The title has no running ship, autosave or simulation clock.
const Origin = (() => {
  let title = !new URLSearchParams(location.search).has('scene');
  if (title) document.documentElement.classList.add('in-title');
  if (['cycle','hybrid'].includes(new URLSearchParams(location.search).get('scene')))
    document.documentElement.classList.add('loading-cycle');
  const $ = id => document.getElementById(id);
  const prefsKey = 'origin-orbit.options.v1';
  function read(key) {
    try { return JSON.parse(localStorage.getItem(key)) || {} } catch { return {} }
  }
  const saved = read(prefsKey);
  const volume = (n, fallback) => Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : fallback;
  function resolveLanguage(language) {
    const tag=String(language).toLowerCase().split('-')[0];
    return tag==='zh'?'zh-Hans':Object.hasOwn(OrbitLocales,tag)?tag:'ko';
  }
  let language=resolveLanguage(saved.language || navigator.language);
  function t(key, values={}) {
    const template=OrbitLocales[language][key] ?? OrbitLocales.ko[key] ?? key;
    return template.replace(/\{(\w+)\}/g,(token,name)=>values[name]??token);
  }
  const time=seconds=>Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
  function setLanguage(value){
    language=settings.language=resolveLanguage(value);translate();
  }
  function translate() {
    document.documentElement.lang=language;
    document.title=t('game')+' · '+t('role');
    for (const node of document.querySelectorAll('[data-text]')) node.textContent=t(node.dataset.text);
    $('origin').setAttribute('aria-label',t('game'));
    $('originMenu').setAttribute('aria-label',t('menu'));
    $('originFilm').setAttribute('aria-label',t('radio'));
    $('originLanguage').value=language;
    for(const btn of $('originMenu').children)btn.textContent=t(btn.dataset.open);
    if(title)return;
    document.querySelector('.brand strong').textContent=t('game');
    $('overlay').setAttribute('aria-label',t('menu'));
    $('cycleBrief').setAttribute('aria-label',t('plan'));
    document.querySelector('.cycle-sky small').textContent=t('game')+'　/　SLO — 01';
    $('cycleMain').textContent=t('voyage')+'　↗';
    $('resumeDock').textContent=t('dock');
    document.querySelector('.pause-console>h2').textContent=t('pause');
    $('pause').textContent='Ⅱ '+t('pause');
    $('resume').textContent=t('resume');
    $('restart').textContent=t('retry');
    $('sound').textContent=t('sound')+' '+t('off');
    for (const [i,step] of Array.from($('cycleSteps').children).entries()) {
      step.querySelector('b').textContent=t('step'+i);
      step.querySelector('span').textContent=t('detail'+i);
    }
  }
  const visibilityModes=['fade','tint','off'];
  const settings = {
    bindings:typeof PilotInput==='undefined'?{}:PilotInput.configure(saved.bindings),
    quality:[.5,.75,1].includes(saved.quality)?saved.quality:1,
    shake:volume(saved.shake,100),
    hudScale:[85,100,115].includes(saved.hudScale)?saved.hudScale:100,
    colorMode:['protan','deutan','tritan'].includes(saved.colorMode)?saved.colorMode:'none',
    subtitles:saved.subtitles!==false,captionSize:[85,100,125,150].includes(saved.captionSize)?saved.captionSize:100,
    captionBG:saved.captionBG===true,
    autoGather:saved.autoGather===true,
    sensitivity:Number.isFinite(saved.sensitivity)?Math.max(25,Math.min(200,saved.sensitivity)):100,
    invertY:saved.invertY===true,
    scale:[.5,.75,1].includes(saved.scale)?saved.scale:1,
    fps:saved.fps===true,
    visibility:visibilityModes.includes(saved.visibility)?saved.visibility:'fade',
    language,
    craft:/^[ABCDFGHIJKL]$/.test(saved.craft)?saved.craft:'C',
    fireModes:Object.fromEntries(Object.entries(saved.fireModes||{}).filter(([k,v])=>['main','laser','missile','drone'].includes(k)&&typeof v==='boolean')),
    sound: saved.sound === true,
    motion: saved.motion ?? !matchMedia('(prefers-reduced-motion: reduce)').matches,
    fx: volume(saved.fx, 84), bgm: volume(saved.bgm, 55)
  };
  function save() {
    try { localStorage.setItem(prefsKey, JSON.stringify(settings));return true } catch { return false }
  }

  function dust(signal) {
    const canvas = $('orbitDust'), ctx = canvas.getContext('2d');
    const stars = Array.from({length:140}, () => ({
      x:Math.random(), y:Math.random(), z:.2+Math.random()**3, phase:Math.random()*6.28
    }));
    let frame, last = 0;
    function draw(ms) {
      if (ms-last < 32) { frame=requestAnimationFrame(draw); return }
      last=ms;
      const w=canvas.width, h=canvas.height, t=ms*.001;
      ctx.clearRect(0,0,w,h);
      for (const s of stars) {
        const x=(s.x+1-(t*s.z*.012)%1)%1*w, y=(s.y+t*s.z*.008)%1*h;
        ctx.fillStyle=s.z>1?'#ffd4a0':'#ceeaff';
        ctx.globalAlpha=(.36+.21*Math.sin(t*.69+s.phase))*s.z;
        ctx.beginPath();ctx.arc(x,y,s.z*1.15,0,2*Math.PI);ctx.fill();
      }
      frame=requestAnimationFrame(draw);
    }
    function refresh() {
      cancelAnimationFrame(frame);
      canvas.width=innerWidth; canvas.height=innerHeight;
      if (settings.motion && !document.hidden && $('originFilm').hidden) frame=requestAnimationFrame(draw);
    }
    addEventListener('resize',refresh,{signal});
    signal.addEventListener('abort',()=>cancelAnimationFrame(frame));
    document.addEventListener('visibilitychange',refresh,{signal});
    return refresh;
  }

  // Claim the whole read/modify/write session before retiring a completed
  // voyage. A competing tab must not even open a second station workshop.
  let opening=false,owner=false;
  function exclusive(start){
    if(owner||!navigator.locks?.request){start();return}
    if(opening)return;
    opening=true;
    const denied=()=>{
      opening=false;
      const message={
        ko:'다른 창에서 항해 중이거나 저장소를 사용할 수 없습니다. 다른 창에서 저장 후 타이틀로 돌아와 주세요.',
        en:'Voyage busy or storage unavailable. Save and return to the title in the other tab.',
        ja:'他の画面で航行中か、保存先を使用できません。先に保存してタイトルへ戻ってください。',
        'zh-Hans':'其他窗口正在航行或储存不可用。请先在其他窗口保存并返回标题。'
      }[language];
      if(title){
        $('originHint').textContent=message;
        $('originHint').setAttribute('role','alert');
      }else{
        const home=document.createElement('a');
        home.href='?';home.textContent=t('home');
        const main=document.createElement('main');
        main.style.cssText='position:fixed;inset:0;z-index:9999;background:#06101e;color:white;display:grid;place-content:center;padding:6vw;gap:1rem';
        home.style.color='#ffdb90';main.append(message,home);document.body.append(main);home.focus();
      }
    };
    navigator.locks.request('origin-orbit.expedition.writer',{ifAvailable:true},lock=>{
      if(!lock)return denied();
      owner=true;
      const held=new Promise(release=>addEventListener('pagehide',()=>{
        owner=false;opening=false;release();
        addEventListener('pageshow',e=>{if(e.persisted)location.reload()},{once:true});
      },{once:true}));
      start();
      return held;
    }).catch(error=>{if(owner)throw error;denied()});
  }
  function show(enterRoute) {
    const listeners=new AbortController(),{signal}=listeners;
    const stage=$('origin'), menu=$('originMenu'), panel=$('originPanel'), film=$('originFilm');
    $('game').inert=true;
    const cockpit=new Image();
    cockpit.src='assets/slo-cockpit.png';
    stage.hidden=false;
    let selected=menu.firstElementChild, line=0, timer, audio;
    const refresh=dust(signal);
    DepartureAudio.scene('title');
    function syncSound(){
      DepartureAudio.buttonState();
      DepartureAudio.levels(settings.fx/100,settings.bgm/100);
      DepartureAudio.update(settings.sound,!document.hidden);
    }
    function unlock(){
      if(!settings.sound||document.hidden)return;
      const AC=window.AudioContext||window.webkitAudioContext;
      if(!AC)return;
      const first=!audio;
      audio??=new AC();
      if(audio.state==='suspended')audio.resume();
      if(first){
        DepartureAudio.connect(audio);
        syncSound();
        DepartureAudio.cue('wake');
      }
    }
    for(const event of ['pointerdown','keydown'])addEventListener(event,unlock,{capture:true,signal});
    DepartureAudio.bind(()=>{
      settings.sound=!settings.sound;save();options();unlock();
    });
    DepartureAudio.mount(stage.querySelector('.language'));
    function progress() {
      const main=menu.querySelector('[data-open=cycle]'),log=menu.querySelector('[data-open=receipt]');
      const saved=read(Expedition.slot).voyage,live=saved?.journey&&!saved.completed;
      main.dataset.saved=live?'yes':'no';
      main.textContent=Expedition.text(live?'resume':saved?.completed?'again':'start');
      main.titleText=live?(saved.freePort?Expedition.text('free'):t('leg'+saved.leg))+'　/　'+time(saved.seconds):t('cycleHint');
      log.hidden=!saved?.receipt;log.textContent=log.titleText=Expedition.text('log');
      for (const mode of ['cycle','voyage']) {
        const record=read('origin-orbit.'+mode+'.v1'), v=Voyage.restore(record.voyage);
        const hasSave=!!(v.difficulty || v.seconds || v.dock || v.completed || v.leg);
        const btn=$('training').querySelector('[data-go="'+mode+'"]');
        btn.textContent=t(mode)+' · '+t('training');
        btn.dataset.saved=hasSave?'yes':'no';
        if (hasSave) {
          btn.textContent+='  ·  '+t(v.completed?'results':'cont');
          btn.titleText=t('leg'+v.leg)+'　/　'+time(v.seconds);
        } else btn.titleText='';
      }
    }
    function select(btn) {
      if(selected!==btn)DepartureAudio.cue('tick');
      selected.removeAttribute('aria-current');
      selected=btn;selected.setAttribute('aria-current','true');
      $('originHint').textContent=btn.titleText || t(btn.dataset.open==='radio'?'line0':btn.dataset.open+'Hint');
    }
    function options() {
      stage.classList.toggle('still',!settings.motion);
      syncSound();refresh();
    }
    function home() {
      clearTimeout(timer);
      panel.hidden=film.hidden=true;
      stage.dataset.page='home';
      progress();select(selected);options();selected.focus({preventScroll:true});
    }
    function go(scene){
      if(scene==='expedition')exclusive(()=>enter(scene));else enter(scene);
    }
    function enter(scene) {
      clearTimeout(timer);
      if(scene==='expedition'&&read(Expedition.slot).voyage?.completed){
        try{StationAccount.retire()}catch{location.assign('?scene=expedition');return}
      }
      if(scene==='expedition'||scene==='slo-route'||scene==='cycle'||scene==='voyage'){
        // Keep the live score and its musical position across the hangar doors.
        DepartureAudio.cue('board');
        history.pushState(null,'','?scene='+scene);
        addEventListener('popstate',()=>location.reload(),{once:true});
        listeners.abort();
        title=false;stage.hidden=film.hidden=true;delete stage.dataset.page;$('game').inert=false;
        document.documentElement.classList.remove('in-title');
        enterRoute(audio,true);
        return;
      }
      location.assign('?scene='+scene);
    }
    $('originLanguage').onchange=e=>{
      setLanguage(e.target.value);save();progress();select(selected);options();
      if (!panel.hidden) $('panelName').textContent=selected.textContent;
      else selected.focus({preventScroll:true});
    };
    function transmit(i) {
      clearTimeout(timer);
      if (i===4) {go('expedition');return}
      line=i;
      const text=t('line'+i);
      $('transcript').textContent=text;
      $('signalNext').textContent=i===3?t('plan')+'  →':t('next')+'  ›';
      if (settings.motion) $('transcript').animate([{opacity:0},{opacity:1}],{duration:400});
      DepartureAudio.cue('course');
      if (i<3) timer=setTimeout(()=>transmit(i+1),Math.max(4100,text.length*(language==='en'?61:140)));
    }
    for (let i=0;i<34;i++) {
      const bar=document.createElement('i');
      bar.style.setProperty('--bar',Math.round(4+19*Math.sin(i*.75)**2)+'px');
      bar.style.animationDelay=(-i*.14)+'s';$('frequency').append(bar);
    }
    function open(btn) {
      const page=btn.dataset.open;
      select(btn);
      if(page==='receipt'){location.assign('?scene=expedition');return}
      if(page==='cycle'&&btn.dataset.saved==='yes'){go('expedition');return}
      if(page==='cycle'&&btn.dataset.saved!=='yes'){
        FirstVoyage.opening(()=>go('expedition'),home);return;
      }
      if(page==='options'){
        SettingsMenu.open(btn,key=>{
          if(key==='language'){progress();select(selected)}
          if(key==='sound')unlock();
          if(key==='motion')options();else syncSound();
        });
        return;
      }
      if (page==='sloRoute') {go('slo-route');return}
      if (page==='voyage'||page==='cycle') {go(page);return}
      stage.dataset.page=page==='radio'?'cycle':page;
      if (page==='radio') {
        film.hidden=false;refresh();transmit(0);$('signalNext').focus({preventScroll:true});
      } else {
        refresh();DepartureAudio.cue('advance');
        panel.hidden=false;$('panelName').textContent=btn.textContent;
        $('training').hidden=page!=='training';
        $(page).querySelector('button').focus({preventScroll:true});
      }
    }
    for (const btn of menu.children) {
      btn.onfocus=()=>select(btn);
      btn.onpointermove=()=>{if (document.activeElement!==btn)btn.focus({preventScroll:true})};
      btn.onclick=()=>open(btn);
    }
    for (const btn of $('training').children) btn.onclick=()=>go(btn.dataset.go);
    $('signalNext').onclick=()=>transmit(line+1);
    $('skipSignal').onclick=()=>go('expedition');
    $('leaveSignal').onclick=$('toOrigin').onclick=()=>{DepartureAudio.cue('back');home()};
    addEventListener('keydown',e=>{
      if (e.altKey||e.metaKey||e.ctrlKey||e.target===$('originLanguage')) return;
      if (e.key==='Escape') {e.preventDefault();if(stage.dataset.page!=='home')DepartureAudio.cue('back');home();return}
      if (!film.hidden) {
        if (e.key===' ') {e.preventDefault();if(!e.repeat)go('expedition')}
        return;
      }
      if (e.key!=='ArrowUp'&&e.key!=='ArrowDown') return;
      e.preventDefault();
      const list=panel.hidden?[...menu.children].filter(b=>!b.hidden):[...panel.querySelectorAll('button,input')].filter(b=>b.getClientRects().length);
      const pos=list.indexOf(panel.hidden?selected:document.activeElement);
      list[(pos+list.length+(e.key==='ArrowUp'?-1:1))%list.length].focus();
      DepartureAudio.cue('tick');
    },{signal});
    document.addEventListener('visibilitychange',()=>{
      syncSound();
      if (film.hidden) return;
      if (document.hidden) clearTimeout(timer);else transmit(line);
    },{signal});
    addEventListener('pageshow',e=>{if(e.persisted)home()},{signal});
    home();
    if(new URLSearchParams(location.search).get('launch')==='next'&&read(Expedition.slot).voyage?.completed)
      go('expedition');
  }
  return {get title(){return title},exclusive,show,settings,save,setLanguage,translate,t,time,resolveLanguage};
})();
