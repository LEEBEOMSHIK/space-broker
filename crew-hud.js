const CrewHud=(()=>{
  const $=id=>document.getElementById(id);
  const {ids,roster,pair}=FieldCrew;
  const emblem=id=>'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="'+CrewArt.paths[id]+'"/></svg>';
  const image=id=>'<img alt="" src="'+CrewArt.portrait(id)+'">';
  function secondText(a,mission){
    if(a.id!=='well'||!(mission.patrol||mission.away))return CrewArts.specs[a.id][3];
    const gain=mission.patrol?CrewArts.repelGain(mission.tier):3;
    return (mission.patrol?'2':'1.6')+'초간 밀쳐내기 · 두 번째와 세 번째 적마다 보호막 +'+gain+
      ' · 쇄파 1회 상쇄 시 +8 · 2체 이상 밀면 4초 안에 받은 강타 1회 피해 절반 감소(최대 9)';
  }
  function skillText(a,{patrol,away,tier}){
    if(a.id==='rush'&&(patrol||away&&tier&&tier!=='easy')){
      return '전방 5 m 돌파. 0.85초 안에 받는 첫 공격 피해 +40%.'+
        (tier==='hard'?' 2.4초 안에 다시 돌파하면 보호막 1 소모, 1.25초간 첫 피격 피해 +75%.':' 반전 보법으로 이탈할 수 있다.');
    }
    if(a.id==='time'&&(patrol||away))return '강화 베기·잔상·귀환 원반 적중 후 4초간 충전. 장판·강타·돌진 직전 0.32초 안에 안전한 쪽으로 움직이면 최대 3 m 도약.';
    if(a.id==='bot'&&(patrol||away)&&FieldCrew.droneCosts[tier]){
      const costs=FieldCrew.droneCosts[tier].join('/');
      const armor=patrol&&tier!=='easy'?(tier==='hard'?' 보스':' 최종 보스')+' 장갑이 닫히면 쌍발 중 한 발만 관통.':'';
      const recovery=tier==='normal'?' 시료로 비상 보호막 충전 시 지원 1개는 효율 50%, 2개 이상은 충전 중단.':'';
      return a.desc+' 지원 기술 1/2/3개 가동 중 피격 시 보호막 '+costs+' 추가 소모. 방어 성공 시 소모 없음.'+recovery+armor;
    }
    if(!patrol)return a.desc;
    if(a.id==='matter')return '석영 처치 후 결정 폭발, 그 외에는 서리 지대. 피격 시 보호막 최대 2 추가 소모.';
    if(a.id==='life')return '2체당 보호막 +2. 감염이나 생명 고리 적중 후 보스의 복합 공격 예고에 맞춰 움직이면 가속과 쇄파 차단 1회.';
    return a.desc;
  }
  const missionFor=b=>({patrol:!!(b.patrol||b.slo),away:b.swarm.leg>0,tier:b.slo?.difficulty??b.rules?.tier??b.patrolLevel});
  let menu;
  function open(b,finish){
    const c=b.swarm.crew;
    menu={...pair(c.major,c.minor),finish,personal:!!b.swarm.personal,...missionFor(b),
      roster:b.stationRoster||ids,ranks:b.stationWeapons};
    const el=$('crewManifest');
    el.hidden=false;
    el.innerHTML=`<div class="crewSheet">
      <div class="crewBanner">✦　출격 대원　 /　${b.kit.region.name}　✦</div>
      <div class="crewList">${ids.map(id=>`<button type="button" data-pilot="${id}" style="--tone:${roster[id].color}">${image(id)}
        <span><b>${roster[id].name}</b><small>${roster[id].role}</small></span></button>`).join('')}</div>
      <div id="crewProfile"></div>
      <div id="crewFoot"><span id="crewHelp"></span><button id="crewCancel" type="button">취소</button><button id="crewAccept" type="button">출격 준비 완료</button></div>
    </div>`;
    el.querySelectorAll('[data-pilot]').forEach(btn=>{
      btn.disabled=!menu.roster.includes(btn.dataset.pilot);
      if(btn.disabled)btn.querySelector('small').textContent=StationWorks.requirement(btn.dataset.pilot);
      btn.onclick=()=>select(btn.dataset.pilot);
    });
    $('crewCancel').onclick=()=>commit(false);
    $('crewAccept').onclick=()=>commit(true);
    render();hints();
  }
  function select(id){
    if(menu.minor===id)menu.minor=menu.major;
    menu.major=id;render();
  }
  function minor(step){
    const pool=menu.roster.filter(id=>id!==menu.major);
    menu.minor=pool[(pool.indexOf(menu.minor)+step+pool.length)%pool.length];render();
  }
  function hints(){
    const pad=PilotInput.pad;
    const msg=pad?'↕ 대원　↔ 부전공　'+PilotInput.buttons[0]+' 확정　'+PilotInput.buttons[1]+' 취소':'W S 대원　 A D 부전공　 Enter 확정　 Esc 취소';
    if($('crewHelp').textContent!==msg)$('crewHelp').textContent=msg;
  }
  function render(){
    const a=roster[menu.major],d=roster[menu.minor],panel=$('crewProfile');
    $('crewManifest').querySelectorAll('[data-pilot]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.pilot===a.id)));
    const spec=CrewArts.specs[a.id],weapons=menu.personal&&PersonalArms.specs[a.id].map((s,i)=>{
      const rank=menu.ranks?.[a.id]?.[i];return rank?s+' +'+rank:s;
    });
    panel.style.setProperty('--tone',a.color);
    panel.innerHTML=`<div class="crewBio">${image(a.id)}<div><small>주전공　 /　 ${a.role}</small><b>${a.name}</b><p>“${a.line}”</p></div></div>
      <div class="crewSpec"><strong>${emblem(a.id)}${a.skill} <small>${a.cd}초</small></strong><p>${skillText(a,menu)}</p>
        <p class="crewEvolve">✦ 진화　${a.mastery}</p>
        ${spec?'<p><b>'+spec[0]+' · '+spec[1]+'초</b>　'+secondText(a,menu)+'</p><p><b>'+spec[2]+' · 궁극기</b>　'+spec[4]+'</p><p class="crewEvolve">'+(weapons?weapons[2]+' / '+weapons[3]:'망치　'+spec[5])+'</p>':''}</div>
      <p class="crewTrait">기본 공격　<b>${weapons?weapons[0]:CrewStroke.set[a.id].name} · ${weapons?weapons[1]:CrewStroke.set[a.id].shot}</b><br>적중 효과　<b>${a.basic}</b><br>주전공 숙련　<b>근접 Lv.${a.proficiency.melee}　원거리 Lv.${a.proficiency.ranged}</b><br>
        고유 특성　<b>${a.trait}</b></p>
      <div class="crewMinor" style="--minor:${d.color}"><button id="minorBack" aria-label="이전 부전공">‹</button>
        <div><strong>부전공　${d.role}</strong><p>${d.trait}</p></div>
        <button id="minorNext" aria-label="다음 부전공">›</button></div>`;
    $('minorBack').onclick=()=>minor(-1);$('minorNext').onclick=()=>minor(1);
  }
  function close(){
    menu=null;$('crewManifest').hidden=true;$('crewManifest').replaceChildren();
  }
  function commit(ok){
    const {major,minor,finish}=menu;close();
    finish(ok?pair(major,minor):null);
  }
  function key(k){
    if(['Escape','g'].includes(k))commit(false);
    else if(['Enter','e'].includes(k))commit(true);
    else if(['a','ArrowLeft','q'].includes(k))minor(-1);
    else if(['d','ArrowRight','u'].includes(k))minor(1);
    else if(['s','w','ArrowDown','ArrowUp','1','2'].includes(k)){
      const step=['s','ArrowDown','2'].includes(k)?1:-1;
      const pool=menu.roster;
      select(pool[(pool.indexOf(menu.major)+step+pool.length)%pool.length]);
    }
  }
  function refresh(b){
    const c=b.swarm?.crew,call=$('crewCall'),act=$('crewAction');
    call.hidden=!c||b.mode!=='ready';act.hidden=!c;
    if(!c)return;
    const a=roster[c.major],d=roster[c.minor],mission=missionFor(b);
    const master=b.swarm.run?.picks.includes('master');
    const code=[a.id,d.id,master,mission.patrol,mission.away,mission.tier,PilotInput.binding('wave','1'),PilotInput.binding('wave','V')].join('/');
    if(call.dataset.code!==code){
      call.dataset.code=code;
      call.innerHTML=image(a.id)+'<span><strong>'+a.name+'　·　'+a.role+'</strong><small>부전공　'+d.role+'</small></span><kbd>'+PilotInput.binding('wave','V')+'</kbd> 변경';
      call.style.setProperty('--tone',a.color);
      const lens=document.querySelector('.suitLens');
      if(lens){
        let face=lens.querySelector('img');
        if(!face){face=document.createElement('img');face.alt='';lens.append(face)}
        face.src=CrewArt.portrait(c.major);
      }
      act.style.setProperty('--tone',a.color);
      $('crewShape').setAttribute('d',CrewArt.paths[a.id]);
      $('crewKey').textContent=PilotInput.binding('wave','1');
      $('crewSkill').textContent=a.skill+(master?' ✦':'');
      act.title=a.name+' · '+skillText(a,mission)+' / '+d.role+' · '+d.trait;
    }
    if(a.id==='bot'){
      const title=$('crewSkill'),draw=b.mode==='combat'&&FieldCrew.droneLoad(b);
      const sharing=draw&&mission.tier==='normal'&&!b.rules?.drain&&b.kit.shield<(b.slo?35:45);
      const label=sharing?(FieldCrew.sampleCharge(b)?'시료 충전 ½':'시료 충전 중단'):
        draw&&b.kit.shield>0?'보호막 −'+draw:a.skill+(master?' ✦':'');
      if(title.textContent!==label)title.textContent=label;
    }
    if(a.id==='time'){
      const title=$('crewSkill'),ready=b.swarm.chief&&c.traceUntil>b.time&&!(c.stepReady>b.time);
      const label=ready?'도약 '+Math.ceil(c.traceUntil-b.time)+'초':a.skill+(master?' ✦':'');
      if(title.textContent!==label)title.textContent=label;
    }
    if(a.id==='rush'){
      const title=$('crewSkill');
      const risk=c.driveReady>b.time?'재돌파 '+(Math.ceil((c.driveReady-b.time)*10)/10).toFixed(1)+'초 주의':
        c.exposedUntil>b.time?'돌파 노출':a.skill+(master?' ✦':'');
      if(title.textContent!==risk)title.textContent=risk;
    }
    if(a.id==='life'){
      const delay=FieldCrew.healWait(b),title=$('crewSkill');
      const msg=delay?'회복 정지 '+Math.ceil(delay)+'초':a.skill+(master?' ✦':'');
      if(title.textContent!==msg)title.textContent=msg;
    }
    const art=CrewArts.data(b),spec=CrewArts.specs[c.major];
    let bar=$('crewPowers');
    if(!bar){
      bar=document.createElement('aside');bar.id='crewPowers';
      bar.innerHTML='<span><i></i><strong></strong><small></small></span><span><i></i><strong></strong><small></small></span>';
      act.parentNode.append(bar);
    }
    bar.hidden=!art;
    if(art){
      const cd=Math.max(0,art.next-b.time),u=art.ult;
      const special=a.id==='matter'&&art.second?(art.second.material==='quartz'?'결정 해제':'서리 해제'):art.returning?'복귀 중':art.second?.path?'복귀':art.second?.left?'방어 '+art.second.left+'회':cd?cd.toFixed(1)+'초':'준비';
      const ult=CrewArts.status(b)??(u?({rush:'돌파 '+u.lines.length+'/3',well:u.z?'수축 중':'위치 지정',wall:'방출 '+u.level+'/3',time:'복제 '+u.count+'/5'}[a.id]):art.meter>=100?'준비':Math.floor(art.meter)+'%');
      const set=(el,value)=>{if(el.textContent!==value)el.textContent=value};
      bar.style.setProperty('--tone',a.color);
      if(bar.dataset.code!==code){
        bar.title=[secondText(a,mission),...spec.slice(4)].join('  /  ');
        bar.dataset.code=code;
      }
      const brace=art.braceUntil>b.time?'완충 '+Math.ceil(art.braceUntil-b.time)+'초':spec[0];
      for(const [i,node] of [...bar.children].entries()){
        set(node.children[0],PilotInput.binding('wave',i?'u':'2'));
        set(node.children[1],i?spec[2]:brace);set(node.children[2],i?ult:special);
        node.style.setProperty('--progress',(i?u?100:art.meter:100*(1-cd/spec[1])).toFixed(1)+'%');
        node.classList.toggle('lit',!!(i?u||art.meter>=100:art.second||art.braceUntil>b.time||!cd));
      }
    }
    const wait=Math.max(0,c.ready-b.time);
    act.style.setProperty('--level',Math.max(0,100*(1-wait/a.cd)).toFixed(1)+'%');
    const status=c.active?'active':wait?'cool':'ready';
    if(act.dataset.status!==status)act.dataset.status=status;
    const timing=a.id==='well'&&b.kit.meleeId==='gravity'&&(
      c.active?(c.active.primed?'충격 저장':(b.time-c.active.start>=.35?'망치 연계':'')):
      art?.wellEnd&&!art.wellEnd.used&&b.time-art.wellEnd.time<=.68?'망치 연계':'');
    const info=(timing&&b.swarm.personal?timing.replace('망치','철퇴'):timing)|| (c.active?'발동 중':wait?(a.id==='wall'?c.charge+' · ':'')+wait.toFixed(1)+'초':a.id==='wall'?'충전 '+c.charge+'/20':a.id==='matter'?(c.last==='quartz'?'결정':'서리'):a.id==='gun'&&b.kit.ammo<3?'전지 부족':'준비');
    if($('crewWait').textContent!==info)$('crewWait').textContent=info;
  }
  return {open,close,refresh,key,hints,get opened(){return !!menu}};
})();
