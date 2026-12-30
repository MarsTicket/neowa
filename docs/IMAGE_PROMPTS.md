# 이미지 생성 프롬프트 모음

> 게임 카드 그림을 이미지 생성 AI(예: Codex, ChatGPT 이미지, Midjourney)로 만들 때 쓰는 프롬프트입니다.
> 모든 게임 카드 그림이 일러스트로 채워져 있습니다. 새 게임 카드는 아래 프롬프트로 만들어 **같은 파일 이름으로 저장하면** 바로 바뀝니다.
> 이 문서는 `python3 docs/tools/build_image_prompts.py`로 자동 생성합니다. 새 게임은 그 파일의 `SCENE`에 한 줄 추가하세요.

## 공통 규격

| 항목 | 값 |
|---|---|
| 크기 | **1200 × 750 px** (16:10) |
| 형식 | JPG, 품질 80~85 |
| 용량 | **200KB 이하** |
| 저장 위치 | `assets/<게임id>-card.jpg` (아래 표의 경로 그대로) |
| 금지 | 글자·숫자·로고·UI·워터마크 (제목은 사이트가 위에 얹음) |
| 구도 | 주인공은 위쪽 2/3, 살짝 오른쪽. 아래 30%는 어둡게 (제목이 올라감) |

### 모든 프롬프트 뒤에 붙일 공통 스타일 (영문)

```
Style: premium mobile arcade game key art, glossy neon on a very dark navy-black background, soft bloom and glow, subtle film grain, cinematic lighting, high detail, clean composition, vibrant but not oversaturated. No text, no letters, no numbers, no logos, no UI, no watermark. Aspect ratio 16:10 (1200x750). Keep the main subject in the upper two-thirds and slightly right of center; the bottom 30% should be darker and calm because a title is overlaid there.
```

### 작업 순서 (Codex 등으로 일괄 작업할 때)

1. 아래 표에서 게임 하나를 골라 `프롬프트` + 공통 스타일을 합쳐 이미지 생성
2. 1200×750으로 잘라 JPG 200KB 이하로 저장 (예: `cwebp`가 아닌 **JPG**)
3. `assets/<id>-card.jpg`로 덮어쓰기
4. 다 넣었으면 `docs/tools/catalog.json`에서 해당 게임의 `"art": "capture"`를 `"art": "illust"`로 바꾸기 (다음 캡처 때 덮어쓰지 않도록)
5. 브라우저에서 메인 페이지를 열어 카드가 잘 보이는지 확인

### 사이트 공유 이미지 (선택)

- 파일: `assets/images/og.jpg` (1200 × 630) — 카카오톡·X 공유 미리보기
- 프롬프트: `a collage of neon arcade game scenes (spaceship, snake, bricks, puzzle grid, cards) arranged around a glowing center, dark background, inviting and energetic, room in the center-left for a title` + 공통 스타일(비율만 1200x630)

## 게임별 프롬프트

