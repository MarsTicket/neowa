/* 하이웨이 질주 3D 장면: 해안 → 단풍 산 → 사막 → 밤 도심 → 설산 (게임 규칙은 docs/tools/games/lanes.js, 그림은 여기)
   - 좌표: 내 차가 (x, 0, 0). 게임의 y-780 = z(화면 쪽이 +), 차선 간격 120 = 62
   - 길가 물건은 '출발점부터의 거리'로 자리를 정함(zoneAt). 그래서 터널 너머에는 다음 코스가 이미 서 있음
   - 길이 휘고 오르내리는 것은 셰이더가 그림만 휘게 함(K.bend). 판정은 곧은 길 그대로 */
Arcade.G3D.define('lanes', function (X) {
  'use strict';
  var THREE = X.THREE, A = Arcade, scene = X.scene, LW = 62 / 120, PY = 780;
  var K = A.G3D.kit(X, { seed: 5, gravity: -900, bend: 1, look: { sat: 1.2, con: 1.1, vig: 0.3, bloom: 0.5, th: 1.1 } }), HI = K.hi, F = K.fx, B = K.build;
  var cam = K.cam = new THREE.PerspectiveCamera(60, 1, 8, 9000); K.bend.value.z = 60;
  var Z = K.zones([
    { top: '#1f7ad6', hor: '#b4def5', bot: '#7fa6b8', sun: '#fff0cf', sk: 1.6, dir: [0.5, 0.75, 0.45], sd: [-0.45, 0.42, -0.8], li: 3.5, lc: '#fff0d6', he: 1.75, hs: '#d4e2f2', hg: '#a89a80', cd: 0.47, cc: '#ffffff', cs: '#9db7d2', ex: 1, fd: 0.00016 },
    { top: '#2f7fcb', hor: '#e6e3cf', bot: '#a08a68', sun: '#ffdf9e', sk: 1.8, dir: [0.7, 0.5, 0.4], sd: [0.55, 0.32, -0.8], li: 3.6, lc: '#ffdba4', he: 1.7, hs: '#e2dfd8', hg: '#9a7c54', cd: 0.46, cc: '#fff6e4', cs: '#b3aaa6', ex: 1, fd: 0.0002 },
    { top: '#5a5fae', hor: '#ff9d5c', bot: '#b06a48', sun: '#ff8f45', sk: 2.6, dir: [-0.75, 0.32, 0.35], sd: [-0.25, 0.10, -1], li: 3.8, lc: '#ffa765', he: 1.75, hs: '#d9b3b4', hg: '#b07850', cd: 0.44, cc: '#ffb98a', cs: '#94628c', ex: 1.05, fd: 0.00018 },
    { top: '#0e1a38', hor: '#4b5f8c', bot: '#262f45', sun: '#d6e2ff', sk: 0.6, dir: [0.35, 0.8, 0.4], sd: [0.4, 0.5, -0.8], li: 1.7, lc: '#c3d2f6', he: 1.7, hs: '#93a4c8', hg: '#7a6c70', cd: 0.5, cc: '#7f91b8', cs: '#28324e', ex: 1.3, fd: 0.00022, ev: 1.5, sa: 0.92, co: 1.05, ni: 1 },
    { top: '#5f8fd0', hor: '#f3d9d8', bot: '#c8d2e0', sun: '#ffe0cc', sk: 1.4, dir: [0.65, 0.45, 0.4], sd: [0.5, 0.2, -0.85], li: 2.8, lc: '#ffe4d2', he: 1.7, hs: '#dbe2f2', hg: '#c2c6d2', cd: 0.45, cc: '#fff2f0', cs: '#a9b0d2', ex: 0.92, fd: 0.00026 }], { sat: 1.18, con: 1.1 });
  var sun = K.sun({ c: '#fff', i: 3.5, dir: [0.5, 0.75, 0.45], area: [420, 620], far: 2200, soft: 2, nb: 0.8, bias: -0.0007 });
  var SC = { value: 0 }, ZN = { value: 0 }, HL = { value: new THREE.Vector4() }; // 거리, 코스, 전조등(x, 세기)

  /* ---------- 재질 ---------- */
  var solid = K.std({ vc: 1, bend: 1, grain: [60, 0.12, 0.1] }), glossy = K.std({ vc: 1, bend: 1, key: 'gl' }), leaf = K.std({ vc: 1, bend: 1, wind: 0.02, grain: [40, 0.22, 0.05], key: 'lf' });
  var fac = K.facade({ night: Z.night, bend: 1, scale: 2.9 });
  var DGL = 'uniform float uSc; uniform float uZn; varying vec3 vW; varying vec3 vWn;\n';
  // 땅: 코스마다 색과 높낮이가 다름. 길 옆 170까지는 평평
  var HGL = 'uniform sampler2D uNz; float hgt(vec2 p){ float ax = abs(p.x), s = smoothstep(190., 900., ax); vec2 q = vec2(p.x, p.y - uSc) * .00042; float n = texture2D(uNz, q).r * .7 + texture2D(uNz, q * 2.9 + .4).g * .35; float h; if (uZn < .5) { h = p.x < 0. ? -90. * smoothstep(170., 330., ax) : s * (n * 420. - 40.); } else if (uZn < 1.5) h = s * (n * 620. - 90.); else if (uZn < 2.5) h = s * (n * 150. - 20.); else if (uZn < 3.5) h = 0.; else h = s * (n * 700. - 90.); return h - 3.; }\n';
  var ground = K.std({ r: 0.95, key: 'grd', bend: 1, uni: { uSc: SC, uZn: ZN, uNz: { value: K.noise } }, vertHead: DGL.replace('varying vec3 vWn;', 'varying vec3 vWn;') + HGL,
    vert: ' { vec2 p = position.xz; float h0 = hgt(p), hx = hgt(p + vec2(30., 0.)), hz = hgt(p + vec2(0., 30.)); transformed.y = h0; vWn = normalize(vec3(h0 - hx, 30., h0 - hz)); vNormal = normalize(normalMatrix * vWn); vW = transformed; }',
    fragHead: DGL + 'uniform sampler2D uNz;\n',
    frag: '{ vec2 p = vec2(vW.x, vW.z - uSc); float n = texture2D(uNz, p * .0021).r, m = texture2D(uNz, p * .013).g, k = texture2D(uNz, p * .07).b, st = 1. - smoothstep(.72, .93, vWn.y); vec3 c;' +
      ' if (uZn < .5) { c = mix(vec3(.30, .44, .14), vec3(.46, .56, .22), n) * (.7 + .5 * m); c = mix(c, vec3(.46, .40, .33), st); if (vW.x < 0.) { float s = smoothstep(150., 200., -vW.x); c = mix(c, vec3(.83, .74, .55) * (.86 + .22 * m), s); c *= mix(1., .62, smoothstep(-24., -34., vW.y)); } }' +
      ' else if (uZn < 1.5) { c = mix(vec3(.40, .34, .13), vec3(.62, .36, .12), smoothstep(.35, .65, m)); c = mix(c, vec3(.36, .42, .15), smoothstep(.5, .7, n)); c *= .7 + .5 * k; c = mix(c, vec3(.42, .36, .31), st); }' +
      ' else if (uZn < 2.5) { c = mix(vec3(.72, .40, .21), vec3(.86, .56, .32), n) * (.82 + .3 * m); c *= .92 + .14 * sin(p.y * .05 + n * 18. + p.x * .02); }' +
      ' else if (uZn < 3.5) { c = vec3(.20, .21, .23) * (.8 + .4 * m); vec2 g = abs(fract(p / vec2(80., 80.)) - .5); c *= 1. - .25 * smoothstep(.47, .5, max(g.x, g.y)); }' +
      ' else { c = mix(vec3(.80, .85, .93), vec3(.95, .96, .98), n) * (.9 + .14 * m); c = mix(c, vec3(.36, .37, .41), smoothstep(.35, .8, st) * .8); } diffuseColor.rgb = c; }' });
  // 바다: 잔물결로 하늘과 해를 비춤
  var sea = K.std({ c: '#0f6f8c', r: 0.10, key: 'sea', bend: 1, uni: { uSc: SC }, vertHead: DGL, vert: ' vW = (modelMatrix * vec4(position, 1.)).xyz; vWn = normal;', fragHead: DGL + 'uniform sampler2D uNz; uniform float uTm; float foam;\n',
    frag: '{ vec2 p = vec2(vW.x, vW.z - uSc); float d = smoothstep(-300., -1100., vW.x), n = texture2D(uNz, p * .0011 + uTm * .004).r; diffuseColor.rgb = mix(vec3(.10, .62, .64), vec3(.015, .17, .32), clamp(d + (n - .5) * .6, 0., 1.)); float w = sin(vW.x * .05 + uTm * 1.1 + texture2D(uNz, p * .003).r * 9.); foam = smoothstep(-330., -262., vW.x) * smoothstep(.25, .9, w * .5 + .5 + texture2D(uNz, p * .012).b * .5 - .2); foam += smoothstep(.70, .78, texture2D(uNz, p * .006 + uTm * .006).b) * .25; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93), clamp(foam, 0., .9)); }',
    rgh: ' roughnessFactor = mix(.10, .8, clamp(foam, 0., 1.));',
    nrm: ' { vec2 p = vec2(vW.x, vW.z - uSc); vec2 a = texture2D(uNz, p * .006 + vec2(uTm * .010, uTm * .006)).rg + texture2D(uNz, p * .017 - vec2(uTm * .012, -uTm * .015)).gr - 1.; float fd = 1. / (1. + vViewPosition.z * .0012); normal = normalize(normal + mat3(viewMatrix) * vec3(a.x, 0., a.y) * .9 * fd); }' });
  // 길: 차선, 갓길, 이음매, 젖은 자국. 밤에는 전조등이 비춤
  var road = K.std({ r: 0.88, key: 'road', bend: 1, uni: { uSc: SC, uZn: ZN, uHL: HL }, vertHead: DGL, vert: ' vW = position; vWn = normal;', fragHead: DGL + 'uniform sampler2D uNz; uniform vec4 uHL; float rW;\n',
    frag: '{ vec2 p = vec2(vW.x, vW.z - uSc); float D = uSc - vW.z, n = texture2D(uNz, p * vec2(.006, .0022)).r, m = texture2D(uNz, p * .05).g, k = texture2D(uNz, p * .16).a; vec3 c = mix(vec3(.205, .21, .225), vec3(.27, .27, .275), n) * (.84 + .22 * m + .12 * k); float ax = abs(p.x);' +
      ' float tr = exp(-pow((mod(p.x + 93., 62.) - 31. ) / 9., 2.) * 0.) * 0.; vec2 w = vec2(fwidth(p.x), fwidth(p.y)) + .3; float lx = abs(mod(p.x + 31., 62.) - 31.); float wt = exp(-pow((abs(mod(p.x + 31., 62.) - 31.) - 14.) / 6., 2.)); c *= 1. - wt * .12;' +
      ' float ds = smoothstep(.0, w.y / 110. + .01, fract(D / 110.)) * smoothstep(.46 + w.y / 110., .46, fract(D / 110.)); float ln = smoothstep(1.7 + w.x, 1.7, abs(ax - 31.)) * ds; float ed = smoothstep(1.9 + w.x, 1.9, abs(ax - 97.)); float pa = .78 + .3 * m; float mk = clamp(ln + ed, 0., 1.) * pa; c = mix(c, uZn > 1.5 && uZn < 2.5 ? vec3(.95, .74, .22) : vec3(.93, .92, .88), mk);' +
      ' float rs = smoothstep(104., 106., ax) * smoothstep(114., 112., ax) * step(.5, fract(D / 9.)); c = mix(c, c * .55, rs); c = mix(c, vec3(.42, .39, .35) * (.8 + .4 * m), smoothstep(118., 121., ax)); if (uZn > 3.5) c = mix(c, vec3(.88, .92, .97), smoothstep(.45, .8, smoothstep(92., 128., ax) + (n - .5) * .8) * .92);' +
      ' rW = smoothstep(.54, .70, texture2D(uNz, p * vec2(.004, .0012) + .3).g) * (uZn > 2.5 && uZn < 3.5 ? 1. : .35); c *= 1. - rW * .25; diffuseColor.rgb = c; }',
    rgh: ' roughnessFactor = mix(roughnessFactor, .16, rW);',
    emis: ' { vec2 q = vec2(vW.x - uHL.x, -vW.z - 60.); float sp = 26. + q.y * .16; float hl = exp(-pow(q.x / sp, 2.)) * smoothstep(0., 60., q.y) * exp(-max(q.y, 0.) / 460.); totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .93, .78) * hl * uHL.y; }' });

  /* ---------- 자동차 ---------- */
  function side(pts, w, bev) { var g = K.plate(pts, w, bev, null, 2); g.rotateY(Math.PI / 2); return g; } // 옆모습을 폭만큼 밀어냄. x = 앞(-z)
  function archPts(cx, r, y) { var o = [], i; for (i = 0; i <= 8; i++) { var a = Math.PI * i / 8; o.push([cx + Math.cos(a) * r, y + Math.sin(a) * r]); } return o; } // 바퀴 자리 (앞에서 뒤로)
  function wheels(b, xs, us, r, w) { us.forEach(function (u) { [-1, 1].forEach(function (s) { var p = [s * xs, r, -u]; b.add(K.cyl(r, r, w, 18), { c: '#1b1c1f', r: 0.85, p: p, q: [0, 0, Math.PI / 2] }); b.add(K.cyl(r * 0.62, r * 0.62, w + 0.8, 14), { c: '#c5cbd2', r: 0.3, m: 0.85, p: p, q: [0, 0, Math.PI / 2] }); b.add(K.cyl(r * 0.2, r * 0.2, w + 1.4, 8), { c: '#3a3f46', p: p, q: [0, 0, Math.PI / 2] }); for (var k = 0; k < 5; k++) b.add(K.box(w + 1, r * 0.95, r * 0.13), { c: '#2a2d32', p: [p[0], p[1] + Math.cos(k * 1.2566) * r * 0.34, p[2] + Math.sin(k * 1.2566) * r * 0.34], q: [k * 1.2566, 0, 0], s: [1, 0.6, 1] }); }); }); }
  var GL = { c: '#141c26', r: 0.06, m: 0.1 }, DK = '#22262b';
  function sedan(k) {
    var b = B(), P = { paint: 1, c: '#ffffff', r: 0.22, m: 0.25 }, L = k === 1 ? 44 : 50, r = 8.6, wf = L - 18, wr = -L + 18, w = 45, roof = k === 1 ? 41 : 38, i;
    var body = [[-L + 1, 8], [-L, 19], [-L + 3, 25.5], [-L + 22, 27], [L - 24, 25], [L - 5, 21], [L, 15.5], [L - 1.5, 7]].concat(archPts(wf, r + 2, 7)).concat(archPts(wr, r + 2, 7));
    b.add(side(body, w, 3), Object.assign({ ao: [4, 20, 0.55] }, P));
    var cb = k === 1 ? [[-L + 5, 26], [-L + 13, roof - 1], [4, roof], [21, 25]] : [[-L + 14, 26], [-L + 27, roof - 1], [3, roof], [23, 25]];
    b.add(side(cb, 38, 3), GL);
    b.add(side([[cb[1][0] + 1, roof - 2], [cb[1][0] + 2, roof + 1], [2, roof + 1.6], [5, roof - 1]], 35, 1.2), P);
    [-1, 1].forEach(function (s) {
      [[cb[0], cb[1], 5.5], [[-9, 26], [-9, roof], 3], [cb[3], cb[2], 2.6]].forEach(function (q) { var a = q[0], c = q[1], dx = c[0] - a[0], dy = c[1] - a[1], l = Math.sqrt(dx * dx + dy * dy); b.add(K.box(1.6, l, q[2]), Object.assign({ p: [s * 18.4, (a[1] + c[1]) / 2, -(a[0] + c[0]) / 2], q: [-Math.atan2(dx, dy), 0, 0] }, P)); });
      b.add(K.box(6, 4, 5, 1.5, 1), Object.assign({ p: [s * 25, 27, -17] }, P)); b.add(K.box(0.6, 1.3, 9), { c: '#d8dde2', r: 0.3, m: 0.7, p: [s * 22.7, 21, 4] }); b.add(K.box(0.5, 15, 0.7), { c: DK, p: [s * 22.5, 17, -14] }); b.add(K.box(0.5, 15, 0.7), { c: DK, p: [s * 22.5, 17, 11] });
      b.add(K.box(11, 4, 3, 1.2, 1), { c: '#fffbe8', e: 1.1, r: 0.15, p: [s * 14.5, 17.5, -L + 1.6] }); b.add(K.box(12, 4.4, 2.4, 1, 1), { c: '#ff2a1c', e: 0.9, r: 0.2, p: [s * 14, 20.5, L - 0.6] });
    });
    b.add(K.box(18, 3.6, 2, 0.8, 1), { c: DK, r: 0.5, p: [0, 13, -L + 0.4] }); b.add(K.box(40, 4.5, 4, 1.5, 1), { c: DK, r: 0.6, p: [0, 9, L - 1.5] }); b.add(K.box(40, 4, 4, 1.5, 1), { c: DK, r: 0.6, p: [0, 8.5, -L + 2] }); b.add(K.box(13, 5, 1), { c: '#f3f4f0', p: [0, 14.5, L + 0.3] }); b.add(K.box(14, 1.6, 2.6), { c: '#ff2a1c', e: 0.6, p: [0, roof - 1.5, -cb[1][0] + 1] });
    wheels(b, 18.5, [wf, wr], r, 8); return b.done();
  }
  function suv() {
    var b = B(), P = { paint: 1, c: '#ffffff', r: 0.28, m: 0.2 }, L = 52, r = 10, i;
    b.add(side([[-L + 1, 11], [-L, 24], [-L + 2, 31], [L - 22, 31], [L - 4, 28], [L, 20], [L - 1, 10]].concat(archPts(L - 19, r + 2.4, 10)).concat(archPts(-L + 19, r + 2.4, 10)), 48, 3), Object.assign({ ao: [5, 24, 0.55] }, P));
    b.add(side([[-L + 3, 31], [-L + 7, 47], [8, 48], [24, 31]], 42, 3), GL); b.add(side([[-L + 5, 46], [-L + 6, 50], [7, 50.4], [11, 46.5]], 41, 1.5), P);
    [-1, 1].forEach(function (s) { [[-L + 6, 6], [-18, 3], [4, 3]].forEach(function (q) { b.add(K.box(1.6, 17, q[1]), Object.assign({ p: [s * 20.4, 39, -q[0]] }, P)); }); b.add(K.box(2, 2, 50, 0.8, 1), { c: '#c5cbd2', m: 0.8, r: 0.3, p: [s * 16, 52.6, 16] }); b.add(K.box(7, 6, 5, 1.5, 1), Object.assign({ p: [s * 27, 34, -19] }, P)); b.add(K.box(1, 5, 104), { c: DK, r: 0.7, p: [s * 24, 13, 0] }); b.add(K.box(11, 6, 3, 1.2, 1), { c: '#fffbe8', e: 1.1, p: [s * 16, 23.5, -L + 1.2] }); b.add(K.box(5, 13, 2.4, 1, 1), { c: '#ff2a1c', e: 0.9, p: [s * 20.4, 26, L - 0.4] }); });
    b.add(K.cyl(9.5, 9.5, 6, 18), { c: '#1b1c1f', r: 0.85, p: [0, 29, L + 2], q: [Math.PI / 2, 0, 0] }); b.add(K.cyl(5, 5, 6.6, 14), { c: '#c5cbd2', m: 0.8, r: 0.3, p: [0, 29, L + 2], q: [Math.PI / 2, 0, 0] }); b.add(K.box(22, 5, 2), { c: DK, p: [0, 18, -L + 0.4] }); b.add(K.box(46, 6, 5, 2, 1), { c: DK, r: 0.6, p: [0, 11, L - 1] }); b.add(K.box(46, 6, 5, 2, 1), { c: DK, r: 0.6, p: [0, 11, -L + 1] });
    wheels(b, 20, [L - 19, -L + 19], r, 9); return b.done();
  }
  function truck() {
    var b = B(), P = { paint: 1, c: '#ffffff', r: 0.35, m: 0.1 }, i;
    b.add(K.box(50, 72, 104, 3), { c: '#f3f1ea', r: 0.5, m: 0.05, p: [0, 56, 22], ao: [18, 60, 0.7] }); b.add(K.box(50.6, 12, 104.4), Object.assign({ p: [0, 40, 22] }, P)); b.add(K.box(50.8, 3, 104.6), Object.assign({ p: [0, 50, 22] }, P));
    for (i = 0; i < 2; i++) b.add(K.box(23, 64, 1), { c: '#dcdad2', r: 0.5, p: [i ? 12 : -12, 55, 74.4] }); [-6, 6].forEach(function (x) { b.add(K.box(1.4, 60, 1.6), { c: '#8b9299', m: 0.6, p: [x, 55, 75.2] }); }); b.add(K.box(48, 3, 1.4), { c: '#ff2a1c', e: 0.35, p: [0, 23, 74.6] });
    b.add(side([[30, 10], [30, 56], [36, 60], [62, 58], [73, 36], [75, 14], [74, 9]], 47, 3), Object.assign({ ao: [8, 30, 0.6] }, P)); b.add(side([[64, 55], [73.2, 37], [70, 36], [60, 55]], 40, 1), GL); [-1, 1].forEach(function (s) { b.add(K.box(1, 13, 16), Object.assign({ p: [s * 23.6, 46, -52] }, GL)); b.add(K.box(4, 13, 5, 1.5, 1), { c: DK, p: [s * 28, 46, -66] }); b.add(K.box(9, 5, 2.4), { c: '#fffbe8', e: 1.1, p: [s * 16, 20, -75.2] }); b.add(K.box(8, 5, 2), { c: '#ff2a1c', e: 0.9, p: [s * 18, 14, 75] }); });
    b.add(K.box(44, 8, 148), { c: DK, r: 0.7, p: [0, 14, 0] }); wheels(b, 20, [56, -30, -52], 11, 10); return b.done();
  }
  function rampTruck() { // 뒤가 땅까지 내려온 경사판. 노란 화살표
    var b = B(), i; b.add(side([[-92, 1], [-90, 4], [40, 46], [44, 46], [44, 38], [-60, 6]], 52, 1), { c: '#3f8fd0', c2: '#3f8fd0', r: 0.5, m: 0.3 });
    for (i = 0; i < 5; i++) { var u = -70 + i * 25, y = 4 + (u + 90) * 0.323 + 2.2; [-1, 1].forEach(function (s) { b.add(K.box(23, 1.6, 7), { c: '#ffd23f', e: 0.35, r: 0.5, p: [s * 9, y, -u], q: [0.313, s * 0.55, 0] }); }); }
    [-1, 1].forEach(function (s) { b.add(side([[-92, 1], [-90, 8], [42, 52], [46, 52], [46, 36], [-60, 2]], 3, 0.6), { c: '#f2f4f6', r: 0.4, p: [s * 27, 0, 0] }); for (i = 0; i < 6; i++) b.add(K.box(3.6, 4, 9), { c: '#e2382c', p: [s * 27, 10.5 + i * 7.2, 70 - i * 22.3], q: [0.313, 0, 0] }); });
    b.add(K.box(48, 8, 150), { c: DK, r: 0.7, p: [0, 12, -30] }); b.add(side([[48, 10], [48, 54], [54, 58], [78, 56], [90, 34], [92, 14], [91, 9]], 47, 3), { c: '#e8e4da', r: 0.35, ao: [8, 30, 0.6] }); b.add(side([[80, 53], [90, 35], [86, 34], [76, 53]], 40, 1), GL); [-1, 1].forEach(function (s) { b.add(K.box(9, 5, 2), { c: '#ff2a1c', e: 0.9, p: [s * 17, 9, 62] }); b.add(K.box(8, 6, 8, 2, 1), { c: '#ffae1c', e: 1.2, p: [s * 14, 61, -62] }); });
    wheels(b, 20, [72, 6, -18], 10, 10); return b.done();
  }
  function sport() {
    var b = B(), P = { c: '#f2662a', r: 0.18, m: 0.3 }, L = 53, r = 9.4, i;
    b.add(side([[-L + 2, 9], [-L, 18], [-L + 2, 25], [-L + 16, 27.5], [-20, 27], [14, 24], [L - 14, 19], [L - 2, 13], [L, 9.5], [L - 1, 6]].concat(archPts(L - 18, r + 2, 6)).concat(archPts(-L + 19, r + 2, 6)), 48, 4), Object.assign({ ao: [3, 18, 0.6] }, P));
    b.add(K.box(8, 13, 34, 5), Object.assign({ p: [22, 17, 33] }, P)); b.add(K.box(8, 13, 34, 5), Object.assign({ p: [-22, 17, 33] }, P)); b.add(K.box(8, 9, 28, 4), Object.assign({ p: [22, 15, -34] }, P)); b.add(K.box(8, 9, 28, 4), Object.assign({ p: [-22, 15, -34] }, P));
    b.add(side([[-L + 13, 26], [-24, 35], [-6, 36.5], [21, 23.5]], 36, 4), GL); b.add(side([[-25, 33.5], [-23, 37], [-7, 38], [-1, 35.5]], 31, 1.5), P);
    [-6.5, 6.5].forEach(function (x) { b.add(side([[-L - 0.4, 18], [-L + 1.6, 25.8], [-L + 16, 28.4], [-L + 20, 28.2], [-L + 20, 25]], 5, 0.4), { c: '#fbf7ee', r: 0.25, p: [x, 0, 0] }); b.add(side([[-26, 33], [-23.6, 37.7], [-7, 38.7], [-1, 36]], 5, 0.3), { c: '#fbf7ee', r: 0.25, p: [x, 0, 0] }); b.add(side([[12, 22], [12, 24.8], [L - 14, 19.8], [L - 1.6, 13.5], [L - 2, 10]], 5, 0.3), { c: '#fbf7ee', r: 0.25, p: [x, 0, 0] }); });
    b.add(K.box(50, 2.4, 11, 1, 1), Object.assign({ p: [0, 37.5, 47], q: [0.1, 0, 0] }, P)); [-1, 1].forEach(function (s) { b.add(K.box(2, 12, 7), { c: DK, p: [s * 17, 31.5, 46] }); b.add(K.box(2, 7, 12), Object.assign({ p: [s * 25, 38, 47] }, P)); b.add(K.box(13, 3, 3, 1, 1), { c: '#fffbe8', e: 1.6, p: [s * 15.5, 15.6, -L + 4.6], q: [0, s * 0.25, 0] }); b.add(K.box(16, 3.4, 2.4, 1, 1), { c: '#ff2314', e: 1.3, p: [s * 13, 21.5, L + 0.6] }); b.add(K.cyl(3.4, 3.4, 6, 14), { c: '#9aa1a8', m: 0.9, r: 0.25, p: [s * 9, 10, L], q: [Math.PI / 2, 0, 0] }); b.add(K.cyl(2.4, 2.4, 6.4, 12), { c: '#101214', p: [s * 9, 10, L], q: [Math.PI / 2, 0, 0] }); b.add(K.box(6, 4, 5, 1.5, 1), Object.assign({ p: [s * 25, 27, -13] }, P)); });
    b.add(K.box(46, 7, 5, 2, 1), { c: DK, r: 0.5, p: [0, 8.5, L - 1.4] }); b.add(K.box(48, 2, 9, 0.8, 1), { c: DK, r: 0.4, p: [0, 5, -L + 1] }); b.add(K.box(24, 4, 2), { c: DK, p: [0, 9.5, -L + 0.6] }); wheels(b, 20.5, [L - 18, -L + 19], r, 10); return b.done();
  }

  /* ---------- 길가 물건 ---------- */
  function blobTree(cs, h, n, r) { var b = B().add(K.cyl(4, 6.5, h, 9), { c: '#5d4433', c2: '#7a5b43', r: 0.95, p: [0, h / 2, 0] }); for (var i = 0; i < n; i++) b.add(K.rough(K.ball(r * (0.75 + 0.35 * ((i * 37 % 10) / 10)), 18, 13), 0.055, 6 / r, i * 1.7), { c: cs[i % cs.length], r: 0.95, paint: 1, p: [Math.cos(i * 2.4) * r * 0.62 * (i ? 1 : 0), h + r * 0.35 + (i % 3) * r * 0.42, Math.sin(i * 2.4) * r * 0.62 * (i ? 1 : 0)], ao: [h - r * 0.7, h + r * 1.5, 0.42] }); return b.done(); }
  function palm() { var b = B(), i, j; for (i = 0; i < 7; i++) b.add(K.cyl(4.6 - i * 0.28, 5.4 - i * 0.28, 22, 9), { c: i % 2 ? '#9a7a58' : '#8a6a4a', r: 0.95, p: [Math.pow(i / 7, 2) * 26, 10 + i * 20, 0], q: [0, 0, -i * 0.045] });
    for (i = 0; i < 9; i++) { var g = new THREE.PlaneGeometry(78, 17, 7, 2), p = g.attributes.position; for (j = 0; j < p.count; j++) { var u = (p.getX(j) + 39) / 78, w = p.getY(j); p.setXYZ(j, u * 74, 16 * Math.sin(u * 2.5) - u * u * 46 - Math.abs(w) * 0.55, w * (1 - u * 0.85) * (0.4 + 1.6 * Math.min(1, u * 3))); } g.computeVertexNormals(); b.add(g, { c: '#3f8a35', c2: '#6fb04a', r: 0.8, p: [26, 146, 0], q: [0, i * 0.698 + (i % 2) * 0.2, (i % 3 - 1) * 0.22] }); }
    b.add(K.ball(5, 10, 8), { c: '#7a5230', p: [22, 141, 6] }).add(K.ball(5, 10, 8), { c: '#7a5230', p: [31, 140, -4] }); return b.done(); }
  function pine(snow) { var b = B().add(K.cyl(4, 6, 34, 8), { c: '#5d4433', r: 0.95, p: [0, 16, 0] }); for (var i = 0; i < 5; i++) { b.add(K.rough(new THREE.ConeGeometry(40 - i * 7, 44 - i * 2, 14, 3), 0.045, 0.16, i), { c: '#24533a', c2: snow ? '#6d8f84' : '#4a7c4c', r: 0.95, p: [0, 46 + i * 23, 0], ao: [20, 90, 0.5] }); if (snow) b.add(new THREE.ConeGeometry(31 - i * 5.6, 26 - i * 1.5, 14, 1, true), { c: '#f4f8fd', r: 0.8, p: [0, 56 + i * 23.2, 0] }); } return b.done(); }
  function cactus() { var b = B(), g = { c: '#4f8a4a', c2: '#7bb062', r: 0.8 }; b.add(new THREE.CapsuleGeometry(10, 78, 6, 14), Object.assign({ p: [0, 46, 0] }, g)); [[1, 40, 30], [-1, 54, 24]].forEach(function (a) { b.add(new THREE.CapsuleGeometry(6, 14, 5, 12), Object.assign({ p: [a[0] * 17, a[1], 0], q: [0, 0, Math.PI / 2] }, g)); b.add(new THREE.CapsuleGeometry(6, a[2], 5, 12), Object.assign({ p: [a[0] * 27, a[1] + a[2] / 2, 0] }, g)); }); return b.done(); }
  function rock(sn) { var b = B().add(K.rough(new THREE.SphereGeometry(30, 14, 10), 0.16, 0.09, 3), { c: sn ? '#7d8290' : '#8c7f70', r: 0.95, paint: 1, s: [1.2, 0.8, 1], p: [0, 10, 0], ao: [-6, 24, 0.5] }).add(K.rough(new THREE.SphereGeometry(16, 12, 8), 0.16, 0.16, 8), { c: '#7d7164', r: 0.95, paint: 1, p: [36, 5, 10] }); if (sn) b.add(K.rough(new THREE.SphereGeometry(28, 14, 8, 0, 6.3, 0, 1.2), 0.1, 0.09, 3), { c: '#f4f8fd', r: 0.8, s: [1.2, 0.8, 1], p: [0, 14, 0] }); return b.done(); }
  function mesa() { var b = B(), y = 0; [[210, 90, '#a5532f'], [180, 70, '#bf6a3c'], [168, 80, '#a5532f'], [150, 60, '#cf7d4a']].forEach(function (q, i) { b.add(K.rough(K.cyl(q[0] * 0.93, q[0], q[1], 22), 0.05, 0.022, i), { c: q[2], r: 0.95, p: [0, y + q[1] / 2, 0], ao: [-20, 260, 0.6] }); y += q[1]; }); return b.done(); }
  function house() { var b = B().add(K.box(120, 62, 84, 2, 1), { c: '#f6f1e6', r: 0.9, p: [0, 31, 0], ao: [0, 40, 0.7] }); b.add(K.plate([[-68, 0], [0, 40], [68, 0]], 96, 1), { c: '#d06a40', r: 0.85, p: [0, 60, 0] }); [[-36, 1], [0, 0], [36, 1]].forEach(function (q) { if (q[1]) { b.add(K.box(22, 24, 2), { c: '#3b7fa6', r: 0.2, p: [q[0], 34, 42.5] }); b.add(K.box(26, 3, 5), { c: '#ffffff', p: [q[0], 20.5, 43] }); } else b.add(K.box(18, 38, 2), { c: '#2f6f8a', r: 0.6, p: [q[0], 19, 42.5] }); }); [-20, 20].forEach(function (z) { b.add(K.box(2, 24, 22), { c: '#3b7fa6', r: 0.2, p: [-60.6, 34, z] }); b.add(K.box(2, 24, 22), { c: '#3b7fa6', r: 0.2, p: [60.6, 34, z] }); }); b.add(K.box(14, 26, 14), { c: '#f0e6d4', p: [34, 90, -16] }); return b.done(); }
  var boatG = B().add(K.plate([[-30, 0], [-26, -9], [22, -9], [36, 2]], 16, 3), { c: '#ffffff', r: 0.4 }).add(K.cyl(0.8, 1, 74, 6), { c: '#e9e4d8', p: [2, 38, 0] }).add(K.plate([[4, 8], [4, 72], [30, 10]], 0.8), { c: '#fff6e8', r: 0.8 }).add(K.plate([[0, 10], [0, 66], [-20, 11]], 0.8), { c: '#f2662a', r: 0.8 }).done();
  var parasolG = B().add(K.cyl(1, 1, 34, 6), { c: '#f0e8d8', p: [0, 17, 0] }).add(new THREE.ConeGeometry(24, 11, 10), { c: '#e4532f', c2: '#ffcf87', r: 0.8, p: [0, 37, 0] }).add(K.box(16, 2, 36, 0.8, 1), { c: '#6fb8d8', r: 0.9, p: [22, 1.5, 4] }).done();
  var lampG = B().add(K.cyl(2, 3, 150, 8), { c: '#5b646e', m: 0.6, r: 0.4, p: [0, 75, 0] }).add(K.box(44, 3, 4, 1, 1), { c: '#5b646e', m: 0.6, p: [-20, 149, 0] }).add(K.box(20, 3, 8, 1, 1), { c: '#ffe2ae', e: 1.6, p: [-34, 146.6, 0] }).done();
  var railG = B().add(K.box(3, 9, 118, 1.2, 1), { c: '#dfe4e8', r: 0.35, m: 0.6, p: [0, 17, 0] }).add(K.box(1.4, 3, 118), { c: '#9aa3ab', m: 0.6, p: [0.6, 17, 0] }).add(K.box(3.5, 20, 4), { c: '#8b949c', m: 0.4, p: [1.5, 9, -30] }).add(K.box(3.5, 20, 4), { c: '#8b949c', m: 0.4, p: [1.5, 9, 30] }).add(K.box(1, 4, 5), { c: '#ff7a2e', e: 0.5, p: [-2, 17, -30] }).done();
  var postG = B().add(K.box(4, 46, 4), { c: '#f4f4f0', r: 0.6, p: [0, 20, 0] }).add(K.box(4.4, 8, 4.4), { c: '#e2382c', e: 0.3, p: [0, 36, 0] }).done();
  var gantryG = B().add(K.cyl(5, 6, 210, 12), { c: '#8b949c', m: 0.5, r: 0.4, p: [-140, 105, 0] }).add(K.cyl(5, 6, 210, 12), { c: '#8b949c', m: 0.5, r: 0.4, p: [140, 105, 0] }).add(K.box(284, 7, 7), { c: '#8b949c', m: 0.5, p: [0, 204, 0] }).add(K.box(284, 7, 7), { c: '#8b949c', m: 0.5, p: [0, 178, 0] }).done();
  // 터널
  var archG = (function () { var o = [], i, R1 = 138, n = 20, b = B(); for (i = 0; i < n; i++) { var a = Math.PI * i / n, a2 = Math.PI * (i + 1) / n, m = (a + a2) / 2; b.add(K.box(2 * R1 * Math.sin(Math.PI / n / 2) + 1, 8, 200), { c: i > 3 && i < 16 ? '#b9b2a6' : '#d9d3c6', r: 0.85, p: [Math.cos(m) * (R1 + 4), Math.sin(m) * (R1 + 4) * 1.05, 0], q: [0, 0, m + Math.PI / 2] }); } b.add(K.box(6, 3, 60, 1, 1), { c: '#ffd9a0', e: 3.2, p: [-62, 121, 0] }); b.add(K.box(6, 3, 60, 1, 1), { c: '#ffd9a0', e: 3.2, p: [62, 121, 0] }); [-1, 1].forEach(function (s) { b.add(K.box(14, 9, 200), { c: '#8f897e', p: [s * 130, 4, 0] }); b.add(K.box(2, 5, 200), { c: '#ffb52e', e: 0.4, p: [s * 122, 5, 0] }); }); return b.done(); })();
  var portalG = (function () { var s = [[-250, 0], [-230, 205], [230, 205], [250, 0], [134, 0]], i, a; for (i = 0; i <= 20; i++) { a = Math.PI * i / 20; s.push([Math.cos(a) * 134, Math.sin(a) * 141]); } var g = K.plate(s, 26, 3), b = B().add(g, { c: '#a39c90', c2: '#cfc8ba', r: 0.9 }); for (i = 0; i <= 14; i++) { a = Math.PI * i / 14; b.add(K.box(16, 24, 34, 2, 1), { c: i % 2 ? '#e8e2d4' : '#c9c1b2', r: 0.85, p: [Math.cos(a) * 146, Math.sin(a) * 153, 0], q: [0, 0, a - Math.PI / 2] }); } b.add(K.box(480, 12, 36, 3, 1), { c: '#e8e2d4', r: 0.85, p: [0, 210, 0] }); return b.done(); })();
  var hillG = K.build().add(K.rough(new THREE.SphereGeometry(1, 40, 24), 0.07, 3.1, 2), { c: '#ffffff', paint: 1, r: 0.95, ao: [-0.2, 0.9, 0.6] }).done();
  var peakG = (function () { var g = K.rough(new THREE.ConeGeometry(1, 1, 26, 8), 0.10, 5.3, 4), b = B().add(g, { c: '#ffffff', paint: 1, r: 1 }), q = b.done(), p = q.attributes.position, c = q.attributes.color, m = q.attributes.rme; for (var i = 0; i < p.count; i++) if (p.getY(i) > 0.14 + Math.sin(p.getX(i) * 23 + p.getZ(i) * 19) * 0.08) { m.setW(i, 0.12); c.setXYZ(i, 0.92, 0.95, 1); } return q; })();
  var coinG = (function () { var b = B().add(K.lathe([[0, 1.8], [7.4, 1.8], [8, 2.8], [9.8, 2.8], [10.6, 1.9], [10.6, -1.9], [9.8, -2.8], [8, -2.8], [7.4, -1.8], [0, -1.8]], 26), { c: '#ffc73a', r: 0.22, m: 0.85, e: 0.14, q: [Math.PI / 2, 0, 0] }), st = [], i; for (i = 0; i < 10; i++) { var a = i / 10 * 6.2832 + Math.PI / 2, r = i % 2 ? 2.4 : 5.6; st.push([Math.cos(a) * r, Math.sin(a) * r]); } b.add(K.plate(st, 5.6, 0.4), { c: '#ffe08a', r: 0.2, m: 0.7, e: 0.2 }); return b.done(); })();
  var canG = B().add(K.cyl(8, 8, 30, 20), { c: '#f26a2a', r: 0.25, m: 0.3, p: [0, 17, 0] }).add(K.ball(8, 18, 10), { c: '#f26a2a', r: 0.25, m: 0.3, p: [0, 32, 0], s: [1, 0.7, 1] }).add(K.cyl(3, 3, 7, 12), { c: '#cfd6dc', m: 0.9, r: 0.2, p: [0, 40, 0] }).add(K.box(9, 2.4, 3), { c: '#cfd6dc', m: 0.9, p: [0, 44, 0] }).add(K.cyl(8.3, 8.3, 11, 20), { c: '#fff6df', r: 0.4, p: [0, 18, 0] }).add(K.plate([[2, 9], [-4, -1], [0, -1], [-2, -9], [4, 1], [0, 1]], 17.6), { c: '#ff8a1c', e: 0.8, p: [0, 18, 0], s: [0.6, 0.6, 1] }).done();
  var shieldG = (function () { var p = [[0, -18], [-13, -7], [-14, 11], [0, 16], [14, 11], [13, -7]]; return B().add(K.plate(p, 7, 2), { c: '#f4f7fa', r: 0.25, m: 0.5 }).add(K.plate(p.map(function (q) { return [q[0] * 0.78, q[1] * 0.78]; }), 10, 1.4), { c: '#2f7fdc', r: 0.3 }).add(K.box(4, 17, 11.4, 1, 1), { c: '#fff' }).add(K.box(15, 4, 11.4, 1, 1), { c: '#fff', p: [0, 2, 0] }).done(); })();
  var birdG = (function () { var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -5, 0, 0, 5, -14, 0, -2, 0, 0, 5, 0, 0, -5, 14, 0, -2], 3)); g.computeVertexNormals(); return g; })();

  var SH = { cast: 1, recv: 1 }, SC1 = { cast: 1, recv: 1, color: 1 };
  var P = {
    car0: K.pool(sedan(0), glossy, 26, SC1), car1: K.pool(sedan(1), glossy, 26, SC1), car2: K.pool(suv(), glossy, 20, SC1), car3: K.pool(truck(), glossy, 20, SC1), ramp: K.pool(rampTruck(), glossy, 4, SH),
    coin: K.pool(coinG, glossy, 90, { cast: 1 }), can: K.pool(canG, glossy, 8, SH), shield: K.pool(shieldG, glossy, 8, SH),
    rail: K.pool(railG, solid, 90, { cast: 1 }), post: K.pool(postG, solid, 40, { cast: 1 }), lamp: K.pool(lampG, solid, 44, { cast: 1 }),
    palm: K.pool(palm(), leaf, 60, SH), maple: K.pool(blobTree(['#ffffff', '#e8e0d0', '#f6f0e0'], 44, 7, 26), leaf, 110, SC1), pine: K.pool(pine(0), leaf, 110, SH), snowp: K.pool(pine(1), leaf, 130, SH), cactus: K.pool(cactus(), solid, 40, SH),
    rock: K.pool(rock(0), solid, 50, SC1), srock: K.pool(rock(1), solid, 40, SH), mesa: K.pool(mesa(), solid, 36, { recv: 1 }), house: K.pool(house(), solid, 20, SH), boat: K.pool(boatG, solid, 12, { cast: 0 }), para: K.pool(parasolG, solid, 24, { cast: 1 }), bldg: K.pool(new THREE.BoxGeometry(1, 1, 1), fac, 120, { color: 1, recv: 1 }),
    arch: K.pool(archG, solid, 34, { recv: 0 }), portal: K.pool(portalG, solid, 4, { recv: 1 }), hill: K.pool(hillG, solid, 30, { color: 1, recv: 1 }), peak: K.pool(peakG, solid, 26, { color: 1 }), gantry: K.pool(gantryG, solid, 4, { cast: 1 }),
    bird: K.pool(birdG, K.patch(new THREE.MeshBasicMaterial({ color: 0xf4f6f8, side: THREE.DoubleSide }), { bend: 1, key: 'bird', vert: ' transformed.y += abs(position.x) * .8 * sin(uTm * 9. + instanceMatrix[3].z);' }), 10)
  };
  var blob = K.blobs(50, 0.55), glow = K.glows(120, { pull: 10 });
  function plane(w, l, sx, sz, z) { var g = new THREE.PlaneGeometry(w, l, sx, sz); g.rotateX(-Math.PI / 2); g.translate(0, 0, z); return g; }
  var groundM = K.mesh(plane(5200, 5600, 64, 70, -2200), ground, { recv: 1 }), roadM = K.mesh(plane(262, 5600, 2, 90, -2200), road, { recv: 1 }), seaM = K.mesh(plane(5000, 5600, 6, 70, -2200), sea, { p: [-2760, -30, 0] });
  [groundM, roadM, seaM].forEach(function (m) { m.frustumCulled = false; });
  var signT = ['단풍 산길', '노을 사막', '밤 도심', '눈 덮인 고개', '해안 도로'].map(function (n) { return K.tex(512, 128, function (x, w, h) { x.fillStyle = '#17724a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#fff'; x.lineWidth = 6; x.strokeRect(10, 10, w - 20, h - 20); x.fillStyle = '#fff'; x.font = '800 58px "Pretendard Variable",Pretendard,system-ui,sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillText(n, w / 2 - 34, h / 2 + 3); x.beginPath(); x.moveTo(w - 78, 34); x.lineTo(w - 48, 66); x.lineTo(w - 68, 66); x.lineTo(w - 68, 96); x.lineTo(w - 88, 96); x.lineTo(w - 88, 66); x.lineTo(w - 108, 66); x.fill(); }); });
  var signMat = K.std({ map: signT[0], r: 0.6, bend: 1, key: 'sign', e: 0xffffff, ei: 0.25, emissiveMap: signT[0] }), signM = K.mesh(new THREE.BoxGeometry(210, 52, 4), signMat); signM.frustumCulled = false;

  /* 내 차 */
  var me = new THREE.Group(), carM = new THREE.Mesh(sport(), glossy); carM.castShadow = carM.receiveShadow = true; me.add(carM); scene.add(me);
  var bubble = new THREE.Mesh(new THREE.SphereGeometry(66, 32, 20), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position, 1.); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1. - abs(dot(normalize(vN), vV)), 2.4); float s = pow(max(0., dot(normalize(vN), normalize(vec3(-.4, .7, .6)))), 40.); gl_FragColor = vec4(mix(vec3(.35, .70, 1.), vec3(1.), f * .6) * (.6 + f) + s, f * .5 + .02 + s * .7); }' })); bubble.scale.set(0.74, 0.62, 1.05); me.add(bubble); bubble.position.y = 20;

  /* ---------- 코스 그리기 ---------- */
  var COL = ['#d23a30', '#efece4', '#2f6fb8', '#eaa928', '#3f8f5c', '#7d868f', '#242d39', '#dd7a34'], MAP = ['#d4582a', '#e8912c', '#c23a28', '#efb73a'].map(function (c) { return new THREE.Color(c).multiplyScalar(1.15); }), BC = ['#8b7f78', '#6f7f92', '#a58f78', '#5c6878', '#b7a896', '#77685e'], PKC = ['#6f8f78', '#8a7a58', '#b8694a', '#3a4662', '#8d9ab4'], HLC = ['#6d8a45', '#a07a38', '#c07a4c', '#39455c', '#e6edf6'];
  function h1(i, k) { var x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }
  function gy(x, D, z) { return 0; }
  function world(d, ZL, TU, tm, dt) {
    var i, k, i0, i1, cell = 118; for (k in P) P[k].begin(); glow.begin(); blob.begin();
    function zo(D) { return Math.floor(D / ZL) % 5; } function inT(D) { var m = ((D % ZL) + ZL) % ZL; return m > ZL - TU; }
    // 가드레일
    i0 = Math.floor((d - 500) / 118); i1 = Math.floor((d + 4000) / 118);
    for (i = i0; i <= i1; i++) { var D = i * 118 + 59, z = -(D - d); if (inT(D)) continue; P.rail.put(-127, 0, z, 0, 0, 0); P.rail.put(127, 0, z, 0, Math.PI, 0); if (i % 3 === 0 && zo(D) !== 3) P.post.put(i % 2 ? 136 : -136, 0, z); if (zo(D) === 3 && i % 3 === 0) { P.lamp.put(134, 0, z, 0, 0, 0); P.lamp.put(-134, 0, z, 0, Math.PI, 0); if (z > -2600) { glow.put(100, 146, z, 120, '#ffce86', 0.55); glow.put(-100, 146, z, 120, '#ffce86', 0.55); } } }
    // 나무·건물·바위
    var step = 150; i0 = Math.floor((d - 300) / step); i1 = Math.floor((d + 4300) / step);
    for (i = i0; i <= i1; i++) {
      D = i * step + 75; z = -(D - d); if (inT(D)) continue; var q = zo(D), a = h1(i, 1), b = h1(i, 2), c = h1(i, 3), e = h1(i, 4), far = z < -2600;
      if (q === 0) {
        if (a < 0.62) P.palm.put(168 + b * 50, -2, z + c * 60, 0, e * 6.3, 0, 0.95 + c * 0.45); if (b < 0.45) P.palm.put(-164 - c * 26, -3, z, 0, e * 6.3 + 2, 0, 0.9 + a * 0.4); if (c < 0.24) P.house.put(330 + a * 130, 18 + a * 30, z, 0, -Math.PI / 2 + (b - 0.5) * 0.5, 0, 1.15); if (e < 0.5) P.para.put(-206 - a * 40, -10, z + b * 90, 0, c * 6, 0, 1); if (a > 0.86) P.boat.put(-620 - b * 900, -26 + Math.sin(tm * 1.4 + i) * 2, z, Math.sin(tm + i) * 0.05, c * 6, Math.sin(tm * 1.2 + i) * 0.06, 1.6); if (b > 0.55) P.maple.put(230 + c * 220, 6 + c * 40, z + 40, 0, e * 6, 0, 0.8 + a * 0.5, null, null, '#6f9a3e');
      } else if (q === 1) {
        P.maple.put(168 + a * 40, -4, z + b * 80, 0, e * 6, 0, 0.95 + c * 0.5, null, null, MAP[(e * 4) | 0]); P.maple.put(-168 - b * 40, -4, z + c * 80, 0, a * 6, 0, 0.95 + e * 0.5, null, null, MAP[(a * 4) | 0]); if (a < 0.8) P.pine.put(250 + c * 160, 10 + c * 50, z, 0, a, 0, 1.3 + b * 0.8); if (c < 0.8) P.pine.put(-250 - b * 160, 10 + b * 50, z, 0, a, 0, 1.3 + e * 0.8); if (e < 0.3) P.rock.put(b < 0.5 ? 158 : -158, -4, z + 60, 0, a * 6, 0, 0.6 + c * 0.4, null, null, '#ffffff');
      } else if (q === 2) {
        if (a < 0.42) P.cactus.put(170 + b * 190, -3, z, 0, c * 6, 0, 0.8 + e * 0.7); if (b < 0.42) P.cactus.put(-170 - a * 190, -3, z, 0, c * 6, 0, 0.8 + e * 0.7); if (c < 0.4) P.rock.put((e < 0.5 ? 1 : -1) * (164 + a * 220), -4, z, 0, a * 6, 0, 0.6 + b, null, null, '#d9764a'); if (e > 0.80) P.mesa.put((a < 0.5 ? 1 : -1) * (640 + b * 620), -30, z, 0, c * 6, 0, 0.8 + c * 0.7, 0.8 + a * 0.8, 0.8 + c * 0.7);
      } else if (q === 3) {
        for (k = 0; k < 2; k++) { var s = k ? 1 : -1, u = h1(i, 10 + k), v = h1(i, 20 + k), h = 170 + u * u * 620, w = 120 + v * 60; P.bldg.put(s * (244 + v * 30), h / 2 - 6, z, 0, 0, 0, w, h, 136, BC[(u * 6) | 0]); if (!far || HI) { h = 420 + v * 900; P.bldg.put(s * (470 + u * 160), h / 2 - 6, z - 40, 0, 0, 0, 190, h, 170, BC[(v * 6) | 0]); } }
      } else {
        P.snowp.put(168 + a * 50, -4, z + b * 80, 0, e * 6, 0, 1.0 + c * 0.7); P.snowp.put(-168 - b * 50, -4, z + c * 80, 0, a * 6, 0, 1.0 + e * 0.7); if (a < 0.7) P.snowp.put(270 + c * 200, 14 + c * 60, z, 0, a, 0, 1.4 + b * 0.8); if (c < 0.7) P.snowp.put(-270 - b * 200, 14 + b * 60, z, 0, a, 0, 1.4 + e * 0.8); if (e < 0.3) P.srock.put(b < 0.5 ? 160 : -160, -4, z + 60, 0, a * 6, 0, 0.7 + c * 0.4);
      }
    }
    // 터널과 산, 표지판
    var z0 = Math.floor((d - 600) / ZL); signM.visible = false;
    for (k = z0; k <= z0 + 1; k++) {
      var e1 = (k + 1) * ZL, e0 = e1 - TU, zz; if (k < 0) continue;
      if (e0 < d + 4600 && e1 > d - 400) { for (D = e0 + 100; D < e1; D += 200) { zz = -(D - d); if (zz < 400 && zz > -4400) { P.arch.put(0, 0, zz, 0, 0, 0, 1, 1.5, 1); } }
        P.portal.put(0, -2, -(e0 - d) + 6, 0, 0, 0, 1, 1.46, 1); P.portal.put(0, -2, -(e1 - d) - 6, 0, 0, 0, 1, 1.46, 1); var hc = HLC[((k % 5) + 5) % 5], h2 = HLC[(((k + 1) % 5) + 5) % 5];
        for (i = 0; i < 2; i++) { zz = i ? -(e1 - d) + 640 : -(e0 - d) - 640; var hq = i ? h2 : hc; P.hill.put(0, 470, zz, 0, 0, 0, 760, 235, 600, hq); P.hill.put(-640, -60, zz, 0, 0, 0, 470, 560, 600, hq); P.hill.put(660, -60, zz, 0, 0, 0, 490, 620, 600, hq); P.hill.put(-1200, -90, zz - 60, 0, 1, 0, 620, 400, 560, hq); P.hill.put(1250, -90, zz - 60, 0, 1, 0, 640, 440, 560, hq); }
      }
      var gD = e0 - 2600; zz = -(gD - d); if (zz < 200 && zz > -4400) { P.gantry.put(0, 0, zz); signM.visible = true; signM.position.set(0, 191, zz + 6); signMat.map = signMat.emissiveMap = signT[((k % 5) + 5) % 5]; }
    }
    // 먼 산: 아주 천천히 지나감
    var pc = PKC[ZN.value]; for (i = 0; i < 15; i++) { var ph = i * 520 - 3900 + h1(i, 60) * 200, pu = h1(i, 61), pv = h1(i, 62), pz = -5300 - pu * 500;
      if (ZN.value < 2) P.hill.put(ph, -120, pz, 0, pv * 6, 0, 560 + pu * 300, 420 + pv * 620, 420, pc); else if (ZN.value === 2) P.mesa.put(ph, -60, pz, 0, pv * 6, 0, 1.6 + pu * 1.6, 1.3 + pv * 1.5, 1.6); else if (ZN.value === 4) P.peak.put(ph, 330 * (0.7 + pu) - 160, pz, 0, pv * 6, 0, 660 + pu * 300, 1000 * (0.7 + pu), 620, pc); }
    if (ZN.value === 0) for (i = 0; i < 8; i++) P.bird.put(-260 + Math.sin(tm * 0.3 + i) * 200 - i * 30, 170 + Math.sin(tm * 0.7 + i * 2) * 30 + i * 8, -520 - i * 60, 0, tm * 0.2 + i, 0, 0.9);
  }

  /* ---------- 부서져 날아가는 차 ---------- */
  var wreck = [];
  function drawWrecks(dt, spd) { for (var i = wreck.length - 1; i >= 0; i--) { var w = wreck[i]; w.t += dt; if (w.t > (w.die ? 9 : 1.8) || w.z > 400) { wreck.splice(i, 1); continue; } w.vy -= 900 * dt; w.x += w.vx * dt; w.y += w.vy * dt; w.z += (w.vz + (w.die ? 0 : spd * 0.55)) * dt; if (w.die && w.y <= 0) { var dk = Math.exp(-3 * dt); w.vz *= dk; w.wx *= dk; w.wr *= dk; } if (w.y < 0) { w.y = 0; w.vy *= -0.35; w.vx *= 0.7; w.wr *= 0.5; } w.rx += w.wx * dt; w.rz += w.wr * dt; P['car' + w.k].put(w.x, w.y + 18, w.z, w.rx, w.ry, w.rz, 0.98, 0.98, 0.98, COL[w.c % 8]); if (Math.random() < dt * 22) F.puff(w.x, w.y + 24, w.z, { c: '#4a4a4c', s: 14, s2: 54, l: 0.7, vy: 50, a: 0.5 }); } }

  /* ---------- 게임이 알려 준 일 ---------- */
  var kick = 0, shakeR = 0, fovK = 0, dieT = 0;
  function events(L, s) {
    while (L && L.length) {
      var e = L.shift(), i, x = ((e.x == null ? s.px : e.x) - 270) * LW;
      if (e.t === 'reset') { F.clear(); wreck.length = 0; dieT = 0; carM.rotation.set(0, 0, 0); }
      else if (e.t === 'turn') { for (i = 0; i < 4; i++) F.puff(x + (i % 2 ? 18 : -18), 4, 34, { c: '#d9d6cf', s: 8, s2: 34, l: 0.4, vx: -e.d * 90, vz: 160, a: 0.3 }); }
      else if (e.t === 'edge') { F.sparks(x + e.d * 24, 14, 0, 8, 200, '#ffd58a', 0.3, 2.4); }
      else if (e.t === 'coin') { F.sparks(x, 20 + e.h * 96, 0, 6, 150, '#ffd76a', 0.3, 2.6, 0.3); F.ring(x, 20 + e.h * 96, 0, 26, '#ffe9a8', 0.25, 0, 0.6); }
      else if (e.t === 'item') { F.ring(x, 24, 0, 70, e.k === 'n' ? '#ffb04a' : '#8fcaff', 0.4, 0, 1); F.sparks(x, 24, 0, 16, 260, e.k === 'n' ? '#ffb04a' : '#8fcaff', 0.4, 3, 0.3); }
      else if (e.t === 'near') { F.sparks(x + e.d * 26, 18, -10, 10, 240, '#ffe2a8', 0.3, 2.2); }
      else if (e.t === 'boost') { F.ring(x, 24, 20, 170, '#ffb04a', 0.5, 0, 1.2); F.sparks(x, 20, 40, 30, 520, '#ffb04a', 0.5, 4, 0.2); fovK = 1.5; }
      else if (e.t === 'blast') { var z = e.y - PY; wreck.push({ x: x, y: 6, z: z - 20, vx: e.dir * (190 + Math.random() * 160), vy: 330 + Math.random() * 200, vz: -s.spd * 0.62 - 200, rx: 0, ry: 0, rz: 0, wx: -4 - Math.random() * 6, wr: e.dir * -(3 + Math.random() * 6), k: e.k, c: e.c, t: 0 }); F.boom(x, 26, z, 24); F.shards(1, x, 30, z, 16, 420, 6, [COL[e.c % 8], '#22262b', '#c5cbd2'], 1.2, 180); F.shards(0, x, 30, z, 12, 460, 5, ['#cfe4f2', '#ffffff'], 0.9, 160); kick = 1; }
      else if (e.t === 'shieldOff') { F.ring(x, 24, 0, 120, '#cfe8ff', 0.45, 0, 1); F.shards(0, x, 26, 0, 16, 340, 8, ['#8fcaff', '#e6f4ff'], 0.7); }
      else if (e.t === 'fly') { F.ring(x, 40, 0, 100, '#ffffff', 0.4, 1, 0.7); for (i = 0; i < 8; i++) F.puff(x, 30, 20, { c: '#e6e2da', s: 14, s2: 50, l: 0.5, vx: (i - 4) * 40, vz: 160, a: 0.45 }); }
      else if (e.t === 'land') { for (i = 0; i < 14; i++) F.puff(x + (i % 2 ? 20 : -20), 4, 20 - (i % 4) * 14, { c: '#d9d2c4', s: 12, s2: 64, l: 0.6, vx: (i % 2 ? 1 : -1) * (60 + i * 12), vy: 20, a: 0.5 }); F.sparks(x, 6, 20, 20, 360, '#ffc36a', 0.45, 3); kick = 1.2; }
      else if (e.t === 'crash') { dieT = 0.001; wreck.push({ x: (e.cx - 270) * LW, y: 0, z: e.y - PY - 40, vx: (e.cx < s.px ? -1 : 1) * 130, vy: 150, vz: -760, rx: 0, ry: 0, rz: 0, wx: -1.2, wr: (e.cx < s.px ? 1 : -1) * 2.6, k: e.k, c: e.c, t: 0, die: 1 }); F.boom(x, 26, -20, 34); F.shards(1, x, 26, -20, 18, 480, 7, ['#f2662a', '#22262b', '#fbf7ee'], 1.5, 220); F.shards(0, x, 30, -20, 16, 520, 5, ['#cfe4f2', '#ffffff'], 1, 200); kick = 1.6; }
      else if (e.t === 'zone') { K.look.flash = [1, 0.96, 0.88, 0.35]; }
    }
  }

  /* ---------- 매 프레임 ---------- */
  var demo = 0, zi = 0, camX = 0, camY = 0, wheelT = 0, snow = [], lastD = 0; for (var si = 0; si < 46; si++) snow.push([K.rnd() * 700 - 350, K.rnd() * 300, -K.rnd() * 900]);
  function update(s, dt, o, tm) {
    var ready = s.state === 'ready' || !s.cars || !s.cars.length && s.px == null, d; if (s.state === 'paused') dt = 0; if (ready) { demo += 560 * dt; d = demo; } else d = s.dist;
    var ZL = s.zlen, TU = s.tun, mz = d % ZL, zNow = Math.floor(d / ZL) % 5, inTun = mz > ZL - TU, z2 = inTun && mz > ZL - TU * 0.45 ? (zNow + 1) % 5 : zNow, spd = ready ? 560 : s.spd, dx = A.clamp(d - lastD, 0, 200); lastD = d;
    if (z2 !== zi) zi = z2; ZN.value = zi; Z.set(zi, zi, 0); SC.value = d; seaM.visible = zi === 0; var dim = inTun && mz > ZL - TU + 250 && mz < ZL - 260 ? 1 : 0;
    // 터널 안에서는 햇빛을 줄이고, 나오는 순간 눈부심
    camY = K.damp(camY, dim, 5, dt); sun.intensity *= 1 - camY * 0.93; scene.environmentIntensity *= 1 - camY * 0.55; K.look.exp *= 1 + (1 - camY) * 0 + camY * 0.25;
    var cv = Math.sin(d * 0.00031) * 0.6 + Math.sin(d * 0.00011 + 1.3) * 0.7; K.bend.value.x = cv * 0.000042 * (inTun ? 0.5 : 1); K.bend.value.y = -0.000014 + Math.sin(d * 0.00023) * 0.000014;
    world(d, ZL, TU, tm, dt); events(s.ev, s);
    var i, c, x, z, night = Z.night.value, LT = night > 0.5 || camY > 0.4, px = ready ? 0 : (s.px - 270) * LW, air = s.air || 0, h = air * 96;
    var cars = s.cars || []; for (i = 0; i < cars.length; i++) { c = cars[i]; z = c.y - PY; if (c.hit || z > 420 || z < -3900) continue; x = (c.x - 270) * LW; var tr = c.mv ? (c.to > c.l ? -1 : 1) * Math.sin(c.mv * Math.PI) * 0.16 : 0; P['car' + c.k].put(x, 0, z, 0, tr, 0, 1, 1, 1, COL[c.c % 8]); blob.put(x, 1, z, 0, 0, 0, 74, 1, c.k === 3 ? 190 : 140); if (z > -1900) { var hw = c.k === 3 ? 18 : 14, ty = c.k === 3 ? 14 : 20.5, tz = z + (c.k === 3 ? 76 : c.k === 1 ? 45 : 52); if (LT) { glow.put(x - hw, ty, tz, 34, '#ff3020', 0.8); glow.put(x + hw, ty, tz, 34, '#ff3020', 0.8); } if (c.sig && Math.floor(tm * 6) % 2) { var sx = c.to > c.l ? 1 : -1; glow.put(x + sx * 22, ty + 2, tz, 60, '#ffa820', 1.5); glow.put(x + sx * 22, ty, tz - 90, 40, '#ffa820', 1); } } }
    (s.ramps || []).forEach(function (r) { var zz = r.y - PY - 40; if (zz < 420 && zz > -3900) { P.ramp.put((r.l - 1) * 62, 0, zz); blob.put((r.l - 1) * 62, 1, zz, 0, 0, 0, 80, 1, 240); glow.put((r.l - 1) * 62 - 14, 62, zz - 62, 46, '#ffae1c', Math.floor(tm * 5) % 2 ? 1.2 : 0.2); glow.put((r.l - 1) * 62 + 14, 62, zz - 62, 46, '#ffae1c', Math.floor(tm * 5) % 2 ? 0.2 : 1.2); } });
    (s.coins || []).forEach(function (q) { var zz = q.y - PY; if (zz < 300 && zz > -3000) P.coin.put((q.l - 1) * 62, 20 + (q.h || 0) * 96, zz, 0, q.ph * 0.8, 0, 1.15); });
    (s.items || []).forEach(function (q) { var zz = q.y - PY, xx = (q.l - 1) * 62; if (zz > 300 || zz < -3000) return; if (q.k === 'n') { P.can.put(xx, 4 + Math.sin(tm * 3) * 3, zz, 0.15, tm * 2, 0, 1.1); glow.put(xx, 24, zz, 90, '#ff9a3a', 0.35); } else { P.shield.put(xx, 28 + Math.sin(tm * 3) * 3, zz, 0, tm * 2, 0, 1.2); glow.put(xx, 28, zz, 90, '#6fb8ff', 0.35); } });
    // 내 차: 기울기, 흔들림, 점프
    var tilt = ready ? Math.sin(tm * 0.6) * 0 : s.tilt * LW, boost = s.boost > 0; me.position.set(px, h + (ready ? 0 : Math.sin(tm * 31) * 0.25), 0); me.visible = !(s.inv > 0 && !boost && air < 0.05 && Math.floor(tm * 16) % 2) || dieT > 0;
    if (dieT > 0) { dieT += dt; var q = Math.min(1, dieT * 1.1), e2 = 1 - Math.pow(1 - q, 3); carM.rotation.set(-e2 * 0.6 + Math.sin(e2 * 6) * 0.2, e2 * 5.2, Math.sin(e2 * Math.PI) * 1.1); carM.position.y = Math.sin(Math.min(1, dieT * 1.5) * Math.PI) * 74; if (Math.random() < dt * 40) F.puff(px, 30 + carM.position.y, 0, { c: '#77757a', s: 18, s2: 80, l: 1.0, vy: 110, vz: -40, a: 0.32 }); if (Math.random() < dt * 24) F.puff(px, 24 + carM.position.y, 0, { hot: 1, s: 24, s2: 40, l: 0.4, vy: 70, a: 0.8 }); }
    else { carM.position.y = 0; carM.rotation.y = K.damp(carM.rotation.y, -tilt * 0.0065, 16, dt); carM.rotation.z = K.damp(carM.rotation.z, tilt * 0.0032, 12, dt); var pitch = s.airT > 0 ? Math.cos((1 - s.airT / 1.25) * Math.PI) * 0.30 : boost ? 0.045 : 0; carM.rotation.x = K.damp(carM.rotation.x, pitch, 12, dt); }
    blob.put(px, 1.2, 0, 0, 0, 0, 84 - air * 30, 1, 150 - air * 50); bubble.visible = s.shield > 0 && !(dieT > 0) && !ready;
    if (LT) { glow.put(px - 13, h + 21, 56, 40, '#ff3020', 0.9); glow.put(px + 13, h + 21, 56, 40, '#ff3020', 0.9); } HL.value.set(px, 0, 0, 0); HL.value.y = (LT ? 1.5 : 0) * (dieT > 0 ? 0 : 1);
    if (boost && dt && !(dieT > 0)) { for (i = 0; i < 3; i++) F.puff(px + (i % 2 ? 9 : -9), h + 10, 58, { hot: 1, s: 15, s2: 5, l: 0.22, vz: 320 + Math.random() * 200, vx: (Math.random() - 0.5) * 30, a: 0.95, drag: 1 }); glow.put(px - 9, h + 10, 60, 70, '#ff9a3a', 1); glow.put(px + 9, h + 10, 60, 70, '#ff9a3a', 1); if (Math.random() < 0.6) F.spark((Math.random() - 0.5) * 420, 10 + Math.random() * 150, -500, 0, 0, 1500, '#fff0d0', 0.45, 1.3, 0); }
    if (dt && zi === 2 && !camY && Math.random() < dt * 14) F.puff((Math.random() < 0.5 ? -1 : 1) * (140 + Math.random() * 200), 8, -700, { c: '#d99a62', s: 60, s2: 190, l: 1.6, vz: spd * 0.7, vx: 60, a: 0.22, drag: 0 });
    drawWrecks(dt, spd);
    if (zi === 4 && camY < 0.4) snow.forEach(function (f, n) { f[2] += spd * 0.8 * dt; f[1] -= 40 * dt; f[0] += Math.sin(tm + n) * 12 * dt; if (f[2] > 220) f[2] -= 1100; if (f[1] < 0) f[1] += 300; glow.put(f[0] + camX, f[1], f[2], 7, '#ffffff', 0.9); });
    if (dx) F.shift(0, 0, dx * 0.55); F.floor = 1; K.tick(dt); for (i in P) P[i].end(); blob.end(); glow.end();
    // 카메라
    var land = X.S.W > X.S.H, bt = boost ? 1 : 0, sp = A.clamp((spd - 430) / 900, 0, 1); fovK = K.damp(fovK, bt, 5, dt); kick = Math.max(0, kick - dt * 4.5); camX = K.damp(camX, px * (land ? 0.62 : 0.78), 7, dt);
    var ch = (land ? 116 : 150 - camY * 22) + h * (0.42 - camY * 0.2) - kick * 7, cz = (land ? 250 : 285) + fovK * 26 - sp * 14; cam.position.set(camX + o[0] * 0.5, ch + o[1] * 0.4, cz); cam.lookAt(camX * 0.86 + px * 0.10 + cv * 14 + o[0] * 0.3, (land ? 44 : 34) + h * 0.5, -230); cam.rotation.z += -tilt * 0.0006 - cv * 0.018;
    cam.fov = (land ? 50 : 60) + fovK * 15 + sp * 6; cam.aspect = X.S.W / X.S.H; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); sun.follow(0, 0, -330);
    K.look.blur = K.damp(K.look.blur, boost ? 0.75 : sp * 0.16, 5, dt); K.look.cy = 0.62;
  }
  X.camera = cam;
  return { camera: cam, update: update, render: K.render, warm: K.warm(), lighter: K.lighter, map: function (x, y) { return K.proj((x - 270) * LW, 30 + Math.max(0, PY - y) * 0.6, 0); } };
});
