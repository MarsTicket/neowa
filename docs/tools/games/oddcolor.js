(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960, land = false;
  var fx = new A.FX();
  // 3D 그림 (assets/arcade/3d/oddcolor.js). 켜지지 않으면 아래 2D 그림으로 그대로 할 수 있음. 타일 색은 조명이 바꾸지 않음
  var G3 = { draw: function () { return false; } }, ev = [];
  (function () { var s = document.createElement('script'); s.src = '../assets/arcade/3d/tablekit.js?v=6'; s.onload = function () { A.popText(fx); A.table3D('oddcolor', view, function (h) { G3 = h; }, 1); }; document.head.appendChild(s); })();
  function on3() { return !!G3.on; }
  var level, n, odd, base, oddC, time, score, endT, shakeI = -1, shakeT = 0, qT = 0, cur = { x: 0, y: 0 }, kbd = false, streak = 0, fastN = 0, bestStreak = 0, diff = A.get('neowa_oddcolor_diff', '0') === '1' ? 1 : 0;
  // 오늘의 도전: 로컬 날짜(YYYYMMDD)로 시드를 고정해 오늘은 누구나 같은 문제. rnd()는 평소엔 Math.random
  function today() { var d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
  var rnd = Math.random;
  function seedRnd(on) { if (!on) { rnd = Math.random; return; } var a = (Math.imul(today(), 0x9E3779B1) ^ 0x5bd1e995) >>> 0;
    rnd = function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; } // mulberry32
  function ri(a, b) { return Math.floor(a + rnd() * (b - a + 1)); }
  function dailyBest(sc) { var k = 'neowa_oddcolor_daily_' + today(), b = A.getInt(k); if (sc > b) { A.set(k, sc); b = sc; } return b; } // 오늘 최고 점수

  function hsl(h, s, l) { return 'hsl(' + h + ',' + s + '%,' + l + '%)'; }
  function next() {
    n = Math.min(9, 2 + Math.floor((level + 1) / 2)); odd = ri(0, n * n - 1);
    var h = ri(0, 359), s = ri(55, 85), l = ri(40, 62), d = Math.max(3, 24 - level * 1.1);
    base = hsl(h, s, l); oddC = hsl(h, s, l + (l > 52 ? -d : d)); qT = 0;
    cur.x = Math.min(cur.x, n - 1); cur.y = Math.min(cur.y, n - 1);
  }
  function reset() { level = 1; time = 60; score = 0; endT = 0; streak = 0; fastN = 0; bestStreak = 0; seedRnd(diff === 1); next(); document.getElementById('hMult') && (document.getElementById('hMult').textContent = diff === 1 ? '오늘의 도전' : ''); ev.length = 0; ev.push({ k: 'new' }); fx.clear(); hud(); }
  function geo() { var size = land ? 600 : 504, gap = n > 6 ? 4 : 8, cs = (size - gap * (n - 1)) / n; return { x0: (W - size) / 2, y0: land ? 70 : A.ui.MID - 252, cs: cs, gap: gap }; } // 가로 화면은 720x720 정사각형 판
  function tap(i) {
    if (S.state !== 'playing' || endT > 0) return;
    if (i === odd) { var fast = qT < 2, pts = 10 * level + (fast ? 5 * level : 0); score += pts; streak = fast ? streak + 1 : 0; if (fast) fastN++; bestStreak = Math.max(bestStreak, streak); // 2초 안에 찾으면 1.5배
      var g = geo(); ev.push({ k: 'ok', x: g.x0 + (i % n + 0.5) * (g.cs + g.gap) - g.gap / 2, y: g.y0 + (Math.floor(i / n) + 0.5) * (g.cs + g.gap) - g.gap / 2, s: g.cs, c: oddC, fast: fast, lv: level }); fx.text(g.x0 + (i % n + 0.5) * (g.cs + g.gap), Math.max(land ? 90 : 262, g.y0 + Math.floor(i / n) * (g.cs + g.gap)), (fast ? '빠름! ' : '') + '+' + pts, fast ? '#fff0b8' : '#fff', fast ? 28 : 22); if (!on3()) fx.burst(g.x0 + (i % n + 0.5) * (g.cs + g.gap), g.y0 + (Math.floor(i / n) + 0.5) * (g.cs + g.gap), '#fff', 16, 260, 0.4, 3); A.sfx('right', 1 + Math.min(level, 20) * 0.03); level++; time = Math.min(99, time + 1); next(); }
    else { time -= 3; streak = 0; shakeI = i; shakeT = 0.3; ev.push({ k: 'no', i: i }); A.sfx('wrong'); fx.text(land ? 590 : 446, land ? 44 : 158, '-3초', '#ffb39a', 26); }
    hud();
  }
  function update(dt) { fx.update(dt); if (!on3()) ev.length = 0; qT += dt; if (shakeT > 0) shakeT -= dt; if (endT > 0) { endT -= dt; if (endT <= 0) S.gameOver(score, [['도달 단계', String(level)], ['빠른 찾기', fastN + '번 (최고 ' + bestStreak + '연속)'], diff === 1 ? ['오늘 최고', A.fmt(dailyBest(score))] : ['마지막 색 차이', Math.round(Math.max(3, 24 - level * 1.1)) + '%']], { kick: '시간 끝', title: level > 24 ? '카멜레온도 놀랐어요!' : level > 16 ? '대단한 눈썰미!' : level > 9 ? '좋은 눈이에요!' : '다시 한 번!', win: true }); return; } time -= dt; if (time > 0 && time <= 5 && Math.ceil(time) < Math.ceil(time + dt)) A.sfx('warn'); if (time <= 0) { time = 0; endT = 1; } hud(); }
  // 3D 장면에 넘기는 상태
  var V = {};
  function view() { if (!base) { level = 3; next(); level = 1; } var g = geo(); V.key = (land ? 'l' : 'p'); V.land = land; V.x0 = g.x0; V.y0 = g.y0; V.size = land ? 600 : 504; V.cs = g.cs; V.gap = g.gap; V.n = n; V.odd = odd; V.base = base; V.oddC = oddC; V.qT = S && S.state === 'playing' ? qT : 9; V.shakeI = shakeT > 0 ? shakeI : -1; V.end = endT > 0; V.ev = ev; return V; }
  function at3(x, y, z) { return on3() ? G3.mod.at(x, y, z) : { x: x, y: y }; }
  function render(c) {
    if (!base) { level = 3; next(); level = 1; }
    if (G3.draw(c, fx)) { ui(c); if (fx.pop) fx.pop(c, S); return; }
    var o = fx.offset(), t = S.time, g = geo(), sz = land ? 600 : 504, r = Math.min(16, g.cs * 0.16);
    c.save(); c.translate(o[0], o[1]);
    c.fillStyle = '#d9d2c4'; c.fillRect(-10, -10, W + 20, H + 20); c.fillStyle = 'rgba(80,66,48,.35)'; A.rr(c, g.x0 - 14, g.y0 - 6, sz + 28, sz + 28, 20); c.fill(); c.fillStyle = '#6f665a'; A.rr(c, g.x0 - 14, g.y0 - 14, sz + 28, sz + 28, 20); c.fill();
    for (var i = 0; i < n * n; i++) { var x = g.x0 + (i % n) * (g.cs + g.gap) + (i === shakeI && shakeT > 0 ? Math.sin(t * 60) * 5 : 0), y = g.y0 + Math.floor(i / n) * (g.cs + g.gap), e = g.cs * 0.05; c.fillStyle = '#f4f0e8'; A.rr(c, x, y, g.cs, g.cs, r); c.fill(); c.fillStyle = i === odd ? oddC : base; A.rr(c, x + e, y + e, g.cs - e * 2, g.cs - e * 2, r * 0.8); c.fill(); }
    fx.draw(c); c.restore(); ui(c); if (fx.pop) fx.pop(c, S);
  }
  // 표시와 글자: 2D와 3D 위에 똑같이 그림
  function ui(c) {
    var FT = '"Pretendard Variable",system-ui', g = geo(), play = S.state !== 'ready';
    if (!land && A.topShade && play) A.topShade(c, W, '60,50,38');
    function ring(i, col, lw) { var w = g.cs + g.gap, a = at3(g.x0 + (i % n) * w, g.y0 + Math.floor(i / n) * w, 12), b = at3(g.x0 + (i % n) * w + g.cs, g.y0 + Math.floor(i / n) * w + g.cs, 12); c.strokeStyle = 'rgba(30,22,12,.8)'; c.lineWidth = lw + 4; A.rr(c, a.x - 3, a.y - 3, b.x - a.x + 6, b.y - a.y + 6, Math.min(18, g.cs * 0.2)); c.stroke(); c.strokeStyle = col; c.lineWidth = lw; c.stroke(); }
    if (endT > 0) ring(odd, '#ffe07a', 5); if (kbd && S.state === 'playing') ring(cur.y * n + cur.x, '#fff', 4);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    if (play && time != null) { var bw = land ? 510 : 500, bx = land ? 150 : 20, by = land ? 9 : 128; c.fillStyle = 'rgba(60,50,38,.55)'; A.rr(c, bx, by, bw, 11, 5.5); c.fill(); c.fillStyle = time < 10 ? '#e8583a' : '#fff6dc'; A.rr(c, bx, by, Math.max(11, bw * A.clamp(time / 60, 0, 1)), 11, 5.5); c.fill();
      var s = level + '단계 · ' + n + '×' + n + (streak > 1 ? ' · 빠르게 ' + streak + '연속' : ''); c.font = '700 ' + (land ? 17 : 21) + 'px ' + FT; var w = c.measureText(s).width + 34, px = land ? 150 + w / 2 : W / 2, py = land ? 37 : 174, ph = land ? 26 : 40; c.fillStyle = 'rgba(60,46,30,.9)'; A.rr(c, px - w / 2, py - ph / 2, w, ph, ph / 2); c.fill(); c.fillStyle = streak > 1 ? '#ffe07a' : '#fff6e4'; c.fillText(s, px, py + 1); }
    if (!land) { c.font = '700 16px ' + FT; c.fillStyle = '#4a3c2a'; c.fillText('하나만 다른 색을 찾아 탭하세요 · 2초 안이면 보너스', W / 2, 936); }
  }
  var last = '';
  function hud() { var k = score + '|' + level + '|' + Math.ceil(time); if (k === last) return; last = k; document.getElementById('hA').textContent = A.fmt(score); document.getElementById('hB').textContent = level; var tt = document.getElementById('hC'); tt.textContent = Math.ceil(time); tt.style.color = time < 10 ? '#ff9a7a' : ''; }
  document.getElementById('stage').addEventListener('pointerdown', function (e) { if (S.state !== 'playing') return; var p = S.toLocal(e), g = geo(), x = Math.floor((p.x - g.x0) / (g.cs + g.gap)), y = Math.floor((p.y - g.y0) / (g.cs + g.gap)); if (x >= 0 && y >= 0 && x < n && y < n) { kbd = false; tap(y * n + x); } });
  // 모드 버튼: 0 = 기본, 1 = 오늘의 도전
  var dbtns = document.querySelectorAll('[data-diff]');
  function pd() { dbtns.forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-diff') === diff); }); }
  dbtns.forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); diff = +b.getAttribute('data-diff'); A.set('neowa_oddcolor_diff', diff); A.sfx('click'); pd(); }); }); pd();
  var S = new A.Shell({ id: 'oddcolor', W: W, H: H, land: [720, 720], bloom: 0, onResize: function (sh) { land = !!sh.land; W = sh.W; H = sh.H; }, reset: reset, update: update, idle: function (dt) { fx.update(dt); }, render: render,
    keydown: function (e) { var k = e.key.length === 1 ? e.key.toLowerCase() : e.key; kbd = true;
      if (k === 'ArrowLeft' || k === 'a') cur.x = (cur.x + n - 1) % n; if (k === 'ArrowRight' || k === 'd') cur.x = (cur.x + 1) % n;
      if (k === 'ArrowUp' || k === 'w') cur.y = (cur.y + n - 1) % n; if (k === 'ArrowDown' || k === 's') cur.y = (cur.y + 1) % n;
      if ((k === ' ' || k === 'Enter') && !e.repeat) tap(cur.y * n + cur.x); } });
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
