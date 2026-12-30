(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960;
  var fx = new A.FX();
  // 3D 그림 (assets/arcade/3d/slide.js). 켜지지 않으면 아래 2D 그림으로 그대로 할 수 있음
  var G3 = { draw: function () { return false; } }, ev = [];
  (function () { var s = document.createElement('script'); s.src = '../assets/arcade/3d/tablekit.js?v=5'; s.onload = function () { A.popText(fx); A.table3D('slide', view, function (h) { G3 = h; }, 1); }; document.head.appendChild(s); })();
  function on3() { return !!G3.on; }
  var diff = +A.get('neowa_slide_diff', '0') || 0, land = false, N, CS, GX, GY, tiles, empty, moves, time, done, anim, cur;
  // 세로: 540×960 / 가로 화면: 720×720 정사각형 판 (점수판은 오른쪽 패널로)
  function layout() { N = 3 + sz(); if (land) { CS = Math.floor(660 / N); GX = (W - N * CS) / 2; GY = (H - N * CS) / 2; } else { CS = Math.floor(496 / N); GX = (W - N * CS) / 2; GY = A.ui.MID - N * CS / 2; } }
  function geo(sh) { land = !!sh.land; W = sh.W; H = sh.H; layout(); }
  // 오늘의 퍼즐: 로컬 날짜(YYYYMMDD)로 시드를 고정 → 오늘은 누구나 같은 판
  function ymd() { var d = new Date(); return '' + d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2); }
  function seeded(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // 첫 플레이 안내: 처음 한 판에만 판 위에 손가락 안내를 띄우고, 첫 올바른 행동을 하면 사라짐 (neowa_slide_tut = 1)
  var tut = A.get('neowa_slide_tut', '') !== '1';
  function tutDone() { if (tut) { tut = false; A.set('neowa_slide_tut', '1'); } }
  function isTouch() { return document.body.classList.contains('touch'); }
  function drawTut(c, x, y, msg, up) {
    if (!tut || S.state !== 'playing') return;
    var t = S.time, by = up ? y - 70 : y + 70;
    c.save(); c.textAlign = 'center'; c.textBaseline = 'middle';
    var rr = 26 + 6 * Math.sin(t * 6); c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 8; c.beginPath(); c.arc(x, y, rr, 0, 7); c.stroke(); c.strokeStyle = 'rgba(255,255,255,' + (0.6 + 0.4 * Math.sin(t * 6)) + ')'; c.lineWidth = 4; c.stroke();
    c.font = '700 18px "Pretendard Variable",system-ui'; var w = Math.min(W - 24, c.measureText(msg).width + 32), bx = A.clamp(x, w / 2 + 12, W - w / 2 - 12);
    c.fillStyle = 'rgba(0,0,0,.78)'; A.rr(c, bx - w / 2, by - 22, w, 44, 14); c.fill(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = '#fff'; c.fillText(msg, bx, by + 1);
    c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); var ay = up ? y - 44 + 4 * Math.sin(t * 6) : y + 44 - 4 * Math.sin(t * 6), d = up ? -1 : 1; c.moveTo(x, ay - d * 10); c.lineTo(x - 9, ay + d * 2); c.lineTo(x + 9, ay + d * 2); c.closePath(); c.fill();
    c.restore();
  }
  var DAILY = 3; // 난이도 버튼 4번째 = 오늘의 퍼즐 (4×4)
  function sz() { return diff === DAILY ? 1 : diff; }
  function solved() { for (var i = 0; i < N * N - 1; i++) if (tiles[i] !== i + 1) return false; return true; }
  function swap(i) { var t = tiles[i]; tiles[i] = 0; tiles[empty] = t; anim[t] = { from: i, t: 0 }; empty = i; }
  function reset() {
    layout(); tiles = []; for (var i = 1; i < N * N; i++) tiles.push(i); tiles.push(0); empty = N * N - 1; anim = {};
    // 빈칸을 무작위로 많이 움직여 섞음 → 항상 풀 수 있음
    var rnd = diff === DAILY ? seeded(+ymd() * 7 + (reset.re || 0)) : Math.random;
    var last = -1; for (var k = 0; k < 220 * N; k++) { var opts = nb(empty).filter(function (j) { return j !== last; }); var j = opts[Math.floor(rnd() * opts.length)]; last = empty; var t = tiles[j]; tiles[j] = 0; tiles[empty] = t; empty = j; }
    if (solved()) { reset.re = (reset.re || 0) + 1; return reset(); } reset.re = 0;
    moves = 0; time = 0; done = 0; anim = {}; cur = empty; btCache = bestTime(); ev.length = 0; ev.push({ k: 'new' }); fx.clear(); hud();
  }
  function nb(i) { var x = i % N, y = Math.floor(i / N), r = []; if (x > 0) r.push(i - 1); if (x < N - 1) r.push(i + 1); if (y > 0) r.push(i - N); if (y < N - 1) r.push(i + N); return r; }
  // 제자리에 있는 조각 수
  function rights() { var n = 0; tiles.forEach(function (v, i) { if (v && v === i + 1) n++; }); return n; }
  function tap(i) {
    if (done || S.state !== 'playing') return;
    var ex = empty % N, ey = Math.floor(empty / N), x = i % N, y = Math.floor(i / N);
    if (x !== ex && y !== ey) { A.sfx('wrong', 0.9); return; }
    if (i === empty) return;
    // 같은 줄이면 한 번에 여러 칸 밀기
    var step = x === ex ? (y < ey ? -N : N) : (x < ex ? -1 : 1);
    var good0 = rights(), n = 0; while (empty !== i) { swap(empty + step); moves++; n++; }
    var good = rights(); ev.push({ k: 'push', n: n, step: step }); tiles.forEach(function (v, k) { if (v && v === k + 1 && anim[v]) ev.push({ k: 'right', v: v, i: k }); });
    if (good > good0) A.sfx('match', 0.9 + good / (N * N) * 0.6);
    tutDone();
    A.sfx('slide', 1.1); hud();
    if (solved()) { done = 2; A.sfx('win'); A.vibrate(80); ev.push({ k: 'win' }); if (!on3()) for (var k = 0; k < 5; k++) fx.burst(A.rand(100, W - 100), A.rand(250, 700), A.pick(['#d9a441', '#f4e3c0', '#a5683a']), 24, 360, 0.8, 4); }
  }
  // 기준 시간·이동 수(보통 실력)에서 기본 점수, 더 빠르고 적게 움직일수록 최대 4배까지
  // (예전 식은 4×4·5×5에서 몇 분만 지나도 최저점 50으로 떨어졌음)
  function score() { var base = [300, 1200, 3000][sz()], T = [25, 90, 240][sz()], M = [40, 140, 320][sz()]; return Math.max(50, Math.round(base * 4 * T / (T + time) * M / (M + moves))); }
  function timeKey() { return diff === DAILY ? 'neowa_slide_daily_' + ymd() : 'neowa_slide_time_' + diff; }
  function bestTime() { return parseFloat(A.get(timeKey(), '0')) || 0; }
  function update(dt) {
    fx.update(dt); if (!on3()) ev.length = 0; for (var k in anim) { anim[k].t += dt * 9; if (anim[k].t >= 1) delete anim[k]; }
    if (done > 0) { done -= dt; if (done <= 0) { var key = timeKey(), b = bestTime(), nb = !b || time < b; if (nb) A.set(key, time.toFixed(1)); S.gameOver(score(), [['이동', String(moves)], ['시간', fmt(time)], [(diff === DAILY ? '오늘 최단' : '최단 시간') + (nb ? ' (신기록!)' : ''), fmt(nb ? time : b)]], { kick: diff === DAILY ? '오늘의 퍼즐 완성!' : N + '×' + N + ' 완성!', win: true }); } return; }
    time += dt; hud();
  }
  function fmt(s) { s = Math.floor(s); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  // 3D 장면에 넘기는 상태
  var V = { pic: pic };
  function view() { V.key = [land, N, CS].join(); V.land = land; V.N = N; V.CS = CS; V.GX = GX; V.GY = GY; V.tiles = tiles; V.anim = anim; V.ev = ev; V.won = done > 0; V.no = numFont; return V; }
  var numFont = '800 {}px "Pretendard Variable",system-ui';
  /* 나무 상감 그림 (가로세로 1 x 1): 해 뜨는 산과 호수, 소나무. 조각마다 자기 자리만큼 잘라 씀 */
  function pic(x) {
    function r(c, a, b, w, h) { x.fillStyle = c; x.fillRect(a, b, w, h); }
    function hill(c, pts) { x.fillStyle = c; x.beginPath(); x.moveTo(0, 1); pts.forEach(function (p) { x.lineTo(p[0], p[1]); }); x.lineTo(1, 1); x.closePath(); x.fill(); }
    r('#efd4a0', 0, 0, 1, 1); r('#ecca90', 0, 0.16, 1, 0.12); r('#e8c083', 0, 0.28, 1, 0.3);
    x.fillStyle = '#f8e6bd'; x.beginPath(); x.arc(0.68, 0.27, 0.15, 0, 7); x.fill(); x.fillStyle = '#f3b866'; x.beginPath(); x.arc(0.68, 0.27, 0.105, 0, 7); x.fill();
    hill('#d8a868', [[0, 0.46], [0.17, 0.3], [0.32, 0.45], [0.46, 0.33], [0.62, 0.5], [0.82, 0.38], [1, 0.5]]); hill('#c68f52', [[0, 0.58], [0.24, 0.42], [0.42, 0.58], [0.6, 0.52], [0.78, 0.6], [1, 0.52]]);
    r('#e9cb98', 0, 0.62, 1, 0.38); x.fillStyle = '#f5dcae'; [[0.55, 0.66, 0.28], [0.5, 0.71, 0.36], [0.6, 0.76, 0.2], [0.12, 0.7, 0.2], [0.42, 0.83, 0.24], [0.68, 0.9, 0.22]].forEach(function (q) { x.fillRect(q[0], q[1], q[2], 0.012); });
    hill('#b87d45', [[0, 0.84], [0.2, 0.8], [0.4, 0.9], [0.62, 0.97], [1, 0.93]]);
    [[0.13, 0.86, 0.34], [0.27, 0.9, 0.24], [0.9, 0.97, 0.26]].forEach(function (q) { x.fillStyle = '#a56d3a'; x.fillRect(q[0] - 0.01, q[1] - 0.05, 0.02, 0.07); for (var k = 0; k < 4; k++) { var w = q[2] * (0.32 - k * 0.06), y = q[1] - 0.04 - k * q[2] * 0.2; x.beginPath(); x.moveTo(q[0] - w, y); x.lineTo(q[0], y - q[2] * 0.32); x.lineTo(q[0] + w, y); x.fill(); } });
  }
  function tileSpr(cs, v, right) {
    return A.sprite('sl3' + N + '_' + cs + '_' + v + (right ? 'r' : ''), cs, cs, function (x) {
      x.fillStyle = 'rgba(30,14,4,.45)'; A.rr(x, 5, 7, cs - 8, cs - 8, 12); x.fill(); x.save(); A.rr(x, 3, 3, cs - 6, cs - 6, 12); x.clip(); x.save(); x.scale(cs * N, cs * N); x.translate(-((v - 1) % N) / N, -Math.floor((v - 1) / N) / N); pic(x); x.restore(); x.restore();
      x.strokeStyle = right ? '#d9a02e' : 'rgba(90,50,20,.5)'; x.lineWidth = right ? 5 : 2; A.rr(x, 4, 4, cs - 8, cs - 8, 11); x.stroke(); numberOn(x, v, cs / 2, cs / 2, cs);
    });
  }
  function numberOn(x, v, cx, cy, cs) { x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = numFont.replace('{}', Math.round(cs * 0.44)); x.lineJoin = 'round'; x.strokeStyle = 'rgba(255,246,224,.9)'; x.lineWidth = cs * 0.06; x.strokeText(v, cx, cy + cs * 0.02); x.fillStyle = '#4a2208'; x.fillText(v, cx, cy + cs * 0.02); }
  V.numberOn = numberOn;
  function render(c) {
    if (!tiles) { layout(); tiles = []; for (var i = 1; i < N * N; i++) tiles.push(i); tiles.push(0); anim = {}; }
    if (G3.draw(c, fx)) { ui(c); if (fx.pop) fx.pop(c, S); return; }
    var o = fx.offset(), L = N * CS;
    c.save(); c.translate(o[0], o[1]);
    c.fillStyle = '#5f7a72'; c.fillRect(-10, -10, W + 20, H + 20); c.fillStyle = 'rgba(255,255,255,.05)'; for (var w = 0; w < H; w += 24) c.fillRect(-10, w, W + 20, 10);
    c.fillStyle = 'rgba(20,10,4,.4)'; A.rr(c, GX - 14, GY - 6, L + 32, L + 32, 20); c.fill(); c.fillStyle = '#7a4524'; A.rr(c, GX - 15, GY - 15, L + 30, L + 30, 20); c.fill(); c.fillStyle = '#3a1f0e'; A.rr(c, GX - 3, GY - 3, L + 6, L + 6, 10); c.fill();
    var cs = Math.round(CS);
    tiles.forEach(function (v, i) {
      if (!v) return; var x = i % N, y = Math.floor(i / N), a = anim[v];
      if (a) { var fx0 = a.from % N, fy0 = Math.floor(a.from / N), e = 1 - Math.pow(1 - a.t, 3); x = A.lerp(fx0, x, e); y = A.lerp(fy0, y, e); }
      c.drawImage(tileSpr(cs, v, v === i + 1), GX + x * CS, GY + y * CS, CS, CS);
    });
    fx.draw(c); c.restore(); fx.drawFlash(c, W, H); ui(c); if (fx.pop) fx.pop(c, S);
  }
  // 표시와 글자: 2D와 3D 위에 똑같이 그림
  function ui(c) {
    if (!land && A.topShade && S.state !== 'ready') A.topShade(c, W, '20,28,24');
    if (cur != null && kbd && S.state === 'playing') { c.strokeStyle = '#ffd98a'; c.lineWidth = 4; A.rr(c, GX + (empty % N) * CS + 6, GY + Math.floor(empty / N) * CS + 6, CS - 12, CS - 12, 14); c.stroke(); }
    if (!land && S.state !== 'ready' && empty != null) { // 제자리 조각 수
      var n = rights(), m = N * N - 1, y = GY + N * CS + 56; c.fillStyle = 'rgba(40,24,12,.86)'; A.rr(c, W / 2 - 150, y - 26, 300, 52, 20); c.fill(); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#ffe2a8'; c.font = '700 17px "Pretendard Variable",system-ui'; c.fillText('제자리 ' + n + '/' + m, W / 2 - 130, y - 5); c.textAlign = 'right'; c.fillStyle = 'rgba(255,248,234,.8)'; c.font = '600 14px "Pretendard Variable",system-ui'; c.fillText('같은 줄은 한 번에 밀려요', W / 2 + 130, y - 5);
      c.fillStyle = 'rgba(255,255,255,.2)'; A.rr(c, W / 2 - 130, y + 10, 260, 6, 3); c.fill(); c.fillStyle = '#e7b04a'; if (n) { A.rr(c, W / 2 - 130, y + 10, Math.max(6, 260 * n / m), 6, 3); c.fill(); }
    }
    if (tut && tiles && empty != null) { var tn = nb(empty)[0], tx = GX + (tn % N + 0.5) * CS, ty = GY + (Math.floor(tn / N) + 0.5) * CS; drawTut(c, tx, ty, isTouch() ? '빈칸 옆 조각을 탭하면 밀려요' : '방향키나 클릭으로 조각을 빈칸으로', ty > H / 2); }
  }
  var kbd = false, btCache = 0;
  function hud() { document.getElementById('hA').textContent = A.fmt(score()); document.getElementById('hB').textContent = moves; document.getElementById('hC').textContent = fmt(time); var bt = btCache; document.getElementById('hMult').textContent = (diff === DAILY ? '오늘의 퍼즐 ' : '') + N + '×' + N + (bt ? ' · 최단 ' + fmt(bt) : '') + (land && tiles ? ' · 제자리 ' + rights() + '/' + (N * N - 1) : ''); }
  document.getElementById('stage').addEventListener('pointerdown', function (e) { if (S.state !== 'playing') return; kbd = false; var p = S.toLocal(e), x = Math.floor((p.x - GX) / CS), y = Math.floor((p.y - GY) / CS); if (x >= 0 && y >= 0 && x < N && y < N) tap(y * N + x); });
  var dbtns = document.querySelectorAll('[data-diff]');
  function paint() { dbtns.forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-diff') === diff); }); }
  dbtns.forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); diff = +b.getAttribute('data-diff'); A.set('neowa_slide_diff', diff); A.sfx('select'); paint(); tiles = null; }); }); paint();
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
  var S = new A.Shell({ id: 'slide', W: W, H: H, land: [800, 720], bloom: 0, onResize: geo, reset: reset, update: update, idle: function (dt) { fx.update(dt); }, render: render,
    keydown: function (e) { kbd = true; var k = e.key, ex = empty % N, ey = Math.floor(empty / N);
      // 방향키: 그 방향의 조각이 빈칸으로 들어옴
      if ((k === 'ArrowLeft' || k === 'a') && ex < N - 1) tap(empty + 1); if ((k === 'ArrowRight' || k === 'd') && ex > 0) tap(empty - 1);
      if ((k === 'ArrowUp' || k === 'w') && ey < N - 1) tap(empty + N); if ((k === 'ArrowDown' || k === 's') && ey > 0) tap(empty - N); } });
  landPanel('');
})();
