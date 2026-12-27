const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
function world(){
  const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
  const source=['deep-space','station-account','slo-route','expedition','navigation']
    .map(k=>fs.readFileSync(require.resolve('../'+k+'.js'),'utf8')).join('\n');
  const x=vm.runInNewContext(source+';({D:DeepSpace,A:StationAccount,R:SloRoute,E:Expedition,N:OrbitNav})',
    {localStorage:storage,structuredClone,initialBrokerCredits:15,Origin:{settings:{language:'ko'}},PilotInput:{label:()=> 'X'}});
  return {...x,write:a=>storage.setItem(x.A.slot,JSON.stringify(a))};
}
test('Three records need alignment. Module costs are atomic and limited to a single unlocked hull',()=>{
  const {A,write}=world(),a=A.empty();
  a.balance=a.earned=460;a.research.data=4;a.board.plates={slo:1,neve:1,tal:1};
  write(a);
  assert.equal(A.develop('C','atlas'),null);A.compare();
  assert.equal(A.develop('I','atlas'),null);assert.equal(A.develop('C','jump'),null);
  assert.equal(A.develop('C','unknown'),null);
  const v={craft:'C',journey:{launched:false}};
  A.embark(v,{});assert.equal(v.journey.fit.interstellar.length,0);
  assert.equal(A.develop('C','atlas').balance,380);
  assert.equal(A.develop('C','atlas'),null);
  assert.equal(A.develop('C','lens').research.data,2);
  A.embark(v,{});v.journey.launched=true;
  assert.equal(A.develop('C','jump').balance,0);
  A.embark(v,{});
  assert.deepEqual([...v.journey.fit.interstellar],['atlas','lens']);
  assert.equal(A.fit(A.read(),'A').interstellar.length,0);
  assert.equal(A.read().research.data,0);
  assert.deepEqual([...A.fit(A.read(),'C').interstellar],['atlas','lens','jump']);
});
test('Insufficient research cannot spend cash or unlock an alternative route',()=>{
  const {A,write}=world(),a=A.empty();a.board.matched=true;
  a.balance=a.earned=500;a.research.data=1;write(a);
  A.develop('B','atlas');assert.equal(A.develop('B','lens'),null);
  assert.equal(A.read().balance,420);
});
test('Slo landing is preserved. Solar passage has a new battle graph and cannot recursively jump',()=>{
  const {D,R,E}=world(),fit={interstellar:['atlas','lens','jump']};
  for(let i=0;i<20;i++){
    const v={journey:{sectors:0,route:R.create()}},r=v.journey.route;
    assert.equal(D.choices(r,fit).length,0);
    while(r.path.at(-1)!=='flag'){
      const id=R.current(r).next[0];r.path.push(id);r.rewards.push(r.pool[id]);
    }
    r.mode='exit';assert.equal(D.choices(r,fit).length,0);
    r.mode='map';assert.equal(D.choices(r,{}).length,0);
    assert.deepEqual([...D.choices(r,fit)],['lens','jump']);
    assert.equal(R.current(r).next[0],'slo');
    const next=E.next(v,null);next.deepLeg=true;
    assert.equal(v.journey.sectors,r.total);assert.equal(next.rewards.length,0);
    assert.equal(next.graph.flag.foes[0],4);
    assert.equal(D.choices(next,fit).length,0);
    next.path.push('flag');assert.deepEqual([...D.choices(next,fit)],['jumpEnd']);
    next.deepLeg=false;next.destination='tal';assert.equal(D.choices(next,fit).length,0);
  }
});
test('A complete sample and manual analysis precede a periodic opening. Backward, closed and stationary passes fail',()=>{
  const {D}=world(),p={x:0,y:0,a:0,vx:0,vy:0};
  let d=D.begin('lens',p,[],()=>0);
  assert.equal(D.use(d,p),false);Object.assign(p,d.fix);
  assert.match(D.readout(d,p)[1],/^X/);assert.ok(D.use(d,p));
  D.step(d,p,5);assert.equal(D.use(d,p),false);
  d=JSON.parse(JSON.stringify(d));D.step(d,p,1);assert.equal(d.stage,'analyze');
  assert.ok(D.use(d,p));assert.equal(d.stage,'parallax');
  assert.equal(D.use(d,p),false);Object.assign(p,d.baseline);
  assert.match(D.readout(d,p)[1],/^X/);assert.ok(D.use(d,p));
  Object.assign(p,d.mouth);p.x-=40;p.vx=30;
  D.step(d,p,10);assert.equal(d.stage,'trace');assert.equal(d.trace,0);
  for(let i=0;i<3;i++){
    assert.equal(D.goal(d,p).point,d.trail[i]);
    Object.assign(p,d.trail[i]);p.x-=50;p.vx=-30;
    D.step(d,p,.1);assert.equal(d.trace,i);
    p.vx=30;D.step(d,p,.1);assert.equal(d.trace,i+1);
    d=JSON.parse(JSON.stringify(d));
  }
  Object.assign(p,d.mouth);p.x-=40;p.vx=30;
  D.step(d,p,6.9);assert.equal(d.stage,'align');
  p.a=Math.PI;D.step(d,p,1);assert.equal(d.stage,'align');
  p.a=0;p.vx=-60;D.step(d,p,1);assert.equal(d.stage,'align');
  p.vx=0;D.step(d,p,1);assert.equal(d.stage,'align');
  p.vx=80;D.step(d,p,7);assert.equal(d.stage,'align');
  D.step(d,p,7);assert.equal(d.stage,'transit');
  D.step(d,p,2.7);assert.equal(d.stage,'arrived');
});
test('Legacy saved interferometers go directly to the aperture after analysis',()=>{
  const {D}=world();
  const d={kind:'lens',fix:{x:12,y:8},mouth:{x:-620,y:14},stage:'analyze',elapsed:2};
  assert.ok(D.use(d,d.fix));assert.equal(d.stage,'align');
  assert.equal(D.goal(d,d.fix).point,d.mouth);
});
test('All hulls can fly the interferometer path using their actual steering and acceleration',()=>{
  const {D,N}=world();
  const F=vm.runInNewContext(fs.readFileSync(require.resolve('../flight-craft.js'),'utf8')+';FlightCraft');
  for(const craft of F.ids)for(const seed of [.07,.33,.61,.91]){
    const drive=F.drive({craft},{limit:200,accel:160});
    const p={x:0,y:0,z:0,vx:0,vy:0,vz:0,a:0},dt=1/60;
    const d=D.begin('lens',p,[],()=>seed);
    let duration=0;
    while(d.stage!=='arrived'&&duration<120){
      const goal=D.goal(d,p).point,dist=Math.hypot(p.x-goal.x,p.y-goal.y);
      if((['seek','parallax'].includes(d.stage)&&dist<130)||d.stage==='analyze')D.use(d,p);
      const stop=['measuring','transit'].includes(d.stage)||d.stage==='align'&&!D.windowAt(d)&&dist<320;
      if(!['transit','arrived'].includes(d.stage)){
        const x=goal.x-p.x-p.vx*.21,y=goal.y-p.y-p.vy*.21;
        const steer=(v,w)=>stop||Math.abs(v)<=Math.max(8,.4*Math.abs(w))?0:Math.sign(v);
        N.vectorDrive(p,drive,steer(x,y),steer(y,x),0,dt);
        p.x+=p.vx*dt;p.y+=p.vy*dt;
      }
      D.step(d,p,dt);duration+=dt;
    }
    assert.equal(d.trace,3);assert.equal(d.stage,'arrived');
    assert.ok(duration>40&&duration<95,craft+' '+seed+' '+duration);
  }
});
test('Normal forward thrust enters the direct fix without an opening timer',()=>{
  const {D,N}=world(),p={x:0,y:0,z:0,vx:0,vy:0,vz:0,pitch:0,a:0};
  const d=D.begin('jump',p,[],()=>0);
  for(let i=0;i<600&&d.stage==='align';i++){
    N.thrust(p,{limit:210,accel:140},1,0,false,1/60,true,false);p.x+=p.vx/60;
    D.step(d,p,1/60);
  }
  assert.equal(d.stage,'transit');
});
test('Earth coordinates require a matched chart, pay once on return and leave the original usable',()=>{
  const {A,E,write}=world(),a=A.empty();
  const v={craft:'B',seconds:100,fights:[],journey:{serial:'sale',launched:true,visits:['tal'],sectors:6,route:{rewards:[]}}};
  const j=v.journey;
  j.fit=A.fit(a,'B');assert.equal(A.earthBid(v,'tal'),0);
  a.board.matched=true;write(a);j.fit=A.fit(a,'B');
  const price=A.earthBid(v,'tal');assert.equal(price,920);
  j.ending={kind:'sale',port:'tal',price};j.trades=[{port:'tal',key:A.earthKey,price}];
  assert.equal(A.earthBid(v,'slo'),0);
  v.receipt=E.report({voyage:v,assays:[]},15+price);
  assert.equal(v.receipt.sales,1);assert.equal(A.read().balance,0);
  v.completed=true;A.settle(v);A.settle(v);
  const paid=A.read();
  assert.equal(paid.balance,price);assert.equal(paid.sales,1);assert.equal(paid.board.endings.sale.price,price);
  assert.equal(A.fit(paid,'B').earthSale,false);assert.ok(paid.board.matched);
  assert.ok(A.develop('B','atlas'));
});
test('First approach is registered once for each method and has no automatic sale',()=>{
  const {A,E}=world();
  for(const [i,method] of ['lens','lens','jump'].entries()){
    const v={craft:'B',seconds:180,completed:true,fights:[],journey:{serial:'v'+i,launched:true,visits:[],sectors:7,route:{rewards:[]},earth:method}};
    E.arrive(v,'earth');E.arrive(v,'earth');
    v.receipt=E.report({voyage:v,assays:[]},15);
    assert.equal(v.receipt.visits.length,1);
    A.settle(v);A.settle(v);
  }
  const end=A.read();
  assert.equal(end.board.endings.visit.route,'lens');
  assert.equal(end.board.arrivals.lens.number,1);assert.equal(end.board.arrivals.jump.number,3);
  assert.equal(end.balance,0);assert.equal(end.sales,0);assert.equal(end.paid.length,3);
});
