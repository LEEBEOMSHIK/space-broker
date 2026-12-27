const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');

const source = ['assets/geology/slo-geology.js','assets/borer/slo-borer.js','assets/borer/slo-collector.js','borer.js','world-assets.js','field-environment.js', 'assets/motion/slo-takes.js', 'assets/motion/slo-actions.js', 'assets/motion/slo-suit.js', 'surveyor.js', 'field-kit.js', 'planet.js'].map(name =>
  readFileSync(join(__dirname, '..', name), 'utf8')).join('\n');
const { planet, gear,rig,env,suit,actions,borer,asset } = runInNewContext(source + '\n;({planet:PlanetSurface,gear:FieldKit,rig:Surveyor,env:FieldEnvironment,suit:SloSuit,actions:SloActions,borer:SloBorer,asset:BorerAsset})',
  { Image: class {}, SceneGraphics: null });
const home = { x: 0, y: 0 };

test('the drill intersects exposed mineral faces before the core from every approach',()=>{
  const t={x:51,y:14},z=planet.height(t.x,t.y);
  for(let i=0;i<36;i++){
    const angle=i*Math.PI/18;
    const eye=[t.x+2.2*Math.cos(angle),t.y+2.2*Math.sin(angle),z+1.18];
    const aim=[t.x,t.y,z+.42],hit=planet.oreContact(t,eye,aim);
    assert.ok(hit[2]>aim[2]&&hit[2]<eye[2],String(i));
    const k=(hit[2]-aim[2])/(eye[2]-aim[2]);
    for(let j=0;j<2;j++)assert.ok(Math.abs(hit[j]-aim[j]-k*(eye[j]-aim[j]))<1e-6);
  }
});

test('wearable displays refresh on visible level changes and reader installation',()=>{
  const k=gear.start(home,home);
  Object.assign(k,{tool:3,module:'water',liquidLitres:0,gasFill:0,air:gear.airCapacity});
  const state=overrides=>rig.instrumentState({...k,...overrides});
  assert.equal(state(),state({air:k.air-1}));
  assert.notEqual(state(),state({air:k.air/2}));
  assert.equal(state({liquidLitres:.1}),state({liquidLitres:.5}));
  assert.notEqual(state({liquidLitres:.5}),state({liquidLitres:.51}));
  assert.equal(state(),state({gasFill:1}));
  assert.notEqual(state({module:'gas'}),state({module:'gas',gasFill:1}));
  assert.notEqual(state(),state({signatureReader:true}));
  assert.notEqual(state({tool:1,ammo:0}),state({tool:1,ammo:1}));
});

test('field equipment renders finite geometry in both surface cameras',()=>{
  const base=gear.start(home,home);
  for(const first of [true,false]){
    const g={...planet.start(),first,jump:0};
    for(const loadout of [{tool:0},{tool:0,coil:true},{tool:2},
      {tool:3,module:'water',liquidLitres:2},{tool:3,module:'gas',gasFill:1,signatureReader:true},
      ...['pulse','scatter','lance','hush'].map(ranged=>({tool:1,ranged})),
      {tool:1,ranged:'pulse',hasHeavy:true,heavySelected:true}]){
      const faces=[];
      rig.model(faces,[0,0,0],g,{...base,...loadout},first,0);
      assert.ok(faces.length&&faces.every(f=>f.p.every(point=>point.every(Number.isFinite))),
        JSON.stringify({first,...loadout}));
    }
  }
});

test('thermal and pressure protection are independent; an unprotected suit loses health',()=>{
  const k=gear.start(home,home);k.region=env.regions.neve;
  gear.advanceSuit(k,7,false);assert.ok(k.health<100);
  gear.serviceSuit(k);k.mods.thermal=true;gear.advanceSuit(k,12,false);assert.equal(k.health,100);
  k.region=env.regions.tal;gear.advanceSuit(k,7,false);assert.ok(k.leaking);
  gear.serviceSuit(k);k.mods.pressure=true;gear.advanceSuit(k,12,false);assert.equal(k.health,100);
});

test('liquid and gaseous nitrogen travel in distinct containers and supply different analysis steps',()=>{
  const p={x:19,y:planet.creek(19)-2.6},k=gear.start(p,p);k.region=env.regions.neve;gear.select(k,3);
  const gather=()=>{for(let i=0;i<40;i++)gear.collect(k,p,0,true,null,.05)};
  gather();assert.equal(k.liquidSample,null);assert.match(k.block,/극저온/);
  k.mods.cryo=true;gather();assert.equal(k.liquidSample.id,'liquidNitrogen');
  Object.assign(p,gear.vent);gather();assert.equal(k.gasSample.id,'nitrogen');
  const liquid=k.liquidSample,gas=k.gasSample;
  env.unload(k);assert.equal(k.liquidLitres+k.gasFill,0);
  assert.equal(env.process(k.stores,env.processes[0]),false);
  assert.equal(env.startAnalysis(k,'missing'),false);
  assert.ok(env.startAnalysis(k,liquid.key));assert.equal(env.startAnalysis(k,gas.key),false);
  assert.equal(env.advanceAnalysis(k,2),false);assert.equal(env.identified(k,liquid),false);
  assert.ok(env.advanceAnalysis(k,1));assert.ok(env.identified(k,liquid));
  assert.equal(env.startAnalysis(k,liquid.key),false);assert.equal(env.identified(k,gas),false);
  assert.ok(env.startAnalysis(k,gas.key));assert.ok(env.advanceAnalysis(k,3));
  assert.equal(env.identified(k,env.reading(k.region,'ambient')),false);
  assert.equal(env.process(k.stores,env.processes[2]),false);
  assert.ok(env.process(k.stores,env.processes[0]));assert.ok(env.process(k.stores,env.processes[1]));
  assert.ok(env.process(k.stores,env.processes[2]));assert.equal(k.stores.spectra,1);
  assert.equal(env.process(k.stores,env.processes[2]),false);
  const stock=k.stores.nitrogen;gather();const refill=k.gasFill*100;env.unload(k);
  assert.ok(refill>0);assert.equal(k.stores.nitrogen,stock+refill);
  env.unload(k);assert.equal(k.stores.nitrogen,stock+refill);
});

