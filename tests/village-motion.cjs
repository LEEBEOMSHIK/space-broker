const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {runInNewContext}=require('node:vm');
const village=runInNewContext(['world-assets.js','river-village.js'].map(file=>readFileSync(join(__dirname,'..',file),'utf8')).join('\n')+';RiverVillage');
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));

test('the six Slo residents keep their own head silhouettes on repeat visits',()=>{
  const heads=[];
  village.life(6,()=>0,name=>{
    if(name.startsWith('head.'))heads.push(name);
  });
  assert.equal(new Set(heads).size,6);
  const outlines=heads.map(name=>{
    const mesh=village.model(name);
    assert.equal(village.model(name),mesh);
    const points=mesh.flatMap(face=>face.p);
    return [1,2].map(axis=>Math.max(...points.map(p=>p[axis]))-Math.min(...points.map(p=>p[axis])));
  });
  assert.equal(new Set(outlines.map(pair=>pair.map(n=>n.toFixed(2)).join('/'))).size,6);
});

test('the two traders look down at their shared parcel and look up before parting',()=>{
  function heads(time){
    const pose={};
    village.life(time,()=>0,(name,pos,size,pitch)=>{
      if(name.startsWith('head.'))pose[name.slice(5)]=pitch;
    });
    return pose;
  }
  const attention=heads(4.9),after=heads(8.1);
  for(const id of ['buyer','vendor'])assert.ok(attention[id]<after[id]-.17);
});

test('Heru holds the pail by its bail even during the greeting',()=>{
  for(const t of [0,1.6,2.8,4.1,7]){
    let heru=false,palm,bail;
    village.life(t,()=>0,(name,pos,size)=>{
      if(name==='heru')heru=true;
      if(heru&&name==='arm.heru'&&size[1]>.05)palm=pos;
      if(name==='bail')bail=[pos[0],pos[1],pos[2]+size[2]*.708];
    });
    assert.ok(distance(palm,bail)<.045);
  }
});

test('leg proportions, shoulder breadth and arm builds distinguish the actors below the neck',()=>{
  const pose={};let owner;
  village.life(2,()=>0,(name,pos,scale)=>{
    if(['carrier','buyer','vendor','heru','ruan','fisher'].includes(name))owner=pose[name]={feet:[],origin:pos};
    if(name.startsWith('head.'))owner.neck=pos[2]-owner.origin[2];
    if(name.startsWith('sleeve.'))owner.arm=scale[1];
    if(name==='shoe')owner.feet.push(pos);
    if(name.startsWith('thigh.'))owner.thigh=scale[1];
  });
  assert.ok(pose.ruan.neck>pose.heru.neck+.3);
  assert.ok(pose.carrier.arm>1.45*pose.buyer.arm);
  assert.ok(pose.carrier.thigh>1.3*pose.buyer.thigh);
  assert.ok(distance(...pose.heru.feet)>1.5*distance(...pose.ruan.feet));
});

function frame(time){
  const wrists={carrier:[],buyer:[],vendor:[],heru:[],ruan:[],fisher:[]};
  let actor,parcel,pailPitch;
  village.life(time,()=>0,(name,position,size,pitch)=>{
    if(Object.hasOwn(wrists,name))actor=name;
    if(name==='cuff')wrists[actor].push(position);
    if(name==='parcel')parcel=position;
    if(name==='pail'&&actor==='carrier')pailPitch=pitch;
  });
  return {wrists,parcel,pailPitch};
}

test('both buyers wrists stay with the parcel while the seller lets go',()=>{
  const shared=frame(5.8);
  const range=(pose,actor)=>Math.max(...pose.wrists[actor].map(p=>distance(p,pose.parcel)));
  for(let i=0;i<=14;i++){
    const pose=frame(5.8+i*.1);
    assert.ok(distance(pose.parcel,shared.parcel)<.001);
    assert.ok(range(pose,'buyer')<.37);
    if(i<6)assert.ok(range(pose,'vendor')<.37);
  }
  assert.ok(range(frame(7.2),'vendor')>.75);
  assert.ok(distance(frame(8.1).parcel,shared.parcel)>.5);
});

test('the full pail stays steadier and takes more steps over the same lane',()=>{
  function passage(start,end){
    const peaks=[];
    let previous=0,largest=0;
    for(let time=start;time<=end;time+=.025){
      const pitch=frame(time).pailPitch;
      largest=Math.max(largest,Math.abs(pitch));
      if(previous<=.00001&&pitch>.00001)peaks.push(time);
      previous=pitch;
    }
    return {count:peaks.length,largest};
  }
  const full=passage(4.35,9.65),empty=passage(13.75,17.15);
  assert.ok(full.count>empty.count);
  assert.ok(empty.largest>full.largest*3);
});

test('each walking resident keeps a supporting shoe still on the sloping bank between steps',()=>{
  const ground=(x,y)=>.13*x-.07*y;
  function shoes(time,who){
    let owner;
    const contacts=[];
    village.life(time,ground,(name,pos)=>{
      if(['buyer','carrier','vendor','heru','ruan','fisher'].includes(name))owner=name;
      if(name==='shoe'&&owner===who)contacts.push(pos);
    });
    return contacts;
  }
  for(const [who,start,end] of [['carrier',4.9,9],['buyer',.4,2],['buyer',8.9,11],['fisher',.9,4],['fisher',11,14]]){
    for(let t=start;t<end;t+=.04){
      const before=shoes(t,who),after=shoes(t+.01,who);
      assert.ok(after.some((p,i)=>distance(p,before[i])<1e-6&&Math.abs(p[2]-ground(p[0],p[1])-.085)<1e-6),who+' at '+t);
    }
  }
});
