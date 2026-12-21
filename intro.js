// The title has no running ship, autosave or simulation clock.
const Origin = (() => {
  const title = !new URLSearchParams(location.search).has('scene');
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
  const settings = {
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

  function dust() {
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
    addEventListener('resize',refresh);
    document.addEventListener('visibilitychange',refresh);
    return refresh;
  }

  function fleetPreview(stage,chime) {
    const ids=FlightCraft.ids, strip=$('fleetChoices'), canvas=$('titleShip'), ctx=canvas.getContext('2d');
    let craft=settings.craft,frame,last=-Infinity,clock=0;
    for(const id of ids){
      const btn=document.createElement('button'),icon=document.createElement('canvas');
      btn.type='button';btn.dataset.ship=id;
      icon.width=140;icon.height=90;icon.setAttribute('aria-hidden','true');
      ExpeditionVessel.setCraft(id);
      const thumb=ExpeditionVessel.render(-Math.PI/2,Math.PI/2,0,0,240);
      icon.getContext('2d').drawImage(thumb,4,-21,132,132);
      BrokerArt.preview(icon,id,false,90);
      btn.append(icon,id);strip.append(btn);
      btn.onclick=()=>choose(id,true);
    }
    function choose(id,remember){
      const change=id!==craft;
      craft=id;
      if(remember){
        settings.craft=id;save();chime(330+ids.indexOf(id)*55);
      }
      ExpeditionVessel.setCraft(id);
      canvas.dataset.ship=id;
      strip.setAttribute('aria-label',t('hangar'));
      for(const btn of strip.children){
        btn.setAttribute('aria-pressed',String(btn.dataset.ship===id));
        btn.setAttribute('aria-label',btn.dataset.ship+' · '+t('hull'+btn.dataset.ship));
      }
      $('fleetName').textContent=id+'　'+t('hull'+id);
      $('fleetStyle').textContent=t('attack'+id);
      $('titleFleet').style.setProperty('--signal',FlightCraft.specs[id].color);
      if(change&&settings.motion)canvas.animate([{opacity:.36},{opacity:1}],{duration:300});
      refresh();
    }
    function render(){
      const t=settings.motion?clock:0;
      const az=-.92+.084*Math.sin(t*.29),el=.57+.062*Math.sin(t*.41);
      const roll=-.09+.055*Math.sin(.57*t);
      const size=canvas.width,scale=size/162;
      const cycle=(1-Math.cos(t*.97))*.5;
      const amount=settings.motion?cycle*cycle*(3-2*cycle):.5;
      const hull=ExpeditionVessel.preview(amount,az,el,roll,Math.ceil(size*.88),t);
      const side=120*scale,center=size*.5,cy=center+Math.sin(t*.67)*scale;
      ctx.clearRect(0,0,size,size);
      ctx.drawImage(hull,center-side/2,cy-side/2,side,side);
      // Project the real nozzle positions through the same orthographic camera as the mesh.
      const dx=Math.sin(az),dy=Math.cos(az)*Math.sin(el);
      const color={A:'66,193,255',B:'141,162,255',C:'54,184,255',D:'255,143,52',F:'184,100,255',G:'255,157,44',H:'64,239,212',I:'134,216,255',J:'117,194,255',K:'92,184,255',L:'73,255,225'}[craft];
      ctx.save();ctx.globalCompositeOperation='lighter';
      for(const [x,y,z,r] of ExpeditionVessel.engines){
        const lateral=y*Math.cos(roll)-z*Math.sin(roll),up=y*Math.sin(roll)+z*Math.cos(roll);
        const sx=center+scale*(-x*dx+lateral*Math.cos(az));
        const sy=cy-scale*(x*dy+lateral*dx*Math.sin(el)+up*Math.cos(el));
        const a=scale*r*(1+.037*Math.sin(t*4+y));
        ctx.save();ctx.translate(sx,sy);ctx.rotate(Math.atan2(dy,dx));
        const glow=ctx.createRadialGradient(0,0,0,0,0,a*3.6);
        glow.addColorStop(0,'rgba(232,255,255,.86)');
        glow.addColorStop(.23,'rgba('+color+',.52)');glow.addColorStop(1,'rgba('+color+',0)');
        ctx.fillStyle=glow;ctx.fillRect(-4*a,-4*a,8*a,8*a);
        const length=scale*(craft==='A'?43:32);
        // Overlapping elliptical glow volumes taper into the wake.
        for(const [offset,reach,width,alpha] of [[.32,.66,1.35,.21],[.18,.52,.76,.42],[.08,.28,.4,.59]]){
          ctx.save();ctx.translate(length*offset,0);ctx.scale(reach*length,width*a);
          const plume=ctx.createRadialGradient(0,0,0,0,0,1);
          plume.addColorStop(0,'rgba('+color+','+alpha+')');
          plume.addColorStop(.52,'rgba('+color+','+alpha*.35+')');
          plume.addColorStop(1,'rgba('+color+',0)');
          ctx.fillStyle=plume;ctx.fillRect(-1,-1,2,2);ctx.restore();
        }
        ctx.restore();
      }
      ctx.restore();
    }
    function animate(ms){
      if(ms-last>=48){
        if(Number.isFinite(last))clock+=Math.min(.15,(ms-last)/1000);
        last=ms;render();
      }
      frame=requestAnimationFrame(animate);
    }
    function refresh(){
      cancelAnimationFrame(frame);last=-Infinity;
      if(document.hidden||!$('originFilm').hidden)return;
      const size=Math.min(SceneGraphics?.available?1450:830,Math.max(520,Math.round(canvas.clientWidth*devicePixelRatio)));
      if(canvas.width!==size)canvas.width=canvas.height=size;
      render();
      if(settings.motion&&SceneGraphics?.available)frame=requestAnimationFrame(animate);
    }
    addEventListener('resize',refresh);
    document.addEventListener('visibilitychange',refresh);
    addEventListener('keydown',e=>{
      if(stage.dataset.page!=='home'||e.target===$('originLanguage')||e.altKey||e.ctrlKey||e.metaKey)return;
      if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
      e.preventDefault();
      const n=(ids.indexOf(craft)+(e.key==='ArrowLeft'?-1:1)+ids.length)%ids.length;
      choose(ids[n],true);
      if(strip.contains(document.activeElement))strip.children[n].focus({preventScroll:true});
    });
    return {refresh,localize:()=>choose(craft,false)};
  }

  function show() {
    const stage=$('origin'), menu=$('originMenu'), panel=$('originPanel'), film=$('originFilm');
    $('game').inert=true;
    const cockpit=new Image();
    cockpit.src='assets/slo-cockpit.png';
    stage.hidden=false;
    let selected=menu.firstElementChild, line=0, timer, audio;
    const stars=dust(),fleet=fleetPreview(stage,chime);
    function refresh(){stars();fleet.refresh()}
    function chime(f, duration=.17, volume=.045, delay=0) {
      if (!settings.sound || !window.AudioContext || document.hidden) return;
      audio ??= new AudioContext();
      if (audio.state==='suspended') audio.resume();
      const t=audio.currentTime+delay, gain=audio.createGain(), osc=audio.createOscillator();
      osc.frequency.value=f;
      gain.gain.setValueAtTime(0,t);
      gain.gain.linearRampToValueAtTime(volume,t+Math.min(.12,duration/5));
      gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
      osc.connect(gain).connect(audio.destination);osc.start(t);osc.stop(t+duration);
    }
    function progress() {
      for (const mode of ['cycle','voyage']) {
        const record=read('origin-orbit.'+mode+'.v1'), v=Voyage.restore(record.voyage);
        const hasSave=!!(v.seconds || v.dock || v.completed || v.leg);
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
      selected.removeAttribute('aria-current');
      selected=btn;selected.setAttribute('aria-current','true');
      $('originHint').textContent=btn.titleText || t(btn.dataset.open+'Hint');
    }
    function options() {
      for (const key of ['sound','motion']) {
        const btn=$(key==='sound'?'introSound':'introMotion');
        btn.setAttribute('aria-pressed',settings[key]);
        btn.querySelector('b').textContent=t(settings[key]?'on':'off');
      }
      stage.classList.toggle('still',!settings.motion);
      stars();fleet.localize();
    }
    for (const [id,key] of [['introFx','fx'],['introBgm','bgm']]) {
      const input=$(id);
      input.value=settings[key];input.nextElementSibling.value=input.value;
      input.oninput=()=>{settings[key]=Number(input.value);input.nextElementSibling.value=input.value;save()};
    }
    for (const [id,key] of [['introSound','sound'],['introMotion','motion']]) {
      $(id).onclick=()=>{settings[key]=!settings[key];save();options();chime(554)};
    }
    function home() {
      clearTimeout(timer);
      panel.hidden=film.hidden=true;
      stage.dataset.page='home';
      progress();select(selected);options();selected.focus({preventScroll:true});
    }
    function go(scene) {
      clearTimeout(timer);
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
      chime(498,.14);chime(664,.23,.035,.09);
      for (const f of [65.41,98,146.83,[196,220,174.61,246.94][i]]) chime(f,4.4,.034);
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
      if (page==='voyage'||btn.dataset.saved==='yes') {go(page);return}
      stage.dataset.page=page;
      if (page==='cycle') {
        film.hidden=false;refresh();transmit(0);$('signalNext').focus({preventScroll:true});
      } else {
        chime(392);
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
    $('leaveSignal').onclick=$('toOrigin').onclick=home;
    addEventListener('keydown',e=>{
      if (e.altKey||e.metaKey||e.ctrlKey||e.target===$('originLanguage')) return;
      if (e.key==='Escape') {e.preventDefault();home();return}
      if (!film.hidden) {
        if (e.key===' ') {e.preventDefault();if(!e.repeat)go('cycle')}
        return;
      }
      if (e.key!=='ArrowUp'&&e.key!=='ArrowDown') return;
      e.preventDefault();
      const list=panel.hidden?[...menu.children]:[...panel.querySelectorAll('button,input')].filter(b=>b.getClientRects().length);
      const pos=list.indexOf(panel.hidden?selected:document.activeElement);
      list[(pos+list.length+(e.key==='ArrowUp'?-1:1))%list.length].focus();
      chime(440,.09,.026);
    });
    document.addEventListener('visibilitychange',()=>{
      if (film.hidden) return;
      if (document.hidden) clearTimeout(timer);else transmit(line);
    });
    addEventListener('pageshow',e=>{if(e.persisted)home()});
    home();
  }
  return {title,show,settings,save,translate,t,time,resolveLanguage};
})();
