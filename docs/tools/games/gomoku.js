(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960, N = 13;
  var fx = new A.FX();
  var diff = +A.get('neowa_gomoku_diff', '1') || 0, CS = 38, GX = (W - 12 * 38) / 2, GY = 230, BP = 28, land = false;
  // 화면 배치: 세로 화면은 540x960 안에 판·차례·무르기 버튼, 가로 화면은 720x720 정사각형 판만 (버튼은 오른쪽 패널)
  // 3D 그림 (assets/arcade/3d/gomoku.js). 켜지지 않으면 아래 2D 그림으로 그대로 할 수 있음
  var G3 = { draw: function () { return false; } }, ev = [];
  (function () { var s = document.createElement('script'); s.src = '../assets/arcade/3d/tablekit.js?v=6'; s.onload = function () { A.popText(fx); A.table3D('gomoku', view, function (h) { G3 = h; }, 1); }; document.head.appendChild(s); })();
  function on3() { return !!G3.on; }
  // 상대 실력: 3연승마다 한 단계씩 강해짐
  var LV = ['쉬움', '보통', '어려움'], RANK = ['입문자', '기사', '명인'];
  function lvl() { return Math.min(2, diff + Math.floor((wins || 0) / 3)); }
  function geo(sh) { land = !!(sh && sh.land); W = sh ? sh.W : 540; H = sh ? sh.H : 960;
    if (land) { CS = 50; BP = 31; GX = 20 + BP; GY = 60; } else { CS = 41; GX = (W - 12 * CS) / 2; GY = A.ui.MID - 6 * CS; BP = 22; } }
  // 둘이서 모드: 흑·백을 두 사람이 번갈아 둠. tally = [흑 승, 백 승] (이 페이지에 있는 동안 누적)
  var duo = A.duo('gomoku', { solo: ['SCORE', 'WIN', 'MOVE'], duo: ['흑 : 백', '판', 'MOVE'] }, function () { if (S) hud(); }), tally = [0, 0];
  var bd, turn, moves, hist, wins, score, undo, endT, winLine, thinking, cur = { x: 6, y: 6 }, kbd = false, lastMv = null, pend = null; // pend: 휴대폰에서 고른 자리 (한 번 더 누르면 놓음)
  function reset() { wins = 0; score = 0; newGame(); fx.clear(); hud(); }
  var lostT = 0, warn = null;
  function newGame() { bd = []; for (var i = 0; i < N * N; i++) bd.push(0); turn = 1; moves = 0; hist = []; undo = undo == null || !wins ? 3 : Math.min(3, undo + 1); endT = 0; lostT = 0; warn = null; winLine = null; thinking = 0; lastMv = null; pend = null; }
  function at(x, y) { return x < 0 || y < 0 || x >= N || y >= N ? -1 : bd[y * N + x]; }
  var DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];
  function five(x, y, p) { for (var d = 0; d < 4; d++) { var line = [[x, y]]; for (var s = -1; s <= 1; s += 2) { var k = 1; while (at(x + DIRS[d][0] * k * s, y + DIRS[d][1] * k * s) === p) { line.push([x + DIRS[d][0] * k * s, y + DIRS[d][1] * k * s]); k++; } } if (line.length >= 5) return line; } return null; }
  // ---- AI: 한 줄(9칸) 모양으로 공격·수비 점수를 매김. 띈 삼(X.XX)·띈 사(XX.XX)도 알아봄 ----
  // 칸 (x,y)에 p의 돌을 놓았다고 보고, 네 방향 각각에서 가장 센 모양을 찾음
  var P_FIVE = ['XXXXX'], P_OPEN4 = ['.XXXX.'], P_FOUR = ['XXXX.', '.XXXX', 'XXX.X', 'X.XXX', 'XX.XX'],
    P_OPEN3 = ['.XXX..', '..XXX.', '.XX.X.', '.X.XX.'], P_THREE = ['XXX..', '..XXX', 'XX.X.', '.X.XX', 'X.XX.', '.XX.X', 'X..XX', 'XX..X', 'X.X.X', '.XXX.'],
    P_OPEN2 = ['..XX..', '.X.X..', '..X.X.', '.X..X.', '..XX.', '.XX..'];
  function hasAny(str, list) { for (var i = 0; i < list.length; i++) if (str.indexOf(list[i]) >= 0) return true; return false; }
  function shape(x, y, p) { // 0 없음 1 둘 2 열린둘 3 닫힌셋 4 열린셋 5 넉 6 열린넉 7 오목
    var r = [0, 0, 0, 0];
    for (var d = 0; d < 4; d++) {
      var str = '';
      for (var k = -4; k <= 4; k++) { if (!k) { str += 'X'; continue; } var v = at(x + DIRS[d][0] * k, y + DIRS[d][1] * k); str += v === p ? 'X' : v === 0 ? '.' : 'O'; }
      r[d] = hasAny(str, P_FIVE) ? 7 : hasAny(str, P_OPEN4) ? 6 : hasAny(str, P_FOUR) ? 5 : hasAny(str, P_OPEN3) ? 4 : hasAny(str, P_THREE) ? 3 : hasAny(str, P_OPEN2) ? 2 : str.replace(/[^X]/g, '').length > 1 ? 1 : 0;
    }
    return r;
  }
  var SHAPE_V = [4, 60, 500, 1200, 9000, 40000, 900000, 1e7];
  function cellScore(x, y, p) {
    var r = shape(x, y, p), c = [0, 0, 0, 0, 0, 0, 0, 0], v = 0;
    for (var d = 0; d < 4; d++) { c[r[d]]++; v += SHAPE_V[r[d]]; }
    if (c[7]) return 1e7;
    if (c[6] || c[5] >= 2) return 900000 + v;          // 열린 넉·쌍사 = 다음 수에 승리
    if (c[5] && c[4]) return 600000 + v;               // 사삼
    if (c[4] >= 2) return 200000 + v;                  // 쌍삼
    return v;
  }
  function makesFive(x, y, p) { // 빠른 검사: 놓으면 5개 이상 이어지는가
    for (var d = 0; d < 4; d++) { var c = 1; for (var s = -1; s <= 1; s += 2) { var k = 1; while (at(x + DIRS[d][0] * k * s, y + DIRS[d][1] * k * s) === p) { c++; k++; } } if (c >= 5) return true; }
    return false; }
  function cands(dist) {
    var r = [];
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
      if (bd[y * N + x]) continue; var near = false;
      for (var dy = -dist; dy <= dist && !near; dy++) for (var dx = -dist; dx <= dist; dx++) if (at(x + dx, y + dy) > 0) { near = true; break; }
      if (near) r.push([x, y]);
    }
    return r;
  }
  function fivePoints(p) { var r = []; cands(1).forEach(function (q) { if (makesFive(q[0], q[1], p)) r.push(q); }); return r; }
  // 연속 넉(VCF) 찾기: p가 계속 '넉'을 두어 상대가 막을 수밖에 없게 몰아서 이기는 길이 있으면 첫 수를 돌려줌
  // 계산이 너무 길어지지 않게: 탐색 횟수(budget)와 시간(deadline) 둘 다 제한. 느린 기기에서도 한 수 0.2초 안쪽
  var budget = 0, deadline = 0;
  function outOfTime() { return --budget < 0 || ((budget & 15) === 0 && performance.now() > deadline); }
  function vcfRun(p, depth, n) { budget = n || 1500; return vcf(p, depth); }
  function vcf(p, depth) {
    if (depth <= 0 || outOfTime()) return null;
    var cs = cands(1), o = 3 - p;
    for (var i = 0; i < cs.length; i++) {
      var x = cs[i][0], y = cs[i][1], r = shape(x, y, p);
      if (r.indexOf(7) >= 0) return cs[i];
      if (r.indexOf(5) < 0 && r.indexOf(6) < 0) continue;
      bd[y * N + x] = p;
      var fp = fivePoints(p), win = false;
      if (fp.length >= 2) win = fivePoints(o).length === 0;
      else if (fp.length === 1 && fivePoints(o).length === 0) {
        var bx = fp[0][0], by = fp[0][1];
        if (!makesFive(bx, by, o)) { bd[by * N + bx] = o; win = !!vcf(p, depth - 1); bd[by * N + bx] = 0; }
      }
      bd[y * N + x] = 0;
      if (win) return cs[i];
    }
    return null;
  }
  // 연속 위협(VCT): 열린 셋·넉으로 계속 몰아붙여 이기는 길 (어려움 전용, 계산량 제한)
  function vct(p, depth) {
    if (outOfTime()) return null;
    var o = 3 - p, fp = fivePoints(p); if (fp.length) return fp[0];
    if (fivePoints(o).length) return null;
    var v = vcf(p, 4); if (v) return v; if (depth <= 0) return null;
    var cs = cands(1);
    for (var i = 0; i < cs.length; i++) {
      var x = cs[i][0], y = cs[i][1], r = shape(x, y, p), d, k;
      if (r.indexOf(4) < 0 && r.indexOf(5) < 0 && r.indexOf(6) < 0) continue;
      bd[y * N + x] = p;
      var replies = [], seen = {}, f5 = fivePoints(p);
      function add(q) { var key = q[0] + ',' + q[1]; if (!seen[key] && at(q[0], q[1]) === 0) { seen[key] = 1; replies.push(q); } }
      if (f5.length === 1) add(f5[0]);
      else for (d = 0; d < 4; d++) if (r[d] === 4) for (k = -4; k <= 4; k++) if (k) add([x + DIRS[d][0] * k, y + DIRS[d][1] * k]);
      if (f5.length !== 1) cands(1).forEach(function (q) { var rr = shape(q[0], q[1], o); if (rr.indexOf(5) >= 0 || rr.indexOf(6) >= 0) add(q); }); // 상대의 넉 반격
      var all = replies.length > 0 && f5.length < 2;
      if (f5.length >= 2) all = true;
      for (var j = 0; j < replies.length && all && f5.length < 2; j++) {
        var q = replies[j]; if (makesFive(q[0], q[1], o)) { all = false; break; }
        bd[q[1] * N + q[0]] = o; var ofp = fivePoints(o), w = null;
        if (ofp.length === 1) { var bx = ofp[0][0], by = ofp[0][1]; bd[by * N + bx] = p; w = fivePoints(o).length ? null : vct(p, depth - 1); bd[by * N + bx] = 0; }
        else if (!ofp.length) w = vct(p, depth - 1);
        bd[q[1] * N + q[0]] = 0; if (!w) all = false;
      }
      bd[y * N + x] = 0;
      if (all) return cs[i];
      if (budget < 0) return null;
    }
    return null;
  }
  function aiMove() {
    var dl = lvl();
    if (!hist.length) { put(6, 6, 2); return; }
    deadline = performance.now() + (lvl() === 2 ? 180 : 60);
    var AW = [0.8, 1, 1], DW = [0.55, 0.9, 0.92], NOISE = [2500, 80, 5];
    // 1) 바로 이기기  2) 상대 오목 막기 (쉬움은 가끔 놓침)
    var mine = fivePoints(2); if (mine.length) { put(mine[0][0], mine[0][1], 2); return; }
    var theirs = fivePoints(1); if (theirs.length && (dl > 0 || Math.random() < 0.85)) { put(theirs[0][0], theirs[0][1], 2); return; }
    // 3) 보통·어려움: 연속 넉으로 이기는 길
    if (dl > 0) { var v = vcfRun(2, dl === 2 ? 10 : 4); if (v) { put(v[0], v[1], 2); return; } }
    var list = cands(2).map(function (q) {
      return [cellScore(q[0], q[1], 2) * AW[dl] + cellScore(q[0], q[1], 1) * DW[dl] + Math.random() * NOISE[dl], q[0], q[1]];
    }).sort(function (a, b) { return b[0] - a[0]; });
    if (!list.length) { put(6, 6, 2); return; }
    // 4) 어려움: 상대에게 연속 넉 승리 길이 있으면, 그 길을 끊는 수(상위 후보 중)를 고름
    if (dl === 2 && vcfRun(1, 8, 400)) {
      for (var i = 0; i < Math.min(14, list.length); i++) {
        var x = list[i][1], y = list[i][2]; bd[y * N + x] = 2; var still = vcfRun(1, 8, 300); bd[y * N + x] = 0;
        if (!still) { put(x, y, 2); return; }
      }
    }
    // 5) 어려움: 열린 셋·넉으로 몰아붙여 이기는 길
    if (dl === 2) { budget = 400; var t = vct(2, 2); if (t) { put(t[0], t[1], 2); return; } }
    put(list[0][1], list[0][2], 2);
  }
  function put(x, y, p) {
    pend = null;
    bd[y * N + x] = p; moves++; hist.push([x, y]); lastMv = [x, y]; A.sfx('place', p === 1 ? 1.1 : 0.9); ev.push({ k: 'put', x: x, y: y, p: p }); fx.shake(1.5, 0.08);
    var w = five(x, y, p);
    if (w) { winLine = w; endT = 2.1; warn = null; if (p === 1 || duo()) { A.sfx('win'); ev.push({ k: 'win' }); if (!on3()) w.forEach(function (q) { fx.burst(GX + q[0] * CS, GY + q[1] * CS, '#ffd166', 10, 200, 0.5, 3); }); A.vibrate([20, 30, 40]); }
      else { A.sfx('wrong'); ev.push({ k: 'lose' }); if (!on3()) fx.flashIt('#c23a24', 0.3); if (undo > 0) { lostT = endT = 5; fx.text(GX + 6 * CS, GY + 6 * CS, '무르기로 살릴 수 있어요!', '#ffd9c9', 24); } }
      hud(); return; }
    if (moves >= N * N) { endT = 1.2; winLine = []; hud(); return; }
    // 모양이 만들어지면 짧게 알려 줌
    if (p === 1 || duo()) { var sh = shape(x, y, p), top = Math.max.apply(null, sh); if (top >= 4) { fx.text(GX + x * CS, Math.max(GY + 10, GY + y * CS - CS), top === 4 ? '열린 셋!' : top === 5 ? '넉!' : '열린 넉!', top === 4 ? '#fff' : '#ffd45e', top === 4 ? 18 : 24); if (top > 4) { A.sfx('combo', 1.1); ev.push({ k: 'four', x: x, y: y }); } } }
    turn = p === 1 ? 2 : 1; if (turn === 2 && !duo()) thinking = 0.55; else if (!duo() && lvl() === 0) { warn = fivePoints(2); if (!warn.length) warn = null; } hud();
  }
  function human(x, y) { if (S.state !== 'playing' || (turn !== 1 && !duo()) || endT > 0 || thinking > 0 || at(x, y) !== 0) return; put(x, y, duo() ? turn : 1); }
  // 칸이 손가락보다 작은 화면(휴대폰 세로)에서는 두 번에 나눠 놓음: 고르기(끌어서 옮길 수 있음) → 같은 자리나 '여기에 놓기'
  function small() { return !land && !!S && CS * (S.cssScale || 1) < 34; }
  function myTurn() { return S.state === 'playing' && (turn === 1 || duo()) && endT <= 0 && thinking <= 0; }
  function doUndo() {
    pend = null;
    if (duo()) { // 둘이서: 마지막 한 수만 되돌리고 그 사람 차례로
      if (S.state !== 'playing' || !hist.length || endT > 0) { A.sfx('wall'); return; }
      var u = hist.pop(); turn = bd[u[1] * N + u[0]]; bd[u[1] * N + u[0]] = 0; moves--; lastMv = hist[hist.length - 1] || null; A.sfx('slide', 0.8); hud(); return;
    }
    var save = lostT > 0 && endT > 0; // 졌을 때 5초 안에 무르면 이어서 둘 수 있음
    if (S.state !== 'playing' || undo <= 0 || hist.length < 2 || (!save && (turn !== 1 || endT > 0))) { A.sfx('wall'); return; }
    if (save) { endT = lostT = 0; winLine = null; turn = 1; A.sfx('power'); fx.text(GX + 6 * CS, GY + 6 * CS, '한 번 더!', '#ffd45e', 30); } warn = null; for (var k = 0; k < 2; k++) { var m = hist.pop(); bd[m[1] * N + m[0]] = 0; moves--; } undo--; score = Math.max(0, score - 30); lastMv = hist[hist.length - 1] || null; A.sfx('slide', 0.8); hud(); }
  function update(dt) {
    fx.update(dt); if (!on3()) ev.length = 0; if (lostT > 0) lostT -= dt;
    if (endT > 0) { endT -= dt; if (endT <= 0) {
      if (duo()) { var wp = winLine && winLine.length ? bd[winLine[0][1] * N + winLine[0][0]] : 0; if (wp) tally[wp - 1]++; hud();
        S.gameOver(0, [['흑 승', String(tally[0])], ['백 승', String(tally[1])], ['수', String(moves)]], { title: wp ? (wp === 1 ? '흑' : '백') + ' 승리!' : '무승부', kick: '2인 대결', win: true, noRecord: true }); return; }
      var meWon = winLine && winLine.length && bd[winLine[0][1] * N + winLine[0][0]] === 1;
      if (meWon) { wins++; var pts = Math.max(100, (200 - moves) * 3) * (lvl() + 1) + (wins - 1) * 50; score += pts; S.banner(wins + '연승!', wins % 3 === 0 && lvl() > diff ? '더 강한 상대: ' + RANK[lvl()] : '+' + A.fmt(pts)); newGame(); hud(); }
      else if (winLine && !winLine.length) { score += 50; newGame(); hud(); }
      else S.gameOver(score, [['연승', String(wins)], ['난이도', LV[diff]], ['마지막 상대', RANK[lvl()]]]);
    } return; }
    if (thinking > 0) { thinking -= dt; if (thinking <= 0 && turn === 2) aiMove(); }
  }
  /* 그림: 나뭇결 판(한 번 그려 크기만 맞춤), 그림자까지 미리 그린 바둑돌(칸 크기별), 어두운 다다미 배경 */
  var WOOD = A.sprite('gmwood', 600, 600, function (x) {
    var g = x.createLinearGradient(0, 0, 600, 600); g.addColorStop(0, '#e2b468'); g.addColorStop(1, '#b07a35'); x.fillStyle = g; x.fillRect(0, 0, 600, 600);
    for (var i = 0; i < 70; i++) { var yy = i * 9 + Math.random() * 6; x.strokeStyle = 'rgba(120,70,20,' + (0.05 + Math.random() * 0.12) + ')'; x.lineWidth = 1 + Math.random() * 2; x.beginPath(); x.moveTo(0, yy); for (var xx = 0; xx <= 600; xx += 40) x.lineTo(xx, yy + Math.sin(xx * 0.01 + i) * 6); x.stroke(); }
    x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(0, 0, 600, 140);
  });
  function stoneSpr(v, cs) {
    cs = Math.round(cs);
    return A.sprite('gms' + v + '_' + cs, cs + 8, cs + 8, function (x) {
      var cx = cs / 2 + 4, cy = cs / 2 + 4, r = cs * 0.45;
      x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.arc(cx + 1.5, cy + 2.5, r, 0, 7); x.fill();
      var gr = x.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r);
      if (v === 1) { gr.addColorStop(0, '#6a6a6a'); gr.addColorStop(1, '#0a0a0a'); } else { gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#c9c2b0'); }
      x.fillStyle = gr; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
      x.fillStyle = v === 1 ? 'rgba(255,255,255,.25)' : 'rgba(255,255,255,.8)'; x.beginPath(); x.ellipse(cx - r * 0.35, cy - r * 0.4, r * 0.25, r * 0.12, -0.6, 0, 7); x.fill();
    });
  }
  // 화면 크기(세로/가로)별로 따로 그림
  function matSpr() { return A.sprite('gmmat' + W + 'x' + H, W, H, function (x) {
    x.fillStyle = '#1a1206'; x.fillRect(0, 0, W, H);
    for (var yy = 0; yy < H; yy += 3) { x.fillStyle = 'rgba(255,220,150,' + (0.015 + Math.random() * 0.02) + ')'; x.fillRect(0, yy, W, 1); }
    x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = 6; for (var i = 1; i < 3; i++) { x.beginPath(); x.moveTo(0, i * H / 3); x.lineTo(W, i * H / 3); x.stroke(); }
    var v = x.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 640); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.5)'); x.fillStyle = v; x.fillRect(0, 0, W, H);
  }); }
  function render(c) {
    if (G3.draw(c, fx)) { ui(c); if (fx.pop) fx.pop(c, S); return; }
    var o = fx.offset(), t = S.time;
    c.save(); c.translate(o[0], o[1]);
    c.drawImage(matSpr(), -10, -10, W + 20, H + 20);
    var bs = 12 * CS + BP * 2;
    c.fillStyle = 'rgba(0,0,0,.5)'; A.rr(c, GX - BP + 4, GY - BP + 8, bs, bs, land ? 0 : 14); c.fill();
    c.save(); A.rr(c, GX - BP, GY - BP, bs, bs, land ? 0 : 14); c.clip(); c.drawImage(WOOD, GX - BP, GY - BP, bs, bs); c.restore();
    c.fillStyle = '#8a5a24'; c.fillRect(GX - BP, GY - BP + bs - 6, bs, 6);
    c.strokeStyle = 'rgba(60,35,10,.7)'; c.lineWidth = 1.2;
    for (var i = 0; i < N; i++) { c.beginPath(); c.moveTo(GX, GY + i * CS); c.lineTo(GX + 12 * CS, GY + i * CS); c.stroke(); c.beginPath(); c.moveTo(GX + i * CS, GY); c.lineTo(GX + i * CS, GY + 12 * CS); c.stroke(); }
    [[3, 3], [9, 3], [6, 6], [3, 9], [9, 9]].forEach(function (p) { c.fillStyle = 'rgba(60,35,10,.8)'; c.beginPath(); c.arc(GX + p[0] * CS, GY + p[1] * CS, CS * 0.1, 0, 7); c.fill(); });
    if (!bd) newGame();
    for (i = 0; i < N * N; i++) if (bd[i]) {
      var x = GX + (i % N) * CS, y = GY + Math.floor(i / N) * CS;
      c.drawImage(stoneSpr(bd[i], CS), x - CS / 2 - 4, y - CS / 2 - 4, CS + 8, CS + 8);
    }
    fx.draw(c); c.restore(); fx.drawFlash(c, W, H); ui(c); if (fx.pop) fx.pop(c, S);
  }
  // 3D 장면에 넘기는 상태
  var V = {};
  function view() { V.key = land + '|' + CS; V.land = land; V.CS = CS; V.GX = GX; V.GY = GY; V.BP = BP; V.bd = bd; V.win = winLine; V.last = lastMv; V.pend = pend && S && S.state === 'playing' ? pend : null; V.pc = duo() ? turn : 1; V.think = thinking > 0; V.turn = turn; V.ev = ev; V.fours = warn; return V; }
  function at3(x, y, z) { return on3() ? G3.mod.at(x, y, z) : { x: x, y: y }; }
  // 표시와 글자, 단추: 2D와 3D 위에 똑같이 그림
  function ui(c) {
    var t = S.time, H3 = CS * 0.45 * 0.62, q3; if (!bd) return;
    if (!land && A.topShade && S.state !== 'ready') A.topShade(c, W);
    if (warn && S.state === 'playing') warn.forEach(function (q) { c.strokeStyle = '#e0402f'; c.lineWidth = 4; c.beginPath(); c.arc(GX + q[0] * CS, GY + q[1] * CS, CS * (0.42 + 0.07 * Math.sin(t * 7)), 0, 7); c.stroke(); });
    if (lastMv && !on3()) { q3 = at3(GX + lastMv[0] * CS, GY + lastMv[1] * CS, H3); c.fillStyle = '#ff4d6d'; c.beginPath(); c.arc(q3.x, q3.y, CS * 0.11, 0, 7); c.fill(); }
    if (winLine && winLine.length && !on3()) { c.save(); c.lineCap = 'round'; var sorted = winLine.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }); c.beginPath(); c.moveTo(GX + sorted[0][0] * CS, GY + sorted[0][1] * CS); c.lineTo(GX + sorted[sorted.length - 1][0] * CS, GY + sorted[sorted.length - 1][1] * CS); c.strokeStyle = 'rgba(255,209,102,.35)'; c.lineWidth = 16; c.stroke(); c.strokeStyle = '#ffd166'; c.lineWidth = 6; c.stroke(); c.restore(); }
    if (kbd && S.state === 'playing') { c.strokeStyle = '#c2321e'; c.lineWidth = 3.5; c.strokeRect(GX + cur.x * CS - CS / 2 + 2, GY + cur.y * CS - CS / 2 + 2, CS - 4, CS - 4); }
    if (pend && S.state === 'playing') {
      var gx = GX + pend.x * CS, gy = GY + pend.y * CS;
      c.strokeStyle = 'rgba(200,30,60,.75)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(GX, gy); c.lineTo(GX + 12 * CS, gy); c.moveTo(gx, GY); c.lineTo(gx, GY + 12 * CS); c.stroke();
      if (!on3()) { c.globalAlpha = 0.7; c.drawImage(stoneSpr(duo() ? turn : 1, CS), gx - CS / 2 - 4, gy - CS / 2 - 4, CS + 8, CS + 8); c.globalAlpha = 1; }
      c.strokeStyle = '#ff4d6d'; c.lineWidth = 3; c.beginPath(); c.arc(gx, gy, CS * (0.6 + 0.06 * Math.sin(t * 8)), 0, 7); c.stroke();
    }
    if (land || (S.state !== 'playing' && S.state !== 'paused')) return;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    var msg = lostT > 0 && endT > 0 ? '무르기를 누르면 이어서 둘 수 있어요 ' + Math.ceil(endT) : pend ? '같은 자리를 한 번 더 누르면 놓습니다' : warn ? '빨간 자리를 막아야 해요!' : duo() ? (turn === 1 ? '흑 차례' : '백 차례') : turn === 1 ? '내 차례 (흑)' : RANK[lvl()] + '(백) 생각 중…';
    pill(c, W / 2, A.ui.INFO, msg);
    var bb = btns(), on = undo > 0 || duo(), hot = lostT > 0 && endT > 0;
    btn(c, bb[0], duo() ? '한 수 무르기' : '무르기 ' + (undo == null ? 3 : undo), hot ? 2 : on ? 1 : 0);
    if (bb[1]) btn(c, bb[1], '여기에 놓기', pend ? 2 : 0);
  }
  function pill(c, x, y, s) { c.font = '700 19px "Pretendard Variable",system-ui'; var w = c.measureText(s).width + 40; c.fillStyle = 'rgba(38,20,8,.82)'; A.rr(c, x - w / 2, y - 19, w, 38, 19); c.fill(); c.fillStyle = '#ffe9c4'; c.fillText(s, x, y + 1); }
  function btn(c, b, s, k) { // k: 0 못 누름 / 1 보통 / 2 강조
    var p = k === 2 ? 0.5 + 0.5 * Math.sin(S.time * 7) : 0;
    c.fillStyle = 'rgba(20,8,0,.4)'; A.rr(c, b[0], b[1] + 4, b[2], b[3], 16); c.fill();
    c.fillStyle = k === 2 ? 'rgb(' + Math.round(214 + 26 * p) + ',' + Math.round(150 + 30 * p) + ',60)' : k ? '#6e4526' : 'rgba(70,44,26,.75)'; A.rr(c, b[0], b[1], b[2], b[3], 16); c.fill(); c.strokeStyle = 'rgba(255,230,190,.45)'; c.lineWidth = 2; c.stroke();
    c.fillStyle = k === 2 ? '#2a1400' : k ? '#fff3dc' : 'rgba(255,240,215,.45)'; c.font = '700 18px "Pretendard Variable",system-ui'; c.fillText(s, b[0] + b[2] / 2, b[1] + b[3] / 2 + 1);
  }
  function btns() { return A.ui.row(small() ? 2 : 1); }
  function hud() {
    document.getElementById('hA').textContent = A.fmt(score); document.getElementById('hB').textContent = wins; document.getElementById('hC').textContent = moves; document.getElementById('hMult').textContent = '상대 ' + RANK[lvl()];
    if (duo()) { document.getElementById('hA').textContent = tally[0] + ' : ' + tally[1]; document.getElementById('hB').textContent = tally[0] + tally[1] + 1; document.getElementById('hMult').textContent = '2인'; }
    if (!pEl.turn) return;
    var me = turn === 1, play = S && S.state === 'playing', two = duo();
    pEl.stone.className = 'gp-stone' + (me ? '' : ' w');
    pEl.turn.textContent = !play ? (two ? '둘이서: 흑이 먼저' : '나는 흑, 먼저 둡니다') : lostT > 0 && endT > 0 ? '무르면 이어서 둘 수 있어요' : endT > 0 ? '판이 끝났어요' : two ? (me ? '흑 차례' : '백 차례') : me ? '내 차례 (흑)' : RANK[lvl()] + ' 차례 (백)';
    pEl.sub.textContent = !play ? '시작하기를 누르세요' : endT > 0 ? '잠시 후 결과' : me || two ? '빈 자리를 눌러 돌을 놓으세요' : '생각하는 중…';
    pEl.score.textContent = two ? tally[0] + ' : ' + tally[1] : A.fmt(score || 0); pEl.win.textContent = two ? tally[0] + tally[1] + 1 : wins || 0;
    pEl.scoreL.textContent = two ? '흑 : 백 승' : 'SCORE'; pEl.winL.textContent = two ? '판' : '연승'; pEl.move.textContent = moves || 0; pEl.undo.textContent = two ? '∞' : undo == null ? 3 : undo;
    pEl.undoBtn.disabled = two ? !play || !hist.length || endT > 0 : !play || !(undo > 0) || hist.length < 2 || !(lostT > 0 && endT > 0) && (turn !== 1 || endT > 0);
  }
  function cellAt(p) { var x = Math.round((p.x - GX) / CS), y = Math.round((p.y - GY) / CS); return x >= 0 && y >= 0 && x < N && y < N ? { x: x, y: y } : null; }
  var stage = document.getElementById('stage'), aimId = null;
  stage.addEventListener('pointerdown', function (e) {
    if (S.state !== 'playing') return; kbd = false; var p = S.toLocal(e);
    if (!land) { var bb = btns(); if (A.ui.hit(p, bb[0])) { doUndo(); return; } if (bb[1] && A.ui.hit(p, bb[1])) { if (pend && myTurn()) human(pend.x, pend.y); return; } }
    var q = cellAt(p); if (!q) return;
    if (!small()) { human(q.x, q.y); return; }
    if (pend && pend.x === q.x && pend.y === q.y) { if (myTurn()) human(q.x, q.y); return; }
    if (myTurn() && at(q.x, q.y) === 0) { pend = q; aimId = e.pointerId; A.sfx('tick', 1.6); }
  });
  stage.addEventListener('pointermove', function (e) {
    if (aimId !== e.pointerId || !pend) return; var q = cellAt(S.toLocal(e));
    if (q && at(q.x, q.y) === 0 && (q.x !== pend.x || q.y !== pend.y)) { pend = q; A.sfx('tick', 1.6); }
  });
  function aimEnd(e) { if (aimId === e.pointerId) aimId = null; }
  window.addEventListener('pointerup', aimEnd); window.addEventListener('pointercancel', aimEnd);
  var dbtns = document.querySelectorAll('[data-diff]');
  function pd() { dbtns.forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-diff') === diff); }); }
  dbtns.forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); diff = +b.getAttribute('data-diff'); A.set('neowa_gomoku_diff', diff); A.sfx('click'); pd(); }); }); pd();
  var pEl = {}, S = null;
  S = new A.Shell({ id: 'gomoku', W: W, H: H, land: [780, 720], bloom: 0, onResize: geo, reset: reset, update: update, idle: function (dt) { fx.update(dt); }, render: render,
    keydown: function (e) { kbd = true; pend = null; var k = e.key;
      if (k === 'ArrowLeft' || k === 'a') cur.x = Math.max(0, cur.x - 1); if (k === 'ArrowRight' || k === 'd') cur.x = Math.min(N - 1, cur.x + 1); if (k === 'ArrowUp' || k === 'w') cur.y = Math.max(0, cur.y - 1); if (k === 'ArrowDown' || k === 's') cur.y = Math.min(N - 1, cur.y + 1);
      if ((k === ' ' || k === 'Enter') && !e.repeat) human(cur.x, cur.y); if (k === 'u' || k === 'U') doUndo(); } });
  // 가로 화면 오른쪽 패널: 차례·점수·큰 무르기 버튼 (점수판이 패널에 있으니 게임판 위 점수판은 가로에서 숨김)
  document.querySelector('.g-hud').setAttribute('data-land-hide', '');
  S.panelSlot.innerHTML = '<div class="g-card gp-turn"><i class="gp-stone" id="pkStone"></i><div><b id="pkTurn"></b><span id="pkSub"></span></div></div>' +
    '<div class="g-card gp-stats"><div><span id="pkScoreL">SCORE</span><b id="pkScore">0</b></div><div><span id="pkWinL">연승</span><b id="pkWin">0</b></div><div><span>수</span><b id="pkMove">0</b></div></div>' +
    '<button class="gp-btn main" id="pkUndo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/></svg>한 수 무르기 <span class="cnt" id="pkUndoN">3</span></button>';
  pEl = { stone: document.getElementById('pkStone'), turn: document.getElementById('pkTurn'), sub: document.getElementById('pkSub'), score: document.getElementById('pkScore'), win: document.getElementById('pkWin'), move: document.getElementById('pkMove'), undo: document.getElementById('pkUndoN'), undoBtn: document.getElementById('pkUndo'), scoreL: document.getElementById('pkScoreL'), winL: document.getElementById('pkWinL') };
  pEl.undoBtn.addEventListener('click', doUndo);
  // 시작·종료·일시정지 때 패널 글자도 바뀌도록
  new MutationObserver(function () { if (bd) hud(); }).observe(document.body, { attributes: true, attributeFilter: ['data-state'] });
  if (!bd) newGame(); hud();
})();
