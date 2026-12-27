const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
function load(language,stored) {
  return vm.runInNewContext(read('locales.js')+'\n'+read('intro.js')+'\n;({Origin,OrbitLocales})',{
    location:{search:'?scene=cycle'},navigator:{language},matchMedia:()=>({matches:false}),
    document:{documentElement:{classList:{add:name=>assert.equal(name,'loading-cycle')}}},
    localStorage:{getItem:key=>{assert.equal(key,'origin-orbit.options.v1');return JSON.stringify(stored)}},
    URLSearchParams
  });
}
test('all title and briefing messages have the same slots in every locale',()=>{
  const {OrbitLocales:dict}=load('ko');
  const slots=s=>(s.match(/\{\w+\}/g)||[]).sort();
  for(const [id,words] of Object.entries(dict)) {
    assert.deepEqual(Object.keys(words).sort(),Object.keys(dict.ko).sort());
    for(const [key,text] of Object.entries(words)){
      assert.ok(text.trim(),id+' '+key);
      assert.deepEqual(slots(text),slots(dict.ko[key]),id+' '+key);
    }
  }
  for(const [,key] of read('index.html').matchAll(/data-text="([^"]+)"/g))assert.ok(dict.ko[key],key);
});
test('regional defaults and explicit language take precedence without reading any voyage data',()=>{
  for(const [lang,expected] of [['en-GB','en'],['ja-JP','ja'],['zh-CN','zh-Hans'],['ko-KR','ko'],['fr','ko']])
    assert.equal(load(lang).Origin.settings.language,expected);
  const {Origin}=load('en-US',{language:'ja'});
  assert.equal(Origin.t('game'),'原点軌道');
  assert.equal(Origin.settings.craft,'C');
  assert.equal(Origin.settings.autoGather,false);
  assert.equal(load('ko',{autoGather:true}).Origin.settings.autoGather,true);
  assert.equal(load('ko',{autoGather:'false'}).Origin.settings.autoGather,false);
  assert.equal(load('ko',{craft:'B'}).Origin.settings.craft,'B');
  assert.equal(load('ko',{craft:'E'}).Origin.settings.craft,'C');
  assert.equal(Origin.time(71),'1:11');
  assert.ok(Origin.t('turn',{key:'D',n:48}).includes('48°'));
});
test('display and camera preferences are bounded and old saves keep normal controls',()=>{
  const defaults=load('ko',{}).Origin.settings;
  assert.equal(defaults.scale,1);
  assert.equal(defaults.fps,false);
  assert.equal(defaults.sensitivity,100);
  assert.equal(defaults.invertY,false);
  const custom=load('ko',{scale:.75,fps:true,sensitivity:130,invertY:true}).Origin.settings;
  assert.equal(custom.scale,.75);
  assert.equal(custom.fps,true);
  assert.equal(custom.sensitivity,130);
  assert.equal(custom.invertY,true);
  const bad=load('ko',{scale:-1,fps:'true',sensitivity:900,invertY:1}).Origin.settings;
  assert.equal(bad.scale,1);
  assert.equal(bad.fps,false);
  assert.equal(bad.sensitivity,200);
  assert.equal(bad.invertY,false);
  assert.equal(load('ko',{sensitivity:0}).Origin.settings.sensitivity,25);
});

test('only one campaign tab can reach retirement and writes before pagehide',async()=>{
  const locks=new Set();
  function tab(language){
    const events={},hint={setAttribute(){}};
    const navigator={language,locks:{async request(key,options,claim){
      assert.equal(options.ifAvailable,true);
      if(locks.has(key))return claim(null);
      locks.add(key);
      await claim({name:key});
      locks.delete(key);
    }}};
    const app=vm.runInNewContext(read('locales.js')+'\n'+read('intro.js')+'\n;Origin',{
      location:{search:''},navigator,matchMedia:()=>({matches:false}),URLSearchParams,
      document:{documentElement:{classList:{add(){}}},getElementById:()=>hint},
      addEventListener:(id,cb)=>events[id]=cb,localStorage:{getItem:()=>null}
    });
    return {app,events,hint};
  }
  const a=tab('ko'),b=tab('en');
  let count=0;
  a.app.exclusive(()=>count++);
  b.app.exclusive(()=>count++);
  assert.equal(count,1);
  assert.match(b.hint.textContent,/other tab/);
  a.events.pagehide();
  await new Promise(resolve=>setImmediate(resolve));
  b.app.exclusive(()=>count++);
  assert.equal(count,2);
  b.events.pagehide();
});
