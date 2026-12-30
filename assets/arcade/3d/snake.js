/* 스네이크 3D 장면 (게임 규칙은 snake/index.html, 그림은 여기)
   - 게임 평면(z=0)이 화면과 정확히 맞아서(planeCam) 터치·점수 글자·입자 위치가 2D와 같습니다. 월드: x, -y, z(위로).
   - 땅: 게임이 캔버스에 그린 땅 그림을 그대로 깔고 빛을 비춥니다. 뱀이 지나간 자국은 얇은 판 한 장입니다.
   - 뱀: 게임이 준 길(state.path)을 따라 관을 매 프레임 다시 만듭니다. 나무 장난감 방에서는 구슬(InstancedMesh)입니다.
   - 물건: Kit으로 도형을 합쳐 색을 입힌 한 덩어리로 만들고, 바위와 파편은 InstancedMesh로 묶어 그립니다.
   - 세계(world 0 사막, 1 숲, 2 장난감 방)와 시간(tod 0 아침, 1 해 질 녘, 2 밤)은 setScene이 바꿉니다. 조명 수는 바꾸지 않습니다. */
Arcade.G3D.define('snake', function (X) {
  'use strict';
  var THREE = X.THREE, A = Arcade, scene = X.scene, TAU = Math.PI * 2, C = 40, SOFT = !!X.soft, LITE = X.lite && !SOFT;
  if (THREE.NeutralToneMapping) X.renderer.toneMapping = THREE.NeutralToneMapping;
  X.renderer.localClippingEnabled = true;
  var clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0), CLIPS = [clip];
  var cam = X.planeCam(300, 860, 1050);

  /* ---------- 빛 ---------- */
  var hemi = new THREE.HemisphereLight(0xffffff, 0xc08850, 1); scene.add(hemi);
  var sun = new THREE.DirectionalLight(0xffffff, 2.4); scene.add(sun); scene.add(sun.target);
  var lamp = new THREE.PointLight(0xffb060, 0, 420, 1.2); scene.add(lamp);
  if (SOFT) {
    sun.castShadow = true; var ms = X.mobile ? 1024 : 2048; sun.shadow.mapSize.set(ms, ms); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 1.2; sun.shadow.radius = 3;
    var sc = sun.shadow.camera; sc.near = 50; sc.far = 2600;
  }
  var LIGHT = [ // [해 색, 세기, 방향 x, y, z], [하늘 색, 땅 색, 세기], 등불
    { s: [0xfff8ea, 3.0, -420, 380, 700], h: [0xf4f7ff, 0xe6cdaa, 2.0], l: 0 },
    { s: [0xffbd8c, 2.9, 640, 240, 460], h: [0xe6cdf0, 0xb88ca8, 1.9], l: 0 },
    { s: [0x8fb0ff, 1.8, -380, 420, 660], h: [0x6f8cf6, 0x3a4488, 1.5], l: 1 }
  ];

  /* ---------- 도형을 합치는 도구 ---------- */
  var tc = new THREE.Color(), tc2 = new THREE.Color(), v3 = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3();
  function mat4(p, r, s) { return new THREE.Matrix4().compose(new THREE.Vector3(p[0], p[1], p[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler(r ? r[0] : 0, r ? r[1] : 0, r ? r[2] : 0)), s == null ? new THREE.Vector3(1, 1, 1) : typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(s[0], s[1], s[2])); }
  function Kit() { this.p = []; this.n = []; this.c = []; }
  // col: 색 하나 또는 [아래 색, 위 색] (높이에 따라 섞음)
  Kit.prototype.add = function (g, col, p, r, s) {
    g = g.index ? g.toNonIndexed() : g.clone(); g.applyMatrix4(mat4(p || [0, 0, 0], r, s)); g.computeVertexNormals && !g.attributes.normal && g.computeVertexNormals();
    var P = g.attributes.position, N = g.attributes.normal, i, two = Array.isArray(col), z0 = 1e9, z1 = -1e9; tc.set(two ? col[0] : col); if (two) { tc2.set(col[1]); for (i = 0; i < P.count; i++) { z0 = Math.min(z0, P.getZ(i)); z1 = Math.max(z1, P.getZ(i)); } }
    for (i = 0; i < P.count; i++) { this.p.push(P.getX(i), P.getY(i), P.getZ(i)); this.n.push(N.getX(i), N.getY(i), N.getZ(i)); var k = two ? (P.getZ(i) - z0) / (z1 - z0 || 1) : 0; this.c.push(two ? tc.r + (tc2.r - tc.r) * k : tc.r, two ? tc.g + (tc2.g - tc.g) * k : tc.g, two ? tc.b + (tc2.b - tc.b) * k : tc.b); }
    return this;
  };
  Kit.prototype.geo = function () { var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.computeBoundingSphere(); return g; };
  function sph(r, a, b) { return new THREE.SphereGeometry(r, a || 18, b || 12); }
  function cyl(a, b, h, n) { var g = new THREE.CylinderGeometry(a, b, h, n || 8); g.rotateX(Math.PI / 2); return g; } // z 방향으로 세움
  function cone(r, h, n) { return cyl(0.01, r, h, n || 7); }
  function hash(n) { var s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }
  function noise3(x, y, z) { return Math.sin(x * 1.7 + y * 2.3 + 1.1) * 0.5 + Math.sin(y * 3.1 - z * 2.7 + 4.2) * 0.3 + Math.sin(z * 4.3 + x * 3.7) * 0.2; }
  function rockGeo(r, seed, layers) { // 울퉁불퉁한 돌: 아래는 납작, 층무늬 색
    var g = new THREE.IcosahedronGeometry(1, LITE ? 2 : 3), P = g.attributes.position, col = [], i, k; g = g.index ? g.toNonIndexed() : g; P = g.attributes.position;
    for (i = 0; i < P.count; i++) { v3.fromBufferAttribute(P, i); var m = 1 + 0.17 * noise3(v3.x * 1.6 + seed, v3.y * 1.6, v3.z * 1.6 + seed) + 0.06 * noise3(v3.x * 4 + seed, v3.y * 4, v3.z * 4), z = v3.z; if (layers) m += 0.035 * Math.sin(z * 15 + v3.x * 2 + seed); P.setXYZ(i, v3.x * m * r, v3.y * m * r * 0.94, Math.max(-0.1, z * m * 0.82 + 0.52) * r); }
    g.computeVertexNormals(); smooth(g);
    for (i = 0; i < P.count; i++) { z = P.getZ(i) / r; k = layers[0]; tc.set(k); tc2.set(layers[1]); var t = Math.max(0, Math.min(1, z * 0.75 + 0.12 * Math.sin(z * 17 + P.getX(i) * 0.16 + seed) + 0.1 * noise3(P.getX(i) * 0.2, P.getY(i) * 0.2, seed))); tc.lerp(tc2, t); if (layers[2]) { var mo = noise3(P.getX(i) * 0.12 + seed, P.getY(i) * 0.12, 3) + z * 0.9 - 0.75; if (mo > 0) tc.lerp(tc2.set(layers[2]), Math.min(1, mo * 4)); } col.push(tc.r, tc.g, tc.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.deleteAttribute('uv'); return g;
  }
  function smooth(g) { // 같은 자리 꼭짓점의 법선을 합쳐 매끈하게
    var P = g.attributes.position, N = g.attributes.normal, m = {}, i, k, q; for (i = 0; i < P.count; i++) { k = Math.round(P.getX(i) * 20) + ',' + Math.round(P.getY(i) * 20) + ',' + Math.round(P.getZ(i) * 20); q = m[k] || (m[k] = [0, 0, 0]); q[0] += N.getX(i); q[1] += N.getY(i); q[2] += N.getZ(i); }
    for (i = 0; i < P.count; i++) { q = m[Math.round(P.getX(i) * 20) + ',' + Math.round(P.getY(i) * 20) + ',' + Math.round(P.getZ(i) * 20)]; v3.set(q[0], q[1], q[2]).normalize(); N.setXYZ(i, v3.x, v3.y, v3.z); }
  }
  var MATTE = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 }), GLOSS = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.02 });
  var MATTE_I = MATTE.clone(), GLOSS_C = GLOSS.clone(); GLOSS_C.clippingPlanes = CLIPS;
  function mesh(g, m, noCast) { var o = new THREE.Mesh(g, m); o.castShadow = SOFT && !noCast; o.receiveShadow = SOFT; return o; }
  function inst(g, m, n) { var o = new THREE.InstancedMesh(g, m, n); o.castShadow = o.receiveShadow = SOFT; o.frustumCulled = false; o.count = 0; scene.add(o); return o; }

  /* 그림자를 못 켜는 기기: 물건 밑에 부드러운 얼룩 */
  var blobT = X.canvasTex(64, 64, function (x) { var g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(30,12,0,.55)'); g.addColorStop(0.5, 'rgba(30,12,0,.3)'); g.addColorStop(1, 'rgba(30,12,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
  var blobs = null, blobN = 0;
  if (!SOFT) { blobs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false }), 60); blobs.frustumCulled = false; blobs.renderOrder = 2; scene.add(blobs); }
  function blob(x, y, r) { if (!blobs || blobN >= 60) return; M.compose(P3.set(x + r * 0.22, -y - r * 0.3, 0.8), Q.identity(), S3.set(r * 2.5, r * 2.1, 1)); blobs.setMatrixAt(blobN++, M); }

  /* ---------- 땅, 자국, 하늘 띠 ---------- */
  var groundM = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 }), groundG = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), groundM); groundG.receiveShadow = SOFT; scene.add(groundG);
  var trailM = new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: 1 }), trailG = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), trailM); trailG.receiveShadow = SOFT; trailG.renderOrder = 1; scene.add(trailG);
  var gTex = null, tTex = null, skyM = new THREE.MeshBasicMaterial({ toneMapped: false }), sky = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), skyM); scene.add(sky);
  var skyT = {};
  function skyFor(w, t) {
    var k = w + '-' + t; if (skyT[k]) return skyT[k];
    return (skyT[k] = X.canvasTex(1024, 192, function (x, W, H) {
      var C0 = [[['#7cc4e8', '#ffe9c0'], ['#5a3a78', '#ff9a5c'], ['#0d1438', '#33457f']], [['#9fc7c4', '#e8efcf'], ['#5a3f5e', '#f0a968'], ['#0c1c2c', '#2c5260']], [['#cfe3ea', '#f4e6cc'], ['#d9a078', '#f0c79a'], ['#1c2746', '#3b4a72']]][w][t];
      var g = x.createLinearGradient(0, 0, 0, H), i, j, y; g.addColorStop(0, C0[0]); g.addColorStop(1, C0[1]); x.fillStyle = g; x.fillRect(0, 0, W, H);
      if (t === 2 && w < 2) for (i = 0; i < 90; i++) { x.fillStyle = 'rgba(255,255,255,' + (0.2 + hash(i) * 0.7) + ')'; x.fillRect(hash(i + 7) * W, hash(i + 31) * H * 0.7, 2, 2); }
      var sx = [640, 380, 660][t], sy = [70, 128, 62][t]; if (w < 2) { g = x.createRadialGradient(sx, sy, 0, sx, sy, 150); g.addColorStop(0, t === 2 ? 'rgba(220,232,255,.8)' : 'rgba(255,240,190,.95)'); g.addColorStop(0.12, t === 2 ? 'rgba(200,215,255,.3)' : 'rgba(255,220,150,.55)'); g.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.fillStyle = t === 2 ? '#eef3ff' : '#fff6d8'; x.beginPath(); x.arc(sx, sy, 17, 0, TAU); x.fill(); }
      if (w === 0) [['#c98a5c', '#8a4a52', '#26335f', 96, 0.9], ['#a8643c', '#6e3440', '#1a244a', 128, 1.7]].forEach(function (L, n) { // 겹겹의 바위산
        x.fillStyle = L[t]; x.beginPath(); x.moveTo(0, H); var px = 0, up = false, base = L[3]; while (px < W) { var ww = 50 + hash(px + n * 9) * 90; y = up ? base - 26 - hash(px * 3 + n) * 34 : base + 18 + hash(px) * 10; x.lineTo(px + 10, y); x.lineTo(px + ww - 10, y + 2); px += ww; up = !up; } x.lineTo(W, H); x.closePath(); x.fill(); x.fillStyle = 'rgba(255,255,255,.07)'; for (j = 0; j < 5; j++) x.fillRect(0, base + j * 12, W, 3); });
      else if (w === 1) for (j = 0; j < 3; j++) { x.fillStyle = [['#8fb09a', '#8d6d62', '#25434c'], ['#5d8560', '#5e4a40', '#183138'], ['#36583a', '#3a2f28', '#0e2026']][j][t]; for (i = 0; i < 46; i++) { var tx = i * 24 + hash(i + j * 50) * 16 - 20, th = 60 + hash(i * 3 + j) * 50 - j * 4, by = H + 4, tw = 15 + hash(i + 9) * 9; x.beginPath(); x.moveTo(tx - tw, by); for (var q = 0; q < 4; q++) { x.lineTo(tx - tw * (1 - q * 0.23) * 0.55, by - th * (q + 1) / 4.4); x.lineTo(tx - tw * (1 - (q + 1) * 0.2), by - th * (q + 1) / 4.6); } x.lineTo(tx, by - th - 10); for (q = 3; q >= 0; q--) { x.lineTo(tx + tw * (1 - (q + 1) * 0.2), by - th * (q + 1) / 4.6); x.lineTo(tx + tw * (1 - q * 0.23) * 0.55, by - th * (q + 1) / 4.4); } x.lineTo(tx + tw, by); x.fill(); } }
      else { // 아이 방: 벽지 줄무늬, 창, 책과 블록이 놓인 선반
        x.fillStyle = 'rgba(255,255,255,.12)'; for (i = 0; i < W; i += 44) x.fillRect(i, 0, 20, H); g = x.createLinearGradient(0, 20, 0, 140); g.addColorStop(0, ['#a8dcf5', '#ff9d66', '#182658'][t]); g.addColorStop(1, ['#e9f8ff', '#ffd9a0', '#46588f'][t]); x.fillStyle = '#fff7e8'; x.fillRect(430, 6, 190, 138); x.fillStyle = g; x.fillRect(440, 16, 80, 118); x.fillRect(530, 16, 80, 118);
        var bc = ['#d95b4e', '#e8b43a', '#4a86c8', '#57a466', '#a86cb0', '#e58a4a']; for (i = 0; i < 26; i++) { var bx = i < 13 ? 30 + i * 28 : 660 + (i - 13) * 27, bh = 46 + hash(i) * 34; x.fillStyle = bc[i % 6]; x.fillRect(bx, 160 - bh, 20 + hash(i + 4) * 5, bh); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(bx + 3, 160 - bh + 8, 14, 4); } x.fillStyle = '#8a5a30'; x.fillRect(0, 158, W, 34); x.fillStyle = '#b57c48'; x.fillRect(0, 158, W, 9); }
      x.fillStyle = w === 2 ? 'rgba(60,28,6,.42)' : w === 1 ? 'rgba(16,34,20,.5)' : 'rgba(30,14,4,.18)'; x.fillRect(0, 0, W, H); // 점수판 글자가 읽히게
      g = x.createLinearGradient(0, H * 0.72, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(40,16,0,.45)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    }));
  }

  /* ---------- 뱀 몸: 길을 따라 만드는 관 ---------- */
  var RS = LITE ? 9 : 13, MAXR = 520, SN = RS + 1, bodyG = new THREE.BufferGeometry();
  var bp = new Float32Array(MAXR * SN * 3), bn = new Float32Array(MAXR * SN * 3), bu = new Float32Array(MAXR * SN * 2), bi = [], ci = [], si = [];
  (function () { for (var j = 0; j <= RS; j++) { var a = j / RS * TAU; ci.push(Math.cos(a)); si.push(Math.sin(a)); } for (var i = 0; i < MAXR - 1; i++) for (j = 0; j < RS; j++) { var a0 = i * SN + j, b0 = a0 + SN; bi.push(a0, b0, a0 + 1, b0, b0 + 1, a0 + 1); } })();
  var aP = new THREE.BufferAttribute(bp, 3), aN = new THREE.BufferAttribute(bn, 3), aU = new THREE.BufferAttribute(bu, 2); aP.usage = aN.usage = aU.usage = THREE.DynamicDrawUsage;
  bodyG.setAttribute('position', aP); bodyG.setAttribute('normal', aN); bodyG.setAttribute('uv', aU); bodyG.setIndex(bi); bodyG.setDrawRange(0, 0);
  // 비늘 무늬: u는 몸 둘레(0.25가 등), v는 길이(1 = 100px)
  function skin(w, hot) {
    return X.canvasTex(256, 512, function (x, W, H) {
      var base = hot ? '#e8501c' : ['#1c9486', '#ee8c26', '#d9534a'][w], dark = hot ? '#9c2408' : ['#0f655d', '#b85a10', '#8a2a24'][w], lite = hot ? '#ffb347' : ['#46c4b0', '#ffc168', '#ff9a88'][w], bel = hot ? '#ffd08a' : ['#f3e3bd', '#ffe6b8', '#fff0e0'][w], g = x.createLinearGradient(0, 0, W, 0);
      g.addColorStop(0, dark); g.addColorStop(0.12, base); g.addColorStop(0.25, lite); g.addColorStop(0.38, base); g.addColorStop(0.5, dark); g.addColorStop(0.62, bel); g.addColorStop(0.88, bel); g.addColorStop(1, dark); x.fillStyle = g; x.fillRect(0, 0, W, H);
      var i, j, sw = 256 / 20, sh = 512 / 40, dia = function (cy, s, c) { x.fillStyle = c; x.beginPath(); x.moveTo(64, cy - 58 * s); x.lineTo(64 + 50 * s, cy); x.lineTo(64, cy + 58 * s); x.lineTo(64 - 50 * s, cy); x.closePath(); x.fill(); };
      if (w === 0) for (i = -1; i < 5; i++) { dia(i * 128 + 64, 1.06, dark); dia(i * 128 + 64, 0.96, hot ? '#ffd75e' : '#f6e8c4'); dia(i * 128 + 64, 0.62, hot ? '#7d1606' : '#e2602f'); dia(i * 128 + 64, 0.24, hot ? '#ffd75e' : '#f6e8c4'); }
      else for (i = 0; i < 4; i++) { x.fillStyle = hot ? '#ffd75e' : '#2f1c10'; x.beginPath(); x.moveTo(-6, i * 128 + 22); x.quadraticCurveTo(64, i * 128 + 54, 134, i * 128 + 22); x.lineTo(134, i * 128 + 66); x.quadraticCurveTo(64, i * 128 + 104, -6, i * 128 + 66); x.closePath(); x.fill(); x.fillStyle = hot ? '#7d1606' : '#ffe3b0'; x.fillRect(-6, i * 128 + 20, 140, 5); }
      // 비늘 한 장씩: 위는 밝고 아래는 어두운 겹침
      for (j = 0; j <= 40; j++) for (i = 0; i < 21; i++) { var px = (i + (j % 2) * 0.5) * sw, py = j * sh; if (px > 150) continue; x.strokeStyle = 'rgba(0,0,0,.26)'; x.lineWidth = 1.6; x.beginPath(); x.ellipse(px, py, sw * 0.52, sh * 0.72, 0, 0.1, Math.PI - 0.1); x.stroke(); x.strokeStyle = 'rgba(255,255,255,.20)'; x.lineWidth = 1.2; x.beginPath(); x.ellipse(px, py - 1.5, sw * 0.4, sh * 0.5, 0, 0.5, Math.PI - 0.5); x.stroke(); }
      for (j = 0; j < 20; j++) { x.fillStyle = 'rgba(120,70,30,.20)'; x.fillRect(148, j * 25.6, 88, 2.5); }
    });
  }
  function rep(t) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = LITE ? 1 : 4; return t; }
  var SK = [0, 1, 2].map(function (w) { return [rep(skin(w, 0)), rep(skin(w, 1))]; });
  var bodyM = new THREE.MeshStandardMaterial({ map: SK[0][0], roughness: 0.36, metalness: 0.02, clippingPlanes: CLIPS, clipShadows: true, emissive: 0xff5a10, emissiveIntensity: 0 }), body = [], TILES = 4, i;
  var flatM = new THREE.MeshBasicMaterial({ color: 0x2a0e00, transparent: true, opacity: 0.26, depthWrite: true, clippingPlanes: CLIPS });
  for (i = 0; i < TILES; i++) { var bm = new THREE.Mesh(bodyG, bodyM); bm.frustumCulled = false; bm.castShadow = bm.receiveShadow = SOFT; scene.add(bm); var fs = null; if (!SOFT) { fs = new THREE.Mesh(bodyG, flatM); fs.frustumCulled = false; fs.scale.set(1, 1, 0.02); fs.renderOrder = 2; scene.add(fs); } body.push({ m: bm, f: fs }); }
  function buildBody(s) {
    var n = Math.min(MAXR, s.length), k = 0, u = 0, i, j; if (n < 2) { bodyG.setDrawRange(0, 0); return; }
    for (i = 0; i < n; i++) {
      var q = s[i], w = q.w, nx = -q.ty, ny = q.tx, a = i ? s[i - 1] : q, b = i < n - 1 ? s[i + 1] : q, sl = (b.w - a.w) / Math.max(1, b.d - a.d); // 굵기가 변하는 만큼 법선도 기울임
      for (j = 0; j <= RS; j++) {
        var c = ci[j], h = si[j], fl = h < 0 ? 0.62 : 0.92; bp[k] = q.x + nx * c * w * 1.06; bp[k + 1] = -(q.y + ny * c * w * 1.06); bp[k + 2] = w * 0.62 + h * w * fl;
        bn[k] = nx * c - q.tx * sl; bn[k + 1] = -(ny * c - q.ty * sl); bn[k + 2] = h; k += 3; bu[u++] = j / RS; bu[u++] = q.d / 100;
      }
    }
    aP.needsUpdate = aN.needsUpdate = aU.needsUpdate = true; bodyG.setDrawRange(0, (n - 1) * RS * 6);
  }
  /* 장난감 구슬 */
  var woodT = rep(X.canvasTex(128, 128, function (x) { x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128); for (var i = 0; i < 26; i++) { x.strokeStyle = 'rgba(90,40,10,' + (0.05 + hash(i) * 0.13) + ')'; x.lineWidth = 1 + hash(i + 3) * 2; x.beginPath(); var y = i * 5; x.moveTo(0, y); x.bezierCurveTo(40, y + 6 * hash(i + 1), 80, y - 6 * hash(i + 2), 128, y); x.stroke(); } }));
  var beadM = new THREE.MeshStandardMaterial({ map: woodT, roughness: 0.34, clippingPlanes: CLIPS, clipShadows: true }), beads = inst(new THREE.SphereGeometry(1, LITE ? 14 : 22, LITE ? 10 : 16), beadM, 160), BC = ['#e0503f', '#f3bd2f', '#3f86d6', '#4fae62'].map(function (c) { return new THREE.Color(c); }), HOTC = [new THREE.Color('#ff5a1f'), new THREE.Color('#ffb52e')];
  beads.setColorAt(0, BC[0]);

  /* ---------- 머리 (앞 = +x) ---------- */
  function headGeo(upper, w) {
    var g = new THREE.SphereGeometry(1, 30, 22), P = g.attributes.position, i, x, y, z, col = [], ca = new THREE.Color(['#35b5a2', '#ffb04c', '#ea6555'][w]), cb = new THREE.Color(['#0f7369', '#cf6a14', '#b03428'][w]), cc = new THREE.Color(['#f3e3bd', '#ffe6b8', '#ffe9dc'][w]), cd = new THREE.Color(['#e2602f', '#2f1c10', '#ffd05a'][w]); g.rotateX(Math.PI / 2);
    for (i = 0; i < P.count; i++) {
      x = P.getX(i); y = P.getY(i); z = P.getZ(i); var wide = w === 2 ? 20 : 20.5 - 6.5 * Math.pow(Math.max(0, x), 1.6) - 6 * Math.pow(Math.max(0, -x), 2.2), hi = w === 2 ? 20 : 16.5 - 5.5 * Math.max(0, x), px = x * (w === 2 ? 20 : x > 0 ? 25 : 20);
      if (upper) { P.setXYZ(i, px, y * wide, Math.max(0, z) * hi + (z < 0 ? z * 1.5 : 0)); } else P.setXYZ(i, px * 0.95, y * wide * 0.95, Math.min(0, z) * (w === 2 ? 15 : 9) + (z > 0 ? z * 1.2 : 0));
      var c = tc; if (upper) { c.copy(cb).lerp(ca, Math.max(0, Math.min(1, z * 1.25))); if (w === 0 && Math.abs(y) < 0.36 - Math.abs(x + 0.1) * 0.5 && z > 0) c.copy(Math.abs(y) < 0.2 - Math.abs(x + 0.1) * 0.32 ? cd : cc); if (w === 1 && z > 0 && x < -0.12 && x > -0.62 + Math.abs(y) * 0.25) c.copy(cd); if (w === 2 && z > 0.15 && Math.abs(Math.abs(y) - 0.0) < 0.12) c.copy(cd); } else c.copy(cc);
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
  }
  var headM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, clippingPlanes: CLIPS, clipShadows: true, emissive: 0xff5a10, emissiveIntensity: 0 });
  var flat = function (c, r) { return new THREE.MeshStandardMaterial({ color: c, roughness: r == null ? 0.4 : r, clippingPlanes: CLIPS }); };
  var eyeW = flat(0xfffdf4, 0.18), pupM = flat(0x140a06, 0.1), redM = flat(0xa81c34, 0.5), tonM = flat(0xe0284a, 0.5), glint = new THREE.MeshBasicMaterial({ color: 0xffffff, clippingPlanes: CLIPS }), lidM = [flat(0x22968a), flat(0xf0952f), flat(0xd9534a)], HG = [0, 1, 2].map(function (w) { return [headGeo(true, w), headGeo(false, w)]; });
  var eyeG = sph(7.4, 18, 14), pupG = sph(4.6, 14, 10), lidG = sph(7.9, 18, 12), gliG = sph(1.5, 8, 6), xG = new THREE.BoxGeometry(11, 2.6, 2.6), tooG = cone(1.8, 6, 6);
  function Head() {
    var g = this.g = new THREE.Group(), i, s; scene.add(g); this.in = new THREE.Group(); g.add(this.in); var q = this.in;
    this.up = new THREE.Group(); this.up.position.set(-10, 0, 9); q.add(this.up); this.upM = mesh(HG[0][0], headM); this.upM.position.set(10, 0, 0); this.up.add(this.upM);
    this.lo = new THREE.Group(); this.lo.position.set(-10, 0, 9); q.add(this.lo); this.loM = mesh(HG[0][1], headM); this.loM.position.set(10, 0, 0); this.lo.add(this.loM);
    this.mo = mesh(sph(1, 16, 10), redM, true); this.mo.scale.set(17, 13.5, 4); this.mo.position.set(1, 0, 9); q.add(this.mo);
    for (s = -1; s <= 1; s += 2) { var t = mesh(tooG, eyeW, true); t.position.set(30, s * 6, -2); t.rotation.x = Math.PI; this.up.add(t); var n = mesh(sph(1.4, 8, 6), pupM, true); n.position.set(31, s * 4.4, 8.4); this.up.add(n); }
    this.eye = []; for (s = -1; s <= 1; s += 2) { var e = new THREE.Group(); e.position.set(15, s * 11.5, 13.5); this.up.add(e); var w = mesh(eyeG, eyeW), p = mesh(pupG, pupM, true), l = mesh(lidG, lidM[0]), h = mesh(gliG, glint, true), x1 = mesh(xG, pupM, true), x2 = mesh(xG, pupM, true); x1.rotation.z = 0.78; x2.rotation.z = -0.78; x1.position.z = x2.position.z = 7.4; [w, p, l, h, x1, x2].forEach(function (o) { e.add(o); }); this.eye.push({ e: e, p: p, l: l, h: h, x: [x1, x2], w: w }); }
    this.to = new THREE.Group(); this.to.position.set(22, 0, 8); q.add(this.to); var a = mesh(new THREE.BoxGeometry(16, 2.6, 1.2), tonM, true); a.position.x = 8; this.to.add(a); for (s = -1; s <= 1; s += 2) { a = mesh(new THREE.BoxGeometry(8, 2, 1.2), tonM, true); a.position.set(19, s * 2.6, 0); a.rotation.z = s * 0.6; this.to.add(a); }
  }
  Head.prototype.set = function (st, x, y, tilt) {
    var g = this.g, k, i, e; g.position.set(x, -y, 0); g.rotation.z = -st.headA; var m = Math.max(st.mouth, st.dying ? 0.75 : 0);
    var q = st.squash, sx = 1 + 0.16 * Math.sin(q * 3.1), sy = 1 + 0.1 * q; if (st.grace > 0) { sx = 0.88; sy = 1.12; } if (st.dying) { sx = 0.78; sy = 1.22; } this.in.scale.set(sx, sy, 1 + 0.12 * q); this.in.rotation.x = tilt || 0;
    this.up.rotation.y = -0.62 * m; this.lo.rotation.y = 0.2 * m; this.mo.visible = m > 0.06;
    for (i = 0; i < 2; i++) { e = this.eye[i]; k = st.blink && !st.grace ? 1 : 0; e.l.visible = !!k && !st.dying; e.x[0].visible = e.x[1].visible = !!st.dying; e.p.visible = e.h.visible = !st.dying && !k; var sc = st.grace > 0 ? 1.22 : 1; e.e.scale.set(sc, sc, sc); e.p.scale.setScalar(st.grace > 0 ? 0.66 : 1); e.p.position.set(st.look[0] * 3.1, -st.look[1] * 3.1, 4.6); e.h.position.set(st.look[0] * 3.1 + 1.6, -st.look[1] * 3.1 + 2, 8.6); }
    this.to.visible = st.tongue > 0 && m < 0.2; this.to.scale.set(0.5 + st.tongue * 0.6, 1, 1); this.to.rotation.y = -0.15 + 0.25 * Math.sin(st.time * 32);
  };
  var heads = [new Head(), new Head()];

  /* ---------- 물건 ---------- */
  function dots(k, n, rx, rz, cz, r, col) { for (var i = 0; i < n; i++) { var t = (i + 0.5) / n, z = 1 - 1.75 * t, a = i * 2.399963, q = Math.sqrt(1 - z * z); k.add(sph(r, 6, 5), col, [Math.cos(a) * q * rx, Math.sin(a) * q * rx, z * rz + cz]); } }
  var FOOD = [], i2, k;
  k = new Kit().add(sph(1, 22, 16), ['#a3164f', '#ff5c94'], [0, 0, 16], null, [13, 13, 15.5]); for (i2 = 0; i2 < 7; i2++) { var a0 = i2 / 7 * TAU; k.add(cone(3.4, 9, 6), ['#3f8a4a', '#9bd06a'], [Math.cos(a0) * 7, Math.sin(a0) * 7, 30], [-Math.sin(a0) * 0.6, Math.cos(a0) * 0.6, 0]); } dots(k, 26, 12.9, 15.4, 16, 1.15, '#ffe9b8'); FOOD.push(k.geo());
  k = new Kit(); for (i2 = 0; i2 < 34; i2++) { var t0 = (i2 + 0.5) / 34, zz = 1 - 1.9 * t0, an = i2 * 2.399963, qq = Math.sqrt(1 - zz * zz); k.add(sph(4.3, 9, 7), ['#a81238', '#ff6078'], [Math.cos(an) * qq * 10.5, Math.sin(an) * qq * 10.5, 14 + zz * 12]); } k.add(sph(10, 12, 9), '#8a0f30', [0, 0, 14]); for (i2 = 0; i2 < 5; i2++) { a0 = i2 / 5 * TAU; k.add(sph(1, 8, 6), ['#3f8a30', '#96d050'], [Math.cos(a0) * 7, Math.sin(a0) * 7, 27], [0, 0.35, a0], [8, 3.4, 1.6]); } k.add(cyl(1.2, 1.6, 9), '#6d8a3a', [0, 0, 31]); FOOD.push(k.geo());
  k = new Kit(); (function () { var pts = []; for (var i = 0; i <= 16; i++) { var a = i / 16 * Math.PI, r = Math.sin(a) * 15.5 * (1 + 0.08 * Math.sin(a * 2)), z = -Math.cos(a) * 14 - 3.5 * Math.exp(-r * r / 40) * (a > 1.5 ? 1 : 0); pts.push(new THREE.Vector2(Math.max(0.01, r), z)); } var g = new THREE.LatheGeometry(pts, 26); g.rotateX(Math.PI / 2); k.add(g, ['#b02418', '#ff6a4c'], [0, 0, 15]); })(); k.add(cyl(1.5, 2, 10), '#7a4a20', [0, 0, 30]); k.add(sph(1, 12, 8), ['#2f8a42', '#7fd07a'], [8, 3, 32], [0, -0.3, 0.4], [9, 4.6, 1.7]); FOOD.push(k.geo());
  var food = mesh(FOOD[0], GLOSS); scene.add(food);
  k = new Kit(); (function () { var pts = [], i, g, P, z; for (i = 0; i <= 18; i++) { var t = i / 18; pts.push(new THREE.Vector2(0.2 + 9.2 * Math.pow(Math.sin(Math.min(1, t * 1.25 + 0.02) * Math.PI / 2), 0.8) * (t > 0.86 ? 1 - (t - 0.86) * 2.4 : 1), t * 36)); } g = new THREE.LatheGeometry(pts, 18); g.rotateX(Math.PI / 2); P = g.attributes.position; for (i = 0; i < P.count; i++) { z = P.getZ(i); P.setX(i, P.getX(i) + Math.pow(1 - z / 36, 2) * 13); } g.computeVertexNormals(); k.add(g, ['#ff7a2a', '#e01c10'], [0, 0, 4]); })(); k.add(sph(1, 12, 8), '#3f9a3a', [0, 0, 38], null, [8.6, 8.6, 4.4]).add(cyl(1.5, 2.2, 12), '#4f8a34', [1, 0, 45], [0, 0.35, 0]);
  var pepper = mesh(k.geo(), GLOSS); scene.add(pepper);
  k = new Kit().add(sph(1, 20, 14), ['#a8650a', '#ffd84a'], [-3, 0, 9], null, [14, 11.5, 10]).add(sph(1, 14, 10), ['#4a2a06', '#8a5a14'], [11, 0, 7.5], null, [7, 7.5, 6]).add(new THREE.BoxGeometry(24, 1, 1.4), '#7a4806', [-4, 0, 18.4]); [-1, 1].forEach(function (s) { k.add(sph(1.6, 8, 6), '#120a04', [15, s * 4, 10.5]); k.add(cyl(0.5, 0.8, 10, 5), '#4a2a06', [17, s * 4, 13], [s * 0.5, 0.9, 0]); [-8, 0, 7].forEach(function (x) { k.add(cyl(1.0, 1.4, 11, 5), '#4a2a06', [x * 1.15, s * 14, 5.5], [s * -1.95, 0, 0]); }); });
  var bug = mesh(k.geo(), GLOSS); scene.add(bug);
  // 굴
  function moundGeo(c1, c2, seed) { var g = new THREE.TorusGeometry(25, 10, 10, 34), P = g.attributes.position, col = [], i; for (i = 0; i < P.count; i++) { var x = P.getX(i), y = P.getY(i), z = P.getZ(i), n = noise3(x * 0.14 + seed, y * 0.14, z * 0.2); P.setXYZ(i, x * (1 + n * 0.06), y * (1 + n * 0.06), z * 0.85 + 3 + n * 1.8); tc.set(c1).lerp(tc2.set(c2), Math.max(0, Math.min(1, (z + 9) / 18 + n * 0.25))); col.push(tc.r, tc.g, tc.b); } g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g; }
  var HOLES = [moundGeo('#b07a44', '#f0cd92', 1), moundGeo('#4a3a20', '#7f8f46', 4), moundGeo('#7a4a22', '#d9a566', 0)], hole = new THREE.Group(), mound = mesh(HOLES[0], MATTE), pitM = new THREE.MeshBasicMaterial({ map: X.canvasTex(128, 128, function (x) { var g = x.createRadialGradient(64, 58, 6, 64, 64, 64); g.addColorStop(0, '#050201'); g.addColorStop(0.65, '#140804'); g.addColorStop(1, '#4a2510'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }) }), pit = new THREE.Mesh(new THREE.CircleGeometry(24, 28), pitM); pit.position.z = 1.4; hole.add(mound); hole.add(pit); scene.add(hole);
  var beam = new THREE.Mesh((function () { var g = new THREE.CylinderGeometry(30, 20, 90, 24, 1, true); g.rotateX(Math.PI / 2); g.translate(0, 0, 45); return g; })(), new THREE.MeshBasicMaterial({ map: X.canvasTex(4, 64, function (x) { var g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(255,236,170,0)'); g.addColorStop(1, 'rgba(255,236,170,.75)'); x.fillStyle = g; x.fillRect(0, 0, 4, 64); }), transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false })); hole.add(beam);

  /* 바위, 선인장, 그루터기, 블록: 세계마다 3가지 모양 */
  function cactus() {
    var k = new Kit(), g = sph(1, 40, 18), P, i; g.rotateX(Math.PI / 2); P = g.attributes.position; for (i = 0; i < P.count; i++) { var x = P.getX(i), y = P.getY(i), a = Math.atan2(y, x), r = 1 + 0.085 * Math.cos(a * 10); P.setXYZ(i, x * r * 16.5, y * r * 16.5, P.getZ(i) * 17 + 14); } g.computeVertexNormals(); k.add(g, ['#1f6b40', '#86cc6e']);
    for (i = 0; i < 40; i++) { var z = 0.92 - (i % 4) * 0.3, aa = Math.floor(i / 4) / 10 * TAU + 0.0, q = Math.sqrt(1 - z * z); k.add(cone(0.65, 7, 4), '#fff3d0', [Math.cos(aa) * q * 20, Math.sin(aa) * q * 20, z * 19 + 14], [-Math.sin(aa) * Math.acos(z), Math.cos(aa) * Math.acos(z), 0]); }
    for (i = 0; i < 7; i++) { aa = i / 7 * TAU; k.add(sph(1, 8, 6), ['#d8306c', '#ff9cc0'], [Math.cos(aa) * 5, Math.sin(aa) * 5, 33], [0, -0.5, aa], [5, 2.8, 1.4]); } k.add(sph(2.6, 8, 6), '#ffd95a', [0, 0, 34]); return k.geo();
  }
  function stump() { var k = new Kit(), i, a, g = cyl(14, 17, 20, 18); k.add(g, ['#4a2f18', '#7a5230'], [0, 0, 10]); k.add(cyl(13.2, 13.2, 1.4, 18), '#d9b27c', [0, 0, 20.4]); [9.5, 6.2, 3].forEach(function (r) { k.add(new THREE.TorusGeometry(r, 0.5, 5, 20), '#a87a48', [0, 0, 21.2]); }); for (i = 0; i < 5; i++) { a = i / 5 * TAU + 0.3; k.add(sph(1, 8, 6), ['#3e2812', '#6a4726'], [Math.cos(a) * 16, Math.sin(a) * 16, 3], [0, 0, a], [8, 4, 5]); } k.add(cyl(2, 2.6, 8), '#f3e6cc', [11, -11, 6]).add(sph(1, 12, 8), ['#a81c1c', '#ff5a44'], [11, -11, 11], null, [6.5, 6.5, 5]); dots(k, 6, 5.6, 4.4, 11.4, 0.9, '#fff'); return k.geo(); }
  function mush() { var k = new Kit(), i; [[0, 2, 14, 12.5, 20], [-10, -9, 8, 7.5, 10], [11, -8, 7, 6.6, 9]].forEach(function (m, n) { k.add(cyl(m[3] * 0.3, m[3] * 0.42, m[4], 12), ['#d8c8a4', '#fff4dc'], [m[0], m[1], m[4] / 2]); var g = new THREE.SphereGeometry(1, 20, 10, 0, TAU, 0, Math.PI / 2); g.rotateX(Math.PI / 2); k.add(g, ['#8f1616', '#f04a34'], [m[0], m[1], m[4] - 2], null, [m[3], m[3], m[3] * 0.85]); k.add(cyl(m[3] * 0.96, m[3] * 0.6, 1.6, 18), '#f0dcb8', [m[0], m[1], m[4] - 2]); for (i = 0; i < (n ? 4 : 9); i++) { var t = (i + 0.4) / (n ? 4 : 9), z = 1 - t * 0.85, a = i * 2.4, q = Math.sqrt(1 - z * z); k.add(sph(m[3] * 0.13, 7, 5), '#fff6e6', [m[0] + Math.cos(a) * q * m[3], m[1] + Math.sin(a) * q * m[3], m[4] - 2 + z * m[3] * 0.85]); } }); return k.geo(); }
  function block(c1, c2, shape) { var k = new Kit(), g = X.roundBox(33, 33, 31, 4, 3); k.add(g, [c1, c2], [0, 0, 15.5]); var t = shape === 0 ? cyl(9, 9, 2, 26) : shape === 1 ? cyl(11, 11, 2, 3) : new THREE.BoxGeometry(15, 15, 2); k.add(t, '#fff3dc', [0, 0, 31.4], [0, 0, shape === 1 ? Math.PI / 2 : 0]); t = shape === 0 ? new THREE.CylinderGeometry(8, 8, 2, 24) : new THREE.BoxGeometry(14, 2, 14); k.add(t, '#fff3dc', [0, -17, 15]); return k.geo(); }
  var RK = [[rockGeo(19, 2, ['#8a4f2c', '#efbd8c']), rockGeo(18.5, 9, ['#93552f', '#f3c797']), cactus()], [rockGeo(19, 5, ['#4a5048', '#a9b3a0', '#7fa63c']), stump(), mush()], [block('#2a62a8', '#5aa0ee', 0), block('#2f8447', '#6cc97e', 1), block('#c98a14', '#ffd45a', 2)]];
  var rocks = RK.map(function (w) { return w.map(function (g) { return inst(g, MATTE_I, 24); }); });
  // 파편
  var CH = 170, chunk = inst((function () { var g = new THREE.IcosahedronGeometry(1, 0); return g; })(), new THREE.MeshStandardMaterial({ roughness: 0.6 }), CH); chunk.setColorAt(0, BC[0]);
  // 땅 장식: 마른 풀, 이끼 풀, 조약돌 (밟고 지나가는 낮은 것만)
  var bladeG = (function () { var k = new Kit(); for (var i = 0; i < 7; i++) { var a = i / 7 * TAU + hash(i), l = 9 + hash(i + 5) * 8; k.add(cone(1.1, l, 4), ['#fff', '#fff'], [Math.cos(a) * 2.6, Math.sin(a) * 2.6, l * 0.42], [-Math.sin(a) * 0.55, Math.cos(a) * 0.55, 0]); } return k.geo(); })();
  var tuft = inst(bladeG, MATTE.clone(), 90), peb = inst(rockGeo(1, 3, ['#cfcfcf', '#ffffff']), MATTE.clone(), 60); tuft.setColorAt(0, BC[0]); peb.setColorAt(0, BC[0]);
  // 반딧불·꽃가루·먼지
  var motes = X.stars(LITE ? 26 : 60, [1, 1], [20, 150], 11, 0xffffff); motes.material.toneMapped = false; motes.frustumCulled = false; scene.add(motes);

  /* ---------- 장면 바꾸기 ---------- */
  var cur = '', curW = -1, W = 0, H = 0, TOP = 0;
  function setScene(st) {
    var key = [st.world, st.tod, st.W, st.H, st.groundKey].join(); if (key === cur) return; cur = key; W = st.W; H = st.H; TOP = st.TOP; curW = st.world; var h = H - TOP, L = LIGHT[st.tod], i, w = st.world;
    clip.constant = -TOP - 0.01; if (gTex) gTex.dispose(); gTex = new THREE.CanvasTexture(st.ground); gTex.colorSpace = THREE.SRGBColorSpace; gTex.anisotropy = 4; groundM.map = gTex; if (!LITE) { groundM.bumpMap = gTex; groundM.bumpScale = w === 2 ? 0.6 : 2.2; } groundM.roughness = w === 2 ? 0.62 : 0.95; groundM.needsUpdate = true;
    groundG.scale.set(W, H, 1); groundG.position.set(W / 2, -H / 2, 0);
    if (tTex) tTex.dispose(); tTex = new THREE.CanvasTexture(st.trail); tTex.colorSpace = THREE.SRGBColorSpace; tTex.generateMipmaps = false; tTex.minFilter = THREE.LinearFilter; trailM.map = tTex; trailM.needsUpdate = true; trailG.scale.set(W, H, 1); trailG.position.set(W / 2, -H / 2, 0.5);
    sky.visible = TOP > 0; if (TOP) { skyM.map = skyFor(w, st.tod); skyM.needsUpdate = true; sky.scale.set(W, TOP, 1); sky.position.set(W / 2, -TOP / 2, 0.6); }
    sun.color.set(L.s[0]); sun.intensity = L.s[1]; sun.position.set(W / 2 + L.s[2], -H / 2 + L.s[3], L.s[4]); sun.target.position.set(W / 2, -H / 2, 0); hemi.color.set(L.h[0]); hemi.groundColor.set(L.h[1]); hemi.intensity = L.h[2]; lamp.intensity = L.l ? 1500 : 0;
    if (SOFT) { var s = sun.shadow.camera, r = Math.hypot(W, h) / 2 + 40; s.left = s.bottom = -r; s.right = s.top = r; s.updateProjectionMatrix(); }
    bodyM.map = SK[w][0]; heads.forEach(function (q) { q.upM.geometry = HG[w][0]; q.loM.geometry = HG[w][1]; q.eye.forEach(function (e) { e.l.material = lidM[w]; }); }); food.geometry = FOOD[w]; mound.geometry = HOLES[w];
    var n = w === 2 ? 0 : w === 1 ? 90 : 34; for (i = 0; i < n; i++) { var px = hash(i * 3.1 + w) * W, py = TOP + 14 + hash(i * 7.7 + w * 5) * (h - 20), sc2 = 0.55 + hash(i + 40) * 0.6; M.compose(P3.set(px, -py, 0), Q.setFromEuler(EU.set(0, 0, hash(i) * TAU)), S3.set(sc2, sc2, sc2 * (w ? 0.85 : 0.75))); tuft.setMatrixAt(i, M); tuft.setColorAt(i, tc.set(w ? (i % 3 ? '#7f9e3c' : '#a4b84e') : (i % 2 ? '#b59a4a' : '#8f8a44'))); } tuft.count = n; tuft.instanceMatrix.needsUpdate = true; tuft.instanceColor.needsUpdate = true;
    n = w === 2 ? 0 : 46; for (i = 0; i < n; i++) { px = hash(i * 5.3 + 2 + w) * W; py = TOP + 8 + hash(i * 2.9 + 11 + w) * (h - 12); sc2 = 1.8 + hash(i + 70) * 3.4; M.compose(P3.set(px, -py, -sc2 * 0.25), Q.setFromEuler(EU.set(0, 0, hash(i + 3) * TAU)), S3.set(sc2 * 1.2, sc2, sc2 * 0.8)); peb.setMatrixAt(i, M); peb.setColorAt(i, tc.set(w ? (i % 2 ? '#8b9184' : '#a5a896') : (i % 3 ? '#e9c69a' : '#c98e62'))); } peb.count = n; peb.instanceMatrix.needsUpdate = true; peb.instanceColor.needsUpdate = true;
    motes.material.color.set(st.tod === 2 ? (w === 1 ? 0xd8ff7a : 0xbfd0ff) : w === 1 ? 0xfff6c0 : 0xffe6b0); motes.material.opacity = st.tod === 2 ? 0.95 : 0.35; motes.scale.set(W, h, 1); motes.position.set(W / 2, -TOP - h / 2, 0);
  }
  // 밤에도 먹이가 보이도록 밑에서 은은히 비춤
  var halo = [X.glow('#ffd9a0', 120, 0), X.glow('#ffd9a0', 120, 0), X.glow('#ffd9a0', 120, 0)]; halo.forEach(function (h) { h.material.toneMapped = false; scene.add(h); });
  function shine(n, o, k) { halo[n].material.opacity = o ? k : 0; halo[n].visible = !!o && k > 0; if (o) halo[n].position.set(o.x, -o.y, 6); }
  function put(o, x, y, z, s, rz, rx, ry) { o.visible = true; o.position.set(x, -y, z); o.rotation.set(rx || 0, ry || 0, rz || 0); o.scale.setScalar(s); }

  var ex = 300, ey = 860, trailV = -1;
  function update(st, dt, shake, time) {
    setScene(st); blobN = 0; var i, j, p, hd = st.head, n;
    if (trailV !== st.trailV) { trailV = st.trailV; tTex.needsUpdate = true; }
    // 눈 위치가 머리를 살짝 따라가 입체감이 살아남
    var tx = W / 2 + (hd ? (((hd.x % W) + W) % W - W / 2) * 0.35 : 0), ty = H * (st.land ? 1.25 : 0.98); ex += (tx - ex) * Math.min(1, dt * 1.6); ey += (ty - ey) * Math.min(1, dt * 3); cam.setEye(ex, ey, st.land ? 960 : 1120); cam.fitPlane(W, H, shake[0], shake[1]);
    // 뱀
    var s = st.path, toy = st.world === 2, on = s && s.length > 1; if (on && !toy) buildBody(s); var bc = 0;
    if (on && toy) { var gap = 26, d = 17, T = s[s.length - 1].d, q = 0; for (n = 0; d < T - 1 && bc < 40; d += gap, n++) { while (q < s.length - 1 && s[q].d < d) q++; if (s[q].d < d - 8 || s[0].d > d + 4) continue; p = s[q]; var r = Math.max(5, p.w * 1.04); for (j = 0; j < st.tiles.length && bc < 160; j++) { M.compose(P3.set(p.x - st.tiles[j][0], -(p.y - st.tiles[j][1]), r * 0.96), Q.setFromEuler(EU.set(0.5, 0, -Math.atan2(p.ty, p.tx))), S3.set(r, r, r)); beads.setMatrixAt(bc, M); beads.setColorAt(bc++, st.hot ? HOTC[n % 2] : BC[n % 4]); if (!j) blob(p.x - st.tiles[0][0], p.y - st.tiles[0][1], r); } } }
    beads.count = bc; if (bc) { beads.instanceMatrix.needsUpdate = true; beads.instanceColor.needsUpdate = true; }
    bodyM.map = SK[st.world][st.hot ? 1 : 0]; bodyM.emissiveIntensity = headM.emissiveIntensity = st.hot ? 0.28 + 0.12 * Math.sin(time * 22) : 0;
    for (i = 0; i < TILES; i++) { var t = st.tiles[i], sh = !!t && on && !toy; body[i].m.visible = sh; if (sh) body[i].m.position.set(-t[0], t[1], 0); if (body[i].f) { body[i].f.visible = sh; if (sh) body[i].f.position.set(-t[0] + 7, t[1] - 9, 1); } }
    var hn = 0; if (hd && st.showHead) for (i = 0; i < st.tiles.length && hn < 2; i++) { var hx = hd.x - st.tiles[i][0], hy = hd.y - st.tiles[i][1]; if (hx > -34 && hx < W + 34 && hy > TOP - 34 && hy < H + 34) { heads[hn].g.visible = true; heads[hn].set(st, hx, hy); blob(hx, hy, 19); hn++; } } for (; hn < 2; hn++) heads[hn].g.visible = false;
    if (hd) lamp.position.set(((hd.x % W) + W) % W, -hd.y, 90);
    // 바위
    for (j = 0; j < 3; j++) for (i = 0; i < 3; i++) rocks[j][i].count = 0; for (i = 0; i < st.rocks.length; i++) { p = st.rocks[i]; var R = rocks[st.world][p.k % 3], z = p.pop == null ? 1 : p.pop; M.compose(P3.set(p.x * C + 20, -(TOP + p.y * C + 20), 0), Q.setFromEuler(EU.set(0, 0, st.world === 2 ? (hash(p.k + 2) - 0.5) * 0.35 : hash(p.k + 2) * TAU)), S3.set(z, z, z)); R.setMatrixAt(R.count++, M); R.instanceMatrix.needsUpdate = true; blob(p.x * C + 20, TOP + p.y * C + 20, 19); }
    // 먹이와 아이템
    food.visible = pepper.visible = bug.visible = hole.visible = false;
    if (st.food) { p = st.food; put(food, p.x, p.y, p.hop, p.s, time * 0.9); blob(p.x, p.y, 13); }
    if (st.pepper) { p = st.pepper; put(pepper, p.x, p.y, 2 + Math.abs(Math.sin(time * 5)) * 7, 1.02, Math.sin(time * 3) * 0.5, -0.35, Math.sin(time * 9) * 0.16); blob(p.x, p.y, 11); }
    if (st.bug) { p = st.bug; put(bug, p.x, p.y, 0.5 + Math.abs(Math.sin(time * 26)) * 1.6, 1.08, -p.a, Math.sin(time * 26) * 0.09); blob(p.x, p.y, 14); }
    if (st.hole) { p = st.hole; put(hole, p.x, p.y, 0.6, p.s); beam.material.opacity = p.glow ? 0.55 + 0.25 * Math.sin(time * 4) : 0; beam.visible = p.glow; }
    var hk = st.tod === 2 ? 0.34 : 0; shine(0, st.food, hk); shine(1, st.pepper, hk); shine(2, st.bug, hk);
    // 파편
    n = 0; for (i = 0; i < st.parts.length && n < CH; i++) { p = st.parts[i]; if (p.k !== 0) continue; r = p.r * Math.min(1, p.l / p.m * 2.5); M.compose(P3.set(p.x, -p.y, p.z + r), Q.setFromEuler(EU.set(p.a, p.a * 0.7, p.a * 1.3)), S3.set(r * 1.25, r, r * 0.9)); chunk.setMatrixAt(n, M); chunk.setColorAt(n++, tc.set(p.c)); } chunk.count = n; if (n) { chunk.instanceMatrix.needsUpdate = true; chunk.instanceColor.needsUpdate = true; }
    motes.rotation.z = Math.sin(time * 0.13) * 0.05; motes.position.x = W / 2 + Math.sin(time * 0.3) * 18; motes.position.y = -TOP - (H - TOP) / 2 + Math.cos(time * 0.23) * 14;
    if (blobs) { blobs.count = blobN; blobs.instanceMatrix.needsUpdate = true; }
  }
  /* 나중에 나올 물건까지 한 번 그려 셰이더를 미리 만듦 */
  function warm(renderer, done) {
    setTimeout(function () {
      try { M.compose(P3.set(100, -200, 0), Q.identity(), S3.set(1, 1, 1)); [beads, chunk, tuft, peb].concat(rocks[0], rocks[1], rocks[2]).forEach(function (o) { o.setMatrixAt(0, M); o.count = 1; }); var st = A.G3D.state(); renderer.setSize(64, 96, false); update(st, 0.016, [0, 0], 0); [beads, chunk].concat(rocks[0], rocks[1], rocks[2]).forEach(function (o) { o.count = 1; o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; }); heads[1].g.visible = pepper.visible = bug.visible = hole.visible = beam.visible = true; renderer.render(scene, cam); } catch (e) { if (window.console) console.warn('예열 실패', e); }
      done();
    }, 0);
  }
  return { camera: cam, update: update, warm: warm };
});