test('the upgraded collector matches a learned composition and records the new source only on intake',()=>{
  const p={x:19,y:planet.creek(19)-2.6},k=gear.start(p,p);
  k.region=env.regions.neve;k.mods.cryo=true;gear.select(k,3);
  gear.collect(k,p,0,true,null,.1);env.unload(k);
  const gas=env.reading(k.region,'vent');
  k.signatureReader=true;assert.equal(env.recognizes(k,gas),false);
  env.startAnalysis(k,'neve/liquid');env.advanceAnalysis(k,3);
  k.signatureReader=false;assert.equal(env.recognizes(k,gas),false);
  k.signatureReader=true;assert.ok(env.recognizes(k,gas));
  assert.equal(env.recognizes(k,env.reading(env.regions.slo,'ambient')),false);
  Object.assign(p,gear.vent);gear.collect(k,p,0,false,null,.05);assert.equal(env.identified(k,gas),false);
  const record=gear.collect(k,p,0,true,null,.05);assert.equal(record.key,'neve/vent');assert.equal(record.x,gear.vent.x);
  assert.equal(gear.collect(k,p,0,true,null,.05),undefined);env.unload(k);assert.ok(k.stores.nitrogen>0);
});

test('ambient gas fills slower than vent gas and cannot contaminate an occupied tank',()=>{
  const p={x:75,y:-40},k=gear.start(p,p);gear.select(k,3);
  gear.collect(k,p,0,true,null,.1);assert.equal(k.gasSample.id,'air');const slow=k.flow,amount=k.gasFill;
  Object.assign(p,gear.vent);gear.collect(k,p,0,true,null,.1);assert.equal(k.gasFill,amount);assert.ok(k.block);
  env.unload(k);gear.collect(k,p,0,true,null,.1);assert.equal(k.gasSample.id,'carbon');assert.ok(k.flow>slow);
});

test('gas collection frames the working side without turning the player or first-person view',()=>{
  const g=planet.start(),kit={tool:3,module:'gas',flow:.18};
  g.yaw=2.99;g.facing=-2.91;
  function run(){for(let i=0;i<60;i++)planet.updateCollectionCamera(g,kit,1/60)}
  run();
  assert.ok(Math.sin(g.facing-g.yaw-g.collectYaw)>.96);
  assert.equal(g.yaw,2.99);
  kit.flow=0;run();assert.ok(Math.abs(g.collectYaw)<.012);
  kit.flow=.18;g.first=true;run();assert.equal(g.collectYaw,0);assert.equal(g.collectBlend,0);
});

test('Slo vent approach keeps the camera on the market side of the drying nets',()=>{
  for(const facing of [.2,Math.PI-.2]){
    const g=planet.start(),kit={tool:3,module:'gas',region:env.regions.slo,flow:.2,intake:gear.vent};
    g.yaw=g.facing=facing;
    for(let i=0;i<60;i++)planet.updateCollectionCamera(g,kit,1/60);
    assert.ok(Math.sin(g.yaw+g.collectYaw)>.9);
    assert.equal(g.facing,facing);
  }
});

test('sampling uses the same two articulated hands and outlet in both cameras',()=>{
  const p={x:17,y:planet.creek(17)-2.5},k=gear.start(p,p),g=planet.start();
  gear.select(k,3);
  for(const gas of [false,true]){
    if(gas)Object.assign(p,gear.vent);
    const step=(held,dt)=>gear.collect(k,p,0,held,null,dt);
    step(true,.06);
    const start=borer.sampling(k);
    assert.ok(start.right[0]>.6 && start.left[3]===0);
    step(true,.3);
    const pose=rig.mount(g,k),state=pose.borer;
    assert.equal(state.module,gas?'compressor':'siphon');
    assert.equal(state.fill,gas?k.gasFill:k.liquidLitres/4);
    assert.ok(state.left.every(v=>v>.4));
    for(const first of [false,true]){
      const queue=[];
      rig.model([],[0,0,0],{...g,first,borerParts:queue},k,first,0);
      const tool=queue.find(item=>item.pressure);
      assert.equal(tool.pressure.module,state.module);
      assert.deepEqual(tool.at(state.nozzle),rig.collectorNozzle(g,k));
      assert.equal(queue.filter(item=>item.cuffScale).length,first?2:0);
    }
    const frame=rig.instrumentState(k);
    step(false,.04);
    assert.equal(k.flow,0);
    assert.notEqual(frame,rig.instrumentState(k));
    assert.ok(k.motor>0 && k.valve<1);
    step(false,2);
    assert.equal(k.motor,0);
    assert.equal(borer.sampling(k).right[0],0);
  }
});

test('one press locks a sample source until stopped, full, blocked or out of reach',()=>{
  const p={x:17,y:planet.creek(17)-2.5},k=gear.start(p,p),g=planet.start();
  const step=dt=>gear.collect(k,p,g.yaw,false,null,dt);
  const tap=target=>gear.toggleGather(k,p,g,home,target);
  gear.select(k,3);step(.2);assert.equal(k.liquidLitres,0);
  tap();const source=k.autoTarget;
  g.yaw=Math.PI;step(.5);
  assert.equal(k.intake,source);
  assert.equal(k.liquidSample.x,source.x);
  tap();step(.5);
  assert.equal(k.liquidLitres,.45);
  assert.equal(k.flow,0);
  tap();step(5);
  assert.equal(k.liquidLitres,4);
  assert.ok(!k.autoTarget);
  tap();assert.ok(!k.autoTarget);
  Object.assign(p,gear.vent);
  tap(gear.vent);step(.3);const gas=k.gasFill;
  assert.ok(gas>0);
  p.y-=10;step(.1);step(.1);
  assert.ok(!k.autoTarget);
  assert.equal(k.gasFill,gas);
  tap();assert.ok(k.block&&!k.autoTarget);
  Object.assign(p,gear.vent);tap();step(.1);
  gear.select(k,2);assert.ok(!k.autoTarget&&!k.flow);
});

test('auto mining keeps partial damage on cancel and stops at the first depleted vein',()=>{
  const p={x:80,y:64},g=planet.start(),k=gear.start(p,p),vein=k.targets[0];
  const frame=()=>{
    gear.advance(k,p,g,home,.05,1,()=>{},()=>{});
    if(k.autoTarget)gear.use(k,p,g,home,()=>{},()=>{},k.autoTarget);
  };
  gear.toggleGather(k,p,g,home,vein);frame();
  assert.equal(vein.hp,5);
  gear.toggleGather(k,p,g,home);
  assert.ok(k.fx.released);
  for(let i=0;i<8;i++)frame();
  assert.equal(vein.hp,5);
  gear.toggleGather(k,p,g,home);
  for(let i=0;i<48;i++)frame();
  assert.ok(!k.autoTarget);
  assert.equal(k.ore,3);
  assert.equal(k.targets[1].hp,6);
});

