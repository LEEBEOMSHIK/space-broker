const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..');
async function fixture(offline=false,weaponBank=false){
  const files=[],sounds=[];
  const fetch=async name=>{
    const bytes=fs.readFileSync(path.join(root,name));
    assert.equal(bytes.toString('ascii',0,4),'OggS');
    files.push(name);
    if((offline&&name.endsWith("field-recordings.ogg"))||(!weaponBank&&name.endsWith("weapon-takes.ogg")))return {ok:false};
    return {ok:true,arrayBuffer:async()=>bytes};
  };
  const score=vm.runInNewContext(fs.readFileSync(path.join(root,'slo-soundtrack.js'),'utf8')+'\nSloSoundtrack',{fetch});
  const param=()=>({setTargetAtTime(){},setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){}});
  const ctx={currentTime:1,decodeAudioData:async bytes=>({duration:weaponBank?90.5:46,id:bytes.length}),
    createBiquadFilter:()=>({frequency:param(),connect(){}}),
    createStereoPanner:()=>({pan:param(),connect(){}}),
    createGain:()=>({gain:param(),connect(){}}),
    createBufferSource:()=>({playbackRate:param(),connect(node){this.level=node.gain?.value},
      start(t,offset){this.at=t;this.offset=offset;sounds.push(this)},stop(t){this.stopAt=t}})};
  const scorePlayer=score.create(ctx,{}, {},()=>{});
  await scorePlayer.ready;
  assert.equal(files.length,5);
  return {scorePlayer,ctx,sounds,score,param};
}
test('repeated hits rotate takes, and armour, material, break and a heavy strike select different sounds',async()=>{
  const {scorePlayer:s,sounds}=await fixture();
  for(let i=0;i<20;i++)s.hit({liquid:true,side:0});
  for(let i=1;i<sounds.length;i++)assert.notEqual(sounds[i].offset,sounds[i-1].offset);
  assert.ok(new Set(sounds.map(a=>a.offset)).size>=4);
  assert.ok(sounds.every(a=>a.offset<4.5));
  const kind=i=>Math.floor(sounds.at(i).offset/4.5);
  s.hit({liquid:true,kill:true,side:0});assert.equal(kind(-1),3);
  s.hit({armor:true,side:0});assert.equal(kind(-1),2);
  s.hit({kill:true,side:0,melee:true});assert.equal(kind(-2),4);assert.equal(kind(-1),6);
  s.hit({liquid:true,chief:true,side:0});assert.equal(kind(-2),2);
  s.hit({liquid:true,chief:true,exposed:true,side:0});
  assert.equal(kind(-3),4);assert.equal(kind(-1),10);
});
test('a boss changes the track once, pause stops it and resume preserves its position',async()=>{
  const {scorePlayer:s,ctx,sounds}=await fixture();
  const battle={mode:'combat',swarm:{wave:2}};
  s.update(battle,true);ctx.currentTime+=3;
  battle.swarm.chief={};s.update(battle,true);s.update(battle,true);
  assert.equal(sounds.length,2);assert.notEqual(sounds[0].buffer.id,sounds[1].buffer.id);
  ctx.currentTime+=4;s.update(battle,false);assert.ok(sounds[1].stopAt);
  ctx.currentTime+=13;s.update(battle,true);assert.equal(sounds[2].offset,sounds[1].offset+4);
  battle.swarm.chief=null;s.update(battle,true);
  assert.equal(sounds[3].buffer.id,sounds[0].buffer.id);
});

