(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960, NC = 6;
  var COLS = ['#e2557f', '#3da3d8', '#f4c842', '#58ae52', '#8f63c4', '#f0803a'], DARK = ['#a93157', '#22759f', '#bd9014', '#37802f', '#643c96', '#b9561a'];
  var CFG = [{ n: 10, m: 18, b: 100 }, { n: 14, m: 25, b: 250 }, { n: 18, m: 32, b: 500 }];
  var diff = +A.get('neowa_flood_diff', '0') || 0;
  var fx = new A.FX();
  // 3D 그림 (assets/arcade/3d/flood.js). 켜지지 않으면 아래 2D 그림으로 그대로 할 수 있음
  var G3 = { draw: function () { return false; } }, ev = [], pct = 0;
  (function () { var s = document.createElement('script'); s.src = '../assets/arcade/3d/tablekit.js?v=5'; s.onload = function () { A.popText(fx); A.table3D('flood', view, function (h) { G3 = h; }, 1); }; document.head.appendChild(s); })();
  function on3() { return !!G3.on; }
  var land = false, N, CS, GX, GY, grid, moves, maxM, wins = 0, score, region, ripple, dyingT, nextT, cpu = 0;
  // 컴퓨터 풀이(2수 앞을 보는 욕심쟁이)로 몇 번에 풀리는지 계산 → 제한 횟수 안에 풀 수 있는 판만 냄
  function cpuSolve(g) {
    var R = new Uint8Array(N * N), m = 0, cur = g[0], i; R[0] = 1;
    function grow(Rr, col) { var st = [], add = 0, j; for (j = 0; j < N * N; j++) if (Rr[j]) st.push(j); while (st.length) { j = st.pop(); var x = j % N, y = (j / N) | 0; for (var d = 0; d < 4; d++) { var nx = x + (d === 0 ? 1 : d === 1 ? -1 : 0), ny = y + (d === 2 ? 1 : d === 3 ? -1 : 0); if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue; var ni = ny * N + nx; if (Rr[ni] || g[ni] !== col) continue; Rr[ni] = 1; add++; st.push(ni); } } return add; }
    function left(Rr) { var o = {}, n = 0; for (var j = 0; j < N * N; j++) if (!Rr[j] && !o[g[j]]) { o[g[j]] = 1; n++; } return n; }
    grow(R, cur);
    while (m < 99) {
      var t = 0; for (i = 0; i < N * N; i++) t += R[i]; if (t === N * N) return m;
      var best = -1, bc = 0, cl = left(R);
      for (var c = 0; c < NC; c++) { if (c === cur) continue; var R1 = R.slice(), a = grow(R1, c); if (!a) continue; var v = a + (left(R1) < cl ? 1000 : 0), b2 = 0;
        for (var c2 = 0; c2 < NC; c2++) { if (c2 === c) continue; var a2 = grow(R1.slice(), c2); if (a2 > b2) b2 = a2; } v += b2 * 0.9; if (v > best) { best = v; bc = c; } }
      grow(R, bc); cur = bc; m++;
    }
    return m;
  }
// 세로: 540×960 / 가로 화면: 720×720 정사각형 판 (색 버튼·점수판은 오른쪽 패널)
  function layout() { if (!N) return; if (land) { CS = Math.floor(680 / N); GX = (W - N * CS) / 2; GY = (H - N * CS) / 2; } else { CS = Math.floor(A.ui.WIDE / N); GX = (W - N * CS) / 2; GY = 140 + (560 - N * CS) / 2; } }
  function geo(sh) { land = !!sh.land; W = sh.W; H = sh.H; layout(); if (S && score != null) hud(); }
  // 오늘의 퍼즐: 로컬 날짜(YYYYMMDD)로 시드를 고정 → 오늘은 누구나 같은 판
  function ymd() { var d = new Date(); return '' + d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2); }
  function seeded(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // 첫 플레이 안내: 처음 한 판에만 판 위에 손가락 안내를 띄우고, 첫 올바른 행동을 하면 사라짐 (neowa_flood_tut = 1)
  var tut = A.get('neowa_flood_tut', '') !== '1';
  function tutDone() { if (tut) { tut = false; A.set('neowa_flood_tut', '1'); } }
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
  // 난이도 버튼 4번째 = 오늘의 퍼즐 (보통 크기 14×14, 판마다 날짜 시드로 모두 같은 판)
  var DAILY = 3, beats = 0;
  function cfg() { return CFG[diff === DAILY ? 1 : diff]; }
  function setup() {
    var cf = cfg(), i, tries = 0, rnd = diff === DAILY ? seeded(+ymd() * 41 + wins * 1009) : Math.random; N = cf.n; layout();
    do { grid = []; for (i = 0; i < N * N; i++) grid.push(Math.floor(rnd() * NC)); cpu = cpuSolve(grid); } while (cpu > cf.m - 2 && ++tries < 60);
    // 처음엔 컴퓨터보다 4번 넉넉하게, 판을 풀 때마다 1번씩 줄어듦 (컴퓨터 풀이 +1 아래로는 안 내려감)
    maxM = cpu + Math.max(1, 4 - (wins || 0));
    moves = 0; ripple = {}; calc(); ev.push({ k: 'new' });
  }
  function calc() { region = {}; var c = grid[0], q = [0]; region[0] = 0; while (q.length) { var i = q.shift(), x = i % N, y = Math.floor(i / N); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var nx = x + d[0], ny = y + d[1], ni = ny * N + nx; if (nx < 0 || ny < 0 || nx >= N || ny >= N || region[ni] != null || grid[ni] !== c) return; region[ni] = region[i] + 1; q.push(ni); }); } }
  function reset() { wins = 0; beats = 0; score = 0; dyingT = 0; nextT = 0; setup(); fx.clear(); hud(); }
  function pick(col) {
    if (S.state !== 'playing' || dyingT > 0 || nextT > 0 || col === grid[0]) return;
    var before = Object.keys(region).length;
    var reg0 = region; Object.keys(region).forEach(function (k) { grid[k] = col; ripple[k] = region[k] * 0.012; });
    moves++; tutDone(); calc(); ev.push({ k: 'pick', c: col, old: reg0 }); var gained = Object.keys(region).length - before; A.sfx('splash', 0.8 + Math.min(1, gained / 20)); if (gained >= N) fx.text(GX + N * CS / 2, GY + N * CS / 2, '한 번에 +' + gained + '칸!', '#fff6dc', 22 + Math.min(14, gained / 3));
    Object.keys(region).forEach(function (k) { if (ripple[k] == null) ripple[k] = region[k] * 0.012; });
    if (Object.keys(region).length === N * N) { var beat = moves <= cpu; if (beat) beats++; var pts = cfg().b + (maxM - moves) * 30 + (beat ? cfg().b : 0); score += pts; wins++; nextT = 1.2; A.sfx('win'); if (beat) A.sfx('gold'); ev.push({ k: 'win', c: col }); fx.text(W / 2, GY + N * CS / 2, (moves < cpu ? '컴퓨터 이김! +' : beat ? '컴퓨터와 동점! +' : '완성! +') + pts, '#fff0b8', 30); if (!on3()) for (var i = 0; i < 4; i++) fx.burst(A.rand(100, W - 100), A.rand(H * 0.25, H * 0.7), COLS[col], 20, 300, 0.7, 4); }
    else if (moves >= maxM) { dyingT = 1.2; A.sfx('hurt'); ev.push({ k: 'fail' }); if (!on3()) fx.flashIt('#a02a1c', 0.3); fx.text(W / 2, GY + N * CS / 2, '횟수를 다 썼어요', '#ffe0d0', 28); }
    else if (maxM - moves <= 3) A.sfx('warn');
    hud();
  }
  // 종료 화면: 완성한 판(개인 최고 대비), 컴퓨터를 이긴 판, 오늘의 퍼즐이면 오늘 최고
  function endGame() {
    var bk = 'neowa_flood_wins', bw = A.getInt(bk), meta = [['완성한 판', wins + (wins > bw ? ' (최고!)' : ' / 최고 ' + bw)], ['컴퓨터 이김', beats + '판']];
    if (wins > bw) A.set(bk, wins);
    if (diff === DAILY) { var dk = 'neowa_flood_daily_' + ymd(), db = A.getInt(dk); if (score > db) A.set(dk, score); meta.push(['오늘 최고', A.fmt(Math.max(score, db))]); }
    S.gameOver(score, meta, diff === DAILY ? { kick: '오늘의 퍼즐' } : undefined);
  }
  function update(dt) {
    fx.update(dt); if (!on3()) ev.length = 0; var goal = region ? Object.keys(region).length / (N * N) : 0; pct += (goal - pct) * Math.min(1, dt * 6); for (var k in ripple) { ripple[k] -= dt; if (ripple[k] < -0.3) delete ripple[k]; }
    if (nextT > 0) { nextT -= dt; if (nextT <= 0) { setup(); S.banner(wins + 1 + '번째 판', '제한 ' + maxM + '번'); hud(); } }
    if (dyingT > 0) { dyingT -= dt; if (dyingT <= 0) endGame(); }
  }
  // 3D 장면에 넘기는 상태
  var V = { COLS: COLS, DARK: DARK, mark: mark };
  function view() { V.key = [land, N, CS].join(); V.land = land; V.N = N; V.CS = CS; V.GX = GX; V.GY = GY; V.grid = grid; V.region = region; V.ev = ev; V.cur = grid ? grid[0] : -1; V.danger = maxM - moves <= 3 && !(nextT > 0) && S && S.state === 'playing'; return V; }
  function at3(x, y, z) { return on3() ? G3.mod.at(x, y, z) : { x: x, y: y }; }
  // 색마다 정한 무늬: 동그라미, 물방울, 네모, 세모, 별, 하트 (색 구별이 어려워도 할 수 있게)
  function mark(x, k, cx, cy, r) {
    var i, a; x.beginPath();
    if (k === 0) x.arc(cx, cy, r * 0.72, 0, 7);
    else if (k === 1) { x.moveTo(cx, cy - r); x.quadraticCurveTo(cx + r * 0.95, cy + r * 0.2, cx + r * 0.6, cy + r * 0.65); x.quadraticCurveTo(cx, cy + r * 1.15, cx - r * 0.6, cy + r * 0.65); x.quadraticCurveTo(cx - r * 0.95, cy + r * 0.2, cx, cy - r); }
    else if (k === 2) x.rect(cx - r * 0.68, cy - r * 0.68, r * 1.36, r * 1.36);
    else if (k === 3) { x.moveTo(cx, cy - r * 0.9); x.lineTo(cx + r * 0.92, cy + r * 0.7); x.lineTo(cx - r * 0.92, cy + r * 0.7); x.closePath(); }
    else if (k === 4) { for (i = 0; i < 10; i++) { a = -Math.PI / 2 + i * Math.PI / 5; x.lineTo(cx + Math.cos(a) * r * (i % 2 ? 0.45 : 1.05), cy + Math.sin(a) * r * (i % 2 ? 0.45 : 1.05)); } x.closePath(); }
    else { x.moveTo(cx, cy + r * 0.95); x.bezierCurveTo(cx - r * 1.5, cy, cx - r * 0.75, cy - r * 1.2, cx, cy - r * 0.4); x.bezierCurveTo(cx + r * 0.75, cy - r * 1.2, cx + r * 1.5, cy, cx, cy + r * 0.95); }
    x.fill();
  }
  function cellSpr(k, cs) { return A.sprite('fl3' + k + '_' + cs, cs, cs, function (x) { x.fillStyle = COLS[k]; A.rr(x, 0.8, 0.8, cs - 1.6, cs - 1.6, cs * 0.18); x.fill(); x.fillStyle = 'rgba(255,255,255,.25)'; A.rr(x, cs * 0.12, cs * 0.08, cs * 0.76, cs * 0.12, cs * 0.06); x.fill(); x.fillStyle = DARK[k]; x.globalAlpha = 0.6; mark(x, k, cs / 2, cs * 0.54, cs * 0.2); }); }
  var POTY = 795;
  function potX(k) { return 65 + k * 82; }
  function render(c) {
    if (!grid) setup();
    if (G3.draw(c, fx)) { ui(c); if (fx.pop) fx.pop(c, S); return; }
    var o = fx.offset(), L = N * CS;
    c.save(); c.translate(o[0], o[1]);
    c.fillStyle = '#d9c8ac'; c.fillRect(-10, -10, W + 20, H + 20);
    c.fillStyle = 'rgba(60,30,10,.3)'; A.rr(c, GX - 10, GY - 6, L + 22, L + 22, 14); c.fill(); c.fillStyle = '#9a6a40'; A.rr(c, GX - 11, GY - 11, L + 22, L + 22, 14); c.fill(); c.fillStyle = '#f4ecdc'; A.rr(c, GX - 3, GY - 3, L + 6, L + 6, 6); c.fill();
    for (var i = 0; i < N * N; i++) { var x = i % N, y = Math.floor(i / N), r = ripple[i], s = r != null && r < 0 ? 1 + Math.sin(-r / 0.3 * Math.PI) * 0.18 : 1, sz = CS * s; if (region[i] != null) { c.fillStyle = COLS[grid[i]]; c.fillRect(GX + x * CS - 0.5, GY + y * CS - 0.5, CS + 1, CS + 1); } c.drawImage(cellSpr(grid[i], CS), GX + x * CS + (CS - sz) / 2, GY + y * CS + (CS - sz) / 2, sz, sz); }
    if (!land) for (var k = 0; k < NC; k++) { var cur = grid[0] === k; c.globalAlpha = cur ? 0.35 : 1; c.fillStyle = '#fbf6ea'; c.beginPath(); c.arc(potX(k), POTY, 37, 0, 7); c.fill(); c.fillStyle = COLS[k]; c.beginPath(); c.arc(potX(k), POTY, 30, 0, 7); c.fill(); c.globalAlpha = 1; }
    fx.draw(c); c.restore(); fx.drawFlash(c, W, H); ui(c); if (fx.pop) fx.pop(c, S);
  }
  // 표시와 글자: 2D와 3D 위에 똑같이 그림
  function ui(c) {
    if (!land && A.topShade && S.state !== 'ready') A.topShade(c, W, '58,34,16');
    c.textAlign = 'center'; c.textBaseline = 'middle'; if (S.state === 'ready') return;
    // 물든 만큼 막대
    var bw = land ? 40 : 420, by = land ? 0 : 112; if (!land) { c.fillStyle = 'rgba(58,34,16,.75)'; A.rr(c, W / 2 - bw / 2 - 4, by - 4, bw + 8, 20, 10); c.fill(); c.fillStyle = COLS[grid[0]]; A.rr(c, W / 2 - bw / 2, by, Math.max(12, bw * pct), 12, 6); c.fill(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.5; c.stroke(); c.fillStyle = '#fff'; c.font = '700 13px "Pretendard Variable",system-ui'; c.lineWidth = 3; c.strokeStyle = 'rgba(40,20,8,.8)'; c.strokeText('물든 곳 ' + Math.round(pct * 100) + '%', W / 2, by + 6.5); c.fillText('물든 곳 ' + Math.round(pct * 100) + '%', W / 2, by + 6.5); }
    // 시작 자리
    if (moves === 0 && S.state === 'playing') { var q = 0.5 + 0.5 * Math.sin(S.time * 5); c.strokeStyle = 'rgba(255,255,255,' + (0.6 + q * 0.4) + ')'; c.lineWidth = 4; A.rr(c, GX + 1, GY + 1, CS - 2, CS - 2, CS * 0.2); c.stroke(); c.strokeStyle = 'rgba(70,30,10,.7)'; c.lineWidth = 1.5; A.rr(c, GX - 2, GY - 2, CS + 4, CS + 4, CS * 0.22); c.stroke(); }
    if (!land) {
      for (var k = 0; k < NC; k++) { var cur = grid[0] === k, p = at3(potX(k), POTY, 22); c.globalAlpha = cur ? 0.45 : 1; c.fillStyle = DARK[k]; mark(c, k, p.x, p.y, 13); c.globalAlpha = 1; c.fillStyle = 'rgba(58,34,16,.85)'; c.beginPath(); c.arc(potX(k), POTY + 52, 12, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = '700 14px "Pretendard Variable",system-ui'; c.fillText(String(k + 1), potX(k), POTY + 53); }
      if (cpu) { c.fillStyle = 'rgba(58,34,16,.85)'; A.rr(c, W / 2 - 210, 880, 420, 56, 20); c.fill(); c.fillStyle = '#ffe6b0'; c.font = '700 17px "Pretendard Variable",system-ui'; c.fillText('컴퓨터는 ' + cpu + '번에 풀었어요', W / 2, 898); c.fillStyle = 'rgba(255,248,234,.85)'; c.font = '600 14px "Pretendard Variable",system-ui'; c.fillText(moves < cpu ? '같거나 적으면 보너스 · 지금 ' + moves + '번' : '왼쪽 위 덩어리를 판 전체로 넓히세요', W / 2, 920); }
    }
    // 첫 판 안내: 세로는 색 버튼, 가로는 판의 이웃 칸을 가리킴
    if (tut && grid && region) { var nc = -1, ni = -1; for (var qk in region) { var qx = qk % N, qy = Math.floor(qk / N); [[1, 0], [0, 1]].forEach(function (d) { var j = (qy + d[1]) * N + qx + d[0]; if (ni < 0 && qx + d[0] < N && qy + d[1] < N && region[j] == null) { ni = j; nc = grid[j]; } }); if (ni >= 0) break; }
      if (ni >= 0) { var msg = isTouch() ? '이 색을 탭하면 왼쪽 위 덩어리가 물들어요' : '숫자 키 ' + (nc + 1) + ' 또는 클릭으로 색 고르기'; if (land) drawTut(c, GX + (ni % N + 0.5) * CS, GY + (Math.floor(ni / N) + 0.5) * CS, msg, false); else drawTut(c, potX(nc), POTY, msg, true); } }
  }
  function hud() { document.getElementById('hA').textContent = A.fmt(score); var m = document.getElementById('hB'); m.textContent = moves + '/' + maxM; m.style.color = maxM - moves <= 3 ? '#ff4d6d' : ''; document.getElementById('hC').textContent = wins;  document.getElementById('hMult').textContent = land && cpu ? '컴퓨터 ' + cpu + '번 · 같거나 적으면 보너스' : ''; for (var q = 0; q < NC; q++) { var bq = document.getElementById('pkC' + q); if (bq) bq.style.opacity = grid && grid[0] === q ? 0.25 : 1; } }
  document.getElementById('stage').addEventListener('pointerdown', function (e) {
    if (S.state !== 'playing') return; var p = S.toLocal(e);
    if (!land && p.y > 760 && p.y < 830) { var k = Math.floor((p.x - 30) / 82); if (k >= 0 && k < NC && (p.x - 30) % 82 < 72) pick(k); return; }
    var x = Math.floor((p.x - GX) / CS), y = Math.floor((p.y - GY) / CS); if (x >= 0 && y >= 0 && x < N && y < N) pick(grid[y * N + x]);
  });
  var dbtns = document.querySelectorAll('[data-diff]');
  function paint() { dbtns.forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-diff') === diff); }); }
  dbtns.forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); diff = +b.getAttribute('data-diff'); A.set('neowa_flood_diff', diff); A.sfx('select'); paint(); grid = null; }); }); paint();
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
  var S = new A.Shell({ id: 'flood', W: W, H: H, land: [800, 720], bloom: 0, onResize: geo, reset: reset, update: update, idle: function (dt) { fx.update(dt); }, render: render,
    keydown: function (e) { if (/^[1-6]$/.test(e.key) && !e.repeat) pick(+e.key - 1); } });
  landPanel((function () { var h = '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">'; for (var k = 0; k < NC; k++) h += '<button class="gp-btn" id="pkC' + k + '" style="min-height:46px;background:' + COLS[k] + ';color:#fff;font-size:18px;text-shadow:0 1px 3px rgba(0,0,0,.55);border-color:transparent">' + (k + 1) + '</button>'; return h + '</div>'; })());
  for (var q = 0; q < NC; q++) (function (k) { document.getElementById('pkC' + k).addEventListener('click', function () { pick(k); }); })(q);
})();
