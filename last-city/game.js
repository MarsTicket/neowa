/* LAST CITY : 폐허의 생존자 — Three.js 3D 생존 액션
   구조: 아케이드 공통 틀(A.Shell)이 시작·일시정지·종료·결과 카드·사운드·기록을 맡고,
   이 파일은 Three.js 장면(#gl)과 2D 오버레이(#cv: 레이더·조이스틱·파티클)를 그립니다. */
import * as THREE from '../assets/three.module.js';

var A = window.Arcade;
if (!A) throw new Error('Arcade engine missing');

var BODY = document.body;
var isTouch = BODY.classList.contains('touch');
try { if (window.matchMedia && matchMedia('(pointer:coarse)').matches) isTouch = true; } catch (e) {}

var BOUND = 39;           // 이동 가능 범위(정사각 반경)
var WAVE_TIME = 32;       // 웨이브 길이(초)
var MAXZ = isTouch ? 22 : 30;
var S = null;             // 아케이드 틀 (맨 아래에서 생성)

/* ---------- 작은 도우미 ---------- */
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function rand(a, b) { return a + Math.random() * (b - a); }
function irand(a, b) { return Math.floor(rand(a, b + 1)); }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function lerp(a, b, t) { return a + (b - a) * t; }
function seeded(seed) {
  var s = seed >>> 0;
  return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

/* ---------- 렌더러 ---------- */
var glCanvas = document.getElementById('gl');
var ok3d = true, renderer = null;
try {
  renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: !isTouch, powerPreference: 'high-performance', alpha: false });
  renderer.setClearColor(0x05070d, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.4;
} catch (err) {
  ok3d = false;
  renderer = null;
  try {
    var sec = document.getElementById('ovStart');
    sec.innerHTML = '<p class="ov-kick">3D NOT AVAILABLE</p><h1 class="ov-title">LAST CITY</h1><p class="ov-desc">이 브라우저에서는 WebGL 3D를 켤 수 없습니다. 최신 크롬·사파리에서 열어 주세요.</p><a class="btn btn-g" href="../">아케이드 홈</a>';
    sec.setAttribute('data-nostart', '');
  } catch (e2) {}
}

/* ---------- 장면 기본 ---------- */
var scene = new THREE.Scene();
scene.background = new THREE.Color(0x05070d);
scene.fog = new THREE.FogExp2(0x0a101c, 0.0175);
var camera = new THREE.PerspectiveCamera(60, 1.7, 0.3, 240);
camera.position.set(0, 19, -2);

