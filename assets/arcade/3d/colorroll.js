/* 색칠 롤링 3D 장면 (게임 규칙은 docs/tools/games/colorroll.js 그대로, 그림만 three.js r187)
   기울어진 탑다운 카메라, 조명·그림자·재질로 현실감을 살리되 파스텔 캐주얼 방향 유지. */
Arcade.G3D.define('colorroll', function (X) {
  'use strict';
  var THREE = X.THREE, scene = X.scene;
  scene.background = X.gradTex([[0, '#c9f5e3'], [0.55, '#a9ecd6'], [1, '#8fe3cf']]);
  scene.fog = new THREE.Fog(0xa9ecd6, 30, 55);

  var camera = new THREE.PerspectiveCamera(42, 540 / 960, 0.1, 120);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x7fd8bd, 1.05));
  var sun = new THREE.DirectionalLight(0xfff2d8, 2.4);
  sun.position.set(7, 14, 6);
  if (X.shadows) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    var sc = sun.shadow.camera;
    sc.left = -11; sc.right = 11; sc.top = 11; sc.bottom = -11; sc.near = 2; sc.far = 40;
    sun.shadow.bias = -0.0004;
  }
  scene.add(sun); scene.add(sun.target);
  var fill = new THREE.DirectionalLight(0xffd6ec, 0.5);
  fill.position.set(-8, 6, -4);
  scene.add(fill);

  var ground = new THREE.Mesh(
    new THREE.CircleGeometry(34, 32),
    X.std(0x93e2c9, { r: 1, m: 0 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.66;
  ground.receiveShadow = true;
  scene.add(ground);

  var COL = {
    plainA: new THREE.Color('#7a68c9'), plainB: new THREE.Color('#8674d4'),
    pinkA: new THREE.Color('#ff8fc7'), pinkB: new THREE.Color('#ffa8d4')
  };
  var group = null, tiles = null, tileIndex = null, ballMesh = null;
  var builtKey = '', pops = [], prevPainted = null;

  function ballTexture() {
    return X.canvasTex(256, 128, function (x) {
      x.fillStyle = '#fff7e6'; x.fillRect(0, 0, 256, 128);
      x.fillStyle = '#ffd166'; x.fillRect(0, 48, 256, 32);
      x.fillStyle = '#ff8fc7';
      [32, 96, 160, 224].forEach(function (px) {
        x.beginPath(); x.arc(px, 26, 13, 0, 7); x.fill();
        x.beginPath(); x.arc(px + 32, 104, 13, 0, 7); x.fill();
      });
    });
  }

  function build(st) {
    if (group) scene.remove(group);
    group = new THREE.Group();
    pops = [];
    var GW = st.GW, GH = st.GH, x, y;
    var base = new THREE.Mesh(
      new THREE.BoxGeometry(GW + 0.6, 0.55, GH + 0.6),
      X.std(0x5b4b9e, { r: 0.5, m: 0.05 })
    );
    base.position.y = -0.36;
    base.castShadow = true; base.receiveShadow = true;
    group.add(base);

    var count = 0;
    tileIndex = [];
    for (y = 0; y < GH; y++) { tileIndex.push([]); for (x = 0; x < GW; x++) tileIndex[y].push(st.grid[y][x] === '#' ? -1 : count++); }
    tiles = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.93, 0.2, 0.93),
      X.std(0xffffff, { r: 0.36, m: 0.02 }),
      count
    );
    tiles.frustumCulled = false;
    tiles.receiveShadow = true;
    var m = new THREE.Matrix4();
    for (y = 0; y < GH; y++) for (x = 0; x < GW; x++) {
      var i = tileIndex[y][x]; if (i < 0) continue;
      m.makeTranslation(x - GW / 2 + 0.5, 0, y - GH / 2 + 0.5);
      tiles.setMatrixAt(i, m);
      tiles.setColorAt(i, (x + y) % 2 ? COL.plainA : COL.plainB);
    }
    tiles.instanceMatrix.needsUpdate = true;
    if (tiles.instanceColor) tiles.instanceColor.needsUpdate = true;
    group.add(tiles);

    var domeMat = X.std(0xffd166, { r: 0.3, m: 0.08 });
    var cylMat = X.std(0xf4f1ff, { r: 0.4, m: 0.03 });
    var blockMat = X.std(0xc9bfe8, { r: 0.48, m: 0.03 });
    for (y = 0; y < GH; y++) for (x = 0; x < GW; x++) {
      if (st.grid[y][x] !== '#') continue;
      var kind = (x * 3 + y) % 3, mesh;
      if (kind === 0) {
        mesh = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
        mesh.position.set(x - GW / 2 + 0.5, 0.1, y - GH / 2 + 0.5);
      } else if (kind === 1) {
        mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.39, 0.64, 20), cylMat);
        mesh.position.set(x - GW / 2 + 0.5, 0.42, y - GH / 2 + 0.5);
      } else {
        mesh = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.58, 0.72), blockMat);
        mesh.position.set(x - GW / 2 + 0.5, 0.39, y - GH / 2 + 0.5);
        mesh.rotation.y = 0.12;
      }
      mesh.castShadow = true; mesh.receiveShadow = true;
      group.add(mesh);
    }

    ballMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.46, 28, 20),
      new THREE.MeshStandardMaterial({ map: ballTexture(), roughness: 0.22, metalness: 0.02 })
    );
    ballMesh.castShadow = true;
    group.add(ballMesh);
    scene.add(group);
    prevPainted = null;
  }

  function fit(st) {
    var aspect = camera.aspect || 540 / 960;
    var vTan = Math.tan(camera.fov * Math.PI / 360);
    var fitW = (st.GW / 2 + 1.15) / (vTan * aspect);
    var fitH = (st.GH * 0.42 + 1.7) / vTan;
    var dist = Math.max(fitW, fitH, 11);
    camera.position.set(0, dist * 0.78, dist * 0.62);
    camera.lookAt(0, 0, 0.3);
  }

  var m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  var axis = new THREE.Vector3();

  return {
    camera: camera,
    exposure: 1.08,
    resize: function (w, h) {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    },
    update: function (st, dt, shake, time) {
      if (!st.grid) return;
      var key = st.level + '|' + st.GW + 'x' + st.GH;
      if (key !== builtKey) { builtKey = key; build(st); }
      fit(st);
      if (shake && (shake[0] || shake[1])) {
        camera.position.x += shake[0] * 0.01;
        camera.position.y += shake[1] * 0.01;
      }
      // 칠해진 칸 색 반영 + 팝 애니메이션
      var x, y, i;
      for (y = 0; y < st.GH; y++) for (x = 0; x < st.GW; x++) {
        i = tileIndex[y][x]; if (i < 0) continue;
        var now = st.painted[y][x] ? 1 : 0;
        var was = prevPainted && prevPainted[y] ? prevPainted[y][x] : 0;
        if (now !== was || !prevPainted) {
          tiles.setColorAt(i, now ? ((x + y) % 2 ? COL.pinkA : COL.pinkB) : ((x + y) % 2 ? COL.plainA : COL.plainB));
          if (now && prevPainted) pops.push({ i: i, x: x, y: y, t: 0 });
        }
      }
      if (tiles.instanceColor) tiles.instanceColor.needsUpdate = true;
      prevPainted = st.painted.map(function (r) { return r.slice(); });
      for (i = pops.length - 1; i >= 0; i--) {
        var p = pops[i]; p.t += dt * 5;
        var k = Math.min(1, p.t), lift = Math.sin(k * Math.PI) * 0.15;
        v3.set(p.x - st.GW / 2 + 0.5, lift, p.y - st.GH / 2 + 0.5);
        s3.set(1, 1 + lift * 1.7, 1);
        m4.compose(v3, q4, s3);
        tiles.setMatrixAt(p.i, m4);
        if (k >= 1) pops.splice(i, 1);
      }
      tiles.instanceMatrix.needsUpdate = true;
      // 공 위치·굴림·눌림
      var sq = st.squash > 0 ? Math.sin(Math.min(1, st.squash / 0.22) * Math.PI) * 0.16 : 0;
      ballMesh.position.set(st.ball.fx - st.GW / 2 + 0.5, 0.1 + 0.46 * (1 - sq), st.ball.fy - st.GH / 2 + 0.5);
      ballMesh.scale.set(1 + sq * 0.7, 1 - sq, 1 + sq * 0.7);
      if (st.moving) {
        axis.set(st.moving.dy, 0, -st.moving.dx);
        ballMesh.rotateOnWorldAxis(axis, (st.moving.len / st.moving.dur) * dt / 0.46);
      }
    },
    overlay: function (c, st) {
      if (!st.grid) return;
      c.fillStyle = '#3d2c72';
      c.font = '700 19px "Chakra Petch", system-ui';
      c.textAlign = 'center';
      c.fillText('LEVEL ' + st.level + ' · 목표 ' + st.target + '% · 지금 ' + st.pct + '%', X.S.W / 2, 104);
    }
  };
});
