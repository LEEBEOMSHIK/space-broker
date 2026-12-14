const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {runInNewContext}=require('node:vm');

function load(files,result,context={}){
  const source=['world-assets.js',...files].map(f=>readFileSync(join(__dirname,'..',f),'utf8')).join('\n');
  return runInNewContext(source+'\n;'+result,context);
}
const marker=[{p:[[0,0,0],[1,0,0],[0,0,1]],color:[220,130,60],mat:3}];

test('village skins preserve gait, handoffs, expressions, building footprints and unselected parts',()=>{
  const {assets,village}=load(['river-village.js'],'({assets:WorldAssets,village:RiverVillage})');
  const height=(x,y)=>x*.02-y*.01;
  const motion=()=>[1,5.8,7.2,8.1,13,18].map(t=>{
    const frame=[];
    village.life(t,height,(...args)=>frame.push(args),{read:.5,scan:.1,assess:.8,bid:0});
    return frame;
  });
  const before=motion(),body=village.model('carrier'),head=village.model('head.carrier');
  const coords=[[23,12.3],[32,18.3],[31,11.3],[28.4,14],[42,19.3]];
  const occupied=()=>coords.map(([x,y])=>village.occupied(x,y));
  const footprint=occupied();
  assets.registerAssets({residents:{carrier:marker,'forearm.vendor':marker},buildings:{house0:marker,cistern:marker}});
  assert.equal(village.model('carrier'),marker);
  assert.equal(village.model('forearm.vendor'),marker);
  assert.equal(village.model('head.carrier'),head);
  assert.deepEqual(motion(),before);
  assert.deepEqual(occupied(),footprint);
  const faces=[];village.build(faces,height,()=>{});
  const replacements=faces.filter(f=>f.color===marker[0].color);
  assert.equal(replacements.length,2);
  assert.deepEqual(Array.from(replacements[0].p[0]),[23,12.3,height(23,12.3)]);
  assert.ok(replacements[0].p[1][0]>23&&replacements[0].p[1][1]>12.3);
  const version=assets.revision;
  assert.throws(()=>assets.registerAssets({ship:{hull:marker},drone:{body:[{}]}}),/vertices/);
  assert.throws(()=>assets.registerAssets({ship:{hull:[{...marker[0],uv:[[1,0]]}]}}),/vertices/);
  assert.equal(assets.revision,version);
  assert.equal(village.model('carrier'),marker);
  assets.registerAssets();
  assert.equal(village.model('carrier'),body);
  const shoe=village.model('shoe');
  assets.registerAssets({residents:{'shoe.carrier':marker}});
  const personal=motion().flat().filter(([name])=>name==='shoe.carrier');
  assert.equal(personal.length,12);
  assert.equal(village.model(personal[0][0]),marker);
  assets.registerAssets();
  assert.equal(village.model('shoe.carrier'),shoe);
});

test('Slo scenery stays grounded at the waterline and permits a replacement counter',()=>{
  const {assets,planet}=load(['river-village.js','planet.js'],'({assets:WorldAssets,planet:PlanetSurface})',
    {Image:class{},SceneGraphics:null});
  const scenery=planet.overheadObjects(true);
  assets.validateMesh(scenery);
  const vessels=scenery.filter(f=>f.mat===13.2&&f.p.every(([x,y])=>Math.abs(x-29)<1&&Math.abs(y-22.1)<.42));
  assert.ok(vessels.length>0);
  assert.ok(vessels.every(face=>face.p.every(p=>p[2]>-1.7)));
  const racks=scenery.filter(f=>f.color.join(',')==='135,109,76');
  assert.ok(racks.length>0);
  for(const f of racks)for(const [x,y] of f.p){
    assert.ok(!planet.solidRock(x,y,.18));
    assert.ok(Math.hypot(x-42,y-19.3)>2.5);
  }
  assets.registerAssets({buildings:{counter:marker}});
  const replaced=planet.overheadObjects(true);
  assert.equal(replaced.filter(face=>face.color===marker[0].color).length,1);
  assert.ok(replaced.length<scenery.length);
});

