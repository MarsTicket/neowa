/* 너와 아케이드: 3D 장면 도구 모음 (three.js r187)
   - 쓰는 게임: marble, archery, keeper, cave, artillery, bubbles, whack, ring. g3d.js 다음에 부르고 3d/<id>.js 안에서 var K = Arcade.G3D.kit(X); 로 씁니다.
   - 그림 파일을 쓰지 않습니다. 무늬는 잡음(noise)과 캔버스로 만들고, 물체는 도형을 합쳐(K.model) 만듭니다.
   - 게임에서 켤 때: G3D.boot('<id>', 상태 함수, { ver: 1, pr: 1.75, soft: true })
   - 하는 일: 하늘·주변 빛(env), 해와 그림자(sun), 묶어 그리기(inst), 입자(puff)와 파편(chunk),
     마지막 화면 다듬기(K.render: 계단 현상 줄이기, 빛 번짐, 색 보정, 번쩍임).
   - 느려지면 g3d.js가 mod.lighter()를 부릅니다. K.lighter를 그대로 넘기면 화면 다듬기와 그림자를 끕니다. */
(function () {
  'use strict';
  var A = window.Arcade;
  if (!A || !A.G3D || A.G3D.kit) return;

  A.G3D.kit = function (X, o) {
    o = o || {};
    var THREE = X.THREE, R = X.renderer, scene = X.scene, MOB = !!A.G3D.mobile, HI = X.level >= 2 && !X.lite;
    var K = { hi: HI, mob: MOB, post: true, time: 0 };
    var TONE = o.tone || THREE.NeutralToneMapping || THREE.ACESFilmicToneMapping;
    R.toneMapping = TONE; R.toneMappingExposure = o.exposure || 1;
    if (o.shadow !== false && X.level >= 1) { R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; }

    /* ---------- 잡음 무늬: R,G 부드러운 구름 / B 능선 / A 점 ---------- */
    K.noise = (function () {
      var N = MOB ? 128 : 256, tab = new Float32Array(65536), seed = 4711, i;
      for (i = 0; i < 65536; i++) { seed = (seed * 16807) % 2147483647; tab[i] = seed / 2147483647; }
      function vn(x, y, p, q) {
        var xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, x1 = (xi + 1) % p, y1 = (yi + 1) % p; xi %= p; yi %= p;
        fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
        var a = tab[(yi * 131 + xi * 17 + q) & 65535], b = tab[(yi * 131 + x1 * 17 + q) & 65535], c = tab[(y1 * 131 + xi * 17 + q) & 65535], d = tab[(y1 * 131 + x1 * 17 + q) & 65535];
        return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
      }
      var dat = new Uint8Array(N * N * 4);
      for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
        var r = 0, g = 0, rd = 0, amp = 0.5, p = 4, k = (y * N + x) * 4;
        for (var c = 0; c < 5; c++) {
          var u = x / N * p, v = y / N * p;
          r += vn(u, v, p, c * 7919) * amp; g += vn(u, v, p, 30011 + c * 6151) * amp;
          rd += (1 - Math.abs(vn(u, v, p, 50021 + c * 4001) * 2 - 1)) * amp; amp *= 0.5; p *= 2;
        }
        dat[k] = r * 255; dat[k + 1] = g * 255; dat[k + 2] = rd * 255; dat[k + 3] = tab[(y * 257 + x) & 65535] * 255;
      }
      K.noiseData = dat; K.noiseN = N;
      var t = new THREE.DataTexture(dat, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
    })();
    /* 잡음 값 읽기 (0~1). ch: 0 구름 1 구름 2 능선 3 점. u,v는 한 바퀴가 1 */
    K.nz = function (u, v, ch) {
      var N = K.noiseN, d = K.noiseData; u = (u % 1 + 1) % 1 * N; v = (v % 1 + 1) % 1 * N;
      var x = Math.floor(u), y = Math.floor(v), fx = u - x, fy = v - y, x1 = (x + 1) % N, y1 = (y + 1) % N; ch = ch || 0;
      return ((d[(y * N + x) * 4 + ch] * (1 - fx) + d[(y * N + x1) * 4 + ch] * fx) * (1 - fy) + (d[(y1 * N + x) * 4 + ch] * (1 - fx) + d[(y1 * N + x1) * 4 + ch] * fx) * fy) / 255;
    };
    /* 점마다 색을 계산해 무늬 만들기. f(u, v, 색배열[0~255]) */
    K.tex = function (w, h, f, rx, ry) {
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      var x = c.getContext('2d'), im = x.createImageData(w, h), d = im.data, out = [0, 0, 0];
      for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) { f(i / w, j / h, out); var k = (j * w + i) * 4; d[k] = out[0]; d[k + 1] = out[1]; d[k + 2] = out[2]; d[k + 3] = 255; }
      x.putImageData(im, 0, 0); return K.wrap(new THREE.CanvasTexture(c), rx, ry, true);
    };
    K.draw = function (w, h, f, rx, ry) { var c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return K.wrap(new THREE.CanvasTexture(c), rx, ry, true); };
    K.wrap = function (t, rx, ry, srgb) {
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      if (rx) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry || rx); }
      t.anisotropy = HI ? 4 : 2; return t;
    };
    /* 두 색 섞기(0~255 배열) */
    K.mix = function (a, b, t, out) { t = t < 0 ? 0 : t > 1 ? 1 : t; out[0] = a[0] + (b[0] - a[0]) * t; out[1] = a[1] + (b[1] - a[1]) * t; out[2] = a[2] + (b[2] - a[2]) * t; return out; };

    /* ---------- 재질 ---------- */
    K.mat = function (hex, p) {
      p = p || {};
      var m = new THREE.MeshStandardMaterial({ color: hex, roughness: p.r == null ? 0.6 : p.r, metalness: p.m || 0 });
      if (p.map) m.map = p.map; if (p.e) { m.emissive.set(p.e); m.emissiveIntensity = p.ei == null ? 1 : p.ei; }
      if (p.v) m.vertexColors = true; if (p.flat) m.flatShading = true; if (p.side) m.side = p.side;
      if (p.o != null) { m.transparent = true; m.opacity = p.o; }
      if (p.env != null) m.envMapIntensity = p.env;
      if (p.bump && !X.lite) { m.bumpMap = p.bump; m.bumpScale = p.bs || 1; }
      return m;
    };
    /* 표면 색을 셰이더로 한 번 더 다듬기. frag는 diffuseColor(선형 색)를, glow는 마지막 빛 outgoingLight를 고칩니다. vW: 세계 좌표, uN: 잡음, uT: 시간 */
    var uT = K.uT = { value: 0 }, uN = { value: K.noise };
    K.patch = function (m, frag, glow, uni, head, vert) { // vert: transformed(점 위치) 고치기
      m.onBeforeCompile = function (s) {
        s.uniforms.uT = uT; s.uniforms.uN = uN; for (var k in (uni || {})) s.uniforms[k] = uni[k];
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (vert || '')).replace('#include <project_vertex>', '#include <project_vertex>\n vec4 wP_ = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n wP_ = instanceMatrix * wP_;\n#endif\n#ifdef USE_BATCHING\n wP_ = batchingMatrix * wP_;\n#endif\n vW = (modelMatrix * wP_).xyz;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform float uT; uniform sampler2D uN;\n' + (head || '')).replace('#include <color_fragment>', '#include <color_fragment>\n' + (frag || '')).replace('#include <opaque_fragment>', (glow || '') + '\n#include <opaque_fragment>');
      };
      m.customProgramCacheKey = function () { return (frag || '') + (glow || '') + (head || '') + (vert || ''); };
      return m;
    };

    /* ---------- 도형 합치기: K.model().add(도형, 색, {p, r, s}).mesh(재질) ---------- */
    var _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
    K.model = function () {
      var parts = [], M = {
        add: function (g, col, t) {
          g = g.index ? g.toNonIndexed() : g.clone(); t = t || {};
          var p = t.p || [0, 0, 0], r = t.r || [0, 0, 0], s = t.s == null ? [1, 1, 1] : typeof t.s === 'number' ? [t.s, t.s, t.s] : t.s;
          _e.set(r[0], r[1], r[2], t.o || 'XYZ'); _q.setFromEuler(_e); _v.set(p[0], p[1], p[2]); _s.set(s[0], s[1], s[2]);
          g.applyMatrix4(_m.compose(_v, _q, _s));
          var n = g.attributes.position.count, a = new Float32Array(n * 3), P = g.attributes.position; _c.set(col == null ? '#ffffff' : col);
          for (var i = 0; i < n; i++) { var k = t.shade ? t.shade(P.getX(i), P.getY(i), P.getZ(i)) : 1; a[i * 3] = _c.r * k; a[i * 3 + 1] = _c.g * k; a[i * 3 + 2] = _c.b * k; }
          g.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(g); return M;
        },
        geo: function () {
          var n = 0, i, k = 0; parts.forEach(function (g) { n += g.attributes.position.count; });
          var P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Float32Array(n * 3);
          for (i = 0; i < parts.length; i++) { var g = parts[i], c = g.attributes.position.count; P.set(g.attributes.position.array, k * 3); N.set(g.attributes.normal.array, k * 3); if (g.attributes.uv) U.set(g.attributes.uv.array, k * 2); C.set(g.attributes.color.array, k * 3); k += c; }
          var G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3)); G.setAttribute('uv', new THREE.BufferAttribute(U, 2)); G.setAttribute('color', new THREE.BufferAttribute(C, 3)); return G;
        },
        mesh: function (mat, cast, rec) { var m = new THREE.Mesh(M.geo(), mat); m.castShadow = cast !== false; m.receiveShadow = rec !== false; return m; }
      };
      return M;
    };
    K.box = function (w, h, d) { return new THREE.BoxGeometry(w, h, d); };
    K.cyl = function (a, b, h, n, open) { return new THREE.CylinderGeometry(a, b, h, n || 16, 1, !!open); };
    K.cone = function (r, h, n) { return new THREE.ConeGeometry(r, h, n || 12); };
    K.ball = function (r, n) { n = n || 16; return new THREE.SphereGeometry(r, n, Math.max(6, Math.round(n * 0.7))); };
    K.rock = function (r, d, k, sd) { // 울퉁불퉁한 바위
      var g = new THREE.IcosahedronGeometry(r, d == null ? 1 : d), P = g.attributes.position; k = k == null ? 0.3 : k; sd = sd || 0;
      for (var i = 0; i < P.count; i++) { var x = P.getX(i), y = P.getY(i), z = P.getZ(i), f = 1 + (K.nz(x / r * 0.21 + sd * 0.37 + y / r * 0.13, z / r * 0.21 + sd * 0.71 - y / r * 0.17) - 0.5) * 2 * k; P.setXYZ(i, x * f, y * f, z * f); }
      g.computeVertexNormals(); return g;
    };
    /* 단면(profile: [[옆, 위], ...])을 길(pts: [{x,y,z}])을 따라 이어 붙인 띠. uv.x 길이 방향, uv.y 단면 방향 */
    K.sweep = function (pts, prof) { // prof의 셋째 값은 색(선택)
      var n = pts.length, m = prof.length, P = new Float32Array(n * m * 3), U = new Float32Array(n * m * 2), C = new Float32Array(n * m * 3), ix = [], i, j, L = 0, pc = prof.map(function (q) { return new THREE.Color(q[2] || '#ffffff'); });
      for (i = 0; i < n; i++) {
        var a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], tx = b.x - a.x, tz = b.z - a.z, l = Math.sqrt(tx * tx + tz * tz) || 1; tx /= l; tz /= l;
        if (i) L += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
        for (j = 0; j < m; j++) { var k = i * m + j; P[k * 3] = pts[i].x - tz * prof[j][0]; P[k * 3 + 1] = (pts[i].y || 0) + prof[j][1]; P[k * 3 + 2] = pts[i].z + tx * prof[j][0]; U[k * 2] = L; U[k * 2 + 1] = j / (m - 1); C[k * 3] = pc[j].r; C[k * 3 + 1] = pc[j].g; C[k * 3 + 2] = pc[j].b; if (i && j) { var p0 = k - m - 1, p1 = k - m, p2 = k - 1; ix.push(p0, p1, p2, p1, k, p2); } }
      }
      var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
    };

    /* ---------- 묶어 그리기 ---------- */
    K.inst = function (g, mat, n, p) {
      p = p || {};
      var m = new THREE.InstancedMesh(g, mat, n); m.frustumCulled = false; m.castShadow = !!p.cast; m.receiveShadow = !!p.rec; m.count = 0;
      if (p.color) { m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); }
      (p.to || scene).add(m); var c = 0;
      m.begin = function () { c = 0; };
      m.put = function (x, y, z, sx, sy, sz, rx, ry, rz, col) { if (c >= n) return; _e.set(rx || 0, ry || 0, rz || 0, p.o || 'XYZ'); _q.setFromEuler(_e); _v.set(x, y, z); _s.set(sx, sy == null ? sx : sy, sz == null ? sx : sz); m.setMatrixAt(c, _m.compose(_v, _q, _s)); if (col != null && p.color) { if (col.isColor) m.setColorAt(c, col); else m.setColorAt(c, _c.set(col)); } c++; };
      m.putQ = function (x, y, z, s, q, col) { if (c >= n) return; _v.set(x, y, z); _s.set(s, s, s); m.setMatrixAt(c, _m.compose(_v, q, _s)); if (col != null && p.color) m.setColorAt(c, col.isColor ? col : _c.set(col)); c++; };
      m.end = function () { m.count = c; m.visible = c > 0; m.instanceMatrix.needsUpdate = true; if (p.color) m.instanceColor.needsUpdate = true; };
      return m;
    };

    /* ---------- 하늘과 주변 빛 ---------- */
    var SKYV = 'varying vec3 vD; void main(){ vD = (modelMatrix * vec4(position, 0.)).xyz; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(vD * 100., 1.); gl_Position = p.xyww; }';
    var SKYF = ['uniform vec3 uTop, uMid, uLow, uSun, uSC, uCC; uniform float uT, uCl, uSz; uniform sampler2D uN; varying vec3 vD;',
      'void main(){ vec3 d = normalize(vD); float h = d.y; vec3 c = mix(uMid, uTop, pow(clamp(h, 0., 1.), .55)); c = mix(c, uLow, smoothstep(.02, -.25, h));',
      ' float s = max(dot(d, uSun), 0.); c += uSC * (pow(s, 6.) * .22 + pow(s, 60.) * .35 + smoothstep(uSz, uSz + .0006, s) * 6.);',
      ' if (uCl > 0. && h > .0) { vec2 p = d.xz / (h + .16) * .10; float n = texture2D(uN, p + uT * .0012).r * .62 + texture2D(uN, p * 2.7 - uT * .002).g * .38; float a = smoothstep(.56 - uCl * .2, .78 - uCl * .1, n) * smoothstep(.0, .16, h); float l = texture2D(uN, p + uSun.xz * .02 + uT * .0012).r; c = mix(c, mix(uCC * .72, uCC * 1.12, smoothstep(.7, .4, l)), a * .92); }',
      ' gl_FragColor = vec4(c, 1.);', ' #include <tonemapping_fragment>', ' #include <colorspace_fragment>', '}'].join('\n');
    function col(h) { return new THREE.Color(h); }
    K.sky = function (p) {
      var u = { uTop: { value: col(p.top) }, uMid: { value: col(p.mid) }, uLow: { value: col(p.low || p.mid) }, uSun: { value: new THREE.Vector3().fromArray(p.sun || [0.4, 0.5, -0.7]).normalize() }, uSC: { value: col(p.sunColor || '#fff2d0') }, uCC: { value: col(p.cloud || '#ffffff') }, uCl: { value: p.clouds == null ? 0.5 : p.clouds }, uSz: { value: p.sunSize || 0.9992 }, uT: uT, uN: uN };
      var m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.ShaderMaterial({ uniforms: u, vertexShader: SKYV, fragmentShader: SKYF, side: THREE.BackSide, depthWrite: false }));
      m.frustumCulled = false; m.renderOrder = -50; scene.add(m); K.skyU = u; return m;
    };
    /* 주변 빛: 위·지평선·바닥 색과 밝은 판(창문처럼 비치는 빛)으로 만든 반사 그림 */
    K.env = function (p) {
      var es = new THREE.Scene(), u = { a: { value: col(p.top) }, b: { value: col(p.mid) }, c: { value: col(p.low) }, k: { value: p.k == null ? 1 : p.k } };
      var dome = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, toneMapped: false, vertexShader: 'varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 a, b, c; uniform float k; varying vec3 v; void main(){ float h = normalize(v).y; gl_FragColor = vec4((h > 0. ? mix(b, a, pow(h, .6)) : mix(b, c, pow(-h, .4))) * k, 1.); }' }));
      es.add(dome); var junk = [dome];
      (p.lights || []).forEach(function (l) { // [x, y, z, 가로, 세로, 색, 세기]
        var mm = new THREE.MeshBasicMaterial({ color: col(l[5] || '#ffffff').multiplyScalar(l[6] || 6), side: THREE.DoubleSide, toneMapped: false }), m = new THREE.Mesh(new THREE.PlaneGeometry(l[3], l[4]), mm); m.position.set(l[0], l[1], l[2]); m.lookAt(0, 0, 0); es.add(m); junk.push(m);
      });
      var pm = new THREE.PMREMGenerator(R), t = pm.fromScene(es, p.blur || 0.02, 0.1, 100); scene.environment = t.texture; pm.dispose();
      if (scene.environmentIntensity != null) scene.environmentIntensity = p.i == null ? 1 : p.i;
      junk.forEach(function (m) { m.geometry.dispose(); m.material.dispose(); });
      return t.texture;
    };
    var suns = [];
    K.sun = function (p) { // dir: 빛이 오는 쪽, at: 비추는 가운데, r: 그림자 넓이
      var l = new THREE.DirectionalLight(p.color || '#fff4e0', p.i == null ? 3 : p.i), a = p.at || [0, 0, 0], d = new THREE.Vector3().fromArray(p.dir).normalize().multiplyScalar(p.d || p.r * 2.5);
      l.position.set(a[0] + d.x, a[1] + d.y, a[2] + d.z); l.target.position.set(a[0], a[1], a[2]); scene.add(l, l.target);
      if (R.shadowMap.enabled) {
        l.castShadow = true; var c = l.shadow.camera, r = p.r; c.left = -r; c.right = r; c.top = p.rt || r; c.bottom = -(p.rt || r); c.near = 1; c.far = (p.d || r * 2.5) + r * 2; c.updateProjectionMatrix();
        l.shadow.mapSize.set(HI ? 2048 : 1024, HI ? 2048 : 1024); l.shadow.bias = p.bias == null ? -0.0006 : p.bias; l.shadow.normalBias = p.nb == null ? r * 0.003 : p.nb; l.shadow.radius = p.soft || 2.5; if (l.shadow.intensity != null) l.shadow.intensity = p.dark == null ? 0.85 : p.dark;
      }
      suns.push(l); return l;
    };
    K.fill = function (a, b, i) { var h = new THREE.HemisphereLight(a, b, i); scene.add(h); return h; };

    /* ---------- 입자: 연기·불꽃·고리·반짝임을 한 번에 그림 ----------
       puff({x,y,z, vx,vy,vz, s 시작 크기, e 끝 크기, t 수명, c 색, a 진하기, add 빛(1)~연기(0), k 모양 0 부드러운 점 1 연기 2 고리 3 별빛 4 물방울, g 중력, d 저항, w 기다림}) */
    var PN = o.puffs || (MOB ? 260 : 520), ps = [], pg = new THREE.InstancedBufferGeometry(); (function () { var pl = new THREE.PlaneGeometry(1, 1); pg.index = pl.index; pg.attributes.position = pl.attributes.position; })();
    var iA = new THREE.InstancedBufferAttribute(new Float32Array(PN * 4), 4), iB = new THREE.InstancedBufferAttribute(new Float32Array(PN * 4), 4), iC = new THREE.InstancedBufferAttribute(new Float32Array(PN * 4), 4);
    [iA, iB, iC].forEach(function (a) { a.setUsage(THREE.DynamicDrawUsage); }); pg.setAttribute('iA', iA); pg.setAttribute('iB', iB); pg.setAttribute('iC', iC); pg.instanceCount = 0;
    var pm = new THREE.Mesh(pg, new THREE.ShaderMaterial({ uniforms: { uN: uN }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation,
      vertexShader: 'attribute vec4 iA; attribute vec4 iB; attribute vec4 iC; varying vec2 vQ; varying vec4 vC; varying vec4 vB; void main(){ vQ = position.xy * 2.; vC = iC; vB = iB; float c = cos(iB.z), s = sin(iB.z); vec4 m = viewMatrix * vec4(iA.xyz, 1.); m.xy += mat2(c, s, -s, c) * position.xy * iA.w; gl_Position = projectionMatrix * m; }',
      fragmentShader: ['uniform sampler2D uN; varying vec2 vQ; varying vec4 vC; varying vec4 vB;',
        'void main(){ float r = length(vQ), k = vB.y, a = 0.; if (r > 1.) discard; vec3 c = vC.rgb;',
        ' if (k < .5) a = pow(1. - r, 1.8);',
        ' else if (k < 1.5) { float n = texture2D(uN, vQ * .22 + vB.w).r, m = texture2D(uN, vQ * .5 + vB.w * 1.7).g; a = smoothstep(.95, .25, r + (n - .5) * 1.1) * (.55 + .6 * m); c *= .72 + .5 * smoothstep(-.8, .8, vQ.y + (m - .5) * 2.); }',
        ' else if (k < 2.5) a = exp(-pow((r - .82) / .09, 2.)) + .25 * smoothstep(.4, .82, r) * step(r, .82);',
        ' else if (k < 3.5) { vec2 q = abs(vQ); a = pow(max(0., 1. - q.x), 3.) * exp(-q.y * 14.) + pow(max(0., 1. - q.y), 3.) * exp(-q.x * 14.) + exp(-r * r * 22.); }',
        ' else { a = smoothstep(1., .86, r) * (.35 + .65 * smoothstep(.2, 1., r)); c += smoothstep(.34, .1, length(vQ - vec2(-.35, .4))) * 1.5; }',
        ' a *= vC.a; gl_FragColor = vec4(c * a, a * (1. - vB.x)); ', ' #include <tonemapping_fragment>', ' #include <colorspace_fragment>', '}'].join('\n') }));
    pm.frustumCulled = false; pm.renderOrder = 60; scene.add(pm); K.puffMesh = pm;
    K.puff = function (p) { if (ps.length >= PN) ps.splice(0, 1); p.n = 0; p.r = p.r == null ? Math.random() * 6.28 : p.r; p.sd = Math.random(); p.c = p.c && p.c.isColor ? p.c : new THREE.Color(p.c || '#ffffff'); if (p.m) p.c = p.c.clone().multiplyScalar(p.m); ps.push(p); return p; };
    K.burst = function (n, f) { if (MOB) n = Math.ceil(n * 0.7); for (var i = 0; i < n; i++) K.puff(f(i, n)); };
    function drawPuffs(dt) {
      var n = 0;
      for (var i = ps.length - 1; i >= 0; i--) {
        var p = ps[i]; if (p.w > 0) { p.w -= dt; continue; }
        p.n += dt; if (p.n >= p.t) { ps.splice(i, 1); continue; }
        var f = Math.exp(-(p.d || 0) * dt); p.vx = (p.vx || 0) * f; p.vy = ((p.vy || 0) - (p.g || 0) * dt) * f; p.vz = (p.vz || 0) * f; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.rv) p.r += p.rv * dt;
      }
      for (i = 0; i < ps.length; i++) {
        p = ps[i]; if (p.w > 0) continue; var u = p.n / p.t, k = p.k || 0, sz = p.s + ((p.e == null ? p.s : p.e) - p.s) * (1 - (1 - u) * (1 - u)), al = (p.a == null ? 1 : p.a) * (p.hold ? Math.min(1, (1 - u) * 4) : (1 - u)) * Math.min(1, p.n * (p.fi || 60));
        iA.setXYZW(n, p.x, p.y, p.z, sz); iB.setXYZW(n, p.add == null ? 1 : p.add, k, k === 0 || k === 2 || k === 4 ? 0 : p.r, p.sd); iC.setXYZW(n, p.c.r, p.c.g, p.c.b, al); n++;
      }
      pg.instanceCount = n; pm.visible = n > 0; if (n) { iA.needsUpdate = iB.needsUpdate = iC.needsUpdate = true; }
    }

    /* ---------- 파편: 돌·나무·종이 조각이 튀고 바닥에서 구름 ---------- */
    var CN = o.chunks || (MOB ? 90 : 180), cs = [], cm = null;
    K.chunkGeo = null; K.chunkMat = null; K.floorY = 0;
    K.chunk = function (p) { if (cs.length >= CN) cs.splice(0, 1); p.n = 0; p.t = p.t || 1.2; p.rx = Math.random() * 6; p.ry = Math.random() * 6; p.wx = (Math.random() - 0.5) * 18; p.wy = (Math.random() - 0.5) * 18; p.c = new THREE.Color(p.c || '#ffffff'); cs.push(p); return p; };
    function drawChunks(dt) {
      if (!cm) { if (!cs.length && !K.warming) return; cm = K.inst(K.chunkGeo || new THREE.TetrahedronGeometry(1), K.chunkMat || new THREE.MeshStandardMaterial({ roughness: 0.6, flatShading: true }), CN, { color: true, cast: !MOB }); }
      cm.begin();
      for (var i = cs.length - 1; i >= 0; i--) {
        var p = cs[i]; p.n += dt; if (p.n >= p.t) { cs.splice(i, 1); continue; }
        p.vy -= (p.g == null ? 900 : p.g) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += (p.vz || 0) * dt; p.rx += p.wx * dt; p.ry += p.wy * dt;
        var fy = p.fy == null ? K.floorY : p.fy; if (p.y < fy + p.s && p.vy < 0) { p.y = fy + p.s; p.vy *= -(p.b == null ? 0.38 : p.b); p.vx *= 0.7; p.vz = (p.vz || 0) * 0.7; p.wx *= 0.6; p.wy *= 0.6; }
        var k = Math.min(1, (p.t - p.n) * 4) * p.s; cm.put(p.x, p.y, p.z, k, k * (p.fl || 1), k, p.rx, p.ry, 0, p.c);
      }
      cm.end();
    }
    K.clearFx = function () { ps.length = 0; cs.length = 0; };

    /* ---------- 마지막 화면 다듬기 ---------- */
    var P = null, G = K.grade = { bloom: 0.5, th: 0.9, vig: 0.28, sat: 1.08, con: 1.04, fade: 1, flash: 0, fr: 1, fg: 1, fb: 1, punch: 0, tint: [1, 1, 1] };
    function mk() {
      var hf = R.extensions.has('EXT_color_buffer_float') || R.extensions.has('EXT_color_buffer_half_float'), ty = hf ? THREE.HalfFloatType : THREE.UnsignedByteType;
      function rt() { return new THREE.WebGLRenderTarget(4, 4, { type: ty, depthBuffer: false }); }
      var vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
      function mat(u, f, tm) { return new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: !!tm }); }
      var q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(); q.frustumCulled = false; qs.add(q);
      return { main: new THREE.WebGLRenderTarget(4, 4, { type: ty, samples: 4 }), a: rt(), a2: rt(), b: rt(), b2: rt(), q: q, qs: qs, qc: new THREE.Camera(), w: 0, h: 0,
        down: mat({ t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 0 } }, 'uniform sampler2D t; uniform vec2 px; uniform float th; varying vec2 vUv; void main(){ vec3 c = (texture2D(t, vUv - px).rgb + texture2D(t, vUv + px * vec2(1., -1.)).rgb + texture2D(t, vUv + px * vec2(-1., 1.)).rgb + texture2D(t, vUv + px).rgb) * .25; c = min(c, vec3(8.)); float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(th, th + .6, l + .0001), 1.); }'),
        blur: mat({ t: { value: null }, d: { value: new THREE.Vector2() } }, 'uniform sampler2D t; uniform vec2 d; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb * .227; c += (texture2D(t, vUv + d * 1.385).rgb + texture2D(t, vUv - d * 1.385).rgb) * .316; c += (texture2D(t, vUv + d * 3.231).rgb + texture2D(t, vUv - d * 3.231).rgb) * .0703; gl_FragColor = vec4(c, 1.); }'),
        out: mat({ t: { value: null }, a: { value: null }, b: { value: null }, g: { value: new THREE.Vector4() }, g2: { value: new THREE.Vector4() }, fc: { value: new THREE.Vector4() }, ti: { value: new THREE.Vector3(1, 1, 1) } }, ['uniform sampler2D t, a, b; uniform vec4 g, g2, fc; uniform vec3 ti; varying vec2 vUv;',
          'void main(){ vec2 e = vUv - .5; vec3 c; if (g2.y > .001) { vec2 k = e * dot(e, e) * g2.y; c = vec3(texture2D(t, vUv - k).r, texture2D(t, vUv).g, texture2D(t, vUv + k).b); } else c = texture2D(t, vUv).rgb;',
          ' c += texture2D(a, vUv).rgb * g.x * .5 + texture2D(b, vUv).rgb * g.x * .6; c *= ti;',
          ' float l = dot(c, vec3(.25, .6, .15)); c = max(mix(vec3(l), c, g.z), 0.); c = pow(c / .18, vec3(g.w)) * .18;',
          ' c *= 1. - g.y * smoothstep(.18, .62, dot(e, e) * 1.6); c = mix(c, fc.rgb, fc.a) * g2.x; gl_FragColor = vec4(c, 1.);',
          ' #include <tonemapping_fragment>', ' #include <colorspace_fragment>', '}'].join('\n'), true) };
    }
    var _sz = new THREE.Vector2();
    K.render = function (cam) {
      if (!K.post) { R.setRenderTarget(null); R.render(scene, cam); return; }
      if (!P) P = mk(); var p = P; R.getDrawingBufferSize(_sz);
      if (p.w !== _sz.x || p.h !== _sz.y) { p.w = _sz.x; p.h = _sz.y; p.main.setSize(p.w, p.h); var aw = Math.max(8, p.w >> 2), ah = Math.max(8, p.h >> 2), bw = Math.max(4, p.w >> 4), bh = Math.max(4, p.h >> 4); p.a.setSize(aw, ah); p.a2.setSize(aw, ah); p.b.setSize(bw, bh); p.b2.setSize(bw, bh); }
      function pass(m, d) { p.q.material = m; R.setRenderTarget(d); R.render(p.qs, p.qc); }
      function blur(x, y) { var u = p.blur.uniforms; u.t.value = x.texture; u.d.value.set(1 / x.width, 0); pass(p.blur, y); u.t.value = y.texture; u.d.value.set(0, 1 / x.height); pass(p.blur, x); }
      R.setRenderTarget(p.main); R.render(scene, cam);
      var sm = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false;
      var d = p.down.uniforms; d.t.value = p.main.texture; d.px.value.set(1 / p.w, 1 / p.h); d.th.value = G.th; pass(p.down, p.a); blur(p.a, p.a2);
      d.t.value = p.a.texture; d.px.value.set(1 / p.a.width, 1 / p.a.height); d.th.value = 0; pass(p.down, p.b); blur(p.b, p.b2);
      var u = p.out.uniforms; u.t.value = p.main.texture; u.a.value = p.a.texture; u.b.value = p.b.texture; u.g.value.set(G.bloom, G.vig, G.sat, G.con); u.g2.value.set(G.fade, G.punch, 0, 0); u.fc.value.set(G.fr, G.fg, G.fb, G.flash); u.ti.value.set(G.tint[0], G.tint[1], G.tint[2]); pass(p.out, null);
      R.shadowMap.autoUpdate = sm;
    };
    K.flash = function (hex, a) { var c = col(hex); G.fr = c.r; G.fg = c.g; G.fb = c.b; G.flash = Math.max(G.flash, a); };
    K.punch = function (v) { G.punch = Math.max(G.punch, v * 0.4); };
    /* 매 프레임: 시간, 입자, 화면 효과 줄이기 */
    K.step = function (dt) { K.time += dt; uT.value = K.time; drawPuffs(dt); drawChunks(dt); G.flash = Math.max(0, G.flash - dt * 2.6 * Math.max(0.25, G.flash)); if (G.flash < 0.01) G.flash = 0; G.punch *= Math.exp(-dt * 6); if (G.punch < 0.002) G.punch = 0; };
    K.lighter = function () {
      if (K.post) { K.post = false; if (P) { P.main.dispose(); P.a.dispose(); P.a2.dispose(); P.b.dispose(); P.b2.dispose(); P = null; } return; }
      suns.forEach(function (l) { l.castShadow = false; });
    };
    /* 시작 전에 나중에 나올 물체까지 한 번 그려 두기. show(true/false)로 숨은 물체를 잠깐 보이게 합니다 */
    K.warm = function (cam, show) {
      return function (r, done) {
        K.warming = true; if (show) show(true);
        K.puff({ x: 0, y: 0, z: 0, s: 1, t: 0.01 }); K.step(0); K.warming = false;
        var hid = []; scene.traverse(function (m) { if (!m.visible) { hid.push(m); m.visible = true; } if (m.isInstancedMesh && !m.count) { m.count = 1; hid.push(m); } });
        if (typeof cam === 'function') cam = cam(); K.render(cam); K.post = false; R.compile(scene, cam); K.post = true;
        hid.forEach(function (m) { if (m.isInstancedMesh) m.count = 0; m.visible = false; });
        if (show) show(false); K.clearFx(); done();
      };
    };
    /* 비스듬한 카메라: 논리 좌표(바닥 y=0) ↔ 화면 */
    var _p = new THREE.Vector3(), _d = new THREE.Vector3();
    K.toScreen = function (x, y, z, cam, out) { _p.set(x, y, z).project(cam); out = out || {}; out.x = (_p.x + 1) / 2 * X.S.W; out.y = (1 - _p.y) / 2 * X.S.H; out.z = _p.z; return out; };
    K.toFloor = function (sx, sy, y, cam, out) { _p.set(sx / X.S.W * 2 - 1, 1 - sy / X.S.H * 2, 0.5).unproject(cam); _d.copy(_p).sub(cam.position); var k = (y - cam.position.y) / (_d.y || -1e-6); out = out || {}; out.x = cam.position.x + _d.x * k; out.z = cam.position.z + _d.z * k; return out; };
    return K;
  };
})();
