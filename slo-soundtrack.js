// Stereo music loops and impact bank produced by tools/render-slo-audio.cjs.
// Only requested for the bank defence trial. Keep simulation and audio randomness separate.
const SloSoundtrack=(()=>{
  const groups=['wet','crack','plate','splash','shatter','blade','smash','pulse','heavy','scatter','electric','ring','burst','block'];
  const paths={battle:'escape-velocity',boss:'undertow',samples:'slo-impacts',field:'field-recordings',weapons:'weapon-takes'};
  let files;
  function preload(){
    if(files)return files;
    files=Object.entries(paths).map(async ([key,name])=>{
      try{
        const response=await fetch('assets/audio/'+name+'.ogg',(key==='field'||key==='weapons')?{cache:'no-cache'}:undefined);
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
      if(data)try{
        const decoded=await ctx.decodeAudioData(data.slice(0));
        // An older cached bank ends before the wind and body slots.
        const minimum=key==='field'?22.49:key==='weapons'?87.49:0;
        if(decoded.duration>=minimum)buffers[key]=decoded;
      }catch{}
    }));
    const filter=ctx.createBiquadFilter();
    filter.type='lowpass';filter.frequency.value=18000;filter.connect(bed);
    function stop(t){
      if(!current)return;
      const {source,amp,start,key,offset}=current;
      cursors[key]=(offset+Math.max(0,t-start))%source.buffer.duration;
      amp.gain.setTargetAtTime(0,t,.065);source.stop(t+.38);current=null;
    }
    // One continuous source per held mechanism, independent of projectile ticks.
    let drive=null;
    function mechanisms(b,play,t){
      const s=b?.swarm,w=s?.personal,id=s?.crew?.major;
      const channel=play&&b.mode==='combat'&&b.kit?.tool===1&&w&&
        buffers.weapons?.duration>=90.49?['gun','matter','wall'].indexOf(id):-1;
      const power=channel===0?w.charge:channel===1?(w.fire&&b.kit.ammo>0?1:0):channel===2?w.rpm:0;
      if(drive&&(!power||channel!==drive.channel)){
        drive.amp.gain.setTargetAtTime(0,t,.021);drive.src.stop(t+.14);drive=null;
      }
      if(!power)return;
      if(!drive){
        const src=ctx.createBufferSource(),amp=ctx.createGain(),offset=87.5+channel;
        src.buffer=buffers.weapons;src.loop=true;src.loopStart=offset;src.loopEnd=offset+1;
        src.playbackRate.value=.54;src.connect(amp);amp.gain.value=0; amp.connect(effects);
        src.start(t,offset);drive={src,amp,channel};
      }
      if(drive.load===power)return;
      drive.load=power;
      drive.src.playbackRate.setTargetAtTime([.53+.91*power,.86,.39+1.13*power][channel],t,.041);
      drive.amp.gain.setTargetAtTime([.16+.57*power,.71,.18+.63*power][channel],t,.035);
    }
    function update(b,play){
      const t=ctx.currentTime;
      mechanisms(b,play,t);
      if(!play){stop(t);return false}
      const mode=b.mode==='combat'&&b.swarm?.chief?'boss':b.mode;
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
    // Each group occupies three 750 ms slots in field-recordings.ogg.
    // Keep variation off the combat RNG and the soundtrack's sample sequence.
    const materials=['pipe','plate','steel','links','glass','stone','debris','wet','air','body'];
    const takes={},lastTake={};
    let variation=2131;
    const roll=()=>((variation=(Math.imul(variation,1664525)+1013904223)>>>0)/4294967296);
    function recording(material,level,speed,side,delay=0,duration=.3,panEnd){
      const group=materials.indexOf(material),t=ctx.currentTime+delay;
      const pool=takes[material]??=[];
      if(!pool.length){
        pool.push(0,1,2);
        for(let i=2;i>0;i--){
          const j=Math.floor(roll()*(i+1));
          [pool[i],pool[j]]=[pool[j],pool[i]];
        }
        if(pool[2]===lastTake[material])[pool[0],pool[2]]=[pool[2],pool[0]];
      }
      const index=lastTake[material]=pool.pop();
      const src=ctx.createBufferSource(),amp=ctx.createGain(),pan=ctx.createStereoPanner();
      src.buffer=buffers.field;
      src.playbackRate.value=speed*(.969+.062*roll());
      const end=t+duration;
      amp.gain.setValueAtTime(level,t);
      amp.gain.setValueAtTime(level,t+duration*.35);
      amp.gain.exponentialRampToValueAtTime(.0001,end);
      pan.pan.setValueAtTime(Math.max(-.78,Math.min(.78,side)),t);
      if(panEnd!=null)pan.pan.linearRampToValueAtTime(panEnd,end-.032);
      src.connect(amp);amp.connect(pan);pan.connect(effects);
      src.start(t,(3*group+index)*.75,.715);
      src.stop(end+.002);
    }
    // Keep the wind-up, the contact and loose fragments on separate envelopes.
    // The tone of the recording is retained at close to its native pitch.
    const hand={
      // surface, rate, level, stop (s), body rate, body level
      rush:['steel',.90,.71,.128,.83,.67],
      gun:['pipe',.98,.54,.076,.94,.55],
      bot:['steel',.64,.91,.183,.66,1.02],
      matter:['glass',.79,.83,.33,.78,.85],
      well:['stone',.62,1.04,.38,.52,1.05],
      life:['wet',.97,1,.157,.89,.52],
      wall:['plate',.62,.93,.23,.64,.93],
      time:['steel',.77,.7,.175,.84,.69]
    };
    const shot={
      rush:['steel',.94],gun:['plate',.86],bot:['links',.95],matter:['glass',.96],
      well:['debris',.71],life:['wet',.88],wall:['pipe',.88],time:['glass',.87]
    };
    function legacyAir({id,stage,last,wind,turn}){
      if(!buffers.field)return false;
      // Align the loudest part of the pass just before the contact window.
      const speed={rush:1.04,gun:1.15,bot:.78,matter:.79,well:.64,life:1.09,wall:.73,time:.91}[id];
      const sign=stage%2?-1:1;
      const rate=speed*(last?.86:1),peak=.09/rate;
      const delay=Math.max(0,wind-peak-.02);
      recording('air',last?.62:.46,rate,-.36*sign,delay,peak+.105,turn?.56*sign:.27*sign);
      if(id==='well'||id==='bot')recording('links',id==='well'?.17:.105,.7,-sign*.27,0,.14);
      return true;
    }
    function debris(kind,side=0){
      if(!buffers.field)return false;
      switch(kind){
        case 'brineSnap':
          recording('wet',.94,.76,side,0,.28);
          recording('body',.45,.84,side,.02,.14);break;
        case 'geodeSlam':
          recording('stone',.89,.62,side,0,.28);
          recording('debris',.48,.85,side,.042,.21);break;
        case 'geodeLift':recording('stone',.39,1.32,side,0,.14);break;
        case 'steamJet':recording('air',.72,.72,side,0,.34,-side);break;
        case 'shieldCrack':recording('glass',.84,.62,side,.022,.45);break;
        case 'pickup':recording('links',.105,.85,side,0,.069);break;
        case 'combo':recording('debris',.22,.67,side,.022,.197);break;
        case 'shieldHit':
          recording('plate',.42,.57,side,0,.118);
          recording('body',.64,.68,side,.01,.16);break;
        case 'echo':recording('air',.235,.83,side,0,.175);break;
        case 'crystalBreak':
          recording('stone',.73,.72,side,0,.26);
          recording('glass',.59,.71,-.4,.038,.38);
          recording('debris',.46,.79,.5,.07,.35);break;
        case 'wet':case 'debris':recording(kind,.31,.83,side,0,.14);break;
        default:return false;
      }
      return true;
    }
    function legacyFoley(info){
      const {weapon,melee,stage,finisher,side=0,secondary,ground,armor,kill,liquid}=info;
      const setup=(melee?hand:shot)[weapon];
      if(!buffers.field||!Array.isArray(setup))return false;
      const [main,speed,level=.67,tail=.115,bodyRate=.86,bodyLevel=.43]=setup;
      const pitch=secondary?.92:finisher?.89:stage===1?1.03:1;
      const force=secondary?.49:finisher?1.11:1;
      if(ground){
        recording(weapon==='well'?'debris':'stone',.9,.68,side,0,.35);
        recording(weapon==='well'?'links':'steel',.29,.73,-side,.073,.164);
        return true;
      }
      // One sharp edge, then the larger mass arrives a few milliseconds later.
      recording(armor?'plate':main,force*(armor?.9:level),armor?.75:speed*pitch,side,0,tail);
      recording('body',force*bodyLevel,bodyRate*pitch,side*.52,melee?.006:.003,.204);
      if(secondary)return true;
      if(melee){
        if(weapon==='well')recording('links',.43,.67,-side,.097,.23);
        if(weapon==='bot')recording('links',.32,.87,-side,.063,.116);
        if(weapon==='time')recording('steel',.29,.69,-side,.103,.13);
        if(weapon==='rush'&&finisher)recording('steel',.45,.82,-side,.044,.107);
        if(weapon==='matter')recording('steel',.37,.74,side,.004,.122);
      }
      if(!armor&&kill){
        const remnant=liquid?'wet':info.material==='quartz'?'debris':null;
        if(remnant&&remnant!==main)recording(remnant,force*(melee?.31:.22),liquid?.73:.85,side,.026,finisher?.293:.16);
      }
      return true;
    }
    // tools/build-weapon-takes.cjs stores two performances for each cue.
    // Each move owns a wind-up and a separate contact. No shared hit is
    // triggered on a miss, a tether tick, a ground slam or a delayed cut.
    const roster=['rush','gun','bot','matter','well','life','wall','time'];
    const last=new Map();
    function play(index,level,side=0,delay=0,panTo=side,speed=1){
      const variant=last.has(index)?1-last.get(index):Number(roll()<.5);
      last.set(index,variant);
      const src=ctx.createBufferSource(),amp=ctx.createGain(),pan=ctx.createStereoPanner();
      const t=ctx.currentTime+delay;
      src.buffer=buffers.weapons;
      src.playbackRate.value=speed*(.984+.032*roll());
      amp.gain.value=level;
      pan.pan.setValueAtTime(Math.max(-.77,Math.min(.77,side)),t);
      if(panTo!==side)pan.pan.linearRampToValueAtTime(panTo,t+.142);
      src.connect(amp);amp.connect(pan);pan.connect(effects);
      src.start(t,(index*2+variant)*.625,.601);
    }
    const motion=(i,stage=0)=>i===0?stage:1+3*i+stage;
    function air(info){
      const {id,stage=0,wind,last}=info,i=roster.indexOf(id);
      if(!buffers.weapons||i<0)return legacyAir(info);
      const index=motion(i,stage),sign=stage%2?-1:1;
      // Align the end of the recorded movement with this attack's own clock.
      const lead=[.097,.09,.106,.197, .06,.115,.078, .085,.112,.16,
        .14,.13,.197, .17,.219,.143, .092,.134,.1, .094,.115,.146, .11,.139,.132][index];
      play(index,last?.61:.51,-sign*.42,Math.max(0,wind-lead),sign*.31);
      return true;
    }
    function foley(info){
      const {weapon,stage=0,melee,side=0,secondary,ground,armor,finisher,liquid,material,kill}=info;
      const i=roster.indexOf(weapon);
      if(!buffers.weapons||i<0)return legacyFoley(info);
      const index=ground?(weapon==='bot'?66:67):secondary?(weapon==='life'?68:69):
        melee?25+motion(i,stage):58+i;
      // Reports carry the foreground on firearms. A blade or blunt weapon
      // has its main accent at contact, not on the wind-up.
      const level=ground?.87:secondary?.64:finisher?1.18:melee?1:[.42,.63,.62,.66,1.14,.92,.41,.83][i];
      play(index,level,side);
      // A quiet target response follows the weapon. The blow stays audible
      // on armour and there is no second generic body strike.
      if(buffers.field&&!ground&&!secondary){
        if(armor)recording('plate',.31,.81,side,.011,.112);
        else if(kill&&liquid&&weapon!=='life')recording('wet',.145,.79,side,.027,.088);
        else if(kill&&material==='quartz'&&weapon!=='well')
          recording('debris',.18,.89,side,.024,.141);
      }
      return true;
    }
    function fire(id,side){
      const i=roster.indexOf(id);
      if(i<0||!buffers.weapons)return false;
      play(50+i,[1.16,1.29,.96,.49,1.1,1,1.02,.96][i],side*.43);
      if(i===1||i===4)duck(.42);
      return true;
    }
    // Shared equipment keeps its physical material across all pilots.
    const shared={gravity:[15,40],moon:[1,26],baton:[19,44],coil:[7,32]};
    function hit(info){
      const pair=shared[info.implement];
      if(buffers.weapons&&pair&&info.melee){
        play(pair[1],info.implement==='gravity'?1.16:.93,info.side||0);
        if(info.armor&&buffers.field)recording('plate',.31,.82,info.side||0,.012,.135);
        duck(info.implement==='gravity'?.32:.54);
        return true;
      }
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
          if(buffers.weapons){
            if(weapon==='pulse')return fire(enhanced?'wall':'rush',0);
            if(weapon==='lance')return fire('gun',0);
            if(weapon==='hush'){play(50,.27,0,0,0,.77);return true}
            if(weapon==='scatter'){play(56,1.12,0,0,0,.74);play(51,.59,0,.008);return true}
          }
          if(weapon==='prism'){sample('shatter',.27,-.22,1.48);return sample('electric',.38,.17,1.38)}
          if(weapon==='nova'){sample('heavy',.51,0,.78);return sample('ring',.26,.1,.65)}
          return sample(weapon==='scatter'?'scatter':enhanced?'heavy':'pulse',enhanced?.50:.48,0,enhanced?.92:1);
        case 'swing':
          if(buffers.weapons&&shared[weapon]){
            play(shared[weapon][0],.54,-.31,weapon==='gravity'?.25:.055,.27);
            if(weapon==='moon')play(0,.49,.31,.32,-.27);
            return true;
          }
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
    return {update,effect,hit,foley,air,fire,debris,ready,get weaponTakes(){return !!buffers.weapons}};
  }
  return {create,preload};
})();
