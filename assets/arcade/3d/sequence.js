/* 빛 순서 기억 3D 장면: 저녁 연못에 띄운 연꽃 등불. 규칙은 docs/tools/games/sequence.js. 물 윗면이 z = 0 입니다. */
Arcade.G3D.define('sequence', function (X) {
  'use strict';
  var A = Arcade, K = A.TableKit(X, { eye: [0.5, 1.05, 1.25], sky: 0xa9c4e8, ground: 0x3a5a62, key: 0xffd9b0, keyI: 1.25, hemi: 1.0, dir: [-0.8, 0.5, 1.0], envTop: '#a8bfe0', envLow: '#28465a', shades: 40 }), T = X.THREE, i0;
  /* 물: 노을 비친 결, 등불 빛, 동그란 물결 */
  var U = { uT: { value: 0 }, uL: { value: [] }, uC: { value: [] }, uR: { value: [] } }; for (i0 = 0; i0 < 6; i0++) { U.uL.value.push(new T.Vector3()); U.uC.value.push(new T.Color()); } for (i0 = 0; i0 < 8; i0++) U.uR.value.push(new T.Vector3(0, 0, 9));
  var water = new T.Mesh(new T.PlaneGeometry(3600, 3600), new T.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec2 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform float uT; uniform vec3 uL[6]; uniform vec3 uC[6]; uniform vec3 uR[8]; varying vec2 vP;\nfloat h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }\nfloat n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }\nvoid main(){ vec2 p = vP; float w = n(vec2(p.x * 0.011 + uT * 0.12, p.y * 0.034 - uT * 0.1)) + n(vec2(p.x * 0.02 - uT * 0.16, p.y * 0.06 + uT * 0.07)) * 0.6; vec2 off = vec2(0.0);\n for (int i = 0; i < 8; i++) { float d = distance(p, uR[i].xy), r = uR[i].z * 190.0, a = exp(-uR[i].z * 2.2) * exp(-pow((d - r) / 16.0, 2.0)); w += a * 1.1 * step(uR[i].z, 3.0); }\n vec3 c = mix(vec3(0.030, 0.085, 0.130), vec3(0.075, 0.190, 0.235), clamp(w * 0.62, 0.0, 1.0)); c += vec3(0.55, 0.42, 0.36) * smoothstep(1.12, 1.45, w) * 0.42;\n for (int i = 0; i < 6; i++) { vec2 q = p - uL[i].xy; q.y *= q.y < 0.0 ? 0.55 : 1.0; float d = length(q) / 130.0; c += uC[i] * uL[i].z * exp(-d * d * 1.5) * (0.55 + 0.6 * w); }\n gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n }' })); water.position.set(400, -480, 0); X.scene.add(water);
  /* 연꽃 등 */
  function petalG(l, w, up) { var g = new T.SphereGeometry(1, 20, 14), p = g.attributes.position, i; for (i = 0; i < p.count; i++) { var x = p.getX(i), y = p.getY(i), z = p.getZ(i), u = (x + 1) / 2; p.setXYZ(i, u * l, y * w * (1 - Math.pow(u, 5) * 0.4), z * 2.4 + Math.pow(u, 1.6) * up - Math.abs(y) * Math.abs(y) * 0 + y * y * 5); } g.computeVertexNormals(); return g; }
  var pm = K.mat({ r: 0.6, env: 0.35 }), outer = K.pool(petalG(64, 21, 14), pm, 80), inner = K.pool(petalG(47, 17, 24), pm, 80), leafP = K.pool(new T.CircleGeometry(1, 30, 0.2, 5.9), K.mat({ color: 0x3f7d4e, r: 0.7, env: 0.3, side: T.DoubleSide }), 40, { cast: false }), cup = K.pool(K.lathe([[0, 18], [22, 18], [25, 40], [23, 42], [0, 42]], 32), K.mat({ r: 0.5, env: 0.2 }), 6);
  var halo = K.cards(K.softTex, 30, { order: 20, add: true });
  /* 가운데 큰 연잎 */
  var pad = K.mesh((function () { var s = new T.Shape(); s.moveTo(0, 0); for (var i = 0; i <= 60; i++) { var a = 1.65 + 0.12 + i / 60 * 6.04; s.lineTo(Math.cos(a) * (90 + Math.sin(i * 0.9) * 1.8), Math.sin(a) * (90 + Math.sin(i * 0.9) * 1.8)); } s.closePath(); return new T.ExtrudeGeometry(s, { depth: 3, bevelEnabled: true, bevelSize: 2, bevelThickness: 2, bevelSegments: 2, curveSegments: 4 }); })(), K.mat({ map: K.draw(256, 256, function (x) { x.fillStyle = '#3f8052'; x.fillRect(0, 0, 256, 256); var g = x.createRadialGradient(128, 128, 10, 128, 128, 128); g.addColorStop(0, '#5a9a62'); g.addColorStop(0.5, '#3f8052'); g.addColorStop(1, '#2f6844'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); x.strokeStyle = 'rgba(150,205,140,.55)'; x.lineWidth = 2; for (var i = 0; i < 16; i++) { x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.cos(i * 0.3927) * 128, 128 + Math.sin(i * 0.3927) * 128); x.stroke(); } }), r: 0.55, env: 0.45 }), 0, 0, 2, { cast: true });
  (function () { var u = pad.geometry.attributes.uv, i; for (i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 184 + 0.5, u.getY(i) / 184 + 0.5); })();
  /* 물가: 돌과 부들, 잉어, 반딧불 */
  var bank = [], bm = K.mat({ vertexColors: true, r: 0.85, env: 0.25 }); function clump(sd) { var L = [], i, a; for (i = 0; i < 5; i++) { a = K.rnd(sd + i) * 6.28; L.push([new T.IcosahedronGeometry(16 + K.rnd(sd + i + 9) * 18, 2), ['#6d7480', '#858b93', '#5a616d'][i % 3], Math.cos(a) * 40 * K.rnd(sd + i + 20), Math.sin(a) * 26 * K.rnd(sd + i + 30), -2, 0, 0, a, 1.2, 0.85, 0.7]); } for (i = 0; i < 9; i++) { a = (K.rnd(sd + i + 50) - 0.5) * 0.9; var x = (K.rnd(sd + i + 60) - 0.5) * 80, h = 60 + K.rnd(sd + i + 70) * 46; L.push([new T.CylinderGeometry(1.1, 2.2, h, 6), i % 2 ? '#5d8a50' : '#477447', x + Math.sin(-a) * h / 2, 18 + h * 0.42, 24, 0.75, 0, a]); if (i % 3 === 0) L.push([new T.CapsuleGeometry(4, 18, 4, 10), '#7a4a2a', x + Math.sin(-a) * h, 16 + h * 0.82, 52, 0.75, 0, a]); } return K.merge(L); }
  for (i0 = 0; i0 < 4; i0++) bank.push(K.mesh(clump(i0 * 97 + 3), bm, 0, 0, 0, { cast: true }));
  var fishG = K.merge([[new T.SphereGeometry(1, 16, 10), '#ffffff', 0, 0, 0, 0, 0, 0, 30, 9, 4], [new T.CircleGeometry(12, 3), '#ffffff', -34, 0, 0, 0, 0, 0, 1, 1, 1], [new T.CircleGeometry(9, 3), '#ffffff', 8, 9, 0, 0, 0, 2, 1, 1, 1], [new T.CircleGeometry(9, 3), '#ffffff', 8, -9, 0, 0, 0, -2, 1, 1, 1]]), fish = K.pool(fishG, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.5, side: T.DoubleSide }), 4, { cast: false, recv: false }), F = [{ a: 0, c: '#e8743a', d: 1 }, { a: 2.4, c: '#f3e6d6', d: -1 }, { a: 4.4, c: '#d9512c', d: 1 }];

  var glow = [0, 0, 0, 0, 0, 0], bob = [0, 0, 0, 0, 0, 0], come = [0, 0, 0, 0, 0, 0], ri = 0, all = 0, bad = 0, tc = new T.Color(), cc = [], warm = new T.Color('#fff0c0'), leafs = [];
  for (i0 = 0; i0 < 20; i0++) cc.push(new T.Color());
  function ripple(x, y) { U.uR.value[ri].set(x, -y, 0); ri = (ri + 1) % 8; }
  K.layout(function (st) {
    pad.position.set(st.CX, -st.CY, 2); pad.scale.set(st.K, st.K, 1); pad.rotation.z = -0.8; var l = st.land, at = l ? [[30, 60], [770, 90], [40, 680], [764, 690]] : [[60, 930], [486, 914], [22, 168], [516, 196]]; bank.forEach(function (b, i) { b.position.set(at[i][0], -at[i][1], 0); b.scale.setScalar(l ? 0.8 : 0.95); });
    leafs = []; for (var i = 0; i < 14; i++) leafs.push({ x: l ? (i % 2 ? 20 + K.rnd(i) * 90 : X.W - 20 - K.rnd(i) * 90) : 20 + K.rnd(i) * (X.W - 40), y: l ? K.rnd(i + 30) * X.H : i % 2 ? 130 + K.rnd(i + 30) * 80 : 800 + K.rnd(i + 30) * 150, s: 14 + K.rnd(i + 60) * 18, r: K.rnd(i + 90) * 6 });
  });
  function draw(st, dt) {
    while (st.ev.length) event(st.ev.shift(), st);
    var i, j, p, n = st.pads.length, k = st.K * (n > 4 ? 0.98 : 1.14), t = K.time; U.uT.value = t; U.uR.value.forEach(function (r) { r.z += dt; }); all = Math.max(0, all - dt); bad = Math.max(0, bad - dt);
    if (Math.random() < dt * 0.4) ripple(Math.random() * X.W, Math.random() * X.H);
    for (i = 0; i < 6; i++) {
      p = st.pads[i]; if (!p) { U.uL.value[i].z = 0; come[i] = 0; continue; } come[i] = Math.min(1, come[i] + dt * 1.6);
      var m = (p.a0 + p.a1) / 2, x = st.CX + Math.cos(m) * st.R * st.K, y = st.CY + Math.sin(m) * st.R * st.K, on = st.lit[i] > 0 || all > 0 && Math.sin(t * 14 - i * 1.05) > 0.2; if (p.x == null) { p.x = x; p.y = y; }
      glow[i] += ((on ? 1 : 0) - glow[i]) * Math.min(1, dt * (on ? 26 : 7)); bob[i] = Math.max(0, bob[i] - dt * 3); var v = glow[i], z = Math.sin(t * 1.3 + i * 1.7) * 1.6 - Math.sin(bob[i] * Math.PI) * 9 - (1 - come[i]) * 60, s = k * (0.7 + 0.3 * come[i]) * (1 + v * 0.07), base = K.color(st.COLS[i]), idle = st.input ? 0.62 : 0.5;
      tc = cc[i * 3]; tc.copy(base).multiplyScalar(idle + v * 1.5); tc.lerp(warm, v * 0.16); if (bad > 0) tc.multiplyScalar(0.6 + 0.4 * (1 - bad)); var tc2 = cc[i * 3 + 1]; tc2.copy(base).lerp(warm, 0.22).multiplyScalar(idle * 1.12 + v * 1.7);
      for (j = 0; j < 9; j++) outer.add(x, y, z + 5, { s: s, rz: j * 0.698 + i, c: tc }); for (j = 0; j < 7; j++) inner.add(x, y, z + 9, { s: s, rz: j * 0.8976 + i + 0.3, c: tc2 });
      var c3 = cc[i * 3 + 2]; c3.copy(warm).multiplyScalar(0.72 + v * 0.9); cup.add(x, y, z, { s: s, c: c3 }); leafP.add(x + 6, y + 8, 1.4, { s: 74 * s, rz: i * 1.3 });
      U.uL.value[i].set(x, -y, 0.05 + v * 0.95); U.uC.value[i].copy(base); if (v > 0.02) { halo.add(x, y, 48, 330 * k, 330 * k, st.COLS[i], v * 0.42); halo.add(x, y, 50, 120 * k, 120 * k, '#fff0c0', v * 0.5); }
    }
    leafs.forEach(function (l, i) { leafP.add(l.x + Math.sin(t * 0.4 + i) * 3, l.y, 1, { s: l.s, rz: l.r + Math.sin(t * 0.2 + i) * 0.2, c: i % 3 ? '#cfe8c4' : '#ffffff' }); });
    F.forEach(function (f, i) { f.a += dt * (0.13 + i * 0.03) * f.d; var rx = X.W * (0.38 + i * 0.05), ry = X.H * (0.36 + i * 0.05), a = f.a, x = X.W / 2 + Math.cos(a) * rx, y = X.H / 2 + Math.sin(a * 1.0) * ry, dx = -Math.sin(a) * rx * f.d, dy = Math.cos(a) * ry * f.d; fish.add(x, y, 0.6, { s: 1, rz: Math.atan2(-dy, dx) + Math.sin(t * 5 + i) * 0.12, c: f.c }); });
    for (i = 0; i < 9; i++) { var q = t * 0.22 + i * 2.1, a2 = 0.5 + 0.5 * Math.sin(t * 2.2 + i * 1.9); halo.add(X.W * (0.5 + 0.47 * Math.sin(q * 1.1 + i)), X.H * (0.5 + 0.46 * Math.cos(q * 0.8 + i * 2)), 90, 22, 22, '#ffe58a', a2 * 0.75); }
  }
  function center(st, i) { var p = st.pads[i]; if (!p) return [st.CX, st.CY]; var m = (p.a0 + p.a1) / 2; return [st.CX + Math.cos(m) * st.R * st.K, st.CY + Math.sin(m) * st.R * st.K]; }
  function event(e, st) {
    var q, i;
    if (e.k === 'light') { bob[e.i] = 1; q = center(st, e.i); ripple(q[0], q[1]); K.burst(q[0], q[1], 50, ['#fff0c0', st.COLS[e.i]], 5, 'star', { spd: 110, up: 160, size: 20, life: 0.7 }); }
    else if (e.k === 'ok') { all = 0.55; ripple(st.CX, st.CY); K.burst(st.CX, st.CY, 20, ['#fff0c0', '#ffd98a'], 14, 'star', { spd: 300, up: 200, size: 24, life: 0.8 }); }
    else if (e.k === 'five') { K.kick(0, 200, -420); for (i = 0; i < 4; i++) K.burst(X.W * (0.2 + i * 0.2), st.CY, 60, st.COLS, 20, 'conf', { spd: 420, up: 460, size: 14, life: 2.2 }); }
    else if (e.k === 'miss') K.kick(260, 0, 0); else if (e.k === 'fail') { bad = 1.3; K.kick(460, 0, 0); for (i = 0; i < 4; i++) ripple(st.CX + A.rand(-160, 160), st.CY + A.rand(-160, 160)); }
  }
  return K.scene(draw);
});
