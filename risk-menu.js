const RiskMenu=(()=>{
  const $=id=>document.getElementById(id);
  const labels={
    chart:['항로 선택','Plot course','航路選択','选择航线'],
    ship:['기체 선택','Ship','機体選択','选择飞船'],
    crew:['캐릭터 선택','Character','キャラクター','选择角色'],
    shipHint:['우주전에서 사용할 기체와 전용 무장을 확인하세요.','Choose your hull and armament for space combat.','宇宙戦に使う機体と専用武装を選びます。','选择太空战使用的飞船和武器。'],
    crewHint:['착륙 후 직접 싸울 대원과 부전공을 고르세요.','Choose your ground specialist and secondary training.','着陸後に戦う隊員と副専攻を選びます。','选择登陆作战的队员与副专业。'],
    secondary:['부전공','Secondary','副専攻','副专业'],
    skill:['고유 기술','Signature','固有スキル','专属技能'],
    loadout:['전용 무기','Armament','専用武器','专属武器'],
    title:['기본 난이도','Voyage difficulty','基本難易度','基础难度'],
    select:['우주전과 행성 전투에 함께 적용됩니다. 항해 도중에는 변경할 수 없습니다.','Applies in space and on the ground for the entire voyage.','航海終了まで宇宙戦と地上戦の両方に適用されます。','整个航程内同时适用于太空战与地面战。'],
    surface:['슬로 착륙 후','Slo landing','スロ着陸後','斯洛登陆后'],
    ground:['지상전','Ground','地上戦','地面战'],
    warnings:['자유 탐사에서는 적 수와 공격 예고 시간이 같습니다.','Free roam keeps enemy counts and warning times fixed.','自由探索の敵数と予告時間は共通です。','自由探索的敌人数量和预警时间固定。'],
    patrol:['자유 탐사 · 필수 3 + 선택 2','Roam · 3 main + 2 optional','自由探索 · 必須3＋任意2','自由探索 · 必选3 + 可选2'],
    roam:['자유 탐사','Free roam','自由探索','自由探索'],
    sites:['필수 3곳의 보상을 회수하세요. 선택 2곳은 추가 보급입니다.','Secure 3 main rewards. Two optional sites offer supplies.','必須3エリアで報酬を回収。任意2エリアで補給。','领取三个必选区域的奖励。两个可选区域提供额外补给。'],
    defense:['취수장 방어 · 4웨이브','Intake defense · 4 waves','取水場防衛 · 4波','取水站防御 · 4 波'],
    assist:['피해 경감 · 회복 강화','Reduced damage · Extra recovery','被害軽減・回復強化','减伤 · 额外恢复'],
    regular:['표준 피해 · 기본 회복','Standard damage and recovery','標準ダメージ・通常回復','标准伤害与恢复'],
    adaptive:['복합 공격 · 행동 학습','Combos · Adaptive boss','複合攻撃・行動学習','组合攻击 · 行为学习'],
    easy:['항해자','Navigator','航海士','航海者'],normal:['정보상','Broker','情報屋','情报商'],hard:['추적자','Hunter','追跡者','追踪者'],
    damage:['받는 피해','Incoming damage','被ダメージ','受到伤害'],hp:['적 내구력','Enemy HP','敵の耐久力','敌人耐久'],
    rate:['공격 빈도','Attack rate','攻撃頻度','攻击频率'],tell:['공격 예고 시간','Warning time','予告時間','预警时间'],
    fleet:['우주전','Space combat','宇宙戦','太空战'],
    fire:['적 공격력','Enemy damage','敵攻撃力','敌方攻击力'],
    cooldown:['공격 대기','Cooldown','攻撃間隔','攻击冷却'],
    supply:['전지 보급량','Battery supply','電池補給','电池补给'],pay:['정보 판매 할증','Intel premium','情報売却割増','情报溢价'],
    risk:['위험도','Risk','危険度','风险'],head:['위험 계약','Risk contracts','危険契約','风险合约'],
    next:['계약 선택','Choose contracts','契約を選択','选择合约'],go:['출발 준비','Prepare launch','出発準備','准备出发'],
    back:['뒤로','Back','戻る','返回'],skip:['계약 없이 출발 준비','Proceed without contracts','契約なしで準備','无合约准备出发'],
    locked:['첫 항해 또는 순환 항해 완료 시 위험도 1 해금 · 슬로 항로 2D에서 모두 체험 가능','Finish either voyage to unlock risk 1. Try all in Slo 2D.','初航海か周回航海のクリアで危険度1解放。スロ2Dで全て体験可能。','完成首次或循环航行解锁风险1。斯洛2D可体验全部合约。'],
    test:['모의 항해 · 모든 계약 체험 가능 · 저장 및 해금 제외','Simulation · All contracts available · No save or unlocks','模擬航海・全契約を体験可能・保存と解放なし','模拟航行 · 全部合约开放 · 无存档及解锁'],
    bonus:['위험도 1당 정보 판매가 +5% · 현재 최고 위험도를 포함해 항해를 완료하면 다음 단계가 열립니다.','+5% per risk on intel from this leg. Finish a voyage at your risk cap to unlock the next rank.','危険度1ごとに情報価格+5%。現在の最高危険度で航海を終えると次の段階を解放。','每级风险情报售价+5%。以当前最高风险完成航行，解锁下一级。'],
    unlock:['해금 위험도','Risk unlocked','解放済み危険度','已解锁风险'],
    slo:['슬로','Slo','スロ','斯洛'],neve:['네브','Neve','ネーヴェ','内韦'],tal:['탈','Tal','タル','塔尔'],
    flank:['양면 포위|소형 군집이 양쪽에서 반씩 접근','Flanking|Split swarm between both flanks','挟撃|小型群が両側から半数ずつ接近','两翼包抄|小型怪从两侧均分进攻'],
    elite:['변이 개체|정예 군집 체력 +1','Mutation|Elite HP +1','変異|精鋭の体力 +1','变异|精英生命 +1'],
    shortage:['보급난|전지 보급량 −30%','Shortage|Battery supply −30%','物資難|電池補給 −30%','补给短缺|电池补给 −30%'],
    armor:['강화 외피|요격대와 보스 내구력 +25%','Plating|Fleet and boss HP +25%','硬化|迎撃隊とボスの耐久力 +25%','硬化|拦截队和首领耐久 +25%'],
    tempo:['집중 공세|적 공격 대기 시간 17% 단축','Onslaught|Enemy cooldowns −17%','猛攻|攻撃待機時間 −17%','强攻|攻击冷却 −17%'],
    drain:['방전 지대|시료 회수로 보호막 충전 불가','Discharge|No shield from samples','放電|試料で盾を回復できない','放电|样本无法充能护盾'],
    lethal:['과부하|적의 공격 피해 +20%','Overload|Enemy damage +20%','過負荷|敵の攻撃力 +20%','过载|敌人伤害 +20%'],
    crown:['각성한 군주|보스 체력 70%에서 협공 쇄파 추가','Awakening|Extra pincer at 70% boss HP','覚醒|ボス体力70%で挟撃波追加','觉醒|首领生命70%时追加夹击波']
  };
  const t=key=>labels[key][['ko','en','ja','zh-Hans'].indexOf(document.documentElement.lang)]||labels[key][1];
  const describe=r=>t(r.tier)+'　·　'+t('risk')+' '+r.risk+'　·　'+t('pay')+' +'+r.pay+'%';
  let active=false;
  function show(v,leg,practice,done,cancel){
    if(active)return;
    const root=$('riskScreen'),cap=practice?20:Contracts.limit();
    const selected=new Set(), art=VoyageInstruments;
    let tier=v.difficulty||'normal',step=v.difficulty?2:1,patrol=true;
    const draft=VoyageLoadout.draft(v);
    let dispose;
    const choices=()=>[...root.querySelectorAll('button:enabled')];
    function close(openingChart=false){
      dispose?.();
      if(!openingChart)DepartureAudio.scene('');
      active=false;root.hidden=true;root.replaceChildren();$('game').inert=false;
      window.removeEventListener('keydown',keys,true);
    }
    function back(){
      DepartureAudio.cue('back');
      if(!v.difficulty&&step!==1){
        step=step===2?'crew':step==='crew'?'ship':1;render();return;
      }
      close();cancel();
    }
    function keys(e){
      if(e.ctrlKey||e.metaKey||e.altKey)return;
      e.stopImmediatePropagation();
      if(e.key==='Escape'){e.preventDefault();if(!e.repeat)back();return}
      if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!e.repeat&&root.contains(e.target))e.target.click();return}
      if(!e.key.startsWith('Arrow')&&e.key!=='Tab')return;
      e.preventDefault();
      if(e.key.startsWith('Arrow')&&VoyageLoadout.navigate(root,e.key))return;
      const list=choices(),n=list.indexOf(document.activeElement);
      const d=e.shiftKey||['ArrowLeft','ArrowUp'].includes(e.key)?-1:1;
      list[(n+d+list.length)%list.length].focus();
    }
    function render(){
      dispose?.();dispose=null;
      const tiers=Object.keys(Contracts.tiers),site=t(Voyage.route[leg]);
      if(step==='ship'||step==='crew'){
        DepartureAudio.scene('loadout');
        dispose=VoyageLoadout.mount(root,step,draft,tier,site,practice,back,()=>{
          DepartureAudio.cue('advance');step=step==='ship'?'crew':2;render();
        });
        hints();return;
      }
      const description=t(step===1?'select':!cap?'locked':practice?'test':'bonus');
      root.innerHTML='<div class="risk-deck">'+art.header(step===1?1:4,site,t(step===1?'title':'head'),description,practice)+
        '<div class="risk-body"><div class="risk-grid" data-step="'+step+'"></div>'+
        (step===2?'<div class="risk-meter">'+art.gauge()+'<div class="risk-payout">'+t('pay')+'<strong></strong></div></div>':'')+
        '</div><div class="risk-foot"><button data-back><kbd></kbd>'+t('back')+'</button><output aria-live="polite"></output><button data-confirm><span></span><kbd></kbd></button></div></div>';
      if(step===2){
        art.hull(root,draft.craft);
        root.querySelector('.nav-hull span').textContent=VoyageLoadout.summary({craft:draft.craft,crew:draft});
      }
      DepartureAudio.mount(root);
      hints();
      const grid=root.querySelector('.risk-grid'),go=root.querySelector('[data-confirm]');
      if(step===1){
        const controls=document.createElement('div');
        controls.className='risk-forecast';
        controls.innerHTML='<strong>'+t('surface')+'</strong>';
        for(const mode of ['patrol','defense']){
          const button=document.createElement('button');
          button.textContent=t(mode);
          button.setAttribute('aria-pressed',String(patrol===(mode==='patrol')));
          button.onclick=()=>{DepartureAudio.cue('course');patrol=mode==='patrol';render();root.querySelectorAll('.risk-forecast button')[Number(!patrol)].focus()};
          controls.append(button);
        }
        if(patrol){
          const note=document.createElement('span');
          note.textContent=t('warnings');
          controls.append(note);
        }
        grid.parentNode.after(controls);
      }
      const forecast=document.createElement('div');
      if(step===2&&leg===0){
        forecast.className='risk-forecast';
        forecast.setAttribute('aria-live','polite');
        grid.parentNode.after(forecast);
      }
      root.querySelector('[data-back]').onclick=back;
      function refresh(){
        const risk=Contracts.points([...selected]);
        DepartureAudio.scene(step===1?'difficulty':'contracts',risk);
        if(forecast.isConnected){
          const r=Contracts.flightRules({difficulty:tier,contracts:{0:[...selected]}},0);
          const stat=(key,value)=>'<span>'+t(key)+' <b>'+Math.round(value*100)+'%</b></span>';
          forecast.innerHTML='<strong>'+t('fleet')+'</strong>'+stat('fire',r.damage)+
            stat('hp',r.hp*r.armor)+stat('cooldown',1/r.rate)+stat('tell',r.tell);
        }
        for(const b of grid.children){
          const id=b.dataset.id,on=step===1?id===tier:selected.has(id);
          b.setAttribute('aria-pressed',String(on));
          b.disabled=step===2&&!on&&risk+Contracts.cost[id]>cap;
        }
        root.querySelector('output').textContent=step===1?t(tier)+'　·　'+t('pay')+' +'+Contracts.tiers[tier].pay+'%':
          t(tier)+'　/　'+t('risk')+' '+risk+(cap?' / '+cap:'')+'　·　'+t('pay')+' +'+(Contracts.tiers[tier].pay+5*risk)+'%';
        if(step===2){
          art.updateGauge(root,risk,cap);
          root.querySelector('.risk-payout strong').textContent='+'+(Contracts.tiers[tier].pay+5*risk)+'%';
        }
        go.querySelector('span').textContent=t(step===1?'ship':risk?'go':'skip');
      }
      for(const [i,id] of (step===1?tiers:Contracts.ids).entries()){
        const b=document.createElement('button');
        b.dataset.id=id;
        if(step===1){
          const r=Contracts.tiers[id];
          b.innerHTML='<div class="tier-art">'+art.emblem(id)+'</div><strong>'+t(id)+'</strong>'+
            (patrol?'<span class="ground-stat">'+t('ground')+'<b>'+t(['assist','regular','adaptive'][i])+'</b></span><span class="space-stat">'+t('fleet')+'</span>':'')+
            ['damage','hp','rate','tell',...(patrol?[]:['supply']),'pay'].map(k=>'<span>'+t(k)+'<b>'+(k==='pay'?'+'+r[k]:Math.round(r[k]*100))+'%</b></span>').join('');
        }else{
          const [name,desc]=t(id).split('|');
          b.innerHTML=art.seal(id)+'<div><strong>'+name+'</strong><span>'+desc+'</span></div><em>+'+Contracts.cost[id]+'</em>';
        }
        b.onclick=()=>{
          if(step===1){
            tier=id;DepartureAudio.cue(id);
          }else{
            const adding=!selected.has(id);
            if(adding)selected.add(id);else selected.delete(id);
            DepartureAudio.cue(adding?'engage':'release',Contracts.cost[id]);
          }
          refresh();
          if(step===1)go.focus();
        };
        b.onpointerenter=()=>DepartureAudio.cue('tick');
        grid.append(b);
      }
      go.onclick=()=>{
        if(step===1){DepartureAudio.cue('advance');step='ship';render();return}
        if(leg===0&&v.journey&&!VoyageLoadout.valid(draft))return;
        if(!Contracts.sign(v,tier,leg,[...selected],cap))return;
        if(leg===0){
          v.sloPatrol=patrol;
          v.craft=draft.craft;v.crew=FieldCrew.pair(draft.major,draft.minor);
        }
        DepartureAudio.cue('chart');
        if(!practice&&leg===0)DepartureAudio.scene('chart',Contracts.points([...selected]));
        close(practice||leg===0);done();
      };
      refresh();
      (grid.querySelector('[aria-pressed=true]')||grid.querySelector('button:enabled')||go).focus();
    }
    active=true;$('game').inert=true;root.hidden=false;
    window.addEventListener('keydown',keys,true);render();
  }
  function hints(){
    const root=$('riskScreen');
    if(!active||!root.querySelector('kbd'))return;
    root.querySelector('[data-back] kbd').textContent=PilotInput.pad?PilotInput.buttons[1]:'Esc';
    root.querySelector('[data-confirm] kbd').textContent=PilotInput.label('Enter');
  }
  return {show,describe,t,hints,get open(){return active}};
})();
