# 웹에서 Unity로 이식하는 기능 목록

웹 실행 소스 118개와 검증 파일 58개를 단계별로 연결했다. 아래 863개는 웹 테스트 선언 위치다. 반복 생성되는 테스트를 한 줄로 집계하며 Unity 통과 수와 구분한다.

순서는 1 우주전 → 2 행성 전투 → 3 캐릭터 → 4 탐사와 사회 → 5 장기 성장 → 6 출시 대응이다. 적용은 해당 행의 기준을 구현한 상태, 부분은 축소 구현 또는 추가 대조가 필요한 상태다. 대기는 미연결, 별도는 웹 제작 도구다. 데이터만 들어온 항목은 구현으로 세지 않는다.

Tools/Parity.cjs의 specs에서 단계와 상태, 남은 대조 기준을 관리한다. 저장소 루트에서 `node UnitySlice/Tools/Parity.cjs --check`로 변경을 찾고, 웹 변경분을 검토한 뒤 같은 명령에서 --check를 빼고 갱신한다. 미분류 파일이나 중복은 갱신을 차단한다.

|번호|기능|상태|Unity 연결|동작 기준과 대조 범위|
|---|---|---|---|---|
|1-01|항로 생성과 출구|적용|[Passage](Assets/Passage.cs) · [SpaceWar](Assets/SpaceWar.cs) · [FleetDisplay](Assets/FleetDisplay.cs)|7~10개 구역, 중계기 탐지, 경로별 보상, 정비와 연속 전투, 직접 출구 진입, 기함 격파 후 진입|
|1-02|기체 선택과 성능|부분|[Expedition](Assets/Expedition.cs) · [FleetDisplay](Assets/FleetDisplay.cs) · [OrbitCatalog](Assets/OrbitCatalog.cs)|11종 출격과 저장, 원화와 최종 실루엣. 해금 경제 및 세부 구동부 확인 필요|
|1-03|주 무장과 반격|부분|[SpaceWar](Assets/SpaceWar.cs) · [FlightSystems](Assets/FlightSystems.cs) · [Voyage](Assets/Voyage.cs)|11종 주 공격, H 능력, Z/X 측면 회피, C 정면 방어와 반격. 개별 패시브와 충전 분기 수치 대조|
|1-04|기함과 중형함|부분|[SpaceWar](Assets/SpaceWar.cs) · [FleetDisplay](Assets/FleetDisplay.cs)|이클립스 측면, 시타델 거리, 관측기 이동. 2단계와 최종 공세 확인, 기함 장갑의 동시 타격 완화, 연속 안전 구역 실패 시 피해 증가. 세부 패턴과 부위 파괴 대조|
|1-05|기체 충돌|부분|[FlightSystems](Assets/FlightSystems.cs) · [Voyage](Assets/Voyage.cs)|기본형과 최종형 22개 알파 마스크, 탄과 파편의 이동 경로 검사. 가동 장갑판과 기함 접촉부 정밀 판정은 추가 대조|
|1-06|파편대와 인양|부분|[Salvage](Assets/Salvage.cs)|소형과 대형 충돌, 파쇄, 회수. 대형 분열과 성분별 분리 및 인양 조사 확인|
|1-07|개조와 공용 무장|부분|[Logbook](Assets/Logbook.cs) · [Passage](Assets/Passage.cs) · [SpaceWar](Assets/SpaceWar.cs)|열선, Q 표적 지정 미사일, Y 자동 전환, 보조 광선, 반응 장갑, 정거장 강화. 모듈별 독립 단계와 슬롯 대조|
|1-08|비행 조작과 항법|부분|[BrokerGame](Assets/BrokerGame.cs) · [Voyage](Assets/Voyage.cs)|2D 관성, 감속, 조준, 부스트. 조향 전환과 신호 이탈, 2.5D와 3D 실험 모드는 별도 보존|
|1-09|우주 HUD와 음향|부분|[Overlay](Assets/Overlay.cs) · [FleetDisplay](Assets/FleetDisplay.cs) · [BrokerGame](Assets/BrokerGame.cs)|전투 HUD, DPS, 패턴 예고, 무장별 샘플. 튜토리얼, 소리 변주 및 입력별 표시 확인|
|1-10|강하와 재이륙|부분|[Voyage](Assets/Voyage.cs) · [Shore](Assets/Shore.cs)|진입과 상승, 기수와 공기 저항, 강하 궤적, 개별 기체의 3D 외형 대조|
|2-01|행성 지형과 발견 지도|부분|[Shore](Assets/Shore.cs) · [Voyage](Assets/Voyage.cs)|슬로 200×200m, 외곽 폐허, 미지 지역 가림, 재방문 기록, 기후별 환경|
|2-02|구역과 봉쇄|부분|[Voyage](Assets/Voyage.cs)|필수 3곳, 선택 2곳, 접근 개전, 보상 회수 후 해제, 재도전과 부활|
|2-03|군집과 행성 보스|부분|[Logbook](Assets/Logbook.cs) · [Voyage](Assets/Voyage.cs)|기체와 액체, 광물별 행동, 중보스, 적응형 최종 보스, 예고 시간과 개체 수 비교|
|2-04|하선 준비와 HUD|부분|[Overlay](Assets/Overlay.cs)|선내 장비 준비, 보호막 우선, 탄약, 산소, 환경, 시야, 가림 실루엣, 지상 음향|
|3-01|전문가와 의상|부분|[MoraMotion](Assets/MoraMotion.cs) · [Shore](Assets/Shore.cs) · [PanelPhysics](Assets/PanelPhysics.cs)|모라 외 7인, 체형, 스키닝, 소매와 옷자락, 전용 이동과 급정지, 우주복 단계|
|3-02|전용 무기와 콤보|부분|[Voyage](Assets/Voyage.cs) · [MoraMotion](Assets/MoraMotion.cs)|16종 그립과 모션, 양방향 연계, 고유기와 궁극기, +3, 상자, 보급, 연습장|
|4-01|채집과 정보 분석|부분|[Voyage](Assets/Voyage.cs)|광물, 액체, 기체 모듈, 원시료와 관측값, 분석, 기지와 물통, 도구별 손동작|
|4-02|주민과 정착지|대기|—|자율 이동과 장애물 회피, 물 운반, 시장 거래, 피난, 폐허 재탐사|
|4-03|거래와 교신|부분|[Chart](Assets/Chart.cs) · [Logbook](Assets/Logbook.cs)|현지 거래와 보류, 정보별 1회 판매, 교신 로그, 수요와 행성 위기, 재방문|
|4-04|탈것과 탐사선|대기|—|화물차, 경량차, 적재, 서스펜션, 무인기 3종, 카메라와 원격 체류|
|5-01|정거장과 장기 성장|부분|[Bridge](Assets/Bridge.cs) · [Logbook](Assets/Logbook.cs)|정거장 보행, 주민, 탑승, 귀환 정산, 계좌, 작업, 해금, 연구 예약과 다회차 성장|
|5-02|항해와 계약|부분|[Expedition](Assets/Expedition.cs) · [Logbook](Assets/Logbook.cs)|난이도 3종, 위험 계약, 보상 선택, 실패와 재출발, 항해 종료 선택과 장기 목표|
|5-03|장거리 항해와 결말|부분|[EarthFilm](Assets/EarthFilm.cs) · [Logbook](Assets/Logbook.cs) · [Chart](Assets/Chart.cs)|슬로, 네브, 탈, 기록 정렬, 개발, 웜홀, 지구 판매와 방문 두 결말, 엔딩 이후 기록|
|6-01|타이틀과 가이드|부분|[Bridge](Assets/Bridge.cs) · [Expedition](Assets/Expedition.cs)|프롤로그와 의뢰, 실제 상황별 반복 가이드, 재생 정지, 변경 키 반영|
|6-02|설정과 출시 대응|부분|[BrokerGame](Assets/BrokerGame.cs) · [Expedition](Assets/Expedition.cs)|저장 복원, 해상도, 언어별 문구, 입력 재할당, 패드, 오디오 버스, 접근성, 그래픽|
|6-03|제작 도구|별도|[StoryCheck](Assets/StoryCheck.cs) · [SliceCheck](Assets/SliceCheck.cs) · [VoyageFilm](Assets/VoyageFilm.cs)|무음 검증, 녹화 검증과 보존. 웹 자동화는 웹에 유지|

## 소스 기준선

|번호|웹 파일|SHA-256 앞 16자리|
|---|---|---|
|1-01|[slo-route.js](../slo-route.js)|b2609ee37d9663a4|
|1-01|[route-chart.js](../route-chart.js)|53ee63c4fcb294a9|
|1-01|[route-chart.css](../route-chart.css)|52364a9ed1f65619|
|1-01|[tests/slo-route.cjs](../tests/slo-route.cjs)|1e4cb76670a42e72|
|1-02|[flight-craft.js](../flight-craft.js)|d13cc0aa859103bc|
|1-02|[broker-art.js](../broker-art.js)|441301e537e725c3|
|1-02|[vessel.js](../vessel.js)|761ecb765d483988|
|1-02|[tests/flight-craft.cjs](../tests/flight-craft.cjs)|6c6913351c921cac|
|1-03|[hybrid.js](../hybrid.js)|7d13880ed2af2760|
|1-03|[orbit-feedback.js](../orbit-feedback.js)|92ec744bac31309c|
|1-03|[tests/hybrid-flight.cjs](../tests/hybrid-flight.cjs)|6509f2cdca57b8d5|
|1-04|[flagships.js](../flagships.js)|56444d1570cc7496|
|1-04|[tests/flagships.cjs](../tests/flagships.cjs)|1e01300d34762e54|
|1-05|[hull-contact.js](../hull-contact.js)|04dc9c2f29f55cc9|
|1-05|[tests/hull-contact.cjs](../tests/hull-contact.cjs)|ef97478ae55323c9|
|1-06|[debris.js](../debris.js)|7ce5500a6b5ee4ac|
|1-06|[tests/debris-field.cjs](../tests/debris-field.cjs)|ce8c5813e4148669|
|1-07|[ship-modules.js](../ship-modules.js)|36a61a186b3353cc|
|1-08|[flight.js](../flight.js)|773f746e2b43a8e9|
|1-08|[navigation.js](../navigation.js)|aa081f4a153f98cd|
|1-08|[spatial.js](../spatial.js)|693e904ede70124d|
|1-08|[route-survey.js](../route-survey.js)|46bf2dd462cdae0d|
|1-08|[tests/navigation.cjs](../tests/navigation.cjs)|2b1c7ceef5c184d9|
|1-09|[orbit-audio.js](../orbit-audio.js)|1bdd1fb1441cb724|
|1-09|[combat-rate.js](../combat-rate.js)|d210368e0238ce69|
|1-09|[combat-hud.css](../combat-hud.css)|021f353ea916df45|
|1-09|[astrolabe.css](../astrolabe.css)|7dc699328b0a8416|
|1-09|[tests/orbit-audio.cjs](../tests/orbit-audio.cjs)|73370c7e517222cc|
|1-09|[tests/astrolabe.cjs](../tests/astrolabe.cjs)|f07e8abdc4616a02|
|1-10|[topdown-entry.js](../topdown-entry.js)|2ae41ac7c76576f1|
|1-10|[approach-chart.js](../approach-chart.js)|9ebdd3595588856a|
|1-10|[atmosphere.js](../atmosphere.js)|7ee5da7ffb12f727|
|1-10|[lander.js](../lander.js)|b674696292fe5b39|
|1-10|[tests/manual-flight.cjs](../tests/manual-flight.cjs)|cf269a4010dac20c|
|1-10|[tests/ramp-framing.cjs](../tests/ramp-framing.cjs)|229505a777ff66f8|
|2-01|[planet.js](../planet.js)|cbdae0ebb02c8971|
|2-01|[world.js](../world.js)|76d6a85a54309b2c|
|2-01|[world-assets.js](../world-assets.js)|ed75785a6c3394ac|
|2-01|[field-environment.js](../field-environment.js)|c6821e671a01aa81|
|2-01|[field-weather.js](../field-weather.js)|8ae429990828aed3|
|2-01|[field-atmosphere.js](../field-atmosphere.js)|7c0f651160b17daf|
|2-01|[surface-chart.js](../surface-chart.js)|8340acafa468fe81|
|2-01|[tests/surface-chart.cjs](../tests/surface-chart.cjs)|31f3e6fbcdcc4780|
|2-01|[tests/world-assets.cjs](../tests/world-assets.cjs)|7029764b83ac9da1|
|2-01|[tests/field-atmosphere.cjs](../tests/field-atmosphere.cjs)|b8f8e570eb23c297|
|2-02|[slo-patrol.js](../slo-patrol.js)|d3b0327ba48ee049|
|2-02|[battlefields.js](../battlefields.js)|8088745e9de48f40|
|2-02|[frontier.js](../frontier.js)|d2e47bbdfb5c2acc|
|2-02|[frontier-ui.js](../frontier-ui.js)|d17ebb8e220c897a|
|2-02|[frontier.css](../frontier.css)|2628cfd83bb29883|
|2-02|[zone-guide.js](../zone-guide.js)|ba937862b4492689|
|2-02|[tests/slo-patrol.cjs](../tests/slo-patrol.cjs)|7d096d8c144a55c1|
|2-02|[tests/battlefields.cjs](../tests/battlefields.cjs)|73b9e73b20fbded0|
|2-02|[tests/frontier.cjs](../tests/frontier.cjs)|758baa8a5e8e5ffb|
|2-03|[gas-defense.js](../gas-defense.js)|96687b60e1d53a34|
|2-03|[gas-forms.js](../gas-forms.js)|eb90b7fafd25ae58|
|2-03|[bank-swarm.js](../bank-swarm.js)|bafafcc8b87223b5|
|2-03|[bank-events.js](../bank-events.js)|48ff198907ce6f0a|
|2-03|[bank-fx.js](../bank-fx.js)|871a562155a89625|
|2-03|[tests/gas-defense.cjs](../tests/gas-defense.cjs)|30a80e7bcadb29dd|
|2-03|[tests/slo-response.cjs](../tests/slo-response.cjs)|21c01fc6f2eeea7f|
|2-04|[bank-cabin.js](../bank-cabin.js)|62187bdda3d86708|
|2-04|[bank-audio.js](../bank-audio.js)|89b8d03882197704|
|2-04|[cabin-finish.js](../cabin-finish.js)|ddd16d0856068756|
|2-04|[slo-soundtrack.js](../slo-soundtrack.js)|e448932bca1579c6|
|2-04|[surface-hud.js](../surface-hud.js)|198dd42549ee5a8c|
|2-04|[surface-hud.css](../surface-hud.css)|65afb6247fa1b9e5|
|2-04|[surface-dials.js](../surface-dials.js)|5ba24029079ffcde|
|2-04|[surface-dials.css](../surface-dials.css)|1705da0cc18cbb36|
|2-04|[gear-hud.js](../gear-hud.js)|50d8f3690cc846dd|
|2-04|[voyage-loadout.js](../voyage-loadout.js)|cbabfb1e2dc8a619|
|2-04|[voyage-loadout.css](../voyage-loadout.css)|ffcedf1e43790075|
|2-04|[tests/slo-soundtrack.cjs](../tests/slo-soundtrack.cjs)|f74a65606a72a6c8|
|2-04|[tests/voyage-loadout.cjs](../tests/voyage-loadout.cjs)|be30ca312a20b74b|
|3-01|[field-crew.js](../field-crew.js)|b8ac29c1ab2f490d|
|3-01|[crew-art.js](../crew-art.js)|1dc2a5b390f13769|
|3-01|[crew-hud.js](../crew-hud.js)|5479dd15ceec9c74|
|3-01|[crew-suit.js](../crew-suit.js)|7a9d0d0d775d25cd|
|3-01|[crew.css](../crew.css)|6c2cb7c8420f5b18|
|3-01|[specialist-art.js](../specialist-art.js)|c3b7094e77ee4876|
|3-01|[suit-room.js](../suit-room.js)|7ba2446a57f64d7a|
|3-01|[field-run.js](../field-run.js)|3d890f6cf00c3db2|
|3-01|[tests/cloth.cjs](../tests/cloth.cjs)|f4f46980e17240f6|
|3-01|[tests/crew-stride.cjs](../tests/crew-stride.cjs)|4f1bd5ff5696cd0b|
|3-01|[tests/crew-suit.cjs](../tests/crew-suit.cjs)|f8aa516f3909aa1d|
|3-01|[tests/eva.cjs](../tests/eva.cjs)|3c48c02f373aeae3|
|3-01|[tests/field-crew.cjs](../tests/field-crew.cjs)|0ccb5d76b14012e3|
|3-01|[tests/sprint.cjs](../tests/sprint.cjs)|762c3e6e5083dca7|
|3-01|[tests/stride.cjs](../tests/stride.cjs)|722a0f2587f46194|
|3-01|[tests/suit-room.cjs](../tests/suit-room.cjs)|2ee9cd25d6cf9ac4|
|3-02|[personal-arms.js](../personal-arms.js)|0d014110a9283d1e|
|3-02|[personal-fx.js](../personal-fx.js)|b7effd1f6fb683bd|
|3-02|[personal-models.js](../personal-models.js)|13de0f70b7eb5cd0|
|3-02|[personal-rig.js](../personal-rig.js)|57a782ae2059d968|
|3-02|[field-kit.js](../field-kit.js)|8019df6a47c1859e|
|3-02|[bank-practice.js](../bank-practice.js)|b3cdc5b0a5e715dd|
|3-02|[bank-practice.css](../bank-practice.css)|0efe33e132fc1432|
|3-02|[tests/field-arms.cjs](../tests/field-arms.cjs)|01f67ba5cfe77f75|
|3-02|[tests/personal-arms.cjs](../tests/personal-arms.cjs)|6ac45413ce99fc54|
|3-02|[tests/link-guide.cjs](../tests/link-guide.cjs)|5ed9176a3dca6f5f|
|4-01|[borer.js](../borer.js)|bd4b0b825a5f819f|
|4-01|[surveyor.js](../surveyor.js)|2f139f0c3d418cfb|
|4-01|[slo-survey.js](../slo-survey.js)|da228ae0d928531e|
|4-01|[bank-signals.js](../bank-signals.js)|4a0b9e3fee211986|
|4-01|[tests/field-survey.cjs](../tests/field-survey.cjs)|6d34181869f4b264|
|4-02|[river-village.js](../river-village.js)|d10242d5f44fc857|
|4-02|[slo-settlement.js](../slo-settlement.js)|84ebf40464b6d8dc|
|4-02|[slo-carrier-model.js](../slo-carrier-model.js)|519c15f4c29815bf|
|4-02|[carrier-trial.js](../carrier-trial.js)|688ebb436851eb08|
|4-02|[tests/settlement.cjs](../tests/settlement.cjs)|f2185b5263e9da4c|
|4-02|[tests/village-motion.cjs](../tests/village-motion.cjs)|f5c7e22ba9011150|
|4-03|[broker.js](../broker.js)|205357ea3a21451e|
|4-03|[markets.js](../markets.js)|b839b6c5f3544b0a|
|4-03|[conversation.js](../conversation.js)|5b5e8de572ac17cb|
|4-03|[slo-status.js](../slo-status.js)|f5df8417b0bb54c2|
|4-03|[slo-status.css](../slo-status.css)|67ba8f4d5d197f8b|
|4-03|[tests/merchant.cjs](../tests/merchant.cjs)|ba8ec88455e883ad|
|4-04|[crawler.js](../crawler.js)|9a60a9046be2ea67|
|4-04|[trike.js](../trike.js)|59a3613bae3cd3c5|
|4-04|[scout-probes.js](../scout-probes.js)|7281be18f229da3b|
|4-04|[probe-surface.js](../probe-surface.js)|069b9e16305e4c61|
|4-04|[tests/crawler.cjs](../tests/crawler.cjs)|476cf5c67ec28260|
|4-04|[tests/trike.cjs](../tests/trike.cjs)|9b52bf0dd87f59c0|
|4-04|[tests/scout-probes.cjs](../tests/scout-probes.cjs)|eefbde56649cb57c|
|4-04|[tests/probe-surface.cjs](../tests/probe-surface.cjs)|142f972663af890c|
|5-01|[station-account.js](../station-account.js)|e8e88fe28c596ffa|
|5-01|[station-deck.js](../station-deck.js)|9873d76461306608|
|5-01|[station-lab.js](../station-lab.js)|56370cf4c66e1484|
|5-01|[station-orders.js](../station-orders.js)|9cd8bc11e9caae57|
|5-01|[station-shift.js](../station-shift.js)|abdbaa4e08c5ce21|
|5-01|[station-works.js](../station-works.js)|5b67628497dc8e47|
|5-01|[station-works.css](../station-works.css)|b262211ba48283ce|
|5-01|[tests/station-account.cjs](../tests/station-account.cjs)|8c924955490bcfbe|
|5-01|[tests/station-deck.cjs](../tests/station-deck.cjs)|e60bd771815d4dd8|
|5-01|[tests/station-departure.cjs](../tests/station-departure.cjs)|00a724248c6fb596|
|5-01|[tests/station-return.cjs](../tests/station-return.cjs)|8562a2d89f5d5e3e|
|5-02|[expedition.js](../expedition.js)|28074a628114e497|
|5-02|[expedition.css](../expedition.css)|9af6ba116093c675|
|5-02|[contracts.js](../contracts.js)|e6934e48af01b8bb|
|5-02|[risk-menu.js](../risk-menu.js)|bbd3fa4075addb02|
|5-02|[risk-menu.css](../risk-menu.css)|c3b4343a2ac0f16a|
|5-02|[voyage.js](../voyage.js)|ae34bbc728f15f2a|
|5-02|[voyage-instruments.js](../voyage-instruments.js)|6136ce01f8c8b57d|
|5-02|[cycle.css](../cycle.css)|e12674438490e226|
|5-02|[tests/contracts.cjs](../tests/contracts.cjs)|f243ced13b690e32|
|5-02|[tests/expedition.cjs](../tests/expedition.cjs)|0ed6f02d697daacf|
|5-02|[tests/expedition-arcs.cjs](../tests/expedition-arcs.cjs)|aa44cde07820dcf3|
|5-02|[tests/voyage.cjs](../tests/voyage.cjs)|20da2d6019ffd9d4|
|5-03|[deep-display.js](../deep-display.js)|244df9d629a6a6a5|
|5-03|[deep-space.js](../deep-space.js)|fc4286f93db0670f|
|5-03|[deep-space.css](../deep-space.css)|6799ba52b177813e|
|5-03|[epilogue.js](../epilogue.js)|a973aaca257768c8|
|5-03|[epilogue.css](../epilogue.css)|0b52d33516f442c5|
|5-03|[tests/deep-space.cjs](../tests/deep-space.cjs)|8f6e1f887673265e|
|6-01|[first-voyage.js](../first-voyage.js)|508da75d2557f7ff|
|6-01|[first-voyage.css](../first-voyage.css)|32ab863d3e1246bd|
|6-01|[intro.js](../intro.js)|62d61c041565098c|
|6-01|[intro.css](../intro.css)|57fa90e60c675bbb|
|6-01|[departure-audio.js](../departure-audio.js)|03fbb0037fc5abaa|
|6-01|[voyage-guide.js](../voyage-guide.js)|9c9c0c808968a59f|
|6-01|[tests/departure-audio.cjs](../tests/departure-audio.cjs)|c7b075449ed5c61a|
|6-01|[tests/voyage-guide.cjs](../tests/voyage-guide.cjs)|d6e6461922de1f49|
|6-02|[index.html](../index.html)|7d3c85f584d695e3|
|6-02|[prototype.css](../prototype.css)|d54a13b7695084b1|
|6-02|[graphics.js](../graphics.js)|4495d271ade45e5a|
|6-02|[locales.js](../locales.js)|ea59ded4f2e941d3|
|6-02|[settings.js](../settings.js)|0196218ffcc9698f|
|6-02|[settings.css](../settings.css)|b7bd1f0c7fd71e5e|
|6-02|[pilot-input.js](../pilot-input.js)|c9476ff59ad3bf09|
|6-02|[tests/expedition-storage.cjs](../tests/expedition-storage.cjs)|24fdde38d9f38a58|
|6-02|[tests/input-bindings.cjs](../tests/input-bindings.cjs)|adf619db68b19839|
|6-02|[tests/locales.cjs](../tests/locales.cjs)|a94d6ce26e38a529|
|6-02|[tests/runtime-assets.cjs](../tests/runtime-assets.cjs)|66706cb7d0a0a74f|
|6-03|[tests/playtest-retention.cjs](../tests/playtest-retention.cjs)|5697ca80c7dea13e|
|6-03|[tests/playtest-video.cjs](../tests/playtest-video.cjs)|d0dfe147ba8f8219|
|6-03|[tests/test-browser.cjs](../tests/test-browser.cjs)|cf1276eba74fba9a|

