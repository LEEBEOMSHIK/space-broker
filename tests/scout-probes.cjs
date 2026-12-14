const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {runInNewContext}=require('node:vm');
const probes=runInNewContext(readFileSync(join(__dirname,'..','scout-probes.js'),'utf8')+'\nScoutProbes');

test('camera feeds follow the active patrol target and start at each hull lens',()=>{
  for(const type of probes.types){
    const target={x:100,y:200,z:20,r:35,type:type.target},belt={rocks:[target]};
    const pose=probes.locate(type,belt,2),later=probes.locate(type,belt,7);
    assert.notEqual(pose.x,later.x);
    const cam=probes.camera(pose);
    if(type.id==='C'){assert.equal(cam,null);continue}
    assert.ok(Math.abs(Math.hypot(cam.x-pose.x,cam.y-pose.y,cam.z-pose.z)-Math.hypot(...type.lens))<1e-9);
    assert.ok(Math.abs(Math.atan2(target.y-pose.y,target.x-pose.x)-cam.a)<1e-9);
    target.x+=75;
    assert.ok(Math.abs(probes.camera(probes.locate(type,belt,2)).x-cam.x-75)<1e-9);
    belt.rocks.length=0;
    assert.equal(probes.locate(type,belt,2),null);
  }
});
