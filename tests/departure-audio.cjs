const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.join(__dirname,'..');
function fixture(stage='difficulty'){
  const sounds=[],gains=[];
  const ctx={currentTime:0,destination:{},
    createGain(){
      const gain={setTargetAtTime(v){this.value=v},cancelScheduledValues(){}};
      const g={gain,connect(node){this.output=node}};gains.push(g);return g;
    },
    createBufferSource(){
      return {playbackRate:{value:1},connect(node){this.output=node},stop(time){this.end=time},
        start(time,offset,span){sounds.push(Object.assign(this,{time,offset,span}))}};
    },
    async decodeAudioData(name){return {name,duration:51.2}}
  };
  const fetch=async name=>({ok:fs.existsSync(path.join(root,name.split('?')[0])),arrayBuffer:async()=>name});
  const audio=vm.runInNewContext(fs.readFileSync(path.join(root,'departure-audio.js'),'utf8')+';DepartureAudio',{fetch});
  audio.scene(stage);audio.connect(ctx);audio.update(true,true);
  return {ctx,audio,sounds,gains,ready:new Promise(ok=>setImmediate(ok))};
}
test('Arken life support winds down on blackout, skip and loss of audio focus',async()=>{
  const {audio,ctx,ready}=fixture('title');
  await ready;
  const motors=[];
  ctx.createOscillator=()=>({
    frequency:{setTargetAtTime(value){this.value=value}},
    connect(bus){this.bus=bus},start(){motors.push(this)},stop(t){this.end=t}
  });
  audio.scene('lifeSupport');
  assert.equal(motors.length,4);
  audio.update(true,false);
  assert.ok(motors.every(m=>m.end>0&&m.bus.output.gain.value===0));
  audio.update(true,true);
  assert.equal(motors.length,8);
  audio.scene('blackout');
  assert.ok(motors.every(m=>m.end>0&&m.frequency.value===35));
  audio.scene('lifeSupport');
  audio.scene('difficulty');
  assert.ok(motors.every(m=>m.end>0));
});
test('hangar changes hull voices and passes the same bar into difficulty and launch',async()=>{
  const {ctx,audio,sounds,ready}=fixture('title');await ready;
  const [bed,drums,title]=sounds;
  assert.equal(bed.time,title.time);assert.equal(bed.time,drums.time);
  assert.match(title.buffer.name,/orbital-dawn/);
  assert.equal(bed.output.gain.value,0);
  assert.ok(title.output.output.gain.value>0);
  const sharedMusic=bed.output.output.gain;
  let ducks=0;
  sharedMusic.cancelScheduledValues=()=>ducks++;
  for(const id of 'ABCDFGHIJKL'){
    ctx.currentTime+=.26;
    audio.cue(id);
  }
  assert.equal(new Set(sounds.slice(3).map(s=>s.offset)).size,11);
  assert.equal(sounds[3].output.gain.value,0);
  assert.equal(ducks,0);
  audio.cue('board');audio.scene('difficulty');
  assert.equal(title.output.output.gain.value,0);
  assert.ok(bed.output.gain.value>0);
  audio.scene('contracts',5);audio.scene('chart',5);audio.scene('launch',5);
  assert.equal(sounds.filter(s=>s.loop).length,3);
  assert.equal(bed.end,undefined);
});
test('hangar navigation sounds are distinct from the chart and rapid focus events coalesce',async()=>{
  const {ctx,audio,sounds,ready}=fixture('title');await ready;
  audio.cue('tick');audio.cue('tick');
  assert.equal(sounds.length,4);
  const focus=sounds.at(-1).offset;
  audio.cue('advance');const open=sounds.at(-1).offset;
  ctx.currentTime=.25;audio.scene('difficulty');
  audio.cue('tick');assert.notEqual(sounds.at(-1).offset,focus);
  audio.cue('advance');assert.notEqual(sounds.at(-1).offset,open);
});
test('navigation stems share a clock, build with risk and release on combat',async()=>{
  const {ctx,audio,sounds,ready}=fixture();await ready;
  const [main,pulse]=sounds;
  assert.ok(main.loop&&pulse.loop);
  assert.equal(main.time,pulse.time);assert.equal(pulse.offset,0);
  const rhythm=pulse.output.output.gain;
  assert.equal(rhythm.value,0);
  ctx.currentTime=3;audio.scene('contracts',2);const low=rhythm.value;
  audio.scene('contracts',12);assert.ok(rhythm.value>low);
  audio.scene('chart',12);audio.scene('launch',12);
  assert.equal(sounds.length,2);
  ctx.currentTime=14;audio.scene('');
  assert.ok(main.end>14&&main.end<15);assert.equal(pulse.end,main.end);
});
test('unlock, lock and launch use separate takes, independently of music level',async()=>{
  const {audio,sounds,ready}=fixture();
  audio.cue('easy');await ready;
  audio.cue('normal');audio.cue('hard');audio.cue('engage',1);audio.cue('release',1);audio.cue('launch');
  const fx=sounds.filter(s=>!s.loop);
  assert.equal(new Set(fx.map(s=>s.offset)).size,6);
  audio.cue('engage',4);assert.ok(sounds.at(-1).playbackRate.value<fx[3].playbackRate.value);
  audio.levels(.3,0);
  assert.equal(fx[0].output.output.gain.value,.3);
  assert.equal(sounds.find(s=>s.loop).output.output.output.gain.value,0);
});
test('hiding or muting pauses both loops, suppresses cues and preserves beat',async()=>{
  const {ctx,audio,sounds,ready}=fixture();await ready;
  ctx.currentTime=3;audio.update(true,false);audio.cue('hard');
  assert.equal(sounds.length,2);
  ctx.currentTime=31;audio.update(true,true);
  assert.equal(sounds[2].offset,3);assert.equal(sounds[3].offset,3);
  ctx.currentTime=35;audio.update(false,true);audio.cue('chart');
  assert.equal(sounds.length,4);audio.update(true,true);
  assert.equal(sounds[4].offset,7);
});
test('entry, shore, market and launch share a score but fade the drive independently',async()=>{
  const {ctx,audio,sounds,ready}=fixture('title');await ready;
  const oscillators=[];
  const param=()=>({setTargetAtTime(value){this.value=value}});
  ctx.sampleRate=8000;
  ctx.createBuffer=(channels,length)=>({getChannelData:()=>new Float32Array(length)});
  ctx.createBiquadFilter=()=>({Q:{},frequency:param(),connect(node){this.output=node}});
  ctx.createOscillator=()=>{
    const osc={frequency:param(),connect(node){this.output=node},start(){},stop(t){this.end=t}};
    oscillators.push(osc);return osc;
  };
  const [strings,beat,piano]=sounds;
  audio.surface('descent',{main:.1,plasma:.4});
  const pitch=oscillators[0].frequency.value;
  const wind=sounds.at(-1),filter=wind.output;
  assert.ok(wind.loop&&filter.frequency.value>0);
  assert.ok(strings.output.gain.value>0);
  ctx.currentTime=1;audio.surface('shore',{});
  assert.equal(oscillators[0].output.output.gain.value,0);
  const shore=piano.output.output.gain.value;
  ctx.currentTime=2;audio.surface('market',{});
  assert.ok(piano.output.output.gain.value>0&&piano.output.output.gain.value<shore);
  ctx.currentTime=3;audio.surface('ascent',{main:1});
  assert.ok(oscillators[0].frequency.value>pitch);
  assert.ok(beat.output.output.gain.value>0);
  assert.equal(sounds.filter(s=>s.loop).length,4);
  ctx.currentTime=4;audio.surface('');
  assert.ok(wind.end>4&&strings.end>4&&oscillators.every(o=>o.end>4));
  audio.scene('chart');audio.surface('');
  assert.equal(sounds.at(-1).end,undefined);
});

test('a received message lowers music relative to the user setting and restores on close', async()=>{
  const {audio,gains,ready,sounds}=fixture('title');await ready;
  const music=gains[2].gain,before=sounds.filter(v=>v.loop).length;
  audio.levels(.8,.4);
  audio.epilogue('sale',2);
  assert.ok(music.value<.14);
  audio.epilogue('visit',0);
  assert.ok(music.value>.14&&music.value<.4);
  audio.epilogue();
  assert.equal(music.value,.4);
  assert.equal(sounds.filter(v=>v.loop).length,before);
});

test('the epilogue does not unmute a silent score',async()=>{
  const {audio,gains,ready}=fixture('title');await ready;
  audio.levels(1,0);audio.epilogue('visit',1);
  assert.equal(gains[2].gain.value,0);
  audio.epilogue();
  assert.equal(gains[2].gain.value,0);
});