test('one collector swaps intakes, retains partial fills, and stops at capacity or out of reach',()=>{
  const p={x:17,y:planet.creek(17)-2.5},k=gear.start(p,p);
  gear.select(k,3);
  const collect=(held,dt)=>gear.collect(k,p,0,held,null,dt);
  collect(true,.5);
  assert.equal(k.module,'water');assert.ok(k.liquidLitres>0);
  const water=k.liquidLitres;collect(false,.5);assert.equal(k.liquidLitres,water);
  Object.assign(p,gear.vent);collect(true,.5);
  assert.equal(k.module,'gas');assert.ok(k.gasFill>0);assert.equal(k.liquidLitres,water);
  for(let n=0;n<300;n++)collect(true,.05);
  assert.equal(k.gasFill,1);assert.equal(k.flow,0);
  p.y-=25;collect(true,1);assert.equal(k.flow,0);
  p.x=17;p.y=planet.creek(17)-2.5;
  for(let n=0;n<300;n++)collect(true,.05);
  assert.equal(k.liquidLitres,4);assert.equal(k.flow,0);
});

test('field suit tracks exertion, shield overflow, pressure loss and ship servicing',()=>{
  const suit=gear.start(home,{x:12,y:0});
  gear.advanceSuit(suit,13,true);
  assert.equal(suit.stamina,0);
  assert.equal(suit.winded,true);
  gear.advanceSuit(suit,4,false);
  assert.equal(suit.winded,false);
  assert.equal(suit.pressure,30);
  assert.ok(suit.air<gear.airCapacity);
  gear.hitSuit(suit,95);
  assert.equal(suit.health,100);
  assert.equal(suit.durability,100);
  gear.hitSuit(suit,18);
  assert.equal(suit.health,87);
  assert.equal(suit.durability,87);
  gear.advanceSuit(suit,2,false);
  assert.ok(suit.pressure<30);
  suit.air=1;
  gear.advanceSuit(suit,2,false);
  assert.equal(suit.air,0);
  assert.ok(suit.health<87);
  assert.equal(suit.durability,87);
  gear.serviceSuit(suit);
  assert.equal(suit.durability,100);
  assert.deepEqual([suit.health,suit.air,suit.pressure,suit.leaking],[100,gear.airCapacity,30,false]);
});

test('baton transfers weight from back foot to lead foot, hips uncurl before shoulders',()=>{
  const g=planet.start(),duration=gear.tools[0].interval;
  const pose=t=>rig.bodyPose(g,{tool:0,fx:{tool:0,life:duration*(1-t)}});
  assert.ok(pose(.29).hip([0,0,.94])[1]>.13);
  assert.ok(pose(.44).hips<0&&pose(.44).shoulders>0);
  assert.ok(pose(.67).hip([0,0,.94])[1]<-.12);
  assert.deepEqual(pose(1).hip([0,0,.94]),pose(0).hip([0,0,.94]));
});

test('carried and swinging baton keep the cuff and middle knuckle along the forearm',()=>{
  const g=planet.start(),sub=(a,b)=>a.map((v,i)=>v-b[i]);
  const direction=(a,b)=>{const d=sub(a,b);return d.map(v=>v/Math.hypot(...d))};
  for(const speed of [0,4.8])for(let i=0;i<=120;i++){
    const t=i/120;Object.assign(g,{speed,stride:t*2*Math.PI});
    const {arm,at}=rig.mount(g,{tool:0,fx:{tool:0,life:gear.tools[0].interval*(1-t)}});
    const forward=direction(arm.wrist,arm.elbow);
    for(const point of [arm.palmHeel,arm.frame(0,0,.026)]){
      const line=direction(point,arm.wrist);
      assert.ok(line.reduce((dot,v,j)=>dot+v*forward[j],0)>.999,'wrist kink at '+t);
    }
    assert.ok(Math.abs(Math.hypot(...sub(arm.elbow,arm.shoulder))-.295)<1e-6);
    assert.ok(Math.abs(Math.hypot(...sub(arm.wrist,arm.elbow))-.255)<1e-6);
    assert.ok(Math.hypot(...sub(at(.04),arm.frame(.04,-.036,0)))<1e-6);
  }
});

test('the shouldered stock compresses and the barrel rises before the torso finishes absorbing recoil',()=>{
  const g=planet.start();g.tilt=0;
  const kit=age=>({tool:1,fx:{tool:1,life:.24-age,pitch:0}});
  const mount=age=>rig.mount(g,kit(age)),shoulder=age=>rig.bodyPose(g,kit(age)).upper([.035,.26,1.395]);
  assert.ok(mount(.042).at(.72)[2]>mount(0).at(.72)[2]+.12);
  assert.ok(shoulder(.083)[0]<shoulder(0)[0]-.08);
  for(const age of [0,.042,.083,.18,.24])
    assert.ok(Math.hypot(...mount(age).at(-.39).map((v,i)=>v-shoulder(age)[i]))<.09);
  assert.deepEqual(mount(0).grip,mount(.24).grip);
});

test('clicking an exposed vein with the starting baton drills it and awards ore once',()=>{
  const p={x:80,y:64},g=planet.start(),k=gear.start(p,p);
  const vein=k.targets[0];let awards=0;
  for(let i=0;i<7;i++){
    gear.use(k,p,g,home,()=>{},()=>awards++,vein);
    gear.advance(k,p,g,home,.24,i,()=>{},()=>{});
  }
  assert.equal(k.tool,2);assert.equal(k.ore,3);assert.equal(k.ammo,8);assert.equal(awards,1);
});

test('drill tip stays on the cut as the player shifts and the last cut fractures the vein',()=>{
  const p={x:80,y:64},g=planet.start(),k=gear.start(p,p),vein=k.targets[0],sounds=[];
  const strike=()=>gear.use(k,p,g,home,kind=>sounds.push(kind),()=>{},vein);
  const step=dt=>gear.advance(k,p,g,home,dt,1,()=>{},()=>{});
  strike();
  step(.1);
  const contact=k.fx.end.slice();
  function checkContact(){
    const mount=rig.mount(g,k),tip=mount.at(mount.drillLength);
    assert.ok(Math.hypot(...tip.map((v,i)=>v-k.fx.socketTarget[i]))<1e-6);
    assert.deepEqual(k.fx.end,contact);
  }
  checkContact();
  p.y+=.08;step(.05);checkContact();
  step(.09);
  for(let bite=2;bite<=6;bite++){
    strike();
    assert.equal(vein.cut.cracks.length,bite);
    assert.ok(k.fx.continuing);
    step(.24);
  }
  assert.deepEqual(sounds,['fracture']);
  assert.equal(k.ore,3);
});

