/* 사실적인 3D 장면 도구 (g3d.js 위에 얹어 씀)
   쓰는 게임: runner, lanes, racer, hockey, pinball, orbit, rocks, tower
   게임 코드가 g3d.js 다음에 이 파일을 부르고, 장면 파일(3d/<id>.js)에서  var K = Arcade.G3D.kit(X, {...})  로 씁니다.
   - K.std     재질. 정점마다 색·거칠기·금속·빛남을 따로 가질 수 있어 자동차 한 대도 한 번에 그립니다(K.build로 합친 도형).
   - K.build   도형 여러 개를 하나로 합침. add(도형, { c 색, r 거칠기, m 금속, e 빛남, paint 1이면 물체마다 다른 색을 받음, p 위치, q 회전, s 크기, ao [아래y, 위y, 아래밝기] })
   - K.pool    같은 도형을 여러 개 그리기. 매 프레임 begin → put(...) → end
   - K.fx      연기·불꽃·파편·색종이·충격파. 모두 묶어서 그림
   - K.sky     하늘(해, 구름)과 그 하늘이 물체에 비치는 빛(environment)
   - K.sun     해와 그림자
   - K.render  화면 후처리(빛 번짐, 톤, 가장자리 어둡게, 빠를 때 번짐). 장면의 render로 넘김
   - K.warm    셰이더 미리 만들기. 장면의 warm으로 넘김
   - 느린 기기: g3d.js가 lighter()와 setPixelRatio를 부르면 해상도 → 그림자·번짐 순서로 낮춤
   셰이더를 다시 만들면 멈추므로 플레이 중에 조명을 늘리거나 재질을 새로 만들지 마세요. */
