const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const code=['voyage','lander','world-assets','field-environment','surveyor','field-kit','planet','crawler',
  'battlefields','gas-forms','bank-signals','bank-events','bank-swarm','cabin-finish','bank-cabin','gas-defense']
  .map(name=>fs.readFileSync(path.join(__dirname,'..',name+'.js'),'utf8')).join('\n');
const {fields,world,game,events,cabin,voyage,forms}=new Function('Image','SceneGraphics',code+
  '\nreturn {fields:Battlefields,world:PlanetSurface,game:GasDefense,events:BankEvents,cabin:BankCabin,voyage:Voyage,forms:GasForms}')(class{},null);
const contracts=new Function(fs.readFileSync(path.join(__dirname,'..','contracts.js'),'utf8')+'\nreturn Contracts;')();

test('Last-breath relief applies before movement, never twice on resume, and preserves difficulty',()=>{
  const idle={side:0,forward:0,fire:false,run:false};
  for(const difficulty of ['easy','normal','hard'])for(const leg of [1,2,3])for(const wave of [0,1,2]){
    const b=game.start(6);
    b.rules=contracts.rules({difficulty,leg});
    b.swarm.leg=leg;events.prepare(b);game.begin(b);
    b.swarm.wave=wave;
    b.onZoneEntry=voyage.checkpointZone;
    b.mode='intermission';b.wait=.025;
    Object.assign(b.kit,{air:0,health:.01});
    game.tick(b,idle,.01);
    assert.equal(b.mode,'intermission');
    assert.ok(Math.abs(b.kit.air-59.99)<1e-6);
    const restored=game.start(6);
    voyage.resumeBattle(restored,voyage.battleSnapshot(b));
    restored.onZoneEntry=voyage.checkpointZone;
    game.tick(restored,idle,.01);
    game.tick(restored,idle,.01);
    assert.equal(restored.mode,'combat');
    const original=restored.zoneEntry.kit.air;
    assert.ok(Math.abs(original-59.97)<1e-6);
    restored.kit.air=0;
    game.tick(restored,idle,.01);
    assert.equal(restored.mode,'lost');
    assert.match(game.lossText(restored),/산소 고갈/);
    const fresh=game.start(6);
    assert.ok(voyage.retryZone(fresh,restored));
    assert.equal(fresh.swarm.wave,wave+1);
    assert.equal(fresh.kit.air,Math.ceil(voyage.encounters[leg].seconds[wave+1]*1.6)+45);
    assert.equal(fresh.zoneEntry.kit.air,original);
    assert.equal(fresh.rules.tier,difficulty);
    assert.equal(fresh.rules.tell,b.rules.tell);
    assert.equal(fresh.rules.rate,b.rules.rate);
    assert.equal(fresh.rules.damage,b.rules.damage);
  }
});

test('occluded guardians keep the moving edge of each attack and release it after landing',()=>{
  const boss={chief:{final:true},dash:.2,rush:true};
  const weight=(name,t=0,yaw=0)=>forms.attackEmphasis(boss,name,t,yaw);
  assert.equal(weight('regent-husk'),0);
  assert.equal(weight('regent-arm-hot'),1);
  assert.ok(weight('regent-shell')>.7);
  assert.equal(weight('regent-shell',0,Math.PI),0);
  Object.assign(boss,{dash:0,rush:false,slam:.7});
  assert.equal(forms.guardianLift(boss),1);
  const ring=weight('regent-halo-hot');
  assert.ok(weight('regent-arm')>ring);
  boss.slam=.04;
  assert.ok(forms.guardianLift(boss)<.5);
  assert.ok(weight('regent-halo-hot')>ring);
  Object.assign(boss,{slam:0,landedAt:2});
  assert.equal(forms.guardianLift(boss),0);
  assert.ok(weight('regent-arm',2)>weight('regent-arm',2.4));
  assert.equal(weight('regent-halo',2.4),0);
  boss.attack=.1;
  assert.ok(weight('regent-core-hot',3)>.9);
  assert.equal(weight('regent-shell',3),0);
});

