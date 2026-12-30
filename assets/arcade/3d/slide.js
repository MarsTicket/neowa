/* 숫자 밀기 3D 장면: 놋쇠 장식이 달린 나무 퍼즐 상자. 규칙은 docs/tools/games/slide.js. 조각 윗면이 z = 0 입니다. */
Arcade.G3D.define('slide', function (X) {
  'use strict';
  var A = Arcade, K = A.TableKit(X, { eye: [0.5, 1.04, 1.25], sky: 0xf4f8ff, ground: 0x5a4a3a, key: 0xffe8c2, keyI: 2.0, hemi: 1.2, dir: [-0.75, 0.7, 1.05], envTop: '#e8eef8', envLow: '#6a4a30', shades: 60 }), T = X.THREE;
  /* 짙은 청록 양탄자와 무늬 */
  K.floor(K.mat({ s: K.paint(512, function (u, v) { var a = Math.abs((u * 6) % 1 - 0.5), b = Math.abs((v * 6) % 1 - 0.5), d = a + b, n = K.fbm(u, v, 90, 90, 2, 3), w = 0.5 + 0.5 * Math.sin(v * 512 * 0.8), t = d < 0.16 ? 2 : Math.abs(d - 0.44) < 0.04 ? 1 : 0, c = t === 2 ? [206, 160, 92] : t === 1 ? [150, 180, 160] : [62, 104, 98], k = 0.78 + n * 0.3 + w * 0.08; return [c[0] * k, c[1] * k, c[2] * k, n * 0.6 + w * 0.4]; }), r: 0.95, env: 0.08, bump: 1.6 }), -58, 420);
  var walnut = K.mat({ s: K.surf.wood({ a: '#8f5630', b: '#57301a', rings: 6, seed: 9 }), r: 0.36, env: 0.65, bump: 0.7 }), dark = K.mat({ s: K.surf.wood({ a: '#4f2d18', b: '#36200f', rings: 4, seed: 71 }), r: 0.8, env: 0.2 }), brassM = K.mat({ color: 0xe2ae4e, r: 0.26, m: 0.85, env: 1.3 });
  var box = null, sets = {}, frameP;
  function set(n, V) { // 칸 수마다 조각 그림을 따로 만듦
    if (sets[n]) return sets[n]; var px = n === 3 ? 320 : 256;
    var mt = K.atlasMat(n, px, function (x, i, q) { if (i >= n * n - 1) return; x.save(); x.scale(q * n, q * n); x.translate(-(i % n) / n, -Math.floor(i / n) / n); V.pic(x); x.restore(); for (var j = 0; j < 26; j++) { x.fillStyle = 'rgba(90,50,20,' + (0.03 + K.rnd(j + i * 40) * 0.05) + ')'; x.fillRect(0, K.rnd(j * 3 + i * 40) * q, q, 1 + K.rnd(j + 9) * 2); } V.numberOn(x, i + 1, q / 2, q / 2, q); }, { r: 0.42, env: 0.45 });
    return sets[n] = K.pool(K.tile(97, 97, 30, 6, 3), mt, n * n, { atlas: n });
  }
  frameP = K.pool(K.merge([[K.rbox(97, 5.5, 8, 2, 1), '#fff', 0, 45.5, 0], [K.rbox(97, 5.5, 8, 2, 1), '#fff', 0, -45.5, 0], [K.rbox(5.5, 97, 8, 2, 1), '#fff', 45.5, 0, 0], [K.rbox(5.5, 97, 8, 2, 1), '#fff', -45.5, 0, 0]]), brassM, 25, { cast: false });
  /* 옆에 놓인 열쇠와 안경 */
  var key = K.mesh(K.merge([[new T.TorusGeometry(17, 4.5, 12, 28), '#fff', 0, 34, 0], [new T.CylinderGeometry(3.6, 3.6, 62, 12), '#fff', 0, -12, 0], [K.rbox(17, 6, 6, 2, 1), '#fff', 9, -36, 0], [K.rbox(12, 6, 6, 2, 1), '#fff', 7, -24, 0], [new T.TorusGeometry(6, 2, 8, 18), '#fff', 0, 18, 0]]), brassM, 0, 0, -52, { cast: true });
  var lens = K.mesh(K.merge([[new T.TorusGeometry(40, 5, 14, 48), '#d9a548'], [new T.CylinderGeometry(6.5, 8, 74, 16), '#5a2c18', 0, -84, 0], [new T.CylinderGeometry(7.5, 7.5, 12, 16), '#d9a548', 0, -50, 0]]), K.mat({ vertexColors: true, r: 0.3, m: 0.4, env: 1 }), 0, 0, -48, { cast: true });
  K.gobo('window', 0.1, 0x20140a, 0.8);

  var born = 0, lit = {}, tip = { x: 0, y: 0, vx: 0, vy: 0 }, win = 0;
  K.layout(function (st) {
    var L = st.N * st.CS, cx = st.GX + L / 2, cy = st.GY + L / 2, l = st.land; if (box) { X.scene.remove(box); box.traverse(function (o) { if (o.geometry && o.geometry !== dome) o.geometry.dispose(); }); } box = new T.Group(); box.position.set(cx, -cy, 0); X.scene.add(box);
    function bar(w, h, x, y) { var g = K.rbox(w, h, 62, 8, 3), u = g.attributes.uv, p = g.attributes.position; for (var i = 0; i < u.count; i++) { var a = p.getX(i), b = p.getY(i) + p.getZ(i); u.setXY(i, (w > h ? a : b) / 260 + x * 0.003, (w > h ? b : a) / 260 + y * 0.003); } K.mesh(g, walnut, x, -y, -25, { cast: true, to: box }); }
    var o = L / 2 + 10; bar(L + 38, 18, 0, o); bar(L + 38, 18, 0, -o); bar(18, L + 6, o, 0); bar(18, L + 6, -o, 0); K.mesh(new T.PlaneGeometry(L + 8, L + 8), dark, 0, 0, -31, { to: box });
    var B = []; [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (c) { B.push([K.rbox(38, 21, 4, 2, 1), '#fff', c[0] * (o - 9), c[1] * o, 7.2], [K.rbox(21, 38, 4, 2, 1), '#fff', c[0] * o, c[1] * (o - 9), 7.2], [dome, '#fff', c[0] * o, c[1] * o, 8], [dome, '#fff', c[0] * (o - 21), c[1] * o, 8, 0, 0, 0, 0.7], [dome, '#fff', c[0] * o, c[1] * (o - 21), 8, 0, 0, 0, 0.7]); }); K.mesh(K.merge(B), brassM, 0, 0, 0, { to: box });
    key.position.set(l ? 768 : 96, l ? -520 : -880, -52); key.rotation.z = l ? 0.3 : 1.25; lens.position.set(l ? 770 : 428, l ? -180 : -876, -48); lens.rotation.z = l ? 0.15 : 0.9; lens.scale.setScalar(l ? 0.62 : 0.72);
  });
  var dome = new T.SphereGeometry(5, 14, 8).scale(1, 1, 0.6);
  function draw(st, dt) {
    while (st.ev.length) event(st.ev.shift(), st);
    var N = st.N, CS = st.CS, k = CS / 100, P = set(N, st); born += dt; if (win > 0) win += dt; if (!st.tiles) return;
    st.tiles.forEach(function (v, i) {
      if (!v) return; var x = i % N, y = Math.floor(i / N), a = st.anim[v], z = 0, b = born - (x + y) * 0.05, rx = 0, mv = 0; if (b < 0) return;
      if (a) { var e = 1 - Math.pow(1 - Math.min(1, a.t), 3); mv = 1 - e; x = A.lerp(a.from % N, x, e); y = A.lerp(Math.floor(a.from / N), y, e); }
      if (b < 0.4) { var t = 1 - b / 0.4; z = t * t * 260; rx = t * 0.9; }
      var ok = v === i + 1; lit[v] = A.clamp((lit[v] || 0) + (ok && !a ? dt * 5 : -dt * 8), 0, 1);
      if (win > 0) z += Math.max(0, Math.sin(win * 6.5 - (i % N + Math.floor(i / N)) * 0.55)) * 40 * Math.max(0, 1 - win / 2.2);
      var px = st.GX + (x + 0.5) * CS, py = st.GY + (y + 0.5) * CS, pop = lit[v] > 0 && lit[v] < 1 ? Math.sin(lit[v] * Math.PI) * 9 : 0;
      P.add(px, py, z + pop - 15 * k, { s: k, rx: rx, t: v - 1, c: ok ? '#fffdf4' : '#f1e4d0' });
      if (lit[v] > 0.05) frameP.add(px, py, z + pop - 4 * k + (lit[v] - 1) * 12 + 1.6, { s: k, rx: rx });
    });
    // 밀 때 상자가 살짝 밀림
    tip.vx += (-tip.x * 260 - tip.vx * 17) * Math.min(0.03, dt); tip.vy += (-tip.y * 260 - tip.vy * 17) * Math.min(0.03, dt); tip.x += tip.vx * dt; tip.y += tip.vy * dt; if (Math.abs(tip.vx) + Math.abs(tip.vy) > 1) K.kick(-tip.x * dt * 200, tip.y * dt * 200, 0);
  }
  function event(e, st) {
    var N = st.N, CS = st.CS, x, y;
    if (e.k === 'new') { born = 0; lit = {}; win = 0; }
    else if (e.k === 'push') { var hz = Math.abs(e.step) === 1; if (hz) tip.vx += e.step * 14 * e.n; else tip.vy += Math.sign(e.step) * 14 * e.n; }
    else if (e.k === 'right') { x = st.GX + (e.i % N + 0.5) * CS; y = st.GY + (Math.floor(e.i / N) + 0.5) * CS; K.burst(x, y, 12, ['#ffe08a', '#fff4d0'], 9, 'star', { spd: CS * 1.9, up: 60, size: 20, life: 0.55 }); K.ring(x, y, 6, '#ffdf90', CS * 0.75, 0.4, 0.6); }
    else if (e.k === 'win') { win = 0.001; K.kick(0, 240, -560); for (var i = 0; i < 4; i++) K.burst(st.GX + N * CS * (0.15 + i * 0.23), st.GY + N * CS / 2, 50, ['#e7b04a', '#fff0c8', '#c2683a', '#5f9a8c'], 24, 'conf', { spd: 420, up: 480, size: 15, life: 2.2 }); }
  }
  return K.scene(draw);
});
