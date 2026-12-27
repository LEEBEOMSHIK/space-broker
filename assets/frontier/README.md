# 정착지와 탐사 설비

`frontier.blend`에는 31개 모델이 들어 있다. 한 기계의 움직이는 부품과 상태별 외형도 각각 별도 모델이다. Blender에서 오브젝트를 늘어놓은 위치는 검토용이다. 게임은 미터 단위로 각 메시의 로컬 원점을 읽고 지형 또는 손 위치에 맞춰 배치한다.

| 용도 | 모델 이름 |
|---|---|
| 네브 급수 | intake, westOff, westOn, filterHead, tapBarrel |
| 숙소와 작업 설비 | shelter, heat, weather, anemometer, stock, filterTray |
| 운반과 거래 | pail, bail, meter, parcel, lineCoil, ledger, roofNeve, roofTal |
| 슬로와 폐허 | cistern, rotor, relay, vault, dataLive, dataRead |
| 현장 탐사 | surveyMast, satellite, rawStone, rawMineral, drone, droneDown |

## 수정과 내보내기

Blender 5.2에서 원본을 수정한 뒤 저장한다. 오브젝트의 사용자 속성 `slot`과 원점을 유지한다. 물통은 바닥 중앙, 풍속계 날개는 축 중앙, 서랍은 손잡이 중심이 기준이다. 개별 부품을 추가할 때 해당 메시 아래에 자식으로 두면 내보낼 때 합쳐진다. 프로젝트 루트에서 다음 명령으로 변경한 모델을 내보낸다.

```powershell
& 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe' -b assets/frontier/frontier.blend --python-exit-code 1 -P tools/export_slo_carrier.py
node --test tests/world-assets.cjs tests/settlement.cjs
```

`tools/model_frontier.py`는 전체 카탈로그를 처음부터 다시 생성한다. 이 스크립트를 실행하면 수작업으로 편집한 원본과 GLB를 덮어쓰므로 모델 생성 코드를 바꿀 때만 사용한다.

웹에서는 `WorldAssets.prepareFrontier()`가 GLB의 재질과 메시를 읽는다. `props` 그룹으로 같은 이름의 모델을 등록하면 해당 부품만 교체할 수 있다. 파일 로딩 중이거나 로드에 실패하면 기존 모델을 사용한다. 금속의 결, 표면 마모, 설원에 닿는 그림자는 웹 셰이더가 처리하므로 다른 엔진에서는 해당 효과를 별도로 설정해야 한다.
