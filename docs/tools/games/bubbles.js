(function () {
  'use strict';
  /* 버블 팡: 같은 색 3개를 터뜨려 거품 사이에 갇힌 아기 오리를 호수로 내려 주는 버블 슈터
     - 단계마다 거품 모양이 바뀌고, 오리를 모두 구하면 다음 단계
     - 칸 값: 0~5 색, STONE 조약돌(터지지 않고 떨어지기만), DUCK 아기 오리(옆 거품이 터지거나 매달린 곳이 끊기면 구출)
     - 몇 번 쏠 때마다 나무 천장이 한 칸 내려옴. 거품이 물가 선에 닿으면 끝
     - 많이 터뜨리면 도구가 참: 폭탄 거품, 무지개 거품
     - 3D 그림은 assets/arcade/3d/bubbles.js. 3D를 못 쓰면 아래 2D 그림 */
  var A = Arcade, W = 540, H = 960, COLSN = 11, R = 23, RH = R * 1.732, TOP = 126, LOSE = 776, SX = 270, SY = 868, WY = 902, STONE = 6, DUCK = 7;
  var COLS = ['#f2506a', '#ffc53a', '#5cc85a', '#3fa8f0', '#a878f0', '#ff8f3e'];
  var fx = new A.FX(), G3 = null, EV = [];
  /* 튀어나오는 글자 정리: 처음 뜰 때 한 번 화면 자리를 정해 서로 비켜 놓고 화면 안에 가둠.
     모두 같은 빠르기로 떠오르므로 그 뒤로도 겹치지 않음. 같은 말의 점수가 한꺼번에 뜨면 하나로 합침 */
  (function (fx) {
    var NONE = [], TRY = [[0, 0], [0, 1], [0, -1], [0, 2], [0, -2], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1], [0, 3], [0, -3]], NUM = /^(.*\S \+)(\d+)(\D*)$/;
    function hits(q, x, y) { for (var i = 0, T = fx.texts, o; i < T.length; i++) { o = T[i]; if (o.on && o !== q && Math.abs(o.x - x) < o.hw + q.hw + 6 && Math.abs(o.y - y) < (o.z + q.z) * 0.6 + 2) return o; } return null; }
    function place(q, c) {
      var top = (S.land ? 14 : 100) + 36 + q.z * 0.6, low = S.H - q.z * 0.7 - 6, x = q.x, y = q.y, r, i, o, a, b, nx, ny;
      if (fx.map && A.G3D && A.G3D.on) { r = fx.map(x, y); x = r[0]; y = r[1]; }
      c.font = '700 ' + q.z + 'px "Chakra Petch", system-ui, sans-serif'; q.hw = c.measureText(q.s).width / 2; b = q.s.match(NUM);
      var side = Math.min(S.W / 2, q.hw * 1.15 + 10);
      function cx(v) { return Math.max(side, Math.min(S.W - side, v)); }
      function cy(v) { return Math.max(top, Math.min(low, v)); }
      o = hits(q, cx(x), cy(y)); a = o && b && o.max - o.life < 0.35 && o.s.match(NUM);
      if (a && a[1] === b[1] && a[3] === b[3]) { o.s = a[1] + (+a[2] + +b[2]) + a[3]; o.life = o.max; o.hw = c.measureText(o.s).width / 2 * o.z / q.z; o.x = Math.max(o.hw + 10, Math.min(S.W - o.hw - 10, o.x)); return false; }
      for (i = 0; i < TRY.length; i++) { nx = cx(x + TRY[i][0] * (q.hw * 2 + 14)); ny = cy(y + TRY[i][1] * q.z * 1.32); if (!hits(q, nx, ny)) break; }
      if (i === TRY.length) { nx = cx(x); ny = cy(y); while ((o = hits(q, nx, ny))) { o.on = false; o.life = 0; } }
      q.x = nx; q.y = ny; return (q.on = true);
    }
    fx.draw = function (c) {
      var D = A.FX.prototype.draw, T = fx.texts, P = fx.p, R = fx.rings, m = fx.map, i;
      if (T.length) { c.save(); for (i = 0; i < T.length; i++) if (!T[i].on && T[i].life > 0 && !place(T[i], c)) T.splice(i--, 1); c.restore(); }
      fx.texts = NONE; D.call(fx, c); fx.texts = T; if (!T.length) return;
      fx.p = fx.rings = NONE; fx.map = null; D.call(fx, c); fx.p = P; fx.rings = R; fx.map = m;
    };
  })(fx);
  function on3() { return !!(G3 && G3.on); }
  function ev(t, x, y, o) { if (!on3()) return; o = o || {}; o.t = t; o.x = x; o.y = y; if (EV.length < 200) EV.push(o); }
  var grid, offset, shot, cur, next, aim, shots, score, bestChain, dyingT, drops, keyAim = -Math.PI / 2, ncol, combo = 0, ceilN, ceilA, every, stage, need, saved, total, gauge, bag, using, winT, swapA, cells, warnT, land = false, left;
  function geo(sh) {
    var ow = W, oh = H, ox = X0(), or = R, ot = TOP; land = !!sh.land; W = sh.W; H = sh.H; if (land) { R = 19; TOP = 30; LOSE = 540; SY = 622; WY = 652; } else { R = 23; TOP = 126; LOSE = 776; SY = 868; WY = 902; } RH = R * 1.732; SX = W / 2;
    var k = R / or, mv = function (p) { p.x = X0() + (p.x - ox) * k; p.y = TOP + (p.y - ot) * k; }; if (shot) { mv(shot); } (drops || []).forEach(mv); aim = null; cells = null;
  }
  function X0() { return (W - COLSN * R * 2 - R) / 2; }
  // 육각 격자: 행 r, 열 c. (r + offset) 홀수 행은 오른쪽으로 반 칸
  function pos(r, c) { return { x: X0() + R + c * R * 2 + ((r + offset) % 2 ? R : 0), y: TOP + R + (r + ceilN) * RH }; }
  function cols(r) { return (r + offset) % 2 ? COLSN - 1 : COLSN; }
  function neighbors(r, c) { var odd = (r + offset) % 2, d = odd ? [[0, -1], [0, 1], [-1, 0], [-1, 1], [1, 0], [1, 1]] : [[0, -1], [0, 1], [-1, -1], [-1, 0], [1, -1], [1, 0]]; return d.map(function (v) { return [r + v[0], c + v[1]]; }).filter(function (v) { return v[0] >= 0 && v[1] >= 0 && v[1] < cols(v[0]); }); }
  function get(r, c) { return grid[r] ? grid[r][c] : null; }
  function present() { var s = {}; grid.forEach(function (row) { row.forEach(function (b) { if (b != null && b < 6) s[b] = 1; }); }); return Object.keys(s).map(Number); }
  function pickColor() { var p = present(); return p.length ? A.pick(p) : A.irand(0, ncol - 1); }
  function count(v) { var n = 0; grid.forEach(function (row) { row.forEach(function (b) { if (b === v) n++; }); }); return n; }
  function makeStage() {
    var s = stage, rows = Math.min(10, 5 + Math.floor((s + 1) / 2)), shape = (s - 1) % 6, r, c, n; ncol = Math.min(6, s < 2 ? 3 : s < 5 ? 4 : s < 9 ? 5 : 6); ceilN = 0; ceilA = 0; offset = 0; shots = 0; every = Math.max(4, 8 - Math.floor(s / 3)); left = every; saved = 0; combo = 0; need = 0; grid = [];
    // 색은 덩어리로: 옆이나 위 칸을 따라가게 해서 터뜨릴 곳이 늘 있음
    for (r = 0; r < rows; r++) { grid.push([]); n = cols(r); for (c = 0; c < n; c++) { var u = (c + ((r % 2) ? 0.5 : 0)) / (COLSN - 1) * 2 - 1, v = r / (rows - 1), on = shape === 0 ? true : shape === 1 ? Math.abs(u) < 1.05 - v * 0.75 : shape === 2 ? Math.abs(u) > v * 0.62 - 0.12 : shape === 3 ? Math.abs(Math.sin((u + 1) * 2.36 + 0.4)) > v * 0.72 - 0.05 : shape === 4 ? (r < 2 || Math.abs(u) > 0.32 || r === rows - 1) : (r < 2 || (c + r) % 5 !== 0);
      if (!on) { grid[r].push(null); continue; } var up = r ? neighbors(r, c).filter(function (q) { return q[0] < r; }).map(function (q) { return grid[q[0]][q[1]]; }).filter(function (q) { return q != null; }) : [], k = Math.random(); grid[r].push(c && grid[r][c - 1] != null && k < 0.38 ? grid[r][c - 1] : up.length && k < 0.62 ? up[0] : A.irand(0, ncol - 1)); } }
    floaters(true); var spots = []; grid.forEach(function (row, rr) { row.forEach(function (b, cc) { if (b != null && rr >= 1 && rr <= rows - 2) spots.push([rr, cc]); }); }); A.shuffle ? A.shuffle(spots) : spots.sort(function () { return Math.random() - 0.5; });
    var ducks = Math.min(6, 1 + Math.ceil(s / 2)), stones = s < 3 ? 0 : Math.min(7, s - 1), used = []; spots.forEach(function (q) { var far = used.every(function (p) { return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) > 2; }); if (!far) return; if (need < ducks) { grid[q[0]][q[1]] = DUCK; need++; used.push(q); } else if (stones > 0) { grid[q[0]][q[1]] = STONE; stones--; used.push(q); } });
    total = need; cur = pickColor(); next = pickColor(); shot = null; using = -1; cells = null; ev('stage', 0, 0);
  }
  function reset() { stage = 1; score = 0; bestChain = 0; dyingT = 0; winT = 0; gauge = 0; bag = [1, 1]; drops = []; aim = null; swapA = 0; warnT = 0; EV.length = 0; fx.clear(); ev('reset', 0, 0); makeStage(); hud(); }
  function fire(a) {
    if (shot || dyingT > 0 || winT > 0 || S.state !== 'playing') return; a = A.clamp(a, -Math.PI + 0.12, -0.12); keyAim = a; var k = using >= 0 ? 10 + using : cur;
    shot = { x: SX, y: SY, vx: Math.cos(a) * 1350, vy: Math.sin(a) * 1350, c: k }; if (using >= 0) { bag[using]--; using = -1; } else { cur = next; next = pickColor(); swapA = 1; } A.sfx('shoot', 0.6); ev('fire', SX, SY, { a: a }); hud();
  }
  function snap(x, y, col) {
    var best = null, bd = 1e9; for (var r = 0; r <= grid.length; r++) for (var c = 0; c < cols(r); c++) { if (get(r, c) != null) continue; if (r > 0 && !neighbors(r, c).some(function (n) { return get(n[0], n[1]) != null; })) continue; var p = pos(r, c), d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = [r, c]; } }
    while (grid.length <= best[0]) { var row = []; for (var k = 0; k < cols(grid.length); k++) row.push(null); grid.push(row); } grid[best[0]][best[1]] = col; return best;
  }
  function group(r, c, col) { var seen = {}, q = [[r, c]], g = []; seen[r + ',' + c] = 1; while (q.length) { var p = q.shift(); g.push(p); neighbors(p[0], p[1]).forEach(function (n) { var k = n[0] + ',' + n[1]; if (!seen[k] && get(n[0], n[1]) === col) { seen[k] = 1; q.push(n); } }); } return g; }
  // 천장과 이어지지 않은 거품 떨어뜨리기. quiet: 단계를 만들 때는 그냥 지움
  function floaters(quiet) {
    var keep = {}, q = [], fell = 0; (grid[0] || []).forEach(function (b, c) { if (b != null) { keep['0,' + c] = 1; q.push([0, c]); } }); while (q.length) { var p = q.shift(); neighbors(p[0], p[1]).forEach(function (n) { var k = n[0] + ',' + n[1]; if (!keep[k] && get(n[0], n[1]) != null) { keep[k] = 1; q.push(n); } }); }
    grid.forEach(function (row, r) { row.forEach(function (b, c) { if (b != null && !keep[r + ',' + c]) { if (!quiet) drop(r, c); row[c] = null; fell++; } }); }); return fell;
  }
  function drop(r, c) { var p = pos(r, c), b = grid[r][c]; drops.push({ x: p.x, y: p.y, vx: A.rand(-60, 60), vy: A.rand(-160, -20), c: b, w: r * 0.018 }); if (b === DUCK) freeDuck(p.x, p.y); }
  function freeDuck(x, y) { saved++; score += 200; fx.text(x, y - 34, '아기 오리 구출 +200', '#fff2a8', 24); A.sfx('gold', 1 + saved * 0.08); ev('duck', x, y, { n: saved }); A.vibrate(30); }
  function popCell(p, w) { var b = get(p[0], p[1]); if (b == null) return; var pp = pos(p[0], p[1]); if (b === DUCK) { drop(p[0], p[1]); } else { ev('pop', pp.x, pp.y, { c: b, w: w }); if (!on3()) fx.burst(pp.x, pp.y, b === STONE ? '#b8b4ac' : COLS[b], 8, 220, 0.4, 3); } grid[p[0]][p[1]] = null; }
  function landAt(r, c) {
    var col = grid[r][c], pc = pos(r, c), list = []; ev('land', pc.x, pc.y); shots++; left--;
    if (col === 10) { grid[r][c] = null; grid.forEach(function (row, rr) { row.forEach(function (b, cc) { if (b != null) { var q = pos(rr, cc), d = Math.hypot(q.x - pc.x, q.y - pc.y); if (d < R * 4.3) list.push([rr, cc, d]); } }); }); list.sort(function (a, b) { return a[2] - b[2]; }); ev('bomb', pc.x, pc.y); if (!on3()) fx.ring(pc.x, pc.y, '#ffcf7a', R * 9, 0.4); A.sfx('bigboom'); fx.shake(14, 0.35); A.vibrate(80); S.slow(0.4, 0.2); }
    else if (col === 11) { var done = {}, cs = {}; neighbors(r, c).forEach(function (n) { var v = get(n[0], n[1]); if (v != null && v < 6) cs[v] = 1; }); Object.keys(cs).forEach(function (v) { grid[r][c] = +v; group(r, c, +v).forEach(function (p) { var k = p[0] + ',' + p[1]; if (!done[k]) { done[k] = 1; list.push(p); } }); }); grid[r][c] = Object.keys(cs).length ? +Object.keys(cs)[0] : A.irand(0, ncol - 1); if (list.length < 2) list = []; else { ev('rain', pc.x, pc.y); A.sfx('power'); } }
    else { list = group(r, c, col); if (list.length < 3) list = []; }
    var popped = list.length, ducks = {}; if (popped) { var bomb = col === 10; if (!bomb) list.slice().forEach(function (p) { neighbors(p[0], p[1]).forEach(function (n) { if (get(n[0], n[1]) === DUCK) ducks[n[0] + ',' + n[1]] = n; }); }); list.forEach(function (p, i) { popCell(p, Math.min(0.4, i * 0.028)); }); Object.keys(ducks).forEach(function (k) { popCell(ducks[k], 0); }); }
    var fell = floaters(false);
    if (popped) {
      combo++; var mul = Math.min(3, 1 + (combo - 1) * 0.5), n = popped + fell, pts = Math.round((popped * 10 + fell * 40) * mul); score += pts; bestChain = Math.max(bestChain, n); fx.text(pc.x, pc.y, '+' + pts, '#ffffff', 24 + Math.min(14, n)); if (fell >= 4) fx.text(W / 2, SY - 190, fell + '개 와르르!', '#ffe08a', 30 + Math.min(16, fell)); if (combo > 1) fx.text(SX, SY - 120, combo + '연속 ×' + mul, '#ffd0a0', 24);
      A.sfx('pop', 1 + Math.min(1, popped / 10) + Math.min(5, combo) * 0.04); if (fell) A.sfx('combo', 1 + Math.min(fell, 12) * 0.05); fx.shake(Math.min(12, 2 + fell * 0.6), 0.18); if (fell >= 8) { S.slow(0.4, 0.3); A.vibrate(60); }
      gauge += popped + fell; while (gauge >= 24) { gauge -= 24; var g = bag[0] <= bag[1] ? 0 : 1; if (bag[g] < 3) { bag[g]++; fx.text(bbtn(g).x + 30, SY - 44 - g * 26, (g ? '무지개' : '폭탄') + ' +1', '#cfeaff', 24); A.sfx('level'); ev('gift', 0, 0, { g: g }); } }
    } else { combo = 0; A.sfx('tap', 0.9); }
    while (grid.length && grid[grid.length - 1].every(function (b) { return b == null; })) grid.pop();
    if (saved >= total || !grid.length) { win(); return; }
    if (left <= 0) { left = every; ceilN++; ceilA = 1; A.sfx('drop', 0.8); fx.shake(6, 0.25); ev('ceil', 0, 0); }
    if (grid.length && pos(grid.length - 1, 0).y + R > LOSE) { dyingT = 1.7; A.sfx('hurt'); fx.flashIt('#ff5544', 0.3); ev('lose', 0, 0); grid.forEach(function (row, rr) { row.forEach(function (b, cc) { if (b != null) { var p = pos(rr, cc); drops.push({ x: p.x, y: p.y, vx: A.rand(-40, 40), vy: A.rand(-60, 20), c: b === DUCK ? 2 : b, w: 0.15 + rr * 0.05, dull: true }); row[cc] = null; } }); }); return; }
    var ps = present(); if (ps.length) { if (ps.indexOf(cur) < 0) cur = pickColor(); if (ps.indexOf(next) < 0) next = pickColor(); } hud();
  }
  function win() {
    var n = 0; grid.forEach(function (row, r) { row.forEach(function (b, c) { if (b != null) { drop(r, c); row[c] = null; n++; } }); }); grid = []; var bonus = 500 + stage * 100 + n * 20 + left * 30; score += bonus; winT = 2.4; S.banner(stage + '단계 통과!', '아기 오리 ' + total + '마리를 모두 구했어요'); fx.text(W / 2, H * 0.52, '+' + bonus, '#ffe08a', 40); A.sfx('win'); ev('win', 0, 0); hud();
  }
  function update(dt) {
    fx.update(dt); ceilA = Math.max(0, ceilA - dt * 3.2); swapA = Math.max(0, swapA - dt * 5);
    for (var i = drops.length - 1; i >= 0; i--) { var d = drops[i]; if (d.w > 0) { d.w -= dt; continue; } d.vy += 1700 * dt; d.x += d.vx * dt; d.y += d.vy * dt; if (d.y > WY + 14) { drops.splice(i, 1); ev('splash', d.x, WY, { c: d.c }); if (!on3()) fx.burst(d.x, WY, '#dff4ff', 5, 160, 0.4, 3); if (Math.random() < 0.4) A.sfx('pop', 0.6 + Math.random() * 0.3, A.clamp(d.x / W * 2 - 1, -1, 1)); } }
    if (dyingT > 0) { dyingT -= dt; if (dyingT <= 0) S.gameOver(score, [['단계', String(stage)], ['최대 한 번에', bestChain + '개']]); return; }
    if (winT > 0) { winT -= dt; if (winT <= 0) { stage++; makeStage(); S.banner(stage + '단계', '아기 오리 ' + total + '마리'); hud(); } return; }
    if (keyL) keyAim -= dt * (keyS ? 0.5 : 1.5); if (keyR) keyAim += dt * (keyS ? 0.5 : 1.5); keyAim = A.clamp(keyAim, -Math.PI + 0.12, -0.12);
    if (shot) { var L = X0() + R, RR = W - X0() - R; for (var s = 0; s < 6; s++) { var h = dt / 6; shot.x += shot.vx * h; shot.y += shot.vy * h; if (shot.x < L) { shot.x = L; shot.vx = Math.abs(shot.vx); A.sfx('bounce', 1.2, -0.6); ev('bounce', shot.x, shot.y); } if (shot.x > RR) { shot.x = RR; shot.vx = -Math.abs(shot.vx); A.sfx('bounce', 1.2, 0.6); ev('bounce', shot.x, shot.y); }
      if (shot.y < TOP + ceilN * RH + R || hits(shot.x, shot.y)) { var cell = snap(shot.x, shot.y, shot.c); shot = null; landAt(cell[0], cell[1]); break; } } }
  }
  function hits(x, y) { for (var r = grid.length - 1; r >= 0; r--) { var row = grid[r], y0 = TOP + R + (r + ceilN) * RH; if (Math.abs(y0 - y) > R * 1.75) continue; for (var c = 0; c < row.length; c++) if (row[c] != null) { var p = pos(r, c); if (Math.hypot(p.x - x, p.y - y) < R * 1.72) return true; } } return false; }
  var keyL = false, keyR = false, keyS = false, line = [], ghost = null;
  // 조준선: 실제 발사와 같은 계산. 붙을 자리(ghost)까지 구함
  function trace() { line.length = 0; ghost = null; if (!grid || !grid.length) return; var a = curAim(), x = SX, y = SY, vx = Math.cos(a), vy = Math.sin(a), L = X0() + R, RR = W - X0() - R, step = 6; for (var k = 0; k < 420; k++) { x += vx * step; y += vy * step; if (x < L) { x = L; vx = Math.abs(vx); } if (x > RR) { x = RR; vx = -Math.abs(vx); } if (k % 4 === 0) line.push(x, y); if (y < TOP + ceilN * RH + R || hits(x, y)) { var keepG = grid.length, cell = snap(x, y, 99); grid[cell[0]][cell[1]] = null; while (grid.length > keepG) grid.pop(); ghost = pos(cell[0], cell[1]); return; } } }
  function curAim() { return aim != null ? aim : keyAim; }
  /* ---------- 2D 그림(3D를 못 쓸 때) ---------- */
  function mark(x, m) { x.beginPath(); if (m === 0) { x.moveTo(0, 12); x.bezierCurveTo(-22, -4, -10, -20, 0, -8); x.bezierCurveTo(10, -20, 22, -4, 0, 12); } else if (m === 1) { for (var i = 0; i < 10; i++) { var aa = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 6 : 14; x.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); } } else if (m === 2) { x.moveTo(-12, 10); x.quadraticCurveTo(-12, -12, 12, -12); x.quadraticCurveTo(12, 10, -12, 10); } else if (m === 3) { x.moveTo(0, -14); x.quadraticCurveTo(12, 2, 0, 12); x.quadraticCurveTo(-12, 2, 0, -14); } else if (m === 4) { x.arc(0, 0, 12, 0.6, Math.PI * 2 - 0.6); x.arc(6, 0, 9, Math.PI * 2 - 0.9, 0.9, true); } else { for (var k = 0; k < 5; k++) { var a2 = k * Math.PI * 2 / 5; x.moveTo(0, 0); x.arc(Math.cos(a2) * 7, Math.sin(a2) * 7, 6, 0, 7); } } x.fill(); }
  function ballSpr(v) { return A.sprite('bub3' + v, 60, 60, function (x) { x.translate(30, 30); var r = 23, C = v === STONE ? '#9a958c' : v === DUCK ? '#bfe6f8' : v === 10 ? '#3a3f4e' : v === 11 ? '#ffffff' : COLS[v], g = x.createRadialGradient(-8, -9, 1, 0, 0, r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, C); g.addColorStop(1, C); if (v === 11) { g = x.createLinearGradient(-20, -20, 20, 20); COLS.forEach(function (h, i) { g.addColorStop(i / 5, h); }); } x.fillStyle = g; x.beginPath(); x.arc(0, 0, r - 1, 0, 7); x.fill(); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, r - 2, 0, 7); x.stroke(); if (v < 6) { x.fillStyle = 'rgba(255,255,255,.75)'; x.save(); x.scale(0.62, 0.62); mark(x, v); x.restore(); } else if (v === DUCK) { x.fillStyle = '#ffd43a'; x.beginPath(); x.ellipse(1, 5, 12, 8, 0, 0, 7); x.fill(); x.beginPath(); x.arc(-5, -5, 7, 0, 7); x.fill(); x.fillStyle = '#ff8a2a'; x.beginPath(); x.moveTo(-11, -6); x.lineTo(-18, -3); x.lineTo(-11, -1); x.fill(); x.fillStyle = '#222'; x.beginPath(); x.arc(-7, -7, 1.6, 0, 7); x.fill(); } else if (v === 10) { x.fillStyle = '#ffb04a'; x.beginPath(); x.arc(0, 0, 7, 0, 7); x.fill(); } x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.ellipse(-9, -11, 5.5, 3, -0.6, 0, 7); x.fill(); }); }
  function ball(c, x, y, v, s) { s = (s || 1) * R / 23; c.drawImage(ballSpr(v), x - 30 * s, y - 30 * s, 60 * s, 60 * s); }
  function render2D(c) {
    var o = fx.offset(), t = S.time, i; c.save(); c.translate(o[0], o[1]); var g = c.createLinearGradient(0, 0, 0, WY); g.addColorStop(0, '#5fb0e8'); g.addColorStop(1, '#e4f4ee'); c.fillStyle = g; c.fillRect(-20, -20, W + 40, WY + 20); c.fillStyle = '#8cbf88'; c.beginPath(); c.moveTo(-20, WY); for (i = -20; i <= W + 20; i += 20) c.lineTo(i, WY - 60 - Math.sin(i * 0.013 + 1) * 34); c.lineTo(W + 20, WY); c.fill(); g = c.createLinearGradient(0, WY - 20, 0, H); g.addColorStop(0, '#7cc8dc'); g.addColorStop(1, '#2b7fa8'); c.fillStyle = g; c.fillRect(-20, WY - 20, W + 40, H - WY + 40); c.fillStyle = 'rgba(255,255,255,.35)'; for (i = 0; i < 9; i++) c.fillRect((i * 97 + Math.sin(t + i) * 12) % W, WY + 4 + (i * 29) % (H - WY), 46, 2.5);
    if (!grid) { c.restore(); return; } var ty = TOP + (ceilN - ceilA) * RH, x0 = X0() - 8; c.fillStyle = '#8a5a34'; A.rr(c, x0, ty - 22, W - x0 * 2, 22, 6); c.fill(); c.fillStyle = '#a87446'; c.fillRect(x0 + 4, ty - 19, W - x0 * 2 - 8, 5);
    grid.forEach(function (row, r) { row.forEach(function (b, cc) { if (b != null) { var p = pos(r, cc); ball(c, p.x, p.y - ceilA * RH, b); } }); }); drops.forEach(function (d) { ball(c, d.x, d.y, d.c); });
    c.fillStyle = '#9a6a3e'; A.rr(c, SX - 84, SY + 14, 168, 20, 8); c.fill(); var a = curAim(); c.save(); c.translate(SX, SY); c.rotate(a + Math.PI / 2); c.fillStyle = '#d9a441'; A.rr(c, -15, -54, 30, 46, 7); c.fill(); c.fillStyle = '#fff0c8'; c.fillRect(-15, -54, 30, 6); c.restore(); if (shot) ball(c, shot.x, shot.y, shot.c); if (using >= 0) ball(c, SX, SY, 10 + using); else if (cur != null && !shot) ball(c, SX, SY, cur); if (next != null) ball(c, NX(), SY - 10, next, 0.72); c.restore();
  }
  function NX() { return SX + (land ? 108 : 116); }
  function bbtn(i) { var s = land ? 54 : 60; return { x: SX - (land ? 210 : 226) + i * (s + 10), y: SY - (land ? 14 : 16), w: s, h: s }; }
  function drawOver(c, t, d3) {
    var o = fx.offset(), i; c.save(); c.translate(o[0], o[1]); if (S.state === 'playing' && grid && dyingT <= 0 && winT <= 0) {
      var low = grid.length ? pos(grid.length - 1, 0).y + R : 0, danger = low + RH * 2.2 > LOSE; c.strokeStyle = danger ? 'rgba(255,90,70,' + (0.6 + 0.4 * Math.sin(t * 9)) + ')' : 'rgba(255,255,255,.45)'; c.lineWidth = danger ? 4 : 2; c.setLineDash([12, 10]); c.beginPath(); c.moveTo(X0(), LOSE); c.lineTo(W - X0(), LOSE); c.stroke(); c.setLineDash([]); if (danger) label(c, '물가 선에 닿으면 끝나요', W / 2, LOSE + 24, 16);
      if (!shot) { trace(); var col = using === 0 ? '#ffb04a' : using === 1 ? '#ffffff' : COLS[cur]; for (i = 0; i < line.length; i += 2) { var f = i / 2, ph = (f - t * 9) % 3; if (Math.floor(((f % 3) + 3) % 3) !== 0) continue; c.fillStyle = 'rgba(30,40,60,.25)'; c.beginPath(); c.arc(line[i], line[i + 1] + 1.5, 5, 0, 7); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(line[i], line[i + 1], 4, 0, 7); c.fill(); } if (ghost) { c.globalAlpha = 0.35 + 0.15 * Math.sin(t * 7); c.fillStyle = col; c.beginPath(); c.arc(ghost.x, ghost.y, R - 2, 0, 7); c.fill(); c.globalAlpha = 0.9; c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke(); c.globalAlpha = 1; } }
      if (stage === 1 && shots === 0 && !shot) label(c, touch() ? '겨누고 손을 떼면 발사' : '드래그로 겨누거나 ←→ + Space', W / 2, SY - (land ? 96 : 150), 19); for (i = 0; i < 2; i++) { var b = bbtn(i), on = using === i, no = bag[i] <= 0; c.globalAlpha = no ? 0.5 : 1; c.fillStyle = on ? 'rgba(255,246,220,.95)' : 'rgba(18,42,60,.55)'; A.rr(c, b.x, b.y, b.w, b.h, 16); c.fill(); if (on) { c.strokeStyle = '#ffb04a'; c.lineWidth = 3; c.stroke(); } ball(c, b.x + b.w / 2, b.y + b.h / 2 - 4, 10 + i, 0.72 * 23 / R); c.fillStyle = on ? '#4a3010' : '#fff'; c.font = '800 13px "Pretendard Variable",system-ui'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText('×' + bag[i], b.x + b.w - 7, b.y + b.h - 10); c.globalAlpha = 1; }
      b = bbtn(0); c.fillStyle = 'rgba(18,42,60,.5)'; A.rr(c, b.x, b.y - 14, b.w * 2 + 10, 7, 3.5); c.fill(); c.fillStyle = '#ffd86a'; A.rr(c, b.x, b.y - 14, Math.max(7, (b.w * 2 + 10) * gauge / 24), 7, 3.5); c.fill();
      c.textAlign = 'center'; c.font = '700 13px "Pretendard Variable",system-ui'; c.fillStyle = 'rgba(18,42,60,.55)'; A.rr(c, NX() + 28, SY - 6, 76, 26, 13); c.fill(); c.fillStyle = '#fff'; c.fillText('탭: 바꾸기', NX() + 66, SY + 7.5);
    }
    if (!d3) fx.draw(c); c.restore(); if (!d3) fx.drawFlash(c, W, H);
  }
  function label(c, s, x, y, n) { c.font = '800 ' + n + 'px "Pretendard Variable",system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; var w = c.measureText(s).width + 40; c.fillStyle = 'rgba(18,42,60,.62)'; A.rr(c, x - w / 2, y - n, w, n * 2, n); c.fill(); c.fillStyle = '#fff'; c.fillText(s, x, y + 1); }
  function touch() { return document.body.classList.contains('touch'); }
  function render(c) { var d3 = !!(G3 && G3.draw(c, fx)); if (!d3) render2D(c); drawOver(c, S.time, d3); }  // 3D일 때 fx는 G3.draw가 그림
  function state3() { return { ev: EV, state: S.state, W: W, H: H, R: R, RH: RH, TOP: TOP, LOSE: LOSE, SX: SX, SY: SY, WY: WY, NX: NX(), X0: X0(), grid: grid, pos: pos, ceilN: ceilN || 0, ceilA: ceilA || 0, left: left, every: every, drops: drops || [], shot: shot, cur: cur, next: next, using: using, aim: curAim(), stage: stage || 1, swap: swapA || 0, saved: saved || 0, total: total || 0, dying: dyingT > 0, win: winT > 0, danger: !!(grid && grid.length && pos(grid.length - 1, 0).y + R + RH * 2.2 > LOSE) }; }
  function hud() { document.getElementById('hA').textContent = A.fmt(score); document.getElementById('hB').textContent = stage; document.getElementById('hC').textContent = saved + '/' + total; document.getElementById('hMult').textContent = '천장까지 ' + left; }
  var stageEl = document.getElementById('stage');
  function aimAt(p) { return Math.atan2(Math.min(p.y, SY - 20) - SY, p.x - SX); }
  function swap() { if (shot) return; if (using >= 0) using = -1; else { var t = cur; cur = next; next = t; swapA = 1; } A.sfx('select'); }
  function use(i) { if (shot) return; if (using === i) using = -1; else if (bag[i] > 0) using = i; else { A.sfx('tick', 0.6); return; } A.sfx('select'); }
  stageEl.addEventListener('pointerdown', function (e) { if (S.state !== 'playing' || dyingT > 0 || winT > 0) return; var p = S.toLocal(e); for (var i = 0; i < 2; i++) { var b = bbtn(i); if (p.x > b.x - 4 && p.x < b.x + b.w + 4 && p.y > b.y - 4 && p.y < b.y + b.h + 10) { use(i); return; } } if (p.x > NX() - 34 && p.x < NX() + 108 && p.y > SY - 36 && p.y < SY + 58) { swap(); return; } if (Math.hypot(p.x - SX, p.y - SY) < 34) { swap(); return; } if (p.y > SY + 20) return; aim = aimAt(p); try { stageEl.setPointerCapture(e.pointerId); } catch (er) {} });
  stageEl.addEventListener('pointermove', function (e) { if (aim == null) return; var p = S.toLocal(e); aim = aimAt(p); });
  stageEl.addEventListener('pointerup', function (e) { if (aim == null) return; var p = S.toLocal(e), a = aim; aim = null; if (p.y > SY + 24) return; fire(a); });
  stageEl.addEventListener('pointercancel', function () { aim = null; });
  function key(e, v) { var k = e.key; if (k === 'ArrowLeft' || k === 'a') keyL = v; else if (k === 'ArrowRight' || k === 'd') keyR = v; else if (k === 'Shift') keyS = v; }
  var S = new A.Shell({ id: 'bubbles', W: W, H: H, land: [900, 720], onResize: geo, reset: reset, update: update, idle: function (dt) { fx.update(dt); if (S.state === 'ready' && !grid) reset(); if (S.state === 'ready') keyAim = -Math.PI / 2 + Math.sin(S.time * 0.8) * 0.5; }, render: render,
    keydown: function (e) { key(e, true); var k = e.key; if ((k === ' ' || k === 'Enter' || k === 'ArrowUp') && !e.repeat) fire(keyAim); else if ((k === 'ArrowDown' || k === 's') && !e.repeat) swap(); else if (k === '1' || k === '2') use(+k - 1); }, keyup: function (e) { key(e, false); } });
  // 가로 화면: 점수판을 오른쪽 패널로 옮김
  (function () {
    var hudEl = document.querySelector('.g-hud'); if (!hudEl || !S.panelSlot) return; hudEl.setAttribute('data-land-hide', ''); var lbs = hudEl.querySelectorAll('.h-lb'), ids = ['hA', 'hB', 'hC'], html = '<div class="g-card gp-stats">'; for (var i = 0; i < 3; i++) html += '<div><span>' + lbs[i].textContent + '</span><b id="p' + ids[i] + '"></b></div>';
    S.panelSlot.innerHTML = html + '</div><div class="g-card" id="phMult" style="font-weight:800;font-size:17px;color:var(--gold);text-align:center"></div>'; ids.concat('hMult').forEach(function (id) { var src = document.getElementById(id), dst = document.getElementById('p' + id); if (!src || !dst) return; function cp() { dst.textContent = src.textContent; } cp(); new MutationObserver(cp).observe(src, { childList: true, characterData: true, subtree: true }); });
  })();
  function js(u, f) { var s = document.createElement('script'); s.src = u; s.onload = f; document.head.appendChild(s); }
  js('../assets/arcade/g3d.js?v=1', function () { js('../assets/arcade/3d/kit.js?v=1', function () { G3 = A.G3D.boot('bubbles', state3, { ver: 1, pr: 1.75, soft: true }); }); });
})();
