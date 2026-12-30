(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960, MAXT = 10, land = false;
  var fx = new A.FX();
  // 3D 그림 (assets/arcade/3d/baseball.js). 켜지지 않으면 아래 2D 그림으로 그대로 할 수 있음
  var G3 = { draw: function () { return false; } }, ev = [];
  (function () { var s = document.createElement('script'); s.src = '../assets/arcade/3d/tablekit.js?v=6'; s.onload = function () { A.popText(fx); A.table3D('baseball', view, function (h) { G3 = h; }, 1); }; document.head.appendChild(s); })();
  function on3() { return !!G3.on; }
  var diff = +A.get('neowa_baseball_diff', '0') || 0, LEN, secret, input, tries, log, score, streak, solved, endT, shake = 0;
  var memo = {}, memoOn = false, pitchT = 0, pitch = null, res = null, resT = 0, endMode = '', rank = '', bestTries = 0, newBest = false;
  var S;
  function newSecret() {
    LEN = diff === 1 ? 4 : 3;
    var d = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    for (var i = d.length - 1; i > 0; i--) { var j = ri(0, i), t = d[i]; d[i] = d[j]; d[j] = t; }
    secret = d.slice(0, LEN); input = []; tries = 0; log = []; endT = 0; memo = {}; res = null; resT = 0; endMode = '';
    bestTries = A.getInt(bestKey()); ev.push({ k: 'new' });
  }
  // 오늘의 도전: 로컬 날짜(YYYYMMDD)로 시드를 고정해 오늘은 누구나 같은 문제. rnd()는 평소엔 Math.random
  function today() { var d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
  var rnd = Math.random;
  function seedRnd(on) { if (!on) { rnd = Math.random; return; } var a = (Math.imul(today(), 0x9E3779B1) ^ 0x5bd1e995) >>> 0;
    rnd = function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; } // mulberry32
  function ri(a, b) { return Math.floor(a + rnd() * (b - a + 1)); }
  function dailyBest(sc) { var k = 'neowa_baseball_daily_' + today(), b = A.getInt(k); if (sc > b) { A.set(k, sc); b = sc; } return b; } // 오늘 최고 점수
  function bestKey() { return 'neowa_baseball_best_' + (diff === 2 ? 'daily' : LEN); }
  function rankOf(t) { return t <= 2 ? 'S+' : t <= 3 ? 'S' : t <= 4 ? 'A' : t <= 6 ? 'B' : 'C'; }
  function rankColor(r) { return r === 'S+' || r === 'S' ? '#ffd166' : r === 'A' ? '#9be7ff' : r === 'B' ? '#a8e6a3' : '#aab0d4'; }
  var totalT = 0;
  function reset() { score = 0; streak = 0; solved = 0; totalT = 0; seedRnd(diff === 2); newSecret(); fx.clear(); hud(); }
  function press(n) {
    if (S.state !== 'playing' || endT > 0) return;
    if (memoOn) { memo[n] = ((memo[n] || 0) + 1) % 3; A.sfx(memo[n] === 2 ? 'slide' : memo[n] === 1 ? 'select' : 'tick'); hud(); return; }
    if (input.length >= LEN || input.indexOf(n) >= 0) { A.sfx('wall'); return; }
    input.push(n); A.sfx('tap', 1 + n * 0.04); hud();
  }
  function back() { if (input.length) { input.pop(); A.sfx('slide', 0.8); hud(); } }
  function submit() {
    if (S.state !== 'playing' || endT > 0) return;
    if (input.length !== LEN) { shake = 0.3; A.sfx('wall'); return; }
    var s = 0, b = 0; input.forEach(function (v, i) { if (secret[i] === v) s++; else if (secret.indexOf(v) >= 0) b++; });
    tries++; log.push({ g: input.slice(), s: s, b: b }); pitch = { t: 0, s: s, b: b }; pitchT = 0; res = { s: s, b: b }; resT = 0; input = []; ev.push({ k: 'pitch', s: s, b: b, win: s === LEN, lose: s !== LEN && tries >= MAXT });
    if (s === LEN) {
      var rk = rankOf(tries), bonus = rk === 'S+' ? 300 : rk === 'S' ? 200 : rk === 'A' ? 120 : rk === 'B' ? 60 : 20;
      var pts = (MAXT - tries + 1) * 50 * (LEN === 4 ? 2 : 1) + bonus;
      score += pts; streak++; solved++; totalT += tries; endT = 1.7; endMode = 'win'; rank = rk;
      newBest = !bestTries || tries < bestTries;
      if (newBest) { A.set(bestKey(), tries); bestTries = tries; }
      A.sfx('win'); if (newBest) A.sfx('record', 1.1);
      endT = 2.3; var F0 = geo().field; fx.text(F0.x + F0.w / 2, F0.y + F0.h * 0.5, '정답! ' + rk + ' 랭크 +' + pts, '#ffe08a', 30);
      if (!on3()) for (var k = 0; k < 5; k++) fx.burst(A.rand(F0.x + 40, F0.x + F0.w - 40), A.rand(F0.y + 20, F0.y + F0.h - 20), k % 2 ? '#e7b04a' : '#ffffff', 18, 320, 0.7, 4);
    } else if (tries >= MAXT) {
      endT = 2.4; endMode = 'lose'; rank = ''; A.sfx('hurt'); A.sfx('over', 0.9); if (!on3()) fx.shake(8, 0.3);
    } else {
      A.sfx(s ? 'hit' : b ? 'match' : 'wrong', 1 + s * 0.1);
      
    }
    hud();
  }
  function update(dt) {
    fx.update(dt); if (!on3()) ev.length = 0; if (shake > 0) shake -= dt;
    if (resT < 1) resT = Math.min(1, resT + dt * 2.4);
    if (pitch) { pitchT += dt; if (pitchT > 0.5) pitch = null; }
    if (endT > 0) {
      endT -= dt;
      if (endT <= 0) {
        if (endMode === 'win') { newSecret(); S.banner(solved + 1 + '번째 문제', '연속 ' + streak); hud(); }
        else S.gameOver(score, [['맞힌 문제', String(solved)], ['정답', secret.join(' ')], ['최단 기록', bestTries ? bestTries + '번 (' + rankOf(bestTries) + ')' : '-'], ['연속 정답', String(streak)]]);
      }
    }
  }
  // OUT(0S 0B)이 나온 숫자는 정답에 없으므로 숫자판에서 흐리게 표시 (누를 수는 있음)
  function outDigits() { var o = {}; (log || []).forEach(function (r) { if (!r.s && !r.b) r.g.forEach(function (d) { o[d] = 1; }); }); return o; }
  function candCount() { var o = outDigits(), n = 0; for (var i = 0; i < 10; i++) if (!o[i] && memo[i] !== 2) n++; return n; }

  /* ---------- 배치 ---------- */
  function geo() {
    if (land) return { field: { x: 16, y: 14, w: 436, h: 206 }, hist: { x: 16, y: 230, w: 436, rowH: 32 }, slots: { y: 408, w: 70, h: 70, gap: 14, cx: 234 }, board: { x: 16, y: 496, w: 436, h: 44 }, tip: { x: 234, y: 566 }, pad: { x: 480, y: 14, cw: 128, ch: 134, gap: 8 } };
    return { field: { x: 14, y: 92, w: W - 28, h: 228 }, hist: { x: 18, y: 330, w: W - 36, rowH: 32 }, slots: { y: 508, w: 72, h: 72, gap: 16, cx: W / 2 }, board: { x: 14, y: 592, w: W - 28, h: 42 }, tip: null, pad: { x: 37, y: 644, cw: 150, ch: 69, gap: 8 } };
  }
  function keys() {
    var g = geo(), p = g.pad, ks = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'], r = [];
    ks.forEach(function (k, i) {
      var cx = i % 3, cy = Math.floor(i / 3);
      r.push({ k: k, x: p.x + cx * (p.cw + p.gap), y: p.y + cy * (p.ch + p.gap), w: p.cw, h: p.ch });
    });
    return r;
  }

  // 후보 칩: 0~9 한 줄. 누르면 ✓ / ✗
  function boardCells(g) { var b = g.board, gap = 5, cw = (b.w - gap * 9) / 10, r = []; for (var n = 0; n < 10; n++) r.push({ n: n, x: b.x + n * (cw + gap), y: b.y, w: cw, h: b.h }); return r; }
  function slotXY(g, i) { var s = g.slots, tw = LEN * s.w + (LEN - 1) * s.gap; return [s.cx - tw / 2 + i * (s.w + s.gap) + s.w / 2, s.y + s.h / 2]; }

  /* ---------- 그리기 ---------- */
  // 3D 장면에 넘기는 상태
  var V = {};
  function view() { if (!secret) newSecret(); var g = geo(), i, l = []; V.key = land + '|' + LEN; V.land = land; V.g = g; V.keys = keys(); for (i = 0; i < LEN; i++) l.push(slotXY(g, i)); V.slots = l; V.input = input; V.reveal = endMode; V.LEN = LEN; V.ev = ev; V.shake = shake; return V; }
  function at3(x, y, z) { return on3() ? G3.mod.at(x, y, z) : { x: x, y: y }; }
  function render(c) {
    if (!secret) newSecret();
    if (G3.draw(c, fx)) { ui(c); if (fx.pop) fx.pop(c, S); return; }
    var o = fx.offset(), g = geo(), f = g.field, i, cx = f.x + f.w / 2;
    c.save(); c.translate(o[0], o[1]);
    for (i = 0; i < 24; i++) { c.fillStyle = i % 2 ? '#6fae55' : '#79b85d'; c.fillRect(-10, i * 44 - 10, W + 20, 44); }
    var hx = cx, hy = f.y + f.h - 26, mx = cx, my = f.y + f.h * 0.42, r = f.h * 0.36;
    c.fillStyle = '#c99763'; c.beginPath(); c.moveTo(hx, hy + 14); c.lineTo(hx + r * 1.7, my); c.lineTo(hx, f.y + 8); c.lineTo(hx - r * 1.7, my); c.closePath(); c.fill(); c.fillStyle = '#74b35a'; c.beginPath(); c.moveTo(hx, hy - 22); c.lineTo(hx + r * 1.3, my); c.lineTo(hx, f.y + 30); c.lineTo(hx - r * 1.3, my); c.closePath(); c.fill(); c.fillStyle = '#c99763'; c.beginPath(); c.arc(mx, my, 22, 0, 7); c.fill();
    [[hx, hy], [hx + r * 1.5, my], [hx, f.y + 20], [hx - r * 1.5, my]].forEach(function (q) { c.save(); c.translate(q[0], q[1]); c.rotate(Math.PI / 4); c.fillStyle = '#fff'; c.fillRect(-8, -8, 16, 16); c.restore(); });
    if (pitch) { var t = Math.min(1, pitchT / 0.42); c.fillStyle = '#fff'; c.beginPath(); c.arc(A.lerp(mx, hx, t), A.lerp(my, hy, t) - Math.sin(t * Math.PI) * 24, 9, 0, 7); c.fill(); c.strokeStyle = '#c8382a'; c.lineWidth = 1.5; c.stroke(); }
    c.fillStyle = '#6d4526'; A.rr(c, g.hist.x - 8, g.hist.y - 6, g.hist.w + 16, 5 * (g.hist.rowH + 3) + 9, 12); c.fill(); c.fillStyle = '#23483a'; A.rr(c, g.hist.x - 2, g.hist.y, g.hist.w + 4, 5 * (g.hist.rowH + 3) - 3, 6); c.fill();
    for (i = 0; i < LEN; i++) { var q = slotXY(g, i); c.fillStyle = 'rgba(20,40,14,.35)'; c.beginPath(); c.arc(q[0] + 2, q[1] + 5, g.slots.w / 2, 0, 7); c.fill(); c.fillStyle = input[i] != null || endMode ? '#fdfaf2' : 'rgba(253,250,242,.35)'; c.beginPath(); c.arc(q[0], q[1], g.slots.w / 2, 0, 7); c.fill(); c.strokeStyle = '#c8382a'; c.lineWidth = 2; [-1, 1].forEach(function (s) { c.beginPath(); c.arc(q[0] + s * g.slots.w * 0.68, q[1], g.slots.w * 0.42, s > 0 ? 2.2 : -0.94, s > 0 ? 4.08 : 0.94); c.stroke(); }); }
    keys().forEach(function (b) { c.fillStyle = 'rgba(20,40,14,.4)'; A.rr(c, b.x, b.y + 5, b.w, b.h, 16); c.fill(); c.fillStyle = b.k === 'ok' ? '#c8442f' : b.k === 'del' ? '#8a6a4a' : '#f6e8cb'; A.rr(c, b.x, b.y, b.w, b.h, 16); c.fill(); });
    fx.draw(c); c.restore(); fx.drawFlash(c, W, H); ui(c); if (fx.pop) fx.pop(c, S);
  }
  // 표시와 글자: 2D와 3D 위에 똑같이 그림
  function ui(c) {
    var g = geo(), out = outDigits(), i, FT = '"Pretendard Variable",system-ui', f = g.field, h = g.hist;
    if (!land && A.topShade && S.state !== 'ready') A.topShade(c, W, '16,40,14');
    c.textAlign = 'center'; c.textBaseline = 'middle';
    // 던진 결과: S, B 등과 글자
    if (res && S.state !== 'ready') { var wait = Math.min(1, Math.max(0, (resT - 0.75) * 4)), txt = res.s === LEN ? '삼진 아웃!' : res.s || res.b ? (res.s ? res.s + ' 스트라이크' : '') + (res.s && res.b ? ' ' : '') + (res.b ? res.b + ' 볼' : '') : '아웃 · 하나도 없음'; if (endMode === 'lose') txt = '홈런을 맞았어요 · 정답 ' + secret.join(' ');
      if (wait > 0 && endMode !== 'win') { c.globalAlpha = wait; c.font = '800 24px ' + FT; var tw = c.measureText(txt).width + 40, ty = f.y + 26; c.fillStyle = 'rgba(16,40,30,.9)'; A.rr(c, f.x + f.w / 2 - tw / 2, ty - 21, tw, 42, 21); c.fill(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; c.stroke(); c.fillStyle = res.s ? '#ffe08a' : res.b ? '#a9e0ff' : '#ffd0c4'; c.fillText(txt, f.x + f.w / 2, ty + 1); c.globalAlpha = 1; } }
    // 전광판 기록: 10번을 모두 보여 줌 (왼쪽 1~5, 오른쪽 6~10)
    var cw = h.w / 2;
    for (i = 0; i < MAXT; i++) { var x = h.x + (i > 4 ? cw : 0), y = h.y + (i % 5) * (h.rowH + 3) + h.rowH / 2, r = log && log[i], z = at3(x + cw / 2, y, 6), dx = z.x - x - cw / 2, dy = z.y - y; c.save(); c.translate(dx, dy);
      c.textAlign = 'center'; c.font = '700 15px ' + FT; c.fillStyle = i === tries && !endT ? '#ffe08a' : 'rgba(226,240,224,.6)'; if (i < 5 || !log || log.length || S.state === 'ready') c.fillText(i + 1, x + 16, y + 1);
      if (r) { c.fillStyle = '#fffdf2'; c.font = '800 22px ' + FT; for (var k = 0; k < r.g.length; k++) c.fillText(r.g[k], x + 44 + k * 21, y + 1); var lx = x + 44 + LEN * 21 + 6; c.textAlign = 'left'; c.font = '800 19px ' + FT;
        if (r.s || r.b) { c.fillStyle = '#ffd65a'; c.fillText(r.s + 'S', lx, y + 1); c.fillStyle = '#8fd3ff'; c.fillText(r.b + 'B', lx + 36, y + 1); } else { c.fillStyle = '#ff9d8a'; c.fillText('아웃', lx + 8, y + 1); } }
      else if (i < 5 || !log || log.length || S.state === 'ready') { c.fillStyle = 'rgba(226,240,224,.14)'; for (k = 0; k < LEN; k++) { A.rr(c, x + 36 + k * 21, y - 11, 16, 22, 4); c.fill(); } }
      c.restore(); }
    if (log && !log.length && S.state !== 'ready') { c.textAlign = 'center'; c.font = '700 15px ' + FT; var ls = ['S 스트라이크: 숫자와 자리가 맞음', 'B 볼: 숫자만 맞음', '아웃: 하나도 없음']; ls.forEach(function (t, n) { c.fillStyle = ['#ffd65a', '#8fd3ff', '#ff9d8a'][n]; c.fillText(t, h.x + cw * 1.5 - 4, h.y + 48 + n * 32); }); }
    // 공 위의 숫자
    var show = endMode === 'win' || endMode === 'lose'; for (i = 0; i < LEN; i++) { var q = slotXY(g, i), v = show ? secret[i] : input[i], p = at3(q[0], q[1], v != null ? g.slots.w * 0.46 : 2); if (v != null) { c.textAlign = 'center'; c.fillStyle = show ? '#b03a22' : '#23344a'; c.font = '800 ' + Math.round(g.slots.w * 0.56) + 'px ' + FT; c.fillText(v, p.x, p.y + 2); } else if (S.state !== 'ready') { c.strokeStyle = i === input.length ? '#ffe08a' : 'rgba(255,255,255,.5)'; c.lineWidth = i === input.length ? 4 : 2; c.beginPath(); c.arc(p.x, p.y, g.slots.w * 0.42, 0, 7); c.stroke(); } }
    // 후보 칩
    boardCells(g).forEach(function (b) { var n = b.n, gone = out[n], mk = memo[n] || 0, used = input.indexOf(n) >= 0, no = gone || mk === 2; c.fillStyle = no ? 'rgba(60,44,30,.88)' : mk === 1 ? 'rgba(38,110,60,.96)' : 'rgba(28,54,42,.92)'; A.rr(c, b.x, b.y, b.w, b.h, 10); c.fill(); c.strokeStyle = used ? '#ffe08a' : 'rgba(255,255,255,.35)'; c.lineWidth = used ? 3 : 1.5; c.stroke();
      c.textAlign = 'center'; c.font = '800 20px ' + FT; c.fillStyle = no ? 'rgba(255,255,255,.42)' : '#fff'; c.fillText(n, b.x + b.w / 2 - (mk || gone ? 8 : 0), b.y + b.h / 2 + 1); if (mk || gone) { c.font = '800 15px ' + FT; c.fillStyle = no ? '#ff9d8a' : '#b8f0b8'; c.fillText(no ? '✕' : '✓', b.x + b.w / 2 + 11, b.y + b.h / 2 + 1); } });
    if (g.tip) { c.font = '600 15px ' + FT; c.fillStyle = 'rgba(16,40,20,.85)'; A.rr(c, g.tip.x - 218, g.tip.y - 16, 436, 32, 16); c.fill(); c.fillStyle = '#eaf6df'; c.fillText(memoOn ? '메모 켜짐: 숫자를 눌러 ✓ / ✕ (Tab)' : '숫자 줄을 누르면 ✓ / ✕ 표시 · 남은 후보 ' + candCount() + '개' + (bestTries ? ' · 최단 ' + bestTries + '번' : ''), g.tip.x, g.tip.y + 1); }
    // 숫자판 글자
    keys().forEach(function (b) { var k = b.k, num = k !== 'ok' && k !== 'del', used = num && input.indexOf(+k) >= 0, gone = num && (out[+k] || memo[+k] === 2), p = at3(b.x + b.w / 2, b.y + b.h / 2, 12); c.textAlign = 'center'; c.globalAlpha = gone && !used ? 0.4 : used ? 0.55 : 1; c.fillStyle = k === 'ok' ? '#fff' : k === 'del' ? '#fff3df' : '#33251a'; c.font = '800 ' + (num ? (land ? 48 : 38) : 23) + 'px ' + FT; c.fillText(k === 'ok' ? '던지기' : k === 'del' ? '지우기' : k, p.x, p.y + 2); c.globalAlpha = 1; if (out[+k] && num) { c.strokeStyle = 'rgba(200,56,42,.75)'; c.lineWidth = 4; c.beginPath(); c.moveTo(p.x - 20, p.y + 18); c.lineTo(p.x + 20, p.y - 16); c.stroke(); } });
  }

  /* ---------- 점수판 ---------- */
  function hud() {
    var a = document.getElementById('hA'), b = document.getElementById('hB'), cc = document.getElementById('hC'), mm = document.getElementById('hMult');
    if (a) a.textContent = A.fmt(score);
    if (b) b.textContent = tries + '/' + MAXT;
    if (cc) cc.textContent = solved;
    if (mm) mm.textContent = diff === 2 ? '오늘의 도전' : (memoOn ? '메모 켜짐' : LEN + '자리');
  }

  /* ---------- 조작 ---------- */
  document.getElementById('stage').addEventListener('pointerdown', function (e) {
    if (S.state !== 'playing') return;
    var p = S.toLocal(e), gg = geo();
    var cell = boardCells(gg).filter(function (b) { return p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h; })[0];
    if (cell) { memo[cell.n] = ((memo[cell.n] || 0) + 1) % 3; A.sfx(memo[cell.n] === 2 ? 'slide' : memo[cell.n] === 1 ? 'select' : 'tick'); hud(); return; }
    var hit = keys().filter(function (b) { return p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h; })[0];
    if (!hit) return;
    if (hit.k === 'del') back(); else if (hit.k === 'ok') submit(); else press(+hit.k);
    hud();
  });
  var dbtns = document.querySelectorAll('[data-diff]');
  function pd() { dbtns.forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-diff') === diff); }); }
  dbtns.forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); diff = +b.getAttribute('data-diff'); A.set('neowa_baseball_diff', diff); A.sfx('click'); pd(); secret = null; }); }); pd();

  S = new A.Shell({ id: 'baseball', W: W, H: H, land: [900, 600], bloom: 0, onResize: function (sh) { land = !!sh.land; W = sh.W; H = sh.H; }, reset: reset, update: update, idle: function (dt) { fx.update(dt); }, render: render,
    keydown: function (e) {
      var k = e.key;
      if (/^[0-9]$/.test(k)) { press(+k); return; }
      if (k === 'Backspace' || k === 'Delete') { e.preventDefault(); back(); return; }
      if (k === 'Enter' || k === ' ') { e.preventDefault(); submit(); return; }
      if (k === 'Tab' || k === 'x' || k === 'X') { e.preventDefault(); memoOn = !memoOn; A.sfx('click'); hud(); }
    } });
  // 가로 화면: 게임판 위 점수판을 숨기고 같은 내용을 오른쪽 패널 점수판에 보여 줌
  function landStats(sh, extra) {
    var hudEl = document.querySelector('.g-hud'); if (!hudEl || !sh.panelSlot) return;
    hudEl.setAttribute('data-land-hide', '');
    var ids = ['hA', 'hB', 'hC'];
    sh.panelSlot.innerHTML = '<div class="g-card gp-stats">' + ids.map(function (id) { return '<div><span id="p' + id + 'L"></span><b id="p' + id + '"></b>' + (id === 'hA' ? '<em id="phM" style="font-style:normal;font-size:12px;font-weight:700;color:var(--accent)"></em>' : '') + '</div>'; }).join('') + '</div>' + (extra || '');
    function sync() { var m = document.getElementById('hMult'); var pm = document.getElementById('phM'); if (pm) pm.textContent = m ? m.textContent : '';
      ids.forEach(function (id) { var v = document.getElementById(id), lb = v && v.parentNode.querySelector('.h-lb');
        var pv = document.getElementById('p' + id), pl = document.getElementById('p' + id + 'L');
        if (pv) pv.textContent = v ? v.textContent : ''; if (pl) pl.textContent = lb ? lb.textContent : ''; }); }
    new MutationObserver(sync).observe(hudEl, { subtree: true, childList: true, characterData: true }); sync();
  }
  landStats(S);
  // 점검 스크립트용 읽기 전용 상태
  A.baseballState = function () { return { secret: secret, input: input, tries: tries, log: log, score: score, solved: solved, memo: memo, memoOn: memoOn, state: S.state, land: land, best: bestTries }; };
})();
