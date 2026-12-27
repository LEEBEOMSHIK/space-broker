'use strict';

// Only this instance's fresh scratch files are eligible for automatic removal.
// Never infer ownership from a filename, extension or an existing MP4.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { spawnSync } = require('node:child_process');

function binary(name) {
  if (process.env[name.toUpperCase()]) return process.env[name.toUpperCase()];
  const local = path.join(process.env.ProgramFiles || 'C:/Program Files', 'Krita (x64)', 'bin', name + '.exe');
  return process.platform === 'win32' && fs.existsSync(local) ? local : name;
}

function run(cwd, command, args) {
  const p = spawnSync(command, args, { cwd, encoding: 'utf8', windowsHide: true, maxBuffer: 8 << 20 });
  if (p.error) throw p.error;
  if (p.status !== 0) throw Error(command + ' failed: ' + p.stderr.slice(-1200));
  return p;
}

function stamp(file) {
  const s = fs.lstatSync(file, { bigint: true });
  if (!s.isFile() || s.nlink !== 1n) throw Error('Unexpected file or link: ' + file);
  return [s.dev, s.ino, s.size, s.mtimeNs, s.ctimeNs].join(':');
}

function sha256(file) {
  const fd = fs.openSync(file, 'r');
  const h = createHash('sha256'), buf = Buffer.allocUnsafe(1024 * 1024);
  try {
    let n;
    while ((n = fs.readSync(fd, buf)) > 0) h.update(buf.subarray(0, n));
    return h.digest('hex');
  } finally { fs.closeSync(fd); }
}

function verify(cwd, ffmpeg, ffprobe, frames, fps, sound) {
  const { streams } = JSON.parse(run(cwd, ffprobe, [
    '-v', 'error', '-show_streams', '-of', 'json', 'encoded.mp4'
  ]).stdout);
  const video = streams.find(s => s.codec_type === 'video');
  const audio = streams.find(s => s.codec_type === 'audio');
  const duration = frames / fps;
  if (video?.codec_name !== 'h264' || Number(video.nb_frames) !== frames ||
      !(Math.abs(video.duration - duration) < 0.5 / fps)) throw Error('Video length mismatch');
  if (sound && (audio?.codec_name !== 'aac' || audio.channels !== 2 || +audio.sample_rate !== 48000 ||
      !(Math.abs(audio.duration - duration) < 0.05))) throw Error('Audio length or format mismatch');

  const decoded = run(cwd, ffmpeg, [
    '-nostdin', '-hide_banner', '-nostats', '-xerror', '-i', 'encoded.mp4', '-map', '0:v:0',
    ...(sound ? ['-map', '0:a:0', '-af', 'volumedetect'] : []),
    '-progress', 'pipe:1', '-f', 'null', '-'
  ]);
  const count = [...decoded.stdout.matchAll(/^frame=(\d+)/gm)].at(-1)?.[1];
  if (+count !== frames || !decoded.stdout.includes('progress=end')) throw Error('Incomplete playback');
  const peak = sound ? Number(decoded.stderr.match(/max_volume:\s*([-\d.]+) dB/)?.[1]) : null;
  if (sound && !(peak > -90)) throw Error('Missing or silent soundtrack');
  return { frames, fps, duration, width: video.width, height: video.height, audioPeakDb: peak };
}

