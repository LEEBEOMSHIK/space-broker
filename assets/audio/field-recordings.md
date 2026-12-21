# 슬로 강둑 전투용 현장 녹음

Freesound의 각 상세 페이지가 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)으로 표시한 녹음 19개를 사용했다. HQ MP3 미리듣기에서 휘두름과 충돌 소리 30개를 잘라 저역 잡음을 줄이고 음량과 잔향을 다듬은 후 모노 48 kHz Ogg Opus로 묶었다. 원본 파일은 저장소에 포함하지 않는다.

| ID | 원본 | 녹음자 | 사용한 MP3의 SHA-256 앞 16자리 |
|---|---|---|---|
| 612081 | [Metal hit 01](https://freesound.org/people/xkeril/sounds/612081/) | xkeril | 8486bac4846b47cc |
| 321481 | [Metal Hit Clang](https://freesound.org/people/dslrguide/sounds/321481/) | dslrguide | b07ee6df5f5f11dc |
| 784152 | [Metal Plate Hit 1](https://freesound.org/people/loganzsound/sounds/784152/) | loganzsound | 9c7043275635db19 |
| 735633 | [Glass bottle shatter 1](https://freesound.org/people/Sanderboah/sounds/735633/) | Sanderboah | 880f42f1eeeb8878 |
| 273647 | [Glass Bottle Shatter.wav](https://freesound.org/people/qyxs/sounds/273647/) | qyxs | 96d4402126f4b615 |
| 607910 | [Glass Bottle Breaking](https://freesound.org/people/IENBA/sounds/607910/) | IENBA | 4e77321c531618e1 |
| 108265 | [ChainsRattling.aif](https://freesound.org/people/klakmart/sounds/108265/) | klakmart | 02c630d6f65115c0 |
| 512243 | [Rock Smash](https://freesound.org/people/NeoSpica/sounds/512243/) | NeoSpica | 1626b73acf51ed2d |
| 711657 | [Stone crash](https://freesound.org/people/discofield/sounds/711657/) | discofield | 91cca28a4c4a9eae |
| 350750 | [stonehit1.wav](https://freesound.org/people/aerror/sounds/350750/) | aerror | 3395dc9a8b8c554d |
| 271170 | [Hollow Metal Pipe Hits](https://freesound.org/people/Zott820/sounds/271170/) | Zott820 | 8fb13a9e6a30b65f |
| 870774 | [Hit Sheet metal with Hammer, Vari Speed](https://freesound.org/people/CHallSmith/sounds/870774/) | CHallSmith | 530a7d1269a36f79 |
| 679391 | [wet thwack](https://freesound.org/people/adviseme333/sounds/679391/) | adviseme333 | c77e395110949f0a |
| 511645 | [waterslap2alt.wav](https://freesound.org/people/profquad/sounds/511645/) | profquad | efb8604b937a1bd3 |
| 495117 | [Wet Splat 2.mp3](https://freesound.org/people/nebulasnails/sounds/495117/) | nebulasnails | 7d46e327cd6a44c1 |
| 802462 | [Stick - Whoosh 4 (typical stick swing)](https://freesound.org/people/Sadiquecat/sounds/802462/) | Sadiquecat | ed0b63797f43b8c8 |
| 802451 | [Stick - Whoosh 1](https://freesound.org/people/Sadiquecat/sounds/802451/) | Sadiquecat | 678865b02d0be8dd |
| 802463 | [Stick - Whoosh 5](https://freesound.org/people/Sadiquecat/sounds/802463/) | Sadiquecat | 779043e1bf128b4f |
| 378360 | [hitting boxing sack](https://freesound.org/people/13GPanska_Lakota_Jan/sounds/378360/) | 13GPanska_Lakota_Jan | 987d7823a55e52d5 |

## 재생 및 빌드

게임은 금속관, 철판, 금속 충돌, 사슬, 유리, 돌, 돌 파편, 젖은 천, 막대가 바람을 가르는 소리, 샌드백 순으로 각 0.75초씩 세 구간을 읽는다. 같은 재질은 세 소리를 한 번씩 섞어 재생하며 한 묶음이 끝나도 직전 소리는 피한다. 녹음을 디코딩하지 못하면 합성 잡음과 짧은 저음으로 충돌을 표현한다.

재생에 필요한 파일은 field-recordings.ogg 하나다. 편집을 다시 할 때는 표의 원본 페이지에 표시된 HQ MP3를 ID.mp3 형식으로 한 폴더에 준비하고 프로젝트 루트에서 다음 명령을 실행한다. 빌드에는 Node.js와 libopus를 지원하는 FFmpeg가 필요하다.

    node tools/build-contact-bank.cjs <원본폴더> [ffmpeg경로]