test('the Blender drive is stationary around a coasting cutter and both glove mounts stay rigid',()=>{
  const p={x:80,y:64},g=planet.start(),k=gear.start(p,p),vein=k.targets[0];
  const step=dt=>gear.advance(k,p,g,home,dt,1,()=>{},()=>{});
  const bite=()=>gear.use(k,p,g,home,()=>{},()=>{},vein);
  const parts=()=>{
    const queue=[];
    rig.model([],[0,0,0],{...g,first:true,borerParts:queue},k,true,0);
    assert.equal(queue.filter(p=>p.cuffScale>0).length,2);
    const drive=queue.find(p=>p.length);
    assert.ok(drive);
    const d=Math.hypot(...drive.at(.214,-.217,-.057).map((v,i)=>v-drive.at(0,0,-.146)[i]));
    assert.ok(Math.abs(d-Math.hypot(.214,.217,.089))<1e-6);
    return drive;
  };
  bite();step(.1);
  const a=parts();
  assert.ok(a.angle>0);
  assert.ok(Math.hypot(...a.at(a.length).map((v,i)=>v-k.fx.socketTarget[i]))<1e-6);
  step(.14);const before=k.drillAngle;bite();assert.equal(parts().angle,before);
  const speed=k.drillSpeed;
  gear.releaseDrill(k);step(.06);
  assert.ok(k.drillSpeed>0&&k.drillSpeed<speed);
  assert.notEqual(parts().angle,before);
  for(let i=0;i<24;i++)step(.05);
  const rest=parts().angle;
  step(.05);assert.equal(parts().angle,rest);
});

test('the drill trigger leads the support grip and a bite loads the wrist before the elbow',()=>{
  const press=(runTime,age,life=.32)=>borer.response({fx:{vein:{cut:{age}},life,runTime},drillSpeed:20.6,drillAngle:.5});
  const early=press(.05,.05),steady=press(.4,.03);
  assert.ok(early.right[0]>.6 && early.left[0]<.05);
  assert.ok(early.left[1]>early.left[3]);
  assert.equal(steady.right[0],1);
  assert.ok(steady.kick>steady.wrist && steady.wrist>0 && steady.elbow===0);
  assert.ok(press(.43,.06).elbow>0);
  assert.equal(press(.5,.13,0).right[0],0);
});

test('both skinned drill gloves flex around their grips without deforming the drive',()=>{
  for(const name of ['right','left']){
    const [rest,,skin]=asset.parts[name];
    assert.equal(skin.pivots.length,15);
    assert.equal(skin.weights.length,rest.length);
    assert.equal(new Set(skin.weights.flat().map(([i])=>i)).size,15);
  }
  function frame(pressure){
    const parts=[];
    borer.model((x,y,z)=>[x,y,z],.86,0,null,(faces,place)=>{
      parts.push(faces.flatMap(face=>face.p.map(v=>place(v))));
    },pressure);
    return parts;
  }
  const open=frame(borer.response({}));
  const closed=frame(borer.response({fx:{vein:{cut:{age:.03}},life:.32,runTime:.3}}));
  const motion=i=>open[i].reduce((d,p,k)=>Math.max(d,Math.hypot(...p.map((v,j)=>v-closed[i][k][j]))),0);
  assert.equal(motion(0),0);
  assert.ok(Math.abs(motion(1)-.011)<1e-6);
  for(const i of [3,4])assert.ok(motion(i)>.008 && motion(i)<.06);
  assert.deepEqual(frame(borer.response({}))[3],open[3]);
});

test('a held drill keeps its rotation through cuts and restarts after release',()=>{
  const p={x:80,y:64},g=planet.start(),k=gear.start(p,p),vein=k.targets[0];
  const cut=()=>gear.use(k,p,g,home,()=>{},()=>{},vein);
  const step=dt=>gear.advance(k,p,g,home,dt,1,()=>{},()=>{});
  cut();step(.24);
  assert.ok(k.fx.runTime>=.24);
  const elapsed=k.fx.runTime;
  cut();assert.equal(k.fx.runTime,elapsed);
  gear.releaseDrill(k);
  assert.ok(k.fx.life<=.12);
  step(.24);cut();
  assert.equal(k.fx.runTime,0);assert.equal(vein.hp,3);
});

test('a vein label can be picked separately from the rock and distance feedback survives a failed attempt',()=>{
  const p={x:80,y:64},g=planet.start(),k=gear.start(p,p),t=k.targets[0];
  k.picks=[{t,x:.5,y:.5,width:800,height:600,r:35,label:[350,235,450,255]}];
  assert.equal(gear.pick(k,.49,.41),t);
  p.x-=10;gear.use(k,p,g,home,()=>{},()=>{},t);
  assert.match(k.notice,/거리/);assert.equal(t.hp,6);
});

for(const first of [false,true])test('field tools work from the airlock in '+(first?'first':'third')+' person',()=>{
  const p=planet.exitPoint(home),g=planet.start();g.first=first;g.yaw=-.3;
  const k=gear.start(p,{x:51,y:14},home,g.yaw),sound=()=>{},vein=k.targets[0];
  gear.select(k,2);
  for(let i=0;i<6;i++){
    gear.use(k,p,g,home,sound,()=>{});
    gear.advance(k,p,g,home,.24,i,sound,()=>{});
  }
  assert.equal(vein.hp,0);assert.equal(k.targets[1].hp,6);assert.equal(k.ore,3);
  const drone=k.targets.find(t=>t.kind==='drone');Object.assign(drone,{x:p.x+4,y:p.y+.5});
  gear.select(k,1);gear.use(k,p,g,home,sound,()=>{},drone);
  assert.equal(k.ammo,7);assert.equal(drone.hp,2);assert.ok(k.fx.origin.every(Number.isFinite));
  assert.ok(gear.refill(k));assert.equal(k.ore,2);assert.equal(k.ammo,11);
});

test('coil installation spends ore once and a salvaged launcher consumes its own charge cost',()=>{
  const p={x:80,y:64},g=planet.start(),k=gear.start(p,p);
  assert.equal(gear.upgradeBaton(k),false);
  k.ore=3;assert.ok(gear.upgradeBaton(k));assert.equal(k.ore,0);
  assert.ok(gear.equipped(k).hold>gear.tools[0].hold);assert.equal(gear.equipped(k).damage,3);
  assert.equal(gear.upgradeBaton(k),false);
  assert.ok(gear.salvageLauncher(k));assert.equal(gear.salvageLauncher(k),false);
  const drone=k.targets.find(t=>t.kind==='drone');Object.assign(drone,{x:84,y:64});
  k.ammo=1;gear.use(k,p,g,home,()=>{},()=>{},drone);
  assert.equal(drone.hp,5);assert.equal(k.ammo,1);
  k.ammo=2;gear.use(k,p,g,home,()=>{},()=>{},drone);
  assert.equal(drone.hp,0);assert.equal(k.ammo,0);assert.ok(drone.reaction.enhanced);
  k.heavySelected=false;assert.equal(gear.equipped(k).cost,1);
});

