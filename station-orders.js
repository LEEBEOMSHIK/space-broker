// The board displays the station ledger. Evidence and payments are written
// together by StationAccount.settle, never by opening a screen.
const StationOrders=(()=>{
  const A=StationAccount,ports=Object.keys(A.orders);
  const copy={
    sloFaction:'나루 급수 조합|Naru Water Union|ナル給水組合|渡口供水合作社',
    neveFaction:'네브 관측 연합|Neve Survey Union|ネヴェ観測連合|涅夫观测联盟',
    talFaction:'탈 수송 길드|Tal Haulers|タル運送ギルド|塔尔运输公会',
    trust:'신뢰|Trust|信頼|信任',
    premium:'매입가|Offers|買取価格|收购价',
    trustHelp:'해당 의뢰의 정보나 기체 특화 정보를 팔면 귀환 시 신뢰 +1. 다음 항해부터 단계당 매입가 +5%.|Deliver job data or ship intel for +1 trust on return. Each rank raises future offers by 5%.|依頼情報か機体固有の情報で帰還時に信頼+1。次回から1段階につき買取価格+5%。|出售委托或机型专属情报，返航后信任+1。下次起每级收购价+5%。',
    foregone:'다른 항구에 판매 · 다음 항해 유지|Sold elsewhere · job retained|他港で売却・次回に継続|已在其他港口出售 · 下次继续',
    board:'관측 의뢰|Survey jobs|観測依頼|观测委托',
    entry:'개조 · 의뢰|Workshop & jobs|改造・依頼|改装与委托',
    choose:'출항 전 의뢰 하나를 고르세요. 다른 항구에서도 거래하면 관측 자료를 받을 수 있습니다.|Pick one bonus job before departure. Other ports still share their observations when you trade.|出航前に依頼を一つ選択。他の港でも取引で観測資料を入手できます。|出航前选择一项委托。其他港口的交易也能取得观测资料。',
    slo:'슬로 · 루안|Slo · Ruan|スロ・ルアン|斯洛 · 鲁安',
    neve:'네브 · 이렌|Neve · Iren|ネヴェ・イレン|涅夫 · 伊伦',
    tal:'탈 · 바루|Tal · Baru|タル・バル|塔尔 · 巴鲁',
    sloJob:'슬로 원수 채취 지점|Slo water source|スロの原水採取地点|斯洛原水采集点',
    neveJob:'네브 질소 기체 분출구|Neve nitrogen vent|ネヴェの窒素噴出口|涅夫氮气喷口',
    talJob:'네브 액체질소 수로|Neve liquid nitrogen channel|ネヴェの液体窒素の水路|涅夫液氮水道',
    sloBrief:'강둑 취수장을 포함한 세 구역을 방어하고, 나루 시장의 루안에게 원수 위치를 파세요. 급수선이 찍은 항로 사진을 받을 수 있습니다.|Clear all three zones and sell the water location to Ruan at the ferry market for a supply ship photograph.|3区画を守り、渡し場のルアンに原水の位置を売ると給水船の写真が届きます。|守住三个区域，向渡口市场的鲁安出售原水位置，获取补给船照片。',
    neveBrief:'슬로에서 출발해 네브 저온 관측소를 방어하세요. 이렌에게 기체 질소의 위치를 팔면 관측소가 보관한 빛의 스펙트럼을 받습니다.|Defend Neve after Slo. Sell the nitrogen gas location to Iren for an archived spectrum.|スロの後でネヴェを防衛。イレンに窒素ガスの位置を売り、観測所のスペクトルを受け取ります。|在斯洛之后保卫涅夫，向伊伦出售氮气位置，获得观测站的光谱。',
    talBrief:'네브에서 확인한 액체질소 좌표를 탈까지 가져가세요. 바루에게 팔면 냉각을 마친 수신기가 복원한 신호를 받습니다.|Keep Neve’s liquid nitrogen coordinates for Baru on Tal. The cooled receiver will send a restored signal.|ネヴェの液体窒素の座標をタルのバルに売ると、冷却した受信機から復元信号が届きます。|保留涅夫液氮坐标，到塔尔卖给巴鲁。冷却后的接收器会发来复原信号。',
    sloClue:'급수선이 같은 별들을 두 번 찍었다. 별 세 개는 그대로인데, 푸른 점 하나만 자리를 옮겼다.|The tanker photographed the same stars twice. Three stayed fixed. A blue speck moved.|給水船の二枚の写真で、三つの星は重なった。青い点だけが動いた。|补给船的两张照片中，三颗星纹丝不动。只有一个蓝点移动了。',
    neveClue:'분광 기록에 수증기와 산소의 흔적이 겹친다. 그곳에서는 숨을 쉴 때 벽 너머 기계 소리가 들리지 않을까.|Water vapour and oxygen in the same spectrum. Could you breathe there without hearing machinery behind the wall?|水蒸気と酸素が同じスペクトルにある。あの場所なら壁の向こうの機械音なしに息ができるだろうか。|同一道光谱中有水蒸气和氧气的痕迹。在那里呼吸时，还能听见墙后的机器声吗？',
    talClue:'잡음 사이에 짧은 호출이 반복된다. 수신기에는 발신지 이름과 별자리 기준점 세 개가 남았다.|A short call repeats through the static. The receiver recovered a place name and three reference stars.|雑音の中で短い呼びかけが繰り返される。受信機に地名と三つの基準星が残った。|噪声中反复传来短促呼叫。接收器留下一个地名和三颗基准星。',
    bonus:'의뢰 수당|Job bonus|依頼報酬|委托奖金',
    signed:'수락함|Accepted|受諾済み|已接受',
    accept:'의뢰 수락|Accept job|依頼を受ける|接受委托',
    switch:'이 의뢰로 교체|Switch job|依頼を変更|更换委托',
    remove:'의뢰 해제|Drop job|依頼を解除|取消委托',
    paid:'수당 수령 완료|Bonus paid|受領済み|奖金已领取',
    ready:'귀환 시 지급|Due on return|帰還時に支給|返航时发放',
    waiting:'미완료 · 다음 항해 유지|Open · carries over|未達成・次回に継続|未完成 · 下次继续',
    clues:'관측 자료|Observations|観測資料|观测资料',
    source:'회차 입수|Voyage|航海目に入手|次航行取得',
    complete:'모든 의뢰 수당을 받았습니다. 각 항구를 선택하면 당시의 기록을 다시 볼 수 있습니다.|All bonuses paid. Select a port to reread its records.|全依頼の報酬を受領しました。港を選ぶと記録を読めます。|委托奖金已全部领取。选择港口可重读记录。',
    newData:'새 관측 자료|New evidence|新しい資料|新观测资料',
    compare:'기준별 대조|Align reference stars|基準星を照合|比对基准星',
    signal:'갈대자리 서쪽|Western Reeds|葦座西部|芦苇座西部',
    earth:'창백한 푸른 점　/　지구|Pale blue dot　/　Earth|淡い青の点　/　地球|暗淡蓝点　/　地球',
    message:'세 기록이 같은 방향을 가리켰다. “여기는 지구.” 늘 하던 대로 가격을 적으려다, 그 옆에 처음으로 거리를 적었다.|All three records pointed to the same place. “This is Earth.” I reached for the price column. For the first time, I wrote down the distance.|三つの記録が同じ場所を指した。「こちらは地球」。値段を書こうとして、初めてその横に距離を記した。|三份记录指向同一处。“这里是地球。”我本想写下价格，却第一次在旁边写下了距离。'
  };
  const t=k=>copy[k].split('|')[Math.max(0,['ko','en','ja','zh-Hans'].indexOf(Origin.settings.language))];
  function status(v){
    const id=v.journey?.fit?.order;
    if(!ports.includes(id))return '';
    return t(id)+' · '+(A.deliveries(v).includes(id)?t('ready')+' +'+A.orders[id].bonus+' ARC':
      v.journey.trades?.some(s=>s.key===A.orders[id].key)?t('foregone'):t(id+'Job'));
  }
  // The three bright fiducials share the composition of the ship's plate.
  // Only acquired data adds a moving point, spectrum or radio trace.
  function chart(board){
    const {plates,matched}=board;
    const stars=Array.from({length:145},(_,i)=>'<circle cx="'+(i*73%397)+'" cy="'+(i*i*13%193)+'" r="'+(.4+i%5*.12)+'" opacity="'+(.16+i%7*.08)+'"/>').join('');
    const spectrum=plates.neve?'<g transform="translate(24 177)">'+Array.from({length:88},(_,i)=>
      '<rect x="'+i*4+'" width="3" height="6" fill="hsl('+(222-i*2.15)+' 75% 66%)" opacity="'+([14,15,51,63].includes(i)?.08:.85)+'"/>').join('')+'</g>':'';
    const radio=plates.tal?'<polyline fill="none" stroke="#84efdf" points="'+Array.from({length:175},(_,i)=>
      (24+i*2)+','+(147+Math.sin(i*2.24)*(2+Math.pow(Math.max(0,Math.sin(i*.15)),4)*12))).join(' ')+'"/>':'';
    return '<svg viewBox="0 0 400 195" aria-hidden="true" fill="#f6edd4">'+stars+
      '<g stroke="#d5bb81" stroke-dasharray="3 5" opacity=".55" fill="none"><path d="M94 55L196 70L118 109Z"/>'+
      (matched?'<path d="M94 55L285 95L118 109 M196 70L285 95"/>':'')+'</g>'+
      '<circle cx="94" cy="55" r="2.5"/><circle cx="196" cy="70" r="2"/><circle cx="118" cy="109" r="2"/>'+
      (plates.slo?'<circle cx="285" cy="95" r="3.5" fill="#98f6ff" class="skyDot"/><circle cx="261" cy="102" r="2" fill="#ffbb6c"/>':'')+
      (matched?'<circle cx="285" cy="95" r="19" stroke="#87eced" fill="none"/><text x="312" y="99" fill="#b0faff" font-size="11">EARTH</text>':'')+radio+spectrum+'</svg>';
  }
  function terminal(a,button,arc){
    let pick=a?.board.active||ports.find(p=>!a?.board.plates[p])||'slo';
    function source(number){
      return Origin.settings.language==='en'?t('source')+' '+number:
        (Origin.settings.language==='zh-Hans'?'第':'')+number+t('source');
    }
    function render(a,msg){
      const b=a.board,n=ports.filter(p=>b.plates[p]).length;
      const rows=ports.map((p,i)=>button('job-'+p,'<small>0'+(i+1)+'　/　'+t(p)+'</small><strong>'+t(p+'Job')+
        '</strong><span>'+(b.paid[p]?t('paid'):((b.active===p?t('signed')+'　':'')+'+'+arc(A.orders[p].bonus)))+
        (b.plates[p]?'　·　'+source(b.plates[p]):'')+'</span><span class="factionRank">'+t(p+'Faction')+' · '+t('trust')+' '+a.trust[p]+'/'+A.trustCap+'　'+t('premium')+' +'+a.trust[p]*A.trustRate+'%</span>',p===pick)).join('');
      return '<div class="jobGrid"><div class="jobList">'+rows+'</div><section class="jobChart"><small>'+t('clues')+'　'+n+' / 3</small>'+
        chart(b)+'<h2>'+t(b.matched?'earth':'signal')+'</h2><p>'+t(b.matched?'message':b.plates[pick]?pick+'Clue':pick+'Brief')+'</p></section></div>'+
        '<p class="trustHelp">'+(b.matched?(b.endings?.sale?DeepSpace.t('unlock'):Epilogue.t('guide')):t('trustHelp'))+'</p>'+
        '<footer class="jobActions"><div aria-live="polite"><small>'+t(b.matched?pick+'Clue':b.plates[pick]?pick+'Brief':'choose')+'</small><b>'+(msg||(ports.every(p=>b.paid[p])?t('complete'):''))+'</b></div>'+
        (n===3&&!b.matched?button('compare',t('compare')):'')+
        (b.paid[pick]?'':button('assign',t(b.active===pick?'remove':b.active?'switch':'accept')))+'</footer>';
    }
    function act(cmd,a){
      if(cmd==='compare')return A.compare();
      if(cmd==='assign')return A.selectOrder(a.board.active===pick?null:pick,a.board.active);
      if(ports.includes(cmd.slice(4)))pick=cmd.slice(4);
      return a;
    }
    return {render,act,focus:()=>'job-'+pick};
  }
  return {t,status,terminal,chart};
})();
