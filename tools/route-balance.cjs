'use strict';
// Run from the project root. One JSON object per flight on stdout.
// node tools/route-balance.cjs normal 0 16 > playtest/normal.ndjson
// An isolated browser executes the real flight loop at fixed 30 Hz without rendering.
const fs=require('node:fs'),http=require('node:http'),path=require('node:path');
// --react responds to area warnings. --gap tests A alone against the observatory.
const maxLoadout=process.argv.includes('--max');
const diagonal=process.argv.includes('--diagonal');
const react=diagonal||process.argv.includes('--react');
const probe=process.argv.includes('--gap');
const single=process.argv.find(v=>v.startsWith('--boss='))?.slice(7);
if(single!==undefined&&(!/^[ABC]$/.test(single)||probe))throw Error('Use --boss=A, B or C without --gap');
const level=process.argv[2]||'normal',risk=Number(process.argv[3]||0),count=Number(process.argv[4]||16);
if(!['easy','normal','hard'].includes(level)||![0,5,10,20].includes(risk)||!Number.isInteger(count)||count<1)
  throw Error('Expected easy/normal/hard, risk 0/5/10/20, and a positive number of itineraries');
const exe=process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe';
if(!fs.existsSync(exe))throw Error('Set CHROME_PATH to your Chromium executable');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{
 const file=req.url.slice(1).split('?')[0]||'index.html';
 if(!/^(assets\/([\w-]+\/)*)?[\w-]+\.(html|jpg|png|js|glb|ogg|mp4|webp|css|json)$/.test(file)||!fs.existsSync(path.join(root,file)))return res.writeHead(404).end();
 res.setHeader('Content-type',({'.mp4':'video/mp4','.js':'text/javascript','.css':'text/css','.html':'text/html'})[path.extname(file)]||'application/octet-stream');
 if(file==='flight.js')return res.end(fs.readFileSync(path.join(root,file),'utf8')
 .replace('function hud(){','function hud(){if(window.skipUI)return;')
 .replace('function frame(now){','function frame(now){if(window.freeze)return;')
 .replace(/  requestAnimationFrame\(frame\);\s*\}\)\(\);\s*$/, `
  const blank=structuredClone(BrokerDesk.state);
  window.bench={
    restart(level,risk,k){
      $('passage').hidden=true;
      function replace(dst,src){for(const key in dst)delete dst[key];Object.assign(dst,src)}
      const clean=structuredClone(blank);replace(trip,clean.voyage);clean.voyage=trip;replace(BrokerDesk.state,clean);
      if(!Contracts.sign(trip,level,0,risk===20?Contracts.ids:risk===10?['flank','armor','shortage','lethal','elite']:risk===5?['flank','armor','shortage']:[],20))throw Error("sign");
      replace(passage,structuredClone(window.tripMap));
      trip.craft=window.shipId;keys.clear();sound=false;reset();readyVoyage();
      if(window.maxLoadout){
        // Apply the hangar's final fit without loading its training formation.
        belt.maxFit=true;driveIndex=1;belt.auxLaser=true;
        ExpeditionVessel.setCraft(belt.craft,true);
      }
      belt.fireModes={main:false,laser:true,missile:true,drone:true};
      if(belt.craft!==window.shipId||!!belt.maxFit!==window.maxLoadout||!BrokerArt.contact(belt,player)||player.hull!==100)throw Error("start");
    },
    keys,passage,trip,get cd(){return recharge},hud,get boost(){return burstTime},get paused(){return paused},get phase(){return phase},get player(){return player},get g(){return groundMotion},get belt(){return belt},advance,draw
  };
})();`));
 fs.createReadStream(path.join(root,file)).pipe(res)
}).listen(0,'127.0.0.1',main);
async function main(){
  const base='http://127.0.0.1:'+server.address().port+'/';
  const chrome=require('./test-browser.cjs').launch(exe,['--remote-debugging-pipe','--disable-extensions','--no-first-run','--mute-audio','--no-default-browser-check','--disable-background-networking','--headless=new','--lang=ko-KR','about:blank'],{windowsHide:true,stdio:['ignore','ignore','ignore','pipe','pipe']});
  let id=0,buf='',sessionId,events={};
  chrome.stdio[4].setEncoding('utf8');chrome.stdio[4].on('data',s=>{
   buf+=s;let end;
   while((end=buf.indexOf('\0'))>=0){const e=JSON.parse(buf.slice(0,end));buf=buf.slice(end+1);
   if(e.id){events[e.id](e);delete events[e.id]}
   if(e.method==='Runtime.exceptionThrown'){console.error(e.params.exceptionDetails.exception?.description);process.exitCode=1}
   }
  });
  const send=(method,params={})=>new Promise((resolve,reject)=>{
   events[++id]=e=>e.error?reject(e.error):resolve(e.result);
   chrome.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');
  });
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  async function run(expression){const e=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(e.exceptionDetails)throw Error(e.exceptionDetails.exception?.description);return e.result.value}
  try{
   const {targetId}=await send('Target.createTarget',{url:'about:blank'});
   sessionId=(await send('Target.attachToTarget',{targetId,flatten:true})).sessionId;
   await send('Page.enable');await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride',{width:1440,height:810,deviceScaleFactor:1,mobile:false});

  const init=`
  window.freeze=true;let state=7351;
  Math.random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  localStorage.setItem('origin-orbit.options.v1',JSON.stringify({language:'ko',craft:'C',sound:false}));
  `;
  await send('Page.addScriptToEvaluateOnNewDocument',{source:init});
  await send('Page.navigate',{url:base+'?scene=slo-route'});
  for(let n=0;n<190;n++){await wait(130);if(await run('!!window.bench'))break}
  await wait(600);
  await run('window.maxLoadout='+maxLoadout);
  await run('('+installPilot.toString()+')('+probe+','+react+','+diagonal+')');
  for(let k=0;k<count;k++)for(const boss of (probe?'C':single||'CAB')){
    await run("plan("+k+",'"+boss+"')");
    for(const id of (probe?'A':'ABCDFGHIJKL')){
      const row=await run("testTrip('"+level+"',"+risk+",'"+boss+"',"+k+",'"+id+"')");
      if(row.boss&&row.design!==boss)throw Error('boss mismatch');
      if(!row.ok&&row.hp)throw Error('timed out on '+[k,id,boss,row.end].join('/'));
      console.log(JSON.stringify(row));
    }
  }
  } catch(e){console.error(e);process.exitCode=1}
  finally{chrome.kill();server.close();server.closeAllConnections()}
}

