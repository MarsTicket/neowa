(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960, ROUNDS = 5;
  var land = false;
  function geo(sh) { land = !!sh.land; W = sh.W; H = sh.H; MID = H / 2; }
  var fx = new A.FX();
  // 3D 그림 (assets/arcade/3d/reaction.js). 켜지지 않으면 아래 2D 그림으로 그대로 할 수 있음
  var G3 = { draw: function () { return false; } }, ev = [];
  (function () { var s = document.createElement('script'); s.src = '../assets/arcade/3d/tablekit.js?v=6'; s.onload = function () { A.popText(fx); A.table3D('reaction', view, function (h) { G3 = h; }, 1); }; document.head.appendChild(s); })();
  function on3() { return !!G3.on; }
  var C1 = '#2f74c9', C2 = '#e07a2c'; // P1 파랑(아래, 가로에서는 왼쪽) / P2 주황(위, 오른쪽)
  var S = null;

  // 한 화면 2인 대결: 아래 = P1, 위 = P2. 화면을 사이에 두고 마주 앉으면 위쪽 사람이 읽기 좋게 P2 글자를 뒤집어 그립니다.
  var duo = A.duo('reaction', { solo: ['SCORE', 'ROUND', 'AVG'], duo: ['P1 : P2', 'ROUND', 'AVG P1/P2'] }, function () { if (S) { reset(); } });

  var phase, waitT, goAt, times, round, msg, endT, fakeT = 0, fakeDone = false, lastU = 0, fakeAt = 0, showT = 0;
  // 2인용 상태
  var dT, dFoul, dWin, dTimes, dLock, dFirst, dRes, goT;

  // 위쪽(P2) 글자 뒤집기: 손으로 만지는 휴대폰·태블릿을 마주 보고 앉는 경우가 많아 기본은 뒤집힘.
  // 신호선 가운데 단추로 언제든 바꿀 수 있고, 바꾼 선택은 기억합니다.
  var storedFlip = A.get('neowa_reaction_2p_flip', ''), flipTop = storedFlip === '1';
  function defaultFlip() { var b = document.body.classList; return b.contains('touch') && !b.contains('land'); }

  function reset() {
    times = []; round = 1; endT = 0; lastU = 0;
    dT = [null, null]; dFoul = -1; dWin = [0, 0]; dTimes = [[], []]; dLock = 0; dFirst = 0; dRes = null; goT = 0;
    if (storedFlip === '') flipTop = defaultFlip();
    fx.clear(); ev.length = 0; ev.push({ k: 'new' }); ready(); hud(); syncUi();
  }
  function ready() {
    phase = 'wait'; waitT = A.rand(1.4, 3.6); msg = '초록불이 켜지면 탭!'; fakeT = 0; ev.push({ k: 'ready' });
    dT = [null, null]; dFoul = -1; dLock = 0; dFirst = 0; dRes = null; goT = 0; showT = 0;
    // 2회차부터 가끔 파란 속임수 (둘 다 같은 화면을 보므로 누구든 누르면 그 사람 반칙)
    fakeDone = !(round >= 2 && Math.random() < (duo() ? 0.3 : 0.4));
    if (!fakeDone) fakeAt = A.rand(0.5, Math.max(0.6, waitT - 0.8));
  }

  /* ---------- 1인용 ---------- */
  function tap() {
    if (S.state !== 'playing' || endT > 0) return;
    if (phase === 'wait') { times.push(500); ev.push({ k: 'foul', p: 0 }); msg = fakeT > 0 ? '속임수에 걸렸어요! +500ms' : '너무 빨라요! +500ms'; fakeT = 0; A.sfx('wrong'); if (!on3()) fx.shake(6, 0.2); phase = 'show'; showT = 1.2; }
    else if (phase === 'go') { if (!goAt) goAt = performance.now(); var ms = Math.max(1, Math.round(performance.now() - goAt)); times.push(ms); msg = ms + ' ms'; A.sfx(ms < 250 ? 'gold' : 'coin'); ev.push({ k: 'hit', p: 0, ms: ms }); phase = 'show'; showT = 1.1; A.vibrate(15); }
    hud();
  }
  function avg() { return times.length ? Math.round(times.reduce(function (a, b) { return a + b; }, 0) / times.length) : 0; }
  function finishSolo() {
    var a = avg(), sc = Math.max(0, Math.round((600 - a) * 3));
    var best = A.getInt('neowa_reaction_ms'); if (!best || a < best) A.set('neowa_reaction_ms', a);
    S.gameOver(sc, [['평균', a + 'ms'], ['최고', Math.min.apply(null, times) + 'ms'], ['내 최단 평균', (A.getInt('neowa_reaction_ms') || a) + 'ms']], { kick: '5번 출발 평균', title: a < 220 ? '번개 출발!' : a < 280 ? '아주 빨라요!' : a < 350 ? '좋은 출발!' : '조금만 더 빨리!', win: true });
  }

  /* ---------- 2인용 ---------- */
  function avgOf(list) { return list.length ? Math.round(list.reduce(function (a, b) { return a + b; }, 0) / list.length) : 0; }
  function msStr(v) { return v ? v + 'ms' : '-'; }
  function tap2(p) {
    if (S.state !== 'playing' || endT > 0) return;
    if (phase === 'wait') { // 신호 전에 누름 = 부정 출발, 이번 라운드는 상대 승
      dFoul = p; dRes = { w: 1 - p, foul: p }; dWin[1 - p]++;
      A.sfx('wrong'); ev.push({ k: 'foul', p: p }); if (!on3()) fx.shake(7, 0.25); A.vibrate(45);
      phase = 'show'; showT = 1.9; hud(); return;
    }
    if (phase !== 'go' || dT[p] != null) return;
    if (!goAt) goAt = performance.now();
    var ms = Math.max(1, Math.round(performance.now() - goAt));
    dT[p] = ms; dTimes[p].push(ms);
    A.sfx(ms < 250 ? 'gold' : 'coin'); A.vibrate(12);
    ev.push({ k: 'hit', p: p, ms: ms });
    if (!dFirst) { dFirst = p + 1; dLock = 1.05; } // 먼저 누른 사람이 나오면 상대에게 1초 기회를 더 줌(두 사람 기록을 같이 보여 주려고)
    if (dT[0] != null && dT[1] != null) resolveRound();
    hud();
  }
  function resolveRound() {
    if (phase !== 'go') return;
    var a = dT[0], b = dT[1], w = -1;
    if (a != null && b != null) w = a < b ? 0 : b < a ? 1 : -1;
    else if (a != null) w = 0; else if (b != null) w = 1;
    dRes = { w: w, a: a, b: b, foul: -1 };
    if (w >= 0) dWin[w]++;
    phase = 'show'; showT = (a != null && b != null) ? 2.0 : 1.7;
    if (w >= 0) { A.sfx('coin'); ev.push({ k: 'win', p: w }); } else A.sfx('wrong');
    hud();
  }
  function nextRound() {
    if (round >= ROUNDS) { endT = 0.55; }
    else { round++; ready(); }
    hud();
  }
  function finishDuo() {
    var a0 = avgOf(dTimes[0]), a1 = avgOf(dTimes[1]);
    var title = dWin[0] > dWin[1] ? 'P1 승리!' : dWin[1] > dWin[0] ? 'P2 승리!' : '무승부!';
    S.gameOver(0, [['P1 승', String(dWin[0])], ['P2 승', String(dWin[1])], ['평균', 'P1 ' + msStr(a0) + ' · P2 ' + msStr(a1)]],
      { title: title, kick: '2인 대결 · ' + ROUNDS + '라운드', win: true, noRecord: true });
  }

  /* ---------- 진행 ---------- */
  function update(dt) {
    fx.update(dt); if (!on3()) ev.length = 0;
    var now = performance.now(), gap = lastU ? now - lastU : 0; lastU = now;
    if (endT > 0) { endT -= dt; if (endT <= 0) { if (duo()) finishDuo(); else finishSolo(); } return; }
    if (duo()) { updateDuo(dt, gap); return; }
    // 일시정지·화면 전환으로 멈췄다 돌아오면 측정이 틀리므로 이번 회차를 다시 기다림
    if (phase === 'go' && gap > 400) { ready(); msg = '잠깐 멈춰서 다시 측정해요'; return; }
    if (phase === 'wait') { waitT -= dt; if (fakeT > 0) fakeT -= dt;
      if (!fakeDone && waitT <= fakeAt) { fakeDone = true; fakeT = 0.45; A.sfx('tick', 1.3); }
      if (waitT <= 0) { phase = 'go'; goAt = 0; fakeT = 0; A.sfx('go'); } }
    if (phase === 'show') { showT -= dt; if (showT <= 0) { if (round >= ROUNDS) { endT = 0.6; } else { round++; ready(); } hud(); } }
  }
  function updateDuo(dt, gap) {
    if (phase === 'go' && gap > 400) { ready(); msg = '잠깐 멈춰서 다시 측정해요'; return; }
    if (phase === 'wait') {
      waitT -= dt; if (fakeT > 0) fakeT -= dt;
      if (!fakeDone && waitT <= fakeAt) { fakeDone = true; fakeT = 0.45; A.sfx('tick', 1.3); }
      if (waitT <= 0) { phase = 'go'; goAt = 0; goT = 0; fakeT = 0; A.sfx('go'); }
    } else if (phase === 'go') {
      goT += dt;
      if (dLock > 0) { dLock -= dt; if (dLock <= 0) resolveRound(); }   // 먼저 누른 뒤 상대 기회 끝
      else if (goT > 4) resolveRound();                                 // 둘 다 안 눌렀을 때(무승부)
    } else if (phase === 'show') {
      showT -= dt; if (showT <= 0) nextRound();
    }
    hud();
  }

  /* ---------- 그리기 ---------- */
  var MID = H / 2, FT = '"Pretendard Variable",system-ui';
  function pill() { return { x: W / 2 - 90, y: MID - 17, w: 180, h: 34 }; }
  // 각 자리의 부품 위치. 2인용 세로에서는 P2 쪽을 180도 돌려 놓음. ang = 자동차가 가는 방향
  function spot(p, u, v) { if (!duo()) return [u, v]; if (land) return [u + p * W / 2, v]; return p ? [W - u, MID - v] : [u, MID + v]; }
  function parts(p) { var r, a, b;
    if (!duo()) r = land ? { s: [450, 158], r: 100, a: [130, 476], b: [770, 476], w: 124 } : { s: [270, 256], r: 108, a: [270, 850], b: [270, 556], w: 176 };
    else r = land ? { s: [225, 196], r: 106, a: [84, 440], b: [372, 440], w: 112 } : { s: [270, 152], r: 88, a: [96, 352], b: [446, 352], w: 104 };
    r.s = spot(p, r.s[0], r.s[1]); a = r.a = spot(p, r.a[0], r.a[1]); b = r.b = spot(p, r.b[0], r.b[1]); r.ang = Math.atan2(a[1] - b[1], b[0] - a[0]); r.col = !duo() ? '#f2b52c' : p ? C2 : C1; return r; }
  function dist(ms) { return A.clamp((620 - ms) / 440, 0.1, 1); } // 빠를수록 멀리
  var V = { cars: [] };
  function view() { V.key = (land ? 'l' : 'p') + (duo() ? 2 : 1); V.land = land; V.duo = duo(); V.cars.length = 0; V.cars.push(parts(0)); if (duo()) V.cars.push(parts(1)); V.sig = sigC(); V.fake = fakeT > 0; V.phase = phase; V.marks = duo() ? null : times; V.dist = dist; V.ev = ev; return V; }
  var SIG = { wait: '#e2392b', fake: '#2b63e0', go: '#22c453', off: '#4a4540' };
  function sigC() { return phase === 'go' ? SIG.go : phase === 'wait' ? (fakeT > 0 ? SIG.fake : SIG.wait) : SIG.off; }
  function at3(x, y, z) { return on3() ? G3.mod.at(x, y, z) : { x: x, y: y }; }
  function render(c) {
    if (phase === 'go' && !goAt) goAt = performance.now(); // 초록불이 실제로 그려지는 순간부터 잼
    if (G3.draw(c, fx)) { ui(c); if (fx.pop) fx.pop(c, S); return; }
    var o = fx.offset(), n = duo() ? 2 : 1, sc = sigC(), p, i;
    c.save(); c.translate(o[0], o[1]); c.fillStyle = '#e3c493'; c.fillRect(-10, -10, W + 20, H + 20); if (sc !== SIG.off) { c.fillStyle = A.hexA(sc, phase === 'go' ? 0.8 : 0.42); c.fillRect(-10, -10, W + 20, H + 20); }
    for (p = 0; p < n; p++) { var q = parts(p), dx = Math.cos(q.ang), dy = -Math.sin(q.ang), L = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]);
      c.save(); c.translate(q.a[0], q.a[1]); c.rotate(-q.ang); c.fillStyle = '#5b5a5f'; c.fillRect(-110, -q.w / 2, L + 220, q.w); c.fillStyle = '#fff'; c.fillRect(-110, -q.w / 2, L + 220, 4); c.fillRect(-110, q.w / 2 - 4, L + 220, 4); for (i = 0; i < q.w / 12; i++) { c.fillStyle = i % 2 ? '#fff' : '#222'; c.fillRect(48, -q.w / 2 + i * 12, 10, 12); }
      var ms = duo() ? (dT ? dT[p] : null) : phase === 'show' && times ? times[times.length - 1] : null, f = phase === 'show' && ms != null || duo() && ms != null ? dist(ms) * L : 0; c.translate(f, 0); c.fillStyle = '#26262b'; [[-26, -24], [24, -24], [-26, 14], [24, 14]].forEach(function (w) { c.fillRect(w[0] - 9, w[1], 18, 10); }); c.fillStyle = q.col; A.rr(c, -44, -16, 88, 32, 13); c.fill(); c.fillStyle = '#fff'; c.fillRect(-44, -4, 88, 8); c.fillStyle = '#2b3a48'; A.rr(c, -14, -11, 24, 22, 8); c.fill(); c.restore();
      c.fillStyle = 'rgba(60,34,10,.3)'; c.beginPath(); c.arc(q.s[0], q.s[1] + 6, q.r + 16, 0, 7); c.fill(); c.fillStyle = '#33302e'; c.beginPath(); c.arc(q.s[0], q.s[1], q.r + 14, 0, 7); c.fill(); c.fillStyle = sc; c.beginPath(); c.arc(q.s[0], q.s[1], q.r, 0, 7); c.fill(); }
    fx.draw(c); c.restore(); ui(c); if (fx.pop) fx.pop(c, S);
  }
  function pillText(c, x, y, txt, size, col, bg) { c.font = '700 ' + size + 'px ' + FT; var w = c.measureText(txt).width + size * 1.5; c.fillStyle = bg || 'rgba(58,34,14,.86)'; A.rr(c, x - w / 2, y - size * 0.95, w, size * 1.9, size * 0.95); c.fill(); c.fillStyle = col || '#fff6e4'; c.fillText(txt, x, y + 1); }
  function big(c, x, y, r, txt, col) { var z = Math.min(r * 0.62, r * 1.7 / Math.max(1, txt.length) * 1.12); c.font = '800 ' + z + 'px ' + FT; c.lineJoin = 'round'; c.lineWidth = z * 0.16; c.strokeStyle = 'rgba(30,14,6,.45)'; c.strokeText(txt, x, y); c.fillStyle = col || '#fff'; c.fillText(txt, x, y); }
  // 글자와 단추: 2D와 3D 위에 똑같이 그림
  function ui(c) {
    if (!land && !duo() && A.topShade && S.state !== 'ready') A.topShade(c, W, '70,40,14');
    if (S.state === 'ready') return; // 시작 화면에서는 안내 글과 겹치지 않게 글자를 숨김
    c.textAlign = 'center'; c.textBaseline = 'middle';
    if (duo()) { drawSide(c, 1); drawSide(c, 0); if (land) { c.fillStyle = 'rgba(58,34,14,.55)'; c.fillRect(W / 2 - 3, 0, 6, H); } else { c.fillStyle = 'rgba(58,34,14,.55)'; c.fillRect(0, MID - 3, W, 6); if (phase !== 'go') drawFlip(c); } return; }
    var q = parts(0), z = at3(q.s[0], q.s[1], 52), i, t = times || [], n = t.length, by = land ? 292 : 402, sy = land ? 350 : 456, sw = land ? 100 : 94, sx = W / 2 - sw * 2.5;
    big(c, z.x, z.y, q.r, phase === 'go' ? '지금!' : phase === 'show' && n ? String(t[n - 1]) : fakeT > 0 ? '참아요!' : '기다려요', phase === 'show' && n && t[n - 1] < 250 ? '#ffe07a' : '#fff');
    if (msg && S.state !== 'ready') pillText(c, W / 2, by, phase === 'go' ? '탭하세요!' : fakeT > 0 ? '파란불은 속임수예요' : phase === 'show' && /^\d/.test(msg) ? msg + (n && t[n - 1] < 220 ? ' · 번개 같아요!' : n && t[n - 1] < 280 ? ' · 아주 빨라요!' : '') : msg, 20);
    if (S.state !== 'ready') for (i = 0; i < ROUNDS; i++) { var x = sx + i * sw + 3, now = i === n && phase !== 'show'; c.fillStyle = i < n ? 'rgba(255,246,228,.95)' : 'rgba(58,34,14,.5)'; A.rr(c, x, sy - 21, sw - 6, 42, 11); c.fill(); if (now) { c.strokeStyle = '#ffe07a'; c.lineWidth = 3; c.stroke(); } c.fillStyle = i < n ? (t[i] >= 500 ? '#b8371f' : '#3f2a18') : '#fff1dc'; c.font = '700 ' + (i < n ? 19 : 15) + 'px ' + FT; c.fillText(i < n ? t[i] + 'ms' : (i + 1) + '회', x + sw / 2 - 3, sy + 1); }
    // 길가 깃발에 회차 숫자
    t.forEach(function (ms, i) { var d = dist(ms), f = flagAt(q, d), a = at3(f[0], f[1], 40); c.font = '800 15px ' + FT; c.fillStyle = '#3f2a18'; c.fillText(i + 1, a.x + 11, a.y); });
  }
  function flagAt(q, d) { var x = q.a[0] + (q.b[0] - q.a[0]) * d, y = q.a[1] + (q.b[1] - q.a[1]) * d; return land ? [x + 46, y - q.w / 2 - 16] : [x + q.w / 2 + 22, y - 46]; }
  V.flagAt = flagAt;
  function drawSide(c, p) {
    var rot = p === 1 && !land && flipTop, w = land ? W / 2 : W, h2 = land ? H : MID, col = p === 0 ? '#9cc8ff' : '#ffc08a', q = parts(p), z = at3(q.s[0], q.s[1], 52), txt = '', sub = '';
    // 신호등 위 글자
    var ms = dT ? dT[p] : null, other = dT ? dT[1 - p] : null, diff = ms != null && other != null ? Math.abs(ms - other) : 0;
    if (phase === 'wait') { txt = fakeT > 0 ? '참아요!' : '기다려요'; sub = fakeT > 0 ? '파란불은 속임수예요' : '초록불이 켜지면 누르세요'; }
    else if (phase === 'go') { txt = ms != null ? String(ms) : '지금!'; sub = ms != null ? ms + 'ms' : '누르세요!'; }
    else if (phase === 'show') {
      if (dFoul === p) { txt = '반칙'; sub = '신호보다 먼저 눌렀어요'; } else if (dFoul >= 0) { txt = '이겼다!'; sub = '상대가 먼저 눌렀어요'; }
      else if (dRes && dRes.w === p) { txt = '이겼다!'; sub = ms != null ? ms + 'ms' + (diff ? ' · ' + diff + 'ms 빨랐어요' : '') : ''; }
      else if (dRes && dRes.w === 1 - p) { txt = '아쉽다'; sub = ms != null ? ms + 'ms' + (diff ? ' · ' + diff + 'ms 늦었어요' : '') : '누르지 않았어요'; } else { txt = '무승부'; sub = ms != null ? ms + 'ms' : '누르지 않았어요'; } }
    function put(x, y, fn) { c.save(); c.translate(x, y); if (rot) c.rotate(Math.PI); fn(); c.restore(); }
    // rot이 아니면 P2도 같은 쪽을 보고 읽음
    function loc(u, v) { return land ? [u + p * w, v] : p ? [W - u, MID - v] : [u, MID + v]; }
    if (txt) put(z.x, z.y, function () { big(c, 0, 0, q.r, txt, phase === 'show' && dRes && dRes.w === p ? '#ffe07a' : '#fff'); });
    var a = loc(w / 2, land ? 338 : 270); if (sub && S.state !== 'ready') put(a[0], a[1], function () { pillText(c, 0, 0, sub, 18); });
    a = loc(land ? 54 : 48, land ? 40 : 44); put(a[0], a[1], function () { pillText(c, 0, 0, p ? 'P2' : 'P1', 20, col); });
    a = loc(land ? w - 60 : W - 56, land ? 40 : 44); put(a[0], a[1], function () { pillText(c, 0, 0, (dWin ? dWin[p] : 0) + '승', 20, '#ffe07a'); });
    var av = dTimes ? avgOf(dTimes[p]) : 0; a = loc(w / 2, land ? 556 : 444); if (S.state !== 'ready') put(a[0], a[1], function () { pillText(c, 0, 0, (av ? '평균 ' + av + 'ms · ' : '') + Math.min(round || 1, ROUNDS) + ' / ' + ROUNDS + ' 라운드', 15); });
  }
  function drawFlip(c) { var r = pill(); c.fillStyle = '#4a2f18'; A.rr(c, r.x, r.y, r.w, r.h, 17); c.fill(); c.strokeStyle = 'rgba(255,230,196,.6)'; c.lineWidth = 1.5; c.stroke(); c.fillStyle = '#fff1dc'; c.font = '700 15px ' + FT; c.fillText(flipTop ? 'P2 글자 뒤집힘 ↕' : 'P2 글자 그대로 ↕', W / 2, MID + 1); }
  function toggleFlip() {
    if (phase === 'go') return;
    flipTop = !flipTop; storedFlip = flipTop ? '1' : '0'; A.set('neowa_reaction_2p_flip', storedFlip);
    A.sfx('click');
  }

  function hud() {
    var hA = document.getElementById('hA'), hB = document.getElementById('hB'), hC = document.getElementById('hC');
    if (duo()) {
      hA.textContent = dWin[0] + ' : ' + dWin[1];
      hB.textContent = Math.min(round, ROUNDS) + '/' + ROUNDS;
      hC.textContent = (dTimes[0].length || dTimes[1].length) ? avgOf(dTimes[0]) + ' / ' + avgOf(dTimes[1]) : '-';
    } else {
      hA.textContent = A.fmt(Math.max(0, Math.round((600 - avg()) * 3)));
      hB.textContent = Math.min(round, ROUNDS) + '/' + ROUNDS;
      hC.textContent = times.length ? avg() + 'ms' : '-';
    }
  }

  /* ---------- 화면 조작 ---------- */
  // 2인용에서는 게임판 위 점수판(HUD)이 위쪽 P2 자리를 가리므로 숨깁니다
  var st = document.createElement('style');
  st.textContent = 'body.duo .g-hud{display:none!important}body.duo #ovOver .ov-best{display:none}';
  document.head.appendChild(st);

  var stage = document.getElementById('stage');
  stage.addEventListener('pointerdown', function (e) {
    if (S.state !== 'playing') return;
    e.preventDefault();
    if (duo()) {
      var p = S.toLocal(e), r = pill();
      if (!land && phase !== 'go' && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) { toggleFlip(); return; }
      tap2(land ? (p.x > W / 2 ? 1 : 0) : p.y < MID ? 1 : 0);
    } else tap();
  });

  // 종료 화면의 모드 전환 단추 (2인 대결 직후 바로 혼자 하기로, 또는 그 반대로)
  var swBtn = null;
  (function () {
    var col = document.querySelector('#ovOver .ov-col'), p = document.querySelector('#ovOver .btn-p');
    if (!col) return;
    swBtn = document.createElement('button');
    swBtn.type = 'button'; swBtn.className = 'btn btn-g'; swBtn.setAttribute('data-nostart', '');
    swBtn.addEventListener('click', function () {
      var want = duo() ? '0' : '1', b = document.querySelector('[data-mode="' + want + '"]');
      if (b) b.click();
      S.start();
    });
    if (p && p.nextSibling) col.insertBefore(swBtn, p.nextSibling); else col.appendChild(swBtn);
  })();
  function syncUi() { if (swBtn) swBtn.textContent = duo() ? '혼자 하기로 바꾸기' : '둘이서 대결하기'; }

  S = new A.Shell({ id: 'reaction', W: W, H: H, land: [900, 600], bloom: 0, onResize: geo, reset: reset, update: update, idle: function (dt) { fx.update(dt); }, render: render,
    keydown: function (e) {
      if (e.repeat) return;
      var k = e.key, cd = e.code;
      if (duo()) {
        // P1: A · Space · 왼쪽 Shift / P2: L · Enter · 오른쪽 Shift
        if (k === 'a' || k === 'A' || k === ' ' || cd === 'ShiftLeft') tap2(0);
        else if (k === 'l' || k === 'L' || k === 'Enter' || cd === 'ShiftRight') tap2(1);
        return;
      }
      if (k === ' ' || k === 'Enter') tap();
    } });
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
  syncUi();
})();
