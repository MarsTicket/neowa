(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960;
  var fx = new A.FX();
  // 3D 그림 (assets/arcade/3d/flow.js). 켜지지 않으면 아래 2D 그림으로 그대로 할 수 있음
  var G3 = { draw: function () { return false; } }, ev = [];
  (function () { var s = document.createElement('script'); s.src = '../assets/arcade/3d/tablekit.js?v=6'; s.onload = function () { A.popText(fx); A.table3D('flow', view, function (h) { G3 = h; }, 1); }; document.head.appendChild(s); })();
  function on3() { return !!G3.on; }
  // 색 8개: 끝점 원과 길에 씀. 서로 잘 구분되는 색만 골랐다.
  var COLS = ['#d8402f', '#f08a24', '#f4cd38', '#4fa544', '#48b6dc', '#3552ad', '#9457c0', '#f28fb4'];
  var PAR = [90, 180, 300]; // 난이도별 10개 레벨 기준 시간(초)
  var DIFF_NAME = ['쉬움', '보통', '어려움'];
  /* 단계 만들기: 판 전체를 지나는 길 하나를 섞은 뒤 색 수만큼 잘라서 만들므로 답이 반드시 있음. 씨앗이 단계마다 정해져 있어 누구나 같은 판.
     [칸 수, 색 수]를 단계마다 정하고, 같은 색끼리 스스로 맞닿는 곳이 적은 판을 고름 */
  var PLAN = [
    [[5, 5], [5, 5], [5, 5], [5, 4], [5, 4], [5, 5], [5, 4], [6, 6], [6, 6], [6, 5]],
    [[6, 6], [6, 6], [6, 5], [6, 5], [6, 6], [6, 5], [7, 8], [7, 7], [7, 7], [7, 6]],
    [[7, 8], [7, 7], [7, 7], [7, 6], [7, 7], [7, 6], [8, 8], [8, 8], [8, 8], [8, 7]]];
  function seeded(a) { return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function touch(n, a, b) { return Math.abs(Math.floor(a / n) - Math.floor(b / n)) + Math.abs(a % n - b % n) === 1; }
  var made = {};
  function makeLevel(d, i) {
    var key = d + '_' + i; if (made[key]) return made[key];
    var n = PLAN[d][i][0], k = PLAN[d][i][1], rnd = seeded(7001 + d * 977 + i * 131), best = null, bestC = 1e9, p = [], r, c, t;
    for (r = 0; r < n; r++) for (c = 0; c < n; c++) p.push(r * n + (r % 2 ? n - 1 - c : c));
    for (t = 0; t < 70; t++) {
      for (var s = 0; s < n * n * 4; s++) { // 끝에서 옆 칸으로 이어 붙이고 고리를 끊는 섞기
        if (rnd() < 0.5) p.reverse(); var e = p[0], opt = [e - n, e + n, e - 1, e + 1].filter(function (q) { return q >= 0 && q < n * n && touch(n, q, e) && q !== p[1]; }), q = opt[Math.floor(rnd() * opt.length)], at = p.indexOf(q); p = p.slice(0, at).reverse().concat(p.slice(at));
      }
      var len = [], left = n * n - k * 3, j; for (j = 0; j < k; j++) len.push(3); var cap = Math.ceil(n * n / k * 1.7); while (left > 0) { j = Math.floor(rnd() * k); if (len[j] < cap) { len[j]++; left--; } }
      var sol = [], o = 0, cost = 0; for (j = 0; j < k; j++) { var g = p.slice(o, o + len[j]); o += len[j]; sol.push(g); for (var a = 0; a < g.length; a++) for (var b = a + 2; b < g.length; b++) if (touch(n, g[a], g[b])) cost += a === 0 && b === g.length - 1 ? 6 : 1; }
      if (cost < bestC) { bestC = cost; best = sol; }
    }
    return made[key] = { n: n, sol: best, dots: best.map(function (g) { return [g[0], g[g.length - 1]]; }) };
  }
  var sol = [], hints = 0;
  var land = false, N, CS, GX, GY, paths, occ, dots, nCol;
  var diff = +A.get('neowa_flow_diff', '0') || 0;
  var levelIdx = 0, levelTime = 0, clearedTime = 0, started = false;
  var levelDone = false, nextReady = false, winT = 0, overCalled = false;
  var dragColor = -1, dragging = false, downX = 0, downY = 0, downT = 0, downCell = -1;
  var cur = 0, kbd = false, hist = [];
  var tut = A.get('neowa_flow_tut', '') !== '1';
  function tutDone() { if (tut) { tut = false; A.set('neowa_flow_tut', '1'); } }
  function idx(r, c) { return r * N + c; }
  function inB(r, c) { return r >= 0 && c >= 0 && r < N && c < N; }
  function adj(a, b) { var ar = Math.floor(a / N), ac = a % N, br = Math.floor(b / N), bc = b % N; return Math.abs(ar - br) + Math.abs(ac - bc) === 1; }
  function cellAt(p) { var c = Math.floor((p.x - GX) / CS), r = Math.floor((p.y - GY) / CS); if (!inB(r, c)) return -1; return idx(r, c); }
  function epColor(cell) { for (var i = 0; i < dots.length; i++) { if (dots[i][0] === cell || dots[i][1] === cell) return i; } return -1; }
  function isEnd(cell, c) { return dots[c][0] === cell || dots[c][1] === cell; }
  function otherEnd(cell, c) { return dots[c][0] === cell ? dots[c][1] : dots[c][0]; }
  function layout() {
    if (!N) return;
    if (land) { CS = Math.floor(680 / N); GX = (W - N * CS) / 2; GY = (H - N * CS) / 2; }
    else { CS = Math.floor(A.ui.WIDE / N); GX = (W - N * CS) / 2; GY = A.ui.MID - N * CS / 2; }
  }
  function geo(sh) { land = !!sh.land; W = sh.W; H = sh.H; layout(); }
  function loadLevel(i) {
    var lv = makeLevel(diff, i);
    N = lv.n; dots = lv.dots.map(function (d) { return d.slice(); }); nCol = dots.length; sol = lv.sol; ev.push({ k: 'new' });
    paths = []; occ = [];
    for (var j = 0; j < N * N; j++) occ.push(-1);
    for (var c = 0; c < nCol; c++) { paths.push(null); occ[dots[c][0]] = c; occ[dots[c][1]] = c; }
    layout();
    levelTime = 0; started = false; levelDone = false; nextReady = false; winT = 0;
    dragColor = -1; dragging = false; hist = []; cur = dots[0][0];
    hud();
  }
  function saveProgress() { A.set('neowa_flow_level_' + diff, Math.min(levelIdx + 1, PLAN[diff].length)); }
  function loadProgress() { var v = A.getInt('neowa_flow_level_' + diff); levelIdx = (v >= 0 && v < PLAN[diff].length) ? v : 0; }
  function reset() { clearedTime = 0; overCalled = false; loadProgress(); loadLevel(levelIdx); fx.clear(); }
  function snapshot() { hist.push(paths.map(function (p) { return p ? p.slice() : null; })); if (hist.length > 60) hist.shift(); }
  function restore(snap) {
    paths = snap.map(function (p) { return p ? p.slice() : null; });
    for (var j = 0; j < N * N; j++) occ[j] = -1;
    for (var c = 0; c < nCol; c++) { occ[dots[c][0]] = c; occ[dots[c][1]] = c; if (paths[c]) for (var k = 0; k < paths[c].length; k++) occ[paths[c][k]] = c; }
  }
  function undo() {
    if (!hist.length) { A.sfx('wall'); return; }
    restore(hist.pop()); A.sfx('slide', 0.8); hud();
  }
  function clearColor(c) {
    if (!paths[c]) return;
    snapshot(); paths[c] = null;
    for (var j = 0; j < N * N; j++) if (occ[j] === c && !isEnd(j, c)) occ[j] = -1;
    A.sfx('slide', 0.8); hud();
  }
  function clearAll() {
    var any = false; for (var c = 0; c < nCol; c++) if (paths[c]) any = true;
    if (!any) { A.sfx('wall'); return; }
    snapshot();
    for (var c2 = 0; c2 < nCol; c2++) paths[c2] = null;
    for (var j = 0; j < N * N; j++) if (occ[j] >= 0) { var ec = epColor(j); occ[j] = ec; }
    A.sfx('slide', 0.8); hud();
  }
  function filled() { var n = 0; for (var j = 0; j < N * N; j++) if (occ[j] >= 0) n++; return n; }
  function doneCount() { var n = 0; for (var c = 0; c < nCol; c++) if (paths[c] && paths[c].length > 1 && isEnd(paths[c][paths[c].length - 1], c)) n++; return n; }
  function startDrag(c, fromCell) {
    snapshot();
    paths[c] = [fromCell];
    for (var j = 0; j < N * N; j++) if (occ[j] === c && !isEnd(j, c)) occ[j] = -1;
    occ[fromCell] = c;
    dragColor = c; dragging = true; started = true; tutDone();
  }
  // 한 칸 잇기. 성공하면 true.
  function stepTo(cell) {
    var c = dragColor, p = paths[c]; if (!p) return false;
    var head = p[p.length - 1];
    if (cell === head) return false;
    if (!adj(head, cell)) return false;
    var o = occ[cell];
    if (o === -1) { p.push(cell); occ[cell] = c; A.sfx('tap', 1 + p.length * 0.015); return true; }
    if (o === c) {
      var at = p.indexOf(cell);
      if (at >= 0) { // 길 중간을 잘라 거기까지만 남김
        for (var k = at + 1; k < p.length; k++) if (!isEnd(p[k], c)) occ[p[k]] = -1;
        paths[c] = p.slice(0, at + 1); A.sfx('slide', 0.9); return true;
      }
      if (isEnd(cell, c) && cell !== p[0]) { p.push(cell); A.sfx('match', 0.9 + doneCount() * 0.07); ev.push({ k: 'done', c: c }); if (!on3()) fx.burst(GX + (cell % N + 0.5) * CS, GY + (Math.floor(cell / N) + 0.5) * CS, COLS[c], 12, 200, 0.5, 4); return true; }
      return false;
    }
    return false; // 다른 색 길이나 원: 겹칠 수 없음
  }
  // 포인터가 멀리 뛰었을 때 머리에서 목표 쪽으로 한 칸씩 잇기
  function stepToward(cell) {
    var guard = 0;
    while (guard++ < N * 2) {
      var p = paths[dragColor]; if (!p) return;
      var head = p[p.length - 1]; if (head === cell) return;
      var hr = Math.floor(head / N), hc = head % N, tr = Math.floor(cell / N), tc = cell % N;
      var cands = [];
      if (tr < hr) cands.push(idx(hr - 1, hc)); if (tr > hr) cands.push(idx(hr + 1, hc));
      if (tc < hc) cands.push(idx(hr, hc - 1)); if (tc > hc) cands.push(idx(hr, hc + 1));
      var moved = false;
      for (var i = 0; i < cands.length; i++) if (stepTo(cands[i])) { moved = true; break; }
      if (!moved) return;
    }
  }
  // 힌트: 아직 답과 다른 색 하나를 답대로 이어 줌. 대신 기록에 20초를 더함
  function hint() {
    if (levelDone || S.state !== 'playing') return; var c = -1, i, k;
    for (i = 0; i < nCol && c < 0; i++) if (!(paths[i] && paths[i].length > 1 && isEnd(paths[i][paths[i].length - 1], i))) c = i;
    function same(p, q) { return p && (p.join() === q.join() || p.slice().reverse().join() === q.join()); }
    for (i = 0; i < nCol && c < 0; i++) if (!same(paths[i], sol[i])) c = i;
    if (c < 0) return; snapshot(); dragging = false; dragColor = -1;
    for (k = 0; k < N * N; k++) if (occ[k] === c && !isEnd(k, c)) occ[k] = -1;
    sol[c].forEach(function (q) { var o = occ[q]; if (o >= 0 && o !== c && paths[o]) { var at = paths[o].indexOf(q); for (k = at; k < paths[o].length; k++) if (!isEnd(paths[o][k], o)) occ[paths[o][k]] = -1; paths[o] = paths[o].slice(0, at); if (paths[o].length < 2) paths[o] = null; } occ[q] = c; });
    paths[c] = sol[c].slice(); started = true; levelTime += 20; hints++; tutDone(); A.sfx('power'); ev.push({ k: 'done', c: c }); fx.text(W / 2, GY - 22, '힌트 +20초', '#ffe2a0', 22); maybeWin(); hud();
  }
  function totalTime() { return clearedTime + (started ? levelTime : 0); }
  function score() { var par = PAR[diff]; return Math.max(10, Math.round(1000 * (diff + 1) * par / Math.max(par * 0.3, totalTime()))); }
  function fmt(s) { s = Math.floor(s); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function timeKey() { return 'neowa_flow_time_' + diff; }
  function bestTime() { var b = parseFloat(A.get(timeKey(), '0')); return b || 0; }
  function maybeWin() {
    if (levelDone || S.state !== 'playing') return;
    if (doneCount() === nCol && filled() === N * N) {
      levelDone = true; winT = 1.1;
      clearedTime += levelTime;
      saveProgress();
      A.sfx('win'); A.vibrate([40, 40, 40]);
      ev.push({ k: 'win' }); if (!on3()) for (var k = 0; k < 4; k++) fx.burst(A.rand(80, W - 80), A.rand(GY + 40, GY + N * CS - 40), COLS[k % nCol], 18, 280, 0.7, 4);
      hud();
    }
  }
  function doGameOver() {
    if (overCalled) return; overCalled = true;
    var prev = bestTime(), t = totalTime();
    if (!prev || t < prev) A.set(timeKey(), t.toFixed(2));
    var best = bestTime();
    S.gameOver(score(), [['난이도', DIFF_NAME[diff]], ['기록', fmt(t) + (prev && t < prev ? ' (최단!)' : '')], ['최단', fmt(best)]], { kick: '모두 이었어요!', win: true });
  }
  function nextLevel() {
    if (!nextReady) return;
    levelIdx++;
    if (levelIdx >= PLAN[diff].length) { doGameOver(); return; }
    loadLevel(levelIdx);
    S.banner((levelIdx + 1) + '단계', N + '×' + N + ' · 색 ' + nCol + '개');
  }
  function update(dt) {
    fx.update(dt); if (!on3()) ev.length = 0;
    if (S.state === 'playing' && started && !levelDone) levelTime += dt;
    if (winT > 0) {
      winT -= dt;
      if (winT <= 0) {
        if (levelIdx >= PLAN[diff].length - 1) doGameOver();
        else nextReady = true;
      }
    }
    hud();
  }
  function btnRects() {
    if (land) return null;
    var r = A.ui.row(3);
    return { undo: r[0], hint: r[1], clear: r[2], next: [14, r[0][1], 512, r[0][3]] };
  }
  function drawBtn(c, r, label, on, hot) {
    c.fillStyle = 'rgba(30,14,4,.4)'; A.rr(c, r[0], r[1] + 4, r[2], r[3], 16); c.fill(); c.fillStyle = !on ? 'rgba(110,84,62,.92)' : hot ? '#b5622a' : '#6b4329'; A.rr(c, r[0], r[1], r[2], r[3], 16); c.fill();
    c.strokeStyle = 'rgba(255,232,198,' + (on ? 0.55 : 0.2) + ')'; c.lineWidth = 2; c.stroke();
    c.fillStyle = on ? '#fff3df' : 'rgba(255,243,223,.5)'; c.font = '700 18px "Pretendard Variable",system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, r[0] + r[2] / 2, r[1] + r[3] / 2 + 1);
  }
  // 3D 장면에 넘기는 상태
  var V = { COLS: COLS };
  function view() { V.key = [land, N, CS].join(); V.land = land; V.N = N; V.CS = CS; V.GX = GX; V.GY = GY; V.paths = paths; V.dots = dots; V.occ = occ; V.nCol = nCol; V.drag = dragColor; V.win = levelDone; V.ev = ev; V.lv = levelIdx; return V; }
  function at3(x, y, z) { return on3() ? G3.mod.at(x, y, z) : { x: x, y: y }; }
  function render(c) {
    if (!paths) { loadLevel(0); }
    if (G3.draw(c, fx)) { ui(c); if (fx.pop) fx.pop(c, S); return; }
    var o = fx.offset();
    c.save(); c.translate(o[0], o[1]);
    c.fillStyle = '#b98a5c'; c.fillRect(-10, -10, W + 20, H + 20); c.fillStyle = 'rgba(90,54,24,.14)'; for (var w = 0; w < H; w += 80) c.fillRect(-10, w, W + 20, 3);
    c.fillStyle = 'rgba(50,24,8,.35)'; A.rr(c, GX - 8, GY - 2, N * CS + 18, N * CS + 18, 18); c.fill(); c.fillStyle = '#f3e8d2'; A.rr(c, GX - 10, GY - 10, N * CS + 20, N * CS + 20, 18); c.fill();
    c.strokeStyle = 'rgba(150,110,70,.55)'; c.lineWidth = 2; if (c.setLineDash) c.setLineDash([7, 6]); for (var i = 0; i <= N; i++) { c.beginPath(); c.moveTo(GX + i * CS, GY); c.lineTo(GX + i * CS, GY + N * CS); c.moveTo(GX, GY + i * CS); c.lineTo(GX + N * CS, GY + i * CS); c.stroke(); } if (c.setLineDash) c.setLineDash([]);
    function X(q) { return GX + (q % N + 0.5) * CS; } function Y(q) { return GY + (Math.floor(q / N) + 0.5) * CS; }
    for (var ci = 0; ci < nCol; ci++) {
      var p = paths[ci]; if (!p || p.length < 2) continue;
      c.lineCap = c.lineJoin = 'round'; c.strokeStyle = 'rgba(60,30,10,.3)'; c.lineWidth = CS * 0.4; c.beginPath(); p.forEach(function (q, k) { c[k ? 'lineTo' : 'moveTo'](X(q) + 2, Y(q) + 4); }); c.stroke();
      c.strokeStyle = COLS[ci]; c.beginPath(); p.forEach(function (q, k) { c[k ? 'lineTo' : 'moveTo'](X(q), Y(q)); }); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = CS * 0.1; c.stroke();
    }
    for (var di = 0; di < nCol; di++) dots[di].forEach(function (q) { var r = CS * 0.33; c.fillStyle = 'rgba(60,30,10,.3)'; c.beginPath(); c.arc(X(q) + 2, Y(q) + 4, r, 0, 7); c.fill(); c.fillStyle = COLS[di]; c.beginPath(); c.arc(X(q), Y(q), r, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 2; c.save(); c.beginPath(); c.arc(X(q), Y(q), r, 0, 7); c.clip(); for (var k = -1; k < 2; k++) { c.beginPath(); c.arc(X(q) + k * r * 0.9 - r * 0.2, Y(q) + r * 0.5, r, 4.2, 5.6); c.stroke(); } c.restore(); });
    fx.draw(c); c.restore(); fx.drawFlash(c, W, H); ui(c); if (fx.pop) fx.pop(c, S);
  }
  // 표시와 글자, 단추: 2D와 3D 위에 똑같이 그림
  function ui(c) {
    if (!land && A.topShade && S.state !== 'ready') A.topShade(c, W, '48,26,10');
    c.textAlign = 'center'; c.textBaseline = 'middle';
    // 털실 뭉치 위의 번호 (색을 구별하기 어려운 사람도 할 수 있게)
    if (S.state !== 'ready') { c.font = '800 ' + Math.round(CS * 0.24) + 'px "Pretendard Variable",system-ui'; for (var di = 0; di < nCol; di++) dots[di].forEach(function (q) { var p = at3(GX + (q % N + 0.5) * CS, GY + (Math.floor(q / N) + 0.5) * CS, CS * 0.44); c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.arc(p.x, p.y, CS * 0.155, 0, 7); c.fill(); c.fillStyle = '#4a2c16'; c.fillText(di + 1, p.x, p.y + CS * 0.015); }); }
    if (kbd && S.state === 'playing') { A.rr(c, GX + (cur % N) * CS + 3, GY + Math.floor(cur / N) * CS + 3, CS - 6, CS - 6, 10); c.strokeStyle = '#fff'; c.lineWidth = 7; c.stroke(); c.strokeStyle = '#7a3a12'; c.lineWidth = 3.5; c.stroke(); }
    if (levelDone && winT < 0.7) {
      var cy = GY + N * CS / 2; c.fillStyle = 'rgba(58,32,14,.9)'; A.rr(c, W / 2 - 150, cy - 50, 300, 100, 22); c.fill(); c.strokeStyle = 'rgba(255,226,180,.6)'; c.lineWidth = 2; c.stroke();
      c.fillStyle = '#ffdf9e'; c.font = '800 32px "Pretendard Variable",system-ui'; c.fillText('완성!', W / 2, cy - 16);
      c.fillStyle = '#fff6e6'; c.font = '700 18px "Pretendard Variable",system-ui'; c.fillText(fmt(levelTime) + (levelIdx >= PLAN[diff].length - 1 ? ' · 마지막 단계' : nextReady ? ' · 눌러서 다음 단계' : ''), W / 2, cy + 22);
    }
    if (tut && levelIdx === 0 && !started && S.state === 'playing') {
      var ty = land ? 24 : GY + N * CS + 48; c.fillStyle = 'rgba(58,32,14,.88)'; A.rr(c, W / 2 - 200, ty - 22, 400, 44, 22); c.fill(); c.fillStyle = '#fff3df'; c.font = '700 17px "Pretendard Variable",system-ui';
      c.fillText('같은 색 털실 뭉치끼리 끌어서 이어요 · 빈칸 없이!', W / 2, ty + 1);
    }
    var br = btnRects();
    if (br && S.state === 'playing') {
      if (nextReady) drawBtn(c, br.next, '다음 단계 ▶', true, true);
      else { drawBtn(c, br.undo, '되돌리기', hist.length > 0); drawBtn(c, br.hint, '힌트 +20초', !levelDone, true); drawBtn(c, br.clear, '전체 지우기', doneCount() > 0 || filled() > nCol * 2); }
    }
  }
  function hitBtn(p) {
    var br = btnRects(); if (!br) return null;
    function inside(r) { return p.x >= r[0] && p.x <= r[0] + r[2] && p.y >= r[1] && p.y <= r[1] + r[3]; }
    if (nextReady && inside(br.next)) return 'next'; if (inside(br.hint)) return 'hint';
    if (inside(br.undo)) return 'undo';
    if (inside(br.clear)) return 'clear';
    return null;
  }
  var last = '';
  function hud() {
    var k = score() + '|' + (levelIdx + 1) + '|' + Math.floor(levelTime) + '|' + filled() + '|' + doneCount() + '|' + hist.length + '|' + (nextReady ? 1 : 0);
    if (k === last) return; last = k;
    var hA = document.getElementById('hA'), hB = document.getElementById('hB'), hC = document.getElementById('hC'), hM = document.getElementById('hMult');
    if (!hA) return;
    hA.textContent = A.fmt(score());
    hB.textContent = (levelIdx + 1) + '/' + PLAN[diff].length;
    hC.textContent = fmt(levelTime);
    hM.textContent = '채움 ' + filled() + '/' + (N * N) + ' · 완성 ' + doneCount() + '/' + nCol;
    var u = document.getElementById('pkUndo'), cl = document.getElementById('pkClear'), nx = document.getElementById('pkNext');
    if (u) u.disabled = !hist.length;
    if (cl) cl.disabled = !(doneCount() > 0 || filled() > nCol * 2);
    if (nx) nx.disabled = !nextReady;
    var ps = document.getElementById('pkScore'); if (ps) ps.textContent = A.fmt(score());
    var pt = document.getElementById('pkTime'); if (pt) pt.textContent = fmt(levelTime);
  }
  document.getElementById('stage').addEventListener('pointerdown', function (e) {
    if (S.state !== 'playing') return;
    kbd = false;
    var p = S.toLocal(e); downX = p.x; downY = p.y; downT = S.time; downCell = cellAt(p);
    var b = hitBtn(p);
    if (b === 'undo') { undo(); return; }
    if (b === 'clear') { clearAll(); return; }
    if (b === 'next') { nextLevel(); return; }
    if (b === 'hint') { hint(); return; }
    if (nextReady && downCell >= 0) { nextLevel(); return; } // 다 이은 판을 누르면 다음 단계
    if (levelDone) return;
    if (downCell < 0) return;
    var ec = epColor(downCell);
    if (ec >= 0) { startDrag(ec, downCell); return; }
    var oc = occ[downCell];
    if (oc >= 0 && paths[oc]) {
      var at = paths[oc].indexOf(downCell);
      if (at >= 0) {
        snapshot();
        for (var k2 = at + 1; k2 < paths[oc].length; k2++) if (!isEnd(paths[oc][k2], oc)) occ[paths[oc][k2]] = -1;
        paths[oc] = paths[oc].slice(0, at + 1);
        dragColor = oc; dragging = true; started = true; tutDone();
      }
    }
  });
  document.getElementById('stage').addEventListener('pointermove', function (e) {
    if (!dragging || S.state !== 'playing' || levelDone) return;
    var p = S.toLocal(e), cell = cellAt(p);
    if (cell < 0) return;
    stepToward(cell); maybeWin(); hud();
  });
  function endDrag() { dragging = false; dragColor = -1; maybeWin(); hud(); }
  document.getElementById('stage').addEventListener('pointerup', endDrag);
  document.getElementById('stage').addEventListener('pointercancel', endDrag);
  var dbtns = document.querySelectorAll('[data-diff]');
  function paint() { dbtns.forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-diff') === diff); }); }
  dbtns.forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); diff = +b.getAttribute('data-diff'); A.set('neowa_flow_diff', diff); A.sfx('click'); paint(); }); }); paint();
  var S = new A.Shell({ id: 'flow', W: W, H: H, land: [800, 720], bloom: 0, onResize: geo, reset: reset, render: render, idle: function (dt) { fx.update(dt); },
    update: update,
    keydown: function (e) {
      kbd = true;
      var k = e.key, r = Math.floor(cur / N), c = cur % N;
      if (k === 'ArrowLeft' || k === 'a') c = Math.max(0, c - 1);
      else if (k === 'ArrowRight' || k === 'd') c = Math.min(N - 1, c + 1);
      else if (k === 'ArrowUp' || k === 'w') r = Math.max(0, r - 1);
      else if (k === 'ArrowDown' || k === 's') r = Math.min(N - 1, r + 1);
      cur = idx(r, c);
      if (k === ' ' || k === 'Enter') {
        if (e.repeat) return;
        if (levelDone) { nextLevel(); return; }
        if (dragColor < 0) {
          var ec = epColor(cur);
          if (ec >= 0) { startDrag(ec, cur); hud(); return; }
          var oc = occ[cur];
          if (oc >= 0 && paths[oc]) {
            var at = paths[oc].indexOf(cur);
            if (at >= 0) { snapshot(); for (var k2 = at + 1; k2 < paths[oc].length; k2++) if (!isEnd(paths[oc][k2], oc)) occ[paths[oc][k2]] = -1; paths[oc] = paths[oc].slice(0, at + 1); dragColor = oc; dragging = false; started = true; tutDone(); hud(); }
          }
          return;
        }
        if (cur === paths[dragColor][paths[dragColor].length - 1]) return;
        var at2 = paths[dragColor].indexOf(cur);
        if (at2 >= 0) { // 자기 길 중간을 잘라 거기까지만 남김
          for (var k3 = at2 + 1; k3 < paths[dragColor].length; k3++) if (!isEnd(paths[dragColor][k3], dragColor)) occ[paths[dragColor][k3]] = -1;
          paths[dragColor] = paths[dragColor].slice(0, at2 + 1); A.sfx('slide', 0.9); maybeWin(); hud(); return;
        }
        if (stepTo(cur)) { maybeWin(); hud(); }
        return;
      }
      if (k === 'Backspace') {
        if (dragColor < 0) return;
        var p = paths[dragColor];
        if (p && p.length > 1) { var lastCell = p.pop(); if (!isEnd(lastCell, dragColor)) occ[lastCell] = -1; A.sfx('slide', 0.9); hud(); }
        else if (p) { var cc = dragColor; dragColor = -1; clearColor(cc); }
        return;
      }
      if (k === 'u' || k === 'U' || (k === 'z' && (e.ctrlKey || e.metaKey))) { undo(); return; }
      if (k === 'c' || k === 'C') { clearAll(); return; }
      if ((k === 'h' || k === 'H') && !e.repeat) { hint(); return; }
      if (k === 'n' || k === 'N') { nextLevel(); return; }
    } });
  // 가로 화면 오른쪽 패널: 큰 버튼 3개 (점수판은 엔진이 패널로 옮김)
  if (S.panelSlot) {
    S.panelSlot.innerHTML = '<button class="gp-btn" id="pkUndo">되돌리기</button>' +
      '<button class="gp-btn" id="pkClear">전체 지우기</button>' +
      '<button class="gp-btn" id="pkHint">힌트 <span class="cnt">+20초</span></button>' + '<button class="gp-btn main" id="pkNext">다음 단계 ▶</button>';
    document.getElementById('pkUndo').addEventListener('click', function () { if (S.state === 'playing') undo(); });
    document.getElementById('pkClear').addEventListener('click', function () { if (S.state === 'playing') clearAll(); });
    document.getElementById('pkHint').addEventListener('click', hint);
    document.getElementById('pkNext').addEventListener('click', function () { if (S.state === 'playing') nextLevel(); });
  }
  loadProgress(); loadLevel(levelIdx);
})();
