const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const moduleScript=(file,id)=>vm.runInNewContext(fs.readFileSync(require.resolve('../'+file),'utf8')+';'+id);
const shift=moduleScript('station-shift.js','StationShift');
const deck=vm.runInNewContext(fs.readFileSync(require.resolve('../station-deck.js'),'utf8')+';StationDeck',{StationShift:shift});
function move(s,seconds,keys,accepted=false){
  const held=new Set(keys);
  for(let i=0;i<Math.round(seconds*60);i++)deck.step(s,1/60,held,accepted);
}
test('The comm console is in reach from the spawn lane, but neither spawn nor the console permits boarding',()=>{
  const s=deck.start();
  assert.equal(deck.nearby(s),undefined);
  assert.equal(deck.board(s,true),false);
  move(s,1,['d']);
  move(s,2.2,['w']);
  move(s,.5,[]);
  assert.equal(deck.nearby(s),'radio');
  assert.equal(deck.board(s,true),false);
  move(s,2,['w','Shift']);
  assert.ok(s.p.y<1);
});
test('The pilot cannot cut through freight or enter the dock from the side',()=>{
  assert.equal(deck.clear(-12,-2,true),false);
  assert.equal(deck.clear(-3.7,.6,true),false);
  assert.equal(deck.clear(15,0,true),false);
  assert.equal(deck.clear(5.85,-2,true),false);
  assert.equal(deck.clear(8.3,-2,true),false);
  assert.equal(deck.clear(4,0,true),false);
});
test('A clearance opens the ramp but reaching the lock still requires explicit boarding input',()=>{
  const s=deck.start();
  s.p={x:7,y:-5.5};
  move(s,2,['w','Shift']);
  assert.equal(deck.nearby(s),'ramp');
  assert.equal(s.z,0);
  assert.equal(deck.board(s,true),false);
  move(s,1,['w'],true);
  assert.ok(s.z>0&&s.z<1.3);
  assert.equal(deck.board(s,true),false);
  move(s,2,['w'],true);
  assert.equal(deck.nearby(s),'board');
  assert.equal(s.slide,1);
  assert.equal(s.boarding,false);
  assert.equal(deck.board(s,false),false);
  assert.equal(deck.board(s,true),true);
  assert.equal(deck.board(s,true),false);
  move(s,6.1,['s','d'],true);
  assert.equal(s.p.x,7);
  assert.ok(s.p.y>2&&s.slide===0&&s.lift>=6);
});
test('Left stick and D-pad move, shoulder runs and the lower face button interacts',()=>{
  const pad=moduleScript('pilot-input.js','PilotInput');
  const buttons=Array.from({length:16},(_,i)=>({pressed:[0,4,15].includes(i)}));
  assert.deepEqual([...pad.actions({axes:[0,-1,0,0],buttons},'deck')].sort(),['Shift','d','e','w']);
});

test('Each cargo route starts at the supply lift, delivers under load and returns empty',()=>{
  for(const line of shift.lines){
    const sample=phase=>shift.loadAt(line,(phase+1)*line.period-line.offset);
    const pick=sample(.085),over=sample(.33),drop=sample(.59),back=sample(.82);
    assert.equal(pick.pose[0],line.a);
    assert.equal(pick.lift,1);
    assert.ok(over.pose[0]>line.a&&over.pose[0]<line.b);
    assert.equal(over.grip,1);
    assert.ok(Math.abs(drop.pose[0]-line.b)<1e-8);
    assert.equal(back.grip,0);
    assert.equal(back.lift,0);
    assert.ok(back.pose[0]>line.a&&back.pose[0]<line.b);
    let last=sample(0);
    for(let i=1;i<=line.period*60;i++){
      const next=sample(i/(line.period*60));
      assert.ok(Math.abs(next.pose[0]-last.pose[0])<.05);
      assert.ok(Math.abs(next.pose[2]-last.pose[2])<.06);
      last=next;
    }
  }
});

test('Workbenches block passage but the radio, main cargo lane and ramp remain connected',()=>{
  for(const [x,y] of shift.posts)assert.equal(deck.clear(x,y,true),false);
  const s=deck.start();
  move(s,1,['d']);move(s,2.2,['w']);move(s,.5,[]);
  assert.equal(deck.nearby(s),'radio');
  move(s,1.8,['s'],true);
  move(s,2.72,['d','Shift'],true);
  move(s,2.3,['w'],true);
  assert.equal(deck.nearby(s),'board');
});

test('The two visiting ships never replace or duplicate the active hull',()=>{
  let visitors=[];
  const station=vm.runInNewContext(fs.readFileSync(require.resolve('../station-shift.js'),'utf8')+';StationShift',{
    SceneGraphics:{build:id=>visitors.push(id)},ShipModules:{get:id=>id}
  });
  for(const craft of 'ABCDFGHIJKL'){
    visitors=[];
    station.create(craft,()=>{});
    assert.equal(new Set([...visitors,craft]).size,3);
    assert.equal(visitors.length,2);
  }
});
