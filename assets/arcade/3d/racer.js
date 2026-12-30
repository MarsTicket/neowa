/* 탑뷰 레이서 3D 장면: 위에서 내려다보는 미니어처 마을 다섯 곳 (게임 규칙은 docs/tools/games/racer.js, 그림은 여기)
   - 좌표: x = 게임 x - 270, z = -(물체 거리 - 내 거리). 내 차는 z = 0
   - 길·밭·바다·모래는 땅 한 장에 셰이더로 그림. 코스는 거리(ZL)로 나뉘어 문 너머에 다음 코스가 이미 보임
   - 땅 그물은 거리 눈금에 맞춰 옮겨서 언덕이 출렁이지 않음 */
Arcade.G3D.define('racer', function (X) {
  'use strict';
  var THREE = X.THREE, A = Arcade, scene = X.scene, PY = 740, ZL = 16000;
  var K = A.G3D.kit(X, { seed: 11, gravity: -1100, look: { sat: 1.2, con: 1.08, vig: 0.22, bloom: 0.45, th: 1.15 } }), HI = K.hi, F = K.fx, B = K.build;
  var cam = K.cam = new THREE.PerspectiveCamera(34, 1, 100, 5200);
  var Z = K.zones([
    { top: '#3f8fdc', hor: '#cfe6f2', bot: '#8a9c60', sun: '#fff0cf', sk: 1.5, dir: [-0.55, 0.8, 0.3], li: 3.6, lc: '#fff2dc', he: 1.35, hs: '#d2e4f6', hg: '#9a9a70', cd: 0.5, cc: '#ffffff', cs: '#a8bfd6', ex: 1, fd: 0.00002 },
    { top: '#2f8fdc', hor: '#d6f0f6', bot: '#cbb98c', sun: '#fff4d8', sk: 1.7, dir: [-0.45, 0.85, 0.3], li: 3.8, lc: '#fff4dd', he: 1.35, hs: '#d2e8f6', hg: '#c0ac84', cd: 0.5, cc: '#ffffff', cs: '#a8bfd6', ex: 1, fd: 0.00002 },
    { top: '#7a7fc0', hor: '#ffc08a', bot: '#a8623c', sun: '#ffb070', sk: 2, dir: [-0.75, 0.55, 0.25], li: 4.2, lc: '#ffc088', he: 1.3, hs: '#e2c4c0', hg: '#b07048', cd: 0.48, cc: '#ffd2aa', cs: '#a87a90', ex: 1, fd: 0.00002 },
    { top: '#101c3c', hor: '#4b5f8c', bot: '#2a3346', sun: '#d6e2ff', sk: 0.6, dir: [-0.5, 0.8, 0.35], li: 1.4, lc: '#c8d2ee', he: 1.5, hs: '#8f99b8', hg: '#6c6268', cd: 0.5, cc: '#7f91b8', cs: '#28324e', ex: 1.3, fd: 0.00002, ev: 1.4, sa: 0.98, ni: 1 },
    { top: '#6f9bd8', hor: '#f3dede', bot: '#d2dbe8', sun: '#ffe6d2', sk: 1.3, dir: [-0.65, 0.6, 0.35], li: 2.9, lc: '#ffe8d6', he: 1.25, hs: '#d4e0f8', hg: '#c2c8d8', cd: 0.48, cc: '#fff2f0', cs: '#a9b0d2', ex: 0.9, fd: 0.00002 }], { sat: 1.2, con: 1.08 });
  var sun = K.sun({ c: '#fff', i: 3.6, dir: [-0.55, 0.8, 0.3], area: [760, 900], far: 2600, soft: 2.2, nb: 1, bias: -0.0006 });
  function cx(d) { var r = A.clamp(d / 2600, 0, 1), q = A.clamp(d / 24000, 0, 1); return r * (Math.sin(d * 0.0016) * 170 + Math.sin(d * 0.0007) * 110 + Math.sin(d * 0.0041) * 34 * q); }
  function zoneOf(d) { return ((Math.floor(d / ZL) % 5) + 5) % 5; }

  /* ---------- 땅 ---------- */
  var UD = { value: 0 }, UL = { value: new THREE.Vector4() }, CELL = 30;
  var GL0 = 'uniform float uD; uniform sampler2D uNz; varying vec4 vG; varying vec3 vWn;\n' + // vG: x 길에서 거리, y 거리, z 높이, w 코스
    'float cxr(float d){ float r = clamp(d / 2600., 0., 1.), q = clamp(d / 24000., 0., 1.); return r * (sin(d * .0016) * 170. + sin(d * .0007) * 110. + sin(d * .0041) * 34. * q); }\n';
  var HG = 'float zn(float d){ return mod(floor(d / 16000.), 5.); }\n' +
    'float hgt(float x, float d){ float r = x - cxr(d), a = abs(r), z = zn(d), n = texture2D(uNz, vec2(x, d) * .0009).r * .65 + texture2D(uNz, vec2(x, d) * .0031).g * .35, h = 0.; if (z < .5) h = smoothstep(300., 900., a) * (n * 150. - 40.); else if (z < 1.5) h = r < 0. ? -22. * smoothstep(215., 275., a) : smoothstep(420., 1000., a) * n * 130.; else if (z < 2.5) { float e = a + (n - .5) * 150.; h = smoothstep(215., 250., e) * 70. + smoothstep(330., 365., e) * 80. + smoothstep(470., 510., e) * 100. + (n - .5) * 24. * smoothstep(220., 300., a); } else if (z < 3.5) h = 0.; else h = smoothstep(260., 900., a) * (n * 210. - 60.);' +
    ' float g = mod(d, 16000.); return h * smoothstep(0., 500., min(g, 16000. - g)) - .5; }\n';
  var ground = K.std({ r: 0.94, key: 'rgnd', uni: { uD: UD, uNz: { value: K.noise }, uNi: Z.night, uHL: UL }, vertHead: GL0 + HG,
    vert: ' { vec3 w0 = (modelMatrix * vec4(position, 1.)).xyz; float x = w0.x, d = uD - w0.z; float h0 = hgt(x, d), hx = hgt(x + 14., d), hd = hgt(x, d + 14.); transformed.y = h0; vWn = normalize(vec3(h0 - hx, 14., -(h0 - hd))); vNormal = normalize(normalMatrix * vWn); vG = vec4(x - cxr(d), d, h0, zn(d)); }',
    fragHead: GL0 + 'uniform float uNi; uniform vec4 uHL; uniform float uTm; float gR; vec3 gE;\n' +
      'float h12(vec2 p){ return fract(sin(dot(p, vec2(12.7, 31.1))) * 437.58); }\n',
    frag: '{ float r = vG.x, d = vG.y, a = abs(r), x = r + cxr(d); vec2 p = vec2(x, d); float n = texture2D(uNz, p * .0011).r, z = mod(floor((d + (texture2D(uNz, p * .004).r - .5) * 260. * smoothstep(150., 210., a)) / 16000. + .0001), 5.), m = texture2D(uNz, p * .0065).g, k = texture2D(uNz, p * .031).b, st = 1. - smoothstep(.70, .95, vWn.y); vec3 c; gR = .94; gE = vec3(0.);' +
      // 농장: 풀밭 + 네모난 밭(줄무늬)
      ' if (z < .5) { c = mix(vec3(.24, .46, .10), vec3(.42, .60, .17), n) * (.74 + .42 * m); c *= .93 + .10 * step(.5, fract((x + d) * .006)); vec2 cs = vec2(300., 420.), g = p / cs + vec2(.37, 0.), id = floor(g), f = fract(g); float h = h12(id), ed = min(min(f.x, 1. - f.x) * cs.x, min(f.y, 1. - f.y) * cs.y); float fld = smoothstep(10., 16., ed) * smoothstep(226., 236., a) * step(.34, h); float rw = sin((h > .67 ? x : d) * .42); vec3 s = vec3(.42, .29, .17) * (.8 + .4 * m), fc = h < .46 ? vec3(.86, .66, .20) : h < .58 ? vec3(.62, .40, .78) : h < .70 ? vec3(.90, .28, .30) : h < .82 ? vec3(.30, .58, .20) : h < .92 ? vec3(.96, .80, .24) : vec3(.95, .55, .68); fc *= .75 + .5 * k; c = mix(c, mix(s, fc, smoothstep(-.45, .15, rw)), fld); }' +
      // 바닷가: 모래와 바다
      ' else if (z < 1.5) { c = mix(vec3(.74, .60, .37), vec3(.84, .71, .48), n) * (.86 + .22 * m) * (.95 + .1 * k); if (r > 0.) c = mix(c, mix(vec3(.34, .52, .20), vec3(.50, .62, .28), m) * (.8 + .3 * k), smoothstep(240., 270., a + (n - .5) * 90.)); else { float s = a + (n - .5) * 90. + sin(uTm * .8) * 7.; float w = smoothstep(246., 262., s); vec3 sea = mix(vec3(.12, .70, .70), vec3(.02, .24, .46), smoothstep(260., 760., s)); float cz = texture2D(uNz, p * .008 + uTm * .012).r + texture2D(uNz, p * .013 - uTm * .010).g; sea += vec3(.5, .6, .55) * smoothstep(.10, .0, abs(cz - 1.)) * .32; float fo = smoothstep(.55, .9, sin((s - 246.) * .06 - uTm * 1.3 + m * 4.) * .5 + .5) * smoothstep(420., 254., s) * smoothstep(.35, .6, k + .1); sea = mix(sea, vec3(.95), clamp(fo + smoothstep(14., 0., abs(s - 256.)), 0., 1.) * .85); c = mix(c * mix(1., .72, smoothstep(222., 246., s)), sea, w); gR = mix(.94, .16, w); } }' +
      // 협곡: 층층이 붉은 바위
      ' else if (z < 2.5) { c = mix(vec3(.76, .42, .22), vec3(.88, .58, .34), n) * (.80 + .34 * m); float bd = sin(vG.z * .22 + n * 6.) * .5 + .5; vec3 rk = mix(vec3(.55, .22, .13), vec3(.84, .46, .28), bd) * (.8 + .4 * k); c = mix(c, rk, smoothstep(.12, .5, st)); c = mix(c, vec3(.93, .66, .42), smoothstep(60., 240., vG.z) * .35 * (1. - st)); }' +
      // 도심: 보도블록과 횡단보도
      ' else if (z < 3.5) { vec2 g = fract(p / 34.) - .5; float jl = smoothstep(.44, .5, max(abs(g.x), abs(g.y))); c = mix(vec3(.36, .37, .41), vec3(.44, .43, .45), h12(floor(p / 34.))) * (.86 + .22 * m) * (1. - jl * .28); c = mix(c, vec3(.18, .34, .18) * (.7 + .6 * k), smoothstep(6., 10., 26. - abs(a - 196.)) * step(.52, fract(d / 560.))); }' +
      // 눈
      ' else { c = mix(vec3(.80, .86, .95), vec3(.96, .97, 1.), n) * (.90 + .14 * m); c += vec3(.12) * step(.93, k) ; float tr = min(abs(fract((x + sin(d * .004) * 90.) / 420.) - .5) * 420., 999.); c *= 1. - .10 * smoothstep(7., 3., abs(tr - 9.)); float pd = smoothstep(.62, .66, n) * smoothstep(300., 340., a) * step(vG.z, 40.); c = mix(c, vec3(.55, .74, .88) * (.9 + .2 * m), pd * .9); gR = mix(gR, .12, pd); c = mix(c, vec3(.42, .43, .47), smoothstep(.35, .8, st) * .6); }' +
      // 길
      ' float w = fwidth(r) + .6, hw = 140., on = smoothstep(hw + 14. + w, hw + 14. - w, a), sh = smoothstep(hw + 58., hw + 14., a + (m - .5) * 50.); vec3 dirt = z < .5 ? vec3(.62, .50, .32) : z < 1.5 ? vec3(.84, .73, .50) : z < 2.5 ? vec3(.62, .34, .19) : z < 3.5 ? c * .9 : vec3(.74, .79, .87); c = mix(c, dirt * (.8 + .35 * m), sh * .85);' +
      ' vec3 as = z < .5 ? vec3(.30, .305, .315) : z < 1.5 ? vec3(.34, .335, .33) : z < 2.5 ? vec3(.36, .275, .235) : z < 3.5 ? vec3(.175, .185, .215) : vec3(.42, .45, .51); as *= .82 + .2 * n + .18 * m + .14 * k; float wt = exp(-pow((a - 62.) / 26., 2.)); as *= 1. - wt * .14; if (z > 3.5) as = mix(as, vec3(.86, .90, .96), smoothstep(.52, .78, m * .55 + (1. - wt) * .42 + (n - .5) * .5) * .75);' +
      ' float wy = fwidth(d) + .8, dsh = smoothstep(.5 - wy / 100., .5 + wy / 100., abs(fract(d / 100.) - .5) * 2.); float ln = smoothstep(2.6 + w, 2.6 - w, a) * dsh; as = mix(as, z > 2.5 && z < 3.5 ? vec3(.95, .74, .24) : vec3(.92, .90, .84), ln * (.75 + .25 * m)); float cb = smoothstep(hw - w, hw + w, a); float cs2 = smoothstep(-wy / 60., wy / 60., abs(fract(d / 120.) - .5) - .25); vec3 cc = z < .5 ? vec3(.80, .14, .12) : z < 1.5 ? vec3(.10, .46, .66) : z < 2.5 ? vec3(.90, .52, .12) : z < 3.5 ? vec3(.92, .68, .10) : vec3(.16, .40, .72); as = mix(as, mix(vec3(.93, .92, .88), cc, cs2) * (.85 + .2 * m), cb); as *= 1. - .35 * smoothstep(3. + w, 1.5, abs(a - hw)); c = mix(c, as, on); gR = mix(gR, mix(.82, z > 2.5 ? .34 : .74, smoothstep(.55, .75, m)), on); c *= 1. - .25 * smoothstep(20., 0., abs(a - hw - 16.)) * (1. - on);' +
      // 출발선 무늬 (코스 문)
      ' float gd = mod(d + 8000., 16000.) - 8000.; if (abs(gd) < 40. && d > 4000.) { vec2 q = floor(vec2(r, gd) / 20.); c = mix(c, vec3(mod(q.x + q.y, 2.) > .5 ? .92 : .10), on * (1. - cb)); }' +
      // 구름 그늘, 밤 불빛
      ' c *= 1. - .26 * smoothstep(.52, .66, texture2D(uNz, p * .00042 + uTm * .0016).g) * (1. - uNi);' +
      ' if (z > 2.5 && z < 3.5) { float ld = (fract(d / 300.) - .5) * 300., lx = a - 128.; float lp = exp(-(ld * ld + lx * lx) / 9500.); gE += c * vec3(1., .72, .40) * lp * 1.5 * uNi; vec2 ip = p / 150.; float sg = h12(floor(ip) + 3.); vec2 iq = fract(ip) - .5; gE += c * (sg > .66 ? vec3(1., .35, .30) : sg > .33 ? vec3(.3, .8, 1.) : vec3(1., .75, .35)) * exp(-dot(iq, iq) * 11.) * smoothstep(160., 210., a) * uNi * .9; }' +
      ' if (uHL.w > 0.) { vec2 q = vec2(x - uHL.x, d - uD) ; float cn = cos(uHL.z), sn = sin(uHL.z); q = vec2(q.x * cn - q.y * sn, q.x * sn + q.y * cn); q.y -= 44.; float sp = 20. + q.y * .22; gE += c * vec3(1., .92, .74) * exp(-pow(q.x / sp, 2.)) * smoothstep(0., 40., q.y) * exp(-max(q.y, 0.) / 210.) * uHL.w; } diffuseColor.rgb = c; }',
    rgh: ' roughnessFactor = gR;', emis: ' totalEmissiveRadiance += gE;' });
  var GX = HI ? 104 : 84, GZ = 116, gg = new THREE.PlaneGeometry(GX * CELL, GZ * CELL, GX, GZ); gg.rotateX(-Math.PI / 2); gg.translate(0, 0, -GZ * CELL / 2 + 900);
  var groundM = K.mesh(gg, ground, { recv: 1 }); groundM.frustumCulled = false;

  /* ---------- 재질과 모양 ---------- */
  var solid = K.std({ vc: 1, grain: [60, 0.1, 0.1] }), glossy = K.std({ vc: 1, key: 'gl' }), leaf = K.std({ vc: 1, wind: 0.02, grain: [40, 0.2, 0.05], key: 'lf' }), fac = K.facade({ night: Z.night, scale: 2.4 });
  var DK = '#22262b', GLS = { c: '#16202a', r: 0.07, m: 0.1 };
  function side(pts, w, bev) { var g = K.plate(pts, w, bev, null, 2); g.rotateY(Math.PI / 2); return g; }
  function archPts(c, r, y) { var o = [], i; for (i = 0; i <= 7; i++) { var a = Math.PI * i / 7; o.push([c + Math.cos(a) * r, y + Math.sin(a) * r]); } return o; }
  function wheel(b, x, u, r, w) { var p = [x, r, -u]; b.add(K.cyl(r, r, w, 16), { c: '#1b1c1f', r: 0.85, p: p, q: [0, 0, Math.PI / 2] }); b.add(K.cyl(r * 0.6, r * 0.6, w + 0.8, 12), { c: '#e6e9ec', r: 0.3, m: 0.6, p: p, q: [0, 0, Math.PI / 2] }); }
  function toy(me) { // 통통한 랠리 장난감 차
    var b = B(), P = me ? { c: '#ffb01c', r: 0.2, m: 0.15 } : { paint: 1, c: '#ffffff', r: 0.22, m: 0.15 }, L = 43, r = 10, W2 = { c: '#fdf8ec', r: 0.25 };
    b.add(side([[-L + 2, 9], [-L, 20], [-L + 4, 27], [L - 18, 26], [L - 4, 21], [L, 15], [L - 2, 8]].concat(archPts(L - 15, r + 2, 7)).concat(archPts(-L + 15, r + 2, 7)), 42, 4), Object.assign({ ao: [4, 22, 0.55] }, P));
    b.add(side([[-L + 9, 26], [-L + 17, 41], [2, 42], [17, 26]], 36, 4), GLS); b.add(K.box(33, 4, 24, 3), Object.assign({ p: [0, 42, 7] }, P));
    [-1, 1].forEach(function (s) { [[L - 15], [-L + 15]].forEach(function (u) { b.add(K.box(9, 9, 27, 4), Object.assign({ p: [s * 20.5, 21, -u[0]] }, P)); }); b.add(K.box(3, 15, 3), Object.assign({ p: [s * 16, 34, 7], q: [0, 0, s * 0.14] }, P)); b.add(K.ball(5, 14, 10), { c: '#fffbe8', e: 1.2, r: 0.15, p: [s * 13, 21, -L + 1.5], s: [1, 1, 0.6] }); b.add(K.box(10, 5, 2.4, 1, 1), { c: '#ff2a1c', e: 1, p: [s * 13, 21, L - 0.4] }); b.add(K.box(4, 3.4, 4, 1.2, 1), Object.assign({ p: [s * 22, 30, -9] }, P)); });
    b.add(K.box(38, 5, 6, 2, 1), { c: DK, r: 0.6, p: [0, 10, -L + 1] }); b.add(K.box(38, 5, 6, 2, 1), { c: DK, r: 0.6, p: [0, 10, L - 1] });
    if (me) { b.add(K.box(11, 1.2, 22, 0.4, 1), Object.assign({ p: [0, 26.6, -26], q: [-0.02, 0, 0] }, W2)); b.add(K.box(11, 1.2, 12, 0.4, 1), Object.assign({ p: [0, 28, 35] }, W2)); b.add(K.box(40, 3, 9, 1.2, 1), { c: '#d8332a', r: 0.25, p: [0, 38, 40] }); [-13, 13].forEach(function (x) { b.add(K.box(2.4, 11, 6), { c: DK, p: [x, 32, 39] }); b.add(K.cyl(3.6, 3.6, 3, 14), { c: '#fffbe8', e: 0.9, p: [x * 0.6, 29, -31], q: [Math.PI / 2, 0, 0] }); }); b.add(K.cyl(11.5, 11.5, 1.2, 28), Object.assign({ p: [0, 44.6, 7] }, W2)); b.add(K.box(11, 1, 3), { c: '#d8332a', r: 0.4, p: [0, 45.6, 1.5] }); b.add(K.box(3.2, 1, 14), { c: '#d8332a', r: 0.4, p: [1.4, 45.6, 8.4], q: [0, -0.42, 0] }); }
    else { b.add(K.cyl(10, 10, 1.2, 24), { c: '#ffffff', r: 0.3, p: [0, 44.6, 7] }); b.add(K.box(34, 3, 8, 1.2, 1), Object.assign({ p: [0, 32, 40] }, P)); }
    [-1, 1].forEach(function (s) { wheel(b, s * 18.5, L - 15, r, 9); wheel(b, s * 18.5, -L + 15, r, 9); }); return b.done();
  }
  function truckG() { var b = B(), P = { c: '#d2402f', r: 0.3, m: 0.1 }; b.add(K.box(54, 60, 116, 4), { c: '#f3efe4', r: 0.5, p: [0, 50, 24], ao: [10, 60, 0.65] }); b.add(K.box(54.6, 10, 116.6), { c: '#d2402f', p: [0, 42, 24] }); [-30, 0, 30].forEach(function (z) { b.add(K.box(50, 1.6, 3), { c: '#d9d3c4', p: [0, 80.6, 24 + z] }); }); b.add(side([[34, 10], [34, 58], [40, 62], [64, 60], [80, 36], [82, 14], [80, 9]], 50, 3), Object.assign({ ao: [6, 30, 0.6] }, P)); b.add(side([[66, 58], [80.4, 37], [76, 35], [60, 58]], 43, 1), GLS); [-1, 1].forEach(function (s) { b.add(K.box(10, 6, 3), { c: '#fffbe8', e: 1.4, p: [s * 17, 20, -82] }); b.add(K.box(4, 13, 5, 1.5, 1), { c: DK, p: [s * 30, 46, -70] }); b.add(K.cyl(3, 3, 46, 10), { c: '#c5cbd2', m: 0.9, r: 0.2, p: [s * 22, 60, -38] }); [60, -38, -62].forEach(function (u) { wheel(b, s * 22, u, 12, 10); }); }); return b.done(); }
  function tree(cs, h, r, n) { var b = B().add(K.cyl(4, 6, h, 8), { c: '#5d4433', r: 0.95, p: [0, h / 2, 0] }); for (var i = 0; i < n; i++) b.add(K.rough(K.ball(r * (0.72 + 0.3 * ((i * 37 % 10) / 10)), 16, 12), 0.05, 6 / r, i * 1.7), { c: cs[i % cs.length], r: 0.95, paint: 1, p: [i ? Math.cos(i * 2.4) * r * 0.62 : 0, h + r * 0.35 + (i % 3) * r * 0.34, i ? Math.sin(i * 2.4) * r * 0.62 : 0], ao: [h - r * 0.7, h + r * 1.4, 0.45] }); return b.done(); }
  function palm() { var b = B(), i, j; for (i = 0; i < 6; i++) b.add(K.cyl(4.6 - i * 0.3, 5.6 - i * 0.3, 20, 8), { c: i % 2 ? '#a5825e' : '#8f6d4c', r: 0.95, p: [Math.pow(i / 6, 2) * 16, 9 + i * 18, 0], q: [0, 0, -i * 0.04] }); for (i = 0; i < 9; i++) { var g = new THREE.PlaneGeometry(74, 19, 7, 2), p = g.attributes.position; for (j = 0; j < p.count; j++) { var u = (p.getX(j) + 37) / 74, w = p.getY(j); p.setXYZ(j, u * 70, 13 * Math.sin(u * 2.5) - u * u * 34 - Math.abs(w) * 0.5, w * (1 - u * 0.85) * (0.4 + 1.6 * Math.min(1, u * 3))); } g.computeVertexNormals(); b.add(g, { c: '#3f8a35', c2: '#7dbb4e', r: 0.8, p: [16, 114, 0], q: [0, i * 0.698 + (i % 2) * 0.2, (i % 3 - 1) * 0.2] }); } return b.done(); }
  function pine() { var b = B().add(K.cyl(4, 6, 30, 8), { c: '#5d4433', p: [0, 14, 0] }); for (var i = 0; i < 4; i++) { b.add(K.rough(new THREE.ConeGeometry(38 - i * 8, 42 - i * 2, 14, 3), 0.045, 0.16, i), { c: '#24533a', c2: '#5d8a72', r: 0.95, p: [0, 42 + i * 23, 0], ao: [16, 84, 0.5] }); b.add(new THREE.ConeGeometry(30 - i * 6.6, 27 - i * 1.5, 14, 1, true), { c: '#f4f8fd', r: 0.8, p: [0, 51 + i * 23.2, 0] }); } return b.done(); }
  function cactus() { var b = B(), g = { c: '#4f8a4a', c2: '#7bb062', r: 0.8 }; b.add(new THREE.CapsuleGeometry(10, 56, 6, 12), Object.assign({ p: [0, 36, 0] }, g)); [[1, 34, 24], [-1, 44, 18]].forEach(function (a) { b.add(new THREE.CapsuleGeometry(6, 14, 5, 10), Object.assign({ p: [a[0] * 17, a[1], 0], q: [0, 0, Math.PI / 2] }, g)); b.add(new THREE.CapsuleGeometry(6, a[2], 5, 10), Object.assign({ p: [a[0] * 27, a[1] + a[2] / 2, 0] }, g)); }); return b.done(); }
  function rockG(s) { return B().add(K.rough(new THREE.SphereGeometry(28, 14, 10), 0.15, 0.09, s), { c: '#ffffff', paint: 1, r: 0.95, s: [1.1, 0.85, 1], p: [0, 12, 0], ao: [-8, 30, 0.5] }).done(); }
  function house(wall, roof, snow) { var b = B().add(K.box(110, 54, 84, 2, 1), { c: wall, r: 0.9, p: [0, 27, 0], ao: [0, 40, 0.7] }); b.add(K.plate([[-64, 0], [0, 38], [64, 0]], 96, 1), { c: roof, r: 0.85, p: [0, 52, 0] }); if (snow) b.add(K.plate([[-66, 1], [0, 46], [66, 1], [60, -3], [0, 36], [-60, -3]], 100, 3), { c: '#f6f9fe', r: 0.85, p: [0, 53, 0] }); [-34, 0, 34].forEach(function (x, i) { b.add(K.box(i === 1 ? 18 : 20, i === 1 ? 34 : 20, 2), { c: i === 1 ? '#7a4a32' : snow ? '#ffd27a' : '#4a87ac', e: i !== 1 && snow ? 0.9 : 0, r: 0.3, p: [x, i === 1 ? 17 : 30, 42.4] }); }); b.add(K.box(14, 30, 14), { c: '#b9a893', p: [32, 82, -14] }); if (snow) b.add(K.box(17, 5, 17, 2, 1), { c: '#f6f9fe', p: [32, 98, -14] }); return b.done(); }
  function barn() { var b = B(), pf = [[-62, 0], [-62, 56], [-44, 88], [0, 108], [44, 88], [62, 56], [62, 0]]; b.add(K.plate(pf, 130, 1), { c: '#b8382c', r: 0.9, ao: [0, 60, 0.65] }); [[-1], [1]].forEach(function (s) { s = s[0]; b.add(K.box(40, 4, 140, 1, 1), { c: '#6a5f5a', r: 0.8, p: [s * 54.5, 73, 0], q: [0, 0, s * -1.06] }); b.add(K.box(50, 4, 140, 1, 1), { c: '#756a64', r: 0.8, p: [s * 22, 100, 0], q: [0, 0, s * -0.43] }); b.add(K.box(3, 52, 3), { c: '#fff', p: [s * 19, 26, 66] }); b.add(K.box(3, 58, 2.4), { c: '#fff', p: [0, 26, 66.4], q: [0, 0, s * 0.6] }); }); b.add(K.box(40, 3, 3), { c: '#fff', p: [0, 52, 66] }); b.add(K.box(16, 16, 2), { c: '#fff', p: [0, 78, 65.6] }); b.add(K.box(11, 11, 3), { c: '#3a2c28', p: [0, 78, 65.8] }); return b.done(); }
  var siloG = B().add(K.cyl(26, 26, 110, 22), { c: '#c9ced2', r: 0.4, m: 0.4, p: [0, 55, 0], ao: [0, 60, 0.7] }).add(new THREE.SphereGeometry(26, 22, 10, 0, 6.3, 0, 1.571), { c: '#dfe4e8', r: 0.35, m: 0.4, p: [0, 110, 0] }).done();
  var millG = B().add(K.cyl(18, 30, 130, 14), { c: '#f4ecdc', r: 0.9, p: [0, 65, 0], ao: [0, 70, 0.7] }).add(new THREE.ConeGeometry(24, 30, 14), { c: '#a8432f', p: [0, 144, 0] }).add(K.box(16, 26, 4), { c: '#6a4630', p: [0, 13, 28] }).done();
  var vaneG = (function () { var b = B().add(K.cyl(4, 4, 14, 10), { c: '#5c4636', q: [Math.PI / 2, 0, 0] }); for (var i = 0; i < 4; i++) { var a = i * Math.PI / 2; b.add(K.box(4, 88, 3), { c: '#6a5040', p: [Math.sin(a) * 44, Math.cos(a) * 44, 4], q: [0, 0, -a] }); b.add(K.box(20, 62, 1.4), { c: '#fbf5e6', r: 0.9, p: [Math.sin(a) * 54 + Math.cos(a) * 10, Math.cos(a) * 54 - Math.sin(a) * 10, 5], q: [0, 0, -a] }); } return b.done(); })();
  var fenceG = B().add(K.box(3, 5, 104, 1, 1), { c: '#f2ead8', r: 0.9, p: [0, 24, 0] }).add(K.box(3, 5, 104, 1, 1), { c: '#f2ead8', r: 0.9, p: [0, 13, 0] }).add(K.box(6, 32, 6, 1.5, 1), { c: '#e6dcc6', r: 0.9, p: [0, 15, 0] }).done();
  var tireG = B().add(K.torus(13, 6, 8, 18), { c: '#ffffff', paint: 1, r: 0.9, p: [0, 6, 0], q: [Math.PI / 2, 0, 0] }).add(K.torus(13, 6, 8, 18), { c: '#dcdcdc', paint: 1, r: 0.9, p: [0, 17, 0], q: [Math.PI / 2, 0, 0] }).done();
  var paraG = B().add(K.cyl(1.4, 1.4, 40, 6), { c: '#f0e8d8', p: [0, 20, 0] }).add(new THREE.ConeGeometry(30, 14, 12), { c: '#ffffff', paint: 1, r: 0.8, p: [0, 44, 0] }).add(new THREE.ConeGeometry(17, 8.4, 12), { c: '#fff6e0', r: 0.8, p: [0, 48.4, 0] }).add(K.box(18, 3, 42, 1, 1), { c: '#fdf6e8', r: 0.9, p: [26, 2, 6] }).done();
  var boatG = B().add(K.plate([[-20, -46], [-22, 20], [0, 54], [22, 20], [20, -46]], 18, 4), { c: '#ffffff', r: 0.35, q: [-Math.PI / 2, 0, 0], p: [0, 4, 0] }).add(K.plate([[-13, -36], [-14, 14], [0, 34], [14, 14], [13, -36]], 4, 1), { c: '#c99a68', r: 0.8, q: [-Math.PI / 2, 0, 0], p: [0, 13, 0] }).add(K.box(22, 18, 26, 3), { c: '#f0f4f6', r: 0.3, p: [0, 22, 8] }).add(K.box(23, 7, 27, 2), { c: '#2c4a62', r: 0.15, p: [0, 24, 8] }).done();
  var lampG = B().add(K.cyl(2.4, 3.4, 130, 8), { c: '#4a525c', m: 0.6, r: 0.4, p: [0, 65, 0] }).add(K.box(40, 4, 5, 1, 1), { c: '#4a525c', m: 0.6, p: [-18, 129, 0] }).add(K.box(20, 4, 9, 1.5, 1), { c: '#ffe2ae', e: 2.2, p: [-32, 126, 0] }).done();
  var acG = B().add(K.box(34, 18, 26, 2, 1), { c: '#a9b0b6', r: 0.6, p: [0, 9, 0] }).add(K.cyl(9, 9, 3, 14), { c: '#3a4046', p: [0, 19, 0] }).add(K.cyl(9, 11, 30, 12), { c: '#8a6a50', r: 0.9, p: [46, 22, 24] }).add(new THREE.ConeGeometry(12, 9, 12), { c: '#5c4636', p: [46, 41, 24] }).done();
  var coneG = B().add(K.box(24, 3, 24, 1.5, 1), { c: '#e8541c', r: 0.7, p: [0, 1.5, 0] }).add(K.cyl(2.6, 9, 32, 16), { c: '#ff6a1f', r: 0.6, p: [0, 18, 0] }).add(K.cyl(4.7, 6.4, 8, 16), { c: '#fffaf0', r: 0.6, p: [0, 20, 0], s: 1.04 }).done();
  var hayG = B().add(K.rough(K.cyl(29, 29, 50, 24), 0.025, 0.3, 2), { c: '#e6bf57', r: 1, p: [0, 28, 0], q: [0, 0, Math.PI / 2], ao: [0, 40, 0.6] }).add(K.torus(20, 1.6, 6, 24), { c: '#c79a38', p: [25.6, 28, 0], q: [0, Math.PI / 2, 0] }).add(K.torus(11, 1.6, 6, 20), { c: '#c79a38', p: [25.6, 28, 0], q: [0, Math.PI / 2, 0] }).add(K.torus(20, 1.6, 6, 24), { c: '#c79a38', p: [-25.6, 28, 0], q: [0, Math.PI / 2, 0] }).done();
  var crateG = (function () { var b = B(); [[-1, 0, 0], [1, 0.12, 0], [0, 0.4, 1]].forEach(function (q) { var x = q[0] * 23, y = q[2] ? 62 : 21; b.add(K.box(40, 40, 40, 1.5, 1), { c: '#c08a52', r: 0.9, p: [x, y, 0], q: [0, q[1], 0], ao: [0, 40, 0.7] }); [-15, 15].forEach(function (s) { b.add(K.box(42, 5, 42, 1, 1), { c: '#96643a', r: 0.9, p: [x, y + s, 0], q: [0, q[1], 0] }); }); b.add(K.box(6, 41, 42, 1, 1), { c: '#96643a', p: [x, y, 0], q: [0, q[1], 0] }); }); return b.done(); })();
  var barrG = (function () { var b = B(), i; b.add(K.box(76, 22, 6, 1.5, 1), { c: '#fbf7ee', r: 0.6, p: [0, 36, 0] }); for (i = -1; i < 2; i++) b.add(K.box(13, 26, 6.6), { c: '#e8541c', r: 0.6, p: [i * 26, 36, 0], q: [0, 0, 0.5], s: [1, 0.86, 1] }); [-28, 28].forEach(function (x) { b.add(K.box(6, 48, 6), { c: '#d8dce0', p: [x, 24, 0] }); b.add(K.box(8, 5, 40, 1, 1), { c: '#5a626a', p: [x, 3, 0] }); b.add(K.ball(6, 12, 8), { c: '#ffae1c', e: 2, p: [x, 52, 0] }); }); return b.done(); })();
  var logG = (function () { var b = B(); [[-20, 15], [20, 15], [0, 44]].forEach(function (q) { b.add(K.cyl(17, 17, 70, 16), { c: '#8a5e3e', r: 0.95, p: [q[0], q[1], 0], q: [Math.PI / 2, 0, 0] }); [-1, 1].forEach(function (s) { b.add(K.cyl(14, 14, 71, 16), { c: '#d9b084', p: [q[0], q[1], 0], q: [Math.PI / 2, 0, 0] }); }); b.add(K.box(24, 8, 70, 4), { c: '#f6f9fe', r: 0.85, p: [q[0], q[1] + 15, 0] }); }); return b.done(); })();
  var sheepG = (function () { var b = B(), i; for (i = 0; i < 9; i++) b.add(K.ball(13, 12, 9), { c: '#fbf7ec', r: 1, p: [((i % 3) - 1) * 13, 26 + (i % 2) * 5, (Math.floor(i / 3) - 1) * 9], ao: [8, 34, 0.6] }); b.add(K.ball(9, 14, 10), { c: '#3a3436', r: 0.8, p: [27, 30, 0], s: [1.2, 1, 0.9] }); [-1, 1].forEach(function (s) { b.add(K.ball(4, 8, 6), { c: '#3a3436', p: [23, 34, s * 9], s: [0.6, 0.6, 1.3] }); b.add(K.ball(1.8, 8, 6), { c: '#fff', p: [35, 33, s * 4] }); [-11, 13].forEach(function (x) { b.add(K.cyl(3, 3, 18, 8), { c: '#3a3436', p: [x, 9, s * 7] }); }); }); return b.done(); })();
  var ballG = (function () { var g = new THREE.SphereGeometry(26, 24, 16), b = B().add(g, { c: '#ffffff', r: 0.4 }).done(), p = b.attributes.position, c = b.attributes.color, C = ['#e8432f', '#fffaf0', '#2f8fd0', '#fffaf0', '#f5bf2a', '#fffaf0'].map(function (h) { return new THREE.Color(h); }); for (var i = 0; i < p.count; i++) { var k = C[Math.floor((Math.atan2(p.getZ(i), p.getX(i)) + 3.1416) / 6.2832 * 5.999)]; if (Math.abs(p.getY(i)) > 24) k = C[1]; c.setXYZ(i, k.r, k.g, k.b); } return b; })();
  var bouldG = B().add(K.rough(new THREE.SphereGeometry(27, 18, 14), 0.10, 0.10, 7), { c: '#ffffff', paint: 1, r: 0.95 }).done(), rtireG = B().add(K.torus(18, 9, 12, 26), { c: '#24262a', r: 0.9 }).add(K.torus(18, 5, 8, 26), { c: '#e9eef2', r: 0.5, s: [0.8, 0.8, 1.9] }).done();
  var oilG = (function () { var o = []; for (var i = 0; i < 22; i++) { var a = i / 22 * 6.2832, r = 40 + Math.sin(a * 3 + 1) * 7 + Math.sin(a * 5) * 4; o.push([Math.cos(a) * r, Math.sin(a) * r * 0.72]); } var g = K.plate(o, 0.8, 0.3); g.rotateX(-Math.PI / 2); return g; })();
  var padG = (function () { var b = B().add(K.box(80, 3, 78, 1.4, 1), { c: '#2c3440', r: 0.5, p: [0, 1.4, 0] }); [-1, 0, 1].forEach(function (k) { [-1, 1].forEach(function (s) { b.add(K.box(34, 1.4, 9), { c: '#ffc02e', e: 1.1, p: [s * 14.5, 3.4, k * 23 + 4], q: [0, s * -0.55, 0] }); }); }); return b.done(); })();
  var rampG = (function () { var b = B(), i; b.add(side([[-46, 0], [-44, 3], [44, 36], [46, 36], [46, 0]], 96, 1), { c: '#3f7fc4', r: 0.5 }); for (i = 0; i < 4; i++) [-1, 1].forEach(function (s) { b.add(K.box(40, 1.6, 9), { c: '#ffd23f', e: 0.25, r: 0.5, p: [s * 17, 7.5 + i * 8.0, 32 - i * 21.4], q: [0.36, s * -0.5, 0] }); }); [-1, 1].forEach(function (s) { b.add(side([[-46, 0], [-44, 8], [44, 42], [47, 42], [47, 0]], 5, 0.8), { c: '#fbf7ee', r: 0.5, p: [s * 49, 0, 0] }); }); return b.done(); })();
  var canG = B().add(K.box(34, 40, 18, 3), { c: '#2fa65a', r: 0.35, p: [0, 22, 0] }).add(K.box(20, 5, 7, 2, 1), { c: '#23834a', p: [-3, 48, 0] }).add(K.cyl(4.4, 4.4, 9, 12), { c: '#ffd23f', r: 0.4, p: [13, 46, 0], q: [0, 0, -0.35] }).add(K.plate([[0, 13], [-9, -3], [-6, -11], [0, -13], [6, -11], [9, -3]], 20, 0.6), { c: '#fffdf4', r: 0.5, e: 0.15, p: [0, 21, 0] }).done();
  var coinG = (function () { var b = B().add(K.lathe([[0, 1.8], [8, 1.8], [8.8, 2.8], [11, 2.8], [12, 1.9], [12, -1.9], [11, -2.8], [8.8, -2.8], [8, -1.8], [0, -1.8]], 26), { c: '#ffc73a', r: 0.22, m: 0.85, e: 0.16, q: [Math.PI / 2, 0, 0] }), st = [], i; for (i = 0; i < 10; i++) { var a = i / 10 * 6.2832 + Math.PI / 2, r = i % 2 ? 2.8 : 6.4; st.push([Math.cos(a) * r, Math.sin(a) * r]); } b.add(K.plate(st, 5.6, 0.4), { c: '#ffe08a', r: 0.2, m: 0.7, e: 0.2 }); return b.done(); })();
  var gateG = (function () { var b = B(), i; [-1, 1].forEach(function (s) { for (i = 0; i < 5; i++) b.add(K.cyl(19, 19, 33, 20), { c: i % 2 ? '#fdf8ec' : '#e2432f', r: 0.5, p: [s * 186, 16 + i * 33, 0] }); b.add(K.box(60, 12, 60, 4), { c: '#4a525c', p: [s * 186, 5, 0] }); }); for (i = 0; i < 13; i++) b.add(K.cyl(19, 19, 32, 20), { c: i % 2 ? '#fdf8ec' : '#e2432f', r: 0.5, p: [-192 + i * 32, 176, 0], q: [0, 0, Math.PI / 2] }); return b.done(); })();

  var SH = { cast: 1, recv: 1 }, SC = { cast: 1, recv: 1, color: 1 };
  var oilM = K.std({ c: '#15171d', r: 0.05, m: 0.2, key: 'oil' }), iceM = K.std({ c: '#a9d8f2', r: 0.04, key: 'ice' });
  var P = {
    rival: K.pool(toy(0), glossy, 16, SC), truck: K.pool(truckG(), glossy, 6, SH), coin: K.pool(coinG, glossy, 90, { cast: 1 }), can: K.pool(canG, glossy, 6, SH), cone: K.pool(coneG, solid, 60, SH), oil: K.pool(oilG, oilM, 8, { recv: 1 }), ice: K.pool(oilG, iceM, 8, { recv: 1 }), pad: K.pool(padG, solid, 8, { recv: 1 }), ramp: K.pool(rampG, solid, 5, SH),
    hay: K.pool(hayG, solid, 30, SH), crate: K.pool(crateG, solid, 24, SH), barr: K.pool(barrG, solid, 24, SH), log: K.pool(logG, solid, 24, SH), sheep: K.pool(sheepG, solid, 30, SH), ball: K.pool(ballG, glossy, 8, SH), boul: K.pool(bouldG, solid, 30, SC), rtire: K.pool(rtireG, solid, 8, SH),
    tree: K.pool(tree(['#ffffff', '#f0ead8', '#e4dcc8'], 34, 27, 6), leaf, 130, SC), palm: K.pool(palm(), leaf, 50, SH), pine: K.pool(pine(), leaf, 120, SH), cactus: K.pool(cactus(), solid, 40, SH), rock: K.pool(rockG(3), solid, 60, SC), fence: K.pool(fenceG, solid, 60, SH), tire: K.pool(tireG, solid, 90, SC),
    house: K.pool(house('#fbf4e4', '#d56a42'), solid, 26, SH), cabin: K.pool(house('#a8744c', '#7a4a32', 1), solid, 22, SH), barn: K.pool(barn(), solid, 8, SH), silo: K.pool(siloG, solid, 8, SH), mill: K.pool(millG, solid, 6, SH), vane: K.pool(vaneG, solid, 6, SH), para: K.pool(paraG, solid, 40, SC), boat: K.pool(boatG, glossy, 12, { cast: 0 }),
    bldg: K.pool(new THREE.BoxGeometry(1, 1, 1), fac, 70, { color: 1, cast: 1, recv: 1 }), ac: K.pool(acG, solid, 70, SH), lamp: K.pool(lampG, solid, 30, { cast: 0 }), gate: K.pool(gateG, solid, 3, SH)
  };
  var blob = K.blobs(60, 0.5), glow = K.glows(90, { pull: 30 });
  // 타이어 자국
  var skG = new THREE.PlaneGeometry(1, 1); skG.rotateX(-Math.PI / 2); var NSK = 220, skP = K.pool(skG, new THREE.MeshBasicMaterial({ color: 0x14161a, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), NSK, { order: 1 }), sk = [], skI = 0;
  var ZNAME = ['꽃 피는 농장', '바닷가 마을', '붉은 협곡', '불 켜진 도심', '눈 내린 마을'];
  var signT = ZNAME.map(function (n) { return K.tex(512, 96, function (x, w, h) { x.fillStyle = '#20303f'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = '800 60px "Pretendard Variable",Pretendard,system-ui,sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillText(n, w / 2, h / 2 + 4); for (var i = 0; i < 2; i++) for (var j = 0; j < 8; j++) for (var k = 0; k < 2; k++) { x.fillStyle = (j + k) % 2 ? '#fff' : '#20303f'; x.fillRect((i ? w - 24 : 0) + k * 12, j * 12, 12, 12); } }); });
  var signMat = K.std({ map: signT[1], r: 0.7, key: 'sign', e: 0xffffff, ei: 0.35, emissiveMap: signT[1] }), signM = K.mesh(new THREE.BoxGeometry(300, 56, 5), signMat, { cast: 1 }); signM.frustumCulled = false;

  var me = new THREE.Group(), carM = new THREE.Mesh(toy(1), glossy); carM.castShadow = carM.receiveShadow = true; me.add(carM); scene.add(me);

  /* ---------- 마을과 자연 ---------- */
  var COL = ['#d8332a', '#2f78c8', '#3f9a5c', '#f2efe8', '#8a52b4', '#2c3644'].map(function (c) { return new THREE.Color(c); });
  var BLO = ['#f7a8c4', '#fbc4d6', '#ef8fb0'].map(function (c) { return new THREE.Color(c).multiplyScalar(1.05); }), GRN = ['#5f9a3c', '#7db04a', '#4a8a3a'].map(function (c) { return new THREE.Color(c); }), PAR = ['#e8543a', '#2f8fd0', '#f2b52a', '#3fae8a'].map(function (c) { return new THREE.Color(c); }), RK = [new THREE.Color('#c96a40'), new THREE.Color('#8b8f98')], BC = ['#8b7f78', '#6f7f92', '#a58f78', '#5c6878', '#b7a896', '#9a6a58'].map(function (c) { return new THREE.Color(c); }), TC = [new THREE.Color('#2a2c30'), new THREE.Color('#e9e6de')];
  function h1(i, k) { var x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }
  function world(D, tm, land) {
    var W2 = land ? 1500 : 760, i, k, STEP = 130, i0 = Math.floor((D - 760) / STEP), i1 = Math.floor((D + (land ? 1500 : 1700)) / STEP);
    for (i = i0; i <= i1; i++) {
      var d = i * STEP + 65, z = -(d - D), q = zoneOf(d), g = ((d % ZL) + ZL) % ZL, cl = Math.min(g, ZL - g); if (cl < 130) continue; if (d < 0) q = 0;
      for (var s = -1; s < 2; s += 2) {
        var a = h1(i, s + 3), b = h1(i, s + 7), c = h1(i, s + 11), e = h1(i, s + 17), xs = function (off) { if (!land && off > 240) off = 240 + (off - 240) * 0.45; return cx(d) + s * off; }, curve = Math.abs(cx(d + 60) - cx(d - 60)) > 42;
        // 굽은 곳 바깥에는 타이어 벽
        if (curve && q !== 3) for (k = 0; k < 3; k++) { var dd = d - 43 + k * 43; P.tire.put(cx(dd) + s * 172, 0, -(dd - D), 0, 0, 0, 1, 1, 1, TC[(i * 3 + k) & 1]); }
        else if (q === 0) { var dx1 = cx(d + 52) - cx(d - 52); P.fence.put(xs(178), 0, z, 0, -Math.atan2(dx1, 104), 0); }
        if (q === 0) {
          if (a < 0.55) P.tree.put(xs(226 + b * 40), -2, z + c * 60, 0, e * 6, 0, 0.85 + c * 0.5, null, null, a < 0.34 ? BLO[(e * 3) | 0] : GRN[(e * 3) | 0]); if (b < 0.35) P.tree.put(xs(460 + a * 300), 4, z, 0, e * 6, 0, 1 + c * 0.6, null, null, GRN[(c * 3) | 0]);
          if (e < 0.10) { P.barn.put(xs(400 + a * 60), 0, z, 0, (s > 0 ? -0.5 : 0.5) + b * 0.6, 0, 1.1); P.silo.put(xs(400 + a * 60) + s * 110, 0, z - 60); } else if (e < 0.17) { var mx = xs(360 + a * 80); P.mill.put(mx, 0, z, 0, 0, 0, 1.15); P.vane.put(mx, 144, z + 34, -0.25, 0, tm * 0.9 + i, 1.15); } else if (e < 0.30) for (k = 0; k < 3; k++) P.sheep.put(xs(250 + k * 48 + a * 30), 0, z + h1(i, k + 40) * 90 - 40, 0, h1(i, k + 50) * 6 + Math.sin(tm * 0.4 + k) * 0.2, 0, 0.9); else if (e < 0.40) P.hay.put(xs(270 + a * 100), 0, z, 0, b * 3, 0, 1);
        } else if (q === 1) {
          if (s > 0) { if (a < 0.42) P.house.put(xs(330 + b * 70), 2, z, 0, -0.35 + c * 0.5, 0, 1.15); else if (a < 0.8) P.palm.put(xs(216 + b * 60), 0, z, 0, e * 6, 0, 0.95 + c * 0.4); if (b < 0.4) P.house.put(xs(560 + c * 160), 22, z + 40, 0, e * 0.8 - 0.4, 0, 1.1); if (c < 0.5) P.tree.put(xs(470 + a * 300), 8, z, 0, e * 6, 0, 1, null, null, GRN[(e * 3) | 0]); }
          else { if (a < 0.6) P.para.put(xs(196 + b * 16), 0, z + c * 50, 0, e * 6, 0, 0.95, null, null, PAR[(e * 4) | 0]); if (b < 0.35) P.palm.put(xs(190 + c * 14), 0, z - 30, 0, e * 6, 0, 0.8 + a * 0.3); if (e > 0.80) P.boat.put(xs(340 + a * 420), -16 + Math.sin(tm * 1.3 + i) * 3, z, Math.sin(tm + i) * 0.05, a * 6, Math.sin(tm * 1.1 + i) * 0.07, 1.2); }
        } else if (q === 2) {
          if (a < 0.34) P.cactus.put(xs(196 + b * 16), 0, z, 0, c * 6, 0, 0.8 + e * 0.4); if (b < 0.5) P.rock.put(xs(190 + c * 26), -2, z + 50, 0, a * 6, 0, 0.4 + e * 0.5, null, null, RK[0]); if (c < 0.45) P.cactus.put(xs(292 + a * 24), 70, z, 0, e * 6, 0, 0.9); if (e < 0.5) P.rock.put(xs(410 + a * 40), 146, z, 0, b * 6, 0, 0.9 + c * 0.8, null, null, RK[0]);
        } else if (q === 3) {
          if (i % 2 === 0) { var hh = 70 + a * a * 230, w1 = 150 + b * 50, bx = cx(d) + s * (226 + w1 / 2 + c * 14); P.bldg.put(bx, hh / 2 - 1, z, 0, 0, 0, w1, hh, 190, BC[(e * 6) | 0]); P.ac.put(bx - 20 + a * 20, hh - 1, z - 20 + b * 40, 0, c < 0.5 ? 0 : 1.57, 0, 1); if (land) { hh = 160 + b * 300; P.bldg.put(xs(560 + w1 / 2), hh / 2 - 1, z, 0, 0, 0, 180, hh, 200, BC[(c * 6) | 0]); P.ac.put(xs(560 + w1 / 2), hh - 1, z, 0, 0, 0, 1.2); } }
          if (a < 0.5) P.tree.put(xs(196), 0, z + 30, 0, e * 6, 0, 0.5, null, null, GRN[(e * 3) | 0]);
        } else {
          if (a < 0.75) P.pine.put(xs(212 + b * 60), 0, z + c * 60, 0, e * 6, 0, 0.75 + c * 0.45); if (b < 0.6) P.pine.put(xs(330 + a * 260), 2, z, 0, e * 6, 0, 0.9 + a * 0.5); if (e < 0.24) P.cabin.put(xs(330 + a * 80), 0, z + 30, 0, (b - 0.5) * 0.8, 0, 1.1); if (c < 0.18) P.log.put(xs(215), 0, z, 0, a * 3, 0, 0.8);
        }
      }
    }
    // 가로등 (도심)
    i0 = Math.floor((D - 500) / 300); for (i = i0; i < i0 + 8; i++) { d = i * 300 + 150; if (zoneOf(d) !== 3 || d < 0) continue; [-1, 1].forEach(function (s) { P.lamp.put(cx(d) + s * 164, 0, -(d - D), 0, s > 0 ? 0 : Math.PI, 0); glow.put(cx(d) + s * 130, 124, -(d - D), 130, '#ffce86', 0.55 * Z.night.value); }); }
    // 코스 문
    var gk = Math.max(1, Math.round((D + 300) / ZL)), gd = gk * ZL; signM.visible = false; if (gd > D - 600 && gd < D + 1900) { P.gate.put(cx(gd), 0, -(gd - D)); signM.visible = true; signM.position.set(cx(gd), 176, -(gd - D) + 22); signM.rotation.x = -0.75; signMat.map = signMat.emissiveMap = signT[gk % 5]; }
  }

  /* ---------- 날아가는 물체, 게임이 알려 준 일 ---------- */
  var fly = [], kick = 0, zoom = 0, emptyT = 0, DUST = ['#c9b48a', '#ecd9ae', '#cf7f52', '#8a8f98', '#ffffff'];
  function flyer(p, x, y, z, vx, vy, vz, sp, col, rx) { if (fly.length > 26) fly.shift(); fly.push({ p: p, x: x, y: y, z: z, vx: vx, vy: vy, vz: vz, rx: rx || 0, ry: 0, rz: 0, wx: (Math.random() - 0.5) * sp, wz: (Math.random() - 0.5) * sp, c: col, t: 0 }); }
  var WK = ['hay', 'crate', 'boul', 'barr', 'log'], MK = ['sheep', 'ball', 'boul', 'rtire', 'boul'];
  function smash(e, D, power) { // 부딪힌 물체가 날아감
    var x = cx(e.d) + e.off, z = -(e.d - D), q = zoneOf(e.d), dir = e.dir, col = null, p;
    if (e.k === 'r') { p = 'rival'; col = COL[e.c]; } else if (e.k === 'o') p = 'truck'; else if (e.k === 'm') { p = MK[q]; col = q === 4 ? '#f6f9fe' : RK[0]; } else { p = WK[q]; col = RK[0]; }
    if (!(e.k === 'w' && (q === 0 || q === 1 || q === 4))) flyer(p, x, 20, z, dir * (160 + Math.random() * 200) * power, (360 + Math.random() * 200) * power, -(320 + Math.random() * 200), 14, col);
    if (e.k === 'w') { var cs = [['#e6bf57', '#f2d57e', '#c79a38'], ['#c08a52', '#96643a', '#dcb07a'], ['#c96a40', '#a5532f'], ['#fbf7ee', '#e8541c', '#ffae1c'], ['#8a5e3e', '#d9b084', '#ffffff']][q]; F.shards(q === 2 ? 0 : 1, x, 34, z, 20, 460, q === 0 ? 11 : 10, cs, 1.1, 200); }
    else if (e.k !== 'm') { F.shards(1, x, 30, z, 14, 420, 7, [col || '#d2402f', DK, '#c5cbd2'], 1.1, 200); F.boom(x, 30, z, 20); }
    if (q === 4 || q === 2 || q === 0) for (var i = 0; i < 8; i++) F.puff(x, 20, z, { c: q === 0 ? '#f0dc9a' : DUST[q], s: 20, s2: 90, l: 0.7, vx: (Math.random() - 0.5) * 320, vz: (Math.random() - 0.5) * 320, vy: 60, a: 0.55 });
  }
  function events(L, s, D, px) {
    while (L && L.length) {
      var e = L.shift(), i, x = e.off == null ? px : cx(D) + e.off;
      if (e.t === 'reset') { F.clear(); fly.length = 0; sk.length = 0; skI = 0; emptyT = 0; lastD = 0; }
      else if (e.t === 'coin') { F.sparks(x, 26 + e.h * 110, 0, 6, 180, '#ffd76a', 0.3, 3, 0.3); F.ring(x, 26 + e.h * 110, 0, 30, '#ffe9a8', 0.25, 0, 0.6); }
      else if (e.t === 'fuel') { F.ring(x, 24, 0, 90, '#7be08f', 0.45, 1, 1); F.sparks(x, 30, 0, 16, 280, '#a8f0b8', 0.4, 3.4, 0.3); }
      else if (e.t === 'boost') { F.ring(x, 20, 0, 190, '#ffb04a', 0.5, 1, 1.2); F.sparks(x, 20, 30, 30, 560, '#ffb04a', 0.5, 4, 0.2); }
      else if (e.t === 'pad') { F.ring(x, 8, 0, 90, '#ffd25a', 0.35, 1, 1); F.sparks(x, 10, 20, 12, 340, '#ffd25a', 0.35, 3, 0.2); }
      else if (e.t === 'pass') F.sparks(px + e.dir * 34, 20, 20, 6, 180, '#ffffff', 0.25, 2.4, 0.2);
      else if (e.t === 'bump') { F.sparks(px + e.dir * 25, 22, 0, 14, 340, '#ffd58a', 0.35, 2.8); for (i = 0; i < 3; i++) F.puff(px + e.dir * 26, 14, 0, { c: '#dcdcd8', s: 10, s2: 40, l: 0.4, a: 0.4 }); }
      else if (e.t === 'cone') { flyer('cone', cx(e.d) + e.off, 8, -(e.d - D), e.dir * (160 + Math.random() * 160), 300 + Math.random() * 160, -360, 20); }
      else if (e.t === 'blast') { smash(e, D, 1.25); kick = 1; }
      else if (e.t === 'hit') { smash(e, D, 0.8); F.sparks(px, 26, -40, 20, 420, '#ffc070', 0.45, 3.4); kick = 1.4; }
      else if (e.t === 'fly') { for (i = 0; i < 10; i++) F.puff(px + (Math.random() - 0.5) * 60, 14, 30, { c: DUST[zoneOf(D)], s: 14, s2: 70, l: 0.6, vx: (Math.random() - 0.5) * 220, vz: 160, a: 0.5 }); }
      else if (e.t === 'land') { F.ring(px, 4, 0, 110, '#ffffff', 0.35, 1, 0.6); for (i = 0; i < 14; i++) { var a = i / 14 * 6.28; F.puff(px, 6, 0, { c: DUST[zoneOf(D)], s: 16, s2: 74, l: 0.6, vx: Math.cos(a) * 260, vz: Math.sin(a) * 260, a: 0.55 }); } kick = 1; }
      else if (e.t === 'slip') { for (i = 0; i < 10; i++) F.puff(px, 8, 10, { c: zoneOf(D) === 4 ? '#e6f4ff' : '#5a5c64', s: 12, s2: 50, l: 0.5, vx: (Math.random() - 0.5) * 240, vz: Math.random() * 200, a: 0.45 }); }
      else if (e.t === 'zone') { F.shards(2, cx(D) - 180, 150, 0, 40, 420, 9, ['#e8432f', '#ffd23f', '#2f8fd0', '#3fae6a', '#fff'], 2.2, 260); F.shards(2, cx(D) + 180, 150, 0, 40, 420, 9, ['#e8432f', '#ffd23f', '#2f8fd0', '#3fae6a', '#fff'], 2.2, 260); K.look.flash = [1, 0.98, 0.92, 0.3]; }
      else if (e.t === 'empty') emptyT = 0.001;
    }
  }

  /* ---------- 매 프레임 ---------- */
  var demo = 3200, camX = 0, lastPx = 0, lastD = 0, yaw = 0, roll = 0, pitch = 0, camZ = 0, FL = new THREE.Color(), snow = []; for (var si = 0; si < 40; si++) snow.push([K.rnd() * 1400 - 700, K.rnd() * 420, K.rnd() * 1500 - 1000]);
  function skid(d, x, w, l, r) { var q = sk[skI % NSK] || (sk[skI % NSK] = {}); skI++; q.d = d; q.x = x; q.w = w; q.l = l; q.r = r; }
  function update(s, dt, o, tm) {
    if (s.state === 'paused') dt = 0; var ready = s.state === 'ready' || !s.car, D, rel, spd = ready ? 300 : s.speed || s.spd; if (ready) { demo += 300 * dt; D = demo; rel = 0; } else { D = s.dist; rel = s.rel; }
    var px = cx(D) + rel, dD = A.clamp(D - lastD, 0, 120), land = X.S.W > X.S.H, i, q; lastD = D; UD.value = D;
    // 코스에 맞는 빛
    var g = D % ZL, zi = zoneOf(D), t = 0, zj = zi; if (g > ZL - 700) { zj = (zi + 1) % 5; t = (g - ZL + 700) / 1400; } else if (g < 700 && D > ZL / 2) { zj = zi; zi = (zi + 4) % 5; t = 0.5 + g / 1400; } t = t * t * (3 - 2 * t); Z.set(zi, zj, t); var zc = zoneOf(D), night = Z.night.value;
    for (i in P) P[i].begin(); blob.begin(); glow.begin(); skP.begin();
    world(D, tm, land); events(s.ev, s, D, px);
    groundM.position.set(Math.round(camX / CELL) * CELL, 0, D % CELL);

    // 길 위의 물체
    var L = ready ? [] : s.obs; for (i = 0; i < L.length; i++) {
      var e = L[i], z = -(e.d - D); if (e.gone || z > 700 || z < -1950) continue; var bx = cx(e.d), x = bx + e.off, slope = Math.atan2(cx(e.d + 30) - cx(e.d - 30), 60), zo = zoneOf(e.d);
      if (e.t === 'c') { P.coin.put(x, 26 + (e.h || 0) * 110, z, -0.5, e.ph * 0.8, 0, 1.2); if (!e.h) blob.put(x, 1.5, z, 0, 0, 0, 30, 1, 22); }
      else if (e.t === 'r') { var ya = -slope - (e.out ? e.ph * 9 : e.vx * 0.0016 + Math.cos(e.ph * 1.3) * 0.07); P.rival.put(x, 0, z, 0, ya, 0, 1, 1, 1, COL[e.c]); blob.put(x, 1.5, z, 0, ya, 0, 72, 1, 116); if (night > 0.4) { glow.put(x + 13, 22, z + 44, 40, '#ff3020', 0.9); glow.put(x - 13, 22, z + 44, 40, '#ff3020', 0.9); } if (dt && Math.random() < dt * 9) F.puff(x, 6, z + 46, { c: DUST[zo], s: 10, s2: 40, l: 0.5, vz: 60, a: 0.28 }); }
      else if (e.t === 'o') { P.truck.put(x, 0, z, 0, Math.PI - slope, 0); blob.put(x, 1.5, z, 0, -slope, 0, 90, 1, 210); glow.put(x - 17, 20, z + 84, 90, '#fff0c8', 0.8); glow.put(x + 17, 20, z + 84, 90, '#fff0c8', 0.8); }
      else if (e.t === 'b') { P.cone.put(x, 0, z, 0, 0, 0, 1.05); blob.put(x, 1.5, z, 0, 0, 0, 36, 1, 36); }
      else if (e.t === 'w') { var w = WK[zo]; if (w === 'boul') P.boul.put(x, 22, z, e.d, e.d * 2, 0, 1.15, 1, 1.15, RK[0]); else P[w].put(x, 0, z, 0, w === 'log' ? 1.57 : (e.k - 1) * 0.35, 0, w === 'crate' ? 0.86 : 1); blob.put(x, 1.5, z, 0, 0, 0, 100, 1, 84); }
      else if (e.t === 'm') { var m = MK[zo], dirm = e.vx > 0 ? 1 : -1, ro = -e.off / 27; if (m === 'sheep') P.sheep.put(x, Math.abs(Math.sin(e.ph * 9)) * 9 * (e.on ? 1 : 0), z, 0, dirm > 0 ? 0 : Math.PI, Math.sin(e.ph * 9) * 0.1); else if (m === 'rtire') P.rtire.put(x, 27, z, 0, 0, ro, 1); else if (m === 'ball') P.ball.put(x, 27 + Math.abs(Math.sin(e.ph * 5)) * 26, z, 0.4, 0, ro, 1); else P.boul.put(x, 26, z, 0, 0, ro, 1.08, 1.08, 1.08, zo === 4 ? '#f6f9fe' : RK[0]); blob.put(x, 1.5, z, 0, 0, 0, 70, 1, 60); if (e.on && dt && m !== 'ball' && Math.random() < dt * 14) F.puff(x - dirm * 22, 5, z, { c: DUST[zo], s: 10, s2: 40, l: 0.5, a: 0.4 }); }
      else if (e.t === 'l') P[zo === 4 ? 'ice' : 'oil'].put(x, 0.8, z, 0, e.d, 0, 1.15); else if (e.t === 'p') { P.pad.put(x, 0, z, 0, -slope, 0); glow.put(x, 10, z, 130, '#ffb52e', e.used ? 0.9 : 0.22 + 0.16 * Math.sin(tm * 8)); } else if (e.t === 'j') { P.ramp.put(x, 0, z, 0, -slope, 0); blob.put(x, 1.5, z, 0, 0, 0, 150, 1, 130); }
      else if (e.t === 'f') { P.can.put(x, 12 + Math.sin(tm * 3 + e.d) * 5, z, -0.35, Math.sin(tm * 1.6) * 0.5, 0, 1.25); blob.put(x, 1.5, z, 0, 0, 0, 60, 1, 46); glow.put(x, 30, z, 120, '#6fe08a', 0.4); }
    }
    for (i = fly.length - 1; i >= 0; i--) { q = fly[i]; q.t += dt; if (q.t > 1.9) { fly.splice(i, 1); continue; } q.vy -= 1100 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt + dD; if (q.y < 6) { q.y = 6; q.vy *= -0.42; q.vx *= 0.7; q.vz *= 0.7; q.wx *= 0.6; q.wz *= 0.6; } q.rx += q.wx * dt; q.rz += q.wz * dt; var fz = q.t > 1.6 ? (1.9 - q.t) / 0.3 : 1; P[q.p].put(q.x, q.y, q.z, q.rx, q.ry, q.rz, fz, fz, fz, q.c); blob.put(q.x, 1.5, q.z, 0, 0, 0, 80 * fz, 1, 80 * fz); }

    // 내 차
    var air = s.air || 0, h = air * 110, sl = Math.atan2(cx(D + 40) - cx(D - 40), 80), vx = ready ? 0 : s.car.vx, tgt = -sl - A.clamp(vx * (s.drift ? 0.00165 : 0.0011), -0.95, 0.95); if (s.spin > 0 && !ready) tgt = -sl + Math.sin(Math.min(1, (0.85 - s.spin) / 0.85) * Math.PI * 2) * 1.2;
    yaw = K.damp(yaw, tgt, s.spin > 0 ? 20 : 13, dt); roll = K.damp(roll, A.clamp(vx * 0.00032, -0.2, 0.2), 9, dt); pitch = K.damp(pitch, s.airT > 0 && !ready ? Math.cos((1 - s.airT / 1.05) * Math.PI) * 0.36 : s.boost > 0 ? 0.07 : 0, 11, dt);
    me.position.set(px, h + (ready ? 0 : Math.sin(tm * 34) * 0.4), 0); me.rotation.set(0, yaw, 0); carM.rotation.set(pitch, 0, roll); me.scale.setScalar(1.08); me.visible = !(s.inv > 0 && !(s.boost > 0) && air < 0.05 && Math.floor(tm * 16) % 2) || s.dying > 0;
    blob.put(px, 1.6, 0, 0, yaw, 0, 82 - air * 26, 1, 126 - air * 40); UL.value.set(px, 0, -yaw, night * 1.7);
    var sn = Math.sin(yaw), cs = Math.cos(yaw), rx = function (a, b) { return px + a * cs + b * sn; }, rz = function (a, b) { return -a * sn + b * cs; };
    if (night > 0.4) { glow.put(rx(-13, 46), h + 22, rz(-13, 46), 46, '#ff3020', 1); glow.put(rx(13, 46), h + 22, rz(13, 46), 46, '#ff3020', 1); }
    var off = Math.abs(rel) > 142, slide = !ready && air < 0.05 && (s.drift || s.spin > 0 || off) && spd > 120;
    if (dt && slide && dD > 0) { [-17, 17].forEach(function (a) { skid(D - rz(a, 30), rx(a, 30), 9, Math.hypot(dD, px - lastPx) + 0.3, -Math.atan2(px - lastPx, dD)); if (Math.random() < 0.75) F.puff(rx(a, 34), 7, rz(a, 34), { c: off || zc === 4 ? DUST[zc] : '#e4e2dc', s: 13, s2: off ? 60 : 52, l: 0.65, vx: -vx * 0.18 + (Math.random() - 0.5) * 50, vz: 40, vy: 26, a: off ? 0.6 : 0.42 }); }); }
    else if (dt && !ready && Math.random() < dt * 12 && air < 0.05) F.puff(px, 6, 48, { c: DUST[zc], s: 9, s2: 40, l: 0.5, vz: 60, a: 0.25 });
    if (dt && !ready && (s.boost > 0 || s.pad > 0) && !(s.dying > 0)) { [-9, 9].forEach(function (a) { for (var n = 0; n < 2; n++) F.puff(rx(a, 50), h + 12, rz(a, 50) + n * dD * 0.5, { hot: 1, s: 25, s2: 7, l: 0.17, vz: 120 + Math.random() * 120, vx: (Math.random() - 0.5) * 30 + sn * 160, a: 0.9, drag: 1 }); glow.put(rx(a, 54), h + 12, rz(a, 54), 80, '#ff9a3a', 1); }); if (s.boost > 0 && Math.random() < 0.5) F.spark(camX + (Math.random() - 0.5) * 700, 90 + Math.random() * 160, -900, 0, 0, 1900, '#fff0d0', 0.4, 1.8, 0); }
    if (emptyT > 0) { emptyT += dt; if (Math.random() < dt * 22) F.puff(rx(0, -34), 30, rz(0, -34), { c: '#8a8a8e', s: 14, s2: 70, l: 1, vy: 90, a: 0.45 }); }
    if (dt && zc === 2 && Math.random() < dt * 8) F.puff(camX - 420, 40, -Math.random() * 1000, { c: '#e0a070', s: 90, s2: 220, l: 1.6, vx: 260, a: 0.12, drag: 0 });
    for (i = 0; i < sk.length; i++) { q = sk[i]; var zz = -(q.d - D); if (zz < 700) skP.put(q.x, 1.1, zz, 0, q.r, 0, q.w, 1, q.l); }
    if (zc === 4) for (i = 0; i < snow.length; i++) { var f = snow[i]; f[1] -= 60 * dt; f[0] += Math.sin(tm + i) * 16 * dt; f[2] += dD; if (f[1] < 0) f[1] += 420; if (f[2] > 500) f[2] -= 1500; glow.put(camX + f[0], f[1], f[2], 11, '#ffffff', 0.8); }
    lastPx = px; if (dD) F.shift(0, 0, dD * 0.9); F.floor = 1; K.tick(dt); for (i in P) P[i].end(); blob.end(); glow.end(); skP.end();

    // 카메라: 비스듬히 내려다봄. 빠를수록 조금 멀리, 점프하면 가까이
    var bt = ready ? 0 : s.boost > 0 ? 1 : s.pad > 0 ? 0.5 : 0, sp = A.clamp((spd - 430) / 620, 0, 1); zoom = K.damp(zoom, bt * 0.10 + sp * 0.10 - air * 0.06, 4, dt); kick = Math.max(0, kick - dt * 4.5);
    var lead = cx(D + 420) - cx(D); camX = ready ? cx(D + 200) : K.damp(camX, cx(D) + rel * 0.62 + lead * 0.24, 6, dt); var dist = (land ? 1290 : 1400) * (1 + zoom) - kick * 26, pit = land ? 0.98 : 1.03, ty = land ? -190 : -215;
    cam.position.set(camX + o[0], Math.sin(pit) * dist + o[1] * 0.4, ty + Math.cos(pit) * dist + o[1]); cam.lookAt(camX + o[0], 0, ty + o[1]); cam.rotation.z += A.clamp(vx, -500, 500) * 0.00003;
    cam.fov = 34; cam.aspect = X.S.W / X.S.H; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); sun.follow(camX, 0, -260);
    K.look.blur = K.damp(K.look.blur, ready ? 0 : s.boost > 0 ? 0.35 : 0, 5, dt); K.look.cy = 0.34; K.look.tilt = [HI ? 0.0075 : 0.006, land ? 0.40 : 0.36, 0.30, 0.66];
  }
  X.camera = cam;
  return { camera: cam, update: update, render: K.render, warm: K.warm(), lighter: K.lighter, map: function (x, y) { return K.proj(me.position.x + (x - X.S.W / 2), 40, -(PY - y)); } };
});
