/* 숫자 순서 찾기 3D 장면: 숲속 유적의 돌판. 규칙은 docs/tools/games/schulte.js. 땅이 z = 0 입니다. */
Arcade.G3D.define('schulte', function (X) {
  'use strict';
  var A = Arcade, K = A.TableKit(X, { eye: [0.5, 0.95, 1.35], sky: 0xf6ffe9, ground: 0x7d8450, key: 0xfff0cc, keyI: 1.85, hemi: 1.2, dir: [-0.75, 0.65, 1.05], envTop: '#f4ffe6', envLow: '#6f7a48', shades: 60 }), T = X.THREE, P2 = Math.PI / 2;
  K.floor(K.mat({ s: K.surf.grass({ a: '#9db267', b: '#74924a', seed: 5 }), r: 0.95, env: 0.15, bump: 0.8 }), 0, 360);
  var sand = K.surf.stone({ a: '#e6d6b2', b: '#c6b188', seed: 21 }), grey = K.surf.stone({ a: '#a59c86', b: '#7d7562', seed: 8 });
  var frame = K.pool(K.rbox(100, 100, 14, 3, 2), K.mat({ s: grey, r: 0.9, env: 0.2, bump: 1.4 }), 2), slot = K.pool(K.rbox(100, 100, 4, 5, 1), K.mat({ color: 0x4c4534, r: 0.95, env: 0.1 }), 40, { cast: false }), block = K.pool(K.rbox(100, 100, 24, 12, 3), K.mat({ s: sand, r: 0.85, env: 0.25, bump: 1.6 }), 40);
  var OFF = { 4: 0, 5: 16, 6: 41 }, sunF = null, goldP = null;
  function makeGold(sun) { sunF = sun; goldP = K.pool(K.tile(100, 100, 24, 12, 3), K.atlasMat(9, 128, function (x, i, q) { var n = i < 16 ? 4 : i < 41 ? 5 : 6, j = i - OFF[n]; if (j >= n * n) return; x.save(); x.translate(-(j % n) * q, -Math.floor(j / n) * q); x.scale(n * q, n * q); sun(x); x.restore(); x.strokeStyle = 'rgba(255,240,190,.35)'; x.lineWidth = q * 0.05; x.strokeRect(q * 0.03, q * 0.03, q * 0.94, q * 0.94); }, { r: 0.32, m: 0.15, env: 0.8 }), 40, { atlas: 9 }); }
  var glow = K.cards(K.softTex, 40, { order: 22, add: true });
  /* 숲: 바위, 잎, 횃불 */
  var rock = K.pool(new T.IcosahedronGeometry(1, 2), K.mat({ s: grey, r: 0.95, env: 0.2 }), 30), leaf = K.pool((function () { var g = new T.PlaneGeometry(1, 1, 8, 2), p = g.attributes.position, i; for (i = 0; i < p.count; i++) { var u = p.getX(i) + 0.5, v = p.getY(i) * 2, w = Math.sin(Math.pow(u, 0.8) * Math.PI) * 0.21; p.setXYZ(i, u, v * w, Math.sin(u * 2.6) * 0.32 - Math.abs(v) * 0.05); } g.computeVertexNormals(); return g; })(), K.mat({ r: 0.65, env: 0.4, side: T.DoubleSide }), 150), torch = K.pool(K.merge([[K.lathe([[0, 0], [16, 0], [16, 8], [10, 12], [9, 40], [18, 50], [18, 58], [0, 58]], 26), '#8d836d', 0, 0, 0], [K.disc(14, 4, 1, 22), '#5a3218', 0, 0, 57]]), K.mat({ vertexColors: true, r: 0.85, env: 0.25 }), 4), flower = K.pool(new T.SphereGeometry(1, 12, 8), K.mat({ r: 0.7, env: 0.35 }), 60);
  /* 보물 상자 */
  var wood = K.mat({ vertexColors: true, r: 0.5, env: 0.45 }), chest = K.mesh(K.merge([[K.rbox(120, 66, 40, 5, 2), '#8a5228', 0, 0, 20], [K.rbox(12, 69, 42, 2, 1), '#e3b04a', -42, 0, 20.5], [K.rbox(12, 69, 42, 2, 1), '#e3b04a', 42, 0, 20.5]]), wood, 0, 0, 0, { cast: true }), lid = K.mesh((function () { var half = function (r, l, x, c) { return [new T.CylinderGeometry(r, r, l, 26, 1, false, 0, Math.PI).rotateZ(P2).rotateX(-P2 * 0), c, x, -33, 0]; }; return K.merge([half(33, 122, 0, '#9a5e30'), half(35, 12, -42, '#e3b04a'), half(35, 12, 42, '#e3b04a'), [K.rbox(18, 8, 18, 3, 1), '#f0c860', 0, -67, 0]]); })(), K.mat({ vertexColors: true, r: 0.5, env: 0.45, side: T.DoubleSide }), 0, 0, 0, { cast: true }), coin = K.pool(K.disc(9, 3, 0.8, 20), K.mat({ color: 0xf4c542, r: 0.25, m: 0.6, env: 1.1 }), 60);
  K.gobo('leaf', 0.13, 0x1c2a10, 0.6);
  var flip = {}, open = 0, win = 0, deco = [], flw = [], tor = [], ck = null, pile = [];
  K.layout(function (st) {
    var W = X.W, H = X.H, l = st.land, i, a; deco = []; flw = []; pile = [];
    ck = l ? [648, 58, 0.5] : [270, 868, 1.05]; tor = l ? [[26, 70, 0.62], [694, 640, 0.0]] : [[46, 196, 0.85], [494, 196, 0.85]];
    var at = l ? [[20, 700, 26], [706, 706, 24]] : [[30, 800, 34], [512, 806, 30], [70, 930, 26], [480, 934, 34], [270, 962, 26]];
    at.forEach(function (q, i) { deco.push(['r', q[0], q[1], q[2], i]); for (a = 0; a < 7; a++) deco.push(['l', q[0] + (l ? 0 : (i % 2 ? -1 : 1) * 14), q[1], 40 + K.rnd(i * 9 + a) * 34, a * 0.9 + i + K.rnd(a + i), (a * 2 + i) % 3]); });
    for (i = 0; i < 26; i++) { var x = K.rnd(i + 2) * W, y = l ? (i % 2 ? 712 : 8) + K.rnd(i + 40) * 6 : 775 + K.rnd(i + 40) * 170; if (!l && Math.abs(x - 270) < 100) continue; flw.push([x, y, K.rnd(i + 70)]); }
    for (i = 0; i < 26; i++) pile.push([(K.rnd(i) - 0.5) * 92, (K.rnd(i + 30) - 0.5) * 44, K.rnd(i + 60) * 0.6]);
  });
  function draw(st, dt) {
    if (!goldP) makeGold(st.sun);
    while (st.ev.length) event(st.ev.shift(), st);
    var t = K.time, n = st.n, s = st.sz / n, k = (s - 6) / 100, i, x, y, f, w = X.W; win = Math.max(0, win - dt);
    frame.add(w / 2, st.y0 + st.sz / 2, -1, { sx: (st.sz + 30) / 100, sy: (st.sz + 30) / 100 });
    for (i = 0; i < n * n; i++) { x = st.x0 + (i % n + 0.5) * s; y = st.y0 + (Math.floor(i / n) + 0.5) * s; f = flip[i] || 0; if (st.done[i]) { f = flip[i] = Math.min(1, f + dt * 4.2); } else flip[i] = 0; slot.add(x, y, 6, { sx: k * 1.03, sy: k * 1.03 });
      var z = 9 + Math.sin(f * 3.14) * 46, sh = st.flash[i] < 0 ? Math.sin(t * 60) * 4 : 0; if (win > 0) z += Math.max(0, Math.sin((1.7 - win) * 7 - (i % n + Math.floor(i / n)) * 0.5)) * 14;
      if (f < 0.5) block.add(x + sh, y, z, { sx: k, sy: k, sz: 1, rx: f * 3.14, c: st.flash[i] < 0 ? '#f09a82' : i * 7 % 3 ? '#ffffff' : '#f2ead8' }); else goldP.add(x, y, z, { sx: k, sy: k, sz: 1, rx: (f - 1) * 3.14, t: OFF[n] + i }); if (f > 0 && f < 1) glow.add(x, y, 30, s * 2, s * 2, '#ffe08a', Math.sin(f * 3.14) * 0.5); }
    deco.forEach(function (d) { if (d[0] === 'r') rock.add(d[1], d[2], d[3] * 0.2, { sx: d[3], sy: d[3] * 0.8, sz: d[3] * 0.7, rz: d[4] }); else leaf.add(d[1], d[2], 8, { sx: d[3], sy: d[3], sz: d[3], rz: d[4] + Math.sin(t * 1.3 + d[4]) * 0.04, c: ['#6f9a48', '#4f8040', '#8fb25a'][d[5]] }); });
    flw.forEach(function (q) { var c = q[2] < 0.35 ? '#f6e7b0' : q[2] < 0.7 ? '#f0a58a' : '#d9c6f0'; for (var j = 0; j < 4; j++) flower.add(q[0] + Math.cos(j * 1.57) * 3.6, q[1] + Math.sin(j * 1.57) * 3.6, 4, { s: 3.2, c: c }); });
    tor.forEach(function (q, i) { if (!q[2]) return; torch.add(q[0], q[1], 0, { s: q[2] }); f = 0.8 + Math.sin(t * 11 + i * 2) * 0.12 + Math.sin(t * 17 + i) * 0.08; glow.add(q[0], q[1], 64 * q[2], 170 * q[2] * f, 170 * q[2] * f, '#ffb050', 0.6); glow.add(q[0], q[1] - 6, 72 * q[2], 58 * q[2], 74 * q[2] * f, '#fff0b0', 0.9); if (Math.random() < dt * 9) K.burst(q[0], q[1] - 6, 74 * q[2], ['#ffd27a', '#ff9a4a'], 1, 'star', { spd: 20, up: 90, size: 14, life: 0.7 }); });
    // 상자: 다 찾으면 열림
    open += ((st.prog >= 1 ? 1 : 0) - open) * Math.min(1, dt * 6); var hop = win > 0 ? 0 : st.prog > 0 ? Math.max(0, Math.sin(t * 5)) * st.prog * 2 : 0; chest.position.set(ck[0], -ck[1], hop); chest.scale.setScalar(ck[2]); lid.position.set(ck[0], -(ck[1] - 33 * ck[2]), 40 * ck[2] + hop); lid.scale.setScalar(ck[2]); lid.rotation.x = -open * 1.35; glow.add(ck[0], ck[1], 50 * ck[2], (150 + open * 260) * ck[2], (120 + open * 260) * ck[2], '#ffd86a', st.prog * 0.25 + open * 0.45); if (open > 0.02) pile.forEach(function (q, i) { coin.add(ck[0] + q[0] * ck[2], ck[1] + q[1] * ck[2], (30 + (1 - Math.abs(q[0]) / 60) * 18 * open) * ck[2], { s: ck[2], rx: q[2], ry: q[2] - 0.3, rz: i }); }); K.dirty();
  }
  function event(e, st) {
    var s = st.sz / st.n, x = st.x0 + (e.i % st.n + 0.5) * s, y = st.y0 + (Math.floor(e.i / st.n) + 0.5) * s, i;
    if (e.k === 'new') { flip = {}; win = 0; open = 0; K.clearFx(); }
    else if (e.k === 'ok') { K.burst(x, y, 34, '#e6d6b2', 6, 'puff', { spd: 120, up: 40, size: 36, life: 0.45, o: 0.55 }); K.burst(x, y, 40, ['#ffe08a', '#fff6d0'], 6, 'star', { spd: 200, up: 180, size: 18, life: 0.5 }); }
    else if (e.k === 'no') { K.kick(200, 0, 0); K.burst(x, y, 34, '#c6b188', 6, 'chunk', { spd: 180, up: 160, size: 9, life: 0.5 }); }
    else if (e.k === 'win') { win = 1.7; K.kick(0, 160, -340); K.burst(ck[0], ck[1], 60, ['#f4c542', '#ffe08a', '#fff6d0'], 40, 'conf', { spd: 420, up: 620, size: 14, life: 2 }); for (i = 0; i < 3; i++) K.burst(st.x0 + st.sz * (0.2 + i * 0.3), st.y0 + st.sz * 0.4, 60, ['#f6d25c', '#2f8a8c', '#d8553d', '#fff6d0'], 18, 'conf', { spd: 400, up: 460, size: 13, life: 1.8 }); }
  }
  return K.scene(draw);
});
