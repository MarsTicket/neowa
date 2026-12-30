/* 동굴 비행 3D 장면: 옆에서 본 입체 동굴. 규칙은 docs/tools/games/cave.js, 도구는 3d/kit.js
   - 좌표: x = 화면 x, y = -게임 y, z = 0이 비행기가 나는 평면. 동굴 안의 물건은 world 묶음(x = 동굴 속 거리)에 넣고 묶음을 -dist로 옮깁니다.
   - 동굴 벽은 10칸(300)씩 만든 조각(chunk)을 돌려 씁니다. 벽의 끝선(z = 0 줄)은 게임의 부딪힘 선과 똑같습니다.
   - 동굴 여섯 가지의 색과 장식은 PAL과 deco()에 있습니다. */
Arcade.G3D.define('cave', function (X) {
  'use strict';
  var THREE = X.THREE, A = Arcade, scene = X.scene, K = A.G3D.kit(X, { exposure: 1.0, shadow: false }), S = X.S, i, C3 = function (h) { return new THREE.Color(h); };
  K.grade.bloom = 0.6; K.grade.th = 1.0; K.grade.vig = 0.34; K.grade.sat = 1.0;
  var cam = X.planeCam(270, 480, 900); cam.near = 30; cam.far = 9000;
  var PAL = [
    { rock: '#8c8472', edge: '#74a83e', fog: '#a9c8a4', back: '#6d9472', sun: '#fff6e0', si: 2.5 },
    { rock: '#706c94', edge: '#b9aee6', fog: '#a39ad2', back: '#6a62a6', sun: '#f4f0ff', si: 2.4 },
    { rock: '#75695f', edge: '#8fae7a', fog: '#7fb8ae', back: '#3f7f7a', sun: '#fff2dc', si: 2.4 },
    { rock: '#655352', edge: '#ff6a1c', fog: '#d08a5e', back: '#8c4a34', sun: '#ffdcc0', si: 2.2 },
    { rock: '#8db2cf', edge: '#f4fbff', fog: '#b4d6ee', back: '#6ea2cc', sun: '#f2faff', si: 2.6 },
    { rock: '#a89878', edge: '#d8c08a', fog: '#e0c898', back: '#a48a5c', sun: '#fff8e6', si: 2.4 }];
  PAL.forEach(function (p) { ['rock', 'edge', 'fog', 'back', 'sun'].forEach(function (k) { p[k] = C3(p[k]); }); });
  var OB = ['#d6c49a', '#efe2ff', '#e0cba6', '#8a5f58', '#ffffff', '#fff0cc'].map(C3), fogC = C3('#7fa678'), backC = C3('#5d7d58'); scene.fog = new THREE.Fog('#fff', 960, 1960); scene.fog.color = fogC; scene.background = fogC;
  K.env({ top: '#dfe8f4', mid: '#8c96a4', low: '#4c4640', lights: [[-26, 20, 26, 14, 10, '#ffffff', 7], [30, 8, 20, 6, 14, '#fff0d0', 4]], i: 0.55 });
  var sun = K.sun({ dir: [-0.35, 0.75, 0.9], at: [0, 0, 0], r: 600, i: 2.5 }), lamp = new THREE.PointLight('#ffd9a8', 380, 620, 1); scene.add(lamp); var lamp2 = new THREE.PointLight('#ff7a30', 0, 900, 1); scene.add(lamp2);
  var world = new THREE.Group(); scene.add(world);
  var uD = { value: 0 }, SEG = 30, N = 10;
  function zoneMix(wx, key, out) { var q = wx / 6000, z = Math.floor(q), k = Math.min(1, Math.max(0, (q - z - 0.93) / 0.07)); return out.copy(PAL[((z % 6) + 6) % 6][key]).lerp(PAL[(((z + 1) % 6) + 6) % 6][key], k); }
  function h01(a, b) { var s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }

  /* ---------- 바위 재질 ---------- */
  var HEAD = 'uniform float uD;', ROCKF = [' vec2 p_ = vec2(vW.x + uD, vW.y + vW.z * .6); float n_ = texture2D(uN, p_ * .002).r, m_ = texture2D(uN, p_ * .007).b, f_ = texture2D(uN, p_ * .021).g; float ly_ = texture2D(uN, vec2(p_.x * .001, p_.y * .012)).g;',
    ' diffuseColor.rgb *= (.56 + .42 * n_ + .34 * (f_ - .4) + .5 * (ly_ - .45)) * (1. - .22 * smoothstep(.6, .9, m_));'].join('\n'),
    LAVAG = ' float lv_ = smoothstep(.7, 1., vColor.r - vColor.b * 3. - vColor.g * .6); if (lv_ > 0.) { float a_ = texture2D(uN, vec2((vW.x + uD) * .006 + uT * .02, vW.y * .006 + vW.z * .004)).r, b_ = texture2D(uN, vec2((vW.x + uD) * .013, vW.z * .012 - uT * .03)).b; vec3 l_ = mix(vec3(.62, .045, .0), vec3(1.5, .52, .06), smoothstep(.35, .7, a_ * .6 + b_ * .5)); outgoingLight = mix(outgoingLight, l_, lv_); }';
  var rockM = K.patch(K.mat('#ffffff', { r: 0.92, v: true, flat: true, side: THREE.DoubleSide }), ROCKF, LAVAG, { uD: uD }, HEAD), obM = K.patch(K.mat('#ffffff', { r: 0.8, v: true, flat: true }), ROCKF, ' outgoingLight += diffuseColor.rgb * .22;', { uD: uD }, HEAD);
  /* 앞쪽 바위(부딪히는 벽): [z, 끝선에서 바위 속으로 들어가는 깊이, 흔들림] */
  var PF = [[330, 560, 46], [240, 380, 46], [160, 236, 40], [96, 128, 28], [48, 56, 13], [16, 13, 3], [0, 0, 0], [-34, 5, 2], [-110, 46, 12], [-240, 130, 20]], PM = [[-330, 330, 30], [-390, 120, 34], [-450, 0, 30], [-520, 30, 26], [-640, 160, 30]];
  function chunkPool(n, pf, mid) {
    var R = pf.length, V = (N + 1) * R * 2, idx = [], s, a, b, p = []; for (s = 0; s < 2; s++) for (a = 0; a < N; a++) for (b = 0; b < R - 1; b++) { var o = s * (N + 1) * R, q = o + a * R + b, r = q + R; if ((a + b) % 2) idx.push(q, r, q + 1, r, r + 1, q + 1); else idx.push(q, r + 1, q + 1, q, r, r + 1); }
    var ix = new THREE.BufferAttribute(new Uint16Array(idx), 1), nm = new Float32Array(V * 3); for (a = 0; a < V; a++) nm[a * 3 + 2] = 1; var na = new THREE.BufferAttribute(nm, 3);
    for (a = 0; a < n; a++) { var g = new THREE.BufferGeometry(); g.setIndex(ix); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(V * 3), 3)); g.setAttribute('normal', na); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(V * 3), 3)); var m = new THREE.Mesh(g, rockM); m.frustumCulled = false; m.userData.c = null; world.add(m); p.push(m); }
    return { p: p, pf: pf, R: R, mid: mid };
  }
  var FR = chunkPool(9, PF, false), MD = chunkPool(10, PM, true), c1 = C3('#fff'), c2 = C3('#fff'), c3 = C3('#fff'), dark = C3('#241f22');
  function fillChunk(P, m, c, st) {
    var w0 = st.walls[0].n, pos = m.geometry.attributes.position.array, col = m.geometry.attributes.color.array, k = 0; m.userData.c = c; m.userData.v = st.wv;
    for (var s = 0; s < 2; s++) for (var a = 0; a <= N; a++) {
      var w = st.walls[c * N + a - w0], wx = w.wx, dir = s ? -1 : 1, zf = Math.floor(wx / 6000 + 0.02) % 6; zoneMix(wx, 'rock', c1); zoneMix(wx, 'edge', c2);
      for (var b = 0; b < P.R; b++) { var pf = P.pf[b], id = c * N + a, j1 = K.nz(id * 0.173, b * 0.193 + s * 0.41, 0) * 2.6 - 1.3, j2 = K.nz(id * 0.171 + 0.3, b * 0.131 + s * 0.37, 1) * 2 - 1, y = -(w.mid - dir * w.gap / 2), dep = pf[1] + j1 * pf[2] * 1.7;
        if (P.mid) dep += 26 + (K.nz(id * 0.047, s * 0.5 + 0.2, 0) - 0.42) * 260 * (b === 0 ? 0 : 1); pos[k] = wx + (b === 6 && !P.mid ? 0 : j2 * Math.min(16, pf[2])); pos[k + 1] = y + dir * dep; pos[k + 2] = pf[0] + (b === 6 && !P.mid ? 0 : j2 * pf[2] * 0.5);
        var e = P.mid ? (b === 2 ? 0.35 : b === 3 ? 0.5 : 0) : b === 6 ? 1 : b === 7 ? 0.95 : b === 5 ? 0.85 : b === 4 ? 0.22 + j2 * 0.22 : b === 8 ? 0.6 : 0; if (s === 0) e *= zf === 0 || zf === 2 ? 0.55 : zf === 3 ? 0 : 0.8;
        c3.copy(c1); if (!P.mid) c3.lerp(dark, b < 3 ? 0.42 - b * 0.12 : 0); c3.lerp(c2, Math.max(0, e)); if (s === 1 && zf === 3 && !P.mid && b > 3) c3.setRGB(b === 4 ? 0.8 : 1.25, 0.10, 0.02); col[k] = c3.r; col[k + 1] = c3.g; col[k + 2] = c3.b; k += 3; }
    }
    m.geometry.attributes.position.needsUpdate = m.geometry.attributes.color.needsUpdate = true;
  }
  function chunks(P, st, x0, x1) {
    var a = Math.floor(x0 / (SEG * N)), b = Math.floor(x1 / (SEG * N)), w0 = st.walls[0].n, w1 = st.walls[st.walls.length - 1].n, ch = false, L = P.p.length;
    for (var c = a; c <= b; c++) { var m = P.p[((c % L) + L) % L]; if (m.userData.c === c && m.userData.v === st.wv) continue; if (c * N < w0 || c * N + N > w1) { if (m.userData.c !== c) m.visible = false; continue; } fillChunk(P, m, c, st); m.visible = true; ch = true; }
    return ch;
  }
  /* 맨 뒤 벽: 구부러진 판에 잡음으로 굴곡 */
  var backU = { uD: uD, uB: { value: backC }, uF: { value: fogC } }, back = new THREE.Mesh(new THREE.PlaneGeometry(4200, 3200), new THREE.ShaderMaterial({ uniforms: { uD: uD, uN: { value: K.noise }, uB: backU.uB, uF: backU.uF, uT: K.uT }, vertexShader: 'varying vec3 vW; void main(){ vW = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }',
    fragmentShader: ['uniform float uD, uT; uniform sampler2D uN; uniform vec3 uB, uF; varying vec3 vW; float H(vec2 p){ return texture2D(uN, p * .001).b * .65 + texture2D(uN, p * .003).r * .35; }',
      'void main(){ vec2 p = vec2(vW.x + uD, vW.y); float h = H(p), l = H(p + vec2(-26., 34.)); float s = clamp(.5 + (h - l) * 3.2, 0., 1.); float y = abs(vW.y + 480.) / 1100.; vec3 c = mix(uB * .62, mix(uB, uF, .6) * 1.15, s); c = mix(c, uF * 1.12, (1. - smoothstep(0., .75, y)) * .55); c *= 1. - .45 * smoothstep(.35, 1.1, y);',
      ' float r = vW.x + vW.y * .55 + uD * .35, ray = smoothstep(.60, .74, texture2D(uN, vec2(r * .001, .31)).r) * smoothstep(-1500., 100., vW.y); c += uF * ray * .34; gl_FragColor = vec4(c, 1.);', ' #include <tonemapping_fragment>', ' #include <colorspace_fragment>', '}'].join('\n'), depthWrite: false })); back.position.set(0, -480, -1100); back.renderOrder = -10; scene.add(back);

  /* ---------- 장식 ---------- */
  var decM = K.patch(K.mat('#ffffff', { r: 0.75, v: true, flat: true, side: THREE.DoubleSide }), '', ' outgoingLight += diffuseColor.rgb * .20;'), glsM = K.patch(K.mat('#ffffff', { r: 0.12, m: 0.05, v: true, flat: true, env: 1.7 }), '', ' outgoingLight += diffuseColor.rgb * (.28 + .5 * pow(1. - abs(dot(normal, normalize(vViewPosition))), 2.));');
  function crystal() { var M = K.model(); [[0, 0, 0, 0, 1], [13, -2, 5, -0.4, 0.66], [-12, -2, 3, 0.45, 0.56], [4, -2, 12, -0.15, 0.42]].forEach(function (q) { var h = 60 * q[4], w = 8.5 * (0.5 + q[4] * 0.5); M.add(K.cyl(w, w * 0.8, h, 6), '#ffffff', { p: [q[0] - Math.sin(q[3]) * h / 2, q[1] + Math.cos(q[3]) * h / 2, q[2]], r: [0, 0.3, q[3]] }); M.add(K.cone(w, w * 1.7, 6), '#ffffff', { p: [q[0] - Math.sin(q[3]) * (h + w * 0.84), q[1] + Math.cos(q[3]) * (h + w * 0.84), q[2]], r: [0, 0.3, q[3]], shade: function () { return 1.2; } }); }); return M.geo(); }
  function shroom() { var M = K.model(); [[0, 0, 1, 0], [20, 6, 0.6, 1], [-17, 9, 0.48, 1]].forEach(function (q) { var s = q[2]; M.add(K.cyl(5 * s, 8 * s, 40 * s, 8), '#f4e6cc', { p: [q[0], 20 * s, q[1]] }); M.add(new THREE.SphereGeometry(23 * s, 14, 7, 0, 6.2832, 0, 1.6), '#ffffff', { p: [q[0], 34 * s, q[1]], s: [1, 0.85, 1] }); M.add(new THREE.CircleGeometry(22 * s, 14), '#ffe2b8', { p: [q[0], 35 * s, q[1]], r: [Math.PI / 2, 0, 0] }); for (var k = 0; k < 5; k++) { var a = k * 1.26 + q[3]; M.add(K.ball(3.6 * s, 6), '#fff6e0', { p: [q[0] + Math.cos(a) * 14 * s, 34 * s + 14.6 * s, q[1] + Math.sin(a) * 14 * s] }); } }); return M.geo(); }
  function fern() { var M = K.model(); for (var k = 0; k < 8; k++) { var a = k / 8 * 6.283, g = new THREE.PlaneGeometry(7, 34, 1, 4), P = g.attributes.position; for (var j = 0; j < P.count; j++) { var y = P.getY(j) + 17, u = y / 34; P.setXYZ(j, P.getX(j) * (1.1 - u) + 0, y * (1 - u * 0.25), u * u * 17); } g.computeVertexNormals(); M.add(g, '#ffffff', { r: [0, a, 0], shade: function (x, y) { return 0.6 + y / 34 * 0.7; } }); } return M.geo(); }
  function spire(n, sd) { var g = new THREE.CylinderGeometry(3, 30, 150, n || 7, 5), P = g.attributes.position; for (var j = 0; j < P.count; j++) { var y = P.getY(j), f = 1 + (K.nz(y * 0.009 + sd, P.getX(j) * 0.004 + 0.5, 0) - 0.5) * 0.8; P.setX(j, P.getX(j) * f); P.setZ(j, P.getZ(j) * f); } g.translate(0, 75, 0); g.computeVertexNormals(); return K.model().add(g, '#ffffff', {}).geo(); }
  function pillar() { var M = K.model(); M.add(K.box(74, 20, 74), '#ffffff', { p: [0, 10, 0] }); M.add(K.box(62, 14, 62), '#ffffff', { p: [0, 27, 0], shade: function () { return 0.9; } }); for (var k = 0; k < 5; k++) M.add(K.cyl(23, 24, 78, 12), '#ffffff', { p: [0, 73 + k * 80, 0], r: [0, k * 0.4, 0], shade: function () { return 0.86 + (k % 2) * 0.12; } }); M.add(K.box(66, 18, 66), '#ffffff', { p: [0, 440, 0] }); return M.geo(); }
  var DN = K.mob ? 150 : 240, DE = { fern: K.inst(fern(), decM, DN, { to: world, color: true }), crys: K.inst(crystal(), glsM, DN, { to: world, color: true }), shr: K.inst(shroom(), decM, DN, { to: world, color: true }), spr: K.inst(spire(7, 0.3), rockM, 130, { to: world, color: true }), pil: K.inst(pillar(), decM, 26, { to: world, color: true }), stone: K.inst(K.model().add(K.rock(13, 1, 0.35, 2), '#ffffff').geo(), decM, DN, { to: world, color: true }) };
  var pc = C3('#fff'), pk;
  function decorate(st, x0, x1) {
    for (pk in DE) DE[pk].begin(); var n0 = Math.max(st.walls[0].n, Math.floor(x0 / SEG)), n1 = Math.min(st.walls[st.walls.length - 1].n, Math.ceil(x1 / SEG));
    for (var n = n0; n <= n1; n++) { var w = st.walls[n - st.walls[0].n], wx = w.wx, q = wx / 6000 + 0.02, z = ((Math.floor(q) % 6) + 6) % 6;
      for (var s = 0; s < 2; s++) { var y = -(w.mid + (s ? 1 : -1) * w.gap / 2), d = s ? 1 : -1, rx = s ? 0 : Math.PI, r1 = h01(n, s), r2 = h01(n + 0.5, s + 3), r3 = h01(n + 0.2, s + 7);
        // 끝선 바로 아래(앞쪽 비탈) 장식: 길로 튀어나오지 않게 안쪽에
        var zf = 44 + r2 * 60, yf = y - d * (52 + r2 * 82 + (z === 3 && s ? 60 : 0)), sc = 0.7 + r3 * 0.7;
        if (z === 0) { if (s ? r1 < 0.8 : r1 < 0.25) DE.fern.put(wx, y - d * 5, -6 - r2 * 30, sc * 0.62, sc * 0.5, sc * 0.6, rx, r3 * 6, 0, pc.setHSL(0.25 + r3 * 0.06, 0.55, 0.32 + r2 * 0.12)); if (r1 < 0.5) DE.fern.put(wx + 9, yf, zf, sc * 1.3, sc * 1.2, sc * 1.3, rx + d * 0.5, r2 * 6, 0, pc.setHSL(0.27, 0.5, 0.26 + r1 * 0.16)); if (r3 < 0.13 && s) DE.shr.put(wx, yf, zf + 6, 0.8, 0.8, 0.8, 0.4, r1, 0, '#e8c878'); }
        else if (z === 1) { if (r1 < 0.42) DE.crys.put(wx, yf, zf, sc * 1.25, sc * 1.25, sc * 1.25, rx + d * 0.55, r2 * 6, (r3 - 0.5) * 0.7, pc.setHSL(0.70 + r3 * 0.16 - (r2 < 0.2 ? 0.17 : 0), 0.62, 0.66)); if (r2 < 0.3) DE.crys.put(wx + 7, y - d * 14, -10, 0.32, 0.32, 0.32, rx, r1 * 6, (r3 - 0.5), pc.setHSL(0.74, 0.6, 0.74)); if (r3 < 0.15) DE.crys.put(wx, y - d * 60, -700 - r1 * 160, 3.6 + r2 * 2.6, 3.8 + r2 * 4, 3.6, rx, r1 * 6, (r2 - 0.5) * 0.7, pc.setHSL(0.72 + r1 * 0.1, 0.5, 0.6)); }
        else if (z === 2) { if (r1 < (s ? 0.5 : 0.2)) DE.shr.put(wx, yf, zf, sc * 1.35, sc * 1.35, sc * 1.35, rx + d * 0.45, r2 * 6, (r3 - 0.5) * 0.5, pc.setHSL(r3 < 0.4 ? 0.03 : r3 < 0.75 ? 0.09 : 0.52, 0.72, 0.52)); if (r3 < 0.35 && s) DE.shr.put(wx, y - d * 16, -14, 0.34, 0.34, 0.34, 0, r2 * 6, 0, '#ffb060'); if (r2 < 0.17 && s) DE.shr.put(wx, y - d * 130, -690 - r1 * 160, 6 + r3 * 5, 7 + r3 * 7, 6 + r3 * 5, 0, r1 * 6, 0, pc.setHSL(r1 < 0.5 ? 0.04 : 0.08, 0.6, 0.5)); }
        else if (z === 3) { if (r1 < 0.4) DE.stone.put(wx, yf, zf, sc * 1.4, sc, sc * 1.2, r2 * 3, r3 * 6, 0, '#5a4644'); }
        else if (z === 4) { if (r1 < (s ? 0.22 : 0.55)) { if (s) DE.crys.put(wx, yf, zf, sc * 1.2, sc * 1.2, sc * 1.2, rx + d * 0.5, r2 * 6, 0, '#dff2ff'); else DE.crys.put(wx, y + 26, 22 + r2 * 34, 0.6 * sc, 0.75 * sc, 0.6 * sc, rx, r2 * 6, 0, '#eaf8ff'); } if (r3 < 0.14) DE.crys.put(wx, y - d * 60, -700 - r1 * 160, 3 + r2 * 2, 4 + r2 * 4, 3, rx, r1 * 6, (r2 - 0.5) * 0.4, '#cfe8fa'); }
        else { if (r1 < 0.34) DE.stone.put(wx, yf, zf, sc * 1.4, sc, sc * 1.4, 0.3, r3 * 6, 0.1, '#d8b878'); if (s && n % 9 === 0) DE.pil.put(wx, y - 190, -640, 1.7, 2.1, 1.7, 0, 0.3 + r1, (r2 - 0.5) * 0.05, '#e0c288'); if (s && r3 < 0.2) DE.fern.put(wx, yf, zf, sc * 1.2, sc, sc * 1.2, 0.4, r2 * 6, 0, '#8aa048'); }
        if (r3 > 0.80 && z !== 1 && z !== 5) { zoneMix(wx, 'rock', pc); DE.spr.put(wx, y - d * 60, -640 - r1 * 200, 1.8 + r2, (1.6 + r2 * 2.4) * (z === 3 ? 1.2 : 1), 1.5 + r2, rx, r1 * 6, 0, pc); } } }
    for (pk in DE) DE[pk].end();
  }

  /* ---------- 장애물 ---------- */
  function spikeG(L, sd) { // 끝이 (0,0), 몸통은 아래로. 폭은 게임의 부딪힘 폭(끝 5 → 80 아래에서 30)과 같음
    var pts = [], k, rows = [0, 6, 20, 40, 62, 82, 110, 150, 190, 240, 300, 380, L]; rows.forEach(function (y, n) { var r = y < 80 ? 4 + 25 * y / 80 : 29 + (y - 80) * 0.02 + (n % 2 ? 2.5 : -1.5); pts.push(new THREE.Vector2(n ? r : 0.5, -y)); }); var g = new THREE.LatheGeometry(pts, 9), P = g.attributes.position; for (k = 0; k < P.count; k++) { var f = 1 + (K.nz(P.getY(k) * 0.011 + sd, Math.atan2(P.getZ(k), P.getX(k)) * 0.16, 0) - 0.5) * 0.34; P.setX(k, P.getX(k) * f); P.setZ(k, P.getZ(k) * f); }
    g = g.toNonIndexed(); g.computeVertexNormals(); return K.model().add(g, '#ffffff', { shade: function (x, y) { return 1.25 - Math.min(0.5, -y / 300); } }).geo();
  }
  var SP = [spikeG(520, 0.1), spikeG(520, 0.6)].map(function (g) { return K.inst(g, obM, 14, { to: world, color: true }); }), DR = K.inst(K.model().add(new THREE.CylinderGeometry(27, 4, 96, 9, 3).translate(0, -48, 0), '#ffffff').geo(), obM, 8, { to: world, color: true }), LI = K.inst(K.rock(33, 2, 0.24, 4), K.patch(K.mat('#ffffff', { r: 0.8, flat: true }), ROCKF, ' outgoingLight += diffuseColor.rgb * .22;', { uD: uD }, HEAD), 8, { to: world, color: true }), LB = K.inst(new THREE.TorusGeometry(34, 4, 6, 20), K.mat('#b98a4a', { r: 0.4, m: 0.6 }), 8, { to: world }), CH = K.inst(new THREE.TorusGeometry(7, 2.2, 5, 10), K.mat('#a89878', { r: 0.4, m: 0.7 }), 150, { to: world });
  var batB = (function () { var M = K.model(); M.add(K.ball(13, 14), '#5a3f66', { s: [1.15, 1, 1] }); M.add(K.ball(9, 10), '#8a6a92', { p: [-6, -4, 5], s: [1, 0.8, 0.8] }); [-1, 1].forEach(function (s) { M.add(K.cone(5, 13, 5), '#5a3f66', { p: [-5, 14, s * 7], r: [s * 0.3, 0, 0.2] }); M.add(K.ball(3.6, 8), '#fff6d8', { p: [-12, 4, s * 5.5] }); M.add(K.ball(1.9, 6), '#2a1626', { p: [-15, 4, s * 5.8] }); }); M.add(K.cone(1.6, 5, 5), '#ffffff', { p: [-12, -6, 3], r: [Math.PI, 0, 0] }); return M.geo(); })(),
    batW = (function () { var s = new THREE.Shape(); s.moveTo(0, 7); s.quadraticCurveTo(22, 20, 40, 8); s.quadraticCurveTo(35, 0, 33, -11); s.quadraticCurveTo(25, -4, 20, -14); s.quadraticCurveTo(12, -4, 0, -9); return K.model().add(new THREE.ShapeGeometry(s, 5), '#7a4f80', { r: [-Math.PI / 2, -Math.PI / 2, 0], shade: function (x, y, z) { return 0.8 + Math.abs(z) / 60; } }).geo(); })();
  var BB = K.inst(batB, decM, 12, { to: world }), BW = K.inst(batW, decM, 24, { to: world });
  var gemG = (function () { var M = K.model(); M.add(new THREE.CylinderGeometry(7, 12, 5, 6), '#ffffff', { p: [0, 7, 0] }); M.add(new THREE.ConeGeometry(12, 19, 6), '#ffffff', { p: [0, -5, 0], r: [Math.PI, 0, 0] }); return M.geo(); })(), GE = K.inst(gemG, K.patch(K.mat('#ffc235', { r: 0.12, m: 0.25, flat: true, env: 2.2 }), '', ' outgoingLight += diffuseColor.rgb * .42;'), 60, { to: world });
  var ring = new THREE.Group(), rgM = K.mat('#ffd05a', { r: 0.25, m: 0.7, env: 1.8, e: '#ff9a20', ei: 0.4 }); ring.add(new THREE.Mesh(new THREE.TorusGeometry(58, 7, 12, 44), rgM)); for (i = 0; i < 6; i++) { var fin = new THREE.Mesh(X.roundBox(20, 12, 8, 3, 1), rgM), an = i / 6 * 6.283; fin.position.set(Math.cos(an) * 66, Math.sin(an) * 66, 0); fin.rotation.z = an; ring.add(fin); } var rings = [ring, ring.clone()]; rings.forEach(function (r) { world.add(r); });
  var swirl = new THREE.ShaderMaterial({ uniforms: { uT: K.uT, uN: { value: K.noise } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 q; void main(){ q = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float uT; uniform sampler2D uN; varying vec2 q; void main(){ float r = length(q); if (r > 1.) discard; float a = atan(q.y, q.x) / 6.2832; float n = texture2D(uN, vec2(a * 2. + r * .9 - uT * .5, r * .4 + uT * .2)).r; float k = smoothstep(.45, .75, n) * smoothstep(0., .5, r) * smoothstep(1., .8, r); gl_FragColor = vec4(vec3(1., .86, .5), k * .8); }' }); rings.forEach(function (r) { r.add(new THREE.Mesh(new THREE.CircleGeometry(54, 32), swirl)); });
  var bubM = new THREE.ShaderMaterial({ uniforms: { uT: K.uT, uA: { value: 1 } }, transparent: true, depthWrite: false, vertexShader: 'varying vec3 n, v; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform float uT, uA; varying vec3 n, v; void main(){ float f = pow(1. - abs(dot(n, v)), 2.2); vec3 c = .72 + .28 * cos(6.2832 * (f * 1.1 + n.y * .3 + uT * .12) + vec3(0., 2., 4.)); float h = smoothstep(.93, .97, dot(n, normalize(vec3(-.5, .7, .6)))); gl_FragColor = vec4(c + h, (f * .9 + .04 + h) * uA); }' });
  var bubs = [0, 1].map(function () { var m = new THREE.Mesh(new THREE.SphereGeometry(27, 28, 20), bubM); world.add(m); return m; });
  var flag = new THREE.Group(); (function () { var p = new THREE.Mesh(K.cyl(2.4, 2.4, 100, 8), K.mat('#f4efe0', { r: 0.5 })); p.position.y = 50; flag.add(p); var f = new THREE.Mesh(new THREE.PlaneGeometry(52, 32, 10, 1), K.mat('#e2452f', { r: 0.7, side: THREE.DoubleSide })); f.position.set(27, 82, 0); flag.add(f); flag.userData.f = f; var t = K.draw(208, 128, function (x, w, h) { x.fillStyle = '#e2452f'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffe9b0'; x.font = '900 72px "Black Han Sans","Pretendard Variable",system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('최고', w / 2, h / 2 + 4); }); f.material.map = t; f.material.color.set('#fff'); world.add(flag); })();

  /* ---------- 비행기 ---------- */
  var ship = new THREE.Group(), prop, disc, scarf = [], inner = new THREE.Group(), halo = X.glow('#ffd8a0', 110, 0.4); scene.add(ship); ship.add(inner); (function () {
    var M = K.model(), pr = [[0.5, 27], [8, 26], [10.5, 20], [11.5, 8], [10.5, -4], [7, -18], [3.4, -31], [0.5, -33]].map(function (q) { return new THREE.Vector2(q[0], q[1]); }); M.add(new THREE.LatheGeometry(pr.reverse(), 18), '#e4502a', { r: [0, 0, -Math.PI / 2], shade: function (x, y) { return y < -4 ? 0.8 : 1; } });
    M.add(K.cyl(9.2, 10.9, 5, 18), '#fff0d2', { p: [20, 0, 0], r: [0, 0, -Math.PI / 2] }); M.add(K.cyl(4, 7.6, 7, 14), '#d9a441', { p: [28, 0, 0], r: [0, 0, -Math.PI / 2] });
    [-1, 1].forEach(function (s) { M.add(X.roundBox(21, 3, 46, 1.4, 1), '#fff0d2', { p: [1, -3, s * 32], r: [s * -0.10, s * 0.08, 0] }); M.add(X.roundBox(21.5, 3.4, 9, 1.4, 1), '#e4502a', { p: [-0.5, 0, s * 52], r: [s * -0.10, 0, 0] }); M.add(X.roundBox(12, 2.4, 20, 1, 1), '#fff0d2', { p: [-27, 3, s * 11] }); M.add(K.cyl(1.4, 1.4, 11, 6), '#8a6238', { p: [4, -13, s * 8] }); });
    M.add(X.roundBox(15, 21, 3, 1.4, 1), '#e4502a', { p: [-28, 13, 0], r: [0, 0, 0.42] }); M.add(K.cyl(4.6, 4.6, 4, 14), '#4a3528', { p: [4, -18, 9], r: [Math.PI / 2, 0, 0] }); M.add(K.cyl(4.6, 4.6, 4, 14), '#4a3528', { p: [4, -18, -9], r: [Math.PI / 2, 0, 0] });
    M.add(K.ball(8.4, 16), '#f0bd92', { p: [-1, 15.5, 0] }); M.add(new THREE.SphereGeometry(9.2, 16, 10, 0, 6.2832, 0, 1.75), '#8a5430', { p: [-1.6, 16.2, 0], r: [0, 0, 0.3] }); M.add(new THREE.TorusGeometry(3.2, 1.3, 6, 12), '#d9a441', { p: [6.2, 17, 4], r: [0, 1.05, 0] }); M.add(new THREE.TorusGeometry(3.2, 1.3, 6, 12), '#d9a441', { p: [6.2, 17, -4], r: [0, 2.1, 0] }); M.add(X.roundBox(3, 10, 15, 1.4, 1), '#bfe4f2', { p: [13, 12.5, 0], r: [0, 0, 0.5] });
    M.add(K.cyl(5, 6, 9, 8), '#d9a441', { p: [18, -13.5, 0] }); inner.add(M.mesh(K.patch(K.mat('#ffffff', { r: 0.42, v: true, env: 1.1 }), '', ' outgoingLight += diffuseColor.rgb * .16;'))); var lm = new THREE.Mesh(K.ball(4.6, 10), new THREE.MeshBasicMaterial({ color: C3('#ffdf9a').multiplyScalar(2) })); lm.position.set(19, -14, 4); inner.add(lm); halo.position.set(22, -13, 12); inner.add(halo);
    prop = new THREE.Mesh(K.model().add(X.roundBox(3, 42, 6, 1.4, 1), '#8a5a30').add(K.ball(4.4, 10), '#ffd166', { p: [1.6, 0, 0] }).geo(), K.mat('#ffffff', { r: 0.5, v: true })); prop.position.x = 32.5; inner.add(prop); disc = new THREE.Mesh(new THREE.CircleGeometry(21, 24), new THREE.MeshBasicMaterial({ color: '#fff4d8', transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false })); disc.rotation.y = Math.PI / 2; disc.position.x = 33; inner.add(disc);
    for (var k = 0; k < 6; k++) { var s2 = new THREE.Mesh(X.roundBox(8.4, 5.2 - k * 0.2, 2, 0.9, 1), K.mat(k % 2 ? '#fff0d2' : '#3a86c8', { r: 0.8 })); scene.add(s2); scarf.push({ m: s2, x: 0, y: 0 }); }
  })();
  var shb = new THREE.Mesh(new THREE.SphereGeometry(40, 28, 20), bubM); ship.add(shb);

  /* ---------- 사건 ---------- */
  function rnd(a, b) { return a + Math.random() * (b - a); }
  var dead = false, vx = 0, kickX = 0, rk = C3('#fff'), ROCKS = function (x, y, n, st) { zoneMix(st.dist + x, 'rock', rk); for (var k = 0; k < n; k++) { var c = rk.clone().multiplyScalar(rnd(0.7, 1.4)); K.chunk({ x: x + rnd(-14, 14), y: y + rnd(-40, 40), z: rnd(-20, 30), vx: vx * -0.5 + rnd(-120, 420), vy: rnd(-260, 420), vz: rnd(-160, 260), s: rnd(5, 15), c: c, t: rnd(0.7, 1.3), g: 900, fy: -5000 }); } };
  function handle(e, st) {
    var x = e.x, y = -e.y;
    if (e.t === 'reset') { K.clearFx(); dead = false; ship.visible = true; return; }
    if (e.t === 'gem') { K.puff({ x: x, y: y, z: 20, s: 46, e: 8, t: 0.34, c: '#ffe08a', k: 3, m: 1.4, vx: -vx * 0.3 }); K.burst(5, function () { return { x: x, y: y, z: 15, vx: rnd(-160, 160) - vx * 0.4, vy: rnd(-160, 200), vz: rnd(-40, 80), s: rnd(8, 14), e: 2, t: rnd(0.25, 0.5), c: '#ffd25a', m: 1.2 }; }); return; }
    if (e.t === 'line') { K.puff({ x: x, y: y, z: 20, s: 40, e: 260, t: 0.5, c: '#ffd86a', k: 2 }); return; }
    if (e.t === 'near') { K.burst(4 + e.n * 2, function () { return { x: x + rnd(-20, 20), y: y + rnd(-18, 18), z: 24, vx: rnd(-500, -200), vy: rnd(-90, 90), s: rnd(7, 13), e: 2, t: rnd(0.2, 0.4), c: '#ffb868', m: 1.3 }; }); kickX = 8; return; }
    if (e.t === 'smash') { ROCKS(x, y, e.k === 'bat' ? 0 : 16, st); K.puff({ x: x, y: y, z: 30, s: 60, e: 300, t: 0.36, c: '#ffe6b0', k: 2, a: 0.9, vx: -vx * 0.4 }); K.burst(6, function () { return { x: x + rnd(-20, 20), y: y + rnd(-30, 30), z: rnd(-10, 40), vx: rnd(-160, 160) - vx * 0.5, vy: rnd(-90, 140), s: rnd(50, 80), e: 150, t: rnd(0.4, 0.8), c: e.k === 'bat' ? '#c8a8d0' : '#d8ccb4', k: 1, add: 0, a: 0.55, d: 1 }; }); K.punch(0.12); return; }
    if (e.t === 'dash') { K.flash('#ffe6a8', 0.16); K.puff({ x: x, y: y, z: 30, s: 60, e: 460, t: 0.5, c: '#ffdc80', k: 2 }); K.punch(0.18); kickX = 30; return; }
    if (e.t === 'shield') { K.puff({ x: x, y: y, z: 30, s: 180, e: 70, t: 0.35, c: '#cfeaff', k: 2, a: 0.8 }); return; }
    if (e.t === 'pop') { K.burst(14, function () { var a = rnd(0, 6.28); return { x: x + Math.cos(a) * 34, y: y + Math.sin(a) * 34, z: 20, vx: Math.cos(a) * 240 - vx * 0.3, vy: Math.sin(a) * 240, s: rnd(9, 18), e: 3, t: rnd(0.3, 0.6), c: '#dff2ff', k: 4, add: 0.4, g: 300 }; }); K.puff({ x: x, y: y, z: 30, s: 80, e: 280, t: 0.35, c: '#e8f6ff', k: 2 }); return; }
    if (e.t === 'crack') { K.burst(8, function () { return { x: x + rnd(-24, 24), y: y - rnd(0, 20), z: rnd(0, 30), vx: -vx, vy: rnd(-160, -20), s: rnd(16, 30), e: 40, t: rnd(0.3, 0.6), c: '#c8b8a4', k: 1, add: 0, a: 0.7, g: 300 }; }); ROCKS(x, y - 20, 3, st); return; }
    if (e.t === 'land') { ROCKS(x, y + 20, 9, st); K.burst(6, function () { return { x: x + rnd(-24, 24), y: y + 10, z: 10, vx: -vx * 0.8 + rnd(-90, 90), vy: rnd(20, 160), s: rnd(40, 70), e: 120, t: rnd(0.4, 0.7), c: '#c8b8a4', k: 1, add: 0, a: 0.55 }; }); return; }
    if (e.t === 'scrape') { K.burst(2, function () { return { x: x + rnd(-10, 14), y: y, z: rnd(0, 30), vx: rnd(-620, -240), vy: rnd(-160, 160), s: rnd(6, 13), e: 2, t: rnd(0.2, 0.4), c: '#ffb050', m: 1.5 }; }); return; }
    if (e.t === 'best') { for (var k = 0; k < 40; k++) K.chunk({ x: x + rnd(-20, 200), y: y + rnd(-60, 120), z: rnd(-80, 80), vx: rnd(-260, 200), vy: rnd(60, 380), vz: rnd(-80, 80), s: rnd(3, 6), c: ['#ffd23f', '#ff6a4a', '#5ab0ff', '#ffffff'][k % 4], t: rnd(1, 2), g: 340, fy: -5000 }); return; }
    if (e.t === 'zone') { K.flash('#ffffff', 0.12); return; }
    if (e.t === 'die') {
      dead = true; ship.visible = false; K.flash('#ffcf90', 0.25); K.punch(0.35); K.puff({ x: x, y: y, z: 30, s: 260, e: 60, t: 0.22, c: '#fff0c8', m: 1.4 }); K.puff({ x: x, y: y, z: 30, s: 60, e: 520, t: 0.5, c: '#ffb870', k: 2 });
      K.burst(16, function () { return { x: x + rnd(-20, 20), y: y + rnd(-20, 20), z: rnd(-10, 40), vx: rnd(-220, 260), vy: rnd(-160, 300), vz: rnd(-60, 160), s: rnd(50, 90), e: rnd(120, 190), t: rnd(0.5, 1.1), c: Math.random() < 0.5 ? '#e87a30' : '#6a5a54', k: 1, add: Math.random() < 0.5 ? 0.7 : 0, a: 0.8, d: 1.6, g: -90 }; });
      var cc = ['#e4502a', '#fff0d2', '#d9a441', '#8a5430', '#3a86c8']; for (k = 0; k < 26; k++) K.chunk({ x: x, y: y, z: 10, vx: rnd(-380, 480), vy: rnd(-120, 620), vz: rnd(-220, 320), s: rnd(4, 11), c: cc[k % 5], t: rnd(1, 1.7), g: 900, fl: 0.5, fy: -5000 });
    }
  }
  /* ---------- 매 프레임 ---------- */
  var decKey = '', fo = C3('#fff'), tr = 0, pr = 0;
  function update(st, dt, sh) {
    if (!st.walls || !st.P) { cam.setEye(st.W / 2, st.H / 2, 900); cam.fitPlane(st.W, st.H, 0, 0); return; }
    var W = st.W, H = st.H, P = st.P, t, k, o, n = 0, x, y; vx = st.dying ? 0 : st.speed * (st.dash > 0 ? 1.75 : 1); while (st.ev.length) handle(st.ev.shift(), st); K.step(dt); t = K.time;
    var d = st.dist; world.position.x = -d; uD.value = ((d % 1000) + 1000) % 1000;
    var a = chunks(FR, st, d - 160, d + W + 220), b = chunks(MD, st, d - 420, d + W + 620), key = Math.floor(d / 300) + '|' + st.wv; if (a || b || key !== decKey) { decKey = key; decorate(st, d - 460, d + W + 900); }
    zoneMix(d + W * 0.5, 'fog', fogC); zoneMix(d + W * 0.5, 'back', backC); zoneMix(d + W * 0.4, 'sun', sun.color); var zf = ((Math.floor((d + W * 0.5) / 6000 + 0.02) % 6) + 6) % 6; sun.intensity += (PAL[zf].si - sun.intensity) * Math.min(1, dt * 2); back.position.set(W / 2, -H / 2, -1100);
    lamp2.intensity += ((zf === 3 ? 900 : 0) - lamp2.intensity) * Math.min(1, dt * 2); lamp2.position.set(W * 0.55, -H + 40, 160);
    // 장애물
    SP[0].begin(); SP[1].begin(); DR.begin(); LI.begin(); LB.begin(); CH.begin(); BB.begin(); BW.begin();
    for (k = 0; k < st.obs.length; k++) { o = st.obs[k]; if (o.dead || o.wx < d - 200 || o.wx > d + W + 260) continue; fo.copy(OB[((Math.floor(o.wx / 6000 + 0.02) % 6) + 6) % 6]).multiplyScalar(1.25);
      if (o.k === 'up' || o.k === 'down') SP[(o.seed * 7 | 0) % 2].put(o.wx, -o.y, 0, 1, 1, 1, o.k === 'up' ? 0 : Math.PI, o.seed, 0, fo);
      else if (o.k === 'drop') { x = o.wx + (o.st === 1 ? Math.sin(t * 90) * 3 : 0); DR.put(x, -(o.y + o.fall - (o.st < 2 ? 6 : 0)), 0, 1, o.len / 96, 1, 0, o.wx, 0, o.st ? fo.lerp(c1.set('#ff9a6a'), 0.35) : fo); }
      else if (o.k === 'lift') { LI.put(o.wx, -o.y, 0, 0.92, 0.92, 0.92, t * 0.3, o.wx, 0, fo); LB.put(o.wx, -o.y, 0, 1, 1, 1, 0, 0.5, 0); var w = st.walls[Math.floor(o.wx / SEG) - st.walls[0].n], top = w ? -(w.mid - w.gap / 2) : 0; for (y = -o.y + 40; y < top + 40; y += 13) CH.put(o.wx, y, 0, 0.8, 1, 0.8, 0, (y / 13 | 0) % 2 ? 1.57 : 0, 0); }
      else { var f = Math.sin(t * 20 + o.ph) * 0.75; BB.put(o.wx, -o.y - f * 5, 0, 1.12, 1.12, 1.12, 0, -0.35, 0); BW.put(o.wx, -o.y - f * 5 + 3, 6, 1.1, 1.1, 1.1, -0.55 - f, -0.1, 0); BW.put(o.wx, -o.y - f * 5 + 3, -6, 1.1, 1.1, -1.1, 0.3 + f, -0.1, 0); } }
    SP[0].end(); SP[1].end(); DR.end(); LI.end(); LB.end(); CH.end(); BB.end(); BW.end();
    GE.begin(); for (k = 0; k < st.gems.length; k++) { o = st.gems[k]; if (o.wx > d + W + 160) continue; GE.put(o.wx, -o.y + Math.sin(t * 4 + o.i * 0.7) * 3, 0, 1, 1, 1, 0.25, t * 3 + o.i * 0.5, 0); } GE.end();
    rings.forEach(function (r) { r.visible = false; }); bubs.forEach(function (r) { r.visible = false; }); var ri = 0, bi = 0; for (k = 0; k < st.items.length; k++) { o = st.items[k]; if (o.dead || o.wx > d + W + 200) continue; if (o.k === 'ring' && ri < 2) { var r = rings[ri++]; r.visible = true; r.position.set(o.wx, -o.y, 0); r.rotation.set(0, 1.02, t * 1.2); r.scale.setScalar(1 + Math.sin(t * 5) * 0.03); if (Math.random() < dt * 26) K.puff({ x: o.wx - d + rnd(-14, 14), y: -o.y + rnd(-58, 58), z: rnd(-30, 40), vx: rnd(120, 320) - vx, s: rnd(10, 20), e: 4, t: 0.4, c: '#ffe08a', k: 3 }); } else if (o.k === 'bubble' && bi < 2) { r = bubs[bi++]; r.visible = true; r.position.set(o.wx, -o.y + Math.sin(t * 2) * 6, 0); r.scale.set(1 + Math.sin(t * 4) * 0.03, 1 - Math.sin(t * 4) * 0.03, 1); } }
    flag.visible = st.best > 0 && st.best > d - 100 && st.best < d + W + 200; if (flag.visible) { var fw = st.walls[Math.floor(st.best / SEG) - st.walls[0].n]; if (fw) flag.position.set(st.best, -(fw.mid + fw.gap / 2) - 8, -14); var fp = flag.userData.f.geometry.attributes.position; for (k = 0; k < fp.count; k++) fp.setZ(k, Math.sin(t * 6 - fp.getX(k) * 0.14) * 4 * (fp.getX(k) + 26) / 52); fp.needsUpdate = true; }
    // 비행기
    if (!dead) {
      var pit = Math.max(-0.55, Math.min(0.55, -P.vy / 950)); tr += (pit - tr) * Math.min(1, dt * 12); x = P.x; y = -P.y; ship.position.set(x, y, 0); inner.rotation.set(-0.30 + Math.sin(t * 2.2) * 0.05 + tr * 0.2, 0.20, tr); inner.visible = !(st.inv > 0 && st.dash <= 0 && Math.sin(t * 42) < -0.35); pr += dt * (st.hold || st.dash > 0 ? 46 : 30); prop.rotation.x = pr; disc.material.opacity = st.dash > 0 ? 0.42 : 0.24; shb.visible = st.shield; shb.rotation.y = t; halo.material.opacity = 0.24 + Math.sin(t * 9) * 0.04;
      lamp.position.set(x + 130, y - 4, 70); lamp.intensity = (st.dash > 0 ? 620 : 360) + Math.sin(t * 11) * 25; lamp.color.set(st.dash > 0 ? '#ffd890' : '#ffd9a8');
      if (dt > 0.0005) { if (st.dash > 0) { K.puff({ x: x - 26, y: y + rnd(-8, 8), z: rnd(-10, 14), vx: -vx * 0.55, vy: rnd(-30, 30), s: 46, e: 10, t: 0.42, c: Math.random() < 0.5 ? '#ffb03a' : '#ffe08a', m: 1.1, a: 0.8 }); if (Math.random() < dt * 44) { var ly = rnd(-H, 0); K.puff({ x: W + 60, y: ly, z: rnd(60, 220), vx: -2600, s: 60, e: 60, t: 0.4, c: '#fff0c8', a: 0.18 }); } }
        else if (st.hold && Math.random() < dt * 40) K.puff({ x: x - 26 - Math.cos(tr) * 4, y: y - 4 - Math.sin(tr) * 20, z: 4, vx: -vx * 0.5, vy: rnd(-90, -30), s: 13, e: 34, t: 0.45, c: '#fff4e0', k: 1, add: 0, a: 0.4 }); }
    } else { lamp.intensity *= Math.exp(-dt * 3); }
    var px = P.x - 6, py = -P.y + 11; for (k = 0; k < scarf.length; k++) { o = scarf[k]; var ty = py + Math.sin(t * 13 - k * 0.9) * (1.5 + k * 1.1); o.y += (ty - o.y) * Math.min(1, dt * (22 - k * 2)); o.m.position.set(px - 7 - k * 7.4, o.y, 1); o.m.rotation.z = Math.sin(t * 13 - k * 0.9 + 1) * 0.4 - tr * 0.4; o.m.visible = !dead && inner.visible; }
    // 동굴 공기: 먼지·불티·눈
    if (Math.random() < dt * (K.mob ? 9 : 15)) K.puff({ x: rnd(0, W + 260), y: rnd(-H, 0), z: rnd(-260, 180), vx: -vx * 0.85 + rnd(-20, 20), vy: zf === 3 ? rnd(40, 160) : zf === 4 ? rnd(-90, -30) : rnd(-14, 14), s: zf === 4 ? rnd(8, 15) : rnd(5, 11), e: 5, t: rnd(1, 2), c: ['#fff6c8', '#e6dcff', '#ffe0a8', '#ff8a3a', '#ffffff', '#ffe8b0'][zf], m: zf === 3 ? 1.6 : 1, a: 0.6, fi: 3 });
    kickX *= Math.exp(-dt * 6); cam.setEye(W * 0.5 - (W > H ? 40 : 30), H / 2 + (P.y - H / 2) * 0.22, 900 - Math.min(60, kickX * 2) - (st.dash > 0 ? 60 : 0)); cam.near = 30; cam.fitPlane(W, H, sh ? sh[0] : 0, sh ? sh[1] : 0);
  }
  return { camera: cam, update: update, render: function () { K.render(cam); }, lighter: K.lighter, warm: K.warm(cam, function (on) { if (on) update(A.G3D.state(), 0.001, null); }) };
});
