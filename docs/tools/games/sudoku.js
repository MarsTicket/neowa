(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960, CS = 56, GX = 18, GY = 132;
  var PAD_Y = 708, PAD_H = 90, TOOL_Y = 872, TOOL_H = 60, land = false;
  // 화면 배치: 세로 540x960 (판 아래 숫자·도구), 가로 920x600 (판 왼쪽, 오른쪽에 3x3 숫자 버튼과 도구)
  function geo(sh) {
    land = !!sh.land; W = sh.W; H = sh.H;
    if (land) { CS = 60; GX = 30; GY = 30; } else { CS = 56; GX = 18; GY = 140; }
  }
  function padRect(d) {
    if (!land) return [GX + (d - 1) * CS + 3, PAD_Y, CS - 6, PAD_H];
    var w = (290 - 16) / 3, k = d - 1; return [600 + (k % 3) * (w + 8), 30 + Math.floor(k / 3) * (w + 8), w, w];
  }
  function toolRect(i) {
    if (!land) { var tw = (CS * 9) / 5; return [GX + i * tw + 3, TOOL_Y, tw - 6, TOOL_H]; }
    return [600, 332 + i * 50, 290, 44];
  }
  function inR(p, r) { return p.x >= r[0] && p.x <= r[0] + r[2] && p.y >= r[1] && p.y <= r[1] + r[3]; }
  var DIFFS = [{ clues: 40, base: 1000, name: '쉬움' }, { clues: 32, base: 2500, name: '보통' }, { clues: 26, base: 5000, name: '어려움' }, { clues: 30, base: 3000, name: '오늘의 퍼즐', daily: true }];
  // 오늘의 퍼즐: 날짜(로컬 YYYYMMDD) 시드 난수로 만들어서 오늘은 누구나 같은 판
  function today() { var d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
  function seeded(a) { return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  var rnd = Math.random, undoStack = [];
  var tut = A.get('neowa_sudoku_tut', '') !== '1', tutT = 0; // 첫 판 안내
  function isTouch() { return document.body.classList.contains('touch'); }
  var diff = +A.get('neowa_sudoku_diff', '0') || 0;
  var fx = new A.FX();
  // 3D 그림 (assets/arcade/3d/sudoku.js). 켜지지 않으면 아래 2D 그림으로 그대로 할 수 있음
  var G3 = { draw: function () { return false; } }, ev = [];
  (function () { var s = document.createElement('script'); s.src = '../assets/arcade/3d/tablekit.js?v=6'; s.onload = function () { A.popText(fx); A.table3D('sudoku', view, function (h) { G3 = h; }, 1); }; document.head.appendChild(s); })();
  function on3() { return !!G3.on; }
  var sol, given, val, notes, wrong, sel = { x: 4, y: 4 }, noteMode = false, mistakes = 0, hints = 0, time = 0, D, winT = 0, dyingT = 0, flash = [];

  /* ---------- 퍼즐 만들기 ---------- */
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function box(i) { return Math.floor(Math.floor(i / 9) / 3) * 3 + Math.floor((i % 9) / 3); }
  function candMask(g, i) {
    var r = Math.floor(i / 9), c = i % 9, m = 0, b = box(i), br = Math.floor(b / 3) * 3, bc = (b % 3) * 3;
    for (var k = 0; k < 9; k++) { m |= 1 << g[r * 9 + k]; m |= 1 << g[k * 9 + c]; m |= 1 << g[(br + Math.floor(k / 3)) * 9 + bc + k % 3]; }
    return ~m & 0x3fe; // 1~9 비트
  }
  function bits(m) { var out = []; for (var d = 1; d <= 9; d++) if (m & (1 << d)) out.push(d); return out; }
  function fill(g) {
    var best = -1, bm = 0, bc = 10;
    for (var i = 0; i < 81; i++) if (!g[i]) { var m = candMask(g, i), n = bits(m).length; if (n < bc) { bc = n; best = i; bm = m; if (n === 0) return false; } }
    if (best < 0) return true;
    var ds = shuffle(bits(bm));
    for (var k = 0; k < ds.length; k++) { g[best] = ds[k]; if (fill(g)) return true; }
    g[best] = 0; return false;
  }
  function countSol(g, limit) {
    var best = -1, bm = 0, bc = 10;
    for (var i = 0; i < 81; i++) if (!g[i]) { var m = candMask(g, i), n = bits(m).length; if (n < bc) { bc = n; best = i; bm = m; if (n === 0) return 0; } }
    if (best < 0) return 1;
    var total = 0, ds = bits(bm);
    for (var k = 0; k < ds.length; k++) { g[best] = ds[k]; total += countSol(g, limit - total); if (total >= limit) break; }
    g[best] = 0; return total;
  }
  function makePuzzle(clues) {
    var full = []; for (var i = 0; i < 81; i++) full.push(0); fill(full);
    var puz = full.slice(), order = shuffle(Array.apply(null, { length: 81 }).map(function (_, k) { return k; })), left = 81;
    for (var j = 0; j < order.length && left > clues; j++) {
      var idx = order[j], keep = puz[idx]; puz[idx] = 0;
      if (countSol(puz.slice(), 2) !== 1) puz[idx] = keep; else left--;
    }
    return { sol: full, puz: puz };
  }

  function reset() {
    D = DIFFS[diff];
    rnd = D.daily ? seeded(today() * 31 + 7) : Math.random;
    var p = makePuzzle(D.clues); rnd = Math.random;
    sol = p.sol; given = p.puz.map(function (v) { return v > 0; }); val = p.puz.slice();
    notes = []; wrong = []; for (var i = 0; i < 81; i++) { notes.push(0); wrong.push(false); }
    ev.length = 0; ev.push({ k: 'new' });
    mistakes = 0; hints = 0; time = 0; winT = 0; dyingT = 0; noteMode = false; flash = []; undoStack = []; tutT = 0;
    for (i = 0; i < 81; i++) if (!given[i]) { sel = { x: i % 9, y: Math.floor(i / 9) }; break; }
    fx.clear(); hud();
  }
  function idx() { return sel.y * 9 + sel.x; }
  // 되돌리기: 숫자·메모를 바꾸기 직전 상태를 저장 (실수·힌트 횟수는 되돌리지 않음)
  function snap() { undoStack.push({ val: val.slice(), notes: notes.slice(), wrong: wrong.slice(), sel: { x: sel.x, y: sel.y } }); if (undoStack.length > 80) undoStack.shift(); }
  function undo() {
    if (winT > 0 || dyingT > 0 || !undoStack.length) { A.sfx('wall'); return; }
    var h = undoStack.pop(); val = h.val; notes = h.notes; wrong = h.wrong; sel = h.sel;
    A.sfx('click', 0.8); fx.ring(GX + sel.x * CS + CS / 2, GY + sel.y * CS + CS / 2, '#ffe08a', 40, 0.3); hud();
  }
  // 자동 메모: 빈칸마다 지금 들어갈 수 있는 숫자를 모두 적어 줌 (되돌리기 가능)
  function autoNote() {
    if (winT > 0 || dyingT > 0) return; snap(); var g = val.map(function (v, k) { return wrong[k] ? 0 : v; });
    for (var i = 0; i < 81; i++) if (!g[i]) { val[i] = 0; wrong[i] = false; notes[i] = candMask(g, i); }
    A.sfx('deal', 1.2); hud();
  }
  function put(d) {
    if (winT > 0 || dyingT > 0) return;
    var i = idx(); if (given[i] || (val[i] && !wrong[i] && val[i] === sol[i])) { A.sfx('wall'); return; }
    if (noteMode) { snap(); if (val[i]) { val[i] = 0; wrong[i] = false; } notes[i] ^= 1 << d; A.sfx('tap', 1.3); return; }
    if (val[i] === d && wrong[i]) { A.sfx('wall'); return; } // 같은 오답을 다시 눌러도 실수로 세지 않음
    snap(); val[i] = d; notes[i] = 0; ev.push({ k: 'put', i: i, ok: d === sol[i] });
    if (d !== sol[i]) {
      wrong[i] = true; mistakes++; A.sfx('wrong'); A.vibrate(80); if (!on3()) fx.shake(5, 0.2);
      fx.text(GX + sel.x * CS + CS / 2, GY + sel.y * CS - 6, '✕', '#d8361f', 30);
      if (mistakes >= 3) { dyingT = 1.2; if (!on3()) fx.flashIt('#a02a1c', 0.4); }
    } else {
      wrong[i] = false; A.sfx('right', 1 + d * 0.04); if (tut) { tut = false; A.set('neowa_sudoku_tut', '1'); }
      clearNotes(i, d); celebrate(i);
      if (val.every(function (v, k) { return v === sol[k]; })) win();
    }
    hud();
  }
  function clearNotes(i, d) {
    var r = Math.floor(i / 9), c = i % 9, b = box(i);
    for (var k = 0; k < 81; k++) if (Math.floor(k / 9) === r || k % 9 === c || box(k) === b) notes[k] &= ~(1 << d);
  }
  function groupDone(list) { return list.every(function (k) { return val[k] === sol[k]; }); }
  function celebrate(i) {
    var r = Math.floor(i / 9), c = i % 9, b = box(i), groups = [];
    var row = [], col = [], bx = []; for (var k = 0; k < 81; k++) { if (Math.floor(k / 9) === r) row.push(k); if (k % 9 === c) col.push(k); if (box(k) === b) bx.push(k); }
    [row, col, bx].forEach(function (g) { if (groupDone(g)) groups.push(g); });
    groups.forEach(function (g) { g.forEach(function (k, n) { flash.push({ k: k, t: -n * 0.03 }); }); });
    if (groups.length) { A.sfx('line', 1 + groups.length * 0.1); fx.text(GX + c * CS + CS / 2, GY + r * CS - 10, groups.length > 1 ? '완성 ×' + groups.length : '완성!', '#ffe08a', 24); ev.push({ k: 'group', n: groups.length }); }
  }
  function erase() { var i = idx(); if (given[i] || (val[i] === sol[i])) return; if (!val[i] && !notes[i]) return; snap(); val[i] = 0; wrong[i] = false; notes[i] = 0; A.sfx('slide', 0.8); hud(); }
  function hint() {
    if (hints >= 3 || winT > 0 || dyingT > 0) { A.sfx('wall'); return; }
    var i = idx();
    if (given[i] || val[i] === sol[i]) { var empties = []; for (var k = 0; k < 81; k++) if (val[k] !== sol[k]) empties.push(k); if (!empties.length) return; i = A.pick(empties); sel = { x: i % 9, y: Math.floor(i / 9) }; }
    hints++; ev.push({ k: 'put', i: i, ok: true, hint: true }); val[i] = sol[i]; wrong[i] = false; notes[i] = 0; clearNotes(i, sol[i]);
    fx.ring(GX + sel.x * CS + CS / 2, GY + sel.y * CS + CS / 2, '#ffe08a', 60, 0.4); A.sfx('power');
    celebrate(i); if (val.every(function (v, k) { return v === sol[k]; })) win();
    hud();
  }
  function win() {
    winT = 2; A.sfx('win'); ev.push({ k: 'win' }); if (!on3()) fx.flashIt('#ffe9b0', 0.3);
    for (var k = 0; k < 81; k++) flash.push({ k: k, t: -((k % 9) + Math.floor(k / 9)) * 0.03 });
    if (!on3()) for (var i = 0; i < 6; i++) fx.burst(A.rand(80, W - 80), A.rand(150, 600), A.pick(['#2f5fa8', '#e7b04a', '#d8583f']), 26, 400, 0.9, 4);
  }
  function score() { return Math.max(100, Math.round(D.base + Math.max(0, D.base * 1.5 - time * D.base / 400) - hints * D.base * 0.15 - mistakes * D.base * 0.1)); }
  function fmtT(s) { s = Math.floor(s); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function update(dt) {
    fx.update(dt); if (!on3()) ev.length = 0;
    for (var i = flash.length - 1; i >= 0; i--) { flash[i].t += dt; if (flash[i].t > 0.5) flash.splice(i, 1); }
    if (winT > 0) {
      winT -= dt;
      if (winT <= 0) {
        // 최단 기록: 일반은 neowa_sudoku_time_<난이도>, 오늘의 퍼즐은 neowa_sudoku_daily_<YYYYMMDD>
        var k = D.daily ? 'neowa_sudoku_daily_' + today() : 'neowa_sudoku_time_' + diff, b = parseFloat(A.get(k, '0')) || 0, rec = !b || time < b; if (rec) A.set(k, time.toFixed(0));
        S.gameOver(score(), [['난이도', D.name], ['시간', fmtT(time) + (b && rec ? ' 🏅' : '')], [D.daily ? '오늘 최단' : '최단', fmtT(parseFloat(A.get(k, '0')))]], { kick: '모두 채웠어요!', win: true });
      }
      return;
    }
    if (dyingT > 0) { dyingT -= dt; if (dyingT <= 0) { var done = val.filter(function (v, k2) { return !given[k2] && v === sol[k2]; }).length, need = given.filter(function (g) { return !g; }).length; S.gameOver(Math.round(done / need * D.base * 0.3), [['난이도', D.name], ['채운 칸', done + '/' + need], ['시간', fmtT(time)]]); } return; }
    time += dt; hud();
  }
  // 3D 장면에 넘기는 상태
  var V = {}, DEMO = [5, 3, 0, 0, 7, 0, 0, 0, 0, 6, 0, 0, 1, 9, 5, 0, 0, 0, 0, 9, 8, 0, 0, 0, 0, 6, 0, 8, 0, 0, 0, 6, 0, 0, 0, 3, 4, 0, 0, 8, 0, 3, 0, 0, 1, 7, 0, 0, 0, 2, 0, 0, 0, 6, 0, 6, 0, 0, 0, 0, 2, 8, 0, 0, 0, 0, 4, 1, 9, 0, 0, 5, 0, 0, 0, 0, 8, 0, 0, 7, 9];
  var pressed = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  function view() { V.key = land ? 'l' : 'p'; V.land = land; V.CS = CS; V.GX = GX; V.GY = GY; V.val = val || DEMO; V.given = given; V.sol = sol; V.wrong = wrong; V.sel = val ? idx() : -1; V.flash = flash; V.pad = padRect; V.counts = counts(); V.ev = ev; V.lose = dyingT > 0; return V; }
  function counts() { var n = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; (val || DEMO).forEach(function (v, k) { if (v && (!val || v === sol[k])) n[v]++; }); return n; }
  function at3(x, y, z) { return on3() ? G3.mod.at(x, y, z) : { x: x, y: y }; }
  // 칸 바탕색: 고른 칸, 같은 숫자, 같은 줄·칸
  function tint(i) { if (!val) return 0; var si = idx(), sv = val[si]; if (i === si) return 3; if (sv && val[i] === sv && !wrong[i]) return 2; return i % 9 === sel.x || Math.floor(i / 9) === sel.y || box(i) === box(si) ? 1 : 0; }
  V.tint = tint;
  function render(c) {
    if (G3.draw(c, fx)) { ui(c); if (fx.pop) fx.pop(c, S); return; }
    var o = fx.offset(), vv = val || DEMO, i, d, L = CS * 9;
    c.save(); c.translate(o[0], o[1]);
    c.fillStyle = '#56708c'; c.fillRect(-10, -10, W + 20, H + 20);
    c.fillStyle = 'rgba(10,20,34,.35)'; A.rr(c, GX - 8, GY - 4, L + 18, L + 18, 12); c.fill(); c.fillStyle = '#b07a48'; A.rr(c, GX - 9, GY - 9, L + 18, L + 18, 12); c.fill(); c.fillStyle = '#fbf5e6'; c.fillRect(GX, GY, L, L);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (i = 0; i < 81; i++) {
      var px = GX + (i % 9) * CS, py = GY + Math.floor(i / 9) * CS, tn = tint(i), v = vv[i], gv = val ? given[i] : true; if (tn) { c.fillStyle = tn === 3 ? '#ffd86e' : tn === 2 ? '#ffe9ac' : '#e9eef0'; c.fillRect(px, py, CS, CS); }
      for (var f = 0; f < flash.length; f++) if (flash[f].k === i && flash[f].t > 0) { c.fillStyle = 'rgba(255,196,60,' + (0.8 * (1 - flash[f].t / 0.5)) + ')'; c.fillRect(px, py, CS, CS); }
      if (v) { c.fillStyle = val && wrong[i] ? '#d8361f' : gv ? '#2b2118' : '#2458b0'; c.font = (gv ? '800 ' : '700 ') + '32px "Pretendard Variable",system-ui'; c.fillText(String(v), px + CS / 2, py + CS / 2 + 1); }
    }
    for (i = 0; i <= 9; i++) { c.strokeStyle = i % 3 === 0 ? '#5a3a1e' : 'rgba(90,58,30,.3)'; c.lineWidth = i % 3 === 0 ? 3 : 1; c.beginPath(); c.moveTo(GX + i * CS, GY); c.lineTo(GX + i * CS, GY + L); c.moveTo(GX, GY + i * CS); c.lineTo(GX + L, GY + i * CS); c.stroke(); }
    var n = counts(); for (d = 1; d <= 9; d++) { var pr = padRect(d); c.fillStyle = 'rgba(10,20,34,.35)'; A.rr(c, pr[0], pr[1] + 5, pr[2], pr[3], 12); c.fill(); c.fillStyle = n[d] >= 9 ? '#a8b2ba' : '#f0d7a8'; A.rr(c, pr[0], pr[1], pr[2], pr[3], 12); c.fill(); }
    fx.draw(c); c.restore(); fx.drawFlash(c, W, H); ui(c); if (fx.pop) fx.pop(c, S);
  }
  // 표시와 글자, 단추: 2D와 3D 위에 똑같이 그림
  function ui(c) {
    if (!land && A.topShade && S.state !== 'ready') A.topShade(c, W, '18,30,46');
    c.textAlign = 'center'; c.textBaseline = 'middle'; var i, d, n = counts();
    if (val) for (i = 0; i < 81; i++) if (!val[i] && notes[i]) { c.font = '700 15px "Pretendard Variable",system-ui'; c.fillStyle = '#4a5f7c'; for (d = 1; d <= 9; d++) if (notes[i] & (1 << d)) { var hot = val[idx()] === d; if (hot) { c.fillStyle = '#d8481f'; } c.fillText(String(d), GX + (i % 9) * CS + ((d - 1) % 3 + 0.5) * CS / 3, GY + Math.floor(i / 9) * CS + (Math.floor((d - 1) / 3) + 0.5) * CS / 3 + 1); if (hot) c.fillStyle = '#4a5f7c'; } }
    // 고른 칸 테두리
    if (val && S.state !== 'ready') { var sp = at3(GX + (sel.x + 0.5) * CS, GY + (sel.y + 0.5) * CS, val[idx()] ? 9 : 0); c.strokeStyle = noteMode ? '#2f8a5a' : '#d8481f'; c.lineWidth = 4; A.rr(c, sp.x - CS / 2 + 2, sp.y - CS / 2 + 2, CS - 4, CS - 4, 9); c.stroke(); }
    // 숫자 버튼 글자: 숫자와 남은 개수
    for (d = 1; d <= 9; d++) { var pr = padRect(d), done = n[d] >= 9, q = at3(pr[0] + pr[2] / 2, pr[1] + pr[3] * 0.42, 14); c.globalAlpha = done ? 0.4 : 1; c.fillStyle = noteMode ? '#1f6a42' : '#3a2412'; c.font = '800 ' + (land ? 42 : 34) + 'px "Pretendard Variable",system-ui'; c.fillText(String(d), q.x, q.y); c.fillStyle = 'rgba(70,46,24,.85)'; c.font = '700 ' + (land ? 15 : 14) + 'px "Pretendard Variable",system-ui'; c.fillText(done ? '✓' : String(9 - n[d]), q.x, q.y + pr[3] * 0.33); c.globalAlpha = 1; }
    if (S.state === 'ready') return;
    var tools = [['되돌리기', false], ['지우기', false], [noteMode ? '메모 켜짐' : '메모', noteMode], ['자동 메모', false], ['힌트 ' + (3 - hints), false]];
    for (i = 0; i < 5; i++) { var tr = toolRect(i); c.fillStyle = 'rgba(8,16,28,.4)'; A.rr(c, tr[0], tr[1] + 4, tr[2], tr[3], 14); c.fill(); c.fillStyle = tools[i][1] ? '#2f8a5a' : i === 4 ? '#9a5a28' : '#2f435c'; A.rr(c, tr[0], tr[1], tr[2], tr[3], 14); c.fill(); c.strokeStyle = 'rgba(255,240,214,.4)'; c.lineWidth = 2; c.stroke(); c.font = '700 ' + (land ? 20 : 17) + 'px "Pretendard Variable",system-ui'; c.fillStyle = '#fff6e6'; c.fillText(tools[i][0], tr[0] + tr[2] / 2, tr[1] + tr[3] / 2 + 1); }
    if (tut && val && S.state === 'playing' && winT <= 0 && dyingT <= 0) drawTut(c);
  }
  // 첫 판 안내: 고른 칸을 깜빡이고, 판 아래쪽에 말풍선
  function drawTut(c) {
    tutT += 1 / 60;
    var touch = isTouch(), l1 = touch ? '① 빈 칸을 탭 → ② 숫자 버튼을 탭' : '방향키(또는 클릭)로 칸 고르고 숫자키 1~9', l2 = '줄·세로줄·굵은 3×3 칸마다 1~9가 한 번씩';
    var a = Math.min(1, tutT * 3), bw = 470, bx = GX + (9 * CS - bw) / 2, by = GY + 9 * CS - 104;
    c.globalAlpha = a * 0.93; c.fillStyle = '#2b2a3a'; A.rr(c, bx, by, bw, 92, 18); c.fill(); c.strokeStyle = 'rgba(255,230,180,.7)'; c.lineWidth = 2; c.stroke(); c.globalAlpha = a;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#ffe2a0'; c.font = '800 21px "Pretendard Variable",system-ui'; c.fillText(l1, bx + bw / 2, by + 32);
    c.fillStyle = 'rgba(255,248,234,.9)'; c.font = '600 16px "Pretendard Variable",system-ui'; c.fillText(l2, bx + bw / 2, by + 64);
    var pr = 0.5 + 0.5 * Math.sin(S.time * 6); c.strokeStyle = 'rgba(216,72,40,' + (0.5 + pr * 0.5) + ')'; c.lineWidth = 3; c.strokeRect(GX + sel.x * CS + 2, GY + sel.y * CS + 2, CS - 4, CS - 4);
    c.globalAlpha = 1;
  }
  var lastHud = '';
  function hud() {
    if (!D) return;
    var k = Math.floor(time) + '|' + mistakes + '|' + hints; if (k === lastHud) return; lastHud = k;
    document.getElementById('hA').textContent = A.fmt(score());
    document.getElementById('hB').textContent = fmtT(time);
    document.getElementById('hC').textContent = mistakes + '/3';
    document.getElementById('hMult').textContent = D.name;
    if (pEl.score) { pEl.score.textContent = A.fmt(score()); pEl.time.textContent = fmtT(time); pEl.mis.textContent = mistakes + '/3'; }
  }
  var pEl = {};
  var stage = document.getElementById('stage');
  stage.addEventListener('pointerdown', function (e) {
    if (S.state !== 'playing') return;
    var p = S.toLocal(e);
    if (p.x >= GX && p.x < GX + 9 * CS && p.y >= GY && p.y < GY + 9 * CS) { sel = { x: Math.floor((p.x - GX) / CS), y: Math.floor((p.y - GY) / CS) }; A.sfx('select'); return; }
    for (var d = 1; d <= 9; d++) if (inR(p, padRect(d))) { put(d); return; }
    for (var t = 0; t < 5; t++) if (inR(p, toolRect(t))) { if (t === 0) undo(); else if (t === 1) erase(); else if (t === 3) autoNote(); else if (t === 2) { noteMode = !noteMode; A.sfx('select', noteMode ? 1.2 : 0.9); } else hint(); return; }
  });
  var dbtns = document.querySelectorAll('[data-diff]');
  function paintDiff() { dbtns.forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-diff') === diff); }); }
  dbtns.forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); diff = +b.getAttribute('data-diff'); A.set('neowa_sudoku_diff', diff); A.sfx('click'); paintDiff(); }); });
  paintDiff();
  var S = new A.Shell({
    id: 'sudoku', W: W, H: H, land: [920, 600], bloom: 0, onResize: geo, reset: reset, update: update, idle: function (dt) { fx.update(dt); }, render: render,
    keydown: function (e) {
      var k = e.key;
      if (k === 'ArrowLeft' || k === 'a') sel.x = (sel.x + 8) % 9;
      else if (k === 'ArrowRight' || k === 'd') sel.x = (sel.x + 1) % 9;
      else if (k === 'ArrowUp' || k === 'w') sel.y = (sel.y + 8) % 9;
      else if (k === 'ArrowDown' || k === 's') sel.y = (sel.y + 1) % 9;
      else if (/^[1-9]$/.test(k)) put(+k);
      else if (k === 'Backspace' || k === 'Delete' || k === '0') { e.preventDefault(); erase(); }
      else if (k === 'n' || k === 'N') { noteMode = !noteMode; A.sfx('select', noteMode ? 1.2 : 0.9); }
      else if (k === 'm' || k === 'M') autoNote();
      else if (k === 'h' || k === 'H') hint();
      else if (k === 'u' || k === 'U' || ((k === 'z' || k === 'Z') && (e.ctrlKey || e.metaKey))) { e.preventDefault(); undo(); }
    }
  });
  // 가로 화면: 점수판은 오른쪽 패널로 (게임판 위 점수판은 판을 가리므로 숨김)
  document.querySelector('.g-hud').setAttribute('data-land-hide', '');
  S.panelSlot.innerHTML = '<div class="g-card gp-stats"><div><span>SCORE</span><b id="pkScore">0</b></div><div><span>TIME</span><b id="pkTime">0:00</b></div><div><span>MISTAKE</span><b id="pkMis">0/3</b></div></div>';
  pEl = { score: document.getElementById('pkScore'), time: document.getElementById('pkTime'), mis: document.getElementById('pkMis') };
})();
