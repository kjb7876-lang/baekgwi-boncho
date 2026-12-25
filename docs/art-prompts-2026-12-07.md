# GPT 이미지 생성용 에셋 프롬프트 · 2026-12-07

몹(적) 위주로, 게임에 실제로 필요한 그림과 바로 붙여 넣을 수 있는 GPT 이미지 프롬프트를 정리했습니다. 이번 문서는 **그림 목록과 프롬프트만** 담았고, 코드 연결은 아직 하지 않았습니다. 그림이 생기면 아래 경로에 넣은 뒤 따로 연결 작업을 합니다.

## 0. 코드에서 확인한 사실

- 전장은 고정 900×350 좌표의 Canvas입니다(`src/battle.js` `W=900,H=350`). 휴대폰에서는 약 390×150으로 줄어 **일반 적 한 마리가 세로 약 30px**로 보입니다. PC 900px 폭·고해상도(DPR 2)에서는 약 140px입니다.
- 적은 오른쪽에서 나와 **왼쪽(약방)으로 걸어갑니다**. 아군은 왼쪽 진형에서 **오른쪽을 봅니다**.
- 적 크기 배율: 일반 1.0, 간부(elite) 1.2, 보스 1.47, 소환 잡몹 0.65. 기준점은 **발바닥 중앙**이고, 그림은 대략 위로 62단위·옆으로 ±25단위를 씁니다.
- 지금 적·아군은 모두 코드로 그린 먹선 실루엣이고 PNG/WebP 스프라이트는 하나도 없습니다. 위아래 흔들림(drift)과 기울임(flutter), 피격 번쩍임, 체력바, 간부 표식, 방어막 고리는 코드가 그리므로 **그림에 넣으면 안 됩니다**.
- 전장 배경 44장(`src/assets/fields/*.webp` 등)은 이미 다 있습니다. 화풍은 **한지 질감 위 수묵 담채, 채도가 낮은 회녹·황토색, 새벽빛**입니다. 이 문서의 스타일 문구는 그 배경과 맞추었습니다.

## 1~3 요약: 필요한 그림

| 순위 | 묶음 | 수 | 경로 | 내보내기 크기 |
| --- | --- | --- | --- | --- |
| 1 | 일반 질병귀 | 18 | `src/assets/sprites/foes/h01…h18-*.webp` | 192×192 |
| 1 | 서귀(처방 의뢰 적) | 6 | `src/assets/sprites/foes/seo-*.webp` | 192×192 |
| 1 | 순행 전용 적 | 5 | `src/assets/sprites/campaign/*.webp` | 192×192 |
| 1 | 보스 | 5 | `src/assets/sprites/foes/h20…h24-*.webp` | 288×288 |
| 1 | 백귀무당 3단계 | 3 | `src/assets/sprites/boss/mudang-1~3.webp` | 288×288 |
| 2 | 아군 병종 + 목사 | 9 | `src/assets/sprites/units/*.webp` | 192×192 |
| 3 | 약재 아이콘(선택) | 16 | `src/assets/herbs/*.webp` | 96×96 |

몹만 따지면 **37장**, 전부 합치면 62장입니다. 하루에 다 만들 필요는 없고 1순위 중에서도 **일반 질병귀 18종 → 보스 5종 → 백귀무당** 순서를 권합니다. 화면에 가장 자주, 가장 오래 보이는 순서입니다.

## 만드는 방법 (공통 규칙)

