(function () {
  'use strict';
  /* 포격전: 각도와 힘을 정해 언덕 너머 적을 맞히는 턴제 포격.
     - 전투마다 전장(초원·사막·단풍·눈밭·해변·달밤)과 적(정찰·중전차·쌍발·비행선·대장)이 바뀜
     - 포탄: 보통, 세갈래(꼭대기에서 셋으로), 왕폭탄(넓게 2칸). 특수탄은 전투에서 이기거나 낙하산 상자를 맞히면 얻음
     - 화약통은 크게 터지고, 지난번 쏜 길이 점선으로 남음. 이어서 맞히면 점수 배율
     - 땅: base(처음 모양) + craters(파인 곳) → ground(실제 높이)
     - 3D 그림은 assets/arcade/3d/artillery.js. 3D를 못 쓰면 아래 2D 그림 */
  var A = Arcade, W = 540, H = 960, G = 400, STEP = 6;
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
  var TH = [{ n: '초원', s: ['#3f8fd8', '#cfe8f4'], g: '#6aa83c', d: '#8a5c38' }, { n: '사막', s: ['#4a9ad8', '#f6dcae'], g: '#e0b060', d: '#b87a42' }, { n: '단풍 언덕', s: ['#5a5fa8', '#ffc08a'], g: '#c8742e', d: '#7a4a30' }, { n: '눈밭', s: ['#6aa6dc', '#e8f4fc'], g: '#f4f9ff', d: '#7f8ea6' }, { n: '해변', s: ['#2f9ad8', '#d4f2f4'], g: '#f0dca0', d: '#c89a5c' }, { n: '달밤 성터', s: ['#141c44', '#4a5a92'], g: '#4f7a58', d: '#54465a' }];
  var FT = { scout: { n: '정찰 전차', hp: 2, d: '맞으면 자리를 옮겨요' }, heavy: { n: '중전차', hp: 3, d: '튼튼한 전차' }, twin: { n: '쌍발 전차', hp: 3, d: '두 발씩 쏴요' }, blimp: { n: '비행선', hp: 3, d: '하늘에 떠 있어요' }, boss: { n: '대장 전차', hp: 5, d: '크게 터지는 포탄을 쏴요' } }, FO = ['scout', 'heavy', 'twin', 'blimp', 'boss'];
  var AMMO = [{ n: '보통', c: '#e8edf4' }, { n: '세갈래', c: '#8fe07a' }, { n: '왕폭탄', c: '#ffb04a' }];
  var ground, base, craters, gv = 0, me, foe, shells, turn, wind, battle, score, hp, foeHp, aim, pulling = null, keys = {}, dyingT, aiErr, foeAim, pending = null, props, ammo, sel, streak, last, lastT, hitTurn, crateIn, winT, shots, burstQ, land = false, TY = 130, kills;
  function later(sec, fn) { pending = { t: sec, fn: fn }; }
  function geo(sh) {
    var nW = sh ? sh.W : 540, nH = sh ? sh.H : 960; land = !!(sh && sh.land); TY = land ? 34 : 118;
    if (base && (nW !== W || nH !== H)) { // 전투 중 화면을 돌리면 지형·포대·포탄을 새 크기에 맞춰 옮김
      var kx = nW / W, ky = nH / H, old = base; base = []; for (var x = 0; x <= nW; x += STEP) { var f = x / kx / STEP, i = Math.min(old.length - 2, Math.floor(f)), u = Math.min(1, f - i); base.push((old[i] * (1 - u) + old[i + 1] * u) * ky); }
      me.x *= kx; foe.x *= kx; if (foe.y0) foe.y0 *= ky; craters.forEach(function (c) { c.x *= kx; c.y *= ky; }); shells.forEach(function (s) { s.x *= kx; s.y *= ky; }); props.forEach(function (p) { p.x *= kx; if (p.y != null) p.y *= ky; }); last = null; W = nW; H = nH; dig();
    }
    W = nW; H = nH;
  }
  function dig() { ground = base.slice(); craters.forEach(carve); gv++; }
  function carve(c) { for (var i = Math.max(0, Math.floor((c.x - c.r) / STEP)); i <= Math.min(ground.length - 1, Math.ceil((c.x + c.r) / STEP)); i++) { var d = Math.abs(i * STEP - c.x); if (d < c.r) { var y = c.y + Math.sqrt(c.r * c.r - d * d) * 0.8; if (ground[i] < y) ground[i] = Math.min(H - 60, y); } } }
  function gy(x) { var f = A.clamp(x / STEP, 0, ground.length - 1.001), i = Math.floor(f); return ground[i] + (ground[i + 1] - ground[i]) * (f - i); }
  function makeGround() {
    base = []; var b = A.rand(0.68, 0.75) * H, amp = H * (land ? 0.34 : 0.26), kind = battle === 1 ? 0 : Math.floor(Math.random() * 5), c = A.rand(0.42, 0.58), h1 = A.rand(0.65, 1) * amp, h2 = A.rand(0.45, 0.9) * amp, ph = Math.random() * 6, tl = battle > 2 ? A.rand(-0.10, 0.10) * H : 0; if (battle === 1) h1 = amp * 0.62;
    for (var x = 0; x <= W; x += STEP) { var u = x / W, y = 0, g = function (m, s) { return Math.exp(-Math.pow((u - m) / s, 2)); };
      if (kind === 0) y = g(c, 0.16) * h1; else if (kind === 1) y = g(0.36, 0.10) * h1 + g(0.66, 0.10) * h2; else if (kind === 2) { var q = A.clamp((u - 0.28) / 0.05, 0, 1) * A.clamp((0.72 - u) / 0.05, 0, 1); y = q * h2; } else if (kind === 3) y = -g(c, 0.17) * h2 * 0.35 + g(0.22, 0.05) * h2 * 0.2 + g(0.78, 0.05) * h2 * 0.2; else y = g(c - 0.05, 0.07) * h1 * 1.05 + g(c + 0.1, 0.09) * h2 * 0.55;
      var edge = A.clamp((u - 0.16) / 0.1, 0, 1) * A.clamp((0.84 - u) / 0.1, 0, 1); base.push(A.clamp(b + tl * (u - 0.5) - y * (0.25 + 0.75 * edge) - Math.sin(u * 11 + ph) * 12 * edge, H * (land ? 0.30 : 0.40), H - 100)); }
  }
  function foeY() { return foe.k === 'blimp' ? foe.y : gy(foe.x); }
  function muzzle(who, a) { var t = who === 'me' ? me : foe, bl = who === 'foe' && foe.k === 'blimp', s = who === 'foe' && foe.k === 'boss' ? 1.45 : 1; return { x: t.x + Math.cos(a) * 30 * s, y: (bl ? foe.y + 26 : gy(t.x) - 24 * s) + Math.sin(a) * 30 * s }; }
  function newBattle() {
    battle++; craters = []; me = { x: 62 * W / 540 }; var k = FO[(battle - 1) % 5]; makeGround(); foe = { k: k, x: W - A.rand(k === 'boss' ? 82 : 58, 100) * W / 540, face: -1 }; foeHp = FT[k].hp + Math.floor((battle - 1) / 6); foe.max = foeHp; dig(); if (k === 'blimp') { foe.y0 = foe.y = Math.max(TY + 130, gy(foe.x) - H * 0.24); }
    turn = 'me'; shells = []; wind = battle === 1 ? A.rand(-0.5, 0.5) : A.rand(-1, 1) * (1 + battle * 0.3); wind = A.clamp(wind, -3, 3); aiErr = Math.max(0.08, 0.38 - battle * 0.035); foeAim = { a: -Math.PI + 0.9, p: 0.6 }; last = null; lastT = 0; shots = 0; props = []; crateIn = 2; streak = streak || 0;
    var n = battle < 2 ? 1 : 1 + (Math.random() < 0.5 ? 1 : 0); if (k !== 'blimp') for (var i = 0; i < n; i++) props.push({ k: 'barrel', x: foe.x + (i ? 62 : -66) * (W / 540 > 1.2 ? 1.1 : 1) }); if (battle > 2 && Math.random() < 0.5) props.push({ k: 'barrel', x: me.x + 74 });
    if (Math.random() < 0.75) props.push({ k: 'house', x: W * A.rand(0.42, 0.58) }); props = props.filter(function (p) { return p.x > 20 && p.x < W - 20; });
    if (battle > 1) { S.banner(battle + '번째 전투', FT[k].n + ': ' + FT[k].d); A.sfx('level'); } ev('battle', 0, 0, { k: k }); hud();
  }
  function reset() { battle = 0; score = 0; hp = 3; dyingT = 0; pulling = null; keys = {}; pending = null; aim = { a: -0.9, p: 0.6 }; ammo = [1e9, 1, 1]; sel = 0; streak = 0; kills = 0; hitTurn = false; burstQ = []; EV.length = 0; ev('reset', 0, 0); newBattle(); fx.clear(); }
  function fire(a, p, who, o) {
    o = o || {}; var v = 300 + p * 520, m = muzzle(who, a), k = o.k || 0; shells.push({ x: m.x, y: m.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, who: who, k: k, r: who === 'foe' ? (foe.k === 'boss' ? 60 : 46) : k === 2 ? 74 : k === 1 ? 38 : 46, path: [], t: 0 });
    A.sfx('boom', who === 'me' ? 0.7 : 0.55, pan(m.x)); ev('fire', m.x, m.y, { who: who, a: a, k: k }); fx.shake(5, 0.2); if (!on3()) fx.burst(m.x, m.y, '#ffd166', 10, 160, 0.3, 2.5);
  }
  function pan(x) { return A.clamp(x / W * 2 - 1, -1, 1); }
  function shootMe(a, p) { if (sel && ammo[sel] <= 0) sel = 0; aim = { a: a, p: p }; turn = 'wait'; hitTurn = false; shots++; if (sel) ammo[sel]--; fire(a, p, 'me', { k: sel }); if (sel && ammo[sel] <= 0) sel = 0; hud(); }
  function blast(s, x, y) {
    shells.splice(shells.indexOf(s), 1); if (s.who === 'me' && s.path.length > 3 && !s.sub) { last = s.path; lastT = 1; }
    if (x < -900) { A.sfx('whoosh', 0.7); return; }
    explode(x, y, s.r, s.who, s.k === 2 ? 2 : 1);
  }
  function explode(x, y, r, who, dmg) {
    var c = { x: x, y: y, r: r * 0.96 }; if (y > gy(x) - r) { craters.push(c); carve(c); gv++; } ev('blast', x, y, { r: r, who: who }); if (!on3()) { fx.burst(x, y, '#ff9e4d', 30, 340, 0.6, 4); fx.ring(x, y, '#ffb060', r * 2, 0.4); } fx.shake(6 + r * 0.09, 0.35); A.sfx('bigboom', 60 / r, pan(x));
    var fy = foeY() - (foe.k === 'blimp' ? 0 : 12), big = foe.k === 'boss' ? 14 : foe.k === 'blimp' ? 18 : 0, dF = Math.hypot(foe.x - x, fy - y) - big, dM = Math.hypot(me.x - x, gy(me.x) - 12 - y);
    if (dF < r && foeHp > 0 && who !== 'foe') {
      var direct = dF < 22, dm = dmg; foeHp = Math.max(0, foeHp - dm); if (!hitTurn && who === 'me') { hitTurn = true; streak++; } var mu = 1 + Math.min(4, Math.max(0, streak - 1)) * 0.5, pts = Math.round(100 * battle * (direct ? 2 : 1) * mu); score += pts;
      fx.text(foe.x, fy - 66 + (foe.tx = foe.hit > 0.2 ? (foe.tx || 0) + 30 : 0), (direct ? '직격! +' : '명중 +') + pts, '#ffe08a', direct ? 32 : 26); foe.hit = 0.5; if (mu > 1) fx.text(foe.x, fy - 100, streak + '연속 ×' + mu, '#ffb84a', 22); ev('hit', foe.x, fy, { direct: direct, dead: foeHp <= 0 }); A.vibrate(40); A.sfx('right'); if (direct || foeHp <= 0) S.slow(0.28, 0.35);
      if (foe.k === 'scout' && foeHp > 0) foe.go = A.clamp(foe.x + (Math.random() < 0.5 ? -1 : 1) * A.rand(36, 80) * W / 540, W * 0.68, W - 44);
    }
    if (dM < r) { hp -= 1; streak = 0; me.hit = 0.5; fx.flashIt('#ff3322', 0.4); fx.text(me.x + 40, gy(me.x) - 70, who === 'me' ? '앗, 내 포탄!' : '맞았다!', '#ff9a8a', 26); A.vibrate(150); A.sfx('hurt'); ev('hurt', me.x, gy(me.x)); }
    props.forEach(function (p) { if (p.dead) return; var py = p.k === 'crate' ? p.y : gy(p.x) - 14, d = Math.hypot(p.x - x, py - y); if (d > r + 16) return; p.dead = true;
      if (p.k === 'barrel') burstQ.push({ t: 0.16, x: p.x, y: py, who: who === 'foe' ? 'foe' : 'me2' }); else if (p.k === 'house') { ev('house', p.x, py); score += 20; } else crate(p); });
    hud();
  }
  function crate(p) { if (hp < 3 && Math.random() < 0.6) { hp++; fx.text(p.x, p.y - 30, '체력 +1', '#a8ffb0', 26); } else { var k = Math.random() < 0.5 ? 1 : 2; ammo[k]++; fx.text(p.x, p.y - 30, AMMO[k].n + '탄 +1', AMMO[k].c, 26); } score += 50; A.sfx('gold'); ev('crate', p.x, p.y); hud(); }
  // 포탄이 모두 터진 뒤: 결과 정리하고 차례 넘기기
  function settle(who) {
    later(who === 'me' ? 0.75 : 0.6, function () {
      if (hp <= 0) { dyingT = 1.5; ev('lose', me.x, gy(me.x)); A.sfx('bigboom'); S.slow(0.3, 0.4); return; }
      if (foeHp <= 0) { kills++; var one = shots === 1, bonus = 300 * battle + hp * 100 + (one ? 500 : 0); score += bonus; fx.text(W / 2, H * 0.36, '승리 +' + bonus, '#ffe08a', 36); if (one) fx.text(W / 2, H * 0.36 + 42, '한 방에 끝!', '#ffffff', 26); if (hp < 3) { hp++; fx.text(me.x + 40, gy(me.x) - 70, '체력 +1', '#a8ffb0', 24); } var k = battle % 2 ? 1 : 2; ammo[k]++; A.sfx('win'); ev('win', me.x, gy(me.x)); hud(); later(2.0, newBattle); return; }
      if (who === 'me' && !hitTurn) streak = 0; turn = who === 'me' ? 'foe' : 'me'; wind = A.clamp(wind + A.rand(-0.6, 0.6), -3, 3); if (turn === 'me') { A.sfx('select'); if (--crateIn <= 0) { crateIn = 3 + Math.floor(Math.random() * 2); if (!props.some(function (p) { return p.k === 'crate' && !p.dead; })) { props.push({ k: 'crate', x: W * A.rand(0.36, 0.64), y: TY + 40, v: 0 }); A.sfx('level', 1.3); fx.text(W / 2, TY + 90, '보급 상자! 맞히면 내 것', '#cfeaff', 22); } } } hud();
      if (turn === 'foe') later(0.9, aiShot);
    });
  }
  function simulate(a, p) { // 적이 쓰는 계산: 떨어지는 x
    var v = 300 + p * 520, m = muzzle('foe', a), x = m.x, y = m.y, vx = Math.cos(a) * v, vy = Math.sin(a) * v; for (var i = 0; i < 700; i++) { vy += G * 0.016; vx += wind * 20 * 0.016; x += vx * 0.016; y += vy * 0.016; if (x < 0 || x > W || y >= gy(x)) return x; } return x;
  }
  function aiShot() {
    if (S.state !== 'playing' || turn !== 'foe' || dyingT > 0) return; var best = { a: -2.2, p: 0.5 }, bd = 1e9, bl = foe.k === 'blimp', a, p; for (a = bl ? -Math.PI - 0.7 : -Math.PI + 0.3; a < -Math.PI / 2 - 0.05; a += 0.07) for (p = bl ? 0 : 0.1; p <= 1; p += 0.05) { var d = Math.abs(simulate(a, p) - me.x); if (d < bd) { bd = d; best = { a: a, p: p }; } }
    var sh = function (k) { return { a: best.a + A.rand(-aiErr, aiErr) * 0.55 * k, p: A.clamp(best.p + A.rand(-aiErr, aiErr) * 0.45 * k, 0, 1) }; }, one = sh(1); foeAim = one; turn = 'wait'; fire(one.a, one.p, 'foe'); if (foe.k === 'twin') burstQ.push({ t: 0.35, fire: sh(1.6) });
  }
  function update(dt) {
    fx.update(dt); lastT = Math.max(0, lastT);
    if (dyingT > 0) { dyingT -= dt; if (dyingT <= 0) S.gameOver(score, [['전투', battle + '번째'], ['쓰러뜨린 적', String(kills)]]); return; }
    if (pending) { pending.t -= dt; if (pending.t <= 0) { var pf = pending.fn; pending = null; pf(); } }
    me.hit = Math.max(0, (me.hit || 0) - dt); foe.hit = Math.max(0, (foe.hit || 0) - dt); if (foe.go != null) { var dg = foe.go - foe.x; foe.x += A.clamp(dg, -90 * dt, 90 * dt); if (Math.abs(dg) < 1) foe.go = null; } if (foe.k === 'blimp' && foeHp > 0) foe.y = foe.y0 + Math.sin(S.time * 0.9) * 10;
    if (turn === 'me') { if (keys.up) aim.a = Math.max(-1.5, aim.a - dt * 1.1); if (keys.down) aim.a = Math.min(-0.05, aim.a + dt * 1.1); if (keys.left) aim.p = Math.max(0.05, aim.p - dt * 0.55); if (keys.right) aim.p = Math.min(1, aim.p + dt * 0.55); }
    props.forEach(function (p) { if (p.k === 'crate' && !p.dead) { var f = gy(p.x) - 14; p.x += p.y < f ? wind * 5 * dt : 0; p.y = Math.min(f, p.y + 46 * dt); } });
    for (var q = burstQ.length - 1; q >= 0; q--) { var b = burstQ[q]; b.t -= dt; if (b.t <= 0) { burstQ.splice(q, 1); if (b.fire) { if (foeHp > 0 && turn === 'wait') fire(b.fire.a, b.fire.p, 'foe'); } else { explode(b.x, b.y, 66, b.who, 1); } } }
    var had = shells.length, wh = had ? shells[0].who : null;
    for (var i = shells.length - 1; i >= 0; i--) { var s = shells[i]; s.t += dt;
      for (var n = 0; n < 3; n++) { var h = dt / 3, ovy = s.vy; s.vy += G * h; s.vx += wind * 20 * h; s.x += s.vx * h; s.y += s.vy * h;
        if (s.k === 1 && !s.sub && ovy < 0 && s.vy >= 0) { [-1, 1].forEach(function (d) { shells.push({ x: s.x, y: s.y, vx: s.vx * (1 + d * 0.16), vy: s.vy, who: s.who, k: 1, sub: true, r: s.r, path: [], t: 0 }); }); A.sfx('puck', 1.5); ev('split', s.x, s.y); s.k = 1.5; }
        if (s.x < -60 || s.x > W + 60 || s.y > H) { blast(s, -999, -999); break; }
        var fy = foeY() - (foe.k === 'blimp' ? 0 : 12), hr = foe.k === 'boss' ? 32 : foe.k === 'blimp' ? 34 : 22, px = props.filter(function (p) { return !p.dead && Math.hypot(p.x - s.x, (p.k === 'crate' ? p.y : gy(p.x) - (p.k === 'house' ? 22 : 14)) - s.y) < (p.k === 'house' ? 26 : p.k === 'crate' ? 26 : 17); })[0];
        if ((s.x > 0 && s.x < W && s.y >= gy(s.x)) || px || (foeHp > 0 && s.t > (s.who === 'foe' ? 0.3 : 0) && Math.hypot(s.x - foe.x, s.y - fy) < hr) || (s.t > (s.who === 'me' ? 0.3 : 0) && Math.hypot(s.x - me.x, s.y - (gy(me.x) - 12)) < 22)) { blast(s, s.x, s.y); break; } }
      if (shells.indexOf(s) >= 0) { if (s.path.length < 260) s.path.push(s.x, s.y); if (!on3()) fx.spark(s.x, s.y, '#ffd166', 0, 0, 0.3, 2); } }
    if (turn === 'wait' && !shells.length && !burstQ.length && !pending) settle(wh || (lastWho || 'me')); if (wh) lastWho = wh;
  }
  var lastWho = 'me';
  /* ---------- 2D 그림(3D를 못 쓸 때) ---------- */
  function tank2(c, x, col, a, s) { var y = gy(x), tl = Math.atan2(gy(x + 12) - gy(x - 12), 24) * 0.7; c.save(); c.translate(x, y); c.rotate(tl); c.scale(s, s); c.strokeStyle = '#2a2a34'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -24); c.lineTo(Math.cos(a - tl) * 32, -24 + Math.sin(a - tl) * 32); c.stroke(); c.fillStyle = '#3a3a44'; A.rr(c, -27, -12, 54, 14, 7); c.fill(); c.fillStyle = '#9aa0ac'; for (var i = 0; i < 5; i++) { c.beginPath(); c.arc(-20 + i * 10, -5, 4, 0, 7); c.fill(); } c.fillStyle = col; c.beginPath(); c.moveTo(-25, -11); c.lineTo(-20, -21); c.lineTo(20, -21); c.lineTo(25, -11); c.fill(); c.beginPath(); c.arc(0, -21, 12, Math.PI, 0); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-19, -20, 38, 2.5); c.restore(); }
  function render2D(c) {
    var o = fx.offset(), t = S.time, th = TH[((battle || 1) - 1) % 6], i; c.save(); c.translate(o[0], o[1]); var g = c.createLinearGradient(0, 0, 0, H * 0.8); g.addColorStop(0, th.s[0]); g.addColorStop(1, th.s[1]); c.fillStyle = g; c.fillRect(-20, -20, W + 40, H + 40);
    c.fillStyle = 'rgba(255,255,255,.55)'; for (i = 0; i < 4; i++) { var cx = ((i * 190 + t * (8 + (wind || 0) * 14)) % (W + 260) + W + 260) % (W + 260) - 130, cy = H * (0.2 + (i % 3) * 0.07); c.beginPath(); c.ellipse(cx, cy, 52, 15, 0, 0, 7); c.ellipse(cx + 20, cy - 12, 28, 16, 0, 0, 7); c.fill(); }
    c.fillStyle = th.g; c.globalAlpha = 0.4; c.beginPath(); c.moveTo(0, H); for (i = 0; i <= W; i += 20) c.lineTo(i, H * 0.6 + Math.sin(i * 0.014 + (battle || 1)) * H * 0.05); c.lineTo(W, H); c.fill(); c.globalAlpha = 1; if (!ground) { c.restore(); return; }
    c.beginPath(); c.moveTo(-10, H + 20); ground.forEach(function (y, n) { c.lineTo(n * STEP, y); }); c.lineTo(W + 10, H + 20); c.closePath(); c.fillStyle = th.d; c.fill(); c.strokeStyle = th.g; c.lineWidth = 12; c.lineJoin = 'round'; c.beginPath(); ground.forEach(function (y, n) { c[n ? 'lineTo' : 'moveTo'](n * STEP, y + 5); }); c.stroke();
    props.forEach(function (p) { if (p.dead) return; var y = p.k === 'crate' ? p.y + 14 : gy(p.x); if (p.k === 'barrel') { c.fillStyle = '#c8382c'; A.rr(c, p.x - 11, y - 28, 22, 28, 4); c.fill(); c.fillStyle = '#ffd86a'; c.fillRect(p.x - 11, y - 19, 22, 8); } else if (p.k === 'house') { c.fillStyle = '#f2e2c0'; c.fillRect(p.x - 18, y - 28, 36, 30); c.fillStyle = '#b8472e'; c.beginPath(); c.moveTo(p.x - 24, y - 28); c.lineTo(p.x, y - 50); c.lineTo(p.x + 24, y - 28); c.fill(); } else { if (p.y < gy(p.x) - 16) { c.fillStyle = '#fff'; c.beginPath(); c.arc(p.x, y - 58, 26, Math.PI, 0); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(p.x - 25, y - 58); c.lineTo(p.x, y - 26); c.lineTo(p.x + 25, y - 58); c.stroke(); } c.fillStyle = '#c89048'; A.rr(c, p.x - 14, y - 28, 28, 28, 4); c.fill(); c.fillStyle = '#fff'; c.fillRect(p.x - 3, y - 23, 6, 18); c.fillRect(p.x - 9, y - 17, 18, 6); } });
    if (dyingT <= 0 || hp > 0) tank2(c, me.x, me.hit > 0 && Math.sin(t * 50) > 0 ? '#fff' : '#3f8fe0', curAim().a, 1); var fc = foe.hit > 0 && Math.sin(t * 50) > 0 ? '#fff' : '#e0503c'; if (foeHp > 0) { if (foe.k === 'blimp') { c.fillStyle = fc; c.beginPath(); c.ellipse(foe.x, foe.y, 44, 22, 0, 0, 7); c.fill(); c.fillStyle = '#5a4030'; A.rr(c, foe.x - 14, foe.y + 18, 28, 14, 4); c.fill(); } else tank2(c, foe.x, fc, foeAim.a, foe.k === 'boss' ? 1.45 : 1); }
    shells.forEach(function (s) { c.fillStyle = '#2a2a30'; c.beginPath(); c.arc(s.x, s.y, s.k === 2 ? 9 : 5.5, 0, 7); c.fill(); }); c.restore();
  }
  /* ---------- 조준선·바람·포탄 고르기 (2D·3D 함께) ---------- */
  function curAim() { if (pulling) { var dx = pulling.sx - pulling.x, dy = pulling.sy - pulling.y; return { a: A.clamp(Math.atan2(dy, Math.max(1, dx)), -1.5, -0.05), p: Math.min(1, Math.hypot(dx, dy) / 260) }; } return aim || { a: -0.9, p: 0.6 }; }
  function btn(i) { var w = land ? 96 : 104, h = land ? 44 : 58, g = 10, x = W / 2 - (w * 3 + g * 2) / 2 + i * (w + g); return { x: x, y: H - h - (land ? 12 : 30), w: w, h: h }; }
  function mp(x, y) { return G3 && G3.on && G3.mod && G3.mod.at ? G3.mod.at(x, y) : { x: x, y: y }; }
  function font(n, w) { return (w || 700) + ' ' + n + 'px "Pretendard Variable",system-ui'; }
  function drawOver(c, t, d3) {
    var o = fx.offset(), i, p; c.save(); c.translate(o[0], o[1]); if (S.state === 'playing' && ground && dyingT <= 0) {
      // 바람
      var k = Math.abs(wind) / 3; c.fillStyle = 'rgba(14,20,32,.5)'; A.rr(c, W / 2 - 78, TY - 18, 156, 36, 18); c.fill(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.font = font(15); c.fillText('바람 ' + Math.abs(wind).toFixed(1), W / 2 - 36, TY + 1); var L = 10 + k * 34, d = wind >= 0 ? 1 : -1, ax = W / 2 + 34; c.strokeStyle = c.fillStyle = k > 0.6 ? '#ff9a7a' : k > 0.3 ? '#ffe08a' : '#a8e6ff'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(ax - d * L / 2, TY); c.lineTo(ax + d * (L / 2 - 4), TY); c.stroke(); c.beginPath(); c.moveTo(ax + d * (L / 2 + 6), TY); c.lineTo(ax + d * (L / 2 - 6), TY - 8); c.lineTo(ax + d * (L / 2 - 6), TY + 8); c.fill();
      // 적 이름과 체력
      if (foeHp > 0) { p = mp(foe.x, foeY() - (foe.k === 'blimp' ? 44 : foe.k === 'boss' ? 82 : 62)); var fw = foe.max * 13 + 8, fx0 = A.clamp(p.x, fw / 2 + 6, W - fw / 2 - 6); c.fillStyle = 'rgba(14,20,32,.55)'; A.rr(c, fx0 - fw / 2, p.y - 7, fw, 14, 7); c.fill(); for (i = 0; i < foe.max; i++) { c.fillStyle = i < foeHp ? '#ff6a50' : 'rgba(255,255,255,.22)'; A.rr(c, fx0 - fw / 2 + 5 + i * 13, p.y - 4, 11, 8, 3); c.fill(); } }
      if (turn === 'me' && !shells.length) { var am = curAim();
        if (last) { c.fillStyle = 'rgba(255,255,255,.34)'; for (i = 0; i < last.length; i += 10) { p = mp(last[i], last[i + 1]); c.beginPath(); c.arc(p.x, p.y, 2.2, 0, 7); c.fill(); } }
        var v = 300 + am.p * 520, m = muzzle('me', am.a), x = m.x, y = m.y, vx = Math.cos(am.a) * v, vy = Math.sin(am.a) * v; for (i = 0; i < 12; i++) { for (var q = 0; q < 4; q++) { vy += G * 0.012; x += vx * 0.012; y += vy * 0.012; } p = mp(x, y); c.fillStyle = 'rgba(20,24,34,.35)'; c.beginPath(); c.arc(p.x, p.y + 1.5, 5.4 - i * 0.25, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,' + (1 - i * 0.06) + ')'; c.beginPath(); c.arc(p.x, p.y, 4.4 - i * 0.22, 0, 7); c.fill(); }
        p = mp(me.x, gy(me.x) - 82); var px = Math.max(66, p.x); c.fillStyle = 'rgba(14,20,32,.62)'; A.rr(c, px - 56, p.y - 17, 112, 34, 12); c.fill(); c.fillStyle = '#fff'; c.font = font(15, 800); c.fillText(Math.round(-am.a * 57.3) + '°  ' + Math.round(am.p * 100) + '%', px, p.y - 3); c.fillStyle = 'rgba(255,255,255,.25)'; A.rr(c, px - 44, p.y + 8, 88, 4, 2); c.fill(); c.fillStyle = am.p > 0.8 ? '#ff8a5a' : '#ffd86a'; A.rr(c, px - 44, p.y + 8, Math.max(4, 88 * am.p), 4, 2); c.fill();
        if (pulling) { c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 3; c.setLineDash([7, 7]); c.beginPath(); c.moveTo(pulling.sx, pulling.sy); c.lineTo(pulling.x, pulling.y); c.stroke(); c.setLineDash([]); c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(pulling.x, pulling.y, 9, 0, 7); c.fill(); }
        if (battle === 1 && shots === 0 && !pulling) note(c, touch() ? '왼쪽 아래로 당겼다 놓으면 발사' : '드래그로 당겼다 놓거나 ↑↓←→ + Space', TY + 62, t);
        for (i = 0; i < 3; i++) { var b = btn(i), on = sel === i, no = ammo[i] <= 0; c.globalAlpha = no ? 0.45 : 1; c.fillStyle = on ? 'rgba(255,244,214,.95)' : 'rgba(14,20,32,.62)'; A.rr(c, b.x, b.y, b.w, b.h, 14); c.fill(); if (on) { c.strokeStyle = '#ffb04a'; c.lineWidth = 3; c.stroke(); } var ix = b.x + 24, iy = b.y + b.h / 2; c.fillStyle = on ? '#2c3444' : '#dfe6f0'; if (i === 1) [-7, 1, 9].forEach(function (e, n) { c.beginPath(); c.arc(ix + (n - 1) * 8, iy + (n === 1 ? -5 : 4), 5, 0, 7); c.fill(); }); else { c.beginPath(); c.arc(ix, iy, i ? 12 : 7, 0, 7); c.fill(); if (i) { c.fillStyle = '#ffb04a'; c.beginPath(); c.arc(ix + 8, iy - 11, 3.5, 0, 7); c.fill(); } } c.textAlign = 'left'; c.fillStyle = on ? '#2a2016' : '#fff'; c.font = font(15, 800); c.fillText(AMMO[i].n, b.x + 42, iy - (i ? 7 : 0)); if (i) { c.font = font(13); c.fillStyle = on ? '#8a5a20' : 'rgba(255,255,255,.75)'; c.fillText(ammo[i] + '발', b.x + 42, iy + 11); } c.textAlign = 'center'; c.globalAlpha = 1; } }
      if (turn === 'foe') note(c, FT[foe.k].n + '가 조준 중…'.replace('가', foe.k === 'blimp' ? '이' : '가'), TY + 62, t);
    }
    if (!d3) fx.draw(c); c.restore(); if (!d3) fx.drawFlash(c, W, H);
  }
  function note(c, s, y, t) { c.font = font(land ? 21 : 19, 800); var w = c.measureText(s).width + 44; c.fillStyle = 'rgba(14,20,32,.58)'; A.rr(c, W / 2 - w / 2, y - 20, w, 40, 20); c.fill(); c.fillStyle = 'rgba(255,255,255,' + (0.86 + Math.sin(t * 5) * 0.14) + ')'; c.fillText(s, W / 2, y + 1); }
  function touch() { return document.body.classList.contains('touch'); }
  function render(c) { var d3 = !!(G3 && G3.draw(c, fx)); if (!d3) render2D(c); drawOver(c, S.time, d3); }  // 3D일 때 fx는 G3.draw가 그림
  function state3() { var am = curAim(); return { ev: EV, state: S.state, W: W, H: H, STEP: STEP, base: base, craters: craters || [], ground: ground, gv: gv, me: me, foe: foe, meA: am.a, meP: am.p, foeA: foeAim ? foeAim.a : -2.2, shells: shells || [], props: props || [], wind: wind || 0, battle: battle || 1, theme: ((battle || 1) - 1) % 6, turn: turn, hp: hp, foeHp: foeHp, dying: dyingT || 0, pulling: !!pulling, gy: gy }; }
  function hud() { document.getElementById('hA').textContent = A.fmt(score); document.getElementById('hB').textContent = battle; document.getElementById('hC').textContent = Math.max(0, hp); document.getElementById('hMult').textContent = streak > 1 ? streak + '연속 명중' : ''; }
  var stage = document.getElementById('stage');
  stage.addEventListener('pointerdown', function (e) { if (S.state !== 'playing' || turn !== 'me' || shells.length || dyingT > 0) return; var p = S.toLocal(e); for (var i = 0; i < 3; i++) { var b = btn(i); if (p.x > b.x - 4 && p.x < b.x + b.w + 4 && p.y > b.y - 6 && p.y < b.y + b.h + 8) { pick(i); return; } } pulling = { sx: p.x, sy: p.y, x: p.x, y: p.y, id: e.pointerId }; A.sfx('tap'); try { stage.setPointerCapture(e.pointerId); } catch (er) {} });
  stage.addEventListener('pointermove', function (e) { if (pulling && pulling.id === e.pointerId) { var p = S.toLocal(e); pulling.x = p.x; pulling.y = p.y; } });
  stage.addEventListener('pointerup', function (e) { if (!pulling) return; var a = curAim(); pulling = null; if (a.p > 0.08 && S.state === 'playing' && turn === 'me') shootMe(a.a, a.p); });
  stage.addEventListener('pointercancel', function () { pulling = null; });
  function pick(i) { if (ammo[i] > 0) { sel = i; A.sfx('select'); } else A.sfx('tick', 0.6); }
  function key(e, v) { var k = e.key; if (k === 'ArrowUp' || k === 'w') keys.up = v; else if (k === 'ArrowDown' || k === 's') keys.down = v; else if (k === 'ArrowLeft' || k === 'a') keys.left = v; else if (k === 'ArrowRight' || k === 'd') keys.right = v; }
  var S = new A.Shell({ id: 'artillery', W: W, H: H, land: [900, 600], onResize: geo, reset: reset, update: update, idle: function (dt) { fx.update(dt); if (S.state === 'ready' && !ground) { reset(); } }, render: render,
    keydown: function (e) { key(e, true); if (turn !== 'me' || !shells || shells.length || dyingT > 0) return; if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) shootMe(aim.a, aim.p); else if (e.key >= '1' && e.key <= '3') pick(+e.key - 1); }, keyup: function (e) { key(e, false); } });
  function js(u, f) { var s = document.createElement('script'); s.src = u; s.onload = f; document.head.appendChild(s); }
  js('../assets/arcade/g3d.js?v=1', function () { js('../assets/arcade/3d/kit.js?v=1', function () { G3 = A.G3D.boot('artillery', state3, { ver: 1, pr: 1.75, soft: true }); }); });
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
