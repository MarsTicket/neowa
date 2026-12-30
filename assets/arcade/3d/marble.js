/* 구슬 사슬 3D 장면: 햇살 드는 정원. 규칙은 docs/tools/games/marble.js, 도구는 3d/kit.js
   - 좌표: x = 판의 x, z = 판의 y, y = 위. 카메라가 비스듬해서 map(판→화면)과 pick(화면→판)을 씁니다.
   - 돌길은 K.sweep으로 길 모양을 따라 만들고, 화면 크기가 바뀌면(size) 다시 만듭니다. */
Arcade.G3D.define('marble', function (X) {
  'use strict';
  var THREE = X.THREE, A = Arcade, scene = X.scene, K = A.G3D.kit(X, { exposure: 1.0 }), S = X.S, i;
  K.grade.vig = 0.34; K.grade.bloom = 0.42; K.grade.th = 1.05; K.grade.sat = 1.12;
  var cam = new THREE.PerspectiveCamera(30, 1, 60, 6000), SUN = [-0.62, 1, -0.42];
  scene.background = new THREE.Color('#7fa65a');
  K.env({ top: '#8fbdf2', mid: '#fff0d6', low: '#4f6b33', i: 0.62, lights: [[-18, 26, -14, 14, 10, '#fff6e0', 16], [20, 14, 12, 8, 14, '#cfe6ff', 3]] });
  var sun = null;

  /* 나뭇잎 사이로 드는 햇살 얼룩 */
  var DAP = ' float dp_ = smoothstep(.40, .58, texture2D(uN, vW.xz * .00105 + vec2(uT * .0042, uT * .0026)).r); diffuseColor.rgb *= mix(.58, 1.1, dp_);';
  var grassM = K.patch(K.mat('#ffffff', { r: 0.95 }), ' vec2 g_ = vW.xz, r_ = mat2(.8, .6, -.6, .8) * g_; float a_ = texture2D(uN, r_ * .0013).r, b_ = texture2D(uN, r_ * .0071 + .3).g, c_ = texture2D(uN, vec2(g_.x * .031, g_.y * .017) + b_ * .1).b; diffuseColor.rgb = mix(vec3(.075, .185, .040), vec3(.23, .37, .085), clamp(a_ * .9 + (b_ - .5) * .9 + (c_ - .5) * .5, 0., 1.));' + DAP);
  var lawn = new THREE.Mesh(new THREE.PlaneGeometry(4200, 4200), grassM); lawn.rotation.x = -Math.PI / 2; lawn.position.y = -14; lawn.receiveShadow = true; scene.add(lawn);
  var stoneM = K.patch(K.mat('#ffffff', { r: 0.62, v: true }), ' float s_ = texture2D(uN, vW.xz * .010 + vW.y * .01).r, t_ = texture2D(uN, vW.xz * .055).g, v_ = texture2D(uN, vW.xz * .0042).b; diffuseColor.rgb *= .74 + .34 * s_ + .18 * t_; diffuseColor.rgb *= 1. - .30 * smoothstep(.60, .74, v_);' + DAP);
  /* 길 바닥: 얇은 물이 샘 쪽으로 흐름 */
  var FLOW = { value: 0 }, HEAT = { value: 0 };
  var pathM = K.patch(K.mat('#ffffff', { r: 0.42, v: true }), ' float s_ = texture2D(uN, vW.xz * .010).r, t_ = texture2D(uN, vW.xz * .055).g; diffuseColor.rgb *= .76 + .34 * s_ + .16 * t_;' + DAP, '', {});

  var board = null;
  function shape(st) {
    if (board) { board.traverse(function (m) { if (m.geometry) m.geometry.dispose(); }); scene.remove(board); }
    board = new THREE.Group(); scene.add(board);
    var R = st.R, SP = st.SP, cx = st.cx, cy = st.cy, W = S.W, H = S.H, P = st.path, pts = [], k;
    for (k = 0; k < P.length; k += (k > 39 ? 2 : 6)) pts.push({ x: P[k].x, y: 0, z: P[k].y });
    pts.unshift({ x: P[0].x - 260, y: 0, z: P[0].y });
    var h = R * 1.36, rim = '#e9dcc0', rs = '#b9a684', fl = '#5d6b78', fd = '#3d4a57';
    var prof = [[-h, -13, rs], [-h, 9, rim], [-h + 1.6, 11.5, rim], [-R - 3.2, 11.5, rim], [-R - 1.4, 8.6, rs], [-R * 0.86, 0.8, fd], [-R * 0.5, -1.6, fl], [0, -2.4, fl]];
    for (k = 6; k >= 0; k--) prof.push([-prof[k][0], prof[k][1], prof[k][2]]);
    var ch = new THREE.Mesh(K.sweep(pts, prof), pathM); ch.receiveShadow = true; ch.castShadow = true; board.add(ch);
    // 둥근 돌 테라스와 바깥 턱돌
    var R0 = cy - P[0].y, M = K.model(); M.add(K.cyl(R0 + h + 4, R0 + h + 12, 11, 64), '#c9b792', { p: [cx, -8.6, cy] });
    var ns = 46; for (k = 0; k < ns; k++) { var a = k / ns * 6.2832; if (Math.abs(a - Math.PI * 1.25) < 0.62) continue; var sh = 0.86 + K.nz(k * 0.13, 0.3) * 0.3; M.add(X.roundBox((R0 + h + 13) * 6.2832 / ns - 3, 19, 15, 3.4, 1), new THREE.Color('#d8c7a2').multiplyScalar(sh), { p: [cx + Math.cos(a) * (R0 + h + 13), -6, cy + Math.sin(a) * (R0 + h + 13)], r: [Math.PI / 2, 0, a - Math.PI / 2], o: 'YXZ' }); }
    // 샘 둘레
    M.add(new THREE.TorusGeometry(st.pr + 5, 6, 10, 48), '#efe2c6', { p: [cx, 6, cy], r: [Math.PI / 2, 0, 0] });
    // 돌문: 구슬이 굴러 들어오는 곳
    var gx = W * 0.055, gz = P[0].y; [-1, 1].forEach(function (s) { M.add(X.roundBox(26, 62, 17, 3, 1), '#d9c9a6', { p: [gx, 17, gz + s * (h + 9)] }); M.add(X.roundBox(32, 9, 23, 2, 1), '#efe2c6', { p: [gx, 49, gz + s * (h + 9)] }); });
    for (k = 0; k < 9; k++) { var q = k / 8 * Math.PI; M.add(X.roundBox(26, 15, 15, 2.5, 1), k === 4 ? '#f4e8cc' : k % 2 ? '#d2c19b' : '#e2d3b0', { p: [gx, 52 + Math.sin(q) * (h + 9), gz + Math.cos(q) * (h + 9)], r: [-q, 0, 0] }); }
    var st1 = new THREE.Mesh(M.geo(), stoneM); st1.castShadow = st1.receiveShadow = true; board.add(st1);
    // 디딤돌, 자갈
    var M2 = K.model(), sz = cy + R0 + h + 60;
    for (k = 0; k < 7; k++) M2.add(K.cyl(30 + (k * 7) % 9, 34 + (k * 5) % 9, 9, 9), new THREE.Color('#bdb19a').multiplyScalar(0.85 + (k % 3) * 0.09), { p: [cx + Math.sin(k * 1.7) * 26 + (k - 3) * 3, -12, sz + k * 62], r: [0, k * 1.3, 0], s: [1.15, 1, 0.82] });
    for (k = 0; k < 60; k++) { var aa = k * 2.399, rr = R0 + h + 32 + K.nz(k * 0.31, 0.7) * 46; M2.add(K.rock(3 + K.nz(k * 0.17, 0.2) * 7, 0, 0.3, k), new THREE.Color('#a99c86').multiplyScalar(0.75 + K.nz(k * 0.21, 0.5) * 0.5), { p: [cx + Math.cos(aa) * rr, -12, cy + Math.sin(aa) * rr], s: [1.2, 0.7, 1] }); }
    var st2 = new THREE.Mesh(M2.geo(), stoneM); st2.castShadow = st2.receiveShadow = true; board.add(st2);
    plants(st, R0 + h + 26);
    pool.position.set(cx, -1, cy); pool.scale.setScalar(st.pr); gun.position.set(cx, 0, cy); gun.scale.setScalar(R / 21);
    // 해와 그림자 범위
    if (!sun) sun = K.sun({ dir: SUN, at: [cx, 0, cy + 60], r: Math.max(W, 560) * 0.62, rt: 420, color: '#ffe9c4', i: 3.6, d: 1100, soft: 3, nb: 1.2, bias: -0.0005 });
    else { sun.target.position.set(cx, 0, cy + 60); sun.position.copy(sun.target.position).add(new THREE.Vector3().fromArray(SUN).normalize().multiplyScalar(1100)); }
    fit(st);
  }
  /* 카메라: 판이 가로로 꽉 차고 샘이 화면 위에서 43%쯤에 오게 */
  var base = new THREE.Vector3(), look = new THREE.Vector3(), tilt = 0;
  function fit(st) {
    var W = S.W, H = S.H, land = W >= H; cam.aspect = W / H; tilt = land ? 0.44 : 0.50; cam.fov = 30; cam.updateProjectionMatrix();
    var tv = Math.tan(cam.fov * Math.PI / 360), D = land ? (H * 0.5 * 0.99) / tv : (W * 0.5 * 1.06) / (tv * cam.aspect);
    look.set(st.cx, 0, land ? st.cy + H * 0.05 : st.cy + H * 0.085); base.set(look.x, Math.cos(tilt) * D, look.z + Math.sin(tilt) * D); cam.position.copy(base); cam.lookAt(look); cam.updateMatrixWorld(true);
  }

  /* ---------- 풀, 꽃, 나비 ---------- */
  var LEAF = ' float sw_ = position.y * position.y * .010; vec3 ip_ = instanceMatrix[3].xyz; transformed.x += sin(uT * 1.6 + ip_.x * .02 + ip_.z * .013) * sw_; transformed.z += cos(uT * 1.2 + ip_.x * .017) * sw_ * .5;';
  var tuft = (function () { var M = K.model(); for (var k = 0; k < 7; k++) { var a = k * 0.9, g = new THREE.BufferGeometry(), h = 17 + (k * 5) % 9, w = 2.1, l = 4 + (k * 3) % 6; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-w, 0, 0, w, 0, 0, w * 0.6, h * 0.6, l * 0.4, -w, 0, 0, w * 0.6, h * 0.6, l * 0.4, -w * 0.6, h * 0.6, l * 0.4, -w * 0.6, h * 0.6, l * 0.4, w * 0.6, h * 0.6, l * 0.4, 0, h, l]), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0.3, 0, 1, 0.3, 0, 1, 0.2, 0, 1, 0.3, 0, 1, 0.2, 0, 1, 0.2, 0, 1, 0.2, 0, 1, 0.2, 0, 1, 0.1]), 3)); M.add(g, '#ffffff', { r: [0, a, 0], p: [Math.cos(a * 2.3) * 4, 0, Math.sin(a * 2.3) * 4], shade: function (x, y) { return 0.5 + y / 26 * 0.8; } }); } return M.geo(); })();
  var GN = K.mob ? 420 : 760, grass = K.inst(tuft, K.patch(K.mat('#ffffff', { r: 0.8, v: true, side: THREE.DoubleSide }), DAP, '', {}, '', LEAF), GN, { color: true, rec: true });
  var petalG = (function () { var M = K.model(), k; for (k = 0; k < 6; k++) M.add(K.ball(4, 8), '#ffffff', { p: [Math.cos(k * 1.047) * 4.6, 21, Math.sin(k * 1.047) * 4.6], s: [1.05, 0.32, 0.72], r: [0, -k * 1.047, 0.25], o: 'YXZ' }); return M.geo(); })();
  var stemG = (function () { var M = K.model(); M.add(K.cyl(0.8, 1, 21, 5), '#4d8a2c', { p: [0, 10, 0] }); M.add(K.ball(3, 8), '#ffd23f', { p: [0, 22.4, 0], s: [1, 0.7, 1] }); M.add(K.ball(4, 6), '#5c9c34', { p: [4, 8, 0], s: [1.2, 0.25, 0.5], r: [0, 0, 0.5] }); return M.geo(); })();
  var FN = K.mob ? 60 : 96, petals = K.inst(petalG, K.patch(K.mat('#ffffff', { r: 0.7, v: true }), DAP, '', {}, '', LEAF), FN, { color: true, cast: true }), stems = K.inst(stemG, K.patch(K.mat('#ffffff', { r: 0.7, v: true }), DAP, '', {}, '', LEAF), FN, {});
  var hedgeG = K.rock(40, 2, 0.34, 3), hedge = K.inst(hedgeG, K.patch(K.mat('#ffffff', { r: 0.95, flat: true }), ' float h_ = texture2D(uN, vW.xz * .02 + vW.y * .013).g; diffuseColor.rgb *= .6 + .9 * h_;' + DAP), 40, { color: true, cast: true, rec: true });
  function plants(st, rad) {
    var W = S.W, H = S.H, k, c = new THREE.Color(), n = 0, x, z, d, s; grass.begin();
    for (k = 0; k < GN * 6 && n < GN; k++) { x = -120 + K.nz(k * 0.137, 0.11, 3) * (W + 240); z = -150 + K.nz(0.37, k * 0.0713, 3) * (H + 330); d = Math.hypot(x - st.cx, z - st.cy); if (d < rad || (Math.abs(z - st.path[0].y) < st.R * 1.9 && x < st.cx)) continue; if (Math.abs(x - st.cx) < 62 && z > st.cy) continue; s = 0.7 + K.nz(k * 0.31, 0.6) * 0.9; c.setHSL(0.225 + K.nz(k * 0.17, 0.9) * 0.07, 0.58, 0.44 + K.nz(k * 0.23, 0.4) * 0.2); grass.put(x, -14, z, s, s, s, 0, k, 0, c); n++; }
    grass.end();
    var cols = ['#ff7fa6', '#ffffff', '#ffc93f', '#b58cff', '#ff7a5c', '#ffffff'], spots = [[W * 0.07, st.cy + rad * 0.98], [W * 0.93, st.cy + rad * 0.98], [W * 0.95, st.cy - rad * 0.92], [W * 0.05, H * 0.99], [W * 0.96, H * 0.97], [W * 0.80, st.cy - rad * 1.12]];
    petals.begin(); stems.begin();
    for (k = 0; k < FN; k++) { var sp = spots[k % spots.length], a = k * 2.4, r = 10 + (k % 7) * 9; x = sp[0] + Math.cos(a) * r * 1.3; z = sp[1] + Math.sin(a) * r; if (Math.hypot(x - st.cx, z - st.cy) < rad + 4) continue; s = 0.85 + (k % 5) * 0.12; petals.put(x, -14, z, s, s, s, 0, a, 0, cols[(k % spots.length + (k % 11 === 0 ? 3 : 0)) % cols.length]); stems.put(x, -14, z, s, s, s, 0, a, 0); }
    petals.end(); stems.end();
    hedge.begin(); var top = st.cy - (st.cy - st.path[0].y) - 150; for (k = 0; k < 22; k++) { c.setHSL(0.27 + (k % 4) * 0.012, 0.5, 0.20 + (k % 3) * 0.035); hedge.put(-160 + k * (W + 320) / 21, 2 + (k % 2) * 7, top - (k % 3) * 15, 1.2, 1.1, 1, 0, k, 0, c); } hedge.end();
  }
  var wingG = (function () { var s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(4, 9, 14, 11, 13, 3); s.bezierCurveTo(12, -1, 7, -1, 6, -2); s.bezierCurveTo(11, -5, 9, -11, 4, -9); s.bezierCurveTo(1, -7, 0, -3, 0, 0); var g = new THREE.ShapeGeometry(s, 5); g.rotateX(-Math.PI / 2); return g; })();
  var flies = K.inst(wingG, K.mat('#ffffff', { r: 0.6, side: THREE.DoubleSide, e: '#443322' }), 8, { color: true, cast: true, o: 'YXZ' });

  /* ---------- 샘 ---------- */
  var pool = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { uN: { value: K.noise }, uF: FLOW, uH: HEAT }, toneMapped: false,
    vertexShader: 'varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: ['uniform sampler2D uN; uniform float uF, uH; varying vec2 p;', 'void main(){ float r = length(p), a = atan(p.y, p.x) / 6.28318; float sp = a * 2. + log(r + .08) * 1.5 - uF;',
      ' float n = texture2D(uN, vec2(sp * .5, r * .5 - uF * .12)).r, m = texture2D(uN, vec2(a * 3. + uF * .3, r * 1.4)).g; float s = .5 + .5 * sin(sp * 12.566 + n * 5.);',
      ' vec3 c = mix(vec3(.01, .10, .16), vec3(.03, .42, .50), smoothstep(.1, .95, r)); c = mix(c, vec3(.20, .75, .78), smoothstep(.45, .9, s) * .55); c += vec3(.9, 1., 1.) * smoothstep(.72, .98, s * .75 + m * .42) * (.35 + .8 * smoothstep(.4, 1., r));',
      ' c += vec3(1.) * smoothstep(.90, .99, r) * .35; c = mix(c, vec3(1.2, .28, .12) * (.5 + s), uH * .55 * smoothstep(.2, 1., r)); gl_FragColor = vec4(c, 1.);', ' #include <tonemapping_fragment>', ' #include <colorspace_fragment>', '}'].join('\n') }));
  scene.add(pool);

  /* ---------- 발사대: 놋쇠 회전대 ---------- */
  var gun = new THREE.Group(), gunTop = new THREE.Group(), brass = K.mat('#ffffff', { r: 0.28, m: 0.92, v: true, env: 1.7 }); scene.add(gun); gun.add(gunTop);
  (function () {
    var M = K.model(), k; M.add(K.cyl(24, 28, 14, 32), '#b8791f', { p: [0, 6, 0] }); M.add(new THREE.TorusGeometry(25, 3, 8, 36), '#ffd37a', { p: [0, 13, 0], r: [Math.PI / 2, 0, 0] });
    for (k = 0; k < 10; k++) M.add(K.ball(2.6, 8), '#ffe2a0', { p: [Math.cos(k * 0.628) * 25.5, 14.5, Math.sin(k * 0.628) * 25.5] }); gun.add(M.mesh(brass));
    M = K.model(); M.add(new THREE.SphereGeometry(19, 28, 14, 0, 6.2832, 0, 1.57), '#d99a35', { p: [0, 15, 0], s: [1, 0.72, 1] });
    [-1, 1].forEach(function (s) { M.add(K.cyl(4.2, 5.4, 44, 12), '#f0b850', { p: [20, 17, s * 15], r: [0, 0, -Math.PI / 2 + 0.03] }); M.add(K.ball(6.4, 12), '#ffe2a0', { p: [42, 17.6, s * 15] }); M.add(new THREE.TorusGeometry(5.6, 1.6, 8, 16), '#fff0c4', { p: [8, 16.6, s * 15], r: [0, Math.PI / 2, 0] }); M.add(new THREE.TorusGeometry(5.2, 1.4, 8, 16), '#fff0c4', { p: [28, 17, s * 15], r: [0, Math.PI / 2, 0] }); });
    M.add(new THREE.TorusGeometry(13, 3.2, 8, 24), '#ffd37a', { p: [-30, 14, 0], r: [Math.PI / 2, 0, 0] }); M.add(K.box(16, 6, 10), '#b8791f', { p: [-17, 13, 0] });
    M.add(new THREE.OctahedronGeometry(6, 0), '#7fe3d2', { p: [0, 30, 0], s: [1, 0.8, 1] }); gunTop.add(M.mesh(brass));
  })();

  /* ---------- 유리구슬 ---------- */
  var PAL = [[[16, 74, 214], [70, 160, 255], [226, 244, 255]], [[190, 12, 36], [255, 70, 84], [255, 226, 214]], [[226, 122, 0], [255, 190, 40], [255, 246, 200]], [[14, 134, 58], [66, 214, 104], [232, 255, 214]], [[96, 30, 204], [178, 110, 255], [246, 226, 255]], [[214, 200, 176], [255, 250, 238], [255, 196, 150]]];
  function ballTex(k) {
    var c = PAL[k], tmp = [0, 0, 0], sz = K.mob ? 128 : 256;
    return K.tex(sz, sz / 2, function (u, v, out) {
      var w = K.nz(u, v * 0.5 + k * 0.13, 0) - 0.5, w2 = K.nz(u, v * 0.9 + k * 0.29, 1) - 0.5, b, s;
      if (k === 0) { b = Math.sin((u * 3 + v * 1.4 + w * 1.1) * 6.283); s = Math.pow(Math.max(0, Math.sin((u * 3 + v * 1.4 + w * 1.1) * 6.283 + 0.7)), 8); }
      else if (k === 1) { b = Math.sin((v * 5 + w * 1.6) * 6.283); s = Math.pow(Math.max(0, Math.sin((v * 5 + w * 1.6) * 6.283 + 1)), 9); }
      else if (k === 2) { b = Math.sin((u * 2 - v * 2 + w * 2.6) * 6.283); s = Math.pow(Math.max(0, w2 * 2.4), 1.2); }
      else if (k === 3) { b = Math.sin((u * 6 + w * 0.8) * 6.283); s = Math.pow(Math.max(0, Math.sin((u * 6 + w * 0.8) * 6.283)), 12); }
      else if (k === 4) { b = w * 4; s = K.nz(u * 3, v * 1.5, 2) > 0.74 ? 1 : 0; }
      else { b = Math.sin((u * 2 + v * 3 + w * 1.8) * 6.283); s = Math.pow(Math.max(0, -b), 6); }
      K.mix(c[0], c[1], 0.5 + b * 0.55, tmp); K.mix(tmp, c[2], s * 0.85, out);
    });
  }
  var sunU = { uS: { value: new THREE.Vector3().fromArray(SUN).normalize() } }, FV = { value: 0 };
  var GLASS = ' vec3 nw_ = inverseTransformDirection(normal, viewMatrix); float fr_ = 1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.); outgoingLight += diffuseColor.rgb * (1.05 * pow(clamp(dot(nw_, -normalize(uS * vec3(1., .15, 1.))), 0., 1.), 2.) + .10 + uF_ * .30 * fr_); outgoingLight += (diffuseColor.rgb + .12) * pow(fr_, 3.) * .5;';
  var ballG = new THREE.SphereGeometry(1, K.hi ? 30 : 22, K.hi ? 20 : 15), BM = [], CAP = 84;
  function glass(o) { return K.patch(K.mat('#ffffff', o), '', GLASS, { uS: sunU.uS, uF_: FV }, 'uniform vec3 uS; uniform float uF_;'); }
  for (i = 0; i < 6; i++) BM.push(K.inst(ballG, glass({ r: 0.07, map: ballTex(i), env: 1.15 }), CAP, { cast: true }));
  BM.push(K.inst(ballG, glass({ r: 0.07, env: 1.2, map: K.tex(128, 64, function (u, v, o) { var h = (u + v * 0.6 + K.nz(u, v, 0) * 0.5) * 6 % 6, k = Math.floor(h), f = h - k; K.mix(PAL[k % 5][1], PAL[(k + 1) % 5][1], f * f * (3 - 2 * f), o); }) }), 6, { cast: true }));
  var bombI = K.inst((function () { var M = K.model(); M.add(K.ball(1, 20), '#2a2c36'); M.add(K.cyl(0.3, 0.36, 0.34, 12), '#c98a2e', { p: [0, 1, 0] }); M.add(new THREE.TorusGeometry(1, 0.1, 6, 24), '#c98a2e', { r: [Math.PI / 2, 0, 0] }); return M.geo(); })(), K.mat('#ffffff', { r: 0.3, m: 0.5, v: true }), 3, { cast: true });
  /* 유리를 지난 빛이 바닥에 떨어뜨리는 색 */
  var caus = K.inst(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: X.glowTex('#ffffff', 1), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55, toneMapped: false }), 96, { color: true });
  var CC = ['#1f6bff', '#ff2a3c', '#ff9a10', '#22c04a', '#8a3cff', '#ffe6c0', '#ffffff'].map(function (h) { return new THREE.Color(h); });

  /* ---------- 사슬 두목: 무쇠 구슬 ---------- */
  var boss = new THREE.Group(), bossEye = K.mat('#ffb347', { r: 0.4, e: '#ff7a1a', ei: 3 }), bossM = K.patch(K.mat('#ffffff', { r: 0.38, m: 0.75, v: true, env: 1.4 }), ' float r_ = texture2D(uN, vW.xz * .02 + vW.y * .02).r; diffuseColor.rgb *= .7 + .5 * r_;', ' outgoingLight += vec3(1.6, .5, .12) * uC_ * smoothstep(.62, .72, texture2D(uN, vW.xz * .011 + vW.y * .014).b); outgoingLight = mix(outgoingLight, vec3(2.4, 2., 1.5), uH_);', { uC_: { value: 0 }, uH_: { value: 0 } }, 'uniform float uC_, uH_;');
  var bU = { c: { value: 0 }, h: { value: 0 } }; K.patch(bossM, ' float r_ = texture2D(uN, vW.xz * .02 + vW.y * .02).r; diffuseColor.rgb *= .7 + .5 * r_;', ' outgoingLight += vec3(1.6, .5, .12) * uC_ * smoothstep(.62, .72, texture2D(uN, vW.xz * .011 + vW.y * .014).b); outgoingLight = mix(outgoingLight, vec3(2.4, 2., 1.5), uH_);', { uC_: bU.c, uH_: bU.h }, 'uniform float uC_, uH_;');
  (function () {
    var M = K.model(), k, a; M.add(K.ball(1.55, 28), '#6b7280'); M.add(new THREE.TorusGeometry(1.56, 0.16, 8, 36), '#c98a2e', { r: [Math.PI / 2, 0, 0] });
    for (k = 0; k < 12; k++) { a = k * 0.5236; M.add(K.ball(0.13, 8), '#ffd78a', { p: [Math.cos(a) * 1.72, 0, Math.sin(a) * 1.72] }); }
    for (k = 0; k < 7; k++) { a = -0.2 - k * 0.42; M.add(K.cone(0.28, 0.75, 6), '#e6c07a', { p: [0, 1.62 * Math.sin(1.9 + k * 0.36), 1.62 * Math.cos(1.9 + k * 0.36)], r: [Math.PI / 2 - (1.9 + k * 0.36), 0, 0] }); }
    [-1, 1].forEach(function (s) { M.add(X.roundBox(0.9, 0.26, 0.4, 0.08, 1), '#3a3f4a', { p: [s * 0.55, 0.98, 1.12], r: [-0.6, 0, s * 0.42] }); }); M.add(X.roundBox(1.1, 0.34, 0.3, 0.08, 1), '#2a2d36', { p: [0, -0.1, 1.52] });
    for (k = 0; k < 4; k++) M.add(K.cone(0.12, 0.3, 4), '#fff2d8', { p: [-0.36 + k * 0.24, -0.02, 1.66], r: [Math.PI, 0, 0] });
    boss.add(M.mesh(bossM)); [-1, 1].forEach(function (s) { var e = new THREE.Mesh(K.ball(0.27, 14), bossEye); e.position.set(s * 0.55, 0.66, 1.24); boss.add(e); }); scene.add(boss); boss.visible = false;
  })();

  /* ---------- 조준점 ---------- */
  var dots = K.inst(K.ball(1, 10), K.mat('#fff8e0', { r: 0.4, e: '#fff2c8', ei: 0.9 }), 34, {});
  var ringA = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 8, 32).rotateX(Math.PI / 2), K.mat('#ffffff', { e: '#ffffff', ei: 1.2 })); scene.add(ringA);

  /* 파편은 깨진 유리 */
  K.chunkGeo = new THREE.TetrahedronGeometry(1.2, 0); K.chunkMat = new THREE.MeshStandardMaterial({ roughness: 0.1, metalness: 0, flatShading: true, envMapIntensity: 1.6, emissive: '#222222' }); K.floorY = 2;

  /* ---------- 사건 → 연출 ---------- */
  var kick = 0, kx = 0, kz = 0, zoom = 0, late = [];
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pop(x, z, c, big) {
    var C = CC[c], n = K.mob ? 7 : 11, k; for (k = 0; k < n; k++) K.chunk({ x: x + rnd(-8, 8), y: 20 + rnd(-6, 8), z: z + rnd(-8, 8), vx: rnd(-240, 240), vy: rnd(140, 460), vz: rnd(-240, 240), s: rnd(3, 7.5), c: C, t: rnd(0.7, 1.3), g: 1100 });
    K.puff({ x: x, y: 24, z: z, s: 20, e: 92, t: 0.36, c: C, k: 2, add: 0.8, a: 0.9 }); K.puff({ x: x, y: 26, z: z, s: 64, e: 20, t: 0.22, c: '#ffffff', add: 1, a: 0.9 }); K.puff({ x: x, y: 32, z: z, s: 74, e: 12, t: 0.34, c: C, m: 2, k: 3, r: rnd(0, 1), rv: 2 });
    K.burst(5, function () { return { x: x, y: 24, z: z, vx: rnd(-200, 200), vy: rnd(60, 300), vz: rnd(-200, 200), s: rnd(8, 15), e: 1, t: rnd(0.35, 0.7), c: C, m: 1.6, g: 500, d: 1.5 }; });
  }
  function splash(x, z, n, c) { K.burst(n, function () { var a = rnd(0, 6.28), v = rnd(40, 200); return { x: x + Math.cos(a) * 16, y: 4, z: z + Math.sin(a) * 16, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rnd(180, 460), s: rnd(7, 15), e: 4, t: rnd(0.5, 0.95), c: c || '#c8f4ff', k: 4, add: 0.15, a: 0.9, g: 950, hold: 1 }; }); K.puff({ x: x, y: 8, z: z, s: 40, e: 170, t: 0.6, c: '#dffaff', k: 2, add: 0.4, a: 0.8 }); }
  function handle(st, e) {
    var C;
    if (e.t === 'size') { shape(st); return; }
    if (e.t === 'reset') { K.clearFx(); return; }
    if (e.t === 'pop') { late.push({ w: e.w || 0, x: e.x, z: e.y, c: e.c }); return; }
    if (e.t === 'fire') { K.puff({ x: e.x, y: 24, z: e.y, s: 26, e: 66, t: 0.2, c: '#fff0c8', a: 0.7 }); kx -= Math.cos(e.a) * 5; kz -= Math.sin(e.a) * 5; return; }
    if (e.t === 'clack') { if (e.c != null) K.burst(4, function () { return { x: e.x, y: 30, z: e.y, vx: rnd(-120, 120), vy: rnd(40, 160), vz: rnd(-120, 120), s: 9, e: 2, t: 0.3, c: '#fff6dc', d: 2 }; }); return; }
    if (e.t === 'big') { zoom = 1; K.flash('#fff2c4', 0.16); return; }
    if (e.t === 'bomb') { K.flash('#ffd9a0', 0.34); K.punch(0.05); zoom = 1; K.puff({ x: e.x, y: 26, z: e.y, s: 60, e: e.r * 3.4, t: 0.5, c: '#ffb04a', m: 1.4, k: 2, a: 1 }); K.puff({ x: e.x, y: 40, z: e.y, s: 150, e: 40, t: 0.3, c: '#fff0c0', m: 2 }); K.burst(16, function () { return { x: e.x, y: 24, z: e.y, vx: rnd(-240, 240), vy: rnd(30, 220), vz: rnd(-240, 240), s: rnd(30, 50), e: rnd(80, 120), t: rnd(0.5, 1), c: Math.random() < 0.5 ? '#ffb45a' : '#8a7a66', k: 1, add: 0.1, a: 0.75, d: 3 }; }); return; }
    if (e.t === 'sp') { C = e.k === 'back' ? '#9fe8ff' : e.k === 'slow' ? '#ffe9a0' : '#fff'; K.puff({ x: e.x, y: 30, z: e.y, s: 40, e: 240, t: 0.6, c: C, k: 2, a: 0.9 }); return; }
    if (e.t === 'leak') { splash(st.cx, st.cy, 46); K.flash('#bfefff', 0.3); K.punch(0.04); kz += 14; return; }
    if (e.t === 'drip') { splash(st.cx, st.cy, 5, CC[e.c < 0 ? 0 : e.c]); return; }
    if (e.t === 'fever') { K.flash('#ffe08a', 0.4); K.puff({ x: e.x, y: 40, z: e.y, s: 60, e: 620, t: 0.8, c: '#ffd86a', k: 2, a: 1 }); confetti(e.x, e.y, 26, ['#ffd23f', '#fff0b0', '#ffb347']); return; }
    if (e.t === 'clear') { splash(st.cx, st.cy, 40); confetti(e.x, e.y, 60, ['#ffd23f', '#ff6f61', '#6fc3ff', '#8be06a', '#ffffff']); zoom = 1; return; }
    if (e.t === 'bosshit') { K.burst(8 + e.n * 4, function () { return { x: e.x, y: 40, z: e.y, vx: rnd(-260, 260), vy: rnd(80, 340), vz: rnd(-260, 260), s: rnd(7, 13), e: 1, t: rnd(0.3, 0.6), c: '#ffc46a', m: 2, g: 700 }; }); return; }
    if (e.t === 'bossdie') { for (var k = 0; k < 34; k++) K.chunk({ x: e.x + rnd(-16, 16), y: 36, z: e.y + rnd(-16, 16), vx: rnd(-420, 420), vy: rnd(200, 700), vz: rnd(-420, 420), s: rnd(6, 15), c: k % 3 ? '#5a6070' : '#d9a441', t: rnd(1, 1.9) }); K.flash('#ffe0b0', 0.3); K.punch(0.08); zoom = 1.4; K.puff({ x: e.x, y: 40, z: e.y, s: 80, e: 460, t: 0.7, c: '#ffd08a', k: 2, a: 1 }); K.burst(14, function () { return { x: e.x, y: 30, z: e.y, vx: rnd(-200, 200), vy: rnd(40, 260), vz: rnd(-200, 200), s: 50, e: 130, t: rnd(0.6, 1.2), c: '#9a8f80', k: 1, add: 0, a: 0.7, d: 2.5 }; }); return; }
    if (e.t === 'roar') { K.puff({ x: e.x, y: 40, z: e.y, s: 60, e: 260, t: 0.5, c: '#ff9a5c', k: 2, a: 0.9 }); return; }
    if (e.t === 'gate') { gateT = 1.7; }
  }
  var gateT = 0;
  function confetti(x, z, n, cols) { for (var k = 0; k < n; k++) K.chunk({ x: x + rnd(-30, 30), y: 40, z: z + rnd(-30, 30), vx: rnd(-420, 420), vy: rnd(420, 900), vz: rnd(-420, 420), s: rnd(5, 9), fl: 0.25, c: cols[k % cols.length], t: rnd(1.4, 2.4), g: 900, b: 0.1 }); }

  /* ---------- 매 프레임 ---------- */
  var _o = { x: 0, y: 0, tx: 1, ty: 0 }, axis = new THREE.Vector3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v0 = new THREE.Vector3(), aimS = 0, turn = 0, demo = [];
  for (i = 0; i < 34; i++) demo.push((i * 7 + (i >> 1) * 3) % 5);
  function spin(tx, tz, ang, k) { q0.setFromAxisAngle(up, k * 1.7); axis.set(tz, 0, -tx); q1.setFromAxisAngle(axis, ang); return q1.multiply(q0); }
  function put(c, x, y, z, r, tx, tz, ang, k) { BM[c].putQ(x, y, z, r, spin(tx, tz, ang, k)); caus.put(x + r * 0.62, 1.2, z + r * 0.42, r * 1.7, 1, r * 1.7, 0, 0, 0, CC[c]); }
  function update(st, dt, sh) {
    if (!board) shape(st);
    while (st.ev.length) handle(st, st.ev.shift());
    for (var k = late.length - 1; k >= 0; k--) { late[k].w -= dt; if (late[k].w <= 0) { pop(late[k].x, late[k].z, late[k].c); late.splice(k, 1); } }
    K.step(dt); var t = K.time, R = st.R, b, p, j, ang, rot = 6.2832 * R; rot = st.SP / R;
    FLOW.value += dt * (0.35 + st.danger * 1.1 + (st.state === 'over' ? 1 : 0)); HEAT.value = st.danger * (0.6 + 0.4 * Math.sin(t * 8)); FV.value += ((st.fever ? 1 : 0) - FV.value) * Math.min(1, dt * 4);
    K.grade.tint[0] = 1 + FV.value * 0.06; K.grade.tint[2] = 1 - FV.value * 0.10 + (st.slow ? 0.10 : 0); K.grade.tint[1] = 1 + FV.value * 0.01;
    for (k = 0; k < BM.length; k++) BM[k].begin(); caus.begin(); bombI.begin(); boss.visible = false;
    if (st.state === 'ready') {
      for (k = 0; k < demo.length; k++) { var d = 41 + Math.sin(t * 0.25) * 4 - k; if (d < -2) continue; p = st.posAt(d, _o); put(demo[k], p.x, R - 1, p.y, R, p.tx, p.ty, d * rot, k); }
    } else {
      for (k = 0; k < st.balls.length; k++) {
        b = st.balls[k]; if (b.v < -4) break; p = st.ballPos(b, _o); if (b._k == null) b._k = Math.random() * 6;
        var drop = b.v > st.total ? Math.min(1, (b.v - st.total) / 2) : 0, r = R * (0.7 + 0.3 * b.born) * (1 - drop * 0.4), hop = b.ox ? 0 : 0;
        if (b.boss) { boss.visible = true; boss.position.set(p.x, R * 1.45 - drop * 60, p.y); boss.scale.setScalar(R * (1 + b.flash * 0.35)); boss.rotation.set(-0.45, Math.sin(t * 1.5) * 0.35, Math.sin(t * 2.2) * 0.1); bU.c.value = (1 - b.hp / st.bossMax) * 0.9; bU.h.value = b.flash * 2.4; continue; }
        put(b.c, p.x, r - 1 - drop * 46 + (b.born < 1 ? (1 - b.born) * 16 : 0), p.y, r, p.tx, p.ty, b.v * rot, b._k);
      }
      for (k = 0; k < st.pops.length; k++) { b = st.pops[k]; if (!b.sink) continue; p = st.posAt(b.d, _o); BM[b.c].putQ(p.x, R * b.life - 14 * (1 - b.life), p.y, R * (0.4 + b.life), spin(1, 0, t * 9, k)); }
      for (k = 0; k < st.shots.length; k++) {
        b = st.shots[k]; var vl = Math.hypot(b.vx, b.vy); b._a = (b._a || 0) + vl * dt / R;
        if (b.bomb) { bombI.put(b.x, R + 2, b.y, R, R, R, b._a, t * 9, 0); K.puff({ x: b.x, y: R + 14, z: b.y, s: 26, e: 6, t: 0.25, c: '#ffc46a', m: 1.6 }); }
        else { put(b.c, b.x, R + 2, b.y, R, b.vx / vl, b.vy / vl, b._a, 1); K.puff({ x: b.x, y: R, z: b.y, s: R * 1.7, e: 4, t: 0.18, c: CC[b.c], a: 0.55 }); }
      }
    }
    // 발사대
    var da = st.aim - aimS; while (da > Math.PI) da -= 6.2832; while (da < -Math.PI) da += 6.2832; aimS += da * Math.min(1, dt * 26); if (st.state === 'ready') aimS += dt * 0.5;
    gunTop.rotation.y = -aimS; gunTop.position.set(-Math.cos(aimS) * st.recoil * 7, 0, -Math.sin(aimS) * st.recoil * 7);
    var ca = Math.cos(aimS), sa = Math.sin(aimS), sw = st.swap, m = (1.72 - st.recoil * 0.35) * (1 - sw) + sw * -1.0;
    put(st.cur, st.cx + ca * R * m, R + 5 + sw * 14, st.cy + sa * R * m, R * (0.96 - sw * 0.3), ca, sa, st.aim * 2, 2); m = -1.45 * (1 - sw) + sw * -0.4; put(st.next, st.cx + ca * R * m, R * 0.9 + 4, st.cy + sa * R * m, R * (0.62 - sw * 0.25), ca, sa, 0.6, 4);
    for (k = 0; k < BM.length; k++) BM[k].end(); caus.end(); bombI.end();
    // 조준점
    dots.begin(); var a = st.aimR; ringA.visible = !!(a && a.hit);
    if (a) { var L = Math.hypot(a.x1 - a.x0, a.y1 - a.y0), n = Math.min(33, Math.floor(L / 15)); for (k = 0; k < n; k++) { var f = (k + (t * 1.7) % 1) / n; if (f < 1) dots.put(a.x0 + (a.x1 - a.x0) * f, 22, a.y0 + (a.y1 - a.y0) * f, 2.5 * (1 - f * 0.35)); } if (a.hit) { ringA.position.set(a.x1, 24, a.y1); ringA.scale.setScalar(9 + Math.sin(t * 9) * 1.4); } }
    dots.end();
    // 나비
    flies.begin(); for (k = 0; k < 3; k++) { var fx = S.W * (0.5 + 0.44 * Math.sin(t * 0.21 + k * 2.1)), fz = S.H * (k === 0 ? 0.80 : k === 1 ? 0.10 : 0.9) + Math.sin(t * 0.5 + k) * 40, fy = 60 + Math.sin(t * 2.2 + k * 3) * 14, fl = Math.sin(t * 15 + k) * 0.9, hd = t * 0.3 + k * 2 + Math.sin(t) * 0.5, cc = k === 0 ? '#ffb347' : k === 1 ? '#8fd3ff' : '#ff9ac2'; flies.put(fx, fy, fz, 1.2, 1.2, 1.2, 0, hd, 0.3 + fl, cc); flies.put(fx, fy, fz, -1.2, 1.2, 1.2, 0, hd, -0.3 - fl, cc); } flies.end();
    // 카메라: 반동, 확대, 흔들림
    kx *= Math.exp(-dt * 9); kz *= Math.exp(-dt * 9); zoom *= Math.exp(-dt * 5); v0.copy(look).sub(base).multiplyScalar(0.035 * zoom + 0.012 * FV.value);
    cam.position.copy(base).add(v0); cam.position.x += (sh ? sh[0] : 0) * 1.1 + kx; cam.position.z += (sh ? sh[1] : 0) * 1.1 + kz; cam.lookAt(look.x + kx * 0.6, 0, look.z + kz * 0.6);
  }
  var _s = {}, _f = {};
  return {
    camera: cam, update: update, render: function () { K.render(cam); }, lighter: K.lighter, 
    warm: K.warm(cam, function (on) { if (on) update(A.G3D.state(), 0.001, null); boss.visible = on; }),
    map: function (x, y) { K.toScreen(x, 24, y, cam, _s); _s.a = _s.a || []; _s.a[0] = _s.x; _s.a[1] = _s.y; _s.a[2] = 1; return _s.a; },
    at: function (x, y, h) { return K.toScreen(x, h, y, cam, {}); },
    pick: function (x, y) { var p = K.toFloor(x, y, 18, cam, _f); return { x: p.x, y: p.z }; }
  };
});
