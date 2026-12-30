/* 스도쿠 3D 장면: 책상 위 나무 판에 숫자 조각을 끼웁니다. 규칙은 docs/tools/games/sudoku.js. 종이 면이 z = 0 입니다. */
Arcade.G3D.define('sudoku', function (X) {
  'use strict';
  var A = Arcade, K = A.TableKit(X, { eye: [0.5, 1.02, 1.35], sky: 0xf6faff, ground: 0x60707e, key: 0xfff0d8, keyI: 1.7, hemi: 1.35, dir: [-0.7, 0.75, 1.2], envTop: '#f0f6ff', envLow: '#5a6a7a', shades: 60 }), T = X.THREE, FT = '"Pretendard Variable",system-ui';
  /* 남색 가죽 책상판 */
  K.floor(K.mat({ s: K.paint(512, function (u, v) { var f = K.fbm(u, v, 60, 60, 3, 8), g = K.fbm(u, v, 4, 4, 3, 3), k = 0.8 + g * 0.3 + (f - 0.5) * 0.35; return [92 * k, 122 * k, 152 * k, f]; }), r: 0.6, env: 0.35, bump: 1.8 }), -18, 300);
  var paper = K.mesh(new T.PlaneGeometry(1, 1), K.mat({ s: K.surf.paper({ a: '#fdf8ec', b: '#efe4cc' }), r: 0.95, env: 0.12 }), 0, 0, 0), frame = null, wood = K.mat({ s: K.surf.wood({ a: '#c08a54', b: '#8f5c30', rings: 6, seed: 17 }), r: 0.45, env: 0.5, bump: 0.6 });
  var cell = K.cards(K.draw(32, 32, function (x) { x.fillStyle = '#fff'; x.fillRect(0, 0, 32, 32); }), 90, { order: 1 }), line = K.pool(new T.BoxGeometry(1, 1, 2), K.mat({ color: 0x6d4524, r: 0.7, env: 0.3 }), 20, { cast: false });
  /* 숫자 조각: 처음부터 있던 것은 짙은 나무에 밝은 숫자, 내가 놓은 것은 밝은 나무에 파란 숫자 */
  function num(ink, bg, grain) { return K.atlasMat(4, 128, function (x, n, q) { x.fillStyle = bg; x.fillRect(0, 0, q, q); for (var i = 0; i < 14; i++) { x.fillStyle = grain; x.globalAlpha = 0.15 + K.rnd(i + n * 20) * 0.3; x.fillRect(0, K.rnd(i * 3 + n * 20) * q, q, 1 + K.rnd(i) * 3); } x.globalAlpha = 1; if (n < 1 || n > 9) return; x.fillStyle = ink; x.font = '800 ' + q * 0.68 + 'px ' + FT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, q / 2, q * 0.54); }, { r: 0.5, env: 0.4 }); }
  var giv = K.pool(K.tile(90, 90, 16, 9, 3), num('#fff4dc', '#7a5233', '#5a3a22'), 81, { atlas: 4 }), mine = K.pool(K.tile(90, 90, 16, 9, 3), num('#1f50a8', '#fbeccb', '#e8cf9e'), 81, { atlas: 4 }), bad = K.pool(K.tile(90, 90, 16, 9, 3), num('#c22a16', '#ffd9cc', '#f5b9a8'), 20, { atlas: 4 });
  var key = K.pool(K.rbox(100, 100, 26, 12, 3), K.mat({ s: K.surf.wood({ a: '#ffffff', b: '#dcd2c2', rings: 3, seed: 5 }), r: 0.45, env: 0.45 }), 9);
  /* 연필과 지우개 */
  var pen = K.mesh(K.merge([[new T.CylinderGeometry(7, 7, 230, 6), '#e2a02e', 0, 0, 0, 0, 0, Math.PI / 2], [new T.CylinderGeometry(0.8, 7, 26, 12), '#f0d6aa', 128, 0, 0, 0, 0, -Math.PI / 2], [new T.CylinderGeometry(0.2, 2.6, 9, 10), '#33302e', 137, 0, 0, 0, 0, -Math.PI / 2], [new T.CylinderGeometry(7.4, 7.4, 14, 16), '#c9ccd2', -121, 0, 0, 0, 0, Math.PI / 2], [new T.CylinderGeometry(7, 7, 14, 16), '#e88c96', -134, 0, 0, 0, 0, Math.PI / 2]]), K.mat({ vertexColors: true, r: 0.4, env: 0.6 }), 0, 0, -10, { cast: true });
  var rub = K.mesh(K.merge([[K.rbox(70, 30, 18, 6, 2), '#f7f4ee', 0, 0, 0], [K.rbox(46, 31, 19, 4, 2), '#3f6fae', -12, 0, 0]]), K.mat({ vertexColors: true, r: 0.7, env: 0.3 }), 0, 0, -9, { cast: true });
  K.gobo('window', 0.07, 0x14202e, 14);

  var drop = {}, born = 0, press = [], last = [], shake = 0, mix = new T.Color(), cs = []; for (var i0 = 0; i0 < 81; i0++) cs.push(new T.Color());
  K.layout(function (st) {
    var L = st.CS * 9, cx = st.GX + L / 2, cy = st.GY + L / 2, g, u, p, i; if (frame) { X.scene.remove(frame); frame.geometry.dispose(); }
    function bar(w, h) { g = K.rbox(w, h, 26, 5, 2); u = g.attributes.uv; p = g.attributes.position; for (i = 0; i < u.count; i++) { var a = p.getX(i), b = p.getY(i) + p.getZ(i); u.setXY(i, (w > h ? a : b) / 280, (w > h ? b : a) / 280); } return g; }
    frame = K.mesh(K.merge([[bar(L + 24, 11), '#fff', 0, L / 2 + 6, -6], [bar(L + 24, 11), '#fff', 0, -L / 2 - 6, -6], [bar(11, L + 4), '#fff', L / 2 + 6, 0, -6], [bar(11, L + 4), '#fff', -L / 2 - 6, 0, -6]]), wood, cx, cy, 0, { cast: true });
    paper.scale.set(L + 2, L + 2, 1); paper.position.set(cx, -cy, 0); pen.visible = rub.visible = !st.land; pen.position.set(300, -836, -10); pen.rotation.z = 0.03; rub.position.set(88, -838, -9); rub.rotation.z = -0.12;
  });
  function draw(st, dt) {
    while (st.ev.length) event(st.ev.shift(), st);
    var CS = st.CS, k = CS / 100, i, t, hop = {}, L = CS * 9; born += dt; shake = Math.max(0, shake - dt);
    st.flash.forEach(function (f) { if (f.t > 0) hop[f.k] = f.t / 0.5; });
    for (i = 1; i < 9; i++) { var w = i % 3 ? 1.4 : 4; line.add(st.GX + i * CS, st.GY + L / 2, i % 3 ? 0 : 1, { sx: w, sy: L, sz: 1 }); line.add(st.GX + L / 2, st.GY + i * CS, i % 3 ? 0 : 1, { sx: L, sy: w, sz: 1 }); }
    for (i = 0; i < 81; i++) {
      var x = st.GX + (i % 9 + 0.5) * CS, y = st.GY + (Math.floor(i / 9) + 0.5) * CS, v = st.val[i], tn = st.tint(i), h = hop[i], ok = st.given ? st.given[i] : true, wr = st.wrong && st.wrong[i];
      if (tn || h != null) cell.add(x, y, 0.4, CS - 1, CS - 1, tn === 3 ? '#ffd35e' : h != null ? '#ffcf5a' : tn === 2 ? '#ffe39a' : '#d9e4ec', h != null ? 1 - h : tn === 1 ? 0.75 : 1); if (!v) { drop[i] = null; continue; }
      var a = drop[i] == null ? (drop[i] = 9) : (drop[i] += dt), z = 0, rx = 0, sx = 0; if (a < 0) continue; if (a < 0.16) { t = 1 - a / 0.16; z = t * t * 110; rx = t * 0.5; }
      if (a - dt < 0.16 && a >= 0.16) K.burst(x, y, 3, '#f4e6c8', 4, 'puff', { spd: 100, up: 14, size: CS * 0.4, life: 0.35, o: 0.5 });
      if (h != null) z += Math.sin(h * Math.PI) * 26; if (wr && a < 0.7) sx = Math.sin(a * 60) * 4 * (0.7 - a); if (st.lose && shake > 0) z += Math.random() * 3;
      mix = cs[i].setRGB(1, 1, 1); if (h != null) mix.setRGB(1.25, 1.12, 0.75); else if (tn === 3 || tn === 2) mix.setRGB(ok ? 1.3 : 1, ok ? 1.05 : 0.88, ok ? 0.7 : 0.52); else if (tn === 1) mix.setRGB(ok ? 1.12 : 0.93, ok ? 1.12 : 0.96, ok ? 1.12 : 1);
      (wr ? bad : ok ? giv : mine).add(x + sx, y, z + 8 - 8 * k + 1, { s: k, rx: rx, t: v, c: mix });
    }
    for (i = 1; i <= 9; i++) { var r = st.pad(i), done = st.counts[i] >= 9; if (last[i] !== st.counts[i]) { if (last[i] != null) press[i] = 1; last[i] = st.counts[i]; } press[i] = Math.max(0, (press[i] || 0) - dt * 5); key.add(r[0] + r[2] / 2, r[1] + r[3] / 2, (done ? -9 : 1) - Math.sin(press[i] * Math.PI) * 8, { sx: r[2] / 100, sy: r[3] / 100, sz: 1, c: done ? '#a9b3bb' : '#f2d6a2' }); }
  }
  function event(e, st) {
    var i, x, y;
    if (e.k === 'new') { drop = {}; born = 0; last = []; for (i = 0; i < 81; i++) if (st.val[i]) drop[i] = -(i % 9 + Math.floor(i / 9)) * 0.035; }
    else if (e.k === 'put') { drop[e.i] = 0; x = st.GX + (e.i % 9 + 0.5) * st.CS; y = st.GY + (Math.floor(e.i / 9) + 0.5) * st.CS; if (e.ok) K.burst(x, y, 14, e.hint ? ['#ffe08a', '#fff4d0'] : ['#a9c8f4', '#fff4d0'], e.hint ? 14 : 6, 'star', { spd: 150, up: 60, size: 18, life: 0.5 }); else K.kick(260, 0, 0); }
    else if (e.k === 'group') K.kick(0, 0, -160 * e.n);
    else if (e.k === 'win') { K.kick(0, 220, -500); for (i = 0; i < 4; i++) K.burst(st.GX + st.CS * 9 * (0.15 + i * 0.23), st.GY + st.CS * 4.5, 50, ['#3f6fae', '#e7b04a', '#d8583f', '#fbeccb'], 24, 'conf', { spd: 420, up: 480, size: 14, life: 2.2 }); }
  }
  return K.scene(draw);
});
