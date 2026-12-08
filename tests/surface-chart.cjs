const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {runInNewContext}=require('node:vm');
const SurfaceChart=runInNewContext(readFileSync(join(__dirname,'../surface-chart.js'),'utf8')+';SurfaceChart');

test('revisits, disjoint landing sites and a restored chart retain only explored ground',()=>{
  const chart=new SurfaceChart(8);
  chart.visit({x:-19,y:-4});
  chart.visit({x:22,y:-4});
  assert.equal(chart.contains({x:0,y:-4}),false);
  for(let x=-19;x<=-8;x++)chart.visit({x,y:-4});
  const restored=new SurfaceChart(8);
  restored.restore(JSON.parse(JSON.stringify([...chart.rows])));
  assert.equal(restored.contains({x:-26,y:-4}),true);
  assert.equal(restored.contains({x:-4,y:-4}),true);
  assert.equal(restored.contains({x:7,y:-4}),false);
  assert.equal(restored.contains({x:22,y:5}),false);
  assert.equal(restored.visit({x:-19,y:-4}),false);
  for(let x=-8;x<=22;x++)restored.visit({x,y:-4});
  assert.equal(restored.rows.get(-4).length,1);
  assert.equal(restored.contains({x:7,y:-4}),true);
});