test('survey readings require recovery and the local guardian, travel through saves and only leave on victory',()=>{
  const b=game.start(6),s=b.swarm;
  s.leg=1;events.prepare(b);game.begin(b);
  b.bag.quartz=12;
  voyage.survey(b,12);
  assert.equal(s.intel.elapsed,0);
  s.chiefWave=0;s.chief={hp:1};
  voyage.survey(b,12);assert.equal(s.intel.elapsed,0);
  s.chief=null;voyage.survey(b,4);
  const resumed=game.start(6);
  voyage.resumeBattle(resumed,voyage.battleSnapshot(b));
  voyage.survey(resumed,6);
  assert.deepEqual(resumed.swarm.intel.keys,['neve/liquid']);
  resumed.swarm.wave=2;resumed.swarm.chiefWave=2;
  voyage.survey(resumed,12);
  assert.equal(resumed.swarm.intel.keys.length,1);
  resumed.bag.brine=18;voyage.survey(resumed,11);
  assert.equal(voyage.reports(resumed).length,0);
  resumed.mode='lost';assert.equal(voyage.reports(resumed).length,0);
  resumed.mode='won';
  const reports=voyage.reports(resumed);
  assert.deepEqual(reports.map(r=>r.key),['neve/liquid','neve/vent']);
  assert.ok(reports.every(r=>Number.isFinite(r.x)&&Number.isFinite(r.y)));
  assert.equal(reports[0].y,world.creek(12));
});

test('Slo patrol scans after the first reward and 12 samples, even while still roaming',()=>{
  const b=game.start(6),s=b.swarm;
  s.leg=0;
  b.slo={completed:0};
  b.mode='reward';
  b.bag.quartz=9;b.bag.brine=3;
  voyage.survey(b,12);
  assert.equal(s.intel.elapsed,0);
  assert.match(voyage.surveyText(b),/첫 필수 구역.*보상/);
  b.slo.completed=1;b.mode='roam';
  b.bag.brine=2;
  voyage.survey(b,10);
  assert.match(voyage.surveyText(b),/11\/12/);
  b.bag.brine++;
  assert.match(voyage.surveyText(b),/성분 분석 0%/);
  voyage.survey(b,4);
  assert.match(voyage.surveyText(b),/성분 분석 40%/);
  const resumed=game.start(6);
  voyage.resumeBattle(resumed,voyage.battleSnapshot(b));
  voyage.survey(resumed,6);
  assert.deepEqual(resumed.swarm.intel.keys,['slo/liquid']);
  assert.equal(voyage.reportReady(resumed),false);
});

test('landing sites lengthen the survey without changing the standalone reinforcement windows',()=>{
  const windows=leg=>[0,1,2,3].map(wave=>events.duration({wave,leg}));
  assert.deepEqual(windows(undefined),[61,67,74,81]);
  for(const [leg,name] of voyage.route.entries()){
    assert.equal(windows(leg).reduce((a,b)=>a+b,0),339+20*leg,name);
    const b=game.start(6),s=b.swarm;
    s.leg=leg;events.prepare(b);game.begin(b);
    voyage.survey(b,.1);
    assert.equal(voyage.reportReady(b),false);
    b.mode='won';assert.equal(voyage.reportReady(b),leg===3);
  }
});

test('inland terrain replaces the river, intake collision and cover only during its sortie',()=>{
  const creek=world.creek(22);
  const riverHeight=world.height(22,creek);
  assert.ok(riverHeight<0);
  const pipe=world.height(22,16.5)+.48;
  const from=[22,15,pipe],to=[22,18,pipe];
  assert.notEqual(game.coverEnd(from,to),to);
  for(const leg of [1,2,3]){
    const a=fields.forLeg(leg);
    world.setArena(a);
    assert.ok(world.height(22,creek)>0);
    assert.ok(!a.faces.some(f=>f.mat===5));
    const toAtHeight=[22,18,2.6];
    assert.equal(game.coverEnd([22,15,2.6],toAtHeight),toAtHeight);
    for(const o of a.blocks){
      assert.ok(world.solidRock(o.x,o.y,.15));
      const end=[o.x+2,o.y,world.height(o.x,o.y)+.5];
      assert.notEqual(game.coverEnd([o.x-2,o.y,end[2]],end),end);
      const b=game.start(6);
      game.dropResource(b,{...o,type:'brine'});
      assert.ok(!world.solidRock(b.drops[0].x,b.drops[0].y,.25));
    }
    const b=game.start(6);
    game.dropResource(b,{x:22,y:16.5,type:'brine'});
    assert.equal(b.drops[0].y,16.5);
  }
  world.setArena(fields.forLeg(0));
  assert.equal(world.height(22,creek),riverHeight);
  assert.notEqual(game.coverEnd(from,to),to);
});
test('all inland sorties allow ramp exit and keep supplies accessible and entry ranks distant',()=>{
  for(const leg of [1,2,3]){
    const a=fields.forLeg(leg);
    world.setArena(a);
    const b=game.start(6);
    cabin.board(b);b.swarm.leg=leg;events.prepare(b);
    for(let i=0;i<300;i++){
      if(i===75)cabin.use(b);
      if(cabin.step(b,{forward:i<75||i>=140?1:0,side:0,run:false},1/60))break;
    }
    assert.ok(b.cabin.outside);
    assert.equal(b.swarm.cases.length,2);
    for(const c of b.swarm.cases)assert.ok(!world.solidRock(c.x,c.y,.7));
    for(const x of [a.left,26,a.right])for(const y of [a.front,a.back]){
      for(let pack=0;pack<20;pack++)for(const side of [-1,1]){
        const gate=a.entrance({x,y},pack,side,14.2,1.68);
        assert.ok(Math.hypot(gate.x-x,gate.y-y)>=14);
      }
    }
    game.dropResource(b,{x:a.right+4,y:a.back+6,type:'quartz'});
    assert.ok(b.drops[0].y>20.2&&b.drops[0].y<=a.back&&b.drops[0].x<=a.right);
  }
  world.setArena(null);
});

