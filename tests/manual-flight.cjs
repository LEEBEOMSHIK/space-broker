const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');

const scripts = ['lander.js', 'planet.js'].map(file => readFileSync(join(__dirname, '..', file), 'utf8'));
const { lander, planet } = runInNewContext(scripts.join('\n') + '\n;({lander:Lander,planet:PlanetSurface})', {
  Image: class {}, SceneGraphics: null
});

function ship(fps) {
  const motion = planet.start(), position = { x: 0, y: 0 };
  lander.plant(motion, position, planet.height);
  function fly(seconds, { pitch = 0, turn = 0, lift = 0, engine = false, brake = false, fine = false } = {}, until) {
    for (let frame = 0; frame < seconds * fps; frame++) {
      planet.descend(motion, position, 1 / fps, pitch, turn, lift, fine, engine, brake);
      if (until?.()) return true;
    }
    return false;
  }
  return { motion, position, fly };
}

for (const fps of [20, 60, 120]) {
  test(`powered pitch-over and shallow orbital insertion at ${fps} fps`, () => {
    const { motion, fly } = ship(fps);
    fly(90, { lift: 1 });
    assert.ok(lander.altitude(motion.alt) < 400);
    assert.ok(lander.horizontalSpeed(motion) < 1);
    fly(.95, { pitch: -1 });
    assert.ok(fly(65, { engine: true }, () => lander.altitude(motion.alt) >= 100000));
    assert.equal(lander.canOrbit(motion), false);
    fly(.57, { pitch: 1, engine: true });
    assert.ok(fly(40, { engine: true }, () => lander.canOrbit(motion) && motion.landingSpeed >= 0));
  });
}

test('pitch changes an unpowered descent path', () => {
  function glide(angle) {
    const { motion, fly } = ship(60);
    Object.assign(motion, { contact: false, alt: 280, worldZ: 280, vx: 25, landingSpeed: -4, pitch: angle, trim: angle });
    fly(.8);
    return lander.pathAngle(motion);
  }
  assert.ok(glide(.28) > glide(-.28) + .08);
});

test('steering and braking place the ship at two separate safe sites', () => {
  for (const turn of [-1, 1]) {
    const { motion, position, fly } = ship(60);
    fly(2.5, { lift: 1 });
    fly(1.45, { turn });
    fly(1.4, { engine: true });
    fly(4, { brake: true });
    fly(45, { lift: -1, fine: true, brake: true });
    assert.equal(motion.feet, 4);
    assert.equal(motion.damage, 0);
    assert.ok(Math.hypot(position.x, position.y - turn * 8) < 2);
  }
});
