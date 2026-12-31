(function () {
  'use strict';
  /* 탄막 피하기: 작은 돛단배로 바다 다섯 곳을 건너 등대까지 갑니다. 쏘지 않고 피하기만 합니다.
     규칙과 2D 그림은 여기, 3D 그림은 assets/arcade/3d/dodge.js 가 view()를 받아 그립니다.
     판은 화면 비율에 맞춰 넓어집니다(세로 높이 900, 가로 높이 620). */
  var A = Arcade, TAU = Math.PI * 2, W = 530, H = 900, TOP = 70, land = false, $ = function (i) { return document.getElementById(i); };
  var fx = new A.FX(), G3 = { on: false, draw: function () { return false; } }, S = null;
  var tut = A.get('neowa_dodge_tut', '') !== '1' ? 1 : 0, tutMove = 0;

  /* ---------- 화면 크기 ---------- */
  var CFG = { id: 'dodge', W: 530, H: 900, land: [900, 620], bloom: 0 };
  function size() {
    var iw = window.innerWidth || 390, ih = window.innerHeight || 664, pw = Math.max(260, Math.min(360, Math.round(iw * 0.28)));
    CFG.W = Math.round(900 * A.clamp(iw / ih, 0.5, 0.8)); CFG.land = [Math.round(620 * A.clamp((iw - pw - 16) / ih, 0.95, 1.9)), 620];
  }
  size(); window.addEventListener('resize', size);
  function geo(sh) {
    var nW = sh.W, nH = sh.H, was = land, kx = nW / W, ky = nH / H; land = !!sh.land; if (S && S.state === 'playing' && was !== land) S.pause();
    [P ? [P] : [], foes, shots, stars, hearts, bolts].forEach(function (L) { L.forEach(function (o) { o.x *= kx; o.y *= ky; }); }); lanes.forEach(function (l) { l.pos *= l.hor ? ky : kx; });
    TOP = land ? 14 : 70; W = nW; H = nH; drag = null;
  }

  /* ---------- 상태 ---------- */
  var P = null, foes = [], shots = [], lanes = [], bolts = [], stars = [], hearts = [], rings = [], splash = [], pend = [], whale = null;
  var time = 0, score = 0, sea = 0, seaT = 0, lap = 0, mode = 'calm', boss = null, dirT = 0, last = '', starT = 0, starN = 0, stock = 0, graze = 0, heat = 0, heatT = 0, dyingT = 0, finT = 0, slo = 0, scroll = 0, mixT = 1, was = 0, reach = 0, lastP = '', flash3 = 0, dodged = 0;
  var keys = {}, drag = null, touchUI = false;
  // 구조 항해는 원래 생존 항해의 다섯 바다에 별도 목표를 겹칩니다.
  // 10차례 신호에서 가까운 한 명과 바깥쪽 두 명 중 한 곳만 구조.
  var rescue=false, rescueCrew=0, rescueCalls=0, rescueMissed=0, rescueDone=[], signal=null, rescueHit=-1;
  var rescueKey='neowa_dodge_rescue_v1', rescueVoyages='neowa_dodge_rescue_voyages_v1';
  var RESCUE=[
    {name:'첫 조난 신호',hold:[.65,1.25],duration:12,drift:0},
    {name:'산호 표류선',hold:[.9,1.55],duration:11,drift:18},
    {name:'안개 속 수색',hold:[1.3,2.05],duration:12,drift:0},
    {name:'폭풍 속 구명정',hold:[1.05,1.85],duration:9,drift:26},
    {name:'등대 마지막 구조',hold:[1.3,2.25],duration:11,drift:14}
  ];
  var signalTimes=[8,23];
  function rescueStations(){
    var q=RESCUE[sea], second=signal.slot===1, flip=(sea+signal.slot)%2===1, p=[{x:flip ? .73 : .27,y:second ? .74 : .67},{x:flip ? .24 : .76,y:second ? .37 : .40}];
    return p.map(function(g,i){return {
      x:A.clamp(W*g.x+Math.sin((seaT-signal.start)*.84+i*1.7)*q.drift,40,W-40),
      y:TOP+(H-TOP)*g.y, radius:i===0?35:39, hold:q.hold[i],crew:i+1
    };});
  }
  function rescueIn(){rescueDone=[false,false];signal=null;}
  function rescueTick(dt){
    if(!rescue||finT>0||dyingT>0||mode==='fin'||P.hp<=0)return;
    var q=RESCUE[sea],slot=-1;
    for(var i=0;i<signalTimes.length;i++){
      if(rescueDone[i]||seaT<signalTimes[i])continue;
      if(seaT>=signalTimes[i]+q.duration){
        rescueDone[i]=true;rescueMissed++;signal=null;fx.text(W/2,H*.55,'신호를 놓쳤어요','#c5e3e8',20);continue;
      }
      slot=i;break;
    }
    if(slot<0)return;
    if(!signal||signal.slot!==slot){signal={slot:slot,start:signalTimes[slot],until:signalTimes[slot]+q.duration,choice:-1,hold:0};A.sfx('warn');}
    var stations=rescueStations(), choice=-1;
    for(i=0;i<stations.length;i++){var a=stations[i];if(Math.hypot(P.x-a.x,P.y-a.y)<=a.radius){choice=i;break;}}
    if(choice!==signal.choice||rescueHit===time){signal.choice=choice;signal.hold=0;}
    if(choice<0||rescueHit===time)return;
    signal.hold+=dt;
    var pick=stations[choice];
    if(signal.hold>=pick.hold){
      rescueDone[slot]=true;rescueCalls++;rescueCrew+=pick.crew;signal=null;
      fx.ring(pick.x,pick.y,'#c0f4fd',100,.55);fx.text(pick.x,pick.y-45,pick.crew+'명 구조!','#fff4b0',24);fx.burst(pick.x,pick.y,'#c4fff0',12,165,.42,3);
      A.sfx('power');A.vibrate(24);
    }
  }
  function rescueRecord(){
    if(rescueCrew>A.getInt(rescueKey))A.set(rescueKey,rescueCrew);
    A.set(rescueVoyages,A.getInt(rescueVoyages)+1);syncRescueRecords();
  }
  function rescueResult(arrived){
    var title=!arrived?'구조 항해 종료':rescueCrew>=16?'황금 등대 훈장!':rescueCrew>=10?'구조 성공!':'등대 도착 · 구조 부족';
    S.gameOver(0,[['구조한 선원',rescueCrew+'/20'],['성공 신호',rescueCalls+'/10'],['항해한 시간',fmtT(time)],['등대 도착 최고',A.getInt(rescueKey)+'/20']],
      {noRecord:true,kick:'등대 구조 항해',title:title,win:arrived&&rescueCrew>=10});
  }
  // 바다 다섯 곳: 나오는 것(pat)과 끝에 나오는 우두머리(boss)
  var SEA = [
    { n: '아침 바다', s: '해적 쪽배를 조심하세요', d: 36, pat: ['ship', 'rain', 'barrel', 'fort', 'ship'] },
    { n: '산호 바다', s: '상어는 크게 돌아야 따돌립니다', d: 34, pat: ['shark', 'fort', 'fish', 'ship', 'shark', 'rain'], boss: 'galleon' },
    { n: '안개 바다', s: '기뢰가 떠다닙니다', d: 38, pat: ['mine', 'barrel', 'whirl', 'mine', 'ship', 'shark'] },
    { n: '폭풍 바다', s: '번쩍이는 곳에서 벗어나세요', d: 34, pat: ['bolt', 'rain', 'whirl', 'fish', 'bolt', 'mine'], boss: 'kraken' },
    { n: '노을 바다', s: '등대가 가까워요!', d: 44, pat: ['cross', 'fort', 'fish', 'shark', 'bolt', 'barrel', 'mine', 'ship'] }
  ];
  var BOSS = { galleon: ['해적 대장선', 25], kraken: ['대왕문어', 25] };
  function mul() { return 1 + Math.min(7, Math.floor(heat / 8)); }
  // 사나움: 바다가 바뀔수록, 한 바퀴 돌수록 커짐
  function lev() { return Math.min(1.8, 0.06 + sea * 0.2 + seaT / 40 * 0.15 + lap * 0.5); }
  function reset() {
    P = { x: W / 2, y: H * 0.7, r: 9, hp: 3, inv: 1.5, vx: 0, vy: 0, a: -Math.PI / 2, t: 0, sink: 0 };
    foes = []; shots = []; lanes = []; bolts = []; stars = []; hearts = []; rings = []; splash = []; pend = []; whale = null; boss = null;
    time = 0; score = 0; sea = 0; seaT = 0; lap = 0; mode = 'calm'; dirT = 0; starT = 0.3; starN = 0; stock = 1; graze = 0; heat = 0; heatT = 0; dyingT = 0; finT = 0; slo = 0; scroll = 0; mixT = 1; was = 0; reach = 0; lastP = ''; flash3 = 0; dodged = 0;
    rescueCrew=rescueCalls=rescueMissed=0;rescueDone=[false,false];signal=null;rescueHit=-1;last='';
    keys = {}; drag = null; tutMove = 0; A.music.tempo(1); fx.clear(); addSounds(); hud(); seaIn();
  }
  function addSounds() {
    if (!A.sfx.add || addSounds.done) return; addSounds.done = 1;
    A.sfx.add('dgCannon', [{ n: 1, ft: 'lowpass', f: 900, f2: 160, d: 0.22, v: 0.3, r: 0.12 }, { w: 'sine', f: 130, f2: 48, d: 0.2, v: 0.3, r: 0.1 }]);
    A.sfx.add('dgSplash', [{ n: 1, ft: 'bandpass', f: 1600, f2: 500, d: 0.3, v: 0.22, r: 0.15 }]);
    A.sfx.add('dgStar', [{ w: 'triangle', f: 784, d: 0.07, v: 0.14 }, { w: 'triangle', f: 1175, d: 0.16, v: 0.15, at: 0.06 }]);
    A.sfx.add('dgGraze', [{ w: 'sine', f: 1500, f2: 2300, d: 0.05, v: 0.08, r: 0.08 }]);
    A.sfx.add('dgWhale', [{ w: 'sine', f: 170, f2: 420, d: 0.9, v: 0.26, r: 0 }, { w: 'sine', f: 255, f2: 610, d: 0.9, v: 0.12, r: 0 }, { n: 1, ft: 'lowpass', f: 400, f2: 2600, d: 0.7, v: 0.34, at: 0.35 }]);
    A.sfx.add('dgBell', [{ fm: 2.4, mi: 1.6, f: 660, d: 1.0, v: 0.2, r: 0 }]);
    A.sfx.add('dgThunder', [{ n: 1, ft: 'highpass', f: 3000, f2: 500, d: 0.12, v: 0.24 }, { n: 1, ft: 'lowpass', f: 500, f2: 60, d: 0.9, v: 0.4, at: 0.04 }]);
    A.sfx.add('dgFish', [{ n: 1, ft: 'bandpass', f: 700, f2: 3200, d: 0.28, v: 0.26 }]);
  }
  function pan(x) { return A.clamp(x / W * 2 - 1, -1, 1); }

  /* ---------- 바다 바뀜 ---------- */
  function seaIn() {
    var q = SEA[sea]; seaT = 0; mode = 'calm'; dirT = sea || lap ? 4.2 : 2.6; starT = 0.2; was = sea ? sea - 1 : lap ? 4 : 0; mixT = 0; rescueIn(); S && S.banner(rescue?(sea+1)+'/5 · '+q.n:(lap ? lap + 1 + '바퀴째 · ' : '') + q.n, rescue?RESCUE[sea].name+' · 두 곳 중 한 곳씩 두 차례 구조':q.s); if (time > 1) A.sfx('dgBell'); reach = Math.max(reach, lap * 5 + sea);
    if (sea === 2 || sea === 4) hearts.push({ x: W * A.rand(0.3, 0.7), y: TOP + 40, t: 0 }); A.music.tempo(1 + Math.min(0.16, sea * 0.03 + lap * 0.05));
  }
  function seaOut() { score += 2000 * (sea + 1) * (lap + 1); fx.text(W / 2, H * 0.42, '+' + A.fmt(2000 * (sea + 1) * (lap + 1)), '#ffe08a', 26); if (sea === 4) { finT = 6; lap++; sea = 0; mode = 'fin'; clearSea(true); P.hp = 3; P.inv = 6.5; score += 10000 * lap; if(rescue){signal=null;rescueRecord();S.banner('등대 도착',rescueCrew+'명 구조 · 10명 이상이면 성공');}else S.banner('등대에 닿았어요!', '+' + A.fmt(10000 * lap) + ' · 배를 고쳤습니다'); A.sfx('win'); A.vibrate([40, 40, 40, 40, 120]); } else { sea++; seaIn(); } }
  function clearSea(give) { shots.forEach(function (s) { if (splash.length < 60) splash.push({ x: s.x, y: s.y, t: 0, r: 12 }); if (give && Math.random() < 0.25 && stars.length < 26) stars.push({ x: A.clamp(s.x, 20, W - 20), y: A.clamp(s.y, TOP + 20, H - 20), t: 0, fly: 0.5 }); }); shots = []; pend = []; lanes = []; bolts = []; foes.forEach(function (f) { if (f.tp !== 'galleon' && f.tp !== 'kraken') sinkFoe(f, give); }); }
  function sinkFoe(f, give) { if (f.dead) return; f.dead = 0.01; f.dvx = (f.x - P.x) * 1.6; f.dvy = (f.y - P.y) * 1.6; if (give) for (var i = 0; i < 2; i++) stars.push({ x: A.clamp(f.x + A.rand(-20, 20), 20, W - 20), y: A.clamp(f.y + A.rand(-20, 20), TOP + 20, H - 20), t: 0, fly: 0.5 }); }

  /* ---------- 공격 ---------- */
  // k: 0 무쇠 포탄, 1 불붙은 포탄, 2 성게 가시, 3 먹물, 4 나무통
  function shot(x, y, a, v, k, r, d) { if (shots.length > 230) return; shots.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: r || 10, k: k || 0, delay: d || 0, t: 0, gz: 0 }); }
  function aimAt(x, y) { return Math.atan2(P.y - y, P.x - x); }
  function spot(m) { var i, x, y; for (i = 0; i < 12; i++) { x = A.rand(m, W - m); y = A.rand(TOP + m, H - m); if (Math.hypot(x - P.x, y - P.y) > 170) break; } return { x: x, y: y }; }
  var PAT = {
    ship: function (l) { var n = l > 0.55 ? 2 : 1, i, s = Math.random() < 0.5 ? 1 : -1; for (i = 0; i < n; i++) { foes.push({ tp: 'ship', x: s > 0 ? -50 : W + 50, y: TOP + 50 + i * 74 + A.rand(0, 30), vx: s * (74 + l * 26), vy: 0, r: 24, t: 0, gun: 0.7 + i * 0.5, n: 3 + Math.floor(l * 2.4), a: s > 0 ? 0 : Math.PI, seed: Math.random() }); s = -s; } },
    fort: function (l) { foes.push({ tp: 'fort', x: A.rand(70, W - 70), y: TOP - 70, vx: 0, vy: 46 + l * 12, r: 34, t: 0, gun: 1.5, n: l > 0.5 ? 12 + Math.floor(l * 5) : 9, a: 0, seed: Math.random() }); },
    rain: function (l) { var side = sea === 3 ? 0 : A.pick([0, 0, 1, 3]), len = side === 0 ? W : H - TOP, st = 74 - l * 13, n = Math.floor(len / st), gap = A.irand(1, Math.max(1, n - 3)), v = 200 + l * 90, i, p, rev = Math.random() < 0.5, sl = sea === 3 ? 0.26 : 0; A.sfx('dgCannon', 0.9); for (i = 0; i <= n; i++) { if (i === gap || i === gap + 1) continue; p = (i + 0.5) * st; var d = (rev ? n - i : i) * 0.055 + (i % 2) * 0.22; if (side === 0) shot(p - sl * 260, TOP - 40, Math.PI / 2 - sl, v, 0, 10, d); else if (side === 1) shot(W + 30, TOP + p, Math.PI, v, 0, 10, d); else shot(-30, TOP + p, 0, v, 0, 10, d); } },
    barrel: function (l) { var hor = Math.random() < 0.35, len = hor ? H - TOP : W, st = 46, n = Math.ceil(len / st), g = 170 - l * 26, c = A.rand(g / 2 + 20, len - g / 2 - 20), v = 92 + l * 40, i, p, s = Math.random() < 0.5; for (i = 0; i < n; i++) { p = (i + 0.5) * st; if (Math.abs(p - c) < g / 2 + 10) continue; if (hor) shot(s ? -30 : W + 30, TOP + p, s ? 0 : Math.PI, v, 4, 17); else shot(p, TOP - 36, Math.PI / 2, v, 4, 17); } },
    shark: function (l) { var n = 1 + Math.floor(l * 2.2), i, s; for (i = 0; i < n; i++) { s = A.irand(0, 2); foes.push({ tp: 'shark', x: s === 0 ? -50 : s === 1 ? W + 50 : A.rand(40, W - 40), y: s === 2 ? H + 60 : A.rand(TOP + 40, H * 0.6), vx: 0, vy: 0, r: 17, t: -i * 0.5, life: 7 + l * 2, sp: 168 + l * 74, turn: 1.9 + l * 0.7, a: s === 0 ? 0 : s === 1 ? Math.PI : -Math.PI / 2, seed: Math.random() }); } A.sfx('warn', 0.7); },
    fish: function (l) { var n = 1 + Math.floor(l * 2.6), i, h; for (i = 0; i < n; i++) { h = Math.random() < 0.5; lane(h, i === 0 ? (h ? P.y : P.x) : h ? A.rand(TOP + 40, H - 50) : A.rand(40, W - 40), 1.15 - Math.min(1, l) * 0.32 + i * 0.22, 'fish'); } A.sfx('warn'); },
    mine: function (l) { var n = 2 + Math.floor(l * 2.4), i; for (i = 0; i < n; i++) foes.push({ tp: 'mine', x: (i + 0.5 + A.rand(-0.3, 0.3)) * W / n, y: TOP - 40 - A.rand(0, 90), vx: A.rand(-12, 12), vy: 70 + l * 24, r: 19, t: 0, fuse: 2.2 + A.rand(0, 1.9), n: 9 + Math.floor(l * 4), a: 0, seed: Math.random() }); },
    whirl: function (l) { var p = spot(110); foes.push({ tp: 'whirl', x: p.x, y: Math.min(p.y, H * 0.62), vx: 0, vy: 14, r: 26, t: 0, gun: 1.2, life: 6.5, a: Math.random() * TAU, l: l, seed: Math.random() }); },
    bolt: function (l) { var n = 4 + Math.floor(l * 4), i, p; for (i = 0; i < n; i++) { p = i % 2 ? { x: A.rand(40, W - 40), y: A.rand(TOP + 40, H - 40) } : null; pend.push({ t: i * (0.42 - Math.min(1, l) * 0.12), f: 'bolt', x: p && p.x, y: p && p.y }); } },
    cross: function (l) { [[10, TOP + 6], [W - 10, TOP + 6], [10, H - 10], [W - 10, H - 10]].forEach(function (c, j) { for (var q = 0; q < 2; q++) for (var s = -1; s <= 1; s++) pend.push({ t: j * 0.3 + q * 0.45, f: 'aim', x: c[0], y: c[1], o: s * (0.2 - q * 0.05), v: 210 + l * 50 }); }); }
  };
  function lane(hor, pos, warn, k) { lanes.push({ hor: hor, pos: pos, warn: warn, w0: warn, on: k === 'arm' ? 0.55 : 0.62, w: k === 'arm' ? 62 : 46, k: k, s: Math.random() < 0.5 ? 1 : -1, t: 0 }); }
  function director() {
    var l = lev(), L = SEA[sea].pat, k, n = 0; do { k = A.pick(L); } while (k === lastP && n++ < 6); if (shots.length > 120 && (k === 'rain' || k === 'mine')) k = 'fish' === lastP ? 'ship' : 'fish'; if (k === 'whirl' && foes.some(function (f) { return f.tp === 'whirl'; })) k = 'ship';
    lastP = k; PAT[k](l); dirT = Math.max(0.85, 2.6 - l * 1.15) * A.rand(0.85, 1.15) * (k === 'barrel' ? 1.25 : 1);
  }
  function bossIn() {
    var k = SEA[sea].boss, b = BOSS[k]; boss = { tp: k, x: W / 2, y: TOP - 160, r: k === 'galleon' ? 58 : 54, t: 0, life: b[1], max: b[1], gun: 2.2, gun2: 4, ph: 0, a: 0, vx: 0, vy: 0, hit: 0, seed: 0.5 }; foes.push(boss); mode = 'boss'; S.banner(b[0], '물러날 때까지 버티세요'); A.sfx('bossin'); A.vibrate([60, 60, 60]); fx.shake(6, 0.5);
  }
  function bossAI(f, dt) {
    var l = lev(), i, a, ty = f.tp === 'galleon' ? TOP + (land ? 112 : 158) : TOP + (land ? 116 : 142); f.hit = Math.max(0, f.hit - dt); if (f.life <= 0) { f.y -= 130 * dt; if (f.y < TOP - 230) { foes.splice(foes.indexOf(f), 1); boss = null; seaOut(); } return; }
    if (f.t < 2) { f.y = A.lerp(TOP - 160, ty, A.ease ? 1 - Math.pow(1 - f.t / 2, 3) : f.t / 2); return; } f.life -= dt; f.gun -= dt; f.gun2 -= dt; f.x = W / 2 + Math.sin((f.t - 2) * 0.55) * (W * 0.5 - 100); f.y = ty + Math.sin(f.t * 0.9) * 10; f.a = Math.cos((f.t - 2) * 0.55); var hard = 1 - f.life / f.max;
    if (f.life <= 0) { clearSea(true); fx.shake(10, 0.6); S.banner(BOSS[f.tp][0] + ' 물러남', '별 조각을 모으세요!'); A.sfx('win'); return; }
    if (f.tp === 'galleon') {
      if (f.gun <= 0) { f.ph++; if (f.ph % 3) { a = aimAt(f.x, f.y + 40); var n = 5 + Math.floor(l * 3 + hard * 2); for (i = 0; i < n; i++) shot(f.x + (i - (n - 1) / 2) * 13, f.y + 46, a + (i - (n - 1) / 2) * 0.17, 205 + l * 40, f.ph % 3 === 1 ? 0 : 1, 10); f.gun = 1.25 - hard * 0.3; } else { for (i = 0; i < 9; i++) pend.push({ t: i * 0.085, f: 'side', s: i % 2 ? 1 : -1, o: i }); f.gun = 1.9 - hard * 0.4; } boom(f.x, f.y + 40); }
      if (f.gun2 <= 0) { for (i = 0; i < 3 + Math.floor(hard * 3); i++) pend.push({ t: i * 0.34, f: 'mortar', x: i ? A.rand(40, W - 40) : 0, y: i ? A.rand(TOP + 200, H - 40) : 0 }); f.gun2 = 4.4; }
    } else {
      if (f.gun <= 0) { f.ph++; if (f.ph % 2) { var m = 14 + Math.floor(l * 5), o = Math.random(); for (i = 0; i < m; i++) shot(f.x, f.y + 16, (i + o) / m * TAU, 150 + l * 40, 3, 11); f.gun = 1.5; } else { for (i = 0; i < 20 + hard * 10; i++) pend.push({ t: i * 0.075, f: 'ink', a: i * 0.43 * (f.ph % 4 ? 1 : -1) + 0.6 }); f.gun = 2.7; } A.sfx('dgSplash', 0.7, pan(f.x)); }
      if (f.gun2 <= 0) { var c = 2 + Math.round(hard * 1.4); for (i = 0; i < c; i++) lane(false, i === 0 ? P.x : A.rand(40, W - 40), 1.15 + i * 0.3, 'arm'); A.sfx('warn', 0.8); f.gun2 = 3.7 - hard * 0.7; }
    }
  }
  function boom(x, y) { A.sfx('dgCannon', 1, pan(x)); if (splash.length < 60) splash.push({ x: x, y: y, t: 0, r: 16, k: 1 }); }
  function pending(dt) {
    for (var i = pend.length - 1; i >= 0; i--) { var q = pend[i]; q.t -= dt; if (q.t > 0) continue; pend.splice(i, 1); var a;
      if (q.f === 'bolt' || q.f === 'mortar') bolts.push({ x: A.clamp(q.x || P.x + P.vx * 0.25, 30, W - 30), y: A.clamp(q.y || P.y + P.vy * 0.25, TOP + 30, H - 30), r: q.f === 'bolt' ? 54 : 48, warn: 1.05 - Math.min(1, lev()) * 0.2, w0: 1.05 - Math.min(1, lev()) * 0.2, on: 0.26, k: q.f, s: Math.random() });
      else if (q.f === 'aim') { a = aimAt(q.x, q.y) + q.o; shot(q.x, q.y, a, q.v, 1, 9); if (Math.abs(q.o) < 0.01) boom(q.x, q.y); }
      else if (q.f === 'side' && boss) { shot(boss.x + q.s * 52, boss.y + 10, Math.PI / 2 - q.s * (0.15 + q.o * 0.13), 190 + lev() * 40, 0, 10); if (q.o % 2 === 0) boom(boss.x + q.s * 52, boss.y); }
      else if (q.f === 'ink' && boss) { shot(boss.x, boss.y + 20, q.a, 165 + lev() * 35, 3, 10); shot(boss.x, boss.y + 20, q.a + Math.PI, 165 + lev() * 35, 3, 10); }
    }
  }

  /* ---------- 고래 부르기 ---------- */
  function callWhale() {
    if (S.state !== 'playing' || stock <= 0 || dyingT > 0 || finT > 0 || (whale && whale.t < 1.1)) return; stock--; whale = { x: A.clamp(P.x, 110, W - 110), y: A.clamp(P.y, TOP + 230, H - 70), t: 0, r: 0 }; // 고래 몸이 화면 안에 다 보이게
    P.inv = Math.max(P.inv, 2.6); slo = 0.35; A.sfx('dgWhale'); A.vibrate([30, 40, 120]); hud();
  }
  function updWhale(dt) {
    if (!whale) return; var w = whale; w.t += dt; if (w.t > 0.42 && !w.hit) { w.hit = 1; fx.shake(14, 0.6); flash3 = 1; rings.push({ x: w.x, y: w.y, t: 0 }); for (var j = 0; j < 14; j++) { var a = j / 14 * TAU; splash.push({ x: w.x + Math.cos(a) * 60, y: w.y + Math.sin(a) * 44, t: 0, r: 26 }); } if (boss && boss.life > 0) { boss.life = Math.max(0.01, boss.life - 6); boss.hit = 0.5; fx.text(boss.x, boss.y + 60, '-6초', '#ffe08a', 24); } }
    if (w.hit) { w.r = (w.t - 0.42) * 1100; var i, s, c = 0; for (i = shots.length - 1; i >= 0; i--) { s = shots[i]; if (Math.hypot(s.x - w.x, s.y - w.y) < w.r) { shots.splice(i, 1); c++; if (splash.length < 60) splash.push({ x: s.x, y: s.y, t: 0, r: 11 }); if (Math.random() < 0.22 && stars.length < 26) stars.push({ x: A.clamp(s.x, 20, W - 20), y: A.clamp(s.y, TOP + 20, H - 20), t: 0, fly: 0.5 }); } } score += c * 15 * mul(); foes.forEach(function (f) { if (f !== boss && !f.dead && Math.hypot(f.x - w.x, f.y - w.y) < w.r) { sinkFoe(f, true); score += 200 * mul(); } }); if (w.t < 0.9) { lanes = []; bolts = []; pend = []; } }
    if (w.t > 1.9) whale = null;
  }

  /* ---------- 맞음 ---------- */
  function hurt() {
    if (P.inv > 0 || dyingT > 0 || finT > 0) return; P.hp--; if(rescue){rescueHit=time;if(signal){signal.hold=0;signal.choice=-1;}} heat = 0; heatT = 0; P.inv = 2.2; slo = 0.5; flash3 = 0.8; fx.shake(12, 0.45); fx.flashIt('#ff3a2a', 0.4); A.sfx('hurt'); A.vibrate(120); for (var j = 0; j < 6; j++) splash.push({ x: P.x + A.rand(-30, 30), y: P.y + A.rand(-20, 20), t: -j * 0.03, r: 18 });
    shots = shots.filter(function (s) { return Math.hypot(s.x - P.x, s.y - P.y) > 150; }); if (P.hp <= 0) { dyingT = 1.9; A.sfx('over'); A.vibrate([100, 60, 200]); } else fx.text(P.x, P.y - 46, P.hp === 1 ? '돛이 하나 남았어요!' : '쿵!', '#ffb0a0', 20); hud();
  }

  /* ---------- 매 프레임 ---------- */
  function update(dt) {
    fx.update(dt); if (slo > 0) { slo -= dt; dt *= slo > 0.12 ? 0.35 : 0.7; } flash3 = Math.max(0, flash3 - dt * 2.4); scroll += dt * (finT > 0 ? 60 : 46); mixT = Math.min(1, mixT + dt / 2.2); P.t += dt;
    if (dyingT > 0) { dyingT -= dt; P.sink = 1 - dyingT / 1.9; move(dt); if (dyingT <= 0) over(); return; }
    time += dt; var i, o, ox = P.x, oy = P.y, kx = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0), ky = (keys.ArrowDown || keys.s ? 1 : 0) - (keys.ArrowUp || keys.w ? 1 : 0);
    if (kx || ky) { var l = Math.hypot(kx, ky), v = keys.Shift ? 170 : 370; P.x += kx / l * v * dt; P.y += ky / l * v * dt; }
    if (drag) { P.x += drag.dx; P.y += drag.dy; drag.dx = drag.dy = 0; }
    foes.forEach(function (f) { if (f.tp === 'whirl' && !f.dead && f.t > 0.8) { var dx = f.x - P.x, dy = f.y - P.y, d = Math.hypot(dx, dy) || 1; if (d < 230) { P.x += dx / d * (1 - d / 230) * 120 * dt; P.y += dy / d * (1 - d / 230) * 120 * dt; } } });
    P.x = A.clamp(P.x, 18, W - 18); P.y = A.clamp(P.y, TOP + 26, H - 26); var vx = (P.x - ox) / dt, vy = (P.y - oy) / dt, q = Math.min(1, dt * 14); P.vx += (vx - P.vx) * q; P.vy += (vy - P.vy) * q; var sp = Math.hypot(P.vx, P.vy), ta = sp > 60 ? Math.atan2(P.vy, P.vx) : -Math.PI / 2, da = ((ta - P.a + Math.PI * 3) % TAU) - Math.PI; P.a += da * Math.min(1, dt * (sp > 60 ? 9 : 3)); tutMove += Math.hypot(P.x - ox, P.y - oy); if (tut && tutMove > 140) { tut = 0; A.set('neowa_dodge_tut', '1'); }
    if (P.inv > 0) P.inv -= dt; score += dt * 10 * mul(); if (heatT > 0) heatT -= dt; else heat = Math.max(0, heat - dt * 5);
    if (finT > 0) { finT -= dt; if (Math.random() < dt * 3) { fx.burst(A.rand(40, W - 40), A.rand(TOP + 30, H * 0.45), A.pick(['#ffd45a', '#ff8a6a', '#8ae0d8', '#ffffff']), 26, 260, 0.9, 3.5); A.sfx('burst', A.rand(0.9, 1.3)); } if(finT<=0){if(rescue){rescueResult(true);return;}seaIn();} }
    else { seaT += dt; if (mode === 'calm') { dirT -= dt; if (dirT <= 0) { mode = 'go'; dirT = 0.1; } } else if (mode === 'go') { dirT -= dt; if (seaT > SEA[sea].d + 4) { if (!foes.some(function (f) { return f.tp !== 'fort' && f.y > TOP && f.y < H && f.t < 9; }) && shots.length < 14 || seaT > SEA[sea].d + 9) { if (SEA[sea].boss) bossIn(); else { clearSea(true); seaOut(); } } } else if (dirT <= 0) director(); } }
    starT -= dt; if (starT <= 0 && stars.length < 14) { o = spot(40); stars.push({ x: o.x, y: Math.min(o.y, H - 80), t: 0 }); starT = finT > 0 || mode === 'calm' ? 0.6 : boss ? 2.4 : A.rand(2.2, 3.4); }
    pending(dt); move(dt); updWhale(dt); collide(dt); rescueTick(dt); hud();
  }
  function move(dt) {
    var i, s, f, L; for (i = shots.length - 1; i >= 0; i--) { s = shots[i]; if (s.delay > 0) { s.delay -= dt; continue; } s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; if (s.x < -60 || s.x > W + 60 || s.y < TOP - 80 || s.y > H + 50) { shots.splice(i, 1); dodged++; } }
    for (i = foes.length - 1; i >= 0; i--) { f = foes[i]; f.t += dt; if (f.dead) { f.dead += dt; f.x += f.dvx * dt; f.y += f.dvy * dt; if (f.dead > 1) foes.splice(i, 1); continue; } if (f === boss) { bossAI(f, dt); continue; } foe(f, dt); if (f.x < -90 || f.x > W + 90 || f.y > H + 90) foes.splice(i, 1); }
    for (i = lanes.length - 1; i >= 0; i--) { L = lanes[i]; if (L.warn > 0) { L.warn -= dt; if (L.warn <= 0) { A.sfx(L.k === 'arm' ? 'dgSplash' : 'dgFish', 1, L.hor ? 0 : pan(L.pos)); fx.shake(L.k === 'arm' ? 7 : 3, 0.2); } } else { L.t += dt; if (L.t >= L.on) lanes.splice(i, 1); } }
    for (i = bolts.length - 1; i >= 0; i--) { L = bolts[i]; if (L.warn > 0) { L.warn -= dt; if (L.warn <= 0) { A.sfx(L.k === 'bolt' ? 'dgThunder' : 'dgSplash', A.rand(0.9, 1.1), pan(L.x)); fx.shake(6, 0.2); flash3 = Math.max(flash3, L.k === 'bolt' ? 0.6 : 0); splash.push({ x: L.x, y: L.y, t: 0, r: 34 }); if (Math.hypot(L.x - P.x, L.y - P.y) < L.r + P.r * 0.4) hurt(); } } else { L.on -= dt; if (L.on <= 0) bolts.splice(i, 1); } }
    for (i = splash.length - 1; i >= 0; i--) { splash[i].t += dt; if (splash[i].t > 0.7) splash.splice(i, 1); } for (i = rings.length - 1; i >= 0; i--) { rings[i].t += dt; if (rings[i].t > 1.1) rings.splice(i, 1); }
  }
  function foe(f, dt) {
    var a, i, n, d, da; f.x += f.vx * dt; f.y += f.vy * dt;
    if (f.tp === 'ship') { f.gun -= dt; if (f.gun <= 0 && f.x > 20 && f.x < W - 20) { a = aimAt(f.x, f.y); for (i = 0; i < f.n; i++) shot(f.x, f.y + 6, a + (i - (f.n - 1) / 2) * 0.2, 190 + lev() * 55, 0, 10); f.gun = 1.7 - Math.min(1, lev()) * 0.45; f.kick = 0.25; boom(f.x, f.y + 14); } f.kick = Math.max(0, (f.kick || 0) - dt); }
    else if (f.tp === 'fort') { f.gun -= dt; f.a = aimAt(f.x, f.y); if (f.gun <= 0 && f.y > TOP - 10 && f.y < H * 0.72) { f.shot = (f.shot || 0) + 1; var o = Math.random(); for (i = 0; i < f.n; i++) shot(f.x, f.y, (i + o) / f.n * TAU, 145 + lev() * 45, 1, 10); f.gun = 2.5 - Math.min(1, lev()) * 0.7; f.kick = 0.25; boom(f.x, f.y); } f.kick = Math.max(0, (f.kick || 0) - dt); }
    else if (f.tp === 'shark') { if (f.t < 0) return; a = aimAt(f.x, f.y); da = ((a - f.a + Math.PI * 3) % TAU) - Math.PI; f.a += A.clamp(da, -f.turn * dt, f.turn * dt); f.life -= dt; var v = f.sp * (f.life < 0 ? 0.8 : 1); f.vx = Math.cos(f.a) * v; f.vy = Math.sin(f.a) * v; if (f.life <= 0) { f.gone = (f.gone || 0) + dt; if (f.gone > 0.8) { f.x = -999; score += 50 * mul(); } } }
    else if (f.tp === 'mine') { d = Math.hypot(f.x - P.x, f.y - P.y); if (f.y > TOP + 20) f.fuse -= dt * (d < 90 ? 2 : 1); f.vy = Math.max(26, f.vy - dt * 14); if (f.fuse <= 0) { var u = Math.random(); for (i = 0; i < f.n; i++) shot(f.x, f.y, (i + u) / f.n * TAU, 160 + lev() * 50, 2, 9); splash.push({ x: f.x, y: f.y, t: 0, r: 40, k: 1 }); A.sfx('boom', 1.1, pan(f.x)); fx.shake(5, 0.2); f.x = -999; } }
    else if (f.tp === 'whirl') { f.life -= dt; f.gun -= dt; f.a += dt * 2.6; if (f.gun <= 0 && f.life > 0.8) { f.gun = 0.2 - Math.min(1, f.l) * 0.05; f.sa = (f.sa || 0) + 0.52; n = f.l > 0.8 ? 3 : 2; for (i = 0; i < n; i++) shot(f.x, f.y, f.sa + i / n * TAU, 150 + f.l * 40, 2, 9); } if (f.life <= 0) f.x = -999; }
  }
  function collide(dt) {
    var i, s, d, f, L; for (i = 0; i < shots.length; i++) { s = shots[i]; if (s.delay > 0) continue; d = Math.hypot(s.x - P.x, s.y - P.y); if (d < s.r + P.r - 4) { if (P.inv <= 0) { hurt(); return; } } else if (!s.gz && d < s.r + P.r + 19 && P.inv <= 0) grz(s, s.x, s.y); }
    for (i = 0; i < foes.length; i++) { f = foes[i]; if (f.dead || f.gone || f.t < 0) continue; d = Math.hypot(f.x - P.x, f.y - P.y); if (f.tp === 'whirl') { if (d < f.r && f.t > 0.8) hurt(); } else if (d < f.r + P.r - 5) hurt(); else if (d < f.r + P.r + 16 && (f.gzT || 0) < time) { f.gzT = time + 0.6; grz(null, f.x, f.y); } }
    for (i = 0; i < lanes.length; i++) { L = lanes[i]; if (L.warn > 0 || L.t > L.on * 0.8) continue; d = Math.abs((L.hor ? P.y : P.x) - L.pos); if (d < L.w / 2 + P.r - 5) hurt(); else if (d < L.w / 2 + P.r + 18 && !L.gz) { L.gz = 1; grz(null, L.hor ? P.x : L.pos, L.hor ? L.pos : P.y); } }
    for (i = stars.length - 1; i >= 0; i--) { s = stars[i]; s.t += dt; d = Math.hypot(s.x - P.x, s.y - P.y) || 1; if (d < 84 && s.t > 0.3) { s.x += (P.x - s.x) / d * Math.min(d, 420 * dt); s.y += (P.y - s.y) / d * Math.min(d, 420 * dt); } if (d < 24 && s.fly) { stars.splice(i, 1); score += 50 * mul(); A.sfx('dgStar', 1.25, pan(s.x)); fx.burst(s.x, s.y, '#fff0c0', 5, 130, 0.3, 2.4); } else if (d < 24) { stars.splice(i, 1); starN++; score += 100 * mul(); A.sfx('dgStar', 1 + (starN % 5) * 0.07, pan(s.x)); fx.burst(s.x, s.y, '#ffd45a', 9, 170, 0.4, 3); if (starN % 5 === 0) { if (stock < 3) { stock++; fx.text(P.x, P.y - 44, '고래 +1', '#9fe8ff', 20); A.sfx('gold'); } else { score += 1000 * mul(); fx.text(P.x, P.y - 44, '+' + 1000 * mul(), '#ffe08a', 20); } } } else if (s.t > 8) stars.splice(i, 1); }
    for (i = hearts.length - 1; i >= 0; i--) { s = hearts[i]; s.t += dt; s.y += 34 * dt; if (Math.hypot(s.x - P.x, s.y - P.y) < 32) { hearts.splice(i, 1); if (P.hp < 3) { P.hp++; fx.text(P.x, P.y - 44, '배 고침', '#ffb0a0', 20); } else { score += 1500 * mul(); fx.text(P.x, P.y - 44, '+' + 1500 * mul(), '#ffe08a', 20); } A.sfx('power'); } else if (s.y > H + 40) hearts.splice(i, 1); }
  }
  function grz(s, x, y) { if (s) s.gz = 1; var m = mul(); graze++; heat = Math.min(63, heat + 1); heatT = 3; score += 10 * m; A.sfx('dgGraze', 1 + Math.min(30, heat) * 0.015); var i; for (i = 0; i < 3; i++) fx.spark((x + P.x) / 2, (y + P.y) / 2, '#ffffff', (P.x - x) * 3 + A.rand(-60, 60), (P.y - y) * 3 + A.rand(-60, 60), 0.28, 2.4); if (mul() > m) { fx.text(P.x, P.y - 46, '점수 ×' + mul(), '#fff2b0', 22); A.sfx('level', 1.1); A.vibrate(15); } }
  function left() { var s = 0, i; for (i = sea; i < 5; i++) s += SEA[i].d + (SEA[i].boss ? 27 : 0); return Math.max(0, s - Math.min(seaT, SEA[sea].d)); }
  function over() { if(rescue){rescueResult(false);return;} var q = SEA[reach % 5].n; S.gameOver(Math.floor(score), [['항해한 시간', fmtT(time)], ['가장 멀리', (lap ? lap + 1 + '바퀴째 ' : '') + q], ['아슬아슬', graze + '번'], ['별 조각', String(starN)]], lap ? { kick: '등대에 ' + lap + '번 닿았어요!', win: true } : { kick: '등대까지 ' + fmtT(left()) + ' 남았어요' }); }
  function fmtT(s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function hud() {
    if(rescue){
      var timer=signal?Math.ceil(signal.until-seaT):0, text=finT>0?'완료':signal?timer+'초':'신호 대기', key=[rescueCrew,sea,lap,text].join(':');if(key===last)return;last=key;
      $('hA').textContent=rescueCrew+'/20';$('hB').textContent=finT>0?'5/5':(sea+1)+'/5';$('hC').textContent=text;$('hMult').textContent='';return;
    }
    var k = [score | 0, sea, lap, mul(), finT > 0].join(); if (k === last) return; last = k; $('hA').textContent = A.fmt(score); $('hB').textContent = finT > 0 ? '등대' : SEA[sea].n; $('hC').textContent = '×' + mul(); $('hMult').textContent = lap ? lap + 1 + '바퀴째' : ''; }
  /* ---------- 그림 도구 ---------- */
  function cv(w, h, f) { var c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
  var FT = '"Pretendard Variable",system-ui', DC = {};
  function dot(col) { return DC[col] || (DC[col] = cv(64, 64, function (x) { var g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.5, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, 64, 64); })); }
  // 바다 색: [깊은 곳, 얕은 곳, 거품, 어둠 0~1]
  var PAL = [['#1f7f9c', '#48c0c0', '#f2fffb', 0], ['#0f7f94', '#55d4b4', '#fbfff0', 0], ['#4d7484', '#86aab0', '#eef4f4', 0.12], ['#1b2f52', '#33557c', '#c8dcf0', 0.42], ['#2c4a78', '#8a7aa4', '#ffe6cc', 0.04]];
  function hex(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function pal(j) { var a = PAL[was][j], b = PAL[sea][j], k = finT > 0 ? 0 : mixT; if (finT > 0) return PAL[4][j]; if (j === 3) return a + (b - a) * k; a = hex(a); b = hex(b); return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(a[i] + (b[i] - a[i]) * k); }).join() + ')'; }

  /* ---------- 2D 그림: 3D 모델을 미리 찍어 둔 그림 한 장 ---------- */
  // 한 칸 192px. 이름: [칸 번호, 한 칸이 나타내는 크기, 1이면 위에서 본 그림(앞이 오른쪽, 돌려 씀)]. 0이면 바닥 점이 가로 가운데, 세로 72%
  var AT = { boat: [0, 84, 1], ship: [1, 130, 1], shark: [2, 120, 1], fish: [3, 130, 1], fort: [4, 170, 0], mine: [5, 104, 0], galleon: [6, 330, 0], kraken: [7, 330, 0], arm: [8, 240, 0], star: [9, 56, 0], fix: [10, 92, 0], light: [11, 330, 0], whale: [12, 330, 0], barrel: [13, 84, 0], isle: [14, 200, 0] };
  var atlas = new Image(), atOk = false; atlas.onload = function () { atOk = true; }; atlas.src = 'art/atlas.webp?v=1';
  function spr(c, n, x, y, s, rot, sy) { var a = AT[n], u = a[1] * (s || 1); c.save(); c.translate(x, y); if (sy) c.scale(1, sy); if (rot) c.rotate(rot); if (atOk) c.drawImage(atlas, a[0] % 5 * 192, Math.floor(a[0] / 5) * 192, 192, 192, -u / 2, a[2] ? -u / 2 : -u * 0.72, u, u); else { c.fillStyle = '#7a4a2a'; c.beginPath(); c.arc(0, 0, u * 0.2, 0, TAU); c.fill(); } c.restore(); }
  var foamC = null; function foam() { return foamC || (foamC = cv(512, 512, function (x, w) { x.lineCap = 'round'; for (var i = 0; i < 150; i++) { var a = Math.random() * w, b = Math.random() * w, l = 14 + Math.random() * 40; x.strokeStyle = 'rgba(255,255,255,' + (0.05 + Math.random() * 0.16) + ')'; x.lineWidth = 1.5 + Math.random() * 3; for (var u = -1; u < 2; u++) for (var v = -1; v < 2; v++) { x.beginPath(); x.moveTo(a + u * w, b + v * w); x.quadraticCurveTo(a + l / 2 + u * w, b - 8 + v * w, a + l + u * w, b + v * w); x.stroke(); } } })); }
  function shade(c, x, y, r) { c.fillStyle = 'rgba(6,26,44,.3)'; c.beginPath(); c.ellipse(x + r * 0.35, y + r * 0.5, r, r * 0.6, 0, 0, TAU); c.fill(); }
  var BC = [['#20242e', '#6a7488'], ['#c23a10', '#ffb04a'], ['#7a1f6a', '#f07ac8'], ['#15122e', '#6a5ab8'], ['#7a4a20', '#d89a54']];
  function ball(c, s) { var q = BC[s.k], g = c.createRadialGradient(s.x - s.r * 0.35, s.y - 8 - s.r * 0.4, 1, s.x, s.y - 8, s.r); g.addColorStop(0, q[1]); g.addColorStop(1, q[0]); c.fillStyle = g; if (s.k === 2) { c.strokeStyle = q[0]; c.lineWidth = 3; for (var i = 0; i < 4; i++) { var a = i * 0.785 + s.t * 3; c.beginPath(); c.moveTo(s.x - Math.cos(a) * s.r * 1.3, s.y - 8 - Math.sin(a) * s.r * 1.3); c.lineTo(s.x + Math.cos(a) * s.r * 1.3, s.y - 8 + Math.sin(a) * s.r * 1.3); c.stroke(); } } c.beginPath(); c.arc(s.x, s.y - 8, s.r, 0, TAU); c.fill(); }
  function draw2D(c) {
    var g = c.createLinearGradient(0, 0, 0, H), i, t = S.time, f = foam(), oy = (scroll % 512), x, y, o; g.addColorStop(0, pal(0)); g.addColorStop(1, pal(1)); c.fillStyle = g; c.fillRect(-20, -20, W + 40, H + 40); for (y = oy - 512; y < H; y += 512) for (x = 0; x < W; x += 512) c.drawImage(f, x, y, 512, 512); c.globalAlpha = 0.6; for (y = (scroll * 1.4) % 512 - 512; y < H; y += 512) for (x = -180; x < W; x += 512) c.drawImage(f, x, y, 512, 512); c.globalAlpha = 1;
    isles().forEach(function (q) { spr(c, 'isle', q.x, q.y, q.s); }); if (finT > 0) spr(c, 'light', W * 0.5, TOP + (land ? 168 : 236) - Math.max(0, finT - 4.4) * 320, land ? 0.8 : 1.05);
    foes.forEach(function (q) { if (q.tp !== 'whirl' || q.dead) return; var k = Math.min(1, q.t, q.life); c.save(); c.translate(q.x, q.y); c.rotate(q.a); for (var j = 0; j < 4; j++) { c.strokeStyle = 'rgba(240,255,255,' + (0.7 - j * 0.14) * k + ')'; c.lineWidth = 7 - j; c.beginPath(); c.arc(0, 0, (16 + j * 15) * k, j, j + 4.2); c.stroke(); } c.fillStyle = 'rgba(8,24,46,.8)'; c.beginPath(); c.arc(0, 0, 15 * k, 0, TAU); c.fill(); c.restore(); });
    splash.forEach(function (q) { if (q.t < 0) return; var k = q.t / 0.7; c.strokeStyle = 'rgba(255,255,255,' + (1 - k) * 0.9 + ')'; c.lineWidth = 5 * (1 - k) + 1; c.beginPath(); c.ellipse(q.x, q.y, q.r * (0.5 + k * 1.6), q.r * (0.4 + k * 1.2), 0, 0, TAU); c.stroke(); });
    stars.forEach(function (q) { if (q.t > 6 && Math.floor(q.t * 8) % 2) return; spr(c, 'star', q.x, q.y - 4 - Math.sin(t * 4 + q.x) * 3); }); hearts.forEach(function (q) { shade(c, q.x, q.y, 18); spr(c, 'fix', q.x, q.y - 4); });
    foes.slice().sort(function (a, b) { return a.y - b.y; }).forEach(function (q) { if (q.tp === 'whirl' || q.t < 0) return; o = q.dead ? Math.max(0, 1 - q.dead) : q.gone ? Math.max(0, 1 - q.gone / 0.8) : 1; c.globalAlpha = o; var b = Math.sin(t * 2 + q.seed * 9) * 2; shade(c, q.x, q.y, q.r); if (q.tp === 'ship' || q.tp === 'shark') spr(c, q.tp, q.x, q.y + b, 1, q.a); else spr(c, q.tp, q.x, q.y + b, 1); c.globalAlpha = 1; });
    lanes.forEach(function (l) { if (l.warn > 0) return; var k = l.t / l.on; if (l.k === 'arm') { spr(c, 'arm', l.pos, TOP + 120 + k * 60, 1.5); return; } for (i = 0; i < 4; i++) { var p = (k * 1.5 - i * 0.13) * (l.hor ? W : H) * 1.05; if (l.s < 0) p = (l.hor ? W : H) - p; spr(c, 'fish', l.hor ? p : l.pos, l.hor ? l.pos : p, 0.8, l.hor ? (l.s > 0 ? 0 : Math.PI) : l.s > 0 ? Math.PI / 2 : -Math.PI / 2); } });
    shots.forEach(function (s) { if (s.delay > 0) return; shade(c, s.x, s.y, s.r * 0.9); if (s.k === 4) spr(c, 'barrel', s.x, s.y + 6); else ball(c, s); });
    if (P && S.state !== 'over' && !(P.inv > 0 && P.inv < 9 && dyingT <= 0 && Math.floor(P.inv * 12) % 2)) { shade(c, P.x, P.y, 20); c.globalAlpha = 1 - P.sink * 0.9; spr(c, 'boat', P.x, P.y, 1 - P.sink * 0.4, P.a + P.sink * 3); c.globalAlpha = 1; }
    if (whale) { var w = whale.t, up = w < 0.42 ? w / 0.42 : Math.max(0, 1 - (w - 0.7) / 0.9); if (up > 0) { c.save(); c.beginPath(); c.rect(whale.x - 200, whale.y - 330, 400, 370); c.clip(); spr(c, 'whale', whale.x, whale.y + (1 - up) * 230, 1); c.restore(); } }
    o = pal(3); if (o > 0.01) { c.fillStyle = 'rgba(8,14,40,' + o * 0.8 + ')'; c.fillRect(-20, -20, W + 40, H + 40); }
  }
  // 옆으로 흘러가는 작은 섬(부딪히지 않음, 화면 가장자리)
  function isles() { var out = [], i, s = Math.floor(scroll / 330), y, r; for (i = s - 4; i <= s + 1; i++) { r = Math.abs(Math.sin(i * 91.7) * 1000) % 1; if (r > 0.62) continue; y = scroll - i * 330 - 120; out.push({ x: r < 0.31 ? -14 - r * 40 : W + 14 + (r - 0.31) * 40, y: y, s: 0.7 + r * 0.8, id: i }); } return out; }

  /* ---------- 3D 장면이 쓰는 상태 ---------- */
  var V = {};
  function view() {
    V.W = W; V.H = H; V.TOP = TOP; V.land = land; V.time = S.time; V.scroll = scroll; V.sea = finT > 0 ? 4 : sea; V.was = finT > 0 ? 4 : was; V.mix = finT > 0 ? 1 : mixT; V.P = P; V.foes = foes; V.shots = shots; V.lanes = lanes; V.bolts = bolts; V.stars = stars; V.hearts = hearts; V.whale = whale; V.splash = splash; V.rings = rings; V.fin = finT; V.isles = isles(); V.fl = flash3; V.dying = dyingT > 0; V.over = S.state === 'over'; V.playing = S.state === 'playing' || S.state === 'paused'; return V;
  }

  function pill(c, m, x, y, z) { c.font = '700 ' + z + 'px ' + FT; c.textAlign = 'center'; c.textBaseline = 'middle'; var w = c.measureText(m).width + z * 2; c.fillStyle = 'rgba(12,38,58,.86)'; A.rr(c, x - w / 2, y - z * 1.1, w, z * 2.2, z * 1.1); c.fill(); c.strokeStyle = 'rgba(255,226,150,.75)'; c.lineWidth = 1.6; c.stroke(); c.fillStyle = '#fffbe8'; c.fillText(m, x, y + 1); }
  function drawRescue(c){
    var stations=rescueStations(), timer=Math.max(0,Math.ceil(signal.until-seaT));
    stations.forEach(function(p,i){
      var hue=i?'#ffe1a0':'#bdfbf0', frac=signal.choice===i?A.clamp(signal.hold/p.hold,0,1):0;
      c.save();c.fillStyle=i?'rgba(195,119,15,.22)':'rgba(28,200,171,.18)';c.beginPath();c.arc(p.x,p.y,p.radius,0,TAU);c.fill();
      c.strokeStyle='#123e48';c.lineWidth=8;c.stroke();c.strokeStyle=hue;c.lineWidth=3;c.stroke();
      c.strokeStyle=hue;c.lineWidth=6;c.beginPath();c.arc(p.x,p.y,p.radius-6,-Math.PI/2+TAU*frac,-Math.PI/2+TAU);c.globalAlpha=.32;c.stroke();c.globalAlpha=1;
      c.beginPath();c.arc(p.x,p.y,p.radius-6,-Math.PI/2,-Math.PI/2+TAU*frac);c.stroke();
      c.fillStyle='#123e48';c.beginPath();c.arc(p.x,p.y-3,15,0,TAU);c.fill();c.strokeStyle=hue;c.lineWidth=2.5;c.stroke();
      c.beginPath();c.arc(p.x,p.y-3,6,0,TAU);c.stroke();
      for(var k=0;k<4;k++){var a=k*Math.PI/2;c.beginPath();c.moveTo(p.x+Math.cos(a)*7,p.y-3+Math.sin(a)*7);c.lineTo(p.x+Math.cos(a)*14,p.y-3+Math.sin(a)*14);c.stroke();}
      pill(c,p.crew+'명 · '+p.hold.toFixed(1)+'초',A.clamp(p.x,67,W-67),p.y+p.radius+17,14);
      c.restore();
    });
    pill(c,'구명 부표 '+timer+'초 · 한 곳에 머무르기',W/2,TOP+36,16);
  }
  function render(c) {
    var o = fx.offset(), t = S.time, on3 = G3.draw(c, fx), i, b, k, q; c.save(); c.translate(o[0] * (on3 ? 0.5 : 1), o[1] * (on3 ? 0.5 : 1)); if (!on3) draw2D(c);
    // 안개와 비
    var fog = (sea === 2 && finT <= 0 ? mixT : was === 2 && finT <= 0 ? 1 - mixT : 0), rain = (sea === 3 && finT <= 0 ? mixT : was === 3 && finT <= 0 ? 1 - mixT : 0);
    if (fog > 0.01) { c.globalAlpha = 0.34 * fog; for (i = 0; i < 6; i++) { var fw = 420 + i * 40; c.drawImage(dot('#e4eef0'), ((t * (12 + i * 4) + i * 260) % (W + fw)) - fw, H * (0.08 + i * 0.16) - 130, fw, 260); } c.globalAlpha = 1; }
    if (rain > 0.01) { c.strokeStyle = 'rgba(200,222,250,' + 0.3 * rain + ')'; c.lineWidth = 1.6; c.beginPath(); for (i = 0; i < 70; i++) { var rx = (i * 97.3 + t * -260) % (W + 60), ry = (i * 61.7 + t * 1100) % (H + 40); if (rx < 0) rx += W + 60; c.moveTo(rx, ry); c.lineTo(rx - 7, ry + 28); } c.stroke(); }
    // 예고: 줄, 동그라미
    for (i = 0; i < lanes.length; i++) { b = lanes[i]; if (b.warn <= 0) continue; k = 1 - b.warn / b.w0; var y0 = b.k === 'arm' ? TOP : 0; c.fillStyle = 'rgba(255,74,50,' + (0.14 + 0.24 * k) + ')'; if (b.hor) c.fillRect(-10, b.pos - b.w / 2, W + 20, b.w); else c.fillRect(b.pos - b.w / 2, y0, b.w, H); c.fillStyle = 'rgba(255,110,70,.5)'; var w2 = b.w * k; if (b.hor) c.fillRect(-10, b.pos - w2 / 2, W + 20, w2); else c.fillRect(b.pos - w2 / 2, y0, w2, H); c.strokeStyle = 'rgba(255,236,214,.95)'; c.lineWidth = 2.5; c.setLineDash([12, 9]); c.lineDashOffset = -t * 90 * b.s; c.beginPath(); if (b.hor) { c.moveTo(0, b.pos - b.w / 2); c.lineTo(W, b.pos - b.w / 2); c.moveTo(0, b.pos + b.w / 2); c.lineTo(W, b.pos + b.w / 2); } else { c.moveTo(b.pos - b.w / 2, y0); c.lineTo(b.pos - b.w / 2, H); c.moveTo(b.pos + b.w / 2, y0); c.lineTo(b.pos + b.w / 2, H); } c.stroke(); c.setLineDash([]); }
    for (i = 0; i < bolts.length; i++) { b = bolts[i]; if (b.warn > 0) { k = 1 - b.warn / b.w0; c.fillStyle = b.k === 'bolt' ? 'rgba(255,230,90,' + (0.16 + 0.2 * k) + ')' : 'rgba(255,74,50,' + (0.18 + 0.2 * k) + ')'; c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill(); c.strokeStyle = b.k === 'bolt' ? '#fff2a0' : '#ffd8c8'; c.lineWidth = 3; c.stroke(); c.lineWidth = 5; c.beginPath(); c.arc(b.x, b.y, b.r * (1.7 - 0.7 * k), 0, TAU); c.globalAlpha = 0.8; c.stroke(); c.globalAlpha = 1; } else if (b.k === 'bolt') { k = b.on / 0.26; for (var p = 0; p < 2; p++) { c.strokeStyle = p ? 'rgba(255,255,255,' + k + ')' : 'rgba(170,200,255,' + 0.75 * k + ')'; c.lineWidth = p ? 4 : 15; c.lineJoin = 'round'; c.beginPath(); c.moveTo(b.x + 60, -20); for (var j = 1; j <= 9; j++) c.lineTo(A.lerp(b.x + 60, b.x, j / 9) + (j === 9 ? 0 : Math.sin(j * 37.7 + b.s * 90 + Math.floor(b.on * 30)) * 26), A.lerp(-20, b.y, j / 9)); c.stroke(); } c.drawImage(dot('#fff6c0'), b.x - 90 * k, b.y - 90 * k, 180 * k, 180 * k); } }
    // 포탄 테두리: 바다 색이 바뀌어도 잘 보이게
    for (i = 0; i < shots.length; i++) { b = shots[i]; if (b.delay > 0 || b.k === 4) continue; if (b.k === 1 && on3) { c.globalAlpha = 0.7; c.drawImage(dot('#ff9a3a'), b.x - b.r * 2.2, b.y - 8 - b.r * 2.2, b.r * 4.4, b.r * 4.4); c.globalAlpha = 1; } c.strokeStyle = b.k === 3 ? 'rgba(230,214,255,.95)' : b.k === 1 ? 'rgba(255,244,190,.95)' : 'rgba(255,255,255,.85)'; c.lineWidth = 2; c.beginPath(); c.arc(b.x, b.y - 8, b.r + 1, 0, TAU); c.stroke(); }
    // 3D/2D 모두 같은 구조 범위와 실제 진행률을 그립니다.
    if(rescue && signal && S.state==='playing' && !dyingT)drawRescue(c);
    // 배의 맞는 자리와 무적 표시
    if (P && S.state === 'playing' && dyingT <= 0) { if (P.inv > 0) { c.strokeStyle = 'rgba(180,240,255,' + (0.4 + 0.4 * Math.sin(t * 16)) + ')'; c.lineWidth = 3; c.beginPath(); c.arc(P.x, P.y - 4, 32, 0, TAU); c.stroke(); } c.fillStyle = '#ffffff'; c.beginPath(); c.arc(P.x, P.y - 5, 5.6, 0, TAU); c.fill(); c.fillStyle = '#ff4a2e'; c.beginPath(); c.arc(P.x, P.y - 5, 3.7, 0, TAU); c.fill(); if (mul() > 1) { k = heatT > 0 ? heatT / 3 : 0; c.strokeStyle = 'rgba(255,236,150,.9)'; c.lineWidth = 3; c.beginPath(); c.arc(P.x, P.y - 5, 11, -Math.PI / 2, -Math.PI / 2 + TAU * k); c.stroke(); } }
    if (flash3 > 0.02 && !on3) { c.fillStyle = 'rgba(255,255,255,' + flash3 * 0.35 + ')'; c.fillRect(-20, -20, W + 40, H + 40); }
    if (!on3) fx.draw(c); c.restore(); if (P && S.state !== 'ready') screen(c, t); if (!on3) fx.drawFlash(c, W, H);
  }
  function heart(c, r) { c.beginPath(); c.moveTo(0, r * 0.9); c.bezierCurveTo(-r * 1.5, -r * 0.1, -r * 0.9, -r * 1.1, 0, -r * 0.45); c.bezierCurveTo(r * 0.9, -r * 1.1, r * 1.5, -r * 0.1, 0, r * 0.9); c.fill(); }
  function star5(c, x, y, r) { c.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.48 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); }
  function whaleIcon(c, x, y, r, col) { c.save(); c.translate(x, y); c.fillStyle = col; c.beginPath(); c.moveTo(-r, r * 0.1); c.bezierCurveTo(-r, -r * 0.75, r * 0.3, -r * 0.8, r * 0.55, r * 0.05); c.quadraticCurveTo(r * 0.75, r * 0.1, r * 0.8, -r * 0.3); c.quadraticCurveTo(r * 0.45, -r * 0.45, r * 0.5, -r * 0.75); c.quadraticCurveTo(r * 0.8, -r * 0.75, r * 0.95, -r * 0.5); c.quadraticCurveTo(r * 1.1, -r * 0.75, r * 1.4, -r * 0.75); c.quadraticCurveTo(r * 1.4, -r * 0.4, r * 1.08, -r * 0.3); c.quadraticCurveTo(r * 1.1, r * 0.7, 0, r * 0.7); c.quadraticCurveTo(-r * 0.9, r * 0.7, -r, r * 0.1); c.fill(); c.strokeStyle = col; c.lineWidth = r * 0.13; c.lineCap = 'round'; c.beginPath(); c.moveTo(-r * 0.35, -r * 0.75); c.quadraticCurveTo(-r * 0.35, -r * 1.1, -r * 0.7, -r * 1.1); c.moveTo(-r * 0.35, -r * 0.75); c.quadraticCurveTo(-r * 0.35, -r * 1.1, 0, -r * 1.1); c.stroke(); c.fillStyle = 'rgba(10,40,60,.9)'; c.beginPath(); c.arc(-r * 0.6, 0, r * 0.1, 0, TAU); c.fill(); c.restore(); }
  function screen(c, t) {
    var i, b = btn(), y0 = H - 40, x; if (!land) { var tg = c.createLinearGradient(0, 0, 0, TOP + 24); tg.addColorStop(0, 'rgba(4,26,42,.72)'); tg.addColorStop(0.55, 'rgba(4,26,42,.42)'); tg.addColorStop(1, 'rgba(4,26,42,0)'); c.fillStyle = tg; c.fillRect(0, 0, W, TOP + 24); } for (i = 0; i < 3; i++) { c.save(); c.translate(30 + i * 33, y0 - 4); c.fillStyle = 'rgba(8,28,44,.6)'; heart(c, 16.5); c.fillStyle = i < P.hp ? '#ff6a4e' : 'rgba(255,255,255,.2)'; heart(c, P.hp === 1 && i === 0 ? 13 + Math.sin(t * 9) * 1.8 : 13); if (i < P.hp) { c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(-4.5, -4.5, 2.8, 0, TAU); c.fill(); } c.restore(); }
    // 고래 단추와 별 조각 다섯 칸
    var rd = stock > 0 && dyingT <= 0; c.fillStyle = rd ? 'rgba(30,120,160,.72)' : 'rgba(10,30,48,.5)'; c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 5; c.stroke(); k5(c, b, starN % 5); whaleIcon(c, b.x - 5, b.y - 3, 20, rd ? '#eafcff' : 'rgba(255,255,255,.4)'); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 13px ' + FT; c.fillStyle = rd ? '#ffe9a8' : 'rgba(255,255,255,.5)'; c.fillText(touchUI ? '×' + stock : 'Space ×' + stock, b.x, b.y + 25);
    // 우두머리가 물러날 때까지
    if (boss && boss.life > 0 && boss.t > 1) { var w = Math.min(W - 170, 360), bx = (W - w) / 2, by = TOP + (land ? 26 : 30); c.fillStyle = 'rgba(8,28,44,.78)'; A.rr(c, bx - 4, by - 4, w + 8, 18, 9); c.fill(); c.fillStyle = boss.life / boss.max < 0.35 ? '#ff7a4a' : '#f6c24a'; A.rr(c, bx, by, Math.max(10, w * boss.life / boss.max), 10, 5); c.fill(); c.font = '700 14px ' + FT; c.lineWidth = 4; c.strokeStyle = 'rgba(8,28,44,.85)'; c.fillStyle = '#fffbe8'; var nm = BOSS[boss.tp][0] + ' · ' + Math.ceil(boss.life) + '초'; c.strokeText(nm, W / 2, by + 24); c.fillText(nm, W / 2, by + 24); }
    // 항로: 다섯 바다와 등대
    var rw = Math.min(W - 300, 420), rx = (W - rw) / 2 - (W < 560 ? 8 : 0), ry = H - 30, k = finT > 0 ? 5 : sea + Math.min(1, seaT / (SEA[sea].d + (SEA[sea].boss ? 30 : 6))); if (rw > 120) { c.fillStyle = 'rgba(8,28,44,.6)'; A.rr(c, rx - 10, ry - 13, rw + 34, 26, 13); c.fill(); for (i = 0; i < 5; i++) { c.fillStyle = 'rgba(255,255,255,.22)'; A.rr(c, rx + i * rw / 5 + 2, ry - 3, rw / 5 - 4, 6, 3); c.fill(); var kk = A.clamp(k - i, 0, 1); if (kk > 0) { c.fillStyle = '#9fe8f0'; A.rr(c, rx + i * rw / 5 + 2, ry - 3, Math.max(6, (rw / 5 - 4) * kk), 6, 3); c.fill(); } } x = rx + rw * k / 5; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x, ry - 13); c.lineTo(x + 9, ry - 1); c.lineTo(x, ry - 1); c.fill(); c.fillStyle = '#ff8a4a'; c.beginPath(); c.moveTo(x - 9, ry); c.lineTo(x + 10, ry); c.lineTo(x + 5, ry + 7); c.lineTo(x - 5, ry + 7); c.fill(); c.fillStyle = '#fff6e0'; c.fillRect(rx + rw + 9, ry - 8, 6, 15); c.fillStyle = '#ff5a3a'; c.fillRect(rx + rw + 9, ry - 2, 6, 4); c.fillStyle = '#ffe06a'; c.fillRect(rx + rw + 8, ry - 12, 8, 4); }
    if (P.hp <= 1 && dyingT <= 0) { var g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.62); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(210,40,20,' + (0.24 + Math.sin(t * 5) * 0.08) + ')'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    if (tut && (!rescue||!signal)) pill(c, touchUI ? '화면 아무 데나 끌면 배가 움직입니다' : '방향키나 마우스 끌기로 움직이기', W / 2, H * 0.36, 18); else if (!rescue && sea === 0 && !lap && time > 12 && time < 18 && stock > 0) pill(c, touchUI ? '위험하면 고래 단추나 둘째 손가락' : '위험하면 스페이스로 고래 부르기', W / 2, H * 0.36, 18);
  }
  function k5(c, b, n) { for (var i = 0; i < 5; i++) { var a = -Math.PI / 2 + (i - 2) * 0.5; c.fillStyle = i < n ? '#ffd45a' : 'rgba(255,255,255,.25)'; star5(c, b.x + Math.cos(a) * (b.r + 12), b.y + Math.sin(a) * (b.r + 12), 7); } }

  /* ---------- 시작 화면: 잔잔한 바다를 도는 배 ---------- */
  function demo() { P = { x: W / 2, y: H * 0.62, r: 9, hp: 3, inv: 0, vx: 0, vy: 0, a: -Math.PI / 2, t: 0, sink: 0 }; foes = []; [['fort', 0.2, 0.2], ['fort', 0.84, 0.34], ['mine', 0.14, 0.62], ['ship', 0.62, 0.13], ['shark', 0.85, 0.75]].forEach(function (q, i) { foes.push({ tp: q[0], x: W * q[1], y: H * q[2], vx: 0, vy: 0, r: 26, t: i * 2 + 1, a: i === 4 ? Math.PI * 1.1 : 0, seed: i * 0.23, life: 9 }); }); stars = [[0.3, 0.42], [0.72, 0.56], [0.24, 0.8], [0.56, 0.84]].map(function (q) { return { x: W * q[0], y: H * q[1], t: 0 }; }); }
  function idle(dt) { fx.update(dt); scroll += dt * 20; if (S.state === 'ready') { var t = S.time * 0.5; P.t += dt; P.x = W / 2 + Math.sin(t) * W * 0.16; P.y = H * 0.6 + Math.sin(t * 2) * H * 0.05; P.vx = Math.cos(t) * 40; P.a = -Math.PI / 2 + Math.cos(t) * 0.5; foes.forEach(function (f, i) { f.t += dt; if (f.tp === 'ship') { f.x += dt * 18; if (f.x > W + 60) f.x = -60; } if (f.tp === 'shark') { f.a += dt * 0.5; f.x += Math.cos(f.a) * 34 * dt; f.y += Math.sin(f.a) * 34 * dt; } }); } else if (S.state === 'over') P.sink = rescue&&lap>0?0:1; }
  /* ---------- 입력: 어디를 끌어도 배가 같은 만큼 움직임 ---------- */
  var stage = $('stage');
  function btn() { return { x: W - 58, y: H - 62, r: 42 }; }
  stage.addEventListener('pointerdown', function (e) {
    if (S.state !== 'playing') return; var p = S.toLocal(e), b = btn(), t = e.pointerType === 'touch'; if (drag && drag.id !== e.pointerId) { callWhale(); return; } if (Math.hypot(p.x - b.x, p.y - b.y) < b.r + 4 && stock > 0) { callWhale(); return; }
    var now = S.time; if (!t && e.button === 2) { callWhale(); return; } if (now - tapT < 0.3 && Math.hypot(p.x - tapX, p.y - tapY) < 40) callWhale(); tapT = now; tapX = p.x; tapY = p.y; drag = { id: e.pointerId, x: p.x, y: p.y, dx: 0, dy: 0 }; try { stage.setPointerCapture(e.pointerId); } catch (er) {}
  });
  var tapT = -9, tapX = 0, tapY = 0;
  stage.addEventListener('pointermove', function (e) { if (!drag || drag.id !== e.pointerId) return; var p = S.toLocal(e); drag.dx += (p.x - drag.x) * 1.15; drag.dy += (p.y - drag.y) * 1.15; if (Math.hypot(p.x - tapX, p.y - tapY) > 20) tapT = -9; drag.x = p.x; drag.y = p.y; });
  function end(e) { if (drag && drag.id === e.pointerId) drag = null; } stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end); stage.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  window.addEventListener('blur', function () { keys = {}; drag = null; });
  CFG.onResize = geo; CFG.reset = reset; CFG.update = update; CFG.idle = idle; CFG.render = render;
  CFG.keydown = function (e) { var k = e.key.length === 1 ? e.key.toLowerCase() : e.key; keys[k] = true; if (!e.repeat && (k === ' ' || k === 'x' || k === 'b')) callWhale(); };
  CFG.keyup = function (e) { keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false; };
  S = new A.Shell(CFG); touchUI = document.body.classList.contains('touch'); window.addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch') touchUI = true; }, true);
  demo();
  (function () { var s = document.createElement('script'); s.src = '../assets/arcade/g3d.js?v=4'; s.onload = function () { G3 = A.G3D.boot('dodge', view, { pr: 2, soft: true }); }; document.head.appendChild(s); })();
  (function () {
    var hudEl = document.querySelector('.g-hud'); if (!hudEl || !S.panelSlot) return; hudEl.setAttribute('data-land-hide', ''); var lbs = hudEl.querySelectorAll('.h-lb'), ids = ['hA', 'hB', 'hC'], html = '<div class="g-card gp-stats">'; for (var i = 0; i < 3; i++) html += '<div><span>' + lbs[i].textContent + '</span><b id="p' + ids[i] + '"></b></div>'; S.panelSlot.innerHTML = html + '</div>';
    ids.forEach(function (id) { var a = $(id), b = $('p' + id); if (!a || !b) return; function cp() { b.textContent = a.textContent; } cp(); new MutationObserver(cp).observe(a, { childList: true, characterData: true, subtree: true }); });
  })();
  function syncRescueRecords(){
    document.querySelectorAll('.rescue-private-best b').forEach(function(el){el.textContent=A.getInt(rescueKey)+'/20';});
  }
  function installRescueMenu(){
    var sheet=document.createElement('style');sheet.textContent='.rescue-private-best{display:none!important}body.rescue-private .rescue-private-best{display:flex!important}body.rescue-private .rescue-classic-best,body.rescue-private #ovOver .ov-share,body.rescue-private #ovOver #rk{display:none!important}';document.head.appendChild(sheet);
    document.querySelectorAll('[data-best]').forEach(function(value){
      var row=value.closest('.g-stat,.ov-best');if(!row)return;var copy=row.cloneNode(true),out=copy.querySelector('[data-best]');out.removeAttribute('data-best');var title=copy.querySelector('span');if(title)title.textContent='등대 도착 최고';else copy.firstChild.nodeValue='등대 도착 최고';row.classList.add('rescue-classic-best');copy.classList.add('rescue-private-best');row.parentNode.insertBefore(copy,row.nextSibling);
    });
    var buttons=document.querySelectorAll('#ovStart [data-mode]'), desc=document.querySelector('#ovStart .ov-desc'), original=desc.textContent,
      chip=document.querySelector('#ovStart .ov-ctrl span:last-child').lastChild, oldChip=chip.nodeValue,
      label=document.querySelectorAll('.g-hud .h-lb'), side=S.panelSlot?S.panelSlot.querySelectorAll('.gp-stats span'):[];
    function paint(){
      Array.prototype.forEach.call(buttons,function(b,i){var yes=i===(rescue?1:0);b.classList.toggle('on',yes);b.setAttribute('aria-pressed',String(yes));});
      desc.textContent=rescue?'다섯 바다의 열 번 조난 신호에서 구명 부표 한 곳에 머물러 구조하세요. 10명 이상을 함께 등대까지 데려가면 성공, 16명 이상은 금훈장입니다.':original;
      chip.nodeValue=rescue?'10명 구조 목표':oldChip;document.body.classList.toggle('rescue-private',rescue);syncRescueRecords();
      S.playsKey=rescue?'neowa_dodge_rescue_plays_v1':'neowa_plays_dodge';document.querySelectorAll('[data-plays]').forEach(function(n){n.textContent=A.fmt(A.getInt(S.playsKey));});
      label[0].textContent=rescue?'구조':'SCORE';label[2].textContent=rescue?'조난 신호':'배율';
      if(side.length===3){side[0].textContent=label[0].textContent;side[2].textContent=label[2].textContent;}
      last='';$('hA').textContent=rescue?'0/20':'0';$('hB').textContent=rescue?'1/5':SEA[0].n;$('hC').textContent=rescue?'신호 대기':'×1';$('hMult').textContent='';
    }
    Array.prototype.forEach.call(buttons,function(b,i){b.addEventListener('click',function(e){e.stopPropagation();rescue=i===1;paint();A.sfx('click');});});
    var back=document.createElement('button');back.type='button';back.className='btn btn-g';back.textContent='모드 선택';
    back.addEventListener('keydown',function(e){if(e.key===' ')e.stopPropagation();});back.addEventListener('click',function(e){e.stopPropagation();rescue=false;signal=null;shots=[];lanes=[];bolts=[];hearts=[];rings=[];splash=[];pend=[];whale=null;boss=null;sea=lap=finT=dyingT=0;was=0;mixT=1;flash3=0;demo();S.setState('ready');document.body.classList.remove('won');var rk=$('rk');if(rk)rk.hidden=true;paint();if(!document.body.classList.contains('touch'))document.querySelector('#ovStart .ov-mode .on').focus();});
    document.querySelector('#ovOver .ov-col').appendChild(back);paint();
  }
  installRescueMenu();
})();
