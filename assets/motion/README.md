# 슬로 근접 동작

[CMU Graphics Lab Motion Capture Database](https://mocap.cs.cmu.edu/)의 [피험자 02, 동작 07](https://mocap.cs.cmu.edu/subjects/02/) 한 세션에서 구간 네 개를 추출했다. 원본은 120 Hz다. 데이터베이스의 사용 조건에 따라 게임에 포함할 수 있고, 변환한 데이터를 포함해 모션 자체를 재판매하면 안 된다.

The data used in this project was obtained from mocap.cs.cmu.edu.
The database was created with funding from NSF EIA-0196217.

## 재생성

1. [02.asf](https://mocap.cs.cmu.edu/subjects/02/02.asf)와 [02_07.amc](https://mocap.cs.cmu.edu/subjects/02/02_07.amc)를 로컬 playtest 폴더에 놓는다.
2. 프로젝트 루트에서 `node tools/bake-slo-motion.cjs`를 실행한다.
3. `node --test tests/field-survey.cjs`로 부츠 접지, 관절, 동작 전환을 확인한다.

원본 SHA-256

- 02.asf C9F5FF45B4437B279F58B95DACF017AFD3135373096274DF69436A9354D796CF
- 02_07.amc 6171216B0BD691843096798431A5F201B9D1340503CF89CE20180B6143597CD8

## 게임 적용 방식

변환기는 골격의 관절 회전을 누적해 위치를 계산하고 동작의 시작과 끝, 타격 시점에 맞춰 81개 표본을 저장한다. 구간은 tools/bake-slo-motion.cjs의 takes에서 조정한다. 게임은 변환한 slo-takes.js를 읽고 slo-actions.js의 장비별 전신 동작을 더한다. 골반과 흉곽 회전, 기울기, 손목과 팔꿈치 경로를 우주복 골격에 섞는다. 양손 고정, 부츠 접지, 이동과 피격은 게임에서 계산한다. 원본 인물의 이동량은 화면 속 체중 이동에만 쓰며 월드 위치나 피해 판정에는 적용하지 않는다.

연습장에서는 V로 확대하고 M으로 이전 모션 캡처 버전과 전용 모션 버전을 전환한다. 동작 중 바꾸면 다음 준비 자세부터 적용한다.

## 우주복과 전용 모션

slo-suit.js는 웹 렌더러용 바인드 메시를 시작 시 한 번 만든다. 허리, 팔꿈치, 무릎에서 두 관절의 로컬 좌표와 가중치로 정점을 변형하고, 어깨와 허벅지 윗부분에는 몸통의 움직임을 반영한다. 헬멧, 등짐, 장갑과 보호대는 별도 부품이다. 1인칭 팔과 외부에서 등록한 캐릭터 모델은 기존 경로를 유지한다.

slo-actions.js의 장비별 키프레임은 골반 이동, 가슴 회전, 시선, 손의 위치, 빈팔의 균형 잡기, 앞발 보폭을 조절한다. 각 동작은 같은 장비의 준비 자세로 돌아온다. 타격 판정 시계는 bank-swarm.js에서 관리한다.

## 걷기와 달리기

[CMU Graphics Lab의 02번 피험자](https://mocap.cs.cmu.edu/subjects/02/)가 걸은 [02_01](https://mocap.cs.cmu.edu/subjects/02/02_01.amc)과 조깅한 [02_03](https://mocap.cs.cmu.edu/subjects/02/02_03.amc)을 쓴다. 위의 출처 표기와 이용 조건이 두 자료에도 적용된다.

`playtest`에 두 원본과 `02.asf`를 놓고 프로젝트 루트에서 `node tools/bake-slo-gaits.cjs`를 실행하면 `assets/motion/slo-gaits.js`가 생성된다. 웹 실행에는 생성한 파일만 필요하다.

- 02_01.amc SHA-256 `1503C481F4726E640C77888F0C841DD3BE0694684BCD32296CF53685C6FC1492`
- 02_03.amc SHA-256 `07DF256876F0941EA464083162503790A05FFA021FD6D6D5B2C22AC98127762A`

원본에서 오른발 접지부터 다음 접지까지 걷기 68–200, 조깅 6–97 프레임을 골랐다. 번호는 0부터 센다. 한 주기를 64개 표본으로 변환하고 재생 시 좌우 팔과 다리, 골반, 흉곽을 따로 보간한다. 장비실은 이 주기로 걷고 조깅한다. 부츠의 지면 접촉, 손가락, 정지와 방향 전환은 게임에서 보정한다. 지상에서는 이동 속도와 전투 규칙을 유지하면서 일반 이동에 보행 자료를 적용한다. 장비를 쥐는 손과 전투 전용 자세는 기존 동작을 사용한다.

## 전력 질주와 급정지

CMU [127번 피험자](https://mocap.cs.cmu.edu/subjects/127/)의 127_03에서 출발, 127_08에서 빠른 달리기 동작을 가져왔다. [16번 피험자](https://mocap.cs.cmu.edu/subjects/16/)의 16_57은 정면으로 감속하는 동작이고 16_51은 달리면서 왼쪽으로 90도 도는 동작이다. 오른쪽 전환에는 좌우를 반전한 동작을 쓴다. 위의 CMU 출처와 이용 조건이 적용된다.

`playtest`에 127.asf, 16.asf와 위 네 AMC 파일을 넣고 `node tools/bake-sprint.cjs`로 `assets/motion/slo-sprint-takes.js`를 생성한다. 원본 120Hz에서 두 프레임마다 한 번씩 자세를 저장하고, 게임 시간에 맞춰 보간한다. 질주 중 발을 디디는 순서에 맞춰 급정지 또는 회전을 연결한다. 급정지에는 16_57의 첫 제동과 팔이 내려오는 구간을 사용한다. 중간에 여러 걸음 걷는 구간을 생략하고, 앞발 고정과 무릎 굽힘, 흉곽의 관성을 코드로 보정한다. 장비실에서는 입력 0.10초 후 앞꿈치가 들린 채 뒤꿈치가 닿고 0.24초에 전진이 멎는다. 무게를 옮긴 뒤 앞발을 뒤로 당겨 대기 자세로 복귀한다. 장비실에서 **전력 질주**를 누른 뒤 **급정지** 또는 **방향 전환**을 선택한다. 지상 탐사에서는 기존 이동과 충돌 판정을 유지한다. 방향을 바꿀 때는 16_51에서 체중을 싣는 구간만 가져와 달리던 보폭에 섞고, 0.48초 내에 회전 자세를 푼다. 지지하는 발은 충돌 판정 후의 이동량으로 위치를 보정하고 각 부츠의 높이는 발밑 지면에 맞춘다. 충격봉을 든 팔은 어깨와 발걸음에 맞춰 팔꿈치를 굽히며, 반대쪽 팔에는 달리기 캡처를 사용한다. 3인칭 탐사에서 원거리 장비를 들고 이동할 때는 장비 로컬 좌표로 두 장갑의 위치를 구하고 양쪽 팔꿈치를 각각 계산한다. 산탄 펄스는 회전할 때 팔의 움직임이 상체보다 조금 늦게 따라온다. 사격과 1인칭에는 기존 동작을 쓴다. 회귀 테스트는 `node --test tests/sprint.cjs`로 실행한다.

## 충격봉 타격 높이

웨이브에서는 각 탐사원의 우주복 허리 높이와 주전공별 자세를 기준으로 충격봉의 타점을 잡는다. 라온은 긴 보폭으로 수평에 가깝게 휘두르고 시온은 어깨 부근에서 대각선으로 내린다. 모라는 짧게 올리고 베가는 큰 원을 그리며 들어 올린다. 이솔은 앞으로 뻗으며 비스듬히 가로지르고 나리는 몸에 붙여 짧게 회수한다. 테오는 상체를 크게 돌려 내려오고 루미는 깊이 내디디며 빠르게 돌아온다.

공격 시작 시 부채꼴의 오른쪽, 정면, 왼쪽에 있는 가장 가까운 적을 각각 고른다. 지면 높이 차이와 적의 종류 및 상태에 따라 타점을 아래로 최대 0.24 m, 위로 최대 0.29 m 보정한다. 대상이 없을 때는 본래 자세를 쓴다. 이 값은 연출상의 보정 한도다. 공격은 지면을 기준으로 한 부채꼴에서 판정하며, 같은 방향의 서로 다른 높이를 가진 적은 동시에 맞을 수 있다.

정면을 통과할 때는 실제 봉 끝의 각도로 적중 시점을 정한다. 양쪽 끝에서는 기존 범위까지 확장되는 에너지 궤적을 따른다. 화면의 궤적과 판정이 같은 각도를 사용한다. 피해량과 주전공별 재사용 시간은 유지된다.

## 근접 장비 달리기 비교용 캡처 (기본 게임에서 제외)

`index.html`은 아래 비교용 데이터를 불러오지 않는다. 두 장비 모두 기존의 캐릭터 달리기와 장비별 자세 보정을 사용한다. 아래 기록은 비교 실험 재현용이다.

실물 충격봉과 중량 망치의 전용 촬영본은 확보하지 못했다. 아래 두 소품을 든 사람의 영상을 단안으로 추적했다. 두 장비의 실제 하중이나 관성 측정값은 없다.

- 충격봉은 Kade Bowers의 [Hewitt Relay](https://www.dvidshub.net/video/888383/10th-mountain-division-soldiers-complete-hewitt-relay)에서 계주봉을 왼손에 들고 뛰는 장면을 좌우 반전했다. DOD_109730532.mp4의 1652번부터 35장, `crop=440:680:685:255,scale=352:544` 중 1664~1684를 쓴다. 소품과 손의 보정 좌표는 `crop=210:180:98:128,scale=126:108` 기준이다.
- 중력 망치는 Oneg Plisner의 [Fox Company Pugil Sticks](https://www.dvidshub.net/video/1007291/fox-company-pugil-sticks)에서 양손에 완충 훈련봉을 든 채 달리는 뒷모습을 사용한다. DOD_111711081.mp4의 2928번부터 25장, `crop=1770:2160:745:0,scale=472:576,pad=iw:ih+145:0:0` 중 2934~2951을 쓴다. 보정 좌표는 `crop=420:320:0:80,scale=210:160` 기준이다. 가려진 손은 보이는 쪽 보호대와 봉 끝에 맞춰 양손 간격을 고정했다.
- 두 원본은 DVIDS의 Public Domain 표기 자료다. [이용 안내](https://www.dvidshub.net/about/copyright)를 참고한다. The appearance of U.S. Department of Defense (DoD) visual information does not imply or constitute DoD endorsement.
- 원본 프레임은 30000/1001 fps, 0부터 센다. 아래 원거리 장비와 같은 MediaPipe 설정으로 역순 추적 후 시간순으로 복원했다. `tools/melee-joints.json`에 어깨, 팔꿈치, 손목, 무릎, 발목 순으로 각 관절의 좌우 좌표를 남겼다. `node tools/bake-melee.cjs`로 `assets/motion/slo-melee-runs.js`를 다시 만든다.
- 달리기의 상체와 팔, 발 회수만 바뀐다. 영상에서 얻은 한 주기를 캐릭터의 발 디딤에 동기화하고 관절별 진폭과 장비 각도는 우주복에 맞춘다. 접지, 제동, 공격과 복귀는 기존 동작을 유지한다. 나머지 근접 장비에는 이 데이터를 적용하지 않는다.

## 슬로 3인칭 원거리 장비 모션

관통 펄스와 산탄 펄스의 전력 질주는 [Jacob Holmes가 촬영한 DVIDS 공개 영상 480303](https://www.dvidshub.net/video/480303/buddy-live-fire-training-broll)의 서로 다른 두 사람이 장비를 양손에 든 채 뛰는 장면에서 추출했다. 같은 종류의 실물 장비를 다르게 들고 이동한 장면이다. 게임의 두 장비 간 무게 차이와 손잡이 위치는 게임에서 맞춘다. 스튜디오 촬영이나 물체 자체의 6축 추적은 없다. 원본 영상, 얼굴 이미지, 표식, 음성은 게임에 포함하지 않는다. [출처의 이용 안내](https://www.dvidshub.net/about/copyright)를 참고한다. The appearance of U.S. Department of War (DoW) visual information does not imply or constitute DoW endorsement.

- 원본은 DOD_105414484-1024x576-1769k.mp4, 30000/1001 fps이며 프레임 번호는 0부터 센다. 관통은 4382부터 29프레임을 `crop=414:518:196-6*n:50,scale=496:620`으로 자르고 4391~4406을 사용한다. 산탄은 4313부터 31프레임을 `crop=420:576:284:0,pad=iw:ih+120:0:30`으로 자르고 4323~4338을 사용한다.
- MediaPipe Tasks Vision 0.10.21 PoseLandmarker Heavy의 VIDEO 모드로 각 구간의 끝에서부터 추적했다. 감지·존재·추적 임계값은 0.12다. 시야가 제한되어 단안 깊이와 가려진 관절에는 오차가 있다. `tools/carried-joints.json`은 시간순으로 되돌린 골반 중심 기준 좌표 중 머리, 양 어깨·팔꿈치·손목·무릎만 담는다. 산탄에서 누락된 한 프레임은 양옆을 보간한다.
- `tools/bake-carried.cjs`의 손 보정 좌표는 위 이미지에서 관통은 (96,100)부터 320×420, 산탄은 (50,60)부터 320×530을 잘라 반으로 줄여 판독한 근삿값이다. 가림에 의한 손 위치 오차를 줄이고 두 주파수로 반복 동작을 복원한다. `node tools/bake-carried.cjs`로 웹용 `slo-carried.js`를 재생성한다.
- 실제 달리기에서는 포착된 상체와 양팔의 변화가 한 주기로 재생된다. 무릎의 상대 변화는 발을 회수하는 궤도에 반영한다. 발이 화면을 벗어나므로 기존 지면 접지와 보폭 제어를 유지한다. 걷기, 제동, 조준, 발사에는 아래 [CMU 모션 캡처 자료실](https://mocap.cs.cmu.edu/) 자료를 계속 쓴다. 다른 여섯 장비는 질주할 때도 기존 조합을 유지한다.

| 장비 | 이동과 감속 | 상체 연기 |
| --- | --- | --- |
| 관통 펄스 | 질주 diagonal, 전환 143_02 | 80_03 |
| 산탄 펄스 | 질주 lifted, 전환 104_56 | 79_96 |
| 빙결 프리즘 | 104_57 | 80_03 |
| 성운 투사기 | 143_02 | 79_96 |
| 정밀 광선총 | 104_56 | 80_03 |
| 저소음 위상침 | 16_08 | 80_03 |
| 집속 펄스 | 16_08 | 79_96 |
| 잔향 산탄 | 104_57 | 79_96 |

원본 ASF와 AMC 파일을 [16](https://mocap.cs.cmu.edu/subjects/16/), [79](https://mocap.cs.cmu.edu/subjects/79/), [80](https://mocap.cs.cmu.edu/subjects/80/), [104](https://mocap.cs.cmu.edu/subjects/104/), [143](https://mocap.cs.cmu.edu/subjects/143/)에서 받아 `playtest/`에 둔다. `node tools/bake-ranged.cjs`를 실행하면 `slo-ranged-takes.js`가 생성된다. 입력 파일과 인덱스는 배포에 필요하지 않다.

- `slo-ranged.js`는 골반 기준의 흉곽과 머리 기울기, 팔꿈치 방향, 손목의 상대 위치를 보간한다. 반복 구간의 양 끝을 연결하고 마지막에 디딘 발에 맞춰 감속 구간을 좌우 반전한다.
- `crew-suit.js`가 기존 질주와 접지 위에 캡처를 섞는다. `surveyor.js`에서 두 손을 장비에 붙이고 팔꿈치를 역기구학으로 푼다. 장비 관성과 반동은 게임에서 추가한다. 가속도와 발사 판정은 캡처에 종속되지 않는다.
- `node --test tests/crew-stride.cjs`로 8개 장비의 구별, 달리기와 정지, 공격 후 복귀, 장갑 간격을 확인한다.

## 조준 중 좌우 횡이동

[CMU 피험자 141](https://mocap.cs.cmu.edu/subjects/141/)의 120 Hz 동작 33(Walk Sideways, Foot to Foot)을 사용한다. 위 CMU 이용 조건과 출처 표기가 적용된다. [141.asf](https://mocap.cs.cmu.edu/subjects/141/141.asf)와 [141_33.amc](https://mocap.cs.cmu.edu/subjects/141/141_33.amc)를 로컬 `playtest/`에 둔 뒤 저장소 루트에서 `node tools/bake-side.cjs`를 실행하면 `assets/motion/slo-side-takes.js`가 생성된다.

- 0부터 센 프레임 302–448은 오른쪽, 676–818은 왼쪽이다. 각 방향에서 두 주기를 가져왔다. 발을 벌리고 모을 때의 시간 비율과 각 발의 궤적이 다르다.
- 발목 이동과 높이, 발끝 회전, 무릎 굽힘 방향, 골반과 어깨의 움직임을 추출한다. 전투에서 실제 이동 거리로 재생 속도를 정하고 디딤발은 지형에 고정한다. 방향을 바꿀 때는 진행 중인 발의 현재 위치에서 반대쪽 동작으로 이어 간다.
- 원본은 무기를 들지 않은 횡보이다. 팔과 손은 장비별 조준 및 반동을 사용한다. 질주 키를 누른 횡이동 역시 같은 자료에 속도와 보폭을 맞춘다.
- `node --test tests/crew-stride.cjs`로 양쪽 동작의 독립성, 경사면 접지와 감속 중 재출발을 확인한다.

## 장비실과 외형 단계

`?scene=gas-defense&wave=practice&close=1&suit=room`으로 장비실을 연다. 연습장에서 B로 전환하고, 장비실의 숫자 1~5로 옷을 고른다. 마우스로 돌려 보거나 방향키로 시점을 바꿀 수 있다. 스페이스로 걷기를 켜고 끈다. 선택한 외형은 브라우저 저장소가 허용되면 다음 플레이에도 남는다. 저장을 허용하지 않는 브라우저에서는 현재 페이지에서만 유지한다.

slo-layers.js는 몸통과 관절의 변환을 공유하는 3인칭 외형을 만든다. 1단계의 산소통, 2단계의 수납 조끼와 보호대, 3단계의 동력 프레임, 4단계의 비대칭 장갑, 5단계의 진주층 외피와 관측 센서가 주요 식별점이다. 피팅 화면과 필드에서는 동일한 메시 생성기를 사용한다. 이전 모션 비교용 모델, 1인칭 팔, 별도로 등록한 외부 모델은 기존 경로를 유지한다. 외형 선택은 내구도, 환경 한계, 기동 성능, 전투 수치와 독립적이다.

## 대원별 전용 근접 공격

`prop-takes.js`는 기존 무장 이동과 공격 판정 사이에 쓰는 관절 트랙이다. [CMU 동작 목록](https://mocap.cs.cmu.edu/search.php)의 광학식 전신 캡처에 일부 무기의 경우 DVIDS 훈련 영상에서 추정한 움직임을 섞었다. 영상에서 얻은 깊이와 가려진 관절은 추정치다. 아래 구간은 파일 첫 줄의 동작을 0으로 센 표본 번호다. 게임의 무기를 그대로 들고 촬영한 8개 클립은 아니다.

| 대원 | CMU 동작과 사용 구간 | 추가 자료와 적용 범위 |
| --- | --- | --- |
| 라온 | 02_08 검술 163–262 | 한 번 베는 동작을 두 번째 칼에 역순으로 배치하고 어깨 회전을 반전 |
| 시온 | 76_01 후퇴와 주먹 찌르기 709–860 | [훈련용 칼 찌르기, Travis Titopace](https://www.dvidshub.net/video/759316/block-straight-thrust-with-follow-techniques)에서 손목·팔꿈치·상체와 중심 변화 |
| 모라 | 124_08 야구 번트 145–341 | [훈련봉 찌르기, Travis Titopace](https://www.dvidshub.net/video/759299/block-straight-thrust-with-follow-strikes)에서 팔을 내밀고 몸을 싣는 동작. 집게의 신축은 게임에서 처리 |
| 이솔 | 02_07 검술 1778–1960 | 양손으로 낮게 쓸어내는 회전에 낫자루 간격과 날의 이동을 적용 |
| 베가 | 79_01 장작 패기 59–205 | [대형 망치 내려치기, John Yountz](https://www.dvidshub.net/video/835372/hammer-time)에서 어깨·팔과 몸통. 충전과 철퇴의 궤적은 게임에서 처리 |
| 나리 | 79_35 낚시 247–425 | 낚싯대를 던지는 팔의 가속과 회수에 채찍 휘어짐을 결합 |
| 테오 | 81_06 무거운 상자 밀기 595–797 | [방패 훈련, Ryan Young](https://www.dvidshub.net/video/396275/non-lethal-weapons-riot-control-training)에서 몸통 기울기와 회전만 반영. 가려진 팔은 사용하지 않음 |
| 루미 | 02_09 검술 169–397 | 검을 휘두르는 동작을 좌우 전환하고 잔상 시점을 맞춤 |

The data used in this project was obtained from mocap.cs.cmu.edu.
The database was created with funding from NSF EIA-0196217.
[DVIDS 사용 안내](https://www.dvidshub.net/about/copyright)
The appearance of U.S. Department of War (DoW) visual information does not imply or constitute DoW endorsement.

### 데이터 재생성 및 접지 확인

- CMU의 02, 76, 79, 81, 124번 ASF와 표의 AMC 파일을 `playtest/`에 두고 `node tools/bake-props.cjs`를 실행한다. 저장소에 있는 `tools/prop-tracks.json`은 영상에서 추정한 상대 관절값이다. 원본 사진과 영상은 런타임에 필요하지 않다.
- 훈련 영상 트랙은 MediaPipe Pose Landmarker Heavy의 VIDEO 모드에서 배우를 잘라 추정했다. 아래는 원본 비디오 ID, 시작 프레임, 프레임 수, FFmpeg crop(w:h:x:y), 선택한 구간 순서다. 크롭 후 높이 522로 비율을 유지해 리사이즈하고 좌우 55, 상하 35씩 여백을 준다. 각 프레임의 [정규 좌표, 월드 좌표] 배열을 `playtest/astrolabe/actor-이름.json`에 둔 경우에만 `--track`으로 관절값을 갱신한다.
  - gun · 759316 · 73 · 31 · 370:488:96:42 · 1–28
  - bot · 759299 · 74 · 27 · 428:492:208:40 · 1–23
  - well · 835372 · 14 · 46 · 844:1080:30:0 · 8–41
  - block · 396275 · 1171 · 68 · 248:526:92:42 · 26–42
- 타격 시각을 기준으로 구간을 나누고 81개 표본으로 맞춘다. `PersonalRig`는 손잡이 위치를 유지하며 상체와 팔 동작을 혼합한다. `CrewSuit`는 제동 후 공격할 때 지지발을 지형 좌표에 고정하고 다른 발을 옮긴다. 돌진과 후퇴는 무기별 착지 순서를 사용한다. `Surveyor`에서 발목에 닿는 범위로 골반 이동을 제한한다.
- `node --test tests/personal-arms.cjs`로 8명 각각 전진, 정지, 타격, 복귀 과정에서 지지발 위치와 다리 길이, 양발 재접지를 검사한다.
