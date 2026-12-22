# 출항 전 기체 원화

게임의 `assets/orbit/broker-hulls.png`를 참조해 내장 이미지 생성 도구로 한 번에 한 기체씩 투명 배경 PNG로 제작했다. 기체 코드는 기존 게임 순서와 같다. 원화는 `assets/orbit/portraits/<기체 코드>.png`에 있으며 추진구는 `broker-art.js`의 jets에 원본 픽셀 좌표로 기록한다. 전투 판정은 기존 아틀라스를 사용한다.

## 생성 지시문

아래 공통 문안의 INDEX에 각 기체 설명을 넣었다.

The reference is the existing ship sheet of our original game. Repaint ONLY the single spacecraft at INDEX into one new highly detailed standalone high resolution playable sprite for the ship select screen. Use this ship's exact identity, planform proportions, silhouette, color scheme and details as the strict model sheet. Portrait or square framing fitted to this particular ship. Draw the entire craft centered with a small clear margin around every extremity. Nose UP at 12 o'clock and engine outlets DOWN at 6 o'clock, perfectly straight overhead orthographic dorsal view looking down, no perspective, no tilt or foreshortening. Beautiful hard surface aerospace concept rendering with crisp precise fine panel seams, recessed mechanisms, reflective dark cockpit glazing, machined details, subtly worn PBR paint, small highlights and self-shadowing. Strong readable shapes, elegant restraint. Warm studio key from upper left, cool bounced edge light. True transparent alpha background with clean cutout silhouette and clear negative spaces. Engines off, no trails, no exterior glow, no backdrop or floor shadow, no stars, no typography, no labels, no additional objects, no grid or collage. Single ship.

- A · row 1 column 1, the extremely pointed slender ivory high-speed white dart with a single narrow crimson center stripe, long dark canopy and two very long swept needle outriggers curving down and out to two sharp prongs. Match its slender swept silhouette.
- B · row 1 column 2, mint jade and warm antique brass crescent-shaped observatory ship. Two curling crescent horns point straight up at their tips, a central raised black glass cockpit, circular golden dish at the base, open sky between the horns and canopy.
- C · row 1 column 3, the off-white and burnt orange compact rounded rocket, a very large dark glazed canopy and two cylindrical side booster engines painted orange, two rocket exhausts at its base, no wings.
- D · row 1 column 4, the industrial ochre-yellow salvage tug. Open mechanical U-shaped fork with two long parallel industrial prongs up, a thick steel cable winch crossing the open gap, heavy twin rear engines at bottom and worn yellow paint.
- F · row 2 column 1, the ancient violet metallic four-pointed alien spaceship with a brilliant round violet glass energy orb in its very center, dark purple and gilded armor, long narrow lance prow above, curved membranes, two backswept side claws, one pointed tail.
- G · row 2 column 2, the dark charcoal stealth interceptor, very broad flat angular flying delta wing, a raised central spine extending into an aft point, subtle amber-gold illuminated slots along the double concave trailing edge.
- H · row 2 column 3, the asymmetric long-range observer. Exactly two dissimilar parallel bodies arranged like a letter H with one narrow horizontal mechanical connector: LEFT a long ivory and oxblood red sleek pointed fuselage with black canopy, RIGHT a narrower, slightly shorter copper and brass tubular telescope nacelle with round turquoise glass lens facing the viewer on the front end and turbine at base. Nothing between them except the thin single horizontal bridge.
- I · row 2 column 4, squat pear-shaped cream and sea-green spaceship with a prominent faceted honeycomb amber glass dome in the bow, antique copper inlay, a circular brass hub and two splayed small round side engines on its low flanks.
- J · row 3 column 1, butterfly sail vessel, four large translucent lavender opalescent triangular membranous sail wings with gold spars, tiny narrow brass spindle fuselage, exactly like the original ship. The four mechanical sails are distinct, no organic insect.
- K · row 3 column 2, the scarlet racing fighter with a very long needle bow. Crimson enamel, gold seams, a narrow black tinted glass cockpit, two small separate swept red side fins and single large central turbine at bottom.
- L · row 3 column 3, the white mother-of-pearl shell ship, fan of many scalloped nacre sail segments edged in fine gold foil swept around a narrow central hull with a teardrop emerald-green canopy on top, matching the elegant shell reference.

## 대원 선택 화면

`node tools/bake-eva-materials.cjs --inspection`으로 4096×4096 재질을 다시 만들 수 있다. finish는 직물 색과 거칠기, 산화 흔적을, detail은 노멀과 긁힘을 담는다. 기존 전투 리그에 장비를 장착한 뒤에만 곡면의 삼각형을 분할한다. 회전할 때는 같은 메시를 유지한다. 선택 화면을 떠날 때 추가 버퍼와 텍스처를 해제한다.
