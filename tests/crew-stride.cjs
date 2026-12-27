const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {runInNewContext}=require('node:vm');
const code=['assets/motion/slo-takes','assets/motion/slo-actions','assets/motion/slo-side-takes','assets/motion/slo-sprint-takes','assets/motion/slo-sprint','assets/motion/slo-carried','assets/motion/slo-ranged-takes','assets/motion/slo-ranged','crew-suit','surveyor','bank-swarm']
  .map(name=>fs.readFileSync(require.resolve('../'+name+'.js'),'utf8')).join('\n');
const {suit,actor,weapons}=runInNewContext(code+'\n;({suit:CrewSuit,actor:Surveyor,weapons:BankSwarm.weapons})');
const pilots=['gun','time','well','wall','bot','life','rush','matter'];
function setup(major){
  const g={speed:0,facing:0},b={time:0,p:{x:0,y:0},g,swarm:{crew:{major}}};
  function tick(speed,yaw=0,input=true,actions={},dt=1/72){
    const previous={...b.p};
    b.time+=dt;
    b.p.x+=speed*Math.cos(yaw)*dt;b.p.y+=speed*Math.sin(yaw)*dt;
    g.facing=yaw;g.speed=speed;
    suit.advance(b,previous,dt,{forward:input?1:0,side:0,...actions});
    return g.crewStep;
  }
  return {tick,b};
}
const wrapped=a=>Math.atan2(Math.sin(a),Math.cos(a));
test('stationary turns transfer weight one boot at a time across the yaw seam',()=>{
  for(const id of pilots)for(const sign of [-1,1]){
    const {tick}=setup(id);
    const start=sign*2.9;
    let s=tick(0,start),seen=new Set();
    const end=wrapped(start+sign*Math.PI/2);
    for(let i=1;i<=60;i++){
      const old=s.feet.map(f=>({...f}));
      s=tick(0,wrapped(start+sign*Math.min(i*.095,Math.PI/2)));
      const moving=s.feet.filter((f,j)=>Math.hypot(f.x-old[j].x,f.y-old[j].y)>1e-6);
      assert.ok(moving.length<=1,id);
      if(s.pivot){
        seen.add(s.pivot.i);
        assert.ok(s.feet[s.pivot.i].lift>0);
        assert.ok((s.pivot.i===0?1:-1)*s.transfer>0);
      }
    }
    assert.equal(seen.size,2);
    assert.ok(s.feet.every(f=>f.lift===0&&Math.abs(wrapped(f.angle-end))<.29));
    assert.ok(Math.abs(wrapped(s.stance-end))<.002);
  }
});
test('locked aim keeps both boots and hips forward through lateral and reverse travel',()=>{
  for(const id of pilots){
    const {b,tick}=setup(id);
    tick(0);
    for(const dir of [Math.PI/2,Math.PI,-Math.PI/2]){
      for(let i=0;i<63;i++){
        const before={...b.p};
        b.g.speed=4;
        b.p.x+=Math.cos(dir)/18;b.p.y+=Math.sin(dir)/18;
        suit.advance(b,before,1/72,{forward:1,holdAim:true});
        const state=b.g.crewStep;
        const m=suit.motion({...b.g,gasBattle:b},{tool:1});
        assert.ok(Math.abs(m.loco.hipYaw)<.65,id);
        assert.ok(state.feet.every(f=>Math.abs(wrapped(f.angle))<.52),id);
        assert.equal(state.bank,0);
      }
    }
  }
});
test('left and right CMU traversals drive both the swinging foot and the torso, independently of aim',()=>{
  const {solver,takes}=runInNewContext(code+';({solver:CrewSuit,takes:SloSideTakes})');
  function sample(dir){
    const {b}=setup('rush'),seen=new Set(),poses=[];
    b.g.gasBattle=b;b.kit={tool:1};
    for(let i=0;i<150;i++){
      const prev={...b.p};
      b.g.speed=2.25;b.p.y+=dir*2.25/90;
      solver.advance(b,prev,1/90,{side:dir,holdAim:true});
      const s=b.g.crewStep;
      seen.add(s.shuffle.take);
      const pose=solver.motion(b.g,b.kit);
      poses.push([s.feet[0].lift,s.feet[1].lift,pose.loco.hipYaw,pose.loco.roll]);
      assert.equal(b.g.facing,0);
    }
    assert.equal(seen.size,4);
    return poses;
  }
  const left=sample(-1),right=sample(1);
  // Only mute the left take in this isolated VM. A procedural substitute
  // or a mirrored right clip would give the same result after this change.
  for(const clip of takes.left)for(const row of clip.samples)row[2]=row[8]=row[11]=0;
  const muted=sample(-1);
  assert.ok(left.some((p,i)=>p[0]-muted[i][0]>.025));
  assert.ok(left.some((p,i)=>p[1]-muted[i][1]>.025));
  assert.ok(left.some((p,i)=>Math.abs(p[2]-muted[i][2])>.01));
  assert.ok(left.some((p,i)=>Math.abs(p[3]-muted[i][3])>.01));
  assert.deepEqual(sample(1),right);
});
test('side steps anchor a boot on the rendered slope through a reversal and restart',()=>{
  const height=(x,y)=>.08*x-.17*y,mesh=(x,y)=>.11+.13*x-.22*y;
  const surface={height,landingHeight:mesh};
  const solver=runInNewContext(code+';CrewSuit',{PlanetSurface:surface});
  for(const id of pilots)for(const hz of [60,90]){
    const {b}=setup(id),dt=1/hz;
    let last=[],steps=0;
    for(let n=0;n<hz*4;n++){
      const t=n/hz,velocity=t<1?2.25:t<2?-3.24:t<2.4||t>3.45?0:2.25;
      const prev={...b.p};
      b.p.y+=velocity*dt;b.time+=dt;b.g.speed=Math.abs(velocity);
      solver.advance(b,prev,dt,{forward:0,side:Math.sign(velocity),holdAim:true});
      const feet=b.g.crewStep.feet;
      assert.ok(feet.some(f=>f.lift<1e-6),id);
      if(velocity)assert.ok(feet.some(f=>f.lock));
      feet.forEach((f,i)=>{
        assert.ok(f.lift<=.07);
        if(!f.lock)return;
        assert.ok(Math.abs(height(b.p.x,b.p.y)+f.dz-mesh(f.x,f.y))<1e-6);
        assert.ok(Math.abs(f.slope-(.13*Math.cos(f.angle)-.22*Math.sin(f.angle)))<1e-6);
        if(last[i]?.lock){
          assert.equal(f.x,last[i].x);assert.equal(f.y,last[i].y);
        }else steps++;
      });
      last=feet.map(f=>({...f}));
    }
    assert.ok(steps>=12&&steps<=23,id+' '+steps);
  }
});
test('restarting the strafe during braking keeps the planted foot fixed at low speed',()=>{
  const {b}=setup('rush'),dt=1/90;
  let last;
  for(let n=0;n<440;n++){
    const input=n<120?1:n<138?0:-1;
    const previous={...b.p};
    const speed=n===138?0:(b.g.vy||0)+(2.25*input-(b.g.vy||0))*(1-Math.exp(-(input?7:11)*dt));
    b.g.vy=speed;b.p.y+=dt*speed;b.g.speed=Math.abs(speed);
    suit.advance(b,previous,dt,{side:input,holdAim:true});
    const feet=b.g.crewStep.feet;
    if(n>=138&&n<144)assert.ok(b.g.crewStep.shuffle);
    feet.forEach((f,i)=>{
      if(last?.[i].lock&&f.lock)assert.equal(f.y,last[i].y);
    });
    last=feet.map(f=>({...f}));
  }
});
test('combat updates the legs from the final gun bearing on the same simulation tick',()=>{
  const {b}=setup('rush'),dt=1/90;
  b.kit={tool:1,ranged:'pulse'};b.swarm.melee=0;
  b.reload=2; // isolate turn tracking from terrain and projectile queries
  Object.assign(b.g,{yaw:0,walkYaw:Math.PI,speed:5,vx:-5,vy:0});
  for(let n=0;n<110;n++){
    const pos={...b.p},heading=b.g.facing;
    b.time+=dt;b.p.x-=5*dt;
    b.g.facing=Math.PI; // movement initially points back along the path
    weapons(b,{forward:-1,side:0,holdAim:n<50},dt,heading,pos);
    const s=b.g.crewStep;
    assert.equal(s.bearing,b.g.facing);
    if(n<50)assert.equal(s.bearing,0);
    assert.ok(Math.abs(wrapped(s.stance-b.g.facing))<=.531);
  }
  assert.ok(Math.cos(b.g.crewStep.stance)<-.99);
});
test('all eight sprint cycles keep the stance boot planted through changes of heading',()=>{
  for(const id of pilots){
    const {tick,b}=setup(id);
    let prev=[],contacts=0,held=0;
    for(let i=0;i<216;i++){
      const s=tick(8,Math.min(Math.PI/2,Math.max(0,(i-80)*.10)));
      const before=JSON.stringify(s);
      const m=suit.motion({...b.g,gasBattle:b},{tool:1});
      assert.equal(JSON.stringify(s),before);
      assert.ok(Number.isFinite(m.lean+m.sway+m.twist));
      s.feet.forEach((f,j)=>{
        assert.ok(Number.isFinite(f.x+f.y+f.dz+f.roll));
        if(!f.lock)return;
        assert.equal(f.lift,0);
        if(!prev[j]?.lock)contacts++;
        else {
          assert.equal(f.x,prev[j].x);assert.equal(f.y,prev[j].y);
          held++;
        }
      });
      prev=s.feet.map(f=>({...f}));
    }
    assert.ok(contacts>=11&&contacts<=14,id+' '+contacts);
    assert.ok(held>38);
  }
});
test('lift the trailing boot, settle onto both feet, then resume without a stale anchor',()=>{
  for(const id of pilots){
    const {tick,b}=setup(id);
    for(let i=0;i<72;i++)tick(8);
    let state,staggered=false;
    for(let i=1;i<=60;i++){
      state=tick(8*Math.exp(-11*i/72),0,false);
      const lead=state.stop.lead;
      if(state.feet[lead].lift<.001&&state.feet[1-lead].lift>.02)staggered=true;
    }
    assert.ok(staggered,id);
    assert.ok(state.feet.every(f=>f.lift<.001&&Math.abs(f.x-b.p.x)<.19));
    assert.equal(tick(1).stop,null);
  }
});
test('a blocked pilot does not run in place from input alone',()=>{
  const {tick,b}=setup('time');
  for(let i=0;i<30;i++)tick(8);
  for(let i=0;i<60;i++)suit.advance(b,b.p,1/72,{forward:1});
  assert.ok(b.g.crewStep.move<.001);
  assert.ok(b.g.crewStep.feet.every(f=>f.lift<.001));
});
function angle({shoulder,elbow,wrist}){
  const arm=shoulder.map((v,i)=>v-elbow[i]),forearm=wrist.map((v,i)=>v-elbow[i]);
  return Math.acos(arm.reduce((n,x,i)=>n+x*forearm[i],0)/Math.hypot(...arm)/Math.hypot(...forearm));
}
const range=a=>Math.max(...a)-Math.min(...a);
test('each stance loads its own shoulder before the elbows and hands settle',()=>{
  for(const id of pilots){
    const {tick,b}=setup(id);
    let samples=[],contacts=0;
    const peak=key=>samples.reduce((best,x,i)=>x[key]>samples[best][key]?i:best,0);
    for(let i=0;i<160;i++){
      const s=tick(8);
      if(i<50)continue;
      const side=s.feet.findIndex(f=>f.strike);
      if(side>=0){
        samples=[];
        contacts++;
      }
      if(!contacts)continue;
      samples.push({...s.arms});
      if(samples.length===11){
        assert.ok(peak('load')<peak('bend')&&peak('bend')<peak('catchUp'),id);
        const p=samples[peak('load')];
        assert.ok(p.load>.8);
        assert.ok((s.feet[0].contactAge<s.feet[1].contactAge?-1:1)*p.roll>.7);
      }
    }
    assert.ok(contacts>=5);
    b.g.jump=.2;
    for(let i=0;i<35;i++)assert.equal(tick(8).arms.load,0);
  }
});
test('the same baton has a wide pass and a high diagonal, and pulse recovery differs',()=>{
  function sample(id){
    const {b}=setup(id);
    b.g.gasBattle=b;b.mode='combat';
    const k={tool:0,fx:{tool:0,variant:'baton',duration:1,life:.68}};
    const lift=actor.mount(b.g,k).at(.85);
    k.fx.life=.35;
    const finish=actor.mount(b.g,k).at(.85);
    const pulse=actor.mount(b.g,{tool:1,ranged:'pulse',fx:{tool:1,variant:'pulse',duration:.235,life:.18,pitch:0}});
    return {lift,finish,kick:pulse.kick};
  }
  const a=sample('rush'),s=sample('gun');
  assert.ok(s.lift[2]-a.lift[2]>.45);
  assert.ok(a.finish[2]-s.finish[2]>.35);
  assert.ok(a.kick>s.kick*1.5);
});
test('running flexes the two elbows independently without separating the hands',()=>{
  for(const id of pilots){
    const {tick,b}=setup(id),k={tool:1,ranged:'pulse',aimPitch:-.08};
    b.g.gasBattle=b;b.mode='combat';b.kit=k;
    const left=[],right=[],spacing=[],side=[];
    for(let i=0;i<124;i++){
      tick(8);
      if(i<72)continue;
      const {arm,support,at}=actor.mount(b.g,k);
      left.push(angle(support));right.push(angle(arm));
      spacing.push(Math.hypot(...arm.palmHeel.map((x,j)=>x-support.palmHeel[j])));
      side.push(at(.7)[1]);
    }
    assert.ok(range(left)>.15&&range(right)>.15,id+' arm flexion');
    assert.ok(range(left.map((x,i)=>x-right[i]))>.16,id+' independent timing');
    assert.ok(range(spacing)<1e-6,id+' glove slip');
    assert.ok(range(side)<.26,id+' excessive sway');
  }
});
test('sprint carry keeps all ranged props at the collar and both gloves locked across body types',()=>{
  for(const id of pilots){
    const {b,tick}=setup(id);
    b.mode='combat';b.g.gasBattle=b;
    for(let i=0;i<65;i++)tick(8);
    for(const weapon of ['pulse','heavy','scatter','echo','lance','hush','nova','prism']){
      const k=b.kit={tool:1,ranged:weapon==='echo'?'scatter':weapon==='heavy'?'pulse':weapon,
        echo:weapon==='echo',heavySelected:weapon==='heavy',aimPitch:-.08};
      const spans=[];
      for(let f=0;f<42;f++){
        tick(8);
        const {at,arm,support}=actor.mount(b.g,k);
        const dist=(a,b)=>Math.hypot(...a.map((v,j)=>v-b[j]));
        const gap=dist(at(-.39),arm.shoulder);
        assert.ok(gap<.23,id+' / '+weapon+' shoulder '+gap);
        assert.ok(at(.65)[2]<at(0)[2],weapon);
        spans.push(dist(arm.palmHeel,support.palmHeel));
      }
      assert.ok(range(spans)<1e-6);
    }
  }
});
test('sprinting with each melee prop clears the ground and the off arm follows the stride',()=>{
  for(const id of pilots){
    const {b,tick}=setup(id);
    b.mode='combat';b.g.gasBattle=b;
    for(let i=0;i<65;i++)tick(8);
    for(const [weapon,tip] of Object.entries({baton:[.85,0,-.06],moon:[1.38,.21,0],gravity:[1.18,0,-.40],coil:[.87,0,-.18]})){
      const k=b.kit={tool:0,meleeId:weapon};
      const hands=[];
      for(let f=0;f<42;f++){
        tick(8);
        const {at,free,support}=actor.mount(b.g,k);
        const height=at(...tip)[2];
        assert.ok(height>.07&&height<1.35,id+' / '+weapon+' height '+height);
        if(weapon==='gravity')assert.ok(support);
        else hands.push(free.wrist[0]);
      }
      if(hands.length)assert.ok(range(hands)>.22,id+' / '+weapon);
    }
  }
});
test('all crew melee cycles keep both arms continuous at rest and on the run',()=>{
  const dist=(a,b)=>Math.hypot(...a.map((x,j)=>x-b[j]));
  for(const id of pilots)for(const variant of ['baton','coil','moon','gravity'])for(const speed of [0,8]){
    const {tick,b}=setup(id);
    b.mode='combat';b.g.gasBattle=b;
    const k=b.kit={tool:0,coil:variant==='coil',meleeId:['moon','gravity'].includes(variant)?variant:null};
    const description=[id,variant,speed].join('/');
    for(let i=0;i<60;i++)tick(speed);
    let prev;
    // Sample evenly across each swing so longer animations have the same
    // angular tolerance. Use the live capture tables, including both hands.
    for(let i=0;i<=180;i++){
      const duration=variant==='moon'?.76:variant==='gravity'?1.08:.82;
      k.fx={variant,tool:0,duration,life:duration*(1-i/180)};
      tick(speed,0,true,{},duration/180);
      const pose=actor.bodyPose(b.g,k),m=actor.mount(b.g,k,pose);
      assert.equal(pose.variant,variant);
      const hands=[m.arm,m.support||m.free];
      for(const [j,h] of hands.entries()){
        if(prev){
          assert.ok(dist(h.elbow,prev[j].elbow)<.11,description+' elbow '+i);
          if(h.side)assert.ok(dist(h.side,prev[j].side)<.35,description+' glove '+i);
        }
        if(h.side){
          const anchor=m.support?(j?1:-1)*(.103+.042*pose.strideLoad):0;
          assert.ok(dist(h.frame(0,-.036,0),m.at(anchor))<1e-6,description+' grip');
        }else assert.ok(dist(h.elbow,pose.upper([.035,0,1.16]))>.297,description+' sleeve');
      }
      if(variant==='gravity')assert.ok(m.at(1.21,0,-.399)[2]>=-1e-6,description+' ground');
      prev=hands;
    }
  }
});
test('loaded strides transfer contact from the shoulders to the hammer with a body-specific delay',()=>{
  const carries=[];
  for(const id of pilots){
    const {b,tick}=setup(id);
    b.mode='combat';b.g.gasBattle=b;
    const kit=b.kit={tool:0,meleeId:'gravity'};
    const strikes=[],collar=[],head=[],pitch=[],forward=[];
    for(let i=0;i<175;i++){
      const s=tick(8);
      if(i<60)continue;
      if(s.feet.some(f=>f.strike))strikes.push(collar.length);
      collar.push(s.arms.load);
      head.push(s.load.drop);
      const {at}=actor.mount(b.g,kit);
      pitch.push(at(1)[2]-at(0)[2]);
      forward.push(at(1)[0]-at(0)[0]);
      assert.ok(at(1.18,0,-.4)[2]>.07,id+' head clearance');
    }
    const peak=(a,f)=>a.indexOf(Math.max(...a.slice(f,f+16)),f);
    assert.ok(strikes.length>=5);
    for(const f of strikes.slice(0,-1)){
      const delay=peak(head,f)-peak(collar,f);
      assert.ok(delay>=3&&delay<=9,id+' delayed load '+delay);
    }
    assert.ok(range(pitch)>.10,id+' rigid carry');
    const avg=a=>a.reduce((sum,x)=>sum+x,0)/a.length;
    carries.push([avg(pitch),avg(forward)]);
  }
  assert.ok(range(carries.map(p=>p[0]))>.46);
  assert.ok(range(carries.map(p=>p[1]))>.4);
});
test('the same runner absorbs heavier equipment with less reach and a longer recovery',()=>{
  function trial(id,tool){
    const {b,tick}=setup('rush');
    b.g.gasBattle=b;b.mode='combat';
    const k=b.kit={tool,meleeId:tool===0?id:null,ranged:tool===1?id:'pulse',aimPitch:-.08};
    const grip=[],elbow=[],chest=[],steps=[];
    for(let i=0;i<91;i++){
      const step=tick(8);
      steps.push(step.phase);
      if(i<53)continue;
      const pose=actor.bodyPose(b.g,k),m=actor.mount(b.g,k,pose);
      grip.push(m.grip[0]-m.arm.shoulder[0]);
      elbow.push(m.arm.elbow[0]-m.arm.shoulder[0]);
      chest.push(pose.upper([0,0,1.52])[2]);
    }
    let recovery=0,reach=0;
    for(let i=1;i<=108;i++){
      const step=tick(8*Math.exp(-11*i/72),0,false);
      if(step.carry>.1)recovery=i/72;
      reach=Math.max(reach,step.load.reach);
      if(id==='gravity')assert.ok(actor.mount(b.g,k).at(1.19,0,-.40)[2]>0);
    }
    assert.ok(Math.abs(b.g.crewStep.load.reach)<.001);
    return {steps,recovery,reach,arm:range(elbow),travel:range(grip),height:chest.reduce((a,x)=>a+x)/chest.length};
  }
  const baton=trial('baton',0),hammer=trial('gravity',0);
  const pulse=trial('pulse',1),scatter=trial('scatter',1);
  for(const [light,heavy] of [[baton,hammer],[pulse,scatter]]){
    assert.deepEqual(light.steps,heavy.steps);
    assert.ok(light.travel>heavy.travel*1.2&&light.arm>heavy.arm*1.2);
    assert.ok(light.height>heavy.height+.03);
    assert.ok(heavy.reach>light.reach&&heavy.recovery>light.recovery+.1);
  }
});
test('baton contact follows enemy size without flattening each pilot’s arc',()=>{
  const signatures=new Set();
  for(const id of pilots){
    const {tick,b}=setup(id);
    b.g.gasBattle=b;b.mode='combat';
    const k=b.kit={tool:0};
    for(let i=0;i<80;i++)tick(8);
    assert.equal(b.g.crewStep.track,null);
    for(const speed of [8,0]){
      for(let i=0;i<72;i++)tick(speed);
      function pass(height){
        return [.455,.515,.56].map(u=>{
          k.fx={tool:0,variant:'baton',life:1-u,duration:1,sweepTargets:[height,height,height]};
          return actor.batonTip(b.g,k)[2];
        });
      }
      const low=pass(.5),high=pass(1.35);
      assert.ok(low[1]>.59&&low[1]<.99,id+' small '+low[1]);
      assert.ok(high[1]-low[1]>.26&&high[1]<1.44,id+' large '+high[1]);
      if(speed===0){
        signatures.add(low.map(z=>Math.round(z*20)).join('/'));
        const rise=low[2]-low[0];
        if(id==='rush')assert.ok(Math.abs(rise)<.06);
        if(id==='gun'||id==='wall')assert.ok(rise<-.22);
        if(id==='well'||id==='bot')assert.ok(rise>.19);
      }
      k.fx=null;
    }
    k.meleeId='gravity';
    assert.equal(tick(8).track,null);
    k.tool=1;k.ranged='pulse';
    for(let i=0;i<80;i++)tick(8);
    assert.equal(b.g.crewStep.track.id,'pulse');
  }
  assert.equal(signatures.size,pilots.length);
});
test('each carried sprint drives both elbows on one loop and releases on aim or swap',()=>{
  const traces=[];
  for(const id of ['pulse','scatter']){
    const {tick,b}=setup('rush');
    b.g.gasBattle=b;
    const k=b.kit={tool:1,ranged:id,aimPitch:-.08};
    for(let i=0;i<90;i++)tick(8);
    const s=b.g.crewStep;
    const take=()=>suit.motion(b.g,k).take;
    const clip=take();
    assert.equal(clip.track.id,id);
    assert.ok(clip.blend>.999);
    for(const arm of ['left','right'])for(let j=0;j<3;j++)
      assert.ok(Math.abs(clip[arm][j]-clip.track[arm][j])<.0001);
    traces.push([clip.track.reach,clip.track.pitch,clip.track.knee]);
    const phase=s.phase;
    const poseAt=t=>{s.phase=t;tick(8);return take().track};
    const a=poseAt(0),z=poseAt(1-1e-7);
    for(const key of ['fold','reach','pitch','hip','knee'])assert.ok(Math.abs(a[key]-z[key])<.00001);
    s.phase=phase;
    for(let i=0;i<50;i++)tick(8,0,true,{holdAim:true});
    assert.equal(take().blend,0);
    k.ranged='lance';tick(8);
    assert.equal(take().track,undefined);
  }
  assert.notDeepEqual(traces[0],traces[1]);
});
test('each ranged loadout uses a distinct capture pair and returns to its resting pose',()=>{
  const clips=new Set();
  for(const weapon of ['pulse','scatter','heavy','echo','lance','hush','prism','nova']){
    const {b,tick}=setup('rush');
    b.g.gasBattle=b;b.mode='combat';
    const k=b.kit={tool:1,ranged:weapon==='echo'?'scatter':weapon==='heavy'?'pulse':weapon,
      echo:weapon==='echo',heavySelected:weapon==='heavy',aimPitch:-.08};
    for(let i=0;i<88;i++)tick(8);
    const pose=()=>actor.bodyPose(b.g,k).profile.take;
    assert.equal(b.g.crewStep.ranged.id,weapon);
    const cycle=pose();
    assert.equal(cycle.ready,0);
    const trace=[cycle.yaw,cycle.head,cycle.bob];
    const gaps=[];
    let peak=0;
    for(let i=0;i<180;i++){
      const firing=i>=55&&i<80;
      const duration=25/72;
      k.fx=firing?{tool:1,variant:k.ranged,life:(80-i)/72,duration,pitch:-.08}:null;
      tick(8*Math.exp(-11*(i+1)/72),0,false,{holdAim:i>=12&&i<82,fire:firing});
      const m=actor.mount(b.g,k),clip=pose();
      if(i===36)trace.push(clip.yaw,clip.lift);
      if(i===63)trace.push(clip.head,clip.right[0]);
      if(i===54)assert.ok(clip.ready>.95);
      peak=Math.max(peak,m.kick);
      gaps.push(Math.hypot(...m.arm.palmHeel.map((x,j)=>x-m.support.palmHeel[j])));
      assert.ok([...m.grip,...m.support.elbow,...m.arm.elbow].every(Number.isFinite));
    }
    clips.add(JSON.stringify(trace));
    assert.ok(peak>.05);
    assert.ok(range(gaps)<1e-6,weapon+' grip');
    assert.equal(pose().ready,0);
    assert.equal(actor.bodyPose({...b.g,first:true},k).profile,null);
  }
  assert.equal(clips.size,8);
});
test('sampling shoulders twice does not advance the springs, and the pose settles after a stop',()=>{
  const {tick,b}=setup('rush'),k={tool:1,ranged:'pulse'};
  b.g.gasBattle=b;b.mode='combat';b.kit=k;
  for(let i=0;i<60;i++)tick(8,i<48?0:Math.PI/2);
  const state=JSON.stringify(b.g.crewStep);
  const pose=()=>actor.mount(b.g,k).grip;
  assert.deepEqual(pose(),pose());
  assert.equal(JSON.stringify(b.g.crewStep),state);
  for(let i=0;i<80;i++)tick(0,Math.PI/2,false);
  const s=b.g.crewStep;
  assert.ok(Math.abs(s.arms.swing)+Math.abs(s.arms.turn)+Math.abs(s.arms.lift)<.001);
  assert.ok(s.carry<.01);
});

test('all eight pilots keep the signed suit and gait outside combat, including collection tools',()=>{
  for(const major of pilots){
    const g={fieldCrew:{major},speed:4,facing:0,yaw:0,clock:0,jump:0,stride:0};
    const p={x:0,y:0};
    for(const tool of [3,2,0,1,3]){
      const kit={tool,ranged:'pulse',module:'water'},old={...p};
      p.x+=g.speed/24;g.clock+=1/24;
      suit.advanceField(g,p,kit,old,1/24,{forward:1,side:0});
      const profile=actor.bodyPose(g,kit).profile;
      assert.equal(profile.id,major);
      assert.equal(g.crewStep.id,major);
      assert.equal(profile.loco.feet.length,2);
      assert.ok(Number.isFinite(profile.z));
      assert.equal(kit.tool,tool);
      assert.equal(g.gasBattle,undefined);
    }
    assert.doesNotThrow(()=>JSON.stringify(g));
  }
  assert.equal(suit.motion({},{}),null);
});
