(function () {
  'use strict';
  /* 바람 궁수: 끌어서 당기고 놓아서 쏘기. 화살 10발, 정중앙이면 한 발 더.
     - 쏠 때마다 과녁이 바뀜: 바위 기둥 위 과녁, 열기구에 매달려 오르내리는 과녁
     - 길목 풍선(+5), 도는 바람개비(막음), 3연속 명중이면 불화살(점수 2배), 5발마다 하늘이 바뀜
     - 3D 그림은 assets/arcade/3d/archery.js. 3D를 못 쓰면 아래 2D 그림 */
  var A = Arcade, W = 540, H = 960, BX = 70, BY = 764, G = 520, GY = 760, TX = [330, 490], TYR = [260, 640], FLAGY = 150;
  // 활을 든 손 위치(궁수 그림의 주먹) — 활 그림·시위·화살이 모두 이 점을 중심으로 그려집니다
  var BOWX = 41, BOWY = 96, NOCK = 61;   // 활 중심 오프셋, 시위에 걸린 화살 끝 거리
  var STG = ['아침 언덕', '한낮의 언덕', '노을 언덕', '달밤 언덕'];
  // 가로 화면은 840x720 넓은 사거리: 땅·궁수·과녁 범위를 다시 잡고, 진행 중인 과녁·화살은 비율대로 옮김
  function geo(sh) {
    landStats(sh); if (sh.W === W && sh.H === H) return;
    var nGY = sh.land ? 600 : 760, sx = sh.W / W, sy = nGY / GY;
    W = sh.W; H = sh.H; GY = nGY; BY = GY + 4;
    if (sh.land) { TX = [480, 780]; TYR = [150, 480]; FLAGY = 40; } else { TX = [330, 490]; TYR = [260, 640]; FLAGY = 150; }
    if (target) { target.x *= sx; target.y *= sy; target.base *= sy; }
    if (mill) { mill.x *= sx; mill.y *= sy; }
    pops.forEach(function (b) { b.x *= sx; b.y *= sy; });
    if (arrow) { arrow.x *= sx; arrow.y *= sy; if (arrow.dy != null) arrow.dy *= sy; }
    pulling = null;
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
  var arrows, score, streak, wind, target, arrow, aim, pulling, dyingT, results, nextT, extra, stageN = 0, keysAim = { a: -0.5, p: 0.6 }, pops = [], mill = null, recoil = 0;
  // 별자리 릴레이에서는 점수가 아닌 별자리 완성을 기록합니다. 기본 게임과 저장 키가 다릅니다.
  var relay = false, leg = 0, marks = 0, chain = 0, cleared = 0, relayKey = 'neowa_archery_constellations_v1';
  var LEGS = [
    {n:'새벽별', label:'명중', kind:'count', min:1, need:2, shots:5, size:64, motion:0},
    {n:'쌍둥이별', label:'연속 명중', kind:'chain', min:1, need:2, shots:6, size:61, motion:0},
    {n:'떠돌이별', label:'이동 과녁 명중', kind:'count', min:1, need:3, shots:6, size:59, motion:1},
    {n:'푸른 왕관', label:'5점 이상', kind:'count', min:5, need:2, shots:6, size:58, motion:0},
    {n:'천칭자리', label:'연속 명중', kind:'chain', min:1, need:3, shots:7, size:56, motion:2},
    {n:'북극성', label:'이동 과녁 5점 이상', kind:'count', min:5, need:3, shots:8, size:55, motion:1}
  ];
  function relayGoal() { return LEGS[leg].label + ' ' + marks + '/' + LEGS[leg].need; }
  function relayStart() { var l=LEGS[leg]; marks=chain=streak=0; arrows=l.shots; stageN=leg%4; S.banner((leg+1)+'/6 · '+l.n, '화살 '+l.shots+' · '+l.label+' '+l.need+'회'); ev('stage',0,0); }
  function relayTarget() {
    var l=LEGS[leg], k=l.shots-arrows, mobile=S.W<=S.H, seq=[0,2,1,3,2,0,3,1], i=seq[(k+leg)%seq.length],
      fly=l.motion===1 || (l.motion===2 && k%2===1), x=TX[0]+(TX[1]-TX[0])*([.25,.62,.42,.78][i]),
      y=TYR[0]+(TYR[1]-TYR[0])*([.74,.6,.81,.48][i]);
    target={x:x,y:y,base:y,r:l.size,vy:fly?((k%2?1:-1)*(28+5*leg)):0,lo:y-(mobile?44:34),hi:y+(mobile?44:34),kind:fly?'fly':'rock',born:0,hit:0,id:results.length};
    wind=leg===0?0:(k%2?1:-1)*Math.min(5,.65+leg*.6); pops=[];mill=null;
    ev('next',x,y);
  }
  function relayAdvance() {
    if(marks>=LEGS[leg].need) {
      cleared=leg+1; if(cleared>A.getInt(relayKey)) A.set(relayKey,cleared);syncPrivateRecords();
      if(cleared===LEGS.length){dyingT=.65;ev('end',0,0);return;}
      leg++; relayStart(); A.sfx('level');
    } else if(!arrows){dyingT=.65;ev('end',0,0);return;}
    newTarget();
  }
  function relayResult() {
    var won=cleared===LEGS.length;
    S.gameOver(0,[['완성',cleared+'/6'],['마지막 별자리',LEGS[leg].n],['이 기기 최고',A.getInt(relayKey)+'/6']],{win:won,noRecord:true,title:won?'별자리 완성!':'릴레이 종료',kick:'별자리 릴레이'});
  }
  function groundY(x) { return GY + Math.sin(x * 0.02) * 14; }
  // 과녁 움직임 (tg.vy가 있으면 오르내림)
  function moveT(tg, dt) { if (!tg.vy) return; tg.y += tg.vy * dt; if (tg.y > tg.hi) { tg.y = tg.hi; tg.vy = -Math.abs(tg.vy); } if (tg.y < tg.lo) { tg.y = tg.lo; tg.vy = Math.abs(tg.vy); } }
  // 이 각도와 힘으로 쏘면 어떻게 되는지 미리 계산: 길목 풍선 자리와 느린 장면에 씀
  function simulate(a, p, tg, each) {
    var sp = nock(a), v = 520 + p * 900, x = sp[0], y = sp[1], vx = Math.cos(a) * v, vy = Math.sin(a) * v, h = 1 / 120, q = { x: tg.x, y: tg.y, vy: tg.vy, lo: tg.lo, hi: tg.hi, r: tg.r };
    for (var i = 0; i < 480; i++) {
      moveT(q, h); vy += G * h; vx += wind * 22 * h; x += vx * h; y += vy * h; if (each) each(x, y);
      if (Math.abs(x - q.x) < 14 && Math.abs(y - q.y) < q.r) return Math.max(1, 10 - Math.floor(Math.abs(y - q.y) / q.r * 10));
      if (x > W + 40 || (vy > 0 && y > groundY(x) + 6)) return 0;
    }
    return 0;
  }
  function newTarget() {
    if(relay){relayTarget();return;}
    var lv = Math.min(14, results.length), fly = lv >= 3 && (lv % 5 === 4 || Math.random() < 0.38);   // 쏜 화살 수만큼 어려워짐 (보너스 화살로 늘어나도 상한 있음)
    target = { x: A.rand(TX[0], TX[1]), y: A.rand(TYR[0], TYR[1]), r: 54 - lv * 1.1, vy: 0, kind: fly ? 'fly' : 'rock', born: 0, hit: 0, id: results.length };
    if (fly) { target.vy = A.rand(45, 60 + lv * 4) * (Math.random() < 0.5 ? -1 : 1); target.lo = Math.max(TYR[0] - 60, target.y - 120); target.hi = Math.min(GY - 110, target.y + 120); }
    wind = Math.round(A.rand(-1, 1) * (2 + lv * 0.55) * 10) / 10;
    pops = []; mill = null;
    // 과녁에 닿는 길 하나를 찾아 그 길목에 풍선과 바람개비를 놓습니다 (막히지 않게 항상 맞힐 수 있는 길)
    if (lv >= 2) for (var k = 0; k < 90; k++) {
      var a = A.rand(-1.05, -0.1), p = A.rand(0.35, 1), path = [];
      if (simulate(a, p, target, function (x, y) { path.push([x, y]); }) >= 6 && path.length > 30) {
        var near = function (f) { return path[Math.floor(path.length * f)]; };
        if (Math.random() < 0.62) { [0.42, 0.66].forEach(function (f, i) { if (i && Math.random() < 0.45) return; var q = near(f); if (q[1] > 90) pops.push({ x: q[0], y: q[1], r: 21, c: A.irand(0, 3), t: Math.random() * 6, on: true }); }); }
        else if (lv >= 5) { var m = near(0.52); if (m[1] > 150 && target.x - m[0] > 80) mill = { x: m[0], y: Math.min(GY - 130, m[1] + A.rand(-45, 45)), len: 98, a: Math.random() * 6, w: A.rand(0.8, 1.35) * (Math.random() < 0.5 ? -1 : 1) }; }
        break;
      }
    }
    ev('next', target.x, target.y);
  }
  function reset() { arrows = 10; score = 0; streak = 0; arrow = null; pulling = null; dyingT = 0; results = []; aim = null; nextT = 0; extra = 0; stageN = 0; EV.length = 0; ev('reset', 0, 0); if(relay){leg=cleared=0;relayStart();} newTarget(); fx.clear(); hud(); }
  function nock(angle) { return [BX + BOWX + Math.cos(angle) * NOCK, BY - BOWY + Math.sin(angle) * NOCK]; }
  function shoot(angle, power) {
    if (S.state !== 'playing' || arrow || arrows <= 0 || dyingT > 0) return;
    var v = 520 + power * 900, sp = nock(angle);
    arrow = { x: sp[0], y: sp[1], vx: Math.cos(angle) * v, vy: Math.sin(angle) * v, t: 0, stuck: false, pops: 0, fire: streak >= 3, spin: 0, pred: simulate(angle, power, target) };
    arrows--; recoil = 1; A.sfx('whoosh', 1.2); A.sfx('tap', 1.6); if (arrow.fire) A.sfx('charge', 1.3); A.vibrate(12); ev('shoot', sp[0], sp[1], { a: angle, p: power }); tutDone(); hud();
  }
  function pan(x) { return A.clamp(x / W * 2 - 1, -1, 1); }
  function settle(pts, x, y) {
    if (pts > 0) {
      streak++; var f = arrow.fire ? 2 : 1, gain = (pts + arrow.pops * 5) * f; score += gain; target.hit = 1; target.pts = pts;
      fx.text(x - 20, y - 44, (pts === 10 ? '정중앙! ' : '') + '+' + gain, pts >= 9 ? '#ffe066' : '#ffffff', pts === 10 ? 34 : pts >= 7 ? 28 : 24);
      if (f > 1) fx.text(x - 20, y - 78, '불화살 ×2', '#ffb05a', 20); else if (arrow.pops) fx.text(x - 20, y - 78, '풍선 통과', '#9fe8ff', 20);
      A.sfx('hit', 0.8, pan(x)); A.sfx(pts >= 9 ? 'gold' : 'coin', 1 + Math.min(streak, 12) * 0.04, pan(x)); if (streak >= 3) A.sfx('combo', 1 + Math.min(streak, 10) * 0.05);
      fx.shake(pts >= 9 ? 10 : 4, 0.2); A.vibrate(pts >= 9 ? [20, 30, 40] : 20); ev('hit', x, y, { pts: pts, fire: arrow.fire });
      if (!on3()) fx.burst(x, y, pts >= 9 ? '#ffd166' : '#e8c890', 20, 260, 0.5, 3);
      if (!relay && pts === 10) { arrows++; extra++; fx.text(x - 20, y - (f > 1 || arrow.pops ? 108 : 80), '화살 +1', '#a8ffb0', 20); A.sfx('power'); S.slow(0.3, 0.12); }
      if (streak === 3) S.banner('불화살!', '빗나갈 때까지 점수 2배');
    } else { if (streak >= 3) S.banner('불이 꺼졌어요', ''); streak = 0; fx.text(x, y - 30, '빗나감', '#ff9a8a', 24); A.sfx('wrong'); }
    if (relay) {
      var l=LEGS[leg]; chain=pts>=l.min?chain+1:0;
      marks=l.kind==='chain'?chain:marks+(pts>=l.min?1:0);
    }
    results.push(pts);
    nextT = pts === 10 ? 1.3 : pts > 0 ? 1.0 : 0.8;   // 잠시 뒤 다음 과녁 (게임 시간 기준이라 일시정지·다시 하기에도 안전)
    hud();
  }
  function endMeta() { var tens = results.filter(function (r) { return r === 10; }).length; return [['정중앙', tens + '발'], ['명중', results.filter(function (r) { return r > 0; }).length + '/' + results.length], vsBest(score)]; }
  function update(dt) {
    fx.update(dt); recoil *= Math.exp(-dt * 9);
    if (dyingT > 0) { dyingT -= dt; if (dyingT <= 0) { if(relay) relayResult(); else S.gameOver(score, endMeta()); return; } }
    if (target.born < 1) target.born = Math.min(1, target.born + dt * 2.6); if (target.hit > 0) target.hit = Math.max(0, target.hit - dt * 1.6);
    if (nextT > 0) { nextT -= dt; if (nextT <= 0) { arrow = null; if(relay){relayAdvance();hud();return;} if (arrows <= 0) { dyingT = 0.6; ev('end', 0, 0); } else { newTarget(); var sn = Math.floor(results.length / 5); if (sn !== stageN) { stageN = sn; S.banner(STG[sn % 4], '바람이 더 세집니다'); A.sfx('level'); ev('stage', 0, 0); } else if (arrows === 1) S.banner('마지막 화살', '정중앙이면 한 발 더!'); } hud(); } }
    moveT(target, dt); if (mill) mill.a += mill.w * dt; pops.forEach(function (b) { b.t += dt; });
    if (keyMode.up) keysAim.a = Math.max(-1.3, keysAim.a - dt * 0.9); if (keyMode.down) keysAim.a = Math.min(0.2, keysAim.a + dt * 0.9);
    if (keyMode.left) keysAim.p = Math.max(0.05, keysAim.p - dt * 0.6); if (keyMode.right) keysAim.p = Math.min(1, keysAim.p + dt * 0.6);
    if (arrow && !arrow.stuck) {
      arrow.t += dt; var steps = 6;
      if (arrow.pred >= 9 && !arrow.slo && target.x - arrow.x < 190) { arrow.slo = true; S.slow(0.28, 0.42); }
      for (var s = 0; s < steps; s++) {
        var h = dt / steps; arrow.vy += G * h; arrow.vx += wind * 22 * h; arrow.x += arrow.vx * h; arrow.y += arrow.vy * h; if (arrow.off) arrow.spin += h * 14;
        if (!arrow.off) {
          for (var k = 0; k < pops.length; k++) { var b = pops[k]; if (b.on && Math.hypot(b.x - arrow.x, b.y - arrow.y) < b.r + 5) { b.on = false; arrow.pops++; A.sfx('pop', 1.1 + k * 0.2, pan(b.x)); A.sfx('coin', 1.2); fx.text(b.x, b.y - 26, '+5', '#ffffff', 22); ev('popb', b.x, b.y, { c: b.c }); if (!on3()) fx.burst(b.x, b.y, '#ffd166', 14, 240, 0.4, 3); } }
          if (mill) for (k = 0; k < 3; k++) { var ba = mill.a + k * 2.0944, ux = Math.cos(ba), uy = Math.sin(ba), dx = arrow.x - mill.x, dy = arrow.y - mill.y, al = dx * ux + dy * uy, pe = Math.abs(dx * uy - dy * ux); if (al > 6 && al < mill.len && pe < 9) { arrow.off = true; arrow.vx *= -0.22; arrow.vy = -160; A.sfx('steel', 0.7, pan(arrow.x)); fx.text(arrow.x, arrow.y - 26, '막힘!', '#ffd0a0', 24); fx.shake(6, 0.2); ev('mill', arrow.x, arrow.y); break; } }
          if (Math.abs(arrow.x - target.x) < 14 && Math.abs(arrow.y - target.y) < target.r) {
            arrow.stuck = true; arrow.dy = arrow.y - target.y; settle(Math.max(1, 10 - Math.floor(Math.abs(arrow.y - target.y) / target.r * 10)), target.x, arrow.y); break;
          }
        }
        if (arrow.vy > 0 && arrow.y > groundY(arrow.x) + 6 && arrow.x < W + 20) { arrow.stuck = true; arrow.y = groundY(arrow.x) + 6; ev('ground', arrow.x, arrow.y); if (!on3()) fx.burst(arrow.x, arrow.y, '#8a6a5a', 8, 120, 0.3, 2); settle(0, A.clamp(arrow.x, 60, W - 60), A.clamp(arrow.y, 160, GY + 40)); break; }
        if (arrow.x > W + 60 || arrow.y > H + 40 || arrow.y < -500) { arrow.stuck = true; arrow.gone = true; settle(0, A.clamp(arrow.x, 60, W - 60), A.clamp(arrow.y, 160, GY + 40)); break; }
      }
      if (!arrow.stuck && !on3()) fx.spark(arrow.x, arrow.y, arrow.fire ? '#ff8a3c' : '#ffd166', 0, 0, 0.25, arrow.fire ? 3 : 1.6);
    }
    if (arrow && arrow.stuck && !arrow.gone && arrow.dy != null) arrow.y = target.y + arrow.dy;
  }
  var keyMode = {};
  function curAim() {
    if (pulling) { var dx = pulling.sx - pulling.x, dy = pulling.sy - pulling.y, len = Math.min(240, Math.hypot(dx, dy)); return { a: A.clamp(Math.atan2(dy, Math.max(1, dx)), -1.45, 0.5), p: len / 240 }; }
    if (aim) return aim;
    return keysAim;
  }
  /* 그림: 노을 산골짜기 배경, 깃발, 짚 과녁과 나무 받침, 두건 쓴 궁수, 깃 달린 화살 */
  // 배경은 땅 높이 760(세로) 기준 그림. 가로 화면(땅 600)은 위로 옮겨 화면 크기별로 따로 그림
  function H0() { return H; }
  function bgSpr() { var dy = GY - 760; return A.art('arbg' + W + 'x' + H, W / H > 1 ? 'art/bg-land.webp' : 'art/bg.webp', W, H, function (x) { x.translate(0, dy); var H = H0() - dy;
    var g = x.createLinearGradient(0, 0, 0, 800); g.addColorStop(0, '#120c34'); g.addColorStop(0.45, '#4a2a6a'); g.addColorStop(0.75, '#d0607a'); g.addColorStop(1, '#ffb070'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (var i = 0; i < 70; i++) { x.globalAlpha = Math.random() * 0.8 * (1 - i / 90); x.fillStyle = '#fff'; x.fillRect(Math.random() * W, Math.random() * 330, 1.3, 1.3); }
    x.globalAlpha = 1;
    var sg = x.createRadialGradient(150, 690, 0, 150, 690, 260); sg.addColorStop(0, 'rgba(255,220,150,.9)'); sg.addColorStop(0.15, 'rgba(255,190,120,.6)'); sg.addColorStop(1, 'rgba(255,150,100,0)'); x.fillStyle = sg; x.fillRect(0, 380, W, 500);
    x.fillStyle = '#fff1c8'; x.beginPath(); x.arc(150, 690, 40, 0, 7); x.fill();
    [['#6a3a6a', 640, 120, 0.011], ['#4a2650', 700, 90, 0.017], ['#2c1838', 745, 50, 0.025]].forEach(function (m, n) {
      x.fillStyle = m[0]; x.beginPath(); x.moveTo(0, H); for (var xx = 0; xx <= W; xx += 10) x.lineTo(xx, m[1] - Math.abs(Math.sin(xx * m[3] + n * 2)) * m[2] - Math.sin(xx * 0.05 + n) * 6); x.lineTo(W, H); x.fill();
      if (n === 2) for (var k = 0; k < 14; k++) { var tx = Math.random() * W, ty = m[1] - Math.abs(Math.sin(tx * m[3] + 4)) * m[2] - Math.sin(tx * 0.05 + 2) * 6 + 4; x.beginPath(); x.moveTo(tx - 9, ty); x.lineTo(tx, ty - 34 - Math.random() * 14); x.lineTo(tx + 9, ty); x.fill(); }
    });
    var gg = x.createLinearGradient(0, 760, 0, H); gg.addColorStop(0, '#22142a'); gg.addColorStop(1, '#0c0610'); x.fillStyle = gg; x.beginPath(); x.moveTo(0, 780); for (var xx2 = 0; xx2 <= W; xx2 += 30) x.lineTo(xx2, 760 + Math.sin(xx2 * 0.02) * 14); x.lineTo(W, H); x.lineTo(0, H); x.fill();
    x.strokeStyle = 'rgba(255,170,120,.35)'; x.lineWidth = 2; x.beginPath(); for (xx2 = 0; xx2 <= W; xx2 += 30) x.lineTo(xx2, 760 + Math.sin(xx2 * 0.02) * 14); x.stroke();
  }); }
  var TGT = A.art('artgt', 'art/target.webp', 40, 104, function (x) { // 옆에서 본 짚 과녁(세로 60 반지름 기준)
    x.translate(0, -8);
    x.translate(20, 60);
    var cols = ['#e8d8b0', '#2a2a2a', '#3ab0e0', '#e83a5a', '#ffcc33'];
    x.fillStyle = '#8a6a3a'; x.beginPath(); x.ellipse(4, 0, 16, 60, 0, 0, 7); x.fill();
    for (var i = 0; i < 5; i++) { x.fillStyle = cols[i]; x.beginPath(); x.ellipse(0, 0, 15 - i * 1.6, 60 * (1 - i * 0.2), 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 1; x.stroke(); }
    x.fillStyle = 'rgba(255,255,255,.3)'; x.beginPath(); x.ellipse(-5, -20, 3, 22, 0, 0, 7); x.fill();
  });
  var ARCHER = A.art('arman', 'art/archer.webp', 80, 120, function (x) {
    x.translate(40, 110);
    x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(0, 0, 26, 6, 0, 0, 7); x.fill();
    x.fillStyle = '#3a2418'; x.fillRect(-10, -40, 8, 40); x.fillRect(3, -40, 8, 40);
    var g = x.createLinearGradient(-16, -90, 16, -40); g.addColorStop(0, '#5ea860'); g.addColorStop(1, '#1f4a28');
    x.fillStyle = g; x.beginPath(); x.moveTo(-16, -38); x.lineTo(-13, -84); x.quadraticCurveTo(0, -94, 13, -84); x.lineTo(16, -38); x.fill();
    x.fillStyle = '#6a4220'; x.fillRect(-15, -50, 30, 5);
    x.fillStyle = '#8a5a2a'; x.save(); x.translate(-12, -80); x.rotate(-0.35); x.fillRect(-4, -26, 8, 34); x.fillStyle = '#e8e0d0'; for (var k = 0; k < 3; k++) x.fillRect(-3 + k * 2.5, -32, 1.5, 8); x.restore();
    x.fillStyle = '#ffd6b0'; x.beginPath(); x.arc(2, -98, 11, 0, 7); x.fill();
    x.fillStyle = '#2e6a34'; x.beginPath(); x.arc(0, -100, 14, Math.PI * 0.9, Math.PI * 2.05); x.lineTo(-14, -84); x.fill();
    x.beginPath(); x.moveTo(-12, -104); x.quadraticCurveTo(-26, -96, -24, -78); x.lineTo(-14, -90); x.fill();
    x.fillStyle = '#1a1010'; x.beginPath(); x.arc(8, -98, 1.6, 0, 7); x.fill();
  });
  /* 그림: 깃 달린 화살 — tip(0,0)이 화살촉, 꼬리는 왼쪽. 그림이 오기 전엔 예전 도형 화살 */
  var ARW = A.art('ararw', 'art/arrow.webp', 74, 14, function (x) {
    x.translate(28, 7);
    x.strokeStyle = '#d8b07a'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(-26, 0); x.lineTo(0, 0); x.stroke();
    x.fillStyle = '#d0d8e8'; x.beginPath(); x.moveTo(5, 0); x.lineTo(-2, -3); x.lineTo(-2, 3); x.fill();
    x.fillStyle = '#ff4d6d'; x.beginPath(); x.moveTo(-17, 0); x.lineTo(-26, -4.4); x.lineTo(-30, -4.4); x.lineTo(-23, 0); x.lineTo(-30, 4.4); x.lineTo(-26, 4.4); x.fill();
  });
  function arrowAt(c, ax, ay, an, sc) {
    c.save(); c.translate(ax, ay); c.rotate(an); c.scale(sc || 1, sc || 1);
    c.drawImage(ARW, -ARW.w, -ARW.h / 2, ARW.w, ARW.h);
    c.restore();
  }
  /* 활: 궁수 주먹(BOWX, BOWY)을 중심으로 회전. 시위는 그림 양 끝(활 끝)을 이어 그림 */
  var BOWW = 104, BOWH = 130, TIPX = -6, TIPY = 65;
  var BOW = A.art('arbow', 'art/bow.webp', BOWW, BOWH, function (x) {
    x.translate(BOWW / 2, BOWH / 2); x.scale(1.2, 1.2);
    x.strokeStyle = '#5a3418'; x.lineWidth = 7; x.beginPath(); x.arc(0, 0, 48, -1.2, 1.2); x.stroke();
    x.strokeStyle = '#c88a4a'; x.lineWidth = 3.5; x.beginPath(); x.arc(0, 0, 48, -1.2, 1.2); x.stroke();
    x.fillStyle = '#2a1810'; x.fillRect(44, -6, 8, 12);
  });
  function render2D(c) {
    var o = fx.offset(), t = S.time;
    c.save(); c.translate(o[0], o[1]);
    c.drawImage(bgSpr(), -10, -10, W + 20, H + 20);
    // 반딧불
    c.save(); c.globalCompositeOperation = 'lighter';
    for (var ff = 0; ff < 8; ff++) { var fxp = (ff * 73 + t * 14 * (ff % 2 ? 1 : -1)) % W, fyp = GY - 60 + Math.sin(t * 1.3 + ff * 2) * 40; if (fxp < 0) fxp += W; c.globalAlpha = 0.4 + Math.sin(t * 3 + ff) * 0.4; A.draw(c, A.glowDot('#ffe08a', 3), fxp, fyp, 0.8); }
    c.restore(); c.globalAlpha = 1;
    // 바람 깃발: 바람 세기만큼 천이 펄럭임
    var wv = wind || 0; c.save(); c.translate(W / 2, FLAGY);
    c.fillStyle = 'rgba(255,255,255,.7)'; c.font = '700 15px "Pretendard Variable",system-ui'; c.textAlign = 'center'; c.fillText('바람 ' + (wv > 0 ? '→ ' : wv < 0 ? '← ' : '') + Math.abs(wv).toFixed(1), 0, -10);
    var pg = c.createLinearGradient(-2, 0, 2, 0); pg.addColorStop(0, '#6a4a2a'); pg.addColorStop(0.45, '#d8b47a'); pg.addColorStop(1, '#4a3018');
    c.fillStyle = pg; c.fillRect(-1.6, 0, 3.2, 56); c.fillStyle = '#3a2410'; c.beginPath(); c.arc(0, 0, 3, 0, 7); c.fill();
    var fl = Math.max(14, Math.abs(wv) * 12), dir = wv < 0 ? -1 : 1;
    var fg = c.createLinearGradient(0, 2, dir * fl, 20); fg.addColorStop(0, '#ff9aa8'); fg.addColorStop(1, '#c8324e');
    c.fillStyle = fg; c.beginPath(); c.moveTo(0, 2);
    for (var q = 0; q <= 6; q++) c.lineTo(dir * fl * q / 6, 2 + Math.sin(t * 8 + q) * (2 + Math.abs(wv)) * q / 6);
    for (q = 6; q >= 0; q--) c.lineTo(dir * fl * q / 6, 20 + Math.sin(t * 8 + q + 0.6) * (2 + Math.abs(wv)) * q / 6 - (wv === 0 ? q * 2 : 0));
    c.fill(); c.restore();
    drawMill(c); drawPops(c, t);
    // 과녁 (나무 받침 두 개 + 그림자 + 그림)
    var tg = target || { x: 420, y: 450, r: 54 };
    c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(tg.x + 6, GY + 14, 30, 5, 0, 0, 7); c.fill();
    // 나무 받침: 과녁 아래에서 땅까지 벌어지는 A자 다리
    var leg = function (x1, x2, w1, w2) {
      var g2 = c.createLinearGradient(x1 - w1 / 2, 0, x1 + w1 / 2, 0); g2.addColorStop(0, '#2e1c0e'); g2.addColorStop(0.35, '#a87c4e'); g2.addColorStop(1, '#241408');
      c.strokeStyle = g2; c.lineCap = 'round'; c.lineWidth = w1;
      c.beginPath(); c.moveTo(x1, tg.y + tg.r - 14); c.lineTo(x2, GY + 20); c.stroke();
      c.strokeStyle = 'rgba(255,214,150,.25)'; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(x1 - w2, tg.y + tg.r - 14); c.lineTo(x2 - w2 * 1.6, GY + 20); c.stroke();
    };
    leg(tg.x - 5, tg.x - 22, 7, 1.8); leg(tg.x + 5, tg.x + 22, 7, 1.8);
    c.strokeStyle = '#6a4a2a'; c.lineWidth = 4; c.beginPath(); c.moveTo(tg.x - 14, tg.y + tg.r + (GY - tg.y - tg.r) * 0.55); c.lineTo(tg.x + 14, tg.y + tg.r + (GY - tg.y - tg.r) * 0.55); c.stroke();
    c.drawImage(TGT, tg.x - 20, tg.y - tg.r, 40, tg.r * 2);
    // 궁수 (발밑 그림자 + 그림)
    c.fillStyle = 'rgba(0,0,0,.26)'; c.beginPath(); c.ellipse(BX + 4, BY + 8, 18, 4, 0, 0, 7); c.fill();
    c.drawImage(ARCHER, BX - 48, BY - 128, 96, 144);
    var am = curAim();
    var pull = (pulling || S.state !== 'playing' ? am.p : 0) * 30;
    c.save(); c.translate(BX + BOWX, BY - BOWY); c.rotate(am.a);
    c.drawImage(BOW, -BOWW / 2, -BOWH / 2, BOWW, BOWH);
    // 시위: 활 끝 두 점을 잇고, 당기면 몸 쪽으로 꺾임
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(255,246,214,.85)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(TIPX, -TIPY); c.lineTo(-pull, 0); c.lineTo(TIPX, TIPY); c.stroke();
    c.strokeStyle = 'rgba(255,206,110,.22)'; c.lineWidth = 3.6; c.stroke();
    if (!arrow) arrowAt(c, NOCK - pull, 0, 0);
    c.restore();
    if (arrow && !arrow.gone) { var an = (arrow.stuck ? (arrow.dy == null ? Math.atan2(arrow.vy, arrow.vx) : 0) : Math.atan2(arrow.vy, arrow.vx)) + arrow.spin; arrowAt(c, arrow.x, arrow.y, an); }
    fx.draw(c); c.restore(); fx.drawFlash(c, W, H);
  }
  function drawMill(c) {
    if (!mill) return; c.save(); c.strokeStyle = '#7a5636'; c.lineWidth = 9; c.beginPath(); c.moveTo(mill.x, mill.y); c.lineTo(mill.x, GY + 10); c.stroke();
    for (var k = 0; k < 3; k++) { c.save(); c.translate(mill.x, mill.y); c.rotate(mill.a + k * 2.0944); c.fillStyle = '#e9dcc4'; c.fillRect(8, -8, mill.len - 8, 16); c.strokeStyle = '#8a5a30'; c.lineWidth = 2; c.strokeRect(8, -8, mill.len - 8, 16); c.restore(); }
    c.fillStyle = '#c8503a'; c.beginPath(); c.arc(mill.x, mill.y, 10, 0, 7); c.fill(); c.restore();
  }
  function drawPops(c, t) { pops.forEach(function (b) { if (!b.on) return; var y = b.y + Math.sin(b.t * 2) * 3; c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(b.x, y + b.r); c.quadraticCurveTo(b.x + 5, y + b.r + 16, b.x, y + b.r + 30); c.stroke(); c.fillStyle = ['#ff6f61', '#5fb8ff', '#ffc93f', '#7ed957'][b.c]; c.beginPath(); c.ellipse(b.x, y, b.r * 0.9, b.r, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(b.x - 7, y - 8, 4, 6, 0.4, 0, 7); c.fill(); }); }
  /* 3D 위에도 그리는 것: 바람, 조준 길, 힘, 안내 */
  function drawOver(c, t) {
    if (S.state !== 'playing' && S.state !== 'paused') return;
    var d3 = on3(), at = function (x, y) { return d3 ? G3.mod.at(x, y) : { x: x, y: y }; }, k, q, wv = wind || 0;
    if (d3) { // 바람 표시 (2D는 깃발 그림이 있음)
      var fy = W > H ? 46 : 112; c.save(); c.translate(W / 2, fy); c.fillStyle = 'rgba(20,34,46,.5)'; A.rr(c, -82, -20, 164, 40, 20); c.fill();
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 17px "Pretendard Variable",system-ui'; c.fillText('바람 ' + Math.abs(wv).toFixed(1), wv ? (wv > 0 ? -18 : 18) : 0, 1);
      if (wv) { var s = wv > 0 ? 1 : -1, n = Math.min(3, 1 + Math.floor(Math.abs(wv) / 2.5)); c.strokeStyle = '#9fe0ff'; c.lineWidth = 4; c.lineCap = c.lineJoin = 'round'; for (k = 0; k < n; k++) { c.globalAlpha = 0.45 + 0.55 * Math.max(0, Math.sin(t * 6 - k)); var ax0 = s * (40 + k * 11); c.beginPath(); c.moveTo(ax0 - s * 4, -8); c.lineTo(ax0 + s * 4, 0); c.lineTo(ax0 - s * 4, 8); c.stroke(); } }
      c.restore();
    }
    if (S.state === 'playing' && !arrow && (pulling || keyMode.any)) {
      var am = curAim(), sp = nock(am.a), v = 520 + am.p * 900, ax = sp[0], ay = sp[1], vx = Math.cos(am.a) * v, vy = Math.sin(am.a) * v, p;
      for (k = 0; k < 9; k++) { for (q = 0; q < 4; q++) { vy += G * 0.01; vx += wv * 22 * 0.01; ax += vx * 0.01; ay += vy * 0.01; } p = at(ax, ay); c.fillStyle = 'rgba(255,255,255,' + (0.95 - k * 0.07) + ')'; c.strokeStyle = 'rgba(30,40,50,.35)'; c.lineWidth = 2; c.beginPath(); c.arc(p.x, p.y, 7 - k * 0.42, 0, 7); c.fill(); c.stroke(); }
      p = at(BX + 6, BY + 26); c.fillStyle = 'rgba(20,34,46,.6)'; A.rr(c, p.x - 46, p.y - 13, 124, 26, 13); c.fill(); c.fillStyle = am.p > 0.85 ? '#ff9a5c' : '#ffd166'; A.rr(c, p.x - 42, p.y - 9, 10 + 106 * am.p, 18, 9); c.fill();
      c.fillStyle = '#fff'; c.font = '700 14px "Pretendard Variable",system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeStyle = 'rgba(40,30,20,.7)'; c.lineWidth = 3; c.strokeText('힘 ' + Math.round(am.p * 100), p.x + 16, p.y + 1); c.fillText('힘 ' + Math.round(am.p * 100), p.x + 16, p.y + 1);
    }
    if (tut && S.state === 'playing' && results && !results.length && !arrow && !pulling && !keyMode.any) tutText(c, isTouch() ? '왼쪽 아래로 끌었다가 놓기' : '왼쪽 아래로 끌었다 놓기', isTouch() ? '많이 끌수록 세게 날아가요' : '또는 ↑↓ 각도 · ←→ 힘 · Space 발사', Math.min(H - 66, H - (H - GY) * 0.42));
  }
  function render(c) { if (!target) return; if (!(G3 && G3.draw(c, fx))) render2D(c); drawOver(c, S.time); }
  function hud() { document.getElementById('hA').textContent = A.fmt(score); document.getElementById('hB').textContent = arrows; document.getElementById('hC').textContent = (wind > 0 ? '→' : wind < 0 ? '←' : '') + Math.abs(wind || 0).toFixed(1); document.getElementById('hMult').textContent = relay ? ((leg+1)+'/6 · '+relayGoal()) : streak >= 3 ? '불화살 ×2' : streak === 2 ? '2연속 명중' : ''; }
  var stage = document.getElementById('stage');
  stage.addEventListener('pointerdown', function (e) { if (S.state !== 'playing' || arrow) return; var p = S.toLocal(e); pulling = { sx: p.x, sy: p.y, x: p.x, y: p.y, id: e.pointerId }; try { stage.setPointerCapture(e.pointerId); } catch (er) {} });
  stage.addEventListener('pointermove', function (e) { if (!pulling || pulling.id !== e.pointerId) return; var p = S.toLocal(e); pulling.x = p.x; pulling.y = p.y; });
  stage.addEventListener('pointerup', function (e) {
    if (!pulling || pulling.id !== e.pointerId) return; var a = curAim(); pulling = null; if (S.state !== 'playing') return;
    if (a.p > 0.08) { aim = { a: a.a, p: a.p }; shoot(a.a, a.p); setTimeout(function () { aim = null; }, 50); } });
  stage.addEventListener('pointercancel', function () { pulling = null; });
  window.addEventListener('blur', function () { keyMode.up = keyMode.down = keyMode.left = keyMode.right = false; });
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
  var tut = A.get('neowa_archery_tut', '') !== '1';
  function tutDone() { if (tut) { tut = false; A.set('neowa_archery_tut', '1'); } }
  function isTouch() { return document.body.classList.contains('touch'); }
  function vsBest(sc) { var b = S.best || 0; return ['최고 대비', !b ? '첫 기록' : sc > b ? '+' + A.fmt(sc - b) + ' 신기록' : '-' + A.fmt(b - sc)]; }
  function tutText(c, a, b, y) {
    c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; var w = Math.max(a.length * 23, b ? b.length * 15 : 0) + 40;
    c.fillStyle = 'rgba(0,0,0,.55)'; A.rr(c, W / 2 - w / 2, y - 30, w, b ? 82 : 60, 16); c.fill();
    c.fillStyle = 'rgba(255,255,255,' + (0.8 + Math.sin(S.time * 5) * 0.2) + ')'; c.font = '800 24px "Pretendard Variable",system-ui'; c.fillText(a, W / 2, y);
    if (b) { c.font = '600 16px "Pretendard Variable",system-ui'; c.fillStyle = 'rgba(255,255,255,.7)'; c.fillText(b, W / 2, y + 30); }
    c.restore();
  }
  var S = new A.Shell({ id: 'archery', W: W, H: H, land: [840, 720], onResize: geo, init: function () { results = []; wind = 2.4; target = { x: 420, y: 470, r: 54, vy: 0, kind: 'rock', born: 1, hit: 0, id: -1 }; }, reset: reset, update: update, idle: function (dt) { fx.update(dt); }, render: render,
    keydown: function (e) { var k = e.key; keyMode.any = true;
      if (k === 'ArrowUp' || k === 'w') keyMode.up = true; if (k === 'ArrowDown' || k === 's') keyMode.down = true;
      if (k === 'ArrowLeft' || k === 'a') keyMode.left = true; if (k === 'ArrowRight' || k === 'd') keyMode.right = true;
      if ((k === ' ' || k === 'Enter') && !e.repeat) shoot(keysAim.a, keysAim.p); },
    keyup: function (e) { var k = e.key; if (k === 'ArrowUp' || k === 'w') keyMode.up = false; if (k === 'ArrowDown' || k === 's') keyMode.down = false; if (k === 'ArrowLeft' || k === 'a') keyMode.left = false; if (k === 'ArrowRight' || k === 'd') keyMode.right = false; } });
  // 공용 최고점수 DOM은 엔진이 시작/종료마다 갱신합니다. 별도 기록은 다른 DOM에 표시합니다.
  function makePrivateRecords() {
    var sheet=document.createElement('style');
    sheet.textContent='.sport-private-best{display:none!important}body.sport-private .sport-private-best{display:flex!important}body.sport-private .sport-classic-best,body.sport-private #ovOver .ov-share,body.sport-private #ovOver #rk{display:none!important}';
    document.head.appendChild(sheet);
    document.querySelectorAll('[data-best]').forEach(function(value){
      var row=value.closest('.g-stat,.ov-best');if(!row)return;
      var copy=row.cloneNode(true),out=copy.querySelector('[data-best]');out.removeAttribute('data-best');
      var title=copy.querySelector('span');if(title)title.textContent='완성한 별자리';else copy.firstChild.nodeValue='완성한 별자리';
      row.classList.add('sport-classic-best');copy.classList.add('sport-private-best');
      row.parentNode.insertBefore(copy,row.nextSibling);
    });syncPrivateRecords();
  }
  function syncPrivateRecords(){document.querySelectorAll('.sport-private-best b').forEach(function(el){el.textContent=A.getInt(relayKey)+'/6';});}
  function installRelayMenu(){
    makePrivateRecords();
    var chip=document.querySelector('#ovStart .ov-ctrl span:last-child').lastChild, oldChip=chip.nodeValue;
    var buttons=document.querySelectorAll('#ovStart [data-mode]'), desc=document.querySelector('#ovStart .ov-desc'), original=desc.textContent;
    function paint(){
      for(var i=0;i<buttons.length;i++){var yes=i===(relay?1:0);buttons[i].classList.toggle('on',yes);buttons[i].setAttribute('aria-pressed',String(yes));}
      desc.textContent=relay?'여섯 별자리마다 다른 목표를 화살이 떨어지기 전에 달성하세요. 별자리 완성 수는 이 기기에만 남아요.':original;
      chip.nodeValue=relay?'6개 별자리 도전':oldChip;document.body.classList.toggle('sport-private',relay);syncPrivateRecords();
      S.playsKey=relay?'neowa_archery_constellations_plays_v1':'neowa_plays_archery';
      document.querySelectorAll('[data-plays]').forEach(function(n){n.textContent=A.fmt(A.getInt(S.playsKey));});
    }
    Array.prototype.forEach.call(buttons,function(b,i){b.addEventListener('click',function(e){e.stopPropagation();relay=i===1;paint();A.sfx('click');});});
    // 3D 장면과 음원을 다시 불러오지 않고 모드 선택 화면만 되돌립니다.
    var back=document.createElement('button');back.type='button';back.className='btn btn-g';back.textContent='모드 선택';
    back.addEventListener('keydown',function(e){if(e.key===' ')e.stopPropagation();});
    back.addEventListener('click',function(e){e.stopPropagation();relay=false;S.setState('ready');document.body.classList.remove('won');var rank=document.getElementById('rk');if(rank)rank.hidden=true;paint();if(!document.body.classList.contains('touch'))document.querySelector('#ovStart .ov-mode .on').focus();});
    document.querySelector('#ovOver .ov-col').appendChild(back);paint();
  }
  installRelayMenu();
  /* 3D 장면 켜기 */
  function js(u, f) { var s = document.createElement('script'); s.src = u; s.onload = f; document.head.appendChild(s); }
  js('../assets/arcade/g3d.js?v=1', function () { js('../assets/arcade/3d/kit.js?v=1', function () {
    var st = {};
    G3 = A.G3D.boot('archery', function () {
      st.ev = EV; st.state = S.state; st.W = W; st.H = H; st.GY = GY; st.BX = BX; st.BY = BY; st.BOWX = BOWX; st.BOWY = BOWY; st.NOCK = NOCK; st.wind = wind || 0; st.target = target; st.pops = pops; st.mill = mill; st.arrow = arrow; st.aim = curAim(); st.pull = S.state === 'playing' && !arrow ? (pulling || keyMode.any ? curAim().p : 0.12) : 0.2; st.recoil = recoil; st.fire = streak >= 3; st.stage = stageN; st.end = dyingT > 0 || S.state === 'over';
      return st;
    }, { ver: 1, pr: 1.75, soft: true });
  }); });
})();