function rangeTrial(){
  const p={x:90,y:66},g=planet.start(),k=gear.start(p,p);
  gear.startRange(k,p,g,home);
  const fire=(t,aim)=>gear.use(k,p,g,home,()=>{},()=>{},t,aim);
  let time=0;
  const frames=n=>{for(let i=0;i<n;i++)gear.advance(k,p,g,home,1/60,time+=1/60,()=>{},()=>{})};
  return {k,p,g,fire,frames};
}

test('scatter reaches the cluster but leaves the side and distant targets intact',()=>{
  const {k,fire,frames}=rangeTrial();fire(k.targets[1]);frames(2);
  assert.deepEqual(Array.from(k.targets,t=>t.hp),[5,5,5,5,5,5]);frames(25);
  assert.deepEqual(Array.from(k.targets,t=>t.hp),[2,2,2,5,5,5]);
  assert.equal(k.ammo,58);assert.match(k.notice,/3기/);
  assert.ok(k.targets[3].alert);assert.equal(k.targets[5].alert,false);
});

for(const side of [-1,1]){
  test('scatter banks toward pod '+side+', corrects through level, then falls and stays tipped',()=>{
    const {k,p,g,fire,frames}=rangeTrial(),t=k.targets[1];
    k.aimEye=[p.x,p.y,planet.height(p.x,p.y)+1.5];
    const aimPod=()=>[t.x-side*.55*Math.sin(g.yaw),t.y+side*.55*Math.cos(g.yaw),gear.top(t)];
    fire(t,aimPod());
    const rolls=[];
    for(let i=0;i<115;i++){frames(1);if(t.attitude)rolls.push(side*t.attitude.bank)}
    assert.equal(t.hp,2);assert.ok(Math.min(...rolls)<-.85);
    assert.ok(Math.max(...rolls)>.12);assert.ok(Math.abs(t.attitude?.bank||0)<.06);
    fire(t,aimPod());let fell=false,contact=false;
    for(let i=0;i<140;i++){
      frames(1);
      if(!t.hp&&t.attitude&&!t.attitude.grounded&&t.h<t.attitude.hover-.12)fell=true;
      if(t.attitude?.pod){
        contact=true;
        const a=t.attitude,lateral=side*1.06*Math.cos(a.bank)-.055*Math.sin(a.bank);
        const x=t.x+.03*Math.cos(a.yaw)-lateral*Math.sin(a.yaw);
        const y=t.y+.03*Math.sin(a.yaw)+lateral*Math.cos(a.yaw);
        const z=gear.top(t)+side*1.06*Math.sin(a.bank)+.055*Math.cos(a.bank);
        assert.ok(Math.hypot(x-a.pod.point[0],y-a.pod.point[1],z-a.pod.point[2])<.002);
      }
    }
    assert.ok(fell&&contact);assert.ok(side*t.attitude.bank < -2.6);
    assert.ok(t.attitude.settled&&t.attitude.body.time-t.attitude.pod.time>.15);
    assert.ok(Math.hypot(...t.attitude.body.point.map((v,i)=>v-t.attitude.pod.point[i]))>.65);
    const resting=t.h;frames(60);assert.ok(Math.abs(t.h-resting)<.02);
  });
}

test('the scatter carriage recoils before the shoulder and settles before the next shot',()=>{
  const {k,g,fire,frames}=rangeTrial();fire(k.targets[1]);frames(2);
  const first=rig.bodyPose(g,k);assert.ok(first.carriage>.9&&first.absorb<.45);
  frames(7);assert.ok(rig.bodyPose(g,k).absorb>1);
  frames(14);assert.ok(rig.bodyPose(g,k).absorb>0&&rig.bodyPose(g,k).carriage===0);
  frames(18);assert.equal(k.fx,null);assert.equal(rig.bodyPose(g,k).absorb,0);assert.ok(k.cooldown>0);
});

test('scatter loads the stock before the torso, then raises the fore-end from below the aim line',()=>{
  const {k,g,fire}=rangeTrial();fire(k.targets[1]);
  const sample=age=>{
    k.fx.life=k.fx.duration-age;
    const pose=rig.bodyPose(g,k),gun=rig.mount(g,k,pose);
    return {pose,pad:gun.at(-.39+.071*pose.carriage+.041*pose.foldArm),
      muzzle:gun.at(.72),frontHand:gun.support.palmHeel};
  };
  const ready=sample(0),contact=sample(.05),fold=sample(.15),low=sample(.33),lift=sample(.54),rest=sample(.66);
  assert.ok(contact.pad[0]<ready.pad[0]-.04&&contact.pose.absorb===0);
  assert.ok(fold.pose.foldArm>.95&&fold.pose.absorb>1);
  assert.ok(low.muzzle[2]<ready.muzzle[2]-.16);
  assert.ok(lift.frontHand[2]>low.frontHand[2]+.09&&lift.muzzle[2]>low.muzzle[2]+.15);
  assert.deepEqual(rest.frontHand,ready.frontHand);
});

test('the support elbow takes the load before the muzzle lifts, with the glove on the handle',()=>{
  const {k,g,fire}=rangeTrial();fire(k.targets[1]);
  const sample=age=>{
    k.fx.life=k.fx.duration-age;
    const gun=rig.mount(g,k),arm=gun.support;
    const gap=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
    assert.ok(gap(arm.palmHeel,gun.at(.265,.004,-.215))<1e-6);
    assert.ok(Math.abs(gap(arm.elbow,arm.shoulder)-.365)<1e-5);
    assert.ok(Math.abs(gap(arm.palmHeel,arm.elbow)-.397)<1e-5);
    return {elbow:arm.elbow[2],hand:arm.palmHeel[2],muzzle:gun.at(.72)[2]};
  };
  for(let i=0;i<=66;i++)sample(i/100);
  const ready=sample(0),caught=sample(.31),braced=sample(.40),lifted=sample(.58);
  assert.ok(ready.muzzle-caught.muzzle>.25);
  assert.ok(braced.elbow-caught.elbow>.055);
  assert.ok(Math.abs(braced.hand-caught.hand)<.045);
  assert.ok(lifted.hand-braced.hand>.15&&lifted.muzzle-braced.muzzle>.21);
  assert.deepEqual(sample(.66),ready);
});

