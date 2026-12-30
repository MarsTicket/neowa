(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960, CX = W / 2, CY = 500, K = 1, land = false, S;
  // 세로: 540×960 / 가로 화면: 720×720 정사각형에 패드를 키워 (점수판·남은 기회는 오른쪽 패널)
  function geo(sh) { land = !!sh.land; W = sh.W; H = sh.H; CX = W / 2; CY = land ? H / 2 : A.ui.MID; K = land ? 1.35 : 1.06; if (S && score != null) hud(); }
  var fx = new A.FX();
  var COLS = ['#4dffd2', '#ff4d6d', '#ffd166', '#7aa2ff', '#ff9ecf', '#c3ff5e'];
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
    level++; layoutPads(); seq.push(A.irand(0, pads.length - 1)); seq = seq.map(function (v) { return v % pads.length; });
    mode = 'show'; showI = -1; showT = 0.75; step = 0; inT = 0; inLimit = addInLimit();
    hud();
  }
  function addInLimit() { return diff === 1 ? Math.max(2.4, 5.2 - level * 0.22) : 0; }
  function light(i, dur) { lit[i] = dur; A.sfx('eat', NOTES[i % NOTES.length]); ripples.push({ i: i, t: 0 }); }
  function sectorOf(i) { for (var k = 0; k < pads.length; k++) if (pads[k].i === i) return pads[k]; return null; }
  function padCenter(i) { var p = sectorOf(i); if (!p) return [CX, CY]; var m = (p.a0 + p.a1) / 2, r = (R0 + R1) / 2; return [CX + Math.cos(m) * r, CY + Math.sin(m) * r]; }
  function fail() {
    if (S.state !== 'playing' || dyingT > 0) return;
    mode = 'over'; dyingT = 1.3; fx.shake(11, 0.45); fx.flashIt('#ff2244', 0.5);
    A.sfx('wrong'); A.sfx('hurt'); A.vibrate(170);
    if (seq[step] != null) lit[seq[step]] = 1.3;
    fx.text(CX, CY - R1 + 40, '기억이 끊겼어요', '#ff8fa3', 22);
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
        fx.text(CX, CY - R1 - 22, (quick ? '빠른 손! ' : '') + '+' + pts + (pb ? ' · 퍼펙트 +' + pb : ''), quick ? '#ffd166' : '#4dffd2', 24);
        mode = 'wait'; A.sfx('right', 1.5);
        if (level % 5 === 0) for (var k = 0; k < 4; k++) fx.burst(CX + A.rand(-60, 60), CY + A.rand(-60, 60), COLS[k % 6], 18, 300, 0.7, 3);
        later(0.62, function () {
          if (level % 5 === 0) {
            var bonus = diff === 0 && level < 20;
            if (bonus) { chances = Math.min(3, chances + 1); A.sfx('gold'); }
            S.banner('LEVEL ' + (level + 1), bonus ? '보너스 하트 +1' : (level + 1 === 10 ? '6색 모드' : '더 빠르게'));
            A.sfx('level');
          }
          nextLevel();
        });
      }
    } else if (chances > 0) {
      chances--; perfect = 0; mode = 'wait';
      fx.shake(6, 0.3); fx.flashIt('#ffd166', 0.3); A.sfx('wrong'); A.vibrate(80); lit[seq[step]] = 0.9;
      fx.text(CX, CY - R1 - 16, '한 번 더! 다시 보여 줄게요', '#ffd166', 20);
      later(1.0, function () { mode = 'show'; showI = -1; showT = 0.45; step = 0; inT = 0; hud(); });
    } else fail();
    hud();
  }
  function update(dt) {
    fx.update(dt);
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
  function sectorPath(c, a0, a1, r0, r1) { c.beginPath(); c.arc(CX, CY, r1, a0, a1); c.arc(CX, CY, r0, a1, a0, true); c.closePath(); }
  function render(c) {
    var o = fx.offset(), t = S.time;
    c.save(); c.translate(o[0], o[1]);
    var bg = c.createRadialGradient(CX, CY, 0, CX, CY, 620);
    bg.addColorStop(0, '#082e27'); bg.addColorStop(0.55, '#041a16'); bg.addColorStop(1, '#020a08');
    c.fillStyle = bg; c.fillRect(-10, -10, W + 20, H + 20);
    // 배경 잔물결
    c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(77,255,210,.05)'; c.lineWidth = 1.5;
    for (var rb = 0; rb < 4; rb++) { var rr = R1 + 40 + rb * 46 + Math.sin(t * 0.6 + rb) * 8; c.beginPath(); c.arc(CX, CY, rr, 0, 7); c.stroke(); }
    c.restore();
    if (!pads) { level = 1; layoutPads(); }
    if (K !== 1) { c.translate(CX, CY); c.scale(K, K); c.translate(-CX, -CY); }
    // 패드
    pads.forEach(function (p) {
      var on = lit[p.i] > 0, col = COLS[p.i];
      var mid = (p.a0 + p.a1) / 2;
      c.save();
      if (on) { c.shadowColor = col; c.shadowBlur = 34; }
      var gr = c.createRadialGradient(CX, CY, R0, CX, CY, R1);
      gr.addColorStop(0, A.hexA(col, on ? 0.95 : 0.3));
      gr.addColorStop(0.55, A.hexA(col, on ? 0.85 : 0.16));
      gr.addColorStop(1, A.hexA(col, on ? 0.7 : 0.07));
      c.fillStyle = gr; sectorPath(c, p.a0, p.a1, R0, R1); c.fill(); c.restore();
      // 테두리
      c.lineWidth = on ? 3.5 : 2; c.strokeStyle = A.hexA(col, on ? 1 : 0.42);
      sectorPath(c, p.a0, p.a1, R0, R1); c.stroke();
      // 안쪽 밝은 띠
      c.strokeStyle = A.hexA('#ffffff', on ? 0.5 : 0.08); c.lineWidth = on ? 5 : 2;
      c.beginPath(); c.arc(CX, CY, R0 + 6, p.a0 + 0.06, p.a1 - 0.06); c.stroke();
      // 번호 대신 음표 아이콘 + 작은 숫자
      var ix = CX + Math.cos(mid) * ((R0 + R1) / 2), iy = CY + Math.sin(mid) * ((R0 + R1) / 2);
      c.save(); c.globalAlpha = on ? 1 : 0.5; c.fillStyle = on ? '#ffffff' : A.hexA(col, 0.9);
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 30px "Chakra Petch",system-ui';
      c.fillText(String(p.i + 1), ix, iy - 6);
      c.globalAlpha = on ? 0.9 : 0.35; c.font = '600 12px "Pretendard Variable",system-ui';
      c.fillText('♪', ix, iy + 22); c.restore();
    });
    // 파동
    ripples.forEach(function (rp) {
      var p = sectorOf(rp.i); if (!p) return;
      var rad = R0 + (R1 - R0 + 26) * rp.t;
      c.save(); c.globalAlpha = (1 - rp.t) * 0.55; c.strokeStyle = COLS[rp.i]; c.lineWidth = 5 * (1 - rp.t) + 1;
      c.beginPath(); c.arc(CX, CY, rad, p.a0, p.a1); c.stroke(); c.restore();
    });
    // 가운데 원반
    c.save(); c.shadowColor = '#000'; c.shadowBlur = 30; c.fillStyle = '#03110d'; c.beginPath(); c.arc(CX, CY, 86, 0, 7); c.fill(); c.restore();
    c.strokeStyle = 'rgba(77,255,210,.28)'; c.lineWidth = 2; c.beginPath(); c.arc(CX, CY, 86, 0, 7); c.stroke();
    c.strokeStyle = 'rgba(77,255,210,.1)'; c.beginPath(); c.arc(CX, CY, 74, 0, 7); c.stroke();
    // 스피드 모드 남은 시간 고리
    if (mode === 'input' && diff === 1) {
      var left = A.clamp(1 - inT / inLimit, 0, 1), col2 = left < 0.3 ? '#ff4d6d' : '#4dffd2';
      c.save(); c.strokeStyle = A.hexA(col2, 0.18); c.lineWidth = 7; c.beginPath(); c.arc(CX, CY, 94, 0, 7); c.stroke();
      c.strokeStyle = col2; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.arc(CX, CY, 94, -Math.PI / 2, -Math.PI / 2 + left * Math.PI * 2); c.stroke(); c.restore();
    }
    // 레벨 숫자
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '700 46px "Chakra Petch",system-ui'; c.shadowColor = '#4dffd2'; c.shadowBlur = 22;
    c.fillText(String(level || 0), CX, CY - 8); c.shadowBlur = 0;
    c.font = '600 11px "Chakra Petch",system-ui'; c.fillStyle = 'rgba(255,255,255,.45)';
    c.fillText('LEVEL', CX, CY - 42);
    // 진행 점 (지금까지 누른 수)
    var n = seq ? seq.length : 0, dotW = Math.min(9, 150 / Math.max(1, n)), gap = Math.min(7, 60 / Math.max(1, n));
    var totalW = n * dotW + (n - 1) * gap, dx0 = CX - totalW / 2;
    for (var d = 0; d < n; d++) {
      c.beginPath(); c.arc(dx0 + d * (dotW + gap) + dotW / 2, CY + 34, dotW / 2 + 1, 0, 7);
      c.fillStyle = d < step ? COLS[seq[d] % 6] : 'rgba(255,255,255,.16)'; c.fill();
    }
    // 상태 글자
    c.font = '600 15px "Pretendard Variable",system-ui';
    c.fillStyle = mode === 'input' ? '#4dffd2' : 'rgba(255,255,255,.55)';
    c.fillText(mode === 'show' ? '잘 보세요' : mode === 'input' ? '따라 누르세요' : mode === 'wait' ? '좋아요!' : '', CX, CY + 62);
    // 하트
    if (!land) {
      c.font = '600 15px "Pretendard Variable",system-ui';
      if (diff === 1) { c.fillStyle = 'rgba(255,209,102,.85)'; c.fillText('스피드 · 실수 없이', CX, CY + R1 + 42); }
      else if (chances > 0) { c.fillStyle = '#ffd166'; c.fillText('♥'.repeat(chances) + ' 한 번 더 봐줌', CX, CY + R1 + 42); }
      else { c.fillStyle = 'rgba(255,255,255,.32)'; c.fillText('♡ 이제 실수하면 끝', CX, CY + R1 + 42); }
      if (perfect >= 3) { c.fillStyle = '#ffd166'; c.font = '700 14px "Chakra Petch",system-ui'; c.fillText('PERFECT ×' + perfect, CX, CY + R1 + 66); }
    }
    fx.draw(c); c.restore(); fx.drawFlash(c, W, H);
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

  S = new A.Shell({ id: 'sequence', W: W, H: H, land: [720, 720], onResize: geo, reset: reset, update: update, idle: function (dt) { fx.update(dt); }, render: render,
    keydown: function (e) { if (/^[1-6]$/.test(e.key) && !e.repeat) press(+e.key - 1); } });
  landPanel('');
  A.seqState = function () { return { seq: seq, step: step, mode: mode, level: level, score: score, chances: chances, perfect: perfect, state: S.state, diff: diff }; };
})();
