const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');

const source = ['ship-modules.js','debris.js'].map(file=>readFileSync(join(__dirname,'..',file),'utf8')).join('\n');
function field(seed) {
  const math = Object.create(Math);
  math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  return runInNewContext(source + '\nnew DebrisField()', { Math: math });
}

test('each belt has variable density, altitude spread and separation at spawn', () => {
  const counts = new Set();
  for (let seed = 1; seed <= 32; seed++) {
    const belt = field(seed);
    for (const start of [1380, 4600]) {
      const rocks = belt.rocks.filter(rock => rock.x >= start - 55 && rock.x <= start + 1180);
      counts.add(rocks.length);
      const heights = rocks.map(rock => rock.z);
      assert.ok(Math.max(...heights) - Math.min(...heights) > 100);
      for (const [i, rock] of rocks.entries()) {
        for (const other of rocks.slice(i + 1)) {
          assert.ok(Math.hypot(rock.x - other.x, rock.y - other.y, rock.z - other.z) >= rock.r + other.r + 15);
        }
      }
    }
  }
  assert.ok(counts.size > 1);
});

test('shooting a high piece of debris breaks it and releases salvage at its altitude', () => {
  const belt = field(71);
  belt.laserInstalled=true;
  belt.rocks.length = 0;
  const rock = belt.addRock(150, 0, 20, 3, 95);
  const ship = { x: 0, y: 0, z: 0, a: 0, pitch: 0 };
  assert.equal(belt.aim(ship).target, null);
  ship.z = rock.z;
  rock.hp = 1;
  belt.fire(ship, () => {});
  for (const pieces of [belt.sparks, belt.chunks, belt.fragments]) {
    assert.ok(pieces.length > 0);
    assert.ok(pieces.every(piece => piece.z === rock.z));
  }
});

test('salvage variants stay attached to the same wreck as it drifts and breaks', () => {
  const variant = runInNewContext(source+'\nwreckVariant');
  const b=field(37);
  for(const [type,count] of [[3,4],[4,7]]){
    const variants=new Set();
    for(let i=0;i<48;i++){
      const rock=b.addRock(i*53,12,24,type);
      const id=variant(rock);
      variants.add(id);
      rock.x+=300;rock.y-=120;rock.angle+=2;
      assert.equal(variant(JSON.parse(JSON.stringify(rock))),id);
      b.damageRock(rock,10,1,0,()=>{});
      assert.ok(b.chunks.slice(-3).every(o=>o.texture===rock.texture&&o.variant===id));
    }
    assert.equal(variants.size,count);
  }
});

test('the starter fires one travelling pellet per press and the laser upgrade enables sustained stronger hits',()=>{
  const b=field(18),ship={x:0,y:0,z:0,a:0,pitch:0,vx:0,vy:0,vz:0,hull:100};
  b.rocks.length=0;
  const rock=b.addRock(215,0,35,0);rock.drifting=true;
  const events=[],sound=name=>events.push(name);
  b.fire(ship,sound);assert.equal(b.pellets.length,1);assert.equal(b.beam,null);
  b.update(.10,ship,true,sound);assert.equal(rock.hp,3);
  for(let i=0;i<12;i++)b.update(.05,ship,true,sound);
  assert.equal(rock.hp,2);assert.equal(events.filter(e=>e==='pop').length,1);
  rock.x=400;assert.equal(b.aim(ship).target,null);
  b.laserInstalled=true;assert.equal(b.aim(ship).target,rock);
  b.fire(ship,sound);assert.ok(b.beam.hit);assert.ok(!b.rocks.includes(rock));
  for(let i=0;i<8;i++)b.update(.05,ship,true,sound);
  assert.ok(events.filter(e=>e==='pulse').length>=2);
});