test('replacement suit and scatter meshes follow the field rig in both cameras and share the shot origin',()=>{
  const {k,p,g,fire}=rangeTrial(),base=[3,8,2],yaw=.37;
  const triangle=(id)=>[{p:[[0,0,0],[.07,0,0],[0,.07,0]],color:[112,96,82],id}];
  const render=(first=false,player=true)=>{
    const faces=[];rig.model(faces,base,g,k,first,yaw,player);return faces;
  };
  const defaultCount=render().length,localMuzzle=[.79,.03,.05];
  const pack={character:{chest:triangle('chest'),forearmLeft:triangle('forearm'),handLeft:triangle('hand')},
    scatter:{faces:triangle('receiver'),carriage:triangle('slide'),pad:triangle('pad'),muzzle:localMuzzle}};
  const revision=rig.assetRevision;
  try{
    rig.registerAssets(pack);
    assert.equal(rig.assetRevision,revision+1);
    assert.throws(()=>rig.registerAssets({scatter:{faces:[]}}));
    assert.equal(rig.assetRevision,revision+1);
    const third=render(),first=render(true),ids=first.map(f=>f.id);
    assert.ok(!ids.includes('chest')&&third.some(f=>f.id==='chest'));
    for(const id of ['forearm','hand','receiver','slide','pad']){
      assert.deepEqual(first.find(f=>f.id===id).p,third.find(f=>f.id===id).p);
    }
    const retainedSuit=render(false,false);
    assert.ok(!retainedSuit.some(f=>f.id==='forearm'));
    const target=k.targets[1];fire(target);
    const {origin,yaw:heading,pitch}=k.fx;
    const nozzle=rig.mount(g,{ranged:k.ranged,tool:1,fx:{tool:1,life:.24,pitch}}).at(...localMuzzle);
    const expected=[p.x+nozzle[0]*Math.cos(heading)-nozzle[1]*Math.sin(heading),
      p.y+nozzle[0]*Math.sin(heading)+nozzle[1]*Math.cos(heading),planet.height(p.x,p.y)+g.jump+nozzle[2]];
    assert.ok(Math.hypot(...expected.map((v,i)=>v-origin[i]))<1e-8);
    k.fx.life-=.09;
    const recoiling=render();
    assert.notDeepEqual(recoiling.find(f=>f.id==='slide').p,recoiling.find(f=>f.id==='receiver').p);
    assert.notDeepEqual(recoiling.find(f=>f.id==='forearm').p,third.find(f=>f.id==='forearm').p);
    assert.deepEqual(rig.muzzle(g,k),rig.mount(g,k).at(...localMuzzle));
  }finally{rig.registerAssets()}
  k.fx=null;
  assert.equal(render().length,defaultCount);
});

test('equipment packs select each active variant in both cameras and share action sockets',()=>{
  const {k,g,p,fire}=rangeTrial();
  const variants=[
    ['baton',{tool:0}],['coilBaton',{tool:0,coil:true}],
    ['pulse',{tool:1}],['heavyPulse',{tool:1,hasHeavy:true,heavySelected:true}],
    ...['scatter','lance','hush'].map(ranged=>[ranged,{tool:1,ranged}]),
    ['drill',{tool:2}],['collectorWater',{tool:3,module:'water'}],['collectorGas',{tool:3,module:'gas'}]
  ];
  const point=[.83,.035,.025];
  const mesh=id=>[{id,p:[[0,0,0],[.09,0,0],[0,0,.04]],color:[205,137,70]}];
  const equipment=Object.fromEntries(variants.map(([id])=>[id,{faces:mesh(id),tip:point,muzzle:point,nozzle:point}]));
  const render=first=>{const faces=[];rig.model(faces,[0,0,0],g,k,first,0);return faces};
  try{
    rig.registerAssets({equipment});
    for(const [id,state] of variants){
      Object.assign(k,{coil:false,hasHeavy:false,heavySelected:false,ranged:'pulse',fx:null,cooldown:0},state);
      for(const first of [true,false])assert.deepEqual(Array.from(render(first).filter(f=>f.id),f=>f.id),[id]);
      if(k.tool===2)continue;
      const socket=rig.mount(g,k).at(...point);
      if(k.tool===0)assert.deepEqual(rig.batonTip(g,k),socket);
      if(k.tool===3)assert.deepEqual(rig.collectorNozzle(g,k),socket);
      if(k.tool===1){
        assert.deepEqual(rig.muzzle(g,k),socket);
        fire(k.targets[1]);
        const {yaw,pitch,origin}=k.fx;
        const [x,y,z]=rig.mount(g,{...k,fx:{tool:1,life:.24,pitch}}).at(...point);
        const expected=[p.x+x*Math.cos(yaw)-y*Math.sin(yaw),p.y+x*Math.sin(yaw)+y*Math.cos(yaw),planet.height(p.x,p.y)+z];
        assert.ok(Math.hypot(...origin.map((v,i)=>v-expected[i]))<1e-7,id);
      }
    }
    rig.registerAssets({equipment:{collector:{faces:mesh('shared')},collectorGas:equipment.collectorGas}});
    for(const [module,id] of [['water','shared'],['gas','collectorGas']]){
      k.module=module;assert.ok(render(false).some(f=>f.id===id));
    }
    k.tool=0;assert.ok(render(false).every(f=>!f.id));
    assert.throws(()=>rig.registerAssets({equipment:{drill:{faces:mesh('shell'),bit:[]}}}));
    k.tool=3;assert.ok(render(false).some(f=>f.id==='collectorGas'));
  }finally{rig.registerAssets()}
});

test('an imported rotating drill bit extends to the surveyed ore contact',()=>{
  const p={x:80,y:64},g=planet.start(),k=gear.start(p,p),vein=k.targets[0];
  const bit={id:'bit',color:[77,82,90],p:[[.76,0,0],[.64,.05,0],[.64,0,.05]]};
  try{
    rig.registerAssets({equipment:{drill:{faces:[{...bit,id:'case'}],bit:[bit]}}});
    gear.use(k,p,g,home,()=>{},()=>{},vein);
    for(const dt of [.09,.035,.04]){
      gear.advance(k,p,g,home,dt,1,()=>{},()=>{});
      const faces=[];rig.model(faces,[0,0,0],g,k,true,0);
      const [tip,flute]=faces.find(f=>f.id==='bit').p;
      assert.ok(Math.hypot(...tip.map((v,i)=>v-k.fx.socketTarget[i]))<1e-6);
      const pose=rig.mount(g,k),angle=k.fx.runTime*39;
      const expected=pose.at(pose.drillLength-.12,.05*Math.cos(angle),.05*Math.sin(angle));
      assert.ok(Math.hypot(...flute.map((v,i)=>v-expected[i]))<1e-6);
    }
  }finally{rig.registerAssets()}
});

