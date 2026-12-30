(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960, N = 8, CS = 60, GX = (540 - 480) / 2, GY = 230, land = false;
  // 판 위치: 세로 540x960, 가로 화면은 720x720 정사각형(판이 훨씬 커짐)
  function geo(sh) { land = !!sh.land; W = sh.W; H = sh.H; if (land) { CS = 78; GX = (W - N * CS) / 2; GY = 76; } else { CS = 62; GX = (W - N * CS) / 2; GY = A.ui.MID - N * CS / 2; } }
  var fx = new A.FX();
  var diff = +A.get('neowa_reversi_diff', '1') || 0;
  var WT = [100, -20, 10, 5, 5, 10, -20, 100, -20, -50, -2, -2, -2, -2, -50, -20, 10, -2, 1, 1, 1, 1, -2, 10, 5, -2, 1, 0, 0, 1, -2, 5, 5, -2, 1, 0, 0, 1, -2, 5, 10, -2, 1, 1, 1, 1, -2, 10, -20, -50, -2, -2, -2, -2, -50, -20, 100, -20, 10, 5, 5, 10, -20, 100];
  // 둘이서 모드: 흑·백을 두 사람이 번갈아 둠. tally = [흑 승, 백 승]
  var duo = A.duo('reversi', { solo: ['SCORE', 'ME : CPU', 'WIN'], duo: ['흑 : 백 승', '돌 수', '판'] }, function () { if (S) hud(); }), tally = [0, 0];
  var bd, turn, wins, score, thinking, endT, flips = {}, placeT = 1, passWho = 0, cur = { x: 3, y: 2 }, kbd = false, passMsg = 0, lastMv = null;
  function newGame() { bd = []; for (var i = 0; i < 64; i++) bd.push(0); bd[27] = 2; bd[28] = 1; bd[35] = 1; bd[36] = 2; turn = 1; thinking = 0; endT = 0; flips = {}; lastMv = null; passMsg = 0; placeT = 1; }
  function reset() { wins = 0; score = 0; newGame(); fx.clear(); hud(); }
  var DIR8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  function flipsFor(b, i, p) {
    if (b[i]) return []; var x = i % N, y = Math.floor(i / N), out = [], o = 3 - p;
    for (var d = 0; d < 8; d++) {
      var dx = DIR8[d][0], dy = DIR8[d][1], nx = x + dx, ny = y + dy, n = 0;
      while (nx >= 0 && ny >= 0 && nx < N && ny < N && b[ny * N + nx] === o) { nx += dx; ny += dy; n++; }
      if (n && nx >= 0 && ny >= 0 && nx < N && ny < N && b[ny * N + nx] === p) for (var k = 1; k <= n; k++) out.push((y + dy * k) * N + x + dx * k);
    }
    return out;
  }
  function canPlay(b, i, p) { // 빠른 검사: 뒤집을 돌이 하나라도 있는가
    if (b[i]) return false; var x = i % N, y = Math.floor(i / N), o = 3 - p;
    for (var d = 0; d < 8; d++) { var dx = DIR8[d][0], dy = DIR8[d][1], nx = x + dx, ny = y + dy, n = 0;
      while (nx >= 0 && ny >= 0 && nx < N && ny < N && b[ny * N + nx] === o) { nx += dx; ny += dy; n++; }
      if (n && nx >= 0 && ny >= 0 && nx < N && ny < N && b[ny * N + nx] === p) return true; }
    return false;
  }
  function mobility(b, p) { var c = 0; for (var i = 0; i < 64; i++) if (canPlay(b, i, p)) c++; return c; }
  function moves(b, p) { var r = []; for (var i = 0; i < 64; i++) if (!b[i]) { var f = flipsFor(b, i, p); if (f.length) r.push({ i: i, f: f }); } return r; }
  function apply(b, m, p) { var nb = b.slice(); nb[m.i] = p; m.f.forEach(function (k) { nb[k] = p; }); return nb; }
  // ---- AI 평가: 자리 점수(모서리 차지 후 옆 칸은 덜 위험) + 둘 곳 수(기동력) + 막판엔 돌 수 ----
  var CORN = [[0, 1, 8, 9], [7, 6, 15, 14], [56, 57, 48, 49], [63, 62, 55, 54]];
  function evalB(b) { // 백(2) 기준 점수
    var s = 0, i, empt = 0;
    for (i = 0; i < 64; i++) { if (b[i] === 2) s += WT[i]; else if (b[i] === 1) s -= WT[i]; else empt++; }
    for (i = 0; i < 4; i++) { var cr = CORN[i]; if (b[cr[0]]) for (var k = 1; k < 4; k++) { var v = b[cr[k]]; if (v) s += (v === 2 ? 1 : -1) * (k === 3 ? 50 : 20); } } // 모서리가 찼으면 X·C칸 감점 취소
    var m2 = mobility(b, 2), m1 = mobility(b, 1);
    s += (m2 - m1) * (empt > 20 ? 8 : 4);
    if (empt < 14) { var d = 0; for (i = 0; i < 64; i++) d += b[i] === 2 ? 1 : b[i] === 1 ? -1 : 0; s += d * (14 - empt); }
    return s;
  }
  function discDiff(b) { var d = 0; for (var i = 0; i < 64; i++) d += b[i] === 2 ? 1 : b[i] === 1 ? -1 : 0; return d; }
  var nodes = 0, deadline = 0, timeout = false;
  // 알파-베타 탐색(백 기준). exact = 끝까지 읽기(돌 수 차이로 판정)
  function search(b, p, depth, alpha, beta, passed, exact) {
    if ((++nodes & 255) === 0 && performance.now() > deadline) timeout = true;
    if (timeout) return 0;
    var ms = moves(b, p);
    if (!ms.length) {
      if (passed) { var dd = discDiff(b); return exact ? dd * 1000 : dd > 0 ? 1e6 + dd : dd < 0 ? -1e6 + dd : 0; }
      return search(b, 3 - p, depth, alpha, beta, true, exact);
    }
    if (depth <= 0 && !exact) return evalB(b);
    ms.sort(function (x, y) { return WT[y.i] - WT[x.i]; }); // 좋은 자리부터 보면 가지치기가 잘 됨
    var i, v;
    if (p === 2) { v = -1e9; for (i = 0; i < ms.length; i++) { v = Math.max(v, search(apply(b, ms[i], 2), 1, depth - 1, alpha, beta, false, exact)); alpha = Math.max(alpha, v); if (alpha >= beta) break; } }
    else { v = 1e9; for (i = 0; i < ms.length; i++) { v = Math.min(v, search(apply(b, ms[i], 1), 2, depth - 1, alpha, beta, false, exact)); beta = Math.min(beta, v); if (alpha >= beta) break; } }
    return v;
  }
  function bestBy(ms, depth, exact) {
    var best = null, bv = -1e9;
    ms.slice().sort(function (x, y) { return WT[y.i] - WT[x.i]; }).forEach(function (m) {
      if (timeout) return; var v = search(apply(bd, m, 2), 1, depth - 1, bv, 1e9, false, exact) + (exact ? 0 : Math.random() * 0.5);
      if (!timeout && v > bv) { bv = v; best = m; } });
    return timeout ? null : best;
  }
  function aiPick(ms) {
    if (diff === 0) return Math.random() < 0.5 ? A.pick(ms) : ms.reduce(function (a, b) { return b.f.length > a.f.length ? b : a; });
    var empt = bd.filter(function (v) { return !v; }).length, pick = null;
    nodes = 0; timeout = false; deadline = performance.now() + (diff === 2 ? 350 : 100);
    if (diff === 2 && empt <= 12) { deadline = performance.now() + 280; pick = bestBy(ms, 0, true); if (pick) return pick; timeout = false; deadline = performance.now() + 150; }
    if (diff === 1) { pick = bestBy(ms, 2, false); if (Math.random() < 0.15) pick = ms.reduce(function (a, m) { var v = WT[m.i] + m.f.length; return v > a.v ? { v: v, m: m } : a; }, { v: -1e9 }).m; }
    else for (var d = 2; d <= 8; d++) { var r = bestBy(ms, d, false); if (!r) break; pick = r; } // 시간이 허락하는 만큼 깊게
    return pick || ms[0];
  }
  function play(m, p) {
    bd = apply(bd, m, p); lastMv = m.i; placeT = 0; m.f.forEach(function (k, n) { flips[k] = -n * 0.04; });
    A.sfx('place', p === 1 ? 1.1 : 0.9); setTimeout(function () { A.sfx('flip', 1 + Math.min(m.f.length, 10) * 0.04); }, 90); if (m.f.length >= 4) setTimeout(function () { A.sfx('combo', 1 + Math.min(m.f.length, 12) * 0.05); }, 220);
    next(3 - p);
  }
  function next(p) {
    if (moves(bd, p).length) { turn = p; if (p === 2 && !duo()) thinking = 0.5; }
    else if (moves(bd, 3 - p).length) { turn = 3 - p; passMsg = 1.6; passWho = p; A.sfx('wall'); if (turn === 2 && !duo()) thinking = 0.6; }
    else { turn = 0; endT = 1.5; }
    hud();
  }
  function cnt(p) { return bd.filter(function (v) { return v === p; }).length; }
  function human(i) { var p = duo() ? turn : 1; if (S.state !== 'playing' || !turn || (turn !== 1 && !duo()) || thinking > 0 || endT > 0) return; var f = flipsFor(bd, i, p); if (!f.length) { A.sfx('wall'); return; } tutDone(); play({ i: i, f: f }, p); }
  // 첫 플레이 안내: 처음 한 번만 판 위에 짧은 안내를 띄우고, 첫 올바른 행동을 하면 사라짐 (neowa_reversi_tut = 1)
  var tut = A.get('neowa_reversi_tut', '0') !== '1';
  function tutDone() { if (tut) { tut = false; A.set('neowa_reversi_tut', '1'); } }
  function isTouch() { return document.body.classList.contains('touch'); }
  function tutBox(c, x, y, txt, size, tx, ty) { // 글 상자 + (tx, ty)에 깜빡이는 손가락 원
    c.save(); c.font = '700 ' + size + 'px "Pretendard Variable",system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle';
    var w = c.measureText(txt).width + size * 1.6; c.fillStyle = 'rgba(0,0,0,.78)'; A.rr(c, x - w / 2, y - size, w, size * 2, size * 0.7); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5; c.stroke(); c.fillStyle = '#fff'; c.fillText(txt, x, y + 1);
    if (tx != null) { var k = (S.time * 1.6) % 1; c.strokeStyle = 'rgba(255,255,255,' + (1 - k) + ')'; c.lineWidth = 3; c.beginPath(); c.arc(tx, ty, 10 + k * 26, 0, 7); c.stroke(); c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(tx, ty, 8, 0, 7); c.fill(); }
    c.restore(); }

  function update(dt) {
    fx.update(dt); if (placeT < 1) placeT = Math.min(1, placeT + dt * 6); for (var k in flips) { flips[k] += dt; if (flips[k] > 0.35) delete flips[k]; } if (passMsg > 0) passMsg -= dt;
    if (endT > 0) { endT -= dt; if (endT <= 0) { var me = cnt(1), cp = cnt(2);
      if (duo()) { var wp = me > cp ? 1 : cp > me ? 2 : 0; if (wp) tally[wp - 1]++; A.sfx('win'); hud();
        S.gameOver(0, [['흑 승', String(tally[0])], ['백 승', String(tally[1])], ['마지막', me + ' : ' + cp]], { title: wp ? (wp === 1 ? '흑' : '백') + ' 승리!' : '무승부', kick: '2인 대결', win: true, noRecord: true }); return; }
      if (me > cp) { wins++; var pts = (me - cp) * 10 * (diff + 1) + 100 * (diff + 1); score += pts; S.banner(wins + '승! ' + me + ':' + cp, '+' + pts); A.sfx('win'); newGame(); hud(); }
      else if (me === cp) { score += 50; S.banner('무승부', '+50'); newGame(); hud(); }
      else S.gameOver(score, [['연승', String(wins)], ['마지막', me + ' : ' + cp], ['난이도', ['쉬움', '보통', '어려움'][diff]]]); } return; }
    if (thinking > 0) { thinking -= dt; if (thinking <= 0 && turn === 2) { var ms = moves(bd, 2); if (ms.length) play(aiPick(ms), 2); else next(1); } }
  }
  /* 그림: 나무 테두리 펠트 판, 그림자 있는 원판(앞·뒤), 어두운 배경 */
  function discSpr(white, cs) {
    cs = Math.round(cs);
    return A.sprite('rvd' + (white ? 'w' : 'b') + cs, cs, cs, function (x) {
      var cx = cs / 2, cy = cs / 2, r = cs * 0.4;
      x.fillStyle = 'rgba(0,0,0,.4)'; x.beginPath(); x.arc(cx + 1, cy + 3, r, 0, 7); x.fill();
      x.fillStyle = white ? '#b8bcc8' : '#000'; x.beginPath(); x.arc(cx, cy + 1.5, r, 0, 7); x.fill();
      var g = x.createRadialGradient(cx - r * 0.3, cy - r * 0.35, 1, cx, cy, r); if (white) { g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#dcdfe8'); } else { g.addColorStop(0, '#4a4a54'); g.addColorStop(1, '#0c0c10'); }
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
      x.strokeStyle = white ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.08)'; x.lineWidth = 1; x.beginPath(); x.arc(cx, cy, r * 0.7, 0, 7); x.stroke();
    });
  }
  var RFELT = A.sprite('rvfelt', 520, 520, function (x) {
    var fg = x.createLinearGradient(0, 0, 520, 520); fg.addColorStop(0, '#7a4a22'); fg.addColorStop(1, '#3a2010'); x.fillStyle = fg; A.rr(x, 0, 0, 520, 520, 18); x.fill();
    var g = x.createRadialGradient(260, 240, 40, 260, 260, 360); g.addColorStop(0, '#16703a'); g.addColorStop(1, '#0a4a24'); x.fillStyle = g; x.fillRect(12, 12, 496, 496);
    for (var i = 0; i < 5000; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.03)' : 'rgba(0,0,0,.06)'; x.fillRect(12 + Math.random() * 496, 12 + Math.random() * 496, 1, 1); }
  });
  // 화면 크기(세로/가로)별로 따로 그림
  function rbgSpr() { return A.sprite('rvbg' + W + 'x' + H, W, H, function (x) {
    var g = x.createRadialGradient(W / 2, H * 0.45, 60, W / 2, H * 0.45, 640); g.addColorStop(0, '#0c2416'); g.addColorStop(1, '#020804'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  }); }
  function render(c) {
    var o = fx.offset();
    c.save(); c.translate(o[0], o[1]);
    c.drawImage(rbgSpr(), -10, -10, W + 20, H + 20);
    if (!bd) newGame();
    c.fillStyle = 'rgba(0,0,0,.5)'; A.rr(c, GX - 18 + 4, GY - 18 + 8, N * CS + 36, N * CS + 36, 18); c.fill();
    c.drawImage(RFELT, GX - 18, GY - 18, N * CS + 36, N * CS + 36);
    var legal = S.state === 'playing' && turn && (turn === 1 || duo()) && thinking <= 0 ? moves(bd, turn).map(function (m) { return m.i; }) : [];
    for (var i = 0; i < 64; i++) {
      var x = GX + (i % N) * CS, y = GY + Math.floor(i / N) * CS;
      c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1.5; c.strokeRect(x, y, CS, CS);
      if (legal.indexOf(i) >= 0) { c.fillStyle = 'rgba(125,255,155,.35)'; c.beginPath(); c.arc(x + CS / 2, y + CS / 2, CS * 0.12, 0, 7); c.fill(); }
      if (bd[i]) {
        var f = flips[i], sx = f != null && f > 0 ? Math.abs(Math.cos(Math.min(1, f / 0.35) * Math.PI)) : 1, col = bd[i] === 1 ? '#111' : '#f4f5fb';
        if (f != null && f > 0 && f < 0.175) col = bd[i] === 1 ? '#f4f5fb' : '#111';
        if (f != null && f < 0) col = bd[i] === 1 ? '#f4f5fb' : '#111';
        var pop = lastMv === i && placeT < 1 ? 0.6 + 0.4 * placeT + Math.sin(placeT * Math.PI) * 0.15 : 1;
        c.save(); c.translate(x + CS / 2, y + CS / 2); c.scale(Math.max(0.08, sx) * pop, pop); c.drawImage(discSpr(col !== '#111', CS), -CS / 2, -CS / 2, CS, CS); c.restore();
      }
      if (lastMv === i) { c.fillStyle = '#ff4d6d'; c.beginPath(); c.arc(x + CS / 2, y + CS / 2, CS * 0.07, 0, 7); c.fill(); }
    }
    if (kbd && S.state === 'playing') { c.strokeStyle = '#7dff9b'; c.lineWidth = 3; c.strokeRect(GX + cur.x * CS + 2, GY + cur.y * CS + 2, CS - 4, CS - 4); }
    c.fillStyle = '#7dff9b'; c.font = '700 ' + (land ? 26 : 20) + 'px "Pretendard Variable",system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(passMsg > 0 ? (duo() ? (passWho === 1 ? '흑' : '백') : passWho === 1 ? '나' : '컴퓨터') + ' 둘 곳 없음 → 차례가 넘어갑니다' : S.state === 'playing' ? (duo() ? (turn === 1 ? '흑 차례' : turn === 2 ? '백 차례' : '') : turn === 1 ? '나(흑) 차례' : turn === 2 ? '컴퓨터 생각 중…' : '') : '', W / 2, land ? 36 : A.ui.INFO);
    if (!land) { c.font = '700 24px "Pretendard Variable",system-ui'; c.fillStyle = '#fff'; c.fillText((duo() ? '흑 ' : '나(흑) ') + cnt(1) + '  :  ' + cnt(2) + (duo() ? ' 백' : ' 컴퓨터(백)'), W / 2, 902); } // 가로에선 패널 점수판(돌 수)에 표시
    if (tut && legal.length) { var ti = legal[0]; tutBox(c, GX + N * CS / 2, GY + N * CS - CS * 0.9, isTouch() ? '초록 점 자리를 탭하면 돌을 놓아요' : '초록 점 자리 클릭 · 방향키 + Space', land ? 26 : 20, GX + (ti % N + 0.5) * CS, GY + (Math.floor(ti / N) + 0.5) * CS); }
    fx.draw(c); c.restore(); fx.drawFlash(c, W, H);
  }
  function hud() { document.getElementById('hA').textContent = A.fmt(score); document.getElementById('hB').textContent = cnt(1) + ' : ' + cnt(2); document.getElementById('hC').textContent = wins; document.getElementById('hMult').textContent = ['쉬움', '보통', '어려움'][diff];
    if (duo()) { document.getElementById('hA').textContent = tally[0] + ' : ' + tally[1]; document.getElementById('hC').textContent = tally[0] + tally[1] + 1; document.getElementById('hMult').textContent = '2인'; } }
  document.getElementById('stage').addEventListener('pointerdown', function (e) { if (S.state !== 'playing') return; kbd = false; var p = S.toLocal(e), x = Math.floor((p.x - GX) / CS), y = Math.floor((p.y - GY) / CS); if (x >= 0 && y >= 0 && x < N && y < N) human(y * N + x); });
  var dbtns = document.querySelectorAll('[data-diff]');
  function pd() { dbtns.forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-diff') === diff); }); }
  dbtns.forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); diff = +b.getAttribute('data-diff'); A.set('neowa_reversi_diff', diff); A.sfx('click'); pd(); }); }); pd();
  var S = null; S = new A.Shell({ id: 'reversi', W: W, H: H, land: [720, 720], onResize: geo, reset: reset, update: update, idle: function (dt) { fx.update(dt); }, render: render,
    keydown: function (e) { kbd = true; var k = e.key;
      if (k === 'ArrowLeft' || k === 'a') cur.x = Math.max(0, cur.x - 1); if (k === 'ArrowRight' || k === 'd') cur.x = Math.min(N - 1, cur.x + 1); if (k === 'ArrowUp' || k === 'w') cur.y = Math.max(0, cur.y - 1); if (k === 'ArrowDown' || k === 's') cur.y = Math.min(N - 1, cur.y + 1);
      if ((k === ' ' || k === 'Enter') && !e.repeat) human(cur.y * N + cur.x); } });
  // 가로 화면: 게임판 위 점수판을 숨기고 같은 내용을 오른쪽 패널 점수판에 보여 줌 (extra = 패널에 더 넣을 HTML)
  function landStats(sh, extra) {
    var hudEl = document.querySelector('.g-hud'); if (!hudEl || !sh.panelSlot) return;
    hudEl.setAttribute('data-land-hide', '');
    var ids = ['hA', 'hB', 'hC'];
    sh.panelSlot.innerHTML = '<div class="g-card gp-stats">' + ids.map(function (id) { return '<div><span id="p' + id + 'L"></span><b id="p' + id + '"></b>' + (id === 'hA' ? '<em id="phM" style="font-style:normal;font-size:12px;font-weight:700;color:#ffd166"></em>' : '') + '</div>'; }).join('') + '</div>' + (extra || '');
    function sync() { var m = document.getElementById('hMult'); document.getElementById('phM').textContent = m ? m.textContent : '';
      ids.forEach(function (id) { var v = document.getElementById(id), lb = v && v.parentNode.querySelector('.h-lb');
        document.getElementById('p' + id).textContent = v ? v.textContent : ''; document.getElementById('p' + id + 'L').textContent = lb ? lb.textContent : ''; }); }
    new MutationObserver(sync).observe(hudEl, { subtree: true, childList: true, characterData: true }); sync();
  }
  landStats(S);
})();
