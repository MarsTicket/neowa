(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960, TOP = 70;
  var fx = new A.FX();
  var P, foes = [], shots = [], lasers = [], orbs = [], time = 0, score = 0, orbN = 0, bombs = 0, dirT = 0, dyingT = 0, keys = {}, drag = null, orbT = 0, grid = [], pend = [], grazeN = 0;

  // 첫 판 안내: 처음 80px 움직일 때까지 (neowa_dodge_tut = 1 이면 안 보임)
  var tut = A.get('neowa_dodge_tut', '') !== '1', tutMove = 0, restT = 0, nextRest = 40;
  function tutDone() { if (tut) { tut = false; A.set('neowa_dodge_tut', '1'); } }
  function drawTut(c, x, y, msg) {
    c.save(); c.font = '700 19px "Pretendard Variable",system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle';
    var w = c.measureText(msg).width + 40, a = 0.6 + Math.sin(S.time * 5) * 0.4;
    c.fillStyle = 'rgba(20,4,10,.88)'; A.rr(c, x - w / 2, y - 23, w, 46, 23); c.fill();
    c.strokeStyle = '#ff4d6d'; c.lineWidth = 2; c.globalAlpha = 0.5 + a * 0.5; c.stroke(); c.globalAlpha = 1;
    c.fillStyle = '#fff'; c.fillText(msg, x, y + 1);
    // 좌우로 왔다 갔다 하는 화살표
    var ax = Math.sin(S.time * 3) * 40; c.fillStyle = '#ff4d6d';
    c.beginPath(); c.moveTo(x + ax - 30, y + 46); c.lineTo(x + ax - 16, y + 38); c.lineTo(x + ax - 16, y + 54); c.fill();
    c.beginPath(); c.moveTo(x + ax + 30, y + 46); c.lineTo(x + ax + 16, y + 38); c.lineTo(x + ax + 16, y + 54); c.fill();
    c.restore();
  }
  function reset() {
    P = { x: W / 2, y: H * 0.65, r: 10, inv: 1 };
    foes = []; shots = []; lasers = []; orbs = []; time = 0; score = 0; orbN = 0; bombs = 0; dirT = 1.2; dyingT = 0; orbT = 2; keys = {}; drag = null; pend = []; grazeN = 0; tutMove = 0; restT = 0; nextRest = 40; A.music.tempo(1);
    fx.clear(); hud();
  }
  // 공격 패턴 감독: 시간이 갈수록 강하고 자주
  function director() {
    var lv = Math.min(1, time / 90), r = Math.random();
    var opts = ['rain', 'seeker'];
    if (time > 8) opts.push('laser');
    if (time > 15) opts.push('ring');
    if (time > 25) opts.push('cross', 'seeker');
    if (time > 40) opts.push('spiral');
    var k = A.pick(opts);
    if (k === 'rain') { var n = 6 + Math.floor(lv * 8), side = A.irand(0, 3); for (var i = 0; i < n; i++) edgeShot(side, i / n); }
    if (k === 'seeker') { A.sfx('whoosh', 0.8); for (var j = 0; j < 1 + Math.floor(lv * 2); j++) foes.push({ x: A.rand(40, W - 40), y: TOP - 20, vx: 0, vy: 0, life: 6 + lv * 3, sp: 150 + lv * 90, kind: A.irand(0, 2) }); }
    if (k === 'laser') { A.sfx('warn'); var cnt = 1 + Math.floor(lv * 2.5); for (var q = 0; q < cnt; q++) { var hor = Math.random() < 0.5; lasers.push({ hor: hor, pos: hor ? A.rand(TOP + 40, H - 40) : A.rand(30, W - 30), warn: 1.1 - lv * 0.35, on: 0.45, w: 26 }); } }
    if (k === 'ring') { A.sfx('charge', 1.2); var cx = A.rand(80, W - 80), cy = A.rand(TOP + 80, H * 0.45), m = 12 + Math.floor(lv * 10); for (var z = 0; z < m; z++) { var a = z / m * Math.PI * 2; shots.push({ x: cx, y: cy, vx: Math.cos(a) * 190, vy: Math.sin(a) * 190, r: 8, delay: 0.5, pat: 'ring' }); } fx.ring(cx, cy, '#ff4d6d', 90, 0.5); }
    if (k === 'cross') { [[0, TOP], [W, TOP], [0, H], [W, H]].forEach(function (c) { var a = Math.atan2(P.y - c[1], P.x - c[0]); for (var s = -1; s <= 1; s++) shots.push({ x: c[0], y: c[1], vx: Math.cos(a + s * 0.15) * 260, vy: Math.sin(a + s * 0.15) * 260, r: 8, pat: 'cross' }); }); }
    if (k === 'spiral') { var sx = W / 2, sy = TOP + 120; for (var u = 0; u < 36; u++) pend.push({ t: u * 0.07, x: sx, y: sy, a: u * 0.5 }); }
    dirT = Math.max(0.55, 2.0 - lv * 1.4) * A.rand(0.8, 1.2);
  }
  function edgeShot(side, f) {
    var sp = 230 + Math.min(1, time / 90) * 160, x, y, vx = 0, vy = 0;
    if (side === 0) { x = f * W + 20; y = TOP - 10; vy = sp; }
    else if (side === 1) { x = W + 10; y = TOP + f * (H - TOP); vx = -sp; }
    else if (side === 2) { x = f * W + 20; y = H + 10; vy = -sp; }
    else { x = -10; y = TOP + f * (H - TOP); vx = sp; }
    shots.push({ x: x, y: y, vx: vx, vy: vy, r: 9, delay: f * 0.6, pat: 'rain' });
  }
  function bomb() {
    if (bombs <= 0 || dyingT > 0) return;
    bombs--; pend = []; fx.ring(P.x, P.y, '#ffd166', 700, 0.8); fx.flashIt('#ffd166', 0.5); fx.shake(8, 0.3); A.sfx('bigboom');
    shots.forEach(function (s) { fx.burst(s.x, s.y, '#ff8fb8', 3, 120, 0.3, 2); }); foes.forEach(function (f) { fx.burst(f.x, f.y, '#ff4d6d', 10, 200, 0.4, 3); });
    score += (shots.length + foes.length * 5) * 5; shots = []; foes = []; lasers = []; P.inv = 1; hud();
  }
  function die() {
    if (dyingT > 0 || P.inv > 0) return;
    dyingT = 1.2; fx.burst(P.x, P.y, '#ffffff', 30, 420, 0.9, 4); fx.burst(P.x, P.y, '#ff4d6d', 40, 380, 0.8, 4);
    fx.shake(12, 0.5); fx.flashIt('#ff2244', 0.6); A.sfx('hurt'); A.vibrate(200);
  }
  function update(dt) {
    fx.update(dt);
    if (dyingT > 0) {
      dyingT -= dt; moveAll(dt);
      if (dyingT <= 0) S.gameOver(Math.floor(score), [['버틴 시간', time.toFixed(1) + '초'], ['스침', String(grazeN)], ['에너지', String(orbN)]]);
      return;
    }
    time += dt; score += dt * 10;
    if (P.inv > 0) P.inv -= dt;
    var kx = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0), ky = (keys.ArrowDown || keys.s ? 1 : 0) - (keys.ArrowUp || keys.w ? 1 : 0);
    var ox = P.x, oy = P.y;
    if (kx || ky) { var l = Math.hypot(kx, ky); P.x += kx / l * 420 * dt; P.y += ky / l * 420 * dt; }
    P.x = A.clamp(P.x, 14, W - 14); P.y = A.clamp(P.y, TOP + 14, H - 14);
    // 40초마다 6초 '숨 고르기': 새 공격이 멈추고 에너지가 쏟아짐 (긴장-휴식 리듬)
    if (time >= nextRest) { nextRest += 40; restT = 6; S.banner('숨 고르기', '에너지를 모으세요!'); A.sfx('power'); }
    if (restT > 0) { restT -= dt; if (restT <= 0) { dirT = 1.0; S.banner('다시 시작', '더 거세집니다'); A.sfx('level'); } }
    else { dirT -= dt; if (dirT <= 0) director(); }
    // 예약된 탄(나선 패턴): 게임 시간 기준이라 일시정지·다시 하기와 꼬이지 않음
    for (var pi = pend.length - 1; pi >= 0; pi--) { var pq = pend[pi]; pq.t -= dt; if (pq.t <= 0) { shots.push({ x: pq.x, y: pq.y, vx: Math.cos(pq.a) * 210, vy: Math.sin(pq.a) * 210, r: 8, pat: 'spiral' }); pend.splice(pi, 1); } }
    orbT -= dt; if (orbT <= 0) { orbs.push({ x: A.rand(40, W - 40), y: A.rand(TOP + 60, H - 60), t: 0 }); orbT = restT > 0 ? 0.45 : A.rand(2.5, 4); }
    moveAll(dt);
    // 충돌
    var i;
    for (i = 0; i < shots.length; i++) {
      var s = shots[i]; if (s.delay > 0) continue;
      var sd = Math.hypot(s.x - P.x, s.y - P.y);
      if (sd < s.r + P.r - 3) die();
      else if (!s.gz && sd < s.r + P.r + 16 && P.inv <= 0) { // 스침(그레이즈) 보너스
        s.gz = true; grazeN++; score += 10; fx.spark(P.x, P.y, '#9ff3ff', (P.x - s.x) * 3, (P.y - s.y) * 3, 0.25, 2.2);
        if (grazeN % 5 === 0) { fx.text(P.x, P.y - 28, '스침 ×' + grazeN, '#9ff3ff', 16); A.sfx('tick', 1.6); }
      }
    }
    for (i = 0; i < foes.length; i++) if (Math.hypot(foes[i].x - P.x, foes[i].y - P.y) < 22) die();
    for (i = 0; i < lasers.length; i++) { var L = lasers[i]; if (L.warn <= 0 && L.on > 0) { if (L.hor ? Math.abs(P.y - L.pos) < L.w / 2 + P.r - 4 : Math.abs(P.x - L.pos) < L.w / 2 + P.r - 4) die(); } }
    for (i = orbs.length - 1; i >= 0; i--) {
      var o = orbs[i]; o.t += dt;
      if (Math.hypot(o.x - P.x, o.y - P.y) < 30) {
        orbs.splice(i, 1); orbN++; score += 100; fx.burst(o.x, o.y, '#ffd166', 14, 220, 0.5, 3); fx.text(o.x, o.y - 20, '+100', '#ffd166', 18); A.sfx('coin', 1 + (orbN % 5) * 0.06, A.clamp(o.x / W * 2 - 1, -1, 1));
        if (orbN % 5 === 0) { bombs++; fx.text(P.x, P.y - 40, '폭탄 +1 (두 번 탭)', '#ffd166', 18); A.sfx('gold'); }
      } else if (o.t > 6) orbs.splice(i, 1);
    }
    tutMove += Math.hypot(P.x - ox, P.y - oy); if (tut && tutMove > 80) tutDone();
    if (restT <= 0 && Math.floor(time) % 30 === 0 && Math.floor(time - dt) % 30 !== 0 && time > 1 && Math.floor(time) % 40 !== 0) { S.banner(Math.floor(time) + '초', '더 거세집니다'); A.sfx('level'); A.music.tempo(Math.min(1.15, 1 + Math.floor(time / 30) * 0.03)); }
    hud();
  }
  var usedBombs = 0;
  function moveAll(dt) {
    var i;
    for (i = shots.length - 1; i >= 0; i--) { var s = shots[i]; if (s.delay > 0) { s.delay -= dt; continue; } s.x += s.vx * dt; s.y += s.vy * dt; if (s.x < -40 || s.x > W + 40 || s.y < TOP - 60 || s.y > H + 40) shots.splice(i, 1); }
    for (i = foes.length - 1; i >= 0; i--) {
      var f = foes[i], a = Math.atan2(P.y - f.y, P.x - f.x);
      f.vx = A.lerp(f.vx, Math.cos(a) * f.sp, dt * 1.6); f.vy = A.lerp(f.vy, Math.sin(a) * f.sp, dt * 1.6);
      f.x += f.vx * dt; f.y += f.vy * dt; f.life -= dt;
      if (Math.random() < 0.4) fx.spark(f.x, f.y, '#ff4d6d', -f.vx * 0.2, -f.vy * 0.2, 0.3, 2);
      if (f.life <= 0) { fx.burst(f.x, f.y, '#ff4d6d', 12, 200, 0.4, 3); A.sfx('boom', 1.4, A.clamp(f.x / W * 2 - 1, -1, 1)); foes.splice(i, 1); score += 20; }
    }
    for (i = lasers.length - 1; i >= 0; i--) {
      var L = lasers[i];
      if (L.warn > 0) { L.warn -= dt; if (L.warn <= 0) { A.sfx('laser', 1, L.hor ? 0 : A.clamp(L.pos / W * 2 - 1, -1, 1)); fx.shake(4, 0.15); } }
      else { L.on -= dt; if (L.on <= 0) lasers.splice(i, 1); }
    }
  }
  /* 그림: 붉은 공허 배경(성운 + 별 + 먼지) + 육각 격자, 드론 3종, 패턴별 탄, 에너지 결정, 폭탄, 영혼 코어(플레이어) */
  function star4(x, cx, cy, r) {
    x.beginPath(); x.moveTo(cx, cy - r);
    x.quadraticCurveTo(cx + r * 0.22, cy - r * 0.22, cx + r, cy);
    x.quadraticCurveTo(cx + r * 0.22, cy + r * 0.22, cx, cy + r);
    x.quadraticCurveTo(cx - r * 0.22, cy + r * 0.22, cx - r, cy);
    x.quadraticCurveTo(cx - r * 0.22, cy - r * 0.22, cx, cy - r);
    x.fill();
  }
  var BG = A.sprite('ddbg', W, H, function (x) {
    var g = x.createRadialGradient(W / 2, H * 0.55, 40, W / 2, H * 0.55, H * 0.75); g.addColorStop(0, '#2a0818'); g.addColorStop(0.6, '#10040c'); g.addColorStop(1, '#040106');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    // 은은한 성운: 어두운 자주, 보라, 청록 덩어리 4개 (탄막 판 읽기를 방해하지 않게 옅게)
    var neb = [[W * 0.2, H * 0.25, 190, 'rgba(120,30,70,.20)'], [W * 0.85, H * 0.4, 170, 'rgba(70,30,120,.16)'], [W * 0.3, H * 0.8, 200, 'rgba(20,70,90,.14)'], [W * 0.75, H * 0.9, 150, 'rgba(120,30,70,.14)']];
    neb.forEach(function (n) { var rg = x.createRadialGradient(n[0], n[1], 0, n[0], n[1], n[2]); rg.addColorStop(0, n[3]); rg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = rg; x.fillRect(n[0] - n[2], n[1] - n[2], n[2] * 2, n[2] * 2); });
    var i;
    for (i = 0; i < 110; i++) { x.globalAlpha = 0.15 + Math.random() * 0.5; x.fillStyle = Math.random() < 0.75 ? '#ffb0c0' : '#bfefff'; var sz = Math.random() < 0.85 ? 1 : 2; x.fillRect(Math.random() * W, Math.random() * H, sz, sz); }
    // 가장자리 비네트: 가운데가 살짝 밝고 모서리가 어두움
    var vg = x.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, H * 0.72); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.38)');
    x.globalAlpha = 1; x.fillStyle = vg; x.fillRect(0, 0, W, H);
  });
  // 천천히 흘러내리는 먼지층: 배경 위에 두 장을 이어 붙여 움직임 (투명도 낮게)
  var DUST = A.sprite('dddust', W, H, function (x) {
    var i, cols = ['#ffb0c0', '#bfefff', '#ffd166'];
    for (i = 0; i < 46; i++) {
      x.globalAlpha = 0.12 + Math.random() * 0.3; x.fillStyle = cols[i % 3];
      var r = 1 + Math.random() * 2; x.beginPath(); x.arc(Math.random() * W, Math.random() * H, r, 0, 7); x.fill();
    }
    x.globalAlpha = 1;
  });
  var HEX = A.sprite('ddhex', W, H, function (x) {
    var r = 26, hw = r * Math.sqrt(3);
    x.strokeStyle = '#ff4d6d'; x.lineWidth = 1.2;
    for (var row = -1; row * r * 1.5 < H + r; row++) for (var col = -1; col * hw < W + hw; col++) {
      var cx = col * hw + (row % 2 ? hw / 2 : 0), cy = row * r * 1.5;
      var dd = Math.hypot(cx - W / 2, cy - H * 0.55) / (H * 0.7); x.globalAlpha = Math.max(0.15, 1 - dd);
      x.beginPath(); for (var k = 0; k < 6; k++) { var a = Math.PI / 6 + k * Math.PI / 3; x.lineTo(cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (r - 2)); } x.closePath(); x.stroke();
    }
    x.globalAlpha = 1;
  });
  // 드론 3종: 0 정찰형(가는 화살), 1 추적형(육각 + 큰 눈), 2 돌격형(집게발 + 핵)
  function droneSpr(key, kind) {
    return A.sprite(key, 44, 44, function (x) {
      x.translate(22, 22);
      var g;
      if (kind === 0) {
        g = x.createLinearGradient(-10, -10, 12, 10); g.addColorStop(0, '#ffd0da'); g.addColorStop(1, '#b01038');
        x.fillStyle = '#8a0a28';
        x.beginPath(); x.moveTo(-2, -8); x.lineTo(-12, -14); x.lineTo(-7, -4); x.closePath(); x.fill();
        x.beginPath(); x.moveTo(-2, 8); x.lineTo(-12, 14); x.lineTo(-7, 4); x.closePath(); x.fill();
        x.fillStyle = g; x.beginPath(); x.moveTo(17, 0); x.lineTo(-8, -9); x.lineTo(-3, 0); x.lineTo(-8, 9); x.closePath(); x.fill();
        x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1; x.beginPath(); x.moveTo(14, 0); x.lineTo(-5, 0); x.stroke();
        x.fillStyle = '#2a0010'; x.beginPath(); x.ellipse(5, 0, 3.6, 2.4, 0, 0, 7); x.fill();
        x.fillStyle = '#ff9a3a'; x.beginPath(); x.ellipse(6, -0.6, 1.5, 1, 0, 0, 7); x.fill();
      } else if (kind === 1) {
        g = x.createLinearGradient(-12, -12, 12, 12); g.addColorStop(0, '#ff9a5c'); g.addColorStop(1, '#a02020');
        x.fillStyle = '#7a1020';
        x.beginPath(); x.moveTo(-8, -7); x.lineTo(-16, -11); x.lineTo(-12, -2); x.closePath(); x.fill();
        x.beginPath(); x.moveTo(-8, 7); x.lineTo(-16, 11); x.lineTo(-12, 2); x.closePath(); x.fill();
        x.fillStyle = g; x.beginPath();
        for (var k = 0; k < 6; k++) { var a = k * Math.PI / 3; if (k === 0) x.moveTo(Math.cos(a) * 13, Math.sin(a) * 13); else x.lineTo(Math.cos(a) * 13, Math.sin(a) * 13); }
        x.closePath(); x.fill();
        x.strokeStyle = 'rgba(255,220,200,.6)'; x.lineWidth = 1.2; x.stroke();
        x.fillStyle = '#2a0010'; x.beginPath(); x.arc(1, 0, 5.4, 0, 7); x.fill();
        x.fillStyle = '#ffd166'; x.beginPath(); x.arc(2, -0.6, 2.4, 0, 7); x.fill();
        x.fillStyle = '#fff'; x.beginPath(); x.arc(2.8, -1.4, 0.9, 0, 7); x.fill();
      } else {
        g = x.createLinearGradient(-12, 0, 16, 0); g.addColorStop(0, '#8a0a28'); g.addColorStop(1, '#ff2e63');
        x.fillStyle = g;
        x.beginPath(); x.moveTo(-10, -5); x.lineTo(15, -9); x.lineTo(17, -3); x.lineTo(-2, 0); x.closePath(); x.fill();
        x.beginPath(); x.moveTo(-10, 5); x.lineTo(15, 9); x.lineTo(17, 3); x.lineTo(-2, 0); x.closePath(); x.fill();
        x.fillStyle = '#5c0618'; x.beginPath(); x.moveTo(-12, 0); x.lineTo(-4, -6); x.lineTo(-4, 6); x.closePath(); x.fill();
        var cg = x.createRadialGradient(2, 0, 0, 2, 0, 6); cg.addColorStop(0, '#ffffff'); cg.addColorStop(0.5, '#ff8fb0'); cg.addColorStop(1, '#c01040');
        x.fillStyle = cg; x.beginPath(); x.arc(2, 0, 5, 0, 7); x.fill();
        x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 1; x.beginPath(); x.moveTo(13, -6); x.lineTo(6, -2); x.stroke(); x.beginPath(); x.moveTo(13, 6); x.lineTo(6, 2); x.stroke();
      }
    });
  }
  var DRONES = [droneSpr('dddrone0', 0), droneSpr('dddrone1', 1), droneSpr('dddrone2', 2)];
  var KIND_GLOW = ['#ff4d6d', '#ff7a45', '#ff2e63'];
  // 패턴별 탄 색: 비 분홍, 링 보라, 크로스 호박, 나선 주황빨강 (모양도 다르게)
  var SHOT_GLOW = { rain: A.glowDot('#ff4d8b', 5), ring: A.glowDot('#c05cff', 5), cross: A.glowDot('#ff9a3a', 5), spiral: A.glowDot('#ff6a3d', 5) };
  function drawShotCore(c, s, t, i) {
    var p = s.pat || 'rain', r = s.r * 0.45;
    if (p === 'ring') {
      c.fillStyle = 'rgba(240,220,255,.95)'; c.beginPath(); c.arc(s.x, s.y, r * 0.85, 0, 7); c.fill();
      c.strokeStyle = 'rgba(192,92,255,.9)'; c.lineWidth = 1.6; c.beginPath(); c.arc(s.x, s.y, s.r * 0.85, 0, 7); c.stroke();
    } else if (p === 'cross') {
      c.fillStyle = 'rgba(255,225,176,.95)'; c.beginPath(); c.moveTo(s.x, s.y - r * 1.15); c.lineTo(s.x + r, s.y); c.lineTo(s.x, s.y + r * 1.15); c.lineTo(s.x - r, s.y); c.closePath(); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(s.x, s.y, r * 0.35, 0, 7); c.fill();
    } else if (p === 'spiral') {
      c.save(); c.translate(s.x, s.y); c.rotate(t * 3 + i); c.fillStyle = 'rgba(255,240,245,.95)'; star4(c, 0, 0, r * 1.25); c.restore();
    } else {
      c.fillStyle = 'rgba(255,240,245,.9)'; c.beginPath(); c.arc(s.x, s.y, r, 0, 7); c.fill();
    }
  }
  // 에너지 결정: 면 나누기 + 안쪽 빛 조각 + 반짝이 + 옅은 금빛 고리
  var CRY = A.sprite('ddcry', 30, 30, function (x) {
    x.translate(15, 15); var g = x.createLinearGradient(-8, -10, 8, 10); g.addColorStop(0, '#fff6c8'); g.addColorStop(0.5, '#ffd166'); g.addColorStop(1, '#b06a00');
    x.fillStyle = g; x.beginPath(); x.moveTo(0, -12); x.lineTo(8, 0); x.lineTo(0, 12); x.lineTo(-8, 0); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(176,106,0,.55)'; x.lineWidth = 1;
    x.beginPath(); x.moveTo(0, -12); x.lineTo(0, 12); x.stroke();
    x.beginPath(); x.moveTo(-8, 0); x.lineTo(8, 0); x.stroke();
    x.fillStyle = 'rgba(255,255,255,.65)'; x.beginPath(); x.moveTo(0, -12); x.lineTo(-4, 0); x.lineTo(0, 1); x.fill();
    x.fillStyle = 'rgba(255,242,176,.85)'; x.beginPath(); x.moveTo(0, -7); x.lineTo(3.4, 0); x.lineTo(0, 7); x.lineTo(-3.4, 0); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(255,209,102,.5)'; x.lineWidth = 1; x.beginPath(); x.arc(0, 0, 13.4, 0, 7); x.stroke();
    x.fillStyle = '#fff'; star4(x, -5, -7, 2.6);
  });
  // 폭탄: 어두운 둥근 몸통 + 금빛 띠 + 심지 + 불꽃
  var BOMB = A.sprite('ddbomb', 36, 36, function (x) {
    x.translate(18, 18);
    var g = x.createRadialGradient(-3, -4, 1, 0, 0, 11); g.addColorStop(0, '#565b6a'); g.addColorStop(0.6, '#23242e'); g.addColorStop(1, '#0e0e14');
    x.fillStyle = g; x.beginPath(); x.arc(0, 1, 10, 0, 7); x.fill();
    x.strokeStyle = 'rgba(255,209,102,.9)'; x.lineWidth = 2; x.beginPath(); x.arc(0, 1, 6.5, 0, 7); x.stroke();
    x.strokeStyle = 'rgba(255,255,255,.65)'; x.lineWidth = 1.6; x.beginPath(); x.arc(0, 1, 10, Math.PI * 0.9, Math.PI * 1.5); x.stroke();
    x.fillStyle = '#8a6d2f'; x.fillRect(1, -13, 5, 4);
    x.strokeStyle = '#8a6d2f'; x.lineWidth = 2.2; x.beginPath(); x.moveTo(4, -12); x.quadraticCurveTo(9, -16, 12, -13); x.stroke();
    x.fillStyle = '#ffe9a8'; x.beginPath(); x.arc(12, -13, 2.6, 0, 7); x.fill();
    x.strokeStyle = 'rgba(255,209,102,.9)'; x.lineWidth = 1; x.beginPath(); x.moveTo(12, -17.5); x.lineTo(12, -15.5); x.moveTo(8.5, -13); x.lineTo(10.5, -13); x.moveTo(15.5, -13); x.lineTo(13.5, -13); x.stroke();
  });
  // 레이저 발사기: 어두운 함체 + 렌즈 (렌즈가 +x 방향)
  var EMIT = A.sprite('ddemit', 28, 28, function (x) {
    x.translate(14, 14);
    x.fillStyle = '#2a0812'; A.rr(x, -13, -11, 26, 22, 6); x.fill();
    x.strokeStyle = '#ff4d6d'; x.lineWidth = 2; A.rr(x, -13, -11, 26, 22, 6); x.stroke();
    x.fillStyle = '#3a0a18'; x.fillRect(-2, -4, 12, 8);
    var g = x.createRadialGradient(7, 0, 0, 7, 0, 5.5); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#ff8fb0'); g.addColorStop(1, '#c01040');
    x.fillStyle = g; x.beginPath(); x.arc(7, 0, 5, 0, 7); x.fill();
    x.fillStyle = '#ff8fb0'; x.beginPath(); x.arc(-9, -7, 1.4, 0, 7); x.fill(); x.beginPath(); x.arc(-9, 7, 1.4, 0, 7); x.fill();
  });
  // 영혼 코어: 네 갈래 날개 + 틈 있는 바깥 고리 + 밝은 핵 (렌더에서 천천히 돌림)
  var CORE = A.sprite('ddcore', 48, 48, function (x) {
    x.translate(24, 24);
    x.fillStyle = '#3ac0e0';
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (d) {
      x.beginPath(); x.moveTo(d[0] * 11, d[1] * 11); x.lineTo(d[0] * 19, d[1] * 13); x.lineTo(d[0] * 13, d[1] * 19); x.closePath(); x.fill();
    });
    x.strokeStyle = 'rgba(159,243,255,.9)'; x.lineWidth = 2;
    for (var k = 0; k < 4; k++) { var a0 = k * Math.PI / 2 + 0.18; x.beginPath(); x.arc(0, 0, 15, a0, a0 + 1.2); x.stroke(); }
    var g = x.createRadialGradient(-2, -3, 0, 0, 0, 9); g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#c8f6ff'); g.addColorStop(1, '#3ac0e0');
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, 8, 0, 7); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(-2, -3, 2.4, 0, 7); x.fill();
  });
  function render(c) {
    var o = fx.offset(), t = S.time;
    c.save(); c.translate(o[0], o[1]);
    c.drawImage(BG, -10, -10, W + 20, H + 20);
    var dy = (t * 4) % H;
    c.globalAlpha = 0.45; c.drawImage(DUST, 0, dy - H, W, H); c.drawImage(DUST, 0, dy, W, H); c.globalAlpha = 1;
    // 맥박치는 육각 격자(시간이 갈수록 진하게)
    var pulse = 0.07 + Math.sin(t * 2) * 0.025 + (time > 0 ? Math.min(0.1, time / 900) : 0);
    c.globalAlpha = pulse * 1.6; c.drawImage(HEX, 0, 0, W, H); c.globalAlpha = 1;
    var i;
    // 레이저: 양 끝 발사기 + 경고선
    for (i = 0; i < lasers.length; i++) {
      var L = lasers[i];
      if (L.hor) { A.draw(c, EMIT, 5, L.pos, 1, 0); A.draw(c, EMIT, W - 5, L.pos, 1, Math.PI); }
      else { A.draw(c, EMIT, L.pos, TOP + 5, 1, Math.PI / 2); A.draw(c, EMIT, L.pos, H - 5, 1, -Math.PI / 2); }
      if (L.warn > 0) {
        c.globalAlpha = 0.25 + (Math.floor(t * 14) % 2) * 0.35; c.fillStyle = '#ff4d6d';
        c.setLineDash ? c.setLineDash([14, 10]) : 0; c.strokeStyle = '#ff4d6d'; c.lineWidth = 3; c.beginPath();
        if (L.hor) { c.moveTo(0, L.pos); c.lineTo(W, L.pos); } else { c.moveTo(L.pos, 0); c.lineTo(L.pos, H); }
        c.stroke(); if (c.setLineDash) c.setLineDash([]);
        c.globalAlpha = 1;
      } else {
        c.save(); c.globalCompositeOperation = 'lighter';
        var wob = L.w * (1 + Math.sin(t * 40) * 0.12);
        var g = L.hor ? c.createLinearGradient(0, L.pos - wob, 0, L.pos + wob) : c.createLinearGradient(L.pos - wob, 0, L.pos + wob, 0);
        g.addColorStop(0, 'rgba(255,77,109,0)'); g.addColorStop(0.3, 'rgba(255,77,109,.6)'); g.addColorStop(0.5, 'rgba(255,240,245,1)'); g.addColorStop(0.7, 'rgba(255,77,109,.6)'); g.addColorStop(1, 'rgba(255,77,109,0)');
        c.fillStyle = g; if (L.hor) c.fillRect(0, L.pos - wob, W, wob * 2); else c.fillRect(L.pos - wob, 0, wob * 2, H);
        c.restore();
      }
    }
    c.save(); c.globalCompositeOperation = 'lighter';
    for (i = 0; i < orbs.length; i++) { var ob = orbs[i]; c.globalAlpha = ob.t > 5 ? (Math.floor(t * 10) % 2 ? 0.3 : 1) : 1; A.draw(c, A.glowDot('#ffd166', 7), ob.x, ob.y, 1 + Math.sin(t * 6) * 0.1); }
    c.globalAlpha = 1;
    for (i = 0; i < shots.length; i++) { var s = shots[i]; if (s.delay > 0) { c.globalAlpha = 0.3; } A.draw(c, SHOT_GLOW[s.pat] || SHOT_GLOW.rain, s.x, s.y, s.r / 8); c.globalAlpha = 1; }
    for (i = 0; i < foes.length; i++) { var f = foes[i], fk = f.kind || 0, sp = Math.hypot(f.vx, f.vy) || 1; for (var k = 1; k <= 3; k++) A.draw(c, A.glowDot(KIND_GLOW[fk], 3), f.x - f.vx / sp * k * 9, f.y - f.vy / sp * k * 9, 1.1 - k * 0.25); A.draw(c, A.glowDot(KIND_GLOW[fk], 8), f.x, f.y, 0.9); }
    c.restore();
    for (i = 0; i < orbs.length; i++) { var ob2 = orbs[i]; if (ob2.t > 5 && Math.floor(t * 10) % 2) continue; c.save(); c.translate(ob2.x, ob2.y + Math.sin(t * 4 + i) * 2); c.scale(Math.cos(t * 3 + i), 1); c.drawImage(CRY, -12, -12, 24, 24); c.restore(); }
    for (i = 0; i < shots.length; i++) { var s2 = shots[i]; if (s2.delay > 0) continue; drawShotCore(c, s2, t, i); }
    for (i = 0; i < foes.length; i++) { var ff = foes[i]; A.draw(c, DRONES[ff.kind || 0], ff.x, ff.y, 1, Math.atan2(ff.vy, ff.vx)); }
    // 플레이어: 영혼 코어 + 도는 고리 + 궤도 불꽃, 폭탄이 있으면 금빛 고리와 폭탄 표시
    var px = P ? P.x : W / 2, py = P ? P.y : H * 0.65 + Math.sin(t * 2) * 10;
    if (!P || dyingT <= 0) {
      if (!(P && P.inv > 0 && Math.floor(P.inv * 14) % 2)) {
        c.save(); c.globalCompositeOperation = 'lighter'; A.draw(c, A.glowDot('#5ee7ff', 8), px, py, 1.4); c.restore();
        c.strokeStyle = 'rgba(160,240,255,.85)'; c.lineWidth = 1.6;
        c.beginPath(); c.arc(px, py, 14, t * 3, t * 3 + 1.6); c.stroke(); c.beginPath(); c.arc(px, py, 14, t * 3 + Math.PI, t * 3 + Math.PI + 1.6); c.stroke();
        c.save(); c.globalCompositeOperation = 'lighter';
        for (var q = 0; q < 3; q++) { var qa = t * 2.5 + q * 2.09; A.draw(c, A.glowDot('#5ee7ff', 2.5), px + Math.cos(qa) * 17, py + Math.sin(qa) * 17, 0.8); }
        c.restore();
        A.draw(c, CORE, px, py, 1, t * 0.8);
        if (P && bombs > 0) {
          c.strokeStyle = 'rgba(255,209,102,.28)'; c.lineWidth = 1.6; c.beginPath(); c.arc(px, py, 21, 0, 7); c.stroke();
          var nb = Math.min(bombs, 3);
          for (var b = 0; b < nb; b++) { var ba = t * 1.4 + b * 2.1; A.draw(c, BOMB, px + Math.cos(ba) * 27, py + Math.sin(ba) * 27, 0.5); }
        }
      }
    }
    if (tut && P && S.state === 'playing' && dyingT <= 0) drawTut(c, W / 2, P.y > H * 0.5 ? P.y - 120 : P.y + 90, document.body.classList.contains('touch') ? '화면 아무 데나 끌어서 이동!' : '방향키·WASD로 이동해 피하세요!');
    if (restT > 0) { c.save(); c.globalAlpha = 0.6; c.fillStyle = '#ffd166'; c.font = '700 18px "Pretendard Variable",system-ui'; c.textAlign = 'center'; c.fillText('숨 고르기 ' + Math.ceil(restT) + '초', W / 2, TOP + 40); c.restore(); }
    fx.draw(c);
    c.restore(); fx.drawFlash(c, W, H);
  }
  var lastHud = '';
  function hud() {
    var k = Math.floor(score) + '|' + Math.floor(time * 10) + '|' + bombs; if (k === lastHud) return; lastHud = k;
    document.getElementById('hA').textContent = A.fmt(score);
    document.getElementById('hB').textContent = time.toFixed(1);
    document.getElementById('hC').textContent = bombs;
    document.getElementById('hMult').textContent = bombs > 0 ? '두 번 탭 = 폭탄' : '';
  }
  var stage = document.getElementById('stage'), lastTap = 0, lastTapX = 0, lastTapY = 0;
  window.addEventListener('blur', function () { keys = {}; }); // 창을 벗어날 때 눌린 키가 남지 않게
  stage.addEventListener('pointerdown', function (e) {
    if (S.state !== 'playing') return;
    var now = performance.now(), p = S.toLocal(e);
    // 두 번 탭: 0.3초 안에, 거의 같은 자리를 다시 눌러야 폭탄 (드래그 중 실수 방지)
    if (now - lastTap < 300 && Math.hypot(p.x - lastTapX, p.y - lastTapY) < 60) { if (bombs > 0) usedBombs++; bomb(); lastTap = 0; } else lastTap = now;
    lastTapX = p.x; lastTapY = p.y; drag = { id: e.pointerId, sx: p.x, sy: p.y, px: P.x, py: P.y };
    try { stage.setPointerCapture(e.pointerId); } catch (er) {}
  });
  stage.addEventListener('pointermove', function (e) {
    if (!drag || drag.id !== e.pointerId || S.state !== 'playing' || dyingT > 0) return;
    var p = S.toLocal(e), k = e.pointerType === 'mouse' ? 1 : 1.3;
    var px0 = P.x, py0 = P.y;
    P.x = A.clamp(drag.px + (p.x - drag.sx) * k, 14, W - 14); P.y = A.clamp(drag.py + (p.y - drag.sy) * k, TOP + 14, H - 14);
    tutMove += Math.hypot(P.x - px0, P.y - py0);
  });
  function end(e) { if (drag && drag.id === e.pointerId) drag = null; }
  stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
  var S = new A.Shell({
    id: 'dodge', W: W, H: H, reset: function () { usedBombs = 0; reset(); }, update: update, idle: function (dt) { fx.update(dt); }, render: render,
    keydown: function (e) {
      var k = e.key.length === 1 ? e.key.toLowerCase() : e.key; keys[k] = true;
      if ((k === 'b' || k === 'x' || k === 'Shift') && bombs > 0) { usedBombs++; bomb(); }
    },
    keyup: function (e) { keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false; }
  });
})();
