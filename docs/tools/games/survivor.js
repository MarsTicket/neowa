(function () {
  'use strict';
  /* 나 홀로 서바이버: 등불지기가 되어 새벽까지 8분을 버팁니다.
     규칙과 2D 그림은 여기, 3D 그림은 assets/arcade/3d/survivor.js 가 view()를 받아 그립니다.
     판은 화면 비율에 맞춰 넓어집니다(세로 높이 900, 가로 높이 620). 세계는 끝없이 이어지고 나무·바위는 칸마다 정해진 자리에 있습니다(propAt). */
  var A = Arcade, TAU = Math.PI * 2, W = 530, H = 900, TOP = 70, land = false, $ = function (i) { return document.getElementById(i); };
  var fx = new A.FX(), G3 = { on: false, draw: function () { return false; } }, S = null, cam = { x: 0, y: 0 };
  var NIGHT = 480; // 새벽까지 걸리는 시간(초)
  var tut = A.get('neowa_survivor_tut', '') !== '1' ? 1 : 0, tutT = 0;

  /* ---------- 화면 크기 ---------- */
  var CFG = { id: 'survivor', W: 530, H: 900, land: [900, 620], bloom: 0 };
  function size() {
    var iw = window.innerWidth || 390, ih = window.innerHeight || 664, pw = Math.max(260, Math.min(360, Math.round(iw * 0.28)));
    CFG.W = Math.round(900 * A.clamp(iw / ih, 0.5, 0.86)); CFG.land = [Math.round(620 * A.clamp((iw - pw - 16) / ih, 0.95, 2.2)), 620];
  }
  size(); window.addEventListener('resize', size);
  function geo(sh) { var nW = sh.W, nH = sh.H, was = land; land = !!sh.land; if (S && S.state === 'playing' && was !== land) S.pause(); TOP = land ? 16 : 70; cam.x += (W - nW) / 2; cam.y += (H - nH) / 2; W = nW; H = nH; }

  /* ---------- 세계: 칸마다 정해진 물건 ---------- */
  var CELL = 230, PC = {}, PN = 0;
  function rnd(x, y, k) { var s = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); }
  // k: 0 고목 1 바위 2 그루터기 3 마른 고사리 4 경계석 5 무너진 철책 6 잿빛 풀 7 돌무더기 / r: 0보다 크면 막힘
  function propAt(cx, cy) {
    var key = cx + ',' + cy, p = PC[key]; if (p !== undefined) return p; if (PN++ > 4000) { PC = {}; PN = 0; }
    if (rnd(cx, cy, 1) > 0.72 || (Math.abs(cx + 0.5) < 1 && Math.abs(cy + 0.5) < 1)) return (PC[key] = null);
    var q = rnd(cx, cy, 2), k = q < 0.2 ? 0 : q < 0.36 ? 1 : q < 0.46 ? 2 : q < 0.6 ? 3 : q < 0.7 ? 4 : q < 0.78 ? 5 : q < 0.93 ? 6 : 7;
    return (PC[key] = { x: (cx + 0.25 + rnd(cx, cy, 3) * 0.5) * CELL, y: (cy + 0.25 + rnd(cx, cy, 4) * 0.5) * CELL, k: k, r: k === 0 ? 17 : k === 1 ? 27 : k === 2 ? 18 : 0, a: rnd(cx, cy, 5) * TAU, s: 0.85 + rnd(cx, cy, 6) * 0.4, id: (cx * 73 + cy * 151) & 1023 });
  }
  function near4(x, y) { return propAt(Math.floor(x / CELL), Math.floor(y / CELL)); }
  function pushOut(o, r) { var p = near4(o.x, o.y); if (!p || !p.r) return false; var dx = o.x - p.x, dy = o.y - p.y, R = p.r * p.s + r, d = dx * dx + dy * dy; if (d >= R * R) return false; d = Math.sqrt(d) || 1; o.x = p.x + dx / d * R; o.y = p.y + dy / d * R; return true; }

  /* ---------- 상태 ---------- */
  var P = null, foes = [], shots = [], flies = [], seeds = [], gems = [], hearts = [], chests = [], blades = [], beams = [], rings = [], bodies = [], dust = [], fire = null, fireT = 30;
  var time = 0, score = 0, kills = 0, lvl = 1, xp = 0, need = 5, choosing = false, choices = [], chT = 0, spawnT = 0, dyingT = 0, winT = 0, bossN = 0, eliteN = 0, evT = 40, evN = 0, combo = 0, comboT = 0, comboBest = 0, feverT = 0, slo = 0, stopT = 0, lastPick = '', evoN = 0, flash3 = 0, flashX = 0, flashY = 0;
  var keys = {}, joy = null, drag = null, touchUI = false;
  // 적: 체력, 속도, 반지름, 색, 점수, 별씨
  var T = {
    grunt: { hp: 2, sp: 78, r: 15, c: '#9a7fd6', sc: 12, gem: 1 }, fast: { hp: 2, sp: 108, r: 13, c: '#e8d6b8', sc: 16, gem: 1 }, ranged: { hp: 5, sp: 58, r: 16, c: '#e8729a', sc: 24, gem: 2 },
    tank: { hp: 17, sp: 50, r: 25, c: '#8aa06a', sc: 70, gem: 4 }, elite: { hp: 120, sp: 54, r: 36, c: '#d98a3a', sc: 600, gem: 12 }, boss: { hp: 330, sp: 48, r: 56, c: '#8a5a30', sc: 3000, gem: 30 }
  };
  var BOSS_N = ['잿가지 거인', '종루의 망령', '백골 사슴왕'];

  /* ---------- 강화 카드 ---------- */
  var CARDS = [
    { id: 'blade', w: 1, max: 5, name: '회전 도끼', d: function (l) { return '몸 둘레를 도는 도끼 ' + (l + 2) + '개'; }, ev: ['speed', '폭풍 도끼', '두 겹으로 돌고 피해 두 배'] },
    { id: 'bolt', w: 1, max: 5, name: '번개', d: function (l) { return '적 ' + (2 + l) + '마리를 잇달아 침'; }, ev: ['crit', '천둥비', '번개가 세 줄기로 떨어짐'] },
    { id: 'rail', w: 1, max: 5, name: '햇살 창', d: function (l) { return '한 줄을 꿰뚫음 · 피해 ' + (16 + 10 * (l + 1)); }, ev: ['pierce', '쌍둥이 햇살 창', '앞뒤로 한꺼번에 꿰뚫음'] },
    { id: 'plasma', w: 1, max: 5, name: '반딧불', d: function (l) { return '적을 쫓아가는 반딧불 ' + (1 + Math.floor((l + 1) / 2)) + '마리'; }, ev: ['magnet', '반딧불 떼', '여덟 마리가 한꺼번에 날아감'] },
    { id: 'emp', w: 1, max: 5, name: '종소리', d: function (l) { return '둘레를 밀쳐 내고 느리게 함 · 피해 ' + (10 + 6 * (l + 1)); }, ev: ['hp', '큰 종', '화면 끝까지 울려 퍼짐'] },
    { id: 'dmg', max: 9, name: '굵은 화살', d: function (l) { return '화살 피해 ' + (1 + l) + ' → ' + (2 + l); } },
    { id: 'rate', max: 8, name: '빠른 손', d: function () { return '화살을 14% 자주 쏨'; } },
    { id: 'multi', max: 6, name: '여러 발', d: function (l) { return '화살 ' + (1 + l) + ' → ' + (2 + l) + '발'; } },
    { id: 'pierce', max: 4, name: '꿰뚫기', d: function (l) { return '화살이 적 ' + (1 + l) + '마리를 뚫음'; } },
    { id: 'crit', max: 4, name: '급소', d: function (l) { return '두 배 피해 확률 ' + (l + 1) * 7 + '%'; } },
    { id: 'speed', max: 5, name: '가벼운 신발', d: function () { return '12% 빨리 걸음'; } },
    { id: 'hp', max: 5, name: '튼튼한 몸', d: function (l) { return '최대 체력 ' + (6 + l) + ' · 모두 회복'; } },
    { id: 'magnet', max: 4, name: '별씨 주머니', d: function () { return '별씨를 더 멀리서 끌어옴'; } },
    { id: 'xp', max: 3, name: '밝은 눈', d: function () { return '별씨 경험치 15% 더'; } },
    { id: 'dash', max: 3, name: '날랜 몸', d: function () { return '구르기를 18% 자주'; } }
  ], CB = {}; CARDS.forEach(function (c) { CB[c.id] = c; });
  var FILL = [{ id: 'supply', name: '도시락', d: function () { return '체력 1 회복 · 300점'; } }, { id: 'core', name: '별씨 한 줌', d: function () { return '경험치 +12'; } }];
  function lv(id) { return P.lv[id] || 0; }
  function evoReady(c) { return c.ev && lv(c.id) >= c.max && lv(c.ev[0]) > 0 && !P.evo[c.id]; }

  function reset() {
    resetPatrol(); precision=0; evade=null; addSounds(); P = { x: 0, y: 0, hp: 5, max: 5, inv: 0, fire: 0.4, dashCd: 0, dashT: 0, dx: 0, dy: 1, ddx: 0, ddy: 0, a: Math.PI / 2, aim: Math.PI / 2, walk: 0, mv: 0, rec: 0, lv: {}, evo: {}, tBolt: 1, tRail: 1, tPlasma: 1, tEmp: 1 };
    foes = []; shots = []; flies = []; seeds = []; gems = []; hearts = []; chests = []; blades = []; beams = []; rings = []; bodies = []; dust = []; fire = null; fireT = 26;
    time = score = kills = xp = 0; lvl = 1; need = 5; choosing = false; choices = []; spawnT = 0.3; dyingT = winT = 0; bossN = eliteN = evN = evoN = 0; evT = 38; combo = comboT = comboBest = feverT = slo = stopT = flash3 = 0; keys = {}; joy = drag = null; cam.x = -W / 2; cam.y = -H / 2; lastPick = ''; dSum = dps = 0;
    A.music.mood(null); fx.clear(); S.banner('야간 경계 개시', '새벽까지 버티세요'); hud();
  }
  function addSounds() {
    if (!A.sfx.add || addSounds.done) return; addSounds.done = 1;
    A.sfx.add('svShot', [{ n: 1, ft: 'bandpass', f: 1700, f2: 900, d: 0.05, v: 0.12, r: 0.12 }, { w: 'triangle', f: 520, f2: 260, d: 0.05, v: 0.09, r: 0.1 }]);
    A.sfx.add('svHit', [{ n: 1, ft: 'lowpass', f: 1500, f2: 400, d: 0.05, v: 0.16, r: 0.15 }]);
    A.sfx.add('svDown', [{ w: 'triangle', f: 300, f2: 90, d: 0.12, v: 0.17, r: 0.14 }, { n: 1, ft: 'lowpass', f: 1200, f2: 220, d: 0.11, v: 0.17 }]);
    A.sfx.add('svBolt', [{ n: 1, ft: 'highpass', f: 2600, f2: 900, d: 0.16, v: 0.2, r: 0.08 }, { w: 'sawtooth', f: 900, f2: 90, d: 0.2, v: 0.09 }]);
    A.sfx.add('svRay', [{ w: 'triangle', f: 700, f2: 1500, d: 0.18, v: 0.16 }, { n: 1, ft: 'bandpass', f: 900, f2: 3000, d: 0.2, v: 0.14 }]);
    A.sfx.add('svBell', [{ fm: 1.4, mi: 2.2, f: 220, d: 1.3, v: 0.2, r: 0 }, { w: 'sine', f: 110, d: 0.9, v: 0.2, r: 0 }]);
    A.sfx.add('svFire', [{ n: 1, ft: 'lowpass', f: 900, f2: 2400, d: 0.5, v: 0.3 }, { w: 'triangle', f: 392, d: 0.12, v: 0.15, at: 0.1 }, { w: 'triangle', f: 587, d: 0.3, v: 0.16, at: 0.22 }]);
    A.sfx.add('svSeed', [{ w: 'sine', f: 880, f2: 1320, d: 0.05, v: 0.1, r: 0.06 }]);
  }

  function gunRate() { return 0.36 * Math.pow(0.86, lv('rate')) * (feverT > 0 ? 0.78 : 1); }
  function dmgMul() { return (feverT > 0 ? 1.25 : 1) * (1 + Math.min(40, combo) * 0.01); }
  /* 정밀 회피: 굴렀던 자리를 실제 돌진·탄의 이동 선분이 통과했을 때만 판정한다.
     공격·피해·점수를 바꾸지 않는 한 판 기록. 한 동작에 피드백은 한 번뿐. */
  var precision=0, evade=null;
  function crossEvade(ax,ay,bx,by,r){
    if(!evade||evade.left<=0||dyingT>0||winT>0)return;
    var dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy;
    if(l2<.01||Math.hypot(P.x-evade.x,P.y-evade.y)<25)return;
    var u=A.clamp(((evade.x-ax)*dx+(evade.y-ay)*dy)/l2,0,1);
    if(Math.hypot(ax+dx*u-evade.x,ay+dy*u-evade.y)>r)return;
    precision++;evade=null;fx.text(P.x-cam.x,P.y-cam.y-48,'정밀 회피','#d5ebdb',16);
    fx.ring(P.x-cam.x,P.y-cam.y,'#b6dad4',42,.28);A.sfx('tick',.76);
  }
  function pan(x) { return A.clamp((x - cam.x) / W * 2 - 1, -1, 1); }

  /* ---------- 적 만들기 ---------- */
  function spawn(tp, o) {
    o = o || {}; var m = time / 60; if (!tp) { var r = Math.random(), a1 = Math.min(0.26, m * 0.05), a2 = Math.min(0.24, Math.max(0, (m - 0.7) * 0.08)), a3 = Math.min(0.34, m * 0.08); tp = r < a1 ? 'tank' : r < a1 + a2 ? 'ranged' : r < a1 + a2 + a3 ? 'fast' : 'grunt'; }
    var b = T[tp], big = tp === 'boss' || tp === 'elite', a = o.a != null ? o.a : (P.mv > 0.2 && Math.random() < 0.6 ? P.a + A.rand(-1.15, 1.15) : Math.random() * TAU), k = o.k || 0.56, sc = tp === 'boss' ? [1, 2.2, 6][bossN - 1] : tp === 'elite' ? 1 + (eliteN - 1) * 0.5 : 1, hp = Math.ceil(b.hp * (1 + m * (big ? 0.3 : 0.4 + m * 0.075)) * sc);
    if (tp === 'boss') hp = Math.ceil(A.clamp(dps * [7, 9, 13][bossN - 1], hp, hp * 9)); else if (tp === 'elite') hp = Math.ceil(A.clamp(dps * 4, hp, hp * 6));
    var f = { x: P.x + Math.cos(a) * W * k, y: P.y + Math.sin(a) * H * k, r: b.r, hp: hp, mhp: hp, sp: b.sp + m * 4.2, tp: tp, hit: 0, t: Math.random() * 3, slow: 0, cd: A.rand(0.8, 2.2), tele: 0, chg: 0, cx: 0, cy: 0, aim: 0, bcd: 0, a: a + Math.PI, v: Math.floor(Math.random() * 3), keep: A.rand(230, 310), kx: 0, ky: 0, n: bossN, born: 0 };
    if (f.x === undefined) return f; foes.push(f); return f;
  }
  function events() {
    evN++; var i, n, a; if (evN % 2) { n = 16 + Math.min(14, evN * 2); for (i = 0; i < n; i++) spawn(evN > 6 && i % 5 === 0 ? 'tank' : 'grunt', { a: i / n * TAU, k: 0.6 }); S.banner('포위망 접근', '틈이 닫히기 전에 빠져나가세요'); }
    else { a = Math.random() * TAU; n = 9 + Math.min(9, evN); for (i = 0; i < n; i++) { var f = spawn('fast', { a: a + (i / n - 0.5) * 1.1, k: 0.62 }); f.cd = 0.6 + i * 0.05; } S.banner('재갈퀴 사냥개 무리', '빗금이 멎으면 옆으로 구르세요'); } A.sfx('warn');
  }

  /* ---------- 강화 ---------- */
  function levelUp() { lvl++; xp -= need; need = Math.floor(need * 1.24 + 5); choosing = true; chT = 0; sel = 0; joy = drag = null; A.sfx('level'); choices = roll(); flash(P.x, P.y, 1); fx.ring(P.x - cam.x, P.y - cam.y, '#ffe6a0', 170, 0.5); }
  function roll() {
    var out = [], pool = [], i, c; CARDS.forEach(function (q) { if (evoReady(q)) out.push({ id: q.id, evo: 1 }); }); out = out.slice(0, 2);
    var own = CARDS.filter(function (q) { return q.w && lv(q.id) > 0; }).length;
    for (i = 0; i < CARDS.length; i++) { c = CARDS[i]; if (lv(c.id) >= c.max || (c.w && !lv(c.id) && own >= 4)) continue; pool.push(c); if (c.w && lv(c.id)) pool.push(c); } // 이미 든 무기는 조금 더 자주
    var nw = pool.filter(function (q) { return q.w && !lv(q.id); }); if (nw.length && own < 2 && Math.random() < 0.85) out.push({ id: A.pick(nw).id });
    var g = 0; while (out.length < 3 && pool.length && g++ < 60) { c = A.pick(pool); if (!out.some(function (q) { return q.id === c.id; })) out.push({ id: c.id }); }
    while (out.length < 3) out.push({ id: FILL[out.length % 2].id }); return out;
  }
  function give(id) {
    P.lv[id] = lv(id) + 1; if (id === 'hp') { P.max = 5 + lv('hp'); P.hp = P.max; } lastPick = id;
  }
  function pick(i) {
    if (!choosing || !choices[i] || chT < 0.18) return; var u = choices[i], c = CB[u.id];
    if (u.evo) { P.evo[u.id] = 1; evoN++; slo = 0.5; flash(P.x, P.y, 1.6); fx.shake(10, 0.4); A.sfx('gold'); A.vibrate([30, 30, 80]); S.banner(c.ev[1], c.ev[2]); }
    else if (u.id === 'supply') { P.hp = Math.min(P.max, P.hp + 1); score += 300; } else if (u.id === 'core') xp += 12; else give(u.id);
    choosing = false; A.sfx('power'); P.inv = Math.max(P.inv, 0.5); if (xp >= need) levelUp(); hud();
  }
  function openChest(ch) {
    score += 500; if (P.hp < P.max) P.hp++; feverT = Math.max(feverT, 4); flash(ch.x, ch.y, 1.2); fx.burst(ch.x - cam.x, ch.y - cam.y, '#ffd98a', 26, 260, 0.6, 3); A.sfx('gold'); A.vibrate([20, 30, 40]);
    var ev = CARDS.filter(evoReady)[0]; if (ev) { P.evo[ev.id] = 1; evoN++; slo = 0.6; S.banner(ev.ev[1], ev.ev[2]); return; }
    var own = CARDS.filter(function (c) { return lv(c.id) > 0 && lv(c.id) < c.max; }); if (own.length) { var c = A.pick(own); give(c.id); S.banner(c.name + ' ' + lv(c.id) + '단계', '보물 상자에서 나왔어요'); } else { xp += 20; S.banner('보물 상자', '별씨 한 자루'); }
  }

  /* ---------- 타격 ---------- */
  function flash(x, y, k) { if (k >= flash3) { flash3 = k; flashX = x; flashY = y; } }
  function hurt(f, base, kb, nx, ny) {
    var cr = Math.random() < 0.07 * lv('crit'), d = base * dmgMul() * (cr ? 2 : 1); dSum += Math.min(d, f.hp + 5); f.hp -= d; f.hit = 0.12; if (cr) flash(f.x, f.y, 0.4);
    var big = f.tp === 'boss' || f.tp === 'elite', k = (kb || 60) * (big ? 0.12 : f.tp === 'tank' ? 0.4 : 1); f.kx += (nx || 0) * k; f.ky += (ny || 0) * k; f.px = nx || 0; f.py = ny || 0;
    if (fx.texts.length < 20) fx.text(f.x - cam.x + A.rand(-6, 6), f.y - cam.y - f.r * 1.5, String(Math.round(d)), cr ? '#ffd98a' : '#fff', cr ? 22 : 14); if (Math.random() < 0.4) A.sfx('svHit', 1, pan(f.x));
  }
  function puff(x, y, s, c, d) { if (dust.length > 50) dust.shift(); dust.push({ x: x, y: y, s: s, c: c, t: 0, d: d || 0.6 }); }
  function kill(f, i) {
    foes.splice(i, 1); kills++; combo++; comboT = 2.3; comboBest = Math.max(comboBest, combo); var b = T[f.tp], big = f.tp === 'boss' || f.tp === 'elite'; score += Math.round(b.sc * (1 + Math.min(1, combo * 0.02)));
    // 쓰러진 몸은 맞은 쪽으로 튕겨 나감
    if (bodies.length > 46) bodies.shift(); bodies.push({ x: f.x, y: f.y, z: 0, vx: (f.px || 0) * 190 + A.rand(-40, 40), vy: (f.py || 0) * 190 + A.rand(-40, 40), vz: 210, tp: f.tp, v: f.v, n: f.n, a: f.a, r: 0, vr: A.rand(5, 9), t: 0, d: big ? 1.1 : 0.55 }); puff(f.x, f.y, big ? 120 : f.r * 2.4, b.c, big ? 1 : 0.45);
    A.sfx(big ? 'bigboom' : 'svDown', A.rand(0.9, 1.2), pan(f.x)); if (f.tp === 'tank') fx.shake(3, 0.12);
    var n = big ? 12 : f.tp === 'tank' ? 2 : 1, j; for (j = 0; j < n; j++) gems.push({ x: f.x + A.rand(-16, 16) * (big ? 3 : 1), y: f.y + A.rand(-16, 16) * (big ? 3 : 1), v: Math.max(1, Math.round(b.gem / n)), t: Math.random() });
    if (big) { fx.shake(14, 0.6); stopT = 0.07; slo = 0.8; flash(f.x, f.y, 2); A.vibrate([50, 40, 90]); chests.push({ x: f.x, y: f.y, t: 0 }); hearts.push({ x: f.x - 34, y: f.y, t: 0 }); if (f.tp === 'boss') { A.music.mood(null); if (f.n >= 3) win(); else S.banner(BOSS_N[f.n - 1] + ' 쓰러짐!', '보물 상자를 여세요'); } }
    else if (Math.random() < 0.012) hearts.push({ x: f.x, y: f.y, t: 0 }); else if (f.tp === 'tank' && Math.random() < 0.05) chests.push({ x: f.x, y: f.y, t: 0 });
    if (combo > 0 && combo % 25 === 0 && feverT <= 0) { feverT = 6; S.banner('몰아치기!', combo + '연속 · 6초 동안 더 세고 빠르게'); A.sfx('power'); flash(P.x, P.y, 1); }
  }
  function win() { winT = 4.2; foes.forEach(function (f) { f.hp = 0; }); seeds = []; score += 20000 + P.hp * 1000; P.inv = 99; S.banner('새벽이 밝았어요!', '숲에 다시 해가 떴습니다 · +' + A.fmt(20000 + P.hp * 1000)); A.sfx('win'); }
  function hurtMe(n) {
    if (P.inv > 0 || P.dashT > 0 || winT > 0) return; P.hp -= n; P.inv = 1.15; combo = 0; fx.shake(9, 0.3); fx.flashIt('#a01c10', 0.4); A.sfx('hurt'); A.vibrate(80); stopT = 0.05; foes.forEach(function (f) { var dx = f.x - P.x, dy = f.y - P.y, d = Math.hypot(dx, dy); if (d < 120) { f.kx += dx / (d || 1) * 260; f.ky += dy / (d || 1) * 260; } });
    if (P.hp === 1) A.sfx('warn', 1.2); if (P.hp <= 0) { P.hp = 0; dyingT = 1.7; slo = 0.9; puff(P.x, P.y, 90, '#e8d6b8', 1); A.sfx('bigboom'); fx.shake(12, 0.5); A.music.mood(null); }
  }

  /* ---------- 무기 ---------- */
  function near(from, D) { var b = null, bd = D * D, i, f, dx, dy, d; for (i = 0; i < foes.length; i++) { f = foes[i]; dx = f.x - from.x; dy = f.y - from.y; d = dx * dx + dy * dy; if (d < bd && Math.abs(f.x - P.x) < W / 2 + 40 && Math.abs(f.y - P.y) < H / 2 + 40) { bd = d; b = f; } } return b; }
  function shoot() { var t = near(P, 440); if (!t) return false; var a = Math.atan2(t.y - P.y, t.x - P.x), n = 1 + lv('multi'), k; P.aim = a; P.rec = 1; for (k = 0; k < n; k++) { var q = a + (k - (n - 1) / 2) * 0.13; shots.push({ x: P.x + Math.cos(q) * 20, y: P.y + Math.sin(q) * 20, vx: Math.cos(q) * 740, vy: Math.sin(q) * 740, a: q, life: 0.62, p: lv('pierce'), d: 1 + lv('dmg'), h: null }); } A.sfx('svShot', 1, 0); return true; }
  function bolt() {
    var L = lv('bolt'), ev = P.evo.bolt, n = ev ? 3 : 1, k, j, used = [], hitAny = false; for (j = 0; j < n; j++) {
      var cur = null, bd = 1e9; foes.forEach(function (f) { var d = Math.hypot(f.x - P.x, f.y - P.y) + (used.indexOf(f) >= 0 ? 9999 : 0) + (j ? Math.random() * 260 : 0); if (d < bd && d < 470) { bd = d; cur = f; } }); if (!cur) break; hitAny = true;
      var pts = [[cur.x - 40 + Math.random() * 80, cur.y - H * 0.7]]; for (k = 0; k < 1 + L && cur; k++) { used.push(cur); pts.push([cur.x, cur.y]); hurt(cur, (5 + 2.5 * L) * (ev ? 1.6 : 1), 30, 0, 0); cur.slow = Math.max(cur.slow, 0.4); var nx = null, nd = 57600; foes.forEach(function (f) { if (used.indexOf(f) >= 0) return; var d = (f.x - cur.x) * (f.x - cur.x) + (f.y - cur.y) * (f.y - cur.y); if (d < nd) { nd = d; nx = f; } }); cur = nx; } beams.push({ k: 0, pts: pts, t: 0, d: 0.24, s: Math.random() * 99 }); flash(pts[1][0], pts[1][1], 0.9);
    } if (hitAny) { A.sfx('svBolt'); fx.shake(2.5, 0.1); }
  }
  function ray() {
    var L = lv('rail'), t = near(P, 900), a0 = t ? Math.atan2(t.y - P.y, t.x - P.x) : P.a, n = P.evo.rail ? 2 : 1, j, i; for (j = 0; j < n; j++) { var a = a0 + j * Math.PI, c = Math.cos(a), s = Math.sin(a); for (i = foes.length - 1; i >= 0; i--) { var f = foes[i], dx = f.x - P.x, dy = f.y - P.y, u = dx * c + dy * s; if (u < 0 || u > 900 || Math.abs(dy * c - dx * s) > f.r + (n > 1 ? 26 : 17)) continue; hurt(f, (16 + 10 * L) * (n > 1 ? 1.5 : 1), 120, c, s); } beams.push({ k: 1, x: P.x, y: P.y, a: a, t: 0, d: 0.34, w: n > 1 ? 26 : 17 }); }
    fx.shake(4, 0.15); A.sfx('svRay'); flash(P.x + Math.cos(a0) * 90, P.y + Math.sin(a0) * 90, 1);
  }
  function weapons(dt) {
    P.fire -= dt; if (P.fire <= 0) P.fire = shoot() ? gunRate() : 0.08; P.rec = Math.max(0, P.rec - dt * 7);
    var L = lv('blade'), i, j, k, f, b, a; blades.length = 0; if (L) {
      var ev = P.evo.blade, n = L + 1; for (j = 0; j < (ev ? 2 : 1); j++) for (k = 0; k < n; k++) { var R = 74 + L * 7 + j * 62, a = time * (2.4 + L * 0.18) * (j ? -0.8 : 1) + k / n * TAU; blades.push({ x: P.x + Math.cos(a) * R, y: P.y + Math.sin(a) * R, a: a, j: j }); }
      for (i = 0; i < foes.length; i++) { f = foes[i]; if (f.bcd > 0) continue; for (k = 0; k < blades.length; k++) { b = blades[k]; var dx = f.x - b.x, dy = f.y - b.y, rr = f.r + 14; if (dx * dx + dy * dy < rr * rr) { hurt(f, (4 + 3 * L) * (ev ? 2 : 1), 130, Math.cos(b.a), Math.sin(b.a)); f.bcd = 0.4; break; } } }
    }
    if (lv('bolt') && (P.tBolt -= dt) <= 0) { bolt(); P.tBolt = Math.max(0.75, 2.4 - 0.26 * lv('bolt')); }
    if (lv('rail') && (P.tRail -= dt) <= 0) { if (foes.length) { ray(); P.tRail = Math.max(1.1, 3.4 - 0.36 * lv('rail')); } else P.tRail = 0.4; }
    if (lv('plasma') && (P.tPlasma -= dt) <= 0) { L = lv('plasma'); k = P.evo.plasma ? 8 : 1 + Math.floor(L / 2); for (i = 0; i < k; i++) { a = Math.random() * TAU; flies.push({ x: P.x, y: P.y, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, life: 2.8, d: 7 + 3 * L, g: null }); } P.tPlasma = Math.max(0.8, 2.3 - 0.24 * L); A.sfx('charge', 1.7); }
    if (lv('emp') && (P.tEmp -= dt) <= 0) { L = lv('emp'); rings.push({ x: P.x, y: P.y, r: 0, max: P.evo.emp ? Math.max(W, H) * 0.62 : 200 + 24 * L, t: 0, hit: [], d: (10 + 6 * L) * (P.evo.emp ? 1.8 : 1) }); P.tEmp = Math.max(2.2, 5.2 - 0.5 * L); A.sfx('svBell'); fx.shake(3, 0.2); }
  }

  /* ---------- 야간 순찰: 선택형 현장 기록 ----------
     판정은 월드 좌표. 시계·전투 보상·난수열과 독립적이며, 아래 저장 키는
     로컬 기록장 전용이다. 기존 최고점수, 경험치, 체력, 온라인 기록은 건드리지 않는다. */
  var LOG_KEY='neowa_survivor_ash_files_v1', patrol=null;
  var LOGS=[
    {at:6,site:'서쪽 초소',line:'문은 안에서 잠겨 있었다.',full:'문은 안에서 잠겨 있었다. 열쇠는 초병의 등불 안에 남아 있었다.'},
    {at:78,site:'무너진 채석장',line:'돌 밑에서도 신호가 왔다.',full:'돌 밑에서도 신호가 왔다. 탐사대는 마지막 등불을 지하 수로에 두었다.'},
    {at:160,site:'마지막 종루',line:'새벽의 종은 한 번 더 울린다.',full:'새벽의 종은 한 번 더 울린다. 귀환하지 못한 마지막 순찰자를 위해.'}
  ];
  function loadLog(){try{var q=JSON.parse(A.get(LOG_KEY,'[]'));return LOGS.map(function(_,i){return Array.isArray(q)&&(q[i]===1||q[i]===2)?q[i]:0;});}catch(e){return[0,0,0];}}
  function showArchive(){
    var host=document.querySelector('#ovStart .ov-keys-body');if(!host)return;
    var rows=$('svArchive');
    if(!rows){var h=document.createElement('h4');h.textContent='순찰 기록장';host.appendChild(h);rows=document.createElement('div');rows.className='g-keys';rows.id='svArchive';host.appendChild(rows);}
    var grades=loadLog();rows.textContent='';
    LOGS.forEach(function(log,i){var row=document.createElement('div'),name=document.createElement('b');
      name.textContent=log.site+' · '+['미발견','단편','원본'][grades[i]];row.appendChild(name);
      if(grades[i])row.appendChild(document.createTextNode(' / '+(grades[i]===2?log.full:log.line)));
      rows.appendChild(row);});
    var summary=host.parentNode.querySelector('summary');if(summary)summary.textContent='조작법 · 순찰 기록장 '+grades.filter(Boolean).length+'/3';
  }
  function resetPatrol(){patrol={index:0,seen:0,run:null,done:0,found:0,grades:loadLog(),note:'',noteUntil:0};}
  // 가장자리에서 고를 수 있게 서로 다른 부채꼴로 배치. 고체 소품이 점유한 좌표는 거른다.
  function routePoint(a,r){for(var i=0;i<16;i++){
    var ang=a+(i%2?1:-1)*Math.ceil(i/2)*.13,x=P.x+Math.cos(ang)*r,y=P.y+Math.sin(ang)*r,o=near4(x,y);
    if(!o||!o.r||Math.hypot(x-o.x,y-o.y)>o.r*o.s+37)return{x:x,y:y};
  }return{x:P.x+Math.cos(a)*r*.65,y:P.y+Math.sin(a)*r*.65};}
  function placeLeg(r){
    var a=r.heading+(r.step?Math.sin((r.step+1)*1.7+r.id)*.63:0);
    r.points=[routePoint(a-.76,112),routePoint(a+.76,Math.min(184,W*.35))];
    r.points[0].deep=false;r.points[1].deep=true;
  }
  function updPatrol(dt,boss){
    if(!patrol)return;
    var r=patrol.run;
    if(!r){
      var id=patrol.index;if(id>=LOGS.length||time<LOGS[id].at||boss)return;
      patrol.index++;patrol.seen++;r=patrol.run={id:id,deep:0,step:0,left:12,heading:P.mv>.1?P.a:[-.9,1.8,-2.3][id],points:[]};placeLeg(r);return;
    }
    r.left-=dt;
    if(r.left<=0){patrol.note='신호 소실 · 생존을 계속하세요';patrol.noteUntil=time+2.6;patrol.run=null;return;}
    for(var i=0;i<2;i++){var p=r.points[i];if(Math.hypot(P.x-p.x,P.y-p.y)>32)continue;
      if(p.deep)r.deep++;r.step++;r.heading=Math.atan2(p.y-P.y,p.x-P.x);
      fx.ring(p.x-cam.x,p.y-cam.y,p.deep?'#e9b66c':'#99d4d2',44,.3);A.sfx('tick',p.deep ? .92 : 1.12);
      if(r.step<3){placeLeg(r);return;}
      var grade=r.deep===3?2:r.deep?1:0;patrol.done++;if(grade)patrol.found++;
      if(grade>patrol.grades[r.id]){patrol.grades[r.id]=grade;A.set(LOG_KEY,JSON.stringify(patrol.grades));showArchive();}
      patrol.note=grade?(grade===2?'원본':'단편')+' 회수 · '+LOGS[r.id].line:'순찰 완료 · 깊은 표식에서 기록 발견';
      patrol.noteUntil=time+4.8;patrol.run=null;return;
    }
  }
  function signalGlyph(c,x,y,r,deep){
    c.save();c.translate(x,y);c.lineWidth=2.7;c.lineJoin='miter';c.beginPath();
    if(deep){c.moveTo(0,-r);c.lineTo(r*.77,0);c.lineTo(0,r);c.lineTo(-r*.77,0);c.closePath();c.stroke();c.beginPath();c.moveTo(0,-r*.45);c.lineTo(r*.35,0);c.lineTo(0,r*.45);c.lineTo(-r*.35,0);c.closePath();}
    else {c.moveTo(-r*.70,r*.35);c.lineTo(0,-r*.42);c.lineTo(r*.70,r*.35);}
    c.stroke();c.restore();
  }
  function drawPatrolWorld(c){
    var r=patrol&&patrol.run;if(!r)return;
    r.points.forEach(function(p){
      var tx=p.x,ty=p.y,col=p.deep?'#f0b66e':'#adedeb',d=Math.hypot(tx-P.x,ty-P.y);
      c.save();c.strokeStyle=p.deep?'rgba(235,178,109,.45)':'rgba(157,215,211,.42)';c.lineWidth=1.4;c.setLineDash([4,8]);
      if(d<370&&d>54){var ux=(tx-P.x)/d,uy=(ty-P.y)/d;c.beginPath();c.moveTo(P.x+ux*42,P.y+uy*42);c.lineTo(tx-ux*26,ty-uy*26);c.stroke();}
      c.setLineDash([]);c.fillStyle='rgba(10,20,24,.84)';c.beginPath();c.ellipse(tx,ty+1,21,10,0,0,TAU);c.fill();
      c.strokeStyle=col;c.lineWidth=1.8;c.beginPath();c.ellipse(tx,ty,23,11.5,0,0,TAU);c.stroke();
      c.fillStyle='#273337';c.strokeStyle='#7d8984';c.beginPath();c.moveTo(tx-9,ty-2);c.lineTo(tx-7,ty-26);c.lineTo(tx+5,ty-32);c.lineTo(tx+9,ty-3);c.closePath();c.fill();c.stroke();
      c.strokeStyle=col;signalGlyph(c,tx,ty-19,6.5,p.deep);
      c.font='700 '+Math.max(14,11/Math.max(.4,S.cssScale||1))+'px '+FT;c.textBaseline='middle';c.textAlign='center';c.lineWidth=4;c.strokeStyle='rgba(9,17,20,.95)';c.fillStyle=col;
      var label=p.deep?'깊은 신호':'가까운 신호';c.strokeText(label,tx,ty+22);c.fillText(label,tx,ty+22);c.restore();
    });
  }
  function drawPatrolStrip(c){
    if(!patrol)return;var r=patrol.run,nt=patrol.noteUntil>time;if(!r&&!nt)return;
    var msg=r?LOGS[r.id].site+'   '+r.step+'/3   ·   '+Math.ceil(r.left)+'초':patrol.note;
    var detail=r?'선택 · 깊은 신호 1곳은 단편, 3곳은 원본':'야간 순찰 기록';
    // Logical pixels scale with the game; this copy needs a physical size floor on narrow/short phones.
    var sc=Math.max(.4,S.cssScale||1),titlePx=Math.max(16,13/sc),subPx=Math.max(13,11/sc),gap=4/sc,pad=5/sc,
      titleFont='700 '+titlePx+'px '+FT,subFont='600 '+subPx+'px '+FT;
    c.save();c.font=titleFont;var tw=c.measureText(msg).width;c.font=subFont;
    var width=Math.min(W-20/sc,Math.max(188,Math.max(tw,c.measureText(detail).width)+25/sc)),x=(W-width)/2,y=TOP+(land?52:58),h=pad*2+titlePx+subPx+gap;
    c.fillStyle='rgba(17,27,31,.91)';c.fillRect(x,y,width,h);c.fillStyle=r&&r.left<4?'#ed956c':'#a9c4ba';c.fillRect(x,y,3,h);
    c.textAlign='center';c.textBaseline='middle';c.font=titleFont;c.fillStyle='#e9e7db';c.fillText(msg,W/2,y+pad+titlePx/2,width-12/sc);
    c.font=subFont;c.fillStyle='#cedad2';c.fillText(detail,W/2,y+pad+titlePx+gap+subPx/2,width-12/sc);
    if(r){c.fillStyle='#deb277';c.fillRect(x+3,y+h-2,(width-3)*Math.max(0,r.left/12),2);}c.restore();
  }

  /* ---------- 모닥불: 불을 붙이면 체력과 보물 ---------- */
  function updFire(dt) {
    if (!fire) { fireT -= dt; if (fireT <= 0) { var a = Math.random() * TAU, i; fire = { x: P.x + Math.cos(a) * 640, y: P.y + Math.sin(a) * 640, k: 0, lit: 0, t: 0 }; for (i = 0; i < 6; i++) { var p = near4(fire.x, fire.y); if (p) fire.x += 120; } S.banner('꺼진 모닥불', '화살표를 따라가 불을 붙이세요'); A.sfx('ding'); } return; }
    fire.t += dt; var d = Math.hypot(P.x - fire.x, P.y - fire.y);
    if (fire.lit) { fire.lit -= dt; if (d < 130 && P.hp < P.max && (fire.h = (fire.h || 0) + dt) > 4) { fire.h = 0; P.hp++; fx.text(W / 2, H / 2 - 60, '체력 +1', '#ffb0a0', 20); A.sfx('power'); } if (fire.lit <= 0 || d > 1300) { fire = null; fireT = 34; } return; }
    if (d < 92) { fire.k += dt / 2.6; if (Math.random() < dt * 12) A.sfx('tick', 0.8 + fire.k); if (fire.k >= 1) { fire.lit = 14; score += 800; flash(fire.x, fire.y, 2); rings.push({ x: fire.x, y: fire.y, r: 0, max: 320, t: 0, hit: [], d: 40 + time * 0.12 }); chests.push({ x: fire.x + 52, y: fire.y + 20, t: 0 }); if (P.hp < P.max) P.hp++; fx.shake(8, 0.35); A.sfx('svFire'); A.vibrate([30, 30, 60]); S.banner('불이 붙었어요!', '불 곁에 있으면 체력이 찹니다'); } } else fire.k = Math.max(0, fire.k - dt * 0.3);
    if (d > 1500) { fire = null; fireT = 12; }
  }

  /* ---------- 매 프레임 ---------- */
  function update(dt) {
    fx.update(dt); if (choosing) { chT += dt; return; } if (stopT > 0) { stopT -= dt; return; } var r = dt; if (slo > 0) { slo -= dt; dt *= 0.35; } flash3 = Math.max(0, flash3 - r * 3.4); var i, j, b, f, d, dx, dy;
    for (i = bodies.length - 1; i >= 0; i--) { b = bodies[i]; b.t += dt; if (b.t > b.d) { bodies.splice(i, 1); continue; } b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vz -= 760 * dt; if (b.z < 0) { b.z = 0; b.vz *= -0.4; b.vx *= 0.6; b.vy *= 0.6; } b.r += b.vr * dt; }
    for (i = dust.length - 1; i >= 0; i--) if ((dust[i].t += dt) > dust[i].d) dust.splice(i, 1);
    for (i = beams.length - 1; i >= 0; i--) if ((beams[i].t += dt) > beams[i].d) beams.splice(i, 1);
    if (dyingT > 0) { dyingT -= r; if (dyingT <= 0) over(false); return; }
    if (winT > 0) { winT -= r; for (i = foes.length - 1; i >= 0; i--) if (Math.random() < 0.2) { foes[i].hp = 0; kill(foes[i], i); } move(dt); gather(dt); if (winT <= 0) over(true); hud(); return; }
    time += dt; dps = A.lerp(dps, dSum / dt, dt / 12); dSum = 0; move(dt);
    // 적 불러오기
    var boss = foes.some(function (q) { return q.tp === 'boss'; }); spawnT -= dt; if (spawnT <= 0 && foes.length < (boss ? 80 : 170)) { j = 1 + Math.floor(time / 44); for (i = 0; i < j; i++) spawn(); spawnT = Math.max(0.2, 0.74 - time / 800) * (boss ? 1.8 : 1); }
    if (time > [150, 300, 450][bossN]) { bossN++; f = spawn('boss', { k: 0.66 }); f.cd = 1.8; S.banner(BOSS_N[bossN - 1], bossN === 3 ? '쓰러뜨리면 새벽이 옵니다' : '큰 놈이 나타났어요'); A.sfx('bigboom'); fx.shake(9, 0.5); A.music.mood('boss'); }
    else if (time > 80 + 120 * eliteN && !boss) { eliteN++; f = spawn('elite', { k: 0.66 }); f.cd = 1.4; S.banner('철낫 집행자', '보물 상자를 지니고 있어요'); A.sfx('warn'); }
    evT -= dt; if (evT <= 0 && !boss) { events(); evT = 46; } updFire(dt); updPatrol(dt,boss); weapons(dt);
    for (i = shots.length - 1; i >= 0; i--) { b = shots[i]; b.x += b.vx * dt; b.y += b.vy * dt; if ((b.life -= dt) <= 0) shots.splice(i, 1); }
    for (i = flies.length - 1; i >= 0; i--) {
      b = flies[i]; b.life -= dt; if (!b.g || b.g.hp <= 0) b.g = near(b, 520); if (b.g) { var ta = Math.atan2(b.g.y - b.y, b.g.x - b.x), ca = Math.atan2(b.vy, b.vx), da = ((ta - ca + Math.PI * 3) % TAU) - Math.PI, sp = Math.min(620, Math.hypot(b.vx, b.vy) + 380 * dt); ca += A.clamp(da, -7.5 * dt, 7.5 * dt); b.vx = Math.cos(ca) * sp; b.vy = Math.sin(ca) * sp; }
      b.x += b.vx * dt; b.y += b.vy * dt; if (b.life <= 0) { flies.splice(i, 1); continue; } if (b.g && Math.hypot(b.x - b.g.x, b.y - b.g.y) < b.g.r + 9) { hurt(b.g, b.d, 60, b.vx / 600, b.vy / 600); fx.burst(b.x - cam.x, b.y - cam.y, '#e9ff9a', 6, 140, 0.3, 2.4); flies.splice(i, 1); }
    }
    for (i = foes.length - 1; i >= 0; i--) {
      f = foes[i]; f.t += dt; f.born += dt; if (f.hit > 0) f.hit -= dt; if (f.bcd > 0) f.bcd -= dt; if (f.slow > 0) f.slow -= dt; var prevX=f.x,prevY=f.y,rushing=f.chg>0; ai(f, dt); if(rushing)crossEvade(prevX,prevY,f.x,f.y,f.r+12); f.x += f.kx * dt; f.y += f.ky * dt; f.kx *= Math.max(0, 1 - dt * 8); f.ky *= Math.max(0, 1 - dt * 8); if (f.tp !== 'boss') pushOut(f, f.r * 0.5);
      for (j = shots.length - 1; j >= 0; j--) { b = shots[j]; dx = b.x - f.x; dy = b.y - f.y; d = f.r + 8; if (dx * dx + dy * dy < d * d && b.h !== f) { hurt(f, b.d, 70, Math.cos(b.a), Math.sin(b.a)); b.h = f; if (b.p > 0) b.p--; else shots.splice(j, 1); if (f.hp <= 0) break; } }
      for (j = rings.length - 1; j >= 0; j--) { b = rings[j]; if (b.hit.indexOf(f) >= 0) continue; dx = f.x - b.x; dy = f.y - b.y; d = Math.hypot(dx, dy); if (d < b.r + 14) { b.hit.push(f); hurt(f, b.d, 260, dx / (d || 1), dy / (d || 1)); f.slow = 1.6; } }
      if (f.hp <= 0) { kill(f, i); if (winT > 0) return; continue; }
      dx = f.x - P.x; dy = f.y - P.y; d = Math.hypot(dx, dy) || 1; if (d < f.r + 12 && P.inv <= 0 && P.dashT <= 0) { var bg = f.tp === 'boss' || f.tp === 'elite'; hurtMe(f.tp === 'boss' && f.chg > 0 ? 2 : 1); if (P.hp <= 0) return; if (bg) { P.inv = 1.6; P.x -= dx / d * 60; P.y -= dy / d * 60; f.chg = 0; f.tele = 0; f.cd = 1.6; } }
      if (d > 1050 && f.tp !== 'boss' && f.tp !== 'elite') { foes.splice(i, 1); } else if (d > 900) { f.x = P.x - dx * 0.7; f.y = P.y - dy * 0.7; }
    }
    // 서로 겹치지 않게 살짝 밀기
    for (i = 0; i < foes.length; i++) { f = foes[i]; b = foes[(i + 1 + Math.floor(time * 60) % Math.max(1, foes.length - 1)) % foes.length]; if (b && b !== f) { dx = f.x - b.x; dy = f.y - b.y; d = Math.hypot(dx, dy); j = (f.r + b.r) * 0.85; if (d < j && d > 0.1) { f.x += dx / d * 3; f.y += dy / d * 3; } } }
    for (i = seeds.length - 1; i >= 0; i--) { b = seeds[i]; var oldX=b.x,oldY=b.y; b.x += b.vx * dt; b.y += b.vy * dt; if ((b.life -= dt) <= 0) { seeds.splice(i, 1); continue; } var pr = near4(b.x, b.y); if (pr && pr.r && Math.hypot(b.x - pr.x, b.y - pr.y) < pr.r * pr.s) { puff(b.x, b.y, 18, '#ffb0c8', 0.3); seeds.splice(i, 1); continue; } crossEvade(oldX,oldY,b.x,b.y,15); if (Math.hypot(b.x - P.x, b.y - P.y) < 15 && P.inv <= 0 && P.dashT <= 0) { seeds.splice(i, 1); hurtMe(1); if (P.hp <= 0) return; } }
    for (i = rings.length - 1; i >= 0; i--) { b = rings[i]; b.t += dt; b.r += (b.max - b.r) * Math.min(1, 7 * dt); if (b.t > 0.62) rings.splice(i, 1); }
    gather(dt); hud();
  }
  var dSum = 0, dps = 0; // 요즘 1초에 주는 피해: 거인의 체력을 여기에 맞춰 싸움이 너무 짧지 않게 함
  function move(dt) {
    var tx = 0, ty = 0, q = joy || null, d; if (q) { tx = q.dx; ty = q.dy; } else if (drag) { tx = drag.x - drag.sx; ty = drag.y - drag.sy; d = Math.hypot(tx, ty); if (d > 8) { var m = Math.min(1, d / 60) / d; tx *= m; ty *= m; } else tx = ty = 0; }
    var kx = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0), ky = (keys.ArrowDown || keys.s ? 1 : 0) - (keys.ArrowUp || keys.w ? 1 : 0); if (kx || ky) { d = Math.hypot(kx, ky); tx = kx / d; ty = ky / d; }
    var sp = 215 * Math.pow(1.12, lv('speed')); P.mv = Math.hypot(tx, ty); if (P.mv > 0.05) { P.dx = tx / P.mv; P.dy = ty / P.mv; P.a = Math.atan2(ty, tx); P.walk += P.mv * sp * dt; } if (tut && P.mv > 0.1) { tutT += dt; if (tutT > 1.2) { tut = 0; A.set('neowa_survivor_tut', '1'); } }
    if (P.dashT > 0) { P.dashT -= dt; P.x += P.ddx * 780 * dt; P.y += P.ddy * 780 * dt; if (Math.random() < 0.7) puff(P.x, P.y + 6, 20, '#c8bca0', 0.35); } else { P.x += tx * sp * dt; P.y += ty * sp * dt; } pushOut(P, 12);
    if (P.dashCd > 0) P.dashCd -= dt; if (P.inv > 0) P.inv -= dt; if (comboT > 0 && (comboT -= dt) <= 0) combo = 0; if (feverT > 0) feverT -= dt;
    if(evade && (evade.left-=dt)<=0)evade=null;
    cam.x = A.lerp(cam.x, P.x - W / 2 + P.dx * P.mv * 26, Math.min(1, dt * 6)); cam.y = A.lerp(cam.y, P.y - H / 2 + (land ? 0 : 20) + P.dy * P.mv * 26, Math.min(1, dt * 6));
  }
  function gather(dt) {
    var i, g, d, R = (155 + 85 * lv('magnet')) * (feverT > 0 ? 1.7 : 1) * (winT > 0 ? 9 : 1); for (i = gems.length - 1; i >= 0; i--) { g = gems[i]; g.t += dt; d = Math.hypot(P.x - g.x, P.y - g.y) || 0.01; if (d < R || g.on) { g.on = 1; g.s = (g.s || 60) + 900 * dt; g.x += (P.x - g.x) / d * Math.min(d, g.s * dt); g.y += (P.y - g.y) / d * Math.min(d, g.s * dt); } if (d < 20) { gems.splice(i, 1); xp += g.v * (1 + 0.15 * lv('xp')); score += g.v * 2; A.sfx('svSeed', 1 + Math.min(12, combo) * 0.03); if (xp >= need && !choosing && winT <= 0) levelUp(); } else if (d > 1300) gems.splice(i, 1); }
    for (i = hearts.length - 1; i >= 0; i--) { g = hearts[i]; g.t += dt; d = Math.hypot(P.x - g.x, P.y - g.y); if (d < 32) { hearts.splice(i, 1); if (P.hp < P.max) P.hp++; score += 60; fx.text(P.x - cam.x, P.y - cam.y - 50, '체력 +1', '#ffb0a0', 20); A.sfx('power'); } else if (d > 1300) hearts.splice(i, 1); }
    for (i = chests.length - 1; i >= 0; i--) { g = chests[i]; g.t += dt; d = Math.hypot(P.x - g.x, P.y - g.y); if (d < 38 && g.t > 0.5) { chests.splice(i, 1); openChest(g); } }
  }
  function seed(f, a, v, big) { seeds.push({ x: f.x + Math.cos(a) * f.r * 0.8, y: f.y + Math.sin(a) * f.r * 0.8, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 4.2, b: big }); }
  function ai(f, dt) {
    var dx = P.x - f.x, dy = P.y - f.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, sp = f.sp * (f.slow > 0 ? 0.42 : 1), i, a = Math.atan2(uy, ux), da = ((a - f.a + Math.PI * 3) % TAU) - Math.PI; if (f.chg <= 0) f.a += da * Math.min(1, dt * 7);
    if (f.tp === 'ranged') { if (d > f.keep + 40) { f.x += ux * sp * dt; f.y += uy * sp * dt; } else if (d < f.keep - 40) { f.x -= ux * sp * dt; f.y -= uy * sp * dt; } f.cd -= dt; if (f.aim > 0) { f.aim -= dt; if (f.aim <= 0) { seed(f, a, 235); if (time > 240) { seed(f, a + 0.2, 235); } A.sfx('pop', 0.7, pan(f.x)); f.cd = A.rand(2.2, 3); } } else if (f.cd <= 0 && d < 560) f.aim = 0.65; return; }
    var big = f.tp === 'boss' || f.tp === 'elite'; if (f.tp === 'fast' || big) {
      if (f.chg > 0) { f.chg -= dt; f.x += f.cx * f.sp * (big ? 5.4 : 3.5) * dt; f.y += f.cy * f.sp * (big ? 5.4 : 3.5) * dt; if (Math.random() < 0.4) puff(f.x, f.y, big ? 40 : 16, '#c8bca0', 0.4); if (f.chg <= 0) { f.cd = big ? 1.3 : A.rand(1.4, 2.2); if (big) { fx.shake(6, 0.2); } } return; }
      if (f.tele > 0) { f.tele -= dt; if (f.tele > 0.18) { f.cx = ux; f.cy = uy; } if (f.tele <= 0) { f.chg = big ? 0.55 : 0.34; A.sfx('whoosh', big ? 0.8 : 1.2, pan(f.x)); } return; }
      f.cd -= dt; f.x += ux * sp * dt; f.y += uy * sp * dt; if (!big) { if (d < 300 && f.cd <= 0) {f.cx=ux;f.cy=uy;f.tele=0.55;} return; }
      if (f.cd <= 0) {
        var B = f.tp === 'boss', rage = B && f.hp < f.mhp * 0.4; f.cd = (B ? 2.5 : 3.2) * (rage ? 0.7 : 1); f.slam = 0.5; var p = Math.floor(Math.random() * (B ? 4 : 2)); if (p === 0) {f.cx=ux;f.cy=uy;f.tele=0.8;}
        else if (p === 1) { var n = B ? 14 + f.n * 3 : 10; for (i = 0; i < n; i++) seed(f, a + i / n * TAU, 195, 1); A.sfx('boom', 1.3, pan(f.x)); fx.shake(5, 0.2); } else if (p === 2) { for (i = 0; i < 4 + f.n; i++) spawn(Math.random() < 0.5 ? 'fast' : 'grunt', { a: Math.random() * TAU, k: 0.35 }); A.sfx('charge', 0.8); } else { for (i = -3; i <= 3; i++) seed(f, a + i * 0.16, 250 + Math.abs(i) * -12, 1); A.sfx('boom', 1.5, pan(f.x)); }
      } if (f.slam > 0) f.slam -= dt; return;
    }
    f.x += ux * sp * dt; f.y += uy * sp * dt;
  }
  function over(won) {
    var report = [['버틴 시간', fmtT(time)], ['쓰러뜨린 적', A.fmt(kills)], ['레벨 · 진화', lvl + ' · ' + evoN], ['최고 연속 · 정밀 회피', comboBest + ' · ' + precision + '회']];
    if (patrol.seen) report.push(['이번 순찰', patrol.done + '회 완주 · 기록 ' + patrol.found + '장']);
    S.gameOver(score, report, won ? { kick: '새벽까지 버텼어요!', win: true } : { kick: '새벽까지 ' + fmtT(Math.max(0, NIGHT - time)) + ' 남았어요' });
  }
  /* ---------- 땅 무늬 (이어 붙는 512x512, 3D도 같이 씀) ---------- */
  function cv(w, h, f) { var c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
  var groundC = null;
  function ground() {
    if (groundC) return groundC; var h = function (n) { return rnd(n, 3.7, 9); };
    return (groundC = cv(1024, 1024, function (x, w) {
      // 한 장을 한 번만 그린 뒤 반복. 젖은 판암, 얕은 물골과 그을린 풀잎.
      x.fillStyle='#44524f'; x.fillRect(0,0,w,w);
      function tile(px,py,r,paint){for(var u=-1;u<=1;u++)for(var v=-1;v<=1;v++){
        var X=px+u*w,Y=py+v*w;if(X+r<0||Y+r<0||X-r>w||Y-r>w)continue;
        x.save();x.translate(X,Y);paint();x.restore();}}
      var i,j;
      for(i=0;i<66;i++){let R=40+h(i+6)*119;
        tile(h(i)*w,h(i+180)*w,R,function(){var g=x.createRadialGradient(0,0,3,0,0,R);
          g.addColorStop(0,i%4===0?'rgba(153,146,112,.25)':'rgba(23,38,46,.32)');g.addColorStop(1,'rgba(24,40,46,0)');x.fillStyle=g;x.fillRect(-R,-R,2*R,2*R);});}
      for(i=0;i<49;i++){tile(h(i+900)*w,h(i+610)*w,124,function(){x.rotate(h(i+500)*1.1-.5);x.lineJoin='bevel';
        x.beginPath();x.moveTo(-80,-10);for(j=1;j<8;j++)x.lineTo(-80+j*19,Math.sin(j*.7+i)*9+h(i*23+j)*12);
        x.strokeStyle='rgba(18,32,36,.36)';x.lineWidth=3.8;x.stroke();x.translate(0,2.6);x.strokeStyle='rgba(165,179,165,.19)';x.lineWidth=1.3;x.stroke();});}
      for(i=0;i<1700;i++){tile(h(i+12000)*w,h(i+6000)*w,18,function(){x.rotate(h(i+2)*2.3); var n=2+h(i+63)*6;
        x.fillStyle=['#4c5b56','#53625d','#394945','#41504d','#667069'][i%5];x.beginPath();x.moveTo(-n,0);x.lineTo(-n*.38,-2.6);x.lineTo(n,-1.4);x.lineTo(n*.38,2.1);x.closePath();x.fill();});}
      for(i=0;i<180;i++){tile(h(i+1234)*w,h(i+897)*w,20,function(){x.rotate(h(i+100)*4);x.strokeStyle='rgba(26,42,43,.65)';x.lineWidth=2;x.beginPath();
        x.moveTo(-7,10);x.lineTo(1,-2);x.lineTo(3,-12);x.moveTo(-3,5);x.lineTo(-7,-5);x.moveTo(1,-2);x.lineTo(9,-6);x.stroke();});}
    }));
  }

  /* ---------- 2D 그림: 3D 모델을 미리 찍어 둔 그림 한 장 ---------- */
  // 한 칸 192px. 이름: [칸 번호, 한 칸이 나타내는 크기]. 바닥 점은 칸의 가로 가운데, 세로 72% 자리
  var AT = { hero: [0, 116], grunt: [1, 80], fast: [2, 90], ranged: [3, 90], tank: [4, 130], elite: [5, 190], boss1: [6, 330], boss2: [7, 330], boss3: [8, 380], tree: [9, 230], rock: [10, 130], stump: [11, 110], bush: [12, 120], pumpkin: [13, 120], fence: [14, 130], flower: [15, 110], ring: [16, 110], gem: [17, 50], chest: [18, 90], axe: [19, 60], camp: [20, 150], heart: [21, 60], lit: [22, 150] };
  var atlas = new Image(), atOk = false, atW = null; atlas.onload = function () { atOk = true; }; atlas.src = 'art/atlas.webp?v=2';
  function white() { return atW || (atW = cv(atlas.width, atlas.height, function (x) { x.drawImage(atlas, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(255,250,235,.85)'; x.fillRect(0, 0, atlas.width, atlas.height); })); }
  function spr(c, n, x, y, flip, s, rot, hit) {
    var a = AT[n], u = a[1] * (s || 1), sx = a[0] % 6 * 192, sy = Math.floor(a[0] / 6) * 192; c.save(); c.translate(x, y); if (flip) c.scale(-1, 1); if (rot) { c.translate(0, -u * 0.18); c.rotate(rot); c.translate(0, u * 0.18); }
    if (atOk) c.drawImage(hit ? white() : atlas, sx, sy, 192, 192, -u / 2, -u * 0.72, u, u); else { c.fillStyle = '#c8a070'; c.beginPath(); c.arc(0, -u * 0.12, u * 0.18, 0, TAU); c.fill(); } c.restore();
  }
  function shade(c, x, y, r) { c.fillStyle = 'rgba(14,20,24,.34)'; c.beginPath(); c.ellipse(x + r * 0.25, y + r * 0.1, r, r * 0.6, 0, 0, TAU); c.fill(); }
  var PNAME = ['tree', 'rock', 'stump', 'bush', 'pumpkin', 'fence', 'flower', 'ring'];
  function eachProp(m, f) { var x0 = Math.floor((cam.x - m) / CELL), x1 = Math.floor((cam.x + W + m) / CELL), y0 = Math.floor((cam.y - m) / CELL), y1 = Math.floor((cam.y + H + m * 1.6) / CELL), i, j, p; for (j = y0; j <= y1; j++) for (i = x0; i <= x1; i++) { p = propAt(i, j); if (p) f(p); } }
  function draw2D(c) {
    var g = ground(), i, f, L = [], t = S.time, ox = -(((cam.x % 512) + 512) % 512), oy = -(((cam.y % 512) + 512) % 512), x, y; for (y = oy; y < H; y += 512) for (x = ox; x < W; x += 512) c.drawImage(g, x, y, 512, 512);
    c.save(); c.translate(-cam.x, -cam.y); rings.forEach(function (r) { c.globalAlpha = 1 - r.t / 0.62; c.strokeStyle = '#ffe2a0'; c.lineWidth = 9; c.beginPath(); c.arc(r.x, r.y, r.r, 0, TAU); c.stroke(); }); c.globalAlpha = 1;
    eachProp(120, function (p) { L.push([p.y, function () { if (p.r) shade(c, p.x, p.y, p.r * 1.2); spr(c, PNAME[p.k], p.x, p.y, p.a > 3, p.s); }]); });
    foes.forEach(function (f) { if (Math.abs(f.x - cam.x - W / 2) > W / 2 + 160 || Math.abs(f.y - cam.y - H / 2) > H / 2 + 200) return; L.push([f.y, function () { var h = Math.abs(Math.sin(f.t * (f.tp === 'fast' ? 9 : 5.5))) * (f.tp === 'tank' || f.tp === 'boss' ? 3 : 7); shade(c, f.x, f.y, f.r); spr(c, f.tp === 'boss' ? 'boss' + f.n : f.tp, f.x + (f.tele > 0 ? A.rand(-2, 2) : 0), f.y - h, Math.cos(f.a) > 0, 1, 0, f.hit > 0.05); }]); });
    bodies.forEach(function (b) { L.push([b.y, function () { c.globalAlpha = Math.min(1, (b.d - b.t) * 4); spr(c, b.tp === 'boss' ? 'boss' + b.n : b.tp, b.x, b.y - b.z, false, 1, b.r); c.globalAlpha = 1; }]); });
    gems.forEach(function (q) { spr(c, 'gem', q.x, q.y - Math.abs(Math.sin(t * 4 + q.x)) * 5, false, q.v > 3 ? 1.5 : q.v > 1 ? 1.2 : 0.9); }); hearts.forEach(function (q) { spr(c, 'heart', q.x, q.y - 4 - Math.sin(t * 5) * 3); }); chests.forEach(function (q) { L.push([q.y, function () { shade(c, q.x, q.y, 18); spr(c, 'chest', q.x, q.y); }]); });
    if (fire) L.push([fire.y, function () { spr(c, fire.lit ? 'lit' : 'camp', fire.x, fire.y); }]);
    if (P && (dyingT <= 0 || dyingT > 1.2) && !(P.inv > 0 && P.inv < 9 && Math.floor(P.inv * 14) % 2)) L.push([P.y, function () { shade(c, P.x, P.y, 14); spr(c, 'hero', P.x, P.y - Math.abs(Math.sin(P.walk * 0.05)) * 5, Math.cos(P.aim) > 0, 1, P.dashT > 0 ? (0.18 - P.dashT) * 30 : 0); }]);
    L.sort(function (a, b) { return a[0] - b[0]; }); for (i = 0; i < L.length; i++) L[i][1]();
    blades.forEach(function (b) { spr(c, 'axe', b.x, b.y, b.j, 1, time * 16 + b.a); });
    shots.forEach(function (b) { c.save(); c.translate(b.x, b.y - 12); c.rotate(b.a); c.fillStyle = '#e8d2a0'; c.fillRect(-15, -1.5, 24, 3); c.fillStyle = '#dfe6ee'; c.beginPath(); c.moveTo(15, 0); c.lineTo(6, -4.5); c.lineTo(6, 4.5); c.fill(); c.restore(); });
    seeds.forEach(function (b) { shade(c, b.x, b.y, 7); c.fillStyle = b.b ? '#ffb472' : '#e99d86'; c.beginPath(); c.arc(b.x, b.y - 10, b.b ? 9 : 7.5, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(b.x - 2.5, b.y - 13, 2.6, 0, TAU); c.fill(); });
    c.restore();
    // 밤의 어둠: 등불 둘레만 밝게
    var k = night(), hx = P ? P.x - cam.x : W / 2, hy = P ? P.y - cam.y : H / 2, q = c.createRadialGradient(hx, hy, 60, hx, hy, Math.max(W, H) * 0.62); q.addColorStop(0, 'rgba(255,190,110,' + 0.12 * k + ')'); q.addColorStop(0.35, 'rgba(18,26,66,' + 0.22 * k + ')'); q.addColorStop(1, 'rgba(10,14,44,' + 0.62 * k + ')'); c.fillStyle = q; c.fillRect(0, 0, W, H); if (tod() > 0.86 || !P) { c.fillStyle = 'rgba(255,170,120,.10)'; c.fillRect(0, 0, W, H); }
  }
  function tod() { return winT > 0 ? A.lerp(1, 0.93, winT / 4.2) : Math.min(0.93, time / NIGHT * 0.93); }
  // 어둠 정도: 해 질 녘 → 한밤 → 새벽
  function night() { var q = tod(); return q < 0.16 ? 0.35 + q / 0.16 * 0.65 : q < 0.72 ? 1 : Math.max(0, 1 - (q - 0.72) / 0.28); }

  /* ---------- 3D 장면이 쓰는 상태 ---------- */
  var V = {};
  function view() {
    V.W = W; V.H = H; V.land = land; V.cx = cam.x; V.cy = cam.y; V.time = S.time; V.tod = tod(); V.night = night(); V.ground = ground(); V.P = P; V.foes = foes; V.bodies = bodies; V.shots = shots; V.seeds = seeds; V.gems = gems; V.hearts = hearts; V.chests = chests; V.blades = blades; V.beams = beams; V.rings = rings; V.fire = fire; V.eachProp = eachProp; V.gt = time; V.fl = flash3; V.fx = flashX; V.fy = flashY; V.fever = feverT > 0; V.dead = dyingT > 0 && dyingT < 1.2; V.playing = S.state === 'playing' || S.state === 'paused'; V.over = S.state === 'over' && P && P.hp <= 0; V.flies = flies; V.choosing = choosing; return V;
  }
  var DC = {}; function dot(col) { return DC[col] || (DC[col] = cv(64, 64, function (x) { var g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.5, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, 64, 64); })); }
  var FT = '"Pretendard Variable",system-ui';
  function pill(c, m, x, y, z) { c.font = '700 ' + z + 'px ' + FT; c.textAlign = 'center'; c.textBaseline = 'middle'; var w = c.measureText(m).width + z * 2; c.fillStyle = 'rgba(28,30,44,.86)'; A.rr(c, x - w / 2, y - z * 1.1, w, z * 2.2, z * 1.1); c.fill(); c.strokeStyle = 'rgba(255,217,138,.75)'; c.lineWidth = 1.6; c.stroke(); c.fillStyle = '#fff6e2'; c.fillText(m, x, y + 1); }

  function render(c) {
    var o = fx.offset(), t = S.time, on3 = G3.draw(c, fx), i, b, k; c.save(); c.translate(o[0] * (on3 ? 0.5 : 1), o[1] * (on3 ? 0.5 : 1)); if (!on3) draw2D(c); c.save(); c.translate(-cam.x, -cam.y);
    if (P && !choosing && S.state !== 'ready' && dyingT <= 0 && winT <= 0) drawPatrolWorld(c);
    // 예고선과 체력 막대
    for (i = 0; i < foes.length; i++) {
      b = foes[i]; var big = b.tp === 'boss' || b.tp === 'elite'; if (b.tele > 0) { k = 1 - b.tele / (big ? 0.8 : 0.55); var len = b.sp * (big ? 5.4 * .55 : 3.5 * .34), wd = b.r * (big ? 1.7 : 1.5), a = Math.atan2(b.cy, b.cx); c.save(); c.translate(b.x, b.y); c.rotate(a); c.fillStyle = 'rgba(255,90,60,' + (0.12 + 0.2 * k) + ')'; A.rr(c, 0, -wd / 2, len, wd, wd / 2); c.fill(); c.fillStyle = 'rgba(255,120,70,.42)'; A.rr(c, 0, -wd / 2, Math.max(wd, len * k), wd, wd / 2); c.fill(); c.lineWidth=2.2; c.strokeStyle=b.tele<=.18?'#ffddae':'#ec9275'; c.beginPath();
        for (var cx=24;cx<len-8;cx+=38) {c.moveTo(cx-5,-wd*.30);c.lineTo(cx+3,0);c.lineTo(cx-5,wd*.30);} c.stroke(); c.restore(); }
      if (b.aim > 0) { c.strokeStyle = 'rgba(233,174,247,' + (0.8 - b.aim * 0.6) + ')'; c.lineWidth = 2.5; c.setLineDash([7, 9]); c.beginPath(); c.moveTo(b.x, b.y - 8); c.lineTo(b.x + (P.x-b.x)*.96, b.y + (P.y-b.y)*.96); c.stroke(); c.setLineDash([]); }
      if (b.tp === 'tank' && b.hp < b.mhp) { c.fillStyle = 'rgba(20,20,30,.6)'; A.rr(c, b.x - 24, b.y - 62, 48, 6, 3); c.fill(); c.fillStyle = '#ffb060'; A.rr(c, b.x - 23, b.y - 61, 46 * Math.max(0.05, b.hp / b.mhp), 4, 2); c.fill(); }
    }
    for (i = 0; i < dust.length; i++) { b = dust[i]; k = b.t / b.d; c.globalAlpha = 0.55 * (1 - k); var s = b.s * (0.7 + k * 0.9); c.drawImage(dot(b.c), b.x - s, b.y - 8 - s - k * 14, s * 2, s * 2); } c.globalAlpha = 1;
    // 번개, 햇살 창
    for (i = 0; i < beams.length; i++) {
      b = beams[i]; k = 1 - b.t / b.d; if (b.k === 0) { c.lineJoin = 'round'; for (var pass = 0; pass < 2; pass++) { c.strokeStyle = pass ? 'rgba(255,255,255,' + k + ')' : 'rgba(150,190,255,' + 0.7 * k + ')'; c.lineWidth = pass ? 2.4 : 9 * k + 2; c.beginPath(); for (var j = 0; j < b.pts.length - 1; j++) { var p = b.pts[j], q = b.pts[j + 1], n = j ? 5 : 9, m; if (!j) c.moveTo(p[0], p[1]); for (m = 1; m <= n; m++) { var w = m === n ? 0 : 17; c.lineTo(A.lerp(p[0], q[0], m / n) + (rnd(m, j, b.s + Math.floor(b.t * 30)) - 0.5) * w * 2, A.lerp(p[1], q[1] - (m === n ? 10 : 0), m / n) + (rnd(m, j, b.s + 9) - 0.5) * w); } } c.stroke(); } }
      else { c.save(); c.translate(b.x, b.y - 12); c.rotate(b.a); var g = c.createLinearGradient(0, -b.w, 0, b.w); g.addColorStop(0, 'rgba(255,170,60,0)'); g.addColorStop(0.5, 'rgba(255,240,190,' + 0.95 * k + ')'); g.addColorStop(1, 'rgba(255,170,60,0)'); c.fillStyle = g; c.fillRect(10, -b.w * k, 900, b.w * 2 * k); c.fillStyle = 'rgba(255,255,255,' + k + ')'; c.fillRect(10, -b.w * 0.14 * k, 900, b.w * 0.28 * k); c.restore(); }
    }
    for (i = 0; i < flies.length; i++) { b = flies[i]; c.drawImage(dot('#d8ff7a'), b.x - 17, b.y - 27, 34, 34); c.fillStyle = '#fbffe0'; c.beginPath(); c.arc(b.x, b.y - 10, 4.2, 0, TAU); c.fill(); }
    for (i = 0; i < seeds.length; i++) { b = seeds[i]; c.save();c.translate(b.x,b.y-10);c.rotate(Math.atan2(b.vy,b.vx));var sr=b.b?10:8;
      c.fillStyle='#d07156';c.strokeStyle='#fff0d4';c.lineWidth=2;c.beginPath();c.moveTo(sr+2,0);c.lineTo(-sr, -sr*.66);c.lineTo(-sr*.40,0);c.lineTo(-sr,sr*.66);c.closePath();c.fill();c.stroke();c.restore(); }
    if (fire && !fire.lit && fire.k > 0) { c.strokeStyle = 'rgba(30,20,10,.5)'; c.lineWidth = 9; c.beginPath(); c.arc(fire.x, fire.y, 58, 0, TAU); c.stroke(); c.strokeStyle = '#ffb84a'; c.lineWidth = 7; c.beginPath(); c.arc(fire.x, fire.y, 58, -Math.PI / 2, -Math.PI / 2 + TAU * fire.k); c.stroke(); }
    if (P && dyingT <= 0 && S.state === 'playing') { var tr = false; [near4(P.x, P.y), near4(P.x, P.y + 60)].forEach(function (p) { if (p && p.k === 0 && p.y > P.y + 4 && p.y - P.y < 105 * p.s && Math.abs(p.x - P.x) < 34 * p.s) tr = true; }); if (tr) { c.strokeStyle = 'rgba(255,214,130,.95)'; c.lineWidth = 3; c.setLineDash([9, 6]); c.beginPath(); c.arc(P.x, P.y - 24, 27, 0, TAU); c.stroke(); c.setLineDash([]); } } // 나무 뒤에 있어도 보이게
    if (P && P.dashCd > 0 && dyingT <= 0 && !touchUI) { c.strokeStyle = 'rgba(255,240,200,.7)'; c.lineWidth = 3; c.beginPath(); c.arc(P.x, P.y + 6, 21, 0.4, 0.4 + (Math.PI - 0.8) * (1 - P.dashCd / Math.max(0.5, 1.6 * Math.pow(0.82, lv('dash'))))); c.stroke(); }
    c.restore(); if (P && S.state !== 'ready') screen(c, t); if (!on3) fx.draw(c); c.restore(); if (!on3) fx.drawFlash(c, W, H); if (choosing) cards(c, t);
  }
  function arrow(c, wx, wy, col, label) { var x = wx - cam.x, y = wy - cam.y, m = 46, tp = TOP + 40; if (x > 10 && x < W - 10 && y > tp && y < H - 60) return; var hx = W / 2, hy = H / 2, a = Math.atan2(y - hy, x - hx), k = Math.min((W / 2 - m) / Math.abs(Math.cos(a) || 0.001), (H / 2 - m - (Math.sin(a) < 0 ? tp - 20 : 74)) / Math.abs(Math.sin(a) || 0.001)), X = hx + Math.cos(a) * k, Y = hy + Math.sin(a) * k; c.save(); c.translate(X, Y); c.fillStyle = 'rgba(24,26,40,.82)'; c.beginPath(); c.arc(0, 0, 22, 0, TAU); c.fill(); c.strokeStyle = col; c.lineWidth = 2.5; c.stroke(); icon(c, label, 0, 0, 10, col); c.rotate(a); c.fillStyle = col; c.beginPath(); c.moveTo(34 + Math.sin(S.time * 7) * 3, 0); c.lineTo(23, -8); c.lineTo(23, 8); c.fill(); c.restore(); }
  function screen(c, t) {
    var i, x0 = 16, y0 = H - 46, b; if (fire && dyingT <= 0) arrow(c, fire.x, fire.y, '#ffb84a', 'fire'); chests.slice().sort(function (a, b) { return Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y); }).slice(0, 2).forEach(function (q) { arrow(c, q.x, q.y, '#ffe08a', 'supply'); });
    for (i = 0; i < P.max; i++) { c.save(); c.translate(x0 + 13 + i * 29, y0); c.fillStyle = 'rgba(20,16,28,.6)'; heart(c, 14.5); c.fillStyle = i < P.hp ? '#ff6a5e' : 'rgba(255,255,255,.18)'; heart(c, P.hp === 1 && i === 0 ? 11.5 + Math.sin(t * 9) * 1.6 : 11.5); if (i < P.hp) { c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(-4, -4, 2.6, 0, TAU); c.fill(); } c.restore(); }
    c.fillStyle = 'rgba(16,18,30,.66)'; c.fillRect(0, H - 20, W, 20); var g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#e8962e'); g.addColorStop(1, '#ffe08a'); c.fillStyle = g; c.fillRect(0, H - 17, W * Math.min(1, xp / need), 14); c.fillStyle = '#fff6e2'; c.font = '700 12px ' + FT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('레벨 ' + lvl, W / 2, H - 9.5);
    if (touchUI && dyingT <= 0) { b = btn(); var rd = P.dashCd <= 0; c.fillStyle = rd ? 'rgba(255,190,90,.28)' : 'rgba(20,20,32,.45)'; c.beginPath(); c.arc(b.x, b.y, 40, 0, TAU); c.fill(); c.strokeStyle = rd ? '#ffd98a' : 'rgba(255,255,255,.3)'; c.lineWidth = 3; c.stroke(); if (!rd) { c.strokeStyle = '#ffd98a'; c.lineWidth = 5; c.beginPath(); c.arc(b.x, b.y, 40, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - P.dashCd / Math.max(0.5, 1.6 * Math.pow(0.82, lv('dash'))))); c.stroke(); } c.fillStyle = rd ? '#fff2d0' : 'rgba(255,255,255,.5)'; c.font = '800 17px ' + FT; c.fillText('구르기', b.x, b.y + 1); }
    if (joy) { c.fillStyle = 'rgba(255,240,210,.10)'; c.beginPath(); c.arc(joy.bx, joy.by, 56, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,240,210,.4)'; c.lineWidth = 2; c.stroke(); c.fillStyle = 'rgba(255,217,138,.55)'; c.beginPath(); c.arc(joy.kx, joy.ky, 24, 0, TAU); c.fill(); }
    b = null; for (i = 0; i < foes.length; i++) if (foes[i].tp === 'boss' || (foes[i].tp === 'elite' && !b)) b = foes[i]; if (b && winT <= 0) { var w = Math.min(W - 150, 380), bx = (W - w) / 2, by = TOP + 34; c.fillStyle = 'rgba(20,18,30,.78)'; A.rr(c, bx - 4, by - 4, w + 8, 20, 10); c.fill(); c.fillStyle = b.hp / b.mhp < 0.4 ? '#ff6a3a' : '#f2b13a'; A.rr(c, bx, by, Math.max(12, w * Math.max(0, b.hp / b.mhp)), 12, 6); c.fill(); c.fillStyle = '#fff6e2'; c.font = '700 14px ' + FT; c.lineWidth = 4; c.strokeStyle = 'rgba(20,18,30,.8)'; var nm = b.tp === 'boss' ? BOSS_N[b.n - 1] : '철낫 집행자'; c.strokeText(nm, W / 2, by - 14); c.fillText(nm, W / 2, by - 14); }
    if (land) { var n = 0; CARDS.forEach(function (q) { if (!q.w || !lv(q.id)) return; weap(c, q, 36, 40 + n * 56); n++; }); } else { n = 0; CARDS.forEach(function (q) { if (!q.w || !lv(q.id)) return; weap(c, q, 32, TOP + 70 + n * 48); n++; }); }
    if (feverT > 0 || P.hp <= 1) { var a = P.hp <= 1 && dyingT <= 0 ? [200, 40, 20, 0.22 + Math.sin(t * 5) * 0.08] : [255, 190, 90, 0.16]; g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.4, W / 2, H / 2, Math.max(W, H) * 0.62); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(' + a.join() + ')'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    if (!choosing && dyingT <= 0 && winT <= 0) drawPatrolStrip(c);
    if (tut && !choosing) pill(c, touchUI ? '화면을 끌어서 움직이기' : 'WASD나 방향키로 움직이기', W / 2, H * 0.3, 20); else if (time > 9 && time < 15 && lvl === 1) pill(c, touchUI ? '오른쪽 단추로 굴러 피하기' : '스페이스로 굴러 피하기', W / 2, H * 0.3, 19);
  }
  function weap(c, q, x, y) { var ev = P.evo[q.id]; c.fillStyle = 'rgba(24,24,38,.72)'; c.beginPath(); c.arc(x, y, 20, 0, TAU); c.fill(); c.strokeStyle = ev ? '#ffd45a' : 'rgba(255,240,210,.45)'; c.lineWidth = ev ? 3 : 1.6; c.stroke(); icon(c, q.id, x, y, 11, ev ? '#ffd45a' : '#f4e6c8'); if (!ev) for (var i = 0; i < 5; i++) { c.fillStyle = i < lv(q.id) ? '#ffd98a' : 'rgba(255,255,255,.22)'; c.beginPath(); c.arc(x - 12 + i * 6, y + 25, 2.1, 0, TAU); c.fill(); } }
  function heart(c, r) { c.beginPath(); c.moveTo(0, r * 0.9); c.bezierCurveTo(-r * 1.5, -r * 0.1, -r * 0.9, -r * 1.1, 0, -r * 0.45); c.bezierCurveTo(r * 0.9, -r * 1.1, r * 1.5, -r * 0.1, 0, r * 0.9); c.fill(); }

  /* ---------- 강화 선택: 잿빛 초소의 장비 도감 ---------- */
  var sel = 0, armoryCache = {};
  var ARMORY_PALETTE = {
    blade:['#e1b77b','#8b593a'], bolt:['#94d7f0','#536e98'], rail:['#ffce81','#a46235'],
    plasma:['#d6ea9c','#5d8454'], emp:['#e7c690','#826342'], dmg:['#e3ba86','#895248'],
    rate:['#aed9dc','#507d84'], multi:['#ebc78c','#84603c'], pierce:['#b3d9d9','#4b7c8e'],
    crit:['#e5a58c','#8c5750'], speed:['#b8cba3','#667956'], hp:['#e6a78b','#8b5554'],
    magnet:['#d3bf96','#80664e'], xp:['#a9d8d6','#617c89'], dash:['#cbdcd9','#6a8487'],
    supply:['#d9c99d','#6a7852'], core:['#f3d998','#ad8750']
  };
  function cardBox(i) {
    var gap = 14;
    if (land) { var m = Math.max(18, Math.min(54, W * .045)), w = (W - m * 2 - 2 * gap) / 3; return { x: m + i * (w + gap), y: 137, w: w, h: 370 }; }
    return { x: 18, y: 225 + i * 176, w: W - 36, h: 162 };
  }
  function armPoly(c, pts, fill, stroke, sw) {
    c.beginPath(); for (var i=0;i<pts.length;i+=2) { if(i) c.lineTo(pts[i],pts[i+1]); else c.moveTo(pts[i],pts[i+1]); } c.closePath();
    if(fill){c.fillStyle=fill;c.fill();} if(stroke){c.strokeStyle=stroke;c.lineWidth=sw||1;c.stroke();}
  }
  function armLine(c, pts, col, w) {
    c.beginPath();for(var i=0;i<pts.length;i+=2){if(i)c.lineTo(pts[i],pts[i+1]);else c.moveTo(pts[i],pts[i+1]);}c.strokeStyle=col;c.lineWidth=w||1;c.stroke();
  }
  function armDisc(c,x,y,r,fill,stroke,w) { c.beginPath();c.arc(x,y,r,0,TAU);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=w||1;c.stroke();} }
  function armMetal(c, a, b) { var g=c.createLinearGradient(-40,-48,42,50);g.addColorStop(0,'#f3eee0');g.addColorStop(.17,a);g.addColorStop(.48,b);g.addColorStop(.57,'#242d30');g.addColorStop(.7,a);g.addColorStop(1,'#3a4846');return g; }
  function armArrow(c, size, color, heavy) {
    c.save();c.scale(size,size);var g=armMetal(c,color,'#596166');
    armPoly(c,[-3,34,-3,-22,3,-22,3,34], '#8c6947','#c5a477',1);armPoly(c,[-2,-35,14,-9,4,-11,0,-4,-4,-11,-14,-9],g,'#dce4dd',1.1);
    armPoly(c,[0,-33,4,-11,0,-5,-3,-11],'rgba(255,255,255,.36)');
    armPoly(c,[-3,16,-12,32,-3,25,-3,35,4,35,4,25,12,32,3,16],heavy?'#b89265':'#829e96','#b7c3b6',1);
    armLine(c,[0,-31,0,-9],'#f4ead0',1.35);c.restore();
  }
  function armArt(id,evolved) {
    var tag=id+(evolved?':evo':'');if(armoryCache[tag])return armoryCache[tag];
    var pal=ARMORY_PALETTE[id], col=pal[0], dim=pal[1];
    return armoryCache[tag]=cv(216,216,function(c){
      c.translate(108,108);c.lineCap=c.lineJoin='round';
      var g=c.createRadialGradient(-17,-21,6,0,0,108);g.addColorStop(0,dim);g.addColorStop(.43,'#26383a');g.addColorStop(.77,'#142327');g.addColorStop(1,'#0e191d');c.fillStyle=g;c.fillRect(-108,-108,216,216);
      // 보관함 뒤의 새김, 금속 테두리, 재 가루. 아이콘은 한 번만 만들어 재사용한다.
      c.strokeStyle='rgba(213,212,178,.17)';c.lineWidth=1;for(var j=0;j<3;j++)armDisc(c,0,0,79+j*6,null,'rgba(200,211,190,'+(.13-j*.028)+')',1);
      armPoly(c,[-62,-95,62,-95,95,-62,95,62,62,95,-62,95,-95,62,-95,-62],null,'rgba(204,191,146,.35)',1.3);
      for(j=0;j<32;j++){var a=j*TAU/32, r=j%4===0?86:90;armLine(c,[Math.cos(a)*r,Math.sin(a)*r,Math.cos(a)*93,Math.sin(a)*93],j%4===0?col:'rgba(190,207,199,.26)',j%4===0?1.7:1);}
      for(j=0;j<100;j++){var px=rnd(j,7,13)*210-105,py=rnd(j,11,15)*210-105;if(Math.hypot(px,py)>44){c.fillStyle=j%4===0?'rgba(218,194,147,.26)':'rgba(167,189,185,.10)';c.fillRect(px,py,j%3+1,1);}}
      c.save();c.scale(1.36,1.36);
      var metal=armMetal(c,col,dim), light='#f8e9c6', dark='#1b2629', wood='#73543c', brass='#cba568';
      if(id==='blade') {
        c.save();c.rotate(.54);
        armPoly(c,[-7,48,-5,-36,6,-36,7,48],wood,'#d4b489',1.8);
        for(j=0;j<8;j++)armLine(c,[-6,17+j*3,6,14+j*3],'#292b28',2.2);
        armPoly(c,[-13,-38,13,-38,14,-22,-12,-22],metal,light,1.4);
        c.beginPath();c.moveTo(9,-36);c.quadraticCurveTo(34,-47,47,-40);c.quadraticCurveTo(54,-15,39,-2);c.quadraticCurveTo(22,-15,9,-23);c.closePath();c.fillStyle=metal;c.fill();c.strokeStyle=light;c.lineWidth=1.5;c.stroke();
        armLine(c,[15,-32,30,-33,40,-36,45,-24,39,-10], '#d5c7a7',1.6);armPoly(c,[-10,-37,-30,-41,-32,-21,-10,-23],metal,'#bfb29e',1);
        armDisc(c,0,-29,3,brass,dark,1.2);c.restore();
        if(evolved){c.save();c.rotate(-.68);armLine(c,[-45,26,38,-33],col,4);armLine(c,[-42,19,35,-39],'#eeeee2',1.5);c.restore();}
      } else if(id==='bolt') {
        // 갈라지는 수정 피뢰침과 푸른 전기 문양.
        armPoly(c,[-28,35,-12,6,0,-2,12,6,28,35,21,46,-20,46],metal,'#bacad1',1.4);
        armPoly(c,[-9,25,-6,-15,2,-42,18,-11,12,23,1,34], '#40717e',col,1.7);
        armPoly(c,[-6,-15,2,-42,6,-9,1,27,-9,19], '#9bd6dd','#e1fbf3',.9);
        var bolts=evolved?[[-40,-43,-25,-21,-40,-8,-21,7], [3,-50,-15,-16,10,-18,-9,20],[40,-42,21,-14,39,-10,13,18]]:[[9,-49,-15,-12,8,-15,-11,24]];
        bolts.forEach(function(p){armLine(c,p,'rgba(121,205,255,.24)',9);armLine(c,p,'#a5ddff',3.4);armLine(c,p,'#f0feff',1.1);});
        armDisc(c,0,35,5,col,light,1);
      } else if(id==='rail') {
        c.save();c.rotate(.6);
        armPoly(c,[-4,52,-4,-22,4,-22,4,52],metal,'#d1b18a',1.2);
        armPoly(c,[-13,-16,0,-53,13,-16,6,-10,0,-2,-6,-10],metal,light,1.4);
        armPoly(c,[0,-50,5,-18,0,-5,-5,-18],'#fce1a6');
        armPoly(c,[-16,-13,-6,-19,0,-11,6,-19,16,-13,8,-3,-8,-3],'#b39056','#efd49f',1);
        for(j=0;j<4;j++)armLine(c,[-3,26+j*4,3,23+j*4],dark,2);
        c.restore();
        if(evolved){c.save();c.rotate(-.8);armLine(c,[0,-47,0,42],col,5);armPoly(c,[-9,0,0,-32,9,0,0,9],metal,light,1.2);c.restore();}
        armDisc(c,0,-8,39,null,'rgba(255,206,129,.25)',1.4);
      } else if(id==='plasma') {
        // 등불의 유리 안에 별씨 빛. 진화는 바깥의 군집으로 차별화.
        armPoly(c,[-23,-23,23,-23,30,25,16,37,-16,37,-30,25], '#426d5b','#beceb0',1.4);
        g=c.createRadialGradient(-4,1,1,0,3,30);g.addColorStop(0,'#fffbd4');g.addColorStop(.25,'#cadd8e');g.addColorStop(.72,'rgba(100,159,93,.62)');g.addColorStop(1,'rgba(36,67,57,.1)');armDisc(c,0,3,29,g);
        armPoly(c,[-24,-25,-15,-38,15,-38,24,-25],metal,light,1);
        armPoly(c,[-28,24,28,24,18,40,-18,40],metal,light,1);
        armLine(c,[-23,-22,-18,24,18,24,23,-22],'#9ba38b',3);armLine(c,[0,-25,0,25],'#b5b99c',2);
        armDisc(c,0,-43,8,null,'#c4b68a',3);
        for(j=0;j<(evolved?8:3);j++){a=j*TAU/(evolved?8:3)-.3;px=Math.cos(a)*47;py=Math.sin(a)*36;armDisc(c,px,py,6,'rgba(221,248,154,.2)');armDisc(c,px,py,2.6,'#e5ecaf');armLine(c,[px-4,py-5,px,py-2,px+4,py-5],col,1);}
      } else if(id==='emp') {
        c.beginPath();c.moveTo(-39,24);c.quadraticCurveTo(-23,14,-22,-5);c.quadraticCurveTo(-22,-35,0,-39);c.quadraticCurveTo(22,-35,22,-5);c.quadraticCurveTo(23,14,39,24);c.closePath();c.fillStyle=metal;c.fill();c.strokeStyle=light;c.lineWidth=1.3;c.stroke();
        armPoly(c,[-40,22,40,22,36,29,-36,29],'#785d3c','#e8c998',1.3);armPoly(c,[-5,-43,5,-43,7,-32,-7,-32],brass,light,1);
        armDisc(c,0,34,8,'#ad8146',light,1);armLine(c,[-15,-19,-13,8,-21,19],'rgba(245,217,160,.9)',2);
        for(j=0;j<(evolved?4:2);j++){c.strokeStyle='rgba(238,205,143,'+(.55-j*.10)+')';c.lineWidth=1.5;c.beginPath();c.arc(0,7,45+j*7,-1,.95);c.stroke();c.beginPath();c.arc(0,7,45+j*7,Math.PI-.95,Math.PI+1);c.stroke();}
      } else if(id==='dmg'||id==='multi'||id==='pierce') {
        if(id==='multi'){for(j=-1;j<=1;j++){c.save();c.rotate(j*.37-.12);c.translate(j*14,0);armArrow(c,.8,col,false);c.restore();}}
        else if(id==='pierce'){for(j=0;j<3;j++){armDisc(c,-25+j*25,0,22-j*4,null,'rgba(165,213,211,.7)',2);}c.save();c.rotate(Math.PI/2);armArrow(c,1.22,col,false);c.restore();}
        else {c.save();c.rotate(.63);armArrow(c,1.23,col,true);c.restore();}
      } else if(id==='rate') {
        armDisc(c,0,0,35,metal,'#e7dcc4',1.5);armDisc(c,0,0,29,'#283e42','#9cc9c8',1.7);for(j=0;j<12;j++){a=j*TAU/12;armLine(c,[Math.cos(a)*23,Math.sin(a)*23,Math.cos(a)*28,Math.sin(a)*28],j%3===0?light:'#a5c5c3',2);}
        armLine(c,[0,-23,0,0,19,9],light,2.8);armDisc(c,0,0,4,brass);armPoly(c,[-7,-41,7,-41,7,-34,-7,-34],metal,light,1);
        armLine(c,[-43,-15,-28,-15],'#9ccbcc',2);armLine(c,[-48,-2,-29,-2],'#9ccbcc',2);armLine(c,[-42,13,-29,13],'#9ccbcc',2);
      } else if(id==='crit'||id==='xp') {
        if(id==='crit'){
          armDisc(c,0,0,33,metal,'#e7bca4',1.3);armDisc(c,0,0,26,'#202f32',light,1);armDisc(c,0,0,14,null,col,2.4);
          for(j=0;j<4;j++){c.save();c.rotate(j*Math.PI/2);armLine(c,[0,-39,0,-14],light,2.2);c.restore();}
          armPoly(c,[-4,-10,5,-7,9,1,3,7,-5,4,-9,-2], '#d6906f','#fce5c9',.8);
        }else{
          c.beginPath();c.moveTo(-43,0);c.quadraticCurveTo(0,-52,43,0);c.quadraticCurveTo(0,45,-43,0);c.fillStyle=metal;c.fill();c.strokeStyle=light;c.lineWidth=1.6;c.stroke();
          armDisc(c,0,0,19,'#375c64','#accac7',2);armDisc(c,0,0,11,col,'#e1efe6',1.2);armDisc(c,0,0,5,'#162226');armDisc(c,-5,-6,3,'#faf8de');
          for(j=0;j<7;j++){a=Math.PI+j*Math.PI/6;armLine(c,[Math.cos(a)*35,Math.sin(a)*22-5,Math.cos(a)*44,Math.sin(a)*31-5],col,1.5);}
        }
      } else if(id==='speed') {
        c.save();c.rotate(-.16);
        armPoly(c,[-23,-43,9,-40,12,-6,26,7,40,10,43,23,27,35,-29,35,-32,12,-23,0], '#586247','#c6bf98',1.6);
        armPoly(c,[-26,30,43,21,44,33,29,39,-30,39], '#253438','#97a49a',1.4);
        armPoly(c,[-23,-43,8,-39,9,-27,-23,-27],metal,light,1);armPoly(c,[-31,12,-15,10,-7,29,-30,32],metal,'#b9c6ac',1.1);
        for(j=0;j<5;j++){armLine(c,[-12,-22+j*6,8,-19+j*6],light,2);armDisc(c,-12,-22+j*6,1.7,brass);armDisc(c,8,-19+j*6,1.7,brass);}c.restore();
        armLine(c,[-50,-4,-33,-4],'#bacba6',2.4);armLine(c,[-54,7,-35,7],'#bacba6',2.4);
      } else if(id==='hp') {
        armPoly(c,[0,-48,33,-29,33,10,20,32,0,45,-20,32,-33,10,-33,-29],metal,light,1.8);
        armPoly(c,[0,-39,25,-24,25,8,15,25,0,36,-15,25,-25,8,-25,-24],'#47383b','#d4a88c',1.3);
        c.save();c.translate(0,-2);c.fillStyle='#bf7c6e';heart(c,17);c.restore();armLine(c,[-13,1,-5,1,-1,-8,3,9,8,0,15,0],'#f7dfbe',2);
        for(j=0;j<4;j++){a=j*TAU/4;armDisc(c,Math.cos(a)*26,Math.sin(a)*29,2,brass,'#384143',1);}
      } else if(id==='magnet'||id==='supply') {
        if(id==='magnet'){
          armPoly(c,[-16,-35,16,-35,11,-21,29,8,27,29,13,38,-15,38,-30,24,-29,5,-11,-21], '#76634e','#d4b78a',1.5);
          armLine(c,[-15,-25,15,-25],'#352c25',5);armLine(c,[-15,-25,15,-25],'#cba568',2);
          armLine(c,[-19,0,-25,18,-18,30], '#b59c75',2);armPoly(c,[-6,5,0,-6,8,5,0,18],metal,light,1.2);
          for(j=0;j<3;j++){a=1.2+j*2.1;armPoly(c,[Math.cos(a)*43,Math.sin(a)*43-5,Math.cos(a)*43+4,Math.sin(a)*43,Math.cos(a)*43,Math.sin(a)*43+6,Math.cos(a)*43-4,Math.sin(a)*43],col,light,.5);}
        }else{
          armPoly(c,[-37,-17,-17,-32,37,-32,42,-17,30,0,-37,0],metal,'#d4bd8a',1.2);
          armPoly(c,[-37,0,30,0,30,30,-37,30],'#665e43','#bdad86',1.6);
          armPoly(c,[30,0,42,-17,42,15,30,30],'#333f35','#a6ad9a',1.2);
          armLine(c,[-37,8,30,8,42,-9],brass,2);armPoly(c,[-9,-2,4,-2,4,11,-9,11],metal,light,1);
          armLine(c,[-17,-34,-12,-41,12,-41,18,-34], '#e1c996',3);
        }
      } else if(id==='dash') {
        c.save();c.rotate(-.22);armPoly(c,[-14,-38,7,-42,23,-26,13,-13,-9,-11,-24,-22],metal,light,1.3);armPoly(c,[-14,-34,6,-35,14,-26,9,-16,-7,-18],'#26383b');
        armPoly(c,[-25,-17,-8,-10,15,-14,31,0,20,22,3,29,-13,16,-28,0],metal,'#c5d0c7',1.5);
        armLine(c,[-18,-8,3,11,19,3],light,1.6);c.restore();
        for(j=0;j<3;j++){c.strokeStyle='rgba(191,217,208,'+(.65-j*.17)+')';c.lineWidth=2;c.beginPath();c.arc(0,1,39+j*6,.4,3.9);c.stroke();}
        armPoly(c,[36,-20,45,3,27,-4],col,light,1);
      } else {
        for(j=0;j<3;j++){c.save();c.translate((j-1)*21,j===1?-8:12);c.scale(j===1?1.2:.7,j===1?1.2:.7);
          armPoly(c,[0,-30,17,-5,0,29,-17,-5],metal,light,1.3);armPoly(c,[0,-28,7,-6,0,26,-6,-6], '#f3d998');armLine(c,[0,-28,0,26],light,1);c.restore();}
      }
      c.restore();
      // 진화는 단지 색만 바꾸지 않고 별 아치와 장식으로 구분한다.
      if(evolved){armDisc(c,0,0,92,null,'#e7be79',2.4);for(j=0;j<3;j++){a=(j-1)*.2-Math.PI/2;px=Math.cos(a)*96;py=Math.sin(a)*96;armPoly(c,[px,py-5,px+4,py,px,py+5,px-4,py], '#f7d48d','#2e3b39',.8);}}
    });
  }
  function armStrip(c,x,y,w,h,cut,fill,edge,line) {
    armPoly(c,[x+cut,y,x+w-cut,y,x+w,y+cut,x+w,y+h-cut,x+w-cut,y+h,x+cut,y+h,x,y+h-cut,x,y+cut],fill,edge,line);
  }
  function armText(c,s,x,y,w,size,min,weight,color,align) {
    c.textBaseline='middle';c.textAlign=align||'left';c.fillStyle=color;
    for(var n=size;n>min;n--){c.font=weight+' '+n+'px '+FT;if(c.measureText(s).width<=w)break;}
    c.font=weight+' '+n+'px '+FT;c.fillText(s,x,y,w);
  }
  function armWrap(c,s,w,size) {
    // 긴 한글 어절도 안전하게 줄을 나눈다. 2줄 안에서 먼저 크기를 맞춘다.
    for(var n=size;n>=14;n--){
      c.font='600 '+n+'px '+FT;var lines=[],line='',chars=Array.from(s);
      for(var j=0;j<chars.length;j++){var ch=chars[j];if(c.measureText(line+ch).width>w&&line){var cut=line.lastIndexOf(' ');if(cut>line.length/2){lines.push(line.slice(0,cut));line=line.slice(cut+1)+ch;}else{lines.push(line.trim());line=ch.trimStart();}}else line+=ch;}
      if(line)lines.push(line.trim());if(lines.length<=2)return {lines:lines,size:n};
    }
    return {lines:lines,size:14};
  }
  function armProgress(c,q,L,u,x,y,w,align) {
    if(u.evo){armText(c,'최종 진화',x,y,w,18,14,800,'#f6d59a',align);return;}
    if(!q.max){armText(c,u.id==='core'?'경험치 보급':'즉시 보급',x,y,w,17,14,800,'#d0decf',align);return;}
    var step=Math.min(15,Math.floor((w-98)/q.max)),bars=q.max*step-3,total=bars+90, left=align==='center'?x-total/2:x, label=(L?L+'→':'')+(L+1)+' / '+q.max+' 단계';
    armText(c,label,left,y,83,17,14,800,'#eddeb8','left');
    for(var p=0;p<q.max;p++){var dx=left+90+p*step;armStrip(c,dx,y-4,step-3,8,2,p<L?'#9f835c':p===L?'#f4d68e':'#334547',p===L?'#fff0c7':'#5b6660',.8);}
  }
  function cards(c,t) {
    var k=Math.min(1,chT/.18),touch=document.body.classList.contains('touch'),top=land?19:92,cy=land?63:153,headG=c.createLinearGradient(0,0,0,H);
    headG.addColorStop(0,'rgba(9,15,17,'+(.67*k)+')');headG.addColorStop(.52,'rgba(11,19,21,'+(.83*k)+')');headG.addColorStop(1,'rgba(10,16,17,'+(.72*k)+')');
    c.save();c.fillStyle=headG;c.fillRect(0,0,W,H);
    var lineW=Math.min(155,W*.22);armLine(c,[W/2-112-lineW,top+11,W/2-117,top+11],'#8d7957',1.4);armLine(c,[W/2+117,top+11,W/2+112+lineW,top+11],'#8d7957',1.4);
    armText(c,'잿빛 초소  /  장비 도감',W/2,top+11,W-36,16,14,800,'#ddc595','center');
    armText(c,'레벨 '+lvl+' · 강화 선택',W/2,cy,W-30,land?34:38,25,900,'#fbebce','center');
    armText(c,'전투 정지  ·  하나의 장비를 선택하세요',W/2,cy+36,W-30,18,15,700,'#d4dfd8','center');
    choices.forEach(function(u,i){
      var q=CB[u.id]||FILL[u.id==='core'?1:0],B=cardBox(i),L=CB[u.id]?lv(u.id):0,nw=q.w&&!L&&!u.evo,pal=ARMORY_PALETTE[u.id],accent=u.evo?'#f0c987':nw?'#c9e2b4':pal[0],active=!touch&&sel===i,e=A.clamp((chT-i*.035)/.16,0,1),x=B.x,y=B.y,w=B.w,h=B.h;
      c.save();c.globalAlpha=e;
      armStrip(c,x+3,y+7,w,h,10,'rgba(0,0,0,.52)');
      var g=c.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,'#314345');g.addColorStop(.25,'#293a3c');g.addColorStop(1,'#172529');
      armStrip(c,x,y,w,h,10,g,active?'#f1d19a':u.evo?'#d3ae74':'#758984',active?3.4:1.7);
      armStrip(c,x+5,y+5,w-10,h-10,7,null,'rgba(205,213,185,.18)',1);
      // 상단과 하단 모서리의 브라스 이음새를 넣고, 실제 선택 영역은 그림과 같다.
      armLine(c,[x+12,y+3,x+39,y+3],accent,3.2);armLine(c,[x+w-39,y+h-3,x+w-12,y+h-3],accent,3.2);
      for(var j=0;j<12;j++){var zz=x+12+j*(w-24)/12;armLine(c,[zz,y+h-8,zz+4,y+h-8],'rgba(174,190,184,.18)',1);}
      var arts=land?Math.min(w-28,146):128, ax=land?x+(w-arts)/2:x+10, ay=land?y+38:y+17;
      c.drawImage(armArt(u.id,!!u.evo),ax,ay,arts,arts);armStrip(c,ax,ay,arts,arts,8,null,'rgba(224,216,179,.36)',1);
      var tag=u.evo?'진화 장비':nw?'새 무기':q.w?'무기 강화':q.max?'능력 강화':'보급품';
      var tx=land?x+w/2:x+arts+21,tw=land?w-27:w-arts-34,align=land?'center':'left';
      armText(c,tag, land?x+15:tx, land?y+19:y+17,land?w-62:tw-40,17,14,800,accent,'left');
      if(!touch){armStrip(c,x+w-29,y+10,19,21,3,active?'#e3bf85':'#243437',active?'#e3bf85':'#879892',1.1);armText(c,String(i+1),x+w-19.5,y+20.5,17,15,13,900,active?'#1b2a2d':'#d6e0d9','center');}
      var nm=u.evo?q.ev[1]:q.name,ds=u.evo?q.ev[2]:q.d(L),ny=land?ay+arts+25:y+43,descY=land?ny+35:y+74;
      armText(c,nm,tx,ny,tw,land?26:27,18,900,'#faf1d9',align);
      var desc=armWrap(c,ds,tw,land?18:19);c.fillStyle='#dce4de';c.textBaseline='middle';c.textAlign=align;c.font='600 '+desc.size+'px '+FT;
      desc.lines.forEach(function(line,n){c.fillText(line,tx,descY+n*(desc.size+3),tw);});
      var py=land?y+h-77:y+125,rel='';
      if(!u.evo&&q.ev)rel='진화 조건 · 5단계 + '+CB[q.ev[0]].name;
      else if(!u.evo&&!q.w&&CB[u.id]){var wq=CARDS.filter(function(z){return z.ev&&z.ev[0]===u.id&&lv(z.id);})[0];if(wq)rel=wq.name+' 진화 재료';}
      if(u.evo)rel=q.name+'의 최종 형태';
      armLine(c,[land?x+14:tx,py-15,x+w-14,py-15],'rgba(195,210,199,.25)',1.1);
      armProgress(c,q,L,u,tx,py,tw,align);
      if(rel)armText(c,rel,tx,land?y+h-44:y+146,tw,land?15:16,13,700,'#e9c995',align);
      if(land){armText(c,touch?'선택하기':'선택  '+(i+1),x+w/2,y+h-19,w-25,15,13,800,accent,'center');}
      c.restore();
    });
    var fy=land?H-69:800;
    armLine(c,[W*.19,fy-19,W*.81,fy-19],'rgba(178,159,114,.5)',1.1);
    armText(c,touch?'원하는 장비를 탭하세요':'1 · 2 · 3 또는 방향키 + Enter',W/2,fy+4,W-36,19,15,800,'#e8d8b8','center');
    armText(c,'등불이 꺼지기 전에 새벽까지',W/2,fy+32,W-36,15,13,600,'#b8cac1','center');
    c.restore();
  }
  function icon(c, id, x, y, r, col) {
    c.save(); c.translate(x, y); c.strokeStyle = c.fillStyle = col; c.lineWidth = r * 0.2; c.lineCap = c.lineJoin = 'round'; var i, a, L = function (p, cl) { c.beginPath(); for (var i = 0; i < p.length; i += 2) c.lineTo(p[i] * r, p[i + 1] * r); if (cl) c.closePath(); };
    if (id === 'blade') { L([-0.75, 0.95, 0.45, -0.75]); c.stroke(); c.beginPath(); c.moveTo(0.1 * r, -0.95 * r); c.quadraticCurveTo(1.2 * r, -0.95 * r, 1.05 * r, 0.25 * r); c.quadraticCurveTo(0.6 * r, 0, 0.1 * r, -0.15 * r); c.closePath(); c.fill(); }
    else if (id === 'bolt') { L([-0.1, -1.05, 0.6, -1.05, 0.2, -0.25, 0.7, -0.25, -0.35, 1.1, -0.05, 0.15, -0.6, 0.15], 1); c.fill(); }
    else if (id === 'rail') { c.beginPath(); c.arc(-0.5 * r, 0.5 * r, 0.42 * r, 0, TAU); c.fill(); L([-0.1, 0.1, 1, -1]); c.lineWidth = r * 0.34; c.stroke(); c.lineWidth = r * 0.14; for (i = 0; i < 6; i++) { a = i / 6 * TAU + 0.3; c.beginPath(); c.moveTo((-0.5 + Math.cos(a) * 0.58) * r, (0.5 + Math.sin(a) * 0.58) * r); c.lineTo((-0.5 + Math.cos(a) * 0.8) * r, (0.5 + Math.sin(a) * 0.8) * r); c.stroke(); } }
    else if (id === 'plasma') { [[0, 0.1, 0.42], [-0.72, -0.5, 0.22], [0.7, -0.6, 0.26], [0.6, 0.75, 0.18]].forEach(function (q) { c.globalAlpha = 0.35; c.beginPath(); c.arc(q[0] * r, q[1] * r, q[2] * r * 1.6, 0, TAU); c.fill(); c.globalAlpha = 1; c.beginPath(); c.arc(q[0] * r, q[1] * r, q[2] * r, 0, TAU); c.fill(); }); }
    else if (id === 'emp') { c.beginPath(); c.moveTo(-0.8 * r, 0.55 * r); c.quadraticCurveTo(-0.5 * r, 0.3 * r, -0.5 * r, -0.2 * r); c.quadraticCurveTo(-0.45 * r, -0.85 * r, 0, -0.85 * r); c.quadraticCurveTo(0.45 * r, -0.85 * r, 0.5 * r, -0.2 * r); c.quadraticCurveTo(0.5 * r, 0.3 * r, 0.8 * r, 0.55 * r); c.closePath(); c.fill(); c.beginPath(); c.arc(0, 0.8 * r, 0.2 * r, 0, TAU); c.fill(); }
    else if (id === 'dmg') { L([-0.9, 0.9, 0.5, -0.5]); c.lineWidth = r * 0.3; c.stroke(); L([1, -1, 0.15, -0.75, 0.75, -0.15], 1); c.fill(); }
    else if (id === 'rate') { for (i = 0; i < 3; i++) { L([-0.8 + i * 0.6, -0.65, -0.3 + i * 0.6, 0, -0.8 + i * 0.6, 0.65]); c.stroke(); } }
    else if (id === 'multi') { for (i = -1; i < 2; i++) { c.save(); c.rotate(i * 0.5); L([0, 0.9, 0, -0.6]); c.stroke(); L([0, -1.05, -0.24, -0.5, 0.24, -0.5], 1); c.fill(); c.restore(); } }
    else if (id === 'pierce') { c.beginPath(); c.arc(0, 0, r * 0.55, 0, TAU); c.stroke(); L([-1, 0, 0.7, 0]); c.stroke(); L([1.15, 0, 0.6, -0.3, 0.6, 0.3], 1); c.fill(); }
    else if (id === 'crit') { c.beginPath(); c.arc(0, 0, r * 0.68, 0, TAU); c.stroke(); L([-1.05, 0, -0.4, 0]); c.stroke(); L([1.05, 0, 0.4, 0]); c.stroke(); L([0, -1.05, 0, -0.4]); c.stroke(); L([0, 1.05, 0, 0.4]); c.stroke(); c.beginPath(); c.arc(0, 0, r * 0.17, 0, TAU); c.fill(); }
    else if (id === 'speed') { c.beginPath(); c.moveTo(-0.55 * r, -0.85 * r); c.lineTo(0.05 * r, -0.85 * r); c.lineTo(0.1 * r, 0); c.quadraticCurveTo(0.9 * r, 0.1 * r, 0.95 * r, 0.6 * r); c.lineTo(-0.6 * r, 0.6 * r); c.closePath(); c.fill(); c.lineWidth = r * 0.12; L([-1.05, -0.4, -0.75, -0.4]); c.stroke(); L([-1.15, 0, -0.78, 0]); c.stroke(); L([-1.05, 0.4, -0.8, 0.4]); c.stroke(); }
    else if (id === 'hp') heart(c, r); else if (id === 'magnet') { c.beginPath(); c.moveTo(-0.5 * r, -0.6 * r); c.quadraticCurveTo(-1.1 * r, 0.3 * r, -0.6 * r, 0.8 * r); c.quadraticCurveTo(0, 1.1 * r, 0.6 * r, 0.8 * r); c.quadraticCurveTo(1.1 * r, 0.3 * r, 0.5 * r, -0.6 * r); c.closePath(); c.fill(); L([-0.55, -0.72, 0.55, -0.72]); c.stroke(); L([-0.3, -1, 0, -0.72, 0.3, -1]); c.stroke(); }
    else if (id === 'xp') { c.beginPath(); c.moveTo(-1.05 * r, 0); c.quadraticCurveTo(0, -1 * r, 1.05 * r, 0); c.quadraticCurveTo(0, r, -1.05 * r, 0); c.stroke(); c.beginPath(); c.arc(0, 0, r * 0.32, 0, TAU); c.fill(); }
    else if (id === 'dash') { c.beginPath(); c.arc(0, 0, r * 0.7, -0.6, 4.2); c.stroke(); L([0.9, -0.95, 0.95, -0.2, 0.25, -0.45], 1); c.fill(); }
    else if (id === 'supply') { A.rr(c, -0.85 * r, -0.35 * r, 1.7 * r, 1.1 * r, r * 0.16); c.fill(); c.beginPath(); c.arc(0, -0.35 * r, 0.6 * r, Math.PI, 0); c.stroke(); }
    else if (id === 'core') { L([0, -1, 0.65, 0, 0, 1, -0.65, 0], 1); c.fill(); }
    else if (id === 'fire') { c.beginPath(); c.moveTo(0.05 * r, -1.1 * r); c.bezierCurveTo(0.2 * r, -0.4 * r, 0.95 * r, -0.2 * r, 0.75 * r, 0.5 * r); c.bezierCurveTo(0.6 * r, 1.1 * r, -0.6 * r, 1.1 * r, -0.75 * r, 0.4 * r); c.bezierCurveTo(-0.85 * r, -0.1 * r, -0.4 * r, -0.2 * r, -0.4 * r, -0.6 * r); c.bezierCurveTo(-0.15 * r, -0.5 * r, -0.05 * r, -0.8 * r, 0.05 * r, -1.1 * r); c.fill(); }
    c.restore();
  }

  /* ---------- 시작 화면: 모닥불 곁의 등불지기 ---------- */
  function demo() { P = null; cam.x = -W / 2; cam.y = -H / 2; P = { x: 0, y: 0, hp: 5, max: 5, inv: 0, dashCd: 0, dashT: 0, dx: 0, dy: 1, a: Math.PI / 2, aim: Math.PI / 2, walk: 0, mv: 0, rec: 0, lv: {}, evo: {} }; time = 40; for (var i = 0; i < 9; i++) { var a = i / 9 * TAU + 0.3, f = spawn(['grunt', 'grunt', 'fast', 'grunt', 'ranged', 'grunt', 'tank', 'grunt', 'fast'][i], { a: a, k: 0.36 }); f.a = a + Math.PI; f.born = 1; } time = 0; }
  function idle(dt) { fx.update(dt); if (S.state === 'ready') { cam.x = P.x - W / 2; cam.y = P.y - H / 2; P.aim = P.a = Math.PI / 2 + Math.sin(S.time * 0.5) * 0.9; for (var i = 0; i < foes.length; i++) { var f = foes[i], d = Math.atan2(f.y, f.x) + dt * 0.16, r = Math.hypot(f.x, f.y); f.x = Math.cos(d) * r; f.y = Math.sin(d) * r; f.a = d + Math.PI / 2 + 0.3; f.t += dt; } } }
  /* ---------- 점수판과 입력 ---------- */
  function fmtT(s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  var last = '';
  function hud() { var k = [score | 0, lvl, time | 0, combo >= 5 ? combo : 0, feverT > 0].join(); if (k === last) return; last = k; $('hA').textContent = A.fmt(score); $('hB').textContent = lvl; $('hC').textContent = winT > 0 ? '새벽' : time >= NIGHT ? '코앞' : fmtT(NIGHT - time); var m = $('hMult'); if (m) m.textContent = feverT > 0 ? '몰아치기' : combo >= 5 ? combo + '연속' : ''; }
  function dash() { if (!P || S.state !== 'playing' || P.dashCd > 0 || P.dashT > 0 || dyingT > 0 || choosing) return; evade=P.inv>0?null:{x:P.x,y:P.y,left:.21}; P.ddx = P.dx; P.ddy = P.dy; P.dashT = 0.18; P.dashCd = Math.max(0.5, 1.6 * Math.pow(0.82, lv('dash'))); A.sfx('whoosh', 1.1); A.vibrate(12); }
  function btn() { return { x: W - 72, y: H - 104, r: 46 }; }
  var stage = $('stage');
  stage.addEventListener('pointerdown', function (e) {
    if (S.state !== 'playing') return; var p = S.toLocal(e), i; if (choosing) { for (i = 0; i < 3; i++) { var q = cardBox(i); if (p.x > q.x && p.x < q.x + q.w && p.y > q.y - 5 && p.y < q.y + q.h + 5) pick(i); } return; }
    var t = e.pointerType === 'touch' || document.body.classList.contains('touch'); if (t) { var b = btn(); if (Math.hypot(p.x - b.x, p.y - b.y) < b.r + 6 || joy) { dash(); return; } joy = { id: e.pointerId, bx: p.x, by: p.y, kx: p.x, ky: p.y, dx: 0, dy: 0 }; } else drag = { id: e.pointerId, sx: p.x, sy: p.y, x: p.x, y: p.y }; try { stage.setPointerCapture(e.pointerId); } catch (er) {}
  });
  stage.addEventListener('pointermove', function (e) {
    var p = S.toLocal(e), q; if (joy && joy.id === e.pointerId) { var dx = p.x - joy.bx, dy = p.y - joy.by, d = Math.hypot(dx, dy), M = 50; if (d > M * 1.5) { joy.bx = p.x - dx / d * M * 1.5; joy.by = p.y - dy / d * M * 1.5; } if (d > 5) { q = Math.min(1, d / M); joy.dx = dx / d * q; joy.dy = dy / d * q; joy.kx = joy.bx + joy.dx * M; joy.ky = joy.by + joy.dy * M; } else joy.dx = joy.dy = 0; return; }
    if (drag && drag.id === e.pointerId) { drag.x = p.x; drag.y = p.y; q = Math.hypot(p.x - drag.sx, p.y - drag.sy); if (q > 90) { drag.sx = p.x - (p.x - drag.sx) / q * 90; drag.sy = p.y - (p.y - drag.sy) / q * 90; } }
  });
  function end(e) { if (joy && joy.id === e.pointerId) joy = null; if (drag && drag.id === e.pointerId) drag = null; } stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
  window.addEventListener('blur', function () { keys = {}; joy = drag = null; });
  CFG.onResize = geo; CFG.reset = reset; CFG.update = update; CFG.idle = idle; CFG.render = render;
  CFG.keydown = function (e) { var k = e.key.length === 1 ? e.key.toLowerCase() : e.key; keys[k] = true; if (choosing) { if (/^[123]$/.test(k)) pick(+k - 1); else if (!e.repeat) { if (k === 'ArrowDown' || k === 's' || k === 'ArrowRight' || k === 'd') sel = (sel + 1) % 3; if (k === 'ArrowUp' || k === 'w' || k === 'ArrowLeft' || k === 'a') sel = (sel + 2) % 3; if (k === ' ' || k === 'Enter') pick(sel); } return; } if (k === ' ' || k === 'Shift') dash(); };
  CFG.keyup = function (e) { keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false; };
  S = new A.Shell(CFG); touchUI = document.body.classList.contains('touch'); window.addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch') touchUI = true; }, true);
  demo(); showArchive();
  (function () { var s = document.createElement('script'); s.src = '../assets/arcade/g3d.js?v=4'; s.onload = function () { G3 = A.G3D.boot('survivor', view, { pr: 2, soft: true, ver: 2 }); }; document.head.appendChild(s); })();
  (function () {
    var hudEl = document.querySelector('.g-hud'); if (!hudEl || !S.panelSlot) return; hudEl.setAttribute('data-land-hide', ''); var lbs = hudEl.querySelectorAll('.h-lb'), ids = ['hA', 'hB', 'hC'], html = '<div class="g-card gp-stats">'; for (var i = 0; i < 3; i++) html += '<div><span>' + lbs[i].textContent + '</span><b id="p' + ids[i] + '"></b></div>'; S.panelSlot.innerHTML = html + '</div>';
    ids.forEach(function (id) { var a = $(id), b = $('p' + id); if (!a || !b) return; function cp() { b.textContent = a.textContent; } cp(); new MutationObserver(cp).observe(a, { childList: true, characterData: true, subtree: true }); });
  })();
})();
