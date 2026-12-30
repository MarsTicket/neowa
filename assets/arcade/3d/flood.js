/* 색 채우기 3D 장면: 화가의 작업대. 도자기 타일 판에 물감이 번져 나갑니다. 규칙은 docs/tools/games/flood.js. 타일 윗면이 z = 0 쯤입니다. */
Arcade.G3D.define('flood', function (X) {
  'use strict';
  var A = Arcade, K = A.TableKit(X, { eye: [0.5, 1.0, 1.35], sky: 0xffffff, ground: 0xa08c70, key: 0xfff3e0, keyI: 1.55, hemi: 1.38, dir: [-0.7, 0.75, 1.3], envTop: '#ffffff', envLow: '#a89474', shades: 60 }), T = X.THREE, Q = [], i0;
  /* 물감이 튄 작업대 */
  K.floor(K.mat({ s: K.surf.wood({ a: '#ecd9b8', b: '#d0b386', planks: 3, rings: 5, seed: 12 }), r: 0.7, env: 0.25, bump: 0.8 }), -26, 460);
  var splat = K.cards(K.draw(128, 128, function (x) { x.fillStyle = '#fff'; for (var i = 0; i < 26; i++) { var a = K.rnd(i) * 6.283, d = i < 9 ? K.rnd(i + 40) * 22 : 24 + K.rnd(i + 40) * 34, r = i < 9 ? 14 + K.rnd(i + 80) * 8 : 1.5 + K.rnd(i + 80) * 5; x.beginPath(); x.arc(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, r, 0, 7); x.fill(); } }), 40, { order: 1 });
  /* 타일: 색은 물체마다, 무늬는 조금 어둡게 */
  var tile = null, liquid, frame = null, base = null, frM = K.mat({ s: K.surf.wood({ a: '#b98252', b: '#82532c', rings: 6, seed: 44 }), r: 0.5, env: 0.4 }), whM = K.mat({ color: 0xf6efe0, r: 0.6, env: 0.4 });
  function build(V) {
    function pic(x, n, q) { x.fillStyle = '#fff'; x.fillRect(0, 0, q, q); if (n < 6) { x.fillStyle = V.DARK[n]; x.globalAlpha = 0.5; var c = new T.Color(V.DARK[n]), b = new T.Color(V.COLS[n]); x.fillStyle = 'rgb(' + [c.r / b.r, c.g / b.g, c.b / b.b].map(function (v) { return Math.round(255 * Math.pow(Math.min(1, v), 1 / 2.2)); }) + ')'; V.mark(x, n, q / 2, q / 2, q * 0.2); } }
    tile = K.pool(K.tile(96, 96, 26, 13, 3), K.atlasMat(3, 128, pic, { r: 0.26, env: 0.55 }), 324, { atlas: 3 });
    liquid = K.pool(K.tile(100, 100, 26, 3, 1), K.atlasMat(3, 128, pic, { r: 0.12, env: 0.8 }), 324, { atlas: 3 });
  }
  /* 물감 그릇과 붓 */
  var pot = K.pool(K.lathe([[0, -26], [28, -26], [35, -14], [38, 8], [37, 20], [33, 21], [31, 14], [0, 8]], 40), K.mat({ color: 0xfaf4e6, r: 0.3, env: 0.7 }), 6), paint = K.pool(new T.CircleGeometry(1, 40), K.mat({ r: 0.12, env: 0.9 }), 6), blob = K.pool(new T.SphereGeometry(1, 14, 10), K.mat({ r: 0.15, env: 0.9 }), 60);
  var brush = K.mesh(K.merge([[new T.CylinderGeometry(4, 5.5, 130, 14), '#c9573f', 0, 40, 0], [new T.CylinderGeometry(6, 6, 26, 14), '#d9c06a', 0, -36, 0], [new T.SphereGeometry(1, 16, 12), '#5a3a26', 0, -62, 0, 0, 0, 0, 7.5, 20, 6]]), K.mat({ vertexColors: true, r: 0.4, env: 0.6 }), 0, 0, -18, { cast: true });
  K.gobo('window', 0.08, 0x3a2410, 0.6);

  var shown = [], wait = [], hop = [], born = 0, pots = [0, 0, 0, 0, 0, 0], win = 0, sad = 0;
  K.layout(function (st) {
    var L = st.N * st.CS, cx = st.GX + L / 2, cy = st.GY + L / 2, g, u, p, i, l = st.land;
    [frame, base].forEach(function (m) { if (m) { X.scene.remove(m); m.geometry.dispose(); } });
    function bar(w, h) { g = K.rbox(w, h, 34, 6, 2); u = g.attributes.uv; p = g.attributes.position; for (i = 0; i < u.count; i++) { var a = p.getX(i), b = p.getY(i) + p.getZ(i); u.setXY(i, (w > h ? a : b) / 300, (w > h ? b : a) / 300); } return g; }
    frame = K.mesh(K.merge([[bar(L + 26, 13), '#fff', 0, L / 2 + 8, -10], [bar(L + 26, 13), '#fff', 0, -L / 2 - 8, -10], [bar(13, L + 6), '#fff', L / 2 + 8, 0, -10], [bar(13, L + 6), '#fff', -L / 2 - 8, 0, -10]]), frM, cx, cy, 0, { cast: true });
    base = K.mesh(new T.BoxGeometry(L + 6, L + 6, 6), whM, cx, cy, -23);
    brush.position.set(l ? 28 : 500, l ? -360 : -912, -18); brush.rotation.z = l ? 0.1 : 1.1; brush.visible = true; Q = [];
    for (i = 0; i < 22; i++) Q.push({ x: l ? (i % 2 ? K.rnd(i) * 46 : X.W - K.rnd(i) * 46) : K.rnd(i) * X.W, y: l ? K.rnd(i + 50) * X.H : (i % 3 ? 730 + K.rnd(i + 50) * 230 : 96 + K.rnd(i + 50) * 40), s: 26 + K.rnd(i + 90) * 46, c: i % 6, r: K.rnd(i + 7) * 6 });
  });
  function draw(st, dt) {
    if (!tile) build(st); born += dt;
    while (st.ev.length) event(st.ev.shift(), st);
    var N = st.N, CS = st.CS, k = CS / 100, i, t, q, C = st.COLS; if (!st.grid) return;
    Q.forEach(function (s) { splat.add(s.x, s.y, -25.4, s.s, s.s, C[s.c], 0.75, s.r); });
    sad = Math.max(0, sad - dt); if (win > 0) win += dt;
    for (i = 0; i < N * N; i++) {
      if (shown[i] == null) shown[i] = st.grid[i]; if (wait[i] != null) { wait[i] -= dt; if (wait[i] <= 0) { wait[i] = null; shown[i] = st.grid[i]; hop[i] = 1; } }
      var x = i % N, y = Math.floor(i / N), px = st.GX + (x + 0.5) * CS, py = st.GY + (y + 0.5) * CS, inR = st.region[i] != null && wait[i] == null, z = 0, b = born - (x + y) * 0.022, rx = 0; if (b < 0) continue;
      if (b < 0.35) { t = 1 - b / 0.35; z += t * t * 170; rx = t * 1.2; } if (hop[i] > 0) { hop[i] = Math.max(0, hop[i] - dt * 3.4); z += Math.sin(hop[i] * Math.PI) * (12 + 26 * k); }
      if (inR) z += 3 + Math.sin(K.time * 2.6 - (x + y) * 0.55) * 1.6; if (win > 0) z += Math.max(0, Math.sin(win * 7 - (x + y) * 0.35)) * 26 * Math.max(0, 1 - win / 2.4); if (sad > 0) z -= 5 * sad;
      (inR ? liquid : tile).add(px, py, z - 13, { sx: k, sy: k, rx: rx, c: C[shown[i]], t: shown[i] });
    }
    if (!st.land) for (i = 0; i < 6; i++) { var cur = st.cur === i, pz = pots[i]; pots[i] = Math.max(0, pots[i] - dt * 3); q = 65 + i * 82; var dy = Math.sin(pz * Math.PI) * 14, s = cur ? 0.86 : 1; pot.add(q, 795, dy, { s: s, rz: pz * 0.4 }); paint.add(q, 795, dy + 13 + Math.sin(K.time * 2 + i), { s: 31 * s, c: cur ? '#d8cdb8' : C[i] }); }
    for (i = drops.length - 1; i >= 0; i--) { q = drops[i]; q.t += dt; if (q.t >= q.d) { drops.splice(i, 1); if (q.hit) { K.burst(q.x1, q.y1, 10, q.c, 10, 'puff', { spd: 170, up: 60, size: 26, life: 0.4, o: 0.6 }); K.ring(q.x1, q.y1, 8, q.c, 70, 0.4, 0.8); } continue; } if (q.t < 0) continue; t = q.t / q.d; blob.add(q.x0 + (q.x1 - q.x0) * t, q.y0 + (q.y1 - q.y0) * t, 20 + Math.sin(t * Math.PI) * q.h, { s: q.s, c: q.c }); }
  }
  var drops = [];
  function event(e, st) {
    var i, r, C = st.COLS;
    if (e.k === 'new') { born = 0; shown = []; wait = []; hop = []; win = 0; }
    else if (e.k === 'pick') {
      pots[e.c] = 1; for (i = 0; i < st.N * st.N; i++) if (st.region[i] != null) wait[i] = 0.1 + (e.old[i] != null ? e.old[i] * 0.02 : st.region[i] * 0.02 + 0.08);
      var x1 = st.GX + st.CS / 2, y1 = st.GY + st.CS / 2; for (i = 0; i < 7; i++) drops.push({ x0: st.land ? X.W + 20 : 65 + e.c * 82, y0: st.land ? X.H / 2 : 795, x1: x1 + A.rand(-8, 8), y1: y1 + A.rand(-8, 8), h: 190 + i * 14, t: -i * 0.014, d: 0.16, s: 9 - i * 0.8, c: C[e.c], hit: i === 0 });
      K.kick(0, 40, -90);
    } else if (e.k === 'win') { win = 0.001; K.kick(0, 220, -520); for (i = 0; i < 4; i++) K.burst(st.GX + st.N * st.CS * (0.15 + i * 0.23), st.GY + st.N * st.CS * 0.5, 40, C, 24, 'conf', { spd: 420, up: 480, size: 15, life: 2.2 }); for (i = 0; i < 3; i++) K.burst(st.GX + st.N * st.CS * (0.25 + i * 0.25), st.GY + st.N * st.CS * 0.5, 30, C[e.c], 12, 'chunk', { spd: 260, up: 460, size: 12, life: 1 }); }
    else if (e.k === 'fail') { sad = 1.4; K.kick(420, 0, 0); }
  }
  return K.scene(draw);
});
