const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');

const scripts = ['world-assets.js','lander.js', 'planet.js'].map(file => readFileSync(join(__dirname, '..', file), 'utf8'));
const { lander, planet } = runInNewContext(scripts.join('\n') + '\n;({lander:Lander,planet:PlanetSurface})', {
  Image: class {}, SceneGraphics: null
});

test('a cloud landmark keeps its screen position through the 2D flight-frame handoff', () => {
  const source=['navigation.js','topdown-entry.js'].map(file=>readFileSync(join(__dirname,'..',file),'utf8')).join('\n');
  const project=runInNewContext(source+'\n;TopDownEntry.projection',{Image:class {}});
  const landmark={x:-92000,y:38000};
  for(const [w,h] of [[1024,600],[660,760]]){
    // Same cloud, rendered from the orbit target and then the local landing sector.
    const before=project(w,h,320,0,100000,{x:12,y:12},32,0);
    const after=project(w,h,320,0,100000,{x:8,y:12},32,0);
    const position=f=>[(landmark.x-f.eye.x)*f.zoom,(landmark.y-f.eye.y)*f.zoom];
    const [x,y]=position(before),[nextX,nextY]=position(after);
    assert.equal(before.r,after.r);
    assert.ok(Math.hypot(nextX-x,nextY-y)<.1);
    const nextTick=project(w,h,319.8,0,99500,{x:8,y:12},32,0);
    assert.ok(nextTick.zoom>after.zoom && nextTick.zoom/after.zoom<1.01);
  }
});

function ship(fps) {
  const motion = planet.start(), position = { x: 0, y: 0 };
  lander.plant(motion, position, planet.height);
  function fly(seconds, { pitch = 0, turn = 0, lift = 0, engine = false, brake = false, fine = false } = {}, until) {
    for (let frame = 0; frame < seconds * fps; frame++) {
      planet.descend(motion, position, 1 / fps, pitch, turn, lift, fine, engine, brake);
      if (until?.()) return true;
    }
    return false;
  }
  return { motion, position, fly };
}

for (const fps of [20, 60, 120]) {
  test(`powered pitch-over and shallow orbital insertion at ${fps} fps`, () => {
    const { motion, fly } = ship(fps);
    fly(90, { lift: 1 });
    assert.ok(lander.altitude(motion.alt) < 400);
    assert.ok(lander.horizontalSpeed(motion) < 1);
    fly(.95, { pitch: -1 });
    assert.ok(fly(65, { engine: true }, () => lander.altitude(motion.alt) >= 100000));
    assert.equal(lander.canOrbit(motion), false);
    fly(.57, { pitch: 1, engine: true });
    assert.ok(fly(40, { engine: true }, () => lander.canOrbit(motion) && motion.landingSpeed >= 0));
  });
}

test('orbital nose and wing axes survive conversion to the local horizon', () => {
  for (const normal of [[-1,0,0],[0,0,1],[.36,.48,.8]]) {
    const basis=lander.tangentFrame(...normal);
    for (const [pitch,bank,heading] of [[0,0,0],[-.74,.27,1.3],[.62,-.8,-1.7]]) {
      const local=axis=>{
        const v=lander.rotate(axis,pitch,bank,heading);
        return basis.map(row=>row.reduce((sum,n,i)=>sum+n*v[i],0));
      };
      const pose=lander.attitude(local([1,0,0]),local([0,1,0]));
      for(const axis of [[1,0,0],[0,1,0],[0,0,1]]){
        const actual=lander.rotate(axis,pose.pitch,pose.bank,pose.heading);
        assert.ok(Math.hypot(...actual.map((n,i)=>n-local(axis)[i]))<1e-7);
      }
    }
  }
});

test('a steep entry persists without input and responds progressively to pitch or braking', () => {
  function run(elevator,brake){
    const g=planet.start(),p={x:0,y:0};
    Object.assign(g,{alt:lander.stationTop,worldZ:lander.stationTop-1.55,pitch:-1.55,trim:-1.55,
      entryAttitude:true,entryBank:0,landingSpeed:-66,lift:0});
    for(let i=0;i<90;i++)planet.descend(g,p,1/60,elevator,0,0,false,false,brake);
    return g;
  }
  const coast=run(0,false),pullUp=run(-1,false),brake=run(0,true);
  assert.equal(coast.pitch,-1.55);
  assert.ok(coast.landingSpeed<-50);
  assert.ok(brake.pitch>coast.pitch+.2&&brake.pitch<-1.0);
  assert.ok(pullUp.pitch>brake.pitch);
});

test('entry glow needs both atmosphere and airspeed', () => {
  assert.equal(lander.entryGlow(100000,5000),0);
  assert.equal(lander.entryGlow(300,70),0);
  const thin=lander.entryGlow(85000,1400);
  assert.ok(thin>0 && thin<lander.entryGlow(60000,1400));
  assert.ok(thin<lander.entryGlow(85000,2500));
});

test('pitch changes an unpowered descent path', () => {
  function glide(angle) {
    const { motion, fly } = ship(60);
    Object.assign(motion, { contact: false, alt: 280, worldZ: 280, vx: 25, landingSpeed: -4, pitch: angle, trim: angle });
    fly(.8);
    return lander.pathAngle(motion);
  }
  assert.ok(glide(.28) > glide(-.28) + .08);
});

test('a faster final approach starts extending the legs at greater clearance', () => {
  function gearAtSpeed(verticalSpeed) {
    const g=planet.start(),p={x:0,y:0};
    Object.assign(g,{alt:18,worldZ:18,landingSpeed:verticalSpeed,gear:0,gearTarget:0});
    planet.descend(g,p,1/60,0,0,0);
    return g.gear;
  }
  assert.ok(gearAtSpeed(-8)>0);
  assert.equal(gearAtSpeed(-1),0);
});

test('occasional 100 ms display frames preserve a soft four-pad landing', () => {
  function descendWith(delayedFrames) {
    const g=planet.start(),p={x:0,y:0};
    Object.assign(g,{alt:12,worldZ:12,landingSpeed:-1.2});
    let frame=0;
    while(g.settled<.6&&frame<3000){
      const dt=delayedFrames&&frame%18===0?.1:1/60;
      planet.descend(g,p,dt,0,0,-1,true,false,true);
      frame++;
    }
    assert.equal(g.feet,4);
    assert.equal(g.damage,0);
    assert.ok(g.settled>=.6);
    return g.worldZ;
  }
  assert.ok(Math.abs(descendWith(false)-descendWith(true))<.015);
});

test('steering and braking place the ship at two separate safe sites', () => {
  for (const turn of [-1, 1]) {
    const { motion, position, fly } = ship(60);
    assert.equal(motion.target,null);
    if(turn===1)motion.target={x:-35,y:30};
    fly(2.5, { lift: 1 });
    fly(1.45, { turn });
    fly(1.4, { engine: true });
    fly(4, { brake: true });
    fly(45, { lift: -1, fine: true, brake: true });
    assert.equal(motion.feet, 4);
    assert.equal(motion.damage, 0);
    assert.ok(Math.hypot(position.x, position.y - turn * 8) < 2);
  }
});
