# 원점 궤도 · 세 개의 기록

Unity 6000.4.6f1의 Built-in 렌더러를 쓰는 모라와 2D 기체 11종의 한국어 싱글플레이 캠페인이다. 웹 저장 데이터와 공유하지 않는다.
Windows에서는 Build/Windows 폴더를 통째로 유지하고 SpaceBroker.exe를 실행한다.
에디터에서는 UnitySlice 폴더를 열고 Assets/Slo.unity에서 Play를 누른다.

## 프로젝트 복원과 버전 관리

- Unity 6000.4.6f1에서 프로젝트를 열려면 Assets와 모든 .meta, Packages의 manifest.json 및 packages-lock.json, ProjectSettings를 함께 보관한다. 시작 장면은 Assets/Slo.unity다.
- Tools의 원본 .blend와 변환 스크립트, 검증 코드, 프로젝트 문서와 .gitignore도 함께 관리한다. 실행용 Resources가 이미 들어 있어 프로젝트를 처음 열 때 원본 변환이 필요하지 않다.
- 전체 변환에는 저장소 루트의 handoff, assets, 지형 이미지와 웹 소스 등이 필요하다. Tools/Import.cjs와 Tools/Parity.cjs가 참조하는 파일까지 같은 버전으로 맞춘다. 빌드 전용 PC에서 변환을 다시 실행하면 기존 리소스를 덮어쓸 수 있다.
- Library, Logs, Temp, UserSettings, Build, obj와 playtest는 로컬 전용이다. 검증용 CSV를 포함한 캐시와 실행 빌드는 Git에서 제외한다.

## 시작부터 결말까지

E로 첫 항해와 프롤로그를 진행한다. A와 D로 난이도를 선택하고 E로 결정한다. 정거장에서 E로 격납고를 열고 A와 D로 기체를 고른다. E로 배정하고 의뢰를 수락한다. 의뢰 화면의 1은 선택 위험 계약이다. 난이도는 정거장에서 3으로 변경한다.

- 정거장은 자동 저장 지점이다. 귀환 정산과 연구, 개조 시점에 로컬 계좌가 갱신된다. 이어하기는 마지막 정거장부터 시작한다. 항해 중 종료하면 미정산 기록은 잃는다. 타이틀의 R을 두 번 누르고 새 난이도를 확정하면 기존 캠페인을 교체한다.
- 관측 기록을 얻은 뒤 정거장에서 E를 누르면 다음 항해에 필요한 성도 복원, 간섭 렌즈, 도약 기관을 순서대로 연구한다. 각각 80, 140, 240아크다. 기본 의뢰 금액만으로도 순서대로 해금할 수 있다.
- 파편 10개를 R로 석영 3개로 바꿀 수 있다. 석영 3개로 1은 화력, 2는 선체와 방어력을 한 단계 높인다. 각각 최대 +3이다.
- 슬로에서는 물 시료를 얻고 조수핵이 열리는 순간을 노린다. 네브에서는 질소 분출을 조사하고 쌍날의 연속 돌진을 피한다. 탈에서는 대기를 측정하고 압력종의 두 번째 파동이 지날 때까지 안전한 각도를 유지한다. 세 지역이 공유하는 채집과 전투 규칙은 아래와 같다.
- 도약 기관 연구 후 A와 D로 마지막 목적지를 정한다. 슬로에서는 루안에게 좌표를 팔고 정거장으로 귀환한다. 지구행은 두 관측점 안에서 우클릭으로 감속한 채 E를 길게 누른다. 웜홀이 열릴 때 신호 안에서 오른쪽을 조준하고 E로 진입한다. 놓치면 다음 개방을 기다린다.
- 한 결말을 마치면 다른 결말로 출항할 수 있다. Tab으로 기록실에 들어가 1과 2로 완료한 결말을 다시 읽는다.
- 타이틀, 정거장 또는 일시정지 중 O로 설정을 연다. 채집을 한 번 누르기로 바꾸면 E로 채집을 시작하고 이동이나 E로 중단한다.

## 조작

