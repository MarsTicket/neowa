/* 떨어지는 블록 3D 장면: 항구 하역장. 규칙은 docs/tools/games/fall.js.
   칸 하나가 화물 상자 하나입니다. 기중기 줄이 지금 조각을 매달고 내려오고, 레벨이 오르면 하루가 흘러갑니다. */
Arcade.G3D.define('fall', function (X) {
  'use strict';
  var A = Arcade, K = A.TableKit(X, { eye: [0.5, 0.40, 1.5], sky: 0xeaf4ff, ground: 0x6f7f92, key: 0xfff1d8, keyI: 2.1, hemi: 1.5, dir: [-0.5, 0.85, 1.1], envTop: '#e6f2ff', envLow: '#5a6b80', sway: 0.8 }), T = X.THREE, scene = X.scene;
  var COLS = 10, ROWS = 22, HID = 2;

  /* 하늘과 바다: 레벨마다 시간이 바뀜 [하늘 위, 하늘 아래, 바다, 해] */
  var DAY = [['#5fa8dc', '#f7dcc0', '#3f7f9c', '#fff0c8'], ['#3f8fd8', '#cfe8f5', '#2a7ba8', '#ffffff'], ['#4a8ac4', '#f4e3b6', '#33789a', '#fff2c0'], ['#54609c', '#ff9d6b', '#3b5a80', '#ffd28a'], ['#2c3568', '#c9688a', '#2b3f66', '#ffb0a0'], ['#101b3c', '#33507e', '#162a4a', '#dfe9ff']];
  var LIT = [2.1, 2.35, 2.2, 1.9, 1.6, 1.35], HEM = [1.5, 1.6, 1.5, 1.3, 1.15, 1.05], KEYC = ['#ffe9cc', '#fff6e6', '#ffeec4', '#ffcf9e', '#ffb9a8', '#c8d8ff'];
  var U = { a: { value: new T.Color(DAY[0][0]) }, b: { value: new T.Color(DAY[0][1]) }, s: { value: new T.Color(DAY[0][2]) }, k: { value: new T.Color(DAY[0][3]) }, n: { value: 0 }, y: { value: 0.75 } };
  K.back(U, 'uniform vec3 a; uniform vec3 b; uniform vec3 s; uniform vec3 k; uniform float n; uniform float y;', [
    'float hz = .30; vec2 q = vec2(p.x * uA, p.y);',
    'if (p.y > hz) { float t = (p.y - hz) / (1. - hz); c = mix(b, a, pow(t, .7));',
    '  float d = distance(q, vec2(.80 * uA, y)); c += k * (smoothstep(.05, .042, d) * .9 + exp(-d * 9.) * .35);',
    '  float cl = smoothstep(.50, .80, fb(vec2(q.x * 3. + uT * .012, p.y * 9.))) * smoothstep(0., .25, t) * (1. - t * .7); c = mix(c, mix(b, vec3(1.), .55), cl * (.75 - n * .5));',
    '  c += vec3(.9, .95, 1.) * step(.9955, h1(floor(q * 150.))) * n * t;',
    '  float isl = hz + .035 * smoothstep(.0, .9, sin(p.x * 5.2 + .6)) * (.8 + .3 * ns(vec2(p.x * 30., 1.))); if (p.y < isl) c = mix(b * .55, s * .5, .6);',
    '} else { float t = (hz - p.y) / hz; vec2 w = vec2(q.x / (t + .12), 1. / (t + .06)); float v = ns(vec2(w.x * 9. + uT * .5, w.y * 5. - uT * .7)) * .6 + ns(vec2(w.x * 23. - uT * .6, w.y * 9. + uT * .4)) * .4;',
    '  c = mix(mix(s, b, .28), s * .70, pow(t, .5)); c *= .86 + .34 * v; c += smoothstep(.66, .86, v) * .10 * (b + .3) * (1. - t * .5); c += k * smoothstep(.62, .85, v) * smoothstep(.45, .0, abs(q.x - .80 * uA)) * .5; }'].join('\n'));

  /* 하역장 뼈대: 배치가 고정이라 한 번만 만듦 */
  var GX = 16, GY = 90, CS = 36, BW = COLS * CS, BH = (ROWS - HID) * CS, steel = K.mat({ vertexColors: true, r: 0.55, m: 0.35, env: 0.8 });
  var wallTex = K.draw(512, 1024, function (x, w, h) {
    x.fillStyle = '#263445'; x.fillRect(0, 0, w, h); var i, j, cw = w / COLS, ch = h / (ROWS - HID), g;
    for (i = 0; i < COLS; i++) { g = x.createLinearGradient(i * cw, 0, (i + 1) * cw, 0); g.addColorStop(0, 'rgba(0,0,0,.34)'); g.addColorStop(0.14, 'rgba(255,255,255,.07)'); g.addColorStop(0.5, 'rgba(255,255,255,.02)'); g.addColorStop(0.88, 'rgba(0,0,0,.05)'); g.addColorStop(1, 'rgba(0,0,0,.34)'); x.fillStyle = g; x.fillRect(i * cw, 0, cw, h); }
    x.strokeStyle = 'rgba(190,215,240,.10)'; x.lineWidth = 1.5; for (j = 1; j < ROWS - HID; j++) { x.beginPath(); x.moveTo(0, j * ch); x.lineTo(w, j * ch); x.stroke(); }
    for (i = 0; i < 130; i++) { x.fillStyle = 'rgba(150,84,48,' + K.rnd(i) * 0.12 + ')'; x.beginPath(); x.ellipse(K.rnd(i + 200) * w, K.rnd(i + 400) * h, 3 + K.rnd(i + 5) * 9, 10 + K.rnd(i + 60) * 46, 0, 0, 7); x.fill(); }
    g = x.createLinearGradient(0, 0, 0, h * 0.18); g.addColorStop(0, 'rgba(0,0,0,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h * 0.18);
  });
  K.mesh(new T.PlaneGeometry(BW, BH), K.mat({ map: wallTex, r: 0.75, env: 0.35 }), GX + BW / 2, GY + BH / 2, -17);
  (function () {
    var L = [], b = function (w, h, d, c, x, y, z) { L.push([K.rbox(w, h, d, 3, 1), c, x, -y, z]); }, i, y;
    var yel = '#e9a72c', drk = '#33404f', cx = GX + BW / 2;
    [GX - 7, GX + BW + 7].forEach(function (x) { b(14, BH + 60, 50, yel, x, GY + BH / 2 - 14, 0); for (i = 0; i < 14; i++) { y = GY + 30 + i * 52; L.push([new T.CylinderGeometry(2.6, 2.6, 4, 8).rotateX(Math.PI / 2), '#8a5f17', x, -y, 26]); } });
    b(BW + 44, 24, 60, yel, cx, GY - 40, 0); b(BW + 60, 8, 66, drk, cx, GY - 54, 0); b(BW + 32, 20, 56, drk, cx, GY + BH + 11, 0);
    // 바닥 경고 줄
    for (i = 0; i < 12; i++) L.push([new T.BoxGeometry(15, 11, 2), i % 2 ? '#f2f0e6' : '#d9482f', GX + 12 + i * 30.6, -(GY + BH + 11), 28.5, 0, 0, -0.55]);
    K.mesh(K.merge(L), steel, 0, 0, 0, { cast: true });
  })();

  /* 화물 상자: 골이 진 옆면, 모서리 쇠, 색마다 다른 표시 */
  function mark(x, k, s) {
    var c = s / 2, r = s * 0.17; x.lineWidth = s * 0.05; x.lineCap = x.lineJoin = 'round'; x.translate(c, c); x.beginPath();
    if (k === 0) { x.moveTo(0, -r); x.lineTo(0, r); x.moveTo(-r * 0.7, -r * 0.35); x.lineTo(0, -r); x.lineTo(r * 0.7, -r * 0.35); } // 위로
    else if (k === 1) { x.rect(-r * 0.8, -r * 0.8, r * 1.6, r * 1.6); }
    else if (k === 2) { x.moveTo(-r, r * 0.75); x.lineTo(0, -r * 0.9); x.lineTo(r, r * 0.75); x.closePath(); }
    else if (k === 3) { x.moveTo(-r, r * 0.6); x.quadraticCurveTo(-r * 0.4, -r, 0, 0); x.quadraticCurveTo(r * 0.4, r, r, -r * 0.6); }
    else if (k === 4) { x.moveTo(0, -r); x.lineTo(r, 0); x.lineTo(0, r); x.lineTo(-r, 0); x.closePath(); }
    else if (k === 5) x.arc(0, 0, r * 0.85, 0, 7);
    else if (k === 6) { x.moveTo(-r, 0); x.lineTo(r, 0); x.moveTo(0, -r); x.lineTo(0, r); }
    x.stroke();
  }
  function face(x, i, s, bump) {
    var j, n = 5, e = s * 0.13; x.fillStyle = bump ? '#fff' : '#fff'; x.fillRect(0, 0, s, s);
    if (i === 7) { // 보물 상자
      if (!bump) { x.fillStyle = '#c8812e'; x.fillRect(0, 0, s, s); x.fillStyle = '#a9651f'; for (j = 1; j < 4; j++) x.fillRect(0, j * s / 4 - 1.5, s, 3); x.fillStyle = '#ffd65a'; x.fillRect(0, 0, s, s * 0.12); x.fillRect(0, s * 0.88, s, s * 0.12); x.fillRect(0, s * 0.40, s, s * 0.11); x.fillRect(s * 0.06, 0, s * 0.12, s); x.fillRect(s * 0.82, 0, s * 0.12, s); x.fillStyle = '#fff0b0'; x.beginPath(); x.arc(s / 2, s * 0.47, s * 0.15, 0, 7); x.fill(); x.fillStyle = '#7a4412'; x.beginPath(); x.arc(s / 2, s * 0.45, s * 0.05, 0, 7); x.fill(); x.fillRect(s * 0.475, s * 0.45, s * 0.05, s * 0.10); }
      return;
    }
    for (j = 0; j < n; j++) { var X0 = e + j * (s - e * 2) / n, w = (s - e * 2) / n, g = x.createLinearGradient(X0, 0, X0 + w, 0); if (bump) { g.addColorStop(0, '#444'); g.addColorStop(0.3, '#fff'); g.addColorStop(0.7, '#fff'); g.addColorStop(1, '#444'); } else { g.addColorStop(0, 'rgba(0,0,0,.30)'); g.addColorStop(0.22, 'rgba(255,255,255,0)'); g.addColorStop(0.78, 'rgba(0,0,0,.04)'); g.addColorStop(1, 'rgba(0,0,0,.26)'); } x.fillStyle = g; x.fillRect(X0, e, w, s - e * 2); }
    if (!bump) { x.strokeStyle = 'rgba(0,0,0,.22)'; x.lineWidth = s * 0.02; x.strokeRect(e, e, s - e * 2, s - e * 2); x.fillStyle = 'rgba(0,0,0,.30)'; [[0.055, 0.055], [0.855, 0.055], [0.055, 0.855], [0.855, 0.855]].forEach(function (q) { A.rr(x, q[0] * s, q[1] * s, s * 0.09, s * 0.09, s * 0.02); x.fill(); });
      if (i < 7) { x.save(); x.strokeStyle = 'rgba(255,255,255,.92)'; mark(x, i, s); x.restore(); } }
  }
  var crate = K.pool(K.tile(CS - 1.2, CS - 1.2, 34, 3.4, 2), K.atlasMat(3, 128, function (x, i, s) { face(x, i, s); }, { r: 0.48, m: 0.12, env: 0.75, bump: 1.2 }, function (x, i, s) { face(x, i, s, 1); }), 300, { atlas: 3 });
  var ghost = K.cards(K.draw(64, 64, function (x) { x.fillStyle = 'rgba(255,255,255,.22)'; x.fillRect(4, 4, 56, 56); x.strokeStyle = '#fff'; x.lineWidth = 6; A.rr(x, 5, 5, 54, 54, 7); x.stroke(); }), 4, { order: 4 });
  var bar = K.cards(K.softTex, 12, { order: 26, add: true });

  /* 기중기: 달리는 도르래와 줄, 갈고리 */
  var trolley = K.mesh(K.merge([[K.rbox(58, 16, 40, 3, 1), '#d9482f', 0, 0, 0], [new T.CylinderGeometry(7, 7, 6, 14).rotateX(Math.PI / 2), '#33404f', -18, 7, 21], [new T.CylinderGeometry(7, 7, 6, 14).rotateX(Math.PI / 2), '#33404f', 18, 7, 21]]), steel, 200, GY - 22, 14, { cast: true });
  var rope = K.pool(new T.CylinderGeometry(1.5, 1.5, 1, 6), K.mat({ color: 0x2c333c, r: 0.6, m: 0.3 }), 4), hook = K.pool(K.rbox(30, 6, 12, 2.4, 1), K.mat({ color: 0xe9a72c, r: 0.4, m: 0.4 }), 1);

  /* 오른쪽 안내판과 아래 단추 */
  var SX = GX + BW + 14, SW = 540 - SX - 14, plate = K.mat({ vertexColors: true, r: 0.6, m: 0.1, env: 0.5 });
  function sign(y, h) { var L = [[K.rbox(SW, h, 12, 8, 2), '#f3ead8', 0, 0, 0], [K.rbox(SW - 12, h - 34, 6, 6, 2), '#33475c', 0, -11, 6]]; [[-1, 1], [1, 1]].forEach(function (q) { L.push([K.disc(3.2, 3, 1, 10), '#a88a52', q[0] * (SW / 2 - 9), q[1] * (h / 2 - 9), 5]); }); K.mesh(K.merge(L), plate, SX + SW / 2, y + h / 2, -8, { cast: true }); }
  sign(GY, 116); sign(GY + 130, 290); sign(GY + 434, 112);
  var keys = K.pool(K.rbox(76, 118, 24, 13, 3), K.mat({ r: 0.5, env: 0.6 }), 6);
  // 부두 바닥: 나무 갑판
  K.mesh((function () { var g = new T.PlaneGeometry(700, 170), u = g.attributes.uv, i; for (i = 0; i < u.count; i++) u.setXY(i, u.getY(i) * 170 / 420, u.getX(i) * 700 / 420); return g; })(), K.mat({ s: K.surf.wood({ a: '#a98a68', b: '#7c6148', planks: 8, rings: 4, gap: '#32231a', seed: 5 }), r: 0.85, env: 0.3, bump: 2 }), 270, 888, -24);
  // 부두 난간 말뚝과 밧줄
  (function () { var L = []; [430, 500].forEach(function (x, i) { L.push([K.lathe([[0, 0], [13, 0], [11, 6], [10, 26], [16, 32], [15, 38], [0, 40]], 20).rotateX(-Math.PI / 2), '#4a5563', x, -812, -6]); }); K.mesh(K.merge(L), steel, 0, 0, 0, { cast: true }); })();

  var fly = [], vis = { x: null, y: 0 }, ck = { y: 0 }, lv = 0, tc = new T.Color(), pr = {}, grey = '#6f7780';
  function colOf(st, v) { return v % 10 === 9 ? grey : v >= 10 ? '#ffffff' : st.COL[v - 1]; }
  function box(x, y, z, v, st, q) { q = q || {}; crate.add(x, y, z, { s: q.s, sx: q.sx, sy: q.sy, sz: q.sz, rx: q.rx, ry: q.ry, rz: q.rz, c: q.c || colOf(st, v), t: v >= 10 ? 7 : v % 10 === 9 ? 8 : v - 1 }); }
  function mini(st, t, x, y, s, dim) { var cs = st.ROT[t][0], a = 9, b = -9, c = 9, d = -9; cs.forEach(function (p) { a = Math.min(a, p[0]); b = Math.max(b, p[0]); c = Math.min(c, p[1]); d = Math.max(d, p[1]); }); cs.forEach(function (p) { box(x + (p[0] - (a + b) / 2) * s, y + (p[1] - (c + d) / 2) * s, 8, t + 1, st, { s: s / CS, c: dim ? tc.set(st.COL[t]).lerp(K.color('#33475c'), 0.62) : null }); }); }

  function draw(st, dt) {
    var i, j, v, q, x, y, t;
    while (st.ev.length) event(st.ev.shift(), st);
    // 시간의 흐름
    lv += (Math.min(5, (st.level - 1) * 0.5) - lv) * Math.min(1, dt * 0.8);
    var L = Math.min(4, Math.floor(lv)), f = lv - L, mixc = function (u, k) { u.set(DAY[L][k]).lerp(K.color(DAY[L + 1][k]), f); };
    mixc(U.a.value, 0); mixc(U.b.value, 1); mixc(U.s.value, 2); mixc(U.k.value, 3); U.n.value = Math.max(0, lv - 4); U.y.value = lv < 1.5 ? 0.62 + lv * 0.2 : lv < 4 ? 0.92 - (lv - 1.5) * 0.23 : 0.80;
    K.sun.intensity = LIT[L] + (LIT[L + 1] - LIT[L]) * f; K.hemi.intensity = HEM[L] + (HEM[L + 1] - HEM[L]) * f; K.sun.color.set(KEYC[L]).lerp(K.color(KEYC[L + 1]), f);
    // 쌓인 상자
    if (st.grid) for (y = HID; y < ROWS; y++) {
      if (st.clearT > 0 && st.clearRows.indexOf(y) >= 0) continue;
      for (x = 0; x < COLS; x++) {
        v = st.grid[y][x]; if (!v) continue; var z = 0, sy = 1, rz = 0;
        for (i = 0; i < st.pops.length; i++) { q = st.pops[i]; if (q.x === x && q.y === y) { t = q.t / 0.24; z = 7 * (1 - t); sy = 1 - 0.12 * Math.sin(Math.min(1, t) * Math.PI); } }
        if (v % 10 === 9) { rz = (K.rnd(y * 10 + x) - 0.5) * 0.12; z = -3; }
        if (st.fallRow && y <= st.fallRow.y) { t = st.fallRow.t; z += 0; }
        box(GX + (x + 0.5) * CS, GY + (y - HID + 0.5) * CS - (st.fallT > 0 && y <= st.fallY ? st.fallN * CS * st.fallT * st.fallT : 0), z, v, st, { sy: sy, rz: rz });
      }
    }
    // 지금 조각: 칸 사이를 부드럽게
    var c = st.cur;
    if (c) {
      if (vis.c !== c) { vis.c = c; vis.x = c.x; vis.y = c.y - 0.6; }
      vis.x += (c.x - vis.x) * Math.min(1, dt * 34); vis.y += (c.y - vis.y) * Math.min(1, dt * 30); if (Math.abs(vis.y - c.y) > 3) vis.y = c.y;
      var cs = st.ROT[c.t][c.r], top = 9, a = 9, b = -9, flick = st.lockT > 0 ? 3 * Math.sin(st.lockT * 26) : 0;
      if (vis.r !== c.r || vis.rc !== c) { vis.spin = vis.rc === c ? ((c.r - vis.r + 4) % 4 === 1 ? 1 : -1) * 0.7 : 0; vis.r = c.r; vis.rc = c; } vis.spin *= Math.exp(-dt * 22);
      var n = (st.N[c.t] - 1) / 2, co = Math.cos(vis.spin), si = Math.sin(vis.spin);
      for (i = 0; i < 4; i++) {
        var rx = cs[i][0] - n, ry = cs[i][1] - n, yy = vis.y + n + ry * co + rx * si * -1, xx = vis.x + n + rx * co + ry * si; top = Math.min(top, cs[i][1]); a = Math.min(a, cs[i][0]); b = Math.max(b, cs[i][0]);
        if (yy >= HID - 0.8) box(GX + (xx + 0.5) * CS, GY + (yy - HID + 0.5) * CS, 5 + flick, c.star === i ? c.t + 11 : c.t + 1, st, { rz: vis.spin });
        var gyy = st.gy + cs[i][1]; if (gyy >= HID && st.gy !== c.y) ghost.add(GX + (c.x + cs[i][0] + 0.5) * CS, GY + (gyy - HID + 0.5) * CS, -14, CS - 3, CS - 3, tc.set(st.COL[c.t]).lerp(K.color('#ffffff'), 0.35).getStyle(), 0.95);
      }
      var mx = GX + (vis.x + (a + b) / 2 + 0.5) * CS, ty = Math.max(GY - 6, GY + (vis.y + top - HID) * CS); ck.y += (ty - ck.y) * Math.min(1, dt * 24);
      trolley.position.x += (mx - trolley.position.x) * Math.min(1, dt * 16);
    } else ck.y += (GY + 14 - ck.y) * Math.min(1, dt * 14);
    var hx = trolley.position.x, y0 = GY - 14, len = Math.max(4, ck.y - y0 - 4); rope.add(hx - 11, y0 + len / 2, 14, { sy: len, sx: 1, sz: 1 }); rope.add(hx + 11, y0 + len / 2, 14, { sy: len, sx: 1, sz: 1 }); hook.add(hx, ck.y - 3, 14);
    // 날아가는 상자
    for (i = fly.length - 1; i >= 0; i--) { q = fly[i]; q.t += dt; if (q.t < 0) { box(q.x, q.y, 0, q.v, st); continue; } if (q.t > q.life) { fly.splice(i, 1); continue; } q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vz *= 1 - 1.5 * dt; box(q.x, q.y, q.z, q.v, st, { rx: q.wx * q.t, ry: q.wy * q.t, rz: q.wz * q.t, s: Math.min(1, (q.life - q.t) * 5) }); }
    // 안내판
    if (st.holdT >= 0) mini(st, st.holdT, SX + SW / 2, GY + 70, 23, !st.canHold);
    if (st.queue) for (i = 0; i < 3; i++) mini(st, st.queue[i], SX + SW / 2, GY + 130 + 80 + i * 78, i ? 21 : 27, false);
    for (i = 0; i < 6; i++) { var on = st.btn[i]; pr[i] = (pr[i] || 0) + ((on ? 1 : 0) - (pr[i] || 0)) * Math.min(1, dt * 26); keys.add(GX + i * 86 + 39, 884, -4 - pr[i] * 12, { c: i === 4 ? '#e2573f' : i === 5 ? '#4c8fae' : '#f0e4cc' }); }
  }
  function event(e, st) {
    var i;
    if (e.k === 'lock') { e.cells.forEach(function (c) { if (c[1] >= HID) K.burst(GX + (c[0] + 0.5) * CS, GY + (c[1] - HID + 1) * CS, 14, '#d8d2c4', e.hard ? 2 : 1, 'puff', { spd: 80, up: 60, size: 24, life: 0.45, o: 0.45 }); }); if (e.hard) { K.kick(0, 150, -120); e.cells.forEach(function (c) { K.burst(GX + (c[0] + 0.5) * CS, GY + (c[1] - HID + 1) * CS, 16, ['#ffcf70', '#fff'], 2, 'star', { spd: 150, up: 80, size: 20, life: 0.35 }); }); } }
    else if (e.k === 'clear') {
      e.cells.forEach(function (c) { var d = Math.abs(c[0] - 4.5), s = c[0] < 4.5 ? -1 : 1; fly.push({ x: GX + (c[0] + 0.5) * CS, y: GY + (c[1] - HID + 0.5) * CS, z: 4, v: c[2], t: -(4.5 - Math.abs(4.5 - c[0])) * 0 - d * 0.018, life: 0.95, vx: s * (90 + d * 60) + (Math.random() - 0.5) * 80, vy: -170 - Math.random() * 190, vz: 220 + Math.random() * 220, g: 1300, wx: A.rand(-7, 7), wy: A.rand(-7, 7), wz: A.rand(-5, 5) }); });
      e.rows.forEach(function (r) { K.burst(GX + BW / 2, GY + (r - HID + 0.5) * CS, 24, ['#fff4d0', '#ffd873'], 9, 'star', { spd: 380, up: 200, size: 34, life: 0.6, spread: 160 }); K.burst(GX + BW / 2, GY + (r - HID + 0.5) * CS, 20, '#cfc8ba', 5, 'puff', { spd: 260, up: 80, size: 46, life: 0.6, spread: 260, o: 0.5 }); });
      K.kick(0, 200 + e.n * 170, -260 * e.n);
      if (e.n === 4) { K.ring(e.x, e.y, 50, '#fff0b8', 330, 0.7); for (i = 0; i < 4; i++) K.burst(GX + 60 + i * 80, e.y, 60, st.COL, 20, 'conf', { spd: 340, up: 520, vy: -260, size: 13, life: 1.7, g: 500, floor: -400 }); }
    } else if (e.k === 'lift') { e.cells.forEach(function (c) { fly.push({ x: GX + (c[0] + 0.5) * CS, y: GY + (c[1] - HID + 0.5) * CS, z: 30, v: c[2], t: 0, life: 1.05, vx: 0, vy: -60, vz: 130, g: -2300, wx: 0, wy: 0, wz: 0 }); }); K.kick(0, -400, -300); K.burst(GX + BW / 2, GY + BH, 30, '#ffe7a8', 16, 'star', { spd: 300, up: 200, size: 34, life: 0.8, spread: 300 }); }
    else if (e.k === 'chest') { K.burst(e.x, e.y, 40, ['#ffd45e', '#fff2b0'], 16, 'star', { spd: 220, up: 260, size: 38, life: 0.8 }); K.ring(e.x, e.y, 40, '#ffd45e', 90, 0.45); }
    else if (e.k === 'die') { K.kick(700, 0, -900); }
    else if (e.k === 'reset') { fly.length = 0; K.clearFx(); }
  }
  return K.scene(draw);
});
