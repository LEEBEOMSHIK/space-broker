'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { createRecording, binary } = require('../tools/playtest-video.cjs');

const cmd = binary('ffmpeg');
const available = [cmd, binary('ffprobe')].every(exe =>
  spawnSync(exe, ['-version'], { windowsHide: true }).status === 0);
const media = { skip: available ? false : 'Set FFMPEG and FFPROBE to run the encoding tests' };
const pcm = Buffer.alloc(6400);
for (let i = 0; i < 1600; i++) {
  const sample = Math.round(7000 * Math.sin(i * 2 * Math.PI * 600 / 48000));
  pcm.writeInt16LE(sample, 4 * i);
  pcm.writeInt16LE(sample, 4 * i + 2);
}

function jpeg() {
  const p = spawnSync(cmd, ['-v', 'error', '-f', 'rawvideo', '-s', '96x64', '-pix_fmt', 'rgb24',
    '-i', 'pipe:0', '-frames:v', '1', '-c:v', 'mjpeg', '-f', 'image2pipe', 'pipe:1'],
    { input: Buffer.alloc(96 * 64 * 3, 110), windowsHide: true });
  assert.equal(p.status, 0, p.stderr.toString());
  return p.stdout;
}

function setup(t, options = {}) {
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'video-test-'));
  const stem = path.join(dest, '슬로 강둑');
  const rec = createRecording(stem, options);
  t.after(() => {
    rec.close();
    for (const dir of [rec.dir, dest]) {
      if (!fs.existsSync(dir)) continue;
      const s = fs.lstatSync(dir);
      assert.ok(s.isDirectory() && !s.isSymbolicLink());
      for (const name of fs.readdirSync(dir)) {
        const file = path.join(dir, name);
        assert.ok(fs.lstatSync(file).isFile());
        fs.unlinkSync(file);
      }
      fs.rmdirSync(dir);
    }
  });
  return { rec, dest, stem };
}

function fill(rec, picture, sound = pcm) {
  for (let i = 0; i < 30; i++) {
    rec.frame(picture);
    if (sound) rec.audio(sound);
  }
}

function retained(rec) {
  for (const name of ['frames.mjpg', 'audio.pcm']) {
    assert.ok(fs.statSync(path.join(rec.dir, name)).size > 0);
  }
}

test('playback-verified MP4 and report survive, only this capture is removed', media, async t => {
  const { rec, dest, stem } = setup(t, { filmReport: true });
  fs.writeFileSync(stem + '.mjpg', 'previous take');
  fs.writeFileSync(path.join(dest, '0001.jpg'), 'keep');
  fill(rec, jpeg(), null);
  const evaluate = async expression => {
    if (expression.startsWith('offline.startRendering')) return 48000;
    return Buffer.concat(Array(30).fill(pcm)).toString('base64');
  };
  const result = await rec.finishBrowser(evaluate, 30, { done: true });
  assert.equal(result.cleaned, true);
  assert.equal(result.retention, 'review');
  assert.equal(JSON.parse(fs.readFileSync(stem + '-1x.json')).retention, 'review');
  assert.equal(fs.existsSync(rec.dir), false);
  assert.equal(result.duration, 1);
  assert.ok(result.audioPeakDb > -90 && result.frames === 30);
  assert.equal(fs.readFileSync(stem + '.mjpg', 'utf8'), 'previous take');
  assert.equal(fs.readFileSync(path.join(dest, '0001.jpg'), 'utf8'), 'keep');
  assert.ok(fs.existsSync(stem + '-film.json'));
  assert.equal(JSON.parse(fs.readFileSync(stem + '-1x.json')).id, result.id);
  const previous = fs.readFileSync(result.output);
  const second = createRecording(stem, { sound: false });
  fill(second, jpeg(), null);
  const other = second.finish(30);
  assert.notEqual(other.output, result.output);
  assert.deepEqual(fs.readFileSync(result.output), previous);
  assert.equal(fs.existsSync(second.dir), false);
});

test('keepRaw keeps editable sources but drops the duplicate MP4', media, t => {
  const { rec } = setup(t, { keepRaw: true });
  fill(rec, jpeg());
  assert.equal(rec.finish(30).cleaned, false);
  retained(rec);
  assert.equal(fs.existsSync(path.join(rec.dir, 'encoded.mp4')), false);
});

test('missing encoder or truncated input leaves captured sources intact', t => {
  for (const [count, sound, error] of [[31, pcm, /frame count/], [30, pcm.subarray(4), /PCM/], [30, pcm, /ENOENT/]]) {
    const { rec } = setup(t, { ffmpeg: 'spacegame-test-no-encoder' });
    fill(rec, Buffer.from('test'), sound);
    assert.throws(() => rec.finish(count), error);
    retained(rec);
  }
});

test('silent audio, failed inspection and failed publication retain sources', media, t => {
  const picture = jpeg();
  for (const scenario of ['silence', 'probe', 'collision']) {
    const { rec, stem } = setup(t, scenario === 'probe' ? { ffprobe: 'spacegame-no-probe' } : {});
    fill(rec, picture, scenario === 'silence' ? Buffer.alloc(6400) : pcm);
    if (scenario === 'collision') fs.writeFileSync(stem + '-1x.mp4', 'existing');
    assert.throws(() => rec.finish(30), { silence: /silent/, probe: /ENOENT/, collision: /EEXIST/ }[scenario]);
    if (scenario === 'collision') assert.equal(fs.readFileSync(stem + '-1x.mp4', 'utf8'), 'existing');
    retained(rec);
  }
});

test('unexpected files and changed capture data prevent automatic cleanup', t => {
  for (const name of ['notes.txt', 'frames.mjpg']) {
    const { rec } = setup(t);
    fill(rec, Buffer.from('test'));
    rec.close();
    fs.appendFileSync(path.join(rec.dir, name), 'untouched');
    assert.throws(() => rec.finish(30), /Unexpected scratch files|Scratch file changed/);
    retained(rec);
    assert.ok(fs.readFileSync(path.join(rec.dir, name), 'utf8').endsWith('untouched'));
  }
});
