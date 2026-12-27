'use strict';

// This module owns only fresh, private test profiles. It never accepts a
// caller's data directory, and never searches project or user browser folders.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');

const temp = fs.realpathSync(os.tmpdir());
const prefix = 'spacegame-qa-run-';
const ticket = '.pending';
const stat = p => fs.lstatSync(p, { bigint: true, throwIfNoEntry: false });
const identity = s => s.dev + ':' + s.ino;
const pause = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

function alive(pid) {
  if (!Number.isSafeInteger(pid) || pid <= 0) return true;
  try { process.kill(pid, 0); return true; }
  catch (err) { return err.code !== 'ESRCH'; }
}

// Do not infer that a profile is free just because the first process exited.
function inUse(dir) {
  if (process.platform !== 'win32') {
    return ['SingletonLock', 'SingletonSocket'].some(name => stat(path.join(dir, name)));
  }
  const query = [
    '$ErrorActionPreference="Stop"',
    '$used=Get-CimInstance Win32_Process | Where-Object {',
    '  $_.CommandLine -and $_.CommandLine.Replace("/","\\").IndexOf($env:QA_PROFILE_PATH,[StringComparison]::OrdinalIgnoreCase) -ge 0',
    '}',
    'if ($used) {exit 2} else {exit 0}',
  ].join('\n');
  const result = spawnSync(path.join(process.env.SystemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'),
    ['-NoProfile', '-NonInteractive', '-Command', query],
    { windowsHide: true, timeout: 10000, stdio: 'ignore', env: { ...process.env, QA_PROFILE_PATH: dir } });
  return result.status !== 0;
}

// Fail closed on unknown names, including new artifacts from a changed test.
// SQLite/LevelDB here are disposable Chrome internals of THIS run only.
const top = /^(Default|Crashpad|GPUPersistentCache|GrShaderCache|ShaderCache|DawnGraphiteCache|DawnWebGPUCache|Safe Browsing|segmentation_platform|optimization_guide_model_store|OptGuidePredictionModels|OptimizationGuideModelsManifest|component_crx_cache|extensions_crx_cache|BrowserMetrics)$/;
const rootFile = /^(Local State|First Run|Last Browser|Last Version|DevToolsActivePort|Variations(SafeSeedV2|SeedV2)?|(?:BrowserMetrics|CrashpadMetrics)[-\w]*\.pma|[a-z]{2}(?:-[A-Z]{2})?-\d+-\d+\.bdic)$/;
const chromeFile = /^(?:Account Web Data|Affiliation Database|AutofillStrikeDatabase|BookmarkMergedSurfaceOrdering|Bookmarks|DIPS|Favicons|History|Login Data(?: For Account)?|Network Action Predictor|README|ServerCertificate|Shortcuts|Top Sites|Web Data|WebStorage|Cookies|Device Bound Sessions|Reporting and NEL|Trust Tokens|Network Persistent State|NetworkDataMigrated|TransportSecurity|QuotaManager|SharedStorage|PreferredApps|Preferences|Secure Preferences|PersistentOriginTrials|heavy_ad_intervention_opt_out\.db|declarative_performance_observer\.db|ukm_db|cache\.db|cache\.journal|db)(?:-journal|-shm|-wal)?$/;
const storageFile = /^(?:LOCK|LOG(?:\.old)?|CURRENT|MANIFEST-\d+|\d+\.(?:ldb|log|dbtmp)|(?:Tabs|Session)_\d+|index|the-real-index|data_\d+|f_[\da-f]+|[\da-f]{16}_[01s]|[\da-f]{64}|snapshot\.baf|journal\.baj|metadata|settings\.dat|chrome_debug\.log|RunningChromeVersion)$/;

// Chrome stores downloaded prediction models under target/cache-key/version.
// Never treat arbitrary model files or protobufs as disposable.
const modelFile = /^optimization_guide_model_store\/\d+\/[a-fA-F0-9]{16}\/[a-fA-F0-9]{16}\/(?:model-info\.pb|model\.tflite|visual_model_desktop\.tflite|sentencepiece\.model)$/;

function browserData(file) {
  const name = path.basename(file);
  if (name === file) return name === 'Breadcrumbs' || rootFile.test(name);
  const relative = file.split(path.sep).join('/');
  // Chromium can close between writing this temporary No-Vary-Search
  // snapshot and replacing snapshot.baf. Match this cache path only.
  if (relative === 'Default/Cache/No_Vary_Search/snapshot-new.baf') return true;
  if (relative.startsWith('optimization_guide_model_store/')) return modelFile.test(relative);
  if (/^(?:component|extensions)_crx_cache\/metadata\.json$/.test(relative)) return true;
  if (/^Default\/Network\/(TransportSecurity|Network Persistent Stat[e]?)[a-f0-9-]{36}\.tmp$/i.test(relative)) return true;
  if (/^Default\/Web Applications\/(Manifest Resources\/[a-p]{32}|Temp\/scoped_dir\d+_\d+)\/(Trusted Icons\/)?Icons\/\d+\.png$/.test(relative)) return true;
  return chromeFile.test(name) || storageFile.test(name);
}

function inventory(dir) {
  const entries = [];
  function preserve(file, reason) {
    console.warn('Preserved test profile:', dir, reason, JSON.stringify(path.relative(dir, file)));
    return false;
  }
  function visit(folder) {
    for (const name of fs.readdirSync(folder)) {
      const file = path.join(folder, name);
      const s = stat(file);
      if (!s || s.isSymbolicLink() || fs.realpathSync.native(file) !== file)
        return preserve(file, 'link or changed path');
      if (s.isDirectory()) {
        if (folder === dir && !top.test(name)) return preserve(file, 'unknown directory');
        if (!visit(file)) return false;
      } else {
        if (!s.isFile() || s.nlink !== 1n) return preserve(file, 'special or linked file');
        if (!browserData(path.relative(dir,file))) return preserve(file, 'unknown file');
      }
      entries.push({ file, id: identity(s), directory: s.isDirectory(), mtime: s.mtimeNs });
    }
    return true;
  }
  return visit(dir) ? entries : null;
}

function collect(dir, owner) {
  const root = stat(dir);
  if (!root?.isDirectory() || identity(root) !== owner.id || fs.realpathSync(dir) !== dir) return;
  if ((owner.browser && alive(owner.browser)) || inUse(dir)) {
    console.warn('Deferred cleanup of active or unverified test profile:',dir);
    return;
  }
  const entries = inventory(dir);
  if (!entries) {
    // Permanently opt out. A later retry must not erase a retained result.
    fs.unlinkSync(dir + ticket);
    return;
  }
  // Delete only inspected entries, bottom-up. Never recursively delete a
  // replaced directory or a late-arriving file.
  for (const { file, id, directory, mtime } of entries) {
    const s = stat(file);
    if (!s || identity(s) !== id || s.isSymbolicLink() || fs.realpathSync.native(file) !== file ||
        (!directory && (s.mtimeNs !== mtime || s.nlink !== 1n))) return;
    if (directory) fs.rmdirSync(file);
    else fs.unlinkSync(file);
  }
  fs.rmdirSync(dir);
  fs.unlinkSync(dir + ticket);
}

// Only interrupted launches leave tickets. A live parent or browser, or an
// inconclusive ownership check, always blocks a retry.
function retryPending() {
  for (const name of fs.readdirSync(temp)) {
    if (!name.startsWith(prefix) || !/^[A-Za-z0-9]{6}\.pending$/.test(name.slice(prefix.length))) continue;
    const dir = path.join(temp, name.slice(0, -ticket.length));
    try {
      const s = stat(dir + ticket);
      if (!s?.isFile() || s.nlink !== 1n || s.size > 512n || Date.now()-Number(s.mtimeMs) < 1800000) continue;
      const owner = JSON.parse(fs.readFileSync(dir + ticket, 'utf8'));
      if (owner.name === path.basename(dir) && !alive(owner.parent)) collect(dir, owner);
    } catch (e) { console.warn('Deferred test cleanup:', e.message); }
  }
}

function launch(exe, args, options = {}) {
  if (options.shell || args.some(a => /^--(?:user-data-dir|disk-cache-dir)(?:=|$)/i.test(a)))
    throw new Error('Browser profile and cache paths are managed by the test launcher');
  retryPending();
  const dir = fs.mkdtempSync(path.join(temp, prefix));
  const owner = { name: path.basename(dir), id: identity(stat(dir)), parent: process.pid };
  const fd = fs.openSync(dir + ticket, 'wx', 0o600);
  let child;
  try {
    // Chrome's audio mute does not silence native Windows speech synthesis.
    // Keep Web Audio available to capture streams without speaker output.
    const silent = args.filter(arg => !/^--(?:mute-audio|disable-speech-api|enable-speech-api)(?:=|$)/i.test(arg));
    child = spawn(exe, [...silent, '--mute-audio', '--disable-speech-api', '--user-data-dir=' + dir, '--disk-cache-size=64000000',
      '--media-cache-size=16000000', '--disable-component-update', '--disable-default-apps', '--disable-background-networking', '--disable-gpu-shader-disk-cache'], options);
    owner.browser = child.pid;
    fs.writeFileSync(fd, JSON.stringify(owner));
  } catch (err) {
    if (child) child.kill();
    else {
      fs.unlinkSync(dir + ticket);
      fs.rmdirSync(dir);
    }
    throw err;
  } finally { fs.closeSync(fd); }
  child.testProfile = dir;
  let finished = false;
  function finish() {
    if (finished) return;
    finished = true;
    process.off('exit', stop);
    process.off('SIGINT', interrupt);
    process.off('SIGTERM', terminate);
    try { collect(dir, owner); }
    catch (e) { console.warn('Deferred test cleanup:', e.message); }
  }
  // Several legacy runners call process.exit() immediately after child.kill().
  function stop() {
    if (child.pid && child.exitCode === null && child.signalCode === null) {
      if (!child.killed) child.kill();
      for (let i=0; i<40 && alive(child.pid); i++) pause(50);
    }
    finish();
  }
  function interrupt() { process.exit(130); }
  function terminate() { process.exit(143); }
  process.once('exit', stop);
  process.once('SIGINT', interrupt);
  process.once('SIGTERM', terminate);
  child.once('close', finish);
  return child;
}

module.exports = { launch };
