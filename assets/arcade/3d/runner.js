/* 도시 달리기 3D 장면: 햇빛 드는 옥상 위를 달림 (게임 규칙은 docs/tools/games/runner.js, 그림은 여기)
   - 좌표: 달리는 사람이 (0, 0, 0). x 앞쪽, y 위, z 카메라 쪽. 게임의 x-140 = x, 720-y = y 라서 판정 위치가 그대로 맞음
   - 구역(ZONE) 다섯: 낮 → 맑은 오후 → 노을 → 달밤 → 새벽. 색은 천천히 섞이고, 비치는 빛은 미리 구워 둔 것을 바꿔 낌
   - 건물은 자리 번호(cell)로 모양을 정하므로 저장할 것 없이 매 프레임 같은 자리에 나타남
   - 게임이 ev에 넣어 준 일(점프, 부서짐 …)을 여기서 꺼내 연기·파편을 만듦 */
Arcade.G3D.define('runner', function (X) {
  'use strict';
  var THREE = X.THREE, A = Arcade, scene = X.scene, PX = 140, G = 720, TD = 180;
  var K = A.G3D.kit(X, { seed: 11, gravity: -1500, look: { exp: 1.0, sat: 1.22, con: 1.12, vig: 0.3, bloom: 0.45, th: 1.1 } });
  var cam = K.cam = new THREE.PerspectiveCamera(46, 1, 20, 9000), HI = K.hi;

  /* ---------- 하늘과 시간 ---------- */
  var ZONE = [
    { top: '#1f74d2', hor: '#a9d8f5', bot: '#8fa9b8', sun: '#fff1d2', sk: 1.5, dir: [0.35, 0.75, 0.55], li: 3.4, lc: '#fff0d8', he: 1.26, hs: '#bcdcff', hg: '#8a7a68', cd: 0.50, cc: '#ffffff', cs: '#9fb6cf', ni: 0, ex: 1.0, fd: 0.00012 },
    { top: '#2a86b8', hor: '#cbe6f0', bot: '#a3a898', sun: '#ffe7b0', sk: 1.8, dir: [0.62, 0.55, 0.5], li: 3.5, lc: '#ffe9c8', he: 1.15, hs: '#c6e2f2', hg: '#94806a', cd: 0.44, cc: '#fffaf0', cs: '#a5b2b8', ni: 0, ex: 1.0, fd: 0.00013 },
    { top: '#4a5f9e', hor: '#ffb070', bot: '#9a6a58', sun: '#ff9a50', sk: 2.4, dir: [0.85, 0.26, 0.42], li: 3.6, lc: '#ffb27c', he: 1.84, hs: '#b9a8e0', hg: '#8a5a48', cd: 0.42, cc: '#ffc9a0', cs: '#8a6a90', ni: 0.35, ex: 1.05, fd: 0.00016 },
    { top: '#101c3a', hor: '#4a618c', bot: '#343c50', sun: '#cfe0ff', sk: 0.6, dir: [0.35, 0.62, 0.6], li: 2.6, lc: '#cdd8f4', he: 2.30, ev: 1.6, co: 1.02, hs: '#8fa2cc', hg: '#6d6270', cd: 0.50, cc: '#8495ba', cs: '#2b3550', ni: 1, ex: 1.3, sa: 0.82, fd: 0.00015 },
    { top: '#5c78c4', hor: '#ffd0b4', bot: '#a08c98', sun: '#ffd6b0', sk: 1.6, dir: [0.7, 0.36, 0.55], li: 3.0, lc: '#ffd0a8', he: 1.61, hs: '#c4c8f4', hg: '#8f7478', cd: 0.46, cc: '#ffe9e0', cs: '#a898c0', ni: 0.12, ex: 1.05, fd: 0.00015 }];
  function sun3(z) { return new THREE.Vector3().fromArray(z.dir).normalize(); }
  // 화면 앞쪽 하늘에 해가 보이도록 하늘의 해는 앞쪽(-z, +x)에, 빛은 카메라 쪽에서 비춤
  function skyDir(z) { return new THREE.Vector3(1, z.dir[1] * 0.55 + 0.02, -0.62).normalize(); }
  var sky = K.sky({ top: ZONE[0].top, hor: ZONE[0].hor, bot: ZONE[0].bot, sun: ZONE[0].sun, sunK: ZONE[0].sk, dir: skyDir(ZONE[0]).toArray(), cloud: 0.95, cloudD: ZONE[0].cd, env: 0.8, size: 0.9988 });
  var _a = new THREE.Color(), _b = new THREE.Color();
  function setSky(p, q, t) {
    function c3(u, x, y, k) { _a.set(x).lerp(_b.set(y), t); u.value.set(_a.r * k, _a.g * k, _a.b * k); }
    var u = sky.u; c3(u.uTop, p.top, q.top, 1); c3(u.uHor, p.hor, q.hor, 1); c3(u.uBot, p.bot, q.bot, 1); c3(u.uSunC, p.sun, q.sun, A.lerp(p.sk, q.sk, t)); c3(u.uClC, p.cc, q.cc, 1.05); c3(u.uClS, p.cs, q.cs, 1);
    u.uClD.value = A.lerp(p.cd, q.cd, t); u.uSunD.value.copy(skyDir(p)).lerp(skyDir(q), t).normalize();
  }
  var envs = ZONE.map(function (z) { setSky(z, z, 0); sky.rt = null; sky.bake(); return sky.rt.texture; }); setSky(ZONE[0], ZONE[0], 0);
  scene.environment = envs[0]; scene.environmentIntensity = 0.75;
  scene.fog = new THREE.FogExp2(0xbfe0f2, 0.0002);
  var hemi = new THREE.HemisphereLight('#bcdcff', '#8a7a68', 0.5); scene.add(hemi);
  var sun = K.sun({ c: '#fff0d8', i: 3.4, dir: ZONE[0].dir, area: [760, 520], far: 2600, soft: 2.2, nb: 1.2, bias: -0.0008 });
  sun.follow(330, 0, -60);
  var NI = { value: 0 }, SCR = { value: 0 };

  /* ---------- 재질 ---------- */
  var solid = K.std({ vc: 1, grain: [90, 0.10, 0.12] });               // 색·금속이 정점에 들어 있는 물건들
  var smooth = K.std({ vc: 1, key: 'sm' });                            // 결 없는 매끈한 것(사람, 드론, 코인)
  // 건물: 창문은 셰이더가 그림. 낮에는 하늘을 비추고 밤에는 불이 켜짐
  var facade = K.std({ r: 0.9, key: 'fac', uni: { uNi: NI },
    vertHead: 'varying vec3 vFP; varying vec3 vFN;\n', vert: ' vFP = (position + vec3(0., .5, 0.)) * vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vFN = normal;',
    fragHead: 'varying vec3 vFP; varying vec3 vFN; uniform float uNi; uniform sampler2D uNz;\n',
    frag: 'float fW = 0., fL = 0.; { vec3 an = abs(vFN); float hs = fract(dot(vColor.rgb, vec3(13.7, 51.3, 7.9)) * 9.); if (vFN.y < .5) { vec2 q = an.x > an.z ? vFP.zy : vFP.xy; vec2 cs = hs > .66 ? vec2(46., 52.) : hs > .33 ? vec2(38., 46.) : vec2(64., 44.); vec2 g = q / cs, id = floor(g), f = fract(g), w = fwidth(g) * .9 + .001;' +
      ' vec2 lo = hs > .66 ? vec2(.05, .10) : hs > .33 ? vec2(.24, .22) : vec2(.10, .30), hi = 1. - vec2(lo.x, hs > .66 ? .06 : .16); fW = smoothstep(lo.x - w.x, lo.x + w.x, f.x) * smoothstep(hi.x + w.x, hi.x - w.x, f.x) * smoothstep(lo.y - w.y, lo.y + w.y, f.y) * smoothstep(hi.y + w.y, hi.y - w.y, f.y);' +
      ' float av = (hi.x - lo.x) * (hi.y - lo.y); fW = mix(fW, av, smoothstep(.35, 1.1, max(w.x, w.y))); vec4 r4 = texture2D(uNz, (id + .5 + floor(hs * 90.)) / 256.); fL = step(.62, r4.a) * (.35 + .65 * fract(r4.a * 37.)); if (hs <= .33) fL *= .75;' +
      ' float sill = smoothstep(.0, .05, f.y) * smoothstep(.13, .08, f.y); diffuseColor.rgb *= 1. + sill * .25 * (1. - fW); float dirt = texture2D(uNz, q * .0016 + hs).r; diffuseColor.rgb *= .82 + .36 * dirt; diffuseColor.rgb *= .62 + .38 * smoothstep(0., 420., vFP.y);' +
      ' vec3 gl = mix(vec3(.16, .24, .30), vec3(.30, .40, .46), r4.a); diffuseColor.rgb = mix(diffuseColor.rgb, gl, fW * .92); } else { float n = texture2D(uNz, vFP.xz * .006).r; diffuseColor.rgb = mix(vec3(.42, .40, .38), diffuseColor.rgb, .35) * (.75 + .5 * n); } }',
    rgh: ' roughnessFactor = mix(roughnessFactor, .13, fW);', met: ' material.specularF90 = 1.; material.specularColor = mix(material.specularColor, vec3(.42), fW); material.specularColorBlended = mix(material.specularColorBlended, vec3(.42), fW);',
    emis: ' totalEmissiveRadiance += mix(vec3(1.35, .80, .36), vec3(1.0, .92, .72), fL) * fL * fW * uNi * .8;' });
  // 달리는 길 바닥: 보도블록 + 얼룩. 세상 위치로 그려 길이가 달라도 무늬가 이어짐
  var pave = K.std({ r: 0.86, key: 'pave', uni: { uScr: SCR }, vertHead: 'varying vec3 vWP; varying vec3 vWN; uniform float uScr;\n', vert: ' vWP = (instanceMatrix * vec4(position, 1.)).xyz; vWP.x += uScr; vWN = normal;',
    fragHead: 'varying vec3 vWP; varying vec3 vWN; uniform sampler2D uNz; float pvW;\n',
    frag: '{ pvW = 0.; vec3 c1 = vec3(.60, .52, .43); if (vWN.y > .5) { vec2 q = vWP.xz / vec2(60., 45.); q.x += .5 * mod(floor(q.y), 2.); vec2 id = floor(q), f = fract(q), w = fwidth(q) + .012; float ln = smoothstep(.0, w.x * 1.5, f.x) * smoothstep(1., 1. - w.x * 1.5, f.x) * smoothstep(.0, w.y * 1.5, f.y) * smoothstep(1., 1. - w.y * 1.5, f.y);' +
      ' float t = texture2D(uNz, (id + .5) / 256.).a; vec4 n = texture2D(uNz, vWP.xz * .0021), m = texture2D(uNz, vWP.xz * .019); c1 = mix(vec3(.55, .47, .385), vec3(.70, .625, .53), t); c1 *= .74 + .5 * n.r; c1 *= .86 + .28 * m.g; pvW = smoothstep(.56, .70, texture2D(uNz, vWP.xz * .0011 + .3).g) * .8; c1 *= 1. - pvW * .22; c1 *= mix(.50, 1., ln);' +
      ' float mid = smoothstep(4.5, 3., abs(vWP.z)) * step(.45, fract(vWP.x / 130.)); c1 = mix(c1, vec3(.93, .90, .82), mid * (.55 + .35 * m.r)); }' +
      ' else { vec2 q = vec2(abs(vWN.x) > .5 ? vWP.z : vWP.x, vWP.y) / vec2(36., 15.); q.x += .5 * mod(floor(q.y), 2.); vec2 id = floor(q), f = fract(q); float ln = smoothstep(.0, .07, f.x) * smoothstep(0., .14, f.y); float t = texture2D(uNz, (id + .5) / 256.).a; c1 = mix(vec3(.50, .245, .17), vec3(.66, .36, .25), t) * mix(.62, 1., ln); c1 *= .75 + .5 * texture2D(uNz, q * .06).r; c1 *= .55 + .45 * smoothstep(-460., -10., vWP.y); } diffuseColor.rgb *= c1; }',
    rgh: ' roughnessFactor = mix(roughnessFactor, .32, pvW);' });

  /* ---------- 도형들 ---------- */
  var B = K.build;
  var unitBox = new THREE.BoxGeometry(1, 1, 1);
  // 옥상 턱: 회색 돌
  var ledgeG = B().add(K.box(1, 1, 1), { c: '#cfc6b8', r: 0.85 }).done();
  // 틈 앞 경고 띠 (노랑·검정 빗금)
  var warnG = (function () { var b = B(); for (var i = 0; i < 9; i++) b.add(new THREE.BoxGeometry(16, 3, TD / 9), { c: i % 2 ? '#2b2b2e' : '#ffc21f', r: 0.6, p: [0, 1.2, (i - 4) * TD / 9] }); return b.done(); })();
  // 밟을 수 있는 상자 세 가지: 컨테이너, 환기 장치, 벽돌 화단. 폭과 높이가 달라 가로로 늘여도 어색하지 않게 만듦
  function crateG(k) {
    var b = B(), i;
    if (k === 0) { // 주황 컨테이너
      b.add(K.box(1, 1, 150, 0), { c: '#c9622c', c2: '#df7a3c', r: 0.62, m: 0.1, p: [0, 0.5, 0], ao: [0, 0.4, 0.55] });
      for (i = 0; i < 14; i++) b.add(new THREE.BoxGeometry(0.03, 0.80, 6), { c: '#e2874b', r: 0.55, m: 0.15, p: [-0.46 + i * 0.0708, 0.5, 75], ao: [0, 0.4, 0.6] });
      for (i = 0; i < 9; i++) b.add(new THREE.BoxGeometry(0.02, 0.80, 8), { c: '#e2874b', r: 0.55, m: 0.15, p: [-0.505, 0.5, -64 + i * 16], ao: [0, 0.4, 0.6] });
    } else if (k === 1) { // 환기 장치
      b.add(K.box(1, 1, 146, 0), { c: '#8d979f', c2: '#b4bcc2', r: 0.5, m: 0.35, p: [0, 0.5, 0], ao: [0, 0.4, 0.55] });
      for (i = 0; i < 6; i++) b.add(new THREE.BoxGeometry(0.80, 0.045, 5), { c: '#4d565e', r: 0.55, m: 0.4, p: [0, 0.22 + i * 0.105, 74.5], q: [0.5, 0, 0] });
      for (i = 0; i < 6; i++) b.add(new THREE.BoxGeometry(0.02, 0.045, 100), { c: '#4d565e', r: 0.55, m: 0.4, p: [-0.505, 0.22 + i * 0.105, 0] });
    } else { // 초록 창고
      b.add(K.box(1, 1, 150, 0), { c: '#2f6e66', c2: '#418a80', r: 0.66, p: [0, 0.5, 0], ao: [0, 0.4, 0.55] });
      for (i = 0; i < 4; i++) b.add(new THREE.BoxGeometry(0.21, 0.70, 4), { c: '#4f9c91', r: 0.6, p: [-0.36 + i * 0.24, 0.48, 75], ao: [0, 0.4, 0.7] });
      for (i = 0; i < 3; i++) b.add(new THREE.BoxGeometry(0.02, 0.70, 40), { c: '#4f9c91', r: 0.6, p: [-0.505, 0.48, -48 + i * 48], ao: [0, 0.4, 0.7] });
    }
    return b.done();
  }
  // 상자 윗면: 밝은 미끄럼 방지판 + 노란 테두리. 크기는 실제 크기로 따로 그려 늘어나 보이지 않게
  var lidG = B().add(K.box(1, 7, 156, 0), { c: '#e9e4d8', r: 0.7 }).done(), rimG = B().add(K.box(6, 9, 158, 1.5, 1), { c: '#ffbe2e', r: 0.5 }).done(), rimF = B().add(K.box(1, 9, 5, 0), { c: '#ffbe2e', r: 0.5 }).done();
  // 가시 (한 칸 38)
  var spikeG = (function () {
    var b = B(), i, z; b.add(K.box(37, 9, 150, 2, 1), { c: '#d8372c', r: 0.45, p: [0, 4.5, 0], ao: [0, 9, 0.7] });
    for (i = 0; i < 5; i++) b.add(new THREE.BoxGeometry(37.4, 5, 14), { c: '#f3efe6', r: 0.5, p: [0, 5.5, -60 + i * 30] });
    for (z = 0; z < 5; z++) for (i = 0; i < 2; i++) b.add(new THREE.ConeGeometry(6.2, 33, 8), { c: '#7c8791', c2: '#f4f8fb', r: 0.22, m: 0.9, p: [-9 + i * 18, 24, -56 + z * 28] });
    return b.done();
  })();
  // 톱날과 기둥
  var sawG = (function () {
    var p = [], i, n = 22; for (i = 0; i < n; i++) { var a = i / n * 6.2832, a2 = (i + 0.72) / n * 6.2832; p.push([Math.cos(a) * 29, Math.sin(a) * 29], [Math.cos(a2) * 22.5, Math.sin(a2) * 22.5]); }
    var b = B().add(K.plate(p, 5, 1.2), { c: '#dfe6ec', r: 0.2, m: 0.95 }); b.add(K.cyl(17, 17, 6.4, 28), { c: '#aab4bd', r: 0.35, m: 0.9, q: [Math.PI / 2, 0, 0] }); b.add(K.cyl(9, 9, 12, 20), { c: '#e2382c', r: 0.4, q: [Math.PI / 2, 0, 0] });
    for (i = 0; i < 5; i++) b.add(K.cyl(2.6, 2.6, 7.2, 10), { c: '#3a434c', r: 0.5, m: 0.4, p: [Math.cos(i * 1.2566) * 13, Math.sin(i * 1.2566) * 13, 0], q: [Math.PI / 2, 0, 0] }); return b.done();
  })();
  var postG = B().add(K.box(8, 1, 7, 0), { c: '#2f3a45', r: 0.45, m: 0.6, p: [0, 0.5, -14] }).add(K.box(3, 1, 9, 0), { c: '#ffbe2e', r: 0.5, p: [0, 0.5, -13] }).done();
  var hubG = B().add(K.box(24, 20, 14, 3), { c: '#39444f', r: 0.4, m: 0.5, p: [0, 0, -13] }).add(K.cyl(3, 3, 5, 12), { c: '#ff5a2a', e: 1.2, r: 0.4, p: [0, 14, -12] }).done();
  var baseG = B().add(K.box(46, 10, 60, 3), { c: '#ffbe2e', r: 0.55, p: [0, 5, -14], ao: [0, 10, 0.7] }).add(K.box(34, 5, 48, 2), { c: '#2f3a45', r: 0.5, p: [0, 11, -14] }).done();
  // 드론
  var droneG = (function () {
    var b = B(), i; b.add(K.ball(1, 24, 16), { c: '#eef1f4', c2: '#ffffff', r: 0.28, s: [21, 12, 17], p: [0, 0, 0] }); b.add(K.torus(17.5, 3, 8, 28), { c: '#ff7a2e', r: 0.35, s: [1.12, 1, 0.9], p: [0, -1, 0], q: [Math.PI / 2, 0, 0] });
    b.add(K.box(26, 5, 24, 2.4), { c: '#ffcf3f', r: 0.5, p: [0, 11.5, 0] }); // 밟는 자리
    b.add(K.ball(6.2, 16, 12), { c: '#17202a', r: 0.08, p: [-17, -2, 5] }); b.add(K.ball(2.2, 10, 8), { c: '#7fe0ff', e: 1.6, p: [-22, -1, 6.2] });
    for (i = 0; i < 4; i++) { var sx = i % 2 ? 1 : -1, sz = i < 2 ? 1 : -1; b.add(K.box(26, 3.4, 4, 1.4, 1), { c: '#5a6672', r: 0.4, m: 0.4, p: [sx * 20, 3, sz * 16], q: [0, -sx * sz * 0.7, 0] }); b.add(K.cyl(4, 5, 8, 12), { c: '#39444f', r: 0.4, m: 0.5, p: [sx * 30, 6, sz * 25] }); }
    b.add(K.cyl(1.6, 1.6, 12, 6), { c: '#39444f', p: [0, -14, 0] }); return b.done();
  })();
  var rotorG = B().add(K.box(34, 1, 3.4, 0.4, 1), { c: '#39444f', r: 0.4 }).done();
  var rotorDisc = new THREE.CircleGeometry(17, 28); rotorDisc.rotateX(-Math.PI / 2);
  // 코인, 방패
  var coinG = (function () { var b = B().add(K.lathe([[0, 2.2], [8.6, 2.2], [9.4, 3.2], [11.4, 3.2], [12.2, 2.2], [12.2, -2.2], [11.4, -3.2], [9.4, -3.2], [8.6, -2.2], [0, -2.2]], 30), { c: '#ffc73a', r: 0.24, m: 0.85, e: 0.12, q: [Math.PI / 2, 0, 0] }); var st = [], i; for (i = 0; i < 10; i++) { var a = i / 10 * 6.2832 + Math.PI / 2, r = i % 2 ? 2.8 : 6.4; st.push([Math.cos(a) * r, Math.sin(a) * r]); } b.add(K.plate(st, 6.6, 0.5), { c: '#ffe08a', r: 0.2, m: 0.7, e: 0.2 }); return b.done(); })();
  var shieldG = (function () { var p = [[0, -20], [-14, -8], [-16, 12], [0, 18], [16, 12], [14, -8]]; return B().add(K.plate(p, 8, 2), { c: '#f4f7fa', r: 0.25, m: 0.5 }).add(K.plate(p.map(function (q) { return [q[0] * 0.78, q[1] * 0.78]; }), 11, 1.5), { c: '#2f7fdc', r: 0.3 }).add(K.box(4, 20, 13, 1, 1), { c: '#ffffff', p: [0, 0, 0] }).add(K.box(18, 4, 13, 1, 1), { c: '#ffffff', p: [0, 2, 0] }).done(); })();
  // 옥상 소품
  var tankG = B().add(K.cyl(34, 36, 62, 22), { c: '#8a5a3a', c2: '#a8734b', r: 0.85, p: [0, 78, 0] }).add(new THREE.ConeGeometry(42, 26, 22), { c: '#6d5a4c', r: 0.8, p: [0, 121, 0] }).add(K.torus(36, 1.8, 6, 24), { c: '#5b626a', m: 0.5, p: [0, 62, 0], q: [Math.PI / 2, 0, 0] }).add(K.torus(35.4, 1.8, 6, 24), { c: '#5b626a', m: 0.5, p: [0, 94, 0], q: [Math.PI / 2, 0, 0] })
    .add(K.box(5, 48, 5), { c: '#4d545c', m: 0.4, p: [-24, 23, -20] }).add(K.box(5, 48, 5), { c: '#4d545c', m: 0.4, p: [24, 23, -20] }).add(K.box(5, 48, 5), { c: '#4d545c', m: 0.4, p: [-24, 23, 20] }).add(K.box(5, 48, 5), { c: '#4d545c', m: 0.4, p: [24, 23, 20] }).add(K.box(70, 4, 66), { c: '#5b626a', p: [0, 46, 0] }).done();
  var acG = B().add(K.box(58, 40, 40, 3), { c: '#c9ced2', r: 0.5, m: 0.2, p: [0, 22, 0], ao: [0, 20, 0.6] }).add(K.cyl(15, 15, 3, 24), { c: '#3b444c', r: 0.6, p: [-10, 23, 20.5], q: [Math.PI / 2, 0, 0] }).add(K.torus(15, 1.4, 6, 24), { c: '#e6eaec', p: [-10, 23, 22] }).add(K.box(14, 26, 2), { c: '#9aa3aa', p: [17, 23, 20.5] }).add(K.cyl(4, 4, 40, 10), { c: '#8b949b', m: 0.4, p: [36, 18, -10] }).done();
  var plantG = (function () { var b = B().add(K.box(64, 20, 30, 2, 1), { c: '#a65f3e', r: 0.9, p: [0, 10, 0], ao: [0, 20, 0.6] }).add(K.box(58, 3, 24), { c: '#4a372a', p: [0, 20, 0] }); for (var i = 0; i < 6; i++) b.add(K.rough(K.ball(13, 14, 10), 0.13, 0.35, i * 2), { c: i % 2 ? '#4f8a3a' : '#679f45', r: 0.95, p: [-24 + i * 10, 29 + (i * 7 % 9), (i % 3 - 1) * 6], ao: [18, 42, 0.45] }); return b.done(); })();
  var antG = B().add(K.cyl(1.6, 2.2, 130, 6), { c: '#6b747c', m: 0.6, r: 0.4, p: [0, 65, 0] }).add(K.box(46, 2, 2), { c: '#6b747c', m: 0.6, p: [0, 118, 0] }).add(K.box(34, 2, 2), { c: '#6b747c', m: 0.6, p: [0, 106, 0] }).add(K.box(24, 2, 2), { c: '#6b747c', m: 0.6, p: [0, 95, 0] }).add(K.ball(3, 8, 6), { c: '#ff3b2e', e: 1, p: [0, 132, 0] }).done();
  var solarG = B().add(K.box(92, 3, 54), { c: '#2c4f8a', r: 0.22, m: 0.1, p: [0, 26, 0], q: [0.5, 0, 0] }).add(K.box(96, 2, 58), { c: '#cdd3d8', r: 0.4, m: 0.5, p: [0, 24.4, 0], q: [0.5, 0, 0] }).add(K.box(3, 26, 3), { c: '#8b949b', p: [-36, 12, -10] }).add(K.box(3, 26, 3), { c: '#8b949b', p: [36, 12, -10] }).done();
  // 빨랫줄 (천은 바람에 흔들림)
  var lineG = B().add(K.cyl(2, 2, 70, 8), { c: '#7d868e', m: 0.4, p: [-90, 35, 0] }).add(K.cyl(2, 2, 70, 8), { c: '#7d868e', m: 0.4, p: [90, 35, 0] }).add(K.box(180, 1, 1), { c: '#e8e8e8', p: [0, 66, 0] }).done();
  var clothG = (function () { var b = B(), cs = ['#f2efe6', '#e8776a', '#6fa8d8', '#f3c35a', '#f2efe6']; for (var i = 0; i < 5; i++) { var g = new THREE.PlaneGeometry(26, 34 + (i % 2) * 10, 4, 6); b.add(g, { c: cs[i], r: 0.95, p: [-66 + i * 33, 48 - (i % 2) * 5, 0] }); } return b.done(); })();
  var clothM = K.std({ vc: 1, side: THREE.DoubleSide, key: 'cloth', vert: ' { float k = max(0., 66. - position.y) / 40.; transformed.z += sin(uTm * 3.2 + position.x * .09 + position.y * .05) * 8. * k; }' });
  var birdG = (function () { var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -5, 0, 0, 5, -14, 0, -2, 0, 0, 5, 0, 0, -5, 14, 0, -2], 3)); g.computeVertexNormals(); return g; })();
  var birdM = K.patch(new THREE.MeshBasicMaterial({ color: 0x3d4650, side: THREE.DoubleSide }), { key: 'bird', vert: ' transformed.y += abs(position.x) * .8 * sin(uTm * 11. + instanceMatrix[3].z);' });

  /* ---------- 묶음 ---------- */
  var SH = { cast: 1, recv: 1 };
  var P = {
    seg: K.pool(unitBox, pave, 24, { recv: 1 }), ledge: K.pool(ledgeG, solid, 60, SH), warn: K.pool(warnG, smooth, 30, { recv: 1 }),
    c0: K.pool(crateG(0), solid, 14, SH), c1: K.pool(crateG(1), solid, 14, SH), c2: K.pool(crateG(2), solid, 14, SH), lid: K.pool(lidG, solid, 30, SH), rim: K.pool(rimG, smooth, 60, { recv: 1 }), rimF: K.pool(rimF, smooth, 30, { recv: 1 }),
    spike: K.pool(spikeG, smooth, 30, SH), saw: K.pool(sawG, smooth, 12, SH), post: K.pool(postG, solid, 12, SH), hub: K.pool(hubG, smooth, 12, SH), base: K.pool(baseG, solid, 12, SH),
    drone: K.pool(droneG, smooth, 16, SH), rotor: K.pool(rotorG, smooth, 64, { cast: 0 }), disc: K.pool(rotorDisc, new THREE.MeshBasicMaterial({ color: 0x8a96a2, transparent: true, opacity: 0.22, depthWrite: false }), 64),
    coin: K.pool(coinG, smooth, 90, { cast: 1 }), shield: K.pool(shieldG, smooth, 4, SH),
    city: K.pool(unitBox, facade, 260, { color: 1 }), near: K.pool(unitBox, facade, 60, { color: 1, recv: 1, cast: 1 }),
    tank: K.pool(tankG, solid, 14, SH), ac: K.pool(acG, solid, 40, SH), plant: K.pool(plantG, solid, 30, SH), ant: K.pool(antG, solid, 24, { cast: 1 }), solar: K.pool(solarG, smooth, 20, SH), line: K.pool(lineG, solid, 8, SH), cloth: K.pool(clothG, clothM, 8, { cast: 1 }),
    bird: K.pool(birdG, birdM, 24)
  };
  var blob = K.blobs(60, 0.42), glow = K.glows(40, { pull: 14 });
  // 아래쪽 거리: 안개에 묻힌 도로
  var street = K.mesh(new THREE.PlaneGeometry(16000, 9000), K.std({ c: '#6f7478', r: 0.95 }), { p: [2500, -1010, -2500], q: [-Math.PI / 2, 0, 0] }); street.material.map = null;

  /* ---------- 달리는 사람 ---------- */
  var me = new THREE.Group(), body = new THREE.Group(); me.add(body); scene.add(me);
  var SKIN = '#f0bf98', HOOD = '#e4532f', HOOD2 = '#f2743f', PANT = '#2b4468', SHOE = '#f7f5ef', HAIR = '#33241c';
  function part(b, to) { var m = new THREE.Mesh(b.done(), smooth); m.castShadow = true; m.receiveShadow = true; to.add(m); return m; }
  var torso = new THREE.Group(); torso.position.y = 30; body.add(torso);
  part(B().add(K.box(17, 24, 13, 6, 3), { c: HOOD, c2: HOOD2, r: 0.8, p: [0, 12, 0] }).add(K.torus(6.4, 3.1, 8, 18), { c: HOOD, r: 0.85, p: [-1, 23.5, 0], q: [Math.PI / 2, 0, 0], s: [1.05, 1.05, 1] }).add(K.box(18, 5, 13.6, 2.2), { c: '#f7f5ef', r: 0.8, p: [0, 9, 0] })
    .add(K.box(9, 20, 13.5, 4, 2), { c: '#2f7f86', r: 0.7, p: [-10.5, 13, 0] }).add(K.box(4, 8, 9, 1.6), { c: '#3f98a0', r: 0.7, p: [-15.6, 9.5, 0] }).add(K.box(3, 17, 3), { c: '#23636a', p: [4.5, 14, 6.6], q: [0, 0, 0.12] }).add(K.box(3, 17, 3), { c: '#23636a', p: [4.5, 14, -6.6], q: [0, 0, 0.12] }), torso);
  var head = new THREE.Group(); head.position.set(1.5, 27, 0); torso.add(head);
  part(B().add(K.ball(9.6, 24, 18), { c: SKIN, r: 0.65, p: [0.6, 8, 0], s: [0.98, 1.02, 0.95] }).add(new THREE.SphereGeometry(10.4, 24, 12, 0, 6.2832, 0, 1.62), { c: '#f7f5ef', r: 0.7, p: [0, 9, 0] }).add(K.box(10, 1.8, 13, 0.8), { c: HOOD, r: 0.7, p: [10.5, 9.4, 0], q: [0, 0, -0.12] }).add(K.box(6, 6.5, 15, 2.6), { c: HAIR, r: 0.9, p: [-7, 5.5, 0] })
    .add(K.torus(10.6, 1.5, 8, 24, Math.PI), { c: '#2b333c', r: 0.3, p: [-0.5, 9, 0], q: [0, Math.PI / 2, 0] }).add(K.cyl(4.6, 4.6, 3.6, 18), { c: '#2b333c', r: 0.3, p: [-0.5, 8, 10], q: [Math.PI / 2, 0, 0] }).add(K.cyl(4.6, 4.6, 3.6, 18), { c: '#2b333c', r: 0.3, p: [-0.5, 8, -10], q: [Math.PI / 2, 0, 0] }).add(K.cyl(3, 3, 4, 14), { c: HOOD, r: 0.4, p: [-0.5, 8, 10.2], q: [Math.PI / 2, 0, 0] })
    .add(K.ball(1.35, 8, 8), { c: '#20180f', r: 0.2, p: [9.2, 8.2, 3.4] }).add(K.ball(1.35, 8, 8), { c: '#20180f', r: 0.2, p: [9.2, 8.2, -3.4] }), head);
  function limb(z, len, r1, r2, c, y, x, to, tip) { var g = new THREE.Group(); g.position.set(x, y, z); to.add(g); var b = B().add(new THREE.CapsuleGeometry(r1, len, 5, 12), { c: c, r: 0.8, p: [0, -len / 2, 0], s: [1, 1, 1] }); if (tip) tip(b, len); part(b, g); return g; }
  var armU = [], armL = [], legU = [], legL = [];
  [1, -1].forEach(function (s) {
    var u = limb(s * 10, 9, 3.3, 3, HOOD, 21, 0, torso), l = limb(0, 9, 2.7, 2.4, HOOD2, -10, 0, u, function (b, n) { b.add(K.ball(3.4, 12, 10), { c: SKIN, r: 0.65, p: [0, -n - 1.5, 0] }); }); armU.push(u); armL.push(l);
    var h = limb(s * 4.6, 12, 4.1, 3.6, PANT, 31, 0, body), k = limb(0, 12, 3.4, 3, PANT, -14, 0, h, function (b, n) { b.add(K.box(14, 5.6, 7.6, 2.4), { c: SHOE, r: 0.6, p: [3, -n - 2.2, 0] }).add(K.box(14.4, 2, 7.8, 0.9), { c: HOOD, r: 0.6, p: [3, -n - 4.6, 0] }); }); legU.push(h); legL.push(k);
  });
  // 목도리: 뒤로 날리는 천
  var scarfN = 9, scG = new THREE.PlaneGeometry(1, 1, scarfN - 1, 1), scM = new THREE.Mesh(scG, new THREE.MeshStandardMaterial({ color: '#ffd23f', roughness: 0.8, side: THREE.DoubleSide })); scM.frustumCulled = false; scM.castShadow = true; scene.add(scM);
  var scP = []; for (var i = 0; i < scarfN; i++) scP.push(new THREE.Vector3(-i * 7, 56, 0));
  // 방패 거품
  var bubble = new THREE.Mesh(new THREE.SphereGeometry(46, 32, 24), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { uT: K.time, uK: { value: 1 } }, vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position, 1.); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec3 vN; varying vec3 vV; uniform float uT, uK; void main(){ float f = pow(1. - abs(dot(normalize(vN), vV)), 2.2); vec3 c = mix(vec3(.35, .70, 1.), vec3(1.), f * .6); float s = pow(max(0., dot(normalize(vN), normalize(vec3(-.4, .7, .6)))), 40.); gl_FragColor = vec4(c * (.6 + f) + s, (f * .75 + .06 + s) * uK); }' })); scene.add(bubble); bubble.visible = false;
  // 최고 기록 깃발
  var flag = new THREE.Group(); scene.add(flag);
  part(B().add(K.cyl(2.4, 2.8, 150, 10), { c: '#f2f4f6', r: 0.3, m: 0.4, p: [0, 75, 0] }).add(K.ball(5, 12, 10), { c: '#ffc73a', m: 0.8, r: 0.25, p: [0, 152, 0] }).add(K.cyl(14, 16, 6, 16), { c: '#8b949b', p: [0, 3, 0] }), flag);
  var flagTex = K.tex(256, 128, function (x, w, h) { x.fillStyle = '#e4532f'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = '900 50px "Pretendard Variable",Pretendard,system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('최고', w / 2, 40); x.fillText('기록', w / 2, 90); });
  var flagM = new THREE.Mesh(new THREE.PlaneGeometry(74, 40, 12, 4), K.std({ map: flagTex, side: THREE.DoubleSide, r: 0.8, key: 'flag', vert: ' transformed.z += sin(uTm * 6. - position.x * .12) * 5. * smoothstep(-37., 20., position.x);' })); flagM.position.set(39, 128, 0); flagM.castShadow = true; flag.add(flagM); flag.position.z = -TD / 2 + 16;

  /* ---------- 자리 번호로 정하는 도시 ---------- */
  function h1(i, k) { var x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }
  var PAL = ['#c7b299', '#b5653f', '#d8cdbb', '#8d9aa5', '#a9b7bd', '#c98f63', '#7d8b86', '#e2d6c2', '#9a7f74', '#b9c4cc'].map(function (c) { return new THREE.Color(c); });
  // [z, 칸 폭, 최소 높이, 최대 높이, 왼쪽 끝, 오른쪽 끝, 두께]  높이는 달리는 옥상(0)이 기준
  var ROWS = [[-430, 250, -230, 20, -700, 2300, 220], [-820, 300, -160, 240, -900, 3400, 260], [-1350, 340, -80, 420, -900, 4600, 300], [-2100, 420, 0, 700, -900, 6600, 340], [-3300, 560, 60, 1050, -800, 9500, 420]];
  var FRONT = [330, 330, -330, -120, -900, 1500, 260];
  function drawCity(sc) {
    P.city.begin(); P.near.begin(); P.tank.begin(); P.ac.begin(); P.plant.begin(); P.ant.begin(); P.solar.begin(); P.line.begin(); P.cloth.begin();
    ROWS.forEach(function (r, ri) {
      if (!HI && ri === 4) { } var cw = r[1], a = Math.floor((sc + r[4]) / cw), b = Math.ceil((sc + r[5]) / cw);
      for (var i = a; i <= b; i++) {
        var u = h1(i, ri), v = h1(i, ri + 9), w = cw * (0.72 + 0.24 * h1(i, ri + 20)), top = r[2] + (r[3] - r[2]) * v * v, x = i * cw + cw / 2 - sc, hh = top + 1010, z = r[0] - u * 60;
        P.city.put(x, -1010 + hh / 2, z, 0, 0, 0, w, hh, r[6], PAL[(h1(i, ri + 30) * 10) | 0]);
        if (v > 0.62 && ri > 0) P.city.put(x, top + 26, z, 0, 0, 0, w * 0.45, 52, r[6] * 0.4, PAL[(u * 10) | 0]);
        if (ri < 2) { // 가까운 옥상에는 소품
          var k = h1(i, 50 + ri); if (k < 0.24) P.tank.put(x - w * 0.18, top, z, 0, u * 6, 0, 1); else if (k < 0.55) { P.ac.put(x - w * 0.2, top, z + 40, 0, 0, 0, 1.1); P.ac.put(x + w * 0.12, top, z + 40, 0, 0, 0, 1.1); } else if (k < 0.72) P.solar.put(x, top, z + 40, 0, 0, 0, 1.2);
          if (u > 0.55) P.ant.put(x + w * 0.3, top, z - 20, 0, u, 0, 1);
        }
      }
    });
    // 길 바로 옆: 뒤쪽 옥상 정원 (길보다 조금 낮음)
    var cw = 420, i0 = Math.floor((sc - 800) / cw), i1 = Math.ceil((sc + 2200) / cw), i, x;
    for (i = i0; i <= i1; i++) {
      x = i * cw + cw / 2 - sc; var q = h1(i, 70), top = -34 - h1(i, 71) * 46, w = cw - 34 - h1(i, 72) * 40;
      P.near.put(x, top - 480, -TD / 2 - 118, 0, 0, 0, w, 960, 200, PAL[(h1(i, 73) * 10) | 0]);
      var z = -TD / 2 - 110;
      if (q < 0.2) { P.line.put(x, top, z, 0, 0.1, 0, 1); P.cloth.put(x, top, z, 0, 0.1, 0, 1); P.plant.put(x + 150, top, z, 0, 1.4, 0, 1); }
      else if (q < 0.45) { P.plant.put(x - 90, top, z + 20, 0, 0, 0, 1.2); P.plant.put(x + 10, top, z + 20, 0, 0, 0, 1.2); P.plant.put(x + 110, top, z - 40, 0, 1.57, 0, 1.2); P.ac.put(x + 60, top, z - 40, 0, 0, 0, 1); }
      else if (q < 0.65) { P.solar.put(x - 80, top, z, 0, 0, 0, 1.1); P.solar.put(x + 40, top, z, 0, 0, 0, 1.1); }
      else if (q < 0.85) { P.tank.put(x + 60, top, z - 10, 0, q * 9, 0, 1.05); P.ac.put(x - 70, top, z + 10, 0, 0, 0, 1.2); }
      else { P.ac.put(x - 100, top, z + 20, 0, 0, 0, 1.2); P.ac.put(x - 20, top, z + 20, 0, 0, 0, 1.2); P.ant.put(x + 100, top, z, 0, 0, 0, 1.1); }
      // 앞쪽 낮은 옥상
      x = i * cw + cw * 0.2 - sc; top = -190 - h1(i, 81) * 150;
      P.near.put(x, top - 420, TD / 2 + 190, 0, 0, 0, cw - 60 - h1(i, 82) * 60, 840, 230, PAL[(h1(i, 83) * 10) | 0]);
      if (h1(i, 84) < 0.5) { P.ac.put(x - 60, top, TD / 2 + 160, 0, 0, 0, 1.2); P.plant.put(x + 60, top, TD / 2 + 190, 0, 0.6, 0, 1.2); } else { P.solar.put(x - 40, top, TD / 2 + 180, 0, 0, 0, 1.1); P.plant.put(x + 90, top, TD / 2 + 150, 0, 1.2, 0, 1.2); }
    }
    ['city', 'near', 'tank', 'ac', 'plant', 'ant', 'solar', 'line', 'cloth'].forEach(function (k) { P[k].end(); });
  }

  /* ---------- 길과 장애물 ---------- */
  var SY = -0.95, XL = -640, XR = 2300;
  function drawTrack(s, sc, tm) {
    var obs = s.obs || [], pits = [], i, o, x0 = XL, segs = [], z;
    for (i = 0; i < obs.length; i++) if (obs[i].t === 'pit') pits.push([obs[i].x - PX, obs[i].x - PX + obs[i].w]);
    pits.sort(function (a, b) { return a[0] - b[0]; });
    for (i = 0; i < pits.length; i++) { if (pits[i][0] > x0) segs.push([x0, pits[i][0], i > 0 || x0 > XL, 1]); x0 = Math.max(x0, pits[i][1]); }
    segs.push([x0, XR, x0 > XL, 0]);
    for (var k in P) if (!/city|near|tank|ac|plant|ant|solar|line|cloth/.test(k)) P[k].begin(); blob.begin(); glow.begin();
    segs.forEach(function (g) {
      var w = g[1] - g[0], c = (g[0] + g[1]) / 2; P.seg.put(c, -450, 0, 0, 0, 0, w, 900, TD);
      P.ledge.put(c, 3, TD / 2 - 5, 0, 0, 0, w, 14, 12); P.ledge.put(c, 6, -TD / 2 + 6, 0, 0, 0, w, 24, 13); P.ledge.put(c, -14, TD / 2 + 3, 0, 0, 0, w, 8, 8);
      if (g[2]) P.warn.put(g[0] + 9, 0, 0); if (g[3]) P.warn.put(g[1] - 9, 0, 0);
    });
    for (i = 0; i < obs.length; i++) {
      o = obs[i]; var x = o.x - PX; if (o.dead || x > XR) continue;
      if (o.t === 'block') {
        var cx = x + o.w / 2, p = [P.c0, P.c1, P.c2][o.k % 3]; p.put(cx, 0, 0, 0, 0, 0, o.w, o.h - 5, 1); P.lid.put(cx, o.h - 3.5, 0, 0, 0, 0, o.w + 2, 1, 1); P.rim.put(x + 1, o.h - 3, 0); P.rim.put(x + o.w - 1, o.h - 3, 0); P.rimF.put(cx, o.h - 3, 77, 0, 0, 0, o.w, 1, 1); blob.put(cx, 1, 6, 0, 0, 0, o.w * 1.25, 1, 230);
      } else if (o.t === 'spike') { for (var n = 0; n < o.n; n++) P.spike.put(x + 19 + n * 38, o.y, 0); }
      else if (o.t === 'saw') {
        var y = G - o.y, yb = G - o.y0, hi = yb + (o.amp || 0) + 24; P.base.put(x, 0, 0); P.post.put(x, 8, 0, 0, SY, 0, 1.1, hi, 1); P.hub.put(x, y, 0, 0, SY, 0); P.saw.put(x, y, 0, 0, SY, -tm * 11, 1.08); blob.put(x, 1, 0, 0, 0, 0, 80, 1, 60);
      } else if (o.t === 'drone') {
        var dy = G - o.y, tl = Math.sin(tm * 2.4 + o.ph) * 0.08; P.drone.put(x, dy, 0, 0, 0, tl);
        for (n = 0; n < 4; n++) { var rx = x + (n % 2 ? 30 : -30), rz = n < 2 ? 25 : -25, ry = dy + 11 + (n % 2 ? 30 : -30) * tl; P.rotor.put(rx, ry, rz, 0, tm * 38 + n, 0); P.disc.put(rx, ry + 0.6, rz); } blob.put(x, 1.5, 0, 0, 0, 0, 90, 1, 70);
      }
    }
    var coins = s.coins || []; for (i = 0; i < coins.length; i++) { o = coins[i]; var c = o.x - PX; if (c < XR) P.coin.put(c, G - o.y + Math.sin(tm * 4 + i * 0.5) * 2, 0, 0, tm * 3.4 + o.x * 0.004, 0, 1.1); }
    var it = s.items || []; for (i = 0; i < it.length; i++) { P.shield.put(it[i].x - PX, G - it[i].y + Math.sin(tm * 3) * 6, 0, 0, tm * 1.8, 0, 1.25); glow.put(it[i].x - PX, G - it[i].y, 0, 110, '#6fb8ff', 0.35); }
    for (i = 0; i < 14; i++) { var bx = ((i * 137 + tm * 26 * (1 + (i % 3) * 0.2)) % 1700) - 300; P.bird.put(bx + (i % 5) * 30, 330 + Math.sin(i * 3.3) * 90 + Math.sin(tm + i) * 10, -700 - (i % 4) * 130, 0, -1.2, 0, 1.1); }
  }

  /* ---------- 사람 움직임 ---------- */
  var pose = { run: 0, air: 0, flip: 0, lean: 0, sq: 0, die: 0 };
  function lerpA(g, z, k, dt) { g.rotation.z = K.damp(g.rotation.z, z, k, dt); }
  function drawMe(s, dt, sc, tm) {
    var p = s.P, idle = !p || s.state === 'ready', y = idle ? 0 : G - p.y, vy = idle ? 0 : p.vy, air = !idle && !p.ground, dead = s.dying > 0, rush = s.rush > 0;
    var ph = (idle ? tm * 220 : sc) * 0.0245, sn = Math.sin(ph), cs = Math.cos(ph), i;
    me.position.set(0, y, 0); me.visible = !(s.safe > 0 && !rush && Math.floor(tm * 16) % 2) || dead;
    pose.sq = K.damp(pose.sq, p && p.squash > 0 ? 1 : 0, 26, dt); body.scale.set(1 + pose.sq * 0.12, 1 - pose.sq * 0.2, 1 + pose.sq * 0.12);
    if (dead) { pose.die = Math.min(1, pose.die + dt * 4); body.rotation.z = pose.die * 1.45; body.position.y = pose.die * 5; }
    else { pose.die = 0; if (air && p.flip) { pose.flip = Math.min(1, pose.flip + dt * 2.5); } else if (!air) pose.flip = 0; var fl = pose.flip < 1 ? pose.flip * pose.flip * (3 - 2 * pose.flip) : 1; body.rotation.z = -fl * 6.2832 - (rush ? 0.42 : 0.13); body.position.y = air ? 0 : Math.abs(sn) * 3.5; if (pose.flip > 0 && pose.flip < 1) { body.position.y = 30 * (1 - Math.cos(fl * 6.2832)) * 0.5 + 0; } }
    torso.rotation.y = air ? 0 : -cs * 0.18; head.rotation.z = dead ? 0 : 0.10; head.rotation.y = Math.sin(tm * 0.7) * 0.06;
    for (i = 0; i < 2; i++) {
      var d = i ? -1 : 1, k = 22;
      if (dead) { lerpA(legU[i], d * 0.5, 9, dt); lerpA(legL[i], -0.7, 9, dt); lerpA(armU[i], 2.2 + d * 0.4, 9, dt); lerpA(armL[i], 0.5, 9, dt); }
      else if (air) { var up = vy < 0; if (pose.flip > 0 && pose.flip < 0.9) { lerpA(legU[i], 1.9, k, dt); lerpA(legL[i], -2.1, k, dt); lerpA(armU[i], 1.2, k, dt); lerpA(armL[i], 1.4, k, dt); } else { lerpA(legU[i], i ? (up ? -0.5 : 0.1) : (up ? 1.35 : 0.85), k, dt); lerpA(legL[i], i ? (up ? -0.9 : -0.5) : (up ? -1.5 : -0.45), k, dt); lerpA(armU[i], i ? (up ? 1.6 : 2.2) : (up ? -0.9 : 2.0), k, dt); lerpA(armL[i], 0.9, k, dt); } }
      else { var q = d * sn, c2 = d * cs; legU[i].rotation.z = q * 0.95 + 0.22; legL[i].rotation.z = -0.25 - Math.max(0, c2 * 1.0 + 0.35) * 1.15; armU[i].rotation.z = -q * 0.95 - 0.1; armL[i].rotation.z = 1.35 + q * 0.25; }
    }
    // 목도리
    var spd = idle ? 300 : s.speed || 300, hx = Math.sin(-body.rotation.z) * 52, hy = Math.cos(body.rotation.z) * 52; scP[0].set(hx - 5, y + hy + 1, 0);
    for (i = 1; i < scarfN; i++) { var a = scP[i], b = scP[i - 1]; a.x -= spd * 0.55 * dt; a.y += (Math.sin(tm * 13 - i * 0.9) * 26 - 30) * dt; a.z = Math.sin(tm * 9 - i * 0.8) * i * 0.7; var dx = a.x - b.x, dy = a.y - b.y, l = Math.sqrt(dx * dx + dy * dy) || 1, m = 6.5; a.x = b.x + dx / l * m; a.y = b.y + dy / l * m; }
    var g = scG.attributes.position; for (i = 0; i < scarfN; i++) { var w = 4.2 * (1 - i * 0.02); g.setXYZ(i, scP[i].x, scP[i].y + w, scP[i].z); g.setXYZ(i + scarfN, scP[i].x, scP[i].y - w, scP[i].z); } g.needsUpdate = true; scG.computeVertexNormals(); scM.visible = me.visible;
    bubble.visible = !!s.shield; bubble.position.set(2, y + 34, 0);
    // 발밑 그림자: 높이 뛸수록 작고 옅게
    var fl2 = 0; (s.obs || []).forEach(function (o) { if (o.t === 'block' && !o.dead && o.x < PX + 14 && o.x + o.w > PX - 14 && G - o.h >= (p ? p.y : G) - 6) fl2 = Math.max(fl2, o.h); }); var hgt = Math.max(0, y - fl2); blob.put(0, fl2 + 1.5, 0, 0, 0, 0, 62 - hgt * 0.08, 1, 44 - hgt * 0.06);
    if (rush && !dead) glow.put(-6, y + 34, 6, 170, '#ff9a3a', 0.55 + Math.sin(tm * 30) * 0.1);
  }

  /* ---------- 게임이 알려 준 일 ---------- */
  var kick = 0, fovK = 0, dustT = 0, CRC = [['#c9622c', '#e2874b', '#ffbe2e'], ['#8d979f', '#4d565e', '#e9e4d8'], ['#2f6e66', '#4f9c91', '#ffbe2e']], F = K.fx;
  function events(list) {
    while (list && list.length) {
      var e = list.shift(), x = (e.x == null ? PX : e.x) - PX, y = G - (e.y == null ? G : e.y), i;
      if (e.t === 'reset') { F.clear(); kick = 0; }
      else if (e.t === 'jump') for (i = 0; i < 6; i++) F.puff(-6, y + 4, (i - 3) * 6, { c: '#d9cbb6', s: 10, s2: 34, l: 0.45, vx: -120 - i * 22, vy: 30, vz: (i - 2.5) * 30, a: 0.5 });
      else if (e.t === 'jump2') { F.ring(0, y + 6, 0, 46, '#ffffff', 0.35, 1, 0.8); for (i = 0; i < 5; i++) F.puff(0, y, (i - 2) * 8, { c: '#ffffff', s: 10, s2: 30, l: 0.35, vy: -160, vx: -60, vz: (i - 2) * 50, a: 0.45 }); }
      else if (e.t === 'land') { var n = Math.min(10, 4 + e.v / 180); for (i = 0; i < n; i++) F.puff(0, y + 3, 0, { c: '#d9cbb6', s: 9, s2: 36, l: 0.5, vx: (i / n - 0.6) * 260, vy: 24, vz: (Math.random() - 0.5) * 220, a: 0.5 }); kick = Math.max(kick, Math.min(1, e.v / 1600)); }
      else if (e.t === 'coin') { F.sparks(x, y, 0, 7, 190, '#ffd76a', 0.35, 3.2, 0.4); F.ring(x, y, 0, 26, '#ffe9a8', 0.25, 0, 0.7); }
      else if (e.t === 'stomp') { F.shards(1, x, y, 0, 14, 420, 8, ['#eef1f4', '#ff7a2e', '#39444f', '#ffcf3f'], 1.1, 120); F.boom(x, y, 0, 20); kick = 0.7; }
      else if (e.t === 'smash') { var cl = e.k === 'block' ? CRC[e.kind % 3] : e.k === 'spike' ? ['#d8372c', '#f3efe6', '#c9d2d9'] : ['#dfe6ec', '#ffbe2e', '#39444f']; for (i = 0; i < (e.k === 'block' ? 26 : 16); i++) F.shard(i % 3 ? 1 : 0, x + (Math.random() - 0.5) * e.w, y + (Math.random() - 0.5) * e.h, (Math.random() - 0.5) * 120, 300 + Math.random() * 620, 120 + Math.random() * 560, (Math.random() - 0.5) * 520, 8 + Math.random() * 15, cl[i % 3], 1.3); F.boom(x, y, 20, 26); kick = 1; }
      else if (e.t === 'rush') { F.ring(0, 34, 0, 190, '#ffb04a', 0.5, 0, 1.2); F.sparks(0, 34, 0, 34, 620, '#ffb04a', 0.6, 5, 0.2); fovK = 1.6; }
      else if (e.t === 'shield') F.ring(0, y + 34, 0, 80, '#8fcaff', 0.4, 0, 1);
      else if (e.t === 'shieldOff') { F.shards(0, 0, 34, 0, 18, 380, 9, ['#8fcaff', '#e6f4ff'], 0.8); F.ring(0, 34, 0, 120, '#cfe8ff', 0.4, 0, 1); }
      else if (e.t === 'goal') { for (i = 0; i < 60; i++) F.shard(2, -60 + Math.random() * 260, 260 + Math.random() * 90, (Math.random() - 0.5) * 160, (Math.random() - 0.3) * 260, 60 + Math.random() * 200, (Math.random() - 0.5) * 200, 9, ['#ffd23f', '#e4532f', '#3f8fe0', '#58b368', '#ffffff'][i % 5], 2.2); }
      else if (e.t === 'die') { kick = 1.4; if (!e.fall) { for (i = 0; i < 12; i++) F.puff(0, y + 24, 0, { c: '#e6ddd0', s: 16, s2: 60, l: 0.8, vx: (Math.random() - 0.5) * 420, vy: Math.random() * 260, vz: (Math.random() - 0.5) * 300, a: 0.6 }); F.sparks(0, y + 24, 0, 20, 420, '#ffe0a0', 0.5, 4); } }
    }
  }

  /* ---------- 카메라 ---------- */
  var eye = new THREE.Vector3(), tgt = new THREE.Vector3(), camY = 0, first = true, zP = 0, zT = 1, zFrom = 0, idleSc = 0, lastDist = 0, envI = 0;
  function camera(s, dt, o, tm) {
    var land = X.S.W > X.S.H, idle = s.state === 'ready' || !s.P, y = idle ? 0 : Math.max(-60, G - s.P.y), r = s.rush > 0 ? 1 : 0, spd = idle ? 0 : A.clamp((s.speed - 340) / 430, 0, 1);
    camY = K.damp(camY, y * 0.45, y < camY ? 5 : 7, dt); fovK = K.damp(fovK, r, 5, dt); kick = Math.max(0, kick - dt * 5);
    var ca = land ? { ex: -270, ey: 215, ez: 610, tx: 330, ty: 62, tz: -40, f: 38 } : { ex: -560, ey: 365, ez: 335, tx: 385, ty: 22, tz: 0, f: 51 };
    var sw = idle ? Math.sin(tm * 0.25) * 50 : 0;
    eye.set(ca.ex - spd * 60 - r * 30 + sw, ca.ey + camY + spd * 25 - kick * 10, ca.ez + spd * 50); tgt.set(ca.tx + spd * 50, ca.ty + camY * 0.85 - kick * 5, ca.tz);
    cam.position.set(eye.x + o[0] * 0.7, eye.y + o[1] * 0.7, eye.z); cam.lookAt(tgt.x + o[0] * 0.4, tgt.y + o[1] * 0.4, tgt.z);
    cam.fov = ca.f + fovK * 9 + spd * 3; cam.aspect = X.S.W / X.S.H; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }

  function zoneAt(s, dt) {
    var z = (s.zone || 0) % 5; if (z !== zP) { zFrom = zP; zP = z; zT = 0; } if (s.state === 'ready') { zP = zFrom = 0; zT = 1; }
    if (zT < 1) zT = Math.min(1, zT + dt / 5); var a = ZONE[zFrom], b = ZONE[zP], t = zT * zT * (3 - 2 * zT);
    setSky(a, b, t); var ei = t < 0.5 ? zFrom : zP; if (ei !== envI) { envI = ei; scene.environment = envs[ei]; } scene.environmentIntensity = 0.95 * A.lerp(a.ev || 1, b.ev || 1, t) * (1 - 0.5 * Math.sin(t * Math.PI) * (zT < 1 ? 1 : 0));
    _a.set(a.hor).lerp(_b.set(b.hor), t); scene.fog.color.copy(_a).multiplyScalar(0.96); scene.fog.density = A.lerp(a.fd, b.fd, t); street.material.color.copy(_a).multiplyScalar(0.55);
    sun.color.set(a.lc).lerp(_b.set(b.lc), t); sun.intensity = A.lerp(a.li, b.li, t); K.sunDir.copy(sun3(a)).lerp(sun3(b), t).normalize(); K.fx.light.value.copy(K.sunDir);
    hemi.color.set(a.hs).lerp(_b.set(b.hs), t); hemi.groundColor.set(a.hg).lerp(_b.set(b.hg), t); hemi.intensity = A.lerp(a.he, b.he, t); NI.value = A.lerp(a.ni, b.ni, t); K.look.exp = A.lerp(a.ex, b.ex, t); K.look.con = A.lerp(a.co || 1.12, b.co || 1.12, t); K.look.sat = 1.22 * A.lerp(a.sa || 1, b.sa || 1, t);
  }

  function update(s, dt, o, tm) {
    var idle = s.state === 'ready' || !s.P, d; if (idle) { idleSc += 260 * dt; d = idleSc; } else d = s.dist;
    var dx = idle ? 260 * dt : d - lastDist; if (dx < 0 || dx > 300) dx = 0; lastDist = d; if (s.state === 'paused') dt = 0;
    SCR.value = d % 46800; zoneAt(s, dt); events(s.ev);
    drawTrack(s, d, tm); drawMe(s, dt, d, tm); drawCity(d);
    if (!idle && s.P.ground && !(s.dying > 0) && s.state === 'playing') { dustT -= dt * (s.rush > 0 ? 3 : 1); if (dustT < 0) { dustT = 0.07; F.puff(-10, G - s.P.y + 3, (Math.random() - 0.5) * 14, { c: '#d9cbb6', s: 6, s2: 24, l: 0.4, vy: 22, a: 0.32 }); } }
    if (s.rush > 0) { for (var i = 0; i < 2; i++) F.puff(-14 - Math.random() * 10, G - s.P.y + 14 + Math.random() * 40, (Math.random() - 0.5) * 20, { hot: 1, s: 22, s2: 6, l: 0.32, vx: 40, a: 0.8 }); F.spark(200 + Math.random() * 500, 10 + Math.random() * 260, (Math.random() - 0.5) * 300, -500, 0, 0, '#fff0d0', 0.3, 1.6, 0); }
    if (dx) F.shift(-dx, 0, 0);
    F.floor = 0; K.tick(dt);
    for (var k in P) if (!/^(city|near|tank|ac|plant|ant|solar|line|cloth)$/.test(k)) P[k].end(); blob.end(); glow.end();
    var fd = s.bestM > 100 ? s.bestM * 10 - d : -9999; flag.visible = !idle && fd > -500 && fd < 2200; flag.position.x = fd;
    sun.follow(330, 0, -60); camera(s, dt || 0.0001, o, tm); K.look.blur = K.damp(K.look.blur, s.rush > 0 ? 0.55 : 0, 5, dt); K.look.cx = 0.35; K.look.cy = 0.42;
    first = false;
  }
  X.camera = cam;
  return { camera: cam, update: update, render: K.render, warm: K.warm(), lighter: K.lighter, map: function (x, y) { return K.proj(x - PX, G - y, 0); } };
});
