/* 타이밍 링 = 뻐꾸기 시계 태엽 감기. 한 번 누르기로만 하는 게임
   - 바늘 앞쪽에 목표 구간이 차례로 놓임(z.d = 바늘 진행 방향으로 남은 각도). 다 맞히면 바늘이 되돌아감
   - 10번 맞힐 때마다 한 시간이 흐르고 새 요소가 늘어남: 2시 이어 맞히기, 3시 먹구름, 4시 움직이는 구간, 6시 출렁이는 바늘
   - 3D는 assets/arcade/3d/ring.js, 못 쓰면 아래 render2D */
(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960, CX = 270, CY = 476, R = 190, TY = 800, PI = Math.PI, G3 = null, EV = [];
  function geo(sh) { landStats(sh); W = sh.W; H = sh.H; if (sh.land) { CX = 360; CY = 372; R = 216; TY = 676; } else { CX = 270; CY = 476; R = 190; TY = 800; } }
  function ev(t, o) { if (!(G3 && G3.on)) return; o = o || {}; o.t = t; if (EV.length > 60) EV.shift(); EV.push(o); }
  var fx = new A.FX(), ang = -PI / 2, dir = 1, spd = 2, zones = [], hits = 0, score = 0, perfect = 0, chain = 0, bestChain = 0, lives = 3, gauge = 0, gold = 0, hour = 1, stun = 0, dying = 0, wob = 0, wobT = 0, pulse = 0, roundN = 0, early = 0, cuckoo = 0;
  /* 튀어나오는 글자 정리: 처음 뜰 때 한 번 화면 자리를 정해 서로 비켜 놓고 화면 안에 가둠.
     모두 같은 빠르기로 떠오르므로 그 뒤로도 겹치지 않음. 같은 말의 점수가 한꺼번에 뜨면 하나로 합침 */
  (function (fx) {
    var NONE = [], TRY = [[0, 0], [0, 1], [0, -1], [0, 2], [0, -2], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1], [0, 3], [0, -3]], NUM = /^(.*\S \+)(\d+)(\D*)$/;
    function hits(q, x, y) { for (var i = 0, T = fx.texts, o; i < T.length; i++) { o = T[i]; if (o.on && o !== q && Math.abs(o.x - x) < o.hw + q.hw + 6 && Math.abs(o.y - y) < (o.z + q.z) * 0.6 + 2) return o; } return null; }
    function place(q, c) {
      var top = (S.land ? 14 : 100) + 36 + q.z * 0.6, low = S.H - q.z * 0.7 - 6, x = q.x, y = q.y, r, i, o, a, b, nx, ny;
      if (fx.map && A.G3D && A.G3D.on) { r = fx.map(x, y); x = r[0]; y = r[1]; }
      c.font = '700 ' + q.z + 'px "Chakra Petch", system-ui, sans-serif'; q.hw = c.measureText(q.s).width / 2; b = q.s.match(NUM);
      var side = Math.min(S.W / 2, q.hw * 1.15 + 10);
      function cx(v) { return Math.max(side, Math.min(S.W - side, v)); }
      function cy(v) { return Math.max(top, Math.min(low, v)); }
      o = hits(q, cx(x), cy(y)); a = o && b && o.max - o.life < 0.35 && o.s.match(NUM);
      if (a && a[1] === b[1] && a[3] === b[3]) { o.s = a[1] + (+a[2] + +b[2]) + a[3]; o.life = o.max; o.hw = c.measureText(o.s).width / 2 * o.z / q.z; o.x = Math.max(o.hw + 10, Math.min(S.W - o.hw - 10, o.x)); return false; }
      for (i = 0; i < TRY.length; i++) { nx = cx(x + TRY[i][0] * (q.hw * 2 + 14)); ny = cy(y + TRY[i][1] * q.z * 1.32); if (!hits(q, nx, ny)) break; }
      if (i === TRY.length) { nx = cx(x); ny = cy(y); while ((o = hits(q, nx, ny))) { o.on = false; o.life = 0; } }
      q.x = nx; q.y = ny; return (q.on = true);
    }
    fx.draw = function (c) {
      var D = A.FX.prototype.draw, T = fx.texts, P = fx.p, R = fx.rings, m = fx.map, i;
      if (T.length) { c.save(); for (i = 0; i < T.length; i++) if (!T[i].on && T[i].life > 0 && !place(T[i], c)) T.splice(i--, 1); c.restore(); }
      fx.texts = NONE; D.call(fx, c); fx.texts = T; if (!T.length) return;
      fx.p = fx.rings = NONE; fx.map = null; D.call(fx, c); fx.p = P; fx.rings = R; fx.map = m;
    };
  })(fx);
  var GMAX = 7, SCALE = [1, 1.122, 1.26, 1.498, 1.682, 2], HNEW = { 2: '두 번 이어 맞혀요', 3: '먹구름은 누르지 말고 지나가요', 4: '구간이 움직여요', 5: '세 번 잇기도 나와요', 6: '바늘이 출렁여요' };
  function reset() { ang = -PI / 2; dir = 1; hits = score = perfect = chain = bestChain = gauge = gold = stun = dying = pulse = roundN = early = cuckoo = 0; lives = 3; hour = 1; spd = 2; fx.clear(); ev('reset'); newRound(); hud(); }
  function newRound() {
    var lv = hour, r = Math.random(), n = lv < 2 ? 1 : lv >= 5 && r > 0.82 ? 3 : r < 0.46 ? 1 : 2, trap = lv >= 3 && Math.random() < Math.min(0.55, 0.3 + lv * 0.03), dr = lv >= 4 && Math.random() < 0.45 ? (Math.random() < 0.5 ? -1 : 1) * Math.min(0.62, 0.2 + lv * 0.045) : 0, w, d, g, i;
    spd = Math.min(5.6, 2 + hits * 0.034); wob = lv >= 6 && Math.random() < 0.4 ? 0.42 : 0; wobT = 0;
    // 구간을 지나는 시간: 0.15초에서 시작해 천천히 0.07초까지(사람이 맞힐 수 있는 한계)
    var pass = Math.max(0.07, 0.15 - hits * 0.0004); w = Math.max(spd * pass, 0.78 - hits * 0.006) * (gold > 0 ? 1.4 : 1); if (n > 1) w = Math.max(spd * pass, w * 0.86);
    zones = []; g = Math.max(0.28, spd * 0.17); d = n === 1 && !trap ? A.rand(1.15, 4.3) : A.rand(1.1, 1.7);
    var ti = trap ? A.irand ? A.irand(0, n - 1) : Math.floor(Math.random() * n) : -1;
    for (i = 0; i < n; i++) {
      if (i === ti) { zones.push({ d: d, w: 0.46, bad: true, k: 0, dr: dr, t: 0 }); d += 0.23 + g + w / 2; }
      zones.push({ d: d, w: w, bad: false, k: i, dr: dr, t: 0 }); d += w / 2 + g + A.rand(0, 0.5) + (i + 1 === ti ? 0.23 : w / 2);
    }
    if (dr) { var last = zones[zones.length - 1]; if (last.d + last.w > 5) zones.forEach(function (z) { z.dr = 0; }); }
    ev('round');
  }
  function zang(z) { return ang + dir * z.d; }
  function heal() { if (lives < 3) { lives++; ev('heal', { n: lives }); fx.text(CX, CY + R * 0.7, '추 하나 다시!', '#c8ffb0', 22); } }
  function tap() {
    if (S.state !== 'playing' || dying > 0 || stun > 0) return;
    var i, z, hit = null, bad = null;
    for (i = 0; i < zones.length; i++) { z = zones[i]; if (z.done || Math.abs(z.d) > z.w / 2) continue; if (z.bad) bad = z; else { hit = z; break; } }
    if (!hit) { if (gold > 0) { ev('blank', { a: ang }); A.sfx('tick'); return; } lose(bad ? '먹구름!' : '빗나감'); return; }
    var acc = Math.abs(hit.d) / (hit.w / 2), p = acc <= 0.34, m = gold > 0 ? 2 : 1, pts, nx = CX + Math.cos(ang) * R, ny = CY + Math.sin(ang) * R;
    hit.done = true; hits++; tutDone(); pulse = 1; A.vibrate(p ? 22 : 12);
    if (p) { chain++; perfect++; bestChain = Math.max(bestChain, chain); pts = 30 + Math.min(50, (chain - 1) * 5); if (gold <= 0) gauge++; A.sfx('gold', SCALE[Math.min(5, (chain - 1) % 6)]); } else { chain = 0; pts = 10; A.sfx('right', SCALE[Math.min(5, roundN % 6)]); }
    roundN++; pts *= m; score += pts; early = 0;
    fx.text(nx + (CX - nx) * 0.34, ny + (CY - ny) * 0.34, (p ? (chain > 1 ? '완벽 ×' + chain + ' ' : '완벽 ') : '') + '+' + pts, p ? '#ffe28a' : '#ffffff', p ? 25 : 21);
    ev('hit', { a: ang, p: p, c: chain, k: hit.k }); if (p) { S.slow && S.slow(0.35, 0.05); fx.shake(4, 0.12); }
    if (gauge >= GMAX && gold <= 0) { gauge = 0; gold = 7; S.banner('황금 태엽', '7초 동안 점수 2배, 실수해도 괜찮아요'); A.sfx('power'); ev('gold'); }
    if (hits % 10 === 0) nextHour();
    if (!zones.some(function (q) { return !q.bad && !q.done; })) { var n = zones.filter(function (q) { return !q.bad; }).length; if (n > 1) { score += n * 15 * m; fx.text(CX, CY - R * 0.36, n + '번 잇기 +' + n * 15 * m, '#bfe8ff', 22); } dir *= -1; newRound(); }
    hud();
  }
  function clock() { var d = Math.floor((hour - 1) / 12); return (d ? (d + 1) + '일째 ' : '') + ((hour - 1) % 12 + 1) + '시'; }
  function nextHour() {
    hour++; var b = 50 * Math.min(hour, 12); score += b; cuckoo = 2.4; S.banner(clock(), HNEW[hour] || (lives < 3 && hour % 4 === 1 ? '추 하나를 되찾아요' : '조금 더 빠르게')); A.sfx('level'); [0.25, 0.55].forEach(function (t, k) { setTimeout(function () { if (S.state === 'playing') A.sfx('right', k ? 1 : 1.26); }, t * 1000); });
    if (hour < 7 ? hour % 2 : hour % 4 === 1) heal(); ev('hour', { h: hour }); fx.text(CX, CY - R * 1.2, '뻐꾹! +' + b, '#fff2b8', 24);
  }
  function lose(why) {
    chain = 0; lives--; fx.shake(9, 0.3); fx.flashIt('#ff7a5a', 0.28); A.sfx('hurt'); A.vibrate(110); ev('miss', { a: ang, n: lives });
    fx.text(CX, CY - R * 0.36, why, '#ffd0c0', 26);
    if (lives <= 0) { dying = 1.3; ev('over'); } else stun = 0.75; hud();
  }
  function update(dt) {
    fx.update(dt); if (pulse > 0) pulse -= dt * 3; if (cuckoo > 0) cuckoo -= dt;
    if (dying > 0) { dying -= dt; if (dying <= 0) S.gameOver(score, [['시각', clock()], ['명중', String(hits)], ['최다 연속 완벽', String(bestChain)], vsBest(score)]); return; }
    if (stun > 0) { stun -= dt; if (stun <= 0) newRound(); return; }
    if (gold > 0) { gold -= dt; if (gold <= 0) { gold = 0; ev('goldEnd'); A.sfx('tick'); } }
    wobT += dt; var mv = spd * dt * (wob ? 1 + wob * Math.sin(wobT * 6) : 1), i, z, miss = false; ang = (ang + dir * mv) % (PI * 2);
    for (i = 0; i < zones.length; i++) {
      z = zones[i]; z.t += dt; z.d += z.dr * dt - mv; if (z.done) continue;
      if (z.d < -z.w / 2) { z.done = true; if (z.bad) { score += 5; ev('pass', { a: ang }); } else miss = true; }
    }
    if (miss) { if (gold > 0) { chain = 0; if (!zones.some(function (q) { return !q.bad && !q.done; })) newRound(); } else lose('지나쳤어요'); }
  }

  /* ---------- 2D 그림(3D를 못 쓸 때) ---------- */
  var SKY = [['#8fc8ee', '#fdf0d0', '#8fbf6a'], ['#5aaeea', '#d8f0f4', '#74b454'], ['#6a7cc8', '#ffc890', '#8a9a58'], ['#16244e', '#5470a8', '#2f5048']];
  function phase() { return Math.floor((hour - 1) / 2) % 4; }
  function bgSpr() { var ph = phase(); return A.sprite('rg2bg' + W + 'x' + H + ph, W, H, function (x) {
    var p = SKY[ph], g = x.createLinearGradient(0, 0, 0, H), i; g.addColorStop(0, p[0]); g.addColorStop(0.75, p[1]); g.addColorStop(1, p[1]); x.fillStyle = g; x.fillRect(0, 0, W, H);
    if (ph === 3) for (i = 0; i < 60; i++) { x.fillStyle = 'rgba(255,255,255,.7)'; x.fillRect((i * 97) % W, (i * 53) % (H * 0.6), 2, 2); }
    x.fillStyle = p[2]; x.beginPath(); x.moveTo(0, H); for (i = 0; i <= 20; i++) x.lineTo(i / 20 * W, H * 0.8 + Math.sin(i * 0.7) * 26); x.lineTo(W, H); x.fill();
    // 나무 시계 몸통과 지붕
    var q = R + 52; x.fillStyle = '#7a4a28'; A.rr(x, CX - q, CY - q + 10, q * 2, q * 2 - 10, 26); x.fill(); x.fillStyle = '#93602f'; A.rr(x, CX - q + 12, CY - q + 22, q * 2 - 24, q * 2 - 34, 20); x.fill();
    x.fillStyle = '#5a3418'; x.beginPath(); x.moveTo(CX, CY - q - 120); x.lineTo(CX + q + 26, CY - q + 34); x.lineTo(CX + q - 6, CY - q + 50); x.lineTo(CX, CY - q - 70); x.lineTo(CX - q + 6, CY - q + 50); x.lineTo(CX - q - 26, CY - q + 34); x.fill();
  }); }
  function dialSpr() { return A.sprite('rg2dial' + R, R * 2 + 90, R * 2 + 90, function (x) {
    var m = R + 45, i, a, g; x.translate(m, m); g = x.createLinearGradient(-R, -R, R, R); g.addColorStop(0, '#ffe39a'); g.addColorStop(0.5, '#c8903a'); g.addColorStop(1, '#8a5a1e'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, R + 34, 0, 7); x.fill();
    x.fillStyle = '#fff6e2'; x.beginPath(); x.arc(0, 0, R + 24, 0, 7); x.fill(); x.fillStyle = '#e6d2a8'; x.beginPath(); x.arc(0, 0, R + 19, 0, 7); x.fill(); x.fillStyle = '#fbeccb'; x.beginPath(); x.arc(0, 0, R - 24, 0, 7); x.fill();
    x.fillStyle = '#5a3a22'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 26px Georgia,serif'; ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach(function (s, k) { a = k / 12 * PI * 2 - PI / 2; x.fillText(s, Math.cos(a) * (R - 50), Math.sin(a) * (R - 50)); });
    for (i = 0; i < 60; i++) { a = i / 60 * PI * 2; x.strokeStyle = 'rgba(90,58,34,.5)'; x.lineWidth = i % 5 ? 1 : 3; x.beginPath(); x.moveTo(Math.cos(a) * (R - 30), Math.sin(a) * (R - 30)); x.lineTo(Math.cos(a) * (R - 25), Math.sin(a) * (R - 25)); x.stroke(); }
  }); }
  function arc(c, a, w, lw, col) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.arc(CX, CY, R, a - w / 2, a + w / 2); c.stroke(); }
  function render2D(c) {
    var t = S.time, i, z, o = fx.offset(); c.save(); c.translate(o[0], o[1]); c.drawImage(bgSpr(), -10, -10, W + 20, H + 20); A.draw(c, dialSpr(), CX, CY, 1); c.lineCap = 'butt';
    var list = S.state === 'ready' ? [{ d: 1.4, w: 0.75 }] : zones, a0 = S.state === 'ready' ? t * 1.6 : ang, zz = S.state === 'ready' ? null : 0;
    for (i = 0; i < list.length; i++) { z = list[i]; if (z.done) continue; var a = zz === null ? 0.6 : zang(z); if (z.bad) { arc(c, a, z.w, 34, '#3e4258'); arc(c, a, z.w * 0.8, 24, '#6a7088'); c.fillStyle = '#ffd23a'; c.font = '700 26px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('⚡', CX + Math.cos(a) * R, CY + Math.sin(a) * R); } else { arc(c, a, z.w, 36, '#2c7d5c'); arc(c, a, z.w, 30, gold > 0 ? '#ffb21e' : '#3fbf86'); arc(c, a, z.w * 0.34, 30, '#ffe04a'); } }
    // 바늘
    c.save(); c.translate(CX, CY); c.rotate(a0); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-40, 4, R + 40, 6); c.fillStyle = '#c8402e'; c.beginPath(); c.moveTo(-46, -5); c.lineTo(R - 18, -4); c.lineTo(R + 24, 0); c.lineTo(R - 18, 4); c.lineTo(-46, 5); c.fill(); c.beginPath(); c.arc(-46, 0, 13, 0, 7); c.fill(); c.fillStyle = '#ffd86a'; c.beginPath(); c.arc(0, 0, 17, 0, 7); c.fill(); c.restore();
    // 뻐꾸기
    var up = cuckoo > 0 ? 1 : 0, by = CY - R - 86; c.fillStyle = '#3a2010'; A.rr(c, CX - 26, by - 26, 52, 52, 24); c.fill(); if (up) { c.fillStyle = '#4a8ad0'; c.beginPath(); c.arc(CX, by + 4 + Math.sin(t * 14) * 3, 19, 0, 7); c.fill(); c.fillStyle = '#ffb02a'; c.beginPath(); c.moveTo(CX - 6, by + 4); c.lineTo(CX + 6, by + 4); c.lineTo(CX, by + 17); c.fill(); c.fillStyle = '#fff'; c.fillRect(CX - 9, by - 5, 5, 6); c.fillRect(CX + 4, by - 5, 5, 6); }
    c.restore();
  }
  function drawOver(c, t, d3) {
    var i, o = fx.offset(); c.save(); if (!d3) c.translate(o[0], o[1]); var py = CY + R * 0.4;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    if (!d3 && S.state !== 'ready') { c.fillStyle = '#5a3418'; c.font = '700 ' + (46 + Math.max(0, pulse) * 10) + 'px "Chakra Petch",system-ui'; c.fillText(String(hits), CX, py); }
    if (S.state !== 'ready') {
      // 남은 추와 황금 태엽 게이지
      if (!d3) for (i = 0; i < 3; i++) { c.fillStyle = i < lives ? '#8a5228' : 'rgba(60,40,24,.3)'; c.beginPath(); c.ellipse(CX + (i - 1) * 44, CY + R + 76, 11, 19, 0, 0, 7); c.fill(); }
      if (d3 && W > 600) { c.fillStyle = 'rgba(60,34,14,.5)'; A.rr(c, 14, H - 62, 128, 48, 24); c.fill(); for (i = 0; i < 3; i++) { c.fillStyle = i < lives ? '#e0a060' : 'rgba(255,240,220,.18)'; c.beginPath(); c.ellipse(44 + i * 34, H - 37, 9, 15, 0, 0, 7); c.fill(); } }
      var gw = 150, gx = CX - gw / 2, gy = CY + R * 1.345; if (gold > 0 || gauge > 0) { c.fillStyle = 'rgba(60,34,14,.42)'; A.rr(c, gx - 3, gy - 3, gw + 6, 14, 7); c.fill(); var f = gold > 0 ? gold / 7 : gauge / GMAX; c.fillStyle = gold > 0 ? '#ffb21e' : '#ffd860'; A.rr(c, gx, gy, Math.max(8, gw * f), 8, 4); c.fill(); }
    }
    if (tut && hits === 0 && S.state === 'playing' && dying <= 0) tutText(c, isTouch() ? '바늘이 초록 구간에 오면 탭!' : '바늘이 초록 구간에 오면 Space!', '가운데 금빛이면 완벽', TY);
    if (!d3) fx.draw(c); c.restore(); if (!d3) fx.drawFlash(c, W, H);
  }
  function render(c) { var d3 = !!(G3 && G3.draw(c, fx)); if (!d3) render2D(c); drawOver(c, S.time, d3); }
  function state3() { return { ev: EV, state: S.state, W: W, H: H, CX: CX, CY: CY, R: R, ang: ang, dir: dir, zones: zones, hits: hits, lives: lives, gauge: gauge / GMAX, gold: gold, hour: hour, stun: stun, dying: dying, spd: spd, pulse: pulse }; }
  function hud() { document.getElementById('hA').textContent = A.fmt(score); document.getElementById('hB').textContent = hits; document.getElementById('hC').textContent = ((hour - 1) % 12 + 1) + '시'; var m = document.getElementById('hMult'); if (m) m.textContent = gold > 0 ? '황금 ×2' : chain > 1 ? '완벽 ×' + chain : ''; }
  document.getElementById('stage').addEventListener('pointerdown', function (e) { if (S.state === 'playing') { e.preventDefault(); tap(); } });
  // 가로 화면: 판 위 점수판이 판을 가리지 않게, 오른쪽 패널에 같은 점수판을 만들어 글자를 따라 씀
  function landStats(S) {
    var hd = document.querySelector('.g-hud'); if (!hd || !S.panelSlot || S.panelSlot.firstChild) return; hd.setAttribute('data-land-hide', '');
    var src = ['hA', 'hB', 'hC'].map(function (id) { return document.getElementById(id); }), mult = document.getElementById('hMult');
    var card = document.createElement('div'); card.className = 'g-card gp-stats';
    var outs = src.map(function (el) { var d = document.createElement('div'), sp = document.createElement('span'), b = document.createElement('b'), lb = el.parentNode.querySelector('.h-lb'); sp.textContent = lb ? lb.textContent : ''; d.appendChild(sp); d.appendChild(b); card.appendChild(d); return b; });
    var om = document.createElement('div'); om.className = 'g-card'; om.style.cssText = 'text-align:center;font-weight:800;color:var(--gold)';
    S.panelSlot.appendChild(card); S.panelSlot.appendChild(om);
    function sync() { src.forEach(function (el, i) { outs[i].textContent = el.textContent; }); om.textContent = mult ? mult.textContent : ''; om.style.display = om.textContent ? '' : 'none'; }
    var mo = new MutationObserver(sync); src.concat(mult ? [mult] : []).forEach(function (el) { mo.observe(el, { childList: true, characterData: true, subtree: true }); }); sync();
  }
  // 첫 판 안내(한 번 제대로 하면 다시 안 나옴)와 종료 화면 '최고 대비'
  var tut = A.get('neowa_ring_tut', '') !== '1';
  function tutDone() { if (tut) { tut = false; A.set('neowa_ring_tut', '1'); } }
  function isTouch() { return document.body.classList.contains('touch'); }
  function vsBest(sc) { var b = S.best || 0; return ['최고 대비', !b ? '첫 기록' : sc > b ? '+' + A.fmt(sc - b) + ' 신기록' : '-' + A.fmt(b - sc)]; }
  function tutText(c, a, b, y) {
    c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; var w = Math.max(a.length * 23, b ? b.length * 15 : 0) + 40;
    c.fillStyle = 'rgba(0,0,0,.55)'; A.rr(c, W / 2 - w / 2, y - 30, w, b ? 82 : 60, 16); c.fill();
    c.fillStyle = 'rgba(255,255,255,' + (0.8 + Math.sin(S.time * 5) * 0.2) + ')'; c.font = '800 24px "Pretendard Variable",system-ui'; c.fillText(a, W / 2, y);
    if (b) { c.font = '600 16px "Pretendard Variable",system-ui'; c.fillStyle = 'rgba(255,255,255,.7)'; c.fillText(b, W / 2, y + 30); }
    c.restore();
  }
  var S = new A.Shell({ id: 'ring', W: W, H: H, land: [720, 720], onResize: geo, reset: reset, update: update, idle: function (dt) { fx.update(dt); }, render: render,
    keydown: function (e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) tap(); } });
  function js(u, f) { var s = document.createElement('script'); s.src = u; s.async = true; if (f) s.onload = f; document.head.appendChild(s); }
  js('../assets/arcade/g3d.js?v=1', function () { js('../assets/arcade/3d/kit.js?v=1', function () { G3 = A.G3D.boot('ring', state3, { ver: 1, pr: 1.75, soft: true }); }); });
})();
