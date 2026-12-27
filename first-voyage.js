// First-voyage scenes share the title's audio context. No simulation time
// passes until the player has accepted the job and released the ship.
const FirstVoyage=(()=>{
  const lines={
    approach:['관제  /  제7 선석 접근을 허가합니다.','Control  /  Cleared to approach berth 07.','管制  /  第7バースへの進入を許可。','管制  /  允许接近七号泊位。'],
    braking:['역추진 감속  ·  계류 장치 정렬','Braking  ·  Aligning docking clamps','逆噴射  ·  係留位置調整中','反推减速  ·  对准系泊装置'],
    latched:['기체 고정  ·  탑승로 연결 중','Ship secured  ·  Extending gangway','船体固定  ·  タラップ接続中','飞船已固定  ·  接驳中'],
    welcome:['관제  /  귀환을 환영합니다.','Control  /  Welcome back.','管制  /  お帰りなさい。','管制  /  欢迎回来。'],
    log:['첫 항해','First voyage','初航海','首次启航'],
    slo:['슬로  /  나루 시장','Slo  /  Ferry market','スロ  /  渡し場市場','斯洛  /  渡口集市'],
    belt:['슬로 외곽  /  파편대','Outer Slo  /  Debris belt','スロ外縁  /  瓦礫帯','斯洛外围  /  碎片带'],
    childhood:['고향  /  아르켄','Home  /  Arken','故郷  /  アルケン','故乡  /  阿尔肯'],
    arken:['어릴 땐 밤마다 벽 너머로 낮은 기계 소리가 들렸다.\n공기가 희박한 아르켄에서 우리가 숨 쉴 수 있게 해 주는 소리였다.',
      'As a child, I fell asleep to the hum behind the wall.\nOn Arken, where the air was thin, that sound meant we could breathe.',
      '子どもの頃、毎晩壁の向こうで低い機械音がした。\n空気の薄いアルケンで、私たちが息をできるのはあの機械のおかげだった。',
      '小时候，每晚我都听着墙那头低沉的机器声入睡。\n在空气稀薄的阿尔肯，那声音意味着我们还能呼吸。'],
    lastNight:['아르켄  /  마지막 밤','Arken  /  The last night','アルケン  /  最後の夜','阿尔肯  /  最后一夜'],
    evac:['어느 밤, 설비에 쓸 광물이 다 떨어지자 그 소리가 멎었다.\n나는 구호선에 구조됐다. 부모님은 그날 돌아가셨다.',
      'One night the plant ran out of the mineral it needed. The hum stopped.\nA relief ship rescued me. My parents died that night.',
      'ある夜、装置に必要な鉱物が尽きて、あの音が止まった。\n私は救援船に助けられた。両親はその夜に亡くなった。',
      '那一晚，维持设备运转的矿物耗尽了。机器声停了。\n救援船救了我。父母却在那晚去世了。'],
    years:['몇 년 뒤  /  옛 탐사 기록','Years later  /  Survey archive','数年後  /  探査記録','几年后  /  旧勘探档案'],
    archive:['몇 년 뒤, 오래된 탐사 기록에서 그 광물의 이름을 봤다.\n고향에서 며칠이면 닿는 위성에 큰 광맥이 있었다.',
      'Years later, I saw that mineral listed in an old survey.\nA moon just a few days from home held a vast deposit.',
      '数年後、古い探査記録にあの鉱物の名を見つけた。\n故郷から数日で行ける衛星に、大きな鉱脈があった。',
      '几年后，我在一份旧勘探记录里看到了那种矿物的名字。\n离家乡只有几天航程的卫星上，藏着一条巨大的矿脉。'],
    date:['탐사 기록  /  발견일','Survey archive  /  Discovery date','探査記録  /  発見日','勘探档案  /  发现日期'],
    lost:['발견 날짜는 그날 밤보다 앞서 있었다.\n누군가는 이미 알고 있었다. 그 소식이 아르켄에 닿지 못했을 뿐.',
      'The survey was dated before the night the machines fell silent.\nSomeone knew. Word had never reached Arken.',
      '発見の日付は、あの夜より前だった。\n誰かは知っていた。知らせがアルケンに届かなかっただけだ。',
      '发现日期早于机器停转的那一夜。\n早就有人知道了。只是消息没能传到阿尔肯。'],
    deposit:['위성  /  광맥 확인','Moon  /  Deposit confirmed','衛星  /  鉱脈確認','卫星  /  确认矿脉'],
    outage:['생명 유지 시설 정지','Life support offline','生命維持装置停止','生命维持设施停机'],
    home:['지금의 내 집  /  중고선','A secondhand ship','中古船','一艘二手飞船'],
    broker:['그래서 중고선 한 척을 사서 우주 정보상이 됐다.\n이번엔 내가, 늦기 전에 필요한 사람에게 알려 주려고.',
      'So I bought a secondhand ship and became an information broker.\nSomewhere else, I could get the news there in time.',
      'だから中古船を一隻買い、宇宙の情報商になった。\nどこかで誰かに、今度は間に合ううちに知らせを届けるために。',
      '于是我买了一艘二手飞船，做起了星际情报商。\n我想让下一个等消息的人，能及时收到消息。'],
    trade:['우주 정보상  /  지난 거래','Information broker  /  Last sale','宇宙情報商  /  前回の取引','星际情报商  /  上一笔交易'],
    survey:['지난번엔 물이 귀한 마을에 내가 찾아낸 샘의 좌표를 팔았다.\n그 돈으로 한동안은 연료 걱정 없이 날았다.',
      'I sold the coordinates of a spring I found to a village short of water.\nThat kept my fuel tank full for a while.',
      '前の仕事では、水不足の村に自分で見つけた泉の座標を売った。\nそのお金で、しばらくは燃料を気にせず飛べた。',
      '上一单，我把自己找到的泉水坐标卖给了一个缺水的村子。\n那笔钱让我有好一阵子不用愁燃料。'],
    planetName:['아르켄','Arken','アルケン','阿尔肯'],
    found:['광맥 발견','Deposit found','鉱脈発見','发现矿脉'],
    spring:['수원 탐색','Locating water','水源を探索中','搜寻水源'],
    fixed:['샘 위치 확인','Spring located','泉の位置を確認','已定位泉水'],
    sold:['좌표 판매 완료','Coordinates sold','座標を売却済み','坐标已售出'],
    horizon:['항해 일지','Flight log','航海日誌','航行日志'],
    wish:['돈이 모일 때마다 배를 손봐서 조금씩 더 멀리 간다.\n언젠가 팔기 아까울 만큼 마음에 드는 별을 만날까 싶어서.',
      'Whenever I save enough, I refit the ship to fly a little farther.\nMaybe one day I’ll find a world I’d hate to sell.',
      'お金が貯まるたびに船を改造して、少しずつ遠くへ行く。\nいつか、売るのが惜しくなるほど好きな星に出会える気がして。',
      '每攒够一笔钱，我就改装飞船，再飞远一点。\n也许有一天，我会遇到一颗喜欢到舍不得卖掉情报的星球。'],
    funds:['그런데 지금 남은 돈은 {balance}. 정비비에도 못 미친다.\n이 배로 닿을 만한 곳에서 일감을 찾아야 한다.',
      'Right now I’ve got {balance}. That won’t cover maintenance.\nI need a job within range of this ship.',
      'ところが今の持ち金は{balance}。整備費にも足りない。\nこの船で行ける範囲で仕事を探さなきゃ。',
      '可现在只剩下{balance}，连检修费都不够。\n我得找个这艘船能飞到的地方接单。'],
    water:['슬로에 급수선이 끊긴 지 열이틀째.\n오늘도 나루에는 빈 물통이 줄을 섰다.',
      'It’s been twelve days since a water ship made it to Slo.\nEmpty cans line the landing again this morning.',
      'スロに給水船が来なくなって十二日。\n今朝も船着き場には空の水缶が並んでいる。',
      '供水船已经十二天没到斯洛了。\n今天一早，渡口又排满了空水桶。'],
    drift:['파편대가 옮겨 가면서 옛 항로도가 쓸모없어졌다.\n급수선이 뜨려면 누군가 먼저 그 길을 날아 봐야 한다.',
      'The debris belt shifted. The old charts are useless.\nSomeone has to fly that route before the water ships can leave.',
      '瓦礫帯が移動して、古い航路図はもう使えない。\n給水船を出すには、誰かが先にそこを飛んで確かめる必要がある。',
      '碎片带移了位，旧星图已经没用了。\n要让供水船启航，得有人先飞一趟探清航路。'],
    decision:['첫 의뢰  /  급수선의 길','First job  /  A route for water','最初の依頼  /  給水船の航路','首次委托  /  供水船的航线'],
    route:['내 화물칸에 물통이 몇 개나 들어갈까.\n그래도 급수선 한 척이 지나갈 길은 찾아줄 수 있다.',
      'How many cans could I squeeze into my cargo hold?\nI could find a way through for a whole tanker.',
      'うちの貨物室に水缶がいくつ積めるだろう。\nでも、給水船が一隻通れる道なら探してやれる。',
      '我的货舱能装下几桶水呢？\n可我能为一整艘供水船找到通行的路。'],
    skip:['건너뛰기','Skip','スキップ','跳过'],next:['다음','Next','次へ','下一幕'],
    port:['원점 궤도 정거장','Origin Orbital Station','原点軌道ステーション','原点轨道空间站'],
    dispatch:['정거장 관제','Station control','管制室','空间站调度'],
    briefing:['출항 브리핑','Flight briefing','出航案内','启航简报'],
    cleared:['7번 선석 · 탑승 가능','Berth 07 · Ready to board','第7バース・乗船可','07 号泊位 · 可登船'],
    align:['세 관측판이 같은 별을 가리킵니다. 출항 전 개조실의 관측 의뢰에서 기준별을 대조하세요.',
      'Three plates point to the same star. Align them in Workshop › Survey jobs before boarding.',
      '三枚の観測板が同じ星を示しています。出航前に改造室の観測依頼で基準星を照合してください。',
      '三张观测底片指向同一颗星。请在启航前前往改装室的观测委托，比对参考星。'],
    tradeEarth:['지구 좌표를 찾는 이들이 있습니다. 항구에서 루안, 이렌 또는 바루를 직접 만나 매입 조건을 들어 보세요.',
      'There are buyers for Earth’s coordinates. Meet Ruan, Iren or Baru at their market to hear the offer.',
      '地球の座標に買い手がいます。市場でルアン、イレン、バルの誰かに直接条件を聞いてみてください。',
      '有人在寻找地球坐标。前往市场与卢安、伊伦或巴鲁当面谈谈收购条件。'],
    fitDrive:['지구행은 개조실의 장거리 항법에서 이 기체를 개조해야 합니다.',
      'For Earth, equip this ship in Workshop › Deep flight.',
      '地球へ向かうには改造室の長距離航法でこの船を改造してください。',
      '前往地球需要先在改装室的长程导航中改装这艘船。'],
    soldEarth:['지구 좌표는 이미 전송됐습니다. 이제 직접 찾아갈 차례입니다.',
      'Your coordinates are already on their way. Now you can follow them.',
      '地球の座標は送信済みです。今度はご自身で向かう番です。',
      '地球坐标已经发出。这一次，可以亲自前往。'],
    toEarth:['슬로행 기함을 격파한 뒤 착륙 전에 지구행을 선택하세요.',
      'Defeat the flagship on the Slo route. Choose Earth before landing.',
      'スロ航路で旗艦を撃破し、着陸前に地球への航路を選んでください。',
      '击败斯洛航线的旗舰后，在着陆前选择地球航线。'],
    openSky:['지구에서 들은 빗소리가 항해 이력에 남았습니다. 이번에는 어느 항구에 소식을 전할까요?',
      'Earth’s rain is in your log. Which port will hear from you next?',
      '地球で聞いた雨音が航海履歴に残っています。次はどの港に知らせを届けますか？',
      '地球的雨声已存入航行历史。接下来要把消息送到哪个港口？'],
    notice:['슬로행 급수선은 오늘도 출항 보류입니다. 항로를 확인할 정보상은 7번 선석 통신 단말로 와 주십시오.',
      'Water ships for Slo are still grounded. Brokers who can survey the route, report to the comm terminal at berth 07.',
      'スロ行きの給水船は本日も出航を見合わせます。航路を調査できる情報商は第7バースの通信端末へ。',
      '前往斯洛的供水船仍暂停启航。能勘察航线的情报商，请到 07 号泊位的通讯终端。'],
    berth:['제7 선석','Berth 07','第7バース','07 号泊位'],
    ai:['선내 AI','Ship AI','船内AI','舰载 AI'],ruan:['루안','Ruan','ルアン','卢安'],
    arc:['아크','Arc','アーク','弧币'],
    idle:['정박 중','Docked','停泊中','已停靠'],
    incoming:['수신 대기  /  슬로','Incoming  /  Slo','着信  /  スロ','来电  /  斯洛'],
    alert:['슬로 나루 시장의 루안이 교신을 요청했습니다. 급수선 항로에 관해 직접 이야기하고 싶답니다.',
      'Ruan is calling from Slo’s ferry market. She wants to speak with you about the route for the water ships.',
      'スロの渡し場市場からルアンが通信を求めています。給水船の航路について直接話したいそうです。',
      '斯洛渡口集市的卢安请求通讯，想和你谈谈供水船的航线。'],
    answer:['루안과 교신','Answer Ruan','ルアンと通信','接通卢安'],
    call:['급수선 선장들이 옛 항로도를 못 믿겠대요. 파편대 입구와 바깥길, 두 곳에 파편이 얼마나 있는지 직접 재 주실래요?',
      'Our captains won’t trust the old charts. Can you measure the debris at the belt entrance and along the outer lane?',
      '給水船の船長たちは古い航路図を信用していないの。瓦礫帯の入口と外側の航路で、瓦礫の数を測ってくれる？',
      '供水船的船长们已经不相信旧星图了。能帮我测测碎片带入口和外侧航道的碎片数量吗？'],
    fee:['얼마에 사시죠?','What will you pay?','いくらで買う？','你出多少？'],
    terms:['두 곳의 측정값을 슬로 시장으로 가져오시면 {price}에 살게요. 도착하시면 저를 찾아오세요.',
      'Bring both readings to me at Slo market. I’ll buy them for {price}.',
      '両方の測定値を持ってスロ市場で私を訪ねて。{price}で買うよ。',
      '把两处的测量数据带到斯洛市场来找我。我出 {price}。'],
    take:['의뢰 수락','Accept job','依頼を受ける','接受委托'],
    job:['급수선의 길','A route for water','給水船の航路','供水船的航线'],
    accepted:['의뢰 수락 완료','Job accepted','依頼受諾','已接受委托'],
    receipt:['슬로행 출항 허가가 났습니다. 7번 선석의 탑승로가 열렸습니다.',
      'Cleared for Slo. The boarding ramp at berth 07 is open.',
      'スロへの出航許可が出ました。第7バースのタラップが開きました。','已获准前往斯洛。07 号泊位登船通道已开启。'],
    move:['이동','Move','移動','移动'],run:['달리기','Run','走る','奔跑'],
    seek:['통신 단말에서 수신 확인','Check the comm terminal','通信端末を調べる','查看通讯终端'],
    connect:['통신 단말 사용','Use comm terminal','通信端末を使う','使用通讯终端'],
    findShip:['7번 선석 탑승로로 이동','Find the ramp at berth 07','第7バースのタラップへ','前往 07 号泊位登船通道'],
    ascend:['탑승로를 따라 올라가기','Walk up the ramp','タラップを上る','沿通道登船'],
    enterShip:['탑승 후 출항','Board and depart','乗船して出航','登船并启航'],
    aboard:['탑승 중','Boarding','乗船中','登船中'],
    returnDeck:['단말 닫기','Close terminal','端末を閉じる','关闭终端'],
    launch:['슬로로 출항','Depart for Slo','スロへ出航','启航前往斯洛'],
    chart:['항로 선택','Chart course','航路選択','选择航线'],
    back:['이전','Back','戻る','返回'],title:['타이틀로','Title','タイトル','标题画面'],
    undock:['계류 해제','Moorings released','係留解除','已解除系泊']
  };
  const word=k=>lines[k][Math.max(0,['ko','en','ja','zh-Hans'].indexOf(Origin.settings.language))];
  // Read the current ship's fit again after any visit to the workshop.
  function briefing(trip){
    const fit=trip.journey?.fit;
    if(!fit?.returned)return null;
    if(!fit.matched){
      const missing=['slo','neve','tal'].filter(p=>!fit.archived.includes(p));
      if(!missing.length)return word('align');
      const port=missing.includes(fit.order)?fit.order:missing[0];
      return StationOrders.t(port+'Brief');
    }
    if(fit.earthVisited)return word(fit.earthBuyer?'openSky':'tradeEarth');
    const routes=['lens','jump'].filter(k=>fit.interstellar.includes(k));
    const plan=routes.length
      ?routes.map(DeepSpace.t).join(' / ')+' · '+word('toEarth')
      :word('fitDrive');
    return word(fit.earthBuyer?'soldEarth':'tradeEarth')+' '+plan;
  }
  const shots=[
    {id:'arken',heading:'childhood',seconds:7.5,cue:'open'},
    {id:'evac',heading:'lastNight',seconds:7.5,cue:'close'},
    {id:'archive',heading:'years',seconds:7.5,cue:'tune'},
    {id:'lost',heading:'date',seconds:7,cue:'course'},
    {id:'broker',heading:'home',seconds:6.5,cue:'open'},
    {id:'survey',heading:'trade',seconds:7,cue:'tune'},
    {id:'wish',heading:'horizon',seconds:7.5,cue:'course'},
    {id:'funds',heading:'port',seconds:6.5,cue:'close'},
    {id:'water',heading:'slo',seconds:5.5,cue:'open'},
    {id:'drift',heading:'belt',seconds:6.5,cue:'course'},
    {id:'route',heading:'decision',seconds:6,cue:'board'}
  ];
  let live;
  const el=q=>live.root.querySelector(q);
  const clamp=n=>Math.max(0,Math.min(1,n));
  function begin(host,page){
    const root=document.createElement('section');
    root.id='firstVoyage';root.dataset.scene=page;root.setAttribute('aria-label',word(page));
    host.inert=true;document.body.append(root);
    live={root,host,page,elapsed:0,last:performance.now(),prior:document.activeElement};
    tick();
  }
  function close(){
    const {root,host,raf,prior}=live;
    cancelAnimationFrame(raf);live=null;root.remove();host.inert=false;
    if(prior?.isConnected)prior.focus({preventScroll:true});
  }
  function tick(){
    if(!live)return;
    live.raf=requestAnimationFrame(tick);
    const now=performance.now(),dt=(now-live.last)/1000;
    live.last=now;
    if(document.hidden||!live.paint)return;
    live.elapsed+=Math.max(0,dt);
    const device=PilotInput.pad?PilotInput.buttons[0]:'Enter';
    if(device!==live.device){
      live.device=device;
      for(const key of live.root.querySelectorAll('kbd')){
        key.textContent=deckLabel(Number(key.dataset.pad),key.dataset.key);
      }
    }
    live.paint(live.elapsed);
  }
  function deckLabel(pad,label){
    if(['E','Shift','WASD','V'].includes(label))return PilotInput.format('field',label);
    return PilotInput.pad?PilotInput.buttons[pad]:label;
  }
  const key=(pad=0,label='Enter')=>'<kbd data-pad="'+pad+'" data-key="'+label+'">'+deckLabel(pad,label)+'</kbd>';
  function action(id,text,fn,secondary=false){
    const button=document.createElement('button');
    button.dataset.act=id;button.className=secondary?'minor':'primary';
    button.innerHTML=text+' '+(id==='skip'?key(3,'Space'):secondary?key(1,'Esc'):key());
    button.onclick=fn;
    el('footer').append(button);
    if(!secondary)button.focus({preventScroll:true});
    return button;
  }
  function resetPage(id){
    live.elapsed=0;live.last=performance.now();live.root.dataset.step=id;
    el('footer').replaceChildren();
  }
  const direction=k=>({ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d',Shift:'Shift'}[k]||k.toLowerCase());
  addEventListener('keyup',e=>live?.release?.(PilotInput.logical(e,'deck')),true);
  addEventListener('blur',()=>live?.stop?.());
  document.addEventListener('visibilitychange',()=>live?.stop?.());
  addEventListener('keydown',e=>{
    if(!live||e.ctrlKey||e.altKey||e.metaKey)return;
    if(live.shop)return;
    e.stopImmediatePropagation();e.preventDefault();
    if(e.repeat)return;
    if(live.walk){live.walk(PilotInput.logical(e,'deck'));return}
    const buttons=[...live.root.querySelectorAll('footer button')];
    if(e.key==='Escape')live.back?.();
    else if(e.key===' '&&live.skip)live.skip();
    else if(e.key==='Enter'||e.key===' '){
      const chosen=buttons.includes(document.activeElement)?document.activeElement:el('.primary');
      chosen?.click();
    }else if(['Tab','ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key)&&buttons.length){
      const dir=e.shiftKey||e.key==='ArrowUp'||e.key==='ArrowLeft'?-1:1;
      buttons[(buttons.indexOf(document.activeElement)+dir+buttons.length)%buttons.length].focus();
    }
  },true);
  document.addEventListener('visibilitychange',()=>{if(live)live.last=performance.now()});
  function sceneCanvas(draw){
    const canvas=el('canvas'),ctx=canvas.getContext('2d');
    const w=Math.min(2304,Math.round(canvas.clientWidth*devicePixelRatio)),h=Math.round(w*canvas.clientHeight/canvas.clientWidth);
    if(!w||!h)return;
    if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h);
    const scale=Math.max(w/1600,h/900);
    ctx.setTransform(scale,0,0,scale,w/2,h/2);
    draw(ctx);
  }
  function dust(c,t){
    for(let i=0;i<112;i++){
      const phase=(i*31.17+t*(1+i%8)*2)%1600;
      c.fillStyle='rgba(255,217,159,'+(.28+.23*Math.cos(i*1.5+t))+')';
      c.beginPath();c.arc(phase-800,((i*127+15*Math.sin(t*.39+i))%900)-450,1+i%4*.36,0,7);c.fill();
    }
  }
  function rocks(c,t){
    c.drawImage(Art.planet,110,-320,1100,1100);
    for(let i=0;i<46;i++){
      const size=24+(i/46)**5*240;
      const x=(i*581+t*size*.48)%2100-1120,y=Math.sin(i*31.68)*265-110+x*.18;
      c.save();c.translate(x,y);c.rotate(i+t*.13);
      c.drawImage(Art.debrisSprite(i%14,size),-size/2,-size/2,size,size);c.restore();
    }
  }
  // A previous sale, drawn on the flight recorder. This does not create
  // a discovery or change the current voyage's ledger.
  function survey(c,t){
    const extent=418,scan=clamp((t-.35)/2.75),sold=t>4.55;
    const x=57,y=26,beam=-extent+scan*(extent+x);
    c.save();
    c.translate(0,-78);
    c.fillStyle='#03101bce';c.fillRect(-extent,-154,extent*2,309);
    c.strokeStyle='#9ddfe52a';c.lineWidth=1;
    for(let i=-9;i<=9;i++){
      c.beginPath();c.moveTo(i*45,-154);c.lineTo(i*45,155);c.stroke();
    }
    for(let j=-3;j<=3;j++){
      c.beginPath();c.moveTo(-extent,j*45);c.lineTo(extent,j*45);c.stroke();
    }
    c.save();c.beginPath();c.rect(-extent,-154,extent*2,309);c.clip();
    for(let i=0;i<30;i++){
      c.beginPath();
      for(let j=0;j<=180;j++){
        const a=j*Math.PI/90;
        const r=16+i*10+Math.sin(3*a+i*.18)*i*1.34+Math.cos(7*a-i*.13)*i*.53;
        c.lineTo(x+Math.cos(a)*r*1.77,y+Math.sin(a)*r*.78+Math.cos(a)*r*.31);
      }
      c.strokeStyle=i%5?'#94c3c353':'#e8bd85bc';c.lineWidth=i%5?1.3:2;c.stroke();
    }
    if(scan<1){
      const light=c.createLinearGradient(beam-110,0,beam,0);
      light.addColorStop(0,'#6affeb00');light.addColorStop(1,'#73ffe94c');
      c.fillStyle=light;c.fillRect(beam-110,-154,110,309);
      c.fillStyle='#7dfff1';c.fillRect(beam-1,-154,2,309);
    }else{
      c.translate(x,y);
      const pulse=(t-3.1)%1;
      c.strokeStyle='#85fff5';c.lineWidth=2;
      c.globalAlpha=1-pulse;c.beginPath();c.arc(0,0,18+68*pulse,0,2*Math.PI);c.stroke();
      c.globalAlpha=1;c.fillStyle='#adfffb';c.shadowBlur=18;c.shadowColor='#52f9fa';
      c.beginPath();c.arc(0,0,8,0,2*Math.PI);c.fill();
      c.beginPath();c.moveTo(12,-9);c.lineTo(57,-60);c.lineTo(270,-60);c.stroke();
      c.fillStyle='#031420ee';c.fillRect(57,-101,213,40);
      c.fillStyle='white';c.font='19px monospace';c.fillText('18°42′N  06°31′E',69,-73);
    }
    c.restore();
    const tone=sold?'#ffd597':'#8bf5ed';
    c.fillStyle=tone;
    for(const i of [-1,1])for(const j of [-1,1]){
      c.fillRect(i*extent,j*154,-i*32,2);c.fillRect(i*extent,j*154,2,-j*22);
    }
    c.font='600 23px system-ui';c.textAlign='center';
    const label=word(sold?'sold':scan===1?'fixed':'spring'),size=c.measureText(label).width+48;
    c.fillStyle='#03121ef7';c.fillRect(-size/2,126,size,54);
    c.fillStyle=tone;c.fillRect(-size/2,178,size,2);c.fillText(label,0,161);
    c.restore();
  }
  function arken(c,t,outage){
    const power=outage?0:1;
    const glow=(x,y,r,color)=>{
      const light=c.createRadialGradient(x,y,0,x,y,r);
      light.addColorStop(0,color);light.addColorStop(1,color.slice(0,7)+'00');
      c.fillStyle=light;c.fillRect(x-r,y-r,2*r,2*r);
    };
    c.save();
    c.translate(0,outage?30:0);
    if(outage)c.scale(1.28,1.28);
    c.fillStyle=outage?'#050918a1':'#0713223d';c.fillRect(-1100,-600,2200,1200);
    const ground=c.createLinearGradient(0,-62,0,360);
    ground.addColorStop(0,'#233142');ground.addColorStop(1,'#050a12');
    c.fillStyle=ground;c.fillRect(-1100,0,2200,510);
    for(let j=0;j<3;j++){
      c.fillStyle=['#303b4b','#182331','#0b1422'][j];
      c.beginPath();c.moveTo(-1020,300);
      for(let i=-120;i<=120;i++){
        c.lineTo(i*9,14*j-45-65*Math.sin(i*.098+j)*Math.cos(i*.033-j)-20*Math.cos(i*.29)+8*Math.sin(i*8));
      }
      c.lineTo(1080,350);c.fill();
    }
    // Service lights, settlement and the air plant seen from the evacuation quay.
    for(let i=-60;i<60;i++){
      const x=i*16,y=102+14*Math.cos(i),h=36+92*Math.sin(i*5.31)**6;
      c.fillStyle=i%3?'#111f2b':'#203343';c.fillRect(x,y-h,17,h+55);
      for(let j=0;j<h-10;j+=8){
        c.fillStyle=power&&Math.cos(i+j)>.25?'#ffbe70':'#091421';
        c.fillRect(x+3,y-h+j+5,8,2);
      }
    }
    for(const [x,r] of [[-465,122],[378,176],[-181,89]]){
      c.save();c.translate(x,97);
      c.fillStyle=power?'#478aaf34':'#1e3b4b33';c.strokeStyle=power?'#8ab0b7':'#405062';
      for(const width of [1,.76,.32]){
        c.beginPath();c.ellipse(0,0,r*width,r*.83,0,Math.PI,2*Math.PI);
        if(width===1)c.fill();
        c.stroke();
      }
      c.fillStyle='#0a1420';c.fillRect(-r-4,0,r*2+8,21);
      if(power)glow(0,-18,r,'#ed9e5044');c.restore();
    }
    for(const [x,h,w] of [[52,306,86],[139,217,52],[-26,184,42]]){
      const gradient=c.createLinearGradient(x-w/2,0,x+w/2,0);
      gradient.addColorStop(0,'#415566');gradient.addColorStop(.3,'#1b2635');gradient.addColorStop(1,'#060e16');
      c.fillStyle=gradient;c.fillRect(x-w/2,106-h,w,h);
      c.fillStyle='#0b1520';c.fillRect(x-1,40-h,2,72);
      for(let i=0;i<5;i++){
        c.fillStyle='#0a111b';c.fillRect(x-w*.57,107-h+i*25,w*1.14,7);
        c.fillStyle=power?'#78dad7':'#293645';c.fillRect(x-w*.46,113-h+i*25,w*.66,3);
      }
      if(power)glow(x,136-h,125,'#70ffff3b');
      glow(x,40-h,14+6*Math.sin(t*3),'#ff6548e0');
    }
    c.fillStyle='#07101a';c.fillRect(-1200,134,2400,480);
    for(let i=-100;i<100;i++){
      c.fillStyle=power?'#e2be7f':'#28323c';c.fillRect(i*10,125+3*Math.sin(i*2),6,2);
    }
    if(outage){
      // Small relief vessel, outbound.
      const x=-200+t*33,y=-121-t*15;
      glow(x-12,y,28,'#65dfffa9');
      c.fillStyle='#accddc';c.fillRect(x-10,y-2,21,4);c.fillRect(x-4,y-4,8,7);
    }
    c.restore();
  }
  function archive(c,t,dated){
    c.save();c.translate(0,-74);
    c.drawImage(Art.planet,-403,-138,276,276);
    c.save();c.filter='grayscale(1)';c.drawImage(Art.planet,215,-97,100,100);c.restore();
    const u=dated?1:clamp(t/3);
    c.strokeStyle='#8ff9ed';c.lineWidth=2;c.setLineDash([6,8]);
    c.beginPath();c.moveTo(-109,-6);c.lineTo(-109+u*409,-6-42*u);c.stroke();c.setLineDash([]);
    c.beginPath();c.arc(265,-47,68,0,2*Math.PI);c.stroke();
    c.font='600 22px system-ui';c.textAlign='center';
    c.fillStyle='#f3ead4';c.fillText(word('planetName'),-265,179);
    if(u===1){
      c.fillStyle='#94fbef';c.fillText(word('deposit'),265,67);
    }
    if(dated){
      c.translate(0,122);c.lineWidth=2;
      c.strokeStyle='#5f7a85';c.beginPath();c.moveTo(-145,0);c.lineTo(391,0);c.stroke();
      for(const [x,id,hue] of [[-27,'found','#94fbef'],[275,'outage','#ffae89']]){
        c.fillStyle=hue;c.beginPath();c.arc(x,0,6,0,2*Math.PI);c.fill();
        c.fillText(word(id),x,41);
      }
    }
    c.restore();
  }
  function opening(next,back){
    begin(document.getElementById('origin'),'log');
    live.root.innerHTML='<div class="scene-art"></div><canvas></canvas><header></header><p aria-live="polite"></p><footer></footer><i class="time"></i>';
    const end=()=>{close();next()};
    live.skip=end;
    live.back=()=>{close();DepartureAudio.scene('title');back()};
    function shot(i){
      if(i===shots.length){end();return}
      const {id,heading,seconds,cue}=shots[i];
      resetPage(id);
      DepartureAudio.scene(id==='arken'?'lifeSupport':id==='evac'?'blackout':id==='drift'?'crossing':'prologue');
      DepartureAudio.cue(cue);
      el('header').textContent=String(i+1).padStart(2,'0')+'  ──  '+word(heading);
      el('p').textContent=word(id).replace('{balance}',initialBrokerCredits+' '+word('arc'));
      action('skip',word('skip'),end,true);
      action('next',word('next'),()=>shot(i+1));
      const scene=el('.scene-art'),progress=el('.time');
      live.paint=t=>{
        const u=t/seconds;
        if(u>=1){shot(i+1);return}
        progress.style.transform='scaleX('+u+')';
        const motion=Origin.settings.motion;
        const s=motion?t:1;
        scene.style.transform='scale('+(1.01+.008*s)+')';
        sceneCanvas(c=>{
          if(id==='arken'||id==='evac')arken(c,s,id==='evac');
          else if(id==='archive'||id==='lost')archive(c,motion?t:4,id==='lost');
          else if(id==='drift')rocks(c,s);
          else if(id==='survey')survey(c,motion?t:5);
          else dust(c,s);
        });
        const light=motion?.04+.96*clamp(Math.min(t,seconds-t)*1.45):1;
        scene.style.opacity=el('canvas').style.opacity=light;
        el('p').style.opacity=motion?clamp(Math.min(t-.18,seconds-t)*2.2):1;
      };
      live.paint(0);
    }
    shot(0);
  }
  function station(trip,chart,depart){
    const price=BrokerDesk.sloOffer().price+' '+word('arc');
    begin(document.getElementById('game'),'port');
    live.root.innerHTML='<div class="scene-art"></div><canvas></canvas>'+
      '<header><span>'+word('berth')+'</span><h1>'+word('port')+'</h1></header>'+
      '<aside><small>'+word('idle')+'</small><b></b><span>'+BrokerDesk.credits()+' '+word('arc')+'</span></aside>'+
      '<article aria-live="polite"><div class="receiver"><img alt="" src="assets/orbit/ruan-call.png"><i></i></div>'+
      '<section><small></small><h2></h2><p></p><footer></footer></section></article>';
    el('aside b').textContent=VoyageLoadout.summary(trip);
    const pages=['alert','call','terms','receipt'];
    const canvas=el('canvas'),deck=StationDeck.create(trip,canvas);
    const nav=document.createElement('nav');
    live.root.append(nav);
    nav.innerHTML='<div>'+key(10,'WASD')+' '+word('move')+'　'+key(4,'Shift')+' '+word('run')+'</div><button></button>';
    const prompt=nav.querySelector('button');
    prompt.onclick=()=>live?.walk?.('e');
    if(trip.journey){
      const shop=document.createElement('button');
      shop.id='deckWorkshop';
      shop.innerHTML=key(3,'V')+' '+StationOrders.t('entry');
      shop.onclick=()=>live?.walk?.('v');
      nav.insertBefore(shop,prompt);
    }
    function drawDeck(intro=1){
      const w=Math.min(1920,Math.round(canvas.clientWidth*devicePixelRatio)),h=Math.round(w*canvas.clientHeight/canvas.clientWidth);
      if(!w||!h)return;
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
      deck.render(intro);
    }
    function arrival(){
      resetPage('arrival');
      DepartureAudio.scene('station');DepartureAudio.cue('tune');
      nav.hidden=true;el('article').hidden=true;
      const radio=document.createElement('div');
      radio.className='dispatch';radio.setAttribute('aria-live','polite');
      const report=briefing(trip);
      radio.innerHTML='<small></small><div></div><button class="primary">'+word('skip')+' '+key(3,'Space')+'</button>';
      radio.querySelector('small').textContent=word(report?'cleared':'dispatch');
      radio.querySelector('div').textContent=report||word('notice');
      live.root.append(radio);
      const done=()=>{radio.remove();live.skip=null;walk()};
      live.skip=done;radio.querySelector('button').onclick=done;
      let previous=0;
      live.paint=t=>{
        if(t>=(report?10:7)){done();return}
        deck.s.time+=t-previous;previous=t;
        drawDeck(Origin.settings.motion?t/7:1);
      };
      live.paint(0);
    }
    function walk(){
      resetPage('walk');
      DepartureAudio.scene('station');
      el('article').hidden=true;nav.hidden=false;
      live.root.classList.remove('online');
      live.back=null;
      live.stop=deck.stop;
      live.release=k=>deck.keys.delete(direction(k));
      live.walk=k=>{
        if(deck.s.boarding)return;
        if(trip.journey&&k.toLowerCase()==='v'){
          deck.stop();live.shop=true;
          StationWorks.open(trip,live.root,account=>{
            if(account)trip.journey.fit=StationAccount.fit(account,trip.craft,trip.crew);
            live.shop=false;deck.stop();BrokerDesk.checkpoint();
          });
          return;
        }
        if(k==='Enter'||k.toLowerCase()==='e'){
          if(deck.near()==='radio'){page(StationDeck.cleared(trip)?3:0);return}
          if(deck.board()){
            deck.stop();nav.hidden=true;
            resetPage('boarding');
            el('aside small').textContent=word('aboard');
            DepartureAudio.cue('open');
          }
        }else deck.keys.add(direction(k));
      };
      let previous=0,label='';
      live.paint=t=>{
        const dt=Math.min(.1,t-previous);
        previous=t;
        const before=deck.s.lift;
        if(dt>0)deck.update(dt);
        if(before<1.7&&deck.s.lift>=1.7){
          el('aside small').textContent=word('undock');
          DepartureAudio.scene('launch');DepartureAudio.cue('engage');
        }
        if(deck.s.lift>=6){launch();return}
        drawDeck();
        const near=deck.near(),ready=near==='radio'||near==='board';
        const id=near==='board'?'enterShip':near==='radio'?(trip.journey?.fit?.returned?'briefing':trip.ruanJob?'job':'connect'):
          !StationDeck.cleared(trip)?'seek':near==='ramp'||deck.s.z>0?'ascend':'findShip';
        if(label!==id){
          prompt.disabled=!ready;
          prompt.innerHTML=(ready?key(0,'E')+' ':'')+word(id);
          label=id;
        }
      };
      live.paint(0);
    }
    function launch(){
      live.walk=live.release=live.stop=null;
      resetPage('launch');
      el('.scene-art').style.backgroundImage='none';
      live.back=null;
      DepartureAudio.scene('launch');DepartureAudio.cue('board');
      el('article').hidden=true;el('aside').hidden=true;
      el('header h1').textContent=word('undock');
      const ship={craft:trip.craft,extension:0};
      live.paint=t=>{
        const u=clamp(t/2.6);
        if(u>=1){
          close();depart();return;
        }
        const fade=Origin.settings.motion?clamp(u*5):u;
        el('header').style.opacity=1-fade;
        el('.scene-art').style.opacity=1-fade;
        sceneCanvas(c=>{
          if(fade<1)dust(c,t);
          c.save();c.globalAlpha=fade*clamp((1-u)*10);
          c.drawImage(Art.sky,-800,-450,1600,900);
          if(Origin.settings.motion)for(let i=0;i<170;i++){
            const x=800-((i*463+t*(40+u*u*950))%1750);
            c.fillStyle=i%3?'#a4efff85':'#fff8dbba';
            c.fillRect(x,(i*83.2)%900-450,1+u**5*(i%49),1.4);
          }
          c.translate(Origin.settings.motion?-224+1420*u**3:0,0);
          const scale=Origin.settings.motion?4.6-u*u:3.8;
          c.scale(scale,scale);
          BrokerArt.ship(c,ship,t,.14+1.24*u,0,0,0,0);
          c.restore();
        });
      };
    }
    function page(i){
      const name=pages[i],talk=i===1||i===2,accepted=i===3;
      deck.stop();live.walk=live.release=null;nav.hidden=true;el('article').hidden=false;
      resetPage(name);
      live.root.classList.toggle('online',talk);
      const report=accepted&&briefing(trip);
      el('article small').textContent=word(report?'cleared':accepted?'accepted':talk?'slo':'incoming');
      el('h2').textContent=word(report?'briefing':accepted?'job':talk?'ruan':'ai');
      el('p').textContent=report||word(name).replace('{price}',price);
      DepartureAudio.scene(talk?'call':'station');
      DepartureAudio.cue(['tune','open','course','engage'][i]);
      live.back=i===0||accepted?walk:()=>page(i-1);
      if(!accepted)action('previous',word(i===0?'returnDeck':'back'),live.back,true);
      const choice=['answer','fee','take','returnDeck'][i];
      action(choice,word(choice),()=>{
        if(accepted){walk();return}
        if(i===2){
          trip.ruanJob=true;
          if(!chart)BrokerDesk.checkpoint();
        }
        page(i+1);
      });
      let previous=0;
      live.paint=t=>{
        deck.s.time+=t-previous;previous=t;
        drawDeck();
      };
    }
    if(trip.ruanJob)walk();else arrival();
  }
  // Berth 07's approach lane is aligned with the port-side camera in StationDeck.
  function inbound(trip,arrived){
    begin(document.getElementById('game'),'port');
    const root=live.root;
    root.innerHTML='<canvas></canvas><header><span></span><h1></h1></header><nav><div></div><footer></footer></nav>';
    resetPage('inbound');
    const canvas=el('canvas'),deck=StationDeck.create(trip,canvas),s=deck.s;
    const motion=Origin.settings.motion;
    const label=el('nav div'),title=el('h1');
    el('header span').textContent=word('berth')+'　 /　'+trip.craft+'　'+Origin.t('hull'+trip.craft);
    title.textContent=word('port');
    const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
    const finish=()=>{
      if(!live||live.root!==root)return;
      close();arrived();
    };
    live.skip=finish;action('skip',word('skip'),finish,true);
    DepartureAudio.scene('station');DepartureAudio.cue('tune');
    const ship={craft:trip.craft,extension:0};
    function approach(c,t){
      const p=motion?clamp(t/5):.65;
      c.drawImage(Art.sky,-800-85*p,-450,1770,900);
      c.drawImage(Art.planet,-950-55*p,195-55*p,1710,1710);
      c.save();c.translate(518-332*p,6);
      const zoom=.47+1.26*p*p;
      c.scale(.61*zoom,zoom);c.rotate(.32);
      const metal=c.createLinearGradient(-300,-280,200,290);
      for(const [x,a] of [[0,'#fff1c7'],[.21,'#7f8c9b'],[.46,'#2f425a'],[.72,'#101929'],[1,'#61829b']])metal.addColorStop(x,a);
      function rim(r,w,ink,a=0,b=Math.PI*2){
        c.strokeStyle=ink;c.lineWidth=w;c.beginPath();c.arc(0,0,r,a,b);c.stroke();
      }
      for(let i=0;i<8;i++){
        c.rotate(Math.PI/4);
        c.fillStyle='#1b293b';c.fillRect(45,-14,253,28);
        c.fillStyle='#8495a1';c.fillRect(45,-14,253,3);
        c.fillStyle='#ffb56d';c.fillRect(204,-7,33,4);
      }
      for(const [r,w,col] of [[305,38,'#0f1b2b'],[298,30,metal],[278,6,metal],[267,3,'#75dbff'],[84,32,metal],[60,18,'#111e31']])rim(r,w,col);
      for(let i=0;i<96;i++){
        const a=i*Math.PI/48;
        rim(298,17,i%4?'#0a1b2f':'#38516b',a,a+.054);
        rim(297,4,i%9?'#ffe0ab':'#51ecff',a,a+.042);
        if(i%8===0)rim(310,47,metal,a,a+.08);
      }
      c.rotate(-.32);
      c.fillStyle='#020912';c.fillRect(-100,-37,200,74);
      for(const j of [-1,1]){
        c.fillStyle='#73f9ff';c.fillRect(-96,j*37,194,3);
        c.fillStyle='#ffd17e';c.fillRect(j*98,-38,4,76);
      }
      c.restore();
      for(let i=0;i<12;i++){
        const x=249-((i*96+p*1100)%1152);
        const y=44+Math.max(0,205-x)*.18;
        c.fillStyle=i%3?'#9cefffaa':'#ffd584';c.fillRect(x,y,10,3);
      }
      c.save();c.translate(-720+910*(1-(1-p)**1.65),-85*(1-p)**2);
      c.rotate(.12*(1-p));const size=5.5-4.8*smooth(p);
      c.scale(size,size);
      BrokerArt.ship(c,ship,t,p<.55?.88:-.43,0,0,0,0);
      c.restore();
    }
    let phase=-1,prior=0;
    Object.assign(s.p,{x:7,y:.92});s.z=1.36;s.facing=-Math.PI/2;s.arriving=true;
    live.paint=t=>{
      const dt=t-prior;prior=t;
      if(!motion)t=9.7+t*.97;
      if(t>=14.5){finish();return}
      const step=t<5?0:t<8.65?1:t<10.2?2:3;
      if(step!==phase){
        label.textContent=word(['approach','braking','latched','welcome'][step]);
        if(step)DepartureAudio.cue(['','board','engage','open'][step]);
        phase=step;
      }
      if(t<5)sceneCanvas(c=>approach(c,t));
      else{
        const u=t-5;
        s.lift=Math.max(0,6-u*1.02);
        s.slide=smooth((u-4.5)/.83)*(1-smooth((u-6.3)/.93));
        if(u<5.1)s.time+=dt;
        else{
          if(s.p.y> -4.82)deck.keys.add('s');else deck.keys.clear();
          deck.update(Math.min(.08,dt));
        }
        const w=Math.min(1920,Math.round(canvas.clientWidth*devicePixelRatio));
        const h=Math.round(w*canvas.clientHeight/canvas.clientWidth);
        if(w&&h){
          if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
          canvas.getContext('2d').resetTransform();
          deck.render();
        }
      }
      canvas.style.opacity=motion?clamp(Math.min(t*2.5,Math.abs(t-5)*2.6,(14.5-t)*2)):1;
    };
    live.paint(0);
  }
  return {opening,station,inbound,briefing,get walking(){return !!live?.walk},get active(){return !!live}};
})();
