const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync,existsSync}=require('node:fs');
const {join}=require('node:path');
const {runInNewContext}=require('node:vm');

function load(files,result,context={}){
  const source=['world-assets.js',...files].map(f=>readFileSync(join(__dirname,'..',f),'utf8')).join('\n');
  return runInNewContext(source+'\n;'+result,context);
}
const marker=[{p:[[0,0,0],[1,0,0],[0,0,1]],color:[220,130,60],mat:3}];

test('frontier GLB preserves the camp contacts, animated pivots and replacement precedence',async()=>{
  const bytes=readFileSync(join(__dirname,'../assets/frontier/frontier.glb'));
  let loads=0;
  const fetch=async url=>{
    assert.equal(url,'assets/frontier/frontier.glb');loads++;
    return {ok:true,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length)};
  };
  const {assets,village,camp}=load(['slo-carrier-model.js','slo-settlement.js','river-village.js'],
    '({assets:WorldAssets,village:RiverVillage,camp:SloSettlement})',
    {fetch,location:{search:''},URLSearchParams,TextDecoder});
  const original=village.model('pail');
  await Promise.all([assets.prepareFrontier(),assets.prepareFrontier()]);
  assert.equal(loads,1);
  const part=name=>assets.get('props',name);
  assert.notEqual(village.model('pail'),original);
  assert.equal(village.model('pail'),part('pail'));
  const max=(name,measure)=>part(name).reduce((best,f)=>Math.max(best,...f.p.map(measure)),-Infinity);
  const radius=([x,y])=>Math.hypot(x,y);
  assert.ok(max('pail',radius)<=.29);
  assert.ok(max('intake',radius)<=camp.pump.r);
  assert.ok(max('westOn',radius)<=camp.west.r);
  assert.ok(max('shelter',radius)<=camp.shelters[0].r);
  assert.ok(max('westOff',p=>p[2])<1.31);
  assert.ok(max('filterHead',p=>p[2])>.2);
  assert.ok(max('tapBarrel',p=>p[0])>.98);
  assert.ok(part('dataLive').some(f=>f.mat===6));
  assert.ok(!part('dataRead').some(f=>f.mat===6));
  const local=[];
  assert.equal(assets.placeProp(local,'rawStone',7,9,0,1,.23),true);
  assert.ok(local.every(f=>f.p.every(([x,y])=>Math.hypot(x-7,y-9)<.27)));
  assets.registerAssets({props:{pail:marker}});
  assert.equal(village.model('pail'),marker);
  assets.registerAssets();
  assert.notEqual(village.model('pail'),marker);
});

test('Ruan portrait meshes use the resident rig and stay inside their texture sheet',()=>{
  const {assets,actor,village}=load(['river-village.js','assets/ruan/merchant.js'],
    '({assets:WorldAssets,actor:RuanModel,village:RiverVillage})');
  const sheet=join(__dirname,'../assets/ruan/merchant.png');
  if(existsSync(sheet)){
    const png=readFileSync(sheet);
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1024,1536]);
  }
  const slots=new Set();
  village.life(3,()=>0,name=>slots.add(name));
  for(const name of ['head.ruan','ruan','sleeve.ruan','forearm.ruan']){
    assert.ok(slots.has(name));
    const mesh=actor.model(name);
    assets.validateMesh(mesh);
    assert.equal(mesh,actor.model(name));
    const panels=mesh.filter(f=>f.mat<0);
    assert.ok(panels.length>0);
    for(const f of panels)assert.ok(f.uv.flat().every(n=>n>=0&&n<=1));
  }
  assert.equal(actor.model('head.buyer'),undefined);
  assert.ok(actor.model('head.ruan').some(f=>f.mat===-9));
});

