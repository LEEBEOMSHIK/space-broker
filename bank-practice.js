// Live range: the same hits, cover, shot clock and VFX as the bank, with passive reusable targets.
const BankPractice=(()=>{
  const slots=['baton','coil','moon','gravity','pulse','scatter','heavy','echo','prism','nova'];
  const details={
    baton:'전방 3.7 m를 한 번에 베어냅니다.',
    coil:'4.1 m 횡베기 · 충전되면 4.6 m 충격파가 퍼집니다. 재충전 3.2초.',
    moon:'3.45 m 안에서 두 번 베어 같은 표적을 다시 맞힙니다.',
    gravity:'앞쪽 2.15 m 지점을 내려쳐 반경 3.3 m에 피해를 줍니다.',
    pulse:'직선으로 최대 다섯 표적을 관통합니다.',
    scatter:'다섯 갈래로 퍼지며 가까운 표적에 여러 발이 맞습니다.',
    heavy:'최초 명중 지점에서 주변 두 표적으로 전기가 이어집니다.',
    echo:'넓게 다섯 발을 쏘고 0.25초 뒤 좁게 세 발이 따라갑니다.',
    prism:'세 갈래 냉기가 바닥에 남아 이동하는 적을 늦춥니다.',
    nova:'느린 구체가 닿은 자리에서 반경 2.8 m까지 폭발합니다.'
  };
  const groups=[
    {name:'단일',points:[[0,0]]},
    {name:'일렬',points:Array.from({length:5},(_,i)=>[i*1.28,0])},
    {name:'밀집',points:[[0,0],[.2,2.08],[.2,-2.08],[1.65,1.05],[1.65,-1.05],[-.85,1.21],[-.85,-1.21]]},
    {name:'이동',points:[[0,0],[1.75,0],[3.5,0]]}
  ];
  const mode=t=>t.group+'-'+t.distance;
  function start(b){
    b.practice={index:0,group:2,distance:2.6,results:new Map(),auto:false,clock:0};
    Object.assign(b.p,{x:28,y:12.5});
    Object.assign(b.g,{yaw:Math.PI/2,facing:Math.PI,footYaw:Math.PI,tilt:.62});
    b.swarm.trial=true;
    select(b,0);
  }
  function select(b,index){
    const t=b.practice,s=b.swarm,k=b.kit,id=slots[index];
    t.index=index;t.clock=0;t.pending=false;t.inFlight=[];
    // Discard the previous simulation before a new trial, including delayed echoes.
    Object.assign(s,{bolts:[],arcs:[],fields:[],sweep:null,ring:null,launch:null,hitCue:null,
      melee:0,meleeMain:BankEvents.isMelee(id),lastSound:-1});
    b.flashes=[];b.coverHits=[];b.reload=0;b.g.lensScale=1;
    k.fx=null;k.tool=s.meleeMain?0:1;k.ammo=b.supply.capacity;
    BankEvents.equip(b,id);
    if(!t.results.has(mode(t)))t.results.set(mode(t),[]);
    t.board=t.results.get(mode(t));
    b.enemies=groups[t.group].points.map(([d,lane],i)=>({
      x:b.p.x-t.distance-d,y:b.p.y+lane,type:i%2?'brine':'quartz',small:true,
      hp:999,seed:1.77*i,side:-1,age:2,yaw:0,stride:0,hit:0,attack:0,dash:0,recover:0,wet:0,phase:0
    }));
    t.cycle=BankSwarm.interval(k,s.meleeMain);
    t.cost=s.meleeMain?0:FieldKit.equipped(k,1).cost;
  }
  function attempt(b){
    const t=b.practice;
    const sample={damage:0,hits:0,targets:new Map()};
    t.inFlight.push(sample);
    return sample;
  }
  function hit(b,attack,e,power){
    const sample=attack.sample||attack.volley?.sample;
    if(!sample)return;
    sample.damage+=power;sample.hits++;
    const total=(sample.targets.get(e)||0)+power;
    sample.targets.set(e,total);
    e.readout={total,at:b.time};
  }
  function demo(b){
    const t=b.practice;t.auto=!t.auto;
    if(t.auto)select(b,0);
  }
  function step(b,input,dt){
    const t=b.practice;
    if(t.auto&&t.clock>=1.86){
      if(t.index+1===slots.length)t.auto=false;
      else select(b,t.index+1);
    }
    const fire=t.auto?t.clock===0:input.fire||t.pending;
    t.clock+=dt;
    for(const e of b.enemies){
      e.hit=Math.max(0,e.hit-dt);
      if(t.group===3){
        e.phase+=dt*(e.frostUntil>b.time?.36:1);
        e.y=b.p.y+Math.sin(e.phase*1.76)*1.68;
        e.stride=e.phase*2;
      }
    }
    b.reload=Math.max(0,b.reload-dt);
    BankSwarm.weapons(b,{fire,forward:0,side:0},dt,Math.PI);
    BankSwarm.advanceBolts(b,dt);
    // Preserve only completed attacks when the player switches during a wind-up or delayed volley.
    const s=b.swarm;
    while(t.inFlight.length){
      const sample=t.inFlight[0];
      if(s.sweep?.sample===sample||s.ring?.sample===sample||s.bolts.some(ray=>ray.volley.sample===sample))break;
      t.board[t.index]=t.inFlight.shift();
    }
    t.pending=false;
    b.kit.ammo=b.supply.capacity;
  }
  function markers(ctx,b,pt,k,path){
    ctx.save();ctx.lineCap='round';ctx.textAlign='center';ctx.font='bold '+Math.round(17*k)+'px system-ui';
    for(const e of b.enemies){
      const u=e.readout?(b.time-e.readout.at)/.86:2;
      const p=pt(e.x,e.y,1.05+.28*Math.min(1,u));
      const color=u<1?'#ffe598':'#b4ffef';
      for(let j=2;j<4;j++){
        const line=[];
        for(let i=0;i<=6;i++){
          const a=j*Math.PI/2+i*.17;
          line.push(pt(e.x+.65*Math.cos(a),e.y+.65*Math.sin(a),.035));
        }
        path(line,'#142221a3',k*3.4);path(line,color,k*1.45);
      }
      if(p&&u<1){
        ctx.globalAlpha=Math.min(1,4*(1-u));ctx.strokeStyle='#162223';ctx.lineWidth=k*4;
        ctx.fillStyle=color;
        ctx.strokeText(e.readout.total,...p);ctx.fillText(e.readout.total,...p);
        ctx.globalAlpha=1;
      }
    }
    ctx.restore();
  }
  function mount(b,keys){
    start(b);
    const t=b.practice,$=id=>document.getElementById(id),root=$('practice');
    $('helm').classList.add('practicing');
    const slot=(id,i)=>{
      const shape=GearHud.shapes[({coil:'coilBaton',heavy:'heavyPulse',echo:'scatter'})[id]||id];
      const color=BankFx.tones[id]||'205,222,226';
      return '<button data-slot="'+i+'" style="--tone:'+color+'"><kbd>'+((i+1)%10)+'</kbd>'+
        '<svg viewBox="0 0 64 32" aria-hidden="true"><path fill-rule="evenodd" d="'+shape+'"/></svg>'+
        '<span>'+BankEvents.names[id]+'</span><b>–</b></button>';
    };
    const buttons=slots.map(slot);
    root.innerHTML=`
      <section class="rack">
        <div class="rack-top"><strong>무기 연습장</strong><small>총 10종</small></div>
        <div class="rack-list">
          <div class="rack-group"><b>근접 4</b><span>1회 피해</span></div>${buttons.slice(0,4).join('')}
          <div class="rack-group"><b>원거리 6</b><span>1회 피해</span></div>${buttons.slice(4).join('')}
        </div>
        <button id="demoRun"></button>
        <a href="?scene=range">드론 시험장 · 정밀 / 저소음 ↗</a>
      </section>
      <div class="range-stage">
        <section class="targets">
          <div>${groups.map((g,i)=>'<button data-set="'+i+'">'+g.name+' '+g.points.length+'</button>').join('')}</div>
          <div><button data-dist="2.6">2.6 m</button><button data-dist="5.2">5.2 m</button></div>
          <button id="rangeClose" type="button" aria-pressed="false">동작 확대 V</button>
          <button id="resetRange" title="현재 배치의 비교 수치 지우기">↺ 초기화</button>
        </section>
        <section class="range-data">
          <div class="range-info">
            <div><strong id="rangeName"></strong><span id="rangeSpecs"></span></div>
            <p id="rangePerk"></p>
          </div>
          <div class="range-score">
            <span>맞힌 표적<b id="rangeCount"></b></span>
            <span>타격 수<b id="rangeHits"></b></span>
            <span>총 피해<b id="rangeTotal"></b></span>
          </div>
          <div class="range-command">
            <button type="button" id="rangeMotion" title="다음 근접 동작부터 전환"></button><span id="rangeHelp">숫자키로 교체　·　전지 무제한</span>
            <button id="testFire"><kbd>Space</kbd> 공격</button>
          </div>
          <i id="rangeReady"></i>
        </section>
      </div>`;
    root.hidden=false;
    const fitting=SuitRoom.mount(root,keys,t);
    const rack=root.querySelector('.rack'),list=root.querySelector('.rack-list');
    const rows=[...root.querySelectorAll('[data-slot]')],sets=[...root.querySelectorAll('[data-set]')],
      distances=[...root.querySelectorAll('[data-dist]')];
    const mark=(el,state)=>{if(el.getAttribute('aria-pressed')!==String(state))el.setAttribute('aria-pressed',String(state))};
    function text(el,v){if(el.textContent!==String(v))el.textContent=v}
    let last='';
    function refresh(){
      const id=slots[t.index],sample=t.inFlight.at(-1)||t.board[t.index];
      const token=[id,t.group,t.distance,t.auto,t.previous].join('/');
      if(token!==last){
        last=token;
        rows.forEach((row,i)=>mark(row,i===t.index));
        const row=rows[t.index],top=row.offsetTop-list.offsetTop;
        if(top<list.scrollTop)list.scrollTop=top;
        else if(top+row.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=top+row.offsetHeight-list.clientHeight;
        sets.forEach((el,i)=>mark(el,i===t.group));
        distances.forEach(el=>mark(el,Number(el.dataset.dist)===t.distance));
        $('rangeMotion').hidden=t.index>=4;
        $('rangeHelp').hidden=t.index<4;
        mark($('rangeMotion'),!t.previous);
        text($('rangeMotion'),t.previous?'M　이전 모션':'M　전용 모션');
        text($('rangeName'),BankEvents.names[id]);
        text($('rangeSpecs'),t.cycle.toFixed(2)+'초 간격　·　'+(t.cost?'전지 '+t.cost+'개':'전지 소모 없음'));
        text($('rangePerk'),details[id]);
        text($('demoRun'),t.auto?'Ⅱ 시연 정지　'+(t.index+1)+' / 10':'▷ 전체 시연　10종');
        root.style.setProperty('--active',rows[t.index].style.getPropertyValue('--tone'));
      }
      rows.forEach((row,i)=>text(row.lastElementChild,t.board[i]?.damage??'–'));
      text($('rangeTotal'),sample?.damage??'–');
      text($('rangeHits'),sample?.hits??'–');
      text($('rangeCount'),(sample?.targets.size??'–')+' / '+b.enemies.length);
      const remaining=b.swarm.meleeMain?b.swarm.melee:b.reload;
      $('rangeReady').style.transform='scaleX('+Math.max(0,1-remaining/t.cycle)+')';
    }
    function choose(i){
      keys.clear();t.auto=false;select(b,i);refresh();
    }
    function toggleDetail(){
      t.close=!t.close;
      mark($('rangeClose'),t.close);
      text($('rangeClose'),t.close?'전체 보기 V':'동작 확대 V');
    }
    root.onclick=e=>{
      const el=e.target.closest('button');if(!el)return;
      if(el.id==='rangeMotion')t.previous=!t.previous;
      else if(el.id==='rangeClose')toggleDetail();
      else if(el.id==='demoRun'){keys.clear();demo(b)}
      else if(el.id==='testFire'){t.auto=false;t.pending=true}
      else{
        if(el.id==='resetRange')t.results.delete(mode(t));
        if(el.dataset.set!==undefined)t.group=Number(el.dataset.set);
        if(el.dataset.dist)t.distance=Number(el.dataset.dist);
        choose(Number(el.dataset.slot??t.index));
      }
      refresh();$('view').focus();
    };
    function key(k,e){
      if((fitting.active||k==='b')&&(!e.repeat||k.startsWith('Arrow'))&&fitting.command(k)){
        e.preventDefault();return;
      }
      if(fitting.active||k==='b')return;
      if(e.target.closest?.('button,a')&&(k==='Enter'||k===' '))return;
      if(k===' '){
        if(!e.repeat){t.auto=false;keys.add(' ');t.pending=true}
      }else if(!e.repeat&&/^[0-9]$/.test(k))choose((Number(k)+9)%10);
      else if(!e.repeat&&k==='m'&&t.index<4)t.previous=!t.previous;
      else if(!e.repeat&&k==='v')toggleDetail();
      else if(!e.repeat&&k==='Enter'){keys.clear();demo(b)}
      else if(!e.repeat&&(k==='ArrowRight'||k==='ArrowLeft'))choose((t.index+(k==='ArrowLeft'?9:1))%10);
      else return;
      e.preventDefault();refresh();
    }
    function camera(){
      const line=t.group===1,extent=t.distance+(line?5.12:t.group===3?3.5:t.group===2?1.5:0);
      const {clientWidth:w,clientHeight:h}=root;
      if(!w||!h)return;
      const panel=rack.offsetWidth;
      // Separate camera bearing from character facing and target simulation.
      b.g.collectYaw=t.close?-.37:0;
      b.g.tilt=t.close?.205:.62;
      if(t.close){
        const d=Math.max(4.04,3.34*h/Math.max(1,w-panel));
        const x=Math.sin(.37),y=Math.cos(.37),side=.65-panel*d/(1.8*h);
        b.g.surveyEye=[b.p.x-d*x-side*y,b.p.y-d*y+side*x,PlanetSurface.height(b.p.x,b.p.y)+1.13+d*Math.tan(.205)];
        return;
      }
      const follow=Math.max(t.group===2?7.5:6.5, (extent+4.4)*.79*h/Math.max(1,w-panel));
      b.g.surveyEye=[b.p.x-extent*.5+panel/h*follow*.71,b.p.y-follow,
        PlanetSurface.height(b.p.x,b.p.y)+follow*.71+.91];
    }
    refresh();
    if(new URLSearchParams(location.search).get('close')==='1')toggleDetail();
    return {refresh,key,camera,fitting};
  }
  return {mount,start,select,step,attempt,hit,markers,demo,slots};
})();
