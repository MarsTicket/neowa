(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960, N = 8, CS = 58, GX = (540 - 8 * 58) / 2, GY = 140;
  var SLOT_X = [95, 270, 445], SLOT_Y = [790, 790, 790], SBW = 80, SBH = 90, TS = 0.5, land = false;
  // 화면 배치: 세로는 540x960(판 위, 조각 3개 아래), 가로는 820x600(판 왼쪽, 조각 3개 오른쪽 세로 줄)
  function geo(sh) {
    land = !!(sh && sh.land); W = sh ? sh.W : 540; H = sh ? sh.H : 960;
    if (land) { CS = 66; GX = 36; GY = 36; SLOT_X = [712, 712, 712]; SLOT_Y = [112, 300, 488]; SBW = 92; SBH = 86; }
    else { CS = 58; GX = (540 - 8 * 58) / 2; GY = 140; SLOT_X = [95, 270, 445]; SLOT_Y = [790, 790, 790]; SBW = 80; SBH = 90; }
  }
  var fx = new A.FX();
  var grid, tray, score, lines, streak, drag = null, cursor = { x: 3, y: 3, sel: 0 }, kbd = false, clearing = [], pops = [], dyingT = 0, maxStreak = 0, streakLife = 0;
  var COLORS = ['#5ee7ff', '#7dff9b', '#ffb547', '#ff7aa8', '#b48cff', '#ffe066', '#ff7a45', '#7aa2ff'];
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
  var WEIGHT = [3, 3, 3, 3, 3, 2, 2, 1, 1, 3, 1, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1];
  function randPiece() {
    var tot = 0, i; for (i = 0; i < WEIGHT.length; i++) tot += WEIGHT[i];
    var r = Math.random() * tot; for (i = 0; i < WEIGHT.length; i++) { r -= WEIGHT[i]; if (r <= 0) break; }
    var cells = SHAPES[Math.min(i, SHAPES.length - 1)], w = 0, h = 0;
    cells.forEach(function (c) { w = Math.max(w, c[0] + 1); h = Math.max(h, c[1] + 1); });
    return { cells: cells, w: w, h: h, c: A.pick(COLORS), used: false };
  }
  // 새 조각 3개: 판이 비좁아도 적어도 하나는 놓을 수 있게 몇 번 다시 뽑음 (운으로만 끝나는 판 줄이기)
  function refill() {
    for (var tries = 0; tries < 25; tries++) {
      tray = [randPiece(), randPiece(), randPiece()];
      if (!grid || canFit(tray[0]) || canFit(tray[1]) || canFit(tray[2])) return;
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
  // 되돌리기: 판마다 1번으로 시작, 1000점마다 +1 (최대 3). 바로 앞 한 수만 되돌림
  var undos = 1, undoUsed = 0, nextUndoAt = 1000, hist = null;
  var tut = A.get('neowa_blocks_tut', '') !== '1';
  function tutDone() { if (tut) { tut = false; A.set('neowa_blocks_tut', '1'); } }
  var UB = { w: 200, h: 46 }; // 세로 화면 캔버스 안 되돌리기 버튼 (판과 조각 줄 사이)
  function ubY() { return GY + N * CS + 22; }
  function onUndoBtn(p) { return !land && Math.abs(p.x - W / 2) < UB.w / 2 && p.y > ubY() && p.y < ubY() + UB.h; }
  function snapshot() {
    return { grid: grid.map(function (r) { return r.slice(); }), tray: tray.map(function (q) { return { cells: q.cells, w: q.w, h: q.h, c: q.c, used: q.used }; }),
      score: score, lines: lines, streak: streak, streakLife: streakLife, maxStreak: maxStreak };
  }
  function doUndo() {
    if (S.state !== 'playing') return;
    if (!hist || undos <= 0) { A.sfx('wall'); if (undos <= 0) fx.text(W / 2, land ? H / 2 : ubY() - 10, '되돌리기가 없어요', '#ff7aa8', 18); return; }
    grid = hist.grid; tray = hist.tray; score = hist.score; lines = hist.lines; streak = hist.streak; streakLife = hist.streakLife; maxStreak = hist.maxStreak;
    hist = null; undos--; undoUsed++; dyingT = 0; clearing = []; pops = []; drag = null;
    for (var s2 = 0; s2 < 3; s2++) if (!tray[s2].used) { cursor.sel = s2; break; }
    A.sfx('turn', 0.8); fx.text(W / 2, land ? H / 2 : ubY() - 10, '한 수 되돌림', '#9fe8ff', 20); hud();
  }
  function place(k, gx, gy) {
    var p = tray[k]; if (!p || p.used || !fits(p, gx, gy)) return false;
    hist = snapshot(); tutDone();
    var wc = wouldClear(p, gx, gy);
    p.cells.forEach(function (c) { grid[gy + c[1]][gx + c[0]] = p.c; pops.push({ x: gx + c[0], y: gy + c[1], t: 0 }); });
    p.used = true; score += p.cells.length; A.sfx('place', 1 + Math.min(p.cells.length, 9) * 0.02);
    var n = wc.rows.length + wc.cols.length;
    if (n) {
      streak++; streakLife = 3; maxStreak = Math.max(maxStreak, streak); lines += n;
      var pts = n * n * 10 + (streak - 1) * 10 * n; score += pts;
      var cells = {};
      wc.rows.forEach(function (r) { for (var x = 0; x < N; x++) cells[x + ',' + r] = 1; });
      wc.cols.forEach(function (cc) { for (var y = 0; y < N; y++) cells[cc + ',' + y] = 1; });
      Object.keys(cells).forEach(function (key, idx) {
        var xy = key.split(',').map(Number), col = grid[xy[1]][xy[0]];
        clearing.push({ x: xy[0], y: xy[1], c: col, t: -idx * 0.012 });
        grid[xy[1]][xy[0]] = 0;
      });
      var cx = GX + (gx + p.w / 2) * CS, cy = GY + (gy + p.h / 2) * CS;
      fx.text(cx, cy - 30, (n > 1 ? n + '줄! ' : '') + '+' + pts, n > 1 ? '#ffd166' : '#fff', n > 1 ? 26 : 20);
      if (streak > 1) fx.text(cx, cy + 4, 'COMBO ×' + streak, '#7aa2ff', 18);
      fx.shake(3 + n * 2, 0.25); A.sfx('line', 1 + Math.min(streak, 12) * 0.05); if (n > 1) A.sfx('gold'); if (streak > 1) A.sfx('combo', 1 + Math.min(streak, 12) * 0.05); A.vibrate(n > 1 ? [20, 30, 20] : 15);
      if (grid.every(function (r) { return r.every(function (v) { return !v; }); })) { score += 300; S.banner('판 비우기!', '+300'); A.sfx('win'); }
    } else if (streak > 0) { streakLife--; if (streakLife <= 0) { streak = 0; } } // 콤보는 3번 놓는 동안 유지
    if (tray.every(function (q) { return q.used; })) refill();
    while (score >= nextUndoAt) { nextUndoAt += 1000; if (undos < 3) { undos++; fx.text(W / 2, land ? 60 : ubY() - 10, '되돌리기 +1', '#9fe8ff', 20); A.sfx('power'); } }
    if (!canPlaceAny()) {
      // 되돌리기가 남아 있으면 4초 동안 살릴 기회를 줌
      dyingT = undos > 0 ? 4 : 1.2; A.sfx('hurt'); fx.shake(6, 0.3);
      fx.text(GX + N * CS / 2, land ? GY + N * CS / 2 : SLOT_Y[0] - 130, undos > 0 ? '놓을 곳이 없어요 · 되돌리기로 살리기!' : '놓을 곳이 없어요', '#ff7aa8', undos > 0 ? 20 : 24);
    }
    // 키보드 선택을 남은 조각으로
    if (tray[cursor.sel].used) for (var s = 0; s < 3; s++) if (!tray[s].used) { cursor.sel = s; break; }
    hud(); return true;
  }
  function reset() {
    grid = []; for (var y = 0; y < N; y++) { grid.push([]); for (var x = 0; x < N; x++) grid[y].push(0); }
    refill(); score = 0; lines = 0; streak = 0; maxStreak = 0; streakLife = 0; undos = 1; undoUsed = 0; nextUndoAt = 1000; hist = null; clearing = []; pops = []; dyingT = 0; drag = null; cursor = { x: 3, y: 3, sel: 0 };
    fx.clear(); hud();
  }
  function update(dt) {
    fx.update(dt);
    for (var i = clearing.length - 1; i >= 0; i--) {
      var c = clearing[i]; c.t += dt;
      if (c.t > 0 && !c.burst) { c.burst = true; fx.burst(GX + c.x * CS + CS / 2, GY + c.y * CS + CS / 2, c.c, 6, 220, 0.5, 3); }
      if (c.t > 0.35) clearing.splice(i, 1);
    }
    for (i = pops.length - 1; i >= 0; i--) { pops[i].t += dt; if (pops[i].t > 0.2) pops.splice(i, 1); }
    if (dyingT > 0) { dyingT -= dt; if (dyingT <= 0) S.gameOver(score, [['지운 줄', String(lines)], ['최대 콤보', String(maxStreak)], ['되돌리기', String(undoUsed)]]); }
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
  function cellSpr(col) {
    return A.sprite('bc' + col, CS, CS, function (x) {
      var g = x.createLinearGradient(0, 0, 0, CS); g.addColorStop(0, col); g.addColorStop(1, A.hexA(col, 0.6));
      x.fillStyle = g; A.rr(x, 3, 3, CS - 6, CS - 6, 9); x.fill();
      drawPattern(x, PATTERNS[COLORS.indexOf(col)] || 'dots');
      x.fillStyle = 'rgba(255,255,255,.45)'; A.rr(x, 8, 7, CS - 16, 6, 3); x.fill();
      x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1.5; A.rr(x, 3.5, 3.5, CS - 7, CS - 7, 9); x.stroke();
    });
  }
  // 판 뒤 은은한 네온 격자 질감: 판 중심 광택 + 판 격자선을 옅게 (타일 가독성 유지)
  function boardSpr() {
    return A.sprite('bbg' + W + 'x' + H + 'c' + CS, W, H, function (x) {
      var bx = GX + N * CS / 2, by = GY + N * CS / 2, i;
      var rg = x.createRadialGradient(bx, by, 0, bx, by, N * CS * 0.75);
      rg.addColorStop(0, 'rgba(122,162,255,.10)'); rg.addColorStop(1, 'rgba(122,162,255,0)');
      x.fillStyle = rg; x.fillRect(0, 0, W, H);
      x.strokeStyle = 'rgba(122,162,255,.07)'; x.lineWidth = 1;
      for (i = 0; i <= N; i++) {
        x.beginPath(); x.moveTo(GX + i * CS, GY - 10); x.lineTo(GX + i * CS, GY + N * CS + 10); x.stroke();
        x.beginPath(); x.moveTo(GX - 10, GY + i * CS); x.lineTo(GX + N * CS + 10, GY + i * CS); x.stroke();
      }
    });
  }
  function drawPiece(c, p, x, y, s, alpha) {
    c.globalAlpha = alpha == null ? 1 : alpha;
    p.cells.forEach(function (q) { c.drawImage(cellSpr(p.c), x + q[0] * CS * s, y + q[1] * CS * s, CS * s, CS * s); });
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
  function render(c) {
    var o = fx.offset(), t = S.time;
    c.save(); c.translate(o[0], o[1]);
    var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#070b1c'); g.addColorStop(1, '#0d0820'); c.fillStyle = g; c.fillRect(-10, -10, W + 20, H + 20);
    c.drawImage(boardSpr(), 0, 0, W, H);
    // 판
    c.fillStyle = 'rgba(122,162,255,.08)'; A.rr(c, GX - 10, GY - 10, N * CS + 20, N * CS + 20, 18); c.fill();
    c.strokeStyle = 'rgba(122,162,255,.35)'; c.lineWidth = 2; c.stroke();
    var gr = grid || [];
    var tgt = dragTarget(), hl = null, ghost = null;
    if (tgt) { ghost = { p: tray[drag.k], gx: tgt.gx, gy: tgt.gy }; }
    else if (kbd && tray && S.state === 'playing' && !tray[cursor.sel].used) { var kp = tray[cursor.sel]; cursor.x = A.clamp(cursor.x, 0, N - kp.w); cursor.y = A.clamp(cursor.y, 0, N - kp.h); ghost = { p: kp, gx: cursor.x, gy: cursor.y, bad: !fits(kp, cursor.x, cursor.y) }; }
    if (ghost && !ghost.bad) hl = wouldClear(ghost.p, ghost.gx, ghost.gy);
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
      var px = GX + x * CS, py = GY + y * CS, v = gr[y] && gr[y][x];
      var lit = hl && (hl.rows.indexOf(y) >= 0 || hl.cols.indexOf(x) >= 0);
      c.fillStyle = lit ? 'rgba(255,209,102,.18)' : 'rgba(255,255,255,.035)'; A.rr(c, px + 3, py + 3, CS - 6, CS - 6, 9); c.fill();
      if (v) {
        var pp = null; for (var k = 0; k < pops.length; k++) if (pops[k].x === x && pops[k].y === y) pp = pops[k];
        var s = pp ? 0.8 + pp.t : 1;
        c.drawImage(cellSpr(v), px + CS * (1 - s) / 2, py + CS * (1 - s) / 2, CS * s, CS * s);
        if (lit) { c.fillStyle = 'rgba(255,255,255,' + (0.25 + Math.sin(t * 10) * 0.15) + ')'; A.rr(c, px + 3, py + 3, CS - 6, CS - 6, 9); c.fill(); }
      }
    }
    for (var i = 0; i < clearing.length; i++) {
      var cl = clearing[i], k2 = Math.max(0, cl.t) / 0.35, sz = CS * (1 - k2);
      c.globalAlpha = 1 - k2; c.drawImage(cellSpr(cl.c), GX + cl.x * CS + (CS - sz) / 2, GY + cl.y * CS + (CS - sz) / 2, sz, sz); c.globalAlpha = 1;
    }
    if (ghost) {
      if (ghost.bad) { c.globalAlpha = 0.3; ghost.p.cells.forEach(function (q) { c.fillStyle = '#ff4d6d'; A.rr(c, GX + (ghost.gx + q[0]) * CS + 3, GY + (ghost.gy + q[1]) * CS + 3, CS - 6, CS - 6, 9); c.fill(); }); c.globalAlpha = 1; }
      else drawPiece(c, ghost.p, GX + ghost.gx * CS, GY + ghost.gy * CS, 1, 0.35);
    }
    // 조각 받침
    if (tray) {
      for (i = 0; i < 3; i++) { c.fillStyle = 'rgba(255,255,255,.03)'; A.rr(c, SLOT_X[i] - SBW, SLOT_Y[i] - SBH, SBW * 2, SBH * 2, 16); c.fill(); }
      for (i = 0; i < 3; i++) {
        var p = tray[i]; if (kbd && i === cursor.sel && S.state === 'playing') { c.strokeStyle = 'rgba(122,162,255,.7)'; c.lineWidth = 2; A.rr(c, SLOT_X[i] - SBW, SLOT_Y[i] - SBH, SBW * 2, SBH * 2, 16); c.stroke(); }
        if (p.used || (drag && drag.k === i)) continue;
        var ok = !grid || canFit(p);
        drawPiece(c, p, SLOT_X[i] - p.w * CS * TS / 2, SLOT_Y[i] - p.h * CS * TS / 2, TS, ok ? 1 : 0.3);
        if (kbd) { c.fillStyle = 'rgba(255,255,255,.4)'; c.font = '700 14px "Chakra Petch",system-ui'; c.textAlign = 'center'; c.fillText(String(i + 1), land ? SLOT_X[i] - SBW + 14 : SLOT_X[i], land ? SLOT_Y[i] - SBH + 22 : SLOT_Y[i] + 80); }
      }
      if (drag) drawPiece(c, tray[drag.k], drag.x - tray[drag.k].w * CS / 2, drag.y - tray[drag.k].h * CS / 2, 1, 0.95);
    } else {
      [[0, '#5ee7ff', 2], [4, '#ff7aa8', 9], [6, '#ffe066', 13]].forEach(function (d, j) { drawPiece(c, { cells: SHAPES[d[2]], c: d[1] }, SLOT_X[j] - 30, SLOT_Y[j] - 30, TS); });
    }
    if (tray && !land && S.state === 'playing') {
      var by = ubY(), on = undos > 0 && hist, pulse = dyingT > 0 && undos > 0 ? 0.5 + Math.sin(t * 10) * 0.5 : 0;
      c.save(); c.globalAlpha = on ? 1 : 0.4;
      c.fillStyle = pulse ? 'rgba(122,162,255,' + (0.25 + pulse * 0.35) + ')' : 'rgba(122,162,255,.14)'; A.rr(c, W / 2 - UB.w / 2, by, UB.w, UB.h, 23); c.fill();
      c.strokeStyle = 'rgba(122,162,255,.6)'; c.lineWidth = 2; c.stroke();
      c.fillStyle = '#fff'; c.font = '700 17px "Pretendard Variable",system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('↶ 되돌리기 ' + undos + (kbd ? '  (Z)' : ''), W / 2, by + UB.h / 2 + 1); c.restore();
    }
    if (tut && tray && S.state === 'playing' && !drag) {
      // 조각 → 판 방향 안내 (첫 조각을 놓으면 사라짐)
      var touch = document.body.classList.contains('touch'), msg = touch || !kbd ? '조각을 끌어서 판에 놓으세요' : '1·2·3 고르고 방향키, Space로 놓기';
      var mx = land ? GX + N * CS / 2 : W / 2, my = land ? GY + N * CS / 2 : GY + N * CS / 2;
      c.save(); c.font = '700 19px "Pretendard Variable",system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle';
      var tw = c.measureText(msg).width + 40; c.fillStyle = 'rgba(6,10,30,.9)'; A.rr(c, mx - tw / 2, my - 23, tw, 46, 23); c.fill();
      c.strokeStyle = '#7aa2ff'; c.lineWidth = 2; c.globalAlpha = 0.6 + Math.sin(t * 5) * 0.4; c.stroke(); c.globalAlpha = 1; c.fillStyle = '#fff'; c.fillText(msg, mx, my + 1);
      var k3 = (t * 0.8) % 1, sx0 = SLOT_X[0], sy0 = SLOT_Y[0], ex = GX + 2.5 * CS, ey = GY + 5.5 * CS;
      c.globalAlpha = 1 - k3; c.fillStyle = '#7aa2ff'; c.beginPath(); c.arc(A.lerp(sx0, ex, k3), A.lerp(sy0, ey, k3), 14, 0, Math.PI * 2); c.fill(); c.restore();
    }
    fx.draw(c);
    c.restore(); fx.drawFlash(c, W, H);
  }
  function canFit(p) { for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) if (fits(p, x, y)) return true; return false; }
  function hud() {
    document.getElementById('hA').textContent = A.fmt(score);
    document.getElementById('hB').textContent = lines;
    document.getElementById('hC').textContent = streak;
    document.getElementById('hMult').textContent = streak > 1 ? 'COMBO ×' + streak : '';
    if (pEl.score) { pEl.score.textContent = A.fmt(score); pEl.lines.textContent = lines; pEl.combo.textContent = streak > 1 ? '×' + streak : '0'; pEl.undo.textContent = undos; }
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
    if (tg) place(k, tg.gx, tg.gy); else A.sfx('wall');
  });
  stage.addEventListener('pointercancel', function () { drag = null; });

  var pEl = {};
  var S = new A.Shell({
    id: 'blocks', W: W, H: H, land: [820, 600], onResize: geo, reset: reset, update: update, idle: function (dt) { fx.update(dt); update0(dt); }, render: render,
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
  S.panelSlot.innerHTML = '<div class="g-card gp-stats"><div><span>SCORE</span><b id="pkScore">0</b></div><div><span>LINES</span><b id="pkLines">0</b></div><div><span>COMBO</span><b id="pkCombo">0</b></div></div>' +
    '<button class="gp-btn main" id="pkUndo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/></svg>한 수 되돌리기 <span class="cnt" id="pkUndoN">1</span></button>';
  pEl = { score: document.getElementById('pkScore'), lines: document.getElementById('pkLines'), combo: document.getElementById('pkCombo'), undo: document.getElementById('pkUndoN') };
  document.getElementById('pkUndo').addEventListener('click', doUndo);
  if (score != null) hud();
  function update0(dt) { for (var i = clearing.length - 1; i >= 0; i--) { clearing[i].t += dt; if (clearing[i].t > 0.35) clearing.splice(i, 1); } }
})();
