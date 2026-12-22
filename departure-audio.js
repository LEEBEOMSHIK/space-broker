// Departure score and hardware cues. One shared clock for all music stems.
// The game owns the AudioContext and volume settings, including in the chart.
const DepartureAudio=(()=>{
  const takes=['easy','normal','hard','advance','back','engage','release','chart','course','launch','tick','wake','board',...'ABCDFGHIJKL','focus','open','close','tune'];
  let ctx,master,fx,music,pulse,overture,duck,bank,stems,enabled=false,visible=false;
  let stage='',risk=0,voices=[],cursor=0,started=0,pending,lastTick=-1;
  let toggle,files,lastHull;
  function prepare(){
    if(files)return;
    const names=['nav-brass','departure','departure-pulse'];
    if(stage==='title')names.push('orbital-dawn');
    files=names.map(async name=>{
      try{
        const result=await fetch('assets/audio/'+name+'.ogg'+(name==='nav-brass'?'?v=dawn1':''));
        if(result.ok)return await result.arrayBuffer();
      }catch{} // A missing audio file must not block departure.
    });
  }
  function bus(target,level){
    const node=ctx.createGain();node.gain.value=level;node.connect(target);return node;
  }
  function connect(context){
    if(ctx||!stage)return;
    ctx=context;prepare();
    master=bus(ctx.destination,0);fx=bus(master,.84);music=bus(master,.55);
    duck=bus(music,1);pulse=bus(duck,0);overture=bus(duck,0);
    master.gain.value=enabled&&visible?1:0;
    const decode=async file=>{
      try{const raw=await file;if(raw)return await ctx.decodeAudioData(raw)}catch{}
    };
    decode(files[0]).then(b=>{
      bank=b;
      if(bank&&pending&&ctx.currentTime-pending.time<.6)cue(pending.id,pending.value);
      pending=null;
    });
    Promise.all(files.slice(1).map(decode)).then(parts=>{
      stems=parts;sync();
    });
  }
  function levels(effects,bgm){
    if(!ctx)return;
    fx.gain.setTargetAtTime(effects,ctx.currentTime,.015);
    music.gain.setTargetAtTime(bgm,ctx.currentTime,.015);
  }
  function sync(){
    if(!ctx)return;
    const t=ctx.currentTime;
    const play=stage&&visible&&enabled;
    if(!play&&voices.length){
      cursor=(cursor+t-started)%stems[0].duration;
      for(const {source,gain} of voices){
        gain.gain.setTargetAtTime(0,t,.16);source.stop(t+.86);
      }
      voices=[];
    }
    if(!play||!stems?.[0])return;
    const inTitle=stage==='title'&&!!stems[2];
    if(!voices.length){
      overture.gain.value=inTitle?1.07:0;
      started=t;
      stems.forEach((buffer,index)=>{
        if(!buffer)return;
        const source=ctx.createBufferSource(),gain=bus([duck,pulse,overture][index],0);
        source.buffer=buffer;source.loop=true;source.connect(gain);
        gain.gain.setTargetAtTime(index===0&&inTitle?0:.84,t,.09);
        source.start(t,cursor);voices.push({source,gain});
      });
    }
    // The title has a full arrangement. Hand the same bar to the chart strings.
    voices[0].gain.gain.setTargetAtTime(inTitle?0:.84,t,.34);
    overture.gain.setTargetAtTime(inTitle?1.07:0,t,.42);
    const layer=stage==='launch'?1.18:stage==='chart'?.74:stage==='contracts'?.2:0;
    pulse.gain.setTargetAtTime(Math.min(1.4,layer+(stage==='difficulty'?0:risk*.063)),t,.16);
  }
  function update(on,foreground){
    if(enabled===on&&visible===foreground)return;
    enabled=on;visible=foreground;
    if(ctx)master.gain.setTargetAtTime(on&&foreground?1:0,ctx.currentTime,.012);
    if(!on||!foreground)pending=null;
    sync();
  }
  function scene(next,points=0){
    if(stage===next&&risk===points)return;
    stage=next;risk=points;
    if(stage)prepare();
    sync();
  }
  function cue(id,value=0){
    if(!enabled||!ctx||!visible)return;
    const t=ctx.currentTime;
    if(!bank){pending={id,value,time:t};return}
    if(id==='tick'&&t-lastTick<.085)return;
    if(id==='tick')lastTick=t;
    if(stage==='title'){
      id=({tick:'focus',advance:'open',back:'close',course:'tune'})[id]||id;
    }
    const slot=takes.indexOf(id);
    if(slot<0)return;
    const sound=ctx.createBufferSource();
    sound.buffer=bank;
    // Larger contracts have a heavier lock. Do not change the score's tuning.
    if(id==='engage'||id==='release')sound.playbackRate.value=2**([0,5,0,-3,-7][value]/12);
    const launch=id==='launch',light=id==='tick'||id==='focus';
    const hangar=slot>=takes.indexOf('wake');
    const trim=bus(fx,hangar?(id==='board'?.59:light?.54:.48):launch?.68:light?.46:.69);
    if(id.length===1){
      if(lastHull)lastHull.gain.setTargetAtTime(0,t,.045);
      lastHull=trim;
    }
    sound.connect(trim);sound.start(t,slot*2.5,2.49);
    if(!light&&!hangar){
      duck.gain.cancelScheduledValues(t);
      duck.gain.setTargetAtTime(launch?.24:.62,t,.018);
      duck.gain.setTargetAtTime(1,t+(launch?.8:.15),.24);
    }
  }
  function buttonState(){
    for(const b of document.querySelectorAll('[data-nav-audio]')){
      b.setAttribute('aria-pressed',String(Origin.settings.sound));
      b.title=Origin.t('sound')+' '+Origin.t(Origin.settings.sound?'on':'off');
      b.setAttribute('aria-label',b.title);
    }
  }
  function mount(root){
    const b=document.createElement('button');
    b.type='button';b.dataset.navAudio='';
    b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.7"><path d="M3 9H7L12 5V19L7 15H3Z"/><path class="audible" d="M15 8Q19 12 15 16M18 5Q25 12 18 19"/><path class="silent" d="M16 9L22 15M22 9L16 15"/></svg>';
    b.onclick=()=>toggle();
    (root.querySelector('.nav-brand')||root).append(b);buttonState();
  }
  return {connect,levels,update,scene,cue,mount,buttonState,bind(fn){toggle=fn},get connected(){return !!ctx},get flying(){return stage==='launch'}};
})();