1. **생성은 1024×1024 정사각형**으로 하고, 원본 PNG는 컴퓨터에 보관하세요. 게임에는 제가 배경 제거·축소·WebP 변환을 해서 넣습니다. 단일 HTML에 그림이 base64로 들어가므로 작게 줄여야 합니다(일반 192px ≈ 장당 10~25KB 예상).
2. **투명 배경**을 요청하되, ChatGPT에서 투명 배경이 가끔 안 먹는다는 사용자 보고가 많습니다([OpenAI 커뮤니티](https://community.openai.com/t/having-trouble-getting-transparent-backgrounds-in-chatgpt-images/1380143)). 그래서 프롬프트마다 "안 되면 단색 #FF00FF 자홍색 배경"이라는 대안을 넣었습니다. 자홍색은 수묵 팔레트에 없는 색이라 제가 깔끔하게 지울 수 있습니다. 회색 체크무늬가 **그려진** 가짜 투명 배경이 나오면 다시 요청하세요.
3. **한 묶음은 한 대화창에서** 만드세요. 첫 그림이 마음에 들면 다음 요청에 `Keep exactly the same art style, line weight and palette as the previous image.` 를 앞에 붙이면 통일감이 올라갑니다. 기존 전장 그림(예: `src/assets/fields/hanyang-2.webp`)을 첨부하고 `Match the color palette and brush texture of the attached painting, but draw only the character.` 를 덧붙이는 것도 효과가 있습니다.
4. **작게 줄여 보고 고르세요.** 휴대폰에서는 30~40px로 보입니다. 후보를 40px로 줄였을 때 무엇인지 알아보기 힘들면 디테일이 아무리 좋아도 탈락입니다.
5. **애니메이션 프레임은 만들지 않는 것을 권합니다.** 지금 코드가 이미 흔들림·기울임·피격 효과를 주고 있고, GPT가 걷기 4프레임을 같은 캐릭터로 맞춰 줄 확률은 경험상 낮습니다(제 추정 20~40%, 직접 측정한 값은 아님). 정지 그림 1장 + 코드 애니메이션이 결과가 더 안정적입니다. 꼭 원하면 보스만 `Same character as the attached image, hit reaction pose` 식으로 편집 요청해 2번째 포즈를 만드세요.
6. **다른 게임·애니메이션 캐릭터를 흉내 내지 않도록** 프롬프트 끝에 "Original design" 문구를 넣었습니다. "○○ 스타일로" 같은 기존 작품 이름은 넣지 마세요.

아래 각 항목의 코드 블록을 **통째로 복사해 붙여 넣으면** 됩니다. 영어로 쓴 이유는 GPT 이미지가 영어 세부 지시를 더 정확히 따르는 편이라서이고, 한국 고유 사물(상여, 도롱이, 색동 등)은 로마자와 설명을 함께 적었습니다.

## 1. 적(몹) — 최우선

### 1-1. 일반 질병귀 18종 (`FOES`, horn 1–18)

전투에서 가장 자주 보이는 적입니다. 모두 '질병귀' 계열이라 **창백한 가면 + 먹빛 넝마 몸 + 주황빛 눈**을 공통 요소로 두고, 이름의 증상과 특성(trait)을 소품 하나로 표현했습니다.

#### h01 어혈귀

- 파일: `src/assets/sprites/foes/h01-eohyeol.webp` · 내보내기 192×192 WebP
- 메모: 특성: 높은 방어

```text
Subject: bruise-blood ghost: hunched body of ragged dark cloth, pale cracked mask with narrow orange-red eye slits, clotted dark red scab plates fused onto shoulders and chest like crude armor, two short bone horns. Heavy and slow, armored look.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #aa604f. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

#### h02 허로귀

- 파일: `src/assets/sprites/foes/h02-heoro.webp` · 내보내기 192×192 WebP
- 메모: 특성: 주변 강화

```text
Subject: exhaustion ghost: emaciated, stooped, ribs showing through a torn grey robe, pale long mask with sunken eye holes, clutching an empty wooden rice bowl, a faint ochre ring of haze around it that strengthens nearby ghosts.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #a68b68. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

#### h03 풍한귀

- 파일: `src/assets/sprites/foes/h03-punghan.webp` · 내보내기 192×192 WebP
- 메모: 특성: 빠른 이동

```text
Subject: wind-cold ghost: leaning far forward mid-sprint, tattered robes and hair streaming back in a cold gale, jagged frost-tinged crest on its head, thin pale mask, streaks of cold wind trailing behind.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #81a99b. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

#### h04 기허귀

- 파일: `src/assets/sprites/foes/h04-giheo.webp` · 내보내기 192×192 WebP
- 메모: 특성: 재생

```text
Subject: qi-draining ghost: half-translucent ink body, wisps of pale vapor being sucked into its open mask mouth, two bone horns, loose robe edges dissolving into mist (regenerates by draining energy).

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #9b986e. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

#### h05 혈허귀

- 파일: `src/assets/sprites/foes/h05-hyeolheo.webp` · 내보내기 192×192 WebP
- 메모: 특성: 방어막

```text
Subject: anemic ghost: very pale thin figure, wrapped in a translucent crimson-violet membrane veil that bulges around it like a shield bubble, hollow tired mask.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #a2768b. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

#### h06 담음귀

- 파일: `src/assets/sprites/foes/h06-dameum.webp` · 내보내기 192×192 WebP
- 메모: 특성: 원거리

```text
Subject: phlegm ghost: swollen throat sac, puffed cheeks under its mask, holding a cracked clay spittoon, spitting a glob of murky green phlegm forward (ranged attacker).

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #8a9e78. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

#### h07 습체귀

- 파일: `src/assets/sprites/foes/h07-seupche.webp` · 내보내기 192×192 WebP
- 메모: 특성: 분열 · 처치 시 작은 습체귀 2마리(같은 그림을 0.65배로 재사용)

```text
Subject: damp-stagnation ghost: short, wide, squat body of murky green ooze with mold spots, a small pale mask sunk into the top, droplets dripping, visibly about to split into two.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #86a573. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

#### h08 화열귀

- 파일: `src/assets/sprites/foes/h08-hwayeol.webp` · 내보내기 192×192 WebP
- 메모: 특성: 약방 돌격

```text
Subject: fever-fire ghost: charging posture with head lowered, body of charred black cloth with glowing ember cracks, small flames licking from shoulders, two bone horns, mask with burning eyes.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #c57f53. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

#### h09 불면귀

- 파일: `src/assets/sprites/foes/h09-bulmyeon.webp` · 내보내기 192×192 WebP
- 메모: 특성: 원거리 둔화

```text
Subject: insomnia nightmare ghost: drooping mask with heavy bloodshot eyelids, long sleeves, holding a dim paper lantern with a moth inside, purple sleep haze curling from the lantern (slows enemies from range).

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #9a85ab. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

#### h10 한리귀

- 파일: `src/assets/sprites/foes/h10-hanri.webp` · 내보내기 192×192 WebP
- 메모: 특성: 근접 냉기

```text
Subject: inner-cold ghost: crouched, frost-covered mask, icicles hanging from the sleeves and hem, breath of cold mist, pale blue-green rime on dark cloth.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #88b1b0. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

#### h11 안개도롱귀

- 파일: `src/assets/sprites/foes/h11-angae-dorong.webp` · 내보내기 192×192 WebP
- 메모: 특성: 원거리 둔화

```text
Subject: mist straw-raincoat ghost: wears a shaggy straw raincoat (doromi) and a wide conical straw hat, face hidden except a pale mask with glowing eyes, holding long thin fog needles, low mist around its legs.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #7d9e7c. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

#### h12 등잔도깨비

- 파일: `src/assets/sprites/foes/h12-deungjan-dokkaebi.webp` · 내보내기 192×192 WebP
- 메모: 특성: 주변 강화

```text
Subject: oil-lamp goblin of Korean folklore: stocky mischievous figure with a single short horn and wide grin mask, carrying a glowing clay oil lamp on a pole, warm golden glow that empowers the procession behind it.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #c39c59. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

#### h13 겹탈귀

- 파일: `src/assets/sprites/foes/h13-gyeoptal.webp` · 내보내기 192×192 WebP
- 메모: 특성: 방어막

```text
Subject: layered-mask ghost: several pale wooden masks stacked and overlapping on one head like scales, each with different expression, faint protective glow around the masks.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #b27c63. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

#### h14 매듭귀

- 파일: `src/assets/sprites/foes/h14-maedeup.webp` · 내보내기 192×192 WebP
- 메모: 특성: 빠른 접근

```text
Subject: knot ghost: body tightly bound in knotted reed rope and river grass, crouched low like an ambusher hiding in reeds, mask peeking from between the knots, long grasping arms.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #85946f. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

#### h15 빈섬귀

- 파일: `src/assets/sprites/foes/h15-binseom.webp` · 내보내기 192×192 WebP
- 메모: 특성: 재생

```text
Subject: empty grain-sack ghost: its body is a sagging, empty straw rice sack (seom) tied with rope, a pale mask stitched on top, loose grain husks falling out, slowly re-stuffing itself.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #b6a166. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

#### h16 문턱귀

- 파일: `src/assets/sprites/foes/h16-munteok.webp` · 내보내기 192×192 WebP
- 메모: 특성: 높은 방어

```text
Subject: threshold ghost: wears an old wooden lattice door panel strapped to its front as a shield-armor, iron hinges, pale mask peering over the top, heavy steps.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #ad8257. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

#### h17 깃발귀

- 파일: `src/assets/sprites/foes/h17-gitbal.webp` · 내보내기 192×192 WebP
- 메모: 특성: 성문 돌격

```text
Subject: war-banner ghost: carries a tall torn triangular war banner on a pole, leaning forward to charge the gate, ragged soldier-like cloth body, mask with a fierce look.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #739f97. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

#### h18 월식귀

- 파일: `src/assets/sprites/foes/h18-wolsik.webp` · 내보내기 192×192 WebP
- 메모: 특성: 방어막

```text
Subject: eclipse ghost: a dark crescent-moon halo floating behind its head forming a half-circle barrier, robe with a moon-shadow gradient, calm pale mask.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #9a8cb3. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

### 1-2. 서귀 6종 (처방 장부 의뢰용 적)

`src/rx-evidence.js`의 봉인 6종이 공식 처방 의뢰에 맞춰 만드는 적입니다. '서(書)'에서 착안해 **옛 의서의 종이·서판·두루마리**로 몸을 만든 계열로 묶었습니다.

#### 청풍 서귀

- 파일: `src/assets/sprites/foes/seo-cheongpung.webp` · 내보내기 192×192 WebP
- 메모: 특성: 빠른 이동

```text
Subject: book-page ghost of the wind: a body made of loose pages from an old bound medical book, pages fluttering back in a breeze, light and fast, small mask made of folded paper.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #8ebec2. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

#### 호벽 서귀

- 파일: `src/assets/sprites/foes/seo-hobyeok.webp` · 내보내기 192×192 WebP
- 메모: 특성: 높은 방어

```text
Subject: writing-tablet ghost: wears armor made of stacked wooden writing tablets and bamboo slips tied with cord, sturdy stance, folded paper mask.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #d0ac71. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

#### 천랑 서귀

- 파일: `src/assets/sprites/foes/seo-cheonrang.webp` · 내보내기 192×192 WebP
- 메모: 특성: 둔화 사격

```text
Subject: ink-mist wolf ghost: a wolf-headed paper spirit with a body of dripping ink wash, exhaling ink fog, shooting thin ink needles.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #93b78a. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

#### 연월 서귀

- 파일: `src/assets/sprites/foes/seo-yeonwol.webp` · 내보내기 192×192 WebP
- 메모: 특성: 방어막

```text
Subject: moon-halo scroll ghost: a half-unrolled hanging scroll as its body, a pale ring of moonlight halo around it like a barrier.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #bb9eac. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

#### 낙성 서귀

- 파일: `src/assets/sprites/foes/seo-nakseong.webp` · 내보내기 192×192 WebP
- 메모: 특성: 재생

```text
Subject: rewinding scroll ghost: body is a scroll that keeps rolling itself back up, loose bindings, falling star sparkles around it (regeneration).

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #89b4ad. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

#### 금성 서귀

- 파일: `src/assets/sprites/foes/seo-geumseong.webp` · 내보내기 192×192 WebP
- 메모: 특성: 성문 공격

```text
Subject: banner-of-pages ghost: carries a flag made of stitched book pages, charging forward at the gate, armor of folded paper.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #c18b72. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

### 1-3. 순행(캠페인) 전용 적 5종

`src/campaign/enemies.js`. 귀약수 3종은 실제 약재의 생김새를 살려야 감별 학습과 이어집니다. 생성 후 실제 약재 사진과 잎·뿌리 모양이 크게 어긋나지 않는지 확인하세요.

#### 인삼 귀약수

- 파일: `src/assets/sprites/campaign/gwiyaksu-insam.webp` · 내보내기 192×192 WebP

```text
Subject: possessed ginseng root creature: a pale tan ginseng root shaped like a small human with forked root legs and arms, a crown of green five-part ginseng leaves and a cluster of red berries on top, two dark angry eye marks, swaying.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #c1a779. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

#### 당귀 귀약수

- 파일: `src/assets/sprites/campaign/gwiyaksu-danggwi.webp` · 내보내기 192×192 WebP

```text
Subject: possessed angelica (danggwi) root creature: brownish-pink branching root body walking on root legs, three tall stems on top ending in small white umbrella-shaped flower clusters, two dark angry eye marks.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #ae7778. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

#### 황련 귀약수

- 파일: `src/assets/sprites/campaign/gwiyaksu-hwangryeon.webp` · 내보내기 192×192 WebP

```text
Subject: possessed coptis (hwangryeon) rhizome creature: knobby, bent, yellow-ochre rhizome body with many fine rootlets as legs, serrated dark green leaves on top, two dark angry eye marks.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #b59b49. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

#### 시근귀

- 파일: `src/assets/sprites/campaign/sigeun-gwi.webp` · 내보내기 192×192 WebP
- 메모: 특성: 빠름

```text
Subject: corpse-root ghoul: gaunt figure whose limbs are dark tangled roots, bone-colored skull-like face tilted forward, sprinting low, dirt falling from it.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #565d50. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

#### 뿌리 융합귀

- 파일: `src/assets/sprites/campaign/yunghap-gwi.webp` · 내보내기 192×192 WebP
- 메모: 특성: 처치 시 분열

```text
Subject: fused root ghoul: two root ghoul heads growing from one twisted body of tangled roots, bulky, one head larger than the other, cracks where it could split apart.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #555147. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

**간부귀(지역 지휘관)**: 허약귀·혈허귀·불면귀·열독귀·한궐귀·습담귀와 '당귀 귀약수', '나루 시근귀', '역참/향약 융합귀'는 코드에서 원본 적을 1.2배로 키우고 머리 위에 마름모 표식을 붙여 그립니다. 따로 그리지 않아도 됩니다. 꼭 구분하고 싶다면 원본 그림을 첨부하고 `Same creature as the attached image, commander version: add a tattered officer's sash and a bronze seal pendant, slightly larger and more menacing.` 로 변형하고 파일명 끝에 `-elite`를 붙이세요.

### 1-4. 보스 5종 (10웨이브마다)

화면에서 1.47배로 그려지므로 디테일을 조금 더 넣어도 됩니다. 그래도 실루엣이 먼저입니다.

#### h20 검은 상여

- 파일: `src/assets/sprites/foes/h20-geomeun-sangyeo.webp` · 내보내기 288×288 WebP
- 메모: 특성: 시귀 소환

```text
Subject: haunted black funeral bier (sangyeo): a long black wooden Korean funeral palanquin floating with no bearers, curved roof with dark red and ochre tassels and bells, a pale crying mask on the front, ghostly mourning cloth trailing, wisps summoning small ghosts.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #c08164. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 85% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

#### h21 혈괴대장

- 파일: `src/assets/sprites/foes/h21-hyeolgoe-daejang.webp` · 내보내기 288×288 WebP
- 메모: 특성: 방어와 돌진

```text
Subject: blood-clot general: massive broad warrior ghost in heavy armor of dark red scab plates, horned helmet-mask, lowered shoulders ready to charge, chunks of clotted blood.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #b95449. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 85% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

#### h22 한빙괴왕

- 파일: `src/assets/sprites/foes/h22-hanbing-goewang.webp` · 내보내기 288×288 WebP
- 메모: 특성: 아군 둔화

```text
Subject: frost ghost king: tall regal figure in long icy robes, crown of three jagged ice spikes, freezing mist pouring from its sleeves, pale blue-white mask with cold eyes.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #a1cbce. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 85% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

#### h23 구담귀모

- 파일: `src/assets/sprites/foes/h23-gudam-gwimo.webp` · 내보내기 288×288 WebP
- 메모: 특성: 새끼귀 분열

```text
Subject: mother of phlegm slimes: huge bloated matron of murky yellow-green ooze, several small slime offspring clinging to and dripping from her, a pale motherly mask, puddle-like hem.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #a4b472. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 85% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

#### h24 신사괴질대귀

- 파일: `src/assets/sprites/foes/h24-sinsa-goejil-daegwi.webp` · 내보내기 288×288 WebP
- 메모: 특성: 다단계 변이

```text
Subject: great plague ghost: towering mutated figure, left half smoldering with ember cracks and right half crusted with frost, three spiky crown horns, multiple masks fused on one head, sickly aura.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #c88573. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 85% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

### 1-5. 최종 보스 백귀무당 3단계

같은 인물이 3단계로 변하므로 **1단계를 먼저 만들고, 2·3단계는 1단계 이미지를 첨부한 상태에서 편집 요청**하세요. 따로 생성하면 얼굴·옷이 달라질 가능성이 높습니다.

#### 백귀무당 1단계 · 색동의 무당

- 파일: `src/assets/sprites/boss/mudang-1.webp` · 내보내기 288×288 WebP

```text
Subject: original ghost-shaman woman, final boss: wide dark plum chima skirt, short jeogori jacket with saekdong rainbow-striped sleeves (teal, mustard, red), many small brass bells hanging, holding a folded ritual fan, long black hair, pale face with unsettling calm smile, summoning gesture.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #cb7672. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 85% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

#### 백귀무당 2단계 · 악령의 계약

- 파일: `src/assets/sprites/boss/mudang-2.webp` · 내보내기 288×288 WebP

```text
Subject: same ghost-shaman woman (keep identical outfit, face and pose as the reference image), now bound by two glowing violet seal-chain bands crossing her body like a contract, dark violet aura, eyes glowing.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #bc91b2. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 85% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

#### 백귀무당 3단계 · 재가 되는 노파

- 파일: `src/assets/sprites/boss/mudang-3.webp` · 내보내기 288×288 WebP

```text
Subject: same ghost-shaman woman (keep identical outfit and pose as the reference image) but aged into a hunched old woman turning to ash, all colors drained to grey, clothes crumbling into black ash flakes blowing away, leaning on a cane.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #a8b8a9. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head or mask, few large shapes, no tiny details. Pose: full body, single character, side view facing LEFT (walking toward the left edge), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 85% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original creature design, not based on any existing game, anime or film character.
```

소환 잡몹 `상여 시귀`(어혈귀 재사용), `작은 습체귀`(습체귀 0.65배), `무당의 시근귀`(시근귀 재사용)는 새 그림이 필요 없습니다.

## 2. 아군 병종 8종 + 목사 — 두 번째 우선

지금은 Canvas 선화로 그립니다. 적과 같은 화풍으로 바꾸면 전장이 통일됩니다. **아군은 오른쪽을 봅니다.** 1821년 조선 군복을 모티브로 한 창작 복식이며 고증 복원은 아닙니다. 진형 카드의 초상(`portrait()`)은 이 그림의 상반신을 잘라 128×128로 쓰면 되므로 따로 만들 필요가 없습니다.

#### 조총수

- 파일: `src/assets/sprites/units/gunner.webp` · 내보내기 192×192 WebP

```text
Subject: Joseon musketeer: wide-brim black hat with red tassel, teal-green military coat, aiming a long matchlock musket to the right.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #497e7b. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head and hat, few large shapes, no tiny details. Pose: full body, single character, side view facing RIGHT (3/4 profile, weapon pointing to the right), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original character design, not based on any existing game, anime or film character.
```

#### 명포수

- 파일: `src/assets/sprites/units/marksman.webp` · 내보내기 192×192 WebP

```text
Subject: master tiger-hunter sharpshooter of Joseon: wide-brim hat, grey-green coat, very long matchlock rifle aimed far to the right, calm focused stance.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #687f76. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head and hat, few large shapes, no tiny details. Pose: full body, single character, side view facing RIGHT (3/4 profile, weapon pointing to the right), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original character design, not based on any existing game, anime or film character.
```

#### 화포장

- 파일: `src/assets/sprites/units/cannon.webp` · 내보내기 192×192 WebP

```text
Subject: Joseon artillery officer: round iron helmet, rust-brown coat, beside a small bronze field cannon on a wooden carriage pointed right, holding a lit fuse.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #9b6c40. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head and hat, few large shapes, no tiny details. Pose: full body, single character, side view facing RIGHT (3/4 profile, weapon pointing to the right), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original character design, not based on any existing game, anime or film character.
```

#### 산포수

- 파일: `src/assets/sprites/units/hunter.webp` · 내보내기 192×192 WebP

```text
Subject: mountain hunter: fur cap and fur-trimmed vest, short musket, powder horn and pouches, agile stance aiming right.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #9d7950. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head and hat, few large shapes, no tiny details. Pose: full body, single character, side view facing RIGHT (3/4 profile, weapon pointing to the right), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original character design, not based on any existing game, anime or film character.
```

#### 별무사

- 파일: `src/assets/sprites/units/guard.webp` · 내보내기 192×192 WebP

```text
Subject: Joseon elite guard: round helmet with red plume, steel-blue armored coat, rectangular wooden shield, long spear pointing forward to the right.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #627c93. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head and hat, few large shapes, no tiny details. Pose: full body, single character, side view facing RIGHT (3/4 profile, weapon pointing to the right), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original character design, not based on any existing game, anime or film character.
```

#### 환도무사

- 파일: `src/assets/sprites/units/swordsman.webp` · 내보내기 192×192 WebP

```text
Subject: Joseon swordsman: dark headband, green-teal coat, drawing a curved hwando sabre in a wide slash to the right.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #43816f. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head and hat, few large shapes, no tiny details. Pose: full body, single character, side view facing RIGHT (3/4 profile, weapon pointing to the right), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original character design, not based on any existing game, anime or film character.
```

#### 의원

- 파일: `src/assets/sprites/units/healer.webp` · 내보내기 192×192 WebP

```text
Subject: pharmacy apothecary: wrapped cloth headwrap, beige robe, a medicine bag on the hip, holding a clay medicine pot with healing steam.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #a39874. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head and hat, few large shapes, no tiny details. Pose: full body, single character, side view facing RIGHT (3/4 profile, weapon pointing to the right), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original character design, not based on any existing game, anime or film character.
```

#### 말씀군관

- 파일: `src/assets/sprites/units/exorcist.webp` · 내보내기 192×192 WebP

```text
Subject: devout military officer: official's black hat (samo-like), deep red coat, holding a short golden-yellow sword and a small black leather Bible with a plain gold cross on the cover (no writing).

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #96604f. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head and hat, few large shapes, no tiny details. Pose: full body, single character, side view facing RIGHT (3/4 profile, weapon pointing to the right), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original character design, not based on any existing game, anime or film character.
```

#### 목사 (NPC)

- 파일: `src/assets/sprites/units/pastor.webp` · 내보내기 192×192 WebP

```text
Subject: 19th-century Western missionary pastor: dark long coat, simple collar, holding a small book, a soft warm light cross shape glowing above the hand (prayer of exorcism).

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #444c47. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head and hat, few large shapes, no tiny details. Pose: full body, single character, side view facing RIGHT (3/4 profile, weapon pointing to the right), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original character design, not based on any existing game, anime or film character.
```

#### 서양인 선교사 (NPC)

- 파일: `src/assets/sprites/units/missionary.webp` · 내보내기 192×192 WebP

```text
Subject: Western missionary doctor in 1821 Joseon: sandy hair and beard, wide brown hat, long tan coat with a simple collar, a small Bible under one arm, a leather doctor's bag with a plain cross on a white round patch, holding up a warm lamp.

Style: Korean ink-wash (sumukhwa) game sprite, Joseon-era dark folk fantasy around 1821. Hand-painted brush linework with a thick dark ink outline (#1f2724) around the whole silhouette, soft watercolor washes, faint hanji paper grain inside the figure only, muted earthy palette (grey-green, ink black, bone white) plus ONE strong accent color: #444c47. Readability: bold simple silhouette that is still recognizable at 40 pixels tall, oversized head and hat, few large shapes, no tiny details. Pose: full body, single character, side view facing RIGHT (3/4 profile, weapon pointing to the right), feet at the bottom center, floating slightly or standing on nothing. Canvas: square 1024x1024, character fills about 80% of the height, at least 8% empty margin on every side. Background: transparent PNG with alpha. If transparency is not possible, use a perfectly flat solid #FF00FF magenta background with no gradient, no shadow and no texture. Do not draw: text, letters, hanja, signature, watermark, frame, ground, cast shadow, scenery, UI, health bar. Original character design, not based on any existing game, anime or film character.
```

성급(★2·★3)은 코드가 발밑 고리와 별을 그려 구분하므로 별도 그림이 필요 없습니다.

## 3. 약재 타일 아이콘 16종 — 선택

퍼즐판(#board)과 약재 카드에 쓰이는 아이콘입니다. 지금은 뿌리·열매·잎·꽃·광물 5가지 모양을 색만 바꿔 씁니다. 약재 학습 게임이라 **실물과 닮았는지가 화풍보다 중요**합니다. 생성 후 식약처 대한민국약전 사진과 대조하세요.

공통 프롬프트(아래 `{약재 설명}`만 바꿔 넣기):

```text
Subject: {약재 설명}, as a Korean herbal medicine ingredient, shown as a small neat pile on nothing.

Style: Korean ink-wash botanical illustration, thick dark ink outline, soft watercolor, muted natural colors true to the real dried herb. Top-down three-quarter view, centered, square 1024x1024, object fills 75% of the frame. Must stay recognizable at 48 pixels. Transparent PNG background (or flat solid #FF00FF magenta if transparency is not possible). No text, no labels, no hanja, no plate, no table, no shadow.
```

| 약재 | 파일 | `{약재 설명}` |
| --- | --- | --- |
| 당귀 | `src/assets/herbs/danggwi.webp` (96×96) | sliced dried angelica root, pale yellow-brown cross sections with radial lines |
| 황기 | `src/assets/herbs/hwanggi.webp` (96×96) | dried astragalus root slices, long oval pale yellow slices with fibrous texture |
| 홍화 | `src/assets/herbs/honghwa.webp` (96×96) | dried safflower petals, a small pile of red-orange thread-like florets |
| 감초 | `src/assets/herbs/gamcho.webp` (96×96) | dried licorice root slices, yellow inner face with reddish brown bark |
| 작약 | `src/assets/herbs/jakyak.webp` (96×96) | white peony root slices, round off-white slices |
| 진피 | `src/assets/herbs/jinpi.webp` (96×96) | dried tangerine peel pieces, orange-brown curled peel |
| 생강 | `src/assets/herbs/saenggang.webp` (96×96) | fresh ginger rhizome piece with a cut face |
| 갈근 | `src/assets/herbs/galgeun.webp` (96×96) | kudzu root cubes, pale fibrous blocks |
| 반하 | `src/assets/herbs/banha.webp` (96×96) | pinellia tubers, small round off-white tubers |
| 황련 | `src/assets/herbs/hwangryeon.webp` (96×96) | coptis rhizome, knobby bent yellow rhizome pieces |
| 산조인 | `src/assets/herbs/sanjoin.webp` (96×96) | jujube seeds, flat glossy red-brown oval seeds |
| 건강 | `src/assets/herbs/geongang.webp` (96×96) | dried ginger slices, pale tan wrinkled slices |
| 치자 | `src/assets/herbs/chija.webp` (96×96) | gardenia fruits, oblong orange-red ribbed fruits |
| 곽향 | `src/assets/herbs/gwakhyang.webp` (96×96) | dried patchouli/agastache leaves and stems, grey-green |
| 후박 | `src/assets/herbs/hubak.webp` (96×96) | magnolia bark, curled brown bark strips |
| 백출 | `src/assets/herbs/baekchul.webp` (96×96) | atractylodes rhizome slices, cream slices with brown edge |

## 4. 이번에 만들 필요 없는 것

- **전장 배경**: 44개 전장 모두 그림이 있습니다.
- **타격 효과(fx)**: 봉인·폭발·광선·베기·총구 화염 등 20여 종은 코드로 그리며, 휴대폰 크기에서 스프라이트로 바꿔도 차이가 작습니다. 나중에 원하면 별도로 정리하겠습니다.
- **처방 패널 삽화**(`spirit-art.svg`, `cold-art.svg`, `fire-art.svg`), **문장**(`crest-art.svg`): 이미 있습니다.

## 5. 만든 그림 넘기는 방법

1. 원본 PNG 파일 이름을 위 표의 파일 이름(확장자만 `.png`)으로 바꿉니다. 예: `h01-eohyeol.png`.
2. 프로젝트 채팅에 올리거나 컴퓨터의 한 폴더에 모아 두고 알려 주세요.
3. 제가 배경 제거 → 발 기준 정렬 → 크기 축소 → WebP 변환 → 코드 연결(그림이 없거나 로딩 실패 시 지금의 먹선 그림으로 대체)을 진행합니다. 일부만 와도 그 일부부터 연결할 수 있습니다.

## 6. 고를 때 체크리스트

- [ ] 적은 왼쪽, 아군은 오른쪽을 보는가
- [ ] 발이 그림 아래 가운데에 있고, 위·옆이 잘리지 않았는가
- [ ] 배경이 투명하거나 완전한 단색 자홍색인가 (그림자·땅·글씨 없음)
- [ ] 40px로 줄여도 무엇인지 알아볼 수 있는가
- [ ] 이름의 특성(갑주, 원거리, 분열 등)이 소품 하나로 드러나는가
- [ ] 다른 몹과 실루엣이 겹치지 않는가 (같은 묶음을 한 화면에 나란히 놓고 비교)
