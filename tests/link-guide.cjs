const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=name=>fs.readFileSync(require.resolve('../'+name+'.js'),'utf8');
const read=(name,context)=>vm.runInNewContext(src(name)+';'+(name==='gear-hud'?'GearHud':'ZoneGuide'),context);

const locales=vm.runInNewContext(src('locales')+';OrbitLocales');
test('surface chain prompts respect the real input windows, lockouts and finisher state',()=>{
  const PersonalArms=vm.runInNewContext(src('personal-arms')+';PersonalArms');
  const {surfaceLesson}=vm.runInNewContext(src('route-chart')+';RouteChart',{
    PersonalArms,SloPatrol:{gatherTarget:b=>b?.deposit}
  });
  assert.equal(surfaceLesson(null,false,false),undefined);
  assert.equal(surfaceLesson(null,true,false),'landing');
  assert.equal(surfaceLesson(null,false,true),'trade');
  assert.equal(surfaceLesson({deposit:true}),'gather');
  for(const major of Object.keys(PersonalArms.specs)){
    for(const melee of [false,true]){
      const w={},b={mode:'combat',time:10,kit:{ammo:2},swarm:{crew:{major},personal:w}};
      assert.equal(surfaceLesson(b),undefined);
      w.open={melee,until:12.4};
      assert.equal(surfaceLesson(b),'link');
      b.kit.ammo=0;
      assert.equal(surfaceLesson(b),melee?undefined:'link');
      b.kit.ammo=2;
      w.lockout=melee?[0,11]:[11,0];
      assert.equal(surfaceLesson(b),undefined);
      b.time=12.4;
      assert.equal(surfaceLesson(b),undefined);
      w.readyUntil=16.4;
      assert.equal(surfaceLesson(b),'finisher');
      b.swarm.crew.arts={ult:true};
      assert.equal(surfaceLesson(b),undefined);
      b.swarm.crew.arts=null;
      b.mode='reward';
      assert.equal(surfaceLesson(b),undefined);
      b.mode='combat';b.time=16.4;
      assert.equal(surfaceLesson(b),undefined);
    }
  }
});
test('contextual clips and prompts follow the actual pilot, opener and main weapon in every language',()=>{
  const PersonalArms=vm.runInNewContext(src('personal-arms')+';PersonalArms');
  for(const [language,words] of Object.entries(locales)){
    const Origin={settings:{language},t:key=>words[key]};
    const {surfaceCopy}=vm.runInNewContext(src('route-chart')+';RouteChart',{PersonalArms,Origin});
    for(const major of Object.keys(PersonalArms.specs)){
      const b={kit:{ammo:1},time:1,swarm:{crew:{major},personal:{open:{melee:false,until:2}}}};
      const moves=words['linkMoves_'+major].split('|');
      const swing=surfaceCopy('link',b);
      assert.equal(swing.title,moves[0]);
      assert.equal(swing.line,moves[1]);
      assert.ok(swing.clip.includes('/link-'+major+'.mp4'));
      assert.match(swing.action,/\bF\b/);
      b.swarm.personal.open.melee=true;
      b.swarm.meleeMain=true;
      const shot=surfaceCopy('link',b);
      assert.equal(shot.title,moves[2]);
      assert.equal(shot.line,moves[3]);
      assert.ok(shot.clip.includes('/link-'+major+'-reverse.mp4'));
      assert.match(shot.action,/R → Space/);
      const finisher=surfaceCopy('finisher',b);
      assert.equal(finisher.title,moves[4]);
      assert.ok(finisher.clip.includes('/link-'+major+'-cast.mp4'));
      assert.match(finisher.action,/Q/);
    }
  }
});
test('Both orders name the correct automatic move and share a finisher for every pilot',()=>{
  const arms=vm.runInNewContext(src('personal-arms')+';PersonalArms');
  for(const major of Object.keys(arms.specs)){
    const b={swarm:{crew:{major}}};
    for(const words of Object.values(locales)){
      const row=words['linkMoves_'+major].split('|');
      assert.equal(row.length,5);assert.ok(row.every(s=>s.trim()));
      assert.notEqual(row[0],row[2]);assert.notEqual(row[1],row[3]);
      if(words===locales.ko)assert.deepEqual([row[0],row[2],row[4]],
        [arms.title(b,true),arms.title(b,false),arms.finishName(b)]);
    }
  }
});

function fixture(){
  const storage=new Map(),attrs=new Map(),videos=[],revoked=[],messages=[];
  const nop=()=>{};
  const canvas=new Proxy({fillText:v=>messages.push(v)},{get:(t,k)=>t[k]??nop});
  const view={width:1280,height:720,clientWidth:1280,setAttribute:(k,v)=>attrs.set(k,v),removeAttribute:k=>attrs.delete(k)};
  const env={
    document:{createElement:t=>{
      if(t!=='video')return {getContext:()=>canvas};
      const video={readyState:4,currentTime:0,duration:4,playing:false,
        play:async()=>{video.playing=true},pause:()=>{video.playing=false},
        removeAttribute:nop,load:nop,remove:nop};
      videos.push(video);
      return video;
    }},
    localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
    fetch:async path=>({ok:true,blob:async()=>path}),
    URL:{createObjectURL:path=>path,revokeObjectURL:url=>revoked.push(url)},
    PilotInput:{pad:false,label:s=>s},PersonalArms:{finishName:()=> '섬광 난무'}
  };
  const b={time:21,mode:'combat',swarm:{personal:{},crew:{major:'rush'}}};
  return {g:read('zone-guide',env).create(),env,view,canvas,b,attrs,videos,revoked,messages};
}
const loaded=()=>new Promise(resolve=>setImmediate(resolve));

