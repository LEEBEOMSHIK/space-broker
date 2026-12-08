const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const source = ['debris.js','route-survey.js','broker.js'].map(f=>readFileSync(join(__dirname,'..',f),'utf8')).join('\n');

function setup(saved) {
  const nodes = new Map();
  const brush = new Proxy({}, { get: (_,key) => key === 'createRadialGradient'
    ? () => ({addColorStop(){}}) : () => {} });
  function element() {
    return { hidden:true, children:[], classList:{toggle(){}}, focus(){}, setAttribute(){},
      getContext:()=>brush, replaceChildren(){this.children=[]}, append(...els){this.children.push(...els)} };
  }
  function get(id) {
    if (!nodes.has(id)) nodes.set(id,element());
    return nodes.get(id);
  }
  const document = {getElementById:get,createElement:element};
  let storage=JSON.stringify(saved);
  const sessionStorage = {getItem:()=>storage,setItem:(_,value)=>{storage=value}};
  const desk = runInNewContext(source+'\nBrokerDesk',{document,sessionStorage});
  let nearby=false;
  desk.init({canTrade:()=>nearby,message(){},refresh(){},resume(){}});
  return {desk,save:()=>JSON.parse(storage),get,approach(value){nearby=value},buttons:()=>get('offerActions').children};
}

test('the two on-site scans survive a reload and travel to the counter as one record',()=>{
  const first=setup({}), ship={x:0,y:85,z:0};
  const rocks=[{x:1490,y:4,type:2},{x:2270,y:190,type:4},{x:2300,y:180,type:3}];
  const scan=(session,x)=>session.desk.surveyRoute({...ship,x},rocks);
  first.approach(true);first.desk.open(true);
  assert.equal(first.desk.hasStock,false);assert.equal(first.buttons().length,0);
  first.desk.close();first.desk.open();assert.equal(first.get('routePlate').hidden,true);
  first.desk.close();
  assert.equal(scan(first,0),false);assert.equal(scan(first,2240),false);
  assert.equal(scan(first,1490),true);assert.equal(scan(first,1490),false);
  assert.equal(first.desk.hasStock,false);
  const second=setup(first.save());
  assert.equal(scan(second,2240),true);assert.equal(scan(second,2240),false);
  assert.equal(second.desk.credits(),15);assert.equal(second.desk.hasStock,true);
  second.approach(true);second.desk.open(true);second.buttons()[0].onclick();
  assert.deepEqual(second.get('offerMeta').children.slice(0,4).map(e=>e.textContent),
    ['파편대 입구','천연 파편 1개 · 인공 잔해 0개','파편대 바깥길','천연 파편 0개 · 인공 잔해 2개']);
  second.buttons()[0].onclick();assert.equal(second.desk.hasStock,false);
  assert.equal(second.save().samples.length,2);assert.equal(second.desk.credits(),135);
});

for (const [record,price,saved] of [
  ['슬로 항로 파편대 관측 기록',120,{samples:[{id:'entrance',natural:2,scrap:1},{id:'edge',natural:1,scrap:0}]}],
  ['푸른 점의 관측 구역',95,{sold:true,source:'relay',compared:true}],
  ['지표 수계 보고서',65,{sold:true,field:true}]
]) test(record+' requires a visit, a proposal and a single confirmed sale',()=>{
  const {desk,approach,buttons}=setup(saved),original=desk.credits();
  const find=name=>buttons().find(button=>button.textContent===name);
  desk.open();
  assert.ok(!buttons().some(b=>/제시|Cr에 판매/.test(b.textContent)));
  desk.close();desk.open(true);assert.equal(desk.active,false);
  approach(true);desk.open(true);find(record+' 제시').onclick();
  find('이번에는 보관하기').onclick();assert.equal(desk.credits(),original);
  find(record+' 제시').onclick();
  const confirm=find(price+' Cr에 판매');
  approach(false);confirm.onclick();assert.equal(desk.credits(),original);
  approach(true);confirm.onclick();confirm.onclick();
  assert.equal(desk.credits(),original+price);
  assert.ok(!find(record+' 제시'));
});