test('each landing saves the same hidden and discovered stores with no duplicate reward',()=>{
  const items=[['heavy','coil'],['prism','moon'],['nova','gravity'],['echo','coil']];
  for(const [leg,pair] of items.entries()){
    world.setArena(fields.forLeg(leg));
    const b=game.start(6);b.swarm.leg=leg;events.prepare(b);game.begin(b);
    const [first,other]=b.swarm.cases;
    assert.deepEqual([first.item,other.item],pair);
    assert.ok(Math.hypot(first.x-other.x,first.y-other.y)>12);
    for(const c of b.swarm.cases)assert.ok(!c.found&&Math.hypot(c.x-26,c.y-7.8)>8);
    Object.assign(b.p,{x:first.x,y:first.y});events.discover(b);
    assert.ok(first.found&&!other.found);
    const restored=game.start(6);
    voyage.resumeBattle(restored,voyage.battleSnapshot(b));events.restoreCaches(restored);
    assert.deepEqual(restored.swarm.cases,b.swarm.cases);
    events.take(restored);events.take(restored);
    assert.equal(restored.swarm.spareCells,16);
    assert.deepEqual(restored.swarm.reserve,[pair[0]]);
  }
  world.setArena(null);
});

test('combat meshes articulate on the canvas path and leave undiscovered caches invisible',()=>{
  world.setArena(fields.forLeg(3));
  const b=game.start(6);
  b.swarm.leg=3;events.prepare(b);game.begin(b);
  const render=()=>{
    const faces=[];
    forms.draw(b,f=>faces.push(f));
    for(const f of faces)for(const p of f.p)assert.ok(p.every(Number.isFinite));
    return faces;
  };
  const bare=render().length;
  b.swarm.cases[0].found=true;
  assert.ok(render().length>bare);
  b.swarm.cases[0].found=false;
  for(const type of ['brine','quartz']){
    const e={type,x:20,y:12,age:2,seed:1.3,yaw:0,stride:.2,small:true};
    b.enemies=[e];
    const a=render();
    e.stride=1.4;b.time+=.3;
    const next=render();
    assert.ok(a.length>bare);
    assert.equal(a.length,next.length);
    assert.ok(a.some((f,i)=>Math.abs(f.p[0][2]-next[i].p[0][2])>.02));
  }
  world.setArena(null);
});

test('gas bodies gather vertically and condense into a lower droplet',()=>{
  const b=game.start(2);
  const e={type:'co2',x:20,y:12,age:2,seed:1.3,yaw:0,recover:0,wet:0};
  b.enemies=[e];
  function top(){
    let z=-Infinity;
    forms.draw(b,f=>{for(const p of f.p)z=Math.max(z,p[2])});
    assert.ok(Number.isFinite(z));
    return z;
  }
  const spread=top();
  e.gather=1;
  assert.ok(top()>spread+.3);
  e.type='steam';
  const vapor=top();
  e.drop=1;
  assert.ok(top()<vapor-.3);
});

