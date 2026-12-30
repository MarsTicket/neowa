(function () {
  'use strict';
  var A = Arcade;
  var W = 540, H = 960, land = false;

  /* =====================================================================
     구슬 사슬: 햇살 드는 정원의 돌길을 구르는 유리구슬
     - 구슬은 왼쪽 돌문에서 굴러 들어와 가운데 샘의 소용돌이로 향합니다.
     - 구슬을 쏘아 끼우고 같은 색 3개를 붙이면 깨집니다. 벌어진 틈이 닫히며 또 깨지면 연쇄.
     - 특별한 구슬(폭탄·되감기·모래시계·보석)은 함께 깨면 효과가 납니다.
     - 3D 그림은 assets/arcade/3d/marble.js. 3D를 못 쓰면 아래 2D 그림이 나옵니다.
     ===================================================================== */

  var COL = [
    { id: 'blue', hex: '#2f86ff', dk: '#0b2f7a' },
    { id: 'red', hex: '#f0384a', dk: '#6b0d1c' },
    { id: 'amber', hex: '#ffb31f', dk: '#8a4a00' },
    { id: 'green', hex: '#2fc05a', dk: '#0c5426' },
    { id: 'violet', hex: '#a45cff', dk: '#43128a' },
    { id: 'pearl', hex: '#fbf3e4', dk: '#9a8a72' }
  ];
  var WILD = 6;
  var SPC = { bomb: '폭탄 구슬', back: '되감기', slow: '느린 시간', gem: '보석' };

  var R = 18, SP = 36;
  var pathPts = [], cum = [0], totalPx = 1, totalSlots = 100;
  var cx = 270, cy = 420, cannon = { x: 270, y: 420 }, portal = { x: 270, y: 420, r: 44 };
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

  var balls = [], shots = [], pops = [];
  var aim = -Math.PI / 2, keyL = 0, keyR = 0, keyV = 0, recoil = 0;
  var curC = 0, nextC = 1, swapT = 0;
  var score = 0, wave = 1, lives = 3, combo = 0, comboT = 0, maxCombo = 0;
  var gauge = 0, feverT = 0, popped = 0;
  var slowMul = 1, scoreMul = 1, maxMult = 8, assist = 0.052, headStart = 0, spRate = 0.09;
  var bombs = 0, wilds = 0, backT = 0, slowT = 0, introT = 0, bossT = 0;
  var choosing = false, choices = [], pickI = 0, dying = 0, clearT = 0, cool = 0, hintT = 0, sinkT = 0;
  var pointerId = null, consumed = false;
  var bossRef = null, bossMax = 0;
  var stage = document.getElementById('stage');
  var lastHud = '', tickT = 0, danger = 0;

  function on3() { return !!(G3 && G3.on); }
  function ev(t, x, y, o) { if (!on3()) return; o = o || {}; o.t = t; o.x = x; o.y = y; if (EV.length < 80) EV.push(o); }

  /* ---------- 길(소용돌이) ---------- */
  function buildPath(w, h) {
    var R0 = Math.min(w * 0.445, h * 0.335), R1 = Math.max(62, R0 * 0.29);
    cx = w / 2; cy = h * 0.425;
    var turns = 3.05, steps = Math.round(turns * 120), i;
    R = Math.max(13, Math.min(21, Math.round((R0 - R1) / turns * 0.37)));
    SP = R * 2;
    pathPts = [];
    for (i = 0; i < 40; i++) pathPts.push({ x: -SP * 1.5 + (cx + SP * 1.5) * i / 40, y: cy - R0 }); // 돌문에서 들어오는 곧은 길
    for (i = 0; i <= steps; i++) {
      var t = i / steps, a = -Math.PI / 2 + t * turns * Math.PI * 2, rad = R0 + (R1 - R0) * t;
      pathPts.push({ x: cx + Math.cos(a) * rad, y: cy + Math.sin(a) * rad });
    }
    var ea = -Math.PI / 2 + turns * Math.PI * 2; // 끝은 안쪽으로 휘어 샘으로 이어짐
    for (i = 1; i <= 26; i++) { t = i / 26; a = ea + t * 1.15; rad = R1 - (R1 - (R1 - R * 1.25) * 0.8) * t * t * (3 - 2 * t); pathPts.push({ x: cx + Math.cos(a) * rad, y: cy + Math.sin(a) * rad }); }
    cum = [0]; totalPx = 0;
    for (i = 1; i < pathPts.length; i++) { totalPx += Math.hypot(pathPts[i].x - pathPts[i - 1].x, pathPts[i].y - pathPts[i - 1].y); cum.push(totalPx); }
    totalSlots = totalPx / SP;
    cannon = { x: cx, y: cy }; portal = { x: cx, y: cy, r: R1 - R * 1.25 };
  }
  var _p = { x: 0, y: 0, tx: 1, ty: 0 };
  function posAt(d, o) {
    o = o || { x: 0, y: 0, tx: 1, ty: 0 };
    var s = d * SP, n = pathPts.length, a, b, k, seg;
    if (s <= 0) { o.x = pathPts[0].x + s; o.y = pathPts[0].y; o.tx = 1; o.ty = 0; return o; }
    if (s >= totalPx) { a = pathPts[n - 2]; b = pathPts[n - 1]; seg = Math.hypot(b.x - a.x, b.y - a.y) || 1; k = Math.min(1, (s - totalPx) / (SP * 2)); o.x = b.x + (cx - b.x) * k; o.y = b.y + (cy - b.y) * k; o.tx = (b.x - a.x) / seg; o.ty = (b.y - a.y) / seg; return o; }
    var lo = 0, hi = n - 1;
    while (lo < hi - 1) { var mid = (lo + hi) >> 1; if (cum[mid] <= s) lo = mid; else hi = mid; }
    seg = (cum[lo + 1] - cum[lo]) || 1; k = (s - cum[lo]) / seg; a = pathPts[lo]; b = pathPts[lo + 1];
    o.x = a.x + (b.x - a.x) * k; o.y = a.y + (b.y - a.y) * k; o.tx = (b.x - a.x) / seg; o.ty = (b.y - a.y) / seg; return o;
  }
  // 구슬이 보이는 자리: 끼어든 구슬은 날아온 곳에서, 밀린 구슬은 부드럽게
  function ballPos(b, o) { o = posAt(b.v, o); if (b.ox) { o.x += b.ox; o.y += b.oy; } return o; }

  /* ---------- 사슬 만들기 ---------- */
  function activeColors() { return Math.min(4 + Math.floor((wave - 1) / 3), COL.length); }
  function randomColor() {
    var n = activeColors(), c = A.irand(0, n - 1), L = balls.length;
    if (L >= 2 && balls[L - 1].c === c && balls[L - 2].c === c) c = (c + 1 + A.irand(0, n - 2)) % n;
    else if (L >= 1 && Math.random() < 0.22 && !(L >= 2 && balls[L - 1].c === balls[L - 2].c) && balls[L - 1].c >= 0) c = balls[L - 1].c;
    return c;
  }
  // 다음 구슬은 사슬에 남아 있는 색에서만 나옵니다 (쓸 데 없는 색이 나와 막히지 않게)
  function shotColor() {
    var have = [], i;
    for (i = 0; i < balls.length; i++) if (!balls[i].boss && balls[i].d > 0) have.push(balls[i].c);
    return have.length ? A.pick(have) : A.irand(0, activeColors() - 1);
  }
  function speedNow() {
    var s = Math.min(1.9, 0.44 + wave * 0.06) * slowMul;
    if (wave % 5 === 0) s *= 0.85;
    if (feverT > 0) s *= 0.5;
    if (slowT > 0) s *= 0.4;
    if (balls.length && totalSlots - balls[0].d < 8) s *= 0.72; // 끝에서는 조금 봐줍니다
    return s;
  }
  function startWave(w) {
    wave = w; choosing = false; choices = []; shots = []; pops = []; balls = [];
    combo = 0; comboT = 0; dying = 0; clearT = 0; cool = 0; backT = 0; slowT = 0; danger = 0; sinkT = 0;
    hintT = w === 1 ? 9 : 0; introT = 1.7;
    var n = Math.min(26 + w * 3, 70), isBoss = w % 5 === 0, i, b;
    if (isBoss) { bossMax = 6 + w * 2; balls.push({ c: -1, boss: true, hp: bossMax, flash: 0 }); bossT = 8; }
    for (i = 0; i < n; i++) {
      b = { c: 0, flash: 0 }; b.c = randomColor();
      if (i > 3 && Math.random() < spRate && !balls[balls.length - 1].sp) b.sp = A.pick(w < 2 ? ['bomb', 'back', 'gem'] : ['bomb', 'back', 'slow', 'gem']);
      balls.push(b);
    }
    var gap = isBoss ? 0.35 : 0;
    for (i = 0; i < balls.length; i++) { balls[i].d = balls[i].v = -1 - i - (i ? gap : 0); balls[i].born = 1; balls[i].ox = balls[i].oy = 0; }
    bossRef = isBoss ? balls[0] : null;
    curC = A.irand(0, activeColors() - 1); nextC = A.irand(0, activeColors() - 1);
    A.music.mood(isBoss ? 'boss' : null);
    A.sfx('drop', 0.8); ev('gate', 0, 0);
    if (w > 1) S.banner(isBoss ? '두목 등장' : w + '번째 사슬', isBoss ? '바로 뒤 구슬을 깨면 크게 다칩니다' : '구슬이 굴러 들어옵니다');
    hud();
  }

  /* ---------- 사슬의 틈 ----------
     양쪽 끝 색이 같으면 앞쪽이 자석처럼 뒤로 붙고, 다르면 앞쪽은 느려지고 뒤쪽이 따라붙습니다. */
  function link(i) { return (balls[i].boss || balls[i - 1].boss) ? 1.35 : 1; } // i-1 과 i 사이에 필요한 간격
  function gapIndex() { for (var i = 1; i < balls.length; i++) if (balls[i - 1].d - balls[i].d > link(i) + 0.02) return i; return -1; }
  function chainStep(dt) {
    var n = balls.length, i, step;
    if (!n) return;
    if (introT > 0) { introT -= dt; var goal = totalSlots * (0.40 + Math.min(0.2, wave * 0.018)) + headStart; step = Math.max(0, (goal - balls[0].d)) * Math.min(1, dt * 3.4); if (introT <= 0) hud(); }
    else step = speedNow() * dt;
    if (backT > 0) { backT -= dt; step = -9 * dt; }
    var g = gapIndex(), frontV = step, rearV = step;
    if (g > 0 && backT <= 0 && introT <= 0) {
      var ft = balls[g - 1], rh = balls[g], len = ft.d - rh.d;
      if (!ft.boss && !rh.boss && ft.c === rh.c) frontV = -Math.min(18, 2.6 + len * 3) * dt;
      else { frontV = ft.boss ? step : step * 0.25; rearV = Math.min(5, speedNow() + 3) * dt; }
    }
    for (i = g > 0 ? g : 0; i < n; i++) { balls[i].d += rearV; if (i > 0 && balls[i].d > balls[i - 1].d - link(i)) balls[i].d = balls[i - 1].d - link(i); }
    for (i = g > 0 ? g - 1 : -1; i >= 0; i--) { balls[i].d += frontV; var need = balls[i + 1].d + link(i + 1); if (balls[i].d < need) balls[i].d = need; }
    if (g > 0 && balls[g - 1].d - balls[g].d < link(g) + 0.02) { balls[g - 1].d = balls[g].d + link(g); if (frontV < 0) { A.sfx('puck', 0.9); ev('clack', 0, 0, { d: balls[g].d }); } }
    for (i = 0; i < n; i++) {
      var b = balls[i], dv = b.d - b.v; b.v += dv * Math.min(1, dt * 20); if (Math.abs(b.d - b.v) > 4) b.v = b.d;
      if (b.ox) { var k = Math.exp(-dt * 16); b.ox *= k; b.oy *= k; if (Math.abs(b.ox) + Math.abs(b.oy) < 0.4) b.ox = b.oy = 0; }
      if (b.born < 1) b.born = Math.min(1, b.born + dt * 6);
      if (b.flash > 0) b.flash = Math.max(0, b.flash - dt);
    }
    if (balls[0].d >= totalSlots - 0.2) leak();
  }
  function leak() {
    lives--; combo = 0; comboT = 0;
    A.sfx('splash', 0.8); A.sfx('hurt'); fx.shake(18, 0.6); A.vibrate([30, 40, 60]);
    ev('leak', portal.x, portal.y);
    if (!on3()) { fx.flashIt('#1f7fa8', 0.5); for (var q = 0; q < 14; q++) fx.burst(portal.x, portal.y, q % 2 ? '#8fe6f0' : '#ffffff', 2, 320, 0.7, 4); }
    if (lives <= 0) { sinkT = 0; dying = 1.9; A.music.mood(null); A.sfx('drop', 0.6); S.banner('사슬이 샘에 빠졌어요', ''); }
    else {
      // 앞의 구슬 몇 개가 빠지고 나머지는 뒤로 물러납니다
      var eat = 0; while (balls.length && eat < 5) { if (balls[0].boss) { balls[0].d -= 9; break; } pops.push({ c: balls[0].c, d: balls[0].d, sink: 1, life: 0.6, max: 0.6 }); balls.shift(); eat++; }
      backT = 1.15; S.banner('목숨 ' + lives + '개 남음', '사슬이 뒤로 밀려났어요');
    }
    hud();
  }

  /* ---------- 쏘기 ---------- */
  function muzzle(k) { return { x: cannon.x + Math.cos(aim) * R * k, y: cannon.y + Math.sin(aim) * R * k }; }
  function shoot(o) {
    var m = muzzle(2.1), a = aim;
    o.x = m.x; o.y = m.y; o.vx = Math.cos(a) * 980; o.vy = Math.sin(a) * 980; o.life = 1.6; shots.push(o);
    recoil = 1; ev('fire', m.x, m.y, { a: a, c: o.c, bomb: o.bomb });
  }
  function fire() {
    if (cool > 0 || choosing || dying > 0 || clearT > 0) return;
    // 조준 보조: 가까운 같은 색 구슬로 살짝 끌어당김
    var best = null, bestD = assist, ux = Math.cos(aim), uy = Math.sin(aim), i, p;
    for (i = 0; i < balls.length; i++) {
      if (balls[i].boss || balls[i].d < 0 || (balls[i].c !== curC && curC !== WILD)) continue;
      p = posAt(balls[i].d); var dx = p.x - cannon.x, dy = p.y - cannon.y;
      if (dx * ux + dy * uy <= 0) continue;
      var d = Math.abs(Math.atan2(dy, dx) - aim); if (d > Math.PI) d = Math.PI * 2 - d;
      if (d < bestD) { bestD = d; best = p; }
    }
    if (best) aim = Math.atan2(best.y - cannon.y, best.x - cannon.x);
    shoot({ c: curC, bomb: 0 }); cool = 0.17; hintT = Math.min(hintT, 1.2);
    A.sfx('shoot', 1.05, Math.cos(aim) * 0.6); A.sfx('pop', 0.7);
    curC = nextC; nextC = shotColor(); swapT = 0.16; hud();
  }
  function fireBomb() {
    if (bombs <= 0 || cool > 0 || choosing || dying > 0 || clearT > 0) return;
    bombs--; shoot({ c: curC, bomb: 1 }); cool = 0.25; A.sfx('whoosh', 0.8); hud();
  }
  function useWild() { if (wilds <= 0 || choosing || curC === WILD) return; wilds--; nextC = curC; curC = WILD; swapT = 0.16; A.sfx('power', 1.2); hud(); }
  function useSwap() { if (choosing || dying > 0) return; var q = curC; curC = nextC; nextC = q; swapT = 0.16; A.sfx('flip', 1.1); }

  function insertBall(j, col, x, y) {
    // 맞은 구슬의 앞쪽(샘 쪽)인지 뒤쪽인지 골라 끼웁니다
    var p = posAt(balls[j].d), front = (x - p.x) * p.tx + (y - p.y) * p.ty > 0, k = front ? j : j + 1, dNew;
    if (k === 0) dNew = balls[0].d + (balls[0].boss ? 1.35 : 1);
    else dNew = balls[k - 1].d - (balls[k - 1].boss ? 1.35 : 1);
    var b = { c: col, d: dNew, v: dNew, born: 0.7, flash: 0, ox: 0, oy: 0 }, q = posAt(dNew);
    b.ox = x - q.x; b.oy = y - q.y; balls.splice(k, 0, b);
    // 뒤쪽 구슬을 필요한 만큼만 밉니다
    for (var i = k + 1; i < balls.length; i++) { var mx = balls[i - 1].d - link(i); if (balls[i].d > mx) balls[i].d = mx; else break; }
    A.sfx('puck', 1.15 + Math.random() * 0.15, (x / W) * 2 - 1);
    ev('clack', x, y, { c: col }); if (!on3()) fx.burst(x, y, COL[col].hex, 7, 130, 0.28, 2.2);
    if (!checkRuns(0, b)) { combo = 0; comboT = 0; }
  }

  function mult() { return Math.min(1 + Math.max(0, combo - 1), maxMult); }
  function checkRuns(chain) {
    var any = false;
    for (var guard = 0; guard < 24; guard++) {
      var found = null, i = 0;
      while (i < balls.length) {
        if (balls[i].boss) { i++; continue; }
        var j = i + 1;
        while (j < balls.length && !balls[j].boss && balls[j].c === balls[i].c && balls[j - 1].d - balls[j].d < 1.2) j++;
        if (j - i >= 3 && balls[j - 1].d > -0.5) { found = [i, j]; break; }
        i = j;
      }
      if (!found) return any;
      any = true; popRun(found[0], found[1], chain);
    }
    return any;
  }
  function breakBall(b, i) {
    var p = ballPos(b); pops.push({ c: b.c, d: b.d, life: 0.35, max: 0.35 });
    ev('pop', p.x, p.y, { c: b.c, w: i * 0.028 });
    if (!on3()) { fx.burst(p.x, p.y, COL[b.c].hex, 14, 300, 0.55, 3.2); fx.ring(p.x, p.y, COL[b.c].hex, R * 0.9, 0.35); }
  }
  function popRun(a, b, chain) {
    var n = b - a, i, spc = [];
    combo++; comboT = 3.4; if (combo > maxCombo) maxCombo = combo;
    var m = mult(), gain = Math.round(n * 14 * m * scoreMul * (feverT > 0 ? 2 : 1));
    score += gain; popped += n; if (feverT <= 0) gauge = Math.min(100, gauge + n * 4 + combo * 2);
    var mid = posAt(balls[(a + b) >> 1].d), boss = a > 0 && balls[a - 1].boss && balls[a - 1].d - balls[a].d < 1.6;
    for (i = a; i < b; i++) { if (balls[i].sp) spc.push({ k: balls[i].sp, d: balls[i].d }); breakBall(balls[i], i - a); }
    balls.splice(a, n);
    fx.text(mid.x, mid.y - R, '+' + A.fmt(gain), feverT > 0 ? '#ffe066' : '#ffffff', 21 + Math.min(16, n * 2 + combo));
    if (chain) { fx.text(mid.x, mid.y - R * 3, '연쇄!', '#ffe066', 26 + Math.min(12, combo * 2)); A.sfx('gold', 1 + combo * 0.05); }
    else if (combo >= 2) fx.text(mid.x, mid.y - R * 3, '콤보 ×' + m, '#ffe066', 22);
    fx.shake(3 + Math.min(10, n * 1.2 + combo), 0.18);
    A.sfx('pop', 1 + combo * 0.07, (mid.x / W) * 2 - 1); A.sfx('match', 0.95 + combo * 0.05); if (combo >= 3) A.sfx('combo', 1 + combo * 0.05);
    if (n >= 5 || combo >= 4) { S.slow(0.35, 0.09); ev('big', mid.x, mid.y, { n: n }); }
    if (boss) damageBoss(a - 1, 3);
    spc.forEach(function (s) { special(s.k, s.d); });
    if (gauge >= 100) startFever();
  }
  function special(k, d) {
    var p = posAt(d);
    fx.text(p.x, p.y - R * 4.6, SPC[k] + '!', '#ffffff', 22); ev('sp', p.x, p.y, { k: k });
    if (k === 'bomb') bombBurst(p.x, p.y, 2.7);
    else if (k === 'back') { backT = Math.max(backT, 0.9); A.sfx('whoosh', 0.7); }
    else if (k === 'slow') { slowT = 6; A.sfx('ding', 0.7); }
    else { var g = Math.round(150 * scoreMul * mult() * (feverT > 0 ? 2 : 1)); score += g; fx.text(p.x, p.y + R * 1.5, '+' + g, '#ffe066', 24); A.sfx('coin'); }
  }
  function bombBurst(x, y, rr) {
    A.sfx('bigboom', 1.15); fx.shake(16, 0.4); ev('bomb', x, y, { r: R * rr }); S.slow(0.4, 0.08);
    if (!on3()) { fx.flashIt('#ffb52e', 0.25); fx.ring(x, y, '#ffd166', R * rr, 0.45); for (var i = 0; i < 20; i++) fx.burst(x, y, i % 2 ? '#ffd166' : '#ff5a3c', 2, 380, 0.6, 4); }
    var killed = 0;
    for (var k = balls.length - 1; k >= 0; k--) {
      if (!balls[k]) continue; var p = posAt(balls[k].d);
      if (balls[k].d > -0.5 && Math.hypot(p.x - x, p.y - y) < R * rr) { if (balls[k].boss) damageBoss(k, 4); else { breakBall(balls[k], 0); balls.splice(k, 1); killed++; } }
    }
    if (killed) { combo++; comboT = 3.4; if (combo > maxCombo) maxCombo = combo; var gain = Math.round(killed * 22 * mult() * scoreMul); score += gain; popped += killed; fx.text(x, y - R * 2, '+' + gain, '#ffe066', 24); }
  }
  function damageBoss(i, dmg) {
    var b = balls[i]; if (!b || !b.boss) return; b.hp -= dmg; b.flash = 0.25;
    var p = posAt(b.d); A.sfx('steel', 0.8); fx.shake(4 + dmg, 0.14); ev('bosshit', p.x, p.y, { n: dmg });
    if (!on3()) fx.burst(p.x, p.y, '#ffb52e', 10, 240, 0.4, 3);
    fx.text(p.x, p.y - R * 2.4, '-' + dmg, dmg > 1 ? '#ffe066' : '#ffffff', dmg > 1 ? 28 : 20);
    if (b.hp <= 0) {
      A.sfx('bigboom'); fx.shake(20, 0.6); S.slow(0.3, 0.16); ev('bossdie', p.x, p.y);
      if (!on3()) { for (var k = 0; k < 20; k++) fx.burst(p.x, p.y, k % 3 ? '#ff8a3c' : '#ffe066', 3, 420, 0.9, 4); }
      var gain = Math.round(400 * scoreMul); score += gain; fx.text(p.x, p.y - 40, '+' + gain, '#ffe066', 32);
      S.banner('두목 격파!', ''); balls.splice(i, 1); bossRef = null; A.music.mood(null);
      for (var j = 0; j < 4 && i < balls.length; j++) { breakBall(balls[i], j); balls.splice(i, 1); }
    } else score += Math.round(8 * scoreMul);
    hud();
  }
  function startFever() { feverT = 8; gauge = 0; S.banner('피버!', '점수 2배 · 사슬이 느려집니다'); ev('fever', cx, cy); A.sfx('power', 0.9); A.sfx('level'); A.music.intensity(2); }

  function updateShots(dt) {
    for (var i = shots.length - 1; i >= 0; i--) {
      var s = shots[i], hit = false, dist = Math.hypot(s.vx, s.vy) * dt, steps = Math.max(1, Math.ceil(dist / 7));
      for (var st = 0; st < steps && !hit; st++) {
        s.x += s.vx * dt / steps; s.y += s.vy * dt / steps;
        if (s.x < -40 || s.x > W + 40 || s.y < -40 || s.y > H + 40) { hit = true; combo = 0; break; }
        for (var j = 0; j < balls.length; j++) {
          if (balls[j].d < 0) break;
          var p = posAt(balls[j].d, _p), rr = R * (balls[j].boss ? 2 : 1.35);
          if (Math.abs(p.x - s.x) < rr && Math.hypot(p.x - s.x, p.y - s.y) < rr) {
            if (s.bomb) bombBurst(s.x, s.y, 3.4);
            else if (balls[j].boss) damageBoss(j, 1);
            else insertBall(j, s.c === WILD ? wildColor(j) : s.c, s.x, s.y);
            hit = true; break;
          }
        }
      }
      s.life -= dt; if (hit || s.life <= 0) shots.splice(i, 1);
    }
  }
  function wildColor(j) { // 옆 구슬 가운데 같은 색이 더 많이 이어진 쪽
    function run(c) { var n = 0, k; for (k = j; k < balls.length && balls[k].c === c; k++) n++; for (k = j - 1; k >= 0 && balls[k].c === c; k--) n++; return n; }
    var best = balls[j].c, bn = run(best);
    [j - 1, j + 1].forEach(function (k) { if (balls[k] && !balls[k].boss) { var c = balls[k].c, n = 0, q = k; while (balls[q] && balls[q].c === c) { n++; q += k < j ? -1 : 1; } if (n > bn) { bn = n; best = c; } } });
    return best;
  }
  function checkClear(dt) {
    if (choosing || dying > 0) return;
    if (clearT > 0) { clearT -= dt; if (clearT <= 0) { choosing = true; pickI = 0; choices = makeChoices(); } return; }
    if (!balls.length) {
      var bonus = Math.round((220 + wave * 90) * scoreMul * (feverT > 0 ? 2 : 1)); score += bonus;
      A.sfx('win'); A.music.mood(null); A.music.intensity(1); fx.text(W / 2, H * 0.30, '+' + A.fmt(bonus), '#ffe066', 36);
      S.banner('사슬 끊기 성공!', ''); ev('clear', cx, cy); combo = 0; comboT = 0; feverT = 0; shots = []; clearT = 1.5; hud();
    }
  }

  /* ---------- 강화 카드 ---------- */
  var POOL = [
    { name: '고요한 물결', desc: '사슬이 12% 느려집니다', icon: 'slow', apply: function () { slowMul *= 0.88; } },
    { name: '여분의 목숨', desc: '목숨 +1', icon: 'hp', apply: function () { lives++; } },
    { name: '폭탄 구슬', desc: '폭탄 2발을 받습니다', icon: 'bomb', apply: function () { bombs += 2; } },
    { name: '무지개 구슬', desc: '어떤 색에도 붙는 구슬 2개', icon: 'wild', apply: function () { wilds += 2; } },
    { name: '숨은 선물', desc: '특별한 구슬이 더 자주 나옵니다', icon: 'gem', apply: function () { spRate += 0.06; } },
    { name: '황금 손길', desc: '점수 20% 추가', icon: 'coin', apply: function () { scoreMul *= 1.2; } },
    { name: '연쇄의 맥', desc: '최대 배율 +2', icon: 'chain', apply: function () { maxMult += 2; } },
    { name: '정밀 조준', desc: '조준 보조가 넓어집니다', icon: 'aim', apply: function () { assist = Math.min(0.16, assist * 1.6); } },
    { name: '여유로운 출발', desc: '사슬이 5칸 뒤에서 시작합니다', icon: 'clock', apply: function () { headStart = Math.max(-15, headStart - 5); } }
  ];
  function makeChoices() { var pool = POOL.slice(), out = []; for (var i = 0; i < 3; i++) out.push(pool.splice(A.irand(0, pool.length - 1), 1)[0]); return out; }
  function pick(i) { if (!choosing || !choices[i]) return; choices[i].apply(); A.sfx('power', 1.1); choosing = false; startWave(wave + 1); }
  function cardRects() {
    var cw = Math.min(W - 56, 440), chh = 112, gap = 12, total = 3 * chh + 2 * gap, y = Math.max(150, (H - total) / 2 + 20), out = [];
    for (var i = 0; i < choices.length; i++) out.push({ x: (W - cw) / 2, y: y + i * (chh + gap), w: cw, h: chh });
    return out;
  }
  function drawCards(c) {
    c.save(); c.fillStyle = 'rgba(14,34,24,.66)'; c.fillRect(0, 0, W, H);
    var rects = cardRects(); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#fff4d6'; c.font = '400 32px "Black Han Sans",system-ui'; c.fillText('강화를 하나 고르세요', W / 2, rects[0].y - 58);
    c.fillStyle = 'rgba(255,255,255,.8)'; c.font = '600 14px "Pretendard Variable",system-ui';
    c.fillText(document.body.classList.contains('touch') ? '카드를 누르면 다음 사슬이 시작됩니다' : '숫자 1 2 3 또는 ↑↓ 와 Enter', W / 2, rects[0].y - 26);
    for (var i = 0; i < choices.length; i++) {
      var u = choices[i], r = rects[i], g = c.createLinearGradient(0, r.y, 0, r.y + r.h), sel = i === pickI && !document.body.classList.contains('touch');
      c.fillStyle = 'rgba(0,0,0,.28)'; A.rr(c, r.x + 2, r.y + 6, r.w, r.h, 18); c.fill();
      g.addColorStop(0, '#fffaf0'); g.addColorStop(1, '#f0e0c2'); c.fillStyle = g; A.rr(c, r.x, r.y, r.w, r.h, 18); c.fill();
      c.strokeStyle = sel ? '#e08a1c' : 'rgba(140,100,50,.35)'; c.lineWidth = sel ? 4 : 1.5; A.rr(c, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 17); c.stroke();
      c.fillStyle = '#2d7a5a'; c.beginPath(); c.arc(r.x + 58, r.y + r.h / 2, 33, 0, 7); c.fill(); drawIcon(c, u.icon, r.x + 58, r.y + r.h / 2, 18, '#fff8e4');
      c.textAlign = 'left'; c.fillStyle = '#3a2812'; c.font = '700 21px "Pretendard Variable",system-ui'; c.fillText(u.name, r.x + 108, r.y + r.h / 2 - 15);
      c.fillStyle = '#6a5436'; c.font = '600 15px "Pretendard Variable",system-ui'; c.fillText(u.desc, r.x + 108, r.y + r.h / 2 + 15);
    }
    c.restore();
  }
  function drawIcon(c, id, x, y, r, col) {
    c.save(); c.translate(x, y); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = r * 0.16; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
    if (id === 'slow' || id === 'clock') { c.arc(0, 0, r * 0.8, 0, 7); c.moveTo(0, -r * 0.45); c.lineTo(0, 0); c.lineTo(r * 0.38, r * 0.2); c.stroke(); }
    else if (id === 'hp') { c.moveTo(0, r * 0.85); c.bezierCurveTo(-r * 1.5, -r * 0.2, -r * 0.7, -r * 1.1, 0, -r * 0.35); c.bezierCurveTo(r * 0.7, -r * 1.1, r * 1.5, -r * 0.2, 0, r * 0.85); c.fill(); }
    else if (id === 'bomb') { c.arc(-r * 0.08, r * 0.16, r * 0.62, 0, 7); c.fill(); c.beginPath(); c.moveTo(r * 0.3, -r * 0.42); c.quadraticCurveTo(r * 0.55, -r * 0.85, r * 0.85, -r * 0.7); c.stroke(); }
    else if (id === 'back') { c.arc(0, 0, r * 0.68, -0.5, 4.1); c.stroke(); c.beginPath(); c.moveTo(r * 0.98, -r * 0.62); c.lineTo(r * 0.55, -r * 0.3); c.lineTo(r * 0.45, -r * 0.86); c.closePath(); c.fill(); }
    else if (id === 'gem') { c.moveTo(-r * 0.75, -r * 0.2); c.lineTo(-r * 0.4, -r * 0.68); c.lineTo(r * 0.4, -r * 0.68); c.lineTo(r * 0.75, -r * 0.2); c.lineTo(0, r * 0.8); c.closePath(); c.fill(); }
    else if (id === 'wild') { for (var i = 0; i < 6; i++) { c.fillStyle = COL[i].hex; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r * 0.85, i * Math.PI / 3, (i + 1) * Math.PI / 3); c.fill(); } }
    else if (id === 'swap') { c.arc(0, 0, r * 0.66, 0.5, 2.7); c.stroke(); c.beginPath(); c.arc(0, 0, r * 0.66, 3.64, 5.84); c.stroke(); c.beginPath(); c.arc(-r * 0.62, r * 0.12, r * 0.2, 0, 7); c.arc(r * 0.62, -r * 0.12, r * 0.2, 0, 7); c.fill(); }
    else if (id === 'coin') { c.arc(0, 0, r * 0.8, 0, 7); c.stroke(); c.beginPath(); for (i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.2 : r * 0.48; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.fill(); }
    else if (id === 'chain') { c.arc(-r * 0.42, 0, r * 0.42, 0, 7); c.stroke(); c.beginPath(); c.arc(r * 0.42, 0, r * 0.42, 0, 7); c.stroke(); }
    else if (id === 'aim') { c.arc(0, 0, r * 0.62, 0, 7); c.moveTo(-r, 0); c.lineTo(-r * 0.35, 0); c.moveTo(r * 0.35, 0); c.lineTo(r, 0); c.moveTo(0, -r); c.lineTo(0, -r * 0.35); c.moveTo(0, r * 0.35); c.lineTo(0, r); c.stroke(); }
    c.restore();
  }

  /* ---------- 점수판·버튼·안내 (3D 위에도 그림) ---------- */
  function hud() {
    var k = Math.floor(score) + '|' + wave + '|' + lives + '|' + combo + '|' + (feverT > 0 ? 1 : 0);
    if (k === lastHud) return; lastHud = k;
    document.getElementById('hA').textContent = A.fmt(score);
    document.getElementById('hB').textContent = wave;
    document.getElementById('hC').textContent = Math.max(0, lives);
    var m = document.getElementById('hMult'); if (m) m.textContent = feverT > 0 ? '피버 ×2' : combo >= 2 ? '×' + mult() : '';
  }
  function itemPos() {
    var y = H - 50, r = 31;
    return { bomb: { x: W / 2 - 96, y: y, r: r }, wild: { x: W / 2 + 96, y: y, r: r }, swap: { x: W / 2, y: y, r: r + 4 } };
  }
  function drawItems(c) {
    var P = itemPos(); drawItemBtn(c, P.bomb, bombs, 'bomb'); drawItemBtn(c, P.wild, wilds, 'wild'); drawItemBtn(c, P.swap, -1, 'swap');
  }
  function drawItemBtn(c, p, n, kind) {
    c.save(); c.globalAlpha = n ? 1 : 0.5;
    c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.arc(p.x, p.y + 4, p.r, 0, 7); c.fill();
    var g = c.createLinearGradient(0, p.y - p.r, 0, p.y + p.r); g.addColorStop(0, '#fff6df'); g.addColorStop(1, '#e2c795'); c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill();
    c.strokeStyle = 'rgba(110,70,20,.45)'; c.lineWidth = 2; c.stroke(); drawIcon(c, kind, p.x, p.y, p.r * 0.58, '#4a3010');
    if (n > 0) { c.fillStyle = '#c8431f'; c.beginPath(); c.arc(p.x + p.r * 0.74, p.y - p.r * 0.74, 11, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = '700 13px "Chakra Petch",system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('' + n, p.x + p.r * 0.74, p.y - p.r * 0.74 + 0.5); }
    c.restore();
  }
  function scr(x, y, up) { return on3() ? G3.mod.at(x, y, up) : { x: x, y: y }; } // 판 위 좌표 → 화면
  function drawOver(c, t) {
    var i, p, q, act = S.state === 'playing' || S.state === 'paused';
    // 특별한 구슬 표시
    if (act) for (i = 0; i < balls.length; i++) {
      var b = balls[i]; if (b.v < -0.4 && !b.boss) continue; if (!b.sp && !b.boss) continue;
      p = ballPos(b, _p); q = scr(p.x, p.y, R);
      if (b.sp) { var z = R * 0.78 * (1 + Math.sin(t * 5 + i) * 0.06); c.fillStyle = 'rgba(28,18,8,.62)'; c.beginPath(); c.arc(q.x, q.y, z, 0, 7); c.fill(); drawIcon(c, b.sp === 'slow' ? 'clock' : b.sp, q.x, q.y, z * 0.74, '#fff'); }
      else if (b.d > 0) { q = scr(p.x, p.y, R * 3); var bw = R * 4; c.fillStyle = 'rgba(20,12,6,.7)'; A.rr(c, q.x - bw / 2 - 2, q.y - 12, bw + 4, 10, 5); c.fill(); c.fillStyle = '#ff7a3c'; A.rr(c, q.x - bw / 2, q.y - 10, Math.max(4, bw * b.hp / bossMax), 6, 3); c.fill(); }
    }
    if (act) {
      drawItems(c);
      // 피버 막대: 버튼 위쪽
      var gw = 230, gx = W / 2 - gw / 2, gy = H - 108, gp = feverT > 0 ? feverT / 8 : gauge / 100;
      c.fillStyle = 'rgba(20,30,16,.5)'; A.rr(c, gx, gy, gw, 9, 4.5); c.fill();
      if (gp > 0.02) { c.fillStyle = feverT > 0 ? '#ffe066' : '#ffb84a'; A.rr(c, gx + 1.5, gy + 1.5, Math.max(6, (gw - 3) * gp), 6, 3); c.fill(); }
      c.textAlign = 'right'; c.textBaseline = 'middle'; c.font = '700 13px "Pretendard Variable",system-ui'; c.fillStyle = '#fff'; c.strokeStyle = 'rgba(20,30,16,.6)'; c.lineWidth = 3; c.lineJoin = 'round'; c.strokeText('피버', gx - 8, gy + 5); c.fillText('피버', gx - 8, gy + 5);
    }
    if (hintT > 0 && act && !choosing) {
      var tx = document.body.classList.contains('touch') ? '끌어서 조준하고 손을 떼면 발사' : '마우스로 조준, 클릭 또는 Space로 발사';
      c.save(); c.globalAlpha = Math.min(1, hintT); c.font = '700 16px "Pretendard Variable",system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle';
      var tw = c.measureText(tx).width, hy = H - 146; c.fillStyle = 'rgba(24,36,20,.74)'; A.rr(c, W / 2 - tw / 2 - 16, hy - 18, tw + 32, 36, 18); c.fill(); c.fillStyle = '#fff'; c.fillText(tx, W / 2, hy); c.restore();
    }
    if (choosing) drawCards(c);
  }
  var aimR = { x0: 0, y0: 0, x1: 0, y1: 0, hit: false };
  function calcAim() {
    var ux = Math.cos(aim), uy = Math.sin(aim), r = aimR, s, i; r.x0 = cannon.x + ux * R * 3.2; r.y0 = cannon.y + uy * R * 3.2; r.hit = false; r.c = -1;
    for (s = R * 3.2; s < 900; s += 6) {
      var x = cannon.x + ux * s, y = cannon.y + uy * s; if (x < -20 || x > W + 20 || y < -20 || y > H + 20) break; r.x1 = x; r.y1 = y;
      for (i = 0; i < balls.length && balls[i].d > 0; i++) { var p = posAt(balls[i].d, _p), dx = p.x - x, dy = p.y - y, rr = R * (balls[i].boss ? 2 : 1.35); if (dx * dx + dy * dy < rr * rr) { r.hit = true; r.c = balls[i].c; break; } }
      if (r.hit) break;
    }
    return r;
  }

  /* ---------- 2D 그림 (3D를 못 쓰는 기기) ---------- */
  var bgSpr = null;
  function background() {
    if (bgSpr) return bgSpr;
    return (bgSpr = A.sprite('mgarden' + W + 'x' + H, W, H, function (c) {
      var g = c.createLinearGradient(0, 0, 0, H), i; g.addColorStop(0, '#5c9a4c'); g.addColorStop(1, '#3f7d3a'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      for (i = 0; i < 500; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,190,.10)' : 'rgba(10,50,10,.14)'; c.fillRect((i * 97.3) % W, (i * 53.9) % H, 3, 9); }
      function line(w, col) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pathPts.forEach(function (p, k) { if (k) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); }); c.stroke(); }
      c.save(); c.translate(0, 7); line(SP * 1.62, 'rgba(0,0,0,.25)'); c.restore();
      c.fillStyle = '#e4d9c0'; c.beginPath(); c.arc(cx, cy, portal.r * 2.1, 0, 7); c.fill();
      line(SP * 1.55, '#d9cdb4'); line(SP * 1.42, '#efe6d2'); line(SP * 1.14, '#6b7480'); line(SP * 0.86, '#59626e');
      g = c.createRadialGradient(cx, cy, 4, cx, cy, portal.r); g.addColorStop(0, '#0d5c78'); g.addColorStop(0.7, '#2fb0c4'); g.addColorStop(1, '#8fe3e0'); c.fillStyle = '#d9cdb4'; c.beginPath(); c.arc(cx, cy, portal.r + 7, 0, 7); c.fill(); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, portal.r, 0, 7); c.fill();
    }));
  }
  function ballSpr(k) {
    var col = k === WILD ? { hex: '#ffffff', dk: '#7a6aa0' } : COL[k];
    return A.sprite('mglass' + k, 48, 48, function (x, w) {
      var g = x.createRadialGradient(w * 0.4, w * 0.34, 2, w / 2, w / 2, w * 0.47); g.addColorStop(0, '#ffffff'); g.addColorStop(0.22, col.hex); g.addColorStop(0.75, col.hex); g.addColorStop(1, col.dk);
      x.fillStyle = g; x.beginPath(); x.arc(w / 2, w / 2, w * 0.46, 0, 7); x.fill();
      if (k === WILD) for (var i = 0; i < 6; i++) { x.strokeStyle = COL[i].hex; x.lineWidth = 3; x.beginPath(); x.arc(w / 2, w / 2, w * 0.3, i * 1.047, i * 1.047 + 0.9); x.stroke(); }
      else { x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 3; x.beginPath(); x.arc(w * 0.5, w * 0.62, w * 0.24, 0.3, 2.2); x.stroke(); }
      x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.ellipse(w * 0.36, w * 0.28, 6, 4, -0.6, 0, 7); x.fill();
    });
  }
  function dBall(c, k, x, y, r) { A.draw(c, ballSpr(k), x, y, r / 22, 0); }
  function render2D(c, t) {
    var o = fx.offset(), i, b, p; c.save(); c.translate(o[0], o[1]); c.drawImage(background(), 0, 0, W, H);
    c.save(); c.translate(cx, cy); c.rotate(-t * (1 + danger * 3)); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 2.5; for (i = 0; i < 3; i++) { c.beginPath(); c.arc(0, 0, portal.r * (0.86 - i * 0.12), i * 2, i * 2 + 1.6); c.stroke(); } c.restore();
    if (S.state === 'ready') for (i = 25; i >= 0; i--) { p = posAt(36 - i * 1 + Math.sin(t * 0.4) * 2, _p); dBall(c, i % 5, p.x, p.y, R); }
    else {
      for (i = balls.length - 1; i >= 0; i--) {
        b = balls[i]; if (b.v < -2.5) continue; p = ballPos(b, _p);
        if (b.boss) { c.fillStyle = b.flash > 0 ? '#ffd9b0' : '#3a3f4a'; c.beginPath(); c.arc(p.x, p.y, R * 1.6, 0, 7); c.fill(); c.strokeStyle = '#c98a3c'; c.lineWidth = 5; c.stroke(); c.fillStyle = '#ffb347'; c.beginPath(); c.arc(p.x - R * 0.5, p.y - 2, R * 0.28, 0, 7); c.arc(p.x + R * 0.5, p.y - 2, R * 0.28, 0, 7); c.fill(); }
        else dBall(c, b.c, p.x, p.y, R * b.born);
      }
      for (i = 0; i < pops.length; i++) { b = pops[i]; p = posAt(b.d, _p); c.globalAlpha = b.life / b.max; dBall(c, b.c, p.x, p.y, R * (0.5 + b.life / b.max * 0.5)); } c.globalAlpha = 1;
      for (i = 0; i < shots.length; i++) { b = shots[i]; if (b.bomb) { c.fillStyle = '#2b2b33'; c.beginPath(); c.arc(b.x, b.y, R, 0, 7); c.fill(); c.fillStyle = '#ffb347'; c.beginPath(); c.arc(b.x, b.y, R * 0.4, 0, 7); c.fill(); } else dBall(c, b.c, b.x, b.y, R); }
    }
    if (S.state === 'playing' && !choosing && clearT <= 0) { var a = calcAim(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3; c.setLineDash([2, 11]); c.lineCap = 'round'; c.beginPath(); c.moveTo(a.x0, a.y0); c.lineTo(a.x1, a.y1); c.stroke(); c.setLineDash([]); if (a.hit) { c.beginPath(); c.arc(a.x1, a.y1, 6, 0, 7); c.stroke(); } }
    c.save(); c.translate(cx, cy); c.rotate(aim); c.fillStyle = '#8a5a1c'; A.rr(c, -R * 1.5, -R * 1.15, R * 3.6 - recoil * 5, R * 2.3, R); c.fill(); c.fillStyle = '#d9a441'; c.beginPath(); c.arc(0, 0, R * 1.35, 0, 7); c.fill(); c.restore();
    p = muzzle(1.7 - recoil * 0.3); dBall(c, curC, p.x, p.y, R * (1 - swapT * 2)); p = muzzle(-1.5); dBall(c, nextC, p.x, p.y, R * 0.62);
    fx.draw(c); c.restore(); fx.drawFlash(c, W, H);
  }
  function render(c) {
    if (!pathPts.length) return;
    if (!(G3 && G3.draw(c, fx))) render2D(c, S.time);
    drawOver(c, S.time);
  }

  /* ---------- 시작/끝 ---------- */
  function reset() {
    score = 0; lives = 3; combo = 0; comboT = 0; maxCombo = 0; popped = 0; gauge = 0; feverT = 0;
    slowMul = 1; scoreMul = 1; maxMult = 8; assist = 0.052; headStart = 0; spRate = 0.09; bombs = 1; wilds = 1;
    fx.clear(); EV.length = 0; ev('reset', 0, 0); aim = Math.PI / 2; pointerId = null; startWave(1);
  }
  function gameOverNow() { A.music.mood(null); S.gameOver(score, [['사슬', wave], ['최대 콤보', '×' + Math.max(1, maxCombo)], ['깬 구슬', popped]], { kick: '사슬이 샘에 닿았어요' }); }

  /* ---------- 입력 ---------- */
  function onBoard(p) { return on3() ? G3.mod.pick(p.x, p.y) : p; } // 화면 → 판 위 좌표
  function aimTo(p) { p = onBoard(p); var dx = p.x - cannon.x, dy = p.y - cannon.y; if (Math.hypot(dx, dy) < R * 1.6) return false; aim = Math.atan2(dy, dx); return true; }
  function hitItem(p) {
    var P = itemPos(), k;
    for (k in P) if (Math.hypot(p.x - P[k].x, p.y - P[k].y) < P[k].r + 9) { if (k === 'bomb') fireBomb(); else if (k === 'wild') useWild(); else useSwap(); return true; }
    return false;
  }
  stage.addEventListener('pointerdown', function (e) {
    if (S.state !== 'playing') return;
    var p = S.toLocal(e); consumed = false;
    if (choosing) { cardRects().forEach(function (r, i) { if (!consumed && p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h) { consumed = true; pick(i); } }); consumed = true; return; }
    if (hitItem(p)) { consumed = true; return; }
    if (!aimTo(p)) { consumed = true; useSwap(); return; } // 발사대를 누르면 구슬 바꾸기
    pointerId = e.pointerId; try { stage.setPointerCapture(e.pointerId); } catch (er) { }
  });
  stage.addEventListener('pointermove', function (e) { if (S.state !== 'playing' || choosing || consumed) return; if (pointerId === null || pointerId === e.pointerId) aimTo(S.toLocal(e)); });
  stage.addEventListener('pointerup', function (e) {
    if (S.state !== 'playing') return;
    if (consumed) { consumed = false; pointerId = null; return; }
    if (pointerId !== e.pointerId || choosing) return;
    aimTo(S.toLocal(e)); fire(); pointerId = null;
  });
  stage.addEventListener('pointercancel', function () { pointerId = null; consumed = false; });

  var S = new A.Shell({
    id: 'marble', W: W, H: H, land: [720, 720],
    onResize: function (s) { land = s.land; W = s.W; H = s.H; buildPath(W, H); bgSpr = null; fx.clear(); shots.length = 0; ev('size', 0, 0); },
    reset: reset,
    idle: function (dt) { fx.update(dt); },
    update: function (dt) {
      fx.update(dt); var i;
      for (i = pops.length - 1; i >= 0; i--) { pops[i].life -= dt; if (pops[i].sink) pops[i].d += dt * 5; if (pops[i].life <= 0) pops.splice(i, 1); }
      recoil *= Math.exp(-dt * 12); if (swapT > 0) swapT = Math.max(0, swapT - dt);
      if (dying > 0) { // 남은 구슬이 샘으로 빨려 들어갑니다
        dying -= dt; sinkT += dt; for (i = 0; i < balls.length; i++) { balls[i].d += dt * (14 + sinkT * 46); balls[i].v = balls[i].d; }
        while (balls.length && balls[0].d > totalSlots + 2) { ev('drip', cx, cy, { c: balls[0].c }); balls.shift(); if (Math.random() < 0.4) A.sfx('splash', 1 + Math.random() * 0.4); }
        if (dying <= 0) gameOverNow(); return;
      }
      if (choosing) return;
      if (cool > 0) cool -= dt; if (hintT > 0) hintT -= dt; if (slowT > 0) slowT -= dt;
      if (comboT > 0 && (comboT -= dt) <= 0) combo = 0;
      if (feverT > 0 && (feverT -= dt) <= 0) A.music.intensity(1);
      var kd = keyR - keyL; if (kd) { keyV = Math.min(3.4, Math.max(0.7, keyV) + dt * 5); aim += kd * keyV * dt; } else keyV = 0;
      if (aim > Math.PI) aim -= Math.PI * 2; if (aim < -Math.PI) aim += Math.PI * 2;
      chainStep(dt); if (dying > 0) return;
      if (introT <= 0) checkRuns(1);
      updateShots(dt);
      if (bossRef && introT <= 0) { bossT -= dt; if (bossT <= 0) { bossT = 7; var bp = posAt(bossRef.d); for (i = 0; i < balls.length; i++) balls[i].d += 1.4; ev('roar', bp.x, bp.y); A.sfx('warn', 0.6); fx.shake(9, 0.3); fx.text(bp.x, bp.y - R * 3, '돌진!', '#ff9a5c', 26); } }
      checkClear(dt);
      var left = balls.length ? totalSlots - balls[0].d : 99, dg = left < 11 ? 1 : 0; danger += (dg - danger) * Math.min(1, dt * 3);
      if (dg) { tickT += dt; if (tickT > 0.3 + left * 0.035) { tickT = 0; A.sfx('tick', 1.3); } if (!bossRef) A.music.mood('danger'); } else { tickT = 0; if (!bossRef) A.music.mood(null); }
      hud();
    },
    render: render,
    keydown: function (e) {
      var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (choosing) { if (/^[123]$/.test(k)) pick(+k - 1); else if (k === 'ArrowUp' || k === 'w') pickI = (pickI + 2) % 3; else if (k === 'ArrowDown' || k === 's') pickI = (pickI + 1) % 3; else if ((k === 'Enter' || k === ' ') && !e.repeat) pick(pickI); return; }
      if (k === 'ArrowLeft' || k === 'a') keyL = 1; else if (k === 'ArrowRight' || k === 'd') keyR = 1;
      else if (k === ' ' || k === 'Enter') fire(); else if (k === 'b') fireBomb(); else if (k === 'v') useWild(); else if ((k === 'c' || k === 'ArrowDown' || k === 's') && !e.repeat) useSwap();
    },
    keyup: function (e) { var k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (k === 'ArrowLeft' || k === 'a') keyL = 0; else if (k === 'ArrowRight' || k === 'd') keyR = 0; }
  });

  /* 가로 화면에서는 점수판을 오른쪽 패널로 */
  (function () {
    var hudEl = document.querySelector('.g-hud'); if (!hudEl || !S.panelSlot) return;
    hudEl.setAttribute('data-land-hide', '');
    var lbs = hudEl.querySelectorAll('.h-lb'), ids = ['hA', 'hB', 'hC'], html = '<div class="g-card gp-stats">';
    for (var i = 0; i < 3; i++) html += '<div><span>' + lbs[i].textContent + '</span><b id="p' + ids[i] + '"></b></div>';
    S.panelSlot.innerHTML = html + '</div>';
    ids.forEach(function (id) { var s = document.getElementById(id), d = document.getElementById('p' + id); if (!s || !d) return; function cp() { d.textContent = s.textContent; } cp(); new MutationObserver(cp).observe(s, { childList: true, characterData: true, subtree: true }); });
  })();

  /* 3D 장면 켜기 */
  function js(u, f) { var s = document.createElement('script'); s.src = u; s.onload = f; document.head.appendChild(s); }
  js('../assets/arcade/g3d.js?v=1', function () { js('../assets/arcade/3d/kit.js?v=1', function () {
    var st = { };
    G3 = A.G3D.boot('marble', function () {
      st.balls = balls; st.shots = shots; st.pops = pops; st.R = R; st.SP = SP; st.path = pathPts; st.total = totalSlots; st.cx = cx; st.cy = cy; st.pr = portal.r; st.posAt = posAt; st.ballPos = ballPos;
      st.aim = aim; st.cur = curC; st.next = nextC; st.recoil = recoil; st.swap = swapT / 0.16; st.ev = EV; st.state = S.state; st.danger = danger; st.fever = feverT > 0; st.slow = slowT > 0; st.back = backT > 0; st.aimR = S.state === 'playing' && !choosing && clearT <= 0 && dying <= 0 ? calcAim() : null; st.boss = bossRef; st.bossMax = bossMax; st.COL = COL;
      return st;
    }, { ver: 1, pr: 1.75, soft: true });
  }); });
})();
