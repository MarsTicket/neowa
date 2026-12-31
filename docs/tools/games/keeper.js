(function () {
  'use strict';
  /* 골키퍼: 장갑을 끌어 날아오는 슛을 막습니다.
     - 예선부터 결승까지 5경기. 한 경기 8슛(결승 10슛). 세 골을 먹으면 끝. 우승한 뒤에는 전설의 경기가 이어집니다.
     - 슛: 보통, 감아차기, 페인트, 대포알(빠름), 로빙(높이 떴다 떨어짐), 황금 공(점수 3배), 연달아 두 개
     - 5번째 연속 선방(그 뒤로는 10번마다)에 6초 동안 거대 장갑, 10번 이어 막으면 실점 1 회복. 전설의 경기는 갈수록 공이 빨라지고 장갑 범위가 좁아짐
     - 3D 그림(골키퍼 눈높이)은 assets/arcade/3d/keeper.js. 3D를 못 쓰면 아래 2D 그림 */
  var A = Arcade, W = 540, H = 960, GX0 = 36, GX1 = 504, GY0 = 262, GY1 = 690, GB = 710, REACH = 76;   // 골대 영역(화면 좌표), GB = 땅
  function geo(sh) {
    var ow = GX1 - GX0, oh = GY1 - GY0, ox = GX0, oy = GY0; W = sh.W; H = sh.H;
    if (sh.land) { GX0 = 90; GX1 = W - 90; GY0 = 170; GY1 = 540; GB = 560; REACH = 92; } else { GX0 = 36; GX1 = 504; GY0 = 262; GY1 = 690; GB = 710; REACH = 76; }
    var mv = function (p, x, y) { p[x] = GX0 + (p[x] - ox) / ow * (GX1 - GX0); p[y] = GY0 + (p[y] - oy) / oh * (GY1 - GY0); };
    if (glove) { mv(glove, 'x', 'y'); drag = null; } (balls || []).forEach(function (b) { mv(b, 'tx', 'ty'); b.fx = GX0 + (b.fx - ox) / ow * (GX1 - GX0); b.sx = W / 2 + b.so; b.sy = H - 60; });
  }
  var fx = new A.FX(), G3 = null, EV = [];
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
  function on3() { return !!(G3 && G3.on); }
  function ev(t, x, y, o) { if (!on3()) return; o = o || {}; o.t = t; o.x = x; o.y = y; if (EV.length < 60) EV.push(o); }

  // 기본 게임과 도전 기록은 섞지 않습니다. 선택은 이 탭 안에서만 유지합니다.
  var challenge = false, trialTitle = '원정 컵', trialKey = 'neowa_keeper_tour_v1';
  function readMedal() { return Math.max(0, Math.min(8, A.getInt(trialKey))); }
  function keepMedal(n) { if (n > readMedal()) A.set(trialKey, n); }
  function installModeMenu() {
    var group = document.querySelector('#ovStart .ov-mode'), desc = document.querySelector('#ovStart .ov-desc'), original = desc.textContent;
    var btns = group.querySelectorAll('[data-mode]');
    var chip = document.querySelector('#ovStart .ov-ctrl span:last-child').lastChild, originalChip = chip.nodeValue;
    var basePlays=S.playsKey;
    function showPlays(active) {
      S.playsKey=active?'neowa_keeper_tour_plays_v1':basePlays;
      document.querySelectorAll('[data-plays]').forEach(function(el) {
        var label=el.parentElement.querySelector('span');if(label)label.textContent=active?'도전 횟수':'플레이 횟수';
        el.textContent=A.fmt(A.getInt(S.playsKey));
      });
    }
    function pick(i) {
      challenge = i === 1; showPlays(challenge); chip.nodeValue = challenge ? '8팀 원정 컵' : originalChip;
      for (var j = 0; j < btns.length; j++) { btns[j].classList.toggle('on', i === j); btns[j].setAttribute('aria-pressed', String(i === j)); }
      desc.textContent = challenge ? '여덟 팀의 전술을 읽어 보세요. 한 경기 세 실점이면 탈락하며 다음 경기에는 실점이 사라집니다' + ' · 이 기기 최고 ' + readMedal() + '판 통과' : original;
      document.body.classList.toggle('localTrial', challenge);
    }
    var recordLabels = document.querySelectorAll('[data-best]'); for (var j=0; j<recordLabels.length; j++) recordLabels[j].parentElement.classList.add('classicBest');
    var css = document.createElement('style'); css.textContent = 'body.localTrial #rk,body.localTrial .classicBest,body.localTrial .ov-share,body.localTrial .ov-share-toast{display:none!important}'; document.head.appendChild(css);
    for (var i = 0; i < btns.length; i++) (function (n) { btns[n].addEventListener('click', function (e) { e.stopPropagation(); pick(n); }); })(i);
    // 재도전과 별개로 메뉴로 돌아갈 수 있습니다. 링크이므로 터치·Enter 모두 동일합니다.
    var back = document.createElement('a'); back.className='btn btn-g'; back.href='./'; back.textContent='모드 선택'; var box=document.querySelector('#ovOver .ov-col'); box.insertBefore(back,box.querySelector('.ov-next'));
    pick(0);
  }

  // [원정 팀, 슛 수, 슛 선택 순서, 안내, 두 공 간격을 둘 차례(0=없음)]
  var teams=[
    ['동네 클럽',5,['normal','normal','lob'],'높이 뜨는 공을 기다리세요',0],
    ['언덕 유스',6,['lob','normal','lob'],'높은 쪽과 낮은 쪽을 번갈아 지켜요',0],
    ['해안 클럽',7,['curve','normal','curve'],'휘어 들어오는 공을 끝까지 보세요',0],
    ['가면 클럽',7,['normal','fake','lob','fake'],'첫 방향에 속지 마세요',0],
    ['번개 유스',8,['power','lob','normal'],'빠른 공 다음 느린 공을 기다리세요',0],
    ['쌍둥이 팀',8,['normal','curve','normal','lob'],'한 번 막고 두 번째 공을 찾아요',3],
    ['고개 대표',9,['fake','power','lob','curve'],'속임수와 높낮이를 읽어요',4],
    ['도시 올스타',10,['curve','power','fake','lob','normal'],'두 공과 변칙 슛이 번갈아 와요',3]
  ];
  function team(){return teams[Math.min(teams.length-1,Math.max(0,round||0))];}
  function finishTour(win){
    var cleared=round+(win?1:0);keepMedal(cleared);
    S.gameOver(score,[['이번 점수',A.fmt(score)+'점'],['통과',cleared+'/8'],['선방',saves+'번'],['기기 최고',readMedal()+'/8']],{win:win,noRecord:true,kick:trialTitle,title:win?'원정 우승':'원정 종료'});
  }
  var glove, balls, saves, goals, streak, bestStreak = 0, score, waitT, dyingT, keys = {}, drag = null, kicks, round, left, big, conc, winT, perfN;
  var ROUND = ['조별 예선', '16강', '8강', '준결승', '결승'], KIND = { curve: '감아차기', fake: '페인트', power: '대포알', lob: '로빙', gold: '황금 공' };
  function shotsIn(r) { if(challenge)return teams[Math.min(7,r)][1]; return r === 4 ? 10 : 8; }
  function roundName(r) { if(challenge)return teams[Math.min(7,r)][0]; return r < 5 ? ROUND[r] : '전설의 경기 ' + (r - 4); }
  function reset() {  glove = { x: W / 2, y: (GY0 + GY1) / 2, vx: 0, vy: 0 }; balls = []; saves = 0; goals = 0; streak = 0; bestStreak = 0; score = 0; waitT = 1.6; dyingT = 0; kicks = 0; keys = {}; drag = null; round = 0; left = shotsIn(0); big = 0; conc = 0; winT = 0; perfN = 0; EV.length = 0; ev('reset', 0, 0); fx.clear(); if(challenge)S.banner('1/8 '+team()[0],team()[3]); hud(); }
  function reach() { return REACH - Math.min(18, Math.max(0, round - 4) * 3) + (big > 0 ? 38 : 0); }
  function kick(delay) {
    kicks++; left--; var lv = Math.min(1, kicks / 44), r = Math.random(), kind = 'normal';
    if (kicks > 3) { if (r < 0.10 + lv * 0.10) kind = 'curve'; else if (r < 0.14 + lv * 0.26) kind = 'fake'; else if (r < 0.18 + lv * 0.42) kind = 'power'; else if (r < 0.28 + lv * 0.44) kind = 'lob'; }
    if(challenge){ var plan=team()[2];kind=plan[(team()[1]-left-1)%plan.length]; }
    var gold = kicks > 4 && Math.random() < 0.09, tx = A.rand(GX0 + 34, GX1 - 34), ty = A.rand(GY0 + 34, GY1 - 24), leg = Math.min(1, Math.max(0, kicks - 42) / 60), dur = A.rand(1.3, 1.6) - lv * 0.55 - leg * 0.2;
    if(challenge){dur=1.48-0.06*round; if(round===1 && kind==='normal')ty=GY1-58;}
    if (kind === 'power') dur *= 0.74; if (kind === 'lob') { dur *= 1.28; ty = A.rand(GY0 + 34, GY0 + (GY1 - GY0) * 0.6); }
    var so = A.rand(-60, 60), b = { so: so, sx: W / 2 + so, sy: H - 60, tx: tx, ty: ty, t: 0, dur: Math.max(0.5 - leg * 0.12, dur), curve: kind === 'curve' ? A.rand(110, 180) * (Math.random() < 0.5 ? -1 : 1) : 0, fake: kind === 'fake', fx: tx, kind: kind, gold: gold, wind: 0.5 + (delay || 0), spin: Math.random() * 6 };
    if (kind === 'fake') { b.fx = A.clamp(tx + (tx > W / 2 ? -1 : 1) * A.rand(150, 260), GX0 + 30, GX1 - 30); }
    balls.push(b); if (!delay) ev('run', b.so, 0, { kind: kind, gold: gold });
  }
  function pos(b, k) {
    // 페인트 슛: 35% 지점부터 진짜 방향으로 꺾임
    var tx = b.fake ? A.lerp(b.fx, b.tx, Math.max(0, (k - 0.35) / 0.65)) : b.tx;
    var x = A.lerp(b.sx, tx, k) + Math.sin(k * Math.PI) * b.curve, y = A.lerp(b.sy, b.ty, k) - Math.sin(k * Math.PI) * (b.kind === 'lob' ? 300 : 120);
    return { x: x, y: y, s: A.lerp(1.8, 0.75, k) };
  }
  function pan(x) { return A.clamp(x / W * 2 - 1, -1, 1); }
  function arrive(b) {
    var p = pos(b, 1), gd = Math.hypot(p.x - glove.x, p.y - glove.y), R = reach();
    if (gd < R) {
      saves++; streak++; bestStreak = Math.max(bestStreak, streak);
      var m = Math.min(5, 1 + Math.floor(streak / 3)), perf = gd < R * 0.42, pts = 10 * m + (perf ? 10 : 0) + (b.kind === 'power' ? 10 : 0); if (b.gold) pts *= 3; if (perf) perfN++;
      score += pts; ev('save', p.x, p.y, { perf: perf, gold: b.gold, kind: b.kind, dx: p.x - glove.x, dy: p.y - glove.y });
      fx.text(p.x, p.y - 64, (b.gold ? '황금 선방 ' : perf ? '완벽 캐치 ' : '선방 ') + '+' + pts, b.gold || perf ? '#ffe066' : '#ffffff', b.gold ? 34 : perf ? 30 : 26); if (m > 1) fx.text(p.x, p.y - 98, '×' + m, '#ffb84a', 24);
      if (!on3()) { fx.burst(p.x, p.y, '#ffd9a0', 24, 320, 0.5, 3.5); fx.ring(p.x, p.y, '#ffffff', 100, 0.4); }
      A.sfx(perf ? 'puck' : 'bounce', perf ? 0.8 : 1.3, pan(p.x)); A.sfx(perf || b.gold ? 'gold' : 'coin', 1 + Math.min(streak, 12) * 0.04, pan(p.x)); if (streak >= 3) A.sfx('combo', 1 + Math.min(streak, 12) * 0.05); fx.shake(perf ? 9 : 5, 0.18); A.vibrate(perf ? [25, 20, 25] : 25); if (perf || b.gold) S.slow(0.32, 0.14);
      if (streak % 10 === 5) { big = 6; S.banner('거대 장갑!', '6초 동안 더 넓게 막아요'); A.sfx('power'); ev('big', glove.x, glove.y); }
      if (streak % 10 === 0 && goals > 0) { goals--; fx.text(W / 2, GY0 - 40, '실점 1 회복!', '#a8ffb0', 28); A.sfx('level'); }
    } else {
      goals++; conc++; streak = 0; big = 0; fx.flashIt('#ff3344', 0.28); fx.shake(16, 0.4); A.sfx('hurt', 1, pan(p.x)); A.vibrate(140); if (goals === 2) A.sfx('warn'); ev('goal', p.x, p.y, { gold: b.gold });
      fx.text(W / 2, GY0 + 60, gd < R + 26 ? '아깝다!' : '실점', '#ffb0a8', 40); if (!on3()) fx.burst(p.x, p.y, '#ffffff', 20, 260, 0.5, 3);
      if (goals >= 3) { dyingT = 1.5; balls = []; ev('lose', 0, 0); }
    }
    hud();
  }
  function nextRound() {
    if(challenge){keepMedal(round+1);if(round===7){finishTour(true);return;}
      var shut=conc===0;round++;score+=shut?100:50;goals=0;conc=0;streak=0;big=0;left=shotsIn(round);winT=1.7;waitT=2.1;
      S.banner((round+1)+'/8 '+team()[0],team()[3]);A.sfx('level');ev('clear',W/2,GY0);hud();return;
    }
    var clean = conc === 0, bonus = 60 * (round + 1) + (clean ? 40 : 0); score += bonus; A.sfx('win'); winT = round === 4 ? 3.2 : 2.2;
    fx.text(W / 2, (GY0 + GY1) / 2, '+' + bonus + (clean ? ' 무실점' : ''), '#ffe066', 34); S.banner(round === 4 ? '우승!' : roundName(round) + ' 통과', round === 4 ? '이제 전설의 경기가 시작됩니다' : '다음은 ' + roundName(round + 1));
    ev(round === 4 ? 'champ' : 'clear', W / 2, GY0); round++; left = shotsIn(round); conc = 0; waitT = winT + 0.4; hud();
  }
  function update(dt) {
    fx.update(dt); var ox = glove.x, oy = glove.y, i;
    var kx = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0), ky = (keys.ArrowDown || keys.s ? 1 : 0) - (keys.ArrowUp || keys.w ? 1 : 0), sp = (GX1 - GX0) * 2;
    clampG(glove.x + kx * sp * dt, glove.y + ky * sp * dt);
    glove.vx += ((glove.x - (glove.px == null ? ox : glove.px)) / Math.max(dt, 0.001) - glove.vx) * Math.min(1, dt * 14); glove.vy += ((glove.y - (glove.py == null ? oy : glove.py)) / Math.max(dt, 0.001) - glove.vy) * Math.min(1, dt * 14); glove.px = glove.x; glove.py = glove.y;
    if (big > 0) big = Math.max(0, big - dt); if (winT > 0) winT -= dt;
    if (dyingT > 0) { dyingT -= dt; if (dyingT <= 0 && challenge) finishTour(false); else if (dyingT <= 0) S.gameOver(score, [['오른 곳', roundName(round)], ['선방', saves + '번'], ['최다 연속', String(bestStreak)]], { kick: '경기 종료' }); return; }
    if (!balls.length) { if (left <= 0) { nextRound(); return; } waitT -= dt; if (waitT <= 0) { kick(0); if(challenge){var pace=team()[4];if(pace && left>0 && (team()[1]-left)%pace===0)kick(0.95);}else if (round >= 1 && left > 0 && Math.random() < 0.12 + round * 0.06) kick(0.62 - Math.min(0.2, round * 0.04)); waitT = A.rand(0.45, 0.8); } return; }
    for (i = balls.length - 1; i >= 0; i--) {
      var b = balls[i]; if (b.wind > 0) { b.wind -= dt; if (b.wind <= 0) { A.sfx('puck', b.kind === 'power' ? 0.45 : 0.7); if (b.kind === 'power') A.sfx('boom', 1.3); ev('kick', b.so, 0, { kind: b.kind }); if (KIND[b.kind] || b.gold) fx.text(W / 2, GY0 - 34, b.gold ? KIND.gold : KIND[b.kind], b.gold ? '#ffe066' : '#ffffff', 26); } continue; }
      b.t += dt / b.dur; if (b.t >= 1) { balls.splice(i, 1); arrive(b); if (dyingT > 0) return; }
    }
  }
  function clampG(x, y) { glove.x = A.clamp(x, GX0 + 20, GX1 - 20); glove.y = A.clamp(y, GY0 + 20, GY1 - 4); }
  /* 그림: 밤 경기장(관중석·조명탑), 잔디, 입체 골대와 그물, 골키퍼 장갑, 축구공 */
  function BG() { return A.sprite('kpbg' + W, W, H, function (x) {
    var g = x.createLinearGradient(0, 0, 0, 300); g.addColorStop(0, '#02060e'); g.addColorStop(1, '#0a1a2e'); x.fillStyle = g; x.fillRect(0, 0, W, 300);
    // 관중석 + 관중(색 점)
    for (var r = 0; r < 9; r++) { var y = 60 + r * 22; x.fillStyle = r % 2 ? '#101826' : '#0c1420'; x.fillRect(0, y, W, 22); for (var k = 0; k < 60; k++) { if (Math.random() < 0.2) continue; x.fillStyle = ['#ff4d6d', '#5ee7ff', '#ffd166', '#ffffff', '#7dff9b', '#b48cff'][Math.floor(Math.random() * 6)]; x.globalAlpha = 0.25 + r * 0.05; x.beginPath(); x.arc(k * 9 + 4 + (r % 2) * 4, y + 10, 3.2, 0, 7); x.fill(); } x.globalAlpha = 1; }
    x.fillStyle = '#1a2a40'; x.fillRect(0, 258, W, 12); x.fillStyle = '#ff4d6d'; x.fillRect(0, 262, W, 3);
    // 광고판
    for (var b = 0; b < 6; b++) { x.fillStyle = b % 2 ? '#14304a' : '#2a1640'; x.fillRect(b * 90, 220, 88, 34); x.fillStyle = b % 2 ? 'rgba(94,231,255,.6)' : 'rgba(255,209,102,.6)'; x.font = '700 13px system-ui'; x.textAlign = 'center'; x.fillText('NEOWA', b * 90 + 44, 242); }
    // 조명 빛
    [[60, 20], [W - 60, 20]].forEach(function (l) { var lg = x.createRadialGradient(l[0], l[1], 0, l[0], l[1], 200); lg.addColorStop(0, 'rgba(230,245,255,.55)'); lg.addColorStop(1, 'rgba(230,245,255,0)'); x.fillStyle = lg; x.fillRect(l[0] - 200, 0, 400, 260); x.fillStyle = '#fff'; for (var q = 0; q < 4; q++) x.fillRect(l[0] - 22 + q * 12, l[1] - 6, 9, 9); });
    // 잔디
    var gg = x.createLinearGradient(0, 270, 0, H); gg.addColorStop(0, '#0b3a1f'); gg.addColorStop(1, '#13702f'); x.fillStyle = gg; x.fillRect(0, 270, W, H - 270);
    for (var i = 0; i < 12; i++) { var y0 = 270 + Math.pow(i / 12, 1.4) * 690, y1 = 270 + Math.pow((i + 1) / 12, 1.4) * 690; x.fillStyle = i % 2 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.06)'; x.fillRect(0, y0, W, y1 - y0); }
    for (i = 0; i < 900; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(120,220,120,.12)' : 'rgba(0,40,10,.2)'; x.fillRect(Math.random() * W, 270 + Math.random() * 690, 1, 3); }
    // 골 에어리어·페널티 박스 선(원근)
    x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 3;
    x.beginPath(); x.moveTo(-40, GB); x.lineTo(W + 40, GB); x.stroke();
    x.beginPath(); x.moveTo(-10, GB); x.lineTo(-60, GB + 90); x.lineTo(W + 60, GB + 90); x.lineTo(W + 10, GB); x.stroke();
    x.lineWidth = 4; x.beginPath(); x.moveTo(-100, GB); x.lineTo(-240, H); x.moveTo(W + 100, GB); x.lineTo(W + 240, H); x.stroke();
    x.beginPath(); x.ellipse(W / 2, H, 130, 50, 0, Math.PI, 0); x.stroke();
    x.fillStyle = '#fff'; x.beginPath(); x.ellipse(W / 2, H - 70, 6, 3, 0, 0, 7); x.fill();
  }); }
  function NET() { return A.sprite('kpnet' + W, GX1 - GX0 + 40, GY1 - GY0 + 60, function (x) {
    var w = GX1 - GX0, h = GY1 - GY0 + 20, d = 26; x.translate(20, 20);
    x.fillStyle = 'rgba(0,10,4,.45)'; x.fillRect(d, d * 0.6, w - d * 2, h - d * 0.6);
    x.strokeStyle = 'rgba(255,255,255,.22)'; x.lineWidth = 1;
    for (var xx = 0; xx <= w; xx += 18) { var bx = d + (w - 2 * d) * xx / w; x.beginPath(); x.moveTo(xx, 0); x.lineTo(bx, d * 0.6); x.lineTo(bx, h); x.stroke(); }
    for (var yy = d * 0.6; yy <= h; yy += 18) { x.beginPath(); x.moveTo(d, yy); x.lineTo(w - d, yy); x.stroke(); var f = (yy - d * 0.6) / h; x.beginPath(); x.moveTo(0, yy * 0.95); x.lineTo(d, yy); x.moveTo(w, yy * 0.95); x.lineTo(w - d, yy); x.stroke(); }
    for (xx = 0; xx <= d; xx += 9) { x.beginPath(); x.moveTo(xx, 0); x.lineTo(xx, h); x.moveTo(w - xx, 0); x.lineTo(w - xx, h); x.stroke(); }
  }); }
  function POST() { return A.sprite('kppost' + W, GX1 - GX0 + 30, GY1 - GY0 + 40, function (x) {
    x.translate(15, 15); var w = GX1 - GX0, h = GY1 - GY0 + 20;
    x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 12; x.beginPath(); x.moveTo(3, h + 3); x.lineTo(3, 3); x.lineTo(w + 3, 3); x.lineTo(w + 3, h + 3); x.stroke();
    var g = x.createLinearGradient(-5, 0, 5, 0); g.addColorStop(0, '#c8ccd8'); g.addColorStop(0.5, '#ffffff'); g.addColorStop(1, '#a8acb8');
    x.strokeStyle = '#eef0f8'; x.lineWidth = 10; x.beginPath(); x.moveTo(0, h); x.lineTo(0, 0); x.lineTo(w, 0); x.lineTo(w, h); x.stroke();
    x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 3; x.beginPath(); x.moveTo(-2, h); x.lineTo(-2, -2); x.lineTo(w - 2, -2); x.stroke();
  }); }
  var GLOVE = A.sprite('kpglove', 56, 76, function (x) {
    x.translate(28, 40);
    var g = x.createLinearGradient(-20, -30, 20, 30); g.addColorStop(0, '#ffd9a0'); g.addColorStop(0.5, '#ff9a3c'); g.addColorStop(1, '#c4521a');
    x.fillStyle = g;
    for (var f = 0; f < 4; f++) { A.rr(x, -19 + f * 9.5, -34 + Math.abs(f - 1.5) * 3, 9, 30, 4.5); x.fill(); }
    A.rr(x, -20, -12, 40, 36, 12); x.fill();
    x.save(); x.translate(-20, 4); x.rotate(-0.7); A.rr(x, -5, -16, 10, 22, 5); x.fill(); x.restore();
    x.fillStyle = '#23355e'; A.rr(x, -18, 22, 36, 12, 4); x.fill();
    x.fillStyle = '#ffffff'; x.fillRect(-18, 26, 36, 3);
    x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.ellipse(-6, -2, 9, 5, -0.4, 0, 7); x.fill();
  });
  var BALL = A.sprite('kpball', 60, 60, function (x) {
    x.translate(30, 30); var R = 26;
    var g = x.createRadialGradient(-9, -10, 2, 0, 0, R); g.addColorStop(0, '#ffffff'); g.addColorStop(0.7, '#e4e6ee'); g.addColorStop(1, '#9aa0b0');
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, R, 0, 7); x.fill();
    x.save(); x.beginPath(); x.arc(0, 0, R, 0, 7); x.clip();
    function pent(cx, cy, r) { x.beginPath(); for (var k = 0; k < 5; k++) { var a = -Math.PI / 2 + k * Math.PI * 2 / 5; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.closePath(); x.fill(); }
    x.fillStyle = '#1a1c24'; pent(0, 0, 8); for (var k = 0; k < 5; k++) { var a = -Math.PI / 2 + k * Math.PI * 2 / 5; pent(Math.cos(a) * 22, Math.sin(a) * 22, 7.5); }
    x.strokeStyle = 'rgba(30,30,40,.4)'; x.lineWidth = 1; for (k = 0; k < 5; k++) { a = -Math.PI / 2 + k * Math.PI * 2 / 5; x.beginPath(); x.moveTo(Math.cos(a) * 8, Math.sin(a) * 8); x.lineTo(Math.cos(a) * 15, Math.sin(a) * 15); x.stroke(); }
    var sh = x.createRadialGradient(-8, -10, 0, 0, 0, R); sh.addColorStop(0, 'rgba(255,255,255,.35)'); sh.addColorStop(0.5, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,30,.35)'); x.fillStyle = sh; x.fillRect(-R, -R, R * 2, R * 2);
    x.restore();
  });
  function render2D(c) {
    var o = fx.offset(), t = S.time;
    c.save(); c.translate(o[0], o[1]); c.drawImage(BG(), -10, -10, W + 20, H + 20); c.drawImage(NET(), GX0 - 20, GY0 - 20); c.drawImage(POST(), GX0 - 15, GY0 - 15);
    (balls || []).forEach(function (b) { if (b.wind <= 0) mark(c, b, function (x, y) { return { x: x, y: y }; }); });
    var gl = glove || { x: W / 2 + Math.sin(t * 2) * 120, y: (GY0 + GY1) / 2 }, gs = glove ? reach() / 76 : 1;
    [-1, 1].forEach(function (s) { c.save(); c.translate(gl.x + s * 28 * gs, gl.y - 2); c.scale(s * gs, gs); c.rotate(-0.08); c.drawImage(GLOVE, -28, -40, 56, 76); c.restore(); });
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.beginPath(); c.arc(gl.x, gl.y, glove ? reach() : 76, 0, 7); c.stroke();
    (balls || []).forEach(function (b) { var p = pos(b, Math.min(1, b.t)); A.draw(c, BALL, p.x, p.y, p.s, b.wind > 0 ? 0 : t * 10); if (b.gold) { c.strokeStyle = '#ffd23f'; c.lineWidth = 5; c.beginPath(); c.arc(p.x, p.y, 26 * p.s, 0, 7); c.stroke(); } if (b.kind === 'power') { c.strokeStyle = '#ff7a3c'; c.lineWidth = 4; c.beginPath(); c.arc(p.x, p.y, 31 * p.s, 0, 7); c.stroke(); } });
    fx.draw(c); c.restore(); fx.drawFlash(c, W, H);
  }
  /* 공이 올 자리: 줄어드는 고리. 3D 위에도 그림 */
  function mark(c, b, at) {
    var x = b.fake && b.t < 0.35 ? b.fx : b.fake ? A.lerp(b.fx, b.tx, Math.min(1, (b.t - 0.35) / 0.25)) : b.tx, p = at(x, b.ty), k = Math.min(1, b.t), col = b.gold ? '255,214,64' : b.kind === 'power' ? '255,120,60' : '255,255,255';
    c.save(); c.globalAlpha = Math.min(1, b.t * 6); c.lineWidth = 7; c.strokeStyle = 'rgba(20,30,40,.28)'; c.beginPath(); c.arc(p.x, p.y, 28 + (1 - k) * 74, 0, 7); c.stroke(); c.lineWidth = 4; c.strokeStyle = 'rgba(' + col + ',.95)'; c.stroke(); c.lineWidth = 3; c.beginPath(); c.arc(p.x, p.y, 28, 0, 7); c.strokeStyle = 'rgba(' + col + ',.6)'; c.stroke(); c.fillStyle = 'rgba(' + col + ',.16)'; c.fill(); c.restore();
  }
  function drawOver(c, t) {
    if (S.state !== 'playing' && S.state !== 'paused') return;
    var i, id = function (x, y) { return { x: x, y: y }; }; if (on3()) balls.forEach(function (b) { if (b.wind <= 0) mark(c, b, id); });
    // 경기 진행: 남은 슛
    var n = shotsIn(round), y = H - 30, w = Math.min(26, 300 / n); c.save(); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = 'rgba(12,24,36,.55)'; A.rr(c, W / 2 - (w * n / 2 + 74), y - 19, w * n + 148, 38, 19); c.fill(); c.fillStyle = '#fff'; c.font = '700 15px "Pretendard Variable",system-ui'; c.textAlign = 'left'; c.fillText(roundName(round), W / 2 - (w * n / 2 + 58), y + 1);
    var x0 = W / 2 - (w * n / 2) + 40; for (i = 0; i < n; i++) { c.fillStyle = i < n - left ? '#ffd166' : 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(x0 + i * w, y, 5.5, 0, 7); c.fill(); } c.restore();
    if (big > 0) { c.fillStyle = 'rgba(12,24,36,.5)'; A.rr(c, W / 2 - 80, y - 40, 160, 9, 4.5); c.fill(); c.fillStyle = '#ffb84a'; A.rr(c, W / 2 - 79, y - 39, Math.max(6, 158 * big / 6), 7, 3.5); c.fill(); }
    if (S.state === 'playing' && saves === 0 && goals === 0 && kicks <= 2) {
      var tx = document.body.classList.contains('touch') ? '화면을 끌어 장갑을 고리 위로' : '마우스나 방향키로 장갑을 고리 위로'; c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 20px "Pretendard Variable",system-ui'; var tw = c.measureText(tx).width, hy = H - 100; c.fillStyle = 'rgba(12,24,36,.7)'; A.rr(c, W / 2 - tw / 2 - 18, hy - 22, tw + 36, 44, 22); c.fill(); c.fillStyle = '#fff'; c.fillText(tx, W / 2, hy); c.restore();
    }
  }
  function render(c) { if (!(G3 && G3.draw(c, fx))) render2D(c); drawOver(c, S.time); }
  function hud() { document.getElementById('hA').textContent = A.fmt(score); document.getElementById('hB').textContent = goals + '/3'; document.getElementById('hC').textContent = streak; document.getElementById('hMult').textContent = streak >= 3 ? '×' + Math.min(5, 1 + Math.floor(streak / 3)) : ''; }
  var stage = document.getElementById('stage');
  stage.addEventListener('pointerdown', function (e) { if (S.state !== 'playing') return; var p = S.toLocal(e); drag = { id: e.pointerId, sx: p.x, sy: p.y, gx: glove.x, gy: glove.y }; if (e.pointerType === 'mouse') clampG(p.x, p.y); try { stage.setPointerCapture(e.pointerId); } catch (er) { } });
  stage.addEventListener('pointermove', function (e) { if (S.state !== 'playing') return; var p = S.toLocal(e);
    if (e.pointerType === 'mouse') { clampG(p.x, p.y); return; }
    if (!drag || drag.id !== e.pointerId) return; clampG(drag.gx + (p.x - drag.sx) * 1.5, drag.gy + (p.y - drag.sy) * 1.5);
    // 끝에 닿은 만큼은 기준을 옮겨, 되돌릴 때 바로 움직이게
    drag.gx = glove.x - (p.x - drag.sx) * 1.5; drag.gy = glove.y - (p.y - drag.sy) * 1.5; });
  stage.addEventListener('pointerup', function () { drag = null; }); stage.addEventListener('pointercancel', function () { drag = null; });
  window.addEventListener('blur', function () { keys = {}; drag = null; });
  function nk(e) { return e.key.length === 1 ? e.key.toLowerCase() : e.key; }
  var S = new A.Shell({ id: 'keeper', W: W, H: H, land: [900, 720], onResize: geo, reset: reset, update: update, idle: function (dt) { fx.update(dt); }, render: render,
    keydown: function (e) { keys[nk(e)] = true; }, keyup: function (e) { keys[nk(e)] = false; } });
  installModeMenu();
  /* 가로 화면: 점수판을 오른쪽 패널로 */
  (function () {
    var hd = document.querySelector('.g-hud'); if (!hd || !S.panelSlot) return; hd.setAttribute('data-land-hide', '');
    var lbs = hd.querySelectorAll('.h-lb'), ids = ['hA', 'hB', 'hC'], html = '<div class="g-card gp-stats">'; for (var i = 0; i < 3; i++) html += '<div><span>' + lbs[i].textContent + '</span><b id="p' + ids[i] + '"></b></div>'; S.panelSlot.innerHTML = html + '</div>';
    ids.forEach(function (id) { var s = document.getElementById(id), d = document.getElementById('p' + id); if (!s || !d) return; function cp() { d.textContent = s.textContent; } cp(); new MutationObserver(cp).observe(s, { childList: true, characterData: true, subtree: true }); });
  })();
  /* 3D 장면 켜기 */
  function js(u, f) { var s = document.createElement('script'); s.src = u; s.onload = f; document.head.appendChild(s); }
  js('../assets/arcade/g3d.js?v=1', function () { js('../assets/arcade/3d/kit.js?v=1', function () {
    var st = {}, idle = { x: 0, y: 0, vx: 0, vy: 0 };
    G3 = A.G3D.boot('keeper', function () {
      idle.x = W / 2 + Math.sin(S.time * 1.4) * W * 0.2; idle.y = (GY0 + GY1) / 2 + Math.cos(S.time * 1.1) * 60;
      st.ev = EV; st.state = S.state; st.GX0 = GX0; st.GX1 = GX1; st.GY0 = GY0; st.GY1 = GY1; st.GB = GB; st.W = W; st.H = H; st.glove = S.state === 'ready' || !glove ? idle : glove; st.big = big > 0; st.gs = glove ? reach() / 76 : 1; st.balls = balls || []; st.round = round || 0; st.name = roundName(round || 0); st.score = score || 0; st.goals = goals || 0; st.streak = streak || 0; st.dying = dyingT > 0;
      return st;
    }, { ver: 1, pr: 1.75, soft: true });
  }); });
})();
