// The last action is taken in the world. The reader can only advance or reread it.
const Epilogue=(()=>{
  const copy={
    network:'모두의 주파수|An open frequency|みんなの周波数|共同的频率',
    net0:'나루에서 아이들이 물통에 이름을 쓰기 시작했다.\n줄을 서는 대신 학교에 가져갈 물통이었다.|At the ferry children marked bottles for school, no longer for the queue.|子供たちは学校に持って行く水筒に名前を書いた。|渡口的孩子们在上学用的水壶上写下名字。',
    net1:'네브의 새 관측소에서 첫 신호가 왔다.\n발신자는 내 이름을 물었다.|The new observatory asked for my name.|新しい観測所が私の名前を尋ねた。|新观测站询问了我的名字。',
    net2:'탈의 선장이 대신 대답했다.\n“세 곳의 지도를 열어 둔 사람이요.”|A captain answered. “The one who opened three maps.”|船長が答えた。「三枚の地図を公開した人だ。」|船长答道：“公开三张地图的那个人。”',
    net3:'그날부터 내 장부에 새 칸이 생겼다.\n가격 옆에, 처음으로 답장이 쌓였다.|A new column in my ledger. Replies beside prices.|値段の隣に返事が並ぶようになった。|账本的价格旁多了一栏回信。',
    parcel:'지구의 위치와 접근 좌표|Earth location and approach coordinates|地球の位置と進入座標|地球位置与接近坐标',
    offer:'지구 좌표의 매입 조건을 묻는다|Ask about selling Earth’s coordinates|地球の座標の買取条件を聞く|询问地球坐标的收购条件',
    ask:'세 관측값이 가리키는 곳을 찾았어요. 좌표를 드리면 누가 쓰게 되죠?|I found the source of all three readings. Who would use the coordinates?|三つの観測が指す場所を見つけました。座標は誰が使うんですか？|我找到了三份记录所指的地方。谁会用这些坐标？',
    slo:'물통을 들고 줄 서는 아이들을 아시죠? 조합에서 그 아이들이 살 수 있는 곳을 찾고 있어요. 먼저 지구에 연락해 볼 겁니다.|You’ve seen the children queuing for water. The union wants a home for them. We’ll contact Earth first.|水をくみに並ぶ子たちを見たでしょう。組合はあの子たちの住める場所を探しています。まず地球と交信します。|你见过排队打水的孩子吧？合作社在为他们寻找家园。我们会先联系地球。',
    neve:'이주선이 떠나기 전에 확인할 게 많아요. 관측 연합에서 지구에 대기 자료를 요청하려고 해요.|Before any settlers leave, the union needs to ask Earth for atmospheric readings.|移住船を出す前に、観測連合から地球へ大気の資料を求めます。|移民船出发前，观测联盟需要向地球索取大气资料。',
    tal:'길드에 정박한 이주선이 열두 척입니다. 선장들이 지구 관제소에 착륙 허가를 요청할 거예요.|Twelve colony ships are waiting here. Their captains want to ask Earth for landing clearance.|移民船が十二隻も停泊中です。船長たちが地球に着陸許可を求めます。|十二艘移民船停靠在这里。船长们想向地球申请着陆许可。',
    bid:'독점 거래로 {n}아크를 드리죠. 원본은 가지고 계셔도 됩니다.|{n} ARC for exclusive rights. Keep your original.|独占契約で{n}アークです。原本はお手元に。|独家交易价为{n}方舟币。原件由你保留。',
    deal:'독점 판매 조건을 확인한다|Review exclusive sale|独占契約を確認する|确认独家交易条款',
    warn:'확정하면 판매 결말이 시작됩니다. 지구 좌표는 다시 팔 수 없어요. 직접 찾아가는 건 다음 항해부터 가능합니다.|Confirm to see the sale ending. You cannot sell these coordinates again. You may visit Earth on a later voyage.|確定すると売却の結末へ進みます。再販売はできません。次の航海から自分で訪ねられます。|确认后进入出售结局。坐标无法再次出售。下次航行仍可亲自前往。',
    hold:'좌표는 일단 가지고 있을게요.|I’ll hold on to them for now.|今は手元に置きます。|我先保留坐标。',
    sell:'{n}아크에 판매 확정|Sell for {n} ARC|{n}アークで売却確定|确认以{n}方舟币出售',
    failed:'거래를 저장할 수 없습니다. 정거장 장부와 저장 공간을 확인하세요.|Could not save the sale. Check your ledger and storage.|取引を保存できません。台帳と空き容量を確認してください。|无法保存交易。请检查账本和存储空间。',
    guide:'지구 좌표를 팔려면 행성에서 루안, 이렌, 바루 중 한 명을 만나세요. 직접 방문하려면 장거리 항법 장비로 출항하세요.|Sell Earth’s coordinates to Ruan, Iren or Baru in person, or launch with deep flight gear to visit.|ルアン、イレン、バルのいずれかに座標を売るか、長距離装備で地球へ。|向鲁安、伊伦或巴鲁当面出售地球坐标，或安装长程设备亲自前往。',
    surface:'착륙 후 현지 상인에게 지구 좌표의 가격을 묻거나 거래를 미룰 수 있습니다.|Land to discuss Earth’s coordinates with a local buyer. Selling is optional.|着陸後、商人に地球の座標の値段を聞けます。売却は任意です。|着陆后可向当地商人询价，也可保留坐标。',
    flight:'지구에 도달하면 직접 방문 결말이 시작됩니다. 이번 항해에서는 좌표를 판매하지 않습니다.|Reaching Earth starts the visit ending. Your coordinates stay private this voyage.|到達すると訪問の結末へ。この航海では座標を売りません。|抵达地球后进入亲访结局。本次航行不出售坐标。',
    ending:'결말|Ending|結末|结局',
    replay:'결말 다시 보기|Replay ending|結末を再生|重看结局',
    next:'다음|Next|次へ|下一页',
    back:'이전|Back|戻る|上一页',
    resume:'항해 계속|Continue voyage|航海を続ける|继续航行',
    close:'이력으로|History|履歴へ|返回记录',
    sale:'먼저 도착한 소식|News that arrived in time|間に合った知らせ|及时抵达的消息',
    visit:'창문을 열어 둔 별|A window left open|窓の開いた星|开着窗的星球',
    entry:'정보 거래 장부|Broker ledger|情報取引台帳|情报交易簿',
    radio:'수신 기록|Transmission|受信記録|接收记录',
    home:'아르켄|Arken|アルケン|阿尔肯',
    light:'태양계 외곽|Edge of the Solar System|太陽系外縁|太阳系边缘',
    sale0:'지구 옆에 가격을 적었다.\n전송 버튼을 누르기 전에, 한 번 더 그 작은 점을 보았다.|I wrote a price beside Earth.\nBefore transmitting, I looked at that tiny dot one more time.|地球の隣に値段を書いた。\n送信する前に、もう一度だけあの小さな点を見た。|我在地球旁写下了价格。\n发送前，又看了一眼那颗小小的光点。',
    sale1:'고향을 살릴 수 있었던 광맥의 좌표도 누군가의 장부에 있었다.\n그날 밤에는, 거기에만 있었다.|The coordinates of the vein that could have saved my home were in a ledger too.\nThat night, they went no further.|故郷を救えた鉱脈の座標も、誰かの台帳にあった。\nあの夜は、そこにしかなかった。|能拯救故乡的矿脉坐标，也曾写在某本账簿上。\n那一夜，它只留在了纸上。',
    sloNews:'“아이들이 지구에 보낼 첫 편지를 쓰고 있어요.\n다들 비가 오면 물통을 어디에 놓느냐고 묻네요.”|“The children are writing to Earth.\nThey all want to know where you put your water cans when it rains.”|「子どもたちが地球に手紙を書いています。\n雨の日、水瓶をどこに置くのか聞きたいそうです」|“孩子们正在给地球写第一封信。\n他们都想知道，下雨时水桶该放在哪里。”',
    neveNews:'“첫 송신에 관측소 주소를 넣었어요.\n누군가 답을 보내고 싶어도 어디로 보낼지 모르면 안 되니까요.”|“We put our observatory address in the first transmission.\nSomeone might want to write back.”|「最初の通信に観測所の住所を添えました。\n返事を書きたい人がいるかもしれませんから」|“第一次发信时，我们附上了观测站的地址。\n也许有人想回信呢。”',
    talNews:'“열두 척의 선장이 첫 교신 문구를 정했습니다.\n‘들어가도 될까요?’”|“The twelve captains agreed on a first message.\n‘May we come in?’”|「十二人の船長が最初の通信文を決めました。\n『お邪魔してもいいですか』」|“十二位船长商定了第一句话。\n‘我们可以进来吗？’”',
    sale3:'내 배는 아직 부두에 있었다.\n내가 발견한 별을 향해, 그들의 목소리가 먼저 떠났다.|My ship was still at the dock.\nTheir voices had gone ahead, bound for the world I found.|私の船はまだ桟橋にいた。\n私が見つけた星へ、彼らの声が先に旅立った。|我的船还停在码头。\n他们的声音已经出发，飞向我发现的星球。',
    letter:'슬로의 아이들이 보낸 편지를 꺼냈다.\n“비가 올 때 물통은 어디에 놓아요?”|I unfolded the letter from the children of Slo.\n“Where do you put the cans when it rains?”|スロの子どもたちの手紙を開いた。\n「雨の日、水瓶はどこに置くの？」|我展开斯洛孩子们的信。\n“下雨时，水桶该放在哪里？”',
    visit0:'좌표를 수천 번이나 들여다봤다.\n막상 여기서 보니 손끝 하나로 가릴 수 있었다.|I had read the coordinates a thousand times.\nFrom here I could hide the whole place behind a fingertip.|何千回も座標を見返した。\nここからなら、指先一つで隠せる。|我看过那串坐标几千次。\n可在这里，一根手指就能遮住它。',
    visit1:'수신기가 오래전에 떠난 전파를 붙잡았다.\n빗소리. 짖는 개. “창문 좀 닫아 줄래?”|The receiver caught a transmission sent long ago.\nRain. A dog barking. “Would you close the window?”|受信機が遠い昔の電波を捉えた。\n雨の音。犬の声。「窓を閉めてくれる？」|接收器捕捉到很久以前发出的电波。\n雨声。狗叫声。“能把窗户关一下吗？”',
    visit2:'나는 숨을 죽이고 그 뒤의 소리를 기다렸다.\n벽 너머, 공기를 밀어 넣는 기계 소리. 끝내 들리지 않았다.|I held my breath, waiting for the sound behind it.\nThe hum of a pump pushing air through the wall. It never came.|息を止めて、その奥の音を待った。\n壁の向こうの送風機。いつまでも聞こえなかった。|我屏住呼吸，等着背景里的声音。\n墙后输送空气的机器声。始终没有响起。',
    visit3:'“조금만 더 열어 두자.”\n나는 그 짧은 대답을 다시 재생했다.|“Let’s leave it open a little longer.”\nI played that short reply again.|「もう少し開けておこうよ」\nその短い返事を、もう一度再生した。|“再开一会儿吧。”\n我把这句简短的回答又放了一遍。'
  };
  const t=k=>copy[k].split('|')[Math.max(0,['ko','en','ja','zh-Hans'].indexOf(typeof Origin==='undefined'?'ko':Origin.settings.language))];
  function pages(e){
    if(e.kind==='network')return ['slo','neve','tal','network'].map((p,i)=>[i===3?t(p):StationOrders.t(p),t('net'+i)]);
    const sold=e.kind==='sale',who=sold?StationOrders.t(e.port):DeepSpace.t(e.route);
    return sold?[[t('entry')+'   /   +'+e.price+' ARC',t('sale0')],[t('home'),t('sale1')],
      [who,t(e.port+'News')],[t('sale'),t('sale3')]]:
      [[t('light')+'   /   '+who,t(e.buyer==='slo'?'letter':'visit0')],[t('radio'),t('visit1')],[t('home'),t('visit2')],[t('visit'),t('visit3')]];
  }
  let session=null;
  function show(e,owner,save,done){
    if(session||!e||save&&e.seen)return;
    const replay=!save,previous=document.activeElement,inert=owner.inert;
    const screen=document.createElement('section'),story=pages(e);
    screen.id='epilogue';screen.dataset.motion=Origin.settings.motion;screen.dataset.kind=e.kind;screen.dataset.port=e.port||'';screen.setAttribute('aria-label',t('ending'));
    screen.innerHTML='<div class="epSky"><div class="epBeam"></div><div class="epStar"></div><div class="epTransmission"></div></div>'+
      '<header><span>✦　ORIGIN ORBIT</span><span></span></header><article aria-live="polite"><small></small><h1></h1><p></p></article>'+
      '<footer><button></button><div></div><button></button></footer>';
    const signal=screen.querySelector('.epTransmission');
    for(let i=0;i<104;i++){
      const bar=document.createElement('i');
      bar.style.height=(2+Math.pow(Math.sin(i*.141),2)*(45+40*Math.cos(i*1.7)))+'%';
      bar.style.animationDelay=(-i*.03)+'s';
      signal.append(bar);
    }
    const [prev,next]=screen.querySelectorAll('button');
    const bars=screen.querySelector('footer div');
    for(let n=0;n<4;n++)bars.append(document.createElement('i'));
    owner.inert=true;
    (document.fullscreenElement||document.body).append(screen);
    let step=replay?0:e.step||0;
    function paint(){
      DepartureAudio.epilogue?.(e.kind,step);
      screen.dataset.page=step;
      screen.querySelector('header span:last-child').textContent=t('ending')+'　 /　0'+(e.kind==='sale'?1:e.kind==='visit'?2:3);
      screen.querySelector('small').textContent='0'+(step+1)+'　 /　04';
      screen.querySelector('h1').textContent=story[step][0];
      screen.querySelector('p').textContent=story[step][1];
      prev.hidden=!step;prev.textContent=t('back');
      next.textContent=step===3?t(replay?'close':'resume'):t('next');
      Array.from(bars.children).forEach((node,i)=>node.classList.toggle('lit',i<=step));
      next.focus({preventScroll:true});
      if(!replay){e.step=step;save()}
    }
    function move(by){
      if(step+by<0)return;
      if(step+by<4){step+=by;paint();DepartureAudio.cue(by<0?'back':e.kind==='visit'?['open','tune','close','open'][step]:['open','advance','board','close'][step]);return}
      if(!replay){e.seen=true;save()}
      DepartureAudio.epilogue?.();
      screen.remove();owner.inert=inert;session=null;previous?.focus({preventScroll:true});done?.();
    }
    prev.onclick=()=>move(-1);next.onclick=()=>move(1);
    session={move,prev,next,replay};
    paint();
  }
  if(typeof window!=='undefined')window.addEventListener('keydown',e=>{
    if(!session||e.ctrlKey||e.metaKey||e.altKey)return;
    e.stopImmediatePropagation();e.preventDefault();if(e.repeat)return;
    const {move,prev,next,replay}=session;
    if(e.key==='Enter'||e.key===' ')move(document.activeElement===prev?-1:1);
    if(e.key==='ArrowRight'||e.key==='ArrowDown')move(1);
    if(e.key==='ArrowLeft'||e.key==='ArrowUp'||e.key==='Escape'&&!replay)move(-1);
    if(e.key==='Escape'&&replay)move(4);
    if(e.key==='Tab')(document.activeElement===next&&!prev.hidden?prev:next).focus();
  },true);
  return {t,show,get active(){return !!session}};
})();
