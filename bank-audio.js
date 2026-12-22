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
      const s=b.swarm||b,chief=s.chief,combat=b.mode==='combat',bar=Math.floor(i/16);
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
    // Render a short bank of original impact textures once. Keep the oscillator
    // sweep out of the attack: a dry contact, pressure body and scattered tail.
    const sounds={};
    const sr=ctx.sampleRate;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)/2147483648);
    function textureHit(name,seconds,root,air,clank,shards){
      const buffer=sounds[name]=ctx.createBuffer(1,Math.ceil(sr*seconds),sr);
      const data=buffer.getChannelData(0),tau=2*Math.PI;
      let mid=0,low=0,sub=0;
      const pole=f=>1-Math.exp(-tau*f/sr);
      const fast=pole(2400),slow=pole(390),deep=pole(95);
      for(let i=0;i<data.length;i++){
        const t=i/sr,x=t/seconds,noise=random();
        mid+=fast*(noise-mid);low+=slow*(noise-low);sub+=deep*(noise-sub);
        const crack=(noise-mid)*1.28*Math.exp(-t*195)+mid*1.9*Math.exp(-t*52);
        const pressure=3.1*(low-sub)+4.9*sub;
        const phase=tau*root*(t+.011*(1-Math.exp(-t*93)));
        const thud=Math.sin(phase)+.42*Math.sin(phase*1.96)+.31*Math.sin(phase*3.16);
        const shell=Math.sin(tau*343*t)+.59*Math.sin(tau*844*t)+.31*Math.sin(tau*1677*t);
        data[i]=crack*(air<.56?.42:.81)+clank*shell*Math.exp(-t*18)+Math.min(1,t*320)*
          (thud*.78*Math.exp(-x*6)+air*(pressure+.26*mid)*Math.exp(-x*4.9));
      }
      // Fractures scatter and settle instead of ringing at one fixed pitch.
      for(let j=0;j<shards;j++){
        const start=Math.floor((.018+(.6*seconds)*(random()*.5+.5)**2)*sr);
        const freq=tau*(740+2100*(random()+1)),amp=.32*(1-start/data.length);
        for(let i=start;i<Math.min(data.length,start+.09*sr);i++){
          const t=(i-start)/sr;
          data[i]+=amp*(random()+.45*Math.sin(freq*t))*Math.exp(-t*64);
        }
      }
      const early=Math.round(.031*sr),late=Math.round(.083*sr);
      for(let i=0;i<data.length;i++){
        const room=(i>=early?.22*data[i-early]:0)-(i>=late?.14*data[i-late]:0);
        data[i]=Math.tanh(1.44*(data[i]+room))*.82*Math.min(1,(data.length-i)/(.023*sr));
      }
    }
    textureHit('mass',1.26,58,.97,.08,9);
    textureHit('steel',.59,86,.38,.51,6);
    textureHit('split',.79,105,.47,.13,32);
    textureHit('snap',.31,117,.58,.21,2);
    textureHit('hollow',.64,65,.19,0,0);
    let variant=0;
    function strike(out,name,level,rate=1,delay=0,side=0){
      const source=ctx.createBufferSource(),pan=ctx.createStereoPanner();
      source.buffer=sounds[name];
      source.playbackRate.value=rate*(1+.039*Math.sin(++variant*13.481));
      pan.pan.value=side;source.connect(pan);pan.connect(bus(level,out));
      source.start(ctx.currentTime+delay);
    }
    // All character cues share the same mixer, including when Ogg loading fails.
    const gear={shear:'split',snap:'snap',primed:'steel',ripple:'split',
      resonate:'mass',chime:'hollow',parry:'steel',recall:'hollow'};
    // A brief displacement of air below the surface sound. Broadband bursts
    // rather than pitched oscillators avoid a repeated electronic note.
    const weight={rush:.58,gun:.34,bot:.94,matter:.74,well:1,life:.43,wall:.92,time:.57};
    function pressure(name,seconds,cutoff){
      const buf=sounds[name]=ctx.createBuffer(1,Math.ceil(seconds*sr),sr);
      const samples=buf.getChannelData(0),pole=f=>1-Math.exp(-2*Math.PI*f/sr);
      const upper=pole(cutoff),lower=pole(41),mid=pole(540);
      let a=0,b=0,c=0,d=0,max=.0001;
      for(let j=0;j<samples.length;j++){
        const t=j/sr,n=random();
        a+=upper*(n-a);b+=upper*(a-b);c+=lower*(b-c);d+=mid*(n-d);
        const attack=1-Math.exp(-560*t);
        samples[j]=attack*((b-c)*Math.exp(-5*t/seconds)+.32*(d-a)*Math.exp(-14*t/seconds));
        max=Math.max(max,Math.abs(samples[j]));
      }
      for(let j=0;j<samples.length;j++)samples[j]=.88*Math.tanh(2.4*samples[j]/max);
    }
    pressure('shortBody',.153,215);
    pressure('longBody',.323,137);
    function contactSound(info){
      const {weapon:id,stage,finisher,melee,secondary}=info;
      const pan=Math.max(-.8,Math.min(.8,info.side||0)),mass=weight[id];
      const recorded=track.foley(info);
      if(recorded&&track.weaponTakes){
        // Only the three weight-bearing attacks transfer sub-bass to the floor.
        if(melee&&!secondary){
          if(id==='well')strike(impacts,'longBody',finisher?.91:.65,.73,.015,pan*.39);
          if(id==='bot')strike(impacts,'shortBody',stage===1?.29:.74,.87,.004,pan*.5);
          if(id==='wall')strike(impacts,'longBody',.56,.94,.021,pan*.38);
        }
        duck(finisher?.29:melee?.48:.73);
        return;
      }
      const strength=(secondary?.32:finisher?1.14:melee?.89:.56)*(.53+.46*mass);
      strike(impacts,melee&&(finisher||mass>.8)?'longBody':'shortBody',
        strength,(1.17-.26*mass)*(finisher?.89:1),.008,pan*.45);
      if(!recorded){
        // Offline fallback also avoids pitch sweeps.
        note(impacts,ctx.currentTime,'noise',info.liquid?1250:2900,420,.105,.66,.001);
        strike(impacts,info.armor?'steel':'split',strength*.47,.84,0,pan);
      }
      duck(finisher?.31:melee?.64-.2*mass:.76);
    }
    function effect(id,weapon,enhanced){
      if(id==='swing'&&weapon==='personal'&&Object.hasOwn(weight,enhanced?.id)){
        if(!running)return true;
        if(enhanced.ground){
          track.foley({weapon:enhanced.id,ground:true,melee:true});
          if(enhanced.id==='well')strike(impacts,'longBody',.68,.85);
          else strike(impacts,'shortBody',.55,.96);
        }else if(!track.air(enhanced)){
          const span=Math.min(enhanced.wind,.148);
          note(effects,ctx.currentTime+enhanced.wind-span,'noise',510,890,span+.09,.37,span*.8);
        }
        return true;
      }
      if(!running)return false;
      if(id==='pulse'&&weapon==='personal'){
        if(track.fire(enhanced.id,enhanced.side))return true;
        weapon=enhanced.fallback;enhanced=enhanced.boost;
      }
      if(id==='echo'&&track.debris('echo'))return true;
      if(Object.hasOwn(gear,id)){
        strike(impacts,gear[id],.53,id==='resonate'?.87:1.18);
        if(id==='recall'||id==='chime')strike(impacts,'hollow',.3,1.44,.106,.25);
        if(id==='primed')strike(impacts,'steel',.24,1.46,.057,-.33);
        duck(.56);return true;
      }
      if(id==='pulse'&&weapon==='pulse'&&!track.weaponTakes){
        strike(impacts,enhanced?'steel':'snap',enhanced?.59:.44,enhanced?.89:1.07);
        strike(impacts,'hollow',.23,1.45,.008);return true;
      }
      if(id==='crush'){
        strike(impacts,'mass',.67,1.17);
        strike(impacts,'steel',.41,.82,.017);duck(.42);return true;
      }
      return track.effect(id,weapon,enhanced);
    }
    let lastCombo=-1,lastPickup=-1;
    function cue(id,side=0){
      if(!running)return;
      const t=ctx.currentTime;
      if(id==='combo'){
        if(t-lastCombo<.25)return;
        lastCombo=t;
        if(track.debris('combo',side)||track.effect('combo')){duck(.63);return}
      }
      if(id==='pickup'){
        if(t-lastPickup<.16)return;
        lastPickup=t;
      }
      if((id==='pickup'||id==='crystalBreak')&&track.debris(id,side))return;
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
      // Separate tells from contact. Source material remains audible under
      // the short shield transient, even when a guard cancels the damage.
      switch(id){
        case 'brineCoil':
          note(pan,t,'noise',370,2600,.91,.30,.29);
          tone('sine',67,132,.19,.12);return;
        case 'brineSnap':
          track.debris(id,side);strike(pan,'snap',.44,.92);
          tone('noise',3200,260,.34,.57,.018);duck(.56);return;
        case 'geodeLift':
          track.debris(id,side);strike(pan,'steel',.28,1.23);
          strike(pan,'snap',.25,.85,.58);return;
        case 'geodeSlam':
          track.debris(id,side);strike(pan,'mass',.7,.79);
          strike(pan,'split',.35,1.24,.037);duck(.39);return;
        case 'carbonDraw':
          note(pan,t,'noise',68,385,.97,.54,.79);tone('sine',56,76,.65,.18);return;
        case 'carbonVent':
          strike(pan,'hollow',.69,.57);tone('noise',550,55,.98,.75);
          tone('noise',350,85,.88,.49,.26);duck(.62);return;
        case 'steamSeal':
          note(pan,t,'noise',880,5800,.89,.29,.71);strike(pan,'snap',.18,1.74,.74);return;
        case 'steamJet':
          track.debris(id,side);tone('noise',6500,1350,.76,.64);
          tone('noise',900,120,.54,.67);duck(.53);return;
        case 'shieldCrack':
          track.debris(id,side);strike(pan,'split',.76,.63);
          tone('sine',187,31,.42,.41);duck(.32);return;
        case 'shieldHit':
          tone('sine',143,44,.16,.28);
          if(track.debris(id,side)){duck(.61);return}
      }
      // Make space for the initial transient without raising the master gain.
      if(id.endsWith('Break'))duck(.29);
      if(id==='linkReady'){
        strike(pan,'steel',.32,1.69);
        strike(pan,'snap',.31,1.26,.066);
        tone('noise',1300,4800,.12,.11);return;
      }
      if(id.startsWith('link-')){
        const heavy=['link-well','link-wall','link-bot'].includes(id);
        duck(.46);
        strike(pan,heavy?'mass':'hollow',.55,heavy?.74:1.1);
        strike(pan,'steel',.46,heavy?.67:1.44,.054);
        note(pan,t,'noise',130,heavy?1450:4250,heavy?.42:.26,.36,.18);
        return;
      }
      if(id.startsWith('finish-')){
        duck(.34);
        const style=id.slice(7);
        const [attack,rate,body,tail,power]={
          rush:['steel',1.46,'split',.044,.62],gun:['snap',1.22,'mass',.016,.74],
          bot:['mass',1.14,'steel',.052,.68],matter:['split',1.37,'snap',.038,.96],
          well:['mass',.69,'split',.078,1],life:['hollow',.82,'split',.042,.87],
          wall:['steel',.79,'mass',.023,.71],time:['split',1.23,'hollow',.103,.68]
        }[style];
        strike(pan,attack,power,rate);
        strike(pan,body,power*.81,rate*.83,tail);
        tone('noise',style==='matter'?6800:1800,125,.23,.3);
        if(style==='well'||style==='bot')strike(pan,'mass',.51,.87,tail+.11);
        if(style==='gun')strike(pan,'steel',.28,1.28,.092,-.4);
        if(style==='time')strike(pan,'snap',.32,1.41,.135,.55);
        if(style==='matter'||style==='life')for(let j=0;j<6;j++)
          strike(pan,attack,.31-j*.03,rate*(1.27-j*.11),.04+j*.048,.68*Math.sin(j*2.4));
        return;
      }
      switch(id){
        case 'tag-gun':case 'tag-bot':case 'tag-life':case 'tag-matter':
          strike(pan,'snap',.28,1.51);break;
        case 'ascend-gun':case 'ascend-bot':case 'ascend-matter':case 'ascend-life':
        case 'ascend-rush':case 'ascend-well':case 'ascend-wall':case 'ascend-time':{
          const name=gear[FieldCrew.roster[id.slice(7)].sound]||'mass';
          strike(pan,name,.56,.75);strike(pan,'hollow',.4,1.22,.057);
          note(pan,t,'noise',240,3240,.44,.37,.29);break;
        }
        case 'repeat-bot':case 'repeat-life':case 'repeat-time':case 'repeat-matter':
          strike(pan,'snap',.42,id==='repeat-time'?.86:id==='repeat-bot'?1.31:1.09);
          strike(pan,'hollow',.25,1.35,.008);break;
        case 'orbitalLock':
          strike(pan,'steel',.18,1.18);strike(pan,'snap',.12,1.55,.098);
          note(pan,t+.073,'noise',350,4800,.377,.53,.331);break;
        case 'orbitSnap':case 'orbitBreak':{
          const power=id==='orbitSnap'?.48:1;
          strike(pan,'mass',power,.96);
          for(let j=0;j<5;j++)strike(pan,'split',power*.34,1.48-.13*j,j*.032,-.78+.39*j);
          break;
        }
        case 'reform':case 'squadBreak':case 'diveBreak':
          for(let j=0;j<4;j++)strike(pan,'snap',id==='reform'?.27:.56,1.42-j*.115,.048*j,j%2?.55:-.55);
          if(id!=='reform')strike(pan,'mass',.72,id==='diveBreak'?.85:1.32,.12);
          break;
        case 'glacier':case 'crystalBreak':
          strike(pan,'split',.72,1.13,0,-.35);strike(pan,'split',.64,.8,.056,.4);
          strike(pan,'mass',.77,.87,.017);
          for(let j=0;j<5;j++)strike(pan,'split',.21,1.46+.09*j,.117+j*j*.028,Math.sin(j*4)*.7);
          break;
        case 'sap':case 'bloomBreak':
          for(let j=0;j<2;j++){
            strike(pan,'hollow',id==='sap'?.36:.78,1.19-j*.33,.147*j);
            tone('noise',510,1430,.25,.28,.147*j);
          }
          if(id==='bloomBreak'){strike(pan,'hollow',.58,.79,.25);track.effect('bloom')}
          break;
        case 'redlinePop0':case 'redlinePop1':case 'redlinePop2':
          strike(pan,'snap',.46,1.36-Number(id.at(-1))*.2);break;
        case 'redline':
          strike(pan,'snap',.75,1.18);strike(pan,'hollow',.62,1.27,.015);
          tone('noise',5100,380,.21,.45);break;
        case 'redlineCharge':
          duck(.34);note(pan,t,'noise',280,5100,.34,.61,.295);strike(pan,'hollow',.42,.82);break;
        case 'redlineFinalBreak':case 'redlineBreak':
          strike(pan,'mass',.94,id==='redlineBreak'?1.16:.77);
          for(let j=0;j<5;j++)strike(pan,'split',.47-j*.067,1.13-j*.092,.024+j*j*.019,.62*Math.sin(j*4));
          break;
        case 'binaryOrbit':
          for(let j=0;j<9;j++)strike(pan,'hollow',.28+.025*j,1.24-j*.047,3.5*(1-(1-j/9)**1.56),j%2?-.6:.6);
          note(pan,t+2.83,'noise',150,6400,1.15,.7,.93);break;
        case 'binaryBreak':
          strike(pan,'mass',1,.71);strike(pan,'mass',.54,.96,.164);
          strike(pan,'split',.48,.72,.068);break;
        case 'citadelBlock':case 'citadelLatch':
          strike(pan,'steel',.68,id==='citadelBlock'?.84:1.43);break;
        case 'citadelBreak':case 'citadelCrash':
          strike(pan,'mass',.91,.88);
          for(let j=0;j<4;j++)strike(pan,'steel',.62-.079*j,1.14-.14*j,.077*j,.49*Math.cos(j*3));
          break;
        case 'timeLock':
          strike(pan,'mass',.87,.84);
          strike(pan,'steel',.56,1.43,.03);
          tone('noise',4500,155,.21,.25);
          strike(pan,'snap',.39,.82,.13,-.3);
          strike(pan,'snap',.28,1.24,.19,.3);
          break;
        case 'echoBreak':
          for(let j=0;j<3;j++)strike(pan,'mass',.79/(1+j*.7),1.18-.21*j,.152*j,[0,-.68,.68][j]);
          break;
        case 'artCrack':
          strike(pan,'split',.59,1.21);break;
        case 'pickup':
          tone('noise',1280,570,.055,.16);return;
        case 'wave':
          tone('triangle',392,784,.18,.245);tone('sine',523,1046,.23,.26,.13);
          tone('noise',350,1850,.6,.18);break;
        case 'rush':
          for(const delay of [0,.15,.30])tone('triangle',375,143,.19,.255,delay);
          tone('noise',620,118,.74,.27);break;
        case 'floorWarn':
          for(const delay of [0,.38,.68,.89])tone('triangle',265+delay*180,134,.105,.22,delay);
          tone('noise',214,1930,.93,.16);break;
        case 'floorHit':
          tone('sine',142,42,.63,.76);tone('noise',2680,124,.56,.51);
          tone('triangle',287,61,.32,.36,.04);break;
        case 'slamWarn':
          tone('noise',165,2650,1.58,.42);
          for(const delay of [0,.54,1,1.37])tone('triangle',145+delay*105,74,.2,.31,delay);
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
    let motor;
    function engine(v,t){
      if(!v?.riding){
        if(motor){
          motor.out.gain.setTargetAtTime(0,t,.065);
          for(const src of motor.sources)src.stop(t+.4);
          motor=null;
        }
        return;
      }
      if(!motor){
        const out=bus(0,effects),low=ctx.createOscillator(),high=ctx.createOscillator();
        const road=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
        low.type='triangle';low.connect(out);high.connect(bus(.24,out));
        road.buffer=texture;road.loop=true;filter.type='bandpass';
        road.connect(filter);filter.connect(bus(.44,out));
        motor={out,filter,sources:[low,high,road]};
        for(const src of motor.sources)src.start(t);
      }
      const fraction=Math.abs(v.speed)/14;
      motor.out.gain.setTargetAtTime(.065+fraction*.13,t,.06);
      motor.filter.frequency.setTargetAtTime(200+fraction*1350,t,.055);
      motor.sources[0].frequency.setTargetAtTime(40+fraction*55,t,.055);
      motor.sources[1].frequency.setTargetAtTime(91+fraction*185,t,.07);
    }
    function update(b,enabled){
      const t=ctx.currentTime,play=!!(enabled&&(b?.swarm||b?.enemies));
      if(running!==play){
        running=play;master.gain.setTargetAtTime(play?1:0,t,.014);
        if(play)next=t+.025;
      }
      const recorded=track.update(b,play);
      engine(play&&b.g?.trike,t);
      if(!play)return;
      if(oldMode!==b.mode){
        if(b.mode==='combat'||b.mode==='ready'){index=0;next=t+.025}
        if(b.mode==='won'||b.mode==='lost')cue(b.mode);
        oldMode=b.mode;
      }
      if(b.swarm?.chief&&oldChief!==b.swarm.chief)cue(b.swarm.chief.chief?.final?'arrival':'chief');
      oldChief=b.swarm?.chief;
      if(recorded)return;
      if(next<t)next=t+.01;
      while(next<t+.145){score(b,next,index++);next+=step}
    }
    function levels(fx,bgm){
      effects.gain.setTargetAtTime(fx,ctx.currentTime,.02);
      music.gain.setTargetAtTime(bgm,ctx.currentTime,.02);
    }
    let lastBody=-1;
    function hit(info){
      if(running&&info.chain&&!info.chief&&!info.armor&&track.debris(info.liquid?'wet':'debris',info.side))return true;
      if(running&&Object.hasOwn(weight,info.weapon)){
        contactSound(info);
        if(info.chief)track.hit({...info,melee:false});
        return true;
      }
      const played=track.hit(info);
      if(!running||played&&info.melee&&info.implement&&track.weaponTakes)return played;
      const {chief,exposed,armor,melee,kill}=info;
      const t=ctx.currentTime,accent=chief?1:melee?.68:kill?.55:.39;
      if(t-lastBody>.088){
        lastBody=t;
        strike(impacts,armor?'steel':info.liquid?'hollow':'split',accent*.56,melee?.95:1.23,0,info.side||0);
        if(melee||chief)strike(impacts,'mass',.29*accent,1.42,.01);
      }
      if(played)return true;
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
    return {effects,update,levels,cue,duck,hit,effect,ready:track.ready};
  }
  return {create};
})();
