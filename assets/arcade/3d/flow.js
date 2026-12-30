/* 컬러 플로우 3D 장면: 나무 탁자 위의 자수 천과 털실. 규칙은 docs/tools/games/flow.js. 천 윗면이 z = 0 입니다. */
Arcade.G3D.define('flow', function (X) {
  'use strict';
  var A = Arcade, K = A.TableKit(X, { eye: [0.5, 1.0, 1.3], sky: 0xfffaf0, ground: 0x9a7c5c, key: 0xffeed2, keyI: 1.8, hemi: 1.4, dir: [-0.7, 0.7, 1.15], envTop: '#fff6e6', envLow: '#8a6a4a', shades: 160 }), T = X.THREE, P2 = Math.PI / 2;
  K.floor(K.mat({ s: K.surf.wood({ a: '#cf9f6c', b: '#a06f42', planks: 4, rings: 6, seed: 31 }), r: 0.55, env: 0.4, bump: 1 }), -14, 420);
  var linen = K.mat({ s: K.surf.cloth({ a: '#f7eedb', b: '#ddccaa', threads: 52 }), r: 0.95, env: 0.15, bump: 1.6 }), cloth = null;
  /* 털실: 꼬인 결 */
  var twist = K.draw(64, 64, function (x) { for (var j = 0; j < 64; j++) for (var i = 0; i < 64; i++) { var f = ((i + j * 2) / 32) % 1, h = Math.pow(Math.sin(f * Math.PI), 0.6), k = 178 + h * 77 - K.rnd(i * 7 + j * 31) * 16; x.fillStyle = 'rgb(' + [k, k, k].map(Math.round) + ')'; x.fillRect(i, j, 1, 1); } });
  twist.wrapS = twist.wrapT = T.RepeatWrapping; twist.repeat.set(2, 2);
  var yarnM = K.mat({ map: twist, bumpMap: twist, bump: 2.4, bumpLite: true, r: 0.95, env: 0.12 }), seg = K.pool(new T.CylinderGeometry(1, 1, 1, 14, 1, true).rotateZ(P2), yarnM, 90), joint = K.pool(new T.SphereGeometry(1, 16, 12), yarnM, 90);
  /* 털실 뭉치: 감긴 실 여러 겹 */
  var ball = (function () { var L = [[new T.SphereGeometry(0.93, 24, 18), '#e6e6e6']], i; for (i = 0; i < 17; i++) { var t = (i - 8) / 9, g = i % 3; L.push([new T.TorusGeometry(Math.sqrt(1 - t * t * 0.86) * 0.96, 0.085, 7, 40), i % 2 ? '#ffffff' : '#f2f2f2', g === 0 ? t * 0.7 : 0, g === 1 ? t * 0.7 : g === 2 ? t * 0.35 : 0, g === 2 ? t * 0.55 : 0, g === 1 ? P2 : g === 2 ? 0.7 : 0, g === 0 ? P2 : 0.25 * (i % 2), 0]); } return K.pool(K.merge(L), K.mat({ vertexColors: true, r: 0.92, env: 0.15 }), 18); })();
  var tint = K.cards(K.draw(64, 64, function (x) { x.fillStyle = '#fff'; A.rr(x, 3, 3, 58, 58, 10); x.fill(); }), 70, { order: 1 }), stitch = K.pool(K.rbox(1, 1, 1, 0.4, 1), K.mat({ color: 0xb9865a, r: 0.9, env: 0.1 }), 760, { cast: false });
  /* 잠자는 고양이 */
  var cat = new T.Group(), head, tail, catM = K.mat({ vertexColors: true, r: 0.92, env: 0.14 }), hearts = [], wake = 0; X.scene.add(cat);
  (function () {
    var s = function (r) { return new T.SphereGeometry(r, 26, 18); }, o = '#e79a4e', w = '#fff3e0', d = '#c4722c';
    K.mesh(K.merge([[s(1), o, 0, 0, 22, 0, 0, 0, 62, 46, 34], [s(1), o, 38, -8, 20, 0, 0, 0, 34, 36, 30], [s(1), w, -6, -34, 12, 0, 0, 0, 40, 14, 12], [s(1), d, -8, 22, 50, 0, 0, 0.3, 7, 18, 5], [s(1), d, 12, 24, 50, 0, 0, 0, 7, 19, 5], [s(1), d, 31, 18, 45, 0, 0, -0.3, 7, 17, 5]]), catM, 0, 0, 0, { cast: true, to: cat });
    head = K.mesh(K.merge([[s(1), o, 0, 0, 0, 0, 0, 0, 28, 25, 23], [new T.ConeGeometry(10, 17, 4), o, -16, 21, 4, 0, 0, 0.35], [new T.ConeGeometry(10, 17, 4), o, 16, 21, 4, 0, 0, -0.35], [new T.ConeGeometry(5.5, 10, 4), '#f6b9a4', -15.5, 20, 9, 0, 0, 0.35], [new T.ConeGeometry(5.5, 10, 4), '#f6b9a4', 15.5, 20, 9, 0, 0, -0.35], [s(1), w, 0, -10, 15, 0, 0, 0, 12, 8, 9], [s(1), '#e07a78', 0, -5, 24, 0, 0, 0, 3, 2.2, 2], [new T.TorusGeometry(5, 1.1, 6, 12, Math.PI), '#5a3418', -10, 1, 21, 0, 0, Math.PI], [new T.TorusGeometry(5, 1.1, 6, 12, Math.PI), '#5a3418', 10, 1, 21, 0, 0, Math.PI], [s(1), d, 0, 16, 16, 0, 0, 0, 3, 8, 5]]), catM, 0, 0, 0, { cast: true, to: cat }); head.position.set(-66, -20, 34); head.scale.setScalar(1.22);
    tail = K.mesh(K.merge([[new T.TorusGeometry(52, 9, 12, 30, 2.3), o, 0, 0, 0, 0, 0, 3.5], [s(10), w, Math.cos(5.8) * 52, Math.sin(5.8) * 52, 0]]), catM, 0, 0, 0, { cast: true, to: cat }); tail.position.set(14, 6, 12);
  })();
  var heartP = K.cards(K.draw(64, 64, function (x) { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(32, 56); x.bezierCurveTo(-8, 28, 12, 0, 32, 18); x.bezierCurveTo(52, 0, 72, 28, 32, 56); x.fill(); }), 12, { order: 40, depth: false });
  K.gobo('window', 0.1, 0x3a2410, 0.4);

  var grow = {}, wave = {}, hop = {}, born = 0;
  K.layout(function (st) {
    var w = st.N * st.CS + 24, cx = st.GX + st.N * st.CS / 2, cy = st.GY + st.N * st.CS / 2, l = st.land, g, u, p, i;
    if (cloth) { X.scene.remove(cloth); cloth.geometry.dispose(); } g = K.rbox(w, w, 14, 6, 2); u = g.attributes.uv; p = g.attributes.position; for (i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / 220, (p.getY(i) + p.getZ(i)) / 220);
    cloth = K.mesh(g, linen, cx, cy, -7, { cast: true }); cat.position.set(l ? 760 : 418, l ? -610 : -810, -14); cat.scale.setScalar(l ? 0.62 : 0.74); cat.rotation.z = l ? 1.2 : 0;
  });
  function draw(st, dt) {
    while (st.ev.length) event(st.ev.shift(), st);
    var N = st.N, CS = st.CS, i, c, q, t, e, R = CS * 0.17; born += dt; if (!st.paths) return;
    function px(q) { return st.GX + (q % N + 0.5) * CS; } function py(q) { return st.GY + (Math.floor(q / N) + 0.5) * CS; }
    for (i = 0; i <= N; i++) for (var j = 0; j < N * 3; j++) { t = (j + 0.5) * CS / 3; stitch.add(st.GX + t, st.GY + i * CS, 0.4, { sx: CS * 0.19, sy: 2.6, sz: 2 }); stitch.add(st.GX + i * CS, st.GY + t, 0.4, { sx: 2.6, sy: CS * 0.19, sz: 2 }); }
    for (c = 0; c < st.nCol; c++) {
      var col = st.COLS[c], p = st.paths[c], n = p ? p.length : 0; if (wave[c] != null) { wave[c] += dt; if (wave[c] > 1.2) wave[c] = null; }
      grow[c] = n < 2 ? 0 : Math.min(n - 1, Math.max(Math.min(grow[c] || 0, n - 1), n - 7) + dt * 26);
      for (i = 0; i < n; i++) {
        q = p[i]; tint.add(px(q), py(q), 0.3, CS * 0.98, CS * 0.98, col, 0.2); if (!i) continue; if (i - 1 > grow[c]) break;
        var a = p[i - 1], f = Math.min(1, grow[c] - i + 1), bz = function (k) { if (wave[c] == null) return 0; var d = wave[c] * 22 - k; return d > 0 && d < 5 ? Math.sin(d / 5 * Math.PI) * CS * 0.22 : 0; };
        var z0 = R + bz(i - 1), z1 = R + bz(i), ax = px(a), ay = py(a), bx = ax + (px(q) - ax) * f, by = ay + (py(q) - ay) * f, L = Math.hypot(bx - ax, by - ay), vert = Math.abs(by - ay) > Math.abs(bx - ax);
        if (L > 0.5) seg.add((ax + bx) / 2, (ay + by) / 2, (z0 + z1) / 2, vert ? { sx: L, sy: R, sz: R, rz: P2 } : { sx: L, sy: R, sz: R }); joint.add(bx, by, z1, { s: R * (f < 1 || i === n - 1 && st.drag === c ? 1.25 : 1), c: col });
        if (L > 0.5) lastColor(seg, col); if (!X.soft) K.shade.add((ax + bx) / 2 + 3, (ay + by) / 2 + 5, 0.5, vert ? CS * 0.6 : CS * 1.2, vert ? CS * 1.2 : CS * 0.6, '#3a2008', 0.4);
      }
      for (e = 0; e < 2; e++) { q = st.dots[c][e]; var id = c * 2 + e, hz = 0, b = born - 0.05 * id, s = CS * 0.32; if (b < 0) continue; if (b < 0.45) { t = b / 0.45; hz = Math.abs(Math.cos(t * 4.7)) * (1 - t) * 160; } if (hop[id] > 0) { hop[id] = Math.max(0, hop[id] - dt * 2.4); hz += Math.sin(hop[id] * Math.PI) * CS * 0.5; } if (st.win) hz += Math.abs(Math.sin(K.time * 6 + id)) * CS * 0.14;
        ball.add(px(q), py(q), s * 0.62 + hz, { s: s, rz: id * 1.3 + (hop[id] || 0) * 3, rx: (hop[id] || 0) * 2, c: col }); K.shade.add(px(q) + 3 + hz * 0.2, py(q) + 6 + hz * 0.25, 0.6, s * 3, s * 2.8, '#3a2008', X.soft ? 0.25 : 0.5); }
    }
    // 고양이: 숨 쉬기, 다 이으면 깨어나 하트
    wake = Math.max(0, wake - dt); var br = Math.sin(K.time * 1.7); cat.children[0].scale.set(1, 1, 1 + br * 0.03); head.position.z = 34 + br * 0.8 + (wake > 0 ? 12 * Math.min(1, wake) : 0); head.rotation.z = wake > 0 ? Math.sin(K.time * 9) * 0.18 * Math.min(1, wake) : 0.12; tail.rotation.z = Math.sin(K.time * (wake > 0 ? 7 : 0.9)) * (wake > 0 ? 0.2 : 0.05); K.dirty();
    for (i = hearts.length - 1; i >= 0; i--) { q = hearts[i]; q.t += dt; if (q.t > 1.6) { hearts.splice(i, 1); continue; } if (q.t < 0) continue; heartP.add(q.x + Math.sin(q.t * 5 + i) * 8, q.y - q.t * 70, 80, 26 * Math.min(1, q.t * 6), 26 * Math.min(1, q.t * 6), '#e8536b', Math.min(1, (1.6 - q.t) * 2)); }
  }
  function lastColor(p, c) { p.m.setColorAt(p.n - 1, K.color(c)); }
  function event(e, st) {
    if (e.k === 'new') { born = 0; grow = {}; wave = {}; hop = {}; }
    else if (e.k === 'done') { wave[e.c] = 0; hop[e.c * 2] = hop[e.c * 2 + 1] = 1; [0, 1].forEach(function (k) { var q = st.dots[e.c][k], x = st.GX + (q % st.N + 0.5) * st.CS, y = st.GY + (Math.floor(q / st.N) + 0.5) * st.CS; K.burst(x, y, 30, [st.COLS[e.c], '#fff6e0'], 8, 'star', { spd: 170, up: 100, size: 22, life: 0.6 }); K.ring(x, y, 3, st.COLS[e.c], st.CS * 0.8, 0.45, 0.6); }); }
    else if (e.k === 'win') { wake = 3; for (var i = 0; i < 6; i++) hearts.push({ x: cat.position.x - 40 + i * 12, y: -cat.position.y - 40, t: -i * 0.18 }); for (i = 0; i < st.nCol; i++) wave[i] = -i * 0.08; K.kick(0, 180, -460); for (i = 0; i < 3; i++) K.burst(X.W * (0.25 + i * 0.25), st.GY + st.N * st.CS / 2, 60, st.COLS, 26, 'conf', { spd: 420, up: 460, size: 14, life: 2 }); }
  }
  return K.scene(draw);
});
