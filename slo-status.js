// Brief, non-blocking planetary report. Reuse the counter's quote including contracts.
const SloStatus=(()=>{
  function mount(desk){
    const el=id=>document.getElementById(id);
    const lang=Math.max(0,['ko','en','ja','zh-Hans'].indexOf(Origin.settings.language));
    const t=(...lines)=>lines[lang];
    const button=document.createElement('button');
    button.type='button';button.id='sloMeter';
    button.setAttribute('aria-controls','sloFeed');
    el('sound').before(button);
    const feed=document.createElement('aside');
    feed.id='sloFeed';feed.hidden=true;
    feed.innerHTML='<button type="button">×</button><small>SLO　 /　 01</small><h2></h2><div><span></span><strong></strong></div><i></i><div><span></span><b></b></div><p></p><footer></footer>';
    el('view').parentElement.append(feed);
    const [label,deadline]=feed.querySelectorAll('span');
    const risk=t('멸망도','Collapse','滅亡度','毁灭度');
    const close=feed.querySelector('button');
    const trip=desk.state.voyage,network=!!trip.journey;
    const ports=['slo','neve','tal'];
    let selected=null;
    const tabs=[];
    if(network){
      const nav=document.createElement('nav');
      nav.setAttribute('aria-label',t('행성 위기','Planet alerts','惑星の危機','行星危机'));
      for(const port of ports){
        const tab=document.createElement('button');
        tab.type='button';
        tab.onclick=()=>{selected=port;last='';update(true)};
        nav.append(tab);tabs.push(tab);
      }
      feed.querySelector('h2').before(nav);
    }
    close.setAttribute('aria-label',t('닫기','Close','閉じる','关闭'));
    label.textContent=risk;
    let open=false,last='';
    const toggle=()=>{
      open=!open;last='';update(true);el('view').focus({preventScroll:true});
    };
    button.onclick=close.onclick=toggle;
    function update(visible){
      if(!visible)open=false;
      if(button.hidden===visible)button.hidden=!visible;
      if(feed.hidden===open)feed.hidden=!open;
      if(!visible)return;
      if(!open)selected=null;
      const port=selected||(network?Voyage.port(trip):'slo');
      const {phase,risk:n,seconds,bonus,diverted}=desk.crisis(port);
      const levels=network&&open?ports.map(p=>desk.crisis(p).risk):[];
      const key=[port,phase,n,seconds,open,...levels,diverted,desk.routeReady,trip.leg,trip.journey?.trades?.length,desk.state.ruinRelay,desk.state.ruinIntel,desk.state.ruinSold,desk.intakeOnline].join('/');
      if(key===last)return;
      last=key;
      const lost=phase==='lost',safe=phase==='safe',moving=phase==='inbound';
      const color=lost||!moving&&n>=80?'#ff9977':moving||safe?'#70f4de':'#ffd585';
      button.style.setProperty('--signal',color);
      const metric=port==='slo'?risk:t('위기','Risk','危機','危机');
      button.textContent=(network?Origin.t(port):t('슬로','Slo','スロ','斯洛'))+' · '+metric+' '+n+'% '+(open?'▴':'▾');
      button.setAttribute('aria-expanded',String(open));
      if(!open)return;
      feed.style.setProperty('--signal',color);
      if(network){
        tabs.forEach((tab,i)=>{
          tab.textContent=Origin.t(ports[i])+' '+levels[i]+'%';
          tab.setAttribute('aria-pressed',String(ports[i]===port));
        });
        feed.querySelector('small').textContent=StationOrders.t(port+'Faction')+'　/　'+StationOrders.t('trust')+' '+StationAccount.rank(trip.journey.fit?.trust,port);
        label.textContent=metric;
        if(port!=='slo'){
          const offline=phase==='offline',neve=port==='neve';
          const passed=!neve&&desk.state.assays.some(a=>a.key==='neve/liquid'&&a.sold&&a.buyer!=='tal');
          feed.querySelector('h2').textContent=safe?t('정상 가동','Online','稼働中','正常运行'):
            moving?t('보급 중','In transit','補給中','补给中'):
            offline?t('가동 중단','Offline','停止中','停机'):
            neve?t('시료관 질소 부족','Nitrogen shortage','窒素不足','氮气短缺'):t('검출기 냉각재 부족','Coolant shortage','冷却材不足','冷却剂短缺');
          feed.querySelector('strong').textContent=n+'%';
          feed.querySelector('i').style.setProperty('--level',n+'%');
          deadline.textContent=safe||offline?t('현지 거래','Market','市場','市场'):moving?
            t('복구까지','Restored in','復旧まで','恢复倒计时'):t('가동 중단까지','Shutdown in','停止まで','停机倒计时');
          feed.querySelector('b').textContent=safe||offline?t('영업 중','Open','営業中','营业中'):Origin.time(seconds);
          feed.querySelector('p').textContent=passed?
            t('다른 항구에 독점 판매했습니다. 이번 항해에서는 탈에 냉각재 좌표를 제공할 수 없습니다.','Exclusive rights sold elsewhere. Tal cannot receive these coordinates on this voyage.','他港で売却済み。今回はタルに座標を提供できません。','已独家售往其他港口。本次无法向塔尔提供坐标。'):
            safe||moving?t('좌표를 전달했습니다.','Coordinates delivered.','座標を渡しました。','坐标已交付。'):
            neve?t('이렌에게 기체 질소 분출구 위치를 파세요. 액체질소 좌표는 여기서 팔거나 탈까지 가져갈 수 있습니다.','Sell gas vent data to Iren. Sell the liquid coordinates here or carry them to Tal.','イレンに窒素ガスの位置を売ろう。液体窒素の座標はタルにも売れる。','向伊伦出售氮气喷口位置。液氮坐标可在此出售或带到塔尔。'):
            t('네브의 액체질소 좌표를 바루에게 팔면 수송선이 출발합니다.','Sell Neve’s liquid nitrogen coordinates to Baru to send the tanker.','ネヴェの液体窒素の座標をバルに売ると輸送船が出発します。','向巴鲁出售涅夫液氮坐标以派出运输船。');
          feed.querySelector('footer').textContent=StationOrders.t(port)+' · '+(passed?t('판매 불가','Unavailable','売却不可','无法出售'):
            safe||moving?StationOrders.t(port+'Job'):offline?t('복구 가능','Can restart','復旧可能','可恢复'):
            bonus?t('긴급 수당','Urgency','緊急手当','紧急津贴')+' +'+bonus+'%':
            t('위기 60%부터 +10%','+10% at 60% risk','危機60%から+10%','危机60%起+10%'));
          return;
        }
      }
      feed.querySelector('h2').textContent=lost?t('나루 시장 폐쇄','Naru market closed','ナル市場閉鎖','渡口市场关闭'):
        safe?t('급수 정상화','Water restored','給水復旧','供水恢复'):
        moving?t('급수선 접근 중','Tanker inbound','給水船接近中','供水船驶入'):
        diverted?t('임시 취수 중','Reserve pump active','臨時取水中','临时取水中'):t('식수 부족','Water shortage','飲料水不足','饮水短缺');
      feed.querySelector('strong').textContent=n+'%';
      feed.querySelector('i').style.setProperty('--level',n+'%');
      deadline.textContent=lost||safe?t('나루 정착지','Naru settlement','集落','聚落'):
        moving?t('하역 완료까지','Unloading in','荷下ろしまで','卸货倒计时'):t('주민 철수까지','Evacuation in','撤退まで','撤离倒计时');
      feed.querySelector('b').textContent=lost?t('철수 완료','Evacuated','撤退完了','已撤离'):safe?t('정상 운영','Open','営業中','开放'):
        [Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
      feed.querySelector('p').textContent=lost?t('급수선이 길을 찾지 못했습니다. 루안과 주민들이 떠나 이번 항해에서는 거래할 수 없습니다.','The tanker found no route. Ruan and the settlers have left for this voyage.','給水船は到着せず、ルアンと住民は撤退しました。','供水船未能抵达，鲁安与居民已撤离。'):
        safe?t('전달한 파편대 관측값 덕분에 급수선이 도착했습니다. 루안과 계속 거래할 수 있습니다.','Your survey got the tanker through. Ruan is still trading.','観測記録のおかげで給水船が到着。取引を続けられます。','根据观测数据，供水船已抵达。可继续交易。'):
        moving?t('급수선이 관측한 항로로 진입했습니다. 주민 철수 계획을 보류합니다.','The tanker is on your route. Evacuation is on hold.','給水船が航路に入り、撤退を保留しました。','供水船驶入航线，撤离暂停。'):
        t('파편대 두 곳의 관측값을 루안에게 팔면 급수선이 출발합니다. '+(diverted?'비축수 소모가 절반으로 줄었습니다.':'원수 채취 지점을 팔면 시간을 벌 수 있습니다.'),'Sell both debris readings to Ruan to dispatch water. Intake data halves the drain.','ルアンに航路情報を売ると給水船が出発。取水情報で消費半減。','向鲁安出售航线信息可派出供水船。取水信息可使消耗减半。');
      if(lost&&desk.state.voyage.leg>0){
        const {ruinRelay,ruinIntel,ruinSold}=desk.state;
        feed.querySelector('p').textContent=desk.intakeOnline?t('나루의 정수막으로 네브 서쪽 취수장이 가동됐습니다. 주민들이 두 곳에서 물을 긷습니다.','The recovered filter powers Neve’s west pump. Settlers now draw water at both pumps.','ナロの浄水膜で西の給水所が稼働し、二か所で水をくめます。','回收的滤膜让西侧取水站恢复运转。居民可在两处取水。'):
          ruinSold?t('이렌이 정수막 회수팀을 꾸렸습니다. 주민들은 네브에 정착했습니다.','Iren is sending a recovery team. The settlers live on Neve.','回収隊を手配しました。住民はネーヴに定住しました。','回收队已组建，居民已定居内芙。'):
          ruinIntel?t('회수 좌표와 재가동 절차를 복원했습니다. 네브 관측소 이렌에게 제시하세요.','Take the recovery coordinates and restart instructions to Iren on Neve.','ネーヴのイレンに回収情報を届けよう。','将回收信息交给内芙的伊伦。'):
          ruinRelay?t('나루 저수조 보관함에 정수막 회수 절차가 남아 있습니다.','Check the reservoir locker for recovery instructions.','貯水槽の保管庫を調べよう。','调查水库的储物箱。'):
          t('주민들이 네브 관측소 서쪽에 정착했습니다. 물지게꾼 헤루에게 나루 이야기를 들어보세요.','The settlers live west of Neve Observatory. Ask Heru about Naru.','住民は観測所の西に移住しました。ヘルに話を聞こう。','居民已在观测站西边定居。向赫鲁打听渡口。');
      }
      const paid=desk.state.payments?.sold??120;
      feed.querySelector('footer').textContent=t('항로 정보','Route data','航路情報','航线信息')+'　'+(lost?t('거래 기한 만료','Offer expired','期限切れ','已过期'):
        (safe||moving?t('판매 완료  +','Sold  +','売却済  +','已出售  +')+paid:
        desk.sloOffer().price)+t(' 아크',' Ark',' アーク',' 方舟币')+(bonus?'　↑'+bonus+'%':''));
    }
    return {update};
  }
  return {mount};
})();