test('recordings rotate three takes and keep attack, mechanism and fracture separate',async()=>{
  const {scorePlayer:s,sounds}=await fixture();
  const group=a=>Math.floor(a.offset/2.25);
  let last;
  for(let j=0;j<10;j++){
    const batch=[];
    for(let i=0;i<3;i++){
      assert.ok(s.foley({weapon:'well',melee:true,material:'quartz',kill:true}));
      const notes=sounds.slice(-4);
      assert.deepEqual(notes.map(group),[5,9,3,6]);
      assert.notEqual(last,notes[0].offset);
      batch.push(last=notes[0].offset);
    }
    assert.equal(new Set(batch).size,3);
  }
  s.foley({weapon:'life',melee:true,liquid:true,kill:true});
  assert.deepEqual(sounds.slice(-2).map(group),[7,9]);
  s.foley({weapon:'wall',melee:true,armor:true});
  assert.deepEqual(sounds.slice(-2).map(group),[1,9]);
  s.foley({weapon:'well',melee:true,ground:true});
  assert.deepEqual(sounds.slice(-2).map(group),[6,3]);
});
test('all 16 personal weapons have contact audio, with fallback on missing media',async()=>{
  const {scorePlayer:s,sounds}=await fixture(),fallback=await fixture(true);
  for(const weapon of ['rush','gun','bot','matter','well','life','wall','time']){
    for(const melee of [true,false]){
      const cue={weapon,melee,side:-.5};
      assert.ok(s.foley(cue));
      assert.equal(fallback.scorePlayer.foley(cue),false);
    }
  }
  assert.equal(sounds.length,36);
  assert.ok(sounds.every(a=>a.offset>=0&&a.offset<22.5&&a.playbackRate.value>0&&a.playbackRate.value<=1.05));
  assert.equal(fallback.sounds.length,0);
});

test('the pass leads the contact, empty swings play no impact, feedback uses short dry takes',async()=>{
  const {scorePlayer:s,sounds,ctx}=await fixture();
  const kind=a=>Math.floor(a.offset/2.25);
  const swing={id:'rush',stage:0,wind:.17};
  assert.ok(s.air(swing));
  assert.deepEqual(sounds.map(kind),[8]);
  const pass=sounds[0],contact=ctx.currentTime+swing.wind;
  const peak=pass.at+.09/pass.playbackRate.value;
  assert.ok(peak<contact&&peak>contact-.03);
  ctx.currentTime=contact;
  s.foley({weapon:'rush',melee:true});
  assert.deepEqual(sounds.map(kind),[8,2,9]);
  assert.ok(sounds[1].at<sounds[2].at);
  s.debris('pickup');assert.equal(kind(sounds.at(-1)),3);
  s.debris('combo');assert.equal(kind(sounds.at(-1)),6);
  assert.ok(sounds.every(a=>a.stopAt-a.at<.3));
  const offline=await fixture(true);
  assert.equal(offline.scorePlayer.air(swing),false);
  assert.equal(offline.scorePlayer.debris('shieldHit'),false);
});

test('25 combo moves have separate wind and impact performances, with distinct mechanisms for all 8 ranged weapons',async()=>{
  const {scorePlayer:s,sounds}=await fixture(false,true);
  assert.ok(s.weaponTakes);
  const cues=new Set();
  function check(trigger){
    const offsets=[];
    for(let i=0;i<2;i++){
      sounds.length=0;
      assert.equal(trigger(),true);
      assert.equal(sounds.length,1);
      const a=sounds[0];
      assert.ok(a.offset>=0&&a.offset+.601<87.5);
      offsets.push(a.offset);
    }
    assert.equal(Math.abs(offsets[0]-offsets[1]),.625);
    const pair=Math.floor(offsets[0]/1.25);
    assert.equal(Math.floor(offsets[1]/1.25),pair);
    assert.ok(!cues.has(pair),'reused cue '+pair);
    cues.add(pair);
  }
  for(const weapon of ['rush','gun','bot','matter','well','life','wall','time']){
    const n=weapon==='rush'?4:3;
    for(let stage=0;stage<n;stage++){
      check(()=>s.air({id:weapon,stage,last:stage===n-1,wind:.21}));
      check(()=>s.foley({weapon,stage,melee:true,finisher:stage===n-1}));
    }
    check(()=>s.fire(weapon,1));
    check(()=>s.foley({weapon,melee:false}));
  }
  for(const weapon of ['well','bot'])check(()=>s.foley({weapon,melee:true,ground:true}));
  for(const weapon of ['time','life'])check(()=>s.foley({weapon,melee:true,secondary:true}));
  assert.equal(cues.size,70);
});

