/* 암산 레이스 3D 장면: 교실 책상 위의 칠판과 장난감 기차. 규칙은 docs/tools/games/math.js. 책상이 z = 0 입니다. */
Arcade.G3D.define('math', function (X) {
  'use strict';
  var A = Arcade, K = A.TableKit(X, { eye: [0.5, 1.08, 1.2], sky: 0xfffaf0, ground: 0xa07a50, key: 0xffefd2, keyI: 1.8, hemi: 1.3, dir: [-0.7, 0.65, 1.1], envTop: '#fff8ea', envLow: '#94704a', shades: 60 }), T = X.THREE, P2 = Math.PI / 2;
  K.floor(K.mat({ s: K.surf.wood({ a: '#efd6ad', b: '#d3ae7a', planks: 4, rings: 5, seed: 21 }), r: 0.55, env: 0.35, bump: 0.8 }), 0, 420);
  /* 칠판 */
  var board = null, frM = K.mat({ s: K.surf.wood({ a: '#b97c48', b: '#8a5429', rings: 5, seed: 8 }), r: 0.5, env: 0.4 }), chalk = K.mat({ s: K.paint(512, function (u, v) { var f = K.fbm(u, v, 5, 3, 4, 31), g = K.fbm(u, v, 3, 30, 2, 12), k = 0.86 + (f - 0.4) * 0.45 + (g - 0.5) * 0.12; return [52 * k + 6, 98 * k + 6, 80 * k + 6, f]; }), r: 0.92, env: 0.08 }), sticks = [];
  ['#ffffff', '#f6c7b8', '#fbe38f', '#b9dcf4'].forEach(function (c) { sticks.push(K.mesh(new T.CapsuleGeometry(4, 34, 4, 12).rotateZ(P2), K.mat({ color: c, r: 0.95, env: 0.1 }), 0, 0, 0, { cast: true })); }); var eraser = K.mesh(K.merge([[K.rbox(58, 22, 12, 4, 2), '#4f6f9e', 0, 0, 8], [K.rbox(58, 22, 8, 3, 1), '#e9e2d2', 0, 0, 0]]), K.mat({ vertexColors: true, r: 0.9, env: 0.15 }), 0, 0, 0, { cast: true });
  /* 기찻길과 기차 */
  var sleep = K.pool(K.rbox(9, 34, 5, 2, 1), K.mat({ color: 0x9a6a40, r: 0.8, env: 0.25 }), 60), rail = K.pool(new T.BoxGeometry(1, 3.4, 5), K.mat({ color: 0xb9bfc8, r: 0.35, m: 0.7, env: 1 }), 4), vm = K.mat({ vertexColors: true, r: 0.42, env: 0.5 });
  var W1 = function (x, y) { return [new T.CylinderGeometry(7, 7, 4, 18), '#3b3f49', x, y, 11]; }, engine = K.mesh(K.merge([[K.rbox(66, 30, 12, 4, 2), '#38405a', 0, 0, 16], [new T.CapsuleGeometry(13, 26, 6, 18).rotateZ(P2), '#d3492f', 10, 0, 30], [K.rbox(24, 32, 30, 4, 2), '#e9a53a', -20, 0, 36], [K.rbox(30, 38, 5, 2, 1), '#c23f28', -20, 0, 53], [K.lathe([[0, 0], [5, 0], [5, 14], [8, 20], [8, 23], [0, 23]], 18), '#38405a', 24, 0, 40], [new T.SphereGeometry(5, 14, 10), '#f4cf5a', 8, 0, 44], [new T.ConeGeometry(12, 14, 4).rotateZ(-P2), '#f4cf5a', 42, 0, 14], W1(-20, 16), W1(0, 16), W1(20, 16), W1(-20, -16), W1(0, -16), W1(20, -16)]), vm, 0, 0, 0, { cast: true });
  var car = K.pool(K.merge([[K.rbox(42, 30, 10, 3, 2), '#565d72', 0, 0, 16], [K.rbox(40, 32, 18, 4, 2), '#ffffff', 0, 0, 28], [new T.CylinderGeometry(6.4, 6.4, 4, 16), '#3b3f49', -11, 16, 10], [new T.CylinderGeometry(6.4, 6.4, 4, 16), '#3b3f49', 11, 16, 10], [new T.CylinderGeometry(6.4, 6.4, 4, 16), '#3b3f49', -11, -16, 10], [new T.CylinderGeometry(6.4, 6.4, 4, 16), '#3b3f49', 11, -16, 10]]), vm, 8), cargo = K.pool(new T.IcosahedronGeometry(1, 1), K.mat({ r: 0.6, env: 0.4 }), 40);
  var station = K.mesh(K.merge([[K.rbox(56, 26, 6, 3, 1), '#cdbb9c', 0, 0, 3], [K.rbox(44, 18, 26, 3, 1), '#f6ead2', 0, 2, 18], [K.rbox(56, 30, 8, 3, 1), '#3f7fae', 0, 1, 34], [K.disc(8, 4, 1, 20), '#ffffff', 0, -10, 36], [new T.CylinderGeometry(1.4, 1.4, 40, 8).rotateX(P2), '#8a5c34', 26, -4, 40], [new T.PlaneGeometry(20, 13), '#d3492f', 15, -4, 54]]), K.mat({ vertexColors: true, r: 0.7, env: 0.3, side: T.DoubleSide }), 0, 0, 0, { cast: true });
  var key = K.pool(K.rbox(100, 100, 28, 16, 3), K.mat({ s: K.surf.wood({ a: '#ffffff', b: '#e6dccb', rings: 3, seed: 14 }), r: 0.45, env: 0.4 }), 12);
  K.gobo('window', 0.08, 0x3a2410, 0.5);
  var pos = 0, vel = 0, press = {}, jolt = 0, puff = 0, pass = 0, cars = [0, 0, 0, 0, 0, 0];
  K.layout(function (st) {
    var b = st.board, w = b[2], h = b[3]; if (board) { X.scene.remove(board); board.children.forEach(function (m) { m.geometry.dispose(); }); } board = new T.Group(); X.scene.add(board); board.position.set(b[0] + w / 2, -(b[1] + h / 2), 0);
    function bar(a, c, x, y) { var g = K.rbox(a, c, 22, 5, 2), u = g.attributes.uv, p = g.attributes.position; for (var i = 0; i < u.count; i++) { var q = p.getX(i), r = p.getY(i) + p.getZ(i); u.setXY(i, (a > c ? q : r) / 260, (a > c ? r : q) / 260); } K.mesh(g, frM, x, -y, 8, { cast: true, to: board }); }
    K.mesh(K.rbox(w + 4, h + 4, 12, 3, 1), chalk, 0, 0, 1, { to: board }); bar(w + 22, 12, 0, h / 2 + 5); bar(w + 22, 12, 0, -h / 2 - 5); bar(12, h + 4, w / 2 + 5, 0); bar(12, h + 4, -w / 2 - 5, 0);
    var y = b[1] + h + 6; sticks.forEach(function (s, i) { s.position.set(b[0] + 40 + i * 48, -y, 23); s.rotation.z = (K.rnd(i + 3) - 0.5) * 0.12; }); eraser.position.set(b[0] + w - 60, -y, 24); var t = st.track; station.position.set(t[0] + t[2] - (st.land ? 40 : 48), -(t[1] + 6), 0); station.scale.setScalar(st.land ? 0.85 : 0.95);
  });
  function draw(st, dt) {
    while (st.ev.length) event(st.ev.shift(), st);
    var t = st.track, y = t[1] + t[3] - 24, i, q, goal = st.solved % 10 / 10, k = st.land ? 0.8 : 0.92, x0 = t[0] + 70, len = t[2] - 170;
    for (i = 0; i < t[2] / 20; i++) sleep.add(t[0] + 10 + i * 20, y, 2.5, { s: 1 }); rail.add(t[0] + t[2] / 2, y - 9, 6, { sx: t[2] }); rail.add(t[0] + t[2] / 2, y + 9, 6, { sx: t[2] });
    if (pass > 0) { pass -= dt * 1.15; if (pass < 0) pass = 0; } vel += ((goal - pos) * 60 - vel * 11) * Math.min(0.033, dt); pos += vel * Math.min(0.033, dt); jolt = Math.max(0, jolt - dt);
    var x = x0 + len * pos, wrap = t[2] + 330; if (pass > 0) { q = 1 - pass; x = q < 0.5 ? x0 + len + q * 2 * q * 2 * 460 : x0 - (1 - (q - 0.5) * 2) * (1 - (q - 0.5) * 2) * 460; }
    var mv = Math.abs(vel) > 0.01 || pass > 0, bob = mv ? Math.sin(K.time * 26) * 0.8 : 0, jx = jolt > 0 ? Math.sin(jolt * 50) * 7 * jolt / 0.4 : 0, clip = st.land ? t[0] + t[2] + 6 : 9999, lo = st.land ? t[0] - 10 : -9999; engine.visible = x < clip && x > lo; engine.position.set(x + jx, -y, bob); engine.scale.setScalar(k); if (mv || jolt > 0) K.dirty();
    puff -= dt * (mv ? 5 : 1); if (puff <= 0) { puff = 1; K.burst(x + 24 * k, y, 66 * k, '#ffffff', mv ? 3 : 1, 'puff', { spd: 26, up: 60, vx: -40, vy: -30, size: 24, life: 1, o: 0.75 }); }
    for (i = 0; i < 6; i++) { cars[i] += ((i < st.combo ? 1 : 0) - cars[i]) * Math.min(1, dt * 10); if (cars[i] < 0.05) continue; q = x - (54 + i * 46) * k + jx * (1 - i * 0.12) - (1 - cars[i]) * 20; if (q < lo - 40 || q > clip) continue; car.add(q, y, bob * (i % 2 ? 1 : -1) + (1 - cars[i]) * 60, { s: k * (0.4 + 0.6 * cars[i]), c: st.KC[i % 4] }); for (var j = 0; j < 5; j++) cargo.add(q + (j % 3 - 1) * 10 * k, y + (j > 2 ? 6 : -5) * k, (39 + (j % 2) * 3) * k + (1 - cars[i]) * 60, { s: 7 * k * cars[i], c: ['#e8604c', '#f4c542', '#5fae6a', '#4f8fd0', '#b07fd6'][(j + i) % 5] }); }
    st.keys.forEach(function (b, i) { var p = press[b.k] = Math.max(0, (press[b.k] || 0) - dt * 6); key.add(b.x + b.w / 2, b.y + b.h / 2, 2 - Math.sin(Math.min(1, p) * Math.PI) * 11, { sx: b.w / 100, sy: b.h / 100, sz: 1, c: b.k === 'del' ? '#d9c3a6' : st.KC[Math.floor(i / 3)] }); });
  }
  function event(e, st) {
    var b = st.board, t = st.track, cx = b[0] + b[2] / 2, ay = b[1] + b[3] * 0.7;
    if (e.k === 'new') { pos = vel = pass = 0; cars = [0, 0, 0, 0, 0, 0]; K.clearFx(); }
    else if (e.k === 'key') press[e.c] = 1;
    else if (e.k === 'ok') { K.burst(cx, ay, 12, ['#fbf8ea', '#ffe07a'], 8 + Math.min(12, e.n), 'star', { spd: 260, up: 90, size: 22, life: 0.5 }); vel += 0.6; if (e.solved % 10 === 0) { pass = 1; pos = 0; vel = 0; K.burst(t[0] + t[2] - 60, t[1] + 10, 50, ['#d3492f', '#f4cf5a', '#3f7fae', '#ffffff'], 40, 'conf', { spd: 360, up: 420, size: 14, life: 2 }); K.kick(0, 120, -260); } }
    else if (e.k === 'no') { jolt = 0.4; K.kick(240, 0, 0); K.burst(cx, ay, 12, '#fbf8ea', 8, 'puff', { spd: 140, up: 20, size: 34, life: 0.5, o: 0.35 }); }
  }
  return K.scene(draw);
});
