// Orbit-only mixer. See tools/render-orbit-audio.cjs for the score and take order.
const OrbitAudio=(()=>{
  const groups=['counter','nova','shear','snap','rupture','impact','ripple','pierce','rush','break',
    'tune','resonate','chime','discharge','ratchet','surge','sear','salvage','crush'];
  // Gain, minimum spacing and music level at impact. A group of rocks shattering
  // on one simulation tick must not drown out the intercept or a shield alert.
  const cues={
    counter:[.94,.06,.44],nova:[.76,.09,.54],shear:[.91,.045,.49],snap:[.79,.046,.62],
    rupture:[1,.084,.35],impact:[.77,.1,.52],ripple:[.47,.07,.8],pierce:[.55,.063,.72],
    rush:[.65,.16,.76],break:[.36,.09,.91],hit:[.24,.063,1],pop:[.26,.064,1],
    tune:[.31,.31,1],resonate:[.78,.12,.58],chime:[.44,.065,.78],
    discharge:[.54,.058,.86],ratchet:[.47,.045,.83],surge:[.75,.66,.51],sear:[.46,.106,.77],
    salvage:[.84,.33,.55],crush:[.78,.097,.57]
  };
  // Each entry pairs a direct transient with one quieter tail from the orbit bank.
  // Keep the tail under the primary cue's cooldown and music duck.
  const timbres={
    A:{rush:[1.18,'shear',1.26,.021],snap:[1.14,'counter',.83,.053],counter:[1.04,'nova',.82,.032]},
    C:{surge:[1.09,'discharge',.82,.04],sear:[1.08,'ratchet',1.28,.013]},
    D:{salvage:[.77,'resonate',.61,.04],crush:[.66,'impact',.79,.026]},
    F:{nova:[.78,'resonate',.72,.067],chime:[.68,'impact',.72,.026]},
    G:{discharge:[1.29,'rush',1.45,.018],ratchet:[1.38,'pierce',1.34,.009],sear:[1.48,'shear',1.23,.025]},
    H:{surge:[.89,'snap',1.21,.006],sear:[.8,'counter',.88,.037]},
    I:{ripple:[.68,'salvage',.84,.008],crush:[.78,'ripple',.64,.049]},
    J:{shear:[1.16,'chime',1.24,.024],sear:[1.34,'shear',1.52,.027]},
    K:{snap:[.73,'impact',.88,.012],discharge:[.83,'snap',.79,.008],ratchet:[.82,'impact',1.12,.01],crush:[.70,'counter',.82,.046]},
    L:{resonate:[1.27,'tune',1.62,.061],chime:[1.43,'ripple',1.29,.045]}
  };
  // Player battery: launch / contact, then optional stages driven by the
  // actual volley. [weapon-takes slot, speed, gain, delay (ms), stereo pan].
  // A collision never schedules a new launch, even on a piercing round.
  const batteries={
    A:{fire:[[0,.83,.8,0,-.58],[22,1.12,.63,48,.6]],hit:[[28,.78,.88],[69,.86,.51,82,.35]]},
    B:{fire:[[60,.82,.72],[59,1.27,.48,48,-.48],[61,1.48,.39,122,.48]],hit:[[35,1.28,.52],[59,.91,.51,43]],
       2:[[9,.84,.48],[57,1.26,.31,58]]},
    C:{fire:[[50,.81,.85],[52,1.31,.29,39,.12],[51,1.42,.26,10]],hit:[[58,1.08,.58],[64,1.25,.27,13]]},
    D:{fire:[[56,.61,.95],[66,.9,.58,7],[7,.83,.54,247,.25]],hit:[[64,.73,.71],[45,.77,.59,26]]},
    F:{fire:[[54,.8,.91],[44,.61,.57,97]],hit:[[62,.74,.78],[67,.93,.53,110]],
       2:[[39,.69,.72],[54,1.24,.28,51]]},
    G:{fire:[[56,1.32,.78,0,-.6],[50,1.21,.75,55,.6],[8,1.55,.41,105]],hit:[[64,1.43,.55],[58,.9,.4,20]]},
    H:{fire:[[51,.74,1],[56,.96,.52,4],[52,.67,.44,284,-.31]],hit:[[59,.65,.78],[38,.91,.66,22]],
       2:[[51,1.16,.72,0,.33],[60,.72,.51,56]]},
    I:{fire:[[66,.72,.82],[53,.88,.54,17,-.68],[53,1.06,.54,36,.68]],hit:[[46,.94,.62],[34,1.07,.42,32]]},
    J:{fire:[[57,.71,.83,0,-.65],[11,.84,.72,64,.65]],hit:[[65,.84,.74],[36,.76,.6,42]]},
    K:{fire:[[56,.95,.82],[52,1.2,.34,12]],hit:[[58,.76,.54],[60,.8,.45,24]],
       2:[[50,.77,.84],[56,1.08,.52,7]],3:[[51,.94,.94],[66,1.08,.46,16]],4:[[67,.76,.78],[62,1.1,.57,54]]},
    L:{fire:[[53,1.46,.6,0,-.5],[8,1.41,.55,48,.5],[52,1.39,.61,118,.29],[8,1.54,.52,183,-.41]],
       hit:[[61,1.24,.61],[29,1.28,.48,21]]}
  };
  // On-board audio feedback. Cache short PCM voices in the AudioContext's
  // own sample rate. Local noise never consumes the simulation RNG.
  const voices={
    slug:[.19,.052,.82,.95],twin:[.23,.062,.81,.9],rail:[.59,.19,.86,.72],
    missile:[.92,.20,.93,.70],detonate:[.81,.14,.92,.62],
    laser:[.33,.095,.52,.89],sustain:[.97,.42,.77,.70],
    windup:[1.12,.38,.61,.84],sweep:[1.48,.48,.79,.63],
    latch:[.79,.35,.73,.89],salvo:[.54,.108,.83,.72],
    orbit:[1.12,.38,.65,.86],gravity:[2.15,.5,.77,.72],
    dart:[.36,.083,.69,.86],rift:[.51,.085,.69,.86],bomb:[.4,.095,.78,.84]
  };
  function synth(ctx,name,take){
    const rate=ctx.sampleRate,n=Math.ceil(voices[name][0]*rate);
    const clip=ctx.createBuffer(1,n,rate),out=clip.getChannelData(0);
    let seed=4839+take*17239;
    function layer(at,len,amp,attack,render){
      const offset=Math.round(at*rate),count=Math.min(n-offset,Math.round(len*rate));
      for(let i=0;i<count;i++){
        const t=i/rate,u=i/count;
        const env=Math.min(1,t/attack)*Math.min(1,(1-u)*9);
        out[i+offset]+=render(t,u)*amp*env;
      }
    }
    function tone(at,len,lo,hi,amp,decay=4,attack=.001,mod=0){
      let phase=0;
      layer(at,len,amp,attack,(t,u)=>{
        phase+=6.2831853*lo*Math.pow(hi/lo,u)/rate;
        return Math.sin(phase+mod*Math.sin(phase*1.97))*Math.exp(-u*decay);
      });
    }
    function air(at,len,lo,hi,amp,decay=5,rise=.001){
      let a=0,b=0;
      const l=1-Math.exp(-6.2831853*lo/rate),h=1-Math.exp(-6.2831853*hi/rate);
      layer(at,len,amp,rise,(t,u)=>{
        const sample=((seed=Math.imul(seed,1664525)+1013904223)|0)/2147483648;
        a+=l*(sample-a);b+=h*(sample-b);
        return (b-a)*Math.exp(-u*decay);
      });
    }
    function crack(t,v){
      air(t,.05,1250,11900,1.2*v,5,.0003);
      air(t,.026,480,5400,.91*v,6,.0003);
      tone(t+.002,.135,187,53,.64*v,4,.0007,.33);
      air(t+.007,.118,168,2850,1.3*v,4);
      air(t+.056,.033,2600,8700,.42*v);
      tone(t+.056,.058,1210,950,.115*v,4,.001,.5);
    }
    switch(name){
      case 'slug':
        crack(0,.96);air(.002,.102,350,3900,1.6,5);
        tone(.018,.15,108,67,.45,4,.001,1.6);break;
      case 'twin':crack(0,.85);crack(.045,.76);break;
      case 'rail':
        tone(0,.068,420,3250,.36,1,.002,.28);crack(.013,.85);
        tone(.024,.29,1930,135,.29,4,.001,1.08);
        air(.013,.24,640,5800,1.26,3);tone(.016,.29,127,57,.38,3,.002,1.2);
        tone(.031,.47,114,38,.54,4);air(.043,.46,380,3620,.8,5);break;
      case 'missile':
        air(0,.074,1100,8400,1.15);tone(.002,.16,235,48,.54,5,.001,.6);
        air(.035,.72,60,1450,2.38,3.4,.052);air(.07,.81,1300,9700,.53,3,.11);
        tone(.042,.45,61,205,.52,2.8,.03,.67);
        air(.15,.74,180,2200,1.98,2.8,.13);
        tone(.072,.29,470,1200,.07,1,.07,.22);tone(.361,.52,1200,420,.042,3);break;
      case 'detonate':
        air(0,.16,700,7800,1.3);air(.015,.77,30,865,2.8,4);
        tone(0,.45,132,30,.85,4,.002,.8);tone(.05,.74,69,32,.48,4);
        for(let j=0;j<5;j++)air(.08+.037*j,.12,1330,7900,.46/(1+j*.3));break;
      case 'laser':case 'sustain':{
        const length=name==='laser'?.17:.82;
        air(0,.043,430,5100,1.35,4,.001);
        air(0,.088,960,12100,.97,4,.003);
        tone(.018,.11,840,786,.085,4,.001,1.13);
        tone(.018,.18,172,48,.72,3,.001,1.2);
        // Narrow beating carriers under a wide, modulated plasma hiss.
        for(const hz of [316,329,644,973]){
          tone(.02,length,hz,hz*.96,.12,.95,.006,.74);
        }
        layer(.018,length,.22,.002,(t,u)=>Math.sin(1270*t+1.7*Math.sin(6280*t))*
          (.64+.36*Math.sin(279*t))*Math.exp(-u*.91));
        air(.016,length,1300,8100,.73,1.6);
        air(.032,length,160,1890,1.34,1.65);
        air(length,.122,420,5100,.57,4,.001);break;
      }
      case 'windup':
        for(const hz of [99,151,199])tone(0,1.12,hz,9*hz,.145,0,1.04,.62);
        air(.12,.99,1300,8500,.44,0,.92);break;
      case 'sweep':
        tone(0,.29,230,43,.8);air(0,1.48,260,4800,.88,1.48);
        for(const hz of [113,226,339])tone(.015,1.42,hz,hz*2.2,.22,.6,.022,.49);
        tone(0,.52,1910,210,.33,3);break;
      case 'latch':
        for(const t of [0,.21,.51]){crack(t,.48);tone(t,.21,85,61,.26,4,.005,1.1)}
        break;
      case 'salvo':
        crack(0,.88);air(.018,.38,100,1400,2.1,4);
        tone(.007,.39,119,34,.66,3,.001,.95);tone(.05,.34,610,149,.2,4);
        air(.13,.16,1200,7100,.56);break;
      case 'orbit':case 'gravity':{
        const spin=name==='gravity',len=spin?2.15:1.12;
        for(const hz of [66,99,132,201,398])tone(0,len,hz,hz*(spin?.66:3),.14,.57,spin?.016:.7,.54);
        for(let j=0;j<8;j++)tone(len*j/9,.23,spin?970:440,spin?420:1260,.082,3,.02);
        if(spin){air(0,.39,100,4400,1.15);tone(0,.72,136,35,.72)}
        break;
      }
      case 'dart':air(0,.29,850,9900,.94);tone(0,.29,2650,145,.4,4,.001,.7);tone(0,.23,174,52,.39);break;
      case 'rift':tone(0,.46,760,134,.32,2,.006,1.18);tone(.026,.38,227,58,.4,3);break;
      case 'bomb':crack(0,.66);tone(.01,.37,162,39,.54,3,.001,.45);break;
    }
    // Short body reflections, kept within the same voice and gain envelope.
    for(let i=0;i<n;i++){
      const echo=out[i-Math.floor(rate*.027)]||0,tail=out[i-Math.floor(rate*.061)]||0;
      out[i]=.91*Math.tanh(out[i]*1.33+echo*.22-tail*.12)*Math.min(1,(n-i)/(.008*rate));
    }
    return clip;
  }
  function create(ctx){
    const bank=new Map();
    const limiter=ctx.createDynamicsCompressor();
    limiter.threshold.value=-8;limiter.knee.value=6;limiter.ratio.value=10;
    limiter.attack.value=.002;limiter.release.value=.105;limiter.connect(ctx.destination);
    function bus(level,dest){
      const g=ctx.createGain();g.gain.value=level;g.connect(dest);return g;
    }
    const master=bus(0,limiter),effects=bus(.84,master),music=bus(.55,master),bed=bus(1,music);
    let score,samples,weapons,active=false,live=null,cursor=0,voice=null;
    const last={},take={};
    async function read(file){
      try{
        const res=await fetch('assets/audio/'+file+'.ogg');
        if(res.ok)return await ctx.decodeAudioData(await res.arrayBuffer());
      }catch{} // Synthesized cues remain available while loading or offline.
    }
    const ready=Promise.all([
      read('redline').then(b=>score=b),read('orbit-impacts').then(b=>samples=b),
      read('weapon-takes').then(b=>{if(b?.duration>=140*.625)weapons=b})
    ]);
    function update(sortie,enabled){
      const t=ctx.currentTime,play=!!(sortie&&enabled);
      if(active!==play){
        active=play;master.gain.setTargetAtTime(play?1:0,t,.009);
      }
      const encounter=sortie?.encounter==='live'?sortie:null;
      if(voice&&(!play||live!==encounter)){
        cursor=(cursor+t-voice.start)%score.duration;
        voice.gain.gain.setTargetAtTime(0,t,play?.135:.009);
        voice.source.stop(t+(play?.78:.045));voice=null;
      }
      if(live!==encounter){cursor=0;live=encounter}
      if(!play||!live||!score||voice)return;
      const source=ctx.createBufferSource(),gain=bus(.82,bed);
      source.buffer=score;source.loop=true;source.connect(gain);
      source.start(t,cursor);voice={source,gain,start:t};
    }
    let duckUntil=-1,depth=1;
    function duck(level,t,hold=.067){
      if(level>=1||t<duckUntil&&level>=depth)return;
      depth=level;duckUntil=t+hold;
      bed.gain.cancelScheduledValues(t);
      bed.gain.setTargetAtTime(level,t,.004);
      bed.gain.setTargetAtTime(1,duckUntil,.087);
    }
    function playVoice(name,side=0,speed=1){
      const [length,spacing,volume,dip]=voices[name],t=ctx.currentTime;
      if(t-last[name]<spacing)return true;
      last[name]=t;
      const variant=take[name]=((take[name]??-1)+1)%3;
      // Long tonal envelopes follow the attack duration exactly.
      const key=name+(length>=1?0:variant);
      if(!bank.has(key))bank.set(key,synth(ctx,name,variant));
      const src=ctx.createBufferSource(),pan=ctx.createStereoPanner();
      src.buffer=bank.get(key);src.playbackRate.value=speed*(length>=1?1:[1,1.038,.973][variant]);
      pan.pan.value=Math.max(-1,Math.min(1,side))*.5;
      src.connect(pan);pan.connect(bus(volume,effects));src.start(t);
      duck(dip,t,Math.min(.16,length*.3));
      return true;
    }
    function battery({arm,hit,beat,pan=0}){
      const set=batteries[arm],stage=hit?'hit':beat>1?beat:'fire';
      const layers=set[stage]||set.fire,t=ctx.currentTime,key=arm+stage;
      // Many pellets may strike on one tick. Limit impact voices, not shots.
      if(t-last[key]<(hit?.079:.035))return true;
      last[key]=t;
      const n=take[key]=((take[key]??-1)+1)%6;
      const pitch=[1,.975,1.036,.992,.963,1.023][n];
      for(const [slot,rate,gain,ms=0,offset=0] of layers){
        const src=ctx.createBufferSource(),panner=ctx.createStereoPanner();
        src.buffer=weapons;src.playbackRate.value=rate*pitch;
        panner.pan.value=Math.max(-1,Math.min(1,offset+pan*.52));
        src.connect(panner);panner.connect(bus(gain,effects));
        src.start(t+ms/1000,(slot*2+n%2)*.625,.601);
      }
      const heavy=!hit&&('DFHI'.includes(arm)||beat>=3);
      duck(heavy?.52:hit?.79:.86,t,heavy?.12:.05);
      return true;
    }
    function effect(id,side,craft){
      if(weapons&&side?.arm&&Object.hasOwn(batteries,side.arm))return battery(side);
      if(side?.voice&&Object.hasOwn(voices,side.voice))
        return playVoice(side.voice,side.pan,side.rate);
      if(id==='missile'||id==='shock'||id==='pulse'||id==='pop')
        return playVoice(({missile:'missile',shock:'detonate',pulse:'laser',pop:'slug'})[id]);
      if(!Object.hasOwn(cues,id)||!samples)return false;
      if(side?.arm)side=side.pan;
      const t=ctx.currentTime,[level,spacing,dip]=cues[id];
      // A frigate must still be audible if an escort breaks on the same tick.
      const frigate=id==='rupture'&&(side==='frigate'||side==='flagship');
      if(t-last[frigate?'frigate':id]<spacing)return true;
      if(frigate)last.frigate=t;
      if(id==='hit'&&[last.shear,last.pierce,last.counter,last.snap,last.nova].some(v=>t-v<.04))return true;
      if(id==='pierce'&&[last.counter,last.nova].some(v=>t-v<.04))return true;
      if(id==='break'&&(t-last.rupture<.05||t-last.nova<.05))return true;
      last[id]=t;
      const name=id==='hit'?'pierce':id==='pop'?'ripple':id;
      const i=take[name]=((take[name]??-1)+1)%4;
      const pair=timbres[craft]?.[id];
      function layer(group,rate,volume,delay,position=side){
        const src=ctx.createBufferSource(),pan=ctx.createStereoPanner(),gain=bus(volume,effects);
        src.buffer=samples;src.playbackRate.value=rate*[1,.978,1.036,.986][i];
        pan.pan.value=typeof position==='number'?Math.max(-1,Math.min(1,position))*.46:0;
        src.connect(pan);pan.connect(gain);src.start(t+delay,groups.indexOf(group)*4+i,.985);
      }
      if(id==='rupture'){
        if(side==='flagship'){
          layer('impact',.95,.8,0,-.85);layer('break',.88,.7,.12,.85);
          layer('rupture',.68,1.06,.22);layer('crush',.74,.78,.39);
          layer('rupture',.57,.67,.61);duck(.18,t,.48);
        }else if(frigate){
          layer('impact',1.14,.67,0,-.86);
          layer('break',.92,.66,.076,.86);
          layer('rupture',.79,1.07,.15);
          layer('crush',.88,.68,.152);
          layer('break',.68,.31,.32,-.4);
          duck(.22,t,.29);
        }else if(side==='salvo'){
          layer('snap',1.26,.61,0,-.85);
          layer('rupture',1.06,.92,.072);
          layer('break',1.25,.67,.108,.85);
          duck(.31,t,.16);
        }else if(side==='field'){
          layer('resonate',1.45,.56,0);
          layer('rupture',.94,.90,.13);
          layer('chime',.84,.53,.135);
          duck(.30,t,.20);
        }else{
          layer('pierce',1.18,.46,0);
          layer('rupture',.97,1,.035);
          layer('impact',.84,.45,.042);
          duck(.31,t,.12);
        }
        return true;
      }
      if(craft==='A'&&id==='rush'&&side?.cutter){
        // A short low ignition, then split the two blades across the stereo field.
        layer('impact',.81,.44,0,0);
        layer('rush',1.28,.56,.009,-.86);
        layer('rush',1.06,.48,.032,.86);
        layer('shear',1.49,.32,.059,0);
        duck(.57,t,.12);return true;
      }
      layer(name,pair?.[0]||1,level*(pair ? .89 : 1),0);
      if(pair)layer(pair[1],pair[2],level*.33,pair[3]);
      duck(dip,t);return true;
    }
    function levels(fx,bgm){
      effects.gain.setTargetAtTime(fx,ctx.currentTime,.016);
      music.gain.setTargetAtTime(bgm,ctx.currentTime,.016);
    }
    return {ready,update,levels,effects,effect};
  }
  return {create};
})();
