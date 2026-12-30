/* 벽돌 깨기 3D 장면 (게임 규칙은 breakout/index.html, 그림은 여기)
   - 게임 평면(z=0)이 화면과 정확히 맞는 상자 무대입니다. 월드: x, -y, z(위로). 뒷벽은 z=-72라서 벽돌과 공의 그림자가 떨어집니다.
   - 벽돌은 종류별 InstancedMesh, 앞면 무늬는 게임이 준 캔버스(state.face)를 색에 곱합니다.
   - 세계(0 벽돌집, 1 얼음 동굴, 2 노을 신전)는 setScene이 뒷벽, 장식, 조명 색을 바꿉니다. 조명 수는 바꾸지 않습니다.
   - 먼지와 점수 글자는 게임이 위 2D 캔버스에 겹쳐 그립니다. */
Arcade.G3D.define('breakout', function (X) {
  'use strict';
  var THREE = X.THREE, scene = X.scene, TAU = Math.PI * 2, SOFT = !!X.soft, LITE = X.lite && !SOFT, BACK = -72, DEP = 36;
  if (THREE.NeutralToneMapping) X.renderer.toneMapping = THREE.NeutralToneMapping;
  var cam = X.planeCam(300, 520, 900);

  /* ---------- 빛과 비침 ---------- */
  var hemi = new THREE.HemisphereLight(0xffffff, 0xc08850, 1); scene.add(hemi);
  var sun = new THREE.DirectionalLight(0xffffff, 2.4); scene.add(sun); scene.add(sun.target);
  var lampA = new THREE.PointLight(0xffb060, 0, 520, 1.1), lampB = new THREE.PointLight(0xffb060, 0, 520, 1.1), boomL = new THREE.PointLight(0xffb060, 0, 620, 1.0); scene.add(lampA, lampB, boomL);
  if (SOFT) { sun.castShadow = true; var ms = X.mobile ? 1024 : 2048; sun.shadow.mapSize.set(ms, ms); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 1.1; sun.shadow.radius = 3; sun.shadow.camera.near = 50; sun.shadow.camera.far = 2600; }
  var LIGHT = [
    { s: [0xfff1d8, 2.7, -300, 420, 640], h: [0xfff6ea, 0xc79a70, 1.45], a: [0xffc070, 0] },
    { s: [0xe4f4ff, 2.5, -260, 460, 620], h: [0xcfeaff, 0x5f8fd0, 1.35], a: [0x8fd4ff, 2.4] },
    { s: [0xffcfa4, 2.6, -380, 330, 560], h: [0xe8d4ea, 0x6a4a86, 1.3], a: [0xff8a3a, 4.2] }
  ];
  // 쇠, 금, 얼음에 비칠 주변 (작은 방 하나를 한 번만 구움)
  (function () {
    var e = new THREE.Scene(), box = function (c, k, x, y, z, w, h, d) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); e.add(m); };
    var room = new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({ color: 0x6b5a4c, side: THREE.BackSide })); e.add(room); box(0xfff2dc, 6, -5, 9, 4, 9, 0.4, 7); box(0xffe2b8, 3.5, 8.8, 2, 5, 0.4, 7, 3); box(0xbfd6ff, 2.4, -9, 0, 3, 0.4, 9, 6); box(0x2a1a10, 1, 0, -9.6, 0, 19, 0.4, 19); box(0xffffff, 4, 2, 5, 9.6, 6, 2.2, 0.3);
    try { var pm = new THREE.PMREMGenerator(X.renderer); scene.environment = pm.fromScene(e, 0.03).texture; scene.environmentIntensity = 0.45; pm.dispose(); } catch (er) {}
  })();

  /* ---------- 도형을 합치는 도구 ---------- */
  var tc = new THREE.Color(), tc2 = new THREE.Color(), v3 = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3();
  function mat4(p, r, s) { return new THREE.Matrix4().compose(new THREE.Vector3(p[0], p[1], p[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler(r ? r[0] : 0, r ? r[1] : 0, r ? r[2] : 0)), s == null ? new THREE.Vector3(1, 1, 1) : typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(s[0], s[1], s[2])); }
  function Kit() { this.p = []; this.n = []; this.c = []; }
  Kit.prototype.add = function (g, col, p, r, s, ax) { // col: 색 하나 또는 [아래, 위] (ax 'z' 높이, 기본 y)
    g = g.index ? g.toNonIndexed() : g.clone(); g.applyMatrix4(mat4(p || [0, 0, 0], r, s)); var P = g.attributes.position, N = g.attributes.normal, i, two = Array.isArray(col), f = ax === 'z' ? 'getZ' : 'getY', a = 1e9, b = -1e9; tc.set(two ? col[0] : col);
    if (two) { tc2.set(col[1]); for (i = 0; i < P.count; i++) { a = Math.min(a, P[f](i)); b = Math.max(b, P[f](i)); } }
    for (i = 0; i < P.count; i++) { this.p.push(P.getX(i), P.getY(i), P.getZ(i)); this.n.push(N.getX(i), N.getY(i), N.getZ(i)); var k = two ? (P[f](i) - a) / (b - a || 1) : 0; this.c.push(two ? tc.r + (tc2.r - tc.r) * k : tc.r, two ? tc.g + (tc2.g - tc.g) * k : tc.g, two ? tc.b + (tc2.b - tc.b) * k : tc.b); } return this;
  };
  Kit.prototype.geo = function () { var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); return g; };
  function sph(r, a, b) { return new THREE.SphereGeometry(r, a || 18, b || 12); }
  function cylY(a, b, h, n) { return new THREE.CylinderGeometry(a, b, h, n || 14); }
  function cylX(a, b, h, n) { var g = cylY(a, b, h, n); g.rotateZ(Math.PI / 2); return g; }
  function cylZ(a, b, h, n) { var g = cylY(a, b, h, n); g.rotateX(Math.PI / 2); return g; }
  function rbox(w, h, d, r) { return X.roundBox(w, h, d, r || 4, LITE ? 1 : 2); }
  function hash(n) { var s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }
  function noise3(x, y, z) { return Math.sin(x * 1.7 + y * 2.3 + 1.1) * 0.5 + Math.sin(y * 3.1 - z * 2.7 + 4.2) * 0.3 + Math.sin(z * 4.3 + x * 3.7) * 0.2; }
  function rough(g, k, seed, f) { var P = g.attributes.position, i; f = f || 0.09; for (i = 0; i < P.count; i++) { var x = P.getX(i), y = P.getY(i), z = P.getZ(i), n = noise3(x * f + seed, y * f, z * f); v3.set(x, y, z).normalize(); P.setXYZ(i, x + v3.x * n * k, y + v3.y * n * k, z + v3.z * n * k); } g.computeVertexNormals(); return g; }
  function mesh(g, m, noCast) { var o = new THREE.Mesh(g, m); o.castShadow = SOFT && !noCast; o.receiveShadow = SOFT; return o; }
  function inst(g, m, n, noCast) { var o = new THREE.InstancedMesh(g, m, n); o.castShadow = SOFT && !noCast; o.receiveShadow = SOFT; o.frustumCulled = false; o.count = 0; scene.add(o); return o; }
  var VC = function (r, m, e) { return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: r, metalness: m || 0, envMapIntensity: e == null ? 1 : e }); };
  var MATTE = VC(0.86), GLOSS = VC(0.34, 0.05), METAL = VC(0.36, 0.8, 1.8);

  /* 그림자를 못 켜는 기기: 뒷벽에 부드러운 얼룩 */
  var blobT = X.canvasTex(64, 64, function (x) { var g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(20,8,0,.6)'); g.addColorStop(0.6, 'rgba(20,8,0,.35)'); g.addColorStop(1, 'rgba(20,8,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
  var blobs = null, blobN = 0; if (!SOFT) { blobs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false }), 110); blobs.frustumCulled = false; blobs.renderOrder = 1; scene.add(blobs); }
  function blob(x, y, w, h) { if (!blobs || blobN >= 110) return; M.compose(P3.set(x + 22, -y - 26, BACK + 2), Q.identity(), S3.set(w, h, 1)); blobs.setMatrixAt(blobN++, M); }

  /* ---------- 무대: 뒷벽, 옆벽, 바닥, 머릿돌 ---------- */
  var wallM = new THREE.MeshStandardMaterial({ roughness: 0.92 }), wall = mesh(new THREE.PlaneGeometry(1, 1), wallM, true); scene.add(wall);
  var sideM = new THREE.MeshStandardMaterial({ roughness: 0.85 }), side = [mesh(new THREE.PlaneGeometry(1, 1), sideM, true), mesh(new THREE.PlaneGeometry(1, 1), sideM, true)], ceil = mesh(new THREE.PlaneGeometry(1, 1), sideM, true), floor = mesh(new THREE.PlaneGeometry(1, 1), sideM, true); scene.add(side[0], side[1], ceil, floor);
  var beam = new THREE.Group(); scene.add(beam); var decor = [new THREE.Group(), new THREE.Group(), new THREE.Group()]; decor.forEach(function (d) { scene.add(d); }); var flames = [];
  function sideTex(w) {
    return X.canvasTex(128, 512, function (x, W, H) {
      var i; if (w === 0) { x.fillStyle = '#8d5c38'; x.fillRect(0, 0, W, H); for (i = 0; i < 40; i++) { x.fillStyle = i % 2 ? 'rgba(50,22,6,.22)' : 'rgba(255,210,150,.13)'; x.fillRect(hash(i) * W, 0, 1 + hash(i + 3) * 5, H); } }
      else if (w === 1) { x.fillStyle = '#7fb4d8'; x.fillRect(0, 0, W, H); for (i = 0; i < 40; i++) { x.fillStyle = i % 2 ? 'rgba(230,248,255,.25)' : 'rgba(30,80,140,.2)'; x.beginPath(); x.moveTo(hash(i) * W, hash(i + 9) * H); x.lineTo(hash(i + 1) * W, hash(i + 9) * H + 60); x.lineTo(hash(i + 2) * W, hash(i + 9) * H + 20); x.fill(); } }
      else { for (i = 0; i < 9; i++) { x.fillStyle = ['#8a6f80', '#7d6476', '#947a8a'][i % 3]; x.fillRect(0, i * 57, W, 57); x.fillStyle = 'rgba(40,14,4,.4)'; x.fillRect(0, i * 57, W, 4); } }
    });
  }
  var SIDE = []; function sideOf(w) { return SIDE[w] || (SIDE[w] = sideTex(w)); }
  function clearG(g) { while (g.children.length) { var c = g.children[0]; g.remove(c); if (c.geometry) c.geometry.dispose(); } }
  function plank(w, h, d, c, seed) { return rough(rbox(w, h, d, 5), 1.4, seed || 1, 0.05); }
  function buildDecor(st) {
    var W = st.W, H = st.H, T = st.TOP, w = st.world, i, k, d = decor[w]; decor.forEach(function (g, n) { clearG(g); g.visible = n === w; }); clearG(beam); flames = [];
    if (T) { // 점수판이 얹히는 머릿돌
      k = new Kit(); if (w === 0) { k.add(rbox(W + 60, T - 4, 60, 8), ['#5a3218', '#8a5630'], [W / 2, -T / 2 + 2, -20]); for (i = 0; i < 5; i++) k.add(rbox(W + 60, 1.6, 1.5, 0.5), '#3f220f', [W / 2, -12 - i * 13 - hash(i) * 5, 11]); }
      if (w === 1) { k.add(rbox(W + 60, T - 14, 60, 10), ['#2f6596', '#5e9cc8'], [W / 2, -T / 2 + 8, -20]); k.add(rough(rbox(W + 60, 16, 66, 7), 5, 3, 0.06), ['#d3ebf8', '#ffffff'], [W / 2, -T + 8, -18]); }
      if (w === 2) { k.add(rbox(W + 60, T - 6, 60, 6), ['#7a4a2a', '#b0764a'], [W / 2, -T / 2 + 3, -20]); k.add(rbox(W + 60, 6, 68, 2), '#e0b04c', [W / 2, -T + 9, -18]); for (i = 0; i * 40 < W; i++) k.add(cylZ(6, 6, 4, 16), '#8a5630', [20 + i * 40, -T + 20, 12]); }
      beam.add(mesh(k.geo(), w === 2 ? GLOSS : MATTE));
    }
    k = new Kit(); var F = st.FLOOR;
    if (w === 0) { // 들보, 화분, 덩굴, 걸린 등불
      k.add(plank(W + 80, 26, 22, 0, 2), ['#5f3a1e', '#9a6a3e'], [W / 2, -H * 0.6, BACK + 10]); [[0.22], [0.78]].forEach(function (q, n) { k.add(plank(22, H * 0.4, 18, 0, n + 4), ['#5f3a1e', '#93643a'], [W * q[0], -H * 0.8, BACK + 8]); });
      var pot = function (x, s) { k.add(cylY(17 * s, 12 * s, 26 * s, 18), ['#8a4024', '#c9704a'], [x, -F + 13 * s, -34]).add(cylY(19 * s, 19 * s, 7 * s, 18), '#d9845c', [x, -F + 27 * s, -34]); for (var j = 0; j < 16; j++) { var a = j * 2.4, r = (6 + hash(j) * 15) * s; k.add(sph(1, 8, 6), j % 3 ? ['#3f6a34', '#7fae52'] : ['#4f7a3a', '#a3c864'], [x + Math.cos(a) * r, -F + (38 + hash(j + 4) * 26) * s, -34 + Math.sin(a) * r * 0.7], [0, 0, a], [9 * s, 5 * s, 5 * s]); } for (j = 0; j < 5; j++) k.add(sph(4 * s, 8, 6), '#e8a0a8', [x + (hash(j + 20) - 0.5) * 34 * s, -F + (52 + hash(j + 8) * 16) * s, -24]); };
      pot(38, 1); pot(W - 36, 1.15);
      for (i = 0; i < 46; i++) { var sd = i % 2, vy = T + 20 + hash(i) * H * 0.5, vx = (sd ? W - 6 : 6) + (sd ? -1 : 1) * hash(i + 7) * 26 * (1 - (vy - T) / (H * 0.62)); k.add(sph(1, 7, 5), i % 3 ? ['#3c6230', '#6f9c48'] : ['#567f3a', '#9ac25e'], [vx, -vy, BACK + 14 + hash(i + 2) * 26], [0.3, 0.4, hash(i) * 6], [9, 6, 3]); }
    }
    if (w === 1) { // 고드름, 수정, 눈더미
      for (i = 0; i < 26; i++) { var ix = hash(i * 1.3) * W, il = 26 + hash(i + 5) * 74 * (1 - 0.5 * Math.sin(ix / W * Math.PI)), g = new THREE.ConeGeometry(5 + hash(i) * 6, il, 9); k.add(g, ['#eaf8ff', '#7db8dc'], [ix, -T - il / 2, BACK + 14 + hash(i + 9) * 22], [Math.PI, 0, 0]); }
      var cr = new Kit(); [[30, 1], [62, 0.7], [14, 0.8], [W - 34, 1.15], [W - 74, 0.72], [W - 12, 0.85]].forEach(function (q, n) { for (var j = 0; j < 4; j++) { var h = (46 + hash(n * 5 + j) * 60) * q[1], a = (hash(n + j * 3) - 0.5) * 0.9; cr.add(new THREE.CylinderGeometry(0.5, 9 * q[1], h * 0.3, 6), ['#7fd0f0', '#f0fcff'], [q[0] - Math.sin(a) * h * 0.85, -F + h * 0.85 * Math.cos(a), -40 + j * 7], [0, j, a]).add(new THREE.CylinderGeometry(9 * q[1], 7 * q[1], h * 0.7, 6), ['#3f86c0', '#8fd6f2'], [q[0] - Math.sin(a) * h * 0.35, -F + h * 0.35 * Math.cos(a), -40 + j * 7], [0, j, a]); } });
      d.add(mesh(cr.geo(), GLOSS)); for (i = 0; i < 12; i++) k.add(rough(sph(1, 16, 10), 0.12, i, 2), ['#b9d8ee', '#ffffff'], [i * W / 11, -F - 8, -42 + hash(i) * 24], null, [44 + hash(i) * 26, 16 + hash(i + 3) * 12, 20]);
    }
    if (w === 2) { // 기둥과 횃불
      [44, W - 44].forEach(function (cx, n) { k.add(rbox(66, 20, 44, 4), ['#80502e', '#c08a54'], [cx, -F + 8, BACK + 20]).add(rbox(62, 22, 42, 4), ['#a06a3c', '#d8a466'], [cx, -T - 11, BACK + 20]); var g = cylY(21, 24, H - T - 30, 28), P = g.attributes.position; for (var j = 0; j < P.count; j++) { var a = Math.atan2(P.getZ(j), P.getX(j)), r = 1 + 0.09 * Math.cos(a * 14); P.setX(j, P.getX(j) * r); P.setZ(j, P.getZ(j) * r); } g.computeVertexNormals(); k.add(g, ['#7a4a2c', '#c8925a'], [cx, -(T + (H - T) / 2), BACK + 12]); });
      [130, W - 130].forEach(function (cx, n) { var cy = H * 0.6; k.add(cylY(9, 5, 20, 12), ['#5a3a18', '#c08a34'], [cx, -cy, BACK + 22]).add(cylY(3.5, 3.5, 30, 8), '#6a4520', [cx, -cy - 20, BACK + 20]).add(rbox(14, 22, 8, 2), '#7a5224', [cx, -cy - 26, BACK + 6]); flames.push([cx, cy - 20]); });
      for (i = 0; i < 7; i++) k.add(rough(sph(1, 12, 8), 0.2, i, 2), ['#8a5a34', '#d8a868'], [hash(i + 3) * W, -F - 6, -40 + hash(i) * 20], null, [50, 13, 18]);
    }
    d.add(mesh(k.geo(), MATTE)); lampA.position.set(w === 2 ? 130 : 40, -(w === 2 ? H * 0.6 - 26 : F - 60), BACK + 60); lampB.position.set(W - (w === 2 ? 130 : 40), lampA.position.y, BACK + 60);
  }
  var flT = X.canvasTex(64, 128, function (x) { var g = x.createRadialGradient(32, 92, 2, 32, 80, 46); g.addColorStop(0, '#fffbe0'); g.addColorStop(0.3, '#ffc84a'); g.addColorStop(0.65, 'rgba(255,110,20,.75)'); g.addColorStop(1, 'rgba(255,60,0,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(32, 0); x.bezierCurveTo(44, 34, 64, 60, 60, 92); x.bezierCurveTo(56, 128, 8, 128, 4, 92); x.bezierCurveTo(0, 60, 24, 44, 32, 0); x.fill(); });
  var flS = []; for (var fi = 0; fi < 10; fi++) { var fm = new THREE.Sprite(new THREE.SpriteMaterial({ map: flT, transparent: true, depthWrite: false, toneMapped: false })); fm.visible = false; scene.add(fm); flS.push(fm); }

  /* ---------- 벽돌 ---------- */
  var MAXB = 100;
  function brickGeo(BW, BH, d) { // 앞면은 무늬 한 장이 꼭 맞고, 옆면은 무늬 가장자리를 씀
    var g = rbox(BW, BH, d || DEP, 4), P = g.attributes.position, N = g.attributes.normal, u = new Float32Array(P.count * 2), i; for (i = 0; i < P.count; i++) { var ny = Math.abs(N.getY(i)) > 0.7, nx = Math.abs(N.getX(i)) > 0.7; u[i * 2] = nx ? 0.1 + (P.getZ(i) / DEP + 0.5) * 0.3 : P.getX(i) / BW + 0.5; u[i * 2 + 1] = ny ? 0.06 + (P.getZ(i) / DEP + 0.5) * 0.2 : P.getY(i) / BH + 0.5; } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g;
  }
  function ctex(c) { var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = LITE ? 1 : 4; return t; }
  var FM = {}; function faceM(st, w, t) { var k = w + '-' + t; if (FM[k]) return FM[k]; var tx = ctex(st.face(w, t)); return (FM[k] = new THREE.MeshStandardMaterial({ map: tx, bumpMap: LITE ? null : tx, bumpScale: 1.6, roughness: w === 1 ? (t ? 0.4 : 0.16) : 0.8, metalness: 0, envMapIntensity: w === 1 ? 2.2 : 0.7, emissive: w === 1 ? 0x2a5a8a : 0x000000, emissiveIntensity: 0.35 })); }
  var one = new THREE.BoxGeometry(1, 1, 1), B = {};
  var strapM = new THREE.MeshStandardMaterial({ color: 0x55504f, roughness: 0.38, metalness: 0.85 }), goldM = new THREE.MeshStandardMaterial({ color: 0xffc23a, roughness: 0.22, metalness: 0.95, envMapIntensity: 1.8, emissive: 0x6a3c00, emissiveIntensity: 0.45 }), glassM = new THREE.MeshStandardMaterial({ map: X.canvasTex(256, 140, function (x, w, h) { x.fillStyle = 'rgba(150,226,214,.5)'; x.fillRect(0, 0, w, h); var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(240,255,252,.55)'); g.addColorStop(0.5, 'rgba(160,230,220,.1)'); g.addColorStop(1, 'rgba(60,150,150,.4)'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.75)'; [[40, 34], [92, 12]].forEach(function (q) { x.beginPath(); x.moveTo(q[0] + 50, 0); x.lineTo(q[0] + 50 + q[1], 0); x.lineTo(q[0] + q[1], h); x.lineTo(q[0], h); x.fill(); }); }), roughness: 0.06, metalness: 0, transparent: true, envMapIntensity: 1.6, depthWrite: false, emissive: 0x2c6a62, emissiveIntensity: 0.35 });
  B.n = inst(one, MATTE, MAXB); B.s = inst(one, MATTE, MAXB); B.strap = inst(one, strapM, MAXB); B.x = inst(one, METAL, 40); B.g = inst(one, glassM, MAXB, true); B.ge = inst(one, new THREE.MeshStandardMaterial({ color: 0xe4fff8, roughness: 0.2, transparent: true, opacity: 0.75 }), MAXB, true); B.t = inst(one, GLOSS, 40); B.c = inst(one, MATTE, 40); B.$ = inst(one, goldM, 40);
  B.g.renderOrder = 3; B.ge.renderOrder = 4; var crM = [], CR = [];
  function cracks(st) { if (CR.length) return; for (var i = 1; i <= 2; i++) { var m = new THREE.MeshBasicMaterial({ map: ctex(st.crackTex(i)), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); var o = inst(new THREE.PlaneGeometry(1, 1), m, MAXB, true); o.receiveShadow = false; o.renderOrder = 2; CR.push(o); } }
  function shapeStar(r, d) { var s = new THREE.Shape(), i; for (i = 0; i < 10; i++) { var a = Math.PI / 2 + i * TAU / 10, q = i % 2 ? r * 0.46 : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: 1, bevelSize: 0.8, bevelSegments: 1 }); }
  function brickSet(st) {
    var w = st.BW, h = st.BH, k, i, f = DEP / 2, old = B.n.geometry; ['n', 's'].forEach(function (q) { B[q].geometry = brickGeo(w, h); });
    k = new Kit(); [-0.3, 0.3].forEach(function (q) { k.add(rbox(7, h + 2, DEP + 2.4, 1.2), '#ffffff', [w * q, 0, 0]); }); B.strap.geometry = k.geo(); B.strap.geometry.deleteAttribute('color');
    k = new Kit().add(rbox(w, h, DEP, 3), ['#3b404a', '#7d8490']); k.add(rbox(w - 14, h - 12, 2, 1), ['#4b515c', '#8b93a0'], [0, 0, f]); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { k.add(sph(2.7, 10, 8), '#c0c7d2', [q[0] * (w / 2 - 5.5), q[1] * (h / 2 - 5.5), f]); }); B.x.geometry = k.geo();
    B.g.geometry = brickGeo(w - 3, h - 3, DEP - 6); k = new Kit(); [[0, h / 2 - 1, w, 2], [0, -h / 2 + 1, w, 2], [w / 2 - 1, 0, 2, h], [-w / 2 + 1, 0, 2, h]].forEach(function (q) { k.add(rbox(q[2], q[3], DEP - 4, 0.8), '#fff', [q[0], q[1], 0]); }); B.ge.geometry = k.geo(); B.ge.geometry.deleteAttribute('color');
    k = new Kit(); var R = h / 2; k.add(cylX(R * 0.86, R * 0.86, w, 22), ['#7d1c10', '#e0523a']).add(cylX(R, R, w * 0.5, 22), ['#8c2214', '#ea6248']); [-0.44, -0.2, 0.2, 0.44].forEach(function (q) { k.add(cylX(R * (Math.abs(q) > 0.3 ? 0.98 : 1.08), R * (Math.abs(q) > 0.3 ? 0.98 : 1.08), 4, 22), ['#2a2522', '#6a625e'], [w * q, 0, 0]); }); k.add(cylZ(8.5, 8.5, 2, 20), '#ffd98a', [0, 0, R + 0.4]).add(shapeFlame(6.4), '#c2321c', [0, -0.4, R + 1]); k.add(cylY(1.2, 1.2, 9, 6), '#e8d2a0', [w * 0.32, R + 2, 0], [0, 0, -0.5]); B.t.geometry = k.geo();
    k = new Kit(); for (i = 0; i < 3; i++) k.add(rbox(w - 5, h / 3 - 1, DEP - 5, 1.4), ['#96602c', i % 2 ? '#c99450' : '#bb8442'], [0, (i - 1) * h / 3, 0]); [-1, 1].forEach(function (q) { k.add(rbox(6.5, h, DEP - 1, 1.4), ['#6a401a', '#a06c34'], [q * (w / 2 - 3.2), 0, 0]); }); k.add(shapeStar(9, 2), '#ffd45a', [0, 0, f - 2]); B.c.geometry = k.geo();
    var g = new THREE.CylinderGeometry(1, 1.16, h, 4, 1); g.rotateY(Math.PI / 4); g.scale(w * 0.64, 1, DEP * 0.62); k = new Kit().add(g.toNonIndexed(), '#fff').add(rbox(w * 0.52, h * 0.42, 3, 1), '#fff', [0, 0, DEP * 0.47]); B.$.geometry = k.geo(); B.$.geometry.deleteAttribute('color'); B.$.geometry.computeVertexNormals();
  }
  function shapeFlame(r) { var s = new THREE.Shape(); s.moveTo(0, r * 1.2); s.bezierCurveTo(r * 0.3, r * 0.4, r, r * 0.2, r * 0.8, -r * 0.5); s.bezierCurveTo(r * 0.6, -r * 1.1, -r * 0.6, -r * 1.1, -r * 0.8, -r * 0.5); s.bezierCurveTo(-r, 0, -r * 0.4, 0, 0, r * 1.2); return new THREE.ExtrudeGeometry(s, { depth: 1.2, bevelEnabled: false }); }
  function put(o, x, y, z, rz, s, rx, ry) { M.compose(P3.set(x, -y, z), Q.setFromEuler(EU.set(rx || 0, ry || 0, rz || 0)), typeof s === 'number' ? S3.set(s, s, s) : s || S3.set(1, 1, 1)); o.setMatrixAt(o.count, M); return o.count++; }

  /* ---------- 공, 꼬리, 대포알, 돌 ---------- */
  var ballM = new THREE.MeshStandardMaterial({ color: 0xf6efdf, roughness: 0.16, metalness: 0.55, envMapIntensity: 2.2, emissive: 0xffe9c8, emissiveIntensity: 0.22 }), fireM = new THREE.MeshStandardMaterial({ color: 0xff9a3a, roughness: 0.4, emissive: 0xff5a10, emissiveIntensity: 1.5 }), ringM = new THREE.MeshStandardMaterial({ color: 0xb0721e, roughness: 0.3, metalness: 0.9 });
  var ballsM = []; for (var bi = 0; bi < 7; bi++) { var bg = new THREE.Group(), bs = mesh(sph(10, 26, 18), ballM), br = mesh(new THREE.TorusGeometry(9.6, 1.5, 8, 30), ringM, true); bg.add(bs, br); bg.visible = false; scene.add(bg); ballsM.push({ g: bg, s: bs, r: br }); }
  var TN = 7, TP = 13, tp = new Float32Array(TN * TP * 2 * 3), ta = new Float32Array(TN * TP * 2 * 4), tix = []; for (var t0 = 0; t0 < TN; t0++) for (var q0 = 0; q0 < TP - 1; q0++) { var a0 = (t0 * TP + q0) * 2; tix.push(a0, a0 + 1, a0 + 2, a0 + 1, a0 + 3, a0 + 2); }
  var tg = new THREE.BufferGeometry(), tPa = new THREE.BufferAttribute(tp, 3), tCa = new THREE.BufferAttribute(ta, 4); tPa.usage = tCa.usage = THREE.DynamicDrawUsage; tg.setAttribute('position', tPa); tg.setAttribute('color', tCa); tg.setIndex(tix); var trail = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); trail.frustumCulled = false; trail.renderOrder = 5; scene.add(trail);
  var cann = mesh(sph(27, 30, 22), new THREE.MeshStandardMaterial({ color: 0x4a4e57, roughness: 0.3, metalness: 0.92, envMapIntensity: 2 })); cann.visible = false; scene.add(cann);
  var stM = [], stoneG = rough(new THREE.IcosahedronGeometry(17, LITE ? 2 : 3), 3.4, 4, 0.13), stoneI = inst(stoneG, new THREE.MeshStandardMaterial({ roughness: 0.85 }), 8); stoneI.setColorAt(0, tc.set('#999'));

  /* ---------- 파편 ---------- */
  var chunkG = rough(new THREE.BoxGeometry(1.5, 1.05, 1.2, 1, 1, 1).toNonIndexed(), 0.22, 2, 3); var chunk = inst(chunkG, new THREE.MeshStandardMaterial({ roughness: 0.72, envMapIntensity: 0.8 }), 230), shard = inst(new THREE.TetrahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xd6fff6, roughness: 0.05, transparent: true, opacity: 0.7, envMapIntensity: 3 }), 120, true); chunk.setColorAt(0, tc.set('#fff'));

  /* ---------- 판(받침)과 대포 ---------- */
  var pad = new THREE.Group(), padC, padL, padR, gun = new THREE.Group(); scene.add(pad);
  (function () {
    var k = new Kit().add(rough(rbox(100, 20, 34, 5), 0.7, 3, 0.12), ['#6d3f1a', '#c58a4a']); [-34, -11, 11, 34].forEach(function (x) { k.add(rbox(1.4, 20.4, 35, 0.5), '#4e2a10', [x, 0, 0]); }); k.add(rbox(100, 5, 36.5, 1.5), ['#8a4a34', '#c4715a'], [0, 9, 0]); padC = mesh(k.geo(), MATTE); pad.add(padC);
    var cap = function (s) { var k = new Kit().add(rbox(20, 23, 38, 6), ['#8a5a14', '#ffd76a']).add(cylX(4.5, 4.5, 8, 14), ['#7a4c10', '#ffe08a'], [s * 11, 0, 4]); [-6, 6].forEach(function (y) { k.add(sph(2, 8, 6), '#fff0b8', [0, y, 19.4]); }); return mesh(k.geo(), METAL); }; padL = cap(-1); padR = cap(1); pad.add(padL, padR);
    k = new Kit(); var pts = [[0.1, 0], [15, 0], [16, 5], [13, 8], [12, 30], [14.5, 32], [15, 38], [10, 38], [9.4, 30]].map(function (p) { return new THREE.Vector2(p[0], p[1]); }); k.add(new THREE.LatheGeometry(pts, 28), ['#a06a18', '#ffd768']).add(cylY(9.4, 9.4, 1, 20), '#1c1206', [0, 31, 0]).add(new THREE.TorusGeometry(12.6, 1.6, 8, 26), '#ffe9a8', [0, 18, 0], [Math.PI / 2, 0, 0]); gun.add(mesh(k.geo(), METAL)); pad.add(gun);
  })();

  /* ---------- 그물, 아이템 ---------- */
  var netT = X.canvasTex(256, 64, function (x, w, h) { x.strokeStyle = '#e2bd80'; x.lineWidth = 5; for (var i = -2; i < 10; i++) { x.beginPath(); x.moveTo(i * 32, 6); x.lineTo(i * 32 + 58, h); x.moveTo(i * 32 + 58, 6); x.lineTo(i * 32, h); x.stroke(); } x.lineWidth = 10; x.beginPath(); x.moveTo(0, 7); x.lineTo(w, 7); x.stroke(); }); netT.wrapS = THREE.RepeatWrapping; netT.repeat.set(3, 1);
  var netM = mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: netT, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.9 })); scene.add(netM);
  var drops = [], chuteG = (function () { var g = new THREE.SphereGeometry(27, 24, 8, 0, TAU, 0, Math.PI / 2.1); g.scale(1, 0.85, 1); return g; })(), icoT = {};
  for (var di = 0; di < 8; di++) (function () { var g = new THREE.Group(), coin = mesh(cylZ(19, 19, 7, 30), new THREE.MeshStandardMaterial({ color: 0xc98a3a, roughness: 0.3, metalness: 0.7 })), f = mesh(new THREE.CircleGeometry(17.4, 30), new THREE.MeshStandardMaterial({ roughness: 0.6 }), true), ch = mesh(chuteG, new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide })), k = new Kit(), i; f.position.z = 3.8; ch.position.y = 34; for (i = 0; i < 4; i++) { var a = i * TAU / 4 + 0.6, x1 = Math.cos(a) * 25, z1 = Math.sin(a) * 25, L = Math.hypot(x1 - x1 * 0.4, 24, z1); var c = new THREE.CylinderGeometry(0.7, 0.7, L, 4); k.add(c, '#6a4a2a', [x1 * 0.7, 23, z1 * 0.5], [Math.atan2(z1, 24) * 1, 0, -Math.atan2(x1 * 0.6, 24)]); } g.add(coin, f, ch, mesh(k.geo(), MATTE, true)); g.visible = false; scene.add(g); drops.push({ g: g, f: f, c: ch }); })();

  /* ---------- 거인 ---------- */
  var bossG = new THREE.Group(), BO = []; scene.add(bossG);
  function makeBoss(w) {
    var P = [['#7c3f2a', '#c67a55', '#e6a87e'], ['#3f7db0', '#9fd4ee', '#eefaff'], ['#8a5630', '#cc975c', '#f0cf94']][w], g = new THREE.Group(), k = new Kit(), i, j, r, m = w === 1 ? VC(0.28, 0.02, 1.6) : MATTE;
    // 얼굴: 큼직한 돌덩이를 쌓은 모양
    for (j = 0; j < 5; j++) for (i = 0; i < 5; i++) { if (j === 2 && (i === 1 || i === 3)) continue; if (j === 4 && i > 0 && i < 4) continue; r = hash(i * 7 + j * 3 + w); k.add(rough(rbox(38, 30, 60 + r * 10, 5), 2.2, i + j * 5, 0.07), [P[0], r > 0.5 ? P[1] : P[2]], [(i - 2) * 38, (2 - j) * 30, -6 + r * 6]); }
    k.add(rough(rbox(176, 20, 34, 6), 2, 3, 0.05), [P[0], P[2]], [0, 34, 26], [0.12, 0, 0]); k.add(rough(rbox(30, 44, 34, 8), 2, 8, 0.08), [P[0], P[2]], [0, 0, 30]); // 눈썹, 코
    [-1, 1].forEach(function (s) { k.add(rough(rbox(22, 60, 44, 6), 2, s + 5, 0.07), [P[0], P[1]], [s * 100, 2, -8]); }); // 귀
    if (w === 0) { for (i = 0; i < 6; i++) k.add(rbox(30, 18, 40, 3), [P[0], i % 2 ? P[1] : P[2]], [-80 + i * 32, 82 + (i % 2) * 5, -6]); k.add(rbox(26, 36, 26, 3), ['#6a3524', '#b06a4a'], [58, 98, -8]).add(rbox(32, 8, 32, 2), '#d99a72', [58, 118, -8]); }
    if (w === 1) for (i = 0; i < 9; i++) { var h = 34 + (4 - Math.abs(i - 4)) * 11 + hash(i) * 14; k.add(new THREE.ConeGeometry(11, h, 6), ['#5fb0dc', '#ffffff'], [-84 + i * 21, 72 + h / 2, -6 + (i % 2) * 14], [0, i, (4 - i) * 0.06]); }
    if (w === 2) { k.add(rbox(204, 16, 66, 4), ['#a8700e', '#ffd768'], [0, 80, -4]); for (i = 0; i < 7; i++) k.add(rbox(18, 34 + (3 - Math.abs(i - 3)) * 10, 20, 4), i % 2 ? ['#2f7a70', '#6cc4b0'] : ['#a8700e', '#ffd768'], [-78 + i * 26, 100 + (3 - Math.abs(i - 3)) * 4, 0]); k.add(sph(11, 18, 14), ['#a01c1c', '#ff7a5a'], [0, 84, 32]); }
    g.add(mesh(k.geo(), m)); k = new Kit(); k.add(new THREE.BoxGeometry(150, 74, 30), '#1a0c08', [0, -20, -6]); g.add(mesh(k.geo(), MATTE, true));
    k = new Kit(); for (i = 0; i < 3; i++) k.add(rough(rbox(38, 28, 62, 5), 2, i + 9, 0.07), [P[0], i === 1 ? P[2] : P[1]], [(i - 1) * 38, 0, 0]); for (i = 0; i < 4; i++) k.add(rbox(13, 12, 8, 2), '#f3e6cc', [-33 + i * 22, 17, 24]); var jaw = mesh(k.geo(), m); jaw.position.set(0, -60, -2); g.add(jaw);
    var glowM = new THREE.MeshBasicMaterial({ color: 0xff8a30, transparent: true, opacity: 0, toneMapped: false }), mouth = new THREE.Mesh(new THREE.PlaneGeometry(100, 44), glowM); mouth.position.set(0, -40, 12); g.add(mouth);
    var eM = new THREE.MeshStandardMaterial({ color: 0xffd05a, emissive: 0xffa020, emissiveIntensity: 1.4, roughness: 0.3 }), eyes = []; [-1, 1].forEach(function (s) { var e = new THREE.Group(), b = mesh(sph(12.5, 20, 14), eM, true), pu = mesh(sph(5.4, 12, 10), new THREE.MeshStandardMaterial({ color: 0x1a0a04, roughness: 0.2 }), true); pu.position.z = 9.6; e.add(b, pu); e.position.set(s * 40, 6, 18); g.add(e); eyes.push(e); });
    g.visible = false; bossG.add(g); return { g: g, jaw: jaw, mouth: mouth, eyes: eyes, eM: eM, m: m };
  }

  /* ---------- 장면 바꾸기 ---------- */
  var cur = '', shapeKey = '', wTex = null;
  function setScene(st) {
    var key = st.wallKey; if (key === cur || !st.wall) return; cur = key; var w = st.world, W = st.W, H = st.H, T = st.TOP, L = LIGHT[w], D = -BACK + 60, midY = -(T + H) / 2;
    if (wTex) wTex.dispose(); wTex = ctex(st.wall); wallM.map = wTex; if (!LITE) { wallM.bumpMap = wTex; wallM.bumpScale = 2.2; } wallM.roughness = w === 1 ? 0.35 : 0.92; wallM.envMapIntensity = w === 1 ? 1.2 : 0.5; wallM.needsUpdate = true;
    wall.scale.set(W * 1.18, H * 1.18, 1); wall.position.set(W / 2, -H / 2, BACK); sideM.map = sideOf(w); sideM.roughness = w === 1 ? 0.3 : 0.85; sideM.needsUpdate = true;
    side[0].scale.set(D, H * 1.2, 1); side[0].rotation.y = Math.PI / 2; side[0].position.set(0, -H / 2, BACK + D / 2); side[1].scale.set(D, H * 1.2, 1); side[1].rotation.y = -Math.PI / 2; side[1].position.set(W, -H / 2, BACK + D / 2);
    ceil.scale.set(W, D, 1); ceil.rotation.x = Math.PI / 2; ceil.position.set(W / 2, -T, BACK + D / 2); floor.scale.set(W, D + 30, 1); floor.rotation.x = -Math.PI / 2; floor.position.set(W / 2, -st.FLOOR - 6, BACK + D / 2);
    if (shapeKey !== String(st.land)) { shapeKey = String(st.land); brickSet(st); } cracks(st); B.n.material = faceM(st, w, 0); B.s.material = faceM(st, w, 1);
    buildDecor(st); if (!BO[w]) BO[w] = makeBoss(w);
    sun.color.set(L.s[0]); sun.intensity = L.s[1]; sun.position.set(W / 2 + L.s[2], midY + L.s[3], L.s[4]); sun.target.position.set(W / 2, midY, BACK); hemi.color.set(L.h[0]); hemi.groundColor.set(L.h[1]); hemi.intensity = L.h[2]; lampA.color.set(L.a[0]); lampB.color.set(L.a[0]);
    if (SOFT) { var s = sun.shadow.camera, r = Math.hypot(W, H - T) / 2 + 60; s.left = s.bottom = -r; s.right = s.top = r; s.updateProjectionMatrix(); }
  }

  var ex = 300, up = [];
  function done(o) { if (o.count) { o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; } o.visible = o.count > 0; }
  function update(st, dt, shake, time) {
    setScene(st); var i, j, b, o, k, z, W = st.W, w = st.world; blobN = 0;
    ex += (W / 2 + (st.paddle.x - W / 2) * 0.3 - ex) * Math.min(1, dt * 3); cam.setEye(ex, st.H * (st.land ? 0.62 : 0.56), st.land ? 820 : 900); cam.fitPlane(W, st.H, shake ? shake[0] : 0, shake ? shake[1] : 0);
    for (i in B) B[i].count = 0; CR[0].count = CR[1].count = 0;
    for (i = 0; i < st.bricks.length; i++) {
      b = st.bricks[i]; k = st.popIn(b); if (!k) continue; z = b.hit > 0 ? -b.hit * 60 : 0; var y = b.y - (1 - k) * 90, rz = (1 - k) * (b.seed % 2 ? 0.5 : -0.5) + (b.hit > 0 ? Math.sin(time * 70) * 0.03 : 0), s = 0.4 + 0.6 * k; z += (1 - k) * 60; blob(b.x, b.y, st.BW * 1.25, st.BH * 1.7);
      if (b.k === 'b') { o = b.max > 1 ? B.s : B.n; j = put(o, b.x, y, z, rz, s); tc.set(b.max > 1 ? st.stoneCol(b) : b.col); if (b.max < 2) tc.offsetHSL((hash(b.seed) - 0.5) * 0.02, 0, (hash(b.seed + 3) - 0.5) * 0.07); if (b.hit > 0) tc.lerp(tc2.set('#fff'), b.hit * 3); o.setColorAt(j, tc); if (b.max > 2) put(B.strap, b.x, y, z, rz, s); if (b.hp < b.max) { o = CR[b.max - b.hp > 1 || b.max === 2 ? 1 : 0]; put(o, b.x, y, z + DEP / 2 + 0.9, rz, S3.set(st.BW * 0.96, st.BH * 0.96, 1)); } }
      else { put(B[b.k], b.x, y, z, rz, s); if (b.k === 'g') put(B.ge, b.x, y, z, rz, s); }
    }
    for (i in B) done(B[i]); done(CR[0]); done(CR[1]);
    // 거인
    for (i = 0; i < 3; i++) if (BO[i]) BO[i].g.visible = !!st.boss && i === w;
    if (st.boss && BO[w]) { b = st.boss; o = BO[w]; var sh = b.dead ? 6 : b.hit > 0 ? 4 : 0; o.g.position.set(b.x + (Math.random() - 0.5) * sh * 2, -(b.y - (1 - st.easeB(b.in)) * 330) + (Math.random() - 0.5) * sh, -6 - (b.hit > 0 ? b.hit * 50 : 0)); o.g.rotation.set((b.dead ? b.dead * 0.5 : 0) + b.open * -0.1, b.lx * 0.16, b.dead ? Math.sin(time * 40) * 0.05 : Math.sin(b.t * 1.4) * 0.035); o.jaw.position.y = -60 - b.open * 22; o.jaw.rotation.x = b.open * 0.25; o.mouth.material.opacity = b.open * 0.85; o.mouth.position.y = -42 - b.open * 6; o.mouth.scale.y = 0.3 + b.open * 0.7; var rage = b.hp / b.max < 0.4; o.eM.emissive.set(rage ? 0xff3010 : 0xffa020); o.eM.color.set(rage ? 0xff6a3a : 0xffd05a); o.eyes.forEach(function (e) { e.rotation.set(b.ly * 0.55, b.lx * 0.6, 0); e.scale.y = Math.sin(b.t * 0.9) > 0.985 ? 0.15 : 1; }); blob(b.x, b.y, b.w * 1.5, b.h * 1.6); }
    // 공과 꼬리
    var nt = 0, any = false; for (i = 0; i < 7; i++) {
      o = ballsM[i]; b = st.balls[i]; o.g.visible = !!b; for (j = 0; j < TP; j++) { var n = b ? b.tr.length / 2 : 0, q = Math.min(n - 1, j), id = (i * TP + j) * 6, ic = (i * TP + j) * 8; if (n < 2) { tp[id] = tp[id + 1] = tp[id + 2] = tp[id + 3] = tp[id + 4] = tp[id + 5] = 0; ta[ic + 3] = ta[ic + 7] = 0; continue; } any = true; var qa = Math.max(0, q - 1), qb = Math.min(n - 1, q + 1), dx = b.tr[qb * 2] - b.tr[qa * 2], dy = b.tr[qb * 2 + 1] - b.tr[qa * 2 + 1], L = Math.hypot(dx, dy) || 1, f = q / (n - 1), wd = 8.4 * f; dx /= L; dy /= L; tp[id] = b.tr[q * 2] - dy * wd; tp[id + 1] = -(b.tr[q * 2 + 1] + dx * wd); tp[id + 3] = b.tr[q * 2] + dy * wd; tp[id + 4] = -(b.tr[q * 2 + 1] - dx * wd); tp[id + 2] = tp[id + 5] = -2; var cr = st.fire ? 1 : 1, cg = st.fire ? 0.36 + f * 0.4 : 0.95, cb = st.fire ? 0.08 : 0.82; ta[ic] = ta[ic + 4] = cr; ta[ic + 1] = ta[ic + 5] = cg; ta[ic + 2] = ta[ic + 6] = cb; ta[ic + 3] = ta[ic + 7] = f * (st.fire ? 0.8 : 0.42); }
      if (b) { o.g.position.set(b.x, -b.y, 0); o.s.material = st.fire ? fireM : ballM; o.r.rotation.set(time * 3 + i, time * 4.4, 0); blob(b.x, b.y, 34, 34); }
    }
    tPa.needsUpdate = tCa.needsUpdate = true; trail.visible = any;
    cann.visible = !!st.shell; if (st.shell) { cann.position.set(st.shell.x, -st.shell.y, 4); blob(st.shell.x, st.shell.y, 80, 80); }
    stoneI.count = 0; for (i = 0; i < st.stones.length && i < 8; i++) { b = st.stones[i]; j = put(stoneI, b.x, b.y, 4, b.a, 1, b.a * 1.4, b.s); stoneI.setColorAt(j, tc.set(st.stoneCol({ max: 2 }))); blob(b.x, b.y, 50, 50); } done(stoneI);
    // 파편
    chunk.count = shard.count = 0; for (i = 0; i < st.parts.length; i++) { b = st.parts[i]; o = b.k === 1 ? shard : chunk; if (o.count >= (b.k === 1 ? 119 : 229)) continue; S3.set(b.s * 0.72, b.s * 0.72, b.s * 0.72); if (b.k === 1) S3.set(b.s, b.s, b.s * 0.3); j = put(o, b.x, b.y - (b.rest ? b.s * 0.35 : 0), Math.max(-54, b.z - 20), b.a, S3, b.b); if (o === chunk) o.setColorAt(j, tc.set(b.c)); } done(chunk); done(shard);
    // 판
    var p = st.paddle, sq = p.sq > 0 ? p.sq / 0.15 : 0; pad.visible = !st.gone; pad.position.set(p.x, -(st.PY + sq * 4 + p.rec * 9), 0); pad.rotation.set(0, p.tilt * -1.1, -p.tilt * 0.3 - (sq ? (p.hx || 0) * sq * 0.07 : 0)); var cw = Math.max(20, p.w - 28); padC.scale.set(cw / 100, 1 - sq * 0.12, 1); padL.position.x = -p.w / 2 + 9; padR.position.x = p.w / 2 - 9; up.g = (up.g || 0) + ((st.ready || p.rec > 0 ? 1 : 0) - (up.g || 0)) * Math.min(1, dt * 12); gun.visible = up.g > 0.03; gun.position.y = -28 + up.g * 32 - p.rec * 16; gun.scale.setScalar(0.9 + (st.ready ? Math.sin(time * 9) * 0.03 : 0)); if (!st.gone) blob(p.x, st.PY, p.w * 1.3, 40);
    netM.visible = !!st.net; if (st.net) { netM.scale.set(W, 40, 1); netM.position.set(W / 2, -(st.PY + 52), 2); }
    for (i = 0; i < 8; i++) { o = drops[i]; b = st.drops[i]; o.g.visible = !!b; if (!b) continue; if (!icoT[b.k]) icoT[b.k] = ctex(st.icon(b.k)); if (o.k !== b.k) { o.k = b.k; o.f.material.map = icoT[b.k]; o.f.material.needsUpdate = true; o.c.material.color.set({ W: 0x3f8f5a, M: 0xd9672f, F: 0xd8452a, S: 0x4a78b8, N: 0xb08a4a, L: 0xd23a56 }[b.k]); } o.g.position.set(b.x + (b.dx || 0), -b.y, 14); o.g.rotation.set(0, Math.sin(b.t * 1.8) * 0.4, -Math.cos(b.t * 2.4) * 0.16); blob(b.x, b.y, 60, 60); }
    // 불꽃: 횃불, 불꽃공
    k = 0; for (i = 0; i < flames.length && w === 2; i++) { o = flS[k++]; o.visible = true; o.position.set(flames[i][0], -flames[i][1] + 4, BACK + 26); o.scale.set(24 + Math.sin(time * 17 + i) * 3, 50 + Math.sin(time * 13 + i * 2) * 8, 1); } if (st.fire) for (i = 0; i < st.balls.length && k < 10; i++) { b = st.balls[i]; o = flS[k++]; o.visible = true; o.position.set(b.x, -b.y + 10, 8); o.scale.set(30, 52 + Math.sin(time * 25 + i) * 8, 1); } for (; k < 10; k++) flS[k].visible = false;
    var fl = LIGHT[w].a[1] * 60 * (w === 2 ? 0.85 + 0.15 * Math.sin(time * 11) * Math.sin(time * 7.3) : 1); lampA.intensity = fl; lampB.intensity = fl * (w === 2 ? 0.9 + 0.1 * Math.sin(time * 9.1) : 1); boomL.intensity = st.boom * 900; boomL.position.set(st.boomX, -st.boomY, 70);
    if (blobs) { blobs.count = blobN; blobs.instanceMatrix.needsUpdate = true; }
  }
  /* 시작 전에 모든 재질을 한 번 그려 두어 플레이 중 멈추지 않게 함 */
  function warm(r, done0) {
    var st = Arcade.G3D.state(), i, hid = []; update(st, 0.016, [0, 0], 0); for (i = 0; i < 3; i++) if (!BO[i]) BO[i] = makeBoss(i); for (i = 0; i < 3; i++) { sideOf(i); faceM(st, i, 0); faceM(st, i, 1); }
    var tmp = new THREE.Group(), g = new THREE.PlaneGeometry(1, 1); for (i in FM) { var im = new THREE.InstancedMesh(g, FM[i], 1); im.setMatrixAt(0, M.makeTranslation(-900, 0, 0)); im.setColorAt(0, tc.set('#fff')); im.frustumCulled = false; im.receiveShadow = SOFT; tmp.add(im); } ['W', 'M', 'F', 'S', 'N', 'L'].forEach(function (k) { if (!icoT[k]) icoT[k] = ctex(st.icon(k)); r.initTexture && r.initTexture(icoT[k]); }); scene.add(tmp);
    scene.traverse(function (o) { if (!o.visible) { hid.push(o); o.visible = true; } if (o.isInstancedMesh && !o.count) { o.count = 1; o.setMatrixAt(0, M.makeTranslation(-900, 0, 0)); } }); r.render(scene, cam); hid.forEach(function (o) { o.visible = false; }); scene.remove(tmp); done0();
  }
  return { camera: cam, update: update, warm: warm };
});
