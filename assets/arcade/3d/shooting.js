/* 별빛 수호대 3D 장면 (게임 규칙은 shooting/index.html, 그림은 여기. 이 게임은 3D 전용)
   - 그림 파일을 쓰지 않습니다. 무늬(skin)는 시작할 때 캔버스로 만들고, 기체는 도형을 합쳐(Kit) 만듭니다.
   - 구역: 1 성운 초입(난파 함대) / 2 용암 협곡 / 3 심연 요새. setPhase와 moveWorld가 바꾸고 흘려보냅니다.
   - 몹: MODEL에 모양, MCNT에 최대 수, MGLOW에 빛 색. 게임의 TYPES에 종류를 더하면 여기에도 더해야 합니다.
     모두 BatchedMesh 하나(mob3)로 그립니다. r187은 addGeometry 뒤 addInstance를 따로 불러야 합니다.
   - 보스: drawSpider / drawCarrier / drawEmpress. 약점 위치는 게임의 boss.parts(ox, oy, open)를 그대로 따릅니다.
   - 화면은 renderPost가 그립니다(빛 번짐, 구역이 바뀔 때 어두워짐).
   - 셰이더는 warm에서 미리 만듭니다. 조명 수가 바뀌면 전부 다시 만들어져 멈추므로 조명을 숨기거나 늘리지 마세요.
     같은 이유로 한 재질을 일반 물체와 InstancedMesh에 함께 쓰지 않습니다.
   - 가벼운 설정(LITE): 휴대폰, 품질 보통 이하, 느렸던 기기. 무늬를 작게, 요철과 일부 번짐을 뺍니다.
     플레이 중 느려지면 g3d.js가 lighter()를 부르고 해상도를 낮춥니다. */
