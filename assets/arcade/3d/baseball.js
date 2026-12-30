/* 숫자 야구 3D 장면: 한낮의 야구장과 전광판. 스트라이크를 던지는 투수가 나입니다. 규칙은 docs/tools/games/baseball.js. 땅이 z = 0 입니다. */
Arcade.G3D.define('baseball', function (X) {
  'use strict';
  var A = Arcade, K = A.TableKit(X, { eye: [0.5, 1.06, 1.2], sky: 0xf2f9ff, ground: 0x6f8f4a, key: 0xfff0cc, keyI: 1.95, hemi: 1.3, dir: [-0.7, 0.65, 1.1], envTop: '#e2f1ff', envLow: '#7d9455', shades: 60 }), T = X.THREE, P2 = Math.PI / 2;
  K.floor(K.mat({ s: K.paint(512, function (u, v) { var f = K.fbm(u, v, 80, 80, 2, 5), g = K.fbm(u, v, 5, 5, 3, 9), st = Math.floor(v * 4) % 2, k = (st ? 0.86 : 1) * (0.8 + g * 0.2 + (f - 0.5) * 0.4); return [128 * k, 186 * k, 92 * k, f]; }), r: 0.95, env: 0.1, bump: 2, bumpLite: true }), 0, 352);
  var dirtM = K.mat({ s: K.paint(256, function (u, v) { var f = K.fbm(u, v, 40, 40, 3, 15), k = 0.85 + (f - 0.5) * 0.45; return [208 * k, 156 * k, 104 * k, f]; }, [0.01, 0.01]), r: 0.95, env: 0.1, bump: 1.6 }), field = null, cardsW = K.mat({ color: 0xffffff, r: 0.7, env: 0.3 });
  /* 사람: 모자, 머리, 몸통, 팔다리 */
  function man(shirt, cap, extra) { var s = new T.SphereGeometry(1, 18, 14), L = [[new T.CapsuleGeometry(5, 14, 4, 10).rotateX(P2), '#eef0f4', -7, 0, 12], [new T.CapsuleGeometry(5, 14, 4, 10).rotateX(P2), '#eef0f4', 7, 0, 12], [s, shirt, 0, 0, 33, 0, 0, 0, 15, 11, 15], [s, '#f0c7a0', 0, 0, 56, 0, 0, 0, 11, 11, 11], [new T.SphereGeometry(1, 18, 10, 0, 6.3, 0, P2).rotateX(P2), cap, 0, 1, 57, 0, 0, 0, 12.5, 12.5, 12], [K.disc(8, 2.5, 1, 18), cap, 0, -11, 59]]; return K.merge(L.concat(extra || [])); }
  var mm = K.mat({ vertexColors: true, r: 0.7, env: 0.25 }), pitcher = K.mesh(man('#f7f7f2', '#2f64b0', [[new T.TorusGeometry(15, 2, 6, 24), '#2f64b0', 0, 0, 30]]), mm, 0, 0, 0, { cast: true }), batter = K.mesh(man('#d8483a', '#8f2219'), mm, 0, 0, 0, { cast: true }), catcher = K.mesh(man('#4b5a6a', '#26323e', [[new T.SphereGeometry(1, 16, 12), '#8a5630', 0, -20, 34, 0, 0, 0, 10, 5, 10]]), mm, 0, 0, 0, { cast: true });
  var armG = new T.Group(); K.mesh(K.merge([[new T.CapsuleGeometry(4, 18, 4, 10), '#f7f7f2', 0, 12, 0], [new T.SphereGeometry(4.8, 10, 8), '#f0c7a0', 0, 25, 0]]), mm, 0, 0, 0, { cast: true, to: armG }); pitcher.add(armG); armG.position.set(15, 0, 38);
  var bat = new T.Group(); K.mesh(K.merge([[K.lathe([[0, 0], [2.6, 0], [2, 4], [2.2, 20], [4.4, 40], [4.8, 52], [0, 56]], 16).rotateX(-P2), '#d9a45e', 0, 0, 0]]), mm, 0, 0, 0, { cast: true, to: bat }); batter.add(bat); bat.position.set(-12, 8, 38); bat.rotation.set(0.5, 0, 0.6);
  /* 야구공 */
  var ballT = K.draw(256, 128, function (x) { x.fillStyle = '#fdfaf2'; x.fillRect(0, 0, 256, 128); });
  var ball = K.pool((function () { var L = [[new T.SphereGeometry(1, 32, 24), '#fffdf6']], i; function seam(t) { var a = t * 6.283, b = 0.44; return new T.Vector3((1 - b) * Math.cos(a) + b * Math.cos(3 * a), (1 - b) * Math.sin(a) - b * Math.sin(3 * a), 2 * Math.sqrt(b * (1 - b)) * Math.sin(2 * a)); } var pts = []; for (i = 0; i < 90; i++) pts.push(seam(i / 90).multiplyScalar(1.0)); L.push([new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 160, 0.035, 6, true), '#cf3b2c']); return K.merge(L); })(), K.mat({ vertexColors: true, r: 0.55, env: 0.35 }), 12);
  /* 전광판과 숫자판 */
  var boardG = null, boardM = K.mat({ vertexColors: true, r: 0.6, env: 0.3 }), key = K.pool(K.rbox(100, 100, 24, 12, 3), K.mat({ s: K.surf.wood({ a: '#ffffff', b: '#e2d8c8', rings: 3, seed: 6 }), r: 0.5, env: 0.4 }), 12), dimple = K.cards(K.softTex, 6, { order: 2 });
  var wall = null, crowdM = K.mat({ r: 0.8, env: 0.2 }), crowd = K.pool(new T.SphereGeometry(1, 10, 8), crowdM, 60, { recv: false }), C = [];

  var P = { t: 9 }, B = { on: false }, fly = [], hx, hy, mx, my, press = [], got = [], cheer = 0, bw = 0;
  K.layout(function (st) {
    var f = st.g.field, h = st.g.hist, l = st.land, L = [], i, s; hx = f.x + f.w / 2; hy = f.y + f.h - 40; mx = hx; my = f.y + f.h * 0.44; var R = f.h * 0.4;
    [field, boardG, wall].forEach(function (m) { if (m) { X.scene.remove(m); m.geometry.dispose(); } });
    s = new T.Shape(); s.moveTo(0, -34); s.absarc(0, 0, 34, 3.9, 5.5, false); s.lineTo(R * 1.95, hy - my + 4); s.quadraticCurveTo(R * 1.2, hy - f.y - 8, 0, hy - f.y - 6); s.quadraticCurveTo(-R * 1.2, hy - f.y - 8, -R * 1.95, hy - my + 4); s.closePath(); var hole = new T.Path(); hole.moveTo(0, 34); hole.lineTo(R * 1.35, hy - my + 2); hole.quadraticCurveTo(R * 0.8, hy - f.y - 34, 0, hy - f.y - 34); hole.quadraticCurveTo(-R * 0.8, hy - f.y - 34, -R * 1.35, hy - my + 2); hole.closePath(); s.holes.push(hole);
    field = K.mesh(K.merge([[new T.ShapeGeometry(s, 16), '#ffffff', 0, 0, 0.6], [K.disc(26, 5, 4, 30), '#ffffff', 0, hy - my, 0], [K.rbox(15, 15, 5, 2, 1), '#ffffff', 0, 0, 2, 0, 0, P2 / 2]]), dirtM, hx, hy, 0);
    L = [[K.rbox(16, 16, 6, 2, 1), '#fff', 0, 0, 3, 0, 0, P2 / 2], [K.rbox(14, 14, 6, 2, 1), '#fff', R * 1.62, hy - my, 3, 0, 0, P2 / 2], [K.rbox(14, 14, 6, 2, 1), '#fff', -R * 1.62, hy - my, 3, 0, 0, P2 / 2], [K.rbox(14, 14, 6, 2, 1), '#fff', 0, hy - f.y - 20, 3, 0, 0, P2 / 2], [K.rbox(14, 4, 3, 1, 1), '#fff', 0, hy - my, 6]]; K.mesh(K.merge(L), cardsW, 0, 0, 0, { to: field });
    // 바깥 담장과 관중
    wall = K.mesh(K.merge([[K.rbox(f.w + 60, 12, 30, 4, 2), '#2f6b4a', 0, 0, 12], [K.rbox(f.w + 60, 5, 5, 2, 1), '#f3c84b', 0, 0, 29]]), boardM, hx, f.y - 6, 0, { cast: true }); C = []; for (i = 0; i < 40; i++) C.push({ x: f.x + (i % 20 + 0.5 + (i > 19 ? 0.5 : 0)) * f.w / 20, y: f.y - 24 - (i > 19 ? 16 : 0), c: ['#d8483a', '#2f64b0', '#f3c84b', '#ffffff', '#6fb0d8', '#ee8f5a'][Math.floor(K.rnd(i) * 6)], p: K.rnd(i + 50) * 6 });
    var bh = 5 * (h.rowH + 3) + 4; boardG = K.mesh(K.merge([[K.rbox(h.w + 18, bh + 14, 14, 7, 2), '#7a4d2a', 0, 0, -4], [K.rbox(h.w + 4, bh, 6, 3, 1), '#24493b', 0, 0, 2], [K.rbox(2.5, bh - 16, 2, 1, 1), '#4d7564', 0, 0, 5]]), boardM, h.x + h.w / 2, h.y + bh / 2 - 3, 0, { cast: true });
  });
  function draw(st, dt) {
    while (st.ev.length) event(st.ev.shift(), st);
    var i, t, q, g = st.g; P.t += dt; cheer = Math.max(0, cheer - dt); bw = Math.max(0, bw - dt * 2.2);
    // 투구: 팔을 돌려 던짐 → 포수 미트 / 방망이에 맞음 / 홈런
    t = P.t; var wind = t < 0.3 ? t / 0.3 : t < 0.5 ? 1 - (t - 0.3) / 0.2 * 2.2 : 0; pitcher.position.set(mx, -my - 4, 4 + (t < 0.5 ? Math.sin(t / 0.5 * Math.PI) * 6 : Math.abs(Math.sin(K.time * 2)) * 1)); pitcher.rotation.z = wind * 0.5; armG.rotation.set(-0.4 - wind * 2.2, 0, -0.5); pitcher.scale.setScalar(st.land ? 0.92 : 1);
    var sw = P.hit && t > 0.62 && t < 1.1 ? Math.min(1, (t - 0.62) / 0.14) : P.win && t > 0.6 && t < 1.2 ? Math.min(1, (t - 0.6) / 0.16) : 0; batter.position.set(hx - 38, -hy + 2, P.win && t > 1.1 ? 0 : Math.abs(Math.sin(K.time * 2.4)) * 1.5); batter.rotation.z = -1.4 - sw * 2; bat.rotation.z = 0.6 + Math.sin(K.time * 3) * 0.1; if (P.win && t > 1) batter.rotation.x = Math.min(0.5, (t - 1) * 1.5); else batter.rotation.x = 0; if (P.lose && t > 0.8) batter.position.z = Math.abs(Math.sin(t * 9)) * 16;
    catcher.position.set(hx, -hy - 34, -10 + (P.t > 0.7 && P.t < 0.9 && !P.hit ? 4 : 0)); catcher.rotation.z = Math.PI; if (t < 3) K.dirty();
    if (t > 0.42 && t < 2.6) { var bx, by, bz, a = (t - 0.42) / 0.28; if (a <= 1) { bx = mx + (hx - mx) * a + 10 * (1 - a); by = my + (hy + (P.hit ? 0 : 16) - my) * a; bz = 46 - 14 * a + Math.sin(a * Math.PI) * 12; } else if (P.hit) { a = t - 0.7; if (P.lose) { bx = hx + a * 90; by = hy - a * 300; bz = 34 + a * 420 - a * a * 150; } else { bx = hx + a * 210 * P.side; by = hy - a * 60; bz = Math.abs(Math.cos(a * 7)) * 36 * Math.exp(-a * 1.6) + 6; } } else { bx = hx; by = hy + 16; bz = 32; if (a > 3.2) bx = -999; }
      if (P.t - dt < 0.7 && P.t >= 0.7) { if (P.hit) { K.burst(hx, hy, 34, ['#fff4cc', '#ffffff'], 10, 'star', { spd: 190, up: 90, size: 24, life: 0.4 }); } else { K.burst(hx, hy + 16, 34, '#f3e6cc', 8, 'puff', { spd: 120, up: 40, size: 30, life: 0.5, o: 0.6 }); for (i = 0; i < P.s; i++) K.ring(hx, hy + 16, 36, '#ffd65a', 60 + i * 34, 0.4 + i * 0.12, 0.9); for (i = 0; i < P.b; i++) K.ring(hx, hy + 16, 30, '#8fd3ff', 44 + i * 26, 0.4 + i * 0.1, 0.8); } K.kick(0, 0, -120 - P.s * 60); if (P.s) cheer = 0.5 + P.s * 0.3; }
      ball.add(bx, by, bz, { s: 9, rx: t * 20, ry: t * 7 }); K.shade.add(bx + bz * 0.3, by + bz * 0.3, 1, 24, 22, '#1c300e', 0.35); }
    // 관중
    C.forEach(function (c, i) { crowd.add(c.x, c.y, 16 + (i > 19 ? 10 : 0) + (cheer > 0 ? Math.abs(Math.sin(K.time * 9 + c.p)) * 14 : Math.sin(K.time * 1.5 + c.p) * 1), { s: 9, c: c.c }); });
    // 숫자 공
    var n = st.LEN, show = st.reveal; for (i = 0; i < n; i++) { q = st.slots[i]; var r = g.slots.w * 0.46, has = show || st.input[i] != null; dimple.add(q[0], q[1], 1, r * 2.5, r * 2.5, '#2c4a1a', 0.45); if (!has) { got[i] = 0; continue; } got[i] = Math.min(1, (got[i] || 0) + dt * 5); var e = 1 - got[i], sx = st.shake > 0 ? Math.sin(K.time * 60) * 4 : 0; ball.add(q[0] + sx, q[1] + e * 120, r * 0.42 + Math.sin(got[i] * Math.PI) * 60 + (show && cheer > 0 ? Math.abs(Math.sin(K.time * 8 + i)) * 16 : 0), { s: r, rx: -0.2 + e * 7, ry: 0.35, rz: 0.5 }); }
    st.keys.forEach(function (b, i) { var num = b.k !== 'ok' && b.k !== 'del', used = num && st.input.indexOf(+b.k) >= 0; press[i] = (press[i] || 0) + ((used ? 1 : 0) - (press[i] || 0)) * Math.min(1, dt * 14); key.add(b.x + b.w / 2, b.y + b.h / 2, 1 - press[i] * 10, { sx: b.w / 100, sy: b.h / 100, sz: 1, c: b.k === 'ok' ? '#d0452f' : b.k === 'del' ? '#94714f' : used ? '#e0c79a' : '#fbeed4' }); });
  }
  function event(e, st) {
    if (e.k === 'new') { P = { t: 9 }; got = []; }
    else { P = { t: 0, s: e.s, b: e.b, win: e.win, lose: e.lose, hit: e.lose || !e.s && !e.b, side: Math.random() < 0.5 ? -1 : 1 }; if (e.win) { cheer = 2.4; for (var i = 0; i < 4; i++) K.burst(X.W * (st.land ? 0.1 + i * 0.1 : 0.2 + i * 0.2), st.g.field.y + 90, 60, ['#2f64b0', '#ffffff', '#f3c84b', '#d8483a'], 22, 'conf', { spd: 380, up: 480, size: 14, life: 2.3 }); K.kick(0, 160, -420); } if (e.lose) K.kick(300, 0, 200); }
  }
  return K.scene(draw);
});
