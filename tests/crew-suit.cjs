const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const code=['assets/motion/slo-gaits','assets/motion/slo-stride','field-environment','field-kit','field-crew','crew-suit','surveyor']
  .map(name=>readFileSync(require.resolve('../'+name+'.js'),'utf8')).join('\n');
const {roster,model,profile}=runInNewContext(code+';({roster:FieldCrew.roster,model:Surveyor.model,profile:CrewSuit.motion})');
const kit={tool:1,ranged:'pulse',aimPitch:-.08};
function actor(id,moving=false,active=false){
  const crew={major:id};
  if(active)crew.active={id,start:0,duration:id==='rush'?.24:1};
  return {facing:0,speed:moving?4.6:0,stride:moving?2.41:0,walkYaw:.3,jump:0,gasBattle:{time:.147,swarm:{crew}}};
}
function mesh(g,k){
  const faces=[];
  model(faces,[0,0,0],g,k,false,0);
  assert.ok(faces.every(f=>f.p.length>=3&&f.p.every(p=>p.every(Number.isFinite))&&
    (!f.normals||f.normals.every(n=>n.every(Number.isFinite)))));
  return faces;
}
test('all eight EVA silhouettes differ independently of tint and equipment',()=>{
  const sizes=new Set(),height={};
  for(const id of Object.keys(roster)){
    const faces=mesh(actor(id),{tool:-1});
    let left=0,right=0,top=0,low=1;
    for(const f of faces)for(const [,y,z] of f.p){
      left=Math.min(left,y);right=Math.max(right,y);top=Math.max(top,z);low=Math.min(low,z);
    }
    assert.ok(low>-.015&&low<.09,id+' sole at '+low);
    height[id]=top;
    sizes.add([left,right,top].map(x=>x.toFixed(2)).join('/'));
  }
  assert.equal(sizes.size,8);
  assert.ok(height.gun>height.bot+.18&&height.well>height.life+.18);
});
test('crew stride, body action and moving meshes use the active pilot, independent of minor',()=>{
  const cycles=new Set();
  for(const id of Object.keys(roster)){
    const g=actor(id,true,true),p=profile(g,kit);
    assert.ok(p.cast>0);
    assert.notEqual(p.lean,profile(actor(id,true),kit).lean);
    cycles.add(p.phase);
    const prior=JSON.stringify(g);
    mesh(g,kit);
    mesh(g,{tool:0,fx:{tool:0,life:.38,duration:.82,variant:'baton'}});
    assert.equal(JSON.stringify(g),prior);
  }
  assert.equal(cycles.size,8);
  assert.equal(profile({gasBattle:{swarm:{}}},kit),null);
});
test('crew pattern coordinates stay with the cut under flexion',()=>{
  for(const id of Object.keys(roster)){
    const mapped=g=>mesh(g,kit).filter(f=>f.wear?.[0]>=2);
    const rest=mapped(actor(id)),moving=mapped(actor(id,true,true));
    assert.ok(rest.some(f=>f.mat>=8&&f.mat<8.5),id);
    assert.ok(rest.some(f=>f.mat>=8.5&&f.mat<8.85),id);
    for(const f of moving){
      assert.ok(f.p.length===f.uv.length&&f.ao.length===f.p.length&&f.wear.length===f.p.length);
      assert.ok(f.uv.every(pair=>pair.length===2&&pair.every(Number.isFinite)));
      assert.ok(f.ao.every(v=>v>=0&&v<=1.05)&&f.wear.every(v=>v>=2&&v<=3));
    }
    const cloth=faces=>faces.filter(f=>f.mat<8.5).map(f=>f.uv);
    assert.equal(JSON.stringify(cloth(rest))===JSON.stringify(cloth(moving)),true,id);
  }
});
test('each crew member wears both imported gloves and switches to an open hand for gestures',()=>{
  const hands=[];
  const context={SloEVA:{ready:true,hand(list,world,frame,open,curl){
    assert.ok(world(frame(0,.03,0)).every(Number.isFinite)&&Number.isFinite(curl));
    hands.push(open);
  }}};
  const rig=runInNewContext(code+';Surveyor',context);
  for(const id of Object.keys(roster)){
    const faces=[];
    rig.model(faces,[0,0,0],actor(id,true,true),kit,false,0);
    assert.deepEqual(hands.splice(0),[id!=='gun',false],id);
    assert.ok(faces.every(f=>f.p.every(p=>p.every(Number.isFinite))));
  }
});

test('mantles clear the posed sleeve mesh and respond independently to a shoulder lift',async()=>{
  const read=path=>readFileSync(require.resolve('../'+path));
  const source=['slo-carrier-model.js','assets/eva/field-tailoring.js'].map(k=>read(k).toString()).join('\n');
  const bytes=read('assets/eva/field-crew.glb');
  const wardrobe=runInNewContext(source+'\n;FieldTailoring',{
    URLSearchParams,TextDecoder,location:{search:''},
    fetch:async()=>({ok:true,arrayBuffer:()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length)})
  });
  await wardrobe.loading;
  const identity=v=>v;
  for(const id of ['gun','time','matter']){
    const r=profile(actor(id),kit);
    function shoulderPose(raise){
      const list={eva:[]},fit=wardrobe.fit(list,identity,identity,identity,r,{});
      for(const sign of [-1,1]){
        const side=r.chest*sign,z=1.415+(sign===1?raise:0);
        fit.sleeve(sign,[.054,side,z],[.1,side*1.36,z-.31],[.36,side*1.1,z-.14]);
      }
      for(const mesh of list.eva){
        // Only the sleeve head sits beneath the mantle. A raised forearm passes in front.
        const cap=mesh.p.filter(([x,y,z])=>z>1.39&&Math.abs(y)>.145&&Math.abs(x-.054)<.13);
        assert.ok(cap.length>20);
        for(const p of cap.filter((_,i)=>i%11===0)){
          const q=fit.cover(p);
          assert.ok(q[2]>p[2]+.007,id+' sleeve clearance '+p.join(',')+' distance '+(q[2]-p[2]));
          assert.ok(Math.hypot(q[0],q[1])>Math.hypot(p[0],p[1]));
        }
      }
      return [-1,1].map(sign=>fit.cover([.045,sign*.235,1.475]));
    }
    const rest=shoulderPose(0),raised=shoulderPose(.074);
    assert.ok(raised[1][2]-rest[1][2]>.008,id+' lifted side');
    assert.deepEqual(raised[0],rest[0]);
    assert.deepEqual(shoulderPose(0),rest);
  }
});

