(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960, N = 8, CS = 58, GX = (540 - 8 * 58) / 2, GY = 140;
  var SLOT_X = [95, 270, 445], SLOT_Y = [790, 790, 790], SBW = 80, SBH = 90, TS = 0.5, land = false;
  // 화면 배치: 세로는 540x960(판 위, 조각 3개 아래), 가로는 820x600(판 왼쪽, 조각 3개 오른쪽 세로 줄)
  function geo(sh) {
    land = !!(sh && sh.land); W = sh ? sh.W : 540; H = sh ? sh.H : 960;
    if (land) { CS = 66; GX = 36; GY = 36; SLOT_X = [712, 712, 712]; SLOT_Y = [112, 300, 488]; SBW = 92; SBH = 86; }
    else { CS = 62; GX = (540 - 8 * 62) / 2; GY = 116; SLOT_X = [95, 270, 445]; SLOT_Y = [806, 806, 806]; SBW = 80; SBH = 90; }
  }
  var fx = new A.FX();
  var grid, tray, score, lines, streak, drag = null, cursor = { x: 3, y: 3, sel: 0 }, kbd = false, clearing = [], pops = [], dyingT = 0, maxStreak = 0, streakLife = 0;
  // 색칠한 나무 블록 8색. 판(grid)에는 색 번호(1~8)를 저장. 순서는 3d/blocks.js 의 기호 순서와 같음
  var COLORS = ['#e2573f', '#f0b02e', '#6fae4c', '#2f9c96', '#4c8fd6', '#9464b8', '#ea8398', '#f3e3c3'];
  var starG = [], stars = 0, starSum = 0, level = 1, ev = [], hudPop = 0;
  // 3D 그림 (assets/arcade/3d/blocks.js). 켜지지 않으면 아래 2D 그림으로 그대로 할 수 있음
  var G3 = { draw: function () { return false; } };
  (function () { var s = document.createElement('script'); s.src = '../assets/arcade/3d/tablekit.js?v=5'; s.onload = function () { A.popText(fx); A.table3D('blocks', view, function (h) { G3 = h; }, 2); }; document.head.appendChild(s); })();
  function on3() { return !!G3.on; }
  // 조각 모양 (x,y 칸 목록)
  var SHAPES = [
    [[0, 0]],
    [[0, 0], [1, 0]], [[0, 0], [0, 1]],
    [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [0, 2]],
    [[0, 0], [1, 0], [2, 0], [3, 0]], [[0, 0], [0, 1], [0, 2], [0, 3]],
    [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]],
    [[0, 0], [1, 0], [0, 1], [1, 1]],
    [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]],
    [[0, 0], [1, 0], [0, 1]], [[0, 0], [1, 0], [1, 1]], [[0, 0], [0, 1], [1, 1]], [[1, 0], [0, 1], [1, 1]],
    [[0, 0], [0, 1], [0, 2], [1, 2]], [[0, 0], [1, 0], [2, 0], [0, 1]], [[0, 0], [1, 0], [1, 1], [1, 2]], [[2, 0], [0, 1], [1, 1], [2, 1]],
    [[0, 0], [1, 0], [2, 0], [1, 1]], [[1, 0], [0, 1], [1, 1], [1, 2]], [[1, 0], [0, 1], [1, 1], [2, 1]], [[0, 0], [0, 1], [1, 1], [0, 2]],
    [[0, 0], [1, 0], [1, 1], [2, 1]], [[1, 0], [0, 1], [1, 1], [0, 2]],
    [[0, 0], [0, 1], [0, 2], [1, 0], [2, 0]], [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]]
  ];
  // 조각이 나오는 비율. 레벨이 오르면 작은 조각은 줄고 큰 조각이 늘어남
  var WEIGHT = [3, 3, 3, 3, 3, 2, 2, 1, 1, 3, 1, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1];
  function weight(i) { var n = SHAPES[i].length, k = Math.min(level - 1, 9); return Math.max(0.6, WEIGHT[i] * (n <= 2 ? 1 - k * 0.07 : n >= 4 ? 1 + k * 0.05 : 1)); }
  function randPiece() {
    var tot = 0, i; for (i = 0; i < WEIGHT.length; i++) tot += weight(i);
    var r = Math.random() * tot; for (i = 0; i < WEIGHT.length; i++) { r -= weight(i); if (r <= 0) break; }
    var cells = SHAPES[Math.min(i, SHAPES.length - 1)], w = 0, h = 0;
    cells.forEach(function (c) { w = Math.max(w, c[0] + 1); h = Math.max(h, c[1] + 1); });
    return { cells: cells, w: w, h: h, c: A.irand(1, 8), star: Math.random() < 0.2 ? A.irand(0, cells.length - 1) : -1, used: false, age: 0 };
  }
  // 새 조각 3개: 판이 비좁아도 놓을 수 있는 조각이 섞여 나오게 다시 뽑음 (레벨 4까지는 2개 이상, 그 뒤는 1개 이상)
  function refill() {
    var need = level <= 4 ? 2 : 1;
    for (var tries = 0; tries < 40; tries++) {
      if (tries === 25) need = 1;
      tray = [randPiece(), randPiece(), randPiece()];
      tray[1].age = -0.07; tray[2].age = -0.14;
      if (!grid || (canFit(tray[0]) ? 1 : 0) + (canFit(tray[1]) ? 1 : 0) + (canFit(tray[2]) ? 1 : 0) >= need) return;
    }
  }
  function fits(p, gx, gy) {
    for (var i = 0; i < p.cells.length; i++) { var x = gx + p.cells[i][0], y = gy + p.cells[i][1]; if (x < 0 || y < 0 || x >= N || y >= N || grid[y][x]) return false; }
    return true;
  }
  function canPlaceAny() {
    for (var k = 0; k < 3; k++) { var p = tray[k]; if (p.used) continue; for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) if (fits(p, x, y)) return true; }
    return false;
  }
  function wouldClear(p, gx, gy) {
    var g = grid.map(function (r) { return r.slice(); });
    p.cells.forEach(function (c) { g[gy + c[1]][gx + c[0]] = 1; });
    var rows = [], cols = [];
    for (var i = 0; i < N; i++) { if (g[i].every(Boolean)) rows.push(i); var full = true; for (var j = 0; j < N; j++) if (!g[j][i]) full = false; if (full) cols.push(i); }
    return { rows: rows, cols: cols };
  }
  // 되돌리기: 판마다 1번으로 시작, 별 3개를 지울 때마다 +1 (최대 3). 바로 앞 한 수만 되돌림
  var undos = 1, undoUsed = 0, hist = null;
  var tut = A.get('neowa_blocks_tut', '') !== '1';
  function tutDone() { if (tut) { tut = false; A.set('neowa_blocks_tut', '1'); } }
  var UB = { w: 200, h: 46 }; // 세로 화면 캔버스 안 되돌리기 버튼 (판과 조각 줄 사이)
  function ubY() { return GY + N * CS + 22; }
  function onUndoBtn(p) { return !land && Math.abs(p.x - W / 2) < UB.w / 2 && p.y > ubY() && p.y < ubY() + UB.h; }
  function snapshot() {
    return { grid: grid.map(function (r) { return r.slice(); }), starG: starG.map(function (r) { return r.slice(); }), stars: stars, starSum: starSum, level: level,
      tray: tray.map(function (q) { return { cells: q.cells, w: q.w, h: q.h, c: q.c, star: q.star, used: q.used, age: 0.2 }; }), undos: undos,
      score: score, lines: lines, streak: streak, streakLife: streakLife, maxStreak: maxStreak };
  }
  function doUndo() {
    if (S.state !== 'playing') return;
    if (!hist || undos <= 0) { A.sfx('wall'); if (undos <= 0) fx.text(W / 2, land ? H / 2 : ubY() - 10, '되돌리기가 없어요', '#ff7aa8', 18); return; }
    grid = hist.grid; starG = hist.starG; stars = hist.stars; starSum = hist.starSum; level = hist.level; undos = hist.undos; tray = hist.tray; score = hist.score; lines = hist.lines; streak = hist.streak; streakLife = hist.streakLife; maxStreak = hist.maxStreak;
    hist = null; undos--; undoUsed++; dyingT = 0; clearing = []; pops = []; drag = null;
    for (var s2 = 0; s2 < 3; s2++) if (!tray[s2].used) { cursor.sel = s2; break; }
    A.sfx('turn', 0.8); fx.text(W / 2, land ? H / 2 : ubY() - 10, '한 수 되돌림', '#9fe8ff', 20); hud();
  }
  function place(k, gx, gy) {
    var p = tray[k]; if (!p || p.used || !fits(p, gx, gy)) return false;
    hist = snapshot(); tutDone();
    var wc = wouldClear(p, gx, gy);
    p.cells.forEach(function (c, i) { var x = gx + c[0], y = gy + c[1]; grid[y][x] = p.c; starG[y][x] = p.star === i ? 1 : 0; pops.push({ x: x, y: y, t: 0 }); });
    p.used = true; score += p.cells.length; A.sfx('place', 1.15 - Math.min(p.cells.length, 9) * 0.04);
    ev.push({ k: 'place', cells: p.cells.map(function (c) { return [gx + c[0], gy + c[1]]; }) });
    var n = wc.rows.length + wc.cols.length, cx = A.clamp(GX + (gx + p.w / 2) * CS, GX + CS * 1.6, GX + CS * (N - 1.6)), cy = GY + (gy + p.h / 2) * CS;
    if (n) {
      streak++; streakLife = 3; maxStreak = Math.max(maxStreak, streak); lines += n;
      var pts = (n * n * 10 + (streak - 1) * 10 * n) * level; score += pts;
      var cells = {}, gone = [], got = 0;
      wc.rows.forEach(function (r) { for (var x = 0; x < N; x++) cells[x + ',' + r] = 1; });
      wc.cols.forEach(function (cc) { for (var y = 0; y < N; y++) cells[cc + ',' + y] = 1; });
      Object.keys(cells).forEach(function (key) {
        var xy = key.split(',').map(Number), x = xy[0], y = xy[1], col = grid[y][x], st = starG[y][x];
        // 놓은 자리에서 가까운 칸부터 물결처럼 터짐
        var d = Math.abs(x + 0.5 - gx - p.w / 2) + Math.abs(y + 0.5 - gy - p.h / 2);
        clearing.push({ x: x, y: y, c: col, star: st, t: -d * 0.028 }); gone.push([x, y, col]);
        if (st) { got++; ev.push({ k: 'star', x: GX + (x + 0.5) * CS, y: GY + (y + 0.5) * CS }); }
        grid[y][x] = 0; starG[y][x] = 0;
      });
      ev.push({ k: 'clear', n: n, streak: streak, cells: gone, x: cx, y: cy, lines: wc.rows.map(function (r) { return [-1, r]; }).concat(wc.cols.map(function (q) { return [q, -1]; })) });
      fx.text(cx, cy - 30, (n > 1 ? n + '줄! ' : '') + '+' + A.fmt(pts), n > 1 ? '#ffd166' : '#fff', n > 1 ? 30 : 22);
      if (streak > 1) fx.text(cx, cy + 6, '콤보 ×' + streak, '#ffe9c2', 20 + Math.min(streak, 8));
      fx.shake(3 + n * 2.5, 0.25); A.sfx('line', 1 + Math.min(streak, 12) * 0.05); if (n > 1) A.sfx('gold'); if (streak > 1) A.sfx('combo', 1 + Math.min(streak, 12) * 0.05); A.vibrate(n > 1 ? [20, 30, 20] : 15);
      if (n > 2 && S.slow) S.slow(0.35, 0.12);
      if (got) {
        starSum += got; score += got * 50 * level; stars += got; A.sfx('coin', 1.1);
        fx.text(cx, cy + 34, '별 +' + A.fmt(got * 50 * level), '#ffd45e', 20);
        while (stars >= 3) { stars -= 3; if (undos < 3) { undos++; fx.text(W / 2, land ? 60 : ubY() - 10, '되돌리기 +1', '#ffd45e', 22); A.sfx('power'); } else score += 200 * level; }
      }
      if (grid.every(function (r) { return r.every(function (v) { return !v; }); })) { score += 300 * level; S.banner('판 비우기!', '+' + A.fmt(300 * level)); A.sfx('win'); ev.push({ k: 'party' }); }
      var lv = 1 + Math.floor(lines / 10);
      if (lv > level) { level = lv; S.banner('레벨 ' + level, '점수 ×' + level); A.sfx('level'); if (level % 5 === 0) ev.push({ k: 'party' }); }
    } else if (streak > 0) { streakLife--; if (streakLife <= 0) { streak = 0; } } // 콤보는 3번 놓는 동안 유지
    if (tray.every(function (q) { return q.used; })) { refill(); A.sfx('deal', 0.9); }
    if (!canPlaceAny()) {
      // 되돌리기가 남아 있으면 4초 동안 살릴 기회를 줌
      dyingT = undos > 0 ? 4 : 1.6; A.sfx('hurt'); fx.shake(6, 0.3); ev.push({ k: 'dead' });
      fx.text(GX + N * CS / 2, GY + N * CS / 2, undos > 0 ? '되돌리기로 살릴 수 있어요!' : '놓을 곳이 없어요', '#ffd9c9', undos > 0 ? 24 : 28);
    }
    // 키보드 선택을 남은 조각으로
    if (tray[cursor.sel].used) for (var s = 0; s < 3; s++) if (!tray[s].used) { cursor.sel = s; break; }
    hud(); return true;
  }
  function reset() {
    grid = []; for (var y = 0; y < N; y++) { grid.push([]); for (var x = 0; x < N; x++) grid[y].push(0); }
    starG = grid.map(function (r) { return r.slice(); }); stars = 0; starSum = 0; level = 1; ev = [{ k: 'reset' }]; score = 0; refill(); lines = 0; streak = 0; maxStreak = 0; streakLife = 0; undos = 1; undoUsed = 0; hist = null; clearing = []; pops = []; dyingT = 0; drag = null; cursor = { x: 3, y: 3, sel: 0 };
    fx.clear(); hud();
  }
  function tick(dt) {
    for (var i = clearing.length - 1; i >= 0; i--) {
      var c = clearing[i]; c.t += dt;
      if (c.t > 0 && !c.burst) { c.burst = true; if (!on3()) fx.burst(GX + c.x * CS + CS / 2, GY + c.y * CS + CS / 2, COLORS[c.c - 1], 6, 220, 0.5, 3); }
      if (c.t > 0.62) clearing.splice(i, 1);
    }
    for (i = pops.length - 1; i >= 0; i--) { pops[i].t += dt; if (pops[i].t > 0.3) pops.splice(i, 1); }
    if (tray) for (i = 0; i < 3; i++) tray[i].age += dt;
    if (!on3() && ev.length) ev.length = 0;
  }
  function update(dt) {
    fx.update(dt); tick(dt);
    if (dyingT > 0) { dyingT -= dt; if (dyingT <= 0) S.gameOver(score, [['레벨', String(level)], ['지운 줄', String(lines)], ['최대 콤보', '×' + maxStreak]]); }
  }

  // 색마다 다른 무늬: 색이 비슷해 보여도 무늬로 구분됨 (타일 안에만, 흰색 옅게)
  var PATTERNS = ['stripes', 'dots', 'diag', 'stars', 'grid', 'cross', 'chevron', 'rings'];
  function star4(x, cx, cy, r) {
    x.beginPath(); x.moveTo(cx, cy - r);
    x.quadraticCurveTo(cx + r * 0.22, cy - r * 0.22, cx + r, cy);
    x.quadraticCurveTo(cx + r * 0.22, cy + r * 0.22, cx, cy + r);
    x.quadraticCurveTo(cx - r * 0.22, cy + r * 0.22, cx - r, cy);
    x.quadraticCurveTo(cx - r * 0.22, cy - r * 0.22, cx, cy - r);
    x.fill();
  }
  function drawPattern(x, kind) {
    x.save();
    A.rr(x, 4, 4, CS - 8, CS - 8, 8); x.clip();
    x.strokeStyle = 'rgba(255,255,255,.30)'; x.fillStyle = 'rgba(255,255,255,.32)'; x.lineWidth = 3; x.lineCap = 'round';
    var i, d, g;
    if (kind === 'stripes') {
      for (i = 0; i < 4; i++) { g = 15 + i * 10; x.beginPath(); x.moveTo(11, g); x.lineTo(CS - 11, g); x.stroke(); }
    } else if (kind === 'dots') {
      for (i = 0; i < 3; i++) for (d = 0; d < 3; d++) { x.beginPath(); x.arc(14 + d * 15, 14 + i * 15, 3, 0, 7); x.fill(); }
    } else if (kind === 'diag') {
      for (d = -CS; d < CS * 2; d += 11) { x.beginPath(); x.moveTo(d, CS); x.lineTo(d + CS, 0); x.stroke(); }
    } else if (kind === 'stars') {
      star4(x, CS / 2, CS / 2 - 11, 7); star4(x, CS / 2 - 12, CS / 2 + 10, 6); star4(x, CS / 2 + 12, CS / 2 + 10, 6);
    } else if (kind === 'grid') {
      for (i = 1; i < 4; i++) { g = 8 + i * 11; x.beginPath(); x.moveTo(g, 8); x.lineTo(g, CS - 8); x.stroke(); x.beginPath(); x.moveTo(8, g); x.lineTo(CS - 8, g); x.stroke(); }
    } else if (kind === 'cross') {
      for (d = -CS; d < CS * 2; d += 15) { x.beginPath(); x.moveTo(d, 0); x.lineTo(d + CS, CS); x.stroke(); x.beginPath(); x.moveTo(d, CS); x.lineTo(d + CS, 0); x.stroke(); }
    } else if (kind === 'chevron') {
      for (i = 0; i < 2; i++) { g = 20 + i * 18; x.beginPath(); x.moveTo(12, g + 6); x.lineTo(CS / 2, g - 6); x.lineTo(CS - 12, g + 6); x.stroke(); }
    } else if (kind === 'rings') {
      x.lineWidth = 2.5;
      [[CS / 2, CS / 2], [14, 14], [CS - 14, CS - 14]].forEach(function (p) { x.beginPath(); x.arc(p[0], p[1], 6, 0, 7); x.stroke(); });
    }
    x.restore();
  }
  function shade(h) { var n = parseInt(h.slice(1), 16), k = 0.72; return 'rgb(' + Math.round((n >> 16 & 255) * k) + ',' + Math.round((n >> 8 & 255) * k) + ',' + Math.round((n & 255) * k) + ')'; }
  function cellSpr(ci) {
    var col = COLORS[ci - 1];
    return A.sprite('bc' + col, CS, CS, function (x) {
      var g = x.createLinearGradient(0, 0, 0, CS); g.addColorStop(0, col); g.addColorStop(1, shade(col));
      x.fillStyle = g; A.rr(x, 3, 3, CS - 6, CS - 6, 9); x.fill();
      drawPattern(x, PATTERNS[COLORS.indexOf(col)] || 'dots');
      x.fillStyle = 'rgba(255,255,255,.45)'; A.rr(x, 8, 7, CS - 16, 6, 3); x.fill();
      x.strokeStyle = 'rgba(70,32,12,.45)'; x.lineWidth = 1.5; A.rr(x, 3.5, 3.5, CS - 7, CS - 7, 9); x.stroke();
    });
  }
  function starAt(c, x, y, r) { c.fillStyle = '#ffd45e'; c.strokeStyle = 'rgba(80,40,0,.6)'; c.lineWidth = 2; c.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.48 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); c.stroke(); }
  function drawPiece(c, p, x, y, s, alpha) {
    c.globalAlpha = alpha == null ? 1 : alpha;
    p.cells.forEach(function (q, i) { c.drawImage(cellSpr(p.c), x + q[0] * CS * s, y + q[1] * CS * s, CS * s, CS * s); if (p.star === i) starAt(c, x + (q[0] + 0.5) * CS * s, y + (q[1] + 0.5) * CS * s, 15 * s); });
    c.globalAlpha = 1;
  }
  // 드래그 중인 조각의 판 위치 계산
  // 손가락 위치가 칸에서 조금 어긋나도 가장 가까운 놓을 수 있는 자리로 붙여 줌
  function dragTarget() {
    if (!drag) return null;
    var p = tray[drag.k], fx0 = (drag.x - p.w * CS / 2 - GX) / CS, fy0 = (drag.y - p.h * CS / 2 - GY) / CS;
    var bx = Math.round(fx0), by = Math.round(fy0), best = null, bd = 0.8 * 0.8;
    if (fits(p, bx, by)) return { gx: bx, gy: by };
    for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
      var gx = bx + dx, gy = by + dy, d = (gx - fx0) * (gx - fx0) + (gy - fy0) * (gy - fy0);
      if (d < bd && fits(p, gx, gy)) { bd = d; best = { gx: gx, gy: gy }; }
    }
    return best;
  }
  // 지금 놓일 자리 (끌고 있는 조각 또는 키보드로 고른 조각)
  function ghostNow() {
    if (!grid || !tray || S.state === 'ready') return null;
    var tgt = dragTarget(); if (tgt) return { p: tray[drag.k], gx: tgt.gx, gy: tgt.gy };
    if (!kbd || drag || S.state !== 'playing' || dyingT > 0 || tray[cursor.sel].used) return null;
    var kp = tray[cursor.sel]; cursor.x = A.clamp(cursor.x, 0, N - kp.w); cursor.y = A.clamp(cursor.y, 0, N - kp.h);
    return { p: kp, gx: cursor.x, gy: cursor.y, bad: !fits(kp, cursor.x, cursor.y) };
  }
  // 3D 장면에 넘기는 상태
  var V = { COL: COLORS };
  function view() {
    var g = ghostNow();
    V.key = land + '|' + CS; V.land = land; V.CS = CS; V.GX = GX; V.GY = GY; V.SX = SLOT_X; V.SY = SLOT_Y; V.SBW = SBW; V.SBH = SBH;
    V.grid = grid; V.star = starG; V.tray = tray; V.pops = pops; V.clearing = clearing; V.drag = drag; V.kbd = kbd; V.ghost = g; V.ev = ev;
    V.hl = g && !g.bad ? wouldClear(g.p, g.gx, g.gy) : null; V.sel = kbd && S.state === 'playing' && tray && !tray[cursor.sel].used ? cursor.sel : -1;
    V.shake = dyingT > 0 && undos > 0 ? 1 : 0; V.dead = S.state === 'over' || (dyingT > 0 && undos <= 0);
    if (tray) for (var i = 0; i < 3; i++) tray[i].ok = tray[i].used || canFit(tray[i]);
    return V;
  }
  function render(c) {
    if (G3.draw(c, fx)) { ui(c); if (fx.pop) fx.pop(c, S); return; }
    var o = fx.offset(), t = S.time;
    c.save(); c.translate(o[0], o[1]);
    var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#d8b07c'); g.addColorStop(1, '#a87646'); c.fillStyle = g; c.fillRect(-10, -10, W + 20, H + 20);
    // 판
    c.fillStyle = '#6b4327'; A.rr(c, GX - 14, GY - 14, N * CS + 28, N * CS + 28, 20); c.fill();
    c.strokeStyle = 'rgba(40,18,6,.5)'; c.lineWidth = 2; c.stroke(); c.fillStyle = '#b98a58'; A.rr(c, GX - 3, GY - 3, N * CS + 6, N * CS + 6, 10); c.fill();
    var gr = grid || [], ghost = ghostNow(), hl = ghost && !ghost.bad ? wouldClear(ghost.p, ghost.gx, ghost.gy) : null;
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
      var px = GX + x * CS, py = GY + y * CS, v = gr[y] && gr[y][x];
      var lit = hl && (hl.rows.indexOf(y) >= 0 || hl.cols.indexOf(x) >= 0);
      c.fillStyle = lit ? 'rgba(255,216,115,.75)' : 'rgba(64,34,14,.38)'; A.rr(c, px + 3, py + 3, CS - 6, CS - 6, 9); c.fill();
      if (v) {
        var pp = null; for (var k = 0; k < pops.length; k++) if (pops[k].x === x && pops[k].y === y) pp = pops[k];
        var s = pp ? Math.min(1, 0.8 + pp.t) : 1;
        c.drawImage(cellSpr(v), px + CS * (1 - s) / 2, py + CS * (1 - s) / 2, CS * s, CS * s);
        if (starG[y][x]) starAt(c, px + CS / 2, py + CS / 2, 15);
        if (lit) { c.fillStyle = 'rgba(255,255,255,' + (0.25 + Math.sin(t * 10) * 0.15) + ')'; A.rr(c, px + 3, py + 3, CS - 6, CS - 6, 9); c.fill(); }
      }
    }
    for (var i = 0; i < clearing.length; i++) {
      var cl = clearing[i], k2 = Math.min(1, Math.max(0, cl.t) / 0.35), sz = CS * (1 - k2);
      c.globalAlpha = 1 - k2; c.drawImage(cellSpr(cl.c), GX + cl.x * CS + (CS - sz) / 2, GY + cl.y * CS + (CS - sz) / 2, sz, sz); c.globalAlpha = 1;
    }
    if (ghost) {
      if (ghost.bad) { c.globalAlpha = 0.5; ghost.p.cells.forEach(function (q) { c.fillStyle = '#e0402f'; A.rr(c, GX + (ghost.gx + q[0]) * CS + 3, GY + (ghost.gy + q[1]) * CS + 3, CS - 6, CS - 6, 9); c.fill(); }); c.globalAlpha = 1; }
      else drawPiece(c, ghost.p, GX + ghost.gx * CS, GY + ghost.gy * CS, 1, 0.6);
    }
    // 조각 받침
    if (tray) {
      for (i = 0; i < 3; i++) { c.fillStyle = '#efe2c8'; A.rr(c, SLOT_X[i] - SBW, SLOT_Y[i] - SBH, SBW * 2, SBH * 2, 18); c.fill(); }
      for (i = 0; i < 3; i++) {
        var p = tray[i]; if (kbd && i === cursor.sel && S.state === 'playing') { c.strokeStyle = '#c2452f'; c.lineWidth = 4; A.rr(c, SLOT_X[i] - SBW, SLOT_Y[i] - SBH, SBW * 2, SBH * 2, 18); c.stroke(); }
        if (p.used || (drag && drag.k === i)) continue;
        drawPiece(c, p, SLOT_X[i] - p.w * CS * TS / 2, SLOT_Y[i] - p.h * CS * TS / 2, TS, canFit(p) ? 1 : 0.3);
      }
      if (drag) drawPiece(c, tray[drag.k], drag.x - tray[drag.k].w * CS / 2, drag.y - tray[drag.k].h * CS / 2, 1, 0.95);
    }
    fx.draw(c);
    c.restore(); fx.drawFlash(c, W, H); ui(c); if (fx.pop) fx.pop(c, S);
  }
  // 글자와 버튼: 2D와 3D 위에 똑같이 그림
  function ui(c) {
    var t = S.time, i;
    if (!tray || (S.state !== 'playing' && S.state !== 'paused')) return;
    if (!land && A.topShade) A.topShade(c, W);
    c.save(); c.textAlign = 'center'; c.textBaseline = 'middle';
    if (kbd) for (i = 0; i < 3; i++) if (!tray[i].used) {
      var kx = SLOT_X[i] - SBW + 18, ky = SLOT_Y[i] - SBH + 18; c.fillStyle = i === cursor.sel ? '#c2452f' : '#7a5232'; c.beginPath(); c.arc(kx, ky, 13, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = '700 16px "Chakra Petch",system-ui'; c.fillText(String(i + 1), kx, ky + 1);
    }
    if (!land) {
      var by = ubY(), on = undos > 0 && hist, pulse = dyingT > 0 && undos > 0 ? 0.5 + Math.sin(t * 10) * 0.5 : 0, bx = W / 2 - UB.w / 2;
      c.fillStyle = 'rgba(50,24,8,.35)'; A.rr(c, bx, by + 4, UB.w, UB.h, 23); c.fill();
      c.fillStyle = pulse ? 'rgb(' + Math.round(200 + 40 * pulse) + ',' + Math.round(70 + 30 * pulse) + ',50)' : on ? '#8a5430' : '#a58561'; A.rr(c, bx, by, UB.w, UB.h, 23); c.fill();
      c.strokeStyle = 'rgba(255,236,206,.6)'; c.lineWidth = 2; c.stroke();
      c.fillStyle = on ? '#fff' : 'rgba(255,255,255,.75)'; c.font = '700 17px "Pretendard Variable",system-ui';
      c.fillText('↶ 되돌리기 ' + undos + (kbd ? '  (Z)' : ''), W / 2, by + UB.h / 2 + 1);
      // 별 3개를 모으면 되돌리기 +1
      for (i = 0; i < 3; i++) { c.globalAlpha = i < stars ? 1 : 0.28; starAt(c, W / 2 + UB.w / 2 + 34 + i * 32, by + UB.h / 2, 13); } c.globalAlpha = 1;
      // 다음 레벨까지 남은 줄
      c.textAlign = 'left'; c.fillStyle = 'rgba(50,24,8,.45)'; A.rr(c, GX + 4, by + 27, 118, 8, 4); c.fill(); c.fillStyle = '#ffd45e'; A.rr(c, GX + 4, by + 27, Math.max(8, 118 * (lines % 10) / 10), 8, 4); c.fill();
      label(c, '다음 레벨 ' + (10 - lines % 10) + '줄', GX + 4, by + 13, 15);
    }
    c.textAlign = 'center';
    if (tut && S.state === 'playing' && !drag) {
      // 조각 → 판 방향 안내 (첫 조각을 놓으면 사라짐)
      var touch = document.body.classList.contains('touch'), msg = touch || !kbd ? '조각을 끌어서 판에 놓으세요' : '1·2·3 고르고 방향키, Space로 놓기';
      var mx = GX + N * CS / 2, my = GY + N * CS / 2;
      c.font = '700 19px "Pretendard Variable",system-ui'; var tw = c.measureText(msg).width + 44;
      c.fillStyle = 'rgba(58,28,10,.92)'; A.rr(c, mx - tw / 2, my - 24, tw, 48, 24); c.fill(); c.strokeStyle = '#ffd45e'; c.lineWidth = 2.5; c.stroke(); c.fillStyle = '#fff'; c.fillText(msg, mx, my + 1);
      var k3 = (t * 0.7) % 1, k4 = k3 * k3 * (3 - 2 * k3), hx = A.lerp(SLOT_X[0], GX + 2.5 * CS, k4), hy = A.lerp(SLOT_Y[0], GY + 5.5 * CS, k4);
      c.globalAlpha = Math.min(1, (1 - k3) * 3); c.fillStyle = '#fff'; c.strokeStyle = '#8a3a1e'; c.lineWidth = 4; c.beginPath(); c.arc(hx, hy, 13, 0, Math.PI * 2); c.fill(); c.stroke();
    }
    c.restore();
  }
  function label(c, s, x, y, z) { c.font = '700 ' + z + 'px "Pretendard Variable",system-ui'; c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = 'rgba(50,24,8,.55)'; c.strokeText(s, x, y); c.fillStyle = '#fff6e4'; c.fillText(s, x, y); }
  // 시작 화면 뒤에 보일 판
  function demo() {
    var m = ['........', '..1.....', '.11..5..', '333.555.', '3.44.722', '..447722', '6.8.7711', '668888.1'];
    grid = m.map(function (r) { return r.split('').map(function (q) { return q === '.' ? 0 : +q; }); }); starG = m.map(function (r, y) { return r.split('').map(function (q, x) { return (y === 4 && x === 6) || (y === 2 && x === 1) ? 1 : 0; }); });
    tray = [[15, 1, 0], [21, 5, -1], [9, 2, -1]].map(function (d, i) { var cells = SHAPES[d[0]], w = 0, h = 0; cells.forEach(function (c) { w = Math.max(w, c[0] + 1); h = Math.max(h, c[1] + 1); }); return { cells: cells, w: w, h: h, c: d[1], star: d[2], used: false, age: -i * 0.08 }; });
  }
  function canFit(p) { for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) if (fits(p, x, y)) return true; return false; }
  function hud() {
    document.getElementById('hA').textContent = A.fmt(score);
    document.getElementById('hB').textContent = level;
    document.getElementById('hC').textContent = streak;
    document.getElementById('hMult').textContent = streak > 1 ? '×' + streak : '';
    if (pEl.score) { pEl.score.textContent = A.fmt(score); pEl.lines.textContent = level; pEl.star.textContent = stars + '/3'; pEl.combo.textContent = streak > 1 ? '×' + streak : '0'; pEl.undo.textContent = undos; }
  }
  // 입력
  var stage = document.getElementById('stage');
  stage.addEventListener('pointerdown', function (e) {
    if (S.state !== 'playing') return;
    var p = S.toLocal(e);
    if (onUndoBtn(p)) { doUndo(); return; }
    if (dyingT > 0) return;
    for (var i = 0; i < 3; i++) {
      var dy = p.y - SLOT_Y[i];
      if (Math.abs(p.x - SLOT_X[i]) < SBW + 8 && dy > -(SBH + 20) && dy < SBH + 60 && !tray[i].used) {
        kbd = false;
        var lift = e.pointerType === 'mouse' ? 0 : (land ? 90 : 120);
        drag = { k: i, id: e.pointerId, lift: lift, x: p.x, y: p.y - lift };
        A.sfx('select'); try { stage.setPointerCapture(e.pointerId); } catch (er) {}
        return;
      }
    }
  });
  stage.addEventListener('pointermove', function (e) {
    if (!drag || drag.id !== e.pointerId) return;
    var p = S.toLocal(e); drag.x = p.x; drag.y = p.y - drag.lift;
  });
  stage.addEventListener('pointerup', function (e) {
    if (!drag || drag.id !== e.pointerId) return;
    var tg = dragTarget(), k = drag.k; drag = null;
    if (tg) place(k, tg.gx, tg.gy); else { tray[k].age = 0; A.sfx('wall'); }
  });
  stage.addEventListener('pointercancel', function () { drag = null; });

  var pEl = {};
  var S = new A.Shell({
    id: 'blocks', W: W, H: H, land: [820, 600], onResize: geo, bloom: 0, init: demo, reset: reset, update: update, idle: function (dt) { fx.update(dt); tick(dt); }, render: render,
    keydown: function (e) {
      var k = e.key;
      if (k === 'z' || k === 'Z' || k === 'u' || k === 'U') { doUndo(); return; }
      if (dyingT > 0) return;
      kbd = true;
      if (k === '1' || k === '2' || k === '3') { var s = +k - 1; if (!tray[s].used) cursor.sel = s; }
      else if (k === 'ArrowLeft' || k === 'a') cursor.x--;
      else if (k === 'ArrowRight' || k === 'd') cursor.x++;
      else if (k === 'ArrowUp' || k === 'w') cursor.y--;
      else if (k === 'ArrowDown' || k === 's') cursor.y++;
      else if (k === ' ' || k === 'Enter') { if (!place(cursor.sel, cursor.x, cursor.y)) A.sfx('wall'); }
      else if (k === 'Tab') { e.preventDefault(); for (var j = 1; j <= 3; j++) { var n = (cursor.sel + j) % 3; if (!tray[n].used) { cursor.sel = n; break; } } }
    }
  });
  // 가로 화면: 점수판을 오른쪽 패널로 (게임판 위 점수판은 가로에서 숨김)
  document.querySelector('.g-hud').setAttribute('data-land-hide', '');
  S.panelSlot.innerHTML = '<div class="g-card gp-stats"><div><span>SCORE</span><b id="pkScore">0</b></div><div><span>LEVEL</span><b id="pkLines">1</b></div><div><span>COMBO</span><b id="pkCombo">0</b></div><div><span>별 모으기</span><b id="pkStar">0/3</b></div></div>' +
    '<button class="gp-btn main" id="pkUndo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/></svg>한 수 되돌리기 <span class="cnt" id="pkUndoN">1</span></button>';
  pEl = { score: document.getElementById('pkScore'), lines: document.getElementById('pkLines'), combo: document.getElementById('pkCombo'), star: document.getElementById('pkStar'), undo: document.getElementById('pkUndoN') };
  document.getElementById('pkUndo').addEventListener('click', doUndo);
  if (S.state === 'playing') hud();
})();
