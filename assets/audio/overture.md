# 원점 궤도 타이틀 음악 〈Orbital Dawn〉

75 BPM, D단조, 16마디(51.2초). 타이틀에서는 피아노가 주제를 연주하고 저음 현악기와 호른을 거쳐 바이올린이 이어받는다. 슬로 항로를 열면 같은 마디에서 항로 준비용 반주로 전환한다. 타이틀의 기체 변경과 메뉴 이동은 음악의 음량에 영향을 주지 않는다.

## 녹음 출처

- 악기 37개는 [VS Chamber Orchestra Community Edition](https://github.com/sgossner/VSCO-2-CE/tree/440300901dfe9275fd84e0b7763af1f8443ae62e)의 [CC0 녹음](https://github.com/sgossner/VSCO-2-CE/blob/440300901dfe9275fd84e0b7763af1f8443ae62e/LICENSE)을 사용했다. 녹음은 Sam Gossner와 Simon Dalzell, 샘플 편집은 Elan Hickler/Soundemote가 담당했다.
- 기체 선택과 메뉴 조작은 [기존 현장 녹음](field-recordings.md)의 금속관, 철판, 사슬, 막대, 샌드백 소리를 잘라 가공하고 합성음과 함께 사용한다.

## 다시 빌드하기

Node.js와 libopus 인코더가 포함된 FFmpeg가 필요하다. 필요하면 FFMPEG 환경 변수에 실행 파일 경로를 넣는다. 게임은 완성된 Ogg 파일만 읽는다.

1. tools/orbit-samples.json의 revision에 해당하는 저장소에서 files에 나열된 WAV를 같은 폴더에 원래 파일명으로 모은다. 각 값은 파일 크기(바이트)다.
2. 프로젝트 루트에서 `node tools/render-overture.cjs <WAV폴더>`를 실행하면 orbital-dawn.ogg가 생성된다.
3. `node tools/render-departure.cjs hardware`는 field-recordings.ogg를 읽어 타이틀과 항로 선택용 nav-brass.ogg를 만든다. 슬롯 순서는 departure-audio.js와 일치해야 한다.
