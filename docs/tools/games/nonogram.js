(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960;
  var fx = new A.FX();
  var diff = +A.get('neowa_nonogram_diff', '0') || 0, SIZES = [5, 8, 10, 10]; // 4번째 = 오늘의 퍼즐 (10x10)
  // 오늘의 퍼즐: 날짜(로컬 YYYYMMDD) 시드 난수 → 오늘은 누구나 같은 그림
  function today() { var d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
  function seeded(a) { return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  var rnd = Math.random;
  var tut = A.get('neowa_nonogram_tut', '') !== '1', tutT = 0; // 첫 판 안내
  function isTouch() { return document.body.classList.contains('touch'); }
  var N, sol, st, rowC, colC, CS, GX, GY, mistakes, time, xMode, done, dyingT, cur = { x: 0, y: 0 }, kbd = false, paint = null, hints = 3, givens = [];
  function clues(line) { var r = [], run = 0; line.forEach(function (v) { if (v) run++; else if (run) { r.push(run); run = 0; } }); if (run) r.push(run); return r.length ? r : [0]; }
  // 줄 풀이: 단서와 현재 알려진 칸(1 칠함, -1 빈칸, 0 모름)으로 가능한 배치를 모두 따져 확정 칸을 찾음
  function lineSolve(cl, known) {
    var n = known.length, can1 = new Array(n).fill(false), can0 = new Array(n).fill(false), any = false;
    if (cl.length === 1 && cl[0] === 0) cl = [];
    var cur = new Array(n).fill(0);
    (function rec(k, pos) {
      if (k === cl.length) { for (var i = pos; i < n; i++) if (known[i] === 1) return; for (i = pos; i < n; i++) cur[i] = 0; any = true; for (i = 0; i < n; i++) { if (cur[i]) can1[i] = true; else can0[i] = true; } return; }
      var len = cl[k], rest = 0; for (var j = k + 1; j < cl.length; j++) rest += cl[j] + 1;
      for (var s = pos; s + len + rest <= n; s++) {
        var ok = true; for (var i = pos; i < s; i++) if (known[i] === 1) { ok = false; break; } if (!ok) break;
        for (i = s; i < s + len; i++) if (known[i] === -1) { ok = false; break; }
        if (ok && s + len < n && known[s + len] === 1) ok = false;
        if (!ok) continue;
        for (i = pos; i < s; i++) cur[i] = 0; for (i = s; i < s + len; i++) cur[i] = 1; if (s + len < n) cur[s + len] = 0;
        rec(k + 1, s + len + 1);
      }
    })(0, 0);
    if (!any) return null;
    return known.map(function (v, i) { return v !== 0 ? v : can1[i] && !can0[i] ? 1 : can0[i] && !can1[i] ? -1 : 0; });
  }
  // 줄 풀이를 되풀이해 확정할 수 있는 칸을 모두 채운 판을 돌려줌 (모순이면 null)
  function solveLines(rc, cc, start) {
    var g = start ? start.slice() : []; if (!start) for (var i = 0; i < N * N; i++) g.push(0);
    for (var it = 0; it < 60; it++) {
      var changed = false;
      for (var r = 0; r < N; r++) { var row = g.slice(r * N, r * N + N), nr = lineSolve(rc[r], row); if (!nr) return false; for (var x = 0; x < N; x++) if (nr[x] !== row[x]) { g[r * N + x] = nr[x]; changed = true; } }
      for (var c = 0; c < N; c++) { var col = []; for (var y = 0; y < N; y++) col.push(g[y * N + c]); var nc = lineSolve(cc[c], col); if (!nc) return false; for (y = 0; y < N; y++) if (nc[y] !== col[y]) { g[y * N + c] = nc[y]; changed = true; } }
      if (!changed) break;
    }
    return g;
  }
  function uniqueByLines(rc, cc) { var g = solveLines(rc, cc); return !!g && g.every(function (v) { return v !== 0; }); }
  // 판 위치·칸 크기 (세로 540x960 / 가로 720x720 정사각형: 단서 포함 판이 화면을 꽉 채움)
  function place() {
    if (!rowC) return;
    var maxR = Math.max.apply(null, rowC.map(function (a) { return a.length; })), maxC = Math.max.apply(null, colC.map(function (a) { return a.length; }));
    var tw = N + maxR * 0.55, th = N + maxC * 0.75;
    if (land) {
      CS = Math.floor(Math.min((W - 40) / tw, (H - 40) / th));
      GX = Math.round((W - tw * CS) / 2 + maxR * CS * 0.55); GY = Math.round((H - th * CS) / 2 + maxC * CS * 0.75);
    } else {
      CS = Math.floor(Math.min(530 / tw, 700 / th));
      GX = Math.round((W - N * CS - maxR * CS * 0.55) / 2 + maxR * CS * 0.55); GY = Math.round(108 + (740 - th * CS) / 2 + maxC * CS * 0.75);
    }
  }
  var land = false;
  function geo(sh) { land = !!sh.land; W = sh.W; H = sh.H; place(); }
  function setup() {
    N = SIZES[diff]; rnd = diff === 3 ? seeded(today() * 17 + 5) : Math.random;
    for (var tries = 0; tries < 80; tries++) {
      sol = []; for (var i = 0; i < N * N; i++) sol.push(rnd() < 0.58 ? 1 : 0);
      rowC = []; colC = []; for (var r = 0; r < N; r++) rowC.push(clues(sol.slice(r * N, r * N + N)));
      for (var c = 0; c < N; c++) { var col = []; for (var y = 0; y < N; y++) col.push(sol[y * N + c]); colC.push(clues(col)); }
      if (uniqueByLines(rowC, colC)) break;
    }
    // 그래도 줄 풀이만으로 안 풀리면, 막히는 칸을 하나씩 미리 열어 줘서 반드시 논리로 풀리게 함
    givens = [];
    var known = solveLines(rowC, colC);
    for (var guard = 0; guard < N * N && known; guard++) {
      var open = []; for (i = 0; i < N * N; i++) if (!known[i]) open.push(i);
      if (!open.length) break;
      var gi = open[Math.floor(rnd() * open.length)]; givens.push(gi);
      known[gi] = sol[gi] ? 1 : -1; known = solveLines(rowC, colC, known);
    }
    place();
    st = []; for (i = 0; i < N * N; i++) st.push(0);
    givens.forEach(function (k) { st[k] = sol[k] ? 1 : -1; });
  }
  function reset() { mistakes = 0; time = 0; xMode = false; done = 0; dyingT = 0; hints = 3; paint = null; tutT = 0; setup(); rnd = Math.random; fx.clear(); hud(); }
  function lineDone(i) { // 줄 완성 시 남은 칸 X 자동
    var x = i % N, y = Math.floor(i / N), k;
    var rowOk = true; for (k = 0; k < N; k++) if (sol[y * N + k] && st[y * N + k] !== 1) rowOk = false;
    if (rowOk) { A.sfx('match', 1.2); for (k = 0; k < N; k++) if (!st[y * N + k]) st[y * N + k] = -1; }
    var colOk = true; for (k = 0; k < N; k++) if (sol[k * N + x] && st[k * N + x] !== 1) colOk = false;
    if (colOk) { A.sfx('match', 1.3); for (k = 0; k < N; k++) if (!st[k * N + x]) st[k * N + x] = -1; }
  }
  function act(i, asX) {
    if (S.state !== 'playing' || done || dyingT > 0 || st[i] !== 0) return false;
    var miss = false;
    if (asX) { if (sol[i]) { mistake(i, 1); miss = true; } else { st[i] = -1; A.sfx('tap', 0.8); } }
    else { if (!sol[i]) { mistake(i, -1); miss = true; } else { st[i] = 1; A.sfx('place', 1.2); lineDone(i); if (tut) { tut = false; A.set('neowa_nonogram_tut', '1'); } } }
    if (sol.every(function (v, k) { return !v || st[k] === 1; })) { done = 1.4; A.sfx('win'); st = st.map(function (v, k) { return sol[k] ? 1 : -1; }); for (var j = 0; j < 4; j++) fx.burst(A.rand(100, W - 100), A.rand(250, 700), '#ff9e4d', 20, 300, 0.7, 4); }
    hud(); return miss ? 'miss' : true;
  }
  // 힌트: 지금 칠한 상태에서 줄 풀이로 확정되는 칸 하나를 대신 채워 줌
  function useHint() {
    if (S.state !== 'playing' || done || dyingT > 0 || hints <= 0) { A.sfx('wall'); return; }
    var g = solveLines(rowC, colC, st), cand = [], fill = [];
    for (var i = 0; i < N * N; i++) if (!st[i] && g && g[i]) { cand.push(i); if (sol[i]) fill.push(i); }
    if (!cand.length) for (i = 0; i < N * N; i++) if (!st[i]) cand.push(i);
    if (!cand.length) { A.sfx('wall'); return; }
    var k = A.pick(fill.length ? fill : cand);
    hints--; A.sfx('power');
    fx.ring(GX + (k % N + 0.5) * CS, GY + (Math.floor(k / N) + 0.5) * CS, '#5ee7ff', CS * 1.3, 0.5);
    cur = { x: k % N, y: Math.floor(k / N) };
    act(k, !sol[k]);
  }
  function mistake(i, val) { mistakes++; st[i] = val; A.sfx('wrong'); A.vibrate(80); fx.shake(5, 0.2); fx.text(GX + (i % N + 0.5) * CS, GY + Math.floor(i / N) * CS, '✕', '#ff4d6d', 24); if (mistakes >= 3) { dyingT = 1.2; fx.flashIt('#ff2244', 0.4); } }
  function score() { var b = [300, 1200, 3000, 3000][diff]; return Math.max(Math.round(b * 0.5), Math.round(b * 2 - time * b / 300 - mistakes * b * 0.2 - (3 - hints) * b * 0.1)); }
  function fmt(s) { s = Math.floor(s); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function update(dt) {
    fx.update(dt);
    if (done > 0) { done -= dt; if (done <= 0) {
      // 최단 기록: 크기별 neowa_nonogram_time_<난이도>, 오늘의 퍼즐은 neowa_nonogram_daily_<YYYYMMDD>
      var k = diff === 3 ? 'neowa_nonogram_daily_' + today() : 'neowa_nonogram_time_' + diff, b = parseFloat(A.get(k, '0')) || 0, rec = !b || time < b; if (rec) A.set(k, time.toFixed(0));
      S.gameOver(score(), [[diff === 3 ? '오늘의 퍼즐' : '크기', N + '×' + N], ['시간', fmt(time) + (b && rec ? ' 🏅' : '')], [diff === 3 ? '오늘 최단' : '최단', fmt(parseFloat(A.get(k, '0')) || time)]], { kick: 'SOLVED!', win: true }); } return; }
    if (dyingT > 0) { dyingT -= dt; if (dyingT <= 0) { var got = st.filter(function (v, k) { return v === 1 && sol[k]; }).length, need = sol.filter(Boolean).length; S.gameOver(Math.round(got / need * [100, 300, 600, 600][diff]), [['크기', N + '×' + N], ['칠한 칸', got + '/' + need]]); } return; }
    time += dt; hud();
  }
  function render(c) {
    var o = fx.offset();
    c.save(); c.translate(o[0], o[1]);
    c.fillStyle = '#100802'; c.fillRect(-10, -10, W + 20, H + 20);
    if (!sol) setup();
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 ' + Math.max(11, Math.round(CS * 0.4)) + 'px "Chakra Petch",system-ui';
    var demo = !st || S.state === 'ready';
    rowC.forEach(function (cl, y) { var ok = !demo && cl.join() === clues(st.slice(y * N, y * N + N).map(function (v) { return v === 1 ? 1 : 0; })).join(); c.fillStyle = ok ? 'rgba(255,158,77,.4)' : '#ffd6b0'; cl.slice().reverse().forEach(function (v, k) { c.fillText(String(v), GX - CS * 0.35 - k * CS * 0.55, GY + (y + 0.5) * CS); }); });
    colC.forEach(function (cl, x) { var col = []; for (var y = 0; y < N; y++) col.push(st[y * N + x] === 1 ? 1 : 0); var ok = !demo && cl.join() === clues(col).join(); c.fillStyle = ok ? 'rgba(255,158,77,.4)' : '#ffd6b0'; cl.slice().reverse().forEach(function (v, k) { c.fillText(String(v), GX + (x + 0.5) * CS, GY - CS * 0.4 - k * CS * 0.72); }); });
    for (var i = 0; i < N * N; i++) {
      var x = i % N, y = Math.floor(i / N), px = GX + x * CS, py = GY + y * CS, v = st[i];
      c.fillStyle = (x + y) % 2 ? '#1e140a' : '#24180c'; c.fillRect(px, py, CS, CS);
      if (v === 1) { c.fillStyle = sol[i] ? '#ff9e4d' : '#ff4d6d'; c.fillRect(px + 2, py + 2, CS - 4, CS - 4); }
      if (v === -1) { c.strokeStyle = sol[i] ? '#ff4d6d' : 'rgba(255,214,176,.4)'; c.lineWidth = 2; c.beginPath(); c.moveTo(px + CS * 0.3, py + CS * 0.3); c.lineTo(px + CS * 0.7, py + CS * 0.7); c.moveTo(px + CS * 0.7, py + CS * 0.3); c.lineTo(px + CS * 0.3, py + CS * 0.7); c.stroke(); }
    }
    c.strokeStyle = 'rgba(255,214,176,.25)'; c.lineWidth = 1;
    for (i = 0; i <= N; i++) { c.lineWidth = i % 5 === 0 ? 2.5 : 1; c.beginPath(); c.moveTo(GX + i * CS, GY); c.lineTo(GX + i * CS, GY + N * CS); c.stroke(); c.beginPath(); c.moveTo(GX, GY + i * CS); c.lineTo(GX + N * CS, GY + i * CS); c.stroke(); }
    // 누르고 있는 줄: 손가락에 가려도 어느 칸인지, 어느 단서를 보는지 알 수 있게 밝힘
    if (paint && S.state === 'playing' && !done) { var px0 = paint.i0 % N, py0 = Math.floor(paint.i0 / N); c.fillStyle = 'rgba(255,214,176,.14)'; c.fillRect(0, GY + py0 * CS, GX + N * CS, CS); c.fillRect(GX + px0 * CS, 100, CS, GY + N * CS - 100); }
    if (kbd && S.state === 'playing') { c.strokeStyle = '#fff'; c.lineWidth = 3; c.strokeRect(GX + cur.x * CS + 1, GY + cur.y * CS + 1, CS - 2, CS - 2); }
    var by = 872;
    if (!land) [['칠하기', !xMode], ['✕ 빈칸', xMode], ['힌트 ' + hints, false]].forEach(function (b, k) { var bx = btnX(k), off = k === 2 && (!hints || S.state !== 'playing'); c.fillStyle = b[1] ? '#ff9e4d' : k === 2 ? 'rgba(94,231,255,' + (off ? 0.04 : 0.12) + ')' : 'rgba(255,255,255,.06)'; A.rr(c, bx, by, BW, 60, 16); c.fill(); c.fillStyle = b[1] ? '#2a1200' : k === 2 ? (off ? 'rgba(255,255,255,.3)' : '#5ee7ff') : '#ffd6b0'; c.font = '700 18px "Pretendard Variable",system-ui'; c.fillText(b[0], bx + BW / 2, by + 31); });
    btnY = by;
    if (tut && st && S.state === 'playing' && !done && dyingT <= 0) drawTut(c);
    fx.draw(c); c.restore(); fx.drawFlash(c, W, H);
  }
  var btnY = 872, BW = 164;
  // 첫 판 안내: 판 아래쪽 말풍선 + 단서 숫자 쪽 깜빡임
  function drawTut(c) {
    tutT += 1 / 60;
    var l1 = '왼쪽·위 숫자 = 그 줄에 이어서 칠할 칸 수', l2 = isTouch() ? '확실한 칸을 탭해서 칠하세요 · 끌면 한 줄 여러 칸' : '확실한 칸을 클릭(Space)해서 칠하세요';
    var a = Math.min(1, tutT * 3), bw = Math.min(W - 30, 490), bx = (W - bw) / 2, by = land ? H - 104 : btnY - 104;
    c.globalAlpha = a * 0.93; c.fillStyle = '#231204'; A.rr(c, bx, by, bw, 92, 18); c.fill(); c.strokeStyle = '#ff9e4d'; c.lineWidth = 2; c.stroke(); c.globalAlpha = a;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#ff9e4d'; c.font = '800 20px "Pretendard Variable",system-ui'; c.fillText(l1, W / 2, by + 32);
    c.fillStyle = 'rgba(255,214,176,.85)'; c.font = '600 16px "Pretendard Variable",system-ui'; c.fillText(l2, W / 2, by + 64);
    var pr = 0.5 + 0.5 * Math.sin(S.time * 6); c.strokeStyle = 'rgba(255,209,102,' + (0.4 + pr * 0.6) + ')'; c.lineWidth = 3;
    c.strokeRect(GX - CS * 0.1 - (GX - 20), GY, GX - 20, CS); c.strokeRect(GX, GY - CS * 0.1 - (GY - (land ? 20 : 110)), CS, GY - (land ? 20 : 110));
    c.globalAlpha = 1;
  }
  function btnX(k) { return 14 + k * 174; }
  function hud() { document.getElementById('hA').textContent = A.fmt(score()); document.getElementById('hB').textContent = mistakes + '/3'; document.getElementById('hC').textContent = fmt(time); document.getElementById('hMult').textContent = N + '×' + N; paintPanel(); }
  var pEl = {};
  function paintPanel() {
    if (!pEl.score) return;
    var play = S && S.state === 'playing';
    // 매 프레임 불리므로 바뀐 것만 다시 씀
    var key = (mistakes != null ? score() + '|' + mistakes + '|' + Math.floor(time) : '-') + '|' + xMode + '|' + hints + '|' + play;
    if (key === pEl.last) return; pEl.last = key;
    if (mistakes != null) { pEl.score.textContent = A.fmt(score()); pEl.mis.textContent = mistakes + '/3'; pEl.time.textContent = fmt(time); }
    pEl.mode.innerHTML = xMode ? '✕ 빈칸 표시 중 <span class="cnt">눌러서 칠하기로</span>' : '■ 칠하는 중 <span class="cnt">눌러서 ✕로</span>';
    pEl.mode.disabled = !play; pEl.hintN.textContent = hints; pEl.hint.disabled = !play || hints <= 0;
  }
  function toggleMode() { if (S.state !== 'playing') return; xMode = !xMode; A.sfx('click'); paintPanel(); }
  var stage = document.getElementById('stage');
  function cellAt(p) { var x = Math.floor((p.x - GX) / CS), y = Math.floor((p.y - GY) / CS); return x >= 0 && y >= 0 && x < N && y < N ? y * N + x : -1; }
  stage.addEventListener('pointerdown', function (e) {
    if (S.state !== 'playing') return; kbd = false; var p = S.toLocal(e);
    if (!land && p.y > btnY && p.y < btnY + 60) { var bk = Math.floor((p.x - btnX(0) + 5) / 174); if (bk === 0 || bk === 1) { xMode = bk === 1; A.sfx('select', xMode ? 0.9 : 1.2); } else if (bk === 2) useHint(); return; }
    var i = cellAt(p); if (i < 0) return; paint = { id: e.pointerId, x: e.button === 2 || xMode, i0: i, axis: 0 }; if (act(i, paint.x) === 'miss') paint.dead = true; try { stage.setPointerCapture(e.pointerId); } catch (er) {}
  });
  // 끌어서 칠하기: 처음 움직인 방향(가로/세로) 한 줄로만, 실수가 나면 그 손짓은 멈춤 (한 번에 실수 여러 개 방지)
  stage.addEventListener('pointermove', function (e) {
    if (!paint || paint.id !== e.pointerId || paint.dead) return;
    var i = cellAt(S.toLocal(e)); if (i < 0 || i === paint.i0) return;
    var x0 = paint.i0 % N, y0 = Math.floor(paint.i0 / N), x = i % N, y = Math.floor(i / N);
    if (!paint.axis) paint.axis = Math.abs(x - x0) >= Math.abs(y - y0) ? 1 : 2;
    if (paint.axis === 1) i = y0 * N + x; else i = y * N + x0;
    if (act(i, paint.x) === 'miss') paint.dead = true;
  });
  stage.addEventListener('pointerup', function () { paint = null; }); stage.addEventListener('pointercancel', function () { paint = null; }); stage.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  var dbtns = document.querySelectorAll('[data-diff]');
  function pd() { dbtns.forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-diff') === diff); }); }
  dbtns.forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); diff = +b.getAttribute('data-diff'); A.set('neowa_nonogram_diff', diff); A.sfx('click'); pd(); sol = null; st = null; }); }); pd();
  var S = new A.Shell({ id: 'nonogram', W: W, H: H, land: [720, 720], onResize: geo, reset: reset, update: update, idle: function (dt) { fx.update(dt); }, render: render,
    keydown: function (e) { kbd = true; var k = e.key;
      if (k === 'ArrowLeft' || k === 'a') cur.x = Math.max(0, cur.x - 1); if (k === 'ArrowRight' || k === 'd') cur.x = Math.min(N - 1, cur.x + 1);
      if (k === 'ArrowUp' || k === 'w') cur.y = Math.max(0, cur.y - 1); if (k === 'ArrowDown' || k === 's') cur.y = Math.min(N - 1, cur.y + 1);
      if ((k === ' ' || k === 'Enter') && !e.repeat) act(cur.y * N + cur.x, false); if ((k === 'x' || k === 'X') && !e.repeat) act(cur.y * N + cur.x, true); if ((k === 'h' || k === 'H') && !e.repeat) useHint(); } });
  // 가로 화면 오른쪽 패널: 점수판 + 칠하기/빈칸 전환 큰 버튼 + 힌트
  document.querySelector('.g-hud').setAttribute('data-land-hide', '');
  S.panelSlot.innerHTML = '<div class="g-card gp-stats"><div><span>SCORE</span><b id="pkScore">0</b></div><div><span>MISTAKE</span><b id="pkMis">0/3</b></div><div><span>TIME</span><b id="pkTime">0:00</b></div></div>' +
    '<button class="gp-btn main" id="pkMode"></button>' +
    '<button class="gp-btn" id="pkHint"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/></svg>힌트 <span class="cnt" id="pkHintN">3</span></button>';
  pEl = { score: document.getElementById('pkScore'), mis: document.getElementById('pkMis'), time: document.getElementById('pkTime'), mode: document.getElementById('pkMode'), hint: document.getElementById('pkHint'), hintN: document.getElementById('pkHintN') };
  pEl.mode.addEventListener('click', toggleMode); pEl.hint.addEventListener('click', function () { useHint(); paintPanel(); });
  new MutationObserver(function () { paintPanel(); }).observe(document.body, { attributes: true, attributeFilter: ['data-state'] });
  paintPanel();
})();