const localMesh=join(__dirname,'../assets/ruan/ruan-local.glb');
test('Ruan sleeve lining and enclosed wrist share a rigid forearm transform',{skip:!existsSync(localMesh)},()=>{
  const {decode}=load(['assets/ruan/rig.js'],'RuanRig',{TextDecoder});
  const file=readFileSync(localMesh);
  const {attrib:a,joints}=decode(file.buffer.slice(file.byteOffset,file.byteOffset+file.length));
  for(const side of ['L','R']){
    const twist=joints['twist.'+side],wrist=joints['wrist.'+side].origin;
    const fore=wrist.map((x,i)=>x-joints['elbow.'+side].origin[i]);
    const unit=fore.map(x=>x/Math.hypot(...fore));
    let lining=0,skin=0;
    for(let i=0;i<a.POSITION.length;i+=3){
      const tag=a._PORTRAIT[i+2];
      if(tag>-.5)continue;
      const point=[a.POSITION[i],-a.POSITION[i+2],a.POSITION[i+1]];
      if(point[1]*wrist[1]<0)continue;
      const depth=point.reduce((sum,x,k)=>sum+(x-wrist[k])*unit[k],0);
      if(tag<=-2)lining++;
      else if(depth<-.055)skin++;
      else continue;
      const index=i/3*4;
      assert.equal(a.JOINTS_0[index],twist.index);
      assert.equal(a.WEIGHTS_0[index],1);
    }
    assert.ok(lining>0&&skin>0);
  }
});

test('Ruan opens the fingers independently of her wrist during a bid',{skip:!existsSync(localMesh)},()=>{
  const {decode,pose}=load(['assets/ruan/rig.js'],'RuanRig',{TextDecoder});
  const file=readFileSync(localMesh);
  const rig=decode(file.buffer.slice(file.byteOffset,file.byteOffset+file.length));
  assert.equal(rig.bones.length,33);
  const used=new Set(rig.attrib.JOINTS_0);
  for(const bone of rig.bones)assert.ok(used.has(bone.index),bone.name);
  function flex(bidAge){
    assert.ok(pose(rig,6.1,{bid:1,bidAge}).every(Number.isFinite));
    const wrist=rig.joints['wrist.L'].rotation.flat();
    return ['outer3.L','index3.L','thumb2.L'].map(name=>{
      const rotation=rig.joints[name].rotation.flat();
      return Math.hypot(...rotation.map((v,i)=>v-wrist[i]));
    });
  }
  const closed=flex(0),partial=flex(.54),open=flex(1.4);
  for(let i=0;i<3;i++)assert.ok(closed[i]>open[i]+.04);
  assert.ok(closed[0]-partial[0]>closed[1]-partial[1]);
});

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

