const RiskMenu=(()=>{
  const $=id=>document.getElementById(id);
  const labels={
    title:['기본 난이도','Voyage difficulty','基本難易度','基础难度'],
    select:['항해가 끝날 때까지 유지됩니다. 적의 수는 동일합니다.','Fixed for the voyage. Enemy counts stay the same.','航海終了まで固定。敵の数は共通です。','整个航程内固定，敌人数量相同。'],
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
    const selected=new Set();
    let tier=v.difficulty||'normal',step=v.difficulty?2:1;
    const choices=()=>[...root.querySelectorAll('button:enabled')];
    function close(){
      active=false;root.hidden=true;root.replaceChildren();$('game').inert=false;
      window.removeEventListener('keydown',keys,true);
    }
    function back(){
      if(step===2&&!v.difficulty){step=1;render();return}
      close();cancel();
    }
    function keys(e){
      if(e.ctrlKey||e.metaKey||e.altKey)return;
      e.stopImmediatePropagation();
      if(e.key==='Escape'){e.preventDefault();if(!e.repeat)back();return}
      if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!e.repeat&&root.contains(e.target))e.target.click();return}
      if(!e.key.startsWith('Arrow')&&e.key!=='Tab')return;
      e.preventDefault();
      const list=choices(),n=list.indexOf(document.activeElement);
      const d=e.shiftKey||['ArrowLeft','ArrowUp'].includes(e.key)?-1:1;
      list[(n+d+list.length)%list.length].focus();
    }
    function render(){
      const tiers=Object.keys(Contracts.tiers),site=t(Voyage.route[leg]);
      root.innerHTML='<div class="risk-deck"><header><small>ORIGIN ORBIT　 /　 '+site+'　 ·　 0'+step+' / 02</small><h1>'+t(step===1?'title':'head')+'</h1><p>'+
        (step===1?t('select'):!cap?t('locked'):practice?t('test'):t('bonus'))+'</p></header>'+
        '<div class="risk-grid" data-step="'+step+'"></div><footer><button data-back>←　'+t('back')+'</button><output aria-live="polite"></output><button data-confirm></button></footer></div>';
      const grid=root.querySelector('.risk-grid'),go=root.querySelector('[data-confirm]');
      const forecast=document.createElement('div');
      if(step===2&&leg===0){
        forecast.className='risk-forecast';
        forecast.setAttribute('aria-live','polite');
        grid.after(forecast);
      }
      root.querySelector('[data-back]').onclick=back;
      function refresh(){
        const risk=Contracts.points([...selected]);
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
          t(tier)+'　/　'+t('risk')+' '+risk+' / '+cap+'　·　'+t('pay')+' +'+(Contracts.tiers[tier].pay+5*risk)+'%';
        go.textContent=t(step===1?'next':risk?'go':'skip')+'　→';
      }
      for(const [i,id] of (step===1?tiers:Contracts.ids).entries()){
        const b=document.createElement('button');
        b.dataset.id=id;
        if(step===1){
          const r=Contracts.tiers[id];
          b.innerHTML='<small>0'+(i+1)+'　'+'◆'.repeat(i+1)+'</small><strong>'+t(id)+'</strong>'+
            ['damage','hp','rate','tell','supply','pay'].map(k=>'<span>'+t(k)+'<b>'+(k==='pay'?'+'+r[k]:Math.round(r[k]*100))+'%</b></span>').join('');
        }else{
          const [name,desc]=t(id).split('|');
          b.innerHTML='<em>+'+Contracts.cost[id]+'</em><strong>'+name+'</strong><span>'+desc+'</span>';
        }
        b.onclick=()=>{
          if(step===1)tier=id;
          else if(selected.has(id))selected.delete(id);else selected.add(id);
          refresh();
          if(step===1)go.focus();
        };
        grid.append(b);
      }
      go.onclick=()=>{
        if(step===1){step=2;render();return}
        if(!Contracts.sign(v,tier,leg,[...selected],cap))return;
        close();done();
      };
      refresh();
      (grid.querySelector('[aria-pressed=true]')||grid.querySelector('button:enabled')||go).focus();
    }
    active=true;$('game').inert=true;root.hidden=false;
    window.addEventListener('keydown',keys,true);render();
  }
  return {show,describe,t,get open(){return active}};
})();
