(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960, N = 8, CS = 60, GX = (540 - 480) / 2, GY = 230, land = false;
  // 판 위치: 세로 540x960, 가로 화면은 720x720 정사각형(판이 훨씬 커짐)
  function geo(sh) { land = !!sh.land; W = sh.W; H = sh.H; if (land) { CS = 76; GX = 26; GY = 72; } else { CS = 62; GX = (W - N * CS) / 2; GY = A.ui.MID - N * CS / 2; } }
  // 3D 그림 (assets/arcade/3d/reversi.js). 켜지지 않으면 아래 2D 그림으로 그대로 할 수 있음
  var G3 = { draw: function () { return false; } }, ev = [];
  (function () { var s = document.createElement('script'); s.src = '../assets/arcade/3d/tablekit.js?v=6'; s.onload = function () { A.popText(fx); A.table3D('reversi', view, function (h) { G3 = h; }, 1); }; document.head.appendChild(s); })();
  function on3() { return !!G3.on; }
  // 상대 실력: 3연승마다 한 단계씩 강해짐
  var RANK = ['초보', '고수', '챔피언'], undo = 3, hist = [], snd = [];
  function lvl() { return Math.min(2, diff + Math.floor((wins || 0) / 3)); }
  function later(t, f) { snd.push([t, f]); } // 게임 시간으로 미루기 (일시정지하면 같이 멈춤)
  var fx = new A.FX();
  var diff = +A.get('neowa_reversi_diff', '1') || 0;
  var WT = [100, -20, 10, 5, 5, 10, -20, 100, -20, -50, -2, -2, -2, -2, -50, -20, 10, -2, 1, 1, 1, 1, -2, 10, 5, -2, 1, 0, 0, 1, -2, 5, 5, -2, 1, 0, 0, 1, -2, 5, 10, -2, 1, 1, 1, 1, -2, 10, -20, -50, -2, -2, -2, -2, -50, -20, 100, -20, 10, 5, 5, 10, -20, 100];
  // 둘이서 모드: 흑·백을 두 사람이 번갈아 둠. tally = [흑 승, 백 승]
  var duo = A.duo('reversi', { solo: ['SCORE', 'ME : CPU', 'WIN'], duo: ['흑 : 백 승', '돌 수', '판'] }, function () { if (S) hud(); }), tally = [0, 0];
  var bd, turn, wins, score, thinking, endT, flips = {}, placeT = 1, passWho = 0, cur = { x: 3, y: 2 }, kbd = false, passMsg = 0, lastMv = null;
  function newGame() { bd = []; for (var i = 0; i < 64; i++) bd.push(0); bd[27] = 2; bd[28] = 1; bd[35] = 1; bd[36] = 2; turn = 1; thinking = 0; endT = 0; flips = {}; lastMv = null; passMsg = 0; placeT = 1; hist = []; snd = []; undo = undo == null || !wins ? 3 : Math.min(3, undo + 1); ev.push({ k: 'new' }); }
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
    var dl = lvl();
    if (dl === 0) return Math.random() < 0.5 ? A.pick(ms) : ms.reduce(function (a, b) { return b.f.length > a.f.length ? b : a; });
    var empt = bd.filter(function (v) { return !v; }).length, pick = null;
    nodes = 0; timeout = false; deadline = performance.now() + (dl === 2 ? 350 : 100);
    if (dl === 2 && empt <= 12) { deadline = performance.now() + 280; pick = bestBy(ms, 0, true); if (pick) return pick; timeout = false; deadline = performance.now() + 150; }
    if (dl === 1) { pick = bestBy(ms, 2, false); if (Math.random() < 0.15) pick = ms.reduce(function (a, m) { var v = WT[m.i] + m.f.length; return v > a.v ? { v: v, m: m } : a; }, { v: -1e9 }).m; }
    else for (var d = 2; d <= 8; d++) { var r = bestBy(ms, d, false); if (!r) break; pick = r; } // 시간이 허락하는 만큼 깊게
    return pick || ms[0];
  }
  function play(m, p) {
    if (p === 1 || duo()) hist.push({ bd: bd.slice(), turn: p, last: lastMv });
    bd = apply(bd, m, p); var mx = m.i % N, my = Math.floor(m.i / N), n = m.f.length, corner = [0, 7, 56, 63].indexOf(m.i) >= 0, px = GX + (mx + 0.5) * CS, py = GY + (my + 0.5) * CS;
    lastMv = m.i; placeT = 0; m.f.forEach(function (k) { var d = Math.max(Math.abs(k % N - mx), Math.abs(Math.floor(k / N) - my)); flips[k] = -0.06 - d * 0.075; });
    ev.push({ k: 'put', i: m.i, p: p, n: n, corner: corner });
    A.sfx('place', p === 1 ? 1.1 : 0.9);
    for (var d = 1; d < 8; d++) (function (d) { if (m.f.some(function (k) { return Math.max(Math.abs(k % N - mx), Math.abs(Math.floor(k / N) - my)) === d; })) later(0.06 + d * 0.075, function () { A.sfx('flip', 0.94 + d * 0.07); }); })(d);
    if (n >= 4) { later(0.3, function () { A.sfx('combo', 1 + Math.min(n, 12) * 0.05); }); if (p === 1 || duo()) fx.text(A.clamp(px, GX + 60, GX + N * CS - 60), Math.max(GY + 20, py - CS * 0.8), n + '개 뒤집기!', n >= 7 ? '#ffd45e' : '#fff', n >= 7 ? 28 : 22); }
    if (n >= 7) { fx.shake(5, 0.25); A.vibrate([15, 25, 15]); }
    if (corner && (p === 1 || duo())) { later(0.2, function () { A.sfx('gold'); }); fx.text(A.clamp(px, GX + 80, GX + N * CS - 80), py + (my ? -CS : CS), '모서리 차지!', '#ffd45e', 24); }
    next(3 - p);
  }
  // 무르기: 내가 두기 전으로 (둘이서는 마지막 한 수)
  function doUndo() {
    if (S.state !== 'playing' || !hist.length || thinking > 0 || endT > 0 || (!duo() && undo <= 0)) { A.sfx('wall'); return; }
    var h = hist.pop(); bd = h.bd; turn = h.turn; lastMv = h.last; flips = {}; passMsg = 0; placeT = 1; if (!duo()) undo--; A.sfx('slide', 0.8); ev.push({ k: 'undo' }); hud();
  }
  function next(p) {
    if (moves(bd, p).length) { turn = p; if (p === 2 && !duo()) thinking = 0.5; }
    else if (moves(bd, 3 - p).length) { turn = 3 - p; passMsg = 1.6; passWho = p; A.sfx('wall'); if (turn === 2 && !duo()) thinking = 0.6; }
    else { turn = 0; endT = 2.2; ev.push({ k: 'end', win: cnt(1) >= cnt(2) }); }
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
    fx.update(dt); if (!on3()) ev.length = 0;
    for (var q = snd.length - 1; q >= 0; q--) { snd[q][0] -= dt; if (snd[q][0] <= 0) snd.splice(q, 1)[0][1](); }
    if (placeT < 1) placeT = Math.min(1, placeT + dt * 5); for (var k in flips) { flips[k] += dt; if (flips[k] > 0.42) delete flips[k]; } if (passMsg > 0) passMsg -= dt;
    if (endT > 0) { endT -= dt; if (endT <= 0) { var me = cnt(1), cp = cnt(2);
      if (duo()) { var wp = me > cp ? 1 : cp > me ? 2 : 0; if (wp) tally[wp - 1]++; A.sfx('win'); hud();
        S.gameOver(0, [['흑 승', String(tally[0])], ['백 승', String(tally[1])], ['마지막', me + ' : ' + cp]], { title: wp ? (wp === 1 ? '흑' : '백') + ' 승리!' : '무승부', kick: '2인 대결', win: true, noRecord: true }); return; }
      if (me > cp) { wins++; var pts = ((me - cp) * 10 + 100) * (lvl() + 1) + (wins - 1) * 50; score += pts; S.banner(wins + '연승! ' + me + ':' + cp, wins % 3 === 0 && lvl() > diff ? '더 강한 상대: ' + RANK[lvl()] : '+' + A.fmt(pts)); A.sfx('win'); newGame(); hud(); }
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
  // 3D 장면에 넘기는 상태
  var V = {};
  function legalNow() { return bd && S && S.state === 'playing' && turn && (turn === 1 || duo()) && thinking <= 0 && endT <= 0 ? moves(bd, turn) : []; }
  function view() { V.key = land + '|' + CS; V.land = land; V.CS = CS; V.GX = GX; V.GY = GY; V.bd = bd; V.flips = flips; V.last = lastMv; V.placeT = placeT; V.legal = legalNow(); V.turn = turn; V.ev = ev; V.n1 = bd ? cnt(1) : 2; V.n2 = bd ? cnt(2) : 2; V.cur = kbd ? cur.y * N + cur.x : -1; return V; }
  function at3(x, y, z) { return on3() ? G3.mod.at(x, y, z) : { x: x, y: y }; }
  function render(c) {
    if (G3.draw(c, fx)) { ui(c); if (fx.pop) fx.pop(c, S); return; }
    var o = fx.offset();
    c.save(); c.translate(o[0], o[1]);
    c.drawImage(rbgSpr(), -10, -10, W + 20, H + 20);
    if (!bd) newGame();
    c.fillStyle = 'rgba(0,0,0,.5)'; A.rr(c, GX - 18 + 4, GY - 18 + 8, N * CS + 36, N * CS + 36, 18); c.fill();
    c.drawImage(RFELT, GX - 18, GY - 18, N * CS + 36, N * CS + 36);
    var legal = S.state === 'playing' && turn && (turn === 1 || duo()) && thinking <= 0 ? moves(bd, turn).map(function (m) { return m.i; }) : [];
    for (var i = 0; i < 64; i++) {
      var x = GX + (i % N) * CS, y = GY + Math.floor(i / N) * CS;
      c.strokeStyle = 'rgba(222,190,120,.55)'; c.lineWidth = 1.5; c.strokeRect(x, y, CS, CS);
      if (legal.indexOf(i) >= 0) { c.fillStyle = 'rgba(240,214,150,.75)'; c.beginPath(); c.arc(x + CS / 2, y + CS / 2, CS * 0.13, 0, 7); c.fill(); }
      if (bd[i]) {
        var f = flips[i], sx = f != null && f > 0 ? Math.abs(Math.cos(Math.min(1, f / 0.42) * Math.PI)) : 1, col = bd[i] === 1 ? '#111' : '#f4f5fb';
        if (f != null && f > 0 && f < 0.21) col = bd[i] === 1 ? '#f4f5fb' : '#111';
        if (f != null && f < 0) col = bd[i] === 1 ? '#f4f5fb' : '#111';
        var pop = lastMv === i && placeT < 1 ? 0.6 + 0.4 * placeT + Math.sin(placeT * Math.PI) * 0.15 : 1;
        c.save(); c.translate(x + CS / 2, y + CS / 2); c.scale(Math.max(0.08, sx) * pop, pop); c.drawImage(discSpr(col !== '#111', CS), -CS / 2, -CS / 2, CS, CS); c.restore();
      }
      if (lastMv === i) { c.fillStyle = '#ff4d6d'; c.beginPath(); c.arc(x + CS / 2, y + CS / 2, CS * 0.07, 0, 7); c.fill(); }
    }
    fx.draw(c); c.restore(); fx.drawFlash(c, W, H); ui(c); if (fx.pop) fx.pop(c, S);
  }
  // 표시와 글자, 단추: 2D와 3D 위에 똑같이 그림
  function ui(c) {
    if (!bd) return; if (!land && A.topShade && S.state !== 'ready') A.topShade(c, W, '16,8,4');
    if (S.state !== 'playing' && S.state !== 'paused') return;
    var legal = legalNow(), i;
    c.save(); c.textAlign = 'center'; c.textBaseline = 'middle';
    // 쉬움: 몇 개가 뒤집히는지 숫자로 보여 줌
    if (lvl() === 0 && !duo()) legal.forEach(function (m) { var x = GX + (m.i % N + 0.5) * CS, y = GY + (Math.floor(m.i / N) + 0.5) * CS; c.font = '700 ' + Math.round(CS * 0.26) + 'px "Chakra Petch",system-ui'; c.fillStyle = '#3a2408'; c.fillText(m.f.length, x, y + 1); });
    if (kbd) {
      var kx = GX + cur.x * CS, ky = GY + cur.y * CS; c.strokeStyle = '#ffd45e'; c.lineWidth = 4; c.strokeRect(kx + 3, ky + 3, CS - 6, CS - 6);
      var mv = legal.filter(function (m) { return m.i === cur.y * N + cur.x; })[0]; if (mv) mv.f.forEach(function (k) { c.strokeStyle = 'rgba(255,212,94,.85)'; c.lineWidth = 3; c.beginPath(); c.arc(GX + (k % N + 0.5) * CS, GY + (Math.floor(k / N) + 0.5) * CS, CS * 0.44, 0, 7); c.stroke(); });
    }
    var msg = passMsg > 0 ? (duo() ? (passWho === 1 ? '흑' : '백') : passWho === 1 ? '나' : '상대') + ' 둘 곳 없음 → 차례가 넘어갑니다' : endT > 0 ? '판이 끝났어요 ' + cnt(1) + ' : ' + cnt(2) : duo() ? (turn === 1 ? '흑 차례' : '백 차례') : turn === 1 ? '내 차례 (흑)' : RANK[lvl()] + '(백) 생각 중…';
    c.font = '700 19px "Pretendard Variable",system-ui'; var mw = c.measureText(msg).width + 40, mx = land ? GX + N * CS / 2 : W / 2, my = land ? 27 : A.ui.INFO; c.fillStyle = 'rgba(24,12,6,.82)'; A.rr(c, mx - mw / 2, my - 19, mw, 38, 19); c.fill(); c.fillStyle = '#f6e3bd'; c.fillText(msg, mx, my + 1);
    if (!land) {
      c.font = '700 20px "Pretendard Variable",system-ui'; c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = 'rgba(24,12,6,.7)'; c.fillStyle = '#fff';
      c.textAlign = 'left'; var t1 = (duo() ? '흑 ' : '나(흑) ') + cnt(1), t2 = cnt(2) + (duo() ? ' 백' : ' ' + RANK[lvl()] + '(백)'); c.strokeText(t1, 26, 844); c.fillText(t1, 26, 844); c.textAlign = 'right'; c.strokeText(t2, W - 26, 844); c.fillText(t2, W - 26, 844);
      if (!on3()) { var all = Math.max(1, cnt(1) + cnt(2)), bw = 488; c.fillStyle = '#f4f1e8'; A.rr(c, 26, 790, bw, 22, 11); c.fill(); c.fillStyle = '#17181c'; A.rr(c, 26, 790, Math.max(22, bw * cnt(1) / all), 22, 11); c.fill(); }
      var b = A.ui.row(1)[0], on = hist.length && thinking <= 0 && (undo > 0 || duo()); c.textAlign = 'center';
      c.fillStyle = 'rgba(10,4,0,.45)'; A.rr(c, b[0], b[1] + 4, b[2], b[3], 16); c.fill(); c.fillStyle = on ? '#6b4526' : 'rgba(66,42,26,.8)'; A.rr(c, b[0], b[1], b[2], b[3], 16); c.fill(); c.strokeStyle = 'rgba(240,214,150,.5)'; c.lineWidth = 2; c.stroke();
      c.fillStyle = on ? '#fff3dc' : 'rgba(255,240,215,.45)'; c.font = '700 18px "Pretendard Variable",system-ui'; c.fillText(duo() ? '한 수 무르기' : '무르기 ' + undo, b[0] + b[2] / 2, b[1] + 31);
    }
    if (tut && legal.length) { var ti = legal[0].i; tutBox(c, GX + N * CS / 2, GY + N * CS - CS * 0.9, isTouch() ? '점이 있는 자리를 탭하면 돌을 놓아요' : '점이 있는 자리 클릭 · 방향키 + Space', land ? 26 : 20, GX + (ti % N + 0.5) * CS, GY + (Math.floor(ti / N) + 0.5) * CS); }
    c.restore();
  }
  function hud() { document.getElementById('hA').textContent = A.fmt(score); document.getElementById('hB').textContent = cnt(1) + ' : ' + cnt(2); document.getElementById('hC').textContent = wins; document.getElementById('hMult').textContent = '상대 ' + RANK[lvl()]; var un = document.getElementById('pkUndoN'); if (un) un.textContent = duo() ? '∞' : undo;
    if (duo()) { document.getElementById('hA').textContent = tally[0] + ' : ' + tally[1]; document.getElementById('hC').textContent = tally[0] + tally[1] + 1; document.getElementById('hMult').textContent = '2인'; } }
  document.getElementById('stage').addEventListener('pointerdown', function (e) { if (S.state !== 'playing') return; kbd = false; var p = S.toLocal(e); if (!land && A.ui.hit(p, A.ui.row(1)[0])) { doUndo(); return; } var x = Math.floor((p.x - GX) / CS), y = Math.floor((p.y - GY) / CS); if (x >= 0 && y >= 0 && x < N && y < N) human(y * N + x); });
  var dbtns = document.querySelectorAll('[data-diff]');
  function pd() { dbtns.forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-diff') === diff); }); }
  dbtns.forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); diff = +b.getAttribute('data-diff'); A.set('neowa_reversi_diff', diff); A.sfx('click'); pd(); }); }); pd();
  var S = null; S = new A.Shell({ id: 'reversi', W: W, H: H, land: [780, 720], bloom: 0, onResize: geo, reset: reset, update: update, idle: function (dt) { fx.update(dt); }, render: render,
    keydown: function (e) { kbd = true; var k = e.key;
      if (k === 'ArrowLeft' || k === 'a') cur.x = Math.max(0, cur.x - 1); if (k === 'ArrowRight' || k === 'd') cur.x = Math.min(N - 1, cur.x + 1); if (k === 'ArrowUp' || k === 'w') cur.y = Math.max(0, cur.y - 1); if (k === 'ArrowDown' || k === 's') cur.y = Math.min(N - 1, cur.y + 1);
      if ((k === ' ' || k === 'Enter') && !e.repeat) human(cur.y * N + cur.x); if (k === 'u' || k === 'U') doUndo(); } });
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
  landStats(S, '<button class="gp-btn main" id="pkUndo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/></svg>한 수 무르기 <span class="cnt" id="pkUndoN">3</span></button>');
  document.getElementById('pkUndo').addEventListener('click', doUndo);
})();
