# 슬로 채광 드릴과 시료 채집기

편집 원본은 `slo-borer.blend`와 `slo-collector.blend`다. Blender에서 수정한 뒤 해당 파일의 명령으로 웹용 데이터를 갱신한다.

```powershell
& 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe' --background assets/borer/slo-borer.blend --python-exit-code 1 --python tools/export_borer.py
& 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe' --background assets/borer/slo-collector.blend --python-exit-code 1 --python tools/export_borer.py
```

`tools/model_borer.py`와 `tools/model_collector.py`는 원본부터 다시 만든다. 수작업으로 편집한 파일을 덮어쓰므로 재출력할 때는 위 명령을 쓴다. 두 도구의 손잡이 치수와 재질은 `tools/field_mesh.py`에서 함께 관리한다.

## 조립 기준

모델의 +X는 전방, +Y는 오른쪽, +Z는 위쪽이다. 길이 단위는 m이며 각 메시의 로컬 좌표만 내보낸다. 오브젝트의 `borer` 속성이 게임 부품 이름이다.

| 부품 | 기준점과 움직임 |
|---|---|
| drive | 주 손잡이 바로 위 모터 축이 원점이다. 몸체와 양쪽 손잡이는 함께 움직인다. |
| right, left | 손잡이 중심에 놓는다. 손마다 검지부터 새끼손가락, 엄지 순으로 손가락당 세 관절을 사용한다. |
| trigger | 오른손 검지의 굽힘에 맞춰 +X 방향으로 놓인 방아쇠를 최대 11 mm 당긴다. |
| cuff | 양팔 공용 1인칭 소매다. +X 축 0.30 m가 팔꿈치부터 손목까지의 기준 길이다. |
| feed0…2, seal0…2 | 축의 노출 길이만 바꾼다. 끝단의 잠금 링은 각각 고정 크기를 유지한다. |
| cutter | 최전방 끝점이 원점이다. 광맥과 맞닿은 지점을 중심으로 +X 축 회전을 적용한다. |
| fan | 드릴 본체 뒤의 고정 보호대 안에서 절삭축과 같은 각도로 회전한다. |

`field-kit.js`가 회전 속도와 각도를 누적한다. `borer.js`는 손잡이 기준의 관절 위치와 Blender 정점 가중치를 사용해 손가락과 관절 보호대를 함께 굽힌다. 손목 연결부와 손바닥은 고정한다. 손가락마다 힘이 들어가는 시점이 다르며, 연속 채굴 도중에는 절삭 충격마다 손을 다시 펴지 않는다.

`surveyor.js`는 절삭점에 드릴 끝을 맞추고 회전 진동과 절삭 충격에 맞춰 양팔 자세를 계산한다. 충격은 본체에서 손목, 팔꿈치로 순차적으로 전달된다. WebGL에서는 양손 정점만 갱신하고 다른 부품의 버퍼는 재사용한다. 금속 반사와 장갑 조직은 `graphics.js`의 표면 번호 11.53~11.98에서 처리한다.

## 채집기

Blender의 `siphon`과 `compressor` 컬렉션을 번갈아 켜서 두 모듈을 확인한다. 드릴의 양손과 방아쇠는 웹에서 공용으로 조립한다. 전면 연결점은 액체 모듈에서 +X 0.559 m, 기체 모듈에서 +X 0.545 m다.

| 부품 | 동작 |
|---|---|
| manifold, dial | 공용 본체와 후면 지침이다. 지침은 현재 용기 충전율을 240도 구간으로 표시한다. |
| siphon, piston, hose, inlet | 왕복 펌프가 작동하고 호스가 물길까지 펼쳐진다. 호스 한 마디는 60 mm다. |
| compressor, impeller | 포집량에 따라 회전이 빨라지고 밸브가 닫힌 뒤 서서히 멈춘다. |
| 각 모듈의 Level, Float | 충전율에 맞춰 표시창 길이와 경계 링의 위치가 달라진다. |

슬로에서 4번으로 채집기를 선택하고 물길 또는 분출구 근처에서 F를 길게 누른다. V로 시점을 바꿔도 채집량과 손잡이 위치가 유지된다. 밸브, 회전각, 용기 충전율은 게임에서 계산하며 관절의 반응은 그 값에 맞춰 연출한다.

회귀 검증은 `node --test tests/field-survey.cjs tests/eva.cjs tests/crew-suit.cjs`로 실행한다.
