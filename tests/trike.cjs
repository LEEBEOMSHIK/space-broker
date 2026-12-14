const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const files=['world-assets','field-environment','surveyor','field-kit','planet','lander','trike'];
const trike=vm.runInNewContext(files.map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n')+'\nSloTrike',{Image:class{},SceneGraphics:null});
test('driving straight over the riverbank rock loads the left front suspension independently',()=>{
  const v=trike.start();let peak=0,rightAtPeak=0;
  for(let i=0;i<500;i++){
    trike.step(v,1,0,false,1/120);
    const [l,r]=v.wheels;
    if(l.compression>peak){peak=l.compression;rightAtPeak=r.compression}
  }
  assert.ok(v.x>-10);assert.ok(peak>.065);assert.ok(peak-rightAtPeak>.08);
  console.log('left compression peak and simultaneous right deflection (mm)',Math.round(peak*1000),Math.round(rightAtPeak*1000));
  for(let i=0;i<400;i++)trike.step(v,0,0,true,1/120);
  assert.equal(v.speed,0);assert.ok(Math.abs(v.wheels[0].compression)<.025);
});
test('steering changes heading and reversing changes wheel rotation',()=>{
  const v=trike.start();
  for(let i=0;i<130;i++)trike.step(v,1,1,false,1/120);
  assert.ok(v.yaw>.2);assert.ok(v.wheels[0].steer<v.wheels[1].steer);
  for(let i=0;i<220;i++)trike.step(v,-1,0,false,1/120);
  const spin=v.wheels[0].spin;
  trike.step(v,-1,0,false,1/120);assert.ok(v.wheels[0].spin>spin);
});

test('seated rider bends and recovers with both hands on the grips and fixed arm lengths',()=>{
  const v=trike.start();
  const distance=(a,b)=>Math.hypot(...a.map((n,i)=>n-b[i]));
  function bend(){
    const pose=trike.riderPose(v);
    for(const [i,arm] of pose.arms.entries()){
      const wrist=LanderGrip(i?1:-1);
      assert.ok(distance(arm.hand,wrist)<1e-8);
      assert.ok(Math.abs(distance(arm.shoulder,arm.elbow)-.330)<1e-6);
      assert.ok(Math.abs(distance(arm.elbow,arm.hand)-.310)<1e-6);
    }
    function LanderGrip(side){
      const [x,y,z]=[-.117,side*.313,.054],h=y*Math.sin(v.roll)+z*Math.cos(v.roll);
      const u=x*Math.cos(v.pitch)-h*Math.sin(v.pitch),w=y*Math.cos(v.roll)-z*Math.sin(v.roll);
      return [u*Math.cos(v.steer)-w*Math.sin(v.steer),u*Math.sin(v.steer)+w*Math.cos(v.steer),x*Math.sin(v.pitch)+h*Math.cos(v.pitch)].map((n,i)=>n+pose.bars[i]);
    }
    const a=pose.arms[0];
    return distance(a.shoulder,a.hand);
  }
  const initial=bend();
  let shortest=initial;
  for(let i=0;i<380;i++){trike.step(v,1,0,false,1/120);shortest=Math.min(shortest,bend())}
  assert.ok(initial-shortest>.06);
  for(let i=0;i<450;i++)trike.step(v,0,0,true,1/120);
  assert.ok(v.absorb<.02);assert.ok(bend()>shortest+.05);
  for(const direction of [-1,1])for(let i=0;i<130;i++){trike.step(v,0,direction,true,1/120);bend()}
});