test('the distant drone is beyond standard range and within precision range',()=>{
  const {k,fire,frames}=rangeTrial(),far=k.targets[5];
  gear.selectRanged(k,'pulse');fire(far);assert.equal(far.hp,5);
  assert.equal(gear.selectRanged(k,'lance'),false);
  k.cooldown=0;gear.selectRanged(k,'lance');fire(far);frames(4);assert.equal(far.hp,5);frames(22);
  assert.equal(far.hp,0);assert.equal(k.ammo,56);
});

test('the phase needle disables a patrolling drone quietly and deals less damage after alert',()=>{
  const {k,fire,frames}=rangeTrial();
  gear.selectRanged(k,'hush');fire(k.targets[3]);frames(2);assert.equal(k.targets[3].hp,5);frames(23);
  assert.equal(k.targets[3].hp,0);assert.equal(k.targets[4].alert,false);
  k.cooldown=0;k.targets[4].alert=true;fire(k.targets[4]);frames(24);
  assert.equal(k.targets[4].hp,3);assert.equal(k.ammo,56);
});

test('a launched volley survives changing tools and resolves contact only once',()=>{
  const {k,fire,frames}=rangeTrial();
  fire(k.targets[1]);gear.select(k,0);
  frames(24);assert.equal(k.targets[1].hp,2);
  frames(48);assert.equal(k.targets[1].hp,2);assert.equal(k.shots.length,0);
});

test('the surveyor can cross the old walking perimeter and come back', () => {
  const p = { x: 80, y: 64 }, g = planet.start();
  g.yaw = 0;
  for (let i = 0; i < 1200; i++) planet.walk(g, p, 1/60, 1, 0, true, home);
  assert.ok(p.x > 175);
  for (let i = 0; i < 1200; i++) planet.walk(g, p, 1/60, -1, 0, true, home);
  assert.ok(p.x < 90 && p.y === 64);
});

test('a landed baton briefly holds the weapon pose while the drone reacts; a miss swings through',()=>{
  const p={x:180,y:64},g=planet.start();
  for(const near of [true,false]){
    const kit=gear.start(p,p),drone=kit.targets.find(t=>t.kind==='drone');
    Object.assign(drone,{x:p.x+(near?1.4:5),y:p.y,alert:true,wait:1});
    kit.targets=[drone];gear.use(kit,p,g,home,()=>{},()=>{});
    let held=0;
    for(let i=0;i<60&&kit.fx;i++){
      const life=kit.fx.life,age=drone.reaction?.age;
      gear.advance(kit,p,g,home,1/60,i/60,()=>{},()=>{});
      if(kit.fx?.life===life){held++;assert.ok(drone.reaction.age>age)}
    }
    assert.equal(drone.hp,near?3:5);
    assert.equal(held>0,near);
  }
});

for (const fps of [20, 60, 120]) {
  test('focused pulse displaces and interrupts a surviving drone at '+fps+' fps',()=>{
    const p={x:180,y:64},g=planet.start(),k=gear.start(p,p);
    const target=k.targets.find(t=>t.kind==='drone');
    Object.assign(target,{x:186,y:64,hp:8,max:8,charge:.06,alert:true});
    gear.salvageLauncher(k);gear.use(k,p,g,home,()=>{},()=>{},target);
    assert.equal(target.charge,0);assert.equal(target.hp,3);
    for(let i=0;i<fps*.4;i++)gear.advance(k,p,g,home,1/fps,i/fps,()=>{},()=>{});
    assert.ok(target.x>188.4&&target.x<=188.46);assert.equal(target.y,64);
    for(let i=0;i<fps;i++)gear.advance(k,p,g,home,1/fps,1+i/fps,()=>{},()=>{});
    assert.ok(target.x<188);assert.equal(target.reaction,null);
  });
  test('baton resolves one forward contact during the stroke at ' + fps + ' fps', () => {
    const p = { x: 180, y: 64 }, g = planet.start(), kit = gear.start(p, p);
    const drone = kit.targets.find(t => t.kind === 'drone');
    Object.assign(drone, { x: 181.2, y: 64, alert: true, wait: 2 });
    const rear = { ...drone, x: 178.8 };
    kit.targets = [rear, drone];
    const sounds = [], sound = kind => sounds.push(kind);
    g.yaw = 0;
    gear.use(kit, p, g, home, sound, () => {});
    for (let i = 0; i < fps; i++) {
      if (i/fps < .2) assert.equal(drone.hp, 5);
      gear.advance(kit, p, g, home, 1/fps, i/fps, sound, () => {});
    }
    assert.equal(drone.hp, 3);
    assert.equal(rear.hp, 5);
    assert.deepEqual(sounds, ['swing','hit']);
    assert.equal(kit.fx, null);
  });
}

test('bank swings preserve the wrist line, grip anchors and arm lengths from guard through recovery',()=>{
 const g=planet.start();g.gasBattle={swarm:{},time:2};
 const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
 for(const variant of ['baton','coil','moon','gravity']){
  const k={tool:0,coil:variant==='coil',meleeId:['moon','gravity'].includes(variant)?variant:null};
  const idle=rig.mount(g,k).at(.85);
  for(let i=0;i<=120;i++){
   const t=i/120;
   k.fx={tool:0,variant,life:1-t,duration:1};
   const {arm,support,at}=rig.mount(g,k);
   if(i===0||i===120)assert.ok(dist(at(.85),idle)<1e-6);
   assert.equal(!!support,variant==='gravity');
   for(const [hand,sign] of [[arm,1],[support,-1]]){
    if(!hand)continue;
    assert.ok(Math.abs(dist(hand.elbow,hand.shoulder)-.295)<1e-6);
    assert.ok(Math.abs(dist(hand.wrist,hand.elbow)-.255)<1e-6);
    assert.ok(dist(hand.frame(0,-.036,0),at(support?-.103*sign:0))<1e-6);
    assert.ok(Math.abs(dist(hand.palmHeel,hand.elbow)-dist(hand.wrist,hand.elbow)-dist(hand.palmHeel,hand.wrist))<1e-6);
   }
  }
 }
});
test('the return cut reverses shoulder rotation and the hammer loads both arms above the head',()=>{
 const g=planet.start();g.gasBattle={swarm:{},time:0};
 const kit=(variant,t)=>({tool:0,fx:{tool:0,variant,life:1-t,duration:1}});
 assert.ok(rig.bodyPose(g,kit('moon',.39)).shoulders<0);
 assert.ok(rig.bodyPose(g,kit('moon',.72)).shoulders>0);
 assert.ok(rig.mount(g,kit('gravity',.38)).at(.97)[2]>2.45);
 assert.ok(rig.mount(g,kit('gravity',.57)).at(1.21,0,-.399)[2]<.1);
});