test('enemy fade and hidden-only tint retain terrain depth and leave the exit cue on top',()=>{
  const noop=()=>{},events=[],maskPasses=[],canvas={width:1280,height:720};
  const settings={};
  const gpu={available:true,canvas,start:noop,build:mesh=>mesh,groundShip:noop,
    fadeHostiles:(fades,draw,afterChief)=>{
      assert.equal(fades.size,afterChief?2:1);
      assert.equal(fades.get(b.enemies[0]),.84);
      if(afterChief){
        assert.equal(fades.get(boss),0);
        events.push('opaque guardian');
        afterChief(boss);
      }
      events.push('fade');draw();
    },
    clearLayer:keep=>events.push(keep?'colour':'depth'),
    draw:mesh=>{if(mesh?.eva)events.push('suit')},drawChargedSuit:()=>events.push('charged')};
  const context=()=>({canvas:{},getTransform:()=>({a:1,d:1,e:0,f:0}),createLinearGradient:()=>({addColorStop:noop}),
    createRadialGradient:()=>({addColorStop:noop}),
    clearRect:noop,fillRect:noop,drawImage:noop,save:noop,restore:noop,translate:noop,scale:noop});
  const ctx=context();
  ctx.drawImage=source=>{
    if(source===canvas)events.push('present');
    else if(source?.pilot)events.push(['relief',ctx.globalAlpha]);
  };
  const surface=load(['planet.js'],'PlanetSurface',{
    Origin:{settings},SceneGraphics:gpu,Image:class{complete=true;naturalWidth=10;naturalHeight=10},
    document:{createElement:()=>({getContext:()=>({...context(),canvas:{pilot:true},
      fillRect(){
        if(this.globalCompositeOperation==='source-in')
          maskPasses.push(typeof this.fillStyle==='string'?this.fillStyle:'gradient');
      },
      drawImage(){
        if(this.globalCompositeOperation==='destination-in'){
          maskPasses.push('clip');
          events.push('intersect');
        }
      }
    })})},FieldKit:{vent:{x:0,y:0}},
    GasDefense:{drawIntake:noop,drawTerrain:noop,overlay:(ctx,b,pt,h,eye,paint)=>{
      events.push('impact');paint?.(ctx);events.push('exit');
    },shieldImpact:noop},
    GasForms:{draw:(b,submit,defer)=>{
      const actor=()=>{events.push('enemy')};
      return defer?actor:actor();
    }},Surveyor:{instrumentState:noop,model:noop},
    PersonalArms:{finishReady:()=>true},PersonalModels:{emit:{gun:[0,200,255]}}
  });
  surface.setArena({height:()=>0,faces:[]});
  const p={x:0,y:0},b={mode:'combat',time:0,enemies:[{x:0,y:-1},{x:0,y:3},{x:4,y:-1}],swarm:{crew:{major:'gun'}}};
  const g={yaw:Math.PI/2,tilt:.16,jump:0,speed:0,facing:0,stride:0,gasBattle:b};
  const boss={x:0,y:-2,chief:{final:true},scale:1.68};
  const cover=()=>{
    const fades=new Map();
    surface.coverPilot(b,p,g,[1,0,0],[0,.6,.8],[0,.8,-.6],fades);
    return fades;
  };
  b.enemies.push(boss);
  assert.equal(cover().get(boss),0);
  boss.x=2.7;
  assert.equal(cover().get(boss),0);
  boss.x=0;boss.y=6.8;
  assert.equal(cover().has(boss),false);
  b.enemies.pop();
  for(const mode of ['fade','tint','off'])for(const range of [5,18])for(const charged of [false,true]){
    settings.visibility=mode;
    events.length=0;
    b.swarm.personal=charged?{readyUntil:3}:null;
    g.surveyEye=[0,-range,1+range*Math.tan(g.tilt)];
    surface.render(ctx,p,g,false,[],new Set(),{remote:true,x:0,y:0},0,1280,720);
    const base=events.filter(e=>typeof e==='string');
    const suit=charged?'charged':'suit';
    if(range===5||mode==='off'){
      assert.deepEqual(base,['enemy',...(charged?['present','colour']:[]),suit,'present','impact','exit']);
      assert.equal(events.at(-2),'impact');
    }else if(mode==='fade'){
      assert.deepEqual(base,[...(charged?['present','colour']:[]),suit,'present','colour','fade','enemy','present','impact','exit']);
      assert.equal(events.at(-2)[0],'relief');
    }else{
      assert.deepEqual(base,['present','colour',suit,'present','colour','enemy','intersect','present','impact','exit']);
      assert.equal(events.at(-2)[0],'relief');
      assert.ok(events.at(-2)[1]>.5&&events.at(-2)[1]<1);
    }
  }
  settings.visibility='fade';
  boss.y=-2;
  b.enemies.push(boss);
  for(const final of [true,false]){
    boss.chief.final=final;
    events.length=0;
    maskPasses.length=0;
    b.swarm.personal=null;
    surface.render(ctx,p,g,false,[],new Set(),{remote:true,x:0,y:0},0,1280,720);
    assert.deepEqual(maskPasses,['#022337','#92fff3','gradient','clip']);
    assert.deepEqual(events,['present','colour','suit','present','colour',
      'opaque guardian','intersect','fade','enemy','present','impact',['relief',.96],'exit']);
  }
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