| # | 게임 | 파일 | 현재 그림 | 장면(한국어) |
|---|---|---|---|---|
| 1 | 별빛 수호대 | `assets/shooting-card.jpg` | ✅ 일러스트 | 파란 전투기가 붉은 적기 3대를 향해 위로 쏘아 올리는 장면 |
| 2 | 스네이크 | `assets/snake-card.jpg` | ✅ 일러스트 | 모래사막에서 뱀이 선인장 열매를 향해 가는 장면 |
| 3 | 벽돌 깨기 | `assets/breakout-card.jpg` | ✅ 일러스트 | 대포알이 벽돌 담을 뚫고 파편이 튀는 장면 |
| 4 | 도시 달리기 | `assets/runner-card.jpg` | ⬜ 임시 캡처 | 보라색 큐브가 신스웨이브 도시를 달리며 점프 |
| 5 | 하늘 탑 쌓기 | `assets/tower-card.jpg` | ✅ 일러스트 | 노을 하늘로 쌓아 올린 블록 탑 |
| 6 | 오빗 점프 | `assets/orbit-card.jpg` | ✅ 일러스트 | 행성 사이를 도는 작은 우주선 |
| 7 | 탄막 피하기 | `assets/dodge-card.jpg` | ✅ 일러스트 | 돛단배가 해적선의 포탄 사이를 빠져나가는 장면 |
| 8 | 블록 채우기 | `assets/blocks-card.jpg` | ⬜ 임시 캡처 | 8x8 블록 퍼즐판, 한 줄이 터지는 순간 |
| 9 | 스도쿠 | `assets/sudoku-card.jpg` | ✅ 일러스트 | 라임색으로 빛나는 스도쿠 판 |
| 10 | 동굴 비행 | `assets/cave-card.jpg` | ✅ 일러스트 | 좁은 네온 동굴을 나는 비행체 |
| 11 | 타이밍 링 | `assets/ring-card.jpg` | ✅ 일러스트 | 돌아가는 바늘과 분홍 목표 구간의 링 |
| 12 | 바람 궁수 | `assets/archery-card.jpg` | ✅ 일러스트 | 석양 언덕에서 과녁을 겨눈 궁수 |
| 13 | 하이웨이 질주 | `assets/lanes-card.jpg` | ⬜ 임시 캡처 | 네온 고속도로를 달리는 주황 스포츠카 |
| 14 | 우주 광부 | `assets/rocks-card.jpg` | ✅ 일러스트 | 운석을 쏘아 부수는 우주선 |
| 15 | 에어 하키 | `assets/hockey-card.jpg` | ⬜ 임시 캡처 | 네온 에어하키 테이블과 퍽 |
| 16 | 골키퍼 | `assets/keeper-card.jpg` | ✅ 일러스트 | 공을 막는 골키퍼 장갑 |
| 17 | 두더지 탭 | `assets/whack-card.jpg` | ✅ 일러스트 | 구멍에서 튀어나온 두더지들 |
| 18 | 탑뷰 레이서 | `assets/racer-card.jpg` | ⬜ 임시 캡처 | 구불구불한 도로를 달리는 노란 레이싱카 |
| 19 | 나 홀로 서바이버 | `assets/survivor-card.jpg` | ✅ 일러스트 | 달밤 숲에서 등불을 든 주인공이 버섯 무리와 숲의 주인에게 둘러싸인 장면 |
| 20 | 포격전 | `assets/artillery-card.jpg` | ✅ 일러스트 | 언덕 너머로 포탄을 쏘는 두 탱크 |
| 21 | 핀볼 | `assets/pinball-card.jpg` | ✅ 일러스트 | 네온 핀볼 테이블과 은빛 공 |
| 22 | 숫자 밀기 | `assets/slide-card.jpg` | ⬜ 임시 캡처 | 숫자 슬라이드 퍼즐 타일 |
| 23 | 빛 순서 기억 | `assets/sequence-card.jpg` | ✅ 일러스트 | 빛나는 4색 원형 패드 |
| 24 | 파이프 연결 | `assets/pipes-card.jpg` | ⬜ 임시 캡처 | 물이 흐르는 파이프 연결 퍼즐 |
| 25 | 버블 팡 | `assets/bubbles-card.jpg` | ✅ 일러스트 | 버블 슈터 조준과 터지는 버블 |
| 26 | 색 채우기 | `assets/flood-card.jpg` | ⬜ 임시 캡처 | 왼쪽 위부터 퍼지는 색 채우기 |
| 27 | 타일 짝 잇기 | `assets/pairs-card.jpg` | ⬜ 임시 캡처 | 두 번 꺾인 선으로 이어진 타일 짝 |
| 28 | 점과 상자 | `assets/dots-card.jpg` | ⬜ 임시 캡처 | 점과 선, 완성된 상자들 |
| 29 | 오목 | `assets/gomoku-card.jpg` | ⬜ 임시 캡처 | 오목 판 위 승리한 다섯 돌 |
| 30 | 리버시 | `assets/reversi-card.jpg` | ⬜ 임시 캡처 | 뒤집히는 리버시 돌 |
| 31 | 솔리테어 | `assets/solitaire-card.jpg` | ⬜ 임시 캡처 | 초록 테이블 위 솔리테어 카드 |
| 32 | 숫자 야구 | `assets/baseball-card.jpg` | ✅ 일러스트 | 숨은 숫자 추리 (숫자 야구) |
| 33 | 반응 속도 | `assets/reaction-card.jpg` | ✅ 일러스트 | 빨강에서 초록으로 바뀌는 순간 탭 |
| 34 | 암산 레이스 | `assets/math-card.jpg` | ✅ 일러스트 | 빛나는 수학 기호와 두뇌 |
| 35 | 색깔 함정 | `assets/stroop-card.jpg` | ✅ 일러스트 | 색과 뜻이 엇갈리는 글자 블록 |
| 36 | 에임 트레이너 | `assets/aim-card.jpg` | ✅ 일러스트 | 과녁 중앙을 맞히는 조준선 |
| 37 | 다른 색 찾기 | `assets/oddcolor-card.jpg` | ✅ 일러스트 | 하나만 색이 다른 타일 격자 |
| 38 | 숫자 순서 찾기 | `assets/schulte-card.jpg` | ✅ 일러스트 | 흩어진 숫자를 순서대로 찾는 격자 |
| 39 | 바둑 묘수풀이 | `assets/baduk-card.jpg` | ⬜ 임시 캡처 | 표시된 백 돌을 잡는 바둑 수읽기 |
| 40 | 떨어지는 블록 | `assets/fall-card.jpg` | ⬜ 임시 캡처 | 떨어지는 블록을 돌려 줄을 지우는 퍼즐 |
| 41 | 구슬 사슬 | `assets/marble-card.jpg` | ✅ 일러스트 | 구슬 대포가 빛나는 구슬을 쏘아 고대 사원 궤도를 따라 이어진 구슬 줄을 맞추는 장면 |
| 42 | 컬러 플로우 | `assets/flow-card.jpg` | ⬜ 임시 캡처 | 같은 색 점들을 네온 길로 이어 빈칸 없이 판을 채우는 장면 |
| 43 | 색칠 롤링 | `assets/colorroll-card.jpg` | ⬜ 임시 캡처 | 공을 굴려 보라색 판을 분홍색으로 칠하는 장면 |