// Executed in Chromium. The test driver selects reachable stops and supplies
// key inputs. Only the initial setup and HUD suppression use the test bridge.
function installPilot(probe,react,diagonal){
  for(let i=0;i<4;i++)document.querySelector('#riskScreen [data-confirm]').click();
  // Pick one legal itinerary on each generated map, alternating dock and combat.
  // The first draw is the boss. Replay only that draw for the paired comparison.
  window.plan=(k,boss)=>{
   const index=Math.floor(k/2),dock=k%2===0;
   let n=(0x5ee73b1f+Math.imul(k+1,0x9e3779b9))>>>0;
   const rnd=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
   let r,draws=0;
   do{
     if(++draws>1000)throw Error('failed to sample route length');
     let first=true;
     r=SloRoute.create(()=>first?(first=false,('BAC'.indexOf(boss)+.5)/3):rnd());
   }while(r.total!==7+index%4);
   if(r.boss!==boss)throw Error('boss draw');
   const paths=[];
   function walk(id,path){
     if(id==='slo'){if(path.includes('dock')===dock)paths.push(path);return}
     for(const next of r.graph[id].next)walk(next,path.concat(next));
   }
   walk('port',[]);
   const route=paths[Math.floor(rnd()*paths.length)];
   if(!route)throw Error('no matching itinerary');
   window.tripMap=r;
   window.itinerary=route;
   return {route,total:r.total,boss};
  };
  // Per craft: standoff distance, aim lead, acceptable angle and special range.
  const profiles={
    A:[225,.15,.28,480],
    B:[310,.07,.85,500],
    C:[265,.21,.54,485],
    D:[136,.22,.55,260],
    F:[215,.25,.34,425],
    G:[242,.13,.35,390],
    H:[487,.09,.18,760],
    I:[132,.1,3.2,225],
    J:[228,.16,.36,455],
    K:[286,.12,.25,485],
    L:[310,.18,.66,450]
  };
  window.testTrip=(level,risk,route,k,id)=>{
    window.shipId=id;
    window.skipUI=true;state=7351+k*7919;
    bench.restart(level,risk,k);
    if(bench.belt.sortie.rules.risk!==risk||bench.belt.sortie.rules.tier!==level)throw Error('difficulty');
    const seed=7351+k*7919;
    const historyLog=[];
    const routeTarget=window.itinerary;
    const progress={frame:0,hold:0,tick:0,after:0,done:false,evade:.22+.02*(k%5),
     distance:[0,30,-25,45,-40,15,-20,35,-15,10,18,-5][k%12],
     lead:[.21,.17,.28,.12,.27,.21,.15,.22,.29,.17,.235,.195][k%12],
     bias:k%3!==1,side:k%2?1:-1,delay:(k*5)%11};
    let rocks=0,combat=0;
    const b=bench.belt,update=b.update;
    b.update=function(...args){const start=bench.player.hull;update.apply(b,args);rocks+=Math.max(0,start-bench.player.hull)};
    const tap=k=>{for(const type of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(type,{key:k,bubbles:true,cancelable:true}))};
    const next=()=>{
     const s=progress,b=bench.belt,p=bench.player,r=bench.passage;
     function record(event){historyLog.push([+(s.frame/30).toFixed(3),event,r.target||r.path.at(-1),p.hull,b.sortie?.enemies.length,r.rewards.join('/'),rocks,combat,r.lastGain]);}
     const keys=bench.keys;

     if(r.mode==='lost'){s.done=true}
     if(bench.paused&&!s.done){
      const guide=document.querySelector('.pass-signal');
      if(guide){
        record('guide '+guide.dataset.stage);tap('Enter');
        if(bench.paused)throw Error('guide did not resume flight');
        return;
      }
      const node=routeTarget[r.path.length-1];
      s.exitTick=0;s.escape=0;s.avoidLeft=0;if(!s.hold)record('map');
      if(s.hold===43){
       const button=document.querySelector('.pass-option[data-stop='+node+']');if(!button)throw Error('missing '+node);button.click();record('select '+node)
      }
      if(++s.hold===45){
        tap('Enter');
        if(r.path.length===1){
          if(!bench.paused||r.mode!=='map'||!document.querySelector('.pass-signal[data-stage=story]'))throw Error('missing first commission');
          tap('Enter');
        }
        if(bench.paused||r.target!==node)throw Error('course not launched: '+node);
        s.hold=0;s.tick=0;record('go')
      }
     }else if(!s.done){

        const i=s.tick++,enc=b.sortie,prev=r.mode,kills=enc?.kills;
        keys.clear();
        if(bench.phase==='landing'){
          if(!bench.g.contact){keys.add('x');keys.add('v');if(bench.g.alt<12)keys.add('Shift')}
          if(bench.g.contact&&!s.after)record('touch');
          if(bench.g.contact&&++s.after>=30)s.done=true;
        }else if(enc.mode==='combat'&&enc.enemies.length){
          if(s.delay>0){s.delay--;if(b.craft==='A')keys.add('s')}else{
          const gap=e=>Math.hypot(e.x-p.x,e.y-p.y),wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
          const [ideal,lead,cone,special]=profiles[id];
          const dir=e=>wrap(Math.atan2(e.y-p.y+e.vy*lead*s.lead/.21,e.x-p.x+e.vx*lead*s.lead/.21)-p.a);
          const cost=e=>gap(e)+140*Math.abs(dir(e))+(e.role===3&&'HKLC'.includes(id)?-550:0)
             -(id==='F'?90*enc.enemies.filter(o=>Math.hypot(o.x-e.x,o.y-e.y)<172).length:0)
             -(id==='K'&&e.id===s.target&&b.train>0?2400:0);
          const e=enc.enemies.slice().sort((a,b)=>cost(a)-cost(b))[0],d=gap(e),boss=e.role===4;
          const pass=boss&&id==='A'&&react&&HybridFlight.passSignal(b,p,bench.cd,bench.boost);
          const aim=pass&&!pass.hold?pass.off:dir(e),err=Math.abs(aim);
          s.target=e.id;
          const inside=boss?(e.stage===2?205:245):0;
          const want=boss&&id==='A'&&react?385:boss?Math.min(inside,ideal):ideal+s.distance;
          const forward=p.vx*Math.cos(p.a)+p.vy*Math.sin(p.a);
          const speed=Math.hypot(p.vx,p.vy);
          if(err>(id==='H'?.023:.046))keys.add(aim>0?'d':'a');
          if(err<.34&&d>want)keys.add('w');
          if(!boss&&i%4===0&&speed>60){
            const danger=FlightCraft.approach(b,p);
            if(danger&&danger.time<.58){
              const o=danger.rock; s.drift=(o.x-p.x)*Math.sin(p.a)-(o.y-p.y)*Math.cos(p.a)>0?'x':'z';s.driftLeft=10;
              if(!enc.move&&danger.time<.35){keys.add(s.drift);tap('c')}
            }
          }
          if(s.driftLeft>0){keys.add(s.drift);s.driftLeft--}
          if(id==='A'){
            // Keep the cutter off the boss centreline and make space for another pass.
            if(boss&&react&&d<330&&!bench.boost&&forward>-145){keys.delete('w');keys.add('s')}
            if(err<.18&&d<440&&!b.systemWait&&!bench.boost&&!(s.stop>0))tap('h');
            const waitForGap=boss&&(probe||react)&&!HybridFlight.passSignal(b,p,bench.cd,bench.boost)?.go;
            if(!waitForGap&&err<.16&&d<480&&!bench.cd&&!bench.boost&&!(s.stop>0))tap('Shift');
            if(FlightCraft.marked(b).length){tap(' ');s.stop=6}
            if(s.stop>0||bench.boost>0&&bench.boost<.53||speed>420&&!bench.boost){keys.delete('w');keys.add('s');s.stop--}
            if(!bench.boost&&speed>200&&forward>0){keys.delete('w');keys.add('s')}
            if(!bench.boost&&speed>215&&!enc.move)tap('c');
            if(err<.29||d<160)keys.add(' ');
          }else{
            if(id==='H'&&!boss&&d<410+s.distance&&err<.5&&forward>-68)keys.add('s');
            if(id==='G'&&!boss&&speed<118&&err<.75)keys.add('w');
            if(id==='G'&&!boss&&err<.18&&d>430&&!bench.cd&&speed<100)tap('Shift');
            if(d<want+35&&forward>(id==='G'?145:62)){keys.delete('w');keys.add('s')}
            if(d<special&&err<cone&&!b.systemWait&&(id!=='B'||enc.enemies.some(o=>o.lock)||boss||i>60))tap('h');
            if(id==='C'&&b.cap===3&&err<.32)tap(' ');
            if(id==='B'||id==='I'&&d<323||(err<cone||d<145)&&d<FlightCraft.specs[id].range+65)keys.add(' ');
            if(id==='K'&&b.train>0)keys.delete(' ');
          }
          const hazard=enc.bolts.find(v=>{const dx=v.x-p.x,dy=v.y-p.y,x=v.vx-p.vx,y=v.vy-p.vy,t=-(dx*x+dy*y)/(x*x+y*y||1);return t>.065&&t<s.evade&&Math.hypot(dx+t*x,dy+t*y)<44});
          const area=enc.zones?.some(z=>z.life>0&&z.life<.44&&gap(z)<z.r+20);
          if((hazard||area)&&!enc.move?.left&&!bench.boost){
            const side=s.side>0?'x':'z';keys.add(side);tap('c');keys.delete(side);s.side*=-1;
          }
          // Circle past the Eclipse's armored bow. Citadel uses the close orbit above.
          if(boss&&e.design==='A'&&d<420&&id!=='A'){
            const side=s.bias?'x':'z';
            if(!e.defense?.open||d<145)keys.add(side);
            if(!enc.move&&!e.defense?.open&&d<245){keys.add(side);tap('c')}
          }
          // Optional counterplay probe. Use the same directional inputs as the
          // safe-lane pilot after a short delay to read the fixed warning.
          const a=boss&&react&&e.counter;
          if(a&&!a.fired&&a.duration-a.left>=s.evade){
            const yaw=Math.atan2(p.y-a.y,p.x-a.x);
            let bearing=yaw,len=a.kind==='purge'?a.outer+58:132;
            if(diagonal){
              bearing+=s.side*.87;
              len=a.kind==='purge'?a.outer+42:126;
            }
            if(a.kind==='pincer'){
              const side=Math.sin(yaw-a.heading)>=0?1:-1;
              bearing=a.heading+side*Math.PI/2;
              len=Math.max(182,Math.min(d,285));
            }
            const vx=(a.x+Math.cos(bearing)*len-p.x)*4-p.vx;
            const vy=(a.y+Math.sin(bearing)*len-p.y)*4-p.vy;
            const axial=vx*Math.cos(p.a)+vy*Math.sin(p.a),side=vy*Math.cos(p.a)-vx*Math.sin(p.a);
            for(const key of ['w','s','x','z'])keys.delete(key);
            if(Math.abs(axial)>16)keys.add(axial>0?'w':'s');
            if(Math.abs(side)>18)keys.add(side>0?'x':'z');
            if(Math.abs(side)>(diagonal&&a.kind!=='pincer'?170:400)&&!enc.move)tap('c');
          }
          // Track rotating safe sectors, then fly between collapse rings.
          if(boss&&e.design==='C'){
            for(const k of ['x','z','w','s'])keys.delete(k);
            const a=e.cast,phase=a?a.age-a.warn:0,ring=a?.ring;
            const yaw=Math.atan2(p.y-e.y,p.x-e.x);
            let bearing=yaw,len=314;
            if(a?.collapse){const f=a.collapse;bearing=f.bearing;len=(f.inner+f.outer)*.5;}
            else if(a){
              const center=a.heading+(a.rotation||0);
              bearing=center+Math.round(wrap(yaw-center)/(Math.PI*2/3))*Math.PI*2/3;
              if(a.shift||a.preview){
                 bearing=(a.shift||a.preview).bearing;
                 if(a.split&&!a.split.fired)bearing+=a.split.escape*.36;
              }
              if(ring&&!ring.fired)len=ring.inner>314?ring.inner-39:ring.outer+38;
              if(phase>=0)bearing+=a.sign*(a.shift?.18:.23);
            }
            const dx=e.x+Math.cos(bearing)*len-p.x,dy=e.y+Math.sin(bearing)*len-p.y;
            const vx=e.vx+dx*3.4-p.vx,vy=e.vy+dy*3.4-p.vy;
            const axial=vx*Math.cos(p.a)+vy*Math.sin(p.a),side=vy*Math.cos(p.a)-vx*Math.sin(p.a);
            if(Math.abs(axial)>16)keys.add(axial>0?'w':'s');
            if(Math.abs(side)>18)keys.add(side>0?'x':'z');
            if(Math.abs(side)>500&&!enc.move&&a?.shift&&!a.shift.pulses)tap('c');
          }
          if(boss){
            if(e.design!==r.boss)throw Error('boss');
            s.design=e.design;s.bossTicks=(s.bossTicks||0)+1;s.bossStage=e.stage;
            s.bossLife=e.hp;s.close=(s.close||0)+Number(!!e.defense?.open);s.bossCasts=e.cycle;
          }
        }}else if(r.mode==='exit'){
          if(!s.exitTick)s.exitTick=0;
          const dx=r.exit.x-p.x,dy=r.exit.y-p.y,d=Math.hypot(dx,dy),t=Math.max(.32,d/185);
          const yaw=Math.atan2(dy-p.vy*t,dx-p.vx*t)-p.a,aim=Math.atan2(Math.sin(yaw),Math.cos(yaw));
          if(++s.exitTick>36){
            if(Math.abs(aim)>.065)keys.add(aim>0?'d':'a');
            if(Math.abs(aim)<.5)keys.add('w');
            if(s.exitTick===37)record('steer')
          }
          if(s.exitTick===1)historyLog.push([s.frame/30,'zone',r.exit.x-p.x,r.exit.y-p.y,p.vx,p.vy,p.a]);
        }else if(r.mode==='travel'){
          const goal=r.graph[r.target],left=Math.hypot(goal.x-p.x,goal.y-p.y);
          if(i%4===0&&left>330&&!s.escape){
            const danger=FlightCraft.approach(b,p);
            if(danger&&danger.time<.85){
              const o=danger.rock;
              s.avoid=(o.x-p.x)*Math.sin(p.a)-(o.y-p.y)*Math.cos(p.a)>0?'x':'z';s.avoidLeft=16;
            }
          }
          if(left<330)s.avoidLeft=0;
          if(s.avoidLeft>0){keys.add(s.avoid);s.avoidLeft--}else keys.add('w');
          keys.add(' ');
          if(i%90===0){
            if(i>0&&left>s.previousDistance-38){
              s.escape=48;s.hop=(i/90)%2?'x':'z';
            }
            s.previousDistance=left;
          }
          if(s.escape>0){
            keys.clear();keys.add(' ');keys.add(s.hop);
            if(s.escape>25)keys.add('s');else keys.add('w');
            s.escape--;
          }
        }
        bench.trip.seconds+=1/30;
        const flag=enc?.enemies[0]?.role===4&&enc.enemies[0];
        bench.advance(1/30);
        if(flag&&flag.stage===2){
          s.phaseAt??=flag.age;
          if(flag.openerFired||flag.cast?.shift?.pulses)s.releaseAt??=flag.age;
          if(flag.pulse?.battery&&flag.pulse.at===flag.age){
            const yaw=Math.atan2(p.y-flag.y,p.x-flag.x);
            const lateral=(p.vy-flag.vy)*Math.cos(yaw)-(p.vx-flag.vx)*Math.sin(yaw);
            if(Math.cos(yaw-flag.angle)<Math.cos(.45)&&Math.abs(lateral)>100)
              s.offAxis=(s.offAxis||0)+1;
          }
        }
        if(prev==='fight')combat++;
        if(prev!==r.mode)record(r.mode);
        if(enc&&enc.kills!==kills)record('kill');

     }
     s.frame++;
    };
    for(let i=0;i<36000;i++){
     next();
     if(progress.done||!bench.player.hull)break;
    }
    const r=bench.passage,ok=historyLog.some(x=>x[1]==='touch');
    return {id,level,risk,route,k,seed,ok,probe,react,diagonal,maxFit:!!b.maxFit,
     phaseAt:progress.phaseAt,releaseAt:progress.releaseAt,offAxis:progress.offAxis||0,
     design:progress.design,routeTarget,close:progress.close||0,boss:progress.bossTicks/30||0,
     bossStage:progress.bossStage,life:progress.bossLife,casts:progress.bossCasts,stage:r.mode,hp:bench.player.hull,
     kills:r.kills+(r.mode==='lost'&&r.path.at(-1)!==r.target?(b.sortie?.kills||0):0),
     end:ok?'slo':r.target,rocks,combat:combat/30,log:historyLog}
  };
}
