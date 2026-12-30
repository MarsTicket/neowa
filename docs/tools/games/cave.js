(function () {
  'use strict';
  /* 동굴 비행: 누르고 있으면 떠오르고 떼면 내려가는 원탭 비행.
     - 600m마다 새 동굴: 이끼 → 수정 → 버섯 → 용암 → 얼음 → 옛 신전, 그 뒤로는 더 깊은(어려운) 같은 동굴들
     - 장애물: 돌기둥(위·아래·문), 박쥐, 떨어지는 돌고드름, 사슬에 매달려 오르내리는 바위
     - 바람 고리 = 질주(무적, 장애물 부수기), 보호막 = 한 번 버팀(출발할 때 하나 가지고 시작), 보석 줄을 다 먹으면 +50, 아슬아슬 연속이면 배율
     - 물체의 x는 모두 동굴 속 거리(wx). 화면 x = wx - dist
     - 3D 그림은 assets/arcade/3d/cave.js. 3D를 못 쓰면 아래 2D 그림 */
  var A = Arcade, W = 540, H = 960, SEG = 30, GS = 1, MT = 130, MB = 70, PX = 130, ZL = 6000, AHEAD = 1300, BACK = 700;
  function geo(sh) {
    landStats(sh); if (sh.W === W && sh.H === H) return;
    var sy = sh.H / H; W = sh.W; H = sh.H; GS = sh.land ? 0.8 : 1; MT = sh.land ? 24 : 130; MB = sh.land ? 24 : 70;
    var np = sh.land ? 220 : 130; if (walls) { dist -= np - PX; } PX = np;
    if (!walls) return; wv++;
    P.x = PX; P.y *= sy; walls.forEach(function (w) { w.mid *= sy; w.gap *= sy; });
    obs.forEach(function (o) { ['y', 'by', 'lo', 'hi', 'amp', 'fall', 'len', 'y2'].forEach(function (k) { if (o[k] != null) o[k] *= sy; }); }); gems.forEach(function (g) { g.y *= sy; }); items.forEach(function (g) { g.y *= sy; });
  }
  var fx = new A.FX(), G3 = null, EV = [];
  /* 튀어나오는 글자 정리: 처음 뜰 때 한 번 화면 자리를 정해 서로 비켜 놓고 화면 안에 가둠.
     모두 같은 빠르기로 떠오르므로 그 뒤로도 겹치지 않음. 같은 말의 점수가 한꺼번에 뜨면 하나로 합침 */
  (function (fx) {
    var NONE = [], TRY = [[0, 0], [0, 1], [0, -1], [0, 2], [0, -2], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1], [0, 3], [0, -3]], NUM = /^(.*\S \+)(\d+)(\D*)$/;
    function hits(q, x, y) { for (var i = 0, T = fx.texts, o; i < T.length; i++) { o = T[i]; if (o.on && o !== q && Math.abs(o.x - x) < o.hw + q.hw + 6 && Math.abs(o.y - y) < (o.z + q.z) * 0.6 + 2) return o; } return null; }
    function place(q, c) {
      var top = (S.land ? 14 : 100) + 36 + q.z * 0.6, low = S.H - q.z * 0.7 - 6, x = q.x, y = q.y, r, i, o, a, b, nx, ny;
      if (fx.map && A.G3D && A.G3D.on) { r = fx.map(x, y); x = r[0]; y = r[1]; }
      c.font = '700 ' + q.z + 'px "Chakra Petch", system-ui, sans-serif'; q.hw = c.measureText(q.s).width / 2; b = q.s.match(NUM);
      var side = Math.min(S.W / 2, q.hw * 1.15 + 10);
      function cx(v) { return Math.max(side, Math.min(S.W - side, v)); }
      function cy(v) { return Math.max(top, Math.min(low, v)); }
      o = hits(q, cx(x), cy(y)); a = o && b && o.max - o.life < 0.35 && o.s.match(NUM);
      if (a && a[1] === b[1] && a[3] === b[3]) { o.s = a[1] + (+a[2] + +b[2]) + a[3]; o.life = o.max; o.hw = c.measureText(o.s).width / 2 * o.z / q.z; o.x = Math.max(o.hw + 10, Math.min(S.W - o.hw - 10, o.x)); return false; }
      for (i = 0; i < TRY.length; i++) { nx = cx(x + TRY[i][0] * (q.hw * 2 + 14)); ny = cy(y + TRY[i][1] * q.z * 1.32); if (!hits(q, nx, ny)) break; }
      if (i === TRY.length) { nx = cx(x); ny = cy(y); while ((o = hits(q, nx, ny))) { o.on = false; o.life = 0; } }
      q.x = nx; q.y = ny; return (q.on = true);
    }
    fx.draw = function (c) {
      var D = A.FX.prototype.draw, T = fx.texts, P = fx.p, R = fx.rings, m = fx.map, i;
      if (T.length) { c.save(); for (i = 0; i < T.length; i++) if (!T[i].on && T[i].life > 0 && !place(T[i], c)) T.splice(i--, 1); c.restore(); }
      fx.texts = NONE; D.call(fx, c); fx.texts = T; if (!T.length) return;
      fx.p = fx.rings = NONE; fx.map = null; D.call(fx, c); fx.p = P; fx.rings = R; fx.map = m;
    };
  })(fx);
  function on3() { return !!(G3 && G3.on); }
  function ev(t, x, y, o) { if (!on3()) return; o = o || {}; o.t = t; o.x = x; o.y = y; if (EV.length < 80) EV.push(o); }
  var ZONES = [
    { n: '이끼 동굴', far: '#24402f', far2: '#365a3c', rock: '#6b6a50', edge: '#8cc05a', d: '새 동굴' },
    { n: '수정 동굴', far: '#33305a', far2: '#4c4680', rock: '#63608c', edge: '#c9b4ff', d: '좁은 돌문이 나와요' },
    { n: '버섯 동굴', far: '#1f4444', far2: '#2f6058', rock: '#5a5148', edge: '#f0a860', d: '박쥐를 조심하세요' },
    { n: '용암 동굴', far: '#4a1f1a', far2: '#6e2f22', rock: '#4c3a3a', edge: '#ff8a3a', d: '돌고드름이 떨어져요' },
    { n: '얼음 동굴', far: '#2a4c6c', far2: '#3f6f94', rock: '#7fa6c4', edge: '#eefaff', d: '바위가 오르내려요' },
    { n: '옛 신전', far: '#4a3a22', far2: '#6a5430', rock: '#a08a62', edge: '#f0d28a', d: '모든 장애물이 나와요' }];
  var P, walls, wv = 0, obs, gems, items, speed, dist, score, gemN, hold = false, dyingT, started, graceT, bonus, nearN, nearC, nearT, zone, nextOb, nextIt, dash, inv, shield, slope, slopeN, segN, bestM, bestHit, lineId, lines, brokeN, shake;
  function lvAt(d) { return Math.min(1, d / 26000); }
  function zoneName(z) { return (z >= 12 ? '아주 깊은 ' : z >= 6 ? '깊은 ' : '') + ZONES[z % 6].n; }
  function nextWall() {
    var last = walls[walls.length - 1], wx = last.wx + SEG, lv = lvAt(wx), gap = (A.lerp(540, 318, lv) + Math.sin(wx / 900) * 36) * GS, mx = Math.min(0.62, 230 / Math.max(300, speed));
    if (wx < 900) { walls.push({ n: ++segN, wx: wx, mid: last.mid, gap: 560 * GS }); return; }
    if (--slopeN <= 0) { slopeN = 5 + Math.floor(Math.random() * 9); slope = A.rand(-1, 1) * mx * (0.45 + lv * 0.55); }
    last.sl = A.lerp(last.sl || 0, slope, 0.3); var lo = MT + gap / 2, hi = H - MB - gap / 2, mid = last.mid + last.sl * SEG; if (mid < lo + 10) { slope = Math.abs(slope); } if (mid > hi - 10) slope = -Math.abs(slope); mid = A.clamp(mid, lo, hi);
    walls.push({ n: ++segN, wx: wx, mid: mid, gap: A.lerp(last.gap, gap, 0.2), sl: last.sl });
    if (wx > nextOb) place(wx, walls[walls.length - 1], lv);
  }
  function place(wx, w, lv) {
    var z = Math.floor(wx / ZL), t = w.mid - w.gap / 2, b = w.mid + w.gap / 2, r = Math.random(), open = A.lerp(250, 178, lv) * GS, o = null, fc = w.mid, zz = z % 6, all = z >= 5;
    if ((all || zz === 4) && r < 0.32) { var am = Math.max(20, w.gap / 2 - 62); o = { k: 'lift', wx: wx, by: w.mid, amp: am, y: w.mid, r: 31, ph: Math.random() * 6 }; }
    else if ((all || zz === 3) && r < 0.6 && r > 0.3) { o = { k: 'drop', wx: wx, y: t, len: 96 * GS, w: 50, fall: 0, v: 0, st: 0, t: 0 }; fc = w.mid - w.gap * 0.18; }
    else if ((all || zz === 2) && r > 0.55) { var n = 1 + (Math.random() < 0.4 + lv * 0.3 ? 1 : 0), sd = Math.random() < 0.5 ? -1 : 1; for (var i = 0; i < n; i++) obs.push({ k: 'bat', wx: wx + i * 120, by: w.mid + sd * (i ? -1 : 1) * w.gap * 0.2, amp: w.gap * 0.2, y: w.mid, r: 17, ph: Math.random() * 6, clr: 1e9 }); fc = w.mid; }
    else if ((all || zz >= 1) && r < 0.5 && w.gap - open > 130 * GS) { var c = A.rand(t + open / 2 + 50 * GS, b - open / 2 - 50 * GS); obs.push({ k: 'down', wx: wx, y: c - open / 2, w: 58, clr: 1e9, seed: Math.random() * 9 }); o = { k: 'up', wx: wx, y: c + open / 2, w: 58, seed: Math.random() * 9 }; fc = c; }
    else { var up = Math.random() < 0.5, h = Math.max(60 * GS, Math.min(w.gap - open, A.rand(0.32, 0.58) * w.gap)); o = { k: up ? 'up' : 'down', wx: wx, y: up ? b - h : t + h, w: 60, seed: Math.random() * 9 }; fc = up ? (t + o.y) / 2 : (b + o.y) / 2; }
    if (o) { o.clr = 1e9; obs.push(o); }
    var gapX = Math.max(330, speed * 0.86) * A.rand(1, 1.5) * (1 - lv * 0.12); nextOb = wx + gapX;
    // 보석 줄: 빈 길을 알려 주는 곡선
    if (Math.random() < 0.62) { lineId++; var m = 5 + Math.floor(Math.random() * 3), am2 = Math.random() < 0.5 ? 26 : -26; lines[lineId] = m; for (i = 0; i < m; i++) { var u = i - (m - 1) / 2; gems.push({ wx: wx + u * 44, y: fc + Math.cos(u / m * 3.1) * am2 * GS - am2 * 0.6, id: lineId, i: i }); } }
    if (wx > nextIt) { var kind = shield || Math.random() < 0.6 ? 'ring' : 'bubble'; items.push({ k: kind, wx: wx + gapX * 0.5, y: w.mid }); nextIt = wx + A.rand(3600, 5200); }
  }
  function reset() {
    P = { x: PX, y: H / 2, vy: 0 }; walls = []; obs = []; gems = []; items = []; lines = {}; lineId = 0; speed = 300; dist = 0; score = 0; gemN = 0; dyingT = 0; hold = false; EV.length = 0; ev('reset', 0, 0);
    started = false; graceT = 0; bonus = 0; nearN = 0; nearC = 0; nearT = 0; zone = 0; nextOb = 1250; nextIt = 2600; dash = 0; inv = 0; shield = true; slope = 0; slopeN = 0; segN = Math.floor(-BACK / SEG) - 1; brokeN = 0; bestHit = false; bestM = +A.get('neowa_cave_dist', '0') || 0; wv++;
    walls.push({ n: segN, wx: segN * SEG, mid: H / 2, gap: 560 * GS }); grow(); fx.clear(); hud();
  }
  function grow() { while (walls[walls.length - 1].wx < dist + W + AHEAD) nextWall(); }
  function wallAt(wx) {
    var i = Math.floor(wx / SEG) - walls[0].n; if (i < 0 || i >= walls.length - 1) return { top: 0, bot: H }; var a = walls[i], b = walls[i + 1], k = (wx - a.wx) / SEG, mid = A.lerp(a.mid, b.mid, k), gap = A.lerp(a.gap, b.gap, k); return { top: mid - gap / 2, bot: mid + gap / 2 };
  }
  function die() {
    if (dyingT > 0) return; dyingT = 1.3; ev('die', P.x, P.y); if (!on3()) { fx.burst(P.x, P.y, '#ffb060', 40, 400, 0.8, 4); fx.burst(P.x, P.y, '#fff', 12, 280, 0.4, 2.4); }
    fx.shake(16, 0.5); fx.flashIt('#ff5533', 0.35); A.sfx('bigboom'); A.vibrate(160); S.slow(0.3, 0.35); var m = Math.floor(dist / 10); if (m > bestM) A.set('neowa_cave_dist', String(m));
  }
  // 부딪힘: 질주 중에는 부수고, 보호막이 있으면 한 번 튕겨 나감
  function bump(o, w) {
    if (dyingT > 0) return true;
    if (dash > 0) { if (o) smash(o); return false; }
    if (inv > 0) return false;
    if (shield) { shield = false; inv = 1.5; ev('pop', P.x, P.y); fx.text(P.x + 30, P.y - 46, '보호막이 막았어요', '#cfeaff', 20); fx.shake(9, 0.3); A.sfx('puck', 1.4); A.vibrate(60); P.vy = P.y > w.top + (w.bot - w.top) / 2 ? -420 : 360; if (o) smash(o); return false; }
    die(); return true;
  }
  function smash(o) {
    if (o.dead) return; o.dead = true; brokeN++; bonus += 20; var y = o.k === 'up' ? Math.max(o.y + 20, P.y) : o.k === 'down' ? Math.min(o.y - 20, P.y) : o.k === 'drop' ? o.y + o.fall + o.len * 0.5 : o.y; ev('smash', o.wx - dist, y, { k: o.k }); if (!on3()) fx.burst(o.wx - dist, y, '#d8c8a8', 22, 380, 0.6, 5); fx.text(o.wx - dist, y - 30, '+20', '#ffe0a0', 20); fx.shake(8, 0.2); A.sfx('boom', 1.1); A.vibrate(25);
  }
  function near(o) { nearN++; nearC = nearT > 0 ? Math.min(5, nearC + 1) : 1; nearT = 5; var p = 30 * nearC; bonus += p; ev('near', P.x, P.y, { n: nearC }); fx.text(P.x + 30, P.y - 40, '아슬아슬 +' + p + (nearC > 1 ? ' ×' + nearC : ''), '#ffd0a0', 20 + nearC * 2); A.sfx('tick', 1.1 + nearC * 0.12); S.slow(0.45, 0.10); A.vibrate(12); }
  function update(dt) {
    fx.update(dt);
    if (dyingT > 0) { dyingT -= dt; P.vy += 900 * dt; if (dyingT <= 0) S.gameOver(score, [['거리', Math.floor(dist / 10) + 'm'], ['도착한 곳', zoneName(zone)], ['아슬아슬', String(nearN)], vsBest(score)]); return; }
    speed = Math.min(600, 300 + dist / 95); var v = speed * (dash > 0 ? 1.75 : 1), dx = v * dt; dist += dx; dash = Math.max(0, dash - dt); if (dash === 0 && P.was) { P.was = false; inv = 0.9; ev('dashend', P.x, P.y); } inv = Math.max(0, inv - dt); nearT = Math.max(0, nearT - dt);
    while (walls.length && walls[1].wx < dist - BACK) walls.shift(); grow();
    var keep = function (o) { return !o.dead && o.wx > dist - 260; }; if (obs.length && !keep(obs[0])) obs = obs.filter(keep); if (gems.length && gems[0].wx < dist - 60) gems = gems.filter(function (g) { return g.wx > dist - 60; }); items = items.filter(function (g) { return !g.dead && g.wx > dist - 60; });
    if (!started) { graceT += dt; if (hold || graceT > 2.6) { started = true; if (hold) tutDone(); } else { P.y = A.lerp(P.y, H / 2 + Math.sin(graceT * 4) * 14, Math.min(1, dt * 6)); P.vy = 0; } }
    if (started) { P.vy += (hold ? -1900 : 1700) * dt; P.vy = A.clamp(P.vy, -560, 620); P.y += P.vy * dt; }
    if (hold && !on3()) fx.spark(P.x - 18, P.y + 6, A.pick(['#ffd8a0', '#fff']), -speed * 0.5, A.rand(60, 160), 0.3, 2.4);
    var wx = dist + P.x, w = wallAt(wx);
    if (P.y - 13 < w.top || P.y + 13 > w.bot) { if (bump(null, w)) return; var top = P.y - 13 < w.top; P.y = top ? w.top + 13 : w.bot - 13; P.vy = top ? Math.max(P.vy, 60) : Math.min(P.vy, -60); if (dash > 0 || inv > 0) ev('scrape', P.x, P.y + (top ? -13 : 13)); }
    for (var i = 0; i < obs.length; i++) {
      var o = obs[i]; if (o.dead) continue; var ddx = o.wx - wx, ax = Math.abs(ddx), hit = false, c = 1e9;
      if (o.k === 'lift') o.y = o.by + Math.sin(dist / 300 + o.ph) * o.amp; else if (o.k === 'bat') { if (ddx < W) o.wx -= 46 * dt; o.y = o.by + Math.sin(dist / 95 + o.ph) * o.amp; }
      else if (o.k === 'drop') { if (!o.st && ddx < v * 0.95 && ddx > 0) { o.st = 1; o.t = 0.36; ev('crack', o.wx - dist, o.y); A.sfx('tick', 0.6); } if (o.st === 1) { o.t -= dt; if (o.t <= 0) { o.st = 2; } } if (o.st === 2) { o.v += 1500 * dt; o.fall += o.v * dt; var fl = wallAt(o.wx).bot; if (o.y + o.fall + o.len > fl + 20) { o.dead = true; ev('land', o.wx - dist, fl); A.sfx('boom', 1.5); fx.shake(4, 0.15); continue; } } }
      if (ax > 90) { if (ddx < -46 && !o.done) { o.done = true; if (o.clr < 30 && dash <= 0) near(o); else if (o.k !== 'bat') bonus += 10; } continue; }
      if (o.k === 'up' || o.k === 'down') { var dp = o.k === 'up' ? P.y + 10 - o.y : o.y - (P.y - 10), hw = A.lerp(5, o.w / 2, A.clamp(dp / 80, 0, 1)); hit = dp > 0 && ax < hw + 9; if (ax < o.w / 2 + 14) c = -dp; }
      else if (o.k === 'drop') { var a = o.y + o.fall, b = a + o.len, ky = A.clamp((b - (P.y - 10)) / o.len, 0, 1); hit = P.y - 10 < b && P.y + 10 > a && ax < A.lerp(5, o.w / 2, ky) + 9; c = ax < o.w / 2 + 12 ? Math.max(P.y - 10 - b, a - P.y - 10) : 1e9; }
      else { var ds = Math.hypot(ddx, o.y - P.y) - o.r - 11; hit = ds < 0; c = ds; }
      if (hit) { if (bump(o, w)) return; } else if (c > 0) o.clr = Math.min(o.clr, c);
      if (ddx < -46 && !o.done && !o.dead) { o.done = true; if (o.clr < 30 && dash <= 0 && inv <= 0) near(o); else if (o.k !== 'bat') bonus += 10; }
    }
    for (i = gems.length - 1; i >= 0; i--) { var g = gems[i], gx = g.wx - wx, gy = g.y - P.y, dd = Math.hypot(gx, gy); if (dash > 0 && dd < 210) { g.wx -= gx * Math.min(1, dt * 11); g.y -= gy * Math.min(1, dt * 11); g.wx += dx * 0.6; }
      if (dd < 34) { gems.splice(i, 1); gemN++; ev('gem', g.wx - dist, g.y); if (!on3()) fx.burst(g.wx - dist, g.y, '#ffd166', 10, 200, 0.4, 3); A.sfx('coin', 1 + (g.i || 0) * 0.07); if (--lines[g.id] === 0) { bonus += 50; fx.text(P.x + 30, P.y - 60, '보석 줄 완성 +50', '#ffe48a', 22); A.sfx('gold', 1.1); ev('line', P.x, P.y); } } }
    items.forEach(function (it) { if (Math.abs(it.wx - wx) > 26 || Math.abs(it.y - P.y) > (it.k === 'ring' ? 62 : 38)) return; it.dead = true;
      if (it.k === 'ring') { dash = 2.4; P.was = true; ev('dash', P.x, P.y); fx.text(P.x + 40, P.y - 50, '질주!', '#fff1b8', 34); A.sfx('level'); A.sfx('power'); fx.shake(8, 0.3); A.vibrate([20, 20, 40]); } else { shield = true; ev('shield', P.x, P.y); fx.text(P.x + 30, P.y - 50, '보호막', '#cfeaff', 26); A.sfx('power'); } });
    var z = Math.floor(wx / ZL); if (z > zone) { zone = z; bonus += 100 * Math.min(10, z); S.banner(zoneName(z), z >= 6 ? '속도와 돌기둥이 더 매서워요' : ZONES[z % 6].d); A.sfx('level'); ev('zone', P.x, P.y); fx.text(W / 2, H * 0.32, '+' + 100 * Math.min(10, z), '#ffe48a', 28); }
    if (bestM > 60 && !bestHit && dist / 10 > bestM) { bestHit = true; ev('best', P.x, P.y); fx.text(P.x + 40, P.y - 70, '가장 멀리 왔어요!', '#ffe48a', 26); A.sfx('win'); }
    score = Math.floor(dist / 10) + gemN * 25 + bonus; hud();
  }
  /* ---------- 2D 그림(3D를 못 쓸 때) ---------- */
  function mixc(a, b, k) { var f = function (h, i) { return parseInt(h.substr(1 + i * 2, 2), 16); }, r = []; for (var i = 0; i < 3; i++) r.push(Math.round(f(a, i) + (f(b, i) - f(a, i)) * k)); return 'rgb(' + r.join(',') + ')'; }
  function pal(d) { var z = Math.floor(d / ZL), k = Math.max(0, (d - z * ZL - (ZL - 500)) / 500), a = ZONES[((z % 6) + 6) % 6], b = ZONES[(((z + 1) % 6) + 6) % 6]; return { far: mixc(a.far, b.far, k), far2: mixc(a.far2, b.far2, k), rock: mixc(a.rock, b.rock, k), edge: mixc(a.edge, b.edge, k) }; }
  function render2D(c) {
    var o = fx.offset(), t = S.time, d = dist || 0, p = pal(d + W / 2), i, x, y; c.save(); c.translate(o[0], o[1]); var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, p.far); g.addColorStop(0.5, p.far2); g.addColorStop(1, p.far); c.fillStyle = g; c.fillRect(-20, -20, W + 40, H + 40);
    for (var l = 0; l < 2; l++) { c.fillStyle = p.rock; c.globalAlpha = 0.22 + l * 0.16; for (var s = 0; s < 2; s++) { c.beginPath(); c.moveTo(-20, s ? H + 20 : -20); for (x = -20; x <= W + 20; x += 20) { var q = x + d * (0.2 + l * 0.22), hh = H * (0.12 + l * 0.04) + Math.sin(q * 0.011 + l * 3 + s) * 44 + Math.sin(q * 0.037 + s * 2) * 16; c.lineTo(x, s ? H - hh : hh); } c.lineTo(W + 20, s ? H + 20 : -20); c.fill(); } } c.globalAlpha = 1;
    if (!walls) { c.restore(); return; }
    var i0 = Math.max(0, Math.floor((d - 40) / SEG) - walls[0].n), i1 = Math.min(walls.length - 1, i0 + Math.ceil((W + 100) / SEG));
    for (s = 0; s < 2; s++) { c.beginPath(); c.moveTo(walls[i0].wx - d, s ? H + 20 : -20); for (i = i0; i <= i1; i++) c.lineTo(walls[i].wx - d, walls[i].mid + (s ? 1 : -1) * walls[i].gap / 2); c.lineTo(walls[i1].wx - d, s ? H + 20 : -20); c.closePath(); c.fillStyle = p.rock; c.fill(); c.save(); c.clip(); c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 10; for (var k = 1; k < 5; k++) { c.beginPath(); for (i = i0; i <= i1; i++) { y = walls[i].mid + (s ? 1 : -1) * (walls[i].gap / 2 + k * 46 + Math.sin(walls[i].n * 1.7 + k * 2) * 12); if (i > i0) c.lineTo(walls[i].wx - d, y); else c.moveTo(walls[i].wx - d, y); } c.stroke(); } c.restore(); c.strokeStyle = p.edge; c.lineWidth = 7; c.lineJoin = 'round'; c.beginPath(); for (i = i0; i <= i1; i++) { y = walls[i].mid + (s ? 1 : -1) * walls[i].gap / 2; if (i > i0) c.lineTo(walls[i].wx - d, y); else c.moveTo(walls[i].wx - d, y); } c.stroke(); }
    if (bestM > 60) { x = bestM * 10 + PX - d; if (x > -40 && x < W + 40) { var wb = wallAt(bestM * 10 + PX); c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.moveTo(x, wb.bot); c.lineTo(x, wb.bot - 70); c.stroke(); c.fillStyle = '#e2453a'; c.beginPath(); c.moveTo(x, wb.bot - 70); c.lineTo(x + 36, wb.bot - 58); c.lineTo(x, wb.bot - 46); c.fill(); } }
    obs.forEach(function (o) { x = o.wx - d; if (o.dead || x < -60 || x > W + 60) return; var w = wallAt(o.wx); c.fillStyle = mixc(ZONES[Math.floor(o.wx / ZL) % 6].rock, '#ffffff', 0.18); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 3; c.beginPath();
      if (o.k === 'up' || o.k === 'down') { var u = o.k === 'up' ? 1 : -1, by = u > 0 ? w.bot + 14 : w.top - 14; c.moveTo(x - o.w / 2 - 6, by); c.lineTo(x - o.w / 2, o.y + u * 80); c.lineTo(x - 5, o.y); c.lineTo(x + 5, o.y); c.lineTo(x + o.w / 2, o.y + u * 80); c.lineTo(x + o.w / 2 + 6, by); } else if (o.k === 'drop') { var a = o.y + o.fall + (o.st === 1 ? Math.sin(t * 70) * 3 : 0); c.moveTo(x - o.w / 2, a); c.lineTo(x + o.w / 2, a); c.lineTo(x + 4, a + o.len); c.lineTo(x - 4, a + o.len); } else if (o.k === 'lift') { c.strokeStyle = '#c8b890'; c.moveTo(x, w.top - 10); c.lineTo(x, o.y - o.r); c.stroke(); c.beginPath(); c.arc(x, o.y, o.r, 0, 7); c.strokeStyle = 'rgba(0,0,0,.35)'; } else { c.fillStyle = '#4a3350'; var f = Math.sin(t * 22 + o.ph) * 14; c.moveTo(x, o.y - 6); c.quadraticCurveTo(x - 20, o.y - 18 - f, x - 34, o.y - f); c.quadraticCurveTo(x - 18, o.y + 2, x, o.y + 10); c.quadraticCurveTo(x + 18, o.y + 2, x + 34, o.y - f); c.quadraticCurveTo(x + 20, o.y - 18 - f, x, o.y - 6); }
      c.closePath(); c.fill(); c.stroke(); });
    gems.forEach(function (m) { x = m.wx - d; if (x < -20 || x > W + 20) return; var q = Math.abs(Math.cos(t * 3 + m.i * 0.5)) * 9 + 3; c.fillStyle = '#ffd24a'; c.strokeStyle = '#a86a10'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, m.y - 13); c.lineTo(x + q, m.y); c.lineTo(x, m.y + 13); c.lineTo(x - q, m.y); c.closePath(); c.fill(); c.stroke(); });
    items.forEach(function (m) { x = m.wx - d; if (x < -40 || x > W + 40) return; if (m.k === 'ring') { c.strokeStyle = '#ffe08a'; c.lineWidth = 8; c.beginPath(); c.ellipse(x, m.y, 20, 56, 0, 0, 7); c.stroke(); } else { c.fillStyle = 'rgba(180,225,255,.45)'; c.strokeStyle = '#eaf7ff'; c.lineWidth = 3; c.beginPath(); c.arc(x, m.y, 24, 0, 7); c.fill(); c.stroke(); } });
    if (dyingT <= 0 && (inv <= 0 || dash > 0 || Math.sin(t * 40) > -0.3)) { c.save(); c.translate(P.x, P.y); c.rotate(A.clamp(P.vy / 900, -0.5, 0.5)); if (dash > 0) { c.fillStyle = 'rgba(255,230,150,.5)'; c.beginPath(); c.moveTo(-14, -14); c.lineTo(-120, 0); c.lineTo(-14, 14); c.fill(); } c.fillStyle = '#e8623a'; c.beginPath(); c.ellipse(0, 0, 24, 10, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(-18, -2); c.lineTo(-30, -16); c.lineTo(-20, -15); c.lineTo(-8, -5); c.fill(); c.fillStyle = '#fff4dc'; c.beginPath(); c.ellipse(-2, 3, 13, 4, 0.1, 0, 7); c.fill(); c.fillStyle = '#4a7a98'; c.beginPath(); c.ellipse(5, -8, 7, 5, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.ellipse(26, 0, 2.5, 15 * Math.abs(Math.sin(t * 50)) + 3, 0, 0, 7); c.fill(); if (shield) { c.strokeStyle = 'rgba(220,242,255,.9)'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 32, 0, 7); c.stroke(); } c.restore(); }
    c.restore();
  }
  function drawOver(c, t, d3) {
    var o = fx.offset(); c.save(); c.translate(o[0], o[1]);
    if (P && S.state === 'playing' && !started && dyingT <= 0) tutText(c, isTouch() ? '누르고 있으면 상승' : 'Space·↑ 누르고 있으면 상승', '떼면 내려가요', H / 2 - 130);
    if (P && dyingT <= 0 && dash > 0) { c.fillStyle = 'rgba(0,0,0,.35)'; A.rr(c, P.x - 34, P.y + 36, 68, 8, 4); c.fill(); c.fillStyle = '#ffd86a'; A.rr(c, P.x - 32, P.y + 38, 64 * dash / 2.4, 4, 2); c.fill(); }
    if (P && S.state === 'playing') { // 이번 동굴이 얼마나 남았는지
      var bw = Math.min(300, W - 200), bx = W / 2 - bw / 2, by = H - (W > H ? 16 : 26), k = ((dist + P.x) % ZL) / ZL; c.fillStyle = 'rgba(10,12,18,.45)'; A.rr(c, bx - 12, by - 20, bw + 24, 34, 14); c.fill(); c.fillStyle = 'rgba(255,255,255,.25)'; A.rr(c, bx, by + 2, bw, 5, 2.5); c.fill(); c.fillStyle = '#ffd86a'; A.rr(c, bx, by + 2, Math.max(5, bw * k), 5, 2.5); c.fill(); c.fillStyle = '#fff'; c.font = '700 13px "Pretendard Variable",system-ui'; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText(zoneName(zone), bx, by - 8); c.textAlign = 'right'; c.fillStyle = 'rgba(255,255,255,.75)'; c.fillText('다음 동굴 ' + Math.ceil((ZL - (dist + P.x) % ZL) / 10) + 'm', bx + bw, by - 8); }
    if (!d3) fx.draw(c); c.restore(); if (!d3) fx.drawFlash(c, W, H);
  }
  function render(c) { var d3 = !!(G3 && G3.draw(c, fx)); if (!d3) render2D(c); drawOver(c, S.time, d3); }  // 3D일 때 fx는 G3.draw가 그림
  function state3() { return { ev: EV, state: S.state, W: W, H: H, P: P, PX: PX, SEG: SEG, ZL: ZL, walls: walls, wv: wv, obs: obs || [], gems: gems || [], items: items || [], dist: dist || 0, speed: speed || 300, hold: hold, zone: zone || 0, dash: dash || 0, inv: inv || 0, shield: !!shield, dying: dyingT || 0, started: started, best: bestM > 60 ? bestM * 10 + PX : -1 }; }
  var last = '';
  function hud() { var k = score + '|' + gemN; if (k === last) return; last = k; document.getElementById('hA').textContent = A.fmt(score); document.getElementById('hB').textContent = Math.floor(dist / 10) + 'm'; document.getElementById('hC').textContent = gemN; }
  var stage = document.getElementById('stage');
  stage.addEventListener('pointerdown', function (e) { if (S.state === 'playing') { e.preventDefault(); hold = true; } });
  window.addEventListener('pointerup', function () { hold = false; }); window.addEventListener('pointercancel', function () { hold = false; }); window.addEventListener('blur', function () { hold = false; });
  // 가로 화면: 오른쪽 패널에 같은 점수판을 만들어 글자를 따라 씀
  function landStats(S) {
    var hd = document.querySelector('.g-hud'); if (!hd || !S.panelSlot || S.panelSlot.firstChild) return; hd.setAttribute('data-land-hide', '');
    var src = ['hA', 'hB', 'hC'].map(function (id) { return document.getElementById(id); }), card = document.createElement('div'); card.className = 'g-card gp-stats';
    var outs = src.map(function (el) { var d = document.createElement('div'), sp = document.createElement('span'), b = document.createElement('b'), lb = el.parentNode.querySelector('.h-lb'); sp.textContent = lb ? lb.textContent : ''; d.appendChild(sp); d.appendChild(b); card.appendChild(d); return b; }); S.panelSlot.appendChild(card);
    function sync() { src.forEach(function (el, i) { outs[i].textContent = el.textContent; }); }
    var mo = new MutationObserver(sync); src.forEach(function (el) { mo.observe(el, { childList: true, characterData: true, subtree: true }); }); sync();
  }
  function tutDone() { A.set('neowa_cave_tut', '1'); }
  function isTouch() { return document.body.classList.contains('touch'); }
  function vsBest(sc) { var b = S.best || 0; return ['최고 대비', !b ? '첫 기록' : sc > b ? '+' + A.fmt(sc - b) + ' 신기록' : '-' + A.fmt(b - sc)]; }
  function tutText(c, a, b, y) {
    c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 26px "Pretendard Variable",system-ui'; var w = c.measureText(a).width + 52; c.fillStyle = 'rgba(12,14,20,.62)'; A.rr(c, W / 2 - w / 2, y - 32, w, 84, 18); c.fill();
    c.fillStyle = 'rgba(255,255,255,' + (0.85 + Math.sin(S.time * 5) * 0.15) + ')'; c.fillText(a, W / 2, y); c.font = '600 17px "Pretendard Variable",system-ui'; c.fillStyle = 'rgba(255,255,255,.75)'; c.fillText(b, W / 2, y + 30); c.restore();
  }
  // 시작 화면: 장애물 없는 동굴을 천천히 날아감
  function idle(dt) { fx.update(dt); if (S.state !== 'ready') return; if (!walls) { reset(); nextOb = 1e12; obs = []; gems = []; shield = false; } dist += 130 * dt; while (walls[1].wx < dist - BACK) walls.shift(); grow(); var w = wallAt(dist + P.x); P.y = A.lerp(P.y, (w.top + w.bot) / 2 + Math.sin(S.time * 1.6) * 30, Math.min(1, dt * 3)); }
  function holdKey(e) { return e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W'; }
  var S = new A.Shell({ id: 'cave', W: W, H: H, land: [960, 720], onResize: geo, reset: reset, update: update, idle: idle, render: render,
    keydown: function (e) { if (holdKey(e)) hold = true; }, keyup: function (e) { if (holdKey(e)) hold = false; } });
  function js(u, f) { var s = document.createElement('script'); s.src = u; s.onload = f; document.head.appendChild(s); }
  js('../assets/arcade/g3d.js?v=1', function () { js('../assets/arcade/3d/kit.js?v=1', function () { G3 = A.G3D.boot('cave', state3, { ver: 1, pr: 1.75, soft: true }); }); });
})();
