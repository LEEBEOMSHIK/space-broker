const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');

const source = ['field-environment.js', 'surveyor.js', 'field-kit.js', 'planet.js'].map(name =>
  readFileSync(join(__dirname, '..', name), 'utf8')).join('\n');
const { planet, gear,rig,env } = runInNewContext(source + '\n;({planet:PlanetSurface,gear:FieldKit,rig:Surveyor,env:FieldEnvironment})',
  { Image: class {}, SceneGraphics: null });
const home = { x: 0, y: 0 };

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
  gather();assert.equal(k.liquidId,null);assert.match(k.block,/극저온/);
  k.mods.cryo=true;gather();assert.equal(k.liquidId,'liquidNitrogen');
  Object.assign(p,gear.vent);gather();assert.equal(k.gasId,'nitrogen');
  env.unload(k);assert.equal(k.liquidLitres+k.gasFill,0);
  assert.equal(env.process(k.stores,env.processes[2]),false);
  assert.ok(env.process(k.stores,env.processes[0]));assert.ok(env.process(k.stores,env.processes[1]));
  assert.ok(env.process(k.stores,env.processes[2]));assert.equal(k.stores.spectra,1);
  assert.equal(env.process(k.stores,env.processes[2]),false);
});

test('ambient gas fills slower than vent gas and cannot contaminate an occupied tank',()=>{
  const p={x:75,y:-40},k=gear.start(p,p);gear.select(k,3);
  gear.collect(k,p,0,true,null,.1);assert.equal(k.gasId,'air');const slow=k.flow,amount=k.gasFill;
  Object.assign(p,gear.vent);gear.collect(k,p,0,true,null,.1);assert.equal(k.gasFill,amount);assert.ok(k.block);
  env.unload(k);gear.collect(k,p,0,true,null,.1);assert.equal(k.gasId,'carbon');assert.ok(k.flow>slow);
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
  gear.hitSuit(suit,18);
  assert.equal(suit.health,87);
  gear.advanceSuit(suit,2,false);
  assert.ok(suit.pressure<30);
  suit.air=1;
  gear.advanceSuit(suit,2,false);
  assert.equal(suit.air,0);
  assert.ok(suit.health<87);
  gear.serviceSuit(suit);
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
