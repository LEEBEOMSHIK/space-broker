// One build per landing. Persist only through the existing battle snapshot.
const FieldRun=(()=>{
  const groups=[['pulse','edge'],['ward','flux'],['pull','recycle']];
  // One counter per receiver. A delayed shot keeps the tier it had at launch.
  const receivers={
    pulse:{part:'pulse',every:4},scatter:{part:'edge',every:3},
    heavy:{part:'pull',every:3},echo:{part:'ward',every:3},
    prism:{part:'flux',every:3},nova:{part:'recycle',every:2}
  };
  function receiver(b){
    const k=b.kit;
    return k.heavySelected?'heavy':k.echo?'echo':k.ranged;
  }
  function interval(b,id){
    return id==='pulse'&&b.swarm.crew?.major==='gun'?3:receivers[id].every;
  }
  function charge(b){
    const run=b.swarm?.run;
    if(b.practice||!run?.picks.includes('sync'))return 0;
    const id=receiver(b),rule=receivers[id];
    if(!rule)return 0;
    const count=run.charges??={};
    count[id]=((count[id]||0)+1)%interval(b,id);
    if(count[id])return 0;
    run.salvos=(run.salvos||0)+1;
    if(!run.picks.includes(rule.part))return 1;
    run.evolved=(run.evolved||0)+1;
    return 2;
  }
  function offer(b,rng=Math.random){
    const s=b.swarm;
    if(!s||b.practice||b.mode!==(b.slo?'reward':'intermission')||s.wave>=3)return false;
    const run=s.run??={picks:[]};
    if(run.cleared===s.wave)return false;
    if(!run.options){
      // No duplicate modules. Prefer different disciplines while all are available.
      const open=groups.map(g=>g.filter(id=>!run.picks.includes(id)));
      const draw=g=>g[Math.floor(rng()*g.length)];
      const options=open.filter(g=>g.length).map(draw);
      while(options.length<3)options.push(draw(open.flat().filter(id=>!options.includes(id))));
      // A dedicated class evolution is offered once, after wave two.
      if(s.crew){
        // Keep one offensive and one general option. Do not reroll after a swap or reload.
        if(s.wave===0)options[2]=b.kit.meleeId==='gravity'?'aftershock':'fork';
        if(s.wave===1)options[2]='master';
        if(s.wave===2)options[1]='specialize';
        const part=receivers[receiver(b)]?.part;
        const next=run.picks.includes('sync')?part:'sync';
        if(next&&!run.picks.includes(next)&&!options.includes(next)){
          if(b.slo)options[s.wave===2?2:1]=next;
          else options.push(next);
        }
      }
      run.options=options;
      run.index=0;
    }
    return true;
  }
  function select(b,i){
    const run=b.swarm?.run;
    if(b.mode!==(b.slo?'reward':'intermission')||!Number.isInteger(i)||!run?.options?.[i])return false;
    run.picks.push(run.options[i]);
    run.cleared=b.swarm.wave;
    delete run.options;
    return true;
  }
  return {offer,select,charge,interval,receivers,receiver};
})();