(function () {
  'use strict';
  var A = window.Arcade; if (!A || !A.G3D || A.G3D.kit) return;

  /* 가로 화면에서 3D가 켜져 있으면 판을 화면에 꽉 차게 넓힘. 2D로 돌아가면 원래 크기로. 게임의 render에서 매 프레임 부름 */
  var wk = '';
  A.G3D.wide = function (S, on, h) {
    var iw = window.innerWidth, ih = window.innerHeight, k = on ? iw + 'x' + ih : 'off'; if (k === wk) return; wk = k;
    if (on) { var pw = Math.max(260, Math.min(360, Math.round(iw * 0.28))), r = A.clamp((iw - pw - 16) / ih, 0.9, 2.3); S.cfg.land = [Math.round(h * r), h]; } else S.cfg.land = null;
    S.fit();
  };

  A.G3D.kit = function (X, opt) {
    opt = opt || {};
    var THREE = X.THREE, scene = X.scene, R = X.renderer, K = {};
    var mobile = !!A.G3D.mobile, low = X.level < 1;
    K.lite = !!X.lite; K.hi = X.level >= 2 && !X.lite; K.mobile = mobile;
    var T = K.time = { value: 0 }, BEND = K.bend = { value: new THREE.Vector4(0, 0, 0, 0) }; // x 좌우 휨, y 위아래 휨, z 시작 거리

    /* ---------- 해상도와 품질 단계 ---------- */
    var dpr = window.devicePixelRatio || 1, slowBefore = false;
    var setPR = R.setPixelRatio.bind(R), base = Math.min(dpr, K.hi ? 2 : mobile ? 2 : 1.5), step = 0;
    if (low) base = Math.min(base, 1);
    K.q = { shadow: !low, bloom: !low, msaa: !low };
    setPR(base);
    R.setPixelRatio = function () { step++; setPR(Math.max(0.5, base * (step === 1 ? 0.72 : step === 2 ? 0.55 : 0.42))); };
    K.lighter = function () { if (step >= 1) { K.q.bloom = false; if (K.sunLight && K.sunLight.castShadow) K.sunLight.castShadow = false; if (opt.onLight) opt.onLight(); } };
    R.shadowMap.enabled = K.q.shadow; R.shadowMap.type = THREE.PCFShadowMap;

    /* ---------- 난수·잡음 ---------- */
    var sd = opt.seed || 7;
    K.rnd = function () { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    K.rr = function (a, b) { return a + K.rnd() * (b - a); };
    var NZ = 256, tab = new Float32Array(65536), i0, s0 = 1337;
    for (i0 = 0; i0 < 65536; i0++) { s0 = (s0 * 16807) % 2147483647; tab[i0] = s0 / 2147483647; }
    function vn(x, y, p, o) {
      var xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, x1 = (xi + 1) % p, y1 = (yi + 1) % p; xi %= p; yi %= p;
      fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
      var a = tab[(yi * 131 + xi * 17 + o) & 65535], b = tab[(yi * 131 + x1 * 17 + o) & 65535], c = tab[(y1 * 131 + xi * 17 + o) & 65535], d = tab[(y1 * 131 + x1 * 17 + o) & 65535];
      return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
    }
    // 이어 붙일 수 있는 구름 잡음 (u, v 0~1, p 처음 칸 수)
    K.fbm = function (u, v, p, oct, off) { var r = 0, a = 0.5; for (var o = 0; o < oct; o++) { r += vn(u * p, v * p, p, (off || 0) + o * 7919) * a; a *= 0.5; p *= 2; } return r / (1 - Math.pow(0.5, oct)); };
    // R 구름, G 다른 구름, B 주름, A 가루
    var noiseTex = K.noise = (function () {
      var dat = new Uint8Array(NZ * NZ * 4);
      for (var y = 0; y < NZ; y++) for (var x = 0; x < NZ; x++) {
        var r = 0, g = 0, rd = 0, amp = 0.5, p = 4, k = (y * NZ + x) * 4;
        for (var o = 0; o < 5; o++) { var u = x / NZ * p, v = y / NZ * p; r += vn(u, v, p, o * 7919) * amp; g += vn(u, v, p, 30011 + o * 6151) * amp; rd += (1 - Math.abs(vn(u, v, p, 50021 + o * 4001) * 2 - 1)) * amp; amp *= 0.5; p *= 2; }
        dat[k] = r * 262; dat[k + 1] = g * 262; dat[k + 2] = rd * 262; dat[k + 3] = tab[(y * 257 + x) & 65535] * 255;
      }
      var t = new THREE.DataTexture(dat, NZ, NZ, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
    })();

    /* ---------- 텍스처 ---------- */
    K.tex = function (w, h, draw, o) {
      o = o || {}; var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
      var t = new THREE.CanvasTexture(c); if (!o.data) t.colorSpace = THREE.SRGBColorSpace;
      if (o.rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; if (o.rep !== true) t.repeat.set(o.rep[0], o.rep[1]); }
      t.anisotropy = o.an || (K.hi ? 8 : 4); t.userData = { canvas: c }; return t;
    };
    // 캔버스에 고운 가루(아스팔트·콘크리트 결)
    K.grain = function (x, w, h, n, a, b) { for (var i = 0; i < n; i++) { var l = K.rnd(); x.fillStyle = (l < 0.5 ? 'rgba(0,0,0,' : 'rgba(255,255,255,') + (a * K.rnd()).toFixed(3) + ')'; var s = 1 + K.rnd() * (b || 1.5); x.fillRect(K.rnd() * w, K.rnd() * h, s, s); } };
    // 밝기 그림 → 요철(노멀맵)
    K.normalOf = function (t, k, o) {
      var c = t.userData.canvas, w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data, L = new Float32Array(w * h), out = new Uint8Array(w * h * 4), x, y, i;
      for (i = 0; i < w * h; i++) L[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255;
      for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
        var dx = (L[y * w + (x + 1) % w] - L[y * w + (x + w - 1) % w]) * k, dy = (L[((y + 1) % h) * w + x] - L[((y + h - 1) % h) * w + x]) * k, l = 1 / Math.sqrt(dx * dx + dy * dy + 1);
        i = ((h - 1 - y) * w + x) * 4; out[i] = (-dx * l * 0.5 + 0.5) * 255; out[i + 1] = (dy * l * 0.5 + 0.5) * 255; out[i + 2] = (l * 0.5 + 0.5) * 255; out[i + 3] = 255;
      }
      var n = new THREE.DataTexture(out, w, h, THREE.RGBAFormat); n.wrapS = t.wrapS; n.wrapT = t.wrapT; n.repeat.copy(t.repeat); n.offset = t.offset;
      n.minFilter = THREE.LinearMipmapLinearFilter; n.magFilter = THREE.LinearFilter; n.generateMipmaps = true; n.anisotropy = t.anisotropy; n.needsUpdate = true; return n;
    };

    /* ---------- 재질 ---------- */
    // o: c 색, r, m, map, normalMap, ns, vc(정점 속성 씀), grain [무늬 크기, 세기, 거칠기 변화], bend, wind, side, t(반투명), o(투명도), e, ei, env
    var BEND_GL = 'vec4 mvPosition = vec4( transformed, 1.0 );\n#ifdef USE_BATCHING\n mvPosition = batchingMatrix * mvPosition;\n#endif\n#ifdef USE_INSTANCING\n mvPosition = instanceMatrix * mvPosition;\n#endif\nmvPosition = modelViewMatrix * mvPosition;\n{ float bz = max(0., -mvPosition.z - uBend.z); mvPosition.xy += uBend.xy * bz * bz; }\ngl_Position = projectionMatrix * mvPosition;';
    K.patch = function (m, o) {
      var g = o.grain, key = 'rk' + (o.vc ? 1 : 0) + (g ? 'g' + g.join('_') : '') + (o.bend ? 'b' : '') + (o.wind ? 'w' + o.wind : '') + (o.key || '');
      m.onBeforeCompile = function (s) {
        s.uniforms.uNz = { value: noiseTex }; s.uniforms.uTm = T; s.uniforms.uBend = BEND;
        if (o.uni) for (var k in o.uni) s.uniforms[k] = o.uni[k];
        var vh = 'uniform float uTm; uniform vec4 uBend;\n', fh = '';
        if (o.vc) { vh += 'attribute vec4 rme; varying vec3 vRme;\n'; fh += 'varying vec3 vRme;\n'; }
        if (g) { vh += 'varying vec3 vLP; varying vec3 vLN;\n'; fh += 'uniform sampler2D uNz; varying vec3 vLP; varying vec3 vLN; float gGr;\n'; }
        var v = s.vertexShader, f = s.fragmentShader;
        if (o.vc) v = v.replace('#include <color_vertex>', 'vColor = vec4(color, 1.); vRme = rme.xyz;\n#ifdef USE_INSTANCING_COLOR\n vColor.rgb *= mix(vec3(1.), instanceColor.rgb, rme.w);\n#endif');
        if (g) v = v.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLP = position; vLN = normal;');
        if (o.wind) v = v.replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float wp = uTm * 1.7;\n#ifdef USE_INSTANCING\n wp += instanceMatrix[3].x * .13 + instanceMatrix[3].z * .17;\n#endif\n transformed.x += sin(wp) * max(0., position.y) * ' + o.wind.toFixed(4) + '; transformed.z += cos(wp * .8) * max(0., position.y) * ' + (o.wind * 0.6).toFixed(4) + '; }');
        if (o.vert) v = v.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + o.vert);
        if (o.vertHead) vh += o.vertHead; if (o.fragHead) fh += o.fragHead;
        if (o.bend) v = v.replace('#include <project_vertex>', BEND_GL);
        if (g) f = f.replace('#include <color_fragment>', '#include <color_fragment>\n{ vec3 an = abs(vLN); vec2 gu = an.y > an.x && an.y > an.z ? vLP.xz : an.x > an.z ? vLP.zy : vLP.xy; gu *= ' + (1 / g[0]).toFixed(5) + '; vec4 nz = texture2D(uNz, gu); gGr = (nz.r - .5) * 1.4 + (texture2D(uNz, gu * 5.3 + .37).b - .5) * .8; diffuseColor.rgb *= 1. + gGr * ' + g[1].toFixed(3) + '; }');
        if (o.frag) f = f.replace('#include <color_fragment>', '#include <color_fragment>\n' + o.frag);
        if (o.vc || g) f = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (o.vc ? ' roughnessFactor = vRme.x;\n' : '') + (g ? ' roughnessFactor = clamp(roughnessFactor + gGr * ' + (g[2] || 0).toFixed(3) + ', .04, 1.);\n' : ''));
        if (o.rgh) f = f.replace('#include <metalnessmap_fragment>', o.rgh + '\n#include <metalnessmap_fragment>'); if (o.met) f = f.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n' + o.met);
        if (o.vc) f = f.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = vRme.y;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * vRme.z;');
        if (o.nrm) f = f.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + o.nrm);
        if (o.emis) f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + o.emis);
        s.vertexShader = vh + v; s.fragmentShader = fh + f;
      };
      m.customProgramCacheKey = function () { return key; };
      return m;
    };
    K.std = function (o) {
      o = o || {};
      var p = { color: o.c == null ? 0xffffff : o.c, roughness: o.r == null ? 0.6 : o.r, metalness: o.m || 0, vertexColors: !!o.vc, side: o.side || THREE.FrontSide };
      if (o.map) p.map = o.map; if (o.normalMap) { p.normalMap = o.normalMap; p.normalScale = new THREE.Vector2(o.ns || 1, o.ns || 1); }
      if (o.roughnessMap) p.roughnessMap = o.roughnessMap;
      if (o.e != null) { p.emissive = o.e; p.emissiveIntensity = o.ei == null ? 1 : o.ei; } if (o.emissiveMap) p.emissiveMap = o.emissiveMap;
      if (o.t) { p.transparent = true; p.opacity = o.o == null ? 1 : o.o; p.depthWrite = !!o.dw; } if (o.at) p.alphaTest = o.at; if (o.flat) p.flatShading = true;
      if (o.env != null) p.envMapIntensity = o.env;
      var m = new THREE.MeshStandardMaterial(p);
      return K.patch(m, o);
    };

    /* 건물 외벽: 창문은 셰이더가 그림. 1x1x1 상자를 늘여 K.pool로 그리고 물체 색이 벽 색. o.night = { value: 0~1 } 밤에 켜지는 불 */
    K.facade = function (o) {
      return K.std({ r: 0.9, key: 'fac2', bend: o.bend, uni: { uNi: o.night },
        vertHead: 'varying vec3 vFP; varying vec3 vFN;\n', vert: ' vFP = (position + vec3(0., .5, 0.)) * vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)) * ' + (o.scale || 1).toFixed(3) + '; vFN = normal;',
        fragHead: 'varying vec3 vFP; varying vec3 vFN; uniform float uNi; uniform sampler2D uNz;\n',
        frag: 'float fW = 0., fL = 0.; { vec3 an = abs(vFN); float hs = fract(dot(vColor.rgb, vec3(13.7, 51.3, 7.9)) * 9.); if (vFN.y < .5) { vec2 q = an.x > an.z ? vFP.zy : vFP.xy; vec2 cs = hs > .66 ? vec2(46., 52.) : hs > .33 ? vec2(38., 46.) : vec2(64., 44.); vec2 g = q / cs, id = floor(g), f = fract(g), w = fwidth(g) * .9 + .001;' +
          ' vec2 lo = hs > .66 ? vec2(.05, .10) : hs > .33 ? vec2(.24, .22) : vec2(.10, .30), hi = 1. - vec2(lo.x, hs > .66 ? .06 : .16); fW = smoothstep(lo.x - w.x, lo.x + w.x, f.x) * smoothstep(hi.x + w.x, hi.x - w.x, f.x) * smoothstep(lo.y - w.y, lo.y + w.y, f.y) * smoothstep(hi.y + w.y, hi.y - w.y, f.y);' +
          ' float av = (hi.x - lo.x) * (hi.y - lo.y); fW = mix(fW, av, smoothstep(.35, 1.1, max(w.x, w.y))); vec4 r4 = texture2D(uNz, (id + .5 + floor(hs * 90.)) / 256.); fL = step(.70, r4.a) * (.25 + .75 * fract(r4.a * 37.)); if (hs <= .33) fL *= .75;' +
          ' float dirt = texture2D(uNz, q * .0016 + hs).r; diffuseColor.rgb *= (.82 + .36 * dirt) * (.62 + .38 * smoothstep(0., 420., vFP.y)); vec3 gl = mix(vec3(.16, .24, .30), vec3(.30, .40, .46), r4.a) * (1. - uNi * .6); diffuseColor.rgb = mix(diffuseColor.rgb, gl, fW * .92); } else { float n = texture2D(uNz, vFP.xz * .006).r; diffuseColor.rgb = mix(vec3(.42, .40, .38), diffuseColor.rgb, .35) * (.75 + .5 * n); } }',
        rgh: ' roughnessFactor = mix(roughnessFactor, .13, fW);', met: ' material.specularF90 = 1.; material.specularColor = mix(material.specularColor, vec3(.42), fW); material.specularColorBlended = mix(material.specularColorBlended, vec3(.42), fW);',
        emis: ' totalEmissiveRadiance += mix(vec3(1.35, .72, .28), vec3(1.05, .84, .56), fL) * fL * fW * uNi * .8;' });
    };
    /* 시간·장소가 바뀌는 하늘: 목록을 주면 비치는 빛을 미리 구워 두고, set(a, b, t)로 섞음.
       항목: top hor bot sun sk dir(빛) sd(하늘의 해) li lc he hs hg cd cc cs ex fd ev sa co ni */
    K.zones = function (list, o) {
      o = o || {}; var z0 = list[0], ca = new THREE.Color(), cb = new THREE.Color(), va = new THREE.Vector3(), vb = new THREE.Vector3(), envI = 0;
      function sd(z) { return va.fromArray(z.sd || z.dir).normalize(); }
      var sky = K.sky({ top: z0.top, hor: z0.hor, bot: z0.bot, sun: z0.sun, sunK: z0.sk, dir: sd(z0).toArray(), cloud: o.cloud == null ? 0.95 : o.cloud, cloudD: z0.cd, size: 0.9988 }), u = sky.u;
      function c3(q, x, y, t, k) { ca.set(x).lerp(cb.set(y), t); q.value.set(ca.r * k, ca.g * k, ca.b * k); }
      function paint(a, b, t) { c3(u.uTop, a.top, b.top, t, 1); c3(u.uHor, a.hor, b.hor, t, 1); c3(u.uBot, a.bot, b.bot, t, 1); c3(u.uSunC, a.sun, b.sun, t, A.lerp(a.sk, b.sk, t)); c3(u.uClC, a.cc, b.cc, t, 1.05); c3(u.uClS, a.cs, b.cs, t, 1); u.uClD.value = A.lerp(a.cd, b.cd, t); vb.copy(sd(b)); u.uSunD.value.copy(sd(a)).lerp(vb, t).normalize(); }
      var envs = list.map(function (z) { paint(z, z, 0); sky.rt = null; sky.bake(); return sky.rt.texture; }); paint(z0, z0, 0); scene.environment = envs[0];
      scene.fog = new THREE.FogExp2(0xffffff, z0.fd); var hemi = new THREE.HemisphereLight(z0.hs, z0.hg, z0.he); scene.add(hemi);
      var Z = { night: { value: 0 }, sky: sky, hor: new THREE.Color() };
      Z.set = function (i, j, t) {
        var a = list[i], b = list[j], L = K.look, s = K.sunLight; paint(a, b, t); var e = t < 0.5 ? i : j; if (e !== envI) { envI = e; scene.environment = envs[e]; }
        function n(k, d) { return A.lerp(a[k] == null ? d : a[k], b[k] == null ? d : b[k], t); }
        scene.environmentIntensity = 0.95 * n('ev', 1); Z.hor.set(a.hor).lerp(cb.set(b.hor), t); scene.fog.color.copy(Z.hor).multiplyScalar(0.96); scene.fog.density = n('fd');
        if (s) { s.color.set(a.lc).lerp(cb.set(b.lc), t); s.intensity = n('li'); va.fromArray(a.dir).normalize(); vb.fromArray(b.dir).normalize(); K.sunDir.copy(va).lerp(vb, t).normalize(); K.fx.light.value.copy(K.sunDir); }
        hemi.color.set(a.hs).lerp(cb.set(b.hs), t); hemi.groundColor.set(a.hg).lerp(cb.set(b.hg), t); hemi.intensity = n('he'); Z.night.value = n('ni', 0); L.exp = n('ex', 1); L.sat = (o.sat || 1.2) * n('sa', 1); L.con = n('co', o.con || 1.1);
      };
      return Z;
    };

    /* ---------- 도형 ---------- */
    // 모서리가 둥근 상자. r 둥근 정도, n 둥근 면 수
    K.box = function (w, h, d, r, n) {
      if (!r) return new THREE.BoxGeometry(w, h, d);
      n = n || 2; r = Math.min(r, w / 2, h / 2, d / 2);
      var g = new THREE.BoxGeometry(1, 1, 1, n * 2 + 1, n * 2 + 1, n * 2 + 1), p = g.attributes.position, q = g.attributes.normal, S = n * 2 + 1, v = new THREE.Vector3(), c = new THREE.Vector3();
      function map(t, L) { var i = Math.round((t + 0.5) * S); return i <= n ? [-L / 2 + r, -(1 - i / n)] : [L / 2 - r, (i - n - 1) / n]; }
      for (var i = 0; i < p.count; i++) {
        var a = map(p.getX(i), w), b = map(p.getY(i), h), e = map(p.getZ(i), d);
        c.set(a[0], b[0], e[0]); v.set(a[1], b[1], e[1]);
        // 정육면체 위의 점을 공 위로 옮김
        var x2 = v.x * v.x, y2 = v.y * v.y, z2 = v.z * v.z;
        v.set(v.x * Math.sqrt(Math.max(0, 1 - y2 / 2 - z2 / 2 + y2 * z2 / 3)), v.y * Math.sqrt(Math.max(0, 1 - x2 / 2 - z2 / 2 + x2 * z2 / 3)), v.z * Math.sqrt(Math.max(0, 1 - x2 / 2 - y2 / 2 + x2 * y2 / 3)));
        if (v.lengthSq() < 1e-8) v.set(q.getX(i), q.getY(i), q.getZ(i)); v.normalize();
        q.setXYZ(i, v.x, v.y, v.z); p.setXYZ(i, c.x + v.x * r, c.y + v.y * r, c.z + v.z * r);
      }
      return g;
    };
    K.cyl = function (r1, r2, h, n, open) { return new THREE.CylinderGeometry(r1, r2, h, n || 16, 1, !!open); };
    K.ball = function (r, a, b) { return new THREE.SphereGeometry(r, a || 20, b || 14); };
    K.lathe = function (pts, n) { return new THREE.LatheGeometry(pts.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), n || 24); };
    K.torus = function (r, t, a, b, arc) { return new THREE.TorusGeometry(r, t, a || 8, b || 24, arc || Math.PI * 2); };
    // 2D 윤곽을 두께 있게 (bevel 모서리 깎기)
    K.plate = function (pts, d, bev, holes, seg) {
      var s = pts.isShape ? pts : new THREE.Shape(pts.map(function (p) { return new THREE.Vector2(p[0], p[1]); }));
      if (holes) holes.forEach(function (h) { s.holes.push(new THREE.Path(h.map(function (p) { return new THREE.Vector2(p[0], p[1]); }))); });
      bev = bev || 0; var g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - bev * 2), bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: seg || 2, curveSegments: 12 });
      g.translate(0, 0, -(d - bev * 2) / 2); return g;
    };
    K.tube = function (pts, r, seg, rad) { return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); })), seg || 24, r, rad || 8, false); };
    // 울퉁불퉁하게 (바위, 나뭇잎 덩어리). 같은 자리의 점은 같이 움직여 틈이 없음
    K.rough = function (g, amt, freq, sx) {
      var p = g.attributes.position, v = new THREE.Vector3(); sx = sx || 0;
      for (var i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i); var n = Math.sin(v.x * freq + sx) * Math.cos(v.y * freq * 1.3 + sx * 2) + Math.sin(v.z * freq * 1.7 + sx * 3 + v.y * freq * 0.7) * 0.7 + Math.sin((v.x + v.z) * freq * 2.9 + sx) * 0.35;
        v.multiplyScalar(1 + n * amt); p.setXYZ(i, v.x, v.y, v.z);
      }
      g.computeVertexNormals(); return g;
    };
    var _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), _n3 = new THREE.Matrix3(), _v = new THREE.Vector3();
    K.mat4 = function (o) { var s = o.s == null ? 1 : o.s; _e.set(o.q ? o.q[0] : 0, o.q ? o.q[1] : 0, o.q ? o.q[2] : 0); _q.setFromEuler(_e); _p.set(o.p ? o.p[0] : 0, o.p ? o.p[1] : 0, o.p ? o.p[2] : 0); if (s.length) _s.set(s[0], s[1], s[2]); else _s.set(s, s, s); return new THREE.Matrix4().compose(_p, _q, _s); };
    K.build = function () {
      var P = [], N = [], C = [], M = [], U = [], idx = [], base = 0, B = {};
      B.add = function (g, o) {
        o = o || {}; var m = K.mat4(o), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, cn = p.count, i, k; _n3.getNormalMatrix(m); var flip = m.determinant() < 0;
        _c.set(o.c == null ? '#ffffff' : o.c); var cr = _c.r, cg = _c.g, cb = _c.b, c2 = null; if (o.c2) { _c.set(o.c2); c2 = [_c.r, _c.g, _c.b]; }
        g.computeBoundingBox(); var y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y;
        for (i = 0; i < cn; i++) {
          var ly = p.getY(i); _v.fromBufferAttribute(p, i).applyMatrix4(m); P.push(_v.x, _v.y, _v.z); k = 1;
          if (o.ao) { var t = A.clamp((_v.y - o.ao[0]) / (o.ao[1] - o.ao[0]), 0, 1); k = o.ao[2] + (1 - o.ao[2]) * t; }
          if (c2) { var h = (ly - y0) / Math.max(0.0001, y1 - y0); C.push((cr + (c2[0] - cr) * h) * k, (cg + (c2[1] - cg) * h) * k, (cb + (c2[2] - cb) * h) * k); } else C.push(cr * k, cg * k, cb * k);
          _v.fromBufferAttribute(n, i).applyMatrix3(_n3).normalize(); N.push(_v.x, _v.y, _v.z);
          M.push(o.r == null ? 0.6 : o.r, o.m || 0, o.e || 0, o.paint || 0); U.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0);
        }
        var ix = g.index; var tn = ix ? ix.count : cn;
        for (i = 0; i < tn; i += 3) { var a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, d = ix ? ix.getX(i + 2) : i + 2; if (flip) idx.push(base + a, base + d, base + b); else idx.push(base + a, base + b, base + d); }
        base += cn; return B;
      };
      B.done = function () {
        var g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('rme', new THREE.Float32BufferAttribute(M, 4)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
        g.setIndex(idx); return g;
      };
      return B;
    };
    K.mesh = function (g, m, o) { o = o || {}; var q = new THREE.Mesh(g, m); q.castShadow = !!o.cast; q.receiveShadow = !!o.recv; if (o.p) q.position.set(o.p[0], o.p[1], o.p[2]); if (o.q) q.rotation.set(o.q[0], o.q[1], o.q[2]); if (o.s) q.scale.setScalar(o.s); (o.to || scene).add(q); return q; };

    /* ---------- 묶어 그리기 ---------- */
    var pools = K.pools = [];
    K.pool = function (geo, mat, max, o) {
      o = o || {}; var im = new THREE.InstancedMesh(geo, mat, max), n = 0, P = { mesh: im, max: max }; im.frustumCulled = false; im.castShadow = !!o.cast; im.receiveShadow = !!o.recv; im.count = 0;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      if (o.color) { im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3); im.instanceColor.setUsage(THREE.DynamicDrawUsage); }
      if (o.order) im.renderOrder = o.order; (o.to || scene).add(im); pools.push(P);
      P.begin = function () { n = 0; };
      P.put = function (x, y, z, rx, ry, rz, sx, sy, sz, col) {
        if (n >= max) return -1; _e.set(rx || 0, ry || 0, rz || 0); _q.setFromEuler(_e); _p.set(x, y, z); if (sx == null) sx = 1; _s.set(sx, sy == null ? sx : sy, sz == null ? sx : sz); _m.compose(_p, _q, _s); _m.toArray(im.instanceMatrix.array, n * 16);
        if (o.color && col != null) { if (col.isColor) col.toArray(im.instanceColor.array, n * 3); else { _c.set(col); _c.toArray(im.instanceColor.array, n * 3); } }
        return n++;
      };
      P.putM = function (m4, col) { if (n >= max) return -1; m4.toArray(im.instanceMatrix.array, n * 16); if (o.color && col != null) { _c.set(col); _c.toArray(im.instanceColor.array, n * 3); } return n++; };
      P.end = function () { im.count = n; im.visible = n > 0; if (n) { im.instanceMatrix.needsUpdate = true; if (o.color) im.instanceColor.needsUpdate = true; } };
      return P;
    };

    /* ---------- 하늘 + 비치는 빛 ---------- */
    var SKY_GL = 'uniform vec3 uTop, uHor, uBot, uSunC; uniform vec3 uSunD; uniform float uSunS, uCl, uClD; uniform vec3 uClC, uClS; uniform sampler2D uNz; uniform float uTm;\n' +
      'vec3 skyCol(vec3 d, float full){ float h = d.y; vec3 c = mix(uHor, uTop, pow(clamp(h, 0., 1.), .55)); c = mix(c, uBot, smoothstep(0., -.18, h));\n' +
      ' float s = max(dot(d, uSunD), 0.); c += uSunC * (pow(s, 6.) * .16 + pow(s, 48.) * .30);\n' +
      ' if (full > .5) { c += uSunC * smoothstep(uSunS, uSunS + .0012, s) * 9.;\n' +
      '  if (uCl > 0. && h > .015) { vec2 p = d.xz / (h + .16) * .11 + vec2(uTm * .0012, uTm * .0004); float n = texture2D(uNz, p).r * .62 + texture2D(uNz, p * 2.7 + .31).g * .28 + texture2D(uNz, p * 7.1 + .7).r * .14; vec2 sp = p + uSunD.xz * .022; float n2 = texture2D(uNz, sp).r * .62 + texture2D(uNz, sp * 2.7 + .31).g * .28 + .07;\n' +
      '   float a = smoothstep(uClD, uClD + .20, n) * smoothstep(.015, .14, h) * uCl; float lit = clamp(.62 + (n - n2) * 5., 0., 1.); vec3 cc = mix(uClS, uClC, lit) + uSunC * pow(s, 10.) * .35 * (1. - a * .5); c = mix(c, cc, a); } }\n' +
      ' return c; }\n';
    function col3(h, k) { _c.set(h); return new THREE.Vector3(_c.r * (k || 1), _c.g * (k || 1), _c.b * (k || 1)); }
    // o: top hor bot(땅 색) sun sunK(해 밝기) dir[x,y,z] cloud(0~1) cloudD(구름 양: 작을수록 많음) cc 구름 색 cs 구름 그늘 env(비치는 세기)
    K.sky = function (o) {
      var u = { uTop: { value: col3(o.top, o.k) }, uHor: { value: col3(o.hor, o.k) }, uBot: { value: col3(o.bot, o.k) }, uSunC: { value: col3(o.sun || '#fff', o.sunK == null ? 1 : o.sunK) }, uSunD: { value: new THREE.Vector3().fromArray(o.dir || [0.4, 0.6, -0.6]).normalize() }, uSunS: { value: o.size || 0.9985 }, uCl: { value: o.cloud || 0 }, uClD: { value: o.cloudD == null ? 0.5 : o.cloudD }, uClC: { value: col3(o.cc || '#ffffff', 1.05) }, uClS: { value: col3(o.cs || '#8fa3bf') }, uNz: { value: noiseTex }, uTm: T };
      var vs = 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * mat3(modelMatrix) * position, 1.); gl_Position = p.xyww; }';
      var m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: SKY_GL + 'varying vec3 vD; void main(){ gl_FragColor = vec4(skyCol(normalize(vD), 1.), 1.); }', side: THREE.BackSide, depthWrite: false, toneMapped: false }));
      m.frustumCulled = false; m.renderOrder = -1000; scene.add(m);
      var S = { mesh: m, u: u };
      // 하늘색을 바꾼 뒤 부르면 물체에 비치는 빛도 새로 만듦 (무거우니 판을 시작할 때만)
      S.bake = function (k) {
        var es = new THREE.Scene(), eu = {}, key; for (key in u) eu[key] = u[key];
        es.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 20), new THREE.ShaderMaterial({ uniforms: eu, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: SKY_GL + 'varying vec3 vD; void main(){ vec3 d = normalize(vD); vec3 c = skyCol(d, 0.); float s = max(dot(d, uSunD), 0.); c += uSunC * smoothstep(.985, .995, s) * 6.; gl_FragColor = vec4(c, 1.); }', side: THREE.BackSide, toneMapped: false })));
        if (o.boxes) o.boxes.forEach(function (b) { var bm = new THREE.Mesh(new THREE.PlaneGeometry(b.w, b.h), new THREE.MeshBasicMaterial({ color: new THREE.Color(b.c).multiplyScalar(b.k || 1), side: THREE.DoubleSide, toneMapped: false })); bm.position.fromArray(b.p); bm.lookAt(0, 0, 0); es.add(bm); });
        var pm = new THREE.PMREMGenerator(R), rt = pm.fromScene(es, 0.02, 0.1, 100); if (S.rt) S.rt.dispose(); S.rt = rt; scene.environment = rt.texture; scene.environmentIntensity = k == null ? (o.env == null ? 1 : o.env) : k; pm.dispose();
      };
      S.bake(); return S;
    };

    /* ---------- 해와 그림자 ---------- */
    // o: c i dir area[좌우, 상하] far size
    K.sun = function (o) {
      var l = new THREE.DirectionalLight(o.c || '#fff', o.i || 3), d = new THREE.Vector3().fromArray(o.dir).normalize(), far = o.far || 400; K.sunLight = l; K.sunDir = d;
      scene.add(l, l.target);
      if (K.q.shadow) {
        l.castShadow = true; var ms = o.size || (K.hi ? 2048 : 1024); l.shadow.mapSize.set(ms, ms);
        var c = l.shadow.camera, a = o.area; c.left = -a[0]; c.right = a[0]; c.top = a[1]; c.bottom = -a[1]; c.near = 1; c.far = far; l.shadow.bias = o.bias == null ? -0.0006 : o.bias; l.shadow.normalBias = o.nb == null ? 0.6 : o.nb; l.shadow.radius = o.soft || 2.5;
      }
      l.follow = function (x, y, z) { l.target.position.set(x, y, z); l.position.copy(d).multiplyScalar(far * 0.5).add(l.target.position); l.target.updateMatrixWorld(); };
      l.follow(0, 0, 0); return l;
    };

    /* ---------- 발밑 그림자 (그림자가 꺼져도 땅에 붙어 보이게) ---------- */
    K.softTex = K.tex(128, 128, function (x) { var g = x.createRadialGradient(64, 64, 0, 64, 64, 64); for (var i = 0; i <= 12; i++) { var r = i / 12; g.addColorStop(r, 'rgba(255,255,255,' + (Math.exp(-r * r * 3.4) * Math.pow(1 - r, 1.4)).toFixed(4) + ')'); } x.fillStyle = g; x.fillRect(0, 0, 128, 128); }, { data: 1 });
    K.blobs = function (max, op, order) {
      var g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
      return K.pool(g, K.patch(new THREE.MeshBasicMaterial({ color: 0x000000, map: K.softTex, transparent: true, opacity: op == null ? 0.5 : op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { bend: opt.bend }), max, { order: order || 1 });
    };
    // 빛나는 점 묶음 (전조등 번짐, 별 등)
    K.glows = function (max, o) {
      o = o || {}; var g = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(1, 1); g.index = pl.index; g.attributes.position = pl.attributes.position; g.attributes.uv = pl.attributes.uv;
      var a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4), c = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); a.setUsage(THREE.DynamicDrawUsage); c.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iP', a); g.setAttribute('iC', c); g.instanceCount = 0;
      var m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { t: { value: K.softTex }, uBend: BEND }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
        vertexShader: 'attribute vec4 iP; attribute vec3 iC; uniform vec4 uBend; varying vec2 vU; varying vec3 vC; void main(){ vU = uv; vC = iC; vec4 p = viewMatrix * vec4(iP.xyz, 1.); float bz = max(0., -p.z - uBend.z); p.xy += uBend.xy * bz * bz; p.xy += position.xy * iP.w; p.z += ' + (o.pull || 0).toFixed(2) + '; gl_Position = projectionMatrix * p; }',
        fragmentShader: 'uniform sampler2D t; varying vec2 vU; varying vec3 vC; void main(){ float a = texture2D(t, vU).a; gl_FragColor = vec4(vC * a * a * 1.6, 1.); }' }));
      m.frustumCulled = false; m.renderOrder = 30; scene.add(m); var n = 0, P = { mesh: m, inst: g, max: max }; pools.push(P);
      P.begin = function () { n = 0; }; P.put = function (x, y, z, size, col, k) { if (n >= max) return; a.setXYZW(n, x, y, z, size); _c.set(col); k = k == null ? 1 : k; c.setXYZ(n, _c.r * k, _c.g * k, _c.b * k); n++; };
      P.end = function () { g.instanceCount = n; m.visible = n > 0; if (n) a.needsUpdate = c.needsUpdate = true; }; return P;
    };

    /* ---------- 연기·불꽃·파편·충격파 ---------- */
    var F = K.fx = { g: opt.gravity == null ? -900 : opt.gravity, floor: null, axis: 'y' };
    (function () {
      var NP = K.hi ? 260 : 150, NS = K.hi ? 320 : 180, NR = 16, ND = K.hi ? 220 : 130, U = opt.unit || 1;
      function inst(max, attrs) { var g = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(1, 1), o = { g: g }; g.index = pl.index; g.attributes.position = pl.attributes.position; g.attributes.uv = pl.attributes.uv; attrs.forEach(function (a) { var b = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(a, b); o[a] = b; }); g.instanceCount = 0; return o; }
      var LG = 'uniform vec3 uL;'; F.light = { value: new THREE.Vector3(0.4, 0.8, 0.4) }; F.amb = { value: 0.55 };
      var BD = ' float bz = max(0., -p.z - uBend.z); p.xy += uBend.xy * bz * bz;';
      var pf = inst(NP, ['iP', 'iC', 'iA']), pm = new THREE.Mesh(pf.g, new THREE.ShaderMaterial({ uniforms: { uN: { value: noiseTex }, uL: F.light, uAm: F.amb, uBend: BEND }, transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, toneMapped: false,
        vertexShader: 'attribute vec4 iP; attribute vec4 iC; attribute vec4 iA; uniform vec4 uBend; varying vec2 vQ; varying vec4 vC; varying vec4 vA; varying vec3 vSL; uniform vec3 uL; void main(){ vQ = position.xy * 2.; vC = iC; vA = iA; vec4 p = viewMatrix * vec4(iP.xyz, 1.);' + BD + ' p.xy += position.xy * iP.w; vSL = mat3(viewMatrix) * uL; gl_Position = projectionMatrix * p; }',
        fragmentShader: 'uniform sampler2D uN; uniform float uAm; varying vec2 vQ; varying vec4 vC; varying vec4 vA; varying vec3 vSL; void main(){ float r = length(vQ); if (r > 1.) discard; float c = cos(vA.x), s = sin(vA.x); vec2 q = mat2(c, s, -s, c) * vQ; float n = texture2D(uN, q * .23 + vA.y).r * .7 + texture2D(uN, q * .6 + vA.y * 3.1).g * .4; float d = 1. - r + (n - .55) * 1.1; float a = smoothstep(0., .45, d) * vC.a * smoothstep(1., .8, r);' +
          ' vec3 nn = normalize(vec3(vQ + (n - .5) * .5, sqrt(max(0., 1. - r * r)) + .25)); float li = uAm + (1. - uAm) * 1.35 * max(0., dot(nn, normalize(vSL))); vec3 col = vC.rgb * li; float ht = vA.z; vec3 fire = mix(vec3(1.4, .22, .03), vec3(3.4, 2.1, .7), smoothstep(.15, .75, d * ht + (n - .5))); col = mix(col, fire, clamp(ht, 0., 1.)); gl_FragColor = vec4(col * a, a * (1. - ht * .65)); }' }));
      var sf = inst(NS, ['iP', 'iV', 'iC']), sm = new THREE.Mesh(sf.g, new THREE.ShaderMaterial({ uniforms: { uBend: BEND }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
        vertexShader: 'attribute vec4 iP; attribute vec4 iV; attribute vec4 iC; uniform vec4 uBend; varying vec2 vQ; varying vec3 vC; void main(){ vQ = position.xy * 2.; vC = iC.rgb * iC.a; vec4 p = viewMatrix * vec4(iP.xyz, 1.);' + BD + ' vec3 v = mat3(viewMatrix) * iV.xyz; vec2 d = length(v.xy) > .001 ? normalize(v.xy) : vec2(0., 1.); float L = iP.w + length(v.xy) * iV.w; p.xy += d * position.x * L + vec2(-d.y, d.x) * position.y * iP.w; gl_Position = projectionMatrix * p; }',
        fragmentShader: 'varying vec2 vQ; varying vec3 vC; void main(){ float g = max(0., 1. - abs(vQ.y)) * (1. - vQ.x * vQ.x); gl_FragColor = vec4(vC * g * g, 1.); }' }));
      var rf = inst(NR, ['iP', 'iC', 'iA']), rm = new THREE.Mesh(rf.g, new THREE.ShaderMaterial({ uniforms: { uBend: BEND }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false,
        vertexShader: 'attribute vec4 iP; attribute vec4 iC; attribute vec4 iA; uniform vec4 uBend; varying vec2 vQ; varying vec4 vC; varying float vT; void main(){ vQ = position.xy * 2.; vC = iC; vT = iA.x; vec4 p; if (iA.y > .5) { p = viewMatrix * vec4(iP.xyz + vec3(position.x, 0., position.y) * iP.w, 1.); } else { p = viewMatrix * vec4(iP.xyz, 1.); p.xy += position.xy * iP.w; }' + BD + ' gl_Position = projectionMatrix * p; }',
        fragmentShader: 'varying vec2 vQ; varying vec4 vC; varying float vT; void main(){ float r = length(vQ), w = mix(.22, .05, vT), k = (r - (1. - w)) / w; float g = exp(-k * k * 3.) * step(r, 1.) + .18 * smoothstep(.3, .95, r) * step(r, 1. - w); gl_FragColor = vec4(vC.rgb * g * vC.a, 1.); }' }));
      [pm, sm, rm].forEach(function (m, i) { m.frustumCulled = false; m.renderOrder = 20 + i; scene.add(m); m.visible = false; });
      pools.push({ mesh: pm, inst: pf.g }, { mesh: sm, inst: sf.g }, { mesh: rm, inst: rf.g });
      var chipG = K.build().add(new THREE.TetrahedronGeometry(0.62), { paint: 1, r: 0.5 }).done(), chipB = K.build().add(new THREE.BoxGeometry(1, 1, 1), { paint: 1, r: 0.45 }).done(), conf = K.build().add(new THREE.BoxGeometry(1, 0.62, 0.06), { paint: 1, r: 0.4 }).done(), cm = K.std({ vc: 1, bend: opt.bend, key: 'chip' });
      var sh = [K.pool(chipG, cm, ND, { color: 1, cast: K.hi }), K.pool(chipB, cm, ND >> 1, { color: 1, cast: K.hi }), K.pool(conf, cm, ND >> 1, { color: 1 })];
      var puffs = [], sparks = [], rings = [], shards = [[], [], []], rnd = Math.random;
      function cap(a, n) { if (a.length >= n) a.shift(); }
      function rgb(c) { _c.set(c); return [_c.r, _c.g, _c.b]; }
      // o: c 색, s 시작 크기, s2 끝 크기, l 수명, vx vy vz, a 진하기, hot(0~1 불꽃), drag
      F.puff = function (x, y, z, o) { cap(puffs, NP); puffs.push({ x: x, y: y, z: z, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, s: o.s, s2: o.s2 == null ? o.s * 2.2 : o.s2, l: 0, m: o.l || 0.8, a: o.a == null ? 0.7 : o.a, h: o.hot || 0, c: rgb(o.c || '#ddd'), r: rnd() * 6.28, w: (rnd() - 0.5) * 1.2, sd: rnd() * 9, d: o.drag == null ? 2.5 : o.drag, up: o.up || 0 }); };
      F.spark = function (x, y, z, vx, vy, vz, c, l, w, g) { cap(sparks, NS); sparks.push({ x: x, y: y, z: z, vx: vx, vy: vy, vz: vz, c: c.length === 3 ? c : rgb(c), l: 0, m: l, w: w, g: g == null ? 1 : g }); };
      F.sparks = function (x, y, z, n, spd, c, l, w, g) { var q = rgb(c); n = K.hi ? n : Math.ceil(n * 0.6); for (var i = 0; i < n; i++) { var a = rnd() * 6.283, b = Math.acos(rnd() * 2 - 1), s = spd * (0.35 + rnd() * 0.65); F.spark(x, y, z, Math.cos(a) * Math.sin(b) * s, Math.sin(a) * Math.sin(b) * s, Math.cos(b) * s, q, l * (0.6 + rnd() * 0.4), w, g); } };
      // flat 1이면 바닥에 눕힌 고리
      F.ring = function (x, y, z, r, c, l, flat, k) { cap(rings, NR); rings.push({ x: x, y: y, z: z, r: r, c: rgb(c), l: 0, m: l || 0.4, f: flat ? 1 : 0, k: k || 1 }); };
      // kind 0 조각, 1 네모 조각, 2 색종이
      F.shard = function (kind, x, y, z, vx, vy, vz, s, c, l) { var a = shards[kind]; cap(a, kind ? ND >> 1 : ND); a.push({ x: x, y: y, z: z, vx: vx, vy: vy, vz: vz, s: s, c: new THREE.Color(c), l: 0, m: l || 1.4, rx: rnd() * 6, ry: rnd() * 6, rz: rnd() * 6, wx: (rnd() - 0.5) * 18, wy: (rnd() - 0.5) * 18, k: kind }); };
      F.shards = function (kind, x, y, z, n, spd, s, cols, l, up) { n = K.hi ? n : Math.ceil(n * 0.6); for (var i = 0; i < n; i++) { var a = rnd() * 6.283, b = Math.acos(rnd() * 2 - 1), v = spd * (0.4 + rnd() * 0.6); F.shard(kind, x, y, z, Math.cos(a) * Math.sin(b) * v, Math.sin(a) * Math.sin(b) * v + (up || 0), Math.cos(b) * v, s * (0.5 + rnd() * 0.9), cols[(rnd() * cols.length) | 0], (l || 1.4) * (0.7 + rnd() * 0.5)); } };
      F.boom = function (x, y, z, s, c) { var i, n = K.hi ? 9 : 6; for (i = 0; i < n; i++) { var a = rnd() * 6.28, b = rnd() * 6.28; F.puff(x, y, z, { hot: 1, s: s * 0.5, s2: s * 1.5, l: 0.35 + rnd() * 0.25, vx: Math.cos(a) * s * 2.4, vy: Math.sin(a) * s * 2.4, vz: Math.cos(b) * s * 2, a: 0.95 }); } for (i = 0; i < n; i++) { a = rnd() * 6.28; F.puff(x, y, z, { c: c || '#4a4644', s: s * 0.6, s2: s * 2.4, l: 0.9 + rnd() * 0.6, vx: Math.cos(a) * s * 1.6, vy: Math.sin(a) * s * 1.6 + s, vz: (rnd() - 0.5) * s * 2, a: 0.55, up: s * 1.2 }); } F.sparks(x, y, z, 26, s * 11, '#ffc070', 0.55, s * 0.09); F.ring(x, y, z, s * 5, '#ffd9a0', 0.38, 0, 0.9); };
      F.clear = function () { puffs.length = sparks.length = rings.length = 0; shards.forEach(function (a) { a.length = 0; }); };
      // 세상이 흐르는 게임: 모든 입자를 같이 옮김
      F.shift = function (dx, dy, dz) { [puffs, sparks, rings, shards[0], shards[1], shards[2]].forEach(function (a) { for (var i = 0; i < a.length; i++) { a[i].x += dx; a[i].y += dy; a[i].z += dz; } }); };
      F.step = function (dt) {
        var i, q, t, n = 0, k;
        for (i = puffs.length - 1; i >= 0; i--) { q = puffs[i]; q.l += dt; if (q.l >= q.m) { puffs.splice(i, 1); continue; } k = Math.exp(-q.d * dt); q.vx *= k; q.vy = q.vy * k + q.up * dt; q.vz *= k; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.r += q.w * dt; }
        for (i = 0; i < puffs.length && n < NP; i++) { q = puffs[i]; t = q.l / q.m; var e = 1 - (1 - t) * (1 - t); pf.iP.setXYZW(n, q.x, q.y, q.z, q.s + (q.s2 - q.s) * e); pf.iC.setXYZW(n, q.c[0], q.c[1], q.c[2], q.a * Math.min(1, t * 12) * (1 - t) * (1 - t * 0.4)); pf.iA.setXYZW(n, q.r, q.sd, q.h * (1 - t * 0.75), 0); n++; }
        pf.g.instanceCount = n; pm.visible = n > 0; if (n) pf.iP.needsUpdate = pf.iC.needsUpdate = pf.iA.needsUpdate = true;
        n = 0;
        for (i = sparks.length - 1; i >= 0; i--) { q = sparks[i]; q.l += dt; if (q.l >= q.m) { sparks.splice(i, 1); continue; } q.vy += F.g * q.g * dt; k = Math.exp(-1.6 * dt); q.vx *= k; q.vy *= k; q.vz *= k; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (F.floor != null && q.y < F.floor && q.g) { q.y = F.floor; q.vy *= -0.45; } }
        for (i = 0; i < sparks.length && n < NS; i++) { q = sparks[i]; t = 1 - q.l / q.m; sf.iP.setXYZW(n, q.x, q.y, q.z, q.w * (0.4 + 0.6 * t)); sf.iV.setXYZW(n, q.vx, q.vy, q.vz, 0.035); sf.iC.setXYZW(n, q.c[0], q.c[1], q.c[2], 2.6 * t); n++; }
        sf.g.instanceCount = n; sm.visible = n > 0; if (n) sf.iP.needsUpdate = sf.iV.needsUpdate = sf.iC.needsUpdate = true;
        n = 0;
        for (i = rings.length - 1; i >= 0; i--) { rings[i].l += dt; if (rings[i].l >= rings[i].m) rings.splice(i, 1); }
        for (i = 0; i < rings.length; i++) { q = rings[i]; t = q.l / q.m; e = 1 - Math.pow(1 - t, 3); rf.iP.setXYZW(n, q.x, q.y, q.z, q.r * 2 * (0.15 + 0.85 * e)); rf.iC.setXYZW(n, q.c[0], q.c[1], q.c[2], (1 - t) * (1 - t) * 1.1 * q.k); rf.iA.setXYZW(n, t, q.f, 0, 0); n++; }
        rf.g.instanceCount = n; rm.visible = n > 0; if (n) rf.iP.needsUpdate = rf.iC.needsUpdate = rf.iA.needsUpdate = true;
        for (k = 0; k < 3; k++) {
          var a = shards[k], P = sh[k]; P.begin();
          for (i = a.length - 1; i >= 0; i--) {
            q = a[i]; q.l += dt; if (q.l >= q.m) { a.splice(i, 1); continue; }
            if (k === 2) { var dr = Math.exp(-2.4 * dt); q.vx *= dr; q.vz *= dr; q.vy = q.vy * dr + F.g * 0.22 * dt; q.x += Math.sin(q.l * 7 + q.wx) * q.s * 1.2 * dt; } else q.vy += F.g * dt;
            q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.rx += q.wx * dt; q.ry += q.wy * dt;
            if (F.floor != null && q.y < F.floor + q.s * 0.3 && q.vy < 0) { q.y = F.floor + q.s * 0.3; q.vy *= -0.38; q.vx *= 0.6; q.vz *= 0.6; q.wx *= 0.5; q.wy *= 0.5; }
          }
          for (i = 0; i < a.length; i++) { q = a[i]; t = q.l / q.m; var z = q.s * (t > 0.75 ? (1 - t) * 4 : 1); P.put(q.x, q.y, q.z, q.rx, q.ry, q.rz, z, z, z, q.c); }
          P.end();
        }
      };
    })();

    /* ---------- 화면 후처리 ---------- */
    // K.look: exp 밝기, sat 채도, con 대비, vig 가장자리, bloom 번짐, th 번짐 시작 밝기, tint[r,g,b], blur 빠를 때 번짐(0~1), cx cy 번짐 중심, fade 어두워짐(1 = 그대로), tilt [흐림 크기, 또렷한 높이, 흐려지기 시작, 끝](미니어처 느낌), flash[r,g,b,세기]
    var L = K.look = Object.assign({ exp: 1, sat: 1.05, con: 1.04, vig: 0.28, bloom: 0.5, th: 0.95, tint: [1, 1, 1], blur: 0, cx: 0.5, cy: 0.55, fade: 1, flash: [1, 1, 1, 0], tone: 0, tilt: null }, opt.look || {});
    var post = null, SZ = new THREE.Vector2();
    function makePost() {
      var hf = R.extensions.has('EXT_color_buffer_float') || R.extensions.has('EXT_color_buffer_half_float'), ty = hf ? THREE.HalfFloatType : THREE.UnsignedByteType;
      function rt() { return new THREE.WebGLRenderTarget(4, 4, { type: ty, depthBuffer: false }); }
      var q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.Camera(); q.frustumCulled = false; qs.add(q);
      var vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
      function mat(u, f) { return new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false }); }
      return { main: new THREE.WebGLRenderTarget(4, 4, { type: ty, samples: K.q.msaa ? 4 : 0 }), a: rt(), a2: rt(), b: rt(), b2: rt(), q: q, qs: qs, qc: qc, w: 0, h: 0,
        down: mat({ t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 0 } }, 'uniform sampler2D t; uniform vec2 px; uniform float th; varying vec2 vUv; void main(){ vec3 c = (min(texture2D(t, vUv + px * vec2(-1., -1.)).rgb, 12.) + min(texture2D(t, vUv + px * vec2(1., -1.)).rgb, 12.) + min(texture2D(t, vUv + px * vec2(-1., 1.)).rgb, 12.) + min(texture2D(t, vUv + px).rgb, 12.)) * .25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * (th > 0. ? max(0., l - th) / max(l, .001) : 1.), 1.); }'),
        blur: mat({ t: { value: null }, d: { value: new THREE.Vector2() } }, 'uniform sampler2D t; uniform vec2 d; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb * .227; c += (texture2D(t, vUv + d * 1.385).rgb + texture2D(t, vUv - d * 1.385).rgb) * .316; c += (texture2D(t, vUv + d * 3.231).rgb + texture2D(t, vUv - d * 3.231).rgb) * .0703; gl_FragColor = vec4(c, 1.); }'),
        out: mat({ t: { value: null }, a: { value: null }, b: { value: null }, uN: { value: noiseTex }, uB: { value: 0 }, uE: { value: 1 }, uG: { value: new THREE.Vector4() }, uTi: { value: new THREE.Vector3(1, 1, 1) }, uF: { value: new THREE.Vector4() }, uC: { value: new THREE.Vector3() }, uTone: { value: 0 }, uTS: { value: new THREE.Vector4() } },
          'uniform sampler2D t, a, b, uN; uniform float uB, uE, uTone; uniform vec4 uG, uF; uniform vec3 uTi, uC; uniform vec4 uTS; varying vec2 vUv;\n' +
          'vec3 aces(vec3 v){ v *= .6; vec3 q = v * (v * 2.51 + .03) / (v * (v * 2.43 + .59) + .14); return clamp(q, 0., 1.); }\n' +
          'vec3 neu(vec3 c){ float s = .8 - .04, d = .15; float x = min(c.r, min(c.g, c.b)); float o = x < .08 ? x - 6.25 * x * x : .04; c -= o; float p = max(c.r, max(c.g, c.b)); if (p < s) return c; float dd = 1. - s; float np = 1. - dd * dd / (p + dd - s); c *= np / p; float g = 1. - 1. / (d * (p - np) + 1.); return mix(c, vec3(np), g); }\n' +
          'void main(){ vec2 uv = vUv, dd = uv - uC.xy; vec3 c = texture2D(t, uv).rgb;\n' +
          ' if (uC.z > .002) { float r = dot(dd, dd); float k = uC.z * smoothstep(.02, .5, r); for (int i = 1; i < 7; i++) c += texture2D(t, uv - dd * k * float(i) * .028).rgb; c /= 7.; }\n' +
          ' if (uTS.x > .0002) { float k = smoothstep(uTS.z, uTS.w, abs(uv.y - uTS.y)); if (k > .01) { vec2 r = vec2(uTS.x, uTS.x) * k; r.x *= float(textureSize(t, 0).y) / float(textureSize(t, 0).x); for (int i = 1; i < 11; i++) { float f = float(i), g = f * 2.39996; c += texture2D(t, uv + r * sqrt(f / 10.) * vec2(cos(g), sin(g))).rgb; } c /= 11.; } }\n' +
          ' if (uB > 0.) c += (texture2D(a, uv).rgb * .5 + texture2D(b, uv).rgb * .6) * uB;\n' +
          ' c *= uE * uTi; vec2 e = (vUv - .5) * 2.; c *= 1. - uG.z * smoothstep(.45, 1.9, dot(e, e));\n' +
          ' c = uTone > .5 ? neu(c) : aces(c); float l = dot(c, vec3(.299, .587, .114)); c = mix(vec3(l), c, uG.x); c = clamp((c - .42) * uG.y + .42, 0., 1.);\n' +
          ' c = mix(c, uF.rgb, uF.a) * uG.w; c = mix(c * 12.92, 1.055 * pow(max(c, vec3(.0001)), vec3(1. / 2.4)) - .055, step(.0031308, c)); c += (texture2D(uN, gl_FragCoord.xy / 256.).a - .5) / 200.; gl_FragColor = vec4(c, 1.); }') };
    }
    K.render = function () {
      var r = R, p = post || (post = makePost()); r.getDrawingBufferSize(SZ);
      if (p.w !== SZ.x || p.h !== SZ.y) { p.w = SZ.x; p.h = SZ.y; p.main.setSize(p.w, p.h); var aw = Math.max(8, p.w >> 2), ah = Math.max(8, p.h >> 2), bw = Math.max(4, Math.round(p.w / 14)), bh = Math.max(4, Math.round(p.h / 14)); p.a.setSize(aw, ah); p.a2.setSize(aw, ah); p.b.setSize(bw, bh); p.b2.setSize(bw, bh); }
      function pass(m, dst) { p.q.material = m; r.setRenderTarget(dst); r.render(p.qs, p.qc); }
      function blur(x, y) { var u = p.blur.uniforms; u.t.value = x.texture; u.d.value.set(1 / x.width, 0); pass(p.blur, y); u.t.value = y.texture; u.d.value.set(0, 1 / x.height); pass(p.blur, x); }
      r.setRenderTarget(p.main); r.render(scene, X.camera || K.cam); K.stat = [r.info.render.calls, r.info.render.triangles];
      var am = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
      var bl = K.q.bloom && L.bloom > 0, d = p.down.uniforms;
      if (bl) { d.t.value = p.main.texture; d.px.value.set(1 / p.w, 1 / p.h); d.th.value = L.th; pass(p.down, p.a); blur(p.a, p.a2); d.t.value = p.a.texture; d.px.value.set(1 / p.a.width, 1 / p.a.height); d.th.value = 0; pass(p.down, p.b); blur(p.b, p.b2); blur(p.b, p.b2); }
      var u = p.out.uniforms; u.t.value = p.main.texture; u.a.value = p.a.texture; u.b.value = p.b.texture; u.uB.value = bl ? L.bloom : 0; u.uE.value = L.exp; u.uTone.value = L.tone; u.uG.value.set(L.sat, L.con, L.vig, L.fade); u.uTi.value.fromArray(L.tint); u.uF.value.fromArray(L.flash); u.uC.value.set(L.cx, L.cy, L.blur); if (L.tilt) u.uTS.value.fromArray(L.tilt); else u.uTS.value.x = 0;
      pass(p.out, null); r.shadowMap.autoUpdate = am;
    };

    /* 나중에 나올 물체까지 한 번씩 그려 셰이더를 만들어 둠. vis: 평소 숨겨 둔 물체들 */
    K.warm = function (vis) {
      return function (r, done) {
        var sv = [], hid = [];
        pools.forEach(function (P) { sv.push([P, P.inst ? P.inst.instanceCount : P.mesh.count, P.mesh.visible]); if (P.inst) P.inst.instanceCount = 1; else { P.mesh.count = 1; _m.makeTranslation(0, -99999, 0).toArray(P.mesh.instanceMatrix.array, 0); P.mesh.instanceMatrix.needsUpdate = true; } P.mesh.visible = true; });
        scene.traverse(function (o) { if (!o.visible) { hid.push(o); o.visible = true; } });
        try { if (X.warmState) X.warmState(); K.render(); } catch (e) { if (window.console) console.warn('미리 그리기 실패', e); }
        sv.forEach(function (s) { if (s[0].inst) s[0].inst.instanceCount = s[1]; else s[0].mesh.count = s[1]; s[0].mesh.visible = s[2]; }); hid.forEach(function (o) { o.visible = false; });
        done();
      };
    };

    /* 카메라 → 게임 좌표(2D 글자 위치) */
    K.proj = function (x, y, z) { _v.set(x, y, z).project(X.camera || K.cam); return [(_v.x + 1) / 2 * X.S.W, (1 - _v.y) / 2 * X.S.H]; };
    // 부드럽게 따라가기 (프레임 속도와 상관없이 같은 느낌)
    K.damp = function (a, b, k, dt) { return b + (a - b) * Math.exp(-k * dt); };
    // 진행값 t(0~1) → 튀어나오는 곡선
    K.back = function (t) { t = A.clamp(t, 0, 1) - 1; return 1 + 2.70158 * t * t * t + 1.70158 * t * t; };
    K.tick = function (dt) { T.value += dt; K.fx.step(dt); L.flash[3] = Math.max(0, L.flash[3] - dt * 3); };
    if (THREE.ColorManagement) THREE.ColorManagement.enabled = true;
    void slowBefore; X.kit = K;
    return K;
  };
})();
