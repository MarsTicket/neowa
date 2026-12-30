(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960, CW = 70, CH = 98, GAP = (540 - 7 * 70) / 8, TY = 250, TOPY = 120;
  var SUITS = ['♠', '♥', '♦', '♣'], SUITNAME = ['스페이드', '하트', '다이아', '클로버'], RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  var fx = new A.FX();
  // 3D 그림 (assets/arcade/3d/solitaire.js). 켜지지 않으면 아래 2D 그림으로 그대로 할 수 있음
  var G3 = { draw: function () { return false; } }, ev = [];
  (function () { var s = document.createElement('script'); s.src = '../assets/arcade/3d/tablekit.js?v=6'; s.onload = function () { A.popText(fx); A.table3D('solitaire', view, function (h) { G3 = h; }, 1); }; document.head.appendChild(s); })();
  function on3() { return !!G3.on; }
  // 모으기 연속: 4초 안에 이어서 올리면 점수와 소리가 올라감. 이긴 판 수와 가장 빠른 시간은 새 키 neowa_solitaire_wins / _best
  var chain = 0, chainT = 0, wins = A.getInt('neowa_solitaire_wins'), bestT = A.getInt('neowa_solitaire_best'), dealN = 0, dealT = 0;
  // 판 고르기: 0 무작위 판, 1 오늘의 판(날짜 시드로 누구나 같은 배치). 새 키 neowa_solitaire_diff
  var diff = +A.get('neowa_solitaire_diff', '0') || 0;
  function today() { var d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
  function seeded(a) { return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // 자동 이동: 기본 꺼짐. 켜면 탭/클릭·W·1~7키가 카드를 알아서 옮긴다. 꺼져 있어도 기초 더미로 갈 수 있는 카드는 탭/클릭·W·1~7키로 바로 보낼 수 있다. 새 키 neowa_solitaire_automove
  var autoMoveOn = A.getInt('neowa_solitaire_automove', 0) === 1;
  var tut = A.get('neowa_solitaire_tut', '') !== '1'; // 첫 판 안내
  var st, score, moves, time, hist, drag = null, winT, auto, flyers = [], hintT = 0, hintMv = null, quitT = 0, hintsUsed = 0;
  // 화면 배치: 세로 540x960 (위 줄: 덱·넘긴 카드·모으기 4칸) / 가로 960x640 (왼쪽: 덱·넘긴 카드·점수, 가운데: 바닥 7줄, 오른쪽: 모으기 4칸)
  var land = false;
  function geo(sh) {
    land = !!sh.land; W = sh.W; H = sh.H;
    if (land) { CW = 84; CH = 118; TY = 20; } else { CW = 70; CH = 98; TY = 250; }
  }
  function px(i) { return land ? 150 + i * 94 : GAP + i * (CW + GAP); }
  function stockXY() { return land ? [20, 20] : [px(0), TOPY]; }
  function wasteXY() { return land ? [20, 154] : [px(1), TOPY]; }
  function foundXY(f) { return land ? [856, 20 + f * 128] : [px(3 + f), TOPY]; }
  function wasteTopX() { return wasteXY()[0] + (Math.min(3, st.waste.length) - 1) * 14; }
  // 펼친 카드 간격: 가로 화면은 판 높이에 맞춰 줄여서 긴 줄도 화면 안에 들어오게
  function upGap(col) {
    var downs = 0; for (var i = 0; i < col.length; i++) if (!col[i].up) downs++;
    var ups = col.length - downs; return ups > 1 ? Math.max(14, Math.min(land ? 34 : 37, (land ? H - 16 - TY - CH - downs * 16 : 838 - TY - CH - downs * 13) / (ups - 1))) : 34;
  }
  function inBox(p, xy, w, h) { return p.x >= xy[0] && p.x <= xy[0] + w && p.y >= xy[1] && p.y <= xy[1] + h; }
  function red(c) { return c.s === 1 || c.s === 2; }
  function deal() {
    var deck = []; for (var s = 0; s < 4; s++) for (var r = 0; r < 13; r++) deck.push({ s: s, r: r, up: false });
    var rnd = diff === 1 && S ? seeded(today() * 13 + 3) : Math.random;
    for (var i = deck.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = deck[i]; deck[i] = deck[j]; deck[j] = t; }
    st = { stock: [], waste: [], found: [[], [], [], []], tab: [[], [], [], [], [], [], []] };
    for (var c = 0; c < 7; c++) for (var k = 0; k <= c; k++) { var cd = deck.pop(); cd.up = k === c; st.tab[c].push(cd); }
    st.stock = deck;
  }
  function snap() { hist.push(JSON.stringify({ st: st, score: score })); if (hist.length > 60) hist.shift(); }
  function undo() { if (!hist.length) { A.sfx('wall'); return; } var h = JSON.parse(hist.pop()); st = h.st; hintMv = null; hintT = 0; score = Math.max(0, h.score - 5); A.sfx('slide', 0.8); hud(); }
  function reset() { deal(); ev.length = 0; ev.push({ k: 'deal' }); chain = chainT = 0; dealN = 7; dealT = 0; score = 0; moves = 0; time = 0; hist = []; drag = null; winT = 0; auto = false; flyers = []; hintT = 0; hintMv = null; quitT = 0; hintsUsed = 0; fx.clear(); hud(); }
  function canFound(c, f) { var top = st.found[f][st.found[f].length - 1]; return top ? top.s === c.s && c.r === top.r + 1 : c.r === 0; }
  function canTab(c, t) { var top = st.tab[t][st.tab[t].length - 1]; return top ? top.up && red(top) !== red(c) && c.r === top.r - 1 : c.r === 12; }
  function flipTops() { st.tab.forEach(function (col) { var t = col[col.length - 1]; if (t && !t.up) { t.up = true; score += 5; A.sfx('flip', 1.3); } }); }
  function afterMove() { if (tut) { tut = false; A.set('neowa_solitaire_tut', '1'); }
    moves++; hintMv = null; hintT = 0; flipTops(); hud(); checkWin(); }
  var newBest = false;
  // 바닥 카드가 모두 앞면이면 남은 덱까지 알아서 마무리 (한 장씩 넘기는 규칙이라 항상 끝까지 갈 수 있음)
  function checkWin() {
    if (st.found.every(function (f) { return f.length === 13; })) { winT = on3() ? 3.4 : 1.8; A.sfx('win'); ev.push({ k: 'win' }); A.vibrate(80); wins++; A.set('neowa_solitaire_wins', wins); newBest = !bestT || time < bestT; if (newBest) { bestT = Math.max(1, Math.floor(time)); A.set('neowa_solitaire_best', bestT); } if (!on3()) for (var i = 0; i < 8; i++) fx.burst(A.rand(60, W - 60), A.rand(200, 700), A.pick(['#c8443a', '#e9c46a', '#f4efe2']), 26, 380, 0.9, 4); return; }
    if (!auto && st.tab.every(function (col) { return col.every(function (c) { return c.up; }); })) { auto = true; }
  }
  // 출발지에서 카드(들) 떼기
  function take(src) { if (src.from === 'waste') return [st.waste.pop()]; if (src.from === 'found') return [st.found[src.i].pop()]; return st.tab[src.i].splice(src.k); }
  function cardsOf(src) { if (src.from === 'waste') return [st.waste[st.waste.length - 1]]; if (src.from === 'found') return [st.found[src.i][st.found[src.i].length - 1]]; return st.tab[src.i].slice(src.k); }
  function tryMove(src, dst) {
    var cards = cardsOf(src); if (!cards[0]) return false;
    if (dst.to === 'found') { if (cards.length !== 1 || !canFound(cards[0], dst.i)) return false; snap(); take(src); st.found[dst.i].push(cards[0]); chain = chainT > 0 ? chain + 1 : 1; chainT = 4; var add = 10 + (auto ? 0 : Math.min(5, chain - 1) * 2), fxy = foundXY(dst.i); score += add; A.sfx('coin', 1 + Math.min(12, chain - 1) * 0.06);
      ev.push({ k: 'found', i: dst.i, n: st.found[dst.i].length }); if (!auto) fx.text(fxy[0] + CW / 2, fxy[1] + CH + 14, '+' + add + (chain > 2 ? ' 연속 ' + chain : ''), '#ffe9a8', chain > 2 ? 24 : 20);
      if (st.found[dst.i].length === 13) { A.sfx('level'); if (!auto) S.banner(SUITNAME[cards[0].s] + ' 완성!', '무늬 하나를 모두 모았어요'); }
      afterMove(); return true; }
    if (dst.to === 'tab') { if (src.from === 'tab' && src.i === dst.i) return false; if (!canTab(cards[0], dst.i)) return false; snap(); take(src); st.tab[dst.i] = st.tab[dst.i].concat(cards); if (src.from === 'waste') score += 5; if (src.from === 'found') score = Math.max(0, score - 15); A.sfx('place', 1.2); ev.push({ k: 'tab', i: dst.i }); afterMove(); return true; }
    return false;
  }
  // 기초 더미 보내기: 카드 1장이고 기초 더미로 갈 수 있을 때만 옮긴다. 자동 이동이 꺼져 있어도 탭/클릭·W·1~7키는 이걸로만 보낸다.
  function sendToFoundation(src) {
    var cards = cardsOf(src); if (!cards[0] || cards.length !== 1 || src.from === 'found') return false;
    for (var f = 0; f < 4; f++) if (tryMove(src, { to: 'found', i: f })) return true;
    return false;
  }
  function autoMove(src) {
    var cards = cardsOf(src); if (!cards[0]) return false;
    if (cards.length === 1 && src.from !== 'found') for (var f = 0; f < 4; f++) if (tryMove(src, { to: 'found', i: f })) return true;
    for (var t = 0; t < 7; t++) { var d = (src.from === 'tab' ? (src.i + 1 + t) % 7 : t); if (src.from === 'tab' && src.k === 0 && !st.tab[d].length) continue; if (tryMove(src, { to: 'tab', i: d })) return true; } // 맨 아래 K 줄을 빈 칸으로 옮기는 헛수는 건너뜀
    A.sfx('wall'); return false;
  }
  function drawStock() {
    hintMv = null; hintT = 0;
    snap();
    if (st.stock.length) { var c = st.stock.pop(); c.up = true; st.waste.push(c); A.sfx('flip'); }
    else if (st.waste.length) { st.stock = st.waste.reverse().map(function (c) { c.up = false; return c; }); st.waste = []; score = Math.max(0, score - 20); A.sfx('deal', 1.2); ev.push({ k: 'redeal' }); }
    else hist.pop();
    hud();
  }
  function tabY(col, k) { var y = TY, ug = upGap(col), dg = land ? 16 : 13; for (var i = 0; i < k; i++) y += col[i].up ? ug : dg; return y; }
  function hit(p) {
    if (inBox(p, stockXY(), CW, CH)) return { from: 'stock' };
    if (st.waste.length && inBox(p, wasteXY(), CW + 30, CH)) return { from: 'waste' };
    for (var f = 0; f < 4; f++) if (inBox(p, foundXY(f), CW, CH)) return { from: 'found', i: f };
    for (var t = 0; t < 7; t++) if (p.x >= px(t) && p.x <= px(t) + CW) {
      var col = st.tab[t]; for (var k = col.length - 1; k >= 0; k--) { var y = tabY(col, k); if (p.y >= y && p.y <= y + (k === col.length - 1 ? CH : tabY(col, k + 1) - y)) return col[k].up ? { from: 'tab', i: t, k: k } : null; }
      if (!col.length && p.y >= TY && p.y <= TY + CH) return { from: 'empty', i: t };
    }
    return null;
  }
  function dropTarget(p) {
    for (var f = 0; f < 4; f++) { var fp = foundXY(f); if (Math.abs(p.x - (fp[0] + CW / 2)) < CW * 0.7 && p.y > fp[1] - 20 && p.y < fp[1] + CH + 20) return { to: 'found', i: f }; }
    var best = null, bd = 1e9; for (var t = 0; t < 7; t++) { var d = Math.abs(p.x - (px(t) + CW / 2)); if (d < bd) { bd = d; best = t; } }
    return bd < CW ? { to: 'tab', i: best } : null;
  }
  // 힌트: 쓸모 있는 수를 하나 찾음 → {src, dst} / {stock:true} / null(막힘)
  function findMove() {
    var t, f, d, col, top;
    function toFound(src, c) { for (var ff = 0; ff < 4; ff++) if (canFound(c, ff)) return { src: src, dst: { to: 'found', i: ff } }; return null; }
    for (t = 0; t < 7; t++) { col = st.tab[t]; top = col[col.length - 1]; if (top && top.up) { var m = toFound({ from: 'tab', i: t, k: col.length - 1 }, top); if (m) return m; } }
    if (st.waste.length) { m = toFound({ from: 'waste' }, st.waste[st.waste.length - 1]); if (m) return m; }
    // 뒤집힌 카드를 드러내거나 빈 칸을 만드는 줄 옮기기
    for (t = 0; t < 7; t++) {
      col = st.tab[t]; var fu = 0; while (fu < col.length && !col[fu].up) fu++;
      if (fu >= col.length) continue;
      for (d = 0; d < 7; d++) { if (d === t) continue; if (!st.tab[d].length && fu === 0) continue; if (canTab(col[fu], d)) return { src: { from: 'tab', i: t, k: fu }, dst: { to: 'tab', i: d } }; }
    }
    if (st.waste.length) { var w = st.waste[st.waste.length - 1]; for (d = 0; d < 7; d++) if (canTab(w, d)) return { src: { from: 'waste' }, dst: { to: 'tab', i: d } }; }
    // 덱 안에 쓸 수 있는 카드가 있으면 덱 넘기기
    var pile = st.stock.concat(st.waste);
    for (var k = 0; k < pile.length; k++) { var c = pile[k]; for (f = 0; f < 4; f++) if (canFound(c, f)) return { stock: true }; for (d = 0; d < 7; d++) if (canTab(c, d)) return { stock: true }; }
    return null;
  }
  function showHint() {
    if (S.state !== 'playing' || winT > 0 || auto) return;
    var m = findMove(); hintsUsed++;
    if (!m) { hintMv = null; S.banner('더 옮길 카드가 없어요', '되돌리기 하거나 끝내기로 점수 확정'); A.sfx('wall'); return; }
    hintMv = m; hintT = 1.8; A.sfx('power', 1.1);
  }
  function srcRect(src) {
    if (src.from === 'waste') return [wasteTopX(), wasteXY()[1], CW, CH];
    if (src.from === 'tab') { var col = st.tab[src.i], y = tabY(col, src.k); return [px(src.i), y, CW, tabY(col, col.length - 1) + CH - y]; }
    var sp = stockXY(); return [sp[0], sp[1], CW, CH];
  }
  function dstRect(dst) {
    if (dst.to === 'found') { var fp = foundXY(dst.i); return [fp[0], fp[1], CW, CH]; }
    var col = st.tab[dst.i]; return [px(dst.i), col.length ? tabY(col, col.length - 1) : TY, CW, CH];
  }
  function update(dt) {
    if (hintT > 0) { hintT -= dt; if (hintT <= 0) hintMv = null; }
    if (quitT > 0) { quitT -= dt; if (quitT <= 0) paintPanel(); }
    fx.update(dt); if (!on3()) ev.length = 0; if (chainT > 0) chainT -= dt;
    if (dealN > 0) { dealT -= dt; if (dealT <= 0) { dealT = 0.11; dealN--; A.sfx('flip', 1 + dealN * 0.04); } }
    if (winT > 0) { winT -= dt; if (winT <= 0) { var bonus = Math.max(0, Math.round(1500 - time * 2)); S.gameOver(score + bonus, [[diff === 1 ? '오늘의 판 · 시간' : '시간', fmt(time)], ['이동', String(moves)], ['시간 보너스', '+' + bonus], ['이긴 판', wins + '번'], [newBest ? '새 최단 시간' : '최단 시간', fmt(bestT)]], { kick: '모두 모았어요!', win: true }); } return; }
    time += dt;
    if (auto) { autoT -= dt; if (autoT <= 0) { autoT = 0.08; var moved = false; for (var t = 0; t < 7 && !moved; t++) if (st.tab[t].length) { var src = { from: 'tab', i: st.tab[t].length - 1 >= 0 ? t : t, k: st.tab[t].length - 1 }; for (var f = 0; f < 4 && !moved; f++) if (canFound(st.tab[t][st.tab[t].length - 1], f)) { moved = tryMove(src, { to: 'found', i: f }); } } if (!moved && winT <= 0) { if (!sendToFoundation({ from: 'waste' })) { if (st.stock.length) { var dc = st.stock.pop(); dc.up = true; st.waste.push(dc); A.sfx('flip', 1.2); autoT = 0.05; } else if (st.waste.length) { st.stock = st.waste.reverse().map(function (c) { c.up = false; return c; }); st.waste = []; ev.push({ k: 'redeal' }); autoT = 0.2; } } } } }
    hud();
  }
  var autoT = 0;
  function fmt(s) { s = Math.floor(s); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  // 3D 장면에 넘기는 상태
  var V = { px: px, tabY: tabY, stockXY: stockXY, wasteXY: wasteXY, foundXY: foundXY, face: face, back: back, suit: suit };
  function view() { V.key = land ? 'l' : 'p'; V.land = land; V.CW = CW; V.CH = CH; V.TY = TY; V.st = st; V.drag = drag; V.dgap = land ? 34 : 30; V.ev = ev; V.win = winT > 0; return V; }
  /* 카드 그림 (2D와 3D가 같이 씀). 크기 70 x 98 기준으로 그림 */
  function suit(x, s, cx, cy, r) {
    x.beginPath();
    if (s === 1) { x.moveTo(cx, cy + r); x.bezierCurveTo(cx - r * 1.55, cy - r * 0.1, cx - r * 0.75, cy - r * 1.25, cx, cy - r * 0.42); x.bezierCurveTo(cx + r * 0.75, cy - r * 1.25, cx + r * 1.55, cy - r * 0.1, cx, cy + r); }
    else if (s === 2) { x.moveTo(cx, cy - r); x.quadraticCurveTo(cx + r * 0.32, cy - r * 0.32, cx + r * 0.78, cy); x.quadraticCurveTo(cx + r * 0.32, cy + r * 0.32, cx, cy + r); x.quadraticCurveTo(cx - r * 0.32, cy + r * 0.32, cx - r * 0.78, cy); x.quadraticCurveTo(cx - r * 0.32, cy - r * 0.32, cx, cy - r); }
    else {
      if (s === 0) { x.moveTo(cx, cy - r); x.bezierCurveTo(cx + r * 0.35, cy - r * 0.45, cx + r * 0.95, cy - r * 0.2, cx + r * 0.9, cy + r * 0.3); x.bezierCurveTo(cx + r * 0.85, cy + r * 0.75, cx + r * 0.25, cy + r * 0.7, cx + r * 0.08, cy + r * 0.35); x.lineTo(cx - r * 0.08, cy + r * 0.35); x.bezierCurveTo(cx - r * 0.25, cy + r * 0.7, cx - r * 0.85, cy + r * 0.75, cx - r * 0.9, cy + r * 0.3); x.bezierCurveTo(cx - r * 0.95, cy - r * 0.2, cx - r * 0.35, cy - r * 0.45, cx, cy - r); }
      else { x.arc(cx, cy - r * 0.5, r * 0.44, 0, 7); x.closePath(); x.moveTo(cx - r * 0.05, cy + r * 0.18); x.arc(cx - r * 0.48, cy + r * 0.18, r * 0.44, 0, 7); x.closePath(); x.moveTo(cx + r * 0.92, cy + r * 0.18); x.arc(cx + r * 0.48, cy + r * 0.18, r * 0.44, 0, 7); x.closePath(); x.rect(cx - r * 0.2, cy - r * 0.2, r * 0.4, r * 0.5); }
      x.moveTo(cx - r * 0.06, cy + r * 0.2); x.quadraticCurveTo(cx - r * 0.06, cy + r * 0.8, cx - r * 0.42, cy + r); x.lineTo(cx + r * 0.42, cy + r); x.quadraticCurveTo(cx + r * 0.06, cy + r * 0.8, cx + r * 0.06, cy + r * 0.2);
    }
    x.fill();
  }
  function crown(x, cx, cy, r, kind) { // J 깃 달린 모자, Q 둥근 왕관, K 뾰족 왕관
    x.beginPath();
    if (kind === 2) { x.moveTo(cx - r, cy + r * 0.45); x.lineTo(cx - r * 1.05, cy - r * 0.45); x.lineTo(cx - r * 0.5, cy); x.lineTo(cx, cy - r * 0.8); x.lineTo(cx + r * 0.5, cy); x.lineTo(cx + r * 1.05, cy - r * 0.45); x.lineTo(cx + r, cy + r * 0.45); x.closePath(); x.fill(); [[-1.05, -0.55], [0, -0.92], [1.05, -0.55]].forEach(function (p) { x.beginPath(); x.arc(cx + p[0] * r, cy + p[1] * r, r * 0.15, 0, 7); x.fill(); }); }
    else if (kind === 1) { x.moveTo(cx - r * 0.9, cy + r * 0.45); x.quadraticCurveTo(cx - r * 1.15, cy - r * 0.5, cx - r * 0.55, cy - r * 0.5); x.quadraticCurveTo(cx - r * 0.35, cy - r * 0.1, cx, cy - r * 0.75); x.quadraticCurveTo(cx + r * 0.35, cy - r * 0.1, cx + r * 0.55, cy - r * 0.5); x.quadraticCurveTo(cx + r * 1.15, cy - r * 0.5, cx + r * 0.9, cy + r * 0.45); x.closePath(); x.fill(); x.beginPath(); x.arc(cx, cy - r * 0.86, r * 0.16, 0, 7); x.fill(); }
    else { x.moveTo(cx - r * 0.95, cy + r * 0.45); x.quadraticCurveTo(cx - r * 0.7, cy - r * 0.55, cx + r * 0.1, cy - r * 0.5); x.quadraticCurveTo(cx + r * 0.75, cy - r * 0.45, cx + r * 0.95, cy + r * 0.45); x.closePath(); x.fill(); x.beginPath(); x.moveTo(cx + r * 0.35, cy); x.quadraticCurveTo(cx + r * 0.75, cy - r * 1.25, cx + r * 1.3, cy - r * 0.95); x.quadraticCurveTo(cx + r * 1.1, cy - r * 0.35, cx + r * 0.35, cy); x.fill(); }
    x.fillRect(cx - r, cy + r * 0.55, r * 2, r * 0.24);
  }
  var INK = ['#23232e', '#c22f2c', '#c22f2c', '#23232e'];
  function face(x, s, r) {
    var g = x.createLinearGradient(0, 0, 70, 98); g.addColorStop(0, '#fffdf6'); g.addColorStop(1, '#f3ebd9'); x.fillStyle = g; x.fillRect(0, 0, 70, 98);
    var ink = INK[s]; x.fillStyle = ink; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.font = '800 24px "Pretendard Variable",system-ui'; if (r === 9) x.font = '800 22px "Pretendard Variable",system-ui'; x.fillText(RANKS[r], 5, 24); suit(x, s, 56, 16, 9);
    if (r >= 10) {
      x.fillStyle = s === 1 || s === 2 ? '#f6dfd0' : '#dfe2ea'; A.rr(x, 10, 33, 50, 58, 7); x.fill(); x.strokeStyle = '#c79a45'; x.lineWidth = 1.6; A.rr(x, 12, 35, 46, 54, 5); x.stroke();
      x.fillStyle = '#c08c2f'; crown(x, 35, 53, r === 10 ? 13 : 14, r - 10); x.fillStyle = ink; suit(x, s, 35, 76, 10);
    } else if (r === 0) { x.strokeStyle = '#c79a45'; x.lineWidth = 1.5; x.beginPath(); x.arc(35, 62, 26, 0, 7); x.stroke(); for (var i = 0; i < 16; i++) { var a = i / 16 * 6.283; x.fillStyle = '#c79a45'; x.beginPath(); x.arc(35 + Math.cos(a) * 29.5, 62 + Math.sin(a) * 29.5, 1.3, 0, 7); x.fill(); } x.fillStyle = ink; suit(x, s, 35, 62, 18); }
    else suit(x, s, 35, 62, 22);
    x.strokeStyle = 'rgba(70,50,20,.35)'; x.lineWidth = 1.2; A.rr(x, 0.6, 0.6, 68.8, 96.8, 7); x.stroke();
  }
  function back(x) {
    x.fillStyle = '#f6eedb'; x.fillRect(0, 0, 70, 98); var g = x.createLinearGradient(0, 0, 70, 98); g.addColorStop(0, '#2f5878'); g.addColorStop(1, '#1f3c58'); x.fillStyle = g; A.rr(x, 4, 4, 62, 90, 5); x.fill();
    x.save(); A.rr(x, 4, 4, 62, 90, 5); x.clip(); x.strokeStyle = 'rgba(236,214,160,.42)'; x.lineWidth = 1; for (var j = 0; j < 9; j++) for (var i = 0; i < 6; i++) { var cx = 3 + i * 12.8 + (j % 2) * 6.4, cy = 4 + j * 11.2; x.beginPath(); x.arc(cx, cy, 6.4, 0, 7); x.stroke(); x.beginPath(); x.arc(cx, cy, 2.4, 0, 7); x.stroke(); } x.restore();
    x.fillStyle = '#1f3c58'; x.beginPath(); x.ellipse(35, 49, 17, 21, 0, 0, 7); x.fill(); x.strokeStyle = '#e6c67c'; x.lineWidth = 1.8; x.stroke(); x.fillStyle = '#e6c67c'; for (var k = 0; k < 4; k++) suit(x, k, 35 + (k % 2 ? 6.5 : -6.5), 49 + (k < 2 ? -7.5 : 7.5), 5.6);
    x.strokeStyle = '#e6c67c'; x.lineWidth = 1.2; A.rr(x, 7, 7, 56, 84, 3); x.stroke(); x.strokeStyle = 'rgba(70,50,20,.35)'; A.rr(x, 0.6, 0.6, 68.8, 96.8, 7); x.stroke();
  }
  function cardSpr(cd) {
    return A.sprite('sol3' + (cd.up ? cd.s * 13 + cd.r : 'b') + CW, CW, CH, function (x) { A.rr(x, 0, 0, CW, CH, 7 * CW / 70); x.clip(); x.scale(CW / 70, CH / 98); if (cd.up) face(x, cd.s, cd.r); else back(x); });
  }
  // 펠트 천 탁자: 화면 크기(세로/가로)별로 따로 그림
  function feltSpr() { return A.sprite('solfelt3' + W + 'x' + H, W, H, function (x) {
    var g = x.createRadialGradient(W / 2, H * 0.4, 60, W / 2, H / 2, 760); g.addColorStop(0, '#3f8a62'); g.addColorStop(1, '#23573c'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (var i = 0; i < 6000; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.03)' : 'rgba(0,0,0,.05)'; x.fillRect(Math.random() * W, Math.random() * H, 1, 1); }
  }); }
  function card(c, cd, x, y) { c.fillStyle = 'rgba(8,30,18,.35)'; A.rr(c, x + 1, y + 3, CW, CH, 7); c.fill(); c.drawImage(cardSpr(cd), x, y, CW, CH); }
  function slot(c, x, y, label) { c.strokeStyle = 'rgba(236,214,160,.4)'; c.lineWidth = 2; A.rr(c, x, y, CW, CH, 8); c.stroke(); c.fillStyle = 'rgba(236,214,160,.4)'; if (typeof label === 'number') suit(c, label, x + CW / 2, y + CH / 2, 16); else if (label) { c.font = '700 28px "Pretendard Variable",system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, x + CW / 2, y + CH / 2); } }
  function render(c) {
    if (!st) deal();
    if (G3.draw(c, fx)) { ui(c); if (fx.pop) fx.pop(c, S); return; }
    var o = fx.offset();
    c.save(); c.translate(o[0], o[1]);
    c.drawImage(feltSpr(), -10, -10, W + 20, H + 20);
    var sp = stockXY(), wp = wasteXY();
    slot(c, sp[0], sp[1], st.stock.length ? '' : '↻'); if (st.stock.length) card(c, { up: false }, sp[0], sp[1]);
    slot(c, wp[0], wp[1]); var wv = st.waste.slice(-3); wv.forEach(function (cd, k) { if (drag && drag.src.from === 'waste' && k === wv.length - 1) return; card(c, cd, wp[0] + k * 14, wp[1]); });
    for (var f = 0; f < 4; f++) { var fp = foundXY(f); slot(c, fp[0], fp[1], f); var fl = st.found[f]; var top = fl[fl.length - 1]; if (drag && drag.src.from === 'found' && drag.src.i === f) top = fl[fl.length - 2]; if (top) card(c, top, fp[0], fp[1]); }
    for (var t = 0; t < 7; t++) { slot(c, px(t), TY, 'K'); var col = st.tab[t]; for (var k = 0; k < col.length; k++) { if (drag && drag.src.from === 'tab' && drag.src.i === t && k >= drag.src.k) break; card(c, col[k], px(t), tabY(col, k)); } }
    if (drag) drag.cards.forEach(function (cd, k) { card(c, cd, drag.x - drag.ox, drag.y - drag.oy + k * (land ? 34 : 30)); });
    fx.draw(c); c.restore(); fx.drawFlash(c, W, H); ui(c); if (fx.pop) fx.pop(c, S);
  }
  // 표시와 글자, 단추: 2D와 3D 위에 똑같이 그림
  function ui(c) {
    if (!land && A.topShade && S.state !== 'ready') A.topShade(c, W, '6,34,20');
    c.textAlign = 'center'; c.textBaseline = 'middle';
    // 놓을 수 있는 자리: 끌고 있을 때 밝은 테두리
    if (drag && drag.moved) {
      var tg = dropTarget({ x: drag.x - drag.ox + CW / 2, y: drag.y - drag.oy + 20 }), ok = tg && (tg.to === 'found' ? drag.cards.length === 1 && canFound(drag.cards[0], tg.i) : !(drag.src.from === 'tab' && drag.src.i === tg.i) && canTab(drag.cards[0], tg.i));
      if (ok) { var dr = dstRect(tg); c.strokeStyle = '#ffe08a'; c.lineWidth = 4; A.rr(c, dr[0] - 3, dr[1] - 3, dr[2] + 6, dr[3] + 6, 10); c.stroke(); }
    }
    // 힌트 표시: 옮길 카드(붉은 테)와 놓을 곳(노란 테)을 깜빡임
    if (hintMv && hintT > 0 && !drag) {
      var pa = 0.5 + 0.5 * Math.sin(S.time * 10); c.lineWidth = 4.5;
      var rs = hintMv.stock ? srcRect({ from: 'stock' }) : srcRect(hintMv.src);
      c.strokeStyle = 'rgba(226,84,48,' + (0.55 + pa * 0.45) + ')'; A.rr(c, rs[0] - 3, rs[1] - 3, rs[2] + 6, rs[3] + 6, 10); c.stroke();
      if (hintMv.dst) { var rd = dstRect(hintMv.dst); c.strokeStyle = 'rgba(255,222,120,' + (0.55 + pa * 0.45) + ')'; A.rr(c, rd[0] - 3, rd[1] - 3, rd[2] + 6, rd[3] + 6, 10); c.stroke(); }
    }
    // 첫 판 안내: 옮길 수 있는 카드를 깜빡여 주고 말풍선
    if (tut && st && S.state === 'playing' && !drag) {
      if (!hintMv && moves === 0) { hintMv = findMove(); hintT = hintMv ? 999 : 0; }
      var tw = land ? 640 : 500, tx = land ? 154 : (W - tw) / 2, ty = land ? H - 108 : 724, touch = document.body.classList.contains('touch');
      c.fillStyle = 'rgba(48,30,14,.92)'; A.rr(c, tx, ty, tw, 92, 18); c.fill(); c.strokeStyle = 'rgba(236,206,140,.7)'; c.lineWidth = 2; c.stroke();
      var tut1 = autoMoveOn ? (touch ? '카드를 탭하면 갈 수 있는 곳으로 자동 이동!' : '카드를 클릭하면 갈 수 있는 곳으로 자동 이동!') : (touch ? '올릴 수 있는 카드는 탭하면 기초 더미로!' : '올릴 수 있는 카드는 클릭하면 기초 더미로!');
      var tut2 = autoMoveOn ? '깜빡이는 카드부터 · 끌어 놓아도 되고, 막히면 힌트' : '올릴 수 없는 카드는 끌어 놓기 · 막히면 힌트';
      c.fillStyle = '#ffe2a0'; c.font = '800 21px "Pretendard Variable",system-ui'; c.fillText(tut1, tx + tw / 2, ty + 32);
      c.fillStyle = 'rgba(255,246,228,.9)'; c.font = '600 16px "Pretendard Variable",system-ui'; c.fillText(tut2, tx + tw / 2, ty + 64);
    }
    if (land) {
      c.textAlign = 'left';
      if (auto && S.state === 'playing') { c.fillStyle = '#ffe2a0'; c.font = '700 16px "Pretendard Variable",system-ui'; c.fillText('자동 정리 중…', 22, 600); }
      return;
    }
    if (S.state === 'ready') return;
    var row = A.ui.row(3), btns = [['되돌리기', 0], ['끝내기', 2]];
    if (!auto) btns.push(['힌트', 1]);
    btns.forEach(function (b) { var q = b[1] === 2 && quitT > 0, R = row[b[1]]; c.fillStyle = 'rgba(16,8,0,.4)'; A.rr(c, R[0], R[1] + 4, R[2], R[3], 16); c.fill(); c.fillStyle = q ? '#b8362a' : b[1] === 1 ? '#8a5a26' : '#5c3a20'; A.rr(c, R[0], R[1], R[2], R[3], 16); c.fill(); c.strokeStyle = 'rgba(255,230,190,.45)'; c.lineWidth = 2; c.stroke(); c.fillStyle = '#fff3dc'; c.font = '700 18px "Pretendard Variable",system-ui'; c.fillText(q ? '정말 끝내기?' : b[0], R[0] + R[2] / 2, 902); });
    if (auto && S.state === 'playing') { c.fillStyle = '#ffe2a0'; c.font = '700 18px "Pretendard Variable",system-ui'; c.fillText('자동 정리 중…', W / 2, 902); }
  }
  function quitPress() {
    if (S.state !== 'playing' || winT > 0) return;
    if (quitT > 0) S.gameOver(score, [['이동', String(moves)], ['모은 카드', st.found.reduce(function (a, f) { return a + f.length; }, 0) + '/52']]);
    else { quitT = 2.5; A.sfx('click'); paintPanel(); }
  }
  var pEl = {};
  var autoBtn = null; // 시작 화면 토글 버튼 (난이도 버튼 옆 .ov-diff 안에 넣음)
  function paintAuto() {
    var label = '자동 이동: ' + (autoMoveOn ? '켜짐' : '꺼짐');
    if (autoBtn) { autoBtn.textContent = label; autoBtn.classList.toggle('on', autoMoveOn); }
    if (pEl.auto) { pEl.auto.textContent = label; pEl.auto.classList.toggle('on', autoMoveOn); }
  }
  function toggleAuto() { autoMoveOn = !autoMoveOn; A.set('neowa_solitaire_automove', autoMoveOn ? '1' : '0'); A.sfx('click'); paintAuto(); }
  function paintPanel() {
    if (!pEl.quit) return;
    var play = S && S.state === 'playing' && winT <= 0;
    pEl.quit.textContent = quitT > 0 ? '정말 끝내기?' : '끝내기';
    pEl.quit.classList.toggle('main', quitT > 0);
    pEl.undo.disabled = !play || !hist || !hist.length; pEl.hint.disabled = !play || auto; pEl.quit.disabled = !play;
  }
  var last = '';
  function hud() { var k = score + '|' + moves + '|' + Math.floor(time) + '|' + (hist ? hist.length : 0) + '|' + auto; if (k === last) return; last = k; paintPanel(); document.getElementById('hA').textContent = A.fmt(score); document.getElementById('hB').textContent = moves; document.getElementById('hC').textContent = fmt(time); }
  var stage = document.getElementById('stage');
  stage.addEventListener('pointerdown', function (e) {
    if (S.state !== 'playing' || winT > 0) return; var p = S.toLocal(e);
    if (!land && p.y > 872 && p.y < 932) {
      var row = A.ui.row(3);
      if (A.ui.hit(p, row[0])) undo();
      if (A.ui.hit(p, row[1])) showHint();
      // 끝내기는 실수로 누르지 않게 2.5초 안에 한 번 더 눌러야 끝남
      if (A.ui.hit(p, row[2])) quitPress();
      return;
    }
    var h = hit(p); if (!h) return;
    if (h.from === 'stock') { if (!auto) drawStock(); return; } if (h.from === 'empty') return;
    var cards = cardsOf(h); if (!cards[0]) { A.sfx('tap'); return; } // 비어 있는 기초 더미: 집을 카드가 없음 (없는 카드를 그리려다 게임이 멈추던 곳)
    var y0 = h.from === 'tab' ? tabY(st.tab[h.i], h.k) : h.from === 'waste' ? wasteXY()[1] : foundXY(h.i)[1], x0 = h.from === 'tab' ? px(h.i) : h.from === 'waste' ? wasteTopX() : foundXY(h.i)[0];
    drag = { src: h, cards: cards, x: p.x, y: p.y, ox: p.x - x0, oy: p.y - y0, sx: p.x, sy: p.y, t: performance.now(), id: e.pointerId, moved: false };
    try { stage.setPointerCapture(e.pointerId); } catch (er) {}
  });
  stage.addEventListener('pointermove', function (e) { if (!drag || drag.id !== e.pointerId) return; var p = S.toLocal(e); drag.x = p.x; drag.y = p.y; if (Math.hypot(p.x - drag.sx, p.y - drag.sy) > 10) drag.moved = true; });
  stage.addEventListener('pointerup', function (e) {
    if (!drag || drag.id !== e.pointerId) return; var d = drag; drag = null;
    if (!d.moved) { if (autoMoveOn) autoMove(d.src); else if (!sendToFoundation(d.src)) A.sfx('tap'); return; }
    var tg = dropTarget({ x: d.x - d.ox + CW / 2, y: d.y - d.oy + 20 }); if (!tg || !tryMove(d.src, tg)) A.sfx('wall');
  });
  var S = new A.Shell({ id: 'solitaire', W: W, H: H, land: [960, 640], bloom: 0, onResize: function (sh) { geo(sh); drag = null; }, reset: reset, update: update, idle: function (dt) { fx.update(dt); }, render: render,
    keydown: function (e) { var k = e.key; if ((k === ' ' || k === 'Enter') && !e.repeat) drawStock(); if (k === 'u' || k === 'U' || (k === 'z' && (e.ctrlKey || e.metaKey))) undo(); if ((k === 'h' || k === 'H') && !e.repeat) showHint();
      if (k === 'w' && st.waste.length) { if (autoMoveOn) autoMove({ from: 'waste' }); else if (!sendToFoundation({ from: 'waste' })) A.sfx('wall'); }
      if (/^[1-7]$/.test(k)) { var t = +k - 1, col = st.tab[t]; if (col.length) { if (autoMoveOn) { var fu = 0; while (fu < col.length && !col[fu].up) fu++; if (!autoMove({ from: 'tab', i: t, k: col.length - 1 }) && fu < col.length - 1) autoMove({ from: 'tab', i: t, k: fu }); } else if (!sendToFoundation({ from: 'tab', i: t, k: col.length - 1 })) A.sfx('wall'); } } } });
  // 가로 화면 오른쪽 패널: 되돌리기·힌트·끝내기 큰 버튼 (점수판은 엔진이 패널로 옮김)
  S.panelSlot.innerHTML = '<button class="gp-btn main" id="pkUndo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/></svg>되돌리기</button>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><button class="gp-btn" id="pkHint"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/></svg>힌트</button>' +
    '<button class="gp-btn" id="pkQuit">끝내기</button></div>' +
    '<button class="gp-btn" id="pkAuto">자동 이동: 꺼짐</button>';
  pEl = { undo: document.getElementById('pkUndo'), hint: document.getElementById('pkHint'), quit: document.getElementById('pkQuit'), auto: document.getElementById('pkAuto') };
  pEl.undo.addEventListener('click', function () { if (S.state === 'playing') undo(); });
  pEl.hint.addEventListener('click', showHint);
  pEl.quit.addEventListener('click', quitPress);
  pEl.auto.addEventListener('click', function () { toggleAuto(); });
  new MutationObserver(function () { paintPanel(); }).observe(document.body, { attributes: true, attributeFilter: ['data-state'] });
  paintPanel();
  // 판 고르기 버튼
  var dbtns = document.querySelectorAll('[data-diff]');
  function paintDiff() { dbtns.forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-diff') === diff); }); }
  dbtns.forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); diff = +b.getAttribute('data-diff'); A.set('neowa_solitaire_diff', diff); A.sfx('click'); paintDiff(); }); });
  paintDiff();
  // 자동 이동 토글 버튼: 시작 화면 난이도 버튼 옆에 넣기 (.ov-diff는 data-nostart라 눌러도 게임이 시작되지 않음)
  var ovDiff = document.querySelector('.ov-diff');
  if (ovDiff) {
    autoBtn = document.createElement('button');
    autoBtn.type = 'button';
    autoBtn.id = 'ovAuto';
    autoBtn.addEventListener('click', function (e) { e.stopPropagation(); toggleAuto(); });
    ovDiff.appendChild(autoBtn);
  }
  paintAuto();
})();