/* ---------- 캔버스 텍스처 도우미 ---------- */
function canvasTex(size, draw) {
  var cv = document.createElement('canvas'); cv.width = cv.height = size;
  var x = cv.getContext('2d'); draw(x, size);
  var t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function glowTex() {
  return canvasTex(128, function (x, s) {
    var g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,.72)');
    g.addColorStop(0.55, 'rgba(255,255,255,.20)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, s, s);
  });
}
function fireTex() {
  return canvasTex(128, function (x, s) {
    var g = x.createRadialGradient(s / 2, s * 0.62, 2, s / 2, s * 0.55, s * 0.5);
    g.addColorStop(0, 'rgba(255,246,200,1)');
    g.addColorStop(0.28, 'rgba(255,186,70,.95)');
    g.addColorStop(0.62, 'rgba(255,92,20,.55)');
    g.addColorStop(1, 'rgba(120,20,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, s, s);
  });
}
var TEX_GLOW = glowTex(), TEX_FIRE = fireTex();

function facadeTexture(warm) {
  var cv = document.createElement('canvas'); cv.width = 256; cv.height = 512;
  var x = cv.getContext('2d'), r, c, i;
  x.fillStyle = '#3d434c'; x.fillRect(0, 0, 256, 512);
  for (i = 0; i < 900; i++) {
    var g = irand(44, 78);
    x.fillStyle = 'rgba(' + g + ',' + (g + 1) + ',' + (g + 3) + ',' + rand(0.2, 0.6).toFixed(2) + ')';
    x.fillRect(rand(0, 256), rand(0, 512), rand(1, 3), rand(1, 3));
  }
  var cw = 256 / 5, rh = 512 / 9;
  for (r = 0; r < 9; r++) {
    x.fillStyle = 'rgba(10,12,16,.30)'; x.fillRect(0, r * rh - 2, 256, 3);
    for (c = 0; c < 5; c++) {
      var wx = c * cw + 9, wy = r * rh + 11, ww = cw - 18, wh = rh - 22;
      var lit = Math.random() < (warm ? 0.34 : 0.24);
      if (lit) {
        var warm2 = Math.random() < (warm ? 0.8 : 0.3);
        x.fillStyle = warm2 ? '#ffce8c' : '#a9cdf2';
        x.fillRect(wx, wy, ww, wh);
        x.fillStyle = warm2 ? 'rgba(255,190,110,.22)' : 'rgba(150,200,255,.18)';
        x.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);
      } else {
        x.fillStyle = '#151a21'; x.fillRect(wx, wy, ww, wh);
      }
    }
  }
  var t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function groundTexture() {
  return canvasTex(512, function (x, s) {
    x.fillStyle = '#1c232c'; x.fillRect(0, 0, s, s);
    var i;
    for (i = 0; i < 2600; i++) {
      var g = irand(26, 60);
      x.fillStyle = 'rgba(' + g + ',' + (g + 3) + ',' + (g + 7) + ',' + rand(0.25, 0.8).toFixed(2) + ')';
      x.fillRect(rand(0, s), rand(0, s), rand(1, 4), rand(1, 4));
    }
    // 균열
    for (i = 0; i < 16; i++) {
      x.strokeStyle = 'rgba(8,10,14,' + rand(0.5, 0.9).toFixed(2) + ')';
      x.lineWidth = rand(1, 3);
      x.beginPath();
      var px = rand(0, s), py = rand(0, s);
      x.moveTo(px, py);
      for (var k = 0; k < 7; k++) { px += rand(-34, 34); py += rand(-34, 34); x.lineTo(px, py); }
      x.stroke();
    }
    // 물웅덩이(젖은 아스팔트)
    for (i = 0; i < 10; i++) {
      var rx = rand(20, 80), ry = rx * rand(0.35, 0.7);
      var pg = x.createRadialGradient(0, 0, 1, 0, 0, rx);
      pg.addColorStop(0, 'rgba(38,56,80,.5)'); pg.addColorStop(0.7, 'rgba(26,38,56,.28)'); pg.addColorStop(1, 'rgba(20,26,38,0)');
      x.save(); x.translate(rand(0, s), rand(0, s)); x.scale(1, ry / rx);
      x.fillStyle = pg; x.beginPath(); x.arc(0, 0, rx, 0, Math.PI * 2); x.fill(); x.restore();
    }
  });
}

/* ---------- 도시 배치 ---------- */
var obstacles = [];      // {x,z,hw,hd}
var buildingData = [];
var lamps = [], barrels = [];
var POLICE = { x: -4.6, z: 5.6 };
var EXTRACT = { x: 0, z: 0, r: 4.6 };

(function layout() {
  var rnd = seeded(20261202);
  var gx, gz;
  for (gx = -2; gx <= 2; gx++) {
    for (gz = -2; gz <= 2; gz++) {
      if (gx === 0 && gz === 0) continue; // 중앙 광장(경찰차·탈출 지점)
      var w = 5.6 + rnd() * 3.0;
      var d = 5.6 + rnd() * 3.0;
      var h = 3.4 + rnd() * 2.4 + Math.max(Math.abs(gx), Math.abs(gz)) * 0.55;
      var x = gx * 16 + (rnd() - 0.5) * 2.4;
      var z = gz * 16 + (rnd() - 0.5) * 2.4;
      // 길이 좁아지지 않게 한 칸 폭 안으로 가둡니다
      w = Math.min(w, 16 - 5.2); d = Math.min(d, 16 - 5.2);
      buildingData.push({ x: x, z: z, w: w, d: d, h: h, hue: rnd() });
      obstacles.push({ x: x, z: z, hw: w / 2, hd: d / 2 });
    }
  }
  lamps = [{ x: -9.6, z: -9.6 }, { x: 9.6, z: 9.6 }];
  barrels = [{ x: -7.8, z: 11.2 }, { x: 11.4, z: -7.4 }];
})();

/* ---------- 장면 만들기 ---------- */
var world = {};
function buildWorld() {
  var i, j;

  // 조명
  var hemi = new THREE.HemisphereLight(0x8fb0dd, 0x24282e, 1.9); scene.add(hemi);
  var moonDir = new THREE.DirectionalLight(0xb8c8ff, 1.5); moonDir.position.set(30, 48, 38); scene.add(moonDir);
  var fill = new THREE.DirectionalLight(0x7f98c8, 0.45); fill.position.set(-32, 18, -42); scene.add(fill);

  // 바닥
  var gt = groundTexture();
  gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(9, 9); gt.anisotropy = 4;
  var ground = new THREE.Mesh(new THREE.PlaneGeometry(170, 170), new THREE.MeshLambertMaterial({ color: 0xc8d0da, map: gt }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = 0; scene.add(ground);

  // 도로
  var roadGeo = new THREE.PlaneGeometry(170, 6.4); roadGeo.rotateX(-Math.PI / 2);
  var roadMat = new THREE.MeshLambertMaterial({ color: 0x2a3340 });
  var roadX = [-24, -8, 8, 24], ri;
  for (ri = 0; ri < roadX.length; ri++) {
    var r1 = new THREE.Mesh(roadGeo, roadMat); r1.position.set(0, 0.012, roadX[ri]); scene.add(r1);
    var r2 = new THREE.Mesh(roadGeo, roadMat); r2.rotation.y = Math.PI / 2; r2.position.set(roadX[ri], 0.012, 0); scene.add(r2);
  }
  // 차선 점선
  var dashGeo = new THREE.PlaneGeometry(0.2, 1.5); dashGeo.rotateX(-Math.PI / 2);
  var dashMat = new THREE.MeshBasicMaterial({ color: 0x9a9270, transparent: true, opacity: 0.7 });
  var dashN = 8 * 26;
  var dashes = new THREE.InstancedMesh(dashGeo, dashMat, dashN);
  var dm = new THREE.Object3D(), di = 0;
  for (ri = 0; ri < roadX.length; ri++) {
    for (j = -78; j <= 78; j += 6) {
      if (Math.abs(j) < 10) continue;
      dm.position.set(roadX[ri], 0.02, j); dm.rotation.set(0, 0, 0); dm.updateMatrix(); dashes.setMatrixAt(di++, dm.matrix);
      dm.position.set(j, 0.02, roadX[ri]); dm.rotation.set(0, Math.PI / 2, 0); dm.updateMatrix(); dashes.setMatrixAt(di++, dm.matrix);
    }
  }
  for (; di < dashN; di++) { dm.position.set(0, -5, 0); dm.scale.set(0, 0, 0); dm.updateMatrix(); dashes.setMatrixAt(di, dm.matrix); }
  scene.add(dashes);

  // 건물: 외벽 창문 텍스처 + 옥상은 평평한 재질 (두 종류로 나눠 반복감을 줄임)
  var bGeo = new THREE.BoxGeometry(1, 1, 1); bGeo.translate(0, 0.5, 0);
  var topMat = new THREE.MeshLambertMaterial({ color: 0x2b3138 });
  var PAL = [[1.0, 0.94, 0.88], [0.9, 0.68, 0.56], [0.72, 0.78, 0.9], [0.86, 0.84, 0.68], [0.66, 0.7, 0.76], [0.8, 0.7, 0.62]];
  var o3 = new THREE.Object3D(), col = new THREE.Color();
  var groups = [[], []];
  for (i = 0; i < buildingData.length; i++) groups[i % 2].push(buildingData[i]);
  var texA = facadeTexture(true), texB = facadeTexture(false);
  for (var gi = 0; gi < 2; gi++) {
    var list = groups[gi];
    var sideMat = new THREE.MeshLambertMaterial({ map: gi ? texB : texA, color: 0xffffff });
    var bm = new THREE.InstancedMesh(bGeo, [sideMat, sideMat, topMat, topMat, sideMat, sideMat], list.length);
    for (i = 0; i < list.length; i++) {
      var bb = list[i];
      o3.position.set(bb.x, 0, bb.z); o3.scale.set(bb.w, bb.h, bb.d); o3.rotation.set(0, 0, 0); o3.updateMatrix();
      bm.setMatrixAt(i, o3.matrix);
      var pc = PAL[Math.floor(bb.hue * PAL.length) % PAL.length];
      col.setRGB(pc[0], pc[1], pc[2]); bm.setColorAt(i, col);
    }
    scene.add(bm);
  }
  // 건물마다 낮은 보도(커브) — 거리와 골목이 또렷해집니다
  var swGeo = new THREE.BoxGeometry(1, 1, 1); swGeo.translate(0, 0.5, 0);
  var swMesh = new THREE.InstancedMesh(swGeo, new THREE.MeshLambertMaterial({ color: 0x8a929c }), buildingData.length);
  for (i = 0; i < buildingData.length; i++) {
    var sb = buildingData[i];
    o3.position.set(sb.x, 0, sb.z); o3.scale.set(sb.w + 1.5, 0.18, sb.d + 1.5); o3.rotation.set(0, 0, 0); o3.updateMatrix();
    swMesh.setMatrixAt(i, o3.matrix);
    var sv = 0.62 + Math.random() * 0.18; col.setRGB(sv, sv * 1.02, sv * 1.08); swMesh.setColorAt(i, col);
  }
  scene.add(swMesh);

  // 먼 스카이라인(충돌 없음)
  var farN = 54;
  var fmesh = new THREE.InstancedMesh(bGeo, new THREE.MeshLambertMaterial({ color: 0xffffff }), farN);
  for (i = 0; i < farN; i++) {
    var ang = (i / farN) * Math.PI * 2 + seeded(7 + i)() * 0.08;
    var rad = 54 + seeded(11 + i)() * 26;
    var bw = 4 + seeded(13 + i)() * 7, bh = 9 + seeded(17 + i)() * 18;
    o3.position.set(Math.cos(ang) * rad, 0, Math.sin(ang) * rad);
    o3.rotation.set(0, seeded(19 + i)() * 3, 0); o3.scale.set(bw, bh, bw); o3.updateMatrix();
    fmesh.setMatrixAt(i, o3.matrix);
    var f = 0.075 + seeded(23 + i)() * 0.05;
    col.setRGB(f * 0.8, f * 0.9, f * 1.25); fmesh.setColorAt(i, col);
  }
  scene.add(fmesh);

  // 잔해
  var rubN = 64;
  var rubGeo = new THREE.BoxGeometry(1, 1, 1); rubGeo.translate(0, 0.5, 0);
  var rubMesh = new THREE.InstancedMesh(rubGeo, new THREE.MeshLambertMaterial({ color: 0xffffff }), rubN);
  var placed = 0, guard = 0;
  while (placed < rubN && guard++ < 900) {
    var rx = rand(-36, 36), rz = rand(-36, 36);
    if (insideAny(rx, rz, 0.6)) continue;
    var rs = rand(0.3, 1.1);
    o3.position.set(rx, 0, rz); o3.rotation.set(rand(-0.3, 0.3), rand(0, 6), rand(-0.3, 0.3)); o3.scale.set(rs, rs * rand(0.4, 1), rs); o3.updateMatrix();
    rubMesh.setMatrixAt(placed, o3.matrix);
    var rg2 = 0.2 + Math.random() * 0.09; col.setRGB(rg2, rg2, rg2 * 1.06); rubMesh.setColorAt(placed, col);
    placed++;
  }
  for (; placed < rubN; placed++) { o3.position.set(0, -9, 0); o3.scale.set(0, 0, 0); o3.updateMatrix(); rubMesh.setMatrixAt(placed, o3.matrix); }
  scene.add(rubMesh);

  // 버려진 차
  var carPos = [{ x: 8, z: -19, r: 0 }, { x: -24, z: 13, r: Math.PI / 2 }, { x: 24, z: 3, r: 0 }, { x: -8, z: 27, r: Math.PI / 2 }, { x: -19, z: -8, r: 0 }];
  var carBodyGeo = new THREE.BoxGeometry(1.85, 0.72, 4.1); carBodyGeo.translate(0, 0.52, 0);
  var carCabGeo = new THREE.BoxGeometry(1.62, 0.62, 1.95); carCabGeo.translate(0, 1.16, -0.15);
  var carBody = new THREE.InstancedMesh(carBodyGeo, new THREE.MeshLambertMaterial({ color: 0xffffff }), carPos.length);
  var carCab = new THREE.InstancedMesh(carCabGeo, new THREE.MeshLambertMaterial({ color: 0x0e1218 }), carPos.length);
  for (i = 0; i < carPos.length; i++) {
    var cp = carPos[i];
    o3.position.set(cp.x, 0, cp.z); o3.rotation.set(0, cp.r, 0); o3.scale.set(1, 1, 1); o3.updateMatrix();
    carBody.setMatrixAt(i, o3.matrix); carCab.setMatrixAt(i, o3.matrix);
    var cg = 0.1 + Math.random() * 0.08; col.setRGB(cg, cg * 1.05, cg * 1.12); carBody.setColorAt(i, col);
    var hw = cp.r ? 2.05 : 0.95, hd = cp.r ? 0.95 : 2.05;
    obstacles.push({ x: cp.x, z: cp.z, hw: hw, hd: hd });
  }
  scene.add(carBody); scene.add(carCab);

  // 가로등
  var poleGeo = new THREE.CylinderGeometry(0.09, 0.11, 6.2, 6); poleGeo.translate(0, 3.1, 0);
  var poleMat = new THREE.MeshLambertMaterial({ color: 0x22262e });
  var headGeo = new THREE.BoxGeometry(0.9, 0.16, 0.4);
  var headMat = new THREE.MeshBasicMaterial({ color: 0xffd9a2 });
  world.lampLights = [];
  for (i = 0; i < lamps.length; i++) {
    var lp = lamps[i];
    var pole = new THREE.Mesh(poleGeo, poleMat); pole.position.set(lp.x, 0, lp.z); scene.add(pole);
    var head = new THREE.Mesh(headGeo, headMat); head.position.set(lp.x + (lp.x < 0 ? 0.45 : -0.45), 6.1, lp.z); scene.add(head);
    var pl = new THREE.PointLight(0xffc98a, 34, 20, 1.8); pl.position.set(head.position.x, 6.0, lp.z); scene.add(pl);
    var pool = new THREE.Mesh(new THREE.CircleGeometry(5.2, 24), new THREE.MeshBasicMaterial({ map: TEX_GLOW, color: 0xffc98a, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false }));
    pool.rotation.x = -Math.PI / 2; pool.position.set(head.position.x, 0.035, lp.z); scene.add(pool);
    var bulb = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX_GLOW, color: 0xffd9a2, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    bulb.position.copy(head.position); bulb.scale.set(2.4, 2.4, 1); scene.add(bulb);
    world.lampLights.push(pl);
  }

  // 불타는 드럼통
  var drumGeo = new THREE.CylinderGeometry(0.42, 0.42, 1.0, 10); drumGeo.translate(0, 0.5, 0);
  var drumMat = new THREE.MeshLambertMaterial({ color: 0x2a2119 });
  world.fires = [];
  for (i = 0; i < barrels.length; i++) {
    var bp = barrels[i];
    var drum = new THREE.Mesh(drumGeo, drumMat); drum.position.set(bp.x, 0, bp.z); scene.add(drum);
    var fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX_FIRE, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.95, fog: false }));
    fl.position.set(bp.x, 1.5, bp.z); fl.scale.set(2.2, 2.8, 1); scene.add(fl);
    var fLight = new THREE.PointLight(0xff7a26, 30, 15, 1.9); fLight.position.set(bp.x, 1.7, bp.z); scene.add(fLight);
    obstacles.push({ x: bp.x, z: bp.z, hw: 0.55, hd: 0.55 });
    world.fires.push({ sprite: fl, light: fLight, x: bp.x, z: bp.z, seed: Math.random() * 9 });
  }

  // 경찰차
  var police = new THREE.Group();
  var pBody = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.8, 4.3), new THREE.MeshLambertMaterial({ color: 0x18243a }));
  pBody.position.y = 0.62; police.add(pBody);
  var pCab = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.66, 2.1), new THREE.MeshLambertMaterial({ color: 0x0f1724 }));
  pCab.position.set(0, 1.28, -0.15); police.add(pCab);
  var stripe = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.18, 3.0), new THREE.MeshBasicMaterial({ color: 0xe9eef8 }));
  stripe.position.set(0, 0.68, 0.2); police.add(stripe);
  var barRed = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.16, 0.34), new THREE.MeshBasicMaterial({ color: 0xff2d4a }));
  barRed.position.set(-0.4, 1.68, -0.1); police.add(barRed);
  var barBlue = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.16, 0.34), new THREE.MeshBasicMaterial({ color: 0x2f7bff }));
  barBlue.position.set(0.4, 1.68, -0.1); police.add(barBlue);
  var wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.26, 10); wheelGeo.rotateZ(Math.PI / 2);
  var wheelMat = new THREE.MeshLambertMaterial({ color: 0x0a0c10 });
  [[-0.95, 1.35], [0.95, 1.35], [-0.95, -1.35], [0.95, -1.35]].forEach(function (w) {
    var wh = new THREE.Mesh(wheelGeo, wheelMat); wh.position.set(w[0], 0.34, w[1]); police.add(wh);
  });
  police.position.set(POLICE.x, 0, POLICE.z); police.rotation.y = -0.45; scene.add(police);
  obstacles.push({ x: POLICE.x, z: POLICE.z, hw: 1.5, hd: 2.3 });
  var strobeR = new THREE.PointLight(0xff2244, 26, 12, 1.9), strobeB = new THREE.PointLight(0x2f7bff, 26, 12, 1.9);
  strobeR.position.set(POLICE.x - 0.5, 1.9, POLICE.z); strobeB.position.set(POLICE.x + 0.5, 1.9, POLICE.z);
  scene.add(strobeR); scene.add(strobeB);
  world.strobe = { r: strobeR, b: strobeB, barR: barRed, barB: barBlue };

  // 탈출 지점 표시(처음엔 숨김)
  var ex = new THREE.Group();
  var exRing = new THREE.Mesh(new THREE.RingGeometry(EXTRACT.r - 0.5, EXTRACT.r, 48), new THREE.MeshBasicMaterial({ color: 0x5ee7ff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
  exRing.rotation.x = -Math.PI / 2; exRing.position.y = 0.05; ex.add(exRing);
  var exRing2 = new THREE.Mesh(new THREE.RingGeometry(EXTRACT.r - 2.4, EXTRACT.r - 2.1, 40), new THREE.MeshBasicMaterial({ color: 0x5ee7ff, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
  exRing2.rotation.x = -Math.PI / 2; exRing2.position.y = 0.06; ex.add(exRing2);
  var exBeam = new THREE.Mesh(new THREE.CylinderGeometry(EXTRACT.r - 0.3, EXTRACT.r - 0.3, 14, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0x5ee7ff, transparent: true, opacity: 0.06, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  exBeam.position.y = 7; ex.add(exBeam);
  ex.visible = false; scene.add(ex);
  world.extract = ex;

  // 비(줄기)
  var DROPS = isTouch ? 620 : 950;
  var rainGeo = new THREE.BufferGeometry();
  var rainPos = new Float32Array(DROPS * 6);
  var rainD = [];
  for (i = 0; i < DROPS; i++) {
    var ddx = rand(-36, 36), ddz = rand(-36, 36), ddy = rand(0, 26);
    rainD.push({ x: ddx, y: ddy, z: ddz, v: rand(22, 34) });
    rainPos[i * 6] = ddx; rainPos[i * 6 + 1] = ddy; rainPos[i * 6 + 2] = ddz;
    rainPos[i * 6 + 3] = ddx + 0.35; rainPos[i * 6 + 4] = ddy - 0.7; rainPos[i * 6 + 5] = ddz;
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  var rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0x9fc4e8, transparent: true, opacity: 0.34 }));
  rain.frustumCulled = false; scene.add(rain);
  world.rain = { mesh: rain, data: rainD, pos: rainPos };

  // 달(안개 없는 스프라이트)
  var moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX_GLOW, color: 0xbcd2ff, transparent: true, opacity: 0.5, depthWrite: false, fog: false }));
  moon.scale.set(26, 26, 1); moon.position.set(-58, 46, -96); scene.add(moon);

  // 플레이어
  var p = new THREE.Group();
  var jacket = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.96, 10), new THREE.MeshLambertMaterial({ color: 0x5f7f96 }));
  jacket.position.y = 1.02; p.add(jacket);
  var vest = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.5, 0.42), new THREE.MeshLambertMaterial({ color: 0x93a9b3 }));
  vest.position.y = 1.14; p.add(vest);
  var head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 10), new THREE.MeshLambertMaterial({ color: 0xd7ae86 }));
  head.position.y = 1.7; p.add(head);
  var hat = new THREE.Mesh(new THREE.SphereGeometry(0.265, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), new THREE.MeshLambertMaterial({ color: 0x2b3a44 }));
  hat.position.y = 1.74; p.add(hat);
  var pack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.58, 0.26), new THREE.MeshLambertMaterial({ color: 0x4a3a2a }));
  pack.position.set(0, 1.16, -0.36); p.add(pack);
  var gun = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.13, 0.6), new THREE.MeshLambertMaterial({ color: 0x14171b }));
  gun.position.set(0.24, 1.22, 0.44); p.add(gun);
  var lampCone = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.28, 8), new THREE.MeshBasicMaterial({ color: 0xfff2c8 }));
  lampCone.rotation.x = Math.PI / 2; lampCone.position.set(-0.24, 1.24, 0.4); p.add(lampCone);
  p.position.set(0, 0, -8); p.scale.setScalar(1.36); scene.add(p);
  world.player = p;
  var beam = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 11), new THREE.MeshBasicMaterial({ map: TEX_GLOW, color: 0xfff0c2, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending }));
  beam.rotation.x = -Math.PI / 2; beam.position.set(0, 0.045, 5.6); p.add(beam);
  world.beam = beam;
  var pl = new THREE.PointLight(0x9fc8ff, 12, 9, 2); pl.position.set(0, 2.2, 0.2); p.add(pl);
  world.playerLight = pl;

  // 손전등
  var spot = new THREE.SpotLight(0xfff1c6, 90, 34, Math.PI / 7.2, 0.5, 1.5);
  spot.position.set(0, 1.45, 0);
  var spotTarget = new THREE.Object3D(); spotTarget.position.set(0, 0.6, 9);
  scene.add(spotTarget); spot.target = spotTarget; p.add(spot);
  world.spot = spot; world.spotTarget = spotTarget;

  // 총구 섬광
  var muzzle = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX_GLOW, color: 0xffe6a0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
  muzzle.scale.set(1.1, 1.1, 1); muzzle.visible = false; p.add(muzzle);
  muzzle.position.set(0.24, 1.25, 0.86);
  world.muzzle = muzzle;

  // 감염자(InstancedMesh 3개)
  var zBodyGeo = new THREE.CapsuleGeometry(0.31, 0.86, 4, 8); zBodyGeo.translate(0, 0.94, 0);
  var zHeadGeo = new THREE.SphereGeometry(0.23, 10, 8); zHeadGeo.translate(0, 1.6, 0.06);
  var zEyeGeo = new THREE.SphereGeometry(0.062, 6, 5);
  world.zBody = new THREE.InstancedMesh(zBodyGeo, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x0a1208 }), MAXZ);
  world.zHead = new THREE.InstancedMesh(zHeadGeo, new THREE.MeshLambertMaterial({ color: 0xffffff }), MAXZ);
  world.zEye = new THREE.InstancedMesh(zEyeGeo, new THREE.MeshBasicMaterial({ color: 0xff5a3c }), MAXZ * 2);
  world.zBody.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  world.zBody.frustumCulled = false;
  world.zHead.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  world.zHead.frustumCulled = false;
  world.zEye.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  world.zEye.frustumCulled = false;
  for (i = 0; i < MAXZ; i++) {
    col.setRGB(0.13 + Math.random() * 0.06, 0.18 + Math.random() * 0.07, 0.12 + Math.random() * 0.04);
    world.zBody.setColorAt(i, col);
    col.setRGB(0.26 + Math.random() * 0.08, 0.3 + Math.random() * 0.08, 0.23);
    world.zHead.setColorAt(i, col);
  }
  scene.add(world.zBody); scene.add(world.zHead); scene.add(world.zEye);
  var zRingGeo = new THREE.RingGeometry(0.52, 0.72, 14); zRingGeo.rotateX(-Math.PI / 2);
  world.zRing = new THREE.InstancedMesh(zRingGeo, new THREE.MeshBasicMaterial({ color: 0xff4d6d, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }), MAXZ);
  world.zRing.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  world.zRing.frustumCulled = false;
  scene.add(world.zRing);

  // 탄 궤적 풀
  var tg = new THREE.BoxGeometry(0.035, 0.035, 1); tg.translate(0, 0, 0.5);
  world.tracers = [];
  for (i = 0; i < 8; i++) {
    var tm = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    tm.visible = false; scene.add(tm); world.tracers.push({ mesh: tm, life: 0 });
  }

  // 생존자
  world.survivors = [];
  var sBodyGeo = new THREE.CylinderGeometry(0.28, 0.34, 0.98, 9); sBodyGeo.translate(0, 1.0, 0);
  var sHeadGeo = new THREE.SphereGeometry(0.23, 10, 8);
  for (i = 0; i < 5; i++) {
    var sg = new THREE.Group();
    var sb = new THREE.Mesh(sBodyGeo, new THREE.MeshLambertMaterial({ color: pick([0xd9e2ee, 0xe8d5b0, 0xc4d6c0, 0xe0c6cf, 0xc6d2e2]), emissive: 0x222a33 }));
    sg.add(sb);
    var sh = new THREE.Mesh(sHeadGeo, new THREE.MeshLambertMaterial({ color: 0xd8b48e })); sh.position.y = 1.6; sg.add(sh);
    var beam = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 9, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0x5ee7ff, transparent: true, opacity: 0.11, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    beam.position.y = 4.6; sg.add(beam);
    var ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.86, 24), new THREE.MeshBasicMaterial({ color: 0x5ee7ff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; sg.add(ring);
    var sglow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX_GLOW, color: 0x5ee7ff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    sglow.position.y = 1.0; sglow.scale.set(3.0, 3.0, 1); sg.add(sglow);
    sg.visible = false; scene.add(sg);
    world.survivors.push({ g: sg, beam: beam, ring: ring, x: 0, z: 0, rescued: false, follow: 0, ph: Math.random() * 6 });
  }

  // 보급 상자
  world.crates = [];
  var cGeo = new THREE.BoxGeometry(0.85, 0.62, 0.85); cGeo.translate(0, 0.31, 0);
  var cMat = new THREE.MeshLambertMaterial({ color: 0x6d5426, emissive: 0x3a2a08 });
  var cEdgeMat = new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false });
  for (i = 0; i < 10; i++) {
    var cg2 = new THREE.Group();
    cg2.add(new THREE.Mesh(cGeo, cMat));
    var edge = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.82, 1.05), cEdgeMat);
    edge.position.y = 0.31; cg2.add(edge);
    var glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX_GLOW, color: 0xffd166, transparent: true, opacity: 0.38, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    glow.position.y = 0.9; glow.scale.set(1.6, 1.6, 1); cg2.add(glow);
    cg2.visible = false; scene.add(cg2);
    world.crates.push({ g: cg2, x: 0, z: 0, on: false, ph: Math.random() * 6 });
  }
}

