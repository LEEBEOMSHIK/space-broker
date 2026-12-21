const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const air=vm.runInNewContext(fs.readFileSync(require.resolve('../field-atmosphere.js'),'utf8')+';FieldAtmosphere');
test('the lens centres converge continuously without moving damage anchors',()=>{
  const p={x:4,y:2},z={x:14,y:6},u={p,start:0,until:2};
  assert.equal(air.binary(u,.2).z,undefined);
  u.z=z;u.until=5;
  const opening=air.binary(u,1),late=air.binary(u,4.6),last=air.binary(u,5);
  assert.equal(opening.second,0);
  assert.ok(late.a.x>4&&late.z.x<14&&late.a.x<late.z.x);
  assert.equal(late.a.x+late.z.x,18);
  assert.deepEqual({...last.a},{x:9,y:4});
  assert.deepEqual({...last.a},{...last.z});
  assert.deepEqual([p.x,p.y,z.x,z.y],[4,2,14,6]);
});
test('volume noise wraps continuously between adjacent height slices',()=>{
  const pixels=air.noiseData();
  assert.equal(pixels.length,256*256*4);
  for(const x of [0,47,219,255])for(const y of [0,19,239,255]){
    assert.equal(pixels[4*(y*256+x)+1],pixels[4*(((y+17)%256)*256+(x+37)%256)]);
  }
});
