(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960, land = false;
  var C = [['빨강', '#e0301e'], ['파랑', '#1f62d6'], ['초록', '#18a04a'], ['노랑', '#f7bd0a']];
  var fx = new A.FX();
  // 3D 그림 (assets/arcade/3d/stroop.js). 켜지지 않으면 아래 2D 그림으로 그대로 할 수 있음. 글자 색과 단추 색은 조명이 바꾸지 않음
  var G3 = { draw: function () { return false; } }, ev = [], mark = null; // mark = 틀렸을 때 잠깐 보여 주는 정답
  (function () { var s = document.createElement('script'); s.src = '../assets/arcade/3d/tablekit.js?v=6'; s.onload = function () { A.popText(fx); A.table3D('stroop', view, function (h) { G3 = h; }, 1); }; document.head.appendChild(s); })();
  function on3() { return !!G3.on; }
  var word, ink, askMeaning, time, score, combo, n, endT, qT = 0, order = [0, 1, 2, 3], qn = 0, maxCombo = 0, miss = 0, fastN = 0, diff = A.get('neowa_stroop_diff', '0') === '1' ? 1 : 0;
  // 오늘의 도전: 로컬 날짜(YYYYMMDD)로 시드를 고정해 오늘은 누구나 같은 문제. rnd()는 평소엔 Math.random
  function today() { var d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
  var rnd = Math.random;
  function seedRnd(on) { if (!on) { rnd = Math.random; return; } var a = (Math.imul(today(), 0x9E3779B1) ^ 0x5bd1e995) >>> 0;
    rnd = function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; } // mulberry32
  function ri(a, b) { return Math.floor(a + rnd() * (b - a + 1)); }
  function dailyBest(sc) { var k = 'neowa_stroop_daily_' + today(), b = A.getInt(k); if (sc > b) { A.set(k, sc); b = sc; } return b; } // 오늘 최고 점수

  function next() { var pw = word, pi = ink; qn++; do { word = ri(0, 3); do { ink = ri(0, 3); } while (ink === word && rnd() < 0.8); } while (word === pw && ink === pi);
    askMeaning = qn > 9 && rnd() < Math.min(0.35, 0.12 + qn * 0.005); qT = 0; // 갈수록 '뜻' 함정이 잦아짐
    order = [0, 1, 2, 3]; if (n >= 25) for (var i = 3; i > 0; i--) { var j = ri(0, i), t = order[i]; order[i] = order[j]; order[j] = t; } } // 25개부터 버튼 자리가 섞임
  // 버튼 자리: 세로 540x960(아래 2x2) / 가로 900x600(오른쪽 큰 2x2). [x, y, 너비, 높이]
  function btnXY(slot) { return land ? [470 + (slot % 2) * 212, 40 + Math.floor(slot / 2) * 270, 198, 250] : [34 + (slot % 2) * 242, 556 + Math.floor(slot / 2) * 166, 230, 150]; }
  function QX() { return land ? 230 : W / 2; }
  function reset() { time = 45; score = 0; combo = 0; n = 0; endT = 0; qn = 0; maxCombo = 0; miss = 0; fastN = 0; word = ink = null; seedRnd(diff === 1); next(); document.getElementById('hMult').textContent = diff === 1 ? '오늘의 도전' : ''; mark = null; ev.length = 0; ev.push({ k: 'new' }); fx.clear(); hud(); }
  function choose(k) {
    if (S.state !== 'playing' || endT > 0) return;
    var ok = askMeaning ? k === word : k === ink;
    if (ok) { n++; combo++; maxCombo = Math.max(maxCombo, combo); var fast = qT < 1; if (fast) fastN++; var pts = 10 + combo * 2 + (fast ? 5 : 0); score += pts; if (n === 25) S.banner('25개 돌파!', '이제 버튼 자리가 섞여요'); ev.push({ k: 'ok', slot: order.indexOf(k), fast: fast, n: n, combo: combo }); A.sfx(combo >= 3 ? 'combo' : 'right', 1 + Math.min(combo, 15) * 0.03); var bp = btnXY(order.indexOf(k)); fx.text(bp[0] + bp[2] / 2, bp[1] + 14, (fast ? '빠름! ' : '') + '+' + pts, '#fff6dc', fast ? 26 : 22); if (n % 10 === 0) { mark = { t: -0.4, s: n + '개! 등대를 지나요', good: true }; A.sfx('level'); } }
    else { combo = 0; miss++; time -= 2; mark = { t: 0, s: '정답은 ' + C[askMeaning ? word : ink][0] + ' (' + (askMeaning ? '뜻' : '색') + ')' }; ev.push({ k: 'no', slot: order.indexOf(k), right: order.indexOf(askMeaning ? word : ink) }); A.sfx('wrong'); if (!on3()) fx.shake(5, 0.15); }
    next(); hud();
  }
  function update(dt) { fx.update(dt); qT += dt; if (!on3()) ev.length = 0; if (mark && (mark.t += dt) > 1.1) mark = null; if (endT > 0) { endT -= dt; if (endT <= 0) S.gameOver(score, [['정답', n + ' (' + (n + miss ? Math.round(n / (n + miss) * 100) : 0) + '%)'], ['최대 콤보', String(maxCombo)], diff === 1 ? ['오늘 최고', A.fmt(dailyBest(score))] : ['빠른 정답', fastN + '개']], { kick: '항해 끝', title: miss === 0 && n > 20 ? '한 번도 안 속았어요!' : n > 40 ? '대단한 집중력!' : n > 20 ? '좋은 항해!' : '다시 한 번!', win: true }); return; } time -= dt; if (time > 0 && time <= 5 && Math.ceil(time) < Math.ceil(time + dt)) A.sfx('warn'); if (time <= 0) { time = 0; endT = 0.6; } hud(); }
  function sail() { return land ? [36, 132, 388, 262] : [46, 206, 448, 286]; }
  // 3D 장면에 넘기는 상태
  var V = { btn: [0, 1, 2, 3].map(function () { return {}; }) };
  function view() { V.key = land ? 'l' : 'p'; V.land = land; V.sail = sail(); order.forEach(function (ci, i) { var b = btnXY(i), q = V.btn[i]; q.x = b[0]; q.y = b[1]; q.w = b[2]; q.h = b[3]; q.c = C[ci][1]; }); V.combo = combo || 0; V.n = n || 0; V.mean = !!askMeaning && S.state !== 'ready'; V.qT = qT; V.ev = ev; return V; }
  function at3(x, y, z) { return on3() ? G3.mod.at(x, y, z) : { x: x, y: y }; }
  function render(c) {
    if (G3.draw(c, fx)) { ui(c); if (fx.pop) fx.pop(c, S); return; }
    var o = fx.offset(), s = sail(), i;
    c.save(); c.translate(o[0], o[1]);
    c.fillStyle = '#5aa9c4'; c.fillRect(-10, -10, W + 20, H + 20); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 3; c.lineCap = 'round'; for (i = 0; i < 26; i++) { var wx = (i * 137) % W, wy = (i * 211 + (S.time || 0) * 30) % H; c.beginPath(); c.arc(wx, wy, 14, Math.PI * 1.2, Math.PI * 1.8); c.stroke(); } c.lineCap = 'butt';
    c.fillStyle = '#c99358'; if (land) c.fillRect(446, -10, W, H + 20); else c.fillRect(-10, 536, W + 20, H); c.fillStyle = 'rgba(90,50,18,.25)'; for (i = 0; i < 12; i++) if (land) c.fillRect(446, i * 60, W, 2); else c.fillRect(i * 54, 536, 2, H); c.fillStyle = '#7a4a26'; if (land) c.fillRect(438, -10, 10, H + 20); else c.fillRect(-10, 528, W + 20, 10);
    c.fillStyle = '#7a4a26'; A.rr(c, s[0] - 14, s[1] - 10, s[2] + 28, 14, 7); c.fill(); A.rr(c, s[0] - 14, s[1] + s[3] - 4, s[2] + 28, 14, 7); c.fill(); c.fillStyle = '#fbf3e0'; c.fillRect(s[0], s[1], s[2], s[3]); if (askMeaning && S.state !== 'ready') { c.strokeStyle = '#e8a91c'; c.lineWidth = 12; c.strokeRect(s[0] + 6, s[1] + 6, s[2] - 12, s[3] - 12); }
    order.forEach(function (ci, i) { var b = btnXY(i); c.fillStyle = 'rgba(60,30,8,.45)'; A.rr(c, b[0], b[1] + 6, b[2], b[3], 22); c.fill(); c.fillStyle = '#6d4424'; A.rr(c, b[0], b[1], b[2], b[3], 22); c.fill(); c.fillStyle = C[ci][1]; A.rr(c, b[0] + 9, b[1] + 9, b[2] - 18, b[3] - 18, 15); c.fill(); });
    fx.draw(c); c.restore(); ui(c); if (fx.pop) fx.pop(c, S);
  }
  // 표시와 글자, 단추 이름: 2D와 3D 위에 똑같이 그림
  function ui(c) {
    var FT = '"Pretendard Variable",system-ui', s = sail(), mx = s[0] + s[2] / 2, my = s[1] + s[3] / 2, z = at3(mx, my + (on3() ? 12 : 0), 46), play = S.state !== 'ready', mean = askMeaning && play;
    if (!land && A.topShade && play) A.topShade(c, W, '16,50,66');
    if (!play) return; // 시작 화면에서는 안내 글과 겹치지 않게 글자를 숨김
    c.textAlign = 'center'; c.textBaseline = 'middle';
    // 돛의 글자: 빛의 영향 없이 단추와 똑같은 색
    var e = play ? Math.min(1, qT / 0.1) : 1, fs = land ? 128 : 146; c.save(); c.translate(z.x, z.y + 4); c.scale(0.86 + 0.14 * e, 0.86 + 0.14 * e); c.font = '800 ' + fs + 'px ' + FT; c.lineJoin = 'round'; c.lineWidth = 9; c.strokeStyle = 'rgba(52,34,20,.9)'; c.strokeText(C[word == null ? 0 : word][0], 0, 0); c.fillStyle = C[ink == null ? 1 : ink][1]; c.fillText(C[word == null ? 0 : word][0], 0, 0); c.restore();
    // 무엇을 고를지 팻말
    var by = land ? 84 : 158, bw = land ? 372 : 400, txt = mean ? '이번엔 글자의 뜻!' : '글자의 색을 고르세요', pop = mean ? 1 + Math.max(0, 0.2 - qT) * 0.8 : 1; c.save(); c.translate(mx, by); c.scale(pop, pop); c.fillStyle = 'rgba(20,40,50,.35)'; A.rr(c, -bw / 2, -23, bw, 52, 14); c.fill(); c.fillStyle = mean ? '#ffcf3f' : '#5b3a20'; A.rr(c, -bw / 2, -26, bw, 52, 14); c.fill(); c.strokeStyle = mean ? '#7a4a10' : 'rgba(255,230,196,.5)'; c.lineWidth = mean ? 4 : 2; c.stroke(); c.fillStyle = mean ? '#3a2208' : '#fff3dc'; c.font = '800 ' + (mean ? 28 : 25) + 'px ' + FT; c.fillText(txt, 0, 1); c.restore();
    // 남은 시간
    if (play && time != null) { var tw = land ? 388 : 448, tx = mx - tw / 2, ty = land ? 430 : 514; c.fillStyle = 'rgba(16,40,54,.6)'; A.rr(c, tx, ty, tw, 12, 6); c.fill(); c.fillStyle = time < 10 ? '#ff6a4a' : '#fff0c0'; A.rr(c, tx, ty, Math.max(12, tw * A.clamp(time / 45, 0, 1)), 12, 6); c.fill();
      if (land) { c.font = '800 28px ' + FT; c.lineWidth = 6; c.strokeStyle = 'rgba(16,40,54,.75)'; var ts = Math.ceil(time) + '초' + (combo >= 3 ? ' · ' + combo + '연속' : ''); c.strokeText(ts, mx, 478); c.fillStyle = '#fff'; c.fillText(ts, mx, 478); } }
    if (mark) { c.font = '700 21px ' + FT; var w = c.measureText(mark.s).width + 32, yy = land ? 536 : 914; c.globalAlpha = Math.min(1, (1.1 - mark.t) * 4); c.fillStyle = mark.good ? '#1d5a70' : '#7d2415'; A.rr(c, mx - w / 2, yy - 20, w, 40, 20); c.fill(); c.fillStyle = '#fff1e6'; c.fillText(mark.s, mx, yy + 1); c.globalAlpha = 1; }
    order.forEach(function (ci, i) { var b = btnXY(i), p = at3(b[0] + b[2] / 2, b[1] + b[3] / 2, 20), fz = land ? 38 : 34; c.font = '800 ' + fz + 'px ' + FT; c.lineWidth = 7; c.strokeStyle = 'rgba(40,22,8,.55)'; c.strokeText(C[ci][0], p.x, p.y); c.fillStyle = '#fff'; c.fillText(C[ci][0], p.x, p.y); if (!document.body.classList.contains('touch')) { p = at3(b[0] + 28, b[1] + 28, 20); c.font = '800 16px ' + FT; c.fillStyle = 'rgba(40,22,8,.65)'; c.beginPath(); c.arc(p.x, p.y, 13, 0, 7); c.fill(); c.fillStyle = '#fff'; c.fillText(i + 1, p.x, p.y + 1); } });
  }
  var last = '';
  function hud() { var k = score + '|' + Math.ceil(time) + '|' + combo; if (k === last) return; last = k; document.getElementById('hA').textContent = A.fmt(score); var t = document.getElementById('hB'); t.textContent = Math.ceil(time); t.style.color = time < 10 ? '#ff9a7a' : ''; document.getElementById('hC').textContent = combo; }
  document.getElementById('stage').addEventListener('pointerdown', function (e) { if (S.state !== 'playing') return; var p = S.toLocal(e); order.forEach(function (ci, slot) { var b = btnXY(slot); if (p.x > b[0] && p.x < b[0] + b[2] && p.y > b[1] && p.y < b[1] + b[3]) choose(ci); }); });
  // 모드 버튼: 0 = 기본, 1 = 오늘의 도전
  var dbtns = document.querySelectorAll('[data-diff]');
  function pd() { dbtns.forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-diff') === diff); }); }
  dbtns.forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); diff = +b.getAttribute('data-diff'); A.set('neowa_stroop_diff', diff); A.sfx('click'); pd(); }); }); pd();
  var S = new A.Shell({ id: 'stroop', W: W, H: H, land: [900, 600], bloom: 0, onResize: function (sh) { land = !!sh.land; W = sh.W; H = sh.H; }, reset: reset, update: update, idle: function (dt) { fx.update(dt); }, render: render,
    keydown: function (e) { if (/^[1-4]$/.test(e.key) && !e.repeat) choose(order[+e.key - 1]); } });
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