## 프롬프트 (만들어야 할 것만)

### 4. 도시 달리기 (`runner`)

- 파일: `assets/runner-card.jpg`
- 대표색: `#ff8a4c` (이 색이 그림의 주된 빛이 되도록)
- 장면: 보라색 큐브가 신스웨이브 도시를 달리며 점프

```
a small glowing violet cube character mid-jump over red neon spikes, running across a synthwave city rooftop at night, giant pink striped sun, purple skyline, dominant glow color #ff8a4c. Style: premium mobile arcade game key art, glossy neon on a very dark navy-black background, soft bloom and glow, subtle film grain, cinematic lighting, high detail, clean composition, vibrant but not oversaturated. No text, no letters, no numbers, no logos, no UI, no watermark. Aspect ratio 16:10 (1200x750). Keep the main subject in the upper two-thirds and slightly right of center; the bottom 30% should be darker and calm because a title is overlaid there.
```

### 8. 블록 채우기 (`blocks`)

- 파일: `assets/blocks-card.jpg`
- 대표색: `#f0b45a` (이 색이 그림의 주된 빛이 되도록)
- 장면: 8x8 블록 퍼즐판, 한 줄이 터지는 순간

```
an 8x8 dark puzzle board with glossy candy-colored square blocks, a row of blocks bursting into sparkles as it clears, dominant glow color #f0b45a. Style: premium mobile arcade game key art, glossy neon on a very dark navy-black background, soft bloom and glow, subtle film grain, cinematic lighting, high detail, clean composition, vibrant but not oversaturated. No text, no letters, no numbers, no logos, no UI, no watermark. Aspect ratio 16:10 (1200x750). Keep the main subject in the upper two-thirds and slightly right of center; the bottom 30% should be darker and calm because a title is overlaid there.
```

### 13. 하이웨이 질주 (`lanes`)

- 파일: `assets/lanes-card.jpg`
- 대표색: `#ffa63d` (이 색이 그림의 주된 빛이 되도록)
- 장면: 네온 고속도로를 달리는 주황 스포츠카