test('chiefs have distinct articulated bodies and a fallen crown clears after impact',()=>{
  const b=game.start(6);
  events.prepare(b);game.begin(b);
  function mesh(){
    const faces=[];
    forms.draw(b,f=>faces.push(f));
    for(const f of faces)for(const p of f.p)assert.ok(p.every(Number.isFinite));
    return faces;
  }
  const empty=mesh().length;
  for(const type of ['brine','quartz']){
    const e={type,x:20,y:12,age:2,seed:1.3,yaw:0,stride:.2,recover:0,hp:38};
    b.enemies=[e];
    const normal=mesh();
    e.chief={hp:38,final:false};
    const mid=mesh();
    assert.notEqual(mid.length,normal.length);
    e.attack=.32;
    const windup=mesh();
    assert.notDeepEqual(windup,mid);
  }
  const boss=b.enemies[0];
  boss.type='brine';
  boss.chief.final=true;
  const charging=mesh();
  Object.assign(boss,{hp:19,attack:0,recover:.8});
  assert.notDeepEqual(mesh(),charging);
  boss.splitAt=b.time;
  b.swarm.rupture={x:boss.x,y:boss.y,start:b.time,yaw:0,scale:1.68};
  b.swarm.arrival={...b.swarm.rupture,start:b.time-.6};
  const plates=mesh();
  b.time+=.45;
  const flying=mesh();
  assert.notDeepEqual(plates,flying);
  b.time+=1.6;
  assert.ok(mesh().length<flying.length);
  events.fallen(b,boss);
  b.enemies=[];
  b.time+=.3;
  assert.ok(mesh().length>empty);
  b.time+=1;
  assert.equal(mesh().length,empty);
});

test('On later planets retry the current wave without duplicating earlier picks, scans or drops',()=>{
  for(const leg of [1,2,3]){
    const b=game.start(6),s=b.swarm;
    s.leg=leg;events.prepare(b);game.begin(b);
    s.wave=2;s.intel={keys:leg===1?['neve/liquid']:[],elapsed:4};
    s.run={picks:['pulse','edge']};b.bag.quartz=24;b.kit.durability=80;
    b.onZoneEntry=voyage.checkpointZone;
    b.kit.air=210;
    b.mode='intermission';b.wait=.001;
    game.tick(b,{side:0,forward:0,fire:false,run:false},.01);
    assert.equal(b.zoneEntry.swarm.wave,3);
    s.total+=4;b.bag.quartz+=9;b.mode='lost';b.kit.durability=0;
    const restored=game.start(6);
    voyage.resumeBattle(restored,voyage.battleSnapshot(b));
    const fresh=game.start(6);
    assert.ok(voyage.retryZone(fresh,restored));
    assert.equal(fresh.swarm.wave,3);
    assert.ok(fresh.kit.air>269&&fresh.kit.air<=270);
    assert.equal(fresh.kit.air,b.zoneEntry.kit.air);
    assert.equal(fresh.mode,'combat');
    assert.equal(fresh.kit.durability,80);
    assert.equal(fresh.bag.quartz,24);
    assert.equal(fresh.swarm.run.picks.join(','),'pulse,edge');
    assert.equal(fresh.swarm.intel.keys.length,leg===1?1:0);
    assert.equal(fresh.zoneEntry.zoneEntry,undefined);
    restored.swarm.leg=0;
    assert.equal(voyage.retryZone(game.start(6),restored),false);
  }
});

test('Saving Vega mid-battle keeps weapon samples and accepts previous saves without them',()=>{
  const b=game.start(6);
  b.swarm.personal={traces:[null,{start:40,samples:[{time:40,tip:[1,2,3]}]}]};
  const snapshot=voyage.battleSnapshot(b);
  assert.equal(snapshot.kit.samples,undefined);
  assert.equal(snapshot.kit.region,undefined);
  assert.equal(snapshot.swarm.personal.traces[1].samples[0].time,40);
  delete snapshot.swarm.personal.traces[1].samples;
  const restored=game.start(6);
  voyage.resumeBattle(restored,snapshot);
  assert.equal(restored.swarm.personal.traces[1].samples.filter(Boolean).length,0);
});

