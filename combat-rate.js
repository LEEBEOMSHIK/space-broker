// Simulation time only. A sortie or encounter owns its own unsaved rolling window.
globalThis.CombatRate=(()=>{
  const meters=new WeakMap(),windowSeconds=3;
  function tick(owner,dt){
    let m=meters.get(owner);
    if(!m){m={time:0,hits:[],total:0};meters.set(owner,m)}
    m.time+=dt;
    while(m.hits.length&&m.time-m.hits[0].at>=windowSeconds-1e-9)
      m.total-=m.hits.shift().hp;
  }
  function hit(owner,hp,damage){
    const actual=Math.min(hp,damage);
    if(!(actual>0)||!owner)return;
    if(!meters.has(owner))tick(owner,0);
    const m=meters.get(owner),last=m.hits.at(-1);
    if(last?.at===m.time)last.hp+=actual;
    else m.hits.push({at:m.time,hp:actual});
    m.total+=actual;
  }
  function read(owner){return Math.max(0,meters.get(owner)?.total||0)/windowSeconds}
  return {tick,hit,read};
})();
