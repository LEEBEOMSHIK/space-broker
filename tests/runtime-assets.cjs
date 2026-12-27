'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { audit } = require('../tools/check-runtime-assets.cjs');

test('check static runtime assets and report unresolved paths separately', () => {
  const { required, optional, dynamic, errors } = audit();
  assert.deepEqual(errors, []);
  for (const name of [
    'index.html', 'assets/eva/field-arms.js', 'assets/eva/field-arms.glb',
    'assets/orbit/ruan-call.png', 'assets/slo-orbit.png', 'carrier-materials.jpg'
  ]) assert.ok(required.has(name), name);
  for (const name of ['assets/ruan/merchant.png', 'assets/ruan/ruan-local.glb']) {
    assert.ok(optional.has(name) && !required.has(name), name);
  }
  assert.ok(dynamic.get('assets/guide/link-').has('zone-guide.js'));
  assert.ok(dynamic.get('assets/eva/').has('graphics.js'));
});

test('reject broken references without creating or modifying game files', t => {
  const sources = {
    'index.html': `<!-- <script src="ignored.js"></script> -->
      <script src="graphics.js?rev=3"></script><link href='intro.css'>
      <img src="https://example.org/assets/external.png">
      <img src="assets/slo-LIMB.png"><img src="assets/missing.png">`,
    'graphics.js': `// fetch('assets/ignore.glb')
      fetch('assets/missing.glb?v=1');
      image.src = 'assets/eva/' + name + '-4k.png';
      fetch('assets/forbidden.blend');`,
    'intro.css': 'a{background:url(playtest/review.mp4)} b{filter:url(#local)}'
  };
  t.mock.method(fs, 'readFileSync', file => sources[path.basename(file)]);
  const { required, dynamic, errors } = audit();
  assert.equal(errors.length, 5, errors.join('\n'));
  for (const name of ['slo-LIMB.png', 'missing.png', 'missing.glb', 'forbidden.blend', 'review.mp4']) {
    assert.ok(errors.some(error => error.includes(name)), name);
  }
  assert.ok(dynamic.has('assets/eva/'));
  assert.ok(!required.has('assets/forbidden.blend') && !required.has('playtest/review.mp4'));
});

test('check every pilot lesson, hull and material variant in the shipping catalog', () => {
  const catalog = require('../handoff/OrbitCatalog.json');
  const { required, errors } = audit(undefined, catalog);
  assert.deepEqual(errors, []);
  assert.equal([...required].filter(name => name.startsWith('assets/guide/link-')).length, 32);
  for (const ship of catalog.ships) assert.ok(required.has(ship.portrait));
  for (const name of ['eva/detail-4k.png', 'audio/weapon-takes.ogg', 'flagships/B-citadel.png']) {
    assert.ok(required.has('assets/' + name));
  }
  const broken = audit(undefined, { ...catalog, crew: [{ id: 'missing-pilot' }] });
  assert.equal(broken.errors.length, 4);
});
