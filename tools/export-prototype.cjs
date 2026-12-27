// Build a portable content catalog without exporting any player saves or recordings.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const text=file=>fs.readFileSync(path.join(root,file),'utf8');
function build(){
  const files=['station-account','contracts','flight-craft','personal-arms','field-crew','frontier','voyage','field-environment'];
  const src=files.map(id=>text(id+'.js')).join('\n');
  const {A,C,F,P,H,N,V,E}=vm.runInNewContext(src+
    ';({A:StationAccount,C:Contracts,F:FlightCraft,P:PersonalArms,H:FieldCrew,N:Frontier,V:Voyage,E:FieldEnvironment})',{structuredClone});
  const tier=(track,id)=>A.access[track].findIndex(group=>group.includes(id));
  const catalog={
    version:1,
    ships:F.ids.map(id=>({id,unlock:tier('flight',id),...F.frames[id],range:F.specs[id].range,
      delay:F.specs[id].delay,portrait:'assets/orbit/portraits/'+id+'.png'})),
    crew:H.ids.map(id=>{
      const {name,role,color,skill,desc:description,cd:cooldown}=H.roster[id];
      const [melee,ranged,combo,trigger]=P.specs[id];
      return {id,unlock:tier('crew',id),name,role,color,skill,description,cooldown,melee,ranged,combo,trigger};
    }),
    planets:N.ports.map(id=>({id,...E.regions[id],...N.worlds[id],earthBid:A.earthBids[id],commission:A.orders[id].key,bonus:A.orders[id].bonus})),
    operations:Object.entries(N.missions).map(([id,[name,goal,target]])=>({id,name,goal,target})),
    devices:Object.entries(N.devices).map(([id,[name,effect,synergy]])=>({id,name,effect,synergy})),
    phenomena:Object.entries(N.phenomena).map(([planet,[name,report,effect,price]])=>({planet,name,report,effect,price})),
    materials:Object.entries(E.materials).map(([id,row])=>({id,...row})),
    encounters:V.encounters.map((row,leg)=>({leg,planet:V.route[leg],...row})),
    difficulties:Object.entries(C.tiers).map(([id,row])=>({id,...row})),
    contracts:C.ids.map(id=>({id,cost:C.cost[id]})),
    shipUpgrades:Object.entries(A.costs).map(([id,cost])=>({id,cost})),
    technologies:Object.entries(A.modules).map(([id,[price,data]])=>({id,price,data})),
    models:fs.readdirSync(path.join(root,'assets'),{recursive:true}).map(p=>p.replaceAll('\\','/'))
      .filter(p=>/\.(glb|blend)$/.test(p)&&!p.startsWith('ruan/')).sort()
      .map(p=>({path:'assets/'+p,source:p.endsWith('.blend')}))
  };
  for(const [k,n] of Object.entries({ships:11,crew:8,planets:3,difficulties:3,operations:3,devices:6})){
    assert.equal(catalog[k].length,n,k);assert.equal(new Set(catalog[k].map(x=>x.id)).size,n,k);
  }
  for(const row of [...catalog.ships,...catalog.crew])assert.ok(row.unlock>=0,row.id);
  assert.deepEqual(catalog.phenomena.map(x=>x.planet),Array.from(N.ports));
  for(const item of catalog.planets){
    for(const key of [item.ambient,item.vent,item.liquid])assert.ok(E.materials[key],key);
    assert.ok(Number.isSafeInteger(item.earthBid)&&item.earthBid>0,item.id);
    assert.ok(E.byKey.has(item.commission),item.commission);
  }
  for(const file of [...catalog.models.map(x=>x.path),...catalog.ships.map(x=>x.portrait)]){
    assert.ok(!file.includes('..')&&file.startsWith('assets/')&&fs.statSync(path.join(root,file)).size>0,file);
  }
  return JSON.parse(JSON.stringify(catalog));
}
function audit(){
  const includes=[...text('index.html').matchAll(/<(?:script|link)\b[^>]*(?:src|href)="([^"?]+)/g)].map(m=>m[1]);
  for(const p of includes)assert.ok(/^[\w./-]+$/.test(p)&&!p.includes('..')&&fs.existsSync(path.join(root,p)),p);
  return includes.length;
}
if(require.main===module){
  const catalog=build(),count=audit();
  const target=path.join(root,'handoff','OrbitCatalog.json');
  const json=JSON.stringify(catalog,null,2)+'\n';
  if(process.argv.includes('--check'))assert.equal(text('handoff/OrbitCatalog.json').replaceAll('\r\n','\n'),json,'Regenerate the catalog');
  else {fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,json)}
  console.log('Local entries:',count,'Models:',catalog.models.length,'Catalog:',target);
}
module.exports={build,audit};
