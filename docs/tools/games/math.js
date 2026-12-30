(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960, land = false;
  var fx = new A.FX();
  // 3D 그림 (assets/arcade/3d/math.js). 켜지지 않으면 아래 2D 그림으로 그대로 할 수 있음
  var G3 = { draw: function () { return false; } }, ev = [], mark = null, qT = 0; // mark = 방금 푼 문제와 채점 표시
  (function () { var s = document.createElement('script'); s.src = '../assets/arcade/3d/tablekit.js?v=5'; s.onload = function () { A.popText(fx); A.table3D('math', view, function (h) { G3 = h; }, 1); }; document.head.appendChild(s); })();
  function on3() { return !!G3.on; }
  var q, ans, input, time, score, combo, solved, endT, flash = 0, flashC = '#fff', maxCombo = 0, wrong = 0, diff = A.get('neowa_math_diff', '0') === '1' ? 1 : 0;
  // 오늘의 도전: 로컬 날짜(YYYYMMDD)로 시드를 고정해 오늘은 누구나 같은 문제. rnd()는 평소엔 Math.random
  function today() { var d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
  var rnd = Math.random;
  function seedRnd(on) { if (!on) { rnd = Math.random; return; } var a = (Math.imul(today(), 0x9E3779B1) ^ 0x5bd1e995) >>> 0;
    rnd = function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; } // mulberry32
  function ri(a, b) { return Math.floor(a + rnd() * (b - a + 1)); }
  function dailyBest(sc) { var k = 'neowa_math_daily_' + today(), b = A.getInt(k); if (sc > b) { A.set(k, sc); b = sc; } return b; } // 오늘 최고 점수

  function makeQ() {
    var lv = solved, ops = ['+', '-']; if (lv >= 10) ops.push('×'); if (lv >= 20) ops.push('÷'); var op = ops[ri(0, ops.length - 1)], a, b;
    var m = Math.min(99, 9 + lv * 4);
    if (op === '+') { a = ri(2, m); b = ri(2, m); ans = a + b; }
    else if (op === '-') { a = ri(5, m); b = ri(1, a + (lv > 15 ? 20 : 0)); ans = a - b; }
    else if (op === '÷') { b = ri(2, 9); ans = ri(2, Math.min(12, 2 + Math.floor(lv / 5))); a = b * ans; }
    else { a = ri(2, Math.min(lv >= 30 ? 19 : 12, 3 + Math.floor(lv / 4))); b = ri(2, 9); ans = a * b; }
    if (q === a + ' ' + op + ' ' + b) return makeQ(); // 같은 문제 연속 방지
    q = a + ' ' + op + ' ' + b; input = ''; qT = 0;
  }
  function reset() { mark = null; ev.length = 0; ev.push({ k: 'new' }); time = 60; score = 0; combo = 0; solved = 0; endT = 0; maxCombo = 0; wrong = 0; q = ''; seedRnd(diff === 1); makeQ(); document.getElementById('hMult').textContent = diff === 1 ? '오늘의 도전' : ''; fx.clear(); hud(); }
  // 정답 보너스 시간은 오래 갈수록 줄어 한 판이 끝없이 길어지지 않게 함. 자릿수가 찼거나 부호가 다르면 오답
  function type(ch) {
    if (S.state !== 'playing' || endT > 0) return;
    if (ch === 'del') { input = input.slice(0, -1); A.sfx('click'); return; }
    if (ch === 'skip') { time -= 3; combo = 0; mark = { t: 0, ok: false, q: q, a: String(ans) }; ev.push({ k: 'no' }); A.sfx('wall'); makeQ(); hud(); return; }
    if (ch === '-') { if (!input) input = '-'; return; }
    if (input.length >= 4) return; input += ch; A.sfx('tick', 1.2);
    ev.push({ k: 'key', c: ch }); if (+input === ans) { mark = { t: 0, ok: true, q: q, a: input }; solved++; ev.push({ k: 'ok', n: combo + 1, solved: solved }); combo++; maxCombo = Math.max(maxCombo, combo); var pts = 10 + combo * 2; score += pts; time = Math.min(99, time + (solved <= 15 ? 2 : solved <= 30 ? 1.5 : solved <= 50 ? 1 : solved <= 80 ? 0.7 : 0.5));
      if (solved % 10 === 0 && solved <= 50) { time = Math.min(99, time + 3); S.banner(solved + '문제!', '보너스 +3초'); A.sfx('level'); }  A.sfx(combo >= 3 ? 'combo' : 'right', 1 + Math.min(combo, 15) * 0.03); fx.text(land ? 406 : 470, land ? 112 : 128, '+' + pts, '#ffe08a', 24 + Math.min(12, combo)); makeQ(); }
    else if (input !== '-' && (input.replace('-', '').length >= String(Math.abs(ans)).length || (ans >= 0) !== (input.charAt(0) !== '-'))) { time -= 3; combo = 0; wrong++; mark = { t: 0, ok: false, q: '', a: input }; ev.push({ k: 'no' }); A.sfx('wrong'); if (!on3()) fx.shake(5, 0.15); input = ''; }
    hud();
  }
  function update(dt) { fx.update(dt); if (!on3()) ev.length = 0; qT += dt; if (mark) { mark.t += dt; if (mark.t > 0.6) mark = null; } if (flash > 0) flash -= dt; if (endT > 0) { endT -= dt; if (endT <= 0) S.gameOver(score, [['맞힌 문제', String(solved)], ['최대 콤보', String(maxCombo)], diff === 1 ? ['오늘 최고', A.fmt(dailyBest(score))] : ['정확도', (solved + wrong ? Math.round(solved / (solved + wrong) * 100) : 0) + '%']], { kick: '시간 끝', win: true }); return; } time -= dt; if (time > 0 && time <= 5 && Math.ceil(time) < Math.ceil(time + dt)) A.sfx('warn'); if (time <= 0) { time = 0; endT = 0.6; } hud(); }
  var KEYS = ['7', '8', '9', '4', '5', '6', '1', '2', '3', '-', '0', 'del'];
  // 화면 배치: 세로 540x960 / 가로 900x600(왼쪽 문제·입력·건너뛰기, 오른쪽 큰 숫자판)
  function keyRect(i) { return land ? [478 + (i % 3) * 138, 24 + Math.floor(i / 3) * 118, 124, 104] : [60 + (i % 3) * 145, 410 + Math.floor(i / 3) * 110, 130, 98]; }
  function skipRect() { return land ? [40, 500, 380, 72] : [60, 872, 420, 60]; }
  function QX() { return land ? 230 : W / 2; }
  // 화면 자리: 칠판과 기찻길
  function boardR() { return land ? [24, 18, 412, 236] : [16, 92, W - 32, 214]; }
  function trackR() { return land ? [14, 300, 432, 78] : [0, 322, W, 74]; }
  // 3D 장면에 넘기는 상태
  var V = {};
  function view() { V.key = land ? 'l' : 'p'; V.land = land; V.board = boardR(); V.track = trackR(); V.keys = KEYS.map(function (k, i) { var r = keyRect(i); return { k: k, x: r[0], y: r[1], w: r[2], h: r[3] }; }); V.solved = solved || 0; V.combo = combo || 0; V.ev = ev; return V; }
  function at3(x, y, z) { return on3() ? G3.mod.at(x, y, z) : { x: x, y: y }; }
  var KC = ['#f3b7a0', '#f6d48c', '#a9d6b8', '#a8cbea'];
  V.KC = KC;
  function render(c) {
    if (G3.draw(c, fx)) { ui(c); if (fx.pop) fx.pop(c, S); return; }
    var o = fx.offset(), b = boardR(), t = trackR(), i;
    c.save(); c.translate(o[0], o[1]);
    c.fillStyle = '#e4c79c'; c.fillRect(-10, -10, W + 20, H + 20); c.fillStyle = 'rgba(140,96,50,.14)'; for (i = 0; i < H; i += 60) c.fillRect(-10, i, W + 20, 3);
    c.fillStyle = 'rgba(60,34,10,.35)'; A.rr(c, b[0] - 8, b[1] - 3, b[2] + 18, b[3] + 18, 14); c.fill(); c.fillStyle = '#a56a3a'; A.rr(c, b[0] - 9, b[1] - 9, b[2] + 18, b[3] + 18, 14); c.fill(); c.fillStyle = '#2f5d4c'; A.rr(c, b[0], b[1], b[2], b[3], 6); c.fill();
    var ty = t[1] + t[3] - 16; c.fillStyle = '#8a5c34'; for (i = 0; i < t[2]; i += 22) c.fillRect(t[0] + i, ty - 6, 10, 18); c.fillStyle = '#8d949c'; c.fillRect(t[0], ty - 4, t[2], 4); c.fillRect(t[0], ty + 6, t[2], 4);
    var x = t[0] + 60 + (t[2] - 150) * ((solved || 0) % 10) / 10; c.fillStyle = '#d3492f'; A.rr(c, x - 22, ty - 40, 50, 32, 8); c.fill(); c.fillStyle = '#2f5f9e'; c.fillRect(x + 10, ty - 52, 10, 14); for (i = 0; i < Math.min(6, combo || 0); i++) { c.fillStyle = KC[i % 4]; A.rr(c, x - 62 - i * 38, ty - 34, 34, 26, 6); c.fill(); }
    KEYS.forEach(function (k, i) { var r = keyRect(i); c.fillStyle = 'rgba(80,46,16,.35)'; A.rr(c, r[0], r[1] + 5, r[2], r[3], 18); c.fill(); c.fillStyle = k === 'del' ? '#c9b196' : KC[Math.floor(i / 3)]; A.rr(c, r[0], r[1], r[2], r[3], 18); c.fill(); });
    fx.draw(c); c.restore(); ui(c); if (fx.pop) fx.pop(c, S);
  }
  // 표시와 글자, 단추: 2D와 3D 위에 똑같이 그림
  function ui(c) {
    var b = boardR(), FT = '"Pretendard Variable",system-ui', qx = b[0] + b[2] / 2, qy = b[1] + b[3] * 0.33, ay = b[1] + b[3] * 0.7, z = at3(qx, qy, 8);
    if (!land && A.topShade && S.state !== 'ready') A.topShade(c, W, '60,36,14');
    c.save(); c.translate(z.x - qx, z.y - qy); c.textAlign = 'center'; c.textBaseline = 'middle';
    // 문제: 분필 글씨. 새 문제는 아래에서 올라옴
    if (S.state === 'ready') { c.restore(); return; } // 시작 화면에서는 안내 글과 겹치지 않게 글자를 숨김
    var e = Math.min(1, qT / 0.16), txt = (q || '7 + 5') + ' ='; c.globalAlpha = e; c.fillStyle = '#fbf8ea'; c.font = '800 ' + (land ? 66 : 70) + 'px ' + FT; c.fillText(txt, qx, qy + (1 - e) * 26); c.globalAlpha = 1;
    c.strokeStyle = 'rgba(251,248,234,.7)'; c.lineWidth = 3; if (c.setLineDash) c.setLineDash([9, 7]); A.rr(c, qx - 84, ay - 38, 168, 76, 14); c.stroke(); if (c.setLineDash) c.setLineDash([]);
    if (input) { c.fillStyle = '#ffe07a'; c.font = '800 58px ' + FT; c.fillText(input.replace('-', '−'), qx, ay + 2); } else if (S.state === 'playing' && Math.sin(S.time * 7) > 0) { c.fillStyle = '#ffe07a'; c.fillRect(qx - 2, ay - 24, 4, 48); }
    // 채점: 맞으면 동그라미, 틀리면 가위표
    if (mark) { var m = Math.min(1, mark.t / 0.16), f = mark.t > 0.4 ? 1 - (mark.t - 0.4) / 0.2 : 1; c.globalAlpha = f; c.lineCap = 'round'; c.strokeStyle = mark.ok ? '#ff9a78' : '#ff6a55';
      if (!mark.q) { c.lineWidth = 9; c.beginPath(); c.moveTo(qx - 46, ay - 34); c.lineTo(qx - 46 + 92 * m, ay - 34 + 68 * m); if (mark.t > 0.09) { c.moveTo(qx + 46, ay - 34); c.lineTo(qx + 46 - 92 * m, ay - 34 + 68 * m); } c.stroke(); c.fillStyle = '#ffc9bb'; c.font = '800 44px ' + FT; c.fillText(mark.a.replace('-', '−'), qx, ay + 2); }
      else { var old = mark.q + ' = ' + mark.a.replace('-', '−'), ox = b[0] + 88, oy = b[1] + b[3] * 0.7; c.fillStyle = mark.ok ? '#ffe07a' : '#ffc9bb'; c.font = '700 20px ' + FT; c.save(); c.translate(ox - 20, oy); c.fillText(old, 0, 0); if (mark.ok) { c.lineWidth = 5; c.beginPath(); c.ellipse(0, 0, c.measureText(old).width / 2 + 12, 22, -0.05, -1.4, -1.4 + 6.4 * m); c.stroke(); } c.restore(); }
      c.lineCap = 'butt'; c.globalAlpha = 1; }
    // 남은 시간 막대
    if (time != null && S.state !== 'ready') { var ty = b[1] + b[3] - 10, tw = b[2] - 40; { c.fillStyle = 'rgba(0,0,0,.28)'; A.rr(c, qx - tw / 2, ty - 5, tw, 9, 4.5); c.fill(); c.fillStyle = time < 10 ? '#ff7a5c' : '#ffe07a'; A.rr(c, qx - tw / 2, ty - 5, Math.max(9, tw * A.clamp(time / 60, 0, 1)), 9, 4.5); c.fill(); } if (land) { c.textAlign = 'right'; c.font = '800 24px ' + FT; c.fillStyle = time < 10 ? '#ffb09a' : '#fbf8ea'; c.fillText(Math.ceil(time) + '초', b[0] + b[2] - 16, b[1] + 24); c.textAlign = 'center'; } }
    c.restore(); c.textAlign = 'center'; c.textBaseline = 'middle';
    // 역까지 남은 문제
    if (S.state !== 'ready') { var t = trackR(), left = 10 - (solved || 0) % 10, st = '역까지 ' + left + '문제' + ((solved || 0) < 50 ? ' · 도착 +3초' : '') + (combo > 1 ? ' · ' + combo + '연속' : ''); c.font = '700 14px ' + FT; var w = c.measureText(st).width + 24, sx = land ? t[0] + t[2] / 2 : W / 2, sy = land ? t[1] + t[3] + 26 : t[1] + t[3] + 1; c.fillStyle = 'rgba(60,36,14,.85)'; A.rr(c, sx - w / 2, sy - 12, w, 24, 12); c.fill(); c.fillStyle = combo > 1 ? '#ffe08a' : '#fff6e2'; c.fillText(st, sx, sy + 1); }
    KEYS.forEach(function (k, i) { var r = keyRect(i), p = at3(r[0] + r[2] / 2, r[1] + r[3] / 2, 14); c.fillStyle = '#3f2a18'; c.font = '800 ' + (k === 'del' ? 24 : land ? 50 : 46) + 'px ' + FT; c.fillText(k === 'del' ? '지우기' : k === '-' ? '−' : k, p.x, p.y + 2); });
    var sr = skipRect(); if (S.state !== 'ready') { c.fillStyle = 'rgba(50,28,10,.4)'; A.rr(c, sr[0], sr[1] + 4, sr[2], sr[3], 16); c.fill(); c.fillStyle = '#7a4a2a'; A.rr(c, sr[0], sr[1], sr[2], sr[3], 16); c.fill(); c.strokeStyle = 'rgba(255,230,196,.5)'; c.lineWidth = 2; c.stroke(); c.fillStyle = '#fff1dc'; c.font = '700 19px ' + FT; c.fillText('건너뛰기 (-3초)', sr[0] + sr[2] / 2, sr[1] + sr[3] / 2 + 1); }
  }
  var last = '';
  function hud() { var k = score + '|' + Math.ceil(time) + '|' + combo; if (k === last) return; last = k; document.getElementById('hA').textContent = A.fmt(score); var t = document.getElementById('hB'); t.textContent = Math.ceil(time); t.style.color = time < 10 ? '#ff4d6d' : ''; document.getElementById('hC').textContent = combo; }
  document.getElementById('stage').addEventListener('pointerdown', function (e) {
    if (S.state !== 'playing') return; var p = S.toLocal(e);
    var sr = skipRect(); if (p.x > sr[0] && p.x < sr[0] + sr[2] && p.y > sr[1] && p.y < sr[1] + sr[3]) { type('skip'); return; }
    KEYS.forEach(function (k, i) { var r = keyRect(i); if (p.x > r[0] && p.x < r[0] + r[2] && p.y > r[1] && p.y < r[1] + r[3]) type(k); });
  });
  // 모드 버튼: 0 = 기본, 1 = 오늘의 도전
  var dbtns = document.querySelectorAll('[data-diff]');
  function pd() { dbtns.forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-diff') === diff); }); }
  dbtns.forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); diff = +b.getAttribute('data-diff'); A.set('neowa_math_diff', diff); A.sfx('click'); pd(); }); }); pd();
  var S = new A.Shell({ id: 'math', W: W, H: H, land: [900, 600], bloom: 0, onResize: function (sh) { land = !!sh.land; W = sh.W; H = sh.H; }, reset: reset, update: update, idle: function (dt) { fx.update(dt); }, render: render,
    keydown: function (e) { var k = e.key; if (/^[0-9]$/.test(k)) type(k); if (k === '-') type('-'); if (k === 'Backspace') { e.preventDefault(); type('del'); } if (k === 'Tab') { e.preventDefault(); type('skip'); } } });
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
