const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=file=>fs.readFileSync(require.resolve('../'+file+'.js'),'utf8');
const StationShift=vm.runInNewContext(source('station-shift')+';StationShift');
const deck=vm.runInNewContext(source('station-deck')+';StationDeck',{StationShift});

// Exercise the cinematic clock, door and real gangway collisions without a GPU.
function returning(motion=true){
  let now=0,raf,count=0,keydown;
  const keys=new Set(),s=deck.start(),game={},elements={},cues=[];
  const node=()=>({dataset:{},style:{},clientWidth:0,clientHeight:0,
    remove(){},append(){},replaceChildren(){},getContext(){return {}},
    setAttribute(){},querySelectorAll(){return []},
    querySelector(k){return elements[k]??=node()}});
  const document={createElement:node,getElementById:()=>game,body:node(),addEventListener(){}};
  const api=vm.runInNewContext(source('first-voyage')+';FirstVoyage',{
    addEventListener(k,f){if(k==='keydown')keydown=f},
    devicePixelRatio:1,performance:{now:()=>now},document,requestAnimationFrame(f){raf=f},cancelAnimationFrame(){raf=null},
    Origin:{settings:{language:'ko',motion},t:id=>id},
    PilotInput:{format:(m,k)=>k,buttons:['A']},
    DepartureAudio:{scene(){},cue(id){cues.push(id)}},
    StationDeck:{create:()=>({s,keys,render(){},update(dt){deck.step(s,dt,keys,true)}})}
  });
  api.inbound({craft:'C'},()=>count++);
  return {s,api,game,cues,get count(){return count},
    until(seconds){while(raf&&now<seconds*1000){now+=1000/30;raf()}},
    skip(){keydown({key:' ',preventDefault(){},stopImmediatePropagation(){}})}};
}
test('Arrival locks input through mooring, connects the ramp and walks the pilot onto the deck before settlement',()=>{
  const r=returning();
  assert.ok(r.game.inert&&r.api.active);
  r.until(6);assert.ok(r.s.lift>4);
  r.until(9);assert.ok(r.s.lift<2);assert.equal(r.s.slide,0);
  r.until(10.3);assert.ok(r.s.slide>.8);assert.ok(r.s.z>1);
  r.until(13.8);assert.ok(r.s.p.y < -4);assert.equal(r.s.z,0);
  assert.equal(r.count,0);
  r.until(15);assert.equal(r.count,1);assert.equal(r.game.inert,false);
  assert.deepEqual(r.cues,['tune','board','engage','open']);
});
test('Skipping and reduced motion still release control and settle once',()=>{
  const r=returning();r.until(3);r.skip();r.skip();r.until(20);
  assert.equal(r.count,1);assert.ok(!r.api.active&&!r.game.inert);
  const short=returning(false);short.until(6);
  assert.ok(short.s.p.y < -4);assert.equal(short.count,1);
});
