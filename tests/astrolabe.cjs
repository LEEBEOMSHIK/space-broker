const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const hud=vm.runInNewContext(fs.readFileSync(require.resolve('../orbit-feedback.js'),'utf8')+';OrbitFeedback');
test('HUD keeps the central combat readouts clear of both instrument columns',()=>{
  for(const [w,h] of [[1920,1155],[1280,597],[778,564],[820,719],[640,400],[2560,1400]]){
    const frame=hud.layout(w,h),middle=frame.width/2;
    assert.ok(frame.scale<=1.24);
    assert.ok(Math.abs(frame.width*frame.scale-w)<.001);
    assert.ok(middle-211>17+204+12,'boss gauge overlaps receiver');
    assert.ok(middle-132>17+292+5,'counter prompt overlaps hull');
    assert.ok(frame.height-16-169>16+182+23,'map overlaps movement hint');
  }
});
require('../combat-rate.js');
require('../pilot-input.js');
test('DPS counts capped damage and expires only on simulation time',()=>{
  const a={},b={};
  CombatRate.hit(a,2,19);
  CombatRate.hit(a,10,0);
  CombatRate.hit(a,0,5);
  CombatRate.tick(a,1);
  CombatRate.hit(a,5,4);
  assert.equal(CombatRate.read(a),2);
  assert.equal(CombatRate.read(b),0);
  CombatRate.tick(a,2);
  assert.equal(CombatRate.read(a),4/3);
  CombatRate.tick(a,1);
  assert.equal(CombatRate.read(a),0);
});
test('pad left stick strafes before the maneuver, right stick turns independently',()=>{
  const p={axes:[-.7,-.9,.85,0],buttons:[null,{pressed:true}]};
  assert.deepEqual([...PilotInput.actions(p,'flight')],['w','z','d','c']);
  assert.deepEqual([...PilotInput.actions({axes:[.22,0,-.24,.14],buttons:[]},'flight')],[]);
  assert.deepEqual([...PilotInput.actions({axes:[.41,0,0,0],buttons:[]},'flight',new Set(['x']))],['x']);
});
test('tutorial and interaction remap by context',()=>{
  const p={axes:[0,0,0,0],buttons:[{pressed:true}]};
  assert.deepEqual([...PilotInput.actions(p,'guide')],['Enter']);
  assert.deepEqual([...PilotInput.actions(p,'story')],['Enter']);
  assert.deepEqual([...PilotInput.actions(p,'field')],['e']);
  p.buttons[0].pressed=false;p.buttons[7]={pressed:true};
  for(const [mode,key] of [['field','f'],['land','r'],['wave',' '],['flight',' ']])
    assert.deepEqual([...PilotInput.actions(p,mode)],[key]);
});
test('Link guide controls follow wave mappings and use separate navigation while paused',()=>{
  const action=(mode,key)=>{
    const buttons=[];buttons[key]={pressed:true};
    return [...PilotInput.actions({axes:[0,0,0,0],buttons},mode)];
  };
  for(const [key,label] of [[2,'f'],[3,'r'],[7,' '],[11,'h'],[14,'q']])
    assert.deepEqual(action('wave',key),[label]);
  assert.deepEqual(action('guide',14),['ArrowLeft']);
  assert.deepEqual(action('guide',1),['ArrowLeft']);
  assert.deepEqual(action('guide',0),['Enter']);
  assert.deepEqual(action('guide',7),[]);
  assert.equal(PilotInput.waveHint('Space → F / Q / H'),'RT → X / ← / RS');
});
test('controller hints distinguish flight and on-foot controls',()=>{
  assert.equal(PilotInput.landHint('X 감속　 V 하강　 Shift 정밀 제어'),'B 감속　 LT 하강　 LB 정밀 제어');
  assert.equal(PilotInput.waveHint('E 채집　 R → Space　 Q 연계기'),'A 채집　 Y → RT　 ← 연계기');
  assert.equal(PilotInput.flightHint('T 항로 복귀 · Space 반격'),'→ 항로 복귀 · RT 반격');
  assert.equal(PilotInput.fieldHint('Space 점프 · F 사용'),'B 점프 · RT 사용');
  assert.equal(PilotInput.waveHint('Space 공격 · G 방어'),'RT 공격 · B 방어');
});
