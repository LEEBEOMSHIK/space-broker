// A sector is flown in local coordinates. Light-years are crossed only in transit.
const DeepSpace=(()=>{
  const copy={
    deep:'장거리 항법|Deep flight|長距離航法|长程导航',
    earth:'지구|Earth|地球|地球',
    course:'태양계 항로|Solar passage|太陽系航路|太阳系航线',
    fix:'도약 지점|Jump point|跳躍点|跃迁点',
    aperture:'웜홀 입구|Aperture|ワームホール入口|虫洞入口',
    unlock:'장거리 항법에서 탑승 기체의 항성 좌표 보정기를 개발하세요.|Fit a star tracker on your ship in Deep flight.|長距離航法で搭乗機の恒星座標補正器を開発しよう。|在长程导航中为当前舰船开发恒星坐标校正器。',
    atlas:'항성 좌표 보정기|Star tracker|恒星座標補正器|恒星坐标校正器',
    lens:'웜홀 간섭계|Wormhole interferometer|ワームホール干渉計|虫洞干涉仪',
    jump:'장거리 도약 기관|Long-range drive|長距離跳躍機関|远程跃迁引擎',
    atlasInfo:'세 관측 자료로 지구의 위치를 계산합니다. 두 경로에 공통으로 필요합니다.|Calibrate Earth’s position from three observations. Required for both paths.|三つの記録から地球の位置を算出。両航路で必要。|用三份观测资料定位地球。两条路线均需安装。',
    lensInfo:'두 곳에서 별빛의 변위를 비교하세요. 굴절 흔적 세 곳을 따라가면 웜홀이 열릴 위치가 드러납니다.|Compare starlight at two points. Fly through three distortions to locate the next opening.|二地点で星のずれを比較。三つの屈折跡を通ると次の開口位置が分かります。|在两处对比星光位移。穿过三处折射痕迹，定位下一次开启的位置。',
    jumpInfo:'추가 항로 1개와 기함전을 돌파한 뒤 도약합니다. 선체 내구도는 이어지고 구간 보상은 초기화됩니다.|Clear another route and flagship to jump. Hull damage carries over. Route perks reset.|さらに一航路と旗艦戦を突破して跳躍。船体損傷は残り、航路強化はリセット。|再通过一条航线和旗舰战后跃迁。保留船体损伤，重置航线奖励。',
    locked:'관측 의뢰에서 세 자료를 모아 기준별을 대조하세요.|Align all three records in Survey jobs.|観測依頼で三つの資料を照合しよう。|在观测委托中比对三份记录。',
    ready:'이 기체로 출항해 슬로행 기함전을 끝내면 착륙 대신 지구행을 선택할 수 있습니다.|Launch in this ship. After the Slo flagship, choose Earth instead of landing.|この機体で出航。スロの旗艦戦後に地球行きを選べます。|驾驶此船出航。在斯洛旗舰战后可选择前往地球。',
    data:'연구 자료|Data|研究資料|研究资料',
    fitted:'장착됨|Installed|装着済み|已安装',
    first:'첫 도달|First contact|初到達|首次抵达',
    choose:'목적지 선택|Destination|目的地|选择目的地',
    jumpEnd:'태양계 진입|Enter Solar System|太陽系進入|进入太阳系',
    jumpEndInfo:'금빛 항법점으로 기수를 돌려 전진하세요. 중심을 통과하면 지구 관측 지점으로 도약합니다.|Point at the gold fix and fly through its centre to jump to Earth’s observation point.|金の航法点に機首を合わせて通過すると跳躍します。|对准金色导航点，穿过中心跃迁。',
    seek:'미약한 변위 신호|Faint distortion|微弱な歪み|微弱畸变信号',
    closer:'청록색 탐색 구역으로 접근하세요. 신호가 강해지면 측정 지점이 드러납니다.|Approach the teal area to resolve the source.|青緑の区域に接近して発信点を探そう。|靠近青色区域以确定信号源。',
    record:'측정 시작|Start recording|測定開始|开始测量',
    measuring:'개방 주기 측정 중|Recording cycle|周期測定中|记录周期中',
    analyze:'관측값 분석|Analyse signal|観測値を解析|分析记录',
    baseline:'두 번째 관측점|Second sighting|第2観測点|第二观测点',
    baselineInfo:'다른 각도에서 같은 별을 관측해 신호 방향을 찾으세요.|Observe the same star from a new angle to resolve the bearing.|別の角度から同じ星を観測し、方角を特定しよう。|从另一角度观测同一颗星，确定信号方位。',
    compare:'별빛의 변위 대조|Compare star positions|星のずれを比較|对比星光位移',
    trace:'굴절 흔적|Light trace|屈折跡|折射痕迹',
    traceInfo:'푸른 빛이 갈라진 틈을 통과하세요. 다음 흔적은 금빛으로 표시됩니다.|Fly through the blue split. Gold marks the next bearing.|青い光の裂け目を通過しよう。金色は次の方角。|穿过蓝色光隙。金色标记指向下一处。',
    steer:'기수를 돌려 틈으로 전진하세요.|Turn your bow toward the split and thrust forward.|裂け目に機首を向けて前進しよう。|将舰首对准光隙并向前推进。',
    retry:'입구에서 잠시 물러난 뒤 기수를 돌려 다시 진입하세요.|Back away, face the centre and fly in again.|入口から離れ、中心に向けて再進入しよう。|后退一段距离，重新对准中心驶入。',
    opening:'다음 개방|Opens in|次の開口|下次开启',
    closing:'폐쇄까지|Closes in|閉鎖まで|距离关闭',
    enter:'입구를 향해 기수를 맞추고 열릴 때 중심으로 진입하세요.|Face the aperture and fly into its centre when open.|機首を合わせて開口中に中心へ。|对准入口，在开启时飞入中心。',
    transit:'시공간 통과 중|In transit|通過中|穿越中',
    back:'항로 지도로 복귀|Back to chart|航路図へ|返回航线图',
    arrived:'태양계 외곽  /  광학 관측|Solar outskirts  /  Optical feed|太陽系外縁  /  光学観測|太阳系边缘  /  光学观测',
    signal:'전파 잡음 사이로 빗소리가 들린다. 그 뒤로 누군가 창문을 닫는다.|Rain through the radio static. Then someone closes a window.|雑音に混じって雨音が聞こえる。誰かが窓を閉めた。|电波杂音中传来雨声。有人关上了窗户。',
    soldThought:'장부엔 가격이 남았다. 저 빛은 거기에 다 적히지 않았다.|The ledger holds the price. It could never hold all that light.|台帳に値段は残った。あの光までは書ききれなかった。|账本上留下了价格，却写不尽那一点光。',
    thought:'처음으로 가격을 적지 않은 좌표다.|The first coordinates I never put a price on.|初めて値を付けなかった座標だ。|这是我第一次没有给坐标标价。',
    log:'지구 접근 기록|Earth approach|地球接近記録|地球接近记录'
  };
  const t=id=>copy[id].split('|')[Math.max(0,['ko','en','ja','zh-Hans'].indexOf(Origin.settings.language))];
  const span='41.6 ly';
  function choices(r,fit){
    const parts=fit?.interstellar;
    if(!parts?.includes('atlas')||r.mode!=='map'||r.path.at(-1)!=='flag')return [];
    if(r.deepLeg)return parts.includes('jump')?['jumpEnd']:[];
    return r.destination?[]:['lens','jump'].filter(id=>parts.includes(id));
  }
  // Choose a clear aperture, keeping the sensor fix separate from the exit.
  function point(p,d,rocks,angle){
    let best,score=-Infinity;
    for(let i=0;i<24;i++){
      const a=angle+(i%2?1:-1)*Math.ceil(i/2)*Math.PI/12;
      const q={x:p.x+d*Math.cos(a),y:p.y+d*Math.sin(a),z:0};
      const clearance=rocks.reduce((n,o)=>Math.min(n,Math.hypot(q.x-o.x,q.y-o.y)-o.r),260);
      if(clearance>score){best=q;score=clearance}
      if(score>=240)break;
    }
    return best;
  }
  function begin(id,p,rocks=[],random=Math.random){
    // A drive pilot has already flown a second route and defeated its flagship.
    // The interferometer trades that extra fight for a flight of its own.
    const lens=id==='lens',angle=random()*Math.PI*2,fix=point(p,lens?1450:960,rocks,angle);
    if(!lens)return {kind:'jump',stage:'align',elapsed:0,fix,mouth:fix};
    const bend=random()<.5?-1:1;
    const baseline=point(fix,1960,rocks,angle+bend*1.51);
    let last=baseline;
    const trail=[.18,-.92,.56].map((offset,i)=>{
      last=point(last,1560+i*125,rocks,angle+bend*offset);
      return last;
    });
    return {kind:'lens',stage:'seek',elapsed:0,fix,baseline,trail,trace:0,
      area:{x:fix.x+100*Math.cos(p.a),y:fix.y+100*Math.sin(p.a),z:0},
      mouth:point(last,1920,rocks,angle-bend*.45)};
  }
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  function target(d,p){
    if(d.stage==='align'||d.stage==='transit')return d.mouth;
    if(d.stage==='parallax')return d.baseline;
    if(d.stage==='trace')return d.trail[d.trace];
    return distance(p,d.fix)>280?d.area:d.fix;
  }
  function use(d,p){
    if(d.stage==='seek'&&distance(p,d.fix)<=150)d.stage='measuring';
    // Existing saves without a second sighting retain their original solution.
    else if(d.stage==='analyze')d.stage=d.baseline?'parallax':'align';
    else if(d.stage==='parallax'&&distance(p,d.baseline)<=150)d.stage='trace';
    else return false;
    d.elapsed=0;return true;
  }
  const windowAt=d=>d.kind==='jump'||d.elapsed%16>=7;
  function approaching(p,q,radius,cosine){
    const x=q.x-p.x,y=q.y-p.y,r=Math.hypot(x,y);
    return r<=radius&&x*Math.cos(p.a)+y*Math.sin(p.a)>=r*cosine&&x*p.vx+y*p.vy>r*8;
  }
  function step(d,p,dt){
    if(!(dt>0&&Number.isFinite(dt)))return;
    d.elapsed+=dt;
    if(d.stage==='measuring'&&d.elapsed>=6){
      d.elapsed=0;d.stage='analyze';
    }else if(d.stage==='trace'&&approaching(p,d.trail[d.trace],128,.48)){
      d.trace++;d.elapsed=0;
      if(d.trace===d.trail.length)d.stage='align';
    }else if(d.stage==='align'&&windowAt(d)&&approaching(p,d.mouth,96,.8)){
      d.stage='transit';d.elapsed=0;
    }else if(d.stage==='transit'&&d.elapsed>=2.6)d.stage='arrived';
  }
  function goal(d,p){
    const label=d.kind==='jump'?'fix':d.stage==='trace'?'trace':d.stage==='parallax'?'baseline':
      ['align','transit'].includes(d.stage)?'aperture':'seek';
    return {point:target(d,p),label:t(label),edge:0,reach:label==='trace'?128:['seek','baseline'].includes(label)?150:96,color:d.kind==='jump'?'#ffcf87':'#8dfaf0'};
  }
  function readout(d,p){
    const action=PilotInput.label('e')+'　';
    if(d.stage==='seek'){
      const r=distance(p,d.fix);
      return [t('seek')+' · '+Math.max(1,Math.min(100,Math.round(15000/Math.max(1,r))))+'%',r<=150?action+t('record'):t('closer')];
    }
    if(d.stage==='measuring')return [t('measuring'),Math.ceil(6-d.elapsed)+' s'];
    if(d.stage==='analyze')return [t('lens'),action+t('analyze')];
    if(d.stage==='parallax')return [t('baseline'),distance(p,d.baseline)<=150?action+t('compare'):t('baselineInfo')];
    if(d.stage==='trace'){
      const r=distance(p,d.trail[d.trace]);
      return [t('trace')+' · '+(d.trace+1)+' / '+d.trail.length,r<35?t('retry'):r<190?t('steer'):t('traceInfo')];
    }
    if(d.stage==='align'){
      if(distance(p,d.mouth)<35)return [t(d.kind==='jump'?'fix':'aperture'),t('retry')];
      if(d.kind==='jump')return [t('jumpEnd'),t('jumpEndInfo')];
      const open=windowAt(d);
      return [t(open?'closing':'opening')+' · '+Math.ceil((open?16:7)-d.elapsed%16)+' s',t('enter')];
    }
    return [t('transit'),span];
  }
  return {t,span,choices,begin,target,use,step,windowAt,goal,readout};
})();
