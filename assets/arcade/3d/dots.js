/* 점과 상자 3D 장면: 울타리로 나누는 꽃밭. 규칙은 docs/tools/games/dots.js. 땅이 z = 0 입니다. */
Arcade.G3D.define('dots', function (X) {
  'use strict';
  var A = Arcade, K = A.TableKit(X, { eye: [0.5, 1.02, 1.25], sky: 0xf0f8ff, ground: 0x6f8f4a, key: 0xfff0cc, keyI: 2.1, hemi: 1.3, dir: [-0.75, 0.6, 1.1], envTop: '#dff0ff', envLow: '#7d9455', shades: 60 }), T = X.THREE, P2 = Math.PI / 2;
  K.floor(K.mat({ s: K.surf.grass({ a: '#9ccb68', b: '#679c46' }), r: 0.95, env: 0.12, bump: 2.4, bumpLite: true }), 0, 320);
  /* 밭: 고랑이 난 흙 */
  var soilM = K.mat({ s: K.paint(256, function (u, v) { var r = 0.5 + 0.5 * Math.sin(v * 6.283 * 6), n = K.fbm(u, v, 40, 40, 3, 6), k = 0.68 + r * 0.22 + (n - 0.5) * 0.5; return [176 * k, 124 * k, 82 * k, r * 0.7 + n * 0.3]; }), r: 0.95, env: 0.1, bump: 3, bumpLite: true }), plot = K.pool(K.rbox(84, 84, 7, 3, 2), soilM, 36, { cast: false });
  var lawn = K.pool(K.rbox(85, 85, 9, 4, 2), K.mat({ s: K.surf.grass({ a: '#ffffff', b: '#cfd8c6' }), r: 0.95, env: 0.12, bump: 1.4 }), 36, { cast: false });
  /* 말뚝과 울타리 */
  var post = K.pool(K.merge([[K.lathe([[0, 0], [8.5, 0], [8.5, 24], [7, 28], [0, 29]], 18), '#8a5c34'], [K.lathe([[0, 28.5], [6.2, 28.2], [6.6, 27.6], [0, 27.6]], 18), '#e0b580']]), K.mat({ vertexColors: true, r: 0.8, env: 0.25 }), 49);
  var fence = (function () { var L = [], i; L.push([K.rbox(88, 5, 6, 1.6, 1), '#dcdcdc', 0, 0, 8], [K.rbox(88, 5, 6, 1.6, 1), '#dcdcdc', 0, 0, 18]); for (i = 0; i < 6; i++) L.push([K.extrude(function (s) { s.moveTo(-5.4, 0); s.lineTo(5.4, 0); s.lineTo(5.4, 22); s.lineTo(0, 28); s.lineTo(-5.4, 22); s.closePath(); }, 6, 1.2, 1), '#ffffff', -36 + i * 14.4, 3.2, 0, P2, 0, 0]); return K.pool(K.merge(L), K.mat({ vertexColors: true, r: 0.6, env: 0.35 }), 90); })();
  var rope = K.cards(K.draw(128, 16, function (x) { x.fillStyle = '#fff'; for (var i = 0; i < 6; i++) { A.rr(x, 6 + i * 20, 5, 12, 6, 3); x.fill(); } }), 90, { order: 2 }), glow = K.cards(K.softTex, 4, { order: 3 });
  /* 꽃 */
  var stem = K.pool(new T.CylinderGeometry(0.9, 1.2, 1, 6).rotateX(P2).translate(0, 0, 0.5), K.mat({ color: 0x5b9440, r: 0.8 }), 260), petal = K.pool(new T.SphereGeometry(1, 10, 8).scale(1, 0.7, 0.4).translate(0.95, 0, 0), K.mat({ r: 0.6, env: 0.3 }), 1300), eyeP = K.pool(new T.SphereGeometry(1, 10, 8), K.mat({ color: 0xf6cf4a, r: 0.7 }), 260), leaf = K.pool(new T.SphereGeometry(1, 8, 6).scale(1, 0.45, 0.25).translate(1, 0, 0), K.mat({ color: 0x6aa648, r: 0.7 }), 300);
  /* 둘레: 해바라기, 손수레, 벌집 */
  var sun = [], sunM = K.mat({ vertexColors: true, r: 0.7, env: 0.2 }), sg = (function () { var L = [[new T.CylinderGeometry(3, 4, 40, 8).rotateX(P2), '#5b9440', 0, 0, 20], [K.disc(15, 7, 3, 24), '#6e4524', 0, 0, 41]], i; for (i = 0; i < 14; i++) L.push([new T.SphereGeometry(1, 10, 6), i % 2 ? '#f6bf33' : '#f9d154', Math.cos(i * 0.4488) * 22, Math.sin(i * 0.4488) * 22, 42 - (i % 2) * 2, 0, 0, i * 0.4488, 12, 5, 2.5]); [0.5, 2.6, 4.4].forEach(function (a) { L.push([new T.SphereGeometry(1, 10, 6), '#5f9c42', Math.cos(a) * 24, Math.sin(a) * 24, 14, 0, 0, a, 17, 8, 2.5]); }); return K.merge(L); })();
  for (var q0 = 0; q0 < 7; q0++) sun.push(K.mesh(sg, sunM, 0, 0, 0, { cast: true }));
  var cart = K.mesh(K.merge([[K.rbox(84, 56, 26, 8, 2), '#c0573a', 0, 0, 30], [K.rbox(74, 46, 6, 4, 1), '#6d4527', 0, 0, 41], [new T.TorusGeometry(15, 5, 10, 22), '#3b3733', 56, 0, 16, P2, 0, 0], [new T.CylinderGeometry(3, 3, 62, 8), '#a9773f', -58, 22, 28, 0, 0, P2], [new T.CylinderGeometry(3, 3, 62, 8), '#a9773f', -58, -22, 28, 0, 0, P2], [new T.IcosahedronGeometry(13, 1), '#7fb356', -18, 8, 47], [new T.IcosahedronGeometry(15, 1), '#6aa148', 12, -6, 47], [new T.SphereGeometry(7, 10, 8), '#f08fb0', -16, 6, 60], [new T.SphereGeometry(7, 10, 8), '#ffffff', 14, -8, 62], [new T.SphereGeometry(6, 10, 8), '#f6cf4a', 24, 8, 58]]), sunM, 0, 0, 0, { cast: true });
  /* 나비 */
  var wing = K.pool(new T.CircleGeometry(1, 14).scale(1, 0.8, 1).translate(1, 0, 0), K.mat({ r: 0.7, side: T.DoubleSide }), 12), bf = [{ x: 100, y: 200, c: '#ffffff', p: 0 }, { x: 400, y: 700, c: '#f7c948', p: 2.6 }];
  K.gobo('leaf', 0.12, 0x14260a, 5);

  var born = 0, up = {}, grow = {}, dance = 0, danceWho = 0;
  K.layout(function (st) {
    var l = st.land, at = l ? [[26, 40], [30, 250], [24, 470], [30, 690], [774, 60], [776, 280], [770, 520]] : [[44, 870], [108, 910], [172, 872], [240, 914], [48, 168], [500, 170], [470, 128]];
    sun.forEach(function (m, i) { m.position.set(at[i][0], -at[i][1], 0); m.scale.setScalar(l ? 0.72 : 0.82 + (i % 3) * 0.08); }); cart.position.set(l ? 768 : 424, l ? -676 : -888, 0); cart.scale.setScalar(l ? 0.55 : 1); cart.rotation.z = l ? 1.2 : 0.25;
  });
  function draw(st, dt) {
    while (st.ev.length) event(st.ev.shift(), st);
    var B = st.B, SP = st.SP, k = SP / 100, i, x, y, z, t, v; if (!st.hL) return; born += dt; dance = Math.max(0, dance - dt);
    for (i = 0; i < B * B; i++) { x = st.GX + (i % B + 0.5) * SP; y = st.GY + (Math.floor(i / B) + 0.5) * SP; v = st.owner[i]; if (v) { var g = grow[i] = (grow[i] || 0) + dt; lawn.add(x, y, 1.5 + (g < 0.3 ? -6 * (1 - g / 0.3) : 0), { sx: k, sy: k, c: v === 1 ? '#a9d3ee' : '#f3b9ae' }); bed(i, x, y, k, v, g, st, dt); } plot.add(x, y, -1.4, { sx: k, sy: k }); }
    for (i = 0; i < (B + 1) * (B + 1); i++) { x = i % (B + 1); y = Math.floor(i / (B + 1)); t = born - (x + y) * 0.04; if (t < 0) continue; z = t < 0.25 ? -30 * (1 - t / 0.25) : t < 0.4 ? Math.sin((t - 0.25) / 0.15 * Math.PI) * 5 : 0; post.add(st.GX + x * SP, st.GY + y * SP, z * k, { s: Math.max(0.72, k) }); }
    function ln(h, i, v) { var cx = h ? st.GX + (i % B + 0.5) * SP : st.GX + (i % (B + 1)) * SP, cy = h ? st.GY + Math.floor(i / B) * SP : st.GY + (Math.floor(i / (B + 1)) + 0.5) * SP, rz = h ? 0 : P2, id = (h ? 'h' : 'v') + i;
      if (!v) { rope.add(cx, cy, 2.4, SP * 0.7, 9, '#fff6da', 0.75, rz); return; } var a = up[id] = (up[id] == null ? 9 : up[id]) + dt, zz = 0, tl = 0; if (a < 0.22) zz = (1 - a / 0.22) * (1 - a / 0.22) * 130; else if (a < 0.55) tl = Math.sin((a - 0.22) * 30) * 0.12 * (1 - (a - 0.22) / 0.33);
      if (a >= 0.22 && a - dt < 0.22) { for (var n = -1; n < 2; n++) K.burst(cx + (h ? n * SP * 0.3 : 0), cy + (h ? 0 : n * SP * 0.3), 3, ['#a8794c', '#c49a68'], 3, 'chunk', { spd: 90, up: 130, size: 6, life: 0.5 }); K.kick(0, 0, -70); }
      if (st.last && st.last.t === (h ? 'h' : 'v') && st.last.i === i) glow.add(cx, cy, 3, h ? SP * 1.35 : SP * 0.6, h ? SP * 0.6 : SP * 1.35, '#fffbe0', 0.7 + 0.2 * Math.sin(K.time * 5)); fence.add(cx, cy, zz, { sx: k * 0.94, sy: 1, sz: Math.max(0.8, k), rz: rz, rx: h ? tl : 0, ry: h ? 0 : tl, c: v === 1 ? '#4a9ae2' : '#ee5a4b' }); }
    for (i = 0; i < st.hL.length; i++) ln(true, i, st.hL[i]); for (i = 0; i < st.vL.length; i++) ln(false, i, st.vL[i]);
    sun.forEach(function (m, i) { m.rotation.z = Math.sin(K.time * 0.9 + i * 1.7) * 0.07; m.rotation.x = Math.sin(K.time * 0.7 + i) * 0.05; }); if (born % 0.1 < dt) K.dirty();
    bf.forEach(function (b, i) { var a = K.time * 0.35 + b.p, tx = X.W * (0.5 + 0.44 * Math.sin(a * 1.3 + i)), ty = X.H * (0.5 + 0.42 * Math.cos(a)), dx = tx - b.x, dy = ty - b.y, r = Math.atan2(-dy, dx) - P2, f = Math.sin(K.time * 16 + i) * 0.9; b.x += dx * Math.min(1, dt * 2); b.y += dy * Math.min(1, dt * 2); [0, 1].forEach(function (s) { wing.add(b.x, b.y, 70 + Math.sin(K.time * 3 + i) * 10, { sx: s ? -9 : 9, sy: 9, sz: 1, rz: r, ry: (s ? 1 : -1) * f, c: b.c }); }); });
  }
  var PT = [[0, 0], [-26, 24], [25, 26], [-25, -24], [27, -22]];
  function bed(i, x, y, k, v, g, st, dt) {
    for (var n = 0; n < 5; n++) { var e = g - 0.12 - n * 0.09; if (e < 0) continue; if (e < dt) K.burst(x + PT[n][0] * k, y - PT[n][1] * k, 20, v === 1 ? '#bfe2ff' : '#ffcabf', 2, 'star', { spd: 90, up: 60, size: 16, life: 0.4 }); e = Math.min(1, e / 0.35); e = 1 + 2.7 * Math.pow(e - 1, 3) + 1.7 * Math.pow(e - 1, 2);
      var px = x + PT[n][0] * k, py = y - PT[n][1] * k, h = (20 + (n % 2) * 7) * k * e, s = (n ? 8.4 : 10.5) * k * e, a0 = K.rnd(i * 5 + n) * 6, j, jump = dance > 0 && danceWho === v ? Math.abs(Math.sin(K.time * 8 + n + i)) * 14 * k : 0, sw = Math.sin(K.time * 1.5 + i + n) * 1.6; stem.add(px, py, 4 + jump, { sx: 1.6 * k, sy: 1.6 * k, sz: h }); leaf.add(px, py, 7, { s: 8 * k * e, rz: a0, ry: -0.3 });
      for (j = 0; j < (v === 1 ? 5 : 6); j++) petal.add(px + sw, py, h + 4 + jump, { s: s, sz: s, rz: a0 + j * (v === 1 ? 1.2566 : 1.0472), ry: v === 1 ? -0.15 : -0.5, c: v === 1 ? (n % 2 ? '#5f9fe0' : st.BLUE) : n % 2 ? '#f0705c' : st.RED }); eyeP.add(px + sw, py, h + 6 + jump, { s: s * 0.5 }); }
  }
  function event(e, st) {
    if (e.k === 'new') { born = 0; up = {}; grow = {}; }
    else if (e.k === 'line') up[e.t + e.i] = 0;
    else if (e.k === 'box') { grow[e.i] = -0.2; var x = st.GX + (e.i % st.B + 0.5) * st.SP, y = st.GY + (Math.floor(e.i / st.B) + 0.5) * st.SP; K.ring(x, y, 6, e.who === 1 ? '#bfe2ff' : '#ffcabf', st.SP * 0.8, 0.5, 0.7); if (e.n > 2) K.kick(0, 0, -160 - e.n * 20); }
    else if (e.k === 'end') { dance = 1.8; danceWho = e.who; for (var i = 0; i < 4; i++) K.burst(X.W * (0.2 + i * 0.2), st.GY + st.B * st.SP / 2, 60, e.who === 2 ? ['#d8453a', '#ffcabf'] : ['#2f7fc4', '#bfe2ff', '#f6cf4a', '#ffffff'], 22, 'conf', { spd: 420, up: 460, size: 14, life: 2 }); K.kick(0, 200, -460); }
  }
  return K.scene(draw);
});
