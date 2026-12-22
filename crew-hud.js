const CrewHud=(()=>{
  const $=id=>document.getElementById(id);
  const {ids,roster,pair}=FieldCrew;
  const emblem=id=>'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="'+CrewArt.paths[id]+'"/></svg>';
  const image=id=>'<img alt="" src="'+CrewArt.portrait(id)+'">';
  const repelTipFor=gain=>'2초간 밀쳐내기 · 두 번째와 세 번째 적마다 보호막 '+gain+' · 쇄파 1회 상쇄 시 +8';
  const repelTip=repelTipFor('일반 +'+CrewArts.repelGain('normal')+' / 추적자 +'+CrewArts.repelGain('hard'));
  function skillText(a,patrol){
    if(!patrol)return a.desc;
    if(a.id==='matter')return '석영 처치 후 결정 폭발, 그 외에는 서리 지대. 피격 시 보호막 최대 2 추가 소모.';
    if(a.id==='rush')return '전방 5 m 돌파. 공격 돌파 중 0.85초간 첫 피격 피해 +40%. 반전 보법으로 이탈할 수 있다.';
    if(a.id==='time')return '강화 베기·잔상·귀환 원반 적중 후 4초 안에 보스 장판을 벗어날 방향으로 움직이면 최대 3 m 도약.';
    if(a.id==='life')return '2체당 보호막 +2. 감염이나 생명 고리 적중 후 보스의 복합 공격 예고에 맞춰 움직이면 가속과 쇄파 차단 1회.';
    return a.desc;
  }
  let menu;
  function open(b,finish){
    const c=b.swarm.crew;
    menu={...pair(c.major,c.minor),finish,personal:!!b.swarm.personal,patrol:!!b.patrol};
    const el=$('crewManifest');
    el.hidden=false;
    el.innerHTML=`<div class="crewSheet">
      <div class="crewBanner">✦　출격 대원　 /　${b.kit.region.name}　✦</div>
      <div class="crewList">${ids.map(id=>`<button type="button" data-pilot="${id}" style="--tone:${roster[id].color}">${image(id)}
        <span><b>${roster[id].name}</b><small>${roster[id].role}</small></span></button>`).join('')}</div>
      <div id="crewProfile"></div>
      <div id="crewFoot"><span id="crewHelp"></span><button id="crewCancel" type="button">취소</button><button id="crewAccept" type="button">출격 준비 완료</button></div>
    </div>`;
    el.querySelectorAll('[data-pilot]').forEach(btn=>btn.onclick=()=>select(btn.dataset.pilot));
    $('crewCancel').onclick=()=>commit(false);
    $('crewAccept').onclick=()=>commit(true);
    render();hints();
  }
  function select(id){
    if(menu.minor===id)menu.minor=menu.major;
    menu.major=id;render();
  }
  function minor(step){
    const pool=ids.filter(id=>id!==menu.major);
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
    const spec=CrewArts.specs[a.id],weapons=menu.personal&&PersonalArms.specs[a.id];
    panel.style.setProperty('--tone',a.color);
    panel.innerHTML=`<div class="crewBio">${image(a.id)}<div><small>주전공　 /　 ${a.role}</small><b>${a.name}</b><p>“${a.line}”</p></div></div>
      <div class="crewSpec"><strong>${emblem(a.id)}${a.skill} <small>${a.cd}초</small></strong><p>${skillText(a,menu.patrol)}</p>
        <p class="crewEvolve">✦ 진화　${a.mastery}</p>
        ${spec?'<p><b>'+spec[0]+' · '+spec[1]+'초</b>　'+(menu.patrol&&a.id==='well'?repelTip:spec[3])+'</p><p><b>'+spec[2]+' · 궁극기</b>　'+spec[4]+'</p><p class="crewEvolve">'+(weapons?weapons[2]+' / '+weapons[3]:'망치　'+spec[5])+'</p>':''}</div>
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
      select(ids[(ids.indexOf(menu.major)+step+ids.length)%ids.length]);
    }
  }
  function refresh(b){
    const c=b.swarm?.crew,call=$('crewCall'),act=$('crewAction');
    call.hidden=!c||b.mode!=='ready';act.hidden=!c;
    if(!c)return;
    const a=roster[c.major],d=roster[c.minor],pad=PilotInput.pad;
    const master=b.swarm.run?.picks.includes('master');
    const code=[a.id,d.id,master,!!b.patrol,pad&&PilotInput.buttons[2]].join('/');
    if(call.dataset.code!==code){
      call.dataset.code=code;
      call.innerHTML=image(a.id)+'<span><strong>'+a.name+'　·　'+a.role+'</strong><small>부전공　'+d.role+'</small></span><kbd>'+(pad?PilotInput.buttons[2]:'V')+'</kbd> 변경';
      call.style.setProperty('--tone',a.color);
      const lens=document.querySelector('.suitLens');
      if(lens){
        let face=lens.querySelector('img');
        if(!face){face=document.createElement('img');face.alt='';lens.append(face)}
        face.src=CrewArt.portrait(c.major);
      }
      act.style.setProperty('--tone',a.color);
      $('crewShape').setAttribute('d',CrewArt.paths[a.id]);
      $('crewKey').textContent=pad?'↑':'V';
      $('crewSkill').textContent=a.skill+(master?' ✦':'');
      act.title=a.name+' · '+skillText(a,b.patrol)+' / '+d.role+' · '+d.trait;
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
      bar.title=b.slo&&a.id==='well'?[repelTipFor('+'+CrewArts.repelGain(b.slo.difficulty)),...spec.slice(4)].join('  /  '):spec.slice(3).join('  /  ');
      for(const [i,node] of [...bar.children].entries()){
        set(node.children[0],pad?(i?'→':'↓'):(i?'3':'2'));
        set(node.children[1],spec[i?2:0]);set(node.children[2],i?ult:special);
        node.style.setProperty('--progress',(i?u?100:art.meter:100*(1-cd/spec[1])).toFixed(1)+'%');
        node.classList.toggle('lit',!!(i?u||art.meter>=100:art.second||!cd));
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
