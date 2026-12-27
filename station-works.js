// Station terminal shared by the settlement screen and the departure deck.
const StationWorks=(()=>{
  const copy={
    works:'정거장 개조실|Station workshop|ステーション工房|空间站改装室',
    deposit:'정거장 입금|Banked|入金額|已存入',
    expected:'귀환 시 입금|On return|帰還時の入金|返航时存入',
    reserve:'잔액에서 출항 지원금 15아크를 제외하고 의뢰 수당을 더합니다.|The station banks funds above 15 ARC plus job bonuses.|出航支給金15 ARCを超えた残額に依頼報酬を加算します。|存入超过15 ARC启航补贴的余额和委托奖金。',
    failed:'저장 공간을 확인한 뒤 다시 시도하세요.|Check storage and retry.|保存容量を確認して再試行してください。|请检查存储空间并重试。',
    funds:'정거장 잔액|Station balance|ステーション残高|空间站余额',
    fleet:'기체 개조|Refits|機体改造|舰船改装',
    log:'항해 이력|Voyage history|航海履歴|航行历史',
    trades:'정보 거래 장부|Intel ledger|情報取引台帳|情报交易簿',
    noSales:'다음 정보 판매부터 구매처와 가격이 기록됩니다.|Future sales will list buyers and prices.|次の取引から買い手と価格を記録します。|下次交易将记录买家和价格。',
    earned:'누적 입금|Total banked|累計入金|累计存入',
    trips:'귀환 횟수|Returns|帰還回数|返航次数',
    sales:'정보 판매|Intel sold|情報売却|情报交易',
    drive:'추진 노즐|Drive nozzle|推進ノズル|推进喷嘴',
    plate:'선체 장갑|Hull plating|船体装甲|船体装甲',
    focus:'무장 증폭기|Weapon amplifier|武装増幅器|武器增幅器',
    rack:'화물 랙|Cargo rack|貨物ラック|货架',
    collector:'우주복 회수 자석|Suit magnet|スーツ磁石|太空服磁铁',
    statdrive:'가속 · 최고 속도|Acceleration & top speed|加速・最高速度|加速度与极速',
    statplate:'장갑 지수|Armor rating|装甲値|装甲值',
    statfocus:'적 함선에 주는 피해|Damage vs ships|対艦ダメージ|对舰伤害',
    statrack:'화물 슬롯|Cargo slots|貨物枠|货舱槽位',
    statcollector:'모든 대원 · 기본 회수 반경|All crew · base radius|全員・基本回収半径|全员 · 基础回收半径',
    shared:'대원 공용|All crew|全員共通|全员共享',
    active:'탑승 기체|Assigned|搭乗機|当前舰船',
    note:'개조는 선택한 기체에 영구 적용됩니다. 출항할 기체는 변경되지 않습니다.|Refits persist on this hull. Your assigned ship stays the same.|改造は選んだ機体に残ります。搭乗機は変わりません。|改装永久保留在所选舰船上，不会变更出航舰船。',
    buy:'개조하기|Install|改造する|改装',
    confirm:'구매 확정|Confirm|確定|确认购买',
    cancel:'취소|Cancel|キャンセル|取消',
    done:'장착 완료|Installed|装着済み|安装完成',
    max:'최종 단계|Max level|最大レベル|最高等级',
    short:'부족|short|不足|不足',
    next:'다음 단계|Next|次の段階|下一级',
    empty:'귀환 후 항해 기록이 여기에 남습니다.|Return to record your first voyage.|帰還後に航海が記録されます。|返航后会在此记录航程。',
    close:'돌아가기|Back|戻る|返回',
    refresh:'잔액과 개조 단계를 다시 확인하세요.|Check the new balance and level.|残高と段階を再確認してください。|请重新查看余额和等级。'
  };
  const label=k=>copy[k]?copy[k].split('|')[Math.max(0,['ko','en','ja','zh-Hans'].indexOf(Origin.settings.language))]:StationLab.label(k);
  const arc=n=>n.toLocaleString('en-US')+(Origin.settings.language==='ko'?' 아크':' ARC');
  const keys=Object.keys(StationAccount.costs);
  function open(v,owner,closed,initial='fleet'){
    const root=document.createElement('section'),prev=document.activeElement;
    let a,id=v.craft,selected='drive',confirming=false,page='fleet',msg='';
    const tabs=['fleet','weapons','lab','board','deep','log','trades'];
    let part='atlas';
    const inLab=()=>page==='weapons'||page==='lab';
    try{a=StationAccount.read()}catch{a=null}
    root.id='stationWorks';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');
    root.setAttribute('aria-label',label('works'));
    owner.inert=true;document.body.append(root);
    function close(){
      window.removeEventListener('keydown',input,true);root.remove();owner.inert=false;
      closed(a);prev?.focus({preventScroll:true});
    }
    function input(e){
      if(e.ctrlKey||e.metaKey||e.altKey)return;
      e.stopImmediatePropagation();e.preventDefault();
      if(e.repeat)return;
      if(e.key==='Escape'){if(confirming){confirming=false;paint(page==='deep'?'develop':'buy')}else close();return}
      if(e.key==='Enter'||e.key===' '){if(root.contains(document.activeElement))document.activeElement.click();return}
      const entries=root.querySelector('.wsEntries');
      if(entries&&entries.scrollHeight>entries.clientHeight&&['ArrowUp','ArrowDown'].includes(e.key)){
        entries.scrollBy({top:(e.key==='ArrowUp'?-1:1)*entries.clientHeight*.75,behavior:Origin.settings.motion?'smooth':'instant'});
        return;
      }
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Tab'].includes(e.key))return;
      const buttons=[...root.querySelectorAll('button:enabled')],i=buttons.indexOf(document.activeElement);
      const delta=e.key==='ArrowLeft'||e.key==='ArrowUp'||e.shiftKey?-1:1;
      buttons[(i+delta+buttons.length)%buttons.length].focus();
    }
    function stats(key,n){
      const base=FlightCraft.frame({craft:id,sortie:{overhead:true}});
      return {drive:'+'+4*n+'%',plate:base.armor+8*n,focus:'+'+5*n+'%',rack:base.slots+n*2,
        collector:(3.35+.5*n).toFixed(2)+' m'}[key];
    }
    const button=(action,title,active=false,disabled=false)=>'<button data-cmd="'+action+'" aria-pressed="'+active+'" '+(disabled?'disabled':'')+'>'+title+'</button>';
    const lab=StationLab.terminal(v,button,arc,label);
    const board=StationOrders.terminal(a,button,arc);
    function history(){
      const totals=[['trips',a.paid.length],['sales',a.sales],['earned',arc(a.earned)]];
      const unlocks=['sale','visit','network'].filter(k=>a.board.endings[k]);
      const replay=unlocks.length?'<div class="endingReplay">'+Epilogue.t('replay')+unlocks.map(k=>
        button('replay-'+k,'▷　'+Epilogue.t(k)+'　#'+a.board.endings[k].number)).join('')+'</div>':'';
      const n=a.network;
      const stats=n?.missions||n?.blueprints?.length||n?.observations?.length?
        '<p>추적 작전 '+(n.missions||0)+'건　·　장치 설계 '+(n.blueprints?.length||0)+' / 6　·　공동 관측망 '+(n.observations?.length||0)+' / 3</p>':'';
      return replay+'<div class="wsTotals">'+totals.map(([k,n])=>'<div>'+label(k)+' <b>'+n+'</b></div>').join('')+'</div>'+
        '<div class="wsEntries">'+stats+(a.history.map(r=>'<div><b>#'+r.number+'　'+r.craft+'</b><span>'+r.visits.map(p=>p==='earth'?DeepSpace.t('earth')+' · '+DeepSpace.t(r.earth):Origin.t(p)).join(' → ')+'</span><time>'+Origin.time(r.seconds)+'</time><span>'+label('sales')+' × '+r.sales+'</span><strong>+'+arc(r.amount)+'</strong></div>').join('')||label('empty'))+'</div>';
    }
    function trades(){
      const entries=a.history.flatMap(r=>(r.trades||[]).map(t=>({...t,number:r.number})));
      const list=root.querySelector('.wsEntries');
      if(!entries.length)list.textContent=label('noSales');
      for(const t of entries){
        const row=document.createElement('div'),port=Markets.ports[t.port];
        for(const [tag,text] of [['b','#'+t.number],['span',t.name],['span',port.port],['span',port.name],['strong',arc(t.price)]]){
          const el=document.createElement(tag);el.textContent=text;row.append(el);
        }
        list.append(row);
      }
    }
    function hangar(){
      const n=StationAccount.level(a,id,selected),price=StationAccount.costs[selected][n];
      const locked=selected!=='collector'&&!StationAccount.unlocked(a,id);
      const action=locked?button('lab',StationLab.requirement(id)):confirming?button('cancel',label('cancel'))+button('confirm',label('confirm')):
        button('buy',!price?label('max'):price>a.balance?label('next')+' '+arc(price)+' · '+arc(price-a.balance)+' '+label('short'):label('buy')+'　−'+arc(price),false,!price||price>a.balance);
      return '<div class="wsShips">'+FlightCraft.ids.map(h=>button(h,h+(StationAccount.unlocked(a,h)?'':' ◇'),h===id)).join('')+'</div>'+
        '<div class="wsGrid"><div class="wsPreview"><div><small>ORBIT　/　'+id+(id===v.craft?'　•　'+label('active'):'')+'</small><h2>'+Origin.t('hull'+id)+'</h2></div>'+
        '<img alt="" src="assets/orbit/portraits/'+id+'.png"><p>'+label('note')+'</p></div>'+
        '<div class="wsList">'+keys.map((k,i)=>{
          const l=StationAccount.level(a,id,k),next=StationAccount.costs[k][l];
          return button(k,'<i>0'+(i+1)+'</i><span>'+label(k)+'<small>'+label('stat'+k)+'</small></span><b>'+stats(k,l)+(next?' → '+stats(k,l+1):'')+'</b><em>'+[0,1,2].map(j=>'<s class="'+(j<l?'filled':'')+'"></s>').join('')+'</em>',selected===k);
        }).join('')+'</div></div>'+
        '<footer><div aria-live="polite"><small>'+(selected==='collector'?label('shared'):id+'　/　'+Origin.t('hull'+id))+'</small><b>'+label(selected)+'　'+(confirming?arc(a.balance)+' → '+arc(a.balance-price):msg||'LV '+n+' / 3')+'</b></div>'+action+'</footer>';
    }
    function paint(focus){
      root.innerHTML='<article><header><div><small>✦　ORIGIN ORBIT　 /　 07</small><h1>'+label('works')+'</h1></div>'+
        (a?'<div class="wsFunds">'+label('funds')+'<strong>'+arc(a.balance)+'</strong></div>':'')+button('close',label('close'))+'</header>'+
        (a?'<nav>'+tabs.map(k=>button(k,k==='deep'?DeepSpace.t(k):k==='board'?StationOrders.t(k):label(k),k===page)).join('')+'</nav>'+
          (page==='deep'?DeepDisplay.workshop(a,id,v.craft,part,confirming,msg,button,arc,label):page==='board'?board.render(a,msg):inLab()?lab.body(page,a,confirming,msg):page==='log'?history():page==='trades'?'<div class="wsEntries wsTrades"></div>':hangar()):'<p>'+label('failed')+'</p>')+'</article>';
      if(page==='trades')trades();
      const target=root.querySelector('[data-cmd="'+focus+'"]:enabled')||root.querySelector('button');
      target.focus();
    }
    root.onclick=e=>{
      const cmd=e.target.closest('button')?.dataset.cmd;
      if(!cmd)return;
      if(cmd==='close')return close();
      if(page==='log'&&cmd.startsWith('replay-'))return Epilogue.show(a.board.endings[cmd.slice(7)],root);
      msg='';
      let focus=cmd;
      if(page==='deep'&&cmd==='confirm'&&confirming){
        try{
          const result=StationAccount.develop(id,part);
          a=result||StationAccount.read();msg=result?label('done'):label('refresh');
          if(result)DepartureAudio.cue('tune');
        }catch{msg=label('failed')}
        focus=part;
      }else if(cmd==='confirm'&&confirming){
        try{
          const result=inLab()?lab.transaction(page,a):StationAccount.buy(id,selected,StationAccount.level(a,id,selected));
          const notice=a.research.queue?'refunded':a.research.job?'queued':'pending';
          a=result||StationAccount.read();msg=result?(inLab()?label(page==='lab'?notice:'done'):label('done')+' · LV '+StationAccount.level(a,id,selected)):label('refresh');
          if(result)DepartureAudio.cue('tune');
        }catch{msg=label('failed')}
        focus=inLab()?lab.focus(page):selected;
      }else if(tabs.includes(cmd))page=cmd;
      else if(page==='board'){
        try{
          const result=board.act(cmd,a);
          a=result||StationAccount.read();
          if(!result)msg=label('refresh');
          else if(cmd==='assign'||cmd==='compare')DepartureAudio.cue('tune');
        }catch{msg=label('failed')}
        focus=board.focus();
      }
      else if(FlightCraft.ids.includes(cmd))id=cmd;
      else if(page==='deep'&&Object.hasOwn(StationAccount.modules,cmd))part=cmd;
      else if(page==='deep'&&cmd==='develop')focus='cancel';
      else if(page==='deep'&&cmd==='cancel')focus=part;
      else if(keys.includes(cmd))selected=cmd;
      else if(cmd==='buy')focus='cancel';
      else if(cmd==='cancel')focus='buy';
      else if(inLab())lab.select(cmd);
      confirming=cmd==='buy'||cmd==='develop';paint(focus);
    };
    window.addEventListener('keydown',input,true);
    if(tabs.includes(initial))page=initial;
    paint(page==='fleet'?selected:page);
  }
  return {label,arc,open,requirement:id=>StationLab.requirement(id),get active(){return !!document.getElementById('stationWorks')}};
})();
