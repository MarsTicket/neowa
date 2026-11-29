(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960, TOP = 70;
  // 가로 화면은 960x600 넓은 바다 (물고기가 옆으로 헤엄치는 게임이라 가로가 자연스러움). 돌리면 위치를 비율대로 옮김
  function geo(sh) {
    var nW = sh ? sh.W : 540, nH = sh ? sh.H : 960, nT = sh && sh.land ? 16 : 70, kx = nW / W, ky = (nH - nT) / (H - TOP);
    function mv(o) { o.x *= kx; o.y = nT + (o.y - TOP) * ky; }
    if (P) { mv(P); fish.forEach(mv); bubbles.forEach(mv); if (drag) mv(drag); }
    W = nW; H = nH; TOP = nT;
  }
  var fx = new A.FX();
  // 첫 판 안내: 처음 한 번만 판 위에 띄우고, 올바른 행동을 하면 사라짐 (저장 키 neowa_fishy_tut)
  var tutOn = A.get('neowa_fishy_tut', '') !== '1';
  function tutDone() { if (tutOn) { tutOn = false; A.set('neowa_fishy_tut', '1'); } }
  function tutDraw(c, y, touchTxt, keyTxt, tx, ty) {
    if (!tutOn || S.state !== 'playing') return;
    var txt = document.body.classList.contains('touch') ? touchTxt : keyTxt, fs = 22, b = Math.abs(Math.sin(S.time * 4)) * 12;
    c.save(); c.font = '700 ' + fs + 'px "Pretendard Variable",system-ui';
    var w = c.measureText(txt).width + 48; if (w > W - 24) { fs = Math.floor(fs * (W - 72) / (w - 48)); c.font = '700 ' + fs + 'px "Pretendard Variable",system-ui'; w = W - 24; }
    c.fillStyle = 'rgba(0,0,0,.66)'; A.rr(c, W / 2 - w / 2, y - 25, w, 50, 25); c.fill(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, W / 2, y + 1);
    if (tx != null) { // 가리키는 곳을 향해 통통 튀는 화살표
      var a = Math.atan2(ty - y, tx - W / 2), d = Math.hypot(tx - W / 2, ty - y), r = Math.max(0, d - 40 - b), ax = W / 2 + Math.cos(a) * r, ay = y + Math.sin(a) * r;
      c.translate(ax, ay); c.rotate(a); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(16, 0); c.lineTo(-10, -13); c.lineTo(-4, 0); c.lineTo(-10, 13); c.closePath(); c.fill();
    }
    c.restore();
  }
  // 종료 화면용: 개인 최고 기록과 비교
  function vsBest(sc) { sc = Math.floor(sc); return !S.best ? '첫 기록' : sc > S.best ? '+' + A.fmt(sc - S.best) + ' 신기록' : sc === S.best ? '타이' : '-' + A.fmt(S.best - sc); }
  var warnT = 0, P, fish, bubbles = [], score, eaten, size, xp, dyingT, drag = null, keys = {}, spawnT, inv, combo, comboT, bestCombo, MAXS = 10;
  var COLS = ['#ffb547', '#ff7aa8', '#7dff9b', '#b48cff', '#ffe066', '#5ee7ff', '#ff7a45'];
  function rFor(s) { return 14 + s * 6; }
  function reset() { P = { x: W / 2, y: H / 2, vx: 0, vy: 0, face: 1 }; fish = []; score = 0; eaten = 0; size = 1; xp = 0; dyingT = 0; drag = null; keys = {}; spawnT = 0; warnT = 0; inv = 2; combo = 0; comboT = 0; bestCombo = 0; for (var i = 0; i < 8; i++) spawnFish(true, i < 5); fx.clear(); hud(); }
  function spawnFish(init, small) {
    // 작은 물고기(먹이)가 절반 이상 나오게. 가끔 아주 큰 포식자
    var gold = !init && Math.random() < 0.05, s = gold ? Math.max(0.5, size - 1) : A.clamp(size + (small ? A.irand(-3, -1) : (Math.random() < 0.35 ? A.irand(0, 3) : A.irand(-3, -1))), 0.5, MAXS + 3), side = Math.random() < 0.5 ? -1 : 1;
    var r = rFor(s) * A.rand(0.9, 1.1), f = { s: s, r: r, x: init ? A.rand(0, W) : (side < 0 ? -r * 1.5 - 10 : W + r * 1.5 + 10), y: A.rand(TOP + 40, H - 40), c: gold ? '#ffd166' : A.pick(COLS), wob: Math.random() * 6, gold: gold };
    f.vx = -side * A.rand(40, 110) / (1 + s * 0.05) * (gold ? 2.2 : 1); if (init) f.vx = A.pick([-1, 1]) * A.rand(40, 100);
    if (init) for (var k = 0; k < 6 && Math.hypot(f.x - W / 2, f.y - H / 2) < 230; k++) { f.x = A.rand(0, W); f.y = A.rand(TOP + 40, H - 40); }
    fish.push(f);
  }
  function update(dt) {
    fx.update(dt);
    if (warnT > 0) warnT -= dt;
    fish.forEach(function (f) { f.x += f.vx * dt; f.wob += dt * 3; f.y += Math.sin(f.wob) * 12 * dt; });
    if (dyingT > 0) { dyingT -= dt; if (dyingT <= 0) S.gameOver(score, [['최대 크기', String(size) + ' (' + eaten + '마리)'], ['최대 연속', String(bestCombo)], ['최고 대비', vsBest(score)]]); return; }
    var tx = 0, ty = 0;
    if (drag) { tx = drag.x - P.x; ty = drag.y - P.y; var d = Math.hypot(tx, ty); if (d > 8) { tx /= d; ty /= d; } else tx = ty = 0; }
    var kx = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0), ky = (keys.ArrowDown || keys.s ? 1 : 0) - (keys.ArrowUp || keys.w ? 1 : 0);
    if (kx || ky) { var l = Math.hypot(kx, ky); tx = kx / l; ty = ky / l; }
    var maxs = 320 - size * 6;
    P.vx = A.lerp(P.vx, tx * maxs, Math.min(1, dt * 4)); P.vy = A.lerp(P.vy, ty * maxs, Math.min(1, dt * 4));
    P.x = A.clamp(P.x + P.vx * dt, 20, W - 20); P.y = A.clamp(P.y + P.vy * dt, TOP + 20, H - 20);
    if (Math.abs(P.vx) > 20) P.face = P.vx > 0 ? 1 : -1;
    var pr = rFor(size); if (inv > 0) inv -= dt; if (comboT > 0) { comboT -= dt; if (comboT <= 0) combo = 0; }
    for (var i = fish.length - 1; i >= 0; i--) {
      var f = fish[i], m = f.r * 1.6 + 40;
      if ((f.x < -m && f.vx < 0) || (f.x > W + m && f.vx > 0)) { fish.splice(i, 1); continue; }
      var dd = Math.hypot(f.x - P.x, f.y - P.y);
      if (warnT <= 0 && f.r >= pr * 0.95 && dd < (pr + f.r) * 1.25 && dd >= (pr + f.r) * 0.7) { warnT = 1.5; A.sfx('warn', 1, A.clamp(f.x / W * 2 - 1, -1, 1)); }
      if (dd < (pr + f.r) * 0.7) {
        if (f.r < pr * 0.95) {
          tutDone(); combo++; comboT = 1.6; bestCombo = Math.max(bestCombo, combo);
          fish.splice(i, 1); eaten++; var pts = Math.round(10 * Math.max(1, f.s) * (f.gold ? 5 : 1)) * Math.min(5, combo); score += pts; xp += Math.max(1, f.s) * (f.gold ? 3 : 1);
          fx.burst(f.x, f.y, f.c, 12, 200, 0.4, 3); fx.text(f.x, f.y - 20, '+' + pts + (combo > 1 ? ' ×' + Math.min(5, combo) : ''), f.gold ? '#ffd166' : '#fff', 16 + Math.min(4, combo) * 2); if (f.gold) A.sfx('gold'); A.sfx('eat', 1.4 - Math.min(0.6, f.s * 0.05), A.clamp(f.x / W * 2 - 1, -1, 1)); A.vibrate(10);
          var need = 5 + size * 3;
          if (xp >= need && size < MAXS) { xp -= need; size++; S.banner('크기 ' + size, size === MAXS ? '최대 크기! 이제부터 먹을 때마다 보너스' : '더 커졌다!'); A.sfx('level'); fx.ring(P.x, P.y, '#4dd8ff', 140, 0.5); }
          else if (xp >= need) { xp -= need; score += 500; fx.text(P.x, P.y - pr - 30, '바다의 왕 +500', '#ffd166', 22); A.sfx('gold'); }
        } else if (inv <= 0) { dyingT = 1.2; fx.burst(P.x, P.y, '#4dd8ff', 40, 380, 0.8, 4); fx.shake(10, 0.4); fx.flashIt('#ff2244', 0.5); A.sfx('hurt', 1, A.clamp(P.x / W * 2 - 1, -1, 1)); A.vibrate(180); hud(); return; }
      }
    }
    spawnT -= dt; if (spawnT <= 0 && fish.length < 15) { spawnFish(false); spawnT = A.rand(0.35, 0.8); }
    if (Math.random() < 0.05) bubbles.push({ x: A.rand(0, W), y: H + 10, r: A.rand(2, 6) });
    hud();
  }
  /* 그림: 물고기(색·크기별로 미리 그려 두고 크기만 바꿔 씀), 바다 배경(빛줄기·모래·바위·산호) */
  // 물고기 한 마리를 스프라이트 안에 그리는 공통 붓. o는 색·무늬·지느러미 옵션
  function paintFish(x, o) {
    var r = 36, rx = r * (o.slim ? 0.85 : 1), ry = r * 0.62 * (o.slim ? 0.85 : 1), tf = o.tail || 1, fh = o.fin || 1, i, sx, sy;
    function star4(cx, cy, s) { x.beginPath(); x.moveTo(cx, cy - s); x.lineTo(cx + s * 0.28, cy - s * 0.28); x.lineTo(cx + s, cy); x.lineTo(cx + s * 0.28, cy + s * 0.28); x.lineTo(cx, cy + s); x.lineTo(cx - s * 0.28, cy + s * 0.28); x.lineTo(cx - s, cy); x.lineTo(cx - s * 0.28, cy - s * 0.28); x.closePath(); x.fill(); }
    // 꼬리: 갈라진 꼬리지느러미, 길수록 유려하게
    x.fillStyle = o.col;
    x.beginPath(); x.moveTo(-rx * 0.65, 0);
    x.quadraticCurveTo(-r * 1.1 * tf, -r * 0.25, -r * 1.45 * tf, -r * 0.6);
    x.quadraticCurveTo(-r * 1.15 * tf, -r * 0.05, -r * 1.45 * tf, r * 0.6);
    x.quadraticCurveTo(-r * 1.1 * tf, r * 0.25, -rx * 0.65, 0); x.fill();
    // 등지느러미: 클수록 높고 넓게, 왕관 단계는 뾰족한 볏 세 개
    x.fillStyle = o.col;
    x.beginPath(); x.moveTo(-r * 0.25, -ry * 0.8);
    x.quadraticCurveTo(r * 0.05, -r * (0.55 + fh * 0.45), r * 0.4, -ry * 0.7);
    x.quadraticCurveTo(r * 0.1, -ry * 0.45, -r * 0.25, -ry * 0.8); x.fill();
    if (o.crown) { x.fillStyle = '#ffd166'; for (i = 0; i < 3; i++) { sx = -r * 0.15 + i * r * 0.18; x.beginPath(); x.moveTo(sx - r * 0.07, -r * 0.75); x.lineTo(sx, -r * 1.05); x.lineTo(sx + r * 0.07, -r * 0.75); x.closePath(); x.fill(); } }
    // 몸통: 위는 밝고 아래는 짙은 그라데이션, 배는 따로 밝게
    var g = x.createLinearGradient(0, -ry, 0, ry); g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, o.col); g.addColorStop(1, o.col);
    x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, rx, ry, 0, 0, 7); x.fill();
    if (o.belly) { x.save(); x.globalAlpha = 0.55; x.fillStyle = o.belly; x.beginPath(); x.ellipse(0, ry * 0.45, rx * 0.78, ry * 0.42, 0, 0, 7); x.fill(); x.restore(); }
    x.fillStyle = 'rgba(0,0,0,.12)'; x.beginPath(); x.ellipse(0, ry * 0.4, rx * 0.85, ry * 0.35, 0, 0, Math.PI); x.fill();
    // 줄무늬와 점: 크기·단계가 커질수록 무늬가 늘어남
    x.strokeStyle = o.stripeCol || 'rgba(0,0,0,.20)'; x.lineWidth = 3;
    for (i = 0; i < (o.stripes || 0); i++) { x.beginPath(); x.arc(-r * 0.05 - i * r * 0.24, 0, r * 0.42, -0.9, 0.9); x.stroke(); }
    x.fillStyle = o.spotCol || 'rgba(0,0,0,.22)';
    for (i = 0; i < (o.spots || 0); i++) { sx = -rx * 0.55 + i * r * 0.26; sy = (i % 2 ? -ry * 0.3 : ry * 0.2); x.beginPath(); x.arc(sx, sy, r * 0.09, 0, 7); x.fill(); }
    // 가슴지느러미와 등 위 광택, 눈
    x.fillStyle = o.col; x.save(); x.translate(-r * 0.05, ry * 0.35); x.rotate(0.5); x.beginPath(); x.ellipse(0, 0, r * 0.22, r * 0.1, 0, 0, 7); x.fill(); x.restore();
    x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.ellipse(r * 0.05, -ry * 0.55, r * 0.4, r * 0.1, -0.1, 0, 7); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(r * 0.52, -r * 0.15, r * 0.19, 0, 7); x.fill(); x.fillStyle = '#111'; x.beginPath(); x.arc(r * 0.57, -r * 0.15, r * 0.1, 0, 7); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(r * 0.6, -r * 0.2, r * 0.035, 0, 7); x.fill();
    if (o.goldTrim) { x.strokeStyle = '#ffedb0'; x.lineWidth = 2.5; x.beginPath(); x.ellipse(0, 0, rx, ry, 0, 0, 7); x.stroke(); }
    if (o.sparkle) { x.fillStyle = '#fffbe0'; star4(r * 0.15, -r * 0.35, 7); star4(-r * 0.4, r * 0.1, 5); star4(r * 0.35, r * 0.25, 5); }
  }
  // 먹이 물고기: 작으면 홀쭉하고 무늬 하나, 크면 넓적하고 줄무늬·점·지느러미가 큼
  function fishSpr(col, bucket) {
    var b = bucket || 0;
    return A.sprite('fish' + col + 'b' + b, 120, 80, function (x) {
      x.translate(66, 40);
      paintFish(x, { col: col, belly: '#ffffff', stripes: b === 0 ? 1 : 2, spots: b === 0 ? 0 : (b === 1 ? 2 : 4), fin: 0.7 + b * 0.25, tail: 1 + b * 0.15, slim: b === 0 });
    });
  }
  // 플레이어 성장 단계별 모습: 커질수록 색이 깊어지고, 줄무늬·점·지느러미·금빛 배가 늘어남
  function playerOpt(stage) {
    var cols = ['#7fd8ff', '#7fd8ff', '#4dd8ff', '#4dd8ff', '#2fb9ef', '#2fb9ef', '#1f9fe0', '#1f9fe0', '#2f8fe8', '#2f7fe8'];
    return { col: cols[stage - 1] || '#2f7fe8', belly: stage >= 9 ? '#ffd166' : (stage >= 5 ? '#ffe9a8' : '#dff6ff'),
      stripes: stage < 3 ? 0 : (stage < 5 ? 1 : (stage < 7 ? 2 : 3)), spots: stage < 4 ? 0 : (stage < 7 ? 2 : (stage < 9 ? 4 : 6)),
      fin: 0.6 + stage * 0.08, tail: stage < 7 ? 1 : (stage < 9 ? 1.25 : 1.5), crown: stage >= 9, goldTrim: stage >= 10 };
  }
  function playerSpr(stage) {
    return A.sprite('fishP' + stage, 170, 100, function (x) { x.translate(85, 50); paintFish(x, playerOpt(stage)); });
  }
  // 황금 물고기: 금빛 그라데이션 몸통에 별 반짝임과 금테
  function goldSpr() {
    return A.sprite('fishGold', 150, 90, function (x) { x.translate(75, 45); paintFish(x, { col: '#ffd166', belly: '#fff3b0', stripes: 2, spots: 3, fin: 1.2, tail: 1.3, stripeCol: 'rgba(150,95,0,.35)', spotCol: 'rgba(150,95,0,.35)', goldTrim: true, sparkle: true }); });
  }
  function drawFish(c, x, y, r, col, face, ring, gold, danger) {
    var spr = gold ? goldSpr() : fishSpr(col, r < 26 ? 0 : (r < 46 ? 1 : 2)), k = r / 36, t = S.time, i;
    c.save(); c.translate(x, y); c.scale(face, 1); c.rotate(Math.sin(t * 6 + x * 0.05) * 0.04);
    if (gold) { // 황금빛 후광과 주위를 도는 반짝이
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.35 + 0.15 * Math.sin(t * 5); A.draw(c, A.glowDot('#ffd166', 12), 0, 0, r / 14); c.restore();
      for (i = 0; i < 3; i++) { var an = t * 1.2 + i * 2.1, px = Math.cos(an) * r * 1.15, py = Math.sin(an) * r * 0.7; c.save(); c.globalAlpha = 0.4 + 0.4 * Math.sin(t * 6 + i * 2); c.fillStyle = '#fff8c8'; c.fillRect(px - 1, py - 5, 2, 10); c.fillRect(px - 5, py - 1, 10, 2); c.restore(); }
    }
    if (gold) c.drawImage(spr, -75 * k, -45 * k, 150 * k, 90 * k); else c.drawImage(spr, -66 * k, -40 * k, 120 * k, 80 * k);
    if (ring) { c.strokeStyle = ring; c.lineWidth = 3; c.setLineDash ? c.setLineDash([8, 6]) : 0; c.beginPath(); c.ellipse(-r * 0.15, 0, r * 1.3 + 4, r * 0.62 + 8, 0, 0, 7); c.stroke(); if (c.setLineDash) c.setLineDash([]); }
    if (danger) { c.save(); c.globalAlpha = 0.3 + 0.25 * Math.sin(t * 8); c.strokeStyle = '#ff4d6d'; c.lineWidth = 3; c.beginPath(); c.ellipse(-r * 0.15, 0, r * 1.3 + 10 + 2 * Math.sin(t * 8), r * 0.62 + 14 + 2 * Math.sin(t * 8), 0, 0, 7); c.stroke(); c.restore(); }
    c.restore();
  }
  function drawPlayer(c, x, y, r, face) {
    var spr = playerSpr(size), k = r / 36, t = S.time;
    c.save(); c.translate(x, y); c.scale(face, 1); c.rotate(Math.sin(t * 6 + x * 0.05) * 0.04);
    c.drawImage(spr, -85 * k, -50 * k, 170 * k, 100 * k);
    c.restore();
  }
  function seaSpr() { var W0 = W, H0 = H; return A.sprite('fishsea' + W + 'x' + H, W, H, function (x) { x.scale(W0 / 540, H0 / 960); var W = 540, H = 960; // 세로(540x960) 기준 그림을 화면 크기에 맞춤
    var g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0c5a80'); g.addColorStop(0.5, '#063450'); g.addColorStop(1, '#021422'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (var i = 0; i < 3; i++) { x.fillStyle = 'rgba(10,40,60,.5)'; x.beginPath(); x.moveTo(0, H); for (var xx = 0; xx <= W; xx += 20) x.lineTo(xx, 700 + i * 60 - Math.abs(Math.sin(xx * 0.01 + i * 2)) * (120 - i * 30)); x.lineTo(W, H); x.fill(); }
    var sg = x.createLinearGradient(0, 880, 0, H); sg.addColorStop(0, '#c8a86a'); sg.addColorStop(1, '#6a5030'); x.fillStyle = sg; x.beginPath(); x.moveTo(0, H); for (xx = 0; xx <= W; xx += 20) x.lineTo(xx, 900 + Math.sin(xx * 0.02) * 10); x.lineTo(W, H); x.fill();
    for (i = 0; i < 60; i++) { x.fillStyle = 'rgba(80,60,30,.4)'; x.fillRect(Math.random() * W, 905 + Math.random() * 55, 2, 1); }
    // 바위·산호
    [[60, 905, 40], [470, 900, 50], [300, 915, 26]].forEach(function (r) { var rg = x.createRadialGradient(r[0] - 10, r[1] - 18, 3, r[0], r[1], r[2]); rg.addColorStop(0, '#5a6a7a'); rg.addColorStop(1, '#1a2430'); x.fillStyle = rg; x.beginPath(); x.ellipse(r[0], r[1], r[2], r[2] * 0.65, 0, Math.PI, 0); x.fill(); });
    function coral(cx, cy, col, n) { x.strokeStyle = col; x.lineCap = 'round'; (function br(px, py, a, len, d) { if (d > n) return; var ex = px + Math.cos(a) * len, ey = py + Math.sin(a) * len; x.lineWidth = 7 - d * 1.4; x.beginPath(); x.moveTo(px, py); x.lineTo(ex, ey); x.stroke(); br(ex, ey, a - 0.45, len * 0.75, d + 1); br(ex, ey, a + 0.4, len * 0.7, d + 1); })(cx, cy, -Math.PI / 2, 34, 0); }
    coral(120, 905, '#ff6a8a', 4); coral(420, 900, '#ffa04a', 4); coral(220, 912, '#c070ff', 3);
    // 불가사리·조개: 모래 위 작은 소품
    function star5(cx, cy, rr, col) { x.fillStyle = col; x.beginPath(); for (var si = 0; si < 10; si++) { var an = -Math.PI / 2 + si * Math.PI / 5, rad = si % 2 ? rr * 0.45 : rr, px = cx + Math.cos(an) * rad, py = cy + Math.sin(an) * rad; if (si === 0) x.moveTo(px, py); else x.lineTo(px, py); } x.closePath(); x.fill(); }
    star5(90, 925, 12, '#ff9a5c'); star5(455, 930, 10, '#ff7aa8');
    x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 2;
    [[180, 928], [350, 922]].forEach(function (s) { x.beginPath(); x.arc(s[0], s[1], 9, Math.PI, 0); x.stroke(); x.beginPath(); x.moveTo(s[0] - 9, s[1]); x.lineTo(s[0] + 9, s[1]); x.stroke(); });
    for (i = 0; i < 12; i++) { x.globalAlpha = 0.25; x.fillStyle = '#bfe9ff'; x.beginPath(); x.arc(Math.random() * W, 650 + Math.random() * 200, 1.2, 0, 7); x.fill(); }
    for (i = 0; i < 18; i++) { x.globalAlpha = 0.5; x.fillStyle = '#9ef'; x.beginPath(); x.arc(Math.random() * W, Math.random() * 600, 1, 0, 7); x.fill(); }
    x.globalAlpha = 1;
  }); }
  function render(c) {
    var o = fx.offset(), t = S.time;
    c.save(); c.translate(o[0], o[1]);
    c.drawImage(seaSpr(), -10, -10, W + 20, H + 20);
    // 물결 무늬 빛: 너울지듯 살짝 흔들리는 빛줄기
    for (var k = 0; k < 6; k++) { var rx0 = 40 + k * 95 + Math.sin(t * 0.5 + k) * 24, ra = 0.04 + 0.02 * Math.sin(t * 0.7 + k * 1.3); c.fillStyle = 'rgba(200,240,255,' + ra.toFixed(3) + ')'; c.beginPath(); c.moveTo(rx0, 0); c.lineTo(rx0 + 55, 0); c.lineTo(rx0 - 25, H); c.lineTo(rx0 - 80, H); c.fill(); }
    // 멀리 헤엄치는 희미한 물고기 실루엣과 떠다니는 플랑크톤
    for (k = 0; k < 3; k++) { var sx = ((t * 14 + k * 290) % (W + 260)) - 130, sy = 150 + k * 190; c.save(); c.globalAlpha = 0.08; c.drawImage(fishSpr('#0a2a40', 0), sx - 40, sy - 26, 80, 53); c.restore(); }
    for (k = 0; k < 24; k++) { var px = (k * 137 + 40) % W, py = 90 + ((k * 89 + t * 8) % (H - 180)); c.fillStyle = 'rgba(190,235,255,' + (0.1 + 0.08 * Math.sin(t + k)).toFixed(3) + ')'; c.beginPath(); c.arc(px, py, 1.6, 0, 7); c.fill(); }
    bubbles.forEach(function (b) { b.y -= 60 / 60; var bx = b.x + Math.sin(b.y * 0.05) * 6; c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5; c.beginPath(); c.arc(bx, b.y, b.r, 0, 7); c.stroke(); c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(bx - b.r * 0.35, b.y - b.r * 0.35, Math.max(1, b.r * 0.22), 0, 7); c.fill(); });
    bubbles = bubbles.filter(function (b) { return b.y > -10; });
    // 해초: 물결에 흔들리는 잎, 높낮이와 색을 달리해 깊이감
    for (var x = 0; x < W; x += 26) { var sw = Math.sin(t * 1.5 + x) * 12, hh = 55 + (x * 7) % 55; c.fillStyle = (x / 26) % 2 ? '#1a6a3a' : '#22804a'; c.beginPath(); c.moveTo(x, H); c.quadraticCurveTo(x + 8 + sw, H - hh * 0.6, x + 14 + sw * 1.4, H - hh); c.quadraticCurveTo(x + 18 + sw, H - hh * 0.5, x + 20, H); c.fill(); }
    var pr = P ? rFor(size) : 20;
    (fish || []).forEach(function (f) { drawFish(c, f.x, f.y, f.r, f.c, f.vx > 0 ? 1 : -1, P ? (f.r < pr * 0.95 ? 'rgba(125,255,155,.7)' : 'rgba(255,77,109,.8)') : null, f.gold, P ? f.r >= pr * 0.95 : false); });
    if (!fish) { drawFish(c, W * 0.28, H * 0.42, 30, '#ffb547', 1); drawFish(c, W * 0.7, H * 0.62, 60, '#ff7aa8', -1); drawFish(c, W * 0.48, H * 0.79, 20, '#7dff9b', 1); }
    if (P && dyingT <= 0 && !(inv > 0 && Math.floor(inv * 10) % 2)) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.6; A.draw(c, A.glowDot('#4dd8ff', 10), P.x, P.y, pr / 18); c.restore(); drawPlayer(c, P.x, P.y, pr, P.face); }
    // 가까이 다가온 큰 물고기가 있으면 화면 가장자리가 붉게 맥동
    if (P && S.state === 'playing' && dyingT <= 0) { var near = 99; (fish || []).forEach(function (f) { if (f.r >= pr * 0.95) near = Math.min(near, Math.hypot(f.x - P.x, f.y - P.y) / (pr + f.r)); }); if (near < 1.6) { c.save(); c.globalAlpha = (1.6 - near) / 1.6 * (0.22 + 0.12 * Math.sin(t * 8)); c.strokeStyle = '#ff4d6d'; c.lineWidth = 12; A.rr(c, 6, 6, W - 12, H - 12, 18); c.stroke(); c.restore(); } }
    // 화면 밖에서 다가오는 위험한 물고기 경고: 가장자리 붉은 띠와 느낌표 삼각형
    if (P && S.state === 'playing') (fish || []).forEach(function (f) { if (f.r >= pr * 0.95 && (f.x < 0 || f.x > W) && f.x * f.vx < W * f.vx / 2 + 1) { var ex = f.x < 0 ? 18 : W - 18, wa = 0.6 + Math.sin(t * 12) * 0.3; c.globalAlpha = wa * 0.5; c.fillStyle = '#ff4d6d'; c.fillRect(f.x < 0 ? 0 : W - 8, 0, 8, H); c.globalAlpha = wa; c.beginPath(); c.moveTo(ex + (f.x < 0 ? -12 : 12), f.y); c.lineTo(ex + (f.x < 0 ? 8 : -8), f.y - 14); c.lineTo(ex + (f.x < 0 ? 8 : -8), f.y + 14); c.fill(); c.fillStyle = '#fff'; c.font = '800 18px "Pretendard Variable",system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', ex, f.y + 1); c.globalAlpha = 1; } });
    fx.draw(c); c.restore(); fx.drawFlash(c, W, H);
    // 다음 크기까지 남은 양 (아래 막대)
    if (P && S.state === 'playing' && dyingT <= 0) { var nd = 5 + size * 3, bw = W - 40; c.fillStyle = 'rgba(0,0,0,.4)'; A.rr(c, 20, H - 26, bw, 12, 6); c.fill(); c.fillStyle = size >= MAXS ? '#ffd166' : '#4dd8ff'; A.rr(c, 20, H - 26, Math.max(12, bw * (size >= MAXS ? 1 : Math.min(1, xp / nd))), 12, 6); c.fill();
      c.fillStyle = '#fff'; c.font = '700 15px "Pretendard Variable",system-ui'; c.textAlign = 'left'; c.textBaseline = 'bottom'; c.fillText(size >= MAXS ? '최대 크기! 먹을수록 보너스' : '다음 크기 ' + (size + 1) + '까지', 22, H - 30); }
    if (P && tutOn) tutDraw(c, TOP + 70, '끄는 쪽으로 헤엄 · 초록 테두리만 먹어요', '방향키로 헤엄 · 초록 테두리만 먹어요');
  }
  var last = '';
  function hud() { var k = score + '|' + size + '|' + eaten + '|' + combo; if (k === last) return; last = k; document.getElementById('hA').textContent = A.fmt(score); document.getElementById('hB').textContent = size >= MAXS ? 'MAX' : size; document.getElementById('hMult').textContent = combo > 1 ? '×' + Math.min(5, combo) : ''; document.getElementById('hC').textContent = eaten; }
  var stage = document.getElementById('stage');
  stage.addEventListener('pointerdown', function (e) { if (S.state !== 'playing') return; drag = S.toLocal(e); drag.id = e.pointerId; try { stage.setPointerCapture(e.pointerId); } catch (er) {} });
  stage.addEventListener('pointermove', function (e) { if (drag && drag.id === e.pointerId) { var p = S.toLocal(e); drag.x = p.x; drag.y = p.y; } });
  stage.addEventListener('pointerup', function () { drag = null; });
  var S = new A.Shell({ id: 'fishy', W: W, H: H, land: [960, 600], onResize: geo, reset: reset, update: update, idle: function (dt) { fx.update(dt); }, render: render,
    keydown: function (e) { keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = true; }, keyup: function (e) { keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false; } });
  // 가로 화면: 점수판을 오른쪽 패널로 옮김 (게임판 위 점수판은 가로에서 숨김)
  (function () {
    var hudEl = document.querySelector('.g-hud'); if (!hudEl || !S.panelSlot) return; hudEl.setAttribute('data-land-hide', '');
    var lbs = hudEl.querySelectorAll('.h-lb'), ids = ['hA', 'hB', 'hC'], html = '<div class="g-card gp-stats">';
    for (var i = 0; i < 3; i++) html += '<div><span>' + lbs[i].textContent + '</span><b id="p' + ids[i] + '"></b></div>';
    S.panelSlot.innerHTML = html + '</div><div class="g-card" id="phMult" style="font-weight:800;font-size:17px;color:var(--gold);text-align:center"></div>' + '';
    ids.concat('hMult').forEach(function (id) {
      var src = document.getElementById(id), dst = document.getElementById('p' + id); if (!src || !dst) return;
      function cp() { dst.textContent = src.textContent; dst.style.color = src.style.color; if (id === 'hMult') dst.style.display = src.textContent ? '' : 'none'; }
      cp(); new MutationObserver(cp).observe(src, { childList: true, characterData: true, subtree: true, attributes: true });
    });
  })();
})();