```
a glowing orange sports car speeding down a three-lane neon highway at night, other cars with taillights, golden coins, motion blur, dominant glow color #ffa63d. Style: premium mobile arcade game key art, glossy neon on a very dark navy-black background, soft bloom and glow, subtle film grain, cinematic lighting, high detail, clean composition, vibrant but not oversaturated. No text, no letters, no numbers, no logos, no UI, no watermark. Aspect ratio 16:10 (1200x750). Keep the main subject in the upper two-thirds and slightly right of center; the bottom 30% should be darker and calm because a title is overlaid there.
```

### 15. 에어 하키 (`hockey`)

- 파일: `assets/hockey-card.jpg`
- 대표색: `#4aa3e8` (이 색이 그림의 주된 빛이 되도록)
- 장면: 네온 에어하키 테이블과 퍽

```
a neon air hockey table seen from above, a cyan mallet striking a white puck that leaves a light trail toward a red goal, dominant glow color #4aa3e8. Style: premium mobile arcade game key art, glossy neon on a very dark navy-black background, soft bloom and glow, subtle film grain, cinematic lighting, high detail, clean composition, vibrant but not oversaturated. No text, no letters, no numbers, no logos, no UI, no watermark. Aspect ratio 16:10 (1200x750). Keep the main subject in the upper two-thirds and slightly right of center; the bottom 30% should be darker and calm because a title is overlaid there.
```

### 18. 탑뷰 레이서 (`racer`)

- 파일: `assets/racer-card.jpg`
- 대표색: `#ffb52e` (이 색이 그림의 주된 빛이 되도록)
- 장면: 구불구불한 도로를 달리는 노란 레이싱카

```
a yellow race car seen from above drifting on a winding road through dark green fields, red-white curbs, a glowing fuel canister, dominant glow color #ffb52e. Style: premium mobile arcade game key art, glossy neon on a very dark navy-black background, soft bloom and glow, subtle film grain, cinematic lighting, high detail, clean composition, vibrant but not oversaturated. No text, no letters, no numbers, no logos, no UI, no watermark. Aspect ratio 16:10 (1200x750). Keep the main subject in the upper two-thirds and slightly right of center; the bottom 30% should be darker and calm because a title is overlaid there.
```

### 22. 숫자 밀기 (`slide`)

- 파일: `assets/slide-card.jpg`
- 대표색: `#e0b06a` (이 색이 그림의 주된 빛이 되도록)
- 장면: 숫자 슬라이드 퍼즐 타일

```
a 4x4 sliding number puzzle made of glossy blue tiles with one empty slot, one tile sliding with motion trail, dominant glow color #e0b06a. Style: premium mobile arcade game key art, glossy neon on a very dark navy-black background, soft bloom and glow, subtle film grain, cinematic lighting, high detail, clean composition, vibrant but not oversaturated. No text, no letters, no numbers, no logos, no UI, no watermark. Aspect ratio 16:10 (1200x750). Keep the main subject in the upper two-thirds and slightly right of center; the bottom 30% should be darker and calm because a title is overlaid there.
```

### 24. 파이프 연결 (`pipes`)

- 파일: `assets/pipes-card.jpg`
- 대표색: `#7cc6e8` (이 색이 그림의 주된 빛이 되도록)
- 장면: 물이 흐르는 파이프 연결 퍼즐

```
a grid of glowing teal pipes connecting from a central water tank to small houses, water light flowing through connected pipes, dominant glow color #7cc6e8. Style: premium mobile arcade game key art, glossy neon on a very dark navy-black background, soft bloom and glow, subtle film grain, cinematic lighting, high detail, clean composition, vibrant but not oversaturated. No text, no letters, no numbers, no logos, no UI, no watermark. Aspect ratio 16:10 (1200x750). Keep the main subject in the upper two-thirds and slightly right of center; the bottom 30% should be darker and calm because a title is overlaid there.
```

### 26. 색 채우기 (`flood`)

- 파일: `assets/flood-card.jpg`
- 대표색: `#f2b8a0` (이 색이 그림의 주된 빛이 되도록)
- 장면: 왼쪽 위부터 퍼지는 색 채우기

