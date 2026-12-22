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
