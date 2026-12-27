// Chart and cockpit use the same waypoint names and the same sensor range.
const RouteChart=(()=>{
  const copy={
    landing:['착륙 접근','Final approach','着陸進入','着陆进近'],
    landingLine:['평탄한 땅을 고르고 수평 속도를 줄이세요. 지면이 가까워지면 하강 속도를 낮춰 착륙 다리를 내려놓으세요.','Pick level ground and brake. Slow your descent near the surface to settle on the landing legs.','平地を選び減速。地面に近づいたら降下速度を落とし、脚を接地させます。','选择平地并减速。接近地面时缓慢下降，让起落架平稳着地。'],
    landingInput:['X 감속　 V 하강　 Shift 정밀 제어','X Brake　 V Descend　 Shift Fine control','X 減速　 V 降下　 Shift 微調整','X 减速　 V 下降　 Shift 微调'],
    gather:['발밑의 자원','Within reach','足元の資源','身边的资源'],
    gatherLine:['지금 이곳에서 자원을 채집할 수 있습니다. 떨어진 시료는 가까이 있으면 우주복이 끌어당깁니다.','Gather from this deposit. Stay nearby and your suit will pull in the loose samples.','ここで採取できます。近くにいればスーツが試料を引き寄せます。','在此采集资源。留在附近，太空服会吸入掉落的样本。'],
    gatherInput:['E 채집','E Gather','E 採取','E 采集'],
    trade:['루안에게 정보 제시','An offer for Ruan','ルアンに情報を提示','向卢安出示情报'],
    tradeLine:['팔 정보를 고르면 루안이 가격을 제시합니다. 수락하면 아크를 받습니다. 원본은 남지만 같은 정보는 한 번만 팔 수 있습니다.','Choose your intel and review Ruan’s offer in Arcs. A sale keeps your original but each finding can only be sold once.','情報を選び、ルアンの提示額を確認。売却後も原本は残りますが、同じ情報は一度しか売れません。','选择情报并查看卢安的报价。成交后保留原件，每条情报只能卖一次。'],
    tradeInput:['E 대화　→　정보 제시　→　가격 확인','E Talk　→　Offer intel　→　Review price','E 話す　→　情報提示　→　金額確認','E 交谈　→　出示情报　→　确认价格'],
    link:['공격 연계','Chain attacks','攻撃連携','连击'],
    followShot:['근접 명중　→　2.4초 안에 Space 사격','Melee hit　→　Space to shoot within 2.4 s','近接命中　→　2.4秒以内に Space 射撃','近战命中　→　2.4 秒内按 Space 射击'],
    followSwing:['사격 명중　→　2.4초 안에 F 근접 공격','Shot landed　→　F to strike within 2.4 s','射撃命中　→　2.4秒以内に F 近接','射击命中　→　2.4 秒内按 F 近战'],
    finisher:['전용 연계기 준비','Finisher ready','連携技の準備完了','连携技就绪'],
    finisherLine:['연계에 성공했습니다. 몸에 오라가 남아 있는 동안 전용 연계기를 쓸 수 있습니다.','Chain complete. Trigger your finisher while the aura surrounds your suit.','連携成功。スーツにオーラが残る間、専用連携技を発動できます。','连击成功。在光环消失前发动专属连携技。'],
    finisherInput:['Q 연계기　 /　오라 지속 4초','Q Finisher　 /　4 s aura','Q 連携技　 /　オーラ 4秒','Q 连携技　 /　光环 4 秒'],
    continuePlay:['계속하기','Continue','続ける','继续'],
    firstCall:['슬로 시장  /  루안','Slo market  /  Ruan','スロ市場  /  ルアン','斯洛市场  /  卢安'],
    firstTitle:['첫 거래','First commission','初めての取引','第一笔交易'],
    firstLine:['“어제 뜬 수송선이 아직 안 왔어요. 낡은 항로도는 이제 못 믿겠어요. 직접 보고 온 길이라면, 제가 사죠.”','“Yesterday’s freighter never arrived. I can’t trust the old charts. Bring me a route you’ve flown yourself. I’ll pay.”','「昨日の輸送船がまだ来ない。古い航路図はもう信用できない。あなたが飛んで確かめた航路なら、私が買うよ。」','“昨天出发的货船还没到。旧星图已经不可靠了。如果是你亲自飞过的航线，我愿意买。”'],
    firstGoal:['“슬로에 도착하면 시장으로 와요. 제 이름은 루안이에요.”','“Come find me at the market when you reach Slo. My name’s Ruan.”','「スロに着いたら市場へ来て。私はルアン。」','“抵达斯洛后来市场找我。我叫卢安。”'],
    flyTitle:['파편 사이로','Through the debris','瓦礫帯を抜けて','穿越碎片带'],
    flyLine:['기체는 목표를 향해 자동으로 전진합니다. 파편을 피하거나 부수세요. 빛나는 자원에 가까이 가면 자동으로 회수합니다.','Your ship cruises toward the waypoint. Dodge or break rocks. Fly close to glowing salvage to collect it.','目標へ自動で前進します。岩を避けるか破壊し、光る資源に近づいて回収しましょう。','飞船会自动向目标前进。避开或击碎岩石，靠近发光的资源即可自动回收。'],
    flyInput:['A/D 좌우 이동　 W/S 가속·제동　 Space 공격','A/D Strafe　 W/S Throttle & brake　 Space Fire','A/D 左右移動　 W/S 加減速　 Space 攻撃','A/D 横移　 W/S 加速与制动　 Space 攻击'],
    contactTitle:['요격대 접근','Interceptors inbound','迎撃隊接近','拦截队接近'],
    contactLine:['첫 관측 기록을 저장했습니다. 항로 유도가 꺼졌습니다. 직접 기체를 조종해 요격대를 격파하세요.','First reading saved. Guidance is offline. Take the helm and destroy the interceptors.','最初の観測記録を保存。誘導が切れました。機体を操縦して迎撃隊を撃破しましょう。','已保存首次观测记录。导航已关闭。请手动驾驶，击毁拦截队。'],
    gateTitle:['다음 항로로','Onward','次の航路へ','前往下一航段'],
    gateLine:['요격대를 격파해 보상을 받았습니다. 주변에 남은 자원을 더 회수해도 좋습니다.','Patrol destroyed. Reward secured. You can still collect nearby salvage.','迎撃隊を撃破し、報酬を獲得しました。周囲の資源はまだ回収できます。','拦截队已消灭，奖励已领取。还可以继续回收附近的资源。'],
    gateGoal:['청록색 고리 안으로 직접 비행하면 다음 항로가 열립니다.','Pilot your ship into the teal ring to chart the next leg.','青緑のリングに飛び込むと次の航路を選べます。','驾驶飞船进入青色光环，选择下一段航线。'],
    resumeFlight:['조종 재개','Resume flight','操縦再開','继续驾驶'],
    manualInput:['A/D 선회　 W/S 추진·제동','A/D Turn　 W/S Thrust & brake','A/D 旋回　 W/S 推進・制動','A/D 转向　 W/S 推进与制动'],
    vectorInput:['WASD 이동','WASD Move','WASD 移動','WASD 移动'],
    briefingLaunch:['출항하기','Launch','出航する','启航'],
    merchant:['이동 상선','Trade ship','交易船','商船'],
    barter:['장비 교환','Barter','装備交換','装备交换'],
    barterInfo:['상인에게 무장 부품을 넘겨 화력 10%p를 잃고 선체를 최대 55 수리합니다.','Trade 10 points of firepower for up to 55 hull repairs.','火力を10ポイント手放し、船体を最大55修理。','用10个百分点的火力换取最多55点船体修复。'],
    elite:['정예 호위대','Elite escort','精鋭護衛隊','精锐护航队'],
    pierce:['관통 탄두','Penetrator','徹甲弾','穿甲弹'],
    pierceInfo:['중형함과 호위대를 격파하면 화력 +35%p, 선체 수리 최대 15.','Destroy the cruiser and escorts for +35 power and up to 15 hull.','巡洋艦と護衛を撃破。火力+35ポイント、船体修理は最大15。','击毁巡洋舰和护卫舰，火力加成提高35个百分点，修复最多15点船体。'],
    signal:['미지의 신호','Unknown signal','謎の信号','未知信号'],
    echo:['신호 복원','Echo scan','信号復元','信号复原'],
    echoInfo:['신호를 복원해 보상 탐지 범위 +2구역, 피해 감소 +5%p.','Decode the signal for +2 reward visibility and 5 points of damage reduction.','報酬の探知範囲+2区画、軽減率+5ポイント。','奖励探测范围增加2区，减伤率增加5个百分点。'],
    raiders:['약탈선단','Raiders','略奪船団','劫掠舰队'],
    bounty:['전리품','Spoils','戦利品','战利品'],
    bountyInfo:['약탈선단을 격파하면 화력 +15%p, 선체 수리 최대 25.','Defeat the raiders for +15 power and up to 25 hull.','略奪船団撃破で火力+15ポイント、船体修理は最大25。','歼灭劫掠舰队，火力加成提高15个百分点，修复最多25点船体。'],
    storm:['파편 폭풍','Debris storm','破片嵐','碎片风暴'],
    capacitor:['축전기','Capacitor','蓄電器','电容器'],
    capacitorInfo:['밀집한 파편을 뚫고 축전기를 회수하면 화력 +20%p.','Cross dense debris for 20 more points of firepower.','破片の嵐を抜けて火力+20ポイント。','穿过密集碎片，火力加成提高20个百分点。'],
    haven:['은신처','Shelter','避難所','避难所'],
    shield:['보강판','Bracing','補強板','加固板'],
    shieldInfo:['피해 감소 +8%p, 선체 수리 최대 10.','Gain 8 points of damage reduction and up to 10 hull.','軽減率+8ポイント、船体修理は最大10。','减伤率增加8个百分点，修复最多10点船体。'],
    port:['출발 기지','Home port','出発基地','出发基地'],
    relay:['감청 위성','Listening post','傍受衛星','监听卫星'],
    belt:['외곽 파편대','Outer belt','外縁の岩帯','外环碎片带'],
    jet:['추진 실험장','Test range','試験宙域','推进试验场'],
    dock:['정비 도크','Repair dock','整備ドック','维修船坞'],
    array:['광학 기지','Optics lab','光学基地','光学基地'],
    convoy:['무장 수송대','Armed convoy','輸送船団','武装船队'],
    forge:['궤도 조선소','Shipyard','造船所','轨道船厂'],
    gate:['궤도 봉쇄선','Blockade','軌道封鎖線','轨道封锁线'],
    wreck:['난파선 밀집대','Wreck field','難破船群','沉船区'],
    lee:['외곽 우회로','Outer passage','外周迂回路','外围航道'],
    cache:['구조 중계소','Rescue relay','救難中継所','救援站'],
    rack:['무기 저장고','Arsenal','弾薬庫','军械库'],
    flag:['최종 기함','Flagship','最終旗艦','最终旗舰'],
    seal:['봉쇄 돌파','Breakthrough','封鎖突破','突破封锁'],
    sealInfo:['봉쇄선을 돌파하고 선체를 최대 20 수리합니다.','Break the blockade and repair up to 20 hull.','封鎖を突破し、船体を最大20修理。','突破封锁，修复最多20点船体。'],
    breach:['관통 코일','Piercing coil','貫通コイル','穿甲线圈'],
    breachInfo:['파편이 많습니다. 통과하면 화력 +30%p.','Dense debris. Gain +30 points of firepower.','破片多数。火力+30ポイント。','碎片密集。火力加成提高30个百分点。'],
    ward:['완충 외피','Ablative skin','緩衝外装','缓冲外壳'],
    wardInfo:['파편이 적습니다. 통과하면 피해 감소 +10%p.','Sparse debris. Gain 10 points of damage reduction.','破片少数。軽減率+10ポイント。','碎片较少。减伤增加10个百分点。'],
    kit:['응급 패치','Repair kit','補修材','应急补丁'],
    kitInfo:['연승을 유지하며 선체를 최대 40 수리합니다.','Repair up to 40 hull without losing your streak.','連勝を維持して船体を最大40修理。','保留连胜，最多修复40点船体。'],
    overdrive:['과충전 탄약','Hot rounds','過充電弾','过载弹药'],
    overdriveInfo:['남은 항해 동안 화력 +45%p. 별도 수리는 없습니다.','Gain 45 points of firepower for the rest of this voyage. No repair.','今回の航行中は火力+45ポイント。修理なし。','本次航行剩余时间内火力加成提高45个百分点。无修复。'],
    siege:['보스전','Boss fight','ボス戦','首领战'],
    drift:['파편 항로','Debris lane','破片航路','碎片航线'],
    inward:['내곽 항로','Inner route','内周航路','内圈航路'],
    slo:['슬로','Slo','スロ','斯洛'],
    scan:['신호 분석기','Signal array','信号分析器','信号分析器'],
    power:['탄두 증폭기','Amplifier','弾頭増幅器','战斗部增幅器'],
    drive:['고출력 엔진','Thrusters','高出力エンジン','高功率引擎'],
    patch:['긴급 수리','Repairs','応急修理','紧急维修'],
    laser:['보조 레이저','Auxiliary laser','補助レーザー','辅助激光'],
    salvo:['자동 미사일','Auto missiles','自動ミサイル','自动导弹'],
    armor:['복합 장갑','Plating','複合装甲','复合装甲'],
    report:['항로 정보','Route intel','航路情報','航线情报'],
    scanInfo:['두 구역 앞까지 보상을 미리 확인합니다.','Reveal rewards two sectors ahead.','2区画先まで報酬を表示。','提前显示两个区域的奖励。'],
    powerInfo:['적 함선에 주는 피해가 35% 증가합니다.','Deal 35% more damage to enemy ships.','敵艦へのダメージが35%増加。','对敌舰造成的伤害提升35%。'],
    driveInfo:['최대 속도와 가속력이 20% 증가합니다.','Top speed and acceleration +20%.','最高速度と加速力が20%増加。','最高速度和加速度提升20%。'],
    patchInfo:['즉시 수리 최대 50 · 피해 감소 +10%p. 선체 60 이하에서 한 번 자동 수리합니다.','Repair up to 50 hull and add 10 pts of damage reduction. Auto-repair once at 60 hull or less.','船体を最大50回復し、ダメージ軽減率が10ポイント上昇。船体60以下で一度だけ自動修理。','立即修复最多50点船体，减伤率增加10个百分点。船体降至60或以下时自动修复一次。'],
    reserve:['예비 수리','Reserve','予備修理','备用维修'],
    repaired:['선체 수리','Repaired','船体修理','船体修复'],
    repairCap:['최대 수리','Max repair','最大修理','修复上限'],
    firepower:['화력','Power','火力','火力'],
    taken:['받는 피해','Damage taken','被ダメージ','承受伤害'],
    tuned:['승리 후 예상 성능','After victory','勝利後の性能','胜利后性能'],
    streak:['연승','Win streak','連勝','连胜'],
    breakChain:['정비하면 연승이 끝납니다.','Docking ends your streak.','整備で連勝が途切れます。','维修将中断连胜。'],
    included:['합계에 포함','Included in totals','合計に反映済み','已计入总值'],
    laserInfo:['정면의 적에게 보조 레이저를 자동 발사합니다.','Fire a laser automatically at targets ahead.','正面の敵にレーザーを自動発射。','自动向正面敌人发射激光。'],
    salvoInfo:['미사일 재장전이 3.5초에서 2초로 줄고 자동 발사가 켜집니다.','Enable auto-fire and cut reload time from 3.5s to 2s.','自動発射を有効化。再装填が3.5秒から2秒に短縮。','启用自动发射，装填时间从3.5秒降至2秒。'],
    armorInfo:['추가 장갑으로 받는 피해를 25% 더 줄입니다.','Plating reduces remaining damage by 25%.','装甲で被ダメージをさらに25%軽減。','装甲额外降低25%所受伤害。'],
    reportInfo:['선체를 최대 20% 수리합니다. 파편대 정보는 착륙 후 루안에게 판매할 수 있습니다.','Repair up to 20 hull. Sell the belt readings to Ruan after landing.','船体を最大20回復。着陸後にルアンに情報を売れます。','修复最多20点船体。着陆后可向卢安出售碎片带情报。'],
    arrive:['슬로 진입','Enter Slo','スロに進入','进入斯洛'],
    approach:['대기권 진입 후 직접 착륙하세요. R 상승 · V 하강','Land manually after entry. R lift · V descend','大気圏進入後は手動着陸。R 上昇 · V 下降','进入大气层后手动着陆。R 上升 · V 下降'],
    touch:['슬로 착륙 완료 · E로 후방 장비실에 입장','Landed on Slo · E to enter the armory','スロ着陸完了 · Eで装備室へ','已在斯洛着陆 · 按 E 进入装备室'],
    demo:['체험 항로는 새로고침하면 초기화됩니다.','Reloading resets this passage.','再読み込みで航路はリセットされます。','刷新后本航线进度将重置。'],
    pass:['슬로 항로','Slo passage','スロ航路','斯洛航线'],
    lost:['선체 파괴','Hull destroyed','船体大破','船体损毁'],
    retry:['다시 출항','Try again','再出発','重新出航'],
    choose:['경유지 선택','Choose a stop','経由地選択','选择航点'],
    gateway:['항로 선택','Route gate','航路選択','选择航线'],
    bypass:['파편에 막혔습니다 · S 감속 후 Z/X 옆으로 이동','Debris ahead · S brake, then Z/X to sidestep','破片で停滞 · S で減速し Z/X で横移動','碎片挡路 · S 减速，再按 Z/X 横移'],
    steerGate:['고리를 지나쳤다면 J 방향 보조 · WASD로 이동','Overshot? J toggles assist · move with WASD','通り過ぎたら J で方向補助 · WASD で移動','错过入口？按 J 开启转向辅助，WASD 移动'],
    aimGate:['방향 보조 · WASD로 청록색 고리에 진입','Assist on · steer into the teal ring with WASD','方向補助中 · WASD で青緑のリングへ','方向辅助已开启 · 用 WASD 飞入青绿色光环'],
    enterGate:['청록색 고리 안으로 비행해 다음 항로를 선택하세요.','Fly into the teal ring to choose your next route.','青緑のリングに入って次の航路を選択。','飞入青绿色光环，选择下一段航线。'],
    depart:['항로 확정','Set course','航路決定','确定航线'],
    visibility:['구역 앞까지 보상 감지','sector reward range','区画先まで報酬を探知','区奖励探测范围'],
    secured:['획득','Secured','獲得','获得'],
    reward:['구역 보상','Sector reward','区画報酬','区域奖励'],
    hull:['선체','Hull','船体','船体'],
    current:['현재 위치','You are here','現在地','当前位置'],
    friendly:['비전투','Safe dock','非戦闘','非战斗'],
    hostile:['요격기','Fighters','迎撃機','拦截机'],
    cruiser:['중형함 1 + 요격기','Cruiser + fighters','中型艦1 + 迎撃機','中型舰1 + 拦截机'],
    exit:['타이틀','Title','タイトル','标题'],
    sector:['구역','Sector','区画','区域'],
    waiting:['점선 구역은 보상 미확인','Dotted nodes have unscanned rewards','点線は報酬未確認','虚线区域的奖励尚未探测'],
    keys:['방향키로 선택','Select with arrows','方向キーで選択','方向键选择'],
    kills:['격파','Kills','撃破','击毁'],
    fly:['항로 유도 중 · A/D 회피 · W 가속 · Space 공격 · Shift 부스터','Guidance · A/D dodge · W accelerate · Space fire · Shift boost','誘導中 · A/D 回避 · W 加速 · Space 攻撃 · Shift 加速','导航中 · A/D 闪避 · W 加速 · Space 攻击 · Shift 加速'],
    fight:['A/D 선회 · W 추진 · Space 공격 · Shift 부스터 · H 특수기','A/D turn · W thrust · Space fire · Shift boost · H special','A/D 旋回 · W 推進 · Space 攻撃 · Shift 加速 · H 特技','A/D 转向 · W 推进 · Space 开火 · Shift 加速 · H 技能'],
    ephemeral:['이번 항해에서만 적용','For this voyage only','今回の航行のみ','仅限本次航行']
  };
  const symbols={
    combat:'M3 4l5 1 13 13-3 3L5 8zM21 4l-5 1-3 3m-5 5-5 5 3 3 5-5M14 19l5-5M5 14l5 5',
    debris:'M3 8l7-5 4 6-3 6-8-1zM16 16l4-3 2 6-5 2zM5 19l3 1M19 5h1',
    outpost:'M4 8l8-5 8 5v9l-8 5-8-5zM4 8l8 5 8-5m-8 5v9',
    blockade:'M12 2 3 6v10l9 6 9-6V6zM6 12h12M12 6v12',
    bossA:'M2 18 5 6l7 6 7-6 3 12-10-4zM9 6l3-4 3 4',
    bossC:'M2 12 12 2l10 10-10 10zM8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
    barter:'M3 8h17l-5-5M21 16H4l5 5',
    pierce:'M3 15 12 3l9 12-9-4zM5 21l7-5 7 5',
    echo:'M2 12h5l3-8 4 16 3-8h5',
    bounty:'M4 6h16v14H4zM4 11h16M10 10v4h4v-4M9 3h6',
    capacitor:'M3 12h6m6 0h6M9 5v14m6-14v14',
    shield:'M4 5 12 2l8 3v8l-8 9-8-9zM8 8l4 4 4-4',
    seal:'M3 18l9-12 9 12-9-4z',
    breach:'M3 12h18l-7-5m7 5-7 5M5 7l6 5-6 5',
    ward:'M3 5l9-2 9 2v7l-9 10-9-10zM7 8l5-1 5 1v3l-5 6-5-6z',
    kit:'M3 7h18v13H3zM8 7V4h8v3M12 10v7M8 13.5h8',
    overdrive:'M3 17l9-13 9 13-9-5zM4 21l8-4 8 4',
    boss:'M2 4l7 6 3-7 3 7 7-6-3 13-7 5-7-5zM8 14l4 3 4-3',
    scan:'M12 12v10M7 22h10M9 8a5 5 0 0 0 0 8m6 0a5 5 0 0 0 0-8M6 5a9 9 0 0 0 0 14m12 0a9 9 0 0 0 0-14M11 12h2',
    power:'M14 2 4 14h7l-1 8 10-13h-7z',
    drive:'M5 19l7-6 7 6M5 12l7-6 7 6M12 19v3',
    patch:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
    laser:'M3 21 17 7M14 3l8 8M4 16l8-8m-4 12 8-8M18 2l4 4',
    salvo:'M6 13l7-8 8-2-2 8-8 7zM7 17l-4 4M10 9 4 10 2 14l5-1m8 1-1 6-4 2 1-5',
    armor:'M12 2 3 6v6q1 6 9 10 8-4 9-10V6zM12 6v11',
    report:'M4 21V3h11l5 5v13zM8 16l3-4 2 2 3-5',
  };
  const icon=id=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+symbols[id]+'"/></svg>';
  function label(id){
    const index=['ko','en','ja','zh-Hans'].indexOf(Origin.settings.language);
    return copy[id][Math.max(0,index)];
  }
  function paintExit(c,zone,time){
    const tau=Math.PI*2,r=zone.radius;
    c.save();c.translate(zone.x,zone.y);
    const halo=c.createRadialGradient(0,0,0,0,0,r*1.38);
    for(const [t,color] of [[0,'#0b696650'],[.52,'#14b6b643'],[.71,'#48fff68a'],[.74,'#16dbd652'],[1,'#1ddaca00']])halo.addColorStop(t,color);
    c.fillStyle=halo;c.fillRect(-2*r,-2*r,4*r,4*r);
    function arc(radius,a,b,color,width){
      c.lineWidth=width;c.strokeStyle=color;c.beginPath();c.arc(0,0,radius,a,b);c.stroke();
    }
    arc(r,0,tau,'#bcfff4',1.8);
    for(let i=0;i<6;i++){
      const a=i*tau/6;
      arc(r+6,a+.07,a+.94,'#0c2436',8);
      arc(r+6,a+.08,a+.93,'#b78e56',2);
      arc(r+6,a+.38,a+.63,'#ffe4ae',4);
      arc(r-7,a-time*.4,a-time*.4+.63,'#8dfff7',2.3);
    }
    for(let i=0;i<36;i++){
      const t=(time*.51+i*.618)%1;
      c.save();c.rotate(i*2.4+t*.38);c.globalAlpha=Math.sin(t*Math.PI);
      c.fillStyle='#c0fff8';c.fillRect(r*(.91-.62*t),0,2+7*t,1.6);c.restore();
    }
    c.lineWidth=3;c.strokeStyle='#c5fff9';
    for(let i=0;i<4;i++){
      c.rotate(tau/4);const x=r-18-4*Math.sin(time*4);
      c.beginPath();c.moveTo(x,-9);c.lineTo(x-8,0);c.lineTo(x,9);c.stroke();
    }
    c.font='bold 16px "Malgun Gothic",sans-serif';c.textAlign='center';c.textBaseline='middle';
    const title=label('gateway'),w=c.measureText(title).width+24;
    c.fillStyle='#04192be6';c.fillRect(-w/2,-15,w,30);
    c.fillStyle='#ccfff6';c.fillText(title,0,0);
    c.restore();
  }
  // Only the first sector teaches controls. A skipped obstacle must not
  // cause an obsolete prompt after the intercept or at the next departure.
  function lesson(r,b,p){
    if(!p.hull)return;
    // Let the last hit and the reward land before pausing. Crossing the ring
    // before then already demonstrates the action and cancels this prompt.
    if(r.mode==='exit'&&r.path.length===2&&r.exit&&!(b.sortie.after>1.35))return 'gate';
    if(r.path.length!==1)return;
    if(r.mode==='fight'&&b.sortie.enemies.length)return 'contact';
    if(r.mode!=='travel')return;
    // Ignore the rocks moored beside the launch point, even when in view.
    const port=r.graph.port;
    if(Math.hypot(p.x-port.x,p.y-port.y)<220)return;
    const reach=Math.max(280,Math.hypot(p.vx,p.vy)*1.55);
    const x=Math.cos(p.a),y=Math.sin(p.a);
    if(b.rocks.some(o=>{
      const dx=o.x-p.x,dy=o.y-p.y,forward=dx*x+dy*y;
      return forward>0&&forward<reach+o.r&&Math.abs(dx*y-dy*x)<o.r+120;
    }))return 'debris';
  }
  function surfaceLesson(b,descending,trading){
    if(descending)return 'landing';
    if(trading)return 'trade';
    if(SloPatrol.gatherTarget(b))return 'gather';
    if(b?.mode!=='combat'||b.practice||!b.swarm?.personal||b.swarm.run?.options)return;
    if(PersonalArms.finishReady(b))return 'finisher';
    if(PersonalArms.nextLinkInput(b))return 'link';
  }
  function surfaceCopy(stage,b){
    if(stage!=='finisher'&&stage!=='link'){
      return {source:label(stage==='trade'?'firstCall':'slo'),title:label(stage),
        line:label(stage+'Line'),action:label(stage+'Input')};
    }
    const pilot=b.swarm.crew.major,cast=stage==='finisher',reverse=b.swarm.personal.open?.melee;
    const moves=Origin.t('linkMoves_'+pilot).split('|'),i=cast?4:reverse?2:0;
    return {source:label(stage),title:moves[i],line:cast?label('finisherLine'):moves[i+1],
      action:cast?label('finisherInput'):reverse?label('followShot').replace('Space',PersonalArms.nextLinkInput(b)):label('followSwing'),
      clip:'assets/guide/link-'+pilot+(cast?'-cast':reverse?'-reverse':'')+'.mp4?v=steps1'};
  }
  function surfaceExample(c,stage,t){
    const u=(t%4)/4,ease=x=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,x)));
    c.globalAlpha=Math.min(1,u*12,(1-u)*12);
    c.lineWidth=3;c.strokeStyle='#8ef5e6';c.fillStyle='#ffd18d';
    if(stage==='landing'){
      const x=-180+236*ease(u*1.55),y=-61+112*ease(u*1.18);
      c.beginPath();c.moveTo(-320,68);c.lineTo(-162,91);c.lineTo(170,91);c.lineTo(310,54);c.stroke();
      c.beginPath();for(const side of [-1,1]){c.moveTo(x+side*17,y+11);c.lineTo(x+side*32,y+40)}c.stroke();
      Art.ship(c,x,y,0,.32*(1-ease(u*1.2)),t,1.3);
    }else{
      const isSale=stage==='trade',a=ease((u-.22)*2);
      c.strokeStyle='#92c9d380';c.beginPath();c.moveTo(-150,0);c.lineTo(150,0);c.stroke();
      for(const side of [-1,1]){
        const x=side*166;
        c.strokeStyle=side>0?'#78eadb':'#eab779';
        c.beginPath();c.arc(x,0,68,0,Math.PI*2);c.stroke();
        if(isSale){
          c.font='bold 60px sans-serif';c.textAlign='center';c.fillStyle=c.strokeStyle;
          c.fillText(side<0?'≋':'◈',x,19);
        }else if(side>0){
          for(const r of [10,26,46]){c.beginPath();c.arc(x,0,r,0,Math.PI*2);c.stroke()}
        }
      }
      for(let i=-2;i<=2;i++){
        const f=isSale?a:ease((u-.12-.05*(i+2))*1.8);
        c.save();c.translate(-166+332*f,i*(1-f)*(isSale?0:17));
        c.rotate(Math.PI/4);c.fillStyle=isSale?'#a5fff7':i%2?'#acf6f1':'#fdcf89';
        c.shadowColor=c.fillStyle;c.shadowBlur=12;c.fillRect(-9,-9,18,18);c.restore();
      }
    }
    c.globalAlpha=1;
  }
  function briefing(root,r,id,craft,stage,assisted,finish,surface){
    const story=stage==='story',started=performance.now();
    const [source,title,line,goal]=surface?[]:{
      story:[label('firstCall'),'firstTitle','firstLine','firstGoal'],
      debris:[label(id),'flyTitle','flyLine','flyInput'],
      contact:[label(id),'contactTitle','contactLine',assisted?'vectorInput':'manualInput'],
      gate:[label('secured')+'　 /　'+label(r.pool[id]),'gateTitle','gateLine','gateGoal']
    }[stage];
    let device=null;
    root.classList.add('receiving');root.classList.toggle('in-flight',!story);
    root.hidden=false;
    const scene=document.createElement('section');
    scene.className='pass-signal';scene.dataset.stage=stage;
    scene.innerHTML=`<canvas aria-hidden="true"></canvas>
      <header><span>◈　${label('slo')}　 /　${label(id)}</span><span>${craft||''}</span></header>
      <article aria-live="polite"><small>${surface?.source??source}</small><h1>${surface?.title??label(title)}</h1><p>${surface?.line??label(line)}</p><strong></strong><div></div></article>
      <footer><button class="next"></button></footer>`;
    root.append(scene);
    const find=s=>scene.querySelector(s),canvas=find('canvas'),c=canvas.getContext('2d');
    let video;
    if(surface?.clip){
      video=document.createElement('video');
      video.autoplay=true;video.loop=true;video.muted=true;video.playsInline=true;
      video.src=surface.clip;
      video.onerror=()=>video.remove();
      canvas.replaceWith(video);
    }
    function hints(){
      const layout=[PilotInput.pad,PilotInput.buttons?.[0],PilotInput.revision].join('/');
      if(device===layout)return;
      device=layout;
      find('.next').innerHTML=label(surface?'continuePlay':story?'briefingLaunch':'resumeFlight')+'　<kbd>'+PilotInput.label('Enter')+'</kbd>';
      const action=surface?.action??label(goal);
      const adapt=text=>PilotInput.format(stage==='landing'?'land':stage==='trade'?'field':surface?'wave':'flight',text);
      find('strong').textContent=adapt(action);
      const tip=stage==='contact'?Origin.t('play'+craft):'';
      find('article div').textContent=PilotInput.format('flight',tip);
    }
    function key(k){
      if(!scene.isConnected||!['Enter','Escape'].includes(k))return;
      video?.pause();
      root.hidden=true;scene.remove();root.classList.remove('receiving','in-flight','guide-left');finish();
    }
    find('.next').onclick=()=>key('Enter');
    function paint(){
      hints();
      if(video)return;
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h)return;
      const ratio=Math.min(2,devicePixelRatio||1);
      if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
        canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
      }
      const t=(performance.now()-started)/1000,unit=story?Math.min(w/1200,h/690):Math.min(w/600,h/255);
      c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,w,h);
      c.shadowBlur=0;c.translate(w*(story?.74:.5),h*.5);c.scale(unit,unit);
      if(surface)surfaceExample(c,stage,t);
      else if(story){
        for(let i=0;i<3;i++){
          const u=(t*.31+i/3)%1;
          c.strokeStyle='rgba(148,248,250,'+(.65*(1-u))+')';c.lineWidth=1.6;
          c.beginPath();c.arc(65,-35,16+u*170,0,Math.PI*2);c.stroke();
        }
        Art.ship(c,-130+24*Math.sin(t*.35),72+9*Math.sin(t),-.47,.47,t,2.05);
      }else if(stage==='debris'){
        const phase=(t%4)/4,hit=.56;
        for(let j=0;j<9;j++){
          const x=340-((j*139+t*(55+j*5))%612),y=(j%2?1:-1)*(120+(j*67)%124),s=17+j*2;
          c.save();c.translate(x,y);c.rotate(j+t*.3);
          c.globalAlpha=Math.max(0,Math.min(1,(x+272)/74,(340-x)/45));
          c.drawImage(Art.debrisSprite(j,80),-s,-s,s*2,s*2);c.restore();
        }
        const y=68*Math.cos(Math.min(1,phase/.4)*Math.PI/2)+68*Math.max(0,(phase-.83)/.17);
        if(phase<hit){
          const x=345-390*phase;
          c.drawImage(Art.debrisSprite(0,110),x-42,-42,84,84);
          if(phase>.42){
            const u=(phase-.42)/.14;
            c.shadowColor='#ffbf50';c.shadowBlur=13;c.fillStyle='#ffe5ac';
            c.fillRect(-84+185*u,-2,27,5);c.shadowBlur=0;
          }
        }else for(let j=0;j<18;j++){
          const u=(phase-hit)/(1-hit),a=j*2.4,d=Math.sin(Math.PI*Math.sqrt(u))*(18+j*3);
          c.fillStyle=j%2?'#ffcd74':'#a0fbff';c.fillRect(127-291*u*u+d*Math.cos(a),y*u+d*Math.sin(a),5,5);
        }
        Art.ship(c,-135,y,0,.72,t,1.53);
      }else if(stage==='contact'){
        const angle=.38*Math.sin(t*1.7),x=190*Math.cos(angle),y=190*Math.sin(angle);
        const sprite=Art.enemySprite(0,120);
        c.save();c.translate(x,y);c.rotate(Math.PI+angle);
        if(sprite)c.drawImage(sprite,-55,-55,110,110);
        c.restore();
        const yaw=Math.atan2(y,x+150);
        c.save();c.translate(-150,0);c.rotate(yaw);c.setLineDash([8,9]);
        c.strokeStyle='#9af7edb0';c.lineWidth=2;
        c.beginPath();c.moveTo(60,0);c.lineTo(x+110,0);c.stroke();c.restore();
        Art.ship(c,-150,0,yaw,.36,t,1.45);
      }else{
        const u=(t%5)/5;
        paintExit(c,{x:84,y:0,radius:105},t);
        c.save();c.globalAlpha=Math.min(1,u*9,(1-u)*8);
        Art.ship(c,-245+340*Math.min(1,u*1.24),98*Math.max(0,1-u*1.24),-.28,.62,t,1.2);
        c.restore();
      }
    }
    paint();find('.next').focus({preventScroll:true});
    DepartureAudio.cue(story?'wake':'advance');
    return {key,paint};
  }
  function create(r,launch,journey=null){
    // Keep stable graph IDs for navigation. Display the planet for this leg.
    const label=id=>{
      if(r?.deepLeg&&['pass','slo','arrive'].includes(id))return DeepSpace.t(id==='slo'?'fix':id==='pass'?'course':'jumpEnd');
      if(journey&&['retry','ephemeral','exit'].includes(id))return Expedition.text(id);
      const value=RouteChart.label(id);
      return r?.destination&&['pass','slo','arrive'].includes(id)?
        value.replace(RouteChart.label('slo'),Origin.t(r.destination)):value;
    };
    const root=document.createElement('section');
    root.id='passage';root.hidden=true;
    document.getElementById('game').append(root);
    const manifest=document.createElement('div');
    manifest.id='pass-loadout';document.querySelector('#instrumentDeck .mission').append(manifest);
    const {current,visible}=SloRoute;
    const bossName=()=>Origin.t({A:'eclipse',B:'citadel',C:'observatory'}[r.boss]);
    let selected=0,options=[],lastButton,brief,craft;
    const shown=new Set();
    const tutorialKey='origin-orbit.expedition.lessons.v1';
    function remember(stage){
      if(!journey)return;
      if(!r.lessons?.includes(stage))(r.lessons??=[]).push(stage);
      try{
        const completed=new Set(JSON.parse(localStorage.getItem(tutorialKey)||'[]'));
        completed.add(stage);
        localStorage.setItem(tutorialKey,JSON.stringify([...completed]));
      }catch{/* Keep the voyage-local record if storage is unavailable. */}
    }
    if(journey)try{
      for(const id of JSON.parse(localStorage.getItem(tutorialKey)||'[]'))shown.add(id);
      for(const id of r.lessons||[])shown.add(id);
    }catch{}
    function surface(stage,b,resume){
      if(!root.hidden||shown.has(stage))return false;
      shown.add(stage);
      brief=briefing(root,r,'slo',craft,stage,false,()=>{remember(stage);brief=null;resume()},surfaceCopy(stage,b));
      return true;
    }
    function teach(b,p,resume){
      if(!root.hidden||shown.has('debris')&&shown.has('contact')&&shown.has('gate'))return false;
      const stage=lesson(r,b,p);
      if(!stage||shown.has(stage)||r.lessons?.includes(stage)||r.destination&&stage!=='gate')return false;
      shown.add(stage);
      const right=stage==='gate'?r.exit.x>p.x:
        stage==='contact'&&b.sortie.enemies.filter(e=>e.x>p.x).length>b.sortie.enemies.length/2;
      root.classList.toggle('guide-left',right);
      brief=briefing(root,r,r.target,b.craft,stage,b.sortie.assisted,()=>{
        remember(stage);
        brief=null;resume();
      });
      return true;
    }
    function stats(gain,armor){
      const reduction=armor?25+.75*gain.guard:gain.guard;
      return 'LV '+gain.level+'　'+label('firepower')+' +'+gain.power+'% · '+label('taken')+' −'+reduction+'%';
    }
    let canOffer=false;
    function detail(id){
      if(['lens','jump','jumpEnd'].includes(id))return DeepSpace.t(id+'Info')+'<em>'+Epilogue.t('flight')+'</em>';
      if(id==='slo')return PilotInput.format('land',label('approach'))+(canOffer?'<em>'+Epilogue.t('surface')+'</em>':'');
      const item=r.pool[id],gain=SloRoute.reward(r,id);
      let text=label(item+'Info');
      if(id==='flag')text='<em>'+bossName()+'　·　'+label('siege')+'<br>'+Origin.t('tactic'+r.boss)+'</em>'+text;
      if(item==='patch'){
        const {kit,surplus}=SloRoute.dock;
        text+='<b>'+label('reserve')+' +'+kit+'–'+(kit+surplus)+'</b>';
        if(r.streak)text+='<em>'+label('breakChain')+'</em>';
      }
      if(gain.streak>=2&&gain.streak>r.streak){
        text+='<em>'+label('streak')+' ×'+gain.streak+'　·　'+label('included')+'<br>'+
          label('firepower')+' +'+gain.bonusPower+'%p · '+label('taken')+' −'+gain.bonusGuard+'%p</em>';
      }
      if(gain.level>r.level){
        text+='<b>'+label('tuned')+' · '+label('repairCap')+' +'+gain.repair+'<br>'+stats(gain,item==='armor'||r.rewards.includes('armor'))+'</b>';
      }
      return text;
    }
    function select(index,announce=true){
      if(announce)DepartureAudio.cue('course');
      selected=(index+options.length)%options.length;
      const id=options[selected];
      if(journey)r.planned=id;
      for(const el of root.querySelectorAll('[data-stop]'))el.setAttribute('aria-pressed',el.dataset.stop===id);
      for(const line of root.querySelectorAll('[data-leg]'))line.classList.toggle('course',line.dataset.leg===id);
      root.querySelector('.pass-info').innerHTML=detail(id);
    }
    function loadout(){
      const item=r.exit?null:r.pool[r.target];
      manifest.innerHTML=(item?'<small>'+label('reward')+'</small><b>'+icon(item)+label(item)+'</b><p>'+detail(r.target)+'</p>':'')+
        (r.reserve?'<span>'+icon('patch')+label('reserve')+' +'+r.reserve+'</span>':'')+
        (r.rewards.length?'<small>'+label('secured')+'</small>'+r.rewards.map(id=>'<span>'+icon(id)+label(id)+'</span>').join(''):'');
    }
    function commit(){
      if(r.mode==='lost'){if(journey)journey.retry();else location.reload();return}
      if(r.path.length===1&&!brief&&!r.ruanJob){
        shown.clear();
        brief=briefing(root,r,options[selected],craft,'story',false,()=>{brief=null;depart()});
        return;
      }
      depart();
    }
    function depart(){
      const id=options[selected];
      if(journey&&['lens','jump','jumpEnd'].includes(id)){
        root.hidden=true;journey.cross(id);return;
      }
      if(!SloRoute.choose(r,options[selected]))return;
      loadout();
      root.hidden=true;launch();
    }
    function key(k){
      if(brief)return brief.key(k);
      if(r.mode==='earth'){
        if(['Escape','Home','Enter',' '].includes(k))journey.home();
        return;
      }
      if(journey&&(k==='Escape'||k==='Home'))return journey.home();
      if(k==='Enter'||k===' ')commit();
      else if(r.mode==='map'){
        if(['ArrowRight','ArrowDown','d','s'].includes(k))select(selected+1);
        if(['ArrowLeft','ArrowUp','a','w'].includes(k))select(selected-1);
        if(+k>0&&+k<=options.length)select(+k-1);
      }
    }
    function show(b,p){
      canOffer=journey&&b.stationFit?.earthSale;
      craft=b.craft;
      root.classList.toggle('earthView',r.mode==='earth');
      root.classList.toggle('solarLeg',!!r.deepLeg);
      if(r.mode==='earth'){
        DeepDisplay.arrival(root,r.deep.kind,journey.home,b.stationFit?.earthBuyer);return;
      }
      const {graph}=r,here=current(r),lost=r.mode==='lost',gain=r.lastGain;
      const {reachable,revealed}=visible(r);
      const paths=journey?DeepSpace.choices(r,b.stationFit):[];
      options=r.deepLeg&&paths.length?paths:here.next.concat(paths);
      const risk=o=>o.id==='flag'?label('siege'):['wreck','lee','cache','rack','storm','haven','signal'].includes(o.id)?label('drift'):!o.foes.length?label('friendly'):o.foes.includes(3)?label('cruiser')+' '+(o.foes.length-1):label('hostile')+' '+o.foes.length;
      const distance=o=>r.deepLeg&&o.id==='slo'?DeepSpace.span:OrbitNav.distance(OrbitNav.leg(p,o,o.id==='slo'?OrbitNav.entryUnits:0).km);
      let lanes='',points='';
      const inner=r.path.includes('gate');
      for(const o of Object.values(graph)){
        const past=r.path.includes(o.id),active=(options.includes(o.id)||o.id==='slo'&&options.includes('jumpEnd'))&&!lost;
        for(const id of o.next){
          const next=graph[id],taken=past&&r.path.includes(id);
          const status=taken?'done':o.id===here.id?'open':reachable.has(o.id)?'ahead':'skipped';
          lanes+='<path '+(o.id===here.id?'data-leg="'+id+'"':'')+' class="'+status+'" d="M'+o.u+' '+o.v+' C'+(o.u+(next.u-o.u)*.46)+' '+o.v+' '+(next.u-(next.u-o.u)*.46)+' '+next.v+' '+next.u+' '+next.v+'"/>';
        }
        const known=revealed.has(o.id)||o.id==='flag';
        const preview=revealed.has(o.id)&&!past&&r.pool[o.id];
        const name=o.id==='flag'&&!past?bossName():(o.id===here.id?label('current'):label(o.id))+(preview?'<em>'+label(r.pool[o.id])+'</em>':'');
        const type={gate:'blockade',elite:'pierce',merchant:'barter',signal:'echo',dock:'patch',storm:'debris',wreck:'debris',lee:'debris'}[o.id]||(o.foes.length?'combat':'outpost');
        const art=o.id==='slo'?'<canvas width="220" height="220"></canvas>':o.id===here.id?'<canvas width="180" height="180"></canvas>':o.id==='port'?'◇':icon(o.id==='flag'?(r.boss==='B'?'boss':'boss'+r.boss):known?r.pool[o.id]:type);
        points+='<button class="waypoint '+(o.id==='flag'?'boss ':'')+(o.v>=78?'lower ':'')+(o.id==='slo'?'world':o.id===here.id?'here':past?'past':!reachable.has(o.id)?'excluded':known?'visible':'unknown')+'" style="left:'+o.u+'%;top:'+o.v+'%" '+(active?'data-stop="'+o.id+'"':'disabled')+'><i>'+art+'</i><span>'+name+'</span></button>';
      }
      const cards=options.map(id=>{
        if(paths.includes(id))return '<button class="pass-option deepOption" data-stop="'+id+'"><i>'+icon(id==='lens'?'scan':'drive')+'</i><span><b>'+DeepSpace.t(id)+'</b><small>'+DeepSpace.t('earth')+' · '+DeepSpace.span+'</small></span><strong>↗</strong></button>';
        const o=graph[id];
        return '<button class="pass-option" data-stop="'+id+'"><i>'+(id==='slo'?'↗':icon(r.pool[id]))+'</i><span><b>'+label(id)+'</b><small>'+distance(o)+(id==='slo'?'':' · '+risk(o))+'</small></span><strong>'+label(id==='slo'?'arrive':r.pool[id])+'</strong></button>';
      }).join('');
      const history=r.rewards.map(item=>'<span>'+icon(item)+label(item)+'</span>').join('');
      root.innerHTML=`<div class="pass-head">${VoyageInstruments.header(5,label('slo'),label('pass'),b.sortie.rules?RiskMenu.describe(b.sortie.rules):'',true)}
        <section><span>${inner?label('inward'):label('sector')}　<b>${String(r.rewards.length).padStart(2,'0')} / ${String(r.total).padStart(2,'0')}</b></span><span>${label('hull')}　<b>${Math.round(p.hull)}%</b></span>
        ${journey?'<button id="returnRoute">'+Expedition.text('home')+'</button>':''}<a href="?">←　${label('exit')}</a></section></div>
        <div class="pass-body"><div class="pass-field">
        <div class="pass-scroll"><div class="pass-map" style="--steps:${r.total+1}"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${lanes}</svg>${points}</div></div>
        <div class="pass-key"><b>${icon('scan')}${r.range} ${label('visibility')}</b>${Object.keys(graph).some(id=>reachable.has(id)&&!revealed.has(id))?label('waiting'):''}</div></div>
        <div class="pass-plan">
        <h2>${paths.length?DeepSpace.t('choose'):label(lost?'lost':options[0]==='slo'?'arrive':'choose')}${!lost&&options.length>1?'<span>↕　'+label('keys')+'</span>':''}</h2>
        ${lost?'':cards}<p class="pass-info"></p>
        <button class="pass-go">${label(lost?'retry':options[0]==='slo'&&!paths.length?'arrive':'depart')} <kbd>${PilotInput.label('Enter')} ↵</kbd></button></div></div>
        <div class="pass-foot"><div><small>${label('secured')}　 /　${label('ephemeral')}</small><div>${history||'—'}</div></div>
        <strong role="status">${gain?(r.streak>=2?label('streak')+' ×'+r.streak+'　':'')+stats(gain,b.routeArmor)+
          (!lost&&gain.healed?'<br>'+label('repaired')+' +'+gain.healed:'')+
          (r.reserve?'　'+label('reserve')+' +'+r.reserve:''):(r.deepLeg?DeepSpace.t('earth'):label('slo'))+'　/　'+distance(graph.slo)}</strong></div>`;
      VoyageInstruments.hull(root,b.craft,b.maxFit);
      DepartureAudio.mount(root);
      DepartureAudio.scene(lost?'':'chart',b.sortie.rules?.risk||0);
      root.hidden=false;
      const scroll=root.querySelector('.pass-scroll');
      scroll.scrollLeft=scroll.scrollWidth*here.u/100-scroll.clientWidth*.35;
      const planet=root.querySelector('.world canvas');
      if(r.deepLeg)DeepDisplay.dot(planet);
      else planet.getContext('2d').drawImage(Art.planet,0,0,220,220);
      const ship=root.querySelector('.here canvas');
      Art.ship(ship.getContext('2d'),90,90,0,.4,0,1.6);
      BrokerArt.preview(ship,b.craft,b.maxFit,158);
      const go=root.querySelector('.pass-go');
      for(const button of root.querySelectorAll('[data-stop]'))button.onclick=()=>{
        select(Math.max(0,options.indexOf(button.dataset.stop)));go.focus({preventScroll:true});
      };
      go.onclick=commit;
      const ret=root.querySelector('#returnRoute');
      if(ret)ret.onclick=journey.home;
      if(!lost)select(journey?Math.max(0,options.indexOf(r.planned)):0,false);
      else root.querySelector('.pass-info').textContent=label(r.target)+'　/　'+label('kills')+' '+(r.kills+(here.id===r.target?0:b.sortie.kills));
      lastButton=null;hints();go.focus({preventScroll:true});
    }
    function hints(){
      if(brief)return brief.paint();
      if(lastButton===PilotInput.label('Enter'))return;
      lastButton=PilotInput.label('Enter');
      const ops=root.querySelector('#chartOps kbd');
      if(ops)ops.textContent=PilotInput.binding('chart','r');
      const kbd=root.querySelector('.pass-go kbd'),hint=root.querySelector('h2 span');
      if(kbd)kbd.textContent=PilotInput.label('Enter')+(PilotInput.pad?'':' ↵');
      const ret=root.querySelector('#returnRoute');
      if(ret)ret.textContent=(PilotInput.pad?PilotInput.buttons[1]:'Esc')+'　'+Expedition.text('home');
      if(hint)hint.textContent=PilotInput.pad?'LS　↔':'↕　'+label('keys');
    }
    return {show,key,hints,loadout,teach,surface,setRoute(route){r=route},get open(){return !root.hidden}};
  }
  return {create,label,paintExit,lesson,surfaceLesson,surfaceCopy};
})();
