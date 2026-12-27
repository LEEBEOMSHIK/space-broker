// Stage, implementation, acceptance evidence, exact web sources and test suites.
// Regenerate explicitly. --check is read-only and catches changes to both coverage and implementation.
const fs=require('fs'), path=require('path'), crypto=require('crypto')
const base=path.resolve(__dirname,'../..')
const read=f=>fs.readFileSync(path.join(base,f),'utf8').replace(/\r\n/g,'\n')
const digest=s=>crypto.createHash('sha256').update(s).digest('hex').slice(0,16)
const specs=[
[1,'항로 생성과 출구','적용','Passage SpaceWar FleetDisplay','7~10개 구역, 중계기 탐지, 경로별 보상, 정비와 연속 전투, 직접 출구 진입, 기함 격파 후 진입','slo-route route-chart route-chart.css','slo-route'],
[1,'기체 선택과 성능','부분','Expedition FleetDisplay OrbitCatalog','11종 출격과 저장, 원화와 최종 실루엣. 해금 경제 및 세부 구동부 확인 필요','flight-craft broker-art vessel','flight-craft'],
[1,'주 무장과 반격','부분','SpaceWar FlightSystems Voyage','11종 주 공격, H 능력, Z/X 측면 회피, C 정면 방어와 반격. 개별 패시브와 충전 분기 수치 대조','hybrid orbit-feedback','hybrid-flight'],
[1,'기함과 중형함','부분','SpaceWar FleetDisplay','이클립스 측면, 시타델 거리, 관측기 이동. 2단계와 최종 공세 확인, 기함 장갑의 동시 타격 완화, 연속 안전 구역 실패 시 피해 증가. 세부 패턴과 부위 파괴 대조','flagships','flagships'],
[1,'기체 충돌','부분','FlightSystems Voyage','기본형과 최종형 22개 알파 마스크, 탄과 파편의 이동 경로 검사. 가동 장갑판과 기함 접촉부 정밀 판정은 추가 대조','hull-contact','hull-contact'],
[1,'파편대와 인양','부분','Salvage','소형과 대형 충돌, 파쇄, 회수. 대형 분열과 성분별 분리 및 인양 조사 확인','debris','debris-field'],
[1,'개조와 공용 무장','부분','Logbook Passage SpaceWar','열선, Q 표적 지정 미사일, Y 자동 전환, 보조 광선, 반응 장갑, 정거장 강화. 모듈별 독립 단계와 슬롯 대조','ship-modules',''],
[1,'비행 조작과 항법','부분','BrokerGame Voyage','2D 관성, 감속, 조준, 부스트. 조향 전환과 신호 이탈, 2.5D와 3D 실험 모드는 별도 보존','flight navigation spatial route-survey','navigation'],
[1,'우주 HUD와 음향','부분','Overlay FleetDisplay BrokerGame','전투 HUD, DPS, 패턴 예고, 무장별 샘플. 튜토리얼, 소리 변주 및 입력별 표시 확인','orbit-audio combat-rate combat-hud.css astrolabe.css','orbit-audio astrolabe'],
[1,'강하와 재이륙','부분','Voyage Shore','진입과 상승, 기수와 공기 저항, 강하 궤적, 개별 기체의 3D 외형 대조','topdown-entry approach-chart atmosphere lander','manual-flight ramp-framing'],
[2,'행성 지형과 발견 지도','부분','Shore Voyage','슬로 200×200m, 외곽 폐허, 미지 지역 가림, 재방문 기록, 기후별 환경','planet world world-assets field-environment field-weather field-atmosphere surface-chart','surface-chart world-assets field-atmosphere'],
[2,'구역과 봉쇄','부분','Voyage','필수 3곳, 선택 2곳, 접근 개전, 보상 회수 후 해제, 재도전과 부활','slo-patrol battlefields frontier frontier-ui frontier.css zone-guide','slo-patrol battlefields frontier'],
[2,'군집과 행성 보스','부분','Logbook Voyage','기체와 액체, 광물별 행동, 중보스, 적응형 최종 보스, 예고 시간과 개체 수 비교','gas-defense gas-forms bank-swarm bank-events bank-fx','gas-defense slo-response'],
[2,'하선 준비와 HUD','부분','Overlay','선내 장비 준비, 보호막 우선, 탄약, 산소, 환경, 시야, 가림 실루엣, 지상 음향','bank-cabin bank-audio cabin-finish slo-soundtrack surface-hud surface-hud.css surface-dials surface-dials.css gear-hud voyage-loadout voyage-loadout.css','slo-soundtrack voyage-loadout'],
[3,'전문가와 의상','부분','MoraMotion Shore PanelPhysics','모라 외 7인, 체형, 스키닝, 소매와 옷자락, 전용 이동과 급정지, 우주복 단계','field-crew crew-art crew-hud crew-suit crew.css specialist-art suit-room field-run','cloth crew-stride crew-suit eva field-crew sprint stride suit-room'],
[3,'전용 무기와 콤보','부분','Voyage MoraMotion','16종 그립과 모션, 양방향 연계, 고유기와 궁극기, +3, 상자, 보급, 연습장','personal-arms personal-fx personal-models personal-rig field-kit bank-practice bank-practice.css','field-arms personal-arms link-guide'],
[4,'채집과 정보 분석','부분','Voyage','광물, 액체, 기체 모듈, 원시료와 관측값, 분석, 기지와 물통, 도구별 손동작','borer surveyor slo-survey bank-signals','field-survey'],
[4,'주민과 정착지','대기','','자율 이동과 장애물 회피, 물 운반, 시장 거래, 피난, 폐허 재탐사','river-village slo-settlement slo-carrier-model carrier-trial','settlement village-motion'],
[4,'거래와 교신','부분','Chart Logbook','현지 거래와 보류, 정보별 1회 판매, 교신 로그, 수요와 행성 위기, 재방문','broker markets conversation slo-status slo-status.css','merchant'],
[4,'탈것과 탐사선','대기','','화물차, 경량차, 적재, 서스펜션, 무인기 3종, 카메라와 원격 체류','crawler trike scout-probes probe-surface','crawler trike scout-probes probe-surface'],
[5,'정거장과 장기 성장','부분','Bridge Logbook','정거장 보행, 주민, 탑승, 귀환 정산, 계좌, 작업, 해금, 연구 예약과 다회차 성장','station-account station-deck station-lab station-orders station-shift station-works station-works.css','station-account station-deck station-departure station-return'],
[5,'항해와 계약','부분','Expedition Logbook','난이도 3종, 위험 계약, 보상 선택, 실패와 재출발, 항해 종료 선택과 장기 목표','expedition expedition.css contracts risk-menu risk-menu.css voyage voyage-instruments cycle.css','contracts expedition expedition-arcs voyage'],
[5,'장거리 항해와 결말','부분','EarthFilm Logbook Chart','슬로, 네브, 탈, 기록 정렬, 개발, 웜홀, 지구 판매와 방문 두 결말, 엔딩 이후 기록','deep-display deep-space deep-space.css epilogue epilogue.css','deep-space'],
[6,'타이틀과 가이드','부분','Bridge Expedition','프롤로그와 의뢰, 실제 상황별 반복 가이드, 재생 정지, 변경 키 반영','first-voyage first-voyage.css intro intro.css departure-audio voyage-guide','departure-audio voyage-guide'],
[6,'설정과 출시 대응','부분','BrokerGame Expedition','저장 복원, 해상도, 언어별 문구, 입력 재할당, 패드, 오디오 버스, 접근성, 그래픽','index.html prototype.css graphics locales settings settings.css pilot-input','expedition-storage input-bindings locales runtime-assets'],
[6,'제작 도구','별도','StoryCheck SliceCheck VoyageFilm','무음 검증, 녹화 검증과 보존. 웹 자동화는 웹에 유지','', 'playtest-retention playtest-video test-browser']
]
const words=s=>s.split(' ').filter(Boolean)
const sources=fs.readdirSync(base).filter(n=>/\.(?:js|html|css|mjs)$/.test(n))
const suites=fs.readdirSync(path.join(base,'tests')).filter(n=>/\.[cm]?js$/.test(n)).map(n=>'tests/'+n)
let index=[],overview=[],checks=[],mapped=new Set(),last=0,count=0
for(const [stage,name,status,unity,rule,modules,tests] of specs){
    if(last!==stage){last=stage;count=0}
    let id=stage+'-'+String(++count).padStart(2,'0')
    let links=words(unity).map(n=>{read('UnitySlice/Assets/'+n+'.cs');return '['+n+'](Assets/'+n+'.cs)'}).join(' · ')
    overview.push('|'+[id,name,status,links||'—',rule].join('|')+'|')
    for(const f of [...words(modules).map(n=>n.includes('.')?n:n+'.js'),...words(tests).map(n=>'tests/'+n+'.cjs')]){
        if(mapped.has(f))throw Error('duplicate '+f)
        mapped.add(f)
        const src=read(f),lines=src.split('\n')
        index.push('|'+id+'|['+f+'](../'+f+')|'+digest(src)+'|')
        if(f.startsWith('tests/'))for(const m of src.matchAll(/\btest\s*\(/g)){
            const line=src.slice(0,m.index).split('\n').length
            const title=lines[line-1].trim().replace(/^.*?test\s*\(/,'').replace(/,\s*(async\s*)?\(.*$/,'').replace(/[|<>]/g,c=>'&#'+c.charCodeAt(0)+';')
            checks.push('|'+id+'|['+f.substring(6)+' · '+line+'](../'+f+'#L'+line+')|'+title+'|')
        }
    }
}
const missing=[...sources,...suites].filter(f=>!mapped.has(f))
if(missing.length)throw Error('Assign a stage before refreshing: '+missing.join(', '))
const doc=['# 웹에서 Unity로 이식하는 기능 목록','',
'웹 실행 소스 '+sources.length+'개와 검증 파일 '+suites.length+'개를 단계별로 연결했다. 아래 '+checks.length+'개는 웹 테스트 선언 위치다. 반복 생성되는 테스트를 한 줄로 집계하며 Unity 통과 수와 구분한다.','',
'순서는 1 우주전 → 2 행성 전투 → 3 캐릭터 → 4 탐사와 사회 → 5 장기 성장 → 6 출시 대응이다. 적용은 해당 행의 기준을 구현한 상태, 부분은 축소 구현 또는 추가 대조가 필요한 상태다. 대기는 미연결, 별도는 웹 제작 도구다. 데이터만 들어온 항목은 구현으로 세지 않는다.','',
'Tools/Parity.cjs의 specs에서 단계와 상태, 남은 대조 기준을 관리한다. 저장소 루트에서 `node UnitySlice/Tools/Parity.cjs --check`로 변경을 찾고, 웹 변경분을 검토한 뒤 같은 명령에서 --check를 빼고 갱신한다. 미분류 파일이나 중복은 갱신을 차단한다.','',
'|번호|기능|상태|Unity 연결|동작 기준과 대조 범위|','|---|---|---|---|---|',...overview,'','## 소스 기준선','','|번호|웹 파일|SHA-256 앞 16자리|','|---|---|---|',...index,'','## 웹 동작별 검증 목록','','|번호|원본 위치|웹에서 검증하는 동작|','|---|---|---|',...checks,''].join('\n')
if(process.argv.includes('--check')){
    if(read('UnitySlice/PORTING.md')!==doc)throw Error('Review the web changes and refresh PORTING.md')
}else fs.writeFileSync(path.join(base,'UnitySlice/PORTING.md'),doc)
console.log({sources:sources.length,suites:suites.length,declarations:checks.length,groups:specs.length})