test('the battle mixer routes all move stages without adding a generic impact to blades',async()=>{
  const {score,ctx,sounds,param}=await fixture(false,true);
  ctx.sampleRate=24000;
  ctx.createDynamicsCompressor=()=>({connect(){},threshold:param(),ratio:param(),attack:param(),release:param(),knee:param()});
  ctx.createDelay=()=>({connect(){},delayTime:param()});
  ctx.createBuffer=(c,n)=>({getChannelData:()=>new Float32Array(n)});
  ctx.createGain=()=>({gain:{...param(),cancelScheduledValues(){}},connect(){}});
  ctx.createBufferSource=()=>({playbackRate:param(),connect(){},start(t,off){sounds.push({off})},stop(){}});
  const audio=vm.runInNewContext(fs.readFileSync(path.join(root,'bank-audio.js'),'utf8')+'\nBankAudio',{SloSoundtrack:score});
  const mix=audio.create(ctx);
  await mix.ready;
  mix.update({mode:'combat',swarm:{wave:3}},true);
  for(const weapon of ['rush','gun','bot','matter','well','life','wall','time']){
    for(let stage=0;stage<(weapon==='rush'?4:3);stage++){
      sounds.length=0;
      assert.ok(mix.effect('swing','personal',{id:weapon,stage,wind:.21}));
      assert.equal(sounds.length,1);
      ctx.currentTime+=.21;
      assert.ok(mix.hit({weapon,melee:true,stage,side:0}));
      assert.equal(sounds.length,['bot','well','wall'].includes(weapon)?3:2);
      assert.equal(Math.floor(sounds[1].off/1.25)-Math.floor(sounds[0].off/1.25),25);
    }
    sounds.length=0;
    assert.ok(mix.effect('pulse','personal',{id:weapon,side:0}));
    assert.ok(mix.hit({weapon,melee:false,side:0}));
    assert.equal(sounds.length,2);
    assert.equal(Math.floor(sounds[1].off/1.25)-Math.floor(sounds[0].off/1.25),8);
  }
});

test('spin and charge audio follow the actual state and release when it ends',async()=>{
  for(const [major,state] of [['gun',{charge:.6}],['wall',{rpm:.7}],['matter',{fire:true}]]){
    const {scorePlayer:s,ctx,sounds}=await fixture(false,true);
    const swarm={personal:state,crew:{major},wave:3};
    const b={mode:'combat',swarm,kit:{tool:1,ammo:5}};
    s.update(b,true);
    const motor=sounds.find(v=>v.loop&&v.offset>0);
    assert.ok(motor,major);
    ctx.currentTime+=.1;s.update(b,true);
    assert.equal(sounds.filter(v=>v.loop&&v.offset>0).length,1);
    ctx.currentTime+=.1;s.update(b,false);
    assert.ok(motor.stopAt>=ctx.currentTime&&motor.stopAt<ctx.currentTime+.3);
  }
});

test('shared hammer and blades use different contact sounds from a bullet or their own swing',async()=>{
  const {scorePlayer:s,sounds,ctx}=await fixture(false,true);
  const play=action=>{sounds.length=0;ctx.currentTime+=1;action();return sounds[0]};
  const hits=new Set();
  for(const id of ['gravity','moon','baton']){
    const whoosh=play(()=>s.effect('swing',id,false));
    const impact=play(()=>s.hit({melee:true,implement:id}));
    assert.ok(impact.buffer!==whoosh.buffer||Math.abs(impact.offset-whoosh.offset)>.7);
    hits.add(Math.floor(impact.offset/1.25));
  }
  assert.equal(hits.size,3);
  const report=play(()=>s.effect('pulse','scatter',false));
  assert.ok(report.offset>=62.5 && report.offset<72.5);
});
test('gunfire leads the hit while a blade or hammer emphasizes contact',async()=>{
  const {scorePlayer:s,sounds}=await fixture(false,true);
  for(const id of ['rush','gun','wall']){
    sounds.length=0;
    s.fire(id,0);s.foley({weapon:id,melee:false});
    assert.ok(sounds[0].level>1.45*sounds[1].level,id);
  }
});