function insideAny(x, z, pad) {
  for (var i = 0; i < obstacles.length; i++) {
    var b = obstacles[i];
    if (Math.abs(x - b.x) < b.hw + pad && Math.abs(z - b.z) < b.hd + pad) return true;
  }
  return false;
}

/* ---------- 게임 상태 ---------- */
var player = { x: 0, z: -8, hp: 100, fx: 0, fz: -1, dashT: 0, dashCd: 0, inv: 0, atkFlash: 0 };
var zombies = [], survivors = [], crates = [];
var keys = {}, joy = null, joyIdle = true;
var score = 0, kills = 0, wave = 1, waveT = WAVE_TIME, rescued = 0, combo = 0, comboT = 0;
var spawnT = 1.0, crateT = 8, dying = 0, over = true, extracted = false, started = false;
var hitFlash = 0, ambientT = 0, hudKey = '';
var pops = [];           // 3D 위치 → 2D 파티클 예약
var fx = new A.FX();
var TMPV = new THREE.Vector3();
var dummy = new THREE.Object3D();

/* ---------- 배치/리셋 ---------- */
function freeSpot(pad, minFromPlayer) {
  for (var k = 0; k < 80; k++) {
    var a = Math.random() * Math.PI * 2, r = rand(8, BOUND - 4);
    var x = clamp(player.x + Math.cos(a) * r, -BOUND, BOUND);
    var z = clamp(player.z + Math.sin(a) * r, -BOUND, BOUND);
    if (insideAny(x, z, pad)) continue;
    if (minFromPlayer && Math.sqrt((x - player.x) * (x - player.x) + (z - player.z) * (z - player.z)) < minFromPlayer) continue;
    return { x: x, z: z };
  }
  return { x: rand(-BOUND, BOUND), z: rand(-BOUND, BOUND) };
}