function createRecording(stem, options = {}) {
  const { fps = 30, sound = true, keepRaw = false, ffmpeg = binary('ffmpeg'), ffprobe = binary('ffprobe') } = options;
  if (!Number.isInteger(fps) || fps < 1 || fps > 240) throw Error('Invalid capture rate');
  const preserve = keepRaw || process.argv.includes('--keep-raw');
  const dir = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'spacegame-video-'));
  const id = path.basename(dir);
  const requested = path.resolve(stem);
  const reportSuffix = options.filmReport ? '-film.json' : '.json';
  const target = ['-1x.mp4', '-1x.json', reportSuffix].some(ext => fs.existsSync(requested + ext))
    ? requested + '-' + id : requested;
  console.error('[video] ' + dir);
  const stat = () => fs.lstatSync(dir, { bigint: true });
  const root = stat();
  function checkRoot() {
    const s = stat();
    if (!s.isDirectory() || s.dev !== root.dev || s.ino !== root.ino ||
        fs.realpathSync(dir) !== dir) throw Error('Scratch directory changed');
  }
  const owned = new Map();
  function remember(file) { owned.set(file, stamp(file)); }
  function checkAll() {
    checkRoot();
    if (fs.readdirSync(dir).length !== owned.size) throw Error('Unexpected scratch files');
    for (const [file, before] of owned) {
      if (stamp(file) !== before) throw Error('Scratch file changed: ' + file);
    }
  }
  function writer(name) {
    const file = path.join(dir, name);
    const fd = fs.openSync(file, 'wx');
    let closed = false, bytes = 0;
    return {
      write(data) {
        if (closed || !Buffer.isBuffer(data) || !data.length) throw Error('Invalid capture data');
        if (fs.writeSync(fd, data) !== data.length) throw Error('Short write');
        bytes += data.length;
      },
      close() {
        if (closed) return;
        closed = true;
        try {
          checkRoot();
          const a = fs.fstatSync(fd, { bigint: true }), b = fs.lstatSync(file, { bigint: true });
          if (a.dev !== b.dev || a.ino !== b.ino || a.size !== BigInt(bytes)) throw Error('Capture changed');
        } finally { fs.closeSync(fd); }
        remember(file);
      },
      get bytes() { return bytes; }
    };
  }
  const video = writer('frames.mjpg'), audio = sound ? writer('audio.pcm') : null;
  let frames = 0, finished = false;
  function close() {
    try { video.close(); } finally { audio?.close(); }
  }
  function finish(expected) {
    if (finished) throw Error('Recording already finalized');
    finished = true;
    close();
    checkAll();
    if (!frames || expected !== frames) throw Error('Incomplete frame count');
    if (sound && audio.bytes !== Math.round(frames * 48000 / fps) * 4) throw Error('Incomplete PCM');
    const encoders = run(dir, ffmpeg, ['-hide_banner', '-encoders']).stdout;
    const encoder = /\blibx264\b/.test(encoders) ? 'libx264' : 'libopenh264';
    run(dir, ffmpeg, [
      '-nostdin', '-hide_banner', '-v', 'error', '-xerror', '-n', '-framerate', String(fps),
      '-f', 'mjpeg', '-i', 'frames.mjpg',
      ...(sound ? ['-f', 's16le', '-ar', '48000', '-ac', '2', '-i', 'audio.pcm'] : []),
      '-map', '0:v:0', ...(sound ? ['-map', '1:a:0', '-c:a', 'aac', '-b:a', '160k'] : []),
      '-vf', options.crop || 'crop=trunc(iw/2)*2:trunc(ih/2)*2', '-pix_fmt', 'yuv420p',
      '-c:v', encoder, '-b:v', '8900k', '-g', String(2 * fps), '-movflags', '+faststart', 'encoded.mp4'
    ]);
    const encoded = path.join(dir, 'encoded.mp4');
    remember(encoded);
    const verified = verify(dir, ffmpeg, ffprobe, frames, fps, sound);
    checkAll();
    const base = target + '-1x';
    const output = base + '.mp4';
    const digest = sha256(encoded);
    fs.copyFileSync(encoded, output, fs.constants.COPYFILE_EXCL);
    const published = stamp(output);
    if (sha256(output) !== digest) throw Error('Published MP4 mismatch');
    const receipt = { id, output, sha256: digest, retention: 'review', ...verified, firstFrame: 0, lastFrame: frames - 1,
      scratch: dir, rawBytes: video.bytes + (audio?.bytes || 0), keepRaw: preserve };
    fs.writeFileSync(base + '.json', JSON.stringify(receipt, null, 2), { flag: 'wx' });
    checkAll();
    if (stamp(output) !== published) throw Error('Published MP4 changed');
    // No wildcard, recursive removal, or later scavenging of failed runs.
    fs.unlinkSync(encoded);
    if (!preserve) {
      for (const [file, before] of owned) {
        if (file === encoded) continue;
        checkRoot();
        if (stamp(file) !== before) throw Error('Capture changed before cleanup');
        fs.unlinkSync(file);
      }
      fs.rmdirSync(dir);
    }
    return { ...receipt, cleaned: !preserve };
  }
  // OfflineAudioContext belongs to the game page. Transfer one second at a time.
  async function finishBrowser(runPage, count, report) {
    try {
      video.close();
      fs.writeFileSync(target + reportSuffix, JSON.stringify(report, null, 2), { flag: 'wx' });
      if (report.done === false || process.exitCode) throw Error('Capture did not complete');
      if (sound) {
        const samples = Math.round(count * 48000 / fps);
        const available = await runPage('offline.startRendering().then(v => {window.tape=v;return v.length})');
        if (available < samples) throw Error('Audio capture too short');
        for (let i = 0; i < samples; i += 48000) {
          const chunk = await runPage('(' + readStereo.toString() + ')(' + i + ',' + samples + ')');
          audio.write(Buffer.from(chunk, 'base64'));
        }
      }
      return finish(count);
    } finally { close(); }
  }
  return {
    dir, close, finish, finishBrowser,
    frame(jpeg) { video.write(jpeg); frames++; },
    audio(pcm) { audio.write(pcm); },
    closeVideo: video.close
  };
}

// Runs in Chromium via Runtime.evaluate, preserving the playtest mix and fades.
function readStereo(start, total) {
  const left = window.tape.getChannelData(0), right = window.tape.getChannelData(1);
  const length = Math.min(48000, total - start);
  const data = new Int16Array(2 * length);
  for (let j = 0; j < length; j++) {
    const n = start + j;
    const gain = 29000 * Math.min(1, n / 1800, (total - n) / 3100);
    data[2 * j] = Math.tanh(left[n]) * gain;
    data[2 * j + 1] = Math.tanh(right[n]) * gain;
  }
  const bytes = new Uint8Array(data.buffer);
  let result = '';
  for (let i = 0; i < bytes.length; i += 48000) {
    result += String.fromCharCode(...bytes.subarray(i, i + 48000));
  }
  return btoa(result);
}

module.exports = { createRecording, binary, sha256 };
