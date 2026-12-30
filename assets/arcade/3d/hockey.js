/* 에어 하키 3D 장면: 오락실 → 해변 → 얼음 호수 → 노을 옥상 → 결승 경기장 (게임 규칙은 docs/tools/games/hockey.js, 그림은 여기)
   - 좌표: x = 게임 x - 270, z = 게임 y - 510. 판 위가 y = 0
   - 세로 화면은 내 쪽(+z)에서 비스듬히, 가로 화면은 판을 눕혀 내가 왼쪽. 둘이서는 거의 위에서 똑바로
   - 손가락 자리는 A.G3D.hockeyPick(화면 x, y)로 판 위의 자리로 바꿔 줌 */
Arcade.G3D.define('hockey', function (X) {
  'use strict';
  var THREE = X.THREE, A = Arcade, scene = X.scene, HX = 270, HZ = 420;
  var K = A.G3D.kit(X, { seed: 21, gravity: -1300, look: { sat: 1.16, con: 1.08, vig: 0.3, bloom: 0.4, th: 1.2 } }), HI = K.hi, F = K.fx, B = K.build;
  var cam = K.cam = new THREE.PerspectiveCamera(30, 1, 60, 7000);
  var Z = K.zones([
    { top: '#6a5a68', hor: '#f2d2a8', bot: '#5a4840', sun: '#ffe0b0', sk: 1.6, dir: [-0.45, 0.85, 0.25], li: 3.0, lc: '#ffe6c4', he: 1.5, hs: '#ffe9d2', hg: '#8a7480', cd: 0.6, cc: '#fff', cs: '#998', ex: 1, fd: 0.00001 },
    { top: '#2f8fdc', hor: '#d6f0f6', bot: '#cbb98c', sun: '#fff4d8', sk: 1.7, dir: [-0.5, 0.8, 0.2], li: 3.6, lc: '#fff2da', he: 1.5, hs: '#d8ecfa', hg: '#c0ac84', cd: 0.5, cc: '#ffffff', cs: '#a8bfd6', ex: 0.96, fd: 0.00001 },
    { top: '#6f9bd8', hor: '#f0e4ea', bot: '#d2dbe8', sun: '#ffe6d2', sk: 1.4, dir: [-0.6, 0.65, 0.3], li: 2.8, lc: '#ffe8d6', he: 1.5, hs: '#d8e4fa', hg: '#c2c8d8', cd: 0.48, cc: '#fff2f0', cs: '#a9b0d2', ex: 0.92, fd: 0.00001 },
    { top: '#6a62a8', hor: '#ffab72', bot: '#8a5c5a', sun: '#ff9a55', sk: 2.4, dir: [-0.75, 0.5, 0.05], li: 3.4, lc: '#ffcb9c', he: 1.6, hs: '#dcd2de', hg: '#a08478', cd: 0.46, cc: '#ffc09a', cs: '#8a628c', ex: 1, fd: 0.00001, ni: 0.7 },
    { top: '#1c2a52', hor: '#6a7cb0', bot: '#2c3450', sun: '#fff6e0', sk: 2.2, dir: [-0.3, 0.92, 0.2], li: 3.4, lc: '#fff2dc', he: 1.4, hs: '#a8b8e6', hg: '#5c5a78', cd: 0.6, cc: '#99a', cs: '#445', ex: 1, fd: 0.00001, ev: 1.2, ni: 1 }], { sat: 1.16, con: 1.08 });
  var sun = K.sun({ c: '#fff', i: 3, dir: [-0.45, 0.85, 0.25], area: [720, 760], far: 2200, soft: 2.6, nb: 0.8, bias: -0.0006 });
  var ICE = ['#f7f4ec', '#eaf7f8', '#dcedfa', '#f8f3ec', '#f8f3e4'], RAIL = ['#8a6650', '#cda678', '#e9eef4', '#6f5a5e', '#c2a050'], BODY = ['#3a2a26', '#8a623e', '#4f6f94', '#40303c', '#20284a'];
  var UT = { value: 0 }, US = { value: new THREE.Color(ICE[0]) }, UR = { value: new THREE.Color('#4f9f56') }, UG = { value: new THREE.Vector2(105, 105) };

  /* ---------- 판 ---------- */
  var VH = 'varying vec3 vW;\n', VV = ' vW = (modelMatrix * vec4(position, 1.)).xyz;';
  var field = K.std({ r: 0.2, key: 'hk', uni: { uT: UT, uS: US, uR: UR, uNz: { value: K.noise } }, vertHead: VH, vert: VV, fragHead: VH + 'uniform float uT; uniform vec3 uS, uR; uniform sampler2D uNz; float ln(float d, float w, float f){ return smoothstep(w + f, w - f, abs(d)); }\n',
    frag: '{ vec2 p = vW.xz; float f = length(fwidth(p)) * .6 + .15, n = texture2D(uNz, p * .0021).r, m = texture2D(uNz, p * .012).g; vec3 c = uS * (.94 + .08 * n); if (uT > 1.5 && uT < 2.5) { float s = smoothstep(.46, .5, texture2D(uNz, p * vec2(.0016, .012)).r) * smoothstep(.54, .5, texture2D(uNz, p * vec2(.0016, .012)).r); c = mix(c, vec3(.75, .86, .95), s * .5 + .25 * smoothstep(.4, .7, m)); }' +
      ' float side = smoothstep(420., 0., abs(p.y)); vec3 bl = vec3(.10, .34, .70), rc = uR; c = mix(c, p.y > 0. ? mix(c, bl, .10) : mix(c, rc, .12), 1. - side * .6);' +
      ' float r0 = length(p), cr = ln(p.y, 3., f) + ln(r0 - 74., 3., f) + smoothstep(9. + f, 9. - f, r0); c = mix(c, vec3(.78, .16, .13), clamp(cr, 0., 1.) * .9); float g1 = length(p - vec2(0., 420.)), g2 = length(p + vec2(0., 420.)); c = mix(c, mix(uS, bl, .22), smoothstep(128. + f, 128. - f, g1)); c = mix(c, mix(uS, rc, .24), smoothstep(128. + f, 128. - f, g2)); c = mix(c, bl, ln(g1 - 128., 3., f) * .95); c = mix(c, rc, ln(g2 - 128., 3., f) * .95); c = mix(c, vec3(.16, .36, .66), ln(abs(p.y) - 210., 2.4, f) * .75);' +
      ' vec2 q = (fract(p / 30. + .5) - .5) * 30.; float ho = length(q); c *= 1. - .55 * smoothstep(2.1 + f, 2.1 - f, ho); c += .10 * smoothstep(1.4, 0., abs(ho - 3.)) * step(0., q.y); c *= 1. - .35 * smoothstep(30., 0., min(270. - abs(p.x), 420. - abs(p.y))); diffuseColor.rgb = c; }',
    rgh: ' roughnessFactor = uT > 1.5 && uT < 2.5 ? .10 + .2 * texture2D(uNz, vW.xz * .012).g : .16;' });
  var fg = new THREE.PlaneGeometry(HX * 2 + 8, HZ * 2 + 60, 1, 1); fg.rotateX(-Math.PI / 2); K.mesh(fg, field, { recv: 1 });
  var solid = K.std({ vc: 1, grain: [60, 0.1, 0.1] }), glossy = K.std({ vc: 1, key: 'gl' }), wood = K.std({ vc: 1, r: 0.4, key: 'wd', fragHead: '', grain: [26, 0.22, 0.12] }), fac = K.facade({ night: Z.night, scale: 1.6 });
  // 테두리: 양옆은 통으로, 골문 쪽은 구멍을 두고 남은 부분은 밀려 열리는 문짝
  var railG = (function () { var b = B(), P = { paint: 1, c: '#ffffff', r: 0.32 }; [-1, 1].forEach(function (s) { b.add(K.box(46, 46, HZ * 2 + 92, 9), Object.assign({ p: [s * (HX + 23), 12, 0], ao: [-14, 20, 0.6] }, P)); b.add(K.box(4, 24, HZ * 2, 1.5, 1), { c: '#2a2e36', r: 0.5, p: [s * (HX + 1), 9, 0] }); [-1, 1].forEach(function (t) { b.add(K.box(142, 46, 46, 9), Object.assign({ p: [s * (HX + 46 - 71), 12, t * (HZ + 23)] }, P)); b.add(K.cyl(16, 16, 4, 24), { c: '#d9dee4', m: 0.9, r: 0.22, p: [s * (HX + 23), 36, t * (HZ + 23)] }); b.add(K.cyl(6, 6, 6, 6), { c: '#8a929a', m: 0.9, r: 0.3, p: [s * (HX + 23), 37, t * (HZ + 23)] }); }); for (var i = -2; i <= 2; i++) b.add(K.cyl(5, 5, 3, 14), { c: '#d9dee4', m: 0.9, r: 0.25, p: [s * (HX + 23), 35.5, i * 160] }); }); return b.done(); })();
  var shutG = B().add(K.box(84, 44, 42, 8), { paint: 1, c: '#ffffff', r: 0.32, p: [42, 12, 0] }).add(K.box(4, 30, 44, 1.5, 1), { c: '#d9dee4', m: 0.85, r: 0.25, p: [1, 12, 0] }).done();
  var barG = B().add(K.box(HX * 2 - 180, 9, 30, 3), { paint: 1, c: '#ffffff', r: 0.3, p: [0, 42, 0] }).add(K.box(HX * 2 - 190, 3, 5, 1, 1), { c: '#fff7e2', e: 0.35, p: [0, 47, 0] }).done();
  var bodyG = B().add(K.box(HX * 2 + 96, 80, HZ * 2 + 96, 14), { paint: 1, c: '#ffffff', r: 0.6, p: [0, -54, 0], ao: [-90, -10, 0.5] }).add(K.box(HX * 2 + 40, 60, HZ * 2 + 40, 6), { c: '#15181e', p: [0, -36, 0] }).add(K.box(90, 90, 700, 8), { c: '#23262e', p: [-170, -130, 0] }).add(K.box(90, 90, 700, 8), { c: '#23262e', p: [170, -130, 0] }).done();
  var slotG = B().add(K.box(360, 30, 44, 2, 1), { c: '#0e1116', r: 0.9, p: [0, -14.4, 0] }).add(K.box(360, 44, 4), { c: '#1a1e26', r: 0.8, p: [0, 10, 21] }).done();
  var SC = { cast: 1, recv: 1, color: 1 }, SH = { cast: 1, recv: 1 };
  /* ---------- 말렛·퍽·아이템 ---------- */
  var malG = B().add(K.lathe([[0, 0], [30, 0], [36, 2], [38, 7], [37.4, 12], [33, 16], [26, 16.5], [21, 15], [17, 17], [15, 24], [14.6, 36], [17, 42], [17, 47], [12, 52], [0, 53.5]], 40), { paint: 1, c: '#ffffff', r: 0.24, m: 0.05, ao: [0, 18, 0.72] }).add(K.torus(37.4, 1.8, 8, 40), { c: '#fdfaf2', r: 0.4, p: [0, 5.5, 0], q: [Math.PI / 2, 0, 0] }).add(K.lathe([[19, 15.4], [22, 17.6], [27, 17.8], [30, 17]], 40), { c: '#fdfaf2', r: 0.35 }).done();
  var puckG = B().add(K.lathe([[0, 0], [21, 0], [23.6, 1.6], [24, 4], [24, 7], [23, 9.6], [18, 10], [17, 9], [8, 9], [7, 10], [0, 10]], 36), { paint: 1, c: '#ffffff', r: 0.28 }).add(K.torus(20.6, 1.2, 8, 36), { c: '#fdfaf2', r: 0.4, p: [0, 9.8, 0], q: [Math.PI / 2, 0, 0] }).done();
  var turtG = B().add(new THREE.SphereGeometry(27, 20, 10, 0, 6.3, 0, 1.5), { c: '#4f8a46', c2: '#7ab35a', r: 0.6, s: [1, 0.62, 1], p: [0, 50, 0] }).add(K.ball(9, 14, 10), { c: '#9ac46a', p: [0, 54, 28] }).add(K.torus(26, 4, 8, 24), { c: '#e6d39a', p: [0, 51, 0], q: [Math.PI / 2, 0, 0] }).done();
  var ICOL = { big: '#f0b429', fire: '#f2662a', multi: '#4f9f56', slow: '#8456bd', guard: '#2f7fdc' }, IT = {};
  Object.keys(ICOL).forEach(function (k) {
    var g = new THREE.Group(), t = K.tex(128, 128, function (x) { x.translate(64, 64); x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.lineWidth = 9; x.lineCap = x.lineJoin = 'round'; x.beginPath();
      if (k === 'big') { x.moveTo(-40, 0); x.lineTo(40, 0); x.moveTo(-24, -16); x.lineTo(-40, 0); x.lineTo(-24, 16); x.moveTo(24, -16); x.lineTo(40, 0); x.lineTo(24, 16); x.moveTo(-40, -30); x.lineTo(-40, 30); x.moveTo(40, -30); x.lineTo(40, 30); x.stroke(); }
      else if (k === 'fire') { x.moveTo(0, -44); x.bezierCurveTo(8, -18, 34, -10, 30, 16); x.bezierCurveTo(26, 44, -26, 44, -30, 16); x.bezierCurveTo(-32, 0, -20, -6, -16, -18); x.bezierCurveTo(-8, -10, -6, -26, 0, -44); x.fill(); x.fillStyle = ICOL[k]; x.beginPath(); x.ellipse(0, 20, 11, 16, 0, 0, 7); x.fill(); }
      else if (k === 'multi') { x.arc(-17, 10, 22, 0, 7); x.fill(); x.beginPath(); x.fillStyle = ICOL[k]; x.arc(18, -10, 28, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(18, -10, 22, 0, 7); x.fill(); }
      else if (k === 'slow') { x.arc(-4, 8, 26, Math.PI, 0); x.closePath(); x.fill(); x.beginPath(); x.arc(32, 2, 10, 0, 7); x.fill(); x.fillRect(-24, 12, 12, 14); x.fillRect(4, 12, 12, 14); }
      else { x.moveTo(0, -38); x.lineTo(32, -24); x.quadraticCurveTo(32, 20, 0, 40); x.quadraticCurveTo(-32, 20, -32, -24); x.closePath(); x.fill(); } });
    var d = K.mesh(B().add(K.lathe([[0, 0], [27, 0], [30, 2.5], [30, 6], [27, 8.5], [0, 8.5]], 36), { c: ICOL[k], r: 0.3 }).add(K.torus(28, 2.2, 8, 36), { c: '#fffaf0', r: 0.35, p: [0, 7.4, 0], q: [Math.PI / 2, 0, 0] }).done(), glossy, { cast: 1, to: g }), pg = new THREE.PlaneGeometry(46, 46); pg.rotateX(-Math.PI / 2);
    K.mesh(pg, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }), { to: g, p: [0, 9.4, 0] }); g.visible = false; scene.add(g); IT[k] = g;
  });
  /* ---------- 구경꾼과 상대 ---------- */
  var bodyP = B().add(new THREE.CapsuleGeometry(30, 60, 6, 16), { paint: 1, c: '#ffffff', r: 0.85, p: [0, 60, 0], ao: [10, 80, 0.6] }).add(K.ball(11, 10, 8), { paint: 1, c: '#ffffff', p: [32, 78, 12] }).add(K.ball(11, 10, 8), { paint: 1, c: '#ffffff', p: [-32, 78, 12] }).done(), headP = B().add(K.ball(29, 20, 16), { paint: 1, c: '#ffffff', r: 0.8, p: [0, 134, 0] }).done();
  var hairP = B().add(new THREE.SphereGeometry(31, 20, 10, 0, 6.3, 0, 1.7), { paint: 1, c: '#ffffff', r: 0.95, p: [0, 137, -3], q: [-0.35, 0, 0] }).done(), eyeP = B().add(K.ball(3.6, 8, 6), { c: '#1c1c22', r: 0.3, p: [-10, 136, 28] }).add(K.ball(3.6, 8, 6), { c: '#1c1c22', r: 0.3, p: [10, 136, 28] }).done();
  var rivG = (function () { var b = B(), P = { paint: 1, c: '#ffffff', r: 0.3 }; b.add(K.box(120, 92, 100, 32), Object.assign({ p: [0, 118, 0] }, P)); b.add(K.box(96, 52, 10, 5), { c: '#1a222c', r: 0.15, p: [0, 118, 49] }); b.add(K.cyl(3, 3, 26, 8), { c: '#c5cbd2', m: 0.8, p: [0, 174, 0] }); b.add(K.ball(9, 12, 10), { c: '#ffd23f', e: 0.4, p: [0, 190, 0] }); [-1, 1].forEach(function (s) { b.add(K.cyl(15, 15, 14, 18), { c: '#d9dee4', m: 0.7, r: 0.3, p: [s * 64, 118, 0], q: [0, 0, Math.PI / 2] }); }); b.add(K.box(84, 60, 66, 18), Object.assign({ p: [0, 42, 0] }, P)); b.add(K.cyl(20, 20, 20, 16), { c: '#9aa2aa', m: 0.6, r: 0.4, p: [0, 74, 0] }); return b.done(); })();
  var eyeR = K.mesh(B().add(K.box(14, 24, 4, 5), { c: '#9ff0ff', e: 1.2, p: [-22, 0, 0] }).add(K.box(14, 24, 4, 5), { c: '#9ff0ff', e: 1.2, p: [22, 0, 0] }).done(), solid);
  /* ---------- 주변 물건 ---------- */
  var cabG = B().add(K.plate([[-70, 0], [-70, 300], [30, 300], [44, 260], [20, 190], [60, 140], [64, 0]], 120, 4), { paint: 1, c: '#ffffff', r: 0.45, q: [0, -Math.PI / 2, 0], ao: [0, 160, 0.6] }).add(K.box(104, 78, 4, 3), { c: '#a8e4ff', e: 0.8, r: 0.2, p: [0, 226, 37], q: [-0.32, 0, 0] }).add(K.box(110, 30, 5, 3), { c: '#ffe08a', e: 0.7, p: [0, 280, 40], q: [0.3, 0, 0] }).add(K.box(108, 8, 40, 3), { c: '#2a2e36', p: [0, 166, 44], q: [0.86, 0, 0] }).add(K.ball(8, 10, 8), { c: '#e2432f', p: [-30, 184, 44] }).done();
  function palm() { var b = B(), i, j; for (i = 0; i < 6; i++) b.add(K.cyl(9 - i * 0.6, 11 - i * 0.6, 46, 9), { c: i % 2 ? '#a5825e' : '#8f6d4c', r: 0.95, p: [Math.pow(i / 6, 2) * 30, 20 + i * 42, 0] }); for (i = 0; i < 9; i++) { var g = new THREE.PlaneGeometry(170, 40, 7, 2), p = g.attributes.position; for (j = 0; j < p.count; j++) { var u = (p.getX(j) + 85) / 170, w = p.getY(j); p.setXYZ(j, u * 160, 30 * Math.sin(u * 2.5) - u * u * 80 - Math.abs(w) * 0.5, w * (1 - u * 0.85) * (0.4 + 1.6 * Math.min(1, u * 3))); } g.computeVertexNormals(); b.add(g, { c: '#3f8a35', c2: '#7dbb4e', r: 0.8, p: [30, 266, 0], q: [0, i * 0.698, (i % 3 - 1) * 0.2] }); } return b.done(); }
  function pine() { var b = B().add(K.cyl(9, 12, 60, 8), { c: '#5d4433', p: [0, 30, 0] }); for (var i = 0; i < 4; i++) { b.add(K.rough(new THREE.ConeGeometry(86 - i * 18, 94 - i * 4, 16, 3), 0.045, 0.07, i), { c: '#24533a', c2: '#5d8a72', r: 0.95, p: [0, 94 + i * 52, 0], ao: [40, 190, 0.5] }); b.add(new THREE.ConeGeometry(68 - i * 15, 60 - i * 3, 16, 1, true), { c: '#f4f8fd', r: 0.8, p: [0, 114 + i * 52, 0] }); } return b.done(); }
  var paraG = B().add(K.cyl(3, 3, 210, 8), { c: '#f0e8d8', p: [0, 105, 0] }).add(new THREE.ConeGeometry(110, 46, 12), { c: '#ffffff', paint: 1, r: 0.8, p: [0, 214, 0] }).add(new THREE.ConeGeometry(62, 27, 12), { c: '#fff6e0', r: 0.8, p: [0, 226, 0] }).done();
  var potG = B().add(K.box(90, 60, 90, 6), { c: '#c8805a', r: 0.9, p: [0, 30, 0] }).add(K.rough(K.ball(60, 16, 12), 0.08, 0.1, 2), { c: '#5f9a3c', c2: '#8cc05a', r: 0.95, p: [0, 100, 0] }).done(), bulbG = B().add(K.ball(9, 12, 9), { c: '#ffe2ae', e: 2, p: [0, 0, 0] }).add(K.cyl(4, 4, 8, 8), { c: '#2a2e36', p: [0, 11, 0] }).done();
  var P = {
    rail: K.pool(railG, wood, 1, SC), shut: K.pool(shutG, wood, 4, SC), bar: K.pool(barG, glossy, 2, SC), body: K.pool(bodyG, solid, 1, SC), slot: K.pool(slotG, solid, 2, { recv: 1 }), mal: K.pool(malG, glossy, 2, SC), puck: K.pool(puckG, glossy, 4, SC), turt: K.pool(turtG, solid, 2, SH),
    pb: K.pool(bodyP, solid, 60, SC), ph: K.pool(headP, solid, 60, SC), pr: K.pool(hairP, solid, 60, SC), pe: K.pool(eyeP, solid, 60, {}), riv: K.pool(rivG, glossy, 1, SC),
    cab: K.pool(cabG, solid, 14, SC), palm: K.pool(palm(), solid, 6, SH), pine: K.pool(pine(), solid, 14, SH), para: K.pool(paraG, solid, 6, SC), pot: K.pool(potG, solid, 10, SH), bulb: K.pool(bulbG, solid, 24, {}), bldg: K.pool(new THREE.BoxGeometry(1, 1, 1), fac, 14, { color: 1 }), seat: K.pool(K.box(1, 1, 1, 0.02, 1), solid, 10, { color: 1, recv: 1 })
  };
  var blob = K.blobs(80, 0.45), glow = K.glows(40, { pull: 20 });
  // 퍽이 지나간 자국 (밝은 판 위라 더하기 빛 대신 얇은 색 원)
  var disc = new THREE.CircleGeometry(1, 24); disc.rotateX(-Math.PI / 2); var trail = K.pool(disc, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 90, { color: 1, order: 2 }), hist = [];
  // 판에 새겨진 점수
  function digit() { var c = document.createElement('canvas'); c.width = c.height = 256; var t = new THREE.CanvasTexture(c), g = new THREE.PlaneGeometry(170, 170); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; g.rotateX(-Math.PI / 2); var m = K.mesh(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), { order: 1 }); m.renderOrder = 1; m.v = null; m.set = function (v, col) { var k = v + col; if (k === m.v) return; m.v = k; var x = c.getContext('2d'); x.clearRect(0, 0, 256, 256); x.fillStyle = col; x.globalAlpha = 0.6; x.font = '800 230px "Pretendard Variable",Pretendard,system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(v), 128, 140); t.needsUpdate = true; }; return m; }
  var dMe = digit(), dCp = digit();
  // 바닥
  var floor = K.std({ r: 0.9, key: 'hf', uni: { uT: UT, uNz: { value: K.noise }, uNi: Z.night }, vertHead: VH, vert: VV, fragHead: VH + 'uniform float uT, uNi; uniform sampler2D uNz; float h12(vec2 p){ return fract(sin(dot(p, vec2(12.7, 31.1))) * 437.58); } float fR;\n',
    frag: '{ vec2 p = vW.xz; float n = texture2D(uNz, p * .0008).r, m = texture2D(uNz, p * .005).g, k = texture2D(uNz, p * .021).b; vec3 c; fR = .9;' +
      ' if (uT < .5) { c = vec3(.16, .13, .24) * (.8 + .4 * k); vec2 g = p / 130., id = floor(g), f = (fract(g) - .5) * 130.; float h = h12(id); vec2 o = vec2(h12(id + 3.) - .5, h12(id + 7.) - .5) * 40.; f -= o; float s = h < .4 ? abs(length(f) - 24.) - 5. : h < .7 ? max(abs(f.x + f.y * .5), abs(f.y)) - 17. : abs(f.y - sin(f.x * .12) * 12.) - 6. + step(34., abs(f.x)) * 40.; vec3 q = h < .25 ? vec3(.86, .36, .26) : h < .5 ? vec3(.22, .62, .66) : h < .75 ? vec3(.92, .70, .26) : vec3(.56, .36, .70); c = mix(c, q * (.75 + .3 * k), smoothstep(1.5, -1.5, s)); }' +
      ' else if (uT < 1.5) { vec3 sand = mix(vec3(.80, .66, .42), vec3(.90, .78, .54), n) * (.86 + .2 * m); float dk = step(max(abs(p.x) - 480., abs(p.y) - 640.), 0.); float pl = fract(p.x / 62.); vec3 wd = mix(vec3(.56, .38, .23), vec3(.70, .50, .32), h12(floor(vec2(p.x / 62., p.y / 420. + floor(p.x / 62.) * .37)))) * (.8 + .4 * texture2D(uNz, p * vec2(.02, .0016)).r); wd *= 1. - .5 * smoothstep(.06, .0, min(pl, 1. - pl)); c = mix(sand, wd, dk); }' +
      ' else if (uT < 2.5) { c = mix(vec3(.82, .88, .96), vec3(.97, .98, 1.), n) * (.9 + .14 * m); }' +
      ' else if (uT < 3.5) { vec2 g = fract(p / 120.) - .5; c = mix(vec3(.52, .46, .46), vec3(.62, .55, .53), h12(floor(p / 120.))) * (.84 + .26 * m); c *= 1. - .3 * smoothstep(.47, .5, max(abs(g.x), abs(g.y))); }' +
      ' else { float r = length(p * vec2(1., .72)); c = mix(vec3(.10, .15, .32), vec3(.20, .30, .56), smoothstep(900., 200., r)) * (.9 + .2 * m); c = mix(c, vec3(.85, .64, .22), smoothstep(5., 3., abs(r - 480.))); fR = .35; } diffuseColor.rgb = c; }',
    rgh: ' roughnessFactor = fR;' });
  var flg = new THREE.PlaneGeometry(4200, 4200); flg.rotateX(-Math.PI / 2); K.mesh(flg, floor, { recv: 1, p: [0, -172, 0] });
  // 방패 문
  var gm = new THREE.MeshStandardMaterial({ color: 0x4a9bf0, transparent: true, opacity: 0.55, roughness: 0.1, emissive: 0x2a6fd0, emissiveIntensity: 0.5 }), gd = [K.mesh(new THREE.BoxGeometry(1, 34, 9), gm), K.mesh(new THREE.BoxGeometry(1, 34, 9), gm)];

  /* ---------- 주변 배치 ---------- */
  var SK = ['#f2c8a4', '#e0a878', '#b87a50', '#8a5636', '#f6d4b8'].map(col), CL = ['#d8503f', '#3f86c8', '#f0b63c', '#4f9f66', '#8a62b8', '#f2ece0', '#e58a4a', '#43a5a5'].map(col), HR = ['#2a2224', '#5a3a26', '#a8703a', '#1c1c22', '#d8a860'].map(col); function col(c) { return new THREE.Color(c); }
  function h1(i, k) { var x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }
  var joy = [0, 0]; // 신난 정도 [나, 상대]
  function person(x, z, i, tm, s) { var j = Math.max(joy[0], joy[1] * 0.6), hop = Math.abs(Math.sin(tm * 9 + i * 1.7)) * 46 * j + Math.sin(tm * 2 + i) * 2, a = Math.atan2(-x, -z * 0.35), y = -172 + hop; s = s || 1; P.pb.put(x, y, z, 0, a, Math.sin(tm * 9 + i) * 0.12 * j, s, s, s, CL[(h1(i, 1) * 8) | 0]); P.ph.put(x, y, z, 0, a, 0, s, s, s, SK[(h1(i, 2) * 5) | 0]); P.pr.put(x, y, z, 0, a, 0, s, s, s, HR[(h1(i, 3) * 5) | 0]); P.pe.put(x, y, z, 0, a, 0, s, s, s); blob.put(x, -170, z, 0, 0, 0, 130 * s, 1, 130 * s); }
  function surround(t, tm, duo) {
    var i, s; for (s = -1; s < 2; s += 2) for (i = 0; i < 6; i++) person(s * (420 + h1(i, s + 5) * 50), -400 + i * 160 + h1(i, s + 9) * 40, i + (s > 0 ? 10 : 0), tm, 1.05 + h1(i, s + 12) * 0.2);
    if (t === 0) for (s = -1; s < 2; s += 2) for (i = 0; i < 6; i++) P.cab.put(s * 720, -172, -500 + i * 200, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0, 1.2, 1.2, 1.2, CL[(i * 3 + (s > 0 ? 1 : 4)) % 8]);
    else if (t === 1) { [[-640, -420], [660, 300], [-660, 480], [640, -560]].forEach(function (q, k) { P.palm.put(q[0], -172, q[1], 0, k * 2, 0, 1.1); }); [[620, -120], [-640, 60]].forEach(function (q, k) { P.para.put(q[0], -172, q[1], 0.06, 0, 0.05, 1, 1, 1, CL[k * 3]); }); }
    else if (t === 2) for (i = 0; i < 12; i++) P.pine.put((i % 2 ? 1 : -1) * (620 + h1(i, 1) * 160), -172, -600 + i * 110, 0, i, 0, 0.9 + h1(i, 2) * 0.5);
    else if (t === 3) { for (i = 0; i < 12; i++) P.bldg.put((i % 2 ? 1 : -1) * (1000 + h1(i, 1) * 200), -500 + h1(i, 2) * 260, -900 + i * 170, 0, 0, 0, 260, 700, 240, CL[(i * 5) % 8].clone().lerp(new THREE.Color('#6a5a64'), 0.7)); for (i = 0; i < 6; i++) P.pot.put((i % 2 ? 1 : -1) * 640, -172, -500 + i * 200); for (i = 0; i < 20; i++) { var u = i / 19; P.bulb.put((i % 2 ? 1 : -1) * 560, 160 - Math.sin(u * 9.42 % 3.14) * 50, -620 + u * 1240); } }
    else { for (s = -1; s < 2; s += 2) for (i = 0; i < 3; i++) P.seat.put(s * (640 + i * 130), -130 + i * 70, 0, 0, 0, 0, 130, 100 + i * 10, 1500, i % 2 ? '#33457c' : '#3f5594'); for (s = -1; s < 2; s += 2) for (i = 0; i < 16; i++) { var r = i % 2, x = s * (620 + r * 130), hop = Math.abs(Math.sin(tm * 8 + i * 2.1)) * 40 * Math.max(joy[0], joy[1]); var y = -80 + r * 75 + hop, z = -560 + i * 74, a = -s * Math.PI / 2, id = i + (s > 0 ? 60 : 30); P.pb.put(x, y, z, 0, a, 0, 0.9, 0.9, 0.9, CL[(h1(id, 1) * 8) | 0]); P.ph.put(x, y, z, 0, a, 0, 0.9, 0.9, 0.9, SK[(h1(id, 2) * 5) | 0]); P.pr.put(x, y, z, 0, a, 0, 0.9, 0.9, 0.9, HR[(h1(id, 3) * 5) | 0]); P.pe.put(x, y, z, 0, a, 0, 0.9); } }
  }

  /* ---------- 카메라 맞추기 ---------- */
  var FT = { k: '' }, V = new THREE.Vector3(), CP = [], xx, yy; [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) { CP.push([a * (HX + 46), 34, b * (HZ + 46)]); CP.push([a * (HX + 46), 0, b * (HZ + 46)]); }); });
  function place(d, tx, tz) { var c = Math.cos(FT.p) * d, y = Math.sin(FT.p) * d; if (FT.turn) { cam.position.set(tx + c, y, tz); cam.up.set(-1, 0, 0); } else { cam.position.set(tx, y, tz + c); cam.up.set(0, 0, -1); } cam.lookAt(tx, 0, tz); cam.updateMatrixWorld(); }
  function box() { var r = [9, -9, 9, -9]; CP.forEach(function (q) { V.set(q[0], q[1], q[2]).project(cam); r[0] = Math.min(r[0], V.x); r[1] = Math.max(r[1], V.x); r[2] = Math.min(r[2], V.y); r[3] = Math.max(r[3], V.y); }); return r; }
  function fit(duo) {
    var W = X.S.W, H = X.S.H, k = [W, H, duo].join(); if (k === FT.k) return; FT.k = k; FT.turn = W > H; FT.p = duo ? 1.38 : FT.turn ? 1.08 : 1.03; cam.aspect = W / H; cam.fov = 30; cam.updateProjectionMatrix();
    var R = FT.turn ? [-0.97, duo ? 0.97 : 0.86, -0.95, 0.95] : [-0.985, 0.985, -0.975, duo ? 0.80 : 0.70], lo = 700, hi = 6000, tx = 0, tz = 0, i, j, d, b;
    for (i = 0; i < 22; i++) { d = (lo + hi) / 2; for (j = 0; j < 4; j++) { place(d, tx, tz); b = box(); var ex = ((b[0] + b[1]) - (R[0] + R[1])) / 2, ey = ((b[2] + b[3]) - (R[2] + R[3])) / 2, sy = d * Math.tan(0.2618), sx = sy * cam.aspect; if (FT.turn) { tz -= ex * sx; tx -= ey * sy; } else { tx += ex * sx; tz -= ey * sy; } } place(d, tx, tz); b = box(); if (b[1] - b[0] > R[1] - R[0] || b[3] - b[2] > R[3] - R[2]) lo = d; else hi = d; }
    FT.d = hi; FT.tx = tx; FT.tz = tz;
  }
  A.G3D.hockeyPick = function (sx, sy) { if (!FT.d) return null; place(FT.d, FT.tx, FT.tz); V.set(sx / X.S.W * 2 - 1, 1 - sy / X.S.H * 2, 0.5).unproject(cam).sub(cam.position); if (V.y > -0.001) return null; var t = (10 - cam.position.y) / V.y; return { x: cam.position.x + V.x * t + HX, y: cam.position.z + V.z * t + 510 }; };

  /* ---------- 게임이 알려 준 일 ---------- */
  var sq = [0, 0], flashS = [0, 0], fall = [], gwS = [105, 105], rivK = 0, eyeS = 1;
  function events(L, s) {
    while (L && L.length) {
      var e = L.shift(), x = e.x == null ? 0 : e.x - HX, z = e.y == null ? 0 : e.y - 510, i;
      if (e.t === 'reset') { F.clear(); fall.length = 0; hist = []; joy = [0, 0]; }
      else if (e.t === 'hit') { if (e.p) sq[e.p - 1] = Math.max(sq[e.p - 1], 0.35 + e.k); F.sparks(x, 10, z, 4 + e.k * 16, 160 + e.k * 460, e.k > 0.6 ? '#ff9a3a' : '#ffc27a', 0.28, 2.2 + e.k * 1.6, 0.3); if (e.k > 0.4) F.puff(x, 8, z, { c: '#ffffff', s: 14, s2: 40 + e.k * 60, l: 0.3, a: 0.6 }); if (e.k > 0.6) for (i = 0; i < 7; i++) F.puff(x, 6, z, { c: '#dfe6ee', s: 9, s2: 34, l: 0.35, vx: (Math.random() - 0.5) * 420, vz: (Math.random() - 0.5) * 420, a: 0.55 }); }
      else if (e.t === 'wall') { var nx = e.s === 1 ? 1 : e.s === 2 ? -1 : 0, nz = e.s === 3 ? 1 : e.s === 4 ? -1 : 0; x -= nx * 22; z -= nz * 22; for (i = 0; i < 3 + e.k * 6; i++) F.spark(x, 12, z, nx * (100 + Math.random() * 300) + (Math.random() - 0.5) * 260, Math.random() * 180, nz * (100 + Math.random() * 300) + (Math.random() - 0.5) * 260, '#ffb870', 0.25, 2.2, 0.5); }
      else if (e.t === 'goal') { var k = e.mine ? 0 : 1, gz = e.mine ? -HZ : HZ; fall.push({ x: x, z: gz, y: 0, t: 0, s: e.mine ? -1 : 1 }); joy[k] = 1.25; flashS[e.mine ? 1 : 0] = 1; F.ring(x, 8, gz, 190, e.mine ? '#8fd0ff' : '#ffb0a0', 0.5, 0, 1.1); var cs = e.mine || s.duo ? ['#e8432f', '#ffd23f', '#2f8fd0', '#3fae6a', '#fff'] : [s.rc, '#ffffff', '#8a929a']; F.shards(2, -HX, 40, gz, 34, 620, 13, cs, 2, 420); F.shards(2, HX, 40, gz, 34, 620, 13, cs, 2, 420); }
      else if (e.t === 'end') { joy[e.mine ? 0 : 1] = 2.2; for (i = -1; i < 2; i++) F.shards(2, i * 220, 60, e.mine ? 200 : -200, 26, 700, 14, ['#e8432f', '#ffd23f', '#2f8fd0', '#3fae6a', '#fff'], 2.4, 560); }
      else if (e.t === 'item') { F.ring(x, 14, z, 130, ICOL[e.k], 0.45, 1, 1.1); F.shards(0, x, 14, z, 16, 360, 9, [ICOL[e.k], '#fffaf0'], 0.9, 260); F.sparks(x, 14, z, 14, 320, ICOL[e.k], 0.4, 3, 0.3); }
      else if (e.t === 'item+') F.ring(x, 6, z, 80, '#ffd98a', 0.4, 1, 0.8);
      else if (e.t === 'block') { z = e.side === 1 ? HZ : -HZ; F.shards(0, x, 16, z, 26, 420, 11, ['#8fc4ff', '#d8ecff', '#4a9bf0'], 1, 220); F.ring(x, 14, z, 120, '#8fc4ff', 0.4, 0, 1); }
      else if (e.t === 'serve') { for (i = 0; i < 10; i++) { var a = i / 10 * 6.28; F.puff(x, 4, z, { c: '#ffffff', s: 10, s2: 36, l: 0.4, vx: Math.cos(a) * 200, vz: Math.sin(a) * 200, a: 0.6 }); } }
    }
  }

  /* ---------- 매 프레임 ---------- */
  var th = -1, rc = new THREE.Color(), BLUE = new THREE.Color('#2a74c8'), RED = new THREE.Color('#d2402f'), PK = new THREE.Color('#d23a30'), PF = new THREE.Color('#ff7a24'), TR = new THREE.Color('#b8c6d6'), TF = new THREE.Color('#ff9a4a'), RC1 = new THREE.Color(), BC1 = new THREE.Color();
  function update(s, dt, o, tm) {
    if (s.state === 'paused') dt = 0; var i, q, k, two = s.duo, ready = s.state === 'ready' || !s.me, t = s.theme; if (t !== th) { th = t; UT.value = t; US.value.set(ICE[t]); RC1.set(RAIL[t]); BC1.set(BODY[t]); Z.set(t, t, 0); } 
    rc.set(two ? '#d2402f' : s.rc); UR.value.copy(rc); fit(two);
    for (i in P) P[i].begin(); blob.begin(); glow.begin(); trail.begin(); events(s.ev, s); joy[0] = Math.max(0, joy[0] - dt * 0.75); joy[1] = Math.max(0, joy[1] - dt * 0.75);
    // 판
    P.rail.put(0, 0, 0, 0, 0, 0, 1, 1, 1, RC1); P.body.put(0, 0, 0, 0, 0, 0, 1, 1, 1, BC1);
    for (i = 0; i < 2; i++) { var sg = i ? -1 : 1, open = s.fx && s.fx.big && s.fx.big[i ? 2 : 1] > 0 ? 168 : 105, gz = sg * (HZ + 23); gwS[i] = K.damp(gwS[i], open, 9, dt); P.shut.put(gwS[i], 0, gz, 0, 0, 0, 1, 1, 1, RC1); P.shut.put(-gwS[i], 0, gz, 0, Math.PI, 0, 1, 1, 1, RC1); P.slot.put(0, 0, gz, 0, i ? Math.PI : 0, 0); flashS[i] = Math.max(0, flashS[i] - dt * 1.3); BC1.copy(i ? rc : BLUE).lerp(PF.setHex(0xfff2c0), flashS[i] * (Math.sin(tm * 40) * 0.5 + 0.5)); P.bar.put(0, 0, sg * (HZ + 26), 0, 0, 0, 1, 1, 1, BC1);
      var on = s.fx && s.fx.guard && s.fx.guard[i ? 2 : 1] > 0; gd[i].visible = !!on; if (on) { gd[i].position.set(0, 14, sg * (HZ + 3)); gd[i].scale.x = gwS[i] * 2; } }
    PF.set('#ff7a24'); BC1.set(BODY[t]); gm.opacity = 0.5 + Math.sin(tm * 6) * 0.12;
    dMe.set(s.sMe || 0, '#2a74c8'); dCp.set(s.sCpu || 0, '#' + rc.getHexString()); dMe.position.set(0, 0.6, 205); dCp.position.set(0, 0.6, -205); var rot = FT.turn ? Math.PI / 2 : 0; dMe.rotation.y = rot; dCp.rotation.y = two && !FT.turn ? Math.PI : rot; dMe.visible = dCp.visible = !ready;
    // 말렛
    var ms = ready ? [{ x: HX + Math.sin(tm * 1.1) * 90, y: 800 + Math.sin(tm * 0.7) * 30 }, { x: HX + Math.sin(tm * 1.3 + 2) * 90, y: 230 + Math.sin(tm * 0.9) * 30 }] : [s.me, s.cpu];
    for (i = 0; i < 2; i++) { q = ms[i]; sq[i] = Math.max(0, sq[i] - dt * 5); var sc = 1 + Math.sin(sq[i] * 9) * sq[i] * 0.10; P.mal.put(q.x - HX, 0.6, q.y - 510, A.clamp((q.vy || 0) * 0.00006, -0.08, 0.08), 0, A.clamp(-(q.vx || 0) * 0.00006, -0.08, 0.08), sc, 2 - sc, sc, i ? rc : BLUE); blob.put(q.x - HX, 0.7, q.y - 510, 0, 0, 0, 122, 1, 122); if (s.fx && s.fx.slow && s.fx.slow[i + 1] > 0) P.turt.put(q.x - HX, 2, q.y - 510, 0, i ? 0 : Math.PI, Math.sin(tm * 5) * 0.08); }
    // 퍽과 자국
    var fire = s.fx && s.fx.fire > 0, pk = ready ? [{ x: HX + Math.sin(tm * 1.7) * 190, y: 510 + Math.sin(tm * 1.1) * 190, sp: 500 }] : s.pucks || [];
    for (i = 0; i < pk.length; i++) { q = pk[i]; var px = q.x - HX, pz = q.y - 510, sp = q.sp || 0, dy = q.born != null && q.born < 0.25 && !ready ? (0.25 - q.born) * 300 : 0; P.puck.put(px, 1.2 + dy, pz, 0, tm * 3, 0, 1, 1, 1, fire ? PF : PK); blob.put(px, 0.7, pz, 0, 0, 0, 76, 1, 76); if (dt && sp > 260) hist.push([px, pz, 0, fire ? 1 : A.clamp((sp - 260) / 1200, 0.1, 1), fire]); if (dt && fire && sp > 100) { F.puff(px, 12, pz, { hot: 1, s: 34, s2: 10, l: 0.28, vx: (Math.random() - 0.5) * 60, vz: (Math.random() - 0.5) * 60, vy: 60, a: 0.85 }); } else if (dt && sp > 1150 && Math.random() < 0.6) F.puff(px, 6, pz, { c: t === 2 ? '#ffffff' : '#e2e8ee', s: 10, s2: 34, l: 0.35, vx: (Math.random() - 0.5) * 130, vz: (Math.random() - 0.5) * 130, a: 0.4 }); }
    for (i = hist.length - 1; i >= 0; i--) { q = hist[i]; q[2] += dt; if (q[2] > 0.2) { hist.splice(i, 1); continue; } var w = (1 - q[2] / 0.2) * 22 * (0.5 + q[3] * 0.5); trail.put(q[0], 0.9, q[1], 0, 0, 0, w, 1, w, q[4] ? TF : TR); }
    for (i = fall.length - 1; i >= 0; i--) { q = fall[i]; q.t += dt; q.z += q.s * 170 * dt; q.y -= 260 * q.t * dt * 2.4; if (q.t > 0.6) { fall.splice(i, 1); continue; } P.puck.put(q.x, q.y, q.z, q.s * q.t * 1.6, tm * 6, 0, 1, 1, 1, PK); }
    // 아이템
    for (k in IT) IT[k].visible = false; (s.items || []).forEach(function (it) { var g = IT[it.k], e = Math.min(1, it.age * 4), b = it.t < 2 && Math.floor(tm * 8) % 2; if (b) return; g.visible = true; g.position.set(it.x - HX, 3 + Math.abs(Math.sin(it.age * 3)) * 9, it.y - 510); g.rotation.y = rot + Math.sin(it.age * 2) * 0.25; g.scale.setScalar(e * (1.08 + Math.sin(it.age * 6) * 0.04)); blob.put(it.x - HX, 0.7, it.y - 510, 0, 0, 0, 86, 1, 86); });
    // 구경꾼, 상대 로봇
    surround(t, tm, two); if (!two) { rivK = K.damp(rivK, joy[1] > 0.1 ? 1 : joy[0] > 0.1 ? -1 : 0, 8, dt); var rx = ms[1].x - HX, ry = -36 + Math.max(0, rivK) * Math.abs(Math.sin(tm * 11)) * 46 + Math.sin(tm * 2.4) * 3, rz = -HZ - 108, ra = rivK < -0.2 ? Math.sin(tm * 16) * 0.22 * -rivK : 0; P.riv.put(rx * 0.5, ry, rz, rivK < 0 ? -rivK * 0.22 : 0, ra + rx * 0.0006, 0, 0.92, 0.92, 0.92, rc); eyeS = K.damp(eyeS, Math.sin(tm * 0.9) > 0.985 ? 0.1 : rivK < -0.2 ? 0.35 : 1, 18, dt); eyeR.visible = true; eyeR.position.set(rx * 0.5 + Math.sin(ra) * 50, ry + 109 + (rivK < 0 ? rivK * 12 : 0), rz + 50.5); eyeR.rotation.set(rivK < 0 ? -rivK * 0.22 : 0, ra + rx * 0.0006, 0); eyeR.scale.set(0.92, 0.92 * eyeS, 0.92); } else eyeR.visible = false;
    if (t === 2 && dt && Math.random() < dt * 14) F.puff((Math.random() - 0.5) * 900, 320, (Math.random() - 0.5) * 1000, { c: '#ffffff', s: 7, s2: 7, l: 2.4, vy: -160, vx: 20, a: 0.9, drag: 0 });
    F.floor = 1; K.tick(dt); for (i in P) P[i].end(); blob.end(); glow.end(); trail.end();
    place(FT.d, FT.tx, FT.tz); cam.position.x += o[0] * 1.2; cam.position.z += o[1] * 1.2; cam.updateMatrixWorld(); if (FT.turn) K.sunDir.x = Math.abs(K.sunDir.x) * 0.8; else K.sunDir.x = -Math.abs(K.sunDir.x); sun.follow(0, 0, 0); K.look.flash[3] = Math.max(0, K.look.flash[3] - dt);
  }
  X.camera = cam;
  return { camera: cam, update: update, render: K.render, warm: K.warm(), lighter: K.lighter, map: function (x, y) { return K.proj(x - HX, 40, y - 510); } };
});
