/* 솔리테어 3D 장면: 등불 아래 초록 펠트 탁자와 종이 카드. 규칙은 docs/tools/games/solitaire.js. 카드가 놓이는 면이 z = 0 입니다. */
Arcade.G3D.define('solitaire', function (X) {
  'use strict';
  var A = Arcade, K = A.TableKit(X, { eye: [0.5, 0.96, 1.4], sky: 0xfff6e6, ground: 0x3a5a44, key: 0xffe9c4, keyI: 2.0, hemi: 1.2, dir: [-0.5, 0.8, 1.35], envTop: '#fff2dc', envLow: '#2c4a36', shades: 40 }), T = X.THREE;
  K.floor(K.mat({ s: K.surf.felt({ a: '#3f8d63', b: '#2a6a48' }), r: 0.95, env: 0.12, bump: 1.4 }), 0, 300);
  /* 등불 빛 웅덩이와 가장자리 어둠 */
  var glow = K.cards(K.softTex, 2, { order: 1, add: true }), dark = K.cards(K.draw(256, 256, function (x) { var g = x.createRadialGradient(128, 128, 70, 128, 128, 180); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); }), 1, { order: 1 });
  /* 아래쪽 나무 난간 (세로 화면의 단추 자리) */
  var rail = new T.Group(); X.scene.add(rail);
  (function () {
    var g = K.rbox(900, 420, 40, 16, 3), u = g.attributes.uv, p = g.attributes.position, i; for (i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / 460, (p.getY(i) + p.getZ(i)) / 460);
    K.mesh(g, K.mat({ s: K.surf.wood({ a: '#9a5f36', b: '#5e3319', rings: 5, seed: 23 }), r: 0.4, env: 0.7, bump: 0.8 }), 0, 210, 6, { cast: true, to: rail });
    var br = K.mat({ color: 0xe0b45e, r: 0.3, m: 0.85, env: 1.2 }), L = []; L.push([K.rbox(900, 3.4, 3, 1.4, 1), '#ffffff', 0, -10, 26.5]); for (i = -4; i <= 4; i++) L.push([K.disc(5, 4, 2, 18), '#ffffff', i * 62, -10, 26]);
    K.mesh(K.merge(L), br, 0, 0, 0, { to: rail });
  })();
  /* 가로 화면 왼쪽 빈자리의 찻잔 */
  var cup = K.mesh(K.merge([[K.lathe([[0, 3], [30, 3], [47, 9], [50, 9], [50, 7], [31, 0], [0, 0]], 40), '#f4ecdc'], [K.lathe([[43, 8.4], [46, 9.4], [47.5, 9.4], [45, 8]], 40), '#c79a45'], [K.lathe([[0, 5], [16, 5], [27, 20], [30, 36], [32, 37], [32.5, 35], [29, 18], [18, 3], [0, 3]], 40), '#f8f1e2'], [K.lathe([[30, 36.5], [31.5, 38], [33, 36.5]], 40), '#c79a45'], [new T.CircleGeometry(29.6, 36), '#a8521e', 0, 0, 31], [new T.TorusGeometry(11, 2.8, 8, 20), '#f8f1e2', 37, 0, 20, Math.PI / 2, 0, 0]]), K.mat({ vertexColors: true, r: 0.25, env: 0.9 }), 0, 0, 0, { cast: true });
  /* 자리 표시: 금실로 수놓은 테두리 */
  var W0 = 70, H0 = 98, V0 = null, slots = {}, front, rear, shadow;
  function slotPool(name, f) { return slots[name] = K.cards(K.draw(210, 294, function (x) { x.scale(3, 3); x.strokeStyle = '#fff'; x.lineWidth = 1.7; x.setLineDash([5, 3]); A.rr(x, 2.5, 2.5, 65, 93, 6); x.stroke(); x.setLineDash([]); x.fillStyle = '#fff'; if (f) f(x); }), 8, { order: 2 }); }
  function build(V) {
    V0 = V; [0, 1, 2, 3].forEach(function (s) { slotPool('s' + s, function (x) { V.suit(x, s, 35, 49, 17); }); }); slotPool('e');
    slotPool('k', function (x) { x.font = '800 30px "Pretendard Variable",system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('K', 35, 50); });
    slotPool('r', function (x) { x.strokeStyle = '#fff'; x.lineWidth = 4; x.beginPath(); x.arc(35, 49, 13, 0.6, 5.6); x.stroke(); x.beginPath(); x.moveTo(41, 30); x.lineTo(52, 40); x.lineTo(38, 45); x.fill(); });
    var sh = new T.Shape(), r = 7, a = W0 / 2, b = H0 / 2; sh.moveTo(-a + r, -b); sh.lineTo(a - r, -b); sh.quadraticCurveTo(a, -b, a, -b + r); sh.lineTo(a, b - r); sh.quadraticCurveTo(a, b, a - r, b); sh.lineTo(-a + r, b); sh.quadraticCurveTo(-a, b, -a, b - r); sh.lineTo(-a, -b + r); sh.quadraticCurveTo(-a, -b, -a + r, -b);
    var g = new T.ShapeGeometry(sh, 5), u = g.attributes.uv, p = g.attributes.position; for (var i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / W0 + 0.5, p.getY(i) / H0 + 0.5);
    var g2 = g.clone().rotateY(Math.PI);
    front = K.pool(g, K.atlasMat(8, 256, function (x, n, q) { x.scale(q / 70, q / 98); if (n < 52) V.face(x, n / 13 | 0, n % 13); }, { r: 0.8, env: 0.12 }), 420, { atlas: 8 });
    rear = K.pool(g2, K.mat({ map: K.draw(256, 358, function (x) { x.scale(256 / 70, 358 / 98); V.back(x); }), r: 0.7, env: 0.2 }), 420);
    shadow = K.cards(K.draw(128, 160, function (x) { try { x.filter = 'blur(6px)'; } catch (e) {} x.fillStyle = '#fff'; A.rr(x, 15, 15, 98, 130, 12); x.fill(); }), 120, { order: 3 });
  }
  /* 카드마다 움직임을 이어 감 */
  var C = [], i, wait = 0, chain = []; for (i = 0; i < 52; i++) C.push({ x: 0, y: 0, z: 0, a: Math.PI, hold: 0, vx: 0, fly: null, on: false });
  function put(cd, x, y, z, up, held, sh) {
    var c = C[cd.s * 13 + cd.r]; if (c.fly) return; c.tx = x; c.ty = y; c.tz = z; c.ta = up ? 0 : Math.PI; c.held = !!held; c.sh = sh !== false; c.id = cd.s * 13 + cd.r;
    if (!c.on) { c.on = true; c.x = x; c.y = y; c.z = z; c.a = c.ta; }
  }
  K.layout(function (st) {
    var W = X.W, H = X.H; rail.visible = !st.land; rail.position.set(W / 2, -852, 0); cup.visible = st.land; cup.position.set(62, -500, 0); cup.rotation.z = -0.5; C.forEach(function (c) { c.on = false; });
  });
  function draw(st, dt) {
    if (!front) build(st);
    while (st.ev.length) event(st.ev.shift(), st);
    var w = st.CW, h = st.CH, k = w / W0, W = X.W, H = X.H, cx = w / 2, cy = h / 2, f, t, n, q, col, d = st.st, dg = st.drag, xy;
    glow.add(W * 0.5, H * (st.land ? 0.42 : 0.4), 0.05, W * 1.7, H * 1.25, '#ffdf9a', 0.17); dark.add(W / 2, H / 2, 0.06, W * 1.9, H * 1.6, '#04170c', 0.55);
    if (!d) return;
    function slot(name, x, y) { slots[name].add(x + cx, y + cy, 0.12, w, h, '#ecd6a0', 0.5); }
    xy = st.stockXY(); slot(d.stock.length ? 'e' : 'r', xy[0], xy[1]);
    if (!d.stock.length) slots.r.add(xy[0] + cx, xy[1] + cy, 0.12, w, h, '#ffe9b4', 0.35 + 0.25 * Math.sin(K.time * 3));
    d.stock.forEach(function (c, n) { put(c, xy[0] + cx + n * 0.12, xy[1] + cy - n * 0.1, 0.5 + n * 0.3, false, false, n === 0); });
    var wp = st.wasteXY(), wn = d.waste.length; slot('e', wp[0], wp[1]);
    d.waste.forEach(function (c, n) { if (dg && dg.src.from === 'waste' && n === wn - 1) return; put(c, wp[0] + cx + Math.max(0, n - Math.max(0, wn - 3)) * 14, wp[1] + cy, 0.5 + n * 0.25, true, false, n > wn - 4); });
    for (f = 0; f < 4; f++) { q = st.foundXY(f); slot('s' + f, q[0], q[1]); d.found[f].forEach(function (c, n) { if (dg && dg.src.from === 'found' && dg.src.i === f && n === d.found[f].length - 1) return; put(c, q[0] + cx, q[1] + cy, 0.5 + n * 0.3, true, false, n === 0); }); }
    for (t = 0; t < 7; t++) { slot('k', st.px(t), st.TY); col = d.tab[t]; for (n = 0; n < col.length; n++) { if (dg && dg.src.from === 'tab' && dg.src.i === t && n >= dg.src.k) break; put(col[n], st.px(t) + cx, st.tabY(col, n) + cy, 0.5 + n * 0.6, col[n].up); } }
    if (dg) dg.cards.forEach(function (c, n) { put(c, dg.x - dg.ox + cx, dg.y - dg.oy + cy + n * st.dgap, 34 + n * 0.8, true, true); });
    // 이겼을 때: 모은 카드가 차례로 튀어 나감
    if (chain.length) { wait -= dt; while (wait <= 0 && chain.length) { wait += 0.055; var c0 = C[chain.shift()]; c0.fly = { vx: (Math.random() < 0.5 ? -1 : 1) * (120 + Math.random() * 260), vy: -260 - Math.random() * 260, wz: A.rand(-2, 2), rz: 0, tr: [], tt: 0 }; c0.z = 60 + (52 - chain.length) * 1.2; } }
    for (i = 0; i < 52; i++) {
      var c = C[i]; if (!c.on) continue;
      if (c.fly) {
        q = c.fly; q.vy += 1500 * dt; c.x += q.vx * dt; c.y += q.vy * dt; q.rz += q.wz * dt; if (c.y > H - 60 && q.vy > 0) { c.y = H - 60; q.vy *= -0.78; q.wz *= -0.8; K.burst(c.x, H - 14, 20, '#ffe9b4', 2, 'puff', { spd: 60, up: 20, size: 26, life: 0.4, o: 0.3 }); }
        q.tt -= dt; if (q.tt <= 0) { q.tt = 0.045; q.tr.push([c.x, c.y, q.rz]); if (q.tr.length > 5) q.tr.shift(); }
        if (c.x < -80 || c.x > W + 80) continue;
        q.tr.forEach(function (p, n) { front.add(p[0], p[1], c.z - (5 - n) * 0.9, { s: k, rz: p[2], t: i }); }); front.add(c.x, c.y, c.z, { s: k, rz: q.rz, t: i }); continue;
      }
      if (c.hold > 0) c.hold -= dt; else {
        var e = 1 - Math.exp(-dt * (c.held ? 38 : 15)), ox = c.x; c.x += (c.tx - c.x) * e; c.y += (c.ty - c.y) * e; c.a += (c.ta - c.a) * (1 - Math.exp(-dt * 13)); c.vx += ((dt > 0 ? (c.x - ox) / dt : 0) - c.vx) * Math.min(1, dt * 12);
        if (Math.abs(c.tx - c.x) + Math.abs(c.ty - c.y) < 0.3) { c.x = c.tx; c.y = c.ty; } if (Math.abs(c.a - c.ta) < 0.01) c.a = c.ta;
      }
      var ds = Math.hypot(c.tx - c.x, c.ty - c.y), sn = Math.abs(Math.sin(c.a)), lift = c.held ? 0 : Math.min(80, ds * 0.55), z = c.tz + lift + sn * w * 0.5, x = c.x, y = c.y;
      if (c.hold > 0) z = c.tz;
      if (z > 20) { var a = K.at(x, y, z); x -= a.x - x; y -= a.y - y; } // 들린 카드도 손가락 자리에 보이게
      var tilt = A.clamp(c.vx / 2600, -0.3, 0.3), fr = Math.cos(c.a) > 0, o = { s: k, ry: c.a + (fr ? tilt : -tilt), t: i };
      (fr ? front : rear).add(x, y, z, o);
      if (c.sh || z > 20) shadow.add(x + 1 + z * 0.2, y + 3 + z * 0.25, z > 20 ? 0.4 + (c.held ? 6 : 3) : z - 0.28, w * 1.24, h * 1.2, '#04140a', z > 20 ? 0.32 : 0.42);
    }
  }
  function event(e, st) {
    var i, xy = st.stockXY(), d = st.st, n = 0, k, t, w = st.CW / 2, h = st.CH / 2;
    if (e.k === 'deal') {
      chain = []; K.clearFx(); C.forEach(function (c) { c.fly = null; c.on = true; c.x = xy[0] + w; c.y = xy[1] + h; c.a = Math.PI; c.hold = 0; c.vx = 0; });
      for (k = 0; k < 7; k++) for (t = k; t < 7; t++) C[d.tab[t][k].s * 13 + d.tab[t][k].r].hold = 0.05 + n++ * 0.028;
    } else if (e.k === 'redeal') d.stock.forEach(function (c, i) { C[c.s * 13 + c.r].hold = i * 0.012; });
    else if (e.k === 'found') { xy = st.foundXY(e.i); K.ring(xy[0] + w, xy[1] + h, 14, '#ffe08a', 90, 0.45, 0.7); K.burst(xy[0] + w, xy[1] + h, 20, ['#ffe08a', '#fff4d0'], e.n === 13 ? 40 : 7, 'star', { spd: e.n === 13 ? 380 : 180, up: 120, size: e.n === 13 ? 36 : 22, life: e.n === 13 ? 1.1 : 0.6 }); if (e.n === 13) { K.kick(0, 200, -400); K.burst(xy[0] + w, xy[1] + h, 40, ['#c8443a', '#e9c46a', '#f4efe2', '#2f5878'], 50, 'conf', { spd: 420, up: 420, size: 13, life: 1.8 }); } }
    else if (e.k === 'win') { for (i = 12; i >= 0; i--) for (k = 0; k < 4; k++) { t = d.found[k][i]; if (t) chain.push(t.s * 13 + t.r); } wait = 0.5; K.kick(0, 260, -600); for (i = 0; i < 4; i++) K.burst(X.W * (0.15 + i * 0.23), X.H * 0.35, 60, ['#c8443a', '#e9c46a', '#f4efe2', '#7fc297'], 40, 'conf', { spd: 420, up: 520, size: 14, life: 2.6 }); }
  }
  return K.scene(draw);
});
