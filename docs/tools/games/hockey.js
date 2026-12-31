(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960, TOP = 90, BOT = 930, MID = 510, GW = 210, MR = 38, PR = 24;
  var fx = new A.FX(), ev = [];
  // 3D 그래픽(assets/arcade/3d/hockey.js). 못 쓰는 기기에서는 아래 2D 그림 그대로
  var G3 = { draw: function () { return false; }, on: false };
  // 밝은 배경에서도 가운데 큰 글자가 잘 보이게
  (function () { var s = document.createElement('style'); s.textContent = '.g-banner b{color:#fff;text-shadow:0 3px 0 rgba(24,28,40,.45),0 0 16px rgba(24,28,40,.6)}.g-banner span{color:#fff;letter-spacing:1px;font-size:14px;font-weight:700;text-shadow:0 1px 5px rgba(24,28,40,.95)}'; document.head.appendChild(s); })();
  function put(src, ok) { var s = document.createElement('script'); s.src = '../assets/arcade/' + src; s.onload = ok; document.head.appendChild(s); }
  function boot3D() { put('g3d.js?v=2', function () { put('3d/realkit.js?v=3', function () { G3 = A.G3D.boot('hockey', state, { ver: 2 }); }); }); }
  function state() { return { me: me, cpu: cpu, pucks: pucks, items: items, fx: eff, sMe: sMe, sCpu: sCpu, duo: duo(), theme: theme(), rc: rival().c, heat: rally, ev: ev, state: S.state, gw: GW }; }
  // 둘이서 모드: 아래 파랑 = P1, 위 빨강 = P2 (화면 절반씩 손가락으로, 키보드는 P1 방향키 / P2 WASD)
  var isTwo = A.duo('hockey', { solo: ['SCORE', '나 : 상대', 'ROUND'], duo: ['P1 : P2 승', 'P1 : P2', '판'] }, function () { if (S) hud(); }), tally = [0, 0], duoWin = 0, tTop = null;
  var me, cpu, pucks, items = [], eff = {}, sMe, sCpu, round, score, dyingT, target = null, keys = {}, rally = 0, streak = 0, itemT = 5, clock = 0, betweenT = 0;
  var cup=false, cupWins=0, cupKey='neowa_hockey_comeback_v1';
  var CUP=[
    {n:'개막전',cpu:0,me:1,opp:1,limit:3,item:'big',tip:'양쪽 골문을 살펴보세요'},
    {n:'벽길 예선',cpu:2,me:0,opp:1,limit:3,item:'guard',tip:'벽을 타는 퍽을 지켜요'},
    {n:'철벽 준결승',cpu:3,me:1,opp:2,limit:4,item:'big',tip:'큰 골문 아이템이 기회예요'},
    {n:'회오리 결승',cpu:4,me:1,opp:3,limit:5,item:'multi',tip:'휘는 퍽과 두 번째 퍽을 살펴요'}
  ];
  function duo(){return !cup&&isTwo();}
  function match(){return CUP[Math.min(CUP.length-1,Math.max(0,(round||1)-1))];}
  function win() { return cup ? match().limit : duo() ? 7 : 5; }
  function announceCup(){var m=match();S.banner(m.n+' · '+rival().n,m.me+':'+m.opp+' 출발 · '+win()+'점 먼저 · '+m.tip);}
  function saveCup(){cupWins=round;if(cupWins>A.getInt(cupKey))A.set(cupKey,cupWins);syncPrivateRecords();}
  function cupResult(){var won=cupWins===CUP.length;S.gameOver(0,[['이긴 경기',cupWins+'/4'],['마지막 점수',sMe+' : '+sCpu],['이 기기 최고',A.getInt(cupKey)+'/4']],{title:won?'역전컵 우승!':'역전컵 종료',kick:'역전컵',win:won,noRecord:true});}
  var tut = A.get('neowa_hockey_tut', '') !== '1', tutD = 0;
  // 상대: sp 빠르기, err 겨냥 오차, agg 공격 성향, bank 벽으로 노리는 정도, curl 휘는 슛
  var RIV = [
    { n: '새싹', say: '먼저 5점을 내면 이겨요', gd: 0.45, sp: 400, err: 70, agg: 0.3, bank: 0, c: '#4f9f56' },
    { n: '번개', say: '빠르게 달려들어요', gd: 0.55, sp: 760, err: 44, agg: 0.62, bank: 0.1, c: '#e5a41e' },
    { n: '벽치기', say: '벽에 튕겨 골문을 노려요', gd: 0.7, sp: 720, err: 26, agg: 0.6, bank: 0.8, c: '#8456bd' },
    { n: '철벽', say: '골문 앞을 단단히 지켜요', gd: 1, sp: 1000, err: 26, agg: 0.28, bank: 0.3, c: '#5d6976' },
    { n: '회오리', say: '휘어 들어오는 슛을 조심해요', gd: 0.8, sp: 900, err: 22, agg: 0.62, bank: 0.35, curl: 1, c: '#2590ad' },
    { n: '챔피언', say: '모든 걸 다 잘해요', gd: 0.92, sp: 1150, err: 16, agg: 0.72, bank: 0.5, curl: 0.5, c: '#cf342b' }];
  var ITEM = { big: ['큰 골문', '#f0b429'], fire: ['불꽃 퍽', '#f2662a'], multi: ['퍽 2개', '#4f9f56'], slow: ['거북이', '#8456bd'], guard: ['방패', '#2f7fdc'] };
  function rival() { return RIV[cup ? match().cpu : Math.min(5, (round || 1) - 1)]; }
  function hard() { return Math.max(0, (round || 1) - 6); }
  function theme() { return (duo() ? tally[0] + tally[1] : (round || 1) - 1) % 5; }
  function pan(x) { return A.clamp(x / W * 2 - 1, -1, 1); }
  function puff(x, y, c, n, s, l, r) { if (!G3.on) fx.burst(x, y, c, n, s, l, r); }

  function newPuck(toMe) {
    var m = toMe ? me : cpu, x = W / 2, y = MID + (toMe ? 120 : -120);
    if (Math.hypot(m.x - x, m.y - y) < MR + PR + 12) x += m.x < x ? 120 : -120; // 말렛이 있는 자리면 옆에 놓아 겹치지 않게
    return { x: x, y: y, vx: 0, vy: 0, by: 0, bank: 0, stuck: 0, curl: 0, pause: 0.8, born: 0 };
  }
  // pause: 새 퍽이 나온 뒤 컴퓨터가 치지 않고 기다려 주는 시간. 사람은 바로 칠 수 있고, 치는 순간 끝남
  function serve(toMe) { pucks = [newPuck(toMe)]; rally = 0; ev.push({ t: 'serve', x: pucks[0].x, y: pucks[0].y }); }
  function newRound() { me = { x: W / 2, y: BOT - 120, vx: 0, vy: 0, id: 1 }; cpu = { x: W / 2, y: TOP + 120, vx: 0, vy: 0, id: 2 }; sMe = 0; sCpu = 0; streak = 0; items = []; eff = { big: [0, 0, 0], slow: [0, 0, 0], guard: [0, 0, 0], fire: 0 }; itemT = 5; ai = { t: 0, ax: W / 2, bank: 0, hit: 0 }; serve(true);
    if(cup){var m=match();sMe=m.me;sCpu=m.opp;items.push({k:m.item,x:W/2,y:MID,t:11,age:0});}
    ev.push({ t: 'round' }); }
  function reset() {
    cupWins = 0; round = 1; score = 0; dyingT = 0; betweenT = 0; target = null; tTop = null; duoWin = 0; keys = {}; clock = 0; fx.clear(); ev.length = 0; newRound(); ev.push({ t: 'reset' });
    if(cup) announceCup(); else if (duo()) S.banner('P1 대 P2', '먼저 7점을 내면 이겨요'); else setTimeout(function () { if (S.state === 'playing' && clock < 3) S.banner('첫 상대 · ' + RIV[0].n, RIV[0].say); }, 350); hud();
  }
  function gw(side) { return GW * (eff.big[side] > 0 ? 1.6 : 1); } // side 1 = 내(아래) 골문, 2 = 상대(위) 골문

  function collide(m, p) {
    var dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy); if (d >= MR + PR || d <= 0) return;
    p.pause = 0; var nx = dx / d, ny = dy / d; p.x = m.x + nx * (MR + PR); p.y = m.y + ny * (MR + PR);
    var rv = (p.vx - m.vx) * nx + (p.vy - m.vy) * ny; if (rv >= 0) return;
    var k = Math.min(1, -rv / 1700); p.vx -= 1.9 * rv * nx; p.vy -= 1.9 * rv * ny; if (p.by && p.by !== m.id) { rally++; if (rally === 14 && pucks.length < 2) { var q = newPuck(m.id === 1); q.vx = A.rand(-200, 200); pucks.push(q); S.banner('퍽 하나 더!', '오래 이어지면 퍽이 늘어요'); A.sfx('power'); } } p.by = m.id; p.bank = 0; p.curl = 0;
    if (m.id === 2 && !duo() && rival().curl && Math.random() < rival().curl * 0.6) p.curl = (Math.random() < 0.5 ? -1 : 1) * 1.1;
    A.sfx('puck', 0.9 + k * 0.6, pan(p.x)); puff(p.x - nx * PR, p.y - ny * PR, '#ffffff', 4 + k * 10, 120 + k * 260, 0.28, 2.4); ev.push({ t: 'hit', x: p.x - nx * PR, y: p.y - ny * PR, nx: nx, ny: ny, k: k, p: m.id });
    if (k > 0.55) { fx.shake(3 + k * 7, 0.14); S.slow(0.25, 0.045); A.vibrate(18); if (k > 0.8) A.sfx('hit', 0.8, pan(p.x)); }
    cap(p);
  }
  function cap(p) { var mx = (1500 + Math.min(450, rally * 28)) * (eff.fire > 0 ? 1.3 : 1), sp = Math.hypot(p.vx, p.vy); if (sp > mx) { p.vx *= mx / sp; p.vy *= mx / sp; } }
  // 퍽이 벽 밖으로 나가지 않게 막기 (골문 구멍은 제외). 벽에 닿았으면 true
  function walls(p, sound) {
    var hit = 0, v = 0;
    if (p.x < PR) { v = -p.vx; p.x = PR; p.vx = Math.abs(p.vx) * 0.92; hit = 1; }
    if (p.x > W - PR) { v = p.vx; p.x = W - PR; p.vx = -Math.abs(p.vx) * 0.92; hit = 2; }
    var g2 = Math.abs(p.x - W / 2) < gw(2) / 2, g1 = Math.abs(p.x - W / 2) < gw(1) / 2;
    if (p.y < TOP + PR && (!g2 || eff.guard[2] > 0)) { if (g2 && sound) block(2, p); v = Math.max(v, -p.vy); p.y = TOP + PR; p.vy = Math.abs(p.vy) * 0.92; hit = 3; }
    if (p.y > BOT - PR && (!g1 || eff.guard[1] > 0)) { if (g1 && sound) block(1, p); v = Math.max(v, p.vy); p.y = BOT - PR; p.vy = -Math.abs(p.vy) * 0.92; hit = 4; }
    if (hit && sound) { if (v > 60) { A.sfx('wall', 0.9 + Math.min(0.4, v / 3000), pan(p.x)); ev.push({ t: 'wall', x: p.x, y: p.y, s: hit, k: Math.min(1, v / 1500) }); } p.bank++; p.curl = 0; }
    return hit > 0;
  }
  function block(side, p) { eff.guard[side] = 0; p.vy *= 1.2; ev.push({ t: 'block', side: side, x: p.x }); fx.text(p.x, side === 1 ? BOT - 90 : TOP + 90, '방패가 막았어요!', '#cfe4ff', 22); A.sfx('steel'); fx.shake(6, 0.2); }
  // 말렛이 퍽을 벽(구석)으로 밀어붙이면 퍽은 벽 안에 두고 말렛을 밀어냄
  function unpin(m, p) {
    var dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy); if (d >= MR + PR) return;
    if (d < 0.01) { dx = p.x - W / 2; dy = p.y - MID; d = Math.hypot(dx, dy) || 1; }
    m.x = p.x - dx / d * (MR + PR); m.y = p.y - dy / d * (MR + PR);
  }
  function goal(mine, p) {
    var two = duo(), gy = mine ? TOP : BOT, col = mine ? '#8fd0ff' : '#ffb0a4', sp = Math.hypot(p.vx, p.vy); pucks.splice(pucks.indexOf(p), 1);
    ev.push({ t: 'goal', mine: mine, x: p.x, k: Math.min(1, sp / 1500) }); puff(W / 2, gy, mine ? '#4aa3ff' : '#ff6a55', 40, 400, 0.8, 4); fx.shake(9, 0.3); S.slow(0.22, 0.28); A.vibrate(90);
    if (mine) sMe++; else sCpu++;
    if (two) { fx.text(W / 2, mine ? TOP + 130 : BOT - 130, (mine ? 'P1' : 'P2') + ' 골!', col, 40); A.sfx('gold'); }
    else if (mine) {
      streak++; var pt = 100 * round, ty = TOP + 130; score += pt; fx.text(W / 2, ty, '골! +' + pt, '#ffffff', 40); A.sfx('gold');
      var bonus = []; if (p.bank > 0) bonus.push('벽 치고 골'); if (sp > 1350) bonus.push('강슛'); if (streak >= 3) bonus.push(streak + '연속'); if (bonus.length) { var b = bonus.length * 50 * round; score += b; fx.text(W / 2, ty + 44, bonus.join(' · ') + ' +' + b, '#ffe08a', 22); A.sfx('ding', 1.2); }
    } else { streak = 0; fx.text(W / 2, BOT - 130, '실점', '#ffb0a4', 34); A.sfx('hurt'); if (sCpu === win() - 1) A.sfx('warn', 1.2); }
    if (sMe >= win() || sCpu >= win()) {
      pucks = []; items = []; ev.push({ t: 'end', mine: sMe >= win() });
      if (two) { duoWin = sMe >= win() ? 1 : 2; tally[duoWin - 1]++; dyingT = 1.8; A.sfx('win'); }
      else if(cup && sMe>=win() && round===CUP.length){saveCup();dyingT=1.6;A.sfx('win');}
      else if (sMe >= win()) { if(cup) saveCup(); score += 500 * round + (sCpu === 0 ? 500 * round : 0); betweenT = 2.1; fx.text(W / 2, MID, sCpu === 0 ? '완벽한 승리!' : '이겼어요!', '#ffffff', 44); fx.text(W / 2, MID + 52, '+' + A.fmt(500 * round * (sCpu === 0 ? 2 : 1)), '#ffe08a', 28); A.sfx('win'); }
      else { dyingT = 1.6; A.sfx('drop'); }
    } else { if (!pucks.length) serve(!mine); if ((sMe === win() - 1 || sCpu === win() - 1) && A.music) A.music.intensity(2); }
    hud();
  }
  function moveMallet(m, tx, ty, maxSp, dt, minY, maxY) {
    tx = A.clamp(tx, MR, W - MR); ty = A.clamp(ty, minY, maxY);
    var dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy), step = Math.min(d, maxSp * dt), nx = d ? m.x + dx / d * step : m.x, ny = d ? m.y + dy / d * step : m.y;
    m.vx = (nx - m.x) / dt; m.vy = (ny - m.y) / dt; m.x = nx; m.y = ny;
  }

  /* ---------- 상대 ---------- */
  var ai = { t: 0, ax: W / 2, bank: 0, hit: 0 };
  function foldX(x) { var a = PR, b = W - PR, w = b - a, t = ((x - a) % (2 * w) + 2 * w) % (2 * w); return a + (t > w ? 2 * w - t : t); } // 벽에 튕긴 뒤의 x
  function think(dt) {
    var R = rival(), sp = (R.sp + hard() * 60) * (eff.slow[2] > 0 ? 0.4 : 1), i, p = null, best = 1e9, tx, ty; ai.t -= dt; ai.hit -= dt;
    for (i = 0; i < pucks.length; i++) { var q = pucks[i], v = q.y + (q.vy < -200 ? q.vy * 0.4 : 0); if (v < best) { best = v; p = q; } }
    if (!p) { moveMallet(cpu, W / 2, TOP + 120, sp * 0.5, dt, TOP + MR, MID - MR); return; }
    if (ai.t <= 0) { ai.t = 0.5 + Math.random() * 0.4; ai.ax = W / 2 + A.rand(-1, 1) * (R.err + 46); ai.bank = Math.random() < R.bank ? (p.x < W / 2 ? 1 : -1) : 0; ai.go = Math.random() < R.agg; ai.off = A.rand(-R.err, R.err) * 0.8; }
    var v2 = Math.hypot(p.vx, p.vy), mineHalf = p.y < MID - 6;
    if (p.pause > 0 && p.y < MID && p.y >= cpu.y) { tx = p.x; ty = p.y - (MR + PR + 16); sp *= 0.7; } // 기다리는 동안은 퍽 바로 뒤에 섬
    else if (mineHalf && p.y < cpu.y + 4) { ty = p.y - MR - PR - 20; tx = p.x + (p.x < W / 2 ? 1 : -1) * (Math.abs(p.x - cpu.x) < MR + PR + 8 ? MR + PR + 16 : 0); if (ty < TOP + MR) { ty = TOP + MR; tx = p.x + (p.x < W / 2 ? 1 : -1) * (MR + PR + 14); } } // 퍽이 뒤로 빠졌으면 돌아 들어감
    else if (mineHalf && (v2 < 620 || (ai.go && p.vy > -500))) { // 겨냥해서 치기 (벽으로 튕길 때는 거울에 비친 골문을 노림)
      var gx = ai.bank > 0 ? 2 * (W - PR) - ai.ax : ai.bank < 0 ? 2 * PR - ai.ax : ai.ax, dx = gx - p.x, dy = BOT + 20 - p.y, d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
      var bx = p.x + p.vx * 0.05 - dx * (MR + PR + 24), by = Math.max(TOP + MR, p.y + p.vy * 0.05 - dy * (MR + PR + 24)), near = Math.hypot(bx - cpu.x, by - cpu.y);
      if (near < 20 || ai.hit > 0) { if (ai.hit <= 0) ai.hit = 0.16; tx = p.x + dx * 70; ty = p.y + dy * 70; sp *= 1.55; } else { tx = bx; ty = by; }
    } else { // 수비: 날아올 자리를 미리 짐작
      var dyy = TOP + 118, t = p.vy < -60 ? (p.y - dyy) / -p.vy : 0; tx = p.vy < -60 && t < 1.2 ? foldX(p.x + p.vx * t) + ai.off : W / 2 + (p.x - W / 2) * 0.42; tx = A.clamp(tx, W / 2 - 120, W / 2 + 120); ty = dyy + (R.agg > 0.5 && p.vy > 0 ? 60 : 0); sp *= p.vy < -60 ? Math.min(1, R.gd + hard() * 0.05) : 0.5;
    }
    moveMallet(cpu, tx, ty, sp, dt, TOP + MR, MID - MR);
  }

  function spawnItem() {
    var ks = ['big', 'fire', 'slow', 'guard']; if (pucks.length < 2) ks.push('multi'); if (!duo() && round < 2) ks.splice(ks.indexOf('slow'), 1);
    items.push({ k: A.pick(ks), x: A.rand(110, W - 110), y: MID + A.rand(-90, 90), t: 9, age: 0 }); ev.push({ t: 'item+', x: items[0].x, y: items[0].y }); A.sfx('pop', 1.1);
  }
  function takeItem(it, p) {
    var who = p.by, opp = 3 - who, nm = duo() ? 'P' + who + ' ' : who === 1 ? '' : '상대 ', D = ITEM[it.k];
    if (it.k === 'big') eff.big[opp] = 8; else if (it.k === 'slow') eff.slow[opp] = 5; else if (it.k === 'guard') eff.guard[who] = 14; else if (it.k === 'fire') { eff.fire = 5; p.vx *= 1.3; p.vy *= 1.3; }
    else { var q = newPuck(who === 1); q.x = p.x; q.y = p.y; q.vx = -p.vx * 0.8; q.vy = p.vy * 0.9 + (who === 1 ? -200 : 200); q.by = who; q.pause = 0; pucks.push(q); }
    if (who === 1 && !duo()) score += 30 * round; ev.push({ t: 'item', k: it.k, x: it.x, y: it.y, p: who }); puff(it.x, it.y, D[1], 24, 300, 0.5, 3.5); fx.text(it.x, it.y - 46, nm + D[0] + '!', '#ffffff', 26); A.sfx('power'); fx.shake(4, 0.15);
  }

  function update(dt) {
    fx.update(dt); clock += dt; var two = duo(), i;
    if (betweenT > 0) { betweenT -= dt; if (betweenT <= 0) { round++; newRound(); if (A.music) A.music.intensity(null); var R = rival(); if(cup) announceCup(); else S.banner(round + '라운드 · ' + R.n + (hard() ? ' ' + (hard() + 1) + '단' : ''), R.say); A.sfx('level'); hud(); } return; }
    if (dyingT > 0) {
      dyingT -= dt; if (dyingT > 0) return; if (A.music) A.music.intensity(null);
      if(cup) cupResult(); else if (two) S.gameOver(0, [['P1 승', String(tally[0])], ['P2 승', String(tally[1])], ['점수', sMe + ' : ' + sCpu]], { title: 'P' + duoWin + ' 승리!', kick: '2인 대결', win: true, noRecord: true });
      else S.gameOver(score, [['라운드', String(round)], ['상대', rival().n], ['마지막 점수', sMe + ' : ' + sCpu]]); return;
    }
    [1, 2].forEach(function (s) { eff.big[s] -= dt; eff.slow[s] -= dt; eff.guard[s] -= dt; }); eff.fire -= dt;
    var m0 = { x: me.x, y: me.y }, c0 = { x: cpu.x, y: cpu.y }, tx = target ? target.x : me.x, ty = target ? target.y : me.y, a = axis(keys, two ? 1 : 0);
    if (a[0] || a[1]) { tx = me.x + a[0] * 60; ty = me.y + a[1] * 60; }
    moveMallet(me, tx, ty, (a[0] || a[1] ? 1150 : 2600) * (eff.slow[1] > 0 ? 0.4 : 1), dt, MID + MR, BOT - MR);
    if (tut) { tutD += Math.hypot(me.x - m0.x, me.y - m0.y); if (tutD > 500) { tut = false; A.set('neowa_hockey_tut', '1'); } }
    if (two) {
      var tx2 = tTop ? tTop.x : cpu.x, ty2 = tTop ? tTop.y : cpu.y, b = axis(keys, 2); if (b[0] || b[1]) { tx2 = cpu.x + b[0] * 60; ty2 = cpu.y + b[1] * 60; }
      moveMallet(cpu, tx2, ty2, (b[0] || b[1] ? 1150 : 2600) * (eff.slow[2] > 0 ? 0.4 : 1), dt, TOP + MR, MID - MR);
    } else { think(dt); for (i = 0; i < pucks.length; i++) if (pucks[i].pause > 0) { unpin(cpu, pucks[i]); c0.x = cpu.x; c0.y = cpu.y; } } // 아직 칠 차례가 아니면 퍽을 뚫지 않고 비켜 감
    // 퍽: 말렛도 잘게 나눠 같이 움직여야 빠르게 휘두를 때 퍽을 뚫고 지나가지 않음
    var m1 = { x: me.x, y: me.y }, c1 = { x: cpu.x, y: cpu.y }, fast = Math.max(Math.hypot(m1.x - m0.x, m1.y - m0.y), Math.hypot(c1.x - c0.x, c1.y - c0.y));
    pucks.forEach(function (p) { p.pause -= dt; p.born += dt; fast = Math.max(fast, Math.hypot(p.vx, p.vy) * dt); if (p.curl) { var cw = p.curl * dt, vx = p.vx, vy = p.vy; p.vx = vx * Math.cos(cw) - vy * Math.sin(cw); p.vy = vx * Math.sin(cw) + vy * Math.cos(cw); } });
    var steps = Math.max(3, Math.ceil(fast / 18)), h = dt / steps, s, p;
    for (s = 0; s < steps; s++) {
      var k = (s + 1) / steps; me.x = A.lerp(m0.x, m1.x, k); me.y = A.lerp(m0.y, m1.y, k); cpu.x = A.lerp(c0.x, c1.x, k); cpu.y = A.lerp(c0.y, c1.y, k);
      for (i = pucks.length - 1; i >= 0; i--) {
        p = pucks[i]; if (!p) continue; p.x += p.vx * h; p.y += p.vy * h;
        if (p.y < TOP - PR && Math.abs(p.x - W / 2) < gw(2) / 2) { goal(true, p); if (betweenT > 0 || dyingT > 0) return; continue; }
        if (p.y > BOT + PR && Math.abs(p.x - W / 2) < gw(1) / 2) { goal(false, p); if (betweenT > 0 || dyingT > 0) return; continue; }
        walls(p, true); collide(me, p); if (two || p.pause <= 0) collide(cpu, p);
        if (walls(p, false)) { unpin(me, p); unpin(cpu, p); m1.x = me.x; m1.y = me.y; c1.x = cpu.x; c1.y = cpu.y; m0.x = me.x; m0.y = me.y; c0.x = cpu.x; c0.y = cpu.y; }
      }
      if (pucks.length === 2) { // 퍽끼리 부딪힘
        var u = pucks[0], w = pucks[1], dx = w.x - u.x, dy = w.y - u.y, d = Math.hypot(dx, dy); if (d < PR * 2 && d > 0) { dx /= d; dy /= d; var o = (PR * 2 - d) / 2; u.x -= dx * o; u.y -= dy * o; w.x += dx * o; w.y += dy * o; var r = (u.vx - w.vx) * dx + (u.vy - w.vy) * dy; if (r > 0) { u.vx -= r * dx; u.vy -= r * dy; w.vx += r * dx; w.vy += r * dy; A.sfx('puck', 1.4, pan(u.x)); ev.push({ t: 'hit', x: (u.x + w.x) / 2, y: (u.y + w.y) / 2, nx: 0, ny: 0, k: 0.4, p: 0 }); } }
      }
    }
    for (i = 0; i < pucks.length; i++) {
      p = pucks[i]; var sp = Math.hypot(p.vx, p.vy); p.sp = sp;
      // 안전장치: 퍽이 벽·구석에 붙어 거의 멈춘 채 1.5초 넘게 있으면 가운데 쪽으로 살짝 밀어 줌
      var nearWall = p.x < PR + 6 || p.x > W - PR - 6 || p.y < TOP + PR + 6 || p.y > BOT - PR - 6; if (nearWall && sp < 60) p.stuck += dt; else p.stuck = 0;
      if (p.stuck > 1.5) { var ex = W / 2 - p.x, ey = MID - p.y, ed = Math.hypot(ex, ey) || 1; p.vx = ex / ed * 320; p.vy = ey / ed * 320; p.stuck = 0; A.sfx('wall'); }
      p.vx *= 1 - 0.25 * dt; p.vy *= 1 - 0.25 * dt; if (!G3.on && sp > 500) fx.spark(p.x, p.y, eff.fire > 0 ? '#ff9a4a' : '#ffffff', 0, 0, 0.2, 2);
      for (var j = items.length - 1; j >= 0; j--) if (p.by && Math.hypot(items[j].x - p.x, items[j].y - p.y) < PR + 30) { var it = items[j]; items.splice(j, 1); takeItem(it, p); }
    }
    for (i = items.length - 1; i >= 0; i--) { items[i].age += dt; items[i].t -= dt; if (items[i].t <= 0) items.splice(i, 1); }
    if (!items.length) { itemT -= dt; if (itemT <= 0) { itemT = A.rand(4, 7); spawnItem(); } }
    hud();
  }

  /* ---------- 2D 그림(3D를 못 쓰는 기기) ---------- */
  var ICE = ['#f5f3ec', '#eaf6f8', '#dcecf8', '#f8ece0', '#f6efda'], RAIL = ['#8a5a3a', '#c79a68', '#7c9ab8', '#a8584a', '#c89a30'], ROOM = ['#5a4a58', '#e2cc98', '#e8f0f6', '#8a5a5e', '#3c4a68'];
  function draw2D(c) {
    var o = fx.offset(), t = S.time, z = theme(), two = duo(), RC = two ? '#d8433a' : rival().c; c.save(); c.translate(o[0], o[1]);
    c.fillStyle = ROOM[z]; c.fillRect(-20, -20, W + 40, H + 40); c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(-20, TOP - 16, W + 40, BOT - TOP + 50); c.fillStyle = RAIL[z]; c.fillRect(-20, TOP - 26, W + 40, BOT - TOP + 52); c.fillStyle = ICE[z]; A.rr(c, 0, TOP, W, BOT - TOP, 26); c.fill();
    c.fillStyle = 'rgba(60,80,110,.16)'; for (var y = TOP + 30; y < BOT; y += 40) for (var x = 30; x < W; x += 40) { c.beginPath(); c.arc(x, y, 2.4, 0, 7); c.fill(); }
    c.lineWidth = 5; c.strokeStyle = '#c94a42'; c.beginPath(); c.moveTo(0, MID); c.lineTo(W, MID); c.stroke(); c.beginPath(); c.arc(W / 2, MID, 74, 0, 7); c.stroke(); c.strokeStyle = '#3f7fc4'; c.beginPath(); c.arc(W / 2, BOT, 120, Math.PI, 0); c.stroke(); c.strokeStyle = RC; c.beginPath(); c.arc(W / 2, TOP, 120, 0, Math.PI); c.stroke();
    [[2, TOP - 20], [1, BOT - 2]].forEach(function (g) { var w = eff.big ? gw(g[0]) : GW; c.fillStyle = '#20262e'; c.fillRect(W / 2 - w / 2, g[1], w, 22); if (eff.guard && eff.guard[g[0]] > 0) { c.fillStyle = '#4a94ea'; c.fillRect(W / 2 - w / 2, g[0] === 1 ? BOT - 8 : TOP, w, 8); } });
    c.font = '800 130px "Pretendard Variable",system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(40,60,90,.10)'; if (two) { c.save(); c.translate(W / 2, MID - 170); c.rotate(Math.PI); c.fillText(String(sCpu || 0), 0, 0); c.restore(); } else c.fillText(String(sCpu || 0), W / 2, MID - 170); c.fillText(String(sMe || 0), W / 2, MID + 170);
    items.forEach(function (it) { var r = 26 + Math.sin(it.age * 5) * 2; c.fillStyle = ITEM[it.k][1]; c.beginPath(); c.arc(it.x, it.y, r, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke(); c.fillStyle = '#fff'; c.font = '800 13px "Pretendard Variable",system-ui'; c.fillText(ITEM[it.k][0], it.x, it.y + 1); });
    function disc(m, r, col, k) { c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.arc(m.x + 5, m.y + 8, r, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(m.x, m.y, r, 0, 7); c.fill(); if (k) { c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.arc(m.x, m.y, r * 0.74, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(m.x, m.y - 3, r * 0.46, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.arc(m.x - 4, m.y - 9, r * 0.18, 0, 7); c.fill(); } else { c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(m.x, m.y, r * 0.62, 0, 7); c.fill(); } }
    disc(cpu || { x: W / 2, y: TOP + 120 }, MR, RC, 1); disc(me || { x: W / 2, y: BOT - 120 }, MR, '#2f78c8', 1);
    (pucks && pucks.length || S.state !== 'ready' ? pucks || [] : [{ x: W / 2 + Math.sin(t) * 80, y: MID }]).forEach(function (p) { disc(p, PR, eff.fire > 0 ? '#f2662a' : '#d23a30'); });
    fx.draw(c); c.restore(); fx.drawFlash(c, W, H);
  }
  var shade = null;
  function over(c) {
    if (S.state !== 'playing' && S.state !== 'paused') return;
    if (!S.land) { if (!shade) { shade = c.createLinearGradient(0, 0, 0, 110); shade.addColorStop(0, 'rgba(18,28,48,.55)'); shade.addColorStop(1, 'rgba(18,28,48,0)'); } c.fillStyle = shade; c.fillRect(0, 0, S.W, 110); }
    if (tut && S.state === 'playing' && clock > 2.6 && !(dyingT > 0)) { var m = document.body.classList.contains('touch') ? '파란 말렛을 끌어서 퍽을 쳐요' : '마우스나 방향키로 파란 말렛을 움직여요'; c.save(); c.font = '700 19px "Pretendard Variable",system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; var w = c.measureText(m).width + 40; c.fillStyle = 'rgba(28,34,48,.86)'; A.rr(c, S.W / 2 - w / 2, S.H * 0.5 - 23, w, 46, 23); c.fill(); c.fillStyle = '#fff'; c.fillText(m, S.W / 2, S.H * 0.5 + 1); c.restore(); }
  }
  function render(c) {
    if (A.G3D && A.G3D.wide) A.G3D.wide(S, G3.on, 760);
    if (!G3.draw(c, fx)) { draw2D(c); ev.length = 0; }
    over(c);
  }
  var last = '', hA = document.getElementById('hA'), hB = document.getElementById('hB'), hC = document.getElementById('hC');
  function hud() { var two = duo(), k = [cup, two, score, sMe, sCpu, round, tally].join(); if (k === last) return; last = k; hA.textContent = two ? tally[0] + ' : ' + tally[1] : A.fmt(score || 0); hB.textContent = (sMe || 0) + ' : ' + (sCpu || 0); hC.textContent = cup ? (round||1)+'/4' : two ? tally[0] + tally[1] + 1 : round || 1; document.getElementById('hMult').textContent=cup ? rival().n+' · '+win()+'점 선취' : ''; }

  /* ---------- 조작 ---------- */
  // 가로 3D 화면에서는 판을 눕혀 보여 줌: 내가 왼쪽, 상대가 오른쪽
  function turned() { return G3.on && S.land; }
  function axis(k, who) { // who 0 혼자(둘 다), 1 P1 방향키, 2 P2 WASD
    var ar = who !== 2, wa = who !== 1, x = ((ar && k.ArrowRight) || (wa && k.d) ? 1 : 0) - ((ar && k.ArrowLeft) || (wa && k.a) ? 1 : 0), y = ((ar && k.ArrowDown) || (wa && k.s) ? 1 : 0) - ((ar && k.ArrowUp) || (wa && k.w) ? 1 : 0); return turned() ? [y, -x] : [x, y];
  }
  function at(e) { var p = S.toLocal(e); if (G3.on && A.G3D.hockeyPick) { var q = A.G3D.hockeyPick(p.x, p.y); if (q) return q; } return p; }
  var stage = document.getElementById('stage');
  // 손가락마다 따로 추적: 둘이서면 위(오른쪽) 절반을 누른 손가락은 P2, 아래(왼쪽) 절반은 P1. 마우스는 P1
  // 손가락은 말렛이 가리지 않게 늘 50만큼 앞에 놓음
  stage.addEventListener('pointerdown', function (e) { if (S.state !== 'playing') return; var p = at(e), touch = e.pointerType !== 'mouse';
    if (duo() && touch && p.y < MID) tTop = { x: p.x, y: p.y + 50, id: e.pointerId }; else target = { x: p.x, y: p.y - (touch ? 50 : 0), id: e.pointerId }; try { stage.setPointerCapture(e.pointerId); } catch (er) {} });
  stage.addEventListener('pointermove', function (e) { if (S.state !== 'playing') return; var p = at(e), touch = e.pointerType !== 'mouse';
    if (tTop && tTop.id === e.pointerId) tTop = { x: p.x, y: p.y + 50, id: e.pointerId };
    else if (!touch || (target && target.id === e.pointerId)) target = { x: p.x, y: p.y - (touch ? 50 : 0), id: e.pointerId }; });
  function lift(e) { if (tTop && tTop.id === e.pointerId) tTop = null; if (e.pointerType !== 'mouse' && target && target.id === e.pointerId) target = null; }
  stage.addEventListener('pointerup', lift); stage.addEventListener('pointercancel', lift);
  window.addEventListener('blur', function () { keys = {}; });
  function kn(e) { return e.key.length === 1 ? e.key.toLowerCase() : e.key; }
  var S = null; S = new A.Shell({ id: 'hockey', W: W, H: H, bloom: 0, reset: reset, update: update, idle: function (dt) { fx.update(dt); }, render: render,
    keydown: function (e) { var k = kn(e); if (/^Arrow/.test(k) || (!duo() && 'wasd'.indexOf(k) >= 0)) target = null; else if ('wasd'.indexOf(k) >= 0) tTop = null; keys[k] = true; }, keyup: function (e) { keys[kn(e)] = false; } });
  // 공용 최고점수 DOM은 엔진이 시작/종료마다 갱신합니다. 별도 기록은 다른 DOM에 표시합니다.
  function makePrivateRecords() {
    var sheet=document.createElement('style');
    sheet.textContent='.sport-private-best{display:none!important}body.sport-private .sport-private-best{display:flex!important}body.sport-private .sport-classic-best,body.sport-private #ovOver .ov-share,body.sport-private #ovOver #rk{display:none!important}';
    document.head.appendChild(sheet);
    document.querySelectorAll('[data-best]').forEach(function(value){
      var row=value.closest('.g-stat,.ov-best');if(!row)return;
      var copy=row.cloneNode(true),out=copy.querySelector('[data-best]');out.removeAttribute('data-best');
      var title=copy.querySelector('span');if(title)title.textContent='이긴 경기';else copy.firstChild.nodeValue='이긴 경기';
      row.classList.add('sport-classic-best');copy.classList.add('sport-private-best');
      row.parentNode.insertBefore(copy,row.nextSibling);
    });syncPrivateRecords();
  }
  function syncPrivateRecords(){document.querySelectorAll('.sport-private-best b').forEach(function(el){el.textContent=A.getInt(cupKey)+'/4';});}
  function installCupMenu(){
    makePrivateRecords();
    var host=document.querySelector('#ovStart .ov-mode'), b=document.createElement('button'), ordinary=host.querySelectorAll('[data-mode]'),
      desc=document.querySelector('#ovStart .ov-desc'), d0=desc.textContent;
    b.type='button';b.textContent='역전컵';b.setAttribute('data-cup','');host.appendChild(b);
    function paint(){
      for(var i=0;i<ordinary.length;i++){var yes=!cup&&i===(isTwo()?1:0);ordinary[i].classList.toggle('on',yes);ordinary[i].setAttribute('aria-pressed',String(yes));}
      b.classList.toggle('on',cup);b.setAttribute('aria-pressed',String(cup));
      document.body.classList.toggle('duo',duo());desc.textContent=cup?'동점 개막전부터 두 골 뒤진 결승까지, 네 상대를 이겨 컵을 들어 올리세요. 컵 기록은 이 기기에만 남아요.':d0;
      document.body.classList.toggle('sport-private',cup);syncPrivateRecords();
      S.playsKey=cup?'neowa_hockey_comeback_plays_v1':'neowa_plays_hockey';
      document.querySelectorAll('[data-plays]').forEach(function(n){n.textContent=A.fmt(A.getInt(S.playsKey));});
      (cup?['컵 점수','나 : 상대','경기']:duo()?['P1 : P2 승','P1 : P2','판']:['SCORE','나 : 상대','ROUND']).forEach(function(l,i){document.querySelector('#'+['hA','hB','hC'][i]).parentNode.querySelector('.h-lb').textContent=l;});
      last='';hud();
    }
    b.addEventListener('click',function(e){e.stopPropagation();cup=true;paint();A.sfx('click');});
    Array.prototype.forEach.call(ordinary,function(btn){btn.addEventListener('click',function(){cup=false;paint();});});
    // 3D 장면과 음원을 다시 불러오지 않고 모드 선택 화면만 되돌립니다.
    var back=document.createElement('button');back.type='button';back.className='btn btn-g';back.textContent='모드 선택';
    back.addEventListener('keydown',function(e){if(e.key===' ')e.stopPropagation();});
    back.addEventListener('click',function(e){e.stopPropagation();cup=false;S.setState('ready');document.body.classList.remove('won');var rank=document.getElementById('rk');if(rank)rank.hidden=true;paint();if(!document.body.classList.contains('touch'))document.querySelector('#ovStart .ov-mode .on').focus();});
    document.querySelector('#ovOver .ov-col').appendChild(back);paint();
  }
  installCupMenu();
  boot3D();
})();
