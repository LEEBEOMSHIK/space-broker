// Slo. Original score and short combat cues synthesized on the game's audio clock.
// Nothing here writes to the simulation, including its random stream.
const BankAudio=(()=>{
  const frequency=n=>440*2**((n-69)/12);
  const bars=[[38,53,57,64],[38,53,57,60],[34,53,57,62],[34,50,53,60],
    [41,53,57,60],[36,52,55,62],[31,50,53,57],[33,52,55,61]];
  const melody=[74,76,77,81,79,76,74,69,72,77,76,74,70,72,69,64];
  function create(ctx){
    const bus=(value,out)=>{
      const node=ctx.createGain();node.gain.value=value;node.connect(out);return node;
    };
    const limiter=ctx.createDynamicsCompressor();
    limiter.threshold.value=-13;limiter.knee.value=8;limiter.ratio.value=7;
    limiter.attack.value=.003;limiter.release.value=.18;
    limiter.connect(ctx.destination);
    const master=bus(0,limiter),effects=bus(.84,master),music=bus(.55,master);
    const bed=bus(1,music),echo=ctx.createDelay(1);
    echo.delayTime.value=.39;echo.connect(bus(.24,bed));
    const texture=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),pcm=texture.getChannelData(0);
    let seed=71;
    for(let i=0;i<pcm.length;i++){seed=Math.imul(1664525,seed)+1013904223|0;pcm[i]=seed/2147483648}
    function note(out,at,shape,from,to,duration,level,attack=.005,sustain=0,send=false){
      const env=bus(0,out);
      if(send)env.connect(echo);
      const gain=env.gain;
      gain.setValueAtTime(0,at);gain.linearRampToValueAtTime(level,at+attack);
      if(sustain)gain.setValueAtTime(level*.78,at+attack+sustain);
      gain.exponentialRampToValueAtTime(.0001,at+duration);
      let src,freq;
      if(shape==='noise'){
        src=ctx.createBufferSource();src.buffer=texture;
        const filter=ctx.createBiquadFilter();filter.type='bandpass';filter.Q.value=1.2;
        src.connect(filter);filter.connect(env);freq=filter.frequency;
      }else{
        src=ctx.createOscillator();src.type=shape;src.connect(env);freq=src.frequency;
      }
      freq.setValueAtTime(from,at);freq.exponentialRampToValueAtTime(to,at+duration);
      src.start(at);src.stop(at+duration+.01);
    }
    // Short lookahead lets the percussion change on the next beat, without
    // delaying any impact to the music grid.
    const step=60/114/4;
    let next=0,index=0,running=false,oldMode,oldChief,lastDuck=-1;
    function score(b,at,i){
      const s=b.swarm,chief=s.chief,combat=b.mode==='combat',bar=Math.floor(i/16);
      const n=i%16,[root,...chord]=bars[bar%8];
      const lead=(midi,len,vol,shift=0)=>note(bed,at,'sine',frequency(midi)+shift,frequency(midi),len,vol,.012,0,true);
      if(n===0){
        for(const pitch of chord){
          const f=frequency(pitch);
          note(bed,at,'triangle',f*.998,f,step*21,.057,.28,1.15,true);
          note(bed,at,'sine',f*1.003,f*1.004,step*19,.044,.31,.9);
        }
        if(!combat)lead(chord[2]+12,1.8,.058);
      }
      if(!combat)return;
      const bass=frequency(root);
      if([0,6,8,14].includes(n)||chief&&n%4===0){
        const f=bass*(n===6?1.5:n===14?2:1);
        note(bed,at,'triangle',f*1.015,f,.46,.135,.009,.055);
      }
      if(n===0||n===8||n===11||chief&&n%4===0){
        note(bed,at,'sine',137,39,.23,.31,.003);
        note(bed,at,'noise',1500,320,.053,.079);
      }
      if(n===4||n===12){
        note(bed,at,'noise',2800,910,.21,.115);
        note(bed,at,'triangle',210,124,.13,.080);
      }
      if(n%4===2||s.wave>0&&n%2===0||chief&&n>11){
        note(bed,at,'noise',7400,5200,n===14?.13:.065,n%4===2?.075:.038);
      }
      if(n===2||n===10&&bar%2||n===13&&bar%4===3)
        lead(melody[(bar*2+(n===2?0:1))%16],.87,.049,1);
      if((s.wave>=2||chief||bar%4===3)&&n%2===1){
        const p=chord[[0,2,1,2,0,1,2,1][n>>1]]+(chief?12:0);
        note(bed,at,'triangle',frequency(p),frequency(p),.34,chief?.062:.047,.011);
      }
    }
    function duck(strength=.52){
      const t=ctx.currentTime;
      if(t-lastDuck<.065)return;
      lastDuck=t;
      bed.gain.cancelScheduledValues(t);
      bed.gain.setTargetAtTime(strength,t,.011);
      bed.gain.setTargetAtTime(1,t+.052,.064);
    }
    const impacts=bus(1,effects);
    const track=SloSoundtrack.create(ctx,bed,impacts,duck);
    let lastCombo=-1,lastPickup=-1;
    function cue(id,side=0){
      if(!running)return;
      const t=ctx.currentTime;
      if(id==='combo'){
        if(t-lastCombo<.25)return;
        lastCombo=t;
        if(track.effect('combo')){duck(.63);return}
      }
      if(id==='pickup'){
        if(t-lastPickup<.16)return;
        lastPickup=t;
      }
      if(id==='rush'||id==='wave'){
        // Reserve space for a directional warning even during a string of kills.
        impacts.gain.cancelScheduledValues(t);
        impacts.gain.setTargetAtTime(.54,t,.012);
        impacts.gain.setTargetAtTime(1,t+.34,.096);
        duck(.48);
      }
      const pan=ctx.createStereoPanner();
      pan.pan.value=Math.min(.8,Math.max(-.8,side));pan.connect(effects);
      const tone=(shape,f,g,len,amp,delay=0)=>note(pan,t+delay,shape,f,g,len,amp);
      switch(id){
        case 'pickup':
          tone('sine',830,850,.09,.027);tone('sine',1245,1255,.12,.022,.045);return;
        case 'wave':
          tone('triangle',392,784,.18,.245);tone('sine',523,1046,.23,.26,.13);
          tone('noise',350,1850,.6,.18);break;
        case 'rush':
          for(const delay of [0,.15,.30])tone('triangle',375,143,.19,.255,delay);
          tone('noise',620,118,.74,.27);break;
        case 'slamWarn':
          tone('noise',165,2650,1.17,.46);
          for(const delay of [0,.38,.70,.95])tone('triangle',145+delay*140,74,.2,.31,delay);
          break;
        case 'slamHit':
          tone('sine',176,33,1.13,.93);tone('noise',2810,96,.8,.87);
          tone('triangle',135,47,.57,.53,.016);tone('noise',760,109,1.0,.49,.091);
          break;
        case 'crownRush':
          tone('noise',1820,111,.56,.69);tone('sine',199,53,.44,.47);break;
        case 'crownWave':
          tone('noise',520,2270,.54,.57);tone('noise',2340,140,.92,.48,.16);
          tone('sine',163,56,.48,.44);break;
        case 'arrival':
          tone('noise',97,690,.86,.57);tone('triangle',44,93,.76,.31);
          tone('sine',163,35,1.63,.78,.48);tone('noise',1640,86,1.67,.74,.49);
          for(const f of [122,125,184])tone('triangle',f,f*.61,2.2,.15,.55);
          break;
        case 'rupture':
          tone('noise',1900,5900,.27,.5);
          for(let i=0;i<6;i++){
            tone('triangle',740+231*i,370+117*i,.31,.13,.04*i);
            tone('noise',4800,750,.16,.42,.045*i);
          }
          tone('sine',188,36,1.14,.81,.22);tone('noise',1260,88,1.31,.84,.22);
          tone('triangle',311,65,.93,.28,.24);break;
        case 'chief':
          tone('triangle',125,42,1.2,.22);tone('sine',149,72,.96,.15,.05);
          tone('noise',2300,190,.82,.20);break;
        case 'combo':
          lastCombo=t;tone('sine',124,36,.29,.29);tone('noise',3680,230,.22,.23,.023);
          tone('triangle',920,187,.14,.1,.07);break;
        case 'shieldHit':
          tone('sine',440,166,.18,.25);tone('triangle',854,386,.2,.09,.02);
          tone('noise',2600,460,.19,.29);break;
        case 'suitHit':
          tone('sine',128,34,.36,.39);tone('noise',920,170,.29,.4);
          tone('triangle',218,102,.18,.2,.07);break;
        case 'won': case 'fallen':
          (id==='won'?[50,57,65,69]:[45,50,57]).forEach((p,i)=>tone('triangle',frequency(p),frequency(p),.88,.14,i*.105));break;
        case 'lost':
          tone('triangle',176,44,1.3,.19);break;
      }
      duck(.55);
    }
    function update(b,enabled){
      const t=ctx.currentTime,play=!!(enabled&&b?.swarm);
      if(running!==play){
        running=play;master.gain.setTargetAtTime(play?1:0,t,.014);
        if(play)next=t+.025;
      }
      const recorded=track.update(b,play);
      if(!play)return;
      if(oldMode!==b.mode){
        if(b.mode==='combat'||b.mode==='ready'){index=0;next=t+.025}
        if(b.mode==='won'||b.mode==='lost')cue(b.mode);
        oldMode=b.mode;
      }
      if(b.swarm.chief&&oldChief!==b.swarm.chief)cue(b.swarm.chief.chief?.final?'arrival':'chief');
      oldChief=b.swarm.chief;
      if(recorded)return;
      if(next<t)next=t+.01;
      while(next<t+.145){score(b,next,index++);next+=step}
    }
    function levels(fx,bgm){
      effects.gain.setTargetAtTime(fx,ctx.currentTime,.02);
      music.gain.setTargetAtTime(bgm,ctx.currentTime,.02);
    }
    function hit(info){
      const played=track.hit(info);
      if(!running)return played;
      const {chief,exposed,armor,melee,kill}=info;
      const t=ctx.currentTime,accent=chief?1:melee?.68:kill?.55:.39;
      const pitch=1+.073*Math.sin(t*41);
      const layer=(wave,f,end,len,gain,delay=0)=>note(impacts,t+delay,wave,f*pitch,end,len,gain*accent,.001);
      layer('noise',armor||chief?4920:2960,640,.062,.69);
      layer('triangle',melee?265:385,76,.093,.29);
      layer('sine',exposed?207:154,chief?41:58,chief?.28:.155,exposed?.8:.59,.009);
      if(chief){
        layer('noise',exposed?1570:2910,184,.26,.51,.014);
        for(const f of exposed?[420,850,1250]:[876,1341,2187])
          layer('sine',f,f*.76,.25,.103,.008);
        layer('triangle',exposed?126:168,61,.23,.24,.045);
      }
      return played;
    }
    return {effects,update,levels,cue,duck,hit,effect:track.effect,ready:track.ready};
  }
  return {create};
})();