## 웹 동작별 검증 목록

|번호|원본 위치|웹에서 검증하는 동작|
|---|---|---|
|1-01|[slo-route.cjs · 59](../tests/slo-route.cjs#L59)|'overhead gate avoids elevated rocks projected onto the exit and approach lane'|
|1-01|[slo-route.cjs · 74](../tests/slo-route.cjs#L74)|'first flight waits for a real obstacle ahead, then interceptors at the survey'|
|1-01|[slo-route.cjs · 92](../tests/slo-route.cjs#L92)|'wait for the first reward animation and never teach a gate that was already crossed'|
|1-01|[slo-route.cjs · 104](../tests/slo-route.cjs#L104)|'rewards apply before entry, but only crossing the visible gate unlocks the chart'|
|1-01|[slo-route.cjs · 121](../tests/slo-route.cjs#L121)|'destruction during free flight takes priority over opening the route picker'|
|1-01|[slo-route.cjs · 127](../tests/slo-route.cjs#L127)|'sensor reveals two connected hops only, the ship cannot skip or double back'|
|1-01|[slo-route.cjs · 139](../tests/slo-route.cjs#L139)|'armor and missiles always occupy opposite stops'|
|1-01|[slo-route.cjs · 145](../tests/slo-route.cjs#L145)|'all routes of the shortest reference chart collect both surveys and lead to Slo'|
|1-01|[slo-route.cjs · 164](../tests/slo-route.cjs#L164)|'the blockade opens two lanes and two caches, and the last gate requires the flagship'|
|1-01|[slo-route.cjs · 180](../tests/slo-route.cjs#L180)|'only the passage flagship disperses simultaneous hits and scales with its contract'|
|1-01|[slo-route.cjs · 190](../tests/slo-route.cjs#L190)|'sector rewards modify the next encounter and survive the flight'|
|1-01|[slo-route.cjs · 215](../tests/slo-route.cjs#L215)|'only consecutive victories earn the extra upgrade and docking breaks the chain'|
|1-01|[slo-route.cjs · 242](../tests/slo-route.cjs#L242)|'dock banks a guaranteed kit plus capped surplus, used once at 60 hull without reviving a wreck'|
|1-01|[slo-route.cjs · 256](../tests/slo-route.cjs#L256)|'preview is inert, matches the earned upgrades and does not change formations'|
|1-01|[slo-route.cjs · 276](../tests/slo-route.cjs#L276)|'destroyed hull cannot collect rewards or continue to Slo'|
|1-01|[slo-route.cjs · 283](../tests/slo-route.cjs#L283)|'random charts have no dead ends, orphaned stops, skips or unreachable survey sites'|
|1-01|[slo-route.cjs · 321](../tests/slo-route.cjs#L321)|'route bosses inherit the selected design and the observatory retains its critical phase'|
|1-01|[slo-route.cjs · 337](../tests/slo-route.cjs#L337)|'new inner stops grant their effects once and do not inflate the first three levels'|
|1-01|[slo-route.cjs · 362](../tests/slo-route.cjs#L362)|'a fast pass across the exit counts, a parallel flyby does not'|
|1-02|[flight-craft.cjs · 9](../tests/flight-craft.cjs#L9)|'all accepted silhouettes use independent, finite cached actuators'|
|1-02|[flight-craft.cjs · 33](../tests/flight-craft.cjs#L33)|'C rounds arrive earlier in combat without extending range or boosting damage'|
|1-02|[flight-craft.cjs · 51](../tests/flight-craft.cjs#L51)|'only the overhead A flyby mitigates debris during boost and high-speed follow-through'|
|1-02|[flight-craft.cjs · 73](../tests/flight-craft.cjs#L73)|'A stops deflecting fragments once the trail expires even when still coasting'|
|1-02|[flight-craft.cjs · 82](../tests/flight-craft.cjs#L82)|'overhead fittings affect handling and damage without changing hold capacity or other views'|
|1-02|[flight-craft.cjs · 123](../tests/flight-craft.cjs#L123)|'all eleven frames take collapse damage in red even during a timed slide, brace or prior perfect bonus'|
|1-02|[flight-craft.cjs · 136](../tests/flight-craft.cjs#L136)|'a side jet earns a collapse counter only by crossing into the actual aperture'|
|1-02|[flight-craft.cjs · 149](../tests/flight-craft.cjs#L149)|'collapse also covers the far side of the countdown ring'|
|1-02|[flight-craft.cjs · 157](../tests/flight-craft.cjs#L157)|'staying inside an orange mark or violet lane cannot earn a dodge or absorb damage'|
|1-02|[flight-craft.cjs · 169](../tests/flight-craft.cjs#L169)|'observatory reads consecutive successful moves, not a direction change or a stale attempt'|
|1-02|[flight-craft.cjs · 193](../tests/flight-craft.cjs#L193)|'two clear manual counters lock a single echo that can be sidestepped'|
|1-02|[flight-craft.cjs · 213](../tests/flight-craft.cjs#L213)|'a late powered exit from both marks earns exactly one perfect dodge and a single H recast'|
|1-02|[flight-craft.cjs · 234](../tests/flight-craft.cjs#L234)|'early exits, coasting, staying outside and partial escapes give no perfect reward'|
|1-02|[flight-craft.cjs · 249](../tests/flight-craft.cjs#L249)|'the H bonus expires and cannot transfer to another frame'|
|1-02|[flight-craft.cjs · 259](../tests/flight-craft.cjs#L259)|'side jets finish the same displacement at all rates and preserve inertia'|
|1-02|[flight-craft.cjs · 273](../tests/flight-craft.cjs#L273)|'the echo locks both orbital flanks, leaves two gaps and hits only once at the intersection'|
|1-02|[flight-craft.cjs · 285](../tests/flight-craft.cjs#L285)|'both C counter trails originate at its single muzzle'|
|1-02|[flight-craft.cjs · 302](../tests/flight-craft.cjs#L302)|'a facing brake times one hit, a late press counters, and blocked replies stop at debris'|
|1-02|[flight-craft.cjs · 326](../tests/flight-craft.cjs#L326)|'only an immediate reply earns the short cooldown, with more time for H'|
|1-02|[flight-craft.cjs · 340](../tests/flight-craft.cjs#L340)|'only a fresh press buffers a counter and a backward guard fails'|
|1-02|[flight-craft.cjs · 354](../tests/flight-craft.cjs#L354)|'A sweeps both sides only at speed and only once per pass across save/load'|
|1-02|[flight-craft.cjs · 367](../tests/flight-craft.cjs#L367)|'A pulse is local and a rock screens the far side of the wing'|
|1-02|[flight-craft.cjs · 377](../tests/flight-craft.cjs#L377)|'all frames retain drive upgrades and change agility, hull loss and cargo limits'|
|1-02|[flight-craft.cjs · 396](../tests/flight-craft.cjs#L396)|'systems are combat-only, persist their cooldown and have distinct effects'|
|1-02|[flight-craft.cjs · 416](../tests/flight-craft.cjs#L416)|'a full hold leaves salvage in space, and repeated samples do not count as two materials'|
|1-02|[flight-craft.cjs · 435](../tests/flight-craft.cjs#L435)|'F–L have distinct volleys and earn their own readings only on valid interceptor contact'|
|1-02|[flight-craft.cjs · 453](../tests/flight-craft.cjs#L453)|'speed, distance and guidance matter even on a direct hit'|
|1-02|[flight-craft.cjs · 463](../tests/flight-craft.cjs#L463)|'F shockwave leaves the struck drone but does not travel through cover'|
|1-02|[flight-craft.cjs · 475](../tests/flight-craft.cjs#L475)|'actuators use flight state, respect overrides and stay within the ten-step mesh cache'|
|1-02|[flight-craft.cjs · 490](../tests/flight-craft.cjs#L490)|'K completes the triple burst at the power level it started with'|
|1-02|[flight-craft.cjs · 501](../tests/flight-craft.cjs#L501)|'A answers the shooter once on a fresh press and respects intervening debris'|
|1-02|[flight-craft.cjs · 513](../tests/flight-craft.cjs#L513)|'counter throws the shooter along the impact direction, then jets restore control'|
|1-02|[flight-craft.cjs · 528](../tests/flight-craft.cjs#L528)|'full pulse pushes outward and clears only exposed nearby bolts at release'|
|1-02|[flight-craft.cjs · 546](../tests/flight-craft.cjs#L546)|'A pulses immediately, then emits one wide pulse only on a fully charged release'|
|1-02|[flight-craft.cjs · 558](../tests/flight-craft.cjs#L558)|'a cut briefly holds only the struck hull, then kicks it out of the pass before AI recovery'|
|1-02|[flight-craft.cjs · 572](../tests/flight-craft.cjs#L572)|'a thrown interceptor bounces off cover and a remote burst does not trigger another cut'|
|1-02|[flight-craft.cjs · 586](../tests/flight-craft.cjs#L586)|'A marks only crossed drones, requires a fresh press and detonates in sequence after restore'|
|1-02|[flight-craft.cjs · 610](../tests/flight-craft.cjs#L610)|'A expired marks cannot be remotely detonated'|
|1-02|[flight-craft.cjs · 618](../tests/flight-craft.cjs#L618)|'C stores hits until a fresh press and steers a short beam blocked by intervening debris'|
|1-02|[flight-craft.cjs · 629](../tests/flight-craft.cjs#L629)|'max refits preserve stock meshes and frame data'|
|1-02|[flight-craft.cjs · 650](../tests/flight-craft.cjs#L650)|'B and H replace the folding rig, clear the preview frame and open wider in combat'|
|1-02|[flight-craft.cjs · 678](../tests/flight-craft.cjs#L678)|'max volleys keep the H upgrade and stock counts separate'|
|1-02|[flight-craft.cjs · 693](../tests/flight-craft.cjs#L693)|'independent fire modes preserve the primary and H, manual aim, and cooldowns'|
|1-02|[flight-craft.cjs · 712](../tests/flight-craft.cjs#L712)|'final A rewards a fast recall, extends the next sweep and respects cover'|
|1-02|[flight-craft.cjs · 735](../tests/flight-craft.cjs#L735)|'a secondary cut killing another armed mark cannot remove an unrelated ship'|
|1-02|[flight-craft.cjs · 747](../tests/flight-craft.cjs#L747)|'A chains distinct passes, caps the damage bonus and loses it after five seconds'|
|1-02|[flight-craft.cjs · 762](../tests/flight-craft.cjs#L762)|'G stores system state on launch, with a stronger cross at high speed'|
|1-02|[flight-craft.cjs · 772](../tests/flight-craft.cjs#L772)|'L adds a central shard during tracking and C lands four sustained beam ticks'|
|1-02|[flight-craft.cjs · 781](../tests/flight-craft.cjs#L781)|'A overdrive survives in the mark and readies the next dash only on detonation'|
|1-02|[flight-craft.cjs · 790](../tests/flight-craft.cjs#L790)|'D requires a clear line to the well and adds one impact per fan per enemy'|
|1-02|[flight-craft.cjs · 802](../tests/flight-craft.cjs#L802)|'F direct power follows launch state while J outer beams are weaker than its crossing pair'|
|1-02|[flight-craft.cjs · 811](../tests/flight-craft.cjs#L811)|'final H earns its reload on distant hits and the second impact stops at debris'|
|1-02|[flight-craft.cjs · 828](../tests/flight-craft.cjs#L828)|'base H refunds cooldown only for boosted hits below focus range, never for rocks'|
|1-02|[flight-craft.cjs · 838](../tests/flight-craft.cjs#L838)|'I grants one bonus per enemy per wave, preserving the short-range evidence threshold'|
|1-02|[flight-craft.cjs · 851](../tests/flight-craft.cjs#L851)|'B predicts only approaching debris, with relative velocity and clearance on all axes'|
|1-02|[flight-craft.cjs · 863](../tests/flight-craft.cjs#L863)|'B can absorb one debris impact, without affecting hostile attacks or stacking charges'|
|1-02|[flight-craft.cjs · 876](../tests/flight-craft.cjs#L876)|'B retains charge briefly out of sight but releases only against a visible target'|
|1-02|[flight-craft.cjs · 886](../tests/flight-craft.cjs#L886)|'G only rewards both wings of the same high speed pair on one interceptor'|
|1-02|[flight-craft.cjs · 900](../tests/flight-craft.cjs#L900)|'H uses the actual flight distance from launch, with the system boost only at long range'|
|1-02|[flight-craft.cjs · 912](../tests/flight-craft.cjs#L912)|'K third hit requires an uninterrupted same-target burst, including across a save'|
|1-02|[flight-craft.cjs · 926](../tests/flight-craft.cjs#L926)|'B requires sustained contact and strikes only visible targets in the forward sector'|
|1-02|[flight-craft.cjs · 937](../tests/flight-craft.cjs#L937)|'B widens its lock, draws the wave and holds multiple pilots without resetting their attack'|
|1-02|[flight-craft.cjs · 959](../tests/flight-craft.cjs#L959)|'C alternating impacts preserve dodge, and the charged beam exerts sustained pressure'|
|1-02|[flight-craft.cjs · 971](../tests/flight-craft.cjs#L971)|'D clusters add momentum to one shove without repeatedly stopping the target'|
|1-02|[flight-craft.cjs · 982](../tests/flight-craft.cjs#L982)|'C has a straight sustained stream and no committed burst'|
|1-02|[flight-craft.cjs · 988](../tests/flight-craft.cjs#L988)|'D fans out close and retrieves distant material only during its pickup window'|
|1-02|[flight-craft.cjs · 997](../tests/flight-craft.cjs#L997)|'all three replacement bodies have finite mesh data and distinct spans'|
|1-02|[flight-craft.cjs · 1007](../tests/flight-craft.cjs#L1007)|'leader, flanker and zone controller produce different threats, delayed zone can be escaped'|
|1-02|[flight-craft.cjs · 1028](../tests/flight-craft.cjs#L1028)|'A keeps the better flagship opening through recall and rewards fast passes only on flagships'|
|1-02|[flight-craft.cjs · 1044](../tests/flight-craft.cjs#L1044)|'A leaves a delayed crosscut and equip clears pending follow-ups'|
|1-02|[flight-craft.cjs · 1055](../tests/flight-craft.cjs#L1055)|'B can relay outside its cone once but the path between targets must be clear'|
|1-02|[flight-craft.cjs · 1065](../tests/flight-craft.cjs#L1065)|'C spreads its two extra beams out to each flank, without stacking on the main target'|
|1-02|[flight-craft.cjs · 1071](../tests/flight-craft.cjs#L1071)|'D pulls inward even in the extended fringe and turns the outside shots back in'|
|1-02|[flight-craft.cjs · 1078](../tests/flight-craft.cjs#L1078)|'F collapses a second time after half a second and G follows with a second pair only at speed'|
|1-02|[flight-craft.cjs · 1092](../tests/flight-craft.cjs#L1092)|'H continues past only the first interceptor, never through debris'|
|1-02|[flight-craft.cjs · 1101](../tests/flight-craft.cjs#L1101)|'I returns only unspent waves and J changes direction mid-flight'|
|1-02|[flight-craft.cjs · 1112](../tests/flight-craft.cjs#L1112)|'K bursts on beat three and L distributes its swarm across reachable enemies'|
|1-02|[flight-craft.cjs · 1125](../tests/flight-craft.cjs#L1125)|'final H rechecks cover at the second barrel and cannot fire backwards'|
|1-02|[flight-craft.cjs · 1138](../tests/flight-craft.cjs#L1138)|'final K plants one delayed blast on a complete burst and respects cover'|
|1-02|[flight-craft.cjs · 1155](../tests/flight-craft.cjs#L1155)|'final L commits the fan only to a cruiser inside the clear firing line, then reacquires'|
|1-03|[hybrid-flight.cjs · 20](../tests/hybrid-flight.cjs#L20)|'the departure lane contains persistent one-hit shards, not camera particles'|
|1-03|[hybrid-flight.cjs · 28](../tests/hybrid-flight.cjs#L28)|'overhead hits use the visible plane, including missile splash and collection'|
|1-03|[hybrid-flight.cjs · 45](../tests/hybrid-flight.cjs#L45)|'clipping a loose shard hurts once without stopping the ship or awarding salvage'|
|1-03|[hybrid-flight.cjs · 58](../tests/hybrid-flight.cjs#L58)|'assisted turns take time, coast briefly on release and brake without reversing'|
|1-03|[hybrid-flight.cjs · 69](../tests/hybrid-flight.cjs#L69)|'only dodging an incoming hit at close range enables a temporary answer'|
|1-03|[hybrid-flight.cjs · 93](../tests/hybrid-flight.cjs#L93)|'the overhead combat camera trails a dash and recenters without overshooting'|
|1-03|[hybrid-flight.cjs · 102](../tests/hybrid-flight.cjs#L102)|'combat helm answers a reversal promptly and leaves linear drift intact on release'|
|1-03|[hybrid-flight.cjs · 122](../tests/hybrid-flight.cjs#L122)|'only boosted A in combat gets the faster dash and preserves speed after cutoff'|
|1-03|[hybrid-flight.cjs · 131](../tests/hybrid-flight.cjs#L131)|'destruction releases the target once, carries momentum and delays solid wreckage until ignition'|
|1-03|[hybrid-flight.cjs · 153](../tests/hybrid-flight.cjs#L153)|'opposite strikes move the first rupture to the struck wing and preserve the impact heading'|
|1-03|[hybrid-flight.cjs · 162](../tests/hybrid-flight.cjs#L162)|'an interceptor recoils on contact, cannot be stun locked, and resumes pursuit'|
|1-03|[hybrid-flight.cjs · 179](../tests/hybrid-flight.cjs#L179)|'guided flight brakes in both survey volumes and rejoins after a high-speed overshoot'|
|1-03|[hybrid-flight.cjs · 194](../tests/hybrid-flight.cjs#L194)|'manual signal detour retains velocity, withdrawing cancels pending attacks and cannot spawn another group'|
|1-03|[hybrid-flight.cjs · 204](../tests/hybrid-flight.cjs#L204)|'a bright attack warning precedes hull damage and the lock stays at the original point'|
|1-03|[hybrid-flight.cjs · 217](../tests/hybrid-flight.cjs#L217)|'a nearer rock blocks the interceptor and no drone is counted as survey debris'|
|1-03|[hybrid-flight.cjs · 224](../tests/hybrid-flight.cjs#L224)|'the channel exists before combat, keeps its layout and leaves the pilot in charge after a clear'|
|1-03|[hybrid-flight.cjs · 240](../tests/hybrid-flight.cjs#L240)|'the rear interceptor retains its approach when that sector is obstructed'|
|1-03|[hybrid-flight.cjs · 250](../tests/hybrid-flight.cjs#L250)|'an incoming round triggers a bank then a committed dodge with a recovery window'|
|1-03|[hybrid-flight.cjs · 262](../tests/hybrid-flight.cjs#L262)|'enemy shots stop on the first obstacle and cannot hit through it, including long frames'|
|1-03|[hybrid-flight.cjs · 273](../tests/hybrid-flight.cjs#L273)|'cover interrupts a zone placement and clips the visible telegraph'|
|1-03|[hybrid-flight.cjs · 283](../tests/hybrid-flight.cjs#L283)|'interceptors fan out and maintain separate silhouettes when the ship brakes'|
|1-03|[hybrid-flight.cjs · 291](../tests/hybrid-flight.cjs#L291)|'sustained directional fire clears the group after a mid-fight restore, drops cargo and rejoins the course'|
|1-03|[hybrid-flight.cjs · 311](../tests/hybrid-flight.cjs#L311)|'assault keeps the three groups intact, then waits for the flagship'|
|1-03|[hybrid-flight.cjs · 345](../tests/hybrid-flight.cjs#L345)|'flagship sweeps once per cast, honours cover and does not hit through rocks'|
|1-03|[hybrid-flight.cjs · 355](../tests/hybrid-flight.cjs#L355)|'flagship saves its windup, alternates patterns and escalates at half hull'|
|1-03|[hybrid-flight.cjs · 370](../tests/hybrid-flight.cjs#L370)|'leaving during arrival never spawns the flagship'|
|1-03|[hybrid-flight.cjs · 377](../tests/hybrid-flight.cjs#L377)|'assault waits for space, caps the active group at ten and honours disengage after a save'|
|1-03|[hybrid-flight.cjs · 386](../tests/hybrid-flight.cjs#L386)|'a frigate commits a warned salvo, changes spreads at half hull and resists stunlock'|
|1-03|[hybrid-flight.cjs · 403](../tests/hybrid-flight.cjs#L403)|'overlapping splash hits without vertical momentum never poison the position'|
|1-03|[hybrid-flight.cjs · 422](../tests/hybrid-flight.cjs#L422)|'Eclipse locks a predicted bearing once and only closes the opposite flank in stage two'|
|1-03|[hybrid-flight.cjs · 439](../tests/hybrid-flight.cjs#L439)|'Citadel locks the warning center, then leaves the center clear during the second blast'|
|1-03|[hybrid-flight.cjs · 454](../tests/hybrid-flight.cjs#L454)|'switching out of overhead combat clears the announced counter'|
|1-03|[hybrid-flight.cjs · 462](../tests/hybrid-flight.cjs#L462)|'A dash cue waits through casts, cooldowns and misalignment without changing the ship'|
|1-04|[flagships.cjs · 34](../tests/flagships.cjs#L34)|id+' shares closed geometry and finite joint transforms across views'|
|1-04|[flagships.cjs · 52](../tests/flagships.cjs#L52)|id+' exposes textured sidewalls and ventral armor on moving parts'|
|1-04|[flagships.cjs · 69](../tests/flagships.cjs#L69)|id+' maps armor and keeps exhaust attached during deployment'|
|1-04|[flagships.cjs · 96](../tests/flagships.cjs#L96)|id+' transitions over time, restores mid-deployment and clears cleanly'|
|1-04|[flagships.cjs · 122](../tests/flagships.cjs#L122)|'flagships never borrow each other’s attacks in either phase'|
|1-04|[flagships.cjs · 132](../tests/flagships.cjs#L132)|'Eclipse opens both wings together and Citadel locks a side salvo before losing the last plate'|
|1-04|[flagships.cjs · 166](../tests/flagships.cjs#L166)|'Citadel softens only the third and later hits of one salvo across frames and saves'|
|1-04|[flagships.cjs · 178](../tests/flagships.cjs#L178)|'the final gravity aperture counters sideways drift but cannot chase a reversal'|
|1-04|[flagships.cjs · 206](../tests/flagships.cjs#L206)|'A protects the bow at every range, widens it in phase two and exposes the stern'|
|1-04|[flagships.cjs · 212](../tests/flagships.cjs#L212)|'B can be breached at the bow, but not by circling behind its perimeter'|
|1-04|[flagships.cjs · 218](../tests/flagships.cjs#L218)|'C requires continuous time in a moving gap and repels on the first second-phase cast'|
|1-04|[flagships.cjs · 235](../tests/flagships.cjs#L235)|'C leaves a crossing for the adjacent gap and pulses twice outside it at every simulation rate'|
|1-04|[flagships.cjs · 285](../tests/flagships.cjs#L285)|'C locks the gold band once and only hits a ship still in range at detonation'|
|1-04|[flagships.cjs · 312](../tests/flagships.cjs#L312)|'C fixes the split at warning, cuts only one side and keeps crossing streaks separate'|
|1-04|[flagships.cjs · 339](../tests/flagships.cjs#L339)|'C queues the collapse at 25%, resolves an existing shift first and opens its core once'|
|1-04|[flagships.cjs · 373](../tests/flagships.cjs#L373)|'C shows the safe indicator only while the ship centre is inside the actual aperture'|
|1-04|[flagships.cjs · 398](../tests/flagships.cjs#L398)|'zone demos wait for explicit resume, save each lesson separately and fall back to session memory'|
|1-04|[flagships.cjs · 431](../tests/flagships.cjs#L431)|'C hits wrong radius or bearing once per shock without spending a projectile guard'|
|1-04|[flagships.cjs · 453](../tests/flagships.cjs#L453)|'C absorbs concentrated damage across weapons, recovers on game time and releases after the second crossing'|
|1-04|[flagships.cjs · 471](../tests/flagships.cjs#L471)|'C counts a missed closure only once, lets late pilots evade the echo and resets on recovery'|
|1-04|[flagships.cjs · 497](../tests/flagships.cjs#L497)|'C caps repeated failures and keeps the damage budget shared during reinforcement'|
|1-04|[flagships.cjs · 524](../tests/flagships.cjs#L524)|'the crescent visibly closes and opens its claws with the sweep'|
|1-04|[flagships.cjs · 534](../tests/flagships.cjs#L534)|'only the bank that fired recoils and the last salvo also recovers'|
|1-04|[flagships.cjs · 548](../tests/flagships.cjs#L548)|'rotating petals register with the damaging rays while the vanes turn against them'|
|1-04|[flagships.cjs · 560](../tests/flagships.cjs#L560)|'salvo origin alternates and the warning appears before the first release'|
|1-04|[flagships.cjs · 571](../tests/flagships.cjs#L571)|'gravity pulls the pilot, clips the rays and releases on disengagement'|
|1-04|[flagships.cjs · 582](../tests/flagships.cjs#L582)|'a route loads only its selected armor sheet and the hangar reuses it'|
|1-05|[hull-contact.cjs · 34](../tests/hull-contact.cjs#L34)|'moving boss plates stop the hull even across a whole ship in one tick, while a clear pass is harmless'|
|1-05|[hull-contact.cjs · 43](../tests/hull-contact.cjs#L43)|'impact loss follows closing speed, cutter protection and actual re-entry, not frame count'|
|1-05|[hull-contact.cjs · 55](../tests/hull-contact.cjs#L55)|'transparent channel rejects fast through-shots, wing contact follows rotation and bank'|
|1-05|[hull-contact.cjs · 67](../tests/hull-contact.cjs#L67)|'deploying a vane changes its physical outline without filling the surrounding gap'|
|1-05|[hull-contact.cjs · 73](../tests/hull-contact.cjs#L73)|'both enemy rounds and debris use the silhouette overhead, spatial modes retain their sphere'|
|1-06|[debris-field.cjs · 14](../tests/debris-field.cjs#L14)|'each belt has variable density, altitude spread and separation at spawn'|
|1-06|[debris-field.cjs · 33](../tests/debris-field.cjs#L33)|'shooting a high piece of debris breaks it and releases salvage at its altitude'|
|1-06|[debris-field.cjs · 49](../tests/debris-field.cjs#L49)|'salvage variants stay attached to the same wreck as it drifts and breaks'|
|1-06|[debris-field.cjs · 67](../tests/debris-field.cjs#L67)|'the starter fires one travelling pellet per press and the laser upgrade enables sustained stronger hits'|
|1-06|[debris-field.cjs · 83](../tests/debris-field.cjs#L83)|'bank and heading rotate the physical launch port and sight line together'|
|1-06|[debris-field.cjs · 95](../tests/debris-field.cjs#L95)|'an orbital missile travels before impact, splits a large target once and affects nearby debris at its altitude'|
|1-06|[debris-field.cjs · 111](../tests/debris-field.cjs#L111)|'a designated empty area remains fixed even when the ship, a rock and the cursor move'|
|1-06|[debris-field.cjs · 123](../tests/debris-field.cjs#L123)|'the trail bows off the designation line and the launcher reloads 3.5 simulation seconds after firing'|
|1-08|[navigation.cjs · 10](../tests/navigation.cjs#L10)|'automatic depth recovery only runs in overhead free flight with pitch released'|
|1-08|[navigation.cjs · 16](../tests/navigation.cjs#L16)|'after an impact levelling arrests drift gradually without braking planar motion'|
|1-08|[navigation.cjs · 29](../tests/navigation.cjs#L29)|'orbital coasting preserves world velocity even during attitude changes or after a boost'|
|1-08|[navigation.cjs · 43](../tests/navigation.cjs#L43)|'pitched thrust and lateral jets add only their directed impulses'|
|1-08|[navigation.cjs · 54](../tests/navigation.cjs#L54)|'range and closing time use the same orbital length and clock as the moving ship'|
|1-09|[orbit-audio.cjs · 27](../tests/orbit-audio.cjs#L27)|'flight outputs work before combat, loop only during an encounter, resume on beat and stop on exit'|
|1-09|[orbit-audio.cjs · 46](../tests/orbit-audio.cjs#L46)|'four takes rotate, dense debris cannot stack over a blast and the score recovers'|
|1-09|[orbit-audio.cjs · 57](../tests/orbit-audio.cjs#L57)|'each craft has dedicated sounds for launch and impact, with four takes per cue'|
|1-09|[orbit-audio.cjs · 69](../tests/orbit-audio.cjs#L69)|'F through L have independent flight and impact timbres with a shared cooldown per pair'|
|1-09|[orbit-audio.cjs · 84](../tests/orbit-audio.cjs#L84)|'A cutter ignition layers two staggered engines over a kick and shares the rush cooldown'|
|1-09|[orbit-audio.cjs · 94](../tests/orbit-audio.cjs#L94)|'a frigate vents on both sides before the core, even after simultaneous interceptor kills'|
|1-09|[orbit-audio.cjs · 105](../tests/orbit-audio.cjs#L105)|'escort sounds align with their distinct ignition times'|
|1-09|[orbit-audio.cjs · 112](../tests/orbit-audio.cjs#L112)|'orbital weapons have distinct audible envelopes without the sample bank'|
|1-09|[orbit-audio.cjs · 132](../tests/orbit-audio.cjs#L132)|'each battery has its own release and contact layers, simultaneous pellet impacts share a voice'|
|1-09|[orbit-audio.cjs · 160](../tests/orbit-audio.cjs#L160)|'missing recordings defer to live synth'|
|1-09|[astrolabe.cjs · 4](../tests/astrolabe.cjs#L4)|'HUD keeps the central combat readouts clear of both instrument columns'|
|1-09|[astrolabe.cjs · 16](../tests/astrolabe.cjs#L16)|'DPS counts capped damage and expires only on simulation time'|
|1-09|[astrolabe.cjs · 30](../tests/astrolabe.cjs#L30)|'pad left stick strafes before the maneuver, right stick turns independently'|
|1-09|[astrolabe.cjs · 36](../tests/astrolabe.cjs#L36)|'tutorial and interaction remap by context'|
|1-09|[astrolabe.cjs · 45](../tests/astrolabe.cjs#L45)|'Link guide controls follow wave mappings and use separate navigation while paused'|
|1-09|[astrolabe.cjs · 58](../tests/astrolabe.cjs#L58)|'controller hints distinguish flight and on-foot controls'|
|1-10|[manual-flight.cjs · 12](../tests/manual-flight.cjs#L12)|'a cloud landmark keeps its screen position through the 2D flight-frame handoff'|
|1-10|[manual-flight.cjs · 43](../tests/manual-flight.cjs#L43)|`powered pitch-over and shallow orbital insertion at ${fps} fps`|
|1-10|[manual-flight.cjs · 56](../tests/manual-flight.cjs#L56)|'orbital nose and wing axes survive conversion to the local horizon'|
|1-10|[manual-flight.cjs · 73](../tests/manual-flight.cjs#L73)|'a steep entry persists without input and responds progressively to pitch or braking'|
|1-10|[manual-flight.cjs · 88](../tests/manual-flight.cjs#L88)|'entry glow needs both atmosphere and airspeed'|
|1-10|[manual-flight.cjs · 96](../tests/manual-flight.cjs#L96)|'pitch changes an unpowered descent path'|
|1-10|[manual-flight.cjs · 106](../tests/manual-flight.cjs#L106)|'a faster final approach starts extending the legs at greater clearance'|
|1-10|[manual-flight.cjs · 117](../tests/manual-flight.cjs#L117)|'occasional 100 ms display frames preserve a soft four-pad landing'|
|1-10|[manual-flight.cjs · 135](../tests/manual-flight.cjs#L135)|'steering and braking place the ship at two separate safe sites'|
|1-10|[ramp-framing.cjs · 8](../tests/ramp-framing.cjs#L8)|'Ramp view clears the aft bulkhead and blends back to normal without a camera cut'|
|1-10|[ramp-framing.cjs · 17](../tests/ramp-framing.cjs#L17)|'The open hatch clears the suit throughout descent while its lintel still stops shots'|
|2-01|[surface-chart.cjs · 8](../tests/surface-chart.cjs#L8)|'revisits, disjoint landing sites and a restored chart retain only explored ground'|
|2-01|[world-assets.cjs · 13](../tests/world-assets.cjs#L13)|'frontier GLB preserves the camp contacts, animated pivots and replacement precedence'|
|2-01|[world-assets.cjs · 49](../tests/world-assets.cjs#L49)|'Ruan portrait meshes use the resident rig and stay inside their texture sheet'|
|2-01|[world-assets.cjs · 73](../tests/world-assets.cjs#L73)|'Ruan sleeve lining and enclosed wrist share a rigid forearm transform',{skip:!existsSync(localMesh)}|
|2-01|[world-assets.cjs · 99](../tests/world-assets.cjs#L99)|'Ruan opens the fingers independently of her wrist during a bid',{skip:!existsSync(localMesh)}|
|2-01|[world-assets.cjs · 119](../tests/world-assets.cjs#L119)|'village skins preserve gait, handoffs, expressions, building footprints and unselected parts'|
|2-01|[world-assets.cjs · 158](../tests/world-assets.cjs#L158)|'Slo scenery stays grounded at the waterline and permits a replacement counter'|
|2-01|[world-assets.cjs · 178](../tests/world-assets.cjs#L178)|'enemy fade and hidden-only tint retain terrain depth and leave the exit cue on top'|
|2-01|[world-assets.cjs · 276](../tests/world-assets.cjs#L276)|'the ship sprite and native mesh switch at the same camera pose and restore in-place'|
|2-01|[world-assets.cjs · 291](../tests/world-assets.cjs#L291)|'a Canvas-only ship projects replacement polygons and restores the previous silhouette'|
|2-01|[world-assets.cjs · 306](../tests/world-assets.cjs#L306)|'the trial carrier wears two fitted gloves at the original pail grips for the entire walk'|
|2-01|[world-assets.cjs · 339](../tests/world-assets.cjs#L339)|'the shipped Blender GLB fits the village slots and permits a later skin override'|
|2-01|[world-assets.cjs · 367](../tests/world-assets.cjs#L367)|'individual flight fittings retain the same hull and replace one another on both render paths'|
|2-01|[world-assets.cjs · 403](../tests/world-assets.cjs#L403)|'laser refit replaces the stock nose skin and meets its aft seam on every side'|
|2-01|[field-atmosphere.cjs · 5](../tests/field-atmosphere.cjs#L5)|'the lens centres converge continuously without moving damage anchors'|
|2-01|[field-atmosphere.cjs · 17](../tests/field-atmosphere.cjs#L17)|'volume noise wraps continuously between adjacent height slices'|
|2-02|[slo-patrol.cjs · 12](../tests/slo-patrol.cjs#L12)|'Retry returns to the sealed site, keeping prior rewards but discarding loot taken after entry'|
|2-02|[slo-patrol.cjs · 37](../tests/slo-patrol.cjs#L37)|'oxygen loss on a return from a cleared site keeps only the banked reward'|
|2-02|[slo-patrol.cjs · 62](../tests/slo-patrol.cjs#L62)|'the gather lesson follows the same interaction as harvesting on foot'|
|2-02|[slo-patrol.cjs · 77](../tests/slo-patrol.cjs#L77)|'approaching a patrol gives away no radius, waypoint or distance before the seal closes'|
|2-02|[slo-patrol.cjs · 96](../tests/slo-patrol.cjs#L96)|'200 m square, three required sites and two opt-in sites, including the far north'|
|2-02|[slo-patrol.cjs · 108](../tests/slo-patrol.cjs#L108)|'optional encounters wait for consent and never advance the primary patrol'|
|2-02|[slo-patrol.cjs · 132](../tests/slo-patrol.cjs#L132)|'trike travels, brakes, saves and can cross the old limit and a combat site without sealing it'|
|2-02|[slo-patrol.cjs · 153](../tests/slo-patrol.cjs#L153)|'the buried station requires a decoded signal and a mineral, persists and discharges exactly once'|
|2-02|[slo-patrol.cjs · 189](../tests/slo-patrol.cjs#L189)|'old landings gain accessible outskirts, but neither riding past nor reloading collects them'|
|2-02|[slo-patrol.cjs · 203](../tests/slo-patrol.cjs#L203)|'leaving the ship is safe, each deposit feeds the real cargo bag just once'|
|2-02|[slo-patrol.cjs · 219](../tests/slo-patrol.cjs#L219)|'a sample in flight survives crossing the seal and repeated movement cannot restart the wave'|
|2-02|[slo-patrol.cjs · 244](../tests/slo-patrol.cjs#L244)|'all patrol tiers use the same packs, reinforcement windows and actual contact warning'|
|2-02|[slo-patrol.cjs · 273](../tests/slo-patrol.cjs#L273)|'Only equipped +2/+3 branches reinforce Slo bosses, keeping spawn budgets and tell times intact'|
|2-02|[slo-patrol.cjs · 305](../tests/slo-patrol.cjs#L305)|'A charged plating counter waits for an opening then locks the standard full-length tells'|
|2-02|[slo-patrol.cjs · 324](../tests/slo-patrol.cjs#L324)|'unguarded hits during a guardian fight load only the shield, with a six-second reset'|
|2-02|[slo-patrol.cjs · 356](../tests/slo-patrol.cjs#L356)|'field repairs stop at 75 and never reduce a healthy suit'|
|2-02|[slo-patrol.cjs · 365](../tests/slo-patrol.cjs#L365)|'a voyage cannot bank an incomplete patrol or leave without the water survey'|
|2-02|[slo-patrol.cjs · 381](../tests/slo-patrol.cjs#L381)|'a live enemy, the pause between packs, a distant core and an unconfirmed draft all keep the seal closed'|
|2-02|[slo-patrol.cjs · 425](../tests/slo-patrol.cjs#L425)|'rocks at the ridge and the intake pipe expel misplaced enemies and stop charges'|
|2-02|[slo-patrol.cjs · 444](../tests/slo-patrol.cjs#L444)|'clearing early advances reinforcements without changing the cap'|
|2-02|[slo-patrol.cjs · 455](../tests/slo-patrol.cjs#L455)|'visit order places a single guardian in the closing wave only'|
|2-02|[slo-patrol.cjs · 468](../tests/slo-patrol.cjs#L468)|'Slo crown reacquires once after a rush, with a full warning for each attack'|
|2-02|[slo-patrol.cjs · 557](../tests/slo-patrol.cjs#L557)|'one manual guard against multiple waves counts once; two guards draw two separate ground marks'|
|2-02|[slo-patrol.cjs · 576](../tests/slo-patrol.cjs#L576)|'the escape strip follows two hit-and-run moves, not boss travel or a knockback'|
|2-02|[slo-patrol.cjs · 592](../tests/slo-patrol.cjs#L592)|'sustained ranged fire draws inward waves, a single volley or broken distance does not'|
|2-02|[slo-patrol.cjs · 607](../tests/slo-patrol.cjs#L607)|'Broker keeps Hunter tactics separate and lets the player break a streak by switching weapons'|
|2-02|[slo-patrol.cjs · 615](../tests/slo-patrol.cjs#L615)|'Broker recognises close and ranged streaks with separate fully warned, fixed footprints'|
|2-02|[slo-patrol.cjs · 644](../tests/slo-patrol.cjs#L644)|'Broker needs two separate successful manual guards and ignores shield swings'|
|2-02|[slo-patrol.cjs · 661](../tests/slo-patrol.cjs#L661)|'Idle gaps and changing distance defeat Broker reads. Navigator never builds them'|
|2-02|[slo-patrol.cjs · 673](../tests/slo-patrol.cjs#L673)|'Hunter predicts two matching sidesteps relative to the lane and locks its full tell'|
|2-02|[slo-patrol.cjs · 697](../tests/slo-patrol.cjs#L697)|'a rush-only habit is saved for the next rush, not spent on a volley'|
|2-02|[slo-patrol.cjs · 711](../tests/slo-patrol.cjs#L711)|'normal, opposite steps, a shove, expired memory and blocked exits do not trigger a read'|
|2-02|[slo-patrol.cjs · 724](../tests/slo-patrol.cjs#L724)|'Hunter pairs each range response with locked lanes and preserves the default tell'|
|2-02|[slo-patrol.cjs · 743](../tests/slo-patrol.cjs#L743)|'Hunter midbosses pair waves and ground attacks without final boss damage flags'|
|2-02|[slo-patrol.cjs · 761](../tests/slo-patrol.cjs#L761)|'A reinforced Broker ring resolves before the second full warning with no Hunter tracking'|
|2-02|[slo-patrol.cjs · 782](../tests/slo-patrol.cjs#L782)|'Hunter locks the follow-up on ring resolution before starting the last stand'|
|2-02|[slo-patrol.cjs · 800](../tests/slo-patrol.cjs#L800)|'crown reads recent distance, leaving a neutral band for mixed play'|
|2-02|[slo-patrol.cjs · 817](../tests/slo-patrol.cjs#L817)|'orbital cut leads either turn direction and locks its destination for a full tell'|
|2-02|[slo-patrol.cjs · 831](../tests/slo-patrol.cjs#L831)|'short sustained arcs trigger orbital interception, straight passes and reversals do not'|
|2-02|[battlefields.cjs · 11](../tests/battlefields.cjs#L11)|'Last-breath relief applies before movement, never twice on resume, and preserves difficulty'|
|2-02|[battlefields.cjs · 48](../tests/battlefields.cjs#L48)|'occluded guardians keep the moving edge of each attack and release it after landing'|
|2-02|[battlefields.cjs · 71](../tests/battlefields.cjs#L71)|'survey readings require recovery and the local guardian, travel through saves and only leave on victory'|
|2-02|[battlefields.cjs · 97](../tests/battlefields.cjs#L97)|'Slo patrol scans after the first reward and 12 samples, even while still roaming'|
|2-02|[battlefields.cjs · 121](../tests/battlefields.cjs#L121)|'landing sites lengthen the survey without changing the standalone reinforcement windows'|
|2-02|[battlefields.cjs · 134](../tests/battlefields.cjs#L134)|'inland terrain replaces the river, intake collision and cover only during its sortie'|
|2-02|[battlefields.cjs · 164](../tests/battlefields.cjs#L164)|'all inland sorties allow ramp exit and keep supplies accessible and entry ranks distant'|
|2-02|[battlefields.cjs · 189](../tests/battlefields.cjs#L189)|'each landing saves the same hidden and discovered stores with no duplicate reward'|
|2-02|[battlefields.cjs · 210](../tests/battlefields.cjs#L210)|'combat meshes articulate on the canvas path and leave undiscovered caches invisible'|
|2-02|[battlefields.cjs · 237](../tests/battlefields.cjs#L237)|'gas bodies gather vertically and condense into a lower droplet'|
|2-02|[battlefields.cjs · 256](../tests/battlefields.cjs#L256)|'chiefs have distinct articulated bodies and a fallen crown clears after impact'|
|2-02|[battlefields.cjs · 300](../tests/battlefields.cjs#L300)|'On later planets retry the current wave without duplicating earlier picks, scans or drops'|
|2-02|[battlefields.cjs · 330](../tests/battlefields.cjs#L330)|'Saving Vega mid-battle keeps weapon samples and accepts previous saves without them'|
|2-02|[battlefields.cjs · 343](../tests/battlefields.cjs#L343)|'an isolated brine guard rounds the terminal capstan before starting its full warning'|
|2-02|[battlefields.cjs · 371](../tests/battlefields.cjs#L371)|'convoy break shows the actual capped refill and keeps the same preview on resume'|
|2-02|[battlefields.cjs · 390](../tests/battlefields.cjs#L390)|'only heavy hits in the Hunter escort finale get extra relief, with lethal risk retained'|
|2-02|[battlefields.cjs · 413](../tests/battlefields.cjs#L413)|'the Hunter escort restores low shields once per break, preserving other tiers and tells'|
|2-02|[frontier.cjs · 18](../tests/frontier.cjs#L18)|'Planetary bosses preserve the native warning times while changing lane patterns'|
|2-02|[frontier.cjs · 32](../tests/frontier.cjs#L32)|'Catalog stays synchronized with the prototype and excludes private models and test captures'|
|2-02|[frontier.cjs · 36](../tests/frontier.cjs#L36)|x.path)));|
|2-02|[frontier.cjs · 39](../tests/frontier.cjs#L39)|'All encounter types have a stable price, only one decision and no reroll on reload'|
|2-02|[frontier.cjs · 54](../tests/frontier.cjs#L54)|'No resource overdraft, no choice after departure and no repeated wreck credit'|
|2-02|[frontier.cjs · 61](../tests/frontier.cjs#L61)|'Rescued crew assists a later flight once and the promised cost matches the actual hull change'|
|2-02|[frontier.cjs · 74](../tests/frontier.cjs#L74)|'A fourth pellet generates exactly two tracers and never recursively splits'|
|2-02|[frontier.cjs · 81](../tests/frontier.cjs#L81)|'Probe remains assigned through a reload and only returns data, plant persists across voyages'|
|2-02|[frontier.cjs · 93](../tests/frontier.cjs#L93)|'Research cannot finish by visiting the UI or duplicate a module'|
|2-02|[frontier.cjs · 102](../tests/frontier.cjs#L102)|'Auctions mature once, include both leaked and premium outcomes and never pay for an early return'|
|2-02|[frontier.cjs · 116](../tests/frontier.cjs#L116)|'Publishing across multiple voyages unlocks a separate story, retains Earth rights and never repeats'|
|2-02|[frontier.cjs · 127](../tests/frontier.cjs#L127)|'Only the selected emergency hastens. Transit is unaffected and local demand changes the quote'|
|2-03|[gas-defense.cjs · 6](../tests/gas-defense.cjs#L6)|'the suit light follows facing, fades at cover and disappears with the guide'|
|2-03|[gas-defense.cjs · 30](../tests/gas-defense.cjs#L30)|'carbon dioxide flanks the low channel and stays below a player who retreats up the bank'|
|2-03|[gas-defense.cjs · 35](../tests/gas-defense.cjs#L35)|'steam has a brief shot window, then evaporates even while still at the pipe'|
|2-03|[gas-defense.cjs · 46](../tests/gas-defense.cjs#L46)|'shooting just before condensation spends the pulse and misses the first window'|
|2-03|[gas-defense.cjs · 53](../tests/gas-defense.cjs#L53)|'a released front lingers across the low exit and disperses, with a safe uphill detour'|
|2-03|[gas-defense.cjs · 62](../tests/gas-defense.cjs#L62)|'the fixed gather point feeds the release front, even if the pilot turns away'|
|2-03|[gas-defense.cjs · 70](../tests/gas-defense.cjs#L70)|'a dash pushes the pilot along the incoming trajectory once per hit'|
|2-03|[gas-defense.cjs · 77](../tests/gas-defense.cjs#L77)|'success requires all three encounters and failed suits cannot continue firing'|
|2-03|[gas-defense.cjs · 86](../tests/gas-defense.cjs#L86)|'every wave enters outside pulse range, including when the pilot camps an entrance'|
|2-03|[gas-defense.cjs · 99](../tests/gas-defense.cjs#L99)|'first telegraph follows a visible approach to a stationary player'|
|2-03|[gas-defense.cjs · 108](../tests/gas-defense.cjs#L108)|'brine sends a detached crest along the locked route and a side step clears it'|
|2-03|[gas-defense.cjs · 119](../tests/gas-defense.cjs#L119)|'quartz plates deflect a pulse until the committed rush ends and exposes the core'|
|2-03|[gas-defense.cjs · 137](../tests/gas-defense.cjs#L137)|'one draft per cleared wave, no repeats, including after a voyage reload'|
|2-03|[gas-defense.cjs · 159](../tests/gas-defense.cjs#L159)|'field modifications affect actual cooldowns, resource pull, power and guard'|
|2-03|[gas-defense.cjs · 176](../tests/gas-defense.cjs#L176)|'bank impacts, repair and the shared suit readout use the same durability'|
|2-03|[gas-defense.cjs · 187](../tests/gas-defense.cjs#L187)|'bank impacts use shield first and only spill the remainder into the suit'|
|2-03|[gas-defense.cjs · 200](../tests/gas-defense.cjs#L200)|'bank suit gauges track exertion on foot, not the time spent preparing'|
|2-03|[gas-defense.cjs · 208](../tests/gas-defense.cjs#L208)|'a solid charge stops at contact and knockback does not drive the walk cycle'|
|2-03|[gas-defense.cjs · 223](../tests/gas-defense.cjs#L223)|'the sight shares the fired round origin and axis, stops at cover and switches off for the baton'|
|2-03|[gas-defense.cjs · 231](../tests/gas-defense.cjs#L231)|'a shot during a turn follows the visible muzzle and keeps its original bearing'|
|2-03|[gas-defense.cjs · 241](../tests/gas-defense.cjs#L241)|'stopping holds the last facing and a nearby enemy cannot steer subsequent shots'|
|2-03|[gas-defense.cjs · 249](../tests/gas-defense.cjs#L249)|'travelling pulse strikes successive ranks on different ticks and stops at armor'|
|2-03|[gas-defense.cjs · 265](../tests/gas-defense.cjs#L265)|'holding aim preserves the muzzle bearing while retreating and releases into the next turn'|
|2-03|[gas-defense.cjs · 272](../tests/gas-defense.cjs#L272)|'the equipped scatter gun sends five short diverging pellets and stops each at the first creature'|
|2-03|[gas-defense.cjs · 281](../tests/gas-defense.cjs#L281)|'a bank boulder stops a piercing round after the exposed enemy and before the sheltered one'|
|2-03|[gas-defense.cjs · 298](../tests/gas-defense.cjs#L298)|'a muzzle extending into the boulder cannot spawn a round on the far side'|
|2-03|[gas-defense.cjs · 304](../tests/gas-defense.cjs#L304)|'the intake housing stops a low shot but leaves a clear path above the lid'|
|2-03|[gas-defense.cjs · 309](../tests/gas-defense.cjs#L309)|'ordinary encounter fire stops at the same boulder as the piercing pulse'|
|2-03|[gas-defense.cjs · 318](../tests/gas-defense.cjs#L318)|'after a sweep the first rifle round leaves the muzzle along the visible facing'|
|2-03|[gas-defense.cjs · 335](../tests/gas-defense.cjs#L335)|'baton contacts follow its arc; bodies fly apart, land, then leave the renderer'|
|2-03|[gas-defense.cjs · 348](../tests/gas-defense.cjs#L348)|'core shatter counts once for each nearby small creature and leaves distant ones alive'|
|2-03|[gas-defense.cjs · 355](../tests/gas-defense.cjs#L355)|'the landing clock excludes ready time, waits for survivors and ends after the fourth wave'|
|2-03|[gas-defense.cjs · 363](../tests/gas-defense.cjs#L363)|'fallen enemies leave typed materials until the pilot walks over after the last wave'|
|2-03|[gas-defense.cjs · 374](../tests/gas-defense.cjs#L374)|'a single-species encounter yields a larger specimen and keeps it through intermission'|
|2-03|[gas-defense.cjs · 384](../tests/gas-defense.cjs#L384)|'the suit draws nearby samples into the moving pilot and credits each on arrival'|
|2-03|[gas-defense.cjs · 394](../tests/gas-defense.cjs#L394)|'a pipe blocks magnetic retrieval until the pilot comes around it'|
|2-03|[gas-defense.cjs · 402](../tests/gas-defense.cjs#L402)|'only the upgraded suit reaches a five-metre sample; its six-metre edge still leaves distant piles'|
|2-03|[gas-defense.cjs · 411](../tests/gas-defense.cjs#L411)|'station magnet adds to both the basic and ship-improved collector radius'|
|2-03|[gas-defense.cjs · 421](../tests/gas-defense.cjs#L421)|'landing HUD counts whole shots and charges one cost per volley, including misses'|
|2-03|[gas-defense.cjs · 437](../tests/gas-defense.cjs#L437)|'an odd cell cannot launch a spread, the baton still works and backup charge takes three seconds'|
|2-03|[gas-defense.cjs · 452](../tests/gas-defense.cjs#L452)|'sample recovery credits the shared pack without spending samples and cancels a pending backup'|
|2-03|[gas-defense.cjs · 461](../tests/gas-defense.cjs#L461)|'short encounters spend cells, pause during the break, and restock only at wave start'|
|2-03|[gas-defense.cjs · 470](../tests/gas-defense.cjs#L470)|'regular HUD stays independent of hit prompts, and yields to collection gauges'|
|2-03|[gas-defense.cjs · 481](../tests/gas-defense.cjs#L481)|'bank cases require a nearby pilot and grant one swap plus a capped refill, keeping both slots'|
|2-03|[gas-defense.cjs · 495](../tests/gas-defense.cjs#L495)|'a full pack keeps the recovered cells for one later refill'|
|2-03|[gas-defense.cjs · 504](../tests/gas-defense.cjs#L504)|'staying by the ramp through wave changes gives no loot, supply drops or free cells'|
|2-03|[gas-defense.cjs · 518](../tests/gas-defense.cjs#L518)|'chiefs arrive once on top of full standard packs and hold the wave open past timeout'|
|2-03|[gas-defense.cjs · 533](../tests/gas-defense.cjs#L533)|'only the final chief disturbs the ground, anchored at its entry point'|
|2-03|[gas-defense.cjs · 546](../tests/gas-defense.cjs#L546)|'the crown splits once when a precision pulse crosses half health'|
|2-03|[gas-defense.cjs · 567](../tests/gas-defense.cjs#L567)|'the final chief alternates wave fronts and rushes and adds two fronts at half health'|
|2-03|[gas-defense.cjs · 580](../tests/gas-defense.cjs#L580)|'a brine chief warns both flanks before sending a guardable pair across the original lane'|
|2-03|[gas-defense.cjs · 597](../tests/gas-defense.cjs#L597)|'crystal fissures follow the completed charge and leave four diagonal exits'|
|2-03|[gas-defense.cjs · 613](../tests/gas-defense.cjs#L613)|'a locked vent is evadable, ignores guard, and cannot hit again or outlive the owner'|
|2-03|[gas-defense.cjs · 630](../tests/gas-defense.cjs#L630)|'after a slam, only the annulus is dangerous and both rims are safe exits'|
|2-03|[gas-defense.cjs · 642](../tests/gas-defense.cjs#L642)|'the first tide adds two fully signalled side waves with two open radial exits'|
|2-03|[gas-defense.cjs · 662](../tests/gas-defense.cjs#L662)|'the last quarter respects the exposed core, re-aims once, then opens for retaliation'|
|2-03|[gas-defense.cjs · 685](../tests/gas-defense.cjs#L685)|'a pilot can break the last sequence by killing the crown in its first tell'|
|2-03|[gas-defense.cjs · 695](../tests/gas-defense.cjs#L695)|'undertow only flanks distant pilots and stops short of the exposed core'|
|2-03|[gas-defense.cjs · 716](../tests/gas-defense.cjs#L716)|'the split crown telegraphs a separate return front before its next charge'|
|2-03|[gas-defense.cjs · 727](../tests/gas-defense.cjs#L727)|'discovery needs a clear approach, then a close interaction even with a magnet'|
|2-03|[gas-defense.cjs · 738](../tests/gas-defense.cjs#L738)|'an enhanced sweep reaches the outer ring and keeps its original power during a swap'|
|2-03|[gas-defense.cjs · 746](../tests/gas-defense.cjs#L746)|'crossfire overlaps full tells from opposite sides with two separate shield impacts'|
|2-03|[gas-defense.cjs · 770](../tests/gas-defense.cjs#L770)|'only outer lanes gain pace on the late approach and both keep the full contact tell'|
|2-03|[gas-defense.cjs · 787](../tests/gas-defense.cjs#L787)|'same-side ranks wait, and a third attacker cannot stack a simultaneous warning'|
|2-03|[gas-defense.cjs · 803](../tests/gas-defense.cjs#L803)|'a perpendicular step clears both converging attacks after both tells appear'|
|2-03|[gas-defense.cjs · 812](../tests/gas-defense.cjs#L812)|'an isolated brine unit rounds the intake instead of firing across the pipe forever'|
|2-03|[gas-defense.cjs · 820](../tests/gas-defense.cjs#L820)|'the brine chief rounds the intake between casts without changing a committed warning'|
|2-03|[gas-defense.cjs · 834](../tests/gas-defense.cjs#L834)|'crowd separation cannot push a planted attacker out of its own warning'|
|2-03|[gas-defense.cjs · 847](../tests/gas-defense.cjs#L847)|'the player can notice a contact tell for half a second then leave on foot'|
|2-03|[gas-defense.cjs · 861](../tests/gas-defense.cjs#L861)|'contact immunity is short, guard and distance still avoid damage and large attacks retain protection'|
|2-03|[gas-defense.cjs · 877](../tests/gas-defense.cjs#L877)|'G blocks both contact and incoming fronts, without consuming the suit shield or starting hit immunity'|
|2-03|[gas-defense.cjs · 888](../tests/gas-defense.cjs#L888)|'ordinary and chief rushes ignore G but still drain the passive shield first'|
|2-03|[gas-defense.cjs · 899](../tests/gas-defense.cjs#L899)|'crown rush continues through the pilot to the end of its marked lane, hitting only once'|
|2-03|[gas-defense.cjs · 914](../tests/gas-defense.cjs#L914)|'rupture does not cancel a committed lane, then the crown warns once before hitting the disk'|
|2-03|[gas-defense.cjs · 933](../tests/gas-defense.cjs#L933)|'contact warning tracks time, momentum and stamina independently of guard'|
|2-03|[gas-defense.cjs · 947](../tests/gas-defense.cjs#L947)|'guardable fronts and unguardable charges both change colour on arrival, never for a safe bystander'|
|2-03|[gas-defense.cjs · 963](../tests/gas-defense.cjs#L963)|'projected monster warnings use yellow then red without changing guard dashes'|
|2-03|[gas-defense.cjs · 984](../tests/gas-defense.cjs#L984)|'the slam circle is stationary and a sprint can clear it during the warning'|
|2-03|[gas-defense.cjs · 999](../tests/gas-defense.cjs#L999)|'a final rush injures only through shield overflow and ordinary surges still only dent the suit'|
|2-03|[gas-defense.cjs · 1014](../tests/gas-defense.cjs#L1014)|'escape guide routes across a charge and clears the slam radius, skipping blocked terrain'|
|2-03|[gas-defense.cjs · 1034](../tests/gas-defense.cjs#L1034)|'only the enhanced pulse jumps sideways, limited to two neighbours per shot'|
|2-03|[gas-defense.cjs · 1043](../tests/gas-defense.cjs#L1043)|'the coil creates a travelling rear shockwave and does not double-hit a direct target'|
|2-03|[gas-defense.cjs · 1052](../tests/gas-defense.cjs#L1052)|'a coil can swing while its radial discharge is still recharging'|
|2-03|[gas-defense.cjs · 1061](../tests/gas-defense.cjs#L1061)|'the echo case launches a delayed second fan that keeps its heading through a swap'|
|2-03|[gas-defense.cjs · 1074](../tests/gas-defense.cjs#L1074)|'boss armour limits direct loadout damage until the core opens, without changing ordinary targets'|
|2-03|[gas-defense.cjs · 1087](../tests/gas-defense.cjs#L1087)|'the audio cue follows the same windup as the lane and separates shield hits from suit wear'|
|2-03|[gas-defense.cjs · 1100](../tests/gas-defense.cjs#L1100)|'arsenal starts with both new slots and R keeps melee equipped through consecutive attacks'|
|2-03|[gas-defense.cjs · 1115](../tests/gas-defense.cjs#L1115)|'hammer waits for the downswing then strikes an area in front, never spending a cell'|
|2-03|[gas-defense.cjs · 1125](../tests/gas-defense.cjs#L1125)|'nova detonates once at contact and does not also chain from the impact'|
|2-03|[gas-defense.cjs · 1134](../tests/gas-defense.cjs#L1134)|'prism fires a single paid fan and its cold ground expires after slowing incoming movement'|
|2-03|[gas-defense.cjs · 1144](../tests/gas-defense.cjs#L1144)|'the two search caches survive chiefs and remain available after the last wave'|
|2-03|[gas-defense.cjs · 1154](../tests/gas-defense.cjs#L1154)|'a basic baton cannot sweep through the intake or double damage on the open crown'|
|2-03|[gas-defense.cjs · 1164](../tests/gas-defense.cjs#L1164)|'a nova impact cannot blast through the intake and a hammer cannot land on the far side'|
|2-03|[gas-defense.cjs · 1178](../tests/gas-defense.cjs#L1178)|'new equipment renders deterministic trails without changing the simulation or leaving a canvas transform'|
|2-03|[gas-defense.cjs · 1216](../tests/gas-defense.cjs#L1216)|'effects retain their original style after changing equipment during flight'|
|2-03|[gas-defense.cjs · 1234](../tests/gas-defense.cjs#L1234)|'the range runs all ten actual bank attacks once with no supply, wave or hostile side effects'|
|2-03|[gas-defense.cjs · 1250](../tests/gas-defense.cjs#L1250)|'the range distinguishes a double strike from two separate targets, and keeps layouts independent'|
|2-03|[gas-defense.cjs · 1262](../tests/gas-defense.cjs#L1262)|'a trial interrupted during the echo cannot leave a partial result or attack the next set'|
|2-03|[gas-defense.cjs · 1270](../tests/gas-defense.cjs#L1270)|'moving targets register prism slow, restore on reselection and keep repeated volleys separate'|
|2-03|[slo-response.cjs · 6](../tests/slo-response.cjs#L6)|'one defensive decision per windup, with no early input'|
|2-03|[slo-response.cjs · 16](../tests/slo-response.cjs#L16)|'a missed tell is never rerolled, and does not block a new tell'|
|2-03|[slo-response.cjs · 27](../tests/slo-response.cjs#L27)|'guard can overlap an escape and the same seed repeats the same delays'|
|2-03|[slo-response.cjs · 44](../tests/slo-response.cjs#L44)|'the patrol pilot can guard before the first cooldown and logs skipped dodges'|
|2-04|[slo-soundtrack.cjs · 26](../tests/slo-soundtrack.cjs#L26)|'repeated hits rotate takes, and armour, material, break and a heavy strike select different sounds'|
|2-04|[slo-soundtrack.cjs · 40](../tests/slo-soundtrack.cjs#L40)|'a boss changes the track once, pause stops it and resume preserves its position'|
|2-04|[slo-soundtrack.cjs · 52](../tests/slo-soundtrack.cjs#L52)|'recordings rotate three takes and keep attack, mechanism and fracture separate'|
|2-04|[slo-soundtrack.cjs · 74](../tests/slo-soundtrack.cjs#L74)|'all 16 personal weapons have contact audio, with fallback on missing media'|
|2-04|[slo-soundtrack.cjs · 88](../tests/slo-soundtrack.cjs#L88)|'the pass leads the contact, empty swings play no impact, feedback uses short dry takes'|
|2-04|[slo-soundtrack.cjs · 109](../tests/slo-soundtrack.cjs#L109)|'25 combo moves have separate wind and impact performances, with distinct mechanisms for all 8 ranged weapons'|
|2-04|[slo-soundtrack.cjs · 143](../tests/slo-soundtrack.cjs#L143)|'the battle mixer routes all move stages without adding a generic impact to blades'|
|2-04|[slo-soundtrack.cjs · 173](../tests/slo-soundtrack.cjs#L173)|'spin and charge audio follow the actual state and release when it ends'|
|2-04|[slo-soundtrack.cjs · 188](../tests/slo-soundtrack.cjs#L188)|'shared hammer and blades use different contact sounds from a bullet or their own swing'|
|2-04|[slo-soundtrack.cjs · 202](../tests/slo-soundtrack.cjs#L202)|'gunfire leads the hit while a blade or hammer emphasizes contact'|
|2-04|[voyage-loadout.cjs · 6](../tests/voyage-loadout.cjs#L6)|'inspection covers the physical pixels of the 16:9 viewport up to the 4K limit'|
|2-04|[voyage-loadout.cjs · 15](../tests/voyage-loadout.cjs#L15)|'selection sources are independent transparent originals and native 4K maps'|
|2-04|[voyage-loadout.cjs · 30](../tests/voyage-loadout.cjs#L30)|'inspection smooths curved edges, leaves hard panels intact and preserves UV and wear'|
|2-04|[voyage-loadout.cjs · 43](../tests/voyage-loadout.cjs#L43)|'preflight changes stay local until confirmation and reject duplicate specializations'|
|2-04|[voyage-loadout.cjs · 54](../tests/voyage-loadout.cjs#L54)|'signed hull, major and secondary survive save, restore and ground equipment setup'|
|3-01|[cloth.cjs · 10](../tests/cloth.cjs#L10)|'the cuff stays pinned, the free panel coasts past a stop, rebounds and settles'|
|3-01|[cloth.cjs · 23](../tests/cloth.cjs#L23)|'a moving boot collar pushes the lower garment out of its collision volume'|
|3-01|[cloth.cjs · 35](../tests/cloth.cjs#L35)|'stage changes, time discontinuities and teleporting do not carry over momentum'|
|3-01|[cloth.cjs · 44](../tests/cloth.cjs#L44)|'duplicate seam vertices deform identically and hardware outside the grid stays rigid'|
|3-01|[crew-stride.cjs · 22](../tests/crew-stride.cjs#L22)|'stationary turns transfer weight one boot at a time across the yaw seam'|
|3-01|[crew-stride.cjs · 44](../tests/crew-stride.cjs#L44)|'locked aim keeps both boots and hips forward through lateral and reverse travel'|
|3-01|[crew-stride.cjs · 63](../tests/crew-stride.cjs#L63)|'left and right CMU traversals drive both the swinging foot and the torso, independently of aim'|
|3-01|[crew-stride.cjs · 92](../tests/crew-stride.cjs#L92)|'side steps anchor a boot on the rendered slope through a reversal and restart'|
|3-01|[crew-stride.cjs · 121](../tests/crew-stride.cjs#L121)|'restarting the strafe during braking keeps the planted foot fixed at low speed'|
|3-01|[crew-stride.cjs · 138](../tests/crew-stride.cjs#L138)|'combat updates the legs from the final gun bearing on the same simulation tick'|
|3-01|[crew-stride.cjs · 155](../tests/crew-stride.cjs#L155)|'all eight sprint cycles keep the stance boot planted through changes of heading'|
|3-01|[crew-stride.cjs · 181](../tests/crew-stride.cjs#L181)|'lift the trailing boot, settle onto both feet, then resume without a stale anchor'|
|3-01|[crew-stride.cjs · 196](../tests/crew-stride.cjs#L196)|'a blocked pilot does not run in place from input alone'|
|3-01|[crew-stride.cjs · 208](../tests/crew-stride.cjs#L208)|'each stance loads its own shoulder before the elbows and hands settle'|
|3-01|[crew-stride.cjs · 235](../tests/crew-stride.cjs#L235)|'the same baton has a wide pass and a high diagonal, and pulse recovery differs'|
|3-01|[crew-stride.cjs · 251](../tests/crew-stride.cjs#L251)|'running flexes the two elbows independently without separating the hands'|
|3-01|[crew-stride.cjs · 270](../tests/crew-stride.cjs#L270)|'sprint carry keeps all ranged props at the collar and both gloves locked across body types'|
|3-01|[crew-stride.cjs · 292](../tests/crew-stride.cjs#L292)|'sprinting with each melee prop clears the ground and the off arm follows the stride'|
|3-01|[crew-stride.cjs · 312](../tests/crew-stride.cjs#L312)|'all crew melee cycles keep both arms continuous at rest and on the run'|
|3-01|[crew-stride.cjs · 345](../tests/crew-stride.cjs#L345)|'loaded strides transfer contact from the shoulders to the hammer with a body-specific delay'|
|3-01|[crew-stride.cjs · 376](../tests/crew-stride.cjs#L376)|'the same runner absorbs heavier equipment with less reach and a longer recovery'|
|3-01|[crew-stride.cjs · 410](../tests/crew-stride.cjs#L410)|'baton contact follows enemy size without flattening each pilot’s arc'|
|3-01|[crew-stride.cjs · 446](../tests/crew-stride.cjs#L446)|'each carried sprint drives both elbows on one loop and releases on aim or swap'|
|3-01|[crew-stride.cjs · 473](../tests/crew-stride.cjs#L473)|'each ranged loadout uses a distinct capture pair and returns to its resting pose'|
|3-01|[crew-stride.cjs · 509](../tests/crew-stride.cjs#L509)|'sampling shoulders twice does not advance the springs, and the pose settles after a stop'|
|3-01|[crew-stride.cjs · 523](../tests/crew-stride.cjs#L523)|'all eight pilots keep the signed suit and gait outside combat, including collection tools'|
|3-01|[crew-suit.cjs · 21](../tests/crew-suit.cjs#L21)|'all eight EVA silhouettes differ independently of tint and equipment'|
|3-01|[crew-suit.cjs · 36](../tests/crew-suit.cjs#L36)|'crew stride, body action and moving meshes use the active pilot, independent of minor'|
|3-01|[crew-suit.cjs · 51](../tests/crew-suit.cjs#L51)|'crew pattern coordinates stay with the cut under flexion'|
|3-01|[crew-suit.cjs · 66](../tests/crew-suit.cjs#L66)|'Lumi wears two tapered trains pinned to one hip, both trailing during a sprint'|
|3-01|[crew-suit.cjs · 92](../tests/crew-suit.cjs#L92)|'each crew member wears both imported gloves and switches to an open hand for gestures'|
|3-01|[crew-suit.cjs · 107](../tests/crew-suit.cjs#L107)|'mantles clear the posed sleeve mesh and respond independently to a shoulder lift'|
|3-01|[crew-suit.cjs · 144](../tests/crew-suit.cjs#L144)|'Blender field pieces follow the moving pelvis, both knees and boot sockets'|
|3-01|[crew-suit.cjs · 195](../tests/crew-suit.cjs#L195)|'field cloth pins follow the waist, hems carry momentum and stop on a paused clock'|
|3-01|[crew-suit.cjs · 218](../tests/crew-suit.cjs#L218)|'Vega sleeve lining follows the same folds, with a pinned arm and a trailing hem'|
|3-01|[crew-suit.cjs · 238](../tests/crew-suit.cjs#L238)|'ribbon particles respect the floor and a moving leg capsule'|
|3-01|[eva.cjs · 24](../tests/eva.cjs#L24)|'Blender suit fits all five stages with finite positions, normals and contact shading'|
|3-01|[eva.cjs · 44](../tests/eva.cjs#L44)|'in-game EVA cloth moves the jacket, both sleeves and both legs while gear stays attached'|
|3-01|[eva.cjs · 70](../tests/eva.cjs#L70)|'missing suit file retains the procedural suit, with the same hand sockets'|
|3-01|[eva.cjs · 84](../tests/eva.cjs#L84)|'EVA weave and finish use 2K maps with bind-space UVs and bevel masks'|
|3-01|[eva.cjs · 100](../tests/eva.cjs#L100)|'posed EVA hands curl inwards, soles are planted, and cloth folds follow joint flexion'|
|3-01|[field-crew.cjs · 15](../tests/field-crew.cjs#L15)|'without a target, each major already traces a different hammer path and emits its own pulse groups'|
|3-01|[field-crew.cjs · 54](../tests/field-crew.cjs#L54)|'each hammer produces distinct world-space geometry, with fixed orientation and no simulation writes'|
|3-01|[field-crew.cjs · 87](../tests/field-crew.cjs#L87)|'Sion covers nearby flanks, keeps a narrow tip and can follow through into a pulse'|
|3-01|[field-crew.cjs · 101](../tests/field-crew.cjs#L101)|'saving between the three pulses preserves the volley and spends only one cell'|
|3-01|[field-crew.cjs · 114](../tests/field-crew.cjs#L114)|'default melee recovery and five-shot cost reflect both major and secondary traits'|
|3-01|[field-crew.cjs · 131](../tests/field-crew.cjs#L131)|'baton records the three parts of a mixed crowd independently and keeps the pass stable'|
|3-01|[field-crew.cjs · 152](../tests/field-crew.cjs#L152)|'a secondary cannot replace main proficiency or speed up the contact clock'|
|3-01|[field-crew.cjs · 175](../tests/field-crew.cjs#L175)|'Sion escapes rear pressure along the open flank and fires back through the departure point'|
|3-01|[field-crew.cjs · 199](../tests/field-crew.cjs#L199)|'Sion triple shot tracks the live heading and position between pulses'|
|3-01|[field-crew.cjs · 209](../tests/field-crew.cjs#L209)|'Vega only earns shield from the second and third distinct repelled targets'|
|3-01|[field-crew.cjs · 218](../tests/field-crew.cjs#L218)|'Vega repels each attacker once, interrupts a regular charge and leaves the chief alone'|
|3-01|[field-crew.cjs · 237](../tests/field-crew.cjs#L237)|'the other four majors get both skills and their own ultimate, resetting cleanly between waves'|
|3-01|[field-crew.cjs · 255](../tests/field-crew.cjs#L255)|'Sion locks three independent free lines and hits after the warning'|
|3-01|[field-crew.cjs · 266](../tests/field-crew.cjs#L266)|'Mora redirects four ships to a beacon, then recalls them without adding another squad'|
|3-01|[field-crew.cjs · 276](../tests/field-crew.cjs#L276)|'Isol reads the pinned material, changes phase once, and expires without charging recursively'|
|3-01|[field-crew.cjs · 291](../tests/field-crew.cjs#L291)|'both basic inputs trigger one major imprint per attack without a cast or extra ammunition'|
|3-01|[field-crew.cjs · 313](../tests/field-crew.cjs#L313)|'a delayed basic resolves at the impact point, ignores bosses and never replays itself'|
|3-01|[field-crew.cjs · 325](../tests/field-crew.cjs#L325)|'Nari caps a six-target ring and connects a survivor after the hammer clears the front line'|
|3-01|[field-crew.cjs · 337](../tests/field-crew.cjs#L337)|'Nari transfers the host once and the circuit pulses at most once per second'|
|3-01|[field-crew.cjs · 355](../tests/field-crew.cjs#L355)|'binary collapse lifts small targets then launches them once, including automatic placement'|
|3-01|[field-crew.cjs · 373](../tests/field-crew.cjs#L373)|'a charged citadel moves outward in its original direction and hits each row once'|
|3-01|[field-crew.cjs · 389](../tests/field-crew.cjs#L389)|'Teo must turn into a flank and a miss never spends a barrier use'|
|3-01|[field-crew.cjs · 401](../tests/field-crew.cjs#L401)|'Raon pins on contact, then launches each body when the front reaches its leg'|
|3-01|[field-crew.cjs · 420](../tests/field-crew.cjs#L420)|'Raon overlapping tracks hit once, and a timed out single dash still detonates'|
|3-01|[field-crew.cjs · 434](../tests/field-crew.cjs#L434)|'all eight deploy empty, retain partial charge across waves and cannot farm power while idle or casting'|
|3-01|[field-crew.cjs · 454](../tests/field-crew.cjs#L454)|'the four combat specialisations earn power in combat and keep cooldowns separate'|
|3-01|[field-crew.cjs · 472](../tests/field-crew.cjs#L472)|'three drafts keep a weapon link and both class choices across a save'|
|3-01|[field-crew.cjs · 489](../tests/field-crew.cjs#L489)|'the final draft modifies each active skill, not its passive trait'|
|3-01|[field-crew.cjs · 514](../tests/field-crew.cjs#L514)|'hammer air swings and single contacts keep aftershock ready'|
|3-01|[field-crew.cjs · 521](../tests/field-crew.cjs#L521)|'a hammer aftershock stays at impact, hits once and respects cooldown'|
|3-01|[field-crew.cjs · 533](../tests/field-crew.cjs#L533)|'a baton must contact two bodies to branch to two more'|
|3-01|[field-crew.cjs · 541](../tests/field-crew.cjs#L541)|'a primed well survives manual detonation and consumes its one bonus'|
|3-01|[field-crew.cjs · 552](../tests/field-crew.cjs#L552)|'Vega can begin the swing in the window and connect after it closes'|
|3-01|[field-crew.cjs · 558](../tests/field-crew.cjs#L558)|'Teo spends charge only when a floor actually lands, without cancelling the hit'|
|3-01|[field-crew.cjs · 567](../tests/field-crew.cjs#L567)|'Navigator Teo cannot turn a weak floor hit into shield or negative damage'|
|3-01|[field-crew.cjs · 580](../tests/field-crew.cjs#L580)|'Broker and Hunter Teo keep shield strikes but reserve full recovery for manual blocks'|
|3-01|[field-crew.cjs · 604](../tests/field-crew.cjs#L604)|'Hunter shield extension neither double-credits a guard nor renews its full counter refund'|
|3-01|[field-crew.cjs · 623](../tests/field-crew.cjs#L623)|'front guard respects attack direction and only a timely charged riposte cracks the ground'|
|3-01|[field-crew.cjs · 642](../tests/field-crew.cjs#L642)|'hammer windows require the correct location, timing and specialisation'|
|3-01|[field-crew.cjs · 655](../tests/field-crew.cjs#L655)|'Lumi replays the original moving suit and hammer phase one second later even after swapping'|
|3-01|[field-crew.cjs · 671](../tests/field-crew.cjs#L671)|'anchored hammer animation hits the recorded spot on the delayed contact frame'|
|3-01|[field-crew.cjs · 683](../tests/field-crew.cjs#L683)|'an anchored hammer echo stays put and a rewind stops when terrain blocks the path'|
|3-01|[field-crew.cjs · 696](../tests/field-crew.cjs#L696)|'eight fixed specialties each allow seven distinct secondaries, locked after deploy'|
|3-01|[field-crew.cjs · 709](../tests/field-crew.cjs#L709)|id+' signature hits the bank pack and survives a mid-cast reload'|
|3-01|[field-crew.cjs · 723](../tests/field-crew.cjs#L723)|'field evolution follows the pilot, expires on retry, and cannot replace a learned discipline'|
|3-01|[field-crew.cjs · 731](../tests/field-crew.cjs#L731)|'a blocked path limits the rush, an empty cell blocks the volley and a guard pays once'|
|3-01|[field-crew.cjs · 739](../tests/field-crew.cjs#L739)|'secondary traits act independently and do not grant a second signature'|
|3-01|[field-crew.cjs · 759](../tests/field-crew.cjs#L759)|'each firearm can finish its recipe at the second draft without losing the class choices'|
|3-01|[field-crew.cjs · 774](../tests/field-crew.cjs#L774)|'one paid trigger charges once, regardless of fan size or delayed shots'|
|3-01|[field-crew.cjs · 792](../tests/field-crew.cjs#L792)|'dry fire, weapon swaps and a save preserve separate charges and the delayed rail'|
|3-01|[field-crew.cjs · 808](../tests/field-crew.cjs#L808)|'ice and nova detonate on their own clock even after switching weapons'|
|3-01|[field-crew.cjs · 821](../tests/field-crew.cjs#L821)|'only the primary gunner gets a faster pulse cycle and separate weapons keep their charge'|
|3-01|[field-crew.cjs · 835](../tests/field-crew.cjs#L835)|'heavy pulse only chains to the fourth, distant target on an evolved trigger'|
|3-01|[field-crew.cjs · 855](../tests/field-crew.cjs#L855)|'all 48 pilot and firearm pairs use one signature per evolved trigger'|
|3-01|[field-crew.cjs · 875](../tests/field-crew.cjs#L875)|'skill link requires both parts and a paid shot within the six second window'|
|3-01|[field-crew.cjs · 887](../tests/field-crew.cjs#L887)|'a weapon swap cannot borrow a link and the saved time anchor keeps its own firing lane'|
|3-01|[field-crew.cjs · 905](../tests/field-crew.cjs#L905)|'a linked beam only hurts a boss during recovery and resolves once per pass'|
|3-01|[field-crew.cjs · 920](../tests/field-crew.cjs#L920)|'the life circuit cannot collect shield repeatedly from one surviving target'|
|3-01|[field-crew.cjs · 931](../tests/field-crew.cjs#L931)|'Mora needs a live drone for a hammer dive, and routine intercepts wait for the boss core'|
|3-01|[field-crew.cjs · 943](../tests/field-crew.cjs#L943)|'Nari can drain three distinct targets but heals once per evolved trigger'|
|3-01|[field-crew.cjs · 954](../tests/field-crew.cjs#L954)|'Lumi fires earlier, clips a crossing target during the trail and cannot double-hit after a save'|
|3-01|[field-crew.cjs · 972](../tests/field-crew.cjs#L972)|'Mora must turn to intercept a rear attacker with her escort'|
|3-01|[field-crew.cjs · 980](../tests/field-crew.cjs#L980)|'Nari receives shield every two seconds only when a circuit has a second host'|
|3-01|[field-crew.cjs · 992](../tests/field-crew.cjs#L992)|'Only Nari needs two seconds free from hits to restart skill recovery'|
|3-01|[field-crew.cjs · 1006](../tests/field-crew.cjs#L1006)|'Mora only covers the blind side of a basic attack inside a hammer impact'|
|3-01|[field-crew.cjs · 1016](../tests/field-crew.cjs#L1016)|'Slo repel catches a single surge, leaving floor and charge attacks intact'|
|3-01|[field-crew.cjs · 1031](../tests/field-crew.cjs#L1031)|'Hunter Vega trades only crowd recovery, retaining the full surge parry'|
|3-01|[field-crew.cjs · 1052](../tests/field-crew.cjs#L1052)|'Slo phase equipment only taxes the remaining shield on contact'|
|3-01|[field-crew.cjs · 1068](../tests/field-crew.cjs#L1068)|'Hunter Mora counts live support systems, not drone count or recalls'|
|3-01|[field-crew.cjs · 1084](../tests/field-crew.cjs#L1084)|'Mora shares shield power by tier on every surface and never in practice'|
|3-01|[field-crew.cjs · 1103](../tests/field-crew.cjs#L1103)|'Mora only shares shield after a real hit and loses no extra suit durability or impulse'|
|3-01|[field-crew.cjs · 1128](../tests/field-crew.cjs#L1128)|'Broker Mora shares only emergency sample charge with live support across every planet'|
|3-01|[field-crew.cjs · 1175](../tests/field-crew.cjs#L1175)|'overlapping drones only pause the Broker emergency meter and never apply a negative charge'|
|3-01|[field-crew.cjs · 1187](../tests/field-crew.cjs#L1187)|'sample charge is preserved outside Broker, with a robotics minor, and when support expires'|
|3-01|[field-crew.cjs · 1198](../tests/field-crew.cjs#L1198)|'Mora pays for a live escort after Hunter finale mitigation, never on guard or from the suit'|
|3-01|[field-crew.cjs · 1214](../tests/field-crew.cjs#L1214)|'Slo Raon exposes only the first hit of a committed drive, and never a backward step'|
|3-01|[field-crew.cjs · 1241](../tests/field-crew.cjs#L1241)|'Hunter Raon pays once for chaining distinct drives, and can wait out the warning'|
|3-01|[field-crew.cjs · 1282](../tests/field-crew.cjs#L1282)|'Slo Nari needs movement and a link, then sheds one wave without absorbing a floor attack'|
|3-01|[field-crew.cjs · 1298](../tests/field-crew.cjs#L1298)|'spore escape sheds guardian overload once and respects the shield transfer delay'|
|3-01|[field-crew.cjs · 1315](../tests/field-crew.cjs#L1315)|'Hunter spore reserve survives a lethal hit, requires a threat and only clears small bodies once'|
|3-01|[field-crew.cjs · 1333](../tests/field-crew.cjs#L1333)|'Max rail step extends to Broker and clears overload only after Sion repositions'|
|3-01|[field-crew.cjs · 1357](../tests/field-crew.cjs#L1357)|'Hunter rail step requires a clear flank after firing and respects expiry and cooldown'|
|3-01|[field-crew.cjs · 1378](../tests/field-crew.cjs#L1378)|'Lumi discharges the guardian chain only on a safe jump in Broker and Hunter'|
|3-01|[field-crew.cjs · 1392](../tests/field-crew.cjs#L1392)|'Slo Lumi moves only on a charged, directed escape with a clear route out of a locked warning'|
|3-01|[field-crew.cjs · 1415](../tests/field-crew.cjs#L1415)|'Lumi can cross a charge line on later planets but cannot jump into another warning'|
|3-01|[field-crew.cjs · 1435](../tests/field-crew.cjs#L1435)|'Slo life link doubles its base transfer after 1.4 seconds free from hits'|
|3-01|[field-crew.cjs · 1444](../tests/field-crew.cjs#L1444)|'Hunter drive cost follows commits across planets without breaking an empty shield'|
|3-01|[field-crew.cjs · 1466](../tests/field-crew.cjs#L1466)|'Vega stores one heavy impact after repelling two distinct targets on the return escort'|
|3-01|[sprint.cjs · 12](../tests/sprint.cjs#L12)|'sprint accelerates into a repeating faster gait with airborne steps'|
|3-01|[sprint.cjs · 26](../tests/sprint.cjs#L26)|'the mirrored step does not repeat the launch pitch at each foot strike'|
|3-01|[sprint.cjs · 38](../tests/sprint.cjs#L38)|'braking stays forward and settles over both feet from either lead leg'|
|3-01|[sprint.cjs · 56](../tests/sprint.cjs#L56)|'one locked heel arrests the sprint before the chest finishes pitching forward'|
|3-01|[sprint.cjs · 78](../tests/sprint.cjs#L78)|'mirrored 90 degree cuts follow the recorded bend and resume sprinting'|
|3-01|[sprint.cjs · 96](../tests/sprint.cjs#L96)|'field input drives the captured pose without overriding collisions or combat'|
|3-01|[sprint.cjs · 109](../tests/sprint.cjs#L109)|'field braking plants both feet and releases the pose even if input resumes early'|
|3-01|[sprint.cjs · 124](../tests/sprint.cjs#L124)|'river bank cuts follow real velocity without an initial turn the wrong way'|
|3-01|[sprint.cjs · 152](../tests/sprint.cjs#L152)|'loaded hand follows the sprint instead of the legacy clock and the outside boot plants'|
|3-01|[sprint.cjs · 179](../tests/sprint.cjs#L179)|'two-handed field carries keep both gloves attached through sprint, cut and stop'|
|3-01|[stride.cjs · 13](../tests/stride.cjs#L13)|'walk and run advance along a planted sole, then lift and transfer support'|
|3-01|[stride.cjs · 34](../tests/stride.cjs#L34)|'captured cycles keep the two sides distinct and join at heel strike'|
|3-01|[stride.cjs · 56](../tests/stride.cjs#L56)|'walking into a jog preserves a continuous phase at different refresh rates'|
|3-01|[stride.cjs · 72](../tests/stride.cjs#L72)|'a running turn bends the path, braking brings both boots to rest'|
|3-01|[stride.cjs · 90](../tests/stride.cjs#L90)|'the jacket retains momentum after braking, stays above the belt, and then settles'|
|3-01|[suit-room.cjs · 11](../tests/suit-room.cjs#L11)|'suit selection survives a reload, rejects unknown stages and tolerates blocked storage'|
|3-01|[suit-room.cjs · 22](../tests/suit-room.cjs#L22)|'all five suit meshes follow both walk and field poses without changing the grip'|
|3-01|[suit-room.cjs · 45](../tests/suit-room.cjs#L45)|'fitting pose plants both boots and preserves helmet height under the sensor vanes'|
|3-02|[field-arms.cjs · 11](../tests/field-arms.cjs#L11)|'Raon pistols keep both grips fixed while only the firing slide recoils'|
|3-02|[field-arms.cjs · 43](../tests/field-arms.cjs#L43)|'All sixteen weapons render their Blender assemblies through the live weapon mount'|
|3-02|[field-arms.cjs · 58](../tests/field-arms.cjs#L58)|'Glove interpolation preserves fingers, with isolated trigger travel'|
|3-02|[field-arms.cjs · 81](../tests/field-arms.cjs#L81)|'Raon trigger curls independently of the supporting fingers and wrist guard'|
|3-02|[field-arms.cjs · 101](../tests/field-arms.cjs#L101)|'Melee contact slows the pose locally then rejoins the clock before a second cut'|
|3-02|[field-arms.cjs · 113](../tests/field-arms.cjs#L113)|'Gravity chain hangs below the handle at rest, extends on impact and cannot stretch'|
|3-02|[field-arms.cjs · 124](../tests/field-arms.cjs#L124)|'Pincers close before retraction, vine and ram return to idle'|
|3-02|[personal-arms.cjs · 21](../tests/personal-arms.cjs#L21)|'Broker watches a charged rail release, not its needles or the returning hit'|
|3-02|[personal-arms.cjs · 34](../tests/personal-arms.cjs#L34)|'All 16 weapons add a separate attack at +2 and extend the pattern at +3'|
|3-02|[personal-arms.cjs · 51](../tests/personal-arms.cjs#L51)|'Vega +3 delays the crush, respects cover and cannot re-hit a boss with converging branches'|
|3-02|[personal-arms.cjs · 82](../tests/personal-arms.cjs#L82)|'Slo plating deflects tightly spaced follow-ups but never a hit during core recovery'|
|3-02|[personal-arms.cjs · 96](../tests/personal-arms.cjs#L96)|'Vega and Sion only recharge once for a landed +3 strike, never on a miss'|
|3-02|[personal-arms.cjs · 108](../tests/personal-arms.cjs#L108)|'Station tuning affects all 16 personal attacks, separately from field crate bonuses'|
|3-02|[personal-arms.cjs · 121](../tests/personal-arms.cjs#L121)|'Locked crew cannot become the active or secondary specialization in the equipment bay'|
|3-02|[personal-arms.cjs · 130](../tests/personal-arms.cjs#L130)|'Mora twin shots are filtered only by closed Hunter cores and closed Broker final cores'|
|3-02|[personal-arms.cjs · 149](../tests/personal-arms.cjs#L149)|'Sion turns with the rail before the escape shot, even with movement and attack held'|
|3-02|[personal-arms.cjs · 175](../tests/personal-arms.cjs#L175)|id+' · front/rear targets, turning, held aim and directed finishers'|
|3-02|[personal-arms.cjs · 230](../tests/personal-arms.cjs#L230)|'Vega winding the chain in front does not grant a rear hit on release'|
|3-02|[personal-arms.cjs · 242](../tests/personal-arms.cjs#L242)|'Raon keeps each dash aligned with its strike during opposing directional input'|
|3-02|[personal-arms.cjs · 256](../tests/personal-arms.cjs#L256)|'Sion and Teo get a direct core bonus with a cooldown, never on passive chains'|
|3-02|[personal-arms.cjs · 273](../tests/personal-arms.cjs#L273)|'Lumi anchors aim, checks position again on the beat and does not follow the pilot'|
|3-02|[personal-arms.cjs · 301](../tests/personal-arms.cjs#L301)|'Lethal enhanced slash stops nearby survivors without splash damage or propagation'|
|3-02|[personal-arms.cjs · 331](../tests/personal-arms.cjs#L331)|'Lumi lane stops at cover, retains its clock after save and needs real weapon contact'|
|3-02|[personal-arms.cjs · 358](../tests/personal-arms.cjs#L358)|'Lumi interrupts a surge locally, pauses its owner and gives the next cast its full tell'|
|3-02|[personal-arms.cjs · 372](../tests/personal-arms.cjs#L372)|'Lumi cannot stop a committed boss attack, a released hazard, or an ordinary beat'|
|3-02|[personal-arms.cjs · 386](../tests/personal-arms.cjs#L386)|'a lethal time cut holds only the falling mesh, then drops its resource once'|
|3-02|[personal-arms.cjs · 396](../tests/personal-arms.cjs#L396)|'Hunter pod and rail mobility tokens come from real hits and releases'|
|3-02|[personal-arms.cjs · 410](../tests/personal-arms.cjs#L410)|'a Nari pod rewards distinct hosts once and respects recovery after damage'|
|3-02|[personal-arms.cjs · 420](../tests/personal-arms.cjs#L420)|'Nari siphons one per hit up to the upgraded cap and never overfills'|
|3-02|[personal-arms.cjs · 429](../tests/personal-arms.cjs#L429)|'Lumi clock matches its slow zone and leaves a stronger slow intact'|
|3-02|[personal-arms.cjs · 442](../tests/personal-arms.cjs#L442)|'all eight majors have unique pairs'|
|3-02|[personal-arms.cjs · 447](../tests/personal-arms.cjs#L447)|id+' '+arms.specs[id][slot]+' damages the intended target, respects cover and spends only ranged ammo'|
|3-02|[personal-arms.cjs · 485](../tests/personal-arms.cjs#L485)|id+' • palm sockets track the handle and both wrists stay connected throughout the stroke'|
|3-02|[personal-arms.cjs · 509](../tests/personal-arms.cjs#L509)|id+' '+arms.specs[id][slot]+' keeps a planted boot and reachable grips during strafing attacks'|
|3-02|[personal-arms.cjs · 545](../tests/personal-arms.cjs#L545)|'Raon fires from extension, absorbs recoil and returns without changing arm length'|
|3-02|[personal-arms.cjs · 570](../tests/personal-arms.cjs#L570)|'Raon keeps the high waist and leg proportions with either personal weapon'|
|3-02|[personal-arms.cjs · 584](../tests/personal-arms.cjs#L584)|'Raon dual sabres keep their own edge, close the loop and clear the floor'|
|3-02|[personal-arms.cjs · 614](../tests/personal-arms.cjs#L614)|'personal melee guards keep their lead foot, stance and grip after recovery'|
|3-02|[personal-arms.cjs · 634](../tests/personal-arms.cjs#L634)|'flail stays continuous on release and clears the ground on recovery'|
|3-02|[personal-arms.cjs · 650](../tests/personal-arms.cjs#L650)|'all flail stages keep the head above ground without stretching links'|
|3-02|[personal-arms.cjs · 663](../tests/personal-arms.cjs#L663)|'personal weapons load the supporting leg and settle independently of the shared kit IDs'|
|3-02|[personal-arms.cjs · 701](../tests/personal-arms.cjs#L701)|'Vega and Lumi carry momentum through a sprint stop without stretching grips or chain'|
|3-02|[personal-arms.cjs · 723](../tests/personal-arms.cjs#L723)|'melee contact follows a planted step and the same pose clock as the blade'|
|3-02|[personal-arms.cjs · 755](../tests/personal-arms.cjs#L755)|'only a fresh melee tap in the last 120 ms queues one strike and changing slots cancels it'|
|3-02|[personal-arms.cjs · 771](../tests/personal-arms.cjs#L771)|id+' carries melee through a stop, strikes on a support leg, then replants both boots'|
|3-02|[personal-arms.cjs · 814](../tests/personal-arms.cjs#L814)|id+' performs one chain on taps or hold, with continuous grip and support'|
|3-02|[personal-arms.cjs · 857](../tests/personal-arms.cjs#L857)|'sprint breaks a queued attack and directional input can steer the follow-up'|
|3-02|[personal-arms.cjs · 869](../tests/personal-arms.cjs#L869)|'braking during a live combo plants the support leg before the next cut'|
|3-02|[personal-arms.cjs · 922](../tests/personal-arms.cjs#L922)|'a piercing blade hits front to back with a single attacker pause'|
|3-02|[personal-arms.cjs · 928](../tests/personal-arms.cjs#L928)|'pending contact respects new cover and a miss never triggers impact stop'|
|3-02|[personal-arms.cjs · 938](../tests/personal-arms.cjs#L938)|'only empty ground slams play the terrain cue and never cause hit stop'|
|3-02|[personal-arms.cjs · 953](../tests/personal-arms.cjs#L953)|'both Raon pistols reach shoulder height before alternating fire'|
|3-02|[personal-arms.cjs · 960](../tests/personal-arms.cjs#L960)|'charged rail braces down and forward before release'|
|3-02|[personal-arms.cjs · 967](../tests/personal-arms.cjs#L967)|'continuous sprayer resists pressure without a rifle kick on every tick'|
|3-02|[personal-arms.cjs · 980](../tests/personal-arms.cjs#L980)|'ranged impact motion starts at a damaged target and never follows a miss'|
|3-02|[personal-arms.cjs · 1002](../tests/personal-arms.cjs#L1002)|'weapon link both ways · '+id|
|3-02|[personal-arms.cjs · 1022](../tests/personal-arms.cjs#L1022)|'weapon link needs damage within the window and never overfills cells'|
|3-02|[personal-arms.cjs · 1042](../tests/personal-arms.cjs#L1042)|'weapon link stops at cover and only cuts once per volley'|
|3-02|[personal-arms.cjs · 1061](../tests/personal-arms.cjs#L1061)|'weapon link ignores a lingering spore after a melee hit'|
|3-02|[personal-arms.cjs · 1085](../tests/personal-arms.cjs#L1085)|'tactical link interrupts the actual windup, not an already released wave'|
|3-02|[personal-arms.cjs · 1094](../tests/personal-arms.cjs#L1094)|'tactical link breaks a quartz plate only during a valid opening'|
|3-02|[personal-arms.cjs · 1102](../tests/personal-arms.cjs#L1102)|'tactical link requires more pressure on a crown and protects committed attacks'|
|3-02|[personal-arms.cjs · 1114](../tests/personal-arms.cjs#L1114)|'Teo can still guard after a shield swing and pushes out both flanks only once'|
|3-02|[personal-arms.cjs · 1131](../tests/personal-arms.cjs#L1131)|'tactical link manual parry opens one counter, passive and early guard do not'|
|3-02|[personal-arms.cjs · 1145](../tests/personal-arms.cjs#L1145)|'tactical link a defeated front enemy can knock down a second rank once'|
|3-02|[personal-arms.cjs · 1161](../tests/personal-arms.cjs#L1161)|'tactical link all 16 techniques have distinct names and physical effects'|
|3-02|[personal-arms.cjs · 1202](../tests/personal-arms.cjs#L1202)|'tactical link stops shield knockback at rock cover and deals one impact'|
|3-02|[personal-arms.cjs · 1215](../tests/personal-arms.cjs#L1215)|'Q finisher · '+id+' · manual, charged by link, independent, ends and locks'|
|3-02|[personal-arms.cjs · 1243](../tests/personal-arms.cjs#L1243)|'Q finisher · '+id+' · feet travel with the drive, including recovery'|
|3-02|[personal-arms.cjs · 1260](../tests/personal-arms.cjs#L1260)|'Q auras use eight moving geometries with identical ink and grip, only during readiness'|
|3-02|[personal-arms.cjs · 1291](../tests/personal-arms.cjs#L1291)|'crowd visibility follows the camera, including a thrown enemy crossing the suit'|
|3-02|[personal-arms.cjs · 1306](../tests/personal-arms.cjs#L1306)|'link direction and all eight casts have distinct motion even with a single ink'|
|3-02|[personal-arms.cjs · 1336](../tests/personal-arms.cjs#L1336)|'Q aura follows actual availability while exclusive actions run and through timeout'|
|3-02|[personal-arms.cjs · 1357](../tests/personal-arms.cjs#L1357)|'Q finisher · expiry, obstruction, miss, upgrade, and no ultimate stacking'|
|3-02|[personal-arms.cjs · 1376](../tests/personal-arms.cjs#L1376)|'Slo Raon keeps the fourth slash and narrows only the basic opening strokes'|
|3-02|[personal-arms.cjs · 1384](../tests/personal-arms.cjs#L1384)|'Lumi earns one pulse and a jump charge on real echo hits in all away defenses'|
|3-02|[personal-arms.cjs · 1394](../tests/personal-arms.cjs#L1394)|'Lumi recovers once for a pair of delayed hits and cannot bank excess shield'|
|3-02|[personal-arms.cjs · 1411](../tests/personal-arms.cjs#L1411)|'regroup renders only live personal effects, even after the weapon update stops'|
|3-02|[personal-arms.cjs · 1433](../tests/personal-arms.cjs#L1433)|'sealed Slo sites only convert newly collected samples after a clean escape'|
|3-02|[personal-arms.cjs · 1466](../tests/personal-arms.cjs#L1466)|'Navigator consecutive impacts drain the shield and never overcharge suit wear'|
|3-02|[link-guide.cjs · 6](../tests/link-guide.cjs#L6)|'surface chain prompts respect the real input windows, lockouts and finisher state'|
|3-02|[link-guide.cjs · 40](../tests/link-guide.cjs#L40)|'contextual clips and prompts follow the actual pilot, opener and main weapon in every language'|
|3-02|[link-guide.cjs · 67](../tests/link-guide.cjs#L67)|'Both orders name the correct automatic move and share a finisher for every pilot'|
|3-02|[link-guide.cjs · 105](../tests/link-guide.cjs#L105)|'Each step loops its own action until explicit navigation. Back restarts its lesson and resume releases all media'|
|3-02|[link-guide.cjs · 134](../tests/link-guide.cjs#L134)|'Late media loads can only play the selected step, even during rapid navigation and closing'|
|3-02|[link-guide.cjs · 148](../tests/link-guide.cjs#L148)|'Video cues stay on their lesson across a loop and an input change'|
|3-02|[link-guide.cjs · 175](../tests/link-guide.cjs#L175)|'Link ribbon recommends the opposite weapon, respects main slot, uses actual pad mapping and gates Q'|
|3-02|[link-guide.cjs · 195](../tests/link-guide.cjs#L195)|'Every personal weapon lesson ships with four clips'|
|4-01|[field-survey.cjs · 13](../tests/field-survey.cjs#L13)|'the drill intersects exposed mineral faces before the core from every approach'|
|4-01|[field-survey.cjs · 25](../tests/field-survey.cjs#L25)|'wearable displays refresh on visible level changes and reader installation'|
|4-01|[field-survey.cjs · 39](../tests/field-survey.cjs#L39)|'field equipment renders finite geometry in both surface cameras'|
|4-01|[field-survey.cjs · 55](../tests/field-survey.cjs#L55)|'thermal and pressure protection are independent; an unprotected suit loses health'|
|4-01|[field-survey.cjs · 63](../tests/field-survey.cjs#L63)|'liquid and gaseous nitrogen travel in distinct containers and supply different analysis steps'|
|4-01|[field-survey.cjs · 88](../tests/field-survey.cjs#L88)|'the upgraded collector matches a learned composition and records the new source only on intake'|
|4-01|[field-survey.cjs · 103](../tests/field-survey.cjs#L103)|'ambient gas fills slower than vent gas and cannot contaminate an occupied tank'|
|4-01|[field-survey.cjs · 110](../tests/field-survey.cjs#L110)|'gas collection frames the working side without turning the player or first-person view'|
|4-01|[field-survey.cjs · 121](../tests/field-survey.cjs#L121)|'Slo vent approach keeps the camera on the market side of the drying nets'|
|4-01|[field-survey.cjs · 131](../tests/field-survey.cjs#L131)|'sampling uses the same two articulated hands and outlet in both cameras'|
|4-01|[field-survey.cjs · 164](../tests/field-survey.cjs#L164)|'one press locks a sample source until stopped, full, blocked or out of reach'|
|4-01|[field-survey.cjs · 191](../tests/field-survey.cjs#L191)|'auto mining keeps partial damage on cancel and stops at the first depleted vein'|
|4-01|[field-survey.cjs · 210](../tests/field-survey.cjs#L210)|'one collector swaps intakes, retains partial fills, and stops at capacity or out of reach'|
|4-01|[field-survey.cjs · 227](../tests/field-survey.cjs#L227)|'field suit tracks exertion, shield overflow, pressure loss and ship servicing'|
|4-01|[field-survey.cjs · 254](../tests/field-survey.cjs#L254)|'baton transfers weight from back foot to lead foot, hips uncurl before shoulders'|
|4-01|[field-survey.cjs · 263](../tests/field-survey.cjs#L263)|'carried and swinging baton keep the cuff and middle knuckle along the forearm'|
|4-01|[field-survey.cjs · 280](../tests/field-survey.cjs#L280)|'the shouldered stock compresses and the barrel rises before the torso finishes absorbing recoil'|
|4-01|[field-survey.cjs · 291](../tests/field-survey.cjs#L291)|'clicking an exposed vein with the starting baton drills it and awards ore once'|
|4-01|[field-survey.cjs · 301](../tests/field-survey.cjs#L301)|'drill tip stays on the cut as the player shifts and the last cut fractures the vein'|
|4-01|[field-survey.cjs · 326](../tests/field-survey.cjs#L326)|'the Blender drive is stationary around a coasting cutter and both glove mounts stay rigid'|
|4-01|[field-survey.cjs · 354](../tests/field-survey.cjs#L354)|'the drill trigger leads the support grip and a bite loads the wrist before the elbow'|
|4-01|[field-survey.cjs · 365](../tests/field-survey.cjs#L365)|'both skinned drill gloves flex around their grips without deforming the drive'|
|4-01|[field-survey.cjs · 388](../tests/field-survey.cjs#L388)|'a held drill keeps its rotation through cuts and restarts after release'|
|4-01|[field-survey.cjs · 402](../tests/field-survey.cjs#L402)|'a vein label can be picked separately from the rock and distance feedback survives a failed attempt'|
|4-01|[field-survey.cjs · 410](../tests/field-survey.cjs#L410)|'field tools work from the airlock in '+(first?'first':'third')+' person'|
|4-01|[field-survey.cjs · 425](../tests/field-survey.cjs#L425)|'coil installation spends ore once and a salvaged launcher consumes its own charge cost'|
|4-01|[field-survey.cjs · 449](../tests/field-survey.cjs#L449)|'scatter reaches the cluster but leaves the side and distant targets intact'|
|4-01|[field-survey.cjs · 458](../tests/field-survey.cjs#L458)|'scatter banks toward pod '+side+', corrects through level, then falls and stays tipped'|
|4-01|[field-survey.cjs · 487](../tests/field-survey.cjs#L487)|'the scatter carriage recoils before the shoulder and settles before the next shot'|
|4-01|[field-survey.cjs · 495](../tests/field-survey.cjs#L495)|'scatter loads the stock before the torso, then raises the fore-end from below the aim line'|
|4-01|[field-survey.cjs · 511](../tests/field-survey.cjs#L511)|'the support elbow takes the load before the muzzle lifts, with the glove on the handle'|
|4-01|[field-survey.cjs · 531](../tests/field-survey.cjs#L531)|'replacement suit and scatter meshes follow the field rig in both cameras and share the shot origin'|
|4-01|[field-survey.cjs · 569](../tests/field-survey.cjs#L569)|'equipment packs select each active variant in both cameras and share action sockets'|
|4-01|[field-survey.cjs · 609](../tests/field-survey.cjs#L609)|'an imported rotating drill bit extends to the surveyed ore contact'|
|4-01|[field-survey.cjs · 627](../tests/field-survey.cjs#L627)|'the distant drone is beyond standard range and within precision range'|
|4-01|[field-survey.cjs · 635](../tests/field-survey.cjs#L635)|'the phase needle disables a patrolling drone quietly and deals less damage after alert'|
|4-01|[field-survey.cjs · 643](../tests/field-survey.cjs#L643)|'a launched volley survives changing tools and resolves contact only once'|
|4-01|[field-survey.cjs · 650](../tests/field-survey.cjs#L650)|'the surveyor can cross the old walking perimeter and come back'|
|4-01|[field-survey.cjs · 659](../tests/field-survey.cjs#L659)|'a landed baton briefly holds the weapon pose while the drone reacts; a miss swings through'|
|4-01|[field-survey.cjs · 677](../tests/field-survey.cjs#L677)|'focused pulse displaces and interrupts a surviving drone at '+fps+' fps'|
|4-01|[field-survey.cjs · 688](../tests/field-survey.cjs#L688)|'baton resolves one forward contact during the stroke at ' + fps + ' fps'|
|4-01|[field-survey.cjs · 708](../tests/field-survey.cjs#L708)|'bank swings preserve the wrist line, grip anchors and arm lengths from guard through recovery'|
|4-01|[field-survey.cjs · 730](../tests/field-survey.cjs#L730)|'the return cut reverses shoulder rotation and the hammer loads both arms above the head'|
|4-01|[field-survey.cjs · 739](../tests/field-survey.cjs#L739)|'practice foot pivots, glove roll and elbow clearance remain continuous through the return'|
|4-01|[field-survey.cjs · 760](../tests/field-survey.cjs#L760)|'the guard breathes without sliding, and contact settles back to the missed pose'|
|4-01|[field-survey.cjs · 774](../tests/field-survey.cjs#L774)|'all four captured takes blend out at guard and change the torso between contacts'|
|4-01|[field-survey.cjs · 793](../tests/field-survey.cjs#L793)|'the fitted suit blends bind vertices across the waist, elbow and knee'|
|4-01|[field-survey.cjs · 810](../tests/field-survey.cjs#L810)|'each dedicated track has a distinct guard, returns to guard and keeps its original clock'|
|4-01|[field-survey.cjs · 828](../tests/field-survey.cjs#L828)|'market disembarkation and a reload preserve boss damage until ship service'|
|4-02|[settlement.cjs · 14](../tests/settlement.cjs#L14)|'the recovered filter serves the west shelter without interrupting the existing tap'|
|4-02|[settlement.cjs · 41](../tests/settlement.cjs#L41)|'two empty pails can fill concurrently only after the west intake opens'|
|4-02|[settlement.cjs · 55](../tests/settlement.cjs#L55)|'the visible rock between the pump and the shelter is included below the cover cutoff'|
|4-02|[settlement.cjs · 60](../tests/settlement.cjs#L60)|'both carriers finish deliveries without crossing rocks, posts, buildings or each other'|
|4-02|[settlement.cjs · 81](../tests/settlement.cjs#L81)|'actual swinging buckets fit inside the pedestrian collision radius, including the pour'|
|4-02|[settlement.cjs · 105](../tests/settlement.cjs#L105)|'a player walking into the delivery route is given room without blocking the delivery'|
|4-02|[settlement.cjs · 125](../tests/settlement.cjs#L125)|'oncoming loaded carriers take separate lanes and finish their original deliveries'|
|4-02|[settlement.cjs · 149](../tests/settlement.cjs#L149)|'a blocked single-file aisle is retried after the pilot leaves'|
|4-02|[settlement.cjs · 160](../tests/settlement.cjs#L160)|'the pilot cannot sprint through residents and can always step back'|
|4-02|[settlement.cjs · 185](../tests/settlement.cjs#L185)|'same carrier and location lead to different decisions as personal or shared needs change'|
|4-02|[settlement.cjs · 207](../tests/settlement.cjs#L207)|'a chance meeting produces alternating lines, then both residents finish their own work'|
|4-02|[settlement.cjs · 244](../tests/settlement.cjs#L244)|'urgent water demand interrupts a conversation without directing either actor'|
|4-02|[settlement.cjs · 257](../tests/settlement.cjs#L257)|'a pail stays on the doorstep through off-duty activities until its owner lifts it'|
|4-02|[settlement.cjs · 301](../tests/settlement.cjs#L301)|'separate doorstep reservations keep both water runs operating over multiple cycles'|
|4-02|[village-motion.cjs · 9](../tests/village-motion.cjs#L9)|'the six Slo residents keep their own head silhouettes on repeat visits'|
|4-02|[village-motion.cjs · 24](../tests/village-motion.cjs#L24)|'the two traders look down at their shared parcel and look up before parting'|
|4-02|[village-motion.cjs · 36](../tests/village-motion.cjs#L36)|'Heru holds the pail by its bail even during the greeting'|
|4-02|[village-motion.cjs · 48](../tests/village-motion.cjs#L48)|'leg proportions, shoulder breadth and arm builds distinguish the actors below the neck'|
|4-02|[village-motion.cjs · 75](../tests/village-motion.cjs#L75)|'both buyers wrists stay with the parcel while the seller lets go'|
|4-02|[village-motion.cjs · 88](../tests/village-motion.cjs#L88)|'the full pail stays steadier and takes more steps over the same lane'|
|4-02|[village-motion.cjs · 105](../tests/village-motion.cjs#L105)|'each walking resident keeps a supporting shoe still on the sloping bank between steps'|
|4-03|[merchant.cjs · 32](../tests/merchant.cjs#L32)|'Earth sale requires a local buyer and explicit confirmation, survives reload, never repeats'|
|4-03|[merchant.cjs · 63](../tests/merchant.cjs#L63)|'Trading liquid nitrogen locally discloses the lost signal without a signed commission'|
|4-03|[merchant.cjs · 75](../tests/merchant.cjs#L75)|'A failed sale preserves the sample and emergency without a dispatch or credit, then retries once'|
|4-03|[merchant.cjs · 90](../tests/merchant.cjs#L90)|'Expedition clocks follow play only. Correct gas and coolant buyers restart separate facilities across a reload'|
|4-03|[merchant.cjs · 113](../tests/merchant.cjs#L113)|'Exclusive local sale cannot dispatch Tal. An offline observatory still buys gas without urgency pay'|
|4-03|[merchant.cjs · 129](../tests/merchant.cjs#L129)|'A pre-network voyage with a tanker in transit keeps the old remaining time'|
|4-03|[merchant.cjs · 136](../tests/merchant.cjs#L136)|'A signed sample job flags the local offer, keeps the bonus out of ship cash and warns at the wrong port'|
|4-03|[merchant.cjs · 158](../tests/merchant.cjs#L158)|'A previous sale is a comparison only. A new deal enters the voyage ledger at the signed price.'|
|4-03|[merchant.cjs · 174](../tests/merchant.cjs#L174)|'the station quotes the actual Slo price and accepting creates no samples or payment'|
|4-03|[merchant.cjs · 190](../tests/merchant.cjs#L190)|'C can sell an analysis to Ruan only after recovering two different natural materials'|
|4-03|[merchant.cjs · 214](../tests/merchant.cjs#L214)|'flight specialties need evidence, use local demand, and sell once at a counter'|
|4-03|[merchant.cjs · 244](../tests/merchant.cjs#L244)|'Slo special intel adds actual revenue without advancing the two required receipts'|
|4-03|[merchant.cjs · 263](../tests/merchant.cjs#L263)|'Slo cycle isolates its ledger and requires both receipts, equipment and the Neve departure'|
|4-03|[merchant.cjs · 301](../tests/merchant.cjs#L301)|'the two on-site scans survive a reload and travel to the counter as one record'|
|4-03|[merchant.cjs · 321](../tests/merchant.cjs#L321)|'a location assay is carried to the counter and remains a reference after sale and reload'|
|4-03|[merchant.cjs · 343](../tests/merchant.cjs#L343)|'a radio tip leads to different local bids; delivery ends the premium without repricing the sale'|
|4-03|[merchant.cjs · 368](../tests/merchant.cjs#L368)|'each reply is spoken in turn and leaving during a quote preserves the information'|
|4-03|[merchant.cjs · 391](../tests/merchant.cjs#L391)|record+' requires a visit, a proposal and a single confirmed sale'|
|4-03|[merchant.cjs · 395](../tests/merchant.cjs#L395)|b.textContent)));|
|4-03|[merchant.cjs · 407](../tests/merchant.cjs#L407)|'Ruan follows the evidence, reassesses the pilot and holds the bid through the decision'|
|4-03|[merchant.cjs · 421](../tests/merchant.cjs#L421)|'the Slo river run earns its own water-source sale and preserves the existing ledger'|
|4-03|[merchant.cjs · 437](../tests/merchant.cjs#L437)|'Slo pilot sells personal observations on foot, commissions once and keeps the new receiver after reload'|
|4-03|[merchant.cjs · 452](../tests/merchant.cjs#L452)|'inner salvage drifts continuously across the entrance while the dual receiver needs a transverse pass'|
|4-03|[merchant.cjs · 471](../tests/merchant.cjs#L471)|'an older ledger starts with the popgun and a local laser purchase survives reload exactly once'|
|4-03|[merchant.cjs · 483](../tests/merchant.cjs#L483)|'the default voyage takes only secured wave readings to the counter and keeps one sale on reload'|
|4-03|[merchant.cjs · 495](../tests/merchant.cjs#L495)|'voyage pays once for the full convoy survey, in person, after four defenses'|
|4-03|[merchant.cjs · 532](../tests/merchant.cjs#L532)|'the same last 90 seconds either restore Slo or permanently close this market'|
|4-03|[merchant.cjs · 567](../tests/merchant.cjs#L567)|'a local intake halves depletion after sale and only in Slo'|
|4-03|[merchant.cjs · 579](../tests/merchant.cjs#L579)|'old receipts remain valid, a foreign sale does not dispatch a Slo tanker'|
|4-03|[merchant.cjs · 584](../tests/merchant.cjs#L584)|'critical water delivery can buy time, then a last-second route sale saves Slo'|
|4-03|[merchant.cjs · 603](../tests/merchant.cjs#L603)|'loss only retires Slo objectives, not combat or the next port'|
|4-03|[merchant.cjs · 619](../tests/merchant.cjs#L619)|'Slo evacuation opens a separate route to resettlement, two on-site findings and one in-person sale'|
|4-03|[merchant.cjs · 686](../tests/merchant.cjs#L686)|'healthy Slo still uses the original counter on return'|
|4-03|[merchant.cjs · 693](../tests/merchant.cjs#L693)|'settlers yield to a nearby pilot and make independent deliveries without sharing the tap'|
|4-04|[crawler.cjs · 6](../tests/crawler.cjs#L6)|'Slo workshop upgrade, physical loading, return and single delivery'|
|4-04|[crawler.cjs · 15](../tests/crawler.cjs#L15)|'under identical input the rear follows the front axle over the shelf and freight increases stopping distance'|
|4-04|[crawler.cjs · 34](../tests/crawler.cjs#L34)|'laden drivetrain picks up more slowly and the hydraulic joint ramps in'|
|4-04|[trike.cjs · 4](../tests/trike.cjs#L4)|'driving straight over the riverbank rock loads the left front suspension independently'|
|4-04|[trike.cjs · 16](../tests/trike.cjs#L16)|'steering changes heading and reversing changes wheel rotation'|
|4-04|[trike.cjs · 25](../tests/trike.cjs#L25)|'seated rider bends and recovers with both hands on the grips and fixed arm lengths'|
|4-04|[scout-probes.cjs · 8](../tests/scout-probes.cjs#L8)|'camera feeds follow the active patrol target and start at each hull lens'|
|4-04|[probe-surface.cjs · 27](../tests/probe-surface.cjs#L27)|'all remote probes hold station and fly onward from each surveyed site with bounded motion'|
|5-01|[station-account.cjs · 19](../tests/station-account.cjs#L19)|'Faction gains settle once, reward the exclusive buyer, cap at three and carry over on a new launch'|
|5-01|[station-account.cjs · 36](../tests/station-account.cjs#L36)|'Station orders persist through aborted sales, lock on launch and pay once at the right port'|
|5-01|[station-account.cjs · 67](../tests/station-account.cjs#L67)|'Independent voyages merge original observations without duplicate payment or extra research credit'|
|5-01|[station-account.cjs · 91](../tests/station-account.cjs#L91)|'Archive three receipts in one voyage, keep clues past history eviction and require explicit comparison'|
|5-01|[station-account.cjs · 111](../tests/station-account.cjs#L111)|'Prepay exactly one queued tier, reject stale confirmations and refund both resources once'|
|5-01|[station-account.cjs · 127](../tests/station-account.cjs#L127)|'Sales let a queued tier consume surplus once, including partial and exact finishes'|
|5-01|[station-account.cjs · 151](../tests/station-account.cjs#L151)|'A paid reservation survives short flights and cannot alter an already launched roster'|
|5-01|[station-account.cjs · 162](../tests/station-account.cjs#L162)|'Reject reservation if either cost is missing and ignore queues absent at launch'|
|5-01|[station-account.cjs · 173](../tests/station-account.cjs#L173)|'Paired research settles six tiers across three funded departures without spending twice'|
|5-01|[station-account.cjs · 192](../tests/station-account.cjs#L192)|'Only a sale on the completing trip carries excess into one subsequent study'|
|5-01|[station-account.cjs · 211](../tests/station-account.cjs#L211)|'Fund one project. Count only launched voyage time and carry partial work across settlements'|
|5-01|[station-account.cjs · 236](../tests/station-account.cjs#L236)|'All branches, all weapon caps and per-pilot launch snapshots'|
|5-01|[station-account.cjs · 263](../tests/station-account.cjs#L263)|'Preserve legacy hull investments, saved crew and earned data without issuing another deposit'|
|5-01|[station-account.cjs · 278](../tests/station-account.cjs#L278)|'Only completed voyages bank unspent proceeds once, excluding the operating allowance'|
|5-01|[station-account.cjs · 288](../tests/station-account.cjs#L288)|'Historical quotes follow the most recent matching intel, not another hull or unsold lead'|
|5-01|[station-account.cjs · 298](../tests/station-account.cjs#L298)|'Amplifier stacks with route bonuses against ships and leaves mining unchanged'|
|5-01|[station-account.cjs · 309](../tests/station-account.cjs#L309)|'Older receipts migrate only once and later new voyages keep independent serials'|
|5-01|[station-account.cjs · 320](../tests/station-account.cjs#L320)|'Stale quotes, invalid purchases, insufficient funds and failed writes never grant an upgrade'|
|5-01|[station-account.cjs · 331](../tests/station-account.cjs#L331)|'All eleven ship profiles support three capped ranks. Crew equipment alone crosses hulls.'|
|5-01|[station-account.cjs · 360](../tests/station-account.cjs#L360)|'Refits are locked at launch and compose with temporary route modules without stacking on reload'|
|5-01|[station-deck.cjs · 10](../tests/station-deck.cjs#L10)|'The comm console is in reach from the spawn lane, but neither spawn nor the console permits boarding'|
|5-01|[station-deck.cjs · 22](../tests/station-deck.cjs#L22)|'The pilot cannot cut through freight or enter the dock from the side'|
|5-01|[station-deck.cjs · 30](../tests/station-deck.cjs#L30)|'A clearance opens the ramp but reaching the lock still requires explicit boarding input'|
|5-01|[station-deck.cjs · 51](../tests/station-deck.cjs#L51)|'Left stick and D-pad move, shoulder runs and the lower face button interacts'|
|5-01|[station-deck.cjs · 57](../tests/station-deck.cjs#L57)|'Each cargo route starts at the supply lift, delivers under load and returns empty'|
|5-01|[station-deck.cjs · 79](../tests/station-deck.cjs#L79)|'Workbenches block passage but the radio, main cargo lane and ramp remain connected'|
|5-01|[station-deck.cjs · 90](../tests/station-deck.cjs#L90)|'The two visiting ships never replace or duplicate the active hull'|
|5-01|[station-departure.cjs · 17](../tests/station-departure.cjs#L17)|'Only an initial departure requires Ruan. Returning pilots can reach the lock without accepting another job'|
|5-01|[station-departure.cjs · 37](../tests/station-departure.cjs#L37)|'A station briefing follows missing plates and an active commission without revealing Earth prematurely'|
|5-01|[station-departure.cjs · 49](../tests/station-departure.cjs#L49)|'Equipment, licence buyer and existing visit each change the departure message in all four languages'|
|5-01|[station-return.cjs · 30](../tests/station-return.cjs#L30)|'Arrival locks input through mooring, connects the ramp and walks the pilot onto the deck before settlement'|
|5-01|[station-return.cjs · 41](../tests/station-return.cjs#L41)|'Skipping and reduced motion still release control and settle once'|
|5-02|[contracts.cjs · 10](../tests/contracts.cjs#L10)|'one level per voyage and one risk contract per destination, including after reload'|
|5-02|[contracts.cjs · 25](../tests/contracts.cjs#L25)|'Slo applies only the signed risk modifiers on top of patrol stats, never flight tells'|
|5-02|[contracts.cjs · 40](../tests/contracts.cjs#L40)|'completion unlocks one rank at most; the simulator never advances it'|
|5-02|[contracts.cjs · 53](../tests/contracts.cjs#L53)|'market premium follows discovery leg even after returning to the first port'|
|5-02|[contracts.cjs · 63](../tests/contracts.cjs#L63)|'Slo patrol keeps its roles and count at every difficulty, with real hull scaling'|
|5-02|[contracts.cjs · 72](../tests/contracts.cjs#L72)|'flight risk scales between milestones without changing enemy counts, warnings or ground rules'|
|5-02|[contracts.cjs · 101](../tests/contracts.cjs#L101)|'the flight preview includes the selected modifiers exactly once'|
|5-02|[contracts.cjs · 111](../tests/contracts.cjs#L111)|'discharge disables sample shield gains, not the base recovery on the next planet'|
|5-02|[expedition.cjs · 11](../tests/expedition.cjs#L11)|'A save keeps the chart, choices and boss, even before landing'|
|5-02|[expedition.cjs · 21](../tests/expedition.cjs#L21)|'Selling at Slo and launching a second flight never ends the voyage'|
|5-02|[expedition.cjs · 41](../tests/expedition.cjs#L41)|'The last defense opens free navigation while original practice keeps its own rules'|
|5-02|[expedition-arcs.cjs · 25](../tests/expedition-arcs.cjs#L25)|'Contract progress follows actual exits, not combat wins, retries, or repeated map visits'|
|5-02|[expedition-arcs.cjs · 60](../tests/expedition-arcs.cjs#L60)|'A missed rescue stays failed until the next route. The Earth approach has no side objectives'|
|5-02|[expedition-arcs.cjs · 78](../tests/expedition-arcs.cjs#L78)|'Six devices stack once and their paired upgrades affect flight and field stats'|
|5-02|[expedition-arcs.cjs · 91](../tests/expedition-arcs.cjs#L91)|'Three different local effects, interruptible readings, one weather transaction and retained data'|
|5-02|[expedition-arcs.cjs · 122](../tests/expedition-arcs.cjs#L122)|'Old saves can open the tracker. Public observation network charges only once inside each band'|
|5-02|[expedition-arcs.cjs · 131](../tests/expedition-arcs.cjs#L131)|'Emergency repairs spend only salvaged metal at a cleared exit and reset on departure'|
|5-02|[voyage.cjs · 7](../tests/voyage.cjs#L7)|'voyage requires both local discoveries and suitable equipment before changing ports'|
|5-02|[voyage.cjs · 32](../tests/voyage.cjs#L32)|'a local sale at the lower price does not strand the pilot in Tal'|
|5-02|[voyage.cjs · 39](../tests/voyage.cjs#L39)|'ship workshop spends recovered samples only on a usable repair or the next defense'|
|5-02|[voyage.cjs · 55](../tests/voyage.cjs#L55)|'emergency recycling respects the shield ceiling and equipped load'|
|5-02|[voyage.cjs · 63](../tests/voyage.cjs#L63)|'Neve frost and Tal eruptions affect only nearby regular groups'|
|5-02|[voyage.cjs · 73](../tests/voyage.cjs#L73)|'combat save reattaches live actors, shared effects and callbacks without circular scene references'|
|5-02|[voyage.cjs · 89](../tests/voyage.cjs#L89)|'patrol saves retain the difficulty and resume the same sealed site and draft'|
|5-02|[voyage.cjs · 101](../tests/voyage.cjs#L101)|'Navigator recovery on Neve and Tal has a lower cap, never lowering an existing shield'|
|5-03|[deep-space.cjs · 12](../tests/deep-space.cjs#L12)|'Three records need alignment. Module costs are atomic and limited to a single unlocked hull'|
|5-03|[deep-space.cjs · 32](../tests/deep-space.cjs#L32)|'Insufficient research cannot spend cash or unlock an alternative route'|
|5-03|[deep-space.cjs · 38](../tests/deep-space.cjs#L38)|'Slo landing is preserved. Solar passage has a new battle graph and cannot recursively jump'|
|5-03|[deep-space.cjs · 58](../tests/deep-space.cjs#L58)|'A complete sample and manual analysis precede a periodic opening. Backward, closed and stationary passes fail'|
|5-03|[deep-space.cjs · 86](../tests/deep-space.cjs#L86)|'Legacy saved interferometers go directly to the aperture after analysis'|
|5-03|[deep-space.cjs · 92](../tests/deep-space.cjs#L92)|'All hulls can fly the interferometer path using their actual steering and acceleration'|
|5-03|[deep-space.cjs · 116](../tests/deep-space.cjs#L116)|'Normal forward thrust enters the direct fix without an opening timer'|
|5-03|[deep-space.cjs · 125](../tests/deep-space.cjs#L125)|'Earth coordinates require a matched chart, pay once on return and leave the original usable'|
|5-03|[deep-space.cjs · 142](../tests/deep-space.cjs#L142)|'First approach is registered once for each method and has no automatic sale'|
|6-01|[departure-audio.cjs · 22](../tests/departure-audio.cjs#L22)|'Arken life support winds down on blackout, skip and loss of audio focus'|
|6-01|[departure-audio.cjs · 42](../tests/departure-audio.cjs#L42)|'hangar changes hull voices and passes the same bar into difficulty and launch'|
|6-01|[departure-audio.cjs · 66](../tests/departure-audio.cjs#L66)|'hangar navigation sounds are distinct from the chart and rapid focus events coalesce'|
|6-01|[departure-audio.cjs · 76](../tests/departure-audio.cjs#L76)|'navigation stems share a clock, build with risk and release on combat'|
|6-01|[departure-audio.cjs · 90](../tests/departure-audio.cjs#L90)|'unlock, lock and launch use separate takes, independently of music level'|
|6-01|[departure-audio.cjs · 101](../tests/departure-audio.cjs#L101)|'hiding or muting pauses both loops, suppresses cues and preserves beat'|
|6-01|[departure-audio.cjs · 111](../tests/departure-audio.cjs#L111)|'entry, shore, market and launch share a score but fade the drive independently'|
|6-01|[departure-audio.cjs · 143](../tests/departure-audio.cjs#L143)|'a received message lowers music relative to the user setting and restores on close'|
|6-01|[departure-audio.cjs · 156](../tests/departure-audio.cjs#L156)|'the epilogue does not unmute a silent score'|
|6-01|[voyage-guide.cjs · 27](../tests/voyage-guide.cjs#L27)|'One ledger across voyages: observations, comparison, development, sale, then a visit'|
|6-01|[voyage-guide.cjs · 77](../tests/voyage-guide.cjs#L77)|'Only the correct destination can award a clue. Lost opportunities do not block a later voyage'|
|6-01|[voyage-guide.cjs · 94](../tests/voyage-guide.cjs#L94)|'Log is read-only, localized and does not disclose Earth before comparison'|
|6-02|[expedition-storage.cjs · 33](../tests/expedition-storage.cjs#L33)|'A stale receipt cannot overwrite the empty slot or the next launch on pagehide'|
|6-02|[expedition-storage.cjs · 47](../tests/expedition-storage.cjs#L47)|'Only the latest snapshot can advance the same voyage, including after a failed write'|
|6-02|[expedition-storage.cjs · 62](../tests/expedition-storage.cjs#L62)|'Starting the next voyage never removes a newer snapshot written during settlement'|
|6-02|[expedition-storage.cjs · 74](../tests/expedition-storage.cjs#L74)|'An exclusive Earth sale in two different receipts pays only once and preserves unrelated trades'|
|6-02|[expedition-storage.cjs · 103](../tests/expedition-storage.cjs#L103)|'A failed deposit preserves the original save and can be retried from the title'|
|6-02|[expedition-storage.cjs · 116](../tests/expedition-storage.cjs#L116)|'Retirement skips ongoing voyages, preserves incomplete receipts and accepts pre-serial records'|
|6-02|[input-bindings.cjs · 10](../tests/input-bindings.cjs#L10)|'per-context swaps affect physical inputs and help once, and survive reload'|
|6-02|[input-bindings.cjs · 27](../tests/input-bindings.cjs#L27)|'gameplay pad swaps preserve menu, other modes and stick movement'|
|6-02|[input-bindings.cjs · 47](../tests/input-bindings.cjs#L47)|'flight trigger and boost stay matched in route tips, weapon dial and real inputs'|
|6-02|[input-bindings.cjs · 63](../tests/input-bindings.cjs#L63)|'ignore incomplete or duplicate saved mappings and restore defaults'|
|6-02|[locales.cjs · 13](../tests/locales.cjs#L13)|'all title and briefing messages have the same slots in every locale'|
|6-02|[locales.cjs · 25](../tests/locales.cjs#L25)|'regional defaults and explicit language take precedence without reading any voyage data'|
|6-02|[locales.cjs · 39](../tests/locales.cjs#L39)|'display and camera preferences are bounded and old saves keep normal controls'|
|6-02|[locales.cjs · 58](../tests/locales.cjs#L58)|'only one campaign tab can reach retirement and writes before pagehide'|
|6-02|[runtime-assets.cjs · 9](../tests/runtime-assets.cjs#L9)|'check static runtime assets and report unresolved paths separately'|
|6-02|[runtime-assets.cjs · 23](../tests/runtime-assets.cjs#L23)|'reject broken references without creating or modifying game files', t =&#62; {|
|6-02|[runtime-assets.cjs · 45](../tests/runtime-assets.cjs#L45)|'check every pilot lesson, hull and material variant in the shipping catalog'|
|6-03|[playtest-retention.cjs · 10](../tests/playtest-retention.cjs#L10)|'retention separates production inputs, core and unlisted videos without deleting files', t =&#62; {|
|6-03|[playtest-video.cjs · 64](../tests/playtest-video.cjs#L64)|'playback-verified MP4 and report survive, only this capture is removed', media, async t =&#62; {|
|6-03|[playtest-video.cjs · 93](../tests/playtest-video.cjs#L93)|'keepRaw keeps editable sources but drops the duplicate MP4', media, t =&#62; {|
|6-03|[playtest-video.cjs · 101](../tests/playtest-video.cjs#L101)|'missing encoder or truncated input leaves captured sources intact', t =&#62; {|
|6-03|[playtest-video.cjs · 110](../tests/playtest-video.cjs#L110)|'silent audio, failed inspection and failed publication retain sources', media, t =&#62; {|
|6-03|[playtest-video.cjs · 122](../tests/playtest-video.cjs#L122)|'unexpected files and changed capture data prevent automatic cleanup', t =&#62; {|
|6-03|[test-browser.cjs · 60](../tests/test-browser.cjs#L60)|'refuses supplied profiles and cache paths'|
|6-03|[test-browser.cjs · 64](../tests/test-browser.cjs#L64)|'isolates simultaneous runs and preserves links, evidence and DB files',async t=&#62;{|
|6-03|[test-browser.cjs · 79](../tests/test-browser.cjs#L79)|'keeps the entire run if an artifact is mixed into it',async t=&#62;{|
|6-03|[test-browser.cjs · 88](../tests/test-browser.cjs#L88)|'nonzero exit disposes only its own temporary profile'|
|6-03|[test-browser.cjs · 93](../tests/test-browser.cjs#L93)|'only the Chrome No-Vary-Search directory accepts a pending snapshot',async t=&#62;{|
|6-03|[test-browser.cjs · 106](../tests/test-browser.cjs#L106)|'disposes Chrome prediction models only in their exact cache layout', async t=&#62;{|
|6-03|[test-browser.cjs · 122](../tests/test-browser.cjs#L122)|'an interrupted run is retried only after the owner and browser are gone', async t=&#62;{|
|6-03|[test-browser.cjs · 161](../tests/test-browser.cjs#L161)|'success path and no-cache spawn failure',async t=&#62;{|
|6-03|[test-browser.cjs · 172](../tests/test-browser.cjs#L172)|'explicit process.exit after kill still cleans the private cache'|
