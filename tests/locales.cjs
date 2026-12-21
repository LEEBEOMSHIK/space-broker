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
  assert.equal(load('ko',{craft:'B'}).Origin.settings.craft,'B');
  assert.equal(load('ko',{craft:'E'}).Origin.settings.craft,'C');
  assert.equal(Origin.time(71),'1:11');
  assert.ok(Origin.t('turn',{key:'D',n:48}).includes('48°'));
});