test('Each step loops its own action until explicit navigation. Back restarts its lesson and resume releases all media',async()=>{
  const {g,env,view,b,attrs,videos,revoked}=fixture();
  assert.equal(g.beginLink(b,view),false);
  b.swarm.personal.open={until:23.4};
  assert.ok(g.beginLink(b,view));
  assert.equal(attrs.get('data-guide'),'link');
  await loaded();
  const active=i=>{
    assert.equal(g.page,i);
    assert.deepEqual(videos.map(v=>v.playing),[0,1,2,3].map(j=>i===j));
    assert.equal(videos[i].currentTime,0);
    assert.ok(videos[i].src.endsWith('link-rush'+['','-reverse','-aura','-cast'][i]+'.mp4?v=steps1'));
    assert.equal(videos[i].loop,true);
    videos[i].currentTime=3.45;
  };
  active(0);g.navigate(1);active(1);g.navigate(-1);active(0);
  g.navigate(1);active(1);g.navigate(1);active(2);g.navigate(1);active(3);
  assert.ok(g.navigate(1));
  assert.equal(new Set(revoked).size,4);
  assert.ok(videos.every(v=>!v.playing));
  assert.ok(!g.active&&!attrs.has('data-guide'));
  assert.equal(b.time,21);
  assert.equal(b.swarm.personal.open.until,23.4);
  const again=read('zone-guide',{...env}).create();
  assert.equal(again.beginLink(b,view),false);
  assert.equal(again.beginLink({...b,practice:true},view,true),false);
  assert.ok(again.beginLink(b,view,true));
});

test('Late media loads can only play the selected step, even during rapid navigation and closing',async()=>{
  const {g,b,view,videos,revoked}=fixture();
  g.beginLink(b,view,true);
  g.navigate(1);g.navigate(1);
  await loaded();
  assert.deepEqual(videos.map(v=>v.playing),[false,false,true,false]);
  g.navigate(1);g.navigate(1);
  g.beginLink(b,view,true);
  g.navigate(1);g.navigate(1);g.navigate(1);g.navigate(1);
  await loaded();
  assert.equal(revoked.length,4);
  assert.ok(videos.every(v=>!v.playing));
});

test('Video cues stay on their lesson across a loop and an input change',async()=>{
  const {g,b,env,view,canvas,videos,messages}=fixture();
  g.beginLink(b,view,true);await loaded();
  const draw=t=>{
    videos[g.page].currentTime=t;
    messages.length=0;
    g.paint(canvas,1280,720,(key,values)=>locales.ko[key].replace('{name}',values?.name),1/60);
    return messages.join(' ');
  };
  assert.match(draw(3.7),/Space +→ +F/);
  assert.match(draw(0),/Space +→ +F/);
  env.PilotInput={pad:true,waveHint:s=>s.replace('Space','RT').replace('F','X'),buttons:['A','B'],label:()=> 'A'};
  assert.match(draw(0),/RT +→ +X/);
  g.navigate(1);
  const second=draw(1.2);
  assert.match(second,/X +→ +RT/);
  assert.match(second,/도약 난사/);
  assert.match(second,/교차 돌파/);
  assert.match(second,/02 +\/ +04/);
  assert.match(draw(0),/X +→ +RT/);
  g.navigate(1);assert.match(draw(8/36),/십자키 왼쪽 +4\.0 s/);
  assert.match(draw(116/36),/십자키 왼쪽 +1\.0 s/);
  g.navigate(1);assert.match(draw(1),/십자키 왼쪽 +섬광 난무/);
  env.PilotInput.pad=false;
  assert.match(draw(1),/Q +섬광 난무/);
});

test('Link ribbon recommends the opposite weapon, respects main slot, uses actual pad mapping and gates Q',()=>{
  const pad={pad:false,waveHint:key=>({Q:'←',F:'X',Space:'RT'}[key]||key)};
  const hud=read('gear-hud',{PilotInput:pad,FieldCrew:{roster:{rush:{name:'라온'}}},
    PersonalArms:vm.runInNewContext(src('personal-arms')+';PersonalArms')});
  const w={open:{until:2.4,melee:false}};
  const b={time:1,kit:{ammo:5},mode:'combat',swarm:{crew:{major:'rush'},personal:w}};
  assert.equal(hud.linkPrompt(b).button,'F');
  w.open.melee=true;
  assert.equal(hud.linkPrompt(b).button,'Space');
  b.swarm.meleeMain=true;
  assert.equal(hud.linkPrompt(b).button,'R → Space');
  b.kit.ammo=0;assert.ok(!hud.linkPrompt(b));
  w.readyUntil=5;
  assert.equal(hud.linkPrompt(b).button,'Q');
  pad.pad=true;assert.equal(hud.linkPrompt(b).button,'←');
  w.readyUntil=0;w.coolUntil=9;
  assert.equal(hud.linkPrompt(b).type,'cool');
  b.mode='won';assert.ok(!hud.linkPrompt(b));
});

test('Every personal weapon lesson ships with four clips',()=>{
  for(const id of ['rush','gun','bot','matter','well','life','wall','time'])for(const suffix of ['','-reverse','-aura','-cast']){
    const data=fs.readFileSync(require.resolve('../assets/guide/link-'+id+suffix+'.mp4'));
    assert.equal(data.toString('ascii',4,8),'ftyp');
    assert.ok(data.indexOf('moov')<data.indexOf('mdat'));
  }
});
