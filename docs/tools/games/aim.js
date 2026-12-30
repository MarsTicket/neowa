(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960, TOP = 110, land = false;
  // 가로 화면은 900x600 가로형 사격장(점수판은 패널로). 화면을 돌리면 과녁·조준점을 새 범위 안으로 옮김
  function geo(sh) { land = !!sh.land; W = sh.W; H = sh.H; TOP = land ? 24 : 110;
    if (tg) tg.forEach(function (t) { t.x = A.clamp(t.x, 60, W - 60); t.y = A.clamp(t.y, TOP + 60, H - 112); });
    if (typeof cx === 'number') { cx = A.clamp(cx, 10, W - 10); cy = A.clamp(cy, TOP, H - 10); } }
  var fx = new A.FX();
  // 3D 그림 (assets/arcade/3d/aim.js). 켜지지 않으면 아래 2D 그림으로 그대로 할 수 있음
  var G3 = { draw: function () { return false; } }, ev = [], prizes = 0; // prizes = 10연속마다 받는 인형
  (function () { var s = document.createElement('script'); s.src = '../assets/arcade/3d/tablekit.js?v=6'; s.onload = function () { A.popText(fx); A.table3D('aim', view, function (h) { G3 = h; }, 1); }; document.head.appendChild(s); })();
  function on3() { return !!G3.on; }
  var holdT = 0, tg, time, score, hits, shots, combo, spawnT, endT, cx = 270, cy = 520, keys = {}, kbd = false, best = 0;
  function reset() { tg = []; keys = {}; best = 0; time = 30; score = 0; hits = 0; shots = 0; combo = 0; spawnT = 0; endT = 0; prizes = 0; ev.length = 0; ev.push({ k: 'new' }); fx.clear(); hud(); }
  // 과녁끼리 겹치지 않게 자리를 고름. 가끔 작은 황금 과녁(3배), 후반엔 움직이는 과녁
  // 첫 플레이 안내: 처음 한 번만 판 위에 짧은 안내를 띄우고, 첫 올바른 행동을 하면 사라짐 (neowa_aim_tut = 1)
  var tut = A.get('neowa_aim_tut', '0') !== '1';
  function tutDone() { if (tut) { tut = false; A.set('neowa_aim_tut', '1'); } }
  function isTouch() { return document.body.classList.contains('touch'); }
  function tutBox(c, x, y, txt, size, tx, ty) { // 글 상자 + (tx, ty)에 깜빡이는 손가락 원
    c.save(); c.font = '700 ' + size + 'px "Pretendard Variable",system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle';
    var w = c.measureText(txt).width + size * 1.6; c.fillStyle = 'rgba(58,34,14,.92)'; A.rr(c, x - w / 2, y - size, w, size * 2, size * 0.7); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5; c.stroke(); c.fillStyle = '#fff'; c.fillText(txt, x, y + 1);
    if (tx != null) { var k = (S.time * 1.6) % 1; c.strokeStyle = 'rgba(255,255,255,' + (1 - k) + ')'; c.lineWidth = 3; c.beginPath(); c.arc(tx, ty, 10 + k * 26, 0, 7); c.stroke(); c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(tx, ty, 8, 0, 7); c.fill(); }
    c.restore(); }
  function spawn() { var lv = Math.min(1, (30 - time) / 30), x, y, ok, tries = 0, gold = Math.random() < 0.12, life = (1.6 - lv * 0.6) * (gold ? 0.75 : 1), r = (52 - lv * 14) * (gold ? 0.7 : 1);
    do { x = A.rand(60, W - 60); y = A.rand(TOP + 60, H - (tut ? 190 : 112)); ok = tg.every(function (t) { return Math.hypot(t.x - x, t.y - y) > t.r + r + 20; }); } while (!ok && ++tries < 12);
    var mv = lv > 0.4 && Math.random() < 0.35 ? A.rand(60, 140) * (Math.random() < 0.5 ? -1 : 1) : 0;
    tg.push({ x: x, y: y, r: r, life: life, max: life, gold: gold, vx: mv }); spawnT = Math.max(0.35, 0.8 - lv * 0.4); }
  function shoot(p) {
    if (S.state !== 'playing' || endT > 0) return; shots++;
    for (var i = tg.length - 1; i >= 0; i--) { var t = tg[i], k = t.life / t.max, r = t.r * (0.4 + 0.6 * k), d = Math.hypot(p.x - t.x, p.y - t.y);
      if (d < r) { tutDone(); tg.splice(i, 1); hits++; combo++; var acc = 1 - d / r, pts = (Math.round(20 + acc * 80) + combo * 2) * (t.gold ? 3 : 1); score += pts; best = Math.max(best, combo); if (combo > 0 && combo % 10 === 0) { prizes++; ev.push({ k: 'prize' }); fx.text(W / 2, land ? 90 : 176, combo + '연속! 인형 획득', '#fff0b8', 30); A.sfx('level'); } ev.push({ k: 'hit', x: t.x, y: t.y, r: r, gold: t.gold, acc: acc, px: p.x, py: p.y }); if (!on3()) fx.burst(t.x, t.y, acc > 0.7 ? '#ffd166' : '#f3ead6', 16, 260, 0.4, 3); fx.text(t.x, Math.max(TOP + 26, t.y - 30), (t.gold ? '황금 ' : acc > 0.8 ? '정중앙 ' : '') + '+' + pts, acc > 0.8 ? '#ffe07a' : '#fff', acc > 0.8 ? 28 : 22); A.sfx(acc > 0.8 ? 'gold' : 'pop', 1 + acc * 0.3); hud(); return; } }
    combo = 0; A.sfx('wall', 1.5); ev.push({ k: 'miss', x: p.x, y: p.y }); if (!on3()) fx.burst(p.x, p.y, '#8a5c34', 4, 100, 0.2, 2); hud();
  }
  function update(dt) {
    fx.update(dt); if (!on3()) ev.length = 0;
    if (endT > 0) { endT -= dt; if (endT <= 0) S.gameOver(score, [['명중', hits + '/' + shots], ['정확도', (shots ? Math.round(hits / shots * 100) : 0) + '%'], ['최대 연속', String(best)], ['받은 인형', prizes + '개']], { kick: '사격 끝', title: hits > 34 && hits / shots > 0.9 ? '전설의 명사수!' : hits / Math.max(1, shots) > 0.85 && hits > 20 ? '명사수!' : hits > 14 ? '좋은 솜씨!' : '다시 한 번!', win: true }); return; }
    time -= dt; if (time > 0 && time <= 5 && Math.ceil(time) < Math.ceil(time + dt)) A.sfx('warn'); if (time <= 0) { time = 0; endT = 0.6; hud(); return; }
    spawnT -= dt; if (spawnT <= 0 && tg.length < 4) spawn();
    // 키보드 조준점: 방향키/WASD로 움직이고 Space로 쏨 (오래 누르면 빨라짐)
    var kx = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0), ky = (keys.ArrowDown || keys.s ? 1 : 0) - (keys.ArrowUp || keys.w ? 1 : 0);
    if (kx || ky) { holdT += dt; var sp = 420 + Math.min(1, holdT * 2) * 520, ln = Math.hypot(kx, ky); cx = A.clamp(cx + kx / ln * sp * dt, 10, W - 10); cy = A.clamp(cy + ky / ln * sp * dt, TOP, H - 10); } else holdT = 0;
    for (var i = tg.length - 1; i >= 0; i--) { if (tg[i].vx) { tg[i].x += tg[i].vx * dt; if (tg[i].x < 50 || tg[i].x > W - 50) tg[i].vx *= -1; } tg[i].life -= dt; tg[i].age = (tg[i].age || 0) + dt; if (tg[i].life <= 0) { ev.push({ k: 'gone', x: tg[i].x, y: tg[i].y, r: tg[i].r * 0.4, gold: tg[i].gold }); tg.splice(i, 1); combo = 0; } }
    hud();
  }
  // 3D 장면에 넘기는 상태
  var V = {}, DEMO = [{ x: 270, y: 480, r: 52, life: 1, max: 1, age: 1 }];
  function view() { V.key = land ? 'l' : 'p'; V.land = land; V.top = TOP; if (land) { DEMO[0].x = 450; DEMO[0].y = 300; } else { DEMO[0].x = 270; DEMO[0].y = 480; } V.tg = tg || DEMO; V.combo = combo || 0; V.prizes = prizes; V.playing = S && S.state === 'playing'; V.ev = ev; return V; }
  function at3(x, y, z) { return on3() ? G3.mod.at(x, y, z) : { x: x, y: y }; }
  function rad(t) { return t.r * (0.4 + 0.6 * t.life / t.max); }
  var STR = ['#d8432f', '#fff3dc'];
  function render(c) {
    if (G3.draw(c, fx)) { ui(c); if (fx.pop) fx.pop(c, S); return; }
    var o = fx.offset(), i;
    c.save(); c.translate(o[0], o[1]);
    c.fillStyle = '#9fc9d6'; c.fillRect(-10, -10, W + 20, H + 20); c.fillStyle = 'rgba(40,80,96,.14)'; for (i = 0; i < W; i += 60) c.fillRect(i, 0, 3, H);
    var ay = TOP - 14; for (i = 0; i < W / 45; i++) { c.fillStyle = STR[i % 2]; c.fillRect(i * 45, 0, 45, ay); c.beginPath(); c.arc(i * 45 + 22.5, ay, 22.5, 0, Math.PI); c.fill(); }
    c.fillStyle = '#9a6236'; c.fillRect(-10, H - 48, W + 20, 58); c.fillStyle = '#c98a50'; c.fillRect(-10, H - 48, W + 20, 8);
    (tg || view().tg).forEach(function (t) { var r = rad(t), C = t.gold ? ['#e0a020', '#fff0b8', '#e0a020', '#fff0b8', '#d8432f'] : ['#d8432f', '#fff3dc', '#d8432f', '#fff3dc', '#f4b93a']; c.fillStyle = 'rgba(40,40,40,.25)'; c.beginPath(); c.arc(t.x + 5, t.y + 8, r + 4, 0, 7); c.fill(); c.fillStyle = '#8a5429'; c.beginPath(); c.arc(t.x, t.y, r + 4, 0, 7); c.fill(); C.forEach(function (col, i) { c.fillStyle = col; c.beginPath(); c.arc(t.x, t.y, r * (1 - i * 0.2), 0, 7); c.fill(); }); });
    fx.draw(c); c.restore(); ui(c); if (fx.pop) fx.pop(c, S);
  }
  // 표시와 글자: 2D와 3D 위에 똑같이 그림
  function ui(c) {
    var FT = '"Pretendard Variable",system-ui';
    if (!land && A.topShade && S.state !== 'ready') A.topShade(c, W, '80,26,14');
    // 남은 시간 고리
    if (tg) tg.forEach(function (t) { var k = t.life / t.max, p = at3(t.x, t.y, 8), r = t.r + 13; c.lineCap = 'round'; c.lineWidth = 8; c.strokeStyle = 'rgba(30,60,72,.35)'; c.beginPath(); c.arc(p.x, p.y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); c.stroke(); c.lineWidth = 4.5; c.strokeStyle = k < 0.35 ? '#e2392b' : t.gold ? '#ffe07a' : '#ffffff'; c.beginPath(); c.arc(p.x, p.y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); c.stroke(); c.lineCap = 'butt'; });
    if (tut && tg && S.state === 'playing') { var t0 = tg[0], p0 = t0 ? at3(t0.x, t0.y, 10) : null; tutBox(c, W / 2, H - 88, isTouch() ? '과녁이 작아지기 전에 탭!' : '과녁 클릭 · 또는 방향키로 조준하고 Space', land ? 22 : 20, p0 ? p0.x : null, p0 ? p0.y : null); }
    if (tg && S.state !== 'ready') { var n = 10 - (combo || 0) % 10, s = combo > 1 ? combo + '연속 · 인형까지 ' + n : '인형까지 ' + n + '연속'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 17px ' + FT; var w = c.measureText(s).width + 30; c.fillStyle = 'rgba(58,34,14,.88)'; A.rr(c, W / 2 - w / 2, H - 37, w, 30, 15); c.fill(); c.fillStyle = combo > 1 ? '#ffe07a' : '#fff6e4'; c.fillText(s, W / 2, H - 21);
      var bw = W - (land ? 60 : 40), bx = (W - bw) / 2, by = land ? 8 : TOP - 10; c.fillStyle = 'rgba(58,34,14,.6)'; A.rr(c, bx, by, bw, 9, 4.5); c.fill(); c.fillStyle = time < 8 ? '#ff5a3d' : '#ffe07a'; A.rr(c, bx, by, Math.max(9, bw * A.clamp(time / 30, 0, 1)), 9, 4.5); c.fill(); }
    if (kbd && tg) { [['rgba(40,20,8,.75)', 6.5], ['#fff6dc', 3]].forEach(function (q) { c.strokeStyle = q[0]; c.lineWidth = q[1]; c.beginPath(); c.arc(cx, cy, 16, 0, 7); c.moveTo(cx - 28, cy); c.lineTo(cx - 9, cy); c.moveTo(cx + 9, cy); c.lineTo(cx + 28, cy); c.moveTo(cx, cy - 28); c.lineTo(cx, cy - 9); c.moveTo(cx, cy + 9); c.lineTo(cx, cy + 28); c.stroke(); }); }
  }
  var last = '';
  function hud() { var k = score + '|' + Math.ceil(time) + '|' + hits + shots; if (k === last) return; last = k; document.getElementById('hA').textContent = A.fmt(score); document.getElementById('hB').textContent = Math.ceil(time); document.getElementById('hC').textContent = (shots ? Math.round(hits / shots * 100) : 100) + '%'; document.getElementById('hMult').textContent = combo >= 3 ? combo + ' 연속' : ''; }
  document.getElementById('stage').addEventListener('pointerdown', function (e) { if (S.state !== 'playing') return; e.preventDefault(); kbd = false; shoot(S.toLocal(e)); });
  function kn(e) { return e.key.length === 1 ? e.key.toLowerCase() : e.key; }
  var S = new A.Shell({ id: 'aim', W: W, H: H, land: [900, 600], bloom: 0, onResize: geo, reset: reset, update: update, idle: function (dt) { fx.update(dt); }, render: render,
    keydown: function (e) { var k = kn(e); keys[k] = true; if (/^Arrow|^[wasd]$/.test(k)) kbd = true; if ((k === ' ' || k === 'Enter') && !e.repeat) { kbd = true; shoot({ x: cx, y: cy }); } },
    keyup: function (e) { keys[kn(e)] = false; } });
  // 가로 화면: 게임판 위 점수판을 숨기고 같은 내용을 오른쪽 패널 점수판에 보여 줌 (extra = 패널에 더 넣을 HTML)
  function landStats(sh, extra) {
    var hudEl = document.querySelector('.g-hud'); if (!hudEl || !sh.panelSlot) return;
    hudEl.setAttribute('data-land-hide', '');
    var ids = ['hA', 'hB', 'hC'];
    sh.panelSlot.innerHTML = '<div class="g-card gp-stats">' + ids.map(function (id) { return '<div><span id="p' + id + 'L"></span><b id="p' + id + '"></b>' + (id === 'hA' ? '<em id="phM" style="font-style:normal;font-size:12px;font-weight:700;color:var(--accent)"></em>' : '') + '</div>'; }).join('') + '</div>' + (extra || '');
    function sync() { var m = document.getElementById('hMult'); document.getElementById('phM').textContent = m ? m.textContent : '';
      ids.forEach(function (id) { var v = document.getElementById(id), lb = v && v.parentNode.querySelector('.h-lb');
        document.getElementById('p' + id).textContent = v ? v.textContent : ''; document.getElementById('p' + id + 'L').textContent = lb ? lb.textContent : ''; }); }
    new MutationObserver(sync).observe(hudEl, { subtree: true, childList: true, characterData: true }); sync();
  }
  landStats(S);
})();
