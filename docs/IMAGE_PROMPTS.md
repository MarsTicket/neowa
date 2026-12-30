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
| 2 | 네온 스네이크 | `assets/snake-card.jpg` | ✅ 일러스트 | 네온 뱀이 사과를 향해 가는 장면 |
| 3 | 네온 브레이커 | `assets/breakout-card.jpg` | ✅ 일러스트 | 빛나는 공이 무지개 벽돌을 부수고 아래 패들이 받는 장면 |
| 4 | 네온 대시 | `assets/runner-card.jpg` | ✅ 일러스트 | 보라색 큐브가 신스웨이브 도시를 달리며 점프 |
| 5 | 하늘 탑 쌓기 | `assets/tower-card.jpg` | ✅ 일러스트 | 노을 하늘로 쌓아 올린 블록 탑 |
| 6 | 오빗 점프 | `assets/orbit-card.jpg` | ✅ 일러스트 | 행성 사이를 도는 작은 우주선 |
| 7 | 네온 회피 | `assets/dodge-card.jpg` | ✅ 일러스트 | 붉은 탄막 사이를 피하는 빛 구슬 |
| 8 | 네온 블록 | `assets/blocks-card.jpg` | ✅ 일러스트 | 8x8 블록 퍼즐판, 한 줄이 터지는 순간 |
| 9 | 지뢰 탐색 | `assets/mines-card.jpg` | ✅ 일러스트 | 숫자가 보이는 민트색 지뢰판과 깃발 |
| 10 | 스도쿠 | `assets/sudoku-card.jpg` | ✅ 일러스트 | 라임색으로 빛나는 스도쿠 판 |
| 11 | 네온 동굴 | `assets/cave-card.jpg` | ✅ 일러스트 | 좁은 네온 동굴을 나는 비행체 |
| 12 | 타이밍 링 | `assets/ring-card.jpg` | ✅ 일러스트 | 돌아가는 바늘과 분홍 목표 구간의 링 |
| 13 | 바람 궁수 | `assets/archery-card.jpg` | ✅ 일러스트 | 석양 언덕에서 과녁을 겨눈 궁수 |
| 14 | 네온 하이웨이 | `assets/lanes-card.jpg` | ✅ 일러스트 | 네온 고속도로를 달리는 주황 스포츠카 |
| 15 | 중력 반전 | `assets/gravity-card.jpg` | ✅ 일러스트 | 바닥과 천장을 오가는 큐브 |
| 16 | 우주 광부 | `assets/rocks-card.jpg` | ✅ 일러스트 | 운석을 쏘아 부수는 우주선 |
| 17 | 네온 슬래시 | `assets/slash-card.jpg` | ✅ 일러스트 | 네온 도형을 베는 칼날 궤적 |
| 18 | 에어 하키 | `assets/hockey-card.jpg` | ✅ 일러스트 | 네온 에어하키 테이블과 퍽 |
| 19 | 골키퍼 | `assets/keeper-card.jpg` | ✅ 일러스트 | 공을 막는 골키퍼 장갑 |
| 20 | 두더지 탭 | `assets/whack-card.jpg` | ✅ 일러스트 | 구멍에서 튀어나온 두더지들 |
| 21 | 탑뷰 레이서 | `assets/racer-card.jpg` | ✅ 일러스트 | 구불구불한 도로를 달리는 노란 레이싱카 |
| 22 | 큰 물고기 | `assets/fishy-card.jpg` | ✅ 일러스트 | 작은 물고기 사이를 헤엄치는 파란 물고기 |
| 23 | 도시 방어 | `assets/defense-card.jpg` | ✅ 일러스트 | 도시 위 미사일을 요격하는 폭발 |
| 24 | 네온 서바이버 | `assets/survivor-card.jpg` | ✅ 일러스트 | 적 무리에 둘러싸여 자동 사격하는 주인공 |
| 25 | 네온 미로 | `assets/maze-card.jpg` | ✅ 일러스트 | 황금빛 미로와 빛나는 공 |
| 26 | 구름 점프 | `assets/jumper-card.jpg` | ✅ 일러스트 | 하늘의 발판을 밟고 튀어 오르는 캐릭터 |
| 27 | 포격전 | `assets/artillery-card.jpg` | ✅ 일러스트 | 언덕 너머로 포탄을 쏘는 두 탱크 |
| 28 | 네온 핀볼 | `assets/pinball-card.jpg` | ✅ 일러스트 | 네온 핀볼 테이블과 은빛 공 |
| 29 | 숫자 밀기 | `assets/slide-card.jpg` | ✅ 일러스트 | 숫자 슬라이드 퍼즐 타일 |
| 30 | 불 끄기 | `assets/lights-card.jpg` | ✅ 일러스트 | 켜지고 꺼지는 노란 불빛 격자 |
| 31 | 보석 매치 | `assets/gems-card.jpg` | ✅ 일러스트 | 반짝이는 보석과 터지는 3매치 |
| 32 | 카드 짝 맞추기 | `assets/memory-card.jpg` | ✅ 일러스트 | 같은 그림 카드 두 장이 뒤집힌 순간 |
| 33 | 빛 순서 기억 | `assets/sequence-card.jpg` | ✅ 일러스트 | 빛나는 4색 원형 패드 |
| 34 | 파이프 연결 | `assets/pipes-card.jpg` | ✅ 일러스트 | 물이 흐르는 파이프 연결 퍼즐 |
| 35 | 네모 로직 | `assets/nonogram-card.jpg` | ✅ 일러스트 | 칸을 칠해 그림이 드러나는 네모 로직 |
| 36 | 버블 팡 | `assets/bubbles-card.jpg` | ✅ 일러스트 | 버블 슈터 조준과 터지는 버블 |
| 37 | 색 채우기 | `assets/flood-card.jpg` | ✅ 일러스트 | 왼쪽 위부터 퍼지는 색 채우기 |
| 38 | 타일 짝 잇기 | `assets/pairs-card.jpg` | ✅ 일러스트 | 두 번 꺾인 선으로 이어진 타일 짝 |
| 39 | 점과 상자 | `assets/dots-card.jpg` | ✅ 일러스트 | 점과 선, 완성된 상자들 |
| 40 | 오목 | `assets/gomoku-card.jpg` | ✅ 일러스트 | 오목 판 위 승리한 다섯 돌 |
| 41 | 리버시 | `assets/reversi-card.jpg` | ✅ 일러스트 | 뒤집히는 리버시 돌 |
| 42 | 솔리테어 | `assets/solitaire-card.jpg` | ✅ 일러스트 | 초록 테이블 위 솔리테어 카드 |
| 43 | 블랙잭 | `assets/blackjack-card.jpg` | ✅ 일러스트 | 에이스와 킹, 칩이 놓인 카드 테이블 |
| 44 | 숫자 야구 | `assets/baseball-card.jpg` | ✅ 일러스트 | 숨은 숫자 추리 (숫자 야구) |
| 45 | 반응 속도 | `assets/reaction-card.jpg` | ✅ 일러스트 | 빨강에서 초록으로 바뀌는 순간 탭 |
| 46 | 암산 레이스 | `assets/math-card.jpg` | ✅ 일러스트 | 빛나는 수학 기호와 두뇌 |
| 47 | 색깔 함정 | `assets/stroop-card.jpg` | ✅ 일러스트 | 색과 뜻이 엇갈리는 글자 블록 |
| 48 | 에임 트레이너 | `assets/aim-card.jpg` | ✅ 일러스트 | 과녁 중앙을 맞히는 조준선 |
| 49 | 다른 색 찾기 | `assets/oddcolor-card.jpg` | ✅ 일러스트 | 하나만 색이 다른 타일 격자 |
| 50 | 숫자 순서 찾기 | `assets/schulte-card.jpg` | ✅ 일러스트 | 흩어진 숫자를 순서대로 찾는 격자 |
| 51 | 바둑 묘수풀이 | `assets/baduk-card.jpg` | ✅ 일러스트 | 표시된 백 돌을 잡는 바둑 수읽기 |
| 52 | 떨어지는 블록 | `assets/fall-card.jpg` | ✅ 일러스트 | 떨어지는 블록을 돌려 줄을 지우는 퍼즐 |
| 53 | 운명의 소환진 | `assets/summon-card.jpg` | ✅ 일러스트 | 횃불 아래 소환진과 성문으로 몰려오는 마물 |
| 54 | 네온 마블 | `assets/marble-card.jpg` | ✅ 일러스트 | 구슬 대포가 빛나는 구슬을 쏘아 고대 사원 궤도를 따라 이어진 구슬 줄을 맞추는 장면 |
| 55 | 컬러 플로우 | `assets/flow-card.jpg` | ✅ 일러스트 | 같은 색 점들을 네온 길로 이어 빈칸 없이 판을 채우는 장면 |
| 56 | LAST CITY | `assets/last-city-card.jpg` | ✅ 일러스트 | - |
| 57 | 색칠 롤링 | `assets/colorroll-card.jpg` | ⬜ 임시 캡처 | 공을 굴려 보라색 판을 분홍색으로 칠하는 장면 |

## 프롬프트 (만들어야 할 것만)

### 57. 색칠 롤링 (`colorroll`)

- 파일: `assets/colorroll-card.jpg`
- 대표색: `#ff8fc7` (이 색이 그림의 주된 빛이 되도록)
- 장면: 공을 굴려 보라색 판을 분홍색으로 칠하는 장면

```
a cute striped ball rolling across a pastel purple board painting it bright pink, mint background, rounded dome and block obstacles, casual mobile puzzle game scene, dominant glow color #ff8fc7. Style: premium mobile arcade game key art, glossy neon on a very dark navy-black background, soft bloom and glow, subtle film grain, cinematic lighting, high detail, clean composition, vibrant but not oversaturated. No text, no letters, no numbers, no logos, no UI, no watermark. Aspect ratio 16:10 (1200x750). Keep the main subject in the upper two-thirds and slightly right of center; the bottom 30% should be darker and calm because a title is overlaid there.
```