| 구간 | 조작과 목표 |
| --- | --- |
| 의뢰 | E 또는 Enter로 루안의 수원 의뢰를 수락한다. |
| 궤도 | WASD로 가속하고 우클릭으로 제동한다. 마우스로 겨눠 좌클릭 또는 Space로 발사한다. Shift로 부스트한다. F는 관통 열선이다. 파편은 사격이나 부스트로 파괴하면 회수된다. A·D와 E로 다음 항로를 선택한다. 관측 신호를 직접 통과해 교전하고, 돌파 후 청록색 출구에 들어간다. |
| 개조 | 첫 2연전에서 화력 +23%, 방어 수치 +9를 얻는다. 3연전에서 최종형이 된다. 항해자와 정보상의 3연전 보너스는 화력 +52%, 방어 수치 +16, 반격 시 기함 장갑에 막힌 피해의 18% 관통이다. 추적자에서는 각각 +60%, +24, 23%다. 관통 보너스는 1.2초간 적용되며 보너스가 없으면 8%가 통과한다. 정비소는 즉시 30 수리하고 방어 수치 +5를 준다. 이후 피격으로 선체가 60% 미만이 되면 한 번만 최대 내구도의 11%를 올림해 회복한다. 파괴된 기체는 복구되지 않는다. 개조와 보상은 그 항해 동안 유지된다. 정거장 화력 +3도 최종형을 사용한다. |
| 전용 기술 | 적기와 교전 중 H를 사용한다. 격납고에 기술 효과를, 우주전 HUD에 사용 대기 시간을 표시한다. A는 이동 방향으로 다시 돌진하며 새 표식의 폭파 피해가 두 배가 된다. |
| 회피와 방어 | Z와 X는 기수를 기준으로 좌우 회피, C는 0.27초 정면 방어다. 성공 시 1.2초간 공격력이 50% 높아진다. 적색 원은 범위 밖으로 나가야 한다. |
| 미사일 | 유도 미사일 보상을 획득한 후 Y로 자동과 수동을 전환하고, Q로 마우스 근처 적에게 유도탄 두 발을 쏜다. 재사용 시간은 3.7초다. |
| 기함 | 이클립스는 예고선 밖에서 측면을 공략한다. 시타델은 청록색 고리 방향으로 경계선을 넘는다. 고대 관측기는 움직이는 청록색 틈에 들어가야 한다. 부스트로 위험 영역에 머물러도 광역 공격을 피할 수 없다. |
| 강하 | 약 136km에서 강하를 시작한다. A·D로 중심을 맞추고 고도 75m부터 S로 하강 속도를 낮춘다. 마지막 20m부터 감속하면 쉽다. 중심에서 벗어나거나 4m/s를 넘기면 선체가 손상된다. |
| 슬로 | V로 기본 시점과 근접 시점을 바꾼다. WASD로 걷고 강둑의 시료와 선택 자원인 석영 근처에서 멈춘 뒤 E를 1.55초 누른다. 채집 도중 움직이거나 키를 놓으면 중단된다. |
| 석영 능선 | 강둑에서 동쪽으로 진입한다. 좌클릭으로 사격하고 우클릭 또는 F로 기계팔을 쓴다. Shift로 회피한다. 2회 군집과 보스전 후 관측 모듈 근처에서 E로 회수해야 봉쇄가 해제된다. |
| 모라 | 1로 6초간 쌍성 편대, 2로 5초간 유도 표지, 충전 후 U로 7초간 군집 지휘를 쓴다. 가동 중 U로 대형을 바꾼다. 드론은 보스의 핵이 노출될 때 공격한다. |
| 회복 | 1.4초 동안 피해를 피한 뒤 전투 파편에 접근하면 실드가 35까지 찬다. 지원 기술이 한 가지면 효율이 절반이고 두 가지 이상이면 회복이 멈춘다. |
| 분석 | 물과 모듈을 모두 확보하고 서쪽 착륙선에 돌아가 E를 길게 눌러 분석한다. 채수와 능선 방어 순서는 자유다. |
| 거래 | 동쪽 나루 급수 조합에서 E로 루안을 만난다. Esc로 보류하거나 E로 수원 위치와 수질 정보를 판매한다. 대화 후 E로 닫는다. |
| 귀환 | 서쪽 착륙선에서 E로 탑승한다. W를 눌러 추력을 높이고 A·D로 방향을 조절한다. 고도 136km에 도달하면 우측 정거장 신호까지 날아가 E로 정박한다. 슬로 기준 정보료 84와 의뢰 보너스 35에 선택 조건에 따른 보상이 더해져 귀환 시 로컬 계좌에 한 번 합산된다. |
| 일시정지 | Esc로 일시정지 후 Esc로 계속, R로 항해 포기, Q로 종료한다. 실패 또는 정산 후 E로 다음 항해를 준비한다. |

