// Stereo music loops and impact bank produced by tools/render-slo-audio.cjs.
// Only requested for the bank defence trial. Keep simulation and audio randomness separate.
const SloSoundtrack=(()=>{
  const groups=['wet','crack','plate','splash','shatter','blade','smash','pulse','heavy','scatter','electric','ring','burst','block'];
  const paths={battle:'escape-velocity',boss:'undertow',samples:'slo-impacts'};
  let files;
  function preload(){
    if(files)return files;
    files=Object.entries(paths).map(async ([key,name])=>{
      try{
        const response=await fetch('assets/audio/'+name+'.ogg');
        if(response.ok)return [key,await response.arrayBuffer()];
      }catch{} // The synthesizer still works offline when the media server is unavailable.
      return [key,null];
    });
    return files;
  }
  function create(ctx,bed,effects,duck){
    const buffers={},previous={},cursors={};
    let state=3782,current=null,section=null,lastHit=-1,pick=0;
    const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
    const ready=Promise.all(preload().map(async file=>{
      const [key,data]=await file;
      if(data)try{buffers[key]=await ctx.decodeAudioData(data.slice(0))}catch{}
    }));
    const filter=ctx.createBiquadFilter();
    filter.type='lowpass';filter.frequency.value=18000;filter.connect(bed);
    function stop(t){
      if(!current)return;
      const {source,amp,start,key,offset}=current;
      cursors[key]=(offset+Math.max(0,t-start))%source.buffer.duration;
      amp.gain.setTargetAtTime(0,t,.065);source.stop(t+.38);current=null;
    }
    function update(b,play){
      const t=ctx.currentTime;
      if(!play){stop(t);return false}
      const mode=b.mode==='combat'&&b.swarm.chief?'boss':b.mode;
      const key=mode==='boss'&&buffers.boss?'boss':'battle';
      if(!buffers[key])return false;
      if(section!==mode||!current){
        const quiet=mode!=='combat'&&mode!=='boss';
        filter.frequency.setTargetAtTime(quiet?620:18500,t,quiet?.18:.045);
        if(mode==='ready')cursors.battle=0;
        const entering=section!==mode&&(mode==='boss'||mode==='combat'&&section==='ready');
        const rejoin=section==='boss'&&mode==='combat';
        section=mode;
        if(current?.key!==key||entering){
          stop(t);
          // Drop on a downbeat. Rejoin the normal track at its next two-bar phrase.
          const unit=8*60/168;
          const downbeat=mode==='boss'?[0,0,4,12][b.swarm.wave]*unit:0;
          const offset=entering?downbeat:rejoin?
            Math.ceil((cursors[key]||0)/unit)*unit%buffers[key].duration:(cursors[key]||0);
          const source=ctx.createBufferSource(),amp=ctx.createGain();
          source.buffer=buffers[key];source.loop=true;
          amp.gain.setValueAtTime(0,t);source.connect(amp);amp.connect(filter);
          source.start(t,offset);current={source,amp,key,start:t,offset};
        }
        current.amp.gain.setTargetAtTime(quiet?.36:mode==='boss'?.86:.79,t,quiet?.16:.012);
      }
      return true;
    }
    function sample(name,level,side=0,speed=1,delay=0){
      if(!buffers.samples)return false;
      const t=ctx.currentTime+delay,source=ctx.createBufferSource(),amp=ctx.createGain(),pan=ctx.createStereoPanner();
      let index=Math.floor(rand()*6);
      if(previous[name]===index)index=(index+1+Math.floor(rand()*5))%6;
      previous[name]=index;
      source.buffer=buffers.samples;source.playbackRate.value=speed*(.958+rand()*.084);
      amp.gain.value=level*(.91+rand()*.13);
      pan.pan.value=Math.max(-.77,Math.min(.77,side));
      source.connect(amp);amp.connect(pan);pan.connect(effects);
      source.start(t,.75*(groups.indexOf(name)*6+index));
      source.stop(t+.725/source.playbackRate.value);
      return true;
    }
    function hit(info){
      if(!buffers.samples)return false;
      const {liquid,armor,kill,melee,chief,side,chain,exposed}=info;
      const clustered=ctx.currentTime-lastHit<.15;
      lastHit=ctx.currentTime;
      const vol=(clustered?.68:1)*(chief?1.12:1);
      const name=chief?(exposed?'shatter':'plate'):armor?'plate':liquid?(kill?'splash':'wet'):(kill?'shatter':'crack');
      sample(name,vol*(armor?.56:melee?.63:.77),side,chief?.8:chain?1.18:1,clustered&&!chief?rand()*.015:0);
      if(!armor&&(melee||chief||exposed))sample('smash',vol*(exposed?.73:.54),side*.6,melee?.9:1.1,.006);
      if(!armor&&exposed)sample('electric',.34,-side*.65,1.28,.044);
      duck(exposed?.48:chief?.57:.77);
      return true;
    }
    function effect(id,weapon,enhanced){
      switch(id){
        case 'crush':sample('smash',.76,0,.66);return sample('plate',.38,0,.72,.055);
        case 'bloom':sample('burst',.6,0,.71);return sample('splash',.38,.16,.86,.035);
        case 'pulse':
          if(weapon==='prism'){sample('shatter',.27,-.22,1.48);return sample('electric',.38,.17,1.38)}
          if(weapon==='nova'){sample('heavy',.51,0,.78);return sample('ring',.26,.1,.65)}
          return sample(weapon==='scatter'?'scatter':enhanced?'heavy':'pulse',enhanced?.50:.48,0,enhanced?.92:1);
        case 'swing':
          if(weapon==='moon'){sample('blade',.44,.35,1.34,.10);return sample('blade',.48,-.35,1.2,.37)}
          if(weapon==='gravity')return sample('blade',.52,0,.62,.32);
          return sample('blade',.35,++pick%2?.29:-.29,enhanced?.86:1.04);
        case 'spark':return sample('electric',.33,.12,1.19);
        case 'resonate':return sample('ring',.54,0,.81);
        case 'deflect':return sample('block',.67);
        case 'combo':return sample('burst',.44,0,.83);
        case 'echo':return sample('scatter',.47,.13,1.24);
        default:return false;
      }
    }
    return {update,effect,hit,ready};
  }
  return {create,preload};
})();
