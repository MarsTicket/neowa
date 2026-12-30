/* 블록 채우기 3D 장면: 나무 장난감 공방. 규칙과 점수는 docs/tools/games/blocks.js, 그림만 여기서 그립니다.
   색칠한 나무 블록에 색마다 다른 기호를 새겨, 색이 비슷해 보여도 구분됩니다(기호 순서 = 게임의 COLORS 순서). */
Arcade.G3D.define('blocks', function (X) {
  'use strict';
  var A = Arcade, K = A.TableKit(X, { sky: 0xfff6e6, ground: 0xb98f63, key: 0xfff0d2, keyI: 2.25, hemi: 1.45, dir: [-0.62, 0.66, 1.15], envTop: '#fff3dc', envLow: '#a8784a' }), T = X.THREE, scene = X.scene;
  var U = 60, N = 8; // 판은 칸 60 기준으로 만들고 배치에 맞게 늘림

  /* 작업대와 판 */
  K.floor(K.mat({ s: K.surf.wood({ a: '#cda676', b: '#a87a4c', planks: 5, rings: 5, gap: '#6b4524', seed: 3 }), r: 0.72, env: 0.35, bump: 2 }), -26, 620);
  var board = new T.Group(); scene.add(board);
  var B = N * U, walnut = K.mat({ s: K.surf.wood({ a: '#8a5a37', b: '#5a3620', rings: 6, seed: 11 }), r: 0.5, env: 0.6, bump: 1.5 });
  (function () {
    var f = 22, h = 30, g = K.extrude(function (s) {
      var a = B / 2 + f, r = 24, b = B / 2 + 3, q = 10;
      s.moveTo(-a + r, -a); s.lineTo(a - r, -a); s.quadraticCurveTo(a, -a, a, -a + r); s.lineTo(a, a - r); s.quadraticCurveTo(a, a, a - r, a); s.lineTo(-a + r, a); s.quadraticCurveTo(-a, a, -a, a - r); s.lineTo(-a, -a + r); s.quadraticCurveTo(-a, -a, -a + r, -a);
      var p = new T.Path(); p.moveTo(-b + q, -b); p.lineTo(b - q, -b); p.quadraticCurveTo(b, -b, b, -b + q); p.lineTo(b, b - q); p.quadraticCurveTo(b, b, b - q, b); p.lineTo(-b + q, b); p.quadraticCurveTo(-b, b, -b, b - q); p.lineTo(-b, -b + q); p.quadraticCurveTo(-b, -b, -b + q, -b); s.holes.push(p);
    }, h, 4, 3), u = g.attributes.uv, p = g.attributes.position;
    for (var i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / 560 + 0.5, p.getY(i) / 560 + 0.5);
    K.mesh(g, walnut, 0, 0, -22, { cast: true, to: board });
  })();
  // 바닥판: 칸마다 얕게 파인 자리
  var cellTex = K.draw(1024, 1024, function (x, w) {
    var s = w / N, i, j, g; x.fillStyle = '#c79a68'; x.fillRect(0, 0, w, w);
    x.globalAlpha = 0.35; for (i = 0; i < 90; i++) { x.strokeStyle = i % 3 ? '#a87b4b' : '#dcb584'; x.lineWidth = 1 + K.rnd(i) * 4; var y = K.rnd(i + 200) * w; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(w * 0.3, y + 26 * (K.rnd(i + 7) - 0.5), w * 0.7, y - 26 * (K.rnd(i + 9) - 0.5), w, y + 8); x.stroke(); }
    x.globalAlpha = 1;
    for (j = 0; j < N; j++) for (i = 0; i < N; i++) {
      var X0 = i * s + 5, Y0 = j * s + 5, z = s - 10; x.save(); A.rr(x, X0, Y0, z, z, 15); x.clip();
      x.fillStyle = (i + j) % 2 ? 'rgba(74,42,20,.40)' : 'rgba(74,42,20,.32)'; x.fillRect(X0, Y0, z, z);
      g = x.createLinearGradient(0, Y0, 0, Y0 + 26); g.addColorStop(0, 'rgba(40,18,6,.55)'); g.addColorStop(1, 'rgba(40,18,6,0)'); x.fillStyle = g; x.fillRect(X0, Y0, z, 26);
      g = x.createLinearGradient(X0, 0, X0 + 18, 0); g.addColorStop(0, 'rgba(40,18,6,.35)'); g.addColorStop(1, 'rgba(40,18,6,0)'); x.fillStyle = g; x.fillRect(X0, Y0, 18, z); x.restore();
      x.strokeStyle = 'rgba(255,232,196,.35)'; x.lineWidth = 2; x.beginPath(); x.moveTo(X0 + 14, Y0 + z + 1.5); x.lineTo(X0 + z - 14, Y0 + z + 1.5); x.stroke();
    }
  });
  K.mesh(new T.PlaneGeometry(B + 8, B + 8), K.mat({ map: cellTex, r: 0.75, env: 0.3 }), 0, 0, -10, { to: board });

  /* 블록: 색칠한 나무 + 새긴 기호 */
  function sym(x, k, s) {
    var c = s / 2, r = s * 0.21, i, a; x.translate(c, c); x.lineWidth = s * 0.055; x.lineCap = x.lineJoin = 'round'; x.beginPath();
    if (k === 0) x.arc(0, 0, r, 0, 7);
    else if (k === 1) { for (i = 0; i < 10; i++) { a = -Math.PI / 2 + i * Math.PI / 5; x.lineTo(Math.cos(a) * (i % 2 ? r * 0.5 : r * 1.15), Math.sin(a) * (i % 2 ? r * 0.5 : r * 1.15)); } x.closePath(); }
    else if (k === 2) { x.moveTo(0, -r * 1.1); x.quadraticCurveTo(r * 1.4, -r * 0.2, 0, r * 1.1); x.quadraticCurveTo(-r * 1.4, -r * 0.2, 0, -r * 1.1); x.moveTo(0, -r * 0.5); x.lineTo(0, r); }
    else if (k === 3) { for (i = -1; i < 2; i++) { x.moveTo(-r, i * r * 0.62); x.quadraticCurveTo(-r / 2, i * r * 0.62 - r * 0.5, 0, i * r * 0.62); x.quadraticCurveTo(r / 2, i * r * 0.62 + r * 0.5, r, i * r * 0.62); } }
    else if (k === 4) { x.moveTo(0, -r * 1.05); x.lineTo(r, r * 0.8); x.lineTo(-r, r * 0.8); x.closePath(); }
    else if (k === 5) { x.moveTo(0, -r * 1.1); x.lineTo(r, 0); x.lineTo(0, r * 1.1); x.lineTo(-r, 0); x.closePath(); }
    else if (k === 6) { x.moveTo(0, r); x.bezierCurveTo(-r * 1.9, -r * 0.3, -r * 0.7, -r * 1.4, 0, -r * 0.45); x.bezierCurveTo(r * 0.7, -r * 1.4, r * 1.9, -r * 0.3, 0, r); }
    else if (k === 7) { x.moveTo(-r * 0.85, -r * 0.85); x.lineTo(r * 0.85, r * 0.85); x.moveTo(r * 0.85, -r * 0.85); x.lineTo(-r * 0.85, r * 0.85); }
    x.stroke();
  }
  var blockMat = K.atlasMat(4, 160, function (x, i, s) {
    x.fillStyle = '#fff'; x.fillRect(0, 0, s, s); var j; x.globalAlpha = 0.07; for (j = 0; j < 14; j++) { x.fillStyle = '#5a2c10'; x.fillRect(0, K.rnd(j + i * 20) * s, s, 1 + K.rnd(j + 60) * 3); } x.globalAlpha = 1;
    if (i < 8) { x.save(); x.strokeStyle = 'rgba(255,255,255,.9)'; x.translate(0, 2.5); sym(x, i, s); x.restore(); x.strokeStyle = 'rgba(60,24,10,.42)'; sym(x, i, s); }
  }, { r: 0.42, env: 0.75 });
  var blocks = K.pool(K.tile(U - 5, U - 5, 34, 8, 2), blockMat, 170, { atlas: 4 });
  // 별: 놋쇠 별 장식
  var starG = K.extrude(function (s) { for (var i = 0; i < 10; i++) { var a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 9 : 19; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); }, 8, 2.4, 2);
  var stars = K.pool(starG, K.mat({ color: 0xffc84a, r: 0.24, m: 0.85, env: 1.5 }), 40);
  var ghost = K.cards(K.draw(64, 64, function (x) { x.fillStyle = 'rgba(255,255,255,.55)'; A.rr(x, 3, 3, 58, 58, 11); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 5; x.stroke(); }), 20, { order: 4 });
  var glowC = K.cards(K.draw(64, 64, function (x) { x.fillStyle = '#fff'; A.rr(x, 2, 2, 60, 60, 12); x.fill(); }), 64, { order: 3 });

  /* 조각 받침 3개: 가장자리를 바느질한 천 */
  var padG = K.extrude(function (s) { var a = 80, r = 20; s.moveTo(-a + r, -a); s.lineTo(a - r, -a); s.quadraticCurveTo(a, -a, a, -a + r); s.lineTo(a, a - r); s.quadraticCurveTo(a, a, a - r, a); s.lineTo(-a + r, a); s.quadraticCurveTo(-a, a, -a, a - r); s.lineTo(-a, -a + r); s.quadraticCurveTo(-a, -a, -a + r, -a); }, 7, 2.5, 2);
  (function () { var u = padG.attributes.uv, p = padG.attributes.position; for (var i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / 160 + 0.5, p.getY(i) / 160 + 0.5); })();
  var padTex = K.surf.cloth({ a: '#f2e6cd', b: '#cbb48c', threads: 40, size: 256 });
  (function (c) { var x = c.getContext('2d'), n = c.width; x.strokeStyle = 'rgba(178,74,54,.9)'; x.lineWidth = n * 0.013; x.setLineDash([n * 0.04, n * 0.028]); A.rr(x, n * 0.06, n * 0.06, n * 0.88, n * 0.88, n * 0.09); x.stroke(); })(padTex.map.image);
  var pads = K.pool(padG, K.mat({ s: padTex, r: 0.95, env: 0.2 }), 3), padSel = K.cards(K.draw(128, 128, function (x) { x.strokeStyle = '#fff'; x.lineWidth = 6; A.rr(x, 5, 5, 118, 118, 18); x.stroke(); }), 1, { order: 5 });

  /* 소품: 물감 통, 붓, 연필, 대팻밥 */
  var props = new T.Group(); scene.add(props);
  function pot(x, y, col, s) {
    var g = K.merge([[K.lathe([[0, 0], [26, 0], [30, 4], [30, 44], [32, 47], [30, 50], [26, 50], [26, 40], [0, 40]], 28), '#e9e2d6', 0, 0, 0], [K.disc(25.5, 2, 0.5, 24), col, 0, 0, 39], [K.disc(7, 2, 0.8, 12), col, 34, 20, 0], [K.disc(4, 1.5, 0.6, 10), col, 44, 6, 0]]);
    var m = K.mesh(g, propMat, x, y, -26, { cast: true, to: props }); m.scale.setScalar(s || 1); return m;
  }
  var propMat = K.mat({ vertexColors: true, r: 0.45, env: 0.7 });
  function stick(x, y, rot, list) { var m = K.mesh(K.merge(list), propMat, x, y, -18, { cast: true, to: props }); m.rotation.z = rot; return m; }
  function cyl(r1, r2, l, seg) { var g = new T.CylinderGeometry(r1, r2, l, seg || 12); g.rotateZ(Math.PI / 2); return g; }
  var P = [];
  function brush(col) { return stick(0, 0, 0, [[cyl(4.4, 2.6, 150), '#b5522e', 0, 0, 0], [cyl(5.4, 4.6, 26), '#c9ccd2', -88, 0, 0], [cyl(1.2, 6, 30), '#5b4030', -115, 0, 0], [cyl(0.6, 4.6, 16), col, -126, 0, 0.5]]); }
  function pencil() { return stick(0, 0, 0, [[cyl(6.5, 6.5, 150, 6), '#e0a32c', 0, 0, 0], [cyl(6.5, 1.4, 22, 6), '#ecd2a6', 86, 0, 0], [cyl(1.9, 0.4, 7, 6), '#3a3230', 99, 0, 0], [cyl(7, 7, 14), '#b9bdc6', -82, 0, 0], [cyl(6.8, 6.8, 14), '#e07d86', -96, 0, 0]]); }
  P.push(pot(0, 0, '#d9513c'), pot(0, 0, '#2f8f8a', 0.9), pot(0, 0, '#e8a92f', 1.05), brush('#2f8f8a'), pencil());
  var curl = (function () { var pts = [], i; for (i = 0; i < 26; i++) { var a = i * 0.42, r = 9 + i * 0.55; pts.push(new T.Vector3(Math.cos(a) * r, i * 1.5 - 20, Math.sin(a) * r + 6)); } var c = new T.CatmullRomCurve3(pts), g = new T.TubeGeometry(c, 60, 4.2, 4, false); g.scale(1, 1.5, 1); return K.pool(g, K.mat({ color: 0xf0d3a4, r: 0.8, env: 0.3, side: T.DoubleSide }), 8); })();
  var curlAt = [];
  K.layout(function (st) {
    var land = st.land, cx = st.GX + st.CS * 4, cy = st.GY + st.CS * 4; board.position.set(cx, -cy, 0); board.scale.setScalar(st.CS / U);
    var at = land ? [[603, -8, 0], [603, 612, 0], [-400, 300, 0], [604, 208, 1.5], [605, 400, 1.62]] : [[28, 56, 0], [512, 66, 0], [506, 934, 0], [150, 38, 0.16], [120, 936, -0.1]];
    P.forEach(function (m, i) { m.position.x = at[i][0]; m.position.y = -at[i][1]; m.rotation.z = at[i][2]; });
    curlAt = land ? [[604, 540, 1.2], [606, 70, 0.3], [810, 206, 2.1], [812, 394, 0.7]] : [[36, 926, 0.5], [420, 930, 2], [390, 60, 1.1], [270, 940, 2.7], [440, 80, 0.2]];
  });
  K.gobo('leaf', 0.13, 0x3a2008);

  var BASE = 7; // 블록 가운데 높이 (바닥 -10 + 두께 34의 절반)
  function put(x, y, z, k, col, st, q) { q = q || {}; blocks.add(x, y, z, { s: (q.s || 1) * st.CS / U, c: col, t: k, rx: q.rx, ry: q.ry, rz: q.rz }); if (q.star) stars.add(x, y, z + 17 * (q.s || 1), { s: (q.s || 1) * (0.9 + 0.08 * Math.sin(K.time * 3 + x)), rz: Math.sin(K.time * 1.4 + x * 0.1) * 0.12 }); }
  var grey = new T.Color('#b8a58d'), tmp = [], deadT = 0;
  for (var q0 = 0; q0 < 64; q0++) tmp.push(new T.Color());
  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  var held = { x: 0, y: 0, z: 0, tx: 0, ty: 0 };

  function draw(st, dt) {
    var CS = st.CS, i, j, k, v, q, cx, cy, hl = st.hl, g = st.ghost;
    while (st.ev && st.ev.length) event(st.ev.shift(), st);
    deadT = st.dead ? deadT + dt : 0;
    for (i = 0; i < curlAt.length; i++) curl.add(curlAt[i][0], curlAt[i][1], -18, { rz: curlAt[i][2], s: 0.8 });
    // 판 위 블록
    if (st.grid) for (j = 0; j < N; j++) for (i = 0; i < N; i++) {
      v = st.grid[j][i]; cx = st.GX + (i + 0.5) * CS; cy = st.GY + (j + 0.5) * CS;
      var lit = hl && (hl.rows.indexOf(j) >= 0 || hl.cols.indexOf(i) >= 0);
      if (lit) glowC.add(cx, cy, -8, CS - 3, CS - 3, '#ffd873', 0.55 + 0.2 * Math.sin(K.time * 9));
      if (!v) continue;
      var z = BASE, s = 1, rx = 0, rz = 0, col = st.COL[v - 1];
      for (k = 0; k < st.pops.length; k++) { q = st.pops[k]; if (q.x === i && q.y === j) { var t = Math.min(1, q.t / 0.3); z += t < 0.4 ? 46 * (1 - t / 0.4) * (1 - t / 0.4) : 5 * Math.sin((t - 0.4) / 0.6 * Math.PI); s = 1 + (t > 0.4 ? 0.05 * Math.sin((t - 0.4) / 0.6 * Math.PI) : 0); } }
      if (lit) { z += 7 + Math.sin(K.time * 10 + i + j) * 2.5; }
      if (st.shake > 0) { rz = Math.sin(K.time * 34 + i * 3 + j * 5) * 0.045 * st.shake; }
      if (deadT > 0) { var d = A.clamp(deadT * 1.6 - (N - j) * 0.09 - i * 0.02, 0, 1); col = tmp[j * N + i].copy(K.color(col)).lerp(grey, d * 0.78); z -= d * 7; rx = d * (K.rnd(j * N + i) - 0.5) * 0.14; rz = d * (K.rnd(j * N + i + 99) - 0.5) * 0.16; }
      put(cx, cy, z, v - 1, col, st, { s: s, rx: rx, rz: rz, star: st.star[j][i] });
    }
    // 지워지는 블록: 위로 튀어 돌며 날아감
    for (k = 0; k < st.clearing.length; k++) {
      q = st.clearing[k]; if (q.t < 0) { put(st.GX + (q.x + 0.5) * CS, st.GY + (q.y + 0.5) * CS, BASE + 9, q.c - 1, st.COL[q.c - 1], st, { star: q.star }); continue; }
      t = q.t / 0.62; if (t > 1) continue; var r1 = K.rnd(q.x * 9 + q.y * 31), r2 = K.rnd(q.x * 17 + q.y * 7 + 5);
      put(st.GX + (q.x + 0.5) * CS + (r1 - 0.5) * 190 * t, st.GY + (q.y + 0.5) * CS + (r2 - 0.4) * 130 * t, BASE + 9 + 240 * t - 190 * t * t, q.c - 1, st.COL[q.c - 1], st, { s: 1 - Math.pow(t, 3), rx: (r1 - 0.5) * 9 * t, ry: (r2 - 0.5) * 9 * t, rz: (r1 - r2) * 6 * t });
    }
    // 받침과 조각
    for (i = 0; i < 3; i++) {
      pads.add(st.SX[i], st.SY[i], -26, { sx: st.SBW / 80, sy: st.SBH / 80, sz: 1 });
      if (st.sel === i) padSel.add(st.SX[i], st.SY[i], -18, st.SBW * 2 - 4, st.SBH * 2 - 4, '#c2452f', 0.9);
      q = st.tray && st.tray[i]; if (!q || q.used || (st.drag && st.drag.k === i)) continue;
      var age = Math.min(1, q.age / 0.35), ea = ease(age), ok = q.ok, S1 = 0.5, by = st.SY[i] + (1 - ea) * 26;
      for (k = 0; k < q.cells.length; k++) {
        cx = st.SX[i] + (q.cells[k][0] + 0.5 - q.w / 2) * CS * S1; cy = by + (q.cells[k][1] + 0.5 - q.h / 2) * CS * S1;
        put(cx, cy, -10 + (1 - ea) * 90 + (st.sel === i ? 6 + Math.sin(K.time * 5) * 2 : 0), q.c - 1, ok ? st.COL[q.c - 1] : tmp[k].copy(K.color(st.COL[q.c - 1])).lerp(grey, 0.72), st, { s: S1 * (0.6 + 0.4 * ea), star: q.star === k });
      }
    }
    // 놓일 자리
    if (g) for (k = 0; k < g.p.cells.length; k++) { cx = st.GX + (g.gx + g.p.cells[k][0] + 0.5) * CS; cy = st.GY + (g.gy + g.p.cells[k][1] + 0.5) * CS; ghost.add(cx, cy, -7, CS - 5, CS - 5, g.bad ? '#e0402f' : st.COL[g.p.c - 1], g.bad ? 0.75 : 0.95); }
    // 들고 있는 조각: 살짝 기울며 따라옴
    var dg = st.drag, p = dg ? st.tray[dg.k] : (g && st.kbd ? g.p : null);
    if (p) {
      var hx = dg ? dg.x : st.GX + (g.gx + p.w / 2) * CS, hy = dg ? dg.y : st.GY + (g.gy + p.h / 2) * CS;
      if (held.p !== p) { held.p = p; held.x = dg ? st.SX[dg.k] : hx; held.y = dg ? st.SY[dg.k] : hy; held.z = 0; held.s = 0.5; }
      var f = Math.min(1, dt * (dg ? 26 : 18)); held.tx += ((hx - held.x) * 0.004 - held.tx) * Math.min(1, dt * 12); held.ty += ((hy - held.y) * 0.004 - held.ty) * Math.min(1, dt * 12);
      held.x += (hx - held.x) * f; held.y += (hy - held.y) * f; held.z += (54 - held.z) * Math.min(1, dt * 14); held.s += (1 - held.s) * Math.min(1, dt * 16);
      var a = A.clamp(held.tx, -0.25, 0.25), b = A.clamp(held.ty, -0.25, 0.25);
      for (k = 0; k < p.cells.length; k++) {
        var ox = (p.cells[k][0] + 0.5 - p.w / 2) * CS * held.s, oy = (p.cells[k][1] + 0.5 - p.h / 2) * CS * held.s;
        put(held.x + ox, held.y + oy, BASE + held.z + (dg ? 0 : Math.sin(K.time * 4) * 3) - ox * a + oy * b * 0.6, p.c - 1, g && g.bad ? tmp[k].copy(K.color(st.COL[p.c - 1])).lerp(grey, 0.5) : st.COL[p.c - 1], st, { s: held.s, ry: a, rx: b * 0.6, star: p.star === k });
        if (!X.soft) K.shade.add(held.x + ox + 14, held.y + oy + 18, -5, CS * 1.5, CS * 1.5, '#2a1206', 0.32);
      }
    } else held.p = null;
  }
  function event(e, st) {
    var CS = st.CS, i;
    if (e.k === 'place') { e.cells.forEach(function (c, n) { if (n % 2 === 0 || e.cells.length < 4) K.burst(st.GX + (c[0] + 0.5) * CS, st.GY + (c[1] + 1) * CS, 4, '#e8cfa8', 2, 'puff', { spd: 70, up: 20, size: 26, life: 0.45, o: 0.5 }); }); K.kick(0, 0, -60); }
    else if (e.k === 'clear') {
      e.cells.forEach(function (c, n) { K.burst(st.GX + (c[0] + 0.5) * CS, st.GY + (c[1] + 0.5) * CS, 20, [st.COL[c[2] - 1], '#e8c592'], e.n > 1 ? 4 : 3, 'chunk', { spd: 210, up: 330, size: 11, life: 0.95, floor: -8 }); });
      for (i = 0; i < e.lines.length; i++) { var l = e.lines[i]; for (var j = 0; j < 8; j++) K.burst(l[0] < 0 ? st.GX + (j + 0.5) * CS : st.GX + (l[0] + 0.5) * CS, l[0] < 0 ? st.GY + (l[1] + 0.5) * CS : st.GY + (j + 0.5) * CS, 26, '#fff3c9', 1, 'star', { spd: 60, up: 160, size: 34, life: 0.7 }); }
      K.kick((Math.random() - 0.5) * 300, 260 + e.n * 160, -260 - e.n * 240 - e.streak * 40);
      if (e.n > 1) K.ring(e.x, e.y, 30, '#fff0b8', 150 + e.n * 60, 0.55, 0.8);
    } else if (e.k === 'star') { K.burst(e.x, e.y, 60, ['#ffd45e', '#fff2b0'], 14, 'star', { spd: 190, up: 260, size: 40, life: 0.8 }); K.ring(e.x, e.y, 40, '#ffd45e', 90, 0.45); }
    else if (e.k === 'party') { for (i = 0; i < 5; i++) K.burst(st.GX + CS * (1 + i * 1.5), st.GY + CS * 4, 60, st.COL, 26, 'conf', { spd: 320, up: 700, size: 15, life: 2, floor: -8 }); K.kick(0, 700, -900); }
    else if (e.k === 'dead') K.kick(500, 0, 0);
  }
  return K.scene(draw);
});
