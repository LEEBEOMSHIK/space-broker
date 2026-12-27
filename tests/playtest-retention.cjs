'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { audit } = require('../tools/playtest-retention.cjs');
const { sha256 } = require('../tools/playtest-video.cjs');

test('retention separates production inputs, core and unlisted videos without deleting files', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'video-list-'));
  const files = ['core.mp4', 'motion.mp4', 'new.MP4', 'event.json'];
  t.after(() => {
    for (const file of files) fs.unlinkSync(path.join(dir, file));
    fs.rmdirSync(dir);
  });
  for (const file of files) fs.writeFileSync(path.join(dir, file), file);
  const entry = file => ({ path: file, sha256: sha256(path.join(dir, file)) });
  const catalog = { core: [entry('core.mp4')], sources: [entry('motion.mp4')] };
  assert.deepEqual(audit(dir, catalog, true), {
    core: 1, sources: 1, review: [{ path: 'new.MP4', bytes: 7 }], reviewBytes: 7,
    missing: [], changed: [], skipped: []
  });
  fs.writeFileSync(path.join(dir, 'core.mp4'), 'modified');
  catalog.sources.push({ ...catalog.sources[0], path: 'lost.mp4' });
  const result = audit(dir, catalog, true);
  assert.deepEqual(result.missing, ['lost.mp4']);
  assert.deepEqual(result.changed, ['core.mp4']);
  assert.equal(fs.readFileSync(path.join(dir, 'new.MP4'), 'utf8'), 'new.MP4');
  for (const bad of ['../other.mp4', 'CORE.mp4', '/abs.mp4']) {
    assert.throws(() => audit(dir, { core: catalog.core, sources: [{ ...catalog.core[0], path: bad }] }));
  }
});