test('the ship sprite and native mesh switch at the same camera pose and restore in-place',()=>{
  let drawFaces;
  const gpu={available:true,build:(faces,handle={})=>Object.assign(handle,{faces}),start(){},draw(mesh){drawFaces=mesh.faces}};
  const ctx={clearRect(){},drawImage(){},getImageData(){return {data:new Uint8Array(4)}}};
  const canvas={getContext:()=>ctx,width:1,height:1};
  const {assets,ship}=load(['vessel.js'],'({assets:WorldAssets,ship:ExpeditionVessel})',{
    SceneGraphics:gpu,document:{createElement:()=>canvas},expeditionPaint:()=>canvas
  });
  const handle=ship.mesh,original=handle.faces,render=()=>ship.render(0,.4,0,0,240);
  render();assert.equal(drawFaces,original);
  assets.registerAssets({ship:{hull:marker}});
  render();assert.equal(drawFaces,marker);assert.equal(ship.mesh,handle);
  assets.registerAssets();render();assert.equal(drawFaces,original);
});

test('a Canvas-only ship projects replacement polygons and restores the previous silhouette',()=>{
  let colored=0;
  const ctx={getImageData:()=>({data:new Uint8Array(4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    putImageData(image){colored=image.data.reduce((n,v,i)=>n+(i%4===3&&v===255),0)}};
  const canvas={getContext:()=>ctx,width:1,height:1};
  const {assets,ship}=load(['vessel.js'],'({assets:WorldAssets,ship:ExpeditionVessel})',{
    SceneGraphics:null,document:{createElement:()=>canvas},expeditionPaint:()=>canvas
  });
  const render=()=>ship.render(0,.4,0,0,200);
  render();const original=colored;
  assets.registerAssets({ship:{hull:[{p:[[0,-8,0],[0,8,0],[0,8,12],[0,-8,12]],color:[255,128,0]}]}});
  render();assert.ok(colored>50&&colored<original);
  assets.registerAssets();render();assert.equal(colored,original);
});

test('the trial carrier wears two fitted gloves at the original pail grips for the entire walk',()=>{
  const loadSkin=query=>load(['river-village.js','carrier-trial.js'],'RiverVillage',
    {URLSearchParams,location:{search:query}});
  const base=loadSkin('?scene=village'),trial=loadSkin('?scene=village&carrier=trial');
  const height=(x,y)=>.01*x-.02*y;
  function pose(village,t){
    const draws=[];
    village.life(t,height,(name,...transform)=>draws.push([name,...transform]));
    return structuredClone(draws);
  }
  for(let frame=0;frame<120;frame++){
    const time=4.48+frame/24,original=pose(base,time),changed=pose(trial,time);
    assert.equal(changed.filter(([name])=>name==='gripLeft.carrier'||name==='gripRight.carrier').length,2);
    for(const draw of changed){
      if(draw[0].startsWith('grip'))draw[0]='cuff';
      if(draw[0]==='shoe.carrier'||draw[0]==='boot.carrier')draw[0]=draw[0].split('.')[0];
    }
    assert.deepEqual(changed,original);
  }
  for(const id of ['carrier','head.carrier','sleeve.carrier','forearm.carrier','shank.carrier','thigh.carrier','shoe.carrier','boot.carrier']){
    const faces=trial.model(id);
    assert.notDeepEqual(structuredClone(faces),structuredClone(base.model(id)));
    assert.ok(faces.every(face=>face.normals?.length===face.p.length));
    for(const face of faces.filter(f=>f.mat<0)){
      assert.equal(face.uv.length,face.p.length);
      assert.ok(face.uv.every(vertex=>vertex.length===2&&vertex.every(n=>n>=0&&n<=1)));
    }
  }
  assert.notDeepEqual(structuredClone(trial.model('gripRight.carrier')),structuredClone(base.model('cuff')));
  assert.deepEqual(structuredClone(trial.model('pail')),structuredClone(base.model('pail')));
  assert.deepEqual(structuredClone(trial.model('vendor')),structuredClone(base.model('vendor')));
});

test('the shipped Blender GLB fits the village slots and permits a later skin override',async()=>{
  const bytes=readFileSync(join(__dirname,'../assets/slo-carrier/slo-carrier.glb'));
  let loads=0;
  const fetch=async()=>{loads++;return {ok:true,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)}};
  const {assets,model,village}=load(['slo-carrier-model.js','river-village.js'],
    '({assets:WorldAssets,model:SloCarrierModel,village:RiverVillage})',
    {fetch,location:{search:'?scene=village'},URLSearchParams,TextDecoder});
  const before=[];
  village.life(6,()=>0,(name,...args)=>before.push(args));
  const original= village.model('carrier');
  await Promise.all([model.prepare(),model.prepare()]);
  assert.equal(loads,1);
  const shipped=village.model('carrier');
  assert.notEqual(shipped,original);
  for(const name of ['carrier','head.carrier','sleeve.carrier','forearm.carrier','thigh.carrier',
    'shank.carrier','boot.carrier','shoe.carrier','gripLeft.carrier','gripRight.carrier']){
    const faces=assets.get('residents',name);
    assert.ok(faces.length>0,name);
    assert.ok(faces.every(f=>f.p.length===3&&f.normals.length===3&&(!f.uv||f.uv.length===3)),name);
  }
  const after=[];
  village.life(6,()=>0,(name,...args)=>after.push(args));
  assert.deepEqual(after,before);
  assets.registerAssets({residents:{carrier:marker}});
  assert.equal(village.model('carrier'),marker);
  assets.registerAssets();assert.equal(village.model('carrier'),shipped);
});

test('individual flight fittings retain the same hull and replace one another on both render paths',()=>{
  let drawn;
  const gpu={available:true,build:(faces,mesh={})=>Object.assign(mesh,{faces}),start(){},draw(mesh){drawn=mesh.faces}};
  const ctx={clearRect(){},drawImage(){},getImageData(){return {data:new Uint8Array(4)}}};
  const canvas={getContext:()=>ctx,width:1,height:1};
  const {ship,assets}=load(['ship-modules.js','vessel.js'],'({ship:ExpeditionVessel,assets:WorldAssets})',{
    SceneGraphics:gpu,document:{createElement:()=>canvas},expeditionPaint:()=>canvas
  });
  ship.setFitting('base');
  const base=ship.mesh.faces;
  const extra={};
  for(const id of ['antenna','cargo']){
    ship.setFitting(id);const faces=ship.mesh.faces;
    assert.ok(faces.length>base.length&&base.every((f,i)=>faces[i]===f));
    extra[id]=faces.slice(base.length);
    ship.render(-1.29,.54,0,0,260);
    assert.equal(drawn,faces);
  }
  const bounds=faces=>faces.flatMap(f=>f.p);
  assert.ok(bounds(extra.antenna).every(p=>p[2]<20));
  const cargo=bounds(extra.cargo);
  assert.ok(cargo.every(p=>p[0]>=7&&p[0]<30));
  assert.ok(Math.max(...cargo.map(p=>p[1]))>17);
  assert.ok(Math.abs(Math.max(...cargo.map(p=>p[1]))+Math.min(...cargo.map(p=>p[1])))<.01);
  assert.ok(extra.cargo.every(f=>!extra.antenna.includes(f)));
  ship.setFitting('antenna');
  const peak=()=>Math.max(...bounds(ship.mesh.faces.slice(base.length)).map(p=>p[2]));
  ship.moveAntenna(true,.7);const midHeight=peak();
  ship.moveAntenna(true,.7);assert.ok(midHeight>20&&midHeight<peak()&&peak()>32);
  ship.moveAntenna(false,1.4);assert.ok(peak()<20);
  assets.registerAssets({ship:{hull:marker}});
  assert.equal(ship.mesh.faces[0],marker[0]);
  ship.setFitting(null);assert.equal(ship.mesh.faces,marker);
  assets.registerAssets();assert.equal(ship.mesh.faces,base);
});

test('laser refit replaces the stock nose skin and meets its aft seam on every side',()=>{
  const canvas={width:1,height:1,getContext:()=>({getImageData:()=>({data:new Uint8Array(4)})})};
  const {ship,modules}=load(['ship-modules.js','vessel.js'],'({ship:ExpeditionVessel,modules:ShipModules})',{
    SceneGraphics:{available:true,build:(faces,mesh={})=>Object.assign(mesh,{faces})},
    document:{createElement:()=>canvas},expeditionPaint:()=>canvas
  });
  const stock=ship.mesh.faces;
  ship.setWeapon('laser');
  const upgraded=new Set(ship.mesh.faces),removed=stock.filter(f=>!upgraded.has(f));
  assert.ok(removed.length>0&&removed.every(f=>f.p.every(([x])=>x>=8)));
  const seam=faces=>new Set(faces.flatMap(f=>f.p).filter(([x])=>x===8)
    .map(([,y,z])=>[y.toFixed(6),z.toFixed(6)].join(',')));
  const joint=seam(removed);
  assert.equal(joint.size,24);
  assert.deepEqual(seam(modules.get('laser')),joint);
  ship.setWeapon('popgun');
  const restored=new Set(ship.mesh.faces);
  assert.ok(removed.every(f=>restored.has(f)));
});