test('bank and heading rotate the physical launch port and sight line together',()=>{
  const b=field(11),ship={x:82,y:23,z:41,a:Math.PI/2,pitch:0,bank:Math.PI/2};
  b.rocks.length=0;
  b.fire(ship,()=>{});
  const shot=b.pellets[0];
  assert.ok(Math.hypot(shot.x-98.6,shot.y-57,shot.z-48)<1e-8);
  b.cooldown=0;b.laserInstalled=true;
  const aim=b.aim(ship);b.fire(ship,()=>{});
  assert.ok(Math.hypot(aim.origin.x-84.2,aim.origin.y-71.1,aim.origin.z-49)<1e-8);
  assert.deepEqual([b.beam.endX,b.beam.endY,b.beam.endZ],[aim.endX,aim.endY,aim.endZ]);
});

test('an orbital missile travels before impact, splits a large target once and affects nearby debris at its altitude',()=>{
  const b=field(42),ship={x:0,y:0,z:0,a:0,pitch:0,vx:0,vy:0,vz:0,hull:100};
  b.rocks.length=0;
  assert.equal(b.launch(ship,null,()=>{}),false);
  const target=b.addRock(320,0,35,0),adjacent=b.addRock(330,55,18,4),above=b.addRock(330,55,18,4,170);
  for(const r of b.rocks)r.drifting=true;
  const sounds=[],sound=k=>sounds.push(k);
  assert.ok(b.launch(ship,target,sound));assert.equal(b.launch(ship,target,sound),false);
  b.update(.15,ship,false,sound);assert.ok(b.missile.y>18&&b.missile.x<target.x);assert.equal(target.hp,3);
  for(let i=0;i<30;i++)b.update(.05,ship,false,sound);
  assert.ok(b.shock);assert.ok(!b.missile&&!b.rocks.includes(target)&&!b.rocks.includes(adjacent));
  assert.equal(above.hp,above.maxHp);assert.equal(b.rocks.filter(r=>r.type===0).length,3);
  assert.ok(b.fragments.some(f=>f.type===4));assert.equal(sounds.filter(s=>s==='shock').length,1);
});


test('a designated empty area remains fixed even when the ship, a rock and the cursor move',()=>{
  const b=field(3),ship={x:0,y:0,z:0,a:0,pitch:0,vx:0,vy:0,vz:0,hull:100};
  b.rocks.length=0;
  const stone=b.addRock(280,230,24,0),cursor={x:280,y:-45,z:63};
  assert.equal(b.launch(ship,{x:1800,y:0,z:0},()=>{}),false);
  assert.ok(b.launch(ship,cursor,()=>{}));
  cursor.y=300;ship.x=-80;stone.y+=20;
  for(let i=0;i<30&&!b.shock;i++)b.update(.05,ship,false,()=>{});
  assert.ok(b.shock);assert.equal(b.shock.x,280);assert.equal(b.shock.y,-45);assert.equal(b.shock.z,63);
  assert.ok(b.rocks.includes(stone));assert.equal(stone.hp,stone.maxHp);
});

test('the trail bows off the designation line and the launcher reloads 3.5 simulation seconds after firing',()=>{
  const b=field(17),ship={x:0,y:0,z:0,a:0,pitch:0},point={x:410,y:10,z:12};
  b.rocks.length=0;
  assert.ok(b.launch(ship,point,()=>{}));
  const m=b.missile;
  b.advanceMissile(m.duration*.6,()=>{});
  const dx=point.x-m.eject.x,dy=point.y-m.eject.y;
  const offset=Math.abs(dx*(m.y-m.eject.y)-dy*(m.x-m.eject.x))/Math.hypot(dx,dy);
  assert.ok(offset>45);
  b.advanceMissile(3.49-m.age,()=>{});
  assert.equal(b.shock.x,point.x);assert.equal(b.shock.y,point.y);assert.equal(b.shock.z,point.z);
  assert.equal(b.launch(ship,point,()=>{}),false);
  b.advanceMissile(.010001,()=>{});assert.ok(b.launch(ship,point,()=>{}));
});
