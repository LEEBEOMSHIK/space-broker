'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const createResponse=require('../tools/slo-response.cjs');

test('one defensive decision per windup, with no early input',()=>{
  const log=[],pilot=createResponse(61,0,log),tell={},ticks=[];
  for(let tick=0;tick<90;tick++){
    pilot.notice(tick,'step',tell,i=>ticks.push(i));
    pilot.apply(tick);
  }
  assert.equal(log.length,1);
  assert.ok(log[0].delay>=12&&log[0].delay<=22);
  assert.deepEqual(ticks,[log[0].delay]);
});
test('a missed tell is never rerolled, and does not block a new tell',()=>{
  const log=[],pilot=createResponse(82,1,log),tell={};
  for(let tick=0;tick<90;tick++){
    pilot.notice(tick,'slam',tell,assert.fail);
    pilot.apply(tick);
  }
  pilot.notice(90,'step',{},assert.fail);
  pilot.apply(150);
  assert.equal(log.length,2);
  assert.ok(log.every(x=>x.miss&&x.applied===undefined));
});
test('guard can overlap an escape and the same seed repeats the same delays',()=>{
  function sample(rate){
    const log=[],pilot=createResponse(345,rate,log);
    for(let tick=0;tick<10000;tick+=100){
      pilot.notice(tick,'step',{},()=>true);
      pilot.notice(tick,'guard',{},()=>true);
      for(let i=tick;i<tick+30;i++)pilot.apply(i);
    }
    return log;
  }
  const standard=sample(0),fallible=sample(.16);
  assert.deepEqual(fallible,sample(.16));
  assert.equal(standard.length,200);
  assert.deepEqual(standard.map(e=>e.delay),fallible.map(e=>e.delay));
  assert.ok(fallible.some(e=>e.miss)&&fallible.some(e=>e.accepted));
});

test('the patrol pilot can guard before the first cooldown and logs skipped dodges',()=>{
  const root=require('node:path').resolve(__dirname,'..');
  const output=require('node:child_process').execFileSync(process.execPath,
    ['tools/slo-patrol-balance.cjs','--voyage','--easy','--reaction','--crew=rush','--one'],
    {cwd:root,encoding:'utf8',windowsHide:true});
  const run=JSON.parse(output);
  assert.equal(run.style,'reaction');
  const events=run.zones.flatMap(z=>z.inputs);
  assert.ok(events.some(e=>e.kind==='guard'&&e.accepted));
  assert.ok(events.some(e=>e.kind==='step'&&e.miss));
  for(const e of events){
    if(e.miss)assert.equal(e.applied,undefined);
    if(e.applied!==undefined)assert.equal(e.applied-e.tick,e.delay);
  }
});
