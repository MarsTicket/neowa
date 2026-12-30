/* 타일 짝 잇기 3D 장면: 대나무 발 위의 옻칠 쟁반과 옥·상아 타일. 규칙은 docs/tools/games/pairs.js. 타일 윗면이 z = 8 쯤입니다. */
Arcade.G3D.define('pairs', function (X) {
  'use strict';
  var A = Arcade, K = A.TableKit(X, { eye: [0.5, 1.02, 1.3], sky: 0xfff8ec, ground: 0x9a7a58, key: 0xffeccb, keyI: 1.85, hemi: 1.3, dir: [-0.7, 0.7, 1.2], envTop: '#fff4e0', envLow: '#7a5a40', shades: 120 }), T = X.THREE, TOP = 8, FL = -16;
  /* 대나무 발 */
  K.floor(K.mat({ s: K.paint(512, function (u, v) { var n = 16, q = v * n, f = q - Math.floor(q), r = Math.sin(f * Math.PI), g = K.fbm(u, v, 3, 64, 2, 5 + Math.floor(q) * 7), th = Math.abs(((u * 4) % 1) - 0.5) < 0.035, k = 0.62 + r * 0.36 + (g - 0.5) * 0.22; if (th) return [118 * (0.7 + r * 0.3), 52 * (0.7 + r * 0.3), 38 * (0.7 + r * 0.3), r * 0.7 + 0.3]; return [226 * k, 200 * k, 146 * k, r * 0.85]; }), r: 0.7, env: 0.3, bump: 3, bumpLite: true }), -44, 300);
  /* 옻칠 쟁반: 판 크기에 맞춰 다시 만듦 */
  var tray = null, lac = K.mat({ vertexColors: true, r: 0.28, env: 0.85 });
  var atlas = K.atlasMat(4, 256, function (x, n, q) { x.fillStyle = '#fbf5e6'; x.fillRect(0, 0, q, q); if (V0) V0.icon(x, n, q / 2, q / 2, q * 0.36); }, { r: 0.42, env: 0.5 }), V0 = null, ivory, jade, W0 = 84, H0 = 100;
  var red = K.mat({ color: 0xc8302a, r: 0.45, env: 0.5 }), rope = K.pool(new T.CylinderGeometry(1, 1, 1, 10).rotateZ(Math.PI / 2), red, 60, { recv: false }), knot = K.pool(new T.SphereGeometry(1, 14, 10), red, 60, { recv: false });
  var petals = K.pool(new T.CircleGeometry(1, 10).scale(1, 0.7, 1), K.mat({ r: 0.7, side: T.DoubleSide }), 40, { cast: false }), pots = [];
  function build(V) {
    V0 = V; atlas.map.userData.redraw();
    ivory = K.pool(K.tile(W0 - 5, H0 - 5, 17, 7, 3), atlas, 120, { atlas: 4 });
    jade = K.pool(K.rbox(W0 - 4, H0 - 4, 11, 6, 2), K.mat({ s: K.surf.stone({ a: '#6fb394', b: '#4a8d70', speck: 0.1 }), r: 0.3, env: 0.8 }), 120);
  }
  // 가로 화면 양옆: 찻주전자와 잔
  pots.push(K.mesh(K.merge([[K.lathe([[0, 0], [26, 0], [40, 14], [42, 30], [32, 48], [16, 54], [16, 57], [0, 60]], 40), '#6f4a36'], [K.lathe([[0, 58], [6, 60], [7, 66], [0, 70]], 20), '#4d3022'], [new T.TorusGeometry(24, 4, 10, 24, 3.6), '#6f4a36', 40, 0, 26, Math.PI / 2, 0, -1.8], [new T.CylinderGeometry(4, 8, 34, 14), '#6f4a36', -46, 0, 34, 0.5, 0, 1.2]]), K.mat({ vertexColors: true, r: 0.55, env: 0.4 }), 0, 0, -44, { cast: true }));
  [0, 1].forEach(function () { pots.push(K.mesh(K.merge([[K.lathe([[0, 0], [12, 0], [22, 14], [25, 26], [23.5, 26], [20, 14], [0, 5]], 32), '#e9e3d2'], [new T.CircleGeometry(21.5, 30), '#a9b84a', 0, 0, 19]]), K.mat({ vertexColors: true, r: 0.3, env: 0.7 }), 0, 0, -44, { cast: true })); });
  K.gobo('leaf', 0.12, 0x2a1608, -13);

  var P = {}, fly = [], ropes = [], shake = {}, born = 9, lay = [];
  K.layout(function (st) {
    var w = st.COLS * st.CW + 16, h = st.ROWS * st.CH + 16, cx = st.GX + st.COLS * st.CW / 2, cy = st.GY + st.ROWS * st.CH / 2, l = st.land, W = X.W, H = X.H;
    if (tray) { X.scene.remove(tray); tray.geometry.dispose(); }
    tray = K.mesh(K.merge([[K.rbox(w + 22, h + 22, 24, 10, 3), '#5b1f17', 0, 0, FL - 14], [K.rbox(w + 24, 13, 26, 6, 2), '#6a261c', 0, h / 2 + 6, FL + 1], [K.rbox(w + 24, 13, 26, 6, 2), '#6a261c', 0, -h / 2 - 6, FL + 1], [K.rbox(13, h + 10, 26, 6, 2), '#6a261c', w / 2 + 6, 0, FL + 1], [K.rbox(13, h + 10, 26, 6, 2), '#6a261c', -w / 2 - 6, 0, FL + 1]]), lac, cx, cy, 0, { cast: true });
    pots.forEach(function (p, i) { p.visible = l; p.position.set([W - 36, 34, W - 40][i], -[110, 610, 640][i], -44); });
    lay = []; for (var i = 0; i < 16; i++) lay.push({ x: K.rnd(i + 4) * W, y: l ? K.rnd(i + 40) * H : (i % 2 ? 100 + K.rnd(i + 30) * 26 : 868 + K.rnd(i + 60) * 90), r: K.rnd(i + 9) * 6, s: 6 + K.rnd(i + 70) * 5, c: ['#f6c3cf', '#f2a9bb', '#fbdde2'][i % 3] });
  });
  function tile(v, x, y, z, st, o) { // z = 윗면 높이
    o = o || {}; var k = o.s == null ? 1 : o.s, a = st.CW / W0 * k, b = st.CH / H0 * k, q = { sx: a, sy: b, sz: k, rx: o.rx || 0, ry: o.ry || 0, rz: o.rz || 0, t: v, c: o.c };
    ivory.add(x, y, z - 8.5 * k, q); jade.add(x, y, z - 19 * k, { sx: a, sy: b, sz: k, rx: q.rx, ry: q.ry, rz: q.rz });
  }
  function draw(st, dt) {
    if (!ivory) build(st);
    while (st.ev.length) event(st.ev.shift(), st);
    born += dt; lay.forEach(function (p) { petals.add(p.x, p.y, -42, { s: p.s, rz: p.r, rx: 0.2, c: p.c }); });
    var Wd = st.COLS + 2, i, q, t, seen = {};
    for (i = 0; i < st.b.length; i++) {
      var v = st.b[i]; if (v < 0) continue; var x = st.tx(i % Wd), y = st.ty(Math.floor(i / Wd)), id = st.ids[i], p = P[id]; seen[id] = 1;
      if (!p) p = P[id] = { x: x, y: y, z: 0, d: (i % Wd + Math.floor(i / Wd)) * 0.03 };
      p.x += (x - p.x) * (1 - Math.exp(-dt * 13)); p.y += (y - p.y) * (1 - Math.exp(-dt * 13)); var mv = Math.hypot(x - p.x, y - p.y), on = st.sel === i, hot = st.hint && st.hint.indexOf(i) >= 0;
      p.z += ((on ? 14 + Math.sin(K.time * 5) * 2 : 0) + Math.min(24, mv * 0.4) - p.z) * (1 - Math.exp(-dt * 18));
      var z = TOP + p.z, rx = 0, sx = 0; t = born - p.d; if (t < 0) continue; if (t < 0.35) { t = 1 - t / 0.35; z += t * t * 260; rx = t * 0.6; }
      if (shake[id] > 0) { shake[id] -= dt; sx = Math.sin(shake[id] * 70) * 5 * shake[id] / 0.35; }
      tile(v, p.x + sx, p.y, z, st, { rx: rx, rz: on ? Math.sin(K.time * 6) * 0.02 : 0, c: on ? '#ffe3a0' : hot ? (Math.sin(K.time * 9) > 0 ? '#ffd98a' : '#fff0cc') : null });
      if (z > TOP + 6 || !X.soft) K.shade.add(p.x + 3, p.y + 6, FL + 0.6, st.CW * 1.3, st.CH * 1.25, '#200a04', 0.4);
    }
    if (born > 3) for (i in P) if (!seen[i]) delete P[i];
    // 이은 실
    for (i = ropes.length - 1; i >= 0; i--) {
      q = ropes[i]; q.t += dt; if (q.t > 0.42) { ropes.splice(i, 1); continue; } var len = q.len * Math.min(1, q.t / 0.13), k = q.t > 0.3 ? 1 - (q.t - 0.3) / 0.12 : 1, r = 4.2 * k + 0.2, z0 = TOP + 9;
      knot.add(q.p[0][0], q.p[0][1], z0, { s: r * 1.7 });
      for (var j = 1; j < q.p.length && len > 0; j++) { var a = q.p[j - 1], b = q.p[j], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, l = Math.min(L, len), ex = a[0] + (b[0] - a[0]) * l / L, ey = a[1] + (b[1] - a[1]) * l / L; rope.add((a[0] + ex) / 2, (a[1] + ey) / 2, z0, { sx: l, sy: r, sz: r, rz: Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0]) ? Math.PI / 2 : 0 }); knot.add(ex, ey, z0, { s: l >= L && j < q.p.length - 1 ? r : r * 1.7 }); len -= L; }
    }
    // 짝이 맞은 두 타일: 떠올라 서로 부딪히고 사라짐
    for (i = fly.length - 1; i >= 0; i--) {
      q = fly[i]; q.t += dt; t = (q.t - 0.12) / 0.3; var mx = (q.a[0] + q.b[0]) / 2, my = (q.a[1] + q.b[1]) / 2;
      if (t >= 1) { K.burst(mx, my, 60, ['#fbf5e6', '#f2e6c8', '#6fb394'], 14 + Math.min(14, q.n * 2), 'chunk', { spd: 300, up: 260, size: 11, life: 0.7, floor: FL }); K.burst(mx, my, 60, ['#f6b4c6', '#fbdde2', '#ffe9b0'], 8 + Math.min(16, q.n * 2), 'conf', { spd: 260, up: 300, size: 15, life: 1.5 }); K.ring(mx, my, 62, '#fff2cc', 90 + q.n * 8, 0.4, 0.8); K.kick(0, 0, -120 - Math.min(260, q.n * 40)); fly.splice(i, 1); continue; }
      [q.a, q.b].forEach(function (p, s) { if (t < 0) { tile(q.v, p[0], p[1], TOP, st, { c: '#ffe3a0' }); return; } var e = t * t * (3 - 2 * t), off = (s ? 1 : -1) * (q.a[0] <= q.b[0] ? 1 : -1) * st.CW * 0.46 * e; tile(q.v, p[0] + (mx - p[0]) * e + off, p[1] + (my - p[1]) * e, TOP + 62 * Math.sin(Math.min(1, t * 1.3) * Math.PI / 2), st, { ry: (s ? 1 : -1) * 0.35 * Math.sin(t * Math.PI), c: '#ffe3a0' }); });
    }
  }
  function event(e, st) {
    if (e.k === 'new') { born = 0; P = {}; shake = {}; }
    else if (e.k === 'shuffle') { born = 9; for (var i in P) P[i].z = 60; }
    else if (e.k === 'no') { shake[e.a] = shake[e.b] = 0.35; }
    else if (e.k === 'match') { var len = 0; for (var j = 1; j < e.path.length; j++) len += Math.hypot(e.path[j][0] - e.path[j - 1][0], e.path[j][1] - e.path[j - 1][1]); ropes.push({ p: e.path, len: len, t: 0 }); fly.push({ v: e.v, a: e.a, b: e.b, n: e.n, t: 0 }); }
    else if (e.k === 'clear') { for (var n = 0; n < 3; n++) K.burst(X.W * (0.25 + n * 0.25), X.H * 0.45, 60, ['#f6b4c6', '#fbdde2', '#ffe08a', '#6fb394'], 34, 'conf', { spd: 460, up: 480, size: 15, life: 2.2 }); K.kick(0, 200, -500); }
  }
  return K.scene(draw);
});
