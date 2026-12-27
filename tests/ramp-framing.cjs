const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs');
const files=['world-assets','field-environment','surveyor','field-kit','planet','crawler','battlefields','cabin-finish','bank-cabin'];
const code=files.map(name=>fs.readFileSync(require.resolve('../'+name+'.js'),'utf8')).join('\n');
const {cabin,world}=new Function('Image','SceneGraphics',code+
  '\nPlanetSurface.setArena(Battlefields.forLeg(3));return {cabin:BankCabin,world:PlanetSurface}')(class{},null);

test('Ramp view clears the aft bulkhead and blends back to normal without a camera cut',()=>{
  const lift=(x,y)=>cabin.clearance({p:{x,y}});
  assert.equal(lift(26,.3),0);
  assert.equal(lift(26,15.8),0);
  assert.equal(lift(34,7.8),0);
  assert.equal(lift(26,7.8),.38);
  for(let y=3;y<17;y+=.05)assert.ok(Math.abs(lift(26,y)-lift(26,y+.05))<.009);
});

test('The open hatch clears the suit throughout descent while its lintel still stops shots',()=>{
  const b={p:{},kit:{ranged:'pulse'},g:{stride:0}};
  cabin.board(b);
  Object.assign(b.cabin,{opening:true,slide:1});
  const from=[26,4,6.4],to=[26,5,6.4];
  for(const y of [4.6,5.8,6.2,6.6,7,7.4,6.6,4.6,7.8]){
    b.p.y=y;
    cabin.step(b,{forward:0,side:0},0);
    const z=world.height(26,y)+b.g.deckLift;
    // GasDefense rotates the eye around the feet. Each suit height has a different sight line.
    const follow=cabin.framing(b),lift=cabin.clearance(b),dz=follow*12.2/13.7;
    const eye=[26,y-follow*Math.cos(lift)+dz*Math.sin(lift),
      z+follow*Math.sin(lift)+dz*Math.cos(lift)-.60*(13.7-follow)/10.05];
    const faces=[];
    cabin.draw(b.cabin,eye[2],face=>faces.push(face));
    const trace=world.createCoverTrace(faces);
    for(const height of [.1,.9,1.6]){
      const point=[26,y,z+height];
      assert.equal(trace(eye,point),point,'suit obscured at y='+y+', height='+height);
    }
    if(y===4.6||y===7.8)assert.notEqual(trace(from,to),to,'lintel should be visible off the ramp');
    if(y===6.6)assert.notEqual(world.createCoverTrace(cabin.exteriorFaces())(from,to),to);
  }
});
