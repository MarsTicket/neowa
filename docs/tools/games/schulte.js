(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960, SZ = 480, Y0 = 220, land = false;
  // 판 위치: 세로 540x960, 가로 화면은 720x720 정사각형
  function geo(sh) { land = !!sh.land; W = sh.W; H = sh.H; SZ = land ? 610 : 505; Y0 = land ? 92 : A.ui.MID - SZ / 2; }
  var fx = new A.FX();
  // 3D 그림 (assets/arcade/3d/schulte.js). 켜지지 않으면 아래 2D 그림으로 그대로 할 수 있음
  var G3 = { draw: function () { return false; } }, ev = [], rec = false;
  (function () { var s = document.createElement('script'); s.src = '../assets/arcade/3d/tablekit.js?v=6'; s.onload = function () { A.popText(fx); A.table3D('schulte', view, function (h) { G3 = h; }, 1); }; document.head.appendChild(s); })();
  function on3() { return !!G3.on; }
  var bestT = 0, diff = +A.get('neowa_schulte_diff', '1') || 0, n, nums, nextN, time, endT, done, flashI = {}, kbdBuf = '', idleT = 0;
  // 오늘의 도전: 로컬 날짜(YYYYMMDD)로 시드를 고정해 오늘은 누구나 같은 문제. rnd()는 평소엔 Math.random
  function today() { var d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
  var rnd = Math.random;
  function seedRnd(on) { if (!on) { rnd = Math.random; return; } var a = (Math.imul(today(), 0x9E3779B1) ^ 0x5bd1e995) >>> 0;
    rnd = function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; } // mulberry32
  function ri(a, b) { return Math.floor(a + rnd() * (b - a + 1)); }
  function dailyBest(sc) { var k = 'neowa_schulte_daily_' + today(), b = A.getInt(k); if (sc > b) { A.set(k, sc); b = sc; } return b; } // 오늘 최고 점수
  function si() { return diff === 3 ? 1 : diff; } // 크기 단계 (오늘의 도전 = 5x5)
  function reset() { seedRnd(diff === 3); n = 4 + si(); nums = []; for (var i = 1; i <= n * n; i++) nums.push(i); for (i = nums.length - 1; i > 0; i--) { var j = ri(0, i), t = nums[i]; nums[i] = nums[j]; nums[j] = t; } nextN = 1; time = 0; endT = 0; idleT = 0; kbdBuf = ''; done = {}; flashI = {}; bestT = parseFloat(A.get('neowa_schulte_time_' + diff, '0')) || 0; ev.length = 0; ev.push({ k: 'new' }); fx.clear(); hud(); }
  function cs() { return SZ / n; }
  function tap(i) {
    if (S.state !== 'playing' || endT > 0 || done[i]) return;
    if (nums[i] === nextN) { done[i] = 1; flashI[i] = 0.3; ev.push({ k: 'ok', i: i }); nextN++; idleT = 0; A.sfx('tap', 1 + nextN * 0.02);
      if (nextN > n * n) { endT = 1.7; ev.push({ k: 'win' }); A.sfx('win'); if (!on3()) for (var k = 0; k < 4; k++) fx.burst(A.rand(100, W - 100), A.rand(250, 650), '#f0c04a', 20, 300, 0.7, 4); } }
    else { time += 1; flashI[i] = -0.3; ev.push({ k: 'no', i: i }); A.sfx('wrong'); fx.text(land ? 520 : 440, land ? 46 : 166, '+1초', '#ffb39a', 26); }
    hud();
  }
  function score() { var par = [12, 22, 40][si()]; return Math.max(10, Math.round(1000 * (si() + 1) * par / Math.max(par * 0.3, time))); }
  function update(dt) {
    fx.update(dt); if (!on3()) ev.length = 0; for (var k in flashI) { flashI[k] += flashI[k] > 0 ? -dt : dt; if (Math.abs(flashI[k]) < 0.02) delete flashI[k]; }
    if (endT > 0) { endT -= dt; if (endT <= 0) {
      if (diff === 3) { var sc = score(), db = dailyBest(sc); S.gameOver(sc, [['기록', time.toFixed(2) + '초'], ['오늘 최고', A.fmt(db)], ['모드', '오늘의 도전']], { kick: '유적의 문', title: '오늘의 문을 열었어요!', win: true }); return; }
      var key = 'neowa_schulte_time_' + diff, b = parseFloat(A.get(key, '0')), prev = b; if (!b || time < b) A.set(key, time.toFixed(2));
      S.gameOver(score(), [['기록', time.toFixed(2) + '초'], ['최단', parseFloat(A.get(key, '0')).toFixed(2) + '초'], ['최단 대비', prev ? (time < prev ? '-' : '+') + Math.abs(time - prev).toFixed(2) + '초' : '첫 기록']], { kick: '유적의 문', title: !prev || time < prev ? '최단 기록!' : '문을 열었어요!', win: true }); } return; }
    time += dt; idleT += dt; hud();
  }
  function demo() { if (!nums) { n = 4 + si(); var m = n * n, k = m === 25 ? 7 : m === 16 ? 7 : 11; nums = []; for (var q = 1; q <= m; q++) nums.push((q * k) % m + 1); done = {}; flashI = {}; nextN = 1; endT = 0; } }
  // 황금 해 그림(0~1 크기). 돌이 뒤집히면 한 조각씩 보임. 2D와 3D가 같이 씀
  function sun(x) {
    var i, a; x.fillStyle = '#1f6f78'; x.fillRect(0, 0, 1, 1); x.fillStyle = '#2f8a8c'; x.beginPath(); x.arc(0.5, 0.5, 0.47, 0, 7); x.fill();
    for (i = 0; i < 16; i++) { a = i / 16 * 6.2832; x.save(); x.translate(0.5, 0.5); x.rotate(a); x.fillStyle = i % 2 ? '#e8a92c' : '#f6d25c'; x.beginPath(); x.moveTo(0.24, -0.052); x.lineTo(i % 2 ? 0.38 : 0.45, 0); x.lineTo(0.24, 0.052); x.closePath(); x.fill(); x.restore(); }
    x.fillStyle = '#c9762a'; x.beginPath(); x.arc(0.5, 0.5, 0.265, 0, 7); x.fill(); x.fillStyle = '#f6cf52'; x.beginPath(); x.arc(0.5, 0.5, 0.24, 0, 7); x.fill();
    x.fillStyle = '#7a4418'; [0.42, 0.58].forEach(function (q) { x.beginPath(); x.ellipse(q, 0.47, 0.026, 0.036, 0, 0, 7); x.fill(); }); x.fillStyle = '#e8903a'; [0.365, 0.635].forEach(function (q) { x.beginPath(); x.arc(q, 0.545, 0.03, 0, 7); x.fill(); }); x.strokeStyle = '#7a4418'; x.lineWidth = 0.018; x.lineCap = 'round'; x.beginPath(); x.arc(0.5, 0.53, 0.075, 0.35, 2.8); x.stroke(); x.beginPath(); x.moveTo(0.5, 0.48); x.lineTo(0.49, 0.535); x.lineTo(0.51, 0.535); x.stroke();
    [[0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9]].forEach(function (q) { x.fillStyle = '#f6d25c'; x.beginPath(); x.arc(q[0], q[1], 0.045, 0, 7); x.fill(); x.fillStyle = '#d8553d'; x.beginPath(); x.arc(q[0], q[1], 0.024, 0, 7); x.fill(); });
  }
  // 3D 장면에 넘기는 상태
  var V = { sun: sun };
  function view() { demo(); V.key = land ? 'l' : 'p'; V.land = land; V.n = n; V.x0 = (W - SZ) / 2; V.y0 = Y0; V.sz = SZ; V.nums = nums; V.done = done; V.flash = flashI; V.prog = nextN ? (nextN - 1) / (n * n) : 0; V.ev = ev; return V; }
  function at3(x, y, z) { return on3() ? G3.mod.at(x, y, z) : { x: x, y: y }; }
  function render(c) {
    demo();
    if (G3.draw(c, fx)) { ui(c); if (fx.pop) fx.pop(c, S); return; }
    var o = fx.offset(), s = cs(), x0 = (W - SZ) / 2, i, r = Math.min(14, s * 0.12);
    c.save(); c.translate(o[0], o[1]);
    c.fillStyle = '#8fa06a'; c.fillRect(-10, -10, W + 20, H + 20); c.fillStyle = 'rgba(40,40,20,.35)'; A.rr(c, x0 - 14, Y0 - 6, SZ + 28, SZ + 28, 18); c.fill(); c.fillStyle = '#6e6656'; A.rr(c, x0 - 14, Y0 - 14, SZ + 28, SZ + 28, 18); c.fill();
    for (i = 0; i < n * n; i++) { var x = x0 + (i % n) * s + (flashI[i] < 0 ? Math.sin(S.time * 60) * 4 : 0), y = Y0 + Math.floor(i / n) * s; c.save(); A.rr(c, x + 3, y + 3, s - 6, s - 6, r); if (done[i]) { c.clip(); c.translate(x0, Y0); c.scale(SZ, SZ); sun(c); } else { c.fillStyle = flashI[i] < 0 ? '#e0907a' : '#dccba6'; c.fill(); c.fillStyle = 'rgba(90,70,40,.25)'; A.rr(c, x + 3, y + s - 10, s - 6, 7, 4); c.fill(); } c.restore(); }
    fx.draw(c); c.restore(); ui(c); if (fx.pop) fx.pop(c, S);
  }
  // 표시와 숫자: 2D와 3D 위에 똑같이 그림
  function ui(c) {
    var FT = '"Pretendard Variable",system-ui', s = cs(), x0 = (W - SZ) / 2, i, p, play = S.state !== 'ready';
    if (!land && A.topShade && play) A.topShade(c, W, '46,48,24');
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 ' + Math.round(s * 0.46) + 'px ' + FT;
    if (play) for (i = 0; i < n * n; i++) { if (done[i]) continue; p = at3(x0 + (i % n + 0.5) * s, Y0 + (Math.floor(i / n) + 0.5) * s, 22); var dx = flashI[i] < 0 ? Math.sin(S.time * 60) * 4 : 0; c.fillStyle = 'rgba(255,248,226,.85)'; c.fillText(String(nums[i]), p.x + dx + 1.5, p.y + 3.5); c.fillStyle = flashI[i] < 0 ? '#9c1f0c' : '#3d2c18'; c.fillText(String(nums[i]), p.x + dx, p.y + 1.5);
      if (idleT > 6 && nums[i] === nextN && S.state === 'playing') { c.strokeStyle = 'rgba(240,160,30,' + (0.6 + Math.sin(S.time * 6) * 0.35) + ')'; c.lineWidth = 5; A.rr(c, p.x - s * 0.42, p.y - s * 0.42, s * 0.84, s * 0.84, s * 0.12); c.stroke(); } } // 6초 넘게 못 찾으면 살짝 알려 줌
    if (play) { var t = nextN <= n * n ? '다음  ' + nextN : '완성!', b = bestT && diff !== 3 ? '최단 ' + bestT.toFixed(2) + '초' : ''; c.font = '800 ' + (land ? 28 : 34) + 'px ' + FT; var w = Math.max(130, c.measureText(t).width + 44), px = W / 2, py = land ? 42 : 162, ph = land ? 44 : 54; c.fillStyle = 'rgba(52,40,20,.92)'; A.rr(c, px - w / 2, py - ph / 2, w, ph, ph / 2); c.fill(); c.strokeStyle = 'rgba(246,210,92,.8)'; c.lineWidth = 2; c.stroke(); c.fillStyle = '#ffe08a'; c.fillText(t, px, py + 1);
      if (b) { c.font = '700 16px ' + FT; var bw = c.measureText(b).width + 26, bx = land ? 180 : px, by = land ? 44 : 213; c.fillStyle = 'rgba(52,40,20,.8)'; A.rr(c, bx - bw / 2, by - 13, bw, 26, 13); c.fill(); c.fillStyle = '#fff3d6'; c.fillText(b, bx, by + 1); } }
  }
  var last = '';
  function hud() { var k = nextN + '|' + Math.floor(time * 10); if (k === last) return; last = k; document.getElementById('hA').textContent = A.fmt(score()); document.getElementById('hB').textContent = Math.min(nextN, n * n); document.getElementById('hC').textContent = time.toFixed(1); document.getElementById('hMult').textContent = diff === 3 ? '오늘의 도전' : n + '×' + n; }
  document.getElementById('stage').addEventListener('pointerdown', function (e) { if (S.state !== 'playing') return; var p = S.toLocal(e), s = cs(), x = Math.floor((p.x - (W - SZ) / 2) / s), y = Math.floor((p.y - Y0) / s); if (x >= 0 && y >= 0 && x < n && y < n) tap(y * n + x); });
  var dbtns = document.querySelectorAll('[data-diff]');
  function pd() { dbtns.forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-diff') === diff); }); }
  dbtns.forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); diff = +b.getAttribute('data-diff'); A.set('neowa_schulte_diff', diff); A.sfx('click'); pd(); nums = null; }); }); pd();
  var S = new A.Shell({ id: 'schulte', W: W, H: H, land: [720, 720], bloom: 0, onResize: geo, reset: reset, update: update, idle: function (dt) { fx.update(dt); }, render: render,
    keydown: function (e) { if (!/^[0-9]$/.test(e.key)) return; kbdBuf = (kbdBuf + e.key).slice(-2); var want = String(nextN); if (kbdBuf.slice(-want.length) === want) { var i = nums.indexOf(nextN); tap(i); kbdBuf = ''; } } });
  // 가로 화면: 게임판 위 점수판을 숨기고 같은 내용을 오른쪽 패널 점수판에 보여 줌 (extra = 패널에 더 넣을 HTML)
  function landStats(sh, extra) {
    var hudEl = document.querySelector('.g-hud'); if (!hudEl || !sh.panelSlot) return;
    hudEl.setAttribute('data-land-hide', '');
    var ids = ['hA', 'hB', 'hC'];
    sh.panelSlot.innerHTML = '<div class="g-card gp-stats">' + ids.map(function (id) { return '<div><span id="p' + id + 'L"></span><b id="p' + id + '"></b>' + (id === 'hA' ? '<em id="phM" style="font-style:normal;font-size:12px;font-weight:700;color:var(--accent)"></em>' : '') + '</div>'; }).join('') + '</div>' + (extra || '');
    function sync() { var m = document.getElementById('hMult'); document.getElementById('phM').textContent = m ? m.textContent : '';
      ids.forEach(function (id) { var v = document.getElementById(id), lb = v && v.parentNode.querySelector('.h-lb');
        document.getElementById('p' + id).textContent = v ? v.textContent : ''; document.getElementById('p' + id + 'L').textContent = lb ? lb.textContent : ''; }); }
    new MutationObserver(sync).observe(hudEl, { subtree: true, childList: true, characterData: true }); sync();
  }
  landStats(S);
})();
