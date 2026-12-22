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
  function translate() {
    document.documentElement.lang=language;
    document.title=t('game')+' · '+t('role');
    for (const node of document.querySelectorAll('[data-text]')) node.textContent=t(node.dataset.text);
    $('origin').setAttribute('aria-label',t('game'));
    $('originMenu').setAttribute('aria-label',t('menu'));
    $('originFilm').setAttribute('aria-label',t('radio'));
    $('originLanguage').value=language;
    for(const btn of $('originMenu').children)btn.textContent=t(btn.dataset.open);
    for(const id of ['introVisibility','pauseVisibility']){
      const button=$(id);
      const update=()=>button.querySelector('b').textContent=t('visibility_'+settings.visibility);
      update();
      button.onclick=()=>{
        settings.visibility=visibilityModes[(visibilityModes.indexOf(settings.visibility)+1)%visibilityModes.length];
        save();update();
        if(settings.sound)DepartureAudio.cue('course');
      };
    }
    if(title)return;
    document.querySelector('.brand strong').textContent=t('game');
    $('overlay').setAttribute('aria-label',t('menu'));
    $('cycleBrief').setAttribute('aria-label',t('plan'));
    document.querySelector('.cycle-sky small').textContent=t('game')+'　/　SLO — 01';
    $('cycleMain').textContent=t('voyage')+'　↗';
    $('resumeDock').textContent=t('dock');
    document.querySelector('.pause-console>h2').textContent=t('pause');
    $('waveMix').querySelector('legend').textContent=t('sound');
    $('waveFx').parentElement.firstChild.textContent=t('fx')+' ';
    $('waveBgm').parentElement.firstChild.textContent=t('bgm')+' ';
    $('pause').textContent='Ⅱ '+t('pause');
    $('sound').textContent=t('sound')+' '+t('off');
    for (const [i,step] of Array.from($('cycleSteps').children).entries()) {
      step.querySelector('b').textContent=t('step'+i);
      step.querySelector('span').textContent=t('detail'+i);
    }
  }
  const visibilityModes=['fade','tint','off'];
  const settings = {
    visibility:visibilityModes.includes(saved.visibility)?saved.visibility:'fade',
    language,
    craft:/^[ABCDFGHIJKL]$/.test(saved.craft)?saved.craft:'C',
    fireModes:Object.fromEntries(Object.entries(saved.fireModes||{}).filter(([k,v])=>['main','laser','missile','drone'].includes(k)&&typeof v==='boolean')),
    sound: saved.sound === true,
    motion: saved.motion ?? !matchMedia('(prefers-reduced-motion: reduce)').matches,
    fx: volume(saved.fx, 84), bgm: volume(saved.bgm, 55)
  };
  function save() {
    try { localStorage.setItem(prefsKey, JSON.stringify(settings)) } catch { /* private session */ }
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
    DepartureAudio.bind(()=>$('introSound').click());
    DepartureAudio.mount(stage.querySelector('.language'));
    function progress() {
      for (const mode of ['cycle','voyage']) {
        const record=read('origin-orbit.'+mode+'.v1'), v=Voyage.restore(record.voyage);
        const hasSave=!!(v.difficulty || v.seconds || v.dock || v.completed || v.leg);
        const btn=menu.querySelector('[data-open="'+mode+'"]');
        btn.textContent=t(mode);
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
      for (const key of ['sound','motion']) {
        const btn=$(key==='sound'?'introSound':'introMotion');
        btn.setAttribute('aria-pressed',settings[key]);
        btn.querySelector('b').textContent=t(settings[key]?'on':'off');
      }
      stage.classList.toggle('still',!settings.motion);
      syncSound();refresh();
    }
    for (const [id,key] of [['introFx','fx'],['introBgm','bgm']]) {
      const input=$(id);
      input.value=settings[key];input.nextElementSibling.value=input.value;
      input.oninput=()=>{settings[key]=Number(input.value);input.nextElementSibling.value=input.value;save();syncSound()};
      if(key==='fx')input.onchange=()=>DepartureAudio.cue('course');
    }
    for (const [id,key] of [['introSound','sound'],['introMotion','motion']]) {
      $(id).onclick=()=>{
        settings[key]=!settings[key];save();options();
        if(!audio)unlock();
        else DepartureAudio.cue(key==='motion'?'course':'wake');
      };
    }
    function home() {
      clearTimeout(timer);
      panel.hidden=film.hidden=true;
      stage.dataset.page='home';
      progress();select(selected);options();selected.focus({preventScroll:true});
    }
    function go(scene) {
      clearTimeout(timer);
      if(scene==='slo-route'||scene==='cycle'||scene==='voyage'){
        // Keep the live score and its musical position across the hangar doors.
        DepartureAudio.cue('board');
        history.pushState(null,'','?scene='+scene);
        addEventListener('popstate',()=>location.reload(),{once:true});
        listeners.abort();
        title=false;stage.hidden=film.hidden=true;delete stage.dataset.page;$('game').inert=false;
        document.documentElement.classList.remove('in-title');
        enterRoute(audio);
        return;
      }
      location.assign('?scene='+scene);
    }
    $('originLanguage').onchange=e=>{
      language=settings.language=resolveLanguage(e.target.value);
      save();translate();progress();select(selected);options();
      if (!panel.hidden) $('panelName').textContent=selected.textContent;
      else selected.focus({preventScroll:true});
    };
    function transmit(i) {
      clearTimeout(timer);
      if (i===4) {go('cycle');return}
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
      if (page==='sloRoute') {go('slo-route');return}
      if (page==='voyage'||page==='cycle') {go(page);return}
      stage.dataset.page=page==='radio'?'cycle':page;
      if (page==='radio') {
        film.hidden=false;refresh();transmit(0);$('signalNext').focus({preventScroll:true});
      } else {
        refresh();DepartureAudio.cue('advance');
        panel.hidden=false;$('panelName').textContent=btn.textContent;
        $('options').hidden=page!=='options';$('training').hidden=page!=='training';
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
    $('skipSignal').onclick=()=>go('cycle');
    $('leaveSignal').onclick=$('toOrigin').onclick=()=>{DepartureAudio.cue('back');home()};
    addEventListener('keydown',e=>{
      if (e.altKey||e.metaKey||e.ctrlKey||e.target===$('originLanguage')) return;
      if (e.key==='Escape') {e.preventDefault();if(stage.dataset.page!=='home')DepartureAudio.cue('back');home();return}
      if (!film.hidden) {
        if (e.key===' ') {e.preventDefault();if(!e.repeat)go('cycle')}
        return;
      }
      if (e.key!=='ArrowUp'&&e.key!=='ArrowDown') return;
      e.preventDefault();
      const list=panel.hidden?[...menu.children]:[...panel.querySelectorAll('button,input')].filter(b=>b.getClientRects().length);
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
  }
  return {get title(){return title},show,settings,save,translate,t,time,resolveLanguage};
})();