test('practice foot pivots, glove roll and elbow clearance remain continuous through the return',()=>{
 const g=planet.start();g.gasBattle={swarm:{},time:1,p:{x:28,y:12.5}};g.facing=Math.PI;
 const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
 for(const variant of ['baton','coil','moon','gravity']){
  let toe,side;
  for(let i=0;i<=240;i++){
   const k={tool:0,fx:{variant,tool:0,life:1-i/240,duration:1}};
   const pose=rig.bodyPose(g,k),{arm,free}=rig.mount(g,k,pose);
   const pivot=rig.footPose(g,pose,1).point([.19,0,-.116]);
   toe??=pivot;
   assert.ok(dist(toe,pivot)<1e-6,variant+' rear toe slid');
   if(side)assert.ok(dist(side,arm.side)<.16,variant+' wrist flipped');
   side=arm.side;
   assert.ok(dist(arm.elbow,pose.upper([.035,0,1.16]))>.31,variant+' elbow inside torso');
   if(free){
    assert.ok(Math.abs(dist(free.shoulder,free.elbow)-.295)<1e-6);
    assert.ok(Math.abs(dist(free.wrist,free.elbow)-.255)<1e-6);
   }
  }
 }
});
test('the guard breathes without sliding, and contact settles back to the missed pose',()=>{
 const g=planet.start(),k={tool:0};g.gasBattle={swarm:{},time:0,p:{x:28,y:12.5}};
 const boots=rig.bootShadows(g,k),palm=rig.mount(g,k).free.wrist;
 g.gasBattle.time=.55;
 assert.deepEqual(rig.bootShadows(g,k),boots);
 assert.notDeepEqual(rig.mount(g,k).free.wrist,palm);
 k.fx={variant:'baton',tool:0,life:.45,duration:1};
 const miss=rig.mount(g,k).grip;
 k.fx.touchTime=.51;
 assert.ok(rig.mount(g,k).grip[0]<miss[0]);
 g.gasBattle.time=.8;
 assert.deepEqual(rig.mount(g,k).grip,miss);
});

test('all four captured takes blend out at guard and change the torso between contacts',()=>{
 const g=planet.start();g.gasBattle={swarm:{},time:1};
 for(const variant of ['baton','coil','moon','gravity']){
  const pose=(t,classic)=>rig.bodyPose(g,{tool:0,fx:{tool:0,variant,duration:1,life:1-t,classic}});
  const marker=p=>p.upper([.02,.26,1.44]);
  for(const t of [0,1])assert.deepEqual(marker(pose(t,true)),marker(pose(t,false)));
  let deviation=0;
  for(let i=1;i<80;i++){
   const old=pose(i/80,true),current=pose(i/80,false);
   assert.ok(current.take&&!old.take);
   assert.equal(current.t,old.t);
   const distance=Math.hypot(...marker(current).map((n,j)=>n-marker(old)[j]));
   assert.ok(Number.isFinite(distance));
   deviation=Math.max(deviation,distance);
  }
  assert.ok(deviation>.08,variant);
 }
});

test('the fitted suit blends bind vertices across the waist, elbow and knee',()=>{
 for(const mesh of Object.values(suit.meshes)){
  assert.ok(mesh.vertices.some(v=>v.w>0&&v.w<1));
  assert.ok(mesh.vertices.every(v=>v.w>=0&&v.w<=1));
 }
 const joint=[0,0,-.295],faces=[];
 const bones=suit.limb(faces,p=>p,'arm',[0,0,0],joint,[.255,0,-.295]);
 const mesh=suit.meshes.arm;
 const i=mesh.vertices.findIndex(v=>v.w>.4&&v.w<.6);
 const {a,b,w}=mesh.vertices[i],upper=bones.upper(a),lower=bones.lower(b);
 const f=mesh.faces.findIndex(f=>f.indices.includes(i));
 const p=faces[f].p[mesh.faces[f].indices.indexOf(i)];
 assert.ok(Math.hypot(...upper.map((v,j)=>v-lower[j]))>.04);
 for(let j=0;j<3;j++)assert.ok(Math.abs(p[j]-upper[j]*(1-w)-lower[j]*w)<1e-6);
 assert.ok(faces.every(f=>f.normals.flat().every(Number.isFinite)));
});

test('each dedicated track has a distinct guard, returns to guard and keeps its original clock',()=>{
 const g=planet.start();g.gasBattle={swarm:{},time:.35};
 const guards=new Set();
 for(const variant of ['baton','coil','moon','gravity']){
  const at=(t,previous=false)=>rig.bodyPose(g,{tool:0,fx:{tool:0,variant,life:1-t,duration:1,previous}});
  const guard=actions.sample(variant,0);
  guards.add(guard.grip.join(','));
  const end=actions.sample(variant,1);
  assert.deepEqual(end.grip.map(x=>x.toFixed(5)),guard.grip.map(x=>x.toFixed(5)));
  const sample=at(.43),old=at(.43,true);
  assert.ok(sample.track&&!old.track&&old.take);
  assert.equal(sample.t,old.t);
  assert.notDeepEqual(sample.upper([0,.2,1.4]),old.upper([0,.2,1.4]));
  assert.deepEqual(at(0).hip([0,0,.94]),at(1).hip([0,0,.94]));
 }
 assert.equal(guards.size,4);
});

test('market disembarkation and a reload preserve boss damage until ship service',()=>{
  const field={ammo:6},battle={shield:12,health:73,durability:75,ammo:52};
  gear.serviceSuit(field);
  Object.assign(field,gear.suitCondition(battle));
  const saved=JSON.parse(JSON.stringify(gear.suitCondition(field)));
  assert.deepEqual(saved,{shield:12,health:73,durability:75});
  assert.equal(field.ammo,6);
  gear.serviceSuit(field);
  Object.assign(field,saved);
  gear.damageSuit(field,18);
  assert.equal(field.shield,0);
  assert.equal(field.durability,69);
  gear.serviceSuit(field);
  assert.equal(field.durability,100);
  assert.equal(field.health,100);
  assert.equal(field.shield,100);
});
