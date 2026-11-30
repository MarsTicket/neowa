(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960, MAXT = 10, land = false;
  var fx = new A.FX();
  var diff = +A.get('neowa_baseball_diff', '0') || 0, LEN, secret, input, tries, log, score, streak, solved, endT, shake = 0;
  var memo = {}, memoOn = false, pitchT = 0, pitch = null, res = null, resT = 0, endMode = '', rank = '', bestTries = 0, newBest = false;
  var S;
  function newSecret() {
    LEN = diff === 1 ? 4 : 3;
    var d = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    for (var i = d.length - 1; i > 0; i--) { var j = ri(0, i), t = d[i]; d[i] = d[j]; d[j] = t; }
    secret = d.slice(0, LEN); input = []; tries = 0; log = []; endT = 0; memo = {}; res = null; resT = 0; endMode = '';
    bestTries = A.getInt(bestKey());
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
    tries++; log.push({ g: input.slice(), s: s, b: b }); pitch = { t: 0, s: s, b: b }; pitchT = 0; res = { s: s, b: b }; resT = 0; input = [];
    if (s === LEN) {
      var rk = rankOf(tries), bonus = rk === 'S+' ? 300 : rk === 'S' ? 200 : rk === 'A' ? 120 : rk === 'B' ? 60 : 20;
      var pts = (MAXT - tries + 1) * 50 * (LEN === 4 ? 2 : 1) + bonus;
      score += pts; streak++; solved++; totalT += tries; endT = 1.7; endMode = 'win'; rank = rk;
      newBest = !bestTries || tries < bestTries;
      if (newBest) { A.set(bestKey(), tries); bestTries = tries; }
      A.sfx('win'); if (newBest) A.sfx('record', 1.1);
      fx.text(W / 2, 300, '정답! +' + pts, '#ffd166', 30);
      for (var k = 0; k < 5; k++) fx.burst(A.rand(90, W - 90), A.rand(190, 420), k % 2 ? '#ffd166' : '#9be7ff', 18, 320, 0.7, 4);
      fx.flashIt('#ffd166', 0.3); fx.shake(6, 0.25);
    } else if (tries >= MAXT) {
      endT = 2.4; endMode = 'lose'; rank = ''; A.sfx('hurt'); A.sfx('over', 0.9); fx.shake(8, 0.3);
    } else {
      A.sfx(s ? 'hit' : b ? 'match' : 'wrong', 1 + s * 0.1);
      if (s) { fx.shake(3, 0.18); }
    }
    hud();
  }
  function update(dt) {
    fx.update(dt); if (shake > 0) shake -= dt;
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
    if (land) return {
      slots: { x: 24, y: 16, w: 58, h: 62, gap: 10 },
      field: { x: 16, y: 100, w: 436, h: 176 },
      read: { x: 16, y: 288, w: 436, h: 50 },
      hist: { x: 16, y: 348, w: 436, rowH: 27, max: 8 },
      memo: { x: 480, y: 486, w: 400, h: 46 },
      pad: { x: 480, y: 16, cols: 3, cw: 128, ch: 108, gap: 8 }
    };
    var kw = 150, kh = 56, kg = 8, px = (W - (kw * 3 + kg * 2)) / 2;
    return {
      slots: { x: 0, y: 96, w: 76, h: 64, gap: 10 },
      field: { x: 20, y: 170, w: W - 40, h: 162 },
      read: { x: 20, y: 340, w: W - 40, h: 46 },
      hist: { x: 20, y: 396, w: W - 40, rowH: 25, max: 5 },
      board: { x: 20, y: 540, w: W - 40, h: 90 },
      memo: { x: 20, y: 640, w: W - 40, h: 38 },
      pad: { x: px, y: 690, cols: 3, cw: kw, ch: kh, gap: kg }
    };
  }
  function keys() {
    var g = geo(), p = g.pad, ks = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'], r = [];
    ks.forEach(function (k, i) {
      var cx = i % 3, cy = Math.floor(i / 3);
      r.push({ k: k, x: p.x + cx * (p.cw + p.gap), y: p.y + cy * (p.ch + p.gap), w: p.cw, h: p.ch });
    });
    return r;
  }

  /* ---------- 그리기 ---------- */
  function drawSlots(c, g) {
    var n = LEN, s = g.slots, total = n * s.w + (n - 1) * s.gap, x0 = land ? s.x : (W - total) / 2;
    var showSecret = endMode === 'win' || endMode === 'lose';
    for (var i = 0; i < n; i++) {
      var x = x0 + i * (s.w + s.gap), v = showSecret ? secret[i] : input[i];
      c.save();
      c.fillStyle = showSecret ? 'rgba(255,209,102,.16)' : 'rgba(155,231,255,.07)';
      A.rr(c, x, s.y, s.w, s.h, 16); c.fill();
      c.lineWidth = i === input.length && !showSecret ? 3.5 : 2;
      c.strokeStyle = showSecret ? '#ffd166' : (i === input.length ? '#9be7ff' : 'rgba(155,231,255,.28)');
      c.shadowColor = showSecret ? '#ffd166' : '#9be7ff'; c.shadowBlur = i === input.length || showSecret ? 16 : 0;
      A.rr(c, x, s.y, s.w, s.h, 16); c.stroke(); c.restore();
      if (v != null) {
        c.fillStyle = '#fff'; c.font = '700 ' + Math.round(s.h * 0.58) + 'px "Chakra Petch",system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(String(v), x + s.w / 2, s.y + s.h / 2 + 3);
      }
    }
    // 최단 기록 배지
    if (!land) {
      c.textAlign = 'left'; c.textBaseline = 'alphabetic';
      c.font = '600 12px "Pretendard Variable",system-ui'; c.fillStyle = 'rgba(255,255,255,.4)';
      c.fillText('최단 기록', 30, 452);
      if (bestTries) { c.fillStyle = rankColor(rankOf(bestTries)); c.font = '700 15px "Chakra Petch",system-ui'; c.fillText(bestTries + '번 ' + rankOf(bestTries), 92, 452); }
      else c.fillText('-', 92, 452);
    }
  }
  function drawField(c, g) {
    var f = g.field, cx = f.x + f.w / 2, cy = f.y + 26;
    // 조명 그라데이션
    var rg = c.createRadialGradient(cx, f.y + 10, 4, cx, f.y + 10, f.h * 1.6);
    rg.addColorStop(0, 'rgba(155,231,255,.16)'); rg.addColorStop(1, 'rgba(155,231,255,0)');
    c.fillStyle = rg; c.fillRect(f.x, f.y, f.w, f.h);
    // 그라운드
    c.save();
    var G = c.createLinearGradient(0, f.y + 30, 0, f.y + f.h);
    G.addColorStop(0, 'rgba(20,46,60,.65)'); G.addColorStop(1, 'rgba(8,24,34,.2)');
    c.fillStyle = G; A.rr(c, f.x + 10, f.y + 24, f.w - 20, f.h - 26, 18); c.fill(); c.restore();
    // 다이아몬드
    var dsz = Math.min(f.w * 0.34, f.h * 0.82), dx = cx, dy = f.y + f.h * 0.52;
    var P = { home: [dx, dy + dsz * 0.62], first: [dx + dsz * 0.62, dy], second: [dx, dy - dsz * 0.62], third: [dx - dsz * 0.62, dy] };
    c.save(); c.strokeStyle = 'rgba(255,209,102,.5)'; c.lineWidth = 2.4; c.shadowColor = '#ffd166'; c.shadowBlur = 10;
    c.beginPath(); c.moveTo(P.home[0], P.home[1]); c.lineTo(P.first[0], P.first[1]); c.lineTo(P.second[0], P.second[1]); c.lineTo(P.third[0], P.third[1]); c.closePath(); c.stroke(); c.restore();
    // 베이스·마운드
    A.draw(c, A.glowDot('#ffd166', 5), P.first[0], P.first[1], 1.4);
    A.draw(c, A.glowDot('#ffd166', 5), P.second[0], P.second[1], 1.4);
    A.draw(c, A.glowDot('#ffd166', 5), P.third[0], P.third[1], 1.4);
    A.draw(c, A.glowDot('#9be7ff', 6), P.home[0], P.home[1], 1.6);
    // 투수
    c.fillStyle = 'rgba(200,230,255,.5)'; c.beginPath(); c.arc(P.second[0], P.second[1] - 16, 7, 0, 7); c.fill();
    // 공
    if (pitch) {
      var t = Math.min(1, pitchT / 0.42), bx = A.lerp(P.second[0], P.home[0], t), by = A.lerp(P.second[1] - 12, P.home[1] - 6, t) - Math.sin(t * Math.PI) * 26;
      A.draw(c, A.glowDot('#ffffff', 7), bx, by, 1);
    }
    // 결과 글자
    if (res && resT < 1) {
      var txt = res.s === LEN ? 'HOME RUN' : res.s ? 'STRIKE!' : res.b ? 'BALL' : 'OUT';
      var col = res.s === LEN ? '#ffd166' : res.s ? '#ffd166' : res.b ? '#9be7ff' : 'rgba(255,255,255,.6)';
      var pop = 1 + (1 - resT) * 0.35;
      c.save(); c.translate(cx, f.y + f.h - 24); c.scale(pop, pop);
      c.font = '700 30px "Chakra Petch",system-ui'; c.textAlign = 'center'; c.fillStyle = col;
      c.shadowColor = col; c.shadowBlur = 18; c.fillText(txt, 0, 0); c.restore();
    }
    // 스트라이크·볼 램프
    var lampY = f.y + 10, lampR = 7;
    if (!land) {
      for (var i = 0; i < 3; i++) {
        var on = res && res.s > i;
        c.beginPath(); c.arc(f.x + f.w - 132 + i * 26, lampY, lampR, 0, 7);
        c.fillStyle = on ? '#ffd166' : 'rgba(255,209,102,.16)'; c.fill();
        if (on) { c.strokeStyle = '#ffd166'; c.lineWidth = 2; c.stroke(); }
      }
      for (i = 0; i < 3; i++) {
        var on2 = res && res.b > i;
        c.beginPath(); c.arc(f.x + f.w - 52 + i * 20, lampY, lampR - 1.5, 0, 7);
        c.fillStyle = on2 ? '#9be7ff' : 'rgba(155,231,255,.16)'; c.fill();
      }
      c.font = '700 12px "Chakra Petch",system-ui'; c.fillStyle = 'rgba(255,255,255,.4)'; c.textAlign = 'left';
      c.fillText('S', f.x + f.w - 146, lampY + 4); c.fillText('B', f.x + f.w - 66, lampY + 4);
    }
  }
  function drawRead(c, g) {
    var r = g.read, cy = r.y + r.h / 2;
    c.fillStyle = 'rgba(255,255,255,.04)'; A.rr(c, r.x, r.y, r.w, r.h, 14); c.fill();
    c.strokeStyle = 'rgba(155,231,255,.18)'; c.lineWidth = 1.5; A.rr(c, r.x, r.y, r.w, r.h, 14); c.stroke();
    c.textAlign = 'left'; c.textBaseline = 'middle';
    if (res) {
      var txt = (res.s || res.b) ? res.s + 'S ' + res.b + 'B' : 'OUT';
      c.fillStyle = res.s ? '#ffd166' : res.b ? '#9be7ff' : 'rgba(255,255,255,.45)';
      c.font = '700 30px "Chakra Petch",system-ui'; c.fillText(txt, r.x + 20, cy + 1);
    } else {
      c.fillStyle = 'rgba(255,255,255,.35)'; c.font = '600 15px "Pretendard Variable",system-ui';
      c.fillText('숫자 ' + LEN + '개를 고르고 확인', r.x + 20, cy + 1);
    }
    c.textAlign = 'right'; c.font = '700 15px "Chakra Petch",system-ui';
    c.fillStyle = 'rgba(255,255,255,.5)'; c.fillText('TRY ' + (tries + 1) + '/' + MAXT, r.x + r.w - 20, cy + 1);
  }
  function drawHistory(c, g) {
    var h = g.hist, rows = log.slice(-h.max), n = rows.length, start = log.length - n;
    c.textBaseline = 'middle';
    for (var i = 0; i < n; i++) {
      var r = rows[i], y = h.y + i * (h.rowH + 2), hh = h.rowH;
      c.fillStyle = 'rgba(255,255,255,.045)'; A.rr(c, h.x, y, h.w, hh, 10); c.fill();
      c.textAlign = 'left'; c.font = '600 13px "Chakra Petch",system-ui'; c.fillStyle = 'rgba(255,255,255,.35)';
      c.fillText(String(start + i + 1), h.x + 14, y + hh / 2 + 1);
      c.fillStyle = '#fff'; c.font = '700 20px "Chakra Petch",system-ui';
      c.fillText(r.g.join(' '), h.x + 40, y + hh / 2 + 1);
      c.textAlign = 'right';
      var txt = r.s === LEN ? '정답' : (r.s || r.b) ? r.s + 'S ' + r.b + 'B' : 'OUT';
      c.fillStyle = r.s === LEN ? '#ffd166' : r.s ? '#ffd166' : r.b ? '#9be7ff' : 'rgba(255,255,255,.42)';
      c.font = '700 17px "Chakra Petch",system-ui';
      c.fillText(txt, h.x + h.w - 16, y + hh / 2 + 1);
    }
    if (!n) {
      c.textAlign = 'center'; c.fillStyle = 'rgba(255,255,255,.3)'; c.font = '500 14px "Pretendard Variable",system-ui';
      c.fillText('S = 숫자·자리 모두 맞음   B = 숫자만 맞음   OUT = 하나도 없음', h.x + h.w / 2, h.y + 22);
    }
  }
  // 후보 숫자 보드: 0~9 칩에 후보(✓)·제외(✗)·OUT(✗)을 한눈에
  function boardCells(g) {
    var b = g.board, cols = 5, gap = 8, cw = (b.w - gap * (cols - 1)) / cols, ch = 34, r = [];
    for (var n = 0; n < 10; n++) r.push({ n: n, x: b.x + (n % cols) * (cw + gap), y: b.y + 14 + Math.floor(n / cols) * (ch + 6), w: cw, h: ch });
    return r;
  }
  function drawBoard(c, g) {
    var out = outDigits();
    c.textBaseline = 'middle'; c.textAlign = 'left';
    c.font = '600 11px "Pretendard Variable",system-ui'; c.fillStyle = 'rgba(255,255,255,.4)';
    c.fillText('후보 보드 — 칩을 누르면 ✓ / ✗', g.board.x + 2, g.board.y + 2);
    boardCells(g).forEach(function (cell) {
      var n = cell.n, gone = out[n], mk = memo[n] || 0, used = input.indexOf(n) >= 0;
      c.fillStyle = gone ? 'rgba(255,77,109,.09)' : mk === 1 ? 'rgba(168,230,163,.14)' : mk === 2 ? 'rgba(255,77,109,.08)' : 'rgba(255,255,255,.035)';
      A.rr(c, cell.x, cell.y, cell.w, cell.h, 9); c.fill();
      c.strokeStyle = used ? 'rgba(155,231,255,.6)' : gone ? 'rgba(255,77,109,.3)' : mk === 1 ? 'rgba(168,230,163,.45)' : 'rgba(255,255,255,.07)';
      c.lineWidth = used ? 1.8 : 1; A.rr(c, cell.x, cell.y, cell.w, cell.h, 9); c.stroke();
      c.textAlign = 'left'; c.font = '700 17px "Chakra Petch",system-ui';
      c.fillStyle = gone ? 'rgba(255,255,255,.28)' : '#fff';
      c.fillText(String(n), cell.x + 11, cell.y + cell.h / 2 + 1);
      c.textAlign = 'right'; c.font = '700 15px "Chakra Petch",system-ui';
      if (mk === 1) { c.fillStyle = '#a8e6a3'; c.fillText('✓', cell.x + cell.w - 11, cell.y + cell.h / 2 + 1); }
      else if (mk === 2) { c.fillStyle = '#ff8fa3'; c.fillText('✗', cell.x + cell.w - 11, cell.y + cell.h / 2 + 1); }
      else if (gone) { c.fillStyle = 'rgba(255,143,163,.8)'; c.fillText('✗', cell.x + cell.w - 11, cell.y + cell.h / 2 + 1); }
    });
  }
  function drawMemo(c, g) {
    var m = g.memo;
    c.textBaseline = 'middle'; c.textAlign = 'left';
    c.fillStyle = memoOn ? '#ffd166' : 'rgba(255,255,255,.45)'; c.font = '600 13px "Pretendard Variable",system-ui';
    c.fillText(memoOn ? '키패드 메모 켜짐 — 숫자를 눌러 ✓ / ✗ (Tab)' : '✓ 후보 · ✗ 제외 · 키패드 메모는 Tab', m.x + 4, m.y + m.h / 2 + 1);
    c.textAlign = 'right'; c.font = '700 15px "Chakra Petch",system-ui'; c.fillStyle = '#9be7ff';
    c.fillText('후보 ' + candCount() + '개', m.x + m.w - 4, m.y + m.h / 2 + 1);
  }
  function drawKeys(c, g) {
    var out = outDigits();
    keys().forEach(function (b) {
      var k = b.k, isAct = k === 'ok' || k === 'del';
      var used = k !== 'ok' && k !== 'del' && input.indexOf(+k) >= 0;
      var gone = k !== 'ok' && k !== 'del' && out[+k];
      c.save();
      if (k === 'ok') {
        var wg = c.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
        wg.addColorStop(0, '#9be7ff'); wg.addColorStop(1, '#5fc8e8');
        c.fillStyle = wg; c.shadowColor = '#9be7ff'; c.shadowBlur = 22;
      } else c.fillStyle = used ? 'rgba(155,231,255,.34)' : gone ? 'rgba(255,255,255,.03)' : 'rgba(255,255,255,.07)';
      A.rr(c, b.x, b.y, b.w, b.h, 16); c.fill(); c.restore();
      c.lineWidth = 1.5; c.strokeStyle = used ? 'rgba(155,231,255,.7)' : 'rgba(255,255,255,.09)';
      A.rr(c, b.x, b.y, b.w, b.h, 16); c.stroke();
      c.textAlign = 'center'; c.textBaseline = 'middle';
      if (k === 'ok') { c.fillStyle = '#03141c'; c.font = '700 22px "Pretendard Variable",system-ui'; c.fillText('확인', b.x + b.w / 2, b.y + b.h / 2 + 1); }
      else if (k === 'del') { c.fillStyle = 'rgba(255,255,255,.75)'; c.font = '700 19px "Pretendard Variable",system-ui'; c.fillText('지우기', b.x + b.w / 2, b.y + b.h / 2 + 1); }
      else {
        c.fillStyle = gone && !used ? 'rgba(255,255,255,.26)' : '#fff';
        c.font = '700 ' + (land ? 40 : 32) + 'px "Chakra Petch",system-ui'; c.fillText(k, b.x + b.w / 2, b.y + b.h / 2 + 2);
        // 자동 X (OUT 숫자)
        if (gone) {
          c.strokeStyle = 'rgba(255,77,109,.6)'; c.lineWidth = 2.4;
          c.beginPath(); c.moveTo(b.x + b.w - 30, b.y + 14); c.lineTo(b.x + b.w - 14, b.y + 30); c.moveTo(b.x + b.w - 14, b.y + 14); c.lineTo(b.x + b.w - 30, b.y + 30); c.stroke();
        }
        // 메모 표시
        var mk = memo[+k] || 0;
        if (mk === 1) { c.fillStyle = '#a8e6a3'; c.font = '700 15px "Chakra Petch",system-ui'; c.textAlign = 'right'; c.fillText('✓', b.x + b.w - 10, b.y + 18); }
        if (mk === 2) { c.fillStyle = '#ff8fa3'; c.font = '700 15px "Chakra Petch",system-ui'; c.textAlign = 'right'; c.fillText('✗', b.x + b.w - 10, b.y + 18); }
      }
    });
    if (land) {
      c.textAlign = 'center'; c.fillStyle = 'rgba(255,255,255,.34)'; c.font = '500 13px "Pretendard Variable",system-ui';
      c.fillText('S 스트라이크 = 숫자·자리 모두 맞음 · B 볼 = 숫자만 맞음', W / 2, H - 12);
    }
  }
  function render(c) {
    var o = fx.offset(), t = S.time;
    c.save(); c.translate(o[0] + (shake > 0 ? Math.sin(t * 60) * 6 : 0), o[1]);
    var g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#04121e'); g.addColorStop(0.55, '#071a2a'); g.addColorStop(1, '#03101a');
    c.fillStyle = g; c.fillRect(-10, -10, W + 20, H + 20);
    // 야간 조명
    c.save(); c.globalCompositeOperation = 'lighter';
    var lg = c.createRadialGradient(W * 0.2, -40, 0, W * 0.2, -40, 420);
    lg.addColorStop(0, 'rgba(155,231,255,.16)'); lg.addColorStop(1, 'rgba(155,231,255,0)');
    c.fillStyle = lg; c.fillRect(-10, -10, W + 20, 500);
    var lg2 = c.createRadialGradient(W * 0.8, -60, 0, W * 0.8, -60, 460);
    lg2.addColorStop(0, 'rgba(255,209,102,.1)'); lg2.addColorStop(1, 'rgba(255,209,102,0)');
    c.fillStyle = lg2; c.fillRect(-10, -10, W + 20, 520); c.restore();
    if (!secret) newSecret();
    var gg = geo();
    drawSlots(c, gg); drawField(c, gg); drawRead(c, gg); drawHistory(c, gg); if (!land) drawBoard(c, gg); drawMemo(c, gg); drawKeys(c, gg);
    fx.draw(c); c.restore(); fx.drawFlash(c, W, H);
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
    if (!land) {
      var cell = boardCells(gg).filter(function (b) { return p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h; })[0];
      if (cell) { memo[cell.n] = ((memo[cell.n] || 0) + 1) % 3; A.sfx(memo[cell.n] === 2 ? 'slide' : memo[cell.n] === 1 ? 'select' : 'tick'); hud(); return; }
    }
    var hit = keys().filter(function (b) { return p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h; })[0];
    if (!hit) return;
    if (hit.k === 'del') back(); else if (hit.k === 'ok') submit(); else press(+hit.k);
    hud();
  });
  var dbtns = document.querySelectorAll('[data-diff]');
  function pd() { dbtns.forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-diff') === diff); }); }
  dbtns.forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); diff = +b.getAttribute('data-diff'); A.set('neowa_baseball_diff', diff); A.sfx('click'); pd(); secret = null; }); }); pd();

  S = new A.Shell({ id: 'baseball', W: W, H: H, land: [900, 600], onResize: function (sh) { land = !!sh.land; W = sh.W; H = sh.H; }, reset: reset, update: update, idle: function (dt) { fx.update(dt); }, render: render,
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
    sh.panelSlot.innerHTML = '<div class="g-card gp-stats">' + ids.map(function (id) { return '<div><span id="p' + id + 'L"></span><b id="p' + id + '"></b>' + (id === 'hA' ? '<em id="phM" style="font-style:normal;font-size:12px;font-weight:700;color:#ffd166"></em>' : '') + '</div>'; }).join('') + '</div>' + (extra || '');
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
