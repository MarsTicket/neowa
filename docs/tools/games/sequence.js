(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960, CX = W / 2, CY = 500, K = 1, land = false, S;
  // 세로: 540×960 / 가로 화면: 720×720 정사각형에 패드를 키워 (점수판·남은 기회는 오른쪽 패널)
  function geo(sh) { land = !!sh.land; W = sh.W; H = sh.H; CX = W / 2; CY = land ? H / 2 : A.ui.MID; K = land ? 1.35 : 1.06; if (S && score != null) hud(); }
  var fx = new A.FX();
  // 3D 그림 (assets/arcade/3d/sequence.js). 켜지지 않으면 아래 2D 그림으로 그대로 할 수 있음
  var G3 = { draw: function () { return false; } }, ev = [];
  (function () { var s = document.createElement('script'); s.src = '../assets/arcade/3d/tablekit.js?v=6'; s.onload = function () { A.popText(fx); A.table3D('sequence', view, function (h) { G3 = h; }, 1); }; document.head.appendChild(s); })();
  function on3() { return !!G3.on; }
  var COLS = ['#35b096', '#e8533c', '#f4bd36', '#4a80d8', '#f28db6', '#9b6cd2'];
  var NOTES = [1, 1.125, 1.25, 1.5, 1.6875, 2];   // 펜타토닉 음계 (배음 비율)
  var seq, step, mode, showI, showT, lit = {}, level, score, dyingT, pads, waitT = 0, waitFn = null, chances = 1, inT = 0, inLimit = 0;
  var ripples = [], perfect = 0, diff = +A.get('neowa_seq_mode', '0') || 0, bestLevel = 0, flashPad = -1, flashT = 0;
  var R0 = 92, R1 = 232;
  function layoutPads() {
    var n = level >= 10 ? 6 : 4; pads = [];
    for (var i = 0; i < n; i++) { var a = -Math.PI / 2 + i / n * Math.PI * 2; pads.push({ a0: a - Math.PI / n + 0.035, a1: a + Math.PI / n - 0.035, i: i }); }
  }
  function reset() {
    seq = []; level = 0; score = 0; dyingT = 0; lit = {}; waitT = 0; waitFn = null; ripples = []; perfect = 0;
    chances = diff === 1 ? 0 : 1; inT = 0; inLimit = 0; flashPad = -1; flashT = 0;
    bestLevel = A.getInt('neowa_seq_best'); nextLevel(); fx.clear(); hud();
  }
  // setTimeout 대신 update 안에서 세는 대기 (일시정지해도 멈추지 않게)
  function later(sec, fn) { waitT = sec; waitFn = fn; }
  function gapTime() { return diff === 1 ? Math.max(0.2, 0.44 - level * 0.018) : Math.max(0.28, 0.66 - level * 0.02); }
  function nextLevel() {
    level++; layoutPads(); if (level === 10) { S.banner('등불이 여섯 개로!', '5번과 6번 등불이 떠올랐어요'); A.sfx('level'); } seq.push(A.irand(0, pads.length - 1)); seq = seq.map(function (v) { return v % pads.length; });
    mode = 'show'; showI = -1; showT = 0.75; step = 0; inT = 0; inLimit = addInLimit();
    hud();
  }
  function addInLimit() { return diff === 1 ? Math.max(2.4, 5.2 - level * 0.22) : 0; }
  function light(i, dur) { lit[i] = dur; A.sfx('eat', NOTES[i % NOTES.length]); ripples.push({ i: i, t: 0 }); ev.push({ k: 'light', i: i }); }
  function sectorOf(i) { for (var k = 0; k < pads.length; k++) if (pads[k].i === i) return pads[k]; return null; }
  function padCenter(i) { var p = sectorOf(i); if (!p) return [CX, CY]; var m = (p.a0 + p.a1) / 2, r = (R0 + R1) / 2; return [CX + Math.cos(m) * r, CY + Math.sin(m) * r]; }
  function fail() {
    if (S.state !== 'playing' || dyingT > 0) return;
    mode = 'over'; dyingT = 1.3; ev.push({ k: 'fail' }); if (!on3()) { fx.shake(11, 0.45); fx.flashIt('#8a2418', 0.4); }
    A.sfx('wrong'); A.sfx('hurt'); A.vibrate(170);
    if (seq[step] != null) lit[seq[step]] = 1.3;
    fx.text(CX, CY - R1 + 40, '기억이 끊겼어요', '#ffd2c4', 26);
  }
  function press(i) {
    if (S.state !== 'playing' || mode !== 'input' || dyingT > 0 || i >= pads.length) return;
    flashPad = i; flashT = 0.22; light(i, 0.22);
    if (seq[step] === i) {
      step++;
      if (step >= seq.length) {
        var per = inT / seq.length;
        var quick = per < (diff === 1 ? 0.42 : 0.55);
        var pts = level * 10 + (quick ? level * 5 : 0);
        perfect++;
        var pb = perfect >= 3 ? (perfect - 2) * 5 : 0;
        pts += pb;
        if (diff === 1) pts = Math.round(pts * 1.5);
        score += pts;
        ev.push({ k: 'ok', n: level }); fx.text(CX, CY - R1 - 22, (quick ? '빠른 손! ' : '') + '+' + pts + (pb ? ' · 퍼펙트 +' + pb : ''), quick ? '#ffdf90' : '#e6fff2', 26);
        mode = 'wait'; A.sfx('right', 1.5);
        if (level % 5 === 0) ev.push({ k: 'five' }); if (level % 5 === 0 && !on3()) for (var k = 0; k < 4; k++) fx.burst(CX + A.rand(-60, 60), CY + A.rand(-60, 60), COLS[k % 6], 18, 300, 0.7, 3);
        later(0.62, function () {
          if (level % 5 === 0) {
            var bonus = diff === 0 && level < 20;
            if (bonus) { chances = Math.min(3, chances + 1); A.sfx('gold'); }
            S.banner((level + 1) + '단계', bonus ? '보너스 하트 +1' : '더 빠르게');
            A.sfx('level');
          }
          nextLevel();
        });
      }
    } else if (chances > 0) {
      chances--; perfect = 0; mode = 'wait';
      ev.push({ k: 'miss' }); if (!on3()) { fx.shake(6, 0.3); fx.flashIt('#ffd166', 0.3); } A.sfx('wrong'); A.vibrate(80); lit[seq[step]] = 0.9;
      fx.text(CX, CY - R1 - 16, '한 번 더! 다시 보여 줄게요', '#ffe2a0', 24);
      later(1.0, function () { mode = 'show'; showI = -1; showT = 0.45; step = 0; inT = 0; hud(); });
    } else fail();
    hud();
  }
  function update(dt) {
    fx.update(dt); if (!on3()) ev.length = 0;
    for (var k in lit) { lit[k] -= dt; if (lit[k] <= 0) delete lit[k]; }
    for (var r = ripples.length - 1; r >= 0; r--) { ripples[r].t += dt * 2.6; if (ripples[r].t >= 1) ripples.splice(r, 1); }
    if (flashT > 0) { flashT -= dt; if (flashT <= 0) flashPad = -1; }
    if (dyingT > 0) {
      dyingT -= dt;
      if (dyingT <= 0) {
        var best = Math.max(A.getInt('neowa_seq_best'), level - 1); A.set('neowa_seq_best', best); bestLevel = best;
        S.gameOver(score, [['기억한 길이', String(level - 1)], ['내 최장', String(best)], ['모드', diff === 1 ? '스피드' : '기본']]);
      }
      return;
    }
    if (waitT > 0) { waitT -= dt; if (waitT <= 0 && waitFn) { var f = waitFn; waitFn = null; f(); } return; }
    if (mode === 'input') {
      inT += dt;
      if (diff === 1 && inT >= inLimit) fail();
    }
    if (mode === 'show') {
      showT -= dt;
      if (showT <= 0) {
        showI++;
        if (showI >= seq.length) { mode = 'input'; step = 0; inT = 0; hud(); return; }
        var gap = gapTime(); light(seq[showI], gap * 0.68); showT = gap;
      }
    }
  }

  /* ---------- 그리기 ---------- */
  // 3D 장면에 넘기는 상태
  var V = { COLS: COLS };
  function view() { V.key = [land, K].join(); V.land = land; V.CX = CX; V.CY = CY; V.K = K; V.pads = pads; V.lit = lit; V.R = (R0 + R1) / 2; V.input = mode === 'input' && S && S.state === 'playing'; V.ev = ev; return V; }
  function at3(x, y, z) { return on3() ? G3.mod.at(x, y, z) : { x: x, y: y }; }
  function render(c) {
    if (!pads) { level = 1; layoutPads(); }
    if (G3.draw(c, fx)) { ui(c); if (fx.pop) fx.pop(c, S); return; }
    var o = fx.offset(), t = S.time;
    c.save(); c.translate(o[0], o[1]);
    var bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#2d4a6b'); bg.addColorStop(0.6, '#24506a'); bg.addColorStop(1, '#1d3f55'); c.fillStyle = bg; c.fillRect(-10, -10, W + 20, H + 20);
    c.strokeStyle = 'rgba(200,230,240,.1)'; c.lineWidth = 2; for (var rb = 0; rb < 5; rb++) { c.beginPath(); c.arc(CX, CY, (R1 + 20 + rb * 50) * K + Math.sin(t * 0.6 + rb) * 8, 0, 7); c.stroke(); }
    c.translate(CX, CY); c.scale(K, K); c.translate(-CX, -CY);
    ripples.forEach(function (rp) { if (!sectorOf(rp.i)) return; var q = padCenter(rp.i); c.globalAlpha = (1 - rp.t) * 0.7; c.strokeStyle = '#fff'; c.lineWidth = 4 * (1 - rp.t) + 1; c.beginPath(); c.arc(q[0], q[1], 60 + 60 * rp.t, 0, 7); c.stroke(); c.globalAlpha = 1; });
    pads.forEach(function (p) {
      var on = lit[p.i] > 0, q = padCenter(p.i), r = pads.length > 4 ? 68 : 78, k, a;
      if (on) { var g = c.createRadialGradient(q[0], q[1], r * 0.4, q[0], q[1], r * 1.7); g.addColorStop(0, A.hexA(COLS[p.i], 0.7)); g.addColorStop(1, A.hexA(COLS[p.i], 0)); c.fillStyle = g; c.beginPath(); c.arc(q[0], q[1], r * 1.7, 0, 7); c.fill(); }
      c.globalAlpha = on ? 1 : 0.72; for (k = 0; k < 8; k++) { a = k * Math.PI / 4; c.fillStyle = COLS[p.i]; c.beginPath(); c.ellipse(q[0] + Math.cos(a) * r * 0.55, q[1] + Math.sin(a) * r * 0.55, r * 0.46, r * 0.27, a, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5; c.stroke(); } c.globalAlpha = 1;
      c.fillStyle = on ? '#fff6d8' : '#e9d8b0'; c.beginPath(); c.arc(q[0], q[1], r * 0.36, 0, 7); c.fill();
    });
    c.fillStyle = '#3f7d4e'; c.beginPath(); c.arc(CX, CY, 88, 0.12, 6.16); c.lineTo(CX, CY); c.fill(); c.strokeStyle = '#6fae72'; c.lineWidth = 3; c.stroke();
    fx.draw(c); c.restore(); fx.drawFlash(c, W, H); ui(c); if (fx.pop) fx.pop(c, S);
  }
  // 표시와 글자: 2D와 3D 위에 똑같이 그림
  function ui(c) {
    if (!land && A.topShade && S.state !== 'ready') A.topShade(c, W, '14,28,46');
    c.textAlign = 'center'; c.textBaseline = 'middle';
    // 등불 번호
    pads.forEach(function (p) { var q = padCenter(p.i), x = CX + (q[0] - CX) * K, y = CY + (q[1] - CY) * K, a = at3(x, y, 44 * K), on = lit[p.i] > 0; c.fillStyle = on ? '#5a2a08' : 'rgba(70,40,18,.85)'; c.font = '800 ' + Math.round((on ? 36 : 32) * K) + 'px "Pretendard Variable",system-ui'; c.fillText(String(p.i + 1), a.x, a.y + 2); });
    if (S.state === 'ready') return;
    c.save(); c.translate(CX, CY); c.scale(K, K); c.translate(-CX, -CY);
    // 스피드 모드 남은 시간 고리
    if (mode === 'input' && diff === 1) { var left = A.clamp(1 - inT / inLimit, 0, 1), col2 = left < 0.3 ? '#ff7a5a' : '#ffdf90'; c.strokeStyle = 'rgba(10,30,40,.5)'; c.lineWidth = 9; c.beginPath(); c.arc(CX, CY, 94, 0, 7); c.stroke(); c.strokeStyle = col2; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.arc(CX, CY, 94, -Math.PI / 2, -Math.PI / 2 + left * Math.PI * 2); c.stroke(); c.lineCap = 'butt'; }
    c.fillStyle = '#eaf7df'; c.font = '600 13px "Pretendard Variable",system-ui'; c.fillText('단계', CX, CY - 46); c.fillStyle = '#fff'; c.font = '800 46px "Pretendard Variable",system-ui'; c.fillText(String(level || 0), CX, CY - 12);
    // 지금까지 누른 수
    var n = seq ? seq.length : 0, per = Math.min(10, n), dotW = 9, gap = 5; for (var d = 0; d < n && d < 30; d++) { var row = Math.floor(d / 10), inRow = Math.min(10, n - row * 10), x0 = CX - (inRow * dotW + (inRow - 1) * gap) / 2; c.beginPath(); c.arc(x0 + (d % 10) * (dotW + gap) + dotW / 2, CY + 24 + row * 13, dotW / 2 + 0.5, 0, 7); c.fillStyle = d < step ? '#ffe08a' : 'rgba(10,40,20,.5)'; c.fill(); }
    c.fillStyle = mode === 'input' ? '#ffe9a8' : '#f2ffe9'; c.font = '700 15px "Pretendard Variable",system-ui'; c.fillText(mode === 'show' ? '잘 보세요' : mode === 'input' ? '따라 누르세요' : mode === 'wait' ? '좋아요!' : '', CX, CY + (n > 10 ? 64 : 50));
    c.restore();
    if (!land) {
      var hy = CY + (R1 + 58) * K, msg = diff === 1 ? '스피드 · 실수 없이' : chances > 0 ? '♥'.repeat(chances) + ' 틀려도 한 번 더 봐줌' : '이제 실수하면 끝'; if (perfect >= 3) msg += '  ·  연속 성공 ' + perfect;
      c.font = '700 16px "Pretendard Variable",system-ui'; var w = c.measureText(msg).width + 44; c.fillStyle = 'rgba(14,30,46,.78)'; A.rr(c, W / 2 - w / 2, hy - 21, w, 42, 21); c.fill(); c.fillStyle = chances > 0 || diff === 1 ? '#ffdf90' : '#ffc2b0'; c.fillText(msg, W / 2, hy + 1);
    }
  }
  function hud() {
    var a = document.getElementById('hA'), b = document.getElementById('hB'), cc = document.getElementById('hC'), mm = document.getElementById('hMult');
    if (a) a.textContent = A.fmt(score);
    if (b) b.textContent = level;
    if (cc) cc.textContent = Math.max(A.getInt('neowa_seq_best'), 0);
    if (mm) mm.textContent = diff === 1 ? '스피드' : (chances > 0 ? '♥ ' + chances : '실수하면 끝');
  }
  document.getElementById('stage').addEventListener('pointerdown', function (e) {
    if (S.state !== 'playing') return;
    var p = S.toLocal(e), dx = (p.x - CX) / K, dy = (p.y - CY) / K, d = Math.hypot(dx, dy);
    if (d < R0 - 16 || d > R1 + 70) return;
    var a = Math.atan2(dy, dx), best = null, bestD = 9;
    pads.forEach(function (pd) {
      var aa = a; while (aa < pd.a0 - Math.PI) aa += Math.PI * 2; while (aa > pd.a0 + Math.PI) aa -= Math.PI * 2;
      var m = (pd.a0 + pd.a1) / 2, dd = Math.abs(aa - m);
      if (dd < bestD) { bestD = dd; best = pd; }
    });
    if (best) press(best.i);
  });
  // 가로 화면 패널: 점수판 복사본 (게임판 위 점수판은 가로에서 숨김)
  function landPanel(btns) {
    var hudEl = document.querySelector('.g-hud'), ids = ['hA', 'hB', 'hC'], h = '<div class="g-card gp-stats">';
    hudEl.setAttribute('data-land-hide', '');
    ids.forEach(function (id) { var v = document.getElementById(id), lb = v.parentNode.querySelector('.h-lb'); h += '<div><span>' + (lb ? lb.textContent : '') + '</span><b id="pk' + id + '" style="font-size:22px"></b></div>'; });
    h += '</div><div id="pkMult" style="min-height:18px;padding:0 6px;font-size:14px;font-weight:700;color:var(--accent)"></div>' + (btns || '');
    S.panelSlot.innerHTML = h;
    function sync() { ids.forEach(function (id) { var v = document.getElementById(id), d = document.getElementById('pk' + id); d.textContent = v.textContent; d.style.color = v.style.color; }); var m = document.getElementById('hMult'); document.getElementById('pkMult').textContent = m ? m.textContent : ''; }
    new MutationObserver(sync).observe(hudEl, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['style'] });
    sync();
  }
  // 모드 버튼 (기본 / 스피드)
  var dbtns = document.querySelectorAll('[data-diff]');
  function pd() { dbtns.forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-diff') === diff); }); }
  dbtns.forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); diff = +b.getAttribute('data-diff'); A.set('neowa_seq_mode', diff); A.sfx('click'); pd(); if (S.state === 'ready') { chances = diff === 1 ? 0 : 1; hud(); } }); }); pd();

  S = new A.Shell({ id: 'sequence', W: W, H: H, land: [800, 720], bloom: 0, onResize: geo, reset: reset, update: update, idle: function (dt) { fx.update(dt); }, render: render,
    keydown: function (e) { if (/^[1-6]$/.test(e.key) && !e.repeat) press(+e.key - 1); } });
  landPanel('');
  A.seqState = function () { return { seq: seq, step: step, mode: mode, level: level, score: score, chances: chances, perfect: perfect, state: S.state, diff: diff }; };
})();
