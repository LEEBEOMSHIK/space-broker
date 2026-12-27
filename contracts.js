// One immutable base choice per voyage, one manifest per destination (not per combat room).
const Contracts=(()=>{
  const storageKey='origin-orbit.risk.v1';
  const tiers={
    easy:{damage:.70,hp:.9,tell:1.25,rate:.85,supply:1.30,pay:0},
    normal:{damage:1,hp:1,tell:1,rate:1,supply:1,pay:10},
    hard:{damage:1.25,hp:1.1,tell:.95,rate:1.15,supply:.85,pay:25}
  };
  const cost={flank:1,elite:1,shortage:2,armor:2,tempo:3,drain:3,lethal:4,crown:4};
  const ids=Object.keys(cost);
  const points=list=>ids.reduce((sum,id)=>sum+(list?.includes(id)?cost[id]:0),0);
  function limit(){
    try{return Math.min(20,Math.max(0,parseInt(localStorage.getItem(storageKey),10)||0))}
    catch{return 0}
  }
  function sign(v,level,leg,list,cap){
    if(!Object.hasOwn(tiers,level)||v.difficulty&&v.difficulty!==level||
        !Array.isArray(list)||points(list)>cap||v.contracts?.[leg])return false;
    v.difficulty=level;
    (v.contracts??={})[leg]=ids.filter(id=>list.includes(id));
    return true;
  }
  function rules(v,leg=v?.leg){
    const tier=Object.hasOwn(tiers,v?.difficulty)?v.difficulty:'normal';
    const base=tiers[tier],list=v?.contracts?.[leg]||[],risk=points(list);
    const has=id=>list.includes(id);
    return {...base,tier,risk,pay:base.pay+risk*5,
      damage:base.damage*(has('lethal')?1.2:1),
      armor:has('armor')?1.25:1,rate:base.rate*(has('tempo')?1.2:1),
      supply:base.supply*(has('shortage')?.7:1),flank:has('flank'),
      elite:has('elite'),drain:has('drain'),crown:has('crown')};
  }
  // Flight only. Ease off the beginner assists as the pilot takes contracts.
  // Interpolate between risk 0, 5 and 20, retaining each contract multiplier.
  function flightRules(v,leg=v.leg){
    const r=rules(v,leg);
    if(!r.risk||r.tier==='hard')return r;
    const scale=(start,mid,end)=>r.risk<=5?start+(mid-start)*r.risk/5:mid+(end-mid)*(r.risk-5)/15;
    const base=tiers[r.tier],easy=r.tier==='easy';
    r.damage*=scale(base.damage,easy?1.03:1.10,easy?1.10:1.15)/base.damage;
    r.rate*=scale(base.rate,easy?1.06:1.08,easy?1.10:1.12)/base.rate;
    if(easy)r.hp=scale(base.hp,1,1);
    return r;
  }
  // Pay for the leg where the information was acquired. Holding an assay for a
  // high-demand port must not let a later contract reprice its hazard premium.
  function quote(v,item,price){
    if(!v?.difficulty)return price;
    const leg=item.assay?v.fights.findIndex(f=>f.reports?.includes(item.assay.key)):
      item.sold==='convoySold'||item.sold==='ruinSold'?3:0;
    if(!v.contracts?.[leg])return price;
    return Math.round(price*(100+rules(v,leg).pay)/100);
  }
  function finish(v,practice){
    if(practice||v.riskResult!=null)return;
    const cap=limit(),peak=Math.max(0,...v.fights.map((_,i)=>points(v.contracts?.[i])));
    const next=Math.min(20,peak>=cap?cap+1:cap);
    try{localStorage.setItem(storageKey,String(next));v.riskResult=next}catch{}
  }
  return {tiers,ids,cost,points,limit,sign,rules,flightRules,quote,finish};
})();
