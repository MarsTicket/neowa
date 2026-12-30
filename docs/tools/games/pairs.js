(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960, CW = 58, CH = 70, FONT = 30;
  var KINDS = 16;
  var fx = new A.FX();
  // 3D 그림 (assets/arcade/3d/pairs.js). 켜지지 않으면 아래 2D 그림으로 그대로 할 수 있음
  var G3 = { draw: function () { return false; } }, ev = [];
  (function () { var s = document.createElement('script'); s.src = '../assets/arcade/3d/tablekit.js?v=6'; s.onload = function () { A.popText(fx); A.table3D('pairs', view, function (h) { G3 = h; }, 1); }; document.head.appendChild(s); })();
  function on3() { return !!G3.on; }
  // 타일마다 번호(ids)를 두어 옮겨질 때 움직임이 이어지게 함. 3단계부터는 지운 자리로 타일이 모이는 판이 섞여 나옴
  var ids = [], nid = 0, mode = 0, MODES = ['', '아래로 모여요', '왼쪽으로 모여요', '가운데로 모여요'];
  function modeOf(s) { return s < 3 ? 0 : [1, 2, 0, 3][(s - 3) % 4]; }
  var land = false, COLS, ROWS, GX, GY, b, sel, time, score, stage, path, pathT, combo, dyingT, cur = { x: 0, y: 0 }, kbd = false, hintPair = null, comboT = 0;
  // 판: (COLS+2)×(ROWS+2), 바깥 테두리는 항상 빈칸 (선이 판 밖으로 돌아 나갈 수 있게)
  function idx(x, y) { return y * (COLS + 2) + x; }
  function setup() {
    COLS = Math.min(8, 6 + Math.floor(stage / 2)); ROWS = Math.min(10, 6 + stage); if ((COLS * ROWS) % 2) ROWS--;
    layout();
    mode = modeOf(stage); var kinds = Math.min(KINDS, 6 + stage * 2), list = [];
    for (var i = 0; i < COLS * ROWS / 2; i++) { var k = i % kinds; list.push(k, k); }
    shuffle(list);
    b = []; for (i = 0; i < (COLS + 2) * (ROWS + 2); i++) { b.push(-1); ids[i] = 0; }
    var n = 0; for (var y = 1; y <= ROWS; y++) for (var x = 1; x <= COLS; x++) { b[idx(x, y)] = list[n++]; ids[idx(x, y)] = ++nid; }
    if (!findPair()) setup();
    ev.push({ k: 'new' }); sel = null; path = null; hintPair = null; cur.x = Math.min(cur.x, COLS - 1); cur.y = Math.min(cur.y, ROWS - 1);
  }
  // 세로: 540×960 / 가로 화면: 720×720 정사각형 판 (힌트 버튼·점수판은 오른쪽 패널)
  // 바깥 빈 줄은 선이 돌아 나갈 자리라 14만 두고, 나머지를 타일이 다 씀. GX·GY 는 첫 타일의 왼쪽 위
  var EDGE = 14;
  function layout() {
    if (!COLS) return;
    var bw = (land ? 700 : 536) - EDGE * 2, bh = (land ? 700 : 724) - EDGE * 2;
    CW = Math.min(land ? 104 : 84, Math.floor(bw / COLS)); CH = Math.min(Math.floor(bh / ROWS), Math.round(CW * 1.25)); if (CW > CH) CW = CH;
    GX = (W - COLS * CW) / 2; GY = (land ? H / 2 : 494) - ROWS * CH / 2;
    FONT = Math.round(CW * 0.52);
  }
  // 칸 번호(0 = 바깥 빈 줄, 1~ = 타일) → 가운데 좌표
  function tx(x) { return x < 1 ? GX - EDGE / 2 : x > COLS ? GX + COLS * CW + EDGE / 2 : GX + (x - 0.5) * CW; }
  function ty(y) { return y < 1 ? GY - EDGE / 2 : y > ROWS ? GY + ROWS * CH + EDGE / 2 : GY + (y - 0.5) * CH; }
  function geo(sh) { land = !!sh.land; W = sh.W; H = sh.H; layout(); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = A.irand(0, i), t = a[i]; a[i] = a[j]; a[j] = t; } }
  // 최소 꺾임 수 BFS로 두 칸 사이 경로 찾기 (2번 이하로 꺾임)
  function connect(a, z) {
    var Wd = COLS + 2, Hd = ROWS + 2, ax = a % Wd, ay = Math.floor(a / Wd), zx = z % Wd, zy = Math.floor(z / Wd);
    var D = [[1, 0], [-1, 0], [0, 1], [0, -1]], best = {}, q = [];
    for (var d = 0; d < 4; d++) q.push({ x: ax, y: ay, d: d, t: 0, p: [[ax, ay]] });
    while (q.length) {
      var s = q.shift(), nx = s.x + D[s.d][0], ny = s.y + D[s.d][1];
      if (nx < 0 || ny < 0 || nx >= Wd || ny >= Hd) continue;
      var np = s.p.concat([[nx, ny]]);
      if (nx === zx && ny === zy) return np;
      if (b[ny * Wd + nx] !== -1) continue;
      for (var nd = 0; nd < 4; nd++) { var t = s.t + (nd === s.d ? 0 : 1); if (t > 2) continue; var key = nx + ',' + ny + ',' + nd; if (best[key] != null && best[key] <= t) continue; best[key] = t; if (nd === s.d) q.unshift({ x: nx, y: ny, d: nd, t: t, p: np }); else q.push({ x: nx, y: ny, d: nd, t: t, p: np }); }
    }
    return null;
  }
  function findPair() {
    var tiles = []; b.forEach(function (v, i) { if (v >= 0) tiles.push(i); });
    for (var i = 0; i < tiles.length; i++) for (var j = i + 1; j < tiles.length; j++) if (b[tiles[i]] === b[tiles[j]] && connect(tiles[i], tiles[j])) return [tiles[i], tiles[j]];
    return null;
  }
  // 빈 자리로 모으기: 한 줄씩 방향에 맞게 당김
  function gather() {
    if (!mode) return; var x, y, l, k, n, a;
    function put(at, q) { b[at] = q ? q[0] : -1; ids[at] = q ? q[1] : 0; }
    if (mode === 1) for (x = 1; x <= COLS; x++) { l = []; for (y = ROWS; y >= 1; y--) if (b[idx(x, y)] >= 0) l.push([b[idx(x, y)], ids[idx(x, y)]]); for (k = 0, y = ROWS; y >= 1; y--, k++) put(idx(x, y), l[k]); }
    else for (y = 1; y <= ROWS; y++) { l = []; for (x = 1; x <= COLS; x++) if (b[idx(x, y)] >= 0) l.push([b[idx(x, y)], ids[idx(x, y)]]); n = mode === 2 ? 0 : (COLS - l.length) >> 1; for (x = 1; x <= COLS; x++) { a = l[x - 1 - n]; put(idx(x, y), a); } }
  }
  function reshuffle() { var vals = [], pos = []; b.forEach(function (v, i) { if (v >= 0) { vals.push([v, ids[i]]); pos.push(i); } }); for (var t = 0; t < 300; t++) { shuffle(vals); pos.forEach(function (p, k) { b[p] = vals[k][0]; ids[p] = vals[k][1]; }); if (findPair()) break; } S.banner('타일을 섞어요', '이을 짝이 없어서 자동으로'); A.sfx('deal'); ev.push({ k: 'shuffle' }); }
  function reset() { maxCombo = 0; cleared = 0; tutPair = null; stage = 1; time = 120; score = 0; combo = 0; comboT = 0; dyingT = 0; setup(); fx.clear(); hud(); }
  // 첫 플레이 안내: 처음 한 판에만 판 위에 손가락 안내를 띄우고, 첫 올바른 행동을 하면 사라짐 (neowa_pairs_tut = 1)
  var tut = A.get('neowa_pairs_tut', '') !== '1';
  function tutDone() { if (tut) { tut = false; A.set('neowa_pairs_tut', '1'); } }
  function isTouch() { return document.body.classList.contains('touch'); }
  function drawTut(c, x, y, msg) {
    if (!tut || S.state !== 'playing') return;
    var t = S.time;
    // 안내 말풍선은 판 바깥(위·아래 빈 곳)에 두어 타일을 가리지 않게 한다
    var bTop = GY, bBot = GY + ROWS * CH, by = (y - GY) < ROWS * CH * 0.5 ? bTop - 34 : bBot + 34;
    // 판이 화면에 꽉 차 바깥에 자리가 없으면, 가리키는 타일을 덮지 않게 바로 옆 줄에 둔다
    if (by < 46 || by > H - 46) by = y + (by < y ? 1 : -1) * (CH * 0.5 + 24);
    c.save(); c.textAlign = 'center'; c.textBaseline = 'middle';
    var rr = 26 + 6 * Math.sin(t * 6); c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 8; c.beginPath(); c.arc(x, y, rr, 0, 7); c.stroke(); c.strokeStyle = 'rgba(255,255,255,' + (0.6 + 0.4 * Math.sin(t * 6)) + ')'; c.lineWidth = 4; c.stroke();
    c.font = '700 17px "Pretendard Variable",system-ui'; var w = Math.min(W - 24, c.measureText(msg).width + 30), bx = A.clamp(x, w / 2 + 12, W - w / 2 - 12);
    // 말풍선 → 타일 점선 화살표
    var edge = by < y ? by + 22 : by - 22, d = by < y ? 1 : -1;
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; c.setLineDash && c.setLineDash([5, 6]);
    c.beginPath(); c.moveTo(bx, edge); c.lineTo(x, y - d * (28 + rr * 0.4)); c.stroke(); c.setLineDash && c.setLineDash([]);
    c.fillStyle = 'rgba(255,255,255,.9)'; var ay = y - d * (24 + rr * 0.4);
    c.beginPath(); c.moveTo(x, ay); c.lineTo(x - 8, ay + d * 12); c.lineTo(x + 8, ay + d * 12); c.closePath(); c.fill();
    c.fillStyle = 'rgba(0,0,0,.82)'; A.rr(c, bx - w / 2, by - 21, w, 42, 13); c.fill(); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = '#fff'; c.fillText(msg, bx, by + 1);
    c.restore();
  }
  var maxCombo = 0, cleared = 0, tutPair = null;
  function choose(i) {
    if (S.state !== 'playing' || dyingT > 0 || b[i] < 0) return;
    if (sel == null || b[sel] < 0) { sel = i; A.sfx('select', 1.2); return; }
    if (sel === i) { sel = null; A.sfx('tap', 0.8); return; }
    if (b[sel] !== b[i]) { sel = i; A.sfx('select', 1.2); return; }
    var p = connect(sel, i);
    if (!p) { A.sfx('wrong'); combo = 0; ev.push({ k: 'no', a: ids[sel], b: ids[i] }); var bx = i % (COLS + 2), by = Math.floor(i / (COLS + 2)); fx.text(tx(bx), Math.max(GY + 56, ty(by) - CH / 2), '길이 막혔어요', '#ffd9c2', 18); sel = i; hud(); return; }
    // 콤보: 3초 안에 다음 짝을 지워야 이어짐
    if (comboT <= 0) combo = 0; path = p; pathT = 0.4; combo++; maxCombo = Math.max(maxCombo, combo); cleared++; tutDone(); comboT = 3; var pts = 10 * Math.min(5, combo); score += pts;
    if (combo >= 2) { var mx = sel % (COLS + 2), my = Math.floor(sel / (COLS + 2)); fx.text(tx(mx), Math.max(GY + 56, ty(my) - CH / 2), combo + ' 콤보 +' + pts, '#ffe08a', 18 + Math.min(10, combo)); }
    ev.push({ k: 'match', v: b[i], a: [tx(sel % (COLS + 2)), ty(Math.floor(sel / (COLS + 2)))], b: [tx(i % (COLS + 2)), ty(Math.floor(i / (COLS + 2)))], path: p.map(function (q) { return [tx(q[0]), ty(q[1])]; }), n: combo });
    [sel, i].forEach(function (k) { var x = k % (COLS + 2), y = Math.floor(k / (COLS + 2)); if (!on3()) fx.burst(tx(x), ty(y), INK[b[k]], 10, 200, 0.4, 3); b[k] = -1; ids[k] = 0; });
    A.sfx('match', 1 + Math.min(combo, 12) * 0.05); if (combo > 1) A.sfx('combo', 1 + Math.min(combo, 12) * 0.05); sel = null; hintPair = null;
    if (b.every(function (v) { return v < 0; })) { var bonus = Math.round(time * 3) + stage * 100; score += bonus; time += 45; stage++; A.sfx('level'); ev.push({ k: 'clear' }); setup(); S.banner(stage + '단계', '판 비움 +' + A.fmt(bonus) + ' · 45초 추가' + (mode ? ' · ' + MODES[mode] : '')); }
    else { gather(); if (!findPair()) reshuffle(); }
    hud();
  }
  function hint() { var p = findPair(); if (p) { hintPair = p; time = Math.max(0, time - 5); fx.text(W / 2, land ? H / 2 : 120, '힌트 -5초', '#ffe08a', 20); A.sfx('power'); } }
  function update(dt) {
    fx.update(dt); if (!on3()) ev.length = 0; if (comboT > 0) { comboT -= dt; if (comboT <= 0) { combo = 0; hud(); } } if (pathT > 0) { pathT -= dt; if (pathT <= 0) path = null; }
    if (dyingT > 0) { dyingT -= dt; if (dyingT <= 0) { var bk = 'neowa_pairs_stage', bs = A.getInt(bk); if (stage > bs) A.set(bk, stage); S.gameOver(score, [['단계', stage + (stage > bs ? ' (최고!)' : ' / 최고 ' + bs)], ['지운 짝', cleared + '쌍'], ['최대 콤보', maxCombo + '연속']]); } return; }
    time -= dt; if (time > 5) warnN = 0; else if (time > 0 && Math.ceil(time) !== warnN) { warnN = Math.ceil(time); A.sfx('warn'); } if (time <= 0) { time = 0; dyingT = 1; A.sfx('hurt'); }
    hud();
  }
  // 3D 장면에 넘기는 상태
  var V = { tx: tx, ty: ty, icon: icon };
  function view() { V.key = [land, COLS, ROWS, CW, CH].join(); V.land = land; V.CW = CW; V.CH = CH; V.GX = GX; V.GY = GY; V.COLS = COLS; V.ROWS = ROWS; V.b = b; V.ids = ids; V.sel = sel; V.hint = hintPair; V.ev = ev; V.low = time < 10 && S && S.state === 'playing'; return V; }
  function at3(x, y, z) { return on3() ? G3.mod.at(x, y, z) : { x: x, y: y }; }
  /* 타일 그림 16가지. 가운데 (cx, cy), 반지름 r. 색보다 모양으로 구별되게 그림 (2D와 3D가 같이 씀) */
  var INK = ['#d9577f', '#4c9447', '#e0662c', '#d19a1c', '#4f7396', '#d8432f', '#4f9bd0', '#c02f2a', '#8450ad', '#3a5cc0', '#2c7a4c', '#a84e36', '#23938b', '#24548f', '#e98220', '#b0261d'];
  function icon(x, v, cx, cy, r) {
    var i, a, P = Math.PI; x.save(); x.translate(cx, cy); x.scale(r, r); x.lineCap = x.lineJoin = 'round'; x.fillStyle = x.strokeStyle = INK[v]; x.lineWidth = 0.14;
    function dot(px, py, q, c) { if (c) x.fillStyle = c; x.beginPath(); x.arc(px, py, q, 0, 7); x.fill(); }
    function poly(l) { x.beginPath(); l.forEach(function (p, k) { x[k ? 'lineTo' : 'moveTo'](p[0], p[1]); }); x.closePath(); x.fill(); }
    if (v === 0) { for (i = 0; i < 5; i++) { a = -P / 2 + i * P * 0.4; dot(Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0.4); } dot(0, 0, 0.24, '#f7d154'); }
    else if (v === 1) { x.beginPath(); x.moveTo(-0.75, 0.8); x.quadraticCurveTo(-0.95, -0.75, 0.85, -0.9); x.quadraticCurveTo(0.8, 0.85, -0.75, 0.8); x.fill(); x.strokeStyle = '#dff0cf'; x.lineWidth = 0.1; x.beginPath(); x.moveTo(-0.6, 0.65); x.lineTo(0.5, -0.55); x.moveTo(-0.15, 0.2); x.lineTo(-0.2, -0.35); x.moveTo(-0.1, 0.15); x.lineTo(0.42, 0.15); x.stroke(); }
    else if (v === 2) { dot(0, 0, 0.5); x.lineWidth = 0.18; for (i = 0; i < 8; i++) { a = i * P / 4; x.beginPath(); x.moveTo(Math.cos(a) * 0.7, Math.sin(a) * 0.7); x.lineTo(Math.cos(a) * 0.96, Math.sin(a) * 0.96); x.stroke(); } }
    else if (v === 3) { x.beginPath(); x.arc(0, 0, 0.92, 0.35 * P, 1.75 * P); x.bezierCurveTo(-0.15, -0.75, -0.3, 0.55, 0.42, 0.82); x.fill(); }
    else if (v === 4) { poly([[-1, 0.75], [-0.25, -0.75], [0.2, 0.05], [0.45, -0.3], [1, 0.75]]); x.fillStyle = '#fff'; poly([[-0.25, -0.75], [-0.52, -0.2], [-0.32, -0.32], [-0.18, -0.12], [0.04, -0.24]]); }
    else if (v === 5) { x.beginPath(); x.ellipse(-0.15, 0, 0.72, 0.42, 0, 0, 7); x.fill(); poly([[0.4, 0], [1, -0.5], [0.85, 0], [1, 0.5]]); poly([[-0.2, -0.35], [0.1, -0.75], [0.3, -0.25]]); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(0.05, 0.02, 0.14, 0.36, 0, 0, 7); x.fill(); dot(-0.55, -0.1, 0.12, '#fff'); dot(-0.57, -0.1, 0.06, '#222'); }
    else if (v === 6) { dot(-0.45, 0.2, 0.42); dot(0.05, -0.15, 0.55); dot(0.55, 0.18, 0.4); x.fillRect(-0.45, 0.1, 1, 0.52); }
    else if (v === 7) { x.beginPath(); x.ellipse(0, 0, 0.72, 0.6, 0, 0, 7); x.fill(); x.fillStyle = '#d9a036'; x.fillRect(-0.32, -0.72, 0.64, 0.18); x.fillRect(-0.32, 0.54, 0.64, 0.18); x.fillRect(-0.05, -1, 0.1, 0.3); x.fillRect(-0.05, 0.7, 0.1, 0.32); x.strokeStyle = '#f0a58c'; x.lineWidth = 0.07; x.beginPath(); x.ellipse(0, 0, 0.36, 0.58, 0, 0, 7); x.stroke(); }
    else if (v === 8) { x.beginPath(); x.moveTo(0, 0.75); x.arc(0, 0.75, 1.45, -0.82 * P, -0.18 * P); x.closePath(); x.fill(); x.strokeStyle = '#ecdcf7'; x.lineWidth = 0.07; for (i = 1; i < 6; i++) { a = -P * (0.18 + i * 0.107); x.beginPath(); x.moveTo(Math.cos(a) * 0.45, 0.75 + Math.sin(a) * 0.45); x.lineTo(Math.cos(a) * 1.4, 0.75 + Math.sin(a) * 1.4); x.stroke(); } dot(0, 0.72, 0.16, '#d9a036'); }
    else if (v === 9) { [-1, 1].forEach(function (q) { x.beginPath(); x.ellipse(q * 0.52, -0.35, 0.5, 0.42, q * -0.5, 0, 7); x.fill(); x.beginPath(); x.ellipse(q * 0.42, 0.42, 0.36, 0.36, 0, 0, 7); x.fill(); }); x.fillStyle = '#cfe0ff'; dot(-0.55, -0.38, 0.17); dot(0.55, -0.38, 0.17); x.strokeStyle = '#26304f'; x.lineWidth = 0.17; x.beginPath(); x.moveTo(0, -0.5); x.lineTo(0, 0.62); x.stroke(); x.lineWidth = 0.07; x.beginPath(); x.moveTo(0, -0.5); x.lineTo(-0.28, -0.95); x.moveTo(0, -0.5); x.lineTo(0.28, -0.95); x.stroke(); }
    else if (v === 10) { [[-0.55, 0.12], [0, -0.05], [0.55, 0.2]].forEach(function (q) { x.lineWidth = 0.3; x.lineCap = 'butt'; [-1, -0.36, 0.28].forEach(function (y) { x.beginPath(); x.moveTo(q[0], y + q[1] * 0.5); x.lineTo(q[0], y + 0.58 + q[1] * 0.5); x.stroke(); }); }); }
    else if (v === 11) { x.fillStyle = '#e6d3b0'; A.rr(x, -0.25, -0.05, 0.5, 0.95, 0.2); x.fill(); x.fillStyle = INK[v]; x.beginPath(); x.arc(0, 0.12, 0.95, P, 0); x.quadraticCurveTo(0, 0.4, -0.95, 0.12); x.fill(); dot(-0.4, -0.25, 0.17, '#fff'); dot(0.15, -0.48, 0.16, '#fff'); dot(0.5, -0.12, 0.14, '#fff'); }
    else if (v === 12) { x.beginPath(); x.moveTo(-0.85, -0.25); x.lineTo(0.55, -0.25); x.quadraticCurveTo(0.5, 0.7, -0.15, 0.7); x.quadraticCurveTo(-0.8, 0.7, -0.85, -0.25); x.fill(); x.lineWidth = 0.15; x.beginPath(); x.arc(0.58, 0.1, 0.26, -P / 2, P / 2); x.stroke(); x.fillRect(-0.7, 0.8, 1.1, 0.14); x.lineWidth = 0.1; [-0.45, -0.05].forEach(function (q) { x.beginPath(); x.moveTo(q, -0.42); x.quadraticCurveTo(q + 0.2, -0.62, q, -0.95); x.stroke(); }); }
    else if (v === 13) { x.lineWidth = 0.22; [-0.55, 0.05, 0.65].forEach(function (y) { x.beginPath(); x.moveTo(-0.95, y); x.bezierCurveTo(-0.6, y - 0.5, -0.35, y - 0.5, 0, y); x.bezierCurveTo(0.35, y + 0.45, 0.6, y + 0.45, 0.95, y); x.stroke(); }); }
    else if (v === 14) { x.beginPath(); x.ellipse(0, 0.15, 0.88, 0.76, 0, 0, 7); x.fill(); x.fillStyle = '#4f7f35'; for (i = 0; i < 4; i++) { x.save(); x.translate(0, -0.45); x.rotate(i * P / 2 + P / 4); x.beginPath(); x.ellipse(0.28, 0, 0.34, 0.16, 0, 0, 7); x.fill(); x.restore(); } x.fillRect(-0.06, -0.85, 0.12, 0.35); x.fillStyle = 'rgba(255,255,255,.45)'; x.beginPath(); x.ellipse(-0.45, 0.1, 0.12, 0.24, 0.4, 0, 7); x.fill(); }
    else { for (i = 0; i < 5; i++) { a = -P / 2 + (i - 2) * 0.98; x.save(); x.rotate(a); poly([[0.05, -0.16], [0.5, -0.3], [0.52, -0.1], [1, 0], [0.52, 0.1], [0.5, 0.3], [0.05, 0.16]]); x.restore(); } dot(0, 0, 0.24); x.lineWidth = 0.13; x.beginPath(); x.moveTo(0, 0); x.lineTo(0.05, 0.95); x.stroke(); }
    x.restore();
  }
  function render(c) {
    if (!b) { stage = 1; setup(); }
    if (G3.draw(c, fx)) { ui(c); if (fx.pop) fx.pop(c, S); return; }
    var o = fx.offset(), t = S.time;
    c.save(); c.translate(o[0], o[1]);
    c.fillStyle = '#cdb88a'; c.fillRect(-10, -10, W + 20, H + 20); c.fillStyle = 'rgba(120,92,48,.16)'; for (var k = 0; k < H; k += 12) c.fillRect(-10, k, W + 20, 5);
    c.fillStyle = 'rgba(50,20,10,.35)'; A.rr(c, GX - 16, GY - 10, COLS * CW + 36, ROWS * CH + 34, 20); c.fill(); c.fillStyle = '#5a231a'; A.rr(c, GX - 18, GY - 18, COLS * CW + 36, ROWS * CH + 36, 20); c.fill(); c.fillStyle = '#74342a'; A.rr(c, GX - 8, GY - 8, COLS * CW + 16, ROWS * CH + 16, 12); c.fill();
    for (var y = 0; y < ROWS + 2; y++) for (var x = 0; x < COLS + 2; x++) {
      var i = idx(x, y), v = b[i]; if (v < 0) continue; var px = tx(x) - CW / 2, py = ty(y) - CH / 2 - (sel === i ? 6 : 0), s = sel === i, h = hintPair && hintPair.indexOf(i) >= 0 && Math.floor(t * 4) % 2;
      c.fillStyle = 'rgba(30,10,5,.4)'; A.rr(c, px + 3, py + 8, CW - 4, CH - 6, 10); c.fill(); c.fillStyle = '#4f8f74'; A.rr(c, px + 2, py + 5, CW - 4, CH - 6, 10); c.fill();
      c.fillStyle = s ? '#ffe9a6' : h ? '#ffdf90' : '#f8f1df'; A.rr(c, px + 2, py + 1, CW - 4, CH - 8, 10); c.fill();
      icon(c, v, px + CW / 2, py + CH / 2 - 3, CW * 0.32);
    }
    if (path) { c.strokeStyle = '#c4302a'; c.lineWidth = 7; c.lineJoin = 'round'; c.beginPath(); path.forEach(function (p, k) { c[k ? 'lineTo' : 'moveTo'](tx(p[0]), ty(p[1])); }); c.stroke(); }
    fx.draw(c); c.restore(); fx.drawFlash(c, W, H); ui(c); if (fx.pop) fx.pop(c, S);
  }
  // 표시와 글자, 단추: 2D와 3D 위에 똑같이 그림
  function ui(c) {
    if (!land && A.topShade && S.state !== 'ready') A.topShade(c, W, '44,24,12');
    c.textAlign = 'center'; c.textBaseline = 'middle';
    function frame(i, col, w) { var x = i % (COLS + 2), y = Math.floor(i / (COLS + 2)), z = on3() ? (i === sel ? 22 : 8) : 0, p = at3(tx(x), ty(y), z); c.strokeStyle = col; c.lineWidth = w; A.rr(c, p.x - CW / 2 + 1, p.y - CH / 2 + (on3() ? 1 : 0), CW - 2, CH - (on3() ? 2 : 6), 11); c.stroke(); }
    if (sel != null && b[sel] >= 0) frame(sel, '#d0431f', 4);
    if (hintPair && S.state === 'playing') hintPair.forEach(function (i) { if (b[i] >= 0) frame(i, 'rgba(255,196,60,' + (0.6 + 0.4 * Math.sin(S.time * 9)) + ')', 5); });
    if (kbd && S.state === 'playing') { var kp = at3(GX + (cur.x + 0.5) * CW, GY + (cur.y + 0.5) * CH, 8); c.strokeStyle = '#2c1a10'; c.lineWidth = 6; A.rr(c, kp.x - CW / 2 + 2, kp.y - CH / 2 + 2, CW - 4, CH - 4, 10); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); }
    if (!land && S.state !== 'ready') { var B = A.ui.row(1)[0]; c.fillStyle = 'rgba(40,16,6,.4)'; A.rr(c, B[0], B[1] + 4, B[2], B[3], 16); c.fill(); c.fillStyle = '#7a3a26'; A.rr(c, B[0], B[1], B[2], B[3], 16); c.fill(); c.strokeStyle = 'rgba(255,226,190,.5)'; c.lineWidth = 2; c.stroke(); c.fillStyle = '#fff1de'; c.font = '700 18px "Pretendard Variable",system-ui'; c.fillText('힌트 (-5초)', B[0] + B[2] / 2, 902); }
    // 콤보가 이어지는 동안 남은 시간 막대
    if (combo >= 2 && comboT > 0 && S.state === 'playing') { var cw = 200, ox = W / 2 - 100, oy = land ? 14 : 112; c.fillStyle = 'rgba(44,22,10,.7)'; A.rr(c, ox - 4, oy - 4, cw + 8, 16, 8); c.fill(); c.fillStyle = '#ffce5a'; A.rr(c, ox, oy, Math.max(8, cw * comboT / 3), 8, 4); c.fill(); }
    if (tut && b && S.state === 'playing') { if (!tutPair || b[tutPair[0]] < 0 || b[tutPair[1]] < 0) tutPair = findPair(); if (tutPair) { var tk = sel === tutPair[0] ? tutPair[1] : tutPair[0]; drawTut(c, tx(tk % (COLS + 2)), ty(Math.floor(tk / (COLS + 2))), sel === tutPair[0] ? '같은 그림을 하나 더 누르세요' : (isTouch() ? '같은 그림 두 개를 차례로 탭' : '같은 그림 두 개를 차례로 클릭')); } }
  }
  var last = '', warnN = 0;
  function hud() { var left = b ? b.filter(function (v) { return v >= 0; }).length : 0, k = score + '|' + left + '|' + Math.ceil(time) + '|' + combo; if (k === last) return; last = k; document.getElementById('hMult').textContent = combo >= 2 ? '콤보 ×' + Math.min(5, combo) : ''; document.getElementById('hA').textContent = A.fmt(score); document.getElementById('hB').textContent = left; var tt = document.getElementById('hC'); tt.textContent = Math.ceil(time); tt.style.color = time < 15 ? '#ff4d6d' : ''; }
  document.getElementById('stage').addEventListener('pointerdown', function (e) {
    if (S.state !== 'playing') return; kbd = false; var p = S.toLocal(e);
    if (!land && A.ui.hit(p, A.ui.row(1)[0])) { if (dyingT <= 0) hint(); return; }
    var x = Math.floor((p.x - GX) / CW) + 1, y = Math.floor((p.y - GY) / CH) + 1; if (x >= 1 && y >= 1 && x <= COLS && y <= ROWS) choose(idx(x, y));
  });
    // 가로 화면 패널: 점수판 복사본 + 큰 버튼 (게임판 위 점수판은 가로에서 숨김)
  function landPanel(btns) {
    var hudEl = document.querySelector('.g-hud'), ids = ['hA', 'hB', 'hC'], h = '<div class="g-card gp-stats">';
    hudEl.setAttribute('data-land-hide', '');
    ids.forEach(function (id) { var v = document.getElementById(id), lb = v.parentNode.querySelector('.h-lb'); h += '<div><span>' + (lb ? lb.textContent : '') + '</span><b id="pk' + id + '" style="font-size:22px"></b></div>'; });
    h += '</div><div id="pkMult" style="min-height:18px;padding:0 6px;font-size:14px;font-weight:700;color:var(--accent)"></div>' + (btns || '');
    S.panelSlot.innerHTML = h;
    function sync() { ids.forEach(function (id) { var v = document.getElementById(id), d = document.getElementById('pk' + id); d.textContent = v.textContent; d.style.color = v.style.color; }); var m = document.getElementById('hMult'); document.getElementById('pkMult').textContent = m ? m.textContent : ''; }
    new MutationObserver(sync).observe(hudEl, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['style'] });
    sync();
  }
  var S = new A.Shell({ id: 'pairs', W: W, H: H, land: [800, 720], bloom: 0, onResize: geo, reset: reset, update: update, idle: function (dt) { fx.update(dt); }, render: render,
    keydown: function (e) { kbd = true; var k = e.key;
      if (k === 'ArrowLeft' || k === 'a') cur.x = Math.max(0, cur.x - 1); if (k === 'ArrowRight' || k === 'd') cur.x = Math.min(COLS - 1, cur.x + 1);
      if (k === 'ArrowUp' || k === 'w') cur.y = Math.max(0, cur.y - 1); if (k === 'ArrowDown' || k === 's') cur.y = Math.min(ROWS - 1, cur.y + 1);
      if ((k === ' ' || k === 'Enter') && !e.repeat) choose(idx(cur.x + 1, cur.y + 1)); if (k === 'h' || k === 'H') hint(); } });
  landPanel('<button class="gp-btn main" id="pkHint">힌트 보기 <span class="cnt">-5초</span></button>');
  document.getElementById('pkHint').addEventListener('click', function () { if (S.state === 'playing' && dyingT <= 0) hint(); });
})();
