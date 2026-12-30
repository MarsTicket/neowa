/* 바둑 묘수풀이 3D 장면: 모래 정원 위의 편백 바둑판. 규칙과 문제는 docs/tools/games/baduk.js. 판의 윗면이 z = 0 입니다. */
Arcade.G3D.define('baduk', function (X) {
  'use strict';
  var A = Arcade, K = A.TableKit(X, { eye: [0.5, 1.02, 1.25], sky: 0xeef6ff, ground: 0x9a8f74, key: 0xfff0d4, keyI: 2.05, hemi: 1.35, dir: [-0.8, 0.6, 1.1], envTop: '#eaf4ff', envLow: '#8a8060', shades: 100 }), T = X.THREE, scene = X.scene, N = 9;
  /* 갈퀴로 결을 낸 모래 */
  K.floor(K.mat({ s: K.paint(512, function (u, v) { var f = K.fbm(u, v, 5, 5, 3, 11), r = 0.5 + 0.5 * Math.sin((v * 22 + (f - 0.5) * 0.7) * 6.283), n = K.fbm(u, v, 128, 128, 1, 4), k = 0.80 + r * 0.17 + (n - 0.5) * 0.18; return [232 * k, 221 * k, 198 * k, r * 0.8 + n * 0.2]; }), r: 0.95, env: 0.15, bump: 3, bumpLite: true }), -70, 330);
  var board = new T.Group(), S0 = 532; scene.add(board);
  (function () {
    var g = K.rbox(S0, S0, 58, 5, 2), u = g.attributes.uv, p = g.attributes.position, i; for (i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / S0 + 0.5, (p.getY(i) + p.getZ(i)) / S0 + 0.5);
    K.mesh(g, K.mat({ s: K.surf.wood({ a: '#f0d6a2', b: '#deb77a', rings: 5, seed: 61 }), r: 0.5, env: 0.45, bump: 0.8 }), 0, 0, -29, { cast: true, to: board });
  })();
  var ink = K.mat({ color: 0x33200e, r: 0.8, env: 0.2 }), lines = K.pool(new T.BoxGeometry(1, 1, 0.5), ink, 18, { cast: false }), dots = K.pool(K.disc(1, 0.5, 0.1, 18), K.mat({ color: 0x33200e, r: 0.8, env: 0.2 }), 5, { cast: false });
  var stones = K.stones(150);
  var ghostC = K.cards(K.draw(128, 128, function (x) { x.fillStyle = '#fff'; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fill(); }), 40, { order: 4 }), ringC = K.cards(K.draw(128, 128, function (x) { x.strokeStyle = '#fff'; x.lineWidth = 10; x.beginPath(); x.arc(64, 64, 56, 0, 7); x.stroke(); }), 60, { order: 5 });

  /* 바위, 이끼, 모래 물결, 대나무, 낙엽, 돌 담는 뚜껑 */
  function rock(r, sd, col) { var g = new T.IcosahedronGeometry(1, 3), p = g.attributes.position, v = new T.Vector3(), i; for (i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); var n = K.fbm((v.x + 1.3) / 2.6, (v.y + 1.3) / 2.6, 3, 3, 3, sd) + K.fbm((v.z + 1.3) / 2.6, (v.x + 1.3) / 2.6, 3, 3, 2, sd + 7); v.multiplyScalar(r * (0.72 + n * 0.42)); p.setXYZ(i, v.x, v.y * 0.82, v.z * 0.72); } g.computeVertexNormals(); return [g, col]; }
  var rm = K.mat({ vertexColors: true, r: 0.9, env: 0.2 }), garden = [];
  function island(r, sd) {
    var L = [], a = rock(r, sd, '#8f8d86'), b = rock(r * 0.55, sd + 30, '#7b7a75'), i; L.push([a[0], a[1], 0, 0, r * 0.2], [b[0], b[1], r * 0.95, -r * 0.35, 0], [new T.SphereGeometry(r * 1.25, 24, 10).scale(1, 0.8, 0.22), '#6f8f45', r * 0.2, -r * 0.15, 0], [new T.SphereGeometry(r * 0.5, 16, 8).scale(1, 0.8, 0.3), '#85a552', -r * 0.9, -r * 0.5, 2]);
    for (i = 0; i < 3; i++) L.push([new T.TorusGeometry(r * (1.72 + i * 0.26), 2.6, 6, 60).scale(1, 0.85, 1), '#efe6d0', r * 0.15, -r * 0.12, 0]);
    var m = K.mesh(K.merge(L), rm, 0, 0, -70, { cast: true }); garden.push(m); return m;
  }
  var isA = island(40, 3), isB = island(30, 19);
  var lidM = K.mat({ vertexColors: true, r: 0.4, env: 0.7 }), lid = K.mesh(K.merge([[K.lathe([[0, 6], [40, 6], [46, 14], [50, 15], [51, 10], [44, 0], [0, 0]], 36), '#6e3219', 0, 0, 0]]), lidM, 0, 0, -70, { cast: true });
  var leafG = (function () { var s = new T.Shape(), i; for (i = 0; i < 14; i++) { var a = Math.PI / 2 + i / 14 * 6.283, r = i % 2 ? 0.38 : (i === 0 ? 1.1 : 0.95); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return new T.ShapeGeometry(s); })();
  var leaves = K.pool(leafG, K.mat({ r: 0.8, side: T.DoubleSide, env: 0.2 }), 60), fall = [], lay = [];
  K.gobo('leaf', 0.13, 0x14240c, 0.35);

  K.layout(function (st) {
    var cx = st.GX + 4 * st.CS, cy = st.GY + 4 * st.CS, k = (8 * st.CS + st.BP * 2) / S0, l = st.land; board.position.set(cx, -cy, 0); board.scale.set(k, k, 1);
    isA.position.set(l ? 24 : 52, l ? -58 : -196, -70); isB.position.set(l ? 700 : 500, l ? -806 : -920, -70); isA.scale.setScalar(l ? 0.8 : 0.9); isB.scale.setScalar(l ? 0.6 : 0.9);
    lid.position.set(l ? 690 : 474, l ? -52 : -826, -70); lid.scale.setScalar(l ? 0.85 : 0.88);
    var pts = l ? [[40, 806], [100, 812], [690, 120], [12, 400]] : [[46, 838], [90, 806], [30, 906], [118, 930], [418, 936], [520, 206], [452, 212], [96, 212], [10, 520]]; lay = pts.map(function (p, i) { return { x: p[0], y: p[1], r: K.rnd(i + 3) * 6, s: 9 + K.rnd(i + 20) * 6, c: ['#c8452a', '#dd7a30', '#b8362a', '#e0a040'][i % 4] }; });
  });
  var born = {}, prev = [], out = [], shock = 0, taken = 0;
  function draw(st, dt) {
    var CS = st.CS, R = CS * 0.465, i, q, t;
    while (st.ev.length) event(st.ev.shift(), st);
    for (i = 0; i < N; i++) { lines.add(st.GX + 4 * CS, st.GY + i * CS, 0.1, { sx: 8 * CS + 1.6, sy: i % 8 ? 1.5 : 2.8, sz: 1 }); lines.add(st.GX + i * CS, st.GY + 4 * CS, 0.1, { sx: i % 8 ? 1.5 : 2.8, sy: 8 * CS + 1.6, sz: 1 }); }
    [[2, 2], [6, 2], [4, 4], [2, 6], [6, 6]].forEach(function (p) { dots.add(st.GX + p[0] * CS, st.GY + p[1] * CS, 0.1, { sx: CS * 0.085, sy: CS * 0.085, sz: 1 }); });
    if (st.hint >= 0) { t = 0.5 + 0.5 * Math.sin(K.time * 6); ghostC.add(st.GX + (st.hint % N) * CS, st.GY + ((st.hint / N) | 0) * CS, 0.7, CS * (0.8 + t * 0.12), CS * (0.8 + t * 0.12), '#f0a020', 0.45 + t * 0.35); }
    var tg = {}; st.target.forEach(function (p) { tg[p] = 1; });
    if (st.bd) for (i = 0; i < 81; i++) {
      var x = st.GX + (i % N) * CS, y = st.GY + ((i / N) | 0) * CS, v = st.bd[i];
      if (!v) { if (st.ghosts[i]) ghostC.add(x, y, 0.8, R * 2, R * 2, st.ghosts[i].c === 1 ? '#1a1a1c' : '#fffaf0', 0.42); continue; }
      var a = born[i] == null ? 9 : (born[i] += dt), z = 0, tl = 0;
      if (a < 0) { continue; }
      if (a < 0.2) { t = a / 0.2; z = (1 - t) * (1 - t) * 150; } else if (a < 0.5) { t = (a - 0.2) / 0.3; tl = Math.sin(t * 16) * 0.08 * (1 - t); if (!born['l' + i]) { born['l' + i] = 1; K.burst(x, y, 3, '#efdcb0', 5, 'puff', { spd: 90, up: 14, size: CS * 0.5, life: 0.4, o: 0.4 }); K.kick(0, 60, -110); } }
      if (tg[i]) { t = 0.5 + 0.5 * Math.sin(K.time * 4); ringC.add(x, y, 0.7, R * (2.35 + t * 0.18), R * (2.35 + t * 0.18), '#d62e22', 0.55 + t * 0.4); if (st.low) tl += Math.sin(K.time * 40 + i) * 0.03; }
      stones.add(v, x + (K.rnd(i) - 0.5), y + (K.rnd(i + 90) - 0.5), z, { s: R, rz: K.rnd(i + 50) * 6, rx: tl, ry: tl * 0.6 });
      if (!X.soft || z > 5) K.shade.add(x + 3 + z * 0.3, y + 4 + z * 0.3, 0.6, R * 2.7, R * 2.7, '#2a1c08', X.soft ? 0.25 : 0.55);
    }
    if (st.pend >= 0 && !st.bd[st.pend]) ghostC.add(st.GX + (st.pend % N) * CS, st.GY + ((st.pend / N) | 0) * CS, 1, R * 2, R * 2, '#17181c', 0.6);
    // 잡힌 돌은 뚜껑으로 날아감
    var lx = lid.position.x, ly = -lid.position.y;
    for (i = out.length - 1; i >= 0; i--) { q = out[i]; q.t += dt; t = q.t / 0.6; if (t >= 1) { out.splice(i, 1); taken = Math.min(14, taken + 1); continue; } if (t < 0) t = 0; var e = t * t * (3 - 2 * t); stones.add(q.c, q.x + (lx - q.x) * e, q.y + (ly - q.y) * e, Math.sin(Math.PI * Math.pow(t, 0.8)) * 210 - 50 * t, { s: R * (1 - 0.35 * t), rx: t * 9, ry: t * 5 }); }
    for (i = 0; i < taken; i++) { t = i * 2.4; q = i ? 9 + (i % 4) * 7 : 0; stones.add(2, lx + Math.cos(t) * q, ly + Math.sin(t) * q, -60 + (i % 3) * 5, { s: CS * 0.3, rx: (K.rnd(i) - 0.5) * 0.4, ry: (K.rnd(i + 9) - 0.5) * 0.4 }); }
    // 낙엽
    lay.forEach(function (p) { leaves.add(p.x, p.y, -66, { s: p.s, rz: p.r, rx: 0.15, c: p.c }); });
    if (fall.length < 3 && Math.random() < dt * 0.25) fall.push({ x: Math.random() * X.W, y: -30, z: 160 + Math.random() * 120, p: Math.random() * 6, s: 10 + Math.random() * 4, v: 0 });
    for (i = fall.length - 1; i >= 0; i--) { q = fall[i]; q.y += (46 + q.v) * dt; q.x += Math.sin(K.time * 1.3 + q.p) * 34 * dt; q.z -= (q.v ? 70 : 10) * dt; if (q.y > X.H + 30 || q.z < 4) { fall.splice(i, 1); continue; } leaves.add(q.x, q.y, q.z, { s: q.s, rx: Math.sin(K.time * 2.2 + q.p) * 0.9, ry: Math.cos(K.time * 1.7 + q.p) * 0.9, rz: K.time * 0.6 + q.p, c: q.c || '#d2552c' }); }
  }
  function event(e, st) {
    var i, x, y;
    if (e.k === 'put') { born[e.p] = 0; born['l' + e.p] = 0; e.cap.forEach(function (p, n) { x = st.GX + (p % N) * st.CS; y = st.GY + ((p / N) | 0) * st.CS; out.push({ c: 3 - e.c, x: x, y: y, t: -0.18 - n * 0.05 }); if (n < 6) K.burst(x, y, 6, '#efdcb0', 3, 'puff', { spd: 120, up: 60, size: 30, life: 0.5, o: 0.4 }); }); }
    else if (e.k === 'win') { K.ring(st.GX + 4 * st.CS, st.GY + 4 * st.CS, 8, '#ffe2a0', 230, 0.7, 0.7); for (i = 0; i < 26 && fall.length < 40; i++) fall.push({ x: Math.random() * X.W, y: -20 - Math.random() * 160, z: 120 + Math.random() * 260, p: Math.random() * 6, s: 9 + Math.random() * 6, v: 160 + Math.random() * 180, c: A.pick(['#c8452a', '#dd7a30', '#e0a040', '#b8362a']) }); K.kick(0, 300, -500); }
    else if (e.k === 'fail') K.kick(380, 0, 0);
    else if (e.k === 'rank') { K.burst(st.GX + 4 * st.CS, st.GY + 5 * st.CS, 60, ['#ffd45e', '#fff2c0'], 26, 'star', { spd: 320, up: 200, size: 40, life: 1 }); }
    else if (e.k === 'new') { born = {}; if (st.bd) for (i = 0; i < 81; i++) if (st.bd[i]) { born[i] = -((i % N) + ((i / N) | 0)) * 0.018; born['l' + i] = 1; } if (taken > 10) taken = 4; }
  }
  return K.scene(draw);
});