Arcade.G3D.define('shooting', function (X) {
  'use strict';
  var THREE = X.THREE, A = Arcade, scene = X.scene;
  var W = 540, H = 960, LITE = !!X.lite, HI = X.level >= 2 && !LITE;
  /* 크기 조정: 보이는 크기를 줄여 화면 여유를 확보합니다. 판정(히트박스)은 그대로 둡니다.
     PC 기준 배율에 모바일 추가 배율을 곱합니다 (모바일은 화면이 작아 조금만 키웁니다).
     보스는 모바일 추가 배율을 두지 않습니다 (원래 모바일 배율이 없어 PC와 같은 크기입니다). */
  var SHIP_S0 = 0.72, ENEMY_S0 = 0.8, BOLT_S0 = 0.85, ORB_S0 = 0.9, BOSS_S0 = 0.8;
  var cam = X.planeCam(W * 0.5, H * 0.42, 1200);

  scene.add(new THREE.HemisphereLight(0xc0b8ff, 0x1a0a30, 0.9));
  var key = new THREE.DirectionalLight(0xfff0d0, 1.6); key.position.set(W * 0.8, 300, 600); scene.add(key);

  /* 가장자리가 잘려 보이지 않는 부드러운 빛 */
  function softStops(g, rgb, k) { for (var i = 0; i <= 14; i++) { var r = i / 14; g.addColorStop(r, 'rgba(' + rgb + ',' + (Math.exp(-r * r * k) * Math.pow(1 - r, 1.6)).toFixed(4) + ')'); } }
  var softTex = X.canvasTex(128, 128, function (x) { var g = x.createRadialGradient(64, 64, 0, 64, 64, 64); softStops(g, '255,255,255', 3.2); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  X.glowTex = function () { return softTex; };
  X.glow = function (hex, size, op) { var m = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color: hex, transparent: true, opacity: op == null ? 1 : op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.scale.set(size, size, 1); return m; };

  /* ---------- 그래픽 시안: 잡음 텍스처 · 성운 · 행성 · 폭발 · 빛 번짐 ---------- */
  var NZ = 256;
  var noiseTex = (function () {
    var tab = new Float32Array(65536), seed = 1337, i;
    for (i = 0; i < 65536; i++) { seed = (seed * 16807) % 2147483647; tab[i] = seed / 2147483647; }
    function vn(x, y, p, o) {
      var xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, x1 = (xi + 1) % p, y1 = (yi + 1) % p; xi %= p; yi %= p;
      fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
      var a = tab[(yi * 131 + xi * 17 + o) & 65535], b = tab[(yi * 131 + x1 * 17 + o) & 65535], c = tab[(y1 * 131 + xi * 17 + o) & 65535], d = tab[(y1 * 131 + x1 * 17 + o) & 65535];
      return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
    }
    var dat = new Uint8Array(NZ * NZ * 4);
    for (var y = 0; y < NZ; y++) for (var x = 0; x < NZ; x++) {
      var r = 0, g = 0, rd = 0, amp = 0.5, p = 4, k = (y * NZ + x) * 4;
      for (var o = 0; o < 6; o++) {
        var u = x / NZ * p, v = y / NZ * p;
        r += vn(u, v, p, o * 7919) * amp; g += vn(u, v, p, 30011 + o * 6151) * amp;
        rd += (1 - Math.abs(vn(u, v, p, 50021 + o * 4001) * 2 - 1)) * amp; amp *= 0.5; p *= 2;
      }
      dat[k] = r * 255; dat[k + 1] = g * 255; dat[k + 2] = rd * 255; dat[k + 3] = tab[(y * 257 + x) & 65535] * 255;
    }
    var t = new THREE.DataTexture(dat, NZ, NZ, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  })();

  /* 성운: 화면 전체를 덮는 한 장. 잡음을 서로 휘게 섞어 구름 결을 만들고 아래로 흐르게 함 */
  var NEB_COL = [null, [[0.012, 0.02, 0.11], [0.30, 0.035, 0.34], [0.02, 0.27, 0.48], [1.0, 0.42, 0.62]],
    [[0.05, 0.025, 0.012], [0.42, 0.14, 0.03], [0.16, 0.10, 0.22], [1.0, 0.66, 0.30]],
    [[0.045, 0.005, 0.02], [0.42, 0.015, 0.05], [0.16, 0.02, 0.26], [1.0, 0.20, 0.22]]];
  var nebU = { uN: { value: noiseTex }, uT: { value: 0 }, uC: { value: NEB_COL[1].map(function (c) { return new THREE.Vector3(c[0], c[1], c[2]); }) } };
  var nebMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: nebU, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }',
    fragmentShader: [
      'uniform sampler2D uN; uniform float uT; uniform vec3 uC[4]; varying vec2 vUv;',
      'float star(vec2 p, float sc, float th){ vec2 g = floor(p * sc), f = fract(p * sc) - .5; float h = texture2D(uN, (g + .5) / 256.).a, h2 = texture2D(uN, (g + vec2(37.5, 91.5)) / 256.).a;',
      '  vec2 o = (vec2(h2, fract(h2 * 7.3)) - .5) * .6; return step(th, h) * (1. - smoothstep(.0, .13, length(f - o))) * (.6 + .4 * sin(uT * (1. + h2 * 3.) + h2 * 40.)); }',
      'void main(){',
      '  vec2 p = vec2(vUv.x * .5625, vUv.y);',
      '  vec2 q = p * .42 + vec2(.08, uT * .010);',
      '  vec2 w = vec2(texture2D(uN, q * .8 + vec2(uT * .0020, .13)).r, texture2D(uN, q * .8 + vec2(.37, .71 - uT * .0016)).g) - .5;',
      '  float a = texture2D(uN, q + w * .55).r;',
      '  float b = texture2D(uN, q * 1.7 + w * .8 + vec2(.21, uT * .004)).g;',
      '  float r = texture2D(uN, q * 1.25 + w * .9 + vec2(.53, .17)).b;',
      '  float dens = smoothstep(.40, .74, a * .68 + b * .34);',
      '  float hue = smoothstep(.36, .64, texture2D(uN, q * .55 + w * .25 + vec2(.6, .3)).g);',
      '  float dust = smoothstep(.50, .70, texture2D(uN, q * 1.1 - w * .7 + vec2(.77, .41)).r);',
      '  float fil = pow(smoothstep(.56, .86, r), 2.) * dens;',
      '  vec3 c = uC[0] * (.35 + .9 * a);',
      '  c += mix(uC[1], uC[2], hue) * dens * (.35 + .9 * b);',
      '  c += uC[3] * fil * .42;',
      '  c *= 1. - dust * .72;',
      '  c = max(c, 0.); float lum = dot(c, vec3(.3, .5, .2)); c *= .16 + 1.5 * smoothstep(.02, .30, lum); c = mix(vec3(lum), c, 1.35); c = max(c, 0.) * .5;',
      '  vec2 s = p + vec2(0., uT * .008);',
      '  c += vec3(.75, .85, 1.) * (star(s, 78., .93) * .5 + star(s + vec2(.3, uT * .006), 40., .965) * 1.2) * (1. - dens * .6);',
      '  c *= 1. - .35 * (1. - smoothstep(.0, .35, vUv.y));', /* 전투기가 있는 아래쪽은 조금 어둡게 */
      '  gl_FragColor = vec4(c, 1.);',
      '  #include <colorspace_fragment>',
      '}'].join('\n') }));
  nebMesh.frustumCulled = false; nebMesh.renderOrder = -100; scene.add(nebMesh);

  /* 가까운 별: 빠르게 지나가는 빛줄기 */
  var STN = HI ? 46 : 26, stk = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: X.glowTex('#ffffff'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), STN), stkD = [];
  stk.frustumCulled = false; scene.add(stk);
  (function () { var c = new THREE.Color(); for (var i = 0; i < STN; i++) { var z = Math.random(); stkD.push({ x: Math.random() * (W + 160) - 80, y: -Math.random() * H, z: z }); c.setRGB(0.55, 0.75, 1).multiplyScalar(0.16 + z * z * 0.42); stk.setColorAt(i, c); } })();

  /* 행성: 위도별 구름 띠 + 소용돌이 + 고리 그림자. 고리: 가는 띠 수십 겹 + 행성 그림자 */
  var SUN = new THREE.Vector3(-0.74, 0.56, 0.30).normalize(), RN = new THREE.Vector3(0, 1, 0);
  var planet = new THREE.Group(), PR = 440, pTilt = new THREE.Group(); planet.add(pTilt);
  pTilt.rotation.set(0.36, 0, -0.40); pTilt.updateMatrixWorld(true); RN.applyQuaternion(pTilt.quaternion);
  var RING_GL = 'float ringD(float q){ if (q < 1.24 || q > 2.28) return 0.; float a = texture2D(uN, vec2(q * .55, .37)).r, b = texture2D(uN, vec2(q * 2.3, .81)).g, c = texture2D(uN, vec2(q * 7.9, .13)).r;'
    + ' float d = smoothstep(.34, .66, a * .55 + b * .5) * .75 + .25 * b; d *= .55 + .9 * smoothstep(.3, .7, c); d *= smoothstep(1.24, 1.50, q) * .75 + .25; d *= smoothstep(1.24, 1.27, q) * smoothstep(2.28, 2.25, q);'
    + ' d *= 1. - .94 * smoothstep(1.925, 1.94, q) * smoothstep(2.015, 2.00, q); d *= 1. - .8 * smoothstep(.007, .003, abs(q - 2.17)); return clamp(d, 0., 1.); }';
  var pU = { uN: { value: noiseTex }, uT: { value: 0 }, uL: { value: SUN }, uRN: { value: RN }, uR: { value: PR } };
  var planetBall = new THREE.Mesh(new THREE.SphereGeometry(PR, 96, 64), new THREE.ShaderMaterial({ uniforms: pU,
    vertexShader: 'varying vec3 vO; varying vec3 vN; varying vec3 vP; void main(){ vO = normalize(position); vN = normalize(mat3(modelMatrix) * normal); vP = mat3(modelMatrix) * position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: ['uniform sampler2D uN; uniform float uT; uniform vec3 uL; uniform vec3 uRN; uniform float uR; varying vec3 vO; varying vec3 vN; varying vec3 vP;', RING_GL,
      'void main(){ vec3 n = normalize(vN), o = normalize(vO); float lat = asin(clamp(o.y, -1., 1.)) / 3.14159, lon = atan(o.x, o.z) / 6.28318;',
      '  float jet = texture2D(uN, vec2(.21, lat * 1.3)).r - .5; vec2 p = vec2(lon * 2. + uT * (.0016 + jet * .006), lat * 2.);',
      '  vec2 w1 = vec2(texture2D(uN, p * vec2(1., 2.2)).r, texture2D(uN, p * vec2(1., 2.2) + .37).g) - .5;',
      '  vec2 w2 = vec2(texture2D(uN, p * vec2(3., 6.) + w1 * .7).g, texture2D(uN, p * vec2(3., 6.) + w1 * .7 + .53).r) - .5;',
      '  float y = lat + w1.y * .030 + w2.y * .020;',
      '  float b1 = texture2D(uN, vec2(.13, y * 1.7)).r, b2 = texture2D(uN, vec2(.67, y * 5.3)).g, b3 = texture2D(uN, vec2(.41, y * 14.)).r;',
      '  float f = texture2D(uN, vec2(p.x * 2.5, y * 9.) + w2 * .5).b, fine = texture2D(uN, vec2(p.x * 7., y * 26.) + w2 * .9).g;',
      '  float s = smoothstep(.28, .72, b1 * .5 + b2 * .42 + (b3 - .5) * .35 + (f - .5) * .22);',
      '  vec3 c = mix(vec3(.050, .034, .036), vec3(.235, .125, .080), smoothstep(.0, .45, s)); c = mix(c, vec3(.46, .345, .245), smoothstep(.40, .78, s)); c = mix(c, vec3(.60, .54, .47), smoothstep(.74, 1., s) * .8);',
      '  c = mix(c, vec3(.32, .075, .040), smoothstep(.56, .74, b2) * smoothstep(.40, .70, f) * .75);',
      '  c *= .62 + .55 * f + .45 * (fine - .5);',
      '  vec2 sp = vec2((lon + .035) * 1.0, (lat + .115)) / vec2(.050, .030); float sr = length(sp + w2 * .5); float swirl = .5 + .5 * sin(sr * 9. - atan(sp.y, sp.x) * 2. + f * 4.);',
      '  c = mix(c, mix(vec3(.20, .035, .02), vec3(.55, .24, .13), swirl), smoothstep(1.15, .75, sr) * .9); c *= 1. - .45 * smoothstep(.25, .0, abs(sr - 1.2));',
      '  c = mix(c, vec3(.07, .075, .10), smoothstep(.30, .47, abs(lat)));', /* 극지방은 어두운 푸른 회색 */
      '  float d = dot(n, uL), day = smoothstep(-.06, .55, d) * (.35 + .65 * clamp(d, 0., 1.));',
      '  float dl = dot(uL, uRN), k = -dot(vP, uRN) / dl; if (k > 0.) { float q = length(vP + uL * k) / uR; day *= 1. - .88 * ringD(q); }',
      '  c *= day * 1.32 + .005;',
      '  float nz2 = clamp(n.z, 0., 1.), rim = pow(1. - nz2, 3.5); c *= 1. - .55 * pow(1. - nz2, 2.);',
      '  c += vec3(.30, .42, .62) * rim * smoothstep(-.12, .5, d) * .75 + vec3(.50, .16, .06) * smoothstep(.16, .0, abs(d - .02)) * .10;',
      '  gl_FragColor = vec4(c, 1.);', '  #include <colorspace_fragment>', '}'].join('\n') }));
  pTilt.add(planetBall);
  var ringG = new THREE.RingGeometry(PR * 1.24, PR * 2.28, 160, 1); ringG.rotateX(-Math.PI / 2);
  var planetRing = new THREE.Mesh(ringG, new THREE.ShaderMaterial({ uniforms: { uN: pU.uN, uL: pU.uL, uR: pU.uR, uS: { value: 1 }, uT: pU.uT }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vP; varying vec3 vO; void main(){ vO = position; vP = mat3(modelMatrix) * position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: ['uniform sampler2D uN; uniform vec3 uL; uniform float uR; uniform float uS; uniform float uT; varying vec3 vP; varying vec3 vO;', RING_GL,
      'void main(){ float q = length(vO.xz) / uR, a = ringD(q); vec2 e = vO.xz / uR; float g = texture2D(uN, e * 1.9 + uT * .002).b, gr = texture2D(uN, e * 9.).a;',
      '  float d = dot(vP, uL), pd = length(vP - uL * d) / (uR * uS), sh = d < 0. ? smoothstep(.97, 1.05, pd) : 1.;',
      '  vec3 c = mix(vec3(.20, .135, .11), vec3(.62, .52, .42), texture2D(uN, vec2(q * 1.7, .57)).r * 1.5 - .25); c *= .72 + .45 * g; c *= .88 + .24 * gr;',
      '  gl_FragColor = vec4(c * (.015 + .74 * sh), a * (.80 + .15 * g));', '  #include <colorspace_fragment>', '}'].join('\n') }));
  pTilt.add(planetRing);
  var planetHalo = X.glow('#8a6a5a', PR * 3.0, 0.16); planetHalo.position.set(-70, 55, -PR * 1.1); planet.add(planetHalo);
  planet.position.set(650, 20, -1400); scene.add(planet);
  var planetS = 1;

  /* 폭발: 불덩이(0)와 충격파(1)를 한 번에 그림. 모양은 셰이더가 나이로 계산 */
  var BMAX = 16, BN = BMAX * 2, bGeo = new THREE.InstancedBufferGeometry(); (function () { var pl = new THREE.PlaneGeometry(2, 2); bGeo.index = pl.index; bGeo.attributes.position = pl.attributes.position; })();
  var bP = new THREE.InstancedBufferAttribute(new Float32Array(BN * 4), 4), bA = new THREE.InstancedBufferAttribute(new Float32Array(BN * 3), 3), bC = new THREE.InstancedBufferAttribute(new Float32Array(BN * 3), 3);
  bGeo.setAttribute('iP', bP); bGeo.setAttribute('iA', bA); bGeo.setAttribute('iC', bC); bGeo.instanceCount = 0;
  var boomMesh = new THREE.Mesh(bGeo, new THREE.ShaderMaterial({ uniforms: { uN: { value: noiseTex } }, transparent: true, depthWrite: false, depthTest: false, premultipliedAlpha: true,
    vertexShader: 'attribute vec4 iP; attribute vec3 iA; attribute vec3 iC; varying vec2 vQ; varying vec3 vA; varying vec3 vC; void main(){ vQ = position.xy; vA = iA; vC = iC; gl_Position = projectionMatrix * viewMatrix * vec4(iP.xyz + vec3(position.xy * iP.w, 0.), 1.); }',
    fragmentShader: [
      'uniform sampler2D uN; varying vec2 vQ; varying vec3 vA; varying vec3 vC;',
      'void main(){ float t = vA.x, sd = vA.y, r = length(vQ); if (r > 1.) discard; vec3 c; float a = 0.;',
      '  if (vA.z < .5) {',
      '    vec2 d = vQ / max(r, .001); float n = texture2D(uN, vQ * .32 + sd + d * -t * .10).r, m = texture2D(uN, vQ * .75 + sd * 1.7 - d * t * .22).b;',
      '    float grow = 1. - pow(1. - min(t * 2.6, 1.), 3.);',
      '    float f = (.30 + .62 * grow) - r + (n - .5) * 1.15 + (m - .5) * .55 - t * t * 1.05;',
      '    float body = smoothstep(.0, .20, f) * (1. - smoothstep(.72, 1., r)); float heat = clamp(f * 1.7, 0., 1.) * (1. - t * .85);',
      '    c = mix(vC * .30, vC * 1.5, smoothstep(.02, .32, heat)); c = mix(c, vec3(2.4, 1.25, .42), smoothstep(.22, .52, heat)); c = mix(c, vec3(4.2, 3.7, 3.0), smoothstep(.50, .86, heat));',
      '    float fade = 1. - smoothstep(.55, 1., t); a = body * fade; c *= a; a *= .55;',
      '    float fl = exp(-r * r * 9.) * pow(max(1. - t * 5.5, 0.), 2.); c += (vC * .6 + 1.) * fl * 3.6;',
      '  } else {',
      '    float e = 1. - pow(1. - t, 3.); float w = mix(.10, .025, t); float k = (r - e * .93) / w; float g = exp(-k * k) + .28 * smoothstep(e * .93 - .32, e * .93, r) * step(r, e * .93);',
      '    c = (vC * 1.1 + .35) * g * pow(1. - t, 1.7) * 1.5;',
      '  }',
      '  gl_FragColor = vec4(c, a); }'].join('\n') }));
  boomMesh.frustumCulled = false; boomMesh.renderOrder = 40; scene.add(boomMesh);

  /* 불꽃 파편: 위치를 셰이더에서 계산하므로 파편이 많아도 가벼움 */
  var SPN = HI ? 26 : 14, sGeo = new THREE.InstancedBufferGeometry(); (function () { var pl = new THREE.PlaneGeometry(1, 1); sGeo.index = pl.index; sGeo.attributes.position = pl.attributes.position; })();
  var sP = new THREE.InstancedBufferAttribute(new Float32Array(BMAX * SPN * 4), 4), sA = new THREE.InstancedBufferAttribute(new Float32Array(BMAX * SPN * 4), 4), sC = new THREE.InstancedBufferAttribute(new Float32Array(BMAX * SPN * 3), 3);
  sGeo.setAttribute('iP', sP); sGeo.setAttribute('iA', sA); sGeo.setAttribute('iC', sC); sGeo.instanceCount = 0;
  var spMesh = new THREE.Mesh(sGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: ['attribute vec4 iP; attribute vec4 iA; attribute vec3 iC; varying vec2 vQ; varying vec3 vC;',
      'void main(){ float t = iP.w; vec2 d = vec2(cos(iA.x), sin(iA.x)); float k = exp(-3.6 * t); float dist = iA.y * (1. - k) / 3.6; float len = 5. + iA.y * k * .062; float life = clamp(1. - t / iA.z, 0., 1.);',
      '  vec2 p = d * (dist + position.x * len) + vec2(-d.y, d.x) * position.y * iA.w * (.35 + .65 * life); vQ = position.xy * 2.; vC = mix(iC, vec3(1.8, 1.5, 1.1), life * .75) * life * 2.2;',
      '  gl_Position = projectionMatrix * viewMatrix * vec4(iP.xy + p, iP.z, 1.); }'].join('\n'),
    fragmentShader: 'varying vec2 vQ; varying vec3 vC; void main(){ float g = max(0., 1. - abs(vQ.y)) * (1. - smoothstep(.55, 1., abs(vQ.x))); gl_FragColor = vec4(vC * g * g, 1.); }' }));
  spMesh.frustumCulled = false; spMesh.renderOrder = 41; scene.add(spMesh);
  var _bc = new THREE.Color();
  function drawBooms(bms) {
    var n = 0, m = 0, i, k;
    for (i = Math.max(0, bms.length - BMAX); i < bms.length; i++) {
      var b = bms[i], t = Math.min(1, b.t / 0.7); if (b._sd == null) b._sd = Math.random();
      _bc.set(b.c || '#ffd166'); var R = 62 * Math.pow(b.s, 0.72);
      bP.setXYZW(n, b.x, -b.y, 26, R); bA.setXYZ(n, t, b._sd * 5, 0); bC.setXYZ(n, _bc.r, _bc.g, _bc.b); n++;
      bP.setXYZW(n, b.x, -b.y, 27, R * 1.75); bA.setXYZ(n, Math.min(1, t * 1.5), b._sd, 1); bC.setXYZ(n, _bc.r, _bc.g, _bc.b); n++;
      for (k = 0; k < SPN; k++) {
        var h = Math.abs(Math.sin((b._sd * 91.7 + k) * 12.9898) * 43758.5453) % 1, h2 = Math.abs(Math.sin((b._sd * 37.1 + k) * 78.233) * 12543.123) % 1;
        sP.setXYZW(m, b.x, -b.y, 28, b.t); sA.setXYZW(m, (k + h) / SPN * 6.2832, (260 + h2 * 620) * Math.sqrt(b.s), 0.28 + h * 0.42, 3.4 + h2 * 2.6); sC.setXYZ(m, _bc.r, _bc.g, _bc.b); m++;
      }
    }
    bGeo.instanceCount = n; sGeo.instanceCount = m;
    if (n) { bP.needsUpdate = bA.needsUpdate = bC.needsUpdate = true; sP.needsUpdate = sA.needsUpdate = sC.needsUpdate = true; }
  }

  /* 엔진 불꽃 */
  function flameMesh(w, h) {
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ uniforms: { uN: { value: noiseTex }, uT: nebU.uT, uC: { value: new THREE.Color('#5ee7ff') }, uB: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: ['uniform sampler2D uN; uniform float uT; uniform vec3 uC; uniform float uB; varying vec2 vUv;',
        'void main(){ float y = clamp(1. - vUv.y, 0., 1.); float n = texture2D(uN, vec2(vUv.x * .25, vUv.y * .35 + uT * 2.1)).r - .5; float x = (vUv.x - .5) * 2. + n * y * 1.1;',
        '  float w = mix(.55, .10, y) * smoothstep(0., .08, y); float g = exp(-x * x / (w * w + .001)) * pow(1. - y, 1.5) * (1. + n * .8);',
        '  g = max(g, 0.) * (1. - smoothstep(.8, 1., y)); gl_FragColor = vec4((uC * 1.7 * g + vec3(2.6) * g * g * g * g) * uB, 1.); }'].join('\n') }));
    return m;
  }

  /* 빛 번짐: 밝은 곳만 작게 줄여 흐린 뒤 더함. 화면의 1/4, 1/12 크기라 가벼움 */
  var post = null;
  function makePost(r) {
    var hf = r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float');
    function rt(s) { return new THREE.WebGLRenderTarget(4, 4, { type: hf ? THREE.HalfFloatType : THREE.UnsignedByteType, samples: s || 0, depthBuffer: !!s || s === -1 }); }
    var q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.Camera(); q.frustumCulled = false; qs.add(q);
    var vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
    function mat(u, f) { return new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false }); }
    var main = new THREE.WebGLRenderTarget(4, 4, { type: hf ? THREE.HalfFloatType : THREE.UnsignedByteType, samples: LITE ? 0 : 4 });
    return { main: main, a: rt(), a2: rt(), b: rt(), b2: rt(), w: 0, h: 0, q: q, qs: qs, qc: qc,
      down: mat({ t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 0 } }, 'uniform sampler2D t; uniform vec2 px; uniform float th; varying vec2 vUv; void main(){ vec3 c = (texture2D(t, vUv + px * vec2(-1., -1.)).rgb + texture2D(t, vUv + px * vec2(1., -1.)).rgb + texture2D(t, vUv + px * vec2(-1., 1.)).rgb + texture2D(t, vUv + px).rgb) * .25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(min(c, vec3(6.)) * smoothstep(th, th + .5, l + .0001), 1.); }'),
      blur: mat({ t: { value: null }, d: { value: new THREE.Vector2() } }, 'uniform sampler2D t; uniform vec2 d; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb * .227; c += (texture2D(t, vUv + d * 1.385).rgb + texture2D(t, vUv - d * 1.385).rgb) * .316; c += (texture2D(t, vUv + d * 3.231).rgb + texture2D(t, vUv - d * 3.231).rgb) * .0703; gl_FragColor = vec4(c, 1.); }'),
      out: mat({ uF: { value: 1 }, t: { value: null }, a: { value: null }, b: { value: null } }, ['uniform sampler2D t, a, b; uniform float uF; varying vec2 vUv;',
        'void main(){ vec3 c = texture2D(t, vUv).rgb + texture2D(a, vUv).rgb * .55 + texture2D(b, vUv).rgb * .60; float l = max(c.r, max(c.g, c.b));',
        '  float k = l < .7 ? l : .7 + .3 * (1. - exp(-(l - .7) / .45)); c *= k / max(l, .0001); c = mix(c, vec3(k), smoothstep(1.2, 5., l) * .75); gl_FragColor = vec4(c * uF, 1.);',
        '  #include <colorspace_fragment>', '}'].join('\n')) };
  }
  var _sz = new THREE.Vector2();
  function renderPost(r) {
    if (!post) post = makePost(r);
    var p = post; r.getDrawingBufferSize(_sz);
    if (p.w !== _sz.x || p.h !== _sz.y) {
      p.w = _sz.x; p.h = _sz.y; p.main.setSize(p.w, p.h);
      var aw = Math.max(8, p.w >> 2), ah = Math.max(8, p.h >> 2), bw = Math.max(4, Math.round(p.w / 12)), bh = Math.max(4, Math.round(p.h / 12));
      p.a.setSize(aw, ah); p.a2.setSize(aw, ah); p.b.setSize(bw, bh); p.b2.setSize(bw, bh);
    }
    function pass(m, dst) { p.q.material = m; r.setRenderTarget(dst); r.render(p.qs, p.qc); }
    function blur(x, y) { var u = p.blur.uniforms; u.t.value = x.texture; u.d.value.set(1 / x.width, 0); pass(p.blur, y); u.t.value = y.texture; u.d.value.set(0, 1 / x.height); pass(p.blur, x); }
    r.setRenderTarget(p.main); r.render(scene, cam);
    var d = p.down.uniforms;
    d.t.value = p.main.texture; d.px.value.set(1 / p.w, 1 / p.h); d.th.value = 0.62; pass(p.down, p.a); blur(p.a, p.a2);
    d.t.value = p.a.texture; d.px.value.set(1 / p.a.width, 1 / p.a.height); d.th.value = 0; pass(p.down, p.b); blur(p.b, p.b2); if (!LITE) blur(p.b, p.b2);
    p.out.uniforms.uF.value = fadeV; p.out.uniforms.t.value = p.main.texture; p.out.uniforms.a.value = p.a.texture; p.out.uniforms.b.value = p.b.texture; pass(p.out, null);
  }

  var curPhase = 1, camX = W * 0.5;

  /* 탄환 그림은 캔버스로 한 번만 만들어 둡니다 */
  var boltTex = X.canvasTex(64, 192, function (x, w, h) {
    x.translate(32, 96); x.save(); x.scale(1, 3);
    var g = x.createRadialGradient(0, 0, 0, 0, 0, 31);
    softStops(g, '255,255,255', 2.4);
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, 31, 0, Math.PI * 2); x.fill(); x.restore();
  });
  var coreTex = X.canvasTex(32, 128, function (x, w, h) {
    var g = x.createLinearGradient(0, 4, 0, 124); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.beginPath(); x.ellipse(16, 64, 9, 58, 0, 0, Math.PI * 2); x.fill();
  });
  /* 적 탄: 흰 심지 + 색 테두리 + 빛. 배경과 섞이지 않게 테두리를 또렷하게 */
  var ebTex = X.canvasTex(96, 96, function (x) {
    var g = x.createRadialGradient(48, 48, 0, 48, 48, 47);
    g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.44, 'rgba(255,255,255,.95)'); g.addColorStop(0.54, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 96, 96);
  });
  var ebCoreTex = X.canvasTex(48, 48, function (x) {
    var g = x.createRadialGradient(24, 24, 0, 24, 24, 23); g.addColorStop(0, '#fff'); g.addColorStop(0.62, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 48, 48);
  });
  /* ---------- BatchedMesh: 같은 기체 지오메트리를 슬롯 수만큼 복사 등록해 묶습니다.
     r187부터 addGeometry는 지오메트리만 등록하고 인스턴스는 addInstance로 따로 만들어야 합니다.
     (r160은 addGeometry가 인스턴스까지 만들었으나 r187에서 분리됨. addInstance를 안 부르면
     setMatrixAt에서 Invalid instanceId 오류가 나 3D가 꺼집니다.)
     색은 vertex color 속성에 구워 넣습니다. ---------- */
  var _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
  function compose(x, y, z, rotZ, sx, sy, sz) {
    _e.set(0, 0, rotZ); _q.setFromEuler(_e); _v.set(x, y, z); _s.set(sx, sy, sz);
    _m4.compose(_v, _q, _s); return _m4;
  }
  function colorize(geo, hex) {
    // non-indexed로 바꾸고(혼합 금지) 정점마다 같은 색을 구움
    var g = geo.index ? geo.toNonIndexed() : geo;
    var n = g.attributes.position.count, arr = new Float32Array(n * 3);
    _c.set(hex);
    for (var i = 0; i < n; i++) { arr[i * 3] = _c.r; arr[i * 3 + 1] = _c.g; arr[i * 3 + 2] = _c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return g;
  }
  function plain(geo) { return geo.index ? geo.toNonIndexed() : geo; }
  function makeBatched(defs, material) {
    // defs: [{key, geo, color(없으면 무색), count}]
    var totalV = 0, totalSlots = 0, slots = {};
    defs.forEach(function (d) {
      var g = d.color ? colorize(d.geo, d.color) : plain(d.geo);
      totalV += g.attributes.position.count * d.count; totalSlots += d.count;
      slots[d.key] = { geo: g, count: d.count, ids: [] };
    });
    var m = new THREE.BatchedMesh(totalSlots + 8, totalV + 256, 0, material);
    m.frustumCulled = false;
    defs.forEach(function (d) {
      for (var i = 0; i < d.count; i++) slots[d.key].ids.push(m.addInstance(m.addGeometry(slots[d.key].geo)));
    });
    scene.add(m);
    return { mesh: m, slots: slots };
  }
  /* 그림 입힌 평면 묶음: 종류마다 재질(그림)이 달라 따로 묶습니다. 평면은 1x1로 하나만 등록하고
     인스턴스마다 크기를 달리해 씁니다. */
  function makeTexBatched(tex, count, opts) {
    opts = opts || {};
    var mat = opts.material || new THREE.MeshBasicMaterial({ map: tex, alphaTest: opts.alphaTest == null ? 0.4 : opts.alphaTest, toneMapped: false });
    var m = new THREE.BatchedMesh(count + 2, 16, 24, mat);
    m.frustumCulled = false;
    var gid = m.addGeometry(new THREE.PlaneGeometry(1, 1));
    var ids = [];
    for (var i = 0; i < count; i++) ids.push(m.addInstance(gid));
    scene.add(m);
    return { mesh: m, ids: ids, count: count };
  }
  function setInst(b, slotId, x, y, z, rotZ, sx, sy, sz) {
    b.mesh.setMatrixAt(slotId, compose(x, y, z, rotZ, sx, sy, sz));
    b.mesh.setVisibleAt(slotId, true);
  }
  function hideInst(b, slotId) { b.mesh.setVisibleAt(slotId, false); }
  /* 묶음의 모든 슬롯을 처음부터 숨깁니다 (BatchedMesh는 기본적으로 다 보입니다) */
  function hideAllSlots(b) {
    if (b.slots) { Object.keys(b.slots).forEach(function (k) { b.slots[k].ids.forEach(function (id) { hideInst(b, id); }); }); }
    else if (b.ids) { b.ids.forEach(function (id) { hideInst(b, id); }); }
  }
  /* 이번 프레임에 쓰지 않은 슬롯만 숨깁니다 (매 프레임 전체를 다시 숨기지 않습니다) */
  var _lastUsed = {};
  function syncHide(b, ids, used, lk) {
    var last = _lastUsed[lk] || 0;
    if (used < last) { for (var i = used; i < last; i++) hideInst(b, ids[i]); }
    _lastUsed[lk] = used;
  }
  function downGeo(r, h, seg) { var g = new THREE.ConeGeometry(r, h, seg || 4); g.rotateZ(Math.PI); return g; }
  /* 파편 */
  var units = makeBatched([
    { key: 'debris', geo: new THREE.TetrahedronGeometry(5), color: '#ff5d8f', count: 12 },
    { key: 'debris2', geo: new THREE.TetrahedronGeometry(5), color: '#ffb547', count: 12 },
    { key: 'debris3', geo: new THREE.TetrahedronGeometry(5), color: '#b48cff', count: 12 },
    { key: 'debris4', geo: new THREE.TetrahedronGeometry(5), color: '#5ee7ff', count: 12 },
    { key: 'debris5', geo: new THREE.TetrahedronGeometry(5), color: '#ffd166', count: 12 }
  ], new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.45, metalness: 0.3, flatShading: true }));
  /* 아군 탄환: 빛나는 캡슐 그림 (색은 기체 색으로 물들임) */
  var boltMat = new THREE.MeshBasicMaterial({ map: boltTex, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  var bolts = makeTexBatched(null, 220, { material: boltMat });
  function addMat(t, o) { return new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); }
  var cores = makeTexBatched(null, 220, { material: addMat(coreTex, 1) });
  var EBN = 220;
  var ebs = makeTexBatched(null, EBN, { material: new THREE.MeshBasicMaterial({ map: ebTex, transparent: true, depthWrite: false, toneMapped: false }) }), ebCores = makeTexBatched(null, EBN, { material: new THREE.MeshBasicMaterial({ map: ebCoreTex, transparent: true, depthWrite: false, toneMapped: false }) });
  var halos = makeTexBatched(null, 80, { material: addMat(X.glowTex('#ffffff'), 0.5) });
  ebs.mesh.renderOrder = 50; ebCores.mesh.renderOrder = 51; bolts.mesh.renderOrder = 20; cores.mesh.renderOrder = 21;
  var _ec = {}; function ecol(h, k) { var id = h + k; if (!_ec[id]) _ec[id] = new THREE.Color(h).multiplyScalar(k); return _ec[id]; }
  var DEBRIS_KEYS = ['debris', 'debris2', 'debris3', 'debris4', 'debris5'];
  /* 묶음 슬롯은 처음부터 전부 숨겨 둡니다 (첫 프레임에 원점에 도형이 뜨는 것을 막습니다) */
  hideAllSlots(units); hideAllSlots(bolts); hideAllSlots(cores); hideAllSlots(ebs); hideAllSlots(ebCores); hideAllSlots(halos);

  /* 전투기: 모델(SHIP3)은 아래에서 붙입니다 */
  var me = new THREE.Group();
  var meGlow = X.glow('#ffffff', 110, 0.55); meGlow.material.color.set('#5ee7ff'); me.add(meGlow);
  var jets = [-7, 7].map(function (x) { var f = flameMesh(26, 92); f.position.set(x, -86, -2); me.add(f); return f; });
  var muzzle = X.glow('#ffffff', 70, 0.95); muzzle.position.set(0, 48, 6); muzzle.visible = false; me.add(muzzle);
  var meLight = new THREE.PointLight(0x5ee7ff, 60, 320, 1.8); scene.add(meLight); // 전투기가 깜빡여도 조명 수가 그대로이게 장면에 둠
  me.position.z = 30; scene.add(me);
  var lastShipColor = '';

  /* 폭발 글로우 풀 + 궁극 연출 */
  var stormRing = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 48), new THREE.MeshBasicMaterial({ color: 0x9be7ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  stormRing.position.z = 40; scene.add(stormRing);
  var laserBeam = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, H, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  laserBeam.rotation.x = 0; scene.add(laserBeam);
  var warpGlow = X.glow('#9be7ff', 320, 0); scene.add(warpGlow);
  /* 보스 등장 볼류메트릭 빛줄기: 원뿔 + 탐색광 글로우 */
  var introCone = new THREE.Mesh(new THREE.ConeGeometry(170, 520, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xff8899, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  introCone.geometry.rotateZ(Math.PI); scene.add(introCone);
  var searchGlow = X.glow('#ff8899', 200, 0); scene.add(searchGlow);

  /* ========== 시안 2: 난파 함대 · 거미 보스 · 입체 몹 ========== */
  var rnd = (function () { var s = 90210; return function (a, b) { s = (s * 16807) % 2147483647; var v = s / 2147483647; return a == null ? v : a + (b - a) * v; }; })();
  /* 여러 도형을 한 덩어리로 합침 (색은 정점에, 무늬 좌표는 위치로) */
  function Kit() { this.l = []; this.n = 0; }
  Kit.prototype.add = function (g, col, x, y, z, rx, ry, rz, sx, sy, sz) {
    g = g.index ? g.toNonIndexed() : g; _e.set(rx || 0, ry || 0, rz || 0); _q.setFromEuler(_e); _v.set(x || 0, y || 0, z || 0); _s.set(sx || 1, sy || sx || 1, sz || sx || 1);
    g.applyMatrix4(_m4.compose(_v, _q, _s)); this.l.push([g, new THREE.Color(col)]); this.n += g.attributes.position.count; return this;
  };
  Kit.prototype.box = function (col, x, y, z, w, h, d, rz, rx, ry) { return this.add(new THREE.BoxGeometry(w, h, d), col, x, y, z, rx, ry, rz); };
  Kit.prototype.done = function (k) {
    var p = new Float32Array(this.n * 3), n = new Float32Array(this.n * 3), c = new Float32Array(this.n * 3), u = new Float32Array(this.n * 2), o = 0; k = k || 256;
    this.l.forEach(function (q) { var a = q[0].attributes, m = a.position.count; p.set(a.position.array, o * 3); n.set(a.normal.array, o * 3); for (var i = 0; i < m; i++) { c[(o + i) * 3] = q[1].r; c[(o + i) * 3 + 1] = q[1].g; c[(o + i) * 3 + 2] = q[1].b; } o += m; });
    for (var i = 0; i < this.n; i++) { u[i * 2] = (p[i * 3] + p[i * 3 + 2] * 0.6) / k; u[i * 2 + 1] = (p[i * 3 + 1] + p[i * 3 + 2] * 0.6) / k; }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g;
  };
  function plate(pts, depth, bev) { var s = new THREE.Shape(); pts.forEach(function (p, i) { if (i) s.lineTo(p[0], p[1]); else s.moveTo(p[0], p[1]); }); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: depth, bevelEnabled: !!bev, bevelSize: bev || 0, bevelThickness: bev || 0, bevelSegments: 1, curveSegments: 1 }); }
  /* 가장자리에 색 빛이 도는 금속 */
  function rimMat(o, rim, pow) {
    var m = new THREE.MeshStandardMaterial(o); m.userData.rim = { value: new THREE.Color(rim) };
    m.onBeforeCompile = function (sh) { sh.uniforms.uRim = m.userData.rim; sh.fragmentShader = 'uniform vec3 uRim;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += uRim * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), ' + (pow || 2.4).toFixed(1) + ');\n#include <opaque_fragment>'); };
    m.customProgramCacheKey = function () { return 'rim' + (pow || 2.4); }; return m;
  }
  /* 전함 외판 무늬 */
  var panelTex = X.canvasTex(512, 512, function (x) {
    x.fillStyle = '#9aa3bd'; x.fillRect(0, 0, 512, 512);
    for (var i = 0; i < 150; i++) { var w = 16 * Math.ceil(rnd(1, 6)), h = 16 * Math.ceil(rnd(1, 7)), a = 16 * Math.floor(rnd(0, 32)), b = 16 * Math.floor(rnd(0, 32)), v = Math.floor(rnd(95, 200)); x.fillStyle = 'rgba(' + v + ',' + (v + 6) + ',' + (v + 22) + ',.75)'; x.fillRect(a, b, w, h); x.strokeStyle = 'rgba(12,14,30,.75)'; x.lineWidth = 2; x.strokeRect(a, b, w, h); x.strokeStyle = 'rgba(255,255,255,.16)'; x.lineWidth = 1; x.strokeRect(a + 2, b + 2, w - 3, h - 3); }
    for (i = 0; i < 26; i++) { var g = x.createRadialGradient(0, 0, 0, 0, 0, 1), s = rnd(20, 70); g.addColorStop(0, 'rgba(8,6,14,.8)'); g.addColorStop(1, 'rgba(8,6,14,0)'); x.save(); x.translate(rnd(0, 512), rnd(0, 512)); x.scale(s * 0.6, s * 1.5); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); }
  });
  var lampTex = X.canvasTex(512, 512, function (x) { x.fillStyle = '#000'; x.fillRect(0, 0, 512, 512); for (var i = 0; i < 24; i++) { var a = 16 * Math.floor(rnd(0, 30)), b = 16 * Math.floor(rnd(0, 30)), n = Math.ceil(rnd(1, 5)); x.fillStyle = rnd() < 0.7 ? '#ffb45c' : '#5fd6ff'; for (var k = 0; k < n; k++) if (rnd() < 0.75) x.fillRect(a + 4, b + 4 + k * 9, 9, 5); } });
  panelTex.wrapS = panelTex.wrapT = lampTex.wrapS = lampTex.wrapT = THREE.RepeatWrapping; panelTex.anisotropy = 4;
  scene.fog = new THREE.Fog(0x0a0d2c, 1290, 2500);
  var rimLight = new THREE.DirectionalLight(0x7f9cff, 2.2); rimLight.position.set(-500, 500, 160); scene.add(rimLight);
  var hullMat = new THREE.MeshStandardMaterial({ map: panelTex, emissiveMap: lampTex, emissive: 0xffffff, emissiveIntensity: 1.5, vertexColors: true, roughness: 0.62, metalness: 0.35 });

  /* 부서진 전함 한 토막: 옆선, 갑판 구조물, 포탑, 엔진, 찢어진 단면의 뼈대 */
  function wreck(w, L, o) {
    var k = new Kit(), i, pts = [], h = w / 2, t = o.t || 46, tn = o.tone || 0, dk = ['#5a648c', '#6b5a62', '#4c6a80'][tn], md = ['#7681ad', '#94605a', '#5f8ca4'][tn], lt = ['#a3aed8', '#c98a6a', '#8fc4d8'][tn];
    pts.push([-h * 0.55, L / 2], [h * 0.55, L / 2], [h, L * 0.3], [h, L * 0.08], [h * 0.82, 0], [h * 0.9, -L * 0.2]);
    if (o.nose) pts.push([h * 0.22, -L / 2], [-h * 0.22, -L / 2]); else for (i = 0; i <= 8; i++) pts.push([h * 0.9 - i / 8 * h * 1.8, -L / 2 + (i % 2 ? rnd(28, 74) : rnd(-26, 12))]);
    pts.push([-h * 0.9, -L * 0.2], [-h * 0.82, 0], [-h, L * 0.08], [-h, L * 0.3]); pts.reverse();
    k.add(plate(pts, t, 7), dk, 0, 0, -t);
    k.add(plate(pts.map(function (p) { return [p[0] * 0.62, p[1] * 0.8 + L * 0.05]; }), 15, 4), md, 0, 0, 5);
    k.box(lt, 0, L * 0.2, 30, w * 0.3, L * 0.24, 34); k.box(md, 0, L * 0.25, 54, w * 0.2, L * 0.1, 26); k.box('#aab4d8', 0, L * 0.21, 62, w * 0.24, 8, 9);
    for (i = 0; i < 9; i++) { var sd = rnd() < 0.5 ? -1 : 1; k.box(rnd() < 0.5 ? md : lt, sd * rnd(h * 0.1, h * 0.52), rnd(-L * 0.32, L * 0.36), 24 + rnd(0, 6), rnd(10, 30), rnd(14, 56), rnd(8, 24)); }
    [-1, 1].forEach(function (s) {
      k.box(dk, s * h * 0.8, L * 0.18, 8, w * 0.1, L * 0.22, 26);
      for (i = 0; i < 2; i++) { var ty = L * (0.06 - i * 0.2), tx = s * h * 0.62, an = rnd(-0.9, 0.9); k.add(new THREE.CylinderGeometry(13, 16, 14, 8), lt, tx, ty, 16, Math.PI / 2); k.box('#8f9ac4', tx + Math.sin(an) * 20 - 4, ty - Math.cos(an) * 20, 22, 4, 38, 5, an); k.box('#8f9ac4', tx + Math.sin(an) * 20 + 4, ty - Math.cos(an) * 20, 22, 4, 38, 5, an); }
      if (o.engine) k.add(new THREE.CylinderGeometry(w * 0.13, w * 0.17, 46, 10), '#39405e', s * h * 0.42, L / 2 + 14, -18);
    });
    if (!o.nose) for (i = 0; i < 7; i++) { k.box('#7d5a52', rnd(-h * 0.8, h * 0.8), -L / 2 - rnd(4, 26), -rnd(4, t - 4), rnd(3, 6), rnd(50, 105), 5, rnd(-0.35, 0.35)); }
    return k.done(280);
  }
  var fleet = new THREE.Group(); scene.add(fleet);
  function hull(g, z, sp, glow) { var m = new THREE.Group(), me2 = new THREE.Mesh(g, hullMat); m.add(me2); m.userData = { sp: sp, gl: [] }; (glow || []).forEach(function (q) { var s = X.glow(q[3], q[4], 0.8); s.position.set(q[0], q[1], q[2]); s.userData = { b: q[4], p: rnd(0, 9) }; m.add(s); m.userData.gl.push(s); }); m.position.z = z; fleet.add(m); return m; }
  var gA = wreck(250, 520, { engine: 1 }), gB = wreck(210, 430, { tone: 1 }), gC = wreck(280, 600, { nose: 1, engine: 1, tone: 2 }), gD = wreck(150, 330, { tone: 1 });
  var fire1 = [[-40, -250, 10, '#ff7a2e', 150], [50, -235, 4, '#ff5a1e', 110]], fire2 = [[20, -205, 8, '#ff8a3c', 130]], blue = [[-52, 330, -10, '#4fb8ff', 120], [52, 330, -10, '#4fb8ff', 120]];
  /* 양옆을 스치는 큰 잔해 (끊기지 않게 돌아가며 나옴) */
  var side = [[gA, fire1], [gB, fire2], [gC, blue], [gD, fire2], [gB, fire2], [gA, fire1], [gD, []], [gC, blue]].map(function (q, i) { var m = hull(q[0], -250, 330, q[1]); m.userData.s = i % 2 ? 1 : -1; return m; });
  function putSide(m, y) { var s = m.userData.s; m.position.set(270 + s * rnd(262, 345), y, -rnd(230, 330)); m.rotation.set(rnd(-0.12, 0.12), s * -rnd(0.12, 0.4), (rnd() < 0.3 ? Math.PI : 0) + s * rnd(-0.05, 0.34)); m.scale.setScalar(rnd(0.8, 1.08)); }
  side.forEach(function (m, i) { putSide(m, 260 - Math.floor(i / 2) * 560 - (i % 2) * 270); });
  /* 아래로 가로질러 지나가는 뼈대 */
  var span = hull((function () { var k = new Kit(), i; k.box('#454c6c', 0, 26, 0, 1000, 12, 18); k.box('#454c6c', 0, -26, 0, 1000, 12, 18); for (i = -13; i <= 13; i++) { k.box('#38405c', i * 38, 0, -4, 7, 62, 8, i % 2 ? 0.55 : -0.55); if (i % 4 === 0) k.box('#59638a', i * 38, 0, 8, 26, 74, 22); } return k.done(280); })(), -330, 330, [[-190, 0, 20, '#ff4a3c', 60], [190, 0, 20, '#ff4a3c', 60]]); span.position.set(270, 500, -330);
  /* 아주 먼 함선들 */
  var farS = [0, 1].map(function (i) { var m = hull(gC, -820, 70, blue); m.scale.setScalar(1.25); m.position.set(i ? 520 : 40, -i * 900 - 100, -820 - i * 120); m.rotation.set(0.2, i ? -0.3 : 0.3, i ? 0.35 : -0.28); return m; });
  /* 바로 옆을 스치는 작은 조각 */
  var chipG = (function () { var k = new Kit(); k.add(plate([[-14, -26], [10, -32], [18, 6], [6, 30], [-16, 20]], 6, 1), '#5a6388'); k.box('#7d5a52', 6, 26, 4, 4, 44, 4, 0.4); k.box('#6b76a2', -4, 0, 9, 14, 20, 6); return k.done(120); })();
  var CHN = HI ? 26 : 14, chips = new THREE.InstancedMesh(chipG, hullMat.clone(), CHN), chD = []; chips.frustumCulled = false; fleet.add(chips);
  function newChip(c, y) { var near = rnd() < 0.45, s = rnd() < 0.5 ? -1 : 1; c.z = near ? -rnd(20, 60) : -rnd(120, 420); c.x = near ? 270 + s * rnd(225, 275) : rnd(-80, 620); c.y = y; c.s = near ? rnd(0.7, 1.2) : rnd(0.3, 0.8); c.sp = near ? rnd(720, 980) : rnd(330, 480); c.r = rnd(0, 6); c.v = rnd(-3, 3); return c; }
  for (var ci = 0; ci < CHN; ci++) chD.push(newChip({}, -rnd(0, H)));
  var flow = 1;
  function moveFleet(dt, s, playing, time) {
    var want = playing ? (s.boss ? 1.7 : 1) : 0.3; flow += (want - flow) * Math.min(1, dt * 1.6); var d = dt * flow;
    side.forEach(function (m) { m.position.y -= m.userData.sp * d; if (m.position.y < -H - 620) { var top = -9999; side.forEach(function (q) { if (q !== m && q.userData.s === m.userData.s) top = Math.max(top, q.position.y); }); putSide(m, Math.max(520, top + rnd(500, 640))); } });
    span.position.y -= span.userData.sp * d; if (span.position.y < -H - 1500) { span.position.y = 700; span.rotation.z = rnd(-0.3, 0.3); }
    farS.forEach(function (m) { m.position.y -= m.userData.sp * d; if (m.position.y < -H - 1050) m.position.y += 2500; });
    fleet.children.forEach(function (m) { if (m.userData.gl) m.userData.gl.forEach(function (g) { var f = g.userData.b * (0.8 + Math.sin(time * 9 + g.userData.p) * 0.12 + Math.sin(time * 23 + g.userData.p * 3) * 0.08); g.scale.set(f, f, 1); }); });
    for (var i = 0; i < CHN; i++) { var c = chD[i]; c.y -= c.sp * d; if (c.y < -H - 260) newChip(c, rnd(120, 420)); _e.set(time * c.v * 0.5, time * c.v * 0.3, c.r + time * c.v); _q.setFromEuler(_e); chips.setMatrixAt(i, _m4.compose(_v.set(c.x, c.y, c.z), _q, _s.set(c.s, c.s, c.s))); }
    chips.instanceMatrix.needsUpdate = true;
  }

  /* ---------- 음침한 질감: 긁힌 금속 · 젖은 껍질 · 어두운 반사광 ---------- */
  function nz(u, v, ch) { var d = noiseTex.image.data, x = ((u % 1) + 1) % 1 * 256, y = ((v % 1) + 1) % 1 * 256, xi = x | 0, yi = y | 0, fx = x - xi, fy = y - yi, x1 = (xi + 1) & 255, y1 = (yi + 1) & 255; function g(a, b) { return d[(b * 256 + a) * 4 + ch]; } return ((g(xi, yi) * (1 - fx) + g(x1, yi) * fx) * (1 - fy) + (g(xi, y1) * (1 - fx) + g(x1, y1) * fx) * fy) / 255; }
  function ss(a, b, x) { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function skin(N, f) {
    var c = [0, 1, 2, 3].map(function () { var k = document.createElement('canvas'); k.width = k.height = N; return k; }), im = c.map(function (k) { return k.getContext('2d').createImageData(N, N); }), o = { c: [0, 0, 0], b: 0, r: 0, e: [0, 0, 0] };
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) { f(x / N, y / N, o); var i = (y * N + x) * 4; for (var k = 0; k < 3; k++) { im[0].data[i + k] = o.c[k] * 255; im[1].data[i + k] = o.b * 255; im[2].data[i + k] = o.r * 255; im[3].data[i + k] = o.e[k] * 255; } for (k = 0; k < 4; k++) im[k].data[i + 3] = 255; }
    return c.map(function (k, j) { k.getContext('2d').putImageData(im[j], 0, 0); var t = new THREE.CanvasTexture(k); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (j === 0 || j === 3) t.colorSpace = THREE.SRGBColorSpace; return t; });
  }
  /* 긁히고 녹슨 금속 */
  var METAL = skin(LITE ? 192 : 384, function (u, v, o) {
    var n = nz(u * 2, v * 2, 0), g = nz(u * 5, v * 5, 1), rd = nz(u * 3, v * 3, 2), px = Math.abs(((u * 4 + (Math.floor(v * 3) % 2) * 0.5) % 1) - 0.5), py = Math.abs((v * 3 % 1) - 0.5), ln = Math.max(ss(0.465, 0.49, px), ss(0.47, 0.49, py)), ed = Math.max(ss(0.41, 0.455, px) * (1 - ss(0.46, 0.475, px)), ss(0.42, 0.46, py) * (1 - ss(0.465, 0.478, py)));
    var scr = ss(0.80, 0.86, nz(u * 1.2 + v * 0.4, v * 14, 0) * 0.6 + g * 0.5), rust = ss(0.50, 0.66, n * 0.7 + g * 0.35), drip = ss(0.56, 0.7, nz(u * 6, v * 0.7, 1)) * 0.5, b = 0.42 + g * 0.35;
    b += ed * 0.45 * ss(0.4, 0.6, g) + scr * 0.4; b *= 1 - ln * 0.85; b *= 1 - drip * 0.55; var k = rust * 0.8;
    o.c[0] = Math.min(1, b * (1 - k) + k * (0.30 + rd * 0.22)); o.c[1] = Math.min(1, b * 0.98 * (1 - k) + k * (0.13 + rd * 0.10)); o.c[2] = Math.min(1, b * 1.02 * (1 - k) + k * 0.07);
    o.b = 0.55 + g * 0.25 - ln * 0.5 + rust * rd * 0.3 - scr * 0.15; o.r = Math.min(1, 0.34 + g * 0.25 + k * 0.5 - scr * 0.2 - ed * 0.12); o.e[0] = o.e[1] = o.e[2] = 0;
  });
  /* 젖은 껍질: 주름, 혈관, 얼룩 */
  var FLESH = skin(LITE ? 192 : 384, function (u, v, o) {
    var w = nz(u, v, 0) - 0.5, r = nz(u * 2 + w * 0.5, v * 2 + w * 0.5, 2), f = nz(u * 7, v * 7, 1), pore = nz(u * 13, v * 13, 0), n = nz(u * 1.5, v * 1.5, 1), vein = Math.pow(ss(0.62, 0.92, r), 2.2), blot = ss(0.48, 0.66, n);
    var b = 0.30 + f * 0.42 - ss(0.5, 0.35, pore) * 0.18; b *= 1 - blot * 0.45;
    o.c[0] = b * (1 + blot * 0.25) + vein * 0.12; o.c[1] = b * 0.86; o.c[2] = b * (1 - blot * 0.2) + vein * 0.05;
    o.b = 0.35 + r * 0.45 + f * 0.25 - ss(0.52, 0.36, pore) * 0.3; o.r = Math.min(1, 0.22 + ss(0.42, 0.62, f) * 0.45 + blot * 0.2); o.e[0] = vein; o.e[1] = vein * 0.12; o.e[2] = vein * 0.35;
  });
  /* 반사용 주변: 거의 검은 방에 차가운 빛 한 줄, 아래쪽에 붉은 빛 */
  var gloomEnv = (function () {
    var s = new THREE.Scene(), m = function (c, k) { return new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }); };
    s.add(new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), m('#0b0d18', 1)));
    [['#a9c4ff', 13, -5, 7, 6, 7, 1.2], ['#7f96d8', 6, 7, 4, 7, 1.2, 7], ['#ff3a1e', 5, 3, -8, 3, 8, 1.5], ['#d8e4ff', 9, 0, 1, 9.5, 2.2, 5]].forEach(function (q) { var b = new THREE.Mesh(new THREE.BoxGeometry(q[5], 1, q[6]), m(q[0], q[1])); b.position.set(q[2], q[3], q[4]); b.lookAt(0, 0, 0); s.add(b); });
    var p = new THREE.PMREMGenerator(X.renderer), t = p.fromScene(s, 0.03).texture; p.dispose(); return t;
  })();
  function gloom(sk, rim, o) {
    var m = rimMat(Object.assign({ vertexColors: true, map: sk[0], bumpMap: sk[1], bumpScale: 2.2, roughnessMap: sk[2], roughness: 1, metalness: sk === METAL ? 0.75 : 0.12, envMap: gloomEnv, envMapIntensity: sk === METAL ? 1.25 : 0.9, fog: false }, o || {}), rim, 3);
    /* 정점 색이 1을 넘는 부분은 스스로 빛남 (눈, 갈라진 틈) */
    var f = m.onBeforeCompile; m.onBeforeCompile = function (sh) { f(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', 'vec3 gLit = max(vColor.rgb - 1.0, 0.0); diffuseColor.rgb *= min(vColor.rgb, vec3(1.0));').replace('outgoingLight += uRim', 'outgoingLight += gLit; outgoingLight += uRim'); };
    m.customProgramCacheKey = function () { return 'gloom'; }; return m;
  }
  function lit(c, k) { var q = new THREE.Color(c).multiplyScalar(k || 2); q.r += 1; q.g += 1; q.b += 1; return q; }

  /* ---------- 입체 몹 (앞이 아래쪽) ---------- */
  var mobMat = gloom(METAL, '#46507e', { metalness: 0.5, flatShading: true });
  var BONE = '#d8c8a4', IRON = '#7a7f92', DARK = '#3a3c4a';
  function wing(s, a) { return plate(a.map(function (p) { return [p[0] * s, p[1]]; })[s < 0 ? 'reverse' : 'slice'](), 4, 1.4); }
  function pair(f) { f(-1); f(1); }
  function rib(k, col, s, x, y, z, len, r, rz) { k.add(new THREE.ConeGeometry(r, len, 5), col, s * x, y, z, 0.25, 0, s * rz); }
  var MODEL = {
    /* 해골 머리에 찢어진 날개 */
    drone: function (k) {
      k.add(new THREE.OctahedronGeometry(10, 1), BONE, 0, -9, 4, 0, 0, 0, 0.85, 1.15, 0.8); k.add(new THREE.ConeGeometry(5, 14, 5), BONE, 0, -22, 2, 0, 0, Math.PI, 1, 1, 0.7); k.add(new THREE.CylinderGeometry(5, 3, 26, 6), DARK, 0, 9, 0);
      pair(function (s) { k.add(new THREE.SphereGeometry(2.7, 7, 6), lit('#ff1e2e', 3), s * 4, -11, 10); k.add(wing(s, [[4, -4], [16, -8], [31, 12], [25, 11], [27, 23], [19, 14], [17, 25], [11, 14], [5, 17]]), '#c43448', 0, 0, -3); k.add(new THREE.CylinderGeometry(1.5, 2.4, 30, 5), IRON, s * 17, 1, 3, 0, 0, s * -0.95); rib(k, BONE, s, 8, 5, 6, 13, 1.7, -1.9); rib(k, BONE, s, 7, 12, 5, 11, 1.5, -1.9); });
    },
    /* 뼈 톱날이 도는 눈알 */
    weaver: function (k) {
      k.add(new THREE.SphereGeometry(8.5, 12, 9), '#c9b48c', 0, 0, 4); k.add(new THREE.SphereGeometry(4.2, 9, 7), lit('#ff8a1e', 2.6), 0, 0, 10.5); k.add(new THREE.BoxGeometry(1.6, 7, 2), '#0a0604', 0, 0, 14.6); k.add(new THREE.TorusGeometry(12, 3.6, 6, 9), '#6a4a34');
      for (var i = 0; i < 7; i++) { var a = i / 7 * 6.283; k.add(plate([[-3.5, 0], [4.5, 0], [11, 9], [9, 17], [4, 10]], 3, 1), i % 2 ? BONE : '#a5916a', Math.cos(a) * 12, Math.sin(a) * 12, -2, 0, 0, a - 1.57); }
    },
    /* 갈라진 살덩이 기뢰 */
    mine: function (k) {
      var g = new THREE.IcosahedronGeometry(14, 2), p = g.attributes.position; for (var i = 0; i < p.count; i++) { var f = 0.86 + nz(p.getX(i) / 60 + 0.3, p.getY(i) / 60 + p.getZ(i) / 90, 2) * 0.26; p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); } g.computeVertexNormals();
      k.add(g, '#7c5a86'); for (i = 0; i < 9; i++) { var a = i / 9 * 6.283, r = 18 + (i % 2) * 4; k.add(new THREE.ConeGeometry(2.8, 16, 5), i % 2 ? BONE : '#9b8866', Math.cos(a) * r, Math.sin(a) * r, 0, 0, 0, a - 1.57 + 0.2); }
      for (i = 0; i < 5; i++) { a = i / 5 * 6.283 + 0.4; k.add(new THREE.BoxGeometry(1.7, 9, 2), lit('#d02aff', 2.4), Math.cos(a) * 7.5, Math.sin(a) * 7.5, 11, 0, 0, a - 1.2); } k.add(new THREE.SphereGeometry(3.6, 8, 6), lit('#ff5af0', 3), 0, 0, 13);
    },
    /* 뼈만 남은 우주뱀 */
    snake: function (k) {
      k.add(new THREE.OctahedronGeometry(12, 1), BONE, 0, 0, 2, 0, 0, 0, 1.15, 1.35, 0.75); k.add(new THREE.BoxGeometry(12, 14, 7), '#b9a57e', 0, -15, 1);
      pair(function (s) { k.add(new THREE.SphereGeometry(3.4, 8, 6), lit('#28e0ff', 3), s * 6, -4, 9); k.add(new THREE.ConeGeometry(2.4, 15, 5), '#efe2c0', s * 5, -26, 2, 0, 0, Math.PI); k.add(new THREE.ConeGeometry(4, 25, 5), '#5c4a3a', s * 14, 11, 4, 0, 0, s * -0.55); rib(k, BONE, s, 13, -6, 0, 14, 2, -2.2); });
    },
    snakeb: function (k) {
      k.add(new THREE.DodecahedronGeometry(8, 0), BONE, 0, 0, 2); k.add(new THREE.ConeGeometry(3.4, 17, 4), '#8d7a58', 0, 5, 9, 0.9); k.add(new THREE.SphereGeometry(2.4, 6, 5), lit('#28c8ff', 2), 0, -3, 9);
      pair(function (s) { rib(k, BONE, s, 12, -1, 0, 19, 2.5, -1.95); rib(k, '#b09c74', s, 10, 6, -2, 14, 2, -1.75); });
    },
    /* 박쥐 날개 요격기 */
    inter: function (k) {
      k.add(new THREE.ConeGeometry(7, 46, 7), IRON, 0, -5, 3, 0, 0, Math.PI, 1, 1, 0.8); k.add(new THREE.BoxGeometry(2, 15, 2), lit('#38ff7a', 2.4), 0, -5, 10); k.add(new THREE.CylinderGeometry(6, 7, 18, 7), DARK, 0, 13, 0);
      pair(function (s) { k.add(wing(s, [[4, 4], [20, -4], [35, -19], [33, -3], [28, 4], [26, 15], [19, 9], [14, 23], [9, 14], [5, 20]]), '#6a8f7a', 0, 0, -3); k.add(new THREE.CylinderGeometry(1.2, 2.4, 36, 5), BONE, s * 20, -5, 3, 0, 0, s * -0.95); k.add(new THREE.ConeGeometry(2.4, 12, 5), BONE, s * 36, -24, 1, 0, 0, Math.PI + s * -0.5); k.add(new THREE.SphereGeometry(1.9, 6, 5), lit('#38ff7a', 3), s * 4, -14, 8); });
    }
  };
  var MCNT = { drone: 40, weaver: 30, mine: 12, snake: 6, snakeb: 40, inter: 14 }, mobN = {}, mob3 = (function () {
    var gs = {}, v = 0, n = 0; Object.keys(MODEL).forEach(function (k) { var kit = new Kit(); MODEL[k](kit); gs[k] = kit.done(74); v += gs[k].attributes.position.count; n += MCNT[k]; });
    var m = new THREE.BatchedMesh(n + 2, v + 16, 0, mobMat), sl = {}; m.frustumCulled = false;
    Object.keys(gs).forEach(function (k) { var id = m.addGeometry(gs[k]); sl[k] = { ids: [] }; for (var i = 0; i < MCNT[k]; i++) sl[k].ids.push(m.addInstance(id)); });
    scene.add(m); return { mesh: m, slots: sl };
  })(); hideAllSlots(mob3);
  var MGLOW = { drone: '#ff3d74', weaver: '#ff9a2e', mine: '#a05cff', snake: '#35d0ff', snakeb: '#1c9fd0', inter: '#4dff9a' }, _white = new THREE.Color(5, 5, 5), _one = new THREE.Color(1, 1, 1);
  function drawMob3(e, mul) {
    var key = mobKey(e), n = mobN[key] || 0, sl = mob3.slots[key]; if (n >= sl.ids.length) return key; mobN[key] = n + 1;
    var rz = 0, ry = 0, rx = -0.18, s = 1.12 * mul;
    if (key === 'weaver') { rz = -e.t * 5; rx = Math.sin(e.t * 2) * 0.35; } else if (key === 'mine') { rz = e.t * 0.9; rx = Math.sin(e.t) * 0.4; if (e.fuse > 0) s *= 1.1 + Math.sin(e.t * 45) * 0.14; }
    else if (key === 'inter') { rz = -(e.ang - Math.PI / 2); ry = e.bank || 0; } else if (e.type === 'snake') rz = -(Math.atan2(95, Math.cos(e.t * 2.2) * 374) - Math.PI / 2);
    else if (key !== 'drone') { var mr = [rx, 0, 0, 1]; mobRot(e, key, mr); rx = mr[0]; ry = mr[1]; rz = mr[2]; s *= mr[3]; } else { rz = e.m === 'dive' ? Math.atan2(e.vx || 0, e.vy || 1) * 0.8 : 0; ry = Math.sin(e.t * 3 + e.x0) * 0.35; }
    _e.set(rx, ry, rz); _q.setFromEuler(_e); mob3.mesh.setMatrixAt(sl.ids[n], _m4.compose(_v.set(e.x, -e.y, 4), _q, _s.set(s, s, s))); mob3.mesh.setVisibleAt(sl.ids[n], true);
    mob3.mesh.setColorAt(sl.ids[n], e.hit > 0 || (e.fuse > 0 && Math.sin(e.t * 45) > 0) ? _white : _one); return key;
  }

  /* ---------- 성운 거미 (관절 다리 + 열리는 가슴 핵) ---------- */
  var spider = new THREE.Group(); scene.add(spider); spider.visible = false;
  var spMat = gloom(FLESH, '#5a2a9a', { emissiveMap: FLESH[3], emissive: 0xc01cff, emissiveIntensity: 0.9 }), spBone = gloom(METAL, '#4a3a6a', { metalness: 0.25 }), spGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(4.2, 0.22, 0.5), toneMapped: false, fog: false });
  function ribbed(r, n, amp) { var g = new THREE.SphereGeometry(r, 36, 36), p = g.attributes.position; for (var i = 0; i < p.count; i++) { var y = p.getY(i) / r, f = (y * 0.5 + 0.5) * n, k = 1 + amp * (f - Math.floor(f)); p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k); } g.computeVertexNormals(); return g; }
  function hairs(k, col, n, rx, ry, cx, cy, z, len) { for (var i = 0; i < n; i++) { var a = rnd(0, 6.283), q = Math.sqrt(rnd(0.35, 1)), L = len * rnd(0.6, 1.4); k.add(new THREE.ConeGeometry(1.1, L, 4), col, cx + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q, z * Math.sqrt(1.02 - q * q * 0.95), rnd(-0.5, 0.5), 0, a - 1.57 + rnd(-0.4, 0.4)); } }
  var spParts = (function () {
    var k = new Kit(), b = new Kit(), i, g = ribbed(58, 6, 0.17), p = g.attributes.position;
    for (i = 0; i < p.count; i++) { var f = 1 + (nz(p.getX(i) / 150 + 0.2, p.getY(i) / 150, 2) - 0.5) * 0.24; p.setXYZ(i, p.getX(i) * f, p.getY(i), p.getZ(i) * f); } g.computeVertexNormals();
    k.add(g, '#8f7aa6', 0, 66, 0, 0, 0, 0, 1.02, 1.25, 0.8); k.add(new THREE.SphereGeometry(44, 28, 18), '#7d6a92', 0, -4, 6, 0, 0, 0, 1.1, 0.95, 0.8);
    hairs(k, '#2c2434', HI ? 150 : 70, 60, 72, 0, 66, 46, 17); hairs(k, '#2c2434', HI ? 60 : 30, 48, 41, 0, -4, 38, 13);
    /* 등뼈와 갈비뼈가 껍질 밖으로 드러남 */
    for (i = 0; i < 6; i++) { var y = 24 + i * 19, sz = 1 - Math.abs(i - 2) * 0.12; b.add(new THREE.DodecahedronGeometry(8 * sz, 0), BONE, 0, y, 60 * (1 - Math.abs(i - 2) * 0.09)); b.add(new THREE.ConeGeometry(4.5 * sz, 30 * sz, 5), BONE, 0, y + 6, 70 - Math.abs(i - 2) * 6, 0.8); pair(function (s) { b.add(new THREE.TorusGeometry(31 * sz, 3.4, 6, 12, 1.5), '#b5a37e', s * 15, y - 24 * sz, 56 * sz, s * 0.1, s * 0.62, s > 0 ? 0.55 : 1.09); }); }
    /* 깨진 해골 같은 머리 판 */
    pair(function (s) {
      b.add(plate([[5, 36], [40, 30], [57, 6], [52, -8], [44, -4], [38, -26], [30, -14], [24, -24], [15, 3]].map(function (q) { return [q[0] * s, q[1]]; })[s < 0 ? 'reverse' : 'slice'](), 8, 4), '#a89672', 0, 0, 30);
      b.add(new THREE.ConeGeometry(8, 52, 7), BONE, s * 29, -60, 20, 0, 0, Math.PI - s * 0.4); b.add(new THREE.ConeGeometry(4, 30, 5), '#efe2c0', s * 14, -76, 22, 0, 0, Math.PI - s * 0.35); b.add(new THREE.ConeGeometry(3, 20, 5), '#efe2c0', s * 21, -72, 28, 0, 0, Math.PI - s * 0.1);
      for (i = 0; i < 4; i++) b.add(new THREE.ConeGeometry(5, 36 - i * 3, 5), '#8d7a58', s * (60 - i * 5), 40 + i * 24, 6, 0, 0, s * -(1.25 - i * 0.24));
      b.add(new THREE.ConeGeometry(6, 40, 5), '#8d7a58', s * 34, 40, 34, 0.5, 0, s * -0.5);
    }); return [k.done(150), b.done(110)];
  })();
  spider.add(new THREE.Mesh(spParts[0], spMat), new THREE.Mesh(spParts[1], spBone));
  /* 붉은 눈 여덟 개: 검은 눈구멍 안에서 빛남 */
  [[-19, 3, 6], [19, 3, 6], [-9, 15, 3.6], [9, 15, 3.6], [-31, 13, 4], [31, 13, 4], [-24, 21, 2.6], [24, 21, 2.6]].forEach(function (q) { var o = new THREE.Mesh(new THREE.SphereGeometry(q[2] * 1.7, 12, 8), new THREE.MeshBasicMaterial({ color: 0x040206, fog: false })); o.position.set(q[0], q[1], 41); o.scale.z = 0.5; spider.add(o); var m = new THREE.Mesh(new THREE.SphereGeometry(q[2] * 0.72, 10, 8), spGlow); m.position.set(q[0], q[1], 47); spider.add(m); });
  var core = new THREE.Mesh(new THREE.SphereGeometry(17, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, fog: false })); core.position.set(0, -48, 34); spider.add(core);
  var coreGl = X.glow('#ff5ad8', 130, 0.9); coreGl.position.set(0, -48, 52); spider.add(coreGl);
  var doors = [-1, 1].map(function (s) { var g = new THREE.CylinderGeometry(27, 30, 12, 14, 1, false, s < 0 ? Math.PI : 0, Math.PI), k = new Kit(); k.add(g, '#8f7c5c', 0, 0, 0, Math.PI / 2); for (var i = 0; i < 4; i++) k.add(new THREE.ConeGeometry(3, 19, 5), BONE, s * 5, -15 + i * 10, 9, 0, 0, s * 1.57); var m = new THREE.Mesh(k.done(80), spBone); m.position.set(0, -48, 52); m.userData = { s: s }; spider.add(m); return m; });
  /* 마디 진 다리: 울퉁불퉁한 껍질 + 뼈 가시 (길이 1, 굵기 1 기준) */
  var limbG = (function () { var pts = [], i; for (i = 0; i <= 14; i++) { var t = i / 14; pts.push(new THREE.Vector2((1.12 - 0.5 * t) * (0.86 + 0.2 * Math.abs(Math.sin(t * 9.4))), t - 0.5)); } var k = new Kit(); k.add(new THREE.LatheGeometry(pts, 10), '#85709c'); for (i = 0; i < 16; i++) { var a = rnd(0, 6.283), y = rnd(-0.42, 0.4); k.add(new THREE.ConeGeometry(0.13, 1, 4), i % 4 ? '#2c2434' : BONE, Math.cos(a) * 1.05, y, Math.sin(a) * 1.05, 0, 0, 0, 1, 0.12, 1); } var g = k.done(1), u = g.attributes.uv, p = g.attributes.position; for (i = 0; i < u.count; i++) u.setXY(i, Math.atan2(p.getZ(i), p.getX(i)) / 6.283 * 0.6, p.getY(i) * 0.7); return g; })();
  var clawG = (function () { var k = new Kit(); k.add(new THREE.ConeGeometry(1, 1, 7), BONE); return k.done(1); })(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
  function limb(m, a, b, r) { _a.copy(b).sub(a); var L = _a.length(); m.position.copy(a).addScaledVector(_a, 0.5); m.quaternion.setFromUnitVectors(_up, _a.multiplyScalar(1 / L)); m.scale.set(r, L, r); }
  /* part: 게임 쪽 약점 번호 (없으면 장식 다리) */
  var LEGS = []; [[-1, 0], [1, 1], [-1, 2], [1, 3], [-1, -1], [1, -1], [-1, -2], [1, -2]].forEach(function (q) {
    var L = { s: q[0], part: q[1] >= 0 ? q[1] : -1, k: q[1], up: new THREE.Mesh(limbG, spMat), lo: new THREE.Mesh(limbG, spMat), cl: new THREE.Mesh(clawG, spBone), kn: new THREE.Mesh(new THREE.IcosahedronGeometry(L_R(q[1]), 1), new THREE.MeshStandardMaterial({ color: 0x8a5a4a, map: FLESH[0], bumpMap: FLESH[1], bumpScale: 2, envMap: gloomEnv, emissive: 0xff5a10, emissiveIntensity: 0, roughness: 0.35, fog: false })), gl: X.glow('#ff9a3c', 100, 0), foot: new THREE.Vector3(), ph: rnd(0, 6) };
    [L.up, L.lo, L.cl, L.kn, L.gl].forEach(function (m) { spider.add(m); }); LEGS.push(L);
  });
  function L_R(k) { return k >= 0 ? 15 : 10; }
  var _h = new THREE.Vector3(), _k = new THREE.Vector3(), _f = new THREE.Vector3(), _f2 = new THREE.Vector3();
  function drawSpider(b, dt, time) {
    var pk = 1 - 24 / 1200; spider.position.set(camX + (b.x - camX) * pk, -(H * 0.5 + (b.y - H * 0.5) * pk), 6); spider.scale.set(pk, pk, 0.5); spider.rotation.z = (b.lean || 0); spider.rotation.x = b.mode === 'dive' ? 0.25 : Math.sin(time * 1.1) * 0.05;
    var hot = b.hit > 0 ? 0.35 : 0; spMat.userData.rim.value.setRGB(0.10 + hot, 0.04 + hot * 0.7, 0.26 + hot); spMat.emissiveIntensity = 0.7 + Math.sin(time * 2.6) * 0.4 + (b.hp < b.max * 0.5 ? 0.9 : 0);
    var cp = b.parts[4], op = cp.open; core.scale.setScalar(0.7 + op * 0.35 + Math.sin(time * 12) * 0.05 * op); var cc = cp.hit > 0 ? 2.8 : 0.9 + op * 1.3; core.material.color.setRGB(cc, cc * (cp.hit > 0 ? 1 : 0.35), cc * 0.85); coreGl.material.opacity = 0.1 + op * 0.6; var cg = 90 + op * 90 + Math.sin(time * 9) * 10; coreGl.scale.set(cg, cg, 1);
    doors.forEach(function (d) { d.position.x = d.userData.s * op * 24; d.rotation.y = d.userData.s * op * 0.9; });
    LEGS.forEach(function (L, i) {
      var p = L.part >= 0 ? b.parts[L.part] : null, s = L.s, o = p ? p.open : 0, w = Math.sin(time * 2.2 + L.ph), dead = p && p.dead;
      if (p) { _h.set(s * 38, L.part < 2 ? -14 : 26, 8); _k.set(p.ox, -p.oy, 32); _f.set(p.ox + s * (62 - o * 22), -p.oy - (L.part < 2 ? 100 : -78) - (L.part < 2 ? 0 : o * 110) + w * 7, -26 + o * 40); }
      else { var fr = L.k === -1; _h.set(s * 42, fr ? 2 : 14, 6); _k.set(s * (fr ? 138 : 134), (fr ? -2 : 28) + w * 4, 30); _f.set(s * (fr ? 206 : 200), (fr ? -54 : 78) + w * 8, -28); }
      limb(L.up, _h, _k, 12.5); L.lo.visible = L.cl.visible = !dead; L.kn.position.copy(_k); _f2.copy(_k).lerp(_f, 0.72); limb(L.lo, _k, _f2, 9.5); limb(L.cl, _f2, _f, 6.5);
      var pu = 0.7 + Math.sin(time * 14) * 0.3, ht = p && p.hit > 0; L.kn.material.emissiveIntensity = dead ? 0.25 : ht ? 2.6 : o * (1.5 + pu); L.kn.material.emissive.set(ht ? 0xffffff : 0xff7a1e); L.kn.scale.setScalar(dead ? 0.6 : 1 + o * 0.25);
      L.gl.position.copy(_k); L.gl.position.z += 24; L.gl.material.opacity = dead ? 0.25 + Math.random() * 0.3 : o * 0.6; var gs = dead ? 40 : 80 + pu * 40; L.gl.scale.set(gs, gs, 1);
    });
  }


  /* ---------- 전투기 3종 입체 모델 (앞이 위쪽). 낡은 전투함 질감 + 기체 색 빛줄 ---------- */
  var shipMat = gloom(METAL, '#5a6c94', { flatShading: true, metalness: 0.65, envMapIntensity: 1.6 });
  function shipWing(k, s, a, col, z, d) { k.add(plate(a.map(function (p) { return [p[0] * s, p[1]]; })[s > 0 ? 'reverse' : 'slice'](), d || 5, 1.5), col, 0, 0, z); }
  function hullOf(k, w, L, col) { k.add(new THREE.CylinderGeometry(w * 0.16, w, L * 0.62, 8), col, 0, L * 0.19, 3, 0, 0, 0, 1, 1, 0.75); k.add(new THREE.CylinderGeometry(w, w * 0.72, L * 0.38, 8), col, 0, -L * 0.31, 3, 0, 0, 0, 1, 1, 0.75); k.add(new THREE.SphereGeometry(w * 0.52, 10, 8), '#0c1018', 0, L * 0.06, 3 + w * 0.5, 0, 0, 0, 0.8, 2, 0.7); }
  var SHIP3 = {}, SDEF = {
    cheong: function (k, c) { hullOf(k, 10, 92, '#b4bccf'); pair(function (s) { shipWing(k, s, [[8, 8], [18, -2], [43, -30], [42, -42], [26, -34], [9, -36]], '#8790a8', -4); shipWing(k, s, [[8, 24], [21, 10], [19, 5], [8, 10]], '#9aa3ba', 0, 3); k.add(new THREE.CylinderGeometry(4.5, 6, 32, 8), '#5a6074', s * 14, -30, 2); k.box(lit(c, 1.8), s * 29, -19, 3, 1.6, 27, 2, s * 0.72); k.box('#6b7186', s * 42, -26, 0, 3, 32, 4); k.box(lit(c, 2.2), s * 14, -47, 2, 6, 2.5, 5); }); k.box(lit(c, 1.6), 0, -26, 11, 2, 22, 2); },
    baekho: function (k, c) { hullOf(k, 14, 84, '#b8b2a4'); pair(function (s) { shipWing(k, s, [[10, 16], [34, 6], [44, -12], [44, -34], [30, -26], [22, -40], [10, -34]], '#8c8678', -5, 8); k.box('#6a665c', s * 25, 2, 4, 11, 42, 11); k.add(new THREE.CylinderGeometry(3, 3, 32, 8), '#4a4842', s * 25, 31, 5); k.box('#a39c8a', s * 38, -16, 3, 6, 26, 9); k.add(new THREE.CylinderGeometry(6.5, 8, 26, 8), '#5a564e', s * 13, -34, 2); k.box(lit(c, 1.6), s * 25, -4, 10.5, 2, 24, 2); k.box(lit(c, 2.2), s * 13, -48, 2, 9, 2.5, 6); }); k.box(lit(c, 1.4), 0, -22, 14, 3, 14, 2); },
    jujak: function (k, c) { hullOf(k, 8.5, 98, '#b7a9a9'); pair(function (s) { shipWing(k, s, [[7, -6], [22, -4], [40, 26], [37, 3], [30, -20], [20, -34], [8, -30]], '#8d7678', -4); shipWing(k, s, [[5, -30], [17, -40], [22, -56], [8, -44]], '#7a6568', 0, 3); k.box(lit(c, 1.9), s * 27, 2, 3, 1.6, 34, 2, s * -0.46); k.add(new THREE.ConeGeometry(2.6, 22, 6), '#d0c4b4', s * 40, 27, -1); k.add(new THREE.CylinderGeometry(4, 5.5, 24, 8), '#5e4f54', s * 9, -33, 1); k.box(lit(c, 2.2), s * 9, -46, 1, 5, 2.5, 5); }); k.box(lit(c, 1.6), 0, -20, 9.5, 1.8, 26, 2); }
  }, SCOL = { cheong: '#38c8ff', baekho: '#ffb020', jujak: '#ff3a28' };
  Object.keys(SDEF).forEach(function (n) { var k = new Kit(); SDEF[n](k, SCOL[n]); var m = new THREE.Mesh(k.done(96), shipMat); m.visible = false; me.add(m); SHIP3[n] = m; });
  /* ========== 시안 4: 용암 협곡 · 요새 통로 · 소행성 모함 · 심연의 여제 ========== */
  /* 갈라진 바위 */
  var ROCK = skin(LITE ? 192 : 384, function (u, v, o) {
    var w = nz(u, v, 1) - 0.5, n = nz(u * 2 + w * 0.3, v * 2, 0), g = nz(u * 6, v * 6, 1), r = nz(u * 2 + w * 0.4, v * 2 + w * 0.4, 2), cr = ss(0.74, 0.88, r), st = 0.5 + 0.5 * Math.sin((v * 8 + w * 1.6 + n * 1.2) * 6.283), b = 0.20 + n * 0.35 + g * 0.35 + st * 0.10;
    b *= 1 - cr * 0.75; o.c[0] = Math.min(1, b * 1.02); o.c[1] = b * 0.84; o.c[2] = b * 0.72; o.b = 0.3 + g * 0.45 + st * 0.15 - cr * 0.4; o.r = 0.72 + g * 0.25; var e = Math.pow(ss(0.80, 0.93, r), 1.5); o.e[0] = e; o.e[1] = e * 0.32; o.e[2] = e * 0.04;
  });
  var place = function (g, b) { var pk = 1 - 24 / 1200; g.position.set(camX + (b.x - camX) * pk, -(H * 0.5 + (b.y - H * 0.5) * pk), 6); g.scale.set(pk, pk, 0.5); };

  /* ---------- 2페이즈: 용암 협곡 ---------- */
  var canyon = new THREE.Group(); scene.add(canyon); canyon.visible = false; var CL = 2400;
  function river(v) { return 270 + Math.sin(v * 6.283) * 60 + Math.sin(v * 12.566 + 1) * 34; }
  function canyonH(x, v) {
    var u = x / 1200, w = nz(u * 2, v * 4, 0) - 0.5, d = Math.abs(x - river(v)) + w * 120, k = ss(70, 330, d), h = -650 + k * 440 + ss(330, 560, d) * 60;
    h += (nz(u * 4, v * 8, 1) - 0.5) * 190 * k + (nz(u * 9, v * 18, 0) - 0.5) * 60 * k; var q = 62, m = h / q, fl = Math.floor(m), fr = m - fl; return (h * 0.35 + (fl + ss(0.55, 0.95, fr)) * q * 0.65); /* 층층이 깎인 절벽 */
  }
  var canGeo = (function () {
    var nx = HI ? 84 : 48, ny = HI ? 130 : 74, g = new THREE.PlaneGeometry(1560, CL, nx, ny), p = g.attributes.position, uv = g.attributes.uv, c = new Float32Array(p.count * 3), i;
    for (i = 0; i < p.count; i++) { var x = p.getX(i) + 270, v = p.getY(i) / CL + 0.5, h = canyonH(x, v); p.setXYZ(i, x - 270, p.getY(i), h); uv.setXY(i, x / 400, v * 6); var t = 0.55 + ss(-620, -160, h) * 0.6; c[i * 3] = t; c[i * 3 + 1] = t * 0.92; c[i * 3 + 2] = t * 0.9; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals();
    var n = g.attributes.normal, w = nx + 1, last = ny * w; for (i = 0; i < w; i++) { var a = n.getX(i) + n.getX(last + i), b = n.getY(i) + n.getY(last + i), d = n.getZ(i) + n.getZ(last + i), L = Math.hypot(a, b, d); n.setXYZ(i, a / L, b / L, d / L); n.setXYZ(last + i, a / L, b / L, d / L); } return g;
  })();
  var canMat = new THREE.MeshStandardMaterial({ map: ROCK[0], bumpMap: ROCK[1], bumpScale: 5, roughness: 0.95, metalness: 0, vertexColors: true }), canU = { value: 0 };
  canMat.onBeforeCompile = function (sh) {
    sh.uniforms.uN = { value: noiseTex }; sh.uniforms.uFl = canU;
    sh.vertexShader = 'varying vec3 vLoc;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc = position;');
    sh.fragmentShader = 'varying vec3 vLoc; uniform sampler2D uN; uniform float uFl;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', [
      'vec2 lp = vLoc.xy / 600.; float lv = 1. - smoothstep(-640., -585., vLoc.z + (texture2D(uN, lp * 2.).r - .5) * 60.);',
      'vec2 lw = vec2(texture2D(uN, lp + vec2(0., uFl * .02)).r, texture2D(uN, lp * 1.25 + .4).g) - .5; float cr = texture2D(uN, lp * 1.5 + lw * .35 + vec2(0., uFl * .035)).b, sl = texture2D(uN, lp * .75 + lw * .2).r;',
      'float c2 = texture2D(uN, lp * 4.25 + lw * .6 + vec2(0., uFl * .06)).b; float hot = max(smoothstep(.46, .84, cr), .75 * smoothstep(.62, .88, c2)) * (.45 + .75 * smoothstep(.36, .62, sl)); vec3 lava = vec3(.13, .018, .008) * (.6 + sl) + vec3(1.25, .19, .025) * hot + vec3(1.2, .66, .16) * pow(hot, 4.);',
      'float dt1 = texture2D(uN, vec2(lp.x * 5., lp.y * 5. + vLoc.z * .004)).g, dt2 = texture2D(uN, vec2(lp.x * 15., lp.y * 15. + vLoc.z * .01)).r, str = texture2D(uN, vec2(.3, vLoc.z * .0065 + dt1 * .04)).g; outgoingLight *= (.38 + .75 * dt1) * (.55 + .75 * dt2) * (.45 + 1.05 * smoothstep(.3, .7, str));',
      'float bank = smoothstep(-470., -620., vLoc.z); outgoingLight += vec3(.55, .085, .015) * bank * bank * (1. - lv) * .55;',
      'float wc = smoothstep(.80, .92, texture2D(uN, lp + .23).b) * smoothstep(-260., -560., vLoc.z); outgoingLight += vec3(.30, .05, .01) * wc * (1. - lv);',
      'outgoingLight = mix(outgoingLight, lava * .72, lv);', '#include <opaque_fragment>'].join('\n'));
  };
  var canT = [0, 1].map(function (i) { var m = new THREE.Mesh(canGeo, canMat); m.position.set(270, -CL * 0.5 + 500 - i * CL, 0); canyon.add(m); return m; });
  function rust(m) { m.children.forEach(function (c) { if (c.isMesh) c.material = rigMat; }); return m; }
  var rigMat = new THREE.MeshStandardMaterial({ map: METAL[0], bumpMap: METAL[1], bumpScale: 2, vertexColors: true, roughness: 0.75, metalness: 0.4 });
  /* 절벽에 박힌 채굴 기지, 계곡을 건너는 다리 */
  var rigG = (function () { var k = new Kit(), i, a = '#9c6a4c', b = '#6e5a52', c = '#b98a5c'; k.box(b, 0, 0, -20, 130, 190, 70); k.box(a, -10, 30, 25, 84, 90, 40); k.box(c, 0, 44, 58, 40, 40, 30); k.add(new THREE.CylinderGeometry(26, 30, 70, 10), b, -24, -52, 30, 1.57); k.add(new THREE.CylinderGeometry(9, 12, 150, 8), a, 40, -30, 50, 1.2, 0, 0.2);
    for (i = 0; i < 6; i++) { k.box(c, 82 + i * 26, 12, 44 - i * 5, 24, 5, 5, i % 2 ? 0.6 : -0.6); } k.box(a, 145, 22, 34, 160, 5, 7, 0, 0, 0.18); k.box(a, 145, 2, 34, 160, 5, 7, 0, 0, 0.18); k.box(b, 222, 12, 20, 24, 36, 26); k.box(b, 222, 12, -30, 4, 4, 90);
    for (i = 0; i < 4; i++) k.box(lit('#ffb050', 1.6).clone().multiplyScalar(0.9), -48 + i * 26, -18, 18, 9, 6, 6); for (i = 0; i < 8; i++) k.box(b, rnd(-60, 60), rnd(-85, 85), rnd(10, 34), rnd(8, 26), rnd(8, 30), rnd(10, 30)); return k.done(160); })();
  var rigs = [0, 1, 2, 3].map(function (i) { var m = hull(rigG, 0, 330, [[-24, -52, 74, '#ff7a2e', 120], [222, 12, 40, '#ff4a2a', 60]]); fleet.remove(m); canyon.add(rust(m)); m.userData.s = i % 2 ? 1 : -1; m.position.y = 200 - i * 640; return m; });
  function putRig(m, y) { var s = m.userData.s; m.position.set(270 + s * rnd(345, 400), y, -rnd(230, 290)); m.rotation.set(0, 0, s < 0 ? rnd(-0.3, 0.2) : Math.PI + rnd(-0.2, 0.3)); }
  rigs.forEach(function (m) { putRig(m, m.position.y); });
  var brG = (function () { var k = new Kit(), i, a = '#8a6248', b = '#5c4a44'; [-1, 1].forEach(function (s) { k.box(a, 0, s * 34, 0, 1200, 10, 22); k.box(b, 0, s * 34, 22, 1200, 5, 6); }); for (i = -16; i <= 16; i++) { k.box(b, i * 37, 0, -8, 9, 70, 6); if (i % 5 === 0) { k.box(a, i * 37, 38, 20, 16, 16, 60); k.box(a, i * 37, -38, 20, 16, 16, 60); } if (rnd() < 0.72) k.box('#4a3c38', i * 37 + 18, rnd(-8, 8), -3, 30, rnd(30, 58), 4, rnd(-0.1, 0.1)); } return k.done(170); })();
  var bridges = [0, 1].map(function (i) { var m = hull(brG, -300, 330, [[-185, 38, 60, '#ffae5a', 46], [185, -38, 60, '#ffae5a', 46]]); fleet.remove(m); canyon.add(rust(m)); m.position.set(270, -300 - i * 1500, -300); m.rotation.z = i ? 0.24 : -0.16; return m; });
  /* 스쳐 가는 바위 */
  var bldG = (function () { var g = new THREE.IcosahedronGeometry(20, 1), p = g.attributes.position; for (var i = 0; i < p.count; i++) { var f = 0.7 + nz(p.getX(i) / 70 + 0.4, p.getY(i) / 70 + p.getZ(i) / 50, 0) * 0.6; p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); } var k = new Kit(); k.add(g, '#ffffff'); return k.done(60); })();
  var bldM = new THREE.MeshStandardMaterial({ map: ROCK[0], bumpMap: ROCK[1], bumpScale: 3, vertexColors: true, roughness: 0.95, flatShading: true }), blds = new THREE.InstancedMesh(bldG, bldM, CHN), blD = []; blds.frustumCulled = false; canyon.add(blds);
  for (ci = 0; ci < CHN; ci++) blD.push(newChip({}, -rnd(0, H)));

  /* ---------- 3페이즈: 요새 통로 ---------- */
  var fort = new THREE.Group(); scene.add(fort); fort.visible = false; var FL = 900;
  var lampR = X.canvasTex(256, 256, function (x) { x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256); for (var i = 0; i < 9; i++) { x.fillStyle = rnd() < 0.75 ? '#ff2a3c' : '#ff9a5a'; var a = 16 * Math.floor(rnd(0, 15)), b = 16 * Math.floor(rnd(0, 15)); if (rnd() < 0.5) x.fillRect(a + 4, b + 6, 26, 3); else x.fillRect(a + 4, b + 4, 5, 5); } }); lampR.wrapS = lampR.wrapT = THREE.RepeatWrapping;
  var fortMat = new THREE.MeshStandardMaterial({ map: METAL[0], bumpMap: METAL[1], bumpScale: 3, emissiveMap: lampR, emissive: 0xffffff, emissiveIntensity: 1.5, vertexColors: true, roughness: 0.6, metalness: 0.4 }); fortMat.color.setScalar(1.7);
  var fleshMat = new THREE.MeshStandardMaterial({ map: FLESH[0], bumpMap: FLESH[1], bumpScale: 4, emissiveMap: FLESH[3], emissive: 0xff1a4a, emissiveIntensity: 0.8, vertexColors: true, roughness: 0.32, metalness: 0.1, envMap: gloomEnv, envMapIntensity: 0.7 }), boneMat = new THREE.MeshStandardMaterial({ map: METAL[0], bumpMap: METAL[1], bumpScale: 2, vertexColors: true, roughness: 0.6, metalness: 0.1 });
  function fortSeg(v) {
    var k = new Kit(), f = new Kit(), b = new Kit(), i, c1 = '#5a5064', c2 = '#7a6a7e', c3 = '#3c3446';
    k.box(c3, 0, 0, -730, 700, FL, 40); k.box('#241c2a', 0, 0, -704, 90, FL, 16);
    for (i = 0; i < 9; i++) { k.box(c1, rnd(60, 190) * (rnd() < 0.5 ? -1 : 1), -FL / 2 + 50 + i * 100, -700, rnd(40, 100), rnd(40, 90), rnd(20, 60)); }
    [-1, 1].forEach(function (s) {
      k.box(c3, s * 520, 0, -420, 330, FL, 660); k.box(c1, s * 348, 0, -560, 60, FL, 90); k.box(c2, s * 356, 0, -330, 26, FL, 16); k.box(c2, s * 356, 0, -210, 26, FL, 16);
      for (i = 0; i < 6; i++) { var y = -FL / 2 + 75 + i * 150, o = (i + v) % 3; k.box(o ? c1 : c2, s * (350 - o * 10), y, -270 - o * 60, 70, 118, 180 - o * 30); if (o === 1) { k.add(new THREE.CylinderGeometry(44, 48, 40, 14), c2, s * 322, y, -270, 0, 0, 1.57); k.box('#1a1420', s * 300, y, -270, 8, 60, 60); } k.box(c3, s * 330, y + 75, -300, 30, 14, 330); }
      for (i = 0; i < 3; i++) k.add(new THREE.CylinderGeometry(9 + i * 3, 9 + i * 3, FL, 8), i % 2 ? '#6a4a44' : c1, s * (318 + i * 8), 0, -480 + i * 40);
      /* 벽을 뚫고 자란 갈비뼈와 살덩이 */
      for (i = 0; i < 5; i++) b.add(new THREE.TorusGeometry(150 + rnd(-14, 14), 11, 7, 16, 2.0).rotateZ(s > 0 ? Math.PI - 2 : 0), i % 2 ? '#a5916a' : '#c4b083', s * 372, -FL / 2 + 90 + i * 180, -300, 1.57, 0, 0);
      for (i = 0; i < 5; i++) f.add(ribbed(rnd(36, 80), 4, 0.1), '#8a5a6e', s * rnd(330, 372), rnd(-FL / 2, FL / 2), -rnd(180, 520), rnd(0, 3), rnd(0, 3), 0, 0.7, 1.5, 1);
    });
    var g = new THREE.Group(); g.add(new THREE.Mesh(k.done(240), fortMat), new THREE.Mesh(f.done(170), fleshMat), new THREE.Mesh(b.done(150), boneMat));
    var ln = new THREE.Mesh(new THREE.BoxGeometry(16, FL, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.16, 0.06, 0.05), toneMapped: false })); ln.position.z = -692; g.add(ln);
    [-1, 1].forEach(function (s) { var q = X.glow('#ff2a4a', 170, 0.6); q.position.set(s * 318, -FL / 2 + 75 + ((1 - v % 3 + 3) % 3) * 150, -255); g.add(q); }); return g;
  }
  var fsegs = [0, 1, 2, 3].map(function (i) { var g = fortSeg(i); g.position.set(270, 300 - i * FL, 0); fort.add(g); return g; });
  /* 머리 위로 지나가는 관문 */
  var gateG = (function () { var k = new Kit(), i; [-1, 1].forEach(function (s) { k.box('#6e6076', s * 322, 0, -210, 110, 120, 330); k.box('#8a7a8e', s * 262, 0, -330, 60, 80, 120, s * 0.5); k.add(new THREE.ConeGeometry(16, 110, 6), '#c4b083', s * 240, -10, -170, 0, 0, s * 1.9); k.add(new THREE.ConeGeometry(12, 80, 6), '#a5916a', s * 246, 34, -190, 0, 0, s * 1.6); }); k.box('#5a5064', 0, 0, -470, 620, 74, 50); k.box('#7a6a7e', 0, 24, -440, 620, 10, 20); k.box('#7a6a7e', 0, -24, -440, 620, 10, 20); for (i = -5; i <= 5; i++) k.box('#3c3446', i * 52, 0, -438, 16, 66, 16); return k.done(220); })();
  var gates = [0, 1].map(function (i) { var m = hull(gateG, 0, 380, [[-262, -40, -120, '#ff2a4a', 110], [262, -40, -120, '#ff2a4a', 110]]); fleet.remove(m); fort.add(m); m.children[0].material = fortMat; m.position.set(270, -200 - i * 1500, 0); return m; });
  /* 동력선을 따라 달리는 빛 */
  var pulses = [0, 1, 2, 3].map(function (i) { var g = X.glow('#ff9a5a', 100, 0.45); g.scale.set(46, 120, 1); g.position.set(270, -i * 520, -670); fort.add(g); return g; });

  var LOOK = { 1: { fog: 0x0a0d2c, near: 1290, far: 2500, rim: 0x7f9cff, st: [0.55, 0.75, 1] }, 2: { fog: 0x1c0804, near: 1360, far: 2350, rim: 0xff8a4a, st: [1.6, 0.55, 0.15] }, 3: { fog: 0x18040c, near: 1330, far: 2300, rim: 0xff4a72, st: [1, 0.35, 0.5] } };
  function setPhase(n) { var L = LOOK[n]; scene.fog.color.set(L.fog); scene.fog.near = L.near; scene.fog.far = L.far; rimLight.color.set(L.rim); stk.material.color.setRGB(L.st[0], L.st[1], L.st[2]); fleet.visible = n === 1; canyon.visible = n === 2; fort.visible = n === 3; planet.visible = n === 1; nebMesh.visible = n === 1; }
  scene.background = new THREE.Color(0x050208);
  var fadeT = 0, fadeTo = 1, fadeV = 1;
  function moveWorld(dt, s, playing, time) {
    if (curPhase === 1) return; var want = playing ? (s.boss ? 1.7 : 1) : 0.3, i; flow += (want - flow) * Math.min(1, dt * 1.6); var d = dt * flow;
    if (curPhase === 2) {
      canU.value += d; canT.forEach(function (m) { m.position.y -= 330 * d; if (m.position.y < -H - CL * 0.5 - 700) m.position.y += CL * 2; });
      rigs.forEach(function (m) { m.position.y -= 330 * d; if (m.position.y < -H - 520) putRig(m, m.position.y + 2560); });
      bridges.forEach(function (m) { m.position.y -= 330 * d; if (m.position.y < -H - 700) { m.position.y += 3000; m.rotation.z = rnd(-0.3, 0.3); } });
      for (i = 0; i < CHN; i++) { var c = blD[i]; c.y -= c.sp * d; if (c.y < -H - 260) newChip(c, rnd(120, 420)); _e.set(time * c.v * 0.4, time * c.v * 0.3, c.r + time * c.v * 0.6); _q.setFromEuler(_e); blds.setMatrixAt(i, _m4.compose(_v.set(c.x, c.y, c.z), _q, _s.set(c.s, c.s, c.s))); } blds.instanceMatrix.needsUpdate = true;
    } else {
      fsegs.forEach(function (m) { m.position.y -= 420 * d; if (m.position.y < -H - FL * 0.5 - 620) m.position.y += FL * 4; });
      gates.forEach(function (m) { m.position.y -= 420 * d; if (m.position.y < -H - 600) m.position.y += 3000; });
      pulses.forEach(function (g) { g.position.y -= 1500 * d; if (g.position.y < -H - 700) g.position.y += 2600; }); fleshMat.emissiveIntensity = 0.7 + Math.sin(time * 2.4) * 0.35;
    }
  }

  /* ---------- 몹 14종 추가 ---------- */
  Object.assign(MODEL, {
    supply: function (k) { k.box('#8a7a58', 0, 4, 0, 26, 58, 16); k.add(plate([[-13, -24], [13, -24], [8, -42], [-8, -42]], 12, 2), '#b8a878', 0, 0, -6); k.box(lit('#ffd166', 1.8), 0, -34, 10, 12, 4, 3); [-14, 4, 22].forEach(function (y, i) { k.box(i % 2 ? '#c9a24a' : '#7d6a44', 0, y, 11, 22, 14, 11); k.box(lit('#ffd166', 1.5), 0, y, 17, 16, 2, 2); }); pair(function (s) { k.add(new THREE.CylinderGeometry(6, 7, 36, 8), DARK, s * 19, 14, -2); k.add(new THREE.SphereGeometry(4.5, 8, 6), lit('#ffb040', 2.6), s * 19, 34, -2); k.box('#a08a5a', s * 19, -8, -2, 9, 10, 9); }); },
    crab: function (k) { MODEL.crabn(k); k.add(bldG.clone(), '#a07a5c', 0, 3, 7, 0, 0, 0.4, 1.05, 0.95, 0.7); k.box(lit('#ff6a1a', 2), 2, 4, 20, 2, 17, 2, 0.5); k.box(lit('#ff6a1a', 2), -6, 0, 19, 2, 10, 2, -0.6); },
    crabn: function (k) { k.add(new THREE.SphereGeometry(13, 10, 7), '#a85a44', 0, 0, 2, 0, 0, 0, 1.15, 0.9, 0.7); pair(function (s) { for (var i = 0; i < 3; i++) k.add(new THREE.ConeGeometry(2.4, 24, 5), '#8a5a44', s * (21 - i), 9 - i * 7, 0, 0, 0, s * (-1.0 - i * 0.45)); k.add(new THREE.CylinderGeometry(2.6, 3.4, 17, 6), '#8a5a44', s * 16, -14, 3, 0, 0, s * 0.8); k.add(new THREE.ConeGeometry(5.5, 19, 6), BONE, s * 20, -26, 4, 0, 0, Math.PI - s * 0.35); k.add(new THREE.ConeGeometry(3, 13, 5), BONE, s * 13, -25, 4, 0, 0, Math.PI + s * 0.35); k.add(new THREE.SphereGeometry(2.8, 7, 6), lit('#ffb03a', 3), s * 5, -10, 9); }); },
    drill: function (k) { for (var i = 0; i < 5; i++) k.add(new THREE.CylinderGeometry(4 + i * 2.2, 1.6 + i * 2.2, 8, 8), i % 2 ? '#c9b48c' : IRON, 0, -30 + i * 7.5, 0, 0, i * 0.5); k.add(new THREE.CylinderGeometry(11, 13, 18, 8), '#a8803a', 0, 14, 0); k.box(lit('#ffc83a', 2.4), 0, 14, 13, 15, 3, 2); pair(function (s) { k.add(new THREE.CylinderGeometry(4, 5, 24, 7), DARK, s * 15, 18, 0); k.add(plate([[0, 0], [12 * s, 10], [12 * s, 22], [0, 16]][s < 0 ? 'reverse' : 'slice'](), 3, 1), '#8a5a3a', s * 17, 10, -2); }); },
    twin: function (k) { k.add(new THREE.CylinderGeometry(12, 14, 14, 8), '#6e5a5a', 0, 0, 0, 1.57); k.add(new THREE.TorusGeometry(14, 3, 6, 12), IRON, 0, 0, 5); k.add(new THREE.SphereGeometry(6.5, 10, 8), lit('#ff2a2a', 2.8), 0, 0, 9); for (var i = 0; i < 4; i++) { var a = i * 1.571 + 0.785; k.add(new THREE.ConeGeometry(4, 22, 5), i % 2 ? BONE : '#8a4a44', Math.cos(a) * 20, Math.sin(a) * 20, 0, 0, 0, a - 1.57); } },
    ghost: function (k) { k.add(new THREE.SphereGeometry(10, 12, 9), BONE, 0, -6, 4, 0, 0, 0, 0.95, 1.15, 0.8); k.add(new THREE.BoxGeometry(9, 7, 6), '#b9a57e', 0, -18, 3); pair(function (s) { k.add(new THREE.SphereGeometry(3.2, 8, 6), lit('#b04aff', 3), s * 4, -8, 11); k.add(wing(s, [[2, 4], [14, 0], [20, 18], [15, 14], [14, 32], [9, 22], [5, 38], [2, 26]]), '#4a3858', 0, 0, -4); k.add(new THREE.ConeGeometry(1.6, 16, 4), BONE, s * 15, -9, 2, 0, 0, Math.PI + s * 0.5); }); },
    knight: function (k) { MODEL.kbody(k); k.add(plate([[-25, -14], [25, -14], [21, -26], [0, -35], [-21, -26]], 9, 2), '#a89a9e', 0, 0, 2); k.box('#6a3440', 0, -22, 13, 5, 20, 3); k.box(lit('#ff3a6a', 1.8), 0, -23, 15, 2, 14, 2); pair(function (s) { k.add(new THREE.ConeGeometry(3, 15, 5), BONE, s * 24, -22, 4, 0, 0, Math.PI + s * 0.5); }); },
    knighto: function (k) { MODEL.kbody(k); pair(function (s) { k.add(plate([[0, -12], [12, -16], [17, 4], [12, 18], [0, 12]].map(function (p) { return [p[0] * s, p[1]]; })[s < 0 ? 'reverse' : 'slice'](), 9, 2), '#a89a9e', s * 20, 0, 2); }); k.add(new THREE.SphereGeometry(5.5, 9, 7), lit('#ff3a6a', 3), 0, -15, 8); },
    kbody: function (k) { k.add(new THREE.CylinderGeometry(11, 15, 26, 8), '#5a4650', 0, 2, 2, 0, 0, 0, 1, 1, 0.8); k.add(new THREE.SphereGeometry(8, 10, 8), BONE, 0, -9, 8, 0, 0, 0, 1, 1.1, 0.8); pair(function (s) { k.add(new THREE.SphereGeometry(2, 6, 5), lit('#ff2a4a', 3), s * 3, -11, 14); k.add(new THREE.ConeGeometry(4, 24, 5), '#8d7a58', s * 14, 15, 5, 0, 0, s * -0.7); k.add(new THREE.CylinderGeometry(4, 5, 15, 6), DARK, s * 7, 19, 0); }); },
    wallt: function (k) { k.add(new THREE.CylinderGeometry(17, 21, 13, 10), '#4c4254', 0, 0, -5, 1.57); k.add(new THREE.SphereGeometry(13, 12, 8), '#8a5a6e', 0, 0, 3, 0, 0, 0, 1, 1, 0.7); k.add(new THREE.SphereGeometry(5.5, 9, 7), lit('#ff2a4a', 2.8), 0, -5, 10); pair(function (s) { k.add(new THREE.CylinderGeometry(3, 3.6, 28, 7), IRON, s * 7, -20, 4); k.add(new THREE.ConeGeometry(3.5, 20, 5), BONE, s * 17, 9, 3, 0, 0, s * -0.9); }); },
    gunner: function (k) { k.add(new THREE.CylinderGeometry(9, 12, 32, 8), '#6a5c7e', 0, 4, 2); k.add(new THREE.SphereGeometry(8, 10, 8), BONE, 0, -14, 6, 0, 0, 0, 1, 1.1, 0.8); k.add(new THREE.SphereGeometry(4, 8, 6), lit('#a05aff', 3), 0, -16, 11); pair(function (s) { k.add(wing(s, [[8, 14], [27, 20], [30, 4], [22, -6], [9, 0]]), '#4c3f66', 0, 0, -4); k.add(new THREE.CylinderGeometry(3.4, 4.6, 36, 7), IRON, s * 21, -8, 4); k.box(lit('#a05aff', 2), s * 21, -26, 4, 4, 3, 4); rib(k, BONE, s, 11, 9, 7, 13, 1.8, -1.9); }); },
    tank: function (k) { k.add(new THREE.CylinderGeometry(27, 31, 20, 9), '#7a5444', 0, 0, -3, 1.57); k.add(new THREE.CylinderGeometry(17, 21, 14, 8), '#94705a', 0, 2, 11, 1.57); k.add(new THREE.SphereGeometry(8.5, 10, 8), lit('#ff5a1a', 2.2), 0, 2, 17); [-0.9, 0, 0.9].forEach(function (a) { k.add(new THREE.CylinderGeometry(4, 5, 30, 7), IRON, Math.sin(a) * 28, -Math.cos(a) * 28, 5, 0, 0, a); }); for (var i = 0; i < 7; i++) { var a = i / 6 * 3.6 - 0.23; k.add(new THREE.ConeGeometry(5, 22, 5), i % 2 ? BONE : '#8d7a58', Math.cos(a) * 34, Math.sin(a) * 34, 0, 0, 0, a - 1.57); } },
    dasher: function (k) { k.add(new THREE.ConeGeometry(8, 54, 6), BONE, 0, -9, 3, 0, 0, Math.PI, 1, 1, 0.7); k.add(new THREE.CylinderGeometry(7, 5, 20, 7), '#4a5a48', 0, 18, 0); k.box(lit('#5aff6a', 2.4), 0, 4, 9, 2.4, 20, 2); pair(function (s) { k.add(wing(s, [[5, 14], [22, 30], [17, 14], [24, 9], [12, -2], [5, -10]]), '#5a7a58', 0, 0, -3); k.add(new THREE.SphereGeometry(2.2, 6, 5), lit('#5aff6a', 3), s * 4, -5, 8); }); },
    splitter: function (k) { [[0, -9], [-11, 8], [11, 8]].forEach(function (q, i) { k.add(new THREE.IcosahedronGeometry(12, 1), '#a05a78', q[0], q[1], 2 + i); k.add(new THREE.SphereGeometry(4, 8, 6), lit('#ff5aa8', 2.4), q[0], q[1], 13 + i); }); k.add(new THREE.TorusGeometry(19, 2.6, 5, 14), BONE, 0, 1, 4); for (var i = 0; i < 6; i++) { var a = i * 1.047; k.add(new THREE.ConeGeometry(2.4, 14, 5), BONE, Math.cos(a) * 24, 1 + Math.sin(a) * 24, 3, 0, 0, a - 1.57); } },
    mini: function (k) { k.add(new THREE.IcosahedronGeometry(9, 1), '#a05a78'); k.add(new THREE.SphereGeometry(4, 8, 6), lit('#ff5aa8', 2.6), 0, -1, 7); pair(function (s) { k.add(new THREE.ConeGeometry(2, 14, 4), BONE, s * 10, 5, 0, 0, 0, s * -0.9); }); },
    sniper: function (k) { k.add(new THREE.CylinderGeometry(3, 4, 54, 7), IRON, 0, -16, 5); k.add(new THREE.OctahedronGeometry(12, 1), '#4e6476', 0, 10, 0, 0, 0, 0, 0.9, 1.5, 0.8); k.add(new THREE.SphereGeometry(5.5, 9, 7), lit('#4adcff', 2.8), 0, 8, 10); k.box(lit('#ff3a3a', 2.4), 0, -42, 5, 5, 2.5, 5); pair(function (s) { k.add(wing(s, [[6, 8], [30, 24], [26, 30], [6, 22]]), '#5a7284', 0, 0, -3); k.add(new THREE.ConeGeometry(2.6, 26, 5), BONE, s * 20, 6, 2, 0, 0, s * -2.0); }); },
    shielded: function (k) { k.add(new THREE.CylinderGeometry(17, 21, 20, 8), '#565a70', 0, 4, 0, 1.57); k.add(new THREE.SphereGeometry(7, 10, 8), lit('#6a8aff', 2.2), 0, 8, 11); k.add(plate([[-19, -20], [19, -20], [15, -32], [-15, -32]], 14, 2), '#b4b8c8', 0, 0, -2); k.box(lit('#6ab0ff', 1.8), 0, -27, 15, 26, 2.5, 2); pair(function (s) { k.add(new THREE.ConeGeometry(5, 26, 5), BONE, s * 24, 12, 3, 0, 0, s * -0.8); k.add(new THREE.CylinderGeometry(4, 5, 18, 6), DARK, s * 10, 26, 0); }); },
    meteor: function (k) { k.add(bldG.clone(), '#a8866c', 0, 0, 0, 0, 0, 0, 1.05); k.box(lit('#ff5a1a', 1.8), 3, 2, 14, 2, 18, 3, 0.7); k.box(lit('#ff5a1a', 1.8), -5, -4, 13, 2, 11, 3, -0.5); }
  });
  /* 묶음을 새 몹까지 넣어 다시 만듦 */
  Object.assign(MCNT, { supply: 3, crab: 8, crabn: 8, drill: 12, twin: 10, ghost: 12, knight: 8, knighto: 8, wallt: 14, gunner: 10, tank: 5, dasher: 10, splitter: 8, mini: 18, sniper: 8, shielded: 5, meteor: 34 });
  Object.assign(MGLOW, { supply: '#ffd166', crab: '#ff7a2e', crabn: '#ff7a2e', drill: '#ffc03a', twin: '#ff3a3a', ghost: '#a04aff', knight: '#ff4a7a', knighto: '#ff4a7a', wallt: '#ff2a4a', gunner: '#8a4aff', tank: '#ff5a1e', dasher: '#4dff6a', splitter: '#ff5aa8', mini: '#ff5aa8', sniper: '#4ad0ff', shielded: '#5a7aff', meteor: '#ff6a2a' });
  scene.remove(mob3.mesh); mob3 = (function () { var kb = MODEL.kbody; delete MODEL.kbody; var gs = {}, v = 0, n = 0, keep = { kbody: kb }; MODEL.kbody = kb; Object.keys(MCNT).forEach(function (k) { var kit = new Kit(); MODEL[k](kit); gs[k] = kit.done(74); v += gs[k].attributes.position.count; n += MCNT[k]; }); delete MODEL.kbody;
    var m = new THREE.BatchedMesh(n + 2, v + 16, 0, mobMat), sl = {}; m.frustumCulled = false; Object.keys(gs).forEach(function (k) { var id = m.addGeometry(gs[k]); sl[k] = { ids: [] }; for (var i = 0; i < MCNT[k]; i++) sl[k].ids.push(m.addInstance(id)); }); scene.add(m); return { mesh: m, slots: sl }; })(); _lastUsed = {}; hideAllSlots(mob3);
  function mobKey(e) { return e.type === 'snake' && !e.head ? 'snakeb' : e.type === 'crab' && e.hp <= e.shell ? 'crabn' : e.type === 'knight' && e.guard < 0.5 ? 'knighto' : e.type; }
  function mobRot(e, key, r) { /* r: [x, y, z, 크기] */
    var t = e.t; if (key === 'supply') { r[2] = e.vx > 0 ? 1.571 : -1.571; r[0] = Math.sin(t * 2) * 0.15; } else if (key === 'meteor') { r[2] = -(e.rot || 0); r[0] = t * 1.3; r[3] = e.r / 17; } else if (key === 'drill') { r[1] = t * (e.st === 2 ? 26 : e.st === 1 ? 16 : 4); r[0] = 0; } else if (key === 'ghost') { r[2] = -(e.ang - Math.PI / 2); r[1] = Math.sin(t * 5) * 0.3; }
    else if (key === 'dasher') { r[2] = e.st === 2 ? -(Math.atan2(e.vy, e.vx) - Math.PI / 2) : e.st === 1 ? -(Math.atan2(e.ty2 - e.y, e.tx - e.x) - Math.PI / 2) : 0; r[1] = Math.sin(t * 4) * 0.4; } else if (key === 'wallt') r[2] = e.aim || 0; else if (key === 'twin') r[2] = t * 1.2; else if (key === 'splitter') r[2] = t * 0.8; else if (key === 'mini') r[2] = t * 3; else r[1] = Math.sin(t * 2 + e.x0) * 0.22;
  }

  /* ---------- 보스 공통: 약점 불빛 ---------- */
  function weakLamp(col) { var g = new THREE.Group(), m = new THREE.Mesh(new THREE.IcosahedronGeometry(13, 1), new THREE.MeshStandardMaterial({ color: 0x5a3a34, bumpMap: FLESH[1], bumpScale: 2, envMap: gloomEnv, emissive: col, emissiveIntensity: 0, roughness: 0.3, fog: false })), h = X.glow(col, 100, 0); h.position.z = 30; g.add(m, h); return { g: g, m: m, h: h, c: new THREE.Color(col) }; }
  function setLamp(L, p, time) { var o = p.open, ht = p.hit > 0; L.m.material.emissive.copy(ht ? _one : L.c); L.m.material.emissiveIntensity = p.dead ? 0.15 : ht ? 2.6 : 0.12 + o * (1.7 + Math.sin(time * 14) * 0.4); L.h.material.opacity = p.dead ? Math.random() * 0.35 : o * 0.6; var s = p.dead ? 46 : 90 + Math.sin(time * 12) * 16; L.h.scale.set(s, s, 1); L.m.scale.setScalar(p.dead ? 0.6 : 0.85 + o * 0.35); }

  /* ---------- 소행성 모함 ---------- */
  var carrier = new THREE.Group(); scene.add(carrier); carrier.visible = false;
  var caRock = gloom(ROCK, '#5a2410', { emissiveMap: ROCK[3], emissive: 0xffffff, emissiveIntensity: 1.6, metalness: 0.05, bumpScale: 4, envMapIntensity: 0.5 }), caIron = gloom(METAL, '#5a4238', { metalness: 0.6, flatShading: true });
  (function () {
    var k = new Kit(), m = new Kit(), g = new THREE.IcosahedronGeometry(1, HI ? 14 : 8), p = g.attributes.position, i;
    for (i = 0; i < p.count; i++) { var x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 0.80 + nz(x * 0.42 + 0.3, y * 0.3 + z * 0.23 + 0.1, 1) * 0.34 + (nz(x * 1.5, y * 1.2 + z * 0.8, 0) - 0.5) * 0.18; p.setXYZ(i, x * f * 212, y * f * (y < 0 ? 62 : 88), z * f * 62); } g.computeVertexNormals(); k.add(g, '#b89a86', 0, 12, 0);
    for (i = 0; i < 9; i++) { var a = rnd(0, 6.28); k.add(bldG.clone(), '#a08672', Math.cos(a) * rnd(120, 200), 12 + Math.sin(a) * rnd(50, 86), rnd(0, 34), rnd(0, 3), rnd(0, 3), 0, rnd(0.8, 1.7)); }
    carrier.add(new THREE.Mesh(k.done(190), caRock));
    var c1 = '#8a7a70', c2 = '#5e5250', c3 = '#b08a62';
    /* 앞쪽 장갑과 이빨 */
    pair(function (s) {
      m.add(plate([[22, -26], [60, -30], [132, -8], [188, 6], [206, 34], [150, 26], [70, 12], [26, 16]].map(function (q) { return [q[0] * s, q[1]]; })[s < 0 ? 'reverse' : 'slice'](), 26, 6), c1, 0, 0, 34);
      for (i = 0; i < 6; i++) m.add(new THREE.ConeGeometry(7 - i * 0.4, 38 - i * 3, 5), i % 2 ? BONE : '#a5916a', s * (36 + i * 29), -44 + i * 7, 40, 0, 0, Math.PI - s * 0.16);
      m.box(c2, s * 120, 62, 46, 74, 26, 34, s * -0.3); m.box(c3, s * 60, 78, 44, 40, 34, 40); for (i = 0; i < 3; i++) m.add(new THREE.CylinderGeometry(12, 17, 44, 9), c2, s * (54 + i * 44), 104 - i * 13, 14, 0, 0, s * -0.12);
      m.add(new THREE.CylinderGeometry(3.4, 3.4, 150, 6), c1, s * 104, 34, 66, 0, 0, s * 1.35); m.box(c2, s * 176, 44, 40, 26, 40, 40); m.box(lit('#ff8a2e', 1.5), s * 120, 50, 64, 44, 4, 3, s * -0.3);
      for (i = 0; i < 7; i++) m.box(rnd() < 0.5 ? c1 : c2, s * rnd(40, 175), rnd(18, 66), 52, rnd(12, 30), rnd(10, 26), rnd(14, 34)); m.add(new THREE.ConeGeometry(8, 70, 6), BONE, s * 206, 40, 20, 0, 0, s * -0.9);
    });
    /* 함교: 해골 모양 */
    m.box(c1, 0, 60, 56, 52, 60, 50); m.add(new THREE.SphereGeometry(27, 14, 10), BONE, 0, 44, 84, 0, 0, 0, 1, 1.1, 0.7); m.box('#b9a57e', 0, 15, 84, 27, 18, 16); for (i = -2; i <= 2; i++) m.box('#2a2020', i * 5.4, 13, 93, 1.6, 15, 3); pair(function (s) { m.add(new THREE.SphereGeometry(8, 10, 8), '#0a0606', s * 10.5, 42, 99, 0, 0, 0, 1, 1.15, 0.6); m.add(new THREE.SphereGeometry(3.6, 8, 6), lit('#ff5a1a', 3.4), s * 10.5, 41, 106); m.add(new THREE.ConeGeometry(6, 44, 6), '#8d7a58', s * 25, 76, 80, 0, 0, s * -0.6); });
    m.add(new THREE.TorusGeometry(34, 9, 8, 20), c1, 0, -42, 50); m.add(new THREE.CylinderGeometry(33, 38, 34, 16), c2, 0, -42, 30, 1.57);
    carrier.add(new THREE.Mesh(m.done(150), caIron));
  })();
  var caTur = [0, 1].map(function (i) { var g = new THREE.Group(), b = new Kit(), t = new Kit(); b.add(new THREE.CylinderGeometry(27, 32, 22, 12), '#5e5250', 0, 0, 0, 1.57); for (var q = 0; q < 6; q++) b.add(new THREE.ConeGeometry(5, 19, 5), BONE, Math.cos(q * 1.047) * 34, Math.sin(q * 1.047) * 34, 0, 0, 0, q * 1.047 - 1.57); t.add(new THREE.CylinderGeometry(17, 21, 14, 8), '#94786a', 0, 0, 0, 1.57); [-9, 9].forEach(function (x) { t.add(new THREE.CylinderGeometry(4.4, 5.6, 46, 8), '#8a8088', x, -30, 4); t.add(new THREE.CylinderGeometry(6.4, 6.4, 8, 8), '#3a3434', x, -50, 4); }); var tm = new THREE.Mesh(t.done(80), caIron); tm.position.z = 22; g.add(new THREE.Mesh(b.done(80), caIron), tm); g.position.z = 52; carrier.add(g); return { g: g, t: tm, L: weakLamp('#ff7a1e') }; });
  caTur.forEach(function (T) { T.L.g.position.z = 40; T.g.add(T.L.g); });
  var caHan = [0, 1].map(function (i) { var g = new THREE.Group(), k = new Kit(); k.box('#1c1614', 0, 0, -10, 56, 50, 6); k.box('#5e5250', 0, 24, 0, 62, 9, 32); k.box('#5e5250', 0, -24, 0, 62, 9, 32); k.box('#5e5250', -29, 0, 0, 8, 56, 32); k.box('#5e5250', 29, 0, 0, 8, 56, 32); g.add(new THREE.Mesh(k.done(80), caIron)); var d = [-1, 1].map(function (s) { var q = new Kit(); q.box('#a08a72', s * 13, 0, 0, 25, 42, 8); q.box('#ffb03a', s * 13, 10, 5, 22, 4, 2); q.box('#2a2222', s * 13, -6, 5, 18, 3, 2); var m = new THREE.Mesh(q.done(60), caIron); m.position.z = 14; g.add(m); return m; }); var L = weakLamp('#ffb02e'); g.add(L.g); g.position.z = 44; carrier.add(g); return { g: g, d: d, L: L }; });
  var caCore = weakLamp('#ffd23a'); caCore.m.geometry = new THREE.IcosahedronGeometry(21, 2); caCore.g.position.set(0, -42, 46); carrier.add(caCore.g);
  var petals = [0, 1, 2, 3, 4, 5].map(function (i) { var k = new Kit(); k.add(plate([[-14, 2], [14, 2], [2, 29], [-2, 29]], 7, 2), i % 2 ? '#8a7462' : '#6e5f58'); k.add(new THREE.ConeGeometry(4, 26, 4), BONE, 0, 13, 7, 0, 0, Math.PI, 1, 1, 0.6); k.box('#3a2e2c', 0, 6, 6, 20, 3, 4); k.box(lit('#ff8a2e', 1.6), 0, 21, 6, 5, 2, 3); var m = new THREE.Mesh(k.done(40), caIron); m.userData.a = i * 1.047; carrier.add(m); return m; });
  function drawCarrier(b, dt, time, P) {
    place(carrier, b); carrier.rotation.z = Math.sin(time * 0.7) * 0.015; caRock.emissiveIntensity = 1.2 + Math.sin(time * 2.2) * 0.4 + (b.stage === 'core' ? 1.2 : 0); var hot = b.hit > 0 ? 0.25 : 0; caIron.userData.rim.value.setRGB(0.10 + hot, 0.055 + hot, 0.04 + hot);
    caTur.forEach(function (T, i) { var p = b.parts[i]; T.g.position.x = p.ox; T.g.position.y = -p.oy; setLamp(T.L, p, time); if (!p.dead) { var a = P ? Math.atan2(P.x - b.x - p.ox, P.y - b.y - p.oy) : 0; T.t.rotation.z += (Math.max(-1, Math.min(1, a)) - T.t.rotation.z) * Math.min(1, dt * 4); T.t.scale.setScalar(1); } else { T.t.scale.set(0.8, 0.45, 0.6); T.t.rotation.z = 0.9; } });
    caHan.forEach(function (T, i) { var p = b.parts[2 + i]; T.g.position.x = p.ox; T.g.position.y = -p.oy; setLamp(T.L, p, time); T.d.forEach(function (d, j) { d.position.x = (j ? 1 : -1) * p.open * 20; d.visible = !p.dead; }); });
    var c = b.parts[4]; setLamp(caCore, c, time); caCore.h.scale.multiplyScalar(1.5); petals.forEach(function (m) { var a = m.userData.a + c.open * 0.7 + (c.open > 0.5 ? time * 0.5 : 0), r = 32 - (1 - c.open) * 2 + c.open * 7; m.position.set(Math.cos(a) * r, -42 + Math.sin(a) * r, 74 - c.open * 8); m.rotation.z = a + 1.57; m.scale.setScalar(1 - c.open * 0.3); });
  }

  /* ---------- 심연의 여제 ---------- */
  var empress = new THREE.Group(); scene.add(empress); empress.visible = false;
  var emFl = gloom(FLESH, '#7a1a3a', { emissiveMap: FLESH[3], emissive: 0xff1a50, emissiveIntensity: 0.9, side: THREE.DoubleSide }), emTe = gloom(FLESH, '#7a1a3a', { emissiveMap: FLESH[3], emissive: 0xff1a50, emissiveIntensity: 0.9, side: THREE.DoubleSide }), emBo = gloom(METAL, '#5a2a3c', { metalness: 0.2 });
  (function () {
    var f = new Kit(), b = new Kit(), i, g = ribbed(48, 7, 0.10);
    f.add(g, '#6a4050', 0, -8, -6, 0, 0, 0, 0.92, 1.5, 0.7); f.add(new THREE.SphereGeometry(34, 18, 12), '#5a3444', 0, 52, 0, 0, 0, 0, 1.1, 0.9, 0.7);
    for (i = 0; i < 9; i++) { var a = (i - 4) * 0.24; f.add(new THREE.ConeGeometry(13, 74 - Math.abs(i - 4) * 5, 6), i % 2 ? '#4a2a38' : '#6a4050', Math.sin(a) * 60, -82 + Math.abs(i - 4) * 5, -4, 0, 0, Math.PI + a * 0.7, 1, 1, 0.5); }
    /* 갈비뼈 가슴, 등뼈, 어깨 */
    pair(function (s) { for (i = 0; i < 5; i++) b.add(new THREE.TorusGeometry(35 - i * 2.4, 3.6, 6, 14, 2.0), i % 2 ? '#b5a37e' : BONE, s * 7, 14 - i * 16, 26, 0, s * 0.45, s > 0 ? -0.75 : 1.89); b.add(new THREE.ConeGeometry(11, 54, 6), '#a5916a', s * 50, 38, 14, 0, 0, s * -1.0); b.add(new THREE.ConeGeometry(7, 40, 5), BONE, s * 58, 20, 12, 0, 0, s * -1.5); b.add(new THREE.SphereGeometry(13, 10, 8), BONE, s * 38, 24, 18); });
    /* 해골 얼굴과 뿔 왕관 */
    b.add(new THREE.SphereGeometry(23, 18, 14), '#e6d9b8', 0, 54, 26, 0, 0, 0, 0.95, 1.12, 0.8); b.add(new THREE.ConeGeometry(15, 27, 8), '#d8c8a4', 0, 29, 27, 0, 0, Math.PI, 1, 1, 0.7); for (i = -2; i <= 2; i++) b.box('#1a0a10', i * 3.6, 31, 38, 1.2, 9, 3); b.add(new THREE.ConeGeometry(3, 8, 4), '#1a0a10', 0, 44, 45);
    for (i = 0; i < 9; i++) { a = (i - 4) * 0.33; var L = 74 - Math.abs(i - 4) * 9 + (i % 2 ? 0 : 14); b.add(new THREE.ConeGeometry(5.6, L, 6), i % 2 ? '#8d7a58' : '#c9a24a', Math.sin(a) * (24 + L * 0.42), 58 + Math.cos(a) * (18 + L * 0.42), 18, 0, 0, -a); } b.add(new THREE.TorusGeometry(24, 4, 6, 18, 3.4), '#c9a24a', 0, 62, 26, 0, 0, -0.13);
    pair(function (s) { b.add(new THREE.SphereGeometry(7.6, 12, 9), '#08020a', s * 9, 53, 41, 0, 0, s * 0.3, 1.1, 0.85, 0.6); b.add(new THREE.SphereGeometry(3, 8, 6), lit('#ff1a4a', 4), s * 9, 52, 47); });
    empress.add(new THREE.Mesh(f.done(130), emFl), new THREE.Mesh(b.done(100), emBo));
  })();
  var emWing = [-1, 1].map(function (s) {
    var piv = new THREE.Group(), f = new Kit(), b = new Kit(), tips = [[178, 78], [196, 22], [184, -36], [146, -84], [96, -112]], pts = [[0, 14]], i;
    tips.forEach(function (t, n) { pts.push(t); if (n < 4) { var u = tips[n + 1]; pts.push([(t[0] + u[0]) / 2 * 0.80, (t[1] + u[1]) / 2 * 0.80]); } }); pts.push([4, -46]);
    var sh = pts.map(function (q) { return [q[0] * s, q[1]]; }); if (s > 0) sh.reverse(); f.add(plate(sh, 5, 2), '#7a3a50', 0, 0, -4);
    tips.forEach(function (t, n) { var L = Math.hypot(t[0], t[1]) * 1.06, a = Math.atan2(t[1], t[0]); b.add(new THREE.CylinderGeometry(1.2, 5.2 - n * 0.5, L, 6), n % 2 ? '#a5916a' : BONE, s * Math.cos(a) * L / 2, Math.sin(a) * L / 2, 6, 0, 0, s * (a - 1.57)); b.add(new THREE.ConeGeometry(4, 22, 5), '#efe2c0', s * t[0] * 1.06, t[1] * 1.06, 4, 0, 0, s * (a - 1.57)); });
    var m1 = new THREE.Mesh(f.done(150), emFl), m2 = new THREE.Mesh(b.done(100), emBo); piv.add(m1, m2); piv.position.set(s * 40, 24, -8); empress.add(piv); return { p: piv, f: m1, s: s };
  });
  var gems = [0, 1].map(function () { var L = weakLamp('#ff2a5a'), k = new Kit(); L.m.geometry = new THREE.OctahedronGeometry(17, 0); for (var i = 0; i < 5; i++) k.add(new THREE.ConeGeometry(3.6, 24, 5), BONE, Math.cos(i * 1.257) * 19, Math.sin(i * 1.257) * 19, -3, 0, 0, i * 1.257 + 1.2); L.g.add(new THREE.Mesh(k.done(80), emBo)); empress.add(L.g); return L; });
  /* 촉수: 뼈마디를 휘어진 선을 따라 늘어놓음. 0, 1번 끝이 약점 */
  var TN = 6, TS = 15, vert = (function () { var k = new Kit(); k.add(new THREE.CylinderGeometry(0.72, 1, 1.35, 8), '#a5788a'); k.add(new THREE.TorusGeometry(0.98, 0.17, 5, 12), BONE, 0, -0.5, 0, 1.57); k.add(new THREE.ConeGeometry(0.28, 1.1, 5), BONE, 0, 0, 1.1, 1.2); return k.done(3); })(), tent = new THREE.InstancedMesh(vert, emTe, TN * TS); tent.frustumCulled = false; empress.add(tent);
  var tipL = [0, 1].map(function () { var L = weakLamp('#ff5a2a'), k = new Kit(); [-0.5, 0, 0.5].forEach(function (a) { k.add(new THREE.ConeGeometry(5, 40, 6), '#efe2c0', Math.sin(a) * 26, -Math.cos(a) * 26, 0, 0, 0, Math.PI + a); }); L.cl = new THREE.Mesh(k.done(80), emBo); L.g.add(L.cl); empress.add(L.g); return L; });
  var eyeL = weakLamp('#ff2a4a'), eyeB = new THREE.Mesh(new THREE.SphereGeometry(20, 20, 14), new THREE.MeshStandardMaterial({ color: 0xd8c0b0, emissiveMap: FLESH[3], emissive: 0xff1a2a, emissiveIntensity: 1.4, roughness: 0.15, envMap: gloomEnv, fog: false })), iris = new THREE.Mesh(new THREE.CircleGeometry(11, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 0.16, 0.3), toneMapped: false, fog: false })), pup = new THREE.Mesh(new THREE.CircleGeometry(1, 16), new THREE.MeshBasicMaterial({ color: 0x050005, fog: false })), eyeG = new THREE.Group(); eyeL.m.visible = false; pup.scale.set(3, 9, 1);
  eyeG.add(eyeB, iris, pup, eyeL.g); eyeG.position.set(0, -32, 44); empress.add(eyeG); eyeG.scale.set(1, 1, 1);
  var lids = [1, -1].map(function (s) { var k = new Kit(); k.add(new THREE.SphereGeometry(24, 18, 9, 0, 6.284, 0, 1.571), '#7a4a5a', 0, 0, 0, s > 0 ? 0 : Math.PI); for (var i = -2; i <= 2; i++) k.add(new THREE.ConeGeometry(2.6, 17, 5), BONE, i * 8.5, s * -1, 23 - Math.abs(i) * 3, 0, 0, s > 0 ? Math.PI : 0); var m = new THREE.Mesh(k.done(70), emFl); m.userData.s = s; eyeG.add(m); return m; });
  var _p0 = new THREE.Vector3(), _p1 = new THREE.Vector3(), _t = new THREE.Vector3();
  function drawEmpress(b, dt, time, P) {
    place(empress, b); empress.rotation.z = Math.sin(time * 0.9) * 0.02; var i, j, hot = b.hit > 0 ? 0.3 : 0; emBo.userData.rim.value.setRGB(0.14 + hot, 0.05 + hot, 0.08 + hot); emTe.emissiveIntensity = emFl.emissiveIntensity = 0.7 + Math.sin(time * 3) * 0.35 + (b.stage === 'eye' ? 0.9 : 0);
    emWing.forEach(function (w, n) { var d = b.parts[n].dead, fl = Math.sin(time * 1.9) * 0.28; w.p.rotation.y = w.s * (d ? 0.9 : 0.15 + fl); w.p.rotation.z = w.s * (d ? -0.5 : Math.sin(time * 1.9 + 0.6) * 0.07); w.f.visible = !d; w.p.scale.setScalar(d ? 0.8 : 1); });
    gems.forEach(function (L, n) { var p = b.parts[n]; L.g.position.set(p.ox, -p.oy, 26); setLamp(L, p, time); L.m.rotation.y = time * 1.5; L.g.visible = !p.dead; });
    for (i = 0; i < TN; i++) {
      var w2 = i < 2, p = w2 ? b.parts[2 + i] : null, s = i % 2 ? 1 : -1, bx = s * (w2 ? 26 : 12 + i * 7), by = -72, tx, ty, wav = w2 && p.sl > 0 ? 5 : 16, r0 = w2 ? 15 : 10;
      if (w2) { tx = p.ox; ty = -p.oy; } else { tx = s * (60 + i * 22) + Math.sin(time * 1.4 + i) * 24; ty = -(150 - i * 12) + Math.cos(time * 1.1 + i * 2) * 16; } var cut2 = p && p.dead ? 0.45 : 1;
      for (j = 0; j < TS; j++) { var u = j / (TS - 1) * cut2, cx2 = bx + s * 60 * (w2 ? 1 : 1.3), cy2 = by - 26; var q = 1 - u; _p0.set(q * q * bx + 2 * q * u * cx2 + u * u * tx + Math.sin(time * 3 + u * 7 + i) * wav * u * q * 3, q * q * by + 2 * q * u * cy2 + u * u * ty, 10 + Math.sin(u * 3 + time) * 8); if (j === 0) _p1.set(bx - s, by + 6, 10); _t.copy(_p0).sub(_p1); var len = Math.max(4, _t.length()); _q.setFromUnitVectors(_up, _t.multiplyScalar(-1 / len)); var r = r0 * (1 - u * 0.55); tent.setMatrixAt(i * TS + j, _m4.compose(_v.copy(_p0).add(_p1).multiplyScalar(0.5), _q, _s.set(r, Math.max(r * 0.8, len * 0.8), r))); _p1.copy(_p0); }
    }
    tent.instanceMatrix.needsUpdate = true;
    tipL.forEach(function (L, n) { var p = b.parts[2 + n]; L.g.position.set(p.ox, -p.oy, 22); setLamp(L, p, time); L.g.visible = !p.dead; });
    var c = b.parts[4], dx = P ? Math.max(-1, Math.min(1, (P.x - b.x) / 240)) : 0; setLamp(eyeL, c, time); eyeL.h.scale.multiplyScalar(1.4); eyeL.h.material.opacity *= 0.55; iris.position.set(dx * 6, -5, 21); pup.position.set(dx * 6, -5, 21.6); var hh = c.hit > 0 ? 3 : 0; iris.material.color.setRGB(3.2, 0.16 + hh, 0.3 + hh); lids.forEach(function (m) { m.rotation.x = -m.userData.s * (c.open * 1.25 - 0.12) + (m.userData.s > 0 ? 0.75 : -0.75) * 0; });
  }

  /* 소개 창·전투기 고르기에 쓰는 모델 사진 */
  var shotL = null;
  function portrait(id, b) {
    var ship = SHIP3[id], obj = ship ? me : id === 'boss1' ? spider : id === 'boss2' ? carrier : empress, w = ship ? 184 : 384, h = ship ? 208 : 216, r = X.renderer, keep = [], bg = scene.background, i, vh = ship ? 128 : 300, vw = vh * w / h;
    scene.children.forEach(function (c) { if (!c.isLight) { keep.push([c, c.visible]); c.visible = c === obj; } }); scene.background = null; var P0 = me.position.clone(), mr = me.rotation.clone(), ms = me.scale.clone(), vis = [];
    if (ship) { me.position.set(0, 0, 0); me.rotation.set(-0.12, 0.12, 0); me.scale.setScalar(1); me.children.forEach(function (c) { vis.push(c.visible); c.visible = c === ship || jets.indexOf(c) >= 0; }); jets.forEach(function (f) { f.position.y = -86; f.scale.set(1, 0.8, 1); f.material.uniforms.uC.value.set(SCOL[id]); }); }
    else (id === 'boss1' ? drawSpider : id === 'boss2' ? drawCarrier : drawEmpress)(b, 0.016, 1.2, null);
    var cam2 = new THREE.OrthographicCamera(-vw / 2, vw / 2, vh / 2, -vh / 2, 1, 2000); cam2.position.set(obj.position.x, obj.position.y + (ship ? -4 : id === 'boss3' ? -20 : 14), 900); cam2.updateMatrixWorld();
    var rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.UnsignedByteType, colorSpace: THREE.SRGBColorSpace, samples: 4 }), px = new Uint8Array(w * h * 4), old = r.getRenderTarget(), ca = r.getClearAlpha(), cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    r.setClearAlpha(0); r.setRenderTarget(rt); r.clear(); r.render(scene, cam2); r.readRenderTargetPixels(rt, 0, 0, w, h, px); r.setRenderTarget(old); r.setClearAlpha(ca); rt.dispose();
    var x = cv.getContext('2d'), im = x.createImageData(w, h); for (var y = 0; y < h; y++) for (i = 0; i < w; i++) { var a = ((h - 1 - y) * w + i) * 4, o = (y * w + i) * 4, m = Math.max(px[a], px[a + 1], px[a + 2]); for (var c = 0; c < 3; c++) im.data[o + c] = Math.min(255, Math.pow(px[a + c] / 255, ship ? 0.6 : 0.85) * 255 * 1.15); im.data[o + 3] = Math.max(px[a + 3], Math.min(255, m * 1.6)); } x.putImageData(im, 0, 0);
    keep.forEach(function (q) { q[0].visible = q[1]; }); scene.background = bg; if (ship) { me.position.copy(P0); me.rotation.copy(mr); me.scale.copy(ms); me.children.forEach(function (c, n) { c.visible = vis[n]; }); lastShipColor = ''; } return cv;
  }

  /* 2D 캔버스 회전(화면 기준 시계 방향 +)을 three.js rotation.z(반시계 +)로 바꿉니다 */
  function enemyRot(e) {
    var r = 0;
    if (e.type === 'weaver') r = e.t * 2;
    else if (e.m === 'dive') r = -Math.atan2(e.vx || 0, e.vy || 1) * 0.6;
    else if (e.m === 'dash' && e.st === 2) r = Math.atan2(e.vy, e.vx) - Math.PI / 2;
    else if (e.m === 'fall') r = e.rot || 0;
    else if (e.type === 'meteor') r = (e.t || 0) * 0.5;
    return -r;
  }

  if (LITE) scene.traverse(function (m) { if (m.material && m.material.bumpMap) m.material.bumpMap = null; });
  /* 시작 전에 모든 구역·보스의 셰이더와 버퍼를 미리 만듦 (플레이 중 멈춤 방지) */
  function warm(r, done) {
    if (!post) post = makePost(r); r.debug.checkShaderErrors = false; cam.fitPlane(W, H, 0, 0);
    var bosses = [spider, carrier, empress], n = 0, went = false;
    /* 묶음마다 하나씩 화면에 보이게 해 두고 그림 (처음 나타날 때 멈추지 않도록) */
    var bat = [mob3, units, bolts, cores, ebs, ebCores, halos].map(function (b) { return [b, b.ids ? b.ids[0] : b.slots[Object.keys(b.slots)[0]].ids[0]]; });
    [ebs, halos].forEach(function (b) { b.mesh.setColorAt(b.ids[0], _one); }); mob3.mesh.setColorAt(bat[0][1], _one);
    function sample(on) {
      bat.forEach(function (q) { if (on) setInst(q[0], q[1], W / 2, -H / 2, 10, 0, 1, 1, 1); else hideInst(q[0], q[1]); });
      drawBooms(on ? [{ x: W / 2, y: H / 2, t: 0.1, s: 1 }] : []); muzzle.visible = on; me.visible = true; me.position.set(W / 2, -H + 170, 30);
    }
    sample(true);
    function next() {
      if (went) return; n++;
      if (n > 3) { went = true; sample(false); setPhase(1); bosses.forEach(function (b) { b.visible = false; b.position.set(0, 0, 0); }); settle(); return; }
      setPhase(n); bosses.forEach(function (b, i) { b.visible = i === n - 1; b.position.set(W / 2, -300, 6); });
      renderPost(r); setTimeout(next, 0);
    }
    /* 그래픽 장치가 맡은 일을 다 끝낼 때까지 기다림 (최대 8초) */
    function settle() {
      var gl = r.getContext(), f = null, t0 = performance.now(); try { f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); } catch (e) {}
      (function poll() { var ok = !f || gl.getSyncParameter(f, gl.SYNC_STATUS) === gl.SIGNALED; if (ok || performance.now() - t0 > 8000) { if (f) gl.deleteSync(f); done(); } else setTimeout(poll, 30); })();
    }
    var began = false; function go() { if (!began) { began = true; next(); } }
    r.setRenderTarget(post.main); var pr = null; try { pr = r.compileAsync(scene, cam); } catch (e) {} r.setRenderTarget(null);
    if (pr && pr.then) pr.then(go, go); else go(); setTimeout(go, 15000);
  }
  /* 플레이 중 느려졌을 때: 다듬기(안티앨리어싱)와 일부 번짐을 뺌 */
  function lighter() { if (LITE) return; LITE = true; if (post) { post.main.dispose(); post.main.samples = 0; } }
  setPhase(1);
  return {
    warm: warm, lighter: lighter,
    camera: cam, portrait: portrait,
    render: renderPost,
    update: function (s, dt, o, time) {
      var i, j;
      var playing = s.state === 'playing';
      var mob = s.mob || 1; // 모바일에서는 기체·적기·탄을 크게 그린다
      var mShip = mob > 1 ? 1.15 : 1, mEnemy = mob > 1 ? 1.1 : 1, mBolt = mob > 1 ? 1.1 : 1;
      var shipS = SHIP_S0 * mShip, enemyS = ENEMY_S0 * mEnemy, boltS = BOLT_S0 * mBolt, orbS = ORB_S0 * mBolt, bossS = BOSS_S0;
      /* 페이즈 배경 교체 */
      if (s.phase && s.phase !== curPhase) { // 짧게 어두워졌다가 다음 구역으로
        fadeV -= dt * 3.2; if (fadeV <= 0 || !playing) { fadeV = 0; curPhase = s.phase; setPhase(curPhase); }
      } else if (fadeV < 1) fadeV = Math.min(1, fadeV + dt * 1.8);
      var spd = playing ? 1 : 0.35;
      moveWorld(dt, s, playing, time); if (fleet.visible) { moveFleet(dt, s, playing, time); spd *= 0.6 + flow * 0.8; }
      nebU.uT.value += dt * spd * (curPhase === 1 ? 2 : 1); pU.uT.value += dt;
      for (i = 0; i < STN; i++) {
        var sk = stkD[i]; sk.y -= (120 + sk.z * sk.z * 900) * spd * dt;
        if (sk.y < -H - 80) { sk.y += H + 160; sk.x = Math.random() * (W + 160) - 80; }
        stk.setMatrixAt(i, compose(sk.x, sk.y, -90 + sk.z * 60, 0, 3 + sk.z * 2.5, playing ? 10 + sk.z * sk.z * 95 : 7 + sk.z * 8, 1));
      }
      stk.instanceMatrix.needsUpdate = true;
      planet.position.y -= 20 * spd * dt;
      if (planet.position.y < -2600) { planet.position.y = 1600; planet.position.x = Math.random() < 0.5 ? -80 : 640; planetS = 0.75 + Math.random() * 0.4; planet.scale.setScalar(planetS); planetRing.material.uniforms.uS.value = planetS; }
      /* 플레이어 */
      var P = s.P, alive = P && s.state !== 'ready' && (s.dyingT <= 0 || s.lives > 0);
      me.visible = !!P && (s.state === 'ready' || alive);
      if (P) {
        var px = s.state === 'ready' ? W / 2 : P.x, py = s.state === 'ready' ? H - 170 + Math.sin(time * 2) * 8 : P.y;
        var blink = s.state !== 'ready' && P.inv > 0 && Math.floor(P.inv * 14) % 2 === 0;
        me.visible = me.visible && !blink;
        me.position.set(px, -py, 30);
        me.rotation.y = (s.state === 'ready' ? 0 : P.tilt) * 0.55;
        me.rotation.z = -(s.state === 'ready' ? 0 : P.tilt) * 0.18;
        me.scale.set((1 - Math.abs(P.tilt || 0) * 0.16) * shipS, shipS, shipS);
        meLight.position.set(px, -py, 30); Object.keys(SHIP3).forEach(function (n) { SHIP3[n].visible = n === (s.shipId || 'cheong'); });
        if (s.shipColor && s.shipColor !== lastShipColor) {
          lastShipColor = s.shipColor;
          meGlow.material.color.set(s.shipColor); meLight.color.set(s.shipColor);
          jets.forEach(function (f) { f.material.uniforms.uC.value.set(s.shipColor); });
        }
        muzzle.visible = s.state === 'playing' && P.fireT > 0.075;
        if (muzzle.visible) { var ms = 0.8 + Math.random() * 0.5; muzzle.scale.set(ms * 82, ms * 82, 1); }
        jets.forEach(function (f) { var j2 = 0.88 + Math.random() * 0.24; f.scale.set(1, j2, 1); f.position.y = -40 - 46 * j2; });
      }
      meLight.intensity = me.visible ? 60 : 0;
      /* 적기 */
      var cnt = {}, hlN = 0;
      var ens = s.enemies || []; mobN = {};
      for (i = 0; i < ens.length; i++) {
        var e = ens[i]; if (e.parts || !(e.type in MODEL)) continue;
        var mk = drawMob3(e, mEnemy); if (hlN < halos.count) { var hz = mk === 'snakeb' ? 50 : 84; if (e.type === 'wallt' && P) e.aim = Math.atan2(P.x - e.x, P.y - e.y); halos.mesh.setColorAt(halos.ids[hlN], ecol(MGLOW[mk], 0.62)); setInst(halos, halos.ids[hlN++], e.x, -e.y, -14, 0, hz, hz, 1); }
      }
      Object.keys(MODEL).forEach(function (k) { syncHide(mob3, mob3.slots[k].ids, mobN[k] || 0, 'mob3:' + k); });
      syncHide(halos, halos.ids, hlN, 'halo');
      /* 보스 */
      var bi = s.bossIdx || 0, hasBoss = !!s.boss && bi >= 1 && bi <= 3;
      var b3n = hasBoss && s.boss.parts ? bi : 0; spider.visible = b3n === 1; carrier.visible = b3n === 2; empress.visible = b3n === 3; if (b3n) (b3n === 1 ? drawSpider : b3n === 2 ? drawCarrier : drawEmpress)(s.boss, dt, time, P);
      /* 파편 */
      var dbs = s.debris || [];
      for (i = 0; i < dbs.length; i++) {
        var dk = DEBRIS_KEYS[i % DEBRIS_KEYS.length], dsl = units.slots[dk];
        var dn = cnt[dk] || 0;
        if (dn >= dsl.count) continue;
        cnt[dk] = dn + 1;
        var q = dbs[i];
        var ds = Math.max(0.2, q.sz / 5) * Math.min(1, q.life * 2);
        setInst(units, dsl.ids[dn], q.x, -q.y, 5, -q.a, ds, ds, ds);
      }
      ['debris', 'debris2', 'debris3', 'debris4', 'debris5'].forEach(function (k) {
        syncHide(units, units.slots[k].ids, cnt[k] || 0, 'legacy:' + k);
      });
      /* 탄환: 빛나는 캡슐 그림 (색은 기체 색) */
      if (s.shipColor) boltMat.color.set(s.shipColor).multiplyScalar(1.15);
      var bc = 0;
      var bls = s.bullets || [];
      for (i = 0; i < bls.length && bc < bolts.count; i++) {
        var b = bls[i];
        var br = -Math.atan2(b.vx, -b.vy);
        setInst(cores, cores.ids[bc], b.x, -b.y, 11, br, 9 * boltS, 54 * boltS, 1);
        setInst(bolts, bolts.ids[bc++], b.x, -b.y, 10, br, 27 * boltS, 96 * boltS, 1);
      }
      syncHide(bolts, bolts.ids, bc, 'bolt'); syncHide(cores, cores.ids, bc, 'core');
      var ebl = s.ebullets || [], en = Math.min(ebl.length, EBN);
      for (i = 0; i < en; i++) {
        var eb = ebl[i], ez2 = (eb.homing ? 1.25 : 1) * orbS * (0.95 + Math.sin(time * 14 + i) * 0.06), er = eb.nd ? Math.atan2(eb.vy, eb.vx) : 0, sx2 = eb.nd ? 1.25 : 1, sy2 = eb.nd ? 0.8 : 1;
        ebs.mesh.setColorAt(ebs.ids[i], ecol(eb.c, 1.25));
        setInst(ebs, ebs.ids[i], eb.x, -eb.y, 12, -er, 36 * ez2 * sx2, 36 * ez2 * sy2, 1);
        setInst(ebCores, ebCores.ids[i], eb.x, -eb.y, 13, -er, 12.5 * ez2 * sx2, 12.5 * ez2 * sy2, 1);
      }
      syncHide(ebs, ebs.ids, en, 'eb'); syncHide(ebCores, ebCores.ids, en, 'ebc');
      drawBooms(s.booms || []);
      /* 궁극 연출 */
      var uf = s.ultFx;
      if (uf && uf.t < 1.2) {
        var ut = uf.t / 1.2;
        stormRing.material.opacity = (1 - ut) * 0.9;
        var rs2 = 60 + ut * 480; stormRing.scale.set(rs2 / 100, rs2 / 100, 1);
        stormRing.position.set(P ? P.x : W / 2, -(P ? P.y : H - 150), 40);
        if (uf.kind === 'storm') stormRing.material.color.set(0x9be7ff);
        else if (uf.kind === 'laser') stormRing.material.color.set(0xffd166);
        else stormRing.material.color.set(0x9be7ff);
      } else stormRing.material.opacity = 0;
      var lasering = P && P.laserT > 0 && playing;
      laserBeam.material.opacity = lasering ? 0.55 + Math.sin(time * 30) * 0.1 : 0;
      if (lasering) {
        laserBeam.position.set(P.x, -(P.y - 40) / 2 - (H - P.y + 40) / 2 + (P.y - 40) / 2, 45);
        laserBeam.position.y = -((P.y - 40) / 2);
        laserBeam.scale.y = (P.y - 40) / H;
      }
      var warping = P && P.warpT > 0 && playing;
      warpGlow.material.opacity = warping ? 0.35 + Math.sin(time * 6) * 0.1 : 0;
      if (warping && P) { warpGlow.position.set(P.x, -P.y, 40); }
      /* 보스 등장 볼류메트릭 빛줄기 + 탐색광 */
      var bi2 = s.bossIntroT || 0;
      if (s.boss && bi2 > 0) {
        var ba = Math.min(1, bi2);
        introCone.scale.set(bossS, bossS, 1);
        introCone.material.opacity = 0.14 * ba;
        introCone.position.set(s.boss.x, -(s.boss.y - 260), 60);
        introCone.rotation.z = Math.sin(time * 1.4) * 0.25;
        searchGlow.material.opacity = 0.6 * ba;
        var sa = time * 1.8;
        searchGlow.position.set(s.boss.x + Math.cos(sa) * 130, -(s.boss.y + Math.sin(sa) * 60), 70);
      } else { introCone.material.opacity = 0; searchGlow.material.opacity = 0; }
      /* 카메라 */
      var eyeX = P && playing ? W * 0.5 + (P.x - W / 2) * 0.28 : W * 0.5 + Math.sin(time * 0.4) * 40; camX += (eyeX - camX) * Math.min(1, dt * 4); cam.setEye(camX, H * 0.5);
      cam.fitPlane(W, H, o[0], o[1]);
    }
  };
});
