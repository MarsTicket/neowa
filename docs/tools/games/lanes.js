(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960, LX = [150, 270, 390], PY = 780;
  var fx = new A.FX();
  // 3D 그래픽(assets/arcade/3d/lanes.js). 못 쓰는 기기에서는 아래 2D 그림 그대로
  var G3 = { draw: function () { return false; } };
  A.load3D = A.load3D || function (id, get, done) { var s = document.createElement('script'); s.src = '../assets/arcade/g3d.js?v=1'; s.onload = function () { done(A.G3D.boot(id, get)); }; document.head.appendChild(s); };
  A.load3D('lanes', function () { return { lane: lane, px: px, cars: cars, coins: coins, items: items, speed: speed, dying: dyingT, boost: boostT, shield: shield, inv: invT }; }, function (h) { G3 = h; });
  var lane, px, cars, coins, items, speed, dist, score, coinN, nearN, spawnT, dyingT, road, prevFree, leftAt, clock, chain, lastNear, nextKm, nitro, boostT, shield, invT, combo, comboT, gate, kmh;
  var TRAFFIC = 0.6;   // 차들은 모두 내 속도의 60%로 다가옴 → 줄끼리 겹쳐 벽이 되는 일이 없음
  var CARC = ['#5ee7ff', '#b48cff', '#7dff9b', '#ffe066', '#ff9ecf'];
  var NITRO_MAX = 100, BOOST_T = 3.6, SHIELD_MAX = 2;

  /* ---------- 그림(스프라이트는 한 번만 그려 캐시) ---------- */
  function carSprite(col, me) {
    return A.sprite('ln' + col + (me ? 'm' : ''), 84, 144, function (x) {
      x.translate(42, 72);
      x.fillStyle = 'rgba(0,0,0,.5)'; A.rr(x, -27, -54, 54, 114, 20); x.fill();
      x.save(); x.shadowColor = col; x.shadowBlur = 18;
      var g = x.createLinearGradient(-26, 0, 26, 0);
      g.addColorStop(0, A.hexA(col, .7)); g.addColorStop(.5, col); g.addColorStop(1, A.hexA(col, .7));
      x.fillStyle = g; A.rr(x, -24, -54, 48, 110, 16); x.fill(); x.restore();
      // 유리·지붕
      x.fillStyle = 'rgba(6,10,20,.86)'; A.rr(x, -17, -34, 34, 30, 8); x.fill();
      x.fillStyle = 'rgba(140,220,255,.25)'; A.rr(x, -15, -32, 30, 12, 6); x.fill();
      x.fillStyle = 'rgba(6,10,20,.7)'; A.rr(x, -16, 16, 32, 22, 7); x.fill();
      // 앞 헤드라이트 / 뒤 미등
      x.fillStyle = 'rgba(255,246,214,.95)'; A.rr(x, -19, -53, 12, 5, 2); x.fill(); A.rr(x, 7, -53, 12, 5, 2); x.fill();
      x.fillStyle = me ? '#ffd166' : '#ff2d55'; A.rr(x, -20, 49, 13, 5, 2); x.fill(); A.rr(x, 7, 49, 13, 5, 2); x.fill();
      x.fillStyle = 'rgba(255,255,255,.2)'; x.fillRect(-24, -8, 3, 58); x.fillRect(21, -8, 3, 58);
      if (me) { x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(-5, -50, 10, 96); }
    });
  }
  function nitroSprite() {
    return A.sprite('lnNitro', 46, 62, function (x) {
      x.translate(23, 31); x.save(); x.shadowColor = '#5ee7ff'; x.shadowBlur = 16;
      x.fillStyle = '#0c2438'; A.rr(x, -13, -24, 26, 48, 9); x.fill();
      x.strokeStyle = '#5ee7ff'; x.lineWidth = 2.6; A.rr(x, -13, -24, 26, 48, 9); x.stroke(); x.restore();
      // 번개
      x.fillStyle = '#aef6ff';
      x.beginPath(); x.moveTo(2, -17); x.lineTo(-8, 2); x.lineTo(-1, 2); x.lineTo(-4, 18); x.lineTo(8, -3); x.lineTo(1, -3); x.closePath(); x.fill();
      x.fillStyle = 'rgba(94,231,255,.35)'; x.fillRect(-13, -6, 26, 3);
    });
  }
  function shieldSprite() {
    return A.sprite('lnShield', 52, 52, function (x) {
      x.translate(26, 26); x.save(); x.shadowColor = '#7dffcb'; x.shadowBlur = 16;
      x.beginPath(); for (var i = 0; i < 6; i++) { var a = -Math.PI / 2 + i / 6 * Math.PI * 2; var px = Math.cos(a) * 16, py = Math.sin(a) * 16; i ? x.lineTo(px, py) : x.moveTo(px, py); } x.closePath();
      x.fillStyle = 'rgba(10,40,34,.9)'; x.fill(); x.strokeStyle = '#7dffcb'; x.lineWidth = 2.6; x.stroke(); x.restore();
      x.strokeStyle = 'rgba(125,255,203,.6)'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 8, 0, 7); x.stroke();
    });
  }

  /* ---------- 화면 아래 니트로 게이지·방패 (3D 그림에서도 보이게 HTML 로) ---------- */
  var gWrap, gBar, gShield = [], gHot;
  (function () {
    var stage = document.getElementById('stage'); if (!stage) return;
    var st = document.createElement('style');
    st.textContent = '.ln-hud2{position:absolute;left:14px;right:14px;bottom:16px;pointer-events:none;z-index:3}' +
      '.ln-nit{display:flex;align-items:center;gap:9px;padding:6px 12px;border-radius:999px;background:rgba(6,10,22,.62);border:1px solid rgba(255,122,69,.38)}' +
      '.ln-nit span.ln-lb{font-family:"Chakra Petch",system-ui,sans-serif;font-size:10px;letter-spacing:2px;font-weight:700;color:#ffb08a;white-space:nowrap}' +
      '.ln-nit i.ln-bar{flex:1;height:7px;border-radius:9px;background:rgba(255,255,255,.13);overflow:hidden;display:block;min-width:40px}' +
      '.ln-nit i.ln-bar b{display:block;height:100%;width:0;border-radius:9px;background:linear-gradient(90deg,#5ee7ff,#ff7a45);box-shadow:0 0 10px rgba(255,122,69,.8);transition:width .1s linear}' +
      '.ln-hud2.hot .ln-nit{border-color:#ffd166;box-shadow:0 0 18px rgba(255,209,102,.5)}' +
      '.ln-hud2.hot .ln-nit span.ln-lb{color:#ffd166}' +
      '.ln-shl{display:flex;gap:4px}' +
      '.ln-shl i{width:16px;height:16px;background:#7dffcb;opacity:.18;display:block;clip-path:polygon(50% 0,93% 25%,93% 75%,50% 100%,7% 75%,7% 25%);transition:opacity .2s}' +
      '.ln-shl i.on{opacity:1;filter:drop-shadow(0 0 6px rgba(125,255,203,.95))}';
    document.head.appendChild(st);
    gWrap = document.createElement('div'); gWrap.className = 'ln-hud2';
    gWrap.innerHTML = '<div class="ln-nit"><span class="ln-shl"><i></i><i></i></span><span class="ln-lb">NITRO</span><i class="ln-bar"><b></b></i></div>';
    stage.appendChild(gWrap);
    gBar = gWrap.querySelector('.ln-bar b'); gShield = gWrap.querySelectorAll('.ln-shl i');
  })();

  function move(d) {
    if (S.state !== 'playing' || dyingT > 0) return;
    var n = A.clamp(lane + d, 0, 2);
    if (n !== lane) {
      leftAt[lane] = clock; lane = n;
      A.sfx('whoosh', 1.3, A.clamp(LX[lane] / W * 2 - 1, -1, 1));
      for (var i = 0; i < 3; i++) fx.spark(px + A.rand(-16, 16), PY + 46, '#ff7a45', 0, 220, 0.22, 2);
    }
  }
  function reset() {
    lane = 1; px = LX[1]; cars = []; coins = []; items = []; speed = 420; dist = 0; score = 0; coinN = 0; nearN = 0;
    spawnT = 160; dyingT = 0; road = 0; prevFree = [0, 1, 2]; leftAt = [-9, -9, -9]; clock = 0; chain = 0; lastNear = -9; nextKm = 10;
    nitro = 0; boostT = 0; shield = 0; invT = 0; combo = 0; comboT = 0; gate = 0; kmh = 0; fx.clear(); hud();
  }
  function spawn() {
    var lv = Math.min(1, dist / 30000), free = [0, 1, 2], i;
    if (Math.random() < 0.25 + lv * 0.35) {
      // 두 차선 막기: 남는 한 칸은 바로 앞 줄의 빈 차선 어디서든 한 칸 안에 있어야 함 (항상 피할 길 보장)
      var ok = free.filter(function (f) { return prevFree.every(function (p) { return Math.abs(p - f) <= 1; }); });
      free = [A.pick(ok.length ? ok : [1])];
    } else free.splice(A.irand(0, 2), 1);
    for (i = 0; i < 3; i++) if (free.indexOf(i) < 0) cars.push({ l: i, y: -90, c: A.pick(CARC), near: false, big: Math.random() < 0.22 });
    prevFree = free;
    var r = Math.random();
    if (r < 0.14) {           // 니트로 통
      items.push({ l: A.pick(free), y: -180, k: 'n' });
    } else if (r < 0.22) {    // 방패
      items.push({ l: A.pick(free), y: -180, k: 's' });
    } else if (r < 0.78) {    // 코인 줄
      var cl = A.pick(free); for (var j = 0; j < 4; j++) coins.push({ l: cl, y: -150 - j * 60, ph: j * 0.7 });
    }
    spawnT = A.lerp(430, 300, lv) * A.rand(0.95, 1.25);   // 다음 줄까지 거리(px)
  }
  function mult() { return 1 + Math.min(4, Math.floor(combo / 4)); }
  function boost() {
    if (boostT > 0 || S.state !== 'playing' || dyingT > 0) return;
    boostT = BOOST_T; nitro = 0;
    fx.flashIt('#7ad7ff', 0.45); fx.shake(8, 0.3);
    A.sfx('power'); A.sfx('whoosh', 0.7); A.vibrate(40);
    S.banner('NITRO', '돌파! 차를 부수고 달려요');
    hud();
  }
  function blast(c) {
    fx.burst(LX[c.l], c.y, c.c, 34, 480, 0.7, 4); fx.burst(LX[c.l], c.y, '#fff', 10, 260, 0.4, 2.4);
    A.sfx('boom', 1.1); A.vibrate(60);
  }
  function crash() {
    if (dyingT > 0 || invT > 0) return;
    dyingT = 1.35;
    fx.burst(px, PY, '#ff7a45', 54, 470, 0.9, 4); fx.burst(px, PY, '#fff', 16, 300, 0.5, 2.4);
    fx.shake(15, 0.55); fx.flashIt('#ff2244', 0.6); A.sfx('bigboom'); A.vibrate(220);
  }
  function update(dt) {
    fx.update(dt);
    px = A.lerp(px, LX[lane], Math.min(1, dt * 18));
    if (dyingT > 0) {
      dyingT -= dt;
      if (dyingT <= 0) S.gameOver(Math.floor(score), [['거리', (dist / 1000).toFixed(1) + 'km'], ['최고 속도', kmh + 'km/h'], ['코인', String(coinN)], ['니어미스', String(nearN)]]);
      return;
    }
    clock += dt;
    if (boostT > 0) boostT -= dt;
    if (invT > 0) invT -= dt;
    if (comboT > 0) { comboT -= dt; if (comboT <= 0) { combo = 0; hud(); } }
    var boosting = boostT > 0;
    speed = Math.min(1320, 420 + dist / 62);
    var spd = speed * (boosting ? 1.5 : 1);
    kmh = Math.round(spd / 5);
    dist += spd * dt; road = (road + spd * dt) % 80; gate = (gate + spd * dt) % 720;
    var rel = spd * TRAFFIC * dt;
    spawnT -= rel; if (spawnT <= 0) spawn();
    if (dist / 1000 >= nextKm) { S.banner(nextKm + ' km', 'SPEED UP'); A.sfx('level'); nextKm += 10; }
    var i;
    for (i = cars.length - 1; i >= 0; i--) {
      var c = cars[i], py0 = c.y; c.y += rel;
      if (Math.abs(c.y - PY) < (c.big ? 108 : 100) && Math.abs(LX[c.l] - px) < 52) {
        if (boosting || invT > 0) { if (boosting) { score += 150; fx.text(LX[c.l], c.y - 40, '+150', '#ffd166', 22); } blast(c); cars.splice(i, 1); continue; }
        if (shield > 0) {
          shield--; invT = 1.7; blast(c); cars.splice(i, 1);
          fx.ring(px, PY, '#7dffcb', 150, 0.6); fx.flashIt('#7dffcb', 0.35); fx.shake(9, 0.3);
          fx.text(px, PY - 90, '방패가 막았다!', '#7dffcb', 22); A.sfx('steel'); hud(); continue;
        }
        crash();
      }
      // 아슬아슬: 그 차 차선에 있다가 0.6초 안에 옆으로 피했을 때만 (가만히 있어도 받던 점수 막음). 4초 안에 이어지면 배율 ↑
      if (!c.near && py0 < PY && c.y >= PY && dyingT <= 0 && c.l !== lane && Math.abs(c.l - lane) === 1 && clock - leftAt[c.l] < 0.6) {
        c.near = true; nearN++; chain = clock - lastNear < 4 ? Math.min(5, chain + 1) : 1; lastNear = clock;
        var pts = 30 * chain; score += pts;
        fx.text(LX[lane], PY - 80, (chain > 1 ? '아슬아슬 ×' + chain + ' +' : '아슬아슬 +') + pts, '#ff9ecf', 18 + chain * 2);
        A.sfx('whoosh', 1.6, A.clamp(LX[c.l] / W * 2 - 1, -1, 1)); A.sfx('tick', 1 + chain * 0.1);
      }
      if (c.y > H + 120) cars.splice(i, 1);
    }
    for (i = coins.length - 1; i >= 0; i--) {
      var o = coins[i]; o.y += rel; o.ph += dt * 5;
      if (o.l === lane && Math.abs(o.y - PY) < 62) {
        coins.splice(i, 1); coinN++; combo++; comboT = 3.2;
        var m = mult(), gp = 50 * m; score += gp;
        fx.burst(LX[o.l], o.y, '#ffd166', 10, 190, 0.35, 2.5);
        if (m > 1) fx.text(LX[o.l], o.y - 26, '+' + gp + ' ×' + m, '#ffd166', 20);
        A.sfx('coin', 1 + Math.min(7, (combo % 9)) * 0.045 + (m - 1) * 0.06, A.clamp(LX[o.l] / W * 2 - 1, -1, 1));
        hud();
      } else if (o.y > H + 40) coins.splice(i, 1);
    }
    for (i = items.length - 1; i >= 0; i--) {
      var it = items[i]; it.y += rel;
      if (it.l === lane && Math.abs(it.y - PY) < 70) {
        if (it.k === 'n') {
          nitro = Math.min(NITRO_MAX, nitro + 45); A.sfx('charge', 1.2);
          fx.burst(LX[it.l], it.y, '#5ee7ff', 16, 220, 0.45, 3);
          fx.text(LX[it.l], it.y - 30, '니트로 +45', '#5ee7ff', 20);
          if (nitro >= NITRO_MAX) boost();
        } else {
          if (shield < SHIELD_MAX) { shield++; fx.text(LX[it.l], it.y - 30, '방패 +1', '#7dffcb', 20); }
          else score += 200;
          A.sfx('gold'); fx.burst(LX[it.l], it.y, '#7dffcb', 16, 220, 0.45, 3); fx.ring(LX[it.l], it.y, '#7dffcb', 70, 0.4);
        }
        items.splice(i, 1); hud();
      } else if (it.y > H + 60) items.splice(i, 1);
    }
    // 점수(거리) — 니트로 중에는 2배
    score += spd * dt / (boosting ? 20 : 40);
    if (Math.random() < 0.7) fx.spark(px + A.rand(-16, 16), PY + 54, boosting ? '#7ad7ff' : '#ff7a45', 0, spd * 0.34, 0.22, boosting ? 3 : 2);
    hud();
  }

  /* ---------- 2D 그림(3D를 못 쓰는 기기) ---------- */
  function hash(i) { var s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  function render(c) {
    if (G3.draw(c, fx)) return;
    var o = fx.offset(), t = S.time, boosting = boostT > 0;
    c.save(); c.translate(o[0], o[1]);
    var bg = c.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#07020f'); bg.addColorStop(0.3, '#150826'); bg.addColorStop(0.75, '#1c0b24'); bg.addColorStop(1, '#0d0512');
    c.fillStyle = bg; c.fillRect(-24, -24, W + 48, H + 48);
    // 지평선 노을
    c.save(); c.globalCompositeOperation = 'lighter';
    var hg = c.createRadialGradient(270, 40, 0, 270, 40, 420);
    hg.addColorStop(0, 'rgba(255,122,69,.34)'); hg.addColorStop(0.4, 'rgba(255,45,149,.13)'); hg.addColorStop(1, 'rgba(255,45,149,0)');
    c.fillStyle = hg; c.fillRect(-20, -20, W + 40, 380); c.restore();

    // 도로 밖 네온 격자
    var off = road != null ? road : (t * 300) % 80;
    c.strokeStyle = 'rgba(255,61,160,.16)'; c.lineWidth = 1.5;
    for (var gx = 0; gx <= W; gx += 60) { c.beginPath(); c.moveTo(gx, 0); c.lineTo(gx, H); c.stroke(); }
    for (var gy = -80 + (off * 1.2) % 80; gy < H; gy += 80) { c.beginPath(); c.moveTo(0, gy); c.lineTo(W, gy); c.stroke(); }

    // 도로
    var rg = c.createLinearGradient(88, 0, 452, 0);
    rg.addColorStop(0, '#170d24'); rg.addColorStop(0.5, '#241533'); rg.addColorStop(1, '#170d24');
    c.fillStyle = rg; c.fillRect(88, 0, 364, H);
    // 노면 스미어
    for (var k = 0; k < 26; k++) {
      var yy = (hash(k) * H + off * (1 + hash(k + 40) * 2)) % H;
      c.fillStyle = 'rgba(255,255,255,' + (0.02 + hash(k + 9) * 0.04) + ')';
      c.fillRect(96 + hash(k + 3) * 344, yy, 2, 16 + hash(k + 7) * 30);
    }
    // 가장자리 네온
    c.save(); c.shadowColor = '#ff7a45'; c.shadowBlur = 18;
    c.fillStyle = '#ff7a45'; c.fillRect(86, 0, 4, H); c.fillRect(450, 0, 4, H); c.restore();
    c.fillStyle = 'rgba(255,122,69,.16)'; c.fillRect(74, 0, 12, H); c.fillRect(454, 0, 12, H);
    // 차선 점선
    for (var y = -80 + off; y < H; y += 80) {
      var fade = 0.18 + 0.42 * A.clamp(y / H, 0, 1);
      c.fillStyle = 'rgba(255,255,255,' + fade + ')'; c.fillRect(208, y, 4, 42); c.fillRect(328, y, 4, 42);
    }
    // 사이드 램프
    for (y = -120 + (off * 1.5) % 120; y < H; y += 120) {
      c.fillStyle = 'rgba(255,122,69,.55)'; c.fillRect(44, y, 6, 28); c.fillRect(494, y, 6, 28);
      c.fillStyle = 'rgba(255,200,150,.18)'; c.fillRect(38, y - 6, 18, 40); c.fillRect(488, y - 6, 18, 40);
    }
    // 차선 화살표(진행 방향) — 속도감
    c.fillStyle = 'rgba(255,255,255,.09)';
    for (var a3 = 0; a3 < 3; a3++) {
      for (var yy2 = -160 + (off * 2 + a3 * 120) % 480; yy2 < H; yy2 += 480) {
        var ax = LX[a3];
        c.beginPath(); c.moveTo(ax - 16, yy2); c.lineTo(ax, yy2 + 20); c.lineTo(ax + 16, yy2); c.lineTo(ax + 16, yy2 + 8); c.lineTo(ax, yy2 + 28); c.lineTo(ax - 16, yy2 + 8); c.closePath(); c.fill();
      }
    }
    // 스피드 게이트(지나가는 네온 아치) — 양쪽 기둥과 아래 화살표
    for (var g = 0; g < 3; g++) {
      var gyy = ((gate + g * 240) % 720) - 80;
      var ga = 0.62 - gyy / H * 0.3;
      c.save(); c.globalCompositeOperation = 'lighter';
      c.strokeStyle = 'rgba(255,122,69,' + ga + ')'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(88, gyy); c.lineTo(452, gyy); c.stroke();
      c.strokeStyle = 'rgba(255,209,102,' + (ga * 0.55) + ')'; c.lineWidth = 9;
      c.beginPath(); c.moveTo(88, gyy); c.lineTo(452, gyy); c.stroke();
      c.fillStyle = 'rgba(255,122,69,' + (ga * 0.9) + ')';
      c.fillRect(70, gyy - 22, 5, 44); c.fillRect(466, gyy - 22, 5, 44);
      c.fillStyle = 'rgba(255,209,102,' + (ga * 0.7) + ')';
      for (var ch3 = 0; ch3 < 3; ch3++) {
        var cx3 = LX[ch3], cy3 = gyy + 10;
        c.beginPath(); c.moveTo(cx3 - 13, cy3); c.lineTo(cx3, cy3 + 12); c.lineTo(cx3 + 13, cy3); c.lineTo(cx3 + 13, cy3 + 6); c.lineTo(cx3, cy3 + 18); c.lineTo(cx3 - 13, cy3 + 6); c.closePath(); c.fill();
      }
      c.restore();
    }
    // 코인
    c.save(); c.globalCompositeOperation = 'lighter';
    (coins || []).forEach(function (cn) {
      var w = Math.abs(Math.cos(cn.ph || 0)) * 6 + 3;
      A.draw(c, A.glowDot('#ffd166', 7), LX[cn.l], cn.y, 1);
      c.fillStyle = '#ffe9a8'; c.beginPath(); c.ellipse(LX[cn.l], cn.y, w, 8, 0, 0, 7); c.fill();
      c.fillStyle = '#ffb703'; c.beginPath(); c.ellipse(LX[cn.l], cn.y, w * 0.55, 4.6, 0, 0, 7); c.fill();
    });
    c.restore();
    // 아이템
    (items || []).forEach(function (it) {
      var bob = Math.sin(t * 4 + it.y * 0.02) * 3;
      if (it.k === 'n') A.draw(c, nitroSprite(), LX[it.l], it.y + bob, 1);
      else A.draw(c, shieldSprite(), LX[it.l], it.y + bob, 1);
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5;
      A.draw(c, A.glowDot(it.k === 'n' ? '#5ee7ff' : '#7dffcb', 24), LX[it.l], it.y + bob, 1); c.restore();
    });
    // 다른 차 (같은 방향으로 느리게 → 우리가 추월, 뒤미등이 보임)
    (cars || []).forEach(function (cr) {
      A.draw(c, carSprite(cr.c), LX[cr.l], cr.y, cr.big ? 1.08 : 1);
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.7;
      A.draw(c, A.glowDot('#ff2d55', 5), LX[cr.l] - 14, cr.y + (cr.big ? 54 : 50), 1);
      A.draw(c, A.glowDot('#ff2d55', 5), LX[cr.l] + 14, cr.y + (cr.big ? 54 : 50), 1); c.restore();
    });
    // 내 차
    if (!cars || dyingT <= 0) {
      var tilt = (LX[lane] - px) * -0.004;
      if (shield > 0) {
        c.save(); c.translate(px, PY); c.rotate(t * 0.6);
        c.strokeStyle = 'rgba(125,255,203,' + (0.5 + Math.sin(t * 6) * 0.18) + ')'; c.lineWidth = 2.4;
        c.beginPath(); for (var s = 0; s < 6; s++) { var a2 = s / 6 * Math.PI * 2, r2 = 62; s ? c.lineTo(Math.cos(a2) * r2, Math.sin(a2) * r2) : c.moveTo(r2, 0); } c.closePath(); c.stroke(); c.restore();
      }
      if (boostT > 0) {
        c.save(); c.globalCompositeOperation = 'lighter';
        var fl = 0.6 + Math.sin(t * 40) * 0.2;
        A.draw(c, A.glowDot('#7ad7ff', 26), px, PY + 70, 1.3 * fl);
        A.draw(c, A.glowDot('#ffffff', 10), px, PY + 62, 1.1 * fl);
        c.restore();
      }
      A.draw(c, carSprite('#ff9a45', true), px, PY, 1.1, tilt);
      if (invT > 0 && Math.floor(t * 14) % 2 === 0) { c.save(); c.globalAlpha = 0.5; c.fillStyle = '#fff'; c.beginPath(); c.arc(px, PY, 56, 0, 7); c.fill(); c.restore(); }
    }
    // 니트로 중 스피드 라인
    if (boosting) {
      c.save(); c.globalCompositeOperation = 'lighter';
      for (var i2 = 0; i2 < 16; i2++) {
        var lx = hash(i2 * 3 + Math.floor(t * 2)) * W, ly = (hash(i2 + Math.floor(t * 30)) * H);
        c.fillStyle = 'rgba(160,235,255,' + (0.08 + hash(i2) * 0.2) + ')'; c.fillRect(lx, ly, 2, 60 + hash(i2 + 5) * 120);
      }
      c.restore();
    }
    fx.draw(c); c.restore(); fx.drawFlash(c, W, H);
  }

  /* ---------- HUD ---------- */
  var last = '', gLast = '';
  function hud() {
    var k = Math.floor(score) + '|' + Math.floor(speed / 10) + '|' + coinN + '|' + combo + '|' + Math.floor(boostT * 10) + '|' + shield + '|' + Math.floor(nitro);
    if (k !== last) {
      last = k;
      var a = document.getElementById('hA'), b = document.getElementById('hB'), cc = document.getElementById('hC'), mm = document.getElementById('hMult');
      if (a) a.textContent = A.fmt(score);
      if (b) b.textContent = Math.round(speed / 5);
      if (cc) cc.textContent = coinN;
      if (mm) mm.textContent = boostT > 0 ? 'NITRO 돌파!' : mult() > 1 ? '콤보 ×' + mult() : (chain > 1 && clock - lastNear < 4 ? '아슬아슬 ×' + chain : '');
      if (gBar) gBar.style.width = Math.round(nitro) + '%';
      for (var i = 0; i < gShield.length; i++) gShield[i].className = i < shield ? 'on' : '';
      if (gWrap) gWrap.className = 'ln-hud2' + (boostT > 0 ? ' hot' : '') + (nitro >= 60 && boostT <= 0 ? ' near' : '');
    }
  }

  /* ---------- 조작: 스와이프·탭·키 ---------- */
  var stage = document.getElementById('stage'), sw = null;
  stage.addEventListener('pointerdown', function (e) {
    if (S.state !== 'playing') return;
    var p = S.toLocal(e); sw = { x: e.clientX, y: e.clientY, done: false, lx: p.x };
  });
  stage.addEventListener('pointermove', function (e) {
    if (!sw || sw.done) return;
    var dx = e.clientX - sw.x;
    if (Math.abs(dx) > 18) { move(dx > 0 ? 1 : -1); sw.done = true; sw.x = e.clientX; sw.done2 = true; }
  });
  stage.addEventListener('pointerup', function () {
    if (sw && !sw.done) move(sw.lx < W / 2 ? -1 : 1);
    sw = null;
  });
  // 스와이프를 이어서 하면 한 번 더 차선을 바꿀 수 있게 (연속 스와이프)
  stage.addEventListener('pointermove', function (e) {
    if (!sw || !sw.done2) return;
    var dx = e.clientX - sw.x;
    if (Math.abs(dx) > 60) { move(dx > 0 ? 1 : -1); sw.x = e.clientX; }
  });

  var S = new A.Shell({ id: 'lanes', W: W, H: H, reset: reset, update: update, idle: function (dt) { fx.update(dt); road = ((road || 0) + 200 * dt) % 80; gate = ((gate || 0) + 160 * dt) % 720; },
    render: render,
    keydown: function (e) {
      var k = e.key;
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') move(-1);
      if (k === 'ArrowRight' || k === 'd' || k === 'D') move(1);
      if ((k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') && nitro >= NITRO_MAX) boost();
    } });
  // 점검 스크립트가 상태를 읽을 수 있게 (읽기 전용)
  A.lanesState = function () { return { lane: lane, px: px, cars: cars, coins: coins, items: items, speed: speed, nitro: nitro, boost: boostT, shield: shield, score: score, dying: dyingT, state: S.state }; };
  hud();
})();
