// node tools/wave-balance.cjs [number-of-pairs] > playtest/balance.json
// Same real wave ticks and inputs as the browser, without drawing. Both pilots
// compare a direct defense with a perimeter search, without reading hidden coordinates.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=['voyage','world-assets','field-environment','surveyor','field-kit','planet','crawler','battlefields','gas-forms','bank-signals','bank-events','bank-swarm','cabin-finish','bank-cabin','gas-defense'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
const math=Object.create(Math);
const {game,cabin,events,guard,kit,voyage,world,fields,regions}=new Function('Image','SceneGraphics','Math',src+'\nreturn {game:GasDefense,cabin:BankCabin,events:BankEvents,guard:BankSignals.guard,kit:FieldKit,voyage:Voyage,world:PlanetSurface,fields:Battlefields,regions:FieldEnvironment.regions}')(class{},null,math);
const compare=process.argv.includes('--compare');
// --arsenal compares pre-equipped pairs without picking up extra cells from chests.
const arsenal=process.argv.includes('--arsenal');
const pairs={moon:'prism',gravity:'nova'};
const dt=1/60;
function play(seed,loadout,cadence,useGuard,leg){
  let n=seed;
  math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
  world.setArena(fields.forLeg(leg));
  const b=game.start(6),s=b.swarm;
  cabin.board(b);
  if(leg!==undefined){
    s.leg=leg;s.form=voyage.forms[leg];b.kit.region=regions[voyage.route[leg]];
    Object.assign(b.kit.mods,{thermal:true,cryo:true,pressure:true});
  }
  const pair=pairs[loadout];
  events.prepare(b,false,pair?[loadout,pair]:[]);
  for(let i=0;i<300;i++){
    if(i===75)cabin.use(b);
    if(cabin.step(b,{forward:i<75||i>=140?1:0,side:0,run:false},dt))break;
  }
  assert.ok(b.cabin.outside);game.begin(b);
  if(pair){events.cycle(b,true);events.cycle(b,false)}
  // Sweep each flank by landmarks. Only detour once a case has been seen.
  const passed=new Set();
  const route=(loadout==='crate'||loadout==='matched'?[
    [[20,12],[14,12],[20,12],[29,13],[33,17]],
    [[16,16],[15,24],[19,21],[29,19],[33,19],[30,27]],
    [[17,18],[11,21],[15,24],[19,20],[32,20],[33,24],[36,18]],
    [[14,15],[8,16],[11,19],[14,15],[34,14],[39,12],[39,19]]
  ][leg??0]:[]).map(([x,y])=>({x,y}));

  let shots=0,blocks=0,damage=0,wear=0,dry=0,hits=0,shieldMin=100,input;
  const bySource={};
  // Count releases, not warnings. A defeat during wind-up is not an attack.
  const boss={arrival:null,defeat:null,waves:0,rushes:0,slams:0};
  b.onCue=id=>{
    if(id==='crownWave')boss.waves++;
    if(id==='crownRush')boss.rushes++;
    if(id==='slamHit')boss.slams++;
  };
  b.onPulse=()=>shots++;
  b.onGear=key=>{if(key==='deflect')blocks++};
  const evade=process.argv.includes('--evade');
  let dodge,lastKills=-1,lastTime=0;
  function pilot(){
    const p=b.p,d=e=>Math.hypot(e.x-p.x,e.y-p.y);
    const angle=e=>Math.atan2(e.y-p.y,e.x-p.x);
    const turn=e=>Math.abs(Math.atan2(Math.sin(angle(e)-b.g.facing),Math.cos(angle(e)-b.g.facing)));
    const score=e=>d(e)+.88*turn(e)-(e.chief?1.3:0);
    const enemy=b.enemies.reduce((last,e)=>!last||score(e)<score(last)?e:last,null);
    if(useGuard&&(b.surges.some(f=>!f.hit&&d({x:f.x+f.u*f.dx*f.length,y:f.y+f.u*f.dy*f.length})<2.7)||
       b.enemies.some(e=>e.small&&e.attack>0&&e.attack<.25)))guard(b);
    if(route.length){
      const nearby=events.near(b);
      if(nearby){
        if(loadout==='matched')passed.add(nearby);
        else events.take(b);
      }
      if(s.cases.every(c=>c.opened!==null||passed.has(c))||s.clock>24)route.length=0;
      else if(d(route[0])<1.3)route.shift();
    }
    const found=route.length&&s.cases.find(c=>c.found&&!passed.has(c)&&c.opened===null&&d(c)<5);
    const target=found||route[0]||enemy||b.drops.reduce((last,q)=>!last||d(q)<d(last)?q:last,null)||{x:25,y:13};
    const a=angle(target),dist=d(target),error=turn(target);
    const next={side:0,forward:0,run:false,fire:false,melee:false,holdAim:false};
    const move=k=>{next.side=-k*Math.round(Math.cos(a));next.forward=k*Math.round(Math.sin(a))};
    if(route.length||!enemy){
      if(dist>1.2)move(1);next.run=dist>5;
    }else{
      // Preserve the old input policy when replaying the 5-minute baseline.
      const sweep=loadout==='moon'?3.45:loadout==='gravity'?4.1:b.kit.coil?(compare&&!campaign?4.8:4.1):3.7;
      next.melee=dist<sweep+.25&&error<1.4;
      next.fire=dist<10&&error<.20&&(dist>sweep+.4||s.melee>.01||!!enemy.chief);
      if(dist>sweep-.35||error>.42)move(1);
      else if(s.melee>.05&&dist<3.1){move(-1);next.holdAim=true;next.run=true}
    }
    const boss=s.chief;
    if(evade&&boss?.chief.final){
      if(boss.slam&&d(boss)<6.25){
        const away=angle(boss)+Math.PI;
        next.side=-Math.round(Math.cos(away));next.forward=Math.round(Math.sin(away));
        next.run=true;next.holdAim=true;
      }else if(boss.rush&&(boss.attack||boss.dash)){
        const l=boss.line;
        if(dodge?.line!==l){
          // Pick a perpendicular escape side with space for a few steps.
          const room=sign=>{
            const x=p.x-sign*l.dy*3,y=p.y+sign*l.dx*3;
            if(!world.arena&&x>18&&x<27&&(p.y-16.5)*(y-16.5)<=0)return -9;
            const bounds=world.arena||{left:12,right:35,front:7.5,back:20.2};
            return Math.min(x-bounds.left,bounds.right-x,y-bounds.front,bounds.back-y);
          };
          dodge={line:l,sign:room(1)>room(-1)?1:-1};
        }
        const offset=(p.y-l.y)*l.dx-(p.x-l.x)*l.dy;
        const step=Math.abs(offset)<2.35?dodge.sign:0;
        next.side=step*Math.round(l.dy);next.forward=step*Math.round(l.dx);
        next.run=true;next.holdAim=true;
      }
    }
    if(leg!==undefined){
      if(lastKills!==s.total){lastKills=s.total;lastTime=s.clock}
      if(s.clock-lastTime>9&&enemy){
        next.side=b.p.x>24?1:-1;next.forward=b.p.y>17?-1:1;next.run=true;
        if(s.clock-lastTime>10.3)lastTime=s.clock;
      }
    }
    return next;
  }
  for(let i=0;i<600*60&&['combat','intermission'].includes(b.mode);i++){
    if(i%cadence===0)input=pilot();
    if(b.mode==='combat'&&!kit.availableShots(b.kit))dry+=dt;
    game.tick(b,input,dt);
    if(s.arrival&&boss.arrival===null)boss.arrival=+s.clock.toFixed(2);
    if(s.crownFall&&boss.defeat===null)boss.defeat=+s.clock.toFixed(2);
    shieldMin=Math.min(shieldMin,b.kit.shield);
    if(b.impact?.time===b.time){
      hits++;damage+=b.impact.damage;wear+=b.impact.wear;
      bySource[b.lastHit]=(bySource[b.lastHit]||0)+b.impact.damage;
    }
  }
  assert.equal(route.length,0);
  const opened=s.cases.filter(c=>c.opened!==null);
  if(loadout!=='crate')assert.equal(opened.length,0);
  for(const c of opened)assert.ok(s.reserve.includes(c.item));
  if(pair)assert.equal(events.secondary(b.kit),loadout);
  const reports=leg===undefined?[]:voyage.reports(b);
  return {evade,reports,found:s.cases.filter(c=>c.found).length,opened:opened.map(c=>c.item),leg,seed,cadence,loadout,useGuard,mode:b.mode,wave:s.wave+1,seconds:Math.round(s.clock),kills:s.total,shots,blocks,hits,damage,wear,health:b.kit.health,shieldMin,shield:b.kit.shield,durability:b.hp,dry:Math.round(dry),bySource,boss,waves:s.stats};
}
const out=[];
const campaign=process.argv.includes('--voyage');
const legs=campaign?voyage.route.map((_,i)=>i):[undefined];
for(const leg of legs)for(let i=0;i<Number(process.argv[2]||12);i++){
  const periods=campaign?[7,10,13,9]:compare?[7,10,13,7,10,13,8,9,11,12,14,15]:[7,10,13];
  const seed=(i+1)*7351,period=periods[i%periods.length];
  const loadouts=arsenal?['base',...Object.keys(pairs)]:compare&&!campaign?['base','matched','crate']:['base','crate'];
  for(const useGuard of (arsenal||compare?[true]:[true,false]))for(const loadout of loadouts)out.push(play(seed,loadout,period,useGuard,leg));
}
console.log(JSON.stringify(out,null,2));
