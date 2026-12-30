(function () {
  'use strict';
  /* 색칠 롤링
     - 공은 벽·장애물에 부딪힐 때까지 구르고, 지나간 칸과 진행 방향 양옆 칸을 칠한다(넓은 롤러).
     - 모든 칸을 칠하면 다음 레벨. 적게 움직일수록 별이 많다(best = 최소 이동수, sol = 그 풀이).
     - 지도 글자: . 바닥  # 장애물  S 시작  o 멈춤판  ^ v < > 방향판  P 분홍 물감  B 하늘 물감
     - want가 있는 레벨은 칸마다 정해진 색(p 분홍, b 하늘)으로 칠해야 한다.
     - 레벨을 고치면 node docs/tools/colorroll_levels.js 로 검사한다.
     - 화면: 휴대폰에서는 판을 확대하고 카메라(view)가 공을 따라간다. 태블릿·PC는 판 전체를 보여 준다.
     - 그림은 3D 장면(assets/arcade/3d/colorroll.js)이 그리고, 못 쓰는 기기에서는 아래 2D로 그린다. */
  var A = Arcade, fx = new A.FX();
  var LEVELS = [
    { best: 5, sol: 'DRULD', tip: '화면을 밀면 공이 벽까지 굴러가요', map: ['.....', '.....', '.#...', '.S...', '.....', '....#', '#...#'] },
    { best: 6, sol: 'ULRDLU', tip: '적게 움직일수록 별을 더 받아요', map: ['#.....', '....#.', '......', '......', '......', '..#...', '...S..', '....##'] },
    { best: 8, sol: 'LRULDULD', map: ['#....#', '..##..', '......', '......', '......', '......', '......', '.#..#.', '....S.'] },
    { best: 7, sol: 'DLULDRD', tip: '동그란 멈춤판에서는 공이 멈춰요', map: ['......', '......', 'o.#...', '#....S', '......', '......', '......', '...#..'] },
    { best: 9, sol: 'UULDRULDD', map: ['...#...', '.#.#.#.', '.......', '.......', '....o..', '..o....', '.#.#.#.', '.......', '..S....'] },
    { best: 11, sol: 'ULURLDRULDR', map: ['.......', '..##.#.', '.......', '..###..', '..#...#', '.#...S.', '.......', '..o.o..', '.......', '.......'] },
    { best: 7, sol: 'UDLUULD', tip: '화살표를 밟으면 그 방향으로 꺾여요', map: ['......', '......', '......', '......', '>...#.', '...#.S', '......', '.....#'] },
    { best: 9, sol: 'LDLURULDR', map: ['..#...#', '.......', '...#...', '.#..<.S', '.......', 'v#.....', '.......', '.......', '#...#..'] },
    { best: 11, sol: 'LULRDLDLLUD', map: ['...#...', '.......', '.......', '>S..#..', '.......', '.......', '..#.#..', '...<..#', '..##...', '.o.....'] },
    { best: 6, sol: 'DURDUL', tip: '물감을 밟으면 색이 바뀌어요. 칸의 표시와 같은 색으로 칠하세요', map: ['P...#', 'S#...', '.....', '.....', 'B....', '.....', '.....'],
      want: ['pppp#', 'p#ppp', 'bbppp', 'bbppp', 'bbppp', 'bbppp', 'bbppp'] },
    { best: 8, sol: 'LRDLDRLU', map: ['#....P', '.....S', '..#...', '......', '.#....', '.....#', '......', '...B..'],
      want: ['#ppppp', 'bbpppp', 'bb#ppp', 'bbpppp', 'b#pppp', 'bbppp#', 'bbbbbb', 'bbbbbb'] },
    { best: 9, sol: 'URDLLDRUD', map: ['.P...o#', 'B....v.', '...#...', '...#...', '......#', '.......', '.......', '.S.#...', '#...^..'],
      want: ['pbbbpp#', 'bbbbppp', 'bbb#ppp', 'bbb#ppp', 'bbbbpp#', 'bbbbppp', 'bbbbppp', 'bbb#ppp', '#bbbppp'] }
  ];
  var DIRS = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] }, ARROW = { '^': [0, -1], 'v': [0, 1], '<': [-1, 0], '>': [1, 0] };
  var PAINT = ['', '#ff6db3', '#3fb8ff'], EL = 0.866; // EL: 비스듬한 3D 카메라에서 세로가 눌려 보이는 비율
  var SAVE = 'neowa_colorroll_save';
  var calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  var L, level = 0, serial = 0, score = 0, movesAll = 0, starsAll = 0, moves, grid, GW, GH, painted, got, total, okCount;
  var ball, moving = null, queue = [], trail, hist = [], hintOn, hintDir, clearT = 0, doneT = 0, squash = 0, kick = null, bestAtStart = 0, combo = 0;
  var ev = []; // 그림 쪽(3D 또는 2D)이 가져가 효과로 바꾸는 사건 목록

  /* ---------- 규칙 ---------- */
  function wall(x, y) { return x < 0 || y < 0 || x >= GW || y >= GH || grid[y][x] === '#'; }
  function right(x, y) { return L.want ? painted[y][x] === (L.want[y].charAt(x) === 'b' ? 2 : 1) : painted[y][x] > 0; }
  function pct() { return total ? Math.floor(okCount * 100 / total) : 0; }
  function push(e) { ev.push(e); if (ev.length > 260) ev.splice(0, ev.length - 260); }
  function paintCell(x, y, c, dx, dy, side) {
    if (wall(x, y) || painted[y][x] === c) return;
    var was = right(x, y);
    painted[y][x] = c;
    var now = right(x, y);
    okCount += (now ? 1 : 0) - (was ? 1 : 0);
    if (now && !got[y][x]) { got[y][x] = 1; score += 10; combo++; }
    push({ t: 'paint', x: x, y: y, c: c, dx: dx, dy: dy, side: side });
  }
  function paintAt(x, y, c, dx, dy) {
    paintCell(x, y, c, dx, dy, 0);
    paintCell(x + dy, y + dx, c, dx, dy, 1);
    paintCell(x - dy, y - dx, c, dx, dy, -1);
  }
  function stars() {
    var s = moves <= L.best + 1 ? 3 : moves <= L.best + 4 ? 2 : 1;
    return hintOn ? Math.min(2, s) : s;
  }
  function loadLevel(n) {
    level = n; L = LEVELS[n - 1]; serial++;
    GH = L.map.length; GW = L.map[0].length; grid = [];
    painted = []; got = []; total = 0; okCount = 0; moves = 0; trail = ''; hist = []; queue = []; hintOn = false; hintDir = null;
    for (var y = 0; y < GH; y++) {
      grid.push([]); painted.push([]); got.push([]);
      for (var x = 0; x < GW; x++) {
        var ch = L.map[y].charAt(x);
        if (ch === 'S') { ball = { x: x, y: y, fx: x, fy: y, c: 1 }; ch = '.'; }
        grid[y].push(ch); painted[y].push(0); got[y].push(0); if (ch !== '#') total++;
      }
    }
    moving = null; clearT = 0; squash = 0; kick = null; ev.length = 0; combo = 0;
    paintCell(ball.x, ball.y, 1, 0, 0, 0); ev.length = 0;
    view.all = false; view.introT = calm ? 0.2 : 1.1; layout(true);
    tip(L.tip); hud();
  }
  function snap() { return { x: ball.x, y: ball.y, c: ball.c, p: painted.map(function (r) { return r.slice(); }), g: got.map(function (r) { return r.slice(); }), ok: okCount, s: score, m: moves, t: trail }; }
  function restore(h) {
    ball.x = ball.fx = h.x; ball.y = ball.fy = h.y; ball.c = h.c; painted = h.p; got = h.g; okCount = h.ok; score = h.s; moves = h.m; trail = h.t;
    moving = null; queue = []; squash = 0; kick = null; hintDir = null;
    push({ t: 'back' }); hud();
  }
  function busy() { return S.state !== 'playing' || clearT > 0 || doneT > 0; }
  function undo() {
    if (busy()) return;
    if (!hist.length) { A.sfx('wall', 1.2); return; }
    restore(hist.pop()); A.sfx('flip', 1.1);
  }
  // 다시: 확인 창 대신 '되돌리기'로 취소할 수 있게 지금 모습을 남겨 둔다
  function restartLevel() {
    if (busy() || !trail) return;
    var keep = hist.slice(), now = moving ? null : snap(), first = hist[0];
    if (!first) return;
    restore({ x: first.x, y: first.y, c: first.c, p: first.p.map(function (r) { return r.slice(); }), g: first.g.map(function (r) { return r.slice(); }), ok: first.ok, s: first.s, m: 0, t: '' });
    hist = keep; if (now) hist.push(now);
    A.sfx('click');
  }
  function hint() {
    if (busy() || moving) return;
    if (L.sol.indexOf(trail) !== 0) { restartLevel(); tip('처음 자리에서 다시 알려 드릴게요'); }
    hintOn = true; hintDir = DIRS[L.sol.charAt(trail.length)] || null;
    A.sfx('ding'); hud();
  }
  function toggleView() { if (busy()) return; view.all = !view.all; view.introT = 0; A.sfx('tap'); tools(); }

  // 화면에서 민 방향(vx, vy)을 판의 방향으로 (가로 화면에서는 판을 90도 돌려 보여 준다)
  function press(vx, vy) {
    if (busy()) return;
    var d = view.rot ? [-vy, vx] : [vx, vy];
    if (moving) { if (queue.length < 2) queue.push(d); return; } // 구르는 동안 누른 방향도 기억
    slide(d[0], d[1]);
  }
  function slide(dx, dy) {
    var x = ball.x, y = ball.y, c = ball.c, pts = [[x, y]], path = [], stop = 'wall', d0x = dx, d0y = dy;
    while (!wall(x + dx, y + dy) && path.length < 80) {
      x += dx; y += dy;
      var ch = grid[y][x];
      if (ch === 'P') c = 1; else if (ch === 'B') c = 2;
      path.push({ x: x, y: y, dx: dx, dy: dy, c: c, ch: ch }); pts.push([x, y]);
      if (ch === 'o') { stop = 'pad'; break; }
      if (ARROW[ch]) { dx = ARROW[ch][0]; dy = ARROW[ch][1]; }
    }
    view.introT = 0;
    if (!path.length) { // 바로 옆이 벽
      kick = { dx: dx, dy: dy, p: 0.25, t: 0 }; push({ t: 'hit', x: x, y: y, dx: dx, dy: dy, p: 0.15 });
      A.sfx('wall', 0.9); return;
    }
    hist.push(snap()); if (hist.length > 200) hist.splice(1, 1); // 맨 앞(처음 모습)은 '다시'에 쓰므로 남긴다
    moves++; combo = 0; hintDir = null; view.all = false;
    for (var k in DIRS) if (DIRS[k][0] === d0x && DIRS[k][1] === d0y) trail += k;
    var n = path.length;
    moving = { path: path, pts: pts, i: 0, len: n, dx: d0x, dy: d0y, ex: dx, ey: dy, stop: stop, dur: 0.1 + 0.045 * n, t: 0, v: 0 };
    kick = null; tip(''); A.sfx('turn', 1.1); hud();
  }
  function finishMove(m) {
    var p = Math.min(1, 0.3 + m.len / 9);
    if (m.stop === 'wall') { // 쿵: 세게 구를수록 크게
      squash = 0.24; kick = { dx: m.ex, dy: m.ey, p: p, t: 0 };
      push({ t: 'hit', x: ball.x, y: ball.y, dx: m.ex, dy: m.ey, p: p });
      if (!calm) { fx.shake(3 + 7 * p, 0.12 + 0.1 * p); if (!queue.length && p > 0.55 && S.slow) S.slow(0.12, 0.045); }
      sound('crhit', 1.25 - 0.4 * p); A.vibrate(Math.round(8 + 18 * p));
    } else { squash = 0.18; push({ t: 'pad', x: ball.x, y: ball.y }); A.sfx('land', 1.2); A.vibrate(10); }
    if (combo >= 6) { var q = screen(ball.x, ball.y, 1.2); fx.text(q.x, q.y - 34, '+' + combo * 10, '#ffffff', 20 + Math.min(10, combo / 2)); }
    if (okCount >= total) finishLevel();
    hud();
  }
  function finishLevel() {
    var st = stars(), bonus = 200 + level * 50 + st * 150 + (moves <= L.best && !hintOn ? 100 : 0);
    score += bonus; starsAll += st; movesAll += moves; queue = []; view.all = true; view.introT = 0;
    push({ t: 'clear', x: ball.x, y: ball.y });
    S.banner('★★★'.slice(0, st) + '☆☆☆'.slice(0, 3 - st), moves + '번 만에 완성 · +' + A.fmt(bonus));
    A.sfx('level'); A.vibrate([20, 40, 40]);
    // 중간에 그만둬도 최고기록과 이어하기가 남도록 레벨마다 저장
    if (score > A.getInt(S.bestKey)) A.set(S.bestKey, score);
    if (level >= LEVELS.length) { doneT = 1.9; A.set(SAVE, ''); }
    else { clearT = 1.7; A.set(SAVE, JSON.stringify({ l: level + 1, s: score, m: movesAll, st: starsAll })); }
  }
  function saved() {
    try { var o = JSON.parse(A.get(SAVE, '') || 'null'); if (o && o.l > 1 && o.l <= LEVELS.length && o.s >= 0) return o; } catch (e) {}
    return null;
  }
  function reset() {
    var o = S.state === 'ready' && resume ? saved() : null;
    score = o ? o.s : 0; movesAll = o ? o.m || 0 : 0; starsAll = o ? o.st || 0 : 0; doneT = 0; bestAtStart = S.best;
    fx.clear(); loadLevel(o ? o.l : 1); levelBanner();
  }
  function levelBanner() { S.banner('LEVEL ' + level, (L.best + 1) + '번 안에 ★★★'); }

  function update(dt) {
    fx.update(dt); camera(dt);
    if (squash > 0) squash -= dt;
    if (kick) { kick.t += dt; if (kick.t > 0.3) kick = null; }
    if (doneT > 0) {
      doneT -= dt;
      if (doneT <= 0) { S.best = bestAtStart; S.gameOver(score, [['레벨', LEVELS.length + '개'], ['별', starsAll + '/' + LEVELS.length * 3], ['이동', movesAll + '번']], { kick: 'ALL CLEAR!', win: true }); refreshStart(); }
      return;
    }
    if (clearT > 0) { clearT -= dt; if (clearT <= 0) { loadLevel(level + 1); levelBanner(); } return; }
    if (!moving) return;
    var m = moving; m.t += dt;
    var k = Math.min(1, m.t / m.dur);
    // 벽으로 갈 때는 점점 빨라져 쿵 부딪히고, 멈춤판으로 갈 때는 부드럽게 선다
    var e = m.stop === 'wall' ? 0.4 * k + 0.6 * k * k : 1.7 * k - 0.7 * k * k, dist = e * m.len;
    m.v = (m.stop === 'wall' ? 0.4 + 1.2 * k : 1.7 - 1.4 * k) * m.len / m.dur;
    var i = Math.min(m.len - 1, Math.floor(dist)), f = Math.min(1, dist - i), a = m.pts[i], b = m.pts[i + 1];
    ball.fx = a[0] + (b[0] - a[0]) * f; ball.fy = a[1] + (b[1] - a[1]) * f; m.dx = b[0] - a[0]; m.dy = b[1] - a[1];
    var before = combo;
    while (m.i < m.len && (dist >= m.i + 0.5 || k >= 1)) {
      var c = m.path[m.i++], turned = ARROW[c.ch];
      if (c.c !== ball.c) { ball.c = c.c; push({ t: 'color', x: c.x, y: c.y, c: c.c }); A.sfx('splash', 1.2); }
      ball.x = c.x; ball.y = c.y;
      paintAt(c.x, c.y, c.c, c.dx, c.dy);
      if (turned) { push({ t: 'arrow', x: c.x, y: c.y }); A.sfx('whoosh', 1.3); }
    }
    if (combo > before) sound('crpaint', 0.85 + Math.min(1.1, combo * 0.045)); // 많이 칠할수록 음이 올라간다
    if (k >= 1) {
      ball.fx = ball.x; ball.fy = ball.y; moving = null; finishMove(m);
      if (!busy() && queue.length) { var q = queue.shift(); slide(q[0], q[1]); }
    }
    hud();
  }

  // 게임 전용 소리 (sound.js가 늦게 도착할 수 있어 처음 쓸 때 등록)
  var added = false;
  function sound(name, pitch) {
    if (!added && A.sfx.add) {
      added = true;
      A.sfx.add('crpaint', [{ w: 'sine', f: 420, f2: 700, d: 0.07, v: 0.16 }, { n: 1, ft: 'bandpass', f: 1500, f2: 600, d: 0.05, v: 0.07 }]);
      A.sfx.add('crhit', [{ w: 'sine', f: 190, f2: 60, d: 0.17, v: 0.5 }, { n: 1, f: 1400, f2: 240, d: 0.06, v: 0.22 }, { w: 'triangle', f: 640, f2: 420, d: 0.06, v: 0.1 }]);
    }
    A.sfx(name, pitch);
  }

  /* ---------- 카메라 ----------
     px: 한 칸의 크기(논리 단위), u·v: 화면 가운데에 놓을 곳(판 가운데 기준, 화면 방향), cy: 판이 놓일 화면 세로 가운데 */
  var view = { px: 60, u: 0, v: 0, rot: false, cy: 0, top: 0, bot: 0, whole: 60, zoom: 60, all: false, introT: 0, k: EL };
  function layout(jump) {
    var s = shell(); if (!s || !L) return;
    var css = s.cssScale || 1, W = s.W, H = s.H;
    view.k = G3.on ? EL : 1;
    view.top = (s.land ? 14 : 78) / css; view.bot = (s.land ? 14 : 78) / css;
    view.rot = !!s.land && GH > GW;
    var VW = view.rot ? GH : GW, VH = view.rot ? GW : GH, free = H - view.top - view.bot;
    var fw = W / (VW + 1.1), fh = free / (VH * view.k + 1.1);
    if (G3.on) { var near = VH * 0.115 * Math.min(fw, fh) / H; fw /= 1 + near; fh /= 1 + near * 0.6; } // 원근 때문에 앞쪽이 더 크게 보이는 만큼 여유
    view.whole = Math.min(fw, fh); view.cy = view.top + free / 2;
    var phone = Math.min(W, H) * css <= 520;
    // 휴대폰: 세로로 긴 화면이 차도록 확대하되 전체 크기의 1.25~1.5배, 가로로 다섯 칸쯤은 늘 보이게
    view.zoom = phone ? Math.max(Math.min(fh, view.whole * 1.5, Math.max(W / 4.9, view.whole)), Math.min(view.whole * 1.25, Math.max(W / 4.9, view.whole))) : view.whole;
    if (jump) { view.px = view.whole; view.u = view.v = 0; }
    tools();
  }
  function camera(dt) {
    if (!L) return;
    if (view.k !== (G3.on ? EL : 1)) layout(false);
    if (view.introT > 0) view.introT -= dt;
    var s = S, whole = view.all || view.introT > 0, px = whole ? view.whole : view.zoom;
    var VW = view.rot ? GH : GW, VH = view.rot ? GW : GH;
    view.px += (px - view.px) * (1 - Math.exp(-dt * 5));
    var bx = ball.fx - GW / 2 + 0.5, by = ball.fy - GH / 2 + 0.5;
    if (moving) { bx += moving.dx * 0.8; by += moving.dy * 0.8; } // 굴러가는 쪽을 조금 먼저 보여 준다
    var u = view.rot ? by : bx, v = view.rot ? -bx : by;
    var lu = VW / 2 + 0.7 - s.W / (2 * view.px), lv = VH / 2 + 0.8 - (s.H - view.top - view.bot) / (2 * view.px * view.k);
    u = lu > 0.05 && !whole ? A.clamp(u, -lu, lu) : whole ? 0 : u * 0.05;
    v = lv > 0.05 && !whole ? A.clamp(v, -lv, lv) : whole ? 0 : v * 0.05;
    var r = 1 - Math.exp(-dt * (moving ? 8 : 5));
    view.u += (u - view.u) * r; view.v += (v - view.v) * r;
  }
  // 판의 칸 → 화면 좌표 (h: 바닥에서 뜬 높이)
  function screen(x, y, h) {
    if (G3.on && G3.mod && G3.mod.screen) return G3.mod.screen(x, y, h || 0);
    var bx = x - GW / 2 + 0.5, by = y - GH / 2 + 0.5, u = view.rot ? by : bx, v = view.rot ? -bx : by;
    return { x: S.W / 2 + (u - view.u) * view.px, y: view.cy + (v - view.v) * view.px };
  }

  var G3 = { on: false, draw: function () { return false; } };
  A.load3D = A.load3D || function (id, get, done) { var s = document.createElement('script'); s.src = '../assets/arcade/g3d.js?v=1'; s.onload = function () { done(A.G3D.boot(id, get, { ver: 2 })); }; document.head.appendChild(s); };
  A.load3D('colorroll', function () {
    return { serial: serial, grid: grid, GW: GW, GH: GH, want: L && L.want, painted: painted, right: right, ball: ball, moving: moving, squash: squash, kick: kick, view: view, ev: ev, hint: hintDir, paint: PAINT, calm: calm };
  }, function (h) { G3 = h; });

  /* ---------- 2D 그리기 (3D를 못 쓰는 기기용) ---------- */
  function cells(c, fn) { for (var y = 0; y < GH; y++) for (var x = 0; x < GW; x++) { var q = screen(x, y); fn(x, y, q.x, q.y); } }
  function render2d(c) {
    var W = S.W, H = S.H, P = view.px, i, g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#a5ecda'); g.addColorStop(1, '#66d3c4');
    c.fillStyle = g; c.fillRect(-20, -20, W + 40, H + 40);
    while (ev.length) {
      var e = ev.shift(), q = e.x == null ? null : screen(e.x, e.y);
      if (e.t === 'paint') fx.burst(q.x, q.y, PAINT[e.c], 4, 130, 0.35, 3);
      else if (e.t === 'hit') { var w = screen(e.x + e.dx * 0.5, e.y + e.dy * 0.5); fx.burst(w.x, w.y, '#fff3dc', Math.round(4 + 14 * e.p), 120 + 200 * e.p, 0.4, 3); fx.ring(w.x, w.y, '#ffffff', P * (0.5 + e.p), 0.25); }
      else if (e.t === 'color') fx.ring(q.x, q.y, PAINT[e.c], P, 0.35);
      else if (e.t === 'clear') for (i = 0; i < 6; i++) fx.burst(W * (0.15 + 0.14 * i), view.cy, ['#ff6db3', '#ffd166', '#3fb8ff'][i % 3], 14, 320, 0.8, 4);
    }
    var a = screen(-0.5, -0.5), b = screen(GW - 0.5, GH - 0.5), x0 = Math.min(a.x, b.x), y0 = Math.min(a.y, b.y);
    c.fillStyle = '#5b4b9e'; A.rr(c, x0 - P * 0.2, y0 - P * 0.2, Math.abs(b.x - a.x) + P * 0.4, Math.abs(b.y - a.y) + P * 0.4, P * 0.3); c.fill();
    cells(c, function (x, y, px, py) {
      var ch = grid[y][x], s = P * 0.94;
      if (ch === '#') { c.fillStyle = '#cbb68e'; A.rr(c, px - s / 2, py - s / 2, s, s, P * 0.18); c.fill(); c.fillStyle = '#fff3dc'; A.rr(c, px - s / 2, py - s / 2 - P * 0.1, s, s * 0.94, P * 0.18); c.fill(); return; }
      c.fillStyle = painted[y][x] ? PAINT[painted[y][x]] : (x + y) % 2 ? '#7a68c9' : '#8674d4';
      A.rr(c, px - s / 2, py - s / 2, s, s, P * 0.14); c.fill();
      if (L.want && !right(x, y)) {
        var blue = L.want[y].charAt(x) === 'b';
        c.fillStyle = '#fff'; c.beginPath(); c.arc(px, py, P * 0.2, 0, 7); c.fill(); c.fillStyle = PAINT[blue ? 2 : 1];
        if (blue) { c.save(); c.translate(px, py); c.rotate(Math.PI / 4); c.fillRect(-P * 0.1, -P * 0.1, P * 0.2, P * 0.2); c.restore(); } else { c.beginPath(); c.arc(px, py, P * 0.13, 0, 7); c.fill(); }
      }
      if (ch === 'o') { c.strokeStyle = '#fff'; c.lineWidth = P * 0.09; c.beginPath(); c.arc(px, py, P * 0.3, 0, 7); c.stroke(); c.fillStyle = '#ffd166'; c.beginPath(); c.arc(px, py, P * 0.12, 0, 7); c.fill(); }
      else if (ch === 'P' || ch === 'B') { c.fillStyle = '#fff'; c.beginPath(); c.arc(px, py, P * 0.38, 0, 7); c.fill(); c.fillStyle = PAINT[ch === 'P' ? 1 : 2]; c.beginPath(); c.arc(px, py, P * 0.3, 0, 7); c.fill(); }
      else if (ARROW[ch]) arrow2d(c, px, py, ARROW[ch], P * 0.62, '#ffd166');
    });
    if (hintDir) { var h = screen(ball.x + hintDir[0], ball.y + hintDir[1]); arrow2d(c, h.x, h.y, hintDir, P * (0.8 + 0.1 * Math.sin(S.time * 8)), '#ffffff'); }
    var bq = screen(ball.fx, ball.fy), off = kick ? -Math.sin(Math.min(1, kick.t / 0.22) * Math.PI) * 0.16 * kick.p : 0;
    if (off) { var o = screen(ball.fx + kick.dx * off, ball.fy + kick.dy * off); bq = o; }
    c.fillStyle = 'rgba(30,16,70,.28)'; c.beginPath(); c.arc(bq.x, bq.y + P * 0.08, P * 0.42, 0, 7); c.fill();
    c.fillStyle = '#fff7e6'; c.beginPath(); c.arc(bq.x, bq.y, P * 0.42, 0, 7); c.fill();
    c.fillStyle = PAINT[ball.c]; c.beginPath(); c.arc(bq.x, bq.y, P * 0.22, 0, 7); c.fill();
  }
  function arrow2d(c, px, py, d, s, col) {
    var vx = view.rot ? d[1] : d[0], vy = view.rot ? -d[0] : d[1];
    c.save(); c.translate(px, py); c.rotate(Math.atan2(vy, vx)); c.scale(s, s); c.fillStyle = col;
    c.beginPath(); c.moveTo(0.5, 0); c.lineTo(0.02, -0.45); c.lineTo(0.02, -0.16); c.lineTo(-0.45, -0.16); c.lineTo(-0.45, 0.16); c.lineTo(0.02, 0.16); c.lineTo(0.02, 0.45); c.closePath(); c.fill(); c.restore();
  }
  function render(c, dt) {
    if (!L) loadLevel(1);
    if (G3.draw(c, fx)) return;
    var o = fx.offset();
    c.save(); c.translate(o[0], o[1]); render2d(c); fx.draw(c); c.restore(); fx.drawFlash(c, S.W, S.H);
  }

  /* ---------- 점수판·버튼 ---------- */
  var $ = function (id) { return document.getElementById(id); }, stageEl = $('stage'), last = '';
  var css = document.createElement('style');
  css.textContent = '.cr-prog{display:flex;align-items:center;gap:6px;margin-top:4px;font-family:var(--f-num);font-weight:700;font-size:14px;line-height:1;text-shadow:0 1px 4px rgba(0,0,0,.9)}' +
    '.cr-prog .h-bar{width:84px;height:8px;background:rgba(255,255,255,.3)}' +
    '.cr-stars{font-size:16px;line-height:1;margin-top:4px;letter-spacing:1px;color:var(--gold);text-shadow:0 1px 3px rgba(0,0,0,.8)}.cr-stars i{font-style:normal;color:rgba(255,255,255,.38)}' +
    '.cr-tools{position:absolute;left:10px;right:10px;bottom:10px;display:flex;justify-content:center;gap:6px;z-index:1;transition:opacity .25s}' +
    '.cr-tools button{flex:1;max-width:104px;min-height:52px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border-radius:16px;background:rgba(43,28,86,.42);color:#fff;font-size:12px;font-weight:700;white-space:nowrap}' +
    '.cr-tools button:active,.cr-tools button.on{background:var(--accent);color:var(--accent-ink)}.cr-tools svg{width:20px;height:20px}' +
    'body:not([data-state="playing"]) .cr-tools,body:not([data-state="playing"]) .cr-tip{opacity:0;pointer-events:none}' +
    '.g-panel .cr-prog{width:100%}.g-panel .cr-prog .h-bar{flex:1;width:auto;min-width:0}' +
    '.g-panel .cr-tools{position:static;background:none}.g-panel .cr-tools button{max-width:none;min-height:60px;background:rgba(255,255,255,.08);font-size:13px}' +
    '.cr-tip{position:absolute;left:50%;bottom:74px;transform:translateX(-50%);z-index:1;width:max-content;max-width:calc(100% - 28px);padding:10px 16px;border-radius:16px;background:rgba(43,28,86,.86);color:#fff;font-size:15px;line-height:1.4;font-weight:700;text-align:center;word-break:keep-all;pointer-events:none;transition:opacity .25s}' +
    'body.land .cr-tip{bottom:14px}.cr-tip:empty{display:none}';
  document.head.appendChild(css);
  var hB = $('hB'), hC = $('hC');
  var prog = document.createElement('div'); prog.className = 'cr-prog'; prog.innerHTML = '<span class="h-bar"><i></i></span><span>0%</span>'; hB.parentNode.appendChild(prog);
  var starEl = document.createElement('div'); starEl.className = 'cr-stars'; hC.parentNode.appendChild(starEl);
  var tipEl = document.createElement('div'); tipEl.className = 'cr-tip'; tipEl.setAttribute('role', 'status');
  var toolEl = document.createElement('div'); toolEl.className = 'cr-tools';
  function ic(p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
  toolEl.innerHTML = '<button type="button" data-t="undo">' + ic('<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>') + '되돌리기</button>' +
    '<button type="button" data-t="again">' + ic('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>') + '다시</button>' +
    '<button type="button" data-t="view">' + ic('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>') + '전체 보기</button>' +
    '<button type="button" data-t="hint">' + ic('<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>') + '힌트</button>';
  stageEl.insertBefore(tipEl, $('banner')); stageEl.insertBefore(toolEl, $('banner'));
  var viewBtn = toolEl.querySelector('[data-t="view"]');
  toolEl.addEventListener('pointerdown', function (e) { e.stopPropagation(); }); // 버튼을 누른 손가락은 밀기로 치지 않음
  toolEl.addEventListener('mousedown', function (e) { e.preventDefault(); });
  toolEl.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    ({ undo: undo, again: restartLevel, view: toggleView, hint: hint })[b.getAttribute('data-t')]();
  });
  function tools() {
    viewBtn.style.display = view.zoom > view.whole * 1.05 ? '' : 'none';
    viewBtn.classList.toggle('on', view.all && clearT <= 0 && doneT <= 0);
  }
  function tip(t) { tipEl.textContent = t || ''; }
  function hud() {
    var st = stars(), k = [score, level, okCount, moves, st, hintOn].join('|');
    if (k === last) return; last = k;
    $('hA').textContent = A.fmt(score);
    hB.textContent = level + '/' + LEVELS.length;
    hC.textContent = moves + ' / ' + (L.best + 1);
    prog.querySelector('i').style.width = pct() + '%'; prog.lastChild.textContent = pct() + '%';
    starEl.innerHTML = '★★★'.slice(0, st) + '<i>' + '★★★'.slice(0, 3 - st) + '</i>';
  }

  /* ---------- 이어하기 (시작 화면) ---------- */
  var resume = true, pick = document.createElement('div');
  pick.className = 'ov-diff'; pick.setAttribute('data-nostart', ''); pick.setAttribute('role', 'group'); pick.setAttribute('aria-label', '시작할 레벨');
  pick.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    resume = b.getAttribute('data-r') === '1'; A.sfx('click'); refreshStart();
  });
  function refreshStart() {
    var o = saved(); pick.hidden = !o;
    if (o) pick.innerHTML = '<button type="button" data-r="1"' + (resume ? ' class="on"' : '') + '>이어서 · 레벨 ' + o.l + '</button><button type="button" data-r="0"' + (resume ? '' : ' class="on"') + '>처음부터</button>';
  }
  var startBtn = document.querySelector('#ovStart .ov-start-btn');
  if (startBtn) startBtn.parentNode.insertBefore(pick, startBtn);

  /* ---------- 조작: 밀기(손을 떼지 않고 이어서 밀기 가능) + 키보드 ---------- */
  var sw = null, NEED = 22;
  stageEl.addEventListener('pointerdown', function (e) {
    if (S.state !== 'playing' || (e.button != null && e.button > 0)) return;
    sw = { id: e.pointerId, x: e.clientX, y: e.clientY, d: '' };
  });
  window.addEventListener('pointermove', function (e) {
    if (!sw || e.pointerId !== sw.id) return;
    var dx = e.clientX - sw.x, dy = e.clientY - sw.y, ax = Math.abs(dx), ay = Math.abs(dy);
    if (Math.max(ax, ay) < NEED) return;
    if (Math.min(ax, ay) > Math.max(ax, ay) * 0.75) return; // 대각선은 방향이 분명해질 때까지 기다림
    var vx = ax > ay ? (dx > 0 ? 1 : -1) : 0, vy = ax > ay ? 0 : (dy > 0 ? 1 : -1), d = vx + ',' + vy;
    sw.x = e.clientX; sw.y = e.clientY;
    if (d === sw.d) return; // 길게 민 것은 한 번으로
    sw.d = d; press(vx, vy);
  });
  function up(e) { if (sw && e.pointerId === sw.id) sw = null; }
  window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  var KEY = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };

  /* ---------- 게임 틀 ----------
     무대가 빈 공간 없이 꽉 차도록 논리 해상도(W, H)를 화면 비율에 맞춰 정한다. 엔진이 크기를 잴 때마다 다시 읽는다. */
  function area() {
    var w = $('wrap'), land = document.body.classList.contains('land'), pw = land ? Math.max(260, Math.min(360, Math.round(window.innerWidth * 0.28))) + 16 : 0;
    var cs = window.getComputedStyle ? getComputedStyle(w) : null, pad = land && cs ? [parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) || 0, parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) || 0] : [0, 0];
    var aw = Math.max(200, w.clientWidth - pw - pad[0]), ah = Math.max(200, w.clientHeight - pad[1]);
    var ar = A.clamp(aw / ah, 0.42, 1.7), n;
    if (ar < 1) { n = Math.round(A.clamp(Math.min(aw, ah * ar), 540, 820)); return [n, Math.round(n / ar)]; }
    n = Math.round(A.clamp(ah, 480, 900)); return [Math.round(n * ar), n];
  }
  function shell() { return typeof S !== 'undefined' && S ? S : A.shell; }
  var cfg = { id: 'colorroll', bloom: 0, reset: reset, update: update, render: render,
    idle: function (dt) { fx.update(dt); camera(dt); },
    onResize: function (s) {
      var home = s.land && s.panelSlot ? s.panelSlot : stageEl;
      if (toolEl.parentNode !== home) { if (home === stageEl) stageEl.insertBefore(toolEl, $('banner')); else home.appendChild(toolEl); }
      layout(true);
    },
    keydown: function (e) {
      var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (k === 'r') restartLevel(); else if (k === 'z' || k === 'Backspace') { e.preventDefault(); undo(); } else if (k === 'h') hint(); else if (k === 'v') toggleView();
      else if (KEY[k]) { if (!e.repeat) press(KEY[k][0], KEY[k][1]); }
    } };
  Object.defineProperty(cfg, 'W', { get: function () { return area()[0]; } });
  Object.defineProperty(cfg, 'H', { get: function () { return area()[1]; } });
  Object.defineProperty(cfg, 'land', { get: area });
  var S = new A.Shell(cfg);
  loadLevel(1); tip(''); refreshStart();
})();
