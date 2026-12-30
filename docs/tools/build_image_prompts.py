#!/usr/bin/env python3
"""
docs/IMAGE_PROMPTS.md 를 catalog.json + 아래 장면 설명(SCENE)으로 만듭니다.
새 게임을 추가하면 SCENE 에 한 줄 넣고 다시 실행: python3 docs/tools/build_image_prompts.py
"""
import json, os
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
CAT = json.load(open(os.path.join(os.path.dirname(__file__), 'catalog.json'), encoding='utf-8'))

STYLE = ("Style: premium mobile arcade game key art, glossy neon on a very dark navy-black background, "
         "soft bloom and glow, subtle film grain, cinematic lighting, high detail, clean composition, "
         "vibrant but not oversaturated. No text, no letters, no numbers, no logos, no UI, no watermark. "
         "Aspect ratio 16:10 (1200x750). Keep the main subject in the upper two-thirds and slightly right of center; "
         "the bottom 30% should be darker and calm because a title is overlaid there.")

# 게임별 장면 (영문 프롬프트 핵심 + 한국어 설명)
SCENE = {
 'shooting': ('a sleek blue fighter jet firing bright cyan bolts upward at three large red faceted enemy warships in a starry nebula, dark space', '파란 전투기가 붉은 적기 3대를 향해 위로 쏘아 올리는 장면'),
 'snake': ('a teal desert snake with cream and coral diamond scales crossing warm sand dunes toward a pink cactus fruit, cacti and sandstone rocks, long soft shadows', '모래사막에서 뱀이 선인장 열매를 향해 가는 장면'),
 'breakout': ('a dark iron cannonball smashing through a wall of clay bricks and carved stones inside a wooden shadow box, brick chunks flying toward the viewer, warm side light', '대포알이 벽돌 담을 뚫고 파편이 튀는 장면'),
 'runner': ('a small glowing violet cube character mid-jump over red neon spikes, running across a synthwave city rooftop at night, giant pink striped sun, purple skyline', '보라색 큐브가 신스웨이브 도시를 달리며 점프'),
 'tower': ('a tall stack of glossy colorful 3D blocks rising into a sunset sky above the clouds, one block sliding in from the side, slight perspective', '노을 하늘로 쌓아 올린 블록 탑'),
 'orbit': ('a tiny white spaceship slingshotting between several glowing planets with rings in deep space, dotted orbit paths, sparkling stars', '행성 사이를 도는 작은 우주선'),
 'dodge': ('a small wooden sailboat with a white and orange sail dodging black cannonballs on a bright turquoise sea, a big dark pirate galleon and splashing water columns ahead, a shark fin nearby, golden stars on the waves', '돛단배가 해적선의 포탄 사이를 빠져나가는 장면'),
 'blocks': ('an 8x8 dark puzzle board with glossy candy-colored square blocks, a row of blocks bursting into sparkles as it clears', '8x8 블록 퍼즐판, 한 줄이 터지는 순간'),
 'sudoku': ('a sleek 9x9 number puzzle grid glowing lime green, elegant digits, a highlighted row and box, calm and smart mood', '라임색으로 빛나는 스도쿠 판'),
 'cave': ('a small glowing arrow-shaped aircraft flying through a narrow winding neon-green crystal cave, glowing walls above and below, golden gems', '좁은 네온 동굴을 나는 비행체'),
 'ring': ('a large glowing circular ring with a bright pink highlighted arc and a white needle sweeping around it, energy sparks at the moment of a perfect hit', '돌아가는 바늘과 분홍 목표 구간의 링'),
 'archery': ('a stylized archer silhouette drawing a glowing golden bow, an arrow flying toward a colorful bullseye target on a hill at dusk, wind streaks', '석양 언덕에서 과녁을 겨눈 궁수'),
 'lanes': ('a glowing orange sports car speeding down a three-lane neon highway at night, other cars with taillights, golden coins, motion blur', '네온 고속도로를 달리는 주황 스포츠카'),
 'rocks': ('a sleek white spaceship blasting cyan laser bolts at large tumbling grey asteroids that crack into smaller pieces, golden ore crystals floating', '운석을 쏘아 부수는 우주선'),
 'hockey': ('a neon air hockey table seen from above, a cyan mallet striking a white puck that leaves a light trail toward a red goal', '네온 에어하키 테이블과 퍽'),
 'keeper': ('a pair of glowing green goalkeeper gloves diving to catch a spinning soccer ball in front of a bright white goal net under stadium lights', '공을 막는 골키퍼 장갑'),
 'whack': ('cute round brown moles popping up from holes in a warm wooden board, one golden mole sparkling, a playful tap burst', '구멍에서 튀어나온 두더지들'),
 'racer': ('a yellow race car seen from above drifting on a winding road through dark green fields, red-white curbs, a glowing fuel canister', '구불구불한 도로를 달리는 노란 레이싱카'),
 'survivor': ('a small lantern keeper in a mustard hooded cape holding a crossbow and a glowing lantern in a moonlit forest clearing, surrounded by grumpy purple mushroom creatures and a huge mossy stag beast behind, warm lantern light against blue night', '달밤 숲에서 등불을 든 주인공이 버섯 무리와 숲의 주인에게 둘러싸인 장면'),
 'marble': ('a glowing marble shooter cannon firing a purple marble at a winding track of colorful glossy marbles through a dark ancient temple toward a golden spiral gate', '구슬 대포가 빛나는 구슬을 쏘아 고대 사원 궤도를 따라 이어진 구슬 줄을 맞추는 장면'),
 'artillery': ('two small tanks on opposite sides of a dark hill, a glowing cannon shell arcing through a purple dusk sky, explosion crater, wind streaks', '언덕 너머로 포탄을 쏘는 두 탱크'),
 'pinball': ('a vertical neon pinball table with glowing pink bumpers, cyan flippers and a shiny silver ball in motion, sparks on impact', '네온 핀볼 테이블과 은빛 공'),
 'slide': ('a 4x4 sliding number puzzle made of glossy blue tiles with one empty slot, one tile sliding with motion trail', '숫자 슬라이드 퍼즐 타일'),
 'sequence': ('a circular four-color pad (mint, red, yellow, blue) with one segment brightly lit, musical note glow, dark center hub', '빛나는 4색 원형 패드'),
 'pipes': ('a grid of glowing teal pipes connecting from a central water tank to small houses, water light flowing through connected pipes', '물이 흐르는 파이프 연결 퍼즐'),
 'bubbles': ('a ceiling full of glossy colorful bubbles, a shooter at the bottom firing a bubble with a dotted aim line bouncing off the wall, bubbles popping', '버블 슈터 조준과 터지는 버블'),
 'flood': ('a mosaic grid of vivid colored squares with a color flood spreading from the top-left corner like liquid paint', '왼쪽 위부터 퍼지는 색 채우기'),
 'flow': ('glowing neon paths in red, blue, green, yellow, purple and pink connecting matching colored dots on a dark grid, no empty cells', '같은 색 점들을 네온 길로 이어 빈칸 없이 판을 채우는 장면'),
 'pairs': ('cream-colored mahjong-like tiles with colorful symbols, a glowing green line with two bends connecting two matching tiles', '두 번 꺾인 선으로 이어진 타일 짝'),
 'dots': ('a grid of white dots with cyan and red lines drawn between them, small completed boxes glowing cyan and red', '점과 선, 완성된 상자들'),
 'gomoku': ('a wooden go board with black and white stones, five black stones in a diagonal row glowing golden as a winning line', '오목 판 위 승리한 다섯 돌'),
 'reversi': ('a green felt reversi board with black and white discs, several discs mid-flip in the air, soft glow', '뒤집히는 리버시 돌'),
 'solitaire': ('a fan of classic playing cards on a deep green felt table, a king and queen card cascade, foundation piles with aces', '초록 테이블 위 솔리테어 카드'),
 'baseball': ('three glowing number tiles with question-mark silhouettes, a baseball and bat icon glow, hint markers S and B shown as abstract colored dots', '숨은 숫자 추리 (숫자 야구)'),
 'reaction': ('a bold split scene: deep red waiting screen transitioning to bright green with a finger tap burst, a stopwatch glow', '빨강에서 초록으로 바뀌는 순간 탭'),
 'math': ('floating glowing arithmetic symbols (plus, minus, multiply) and abstract digit shapes swirling around a brain-shaped light, golden energy', '빛나는 수학 기호와 두뇌'),
 'stroop': ('large bold abstract word-shaped blocks painted in mismatched bright colors (red, blue, green, yellow), playful brain-teaser mood (no readable letters)', '색과 뜻이 엇갈리는 글자 블록'),
 'aim': ('several red-white bullseye targets floating in a dark grid space, a crosshair hitting the center with a golden burst', '과녁 중앙을 맞히는 조준선'),
 'oddcolor': ('a grid of rounded tiles all in the same soft green except one tile in a slightly different shade, subtle glow on the odd one', '하나만 색이 다른 타일 격자'),
 'schulte': ('a 5x5 grid of tiles with scattered colorful abstract numeral shapes, a quick tap trail connecting them in sequence', '흩어진 숫자를 순서대로 찾는 격자'),
 'baduk': ('a glowing wooden go board seen from above with black and white stones, a small group of white stones encircled by a pulsing red target ring and a black stone landing to capture them', '표시된 백 돌을 잡는 바둑 수읽기'),
 'fall': ('a tall glowing neon well filled with stacked four-square blocks in pink, cyan, yellow and mint, a bright horizontal row bursting into light as a long bar drops into a gap', '떨어지는 블록을 돌려 줄을 지우는 퍼즐'),
 'colorroll': ('a cute striped ball rolling across a pastel purple board painting it bright pink, mint background, rounded dome and block obstacles, casual mobile puzzle game scene', '공을 굴려 보라색 판을 분홍색으로 칠하는 장면'),
}

