# 슬로 지형과 전도성 광맥

원본은 `slo-geology.blend`에 있다. Blender 5.2에서 편집한 뒤 파일을 저장하고 저장소 루트에서 다음 명령을 실행한다.

```powershell
& 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe' --background assets/geology/slo-geology.blend --python-exit-code 1 --python tools/export_geology.py
```

`tools/model_geology.py`는 처음부터 모델을 다시 만들 때만 사용한다. 실행하면 수작업으로 수정한 Blender 파일을 덮어쓴다.

- `geology` 속성이 붙은 오브젝트를 로컬 좌표로 내보낸다. 작업대에서 보기 좋게 배치한 각 오브젝트의 위치는 게임에 반영되지 않는다.
- `terrace`의 정점 간격은 4 m이며 48 m마다 양쪽 경계가 맞물린다. `planet.js`가 삼각형 높이를 보간하고 기존 착륙지와 수로에 가까워질수록 변위를 줄인다.
- `stack`과 `chip`은 수평 반경과 높이가 각각 1이 되도록 맞춘다. `scree`는 강둑 표면에 맞추는 잔돌 무리다. 구역 바깥쪽 암석은 가벼운 조각을 조합해 그린다.
- `veinBed`와 `spire0`부터 `spire8`까지는 원점을 공유한다. 광맥 전체가 하나의 채광 대상이고 파쇄 순간부터 각 결정 무리가 따로 움직인다.
- 웹은 Blender 재질의 `rgb`와 `surface` 속성을 읽는다. 사암, 모암, 결정, 결정 끝, 금속맥의 조명과 미세한 표면 결은 `graphics.js`에서 처리한다. Unity 이식 시 이 표현은 별도 셰이더 작업이 필요하다.

내보낸 뒤 `node --test tests/field-survey.cjs tests/settlement.cjs`로 채광과 마을 동선을 확인한다.
