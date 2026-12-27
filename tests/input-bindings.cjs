'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'..','pilot-input.js'),'utf8');
function setup(data){
  const api=vm.runInNewContext(source+';PilotInput',{});
  api.configure(data);return api;
}
test('per-context swaps affect physical inputs and help once, and survive reload',()=>{
  const controls=setup();
  assert.ok(controls.assign('wave','keys','f','q'));
  const api=setup(JSON.parse(JSON.stringify(controls.mappings)));
  assert.equal(api.logical({key:'Q',code:'KeyQ'},'wave'),'f');
  assert.equal(api.logical({key:'q',code:'KeyQ',type:'keyup'},'menu'),'f');
  assert.equal(api.logical({key:'f'},'wave'),'q');
  assert.equal(api.logical({key:'f'},'field'),'f');
  assert.equal(api.format('wave','F 근접 → Space → Q 연계기'),'Q 근접 → Space → F 연계기');
  assert.equal(api.format('field','F로 중단'),'F로 중단');
  assert.equal(api.assign('field','keys','f','Escape'),false);
  assert.equal(api.assign('field','keys','f','p'),true);
  assert.equal(api.logical({key:'ㅔ',code:'KeyP'},'field'),'f');
  assert.notEqual(api.logical({key:'f'},'field'),'f');
  assert.equal(api.format('field','F로 중단'),'P로 중단');
  assert.equal(api.format('field','FPS / SHIFT'),'FPS / SHIFT');
});
test('gameplay pad swaps preserve menu, other modes and stick movement',()=>{
  const api=setup();
  api.assign('field','pad',7,5);
  api.assign('wave','pad',14,0);
  api.assign('flight','pad',2,1);
  const pressed=(mode,id)=>[...api.actions({buttons:{[id]:{pressed:true}},axes:[0,0,0,0]},mode)];
  assert.deepEqual(pressed('field',5),['f']);
  assert.deepEqual(pressed('field',7),['b']);
  assert.deepEqual(pressed('wave',0),['q']);
  assert.deepEqual(pressed('menu',0),['Enter']);
  assert.deepEqual(pressed('guide',0),['Enter']);
  assert.deepEqual(pressed('aim',1),['q']);
  assert.equal(api.fieldHint('F 사용'),'RB 사용');
  assert.equal(api.waveHint('Q / E / F / Space'),'A / ← / X / RT');
  assert.equal(api.flightHint('Q / C'),'B / X');
  api.assign('flight','pad',3,5);
  assert.equal(api.flightHint('H duration +50%'),'RB duration +50%');
  assert.equal(api.flightHint('A / D · Z / X'),'RS ← / RS → · LS ← / LS →');
  assert.equal(api.assign('wave','pad',7,9),false);
});
test('flight trigger and boost stay matched in route tips, weapon dial and real inputs',()=>{
  const edit=setup();
  for(const [device,from,to] of [['keys',' ','k'],['keys','Shift','p'],['pad',7,5],['pad',4,6]]){
    assert.ok(edit.assign('flight',device,from,to));
  }
  const api=setup(JSON.parse(JSON.stringify(edit.mappings)));
  const tip='Shift로 스친 뒤 Space로 폭파하세요.';
  assert.equal(api.hint(tip),'P로 스친 뒤 K로 폭파하세요.');
  assert.equal(api.flightHint(tip),'LT로 스친 뒤 RB로 폭파하세요.');
  assert.equal(api.label('Space'),'K');
  assert.equal(api.logical({key:'k'},'flight'),' ');
  assert.equal(api.logical({key:'p'},'flight'),'Shift');
  assert.deepEqual([...api.actions({axes:[],buttons:{5:{pressed:true},6:{pressed:true}}},'flight')],['Shift',' ']);
  assert.equal(api.flightHint('L 레이저 · Space 놓기'),'RT 레이저 · RB 놓기');
  assert.equal(api.waveHint('Shift / Space'),'LB / RT');
});
test('ignore incomplete or duplicate saved mappings and restore defaults',()=>{
  const api=setup({field:{keys:['f','f']},wave:{pad:new Array(15).fill(1)}});
  assert.equal(api.binding('field','F'),'F');
  assert.equal(api.waveHint('Space'),'RT');
  api.assign('flight','keys','w','i');
  assert.equal(api.format('flight','WASD / W/S'),'IASD / I/S');
  api.configure({});
  assert.equal(api.format('flight','WASD / W/S'),'WASD / W/S');
});
