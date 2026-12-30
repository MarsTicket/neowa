/* 리버시 3D 장면: 서재 책상 위의 초록 펠트 판. 흑단과 상아 양면 말이 물결처럼 뒤집힙니다. 규칙은 docs/tools/games/reversi.js */
Arcade.G3D.define('reversi', function (X) {
  'use strict';
  var A = Arcade, K = A.TableKit(X, { eye: [0.5, 1.04, 1.25], sky: 0xffe9c8, ground: 0x4a2f20, key: 0xffdfae, keyI: 2.5, hemi: 0.95, dir: [-0.7, 0.75, 1.05], envTop: '#ffe6bd', envLow: '#3d2618', shades: 90 }), T = X.THREE, scene = X.scene, N = 8;
  K.floor(K.mat({ s: K.surf.wood({ a: '#5d3a26', b: '#371f13', planks: 3, rings: 5, gap: '#140a05', seed: 41 }), r: 0.36, env: 0.9, bump: 1.2 }), -40, 640);

  var board = new T.Group(), S0 = 480; scene.add(board); // 칸 60 기준
  var frameM = K.mat({ s: K.surf.wood({ a: '#7c4526', b: '#4e2814', rings: 6, seed: 47 }), r: 0.3, env: 0.95, bump: 1 });
  (function () {
    var f = 17, g = K.extrude(function (s) {
      var a = S0 / 2 + f, r = 12, b = S0 / 2 + 1; s.moveTo(-a + r, -a); s.lineTo(a - r, -a); s.quadraticCurveTo(a, -a, a, -a + r); s.lineTo(a, a - r); s.quadraticCurveTo(a, a, a - r, a); s.lineTo(-a + r, a); s.quadraticCurveTo(-a, a, -a, a - r); s.lineTo(-a, -a + r); s.quadraticCurveTo(-a, -a, -a + r, -a);
      var p = new T.Path(); p.moveTo(-b, -b); p.lineTo(b, -b); p.lineTo(b, b); p.lineTo(-b, b); p.closePath(); s.holes.push(p);
    }, 48, 4, 3), u = g.attributes.uv, p = g.attributes.position, i; for (i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / 520 + 0.5, p.getY(i) / 520 + 0.5);
    K.mesh(g, frameM, 0, 0, -38, { cast: true, to: board });
    K.mesh(new T.PlaneGeometry(S0 + 6, S0 + 6), K.mat({ s: K.surf.felt({ a: '#2f7a52', b: '#1c5538' }), r: 0.95, env: 0.12, bump: 1.4, bumpLite: true }), 0, 0, -0.6, { to: board });
  })();
  var brass = K.mat({ color: 0xd9b25e, r: 0.32, m: 0.8, env: 1.2 }), line = K.pool(new T.BoxGeometry(1, 1, 1), brass, 18, { cast: false }), stud = K.pool(K.disc(1, 1.2, 0.3, 14), K.mat({ color: 0xd9b25e, r: 0.32, m: 0.8, env: 1.2 }), 4, { cast: false });

  /* 양면 말: 아래 상아, 위 흑단, 테두리에 놋쇠 띠 */
  var H = 0.21, disc = (function () {
    function half(sg, col, ring) { var pts = [[0, 0.001], [0.985, 0.001], [1, 0.03], [1, H * 0.5 - 0.055], [0.955, H * 0.5 - 0.012], [0.9, H * 0.5], [0.70, H * 0.5], [0.67, H * 0.5 - 0.022], [0.62, H * 0.5 - 0.022], [0.59, H * 0.5], [0, H * 0.5]], g = K.lathe(pts, X.lite ? 28 : 40); return [g, col, 0, 0, 0, sg < 0 ? Math.PI : 0]; }
    return K.merge([half(1, '#0b0c0f'), half(-1, '#f3ead7'), [K.lathe([[0.99, -0.016], [1.018, -0.016], [1.018, 0.016], [0.99, 0.016]], X.lite ? 28 : 40), '#c99f4c', 0, 0, 0]]);
  })();
  var discs = K.pool(disc, K.mat({ vertexColors: true, r: 0.27, env: 0.75 }), 70), pip = K.pool(new T.CylinderGeometry(1, 1, 1, 18).rotateZ(Math.PI / 2), K.mat({ r: 0.3, env: 0.7 }), 64);
  var mark = K.cards(K.draw(128, 128, function (x) { var g = x.createRadialGradient(64, 60, 4, 64, 64, 60); g.addColorStop(0, '#fff'); g.addColorStop(0.9, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fill(); }), 40, { order: 5 });

  /* 말 개수를 보여 주는 홈: 흑은 한쪽에서, 백은 다른 쪽에서 채워짐 */
  var tray = new T.Group(); scene.add(tray);
  K.mesh(K.rbox(500, 44, 20, 9, 2), frameM, 0, 0, -30, { cast: true, to: tray }); K.mesh(K.rbox(488, 30, 6, 3, 1), K.mat({ color: 0x1c5538, r: 0.95, env: 0.1 }), 0, 0, -21, { to: tray, recv: true });
  /* 만년필과 책 */
  var bits = new T.Group(); scene.add(bits); var bm = K.mat({ vertexColors: true, r: 0.35, env: 0.9 });
  function cyl(a, b, l, s) { return new T.CylinderGeometry(a, b, l, s || 16).rotateZ(Math.PI / 2); }
  var pen = K.mesh(K.merge([[cyl(7, 7.5, 96), '#1f3a5c', 0, 0, 0], [cyl(7.8, 7.8, 5), '#d9b25e', 48, 0, 0], [cyl(7.5, 6, 60), '#1f3a5c', 80, 0, 0], [cyl(2, 5, 20), '#d9b25e', -58, 0, 0], [cyl(0.4, 2.4, 14), '#e8d9a8', -74, 0, 0], [K.rbox(48, 3, 3, 1, 1), '#d9b25e', 84, 0, 8]]), bm, 0, 0, -32, { cast: true, to: bits });
  function book(c, w, h) { return K.mesh(K.merge([[K.rbox(w, h, 24, 3, 1), c, 0, 0, 0], [K.rbox(w - 6, h - 10, 18, 2, 1), '#efe2c4', 5, 0, 0], [K.rbox(w * 0.7, 2.4, 1, 0.4, 1), '#d9b25e', 0, h * 0.34, 12], [K.rbox(w * 0.7, 2.4, 1, 0.4, 1), '#d9b25e', 0, -h * 0.34, 12]]), bm, 0, 0, -28, { cast: true, to: bits }); }
  var bookA = book('#7a2a24', 170, 104), bookB = book('#2c4a3c', 150, 90);
  K.layout(function (st) {
    var k = st.CS / 60, cx = st.GX + 4 * st.CS, cy = st.GY + 4 * st.CS; board.position.set(cx, -cy, 0); board.scale.set(k, k, 1);
    if (st.land) { tray.position.set(728, -(st.GY + 4 * st.CS), 0); tray.rotation.z = Math.PI / 2; tray.scale.setScalar(1.14); pen.position.set(-400, 0, -32); bookA.position.set(-600, 0, -28); bookB.position.set(-600, 0, -28); }
    else { tray.position.set(270, -801, 0); tray.rotation.z = 0; tray.scale.setScalar(1); pen.position.set(398, -190, -32); pen.rotation.z = 0.16; bookA.position.set(56, -176, -28); bookA.rotation.z = 0.12; bookB.position.set(500, -932, -28); bookB.rotation.z = -0.2; }
  });

  var hop = new Float32Array(64), prev = null, tr = [];
  function draw(st, dt) {
    var CS = st.CS, R = CS * 0.41, i, x, y, f, q, z;
    while (st.ev.length) event(st.ev.shift(), st);
    for (i = 0; i <= N; i++) { line.add(st.GX + 4 * CS, st.GY + i * CS, 0, { sx: N * CS, sy: 1.6, sz: 0.8 }); line.add(st.GX + i * CS, st.GY + 4 * CS, 0, { sx: 1.6, sy: N * CS, sz: 0.8 }); }
    [[2, 2], [6, 2], [2, 6], [6, 6]].forEach(function (p) { stud.add(st.GX + p[0] * CS, st.GY + p[1] * CS, 0, { sx: 5, sy: 5, sz: 1 }); });
    for (i = 0; i < st.legal.length; i++) { q = st.legal[i].i; z = 0.5 + 0.5 * Math.sin(K.time * 3.2 + (q % N) * 0.6 + q * 0.07); mark.add(st.GX + (q % N + 0.5) * CS, st.GY + (Math.floor(q / N) + 0.5) * CS, 0.6, CS * (0.36 + 0.05 * z), CS * (0.36 + 0.05 * z), '#ffedbe', 0.97); }
    if (st.bd) for (i = 0; i < 64; i++) {
      var v = st.bd[i]; if (!v) continue; x = st.GX + (i % N + 0.5) * CS; y = st.GY + (Math.floor(i / N) + 0.5) * CS; f = st.flips[i]; z = 0; var th = v === 1 ? 0 : Math.PI, ax = 0;
      if (st.last === i && st.placeT < 1) { q = 1 - st.placeT; z = q * q * 120; ax = 0.6; th += q * 0.5; }
      if (f != null) { var lx = st.last % N, ly = Math.floor(st.last / N), k = A.clamp(f / 0.42, 0, 1), e = k * k * (3 - 2 * k); ax = Math.atan2(-(Math.floor(i / N) - ly), i % N - lx) + Math.PI / 2; th += (1 - e) * Math.PI; z = Math.sin(Math.PI * k) * CS * 0.95; }
      if (st.wave > 0) z += 0;
      if (hop[i] > 0) { hop[i] -= dt; if (hop[i] < 0.4) z += Math.sin(hop[i] / 0.4 * Math.PI) * 34; if (hop[i] < 0) hop[i] = 0; }
      discs.add(x, y, R * H * 0.5 + z, { s: R, th: th || 0.0001, ax: ax });
      if (!X.soft || z > 5) K.shade.add(x + 4 + z * 0.3, y + 5 + z * 0.35, 0.9, R * 2.7, R * 2.7, '#06180e', X.soft ? 0.3 : 0.6);
    }
    // 개수 홈
    for (i = 0; i < 64; i++) {
      var who = i < st.n1 ? 1 : 63 - i < st.n2 ? 2 : 0; tr[i] = (tr[i] || 0) + ((who ? 1 : 0) - (tr[i] || 0)) * Math.min(1, dt * 9); if (tr[i] < 0.03) continue; if (who) tr['w' + i] = who;
      var p = -240 + (i + 0.5) * 7.5, w = tr['w' + i]; z = -12 + (1 - tr[i]) * 40;
var pc = w === 1 ? '#1b1c22' : '#f3ead7'; if (st.land) pip.add(728, st.GY + 4 * CS - p * 1.14, z, { sx: 7.2 * tr[i], sy: 13 * tr[i], sz: 13 * tr[i], rz: Math.PI / 2, c: pc }); else pip.add(270 + p, 801, z, { sx: 6.2 * tr[i], sy: 12 * tr[i], sz: 12 * tr[i], c: pc });
    }
  }
  function event(e, st) {
    var x = st.GX + (e.i % N + 0.5) * st.CS, y = st.GY + (Math.floor(e.i / N) + 0.5) * st.CS, i;
    if (e.k === 'put') {
      K.burst(x, y, 4, '#bfe0c8', 5, 'puff', { spd: 100, up: 16, size: st.CS * 0.55, life: 0.45, o: 0.35 }); K.kick(0, 40 + e.n * 22, -90 - e.n * 45);
      if (e.n >= 5) K.ring(x, y, 6, '#ffe2a0', st.CS * Math.min(4, e.n * 0.5), 0.55, 0.7);
      if (e.corner) { K.burst(x, y, 24, ['#ffd45e', '#fff2c0'], 18, 'star', { spd: 210, up: 200, size: 34, life: 0.8 }); K.burst(x, y, 20, ['#d9b25e', '#f3ead7'], 10, 'chunk', { spd: 200, up: 300, size: 8, life: 0.9 }); }
    } else if (e.k === 'end') { for (i = 0; i < 64; i++) hop[i] = 0.4 + (i % N + Math.floor(i / N)) * 0.07; if (e.win) for (i = 0; i < 4; i++) K.burst(st.GX + st.CS * (1 + i * 2), st.GY + st.CS * 4, 80, ['#d9b25e', '#f3ead7', '#2f7a52', '#a83a2c'], 24, 'conf', { spd: 330, up: 700, size: 14, life: 2.2 }); K.kick(0, 500, -700); }
    else if (e.k === 'new') { for (i = 0; i < 64; i++) hop[i] = 0; }
  }
  return K.scene(draw);
});
