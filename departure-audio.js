// Departure score and hardware cues. One shared clock for all music stems.
// The game owns the AudioContext and volume settings, including in the chart.
const DepartureAudio=(()=>{
  const takes=['easy','normal','hard','advance','back','engage','release','chart','course','launch','tick','wake','board',...'ABCDFGHIJKL','focus','open','close','tune'];
  let ctx,master,fx,music,pulse,overture,duck,bank,stems,enabled=false,visible=false;
  let stage='',risk=0,voices=[],cursor=0,started=0,pending,lastTick=-1;
  let toggle,files,lastHull,bgmLevel=.55,epilogueLevel=1;
  const surfaceScenes=new Set(['descent','ascent','shore','market']);
  let atmosphere,ventilation;
  function airPlant(active){
    if(active===!!ventilation)return;
    const t=ctx.currentTime;
    if(active){
      const gain=bus(fx,0);
      gain.gain.setTargetAtTime(.058,t,.42);
      const motors=[58,116,117.2,173.5].map((hz,i)=>{
        const motor=ctx.createOscillator();
        motor.frequency.value=hz;
        motor.connect(bus(gain,[1,.61,.34,.18][i]));motor.start(t);return motor;
      });
      ventilation={gain,motors};
    }else{
      ventilation.gain.gain.setTargetAtTime(0,t,.055);
      for(const motor of ventilation.motors){
        motor.frequency.setTargetAtTime(35,t,.14);motor.stop(t+.48);
      }
      ventilation=null;
    }
  }
  function prepare(){
    if(files)return;
    const names=['nav-brass','departure','departure-pulse'];
    if(stage==='title'||surfaceScenes.has(stage))names.push('orbital-dawn');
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
    bgmLevel=bgm;
    music.gain.setTargetAtTime(bgmLevel*epilogueLevel,ctx.currentTime,.015);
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
    airPlant(stage==='lifeSupport'&&enabled&&visible);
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
    const shore=stage==='shore'||stage==='market';
    const bed=stage==='blackout'?.065:stage==='lifeSupport'?.32:shore?(stems[2]?.09:.38):stage==='descent'?.46:stage==='ascent'?.64:stage==='call'?.38:.84;
    voices[0].gain.gain.setTargetAtTime(inTitle?0:bed,t,.34);
    overture.gain.setTargetAtTime(inTitle?1.07:shore?(stage==='market'?.32:.44):stage==='prologue'?.48:stage==='station'?.27:0,t,.42);
    const layer=stage==='ascent'?.52:stage==='launch'?1.18:stage==='chart'?.74:stage==='crossing'?.58:stage==='contracts'?.2:0;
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
  // Reuse the score's clock across touchdown, conversation and lift-off.
  // Wind and turbines share the effects fader, independently of the score.
  function surface(next,g){
    if(next||surfaceScenes.has(stage))scene(next);
    if(!ctx||!enabled||!visible||!next){
      atmosphere?.stop();atmosphere=null;return;
    }
    if(!atmosphere)atmosphere=airAndDrive();
    atmosphere.update(next,g);
  }
  let windBuffer;
  function airAndDrive(){
    const now=ctx.currentTime;
    if(!windBuffer){
      windBuffer=ctx.createBuffer(2,ctx.sampleRate*4,ctx.sampleRate);
      let seed=7641;
      for(let ch=0;ch<2;ch++){
        const samples=windBuffer.getChannelData(ch);
        for(let i=0;i<samples.length;i++){
          seed=(Math.imul(seed,1664525)+1013904223)>>>0;
          samples[i]=seed/2147483648-1;
        }
      }
    }
    const master=bus(fx,0),wind=bus(master,0),drive=bus(master,0);
    const air=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
    air.buffer=windBuffer;air.loop=true;
    filter.type='lowpass';filter.Q.value=.52;
    air.connect(filter);filter.connect(wind);
    const rotors=['sine','triangle'].map((type,i)=>{
      const osc=ctx.createOscillator();osc.type=type;osc.connect(bus(drive,i?.33:1));return osc;
    });
    const sources=[air,...rotors];
    for(const s of sources)s.start(now);
    master.gain.setTargetAtTime(1,now,.18);
    let last=-1,previous;
    return {
      update(mode,g){
        const t=ctx.currentTime;
        if(previous===mode&&t-last<.045)return;
        if(previous&&previous!==mode){
          if(mode==='shore'&&['ascent','descent'].includes(previous))cue('board');
          if(mode==='market')cue('open');
          if(mode==='ascent'&&previous==='shore')cue('wake');
        }
        previous=mode;last=t;
        const flying=mode==='descent'||mode==='ascent';
        const power=flying?Math.min(1,Math.max(0,g?.main||0,(g?.lift||0)/11.4)):0;
        const rush=flying?Math.min(1,(g?.plasma||0)+Math.abs(g?.landingSpeed||0)/90):0;
        filter.frequency.setTargetAtTime(flying?310+1550*rush+390*power:1250,t,.2);
        wind.gain.setTargetAtTime(flying?.11+.23*rush+.16*power:mode==='market'?.044:.085,t,.19);
        drive.gain.setTargetAtTime(flying?.036+.11*power:0,t,.13);
        rotors[0].frequency.setTargetAtTime(38+34*power,t,.14);
        rotors[1].frequency.setTargetAtTime(77+70*power,t,.2);
      },
      stop(){
        const t=ctx.currentTime;
        master.gain.setTargetAtTime(0,t,.045);
        for(const s of sources)s.stop(t+.32);
      }
    };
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
  // Leave room for a received message without restarting the music clock.
  function epilogue(kind,page){
    if(!music)return;
    const t=ctx.currentTime;
    const voice=kind==='visit'?page===1:page===2;
    music.gain.cancelScheduledValues(t);
    epilogueLevel=!kind?1:voice?.24:kind==='visit'?.48:.64;
    music.gain.setTargetAtTime(bgmLevel*epilogueLevel,t,.24);
    if(kind&&page===0)cue(kind==='visit'?'tune':'open');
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
  return {connect,levels,update,scene,surface,cue,epilogue,mount,buttonState,bind(fn){toggle=fn},get connected(){return !!ctx},get flying(){return stage==='launch'}};
})();
