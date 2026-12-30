/* 파이프 연결 3D 장면: 분수가 있는 정원. 물이 닿은 끝마다 꽃이 핍니다. 규칙은 docs/tools/games/pipes.js. 돌판 윗면이 z = 0 입니다. */
Arcade.G3D.define('pipes', function (X) {
  'use strict';
  var A = Arcade, K = A.TableKit(X, { eye: [0.5, 1.0, 1.3], sky: 0xf2faff, ground: 0x6d8a4c, key: 0xfff1d0, keyI: 2.1, hemi: 1.3, dir: [-0.75, 0.65, 1.1], envTop: '#dff1ff', envLow: '#7a8f55', shades: 100 }), T = X.THREE, P2 = Math.PI / 2;
  K.floor(K.mat({ s: K.surf.grass({ a: '#93c063', b: '#5f9444' }), r: 0.95, env: 0.12, bump: 2.4, bumpLite: true }), -16, 300);
  var stoneS = K.surf.stone({ a: '#e6dcc4', b: '#cdbf9f', speck: 0.16 });
  var slab = K.pool(K.rbox(96, 96, 14, 5, 2), K.mat({ s: stoneS, r: 0.85, env: 0.25, bump: 0.8 }), 90, { cast: false });
  /* 관: 모양 다섯 가지(끝, 곧은 관, 굽은 관, 세 갈래, 네 갈래). 100 크기 칸 기준 */
  var MASK = [1, 5, 3, 7, 15], DIR = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  function outline(m, w, h) { return function (s) { var i, d, n, f = 1, p = []; for (i = 0; i < 4; i++) { d = DIR[i]; n = [-d[1], d[0]]; p.push([d[0] * w + n[0] * w, d[1] * w + n[1] * w]); if (m & (1 << i)) { p.push([d[0] * h + n[0] * w, d[1] * h + n[1] * w]); p.push([d[0] * h - n[0] * w, d[1] * h - n[1] * w]); } p.push([d[0] * w - n[0] * w, d[1] * w - n[1] * w]); } p.forEach(function (q) { if (f) { s.moveTo(q[0], q[1]); f = 0; } else s.lineTo(q[0], q[1]); }); s.closePath(); }; }
  var copper = K.mat({ vertexColors: true, r: 0.34, m: 0.7, env: 1.15 }), waterT = K.draw(128, 128, function (x) { x.fillStyle = '#3f9fd8'; x.fillRect(0, 0, 128, 128); for (var i = 0; i < 26; i++) { x.strokeStyle = i % 3 ? 'rgba(190,235,255,.55)' : 'rgba(255,255,255,.8)'; x.lineWidth = 1.5 + K.rnd(i) * 2.5; var a = K.rnd(i + 30) * 128, b = K.rnd(i + 60) * 128; [0, 128, -128].forEach(function (o) { x.beginPath(); x.moveTo(a + o - 9, b); x.quadraticCurveTo(a + o, b - 6, a + o + 10, b + 1); x.stroke(); }); } });
  waterT.wrapS = waterT.wrapT = T.RepeatWrapping; waterT.repeat.set(1 / 60, 1 / 60);
  var body = [], chan = [], wat = [], waterM = K.flat({ map: waterT }), dryM = K.mat({ color: 0x41312a, r: 0.9, env: 0.1 });
  MASK.forEach(function (m, n) {
    var L = [[K.extrude(outline(m, 15, 49), 22, 8, 4), '#d98a55'], [K.disc(m === 1 ? 24 : 21, 19, 6, 28), '#cf7d49']]; if (m === 5) L.pop(); for (var i = 0; i < 4; i++) if (m & (1 << i)) L.push([K.rbox(41, 9, 27, 3.5, 2), '#e3b56a', DIR[i][0] * 44, DIR[i][1] * 44, 11.5, 0, 0, i % 2 ? P2 : 0]);
    body.push(K.pool(K.merge(L), copper, 90)); var sh = new T.Shape(); outline(m, 7.6, 49.5)(sh); var g = new T.ShapeGeometry(sh); chan.push(K.pool(g, dryM, 90, { cast: false })); wat.push(K.pool(g.clone(), waterM, 90, { cast: false, recv: false }));
  });
  /* 꽃: 흙 화분, 꽃잎, 잎 */
  var soil = K.pool(K.lathe([[0, 21], [17, 21], [19, 25], [22, 25], [22, 17]], 28), K.mat({ color: 0x7a5233, r: 0.95, env: 0.15 }), 60), petalG = new T.SphereGeometry(1, 12, 8).scale(1, 0.62, 0.32).translate(1.02, 0, 0), petal = K.pool(petalG, K.mat({ r: 0.6, env: 0.35 }), 420), heart = K.pool(new T.SphereGeometry(1, 14, 10).scale(1, 1, 0.6), K.mat({ r: 0.8, env: 0.2 }), 60), leaf = K.pool(petalG.clone(), K.mat({ r: 0.7, env: 0.25 }), 180);
  var FC = ['#f3a13f', '#ec6d8d', '#f6d04d', '#b98be6', '#fff6ee'];
  /* 분수 */
  var fount = K.pool(K.merge([[K.lathe([[0, 0], [34, 0], [36, 6], [33, 12], [36, 26], [38, 30], [34, 32], [31, 28], [28, 24], [0, 24]], 40), '#c9c2b2'], [K.lathe([[0, 24], [7, 24], [5, 34], [6, 40], [17, 44], [18, 47], [14, 46], [0, 45]], 28), '#b9b2a2']]), K.mat({ vertexColors: true, r: 0.8, env: 0.35 }), 2), pool = K.pool(new T.CircleGeometry(1, 36), waterM, 4, { cast: false, recv: false }), drop = K.pool(new T.SphereGeometry(1, 8, 6), K.mat({ color: 0xbfe6fb, r: 0.15, env: 1.4 }), 160, { recv: false });
  var drops = [];
  function spray(x, y, z, vx, vy, vz, s, fl) { if (drops.length < 150) drops.push({ x: x, y: y, z: z, vx: vx, vy: vy, vz: vz, s: s, f: fl }); }
  /* 정원 둘레: 덤불, 물뿌리개, 디딤돌 */
  function bush(r, sd) { var L = [], i, a; for (i = 0; i < 9; i++) { a = K.rnd(sd + i) * 6.283; var d = i ? r * 0.62 : 0; L.push([new T.IcosahedronGeometry(r * (0.5 + K.rnd(sd + i + 20) * 0.2), 1), ['#5c9440', '#6fa84c', '#4d8237'][i % 3], Math.cos(a) * d, Math.sin(a) * d, r * 0.3 + K.rnd(sd + i + 40) * r * 0.25]); } for (i = 0; i < 7; i++) { a = K.rnd(sd + i + 60) * 6.283; L.push([new T.SphereGeometry(r * 0.11, 8, 6), i % 2 ? '#ffffff' : '#ffd9e2', Math.cos(a) * r * 0.75, Math.sin(a) * r * 0.75, r * 0.78]); } return K.merge(L); }
  var bm = K.mat({ vertexColors: true, r: 0.85, env: 0.2, flatShading: true }), bushes = [], rim, can;
  for (var i0 = 0; i0 < 8; i0++) bushes.push(K.mesh(bush(34 + (i0 % 3) * 7, i0 * 90 + 5), bm, 0, 0, -16, { cast: true }));
  can = K.mesh(K.merge([[K.lathe([[0, 0], [30, 0], [32, 4], [30, 46], [28, 50], [24, 48], [24, 42], [0, 42]], 36), '#5f93a8'], [new T.CylinderGeometry(4, 6, 62, 14), '#5f93a8', -46, 0, 30, 0, -0.75, P2], [new T.CylinderGeometry(12, 5, 10, 18), '#7fb0c2', -70, 0, 51, 0, -0.75, P2], [new T.TorusGeometry(24, 4, 10, 24, 3.4), '#d6a24e', 30, 0, 28, P2, 0, -1.7]]), K.mat({ vertexColors: true, r: 0.4, m: 0.35, env: 0.8 }), 0, 0, -16, { cast: true });
  K.gobo('leaf', 0.13, 0x14260a, 0.6);

  var spin = {}, fill = {}, bloom = {}, born = 0, jet = 0;
  K.layout(function (st) {
    var w = st.N * st.CS + 26, cx = st.GX + st.N * st.CS / 2, cy = st.GY + st.N * st.CS / 2, W = X.W, H = X.H, l = st.land;
    if (rim) { X.scene.remove(rim); rim.geometry.dispose(); } rim = K.mesh(K.rbox(w, w, 16, 7, 2), K.rimM || (K.rimM = K.mat({ color: 0xb5a37f, r: 0.9, env: 0.2 })), cx, cy, -11, { cast: true });
    var at = l ? [[24, 60], [20, 330], [28, 640], [780, 40], [784, 250], [776, 560], [770, 690], [10, 200]] : [[40, 160], [128, 128], [500, 150], [418, 120], [60, 868], [150, 930], [486, 900], [300, 938]];
    bushes.forEach(function (b, i) { b.position.set(at[i][0], -at[i][1], -16); b.rotation.z = i; }); can.position.set(l ? 772 : 396, l ? -410 : -876, -16); can.rotation.z = l ? 1.2 : 0.35; can.scale.setScalar(l ? 0.8 : 0.95);
  });
  function kindOf(m) { for (var n = 0; n < 5; n++) { var c = MASK[n]; for (var k = 0; k < 4; k++) { if (c === m) return [n, k]; c = ((c << 1) | (c >> 3)) & 15; } } return [0, 0]; }
  function draw(st, dt) {
    while (st.ev.length) event(st.ev.shift(), st);
    var N = st.N, CS = st.CS, k = CS / 100, i, q, t; born += dt; waterT.offset.x -= dt * 0.35; waterT.offset.y += dt * 0.16;
    if (!st.rot) return;
    for (i = 0; i < N * N; i++) {
      var x = st.GX + (i % N + 0.5) * CS, y = st.GY + (Math.floor(i / N) + 0.5) * CS, z = 0, m = st.rot[i], kk = kindOf(m), rz = -kk[1] * P2, b = born - (Math.abs(i % N - N / 2) + Math.abs(Math.floor(i / N) - N / 2)) * 0.05;
      slab.add(x, y, -7, { sx: k, sy: k }); if (b < 0) continue;
      if (b < 0.4) { t = 1 - b / 0.4; z = t * t * 200; rz += t * 1.5; }
      if (spin[i] > 0) { spin[i] = Math.max(0, spin[i] - dt / 0.17); t = spin[i]; rz += t * t * P2; z += Math.sin(t * Math.PI) * 14; }
      var o = { s: k, rz: rz }, wetv = st.wet[i]; if (wetv) fill[i] = Math.min(1, (fill[i] == null ? -(st.dist[i] || 0) * 0.35 : fill[i]) + dt * 7); else fill[i] = null;
      var on = fill[i] > 0; o.c = on ? '#ffffff' : '#b9a79c'; body[kk[0]].add(x, y, z, o); o.c = null; (on ? wat : chan)[kk[0]].add(x, y, z + (on ? 22.3 : 22.2) * k, o);
      if (i !== st.src && kk[0] === 0) flower(i, x, y, z, k, on, dt);
      if (i === st.src) { fount.add(x, y, z + 6 * k, { s: k }); pool.add(x, y, z + 33 * k, { s: 31 * k }); pool.add(x, y, z + 51.6 * k, { s: 15 * k }); jet -= dt; if (jet <= 0) { jet = st.done ? 0.012 : 0.05; t = Math.random() * 6.283; q = (st.done ? 160 : 46) * k * (0.4 + Math.random() * 0.6); spray(x, y, z + 54 * k, Math.cos(t) * q, Math.sin(t) * q, (st.done ? 420 : 190) * Math.sqrt(k), (st.done ? 4.6 : 3.4) * k, 30 * k); } }
    }
    // 새는 끝에서 튀는 물
    if (!st.done && Math.random() < dt * 30) { var ws = Object.keys(st.wet), w = +ws[Math.floor(Math.random() * ws.length)], D2 = [[1, 0, -1], [2, 1, 0], [4, 0, 1], [8, -1, 0]]; D2.forEach(function (d) { if (!(st.rot[w] & d[0])) return; var nx = w % N + d[1], ny = Math.floor(w / N) + d[2], op = { 1: 4, 2: 8, 4: 1, 8: 2 }[d[0]]; if (nx >= 0 && ny >= 0 && nx < N && ny < N && st.rot[ny * N + nx] & op) return; for (var j = 0; j < 4; j++) spray(st.GX + (w % N + 0.5 + d[1] * 0.49) * CS, st.GY + (Math.floor(w / N) + 0.5 + d[2] * 0.49) * CS, 16 * k, d[1] * 90 * k + (Math.random() - 0.5) * 60 * k, d[2] * 90 * k + (Math.random() - 0.5) * 60 * k, 60 + Math.random() * 90, 3.6 * k, 0); }); }
    for (i = drops.length - 1; i >= 0; i--) { q = drops[i]; q.vz -= 620 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.z < q.f && q.vz < 0) { drops.splice(i, 1); continue; } drop.add(q.x, q.y, q.z, { s: q.s, sz: q.s * 1.5 }); }
  }
  function flower(i, x, y, z, k, on, dt) {
    var b = bloom[i] == null ? 0 : bloom[i], n, a, c = FC[(i * 7) % 5]; if (on && b === 0) { K.burst(x, y, 40 * k, [c, '#fff3c4'], 5, 'star', { spd: 110, up: 80, size: 20 * k + 6, life: 0.5 }); }
    b = bloom[i] = A.clamp(b + (on ? dt * 3.2 : -dt * 4), 0, 1); var e = b < 1 ? 1 + 2.7 * Math.pow(b - 1, 3) + 1.7 * Math.pow(b - 1, 2) : 1, sw = Math.sin(K.time * 1.6 + i) * 0.06;
    soil.add(x, y, z, { s: k }); for (n = 0; n < 3; n++) leaf.add(x, y, z + 28 * k, { s: (9 + e * 4) * k, rz: n * 2.1 + i, ry: -0.35, c: '#6ba24a' });
    if (b < 0.05) { heart.add(x, y, z + 34 * k, { s: 7.5 * k, sz: 14 * k, c: '#8fbf5e' }); return; }
    for (n = 0; n < 6; n++) { a = n * 1.0472 + i + sw; petal.add(x, y, z + (36 + 3 * (n % 2)) * k, { sx: 10.5 * k * e, sy: 11 * k * e, sz: 9 * k * e, rz: a, ry: -(1 - e) * 1.2 - 0.18, c: c }); } heart.add(x, y, z + 41 * k, { s: 6.5 * k * e, c: '#8a5220' });
  }
  function event(e, st) {
    if (e.k === 'new') { born = 0; fill = {}; bloom = {}; spin = {}; drops.length = 0; }
    else if (e.k === 'turn') { spin[e.i] = 1; K.burst(st.GX + (e.i % st.N + 0.5) * st.CS, st.GY + (Math.floor(e.i / st.N) + 0.5) * st.CS, 4, '#e8dcc0', 3, 'puff', { spd: 90, up: 20, size: st.CS * 0.35, life: 0.35, o: 0.4 }); }
    else if (e.k === 'done') { K.kick(0, 220, -520); K.ring(X.W / 2, st.GY + st.N * st.CS / 2, 40, '#c9ecff', 300, 0.8, 0.7); for (var i = 0; i < 4; i++) K.burst(X.W * (0.2 + i * 0.2), st.GY + st.N * st.CS * 0.5, 60, FC, 22, 'conf', { spd: 420, up: 460, size: 15, life: 2.2 }); }
  }
  return K.scene(draw);
});
