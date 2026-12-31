(function () {
  'use strict';
  // 떨어지는 블록: 10x20 판, 4칸 블록 7종. 줄을 채우면 지워짐. 위까지 차면 끝.
  var A = Arcade, W = 540, H = 960;
  var COLS = 10, ROWS = 22, HID = 2;            // 위 2줄은 숨은 줄(블록이 나오는 자리)
  var CS = 36, GX = 16, GY = 90;                 // 칸 크기, 판 위치 (보이는 20줄 = 720px)
  var SX = GX + COLS * CS + 14, SW = W - SX - 14; // 오른쪽 정보 칸
  var fx = new A.FX();
  // 보관 칸에만 접근 가능한 실제 버튼을 겹칩니다. 표시는 판 크기에 따라 함께 움직입니다.
  (function () { var s = document.createElement('style'); s.textContent = ".fall-hold{position:absolute;z-index:3;display:none;border:0;padding:0;min-height:44px;min-width:44px;border-radius:8px;background:none;color:#33475c;cursor:pointer;touch-action:manipulation;box-shadow:inset 0 0 0 1px rgba(255,255,255,.45);font-size:11px}.fall-hold b,.fall-hold small{position:absolute;left:0;right:0;display:grid;place-items:center;font-size:inherit;line-height:1;font-weight:800}.fall-hold b{top:2%;height:21%;color:#33475c}.fall-hold small{bottom:2%;height:20%;color:#fff;text-shadow:0 1px 2px #223344}.fall-hold[aria-disabled=true] small{color:#d8dce1}.fall-hold:active[aria-disabled=false]{box-shadow:inset 0 0 0 3px #ffd45e}.fall-hold:focus-visible{outline:3px solid #ffd45e;outline-offset:1px}body[data-state=playing] .fall-hold{display:block}@supports(font-size:1cqw){.fall-hold{font-size:clamp(9px,2.65cqw,15px)}}"; document.head.appendChild(s); })();
  // 시작 레벨 선택 (시작 화면 버튼, neowa_fall_diff = 0/1/2 → 레벨 1/5/10)
  var START = [1, 5, 10], diff = +A.get('neowa_fall_diff', '0') || 0, startLv = 1;
  // 첫 판 안내: 블록 3개를 놓을 때까지 조작법 말풍선 (본 뒤 neowa_fall_tut = 1)
  var tut = A.get('neowa_fall_tut', '') !== '1', tutN = 0, tutT = 0;

  // 다른 낙하 블록 게임의 색 배치와 겹치지 않게 정함
  // 블록 7종 (n = 회전 상자 크기). 칸 하나가 항구의 화물 상자. 판(grid)에는 색 번호 1~7, 보물 상자는 +10, 끝난 뒤 식은 상자는 9
  var TYPES = [
    { n: 4, c: '#d9503a', cells: [[0, 1], [1, 1], [2, 1], [3, 1]] },
    { n: 2, c: '#2f9c94', cells: [[0, 0], [1, 0], [0, 1], [1, 1]] },
    { n: 3, c: '#e9a92f', cells: [[1, 0], [0, 1], [1, 1], [2, 1]] },
    { n: 3, c: '#8f6cb0', cells: [[1, 0], [2, 0], [0, 1], [1, 1]] },
    { n: 3, c: '#e8e0cc', cells: [[0, 0], [1, 0], [1, 1], [2, 1]] },
    { n: 3, c: '#5fa552', cells: [[0, 0], [0, 1], [1, 1], [2, 1]] },
    { n: 3, c: '#3f86c4', cells: [[2, 0], [0, 1], [1, 1], [2, 1]] }
  ];
  // 회전 상태 미리 계산: ROT[종류][0~3] = 칸 목록
  var ROT = TYPES.map(function (T) {
    var out = [T.cells], cur = T.cells;
    for (var r = 1; r < 4; r++) {
      cur = cur.map(function (p) { return [T.n - 1 - p[1], p[0]]; });
      out.push(cur);
    }
    return out;
  });
  // 회전이 막히면 이 순서로 밀어 보기 (벽 차기)
  var KICKS = [[0, 0], [-1, 0], [1, 0], [0, -1], [-2, 0], [2, 0], [-1, -1], [1, -1]];

  var COL = TYPES.map(function (t) { return t.c; }), SIZE = TYPES.map(function (t) { return t.n; });
  var ev = [], chests = 0, chestSum = 0, sinceChest = 0, dropT = 0, dropY = 0, dropN = 0;
  // 3D 그림 (assets/arcade/3d/fall.js). 켜지지 않으면 아래 2D 그림으로 그대로 할 수 있음
  var G3 = { draw: function () { return false; } };
  (function () { var s = document.createElement('script'); s.src = '../assets/arcade/3d/tablekit.js?v=6'; s.onload = function () { A.popText(fx); A.table3D('fall', view, function (h) { G3 = h; }, 2); }; document.head.appendChild(s); })();
  function on3() { return !!G3.on; }
  function colorOf(v) { return v % 10 === 9 ? '#6f7780' : COL[v % 10 - 1]; }
  var grid, cur, bag, queue, holdT, canHold, score, lines, level, combo, maxCombo, b2b, quads;
  var fallT, lockT, lockResets, clearRows, clearT, dyingT, dieRow, pops, lastHud;
  var heldDir = 0, dasT = 0, arrT = 0, keySoft = false, keyL = false, keyR = false;
  var ptrs = {};

  function emptyRow() { var r = []; for (var x = 0; x < COLS; x++) r.push(0); return r; }
  function newGrid() { var g = []; for (var y = 0; y < ROWS; y++) g.push(emptyRow()); return g; }
  function fill7() {
    var b = [0, 1, 2, 3, 4, 5, 6];
    for (var i = b.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = b[i]; b[i] = b[j]; b[j] = t; }
    return b;
  }
  function nextType() { if (!bag.length) bag = fill7(); return bag.shift(); }
  function fits(t, r, x, y) {
    var cs = ROT[t][r];
    for (var i = 0; i < 4; i++) {
      var gx = x + cs[i][0], gy = y + cs[i][1];
      if (gx < 0 || gx >= COLS || gy >= ROWS) return false;
      if (gy >= 0 && grid[gy][gx]) return false;
    }
    return true;
  }
  function gravity() { return Math.max(0.04, 0.85 * Math.pow(0.82, level - 1)); }

  function spawn(t) {
    var n = TYPES[t].n;
    // 보물 상자: 보통 조각 6~10개에 하나씩 섞여 나옴
    var star = -1; if (++sinceChest > 5 && Math.random() < 0.25) { star = A.irand(0, 3); sinceChest = 0; }
    cur = { t: t, r: 0, x: Math.floor((COLS - n) / 2), y: 1, low: 1, star: star };
    if (!fits(cur.t, cur.r, cur.x, cur.y)) {
      cur.y = 0;
      if (!fits(cur.t, cur.r, cur.x, cur.y)) { die(); return; }
    }
    fallT = 0; lockT = 0; lockResets = 0;
  }
  function spawnNext() { spawn(queue.shift()); queue.push(nextType()); canHold = true; }

  function grounded() { return !fits(cur.t, cur.r, cur.x, cur.y + 1); }
  function afterMove() { if (grounded() && lockResets < 15) { lockT = 0; lockResets++; } }
  function move(d) {
    if (!cur || clearT > 0 || dyingT > 0) return false;
    if (fits(cur.t, cur.r, cur.x + d, cur.y)) { cur.x += d; A.sfx('tick', 1.3); afterMove(); return true; }
    return false;
  }
  function rotate(dir) {
    if (!cur || clearT > 0 || dyingT > 0) return;
    var nr = (cur.r + (dir > 0 ? 1 : 3)) % 4;
    for (var i = 0; i < KICKS.length; i++) {
      var k = KICKS[i], dx = k[0], dy = k[1];
      if (cur.t === 0 && Math.abs(dx) === 1 && i >= 4) dx *= 2; // 긴 막대는 2칸까지
      if (fits(cur.t, nr, cur.x + dx, cur.y + dy)) {
        cur.r = nr; cur.x += dx; cur.y += dy; A.sfx('turn', 1.2);
        if (dy < 0) lockResets++; // 위로 튕긴 회전도 버티기 횟수에 셈
        afterMove(); return;
      }
    }
    A.sfx('wall', 1.4);
  }
  function softStep() {
    if (fits(cur.t, cur.r, cur.x, cur.y + 1)) { cur.y++; score += 1; fallT = 0; return true; }
    return false;
  }
  function hardDrop() {
    if (!cur || clearT > 0 || dyingT > 0) return;
    var d = 0;
    while (fits(cur.t, cur.r, cur.x, cur.y + 1)) { cur.y++; d++; }
    score += d * 2;
    if (!on3()) {
      var cs = ROT[cur.t][cur.r], col = COL[cur.t];
      for (var i = 0; i < 4; i++) {
        var px = GX + (cur.x + cs[i][0]) * CS + CS / 2, py = GY + (cur.y + cs[i][1] - HID) * CS;
        for (var j = 0; j < 3; j++) fx.spark(px + A.rand(-12, 12), py - A.rand(0, Math.min(d, 6) * CS), col, 0, -A.rand(40, 160), 0.35, 2.5);
      }
    }
    fx.shake(d > 4 ? 4 : 2, 0.12); A.sfx('drop', d > 4 ? 0.9 : 1.2); A.vibrate(12);
    lockPiece(true);
  }
  function doHold() {
    if (!cur || !canHold || clearT > 0 || dyingT > 0) { A.sfx('wall', 1.4); return; }
    var t = cur.t, st = cur.star;
    if (holdT < 0) { holdT = t; spawnNext(); }
    else { var h = holdT; holdT = t; spawn(h); }
    if (cur && st >= 0) cur.star = st; // 보물은 보관해도 사라지지 않음
    canHold = false; A.sfx('select', 0.9);
  }

  function lockPiece(hard) {
    var cs = ROT[cur.t][cur.r], top = ROWS, at = [];
    for (var i = 0; i < 4; i++) {
      var gx = cur.x + cs[i][0], gy = cur.y + cs[i][1];
      if (gy >= 0) { grid[gy][gx] = cur.t + 1 + (cur.star === i ? 10 : 0); pops.push({ x: gx, y: gy, t: 0 }); at.push([gx, gy]); }
      top = Math.min(top, gy);
    }
    ev.push({ k: 'lock', cells: at, hard: !!hard });
    cur = null; A.sfx('land', 1.1);
    if (tut && ++tutN >= 3) { tut = false; A.set('neowa_fall_tut', '1'); }
    // 꽉 찬 줄 찾기
    var full = [];
    for (var y = 0; y < ROWS; y++) if (grid[y].every(Boolean)) full.push(y);
    if (full.length) { startClear(full); return; }
    combo = 0;
    if (top < HID) { die(); return; }   // 숨은 줄에 걸쳐 놓이면 끝
    spawnNext();
  }

  function startClear(rows) {
    var n = rows.length;
    combo++; maxCombo = Math.max(maxCombo, combo);
    var base = [0, 100, 300, 500, 800][n] * level, pts = base;
    var isQuad = n === 4;
    if (isQuad && b2b) pts = Math.round(pts * 1.5);
    b2b = isQuad; if (isQuad) quads++;
    if (combo > 1) pts += 50 * (combo - 1) * level;
    score += pts; dropY = Math.max.apply(null, rows); dropN = n;
    clearRows = rows; clearT = 0.34;
    var midY = GY + (rows[0] + n / 2 - HID) * CS, cx = GX + COLS * CS / 2;
    var gone = [], got = 0;
    rows.forEach(function (r) {
      for (var x = 0; x < COLS; x++) {
        var v = grid[r][x]; gone.push([x, r, v]);
        if (v >= 10) { got++; ev.push({ k: 'chest', x: GX + (x + 0.5) * CS, y: GY + (r - HID + 0.5) * CS }); }
        if (!on3()) fx.burst(GX + x * CS + CS / 2, GY + (r - HID) * CS + CS / 2, colorOf(v), 3, 200, 0.5, 3);
      }
    });
    ev.push({ k: 'clear', n: n, rows: rows, cells: gone, x: cx, y: midY });
    if (got) { chests += got; chestSum += got; var cp = 200 * got * level * (n > 1 ? 2 : 1); score += cp; A.sfx('coin'); fx.text(cx, midY + 56, '보물 +' + A.fmt(cp), '#ffd45e', 20); }
    var label = ['', '', '2줄! ', '3줄! ', '4줄! '][n] + '+' + A.fmt(pts);
    fx.text(cx, midY - 10, label, n >= 2 ? '#ffd166' : '#fff', n === 4 ? 34 : n >= 2 ? 26 : 20);
    if (combo > 1) fx.text(cx, midY + 26, '콤보 ×' + combo, '#ffe9c2', 22);
    if (isQuad) {
      fx.shake(12, 0.45); if (!on3()) { fx.flashIt('#ffe2a0', 0.35); fx.ring(cx, midY, '#ffd166', 220, 0.6); } else if (S.slow) S.slow(0.3, 0.14);
      A.sfx('bigboom'); A.sfx('line', 1.3); A.vibrate([30, 40, 30]);
    } else {
      fx.shake(3 + n * 2, 0.25); A.sfx('line', 1 + n * 0.08); if (combo > 1) A.sfx('combo', 1 + Math.min(combo, 12) * 0.05); A.vibrate(n >= 2 ? [20, 30, 20] : 15);
    }
    hud();
  }
  function finishClear() {
    var n = clearRows.length, rows = clearRows.slice().sort(function (a, b) { return b - a; });
    rows.forEach(function (r) { grid.splice(r, 1); });
    for (var i = 0; i < n; i++) grid.unshift(emptyRow());
    clearRows = []; dropT = 1;
    var oldLv = level;
    lines += n; level = startLv + Math.floor(lines / 10);
    if (grid.every(function (r) { return r.every(function (v) { return !v; }); })) {
      var bonus = 2000 * level; score += bonus;
      S.banner('부두 비우기!', '+' + A.fmt(bonus)); A.sfx('record');
    } else if (level > oldLv) {
      S.banner('레벨 ' + level, '더 빨라집니다'); A.sfx('level');
    }
    if (chests >= 3) { chests -= 3; crane(); }
    hud(); spawnNext();
  }
  // 보물 상자 3개를 모으면 기중기가 맨 아래 2줄을 들어 냄 (위기 탈출)
  function crane() {
    var gone = [], y, x;
    for (y = ROWS - 2; y < ROWS; y++) for (x = 0; x < COLS; x++) if (grid[y][x]) { gone.push([x, y, grid[y][x]]); if (!on3()) fx.burst(GX + (x + 0.5) * CS, GY + (y - HID + 0.5) * CS, colorOf(grid[y][x]), 3, 220, 0.5, 3); }
    if (!gone.length) return;
    grid.splice(ROWS - 2, 2); grid.unshift(emptyRow(), emptyRow()); dropT = 1; dropY = ROWS - 1; dropN = 2;
    score += 100 * level; ev.push({ k: 'lift', cells: gone });
    fx.text(GX + COLS * CS / 2, GY + 560, '기중기 출동! 맨 아래 2줄 정리', '#ffd45e', 22); A.sfx('power'); A.sfx('whoosh', 0.7); A.vibrate([20, 40, 20]);
  }

  function die() {
    if (dyingT > 0) return;
    cur = null; dyingT = 1.2; dieRow = ROWS - 1; heldDir = 0;
    ev.push({ k: 'die' }); fx.shake(10, 0.4); fx.flashIt('#c23a24', 0.4); A.sfx('hurt'); A.vibrate([40, 40, 80]);
  }

  function reset() {
    grid = newGrid(); bag = []; queue = [nextType(), nextType(), nextType()];
    startLv = START[diff] || 1; tutT = 0; ev = [{ k: 'reset' }]; chests = 0; chestSum = 0; sinceChest = 0; dropT = 0;
    holdT = -1; canHold = true; score = 0; lines = 0; level = startLv; combo = 0; maxCombo = 0; b2b = false; quads = 0;
    clearRows = []; clearT = 0; dyingT = 0; pops = []; lastHud = '';
    heldDir = 0; dasT = 0; arrT = 0; keySoft = false; keyL = keyR = false; ptrs = {};
    fx.clear(); spawnNext(); hud();
  }

  function update(dt) {
    fx.update(dt);
    for (var i = pops.length - 1; i >= 0; i--) { pops[i].t += dt; if (pops[i].t > 0.24) pops.splice(i, 1); }
    if (dropT > 0) dropT = Math.max(0, dropT - dt * 5); if (!on3()) ev.length = 0;
    if (dyingT > 0) {
      dyingT -= dt;
      // 아래 줄부터 회색으로 바뀌는 연출
      var target = Math.floor(ROWS - 1 - (1.2 - dyingT) / 0.9 * ROWS);
      while (dieRow > target && dieRow >= 0) {
        for (var x = 0; x < COLS; x++) if (grid[dieRow][x]) grid[dieRow][x] = 9;
        dieRow--;
      }
      if (dyingT <= 0) S.gameOver(score, [['레벨', startLv > 1 ? startLv + '→' + level : String(level)], ['지운 줄', String(lines)], ['보물 · 최대 콤보', chestSum + ' · ×' + maxCombo]]);
      return;
    }
    if (clearT > 0) { clearT -= dt; if (clearT <= 0) finishClear(); return; }
    if (!cur) return;
    // 좌우 누르고 있기: 0.17초 뒤부터 빠르게 반복
    if (heldDir) {
      dasT += dt;
      if (dasT > 0.17) { arrT += dt; while (arrT > 0.045) { arrT -= 0.045; if (!move(heldDir)) { arrT = 0; break; } } }
    }
    var soft = keySoft, g = soft ? Math.min(gravity(), 0.035) : gravity();
    // 더 아래로 내려가면 고정 대기 횟수를 다시 채워 줌 (같은 높이에서 회전으로 위로 튕기며 끝없이 버티기 방지)
    if (cur.y > cur.low) { cur.low = cur.y; lockResets = 0; }
    if (grounded()) {
      fallT = 0; lockT += dt;
      if (lockT >= 0.5) lockPiece();
    } else {
      if (lockResets < 15) lockT = 0;
      fallT += dt;
      while (fallT >= g) {
        fallT -= g;
        if (fits(cur.t, cur.r, cur.x, cur.y + 1)) { cur.y++; if (soft) score += 1; }
        else { fallT = 0; break; }
      }
    }
    hud();
  }

  // ---------- 그리기 ----------
  function shade(h) { var n = parseInt(h.slice(1), 16), k = 0.68; return 'rgb(' + Math.round((n >> 16 & 255) * k) + ',' + Math.round((n >> 8 & 255) * k) + ',' + Math.round((n & 255) * k) + ')'; }
  function cellSpr(v, s) {
    s = s || CS; var col = v >= 10 ? '#d8952f' : colorOf(v);
    return A.sprite('fc' + v + 's' + s, s, s, function (x) {
      var p = Math.max(1, s * 0.04), r = Math.max(2, s * 0.12), i;
      var g = x.createLinearGradient(0, 0, 0, s); g.addColorStop(0, col); g.addColorStop(1, shade(col));
      x.fillStyle = g; A.rr(x, p, p, s - p * 2, s - p * 2, r); x.fill();
      x.strokeStyle = 'rgba(0,0,0,.20)'; x.lineWidth = Math.max(1, s * 0.05); x.beginPath(); for (i = 1; i < 5; i++) { x.moveTo(s * i / 5, s * 0.16); x.lineTo(s * i / 5, s * 0.84); } x.stroke();
      if (v >= 10) { x.fillStyle = '#ffe08a'; x.beginPath(); x.arc(s / 2, s / 2, s * 0.2, 0, 7); x.fill(); x.fillStyle = '#7a4412'; x.beginPath(); x.arc(s / 2, s / 2, s * 0.07, 0, 7); x.fill(); }
      x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(s * 0.14, s * 0.09, s * 0.72, Math.max(1.5, s * 0.06));
      x.strokeStyle = 'rgba(20,10,0,.45)'; x.lineWidth = 1.2; A.rr(x, p + 0.5, p + 0.5, s - p * 2 - 1, s - p * 2 - 1, r); x.stroke();
    });
  }
  function ghostY() { var y = cur.y; while (fits(cur.t, cur.r, cur.x, y + 1)) y++; return y; }
  function drawMini(c, t, cx, cy, s, alpha) {
    var cs = ROT[t][0], minx = 9, maxx = -9, miny = 9, maxy = -9;
    cs.forEach(function (p) { minx = Math.min(minx, p[0]); maxx = Math.max(maxx, p[0]); miny = Math.min(miny, p[1]); maxy = Math.max(maxy, p[1]); });
    var w = (maxx - minx + 1) * s, h = (maxy - miny + 1) * s, spr = cellSpr(t + 1, s);
    c.globalAlpha = alpha == null ? 1 : alpha;
    cs.forEach(function (p) { c.drawImage(spr, cx - w / 2 + (p[0] - minx) * s, cy - h / 2 + (p[1] - miny) * s, s, s); });
    c.globalAlpha = 1;
  }
  function box(c, x, y, w, h) {
    c.fillStyle = '#f3ead8'; A.rr(c, x, y, w, h, 10); c.fill();
    c.fillStyle = '#33475c'; A.rr(c, x + 6, y + 28, w - 12, h - 34, 7); c.fill();
  }
  // 3D 장면에 넘기는 상태
  var V = { COL: COL, ROT: ROT, N: SIZE };
  function view() {
    V.grid = grid; V.cur = cur; V.gy = cur ? ghostY() : 0; V.pops = pops || []; V.clearRows = clearRows || []; V.clearT = clearT || 0; V.lockT = lockT || 0; V.ev = ev; V.level = level || 1;
    V.holdT = holdT == null ? -1 : holdT; V.canHold = canHold; V.queue = queue; V.fallT = dropT; V.fallY = dropY; V.fallN = dropN;
    return V;
  }
  function render(c) {
    paintHold();
    if (G3.draw(c, fx)) { ui(c); if (fx.pop) fx.pop(c, S); return; }
    var o = fx.offset();
    c.save(); c.translate(o[0], o[1]);
    var bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#5fa8dc'); bg.addColorStop(0.68, '#f0dcc4'); bg.addColorStop(0.70, '#3f7f9c'); bg.addColorStop(1, '#28566e'); c.fillStyle = bg; c.fillRect(-12, -12, W + 24, H + 24);
    // 판
    var bw = COLS * CS, bh = (ROWS - HID) * CS;
    c.fillStyle = '#e9a72c'; A.rr(c, GX - 10, GY - 10, bw + 20, bh + 20, 10); c.fill(); c.fillStyle = '#263445'; c.fillRect(GX, GY, bw, bh);
    c.strokeStyle = 'rgba(200,220,240,.10)'; c.lineWidth = 1; c.beginPath();
    for (var gx = 1; gx < COLS; gx++) { c.moveTo(GX + gx * CS + 0.5, GY); c.lineTo(GX + gx * CS + 0.5, GY + bh); }
    for (var gy = 1; gy < ROWS - HID; gy++) { c.moveTo(GX, GY + gy * CS + 0.5); c.lineTo(GX + bw, GY + gy * CS + 0.5); }
    c.stroke();
    if (grid) {
      var clearing = clearRows && clearRows.length && clearT > 0, k = clearing ? 1 - clearT / 0.34 : 0;
      for (var y = HID; y < ROWS; y++) {
        var isClr = clearing && clearRows.indexOf(y) >= 0;
        for (var x = 0; x < COLS; x++) {
          var v = grid[y][x]; if (!v) continue;
          var px = GX + x * CS, py = GY + (y - HID) * CS;
          if (isClr) {
            var d = Math.abs(x - 4.5) / 5, sz = CS * Math.max(0, 1 - Math.max(0, k * 1.6 - d));
            c.drawImage(cellSpr(v), px + (CS - sz) / 2, py + (CS - sz) / 2, sz, sz);
            c.fillStyle = 'rgba(255,255,255,' + (0.7 * (1 - k)) + ')'; c.fillRect(px + (CS - sz) / 2, py + (CS - sz) / 2, sz, sz);
          } else {
            var pp = null; for (var q = 0; q < pops.length; q++) if (pops[q].x === x && pops[q].y === y) pp = pops[q];
            c.drawImage(cellSpr(v), px, py, CS, CS);
            if (pp) { c.fillStyle = 'rgba(255,255,255,' + Math.max(0, 0.5 * (1 - pp.t / 0.18)) + ')'; A.rr(c, px + 2, py + 2, CS - 4, CS - 4, 6); c.fill(); }
          }
        }
      }
      if (cur) {
        var cs = ROT[cur.t][cur.r], col = COL[cur.t], gyy = ghostY();
        // 떨어질 자리 미리보기
        c.strokeStyle = A.hexA(col, 0.95); c.lineWidth = 2.5; c.fillStyle = A.hexA(col, 0.22);
        for (var i = 0; i < 4; i++) {
          var yy = gyy + cs[i][1]; if (yy < HID) continue;
          A.rr(c, GX + (cur.x + cs[i][0]) * CS + 3, GY + (yy - HID) * CS + 3, CS - 6, CS - 6, 5); c.fill(); c.stroke();
        }
        c.globalAlpha = lockT > 0 ? 0.75 + 0.25 * Math.cos(lockT * 30) : 1;
        for (i = 0; i < 4; i++) {
          var yc = cur.y + cs[i][1]; if (yc < HID) continue;
          c.drawImage(cellSpr(cur.t + 1 + (cur.star === i ? 10 : 0)), GX + (cur.x + cs[i][0]) * CS, GY + (yc - HID) * CS, CS, CS);
        }
        c.globalAlpha = 1;
      }
    }
    box(c, SX, GY, SW, 116); box(c, SX, GY + 130, SW, 290); box(c, SX, GY + 434, SW, 112);
    if (holdT >= 0) drawMini(c, holdT, SX + SW / 2, GY + 70, 22, canHold ? 1 : 0.35);
    if (queue) for (var qi = 0; qi < 3; qi++) drawMini(c, queue[qi], SX + SW / 2, GY + 210 + qi * 78, qi === 0 ? 26 : 20, 1);
    fx.draw(c);
    c.restore(); fx.drawFlash(c, W, H); ui(c); if (fx.pop) fx.pop(c, S);
  }
  // 글자와 단추 그림: 2D와 3D 위에 똑같이 그림. 3D에서는 물체 윗면의 자리에 맞춤
  function at(x, y, z) { return on3() ? G3.mod.at(x, y, z) : { x: x, y: y }; }
  function ui(c) {
    if (S.state === 'ready') return;
    var t = S.time, p, b; if (A.topShade) A.topShade(c, W, '10,24,40', 96);
    c.save(); c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    [[GY + 130, '다음'], [GY + 434, '다음 레벨']].forEach(function (q) { p = at(SX + SW / 2, q[0] + 20, 0); c.fillStyle = '#33475c'; c.font = '800 15px "Pretendard Variable",system-ui'; c.fillText(q[1], p.x, p.y); });
    var sy = GY + 434, into = (lines || 0) % 10; p = at(SX + SW / 2, sy + 72, 4);
    c.fillStyle = '#fff'; c.font = '700 30px "Chakra Petch",system-ui'; c.fillText((10 - into) + '줄', p.x, p.y);
    c.fillStyle = 'rgba(255,255,255,.18)'; A.rr(c, p.x - SW / 2 + 16, p.y + 14, SW - 32, 8, 4); c.fill();
    if (into) { c.fillStyle = '#ffd45e'; A.rr(c, p.x - SW / 2 + 16, p.y + 14, Math.max(8, (SW - 32) * into / 10), 8, 4); c.fill(); }
    // 보물 상자 모으기
    var my = sy + 146; c.fillStyle = 'rgba(16,32,48,.55)'; A.rr(c, SX, my - 20, SW, 66, 12); c.fill();
    c.fillStyle = '#ffe9c2'; c.font = '700 13px "Pretendard Variable",system-ui'; c.fillText('보물 3개 = 기중기', SX + SW / 2, my);
    for (b = 0; b < 3; b++) { c.globalAlpha = b < chests ? 1 : 0.28; c.drawImage(cellSpr(11, 24), SX + SW / 2 - 44 + b * 32, my + 12, 24, 24); } c.globalAlpha = 1;
    if (combo > 1 && S.state === 'playing') { c.fillStyle = '#ffd45e'; c.strokeStyle = 'rgba(16,32,48,.7)'; c.lineWidth = 5; c.lineJoin = 'round'; c.font = '700 22px "Chakra Petch","Pretendard Variable",system-ui'; c.strokeText('콤보 ×' + combo, SX + SW / 2, my + 78); c.fillText('콤보 ×' + combo, SX + SW / 2, my + 78); }
    if (b2b && S.state === 'playing') { c.fillStyle = '#fff'; c.strokeStyle = 'rgba(16,32,48,.7)'; c.lineWidth = 4; c.font = '700 14px "Pretendard Variable",system-ui'; c.strokeText('다음 4줄 ×1.5', SX + SW / 2, my + 100); c.fillText('다음 4줄 ×1.5', SX + SW / 2, my + 100); }
    c.restore();
    if (tut && cur && S.state === 'playing') drawTut(c);
  }

  function drawTut(c) {
    tutT += 1 / 60;
    var touch = document.body.classList.contains('touch');
    var l1 = touch ? '좌우로 밀어서 이동 · 탭하면 회전' : '←→ 이동 · ↑ 회전 · ↓ 빨리 내리기';
    var l2 = touch ? '아래로 빠르게 밀면 놓기 · 보관 칸 탭' : 'Space 바로 놓기 · C 보관';
    var bw = W - 32, bx = 16, by = 840, a = Math.min(1, tutT * 3);
    c.globalAlpha = a * 0.9; c.fillStyle = '#16293a'; A.rr(c, bx, by, bw, 88, 16); c.fill(); c.strokeStyle = '#ffd45e'; c.lineWidth = 2; c.stroke(); c.globalAlpha = a;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#ffd45e'; c.font = '800 18px "Pretendard Variable",system-ui'; c.fillText(l1, bx + bw / 2, by + 30);
    c.fillStyle = 'rgba(255,255,255,.8)'; c.font = '600 14px "Pretendard Variable",system-ui'; c.fillText(l2, bx + bw / 2, by + 60);
    c.globalAlpha = 1;
  }
  function hud() {
    var s = score + '|' + level + '|' + lines + '|' + combo;
    if (s === lastHud) return; lastHud = s;
    document.getElementById('hA').textContent = A.fmt(score);
    document.getElementById('hB').textContent = level;
    document.getElementById('hC').textContent = lines;
    document.getElementById('hMult').textContent = combo > 1 ? '콤보 ×' + combo : '';
  }

  // ---------- 입력 ----------
  function pressDir(d) { heldDir = d; dasT = 0; arrT = 0; move(d); }
  function releaseDir(d) { if (heldDir === d) heldDir = 0; }
  var stage = document.getElementById('stage');
  // 판 자체를 밀고 누릅니다. 보관 칸만 한 손으로 누를 수 있는 실제 버튼을 둡니다.
  var holdBtn = document.createElement('button'); holdBtn.type = 'button'; holdBtn.className = 'fall-hold';
  holdBtn.style.left = SX / W * 100 + '%'; holdBtn.style.top = GY / H * 100 + '%';
  holdBtn.style.width = SW / W * 100 + '%'; holdBtn.style.height = 116 / H * 100 + '%';
  holdBtn.innerHTML = '<b>보관</b><small></small>'; stage.appendChild(holdBtn);
  var holdNote = holdBtn.querySelector('small'), holdState = null;
  function paintHold() {
    var ok = !!(cur && canHold && clearT <= 0 && dyingT <= 0);
    if (holdState === ok) return;
    holdState = ok; holdBtn.setAttribute('aria-disabled', ok ? 'false' : 'true');
    holdBtn.setAttribute('aria-label', ok ? '블록 보관 또는 교체' : '다음 블록부터 보관 가능');
    holdNote.textContent = ok ? '눌러 보관' : '다음부터';
  }
  holdBtn.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
  holdBtn.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') e.stopPropagation(); });
  holdBtn.addEventListener('click', function (e) {
    if (S.state !== 'playing') return;
    for (var id in ptrs) ptrs[id].held = true;
    doHold(); paintHold(); if (e.detail > 0) holdBtn.blur();
  });
  function boardCount() { var n = 0; for (var id in ptrs) n++; return n; }
  // 손의 작은 비틀림을 방향 전환으로 세지 않습니다. 세로 의도가 먼저 잡히면
  // 옆으로 쌓인 움직임을 버리고, 따로 옆으로 크게 민 경우에만 가로 판정으로 바꿉니다.
  var DRAG_STEP = CS * 0.85, DIR_START = CS * 0.42, SIDE_TURN = CS * 1.5, VERT_TURN = CS * 0.75;
  function point(x, y, t) { return { x: x, y: y, t: t }; }
  function newGesture(p, t) {
    return { ax: p.x, ay: p.y, sx: p.x, sy: p.y, t: t, used: false, axis: '',
      turn: point(p.x, p.y, t), dropStart: null, recent: [] };
  }
  function verticalGesture(q, p, t, from) {
    q.axis = 'y'; q.ax = p.x;
    q.turn = point(p.x, p.y, t); q.dropStart = from; q.recent = [from];
  }
  function horizontalGesture(q, p, t, fromX) {
    q.axis = 'x'; q.ax = fromX; q.turn = point(p.x, p.y, t);
    q.dropStart = null; q.recent = [];
  }
  function gestureMotion(q, p, t, moving) {
    var dx = Math.abs(p.x - q.sx), dy = Math.abs(p.y - q.sy);
    if (dx > 12 || dy > 12) q.used = true;
    if (!q.axis) {
      // 가로 한 칸은 바로 반응하되, 짧고 애매한 대각선 시작은 방향이 명확해질 때까지 기다립니다.
      if (dy >= DIR_START && dy >= dx * 1.25) {
        verticalGesture(q, p, t, point(q.sx, q.sy, q.t));
      } else if (dx >= DRAG_STEP && (dy <= 8 || dx >= dy * 1.8 || (dx >= SIDE_TURN && dx >= dy * 0.9))) {
        horizontalGesture(q, p, t, q.sx);
      } else if (dy >= SIDE_TURN && dy > dx) {
        verticalGesture(q, p, t, point(q.sx, q.sy, q.t));
      }
    } else {
      var tx = Math.abs(p.x - q.turn.x), ty = Math.abs(p.y - q.turn.y);
      if (q.axis === 'y') {
        // 세로로 미는 동안 X 기준을 따라 옮겨 흔들림이 다음 이동에 쌓이지 않게 합니다.
        // 충분히 큰 독립적인 가로 움직임은 의도한 열 변경으로 허용합니다.
        // 세로를 잠깐 멈추고 분명히 한 칸 옆으로 민 경우도 허용하되 빠른 밀기의 순간 비틀림은 버립니다.
        var preciseSide = tx >= DRAG_STEP && ty <= 8 && t - q.turn.t >= 45;
        if (moving && ((tx >= SIDE_TURN && tx >= ty * 1.8) || preciseSide)) {
          horizontalGesture(q, p, t, q.turn.x);
        } else {
          q.ax = p.x;
          if (ty >= DIR_START && ty >= tx * 1.05) q.turn = point(p.x, p.y, t);
        }
      } else if (ty >= VERT_TURN && ty >= tx * 1.35) {
        // 가로 이동 중 작은 세로 흔들림은 같은 열 이동으로 보고, 분명히 아래로 방향을 바꿀 때 새 구간을 사용합니다.
        verticalGesture(q, p, t, q.turn);
      } else if (tx >= DIR_START && tx >= ty * 0.9) {
        q.turn = point(p.x, p.y, t);
      }
    }
    if (q.axis === 'y') {
      q.recent.push(point(p.x, p.y, t));
      // 가로 위치를 고르거나 잠깐 멈춘 뒤 마지막으로 빠르게 아래 민 구간도 놓기로 판단합니다.
      while (q.recent.length > 1 && (t - q.recent[0].t > 180 || q.recent.length > 32)) q.recent.shift();
    }
    if (!moving) return;
    if (q.axis === 'x') {
      while (p.x - q.ax >= DRAG_STEP) { q.ax += DRAG_STEP; move(1); }
      while (q.ax - p.x >= DRAG_STEP) { q.ax -= DRAG_STEP; move(-1); }
    }
    // 천천히 아래로 끌면 기존대로 한 칸씩 내립니다.
    while (p.y - q.ay >= CS) { q.ay += CS; if (cur && clearT <= 0) softStep(); }
    if (q.ay - p.y > CS) q.ay = p.y - CS;
  }
  function wantsDrop(q, p, t) {
    if (q.axis !== 'y' || !q.dropStart) return false;
    var origins = [q.dropStart].concat(q.recent);
    for (var i = 0; i < origins.length; i++) {
      var a = origins[i], dx = p.x - a.x, dy = p.y - a.y, dt = (t - a.t) / 1000;
      // 기존 거리·속도 조건은 유지하고, 명확한 세로 구간에서만 바로 놓습니다.
      if (dt >= 0 && dy > 70 && dy > Math.abs(dx) * 1.6 && dy / Math.max(dt, 0.01) > 900) return true;
    }
    return false;
  }
  stage.addEventListener('pointerdown', function (e) {
    if (S.state !== 'playing' || e.target.closest('.fall-hold') || (e.button != null && e.button !== 0)) return;
    var p = S.toLocal(e);
    // 안내판과 아래 부두 장식은 움직임/회전 입력으로 쓰지 않습니다.
    if (p.x < GX - 10 || p.x > GX + COLS * CS + 10 || p.y < GY - 10 || p.y > GY + (ROWS - HID) * CS + 10) return;
    try { stage.setPointerCapture(e.pointerId); } catch (er) {}
    // 두 번째 손가락이 판을 누르면 기존처럼 보관합니다. 보관 직후 손 떼기는 회전/낙하로 처리하지 않습니다.
    if (boardCount() >= 1) {
      for (var id in ptrs) { ptrs[id].used = true; ptrs[id].held = true; }
      ptrs[e.pointerId] = { held: true, used: true, ax: p.x, ay: p.y, sx: p.x, sy: p.y, t: e.timeStamp };
      doHold(); paintHold(); return;
    }
    ptrs[e.pointerId] = newGesture(p, e.timeStamp);
  });
  stage.addEventListener('pointermove', function (e) {
    var q = ptrs[e.pointerId]; if (!q || q.held || S.state !== 'playing') return;
    // 브라우저가 한 이벤트에 모아 준 실제 중간 위치도 있으면 순서대로 반영합니다.
    // 지원하지 않는 브라우저에서는 일반 pointermove 하나로 같은 판정을 합니다.
    var samples = [];
    try { if (e.getCoalescedEvents) samples = e.getCoalescedEvents() || []; } catch (er) {}
    for (var i = 0; i < samples.length; i++) {
      var v = samples[i];
      if (v.timeStamp >= q.t && v.timeStamp <= e.timeStamp) gestureMotion(q, S.toLocal(v), v.timeStamp, true);
    }
    var last = samples.length ? samples[samples.length - 1] : null;
    if (!last || last.timeStamp !== e.timeStamp || last.clientX !== e.clientX || last.clientY !== e.clientY) {
      gestureMotion(q, S.toLocal(e), e.timeStamp, true);
    }
  });
  function endPtr(e) {
    var q = ptrs[e.pointerId]; if (!q) return;
    delete ptrs[e.pointerId];
    if (q.held || S.state !== 'playing' || e.type === 'pointercancel') return;
    var p = S.toLocal(e), dt = (e.timeStamp - q.t) / 1000, dx = p.x - q.sx, dy = p.y - q.sy;
    // 브라우저가 받은 입력 시각으로 판단해 렌더링 지연과 실제 손가락 속도를 구분합니다.
    // 마지막 좌표는 의도 판단에만 쓰고, 떼는 순간 새로운 좌우/한 칸 내리기는 하지 않습니다.
    gestureMotion(q, p, e.timeStamp, false);
    if (wantsDrop(q, p, e.timeStamp)) { hardDrop(); return; }
    if (!q.used && Math.abs(dx) <= 12 && Math.abs(dy) <= 12 && dt < 0.35) rotate(p.x < GX + COLS * CS * 0.33 ? -1 : 1);
  }
  stage.addEventListener('pointerup', endPtr);
  stage.addEventListener('pointercancel', endPtr);

  function keyName(e) { return e.key.length === 1 ? e.key.toLowerCase() : e.key; }

  var S = new A.Shell({
    id: 'fall', W: W, H: H, bloom: 0,
    init: function () {
      // 시작 화면 뒤 장식용 판
      grid = newGrid(); queue = [0, 2, 5]; holdT = 3; canHold = true; lines = 0; combo = 0; level = 1; pops = []; clearRows = [];
      var hs = [3, 5, 4, 6, 2, 0, 5, 7, 6, 4];
      for (var x = 0; x < COLS; x++) for (var y = ROWS - hs[x]; y < ROWS; y++) grid[y][x] = (x * 3 + (y >> 1) * 2 + (x >> 1)) % 7 + 1 + (x === 3 && y === ROWS - 5 ? 10 : 0);
    },
    reset: reset, update: update,
    idle: function (dt) { fx.update(dt); },
    render: render,
    keydown: function (e) {
      if (e.repeat) return;
      var k = keyName(e);
      if (k === 'ArrowLeft' || k === 'a') { keyL = true; pressDir(-1); }
      else if (k === 'ArrowRight' || k === 'd') { keyR = true; pressDir(1); }
      else if (k === 'ArrowDown' || k === 's') { keySoft = true; if (cur && clearT <= 0 && dyingT <= 0) softStep(); }
      else if (k === 'ArrowUp' || k === 'w' || k === 'x') rotate(1);
      else if (k === 'z') rotate(-1);
      else if (k === ' ') hardDrop();
      else if (k === 'c' || k === 'Shift') doHold();
    },
    keyup: function (e) {
      var k = keyName(e);
      // 양쪽을 같이 누르다 하나를 떼면 남은 쪽으로 계속 이동
      if (k === 'ArrowLeft' || k === 'a') { keyL = false; releaseDir(-1); if (keyR && !heldDir && S.state === 'playing') pressDir(1); }
      else if (k === 'ArrowRight' || k === 'd') { keyR = false; releaseDir(1); if (keyL && !heldDir && S.state === 'playing') pressDir(-1); }
      else if (k === 'ArrowDown' || k === 's') keySoft = false;
    }
  });
  // 일시정지·탭 이동·포인터 캡처 해제 때 이전 입력을 버립니다.
  function clearInput() { heldDir = 0; keyL = keyR = false; keySoft = false; ptrs = {}; }
  stage.addEventListener('lostpointercapture', function (e) { delete ptrs[e.pointerId]; });
  var pause = S.pause;
  S.pause = function () { clearInput(); pause(); };
  window.addEventListener('blur', clearInput);
  // 시작 레벨 버튼
  var dbtns = document.querySelectorAll('[data-diff]');
  function paintDiff() { dbtns.forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-diff') === diff); }); }
  dbtns.forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); diff = +b.getAttribute('data-diff'); A.set('neowa_fall_diff', diff); A.sfx('click'); paintDiff(); }); });
  paintDiff();
})();
