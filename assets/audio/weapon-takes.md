# 슬로 강둑 전용 무기 녹음

근접 공격 25동작은 준비와 적중을 분리한다. 원거리 무기 8종은 발사와 탄착을 분리한다. 모라와 베가의 지면 충돌, 나리의 휘감기, 루미의 지연 참격은 독립적으로 재생한다. 70개 동작음에 두 가지 버전이 있어 총 140개다. 대상을 맞혀야 적중음이 나며 지면을 찍는 동작은 지면 소리가 따로 있다.

| 대원 | 근접 연계 | 주요 소리 |
|---|---|---|
| 라온 | 좌우 베기, 교차 베기, 회전 돌파 | 날이 바람을 가르는 소리와 절삭음, 교차할 때 엇갈리는 두 칼날과 짧은 방전 |
| 시온 | 속찌르기, 역수 베기, 급소 찌르기 | 짧은 관통, 날의 끌림, 뽑아내는 마찰 |
| 모라 | 강철 주먹, 집게 견인, 지면 분쇄 | 기계팔이 부딪힌 뒤 피스톤에서 공기가 빠지는 소리 |
| 이솔 | 횡베기, 되베기, 회전 수확 | 긴 날과 얼음 균열, 유리 파편 |
| 베가 | 횡타, 회전 강타, 지면 분쇄 | 대형 망치가 닿은 뒤 바닥의 저음, 콘크리트 파쇄와 사슬이 풀리는 소리 |
| 나리 | 후려치기, 휘감기, 포자 폭발 | 채찍 끝이 튀는 소리, 젖은 마찰, 파열 |
| 테오 | 방패 가격, 어깨 밀치기, 방패 돌진 | 빈 금속 문과 넓은 철판의 울림 |
| 루미 | 사선 베기, 올려베기, 분열 연참 | 역재생한 날의 마찰, 시간차를 둔 두 번째 날 |

## 원거리 무기

라온의 양손 기관권총은 두 권총의 발사 녹음에 슬라이드 소리를 더했다. 테오는 소총의 발사 녹음과 총열 구동음을 함께 사용한다. 시온의 전자기 레일건은 대구경 발사음 위에 충전과 방전 소리를 입힌다. 이 세 무기는 탄착음보다 발사음이 크다. 모라는 사출 후 재장전, 이솔은 연속 분사와 결빙, 베가는 돌의 흡인과 폭발, 나리는 공기 밸브와 액체의 파열, 루미는 엇갈리는 날의 마찰을 중심으로 한다.

단발음 140개가 끝나는 87.5초부터 충전, 냉각 분사, 회전용 반복음을 1초씩 저장한다. 게임이 충전도, 분사 입력, 회전수에 따라 재생 속도와 음량을 바꾼다. 무기 교체나 전투 종료 시 반복음을 끈다. 기존 87.5초 파일은 단발음만 재생한다.

## 원본과 빌드

각 상세 페이지에서 CC0 1.0으로 확인한 Freesound HQ MP3 미리듣기를 사용했다. 녹음의 일부를 잘라 필터링하고, 필요한 곳에서 방향과 재생 속도를 바꾸고 겹쳐 편집했다. 아래 표의 번호를 파일명으로 사용한다. 소스 파일은 저장소에 포함하지 않는다.

    node tools/build-weapon-takes.cjs <원본폴더> [ffmpeg경로]

Node.js와 libopus를 지원하는 FFmpeg가 필요하다. 재생용 파일은 weapon-takes.ogg이며 단발음 한 구간은 625ms다. 빌드 순서를 변경하면 slo-soundtrack.js의 재생 인덱스도 함께 갱신한다. 전용 파일이 로드되지 않으면 field-recordings.ogg를 이용한다.

