/* 색칠 롤링 3D 장면 (규칙·카메라 계산은 docs/tools/games/colorroll.js, 여기서는 그림만 three.js r187로 그린다)
   - 카메라는 게임이 계산한 view(칸 크기 px, 보는 곳 u·v)를 따라간다. 휴대폰에서는 확대해서 공을 쫓아간다.
   - 게임이 넘겨주는 사건(ev): paint 칠함, hit 벽에 부딪힘, pad 멈춤판, color 물감, arrow 방향판, clear 완성, back 되돌림 */
Arcade.G3D.define('colorroll', function (X) {
  'use strict';
  var THREE = X.THREE, scene = X.scene, A = window.Arcade, R = X.renderer;
  var FOV = 26, EL = 60 * Math.PI / 180, TAU = Math.PI * 2;

  /* ---------- 선명도 ----------
     휴대폰은 공통 틀이 해상도 1배로 시작해 확대 화면이 흐리다. 이 장면은 가벼우므로 2배까지 올리고,
     느리면 그림자 → 1.5배 → 1배 순서로 스스로 낮춘다. (그래도 느리면 공통 틀이 2D로 바꾼다) */
  var dpr = window.devicePixelRatio || 1, ratio = R.getPixelRatio(), want = A.gfx.level >= 2 ? 2 : A.gfx.level === 1 ? 1.5 : 1, slowT = 0, warm = 0;
  if (Math.min(dpr, want) > ratio) { ratio = Math.min(dpr, want); R.setPixelRatio(ratio); }
  if (A.gfx.level >= 2) { R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; }
  function lower() {
    if (R.shadowMap.enabled) { R.shadowMap.enabled = false; sun.castShadow = false; scene.traverse(function (o) { if (o.material) o.material.needsUpdate = true; }); }
    else if (ratio > 1) { ratio = Math.max(1, ratio - 0.5); R.setPixelRatio(ratio); }
  }

  scene.background = new THREE.Color('#7adbc8');
  var camera = new THREE.PerspectiveCamera(FOV, 1, 1, 200);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9fd8d8, 1.55));
  var sun = new THREE.DirectionalLight(0xfff4e0, 2.1);
  sun.position.set(-5, 14, 5.5); sun.castShadow = R.shadowMap.enabled;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
  var sc = sun.shadow.camera; sc.left = -8; sc.right = 8; sc.top = 8; sc.bottom = -8; sc.near = 2; sc.far = 32;
  scene.add(sun); scene.add(sun.target);

  // 바닥: 민트색 위에 흘린 물감 자국 (빈 곳이 밋밋하지 않게)
  var floorTex = X.canvasTex(1024, 1024, function (c) {
    c.fillStyle = '#7adbc8'; c.fillRect(0, 0, 1024, 1024);
    var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var i = 0; i < 34; i++) {
      var x = rnd() * 1024, y = rnd() * 1024, r = 14 + rnd() * 46; c.fillStyle = i % 3 ? 'rgba(255,255,255,.13)' : 'rgba(40,160,160,.13)';
      c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
      for (var j = 0; j < 7; j++) { var a = rnd() * TAU, d = r * (1 + rnd() * 0.7); c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.1 + rnd() * 0.22), 0, TAU); c.fill(); }
    }
  });
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(3, 3);
  var ground = new THREE.Mesh(new THREE.PlaneGeometry(66, 66), new THREE.MeshBasicMaterial({ map: floorTex }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.8; scene.add(ground);
  var soft = X.canvasTex(128, 128, function (c) { // 판 아래 부드러운 그늘
    c.clearRect(0, 0, 128, 128); c.fillStyle = '#fff';
    for (var i = 0; i < 16; i++) { c.globalAlpha = 0.09; c.fillRect(4 + i * 1.6, 4 + i * 1.6, 120 - i * 3.2, 120 - i * 3.2); }
  });
  var dotTex = X.canvasTex(64, 64, function (c) { var g = c.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.6, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });

  // rig: 부딪힐 때 밀리고 기우는 판 (화면 방향) / turn: 가로 화면에서 90도 돌린 판 / board: 레벨마다 새로 만드는 것
  var rig = new THREE.Group(), turn = new THREE.Group(), board = null;
  rig.add(turn); scene.add(rig);

  var C = { a: new THREE.Color('#7564c6'), b: new THREE.Color('#8371d3'), white: new THREE.Color('#ffffff'), p1a: new THREE.Color('#ff5fab'), p1b: new THREE.Color('#ff74b8'), p2a: new THREE.Color('#34aef8'), p2b: new THREE.Color('#4dbcff') };
  function mat(hex, r) { return X.std(hex, { r: r == null ? 0.42 : r, m: 0 }); }
  function flat(g) { g.rotateX(-Math.PI / 2); return g; }
  var tileG = flat(X.roundBox(0.95, 0.95, 0.24, 0.07, 2)), blockG = flat(X.roundBox(0.9, 0.9, 0.72, 0.13, 3));
  var tileM = mat(0xffffff, 0.34), blockM = mat(0xfff0d2, 0.5), baseM = mat(0x4d3d92, 0.55), rimM = mat(0x6a57ba, 0.42), goldM = mat(0xffcf4d, 0.35), whiteM = mat(0xffffff, 0.4);
  var pinkM = mat(0xff5fab, 0.18), blueM = mat(0x34aef8, 0.18);
  var arrowG = (function () { var s = new THREE.Shape(); [[0.36, 0], [0.03, 0.33], [0.03, 0.12], [-0.33, 0.12], [-0.33, -0.12], [0.03, -0.12], [0.03, -0.33]].forEach(function (p, i) { if (i) s.lineTo(p[0], p[1]); else s.moveTo(p[0], p[1]); }); return flat(new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.02, bevelSegments: 1 })); })();
  var ringG = flat(new THREE.TorusGeometry(0.31, 0.05, 8, 28)), dotG = new THREE.CylinderGeometry(0.12, 0.12, 0.05, 20), potG = new THREE.CylinderGeometry(0.37, 0.4, 0.07, 28), paintG = new THREE.CylinderGeometry(0.29, 0.29, 0.05, 28);
  var markW = new THREE.CylinderGeometry(0.2, 0.2, 0.03, 20), markP = new THREE.CylinderGeometry(0.13, 0.13, 0.03, 20), markB = new THREE.BoxGeometry(0.19, 0.03, 0.19); markB.rotateY(Math.PI / 4);

  function ballTex(c1) {
    return X.canvasTex(512, 256, function (c) {
      c.fillStyle = '#fff6e2'; c.fillRect(0, 0, 512, 256);
      c.fillStyle = c1; c.fillRect(0, 100, 512, 56);
      for (var i = 0; i < 4; i++) { c.beginPath(); c.ellipse(64 + i * 128, 52, 30, 22, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(i * 128, 204, 30, 22, 0, 0, TAU); c.fill(); }
      c.beginPath(); c.ellipse(512, 204, 30, 22, 0, 0, TAU); c.fill();
      c.fillStyle = '#ffcf4d'; c.fillRect(0, 94, 512, 7); c.fillRect(0, 155, 512, 7);
    });
  }
  var RAD = 0.43, ballT = [null, ballTex('#ff5fab'), ballTex('#34aef8')];
  var ballPivot = new THREE.Group(), ballM = new THREE.Mesh(new THREE.SphereGeometry(RAD, 32, 24), new THREE.MeshStandardMaterial({ map: ballT[1], roughness: 0.2, metalness: 0 }));
  ballM.castShadow = true; ballPivot.add(ballM);
  var blob = new THREE.Mesh(flat(new THREE.PlaneGeometry(1.15, 1.15)), new THREE.MeshBasicMaterial({ map: dotTex, color: 0x24104f, transparent: true, opacity: 0.42, depthWrite: false }));
  var hintM = new THREE.Mesh(arrowG, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 })); hintM.visible = false; hintM.scale.set(1.25, 1, 1.25);

  /* ---------- 물감 방울·충격 고리 ---------- */
  var ND = X.lite ? 110 : 200, drops = [], dropM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 12, 8), mat(0xffffff, 0.25), ND), di = 0;
  dropM.frustumCulled = false;
  var M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q0 = new THREE.Quaternion(), P = new THREE.Vector3(), V = new THREE.Vector3(), T = new THREE.Color(), AX = new THREE.Vector3();
  M.makeScale(0, 0, 0);
  for (var n = 0; n < ND; n++) { drops.push({ on: false }); dropM.setMatrixAt(n, M); dropM.setColorAt(n, C.white); }
  function drop(x, y, z, vx, vy, vz, s, hex) {
    var d = drops[di]; d.on = true; d.x = x; d.y = y; d.z = z; d.vx = vx; d.vy = vy; d.vz = vz; d.s = s; d.t = 0; d.land = 0;
    dropM.setColorAt(di, T.set(hex)); dropM.instanceColor.needsUpdate = true; di = (di + 1) % ND;
  }
  var rings = []; // 충격 고리 재사용
  for (n = 0; n < 6; n++) { var rg = new THREE.Mesh(flat(new THREE.RingGeometry(0.4, 0.5, 36)), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, side: THREE.DoubleSide })); rg.visible = false; rings.push({ m: rg, t: 1, d: 1, s: 1 }); }
  var ri = 0;
  function ring(x, z, hex, size, dur) { var r = rings[ri]; ri = (ri + 1) % rings.length; r.t = 0; r.d = dur; r.s = size; r.m.position.set(x, 0.2, z); r.m.material.color.set(hex); r.m.visible = true; }

  /* ---------- 판 만들기 ---------- */
  var GW = 0, GH = 0, idx, cells, tiles, mW, mP, mB, blocks, deco, waves = [], clearT = -1, serial = -1, clearAt = null;
  function px(x) { return x - GW / 2 + 0.5; }
  function pz(y) { return y - GH / 2 + 0.5; }
  function tileColor(c, x, y, st, out) {
    var o = (x + y) % 2;
    if (c === 1) return out.copy(o ? C.p1a : C.p1b); if (c === 2) return out.copy(o ? C.p2a : C.p2b);
    out.copy(o ? C.a : C.b); if (st.want) out.lerp(st.want[y].charAt(x) === 'b' ? C.p2a : C.p1a, 0.16); return out;
  }
  function inst(g, m, count) { var i = new THREE.InstancedMesh(g, m, Math.max(1, count)); i.frustumCulled = false; i.count = count; board.add(i); return i; }
  function build(st) {
    if (board) { turn.remove(board); [tiles, mW, mP, mB, blocks].forEach(function (i) { if (i) i.dispose(); }); board.traverse(function (o) { if (o.userData.own) o.geometry.dispose(); }); }
    board = new THREE.Group(); turn.add(board); GW = st.GW; GH = st.GH; waves = []; clearT = -1; deco = []; cells = []; idx = [];
    var x, y, k, walls = [];
    function own(g, m, cast) { var q = new THREE.Mesh(g, m); q.userData.own = true; q.castShadow = !!cast; q.receiveShadow = true; board.add(q); return q; }
    own(flat(X.roundBox(GW + 0.7, GH + 0.7, 0.5, 0.2, 4)), baseM, true).position.y = -0.33;
    var sh = own(flat(new THREE.PlaneGeometry(GW + 2.6, GH + 2.6)), new THREE.MeshBasicMaterial({ map: soft, color: 0x1d4f63, transparent: true, opacity: 0.5, depthWrite: false })); sh.position.set(0.25, -0.76, 0.35);
    // 테두리: 공이 부딪히는 낮은 벽 (앞쪽은 판을 가리지 않게 낮게)
    [[0, -GH / 2 - 0.19, GW + 0.72, 0.3, 0.52], [0, GH / 2 + 0.19, GW + 0.72, 0.3, 0.3], [-GW / 2 - 0.19, 0, 0.3, GH + 0.1, 0.42], [GW / 2 + 0.19, 0, 0.3, GH + 0.1, 0.42]].forEach(function (r) {
      own(flat(X.roundBox(r[2], r[3], r[4], 0.09, 2)), rimM, true).position.set(r[0], r[4] / 2 - 0.12, r[1]);
    });
    for (y = 0; y < GH; y++) { idx.push([]); for (x = 0; x < GW; x++) { if (st.grid[y][x] === '#') { idx[y].push(-1); walls.push({ x: x, y: y, w: 0 }); } else { idx[y].push(cells.length); cells.push({ x: x, y: y, c: st.painted[y][x], cur: new THREE.Color(), pop: 9, flash: 0, side: 0, mark: st.want && !st.right(x, y) ? 1 : 0, h: 0 }); } } }
    tiles = inst(tileG, tileM, cells.length); tiles.receiveShadow = true;
    cells.forEach(function (c) { tileColor(c.c, c.x, c.y, st, c.cur); });
    blocks = inst(blockG, blockM, walls.length); blocks.castShadow = blocks.receiveShadow = true; blocks.userData.walls = walls;
    mW = mP = mB = null;
    if (st.want) { mW = inst(markW, whiteM, cells.length); mP = inst(markP, pinkM, cells.length); mB = inst(markB, blueM, cells.length); }
    cells.forEach(function (c, i) {
      var ch = st.grid[c.y][c.x], g;
      if (ch === '.') return;
      g = new THREE.Group(); g.position.set(px(c.x), 0, pz(c.y)); board.add(g); deco.push({ g: g, i: i, ch: ch, t: 9 });
      function add(geo, m, h) { var q = new THREE.Mesh(geo, m); q.position.y = h; q.receiveShadow = true; g.add(q); return q; }
      if (ch === 'o') { add(ringG, whiteM, 0.14); add(dotG, goldM, 0.14); }
      else if (ch === 'P' || ch === 'B') { add(potG, whiteM, 0.14); add(paintG, ch === 'P' ? pinkM : blueM, 0.17); }
      else add(arrowG, goldM, 0.13).rotation.y = { '>': 0, '^': Math.PI / 2, '<': Math.PI, 'v': -Math.PI / 2 }[ch];
      c.deco = 1;
    });
    board.add(blob); board.add(ballPivot); board.add(hintM); board.add(dropM); rings.forEach(function (r) { r.t = 1; r.d = 1; r.m.visible = false; board.add(r.m); });
    drops.forEach(function (d, i) { d.on = false; dropM.setMatrixAt(i, M.makeScale(0, 0, 0)); }); dropM.instanceMatrix.needsUpdate = true;
    ballM.quaternion.identity(); ballM.rotation.set(0.5, 0.3, 0.2); shown = 0;
  }

  /* ---------- 사건 → 효과 ---------- */
  var kx = 0, kz = 0, vx = 0, vz = 0, tx = 0, tz = 0, shown = 0; // 판의 밀림·기울기 용수철
  function handle(e, st) {
    var x = e.x == null ? 0 : px(e.x), z = e.y == null ? 0 : pz(e.y), i, a, s;
    if (e.t === 'paint') {
      var c = cells[idx[e.y][e.x]]; if (!c) return;
      c.c = e.c; c.pop = e.side ? -0.045 : 0; c.flash = 1; // 양옆 칸은 한 박자 늦게 튀어 오른다
      for (i = 0; i < (e.side ? 3 : 2); i++) { // 롤러 양옆으로 튀는 물감
        a = e.side || (i ? 1 : -1); s = 0.8 + Math.random() * 1.6;
        drop(x + (Math.random() - 0.5) * 0.5, 0.25, z + (Math.random() - 0.5) * 0.5, e.dy * a * s + e.dx * Math.random() * 1.5, 2 + Math.random() * 2.2, e.dx * a * s + e.dy * Math.random() * 1.5, 0.5 + Math.random() * 0.8, st.paint[e.c]);
      }
    } else if (e.t === 'hit') {
      var hx = x + e.dx * 0.48, hz = z + e.dy * 0.48, p = e.p;
      if (!st.calm) { // 판 전체가 부딪힌 쪽으로 밀렸다가 돌아온다
        var ux = st.view.rot ? e.dy : e.dx, uz = st.view.rot ? -e.dx : e.dy;
        vx += ux * 3.4 * p; vz += uz * 3.4 * p; waves.push({ x: hx, z: hz, p: p, t: 0 }); if (waves.length > 4) waves.shift();
      }
      if (p > 0.2) {
        ring(hx, hz, 0xffffff, 1.1 + 1.6 * p, 0.32); ring(hx, hz, st.paint[st.ball.c], 0.7 + 1.1 * p, 0.42);
        var cnt = Math.round(5 + 15 * p);
        for (i = 0; i < cnt; i++) { a = (Math.random() - 0.5) * 2.4; s = 1.5 + Math.random() * 3.4 * p; drop(hx, 0.35, hz, -e.dx * s * Math.cos(a) + e.dy * s * Math.sin(a), 2 + Math.random() * 3.6 * p, -e.dy * s * Math.cos(a) + e.dx * s * Math.sin(a), 0.6 + Math.random() * 0.9, i % 3 ? st.paint[st.ball.c] : '#fff0d2'); }
      }
      blocks.userData.walls.forEach(function (w) { if (w.x === e.x + e.dx && w.y === e.y + e.dy) { w.w = 1; w.dx = e.dx; w.dy = e.dy; w.p = p; } });
    } else if (e.t === 'pad') { ring(x, z, 0xffcf4d, 1.5, 0.35); deco.forEach(function (d) { var q = cells[d.i]; if (q.x === e.x && q.y === e.y) d.t = 0; }); if (!st.calm) waves.push({ x: x, z: z, p: 0.35, t: 0 }); }
    else if (e.t === 'arrow') { ring(x, z, 0xffcf4d, 1.1, 0.25); deco.forEach(function (d) { var q = cells[d.i]; if (q.x === e.x && q.y === e.y) d.t = 0; }); }
    else if (e.t === 'color') { ring(x, z, st.paint[e.c], 2, 0.4); for (i = 0; i < 16; i++) { a = i / 16 * TAU; drop(x, 0.3, z, Math.cos(a) * 2, 3 + Math.random() * 1.5, Math.sin(a) * 2, 1, st.paint[e.c]); } }
    else if (e.t === 'clear') { clearT = 0; clearAt = { x: x, z: z }; }
    else if (e.t === 'back') cells.forEach(function (q) { q.c = st.painted[q.y][q.x]; q.pop = 9; q.flash = 0; });
  }

  /* ---------- 매 프레임 ---------- */
  var CONF = ['#ff5fab', '#ffcf4d', '#34aef8', '#ffffff', '#8b6cf0'], confT = 0;
  function look(view) { // 게임이 정한 칸 크기(px)와 보는 곳을 카메라로
    var W = X.S.W, H = X.S.H, d = H / (2 * Math.tan(FOV * Math.PI / 360) * view.px);
    camera.aspect = W / H; camera.near = Math.max(0.5, d - 14); camera.far = d + 40;
    camera.position.set(view.u, d * Math.sin(EL), view.v + d * Math.cos(EL)); camera.lookAt(view.u, 0, view.v);
    camera.setViewOffset(W, H, 0, H / 2 - view.cy, W, H); camera.updateMatrixWorld(true);
  }
  return {
    camera: camera, tone: 'none',
    lighter: lower,
    // 판의 칸 → 화면(논리 좌표). 게임이 점수 글자를 띄울 때 쓴다
    screen: function (x, y, h) { var bx = px(x), bz = pz(y), r = turn.rotation.y ? 1 : 0; V.set(r ? bz : bx, h || 0, r ? -bx : bz).project(camera); return { x: (V.x + 1) / 2 * X.S.W, y: (1 - V.y) / 2 * X.S.H }; },
    update: function (st, dt, shake, time) {
      if (!st.grid) return;
      var i, c, k, s, view = st.view;
      if (st.serial !== serial) { serial = st.serial; turn.rotation.y = view.rot ? Math.PI / 2 : 0; build(st); }
      turn.rotation.y = view.rot ? Math.PI / 2 : 0;
      // 스스로 느림 감시 (공통 틀보다 먼저 부담을 줄인다)
      warm += dt; if (warm > 3) { slowT = dt > 0.024 ? slowT + dt : Math.max(0, slowT - dt * 0.6); if (slowT > 1.6) { slowT = 0; lower(); } }
      while (st.ev.length) handle(st.ev.shift(), st);

      look(view);
      if (shake && (shake[0] || shake[1])) { camera.position.x += shake[0] * 0.012; camera.position.y += shake[1] * 0.012; }
      // 판 용수철
      vx += (-260 * kx - 17 * vx) * dt; vz += (-260 * kz - 17 * vz) * dt; kx += vx * dt; kz += vz * dt;
      rig.position.set(kx, 0, kz); rig.rotation.set(kz * 0.16, 0, -kx * 0.16);

      for (i = waves.length - 1; i >= 0; i--) { waves[i].t += dt; if (waves[i].t > 0.8) waves.splice(i, 1); }
      if (clearT >= 0) clearT += dt;
      if (shown < 2) shown += dt;
      for (i = 0; i < cells.length; i++) {
        c = cells[i]; var x = px(c.x), z = pz(c.y), h = 0, sc = 1, sy = 1;
        if (c.pop < 0.42) { c.pop += dt; if (c.pop > 0) { k = c.pop / 0.42; var o = Math.exp(-4.2 * k) * Math.sin(k * 11); h += o * 0.3; sc += o * 0.1; sy += o * 0.5; } }
        for (k = 0; k < waves.length; k++) { var w = waves[k], dd = Math.hypot(x - w.x, z - w.z), q = w.t * 11 - dd; if (q > 0 && q < 3.2) h += Math.sin(q / 3.2 * Math.PI) * 0.2 * w.p * Math.exp(-dd * 0.32); }
        if (clearT >= 0) { var u = clearT * 9 - Math.hypot(x - clearAt.x, z - clearAt.z); if (u > 0 && u < 4) h += Math.sin(u / 4 * Math.PI) * (st.calm ? 0.12 : 0.55); if (u > 0 && u < 1) c.flash = 0.8; }
        if (shown < 1 && !st.calm) { var b = Math.min(1, Math.max(0, shown * 3.2 - (c.x + c.y) * 0.09)); h -= (1 - b) * (1 - b) * 0.8; sc *= 0.5 + 0.5 * b; }
        tileColor(c.c, c.x, c.y, st, T); if (c.pop >= 0) c.cur.lerp(T, 1 - Math.exp(-dt * 22));
        if (c.flash > 0) c.flash = Math.max(0, c.flash - dt * 4.5);
        T.copy(c.cur).lerp(C.white, c.flash * 0.55); tiles.setColorAt(i, T);
        c.h = h; P.set(x, h, z); V.set(sc, sy, sc); tiles.setMatrixAt(i, M.compose(P, Q0, V));
        if (mW) {
          c.mark += ((st.right(c.x, c.y) ? 0 : 1) - c.mark) * (1 - Math.exp(-dt * 16));
          var f = c.deco ? 0 : c.mark < 0.02 ? 0 : c.mark, blue = st.want[c.y].charAt(c.x) === 'b';
          V.set(f, 1, f); P.y = h + 0.13 * sy; mW.setMatrixAt(i, M.compose(P, Q0, V)); P.y += 0.018;
          V.set(blue ? 0 : f, 1, blue ? 0 : f); mP.setMatrixAt(i, M.compose(P, Q0, V)); V.set(blue ? f : 0, 1, blue ? f : 0); mB.setMatrixAt(i, M.compose(P, Q0, V));
        }
      }
      tiles.instanceMatrix.needsUpdate = true; tiles.instanceColor.needsUpdate = true;
      if (mW) mW.instanceMatrix.needsUpdate = mP.instanceMatrix.needsUpdate = mB.instanceMatrix.needsUpdate = true;
      deco.forEach(function (d) { d.t += dt; s = d.t < 0.4 ? 1 + Math.sin(d.t / 0.4 * Math.PI) * 0.35 : 1; d.g.position.y = cells[d.i].h; d.g.scale.set(s, 1, s); });
      blocks.userData.walls.forEach(function (w, j) {
        if (w.w > 0) w.w = Math.max(0, w.w - dt * 3.4);
        var o = w.w ? Math.sin((1 - w.w) * 14) * w.w * w.p : 0; AX.set(w.dy || 0, 0, -(w.dx || 0));
        Q.setFromAxisAngle(AX.lengthSq() ? AX : AX.set(1, 0, 0), o * 0.3); P.set(px(w.x) + (w.dx || 0) * Math.abs(o) * 0.09, 0.2, pz(w.y) + (w.dy || 0) * Math.abs(o) * 0.09); V.set(1 + o * 0.08, 1 - o * 0.16, 1 + o * 0.08);
        blocks.setMatrixAt(j, M.compose(P, Q, V));
      });
      blocks.instanceMatrix.needsUpdate = true;

      /* 공: 구를 때 진행 방향으로 늘어나고, 벽에 부딪히면 납작해졌다가 살짝 튕긴다 */
      var bx = px(st.ball.fx), bz = pz(st.ball.fy), m = st.moving, off = 0, sd = 1, up = 1, side = 1, ax = 0, az = 0;
      if (m) {
        AX.set(m.dy, 0, -m.dx).normalize(); Q.setFromAxisAngle(AX, m.v * dt / RAD); ballM.quaternion.premultiply(Q);
        k = st.calm ? 0 : Math.min(0.2, m.v * 0.007); sd = 1 + k; up = side = 1 - k * 0.5; ax = Math.abs(m.dx); az = Math.abs(m.dy);
      } else if (st.kick) {
        k = Math.min(1, st.kick.t / 0.26); s = st.kick.p; ax = Math.abs(st.kick.dx); az = Math.abs(st.kick.dy);
        var sq = Math.exp(-3.4 * k) * Math.cos(k * 9) * 0.36 * s; sd = 1 - sq; up = side = 1 + sq * 0.6; off = 0.08 * sq / 0.36 - Math.sin(k * Math.PI) * 0.15 * s;
        bx += st.kick.dx * off; bz += st.kick.dy * off;
      } else if (st.squash > 0) { k = Math.sin(Math.min(1, st.squash / 0.18) * Math.PI) * 0.18; up = 1 - k; sd = side = 1 + k * 0.6; }
      var bi = idx[Math.round(st.ball.fy)] ? idx[Math.round(st.ball.fy)][Math.round(st.ball.fx)] : -1, ground0 = bi >= 0 ? cells[bi].h : 0;
      if (clearT >= 0 && !st.calm) ground0 += Math.abs(Math.sin(clearT * 6)) * 0.7 * Math.max(0, 1 - clearT * 0.7);
      ballPivot.position.set(bx, 0.12 + Math.max(0, ground0) + RAD * up, bz);
      ballPivot.scale.set(ax ? sd : side, up, az ? sd : side);
      if (ballM.material.map !== ballT[st.ball.c]) { ballM.material.map = ballT[st.ball.c]; ballM.material.needsUpdate = true; }
      blob.position.set(bx + 0.06, 0.14, bz + 0.06);

      hintM.visible = !!st.hint;
      if (st.hint) { k = 0.95 + Math.sin(time * 7) * 0.12; hintM.position.set(px(st.ball.x) + st.hint[0] * k, 0.5, pz(st.ball.y) + st.hint[1] * k); hintM.rotation.y = Math.atan2(-st.hint[1], st.hint[0]); }

      if (clearT >= 0 && clearT < 1 && !st.calm) { // 완성: 색종이처럼 물감이 솟는다
        confT -= dt; while (confT <= 0) { confT += X.lite ? 0.022 : 0.012; drop((Math.random() - 0.5) * GW, 0.3, (Math.random() - 0.5) * GH, (Math.random() - 0.5) * 2.4, 5 + Math.random() * 4.5, (Math.random() - 0.5) * 2.4, 1 + Math.random() * 0.8, CONF[(Math.random() * 5) | 0]); }
      }
      for (i = 0; i < ND; i++) {
        var d = drops[i]; if (!d.on) continue;
        d.t += dt; d.vy -= 15 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
        if (d.y < 0.14 && d.vy < 0 && !d.land && Math.abs(d.x) < GW / 2 + 0.3 && Math.abs(d.z) < GH / 2 + 0.3) { d.land = 0.001; d.vx = d.vz = 0; }
        if (d.land) { d.land += dt; d.y = 0.14; d.vy = 0; } // 떨어지면 납작하게 퍼졌다 사라짐
        s = d.land ? Math.max(0, 1 - d.land / 0.28) * d.s : d.s; if (s <= 0 || d.y < -3) { d.on = false; s = 0; }
        P.set(d.x, d.y, d.z); V.set(s * (d.land ? 1.7 : 1), s * (d.land ? 0.25 : 1), s * (d.land ? 1.7 : 1)); dropM.setMatrixAt(i, M.compose(P, Q0, V));
      }
      dropM.instanceMatrix.needsUpdate = true;
      rings.forEach(function (r) { if (r.t >= r.d) { r.m.visible = false; return; } r.t += dt; k = Math.min(1, r.t / r.d); var g = r.s * (0.35 + (1 - (1 - k) * (1 - k)) * 1.0); r.m.scale.set(g, 1, g); r.m.material.opacity = (1 - k) * 0.95; });
    }
  };
});
