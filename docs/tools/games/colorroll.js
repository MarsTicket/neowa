(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960;
  var fx = new A.FX();
  // 장애물(#)에 멈추는 위치를 이용해 판을 칠하는 레벨 5개.
  // 공이 지나가면 진행 방향의 양옆 칸까지 함께 칠해진다(넓은 롤러).
  // 그림은 three.js 3D 장면(assets/arcade/3d/colorroll.js)이 그리고, 못 쓰는 기기에서는 2D로 그린다.
  var LEVELS = [
    { target: 88, map: ['....#...', '........', '..#..#..', '........', '.#....#.', '........', '...#....'] },
    { target: 90, map: ['.....#....', '..........', '..#....#..', '..........', '.#......#.', '..........', '....##....', '..........', '...#......'] },
    { target: 92, map: ['......#.....', '............', '..#......#..', '............', '.#...##...#.', '............', '.....##.....', '............', '..#......#..', '............', '....#.......'] },
    { target: 92, map: ['......#.....', '............', '..#......#..', '............', '.#...##...#.', '............', '.....##.....', '............', '.#...##...#.', '............', '..#......#..', '............', '....#.......'] },
    { target: 90, map: ['.......#......', '..............', '..#........#..', '..............', '.#....##....#.', '..............', '......##......', '..............', '.#....##....#.', '..............', '..#........#..', '..............', '.....#........'] }
  ];
  var level, score, moves, grid, GW, GH, CS, GX, GY, painted, total, paintCount;
  var ball, moving, clearT, doneT, squash;
  function isObs(x, y) { return x < 0 || y < 0 || x >= GW || y >= GH || grid[y][x] === '#'; }
  function paintCell(x, y) {
    if (isObs(x, y) || painted[y][x]) return;
    painted[y][x] = 1; paintCount++; score += 10;
  }
  function paintAt(x, y, dx, dy) {
    paintCell(x, y);
    paintCell(x + dy, y + dx);
    paintCell(x - dy, y - dx);
  }
  function pct() { return total ? Math.floor(paintCount * 100 / total) : 0; }
  function loadLevel(n) {
    level = n;
    var map = LEVELS[n - 1].map;
    GH = map.length; GW = map[0].length; grid = map;
    CS = Math.floor(Math.min(500 / GW, 720 / GH));
    GX = (W - GW * CS) / 2; GY = 130 + (720 - GH * CS) / 2;
    painted = []; total = 0; paintCount = 0;
    for (var y = 0; y < GH; y++) { painted.push([]); for (var x = 0; x < GW; x++) { painted[y].push(0); if (grid[y][x] !== '#') total++; } }
    ball = { x: 0, y: 0, fx: 0, fy: 0 };
    moving = null; clearT = 0; squash = 0;
    paintAt(0, 0, 1, 0);
    hud();
  }
  function reset() { score = 0; moves = 0; doneT = 0; fx.clear(); loadLevel(1); }
  function restartLevel() {
    if (S.state !== 'playing' || clearT > 0 || doneT > 0) return;
    score -= paintCount * 10;
    loadLevel(level);
    A.sfx('click');
  }
  function slide(dx, dy) {
    if (S.state !== 'playing' || moving || clearT > 0 || doneT > 0) return;
    var x = ball.x, y = ball.y, path = [];
    while (!isObs(x + dx, y + dy)) { x += dx; y += dy; path.push([x, y]); }
    if (!path.length) { A.sfx('wall', 0.8); fx.shake(2, 0.08); squash = 0.18; return; }
    moves++;
    // 가속·감속이 있는 굴림: 전체 거리에 비례한 시간, ease로 속도 곡선
    moving = { path: path, i: 0, dx: dx, dy: dy, sx: ball.x, sy: ball.y, dist: 0, len: path.length, dur: 0.16 + path.length * 0.055, t: 0 };
    A.sfx('turn', 1.1);
  }
  function finishMove() {
    squash = 0.22;
    hud();
    if (pct() >= LEVELS[level - 1].target) {
      var bonus = 200 + level * 100;
      score += bonus;
      fx.burst(GX + (ball.x + 0.5) * CS, GY + (ball.y + 0.5) * CS, '#ff8fc7', 36, 320, 0.7, 4);
      fx.text(W / 2, GY - 24, 'CLEAR! +' + bonus, '#ff8fc7', 30);
      A.sfx('level'); A.vibrate(60);
      if (level >= LEVELS.length) doneT = 1.2; else clearT = 1.2;
      hud();
    }
  }
  function update(dt) {
    fx.update(dt);
    if (squash > 0) squash -= dt;
    if (doneT > 0) { doneT -= dt; if (doneT <= 0) S.gameOver(score, [['레벨', LEVELS.length + '개 클리어'], ['이동', moves + '번']], { kick: 'ALL CLEAR!', win: true }); return; }
    if (clearT > 0) { clearT -= dt; if (clearT <= 0) { loadLevel(level + 1); S.banner('LEVEL ' + level, '목표 ' + LEVELS[level - 1].target + '% 칠하기'); } return; }
    if (!moving) return;
    moving.t += dt;
    var k = Math.min(1, moving.t / moving.dur);
    var ease = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    var dist = ease * moving.len;
    ball.fx = moving.sx + moving.dx * dist;
    ball.fy = moving.sy + moving.dy * dist;
    while (moving.i < moving.path.length && dist >= moving.i + 0.5) {
      var c = moving.path[moving.i++];
      ball.x = c[0]; ball.y = c[1];
      paintAt(ball.x, ball.y, moving.dx, moving.dy);
    }
    if (k >= 1) {
      while (moving.i < moving.path.length) { var c2 = moving.path[moving.i++]; ball.x = c2[0]; ball.y = c2[1]; paintAt(ball.x, ball.y, moving.dx, moving.dy); }
      ball.fx = ball.x; ball.fy = ball.y;
      moving = null; A.sfx('bounce', 0.9); finishMove();
    }
    hud();
  }

  var G3 = { draw: function () { return false; } };
  A.load3D = A.load3D || function (id, get, done) { var s = document.createElement('script'); s.src = '../assets/arcade/g3d.js?v=1'; s.onload = function () { done(A.G3D.boot(id, get)); }; document.head.appendChild(s); };
  A.load3D('colorroll', function () { return { grid: grid, GW: GW, GH: GH, painted: painted, ball: ball, level: level, target: LEVELS[level - 1].target, pct: pct(), squash: squash, moving: moving }; }, function (h) { G3 = h; });
  // ---------- 2D 그리기 (3D를 못 쓰는 기기용) ----------
  function render2d(c) {
    var g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#b8f1dd'); g.addColorStop(1, '#8fe3cf');
    c.fillStyle = g; c.fillRect(-10, -10, W + 20, H + 20);
    c.fillStyle = '#5b4b9e';
    A.rr(c, GX - 8, GY - 10, GW * CS + 16, GH * CS + 16, 22); c.fill();
    for (var y = 0; y < GH; y++) for (var x = 0; x < GW; x++) {
      var px = GX + x * CS, py = GY + y * CS;
      if (grid[y][x] === '#') {
        c.fillStyle = '#ffd166';
        c.beginPath(); c.arc(px + CS / 2, py + CS * 0.78, CS * 0.38, Math.PI, 0); c.fill();
        continue;
      }
      c.fillStyle = painted[y][x] ? '#ff8fc7' : '#7a68c9';
      A.rr(c, px + 1.5, py + 1.5, CS - 3, CS - 3, 9); c.fill();
    }
    c.fillStyle = '#fff7e6';
    c.beginPath(); c.arc(GX + (ball.fx + 0.5) * CS, GY + (ball.fy + 0.5) * CS, CS * 0.46, 0, 7); c.fill();
    c.fillStyle = '#ffd166';
    c.fillRect(GX + ball.fx * CS, GY + (ball.fy + 0.36) * CS, CS, CS * 0.28);
  }
  function render(c, dt) {
    if (!grid) { score = 0; moves = 0; loadLevel(1); }
    if (G3.draw(c, fx)) return;
    var o = fx.offset();
    c.save(); c.translate(o[0], o[1]);
    render2d(c);
    c.fillStyle = '#3d2c72';
    c.font = '700 19px "Chakra Petch", system-ui';
    c.textAlign = 'center';
    c.fillText('LEVEL ' + level + ' · 목표 ' + LEVELS[level - 1].target + '% · 지금 ' + pct() + '%', W / 2, 104);
    fx.draw(c); c.restore(); fx.drawFlash(c, W, H);
  }
  var last = '';
  function hud() {
    var k = score + '|' + level + '|' + pct();
    if (k === last) return; last = k;
    document.getElementById('hA').textContent = A.fmt(score);
    document.getElementById('hB').textContent = level + '/' + LEVELS.length;
    document.getElementById('hC').textContent = pct() + '%';
  }
  var stage_ = document.getElementById('stage'), sw = null, lastTap = 0;
  stage_.addEventListener('pointerdown', function (e) { if (S.state !== 'playing') return; sw = { x: e.clientX, y: e.clientY, t: Date.now() }; });
  stage_.addEventListener('pointermove', function (e) {
    if (!sw) return;
    var dx = e.clientX - sw.x, dy = e.clientY - sw.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    if (Math.abs(dx) > Math.abs(dy)) slide(dx > 0 ? 1 : -1, 0); else slide(0, dy > 0 ? 1 : -1);
    sw = null;
  });
  stage_.addEventListener('pointerup', function () {
    if (!sw) return;
    var now = Date.now();
    if (now - sw.t < 300) {
      if (now - lastTap < 400) { restartLevel(); lastTap = 0; } else lastTap = now;
    }
    sw = null;
  });
  document.querySelectorAll('.pad [data-dir]').forEach(function (b) {
    b.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      var d = b.getAttribute('data-dir').split(',');
      slide(parseInt(d[0], 10), parseInt(d[1], 10));
    });
  });
  var MAP = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };
  var S = new A.Shell({ id: 'colorroll', W: W, H: H, reset: reset, update: update, idle: function (dt) { fx.update(dt); }, render: render,
    keydown: function (e) {
      var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (k === 'r') { restartLevel(); return; }
      var m = MAP[k]; if (m) slide(m[0], m[1]);
    } });
})();
