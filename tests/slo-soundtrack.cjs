const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..');
async function fixture(){
  const files=[],sounds=[];
  const fetch=async name=>{
    const bytes=fs.readFileSync(path.join(root,name));
    assert.equal(bytes.toString('ascii',0,4),'OggS');
    files.push(name);
    return {ok:true,arrayBuffer:async()=>bytes};
  };
  const score=vm.runInNewContext(fs.readFileSync(path.join(root,'slo-soundtrack.js'),'utf8')+'\nSloSoundtrack',{fetch});
  const param=()=>({setTargetAtTime(){},setValueAtTime(){}});
  const ctx={currentTime:1,decodeAudioData:async bytes=>({duration:46,id:bytes.length}),
    createBiquadFilter:()=>({frequency:param(),connect(){}}),
    createStereoPanner:()=>({pan:param(),connect(){}}),
    createGain:()=>({gain:param(),connect(){}}),
    createBufferSource:()=>({playbackRate:param(),connect(){},
      start(t,offset){this.offset=offset;sounds.push(this)},stop(t){this.stopAt=t}})};
  const scorePlayer=score.create(ctx,{}, {},()=>{});
  await scorePlayer.ready;
  assert.equal(files.length,3);
  return {scorePlayer,ctx,sounds};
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
