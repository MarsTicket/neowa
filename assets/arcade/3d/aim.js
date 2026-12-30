/* 에임 3D 장면: 축제 사격장. 규칙은 docs/tools/games/aim.js. 뒷벽이 z = 0, 앞쪽(보는 사람 쪽)이 +z 입니다. */
Arcade.G3D.define('aim', function (X) {
  'use strict';
  var A = Arcade, K = A.TableKit(X, { eye: [0.5, 0.66, 1.5], sky: 0xffffff, ground: 0xc9a27a, key: 0xfff0d6, keyI: 1.7, hemi: 1.35, dir: [-0.55, 0.8, 1.05], envTop: '#ffffff', envLow: '#b08a64', shades: 40 }), T = X.THREE, P2 = Math.PI / 2, i0;
  /* 뒷벽: 널빤지에 칠한 하늘, 구름과 언덕은 나무판 */
  K.floor(K.mat({ s: K.surf.wood({ a: '#b4dbe4', b: '#8fc0cf', planks: 5, rings: 3, seed: 17 }), r: 0.8, env: 0.2, bump: 0.9 }), 0, 330);
  function flatShape(fn, d) { return K.extrude(fn, d, 2, 20); }
  var cloudG = flatShape(function (s) { s.moveTo(-60, 0); s.absarc(-44, 8, 18, Math.PI * 1.2, Math.PI * 0.45, true); s.absarc(-12, 22, 26, Math.PI * 0.95, Math.PI * 0.25, true); s.absarc(28, 12, 22, Math.PI * 0.7, 0, true); s.absarc(52, 4, 12, Math.PI * 0.5, -P2, true); s.lineTo(-48, -9); s.closePath(); }, 5), cloud = K.pool(cloudG, K.mat({ color: 0xfffaf0, r: 0.75, env: 0.3 }), 6);
  var hillG = flatShape(function (s) { s.moveTo(-200, -120); s.lineTo(-200, 0); s.bezierCurveTo(-120, 70, -60, 66, 0, 20); s.bezierCurveTo(60, 60, 130, 74, 200, 0); s.lineTo(200, -120); s.closePath(); }, 5), hill = K.pool(hillG, K.mat({ r: 0.8, env: 0.2 }), 8);
  /* 과녁 */
  function tgt(cols, rim) { var L = [[K.lathe([[0, -4], [106, -4], [108, 0], [108, 9], [104, 12], [99, 9], [0, 9]], 56), rim, 0, 0, 0]]; cols.forEach(function (c, i) { L.push([K.disc(100 - i * 20, 6, 1.2, 48), c, 0, 0, 7 + i * 1.6]); }); return K.merge(L); }
  var tm = K.mat({ vertexColors: true, r: 0.5, env: 0.35 }), red = K.pool(tgt(['#d8432f', '#fff3dc', '#d8432f', '#fff3dc', '#f4b93a'], '#9a6236'), tm, 16), gold = K.pool(tgt(['#e5a51f', '#fff3c4', '#e5a51f', '#fff3c4', '#d8432f'], '#c9821a'), K.mat({ vertexColors: true, r: 0.28, m: 0.35, env: 0.9 }), 10), rail = K.pool(K.rbox(1, 7, 6, 2, 1), K.mat({ color: 0x7a5233, r: 0.6, env: 0.3 }), 6), hook = K.pool(new T.TorusGeometry(9, 2.6, 8, 18), K.mat({ color: 0xb9bfc8, r: 0.35, m: 0.7, env: 1 }), 6);
  var glow = K.cards(K.softTex, 60, { order: 22, add: true });
  /* 천막 차양과 전구 */
  var awn = (function () { var g = new T.PlaneGeometry(46, 1, 10, 8), p = g.attributes.position, i; for (i = 0; i < p.count; i++) { var u = p.getX(i) / 23, v = 0.5 - p.getY(i); p.setY(i, -v * (1 + 0.16 * Math.sqrt(Math.max(0, 1 - u * u)) * v)); p.setZ(i, 26 + v * 52 + Math.cos(u * P2) * 5 * v); } g.computeVertexNormals(); return K.pool(g, K.mat({ r: 0.85, env: 0.3, side: T.DoubleSide }), 40); })();
  var bulb = K.pool(new T.SphereGeometry(6.5, 14, 10), K.flat({}), 40, { cast: false }), cap = K.pool(new T.CylinderGeometry(3.6, 3.6, 6, 10), K.mat({ color: 0x4a3524, r: 0.6, env: 0.3 }), 40);
  /* 선반과 인형 */
  var shelf = K.pool(K.rbox(100, 100, 60, 6, 2), K.mat({ s: K.surf.wood({ a: '#c98a50', b: '#96602f', rings: 5, seed: 5 }), r: 0.55, env: 0.35 }), 4), bear = K.pool(K.merge([[new T.SphereGeometry(13, 18, 14), '#ffffff', 0, -15, 6], [new T.SphereGeometry(12, 18, 14), '#ffffff', 0, 6, 8], [new T.SphereGeometry(5, 12, 10), '#ffffff', -9, 16, 7], [new T.SphereGeometry(5, 12, 10), '#ffffff', 9, 16, 7], [new T.SphereGeometry(5.5, 12, 10), '#fff6e6', 0, 3, 18], [new T.SphereGeometry(1.8, 8, 8), '#2b1c12', 0, 5, 23], [new T.SphereGeometry(1.7, 8, 8), '#2b1c12', -5, 9, 18.6], [new T.SphereGeometry(1.7, 8, 8), '#2b1c12', 5, 9, 18.6], [new T.SphereGeometry(8.5, 14, 10), '#fff6e6', 0, -15, 13], [new T.SphereGeometry(5.5, 12, 10), '#ffffff', -12, -9, 12], [new T.SphereGeometry(5.5, 12, 10), '#ffffff', 12, -9, 12], [new T.SphereGeometry(6, 12, 10), '#ffffff', -8, -26, 14], [new T.SphereGeometry(6, 12, 10), '#ffffff', 8, -26, 14]]), K.mat({ vertexColors: true, r: 0.9, env: 0.25 }), 14);
  var cork = K.pool(new T.CylinderGeometry(6, 7.5, 14, 14).rotateX(P2), K.mat({ color: 0xcf9f6a, r: 0.9, env: 0.15 }), 14);
  var BC = ['#c88a55', '#f0a8b4', '#a9c8ea', '#f3d27a', '#b9dca8', '#cdb4e4'], ghosts = [], corks = [], drops = [], won = 0;
  function slot(st, i) { var side = i % 2, k = Math.floor(i / 2); return side ? X.W - 62 - k * 50 : 62 + k * 50; }
  function put(t, r, gd, z, o) { (gd ? gold : red).add(t.x, t.y, z, Object.assign({ s: r / 100 }, o)); }
  function draw(st, dt) {
    while (st.ev.length) event(st.ev.shift(), st);
    var W = X.W, H = X.H, t = K.time, i, n, g, l = st.land;
    // 배경 그림판
    [[0.2, 0.28, 1.1], [0.78, 0.2, 0.9], [0.55, 0.42, 0.7]].forEach(function (c, i) { cloud.add(W * c[0] + Math.sin(t * 0.25 + i * 2) * 10, H * c[1] + 20, 2, { s: c[2] * (l ? 1 : 0.95) }); });
    for (i = 0; i < (l ? 3 : 2); i++) { hill.add(i * 390 + 40, H - (l ? 130 : 210), 2, { sx: 1.1, sy: l ? 1 : 1.5, c: '#a9c98a' }); hill.add(i * 390 + 230, H - (l ? 80 : 130), 8, { sx: 1.1, sy: l ? 0.9 : 1.3, c: '#86b070' }); }
    // 차양
    var ah = l ? 30 : st.top - 8; n = Math.ceil(W / 46) + 1; for (i = -1; i < n; i++) awn.add(i * 46 + 23, l ? -16 : -10, 0, { sx: 1, sy: ah, c: i & 1 ? '#fff3dc' : '#d8432f' }); 
    n = Math.floor(W / 46); for (i = 0; i <= n; i++) { g = (Math.sin(t * (3 + Math.min(10, st.combo) * 0.7) - i * 1.1) + 1) / 2; var by = (l ? 20 : st.top + 14) + Math.sin(i * 1.05) * 2; cap.add(i * 46, by - 8, 62, {}); bulb.add(i * 46, by, 62, { c: g > 0.5 ? '#fff2b8' : '#f3c968' }); glow.add(i * 46, by, 66, 54, 54, '#ffd884', 0.18 + g * 0.3); }
    // 앞 선반과 받은 인형
    shelf.add(W / 2, H - 6, 30, { sx: (W + 80) / 100, sy: 0.8, sz: 1 }); for (i = 0; i < Math.min(won, l ? 12 : 6); i++) { var d = drops[i] = Math.min(1, (drops[i] || 0) + dt * 1.6), q = d < 0.6 ? 1 - Math.pow(d / 0.6, 2) : -Math.sin((d - 0.6) / 0.4 * 3.14) * -0.05; bear.add(slot(st, i), H - 62 - q * H * 0.8, 46, { s: 1.15, rz: q * 3 + Math.sin(t * 2 + i) * 0.04, c: BC[i % 6] }); }
    // 과녁
    st.tg.forEach(function (o) { var k = o.life / o.max, r = o.r * (0.4 + 0.6 * k), a = Math.min(1, (o.age || 0) / 0.14); if (o.vx) { rail.add(W / 2, o.y, 1, { sx: W + 40 }); hook.add(o.x, o.y - r - 8, 5, {}); } if (o.gold) glow.add(o.x, o.y, 4, r * 4.6, r * 4.6, '#ffe07a', 0.5 + Math.sin(t * 8) * 0.15); put(o, r, o.gold, 5, { ry: (1 - a) * 1.4, rx: k < 0.3 ? Math.sin(t * 40) * 0.05 : 0 }); });
    for (i = ghosts.length - 1; i >= 0; i--) { g = ghosts[i]; g.t += dt; g.vy += 1500 * dt; g.x += g.vx * dt; g.y += g.vy * dt; if (g.t > 0.9 || g.y > H + 80) { ghosts.splice(i, 1); continue; } put(g, g.r, g.gold, 24 + g.t * 60, { rx: g.t * g.sx, ry: g.t * g.sy }); }
    for (i = corks.length - 1; i >= 0; i--) { g = corks[i]; g.t += dt; if (g.stay) { if (g.t > 1.6) { g.vy += 1400 * dt; g.y += g.vy * dt; } } else { g.vy += 1300 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.z += 160 * dt; } if (g.t > 3 || g.y > H + 40) { corks.splice(i, 1); continue; } cork.add(g.x, g.y, g.z, g.stay ? {} : { rx: g.t * 9, ry: g.t * 7 }); }
    if (ghosts.length || corks.length || st.tg.length) K.dirty();
  }
  function event(e, st) {
    if (e.k === 'new') { ghosts = []; corks = []; drops = []; won = 0; K.clearFx(); }
    else if (e.k === 'hit') { ghosts.push({ x: e.x, y: e.y, r: e.r, gold: e.gold, t: 0, vx: (e.x - e.px) * 5 + A.rand(-60, 60), vy: -320, sx: 7 + (e.y - e.py) * 0.12, sy: 3 + (e.x - e.px) * 0.2 }); corks.push({ x: e.px, y: e.py, z: 24, vx: A.rand(-120, 120), vy: -160, t: 0 });
      K.burst(e.px, e.py, 24, e.gold ? ['#ffe07a', '#fff3c4', '#e5a51f'] : ['#d8432f', '#fff3dc', '#f4b93a'], e.acc > 0.8 ? 16 : 9, e.gold || e.acc > 0.8 ? 'star' : 'chunk', { spd: 330, up: 160, size: e.acc > 0.8 ? 26 : 13, life: 0.65 }); K.ring(e.x, e.y, 20, e.acc > 0.8 ? '#ffe07a' : '#ffffff', e.r * 1.7, 0.3, 0.8); if (e.gold) { K.burst(e.x, e.y, 30, ['#ffe07a', '#fff3c4', '#d8432f', '#5b9fc0'], 24, 'conf', { spd: 380, up: 300, size: 13, life: 1.4 }); K.kick(0, 0, -260); } }
    else if (e.k === 'miss') { corks.push({ x: e.x, y: e.y, z: 6, t: 0, vy: 0, stay: true }); K.burst(e.x, e.y, 8, '#e9f3f4', 5, 'puff', { spd: 60, up: 20, size: 26, life: 0.4, o: 0.6 }); K.kick(90, 60, 0); }
    else if (e.k === 'gone') { ghosts.push({ x: e.x, y: e.y, r: e.r, gold: e.gold, t: 0, vx: 0, vy: 0, sx: 2, sy: 6 }); }
    else if (e.k === 'prize') { won++; K.burst(slot(st, Math.min(won - 1, st.land ? 11 : 5)), X.H - 60, 70, ['#ffe07a', '#fff3dc', '#d8432f', '#5b9fc0'], 30, 'conf', { spd: 340, up: 460, size: 13, life: 1.8 }); }
  }
  return K.scene(draw);
});
