const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const sandbox={};
const scripts=['hull-contact','ship-modules','flight-craft','flagships','hybrid','debris'];
const {C,H,B}=vm.runInNewContext(scripts.map(name=>fs.readFileSync(path.join(__dirname,'..',name+'.js'),'utf8')).join('\n')+
  '\n;({C:HullContact,H:HybridFlight,B:DebrisField})',sandbox);
// Two horizontal hulls, with a clear 30-unit channel running between them.
const data=new Uint8ClampedArray(100*100*4);
for(let y=15;y<85;y++)for(let x=10;x<90;x++){
  data[(y*100+x)*4+3]=y<35||y>=65?255:32;
}
const bars=C.mask({data,width:100,height:100});
const player=()=>({x:0,y:0,z:0,a:0,bank:0,pitch:0,hull:100,vx:0,vy:0,vz:0});
const body=(p,span=100)=>C.shape(bars,span,null,0,p);
const mute=()=>{};
function ram(design,speed,{hz=30,boost=false,depth=0,spatial=false,y=0,craft='C'}={}){
  const b=new B(),p=player(),s=b.sortie=H.start();
  b.craft=craft;b.rocks=[];b.maxFit=true;
  Object.assign(s,{encounter:'inbound',overhead:!spatial});
  H.patrol(s,p,[],[4],design);
  const e=s.enemies[0];
  Object.assign(e,{x:0,y:0,z:0,angle:0,timer:60});
  Object.assign(p,{x:-252,y,z:depth,vx:speed});
  sandbox.BrokerArt={contact:(_,ship)=>spatial?null:body(ship)};
  const tick=()=>{
    const prev={...p};
    p.x+=p.vx/hz;p.y+=p.vy/hz;
    H.update(s,p,false,1/hz,mute,b,prev,boost);
  };
  for(let n=0;n<hz*2&&!s.ram&&p.x<260;n++)tick();
  return {s,p,e,b,tick};
}
test('moving boss plates stop the hull even across a whole ship in one tick, while a clear pass is harmless',()=>{
  for(const design of 'ABC')for(const hz of [30,60,120]){
    const {s,p}=ram(design,hz*540,{hz});
    assert.ok(s.ram?.loss>0&&p.hull===100-s.ram.loss);
    assert.ok(p.x<0&&p.vx<0,design+' '+hz);
    assert.equal(ram(design,hz*540,{hz,y:300}).p.hull,100);
    assert.equal(ram(design,hz*540,{hz,spatial:true,depth:220}).p.hull,100);
  }
});
test('impact loss follows closing speed, cutter protection and actual re-entry, not frame count',()=>{
  const slow=ram('B',150),fast=ram('B',490);
  assert.ok(slow.p.hull>fast.p.hull&&slow.p.hull<100);
  const cutter=ram('B',490,{craft:'A',boost:true});
  assert.ok(cutter.p.hull<100&&cutter.p.hull>ram('B',490,{craft:'A'}).p.hull);
  const hp=fast.p.hull;
  for(let i=0;i<10;i++){fast.p.vx=180;fast.tick()}
  assert.equal(fast.p.hull,hp);
  fast.s.bolts.push({x:fast.p.x,y:fast.p.y+25,z:0,vx:10,vy:0,vz:0,life:1});
  fast.tick();
  assert.ok(fast.p.hull<hp);
});
test('transparent channel rejects fast through-shots, wing contact follows rotation and bank',()=>{
  assert.equal(bars.length,2);
  const p=player(),v={x:-80,y:30,z:0,vx:160,vy:0,vz:0};
  assert.equal(body(p).trace(v,1,0),.25);
  assert.equal(body(p).trace({...v,y:0},1,3.5),Infinity);
  assert.equal(body(p).trace({...v,z:80},1,3.5),Infinity);
  assert.equal(body(p,75).trace(v,1,2),Infinity);
  p.bank=1;
  assert.equal(body(p).trace(v,1,2),Infinity);
  p.bank=0;p.a=Math.PI/2;
  assert.ok(body(p).trace({...v,y:0},1,2)<.3);
});
test('deploying a vane changes its physical outline without filling the surrounding gap',()=>{
  const plate=f=>C.shape([],100,[0,0,30,Math.PI/2],f,player());
  const probe=f=>plate(f).sweep(0,21,0,0,0,0,0,.5);
  assert.equal(probe(0),null);assert.equal(probe(.3),null);
  assert.ok(probe(1));
});
test('both enemy rounds and debris use the silhouette overhead, spatial modes retain their sphere',()=>{
  sandbox.BrokerArt={contact:(b,p)=>b?.sortie?.overhead?body(p):null};
  for(const overhead of [true,false])for(const y of [0,30])for(const kind of ['rock','bolt','salvo']){
    const b=new B(),p=player(),s=b.sortie=H.start();
    Object.assign(s,{mode:'combat',encounter:'live',overhead});b.rocks=[];
    if(kind==='rock'){
      Object.assign(b.addRock(-24,y,5,0),{vx:300,drifting:true});
      b.update(1/60,p,false,mute);
    }else{
      s.bolts=[{x:-50,y,z:0,vx:6000,vy:0,vz:0,heavy:kind==='salvo',life:1}];
      H.update(s,p,true,1/60,mute,b);
    }
    assert.equal(p.hull<100,overhead?y===30:y===0,kind+' '+y+' '+overhead);
  }
});