## 소스와 검증

- Assets/Voyage.cs에 항해 상태와 전투 규칙을 모았다. BrokerGame은 입력·음원·정산과 화면 전환, Shore는 3D 모델, FlightCanvas와 Overlay는 UI와 궤도 그리기를 담당한다.
- 저장소 루트에서 `node UnitySlice/Tools/Import.cjs`로 카탈로그와 에셋 사본을 갱신한다. FFMPEG 환경 변수로 변환기 경로를 지정할 수 있다. 웹의 원점 궤도 원화와 오디오, Blender에서 내보낸 field-crew, field-arms, slo-eva, frontier, slo-geology를 사용한다. 비공개 루안 모델은 포함하지 않는다.
- Tools/SloFlight.blend에 C형 본체·착륙 다리와 슬로의 석영형·염수형·조수핵·강변 식생을 보관한다. Blender 4.3에서 편집하며 원본 생성 스크립트는 Tools/Sculpt.py이다. 재생성 시 기존 blend와 연결된 메시 파일이 대체된다. 저장소 루트에서 `blender -b --factory-startup --python-exit-code 1 -P UnitySlice/Tools/Sculpt.py`를 실행한다. +Y 방향이 기수이며 각 그룹의 피벗을 기준으로 Unity 좌표계로 변환한다.
- Assets/Transit.cs에서 카메라와 관절을 제어한다. 고고도에서는 고도값으로 곡면과 대기를 그리며 저고도에서는 슬로 현지 지형을 사용한다. 실제 궤도 물리는 시뮬레이션하지 않는다.
- Tools/Shoreline.blend와 Tools/Shoreline.py는 슬로 퇴적암, 자갈, 강변 식생, 모라의 관절 덮개와 석영 파편 원본이다. BlenderParts.py에 공통 내보내기 코드를 둔다. 같은 Blender 명령에서 스크립트만 Shoreline.py로 바꾸면 된다.
- Tools/FieldMotion.cjs는 웹의 assets/motion/slo-sprint-takes.js와 slo-sprint.js에서 38프레임 달리기 주기를 추출하고 weapon-takes.ogg에서 모라 전용 슬롯을 변환한다. Import.cjs가 함께 실행한다. 캡처 출처는 저장소의 assets/motion/README.md에 있다. 팔과 다리는 게임 중 관절 위치를 계산하고 Joint.cginc에서 굽힌다. 공격에는 두 동작을 추가로 사용한다.
  - 왼팔은 prop-takes.js의 bot 동작 81개 표본을 사용한다. CMU 124_08 번트 자세에 [훈련봉 찌르기 영상](https://www.dvidshub.net/video/759299/block-straight-thrust-with-follow-strikes)에서 추정한 관절 궤적을 합친 자료다. 손이 뻗는 구간을 115ms 명중 판정에 맞추고 집게 길이와 회전은 게임에서 계산한다.
  - 오른팔은 slo-ranged-takes.js의 [CMU 80_03](https://mocap.cs.cmu.edu/subjects/80/) 사격 자료 23개 표본을 사용한다. 조준 방향을 기준으로 어깨와 손의 변위를 옮기고 팔꿈치 위치를 푼다. 전용 소품으로 새로 촬영한 동작은 아니다.
- Tools/MoraField.blend와 Tools/MoraField.py가 모라의 작업복 패턴, 벨트, 염수 아가미, 석영 결정, 조수핵의 장갑과 회전부 원본이다. ToolskirtL/R은 첫 줄을 벨트에 고정하는 13×17 격자이며 일반 메쉬와 달리 순서를 보존한다. PanelPhysics는 120Hz로 두 자락을 따로 계산한다. 허리와 허벅지는 캡슐로 처리하고 자락 사이의 충돌은 계산하지 않는다. Textile과 Fauna 셰이더는 Assets/Resources에 있다.
- Unity에서 최초 프로젝트 로드 후 저장소 루트에서 `./UnitySlice/Tools/Check.ps1`로 독립 로직 검사를 실행한다.
- `unity run UnitySlice -- -nographics -noaudio -executeMethod SliceBuild.Build`로 Windows용 플레이어를 만든다.
- `unity run UnitySlice -- -nographics -noaudio -executeMethod SliceBuild.Verify`로 자동 조작 전용 플레이어를 만든다. 저장소 루트의 playtest/unity-check 폴더를 만들고 Build/QA/Check.exe를 -noaudio로 실행한다. 이 빌드만 SLICE_QA를 사용하며 사용자 계좌를 갱신하지 않는다.
- `node UnitySlice/Tools/Film.cjs --shore`는 무음 자동 조작 플레이어로 정산까지 검증한다. 출항 후 23초부터 조합 대화 직전까지를 30fps로 연속 저장한다. 옵션을 생략하면 전체를 기록한다. 이벤트 시각은 출항 기준이며 영상 상대 시각은 (n − first) / fps이다.
- `node UnitySlice/Tools/Film.cjs --earth`는 타이틀에서 항해자 난이도로 새로 시작해 세 지역 의뢰를 정산하고 지구에 직접 가는 결말까지 녹화한다. 새 QA 빌드가 필요하다. 세 지역의 보스 출현, 분석과 판매, 정산, 웜홀 관측과 통과, 첫 결말이 지구 도달인지 확인한다. 60Hz 입력 두 번마다 한 프레임을 저장한다. 메뉴와 대화 시간도 영상에 들어간다. 파일 옆 JSON의 time은 영상 시작을 기준으로 한 초 단위다.
- 옵션이 없거나 `--shore`인 녹화는 초기 슬로 회귀 테스트를 유지한다. 전체 캠페인은 ORIGIN_CAMPAIGN 환경 변수가 1인 QA 실행 파일에서 자동 검증한다. 사용자 저장과 음성 출력은 비활성화한다.
- Tools/Outlands.blend와 Tools/Outlands.py는 네브의 빙결 지형, 관측소, 쌍날과 탈의 분출구, 정압기, 압력종 외피 원본이다.
- Unity판의 지역은 전용 지형과 보스 부품을 더한 소규모 공통 전장 구조를 사용한다. 정거장 도보, 모라 이외의 캐릭터 선택, 기체별 3D 강하 모델, 주민 생태계, 게임패드, 다국어는 아직 이식되지 않았다.


## 웹 이식 현황

[이식 목록](PORTING.md)에 웹 소스와 테스트별 기준을 연결했다. Check.ps1은 목록이 변경되면 실패한다. 새 웹 기능은 Tools/Parity.cjs의 specs에 먼저 배정한다.

- 우주전은 Passage.cs에서 항로를 생성하고 SpaceWar.cs가 비행과 교전을, FleetDisplay.cs가 격납고와 항로 및 기함을 담당한다. 웹의 공격 유형과 보상 구조를 바탕으로 Unity 전장에 맞춰 사거리와 시간을 조정했다. 전체 동등성 검증은 진행 중이다.
- 최초 3회 전투의 임시 개조와 기체별 원화는 2D에서 적용된다. 3D 착륙과 지상에는 현재 C형 모델을 공용으로 사용한다. 개발 중인 선택 화면은 11종을 모두 열어 둔다.
- 기함의 편집 원본은 Tools/Decks.blend다. 저장소 루트에서 node UnitySlice/Tools/Fleet.cjs --prepare, Blender 백그라운드 실행으로 UnitySlice/Tools/Decks.py, 마지막으로 node UnitySlice/Tools/Fleet.cjs 순으로 재생성한다. Decks.py는 기존 편집 원본을 덮어쓰므로 직접 편집한 경우 사본을 보존한다. FFMPEG 환경 변수로 실행 파일 경로를 지정할 수 있다.
- PowerShell에서 $env:ORIGIN_MATRIX='1' 설정 후 ./UnitySlice/Tools/Check.ps1을 실행하면 세 난이도에서 기체 11종, 보스 3종, 연속 전투와 정비소 경로를 비교한다. 두 경로 모두 파편대 이후 집광탑과 정비소가 열리는 같은 시드를 사용한다. 이 검사는 고정 입력 정책의 60Hz 로직 검증이다. 실제 플레이어의 클리어율과 구분한다.

### 2D 우주전 검증

슬로 첫 출항을 조정 전후 각각 3,168회 시뮬레이션했다. 11종 기체로 48개 시드에서 정비소 경유와 연속 전투를 각각 선택하고 반응 지연과 회피 실수를 적용했다. 대기권 진입 성공률은 항해자 96.9% → 93.5%, 정보상 83.1% → 84.6%, 추적자 56.4% → 57.4%다. 실제 이용자의 성공률은 별도 플레이 테스트로 확인해야 한다.

아래 비교 명령이 만드는 CSV, Markdown 표와 HTML은 로컬 결과물이다. 이전 버전의 CSV가 없는 새 작업 환경에서는 Check.ps1로 먼저 현재 버전의 기준값을 만들고, 변경 후 다른 출력 이름으로 같은 시드를 실행한다. 이전 측정에 사용한 명령을 그대로 재실행하면 기존 기준 파일이 덮어써질 수 있다.

- 항해자 우주전에서 받는 피해는 정보상 기준 90%, 적 선체는 96%다. 행성 전투 수치와 적 편성, 공격 예고는 유지한다.
- F형은 고대 관측기의 안전지대에 들어가 범위 공격을 피하면 약점 노출 2.4초 동안 붕괴 구체 직격 피해가 12% 증가한다. 이때 구체를 맞히면 남은 약점 노출 시간까지 구체 방어를 유지한다. 이 반격은 측면 회피를 추가로 충전하지 않는다.
- H형은 시타델 안쪽 포격 예고 중 거리 8을 초과한 주포 명중으로 진입 방어를 얻는다. 다음 외곽 포격 종료 후 최대 0.6초까지 충돌 30%, 탄환 20%를 경감한다. 범위 판정은 직접 피해야 한다.
- L형의 광편 3발 연속 명중에 따른 1.5초 방어 효과를 전 난이도로 확대했다. 같은 표적에 첫 명중부터 0.6초 안에 맞혀야 한다.

직전 버전의 duelFinal 및 duelFinal2 CSV를 보관한 상태에서 다음과 같이 비교한다.

~~~powershell
./UnitySlice/Tools/Check.ps1 -Balance sloTuned -Samples 2 -FirstSeed 100 -Response Lapses
./UnitySlice/Tools/Check.ps1 -Balance sloTuned2 -Samples 2 -FirstSeed 1000 -Response Lapses
node UnitySlice/Tools/ReactionReport.cjs --polish duelFinal sloTuned
~~~

#### 이전 버전의 기체별 대응 조정

보스 대응 조정 전후(로컬 DUEL-BALANCE.html)와 세부 검증 결과(로컬 DUEL-BALANCE.md)에서 같은 반응 지연과 실수 조건으로 진행한 항해를 비교할 수 있다. 기함 구역 선택 시 대응법이 표시되고 전투 중 우측 하단에 효과와 잔여 시간이 나온다. 아래 효과는 해당 기함을 명중시켜야 발동한다. 범위 공격과 파편에는 적용하지 않는다.

| 기체 | 상대와 발동 조건 | 효과 |
|---|---|---|
| B | 이클립스 예고 중 또는 회피 성공 후 공명 | 1.35초 안에 충돌 또는 탄환 1회 45% 경감. 재사용 2.4초 |
| C | 기함 3종에 과충전 광선 명중 | 1.25초 안에 충돌 또는 탄환 1회 32% 경감. 고대 관측기에서는 22%. 재사용 1.7초 |
| F | 시타델 또는 고대 관측기 예고 중 붕괴 구체 명중 | 측면 회피 재충전. 1.8초간 충돌 38%, 탄환 16% 경감. 재사용 2초 |
| G | 이클립스에 0.12초 이내 쌍익 속사 연속 명중 | 1.25초간 속력 3 초과 시 충돌 44%, 탄환 12% 경감. 기존 추적자 방어와 곱연산 |
| I | 고대 관측기 예고 중 근접 방사 파동 명중 | 측면 회피 재충전. 1.65초간 충돌 30% 경감. 재사용 2초 |
| J | 이클립스에 한 번의 사격으로 주 광선 두 줄 모두 명중 | 1.15초간 속력 3 초과 시 충돌 46%, 탄환 11% 경감 |
| K | 이클립스에 삼연격 완성 | 1.4초 안에 충돌 또는 탄환 1회 40% 경감. 재사용 2.2초 |

아래 비교에는 조정 전 pilotLapses 및 pilotLapses2 CSV가 필요하다. 새 버전의 출력은 별도 이름으로 보존한다.

~~~powershell
./UnitySlice/Tools/Check.ps1 -Balance duelFinal -Samples 2 -FirstSeed 100 -Response Lapses
./UnitySlice/Tools/Check.ps1 -Balance duelFinal2 -Samples 2 -FirstSeed 1000 -Response Lapses
node UnitySlice/Tools/ReactionReport.cjs --duel pilotLapses duelFinal
~~~

#### 이전 버전의 입력 조건 비교

기체별 상성 비교표(로컬 REACTION-MATCHUPS.html)와 반응 지연 및 회피 실수 보고서(로컬 REACTION-MATCHUPS.md)는 입력 조건에 따른 차이를 보여 준다. 비교표의 칸은 기함 격파 / 조우 횟수이며, 전체 성공률은 대기권 진입까지를 센다. 조종기에만 입력 필터를 씌우며 게임의 시간, 적 편성, 공격 예고와 피해 판정은 바꾸지 않는다.

- Instant는 기존 자동 조종이다. 아래 비교는 같은 게임 버전의 hunterWings와 hunterWings2를 즉시 반응 기준으로 재사용한다.
- Delayed는 구역 첫 교전, 기함 예고와 접근 탄막에 12~20프레임의 반응 지연을 준다. 탄막의 대응 가능 시각은 적탄이 4단위 이내로 다가올 때 결정한다. 자동 조종은 기존대로 2단위 이내에서 방어 또는 측면 회피를 시도한다.
- Lapses는 위 조건에 더해 기함 예고별 10% 확률로 남은 약 0.2초에 회피를 시작하며, 접근 탄막별 10% 확률로 방어 및 측면 회피를 생략한다. 피격을 강제로 일으키지 않는다. 새 교전 시작 시와 회피 대응 외의 조준과 기술 등은 기존 조종기를 유지한다.

~~~powershell
./UnitySlice/Tools/Check.ps1 -Balance pilotDelayed -Samples 2 -FirstSeed 100 -Response Delayed
./UnitySlice/Tools/Check.ps1 -Balance pilotDelayed2 -Samples 2 -FirstSeed 1000 -Response Delayed
./UnitySlice/Tools/Check.ps1 -Balance pilotLapses -Samples 2 -FirstSeed 100 -Response Lapses
./UnitySlice/Tools/Check.ps1 -Balance pilotLapses2 -Samples 2 -FirstSeed 1000 -Response Lapses
node UnitySlice/Tools/ReactionReport.cjs hunterWings
~~~

G·H·L형의 추적자 생존 검증(로컬 HUNTER-BALANCE.md)은 A형 돌파와 항로 보상을 조정한 버전을 기준으로 한다. 해당 버전에서는 세 효과 모두 추적자 전용이었다. 현재 L형은 모든 난이도에서 발동한다. 적 탄환, 선체 충돌, 파편에 적용된다. 범위 공격은 피해를 그대로 주며 H형의 방어 횟수를 소모하지 않는다.

| 기체 | 발동 조건 | 효과 |
|---|---|---|
| G 밤제비 | 같은 적에게 0.12초 안에 쌍익 속사 두 발 명중 | 1.25초 동안 속력이 내부 기준 4를 초과할 때 피해 16% 감소. 감속하면 효과가 멈추고 남은 시간 안에 다시 가속하면 재개된다. |
| H 이음 | 주포 광선을 진행 방향 거리 8 초과에서 명중 | 3초 안의 첫 타격을 32% 완화한다. 다시 명중하면 1회분이 갱신된다. 보조 레이저는 기존 근접 방어만 발동시킨다. |
| L 자개 | 첫 명중부터 0.6초 안에 같은 유도 표적에 광편 세 발 명중 | 이후 1.5초 동안 피해 12% 감소. 다른 표적에 빗맞은 광편은 합산하지 않는다. |

~~~powershell
./UnitySlice/Tools/Check.ps1 -Balance hunterWings -Samples 2
./UnitySlice/Tools/Check.ps1 -Balance hunterWings2 -Samples 2 -FirstSeed 1000
node UnitySlice/Tools/FleetReport.cjs --hunter boostRoute boostRoute2 hunterWings hunterWings2
~~~

A형과 난이도별 항로 보상 검증(로컬 BOOST-BALANCE.md)은 보스 3종 조정 직후의 두 결과 파일과 비교한다. 같은 항로에서 정비소 경유와 3연속 전투를 나누어 시험한다. 기체별 각 난이도에서 경로당 48회, 합계 96회다.

- A형은 전방 돌파 중 표식을 남기면 가속이 끝난 뒤 0.9초간 탄막, 충돌, 파편 피해가 35% 줄어든다. 적이 없는 곳에서 가속하거나 옆으로 미끄러지면 발동하지 않는다. 범위 공격에는 적용되지 않는다.
- 당시 항해자 우주전에서 받는 피해는 정보상의 82%, 적 선체는 94%였다. 행성에 내려간 뒤에는 기존 난이도 수치를 사용한다.
- 검증용 CSV는 Library에 저장된다. 이전 결과가 없는 환경에서는 해당 버전에서 먼저 같은 시드로 실행해 기준 파일을 준비한다.

~~~powershell
./UnitySlice/Tools/Check.ps1 -Balance boostRoute -Samples 2
./UnitySlice/Tools/Check.ps1 -Balance boostRoute2 -Samples 2 -FirstSeed 1000
node UnitySlice/Tools/FleetReport.cjs --boost bossVerified bossVerified2 boostRoute boostRoute2
~~~

보스 3종과 H형 비교(로컬 BOSS-BALANCE.md)는 이전 연속 전투 및 정비소 조정판을 기준으로 한다. 시드 100과 1000에서 시작하는 두 묶음을 양쪽 버전에서 같은 방식으로 실행한다. 이전 버전의 finalFleet과 holdoutFleet을 먼저 보관해야 조정 전후를 대조할 수 있다.

~~~powershell
./UnitySlice/Tools/Check.ps1 -Balance bossVerified -Samples 2
./UnitySlice/Tools/Check.ps1 -Balance bossVerified2 -Samples 2 -FirstSeed 1000
node UnitySlice/Tools/FleetReport.cjs --boss finalFleet holdoutFleet bossVerified bossVerified2
~~~

- 이클립스는 정면 장갑을 강화했다. 근거리 돌파와 반격은 추가 장갑을 무시한다. 충돌 기본 피해는 항해자 18, 정보상 20, 추적자 23다.
- 시타델은 광역 포격을 피한 뒤 2.4초 안에 근접 공격하면 장갑 계산 전 피해가 25% 증가한다. 다음 공격 예고는 약점 안내보다 먼저 표시한다.
- 고대 관측기는 안전지대 이동 중 충돌 기본 피해를 18에서 16으로 낮췄다. 세 기함 모두 부스터로 근접 통과할 때 0.65초간 충돌 피해가 55% 감소한다. 범위 공격과 일반 탄막에는 이 효과가 없다.
- H형은 장거리 광선을 명중시키면 3초간 근접 방어가 강화된다. 적이 가까이 들어왔을 때 기체의 방어 수치가 30에서 72로 올라간다. 방어 수치는 피해 감소율과 구별한다.

기체별 밸런스 측정 결과(로컬 FLIGHT-BALANCE.md)에서 두 경로의 성공 횟수와 소요 시간을 확인할 수 있다. 같은 시드에서 한 구역만 갈라지고 다시 합류하는 항로를 사용한다. 각 버전에서 아래 첫 번째 명령의 결과 이름을 before, finalFleet로 구분해 저장한 후 추가 검증과 비교를 실행한다. CSV는 UnitySlice/Library에 임시 저장된다.

~~~powershell
./UnitySlice/Tools/Check.ps1 -Balance finalFleet -Samples 2
./UnitySlice/Tools/Check.ps1 -Balance holdoutFleet -Samples 2 -FirstSeed 1000
node UnitySlice/Tools/FleetReport.cjs before finalFleet holdoutFleet
~~~

- 기체 원화 또는 최종형 아틀라스가 변경되면 저장소 루트에서 `node UnitySlice/Tools/FlightMasks.cjs`를 실행한다. 기본형과 최종형 22개의 알파 마스크를 동일한 회전축으로 생성하고, Check.ps1이 3개 방향을 검사한다. 기함과의 물리적 접촉에는 근사 반경을 사용한다.
- `node UnitySlice/Tools/Film.cjs --fleet`는 무음 검증 빌드에서 타이틀부터 정상 입력을 진행한다. 격납고부터 A형을 선택하고 정보상 난이도로 출항해 기함을 파괴한 뒤 2.5초까지 저장한다. 고정 시드 102는 영상 검증 전용이다. 일반 게임의 출항은 매번 무작위다. 게임 내 60Hz 입력 두 번이 영상 한 프레임(30fps)에 대응한다.
