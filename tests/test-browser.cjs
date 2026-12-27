'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync, spawn } = require('node:child_process');
const { once } = require('node:events');
const helper = require.resolve('../tools/test-browser.cjs');
const { launch } = require(helper);

// The fixture emulates a browser with no network, account or real profile.
const fake = String.raw`
  const fs = require('node:fs'), path = require('node:path');
  for (const flag of ['--mute-audio','--disable-speech-api']) {
    require('node:assert/strict').equal(process.argv.filter(x => x === flag).length, 1);
  }
  require('node:assert/strict').ok(!process.argv.includes('--enable-speech-api'));
  const base = process.argv.find(a => a.startsWith('--user-data-dir=')).split('=').slice(1).join('=');
  const put = (file) => {
    const p = path.join(base,file);
    fs.mkdirSync(path.dirname(p), {recursive:true});
    fs.writeFileSync(p,'fixture');
  };
  put('Default/Cache/Cache_Data/data_0');
  put('Default/Code Cache/js/0123456789abcdef_0');
  put('ShaderCache/data_1');
  put('component_crx_cache/metadata.json');
  put('Default/History');
  put('Default/Network/Cookies');
  put('ko-3-0.bdic');
  put('Breadcrumbs');
  if (process.env.MODEL_FIXTURE) {
    const store='optimization_guide_model_store/43/0CB888B74FE8F85E/A58FDF0FC66ECC71/';
    for (const name of ['model-info.pb','model.tflite','sentencepiece.model','visual_model_desktop.tflite'])
      put(store + name);
  }
  if (process.env.PROOF_FIXTURE) put(process.env.PROOF_FIXTURE);
  if (process.env.LINK_FIXTURE) fs.symlinkSync(process.env.LINK_FIXTURE, path.join(base,'GrShaderCache'),'junction');
  console.log('ready');
  if (process.env.HOLD_FIXTURE) setTimeout(()=>{}, 30000);
  process.exitCode=Number(process.env.FAIL_FIXTURE || 0);
`;
function start(extra={}) {
  return launch(process.execPath,['-e',fake,'--','--mute-audio','--enable-speech-api'],{env:{...process.env,...extra},stdio:['ignore','pipe','inherit']});
}
function cleaned(dir) {
  assert.equal(fs.existsSync(dir), false, dir);
  assert.equal(fs.existsSync(dir+'.pending'), false);
}
function disposeFixture(dir) {
  assert.equal(path.dirname(dir), fs.realpathSync(os.tmpdir()));
  assert.match(path.basename(dir),/^spacegame-qa-run-[A-Za-z0-9]{6}$/);
  if (fs.existsSync(dir)) {
    const link = path.join(dir,'GrShaderCache');
    if (fs.lstatSync(link,{throwIfNoEntry:false})?.isSymbolicLink()) fs.unlinkSync(link);
    fs.rmSync(dir,{recursive:true,force:true});
  }
}
test('refuses supplied profiles and cache paths',()=>{
  for(const arg of ['--user-data-dir=C:/private','--disk-cache-dir=C:/work','--user-data-dir'])
    assert.throws(()=>launch(process.execPath,[arg]),/managed/);
});
test('isolates simultaneous runs and preserves links, evidence and DB files',async t=>{
  const live=start({HOLD_FIXTURE:'1'});
  const closed=once(live,'close');
  t.after(async()=>{live.kill();await closed;disposeFixture(live.testProfile);});
  await once(live.stdout,'data');
  const other=start({FAIL_FIXTURE:'7',LINK_FIXTURE:path.join(live.testProfile,'Default','Cache')});
  t.after(()=>disposeFixture(other.testProfile));
  assert.notEqual(live.testProfile,other.testProfile);
  assert.equal((await once(other,'close'))[0],7);
  assert.ok(fs.lstatSync(path.join(other.testProfile,'GrShaderCache')).isSymbolicLink());
  assert.ok(fs.existsSync(path.join(live.testProfile,'Default/Cache/Cache_Data/data_0')));
  live.kill();
  await closed;
  cleaned(live.testProfile);
});
test('keeps the entire run if an artifact is mixed into it',async t=>{
  const file='Default/Cache/proof.jpg';
  const c=start({PROOF_FIXTURE:file});
  t.after(()=>disposeFixture(c.testProfile));
  await once(c,'close');
  for(const name of [file,'Default/History','Default/Cache/Cache_Data/data_0'])
    assert.equal(fs.readFileSync(path.join(c.testProfile,name),'utf8'),'fixture');
  assert.ok(!fs.existsSync(c.testProfile+'.pending'));
});
test('nonzero exit disposes only its own temporary profile',async()=>{
  const c=start({FAIL_FIXTURE:'7'});
  assert.equal((await once(c,'close'))[0],7);
  cleaned(c.testProfile);
});
test('only the Chrome No-Vary-Search directory accepts a pending snapshot',async t=>{
  const file='Default/Cache/No_Vary_Search/snapshot-new.baf';
  const c=start({PROOF_FIXTURE:file});
  t.after(()=>disposeFixture(c.testProfile));
  assert.equal((await once(c,'close'))[0],0);
  cleaned(c.testProfile);
  const other='Default/Cache/snapshot-new.baf';
  const mixed=start({PROOF_FIXTURE:other});
  t.after(()=>disposeFixture(mixed.testProfile));
  assert.equal((await once(mixed,'close'))[0],0);
  assert.equal(fs.readFileSync(path.join(mixed.testProfile,other),'utf8'),'fixture');
  assert.ok(!fs.existsSync(mixed.testProfile+'.pending'));
});
test('disposes Chrome prediction models only in their exact cache layout', async t=>{
  const c=start({MODEL_FIXTURE:'1'});
  t.after(()=>disposeFixture(c.testProfile));
  assert.equal((await once(c,'close'))[0],0);
  cleaned(c.testProfile);
  for (const file of ['Default/Cache/model.tflite', 'Default/Cache/Breadcrumbs',
    'optimization_guide_model_store/43/invalid/A58FDF0FC66ECC71/model-info.pb',
    'optimization_guide_model_store/43/0CB888B74FE8F85E/A58FDF0FC66ECC71/ship.tflite']) {
    const mixed=start({MODEL_FIXTURE:'1',PROOF_FIXTURE:file});
    t.after(()=>disposeFixture(mixed.testProfile));
    assert.equal((await once(mixed,'close'))[0],0);
    assert.equal(fs.readFileSync(path.join(mixed.testProfile,file),'utf8'),'fixture');
    assert.ok(fs.existsSync(path.join(mixed.testProfile,'Default/History')));
    assert.ok(!fs.existsSync(mixed.testProfile+'.pending'));
  }
});
test('an interrupted run is retried only after the owner and browser are gone', async t=>{
  const c=start({HOLD_FIXTURE:'1'});
  const closed=once(c,'close');
  await once(c.stdout,'data');
  const pending=c.testProfile+'.pending';
  const stale=new Date(Date.now()-3600000);
  fs.utimesSync(pending,stale,stale);
  const second=start();
  await once(second,'close');
  assert.ok(fs.existsSync(c.testProfile));
  c.kill();
  await closed;
  cleaned(c.testProfile);
  cleaned(second.testProfile);

  // This run's ticket is old, but another process is still using its profile.
  const dir=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'spacegame-qa-run-'));
  const marker=dir+'.pending';
  const s=fs.lstatSync(dir,{bigint:true});
  const user=spawn(process.execPath,['-e','console.log(1);setTimeout(()=>{},30000)','--','--user-data-dir='+dir]);
  const stopped=once(user,'close');
  t.after(async()=>{user.kill();await stopped;disposeFixture(dir);fs.rmSync(marker,{force:true});});
  await once(user.stdout,'data');
  const record={name:path.basename(dir),id:s.dev+':'+s.ino,parent:c.pid,browser:process.platform==='win32'?c.pid:user.pid};
  fs.writeFileSync(marker,JSON.stringify(record),{flag:'wx'});
  fs.utimesSync(marker,stale,stale);
  fs.writeFileSync(path.join(dir,'Local State'),'state');
  const third=start();
  await once(third,'close');
  cleaned(third.testProfile);
  assert.ok(fs.existsSync(marker));
  assert.ok(fs.existsSync(path.join(dir,'Local State')));
  user.kill();
  await stopped;
  const last=start();
  await once(last,'close');
  cleaned(last.testProfile);
  cleaned(dir);
});
test('success path and no-cache spawn failure',async t=>{
  const child=start();
  t.after(()=>disposeFixture(child.testProfile));
  assert.equal((await once(child,'close'))[0],0);
  cleaned(child.testProfile);
  const missing=launch(path.join(child.testProfile,'missing-exe'),[]);
  const closed=new Promise(resolve=>missing.once('close',resolve));
  await once(missing,'error');
  await closed;
  assert.equal(fs.existsSync(missing.testProfile),false);
});
test('explicit process.exit after kill still cleans the private cache',()=>{
  const src='const c=require('+JSON.stringify(helper)+').launch(process.execPath,["-e",'+JSON.stringify(fake)+',"--"],{env:{...process.env,HOLD_FIXTURE:"1"}});'+
    'c.stdout.once("data",()=>{require("node:fs").writeSync(1,c.testProfile);c.kill();process.exit(7)})';
  const r=spawnSync(process.execPath,['-e',src],{encoding:'utf8',timeout:30000});
  assert.equal(r.status,7,r.stderr);
  try {cleaned(r.stdout);} finally {disposeFixture(r.stdout);}
});
