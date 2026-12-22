const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const js=['navigation','ship-modules','flight-craft','debris','flagships','hybrid']
  .map(id=>fs.readFileSync(path.join(__dirname,'..',id+'.js'),'utf8')).join('\n');
const {H,B,M}=vm.runInNewContext(js+'\n;({H:HybridFlight,B:DebrisField,M:FlagshipModels})');
const silent=()=>{};
function duel(design,hz=60){
  const b=new B(),s=b.sortie=H.start(),p={x:0,y:0,z:0,vx:0,vy:0,vz:0,a:0,hull:100};
  Object.assign(s,{assault:true,design,duel:true});
  b.rocks=[];
  const step=()=>H.update(s,p,false,1/hz,silent,b);
  for(let i=0;i<1.2*hz;i++)step();
  assert.equal(s.spawned,1);assert.equal(s.total,1);assert.equal(s.kills,0);
  const e=s.enemies[0];
  assert.equal(e.design,design);
  return {b,s,e,p,step};
}
function escapeRing(a){
  return !a.ring?240:a.ring.inner>178?168:a.ring.outer+32;
}
function followShift(e,p,step){
  const m=e.cast?.shift;
  if(m){
    const bearing=m.bearing+(e.cast.split?.escape||0)*.34;
    const range=escapeRing(e.cast);
    p.x=e.x+range*Math.cos(bearing);
    p.y=e.y+range*Math.sin(bearing);
    p.vx=p.vy=0;
  }
  step();
}
for(const id of 'ABC'){
  test(id+' shares closed geometry and finite joint transforms across views',()=>{
    const parts=M.model(id);
    assert.ok(parts.length>=7);
    assert.equal(new Set(parts.map(p=>p.name)).size,parts.length);
    for(const p of parts){
      for(const [face] of p.mesh)for(const v of face)assert.ok(v.every(Number.isFinite));
    }
    const poses=[];
    for(const open of [0,.5,1]){
      const draws=[];
      M.spatial({design:id,r:135,angle:.5,open,x:200,y:0,z:4},(mesh,...args)=>{
        assert.ok(mesh.length&&args.every(Number.isFinite));draws.push(args);
      });
      assert.equal(draws.length,parts.length);
      poses.push(JSON.stringify(draws));
    }
    assert.equal(new Set(poses).size,3);
  });
  test(id+' exposes textured sidewalls and ventral armor on moving parts',()=>{
    const walls=new Set(),bottom=new Set();
    for(const part of M.model(id)){
      for(const [face,,uv,under] of part.mesh){
        if(!under||!uv)continue;
        const [a,b,c]=face;
        const ab=b.map((v,i)=>v-a[i]),ac=c.map((v,i)=>v-a[i]);
        const nx=ab[1]*ac[2]-ab[2]*ac[1],ny=ab[2]*ac[0]-ab[0]*ac[2];
        const nz=ab[0]*ac[1]-ab[1]*ac[0];
        if(Math.hypot(nx,ny)>Math.abs(nz)*2)walls.add(part.name);
        if(a[2]<-.06&&nz<-.00001)bottom.add(part.name);
      }
    }
    const mobile=M.model(id).filter(part=>part.joint(0).some((v,i)=>v!==part.joint(1)[i]));
    assert.ok(mobile.some(part=>walls.has(part.name)&&bottom.has(part.name)));
    assert.ok(bottom.size>=3);
  });
  test(id+' maps armor and keeps exhaust attached during deployment',()=>{
    const plates=M.model(id).flatMap(p=>p.mesh.filter(f=>f[2]));
    assert.ok(plates.length>200);
    for(const [face,,uv] of plates){
      assert.equal(face.length,uv.length);
      assert.ok(uv.every(pair=>pair.length===2&&pair.every(v=>v>=0&&v<=1)));
    }
    const {e,step}=duel(id);
    for(let i=0;i<45;i++){
      step();
      assert.ok(e.thrust>=.12&&e.thrust<=1&&Math.abs(e.trim)<=1);
    }
    for(const open of [0,.25,.5,.75,1]){
      const ports=M.outlets({design:id,open});
      assert.equal(ports.length,{A:2,B:4,C:6}[id]);
      const vertices=[];
      M.each({design:id,open},(p,x,y,a)=>{
        for(const [face] of p.mesh)for(const [u,v,w] of face)
          vertices.push([x+u*Math.cos(a)-v*Math.sin(a),y+v*Math.cos(a)+u*Math.sin(a),w]);
      });
      for(const [x,y,z,w] of ports){
        assert.ok(x<0&&w>0);
        assert.ok(vertices.some(([u,v,h])=>Math.hypot(x-u,y-v,z-h)<.11),
          'detached plume at '+[x,y,z,open]);
      }
    }
  });
  test(id+' transitions over time, restores mid-deployment and clears cleanly',()=>{
    for(const hz of [30,60,120]){
      const {e,s,b,step,p}=duel(id,hz);
      if(id==='C')e.hp=78;
      else b.damageRock(e,78/e.defense.factor,0,1,silent);
      for(let j=0;j<hz/2;j++)step();
      assert.equal(e.stage,2);assert.ok(e.open>0&&e.open<1);
      const old=e.open;Object.assign(e,JSON.parse(JSON.stringify(e)));step();
      assert.ok(e.open>old);
      for(let j=0;j<hz;j++)step();
      assert.equal(e.open,1);
      if(id==='C'){
        for(let j=0;j<10*hz&&!e.shieldBroken;j++)followShift(e,p,step);
        assert.ok(e.shieldBroken);
        for(let n=0;n<3;n++)b.damageRock(e,1000,1,0,silent);
        assert.equal(e.hp,13);assert.equal(s.kills,0);
        for(let n=0;n<12*hz&&!e.coreOpen;n++)followShift(e,p,step);
        assert.ok(e.coreOpen);
      }
      b.damageRock(e,Math.ceil(e.hp/e.defense.factor),1,0,silent);
      assert.equal(s.encounter,'clear');assert.equal(s.kills,1);
      assert.equal(s.flashes.at(-1).design,id);
      assert.equal(s.flashes.at(-1).open,1);
    }
  });
}
test('flagships never borrow each other’s attacks in either phase',()=>{
  for(const [id,list] of Object.entries({A:['sweep','wings'],B:['barrage','strike'],C:['gravity']})){
    for(const rage of [false,true]){
      const {e,step}=duel(id);if(rage)e.hp=e.maxHp/2;
      const seen=new Set();
      for(let n=0;n<860;n++){step();if(e.cast)seen.add(e.cast.pattern)}
      assert.deepEqual([...seen],id==='A'&&rage?['wings','sweep']:list);
    }
  }
});
test('Eclipse opens both wings together and Citadel locks a side salvo before losing the last plate',()=>{
  for(const hz of [30,60,120])for(const id of 'AB'){
    const {e,p,s,b,step}=duel(id,hz);
    s.overhead=true;e.angle=0;e.plate={capacity:30,last:e.age};
    b.damageRock(e,100000,1,0,silent);
    assert.ok(e.hp>0&&e.hp<10);
    const face=Math.PI*.84;
    p.x=e.x+390*Math.cos(face);p.y=e.y+390*Math.sin(face);
    let lock,held=0;
    for(let j=0;j<2*hz&&!e.openerFired;j++){
      step();
      if(e.cast?.lock){
        const middle=e.cast.salvo[2],heading=Math.atan2(middle.vy,middle.vx);
        if(lock==null){lock=heading;p.y-=200;Object.assign(e,JSON.parse(JSON.stringify(e)))}
        assert.equal(heading,lock);held++;
      }
      if(!e.openerFired)assert.ok(H.flagshipDamage(e,5000)<1e-10);
    }
    assert.ok(e.openerFired);
    if(id==='A'){
      const wings=s.bolts.filter(o=>o.wing);
      assert.equal(wings.length,14);
      assert.ok(Math.hypot(wings[0].x-wings[7].x,wings[0].y-wings[7].y)>e.r);
    }else{
      assert.ok(held>=.48*hz);
      const bank=s.bolts.filter(o=>o.battery);
      assert.equal(bank.length,5);
      assert.equal(Math.atan2(bank[2].vy,bank[2].vx),lock);
      assert.ok(Math.cos(lock-e.angle)<Math.cos(.45));
    }
    b.damageRock(e,100000,1,0,silent);
    assert.equal(s.encounter,'clear');
  }
});
test('Citadel softens only the third and later hits of one salvo across frames and saves',()=>{
  const {s,b,p,step}=duel('B');
  b.craft=null;
  const bolt=(volley,d)=>({x:p.x-d,y:p.y,z:p.z,vx:600,vy:0,vz:0,life:1,
    heavy:true,battery:true,source:0,volley});
  s.bolts=[bolt(1,24),bolt(1,25),bolt(1,39),bolt(2,39)];
  step();
  assert.equal(p.hull,82);
  s.bolts=JSON.parse(JSON.stringify(s.bolts));
  step();
  assert.equal(p.hull,67);
});
test('the final gravity aperture counters sideways drift but cannot chase a reversal',()=>{
  for(const sign of [-1,1]){
    const {e,p,step}=duel('C');
    e.hp=39;e.shieldBroken=true;
    for(let i=0;i<420&&e.cast?.collapse?.index!==2;i++){
      p.x=e.x+320;p.y=e.y;p.vx=0;p.vy=sign*180;
      step();
    }
    const f=e.cast.collapse;
    assert.equal(f.index,2);
    assert.equal(Math.sign(f.bearing),-sign);
    const bearing=f.bearing;
    p.vy=-sign*180;
    for(let i=0;i<30;i++)step();
    assert.equal(f.bearing,bearing);
    assert.ok(p.vx<0);
  }
});
function hitFrom(id,rad,yaw,rage){
  const {p,b,e,step}=duel(id);
  e.angle=0;e.timer=5;e.vx=e.vy=0;
  if(rage)e.hp=e.maxHp/2;
  p.x=e.x+Math.cos(yaw)*rad;p.y=e.y+Math.sin(yaw)*rad;
  step();
  const hp=e.hp;
  b.damageRock(e,10,-Math.cos(yaw),-Math.sin(yaw),silent);
  return Math.round((hp-e.hp)*10)/10;
}
test('A protects the bow at every range, widens it in phase two and exposes the stern',()=>{
  assert.equal(hitFrom('A',200,0),3.2);
  assert.equal(hitFrom('A',460,Math.PI),21.5);
  assert.equal(hitFrom('A',280,1.2),21.5);
  assert.equal(hitFrom('A',280,1.2,true),3.2);
});
test('B can be breached at the bow, but not by circling behind its perimeter',()=>{
  assert.equal(hitFrom('B',330,Math.PI),3.6);
  assert.equal(hitFrom('B',260,0),17.5);
  assert.equal(hitFrom('B',260,0,true),3.6);
  assert.equal(hitFrom('B',210,0,true),17.5);
});
test('C requires continuous time in a moving gap and repels on the first second-phase cast',()=>{
  for(const hz of [30,60,120]){
    const {p,e,step}=duel('C',hz);
    e.hp=e.maxHp/2;e.timer=0;p.vx=p.vy=0;step();
    assert.equal(e.cast.sign,-1);
    assert.ok((p.x-e.x)*p.vx+(p.y-e.y)*p.vy>0);
    for(let i=1;i<Math.ceil(.46*hz)-1;i++)step();
    assert.equal(e.defense.open,false);
    step();assert.equal(e.defense.open,true);
    const saved=JSON.parse(JSON.stringify(e));
    Object.assign(e,saved);step();assert.equal(e.defense.factor,2.15);
    for(let i=0;i<hz;i++)step();
    assert.equal(e.defense.charge,0);
    for(let i=0;i<hz*4;i++)step();
    assert.equal(e.cast.sign,1);
  }
});
test('C leaves a crossing for the adjacent gap and pulses twice outside it at every simulation rate',()=>{
  for(const hz of [30,60,120])for(const move of [false,true]){
    const {b,p,e,step}=duel('C',hz);b.craft=null;
    e.hp=78;e.timer=0;
    for(let i=0;i<3;i++){
      while(!e.cast)step();
      const a=e.cast;
      assert.equal(a.window,[1.8,1.6,1.5][i]);
      const place=bearing=>{
        const range=escapeRing(a);
        p.x=e.x+range*Math.cos(bearing);p.y=e.y+range*Math.sin(bearing);
        p.vx=p.vy=0;
      };
      while(!a.preview){place(a.heading+a.rotation);step()}
      const cue=JSON.parse(JSON.stringify(a.preview)),notice=a.age;
      while(!a.shift){
        assert.equal(a.rays.length,3);
        assert.equal(a.preview.lane,cue.lane);
        assert.equal(a.preview.bearing,cue.bearing);
        place(a.heading+a.rotation);step();
      }
      assert.ok(Math.abs(a.age-notice-.5)<1/hz+.00001);
      assert.equal(a.shift.gate,cue.gate);
      assert.ok(Math.abs(a.shift.bearing-cue.bearing)<1/hz);
      const opened=a.age;
      const m=a.shift,initial=p.hull;
      assert.equal(a.rays.length,2);assert.equal(e.defense.charge,0);
      assert.equal(m.lane,-a.sign);assert.equal(m.safe,false);
      const saved=JSON.parse(JSON.stringify(e));
      assert.deepEqual(saved.cast.shift.lane,m.lane);
      while(a.shift.pulses<2){
        const beforePulse=m.pulses;
        const fraction=move?Math.min(1,m.progress*1.4):0;
        place(a.heading+a.rotation+fraction*m.lane*2*Math.PI/3+(move&&a.split?a.split.escape*.34:0));
        step();
        assert.equal(a.rays.length,m.pulses?3:2);
        assert.equal(m.lane,saved.cast.shift.lane);
        if(!beforePulse&&m.pulses===1){
          assert.ok(Math.abs(a.age-opened-a.window)<=1/hz+.00001);
        }
        assert.equal(!!e.shieldBroken,move&&(i>1||i===1&&m.pulses>=1));
      }
      assert.equal(e.misses,move?0:i+1);
      assert.equal(m.multiplier,move?1:i+1);
      assert.equal(p.hull,move?initial:Math.max(0,initial-36*(i+1)));
      assert.equal(e.defense.open,move);
      while(e.cast){place(m.bearing);step()}
    }
  }
});
test('C locks the gold band once and only hits a ship still in range at detonation',()=>{
  for(const hz of [30,60,120])for(const radius of [185,265,345]){
    const {b,p,e,step}=duel('C',hz);b.craft=null;e.timer=0;
    while(!e.cast)step();
    const a=e.cast;
    const orbit=r=>{
      const theta=e.cast.heading+e.cast.rotation;
      p.x=e.x+r*Math.cos(theta);p.y=e.y+r*Math.sin(theta);p.vx=p.vy=0;
      step();
    };
    while(!a.ring)orbit(265);
    const {inner,outer}=a.ring,hp=p.hull;
    assert.ok(inner<265&&outer>265&&a.ring.left>=1.1);
    assert.equal(outer-inner,92);
    while(!a.ring.fired){
      assert.equal(p.hull,hp);
      orbit(radius);
      assert.equal(a.ring.inner,inner);
      assert.equal(a.ring.outer,outer);
    }
    assert.equal(a.ring.inside,radius===265);
    Object.assign(e,JSON.parse(JSON.stringify(e)));
    for(let n=0;n<hz*.3;n++)orbit(265);
    assert.equal(p.hull,hp-(radius===265?13:0));
    assert.ok(!e.cast.split);
  }
});
test('C fixes the split at warning, cuts only one side and keeps crossing streaks separate',()=>{
  for(const hz of [30,60,120])for(const side of [-1,1])for(const dodge of [true,false]){
    const {b,p,e,step}=duel('C',hz);b.craft=null;e.hp=78;e.timer=0;
    while(!e.cast?.shift)step();
    const a=e.cast,m=a.shift;
    const steer=offset=>{
      const theta=m.bearing+offset;
      p.x=e.x+escapeRing(a)*Math.cos(theta);p.y=e.y+escapeRing(a)*Math.sin(theta);
      p.vx=p.vy=0;step();
    };
    while(!a.split)steer(side*.36);
    assert.equal(a.split.escape,-side);
    assert.ok(a.split.left>.88);
    assert.ok(a.ring.fired&&!a.ring.inside);
    const hp=p.hull;
    while(m.pulses<2){
      if(!a.split.fired)assert.equal(p.hull,hp);
      steer((dodge?-side:side)*.36);
      assert.ok(m.safe);
      assert.equal(a.split.bearing,m.bearing);
      assert.equal(a.split.escape,-side);
    }
    assert.ok(a.split.fired);
    assert.equal(p.hull,hp-(dodge?0:18));
    assert.equal(e.misses,0);
  }
});
test('C queues the collapse at 25%, resolves an existing shift first and opens its core once',()=>{
  for(const hz of [30,60,120]){
    const {e,p,step,b}=duel('C',hz);
    e.hp=40;e.shieldBroken=true;e.timer=0;
    for(let i=0;i<2*hz&&!e.cast?.shift;i++)step();
    const existing=e.cast;
    assert.ok(existing.shift&&!e.critical);
    e.hp=39;followShift(e,p,step);
    assert.ok(e.critical);assert.equal(e.cast,existing);
    for(let i=0;i<5*hz&&!e.cast?.collapse;i++)followShift(e,p,step);
    assert.equal(existing.shift.pulses,2);
    assert.equal(e.cast.collapse.index,0);
    const left=e.cast.collapse.left;
    b.craft='B';b.systemTime=.5;step();assert.equal(e.cast.collapse.left,left);
    b.systemTime=0;
    const hull=p.hull,beats=[];
    for(let i=0;i<10*hz&&!e.coreOpen;i++){
      const h=e.cast.collapse;
      const dist=(h.inner+h.outer)/2;
      p.x=e.x+dist*Math.cos(h.bearing);p.y=e.y+dist*Math.sin(h.bearing);
      const bearing=h.bearing,first=!h.fired;
      step();
      assert.equal(h.bearing,bearing);
      if(first&&h.fired){
        assert.ok(h.safe);beats.push(h.index);
        Object.assign(e,JSON.parse(JSON.stringify(e)));
      }
    }
    assert.deepEqual(beats,[0,1,2]);assert.equal(p.hull,hull);
    assert.ok(e.coreOpen&&e.defense.open&&!e.critical);
    for(let i=0;i<3*hz;i++)step();
    assert.ok(!e.critical&&!e.cast?.collapse);
  }
});
test('C shows the safe indicator only while the ship centre is inside the actual aperture',()=>{
  const {e,s,p,step}=duel('C');
  e.hp=39;e.shieldBroken=true;step();
  const f=e.cast.collapse,labels=[],arcs=[];
  const ctx=new Proxy({
    arc(x,y,r){arcs.push(r)},
    fillText(label){labels.push(label)},
    measureText(){return {width:64}}
  },{get:(obj,key)=>obj[key]||silent});
  const middle=(f.inner+f.outer)/2;
  for(const [radius,offset,inside] of [[f.inner-1,0,false],[middle,0,true],[middle,.53,false],[middle,.35,true],[f.outer+1,0,false]]){
    p.x=e.x+radius*Math.cos(f.bearing+offset);
    p.y=e.y+radius*Math.sin(f.bearing+offset);
    step();labels.length=0;arcs.length=0;
    H.paintSanctuary(ctx,s,p);
    assert.deepEqual(arcs.slice(0,2),[f.outer,f.inner]);
    assert.deepEqual(labels,[]);
    assert.ok(!arcs.includes(13));
    assert.ok(arcs.includes(4.5));
    assert.equal(f.safe,inside);
  }
  s.encounter='clear';labels.length=0;
  arcs.length=0;H.paintSanctuary(ctx,s,p);
  assert.deepEqual(arcs,[]);
});
test('zone demos wait for explicit resume, save each lesson separately and fall back to session memory',()=>{
  const code=fs.readFileSync(path.join(__dirname,'..','zone-guide.js'),'utf8');
  const store=new Map(),view={width:1280,height:720,getBoundingClientRect:()=>({left:0,top:0,width:640,height:360})};
  const document={createElement:()=>({getContext:()=>({drawImage:silent})})};
  const load=(storage=true)=>vm.runInNewContext(code+';ZoneGuide.create()',{
    document,localStorage:storage?{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}:null
  });
  const guide=load(),s={mode:'combat',encounter:'live',overhead:true,enemies:[{design:'C',cast:{preview:{}}}]};
  assert.ok(!guide.begin({...s,overhead:false},view));
  assert.ok(guide.begin(s,view));
  assert.equal(guide.hit(view,470,320),1);
  assert.equal(guide.hit(view,10,10),0);
  // High-density display with a capped, centred guide.
  view.width=3840;view.height=2560;view.clientWidth=1920;
  view.getBoundingClientRect=()=>({left:0,top:0,width:1920,height:1280});
  assert.equal(guide.hit(view,1209,872),1);
  assert.equal(guide.hit(view,1500,1130),0);
  assert.equal(guide.navigate(-1),false);assert.equal(guide.page,0);
  guide.navigate(1);guide.navigate(-1);assert.equal(guide.page,0);
  guide.navigate(1);guide.navigate(1);
  assert.ok(guide.active);assert.equal(store.size,0);
  assert.ok(load().begin(s,view));
  assert.ok(guide.navigate(1));assert.ok(!guide.active);
  assert.ok(!load().begin(s,view));
  s.enemies[0].cast={collapse:{fired:false}};
  assert.ok(guide.begin(s,view));
  guide.navigate(1);guide.navigate(1);guide.navigate(1);
  assert.equal(store.size,2);assert.ok(!load().begin(s,view));
  const ephemeral=load(false);
  assert.ok(ephemeral.begin(s,view));
  ephemeral.navigate(1);ephemeral.navigate(1);ephemeral.navigate(1);
  assert.ok(!ephemeral.begin(s,view));
});
test('C hits wrong radius or bearing once per shock without spending a projectile guard',()=>{
  for(const hz of [30,60,120]){
    const {e,p,step,b,s}=duel('C',hz);
    e.hp=39;e.shieldBroken=true;b.craft=null;p.hull=200;step();
    const results=[];
    for(let i=0;i<10*hz&&!e.coreOpen;i++){
      const h=e.cast.collapse;
      const bearing=h.bearing+(h.index===1?h.half+.15:0);
      const r=h.index===1?210:225;
      p.x=e.x+r*Math.cos(bearing);p.y=e.y+r*Math.sin(bearing);
      if(!h.index&&!h.fired)s.guard=.5;
      const prior=h.fired;
      step();
      if(!prior&&h.fired){
        assert.ok(!h.safe);if(!h.index)assert.ok(s.guard>0);
        results.push(p.hull);
      }
    }
    assert.deepEqual(results,[158,104,34]);
    assert.equal(p.hull,34);
  }
});
test('C absorbs concentrated damage across weapons, recovers on game time and releases after the second crossing',()=>{
  const {e,b,step,p}=duel('C');
  const hit=amount=>b.damageRock(e,amount/e.defense.factor,1,0,silent);
  hit(10);hit(14);
  assert.ok(Math.abs(e.hp-141)<1e-8);
  const restored=JSON.parse(JSON.stringify(e));
  assert.equal(H.flagshipDamage(restored,10),H.flagshipDamage(e,10));
  for(let i=0;i<60;i++)step();
  const before=e.hp;hit(10);
  assert.ok(Math.abs(before-e.hp-7.3)<1e-7);
  e.hp=78;step();
  for(let i=0;i<60;i++)step();
  hit(10);
  assert.ok(Math.abs(e.hp-72.72)<1e-6);
  for(let i=0;i<800&&!e.shieldBroken;i++)followShift(e,p,step);
  assert.equal(e.shifts,2);assert.equal(e.cast.shift.pulses,1);
  const hp=e.hp;hit(10);assert.ok(Math.abs(e.hp-hp+10)<1e-6);
});
test('C counts a missed closure only once, lets late pilots evade the echo and resets on recovery',()=>{
  const {e,p,b,step}=duel('C');b.craft=null;e.hp=78;e.timer=0;
  const play=miss=>{
    for(let i=0;i<400&&!e.cast?.shift;i++)step();
    assert.ok(e.cast?.shift);
    const m=e.cast.shift,hp=p.hull;
    while(!m.pulses){
      const bearing=m.bearing+(miss?e.cast.sign*Math.PI*2/3:(e.cast.split?.escape||0)*.34);
      const range=escapeRing(e.cast);
      p.x=e.x+range*Math.cos(bearing);p.y=e.y+range*Math.sin(bearing);
      step();
    }
    Object.assign(e,JSON.parse(JSON.stringify(e)));
    const first=p.hull;
    while(e.cast.shift.pulses===1){
      followShift(e,p,step);
    }
    assert.equal(p.hull,first);
    while(e.cast)followShift(e,p,step);
    return hp-first;
  };
  assert.equal(play(true),18);assert.equal(e.misses,1);
  assert.equal(play(true),36);assert.equal(e.misses,2);assert.ok(!e.shieldBroken);
  assert.equal(play(false),0);assert.equal(e.misses,0);assert.ok(e.shieldBroken);
  assert.equal(play(true),18);assert.ok(e.shieldBroken);
});
test('C caps repeated failures and keeps the damage budget shared during reinforcement',()=>{
  const {e,p,step}=duel('C');
  e.hp=78;e.timer=0;
  for(let cycle=1;cycle<=4;cycle++){
    for(let i=0;i<400&&!e.cast?.shift;i++)step();
    const a=e.cast,m=a.shift;
    while(!m.pulses){
      const bearing=m.bearing+a.sign*2*Math.PI/3;
      p.x=e.x+240*Math.cos(bearing);p.y=e.y+240*Math.sin(bearing);step();
    }
    assert.equal(m.multiplier,Math.min(cycle,3));
    if(cycle===2){
      const copy=JSON.parse(JSON.stringify(e));
      H.flagshipDamage(copy,100);
      copy.age+=1;
      const hit=H.flagshipDamage(copy,10/copy.defense.factor);
      assert.ok(Math.abs(hit-(2.5+7.5*.04))<1e-6);
    }
    while(e.cast)followShift(e,p,step);
  }
});
function mounted(e,part){
  const pose=M.attackPose(e);
  let result;
  M.each(e,(p,x,y,a)=>{if(p.name===part)result={x,y,a}},pose);
  return result;
}
test('the crescent visibly closes and opens its claws with the sweep',()=>{
  const {e,step}=duel('A');
  for(let i=0;i<140&&!(e.cast?.age>1.03);i++)step();
  const wind=mounted(e,'talon1').a;
  for(let i=0;i<25;i++)step();
  assert.ok(mounted(e,'talon1').a-wind>.49);
  assert.deepEqual(mounted(e,'iris1'),mounted(JSON.parse(JSON.stringify(e)),'iris1'));
  for(let i=0;i<135;i++)step();
  assert.equal(M.attackPose(e),null);
});
test('only the bank that fired recoils and the last salvo also recovers',()=>{
  const {e,step}=duel('B');
  const sides=[];
  for(let i=0;i<320;i++){
    step();
    if(sides.length===4&&!M.attackPose(e))break;
    if(e.pulse?.pattern!=='barrage'||Math.abs(e.age-e.pulse.at-.05)>.004)continue;
    const side=e.pulse.side;
    sides.push(side);
    assert.ok(mounted(e,'radiator1:'+side).x<mounted(e,'radiator1:'+(-side)).x-.15);
  }
  assert.deepEqual(sides,[1,-1,1,-1]);
  assert.equal(M.attackPose(e),null);
});
test('rotating petals register with the damaging rays while the vanes turn against them',()=>{
  const {e,step}=duel('C');
  for(let i=0;i<230;i++){
    step();
    if(!e.cast?.step)continue;
    const pose=M.attackPose(e),v=e.cast.rays[0];
    const delta=e.angle+pose.spin-Math.atan2(v.y-e.y,v.x-e.x);
    assert.ok(Math.cos(delta)>.99999);
    assert.ok(mounted(e,'vane0').a< -2*Math.PI/3);
    assert.ok(mounted(e,'petal0').a>0);
  }
});
test('salvo origin alternates and the warning appears before the first release',()=>{
  const {s,e,step}=duel('B');
  const origins=[];
  let warned=false;
  for(let i=0;i<235;i++){
    step();
    if(e.cast?.salvo&&!s.bolts.length)warned=true;
    for(const v of s.bolts)if(v.life>1.72&&v.heavy)origins.push(Math.sign(v.vy*Math.cos(e.angle)-v.vx*Math.sin(e.angle)));
  }
  assert.ok(warned&&origins.includes(1)&&origins.includes(-1));
});
test('gravity pulls the pilot, clips the rays and releases on disengagement',()=>{
  const {s,b,p,e,step}=duel('C');
  Object.assign(e,{x:400,y:0,z:0,vx:0,vy:0,vz:0,angle:Math.PI});
  e.cast={pattern:'gravity',heading:Math.PI*2/3,age:0,sign:1,slope:0,step:0,warn:1.12};
  b.rocks=[{x:160,y:0,z:0,r:31}];
  step();assert.equal(e.cast.rays.length,3);
  assert.ok(e.cast.rays[0].x>180&&p.vx>0);assert.equal(p.hull,100);
  const v=p.vx;H.switchMode(s,'route');step();
  assert.equal(e.cast,null);assert.equal(p.vx,v);
});

test('a route loads only its selected armor sheet and the hangar reuses it',async()=>{
  const requested=[];
  class Image {
    set src(path){requested.push(path);this.onload()}
  }
  const document={createElement:()=>({getContext:()=>({
    drawImage(){},getImageData:()=>({data:new Uint8ClampedArray(4)})
  })})};
  const source=fs.readFileSync(path.join(__dirname,'..','flagships.js'),'utf8');
  const sheets=['A-crescent','B-citadel','C-occultation'].map(name=>'assets/flagships/'+name+'.png');
  for(const sheet of sheets){
    requested.length=0;
    const models=vm.runInNewContext(source+'\n;FlagshipModels',{Image,document});
    const id=path.basename(sheet)[0];
    await models.preload(id);
    await models.preload(id);
    assert.deepEqual(requested,[sheet]);
    await models.preload();
    assert.deepEqual(requested.sort(),sheets);
  }
});
