'use strict';

// Read-only. An unlisted MP4 may be a new production input, not a disposable take.
const fs = require('node:fs');
const path = require('node:path');
const { sha256 } = require('./playtest-video.cjs');
const inventory = require('../docs/playtest-retention.json');

function audit(root, catalog, verify = false) {
  const pending = new Map();
  for (const kind of ['core', 'sources']) {
    for (const item of catalog[kind]) {
      const key = item.path.toLowerCase();
      if (!/\.mp4$/i.test(key) || /[\\:]/.test(key) ||
          key.split('/').some(p => !p || p === '.' || p === '..') ||
          !/^[a-f0-9]{64}$/.test(item.sha256) || pending.has(key)) {
        throw Error('Invalid retention entry: ' + item.path);
      }
      pending.set(key, { ...item, kind });
    }
  }
  const result = { core: 0, sources: 0, review: [], reviewBytes: 0, missing: [], changed: [], skipped: [] };
  function visit(dir, prefix) {
    const stat = fs.lstatSync(dir);
    if (stat.isSymbolicLink() || !stat.isDirectory() || path.relative(dir, fs.realpathSync.native(dir)) !== '') {
      result.skipped.push(dir);
      return;
    }
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const rel = prefix + entry.name;
      const file = path.join(dir, entry.name);
      if (entry.isSymbolicLink()) {
        result.skipped.push(rel);
      } else if (entry.isDirectory()) {
        visit(file, rel + '/');
      } else if (entry.isFile() && /\.mp4$/i.test(rel)) {
        const key = rel.toLowerCase();
        const item = pending.get(key);
        if (!item) {
          const bytes = fs.statSync(file).size;
          result.review.push({ path: rel, bytes });
          result.reviewBytes += bytes;
          continue;
        }
        pending.delete(key);
        if (verify && sha256(file) !== item.sha256) result.changed.push(rel);
        else result[item.kind]++;
      }
    }
  }
  visit(path.resolve(root), '');
  result.missing = [...pending.values()].map(item => item.path);
  return result;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.some(arg => arg !== '--verify')) throw Error('Usage: node tools/playtest-retention.cjs [--verify]');
  if (inventory.core.length !== 36) throw Error('핵심 참고 영상 36개를 확인하세요.');
  const report = audit(path.join(__dirname, '..', 'playtest'), inventory, args.includes('--verify'));
  console.log(JSON.stringify(report, null, 2));
  if (report.changed.length || report.missing.length || report.skipped.length) process.exitCode = 1;
}

module.exports = { audit };