```
a mosaic grid of vivid colored squares with a color flood spreading from the top-left corner like liquid paint, dominant glow color #f2b8a0. Style: premium mobile arcade game key art, glossy neon on a very dark navy-black background, soft bloom and glow, subtle film grain, cinematic lighting, high detail, clean composition, vibrant but not oversaturated. No text, no letters, no numbers, no logos, no UI, no watermark. Aspect ratio 16:10 (1200x750). Keep the main subject in the upper two-thirds and slightly right of center; the bottom 30% should be darker and calm because a title is overlaid there.
```

### 27. 타일 짝 잇기 (`pairs`)

- 파일: `assets/pairs-card.jpg`
- 대표색: `#e6b7a0` (이 색이 그림의 주된 빛이 되도록)
- 장면: 두 번 꺾인 선으로 이어진 타일 짝

```
cream-colored mahjong-like tiles with colorful symbols, a glowing green line with two bends connecting two matching tiles, dominant glow color #e6b7a0. Style: premium mobile arcade game key art, glossy neon on a very dark navy-black background, soft bloom and glow, subtle film grain, cinematic lighting, high detail, clean composition, vibrant but not oversaturated. No text, no letters, no numbers, no logos, no UI, no watermark. Aspect ratio 16:10 (1200x750). Keep the main subject in the upper two-thirds and slightly right of center; the bottom 30% should be darker and calm because a title is overlaid there.
```

### 28. 점과 상자 (`dots`)

- 파일: `assets/dots-card.jpg`
- 대표색: `#a9d28a` (이 색이 그림의 주된 빛이 되도록)
- 장면: 점과 선, 완성된 상자들

```
a grid of white dots with cyan and red lines drawn between them, small completed boxes glowing cyan and red, dominant glow color #a9d28a. Style: premium mobile arcade game key art, glossy neon on a very dark navy-black background, soft bloom and glow, subtle film grain, cinematic lighting, high detail, clean composition, vibrant but not oversaturated. No text, no letters, no numbers, no logos, no UI, no watermark. Aspect ratio 16:10 (1200x750). Keep the main subject in the upper two-thirds and slightly right of center; the bottom 30% should be darker and calm because a title is overlaid there.
```

### 29. 오목 (`gomoku`)

- 파일: `assets/gomoku-card.jpg`
- 대표색: `#ffd166` (이 색이 그림의 주된 빛이 되도록)
- 장면: 오목 판 위 승리한 다섯 돌

```
a wooden go board with black and white stones, five black stones in a diagonal row glowing golden as a winning line, dominant glow color #ffd166. Style: premium mobile arcade game key art, glossy neon on a very dark navy-black background, soft bloom and glow, subtle film grain, cinematic lighting, high detail, clean composition, vibrant but not oversaturated. No text, no letters, no numbers, no logos, no UI, no watermark. Aspect ratio 16:10 (1200x750). Keep the main subject in the upper two-thirds and slightly right of center; the bottom 30% should be darker and calm because a title is overlaid there.
```

### 30. 리버시 (`reversi`)

- 파일: `assets/reversi-card.jpg`
- 대표색: `#e8c274` (이 색이 그림의 주된 빛이 되도록)
- 장면: 뒤집히는 리버시 돌

```
a green felt reversi board with black and white discs, several discs mid-flip in the air, soft glow, dominant glow color #e8c274. Style: premium mobile arcade game key art, glossy neon on a very dark navy-black background, soft bloom and glow, subtle film grain, cinematic lighting, high detail, clean composition, vibrant but not oversaturated. No text, no letters, no numbers, no logos, no UI, no watermark. Aspect ratio 16:10 (1200x750). Keep the main subject in the upper two-thirds and slightly right of center; the bottom 30% should be darker and calm because a title is overlaid there.
```

### 31. 솔리테어 (`solitaire`)

- 파일: `assets/solitaire-card.jpg`
- 대표색: `#9ad3a5` (이 색이 그림의 주된 빛이 되도록)
- 장면: 초록 테이블 위 솔리테어 카드

