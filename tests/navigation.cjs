const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const nav = runInNewContext(readFileSync(join(__dirname, '..', 'navigation.js'), 'utf8') + '\nOrbitNav');
const goal = { x: 7200, y: 0 };
const ship = { x: 0, y: 0, z: 0, vx: 200, vy: 0, vz: 0 };

test('range and closing time use the same orbital length and clock as the moving ship', () => {
  const before = nav.leg(ship, goal, nav.entryUnits);
  const after = nav.leg({ ...ship, x: ship.vx }, goal, nav.entryUnits);
  assert.equal(before.km, 14620);
  assert.equal(before.km - after.km, nav.velocity(ship.vx) * nav.cruiseRate);
  assert.ok(Math.abs(before.eta - after.eta - nav.cruiseRate) < 1e-8);
  assert.equal(nav.leg({ ...ship, vx: -10 }, goal).eta, null);
  assert.equal(nav.leg({ ...ship, x: goal.x - nav.entryUnits }, goal, nav.entryUnits).km, 0);
});
