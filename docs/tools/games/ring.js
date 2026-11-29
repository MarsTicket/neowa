(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960, CX = W / 2, CY = 500, R = 190, TY = 810, zdrift = 0;
  // 가로 화면은 정사각형 판(720x720)에 링을 크게
  function geo(sh) { landStats(sh); W = sh.W; H = sh.H; if (sh.land) { CX = W / 2; CY = H / 2; R = 250; TY = 44; } else { CX = W / 2; CY = 500; R = 190; TY = 810; } }
  var fx = new A.FX();
  var ang, dir, spd, zone, zoneW, hits, score, dyingT, passed, perfect, pulse, chain, bestChain;
  function newZone() {
    // 구간 폭: 점점 좁아지지만, 바늘이 구간을 지나는 시간이 0.1초 밑으로는 안 내려가게 (사람이 반응할 수 있는 한계)
    zoneW = Math.max(spd * 0.1, 0.75 - hits * 0.022);
    var away = A.rand(1.2, Math.PI * 2 - 1.2); zone = (ang + dir * away + Math.PI * 4) % (Math.PI * 2);
    passed = false;
    // 30히트부터 구간이 천천히 움직임 (방향은 무작위)
    zdrift = hits >= 30 ? (Math.random() < 0.5 ? -1 : 1) * Math.min(0.6, 0.25 + (hits - 30) * 0.01) : 0;
  }
  function reset() { ang = -Math.PI / 2; dir = 1; spd = 2.2; hits = 0; score = 0; dyingT = 0; perfect = 0; pulse = 0; chain = 0; bestChain = 0; newZone(); fx.clear(); hud(); }
  function diff(a, b) { var d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; }
  function tap() {
    if (S.state !== 'playing' || dyingT > 0) return;
    var d = Math.abs(diff(ang, zone));
    if (d <= zoneW / 2) {
      hits++; tutDone(); var acc = 1 - d / (zoneW / 2), pts = 10 + Math.round(acc * 20);
      if (acc > 0.8) {
        // 연속 퍼펙트: 2연속부터 +10씩 (최대 +50)
        chain++; bestChain = Math.max(bestChain, chain); pts += 20 + Math.min(50, (chain - 1) * 10); perfect++;
        fx.text(CX, CY - 40, (chain > 1 ? 'PERFECT ×' + chain + ' +' : 'PERFECT +') + pts, '#ffd166', 26); A.sfx('gold', 1 + Math.min(chain, 6) * 0.05);
      } else { chain = 0; fx.text(CX, CY - 40, '+' + pts, '#fff', 22); A.sfx('right', 1 + Math.min(hits, 20) * 0.03); }
      score += pts; dir *= -1; spd = Math.min(5.4, 2.2 + hits * 0.1);
      var nx = CX + Math.cos(ang) * R, ny = CY + Math.sin(ang) * R;
      fx.burst(nx, ny, '#ff9ecf', 18, 260, 0.5, 3); fx.ring(CX, CY, '#ff9ecf', R * 1.3, 0.4); fx.shake(3, 0.1); A.vibrate(15); pulse = 1;
      if (hits % 10 === 0) { S.banner(hits + ' HIT', hits === 30 ? '이제 구간이 움직여요!' : '더 빠르게'); A.sfx('level'); }
      newZone();
    } else lose();
    hud();
  }
  function lose() {
    dyingT = 1; fx.shake(10, 0.4); fx.flashIt('#ff2244', 0.5); A.sfx('hurt'); A.vibrate(150);
    fx.burst(CX + Math.cos(ang) * R, CY + Math.sin(ang) * R, '#ff4d6d', 30, 320, 0.7, 4);
  }
  function update(dt) {
    fx.update(dt); if (pulse > 0) pulse -= dt * 3;
    if (dyingT > 0) { dyingT -= dt; if (dyingT <= 0) S.gameOver(score, [['명중', String(hits)], ['최다 연속 퍼펙트', String(bestChain)], vsBest(score)]); return; }
    // 진행 방향 기준 거리: 음수 = 구간에 다가가는 중, 양수 = 지나감
    if (zdrift) zone = (zone + zdrift * dt + Math.PI * 4) % (Math.PI * 2);
    var before = diff(ang, zone) * dir; ang = (ang + dir * spd * dt + Math.PI * 4) % (Math.PI * 2); var after = diff(ang, zone) * dir;
    // 구간을 그냥 지나쳤는지 (한 프레임에 구간을 통째로 건너뛰어도 잡아냄)
    if (!passed && before <= zoneW / 2 && before > -Math.PI / 2 && after > zoneW / 2) { passed = true; lose(); }
  }
  /* 그림: 별빛 배경(방사 질감 + 궤도 링 장식), 금속 다이얼(눈금), 빛나는 목표 구간(번짐은 미리 그린 점으로), 네온 바늘 */
  function bgSpr() {
    return A.sprite('rgbg' + W + 'x' + H, W, H, function (x) {
      var g = x.createRadialGradient(CX, CY, 0, CX, CY, 700); g.addColorStop(0, '#3a1030'); g.addColorStop(0.5, '#160818'); g.addColorStop(1, '#05020a'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      // 은은한 방사 질감: 중심에서 퍼지는 옅은 빛살
      var i, a;
      for (i = 0; i < 24; i++) {
        a = i / 24 * Math.PI * 2;
        x.strokeStyle = i % 2 ? 'rgba(255,158,207,.012)' : 'rgba(255,158,207,.028)'; x.lineWidth = 26;
        x.beginPath(); x.moveTo(CX + Math.cos(a) * R * 0.8, CY + Math.sin(a) * R * 0.8); x.lineTo(CX + Math.cos(a) * 760, CY + Math.sin(a) * 760); x.stroke();
      }
      for (i = 0; i < 120; i++) { x.globalAlpha = Math.random() * 0.7; x.fillStyle = Math.random() < 0.3 ? '#ffc8e8' : '#fff'; x.fillRect(Math.random() * W, Math.random() * H, 1.3, 1.3); }
      x.globalAlpha = 1;
      // 작은 궤도 링 장식: 링 위를 도는 위성 점
      for (i = 0; i < 4; i++) {
        x.strokeStyle = 'rgba(255,158,207,' + (0.08 - i * 0.015) + ')'; x.lineWidth = 1; x.beginPath(); x.arc(CX, CY, R + 70 + i * 50, 0, 7); x.stroke();
        a = 0.7 + i * 1.3;
        x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.arc(CX + Math.cos(a) * (R + 70 + i * 50), CY + Math.sin(a) * (R + 70 + i * 50), 2.2, 0, 7); x.fill();
      }
      // 가장 안쪽 궤도 위 작은 위성: 고리가 있는 점
      a = 2.4; var sx = CX + Math.cos(a) * (R + 70), sy = CY + Math.sin(a) * (R + 70);
      x.fillStyle = 'rgba(255,255,255,.8)'; x.beginPath(); x.arc(sx, sy, 3, 0, 7); x.fill();
      x.strokeStyle = 'rgba(255,255,255,.3)'; x.lineWidth = 1; x.beginPath(); x.arc(sx, sy, 7, 0, 7); x.stroke();
    });
  }
  function dialSpr() {
    return A.sprite('rgdial' + R, R * 2 + 90, R * 2 + 90, function (x) {
      var m = R + 45; x.translate(m, m);
      x.fillStyle = 'rgba(0,0,0,.45)'; x.beginPath(); x.arc(4, 8, R + 26, 0, 7); x.fill();
      var g = x.createLinearGradient(-R, -R, R, R); g.addColorStop(0, '#6a5a78'); g.addColorStop(0.5, '#2a2034'); g.addColorStop(1, '#14101c');
      x.fillStyle = g; x.beginPath(); x.arc(0, 0, R + 24, 0, 7); x.arc(0, 0, R - 24, 0, 7, true); x.fill();
      // 금속 테두리 질감: 동심원 브러시 결
      var r, k;
      for (r = R - 23; r <= R + 23; r += 3) {
        x.strokeStyle = (Math.round(r) % 6 === 0) ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.06)'; x.lineWidth = 1;
        x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke();
      }
      // 금속 테두리 가장자리: 바깥 밝은 선, 안쪽 어두운 선
      x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 1.5; x.beginPath(); x.arc(0, 0, R + 24, 0, 7); x.stroke();
      x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 1.5; x.beginPath(); x.arc(0, 0, R - 24, 0, 7); x.stroke();
      // 리벳 4개 (대각선, 밴드 가운데)
      for (k = 0; k < 4; k++) {
        var ra = Math.PI / 4 + k * Math.PI / 2, rx = Math.cos(ra) * R, ry = Math.sin(ra) * R;
        x.fillStyle = '#3a3244'; x.beginPath(); x.arc(rx, ry, 4.5, 0, 7); x.fill();
        x.fillStyle = 'rgba(255,255,255,.4)'; x.beginPath(); x.arc(rx - 1.5, ry - 1.5, 1.8, 0, 7); x.fill();
        x.fillStyle = 'rgba(0,0,0,.5)'; x.beginPath(); x.arc(rx, ry, 1.4, 0, 7); x.fill();
      }
      x.strokeStyle = 'rgba(255,255,255,.25)'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, R + 23, Math.PI * 1.05, Math.PI * 1.7); x.stroke();
      x.fillStyle = '#0c0812'; x.beginPath(); x.arc(0, 0, R + 17, 0, 7); x.arc(0, 0, R - 17, 0, 7, true); x.fill();
      for (var i = 0; i < 60; i++) { var a = i / 60 * Math.PI * 2, l = i % 5 ? 6 : 12; x.strokeStyle = i % 5 ? 'rgba(255,255,255,.25)' : 'rgba(255,255,255,.6)'; x.lineWidth = i % 5 ? 1 : 2; x.beginPath(); x.moveTo(Math.cos(a) * (R - 24 - 2), Math.sin(a) * (R - 24 - 2)); x.lineTo(Math.cos(a) * (R - 24 - 2 - l), Math.sin(a) * (R - 24 - 2 - l)); x.stroke(); }
      // 유리 광택: 안쪽 원 안에 대각선 빛 + 아래쪽 옅은 반사
      x.save();
      x.beginPath(); x.arc(0, 0, R - 17, 0, 7); x.clip();
      x.translate(-R * 0.35, -R * 0.48); x.rotate(-0.6);
      var gg = x.createLinearGradient(0, -R * 0.3, 0, R * 0.3); gg.addColorStop(0, 'rgba(255,255,255,.14)'); gg.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = gg; x.beginPath(); x.ellipse(0, 0, R * 0.55, R * 0.28, 0, 0, 7); x.fill();
      x.restore();
      x.strokeStyle = 'rgba(255,255,255,.05)'; x.lineWidth = 10; x.beginPath(); x.arc(0, 0, R - 30, Math.PI * 0.25, Math.PI * 0.75); x.stroke();
      var ig = x.createRadialGradient(0, 0, 0, 0, 0, R - 40); ig.addColorStop(0, 'rgba(255,158,207,.12)'); ig.addColorStop(1, 'rgba(255,158,207,0)'); x.fillStyle = ig; x.beginPath(); x.arc(0, 0, R - 40, 0, 7); x.fill();
    });
  }
  // 네온 포인터 바늘: 얇은 몸체 + 빛나는 끝 + 중심축 캡 (스프라이트, 중심이 원점, +x 방향)
  function needleSpr() {
    return A.sprite('rgneedle' + R, R + 90, 90, function (x) {
      var m = (R + 90) / 2; x.translate(m, 45);
      // 끝 빛 번짐 (미리 그림)
      var tg = x.createRadialGradient(R + 30, 0, 0, R + 30, 0, 24);
      tg.addColorStop(0, 'rgba(255,255,255,.9)'); tg.addColorStop(0.3, 'rgba(255,158,207,.5)'); tg.addColorStop(1, 'rgba(255,158,207,0)');
      x.fillStyle = tg; x.beginPath(); x.arc(R + 30, 0, 24, 0, 7); x.fill();
      // 부드러운 그림자 (어긋난 어두운 복사본)
      x.fillStyle = 'rgba(0,0,0,.3)';
      x.beginPath(); x.moveTo(-32, -2); x.lineTo(R + 34, 3); x.lineTo(-32, 8); x.closePath(); x.fill();
      // 얇은 몸체
      var ng = x.createLinearGradient(0, -4, 0, 4); ng.addColorStop(0, '#ffffff'); ng.addColorStop(0.55, '#ffe3f2'); ng.addColorStop(1, '#c9a8c8');
      x.fillStyle = ng;
      x.beginPath(); x.moveTo(-34, -3.5); x.lineTo(R + 8, -2); x.lineTo(R + 34, 0); x.lineTo(R + 8, 2); x.lineTo(-34, 3.5); x.closePath(); x.fill();
      x.strokeStyle = '#ff9ecf'; x.lineWidth = 1.5;
      x.beginPath(); x.moveTo(-30, 0); x.lineTo(R + 26, 0); x.stroke();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(R + 30, 0, 3, 0, 7); x.fill();
      // 중심축 캡: 금속 원 + 분홍 심
      var hg = x.createRadialGradient(-4, -5, 1, 0, 0, 17);
      hg.addColorStop(0, '#f2eef8'); hg.addColorStop(0.6, '#8d86a0'); hg.addColorStop(1, '#4a4356');
      x.fillStyle = hg; x.beginPath(); x.arc(0, 0, 16, 0, 7); x.fill();
      x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1.5; x.beginPath(); x.arc(0, 0, 15, 0, 7); x.stroke();
      x.fillStyle = '#ff9ecf'; x.beginPath(); x.arc(0, 0, 7, 0, 7); x.fill();
      x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.arc(-2, -2, 2.4, 0, 7); x.fill();
    });
  }
  function render(c) {
    var o = fx.offset(), t = S.time;
    c.save(); c.translate(o[0], o[1]);
    c.drawImage(bgSpr(), -10, -10, W + 20, H + 20);
    var a0 = ang == null ? t * 2 : ang, z = zone == null ? 0.5 : zone, zw = zoneW || 0.7;
    A.draw(c, dialSpr(), CX, CY, 1);
    c.lineCap = 'round';
    // 목표 구간: 넓고 옅은 선 + 진한 선 + 밝은 심
    c.save(); c.globalCompositeOperation = 'lighter';
    c.strokeStyle = 'rgba(255,158,207,.22)'; c.lineWidth = 52; c.beginPath(); c.arc(CX, CY, R, z - zw / 2, z + zw / 2); c.stroke();
    c.restore();
    c.strokeStyle = '#ff9ecf'; c.lineWidth = 30; c.beginPath(); c.arc(CX, CY, R, z - zw / 2, z + zw / 2); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 6; c.beginPath(); c.arc(CX, CY, R - 7, z - zw / 2, z + zw / 2); c.stroke();
    c.strokeStyle = '#ffd166'; c.lineWidth = 30; c.beginPath(); c.arc(CX, CY, R, z - zw * 0.1, z + zw * 0.1); c.stroke();
    c.save(); c.globalCompositeOperation = 'lighter'; A.draw(c, A.glowDot('#ffd166', 10), CX + Math.cos(z) * R, CY + Math.sin(z) * R, 1.3 + Math.sin(t * 8) * 0.15); c.restore();
    c.lineCap = 'butt';
    // 바늘: 네온 포인터 (얇은 몸체 + 빛나는 끝 + 중심축 캡, 미리 그린 스프라이트)
    A.draw(c, needleSpr(), CX, CY, 1, a0);
    // 가운데 숫자
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '700 ' + (96 + (pulse > 0 ? pulse * 20 : 0)) + 'px "Chakra Petch",system-ui'; c.fillText(String(hits || 0), CX, CY);
    c.font = '600 16px "Chakra Petch",system-ui'; c.fillStyle = 'rgba(255,255,255,.5)'; c.fillText('HITS', CX, CY + 64);
    if (tut && hits === 0 && S.state === 'playing' && dyingT <= 0) tutText(c, isTouch() ? '바늘이 분홍 구간에 오면 탭!' : '바늘이 분홍 구간에 오면 Space!', '노란 정중앙이면 보너스', TY);
    fx.draw(c); c.restore(); fx.drawFlash(c, W, H);
  }
  function hud() { document.getElementById('hA').textContent = A.fmt(score); document.getElementById('hB').textContent = hits; document.getElementById('hC').textContent = spd.toFixed(1); var m = document.getElementById('hMult'); if (m) m.textContent = chain > 1 ? 'PERFECT ×' + chain : ''; }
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
})();
