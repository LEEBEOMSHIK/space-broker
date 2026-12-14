const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const files=['world-assets','field-environment','surveyor','field-kit','planet','crawler'];
const crawler=vm.runInNewContext(files.map(name=>fs.readFileSync(path.join(__dirname,'..',name+'.js'),'utf8')).join('\n')+'\nSloCrawler',{Image:class {},SceneGraphics:null});
const drive={drive:1,turn:0,brake:false},brake={drive:0,turn:0,brake:true};
function move(v,input,until){for(let n=0;n<12000&&!until(v);n++)crawler.step(v,input,1/120);assert.ok(until(v))}
test('Slo workshop upgrade, physical loading, return and single delivery',()=>{
 const v=crawler.start();assert.equal(crawler.available(v),'upgrade');assert.ok(crawler.interact(v));
 move(v,drive,v=>v.x>22);move(v,brake,v=>!v.speed);
 assert.equal(crawler.available(v),'load');assert.ok(crawler.interact(v));assert.equal(crawler.interact(v),false);
 move(v,drive,v=>!v.transfer);assert.equal(v.load,'aboard');
 move(v,{...drive,drive:-1},v=>v.x< -15);move(v,brake,v=>!v.speed);
 assert.equal(crawler.available(v),'deliver');crawler.interact(v);move(v,drive,v=>!v.transfer);
 assert.equal(v.load,'delivered');assert.equal(crawler.available(v),'');
});
test('under identical input the rear follows the front axle over the shelf and freight increases stopping distance',()=>{
 const stopping=[];
 for(const heavy of [false,true]){
  const v=crawler.start();if(heavy){v.rack=true;v.load='aboard'}
  let frontPeak=-Infinity,rearPeak=-Infinity,frontX,rearX;
  for(let n=0;n<3000&&v.x<8;n++){
   if(v.x>-4&&v.x<5){
    if(v.front.trackPitch>frontPeak){frontPeak=v.front.trackPitch;frontX=v.x}
    if(v.rear.trackPitch>rearPeak){rearPeak=v.rear.trackPitch;rearX=v.x}
   }
   crawler.step(v,drive,1/120);
  }
  assert.ok(v.x>=8);assert.ok(rearX-frontX>2);assert.equal(v.speed,heavy?3:3.6);
  v.speed=3; // Compare the brakes at the same road speed and location.
  move(v,brake,v=>!v.speed);stopping.push(v.lastStop);
 }
 assert.ok(stopping[1]>stopping[0]*1.2);
 console.log('10.8 km/h braking distance (basic / loaded):',stopping.map(n=>n.toFixed(2)).join(' / '),'m');
});
test('laden drivetrain picks up more slowly and the hydraulic joint ramps in',()=>{
 const light=crawler.start(),heavy=crawler.start();heavy.rack=true;heavy.load='aboard';
 for(const v of [light,heavy])for(let i=0;i<120;i++)crawler.step(v,drive,1/120);
 assert.ok(light.speed<1&&heavy.speed<light.speed);
 crawler.step(light,{...drive,turn:1},1/120);
 assert.ok(light.bend>0&&light.bend<.0002);
});
