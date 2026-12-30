/* 다른 색 찾기 3D 장면: 도자기 공방의 타일판과 카멜레온. 규칙은 docs/tools/games/oddcolor.js. 작업대가 z = 0 입니다.
   타일 색 면은 빛을 받지 않는 재질이고 모든 칸에 똑같은 광택만 얹으므로, 색 차이는 규칙이 정한 그대로입니다. */
Arcade.G3D.define('oddcolor', function (X) {
  'use strict';
  var A = Arcade, K = A.TableKit(X, { eye: [0.5, 0.95, 1.35], sky: 0xffffff, ground: 0xb8ab98, key: 0xfff6e6, keyI: 1.6, hemi: 1.35, dir: [-0.6, 0.7, 1.1], envTop: '#ffffff', envLow: '#a59a88', shades: 60 }), T = X.THREE, P2 = Math.PI / 2;
  K.floor(K.mat({ s: K.surf.stone({ a: '#e6dfd2', b: '#d2c8b7', seed: 12 }), r: 0.85, env: 0.2, bump: 0.5 }), 0, 420);
  var tray = K.pool(K.rbox(100, 100, 12, 3, 2), K.mat({ s: K.surf.wood({ a: '#8a7c6a', b: '#6a5e4f', rings: 4, seed: 9 }), r: 0.6, env: 0.3 }), 2);
  function sq(r) { var s = new T.Shape(), w = 0.5; s.moveTo(-w + r, -w); s.lineTo(w - r, -w); s.quadraticCurveTo(w, -w, w, -w + r); s.lineTo(w, w - r); s.quadraticCurveTo(w, w, w - r, w); s.lineTo(-w + r, w); s.quadraticCurveTo(-w, w, -w, w - r); s.lineTo(-w, -w + r); s.quadraticCurveTo(-w, -w, -w + r, -w); return new T.ShapeGeometry(s, 10); }
  var rim = K.pool(K.rbox(100, 100, 18, 15, 3), K.mat({ color: 0xfaf6ee, r: 0.22, env: 0.9 }), 130), face = K.pool(sq(0.14), K.flat({}), 130, { cast: false, recv: false });
  // 모든 타일에 똑같이 얹는 유약 광택
  var gloss = K.cards(K.draw(128, 128, function (x) { var g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(0.3, 'rgba(255,255,255,0)'); x.strokeStyle = g; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.moveTo(20, 40); x.quadraticCurveTo(20, 18, 42, 18); x.lineTo(108, 18); x.stroke(); }), 130, { order: 12 }), glow = K.cards(K.softTex, 6, { order: 22, add: true });
  /* 카멜레온: 옆모습 */
  function curl() { var P = [], i; for (i = 0; i <= 40; i++) { var u = i / 40, a = -0.5 + u * 8.4, r = 23 * (1 - u * 0.82); P.push(new T.Vector3(-66 - Math.cos(a) * r * 0.9 + 6, -8 + Math.sin(a) * r - 6 + u * 0, 10)); } P.unshift(new T.Vector3(-34, 2, 10)); return new T.TubeGeometry(new T.CatmullRomCurve3(P), 70, 5.4, 10); }
  function sph(x, y, z, a, b, d, rz) { return [new T.SphereGeometry(1, 22, 16), '#ffffff', x, y, z, 0, 0, rz || 0, a, b, d]; }
  var bodyG = K.merge([sph(-4, 6, 14, 44, 25, 16), sph(38, 16, 15, 24, 19, 15, -0.15), [new T.ConeGeometry(15, 30, 16), '#f0f0e6', 26, 36, 13, 0, 0, 0.75, 1, 1, 0.7], sph(54, 10, 15, 13, 9, 11, -0.1), [curl(), '#f4f4ea', 0, 0, 0], [new T.CapsuleGeometry(5.4, 20, 5, 12), '#eeeee4', 18, -18, 22, 0, 0, 0.25], [new T.CapsuleGeometry(5.4, 20, 5, 12), '#eeeee4', -24, -18, 22, 0, 0, -0.25], [new T.CapsuleGeometry(5, 18, 5, 12), '#c8c8bc', 6, -18, 6, 0, 0, -0.2], [new T.CapsuleGeometry(5, 18, 5, 12), '#c8c8bc', -12, -18, 6, 0, 0, 0.2]]);
  var cham = K.pool(bodyG, K.mat({ vertexColors: true, r: 0.55, env: 0.4 }), 2), stripe = K.pool(new T.CapsuleGeometry(2.6, 24, 4, 10), K.mat({ r: 0.6, env: 0.3 }), 8), eye = K.pool(K.merge([[new T.ConeGeometry(11, 12, 20).rotateX(P2), '#f7efd6', 0, 0, 0], [new T.SphereGeometry(7.4, 16, 12), '#fffaf0', 0, 0, 5]]), K.mat({ vertexColors: true, r: 0.4, env: 0.5 }), 2), pup = K.pool(new T.SphereGeometry(3.6, 12, 10), K.mat({ color: 0x231a12, r: 0.2, env: 1 }), 2);
  var log = K.pool(K.merge([[new T.CylinderGeometry(11, 13, 190, 18).rotateZ(P2), '#a87b4e', 0, 0, 12], [new T.CylinderGeometry(9.5, 9.5, 191, 18).rotateZ(P2), '#e6c491', 0, 0, 12], [new T.CapsuleGeometry(6, 26, 5, 12).rotateZ(-0.7), '#a87b4e', -66, 14, 12], [new T.SphereGeometry(1, 14, 10), '#7fae5e', -80, 32, 16, 0, 0, 0.6, 18, 8, 3], [new T.SphereGeometry(1, 14, 10), '#93c06c', -56, 36, 18, 0, 0, -0.5, 16, 7, 3]]), K.mat({ vertexColors: true, r: 0.8, env: 0.25 }), 2);
  var tongue = K.pool(new T.CylinderGeometry(1, 1, 1, 12).rotateZ(P2), K.mat({ color: 0xf07f8c, r: 0.35, env: 0.5 }), 6), tip = K.pool(new T.SphereGeometry(1, 16, 12), K.mat({ color: 0xf0707f, r: 0.3, env: 0.5 }), 6);
  /* 공방 소품: 물감 접시와 붓 */
  var pot = K.pool(K.lathe([[0, 0], [24, 0], [28, 16], [27, 18], [24, 16], [21, 6], [0, 6]], 36), K.mat({ color: 0xfbf7ef, r: 0.25, env: 0.9 }), 6), ink = K.pool(K.disc(22, 2, 0.4, 30), K.mat({ r: 0.15, env: 1 }), 6), brush = K.pool(K.merge([[new T.CylinderGeometry(3.4, 2.4, 92, 12), '#c98a50', 0, -20, 6], [new T.CylinderGeometry(4.4, 4, 16, 12), '#b9bfc8', 0, 33, 6], [new T.SphereGeometry(1, 14, 10), '#6b5a48', 0, 50, 6, 0, 0, 0, 5, 15, 5]]), K.mat({ vertexColors: true, r: 0.5, env: 0.4 }), 3);
  K.gobo('leaf', 0.05, 0x2a2418, 0.5);
  var cc = new T.Color('#8fbf5a'), to = new T.Color('#8fbf5a'), dk = new T.Color(), G = [], got = [], gn = 0, look = [0, 0], oops = 0, hop = 0;
  function slot(st, k) { return st.land ? [78 + k % 17 * 36, 698] : [212 + k % 9 * 35, 800 + Math.floor(k % 27 / 9) * 36]; }
  function base(st) { return st.land ? [92, 36, 0.5] : [98, 858, 1]; }
  function draw(st, dt) {
    while (st.ev.length) event(st.ev.shift(), st);
    var t = K.time, i, q, x, y, e = Math.min(1, st.qT / 0.13), a = 0.82 + 0.18 * (1 - Math.pow(1 - e, 3)), b = base(st), cap = st.land ? 17 : 27; oops = Math.max(0, oops - dt); hop = Math.max(0, hop - dt * 2.2);
    tray.add(st.x0 + st.size / 2, st.y0 + st.size / 2, 1, { sx: (st.size + 30) / 100, sy: (st.size + 30) / 100 });
    function tile(x, y, z, s, c, o) { var w = s / 100; rim.add(x, y, z, Object.assign({ sx: w, sy: w, sz: Math.max(0.5, Math.min(1, w)) }, o)); var h = 9 * Math.max(0.5, Math.min(1, w)) + 0.7; face.add(x, y, z + h, Object.assign({ sx: s * 0.88, sy: s * 0.88, sz: 1, c: c }, o)); gloss.add(x, y, z + h + 0.5, s * 0.88, s * 0.88, '#ffffff', 1, o ? o.rz : 0); }
    for (i = 0; i < st.n * st.n; i++) { x = st.x0 + (i % st.n) * (st.cs + st.gap) + st.cs / 2; y = st.y0 + Math.floor(i / st.n) * (st.cs + st.gap) + st.cs / 2; if (i === st.shakeI) x += Math.sin(t * 60) * 5; tile(x, y, 12, st.cs * a, i === st.odd ? st.oddC : st.base); if (st.end && i === st.odd) glow.add(x, y, 30, st.cs * 2.4, st.cs * 2.4, '#ffe9a0', 0.45 + Math.sin(t * 12) * 0.2); }
    // 찾은 색 모음
    for (i = 0; i < cap; i++) { q = slot(st, i); if (got[i]) { got[i].t = Math.min(1, got[i].t + dt * 4); tile(q[0], q[1], 6, 30 * (1 + Math.sin(got[i].t * 3.14) * 0.35), got[i].c); } else rim.add(q[0], q[1], -2, { sx: 0.28, sy: 0.28, sz: 0.4, c: '#d6cbb8' }); }
    // 카멜레온
    cc.lerp(to, Math.min(1, dt * 5)); dk.copy(cc).multiplyScalar(0.72); var sc = b[2], hy = -Math.sin(hop * 3.14) * 12, sh = oops > 0 ? Math.sin(oops * 40) * 5 : 0, cx = b[0] + sh, cy = b[1] + hy + Math.sin(t * 2) * 0.8; if (!st.land) log.add(b[0], b[1] + 42, 0, {}); cham.add(cx, cy, 6, { s: sc, c: cc }); for (i = 0; i < 4; i++) stripe.add(cx + (-28 + i * 15) * sc, cy - 8 * sc, 6 + (24 - Math.abs(i - 1.6) * 2.4) * sc, { s: sc * (1 - Math.abs(i - 1.5) * 0.14), rz: 0.18, c: dk });
    var ex = cx + 42 * sc, ey = cy - 21 * sc, tx = X.W / 2, ty = X.H / 2; if (G.length) { tx = G[G.length - 1].x; ty = G[G.length - 1].y; } else { tx += Math.sin(t * 0.7) * 300; ty += Math.cos(t * 0.9) * 200; } q = Math.atan2(ty - ey, tx - ex); look[0] += (Math.cos(q) - look[0]) * Math.min(1, dt * 9); look[1] += (Math.sin(q) - look[1]) * Math.min(1, dt * 9); eye.add(ex, ey, 6 + 28 * sc, { s: sc }); pup.add(ex + look[0] * 4.4 * sc, ey + look[1] * 4.4 * sc, 6 + 38 * sc, { s: sc });
    var mx = cx + 66 * sc, my = cy - 9 * sc;
    // 혀로 타일을 가져옴
    for (i = G.length - 1; i >= 0; i--) { q = G[i]; q.t += dt; var gx, gy, z, u; if (q.t < 0.09) { u = q.t / 0.09; gx = mx + (q.x0 - mx) * u; gy = my + (q.y0 - my) * u; tile(q.x0, q.y0, 8 + 26 * sc, q.s, q.c); } else if (q.t < 0.34) { u = (q.t - 0.09) / 0.25; u = u * u; gx = q.x0 + (mx - q.x0) * u; gy = q.y0 + (my - q.y0) * u; tile(gx, gy, 10 + 30 * sc, q.s * (1 - u * 0.75) + 6, q.c, { rz: u * 3 }); } else { got[gn % cap] = { c: q.c, t: 0 }; gn++; to.set(q.c); hop = 1; K.burst(mx, my, 40, [q.c, '#fffaf0'], 12, 'star', { spd: 200, up: 160, size: 20 * Math.max(0.7, sc), life: 0.6 }); G.splice(i, 1); continue; }
      q.x = gx; q.y = gy; var dx = gx - mx, dy = gy - my, L = Math.hypot(dx, dy); tongue.add(mx + dx / 2, my + dy / 2, 18 + 30 * sc, { sx: L, sy: 5 * Math.max(0.6, sc), sz: 4, rz: Math.atan2(-dy, dx) }); tip.add(gx, gy, 24 + 30 * sc, { s: 12 * Math.max(0.7, sc) }); }
    if (!st.land) { [['#c65b3f', 52, 196], ['#3f7f9e', 488, 196]].forEach(function (p) { pot.add(p[1], p[2], 0, { s: 0.8 }); ink.add(p[1], p[2], 8, { s: 0.86, c: p[0] }); }); brush.add(512, 850, 0, { rz: 0.25, s: 0.9 }); }
    if (G.length || hop > 0 || oops > 0) K.dirty();
  }
  function event(e, st) {
    var q0;
    if (e.k === 'new') { G = []; got = []; gn = 0; to.set('#8fbf5a'); K.clearFx(); }
    else if (e.k === 'ok') { G.push({ x0: e.x, y0: e.y, x: e.x, y: e.y, s: e.s, c: e.c, t: 0 }); K.ring(e.x, e.y, 26, '#ffffff', e.s * 0.9, 0.3, 0.8); if (e.fast) K.burst(e.x, e.y, 34, ['#fff6dc', '#ffe07a', e.c], 14, 'star', { spd: 320, up: 180, size: 22, life: 0.55 }); if (e.lv % 5 === 0) { q0 = base(st); K.burst(q0[0] + 30, q0[1], 60, [e.c, '#fffaf0', '#ffe07a', '#c65b3f'], 26, 'conf', { spd: 260, up: 460, size: 13, life: 1.4 }); K.kick(0, 120, -240); } }
    else if (e.k === 'no') { oops = 0.4; K.kick(260, 0, 0); }
  }
  return K.scene(draw);
});
