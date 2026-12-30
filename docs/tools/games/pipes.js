(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960;
  var fx = new A.FX();
  // 3D 그림 (assets/arcade/3d/pipes.js). 켜지지 않으면 아래 2D 그림으로 그대로 할 수 있음
  var G3 = { draw: function () { return false; } }, ev = [];
  (function () { var s = document.createElement('script'); s.src = '../assets/arcade/3d/tablekit.js?v=6'; s.onload = function () { A.popText(fx); A.table3D('pipes', view, function (h) { G3 = h; }, 1); }; document.head.appendChild(s); })();
  function on3() { return !!G3.on; }
  // 돌린 횟수와 기준 횟수(처음 섞인 만큼 되돌리는 수). 기준 + 3번 안에 풀면 '솜씨 보너스'
  var turns = 0, par = 0;
  var land = false, N, CS, GX, GY, cell, rot, stage, score, time, done, cur, kbd = false, wet;
  // 연결 비트: 1=위 2=오른쪽 4=아래 8=왼쪽
  var DX = { 1: [0, -1], 2: [1, 0], 4: [0, 1], 8: [-1, 0] }, OPP = { 1: 4, 2: 8, 4: 1, 8: 2 };
  function rotm(m) { return ((m << 1) | (m >> 3)) & 15; }
  // 오늘의 퍼즐: 로컬 날짜(YYYYMMDD)로 시드를 고정 → 오늘은 누구나 같은 판
  function ymd() { var d = new Date(); return '' + d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2); }
  function seeded(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // 첫 플레이 안내: 처음 한 판에만 판 위에 손가락 안내를 띄우고, 첫 올바른 행동을 하면 사라짐 (neowa_pipes_tut = 1)
  var tut = A.get('neowa_pipes_tut', '') !== '1';
  function tutDone() { if (tut) { tut = false; A.set('neowa_pipes_tut', '1'); } }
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
  // 난이도 버튼: 0 = 일반, 1 = 오늘의 퍼즐 (단계마다 날짜 시드로 같은 판)
  var diff = +A.get('neowa_pipes_diff', '0') || 0;
  function daily() { return diff === 1; }
  function setup() {
    N = Math.min(9, 3 + stage); layout();
    var rnd = daily() ? seeded(+ymd() * 37 + stage * 1013 + (setup.re || 0)) : Math.random;
    function ri(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
    cell = []; for (var i = 0; i < N * N; i++) cell.push(0);
    var c0 = Math.floor(N / 2) * N + Math.floor(N / 2), seen = {}, st = [c0]; seen[c0] = 1;
    while (st.length) {
      var cur0 = st[rnd() < 0.6 ? st.length - 1 : ri(0, st.length - 1)], x = cur0 % N, y = Math.floor(cur0 / N), opts = [];
      [1, 2, 4, 8].forEach(function (d) { var nx = x + DX[d][0], ny = y + DX[d][1], ni = ny * N + nx; if (nx >= 0 && ny >= 0 && nx < N && ny < N && !seen[ni]) opts.push([d, ni]); });
      if (!opts.length) { st.splice(st.indexOf(cur0), 1); continue; }
      var o = opts[ri(0, opts.length - 1)]; cell[cur0] |= o[0]; cell[o[1]] |= OPP[o[0]]; seen[o[1]] = 1; st.push(o[1]);
    }
    rot = cell.map(function (m) { var r = ri(0, 3); for (var k = 0; k < r; k++) m = rotm(m); return m; });
    if (solved()) { setup.re = (setup.re || 0) + 1; return setup(); } setup.re = 0;
    turns = par = 0; cell.forEach(function (m, i) { var k = 0, r = rot[i]; while (r !== m && k < 4) { r = rotm(r); k++; } par += k; });
    done = 0; cur = c0; flow(); ev.push({ k: 'new' });
  }
// 세로: 540×960 / 가로 화면: 720×720 정사각형 판 (점수판은 오른쪽 패널)
  function layout() { if (!N) return; if (land) { CS = Math.floor(660 / N); GX = (W - N * CS) / 2; GY = (H - N * CS) / 2; } else { CS = Math.floor(510 / N); GX = (W - N * CS) / 2; GY = A.ui.MID - N * CS / 2; } }
  function geo(sh) { land = !!sh.land; W = sh.W; H = sh.H; layout(); }
  var dist = {};
  function flow() {
    wet = {}; dist = {}; var c0 = Math.floor(N / 2) * N + Math.floor(N / 2), q = [c0]; wet[c0] = 1; dist[c0] = 0;
    while (q.length) { var i = q.shift(), x = i % N, y = Math.floor(i / N);
      [1, 2, 4, 8].forEach(function (d) { if (!(rot[i] & d)) return; var nx = x + DX[d][0], ny = y + DX[d][1], ni = ny * N + nx; if (nx < 0 || ny < 0 || nx >= N || ny >= N || wet[ni]) return; if (rot[ni] & OPP[d]) { wet[ni] = 1; dist[ni] = dist[i] + 1; q.push(ni); } }); }
  }
  function solved() { flow(); return Object.keys(wet).length === N * N; }
  // 남은 시간제: 120초로 시작, 단계를 풀 때마다 판 크기만큼 시간 추가
  function reset() { stage = 1; score = 0; time = 120; setup(); fx.clear(); hud(); }
  function turn(i) {
    if (S.state !== 'playing' || done) return; var w0 = Object.keys(wet).length; rot[i] = rotm(rot[i]); turns++; ev.push({ k: 'turn', i: i }); tutDone(); A.sfx('turn', 1.2);
    var sv = solved(), w1 = Object.keys(wet).length; if (w1 > w0 && !sv) A.sfx('splash', 1 + Math.min(w1 - w0, 6) * 0.08);
    if (sv) {
      var pts = Math.max(50, Math.round(N * N * 15 - stageT * 4)), add = Math.round(15 + N * N * 0.4), neat = turns <= par + 3, extra = neat ? Math.round(pts * 0.5) : 0;
      score += pts + extra; time += add; done = 1.7; A.sfx('win'); if (neat) A.sfx('level'); ev.push({ k: 'done' });
      S.banner(neat ? '솜씨 좋은 연결!' : '모두 연결!', '+' + A.fmt(pts) + (neat ? ' · 솜씨 보너스 +' + extra : '') + ' · 시간 +' + add + '초');
      if (!on3()) for (var k = 0; k < 4; k++) fx.burst(A.rand(100, W - 100), A.rand(H * 0.25, H * 0.75), '#6fc0ea', 20, 300, 0.7, 4);
    }
    hud();
  }
  var stageT = 0;
  function update(dt) {
    fx.update(dt); if (!on3()) ev.length = 0; if (done <= 0) { time -= dt; stageT += dt; }
    if (done > 0) { done -= dt; if (done <= 0) { stage++; stageT = 0; setup(); S.banner(stage + '번째 정원', N + '×' + N); } }
    hud();
  }
  // 3D 장면에 넘기는 상태
  var V = {};
  function view() { V.key = [land, N, CS].join(); V.land = land; V.N = N; V.CS = CS; V.GX = GX; V.GY = GY; V.rot = rot; V.wet = wet; V.dist = dist; V.src = Math.floor(N / 2) * N + Math.floor(N / 2); V.stage = stage; V.done = done > 0; V.ev = ev; return V; }
  function at3(x, y, z) { return on3() ? G3.mod.at(x, y, z) : { x: x, y: y }; }
  /* 2D 그림: 구리관(모양·물 찬 상태·칸 크기별 캐시), 분수, 꽃 */
  var FLOWER = ['#f0a24a', '#e86f8c', '#f2cf52', '#b98be0', '#ffffff'];
  function pipeSpr(m, wetv, cs, fc) {
    return A.sprite('pg' + m + (wetv ? 'w' : 'd') + cs + fc, cs, cs, function (x) {
      var h = cs / 2, lw = cs * 0.27, k, a;
      x.fillStyle = '#e2d8bf'; A.rr(x, 2, 2, cs - 4, cs - 4, 8); x.fill(); x.lineCap = 'round';
      function arms(w, col) { x.strokeStyle = col; x.lineWidth = w; [1, 2, 4, 8].forEach(function (d) { if (m & d) { x.beginPath(); x.moveTo(h, h); x.lineTo(h + DX[d][0] * h, h + DX[d][1] * h); x.stroke(); } }); }
      arms(lw + 4, 'rgba(70,40,20,.45)'); arms(lw, wetv ? '#c9753f' : '#a0755a'); arms(lw * 0.5, wetv ? '#4aa8dc' : '#4c3a30'); if (wetv) arms(lw * 0.14, '#d8f2ff');
      if ([1, 2, 4, 8].indexOf(m) >= 0) { x.fillStyle = '#6b4a30'; x.beginPath(); x.arc(h, h, cs * 0.24, 0, 7); x.fill(); if (wetv) { x.fillStyle = FLOWER[fc]; for (k = 0; k < 6; k++) { a = k * Math.PI / 3; x.beginPath(); x.arc(h + Math.cos(a) * cs * 0.14, h + Math.sin(a) * cs * 0.14, cs * 0.1, 0, 7); x.fill(); } x.fillStyle = '#7a4a1c'; x.beginPath(); x.arc(h, h, cs * 0.08, 0, 7); x.fill(); } else { x.fillStyle = '#7fa65a'; x.beginPath(); x.ellipse(h, h, cs * 0.07, cs * 0.12, 0.4, 0, 7); x.fill(); } }
    });
  }
  function tankSpr(cs) {
    return A.sprite('pgtank' + cs, cs, cs, function (x) {
      var h = cs / 2, r = cs * 0.33; x.fillStyle = '#b9b2a2'; x.beginPath(); x.arc(h, h, r, 0, 7); x.fill(); x.strokeStyle = '#8f8878'; x.lineWidth = 2; x.stroke(); x.fillStyle = '#4aa8dc'; x.beginPath(); x.arc(h, h, r * 0.76, 0, 7); x.fill(); x.fillStyle = '#e6f7ff'; x.beginPath(); x.arc(h, h, r * 0.26, 0, 7); x.fill();
    });
  }
  function render(c) {
    if (!cell) { stage = 2; setup(); }
    if (G3.draw(c, fx)) { ui(c); if (fx.pop) fx.pop(c, S); return; }
    var o = fx.offset();
    c.save(); c.translate(o[0], o[1]);
    c.fillStyle = '#8fb768'; c.fillRect(-10, -10, W + 20, H + 20);
    var c0 = Math.floor(N / 2) * N + Math.floor(N / 2), cs = Math.round(CS);
    c.fillStyle = '#b8a888'; A.rr(c, GX - 8, GY - 8, N * CS + 16, N * CS + 16, 14); c.fill();
    for (var i = 0; i < N * N; i++) { var px = GX + (i % N) * CS, py = GY + Math.floor(i / N) * CS; c.drawImage(pipeSpr(rot[i], !!wet[i], cs, (i * 7) % 5), px, py, CS, CS); if (i === c0) c.drawImage(tankSpr(cs), px, py, CS, CS); }
    fx.draw(c); c.restore(); fx.drawFlash(c, W, H); ui(c); if (fx.pop) fx.pop(c, S);
  }
  // 표시와 글자: 2D와 3D 위에 똑같이 그림
  function ui(c) {
    var t = S.time;
    if (!land && A.topShade && S.state !== 'ready') A.topShade(c, W, '20,40,16');
    // 물이 새는 끝(막힌 곳) 표시: 어디로 돌려야 할지 힌트
    if (S.state === 'playing' && !(done > 0)) for (var wi in wet) { var wx = wi % N, wy = Math.floor(wi / N); [1, 2, 4, 8].forEach(function (d) { if (!(rot[wi] & d)) return; var nx = wx + DX[d][0], ny = wy + DX[d][1]; if (nx >= 0 && ny >= 0 && nx < N && ny < N && (rot[ny * N + nx] & OPP[d])) return; var p = at3(GX + wx * CS + CS / 2 + DX[d][0] * CS * 0.42, GY + wy * CS + CS / 2 + DX[d][1] * CS * 0.42, CS * 0.2), r = Math.max(3.5, CS * 0.07) * (1 + 0.25 * Math.sin(t * 8)); c.fillStyle = '#fff'; c.beginPath(); c.arc(p.x, p.y, r + 2, 0, 7); c.fill(); c.fillStyle = '#d8361f'; c.beginPath(); c.arc(p.x, p.y, r, 0, 7); c.fill(); }); }
    if (kbd && S.state === 'playing') { A.rr(c, GX + (cur % N) * CS + 2, GY + Math.floor(cur / N) * CS + 2, CS - 4, CS - 4, 12); c.strokeStyle = '#2b1a0c'; c.lineWidth = 7; c.stroke(); c.strokeStyle = '#ffe27a'; c.lineWidth = 3.5; c.stroke(); }
    // 세로 화면 아래: 돌린 횟수와 기준
    if (!land && S.state !== 'ready' && rot) {
      var ok = turns <= par + 3, py = GY + N * CS + 52; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = 'rgba(40,32,18,.82)'; A.rr(c, W / 2 - 150, py - 24, 300, 48, 24); c.fill(); c.fillStyle = ok ? '#ffe9a8' : 'rgba(255,250,235,.8)'; c.font = '700 18px "Pretendard Variable",system-ui'; c.fillText(ok ? '회전 ' + turns + ' · ' + (par + 3) + '번 안에 솜씨 보너스' : '회전 ' + turns + ' · 시간 안에 모두 이으세요', W / 2, py + 1);
    }
    if (tut && rot && !(done > 0)) { var ti = -1; for (var q = 0; q < N * N; q++) if (rot[q] !== cell[q] && !wet[q]) { ti = q; break; } if (ti >= 0) { var tx = GX + (ti % N + 0.5) * CS, ty = GY + (Math.floor(ti / N) + 0.5) * CS; drawTut(c, tx, ty, isTouch() ? '탭하면 관이 90도 돌아가요' : '클릭(또는 방향키+Space)으로 90도 회전', ty > H / 2); } }
  }
  function fmt(s) { s = Math.floor(s); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  var last = '';
  function hud() { var nw0 = wet ? Object.keys(wet).length : 0, k = score + '|' + stage + '|' + Math.ceil(time) + '|' + nw0 + '|' + turns; if (k === last) return; last = k; document.getElementById('hA').textContent = A.fmt(score); document.getElementById('hB').textContent = stage; var tc = document.getElementById('hC'); tc.textContent = fmt(Math.ceil(Math.max(0, time))); tc.style.color = time < 15 ? '#ff4d6d' : ''; var nw = wet ? Object.keys(wet).length : 0; document.getElementById('hMult').textContent = N ? '연결 ' + nw + '/' + N * N + ' · 회전 ' + turns : ''; }
  document.getElementById('stage').addEventListener('pointerdown', function (e) { if (S.state !== 'playing') return; kbd = false; var p = S.toLocal(e), x = Math.floor((p.x - GX) / CS), y = Math.floor((p.y - GY) / CS); if (x >= 0 && y >= 0 && x < N && y < N) turn(y * N + x); });
  // 점수는 단계마다 누적. 남은 시간이 0이 되면 끝 (단계를 풀면 시간 추가)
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
  var dbtns = document.querySelectorAll('[data-diff]');
  function paint() { dbtns.forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-diff') === diff); }); }
  dbtns.forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); diff = +b.getAttribute('data-diff'); A.set('neowa_pipes_diff', diff); A.sfx('click'); paint(); }); }); paint();
  var S = new A.Shell({ id: 'pipes', W: W, H: H, land: [800, 720], bloom: 0, onResize: geo, reset: function () { stageT = 0; reset(); }, render: render, idle: function (dt) { fx.update(dt); },
    update: function (dt) { update(dt); if (time <= 0 && done <= 0) { time = 0; hud(); var bk = 'neowa_pipes_stage', bs = A.getInt(bk), meta = [['푼 판', (stage - 1) + (stage - 1 > bs ? ' (최고!)' : ' / 최고 ' + bs)], ['마지막 판', N + '×' + N]]; if (stage - 1 > bs) A.set(bk, stage - 1);
      if (daily()) { var dk = 'neowa_pipes_daily_' + ymd(), db = A.getInt(dk); if (score > db) A.set(dk, score); meta.push(['오늘 최고', A.fmt(Math.max(score, db))]); }
      S.gameOver(score, meta, { kick: daily() ? '오늘의 퍼즐 · 시간 끝' : '시간 끝', win: true }); } },
    keydown: function (e) { kbd = true; var k = e.key, x = cur % N, y = Math.floor(cur / N);
      if (k === 'ArrowLeft' || k === 'a') x = Math.max(0, x - 1); if (k === 'ArrowRight' || k === 'd') x = Math.min(N - 1, x + 1); if (k === 'ArrowUp' || k === 'w') y = Math.max(0, y - 1); if (k === 'ArrowDown' || k === 's') y = Math.min(N - 1, y + 1);
      cur = y * N + x; if ((k === ' ' || k === 'Enter') && !e.repeat) turn(cur); } });
  landPanel('');
})();
