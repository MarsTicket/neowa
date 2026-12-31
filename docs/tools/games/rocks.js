(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960, TOP = 70;
  var fx = new A.FX(), ev = [];
  // 3D 그래픽(assets/arcade/3d/rocks.js). 못 쓰는 기기에서는 아래 2D 그림 그대로
  var G3 = { draw: function () { return false; }, on: false };
  (function () { var s = document.createElement('style'); s.textContent = '.g-banner b{color:#fff;text-shadow:0 3px 0 rgba(24,28,40,.45),0 0 16px rgba(24,28,40,.6)}.g-banner span{color:#fff;letter-spacing:1px;font-size:14px;font-weight:700;text-shadow:0 1px 5px rgba(24,28,40,.95)}' +
    '.rk-g{position:absolute;left:14px;right:14px;bottom:14px;pointer-events:none;z-index:3;max-width:460px;margin:0 auto;opacity:0;transition:opacity .2s;display:flex;gap:8px}body[data-state="playing"] .rk-g,body[data-state="paused"] .rk-g{opacity:1}.rk-g div{flex:1;display:flex;align-items:center;gap:8px;padding:7px 12px;border-radius:999px;background:rgba(24,28,48,.62)}.rk-g span{font-size:12px;font-weight:800;color:#fff;white-space:nowrap}.rk-g i{flex:1;height:8px;border-radius:9px;background:rgba(255,255,255,.2);overflow:hidden;display:block}.rk-g b{display:block;height:100%;width:0;border-radius:9px;background:#ffc63a;transition:width .15s}.rk-g .d b{background:#ff8a3c}.rk-g .d.hot{background:rgba(206,92,30,.92)}'; document.head.appendChild(s); })();
  function put(src, ok) { var s = document.createElement('script'); s.src = '../assets/arcade/' + src; s.onload = ok; document.head.appendChild(s); }
  function boot3D() { put('g3d.js?v=2', function () { put('3d/realkit.js?v=3', function () { G3 = A.G3D.boot('rocks', state, { ver: 2 }); }); }); }
  function state() { return { P: P, rocks: rocks, shots: shots, mis: mis, ores: ores, items: items, thief: thief, comets: comets, dying: dyingT, W: W, H: H, top: TOP, power: power, shield: shield, drill: drillT, ready: gauge >= 100, zone: zone, push: push, dr: dr, ev: ev, state: S.state }; }
  var P = null, rocks = [], shots = [], mis = [], ores = [], items = [], thief = null, comets = [], comT = 9, wave = 0, waveT = 0, zone = 0, score = 0, lives = 3, power = 1, oreN = 0, oreG = 0, gauge = 0, shield = 0, combo = 0, comboT = 0, best = 0, broke = 0, dyingT = 0, drillT = 0, drags = {}, drag = null, keys = {}, push = [0, 0], dr = 0, gap = 0, clock = 0, says = 0, sayT = 0, wideK = '';

  // 선택형 도전의 기록은 기존 무한판의 점수·플레이·공개 랭킹과 공유하지 않는다.
  var expedition=false, leg=0, retryLeg=0, routeKey='neowa_rocks_contract_v1', legSelect, modeButtons, originalDesc, endBtn, startLabel, basePlays;
  function routeLog() {
    var b=[];try{b=JSON.parse(A.get(routeKey,'[]'));}catch(e){}if(!Array.isArray(b))b=[];
    var out=[];for(var i=0;i<LEGS.length;i++){var n=b[i];if(typeof n!=='number'||!isFinite(n)||n<1||n>3600000)break;out.push(Math.floor(n));}return out;
  }
  function routeStamp(t){var b=routeLog(),ms=Math.max(1,Math.round(t*1000));if(leg===b.length||leg<b.length&&ms<b[leg]){b[leg]=ms;A.set(routeKey,JSON.stringify(b));}}
  function routeTime(ms){return (ms/1000).toFixed(1)+'초';}
  function routePrompt(){var i=+legSelect.value,ms=routeLog()[i];startLabel.textContent=LEGS[i].name+' · '+legHint(i)+(ms?' · 최고 '+routeTime(ms):'');}
  function routeMode(v){
    expedition=v;document.body.classList.toggle('depth-route',v);
    modeButtons.forEach(function(btn,i){btn.classList.toggle('on',!!i===v);btn.setAttribute('aria-pressed',String(!!i===v));});
    S.playsKey=v?routeKey+'_plays':basePlays;
    if(!v){startLabel.textContent=originalDesc;return;}
    var b=routeLog(),hi=Math.min(b.length,LEGS.length-1);
    legSelect.innerHTML='';for(var i=0;i<=hi;i++){var o=document.createElement('option');o.value=i;o.textContent=(i+1)+' · '+LEGS[i].name;legSelect.appendChild(o);}
    retryLeg=b.length===LEGS.length?0:hi;legSelect.value=retryLeg;legSelect.parentNode.hidden=hi===0;routePrompt();
  }
  function routeMenu(){
    basePlays=S.playsKey;modeButtons=Array.from(document.querySelectorAll('#ovStart [data-mode]'));startLabel=document.querySelector('#ovStart .ov-desc');originalDesc=startLabel.textContent;
    var label=document.createElement('label');label.className='depth-select';label.setAttribute('data-nostart','');label.textContent='출발점 ';
    legSelect=document.createElement('select');legSelect.setAttribute('aria-label','이어 갈 단계');label.appendChild(legSelect);
    document.querySelector('#ovStart .ov-mode').after(label);legSelect.onchange=function(){retryLeg=+legSelect.value;routePrompt();};
    modeButtons.forEach(function(btn,i){btn.onclick=function(e){e.stopPropagation();routeMode(i===1);};});
    Array.from(document.querySelectorAll('[data-best],[data-plays]')).forEach(function(el){el.parentNode.classList.add('depth-base-record');});
    endBtn=document.querySelector('#ovOver [data-act="restart"]');
    var a=document.createElement('a');a.href='./';a.className='btn btn-g depth-back';a.textContent='단계·모드 선택';endBtn.after(a);
    var css=document.createElement('style');css.textContent='.depth-back,.depth-select{display:none}body.depth-route .depth-back{display:inline-flex}body.depth-route .depth-select:not([hidden]){display:block;font-size:12px;margin:0 0 7px}.depth-select select{color:#fff;background:#25303b;border:1px solid #87929e;border-radius:6px;padding:4px}body.depth-route .depth-base-record,body.depth-route #rk,body.depth-route .ov-share,body.depth-route .ov-share-toast{display:none!important}';document.head.appendChild(css);
    routeMode(false);
  }
  function routeEnd(won,reason){
    var b=routeLog(),i=leg;retryLeg=won?0:leg;endBtn.lastChild.nodeValue=won?'첫 단계부터 다시':'이 단계 재도전';
    S.gameOver(0,[['이번 단계',(i+1)+'/'+LEGS.length],['판정',reason],['이 기기 완료',b.length+'/'+LEGS.length],['단계 최고',b[i]?routeTime(b[i]):'없음']],{noRecord:true,win:won,title:won?'원정 완료':'도전 종료',kick:'EXPEDITION'});
  }

  // 계약은 각각 같은 시작 조건에서 다시 도전. 지형은 다섯 원본 테마, 목표와 지급 장비는 매번 다르게.
  var LEGS=[
    {name:'고리 행성 채굴',ore:12,ice:0,items:0,drill:0,boss:0,limit:95,power:1,lives:3},
    {name:'얼음 띠 해빙',ore:8,ice:8,items:0,drill:0,boss:0,limit:95,power:2,lives:3},
    {name:'불꽃 띠 돌진',ore:8,ice:0,items:0,drill:5,boss:0,limit:95,power:3,lives:3},
    {name:'수정 골짜기 구난',ore:10,ice:0,items:3,drill:0,boss:0,limit:100,power:3,lives:3},
    {name:'거대 운석 원정',ore:16,ice:0,items:0,drill:0,boss:1,limit:105,power:4,lives:3}
  ];
  var contractStats={ice:0,items:0,drill:0,boss:0}, taskLine=null;
  function legHint(i){var l=LEGS[i];return [l.ore?'광석 '+l.ore+'개':'',l.ice?'얼음 '+l.ice+'개':'',l.items?'보급 '+l.items+'개':'',l.drill?'드릴(톡·Space) 격파 '+l.drill+'개':'',l.boss?'거대 운석 격파':''].filter(Boolean).join(' · ')+' · '+l.limit+'초';}
  function contractMet(){var l=LEGS[leg];return oreN>=l.ore&&contractStats.ice>=l.ice&&contractStats.items>=l.items&&contractStats.drill>=l.drill&&contractStats.boss>=l.boss;}
  function contractLine(){
    if(!expedition||!taskLine)return;
    var l=LEGS[leg],v=[(leg+1)+'/5 '+l.name,'광석 '+Math.min(l.ore,oreN)+'/'+l.ore,
    l.ice?'얼음 '+Math.min(l.ice,contractStats.ice)+'/'+l.ice:'',l.items?'보급 '+Math.min(l.items,contractStats.items)+'/'+l.items:'',
    l.drill?(gauge>=100?'톡·Space ':'돌진 ')+Math.min(l.drill,contractStats.drill)+'/'+l.drill:'',l.boss?'거대 '+Math.min(l.boss,contractStats.boss)+'/1':'',Math.max(0,Math.ceil(l.limit-clock))+'초'].filter(Boolean).join(' · ');
    if(taskLine.textContent!==v)taskLine.textContent=v;
  }
  function startContract(n){leg=retryLeg=n;contractStats={ice:0,items:0,drill:0,boss:0};A.music.intensity(null);A.music.mood(null);resetField();S.banner((n+1)+'/5 · '+LEGS[n].name,legHint(n));contractLine();}
  function checkContract(){
    contractLine();if(dyingT>0)return false;
    if(contractMet()){
      routeStamp(clock);A.sfx('gold');if(leg===LEGS.length-1){A.music.intensity(null);routeEnd(true,'계약 달성');}
      else startContract(leg+1);return true;
    }
    if(clock>=LEGS[leg].limit){A.music.intensity(null);routeEnd(false,'시간 종료');return true;}return false;
  }

  var ORE_N = 8, LV = ['', '한 발', '두 발', '빠른 두 발', '세 발', '도우미 로봇', '추적탄'], RAD = [0, 18, 32, 53, 94], ZN = [['고리 행성 광산', '금맥이 박힌 돌을 노리세요'], ['얼음 띠', '얼음을 깨면 둘레가 느려져요'], ['불꽃 띠', '붉은 돌은 터지니 떨어져서!'], ['수정 골짜기', '수정에서 도움 물건이 나와요'], ['끝없는 광산', '모든 돌이 한꺼번에']];
  // 돌 종류 0 돌 1 금 2 얼음 3 불돌 4 수정
  var MIX = [[8, 3, 0, 0, 0.6], [5, 2, 5, 0, 0.7], [5, 2, 0.6, 4, 0.7], [5, 3, 1, 1, 2.4], [4, 3, 2.4, 2.4, 1.2]], IT = [['방패', '#8fd0ff'], ['자석', '#ff8aa0'], ['번쩍 폭탄', '#ffd23f']];
  var tut = A.get('neowa_rocks_tut', '') !== '1', tut2 = A.get('neowa_rocks_tut2', '') !== '1';
  function pan(x) { return A.clamp(x / W * 2 - 1, -1, 1); }
  function mult() { return 1 + Math.min(4, Math.floor(combo / 6)); }
  function burst(x, y, c, n, s, l, r) { if (!G3.on) fx.burst(x, y, c, n, s, l, r); }
  function say(x, y, m, c, z) { if (clock - sayT < 0.6) says = (says + 1) % 4; else says = 0; sayT = clock; var hw = Math.min(W / 2, m.length * (z || 22) * 0.44 + 10); fx.text(A.clamp(x, hw, W - hw), Math.max(TOP + 60, y - says * 30), m, c, z || 22); }
  function wrap(o, m) { if (o.x < -m) o.x += W + 2 * m; else if (o.x > W + m) o.x -= W + 2 * m; if (o.y < TOP - m) o.y += H - TOP + 2 * m; else if (o.y > H + m) o.y -= H - TOP + 2 * m; }
  // 가로 화면에서는 판을 넓히되 넓이는 비슷하게 해서 난이도를 맞춤
  function wide() { var iw = window.innerWidth, ih = window.innerHeight, k = iw + 'x' + ih; if (k === wideK) return; wideK = k; var pw = Math.max(260, Math.min(360, Math.round(iw * 0.28))), r = A.clamp((iw - pw - 16) / ih, 0.9, 2.2), h = Math.round(Math.sqrt(610000 / r)); S.cfg.land = [Math.round(h * r), h]; S.fit(); }
  function geo(sh) {
    var nW = sh.W, nH = sh.H, nT = sh.land ? 0 : 70; if (nW === W && nH === H && nT === TOP) return;
    var sx = nW / W, sy = (nH - nT) / (H - TOP); function m(o) { o.x *= sx; o.y = nT + (o.y - TOP) * sy; }
    if (P) { m(P); [rocks, shots, mis, ores, items, comets].forEach(function (l) { l.forEach(m); }); if (thief) m(thief); drags = {}; drag = null; } W = nW; H = nH; TOP = nT;
  }
  function pickKind() { var m = MIX[zone % 5], s = 0, i; for (i = 0; i < 5; i++) s += m[i]; s *= Math.random(); for (i = 0; i < 5; i++) if ((s -= m[i]) < 0) return i; return 0; }
  function addRock(x, y, size, k, a) {
    if (a == null) a = Math.random() * 6.2832; var sp = size === 4 ? 34 : (A.rand(40, 84) + Math.min(wave, 22) * 8) * [0, 1.75, 1.3, 1][size]; if (k === 4 && size > 2) size = 2;
    var r = { x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: RAD[size], size: size, k: k, hp: size === 4 ? 24 + wave * 7 : Math.round([0, 1, 3, 7][size] * (1 + Math.max(0, wave - 4) * (k === 2 ? 0.1 : 0.2))), rot: Math.random() * 6, vr: A.rand(-1, 1) * [0, 2.4, 1.5, 0.8, 0.25][size], ax: Math.random() * 6, v: A.irand(0, 2), hit: 0, cold: 0, t: 0, thr: 3 }; r.mh = r.hp; rocks.push(r); return r;
  }
  function startWave() {
    wave++; waveT = 0; gap = 0; var nz = Math.floor((wave - 1) / 3), n = Math.min(14, 2 + Math.ceil(wave * 0.9)), big = wave % 5 === 0; if (big) n = Math.max(2, n - 4); if(expedition){nz=leg;big=leg===4&&!contractStats.boss&&!rocks.some(function(r){return r.size===4&&!r.dead;});n=Math.max(1,Math.min(5+Math.floor(leg/2),Math.max(1,15-rocks.length)));}
    var fresh = nz !== zone || wave === 1; zone = nz;
    for (var i = 0; i < n + (big ? 1 : 0); i++) { // 화면 밖에서 들어오게 함. 우주선에서 가까운 쪽은 피함
      var g = big && i === 0, R = RAD[g ? 4 : 3], x, y, tr = 0; do { var side = Math.random() < H / (W + H); x = side ? (Math.random() < 0.5 ? -R : W + R) : A.rand(0, W); y = side ? A.rand(TOP, H) : (Math.random() < 0.5 ? TOP - R : H + R); } while (tr++ < 14 && Math.hypot(x - P.x, y - P.y) < 260);
      addRock(x, y, g ? 4 : 3, g?1:expedition?(i===0||i===1&&leg===0?1:leg===1&&i<4?2:leg===2&&i<4?0:leg===3&&i<5?4:i===2?1:pickKind()):wave<3&&i===0?1:pickKind(), Math.atan2(P.y + A.rand(-190, 190) - y, P.x + A.rand(-190, 190) - x));
    }
    if ((!expedition||leg>1)&&wave>=4&&wave%3===1) thief = { x: Math.random() < 0.5 ? -60 : W + 60, y: A.rand(TOP + 80, H - 120), vx: 0, vy: 0, hp: 14 + wave, bag: 0, t: 14, hit: 0, out: false };
    S.banner(big ? '거대 운석!' : fresh ? ZN[zone % 5][0] : wave + '번째 광맥', big ? '금덩이가 가득 들었어요' : fresh ? ZN[zone % 5][1] : thief ? '도둑 접시가 광석을 노려요' : '운석이 다가와요'); if (wave > 1) A.sfx(big ? 'warn' : 'level'); if (A.music) A.music.intensity(big ? 2 : null); ev.push({ t: fresh && wave > 1 ? 'zone' : 'wave' });
  }
  function reset(){if(expedition)startContract(retryLeg);else resetField();}
  function resetField() {
    if(expedition)later.length=0;
    P = { x: W / 2, y: TOP + (H - TOP) * 0.58, vx: 0, vy: 0, a: -Math.PI / 2, inv: 2.4, fire: 0.5, mf: 2, h: -Math.PI / 2 }; rocks = []; shots = []; mis = []; ores = []; items = []; thief = null; comets = []; comT = 6; wave = 0; zone = 0; score = 0; lives = 3; power = 1; oreN = 0; oreG = 0; gauge = 0; shield = 0; combo = 0; comboT = 0; best = 0; broke = 0; dyingT = 0; drillT = 0; drags = {}; drag = null; keys = {}; push = [0, 0]; clock = 0; ev.length = 0; ev.push({ t: 'reset' }); fx.clear();if(expedition){var l=LEGS[leg];power=l.power;lives=l.lives;shield=leg===0?1:0;gauge=l.drill?100:0;last='';document.querySelector('.g-hud .h-box.c .h-lb').textContent='계약';}startWave();hud();
  }
  function charge(n) { if (drillT > 0) return; var was = gauge; gauge = Math.min(100, gauge + n); if (was < 100 && gauge >= 100) { say(P.x, P.y - 46, '드릴 준비!', '#ffc07a', 24); A.sfx('charge', 1.2); ev.push({ t: 'full' }); } }
  function drill() {
    if (S.state !== 'playing' || dyingT > 0 || gauge < 100 || drillT > 0) return; gauge = 0; drillT = 3.2; if (tut2) { if(!expedition){tut2=false;A.set('neowa_rocks_tut2','1');} }
    P.h = Math.hypot(push[0], push[1]) > 0.2 ? Math.atan2(push[1], push[0]) : P.a; ev.push({ t: 'drill', x: P.x, y: P.y }); S.banner('드릴 돌진!', '돌을 그대로 뚫고 가요'); A.sfx('power'); A.sfx('whoosh', 0.7); fx.shake(8, 0.3); A.vibrate(50); if (A.music) A.music.intensity(2);
  }
  function hurt(x, y) {
    if (P.inv > 0 || dyingT > 0 || drillT > 0) return;
    if (shield > 0) { shield = 0; P.inv = 1.4; ev.push({ t: 'block', x: P.x, y: P.y }); say(P.x, P.y - 46, '방패가 막았어요', '#bfe4ff'); A.sfx('steel'); fx.shake(6, 0.2); return; }
    lives--; P.inv = 2.4; oreG = 0; combo = 0; var a = Math.atan2(P.y - y, P.x - x); P.vx = Math.cos(a) * 320; P.vy = Math.sin(a) * 320; ev.push({ t: 'hurt', x: P.x, y: P.y }); burst(P.x, P.y, '#ffb070', 30, 380, 0.7, 3.5); fx.shake(13, 0.45); if (!G3.on) fx.flashIt('#ff5a3a', 0.4); S.slow(0.35, 0.25); A.sfx('hurt', 1, pan(P.x)); A.sfx('boom', 0.8, pan(P.x)); A.vibrate(150);
    if (lives <= 0) { dyingT = 1.7; ev.push({ t: 'die', x: P.x, y: P.y }); A.sfx('bigboom'); if (A.music) A.music.intensity(null); } else if (lives === 1) A.sfx('warn', 1.2); hud();
  }
  function dropOre(x, y, n, p) { for (var i = 0; i < n; i++) { var a = Math.random() * 6.2832, s = A.rand(40, 120) * (p || 1); ores.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, s: Math.random() }); } }
  function hitRock(r,d,q,byDrill) { if(r.dead)return;r.hp-=d;r.hit=.1;if(r.hp<=0)breakRock(r,byDrill); else if (!q) { ev.push({ t: 'hit', x: r.x, y: r.y, r: r.r, k: r.k, a: Math.atan2(P.y - r.y, P.x - r.x) }); A.sfx('steel', 0.9 + (3 - r.size) * 0.15, pan(r.x)); } }
  function breakRock(r,byDrill) {
    if(expedition){if(r.k===2)contractStats.ice++;if(r.size===4)contractStats.boss++;if(byDrill)contractStats.drill++;}
    r.dead = true; broke++; combo++; comboT = 2.4; best = Math.max(best, combo); var g = [0, 100, 60, 40, 2000][r.size] * mult(), i, a = Math.random() * 6.28; score += g; charge([0, 1.4, 2, 3, 30][r.size]);
    ev.push({ t: 'break', x: r.x, y: r.y, r: r.r, k: r.k, size: r.size }); burst(r.x, r.y, ['#b09a84', '#ffc63a', '#bfe8ff', '#ff8a4a', '#d8a0f0'][r.k], 8 + r.size * 6, 180 + r.size * 50, 0.6, 3); A.sfx(r.size > 1 ? 'boom' : 'hit', 1.1 + (3 - r.size) * 0.18, pan(r.x)); fx.shake(r.size * 1.8, 0.14); if (combo > 4 && combo % 6 === 0) { say(r.x, r.y - 20, '연속 ' + combo + ' · 점수 ×' + mult(), '#ffe08a', 24); A.sfx('combo', 1 + Math.min(combo, 40) * 0.015); }
    if (r.size === 4) { lives = Math.min(5, lives + 1); say(r.x, r.y - 30, '거대 운석 격파! +' + A.fmt(g), '#ffe08a', 28); say(P.x, P.y - 50, '목숨 +1', '#ffb0c0', 24); fx.shake(20, 0.8); S.slow(0.25, 0.5); A.sfx('bigboom'); A.sfx('gold'); A.vibrate(200); dropOre(r.x, r.y, 14, 2.4); for (i = 0; i < 3; i++) addRock(r.x, r.y, 3, i ? 0 : 1, a + i * 2.1); if (A.music) A.music.intensity(null); return; }
    if (r.k === 1) { dropOre(r.x, r.y, r.size + 1, 1.2); A.sfx('coin', 0.8, pan(r.x)); } else if (Math.random() < 0.2) dropOre(r.x, r.y, 1);
    if (r.k === 4) { items.push({ x: r.x, y: r.y, k: pickItem(), t: 12 }); A.sfx('ding', 1.2, pan(r.x)); return; }
    if (r.k === 3) { later.push({ t: 0.09, x: r.x, y: r.y, R: 70 + r.size * 34 }); return; }
    if (r.k === 2) { ev.push({ t: 'freeze', x: r.x, y: r.y, R: 170 }); A.sfx('ring', 1.4, pan(r.x)); rocks.forEach(function (q) { if (!q.dead && Math.hypot(q.x - r.x, q.y - r.y) < 170 + q.r) q.cold = 3.2; }); }
    if (r.size > 1) { addRock(r.x + Math.cos(a) * r.r * 0.4, r.y + Math.sin(a) * r.r * 0.4, r.size - 1, r.k, a); addRock(r.x - Math.cos(a) * r.r * 0.4, r.y - Math.sin(a) * r.r * 0.4, r.size - 1, r.k, a + Math.PI + A.rand(-0.5, 0.5)); }
  }
  function pickItem() { return shield ? A.irand(1, 2) : A.irand(0, 2); }
  var later = [];
  function blast(b) { // 불돌 폭발: 둘레 돌에 큰 피해, 연달아 터짐
    ev.push({ t: 'blast', x: b.x, y: b.y, R: b.R }); burst(b.x, b.y, '#ff9a4a', 40, 460, 0.6, 5); A.sfx('bigboom', 1.25, pan(b.x)); fx.shake(10, 0.25); rocks.slice().forEach(function (q) { if (!q.dead && Math.hypot(q.x - b.x, q.y - b.y) < b.R + q.r) hitRock(q, 5, 1); }); if (thief && Math.hypot(thief.x - b.x, thief.y - b.y) < b.R + 40) hitThief(6); if (Math.hypot(P.x - b.x, P.y - b.y) < b.R * 0.62) hurt(b.x, b.y);
  }
  function hitThief(d) { var h = thief; h.hp -= d; h.hit = 0.1; if (h.hp > 0) { A.sfx('steel', 1.4, pan(h.x)); ev.push({ t: 'hit', x: h.x, y: h.y, r: 34, k: 9, a: 0 }); return; } thief = null; var g = 800 * mult(); score += g; say(h.x, h.y - 40, '도둑 잡았다! +' + g, '#ffe08a', 26); dropOre(h.x, h.y, 6 + h.bag, 1.8); items.push({ x: h.x, y: h.y, k: pickItem(), t: 12 }); ev.push({ t: 'thief', x: h.x, y: h.y }); burst(h.x, h.y, '#9ae0a0', 40, 420, 0.8, 4); A.sfx('bigboom', 1.1); A.sfx('gold'); fx.shake(12, 0.4); charge(25); }
  function near(x, y, far) { var b = null, bd = far || 1e9; rocks.forEach(function (r) { if (r.dead) return; var d = Math.hypot(r.x - x, r.y - y) - r.r; if (r.x < -r.r * 0.6 || r.x > W + r.r * 0.6 || r.y < TOP - r.r * 0.6 || r.y > H + r.r * 0.6) return; if (d < bd) { bd = d; b = r; } }); if (thief) { var d = Math.hypot(thief.x - x, thief.y - y) - 60; if (d < bd) b = thief; } return b; }
  function levelUp() { oreG = 0; if (power < 6) { power++; say(P.x, P.y - 50, LV[power] + '!', '#ffe08a', 26); ev.push({ t: 'level', x: P.x, y: P.y }); A.sfx('level'); A.sfx('power', 1.2); } else { score += 500 * mult(); say(P.x, P.y - 50, '광석 가득 +' + 500 * mult(), '#ffe08a', 24); A.sfx('gold'); ev.push({ t: 'level', x: P.x, y: P.y }); } }
  function update(dt) {
    fx.update(dt); clock += dt; waveT += dt; dr += dt * 2.6; var i, j, r, o, d, a;
    for (i = later.length - 1; i >= 0; i--) if ((later[i].t -= dt) <= 0) blast(later.splice(i, 1)[0]);
    if (dyingT > 0) { dyingT -= dt; rocks.forEach(function (q) { move(q, dt); }); if (dyingT <= 0) { later.length = 0; if(expedition)routeEnd(false,'우주선 파손');else S.gameOver(score, [['광맥', String(wave)], ['부순 돌', String(broke)], ['최고 연속', String(best)]]); } return; }
    if (comboT > 0 && (comboT -= dt) <= 0) combo = 0;
    // 조이스틱: 누른 곳에서 끈 쪽으로. 너무 멀리 끌면 중심이 따라옴
    var tx = 0, ty = 0; if (drag) { tx = drag.x - drag.sx; ty = drag.y - drag.sy; d = Math.hypot(tx, ty); if (d > 62) { drag.sx += tx / d * (d - 62); drag.sy += ty / d * (d - 62); } if (d > 9) { a = Math.min(1, d / 48); tx = tx / d * a; ty = ty / d * a; if (d > 30) tutDone(); } else tx = ty = 0; }
    var kx = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0), ky = (keys.ArrowDown || keys.s ? 1 : 0) - (keys.ArrowUp || keys.w ? 1 : 0); if (kx || ky) { d = Math.hypot(kx, ky); tx = kx / d; ty = ky / d; tutDone(); } push[0] = tx; push[1] = ty;
    if (drillT > 0) {
      drillT -= dt; var tg = near(P.x, P.y), w = Math.hypot(tx, ty) > 0.2 ? Math.atan2(ty, tx) : tg ? Math.atan2(tg.y - P.y, tg.x - P.x) : P.h; a = Math.atan2(Math.sin(w - P.h), Math.cos(w - P.h)); P.h += A.clamp(a, -5.5 * dt, 5.5 * dt); P.a = P.h; P.vx = Math.cos(P.h) * 560; P.vy = Math.sin(P.h) * 560; if (drillT <= 0) { P.inv = Math.max(P.inv, 1.1); P.vx *= 0.4; P.vy *= 0.4; ev.push({ t: 'drillend' }); if (A.music) A.music.intensity(null); }
    } else {
      P.vx += tx * 1250 * dt; P.vy += ty * 1250 * dt; a = Math.exp(-(tx || ty ? 2.4 : 2.9) * dt); P.vx *= a; P.vy *= a; d = Math.hypot(P.vx, P.vy); if (d > 390) { P.vx *= 390 / d; P.vy *= 390 / d; }
      var aim = near(P.x, P.y), want = aim ? Math.atan2(aim.y + aim.vy * 0.15 - P.y, aim.x + aim.vx * 0.15 - P.x) : d > 30 ? Math.atan2(P.vy, P.vx) : P.a; a = Math.atan2(Math.sin(want - P.a), Math.cos(want - P.a)); P.a += A.clamp(a, -11 * dt, 11 * dt);
      P.fire -= dt; if (P.fire <= 0 && aim) { P.fire = [0, 0.21, 0.22, 0.17, 0.2, 0.19, 0.18][power]; var L = power >= 4 ? [[-7, -0.13], [0, 0], [7, 0.13]] : power >= 2 ? [[-7, 0], [7, 0]] : [[0, 0]]; L.forEach(function (q) { shots.push({ x: P.x + Math.cos(P.a) * 24 - Math.sin(P.a) * q[0], y: P.y + Math.sin(P.a) * 24 + Math.cos(P.a) * q[0], vx: Math.cos(P.a + q[1]) * 800, vy: Math.sin(P.a + q[1]) * 800, life: 0.72 }); }); ev.push({ t: 'shot', x: P.x + Math.cos(P.a) * 26, y: P.y + Math.sin(P.a) * 26 }); A.sfx('shoot', 0.85, pan(P.x)); }
      if (power >= 6 && (P.mf -= dt) <= 0 && aim) { P.mf = 1.5; for (i = -1; i < 2; i += 2) mis.push({ x: P.x, y: P.y, a: P.a + i * 1.1, sp: 200, t: 2.4 }); A.sfx('whoosh', 1.5, pan(P.x)); }
    }
    P.x += P.vx * dt; P.y += P.vy * dt; wrap(P, 22); if (P.inv > 0) P.inv -= dt;
    for (i = shots.length - 1; i >= 0; i--) { o = shots[i]; o.x += o.vx * dt; o.y += o.vy * dt; o.life -= dt; if (o.life <= 0 || o.x < -20 || o.x > W + 20 || o.y < TOP - 30 || o.y > H + 20) shots.splice(i, 1); }
    for (i = mis.length - 1; i >= 0; i--) { o = mis[i]; o.t -= dt; o.sp = Math.min(620, o.sp + 700 * dt); var tt = near(o.x, o.y); if (tt) { a = Math.atan2(tt.y - o.y, tt.x - o.x) - o.a; a = Math.atan2(Math.sin(a), Math.cos(a)); o.a += A.clamp(a, -7 * dt, 7 * dt); } o.x += Math.cos(o.a) * o.sp * dt; o.y += Math.sin(o.a) * o.sp * dt; if (o.t <= 0) mis.splice(i, 1); }
    var dx = P.x + Math.cos(dr) * 62, dy = P.y + Math.sin(dr) * 62;
    for (i = rocks.length - 1; i >= 0; i--) {
      r = rocks[i]; if (r.dead) { rocks.splice(i, 1); continue; } move(r, dt);
      if (r.size === 4 && (r.thr -= dt) <= 0) { r.thr = 3.4; a = Math.atan2(P.y - r.y, P.x - r.x); var q = addRock(r.x + Math.cos(a) * 80, r.y + Math.sin(a) * 80, 1, 0, a); q.vx *= 1.5; q.vy *= 1.5; ev.push({ t: 'throw', x: q.x, y: q.y }); A.sfx('drop', 0.8, pan(r.x)); }
      for (j = shots.length - 1; j >= 0 && !r.dead; j--) if (Math.hypot(shots[j].x - r.x, shots[j].y - r.y) < r.r + 5) { ev.push({ t: 'spark', x: shots[j].x, y: shots[j].y }); shots.splice(j, 1); hitRock(r, 1); }
      for (j = mis.length - 1; j >= 0 && !r.dead; j--) if (Math.hypot(mis[j].x - r.x, mis[j].y - r.y) < r.r + 10) { ev.push({ t: 'pop', x: mis[j].x, y: mis[j].y }); mis.splice(j, 1); hitRock(r, 4); }
      if (r.dead) continue; if (power >= 5 && Math.hypot(dx - r.x, dy - r.y) < r.r + 13 && (r.saw = (r.saw || 0) - dt) <= 0) { r.saw = 0.12; hitRock(r, 1); if (r.dead) continue; }
      d = Math.hypot(r.x - P.x, r.y - P.y); if (drillT > 0) { if (d < r.r + 30 && (r.saw = (r.saw || 0) - dt) <= 0) { r.saw = 0.1; hitRock(r,r.size===4?4:99,0,true); fx.shake(5, 0.1); } } else if (d < r.r * 0.86 + 13) hurt(r.x, r.y);
    }
    if (thief) stepThief(dt); stepComets(dt);
    for (i = ores.length - 1; i >= 0; i--) {
      o = ores[i]; o.t += dt; d = Math.hypot(P.x - o.x, P.y - o.y); a = Math.exp(-1.6 * dt); o.vx *= a; o.vy *= a; if (o.pull || (d < 135 && o.t > 0.25)) { a = (o.pull ? 900 : 620) / Math.max(d, 1); o.x += (P.x - o.x) * a * dt; o.y += (P.y - o.y) * a * dt; } else { o.x += o.vx * dt; o.y += o.vy * dt; } o.x = A.clamp(o.x, 14, W - 14); o.y = A.clamp(o.y, TOP + 14, H - 14);
      if (d < 28) { ores.splice(i, 1); oreN++; oreG++; score += 30 * mult(); charge(2.4); ev.push({ t: 'ore', x: o.x, y: o.y }); A.sfx('coin', 1 + (oreN % 8) * 0.05, pan(o.x)); if (oreG >= ORE_N) levelUp(); } else if (o.t > 11) ores.splice(i, 1);
    }
    for (i = items.length - 1; i >= 0; i--) { o = items[i]; o.t -= dt; if (o.t <= 0) { items.splice(i, 1); continue; } if (Math.hypot(P.x - o.x, P.y - o.y) < 44) { items.splice(i, 1);if(expedition)contractStats.items++;score+=200; say(o.x, o.y - 30, IT[o.k][0] + '!', IT[o.k][1], 26); ev.push({ t: 'item', x: o.x, y: o.y, k: o.k }); A.sfx('power'); if (o.k === 0) shield = 1; else if (o.k === 1) ores.forEach(function (q) { q.pull = true; }), dropOre(o.x, o.y, 5, 1), ores.slice(-5).forEach(function (q) { q.pull = true; }); else { ev.push({ t: 'nova', x: P.x, y: P.y }); fx.shake(16, 0.5); A.sfx('bigboom'); rocks.slice().forEach(function (q) { if (q.x > -40 && q.x < W + 40 && q.y > TOP - 40 && q.y < H + 40) hitRock(q, 4, 1); }); if (thief) hitThief(8); } } }
    if(expedition&&checkContract())return;
    if (!rocks.length || waveT > (wave % 5 ? 21 : 34) - Math.min(11, wave * 0.7)) { gap += dt; if (gap > 1) { if (!rocks.length) { var cg = 200 + wave * 50; score += cg; say(W / 2, TOP + (H - TOP) * 0.42, '광맥 정리 +' + cg, '#ffe08a', 24); A.sfx('gold'); } startWave(); } }
    hud();
  }
  function move(r, dt) { r.t += dt; if (r.cold > 0) r.cold -= dt; if (r.hit > 0) r.hit -= dt; var k = r.cold > 0 ? 0.3 : 1; r.x += r.vx * dt * k; r.y += r.vy * dt * k; r.rot += r.vr * dt * k; wrap(r, r.r + 6); }
  // 불꼬리 혜성: 붉은 선으로 먼저 알려 주고 우주선이 있던 쪽으로 빠르게 지나감. 총으로는 못 막고 드릴로만 부숨
  function stepComets(dt) {
    if (wave > 2 && (comT -= dt) <= 0) { comT = Math.max(1.5, 7.5 - wave * 0.32) * A.rand(0.8, 1.25); var a = Math.random() * 6.2832, R = Math.hypot(W, H) * 0.62, tx = P.x + P.vx * 0.5, ty = P.y + P.vy * 0.5; comets.push({ x: tx - Math.cos(a) * R, y: ty - Math.sin(a) * R, a: a, w: 1, t: 0 }); A.sfx('warn', 1.3, pan(P.x)); }
    for (var i = comets.length - 1; i >= 0; i--) {
      var c = comets[i], sp = 620 + Math.min(260, wave * 12); if (c.w > 0) { c.w -= dt; if (c.w <= 0) A.sfx('whoosh', 0.8); continue; } c.t += dt; c.x += Math.cos(c.a) * sp * dt; c.y += Math.sin(c.a) * sp * dt; var d = Math.hypot(c.x - P.x, c.y - P.y);
      if (d < 46 && drillT > 0) { comets.splice(i, 1); score += 300 * mult(); say(c.x, c.y - 30, '혜성 격파 +' + 300 * mult(), '#ffe08a', 24); ev.push({ t: 'blast', x: c.x, y: c.y, R: 70 }); A.sfx('bigboom', 1.3); fx.shake(10, 0.2); dropOre(c.x, c.y, 3, 1.5); continue; }
      if (d < 31) hurt(c.x - Math.cos(c.a) * 20, c.y - Math.sin(c.a) * 20); if (c.t * sp > Math.hypot(W, H) * 1.5) comets.splice(i, 1);
    }
  }
  function stepThief(dt) {
    var h = thief, t = null, bd = 1e9, i; h.t -= dt; if (h.hit > 0) h.hit -= dt; if (h.t < 0) h.out = true; if (!h.out) ores.forEach(function (o) { var d = Math.hypot(o.x - h.x, o.y - h.y); if (d < bd) { bd = d; t = o; } });
    var gx = h.out ? (h.x < W / 2 ? -120 : W + 120) : t ? t.x : W / 2 + Math.cos(clock * 0.7) * W * 0.36, gy = h.out ? h.y : t ? t.y : TOP + (H - TOP) * (0.4 + Math.sin(clock * 0.9) * 0.28), d2 = Math.hypot(gx - h.x, gy - h.y) || 1, sp = h.out ? 230 : 135; h.vx += ((gx - h.x) / d2 * sp - h.vx) * Math.min(1, dt * 3); h.vy += ((gy - h.y) / d2 * sp - h.vy) * Math.min(1, dt * 3); h.x += h.vx * dt; h.y += h.vy * dt;
    for (i = ores.length - 1; i >= 0; i--) if (!h.out && Math.hypot(ores[i].x - h.x, ores[i].y - h.y) < 34) { ores.splice(i, 1); h.bag++; A.sfx('pop', 0.7, pan(h.x)); }
    for (i = shots.length - 1; i >= 0; i--) if (Math.hypot(shots[i].x - h.x, shots[i].y - h.y) < 36) { ev.push({ t: 'spark', x: shots[i].x, y: shots[i].y }); shots.splice(i, 1); hitThief(1); if (!thief) return; }
    for (i = mis.length - 1; i >= 0; i--) if (Math.hypot(mis[i].x - h.x, mis[i].y - h.y) < 40) { ev.push({ t: 'pop', x: mis[i].x, y: mis[i].y }); mis.splice(i, 1); hitThief(4); if (!thief) return; }
    if (Math.hypot(P.x - h.x, P.y - h.y) < 46) { if (drillT > 0) { hitThief(99); return; } hurt(h.x, h.y); } if (h.out && (h.x < -90 || h.x > W + 90)) { if (h.bag) say(W / 2, TOP + 90, '도둑이 광석 ' + h.bag + '개를 가져갔어요', '#ffc0a8', 20); thief = null; }
  }

  /* ---------- 2D 그림(3D를 못 쓰는 기기) ---------- */
  var BG = [['#33407a', '#c98f78', '#e8c08a'], ['#1f5a86', '#7fc0d8', '#d8f0fa'], ['#5a3358', '#d8785a', '#8a4038'], ['#2f5a62', '#7ac0a0', '#b890d8'], ['#2a2f62', '#7a78c0', '#d0a0b8']], RC = [['#8d7d6e', '#b3a291', '#665a50'], ['#8a765a', '#ffcf4a', '#64543e'], ['#9fd3ea', '#e6f7ff', '#6aa6c4'], ['#5a3f3c', '#ff8a3c', '#3a2a2c'], ['#8a6aa8', '#e2b0ff', '#5f4678']];
  function rng(i) { var s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  function rock2(k, v) { return A.sprite('rkr' + k + v, 200, 200, function (x) { var C = RC[k], i, a, n = 13, g; x.translate(100, 100); x.beginPath(); for (i = 0; i < n; i++) { a = i / n * 6.2832; var d = 78 + rng(i + v * 31 + k * 7) * 22; x.lineTo(Math.cos(a) * d, Math.sin(a) * d); } x.closePath(); g = x.createRadialGradient(-35, -40, 10, 0, 0, 105); g.addColorStop(0, C[k === 1 || k === 3 ? 0 : 1]); g.addColorStop(0.6, C[0]); g.addColorStop(1, C[2]); x.fillStyle = g; x.fill(); x.save(); x.clip(); for (i = 0; i < 6; i++) { var px = (rng(i + v * 11 + 60) - 0.5) * 130, py = (rng(i + v * 17 + 90) - 0.5) * 130, pr = 8 + rng(i + v) * 15; if (k === 1 || k === 3 || k === 4) { x.fillStyle = C[1]; x.beginPath(); x.moveTo(px, py - pr); x.lineTo(px + pr, py); x.lineTo(px + 2, py + pr); x.lineTo(px - pr, py + 2); x.fill(); } else { x.fillStyle = 'rgba(0,0,0,.16)'; x.beginPath(); x.arc(px, py, pr, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.14)'; x.beginPath(); x.arc(px + 2, py + 3, pr * 0.8, 0, 7); x.fill(); } } x.restore(); }); }
  function draw2D(c) {
    var o = fx.offset(), t = S.time, i, B = BG[zone % 5], g = c.createLinearGradient(0, 0, W * 0.4, H); g.addColorStop(0, B[0]); g.addColorStop(1, B[1]); c.save(); c.translate(o[0], o[1]); c.fillStyle = g; c.fillRect(-20, -20, W + 40, H + 40);
    for (i = 0; i < 70; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.2 + rng(i) * 0.5) + ')'; c.fillRect(rng(i + 60) * W, rng(i + 90) * H, 2, 2); }
    c.save(); c.globalAlpha = 0.55; c.translate(W * 0.84, H * 0.86); g = c.createRadialGradient(-70, -90, 20, 0, 0, 220); g.addColorStop(0, B[2]); g.addColorStop(1, B[0]); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 210, 0, 7); c.fill(); c.strokeStyle = B[2]; c.lineWidth = 16; c.beginPath(); c.ellipse(0, 0, 320, 70, -0.4, 0.35, 2.8); c.stroke(); c.restore();
    var L = P ? rocks : [{ x: 120, y: 260, r: 53, k: 1, v: 0, rot: t * 0.3 }, { x: 420, y: 380, r: 53, k: 0, v: 1, rot: -t * 0.2 }, { x: 160, y: 700, r: 32, k: 2, v: 2, rot: t * 0.5 }, { x: 400, y: 780, r: 32, k: 4, v: 0, rot: t * 0.4 }];
    L.forEach(function (r) { A.draw(c, rock2(r.k, r.v), r.x, r.y, r.r / 90, r.rot); if (r.hit > 0) { c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.arc(r.x, r.y, r.r * 0.95, 0, 7); c.fill(); } if (r.cold > 0) { c.strokeStyle = 'rgba(200,240,255,.8)'; c.lineWidth = 3; c.beginPath(); c.arc(r.x, r.y, r.r + 4, 0, 7); c.stroke(); } if (r.size === 4) bar(c, r); });
    ores.forEach(function (q) { if (q.t > 8.5 && Math.floor(q.t * 8) % 2) return; c.save(); c.translate(q.x, q.y); c.rotate(q.t * 2 + q.s * 6); c.fillStyle = '#ffc62e'; c.beginPath(); c.moveTo(0, -11); c.lineTo(9, -2); c.lineTo(5, 9); c.lineTo(-6, 9); c.lineTo(-9, -3); c.fill(); c.fillStyle = '#fff0a8'; c.beginPath(); c.moveTo(0, -8); c.lineTo(5, -2); c.lineTo(-3, 0); c.fill(); c.restore(); });
    items.forEach(function (q) { c.save(); c.translate(q.x, q.y + Math.sin(t * 4) * 3); c.fillStyle = '#fff'; A.rr(c, -22, -22, 44, 44, 12); c.fill(); c.fillStyle = IT[q.k][1]; A.rr(c, -18, -18, 36, 36, 9); c.fill(); c.fillStyle = '#20304a'; c.font = '800 19px "Pretendard Variable",system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(['막', '석', '펑'][q.k], 0, 1); c.restore(); });
    comets.forEach(function (q) { var ca = Math.cos(q.a), sa = Math.sin(q.a); if (q.w > 0) { c.strokeStyle = 'rgba(255,90,60,' + (0.3 + 0.35 * Math.sin(q.w * 22)) + ')'; c.lineWidth = 6; c.setLineDash([22, 14]); c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x + ca * 2400, q.y + sa * 2400); c.stroke(); c.setLineDash([]); } else { c.fillStyle = 'rgba(255,170,80,.45)'; c.beginPath(); c.moveTo(q.x - sa * 20, q.y + ca * 20); c.lineTo(q.x - ca * 150, q.y - sa * 150); c.lineTo(q.x + sa * 20, q.y - ca * 20); c.fill(); c.fillStyle = '#c8542a'; c.beginPath(); c.arc(q.x, q.y, 21, 0, 7); c.fill(); } });
    if (thief) { c.save(); c.translate(thief.x, thief.y); c.rotate(Math.sin(t * 5) * 0.1); c.fillStyle = 'rgba(190,240,255,.8)'; c.beginPath(); c.arc(0, -8, 18, 3.14, 0); c.fill(); c.fillStyle = thief.hit > 0 ? '#fff' : '#5fae78'; c.beginPath(); c.ellipse(0, 0, 38, 14, 0, 0, 7); c.fill(); c.fillStyle = '#ffd23f'; for (i = -2; i < 3; i++) { c.beginPath(); c.arc(i * 13, 3, 3, 0, 7); c.fill(); } c.restore(); }
    c.lineCap = 'round'; shots.forEach(function (s) { c.strokeStyle = '#ffb03a'; c.lineWidth = 6; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - s.vx * 0.022, s.y - s.vy * 0.022); c.stroke(); c.strokeStyle = '#fff6d8'; c.lineWidth = 2.5; c.stroke(); }); mis.forEach(function (s) { c.strokeStyle = '#e8503a'; c.lineWidth = 7; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - Math.cos(s.a) * 14, s.y - Math.sin(s.a) * 14); c.stroke(); });
    if (dyingT <= 0 && !(P && P.inv > 0 && Math.floor(P.inv * 12) % 2)) { var x = P ? P.x : W / 2, y = P ? P.y : H * 0.55, a = P ? P.a : -1.57; if (power >= 5 && P) { c.fillStyle = '#f0f4f8'; c.beginPath(); c.arc(x + Math.cos(dr) * 62, y + Math.sin(dr) * 62, 11, 0, 7); c.fill(); c.fillStyle = '#3f8fd0'; c.beginPath(); c.arc(x + Math.cos(dr) * 62, y + Math.sin(dr) * 62, 5, 0, 7); c.fill(); } c.save(); c.translate(x, y); c.rotate(a); if (drillT > 0) c.scale(1.35, 1.35); if (push[0] || push[1] || drillT > 0) { c.fillStyle = '#ff9a3a'; [-10, 10].forEach(function (q) { c.beginPath(); c.moveTo(-15, q - 5); c.lineTo(-28 - Math.random() * 9, q); c.lineTo(-15, q + 5); c.fill(); }); } c.fillStyle = '#5a6470'; A.rr(c, -18, -17, 20, 10, 4); c.fill(); A.rr(c, -18, 7, 20, 10, 4); c.fill(); c.fillStyle = '#f2b21e'; A.rr(c, -14, -12, 28, 24, 10); c.fill(); c.fillStyle = '#c8d2dc'; c.beginPath(); c.moveTo(13, -8); c.lineTo(29, 0); c.lineTo(13, 8); c.fill(); c.fillStyle = '#5ab8e8'; c.beginPath(); c.arc(1, 0, 7, 0, 7); c.fill(); c.restore(); if (shield) { c.strokeStyle = 'rgba(160,215,255,.9)'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 34, 0, 7); c.stroke(); } }
    fx.draw(c); c.restore(); fx.drawFlash(c, W, H);
  }
  function bar(c, r) { var w = 110; c.fillStyle = 'rgba(20,24,40,.6)'; A.rr(c, r.x - w / 2 - 3, r.y - 6, w + 6, 13, 6); c.fill(); c.fillStyle = '#ff8a3c'; A.rr(c, r.x - w / 2, r.y - 3, Math.max(6, w * r.hp / r.mh), 7, 3); c.fill(); }
  function chip(c, m, y, col) { c.font = '700 18px "Pretendard Variable",system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; var w = c.measureText(m).width + 38; c.fillStyle = 'rgba(28,34,58,.86)'; A.rr(c, W / 2 - w / 2, y - 22, w, 44, 22); c.fill(); c.fillStyle = col || '#fff'; c.fillText(m, W / 2, y + 1); }
  var shade = null;
  function over(c) {
    if (S.state !== 'playing' && S.state !== 'paused') return; var touch = document.body.classList.contains('touch');
    if (!S.land) { if (!shade) { shade = c.createLinearGradient(0, 0, 0, 110); shade.addColorStop(0, 'rgba(18,20,44,.6)'); shade.addColorStop(1, 'rgba(18,20,44,0)'); } c.fillStyle = shade; c.fillRect(0, 0, W, 110); }
    if (G3.on) rocks.forEach(function (r) { if (r.size === 4 && r.hp < r.mh) bar(c, r); });
    if (drag && S.state === 'playing') { var jx = drag.x - drag.sx, jy = drag.y - drag.sy, jl = Math.hypot(jx, jy), jk = jl > 50 ? 50 / jl : 1; c.strokeStyle = 'rgba(255,255,255,.34)'; c.lineWidth = 3; c.beginPath(); c.arc(drag.sx, drag.sy, 54, 0, 7); c.stroke(); c.fillStyle = 'rgba(255,255,255,.34)'; c.beginPath(); c.arc(drag.sx + jx * jk, drag.sy + jy * jk, 21, 0, 7); c.fill(); }
    if (S.state !== 'playing' || dyingT > 0) return; var y = H - (S.land ? 84 : 96); if (gauge>=100&&!expedition&&(tut2||clock%6<3)) chip(c, touch ? '화면을 톡 눌렀다 떼면 드릴 돌진!' : 'Space를 누르면 드릴 돌진!', y, '#ffc88a'); else if (tut && clock > 2.2&&!expedition) chip(c, touch ? '누른 채 끌면 그쪽으로 날아가요. 총은 저절로 나가요' : '방향키로 날아요. 총은 저절로 나가요', y);
  }
  function render(c) { wide(); if (!G3.draw(c, fx)) { draw2D(c); ev.length = 0; } over(c); }
  function tutDone() { if(!expedition&&tut&&clock>1){ tut = false; A.set('neowa_rocks_tut', '1'); } }
  var last = '', gBox = document.createElement('div'), $ = function (i) { return document.getElementById(i); }; gBox.className = 'rk-g'; gBox.innerHTML = '<div><span></span><i><b></b></i></div><div class="d"><span>드릴</span><i><b></b></i></div>'; $('stage').appendChild(gBox); var gs = gBox.querySelectorAll('b'), gt = gBox.querySelector('span');
  function hud() { var g = drillT > 0 ? drillT / 3.2 * 100 : gauge, k = [score, wave, lives, power, oreG, g | 0, combo].join(); if (k === last) return; last = k; $('hA').textContent = A.fmt(score); $('hB').textContent=expedition?(leg+1)+'/5':wave; $('hC').textContent = lives; if ($('hMult')) $('hMult').textContent = mult() > 1 ? '연속 ' + combo + ' · ×' + mult() : ''; gt.textContent = LV[power]; gs[0].style.width = oreG / ORE_N * 100 + '%'; gs[1].style.width = g + '%'; gBox.lastChild.className = 'd' + (gauge >= 100 || drillT > 0 ? ' hot' : ''); }
  var stage = $('stage');
  stage.addEventListener('pointerdown', function (e) { if (S.state !== 'playing') return; var p = S.toLocal(e); if (drag) { drill(); return; } drag = { x: p.x, y: p.y, sx: p.x, sy: p.y, id: e.pointerId, t: performance.now(), far: 0 }; try { stage.setPointerCapture(e.pointerId); } catch (er) {} });
  stage.addEventListener('pointermove', function (e) { if (drag && drag.id === e.pointerId) { var p = S.toLocal(e); drag.far = Math.max(drag.far, Math.hypot(p.x - drag.sx, p.y - drag.sy)); drag.x = p.x; drag.y = p.y; } });
  function end(e) { if (!drag || e.pointerId !== drag.id) return; var tap = e.type === 'pointerup' && drag.far < 16 && performance.now() - drag.t < 320; drag = null; if (tap) drill(); } stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
  window.addEventListener('blur', function () { keys = {}; drag = null; });
  function kn(e) { return e.key.length === 1 ? e.key.toLowerCase() : e.key; }
  var S = new A.Shell({ id: 'rocks', W: W, H: H, land: [780, 720], bloom: 0, onResize: geo, reset: reset, update: update, idle: function (dt) { fx.update(dt); }, render: render, keydown: function (e) { keys[kn(e)] = true; if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) drill(); }, keyup: function (e) { keys[kn(e)] = false; } });
  routeMenu();
  var modeCss=document.createElement('style');modeCss.textContent='body.depth-route .g-banner b{font-size:clamp(22px,7cqw,40px);letter-spacing:0;padding:0 8px;overflow-wrap:break-word}body.depth-route .g-banner span{font-size:12px;letter-spacing:0;padding:0 8px}.rk-g .rk-task{display:none}body.depth-route .rk-g{flex-wrap:wrap}body.depth-route .rk-g .rk-task{display:block;flex:0 0 100%;padding:6px 9px;border-radius:9px;background:#19243bed;color:#fff1be;font:700 12px/1.3 system-ui;text-align:center;white-space:normal;box-sizing:border-box;order:-1}';document.head.appendChild(modeCss);
  taskLine=document.createElement('div');taskLine.className='rk-task';gBox.insertBefore(taskLine,gBox.firstChild);
  // 바의 마지막 항목은 여전히 기존 드릴 막대. 새 목표 줄은 텍스트만 표시.
  var oldPause=S.pause;S.pause=function(){if(expedition){keys={};drag=null;}oldPause();};
  boot3D();
})();