function resetWorld() {
  var i;
  player.x = 0; player.z = -10; player.hp = 100; player.fx = 0; player.fz = -1;
  player.dashT = 0; player.dashCd = 0; player.inv = 0;
  score = 0; kills = 0; wave = 1; waveT = WAVE_TIME; rescued = 0; combo = 0; comboT = 0;
  spawnT = 0.8; crateT = 8; dying = 0; over = false; extracted = false; started = true;
  hitFlash = 0; pops.length = 0; fx.clear();
  zombies.length = 0;
  world.extract.visible = false;
  world.player.position.set(player.x, 0, player.z);
  world.player.rotation.set(0, 0, 0);
  world.player.visible = true;

  // 생존자 5명
  survivors.length = 0;
  var used = [{ x: 0, z: 0 }];
  for (i = 0; i < 5; i++) {
    var sp = null;
    for (var k = 0; k < 60; k++) {
      var q = freeSpot(1.2, 14);
      var far = true;
      for (var u = 0; u < used.length; u++) if (Math.abs(q.x - used[u].x) < 9 && Math.abs(q.z - used[u].z) < 9) far = false;
      if (far) { sp = q; break; }
    }
    if (!sp) sp = freeSpot(1.2, 12);
    used.push(sp);
    var w = world.survivors[i];
    w.x = sp.x; w.z = sp.z; w.rescued = false; w.follow = 0; w.g.visible = true;
    w.g.position.set(sp.x, 0, sp.z); w.beam.visible = true;
    survivors.push(w);
  }

  // 보급 상자
  crates.length = 0;
  for (i = 0; i < 10; i++) {
    var c = world.crates[i]; var cs = freeSpot(1, 6);
    c.x = cs.x; c.z = cs.z; c.on = true; c.g.visible = true; c.g.position.set(cs.x, 0, cs.z);
    crates.push(c);
  }

  for (i = 0; i < 4; i++) spawnZombie();
  hud(true);
  S.banner('DISTRICT 7', '생존자 5명을 찾아 탈출하세요');
}

/* ---------- 입력 ---------- */
function inputVector() {
  var x = 0, z = 0;
  if (keys.ArrowLeft || keys.a || keys.A) x -= 1;
  if (keys.ArrowRight || keys.d || keys.D) x += 1;
  if (keys.ArrowUp || keys.w || keys.W) z -= 1;
  if (keys.ArrowDown || keys.s || keys.S) z += 1;
  if (joy) { x += joy.vx; z += joy.vy; }
  var len = Math.sqrt(x * x + z * z);
  if (len > 1) { x /= len; z /= len; }
  return { x: x, z: z, len: Math.min(1, len) };
}

