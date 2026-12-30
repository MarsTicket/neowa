/* 너와 아케이드: 퍼즐·보드·두뇌 게임 3D 공통 도구 (2026-12-30)
   별도 파일이라 이 도구를 쓰는 게임에서만 불러옵니다. 게임 코드에서 A.table3D(...)로 켭니다(맨 아래).
   - 책상 위의 판을 내려다보는 장면입니다. 월드 좌표: x = 논리 x, y = -논리 y, z = 화면 앞쪽(+). 판의 바닥은 z = 0.
     z = 0 위의 자리는 2D 좌표와 정확히 같으므로 누르는 자리가 어긋나지 않습니다.
   - K = Arcade.TableKit(X, { 빛 설정 }) 을 만들고, K.pool(도형, 재질, 최대 수)로 물체를 묶어 그립니다.
     매 프레임 p.add(x, y, z, 옵션)을 부르면 K가 모아서 한 번에 그립니다. 부르지 않은 물체는 사라집니다.
   - 색: 밝은 곳만 부드럽게 눌러 주는 톤을 써서, 색을 맞히는 게임도 정한 색이 거의 그대로 나옵니다.
   - 그림자는 물체가 움직인 프레임에만 다시 그립니다(휴대폰에서도 켬). 느려지면 g3d.js가 끕니다. */
