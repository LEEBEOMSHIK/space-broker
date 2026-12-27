// One station departure. A route is local to a flight, the ledger spans all flights.
const Expedition=(()=>{
  const slot='origin-orbit.expedition.v1';
  const strings={
    start:['첫 항해','First voyage','初航海','首次航行'],
    again:['새 항해','New voyage','新しい航海','新航程'],
    resume:['항해 이어하기','Continue voyage','航海を続ける','继续航行'],
    log:['항해 결산','Voyage log','航海記録','航行结算'],
    home:['정거장 귀환','Return to station','ステーションに帰還','返回空间站'],
    question:['이번 항해를 마칠까요?','End this voyage?','今回の航海を終えますか？','结束本次航行？'],
    warn:['정거장으로 귀환하면 이번 항해를 이어갈 수 없습니다. 미판매 정보는 수입에 포함되지 않습니다.','Return ends this voyage. Unsold intel earns no credits.','帰還後は再開できません。未売却情報は収入に含まれません。','返回后无法继续本航程。未售情报不计入收入。'],
    finish:['귀환 및 정산','Return and settle','帰還して精算','返回并结算'],
    stay:['항해 계속','Keep sailing','航海を続ける','继续航行'],
    station:['원점 궤도 정거장','Origin Station','原点軌道ステーション','原点轨道空间站'],
    port:['방문 기록','Ports visited','寄港地','到访记录'],
    segments:['항로 보상','Route rewards','航路報酬','航线奖励'],
    sites:['방어 완료','Defenses','防衛完了','防御完成'],
    sales:['정보 판매','Intel sold','情報売却','出售情报'],
    balance:['잔액','Balance','残高','余额'],
    back:['타이틀로','Title screen','タイトルへ','返回标题'],
    stale:['다른 탭에서 항해를 저장했습니다. 최신 기록을 다시 열어 주세요.','Another tab saved this voyage. Reopen the latest save.','他のタブで航海が保存されました。最新の記録を開いてください。','另一标签页已保存航程。请重新打开最新记录。'],
    reload:['타이틀로 복귀','Return to title','タイトルへ','返回标题'],
    retry:['구간 재도전','Retry sector','区画再挑戦','重试区域'],
    save:['저장 후 타이틀','Save and exit','保存して終了','保存并退出'],
    transit:['항해 중','In transit','航行中','航行中'],
    free:['자유 항해','Free navigation','自由航行','自由航行'],
    ephemeral:['목적지 도착까지 적용','Until arrival','到着まで有効','抵达前有效'],
    exit:['저장 후 타이틀','Save and exit','保存して終了','保存并退出']
  };
  const text=id=>strings[id][Math.max(0,['ko','en','ja','zh-Hans'].indexOf(Origin.settings.language))];
  function begin(v){
    return v.journey??={visits:[],sectors:0,launched:false,route:SloRoute.create(),
      serial:globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2)};
  }
  function arrive(v,id){
    const j=v.journey;
    if(j.visits.at(-1)!==id)j.visits.push(id);
  }
  function next(v,site){
    const j=v.journey;
    j.sectors+=j.route.rewards.length;
    j.route=SloRoute.create();
    Object.assign(j.route,{destination:site,ruanJob:true});
    return j.route;
  }
  function report(s,cash){
    const v=s.voyage,j=v.journey;
    return {seconds:v.seconds,visits:j.visits.slice(),sectors:j.sectors+j.route.rewards.length,
      defenses:v.fights.length,sales:(j.frontier?Frontier.amounts(v).sales:0)+s.assays.filter(x=>x.sold).length+
        [s.sold,s.specialSold,s.convoySold,s.ruinSold,s.reportSold,s.fieldSold,j.ending?.kind==='sale'].filter(Boolean).length,cash};
  }
  function panel(s,confirm,close,fresh){
    const v=s.voyage,r=v.receipt||report(s,BrokerDesk.credits());
    let account;
    if(v.completed){
      try{account=StationAccount.settle(v)}catch{/* Preserve the receipt for a retry. */}
    }
    const host=document.createElement('section');
    host.id='voyageReceipt';host.setAttribute('role','dialog');host.setAttribute('aria-modal','true');
    const previous=document.activeElement;
    const research=StationLab.status(v,account,r.sales);
    const order=StationAccount.commission(v,account);
    const trust=Object.entries(order.trust||{}).map(([p,n])=>Origin.t(p)+' +'+n).join(' · ');
    const plates=order.plates.filter(p=>!v.journey.fit?.archived?.includes(p));
    const guide=()=>VoyageGuide.progress(s,account);
    const entry=StationOrders.t('entry');
    const row=(id,value)=>'<div><dt>'+text(id)+'</dt><dd>'+value+'</dd></div>';
    host.innerHTML='<article><small>✦　ORIGIN ORBIT　 /　'+Origin.time(r.seconds)+'</small><h1>'+
      text(v.completed?'log':'question')+'</h1><p>'+text(v.completed?'station':'warn')+'</p><dl>'+
      row('port',r.visits.map(id=>id==='earth'?DeepSpace.t('earth'):Origin.t(id)).join(' → ')||text('transit'))+
      (v.journey.earth?'<div><dt>'+DeepSpace.t('log')+'</dt><dd>'+DeepSpace.t(v.journey.earth)+'</dd></div>':'')+
      (v.journey.ending?'<div><dt>'+Epilogue.t('ending')+'</dt><dd>'+Epilogue.t(v.journey.ending.kind)+
        (v.journey.ending.kind==='sale'?' · +'+StationWorks.arc(v.journey.ending.price):'')+'</dd></div>':'')+
      (v.journey.frontier?FrontierUI.summary(v):'')+
      row('segments',r.sectors)+row('sites',r.defenses)+row('sales',r.sales)+row('balance',r.cash+(Origin.settings.language==='ko'?' 아크':' ARC'))+
      '<div data-research '+(research?'':'hidden')+'><dt>'+StationLab.label('lab')+'</dt><dd>'+research+'</dd></div>'+
      (order.port?rowOrder(): '')+
      (trust?'<div><dt>'+StationOrders.t('trust')+'</dt><dd>'+trust+'</dd></div>':'')+
      (plates.length?'<div><dt>'+StationOrders.t('newData')+'</dt><dd>'+plates.map(p=>Origin.t(p)).join(' · ')+'</dd></div>':'')+
      '<div class="profit"><dt>'+StationWorks.label(v.completed&&account?'deposit':'expected')+'</dt><dd>+'+StationWorks.arc(StationAccount.net(r)+order.bonus)+'</dd></div>'+
      '</dl><p class="accountNote">'+(v.completed&&!account?StationWorks.label('failed'):StationWorks.label('reserve'))+'</p>'+
      (v.completed&&account?'<div class="nextStep"><p class="nextObjective"></p><button id="nextObjective"></button></div>':'')+
      (v.completed?'<button id="workshopEntry">'+entry+'　 /　'+(account?StationWorks.arc(account.balance):'↻')+'</button>':'')+
      '<footer><button id="stayOut">'+text(v.completed?'back':'stay')+'</button>'+
      '<button id="signOff">'+text(v.completed?'again':'finish')+'</button></footer></article>';
    function rowOrder(){
      return '<div><dt>'+StationOrders.t('bonus')+' · '+Origin.t(order.port)+'</dt><dd>'+
        (order.bonus?'+'+StationWorks.arc(order.bonus):StationOrders.t('waiting'))+'</dd></div>';
    }
    const game=document.getElementById('game'),inert=game.inert;
    game.inert=true;document.body.append(host);
    const [stay,sign]=host.querySelectorAll('footer button'),shop=host.querySelector('#workshopEntry');
    if(shop){
      sign.disabled=!account;
      const direct=host.querySelector('#nextObjective');
      function guideButton(){
        if(!direct)return;
        const {hint,tab}=guide();
        host.querySelector('.nextObjective').textContent=hint;
        direct.textContent=(tab==='board'?StationOrders.t('board'):tab==='log'?StationWorks.label('log'):DeepSpace.t('deep'))+'　→';
      }
      guideButton();
      if(direct)direct.onclick=()=>workshop(guide().tab);
      shop.onclick=()=>workshop('fleet');
      function workshop(page){
        if(!account){remove();panel(s,confirm,close,fresh);return}
        StationWorks.open(v,host,updated=>{
          if(updated){account=updated;guideButton()}
          shop.textContent=entry+'　 /　'+(updated?StationWorks.arc(updated.balance):'↻');
          const line=host.querySelector('[data-research]'),status=StationLab.status(v,updated,r.sales);
          line.querySelector('dd').textContent=status;
          line.hidden=!status;
        },page);
      };
    }
    const remove=()=>{window.removeEventListener('keydown',key,true);host.remove();game.inert=inert;previous?.focus({preventScroll:true})};
    stay.onclick=()=>{remove();if(v.completed)location.assign('?');else close()};
    sign.onclick=()=>{remove();if(v.completed)fresh();else confirm(r)};
    function key(e){
      if(StationWorks.active)return;
      e.stopImmediatePropagation();e.preventDefault();
      if(e.repeat)return;
      const list=[...host.querySelectorAll('button:enabled')];
      if(['Tab','ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key)){
        const delta=e.shiftKey||['ArrowLeft','ArrowUp'].includes(e.key)?-1:1;
        list[(list.indexOf(document.activeElement)+delta+list.length)%list.length].focus();
      }
      if(e.key==='Escape')stay.click();
      if(e.key==='Enter'||e.key===' ')(list.includes(document.activeElement)?document.activeElement:stay).click();
    }
    window.addEventListener('keydown',key,true);(host.querySelector('#nextObjective')||shop||stay).focus();
  }
  return {slot,text,begin,arrive,next,report,panel};
})();
