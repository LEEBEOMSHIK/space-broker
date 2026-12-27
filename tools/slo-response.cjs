'use strict';

// Defensive inputs in the patrol benchmark only. Keep the gameplay RNG untouched.
module.exports=function createResponse(seed,missRate,log){
  let state=seed>>>0, busy=0;
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const seen=new WeakSet(),pending=[];
  function notice(tick,kind,tell,action){
    if(seen.has(tell)||(kind!=='guard'&&tick<busy))return;
    seen.add(tell);
    const delay=12+Math.floor(random()*11),miss= random()<missRate;
    const event={tick,kind,delay,miss};
    log.push(event);
    if(miss)return;
    if(kind!=='guard')busy=tick+delay+40;
    pending.push({event,action});
  }
  function apply(tick){
    for(let j=0;j<pending.length;){
      const {event,action}=pending[j];
      if(event.tick+event.delay>tick){j++;continue}
      pending.splice(j,1);
      event.applied=tick;
      event.accepted=action(tick);
    }
  }
  return {notice,apply};
};
