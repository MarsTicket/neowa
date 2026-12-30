/* 바람 궁수 3D 장면: 풍차 언덕. 규칙은 docs/tools/games/archery.js, 도구는 3d/kit.js
   - 좌표: x = 게임 x, y = GY - 게임 y (땅이 0), z = 앞(+)뒤(-). 화살은 z = 0 평면을 날아갑니다.
   - 카메라는 왼쪽 앞에서 비스듬히 봐서 과녁의 앞면이 보입니다. 쏘면 화살을 따라가고, 맞으면 다가갑니다.
   - 하늘(때)은 TOD 네 가지. 5발마다 바뀝니다. */
Arcade.G3D.define('archery', function (X) {
  'use strict';
  var THREE = X.THREE, A = Arcade, scene = X.scene, K = A.G3D.kit(X, { exposure: 1.0 }), S = X.S, i;
  K.grade.bloom = 0.42; K.grade.th = 1.1; K.grade.vig = 0.26; K.grade.sat = 1.1;
  var cam = new THREE.PerspectiveCamera(30, 1, 40, 14000), GY = 760, v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), q0 = new THREE.Quaternion();

  /* ---------- 때: 아침, 한낮, 노을, 달밤 ---------- */
  var TOD = [
    { top: '#4f9fe8', mid: '#d8ecf6', low: '#a8c48a', sun: [-0.55, 0.42, 0.62], sc: '#ffe2b0', si: 3.3, fog: '#cfe4ee', cl: '#ffffff', cv: 0.62, env: 0.75, sky: [-0.5, 0.35, -0.8] },
    { top: '#2f86e0', mid: '#bfe2f5', low: '#9cc06a', sun: [-0.35, 0.9, 0.5], sc: '#fff3d6', si: 3.7, fog: '#bfdcec', cl: '#ffffff', cv: 0.8, env: 0.8, sky: [0.1, 0.9, -0.5] },
    { top: '#4a62b4', mid: '#ffc79a', low: '#8a7a5a', sun: [-0.85, 0.38, 0.45], sc: '#ffc48e', si: 3.3, fog: '#e8b49c', cl: '#ffcfa8', cv: 0.7, env: 0.62, sky: [0.25, 0.12, -1] },
    { top: '#101d48', mid: '#4a6ea8', low: '#1c3040', sun: [-0.5, 0.75, 0.5], sc: '#b8d0ff', si: 2.3, fog: '#3d5c8c', cl: '#8fa8d8', cv: 0.55, env: 0.6, sky: [0.3, 0.42, -1] }
  ];
  K.sky({ top: TOD[0].top, mid: TOD[0].mid, low: TOD[0].low, sun: TOD[0].sky, sunColor: TOD[0].sc, clouds: 0.6, sunSize: 0.9994 });
  scene.fog = new THREE.Fog(TOD[0].fog, 1700, 17000);
  TOD.forEach(function (d) { d.tex = K.env({ top: d.top, mid: d.mid, low: d.low, i: 1, lights: [[d.sun[0] * 40, d.sun[1] * 40, d.sun[2] * 40, 12, 12, d.sc, 12]] }); });
  var sun = K.sun({ dir: TOD[0].sun, at: [270, 180, -60], r: 620, rt: 620, d: 1500, color: TOD[0].sc, i: 3.3, nb: 1.6, bias: -0.0006, soft: 3 }), sunD = new THREE.Vector3(), curT = -1;
  function tod(n) {
    n %= 4; if (n === curT) return; curT = n; var d = TOD[n], u = K.skyU;
    u.uTop.value.set(d.top); u.uMid.value.set(d.mid); u.uLow.value.set(d.low); u.uSun.value.fromArray(d.sky).normalize(); u.uSC.value.set(d.sc); u.uCC.value.set(d.cl); u.uCl.value = d.cv; scene.fog.color.set(d.fog);
    scene.environment = d.tex; scene.environmentIntensity = d.env; sun.color.set(d.sc); sun.intensity = d.si; sunD.fromArray(d.sun).normalize().multiplyScalar(1500); sun.position.copy(sun.target.position).add(sunD); lampM.emissiveIntensity = n === 3 ? 3 : n === 2 ? 1.4 : 0;
  }

  /* ---------- 땅: 언덕과 호수 ---------- */
  function sm(a, b, x) { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
  function hill(x, z) {
    var near = -Math.sin(x * 0.02) * 14 * Math.exp(-z * z / 26000), far = sm(-90, -900, z), n = K.nz(x * 0.00042 + 0.13, z * 0.00042 + 0.4, 0) - 0.46, m = K.nz(x * 0.0016, z * 0.0016 + 0.2, 1) - 0.5;
    var lake = sm(-700, -1250, z) * (1 - sm(-2100, -2700, z)), h = near + far * (n * 900 + m * 90) - lake * 170 - sm(60, 420, z) * 60 + m * 16 * sm(20, 200, Math.abs(z)) + sm(-2400, -4300, z) * 320;
    return h;
  }
  var landM = K.patch(K.mat('#ffffff', { r: 0.95, v: true }), ' float a_ = texture2D(uN, vW.xz * .0009).r, b_ = texture2D(uN, vW.xz * .009).g, c_ = texture2D(uN, vW.xz * vec2(.05, .028)).b; diffuseColor.rgb *= .50 + .62 * a_ + .34 * b_ + .5 * (c_ - .5); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.25, .98, .62), smoothstep(.52, .7, b_) * .6); float cs_ = smoothstep(.50, .66, texture2D(uN, vW.xz * .00022 + vec2(uT * .0035, 0.)).r); diffuseColor.rgb *= 1. - .34 * cs_ * smoothstep(-200., -700., vW.z);');
  (function () {
    var nx = K.mob ? 110 : 160, nz = K.mob ? 80 : 120, g = new THREE.PlaneGeometry(1, 1, nx, nz), P = g.attributes.position, C = new Float32Array(P.count * 3), c = new THREE.Color(), g1 = new THREE.Color('#579a26'), g2 = new THREE.Color('#93b832'), sand = new THREE.Color('#d9c48c'), rock = new THREE.Color('#8f8a78');
    for (var k = 0; k < P.count; k++) { var u = P.getX(k), v = 0.5 - P.getY(k), zz = 420 - Math.pow(v, 2.1) * 5400, sp = 1000 - Math.min(0, zz) * 0.86, x = 620 + u * 2 * sp, y = hill(x, zz); P.setXYZ(k, x, y, zz); c.copy(g1).lerp(g2, Math.min(1, Math.max(0, K.nz(x * 0.0021, zz * 0.0021, 1) * 2.2 - 0.6))); if (zz < -500) c.lerp(sand, 1 - sm(-52, -8, y)); c.lerp(rock, sm(330, 560, y) * 0.8); C[k * 3] = c.r; C[k * 3 + 1] = c.g; C[k * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals(); var m = new THREE.Mesh(g, landM); m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
  })();
  var lakeM = K.patch(K.mat('#2f7f9c', { r: 0.12, env: 1.6 }), ' float w_ = texture2D(uN, vW.xz * vec2(.0012, .006) + vec2(uT * .006, uT * .01)).b; diffuseColor.rgb *= .6 + .9 * w_;', ' outgoingLight += vec3(.9, .95, 1.) * smoothstep(.72, .86, texture2D(uN, vW.xz * vec2(.002, .013) + vec2(uT * .01, -uT * .012)).b) * .35;');
  var lake = new THREE.Mesh(new THREE.PlaneGeometry(14000, 2600), lakeM); lake.rotation.x = -Math.PI / 2; lake.position.set(600, -52, -1700); scene.add(lake);
  /* 먼 산 */
  [[-6200, 1500, '#7f9bc4', 5], [-7800, 2300, '#9fb4d6', 9]].forEach(function (r) {
    var n = 96, P = [], C = [], ix = [], c = new THREE.Color(), sn = new THREE.Color('#ffffff'); for (var k = 0; k <= n; k++) { var x = -7000 + k * 21000 / n, h = r[1] * (0.35 + 0.65 * K.nz(k * 0.021 * 1.7 + r[3] * 0.13, 0.31, 2)) + K.nz(k * 0.11, 0.7 + r[3], 0) * 260; for (var j = 0; j < 4; j++) { var f = [0, 0.55, 0.8, 1][j], jz = (K.nz(k * 0.17 + j * 0.3, r[3], 1) - 0.5) * 900; P.push(x + jz * 0.3, h * f - 200, r[0] + (j < 3 ? (3 - j) * 260 + jz : 0)); c.set(r[2]).lerp(sn, j === 3 ? 0.95 : j === 2 ? 0.5 : 0); C.push(c.r, c.g, c.b); if (k && j) { var a = k * 4 + j; ix.push(a - 5, a - 1, a - 4, a - 4, a - 1, a); } } }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(ix); g.computeVertexNormals(); scene.add(new THREE.Mesh(g, K.mat('#ffffff', { r: 1, v: true, flat: true, side: THREE.DoubleSide })));
  });

  /* ---------- 나무, 풀, 꽃 ---------- */
  var WU = { value: 0 }, SWAY = ' vec3 ip_ = instanceMatrix[3].xyz; float sw_ = max(position.y, 0.) * uK_; transformed.x += (uW_ * .55 + sin(uT * (1.8 + abs(uW_)) + ip_.x * .03 + ip_.z * .02) * (.35 + abs(uW_) * .5)) * sw_;';
  function sway(m, k, frag) { return K.patch(m, frag || '', '', { uW_: WU, uK_: { value: k } }, '', 'float dummy_ = 0.;' + SWAY); }
  function swayFix(m) { var f = m.onBeforeCompile; m.onBeforeCompile = function (s) { f(s); s.vertexShader = s.vertexShader.replace('uniform float uT;', 'uniform float uT, uW_, uK_;'); }; return m; }
  var treeG = (function () { var M = K.model(); M.add(K.cyl(4, 7, 46, 7), '#7a5636', { p: [0, 20, 0] }); [[0, 74, 0, 34], [-20, 58, 8, 24], [21, 60, -6, 25], [4, 96, 4, 23]].forEach(function (b, k) { M.add(K.rock(b[3], 1, 0.22, k + 2), k % 2 ? '#5f9c38' : '#74b045', { p: [b[0], b[1], b[2]], shade: function (x, y) { return 0.62 + y / 118 * 0.55; } }); }); return M.geo(); })();
  var pineG = (function () { var M = K.model(); M.add(K.cyl(3, 5, 30, 6), '#6b4a30', { p: [0, 12, 0] }); for (var k = 0; k < 4; k++) M.add(K.cone(27 - k * 5.5, 38, 8), k % 2 ? '#3f7d46' : '#4c8c4c', { p: [0, 38 + k * 21, 0], shade: function (x, y) { return 0.7 + y / 130 * 0.45; } }); return M.geo(); })();
  var trees = K.inst(treeG, swayFix(sway(K.mat('#ffffff', { r: 0.9, v: true, flat: true }), 0.035)), 60, { color: true, cast: !K.mob }), pines = K.inst(pineG, swayFix(sway(K.mat('#ffffff', { r: 0.9, v: true, flat: true }), 0.03)), 70, { color: true, cast: !K.mob });
  var tuft = (function () { var M = K.model(); for (var k = 0; k < 6; k++) { var a = k * 1.05, g = new THREE.BufferGeometry(), h = 17 + (k * 5) % 9, w = 1.9, l = 4; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-w, 0, 0, w, 0, 0, w * 0.6, h * 0.6, l * 0.4, -w, 0, 0, w * 0.6, h * 0.6, l * 0.4, -w * 0.6, h * 0.6, l * 0.4, -w * 0.6, h * 0.6, l * 0.4, w * 0.6, h * 0.6, l * 0.4, 0, h, l]), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0.4, 0, 1, 0.4, 0, 1, 0.4, 0, 1, 0.4, 0, 1, 0.4, 0, 1, 0.4, 0, 1, 0.4, 0, 1, 0.4, 0, 1, 0.4]), 3)); M.add(g, '#ffffff', { r: [0, a, 0], p: [Math.cos(a * 2.3) * 5, 0, Math.sin(a * 2.3) * 4], shade: function (x, y) { return 0.5 + y / 26 * 0.8; } }); } return M.geo(); })();
  var grass = K.inst(tuft, swayFix(sway(K.mat('#ffffff', { r: 0.85, v: true, side: THREE.DoubleSide }), 0.42)), K.mob ? 620 : 1100, { color: true, rec: true });
  var budG = (function () { var M = K.model(); M.add(K.cyl(0.7, 0.9, 16, 4), '#5d9a35', { p: [0, 8, 0] }); for (var k = 0; k < 5; k++) M.add(K.ball(3, 6), '#ffffff', { p: [Math.cos(k * 1.257) * 3.4, 17, Math.sin(k * 1.257) * 3.4], s: [1, 0.4, 1] }); M.add(K.ball(2.2, 6), '#ffd23f', { p: [0, 17.8, 0] }); return M.geo(); })();
  var buds = K.inst(budG, swayFix(sway(K.mat('#ffffff', { r: 0.8, v: true }), 0.42)), 110, { color: true });
  (function () {
    var k, x, z, s, c = new THREE.Color(), n = 0; trees.begin(); pines.begin();
    for (k = 0; k < 400 && n < 118; k++) { z = -170 - Math.pow(K.nz(k * 0.137, 0.3, 3), 1.3) * 2600; x = 380 + (K.nz(0.2, k * 0.171, 3) - 0.5) * (1100 - z * 1.35); var y = hill(x, z); if (y < -20 || K.nz(x * 0.0016, z * 0.0016, 0) < 0.44) continue; if (z > -330 && x > 150 && x < 560) continue; s = 0.75 + K.nz(k * 0.31, 0.6, 3) * 0.8; c.setHSL(0, 0, 0.82 + K.nz(k * 0.77, 0.1, 3) * 0.3); if (y > 60 || k % 3 === 0) pines.put(x, y - 4, z, s, s * 1.1, s, 0, k, 0, c); else trees.put(x, y - 4, z, s, s, s, 0, k, 0, c); n++; }
    trees.end(); pines.end(); grass.begin(); buds.begin();
    for (k = 0; k < (K.mob ? 620 : 1100); k++) { x = -120 + K.nz(k * 0.137, 0.11, 3) * 1100; z = 560 - Math.pow(K.nz(0.37, k * 0.0713, 3), 0.8) * 760; s = 0.6 + K.nz(k * 0.31, 0.6, 3) * 0.75; if (z > 120 && K.nz(x * 0.004, z * 0.004, 0) < 0.44) continue; c.setHSL(0.215 + K.nz(k * 0.17, 0.9, 3) * 0.06, 0.58, 0.44 + K.nz(k * 0.23, 0.4, 3) * 0.2); grass.put(x, hill(x, z) - 1, z, s, s, s, 0, k, 0, c); }
    var FC = ['#ffffff', '#ff8fa8', '#ffd45e', '#b79bff', '#ffffff']; for (k = 0; k < 110; k++) { x = -100 + ((k * 47) % 1050) + K.nz(k * 0.3, 0.2, 3) * 60; z = 60 + K.nz(0.7, k * 0.19, 3) * 420 - (k % 3) * 120; s = 0.8 + (k % 4) * 0.14; buds.put(x, hill(x, z) - 1, z, s, s, s, 0, k, 0, FC[Math.floor(x / 90 + 9) % 5]); }
    grass.end(); buds.end();
  })();

  (function () { var M = K.model(), k; for (k = 0; k < 26; k++) { var x = -60 + K.nz(k * 0.37, 0.1, 3) * 1000, z = 380 - K.nz(0.4, k * 0.29, 3) * 420, s = 6 + K.nz(k * 0.2, 0.8, 3) * 17; if (z < 60 && z > -60) z = 90; M.add(K.rock(s, 1, 0.28, k), new THREE.Color('#a8a08e').multiplyScalar(0.8 + (k % 4) * 0.09), { p: [x, hill(x, z) + s * 0.15, z], s: [1.25, 0.7, 1] }); } scene.add(M.mesh(K.mat('#ffffff', { r: 0.95, v: true, flat: true }))); })();

  /* ---------- 풍차 ---------- */
  var lampM = K.mat('#ffd98a', { e: '#ffb347', ei: 0, r: 0.5 });
  var towerG = (function () { var M = K.model(), k; M.add(K.cyl(0.62, 1, 5, 12), '#f3ead8', { p: [0, 2.5, 0], shade: function (x, y) { return 0.8 + y * 0.04; } }); M.add(K.cyl(1.04, 1.1, 0.5, 12), '#b9a88a', { p: [0, 0.25, 0] }); M.add(K.cone(0.86, 1.3, 12), '#c4573c', { p: [0, 5.62, 0] }); M.add(K.cyl(0.74, 0.74, 0.18, 12), '#8a5a3a', { p: [0, 4.98, 0] }); M.add(K.box(0.5, 0.95, 0.2), '#7a5030', { p: [0, 0.55, 0.92], r: [-0.07, 0, 0] }); M.add(K.box(0.36, 0.42, 0.1), '#6b4a30', { p: [0, 2.7, 0.78] }); return M.geo(); })();
  var bladeG = (function () { var M = K.model(), k; for (k = 0; k < 4; k++) { var a = k * Math.PI / 2, t = { r: [0, 0, a] }, rot = function (x, y, z) { return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z]; }; M.add(K.box(3.5, 0.13, 0.1), '#8a5f3a', { p: rot(1.75, 0, 0), r: t.r }); M.add(K.box(2.6, 0.62, 0.05), '#fbf4e4', { p: rot(2.1, 0.36, 0.02), r: t.r }); for (var j = 0; j < 4; j++) M.add(K.box(0.06, 0.66, 0.08), '#a87a4e', { p: rot(1.0 + j * 0.75, 0.36, 0.05), r: t.r }); } M.add(K.cyl(0.28, 0.28, 0.4, 10), '#c4573c', { r: [Math.PI / 2, 0, 0] }); return M.geo(); })();
  var millM = K.mat('#ffffff', { r: 0.8, v: true }), mills = [];
  [[-190, -330, 46, 0.05], [560, -2350, 92, 0.3], [1500, -2350, 100, 0.35], [-500, -2400, 90, 0.1]].forEach(function (p, k) { var g = new THREE.Group(), t = new THREE.Mesh(towerG, millM), b = new THREE.Mesh(bladeG, millM), w = new THREE.Mesh(K.box(0.24, 0.3, 0.1), lampM); t.castShadow = b.castShadow = !K.mob; b.position.set(0, 4.6, 0.95); w.position.set(0, 2.72, 0.83); g.add(t, b, w); g.scale.setScalar(p[2]); for (var bz = p[1], z = p[1], bh = -999; z > p[1] - 700; z -= 40) { var hh = hill(p[0], z); if (hh > bh) { bh = hh; bz = z; } } g.position.set(p[0], bh - 16, bz); g.rotation.y = -p[3]; scene.add(g); mills.push(b); });

  /* ---------- 과녁 ---------- */
  var faceT = K.draw(512, 512, function (x) { x.translate(256, 256); [['#f6efe0', 256], ['#f2f0ea', 230], ['#2b2f3a', 204], ['#2b2f3a', 179], ['#2f86d8', 153], ['#2f86d8', 128], ['#e23b3b', 102], ['#e23b3b', 77], ['#ffcf33', 51], ['#ffcf33', 26]].forEach(function (r) { x.fillStyle = r[0]; x.beginPath(); x.arc(0, 0, r[1], 0, 7); x.fill(); x.strokeStyle = 'rgba(0,0,0,.28)'; x.lineWidth = 2; x.stroke(); }); for (var k = 0; k < 900; k++) { var a = Math.random() * 7, r = Math.random() * 250; x.strokeStyle = 'rgba(90,60,20,' + Math.random() * 0.13 + ')'; x.beginPath(); x.arc(0, 0, r, a, a + 0.3); x.stroke(); } });
  var strawT = K.draw(128, 128, function (x) { x.fillStyle = '#d3a551'; x.fillRect(0, 0, 128, 128); for (var k = 0; k < 420; k++) { x.strokeStyle = ['#b98838', '#e8c878', '#9c6f2a', '#f2d894'][k % 4]; x.lineWidth = 1 + Math.random() * 1.4; var a = Math.random() * 128, b = Math.random() * 128; x.beginPath(); x.moveTo(a, b); x.lineTo(a + 8 + Math.random() * 18, b + (Math.random() - 0.5) * 7); x.stroke(); } }, 6, 1);
  var tg = new THREE.Group(), tgIn = new THREE.Group(), tBody = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.36, 40).rotateZ(Math.PI / 2), K.mat('#ffffff', { map: strawT, r: 0.95 })), tFace = new THREE.Mesh(new THREE.CircleGeometry(0.985, 48).rotateY(-Math.PI / 2), K.mat('#ffffff', { map: faceT, r: 0.8 })), tRim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 8, 40).rotateY(Math.PI / 2), K.mat('#a8763a', { r: 0.8 }));
  tFace.position.x = -0.185; tRim.position.x = -0.16; [tBody, tFace, tRim].forEach(function (m) { m.castShadow = true; m.receiveShadow = true; tgIn.add(m); }); tg.add(tgIn); scene.add(tg);
  var legs = (function () { var M = K.model(); [-1, 1].forEach(function (s) { M.add(K.cyl(0.06, 0.075, 1.9, 8), '#8f6239', { p: [0.1, -0.62, s * 0.55], r: [s * 0.24, 0, 0] }); }); M.add(K.cyl(0.055, 0.07, 1.9, 8), '#7a5230', { p: [0.55, -0.62, 0], r: [0, 0, 0.42] }); M.add(K.box(0.1, 0.1, 1.5), '#a0713f', { p: [0.05, -1.0, 0] }); return M.mesh(K.mat('#ffffff', { r: 0.8, v: true })); })(); tgIn.add(legs);
  /* 바위 기둥 */
  var pillarM = K.patch(K.mat('#ffffff', { r: 0.95, v: true, flat: true }), ' float s_ = texture2D(uN, vec2(vW.x * .0015 + vW.z * .0015, vW.y * .0062)).r, t_ = texture2D(uN, vW.xy * .014 + vW.z * .01).g; diffuseColor.rgb *= .68 + .5 * s_ + .25 * t_;');
  var pillar = (function () { var g = new THREE.CylinderGeometry(0.8, 1.25, 1, 14, 9), P = g.attributes.position, C = new Float32Array(P.count * 3); for (var k = 0; k < P.count; k++) { var x = P.getX(k), y = P.getY(k), z = P.getZ(k), f = 1 + (K.nz(x * 0.33 + 0.2 + y * 0.35, z * 0.33 + y * 0.21, 0) - 0.5) * 0.75; P.setXYZ(k, x * f, y + 0.5, z * f); C[k * 3] = 0.52; C[k * 3 + 1] = 0.42; C[k * 3 + 2] = 0.31; } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals(); var m = new THREE.Mesh(g, pillarM); m.castShadow = m.receiveShadow = true; scene.add(m); return m; })();
  var cap = (function () { var M = K.model(), k; M.add(K.rock(1, 2, 0.12, 4), '#7dbb42', { s: [1.02, 0.22, 1.02] }); for (k = 0; k < 9; k++) M.add(K.cone(0.05, 0.3, 4), '#8fcb50', { p: [Math.cos(k * 0.7) * 0.8, 0.2, Math.sin(k * 0.7) * 0.8] }); for (k = 0; k < 5; k++) M.add(K.ball(0.07, 6), ['#fff', '#ff8fa8', '#ffd45e'][k % 3], { p: [Math.cos(k * 1.3 + 0.4) * 0.72, 0.25, Math.sin(k * 1.3 + 0.4) * 0.72] }); var m = M.mesh(K.mat('#ffffff', { r: 0.9, v: true })); scene.add(m); return m; })();
  /* 열기구 */
  var balloon = new THREE.Group(); (function () {
    var tx = K.draw(256, 64, function (x) { var c = ['#f2553d', '#fff3dc', '#ffb52e', '#fff3dc']; for (var k = 0; k < 16; k++) { x.fillStyle = c[k % 4]; x.fillRect(k * 16, 0, 16, 64); } x.fillStyle = '#2f6fb8'; x.fillRect(0, 34, 256, 7); });
    var pts = []; for (var k = 0; k <= 16; k++) { var a = k / 16 * Math.PI * 0.86, r = Math.sin(a), y = Math.cos(a); if (y < 0) r *= 1 - Math.pow(-y, 2) * 0.42; pts.push(new THREE.Vector2(Math.max(0.001, r * 60), y * 62)); }
    var e = new THREE.Mesh(new THREE.LatheGeometry(pts.reverse(), 32), K.mat('#ffffff', { map: tx, r: 0.55, side: THREE.DoubleSide })); e.castShadow = true; balloon.add(e);
    var M = K.model(); for (k = 0; k < 4; k++) { var a2 = k * Math.PI / 2 + 0.78; M.add(K.cyl(0.8, 0.8, 58, 4), '#5a4632', { p: [Math.cos(a2) * 15, -82, Math.sin(a2) * 15], r: [Math.sin(a2) * 0.2, 0, -Math.cos(a2) * 0.2] }); } M.add(K.cyl(9, 7, 9, 10), '#8f6239', { p: [0, -58, 0] }); M.add(K.box(6, 6, 62), '#8f6239', { p: [0, -110, 0] }); balloon.add(M.mesh(K.mat('#ffffff', { r: 0.8, v: true }))); scene.add(balloon);
  })();
  /* 풍선 */
  var PC = ['#ff5a4f', '#3fa4ff', '#ffc21f', '#62c945'].map(function (h) { return new THREE.Color(h); });
  var popG = (function () { var M = K.model(); M.add(K.ball(1, 22), '#ffffff', { s: [0.92, 1.08, 0.92] }); M.add(K.cone(0.16, 0.24, 8), '#ffffff', { p: [0, -1.12, 0] }); return M.geo(); })(), popI = K.inst(popG, K.mat('#ffffff', { r: 0.16, v: true, env: 1.4 }), 4, { color: true, cast: true }), strI = K.inst(K.cyl(0.6, 0.6, 1, 4), K.mat('#f4efe4', { r: 0.8 }), 4, {});
  /* 막는 바람개비 */
  var gate = new THREE.Group(), gBl = new THREE.Group(); (function () {
    var M = K.model(), k; for (k = 0; k < 3; k++) { var a = k * 2.0944, r = function (x, y, z) { return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z]; }; M.add(X.roundBox(92, 5, 5, 1.5, 1), '#8a5f3a', { p: r(48, -5, 0), r: [0, 0, a] }); M.add(X.roundBox(78, 19, 3, 1.2, 1), k === 0 ? '#ef5b45' : k === 1 ? '#ffc23d' : '#3f9be0', { p: r(56, 5, 0), r: [0, 0, a] }); for (var j = 0; j < 4; j++) M.add(K.box(2.4, 21, 5), '#a87a4e', { p: r(22 + j * 23, 5, 0), r: [0, 0, a] }); }
    M.add(K.cyl(11, 11, 14, 20), '#c4573c', { r: [Math.PI / 2, 0, 0] }); M.add(K.ball(7, 12), '#ffd98a', { p: [0, 0, 8] }); gBl.add(M.mesh(millM)); gate.add(gBl);
    var pole = new THREE.Mesh(K.cyl(6, 10, 1, 10), K.mat('#8f6239', { r: 0.85 })); pole.castShadow = true; gate.pole = pole; gate.add(pole); scene.add(gate); gate.visible = false;
  })();

  /* ---------- 궁수 ---------- */
  var man = new THREE.Group(), manM = K.mat('#ffffff', { r: 0.75, v: true }); scene.add(man);
  (function () {
    var M = K.model(), k; [-1, 1].forEach(function (s) { M.add(K.cyl(6.5, 5.4, 34, 10), '#6b4b34', { p: [s < 0 ? -11 : 12, 21, s * 7], r: [0, 0, s < 0 ? -0.2 : 0.2] }); M.add(X.roundBox(17, 9, 11, 3, 1), '#4a3222', { p: [s < 0 ? -13 : 17, 4, s * 7] }); M.add(K.cyl(7.6, 7, 9, 10), '#5b3d28', { p: [s < 0 ? -13 : 14.5, 12, s * 7] }); });
    M.add(K.cyl(12, 21, 36, 16), '#3f8f4c', { p: [0, 50, 0], shade: function (x, y) { return 0.78 + (y - 32) / 36 * 0.3; } }); M.add(new THREE.TorusGeometry(14.6, 2.6, 8, 20), '#6b4326', { p: [0, 52, 0], r: [Math.PI / 2, 0, 0] }); M.add(X.roundBox(6, 7, 3, 1, 1), '#e8b84a', { p: [0, 52, 15.5] });
    M.add(K.ball(13.5, 16), '#47a055', { p: [0, 71, 0], s: [1, 0.95, 0.95] }); M.add(new THREE.TorusGeometry(12, 4.4, 8, 18), '#c9472f', { p: [0, 82, 0], r: [Math.PI / 2, 0, 0], s: [1, 1, 1.1] });
    M.add(K.ball(17.5, 22), '#ffd3ae', { p: [3, 102, 0], s: [1, 0.98, 0.96] }); M.add(K.ball(3, 8), '#ffc49a', { p: [20.4, 100, 0] }); [-1, 1].forEach(function (s) { M.add(K.ball(2.5, 10), '#2a1c14', { p: [17.4, 104.5, s * 6.6], s: [0.7, 1.15, 0.9] }); M.add(K.box(1.6, 1.4, 6), '#6b3f22', { p: [17.6, 110, s * 6.6], r: [s * 0.2, 0, 0] }); });
    M.add(new THREE.SphereGeometry(20.5, 22, 16, 0, 6.2832, 0, 1.72), '#2f7d40', { p: [-1, 103, 0], r: [0, 0, 0.42] }); M.add(K.cone(9, 26, 10), '#2f7d40', { p: [-20, 112, 0], r: [0, 0, 1.75] }); M.add(K.cone(2.4, 26, 5), '#ff7a4a', { p: [-6, 128, 9], r: [0.5, 0, 0.9], s: [1, 1, 0.35] });
    M.add(K.cyl(7, 6, 36, 10), '#8a5a30', { p: [-15, 66, -4], r: [0, 0, 0.5] }); for (k = 0; k < 4; k++) { M.add(K.cyl(0.9, 0.9, 14, 5), '#e2c088', { p: [-26 + k * 2.6, 88 + (k % 2) * 2, -7 + k * 2.4], r: [0, 0, 0.5] }); M.add(K.box(1, 9, 5), k % 2 ? '#ff5a4f' : '#ffffff', { p: [-28.6 + k * 2.6, 93 + (k % 2) * 2, -7 + k * 2.4], r: [0, 0, 0.5] }); }
    man.add(M.mesh(manM));
  })();
  /* 망토 */
  var capeU = { uW_: WU, uK_: { value: 1 } }, cape = new THREE.Mesh(new THREE.PlaneGeometry(34, 56, 8, 10), K.patch(K.mat('#c9472f', { r: 0.85, side: THREE.DoubleSide }), '', '', capeU, '', 'float d_ = (28. - position.y) / 56.; transformed = vec3(-16. - d_ * (16. + uW_ * -20. ) - abs(sin(uT * 4. + d_ * 5. + position.x * .1)) * d_ * 7., 78. - d_ * 58., position.x * (.7 + d_ * .5) + sin(uT * 3. + d_ * 6.) * d_ * 4.);'));
  swayFix(cape.material); cape.castShadow = true; cape.frustumCulled = false; man.add(cape);
  var arm = [0, 1].map(function () { var g = new THREE.Group(), m = K.model().add(K.cyl(4.4, 5.4, 1, 10), '#47a055').mesh(manM), h = new THREE.Mesh(K.ball(5.4, 12), K.mat('#7a4c2a', { r: 0.7 })); h.castShadow = true; scene.add(m, h); return { m: m, h: h }; });
  function limb(a, x0, y0, z0, x1, y1, z1) { v0.set(x1 - x0, y1 - y0, z1 - z0); var l = v0.length(); a.m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); a.m.quaternion.setFromUnitVectors(up, v0.divideScalar(l)); a.m.scale.set(1, l, 1); a.h.position.set(x1, y1, z1); }
  /* 활 */
  var bow = new THREE.Group(), limbs = [], woodM = K.mat('#ffffff', { r: 0.35, v: true, env: 1.3 }); scene.add(bow);
  [1, -1].forEach(function (s) { var c = new THREE.CatmullRomCurve3([[1, 0], [6, 16], [4, 34], [-6, 50], [-15, 58], [-12, 66]].map(function (p) { return new THREE.Vector3(p[0], p[1] * s, 0); })), M = K.model(), k, g = new THREE.TubeGeometry(c, 22, 3.1, 8); M.add(g, '#b5642a'); M.add(new THREE.TorusGeometry(4, 1.3, 6, 12), '#ffd98a', { p: [6, 17 * s, 0], r: [Math.PI / 2, 0, 0] }); M.add(new THREE.TorusGeometry(3.6, 1.2, 6, 12), '#ffd98a', { p: [-4, 48 * s, 0], r: [Math.PI / 2, 0, 0.5 * s] }); M.add(K.ball(3.6, 8), '#ffd98a', { p: [-12, 66 * s, 0] }); var m = M.mesh(woodM); bow.add(m); limbs.push(m); });
  bow.add(K.model().add(K.cyl(4.4, 4.4, 20, 10), '#5b3320').mesh(woodM)); var str = [0, 1].map(function () { var m = new THREE.Mesh(K.cyl(0.75, 0.75, 1, 5), K.mat('#fff6e0', { r: 0.5, e: '#887755', ei: 0.4 })); bow.add(m); return m; });
  function line(m, x0, y0, x1, y1) { var dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); m.rotation.z = Math.atan2(dy, dx) - Math.PI / 2; m.scale.y = l; }
  var arrowG = (function () { var M = K.model(), k; M.add(K.cyl(1.35, 1.35, 70, 8), '#e2bd82', { p: [-38, 0, 0], r: [0, 0, Math.PI / 2] }); M.add(K.cone(3.6, 12, 6), '#cfd8e6', { p: [-1, 0, 0], r: [0, 0, -Math.PI / 2] }); for (k = 0; k < 3; k++) { var a = k * 2.0944 + 0.5; M.add(K.box(19, 6.5, 0.8), k === 0 ? '#ffffff' : '#ff4f3f', { p: [-62, Math.cos(a) * 3.6, Math.sin(a) * 3.6], r: [a, 0, 0], shade: function () { return 1; } }); } M.add(K.cyl(1.9, 1.9, 5, 8), '#3a2a20', { p: [-74, 0, 0], r: [0, 0, Math.PI / 2] }); return M.geo(); })();
  var arM = K.mat('#ffffff', { r: 0.45, v: true }), arrowH = new THREE.Mesh(arrowG, arM), arrowF = new THREE.Mesh(arrowG, arM); arrowH.castShadow = arrowF.castShadow = true; bow.add(arrowH); scene.add(arrowF);

  /* 바람 깃발 */
  var flagP = K.model().add(K.cyl(2.4, 3.4, 170, 8), '#8f6239', { p: [0, 85, 0] }).add(K.ball(5, 10), '#ffd98a', { p: [0, 172, 0] }).mesh(manM), flag = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 16, 5), K.patch(K.mat('#ff5a45', { r: 0.7, side: THREE.DoubleSide }), ' float st_ = step(.5, fract(vW.y * .035)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .93, .82), st_ * .9);', '', { uW_: WU, uK_: { value: 1 } }, '', 'float u_ = position.x + .5, s_ = clamp(abs(uW_), .12, 1.), d2_ = uW_ < 0. ? -1. : 1.; transformed = vec3(d2_ * u_ * 84. * (.35 + .65 * s_), 152. + (position.y) * 40. * (1. - u_ * .25) - u_ * u_ * 60. * (1. - s_) + sin(uT * (5. + s_ * 7.) - u_ * 7.) * u_ * 5., sin(uT * (6. + s_ * 8.) - u_ * 8.) * u_ * 13.);'));
  swayFix(flag.material); flag.frustumCulled = false; flag.castShadow = true; scene.add(flagP, flag);

  K.chunkMat = new THREE.MeshStandardMaterial({ roughness: 0.8, flatShading: true }); K.floorY = 0;
  function rnd(a, b) { return a + Math.random() * (b - a); }

  /* ---------- 사건 → 연출 ---------- */
  var close = 0, closeX = 0, closeY = 0, foll = 0, fadeT = 0, wantTod = 0, jolt = 0, face = 0, petals = 0, lookX = 0, lookY = 0;
  function handle(e) {
    var x = e.x, y = GY - e.y, k;
    if (e.t === 'reset') { K.clearFx(); close = foll = 0; wantTod = 0; return; }
    if (e.t === 'stage') { fadeT = 0.9; return; }
    if (e.t === 'shoot') { K.burst(6, function () { return { x: x, y: y, z: 0, vx: Math.cos(e.a) * rnd(60, 260), vy: -Math.sin(e.a) * rnd(60, 260) + rnd(-40, 40), vz: rnd(-60, 60), s: 14, e: 30, t: rnd(0.2, 0.4), c: '#ffffff', a: 0.35, k: 1, add: 0.2, d: 3 }; }); close = 0; return; }
    if (e.t === 'popb') { for (k = 0; k < 10; k++) K.chunk({ x: x + rnd(-8, 8), y: y + rnd(-8, 8), z: rnd(-8, 8), vx: rnd(-260, 320), vy: rnd(-60, 320), vz: rnd(-200, 200), s: rnd(4, 9), fl: 0.2, c: PC[e.c], t: rnd(0.6, 1.1) }); K.puff({ x: x, y: y, z: 6, s: 30, e: 130, t: 0.3, c: '#ffffff', k: 2, a: 0.9 }); K.puff({ x: x, y: y, z: 8, s: 90, e: 20, t: 0.22, c: PC[e.c], m: 1.5 }); return; }
    if (e.t === 'mill') { K.burst(12, function () { return { x: x, y: y, z: 8, vx: rnd(-260, 80), vy: rnd(-120, 260), vz: rnd(-100, 160), s: rnd(7, 14), e: 1, t: rnd(0.3, 0.6), c: '#ffc46a', m: 1.8, g: 600 }; }); return; }
    if (e.t === 'ground') { K.burst(8, function () { return { x: x, y: y + 6, z: 0, vx: rnd(-90, 90), vy: rnd(40, 160), vz: rnd(-60, 90), s: rnd(12, 22), e: 44, t: rnd(0.4, 0.8), c: '#b99a6a', k: 1, add: 0, a: 0.7, d: 3 }; }); return; }
    if (e.t === 'hit') {
      var n = e.pts >= 9 ? 26 : 12; for (k = 0; k < n; k++) K.chunk({ x: x - 12, y: y + rnd(-8, 8), z: rnd(-8, 8), vx: rnd(-340, -20), vy: rnd(-40, 380), vz: rnd(-200, 200), s: rnd(2.5, 6.5), fl: 0.35, c: k % 3 ? '#e8c270' : '#b98838', t: rnd(0.6, 1.4) });
      K.puff({ x: x - 14, y: y, z: 4, s: 24, e: e.pts >= 9 ? 230 : 110, t: 0.45, c: e.pts >= 9 ? '#ffe08a' : '#ffffff', k: 2, a: 0.95 }); K.puff({ x: x - 14, y: y, z: 6, s: 110, e: 30, t: 0.25, c: '#fff2c8', m: 1.4 });
      if (e.pts >= 9) { var cs = ['#ffd23f', '#ff6f61', '#6fc3ff', '#8be06a', '#ffffff']; for (k = 0; k < (e.pts === 10 ? 40 : 18); k++) K.chunk({ x: x - 20, y: y + 10, z: rnd(-20, 20), vx: rnd(-360, 160), vy: rnd(160, 640), vz: rnd(-260, 260), s: rnd(4, 7.5), fl: 0.2, c: cs[k % 5], t: rnd(1.2, 2.2), g: 620 }); K.flash('#fff0c0', 0.18); }
      if (e.fire) K.burst(14, function () { return { x: x - 10, y: y, z: rnd(-10, 10), vx: rnd(-160, 40), vy: rnd(20, 220), vz: rnd(-90, 90), s: rnd(26, 44), e: 8, t: rnd(0.35, 0.7), c: Math.random() < 0.5 ? '#ff8420' : '#ff4a12', m: 1.1, k: 1, add: 0.85, a: 0.9, d: 2 }; });
      close = e.pts >= 9 ? 1.25 : 0.7; closeX = x - 26; closeY = y; jolt = e.pts >= 9 ? 9 : 4;
    }
  }

  /* ---------- 매 프레임 ---------- */
  var pos = new THREE.Vector3(), look = new THREE.Vector3(), cp = new THREE.Vector3(), cl = new THREE.Vector3(), first = true, wv = 0, tH = 0, tr = 54;
  function update(st, dt, sh) {
    GY = st.GY; if (st.ev.length) { for (var e = 0; e < st.ev.length; e++) handle(st.ev[e]); st.ev.length = 0; }
    K.step(dt); var t = K.time, T = st.target, W = st.W, H = st.H, k, b, ar = st.arrow;
    wv += (st.wind / 6 - wv) * Math.min(1, dt * 2.5); WU.value = Math.max(-1.3, Math.min(1.3, wv)); K.skyU.uSun.value; mills.forEach(function (m, n) { m.rotation.z -= dt * (0.25 + wv * 1.6) * (1 - n * 0.12); });
    if (fadeT > 0) { fadeT -= dt; K.grade.fade = Math.abs(fadeT - 0.45) / 0.45; if (fadeT < 0.45) tod(st.stage); if (fadeT <= 0) K.grade.fade = 1; } else tod(st.stage);
    // 과녁
    if (T) {
      var y = GY - T.y, bo = T.born * T.born * (3 - 2 * T.born), pop = T.born < 1 ? 1 + Math.sin(T.born * Math.PI) * 0.14 : 1, wob = T.hit > 0 ? Math.sin(T.hit * 26) * T.hit * 0.13 : 0, fly = T.kind === 'fly';
      tr = T.r; tg.position.set(T.x, y, 0); tgIn.scale.setScalar(tr * (0.2 + 0.8 * bo) * pop); tgIn.rotation.set(0, 0, wob + (fly ? Math.sin(t * 1.3) * 0.04 : 0)); legs.visible = !fly;
      pillar.visible = cap.visible = !fly; balloon.visible = fly;
      if (fly) { balloon.position.set(T.x + 4, y + tr + 112, -4); balloon.rotation.z = Math.sin(t * 1.1) * 0.05 - wv * 0.06; balloon.scale.setScalar(0.4 + 0.6 * bo); }
      else { var base = Math.max(8, y - tr * 1.52) * bo; pillar.position.set(T.x + 6, -26, 0); pillar.scale.set(tr * 0.92 + base * 0.05, base + 26, tr * 0.92 + base * 0.05); cap.position.set(T.x + 6, base, 0); cap.scale.setScalar((tr * 0.92 + base * 0.05) * 0.98); if (T.born < 1 && Math.random() < 0.5) K.puff({ x: T.x + rnd(-50, 50), y: 6, z: rnd(-20, 50), vx: rnd(-40, 40), vy: rnd(20, 60), s: 26, e: 70, t: 0.6, c: '#c8b48a', k: 1, add: 0, a: 0.5, d: 2 }); }
    }
    popI.begin(); strI.begin(); for (k = 0; k < st.pops.length; k++) { b = st.pops[k]; if (!b.on) continue; var by = GY - b.y + Math.sin(b.t * 2) * 3; popI.put(b.x, by, 0, b.r, b.r, b.r, 0, t, wv * -0.12, PC[b.c]); strI.put(b.x - wv * 4, by - b.r * 1.2 - 20, 0, 1, 40, 1, 0, 0, wv * -0.2); } popI.end(); strI.end();
    gate.visible = !!st.mill; if (st.mill) { var my = GY - st.mill.y; gate.position.set(st.mill.x, my, 0); gBl.rotation.z = -st.mill.a; gate.pole.scale.y = my + 40; gate.pole.position.set(0, -(my + 40) / 2 - 2, -14); }
    // 궁수와 활
    var a = -st.aim.a, bx = st.BX + st.BOWX, byy = GY - st.BY + st.BOWY, p = st.pull, ca = Math.cos(a), sa = Math.sin(a), rec = st.recoil;
    man.position.set(st.BX, GY - st.BY, 0); man.scale.set(1, 1 + Math.sin(t * 2.4) * 0.008, 1); man.rotation.z = Math.max(-0.05, Math.min(0.16, a * 0.12)) - rec * 0.05;
    bow.position.set(bx, byy, 0); bow.rotation.set(0, 0, a); var fx = p * 0.30 - rec * Math.sin(t * 60) * 0.12; limbs[0].rotation.z = fx; limbs[1].rotation.z = -fx; var tx = -12 * Math.cos(fx) - 66 * Math.sin(fx), ty = 66 * Math.cos(fx) - 12 * Math.sin(fx), nx = -13 - p * 34; if (p < 0.02 && rec > 0.05) nx = -13 + Math.sin(t * 70) * rec * 6;
    line(str[0], tx, ty, nx, 0); line(str[1], tx, -ty, nx, 0); arrowH.visible = !ar; arrowH.position.x = nx + 76;
    limb(arm[0], st.BX + 9, GY - st.BY + 74, 5, bx + 1, byy, 1); var hx = nx - 3; limb(arm[1], st.BX - 4, GY - st.BY + 75, -4, bx + hx * ca, byy + hx * sa, 4);
    if (p > 0.6 && st.state === 'playing') { bow.position.x += rnd(-1, 1) * (p - 0.6) * 1.6; bow.position.y += rnd(-1, 1) * (p - 0.6) * 1.6; }
    if (st.fire && !ar) { var tx2 = bx + (nx + 78) * ca, ty2 = byy + (nx + 78) * sa; K.puff({ x: tx2 + rnd(-3, 3), y: ty2 + rnd(-3, 3), z: rnd(-3, 3), vx: wv * 40, vy: rnd(60, 130), s: rnd(16, 26), e: 5, t: rnd(0.25, 0.45), c: Math.random() < 0.6 ? '#ff7a14' : '#ffb930', m: 1.15, add: 0.9, a: 0.9, k: 1 }); }
    // 날아가는 화살
    arrowF.visible = !!(ar && !ar.gone); if (ar && !ar.gone) {
      var an = ar.stuck ? (ar.dy == null ? Math.atan2(ar.vy, ar.vx) : ar.an || 0) : Math.atan2(ar.vy, ar.vx); if (!ar.stuck) ar.an = an * 0.6; an += ar.spin;
      arrowF.position.set(ar.x + (ar.stuck && ar.dy != null ? 6 : 0), GY - ar.y, 0); arrowF.rotation.set(ar.stuck ? 0 : t * 22, 0, -an, 'ZYX'); if (T && T.hit > 0 && ar.dy != null) arrowF.rotation.z += Math.sin(T.hit * 40) * T.hit * 0.10;
      if (!ar.stuck) { var ux = Math.cos(an), uy = -Math.sin(an); K.puff({ x: ar.x - ux * 60, y: GY - ar.y - uy * 60, z: 0, s: 9, e: 2, t: 0.32, c: '#ffffff', a: 0.6 }); if (ar.fire) for (k = 0; k < 2; k++) K.puff({ x: ar.x - ux * rnd(0, 26), y: GY - ar.y - uy * rnd(0, 26), z: rnd(-3, 3), vx: rnd(-30, 30), vy: rnd(10, 70), s: rnd(24, 38), e: 6, t: rnd(0.25, 0.5), c: Math.random() < 0.6 ? '#ff6a10' : '#ffb020', m: 1.1, add: 0.85, a: 0.9, k: 1 }); }
      else if (ar.fire && Math.random() < 0.6) K.puff({ x: ar.x - 14, y: GY - ar.y, z: rnd(-8, 8), vy: rnd(40, 100), s: 22, e: 5, t: 0.45, c: '#ff7a14', m: 1.1, add: 0.85, k: 1 });
    }
    flagP.position.set(W * 0.40, hill(W * 0.4, -80) - 4, -80); flag.position.copy(flagP.position);
    // 바람에 날리는 꽃씨
    petals -= dt; if (petals <= 0) { petals = K.mob ? 0.16 : 0.09; var s = wv >= 0 ? 1 : -1; K.puff({ x: W * 0.5 - s * W * rnd(-0.4, 0.8), y: rnd(20, H * 0.75), z: rnd(-160, 160), vx: s * (30 + Math.abs(wv) * 260) * rnd(0.7, 1.2), vy: rnd(-16, 10), s: rnd(5, 9), e: 5, t: rnd(1.6, 3), c: Math.random() < 0.3 ? '#ffc0cc' : '#ffffff', add: 0.1, a: 0.75, fi: 3, hold: 1 }); }
    // 카메라
    var land = W > H, tv = Math.tan(15 * Math.PI / 180), D = H * 0.5 * (land ? 1.02 : 1.05) / tv, yaw = land ? -0.36 : -0.40, pit = 0.055, cx = W * (land ? 0.5 : 0.475), cy = GY - H * 0.5 + (land ? 6 : 10), flyA = ar && !ar.stuck && !ar.off, wantF = flyA ? 1 : 0;
    foll += (wantF - foll) * Math.min(1, dt * (wantF ? 2.6 : 3.4)); close = Math.max(0, close - dt); face += ((close > 0 ? 1 : 0) - face) * Math.min(1, dt * (close > 0 ? 7 : 3));
    if (flyA) { lookX += (ar.x + 90 - lookX) * Math.min(1, dt * 7); lookY += (GY - ar.y - lookY) * Math.min(1, dt * 7); } else { lookX += (cx - lookX) * Math.min(1, dt * 3); lookY += (cy - lookY) * Math.min(1, dt * 3); }
    if (cam.aspect !== W / H || cam.fov !== 30) { cam.aspect = W / H; cam.fov = 30; cam.updateProjectionMatrix(); lookX = cx; lookY = cy; }
    var pz = (st.state === 'playing' && !ar ? p * 0.05 : 0), F = foll * 0.42, lx = cx + (lookX - cx) * F, ly = cy + (lookY - cy) * F, dist = D * (1 - 0.17 * foll - pz), yw = yaw - 0.05 * foll; lx = lx - (cx - bx) * pz * 1.2; ly = ly - (cy - byy) * pz * 1.2;
    if (st.state === 'ready') { yw = yaw + Math.sin(t * 0.2) * 0.12; dist = D * 0.97; }
    lx += (closeX - lx) * face * 0.62; ly += (closeY - ly) * face * 0.62; dist *= 1 - 0.36 * face; yw -= 0.26 * face; jolt *= Math.exp(-dt * 7);
    look.set(lx + jolt * rnd(-1, 1) * 0.4, ly + jolt * rnd(-1, 1) * 0.4, 0); pos.set(lx + Math.sin(yw) * Math.cos(pit) * dist, ly + Math.sin(pit) * dist, Math.cos(yw) * Math.cos(pit) * dist); if (pos.y < 70) pos.y = 70;
    cam.position.copy(pos); if (sh) { cam.position.x += sh[0]; cam.position.y -= sh[1]; } cam.lookAt(look); cam.updateMatrixWorld(true);
    if (sun.target.position.x !== W / 2) { sun.target.position.set(W / 2, 200, -60); sun.position.copy(sun.target.position).add(sunD); }
  }
  tod(0);
  var _s = {}, _a = [0, 0, 1];
  return {
    camera: cam, update: update, render: function () { K.render(cam); }, lighter: K.lighter,
    warm: K.warm(cam, function (on) { if (on) update(A.G3D.state(), 0.001, null); }),
    map: function (x, y) { K.toScreen(x, GY - y, 0, cam, _s); _a[0] = _s.x; _a[1] = _s.y; return _a; },
    at: function (x, y) { return K.toScreen(x, GY - y, 0, cam, {}); }
  };
});
