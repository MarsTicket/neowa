(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960, R = 13, G = 950, LX = 486; // LX 오른쪽 발사 통로의 안쪽 벽
  var fx = new A.FX(), ev = [];
  // 3D 그래픽(assets/arcade/3d/pinball.js). 못 쓰는 기기에서는 아래 2D 그림 그대로
  var G3 = { draw: function () { return false; }, on: false };
  // 밝은 배경에서도 가운데 큰 글자가 잘 보이게
  (function () { var s = document.createElement('style'); s.textContent = '.g-banner b{color:#fff;text-shadow:0 3px 0 rgba(24,28,40,.45),0 0 16px rgba(24,28,40,.6)}.g-banner span{color:#fff;letter-spacing:1px;font-size:14px;font-weight:700;text-shadow:0 1px 5px rgba(24,28,40,.95)}'; document.head.appendChild(s); })();
  function put(src, ok) { var s = document.createElement('script'); s.src = '../assets/arcade/' + src; s.onload = ok; document.head.appendChild(s); }
  function boot3D() { put('g3d.js?v=2', function () { put('3d/realkit.js?v=3', function () { G3 = A.G3D.boot('pinball', state, { ver: 2 }); }); }); }
  function state() { return { balls: live, left: balls, FL: FL, B: BUMPERS, tg: tgt, lanes: lanes, skill: skill, chest: chest, kick: kick, saveT: saveT, spin: spin, power: power, charging: charging, multi: multi, sl: slHit, ev: ev, state: S.state, dying: dyingT, path: RAMP, walls: WALLS, goalK: goalKey() }; }

  /* ---------- 판의 생김새 ---------- */
  function mir(x) { return 510 - x; }
  var WALLS = [[24, 940, 24, 318], [520, 318, 520, 932], [LX, 932, 520, 932], [LX, 940, LX, 300],
    [58, 700, 58, 800], [58, 800, 152, 858], [mir(58), 700, mir(58), 800], [mir(58), 800, mir(152), 858],
    [70, 372, 74, 262], [74, 262, 92, 214], [150, 140, 150, 180], [212, 132, 212, 176], [274, 132, 274, 176], [336, 140, 336, 180],
    [380, 446, 386, 336], [386, 336, 424, 336], [424, 336, 430, 446]];
  (function () { var i, a, p = null; for (i = 0; i <= 28; i++) { a = Math.PI + Math.PI * i / 28; var q = [272 + Math.cos(a) * 248, 318 + Math.sin(a) * 248]; if (p) WALLS.push([p[0], p[1], q[0], q[1]]); p = q; } })();
  var SL = [[[96, 660], [96, 752], [146, 792]], [[mir(96), 660], [mir(96), 752], [mir(146), 792]]], slHit = [0, 0]; // 세모 고무: 비스듬한 면이 튕겨 냄
  var POSTS = [[58, 700, 6], [mir(58), 700, 6], [70, 372, 6], [380, 446, 6], [430, 446, 6], [LX, 300, 5]];
  var BUMPERS = [{ x: 210, y: 262, r: 29 }, { x: 322, y: 250, r: 29 }, { x: 268, y: 346, r: 29 }];
  var LANE = [181, 243, 305], TG = [470, 516, 562], CH = { x: 160, y: 440, a: 0.42, w: 42, h: 24 }; // 상자는 비스듬히
  var RAMP = [[405, 440, 4], [405, 360, 30], [408, 270, 66], [370, 178, 78], [262, 128, 80], [140, 160, 80], [66, 258, 76], [42, 400, 64], [44, 560, 44], [70, 660, 20], [77, 706, 0]];
  var FL = { L: { x: 158, y: 862, len: 82, rest: 0.48, up: -0.52, a: 0.48, prev: 0.48 }, R: { x: 352, y: 862, len: 82, rest: Math.PI - 0.48, up: Math.PI + 0.52, a: Math.PI - 0.48, prev: Math.PI - 0.48 } };

  var live = [], balls, score, mult, lanes = [0, 0, 0], tgt = [0, 0, 0], skill = -1, chest = { open: false, hit: 0, in: 0 }, kick = true, saveT = 0, spin = { a: 0, v: 0 }, power = 0, charging = false, chargeT = 0, waitT = 0, multi = false, dyingT, nextT, nextExtra, rampN, rampT, jack, bestMult = 1, bonus, shipN, lUp = false, rUp = false;
  var keysL = false, keysR = false, touchL = false, touchR = false, tut = A.get('neowa_pinball_tut', '') !== '1', hint = '';
  function pan(x) { return A.clamp(x / W * 2 - 1, -1, 1); }
  function puff(x, y, c, n, s, l, r) { if (!G3.on) fx.burst(x, y, c, n, s, l, r); }
  function add(n) { score += n; return n; }
  function say(x, y, t, c, z) { fx.text(x, y, t, c || '#ffffff', z || 22); }
  function goalKey() { return multi ? 'jack' : chest.open ? 'chest' : 'tg'; }

  function newBall(lane) { return { x: lane ? 503 : 0, y: lane ? 912 : 0, vx: 0, vy: 0, lane: !!lane, ramp: null, h: 0, st: 0, sx: 0, sy: 0, rot: 0 }; }
  function serve() { live = [newBall(true)]; power = 0; charging = false; waitT = 0; saveT = 0; kick = true; skill = A.irand(0, 2); bonus = 0; lUp = rUp = false; ev.push({ t: 'serve' }); A.sfx('go'); }
  function reset() { balls = 3; score = 0; mult = 1; bestMult = 1; lanes = [0, 0, 0]; tgt = [0, 0, 0]; chest = { open: false, hit: 0, in: 0 }; multi = false; dyingT = 0; nextT = 0; nextExtra = 60000; rampN = 0; rampT = 0; jack = 0; shipN = 0; spin = { a: 0, v: 0 }; FL.L.a = FL.L.rest; FL.R.a = FL.R.rest; fx.clear(); ev.length = 0; ev.push({ t: 'reset' }); serve(); hud(); }
  function launch() { var b = live[0]; if (!b || !b.lane) return; charging = false; b.vy = -(1290 + power * 560); b.fired = true; saveT = 12; ev.push({ t: 'launch', k: power }); A.sfx('whoosh', 0.8 + power * 0.4, 0.8); A.sfx('steel', 0.7, 0.8); A.vibrate(20); fx.shake(3 + power * 4, 0.15); if (tut) { tut = false; A.set('neowa_pinball_tut', '1'); } }

  /* ---------- 부딪힘 ---------- */
  function bounce(b, nx, ny, e, vx, vy) { var dot = (b.vx - (vx || 0)) * nx + (b.vy - (vy || 0)) * ny; if (dot < 0) { b.vx -= (1 + e) * dot * nx; b.vy -= (1 + e) * dot * ny; } return -dot; }
  function near(px, py, x1, y1, x2, y2) { var dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy, t = A.clamp(((px - x1) * dx + (py - y1) * dy) / l, 0, 1); return [x1 + dx * t, y1 + dy * t, t]; }
  function hitSeg(b, x1, y1, x2, y2, e, vx, vy, pad) {
    var q = near(b.x, b.y, x1, y1, x2, y2), dx = b.x - q[0], dy = b.y - q[1], d = Math.hypot(dx, dy), r = R + (pad || 0); if (d >= r || d < 0.0001) return null;
    var nx = dx / d, ny = dy / d; b.x = q[0] + nx * r; b.y = q[1] + ny * r; return [bounce(b, nx, ny, e, vx, vy), q[2], nx, ny];
  }
  function hitDot(b, x, y, r, e) { var dx = b.x - x, dy = b.y - y, d = Math.hypot(dx, dy); if (d >= r + R || d < 0.0001) return null; dx /= d; dy /= d; b.x = x + dx * (r + R); b.y = y + dy * (r + R); return [bounce(b, dx, dy, e), dx, dy]; }

  function step(b, h, fk, dt) {
    var i, q, o; b.vy += G * h; b.x += b.vx * h; b.y += b.vy * h;
    for (i = 0; i < WALLS.length; i++) { o = WALLS[i]; q = hitSeg(b, o[0], o[1], o[2], o[3], 0.42); if (q && q[0] > 260) { A.sfx('wall', 0.8 + Math.min(0.6, q[0] / 1800), pan(b.x)); ev.push({ t: 'wall', x: b.x - q[2] * R, y: b.y - q[3] * R, k: Math.min(1, q[0] / 1400) }); } }
    for (i = 0; i < POSTS.length; i++) hitDot(b, POSTS[i][0], POSTS[i][1], POSTS[i][2], 0.6);
    if (!b.lane && b.vy > 0) hitSeg(b, LX, 300, 519, 262, 0.3); // 발사 통로로 되돌아가지 않게 막는 문
    if (b.lane) { if (b.y < 290) b.lane = false; else if (b.fired && b.y > 905 && b.vy > 0) { b.fired = false; b.vy = 0; b.vx = 0; b.y = 912; } }
    if (saveT > 0 && hitSeg(b, 214, 936, 296, 936, 0.3)) { b.vy = -1050; b.vx = A.rand(-120, 120); A.sfx('steel', 0.9); ev.push({ t: 'save', x: b.x }); }
    for (i = 0; i < BUMPERS.length; i++) { o = BUMPERS[i]; q = hitDot(b, o.x, o.y, o.r, 0.85); if (q) { b.vx += q[1] * 330; b.vy += q[2] * 330; o.hit = 0.18; bonus++; add(100 * mult); A.sfx('pop', 0.9 + i * 0.12 + Math.random() * 0.08, pan(o.x)); puff(b.x, b.y, '#ffd08a', 8, 220, 0.3, 2.6); ev.push({ t: 'pop', i: i, x: o.x + q[1] * o.r, y: o.y + q[2] * o.r }); A.vibrate(10); fx.shake(3, 0.1); } }
    for (i = 0; i < 2; i++) { // 세모 고무
      var t = SL[i]; hitSeg(b, t[0][0], t[0][1], t[1][0], t[1][1], 0.35); hitSeg(b, t[1][0], t[1][1], t[2][0], t[2][1], 0.35); q = hitSeg(b, t[0][0], t[0][1], t[2][0], t[2][1], 0.5);
      if (q && q[0] > 70 && q[1] > 0.06 && q[1] < 0.94) { b.vx += q[2] * 420; b.vy += q[3] * 420; slHit[i] = 0.16; add(30 * mult); A.sfx('bounce', 1.2, i ? 0.5 : -0.5); ev.push({ t: 'sling', i: i, x: b.x, y: b.y }); }
    }
    for (i = 0; i < 3; i++) if (!tgt[i]) { q = hitSeg(b, 476, TG[i] - 18, 476, TG[i] + 18, 0.5, 0, 0, 3); if (q && q[0] > 60) { tgt[i] = 1; bonus += 3; add(500 * mult); say(430, TG[i], '+' + A.fmt(500 * mult), '#ffe08a', 20); A.sfx('right', 1 + i * 0.12, 0.7); ev.push({ t: 'target', i: i, y: TG[i] }); fx.shake(4, 0.12); if (tgt[0] && tgt[1] && tgt[2]) openChest(); } }
    // 보물 상자: 닫혀 있으면 단단한 벽, 열리면 공이 들어감
    if (!chest.in) { var ca = Math.cos(CH.a), sa = Math.sin(CH.a), lx = (b.x - CH.x) * ca + (b.y - CH.y) * sa, ly = -(b.x - CH.x) * sa + (b.y - CH.y) * ca;
      if (Math.abs(lx) < CH.w + R && Math.abs(ly) < CH.h + R) {
        if (chest.open && ly > 0 && Math.abs(lx) < CH.w - 4 && b.vy < 120) { chest.in = 1.15; chest.ball = b; b.hold = true; b.vx = b.vy = 0; b.x = CH.x; b.y = CH.y; add(2000 * mult); say(CH.x + 40, CH.y - 60, '보물 발견! +' + A.fmt(2000 * mult), '#ffe08a', 28); A.sfx('gold'); A.sfx('win'); ev.push({ t: 'enter' }); S.slow(0.3, 0.25); return; }
        var px = CH.w + R - Math.abs(lx), py = CH.h + R - Math.abs(ly), nx = 0, ny = 0; if (px < py) { nx = lx > 0 ? 1 : -1; lx = nx * (CH.w + R); } else { ny = ly > 0 ? 1 : -1; ly = ny * (CH.h + R); }
        b.x = CH.x + lx * ca - ly * sa; b.y = CH.y + lx * sa + ly * ca; var v = bounce(b, nx * ca - ny * sa, nx * sa + ny * ca, 0.5); if (v > 160) { add(150 * mult); A.sfx('brick', 0.9, -0.4); ev.push({ t: 'knock', x: b.x, y: b.y }); if (!chest.open && ++chest.hit >= 6) openChest(); }
      } }
    // 비탈 고리: 세게 들어가면 철사 길을 타고 왼쪽 아래로
    if (b.x > 386 && b.x < 424 && b.y < 420 && b.y > 350 && b.vy < -390) { b.ramp = 0.02; b.rv = Math.min(1.15, 0.62 + (-b.vy - 390) / 1800); A.sfx('whoosh', 1.2, 0.5); ev.push({ t: 'ramp' }); return; }
    // 회전판 (왼쪽 바깥 길)
    if (b.x < 70 && Math.abs(b.y - 330) < 12 && Math.abs(b.vy) > 60 && !b.sp) { b.sp = 0.2; spin.v = b.vy * 0.05; ev.push({ t: 'spin' }); }
    // 맨 위 세 길
    for (i = 0; i < 3; i++) if (Math.abs(b.x - LANE[i]) < 26 && Math.abs(b.y - 158) < 7 && !b.ln) { b.ln = 0.25; bonus++; if (skill === i) { add(3000); say(LANE[i], 210, '정확한 발사! +3,000', '#ffe08a', 26); A.sfx('record'); ev.push({ t: 'skill', x: LANE[i] }); } skill = -1;
      if (!lanes[i]) { lanes[i] = 1; add(250 * mult); A.sfx('coin', 1 + i * 0.15, pan(LANE[i])); ev.push({ t: 'lane', i: i, x: LANE[i] }); if (lanes[0] && lanes[1] && lanes[2]) { lanes = [0, 0, 0]; kick = true; mult = Math.min(8, mult + 1); bestMult = Math.max(bestMult, mult); S.banner('점수 ×' + mult, '세 길을 모두 밝혔어요'); A.sfx('level'); ev.push({ t: 'mult' }); } } else A.sfx('tick', 1.2); }
    if (skill >= 0 && !b.lane && b.y > 240) skill = -1;
    // 대포: 왼쪽 끝 길로 빠지면 한 번 쏘아 올려 줌
    if (b.x < 58 && b.y > 850 && kick) { kick = false; b.x = 41; b.vx = 0; b.vy = -1500; add(200 * mult); say(90, 800, '펑! 대포가 살렸어요', '#ffffff', 22); A.sfx('bigboom', 1.2, -0.7); fx.shake(9, 0.25); A.vibrate(60); ev.push({ t: 'cannon', x: 41, y: 880 }); }
    ['L', 'R'].forEach(function (k) { // 막대 각도도 잘게 나눠 판정 (한 번에 휙 돌아 공을 통과하지 않게)
      var f = FL[k], fa = f.prev + (f.a - f.prev) * fk, w = (f.a - f.prev) / dt, ex = f.x + Math.cos(fa) * f.len, ey = f.y + Math.sin(fa) * f.len, q0 = near(b.x, b.y, f.x, f.y, ex, ey), r = q0[2] * f.len, pad = 10 - q0[2] * 4;
      var h2 = hitSeg(b, f.x, f.y, ex, ey, Math.abs(w) > 1 ? 0.35 : 0.22, -Math.sin(fa) * w * r, Math.cos(fa) * w * r, pad); if (h2 && Math.abs(w) > 1 && h2[0] > 200) { A.sfx('puck', 1, pan(b.x)); ev.push({ t: 'flip', x: b.x, y: b.y, k: Math.min(1, h2[0] / 1600) }); }
    });
    var sp = Math.hypot(b.vx, b.vy); if (sp > 2000) { b.vx *= 2000 / sp; b.vy *= 2000 / sp; }
  }
  function openChest() { if (chest.open || multi) { tgt = [0, 0, 0]; return; } chest.open = true; chest.hit = 0; S.banner('보물 상자가 열렸다!', '상자 안으로 공을 넣어요'); A.sfx('power'); A.sfx('level'); ev.push({ t: 'open' }); }
  function startMulti(b) { // 상자에서 공 세 개가 튀어나옴
    chest.in = 0; chest.open = false; tgt = [0, 0, 0]; kick = true; multi = true; jack = 0; saveT = 12; ev.push({ t: 'multi' }); S.banner('공 세 개!', '비탈 고리에 넣으면 잭팟'); A.sfx('power'); A.sfx('bigboom', 1.3); fx.shake(12, 0.4); if (A.music) A.music.intensity(2);
    for (var i = 0; i < 3; i++) { var n = i ? newBall() : b; n.hold = false; n.x = CH.x + 30 + i * 6; n.y = CH.y + 52 + i * 4; n.vx = 120 + i * 190; n.vy = -120 + i * 90; if (i) live.push(n); }
  }
  function ride(b, dt) { // 철사 길 위의 공
    b.ramp += b.rv * dt * 0.62; b.rv += (b.ramp > 0.45 ? 0.5 : -0.12) * dt; var u = Math.min(0.9999, b.ramp) * (RAMP.length - 1), i = Math.floor(u), t = u - i, p0 = RAMP[Math.max(0, i - 1)], p1 = RAMP[i], p2 = RAMP[i + 1], p3 = RAMP[Math.min(RAMP.length - 1, i + 2)];
    function cr(k) { var a = p0[k], c = p1[k], d = p2[k], e = p3[k]; return 0.5 * (2 * c + (d - a) * t + (2 * a - 5 * c + 4 * d - e) * t * t + (3 * c - a - 3 * d + e) * t * t * t); }
    b.x = cr(0); b.y = cr(1); b.h = Math.max(0, cr(2));
    if (b.ramp >= 1) { b.ramp = null; b.h = 0; b.vx = 0; b.vy = 260; rampN = rampT > 0 ? Math.min(5, rampN + 1) : 1; rampT = 9; bonus += 5; var p; if (multi) { jack++; p = add(5000 * mult * jack); S.banner('잭팟! +' + A.fmt(p), jack + '번째'); A.sfx('win'); ev.push({ t: 'jack' }); fx.shake(10, 0.35); S.slow(0.4, 0.2); } else { p = add(1000 * mult * rampN); say(150, 640, (rampN > 1 ? '고리 ×' + rampN : '한 바퀴') + ' +' + A.fmt(p), '#ffe08a', 24); A.sfx('gold', 1 + rampN * 0.06); ev.push({ t: 'loop' }); } }
  }

  function update(dt) {
    fx.update(dt); var i, b, l = keysL || touchL, r = keysR || touchR, inLane = live.length === 1 && live[0].lane && !live[0].fired;
    if (l && !lUp) { lanes.push(lanes.shift()); } if (r && !rUp) { lanes.unshift(lanes.pop()); } lUp = l; rUp = r; // 막대를 올릴 때마다 켜진 길이 옆으로 옮겨감
    ['L', 'R'].forEach(function (k) { var f = FL[k], up = k === 'L' ? l : r, target = up ? f.up : f.rest; if (up && !f.on && !inLane) A.sfx('tap', k === 'L' ? 0.85 : 1.05, k === 'L' ? -0.6 : 0.6); f.on = up; f.prev = f.a; var sp = (up ? 24 : 15) * dt; f.a += A.clamp(target - f.a, -sp, sp); });
    if (dyingT > 0) { dyingT -= dt; if (dyingT <= 0) S.gameOver(Math.floor(score), [['최고 배율', '×' + bestMult], ['보물 찾기', shipN + '번']]); return; }
    if (nextT > 0) { nextT -= dt; if (nextT <= 0) serve(); return; }
    if (saveT > 0 && !inLane) saveT -= dt; if (rampT > 0) { rampT -= dt; if (rampT <= 0) rampN = 0; }
    if (inLane) { // 발사: 누르고 있으면 힘이 차고 놓으면 나감. 오래 두면 저절로 발사
      waitT += dt; b = live[0]; b.x = 503; b.vx = 0;
      if (l || r) { charging = true; chargeT += dt; power = 0.5 - 0.5 * Math.cos(Math.min(chargeT, 20) * 2.6); b.y = 912 + power * 14; } else if (charging) launch(); else { chargeT = 0; power = 0; b.y = 912; if (waitT > 9) { power = A.rand(0.3, 0.8); launch(); } }
    }
    if (chest.in > 0) { chest.in -= dt; if (chest.in <= 0) { shipN++; startMulti(chest.ball); } }
    var fast = 0; live.forEach(function (q) { fast = Math.max(fast, Math.hypot(q.vx, q.vy)); q.ln = Math.max(0, (q.ln || 0) - dt); q.sp = Math.max(0, (q.sp || 0) - dt); });
    var steps = Math.max(8, Math.ceil(fast * dt / 4)), h = dt / steps, s;
    if (!inLane) for (s = 0; s < steps; s++) {
      for (i = 0; i < live.length; i++) if (live[i].ramp == null && !live[i].hold) step(live[i], h, (s + 1) / steps, dt);
      for (i = 0; i < live.length; i++) for (var j = i + 1; j < live.length; j++) { var u = live[i], w = live[j]; if (u.ramp != null || w.ramp != null || u.hold || w.hold) continue; var dx = w.x - u.x, dy = w.y - u.y, d = Math.hypot(dx, dy); if (d < R * 2 && d > 0) { dx /= d; dy /= d; var o = (R * 2 - d) / 2; u.x -= dx * o; u.y -= dy * o; w.x += dx * o; w.y += dy * o; var k = ((u.vx - w.vx) * dx + (u.vy - w.vy) * dy) * 0.95; if (k > 0) { u.vx -= k * dx; u.vy -= k * dy; w.vx += k * dx; w.vy += k * dy; if (k > 80) A.sfx('steel', 1.4, pan(u.x)); } } }
    }
    for (i = live.length - 1; i >= 0; i--) {
      b = live[i]; if (b.ramp != null) { ride(b, dt); continue; } if (b.hold || b.lane) continue; b.rot += b.vx * dt / R;
      b.st += dt; if (Math.hypot(b.x - b.sx, b.y - b.sy) > 40) { b.sx = b.x; b.sy = b.y; b.st = 0; } else if (b.st > 3.5 && !(l || r) || b.st > 9) { b.st = 0; b.vy = -650; b.vx = A.rand(-250, 250); say(b.x, b.y - 30, '툭!', '#ffffff', 18); A.sfx('bounce'); }
      if (b.y > H + 20) {
        live.splice(i, 1);
        if (live.length) { if (live.length === 1 && multi) { multi = false; S.banner('다시 공 하나', '표적 셋을 맞히면 상자가 열려요'); if (A.music) A.music.intensity(null); } continue; }
        if (saveT > 0) { live = [newBall(true)]; live[0].fired = true; live[0].vy = -1500; say(W / 2, 760, '한 번 더!', '#ffffff', 26); A.sfx('go'); continue; }
        balls--; multi = false; if (A.music) A.music.intensity(null); var bn = bonus * 50 * mult; score += bn; fx.shake(7, 0.3); A.sfx('hurt'); A.sfx('drop'); ev.push({ t: 'drain', x: b.x });
        if (balls <= 0) { dyingT = 1.4; say(W / 2, 560, bn ? '마무리 점수 +' + A.fmt(bn) : '끝!', '#ffffff', 26); } else { nextT = 1.5; mult = 1; S.banner('남은 공 ' + balls, bn ? '마무리 점수 +' + A.fmt(bn) : '다시 쏘아 올려요'); if (balls === 1) A.sfx('warn'); }
      }
    }
    // 회전판
    if (Math.abs(spin.v) > 0.6) { var was = Math.floor(spin.a / Math.PI); spin.a += spin.v * dt; spin.v *= Math.exp(-1.1 * dt); if (Math.floor(spin.a / Math.PI) !== was) { add(40 * mult); A.sfx('tick', 1.3, -0.7); } } else spin.v = 0;
    if (score >= nextExtra) { balls++; nextExtra *= 2.5; S.banner('보너스 공 +1', '한 번 더 칠 수 있어요'); A.sfx('gold'); ev.push({ t: 'extra' }); }
    BUMPERS.forEach(function (q) { if (q.hit > 0) q.hit -= dt; }); slHit[0] -= dt; slHit[1] -= dt;
    hint = inLane ? '' : multi ? '비탈 고리에 넣으면 잭팟' : chest.open ? '열린 보물 상자에 공을 넣어요' : '표적 ' + (3 - tgt[0] - tgt[1] - tgt[2]) + '개를 맞히면 상자가 열려요'; hud();
  }

  /* ---------- 2D 그림(3D를 못 쓰는 기기) ---------- */
  function line(c, x1, y1, x2, y2, w, col) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
  function draw2D(c) {
    var o = fx.offset(), t = S.time, i, q; c.save(); c.translate(o[0], o[1]); c.lineCap = 'round';
    c.fillStyle = '#6a3f24'; c.fillRect(-20, -20, W + 40, H + 40); c.fillStyle = '#e9d6a6'; c.beginPath(); c.moveTo(24, H + 20); c.lineTo(24, 318); c.arc(272, 318, 248, Math.PI, 0); c.lineTo(520, H + 20); c.fill();
    c.fillStyle = '#7fc4c4'; c.beginPath(); c.ellipse(255, 560, 168, 118, 0, 0, 7); c.fill(); c.fillStyle = '#e2c27a'; c.beginPath(); c.ellipse(255, 566, 104, 64, 0.2, 0, 7); c.fill(); c.fillStyle = 'rgba(90,60,30,.35)'; c.font = '800 44px "Pretendard Variable",system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('보물섬', 255, 566);
    for (i = 0; i < 3; i++) { c.fillStyle = lanes[i] ? '#f2a81e' : skill === i && Math.floor(t * 6) % 2 ? '#fff' : 'rgba(120,80,40,.3)'; c.beginPath(); c.arc(LANE[i], 158, 11, 0, 7); c.fill(); }
    c.fillStyle = 'rgba(47,127,220,.8)'; c.beginPath(); c.moveTo(380, 446); c.lineTo(386, 336); c.lineTo(424, 336); c.lineTo(430, 446); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(390, 420); c.lineTo(405, 392); c.lineTo(420, 420); c.fill();
    WALLS.forEach(function (w) { line(c, w[0], w[1], w[2], w[3], 8, '#8a5a34'); }); POSTS.forEach(function (p) { c.fillStyle = '#c8452f'; c.beginPath(); c.arc(p[0], p[1], p[2] + 2, 0, 7); c.fill(); });
    line(c, LX, 300, 519, 262, 4, '#aab2ba');
    SL.forEach(function (s, k) { c.fillStyle = slHit[k] > 0 ? '#fff' : '#c8452f'; c.beginPath(); c.moveTo(s[0][0], s[0][1]); c.lineTo(s[1][0], s[1][1]); c.lineTo(s[2][0], s[2][1]); c.fill(); });
    BUMPERS.forEach(function (b, k) { c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.arc(b.x + 4, b.y + 6, b.r, 0, 7); c.fill(); c.fillStyle = b.hit > 0 ? '#fff3c0' : ['#c8452f', '#2f7f9f', '#d99a2a'][k]; c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.fill(); c.fillStyle = '#fdf6e4'; c.beginPath(); c.arc(b.x, b.y, b.r * 0.55, 0, 7); c.fill(); });
    TG.forEach(function (y, k) { c.fillStyle = tgt[k] ? 'rgba(120,80,40,.3)' : '#d99a2a'; A.rr(c, 470, y - 18, 12, 36, 4); c.fill(); });
    c.save(); c.translate(CH.x, CH.y); c.rotate(CH.a); c.fillStyle = '#7a4a26'; A.rr(c, -CH.w, -CH.h, CH.w * 2, CH.h * 2, 8); c.fill(); c.fillStyle = chest.open ? '#ffd34d' : '#a56a38'; A.rr(c, -CH.w + 6, -CH.h + 6, CH.w * 2 - 12, CH.h * 2 - 12, 5); c.fill(); c.fillStyle = '#d9b24a'; c.fillRect(-6, chest.open ? -CH.h : -4, 12, 14); c.restore();
    c.save(); c.translate(47, 330); c.fillStyle = '#d9b24a'; var sh = Math.abs(Math.cos(spin.a)) * 9 + 2; c.fillRect(-18, -sh / 2, 36, sh); c.restore();
    c.fillStyle = kick ? '#2f3a44' : 'rgba(60,60,60,.3)'; c.beginPath(); c.arc(41, 930, 15, 0, 7); c.fill(); if (saveT > 0) line(c, 214, 936, 296, 936, 6, '#4aa86a');
    ['L', 'R'].forEach(function (k) { var f = FL[k]; line(c, f.x, f.y, f.x + Math.cos(f.a) * f.len, f.y + Math.sin(f.a) * f.len, 19, '#f7f0de'); line(c, f.x, f.y, f.x + Math.cos(f.a) * f.len, f.y + Math.sin(f.a) * f.len, 10, '#c8452f'); });
    if (charging) { c.fillStyle = 'rgba(40,30,20,.5)'; A.rr(c, 494, 700, 18, 180, 8); c.fill(); c.fillStyle = '#f2a81e'; A.rr(c, 494, 880 - 180 * power, 18, 180 * power, 8); c.fill(); }
    c.strokeStyle = 'rgba(120,130,140,.75)'; c.lineWidth = 3; [-9, 9].forEach(function (d) { c.beginPath(); RAMP.slice(1).forEach(function (p, k) { c[k ? 'lineTo' : 'moveTo'](p[0] + d, p[1]); }); c.stroke(); });
    (live.length || S.state !== 'ready' ? live : [{ x: 270 + Math.sin(t) * 120, y: 600, h: 0 }]).forEach(function (b) { var r = R * (1 + b.h * 0.004); c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.arc(b.x + 4 + b.h * 0.2, b.y + 5 + b.h * 0.3, r, 0, 7); c.fill(); var gr = c.createRadialGradient(b.x - 4, b.y - 5, 2, b.x, b.y, r); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#7d8790'); c.fillStyle = gr; c.beginPath(); c.arc(b.x, b.y, r, 0, 7); c.fill(); });
    fx.draw(c); c.restore(); fx.drawFlash(c, W, H);
  }
  var shade = null;
  function chip(c, m, y, fs) { c.save(); c.font = '700 ' + fs + 'px "Pretendard Variable",system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; var w = c.measureText(m).width + fs * 2; c.fillStyle = 'rgba(34,24,16,.78)'; A.rr(c, S.W / 2 - w / 2, y - fs * 1.05, w, fs * 2.1, fs * 1.05); c.fill(); c.fillStyle = '#fff'; c.fillText(m, S.W / 2, y + 1); c.restore(); }
  function over(c) {
    if (S.state !== 'playing' && S.state !== 'paused') return;
    if (!S.land) { if (!shade) { shade = c.createLinearGradient(0, 0, 0, 110); shade.addColorStop(0, 'rgba(24,16,10,.6)'); shade.addColorStop(1, 'rgba(24,16,10,0)'); } c.fillStyle = shade; c.fillRect(0, 0, S.W, 110); }
    if (dyingT > 0 || nextT > 0) return; var th = document.body.classList.contains('touch');
    if (live.length === 1 && live[0].lane && !live[0].fired) chip(c, charging ? '놓으면 발사!' : th ? '꾹 눌렀다 놓으면 공이 나가요' : '← 나 → 를 눌렀다 놓으면 공이 나가요', S.H * 0.55, 19);
    else if (hint) chip(c, hint, S.H - 22, 14);
  }
  function render(c) { if (A.G3D && A.G3D.wide) A.G3D.wide(S, G3.on, 760); if (!G3.draw(c, fx)) { draw2D(c); ev.length = 0; } over(c); }
  var last = '', hA = document.getElementById('hA'), hB = document.getElementById('hB'), hC = document.getElementById('hC');
  function hud() { var k = Math.floor(score) + '|' + balls + '|' + mult; if (k === last) return; last = k; hA.textContent = A.fmt(Math.floor(score)); hB.textContent = balls; hC.textContent = '×' + mult; }

  /* ---------- 조작: 화면 왼쪽·오른쪽 누르기, 키 ---------- */
  var stage = document.getElementById('stage'), ptrs = {};
  function refresh() { touchL = touchR = false; for (var k in ptrs) if (ptrs[k]) touchL = true; else touchR = true; }
  stage.addEventListener('pointerdown', function (e) { if (S.state !== 'playing') return; e.preventDefault(); ptrs[e.pointerId] = S.toLocal(e).x < S.W / 2; refresh(); });
  function up(e) { delete ptrs[e.pointerId]; refresh(); } stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up); stage.addEventListener('pointerleave', up); window.addEventListener('blur', function () { ptrs = {}; keysL = keysR = false; refresh(); });
  function key(e, on) { var k = e.key; if (/^(ArrowLeft|z|Z|a|A|Shift)$/.test(k)) keysL = on; if (/^(ArrowRight|\/|l|L|d|D)$/.test(k)) keysR = on; if (k === ' ' || k === 'ArrowUp' || k === 'ArrowDown') keysL = keysR = on; }
  var S = new A.Shell({ id: 'pinball', W: W, H: H, bloom: 0, reset: function () { ptrs = {}; keysL = keysR = false; refresh(); reset(); }, update: update, idle: function (dt) { fx.update(dt); }, render: render, keydown: function (e) { key(e, true); }, keyup: function (e) { key(e, false); } });
  boot3D();
})();
