// Read-only view of the field kit, also used by both landing encounters.
const GearHud=(()=>{
  const shapes={
    moon:'M3 24l14-5 2 5-14 5z M15 13l4-2 7 16-4 2z M21 15L61 2Q53 15 24 22z',
    gravity:'M3 24l38-14 3 6L6 30z M34 6l16-5 9 22-16 6z M53 2l4-1 7 19-4 2z',
    prism:'M2 11h10l5-5h18l7 7h20v4H32l-5 10H15l2-9H2z M37 5l24-3-6 7H42z M36 20h18l7 7-20-2z',
    nova:'M2 10h11l4-6h14l8 6v10l-10 2-5 7H14l2-10H2z M37 4Q52-4 62 10L49 6l-6 3z M38 24l6-4 8 3 10-4Q55 33 38 24z M43 15l7-6 8 6-8 6z',
    pulse:'M2 12h9l6-5h20l6 4h13v8H31l-3 4h-6l-2 6h-7l2-11H8l-6 3z M18 11v3h12v-3z M58 10h4v10h-4z',
    heavyPulse:'M1 11h10l5-6h21l8 4h10v12H31l-4 5H15l1-7H7l-6 3z M17 10v3h16v-3z M34 16v2h18v-2z M57 7h6v16h-6z',
    scatter:'M1 11h12l3-5h18l5 3h17v13H33l-7-3-5 9h-7l1-10H7l-6 4z M19 10l-2 6h3l2-6z M25 10l-2 6h3l2-6z M40 11v9h2v-9z M58 10h5v11h-5z',
    lance:'M2 13h11l5-3h14l7 3h23v4H39l-6 3H21l-3 7h-6l2-10H8l-6 3z M16 3h16v5H16z M35 4h3v5h-3z M56 11h4v8h-4z',
    hush:'M2 11h9l7-5h12l12 5v8H29l-7 2-2 7h-7l2-10H8l-6 3z M17 10l-2 5h3l2-5z M23 10l-2 5h3l2-5z M44 9h17v12H44z',
    baton:'M3 22l13-5 2 5-13 5z M18 15l22-8 2 6-22 8z M41 5l14-5 5 12-15 5z M46 7l1 3 8-3-1-3z',
    coilBaton:'M3 22l13-5 2 5-13 5z M18 15l20-7 2 6-20 7z M38 5l5-2 6 14-5 2z M45 3l5-2 6 14-5 2z M52 1l6-1 5 12-5 2z',
    drill:'M5 9l5-5h19l6 4v12H24l-5 9h-9l3-9H5z M11 9v7h3V9z M17 9v7h3V9z M37 9h6v10h-6z M45 8l5 1-3 10-2 1z M52 10l5 1-2 6-5 2z M59 12l5 2-6 2z'
  };
  const seconds=t=>(Math.ceil(t*10)/10).toFixed(1)+'초';
  function read(k,b){
    // The collector already has an interactive gauge in this corner.
    if(!k||k.tool===3||b?.g?.trike?.riding)return null;
    const slot=b?.swarm?.meleeMain?0:b?1:k.tool,tool=FieldKit.equipped(k,slot),id=tool.assetId;
    const wait=b?.swarm?.meleeMain?b.swarm.melee:b?b.reload:k.cooldown;
    const personal=b?.swarm?.personal;
    const name=personal?PersonalArms.slot(b,slot):slot===1&&b?.swarm&&k.echo?'잔향 산탄':b?.swarm&&id==='pulse'?'관통 펄스':tool.name;
    let count='',unit='',supply='',alert='',tone='ready';
    let state=wait>0?seconds(wait):'준비';
    let fill=1-wait/(b?.swarm?.meleeMain?(b.swarm.meleeCycle||tool.interval):b?b.cycle:tool.interval);
    if(slot===1){
      count=FieldKit.availableShots(k);unit='발';
      supply='전지 '+k.ammo+(b?.swarm?.spareCells?' · 예비 '+b.swarm.spareCells:'개')+' · '+tool.cost+'개/발';
      if(count<=5){tone='low';alert='전지 부족'}
      if(b?.mode==='intermission'&&!b.swarm?.search){
        state='정비';
        const added=Math.min(b.supply.between,b.supply.capacity-k.ammo);
        alert=added?'다음 웨이브 · 전지 +'+added:'전지 완충';
      }else if(!count){
        tone='empty';
        if(b?.swarm?.search){
          fill=0;state='부족';alert='F 근접 · 시료 '+b.supply.perCharge+'개 회수 시 전지 +1';
        }else if(b){
          fill=b.backupTime/b.supply.delay;
          state=seconds(b.supply.delay-b.backupTime);
          alert='비상 충전 중 · 전지 +'+b.supply.backup;
        }else{
          fill=0;state='부족';
          alert=k.ore?'현장 단말 → 장비에서 충전':'충전용 광석 1개 필요';
        }
      }else if(b){
        const note=b.chargeNotice;
        if(note&&b.time-note.time<1.3)alert=note.source+' · 전지 +'+note.amount;
        if(b.mode==='ready')alert='시료 '+b.supply.perCharge+'개 회수 시 전지 +1';
        if(b.swarm?.sweep)state=personal?'근접':BankEvents.names[b.swarm.sweep.id];
        if(personal?.charge)state='충전 '+Math.round(personal.charge*100)+'%';
      }
      if(b&&['won','lost'].includes(b.mode)){alert='';state='종료';fill=0}
    }else if(slot===0){
      count=wait>0?seconds(wait).slice(0,-1):'준비';unit=wait>0?'초':'';
      supply='근접  /  전지 소모 없음';state=wait>0?'회복 중':'';
    }else{
      const vein=k.fx?.vein||(k.focus?.kind==='ore'?k.focus:null);
      fill=vein?1-vein.hp/vein.max:0;
      count=Math.round(fill*100);unit='%';supply='전도성 광석 '+k.ore+'개';
      state=!vein?'광맥 탐색':!vein.hp?'완료':k.fx?.vein&&!k.fx.released?'채굴 중':'대기';
    }
    // A second press pins Vega's moving mass. Keep the input visible while
    // aiming and in flight, without taking the low-ammo warning's slot.
    if(personal&&b.mode==='combat'&&b.swarm.crew.major==='well'&&slot===1&&tone==='ready'){
      const ball=personal.shots?.find(a=>a.kind==='void'&&!a.landed);
      const lang=Math.max(0,['ko','en','ja','zh-Hans'].indexOf(globalThis.Origin?.settings?.language));
      const guide=['Space 다시 눌러 고정','Space again to anchor','Space 再入力で固定','再按 Space 固定'][lang];
      if(ball||b.swarm.clock<9)supply=globalThis.PilotInput?.format?.('wave',guide)??guide;
      if(ball?.q&&b.enemies?.some(e=>e.hp>0&&Math.hypot(e.x-ball.q.x,e.y-ball.q.y)<=ball.radius))
        state=['범위 안','In range','範囲内','范围内'][lang];
    }
    const combo=personal&&b.swarm.sweep;
    if(combo?.name){
      state=combo.last?'마무리':'연계';
      supply=(combo.stage+1)+' / '+PersonalArms.chains[combo.stroke].length+'   '+combo.name;
      if(!slot){count=String(combo.stage+1);unit='타'}
    }
    if(personal&&b.mode==='combat'){
      const last=personal.lastLink;
      if(personal.result&&b.time-personal.result.time<1.12){
        const result=personal.result;
        supply=result.hits?result.kills+' 격파 · '+(result.healed?'보호막 +'+result.healed:'궁극기 +'+Math.floor(result.bonus)+'%'):'연계기 빗나감';
      }else if(personal.counterUntil>b.time){
        supply='근접 반격 '+seconds(personal.counterUntil-b.time);
      }else if(last&&b.time-last.time<.84){
        supply=last.name+(last.cells?' +'+last.cells:'');
      }
    }
    const resonance=k.coil&&b?.swarm?.resonanceAt>b?.time?' · 공진 '+seconds(b.swarm.resonanceAt-b.time):'';
    const melee=personal?PersonalArms.slot(b,slot+2):b?.swarm&&!['won','lost'].includes(b.mode)
      ?slot===0?'R  '+BankEvents.names[BankEvents.primary(k)]+' · '+FieldKit.availableShots(k)+'발':'F  '+FieldKit.equipped(k,0).name+'  ·  '+(b.swarm.melee>0?seconds(b.swarm.melee):'준비'):'';
    return {id,name,count:String(count),unit,supply,state,alert,tone,melee:melee?melee+resonance:'',fill:Math.max(0,Math.min(1,fill))};
  }
  function linkPrompt(b){
    const s=b?.swarm,w=s?.personal;
    if(!w||b.mode!=='combat'||b.practice)return;
    const key=text=>globalThis.PilotInput?.format?PilotInput.format('wave',text):globalThis.PilotInput?.pad?PilotInput.waveHint(text):text;
    const crew=FieldCrew.roster[s.crew.major].name;
    const finish=PersonalArms.finishName(b);
    const cue=(type,button,title,left,length)=>({type,button:key(button),title,crew,
      timer:seconds(left),level:Math.max(0,Math.min(1,left/length))});
    if(w.finish)return cue('cast','Q',finish,w.finish.len-(b.time-w.finish.start),w.finish.len);
    if(PersonalArms.finishReady(b))return cue('ready','Q',finish,w.readyUntil-b.time,4);
    if(w.coolUntil>b.time)return cue('cool','Q',finish,w.coolUntil-b.time,8);
    const button=PersonalArms.nextLinkInput(b);
    if(!button)return;
    const shot=w.open.melee;
    const action=shot?(['gun','time'].includes(s.crew.major)?'눌렀다 놓기':'사격 적중'):
      (s.crew.major==='well'?'눌렀다 놓기':'근접 적중');
    return cue('next',button,action,w.open.until-b.time,2.4);
  }
  function updateLink(panel,b){
    const bar=el('linkRibbon');
    if(!bar)return;
    const personal=b?.swarm?.personal&&b.mode==='combat'&&!b.practice;
    if(personal){
      const pad=globalThis.PilotInput;
      const hint=pad?.format?pad.format('wave','F 근접 · R 전환 · H 연계 안내'):pad?.pad?pad.waveHint('F 근접 · R 전환 · H 연계 안내'):'F 근접 · R 전환 · H 연계 안내';
      if(panel.dataset.linkHint!==hint)panel.dataset.linkHint=hint;
    }else if(panel.dataset.linkHint)delete panel.dataset.linkHint;
    const p=linkPrompt(b);
    if(!p){bar.hidden=true;return}
    bar.hidden=false;
    if(bar.dataset.phase!==p.type)bar.dataset.phase=p.type;
    write('linkButton',p.button);write('linkName',p.title);
    write('linkTimer',p.type==='cast'?'발동':p.timer);
    write('linkPilot',p.crew);
    progress(bar,p.level);
  }
  function update(k,b){
    const info=read(k,b),el=id=>document.getElementById(id),panel=el('gearHud');
    if(panel.hidden===!!info)panel.hidden=!info;
    if(!info)return;
    updateLink(panel,b);
    if(panel.dataset.item!==info.id){
      panel.dataset.item=info.id;el('gearShape').setAttribute('d',shapes[info.id]);
    }
    if(panel.dataset.tone!==info.tone)panel.dataset.tone=info.tone;
    for(const key of ['name','unit','count','state','supply','alert','melee']){
      const node=el('gear'+key[0].toUpperCase()+key.slice(1));
      const text=['melee','alert'].includes(key)&&globalThis.PilotInput?.format?PilotInput.format(b?'wave':'field',info[key]):info[key];
      if(node.textContent!==text)node.textContent=text;
      if(node.hidden===!!info[key])node.hidden=!info[key];
    }
    const progress=el('gearProgress'),scale='scaleX('+info.fill.toFixed(3)+')';
    if(progress.style.transform!==scale)progress.style.transform=scale;
  }
  const el=id=>document.getElementById(id);
  function write(id,value){
    const node=el(id);
    if(node.textContent!==value)node.textContent=value;
  }
  function progress(node,amount){
    const value=Math.min(100,Math.max(0,100*amount)).toFixed(1)+'%';
    if(node.style.getPropertyValue('--level')!==value)node.style.setProperty('--level',value);
  }
  function cooldown(id,remaining,duration,active=false){
    const node=el(id+'Action');
    const status=active?'active':remaining>0?'cool':'ready';
    if(node.dataset.status!==status)node.dataset.status=status;
    progress(node,1-remaining/duration);
    write(id+'Time',active?'방어 중':remaining>0?seconds(remaining):'준비');
  }
  function wave(b,hideGuide){
    const s=b.swarm,root=el('gasHUD'),k=b.kit;
    const live=!!s&&b.mode!=='ready';
    el('waveClock').hidden=!live;
    el('waveKeys').hidden=!live||!['combat','intermission'].includes(b.mode);
    if(!s)return;
    const hit=b.impact,age=hit?b.time-hit.time:1;
    const flash=age<.38?((1-age/.38)**2).toFixed(2):'0';
    if(root.style.getPropertyValue('--hit')!==flash){
      root.style.setProperty('--hit',flash);
      root.classList.toggle('breach',!!hit?.wear);
    }
    if(root.dataset.state!==b.mode)root.dataset.state=b.mode;
    const chief=s.chief,near=BankEvents.near(b),alert=chief&&(chief.slam||chief.attack||chief.dash);
    const prompt=alert?(chief.slam||chief.rush?'evade':'block'):near?'loot':
      b.mode!=='combat'||s.notice?.until>b.time||chief?.recover||s.clock<9||s.age>=BankEvents.duration(s)?'show':'quiet';
    if(root.dataset.prompt!==prompt)root.dataset.prompt=prompt;
    root.classList.toggle('guide-off',hideGuide);
    if(!live)return;
    const sec=Math.floor(s.clock),duration=BankEvents.duration(s);
    const zone=b.slo;
    const wave=zone?zone.round:s.wave;
    write('waveIndex',zone&&!zone.active?'—':String(wave+1).padStart(2,'0'));
    write('waveTime',String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0'));
    write('waveKills',String(s.total));
    write('waveThreats',zone&&b.mode!=='combat'?'필수 '+zone.completed+' / '+SloPatrol.required:'접근 '+b.enemies.length);
    write('waveNext',b.mode==='roam'?'선택 '+zone.zones.filter(z=>z.bonus&&z.done).length+' / '+(zone.zones.length-SloPatrol.required):b.mode==='reward'?'보상 대기':b.mode==='regroup'?'재정비':b.mode==='won'?'방어 성공':b.mode==='lost'?'방어 실패':b.mode==='intermission'?'정비 '+Math.ceil(b.wait)+'초':
      s.age>=duration?'증원 종료':'증원 '+Math.ceil(duration-s.age)+'초');
    const steps=el('waveClock').querySelector('.wave-steps').children;
    for(let i=0;i<steps.length;i++){
      const stage=zone&&!zone.active?-1:wave;
      steps[i].hidden=!!zone&&i>=(zone.rounds||2);
      progress(steps[i],i<stage?1:i>stage?0:s.age/duration);
      steps[i].classList.toggle('current',i===stage);
    }
    if(chief){
      const hp=Math.max(0,chief.hp/chief.chief.hp),bar=el('bankLeader');
      const stage=chief.chief.final?(hp<=.5?2:1):0;
      write('leaderStage',stage?'보스  /  '+stage+'단계':'중보스');
      write('leaderPercent',Math.ceil(hp*100)+'%');
      bar.classList.toggle('ruptured',stage===2);
      progress(bar,hp);
    }
    if(el('waveKeys').hidden)return;
    const melee=!s.meleeMain,aux=FieldKit.equipped(k,melee?0:1);
    write('auxKey',globalThis.PilotInput?.binding?.('wave',melee?'F':'R')??(melee?'F':'R'));
    write('auxName',s.personal?PersonalArms.slot(b,melee?0:1):melee?aux.name:BankEvents.names[BankEvents.primary(k)]);
    const shape=el('auxShape');
    if(shape.dataset.item!==aux.assetId){
      shape.dataset.item=aux.assetId;shape.setAttribute('d',shapes[aux.assetId]);
    }
    cooldown('aux',melee?s.melee:b.reload,melee?s.meleeCycle||1:b.cycle||1);
    if(!melee)write('auxTime',FieldKit.availableShots(k)+'발');
    else if(k.coil&&!s.melee&&s.resonanceAt>b.time)write('auxTime','공진 '+seconds(s.resonanceAt-b.time));
    cooldown('guard',Math.max(0,(s.readyAt||0)-b.time),2.6,BankSignals.active(b));
    const band=el('ammoBand');
    band.hidden=!melee;
    if(melee)progress(band,FieldKit.availableShots(k)/Math.floor(b.supply.capacity/FieldKit.equipped(k,1).cost));
    const charge=melee?band.style.getPropertyValue('--level'):100*(1-s.melee/(s.meleeCycle||1))+'%';
    const drum=el('gearHud').style;
    if(drum.getPropertyValue('--charge')!==charge)drum.setProperty('--charge',charge);
  }
  return {read,update,shapes,wave,linkPrompt};
})();
