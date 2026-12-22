const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=['flight-craft','field-crew','personal-arms','voyage','voyage-loadout'].map(file=>fs.readFileSync(require.resolve('../'+file+'.js'),'utf8')).join('\n');
const {ships,crew,loadout,voyage,arms}=vm.runInNewContext(src+';({ships:FlightCraft,crew:FieldCrew,loadout:VoyageLoadout,voyage:Voyage,arms:PersonalArms})',{
  Origin:{settings:{craft:'H'},t:key=>key},document:{documentElement:{lang:'ko'}}
});
test('inspection covers the physical pixels of the 16:9 viewport up to the 4K limit',()=>{
  for(const [w,h,dpr] of [[705,532,2],[1200,602,1.5],[990,560,1.25],[720,405,1]]){
    const units=loadout.previewSize(w,h,dpr);
    assert.ok(Number.isInteger(units));
    const target=Math.min(w/16,h/9)*dpr;
    assert.ok(units>=target&&units<target+1);
  }
  assert.equal(loadout.previewSize(3800,2600,2),240);
});
test('selection sources are independent transparent originals and native 4K maps',()=>{
  const sizes=file=>{
    const p=fs.readFileSync(require.resolve('../assets/'+file+'.png'));
    return [p.readUInt32BE(16),p.readUInt32BE(20),p[25]];
  };
  assert.equal(ships.ids.length,11);
  for(const id of ships.ids){
    const [w,h,type]=sizes('orbit/portraits/'+id);
    assert.ok(Math.min(w,h)>=1024&&type===6,id);
  }
  for(const map of ['detail','finish']){
    assert.deepEqual(sizes('eva/'+map+'-4k'),[4096,4096,2]);
    assert.deepEqual(sizes('eva/'+map),[2048,2048,2]);
  }
});
test('inspection smooths curved edges, leaves hard panels intact and preserves UV and wear',()=>{
  const v=(x,y,nx,ny)=>[x,y,0,nx,ny,0,.5,.3,.1,-48,x,y,2.5];
  const a=v(1,0,1,0),b=v(.8,.6,.8,.6),c=v(0,1,0,1);
  const flat=[...a,...v(2,1,1,0),...v(2,2,1,0)];
  const result=loadout.refineSuit(new Float32Array([...a,...b,...c,...flat]));
  assert.equal(result.length,15*13);
  assert.ok(result[13]>.9&&result[14]>.3);
  assert.ok(Math.abs(Math.hypot(...result.slice(16,19))-1)<1e-6);
  assert.equal(result[22],-48);
  assert.ok(Math.abs(result[23]-.9)<1e-6&&Math.abs(result[24]-.3)<1e-6);
  assert.equal(result[25],2.5);
  assert.deepEqual([...result.slice(-39)],[...new Float32Array(flat)]);
});
test('preflight changes stay local until confirmation and reject duplicate specializations',()=>{
  const v=voyage.fresh(),d=loadout.draft(v);
  assert.equal(d.craft,'H');
  d.craft='A';d.major='time';
  assert.equal(v.craft,undefined);assert.equal(v.crew,undefined);
  for(const major of crew.ids){
    const pair=loadout.draft({crew:{major,minor:major}});
    assert.equal(pair.major,major);assert.notEqual(pair.minor,major);
    assert.ok(crew.ids.includes(pair.minor));
  }
});
test('signed hull, major and secondary survive save, restore and ground equipment setup',()=>{
  for(const craft of ships.ids)for(const major of crew.ids){
    const minor=major==='gun'?'rush':'gun';
    const v=voyage.restore(JSON.parse(JSON.stringify({...voyage.fresh(),craft,crew:crew.pair(major,minor)})));
    const d=loadout.draft(v),belt={},b={mode:'ready',swarm:{},kit:{}};
    ships.equip(belt,d.craft);
    assert.equal(belt.craft,craft);
    assert.ok(crew.equip(b,v.crew));arms.equip(b);
    assert.equal(b.swarm.crew.major,major);assert.equal(b.swarm.crew.minor,minor);
    assert.equal(arms.slot(b,1),arms.specs[major][1]);
    assert.ok(loadout.summary(v).includes(crew.roster[major].name));
  }
});
