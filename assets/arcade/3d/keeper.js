/* 골키퍼 3D 장면: 골문 안에서 바라본 경기장. 규칙은 docs/tools/games/keeper.js, 도구는 3d/kit.js
   - 좌표: x = 게임 x, y = -게임 y, z = 0이 골문 평면, 경기장은 -z. 평면 카메라(X.planeCam)라 골문 평면은 게임 좌표와 딱 맞습니다.
   - 장갑을 따라 눈 위치가 조금 움직여 깊이가 느껴집니다. 골문 평면은 움직이지 않습니다.
   - 하늘(TOD)은 경기마다: 낮, 노을, 밤. 관중(crowd)은 묶어 그리고 응원하면 뜁니다. */
Arcade.G3D.define('keeper', function (X) {
  'use strict';
  var THREE = X.THREE, A = Arcade, scene = X.scene, K = A.G3D.kit(X, { exposure: 1.0 }), S = X.S, i;
  K.grade.bloom = 0.45; K.grade.th = 1.15; K.grade.vig = 0.3; K.grade.sat = 1.1;
  var cam = X.planeCam(270, 420, 900), SPOT = -1700, GB = 710, CX = { value: 270 }, GW = { value: 234 }, GY = { value: -710 };
  cam.far = 40000; cam.near = 30;
  var TOD = [
    { top: '#2f7fd8', mid: '#cfe6f2', low: '#7fb06a', sun: [-0.5, 0.75, 0.45], sc: '#fff1d2', si: 3.4, env: 0.72, cl: '#ffffff', cv: 0.7, fog: '#c4dcea', fl: 0.3, sky: [-0.3, 0.5, -1] },
    { top: '#47529c', mid: '#ffb27a', low: '#6a8a5c', sun: [-0.7, 0.62, 0.4], sc: '#ffdcb8', si: 3.7, env: 0.72, cl: '#ffc6a0', cv: 0.72, fog: '#d8a088', fl: 1.3, sky: [0.25, 0.1, -1] },
    { top: '#0a1536', mid: '#28457c', low: '#1c3a2c', sun: [-0.35, 0.85, 0.5], sc: '#dce8ff', si: 3.0, env: 0.62, cl: '#3a5488', cv: 0.5, fog: '#22386a', fl: 3.4, sky: [0.5, 0.35, -1] }];
  K.sky({ top: TOD[0].top, mid: TOD[0].mid, low: TOD[0].low, sun: TOD[0].sky, sunColor: '#fff2d0', clouds: 0.7, sunSize: 0.9995 });
  TOD.forEach(function (d, n) { d.tex = K.env({ top: d.top, mid: d.mid, low: d.low, lights: n === 2 ? [[-30, 26, -20, 14, 8, '#eef4ff', 14], [30, 26, -20, 14, 8, '#eef4ff', 14], [0, 30, 30, 20, 8, '#eef4ff', 9]] : [[d.sun[0] * 40, d.sun[1] * 40, d.sun[2] * 40, 12, 12, d.sc, 13], [22, 18, 20, 10, 10, '#ffffff', 3]] }); });
  scene.fog = new THREE.Fog(TOD[0].fog, 4500, 26000);
  var sun = K.sun({ dir: TOD[0].sun, at: [270, -500, -500], r: 900, rt: 900, d: 3200, color: '#fff', i: 3, nb: 2.5, soft: 3, bias: -0.0008 }), sd = new THREE.Vector3(), curT = -1, floodM = K.mat('#ffffff', { e: '#f4f8ff', ei: 0.3, r: 0.4 });
  function tod(r) { var n = r < 2 ? 0 : r === 2 ? 1 : 2; if (n === curT) return; curT = n; var d = TOD[n], u = K.skyU; u.uTop.value.set(d.top); u.uMid.value.set(d.mid); u.uLow.value.set(d.low); u.uSun.value.fromArray(d.sky).normalize(); u.uSC.value.set(d.sc); u.uCC.value.set(d.cl); u.uCl.value = d.cv; scene.fog.color.set(d.fog); scene.environment = d.tex; scene.environmentIntensity = d.env; sun.color.set(d.sc); sun.intensity = d.si; sd.fromArray(d.sun).normalize().multiplyScalar(3200); sun.position.copy(sun.target.position).add(sd); floodM.emissiveIntensity = d.fl; halos.forEach(function (h) { h.material.opacity = n === 2 ? 0.5 : n === 1 ? 0.22 : 0; }); }
  var halos = [];

  /* ---------- 잔디와 선 ---------- */
  var LINES = ['uniform float uX, uG; float ln(float d, float w){ return 1. - smoothstep(w, w + 1.5 + w * .35, abs(d)); }',
    'float box(vec2 p, float hw, float dp, float w){ float a = ln(abs(p.x) - hw, w) * step(-dp - w, p.y) * step(p.y, 4.); float b = ln(p.y + dp, w) * step(abs(p.x), hw + w); return max(a, b); }'].join('\n');
  var turf = new THREE.Mesh(new THREE.PlaneGeometry(16000, 16000), K.patch(K.mat('#ffffff', { r: 0.92 }), [' vec2 p_ = vec2(vW.x - uX, vW.z); float st_ = smoothstep(.46, .54, abs(fract(vW.z / 860.) - .5) * 2.); float n_ = texture2D(uN, vW.xz * .0021).r, m_ = texture2D(uN, vW.xz * .017).g, f_ = texture2D(uN, vW.xz * vec2(.09, .05)).b;',
    ' diffuseColor.rgb = mix(vec3(.050, .190, .045), vec3(.105, .300, .070), st_) * (.62 + .45 * n_ + .3 * m_ + .3 * (f_ - .4)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.24, .22, .08), smoothstep(.62, .8, n_ * .6 + m_ * .5) * smoothstep(-900., -40., vW.z) * .5);',
    ' float w_ = 6. + max(0., -vW.z) * .0028, l_ = ln(p_.y, w_) * 1.; l_ = max(l_, box(p_, uG + 330., 620., w_)); l_ = max(l_, box(p_, uG + 1050., 1980., w_)); float r_ = length(p_ - vec2(0., -1700.)); l_ = max(l_, 1. - smoothstep(13., 17., r_)); l_ = max(l_, ln(r_ - 880., w_) * step(p_.y, -1980.)); l_ = max(l_, ln(p_.y + 5200., w_ * 1.3)); float c_ = length(p_ - vec2(0., -5200.)); l_ = max(l_, ln(c_ - 1000., w_ * 1.3));',
    ' diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .9, .84) * (.75 + .35 * m_), l_ * .92);'].join('\n'), '', { uX: CX, uG: GW }, LINES)); turf.rotation.x = -Math.PI / 2; turf.receiveShadow = true; scene.add(turf);
  var tuft = (function () { var M = K.model(); for (var k = 0; k < 5; k++) { var a = k * 1.25, g = new THREE.BufferGeometry(), h = 13 + (k * 5) % 8, w = 1.7, l = 4; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-w, 0, 0, w, 0, 0, 0, h, l]), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0.3, 0, 1, 0.3, 0, 1, 0.3]), 3)); M.add(g, '#ffffff', { r: [0, a, 0], p: [Math.cos(a * 2.3) * 5, 0, Math.sin(a * 2.3) * 5], shade: function (x, y) { return 0.55 + y / 18 * 0.7; } }); } return M.geo(); })();
  var GN = K.mob ? 700 : 1300, grass = K.inst(tuft, K.mat('#ffffff', { r: 0.9, v: true, side: THREE.DoubleSide }), GN, { color: true, rec: true }), field = new THREE.Group(); scene.add(field);

  /* ---------- 관중석 ---------- */
  var bowl = new THREE.Group(); scene.add(bowl);
  var RN = 13, R0 = 3700, cheer = { value: 0 }, TT = Math.PI * 1.16;
  (function () {
    var pf = [new THREE.Vector2(R0 - 40, 0), new THREE.Vector2(R0 - 40, 150)], k; for (k = 0; k < RN; k++) { pf.push(new THREE.Vector2(R0 + k * 175, 150 + k * 125), new THREE.Vector2(R0 + k * 175 + 175, 150 + k * 125)); }
    pf.push(new THREE.Vector2(R0 + RN * 175, 150 + RN * 125 + 500)); var g = new THREE.LatheGeometry(pf, K.mob ? 40 : 64, Math.PI - TT / 2, TT), m = new THREE.Mesh(g.toNonIndexed(), K.mat('#3f62a8', { r: 0.85, side: THREE.DoubleSide, flat: true })); bowl.add(m);
    var rf = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(R0 + 900, 2650), new THREE.Vector2(R0 + 930, 2560), new THREE.Vector2(R0 + RN * 175 + 160, 2290), new THREE.Vector2(R0 + RN * 175 + 160, 2380), new THREE.Vector2(R0 + 900, 2650)], K.mob ? 40 : 64, Math.PI - TT / 2, TT).toNonIndexed(), K.mat('#c8d2de', { r: 0.7, side: THREE.DoubleSide, flat: true, env: 0.35, e: '#8fa2ba', ei: 0.35 })); bowl.add(rf);
    // 지붕 조명 줄
    var L = K.inst(K.box(150, 26, 40), floodM, 60, { to: bowl }); L.begin(); for (k = 0; k < 44; k++) { var a = -TT / 2 + TT * k / 43; L.put(Math.sin(a) * (R0 + 890), 2600, -Math.cos(a) * (R0 + 890), 1, 1, 1, 0, -a, 0); } L.end();
    // 광고판
    var ad = K.draw(1024, 64, function (x, w, h) { var c = ['#f2553d', '#ffffff', '#1f56b8', '#ffc21f'], tc = ['#ffffff', '#1f3a78', '#ffffff', '#3a2408'], t = ['너와 아케이드', 'NEOWA.KR', '선방하라', '골키퍼']; for (var q = 0; q < 4; q++) { x.fillStyle = c[q]; x.fillRect(q * 256, 0, 256, h); x.fillStyle = tc[q]; x.font = '800 38px "Pretendard Variable",Pretendard,system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t[q], q * 256 + 128, h / 2 + 2); } });
    ad.wrapS = THREE.RepeatWrapping; ad.repeat.set(-7, 1); var am = new THREE.Mesh(new THREE.CylinderGeometry(R0 - 130, R0 - 130, 130, 72, 1, true, Math.PI - TT / 2, TT), K.mat('#ffffff', { map: ad, r: 0.6, side: THREE.BackSide, e: '#ffffff', ei: 0.18 })); am.material.emissiveMap = ad; am.position.y = 68; bowl.add(am);
    // 조명탑
    [[-0.62], [0.62], [-1.35], [1.35]].forEach(function (q) { var a2 = q[0], x = Math.sin(a2) * 6900, z = -Math.cos(a2) * 6900, M = K.model(); M.add(K.cyl(50, 90, 3700, 8), '#8f9aa8', { p: [x, 1850, z] }); bowl.add(M.mesh(K.mat('#ffffff', { r: 0.6, m: 0.4, v: true }), false, false)); var p = new THREE.Mesh(K.box(1150, 620, 70), K.mat('#5a6472', { r: 0.6 })); p.position.set(x, 3850, z); p.lookAt(0, 200, 0); bowl.add(p); var Q = K.inst(K.ball(62, 8), floodM, 15, { to: p }); Q.begin(); for (var j = 0; j < 15; j++) Q.put(-440 + (j % 5) * 220, -190 + Math.floor(j / 5) * 190, 40, 1, 1, 0.5); Q.end(); var h = X.glow('#e6f0ff', 4200, 0); h.position.set(x * 0.97, 3850, z * 0.97); bowl.add(h); halos.push(h); });
  })();
  /* 전광판 */
  var scr = document.createElement('canvas'); scr.width = 512; scr.height = 224; var scx = scr.getContext('2d'), scT = new THREE.CanvasTexture(scr); scT.colorSpace = THREE.SRGBColorSpace;
  var scrM = new THREE.Mesh(new THREE.PlaneGeometry(1560, 682), new THREE.MeshBasicMaterial({ map: scT, fog: false })); scrM.position.set(0, 2190, -4300); bowl.add(scrM); var scrB = new THREE.Mesh(K.box(1680, 800, 110), K.mat('#2b3442', { r: 0.6 })); scrB.position.set(0, 2190, -4364); bowl.add(scrB);
  [-700, 700].forEach(function (x) { var l = new THREE.Mesh(K.cyl(26, 26, 900, 8), K.mat('#4a5564', { r: 0.6 })); l.position.set(x * 0.8, 2900, -4380); bowl.add(l); });
  var scrK = '', msg = '', msgT = 0;
  function screen(st) {
    var k = st.name + '|' + st.score + '|' + st.goals + '|' + msg; if (k === scrK) return; scrK = k; var x = scx; x.fillStyle = '#0a1730'; x.fillRect(0, 0, 512, 224); x.fillStyle = '#ffd166'; x.fillRect(0, 0, 512, 8); x.textAlign = 'center'; x.textBaseline = 'middle';
    if (msg) { x.fillStyle = msg === '실점' ? '#e23b3b' : '#1f7a4a'; x.fillRect(0, 8, 512, 216); x.fillStyle = '#fff'; x.font = '900 104px "Black Han Sans","Pretendard Variable",system-ui'; x.fillText(msg, 256, 122); }
    else { x.fillStyle = '#fff'; x.font = '800 52px "Pretendard Variable",system-ui'; x.fillText(st.name, 256, 62); x.fillStyle = '#ffd166'; x.font = '700 70px "Chakra Petch",system-ui'; x.fillText(A.fmt(st.score), 256, 140); x.fillStyle = '#ff9a8a'; x.font = '700 30px "Pretendard Variable",system-ui'; x.fillText('실점 ' + st.goals + ' / 3', 256, 198); }
    scT.needsUpdate = true;
  }
  /* 관중 */
  var fanG = (function () { var M = K.model(); M.add(K.cyl(34, 46, 110, 6), '#ffffff', { p: [0, 70, 0] }); M.add(K.ball(32, 7), '#ffd2ae', { p: [0, 152, 0] }); [-1, 1].forEach(function (s) { M.add(K.cyl(11, 11, 92, 4), '#ffffff', { p: [s * 50, 138, 6], r: [0, 0, s * -0.35] }); }); return M.geo(); })();
  var FN = K.mob ? 760 : 1350, fans = K.inst(fanG, K.patch(K.mat('#ffffff', { r: 0.85, v: true }), '', '', { uC_: cheer }, '', ' float ph_ = instanceMatrix[3].x * .013 + instanceMatrix[3].z * .021; transformed.y += abs(sin(uT * (5. + fract(ph_) * 3.) + ph_ * 7.)) * (6. + uC_ * 95.); if (position.y > 60. && abs(position.x) > 36.) transformed.y += (position.y - 90.) * uC_ * .9 - (1. - uC_) * 60.;'), FN, { to: bowl, color: true });
  (function () { var f = fans.material.onBeforeCompile; fans.material.onBeforeCompile = function (s) { f(s); s.vertexShader = s.vertexShader.replace('uniform float uT;', 'uniform float uT, uC_;'); };
    var C = ['#e2453a', '#ffffff', '#2f6fd0', '#ffc52e', '#f07a3a', '#ffffff', '#3aa05a'], c = new THREE.Color(), n = 0; fans.begin(); for (var r = 0; r < RN && n < FN; r++) { var per = Math.floor(FN / RN); for (var k = 0; k < per; k++) { var a = -TT / 2 * 0.98 + TT * 0.98 * (k + (r % 2) * 0.5 + (K.nz(k * 0.31, r * 0.17, 3) - 0.5) * 0.5) / per, rr = R0 + r * 175 + 95, s = (K.mob ? 1.25 : 1.05) * (0.9 + K.nz(k * 0.7, r * 0.3, 3) * 0.2); if (K.nz(k * 0.23, r * 0.41, 3) < 0.07) continue; c.set(C[Math.floor(K.nz(k * 0.137, r * 0.211, 3) * 6.99)]); if (Math.abs(Math.sin(a * 2.2)) < 0.22) c.set(r % 2 ? '#ffc52e' : '#e2453a'); fans.put(Math.sin(a) * rr, 150 + r * 125, -Math.cos(a) * rr, s, s, s, 0, -a, 0, c); n++; } } fans.end(); })();

  /* ---------- 골대 ---------- */
  var frame = null; var netT = (function () { var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d'); x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 5; x.strokeRect(0, 0, 64, 64); var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })();
  function build(st) {
    GB = st.GB; var W = st.W, x0 = st.GX0 - 16, x1 = st.GX1 + 16, yt = -st.GY0 + 18, yb = -GB, k; CX.value = W / 2; GW.value = (x1 - x0) / 2; turf.position.y = yb; bowl.position.set(W / 2, yb, -1000); K.floorY = yb;
    if (frame) { frame.traverse(function (m) { if (m.geometry) m.geometry.dispose(); }); scene.remove(frame); } frame = new THREE.Group(); scene.add(frame);
    var M = K.model(), h = yt - yb; M.add(K.cyl(13, 13, h, 18), '#ffffff', { p: [x0, yb + h / 2, 0] }); M.add(K.cyl(13, 13, h, 18), '#ffffff', { p: [x1, yb + h / 2, 0] }); M.add(K.cyl(13, 13, x1 - x0 + 26, 18), '#ffffff', { p: [W / 2, yt, 0], r: [0, 0, Math.PI / 2] }); M.add(K.ball(13, 14), '#ffffff', { p: [x0, yt, 0] }); M.add(K.ball(13, 14), '#ffffff', { p: [x1, yt, 0] }); frame.add(M.mesh(K.mat('#f6f8fb', { r: 0.28, v: true, env: 1.2 })));
    function net(pts, u, v) { var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, v], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); var m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: netT, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })); m.renderOrder = 5; frame.add(m); }
    var bz = 430; net([x0, yb, 0, x0 - 20, yb, bz, x0 - 20, yt - 60, bz, x0, yt, 0], 11, h / 38); net([x1, yb, 0, x1 + 20, yb, bz, x1 + 20, yt - 60, bz, x1, yt, 0], 11, h / 38); net([x0, yt, 0, x1, yt, 0, x1 + 20, yt - 60, bz, x0 - 20, yt - 60, bz], (x1 - x0) / 38, 11);
    grass.begin(); var c = new THREE.Color(); for (k = 0; k < GN; k++) { var z = 420 - Math.pow(K.nz(0.37, k * 0.0713, 3), 1.4) * 1500, x = W / 2 + (K.nz(k * 0.137, 0.11, 3) - 0.5) * (W * 1.15 + Math.max(0, -z) * 1.1), s = 0.55 + K.nz(k * 0.31, 0.6, 3) * 0.6; if (Math.abs(z) < 14) continue; c.setHSL(0.27 + K.nz(k * 0.17, 0.9, 3) * 0.05, 0.6, 0.26 + K.nz(k * 0.23, 0.4, 3) * 0.14); grass.put(x, yb - 1, z, s, s, s, 0, k, 0, c); } grass.end();
    sun.target.position.set(W / 2, yb + 150, -500); sun.position.copy(sun.target.position).add(sd); key = W + 'x' + GB;
  }
  var key = '';

  /* ---------- 장갑 ---------- */
  function gloveMesh() {
    var M = K.model(), k, a = '#ff8a2c', b = '#ffffff', n = '#22335c'; M.add(X.roundBox(66, 58, 24, 11, 3), a, { p: [0, 0, 0] }); M.add(X.roundBox(48, 34, 10, 5, 2), b, { p: [0, -2, 13] }); M.add(X.roundBox(36, 8, 6, 3, 1), n, { p: [0, 6, 18] }); M.add(X.roundBox(36, 8, 6, 3, 1), n, { p: [0, -9, 18] });
    var cap = new THREE.CapsuleGeometry(8.6, 34, 6, 12); for (k = 0; k < 4; k++) { var fx = -25 + k * 16.7, h = [0, 8, 6, -5][k]; M.add(cap, a, { p: [fx * 1.12, 47 + h, 0], r: [0.06, 0, -(k - 1.5) * 0.10] }); M.add(X.roundBox(9, 25, 5, 2.4, 1), b, { p: [fx * 1.13, 46 + h, 8.4], r: [0.06, 0, -(k - 1.5) * 0.10] }); }
    M.add(new THREE.CapsuleGeometry(10, 27, 6, 12), a, { p: [40, 4, 3], r: [0, 0, -0.85] }); M.add(X.roundBox(9, 20, 5, 2.4, 1), b, { p: [42, 6, 12], r: [0, 0, -0.85] });
    M.add(K.cyl(27, 31, 26, 20), n, { p: [0, -38, 0], s: [1, 1, 0.62] }); M.add(K.cyl(28.4, 29.4, 7, 20), '#ffd166', { p: [0, -34, 0], s: [1, 1, 0.64] }); var m = M.mesh(K.mat('#ffffff', { r: 0.55, v: true })); return m;
  }
  var GL = [-1, 1].map(function (s) { var g = new THREE.Group(), m = gloveMesh(); m.scale.x = -s; m.material.side = THREE.DoubleSide; g.add(m); scene.add(g); return g; });
  var armM = K.patch(K.mat('#2a4f9e', { r: 0.85, bump: 0 }), ' float fo_ = sin(vP_ * 46. + sin(vP_ * 13.) * 2.2) * .5 + .5; diffuseColor.rgb *= .8 + .28 * fo_ * smoothstep(1., .75, vP_); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.9), step(.80, vP_) * step(vP_, .84)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.9, .42, .08), step(.86, vP_) * step(vP_, .885));', '', {}, 'varying float vP_;', 'vP_ = position.y + .5;');
  (function () { var f = armM.onBeforeCompile; armM.onBeforeCompile = function (s) { f(s); s.vertexShader = s.vertexShader.replace('uniform float uT;', 'uniform float uT; varying float vP_;'); }; })();
  var AR = [0, 1].map(function () { var m = new THREE.Mesh(new THREE.CylinderGeometry(21, 31, 1, 20, 6), armM); m.castShadow = true; scene.add(m); return m; }), up = new THREE.Vector3(0, 1, 0), v0 = new THREE.Vector3();

  /* ---------- 공 ---------- */
  var ballT = (function () {
    var p = (1 + Math.sqrt(5)) / 2, V = [], F = [], a, b, l = Math.hypot(1, p); [[0, 1, p], [0, 1, -p], [0, -1, p], [0, -1, -p]].forEach(function (q) { V.push([q[0] / l, q[1] / l, q[2] / l], [q[1] / l, q[2] / l, q[0] / l], [q[2] / l, q[0] / l, q[1] / l]); });
    var q2 = 1 / p, l2 = Math.sqrt(3); [[1, 1, 1], [1, 1, -1], [1, -1, 1], [1, -1, -1], [-1, 1, 1], [-1, 1, -1], [-1, -1, 1], [-1, -1, -1], [0, q2, p], [0, q2, -p], [0, -q2, p], [0, -q2, -p], [q2, p, 0], [q2, -p, 0], [-q2, p, 0], [-q2, -p, 0], [p, 0, q2], [p, 0, -q2], [-p, 0, q2], [-p, 0, -q2]].forEach(function (r) { F.push([r[0] / l2, r[1] / l2, r[2] / l2]); });
    return K.tex(K.mob ? 192 : 320, K.mob ? 96 : 160, function (u, v, o) {
      var t = v * Math.PI, f = u * 6.28318, x = Math.sin(t) * Math.cos(f), y = Math.cos(t), z = Math.sin(t) * Math.sin(f), m = -1, m1 = -1, m2 = -1, k, d; for (k = 0; k < 12; k++) { d = x * V[k][0] + y * V[k][1] + z * V[k][2]; if (d > m) m = d; } for (k = 0; k < 20; k++) { d = x * F[k][0] + y * F[k][1] + z * F[k][2]; if (d > m1) { m2 = m1; m1 = d; } else if (d > m2) m2 = d; }
      var pent = m > 0.945, seam = !pent && (m1 - m2 < 0.018) || Math.abs(m - 0.945) < 0.006, g = 238 + (K.nz(u * 2, v * 2, 1) - 0.5) * 30; if (pent) { o[0] = 34; o[1] = 40; o[2] = 58; } else { o[0] = g; o[1] = g; o[2] = g + 4; } if (seam) { o[0] = o[1] = 120; o[2] = 128; }
    });
  })();
  var ballM = K.mat('#ffffff', { map: ballT, r: 0.34, env: 1.1 }), goldM = K.mat('#ffd25a', { map: ballT, r: 0.22, m: 0.75, env: 2, e: '#ff9a10', ei: 0.25 }), BL = []; for (i = 0; i < 6; i++) { var bm = new THREE.Mesh(new THREE.SphereGeometry(1, 30, 20), ballM); bm.castShadow = true; bm.visible = false; scene.add(bm); BL.push(bm); }
  var bn = 0, qx = new THREE.Quaternion(); function ball(x, y, z, r, gold, rx, ry) { if (bn >= 6) return; var b = BL[bn++]; b.visible = true; b.material = gold ? goldM : ballM; b.position.set(x, y, z); b.scale.setScalar(r); b.rotation.set(rx, ry || 0, 0); }
  function path(b, k, o) { // 게임의 t(0~1) → 날아오는 공의 자리
    var W = S.W, tx = b.fake ? A.lerp(b.fx, b.tx, Math.max(0, (k - 0.35) / 0.65)) : b.tx, s = Math.sin(k * Math.PI); o.x = A.lerp(W / 2 + b.so, tx, k) + s * b.curve * 1.7; o.y = A.lerp(-GB + 28, -b.ty, k) + s * (b.kind === 'lob' ? 640 : b.kind === 'power' ? 40 : 120); o.z = SPOT * (1 - k); return o;
  }

  /* ---------- 키커 ---------- */
  var KIT = [['#e2453a', '#ffffff', '#c22f28'], ['#2f9e5a', '#ffd23f', '#1f7a44'], ['#7a4bd0', '#ffffff', '#5a32a8'], ['#f0a020', '#22335c', '#d0801a'], ['#1c1f2a', '#ffd23f', '#e2b52e']];
  function kicker() {
    var g = new THREE.Group(), P = {}, skin = K.mat('#e8b088', { r: 0.7 }), shirt = K.mat('#e2453a', { r: 0.75 }), shorts = K.mat('#ffffff', { r: 0.75 }), sock = K.mat('#c22f28', { r: 0.75 }), hair = K.mat('#3a2418', { r: 0.9 }), boot = K.mat('#20242e', { r: 0.4 });
    function add(p, ge, m, x, y, z, sx, sy, sz) { var h = new THREE.Mesh(ge, m); h.position.set(x, y, z); if (sx) h.scale.set(sx, sy, sz); h.castShadow = true; p.add(h); return h; }
    P.body = new THREE.Group(); P.body.position.y = 170; g.add(P.body); add(P.body, new THREE.CapsuleGeometry(33, 62, 6, 14), shirt, 0, 62, 0, 1, 1, 0.72); add(P.body, new THREE.CapsuleGeometry(31, 14, 5, 12), shorts, 0, 8, 0, 1, 1, 0.78); add(P.body, K.cyl(12, 13, 20, 10), skin, 0, 122, 0); add(P.body, K.ball(27, 18), skin, 0, 152, 0, 0.94, 1.08, 1); add(P.body, new THREE.SphereGeometry(29, 18, 12, 0, 6.2832, 0, 1.45), hair, 0, 156, -3, 0.98, 1.1, 1.02);
    [-1, 1].forEach(function (s) { add(P.body, K.ball(3.4, 8), boot, s * 10, 154, 25); var a = P[s < 0 ? 'al' : 'ar'] = new THREE.Group(); a.position.set(s * 38, 100, 0); P.body.add(a); add(a, new THREE.CapsuleGeometry(11, 32, 5, 10), shirt, s * 4, -18, 0); add(a, new THREE.CapsuleGeometry(8.5, 36, 5, 10), skin, s * 8, -58, 6); var l = P[s < 0 ? 'll' : 'lr'] = new THREE.Group(); l.position.set(s * 17, 168, 0); g.add(l); add(l, new THREE.CapsuleGeometry(17, 38, 5, 12), shorts, 0, -22, 0); var kn = P[s < 0 ? 'kl' : 'kr'] = new THREE.Group(); kn.position.set(0, -78, 0); l.add(kn); add(l, new THREE.CapsuleGeometry(13, 24, 5, 10), skin, 0, -62, 0); add(kn, new THREE.CapsuleGeometry(12.5, 46, 5, 10), sock, 0, -36, 0); add(kn, X.roundBox(24, 18, 46, 7, 1), boot, 0, -82, 9); });
    g.scale.setScalar(1.02); scene.add(g); return { g: g, P: P, shirt: shirt, shorts: shorts, sock: sock, b: null, run: 0, t: 9, kt: 9 };
  }
  var KK = [kicker(), kicker()];
  function pose(k, ph, amp, kick) { var P = k.P, s = Math.sin(ph); P.ll.rotation.x = s * amp; P.lr.rotation.x = -s * amp; P.kl.rotation.x = Math.max(0, -Math.cos(ph)) * amp * 1.4; P.kr.rotation.x = Math.max(0, Math.cos(ph)) * amp * 1.4; P.al.rotation.x = -s * amp * 0.9; P.ar.rotation.x = s * amp * 0.9; P.al.rotation.z = -0.25; P.ar.rotation.z = 0.25; P.body.rotation.x = amp * 0.22; if (kick > 0) { P.lr.rotation.x = -1.5 * Math.sin(kick * Math.PI * 0.5) ; P.kr.rotation.x = 0.15; P.ll.rotation.x = 0.3; P.kl.rotation.x = 0.2; P.al.rotation.x = -1.1; P.al.rotation.z = -0.9; P.ar.rotation.z = 0.8; P.body.rotation.x = -0.12; } }

  /* ---------- 사건 ---------- */
  function rnd(a, b) { return a + Math.random() * (b - a); }
  var held = 0, heldG = false, outs = [], pass = [], grip = 0, hop = 0, eyeK = 0, celeb = 0, conf = 0, kickZ = 0; K.chunkMat = new THREE.MeshStandardMaterial({ roughness: 0.7, flatShading: true, side: THREE.DoubleSide }); K.chunkGeo = K.box(1.3, 1.3, 0.2);
  function rain(n, st) { var cs = ['#ffd23f', '#ff5a4a', '#4aa8ff', '#7ae07a', '#ffffff']; for (var k = 0; k < n; k++) K.chunk({ x: rnd(-60, S.W + 60), y: rnd(0, 260), z: rnd(-900, -80), vx: rnd(-80, 80), vy: rnd(-200, 60), vz: rnd(-40, 60), s: rnd(6, 11), c: cs[k % 5], t: rnd(2, 3.4), g: 130, b: 0.05 }); }
  function handle(e, st) {
    var x = e.x, y = -e.y;
    if (e.t === 'reset') { K.clearFx(); outs.length = pass.length = 0; held = celeb = conf = 0; msg = ''; return; }
    if (e.t === 'kick') { K.burst(8, function () { return { x: S.W / 2 + e.x + rnd(-20, 20), y: -GB + 12, z: SPOT + rnd(-20, 30), vx: rnd(-120, 120), vy: rnd(60, 260), vz: rnd(-40, 200), s: rnd(30, 60), e: 100, t: rnd(0.3, 0.6), c: '#7fae5a', k: 1, add: 0, a: 0.8, g: 300, d: 2 }; }); if (e.kind === 'power') { K.puff({ x: S.W / 2 + e.x, y: -GB + 40, z: SPOT + 20, s: 120, e: 620, t: 0.4, c: '#ffb060', k: 2, a: 1 }); K.flash('#ffd0a0', 0.14); } return; }
    if (e.t === 'save') {
      cheer.value = 1; msg = e.gold ? '황금 선방' : '선방'; msgT = 1.1; grip = 1; hop = 1; var c1 = e.gold ? '#ffd23f' : '#ffffff';
      K.puff({ x: x, y: y, z: 40, s: 80, e: e.perf ? 420 : 280, t: 0.42, c: c1, k: 2, a: 1 }); K.puff({ x: x, y: y, z: 46, s: 240, e: 40, t: 0.24, c: '#fff4d8', m: 1.3 }); K.burst(e.perf ? 12 : 7, function () { return { x: x, y: y, z: 40, vx: rnd(-420, 420), vy: rnd(-300, 460), vz: rnd(-60, 160), s: rnd(12, 24), e: 2, t: rnd(0.3, 0.6), c: e.gold ? '#ffd23f' : '#fff0c8', m: 1.3, g: 500, d: 2 }; });
      if (e.perf) { held = 0.5; heldG = e.gold; K.puff({ x: x, y: y, z: 60, s: 320, e: 60, t: 0.4, c: '#ffe9a8', k: 3, m: 1.6, r: 0.3, rv: 1.6 }); } else outs.push({ x: x, y: y, z: -20, vx: e.dx * 7 + rnd(-120, 120), vy: rnd(260, 520) - e.dy * 3, vz: rnd(-1100, -700), g: e.gold, t: 0, a: 0 });
      if (e.gold) for (var k = 0; k < 24; k++) K.chunk({ x: x, y: y, z: 10, vx: rnd(-420, 420), vy: rnd(120, 720), vz: rnd(-300, 160), s: rnd(5, 9), c: k % 2 ? '#ffd23f' : '#fff0b0', t: rnd(0.9, 1.6), g: 900 }); return;
    }
    if (e.t === 'goal') { msg = '실점'; msgT = 1.3; pass.push({ x: x, y: y, z: 0, g: e.gold, a: 0 }); eyeK = 1; K.punch(0.12); return; }
    if (e.t === 'big') { K.puff({ x: x, y: y, z: 30, s: 60, e: 560, t: 0.55, c: '#ffb84a', k: 2, a: 1 }); return; }
    if (e.t === 'clear') { cheer.value = 1.4; celeb = 1.6; msg = '통과!'; msgT = 2; rain(60); return; }
    if (e.t === 'champ') { cheer.value = 1.8; celeb = 3.4; msg = '우승!'; msgT = 3.4; conf = 3; rain(90); K.flash('#fff0c0', 0.3); return; }
    if (e.t === 'lose') { msg = '경기 종료'; msgT = 3; }
  }
  /* ---------- 매 프레임 ---------- */
  var o = {}, gx = 270, gy = 480, fade = 0, lastR = 0;
  function update(st, dt, sh) {
    if (key !== st.W + 'x' + st.GB) build(st); while (st.ev.length) handle(st.ev.shift(), st);
    K.step(dt); var t = K.time, W = st.W, k, b, g = st.glove; bn = 0; BL.forEach(function (m) { m.visible = false; });
    if (st.round !== lastR) { lastR = st.round; fade = curT < 0 ? 0 : 0.9; } if (fade > 0) { fade -= dt; K.grade.fade = Math.min(1, Math.abs(fade - 0.45) / 0.45 + 0.05); if (fade < 0.45) tod(st.round); if (fade <= 0) K.grade.fade = 1; } else tod(st.round);
    cheer.value += ((st.streak >= 3 ? 0.22 : 0) + (celeb > 0 ? 0.9 : 0) - cheer.value) * Math.min(1, dt * 1.6); celeb = Math.max(0, celeb - dt); if (msgT > 0) { msgT -= dt; if (msgT <= 0) msg = ''; } screen(st);
    if (conf > 0) { conf -= dt; if (Math.random() < dt * 5) { var fx = W / 2 + rnd(-700, 700), fy = rnd(300, 1100), fc = ['#ffd23f', '#ff6a5a', '#6ab8ff', '#8fe87a'][Math.floor(rnd(0, 4))]; K.burst(22, function () { var a = rnd(0, 6.28), v = rnd(200, 620); return { x: fx, y: fy, z: -3000, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 0, s: rnd(60, 100), e: 10, t: rnd(0.8, 1.4), c: fc, m: 1.6, g: 260, d: 1.4 }; }); A.sfx('boom', 1.3); } rain(1); }
    // 장갑
    gx += (g.x - gx) * Math.min(1, dt * 40); gy += (g.y - gy) * Math.min(1, dt * 40); held = Math.max(0, held - dt); grip += ((held > 0 ? 1 : 0) - grip) * Math.min(1, dt * 12); hop *= Math.exp(-dt * 9); var gs = st.gs, near = 0; for (k = 0; k < st.balls.length; k++) if (st.balls[k].wind <= 0 && st.balls[k].t > 0.72) near = Math.max(near, (st.balls[k].t - 0.72) / 0.28);
    for (k = 0; k < 2; k++) { var s = k ? 1 : -1, m = GL[k], sp = (47 - grip * 10 - near * 3) * gs, bob = Math.sin(t * 3 + k * 1.4) * 3; m.position.set(gx + s * sp, -gy - 8 + bob + hop * 10, 14 - hop * 60 + (grip > 0.1 ? 10 : 0)); m.scale.setScalar(1.02 * gs); m.rotation.set(-0.12 - near * 0.1 + Math.max(-0.4, Math.min(0.4, g.vy * -0.00025)), s * (0.12 + grip * 0.55), Math.max(-0.5, Math.min(0.5, -g.vx * 0.00035)) - s * (0.10 + grip * 0.12));
      var ax = gx * 0.3 + W * 0.35 + s * 118, ay = -GB + (st.W > st.H ? 10 : 44), az = 640, bx = m.position.x + Math.sin(m.rotation.z) * 40 * gs, by = m.position.y - 44 * gs, bz = m.position.z + 6; v0.set(bx - ax, by - ay, bz - az); var l = v0.length(); AR[k].position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2); AR[k].quaternion.setFromUnitVectors(up, v0.divideScalar(l)); AR[k].scale.set(gs, l, gs * 0.8); }
    if (held > 0) ball(gx, -gy + 14, 44 * gs, 32, heldG, -0.4 + t, 0);
    // 공과 키커
    var used = 0; for (k = 0; k < st.balls.length; k++) {
      b = st.balls[k]; var kk = b._k == null ? (b._k = (kickZ++) % 2) : b._k, kr = KK[kk]; if (kr.b !== b) { kr.b = b; kr.kt = 0; var c = KIT[Math.min(4, st.round)]; kr.shirt.color.set(c[0]); kr.shorts.color.set(c[1]); kr.sock.color.set(c[2]); }
      if (b.wind > 0) ball(W / 2 + b.so, -GB + 28, SPOT, 30, b.gold, 0.5, k); else { path(b, Math.min(1, b.t), o); b._a = (b._a || 0) - dt * (b.kind === 'power' ? 26 : 13); ball(o.x, o.y, o.z, 32, b.gold, b._a, b.curve ? t * 9 : 0.4);
        if (b.kind === 'power') K.puff({ x: o.x + rnd(-8, 8), y: o.y + rnd(-8, 8), z: o.z - 14, vz: -220, vy: 30, s: 84, e: 16, t: 0.34, c: Math.random() < 0.6 ? '#ff7a1c' : '#ffc040', m: 1.1, k: 1, add: 0.8, a: 0.8 }); else if (b.gold) K.puff({ x: o.x + rnd(-24, 24), y: o.y + rnd(-24, 24), z: o.z - 20, s: 40, e: 6, t: 0.5, c: '#ffd84a', m: 1.4, k: 3 }); else if (b.curve || b.t > 0.02) K.puff({ x: o.x, y: o.y, z: o.z - 30, s: 46, e: 12, t: 0.26, c: b.curve ? '#a8e0ff' : '#ffffff', a: b.curve ? 0.55 : 0.28 }); }
    }
    for (k = 0; k < 2; k++) { var q = KK[k]; b = q.b; var on = b && (b.wind > 0 || (q.kt < 2.2)); q.g.visible = !!on || (k === 0 && !KK[1].g.visible) || st.state === 'ready' && k === 0; if (b && b.wind > 0) { var u = Math.min(1, 1 - b.wind / 0.5), pz = SPOT - 60 - (1 - u) * 470; q.g.position.set(W / 2 + b.so - 34 - (1 - u) * 130, -GB + (u > 0 ? Math.abs(Math.sin(u * 9)) * 12 : 0), pz); q.g.rotation.y = 0.28 * (1 - u); if (u > 0) pose(q, u * 9.4, 0.95, 0); else pose(q, t * 5, 0.14, 0); q.kt = 0; } else { q.kt += dt; if (!b) { q.g.position.set(W / 2 - 60, -GB, SPOT - 420); q.g.rotation.y = 0; } pose(q, t * 4, 0.10, q.kt < 0.5 ? Math.max(0.01, 1 - q.kt * 1.4) : 0); } }
    if (st.state === 'ready' || (st.state === 'playing' && !st.balls.length)) ball(W / 2, -GB + 28, SPOT, 30, false, 0.5, 0);
    for (k = outs.length - 1; k >= 0; k--) { b = outs[k]; b.t += dt; b.vy -= 1500 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.a -= dt * 14; if (b.y < -GB + 32) { b.y = -GB + 32; b.vy *= -0.55; b.vx *= 0.7; b.vz *= 0.7; } if (b.t > 1.5) outs.splice(k, 1); else ball(b.x, b.y, b.z, 32, b.g, b.a, 0); }
    for (k = pass.length - 1; k >= 0; k--) { b = pass[k]; b.z += 2300 * dt; b.y -= 160 * dt; b.a -= dt * 18; if (b.z > 760) pass.splice(k, 1); else ball(b.x, b.y, b.z, 32, b.g, b.a, 0); }
    // 눈 위치: 장갑을 조금 따라감
    eyeK *= Math.exp(-dt * 4); var D = st.H * (W > st.H ? 1.02 : 0.94); cam.setEye(W / 2 + (gx - W / 2) * 0.30 + Math.sin(t * 0.7) * 6, st.H * (W > st.H ? 0.46 : 0.455) + (gy - (st.GY0 + st.GY1) / 2) * 0.16 + Math.sin(t * 1.1) * 4 + eyeK * 26, D); cam.near = 30; cam.fitPlane(W, st.H, sh ? sh[0] : 0, sh ? sh[1] : 0);
  }
  tod(0);
  return { camera: cam, update: update, render: function () { K.render(cam); }, lighter: K.lighter, warm: K.warm(cam, function (on) { if (on) update(A.G3D.state(), 0.001, null); }) };
});
