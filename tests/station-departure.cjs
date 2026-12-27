const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=name=>fs.readFileSync(require.resolve('../'+name+'.js'),'utf8');
function setup(){
  const files=['station-account','station-orders','deep-space','station-shift','station-deck','first-voyage'];
  const Origin={settings:{language:'ko'}};
  const api=vm.runInNewContext(files.map(source).join('\n')+
    ';({A:StationAccount,D:StationDeck,F:FirstVoyage})',
    {Origin,addEventListener(){},document:{addEventListener(){}},structuredClone});
  const a=api.A.empty();
  function trip(craft='C'){
    return {craft,journey:{fit:api.A.fit(a,craft)}};
  }
  return {...api,a,trip,Origin};
}
test('Only an initial departure requires Ruan. Returning pilots can reach the lock without accepting another job',()=>{
  const {a,trip,F,D}=setup();
  const initial=trip();
  assert.equal(F.briefing(initial),null);
  assert.equal(D.cleared(initial),false);
  initial.ruanJob=true;
  assert.ok(D.cleared(initial));
  a.paid.push('first');
  const returning=trip(),s=D.start();
  assert.equal(returning.ruanJob,undefined);
  assert.ok(D.cleared(returning));
  assert.equal(D.board(s,D.cleared(returning)),false);
  for(const [key,target,axis] of [['w',-5.6,'y'],['d',7,'x'],['w',0,'y']]){
    for(let i=0;i<500&&s.p[axis]<target;i++)D.step(s,1/60,new Set([key]),D.cleared(returning));
    for(let i=0;i<24;i++)D.step(s,1/60,new Set(),D.cleared(returning));
  }
  assert.equal(D.nearby(s),'board');
  assert.equal(D.board(s,D.cleared(returning)),true);
  assert.equal(returning.ruanJob,undefined);
});
test('A station briefing follows missing plates and an active commission without revealing Earth prematurely',()=>{
  const {a,trip,F}=setup();
  a.paid.push('first');
  assert.match(F.briefing(trip()),/원수/);
  a.board.plates.slo=1;
  assert.match(F.briefing(trip()),/이렌/);
  a.board.active='tal';
  assert.match(F.briefing(trip()),/바루/);
  a.board.plates.neve=a.board.plates.tal=1;
  assert.match(F.briefing(trip()),/기준별/);
  assert.doesNotMatch(F.briefing(trip()),/지구/);
});
test('Equipment, licence buyer and existing visit each change the departure message in all four languages',()=>{
  const {a,trip,F,Origin}=setup();
  a.paid.push('first');
  a.board.matched=true;
  a.ships.C={interstellar:['atlas','lens','jump']};
  for(const [language,drive,flag,buyer] of [
    ['ko','웜홀 간섭계','기함','루안'],['en','Wormhole','flagship','Ruan'],
    ['ja','ワームホール','旗艦','ルアン'],['zh-Hans','虫洞','旗舰','卢安']
  ]){
    Origin.settings.language=language;
    a.board.endings={};
    assert.ok(F.briefing(trip()).includes(drive));
    assert.ok(F.briefing(trip()).includes(flag));
    assert.ok(F.briefing(trip()).includes(buyer));
    assert.ok(!F.briefing(trip('A')).includes(drive));
    a.board.endings.sale={port:'slo'};
    assert.ok(!F.briefing(trip()).includes(buyer));
    assert.ok(F.briefing(trip()).includes(flag));
    a.board.endings.visit={route:'lens'};
    assert.ok(!F.briefing(trip()).includes(flag));
    delete a.board.endings.sale;
    assert.ok(F.briefing(trip()).includes(buyer));
    assert.ok(!F.briefing(trip()).includes(flag));
  }
});