def build():
    lines = ['# 이미지 생성 프롬프트 모음', '',
             '> 게임 카드 그림을 이미지 생성 AI(예: Codex, ChatGPT 이미지, Midjourney)로 만들 때 쓰는 프롬프트입니다.',
             '> 모든 게임 카드 그림이 일러스트로 채워져 있습니다. 새 게임 카드는 아래 프롬프트로 만들어 **같은 파일 이름으로 저장하면** 바로 바뀝니다.',
             '> 이 문서는 `python3 docs/tools/build_image_prompts.py`로 자동 생성합니다. 새 게임은 그 파일의 `SCENE`에 한 줄 추가하세요.', '',
             '## 공통 규격', '',
             '| 항목 | 값 |', '|---|---|',
             '| 크기 | **1200 × 750 px** (16:10) |', '| 형식 | JPG, 품질 80~85 |', '| 용량 | **200KB 이하** |',
             '| 저장 위치 | `assets/<게임id>-card.jpg` (아래 표의 경로 그대로) |',
             '| 금지 | 글자·숫자·로고·UI·워터마크 (제목은 사이트가 위에 얹음) |',
             '| 구도 | 주인공은 위쪽 2/3, 살짝 오른쪽. 아래 30%는 어둡게 (제목이 올라감) |', '',
             '### 모든 프롬프트 뒤에 붙일 공통 스타일 (영문)', '', '```', STYLE, '```', '',
             '### 작업 순서 (Codex 등으로 일괄 작업할 때)', '',
             '1. 아래 표에서 게임 하나를 골라 `프롬프트` + 공통 스타일을 합쳐 이미지 생성',
             '2. 1200×750으로 잘라 JPG 200KB 이하로 저장 (예: `cwebp`가 아닌 **JPG**)',
             '3. `assets/<id>-card.jpg`로 덮어쓰기',
             '4. 다 넣었으면 `docs/tools/catalog.json`에서 해당 게임의 `"art": "capture"`를 `"art": "illust"`로 바꾸기 (다음 캡처 때 덮어쓰지 않도록)',
             '5. 브라우저에서 메인 페이지를 열어 카드가 잘 보이는지 확인', '',
             '### 사이트 공유 이미지 (선택)', '',
             '- 파일: `assets/images/og.jpg` (1200 × 630) — 카카오톡·X 공유 미리보기',
             '- 프롬프트: `a collage of neon arcade game scenes (spaceship, snake, bricks, puzzle grid, cards) arranged around a glowing center, dark background, inviting and energetic, room in the center-left for a title` + 공통 스타일(비율만 1200x630)', '',
             '## 게임별 프롬프트', '',
             '| # | 게임 | 파일 | 현재 그림 | 장면(한국어) |', '|---|---|---|---|---|']
    todo = []
    for i, g in enumerate(CAT):
        sc = SCENE.get(g['id'])
        state = '✅ 일러스트' if g.get('art') == 'illust' else '⬜ 임시 캡처'
        lines.append(f"| {i+1} | {g['name']} | `assets/{g['id']}-card.jpg` | {state} | {sc[1] if sc else '-'} |")
        if g.get('art') != 'illust' and sc: todo.append((i + 1, g, sc))
    lines += ['', '## 프롬프트 (만들어야 할 것만)', '']
    if not todo:
        lines.append(f'만들어야 할 카드가 없습니다. {len(CAT)}개 게임 전부 일러스트입니다.')
    for n, g, sc in todo:
        style = STYLE
        lines += [f"### {n}. {g['name']} (`{g['id']}`)", '',
                  f"- 파일: `assets/{g['id']}-card.jpg`", f"- 대표색: `{g['accent']}` (이 색이 그림의 주된 빛이 되도록)", f"- 장면: {sc[1]}", '',
                  '```', f"{sc[0]}, dominant glow color {g['accent']}. {style}", '```', '']
    open(os.path.join(ROOT, 'docs', 'IMAGE_PROMPTS.md'), 'w', encoding='utf-8').write('\n'.join(lines))
    missing = [g['id'] for g in CAT if g.get('art') != 'illust' and g['id'] not in SCENE]
    print('IMAGE_PROMPTS.md 생성:', len(todo), '개 프롬프트', ('/ 장면 없음: ' + ', '.join(missing)) if missing else '')

if __name__ == '__main__':
    build()