function doDash() {
  if (S.state !== 'playing' || player.dashCd > 0 || player.dashT > 0) return;
  player.dashT = 0.2; player.dashCd = 1.35; player.inv = Math.max(player.inv, 0.3);
  var v = inputVector();
  if (v.len < 0.1) { player.fx = player.fx || Math.SQRT1_2; player.fz = player.fz || Math.SQRT1_2; }
  player.dashX = v.len > 0.1 ? v.x : player.fx;
  player.dashZ = v.len > 0.1 ? v.z : player.fz;
  A.sfx('whoosh', 1.1); A.vibrate(30);
  fx.ring(S.W / 2, S.H * 0.6, '#a8ff60', 60, 0.4);
}
function isDashBtn(x, y) {
  if (!isTouch) return false;
  var bx = S.W - 100, by = S.H - 126, r = 58;
  return (x - bx) * (x - bx) + (y - by) * (y - by) < r * r;
}

/* ---------- 플레이 업데이트 ---------- */
function update(dt) {
  ambient(dt);
  fx.update(dt);
  if (over) return;
  if (dying > 0) {
    dying -= dt;
    world.player.rotation.z = Math.min(Math.PI / 2, world.player.rotation.z + dt * 2.4);
    if (dying <= 0) {
      S.gameOver(Math.floor(score), [['구조', rescued + '/5'], ['처치', kills], ['웨이브', wave]]);
    }
    return;
  }
  if (hitFlash > 0) hitFlash -= dt;
  if (player.inv > 0) player.inv -= dt;
  if (player.dashCd > 0) player.dashCd -= dt;
  if (comboT > 0) { comboT -= dt; if (comboT <= 0) combo = 0; }
  flashMuzzle = Math.max(0, flashMuzzle - dt);

  var v = inputVector();
  var speed = 5.4;
  if (player.dashT > 0) {
    player.dashT -= dt;
    speed = 17.5;
    v = { x: player.dashX, z: player.dashZ, len: 1 };
    if (Math.random() < 0.7) pops.push({ x: player.x + rand(-0.3, 0.3), y: 1.0, z: player.z + rand(-0.3, 0.3), c: '#a8ff60', n: 2, s: 3, kind: 'trail' });
  }
  if (v.len > 0.05) {
    var nx = v.x / Math.max(0.0001, Math.sqrt(v.x * v.x + v.z * v.z));
    var nz = v.z / Math.max(0.0001, Math.sqrt(v.x * v.x + v.z * v.z));
    player.fx = lerp(player.fx, nx, 1 - Math.pow(0.001, dt));
    player.fz = lerp(player.fz, nz, 1 - Math.pow(0.001, dt));
    var fl = Math.sqrt(player.fx * player.fx + player.fz * player.fz) || 1;
    player.fx /= fl; player.fz /= fl;
    moveEntity(player, nx * speed * dt, nz * speed * dt, 0.42);
  }
  world.player.position.set(player.x, 0, player.z);
  world.player.rotation.y = Math.atan2(player.fx, player.fz);
  world.player.position.y = Math.abs(Math.sin(ambientT * 9)) * 0.05 * (v.len > 0.05 ? 1 : 0.2);

  // 손전등 방향
  var sx = player.x + player.fx * 7, sz = player.z + player.fz * 7;
  world.spotTarget.position.set(sx - player.x, 0.4, sz - player.z);

  // 웨이브
  waveT -= dt;
  if (waveT <= 0) {
    wave++; waveT = WAVE_TIME;
    S.banner('WAVE ' + wave, '감염자 무리가 몰려옵니다');
    A.sfx('level', 0.9); A.music.mood(wave >= 5 ? 'danger' : null);
    for (var w = 0; w < 3 + Math.min(8, wave); w++) spawnZombie();
  }

  // 감염자 생성
  spawnT -= dt;
  if (spawnT <= 0) {
    spawnT = Math.max(0.8, 1.7 - wave * 0.11);
    spawnZombie();
    if (wave >= 3) spawnZombie();
    if (wave >= 6 && Math.random() < 0.5) spawnZombie();
  }

  // 탄약(자동 사격)
  fireT -= dt;
  if (fireT <= 0 && zombies.length) {
    var tgt = nearestZombie();
    if (tgt) { fireT = 0.22; shoot(tgt); }
    else fireT = 0.06;
  }

  updateZombies(dt);
  updateSurvivors(dt);
  updateCrates(dt);

  // 탈출
  if (extracted) {
    var dx = player.x - EXTRACT.x, dz = player.z - EXTRACT.z;
    if (dx * dx + dz * dz < EXTRACT.r * EXTRACT.r) {
      over = true;
      score += 2000 + Math.max(0, Math.floor(player.hp)) * 15;
      A.sfx('win'); A.vibrate([30, 60, 30]);
      S.gameOver(Math.floor(score), [['생존자', '5/5'], ['처치', kills], ['웨이브', wave]], { kick: 'EXTRACTION', win: true });
      return;
    }
  }
  hud(false);
}
var fireT = 0, flashMuzzle = 0;

function moveEntity(e, dx, dz, r) {
  e.x += dx;
  resolve(e, r);
  e.z += dz;
  resolve(e, r);
  e.x = clamp(e.x, -BOUND, BOUND); e.z = clamp(e.z, -BOUND, BOUND);
}
function resolve(e, r) {
  for (var i = 0; i < obstacles.length; i++) {
    var b = obstacles[i];
    var dx = e.x - b.x, dz = e.z - b.z;
    var ox = b.hw + r - Math.abs(dx), oz = b.hd + r - Math.abs(dz);
    if (ox > 0 && oz > 0) {
      if (ox < oz) e.x += dx < 0 ? -ox : ox;
      else e.z += dz < 0 ? -oz : oz;
    }
  }
}
function blockedLine(x0, z0, x1, z1) {
  for (var i = 1; i < 7; i++) {
    var t = i / 7, x = lerp(x0, x1, t), z = lerp(z0, z1, t);
    for (var k = 0; k < obstacles.length; k++) {
      var b = obstacles[k];
      if (Math.abs(x - b.x) < b.hw && Math.abs(z - b.z) < b.hd) return true;
    }
  }
  return false;
}

function spawnZombie() {
  if (zombies.length >= MAXZ) return;
  var a = Math.random() * Math.PI * 2, r = rand(17, 26);
  var x = clamp(player.x + Math.cos(a) * r, -BOUND + 1, BOUND - 1);
  var z = clamp(player.z + Math.sin(a) * r, -BOUND + 1, BOUND - 1);
  if (insideAny(x, z, 0.6)) { x = clamp(player.x + rand(-20, 20), -BOUND, BOUND); z = clamp(player.z + rand(-20, 20), -BOUND, BOUND); }
  var runner = wave >= 3 && Math.random() < 0.24;
  zombies.push({
    x: x, z: z, hx: x, hz: z, hp: (runner ? 40 : 58) + wave * 7, max: (runner ? 40 : 58) + wave * 7,
    speed: (runner ? 3.7 : 2.1) + wave * 0.09, runner: runner, atk: rand(0, 0.8), dead: 0, ph: Math.random() * 6, ang: 0, side: 1, sideT: 0
  });
}

function nearestZombie() {
  var best = null, bd = 12.5 * 12.5;
  for (var i = 0; i < zombies.length; i++) {
    var zb = zombies[i]; if (zb.dead) continue;
    var d = (zb.x - player.x) * (zb.x - player.x) + (zb.z - player.z) * (zb.z - player.z);
    if (d < bd && !blockedLine(player.x, player.z, zb.x, zb.z)) { bd = d; best = zb; }
  }
  return best;
}

function shoot(zb) {
  var gx = player.x + player.fx * 0.5, gz = player.z + player.fz * 0.5;
  var ang = Math.atan2(zb.x - player.x, zb.z - player.z);
  player.fx = Math.cos(ang); player.fz = Math.sin(ang);
  world.player.rotation.y = Math.atan2(player.fx, player.fz);
  var dmg = 30;
  zb.hp -= dmg;
  flashMuzzle = 0.055;
  world.muzzle.visible = true;
  world.muzzle.material.rotation = Math.random() * 6;
  var tr = null;
  for (var i = 0; i < world.tracers.length; i++) if (world.tracers[i].life <= 0) { tr = world.tracers[i]; break; }
  if (tr) {
    var m = tr.mesh;
    m.position.set(gx, 1.24, gz);
    m.lookAt(zb.x, 1.1, zb.z);
    m.scale.set(1, 1, Math.max(0.4, Math.sqrt((zb.x - gx) * (zb.x - gx) + (zb.z - gz) * (zb.z - gz))));
    m.material.opacity = 0.95; m.visible = true; tr.life = 0.06;
  }
  A.sfx('shoot', rand(0.92, 1.08), clamp((zb.x - player.x) / 12, -1, 1));
  if (zb.hp <= 0) killZombie(zb);
  else {
    pops.push({ x: zb.x, y: 1.2, z: zb.z, c: '#ff6a4a', n: 5, s: 2.2, kind: 'hit' });
    A.sfx('hit', rand(0.9, 1.1));
  }
}

