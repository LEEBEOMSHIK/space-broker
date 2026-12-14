const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {runInNewContext}=require('node:vm');

function surfaceTrial(){
  const elements=new Map(),memory=new Map(),events=new Map();
  function element(){
    return {children:[],append(child){this.children.push(child)},replaceChildren(){this.children=[]},
      setAttribute(){},getContext(){return {}},toDataURL(){return 'data:image/jpeg;base64,test'}};
  }
  const document={createElement:element,getElementById(id){
    if(!elements.has(id))elements.set(id,element());
    return elements.get(id);
  }};
  const window={addEventListener:(key,fn)=>events.set(key,fn),removeEventListener:key=>events.delete(key)};
  const localStorage={getItem:key=>memory.get(key),setItem:(key,val)=>memory.set(key,val),removeItem:key=>memory.delete(key)};
  const files=['world-assets.js','field-environment.js','surveyor.js','field-kit.js','planet.js','scout-probes.js','probe-surface.js'];
  const source=files.map(f=>readFileSync(join(__dirname,'..',f),'utf8')).join('\n');
  const trial=runInNewContext(source+'\nPlanetSurface.render=()=>{}; ProbeSurface',{document,window,localStorage,Image:class {},SceneGraphics:null});
  const scene=trial.init();
  const snapshot=()=>{events.get('pagehide')();return JSON.parse([...memory.values()][0])};
  return {scene,elements,snapshot};
}
const distance=(a,b)=>Math.hypot(...a.map((v,j)=>v-b[j]));
test('all remote probes hold station and fly onward from each surveyed site with bounded motion',()=>{
  const {scene,elements,snapshot}=surfaceTrial(),dt=.05;
  for(const [i,button] of elements.get('groundProbes').children.entries()){
    button.onclick();
    let before=snapshot().jobs[i];
    for(let sector=0;sector<3;sector++){
      const oldResults=before.results;
      let elapsed=0;
      while(before.phase!=='idle'&&elapsed<50){
        scene.advance(dt);elapsed+=dt;
        const after=snapshot().jobs[i];
        assert.ok(distance(before.pos,after.pos)<.34);
        assert.ok(distance(before.vel,after.vel)<.16);
        assert.ok(Math.abs(after.yaw-before.yaw)<1.29*dt);
        before=after;
      }
      assert.equal(before.phase,'idle','probe '+i+' sector '+sector);
      assert.equal(before.results.length,sector+1);
      assert.deepEqual(before.results.slice(0,-1),oldResults);
      if(i===2)assert.equal(before.results.reduce((sum,r)=>sum+r.litres,0),sector+1);
      const station=before.pos;
      for(let j=0;j<220;j++)scene.advance(dt);
      const held=snapshot().jobs[i];
      assert.ok(distance(station,held.pos)<.6);
      if(sector<2){
        elements.get('groundNext').onclick();
        before=snapshot().jobs[i];
        assert.deepEqual(before.pos,held.pos);
        assert.deepEqual(before.vel,held.vel);
        assert.equal(before.phase,'flying');
      }
    }
    assert.equal(elements.get('groundNext').hidden,true);
  }
});