const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..');
async function setup(missing=false){
  const sources=[],gains=[];
  const param=()=>({calls:[],setTargetAtTime(...v){this.calls.push(v)},cancelScheduledValues(){}});
  const ctx={currentTime:0,destination:{},sampleRate:48000,
    createBuffer(channels,n){const data=new Float32Array(n);return {getChannelData:()=>data}},
    createGain(){const g={gain:param(),connect(to){this.to=to}};gains.push(g);return g},
    createDynamicsCompressor:()=>({knee:{},threshold:{},attack:{},release:{},ratio:{},connect(){}}),
    createStereoPanner:()=>({pan:{},connect(){}}),
    createBufferSource:()=>({playbackRate:{},connect(){},start(t,offset,span){
      sources.push(this);Object.assign(this,{t,offset,span})},stop(at){this.stopAt=at}}),
    decodeAudioData:async bytes=>({duration:bytes.bank==='weapon-takes'?90.5:bytes.length>1000000?51.2:40})
  };
  const fetch=async file=>{
    if(missing)throw Error('offline');
    const data=fs.readFileSync(path.join(root,file));
    data.bank=path.basename(file,'.ogg');
    assert.equal(data.toString('ascii',0,4),'OggS');
    return {ok:true,arrayBuffer:async()=>data};
  };
  const lib=vm.runInNewContext(fs.readFileSync(path.join(root,'orbit-audio.js'),'utf8')+'\nOrbitAudio',{fetch});
  const mix=lib.create(ctx);await mix.ready;
  return {ctx,mix,sources,gains};
}
test('flight outputs work before combat, loop only during an encounter, resume on beat and stop on exit',async()=>{
  const {ctx,mix,sources,gains}=await setup();
  const s={encounter:'pending'};
  mix.update(s,true);
  assert.equal(sources.length,0);
  assert.equal(mix.effects.to.gain.calls.at(-1)[0],1);
  s.encounter='live';mix.update(s,true);mix.update(s,true);
  assert.equal(sources.length,1);assert.equal(sources[0].loop,true);
  ctx.currentTime=5;mix.update(s,false);
  assert.ok(sources[0].stopAt<5.1);
  ctx.currentTime=25;mix.update(s,true);
  assert.equal(sources[1].offset,5);
  ctx.currentTime=29;s.encounter='clear';mix.update(s,true);
  assert.ok(sources[1].stopAt<30);
  mix.levels(.7,.4);
  assert.equal(mix.effects.gain.calls.at(-1)[0],.7);
  assert.ok(gains.some(g=>g.gain.calls.at(-1)?.[0]===.4));
  mix.update(null,true);assert.equal(mix.effects.to.gain.calls.at(-1)[0],0);
});
test('four takes rotate, dense debris cannot stack over a blast and the score recovers',async()=>{
  const {ctx,mix,sources,gains}=await setup();
  mix.update({encounter:'live'},true);
  for(let i=0;i<5;i++){
    ctx.currentTime=i;
    for(const id of ['nova','hit','break','break','pierce'])assert.ok(mix.effect(id));
  }
  assert.deepEqual(sources.slice(1).map(v=>v.offset),[4,5,6,7,4]);
  assert.ok(gains.some(g=>g.gain.calls.some(v=>v[0]===.54)&&g.gain.calls.at(-1)[0]===1));
  assert.equal(mix.effect('evade'),false);
});
test('each craft has dedicated sounds for launch and impact, with four takes per cue',async()=>{
  const {ctx,mix,sources}=await setup();
  const slots=new Set();
  for(const id of ['rush','shear','tune','resonate','chime','discharge','ratchet','surge','sear','salvage','crush']){
    for(let j=0;j<4;j++){
      ctx.currentTime+=1;
      assert.ok(mix.effect(id));
      const offset=sources.at(-1).offset;
      assert.equal(offset%4,j);assert.ok(offset<76&&!slots.has(offset));slots.add(offset);
    }
  }
});
test('F through L have independent flight and impact timbres with a shared cooldown per pair',async()=>{
  const {ctx,mix,sources}=await setup();
  const pairs=['nova chime','discharge ratchet','surge sear','ripple crush','shear sear','snap ratchet','resonate chime'];
  const signatures=new Set();
  for(const [i,pair] of pairs.entries())for(const cue of pair.split(' ')){
    ctx.currentTime+=2;
    const at=sources.length,id='FGHIJKL'[i];
    mix.effect(cue,0,id);mix.effect(cue,0,id);
    assert.equal(sources.length-at,2);
    const [main,tail]=sources.slice(at);
    assert.ok(main.offset>=0&&tail.offset>=0&&tail.t>main.t);
    signatures.add([Math.floor(main.offset/4),Math.floor(tail.offset/4),tail.t-main.t].join('/'));
  }
  assert.equal(signatures.size,14);
});
test('A cutter ignition layers two staggered engines over a kick and shares the rush cooldown',async()=>{
  const {ctx,mix,sources}=await setup();
  mix.effect('rush',{cutter:true},'A');
  mix.effect('rush',{cutter:true},'A');
  assert.deepEqual(sources.map(s=>s.t),[0,.009,.032,.059]);
  assert.ok(sources[1].playbackRate.value>sources[2].playbackRate.value);
  ctx.currentTime=.2;
  mix.effect('rush',undefined,'A');
  assert.equal(sources.length,6);
});
test('a frigate vents on both sides before the core, even after simultaneous interceptor kills',async()=>{
  const {ctx,mix,sources}=await setup();
  mix.effect('rupture');mix.effect('rupture');
  assert.deepEqual(sources.map(s=>s.t),[0,.035,.042]);
  mix.effect('rupture','frigate');mix.effect('break');
  assert.deepEqual(sources.slice(3).map(s=>s.t),[0,.076,.15,.152,.32]);
  assert.ok(sources[5].playbackRate.value<sources[1].playbackRate.value);
  ctx.currentTime=.026;
  mix.effect('rupture','frigate');mix.effect('rupture');
  assert.equal(sources.length,8);
});
test('escort sounds align with their distinct ignition times',async()=>{
  for(const [type,times] of [['interceptor',[0,.035,.042]],['salvo',[0,.072,.108]],['field',[0,.13,.135]]]){
    const {mix,sources}=await setup();
    mix.effect('rupture',type);
    assert.deepEqual(sources.map(s=>s.t),times);
  }
});
test('orbital weapons have distinct audible envelopes without the sample bank',async()=>{
  const {ctx,mix,sources}=await setup(true);
  mix.update({encounter:'live'},true);
  const play=(id,detail)=>{
    ctx.currentTime+=2;
    assert.ok(mix.effect(id,detail));
    const data=sources.at(-1).buffer.getChannelData(0);
    assert.ok(data.every(v=>Number.isFinite(v)&&Math.abs(v)<1));
    return data;
  };
  const slug=play('pop'),jet=play('missile'),beam=play('pulse'),long=play('surge',{voice:'sustain'});
  const rms=(a,from,to)=>Math.sqrt(a.slice(from*48000,to*48000).reduce((v,s)=>v+s*s,0)/((to-from)*48000));
  assert.ok(rms(slug,0,.05)>rms(slug,.11,.16)*4);
  assert.ok(rms(jet,.2,.52)>.07);
  assert.ok(rms(beam,0,.1)>.09&&rms(long,.5,.75)>.05);
  assert.equal(new Set([slug,jet,beam,long].map(data=>data.length)).size,4);
  play('crush',{voice:'salvo',pan:-1});
  const count=sources.length;
  mix.effect('crush',{voice:'salvo',pan:-1});assert.equal(sources.length,count);
});
test('each battery has its own release and contact layers, simultaneous pellet impacts share a voice',async()=>{
  const {ctx,mix,sources}=await setup();
  const shots=new Set(),hits=new Set();
  for(const arm of 'ABCDFGHIJKL'){
    ctx.currentTime+=2;
    const play=hit=>{
      const before=sources.length;
      assert.ok(mix.effect(hit?'crush':'discharge',{arm,hit,voice:'slug'},arm));
      return sources.slice(before);
    };
    const fire=play(false),impact=play(true);
    assert.ok(fire.length>=2&&impact.length>=2);
    assert.equal(play(true).length,0);
    for(const s of [...fire,...impact]){
      assert.ok(s.buffer.duration===90.5&&s.offset>=0&&s.offset+s.span<87.5);
      assert.ok(s.playbackRate.value>0);
    }
    shots.add(fire.map(s=>s.offset).join(','));
    hits.add(impact.map(s=>s.offset).join(','));
    ctx.currentTime+=.15;
    assert.equal(play(false)[0].offset,fire[0].offset+.625);
  }
  assert.equal(shots.size,11);assert.equal(hits.size,11);
  const before=sources.length;
  mix.effect('pulse',{voice:'slug',rate:1.32},'G');
  assert.equal(sources.length,before+1);
  assert.ok(sources.at(-1).buffer.getChannelData);
});
test('missing recordings defer to live synth',async()=>{
  const {mix,sources}=await setup(true);
  mix.update({encounter:'live'},true);assert.equal(mix.effect('counter'),false);
  assert.equal(sources.length,0);
  assert.ok(mix.effect('discharge',{arm:'G',voice:'twin'},'G'));
  assert.ok(sources[0].buffer.getChannelData);
});
