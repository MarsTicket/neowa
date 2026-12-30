/* 핀볼 3D 장면: 보물섬 지도가 그려진 나무 핀볼 기계 (게임 규칙과 판 모양은 docs/tools/games/pinball.js, 그림은 여기)
   - 좌표: x = 게임 x - 272, z = 게임 y - 505, y = 판에서의 높이
   - 벽·고무·철사 길은 게임이 넘겨준 모양 그대로 세움. 지도 그림은 여기서 캔버스에 그림 */
Arcade.G3D.define('pinball', function (X) {
  'use strict';
  var THREE = X.THREE, A = Arcade, scene = X.scene, OX = 272, OZ = 505;
  var K = A.G3D.kit(X, { seed: 31, gravity: -1300, look: { sat: 0.98, con: 1.08, vig: 0.34, bloom: 0.55, th: 1.15 } }), HI = K.hi, F = K.fx, B = K.build;
  var cam = K.cam = new THREE.PerspectiveCamera(30, 1, 60, 7000);
  var sky = K.sky({ top: '#5a4638', hor: '#e8b880', bot: '#3a2a22', sun: '#ffe2b4', sunK: 1.4, dir: [-0.5, 0.7, -0.4], cloud: 0, env: 0.8, boxes: [{ w: 16, h: 5, c: '#fff1d8', k: 5, p: [0, 11, -7] }, { w: 5, h: 12, c: '#ffd9a0', k: 3, p: [-13, 6, 3] }, { w: 5, h: 12, c: '#a8d4ff', k: 2, p: [13, 6, 3] }] }); sky.mesh.visible = false;
  scene.background = new THREE.Color('#2a1d18'); scene.add(new THREE.HemisphereLight('#ffe9d2', '#7a5a48', 0.85)); K.look.exp = 1.04;
  var sun = K.sun({ c: '#ffeacb', i: 2.5, dir: [-0.42, 0.86, 0.28], area: [420, 560], far: 2000, soft: 2.4, nb: 0.7, bias: -0.0006 });
  function gx(x) { return x - OX; } function gz(y) { return y - OZ; }

  /* ---------- 지도 그림 ---------- */
  var map = K.tex(1024, 1740, function (c, w, h) {
    var s = w / 524, i, j, a; c.scale(s, s); c.translate(-10, -60); function rnd() { return K.rnd(); }
    c.fillStyle = '#d9bd84'; c.fillRect(0, 0, 560, 980); for (i = 0; i < 900; i++) { c.fillStyle = 'rgba(' + (i % 2 ? '120,80,40' : '255,240,200') + ',' + (0.02 + rnd() * 0.05) + ')'; c.beginPath(); c.arc(rnd() * 560, 40 + rnd() * 940, 4 + rnd() * 26, 0, 7); c.fill(); }
    function blobP(cx, cy, r, n, sd, sy) { c.beginPath(); for (var k = 0; k <= 60; k++) { var t = k / 60 * 6.2832, q = r * (1 + 0.10 * Math.sin(t * n + sd) + 0.06 * Math.sin(t * (n * 2 + 1) + sd * 2)); c[k ? 'lineTo' : 'moveTo'](cx + Math.cos(t) * q, cy + Math.sin(t) * q * (sy || 0.72)); } c.closePath(); }
    c.fillStyle = '#2f8f9a'; blobP(258, 560, 214, 3, 1.2, 0.86); c.fill(); c.save(); c.clip(); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 2; for (j = 0; j < 26; j++) for (i = 0; i < 16; i++) { var x = 20 + i * 34 + (j % 2) * 17, y = 360 + j * 16; c.beginPath(); c.moveTo(x - 8, y); c.quadraticCurveTo(x - 4, y - 5, x, y); c.quadraticCurveTo(x + 4, y + 5, x + 8, y); c.stroke(); } c.restore();
    c.strokeStyle = 'rgba(90,55,25,.55)'; c.lineWidth = 3; blobP(258, 560, 214, 3, 1.2, 0.86); c.stroke(); c.fillStyle = '#e8cf8e'; blobP(262, 572, 122, 4, 0.4, 0.7); c.fill(); c.strokeStyle = '#7a5530'; c.lineWidth = 2.5; c.stroke(); c.fillStyle = '#7fae5a'; blobP(270, 566, 78, 5, 2, 0.62); c.fill(); c.stroke();
    c.fillStyle = '#8a6a4a'; [[240, 552, 26], [268, 540, 36], [298, 556, 24]].forEach(function (m) { c.beginPath(); c.moveTo(m[0] - m[2] * 0.7, m[1] + 14); c.lineTo(m[0], m[1] - m[2]); c.lineTo(m[0] + m[2] * 0.7, m[1] + 14); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#fff6e0'; c.beginPath(); c.moveTo(m[0] - m[2] * 0.2, m[1] - m[2] * 0.6); c.lineTo(m[0], m[1] - m[2]); c.lineTo(m[0] + m[2] * 0.2, m[1] - m[2] * 0.6); c.fill(); c.fillStyle = '#8a6a4a'; });
    c.setLineDash([9, 8]); c.strokeStyle = '#a8322a'; c.lineWidth = 4; c.beginPath(); c.moveTo(255, 760); c.bezierCurveTo(180, 700, 330, 660, 250, 616); c.bezierCurveTo(200, 590, 180, 520, 176, 478); c.stroke(); c.setLineDash([]); c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(302, 584); c.lineTo(322, 604); c.moveTo(322, 584); c.lineTo(302, 604); c.stroke();
    // 나침반
    c.save(); c.translate(258, 716); c.strokeStyle = '#7a5530'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 44, 0, 7); c.stroke(); c.beginPath(); c.arc(0, 0, 50, 0, 7); c.stroke(); for (i = 0; i < 8; i++) { a = i * Math.PI / 4; var L = i % 2 ? 26 : 42; [-1, 1].forEach(function (k) { c.fillStyle = k > 0 ? (i === 6 ? '#a8322a' : '#5a3c22') : '#f0dcae'; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * L, Math.sin(a) * L); c.lineTo(Math.cos(a + k * 0.5) * 11, Math.sin(a + k * 0.5) * 11); c.closePath(); c.fill(); }); } c.restore();
    // 배, 고래 꼬리
    function ship(x, y, k) { c.save(); c.translate(x, y); c.scale(k, k); c.fillStyle = '#7a4a2a'; c.beginPath(); c.moveTo(-30, 0); c.quadraticCurveTo(-24, 20, 0, 20); c.quadraticCurveTo(26, 20, 34, -4); c.closePath(); c.fill(); c.strokeStyle = '#4a2c18'; c.lineWidth = 2.5; c.stroke(); c.beginPath(); c.moveTo(-8, 0); c.lineTo(-8, -44); c.moveTo(14, 0); c.lineTo(14, -34); c.stroke(); c.fillStyle = '#fdf3da'; c.beginPath(); c.moveTo(-26, -8); c.quadraticCurveTo(-2, -22, -24, -40); c.lineTo(4, -40); c.quadraticCurveTo(14, -22, 4, -8); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#a8322a'; c.beginPath(); c.moveTo(-8, -44); c.lineTo(8, -50); c.lineTo(-8, -56); c.fill(); c.restore(); }
    ship(386, 612, 1); ship(120, 610, 0.8);
    // 위쪽 구름과 해
    c.fillStyle = 'rgba(190,80,40,.85)'; c.save(); c.translate(268, 300); for (i = 0; i < 16; i++) { c.rotate(Math.PI / 8); c.beginPath(); c.moveTo(104, -9); c.lineTo(134 + (i % 2) * 18, 0); c.lineTo(104, 9); c.fill(); } c.restore(); c.fillStyle = '#e9a83a'; c.beginPath(); c.arc(268, 300, 98, 0, 7); c.fill(); c.fillStyle = '#f2c25a'; c.beginPath(); c.arc(268, 300, 84, 0, 7); c.fill();
    c.fillStyle = '#7a3a22'; c.font = '800 40px "Pretendard Variable",Pretendard,system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); c.translate(258, 652); c.fillText('보 물 섬', 0, 0); c.restore();
    // 가장자리 무늬
    c.strokeStyle = '#7a4a26'; c.lineWidth = 5; c.beginPath(); c.moveTo(64, 940); c.lineTo(64, 400); c.stroke(); c.fillStyle = '#5a3420'; c.fillRect(486, 200, 40, 800); c.fillStyle = 'rgba(232,190,110,.8)'; for (i = 0; i < 9; i++) { c.beginPath(); c.moveTo(493, 860 - i * 60); c.lineTo(503, 842 - i * 60); c.lineTo(513, 860 - i * 60); c.fill(); }
    c.fillStyle = 'rgba(60,30,12,.35)'; c.fillRect(0, 930, 560, 60);
  });
  var fg = new THREE.PlaneGeometry(524, 890); fg.rotateX(-Math.PI / 2); K.mesh(fg, K.std({ map: map, c: '#cfc4b4', r: 0.24, key: 'pf' }), { recv: 1, p: [0, 0, 0] });

  /* ---------- 재질 ---------- */
  var solid = K.std({ vc: 1, grain: [50, 0.12, 0.1] }), glossy = K.std({ vc: 1, key: 'gl' }), chrome = new THREE.MeshStandardMaterial({ color: 0xe8edf2, metalness: 1, roughness: 0.16 }), wood = K.std({ vc: 1, r: 0.5, key: 'pw', grain: [18, 0.32, 0.12] });
  var RUB = '#c23a2c', WD = '#8a5530', WD2 = '#b07a48';
  // 기계 몸통
  var cab = B(); [-1, 1].forEach(function (s) { cab.add(K.box(30, 90, 960, 7), { c: '#6d3d24', c2: '#8a5230', r: 0.45, p: [s * 279, 8, 0], ao: [-30, 30, 0.65] }); cab.add(K.box(9, 5, 962, 2, 1), { c: '#e2c27a', m: 0.85, r: 0.25, p: [s * 279, 54, 0] }); });
  cab.add(K.box(588, 90, 30, 7), { c: '#6d3d24', c2: '#8a5230', r: 0.45, p: [0, 8, -466] }).add(K.box(588, 70, 60, 10), { c: '#6d3d24', c2: '#8a5230', r: 0.45, p: [0, 0, 476] }).add(K.box(588, 5, 9, 2, 1), { c: '#e2c27a', m: 0.85, r: 0.25, p: [0, 54, -466] }).add(K.box(560, 6, 12, 2, 1), { c: '#e2c27a', m: 0.85, r: 0.25, p: [0, 38, 474] }).add(K.box(640, 300, 1010, 16), { c: '#7a452a', p: [0, -170, 0] });
  // 위쪽 모서리를 메우는 둥근 나무판 + 아래 덮개
  (function () { var o = [[-262, -446]], i, a; for (i = 0; i <= 30; i++) { a = Math.PI + Math.PI * i / 30; o.push([Math.cos(a) * 252, 318 - OZ + Math.sin(a) * 252]); } o.push([262, 318 - OZ], [262, -452], [-262, -452]); o[0] = [-262, 318 - OZ]; var g = K.plate(o.map(function (p) { return [p[0], -p[1]]; }), 34, 2); g.rotateX(-Math.PI / 2); cab.add(g, { c: WD, r: 0.42, p: [0, 17, 0] }); })();
  [[[24, 940], [24, 850], [48, 850], [58, 940]], [[214, 940], [200, 912], [310, 912], [296, 940]]].forEach(function () {}); cab.add(K.box(150, 20, 22, 4), { c: '#c9a04a', m: 0.8, r: 0.3, p: [gx(255), 9, gz(948)] });
  K.mesh(cab.done(), wood, { cast: 1, recv: 1 });
  var built = false, laneL = [], flip = {}, bump = [], tgM = [], lid, coins, spinM, slM = [], gateM, plunger, spring, cannon, chestG, lamp, wall;
  function seg(b, w, h, t, c, y) { var x1 = gx(w[0]), z1 = gz(w[1]), x2 = gx(w[2]), z2 = gz(w[3]), l = Math.hypot(x2 - x1, z2 - z1); b.add(K.box(l + t * 0.8, h, t, Math.min(3, t * 0.4), 1), { c: c, r: 0.45, p: [(x1 + x2) / 2, (y || 0) + h / 2, (z1 + z2) / 2], q: [0, -Math.atan2(z2 - z1, x2 - x1), 0] }); }
  function build(s) {
    built = true; var W = s.walls, b = B(), m = B(), i, g;
    for (i = 0; i < 4; i++) if (i !== 0 && i !== 1) seg(b, W[i], 30, 9, WD); for (i = 4; i < 8; i++) seg(b, W[i], 24, 8, WD2); seg(m, W[8], 26, 5, '#e6ebf0'); seg(m, W[9], 26, 5, '#e6ebf0');
    for (i = 10; i < 14; i++) { seg(b, W[i], 20, 7, '#f0e2c0'); [W[i][1], W[i][3]].forEach(function (y) { b.add(K.cyl(6, 6, 24, 14), { c: RUB, r: 0.6, p: [gx(W[i][0]), 12, gz(y)] }); }); }
    // 비탈 입구: 파란 유리판
    [14, 15, 16].forEach(function (k) { seg(m, W[k], 34, 4, '#d8dee6'); });
    [[58, 700], [452, 700], [70, 372], [380, 446], [430, 446], [486, 300]].forEach(function (p) { b.add(K.cyl(4, 4, 30, 12), { c: '#e6ebf0', m: 0.9, r: 0.2, p: [gx(p[0]), 15, gz(p[1])] }); b.add(K.torus(6, 3.4, 10, 20), { c: RUB, r: 0.6, p: [gx(p[0]), 14, gz(p[1])], q: [Math.PI / 2, 0, 0] }); });
    wall = K.mesh(b.done(), solid, { cast: 1, recv: 1 }); K.mesh(m.done(), chrome, { cast: 1, recv: 1 });
    // 비탈 바닥과 철사 길
    var rp = B(); rp.add(K.box(36, 3, 118, 1, 1), { c: '#2f86d8', r: 0.12, p: [gx(405), 15, gz(388)], q: [0.26, 0, 0] }); for (i = 0; i < 3; i++) [-1, 1].forEach(function (q) { rp.add(K.box(17, 1.5, 6), { c: '#fff4d0', e: 0.5, p: [gx(405) + q * 6.6, 11 + i * 8, gz(420 - i * 30)], q: [0.26, q * -0.6, 0] }); }); K.mesh(rp.done(), glossy, { cast: 1, recv: 1 });
    var pts = s.path.slice(1), cv = new THREE.CatmullRomCurve3(pts.map(function (p) { return new THREE.Vector3(gx(p[0]), p[2], gz(p[1])); })), n = 70, A1 = [], A2 = [], A3 = [], A4 = [], T = new THREE.Vector3(), P0 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), R0 = new THREE.Vector3(), rb = B();
    for (i = 0; i <= n; i++) { cv.getPointAt(i / n, P0); cv.getTangentAt(i / n, T); R0.crossVectors(T, up).normalize(); [[A1, 7.5, 1], [A2, -7.5, 1], [A3, 16, 13], [A4, -16, 13]].forEach(function (q) { q[0].push([P0.x + R0.x * q[1], P0.y + q[2], P0.z + R0.z * q[1]]); }); if (i % 6 === 3) { var ho = K.torus(17, 1.3, 6, 16, Math.PI); rb.add(ho, { c: '#fff', p: [P0.x, P0.y + 14, P0.z], q: [0, Math.atan2(T.x, T.z), Math.PI] }); if (i % 12 === 3 && P0.y > 20) rb.add(K.cyl(2, 2, P0.y, 8), { c: '#fff', p: [P0.x + R0.x * 17, P0.y / 2, P0.z + R0.z * 17] }); } }
    [A1, A2, A3, A4].forEach(function (q, k) { K.mesh(K.tube(q, k < 2 ? 1.7 : 1.4, 120, 6), chrome, { cast: 1 }); }); K.mesh(rb.done(), chrome, { cast: 1 });
    // 범퍼: 나무통 + 색 모자
    s.B.forEach(function (o, k) { var col = ['#c8382a', '#2b7f9e', '#d6952a'][k], base = B().add(K.lathe([[0, 0], [o.r - 5, 0], [o.r - 2, 6], [o.r - 3, 26], [o.r - 8, 30], [0, 30]], 32), { c: '#a56a3a', r: 0.6, ao: [0, 26, 0.6] }).add(K.torus(o.r - 2.5, 1.6, 8, 32), { c: '#c9ced4', m: 0.9, r: 0.25, p: [0, 7, 0], q: [Math.PI / 2, 0, 0] }).add(K.torus(o.r - 3, 1.6, 8, 32), { c: '#c9ced4', m: 0.9, r: 0.25, p: [0, 22, 0], q: [Math.PI / 2, 0, 0] }).done(); K.mesh(base, solid, { cast: 1, recv: 1, p: [gx(o.x), 0, gz(o.y)] });
      var st = [], j; for (j = 0; j < 10; j++) { var a = j / 10 * 6.283 - 1.571, r = j % 2 ? 7 : 16; st.push([Math.cos(a) * r, Math.sin(a) * r]); } var sg = K.plate(st, 3, 0.8); sg.rotateX(-Math.PI / 2);
      var cap = K.mesh(B().add(K.lathe([[0, 47], [20, 45.5], [o.r - 4, 41], [o.r + 3, 34], [o.r + 3, 31], [0, 31]], 36), { c: col, r: 0.2 }).add(K.lathe([[17, 47.4], [20, 46.6], [22, 45.8]], 36), { c: '#fff4d8', r: 0.3 }).add(sg, { c: '#fff4d8', r: 0.3, p: [0, 48, 0] }).done(), glossy, { cast: 1, p: [gx(o.x), 0, gz(o.y)] });
      var ring = K.mesh(new THREE.TorusGeometry(o.r + 4, 3.4, 10, 36), chrome, { cast: 1, p: [gx(o.x), 25, gz(o.y)], q: [Math.PI / 2, 0, 0] }), li = K.mesh(new THREE.TorusGeometry(o.r - 1, 2.4, 8, 32), new THREE.MeshBasicMaterial({ color: 0xffe0a0, toneMapped: false }), { p: [gx(o.x), 30, gz(o.y)], q: [Math.PI / 2, 0, 0] }); bump.push({ cap: cap, ring: ring, li: li }); });
    // 막대
    ['L', 'R'].forEach(function (k) { var f = s.FL[k], o = [], j; for (j = 0; j <= 12; j++) { var a = Math.PI / 2 + Math.PI * j / 12; o.push([Math.cos(a) * 11, Math.sin(a) * 11]); } for (j = 0; j <= 10; j++) { a = -Math.PI / 2 + Math.PI * j / 10; o.push([f.len + Math.cos(a) * 6.5, Math.sin(a) * 6.5]); } g = K.plate(o, 18, 2); g.rotateX(-Math.PI / 2); var g2 = K.plate(o.map(function (p) { return [p[0] * 1.02, p[1] * 1.12]; }), 8, 2); g2.rotateX(-Math.PI / 2); flip[k] = K.mesh(B().add(g, { c: '#fdf6e6', r: 0.25, p: [0, 14, 0] }).add(g2, { c: RUB, r: 0.6, p: [0, 13, 0] }).add(K.cyl(6, 6, 5, 16), { c: '#d8dee6', m: 0.9, r: 0.25, p: [0, 25, 0] }).add(K.box(52, 2, 4, 1, 1), { c: RUB, p: [40, 23.4, 0] }).done(), glossy, { cast: 1, recv: 1, p: [gx(f.x), 0, gz(f.y)] }); });
    // 세모 고무 + 위 덮개
    [[[96, 660], [96, 752], [146, 792]], [[414, 660], [414, 752], [364, 792]]].forEach(function (t, k) { var pt = t.map(function (p) { return [gx(p[0]), -gz(p[1])]; }), cxm = (pt[0][0] + pt[1][0] + pt[2][0]) / 3, cym = (pt[0][1] + pt[1][1] + pt[2][1]) / 3, inn = pt.map(function (p) { return [cxm + (p[0] - cxm) * 0.86, cym + (p[1] - cym) * 0.86]; }), b2 = B(); if (k) inn.reverse(); g = K.plate(inn, 3, 0.8); g.rotateX(-Math.PI / 2); b2.add(g, { c: k ? '#2b7f9e' : '#d6952a', r: 0.15, p: [0, 27, 0] }); g = K.plate(inn.map(function (p) { return [cxm + (p[0] - cxm) * 0.5, cym + (p[1] - cym) * 0.5]; }), 1, 0.2); g.rotateX(-Math.PI / 2); b2.add(g, { c: '#fff4d8', r: 0.3, p: [0, 29, 0] }); for (var j = 0; j < 3; j++) { b2.add(K.cyl(5, 5, 26, 14), { c: '#e6ebf0', m: 0.9, r: 0.2, p: [inn[j][0], 13, -inn[j][1]] }); if (j !== 2) { var q = (j + 1) % 3, x1 = pt[j][0], z1 = -pt[j][1], x2 = pt[q][0], z2 = -pt[q][1]; b2.add(K.cyl(3.6, 3.6, Math.hypot(x2 - x1, z2 - z1), 10), { c: RUB, r: 0.6, p: [(x1 + x2) / 2, 14, (z1 + z2) / 2], q: [Math.PI / 2, 0, -Math.atan2(x2 - x1, z2 - z1)] }); } } K.mesh(b2.done(), glossy, { cast: 1, recv: 1 });
      var l = Math.hypot(pt[2][0] - pt[0][0], pt[2][1] - pt[0][1]), act = K.mesh(B().add(K.cyl(4, 4, l, 10), { c: RUB, r: 0.6, q: [Math.PI / 2, 0, 0] }).done(), solid, { cast: 1, p: [(pt[0][0] + pt[2][0]) / 2, 14, -(pt[0][1] + pt[2][1]) / 2], q: [0, Math.atan2(pt[2][0] - pt[0][0], -(pt[2][1] - pt[0][1])), 0] }); act.bx = act.position.x; act.k = k; slM.push(act); });
    // 표적, 문, 회전판, 상자, 대포, 발사 손잡이
    [470, 516, 562].forEach(function (y) { tgM.push(K.mesh(B().add(K.box(7, 38, 38, 2.5, 1), { c: '#fdf3da', r: 0.4, p: [0, 19, 0] }).add(K.cyl(12, 12, 1.4, 20), { c: '#c23a2c', p: [-4, 21, 0], q: [0, 0, Math.PI / 2] }).add(K.cyl(5.5, 5.5, 2, 16), { c: '#ffd34d', e: 0.4, p: [-4.4, 21, 0], q: [0, 0, Math.PI / 2] }).done(), glossy, { cast: 1, recv: 1, p: [gx(480), 0, gz(y)] })); });
    gateM = K.mesh(B().add(K.box(40, 22, 2.4, 1, 1), { c: '#d8dee6', p: [-17, 13, 0] }).done(), chrome, { cast: 1, p: [gx(519), 2, gz(262)], q: [0, 0.85, 0] });
    spinM = K.mesh(B().add(K.box(40, 30, 3, 1.4, 1), { c: '#e0b040', m: 0.7, r: 0.25 }).add(K.box(22, 12, 4), { c: RUB, r: 0.4 }).done(), glossy, { cast: 1, p: [gx(47), 22, gz(330)] });
    chestG = new THREE.Group(); chestG.position.set(gx(160), 0, gz(440)); chestG.rotation.y = -0.42; scene.add(chestG);
    var cb = B().add(K.box(84, 26, 48, 3), { c: '#8a5530', r: 0.7, p: [0, 13, 0], ao: [0, 26, 0.6] }); [-30, 0, 30].forEach(function (x) { cb.add(K.box(7, 28, 50, 1, 1), { c: '#c9a04a', m: 0.8, r: 0.3, p: [x, 13.4, 0] }); }); cb.add(K.box(76, 2, 40), { c: '#1c120c', p: [0, 26, 0] }); K.mesh(cb.done(), glossy, { cast: 1, recv: 1, to: chestG });
    var lg = new THREE.CylinderGeometry(24, 24, 84, 20, 1, false, 0, Math.PI); lg.rotateZ(Math.PI / 2); lg.rotateX(0); var lb = B().add(lg, { c: '#9a6238', r: 0.65, p: [0, 0, 24], q: [-Math.PI / 2 + Math.PI / 2, 0, 0], s: [1, 0.8, 1] }); [-30, 0, 30].forEach(function (x) { var hg = new THREE.CylinderGeometry(25.2, 25.2, 7, 20, 1, false, 0, Math.PI); hg.rotateZ(Math.PI / 2); lb.add(hg, { c: '#c9a04a', m: 0.8, r: 0.3, p: [x, 0, 24], s: [1, 0.8, 1] }); }); lb.add(K.box(14, 16, 5, 2, 1), { c: '#ffd34d', m: 0.7, r: 0.25, p: [0, 0, 50] }); lid = K.mesh(lb.done(), glossy, { cast: 1, to: chestG, p: [0, 26, -24] });
    var cg = B(); for (i = 0; i < 26; i++) cg.add(K.cyl(7, 7, 2.4, 14), { c: i % 4 ? '#ffce45' : '#fff0b0', m: 0.8, r: 0.25, e: 0.25, p: [K.rr(-32, 32), 25 + K.rnd() * 7, K.rr(-15, 15)], q: [K.rr(-0.6, 0.6), 0, K.rr(-0.6, 0.6)] }); cg.add(K.ball(6, 10, 8), { c: '#e0384a', r: 0.1, p: [-14, 34, 4] }).add(K.ball(5, 10, 8), { c: '#3aa6e0', r: 0.1, p: [16, 33, -2] }); coins = K.mesh(cg.done(), glossy, { to: chestG });
    cannon = K.mesh(B().add(K.lathe([[0, -26], [11, -24], [13, -16], [11, -8], [10, 20], [13, 24], [13, 30], [8, 30], [7, 18], [0, 16]], 24), { c: '#30363e', m: 0.8, r: 0.35, q: [-Math.PI / 2, 0, 0], p: [0, 13, 0] }).add(K.box(30, 9, 34, 2, 1), { c: WD2, p: [0, 4, 6] }).done(), glossy, { cast: 1, p: [gx(41), 0, gz(944)] });
    plunger = K.mesh(B().add(K.cyl(4, 4, 90, 12), { c: '#d8dee6', m: 0.9, r: 0.2, p: [0, 12, 48], q: [Math.PI / 2, 0, 0] }).add(K.cyl(10, 10, 8, 18), { c: RUB, r: 0.4, p: [0, 12, 0], q: [Math.PI / 2, 0, 0] }).done(), glossy, { cast: 1, p: [gx(503), 0, gz(930)] });
    // 모서리 장식: 야자섬과 등대
    var lf = B(), dg = B().add(K.rough(K.ball(40, 18, 10), 0.06, 0.1, 2), { c: '#e2c684', r: 0.95, p: [-222, 34, -404], s: [1, 0.4, 0.8] }); for (i = 0; i < 5; i++) dg.add(K.cyl(4 - i * 0.3, 5 - i * 0.3, 18, 8), { c: '#8f6d4c', p: [-226 + i * i * 1.2, 56 + i * 15, -406] }); for (i = 0; i < 8; i++) { var lp = new THREE.PlaneGeometry(52, 13, 6, 2), pp = lp.attributes.position; for (var j = 0; j < pp.count; j++) { var u = (pp.getX(j) + 26) / 52, w = pp.getY(j); pp.setXYZ(j, u * 50, 10 * Math.sin(u * 2.5) - u * u * 24 - Math.abs(w) * 0.5, w * (1 - u * 0.85) * (0.4 + 1.6 * Math.min(1, u * 3))); } lp.computeVertexNormals(); lf.add(lp, { c: '#3f8a35', c2: '#7dbb4e', r: 0.8, p: [-206, 130, -406], q: [0, i * 0.785, 0] }); }
    dg.add(K.cyl(15, 20, 74, 18), { c: '#fdf6e6', r: 0.7, p: [224, 71, -404] }).add(K.cyl(17.6, 18.8, 16, 18), { c: RUB, p: [224, 62, -404] }).add(K.cyl(15.6, 16.8, 14, 18), { c: RUB, p: [224, 96, -404] }).add(K.cyl(20, 20, 4, 18), { c: '#4a3428', p: [224, 109, -404] }).add(K.cyl(10, 10, 18, 14), { c: '#ffe8a8', e: 1.4, p: [224, 119, -404] }).add(new THREE.ConeGeometry(16, 15, 16), { c: RUB, p: [224, 135, -404] }).add(K.rough(K.ball(36, 16, 10), 0.08, 0.1, 4), { c: '#8a8076', r: 0.95, p: [224, 34, -402], s: [1, 0.4, 0.8] }); K.mesh(dg.done(), solid, { cast: 1, recv: 1 }); K.mesh(lf.done(), K.std({ vc: 1, r: 0.8, side: THREE.DoubleSide, key: 'lf2' }), { cast: 1 });
  }
  /* ---------- 바닥에 박힌 불 ---------- */
  var INS = []; // [그룹, x, y, 반지름, 색, 모양]
  function ins(x, y, r, col, tri, rot) { var g = tri ? new THREE.CircleGeometry(r, 3) : new THREE.CircleGeometry(r, 26); g.rotateX(-Math.PI / 2); if (rot) g.rotateY(rot); var m = new THREE.MeshBasicMaterial({ color: col, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false }), q = K.mesh(g, m, { p: [gx(x), 0.5, gz(y)] }); q.c0 = new THREE.Color(col); q.v = 0; q.renderOrder = 1; INS.push(q); return q; }
  function lit(q, on, dt) { q.v = K.damp(q.v, on, 14, dt); q.material.color.copy(q.c0).multiplyScalar(0.22 + q.v * 1.3); q.material.opacity = 0.62 + q.v * 0.38; }
  var iLane = [181, 243, 305].map(function (x) { return ins(x, 200, 10, '#ffb52e'); }), iTg = [470, 516, 562].map(function (y) { return ins(452, y, 10, '#ff5a3c', 1, Math.PI / 2 - 1.571); }), iCh = [0, 1, 2].map(function (i) { return ins(184 + i * 12, 484 + i * 24, 11 - i, '#ffd23f', 1, 2.0); }), iRp = [0, 1, 2].map(function (i) { return ins(405, 466 + i * 22, 11 - i, '#4aa8ff', 1, Math.PI / 2); }), iSv = ins(255, 900, 15, '#4fd07a'), iKk = ins(41, 850, 10, '#ff5a3c', 1, Math.PI / 2), iMul = [2, 3, 4, 5, 6].map(function (v, i) { return ins(195 + i * 30, 806 - Math.abs(i - 2) * -7, 9, '#7ec8ff'); });

  /* ---------- 공 ---------- */
  var ballP = K.pool(new THREE.SphereGeometry(13, 28, 20), K.std({ c: '#e2ebf5', m: 1, r: 0.05, key: 'ball', frag: 'float fz = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition))); diffuseColor.rgb *= mix(1.35, .22, smoothstep(.45, 1., fz));' }), 5, { cast: 1, recv: 0 }), blob = K.blobs(12, 0.55), glow = K.glows(30, { pull: 20 }), hist = [];
  var tr = new THREE.CircleGeometry(1, 20); tr.rotateX(-Math.PI / 2); var trail = K.pool(tr, new THREE.MeshBasicMaterial({ color: 0xfff6de, transparent: true, opacity: 0.16, depthWrite: false }), 60, { order: 2 });
  // 방
  var room = K.std({ r: 0.7, key: 'rm', uni: { uNz: { value: K.noise } }, vertHead: 'varying vec3 vW;\n', vert: ' vW = position;', fragHead: 'varying vec3 vW; uniform sampler2D uNz;\n', frag: '{ vec2 p = vW.xz; float r = floor(p.x / 90.), y = p.y / 700. + fract(sin(r * 12.9) * 43.); float n = texture2D(uNz, p * vec2(.012, .0012)).r, f = fract(p.x / 90.); vec3 c = mix(vec3(.24, .13, .08), vec3(.40, .24, .14), fract(sin(r * 7.1 + floor(y) * 3.3) * 91.)) * (.7 + .6 * n); c *= 1. - .6 * smoothstep(.035, 0., min(f, 1. - f)) - .5 * smoothstep(.006, 0., fract(y)); float d = length(p * vec2(1., .8)); float g = smoothstep(640., 630., d); vec3 ru = mix(vec3(.46, .13, .12), vec3(.62, .22, .16), texture2D(uNz, p * .02).g); ru = mix(ru, vec3(.82, .62, .32), smoothstep(8., 4., abs(d - 590.)) + smoothstep(5., 2., abs(d - 560.))); c = mix(c, ru, g); diffuseColor.rgb = c; }' });
  var rg = new THREE.PlaneGeometry(4000, 4000); rg.rotateX(-Math.PI / 2); K.mesh(rg, room, { recv: 1, p: [0, -330, 0] });
  // 옆에 놓인 다른 기계와 등불, 통
  (function () { var b = B(); [-1, 1].forEach(function (s, i) { b.add(K.box(430, 260, 900, 20), { c: i ? '#2f5f7a' : '#7a3a3a', r: 0.5, p: [s * 850, -160, -60] }); b.add(K.box(380, 6, 840, 3), { c: i ? '#9ad0d8' : '#e8c98a', r: 0.25, p: [s * 850, -28, -60] }); b.add(K.box(430, 360, 70, 14), { c: i ? '#24485e' : '#5e2a2a', r: 0.5, p: [s * 850, 120, -520] }); b.add(K.box(370, 250, 6, 4), { c: i ? '#ffd98a' : '#a8e0ff', e: 0.55, p: [s * 850, 140, -482] }); for (var k = 0; k < 3; k++) b.add(K.cyl(34, 34, 40, 20), { c: ['#e8b23a', '#d8503f', '#4f9f66'][k], r: 0.3, p: [s * 850 + (k - 1) * 100, -5, -260 + (k % 2) * 90] }); }); K.mesh(b.done(), solid, { recv: 1, cast: 1 }); })();

  /* ---------- 카메라 맞추기 ---------- */
  var FT = { k: '' }, V = new THREE.Vector3(), CP = []; [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) { CP.push([a * 290, 50, b * 478], [a * 290, 0, b * 478]); }); });
  function place(d, tz) { cam.position.set(0, Math.sin(FT.p) * d, tz + Math.cos(FT.p) * d); cam.up.set(0, 1, 0); cam.lookAt(0, 0, tz); cam.updateMatrixWorld(); }
  function fit() { var W = X.S.W, H = X.S.H, k = W + 'x' + H; if (k === FT.k) return; FT.k = k; var land = W > H; FT.p = land ? 1.0 : 1.2; cam.aspect = W / H; cam.fov = 30; cam.updateProjectionMatrix(); var R = [-0.995, 0.995, -0.985, land ? 0.97 : 0.86], lo = 700, hi = 6000, tz = 0, i, j; for (i = 0; i < 22; i++) { var d = (lo + hi) / 2, b; for (j = 0; j < 5; j++) { place(d, tz); b = box(); if (j < 4) tz -= ((b[2] + b[3]) - (R[2] + R[3])) / 2 * d * 0.268; } if (b[1] - b[0] > R[1] - R[0] || b[3] - b[2] > R[3] - R[2]) lo = d; else hi = d; } FT.d = hi; FT.tz = tz; }
  function box() { var r = [9, -9, 9, -9]; CP.forEach(function (q) { V.set(q[0], q[1], q[2]).project(cam); r[0] = Math.min(r[0], V.x); r[1] = Math.max(r[1], V.x); r[2] = Math.min(r[2], V.y); r[3] = Math.max(r[3], V.y); }); return r; }

  /* ---------- 게임이 알려 준 일 ---------- */
  var kn = 0, cannonK = 0, plK = 0, gateK = 0, wave = 0, waveC = 0, tgY = [0, 0, 0], lidA = 0, chk = 0, camK = 0;
  function events(L, s) {
    while (L && L.length) {
      var e = L.shift(), x = e.x == null ? 0 : gx(e.x), z = e.y == null ? 0 : gz(e.y), i;
      if (e.t === 'reset') { F.clear(); hist = []; }
      else if (e.t === 'pop') { F.sparks(x, 24, z, 12, 340, '#ffb45a', 0.3, 2.6, 0.4); F.ring(gx(s.B[e.i].x), 20, gz(s.B[e.i].y), 74, '#ffd98a', 0.3, 1, 1); F.puff(x, 20, z, { c: '#fff2d8', s: 12, s2: 46, l: 0.3, a: 0.5 }); }
      else if (e.t === 'wall') F.sparks(x, 12, z, 3 + e.k * 6, 120 + e.k * 240, '#ffd9a0', 0.22, 1.8, 0.4);
      else if (e.t === 'sling') F.sparks(x, 14, z, 8, 260, '#ff9a6a', 0.26, 2.2, 0.4);
      else if (e.t === 'flip') F.sparks(x, 12, z, 4 + e.k * 8, 160 + e.k * 260, '#fff0c8', 0.24, 2, 0.4);
      else if (e.t === 'target') { x = gx(470); z = gz(e.y); F.shards(1, x, 20, z, 10, 320, 7, ['#fdf3da', '#c23a2c', '#ffd34d'], 0.9, 200); F.sparks(x, 20, z, 12, 300, '#ffd36a', 0.35, 2.6, 0.4); }
      else if (e.t === 'knock') { chk = 1; F.sparks(x, 20, z, 8, 240, '#ffd36a', 0.28, 2.2, 0.4); for (i = 0; i < 3; i++) F.puff(x, 10, z, { c: '#d8b88a', s: 8, s2: 34, l: 0.4, vx: (Math.random() - 0.5) * 120, a: 0.4 }); }
      else if (e.t === 'open' || e.t === 'enter') { F.shards(2, gx(160), 40, gz(440), 30, 420, 9, ['#ffd23f', '#fff0b0', '#ffb52e'], 1.6, 480); F.ring(gx(160), 30, gz(440), 150, '#ffd98a', 0.5, 1, 1.2); wave = 1; }
      else if (e.t === 'multi') { F.boom(gx(170), 34, gz(450), 22, '#c9a878'); F.shards(2, gx(160), 50, gz(440), 60, 640, 10, ['#ffd23f', '#fff0b0', '#ffb52e', '#e0384a', '#3aa6e0'], 2, 620); wave = 2; }
      else if (e.t === 'cannon') { cannonK = 1; F.boom(x, 24, gz(916), 20, '#6a6460'); F.ring(x, 20, gz(900), 110, '#ffd098', 0.4, 0, 1); }
      else if (e.t === 'launch') { plK = 1; for (i = 0; i < 6; i++) F.puff(gx(503), 10, gz(920), { c: '#efe6d8', s: 8, s2: 40, l: 0.5, vx: (Math.random() - 0.5) * 100, vz: 80, a: 0.4 }); }
      else if (e.t === 'skill' || e.t === 'lane') { F.ring(x, 12, gz(158), e.t === 'skill' ? 130 : 60, '#ffd98a', 0.4, 1, 1); if (e.t === 'skill') { wave = 1; F.shards(2, x, 40, gz(158), 30, 420, 9, ['#ffd23f', '#fff', '#3aa6e0'], 1.6, 360); } }
      else if (e.t === 'mult') wave = 1.4; else if (e.t === 'loop' || e.t === 'jack') { wave = e.t === 'jack' ? 2.4 : 1; F.shards(2, gx(80), 40, gz(690), e.t === 'jack' ? 60 : 24, 520, 9, ['#ffd23f', '#4aa8ff', '#fff'], 1.7, 480); }
      else if (e.t === 'save') { F.ring(gx(255), 10, gz(930), 110, '#8ff0b0', 0.4, 1, 1); }
      else if (e.t === 'drain') { F.puff(x, 0, gz(950), { c: '#8a7a6a', s: 20, s2: 90, l: 0.8, vy: 60, a: 0.5 }); }
    }
  }

  /* ---------- 매 프레임 ---------- */
  function update(s, dt, o, tm) {
    if (!built) build(s); if (s.state === 'paused') dt = 0; var i, q, ready = s.state === 'ready', k; fit();
    ballP.begin(); blob.begin(); glow.begin(); trail.begin(); events(s.ev, s); wave = Math.max(0, wave - dt); waveC = wave > 0 ? 1 : 0;
    // 막대
    ['L', 'R'].forEach(function (n) { var f = s.FL[n], a = ready ? f.rest : f.a; flip[n].rotation.y = -a; });
    // 범퍼
    s.B.forEach(function (b, n) { var h = b.hit > 0 ? b.hit / 0.18 : 0, m = bump[n]; m.cap.position.y = K.damp(m.cap.position.y, h ? 4 : 0, 26, dt); m.cap.scale.setScalar(1 + h * 0.07); m.ring.position.y = 25 - h * 11; var on = h > 0 ? 3 : ready || waveC ? (Math.sin(tm * 7 + n * 2) > 0 ? 1.4 : 0.35) : 0.55; m.li.material.color.setRGB(1.0 * on, 0.72 * on, 0.36 * on); if (h > 0) glow.put(gx(b.x), 44, gz(b.y), 150 * h + 40, '#ffb45a', h); });
    // 표적, 세모 고무, 회전판, 문
    for (i = 0; i < 3; i++) { tgY[i] = K.damp(tgY[i], s.tg[i] ? -36 : 0, 16, dt); tgM[i].position.y = tgY[i]; }
    slM.forEach(function (m, n) { var h = s.sl[n] > 0 ? Math.sin(s.sl[n] / 0.16 * Math.PI) : 0; m.position.x = m.bx + (n ? -1 : 1) * h * 10; m.position.z += 0; });
    spinM.rotation.x = s.spin.a + 1.571 * 0; gateK = K.damp(gateK, s.balls.some(function (b) { return b.lane === false && b.y < 330 && b.x > 440; }) ? 1 : 0, 10, dt); gateM.rotation.y = 0.85 - gateK * 0.5;
    // 상자
    chk = Math.max(0, chk - dt * 5); lidA = K.damp(lidA, s.chest.in > 0 ? 0.15 : s.chest.open ? 1.9 : 0, s.chest.in > 0 ? 14 : 7, dt); lid.rotation.x = -lidA; chestG.position.x = gx(160) + Math.sin(tm * 60) * (chk * 2.4 + (s.chest.in > 0 ? 3 : 0)); coins.visible = lidA > 0.05; if (s.chest.open) { glow.put(gx(160), 40, gz(438), 170 + Math.sin(tm * 6) * 20, '#ffc84a', 0.6); if (dt && Math.random() < dt * 9) F.spark(gx(160) + (Math.random() - 0.5) * 60, 36, gz(440) + (Math.random() - 0.5) * 24, 0, 90, 0, '#ffe08a', 0.7, 2.4, 0); }
    // 대포, 발사 손잡이
    cannonK = Math.max(0, cannonK - dt * 3); cannon.position.y = s.kick ? 0 : K.damp(cannon.position.y, -30, 6, dt); cannon.position.z = gz(944) + cannonK * 14; plunger.position.z = gz(930) + (s.charging ? s.power * 26 : 0) - (plK > 0 ? 8 : 0); plK = Math.max(0, plK - dt * 6);
    // 바닥 불
    var bl = Math.sin(tm * 9) > 0 ? 1 : 0, chase = Math.floor(tm * 7) % 3, all = function (n) { return ready || waveC ? (Math.sin(tm * 10 - n * 0.9) > 0 ? 1 : 0) : 0; };
    for (i = 0; i < 3; i++) { lit(iLane[i], Math.max(all(i), s.lanes[i] || (s.skill === i ? bl : 0)), dt); lit(iTg[i], Math.max(all(i + 3), !s.chest.open && !s.multi && !s.tg[i] ? 0.35 + bl * 0.4 : s.tg[i] ? 1 : 0), dt); lit(iCh[i], Math.max(all(i + 6), s.chest.open ? (chase === i ? 1 : 0.2) : 0), dt); lit(iRp[i], Math.max(all(i + 9), s.multi ? (chase === 2 - i ? 1 : 0.25) : 0.15), dt); }
    lit(iSv, Math.max(all(5), s.saveT > 0 && !ready ? (s.saveT < 3 ? bl : 1) : 0), dt); lit(iKk, Math.max(all(7), s.kick && !ready ? 0.8 : 0), dt); var mu = s.mult || +(document.getElementById('hC').textContent || '×1').slice(1) || 1; iMul.forEach(function (m, n) { lit(m, Math.max(all(n), mu >= n + 2 ? 1 : 0), dt); });
    // 공
    var L = ready ? [{ x: 255 + Math.sin(tm * 0.9) * 90, y: 620 + Math.sin(tm * 1.3) * 60, h: 0 }] : s.balls; for (i = 0; i < L.length; i++) { q = L[i]; if (q.hold) continue; var bx = gx(q.x), bz = gz(q.y), by = 13 + (q.h || 0) + (q.lane ? 1 : 0); ballP.put(bx, by, bz); blob.put(bx + (q.h || 0) * 0.45, 0.9, bz - (q.h || 0) * 0.25, 0, 0, 0, 44 + (q.h || 0) * 0.2, 1, 44 + (q.h || 0) * 0.2); var sp = Math.hypot(q.vx || 0, q.vy || 0); if (dt && (sp > 500 || q.ramp != null)) hist.push([bx, by - 8, bz, 0, Math.min(1, sp / 1500 + (q.ramp != null ? 0.6 : 0))]); if (q.ramp != null && Math.random() < 0.5) F.spark(bx, by, bz, (Math.random() - 0.5) * 80, 40, (Math.random() - 0.5) * 80, '#9ad4ff', 0.4, 2, 0.3); }
    for (i = hist.length - 1; i >= 0; i--) { q = hist[i]; q[3] += dt; if (q[3] > 0.16) { hist.splice(i, 1); continue; } var w = (1 - q[3] / 0.16) * 11 * q[4]; trail.put(q[0], q[1], q[2], 0, 0, 0, w, 1, w); }
    glow.put(224, 119, -404, 80, '#ffe2a0', 0.4 + 0.25 * Math.sin(tm * 2.2)); F.floor = 1; K.tick(dt); ballP.end(); blob.end(); glow.end(); trail.end();
    place(FT.d, FT.tz); camK = K.damp(camK, ready || !L.length ? 0 : (L[0].y - 505) * 0.03, 3, dt); cam.position.x += o[0]; cam.position.z += o[1] + camK * 0.6; cam.updateMatrixWorld(); sun.follow(0, 0, 0); K.look.exp = 1.04 + (wave > 0 ? 0.05 * Math.sin(tm * 18) : 0);
  }
  X.camera = cam;
  return { camera: cam, update: update, render: K.render, warm: K.warm(), lighter: K.lighter, map: function (x, y) { return K.proj(gx(x), 50, gz(y)); } };
});