function killZombie(zb) {
  zb.dead = 0.34; zb.hp = 0; kills++;
  combo++; comboT = 3.8;
  var mult = Math.min(5, 1 + Math.floor(combo / 3));
  var pts = (zb.runner ? 70 : 40) * mult;
  score += pts;
  pops.push({ x: zb.x, y: 1.1, z: zb.z, c: zb.runner ? '#ffd166' : '#a8ff60', n: 14, s: 3.4, kind: 'kill', text: '+' + pts, mult: mult });
  A.sfx('boom', zb.runner ? 1.2 : 0.9, clamp((zb.x - player.x) / 12, -1, 1));
  fx.shake(3, 0.12);
  if (Math.random() < 0.07) dropCrate(zb.x, zb.z);
}

function dropCrate(x, z) {
  for (var i = 0; i < crates.length; i++) if (!crates[i].on) {
    var c = crates[i]; c.x = x; c.z = z; c.on = true; c.g.visible = true; c.g.position.set(x, 0, z);
    return;
  }
}

function updateZombies(dt) {
  var i, j;
  for (i = zombies.length - 1; i >= 0; i--) {
    var z = zombies[i];
    if (z.dead > 0) { z.dead -= dt; if (z.dead <= 0) { zombies.splice(i, 1); } continue; }
    var dx = player.x - z.x, dz = player.z - z.z;
    var d = Math.sqrt(dx * dx + dz * dz) || 1;
    var sp = z.speed;
    // 서로 조금씩 밀어내어 한 덩어리로 겹치지 않게
    var px = 0, pz = 0;
    for (j = 0; j < zombies.length; j++) {
      if (j === i) continue;
      var o = zombies[j]; if (o.dead) continue;
      var ox = z.x - o.x, oz = z.z - o.z, od = ox * ox + oz * oz;
      if (od < 1.6 && od > 0.0001) { var inv = 0.5 / Math.sqrt(od); px += ox * inv; pz += oz * inv; }
    }
    var nx = dx / d * sp + px * 2.4, nz = dz / d * sp + pz * 2.4;
    var bx0 = z.x, bz0 = z.z;
    moveEntity(z, nx * dt, nz * dt, 0.34);
    var step = sp * dt;
    if (step > 0.001) {
      var moved = Math.sqrt((z.x - bx0) * (z.x - bx0) + (z.z - bz0) * (z.z - bz0));
      if (moved < step * 0.5 && !(z.sideT > 0)) { z.side = Math.random() < 0.5 ? -1 : 1; z.sideT = 0.85; }
    }
    if (z.sideT > 0) { // 벽에 막히면 옆으로 비켜 돌아갑니다
      z.sideT -= dt;
      moveEntity(z, Math.cos(z.ang) * z.side * sp * 0.95 * dt, -Math.sin(z.ang) * z.side * sp * 0.95 * dt, 0.34);
    }
    z.ang = Math.atan2(dx, dz);
    z.atk -= dt;
    if (d < 1.5 && z.atk <= 0) {
      z.atk = 1.25;
      if (player.inv <= 0) {
        player.hp -= z.runner ? 10 : 7;
        hitFlash = 0.5; player.inv = 0.5;
        fx.flashIt('#ff2244', 0.55); fx.shake(9, 0.3);
        A.sfx('hurt'); A.vibrate(120);
        if (player.hp <= 0) { player.hp = 0; dying = 1.5; A.sfx('over'); }
      }
    }
  }
}

function updateSurvivors(dt) {
  for (var i = 0; i < survivors.length; i++) {
    var s = survivors[i];
    if (!s.rescued) {
      s.g.position.y = Math.sin(ambientT * 1.6 + s.ph) * 0.05;
      s.ring.scale.setScalar(1 + Math.sin(ambientT * 2.2 + s.ph) * 0.08);
      var dx = player.x - s.x, dz = player.z - s.z;
      if (dx * dx + dz * dz < 2.4 * 2.4) {
        s.rescued = true; s.beam.visible = false; s.ring.visible = false;
        rescued++; score += 500;
        A.sfx('power'); A.vibrate(60);
        pops.push({ x: s.x, y: 1.4, z: s.z, c: '#5ee7ff', n: 20, s: 4, kind: 'rescue', text: '+500' });
        if (rescued >= 5) {
          extracted = true; world.extract.visible = true;
          S.banner('EXTRACTION READY', '경찰차 탈출 지점으로 이동');
          A.sfx('level'); A.vibrate([40, 60, 40]);
        } else {
          S.banner('생존자 구조 ' + rescued + '/5', '계속 수색하세요');
        }
      }
    } else {
      // 구조된 생존자는 플레이어 뒤를 따라옵니다
      s.follow = Math.min(1, s.follow + dt * 0.8);
      var ang = (i / 5) * Math.PI * 2;
      var tx = player.x - player.fx * (1.6 + i * 0.25) + Math.cos(ang + ambientT * 0.2) * 1.1;
      var tz = player.z - player.fz * (1.6 + i * 0.25) + Math.sin(ang + ambientT * 0.2) * 1.1;
      s.x = lerp(s.x, tx, 1 - Math.pow(0.02, dt));
      s.z = lerp(s.z, tz, 1 - Math.pow(0.02, dt));
      s.g.position.set(s.x, Math.abs(Math.sin(ambientT * 7 + i)) * 0.04, s.z);
      s.g.rotation.y = Math.atan2(player.x - s.x, player.z - s.z);
    }
  }
}

function updateCrates(dt) {
  crateT -= dt;
  if (crateT <= 0) {
    crateT = 9;
    for (var i = 0; i < crates.length; i++) if (!crates[i].on) {
      var sp = freeSpot(1, 8); var c = crates[i];
      c.x = sp.x; c.z = sp.z; c.on = true; c.g.visible = true; c.g.position.set(sp.x, 0, sp.z);
      break;
    }
  }
  for (var k = 0; k < crates.length; k++) {
    var cr = crates[k]; if (!cr.on) continue;
    cr.g.rotation.y += dt * 0.6;
    cr.g.position.y = Math.sin(ambientT * 2 + cr.ph) * 0.06;
    var dx = player.x - cr.x, dz = player.z - cr.z;
    if (dx * dx + dz * dz < 1.7 * 1.7) {
      cr.on = false; cr.g.visible = false;
      player.hp = Math.min(100, player.hp + 20);
      score += 120;
      A.sfx('coin'); A.vibrate(25);
      pops.push({ x: cr.x, y: 1.0, z: cr.z, c: '#ffd166', n: 12, s: 3, kind: 'crate', text: '+120' });
    }
  }
}

