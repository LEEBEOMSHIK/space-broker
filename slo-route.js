// Each edge leads to a physical waypoint in the existing Slo flight scene.
const SloRoute=(()=>{
  // Only the survey bearings and the planet are fixed in world space.
  const patrols={
    relay:[1,0,1],belt:[2,0,2,1],jet:[0,1,0,2],array:[2,1,1,2],
    convoy:[0,1,1,0,2],forge:[2,2,0,1],gate:[3,0,1,2],flag:[4],
    elite:[3,2,1,2,0],raiders:[1,0,2,1]
  };
  const items={relay:'scan',belt:'power',jet:'drive',dock:'patch',array:'laser',
    convoy:'salvo',forge:'armor',gate:'seal',wreck:'breach',lee:'ward',
    cache:'kit',rack:'overdrive',flag:'report',merchant:'barter',elite:'pierce',
    signal:'echo',raiders:'bounty',storm:'capacitor',haven:'shield'};
  function create(random=Math.random){
    const roll=n=>Math.floor(random()*n);
    function shuffle(list){
      const deck=list.slice(),out=[];
      while(deck.length>1)out.push(deck.splice(roll(deck.length),1)[0]);
      return out.concat(deck);
    }
    const boss=['B','A','C'][roll(3)],extra=roll(4);
    const pool={...items},graph={};
    if(roll(2))[pool.convoy,pool.forge]=[pool.forge,pool.convoy];
    const outer=shuffle([['jet','dock','array'],['convoy','forge']]);
    const events=shuffle([['merchant','elite'],['signal','raiders'],['storm','haven']]);
    const inner=shuffle([['wreck','lee'],['cache','rack'],...events.slice(0,extra)]);
    const layers=[['port'],['relay','belt'],...outer,['gate'],...inner,['flag'],['slo']].map(shuffle);
    const total=layers.length-2;
    // Assign distinct lanes, then wire adjacent columns. A two-way fork
    // may merge on either lane, but every stop has an inbound edge.
    for(const [depth,layer] of layers.entries()){
      const next=layers[depth+1]||[];
      const fork=layer.length===2&&next.length===2?roll(3):0;
      for(const [i,id] of layer.entries()){
        const lane=i-(layer.length-1)/2;
        let edges=next.slice();
        if(next.length===3)edges=next.slice(i,i+2);
        if(layer.length===3&&next.length===2&&i!==1)edges=[next[i/2]];
        if(fork===i+1)edges=[next[i]];
        const x=depth<=4?[0,1490,2240,3860,5200][depth]:
          depth===total+1?15000:5200+Math.round(7800*(depth-4)/(total-4));
        const y=depth===0?85:depth===1?85+150*lane:depth===2?195+90*lane:
          lane?Math.round(lane*(depth===3?960:1680)+roll(241)-120):0;
        const u=6+88*depth/(total+1);
        const v=50+lane*(layer.length===3?34:depth%2?42:57);
        const foes=shuffle(patrols[id]||[]);
        // Rotate the three fighter roles, keeping cruisers and fleet sizes intact.
        const offset=roll(3);
        for(let j=0;j<foes.length;j++)if(foes[j]<3)foes[j]=(foes[j]+offset)%3;
        graph[id]={id,depth,x,y,u,v,foes,next:edges};
      }
    }
    return {graph,total,boss,mode:'map',path:['port'],rewards:[],range:1,kills:0,level:0,streak:0,reserve:0,pool};
  }
  const current=r=>r.graph[r.path.at(-1)];
  function visible(r){
    const reachable=new Set([current(r).id]),revealed=new Set(r.path);
    let ids=[current(r).id];
    for(let i=1;ids.length;i++){
      ids=[...new Set(ids.flatMap(id=>r.graph[id].next))];
      for(const id of ids){
        reachable.add(id);
        if(i<=r.range||id==='slo')revealed.add(id);
      }
    }
    return {reachable,revealed};
  }
  function choose(r,id){
    if(r.mode!=='map'||!current(r).next.includes(id))return false;
    r.target=id;r.mode=id==='slo'?'approach':'travel';
    return true;
  }
  // Open a stationary passage towards the next leg, off the ship's drift line.
  // Check both the mouth and the approach lane against nearby debris.
  function placeExit(graph,sector,p,rocks,flat){
    const next=sector.next.map(id=>graph[id]);
    const bearing=Math.atan2(next.reduce((y,o)=>y+o.y-p.y,0),next.reduce((x,o)=>x+o.x-p.x,0));
    const speed=Math.hypot(p.vx,p.vy),radius=76;
    let best,score=-Infinity;
    for(let i=0;i<48;i++){
      const angle=bearing+i*Math.PI/24,c=Math.cos(angle),s=Math.sin(angle);
      if(speed&&(p.vx*c+p.vy*s)>.78*speed)continue;
      const length=270-52*Math.abs(s);
      let value=Math.cos(angle-bearing)-.4*Math.abs(s);
      for(const o of rocks){
        if(!flat&&Math.abs(o.z||0)>o.r+40)continue;
        const dx=o.x-p.x,dy=o.y-p.y;
        const along=Math.max(0,Math.min(length,dx*c+dy*s));
        // Check a short drift envelope, including rocks above and below the 2D plane.
        const margin=Math.min(38,Math.hypot(o.vx||0,o.vy||0)*3);
        const lane=Math.hypot(dx-along*c,dy-along*s)-o.r-margin;
        const mouth=Math.hypot(dx-length*c,dy-length*s)-o.r-margin;
        value-=Math.max(0,68-lane)*.22+Math.max(0,radius+32-mouth)*.35;
      }
      if(value>score){
        best={x:p.x+length*c,y:p.y+length*s,radius};
        score=value;
      }
    }
    return best;
  }
  // Generate only the selected corridor, after the original patrols. Leave
  // space for the gate and never drop debris directly on the ship.
  function corridor(r,b,p){
    if(!['wreck','lee','cache','rack','storm','haven','signal'].includes(r.target))return;
    const to=r.graph[r.target],dx=to.x-p.x,dy=to.y-p.y,d=Math.hypot(dx,dy);
    if(d<720)return;
    const dense=['wreck','storm'].includes(r.target),count=dense?48:['lee','haven'].includes(r.target)?16:26;
    for(let i=0;i<count;i++){
      const along=.16+.67*(i+Math.random())/count;
      const offset=(Math.random()-.5)*680+Math.sin(along*14)*105;
      const x=p.x+dx*along-dy*offset/d,y=p.y+dy*along+dx*offset/d;
      const radius=12+Math.random()*(dense?32:21);
      if(Math.hypot(x-p.x,y-p.y)<420||Math.hypot(x-to.x,y-to.y)<300||
        b.rocks.some(o=>Math.hypot(o.x-x,o.y-y)<o.r+radius+45))continue;
      b.addRock(x,y,radius,Math.floor(Math.random()*4),Math.random()*48-24);
    }
  }
  const repairs={scan:15,power:15,drive:30,laser:30,patch:50,armor:30,salvo:15,seal:20,kit:40,report:20,barter:55,pierce:15,bounty:25,shield:10};
  const dock={kit:25,surplus:15,threshold:60,guard:10};
  function reward(r,id){
    const item=r.pool[id],tune=r.graph[id].foes.length>0&&r.graph[id].depth<4;
    const level=r.level+Number(tune);
    const streak=item==='patch'?0:r.streak+Number(tune);
    // Keep the previous gains at the blockade, without earning a fourth tier.
    const bonusPower=streak>=3?40:streak===2?20:0;
    const bonusGuard=streak>=3?12:streak===2?8:0;
    const repair=repairs[item]||0;
    const has=key=>item===key||r.rewards.includes(key);
    return {level,streak,repair,bonusPower,bonusGuard,
      power:level*10+(has('power')?35:0)+bonusPower+(has('breach')?30:0)+(has('overdrive')?45:0)
        +(has('pierce')?35:0)+(has('capacitor')?20:0)+(has('bounty')?15:0)-(has('barter')?10:0),
      guard:level*5+bonusGuard+(has('ward')?10:0)+(has('patch')?dock.guard:0)
        +(has('shield')?8:0)+(has('echo')?5:0)};
  }
  function grant(r,b,p){
    const sector=r.graph[r.target];
    if(r.mode!=='fight'&&r.mode!=='travel'||!sector||p.hull<=0)return false;
    if(sector.foes.length&&(r.mode!=='fight'||b.sortie.encounter!=='clear'))return false;
    const item=r.pool[sector.id],gain=reward(r,sector.id);
    r.level=gain.level;
    r.streak=gain.streak;
    b.routePower=gain.power/100;
    b.routeGuard=gain.guard/100;
    const healed=Math.min(100-p.hull,gain.repair);
    p.hull+=healed;
    r.lastGain={...gain,healed};
    switch(item){
      case 'scan':r.range=2;break;
      case 'echo':r.range+=2;break;
      case 'drive':b.routeDrive=true;break;
      case 'laser':b.auxLaser=true;b.fireModes.laser=true;break;
      case 'patch':r.reserve=dock.kit+Math.min(dock.surplus,gain.repair-healed);break;
      case 'armor':b.routeArmor=true;break;
      case 'salvo':b.routeSalvo=true;b.fireModes.missile=true;b.missileReload=0;break;
    }
    r.kills+=b.sortie.kills;r.rewards.push(item);r.path.push(sector.id);
    b.sortie.mode='free';
    r.exit=placeExit(r.graph,sector,p,b.rocks,b.sortie.overhead);
    r.mode='exit';
    return true;
  }
  function advance(r,b,p,dt,scan,engage,previous){
    if(r.mode==='map'||r.mode==='lost')return;
    if(!p.hull){r.mode='lost';r.exit=null;return}
    if(r.mode==='approach')return;
    if(r.reserve&&p.hull<=dock.threshold){
      p.hull=Math.min(100,p.hull+r.reserve);
      r.reserve=0;
    }
    if(r.mode==='exit'){
      // Match the visible 2D footprint even while auto-levelling in depth.
      const dx=(previous?.x??p.x)-p.x,dy=(previous?.y??p.y)-p.y;
      const x=r.exit.x-p.x,y=r.exit.y-p.y;
      const u=Math.min(1,Math.max(0,(dx*x+dy*y)/(dx*dx+dy*dy||1)));
      if(Math.hypot(x-u*dx,y-u*dy)<=r.exit.radius){
        r.exit=null;r.target=null;r.mode='map';
      }
      return;
    }
    const sector=r.graph[r.target];
    if(r.mode==='travel'){
      if(Math.hypot(sector.x-p.x,sector.y-p.y,p.z)>112)return;
      // First two destinations are close enough to survey from either lane.
      // Let guidance close any lateral offset before accepting the reading.
      if(r.path.length<=2&&!scan(r.path.length))return;
      if(sector.foes.length){
        r.mode='fight';engage(sector.foes,r.boss);return;
      }
    }
    grant(r,b,p);
  }
  return {dock,create,current,visible,choose,reward,grant,advance,corridor};
})();
