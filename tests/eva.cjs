const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {runInNewContext}=require('node:vm');
const read=name=>readFileSync(join(__dirname,'..',name));
const scripts=['slo-carrier-model.js','assets/eva/cloth.js','assets/eva/slo-eva.js','assets/motion/slo-suit.js',
  'assets/motion/slo-takes.js','assets/motion/slo-actions.js','assets/motion/slo-layers.js','surveyor.js'];
const source=scripts.map(p=>read(p).toString()).join('\n');
async function load(ok){
  const bytes=read('assets/eva/slo-eva.glb');
  const runtime=runInNewContext(source+'\n;({eva:SloEVA,rig:Surveyor,cloth:SuitCloth})',{
    URLSearchParams,TextDecoder,location:{search:''},console:{warn(){}},
    fetch:async url=>{
      assert.match(url,/^assets\/eva\/slo-eva\.glb/);
      return {ok,status:ok?200:404,arrayBuffer:()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)};
    }
  });
  const revision=runtime.rig.assetRevision;
  await runtime.eva.loading;
  assert.equal(runtime.rig.assetRevision,revision+Number(ok));
  return runtime;
}
test('Blender suit fits all five stages with finite positions, normals and contact shading',async()=>{
  const {rig,eva}=await load(true);
  assert.ok(eva.ready);
  for(let stage=1;stage<=5;stage++){
    const faces=[];
    rig.model(faces,[0,0,0],{suitStage:stage,fitting:true,gait:1,stride:1.3,speed:4.8,clock:1,facing:0},{tool:-1},false,0);
    const imported=faces.filter(f=>f.ao);
    assert.ok(imported.length>20000);
    assert.ok(imported.some(f=>f.mat===8.9));
    assert.ok(imported.some(f=>f.ao[0]<.86));
    for(const f of imported){
      assert.ok(f.uv.length===3&&f.uv.every(pair=>pair.length===2&&pair.every(Number.isFinite)));
      assert.ok(f.wear.length===3&&f.wear.every(x=>x>=0&&x<=1));
      assert.ok(f.ao.every(x=>x>0&&x<=1));
      assert.ok(f.p.every(p=>p.every(Number.isFinite)));
      assert.ok(f.normals.every(p=>p.every(Number.isFinite)));
    }
    assert.equal(faces.some(f=>f.mat===8.94),stage>=4);
  }
});
test('in-game EVA cloth moves the jacket, both sleeves and both legs while gear stays attached',async()=>{
  const {rig,cloth}=await load(true);
  const state=cloth.create();
  function draw(time,enabled){
    const faces=[];
    faces.eva=[];
    const g={fitting:true,gait:1,stride:time*5.9,speed:4.8,clock:time,suitStage:1,facing:0};
    if(enabled)g.cloth=state.begin(time,1,[time*1.46,0,0]);
    rig.model(faces,[0,0,0],g,{tool:-1},false,0);
    return faces.eva;
  }
  draw(0,true);
  const on=draw(.04,true),off=draw(.04,false);
  let panels=0;
  on.forEach(({p,n,name},j)=>{
    assert.equal(name,off[j].name);
    if(name==='leg'||name==='sleeve'||name==='body'){
      assert.ok(p.some((a,i)=>Math.abs(a[0]-off[j].p[i][0])>.005));
      assert.ok(p.every(a=>a.every(Number.isFinite))&&n.every(a=>a.every(Number.isFinite)));
      panels++;
    }else if(['boot','glove','wrist','knee','belt','pack','reader'].includes(name))assert.deepEqual(p,off[j].p);
  });
  assert.equal(panels,5);
  assert.ok(state.peak>0&&state.peak<.1);
});

test('missing suit file retains the procedural suit, with the same hand sockets',async()=>{
  const {rig,eva}=await load(false);
  assert.equal(eva.ready,false);
  const player={gasBattle:{swarm:{},time:1},suitStage:1,facing:.42};
  const kit={tool:0,fx:{variant:'gravity',tool:0,life:.64,duration:1}};
  const other=await load(true);
  const a=[],b=[];
  rig.model(a,[0,0,0],player,kit);
  other.rig.model(b,[0,0,0],player,kit);
  assert.ok(a.length&&!a.some(f=>f.ao)&&b.some(f=>f.ao));
  assert.deepEqual([...rig.mount(player,kit).grip],[...other.rig.mount(player,kit).grip]);
  assert.ok(b.every(f=>f.p.every(p=>p.every(Number.isFinite))));
});

test('EVA weave and finish use 2K maps with bind-space UVs and bevel masks',async()=>{
  for(const name of ['detail','finish']){
    const png=read('assets/eva/'+name+'.png');
    assert.equal(png.readUInt32BE(16),2048);
    assert.equal(png.readUInt32BE(20),2048);
  }
  const {eva}=await load(true);
  const bytes=read('assets/eva/slo-eva.glb');
  const suit=eva.decode(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length));
  for(const id of ['knee','reader','helmet','belt']){
    assert.ok(suit[id].wear.some(v=>v>.7));
    assert.ok(suit[id].wear.some(v=>v<.1));
  }
  for(const id of ['leg','body','sleeve'])assert.ok(suit[id].uv.some(uv=>Math.abs(uv[0])>.2));
});

test('posed EVA hands curl inwards, soles are planted, and cloth folds follow joint flexion',async()=>{
  const {rig,eva}=await load(true);
  const neutral={suitStage:1,fitting:true,gait:0,stride:0,speed:0,clock:0,facing:0};
  const posed=[];
  posed.eva=[];
  rig.model(posed,[0,0,0],neutral,{tool:-1},false,0);
  const boots=posed.eva.filter(s=>s.name==='boot');
  assert.equal(boots.length,2);
  for(const {p} of boots){
    const sole=Math.min(...p.map(v=>v[2]));
    assert.ok(sole>-.004&&sole<.008,sole);
  }
  function fingers(open){
    const result=[];
    result.eva=[];
    eva.hand(result,p=>p,(u,v,w)=>[u,v,w],open);
    const {name,p}=result.eva[0];
    assert.equal(name,open?'glove':'grip');
    return Math.max(...p.map(v=>v[2]));
  }
  assert.ok(fingers(true)>fingers(false)+.015);
  const bytes=read('assets/eva/slo-eva.glb');
  const suit=eva.decode(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
  for(const [part,sign,z] of [[suit.leg,-1,-.423],[suit.sleeve,1,-.295]]){
    let inner=0,outer=0;
    for(let i=0;i<part.points.length;i++){
      const [x,,height]=part.points[i];
      if(Math.abs(height-z)>.08)continue;
      const delta=Math.hypot(part.drape[i*7],part.drape[i*7+1]);
      if(x*sign>.055)inner=Math.max(inner,delta);
      if(x*sign<-.055)outer=Math.max(outer,delta);
    }
    assert.ok(inner>.006&&inner>outer);
  }
});
