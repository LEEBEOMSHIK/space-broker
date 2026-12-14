/* Authored local observations. Reservoir, vent and ambient readings can differ on one planet. */
const FieldEnvironment=(()=>{
  const materials={
    water:{name:'원수',formula:'H₂O 주성분',phase:'액체',use:'정수 → 식수'},
    liquidNitrogen:{name:'액체질소',formula:'N₂',phase:'액체',use:'분광 검출기 냉각',cryo:true},
    nitrogen:{name:'질소 기체',formula:'N₂',phase:'기체',use:'분석실의 시료관 퍼지'},
    air:{name:'혼합 대기',formula:'N₂ 78% · O₂ 21% · Ar 1%',phase:'기체',use:'분리 → 산소 비축'},
    carbon:{name:'이산화탄소',formula:'CO₂',phase:'기체',use:'재배실 탄소 공급'}
  };
  const regions={
    slo:{name:'슬로',site:'온대 강변',temperature:289,pressure:90,liquid:'water',liquidK:286,vent:'carbon',ventK:307,ambient:'air'},
    neve:{name:'네브',site:'극저온 수로',temperature:81,pressure:101.3,liquid:'liquidNitrogen',liquidK:75,vent:'nitrogen',ventK:91,ambient:'nitrogen'},
    tal:{name:'탈',site:'고압 분지',temperature:298,pressure:310,liquid:'water',liquidK:295,vent:'carbon',ventK:318,ambient:'carbon'}
  };
  const processes=[
    {name:'검출기 냉각',input:{liquidNitrogen:.5},output:'cold',product:'냉각된 검출기'},
    {name:'질소로 시료관 퍼지',input:{nitrogen:10},output:'clean',product:'퍼지된 시료관'},
    {name:'저온 분광 측정',input:{cold:1,clean:1},output:'spectra',product:'저온 분광 기록'},
    {name:'원수 정화',input:{water:1},output:'drinking',product:'식수 1 L'},
    {name:'대기에서 산소 분리',input:{air:10},output:'oxygen',product:'산소 보급분'},
    {name:'재배실에 물·탄소 공급',input:{carbon:10,drinking:1},output:'harvest',product:'재배 식량'}
  ];
  // One survey result covers one sampled source on one planet.
  const readings=new Map();
  for(const [site,region] of Object.entries(regions)){
    readings.set(region,Object.fromEntries(['liquid','vent','ambient'].map(type=>[type,{
      key:site+'/'+type,id:region[type],origin:region.name+' · '+{liquid:'수로',vent:'분출구',ambient:'대기'}[type],
      phase:type==='liquid'?'액체':'기체',temperature:type==='liquid'?region.liquidK:type==='vent'?region.ventK:region.temperature
    }])));
  }
  function reading(region,type){return readings.get(region)[type]}
  const byKey=new Map([...readings.values()].flatMap(sources=>Object.values(sources).map(s=>[s.key,s])));
  const prices={water:45,liquidNitrogen:80,nitrogen:55,air:35,carbon:50};
  function coordinates(sample){return 'X '+sample.x.toFixed(1)+' m · Y '+sample.y.toFixed(1)+' m'}
  function identified(k,sample){return Boolean(k.samples.get(sample.key)?.identified)}
  function recognizes(k,sample){
    if(identified(k,sample))return true;
    if(!k.signatureReader)return false;
    // Phase comes from the local reading; the reference matches the measured composition.
    for(const record of k.samples.values()){
      if(record.identified&&materials[record.sample.id].formula===materials[sample.id].formula)return true;
    }
    return false;
  }
  function limits(mods){return {min:mods.thermal?65:230,max:330,pressure:mods.pressure?420:150}}
  function hazards(region,mods){
    const limit=limits(mods),risks=[];
    if(region.temperature<limit.min||region.temperature>limit.max)risks.push('열 보호 한계 초과');
    if(region.pressure>limit.pressure)risks.push('외압 한계 초과');
    return risks;
  }
  function unload(k){
    for(const [sample,amount] of [[k.liquidSample,k.liquidLitres],[k.gasSample,k.gasFill*100]]){
      if(!sample||amount<=0)continue;
      const key=sample.key;
      if(!k.samples.has(key))k.samples.set(key,{sample,pending:0,identified:false});
      const record=k.samples.get(key);
      if(record.identified)k.stores[sample.id]=(k.stores[sample.id]||0)+amount;
      else record.pending+=amount;
    }
    k.liquidSample=k.gasSample=null;k.liquidLitres=k.gasFill=k.flow=0;k.intake=null;
  }
  function startAnalysis(k,key){
    const record=k.samples.get(key);
    if(k.analysis||!record||record.identified||record.pending<=0)return false;
    k.analysis={key,remaining:3};return true;
  }
  function advanceAnalysis(k,dt){
    if(!k.analysis)return false;
    k.analysis.remaining-=dt;
    if(k.analysis.remaining>1e-8)return false;
    const record=k.samples.get(k.analysis.key),id=record.sample.id;
    k.stores[id]=(k.stores[id]||0)+record.pending;
    record.identified=true;record.pending=0;k.analysis=null;return true;
  }
  function available(stores,recipe){
    return Object.entries(recipe.input).every(([id,n])=>(stores[id]||0)+1e-8>=n);
  }
  function process(stores,recipe){
    if(!available(stores,recipe))return false;
    for(const [id,n] of Object.entries(recipe.input))stores[id]=Math.max(0,stores[id]-n);
    stores[recipe.output]=(stores[recipe.output]||0)+1;return true;
  }
  return {regions,materials,limits,hazards,reading,identified,recognizes,byKey,prices,coordinates,startAnalysis,advanceAnalysis,unload,processes,available,process};
})();