| ID | 원본 | 제작자 | MP3 SHA-256 앞 16자리 |
|---|---|---|---|
| 707777 | [Baretta_22_ pistol _shots_1](https://freesound.org/people/TheGreenEyedGhost/sounds/707777/) | TheGreenEyedGhost | 9a8ba2558974410d |
| 151065 | [Beretta M9 Shot](https://freesound.org/people/vabadus/sounds/151065/) | vabadus | 9f634a574fd40597 |
| 712577 | [Heckler &amp; Koch G3](https://freesound.org/people/areniporgen/sounds/712577/) | areniporgen | 7d5c7418de960dac |
| 668071 | [50 cal shot.wav](https://freesound.org/people/ajhartman42295/sounds/668071/) | ajhartman42295 | 14f6d31855cda526 |
| 351312 | [Sledgehammer Hitting Spike](https://freesound.org/people/petebuchwald/sounds/351312/) | petebuchwald | 5259233c31655974 |
| 519413 | [Sword , blade ring and scrape](https://freesound.org/people/Iridiuss/sounds/519413/) | Iridiuss | 9656a256694a99d1 |
| 504615 | [Slicing through flesh](https://freesound.org/people/NeoSpica/sounds/504615/) | NeoSpica | f8e3d47aa2405370 |
| 855719 | [Whoosh - Long Bamboo stick - Slow low - OS ST 2](https://freesound.org/people/Sadiquecat/sounds/855719/) | Sadiquecat | e0ea98c08b275200 |
| 755522 | [breaking_concrete](https://freesound.org/people/zatar/sounds/755522/) | zatar | 0c0da408d4780b60 |
| 369326 | [CLARKS BIG Punches  Hits Impacts](https://freesound.org/people/cryanrautha/sounds/369326/) | cryanrautha | 2c3e2adb211b699b |
| 60013 | [Whoosh](https://freesound.org/people/qubodup/sounds/60013/) | qubodup | ebdb219e7f36f7e1 |
| 570003 | [Metal Door Slam Heavy Reverb 2](https://freesound.org/people/Sheyvan/sounds/570003/) | Sheyvan | b1029e25901bee1f |
| 802462 | [Stick - Whoosh 4 (typical stick swing)](https://freesound.org/people/Sadiquecat/sounds/802462/) | Sadiquecat | ed0b63797f43b8c8 |
| 396240 | [Welding_Electric Sparks.wav](https://freesound.org/people/weaveofkev/sounds/396240/) | weaveofkev | ffd8e3cc4eebf2ea |
| 210878 | [highvoltagearc.wav](https://freesound.org/people/Sclolex/sounds/210878/) | Sclolex | eed39acdbfcb4f3c |
| 399614 | [Knife/sword stab #1.MP3](https://freesound.org/people/SoundsForHim/sounds/399614/) | SoundsForHim | b8f8a4a1f6cbedb1 |
| 467130 | [Knife Slice.wav](https://freesound.org/people/CalGre/sounds/467130/) | CalGre | 66e543a642f558ef |
| 212941 | [hydraulics.wav](https://freesound.org/people/nuckan/sounds/212941/) | nuckan | 0f37bda459666a71 |
| 416080 | [Air release](https://freesound.org/people/davidlay1/sounds/416080/) | davidlay1 | e9f3f979e8640b12 |
| 342546 | [Ice cracking](https://freesound.org/people/timbreknight/sounds/342546/) | timbreknight | b0fc5db758c884ed |
| 554856 | [Breaking ice on frozen pond](https://freesound.org/people/snds_good/sounds/554856/) | snds_good | ce448fed3d974515 |
| 607910 | [Glass Bottle Breaking](https://freesound.org/people/IENBA/sounds/607910/) | IENBA | 4e77321c531618e1 |
| 815764 | [Fight sword (scraping)](https://freesound.org/people/xkeril/sounds/815764/) | xkeril | c67397e00412d8a8 |
| 108265 | [ChainsRattling.aif](https://freesound.org/people/klakmart/sounds/108265/) | klakmart | 02c630d6f65115c0 |
| 512243 | [Rock Smash](https://freesound.org/people/NeoSpica/sounds/512243/) | NeoSpica | 1626b73acf51ed2d |
| 350750 | [stonehit1.wav](https://freesound.org/people/aerror/sounds/350750/) | aerror | 3395dc9a8b8c554d |
| 711657 | [Stone crash](https://freesound.org/people/discofield/sounds/711657/) | discofield | 91cca28a4c4a9eae |
| 438637 | [G39-20-Whip Cracks.wav](https://freesound.org/people/craigsmith/sounds/438637/) | craigsmith | b96f8df47c691926 |
| 456897 | [whip crack with chain](https://freesound.org/people/mycompasstv/sounds/456897/) | mycompasstv | 55a1e4a6b446b7cf |
| 495117 | [Wet Splat 2.mp3](https://freesound.org/people/nebulasnails/sounds/495117/) | nebulasnails | 7d46e327cd6a44c1 |
| 406197 | [door metal big heavy close kinda slam thud echo offmic.wav](https://freesound.org/people/kyles/sounds/406197/) | kyles | 7d47db3055687043 |
| 218889 | [Door Smash 2](https://freesound.org/people/qubodup/sounds/218889/) | qubodup | cd8ebe9ef15abae9 |
| 870774 | [Hit Sheet metal with Hammer, Vari Speed](https://freesound.org/people/CHallSmith/sounds/870774/) | CHallSmith | 530a7d1269a36f79 |
| 592023 | [sword drawn.wav](https://freesound.org/people/C-V/sounds/592023/) | C-V | 3ee96979148ecb41 |
| 434338 | [Knife scrape and hit](https://freesound.org/people/draftcraft/sounds/434338/) | draftcraft | 830ba69cb44c33f8 |
| 612081 | [Metal hit 01](https://freesound.org/people/xkeril/sounds/612081/) | xkeril | 8486bac4846b47cc |
| 378360 | [hitting boxing sack](https://freesound.org/people/13GPanska_Lakota_Jan/sounds/378360/) | 13GPanska_Lakota_Jan | 987d7823a55e52d5 |
| 271170 | [Hollow Metal Pipe Hits](https://freesound.org/people/Zott820/sounds/271170/) | Zott820 | 8fb13a9e6a30b65f |
