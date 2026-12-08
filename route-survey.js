// Chart coordinates use the same orbital plane as the drifting debris field.
const RouteSurvey=(()=>{
  const sites=[
    {id:'entrance',label:'파편대 입구',x:1490,y:85},
    {id:'edge',label:'파편대 바깥길',x:2240,y:195}
  ];
  const reach=145;
  function measure(site,ship,rocks){
    if(!site||Math.hypot(ship.x-site.x,ship.y-site.y,ship.z)>reach)return null;
    let natural=0,scrap=0;
    for(const rock of rocks){
      if(Math.hypot(rock.x-site.x,rock.y-site.y,rock.z||0)>230)continue;
      if(salvageTypes[rock.type].mineral)natural++;else scrap++;
    }
    return {id:site.id,natural,scrap};
  }
  function restore(samples){
    const valid=[];
    for(const site of sites){
      const sample=samples?.[valid.length];
      if(sample?.id!==site.id||![sample.natural,sample.scrap].every(n=>Number.isSafeInteger(n)&&n>=0))break;
      valid.push({id:site.id,natural:sample.natural,scrap:sample.scrap});
    }
    return valid;
  }
  function reading(sample){return '천연 파편 '+sample.natural+'개 · 인공 잔해 '+sample.scrap+'개'}
  return {sites,reach,measure,restore,reading};
})();
