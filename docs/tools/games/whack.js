(function () {
  'use strict';
  /* 두더지 탭: 60초 동안 튀어나오는 두더지를 잡는 게임
     - 두더지 종류: mole 보통, hard 안전모(두 번), gold 황금(3배 +1초), star 별(보이는 두더지를 한꺼번에), bomb 폭탄(-5초), chick 병아리(누르면 안 됨)
     - 한가운데(남은 30초쯤) 대왕 두더지: 6.5초 안에 여러 번 눌러 잡으면 큰 점수와 +3초
     - 튀어나오자마자 잡으면 '빠르다!' 보너스. 이어서 잡으면 배율(최대 5배)
     - 3D 그림은 assets/arcade/3d/whack.js. 3D를 못 쓰면 아래 2D 그림 */
  var A = Arcade, W = 540, H = 960, CX = [110, 270, 430], CY = [350, 556, 780], HR = 62, G3 = null, EV = [];
  function on3() { return !!(G3 && G3.on); }
  function ev(t, i, o) { if (!on3()) return; o = o || {}; o.t = t; o.i = i; if (EV.length < 80) EV.push(o); }
  // 가로 화면은 720x720 정사각형 판: 구멍 간격을 넓혀 판이 크게 보이게. 진행 중인 두더지는 위치만 옮김
  function geo(sh) { W = sh ? sh.W : 540; H = sh ? sh.H : 960; var land = !!(sh && sh.land);
    CX = land ? [170, 360, 550] : [110, 270, 430]; CY = land ? [240, 420, 618] : [350, 556, 780];
    if (holes) holes.forEach(function (h, i) { h.x = CX[i % 3]; h.y = CY[Math.floor(i / 3)]; }); }
  var fx = new A.FX();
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
  // 첫 판 안내: 처음 한 번만 판 위에 띄우고, 올바른 행동을 하면 사라짐 (저장 키 neowa_whack_tut)
  var tutOn = A.get('neowa_whack_tut', '') !== '1';
  function tutDone() { if (tutOn) { tutOn = false; A.set('neowa_whack_tut', '1'); } }
  function tutDraw(c, y, touchTxt, keyTxt, tx, ty) {
    if (!tutOn || S.state !== 'playing') return;
    var txt = document.body.classList.contains('touch') ? touchTxt : keyTxt, fs = 22, b = Math.abs(Math.sin(S.time * 4)) * 12;
    c.save(); c.font = '700 ' + fs + 'px "Pretendard Variable",system-ui';
    var w = c.measureText(txt).width + 48; if (w > W - 24) { fs = Math.floor(fs * (W - 72) / (w - 48)); c.font = '700 ' + fs + 'px "Pretendard Variable",system-ui'; w = W - 24; }
    c.fillStyle = 'rgba(0,0,0,.66)'; A.rr(c, W / 2 - w / 2, y - 25, w, 50, 25); c.fill(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, W / 2, y + 1);
    if (tx != null) { // 가리키는 곳을 향해 통통 튀는 화살표
      var a = Math.atan2(ty - y, tx - W / 2), d = Math.hypot(tx - W / 2, ty - y), r = Math.max(0, d - 40 - b), ax = W / 2 + Math.cos(a) * r, ay = y + Math.sin(a) * r;
      c.translate(ax, ay); c.rotate(a); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(16, 0); c.lineTo(-10, -13); c.lineTo(-4, 0); c.lineTo(-10, 13); c.closePath(); c.fill();
    }
    c.restore();
  }
  // 종료 화면용: 개인 최고 기록과 비교
  function vsBest(sc) { sc = Math.floor(sc); return !S.best ? '첫 기록' : sc > S.best ? '+' + A.fmt(sc - S.best) + ' 신기록' : sc === S.best ? '타이' : '-' + A.fmt(S.best - sc); }

  // 기본 게임과 도전 기록은 섞지 않습니다. 선택은 이 탭 안에서만 유지합니다.
  var challenge = false, trialTitle = '텃밭 순회', trialKey = 'neowa_whack_gardens_v1';
  function readMedal() { return Math.max(0, Math.min(6, A.getInt(trialKey))); }
  function keepMedal(n) { if (n > readMedal()) A.set(trialKey, n); }
  function installModeMenu() {
    var group = document.querySelector('#ovStart .ov-mode'), desc = document.querySelector('#ovStart .ov-desc'), original = desc.textContent;
    var btns = group.querySelectorAll('[data-mode]');
    var chip = document.querySelector('#ovStart .ov-ctrl span:last-child').lastChild, originalChip = chip.nodeValue;
    var basePlays=S.playsKey;
    function showPlays(active) {
      S.playsKey=active?'neowa_whack_gardens_plays_v1':basePlays;
      document.querySelectorAll('[data-plays]').forEach(function(el) {
        var label=el.parentElement.querySelector('span');if(label)label.textContent=active?'도전 횟수':'플레이 횟수';
        el.textContent=A.fmt(A.getInt(S.playsKey));
      });
    }
    function pick(i) {
      challenge = i === 1; showPlays(challenge); chip.nodeValue = challenge ? '6개 텃밭 순회' : originalChip;
      for (var j = 0; j < btns.length; j++) { btns[j].classList.toggle('on', i === j); btns[j].setAttribute('aria-pressed', String(i === j)); }
      desc.textContent = challenge ? '여섯 텃밭의 수확 목표를 달성하세요. 안전모는 두 번, 병아리는 피하세요' + ' · 이 기기 최고 ' + readMedal() + '판 통과' : original;
      document.body.classList.toggle('localTrial', challenge);
    }
    var recordLabels = document.querySelectorAll('[data-best]'); for (var j=0; j<recordLabels.length; j++) recordLabels[j].parentElement.classList.add('classicBest');
    var css = document.createElement('style'); css.textContent = 'body.localTrial #rk,body.localTrial .classicBest,body.localTrial .ov-share,body.localTrial .ov-share-toast{display:none!important}'; document.head.appendChild(css);
    for (var i = 0; i < btns.length; i++) (function (n) { btns[n].addEventListener('click', function (e) { e.stopPropagation(); pick(n); }); })(i);
    // 재도전과 별개로 메뉴로 돌아갈 수 있습니다. 링크이므로 터치·Enter 모두 동일합니다.
    var back = document.createElement('a'); back.className='btn btn-g'; back.href='./'; back.textContent='모드 선택'; var box=document.querySelector('#ovOver .ov-col'); box.insertBefore(back,box.querySelector('.ov-next'));
    pick(0);
  }

  // [이름, 시간, 목표 대상, 필요한 수, 지정 등장 주기]
  var gardens = [
    ['새싹밭',28,'any',9,0], ['안전모밭',30,'hard',5,3], ['황금밭',30,'gold',6,3],
    ['보호구역',30,'clean',12,4], ['별빛밭',29,'star',5,4], ['왕의 텃밭',32,'final',17,4]
  ], garden=0, picked=0, spawned=0, settleT=0, introT=0;
  var tasks={any:'두더지 잡기',hard:'안전모 잡기',gold:'황금 잡기',clean:'안전하게 잡기',star:'별 잡기',final:'수확하고 대왕 잡기'};
  function field() { return gardens[garden]; }
  function beginField() {
    var f=field(); time=f[1]; picked=0; spawned=0; settleT=0; introT=1.75; boss=null; bossDone=false; el=0; combo=0; spawnT=0.3; feverShown=false;
    holes.forEach(function(h){h.kind=null;h.hit=0;h.up=0;}); A.music.mood(null); lastKind=''; var labs=document.querySelectorAll('.g-hud .h-lb'); var text=['수확','안전모','황금','보호 수확','별','수확+대왕'][garden]; if(labs.length===3){labs[2].textContent=text;labs[0].textContent=(garden+1)+'/6 텃밭';} var panelLabs=S.panelSlot && S.panelSlot.querySelectorAll('.gp-stats span');if(panelLabs && panelLabs[2]){panelLabs[2].textContent=text;panelLabs[0].textContent=(garden+1)+'/6 텃밭';}
    S.banner((garden+1)+'/6 '+f[0], tasks[f[2]]+' '+f[3]+'마리'); hud();
  }
  function finishField(win) {
    var cleared=garden+(win?1:0); keepMedal(cleared); over=true;
    S.gameOver(score,[['이번 점수',A.fmt(score)+'점'],['통과',cleared+'/6'],['이번 수확',hits+'마리'],['기기 최고',readMedal()+'/6']],{noRecord:true,win:win,title:win?'순회 완주':'순회 종료',kick:trialTitle});
  }
  function quota() { var f=field();return picked>=f[3] && (f[2]!=='final' || bossDone && !boss && bossCleared); }
  var bossCleared=false;
  function adjustGardenKind(k) {
    spawned++; var f=field(), n=f[4]; if(f[2]==='clean' && spawned%4===0) return spawned%8===0?'bomb':'chick';
    if (n && spawned%n===0 && (f[2]==='hard'||f[2]==='gold'||f[2]==='star')) return f[2];
    if(garden>=3 && spawned%7===0) return 'hard';
    return k;
  }
  var holes, time, score, combo, bestCombo, hits, spawnT, over, el, feverShown, boss = null, bossDone = false, fastN = 0, lastKind = '';
  function reset() { holes = []; for (var i = 0; i < 9; i++) holes.push({ x: CX[i % 3], y: CY[Math.floor(i / 3)], up: 0, kind: null, life: 0, hit: 0, hp: 1, age: 0 }); time = 60; boss = null; bossDone = false; fastN = 0; EV.length = 0; ev('reset', 0); score = 0; combo = 0; bestCombo = 0; hits = 0; spawnT = 0.5; over = false; el = 0; feverShown = false; A.music.mood(null); fx.clear(); if(challenge){garden=0;bossCleared=false;beginField();} else hud(); }
  function pan(h) { return A.clamp(h.x / W * 2 - 1, -1, 1); }
  function mult() { return Math.min(5, 1 + Math.floor(combo / 5)) * (fever() ? 2 : 1); }
  function spawn() {
    var lv = challenge ? Math.min(1, garden*0.14+el/110) : Math.min(1, el / 55), free = holes.filter(function (h) { return !h.kind; }); if (free.length < 2) { spawnT = 0.15; return; }
    var h = A.pick(free), r = Math.random(), k = 'mole', b0 = el < 6 ? 0 : 0.09 + lv * 0.08; if (r < 0.09) k = 'gold'; else if (r < 0.09 + b0) k = 'bomb'; else if (el > 12 && r < 0.09 + b0 + 0.07) k = 'chick'; else if (el > 9 && r < 0.09 + b0 + 0.07 + 0.10 + lv * 0.08) k = 'hard'; else if (el > 16 && r > 0.955) k = 'star';
    if (k !== 'mole' && k === lastKind && k !== 'hard') k = 'mole'; if(challenge) k=adjustGardenKind(k); lastKind = k; h.kind = k; h.hp = k === 'hard' ? 2 : 1; h.life = A.rand(0.95, 1.35) - lv * 0.45 + (k === 'hard' ? 0.45 : 0); h.up = 0; h.hit = 0; h.age = 0; ev('up', holes.indexOf(h), { k: k });
    A.sfx(k === 'gold' || k === 'star' ? 'chip' : 'slide', k === 'bomb' ? 0.6 : k === 'chick' ? 1.7 : 1.2, pan(h)); spawnT = Math.max(0.26, 0.72 - lv * 0.42) * A.rand(0.7, 1.2) * (fever() ? 0.75 : 1);
  }
  function hitMole(i, chain) { // 두더지 하나 잡기
    var h=holes[i]; if(challenge){var task=field()[2]; if(task==='any'||task==='clean'||task==='final'||task===h.kind) picked=Math.min(field()[3],picked+1);}
    var gold = h.kind === 'gold', fast = !chain && h.age < 0.42; h.hit = 0.32; combo++; hits++; bestCombo = Math.max(bestCombo, combo); var pts = ((gold ? 30 : h.kind === 'hard' ? 20 : 10) + (fast ? 5 : 0)) * mult(); score += pts;
    if (gold) { time = Math.min(99, time + 1); fx.text(h.x, h.y - 128, '+1초', '#b8ffb0', 22); } if (fast) { fastN++; fx.text(h.x, h.y - 122, '빠르다!', '#cfeaff', 19); }
    fx.text(h.x, h.y - 92, '+' + pts, gold ? '#ffe066' : '#ffffff', 22 + Math.min(12, combo * 0.5)); ev('hit', i, { k: h.kind, c: combo }); if (!on3()) fx.burst(h.x, h.y - 30, gold ? '#ffd166' : '#ffb547', 16, 260, 0.45, 3);
    if (combo % 10 === 0) { fx.text(W / 2, Math.round(H * 0.21), combo + ' 콤보!', '#ffd166', 38); A.sfx('level'); ev('combo', i); }
    A.sfx(gold ? 'gold' : 'hit', 1 + Math.min(combo, 15) * 0.04, pan(h)); if (combo % 5 === 0) A.sfx('combo', 1 + Math.min(combo, 12) * 0.05); A.vibrate(14); fx.shake(gold ? 6 : 3.5, 0.09);
  }
  function whack(i) {
    if (S.state !== 'playing' || over || (challenge && (introT > 0 || settleT > 0 || quota()))) return; var h = holes[i]; ev('swing', i);
    if (boss) { hitBoss(); return; } if (h.hit > 0) return; // 이미 잡은 두더지를 한 번 더 눌러도 콤보는 그대로
    if (!h.kind) { if (combo > 0) fx.text(h.x, h.y - 60, '헛방!', '#ffb8a8', 20); combo = 0; A.sfx('whoosh', 1.2, pan(h)); ev('miss', i); hud(); return; }
    if (h.kind === 'bomb') { if(challenge && field()[2]==='clean') picked=Math.max(0,picked-2); h.hit = 0.3; time = Math.max(0, time - 5); combo = 0; ev('bomb', i); if (!on3()) fx.burst(h.x, h.y - 30, '#ff8a4d', 30, 360, 0.6, 4); fx.flashIt('#ff5533', 0.3); fx.shake(16, 0.4); fx.text(h.x, h.y - 80, '-5초', '#ff8a7a', 32); A.sfx('bigboom', 1, pan(h)); A.vibrate(140); }
    else if (h.kind === 'chick') { if(challenge && field()[2]==='clean') picked=Math.max(0,picked-2); h.hit = 0.3; combo = 0; score = Math.max(0, score - 20); ev('chick', i); fx.text(h.x, h.y - 80, '병아리는 안 돼요 -20', '#ffe9a0', 20); A.sfx('wrong', 1.3, pan(h)); A.vibrate(60); }
    else if (h.kind === 'hard' && h.hp > 1) { h.hp--; h.life = Math.max(h.life, 0.55); ev('clang', i); fx.text(h.x, h.y - 100, '한 번 더!', '#ffe9a0', 20); A.sfx('puck', 1.3, pan(h)); fx.shake(3, 0.08); A.vibrate(20); tutDone(); }
    else if (h.kind === 'star') { tutDone(); ev('star', i); A.sfx('power'); fx.shake(12, 0.3); S.slow(0.4, 0.2); hitMole(i); holes.forEach(function (o, n) { if (n !== i && o.kind && !(o.hit > 0) && o.kind !== 'chick') { if (o.kind === 'bomb') { o.hit = 0.3; ev('puff', n); } else hitMole(n, true); } }); }
    else { tutDone(); hitMole(i); }
    hud();
  }
  // 대왕 두더지
  function startBoss() { bossDone = true; holes.forEach(function (h) { h.kind = null; h.up = 0; h.hit = 0; }); boss = { hp: 14, max: 14, t: 6.5, up: 0, hit: 0, out: 0 }; S.banner('대왕 두더지!', '가라앉기 전에 마구 두드리세요'); A.sfx('warn'); A.sfx('bigboom', 0.7); fx.shake(10, 0.6); ev('boss', 4); }
  function hitBoss() {
    if (boss.up < 0.5 || boss.out) return; boss.hp--; boss.hit = 0.16; var pts = 10 * mult(); score += pts; hits += 0; fx.text(holes[4].x + A.rand(-60, 60), holes[4].y - 190, '+' + pts, '#ffffff', 24); ev('bossHit', 4, { hp: boss.hp }); A.sfx('hit', 0.7 + (boss.max - boss.hp) * 0.05); fx.shake(6, 0.1); A.vibrate(20);
    if (boss.hp <= 0) { boss.out = 1; boss.win = true; if(challenge) bossCleared=true; combo += 5; bestCombo = Math.max(bestCombo, combo); score += 300; time = Math.min(99, time + 3); fx.text(W / 2, holes[4].y - 230, '대왕 두더지 +300', '#ffe066', 36); fx.text(W / 2, holes[4].y - 190, '+3초', '#b8ffb0', 26); A.sfx('win'); A.sfx('bigboom'); fx.shake(18, 0.5); S.slow(0.3, 0.5); A.vibrate([60, 40, 100]); ev('bossWin', 4); } hud();
  }
  function fever() { return time <= 10 && time > 0; }
  function update(dt) {
    fx.update(dt); if (over) return;
    if(challenge) {
      if(introT>0){introT-=dt; return;}
      if(settleT>0){settleT-=dt;if(settleT<=0){if(garden===5){finishField(true);return;}garden++;beginField();}return;}
      if(quota()){ settleT=1.1;keepMedal(garden+1);S.banner(field()[0]+' 통과',garden===5?'여섯 텃밭 완주':'다음 텃밭으로');A.sfx('level');return;}
    }
    if (boss) { // 대왕이 나온 동안 시간은 멈춤
      boss.hit = Math.max(0, boss.hit - dt); if (boss.out) { boss.out += dt; boss.up = Math.max(0, boss.up - dt * (boss.win ? 1.4 : 2.5)); if (boss.out > 2) { if(challenge && garden===5 && !boss.win){boss=null;finishField(false);return;} boss = null; spawnT = 0.4; } } else { boss.up = Math.min(1, boss.up + dt * 2.4); boss.t -= dt; if (boss.t <= 0) { boss.out = 1; fx.text(W / 2, holes[4].y - 190, '달아났어요', '#ffd8c8', 28); A.sfx('drop'); ev('bossGone', 4); } } hud(); return; }
    var pt = Math.ceil(time); time -= dt; el += dt; if (!bossDone && (challenge ? garden===5 && el>=12 : time <= 31)) { startBoss(); return; }
    if (!feverShown && time <= 10) { feverShown = true; S.banner('피버 타임!', '마지막 10초 점수 2배'); A.sfx('level'); A.music.mood('danger'); ev('fever', 4); }
    if (pt !== Math.ceil(time) && pt <= 5 && time > 0) A.sfx('warn'); if (time <= 0) { if(challenge){time=0;hud();finishField(false);return;} time = 0; over = true; hud(); ev('over', 4); S.gameOver(score, [['잡은 두더지', String(hits)], ['최대 콤보', String(bestCombo)], ['최고 대비', vsBest(score)]], { kick: 'TIME UP', win: true }); return; }
    spawnT -= dt; if (spawnT <= 0) spawn();
    holes.forEach(function (h, i) {
      if (!h.kind) return; h.age += dt;
      if (h.hit > 0) { h.hit -= dt; h.up = Math.max(0, h.up - dt * 4.5); if (h.hit <= 0) { h.kind = null; h.up = 0; } return; }
      h.life -= dt; h.up = h.life > 0.15 ? Math.min(1, h.up + dt * 8) : Math.max(0, h.up - dt * 8);
      if (h.life <= 0) { if (h.kind !== 'bomb' && h.kind !== 'chick') { if (combo >= 3) { A.sfx('wrong', 1, pan(h)); fx.text(h.x, h.y - 60, '놓쳤다', '#ffb8a8', 18); } combo = 0; ev('escape', i); } h.kind = null; h.up = 0; }
    });
    hud();
  }
  /* 그림: 정원 배경, 흙더미 구멍, 두더지·황금 두더지·폭탄 (한 번만 그려 저장) */
  // 배경은 화면 크기별로 따로 그림. 가로(720x720)는 구멍이 위로 올라가므로 하늘·울타리를 120 위로 올림
  function bgSpr() { var dy = H < 900 ? -120 : 0; return A.sprite('wbg' + W + 'x' + H, W, H, function (x) {
    x.translate(0, dy); var H = H0() - dy; // 이 그림 안의 H = 옮긴 좌표 기준 바닥
    var g = x.createLinearGradient(0, 0, 0, 960); g.addColorStop(0, '#2a1640'); g.addColorStop(0.16, '#a8506a'); g.addColorStop(0.24, '#ffb37a'); g.addColorStop(0.25, '#3f7a2c'); g.addColorStop(1, '#1d4a18');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    // 해와 먼 언덕
    var sg = x.createRadialGradient(400, 210, 0, 400, 210, 120); sg.addColorStop(0, 'rgba(255,240,190,1)'); sg.addColorStop(0.3, 'rgba(255,200,130,.6)'); sg.addColorStop(1, 'rgba(255,170,110,0)'); x.fillStyle = sg; x.fillRect(250, 80, 300, 260);
    [['#5a8a3a', 230, 40], ['#4a7f30', 245, 26]].forEach(function (h, k) { x.fillStyle = h[0]; x.beginPath(); x.moveTo(0, h[1]); for (var i = 0; i <= 12; i++) x.lineTo(i * W / 12, h[1] - Math.sin(i * 1.1 + k * 2) * h[2] - h[2]); x.lineTo(W, H); x.lineTo(0, H); x.fill(); });
    // 울타리
    x.fillStyle = '#e8d2a8'; for (var fx2 = 6; fx2 < W; fx2 += 34) { x.fillRect(fx2, 206, 10, 44); x.beginPath(); x.moveTo(fx2, 206); x.lineTo(fx2 + 5, 198); x.lineTo(fx2 + 10, 206); x.fill(); }
    x.fillRect(0, 216, W, 6); x.fillRect(0, 236, W, 6);
    // 잔디 결
    for (var i = 0; i < 1400; i++) { var gx = Math.random() * W, gy = 250 + Math.random() * (H - 250); x.strokeStyle = 'hsla(' + (95 + Math.random() * 20) + ',55%,' + (24 + Math.random() * 22) + '%,.8)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx + A.rand(-3, 3), gy - A.rand(5, 11)); x.stroke(); }
    // 꽃
    for (i = 0; i < 40; i++) { var fxx = Math.random() * W, fy = 260 + Math.random() * (H - 280), col = A.pick(['#ff9ecf', '#ffe066', '#ffffff', '#b48cff']); x.fillStyle = col; for (var k = 0; k < 5; k++) { var a = k / 5 * Math.PI * 2; x.beginPath(); x.arc(fxx + Math.cos(a) * 3.5, fy + Math.sin(a) * 3.5, 2.6, 0, 7); x.fill(); } x.fillStyle = '#ffb547'; x.beginPath(); x.arc(fxx, fy, 2, 0, 7); x.fill(); }
  }); }
  function H0() { return H; }
  var HOLE = A.sprite('whole', 200, 120, function (x) { // 흙더미 + 구멍 (뒤쪽)
    x.translate(100, 60);
    var g = x.createRadialGradient(0, -6, 10, 0, 0, 96); g.addColorStop(0, '#8a5a30'); g.addColorStop(0.7, '#6a4020'); g.addColorStop(1, 'rgba(60,35,15,0)');
    x.fillStyle = g; x.beginPath(); x.ellipse(0, 4, 96, 46, 0, 0, 7); x.fill();
    var hg = x.createRadialGradient(0, 6, 4, 0, 0, HR); hg.addColorStop(0, '#000'); hg.addColorStop(0.8, '#140a03'); hg.addColorStop(1, '#2a160a');
    x.fillStyle = hg; x.beginPath(); x.ellipse(0, 0, HR, HR * 0.38, 0, 0, 7); x.fill();
  });
  var LIP = A.sprite('wlip', 200, 80, function (x) { // 구멍 앞쪽 흙 테두리 (두더지 앞에 그려 가림)
    x.translate(100, 10);
    var g = x.createLinearGradient(0, 0, 0, 40); g.addColorStop(0, '#a87040'); g.addColorStop(1, '#5a3418');
    x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, HR + 6, HR * 0.38 + 4, 0, 0, Math.PI); x.ellipse(0, 6, HR + 14, HR * 0.38 + 16, 0, Math.PI, 0, true); x.fill();
    x.fillStyle = 'rgba(255,220,170,.35)'; x.beginPath(); x.ellipse(-20, 14, 16, 4, -0.1, 0, 7); x.fill(); x.beginPath(); x.ellipse(30, 18, 10, 3, 0.1, 0, 7); x.fill();
  });
  function moleSpr(kind, hit) {
    return A.sprite('wm' + kind + (hit ? 'h' : ''), 120, 140, function (x) {
      x.translate(60, 74);
      if (kind === 'bomb') {
        var bg = x.createRadialGradient(-14, -16, 4, 0, 0, 48); bg.addColorStop(0, '#6a6a7a'); bg.addColorStop(0.35, '#2a2a33'); bg.addColorStop(1, '#0a0a0e');
        x.fillStyle = bg; x.beginPath(); x.arc(0, 4, 44, 0, 7); x.fill();
        x.fillStyle = '#3a3a44'; x.fillRect(-12, -46, 24, 12); x.strokeStyle = '#c8a070'; x.lineWidth = 4; x.beginPath(); x.moveTo(0, -46); x.quadraticCurveTo(14, -62, 6, -70); x.stroke();
        x.fillStyle = '#ff4d6d'; x.font = '700 40px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('✕', 0, 8);
        x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.ellipse(-18, -14, 9, 5, -0.6, 0, 7); x.fill();
        return;
      }
      var gold = kind === 'gold', base = gold ? '#ffd166' : '#a8693a', dark = gold ? '#c8901a' : '#6a3a1a';
      var g = x.createRadialGradient(-14, -24, 6, 0, 0, 62); g.addColorStop(0, gold ? '#fff2c0' : '#d08a50'); g.addColorStop(0.5, base); g.addColorStop(1, dark);
      x.fillStyle = g; x.beginPath(); x.ellipse(0, 6, 46, 58, 0, 0, 7); x.fill();
      x.fillStyle = gold ? '#fff0b0' : '#e8b88a'; x.beginPath(); x.ellipse(0, 28, 28, 30, 0, 0, 7); x.fill(); // 배
      if (hit) { // 어지러운 눈
        x.strokeStyle = '#1a0d04'; x.lineWidth = 3.5; [-15, 15].forEach(function (ex) { x.beginPath(); x.moveTo(ex - 6, -20); x.lineTo(ex + 6, -8); x.moveTo(ex + 6, -20); x.lineTo(ex - 6, -8); x.stroke(); });
      } else {
        [-15, 15].forEach(function (ex) { x.fillStyle = '#1a0d04'; x.beginPath(); x.ellipse(ex, -14, 6, 7.5, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(ex + 2, -17, 2.4, 0, 7); x.fill(); });
        x.fillStyle = 'rgba(255,120,150,.45)'; x.beginPath(); x.ellipse(-26, 2, 7, 4, 0, 0, 7); x.ellipse(26, 2, 7, 4, 0, 0, 7); x.fill();
      }
      x.fillStyle = '#ff7aa8'; x.beginPath(); x.ellipse(0, 0, 10, 7, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.arc(-3, -2, 2.4, 0, 7); x.fill();
      x.fillStyle = '#fff'; x.fillRect(-6, 8, 5, 8); x.fillRect(1, 8, 5, 8);
      x.strokeStyle = 'rgba(30,15,5,.5)'; x.lineWidth = 1.4; [-1, 1].forEach(function (sd) { for (var k = -1; k <= 1; k++) { x.beginPath(); x.moveTo(sd * 12, 3 + k * 3); x.lineTo(sd * 32, k * 7); x.stroke(); } });
      x.fillStyle = gold ? '#e8a830' : '#8a5028'; [-1, 1].forEach(function (sd) { x.beginPath(); x.ellipse(sd * 36, 40, 12, 8, sd * 0.4, 0, 7); x.fill(); }); // 손
      if (gold) { // 왕관
        x.fillStyle = '#ffe066'; x.strokeStyle = '#c8901a'; x.lineWidth = 2; x.beginPath(); x.moveTo(-20, -44); x.lineTo(-22, -64); x.lineTo(-10, -52); x.lineTo(0, -68); x.lineTo(10, -52); x.lineTo(22, -64); x.lineTo(20, -44); x.closePath(); x.fill(); x.stroke();
        x.fillStyle = '#ff4d6d'; x.beginPath(); x.arc(0, -52, 3.5, 0, 7); x.fill();
      }
    });
  }
  // 안전모·별·병아리 덧그림
  function extra(c, h, x, y) { if (h.kind === 'hard') { c.fillStyle = h.hp > 1 ? '#4a96e8' : '#8aa8c8'; c.beginPath(); c.arc(x, y - 30, 38, Math.PI, 0); c.fill(); A.rr(c, x - 46, y - 34, 92, 9, 4); c.fill(); c.fillStyle = '#fff'; c.fillRect(x - 5, y - 67, 10, 32); } else if (h.kind === 'star') { c.fillStyle = '#ff6a5a'; A.rr(c, x - 38, y - 42, 76, 11, 5); c.fill(); c.fillStyle = '#ffe066'; c.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 7 : 16; c.lineTo(x + Math.cos(a) * r, y - 40 + Math.sin(a) * r); } c.fill(); } }
  function chick(c, x, y) { c.fillStyle = '#ffe04a'; c.beginPath(); c.ellipse(x, y + 14, 36, 34, 0, 0, 7); c.fill(); c.beginPath(); c.arc(x, y - 14, 25, 0, 7); c.fill(); c.fillStyle = '#ff9a2a'; c.beginPath(); c.moveTo(x - 7, y - 10); c.lineTo(x + 7, y - 10); c.lineTo(x, y + 1); c.fill(); c.fillStyle = '#222'; c.beginPath(); c.arc(x - 10, y - 18, 3.5, 0, 7); c.arc(x + 10, y - 18, 3.5, 0, 7); c.fill(); }
  function render2D(c) {
    var o = fx.offset(), t = S.time;
    c.save(); c.translate(o[0], o[1]);
    c.drawImage(bgSpr(), -10, -10, W + 20, H + 20);
    var hs = holes || CX.concat(CX, CX).map(function (x, i) { return { x: x, y: CY[Math.floor(i / 3)], kind: (i * 7 + Math.floor(t)) % 4 === 0 ? 'mole' : null, up: 1, hit: 0 }; }); if (boss) hs = hs.map(function (h, i) { return i === 4 ? { x: h.x, y: h.y, kind: null, up: 0, hit: 0, boss: 1 } : h; });
    hs.forEach(function (h, i) {
      A.draw(c, HOLE, h.x, h.y);
      if (h.kind) {
        c.save(); c.beginPath(); c.rect(h.x - 80, h.y - 170, 160, 170); c.clip();
        var y = h.y + 30 - h.up * 100, wob = h.hit > 0 ? Math.sin(t * 40) * 0.08 : Math.sin(t * 6 + i) * 0.03;
        if (h.kind === 'chick') chick(c, h.x, y); else { A.draw(c, moleSpr(h.kind === 'hard' || h.kind === 'star' ? 'mole' : h.kind, h.hit > 0), h.x, y, 1, wob); extra(c, h, h.x, y); }
        c.restore();
        if (h.kind === 'bomb' && !(h.hit > 0) && h.up > 0.5) { // 도화선 불꽃
          c.save(); c.globalCompositeOperation = 'lighter'; A.draw(c, A.glowDot('#ffb547', 6), h.x + 6, h.y + 30 - h.up * 100 - 70, 0.8 + Math.random() * 0.5); c.restore();
        }
        if (h.hit > 0 && h.kind !== 'bomb') { // 머리 위 도는 별
          c.fillStyle = '#ffe066'; for (var k = 0; k < 3; k++) { var a = t * 8 + k * 2.1; c.beginPath(); c.arc(h.x + Math.cos(a) * 30, h.y - 40 - h.up * 100 + Math.sin(a) * 8, 4, 0, 7); c.fill(); }
        }
        if (h.kind === 'gold' && !(h.hit > 0)) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5 + Math.sin(t * 10) * 0.3; A.draw(c, A.glowDot('#ffd166', 10), h.x + Math.sin(t * 3) * 30, h.y - 80 * h.up - 20, 1); c.restore(); }
      }
      if (h.boss) { c.save(); c.beginPath(); c.rect(h.x - 170, h.y - 330, 340, 330); c.clip(); A.draw(c, moleSpr('mole', boss.hit > 0), h.x, h.y + 60 - boss.up * 200, 2.3, Math.sin(t * 5) * 0.03); c.restore(); }
      A.draw(c, LIP, h.x, h.y + 20);
      { c.fillStyle = 'rgba(255,255,255,.28)'; c.font = '700 13px "Chakra Petch",system-ui'; c.textAlign = 'center'; c.fillText(String([7, 8, 9, 4, 5, 6, 1, 2, 3][i]), h.x, h.y + 52); }
    });
    c.restore();
  }
  function drawOver(c, t, d3) {
    var o = fx.offset(); c.save(); c.translate(o[0], o[1]);
    if (holes && S.state === 'playing' && !document.body.classList.contains('touch')) { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 15px "Chakra Petch",system-ui'; holes.forEach(function (h, i) { c.fillStyle = 'rgba(20,14,8,.45)'; c.beginPath(); c.arc(h.x, h.y + 58, 12, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.9)'; c.fillText(String([7, 8, 9, 4, 5, 6, 1, 2, 3][i]), h.x, h.y + 59); }); }
    if (boss && !boss.out) { var bw = 260, bx = W / 2 - bw / 2, by = H < 900 ? 66 : 150; c.fillStyle = 'rgba(20,14,8,.6)'; A.rr(c, bx - 10, by - 24, bw + 20, 50, 16); c.fill(); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.font = '800 15px "Pretendard Variable",system-ui'; c.fillText('대왕 두더지', bx, by - 10); c.textAlign = 'right'; c.fillText(boss.t.toFixed(1) + '초', bx + bw, by - 10); c.fillStyle = 'rgba(255,255,255,.22)'; A.rr(c, bx, by + 4, bw, 12, 6); c.fill(); c.fillStyle = '#ff7a4a'; A.rr(c, bx, by + 4, Math.max(12, bw * boss.hp / boss.max), 12, 6); c.fill(); }
    if (holes && fever() && S.state === 'playing') { c.strokeStyle = 'rgba(255,209,102,' + (0.45 + Math.sin(t * 10) * 0.25) + ')'; c.lineWidth = 8; c.strokeRect(4, 4, W - 8, H - 8); }
    if (!d3) fx.draw(c); c.restore(); if (!d3) fx.drawFlash(c, W, H);
    if (holes && tutOn) { var tm = null; holes.forEach(function (h) { if (!tm && h.kind === 'mole' && !h.hit) tm = h; }); tutDraw(c, Math.max(50, CY[0] - 170), '튀어나온 두더지를 탭!', '두더지를 클릭하거나 숫자 키 1~9', tm ? tm.x : null, tm ? tm.y - 80 : null); }
  }
  function render(c) { var d3 = !!(G3 && G3.draw(c, fx)); if (!d3) render2D(c); drawOver(c, S.time, d3); }  // 3D일 때 fx는 G3.draw가 그림
  function state3() { return { ev: EV, state: S.state, W: W, H: H, CX: CX, CY: CY, holes: holes, boss: boss, fever: !!holes && fever() && S.state === 'playing', el: el || 0, time: time, combo: combo || 0, over: over }; }
  var last = '';
  function hud() { var k = score + '|' + Math.ceil(time) + '|' + combo + '|' + fever(); if(challenge) k += '|'+garden+'|'+picked; if (k === last) return; last = k; document.getElementById('hA').textContent = A.fmt(score); document.getElementById('hB').textContent = Math.ceil(time); document.getElementById('hC').textContent = challenge ? picked+'/'+field()[3] : combo; var tt = document.getElementById('hB'); tt.style.color = time <= 10 ? '#ff4d6d' : ''; var m = mult(); document.getElementById('hMult').textContent = m > 1 ? '×' + m : ''; }
  document.getElementById('stage').addEventListener('pointerdown', function (e) {
    if (S.state !== 'playing' || challenge && (introT>0||settleT>0)) return; var p = S.toLocal(e), best = -1, bd = 1e9;
    holes.forEach(function (h, i) { var d = Math.hypot(p.x - h.x, (p.y - (h.y - 40)) * 0.8); if (d < bd) { bd = d; best = i; } });
    if (boss && Math.hypot(p.x - holes[4].x, p.y - (holes[4].y - 110)) < 210) { whack(4); return; } if (bd < 104) whack(best);
  });
  var KEYPAD = { '7': 0, '8': 1, '9': 2, '4': 3, '5': 4, '6': 5, '1': 6, '2': 7, '3': 8 };
  var S = new A.Shell({ id: 'whack', W: W, H: H, land: [720, 720], onResize: geo, reset: reset, update: update, idle: function (dt) { fx.update(dt); }, render: render,
    keydown: function (e) { if(challenge && (introT>0||settleT>0))return; if (KEYPAD[e.key] != null && !e.repeat) whack(KEYPAD[e.key]); else if (boss && e.key === ' ' && !e.repeat) whack(4); } });
  installModeMenu();
  function js(u, f) { var s = document.createElement('script'); s.src = u; s.onload = f; document.head.appendChild(s); }
  js('../assets/arcade/g3d.js?v=1', function () { js('../assets/arcade/3d/kit.js?v=1', function () { G3 = A.G3D.boot('whack', state3, { ver: 1, pr: 1.75, soft: true }); }); });
  // 가로 화면: 점수판을 오른쪽 패널로 옮김 (게임판 위 점수판은 가로에서 숨김)
  (function () {
    var hudEl = document.querySelector('.g-hud'); if (!hudEl || !S.panelSlot) return; hudEl.setAttribute('data-land-hide', '');
    var lbs = hudEl.querySelectorAll('.h-lb'), ids = ['hA', 'hB', 'hC'], html = '<div class="g-card gp-stats">';
    for (var i = 0; i < 3; i++) html += '<div><span>' + lbs[i].textContent + '</span><b id="p' + ids[i] + '"></b></div>';
    S.panelSlot.innerHTML = html + '</div><div class="g-card" id="phMult" style="font-weight:800;font-size:17px;color:var(--gold);text-align:center"></div>' + '';
    ids.concat('hMult').forEach(function (id) {
      var src = document.getElementById(id), dst = document.getElementById('p' + id); if (!src || !dst) return;
      function cp() { dst.textContent = src.textContent; dst.style.color = src.style.color; if (id === 'hMult') dst.style.display = src.textContent ? '' : 'none'; }
      cp(); new MutationObserver(cp).observe(src, { childList: true, characterData: true, subtree: true, attributes: true });
    });
  })();
})();