(function () {
  'use strict';
  var A = window.Arcade;
  if (!A || A.TableKit) return;
  var sc = document.currentScript, BASE = sc ? sc.src.replace(/tablekit\.js.*$/, '') : '../assets/arcade/3d/';

  A.TableKit = function (X, o) {
    o = o || {};
    var T = X.THREE, scene = X.scene, R = X.renderer, S = X.S, lite = !!X.lite, K = { X: X, T: T, lite: lite, time: 0 };
    var pools = [], layouts = [];

    /* ---------- 화면: 색 톤, 해상도, 그림자 ---------- */
    T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',
      'vec3 CustomToneMapping( vec3 color ) { color *= toneMappingExposure; float p = max( color.r, max( color.g, color.b ) ); if ( p < 0.8 ) return color; float q = 1.0 - 0.04 / ( p - 0.6 ); return mix( color * ( q / p ), vec3( q ), 1.0 - 1.0 / ( 0.18 * ( p - q ) + 1.0 ) ); }');
    R.toneMapping = T.CustomToneMapping; R.toneMappingExposure = o.exposure || 1;
    var shadowOn = o.shadow !== false && !!X.soft, shadowDirty = true, sum = 0, lastSum = -1;
    if (shadowOn) R.shadowMap.autoUpdate = false;
    K.dirty = function () { shadowDirty = true; };

    /* ---------- 카메라: 눈을 판 아래쪽에 두어 물체의 앞면과 두께가 보이게 ---------- */
    var eye = o.eye || [0.5, 1.02, 1.25], cam = X.planeCam(0, 0, 1000), kick = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }, look = { x: 0, y: 0, tx: 0, ty: 0 };
    K.cam = cam; K.eye = eye; X.camera = cam;
    // 카메라 밀기: 큰 순간에 시점이 살짝 밀렸다가 돌아옴 (판의 좌표는 그대로)
    K.kick = function (x, y, z) { kick.vx += x || 0; kick.vy += y || 0; kick.vz += z || 0; };
    window.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { look.tx = (e.clientX / window.innerWidth - 0.5) * 2; look.ty = (e.clientY / window.innerHeight - 0.5) * 2; } });
    function moveCam(dt, sh) {
      var h = Math.min(0.033, dt), k = ['x', 'y', 'z'], i;
      for (i = 0; i < 3; i++) { var v = 'v' + k[i]; kick[v] += (-kick[k[i]] * 120 - kick[v] * 13) * h; kick[k[i]] += kick[v] * h; }
      look.x += (look.tx - look.x) * Math.min(1, dt * 3); look.y += (look.ty - look.y) * Math.min(1, dt * 3);
      var W = S.W, H = S.H, sway = o.sway == null ? 1 : o.sway, D = Math.max(W, H * 0.8) * eye[2];
      cam.setEye(W * eye[0] + (Math.sin(K.time * 0.31) * 22 + look.x * 60) * sway + kick.x, H * eye[1] + (Math.cos(K.time * 0.23) * 16 + look.y * 34) * sway + kick.y, D + kick.z);
      cam.fitPlane(W, H, sh ? sh[0] : 0, sh ? sh[1] : 0);
    }
    var pv = new T.Vector3();
    // 3D 점 → 2D 캔버스 자리 (글자를 물체 윗면에 얹을 때)
    K.at = function (x, y, z) { pv.set(x, -y, z || 0).project(cam); return { x: (pv.x + 1) / 2 * S.W, y: (1 - pv.y) / 2 * S.H }; };

    /* ---------- 빛 ---------- */
    var hemi = new T.HemisphereLight(o.sky || 0xffffff, o.ground || 0x8a7a68, o.hemi == null ? 1.35 : o.hemi); scene.add(hemi);
    hemi.position.set(0, 0.35, 1); // 하늘은 화면 앞쪽
    var sun = new T.DirectionalLight(o.key || 0xfff2dc, o.keyI == null ? 2.3 : o.keyI), dir = o.dir || [-0.55, 0.75, 1.25];
    scene.add(sun, sun.target); K.sun = sun; K.hemi = hemi;
    if (shadowOn) {
      sun.castShadow = true; sun.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 1.1; sun.shadow.radius = lite ? 2 : 3;
      if (sun.shadow.intensity != null) sun.shadow.intensity = o.shadowI == null ? 0.78 : o.shadowI;
    }
    function fitLight() {
      var W = S.W, H = S.H, m = Math.max(W, H) * 0.62, l = Math.sqrt(dir[0] * dir[0] + dir[1] * dir[1] + dir[2] * dir[2]), d = 1400;
      sun.target.position.set(W / 2, -H / 2, 0); sun.position.set(W / 2 + dir[0] / l * d, -H / 2 + dir[1] / l * d, dir[2] / l * d);
      if (shadowOn) { var c = sun.shadow.camera; c.left = -m; c.right = m; c.top = m; c.bottom = -m; c.near = 400; c.far = 2400; c.updateProjectionMatrix(); }
      shadowDirty = true;
    }
    // 반사용 환경: 위 하늘색, 아래 바닥색, 창문 같은 밝은 면 두 개
    K.env = (function () {
      var es = new T.Scene(), g = new T.SphereGeometry(50, 24, 16), p = g.attributes.position, cs = new Float32Array(p.count * 3), a = new T.Color(o.envTop || o.sky || '#ffffff'), b = new T.Color(o.envLow || o.ground || '#8a7a68'), c = new T.Color();
      for (var i = 0; i < p.count; i++) { c.copy(b).lerp(a, A.clamp(p.getZ(i) / 70 + 0.5, 0, 1)); cs[i * 3] = c.r * 0.8; cs[i * 3 + 1] = c.g * 0.8; cs[i * 3 + 2] = c.b * 0.8; }
      g.setAttribute('color', new T.BufferAttribute(cs, 3));
      es.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
      [[-18, 22, 26, 16, 10, 5], [24, 6, 24, 6, 16, 2.2]].forEach(function (q) { var m = new T.Mesh(new T.PlaneGeometry(q[3], q[4]), new T.MeshBasicMaterial({ color: new T.Color(o.key || '#fff2dc').multiplyScalar(q[5]), side: T.DoubleSide })); m.position.set(q[0], q[1], q[2]); m.lookAt(0, 0, 0); es.add(m); });
      var pm = new T.PMREMGenerator(R), t = pm.fromScene(es, 0.04).texture; pm.dispose(); return t;
    })();

    /* ---------- 잡음과 무늬 ---------- */
    var rnd = new Float32Array(4096), sd = 9973, i0; for (i0 = 0; i0 < 4096; i0++) { sd = (sd * 16807) % 2147483647; rnd[i0] = sd / 2147483647; }
    K.rnd = function (n) { return rnd[((n * 7919 + 13) >>> 0) & 4095]; };
    function vn(x, y, px, py, s) {
      var xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, x1 = (xi + 1) % px, y1 = (yi + 1) % py; xi %= px; yi %= py;
      fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
      var a = rnd[(yi * 157 + xi * 31 + s) & 4095], b = rnd[(yi * 157 + x1 * 31 + s) & 4095], c = rnd[(y1 * 157 + xi * 31 + s) & 4095], d = rnd[(y1 * 157 + x1 * 31 + s) & 4095];
      return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
    }
    // u, v는 0~1. px, py는 반복 칸 수(정수). oct 겹
    function fbm(u, v, px, py, oct, s) { var r = 0, amp = 0.5, t = 0; for (var i = 0; i < oct; i++) { r += vn(u * px, v * py, px, py, s + i * 101) * amp; t += amp; amp *= 0.5; px *= 2; py *= 2; } return r / t; }
    K.fbm = fbm;
    function rgb(h) { var n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
    K.rgb = rgb;
    function mix3(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
    function tex(c, srgb, rx, ry) { var t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; if (rx) t.repeat.set(rx, ry || rx); t.anisotropy = lite ? 2 : 6; return t; }
    /* 점마다 색과 높이를 정하는 무늬. f(u, v) → [r, g, b, 높이 0~1]. map과 bumpMap을 돌려줌 */
    K.paint = function (n, f, rep) {
      n = lite ? Math.min(n, 256) : n;
      var c = document.createElement('canvas'), h = document.createElement('canvas'); c.width = c.height = h.width = h.height = n;
      var x = c.getContext('2d'), y = h.getContext('2d'), d = x.createImageData(n, n), e = y.createImageData(n, n), k = 0;
      for (var j = 0; j < n; j++) for (var i = 0; i < n; i++, k += 4) { var q = f(i / n, j / n); d.data[k] = q[0]; d.data[k + 1] = q[1]; d.data[k + 2] = q[2]; d.data[k + 3] = 255; e.data[k] = e.data[k + 1] = e.data[k + 2] = q[3] * 255; e.data[k + 3] = 255; }
      x.putImageData(d, 0, 0); y.putImageData(e, 0, 0);
      rep = rep || [1, 1];
      return { map: tex(c, true, rep[0], rep[1]), bumpMap: tex(h, false, rep[0], rep[1]) };
    };
    K.surf = {
      // 나무: 결은 가로(u) 방향. planks > 0 이면 널빤지로 나눔
      wood: function (q) {
        var a = rgb(q.a || '#c99a63'), b = rgb(q.b || '#8a5a30'), pl = q.planks || 0, fr = q.rings || 7, gap = rgb(q.gap || '#2c190c'), s0 = q.seed || 0;
        return K.paint(q.size || 512, function (u, v) {
          var p = pl ? Math.floor(v * pl) : 0, s = s0 + p * 53, uu = (u + rnd[p * 17 + 5]) % 1, w = fbm(uu, v, 2, 4, 3, s), g = fbm(uu, v, 4, 48, 3, s + 7), r = 0.5 + 0.5 * Math.sin((v * fr + w * 3.2) * 6.283), por = vn(uu * 24, v * 256, 24, 256, s + 3);
          var t = A.clamp(r * 0.42 + g * 0.55 - 0.1 + (por > 0.8 ? 0.22 : 0), 0, 1), c = mix3(a, b, t), l = 1, h = 0.75 - t * 0.35;
          if (pl) { l = 0.9 + rnd[p * 29 + 11 + s0] * 0.18; var e = Math.min(v * pl - p, p + 1 - v * pl) * 40; if (e < 1) { c = mix3(gap, c, e); h *= e; } }
          return [c[0] * l, c[1] * l, c[2] * l, h];
        }, q.rep);
      },
      // 천: 씨실과 날실
      cloth: function (q) {
        var a = rgb(q.a || '#e8dcc4'), b = rgb(q.b || '#bda988'), n = q.threads || 64;
        return K.paint(q.size || 512, function (u, v) {
          var x = u * n, y = v * n, wx = Math.abs(Math.sin(x * 3.1416)), wy = Math.abs(Math.sin(y * 3.1416)), over = (Math.floor(x) + Math.floor(y)) % 2, h = over ? wx * (0.6 + 0.4 * wy) : wy * (0.6 + 0.4 * wx);
          var f = fbm(u, v, 6, 6, 3, 40), t = A.clamp(0.75 - h * 0.6 + (f - 0.5) * 0.7 + (vn(u * n, v * 8, n, 8, 9) - 0.5) * 0.25, 0, 1), c = mix3(a, b, t); return [c[0], c[1], c[2], h];
        }, q.rep);
      },
      // 펠트: 짧은 털
      felt: function (q) {
        var a = rgb(q.a || '#2f7a4f'), b = rgb(q.b || '#1d5236');
        return K.paint(q.size || 512, function (u, v) { var f = fbm(u, v, 5, 5, 4, 60), n = vn(u * 200, v * 200, 200, 200, 8), m = vn(u * 90, v * 160, 90, 160, 18), t = A.clamp(f * 0.7 + n * 0.3 + m * 0.25 - 0.12, 0, 1), c = mix3(a, b, t); return [c[0], c[1], c[2], n * 0.6 + m * 0.4]; }, q.rep);
      },
      // 돌: 얼룩과 결. vein 색을 주면 대리석 줄
      stone: function (q) {
        var a = rgb(q.a || '#b9b4aa'), b = rgb(q.b || '#8b867c'), ve = q.vein ? rgb(q.vein) : null, sp = q.speck == null ? 0.25 : q.speck;
        return K.paint(q.size || 512, function (u, v) {
          var f = fbm(u, v, 4, 4, 5, 77), g = vn(u * 128, v * 128, 128, 128, 3), t = A.clamp((f - 0.3) * 1.7, 0, 1), c = mix3(a, b, t), h = 0.6 - f * 0.4 + g * 0.2;
          if (ve) { var w = fbm(u, v, 3, 3, 4, 200), l = Math.abs(Math.sin((u * 2 + v * 1 + w * 2.4) * 6.283)); l = Math.pow(1 - l, 9) * (0.35 + f); c = mix3(c, ve, A.clamp(l, 0, 0.85)); }
          var k = 1 + (g - 0.5) * sp; return [c[0] * k, c[1] * k, c[2] * k, h];
        }, q.rep);
      },
      // 종이·벽: 거의 고른 면에 옅은 얼룩
      paper: function (q) {
        var a = rgb(q.a || '#f3ead6'), b = rgb(q.b || '#dccfb2');
        return K.paint(q.size || 512, function (u, v) { var f = fbm(u, v, 4, 4, 4, 300), n = vn(u * 256, v * 256, 256, 256, 5), fi = vn(u * 20, v * 180, 20, 180, 12) > 0.86 ? 0.12 : 0, t = A.clamp((f - 0.35) * 1.3 + (n - 0.5) * 0.25 + fi, 0, 1), c = mix3(a, b, t); return [c[0], c[1], c[2], n * 0.7 + 0.3 * f]; }, q.rep);
      },
      // 닳은 금속: 가로 결
      metal: function (q) {
        var a = rgb(q.a || '#c9ccd2'), b = rgb(q.b || '#9a9ea8');
        return K.paint(q.size || 256, function (u, v) { var n = fbm(u, v, 3, 120, 2, 21), f = fbm(u, v, 5, 5, 4, 90), t = A.clamp(n * 0.6 + f * 0.7 - 0.3, 0, 1), c = mix3(a, b, t); return [c[0], c[1], c[2], n]; }, q.rep);
      },
      // 풀밭
      grass: function (q) {
        var a = rgb(q.a || '#7fb45a'), b = rgb(q.b || '#4d8a3c');
        return K.paint(q.size || 512, function (u, v) { var f = fbm(u, v, 4, 4, 4, 120), n = vn(u * 110, v * 60, 110, 60, 4), m = vn(u * 220, v * 110, 220, 110, 14), t = A.clamp(f * 0.8 + n * 0.45 + m * 0.3 - 0.4, 0, 1), c = mix3(a, b, t); return [c[0], c[1], c[2], n * 0.5 + m * 0.5]; }, q.rep);
      }
    };

    /* ---------- 재질 ---------- */
    K.mat = function (q) {
      var p = { color: q.color || 0xffffff, roughness: q.r == null ? 0.6 : q.r, metalness: q.m || 0, envMap: K.env, envMapIntensity: q.env == null ? 0.55 : q.env };
      ['map', 'emissive', 'emissiveMap', 'emissiveIntensity', 'transparent', 'opacity', 'alphaTest', 'side', 'vertexColors', 'flatShading', 'depthWrite', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits'].forEach(function (k) { if (q[k] != null) p[k] = q[k]; });
      if (q.s) { p.map = q.s.map; if (!lite || q.bumpLite) { p.bumpMap = q.s.bumpMap; p.bumpScale = q.bump == null ? 1 : q.bump; } }
      if (q.bumpMap && (!lite || q.bumpLite)) { p.bumpMap = q.bumpMap; p.bumpScale = q.bump == null ? 1 : q.bump; }
      return new T.MeshStandardMaterial(p);
    };
    /* 여러 그림(숫자, 기호)을 한 장에 모은 재질. 칸은 n x n. draw(ctx, 번호, 칸 크기)로 흰 바탕 위에 그림. 물체마다 p.add(..., { t: 번호 })
       bump(ctx, 번호, 칸)을 주면 새긴 자국을 만듦(흰색 = 높음) */
    K.atlasMat = function (n, px, draw, q, bump) {
      function sheet(f) { return K.draw(n * px, n * px, function (x) { x.fillStyle = '#fff'; x.fillRect(0, 0, n * px, n * px); for (var i = 0; i < n * n; i++) { x.save(); x.translate((i % n) * px, Math.floor(i / n) * px); x.beginPath(); x.rect(0, 0, px, px); x.clip(); f(x, i, px); x.restore(); } }); }
      q = Object.assign({}, q, { map: sheet(draw) }); if (bump) { q.bumpMap = sheet(bump); q.bumpMap.colorSpace = T.NoColorSpace; }
      var m = K.mat(q);
      m.onBeforeCompile = function (s) {
        s.vertexShader = 'attribute float aT;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vec2 aUv = (uv + vec2(mod(aT, ' + n + '.0), ' + (n - 1) + '.0 - floor(aT / ' + n + '.0 + 0.001))) / ' + n + '.0;\n#ifdef USE_MAP\n vMapUv = aUv;\n#endif\n#ifdef USE_BUMPMAP\n vBumpMapUv = aUv;\n#endif\n');
      };
      m.customProgramCacheKey = function () { return 'atlas' + n; };
      return m;
    };
    // 빛을 받지 않는 재질: 정답 색처럼 그대로 보여야 하는 면
    K.flat = function (q) { return new T.MeshBasicMaterial(Object.assign({ toneMapped: false }, q)); };

    /* ---------- 도형 ---------- */
    // 모든 모서리가 둥근 상자. 면마다 0~1 무늬 좌표
    K.rbox = function (w, h, d, r, seg) {
      seg = seg || 2; var n = seg * 2 + 1, g = new T.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, nn = g.attributes.normal, uv = g.attributes.uv, v = new T.Vector3(), half = 0.5 / n, per = (n + 1) * (n + 1);
      r = Math.min(r, w / 2, h / 2, d / 2);
      var bx = w / 2 - r, by = h / 2 - r, bz = d / 2 - r;
      for (var i = 0; i < p.count; i++) {
        v.set(p.getX(i), p.getY(i), p.getZ(i)); var sx = Math.sign(v.x), sy = Math.sign(v.y), sz = Math.sign(v.z);
        v.x -= sx * half; v.y -= sy * half; v.z -= sz * half; v.normalize();
        var x = bx * sx + v.x * r, y = by * sy + v.y * r, z = bz * sz + v.z * r, f = Math.floor(i / per);
        p.setXYZ(i, x, y, z); nn.setXYZ(i, v.x, v.y, v.z);
        if (f < 2) uv.setXY(i, (f ? z : -z) / d + 0.5, y / h + 0.5); else if (f < 4) uv.setXY(i, x / w + 0.5, (f === 2 ? -z : z) / d + 0.5); else uv.setXY(i, x / w + 0.5, y / h + 0.5);
      }
      return g;
    };
    // 윗면에만 그림이 붙는 둥근 상자 (옆면은 그림 칸의 빈 모서리를 씀)
    K.tile = function (w, h, d, r, seg) { var g = K.rbox(w, h, d, r, seg), n = g.attributes.normal, u = g.attributes.uv; for (var i = 0; i < u.count; i++) if (i < u.count * 4 / 6 || n.getZ(i) < 0) u.setXY(i, 0.03, 0.03); return g; };
    // 옆모습을 돌려 만든 도형 (축이 화면 앞쪽 z). pts = [[반지름, 높이], ...] 아래에서 위로
    K.lathe = function (pts, seg) { var g = new T.LatheGeometry(pts.map(function (q) { return new T.Vector2(q[0], q[1]); }), seg || 32); g.rotateX(Math.PI / 2); return g; };
    // 모서리를 둥글린 원판. 바닥이 z = 0
    K.disc = function (r, h, b, seg) { var pts = [[0, 0], [r - b, 0]], i, n = 4; for (i = 0; i <= n; i++) { var a = -Math.PI / 2 + i / n * Math.PI / 2; pts.push([r - b + Math.cos(a) * b, b + Math.sin(a) * b]); } for (i = 0; i <= n; i++) { a = i / n * Math.PI / 2; pts.push([r - b + Math.cos(a) * b, h - b + Math.sin(a) * b]); } pts.push([0, h]); return K.lathe(pts, seg || 32); };
    // 평면 도형을 두껍게. draw(shape) 안에서 moveTo/lineTo 등을 부름. 바닥이 z = 0
    K.extrude = function (draw, d, bev, seg) { var s = new T.Shape(); draw(s); bev = bev || 0; var g = new T.ExtrudeGeometry(s, { depth: Math.max(0.01, d - bev * 2), bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: seg || 2, curveSegments: 8 }); g.translate(0, 0, bev); return g; };
    // 도형 여러 개를 색과 함께 하나로 합침. list = [[도형, 색, x, y, z, rx, ry, rz, sx, sy, sz], ...] (x, y는 월드 좌표)
    K.merge = function (list) {
      var P = [], N = [], C = [], U = [], I = [], base = 0, m = new T.Matrix4(), nm = new T.Matrix3(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), c = new T.Color();
      list.forEach(function (l) {
        var g = l[0], p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, ix = g.index, i, sx = l[8] == null ? 1 : l[8];
        c.set(l[1]); m.compose(new T.Vector3(l[2] || 0, l[3] || 0, l[4] || 0), q.setFromEuler(e.set(l[5] || 0, l[6] || 0, l[7] || 0)), new T.Vector3(sx, l[9] == null ? sx : l[9], l[10] == null ? sx : l[10])); nm.getNormalMatrix(m);
        for (i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); C.push(c.r, c.g, c.b); U.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); }
        if (ix) for (i = 0; i < ix.count; i++) I.push(ix.getX(i) + base); else for (i = 0; i < p.count; i++) I.push(i + base);
        base += p.count;
      });
      var r = new T.BufferGeometry(); r.setAttribute('position', new T.Float32BufferAttribute(P, 3)); r.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); r.setAttribute('color', new T.Float32BufferAttribute(C, 3)); r.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); r.setIndex(I); return r;
    };
    K.mesh = function (g, m, x, y, z, q) { q = q || {}; var o3 = new T.Mesh(g, m); o3.position.set(x || 0, -(y || 0), z || 0); o3.castShadow = !!q.cast; o3.receiveShadow = q.recv !== false; (q.to || scene).add(o3); return o3; };
    // 화면보다 넓은 바닥. 무늬가 늘어나지 않게 반복 크기를 논리 크기로 줌
    K.floor = function (mat, z, tile) { var g = new T.PlaneGeometry(3600, 3600), u = g.attributes.uv; for (var i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 3600 / tile, u.getY(i) * 3600 / tile); return K.mesh(g, mat, 480, 480, z, {}); };

    /* ---------- 묶어 그리기 ---------- */
    var D = new T.Object3D(), AX = new T.Vector3(), cols = {}, colN = 0;
    function color(c) { if (c && c.isColor) return c; var k = cols[c]; if (!k) { if (colN > 600) { cols = {}; colN = 0; } k = cols[c] = new T.Color(c); colN++; } return k; }
    K.color = color;
    /* p.add(x, y, z, q): x, y는 논리 좌표. q = { s, sx, sy, sz, rx, ry, rz, c }
       th, ax: 판에 누운 축(각도 ax)을 중심으로 th만큼 뒤집기 */
    K.pool = function (geo, mat, max, q) {
      q = q || {}; var m = new T.InstancedMesh(geo, mat, max), p = { m: m, n: 0, max: max }, white = new T.Color(1, 1, 1);
      m.castShadow = q.cast !== false; m.receiveShadow = q.recv !== false; m.frustumCulled = false; if (q.order) m.renderOrder = q.order;
      m.instanceMatrix.setUsage(T.DynamicDrawUsage); D.position.set(0, 0, 0); D.rotation.set(0, 0, 0); D.scale.set(0, 0, 0); D.updateMatrix(); m.setMatrixAt(0, D.matrix); m.setColorAt(0, white);
      if (q.atlas) { p.t = new T.InstancedBufferAttribute(new Float32Array(max), 1); p.t.setUsage(T.DynamicDrawUsage); geo.setAttribute('aT', p.t); }
      p.add = function (x, y, z, a) {
        if (p.n >= max) return; a = a || {}; if (p.t) p.t.setX(p.n, a.t || 0); var s = a.s == null ? 1 : a.s;
        D.position.set(x, -y, z || 0); if (a.th) D.quaternion.setFromAxisAngle(AX.set(Math.cos(a.ax || 0), Math.sin(a.ax || 0), 0), a.th); else D.rotation.set(a.rx || 0, a.ry || 0, a.rz || 0); D.scale.set(a.sx == null ? s : a.sx, a.sy == null ? s : a.sy, a.sz == null ? s : a.sz); D.updateMatrix();
        m.setMatrixAt(p.n, D.matrix); m.setColorAt(p.n, a.c == null ? white : color(a.c));
        if (m.castShadow) { var e = D.matrix.elements; sum += (e[12] * 1.7 + e[13] * 2.3 + e[14] * 3.1 + e[0] * 11 + e[1] * 7 + e[5] * 5 + e[6] * 3 + e[10] * 13) * (1 + (p.n % 13) * 0.37); }
        p.n++;
      };
      p.end = function () { m.count = Math.max(p.n, K.warming ? 1 : 0); m.visible = m.count > 0; if (p.n) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; if (p.t) p.t.needsUpdate = true; } p.n = 0; };
      scene.add(m); pools.push(p); return p;
    };
    /* 납작한 그림 조각(그림자 얼룩, 먼지, 반짝임, 글자). p.add(x, y, z, w, h, 색, 투명도, 회전) */
    K.cards = function (map, max, q) {
      q = q || {}; var g = new T.PlaneGeometry(1, 1), att = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); att.setUsage(T.DynamicDrawUsage); g.setAttribute('aC', att);
      var mt = new T.ShaderMaterial({ uniforms: { uM: { value: map } }, transparent: true, depthWrite: false, depthTest: q.depth !== false, blending: q.add ? T.AdditiveBlending : T.NormalBlending,
        vertexShader: 'attribute vec4 aC; varying vec4 vC; varying vec2 vUv; void main(){ vC = aC; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform sampler2D uM; varying vec4 vC; varying vec2 vUv; void main(){ vec4 t = texture2D(uM, vUv); gl_FragColor = vec4(' + (q.tint === false ? 't.rgb * ' : '') + 'vC.rgb, t.a * vC.a); if (gl_FragColor.a < 0.004) discard;\n#include <colorspace_fragment>\n }' });
      var m = new T.InstancedMesh(g, mt, max), p = { m: m, n: 0 }; m.frustumCulled = false; m.renderOrder = q.order || 10; m.castShadow = m.receiveShadow = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage);
      p.add = function (x, y, z, w, h, c, a, rz) {
        if (p.n >= max) return; D.position.set(x, -y, z); D.rotation.set(0, 0, rz || 0); D.scale.set(w, h, 1); D.updateMatrix(); m.setMatrixAt(p.n, D.matrix);
        var k = color(c == null ? '#ffffff' : c); att.setXYZW(p.n, k.r, k.g, k.b, a == null ? 1 : a); p.n++;
      };
      p.end = function () { m.count = Math.max(p.n, K.warming ? 1 : 0); m.visible = m.count > 0; if (p.n) { m.instanceMatrix.needsUpdate = true; att.needsUpdate = true; } p.n = 0; };
      scene.add(m); pools.push(p); return p;
    };
    // 투명 배경 그림 (글자, 무늬). draw(ctx, w, h)
    K.draw = function (w, h, draw, srgb) { var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); var t = new T.CanvasTexture(c); if (srgb !== false) t.colorSpace = T.SRGBColorSpace; t.anisotropy = lite ? 4 : 8; t.userData = { redraw: function () { c.getContext('2d').clearRect(0, 0, w, h); draw(c.getContext('2d'), w, h); t.needsUpdate = true; } }; redraws.push(t.userData.redraw); return t; };
    var redraws = [];
    // 웹 글꼴이 늦게 오면 글자 그림을 다시 그림
    try { if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(function () { redraws.forEach(function (f) { f(); }); }); } catch (e) {}
    function blob(k) { return K.draw(64, 64, function (x) { var g = x.createRadialGradient(32, 32, 0, 32, 32, 32); for (var i = 0; i <= 10; i++) { var r = i / 10; g.addColorStop(r, 'rgba(255,255,255,' + (Math.exp(-r * r * k) * (1 - r)).toFixed(3) + ')'); } x.fillStyle = g; x.fillRect(0, 0, 64, 64); }); }
    K.softTex = blob(2.2);
    var ringTex = K.draw(128, 128, function (x) { var g = x.createRadialGradient(64, 64, 34, 64, 64, 63); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.62, 'rgba(255,255,255,.55)'); g.addColorStop(0.8, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
    var starTex = K.draw(64, 64, function (x) { x.fillStyle = '#fff'; x.beginPath(); for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4, r = i % 2 ? 5 : 31; x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } x.fill(); });
    /* 물체 밑 그림자 얼룩(그림자가 꺼진 기기에서도 떠 있는 느낌) */
    K.shade = K.cards(K.softTex, o.shades || 160, { order: 2 });

    /* ---------- 조각, 먼지, 반짝임, 색종이, 물결 ---------- */
    var CH = [], PF = [], RG = [], chMax = lite ? 150 : 320, pfMax = lite ? 70 : 150;
    var chunkMat = K.mat({ r: 0.55, env: 0.4 }), chunk = K.pool(K.rbox(1, 1, 1, 0.16, 1), chunkMat, chMax, { recv: false }), confMat = K.mat({ r: 0.5, side: T.DoubleSide }), conf = K.pool(new T.PlaneGeometry(1, 0.6), confMat, chMax, { cast: false, recv: false });
    var puffs = K.cards(K.softTex, pfMax, { order: 30 }), rings = K.cards(ringTex, 24, { order: 28 }), stars = K.cards(starTex, pfMax, { order: 32 });
    /* 종류 kind: 'chunk' 단단한 조각 / 'conf' 색종이 / 'puff' 먼지 / 'star' 반짝임.
       q = { spd 옆 속도, up 앞으로 튀는 속도, size, life, floor 닿는 높이, g 중력, spread 흩어진 시작 폭 } */
    K.burst = function (x, y, z, c, n, kind, q) {
      q = q || {}; var i, a, s, L = kind === 'puff' || kind === 'star' ? PF : CH, sz = q.size || 10; if (lite) n = Math.ceil(n * 0.65);
      for (i = 0; i < n; i++) {
        a = Math.random() * 6.283; s = (q.spd == null ? 160 : q.spd) * (0.25 + Math.random() * 0.75);
        L.push({ k: kind || 'chunk', x: x + (Math.random() - 0.5) * (q.spread || 0), y: y + (Math.random() - 0.5) * (q.spread || 0), z: z, vx: Math.cos(a) * s + (q.vx || 0), vy: Math.sin(a) * s + (q.vy || 0), vz: (q.up == null ? 260 : q.up) * (0.4 + Math.random() * 0.6),
          rx: Math.random() * 6, ry: Math.random() * 6, rz: Math.random() * 6, wx: A.rand(-9, 9), wy: A.rand(-9, 9), wz: A.rand(-9, 9), s: sz * (0.55 + Math.random() * 0.75), c: Array.isArray(c) ? A.pick(c) : c, t: 0, life: (q.life || 0.9) * (0.7 + Math.random() * 0.5), fl: q.floor || 0, g: q.g == null ? 900 : q.g, o: q.o == null ? 0.7 : q.o });
      }
      if (CH.length > chMax) CH.splice(0, CH.length - chMax); if (PF.length > pfMax) PF.splice(0, PF.length - pfMax);
    };
    K.ring = function (x, y, z, c, r, life, o2) { RG.push({ x: x, y: y, z: z, c: c, r: r, t: 0, life: life || 0.5, o: o2 == null ? 0.8 : o2 }); if (RG.length > 24) RG.shift(); };
    K.clearFx = function () { CH.length = PF.length = RG.length = 0; };
    function runFx(dt) {
      var i, q, k;
      for (i = CH.length - 1; i >= 0; i--) {
        q = CH[i]; q.t += dt; if (q.t > q.life) { CH.splice(i, 1); continue; }
        var cf = q.k === 'conf'; q.vz -= q.g * (cf ? 0.35 : 1) * dt; if (cf) { q.vx *= 1 - 1.8 * dt; q.vy *= 1 - 1.8 * dt; q.vz *= 1 - 1.5 * dt; }
        q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.rx += q.wx * dt; q.ry += q.wy * dt; q.rz += q.wz * dt;
        if (q.z < q.fl + q.s * 0.4 && q.vz < 0) { q.z = q.fl + q.s * 0.4; q.vz *= -0.38; q.vx *= 0.6; q.vy *= 0.6; q.wx *= 0.5; q.wy *= 0.5; q.wz *= 0.5; }
        k = Math.min(1, (q.life - q.t) * 5); (cf ? conf : chunk).add(q.x, q.y, q.z, { s: q.s * k, rx: q.rx, ry: q.ry, rz: q.rz, c: q.c });
      }
      for (i = PF.length - 1; i >= 0; i--) {
        q = PF[i]; q.t += dt; if (q.t > q.life) { PF.splice(i, 1); continue; } k = q.t / q.life;
        var dr = q.k === 'puff' ? 3.5 : 2; q.vx *= 1 - dr * dt; q.vy *= 1 - dr * dt; q.vz *= 1 - dr * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
        if (q.k === 'puff') puffs.add(q.x, q.y, q.z, q.s * (1 + k * 1.8), q.s * (1 + k * 1.8), q.c, q.o * (1 - k) * Math.min(1, k * 12), q.rz);
        else { var tw = q.s * (1 - k) * (0.7 + 0.3 * Math.sin(q.t * 30 + q.rx)); stars.add(q.x, q.y, q.z, tw, tw, q.c, Math.min(1, (1 - k) * 2), q.rz + q.t * q.wz * 0.2); }
      }
      for (i = RG.length - 1; i >= 0; i--) { q = RG[i]; q.t += dt; if (q.t > q.life) { RG.splice(i, 1); continue; } k = q.t / q.life; var rr = q.r * 2 * (0.15 + 0.85 * (1 - (1 - k) * (1 - k))); rings.add(q.x, q.y, q.z, rr, rr, q.c, (1 - k) * q.o); }
    }

    /* ---------- 창문·나뭇잎 그늘: 화면 위에 아주 옅게 덮는 움직이는 그늘 ---------- */
    // z를 주면 그 높이에 깔아서, 더 높은 물체(돌, 말)에는 그늘이 덮이지 않음
    K.gobo = function (kind, alpha, col, z) {
      var t = K.draw(256, 256, function (x) {
        x.fillStyle = '#fff'; var i;
        if (kind === 'window') { x.fillRect(0, 0, 256, 256); x.globalCompositeOperation = 'destination-out'; try { x.filter = 'blur(3px)'; } catch (e) {} for (i = 0; i < 4; i++) { x.save(); x.transform(1, 0, -0.35, 1, 62 + (i % 2) * 74, 40 + (i >> 1) * 88); x.fillRect(0, 0, 66, 80); x.restore(); } }
        else for (i = 0; i < 46; i++) { x.save(); x.translate(K.rnd(i) * 256, K.rnd(i + 90) * 256); x.rotate(K.rnd(i + 180) * 6.28); x.globalAlpha = 0.35 + K.rnd(i + 270) * 0.5; x.beginPath(); x.ellipse(0, 0, 14 + K.rnd(i + 360) * 16, 5 + K.rnd(i + 450) * 5, 0, 0, 7); x.fill(); x.restore(); }
      });
      var m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: t, color: col || 0x1a1420, transparent: true, opacity: alpha, depthWrite: false, depthTest: z != null, toneMapped: false })); m.renderOrder = z != null ? 1 : 60; m.frustumCulled = false; scene.add(m);
      anim.push(function () { var L = Math.max(S.W, S.H) * 1.5; m.scale.set(L, L, 1); m.position.set(S.W * 0.5 + Math.sin(K.time * 0.17) * 14, -S.H * 0.5 + Math.cos(K.time * 0.13) * 10, z || 0); m.rotation.z = Math.sin(K.time * 0.21) * 0.02; });
      return m;
    };
    var anim = []; K.anim = function (f) { anim.push(f); };

    /* ---------- 바둑돌: 가운데가 도톰한 돌. 반지름 1, 바닥 z = 0. add(색 1 흑 / 2 백, x, y, z, 옵션) ---------- */
    K.stones = function (max) {
      var pts = [], i, n = 9, h = 0.31; for (i = 0; i <= n * 2; i++) { var a = -Math.PI / 2 + i / (n * 2) * Math.PI, c = Math.cos(a), s = Math.sin(a); pts.push([Math.pow(Math.max(0, c), 0.62), h + h * Math.sign(s) * Math.pow(Math.abs(s), 1.15)]); }
      var shell = K.draw(128, 128, function (x) { x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128); x.strokeStyle = 'rgba(150,130,100,.13)'; x.lineWidth = 3; for (var q = 0; q < 14; q++) { x.beginPath(); x.moveTo(0, q * 10); x.lineTo(128, q * 10); x.stroke(); } });
      var g = K.lathe(pts, lite ? 24 : 32), u = g.attributes.uv, p = g.attributes.position; for (i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / 2 + 0.5, p.getY(i) / 2 + 0.5);
      var b = K.pool(g, K.mat({ color: 0x26282c, r: 0.34, env: 0.9 }), max), w = K.pool(g.clone(), K.mat({ color: 0xf6f1e6, map: shell, r: 0.22, env: 0.65 }), max);
      return { h: h * 2, add: function (v, x, y, z, q) { (v === 1 ? b : w).add(x, y, z, q); } };
    };

    /* ---------- 먼 배경: 화면 전체를 덮는 그림 한 장 ---------- */
    // frag 안에서 p(0~1, 위가 1), uT(시간), q의 값(uniform)으로 색 c(선형)를 정함
    K.back = function (uni, head, body) {
      var u = Object.assign({ uT: { value: 0 }, uA: { value: 1 } }, uni);
      var m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }',
        fragmentShader: 'uniform float uT; uniform float uA; varying vec2 vUv; float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + vec2(1., 1.)), f.x), f.y); } float fb(vec2 p){ return ns(p) * .5 + ns(p * 2.1 + 7.) * .28 + ns(p * 4.3 + 3.) * .15 + ns(p * 8.7) * .07; }\n' + head + '\nvoid main(){ vec2 p = vUv; vec3 c = vec3(0.);' + body + ' gl_FragColor = vec4(c, 1.);\n#include <colorspace_fragment>\n }' }));
      m.frustumCulled = false; m.renderOrder = -100; scene.add(m); anim.push(function () { u.uT.value = K.time; u.uA.value = S.W / S.H; }); m.u = u; return m;
    };

    /* ---------- 배치가 바뀔 때 ---------- */
    K.layout = function (f) { layouts.push(f); };
    var lk = '';
    /* 장면 돌려주기. draw(상태, dt)는 매 프레임. over(ctx, 상태)는 위 2D 캔버스에 글자 등을 그림 */
    K.scene = function (draw, over) {
      function run(st, dt, sh) {
        K.time += dt; var key = S.W + 'x' + S.H + (st.key || '');
        if (key !== lk) { lk = key; fitLight(); layouts.forEach(function (f) { f(st); }); }
        moveCam(dt, sh); for (var i = 0; i < anim.length; i++) anim[i](dt);
        sum = 0; draw(st, dt); runFx(dt); for (i = 0; i < pools.length; i++) pools[i].end();
        if (shadowOn && R.shadowMap.enabled) { R.shadowMap.needsUpdate = shadowDirty || Math.abs(sum - lastSum) > 1e-4; shadowDirty = false; lastSum = sum; }
      }
      return {
        camera: cam, update: run, overlay: over || null, at: K.at, // at: 물체 윗면의 화면 자리 (2D 글자를 얹을 때)
        warm: function (r, done) { K.warming = true; try { run(A.G3D.warmState ? A.G3D.warmState() : {}, 0.001, null); r.setSize(8, 8, false); r.render(scene, cam); r.render(scene, cam); } finally { K.warming = false; } shadowDirty = true; done(); },
        lighter: function () { chMax = Math.min(chMax, 90); pfMax = Math.min(pfMax, 45); }
      };
    };
    return K;
  };

  /* 밝은 장면에서 점수판의 흰 글자가 또렷하도록 위쪽을 어둡게 (세로 화면). 2D와 3D 위에 똑같이 그림 */
  A.topShade = function (c, W, rgb, h) {
    h = h || 108; var g = c.createLinearGradient(0, 0, 0, h); rgb = rgb || '30,14,4';
    g.addColorStop(0, 'rgba(' + rgb + ',.72)'); g.addColorStop(0.6, 'rgba(' + rgb + ',.50)'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); c.fillStyle = g; c.fillRect(0, 0, W, h);
  };
  /* 게임 코드에서 켜기 (이 파일을 부른 뒤): A.table3D('blocks', 상태 함수, function (h) { G3 = h; }, 장면 파일 버전) */
  /* 튀어나오는 점수·콤보 글자 (A.FX의 texts). 표시판보다 위에, 화면 안에, 서로 겹치지 않게 그림.
     자리는 처음 뜰 때 한 번 정함(모두 같은 빠르기로 떠오르므로 그 뒤로도 겹치지 않음).
     연달아 뜬 글자가 같은 자리에 오면 앞의 것이 비켜 주고, 한순간에 같이 뜬 글자는 위아래로 나란히 놓임 */
  A.popText = function (fx) {
    var NONE = [], FT = '"Pretendard Variable",system-ui,sans-serif', TRY = [0], k0; for (k0 = 1; k0 < 14; k0++) TRY.push(k0 * 0.5, -k0 * 0.5);
    function font(q) { return '800 ' + q.z + 'px ' + FT; }
    function hit(q, y) { for (var i = 0, T = fx.texts, o; i < T.length; i++) { o = T[i]; if (o !== q && o.on && o.life > 0 && Math.abs(o.x - q.x) < o.hw + q.hw + 8 && Math.abs(o.y - y) < (o.z + q.z) * 0.62) return o; } return null; }
    fx.draw = function (c) { var T = fx.texts; fx.texts = NONE; A.FX.prototype.draw.call(fx, c); fx.texts = T; };
    fx.pop = function (c, S) {
      var T = fx.texts, i, j, o, q, y, top, low; if (!T.length || !S) return; c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      for (i = 0; i < T.length; i++) { q = T[i]; if (q.on) continue; c.font = font(q); q.hw = c.measureText(q.s).width / 2 * 1.06 + q.z * 0.12; if (q.hw * 2 > S.W - 16) { q.z *= (S.W - 16) / (q.hw * 2); q.hw = (S.W - 16) / 2; }
        top = (S.land ? 10 : 100) + 36 + q.z * 0.62; low = S.H - q.z * 0.7 - 4; q.x = Math.max(q.hw + 6, Math.min(S.W - q.hw - 6, q.x)); q.y = Math.max(top, Math.min(low, q.y));
        for (j = 0; j < T.length; j++) { o = T[j]; if (o !== q && o.on && o.max - o.life > 0.09 && Math.abs(o.x - q.x) < o.hw + q.hw + 8 && Math.abs(o.y - q.y) < (o.z + q.z) * 0.62) { o.on = false; o.life = 0; } }
        for (j = 0; j < TRY.length; j++) { y = Math.max(top, Math.min(low, q.y + TRY[j] * q.z)); if (!hit(q, y)) break; } q.y = y; q.on = true; }
      for (i = 0; i < T.length; i++) { q = T[i]; if (q.life <= 0) continue; var age = q.max - q.life, k = age < 0.12 ? 1.3 - age / 0.12 * 0.3 : 1; c.globalAlpha = Math.min(1, q.life / q.max * 2.5); c.save(); c.translate(q.x, q.y); if (k !== 1) c.scale(k, k); c.font = font(q); c.lineWidth = Math.max(4, q.z * 0.24); c.strokeStyle = 'rgba(38,22,10,.82)'; c.strokeText(q.s, 0, 1); c.fillStyle = q.c; c.fillText(q.s, 0, 0); c.restore(); }
      c.restore();
    };
  };
  A.table3D = function (id, get, done, ver) {
    var go = function () { A.G3D.warmState = get; done(A.G3D.boot(id, get, { ver: ver || 1, pr: 2, soft: true })); };
    if (A.G3D) { go(); return; }
    var s = document.createElement('script'); s.src = BASE + '../g3d.js?v=2'; s.onload = go; document.head.appendChild(s);
  };
})();