test('an isolated brine guard rounds the terminal capstan before starting its full warning',()=>{
  const dock=fields.forLeg(3),b=game.start(6);
  world.setArena(dock);
  try{
    b.swarm.leg=3;b.swarm.next=1e6;
    b.rules=contracts.rules({difficulty:'hard',leg:3});
    game.begin(b);
    Object.assign(b.p,{x:15,y:20.8});
    game.spawn(b,'brine',0);
    const e=b.enemies[0],dt=1/60;
    Object.assign(e,{x:17.4,y:18.9,age:12,wait:0});
    const clear=()=>{
      const end=[b.p.x,b.p.y,2.28];
      return game.coverEnd([e.x,e.y,2.28],end)===end;
    };
    assert.equal(clear(),false);
    for(let i=0;i<180&&!e.attack;i++){
      const {x,y}=e;
      game.tick(b,{side:0,forward:0},dt);
      assert.ok(Math.hypot(e.x-x,e.y-y)<.06);
      assert.ok(Math.hypot(e.x-16,e.y-20)>=1.419);
    }
    assert.ok(clear());
    assert.equal(e.attack,1.08*b.rules.tell);
    assert.equal(b.enemies.length,1);
  }finally{world.setArena(null)}
});

test('convoy break shows the actual capped refill and keeps the same preview on resume',()=>{
  for(const [air,shield,expected] of [[591,42,'산소 +9초 · 보호막 +3 예정'],[600,68,'정비 완료'],[30,5,'산소 +60초 · 보호막 +22 예정']]){
    const b=game.start(6),input={side:0,forward:0};
    b.rules=contracts.rules({difficulty:'hard',leg:3});
    b.swarm.leg=3;events.prepare(b);game.begin(b);
    b.mode='intermission';b.wait=.025;b.onZoneEntry=voyage.checkpointZone;
    Object.assign(b.kit,{air,shield});
    game.tick(b,input,.01);
    assert.equal(game.breakHint(b),expected+' · 다음 무리 1초');
    const fresh=game.start(6);
    voyage.resumeBattle(fresh,voyage.battleSnapshot(b));
    fresh.onZoneEntry=voyage.checkpointZone;
    game.tick(fresh,input,.01);
    assert.equal(game.breakHint(fresh),game.breakHint(b));
    game.tick(fresh,input,.01);
    assert.equal(fresh.kit.shield,shield>=45?shield:Math.min(45,shield+22));
    assert.ok(Math.abs(fresh.kit.air-(Math.min(600,air+60)-.03))<1e-6);
  }
});
test('only heavy hits in the Hunter escort finale get extra relief, with lethal risk retained',()=>{
  for(const tier of ['easy','normal','hard'])for(const leg of [2,3])for(const lethal of [false,true]){
    const rules=contracts.rules({difficulty:tier,leg,contracts:{[leg]:lethal?['lethal']:[]}});
    const hit=(wave,contact)=>{
      const b=game.start(6);
      b.rules={...rules};b.swarm.leg=leg;game.begin(b);
      b.swarm.wave=wave;b.swarm.next=1e6;
      if(contact){
        game.spawn(b,'brine',0);
        Object.assign(b.enemies[0],{x:b.p.x+.65,y:b.p.y,small:true,attack:.001,age:3});
      }else b.surges=[{x:b.p.x-.1,y:b.p.y,dx:1,dy:0,bend:0,length:6,u:0,hit:false,crown:true}];
      game.tick(b,{side:0,forward:0},1/60);
      assert.deepEqual(b.rules,rules);
      return b.impact.damage;
    };
    const old=hit(2,false),last=hit(3,false);
    if(tier==='hard'&&leg===3){
      assert.equal(old,Math.round(27*.88*rules.damage));
      assert.equal(last,Math.round(27*.82*rules.damage));
    }else assert.equal(last,old);
    assert.equal(hit(2,true),hit(3,true));
  }
});
test('the Hunter escort restores low shields once per break, preserving other tiers and tells',()=>{
  for(const difficulty of ['easy','normal','hard'])for(const leg of [1,2,3]){
    const b=game.start(6);
    b.rules=contracts.rules({difficulty,leg});
    const original={...b.rules};
    const escort=leg===3&&difficulty==='hard';
    b.swarm.leg=leg;events.prepare(b);game.begin(b);
    b.mode='intermission';b.wait=.005;b.kit.shield=8;
    b.onZoneEntry=voyage.checkpointZone;
    game.tick(b,{side:0,forward:0},.01);
    assert.equal(b.kit.shield,escort?30:18);
    assert.equal(b.zoneEntry.kit.shield,b.kit.shield);
    assert.deepEqual(b.rules,original);
    game.tick(b,{side:0,forward:0},.01);
    assert.equal(b.kit.shield,escort?30:18);
  }
});