```
a fan of classic playing cards on a deep green felt table, a king and queen card cascade, foundation piles with aces, dominant glow color #9ad3a5. Style: premium mobile arcade game key art, glossy neon on a very dark navy-black background, soft bloom and glow, subtle film grain, cinematic lighting, high detail, clean composition, vibrant but not oversaturated. No text, no letters, no numbers, no logos, no UI, no watermark. Aspect ratio 16:10 (1200x750). Keep the main subject in the upper two-thirds and slightly right of center; the bottom 30% should be darker and calm because a title is overlaid there.
```

### 39. 바둑 묘수풀이 (`baduk`)

- 파일: `assets/baduk-card.jpg`
- 대표색: `#f2c879` (이 색이 그림의 주된 빛이 되도록)
- 장면: 표시된 백 돌을 잡는 바둑 수읽기

```
a glowing wooden go board seen from above with black and white stones, a small group of white stones encircled by a pulsing red target ring and a black stone landing to capture them, dominant glow color #f2c879. Style: premium mobile arcade game key art, glossy neon on a very dark navy-black background, soft bloom and glow, subtle film grain, cinematic lighting, high detail, clean composition, vibrant but not oversaturated. No text, no letters, no numbers, no logos, no UI, no watermark. Aspect ratio 16:10 (1200x750). Keep the main subject in the upper two-thirds and slightly right of center; the bottom 30% should be darker and calm because a title is overlaid there.
```

### 40. 떨어지는 블록 (`fall`)

- 파일: `assets/fall-card.jpg`
- 대표색: `#ffb84a` (이 색이 그림의 주된 빛이 되도록)
- 장면: 떨어지는 블록을 돌려 줄을 지우는 퍼즐

```
a tall glowing neon well filled with stacked four-square blocks in pink, cyan, yellow and mint, a bright horizontal row bursting into light as a long bar drops into a gap, dominant glow color #ffb84a. Style: premium mobile arcade game key art, glossy neon on a very dark navy-black background, soft bloom and glow, subtle film grain, cinematic lighting, high detail, clean composition, vibrant but not oversaturated. No text, no letters, no numbers, no logos, no UI, no watermark. Aspect ratio 16:10 (1200x750). Keep the main subject in the upper two-thirds and slightly right of center; the bottom 30% should be darker and calm because a title is overlaid there.
```

### 42. 컬러 플로우 (`flow`)

- 파일: `assets/flow-card.jpg`
- 대표색: `#f0b27a` (이 색이 그림의 주된 빛이 되도록)
- 장면: 같은 색 점들을 네온 길로 이어 빈칸 없이 판을 채우는 장면

```
glowing neon paths in red, blue, green, yellow, purple and pink connecting matching colored dots on a dark grid, no empty cells, dominant glow color #f0b27a. Style: premium mobile arcade game key art, glossy neon on a very dark navy-black background, soft bloom and glow, subtle film grain, cinematic lighting, high detail, clean composition, vibrant but not oversaturated. No text, no letters, no numbers, no logos, no UI, no watermark. Aspect ratio 16:10 (1200x750). Keep the main subject in the upper two-thirds and slightly right of center; the bottom 30% should be darker and calm because a title is overlaid there.
```

### 43. 색칠 롤링 (`colorroll`)

- 파일: `assets/colorroll-card.jpg`
- 대표색: `#ff8fc7` (이 색이 그림의 주된 빛이 되도록)
- 장면: 공을 굴려 보라색 판을 분홍색으로 칠하는 장면

```
a cute striped ball rolling across a pastel purple board painting it bright pink, mint background, rounded dome and block obstacles, casual mobile puzzle game scene, dominant glow color #ff8fc7. Style: premium mobile arcade game key art, glossy neon on a very dark navy-black background, soft bloom and glow, subtle film grain, cinematic lighting, high detail, clean composition, vibrant but not oversaturated. No text, no letters, no numbers, no logos, no UI, no watermark. Aspect ratio 16:10 (1200x750). Keep the main subject in the upper two-thirds and slightly right of center; the bottom 30% should be darker and calm because a title is overlaid there.
```