test('Blender field pieces follow the moving pelvis, both knees and boot sockets',async()=>{
  const read=path=>readFileSync(require.resolve('../'+path));
  const loader=['slo-carrier-model.js','assets/eva/field-cloth.js','assets/eva/field-tailoring.js'].map(k=>read(k).toString()).join('\n');
  const bytes=read('assets/eva/field-crew.glb');
  const context={URLSearchParams,TextDecoder,location:{search:''},fetch:async path=>{
    assert.match(path,/^assets\/eva\/field-crew\.glb/);
    return {ok:true,arrayBuffer:()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)};
  }};
  const {rig,wardrobe}=runInNewContext(loader+'\n'+code+';({rig:Surveyor,wardrobe:FieldTailoring})',context);
  const revision=rig.assetRevision;
  await wardrobe.loading;
  assert.ok(wardrobe.ready);
  assert.ok(rig.assetRevision>revision);
  for(const id of Object.keys(roster)){
    function capture(g){
      const faces=[];
      faces.eva=[];
      g.fabricMotion={origin:[18,30,.11],yaw:.6};
      rig.model(faces,[0,0,0],g,kit,false,0);
      const layers=faces.eva;
      assert.equal(layers.filter(f=>f.name===id+'.body').length,1);
      assert.equal(layers.filter(f=>f.name===id+'.coat').length,['gun','life','well','time','matter'].includes(id)?1:0);
      for(const key of ['leg','boot','sleeve']){
        assert.equal(layers.filter(f=>f.name===id+'.'+key).length,2);
        const [l,r]=layers.filter(f=>f.name===id+'.'+key);
        assert.ok(l&&r&&l.p!==r.p);
        if(!g.speed)assert.ok(l.p[0][1]<r.p[0][1]);
      }
      for(const f of layers){
        assert.equal(f.uv.length,f.p.length);
        assert.ok(f.p.every(p=>p.every(Number.isFinite)));
        assert.ok(f.n.every(n=>n.every(Number.isFinite)));
        assert.ok(f.wear.every(k=>k>=2&&k<=3));
        if(!g.speed&&f.name.endsWith('.boot')){
          const sole=f.p.reduce((z,p)=>Math.min(z,p[2]),1);
          assert.ok(sole>=-.005&&sole<.09,id+' sole '+sole);
        }
      }
      return layers.map(f=>f.p[Math.floor(f.p.length/2)].slice());
    }
    const rest=capture(actor(id)),move=capture(actor(id,true,true));
    assert.ok(rest.every((p,i)=>p.some((v,k)=>Math.abs(v-move[i][k])>.0001)),id);
  }
});

test('field cloth pins follow the waist, hems carry momentum and stop on a paused clock',()=>{
  const cloth=runInNewContext(readFileSync(require.resolve('../assets/eva/field-cloth.js'),'utf8')+';FieldCloth');
  const g={gasBattle:{},fabricMotion:{origin:[0,0,0],yaw:0}};
  const base={p:[0,0,0],x:[1,0,0],y:[0,1,0],z:[0,0,1]};
  const src={points:[[-.14,.02,1.023],[-.38,.09,.314]]};
  const sample=(t,x)=>{
    g.fabricMotion.origin[0]=x;
    const solver=cloth.begin(g,{id:'gun',t});
    const out={p:src.points.map(p=>p.slice()),n:src.points.map(()=>[-1,0,0])};
    solver.coat(src,out,base);
    assert.deepEqual(out.p[0],src.points[0]);
    assert.ok(out.p[1].every(Number.isFinite));
    return out.p[1][0];
  };
  const start=sample(0,0),moving=sample(1/30,.1);
  assert.ok(moving<start-.02);
  const stop=sample(2/30,.1);
  assert.equal(sample(2/30,.1),stop);
  const next=sample(3/30,.1);
  assert.ok(Math.abs(next-stop)>.001);
  assert.equal(sample(4/30,19),start);
});

test('ribbon particles respect the floor and a moving leg capsule',()=>{
  const cloth=runInNewContext(readFileSync(require.resolve('../assets/eva/field-cloth.js'),'utf8')+';FieldCloth');
  const g={gasBattle:{},fabricMotion:{origin:[12,4,.2],yaw:.83}};
  function tick(t){
    const solver=cloth.begin(g,{id:'time',t});
    const panel=Array.from({length:9},(_,j)=>[-.01,0,.01].map(x=>[x,.01,.72-j*.09]));
    solver.capsule([.01*t,0,.02],[.01*t,0,.4],.09);
    solver.ribbon(panel,1);
    return panel;
  }
  tick(0);
  for(let i=1;i<=4;i++){
    const p=tick(i/24);
    assert.ok(p.flat().every(v=>v[2]>.022));
    const [x,y]=p[6][1];
    assert.ok(Math.hypot(x-.01*i/24,y)>.089);
  }
});
