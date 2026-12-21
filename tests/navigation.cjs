const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const nav = runInNewContext(readFileSync(join(__dirname, '..', 'navigation.js'), 'utf8') + '\nOrbitNav');
const goal = { x: 7200, y: 0 };
const ship = { x: 0, y: 0, z: 0, vx: 200, vy: 0, vz: 0 };

test('automatic depth recovery only runs in overhead free flight with pitch released',()=>{
  assert.ok(nav.autoLevel(1,false,0));
  for(const args of [[1,true,0],[1,false,1],[1,false,-1],[2,false,0],[3,false,0]]){
    assert.equal(nav.autoLevel(...args),false);
  }
});
test('after an impact levelling arrests drift gradually without braking planar motion',()=>{
  for(const hz of [30,60,120])for(const sign of [-1,1]){
    const p={...ship,z:18*sign,vz:90*sign,vy:-47,pitch:0};
    nav.levelDepth(p,1/hz);
    assert.ok(p.vz*sign>0&&p.vz*sign<90);
    for(let i=0;i<hz*5;i++){
      p.z+=p.vz/hz;
      if(nav.levelDepth(p,1/hz))break;
    }
    assert.deepEqual([p.vx,p.vy,p.z,p.vz],[200,-47,0,0]);
  }
});

test('orbital coasting preserves world velocity even during attitude changes or after a boost',()=>{
  const actor={vx:480,vy:27,vz:-13,a:0,pitch:0},drive={limit:200,accel:160};
  for(let frame=0;frame<600;frame++){
    actor.a+=.02;actor.pitch=Math.sin(frame*.015);
    nav.thrust(actor,drive,0,0,false,1/60);
  }
  assert.deepEqual([actor.vx,actor.vy,actor.vz],[480,27,-13]);
  actor.a=actor.pitch=0;
  nav.thrust(actor,drive,1,0,false,.1);
  assert.deepEqual([actor.vx,actor.vy,actor.vz],[480,27,-13]);
  nav.thrust(actor,drive,-1,0,false,.1);
  assert.ok(actor.vx<480);assert.equal(actor.vy,27);assert.equal(actor.vz,-13);
});

test('pitched thrust and lateral jets add only their directed impulses',()=>{
  const actor={vx:60,vy:0,vz:5,a:Math.PI/2,pitch:Math.PI/4},drive={limit:200,accel:160};
  nav.thrust(actor,drive,1,0,false,.1);
  assert.equal(actor.vx,60);
  assert.ok(Math.abs(actor.vy-16/Math.sqrt(2))<1e-8);
  assert.ok(Math.abs(actor.vz-5-16/Math.sqrt(2))<1e-8);
  const {vy,vz}=actor;
  nav.thrust(actor,drive,0,1,false,.1);
  assert.ok(actor.vx<60);assert.equal(actor.vz,vz);assert.ok(Math.abs(actor.vy-vy)<1e-8);
});

test('range and closing time use the same orbital length and clock as the moving ship', () => {
  const before = nav.leg(ship, goal, nav.entryUnits);
  const after = nav.leg({ ...ship, x: ship.vx }, goal, nav.entryUnits);
  assert.equal(before.km, 14620);
  assert.equal(before.km - after.km, nav.velocity(ship.vx) * nav.cruiseRate);
  assert.ok(Math.abs(before.eta - after.eta - nav.cruiseRate) < 1e-8);
  assert.equal(nav.leg({ ...ship, vx: -10 }, goal).eta, null);
  assert.equal(nav.leg({ ...ship, x: goal.x - nav.entryUnits }, goal, nav.entryUnits).km, 0);
});