/* ---------- 장면 환경(비·불·경광등) ---------- */
function ambient(dt) {
  ambientT += dt;
  var t = ambientT;
  // 비
  var rn = world.rain, arr = rn.pos;
  for (var i = 0; i < rn.data.length; i++) {
    var d = rn.data[i];
    d.y -= d.v * dt;
    d.x += 2.2 * dt;
    if (d.y < -0.5) { d.y = rand(18, 30); d.x = rand(-38, 38); d.z = rand(-38, 38); }
    arr[i * 6] = d.x; arr[i * 6 + 1] = d.y; arr[i * 6 + 2] = d.z;
    arr[i * 6 + 3] = d.x + 0.4; arr[i * 6 + 4] = d.y - 0.75; arr[i * 6 + 5] = d.z;
  }
  rn.mesh.position.set(camera.position.x, 0, camera.position.z);
  rn.mesh.geometry.attributes.position.needsUpdate = true;

  // 불
  for (var f = 0; f < world.fires.length; f++) {
    var fi = world.fires[f];
    var k = 0.86 + Math.sin(t * 9 + fi.seed) * 0.1 + Math.sin(t * 21 + fi.seed * 2) * 0.05;
    fi.sprite.scale.set(2.1 * k, 2.9 * k, 1);
    fi.light.intensity = 22 + k * 18;
  }
  // 경광등
  var s = Math.sin(t * 7.5);
  var onR = s > 0 ? 1 : 0.12, onB = s > 0 ? 0.12 : 1;
  world.strobe.r.intensity = 30 * onR; world.strobe.b.intensity = 30 * onB;
  world.strobe.barR.material.opacity = 1; world.strobe.barB.material.opacity = 1;
  world.strobe.barR.scale.setScalar(0.9 + onR * 0.12);
  world.strobe.barB.scale.setScalar(0.9 + onB * 0.12);
  // 탈출 지점 숨쉬기
  if (world.extract.visible) {
    var p = 0.5 + Math.sin(t * 3) * 0.25;
    world.extract.children[0].material.opacity = p;
    world.extract.children[2].material.opacity = 0.05 + p * 0.05;
  }
  // 총구 섬광
  if (flashMuzzle <= 0) world.muzzle.visible = false;
  else { world.muzzle.material.opacity = flashMuzzle / 0.055; world.muzzle.scale.setScalar(rand(0.9, 1.4)); }

  // 탄 궤적 수명
  for (var q = 0; q < world.tracers.length; q++) {
    var tr = world.tracers[q]; if (tr.life > 0) {
      tr.life -= dt;
      tr.mesh.material.opacity = Math.max(0, tr.life / 0.06) * 0.9;
      if (tr.life <= 0) tr.mesh.visible = false;
    }
  }

  // 감염자 인스턴스 갱신
  var n = 0;
  for (var z = 0; z < zombies.length && n < MAXZ; z++) {
    var zb = zombies[z];
    var dead = zb.dead > 0;
    var sc = dead ? Math.max(0, zb.dead / 0.34) : 1;
    var bob = Math.sin(ambientT * 7 + zb.ph) * 0.06;
    var lean = dead ? 1.25 : 0.34;
    dummy.position.set(zb.x, dead ? 0 : bob, zb.z);
    dummy.rotation.set(lean * Math.cos(zb.ang), zb.ang, lean * Math.sin(zb.ang) * 0.4);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    world.zBody.setMatrixAt(n, dummy.matrix);
    dummy.position.set(zb.x, 0.03, zb.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(sc, 1, sc); dummy.updateMatrix();
    world.zRing.setMatrixAt(n, dummy.matrix);
    dummy.position.set(zb.x + Math.sin(zb.ang) * 0.2, (dead ? 0 : bob), zb.z + Math.cos(zb.ang) * 0.2);
    dummy.rotation.set(0, zb.ang, 0);
    dummy.updateMatrix();
    world.zHead.setMatrixAt(n, dummy.matrix);
    // 눈(머리 앞)
    for (var e = 0; e < 2; e++) {
      var side = e ? 1 : -1;
      var ex = zb.x + Math.sin(zb.ang) * 0.34 + Math.cos(zb.ang) * 0.09 * side;
      var ez = zb.z + Math.cos(zb.ang) * 0.34 - Math.sin(zb.ang) * 0.09 * side;
      dummy.position.set(ex, (dead ? 0 : bob) + 1.64, ez);
      dummy.rotation.set(0, 0, 0); dummy.scale.set(sc, sc, sc); dummy.updateMatrix();
      world.zEye.setMatrixAt(n * 2 + e, dummy.matrix);
    }
    n++;
  }
  for (var h = n; h < MAXZ; h++) {
    dummy.position.set(0, -20, 0); dummy.scale.set(0, 0, 0); dummy.updateMatrix();
    world.zBody.setMatrixAt(h, dummy.matrix); world.zHead.setMatrixAt(h, dummy.matrix); world.zRing.setMatrixAt(h, dummy.matrix);
    world.zEye.setMatrixAt(h * 2, dummy.matrix); world.zEye.setMatrixAt(h * 2 + 1, dummy.matrix);
  }
  world.zBody.instanceMatrix.needsUpdate = true;
  world.zHead.instanceMatrix.needsUpdate = true;
  world.zEye.instanceMatrix.needsUpdate = true;
  world.zRing.instanceMatrix.needsUpdate = true;
  if (world.zBody.instanceColor) world.zBody.instanceColor.needsUpdate = false;
}

/* ---------- 카메라와 3D 렌더 ---------- */
var camPos = new THREE.Vector3(0, 19, 2);
function draw3D(dt) {
  if (!renderer) return;
  var st = S ? S.state : 'ready';
  var tx, ty, tz, lx, ly, lz;
  if (st === 'ready') {
    var a = ambientT * 0.12;
    tx = Math.cos(a) * 26; tz = Math.sin(a) * 26; ty = 16;
    lx = 0; ly = 2.6; lz = 0;
  } else if (S.W < S.H) {
    tx = player.x; tz = player.z + 9.6; ty = 15.0;
    lx = player.x; ly = 1.1; lz = player.z - 3.2;
  } else {
    tx = player.x; tz = player.z + 11.4; ty = 12.2;
    lx = player.x; ly = 1.25; lz = player.z - 3.4;
    if (st === 'over' || dying > 0) { ty += 3; tz += 4; }
  }
  var k = st === 'ready' ? 1 : 1 - Math.pow(0.0016, dt);
  camPos.x = lerp(camPos.x, tx, k); camPos.y = lerp(camPos.y, ty, k); camPos.z = lerp(camPos.z, tz, k);
  var sh = fx.offset();
  camera.position.set(camPos.x + sh[0] * 0.012, camPos.y + (st === 'ready' ? 0 : sh[1] * 0.008), camPos.z);
  camera.lookAt(lx, ly, lz);
  renderer.render(scene, camera);
}

/* ---------- 2D 오버레이 ---------- */
function project(x, y, z) {
  TMPV.set(x, y, z).project(camera);
  return { x: (TMPV.x * 0.5 + 0.5) * S.W, y: (-TMPV.y * 0.5 + 0.5) * S.H, z: TMPV.z };
}

function drawOverlay(c, dt) {
  var W = S.W, H = S.H;
  c.clearRect(0, 0, W, H);
  if (!renderer) { hud(); return; }
  var i, p;

  // 3D 위치의 파티클을 화면 좌표로
  for (i = 0; i < pops.length; i++) {
    p = pops[i];
    var sp = project(p.x, p.y, p.z);
    if (sp.z > 1 || sp.x < -40 || sp.x > W + 40) continue;
    if (p.kind === 'kill') {
      fx.burst(sp.x, sp.y, p.c, p.n, 250, 0.55, p.s);
      fx.text(sp.x, sp.y - 14, p.text, p.c, p.mult > 1 ? 24 : 19);
      if (p.mult > 2) fx.text(sp.x, sp.y - 34, 'x' + p.mult, '#ffd166', 17);
    } else if (p.kind === 'rescue') {
      fx.burst(sp.x, sp.y, p.c, p.n, 300, 0.7, 4);
      fx.ring(sp.x, sp.y, p.c, 70, 0.6);
      fx.text(sp.x, sp.y - 20, p.text, p.c, 22);
    } else if (p.kind === 'crate') {
      fx.burst(sp.x, sp.y, p.c, p.n, 220, 0.5, 3);
      fx.text(sp.x, sp.y - 16, p.text, p.c, 20);
    } else {
      fx.burst(sp.x, sp.y, p.c, p.n, 170, 0.3, p.s);
    }
  }
  pops.length = 0;

  c.save();
  var off = fx.offset();
  c.translate(off[0], off[1]);
  fx.draw(c);
  c.restore();
  fx.drawFlash(c, W, H);

  if (S.state === 'playing' || S.state === 'paused') {
    drawObjective(c);
    drawRadar(c);
    if (isTouch) { drawJoystick(c); drawDash(c); }
  }
}

function edgeArrow(c, wx, wz, color, label) {
  var dx = wx - player.x, dz = wz - player.z;
  var d = Math.sqrt(dx * dx + dz * dz);
  var mid = project(player.x, 0, player.z);
  var p = project(wx, 1.2, wz);
  var inView = p.x > 30 && p.x < S.W - 30 && p.y > 90 && p.y < S.H - 30 && p.z < 1;
  if (inView && d < 26) return;
  var ang = Math.atan2(dx, -dz);
  var rx = Math.min(S.W, S.H * 1.3) * 0.34, ry = Math.min(S.W, S.H) * 0.31;
  var ax = mid.x + Math.cos(ang) * rx, ay = mid.y + Math.sin(ang) * ry - 20;
  c.save();
  c.globalAlpha = 0.85;
  c.translate(ax, ay); c.rotate(ang + Math.PI / 2);
  c.fillStyle = color;
  c.beginPath(); c.moveTo(0, -14); c.lineTo(11, 9); c.lineTo(0, 4); c.lineTo(-11, 9); c.closePath(); c.fill();
  c.restore();
  if (label) {
    c.save(); c.globalAlpha = 0.9; c.fillStyle = color;
    c.font = '700 12px "Chakra Petch",system-ui'; c.textAlign = 'center';
    c.fillText(label, ax, ay + 28);
    c.restore();
  }
}

function drawObjective(c) {
  var target = null, label = '';
  if (extracted) { target = EXTRACT; label = '탈출'; }
  else {
    var bd = 1e9;
    for (var i = 0; i < survivors.length; i++) {
      var s = survivors[i]; if (s.rescued) continue;
      var d = (s.x - player.x) * (s.x - player.x) + (s.z - player.z) * (s.z - player.z);
      if (d < bd) { bd = d; target = s; }
    }
    label = '생존자';
  }
  if (target) edgeArrow(c, target.x, target.z, extracted ? '#5ee7ff' : '#a8ff60', label);
}

function drawRadar(c) {
  var W = S.W, r = W < 520 ? 50 : 56, cx = W - r - 16, cy = 126;
  var unit = r / 34;
  c.save();
  c.beginPath(); c.arc(cx, cy, r + 6, 0, Math.PI * 2);
  c.fillStyle = 'rgba(4,8,12,.55)'; c.fill();
  c.strokeStyle = 'rgba(168,255,96,.45)'; c.lineWidth = 2; c.stroke();
  c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.clip();
  // 격자
  c.strokeStyle = 'rgba(168,255,96,.12)'; c.lineWidth = 1;
  c.beginPath(); c.moveTo(cx - r, cy); c.lineTo(cx + r, cy); c.moveTo(cx, cy - r); c.lineTo(cx, cy + r); c.stroke();
  c.beginPath(); c.arc(cx, cy, r * 0.55, 0, Math.PI * 2); c.stroke();
  // 훑는 선
  var sw = ambientT * 1.5;
  var g = c.createLinearGradient(cx, cy, cx + Math.cos(sw) * r, cy + Math.sin(sw) * r);
  g.addColorStop(0, 'rgba(168,255,96,.28)'); g.addColorStop(1, 'rgba(168,255,96,0)');
  c.strokeStyle = g; c.lineWidth = 2;
  c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(sw) * r, cy + Math.sin(sw) * r); c.stroke();
  // 표시들
  var i, e, x, y;
  for (i = 0; i < zombies.length; i++) {
    e = zombies[i]; if (e.dead) continue;
    x = cx + (e.x - player.x) * unit; y = cy + (e.z - player.z) * unit;
    c.fillStyle = e.runner ? '#ff8a3c' : '#ff4d6d';
    c.beginPath(); c.arc(x, y, e.runner ? 2.6 : 2.2, 0, Math.PI * 2); c.fill();
  }
  for (i = 0; i < survivors.length; i++) {
    var s = survivors[i]; if (s.rescued) continue;
    x = cx + (s.x - player.x) * unit; y = cy + (s.z - player.z) * unit;
    c.fillStyle = '#5ee7ff'; c.beginPath(); c.arc(x, y, 3.4, 0, Math.PI * 2); c.fill();
  }
  for (i = 0; i < crates.length; i++) {
    var cr = crates[i]; if (!cr.on) continue;
    x = cx + (cr.x - player.x) * unit; y = cy + (cr.z - player.z) * unit;
    c.fillStyle = '#ffd166'; c.fillRect(x - 2, y - 2, 4, 4);
  }
  if (extracted) {
    x = cx + (EXTRACT.x - player.x) * unit; y = cy + (EXTRACT.z - player.z) * unit;
    c.strokeStyle = '#5ee7ff'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 5 + Math.sin(ambientT * 4) * 1.5, 0, Math.PI * 2); c.stroke();
  }
  // 플레이어
  c.save(); c.translate(cx, cy); c.rotate(Math.atan2(player.fx, -player.fz));
  c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(0, -6); c.lineTo(4.5, 5); c.lineTo(0, 2.6); c.lineTo(-4.5, 5); c.closePath(); c.fill();
  c.restore();
  c.restore();
  c.save();
  c.fillStyle = 'rgba(168,255,96,.75)'; c.font = '700 10px "Chakra Petch",system-ui'; c.textAlign = 'center';
  c.fillText('RADAR', cx, cy + r + 20);
  c.restore();
}

