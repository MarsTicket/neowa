/* 오목 3D 장면: 한옥 마루의 두꺼운 나무 바둑판. 규칙은 docs/tools/games/gomoku.js. 판의 윗면이 z = 0 이라 누르는 자리가 2D와 같습니다. */
Arcade.G3D.define('gomoku', function (X) {
  'use strict';
  var A = Arcade, K = A.TableKit(X, { eye: [0.5, 1.0, 1.3], sky: 0xfff1da, ground: 0x7a5232, key: 0xffe6bf, keyI: 2.3, hemi: 1.2, dir: [-0.75, 0.62, 1.0], envTop: '#fff0d6', envLow: '#6b452a', shades: 200 }), T = X.THREE, scene = X.scene, N = 13;

  /* 마루와 판 */
  K.floor(K.mat({ s: K.surf.wood({ a: '#7d4f31', b: '#4e2d1a', planks: 4, rings: 4, gap: '#1c0e06', seed: 21 }), r: 0.42, env: 0.8, bump: 1.6 }), -74, 560);
  var board = new T.Group(); scene.add(board);
  var kaya = K.surf.wood({ a: '#e6bb76', b: '#cf9a52', rings: 5, seed: 31 }), kayaM = K.mat({ s: kaya, r: 0.48, env: 0.5, bump: 0.8 }), S0 = 600; // 판 크기 600 기준
  (function () {
    var g = K.rbox(S0, S0, 60, 5, 2), u = g.attributes.uv, p = g.attributes.position, i; for (i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / S0 + 0.5, (p.getY(i) + p.getZ(i)) / S0 + 0.5);
    K.mesh(g, kayaM, 0, 0, -30, { cast: true, to: board });
    var leg = K.lathe([[0, 0], [16, 0], [24, 6], [27, 14], [22, 22], [26, 26], [0, 26]], 20), m = K.mat({ color: 0x7a4a26, r: 0.5 });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { K.mesh(leg, m, q[0] * 250, q[1] * 250, -78, { cast: true, to: board }); });
  })();
  var ink = K.mat({ color: 0x2c190b, r: 0.8, env: 0.2 }), lines = K.pool(new T.BoxGeometry(1, 1, 0.5), ink, 26, { cast: false }), dots = K.pool(K.disc(1, 0.5, 0.1, 18), K.mat({ color: 0x2c190b, r: 0.8, env: 0.2 }), 5, { cast: false });

  /* 돌통, 뚜껑, 찻잔 */
  var stones = K.stones(280), bowlM = K.mat({ vertexColors: true, r: 0.36, env: 0.8 }), props = [];
  function bowl(c) { return K.mesh(K.merge([[K.lathe([[0, 0], [24, 0], [34, 6], [42, 20], [43, 32], [39, 42], [36, 42], [36, 36], [30, 26], [0, 24]], 36), c, 0, 0, 0]]), bowlM, 0, 0, -74, { cast: true }); }
  function lid(c) { return K.mesh(K.merge([[K.lathe([[0, 0], [30, 0], [34, 4], [30, 9], [12, 13], [0, 14]], 30), c, 0, 0, 0], [K.lathe([[0, 0], [7, 0], [8, 4], [5, 8], [0, 9]], 16), c, 0, 0, 12]]), bowlM, 0, 0, -74, { cast: true }); }
  var bowlB = bowl('#6e3219'), bowlW = bowl('#6e3219'), lidB = lid('#7c3a1e'), lidW = lid('#7c3a1e');
  var cup = K.mesh(K.merge([[K.lathe([[0, 0], [15, 0], [17, 3], [26, 14], [28, 30], [27, 32], [25, 30], [23, 16], [0, 14]], 30), '#cfe0d4', 0, 0, 3], [K.disc(24, 1, 0.3, 26), '#7f8f3e', 0, 0, 27], [K.lathe([[0, 0], [30, 0], [36, 4], [34, 5], [0, 3]], 30), '#6b452a', 0, 0, 0]]), bowlM, 0, 0, -74, { cast: true });
  var petal = K.pool((function () { var g = new T.CircleGeometry(1, 10); g.scale(1, 0.72, 1); return g; })(), K.mat({ color: 0xffffff, r: 0.7, side: T.DoubleSide, emissive: 0x5a2030, emissiveIntensity: 0.25 }), 46, { cast: false }), pet = [];
  var ringC = K.cards(K.draw(128, 128, function (x) { x.strokeStyle = '#fff'; x.lineWidth = 9; x.beginPath(); x.arc(64, 64, 54, 0, 7); x.stroke(); }), 6, { order: 6 });
  var dot = K.cards(K.draw(64, 64, function (x) { x.fillStyle = '#fff'; x.beginPath(); x.arc(32, 32, 28, 0, 7); x.fill(); }), 1, { order: 8 });
  var ghostB = new T.Mesh(new T.CircleGeometry(1, 30), new T.MeshBasicMaterial({ transparent: true, opacity: 0.6, color: 0x15161a, depthWrite: false })); scene.add(ghostB);
  K.gobo('leaf', 0.15, 0x1c0c02, 0.35);

  var home = [[0, 0], [0, 0]];
  K.layout(function (st) {
    var cx = st.GX + 6 * st.CS, cy = st.GY + 6 * st.CS, k = (12 * st.CS + st.BP * 2) / S0; board.position.set(cx, -cy, 0); board.scale.set(k, k, 1);
    var land = st.land, b = land ? [724, 640] : [70, 822], w = land ? [724, 96] : [474, 134], lb = land ? [724, 540] : [158, 826], lw = land ? [724, 196] : [60, 168], s = land ? 1 : 0.92;
    home = [b, w]; [[bowlB, b], [bowlW, w], [lidB, lb], [lidW, lw]].forEach(function (q) { q[0].position.x = q[1][0]; q[0].position.y = -q[1][1]; q[0].scale.setScalar(s); });
    cup.position.set(land ? 724 : 478, land ? -368 : -824, -74); cup.scale.setScalar(land ? 1.15 : 1);
  });

  var age = new Float32Array(N * N), from = [], had = new Uint8Array(N * N), out = [], fl = -1, wob = [0, 0], winT = 0, i0;
  for (i0 = 0; i0 < N * N; i0++) from.push([0, 0]);
  var gold = new T.Color('#e8b64a');
  function draw(st, dt) {
    var CS = st.CS, R = CS * 0.455, i, v, q, t;
    while (st.ev.length) event(st.ev.shift(), st);
    for (i = 0; i < N; i++) { lines.add(st.GX + 6 * CS, st.GY + i * CS, 0.1, { sx: 12 * CS + 1.4, sy: i % 12 ? 1.3 : 2, sz: 1 }); lines.add(st.GX + i * CS, st.GY + 6 * CS, 0.1, { sx: i % 12 ? 1.3 : 2, sy: 12 * CS + 1.4, sz: 1 }); }
    [[3, 3], [9, 3], [6, 6], [3, 9], [9, 9]].forEach(function (p) { dots.add(st.GX + p[0] * CS, st.GY + p[1] * CS, 0.1, { sx: CS * 0.11, sy: CS * 0.11, sz: 1 }); });
    winT = st.win && st.win.length ? winT + dt : 0;
    if (st.bd) for (i = 0; i < N * N; i++) {
      v = st.bd[i]; var gx = st.GX + (i % N) * CS, gy = st.GY + Math.floor(i / N) * CS;
      if (v && !had[i]) { had[i] = v; age[i] = 0; from[i] = home[v - 1]; }
      else if (!v && had[i]) { out.push({ v: had[i], x: gx, y: gy, t: -Math.random() * 0.12, h: home[had[i] - 1] }); had[i] = 0; }
      if (!v) continue;
      age[i] += dt; t = Math.min(1, age[i] / 0.2); var x = gx, y = gy, z = 0, tilt = 0;
      if (t < 1) { var e = t * t * (3 - 2 * t); x = from[i][0] + (gx - from[i][0]) * e; y = from[i][1] + (gy - from[i][1]) * e; z = -30 * (1 - e) + Math.sin(Math.PI * Math.pow(t, 0.7)) * 130; tilt = (1 - t) * 1.2; }
      else if (fl !== i && age[i] < 0.24) { fl = i; land(gx, gy, st); }
      else if (age[i] < 0.5) { t = (age[i] - 0.2) / 0.3; tilt = Math.sin(t * 16) * 0.09 * (1 - t); z = Math.abs(Math.sin(t * 9)) * 4 * (1 - t); }
      x += (K.rnd(i) - 0.5) * 1.6; y += (K.rnd(i + 200) - 0.5) * 1.6;
      var c = null;
      if (winT > 0) for (q = 0; q < st.win.length; q++) if (st.win[q][1] * N + st.win[q][0] === i) { t = A.clamp((winT - 0.35 - q * 0.09) * 4, 0, 1); z += t * (16 + Math.sin(winT * 5 - q) * 4); if (t > 0) ringC.add(x, y, 0.8, CS * 1.25 * t, CS * 1.25 * t, v === 1 ? '#c8401f' : '#c8401f', 0.95); }
      stones.add(v, x, y, z, { s: R, rz: K.rnd(i + 77) * 6, rx: tilt, ry: tilt * 0.6, c: c });
      if (st.last && st.last[1] * N + st.last[0] === i && t >= 1) dot.add(x, y, z + R * stones.h + 1, CS * 0.24, CS * 0.24, '#e8341f', 1);
      if (z > 6 || !X.soft) K.shade.add(x + 3 + z * 0.3, y + 4 + z * 0.35, 0.6, R * 2.7, R * 2.7, '#2a1404', X.soft ? 0.25 : 0.55);
    }
    for (i = out.length - 1; i >= 0; i--) { q = out[i]; q.t += dt; t = q.t / 0.38; if (t > 1) { out.splice(i, 1); continue; } if (t < 0) t = 0; stones.add(q.v, q.x + (q.h[0] - q.x) * t, q.y + (q.h[1] - q.y) * t, Math.sin(Math.PI * t) * 150 - 34 * t, { s: R, rx: t * 5 }); }
    // 통 안의 돌: 차례인 쪽이 살짝 들썩임
    for (var b = 0; b < 2; b++) { var on = (st.think && b === 1) || (!st.think && st.turn === b + 1 && !(st.win && st.win.length)); for (i = 0; i < 11; i++) { var an = i * 2.4, rr = i ? 9 + (i % 3) * 8 : 0; stones.add(b + 1, home[b][0] + Math.cos(an) * rr, home[b][1] + Math.sin(an) * rr, -46 + (i % 4) * 4 + (i < 4 ? 6 : 0) + (on && i < 4 ? Math.max(0, Math.sin(K.time * (b && st.think ? 11 : 4) + i * 1.3)) * (st.think ? 9 : 4) : 0), { s: 13, rx: (K.rnd(i + 40) - 0.5) * 0.7, ry: (K.rnd(i + 60) - 0.5) * 0.7 }); } }
    // 고른 자리
    if (st.pend) { ghostB.visible = true; ghostB.position.set(st.GX + st.pend.x * CS, -(st.GY + st.pend.y * CS), 3); ghostB.scale.setScalar(R); ghostB.material.color.set(st.pc === 1 ? 0x15161a : 0xfffaf0); } else ghostB.visible = K.warming;
    // 꽃잎
    for (i = pet.length - 1; i >= 0; i--) { q = pet[i]; q.t += dt; if (q.t > q.life) { pet.splice(i, 1); continue; } q.x += (q.vx + Math.sin(q.t * 3 + q.p) * 40) * dt; q.y += q.vy * dt; q.z = Math.max(2, q.z - q.vz * dt); var air = q.z > 2.1 ? 1 : 0; petal.add(q.x, q.y, q.z, { s: q.s * Math.min(1, (q.life - q.t) * 2), rx: air * Math.sin(q.t * 4 + q.p) * 1.1, ry: air * Math.cos(q.t * 3 + q.p) * 0.9, rz: q.p + q.t * air, c: q.c }); }
  }
  function land(x, y, st) { K.burst(x, y, 3, '#e9d3a6', 5, 'puff', { spd: 90, up: 14, size: st.CS * 0.6, life: 0.4, o: 0.4 }); K.kick(0, 60, -110); }
  function event(e, st) {
    var i, x = st.GX + (e.x || 6) * st.CS, y = st.GY + (e.y || 6) * st.CS;
    if (e.k === 'four') { K.ring(x, y, 4, '#ffdf8a', st.CS * 2, 0.5); K.burst(x, y, 20, '#ffe9a8', 8, 'star', { spd: 160, up: 120, size: 26, life: 0.6 }); }
    else if (e.k === 'win') { for (i = 0; i < 44; i++) pet.push({ x: Math.random() * X.W, y: Math.random() * X.H * 0.9 - X.H * 0.15, z: 120 + Math.random() * 320, vx: A.rand(-20, 60), vy: A.rand(30, 110), vz: A.rand(70, 130), t: -Math.random() * 0.5, life: 4.2, p: Math.random() * 6, s: A.rand(7, 12), c: A.pick(['#ffd9e2', '#ffc2d2', '#fff2f4']) }); K.kick(0, 500, -900); }
    else if (e.k === 'lose') K.kick(420, 0, 0);
  }
  return K.scene(draw);
});
