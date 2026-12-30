(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960, land = false;
  var fx = new A.FX();
  // 3D 그림 (assets/arcade/3d/dots.js). 켜지지 않으면 아래 2D 그림으로 그대로 할 수 있음
  var G3 = { draw: function () { return false; } }, ev = [];
  (function () { var s = document.createElement('script'); s.src = '../assets/arcade/3d/tablekit.js?v=6'; s.onload = function () { A.popText(fx); A.table3D('dots', view, function (h) { G3 = h; }, 1); }; document.head.appendChild(s); })();
  function on3() { return !!G3.on; }
  var BLUE = '#2f7fc4', RED = '#d8453a', run = 0, runWho = 0, first = 1; // run = 한 차례에 이어서 닫은 상자, first = 이번 판을 먼저 시작한 쪽
  // 둘이서 모드: 파랑(P1)·빨강(P2)이 번갈아 선을 그음. tally = [P1 승, P2 승]
  var duo = A.duo('dots', { solo: ['SCORE', 'ME : CPU', 'WIN'], duo: ['P1 : P2 승', '상자', '판'] }, function () { if (S) hud(); }), tally = [0, 0];
  var diff = +A.get('neowa_dots_diff', '1') || 0, B, SP, GX, GY, hL, vL, owner, turn, me, cpu, wins, score, thinking, endT, curL = { t: 'h', i: 0 }, kbd = false, lastLine = null;
  function setup() {
    B = [4, 5, 6][diff]; geo();
    hL = []; vL = []; owner = []; for (var i = 0; i < (B + 1) * B; i++) { hL.push(0); vL.push(0); } for (i = 0; i < B * B; i++) owner.push(0);
    ev.push({ k: 'new' }); run = 0; turn = 1; me = 0; cpu = 0; thinking = 0; endT = 0; lastLine = null; curL = { t: 'h', i: 0 };
  }
  // 판 위치: 세로 540x960, 가로 화면은 720x720 정사각형(판이 훨씬 커짐)
  function geo() { if (!B) return; SP = Math.floor((land ? 600 : 484) / B); GX = (W - B * SP) / 2; GY = land ? 84 + (612 - B * SP) / 2 : A.ui.MID - B * SP / 2; }
  // 선 목록: {t:'h'|'v', i}
  function allLines() { var r = []; for (var i = 0; i < hL.length; i++) if (!hL[i]) r.push({ t: 'h', i: i }); for (i = 0; i < vL.length; i++) if (!vL[i]) r.push({ t: 'v', i: i }); return r; }
  function sides(bx, by, H_, V_) { return (H_[by * B + bx] ? 1 : 0) + (H_[(by + 1) * B + bx] ? 1 : 0) + (V_[by * (B + 1) + bx] ? 1 : 0) + (V_[by * (B + 1) + bx + 1] ? 1 : 0); }
  function boxesOf(l) { // 이 선이 닿는 상자들
    if (l.t === 'h') { var y = Math.floor(l.i / B), x = l.i % B, r = []; if (y > 0) r.push([x, y - 1]); if (y < B) r.push([x, y]); return r; }
    var yy = Math.floor(l.i / (B + 1)), xx = l.i % (B + 1), r2 = []; if (xx > 0) r2.push([xx - 1, yy]); if (xx < B) r2.push([xx, yy]); return r2;
  }
  function place(l, who) {
    (l.t === 'h' ? hL : vL)[l.i] = who; lastLine = l;
    var closed = 0; boxesOf(l).forEach(function (b) { if (sides(b[0], b[1], hL, vL) === 4 && !owner[b[1] * B + b[0]]) { owner[b[1] * B + b[0]] = who; closed++; ev.push({ k: 'box', i: b[1] * B + b[0], who: who, n: run + closed }); if (!on3()) fx.burst(GX + (b[0] + 0.5) * SP, GY + (b[1] + 0.5) * SP, who === 1 ? BLUE : RED, 14, 220, 0.4, 3); } });
    ev.push({ k: 'line', t: l.t, i: l.i, who: who }); if (runWho !== who) run = 0; runWho = who; run = closed ? run + closed : 0;
    if (run >= 2) { var mc = lc(l); fx.text(GX + mc[0] * SP, GY + mc[1] * SP, '연속 ' + run + '칸!', who === 1 ? '#e4f3ff' : '#ffe1da', 20 + Math.min(14, run * 2)); }
    if (who === 1) me += closed; else cpu += closed;
    A.sfx(closed ? 'match' : 'place', (who === 1 ? 1.2 : 0.9) + (closed > 1 ? 0.2 : 0) + Math.min(0.6, Math.max(0, run - 1) * 0.08));
    if (!allLines().length) { endT = 1.8; ev.push({ k: 'end', who: me > cpu ? 1 : me < cpu ? 2 : 0 }); return; }
    if (!closed) turn = who === 1 ? 2 : 1;
    if (turn === 2 && !duo()) thinking = closed && who === 2 ? 0.25 : 0.45;
    hud();
  }
  function simCount(l) { var c = 0; boxesOf(l).forEach(function (b) { var s = sides(b[0], b[1], hL, vL); if (s === 3) c++; }); return c; }
  function danger(l) { var d = 0; boxesOf(l).forEach(function (b) { if (sides(b[0], b[1], hL, vL) === 2) d++; }); return d; }
  function chainGift(l) { // 이 선을 그으면 상대가 연달아 가져갈 상자 수(대략)
    var Hc = hL.slice(), Vc = vL.slice(); (l.t === 'h' ? Hc : Vc)[l.i] = 2; var n = 0, again = true;
    while (again) { again = false; for (var by = 0; by < B; by++) for (var bx = 0; bx < B; bx++) if (sides(bx, by, Hc, Vc) === 3) { // 닫기
      if (!Hc[by * B + bx]) Hc[by * B + bx] = 1; else if (!Hc[(by + 1) * B + bx]) Hc[(by + 1) * B + bx] = 1; else if (!Vc[by * (B + 1) + bx]) Vc[by * (B + 1) + bx] = 1; else Vc[by * (B + 1) + bx + 1] = 1; n++; again = true; } }
    return n;
  }
  function lineArr(l, Hc, Vc) { return l.t === 'h' ? Hc : Vc; }
  function missingOf(bx, by, Hc, Vc) { // 상자의 빈 변 목록
    var r = []; if (!Hc[by * B + bx]) r.push({ t: 'h', i: by * B + bx }); if (!Hc[(by + 1) * B + bx]) r.push({ t: 'h', i: (by + 1) * B + bx });
    if (!Vc[by * (B + 1) + bx]) r.push({ t: 'v', i: by * (B + 1) + bx }); if (!Vc[by * (B + 1) + bx + 1]) r.push({ t: 'v', i: by * (B + 1) + bx + 1 }); return r; }
  function threeSided(Hc, Vc) { var r = []; for (var by = 0; by < B; by++) for (var bx = 0; bx < B; bx++) if (sides(bx, by, Hc, Vc) === 3) r.push([bx, by]); return r; }
  // 어려움 전용 '두 칸 양보(더블 딜)': 마지막 사슬의 끝 2칸을 일부러 남겨 주고, 다음 긴 사슬의 주도권을 지킴
  function doubleDeal() {
    var t3 = threeSided(hL, vL); if (t3.length !== 1) return null;
    var c = t3[0], ln = missingOf(c[0], c[1], hL, vL)[0], nb = boxesOf(ln).filter(function (b) { return b[0] !== c[0] || b[1] !== c[1]; })[0];
    if (!nb || sides(nb[0], nb[1], hL, vL) !== 2) return null;
    var far = missingOf(nb[0], nb[1], hL, vL).filter(function (l) { return l.t !== ln.t || l.i !== ln.i; })[0]; if (!far) return null;
    // far 선을 그어도 다른 상자가 3변이 되지 않아야 함 (= 사슬이 정확히 2칸 남음)
    var Hc = hL.slice(), Vc = vL.slice(); lineArr(far, Hc, Vc)[far.i] = 2;
    var after = threeSided(Hc, Vc); if (after.length !== 2) return null;
    // 두 칸을 다 먹고 난 판에서: 안전한 선이 없고, 남은 사슬 중 3칸 이상짜리가 있으면 양보가 이득
    lineArr(ln, Hc, Vc)[ln.i] = 2; var Hs = hL, Vs = vL; hL = Hc; vL = Vc; // 두 칸을 다 먹은 뒤의 판으로 잠시 바꿔서 계산
    var rest = allLines(), safe = rest.some(function (l) { return danger(l) === 0; }), longest = 0;
    if (!safe) rest.forEach(function (l) { longest = Math.max(longest, chainGift(l)); });
    hL = Hs; vL = Vs;
    return !safe && longest >= 3 ? far : null;
  }
  function aiMove() {
    var lines = allLines(); if (!lines.length) return;
    var take = lines.filter(function (l) { return simCount(l) > 0; });
    if (take.length && diff === 2) { var dd = doubleDeal(); if (dd) return place(dd, 2); }
    if (take.length && (diff > 0 || Math.random() < 0.6)) return place(A.pick(take), 2);
    var safe = lines.filter(function (l) { return danger(l) === 0; });
    if (safe.length && (diff > 0 || Math.random() < 0.5)) return place(A.pick(safe), 2);
    if (diff === 2 || (diff === 1 && Math.random() < 0.6)) { var best = null, bv = 1e9; lines.forEach(function (l) { var g = chainGift(l) + Math.random() * 0.1; if (g < bv) { bv = g; best = l; } }); return place(best, 2); }
    place(A.pick(lines), 2);
  }
  var boxesTot = 0;
  // 첫 플레이 안내: 처음 한 번만 판 위에 짧은 안내를 띄우고, 첫 올바른 행동을 하면 사라짐 (neowa_dots_tut = 1)
  var tut = A.get('neowa_dots_tut', '0') !== '1';
  function tutDone() { if (tut) { tut = false; A.set('neowa_dots_tut', '1'); } }
  function isTouch() { return document.body.classList.contains('touch'); }
  function tutBox(c, x, y, txt, size, tx, ty) { // 글 상자 + (tx, ty)에 깜빡이는 손가락 원
    c.save(); c.font = '700 ' + size + 'px "Pretendard Variable",system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle';
    var w = c.measureText(txt).width + size * 1.6; c.fillStyle = 'rgba(0,0,0,.78)'; A.rr(c, x - w / 2, y - size, w, size * 2, size * 0.7); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5; c.stroke(); c.fillStyle = '#fff'; c.fillText(txt, x, y + 1);
    if (tx != null) { var k = (S.time * 1.6) % 1; c.strokeStyle = 'rgba(255,255,255,' + (1 - k) + ')'; c.lineWidth = 3; c.beginPath(); c.arc(tx, ty, 10 + k * 26, 0, 7); c.stroke(); c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(tx, ty, 8, 0, 7); c.fill(); }
    c.restore(); }
  // 혼자 할 때는 판마다 먼저 두는 쪽을 번갈아 함
  function next() { setup(); first = 3 - first; if (first === 2) { turn = 2; thinking = 1.3; } }
  function reset() { first = 1; wins = 0; score = 0; boxesTot = 0; setup(); fx.clear(); hud(); }
  function lineAt(p) {
    var best = null, bd = SP * 0.35;
    for (var i = 0; i < hL.length; i++) { var y = Math.floor(i / B), x = i % B, cx = GX + (x + 0.5) * SP, cy = GY + y * SP, d = Math.hypot((p.x - cx) * 0.6, p.y - cy); if (Math.abs(p.x - cx) < SP / 2 && d < bd) { bd = d; best = { t: 'h', i: i }; } }
    for (i = 0; i < vL.length; i++) { var yy = Math.floor(i / (B + 1)), xx = i % (B + 1), cx2 = GX + xx * SP, cy2 = GY + (yy + 0.5) * SP, d2 = Math.hypot(p.x - cx2, (p.y - cy2) * 0.6); if (Math.abs(p.y - cy2) < SP / 2 && d2 < bd) { bd = d2; best = { t: 'v', i: i }; } }
    return best;
  }
  // 키보드 커서: 방향키로 가장 가까운 이웃 선으로 이동 (그은 선도 지나갈 수 있음)
  function lc(l) { return l.t === 'h' ? [l.i % B + 0.5, Math.floor(l.i / B)] : [l.i % (B + 1), Math.floor(l.i / (B + 1)) + 0.5]; }
  function moveCur(dx, dy) {
    if (!curL || (curL.t === 'h' ? curL.i >= hL.length : curL.i >= vL.length)) curL = { t: 'h', i: 0 };
    var c0 = lc(curL), best = null, bv = 1e9, all = [], i;
    for (i = 0; i < hL.length; i++) all.push({ t: 'h', i: i }); for (i = 0; i < vL.length; i++) all.push({ t: 'v', i: i });
    all.forEach(function (l) { var c1 = lc(l), ax = (c1[0] - c0[0]) * dx + (c1[1] - c0[1]) * dy, px = Math.abs((c1[0] - c0[0]) * dy) + Math.abs((c1[1] - c0[1]) * dx); if (ax <= 0.1) return; var v = ax + px * 2.2; if (v < bv) { bv = v; best = l; } });
    if (best) { curL = best; A.sfx('tick', 1.6); }
  }
  function humanPlace(l) { if (!l || (turn !== 1 && !duo()) || thinking > 0 || endT > 0 || S.state !== 'playing') return; if ((l.t === 'h' ? hL : vL)[l.i]) { A.sfx('wall'); return; } tutDone(); place(l, duo() ? turn : 1); }
  function update(dt) {
    fx.update(dt); if (!on3()) ev.length = 0;
    if (endT > 0) { endT -= dt; if (endT <= 0) {
      if (duo()) { var wp = me > cpu ? 1 : cpu > me ? 2 : 0; if (wp) tally[wp - 1]++; A.sfx('win'); hud();
        S.gameOver(0, [['P1 승', String(tally[0])], ['P2 승', String(tally[1])], ['상자', me + ' : ' + cpu]], { title: wp ? 'P' + wp + ' 승리!' : '무승부', kick: '2인 대결', win: true, noRecord: true }); return; }
      boxesTot += me;
      if (me > cpu) { wins++; var pts = (me - cpu) * 20 * (diff + 1) + 100 * (diff + 1); score += pts; S.banner('승리 ' + me + ' : ' + cpu, '+' + pts + ' · 다음 판은 ' + (first === 1 ? '컴퓨터' : '내') + '가 먼저'); A.sfx('win'); next(); hud(); }
      else if (me === cpu) { score += 50; S.banner('무승부', '+50'); next(); hud(); }
      else S.gameOver(score, [['이긴 판', String(wins)], ['마지막', me + ' : ' + cpu], ['모은 상자', String(boxesTot)]]);
    } return; }
    if (thinking > 0) { thinking -= dt; if (thinking <= 0 && turn === 2) aiMove(); }
  }
  // 3D 장면에 넘기는 상태
  var V = { BLUE: BLUE, RED: RED };
  function view() { V.key = [land, B, SP].join(); V.land = land; V.B = B; V.SP = SP; V.GX = GX; V.GY = GY; V.hL = hL; V.vL = vL; V.owner = owner; V.last = lastLine; V.ev = ev; return V; }
  function at3(x, y, z) { return on3() ? G3.mod.at(x, y, z) : { x: x, y: y }; }
  function flower2(c, x, y, r, col) { c.fillStyle = col; for (var k = 0; k < 5; k++) { var a = k * 1.2566; c.beginPath(); c.arc(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.48, 0, 7); c.fill(); } c.fillStyle = '#f6d254'; c.beginPath(); c.arc(x, y, r * 0.36, 0, 7); c.fill(); }
  function ends(l) { return l.t === 'h' ? [GX + (l.i % B) * SP, GY + Math.floor(l.i / B) * SP, GX + (l.i % B + 1) * SP, GY + Math.floor(l.i / B) * SP] : [GX + (l.i % (B + 1)) * SP, GY + Math.floor(l.i / (B + 1)) * SP, GX + (l.i % (B + 1)) * SP, GY + (Math.floor(l.i / (B + 1)) + 1) * SP]; }
  function render(c) {
    if (!hL) setup();
    if (G3.draw(c, fx)) { ui(c); if (fx.pop) fx.pop(c, S); return; }
    var o = fx.offset(), i, L = B * SP;
    c.save(); c.translate(o[0], o[1]);
    c.fillStyle = '#8dbb62'; c.fillRect(-10, -10, W + 20, H + 20);
    for (i = 0; i < owner.length; i++) { var x = GX + (i % B) * SP, y = GY + Math.floor(i / B) * SP; c.fillStyle = owner[i] === 1 ? '#bcdcf2' : owner[i] === 2 ? '#f6c9c0' : '#b08459'; A.rr(c, x + 7, y + 7, SP - 14, SP - 14, 10); c.fill(); if (owner[i]) [[0.3, 0.32], [0.68, 0.3], [0.5, 0.52], [0.3, 0.72], [0.7, 0.72]].forEach(function (q) { flower2(c, x + q[0] * SP, y + q[1] * SP, SP * 0.12, owner[i] === 1 ? BLUE : RED); }); }
    c.lineCap = 'round';
    function line(l, v) { var e = ends(l), last = lastLine && lastLine.t === l.t && lastLine.i === l.i; if (last) { c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 18; c.beginPath(); c.moveTo(e[0], e[1]); c.lineTo(e[2], e[3]); c.stroke(); } c.strokeStyle = v === 1 ? BLUE : v === 2 ? RED : 'rgba(255,255,255,.35)'; c.lineWidth = v ? 10 : 3; c.beginPath(); c.moveTo(e[0], e[1]); c.lineTo(e[2], e[3]); c.stroke(); }
    for (i = 0; i < hL.length; i++) line({ t: 'h', i: i }, hL[i]); for (i = 0; i < vL.length; i++) line({ t: 'v', i: i }, vL[i]);
    for (var yy = 0; yy <= B; yy++) for (var xx = 0; xx <= B; xx++) { c.fillStyle = '#6b4526'; c.beginPath(); c.arc(GX + xx * SP, GY + yy * SP, 9, 0, 7); c.fill(); c.fillStyle = '#d6a871'; c.beginPath(); c.arc(GX + xx * SP - 1, GY + yy * SP - 2, 6, 0, 7); c.fill(); }
    fx.draw(c); c.restore(); fx.drawFlash(c, W, H); ui(c); if (fx.pop) fx.pop(c, S);
  }
  // 표시와 글자: 2D와 3D 위에 똑같이 그림
  function ui(c) {
    var t = S.time, play = S.state === 'playing', i;
    if (!land && A.topShade && S.state !== 'ready') A.topShade(c, W, '26,44,14');
    c.textAlign = 'center'; c.textBaseline = 'middle';
    // 쉬움: 상대에게 밭을 내주게 되는 자리를 주황 점으로 알려 줌
    if (diff === 0 && !duo() && play && turn === 1 && !(endT > 0)) allLines().forEach(function (l) { if (!simCount(l) && danger(l)) { var m = lc(l), p = at3(GX + m[0] * SP, GY + m[1] * SP, 4); c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(p.x, p.y, 6.5, 0, 7); c.fill(); c.fillStyle = '#e8791e'; c.beginPath(); c.arc(p.x, p.y, 4.5, 0, 7); c.fill(); } });
    if (kbd && play && curL) { var e = ends(curL), used = (curL.t === 'h' ? hL : vL)[curL.i]; c.lineCap = 'round'; c.globalAlpha = 0.7 + Math.sin(t * 8) * 0.3; c.strokeStyle = '#fff'; c.lineWidth = used ? 6 : 15; c.beginPath(); c.moveTo(e[0], e[1]); c.lineTo(e[2], e[3]); c.stroke(); c.strokeStyle = used ? '#8a8a8a' : duo() && turn === 2 ? RED : BLUE; c.lineWidth = used ? 3 : 9; c.stroke(); c.globalAlpha = 1; c.lineCap = 'butt'; }
    if (S.state === 'ready') return;
    // 차례
    var ty = land ? 40 : 118, msg = !play && S.state !== 'paused' ? '' : endT > 0 ? '밭이 모두 찼어요' : duo() ? (turn === 1 ? 'P1 (파랑) 차례' : 'P2 (빨강) 차례') : turn === 1 ? (run > 0 && runWho === 1 ? '한 번 더!' : '내 차례') : '컴퓨터 생각 중…';
    if (msg) { c.font = '800 ' + (land ? 22 : 19) + 'px "Pretendard Variable",system-ui'; var w = c.measureText(msg).width + 56; c.fillStyle = turn === 1 ? 'rgba(28,84,138,.94)' : 'rgba(160,44,34,.94)'; A.rr(c, W / 2 - w / 2, ty - 20, w, 40, 20); c.fill(); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2; c.stroke(); c.fillStyle = '#fff'; c.fillText(msg, W / 2, ty + 1); }
    // 세로 화면 아래: 꽃밭 수 막대
    if (!land) { var by = GY + B * SP + 60, bw = 420, bx = W / 2 - bw / 2, all = B * B; c.fillStyle = 'rgba(40,30,16,.82)'; A.rr(c, bx - 10, by - 24, bw + 20, 48, 24); c.fill(); c.fillStyle = 'rgba(255,255,255,.14)'; A.rr(c, bx, by - 14, bw, 28, 14); c.fill();
      if (me) { c.fillStyle = BLUE; A.rr(c, bx, by - 14, Math.max(28, bw * me / all), 28, 14); c.fill(); } if (cpu) { var rw = Math.max(28, bw * cpu / all); c.fillStyle = RED; A.rr(c, bx + bw - rw, by - 14, rw, 28, 14); c.fill(); }
      c.strokeStyle = 'rgba(255,240,200,.8)'; c.lineWidth = 2; c.beginPath(); c.moveTo(W / 2, by - 17); c.lineTo(W / 2, by + 17); c.stroke(); c.fillStyle = '#fff'; c.font = '800 16px "Pretendard Variable",system-ui'; c.textAlign = 'left'; c.fillText((duo() ? 'P1 ' : '나 ') + me, bx + 12, by + 1); c.textAlign = 'right'; c.fillText(cpu + (duo() ? ' P2' : ' 컴퓨터'), bx + bw - 12, by + 1); c.textAlign = 'center'; }
    if (tut && play && turn === 1 && !thinking) { var tl = { t: 'h', i: Math.floor(B / 2) }, tp = lc(tl);
      tutBox(c, W / 2, GY + B * SP / 2, isTouch() ? '두 말뚝 사이를 탭하면 울타리가 서요' : '두 말뚝 사이 클릭 · 방향키 + Space', land ? 24 : 20, hL[tl.i] ? null : GX + tp[0] * SP, GY + tp[1] * SP); }
  }
  function hud() { document.getElementById('hA').textContent = A.fmt(score); document.getElementById('hB').textContent = me + ' : ' + cpu; document.getElementById('hC').textContent = wins; document.getElementById('hMult').textContent = ['쉬움', '보통', '어려움'][diff];
    if (duo()) { document.getElementById('hA').textContent = tally[0] + ' : ' + tally[1]; document.getElementById('hC').textContent = tally[0] + tally[1] + 1; document.getElementById('hMult').textContent = '2인'; } }
  document.getElementById('stage').addEventListener('pointerdown', function (e) { if (S.state !== 'playing') return; kbd = false; humanPlace(lineAt(S.toLocal(e))); });
  var dbtns = document.querySelectorAll('[data-diff]');
  function pd() { dbtns.forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-diff') === diff); }); }
  dbtns.forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); diff = +b.getAttribute('data-diff'); A.set('neowa_dots_diff', diff); A.sfx('click'); pd(); hL = null; }); }); pd();
  var S = null; S = new A.Shell({ id: 'dots', W: W, H: H, land: [800, 720], bloom: 0, onResize: function (sh) { land = !!sh.land; W = sh.W; H = sh.H; geo(); }, reset: reset, update: update, idle: function (dt) { fx.update(dt); }, render: render,
    keydown: function (e) { kbd = true; var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (k === 'ArrowRight' || k === 'd') moveCur(1, 0); if (k === 'ArrowLeft' || k === 'a') moveCur(-1, 0); if (k === 'ArrowDown' || k === 's') moveCur(0, 1); if (k === 'ArrowUp' || k === 'w') moveCur(0, -1);
      if ((k === ' ' || k === 'Enter') && !e.repeat) humanPlace(curL); } });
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