function drawJoystick(c) {
  var r = 70;
  var bx, by;
  if (joy) { bx = joy.bx; by = joy.by; }
  else { bx = 100; by = S.H - 128; }
  var kx = bx + (joy ? joy.vx * r * 0.7 : 0), ky = by + (joy ? joy.vy * r * 0.7 : 0);
  c.save();
  c.globalAlpha = joy ? 0.95 : 0.72;
  c.beginPath(); c.arc(bx, by, r, 0, Math.PI * 2);
  c.fillStyle = 'rgba(12,20,16,.42)'; c.fill();
  c.strokeStyle = 'rgba(168,255,96,.5)'; c.lineWidth = 2; c.stroke();
  c.beginPath(); c.arc(bx, by, r * 0.42, 0, Math.PI * 2);
  c.strokeStyle = 'rgba(168,255,96,.22)'; c.lineWidth = 1.5; c.stroke();
  c.beginPath(); c.arc(kx, ky, 30, 0, Math.PI * 2);
  c.fillStyle = 'rgba(168,255,96,.8)'; c.fill();
  c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 2; c.stroke();
  c.restore();
}

function drawDash(c) {
  var bx = S.W - 100, by = S.H - 126, r = 46;
  var ready = player.dashCd <= 0;
  c.save();
  c.beginPath(); c.arc(bx, by, r, 0, Math.PI * 2);
  c.fillStyle = ready ? 'rgba(168,255,96,.20)' : 'rgba(10,16,12,.5)'; c.fill();
  c.strokeStyle = ready ? 'rgba(168,255,96,.85)' : 'rgba(255,255,255,.22)'; c.lineWidth = 2.5; c.stroke();
  if (!ready) {
    c.beginPath(); c.arc(bx, by, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - player.dashCd / 1.35));
    c.strokeStyle = 'rgba(168,255,96,.7)'; c.lineWidth = 4; c.stroke();
  }
  c.fillStyle = ready ? '#eaffdc' : 'rgba(255,255,255,.35)';
  c.beginPath(); c.moveTo(bx - 12, by - 12); c.lineTo(bx + 2, by); c.lineTo(bx - 12, by + 12); c.lineTo(bx - 6, by); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(bx + 2, by - 12); c.lineTo(bx + 16, by); c.lineTo(bx + 2, by + 12); c.lineTo(bx + 8, by); c.closePath(); c.fill();
  c.font = '700 10px "Chakra Petch",system-ui'; c.textAlign = 'center'; c.fillStyle = 'rgba(255,255,255,.6)';
  c.fillText('DASH', bx, by + r + 16);
  c.restore();
}

/* ---------- HUD ---------- */
function hud(force) {
  var hp = Math.round(player.hp);
  var key = score + '|' + hp + '|' + wave + '|' + rescued + '|' + combo;
  if (!force && key === hudKey) return;
  hudKey = key;
  var e = document.getElementById('hScore'); if (e) e.textContent = A.fmt(Math.floor(score));
  e = document.getElementById('hWave'); if (e) e.textContent = wave;
  e = document.getElementById('hHp'); if (e) e.style.width = Math.max(0, Math.min(100, hp)) + '%';
  e = document.getElementById('hObj'); if (e) e.innerHTML = '생존자 <b>' + rescued + '</b>/5';
  e = document.getElementById('hMult');
  if (e) {
    var m = Math.min(5, 1 + Math.floor(combo / 3));
    e.textContent = m > 1 && comboT > 0 ? '×' + m + ' COMBO' : '';
  }
}

/* ---------- 아케이드 틀 ---------- */
buildWorld();

S = new A.Shell({
  id: 'last-city',
  W: 720, H: 1400,
  land: [1280, 720],
  bloom: 0,
  init: function () {
    // 첫 화면용: 플레이어는 도시 안쪽에, 장면은 준비된 상태
    world.player.position.set(0, 0, -10);
  },
  reset: function () {
    if (!ok3d) return;
    resetWorld();
    fireT = 0;
  },
  update: function (dt) { if (ok3d) update(dt); },
  idle: function (dt) { ambient(dt); fx.update(dt); if (ok3d) hud(false); },
  render: function (c, dt) {
    draw3D(dt);
    drawOverlay(c, dt);
  },
  keydown: function (e) {
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    keys[k] = true;
    if (k === ' ' || k === 'Spacebar') doDash();
  },
  keyup: function (e) {
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    keys[k] = false;
  },
  onResize: function (sh) {
    if (!renderer || !sh.stage) return;
    try { isTouch = BODY.classList.contains('touch') || (window.matchMedia && matchMedia('(pointer:coarse)').matches); } catch (e) {}
    var w = sh.stage.clientWidth || 360, h = sh.stage.clientHeight || 640;
    var pr = Math.min(window.devicePixelRatio || 1, isTouch ? 1.6 : 2);
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    camera.aspect = sh.W / sh.H;
    camera.fov = sh.W < sh.H ? 72 : 60;
    camera.updateProjectionMatrix();
  }
});
A.current = S;
window.__LC = { renderer: renderer, scene: scene, camera: camera, S: S, get zombies() { return zombies; }, get player() { return player; }, get survivors() { return survivors; }, get crates() { return crates; }, spawn: spawnZombie, step: function (dt) { update(dt); }, reset: resetWorld };

/* ---------- 터치/마우스: 조이스틱·대시 ---------- */
(function attachInput() {
  var stage = S.stage;
  function local(ev) {
    var r = stage.getBoundingClientRect();
    return { x: (ev.clientX - r.left) / r.width * S.W, y: (ev.clientY - r.top) / r.height * S.H };
  }
  stage.addEventListener('pointerdown', function (ev) {
    if (S.state !== 'playing') return;
    var p = local(ev);
    if (isDashBtn(p.x, p.y)) { doDash(); return; }
    if (!isTouch) return;
    if (p.x < S.W * 0.62 && !joy) {
      joy = { id: ev.pointerId, bx: p.x, by: p.y, vx: 0, vy: 0 };
      joyIdle = false;
      try { stage.setPointerCapture(ev.pointerId); } catch (e) {}
    }
  }, { passive: true });
  stage.addEventListener('pointermove', function (ev) {
    if (!joy || joy.id !== ev.pointerId) return;
    var p = local(ev);
    var dx = p.x - joy.bx, dy = p.y - joy.by;
    var max = 70;
    var d = Math.sqrt(dx * dx + dy * dy) || 1;
    var k = Math.min(1, d / max);
    joy.vx = dx / d * k; joy.vy = dy / d * k;
    if (d > max) { // 손가락이 너무 멀면 받침을 따라옵니다
      joy.bx = p.x - joy.vx * max; joy.by = p.y - joy.vy * max;
    }
  }, { passive: true });
  function end(ev) { if (joy && joy.id === ev.pointerId) { joy = null; joyIdle = true; } }
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);
  stage.addEventListener('pointerleave', function (ev) { if (ev.pointerType === 'mouse') end(ev); });
  window.addEventListener('blur', function () { keys = {}; joy = null; });
})();
