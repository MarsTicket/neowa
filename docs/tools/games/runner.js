(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960, G = 720, PX = 140;   // G = 옥상 바닥 높이, PX = 달리는 사람의 자리
  var fx = new A.FX(), ev = [];                            // ev = 3D 장면에 알려 줄 일(점프, 착지, 부서짐 …)
  // 3D 그래픽(assets/arcade/3d/runner.js). 못 쓰는 기기에서는 아래 2D 그림 그대로
  var G3 = { draw: function () { return false; }, on: false };
  // 밝은 배경에서도 가운데 큰 글자가 잘 보이게
  (function () { var s = document.createElement('style'); s.textContent = '.g-banner b{color:#fff;text-shadow:0 3px 0 rgba(24,28,40,.45),0 0 16px rgba(24,28,40,.6)}.g-banner span{color:#fff;letter-spacing:1px;font-size:14px;font-weight:700;text-shadow:0 1px 5px rgba(24,28,40,.95)}'; document.head.appendChild(s); })();
  function put(src, ok) { var s = document.createElement('script'); s.src = '../assets/arcade/' + src; s.onload = ok; document.head.appendChild(s); }
  function boot3D() { put('g3d.js?v=2', function () { put('3d/realkit.js?v=1', function () { G3 = A.G3D.boot('runner', state, { ver: 2 }); }); }); }
  function state() { return { P: P, obs: obs, coins: coins, items: items, dist: dist, speed: speed, dying: dyingT, rush: rushT, shield: shield, safe: safeT, zone: zone, zt: zoneT, ev: ev, state: S.state, bestM: delivery ? 0 : bestM, G: G }; }

  var P, obs, coins, items, speed, dist = 0, coinN, score, nextX, holding, dyingT, runT;
  var coyote = 0, buffer = 0, coinPts = 0, chainN = 0, chainT = 0, nearN = 0, bonus = 0, nextMile = 500, zone = 0, zoneT = 0;
  var gauge = 0, rushT = 0, safeT = 0, shield = false, airStomp = 0, stompN = 0, smashN = 0, lastPat = '', sinceItem = 0, flagSeen = false;
  var FULL = 30, RUSH = 4;
  var bestM = A.getInt('neowa_runner_bestm');
  var ZONES = [['맑은 옥상', '점프로 장애물을 넘어요'], ['드론 골목', '드론을 밟으면 다시 뛸 수 있어요'], ['노을 공사장', '톱날이 위아래로 움직여요'], ['달빛 도심', '이제부터 정말 빨라요'], ['새벽 하늘길', '끝까지 달려 봐요']];
  var ZLEN = 6000;                                         // 한 구역 = 600m

  // 고정된 네 가지 배송 구역. 원래 무한 달리기의 진행·최고 기록은 건드리지 않는다.
  var delivery = false, routeLeg = 0, routeEvent = 0, cargoLow = 0, cargoHigh = 0, delivered = 0, routeTotal = 0, routeFailure = '';
  var routeKey = 'neowa_runner_delivery_v1', routeCountKey = 'neowa_runner_delivery_plays_v1';
  // 각 구역의 길이(게임 m의 10배), 고정된 거리마다 나오는 옥상 모양, 낮은/높은 화물 기준.
  // 모든 구역은 마지막 장애물 뒤에 빈 안전 구간이 있어 다음 배송지를 미리 안내한다.
  var ROUTE = [
    { name:'서쪽 우체국', length:6000, step:720, kinds:['street','roof','street','roof','street','roof','street'], low:14, high:0, hint:'낮은 소포를 챙기세요. 옥상 턱은 점프로 넘어요.' },
    { name:'유리 전망대', length:6800, step:810, kinds:['roof','roof','tall','roof','tall','roof','roof'], low:0, high:20, hint:'높은 선반 소포를 챙기세요. 길게 누르면 높이 뛰어요.' },
    { name:'강변 연락소', length:7300, step:875, kinds:['bridge','street','bridge','roof','bridge','street','bridge'], low:24, high:8, hint:'틈을 뛰어넘은 뒤 착지 화물을 챙겨요.' },
    { name:'달빛 집결지', length:8800, step:930, kinds:['fork','tall','bridge','fork','roof','bridge','tall','street'], low:20, high:18, hint:'낮은 길과 높은 길을 번갈아 고르세요.' }
  ];
  var EVENTS=[], END=0;
  ROUTE.forEach(function(r,i){r.from=END;r.kinds.forEach(function(k,n){EVENTS.push({at:END+660+n*r.step,kind:k,leg:i});});END+=r.length;r.to=END;});
  function mission(){return ROUTE[Math.min(ROUTE.length-1,routeLeg)];}
  function routeBest(){return Math.max(0,Math.min(ROUTE.length,A.getInt(routeKey)));}
  function saveRoute(n){if(n>routeBest())A.set(routeKey,n);}
  function routeTarget(){var r=mission(),a=[];if(r.low)a.push('낮은 '+Math.min(cargoLow,r.low)+'/'+r.low);if(r.high)a.push('높은 '+Math.min(cargoHigh,r.high)+'/'+r.high);return a.join(' · ');}
  function shoutRoute(){S.banner((routeLeg+1)+'/'+ROUTE.length+' '+mission().name,mission().hint);}
  function routeFinish(win){
    if(A.music)A.music.intensity(null);saveRoute(delivered);
    S.gameOver(score,[['이번 점수',A.fmt(score)+'점'],['배송 완료',delivered+'/'+ROUTE.length+'곳'],['수집 화물',routeTotal+'개'],['기기 최고',routeBest()+'/'+ROUTE.length+'곳']],{noRecord:true,win:win,kick:routeFailure||'옥상 배송',title:win?'배송 완주':'배송 종료'});
  }
  function routeGen(){
    var e=EVENTS[routeEvent++];if(!e){nextX=END+2000-dist;return;}
    var x=e.at-dist,i=coins.length;
    function low(a,w){lineCoins(a,G-25,w);}
    function high(a,y,w){lineCoins(a,G-y,w);}
    // 공통 충돌·코인·3D 모델을 사용한다. 낮은 소포와 높은 소포는 실제 줍는 높이가 다르다.
    if(e.kind==='street'){low(x,252);block(x+315,125,60,0);}
    else if(e.kind==='roof'){block(x+175,240,90,1);high(x+182,116,236);}
    else if(e.kind==='tall'){block(x+160,245,140,2);high(x+165,166,236);}
    else if(e.kind==='bridge'){var w=170;obs.push({t:'pit',x:x+170,w:w});high(x+204,177,126);low(x+390,252);}
    else if(e.kind==='fork'){low(x,252);high(x,255,252);saw(x+130,162,0);}
    for(;i<coins.length;i++) {coins[i].deliveryLeg=e.leg;coins[i].highCargo=coins[i].y<G-80;}
    nextX=routeEvent<EVENTS.length?EVENTS[routeEvent].at-dist:END+2000-dist;
  }
  function routeCollect(c){
    if(c.deliveryLeg!==routeLeg)return;
    routeTotal++;if(c.highCargo)cargoHigh++;else cargoLow++;
  }
  function routeCheck(){
    var r=mission();if(dist<r.to)return false;
    if(cargoLow<r.low||cargoHigh<r.high){routeFailure='소포 부족 ('+routeTarget()+')';routeFinish(false);return true;}
    delivered++;saveRoute(delivered);A.sfx('win');ev.push({t:'goal'});
    if(delivered===ROUTE.length){routeFinish(true);return true;}
    routeLeg++;cargoLow=0;cargoHigh=0;zone=routeLeg;zoneT=0;ev.push({t:'zone'});shoutRoute();return false;
  }
  function installDelivery(){
    var o=document.querySelector('#ovStart'),group=o.querySelector('.ov-mode'),desc=o.querySelector('.ov-desc'),original=desc.textContent;
    var btns=group.querySelectorAll('[data-mode]'),basePlays=S.playsKey;
    var chip=o.querySelector('.ov-ctrl span:last-child').lastChild,oldChip=chip.nodeValue;
    var css=document.createElement('style');css.textContent='body.rooftopDelivery #rk,body.rooftopDelivery .classicBest,body.rooftopDelivery .ov-share,body.rooftopDelivery .ov-share-toast{display:none!important}';document.head.appendChild(css);
    document.querySelectorAll('[data-best]').forEach(function(el){el.parentElement.classList.add('classicBest');});
    function pick(n){
      delivery=n===1;document.body.classList.toggle('rooftopDelivery',delivery);
      S.playsKey=delivery?routeCountKey:basePlays;chip.nodeValue=delivery?'4개 구역 배송':oldChip;
      document.querySelectorAll('[data-plays]').forEach(function(el){var label=el.parentElement.querySelector('span');if(label)label.textContent=delivery?'도전 횟수':'플레이 횟수';el.textContent=A.fmt(A.getInt(S.playsKey));});
      for(var i=0;i<btns.length;i++){btns[i].classList.toggle('on',i===n);btns[i].setAttribute('aria-pressed',String(i===n));}
      desc.textContent=delivery?'우체국부터 달빛 집결지까지 네 곳. 금빛 토큰을 소포로 모아 정해진 높이별 수를 채우고 도착하세요. 기기 최고 '+routeBest()+'/4곳':original;
    }
    for(var i=0;i<btns.length;i++)(function(n){btns[n].addEventListener('click',function(e){e.stopPropagation();pick(n);});})(i);
    var back=document.createElement('a');back.className='btn btn-g';back.href='./';back.textContent='모드 선택';var box=document.querySelector('#ovOver .ov-col');box.insertBefore(back,box.querySelector('.ov-next'));
    pick(0);
  }

  /* 목표: 하나를 이루면 다음 목표로. 판이 끝나도 이어짐 */
  var GOALS = [['coin', 30, '코인 30개 줍기'], ['dist', 600, '600m 달리기'], ['stomp', 3, '드론 3번 밟기'], ['near', 4, '아슬아슬 4번'], ['smash', 8, '질주로 8개 부수기'], ['dist', 1500, '1,500m 달리기'], ['chain', 3, '드론 3번 이어 밟기'], ['coin', 120, '코인 120개 줍기'], ['stomp', 15, '드론 15번 밟기'], ['dist', 3000, '3,000m 달리기'], ['smash', 30, '질주로 30개 부수기'], ['near', 15, '아슬아슬 15번'], ['dist', 5000, '5,000m 달리기']];
  var goalI = A.getInt('neowa_runner_goal'), bestChain = 0, goalDone = 0;
  function goalNow() { return GOALS[goalI % GOALS.length]; }
  function goalVal(k) { return k === 'coin' ? coinN : k === 'dist' ? Math.floor(dist / 10) : k === 'stomp' ? stompN : k === 'near' ? nearN : k === 'smash' ? smashN : bestChain; }
  function checkGoal() {
    var g = goalNow(); if (goalVal(g[0]) < g[1]) return;
    goalI++; goalDone++; A.set('neowa_runner_goal', goalI); bonus += 300; S.banner('목표 달성 +300', g[2]); A.sfx('win'); ev.push({ t: 'goal' });
  }

  // 첫 판 안내: 한 번도 점프한 적 없으면 판 위에 짧은 안내 (neowa_runner_tut = 1 이면 안 보임)
  var tut = A.get('neowa_runner_tut', '') !== '1';
  function tutDone() { if (!delivery && tut) { tut = false; A.set('neowa_runner_tut', '1'); } }
  function pill(c, x, y, msg) {
    c.save(); c.font = '700 19px "Pretendard Variable",system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle';
    var w = c.measureText(msg).width + 40; c.fillStyle = 'rgba(28,34,48,.86)'; A.rr(c, x - w / 2, y - 23, w, 46, 23); c.fill();
    c.fillStyle = '#fff'; c.fillText(msg, x, y + 1); c.restore();
  }

  function reset() {
    P = { x: PX, y: G, vy: 0, ground: true, jumps: 0, rot: 0, squash: 0, flip: 0, onBlock: false };
    obs = []; coins = []; items = []; speed = 340; dist = 0; coinN = 0; score = 0; nextX = 900; holding = false; dyingT = 0; runT = 0;
    coyote = 0; buffer = 0; coinPts = 0; chainN = 0; chainT = 0; nearN = 0; bonus = 0; zone = 0; zoneT = 0; goalDone = 0; bestChain = 0;
    gauge = 0; rushT = 0; safeT = 0; shield = false; airStomp = 0; stompN = 0; smashN = 0; lastPat = ''; sinceItem = 0; flagSeen = false; nextMile = ZLEN;
    routeLeg=0;routeEvent=0;cargoLow=0;cargoHigh=0;delivered=0;routeTotal=0;routeFailure='';if(delivery)nextX=EVENTS[0].at;
    fx.clear(); ev.length = 0; ev.push({ t: 'reset' }); hud();
    setTimeout(function () { if (S.state === 'playing' && runT < 3) { if(delivery)shoutRoute();else S.banner(ZONES[0][0], '목표: ' + goalNow()[2]); } }, 350);
  }
  function puff(x, y, c, n, sp, l, r) { if (!G3.on) fx.burst(x, y, c, n, sp, l, r); }

  /* ---------- 조작: 점프 하나 ---------- */
  function jump() {
    if (S.state !== 'playing' || dyingT > 0) return;
    holding = true;
    if (!tryJump()) buffer = 0.13; // 착지 직전에 누른 점프는 잠깐 기억했다가 착지하면 바로 뜀
  }
  function tryJump() {
    tutDone();
    if (P.ground || coyote > 0) { P.vy = -980; P.ground = false; coyote = 0; P.jumps = 1; A.sfx('jump'); ev.push({ t: 'jump', y: P.y }); puff(P.x, P.y, '#e8dcc8', 8, 160, 0.3, 2.5); return true; }
    if (P.jumps < 2) { P.vy = -860; P.jumps = 2; P.flip = 1; A.sfx('jump', 1.5); ev.push({ t: 'jump2', y: P.y }); if (!G3.on) fx.ring(P.x, P.y - 20, '#ffffff', 50, 0.3); return true; }
    return false;
  }
  function release() { holding = false; if (P && P.vy < -380 && !P.boing) P.vy = -380; }

  /* ---------- 길 만들기: 모양(패턴)을 골라 이어 붙임. 빠를수록 간격을 넓혀 공정하게 ---------- */
  function spike(x, n, y) { obs.push({ t: 'spike', x: x, w: n * 38, h: 40, n: n, y: y || 0 }); }
  function block(x, w, h, k) { obs.push({ t: 'block', x: x, w: w, h: h, k: k == null ? A.irand(0, 2) : k }); }
  function drone(x, y, bob) { obs.push({ t: 'drone', x: x, y: G - y, y0: G - y, r: 26, bob: bob || 0, ph: Math.random() * 6 }); }
  function saw(x, y, amp) { obs.push({ t: 'saw', x: x, y: G - y, y0: G - y, amp: amp || 0, ph: Math.random() * 6.28, sp: A.rand(2.2, 3), r: 26 }); }
  function arcCoins(x, w, h) { for (var i = 0; i < 5; i++) { var t = i / 4; coins.push({ x: x + w * t, y: G - 50 - Math.sin(t * Math.PI) * (h || 150) }); } }
  function lineCoins(x, y, w) { for (var i = 0; i < Math.floor(w / 42); i++) coins.push({ x: x + i * 42 + 20, y: y }); }
  // [이름, 나오기 시작하는 거리(m), 자주 나오는 정도, 만드는 함수(x, 난이도) → 길이]
  var PAT = [
    ['spike', 0, 3, function (x, lv) { var n = Math.random() < 0.25 + lv * 0.5 ? 2 : 1; spike(x, n); arcCoins(x - 40, n * 38 + 80); return n * 38; }],
    ['pit', 60, 3, function (x, lv) { var w = speed * A.rand(0.24, 0.32 + lv * 0.12); obs.push({ t: 'pit', x: x, w: w }); arcCoins(x - 10, w + 20); return w; }],
    ['block', 0, 3, function (x) { var h = A.pick([60, 85, 110]), w = A.rand(130, 230); block(x, w, h); lineCoins(x + 6, G - h - 34, w - 12); return w; }],
    ['stairs', 140, 2, function (x) { for (var k = 0; k < 3; k++) block(x + k * 104, 104, 50 + k * 45, k); lineCoins(x + 40, G - 215, 270); return 312; }],
    ['drone', 180, 3, function (x) { drone(x + 20, 62, 10); arcCoins(x + 60, 200, 210); return 70; }],
    ['spikeTop', 420, 2, function (x) { block(x, 280, 70, 1); spike(x + 150, 1, 70); arcCoins(x + 100, 140, 210); return 280; }],
    ['saw', 300, 2, function (x) { if (Math.random() < 0.5) { saw(x + 30, 36); arcCoins(x - 40, 140, 170); } else { saw(x + 30, 165); lineCoins(x - 40, G - 26, 150); } return 60; }],
    ['droneRow', 500, 2, function (x) { var w = speed * 0.98, n = 3; obs.push({ t: 'pit', x: x, w: w }); for (var k = 0; k < n; k++) drone(x + w * (k + 0.75) / (n + 0.5), 46 + (k % 2) * 26, 6); arcCoins(x, w, 230); return w; }],
    ['blockPit', 650, 2, function (x) { var w = speed * 0.3; block(x, 170, 90, 0); obs.push({ t: 'pit', x: x + 170, w: w }); block(x + 170 + w, 190, 70, 2); lineCoins(x + 180 + w, G - 104, 170); return 360 + w; }],
    ['sawMove', 1000, 3, function (x) { saw(x + 40, 100, 74); lineCoins(x - 30, G - 26, 150); return 80; }],
    ['spike3', 900, 2, function (x) { spike(x, 3); arcCoins(x - 50, 214, 180); return 114; }],
    ['wall', 1300, 2, function (x) { block(x, 110, 150, 0); drone(x - 90, 58, 0); lineCoins(x + 6, G - 184, 100); return 110; }]
  ];
  function gen() {
    if(delivery){routeGen();return;}
    var m = dist / 10, lv = Math.min(1, m / 2200), pool = [], sum = 0, i;
    for (i = 0; i < PAT.length; i++) if (m + 60 >= PAT[i][1] && PAT[i][0] !== lastPat) { pool.push(PAT[i]); sum += PAT[i][2]; }
    var r = Math.random() * sum, p = pool[0]; for (i = 0; i < pool.length; i++) { r -= pool[i][2]; if (r <= 0) { p = pool[i]; break; } }
    lastPat = p[0]; sinceItem++;
    var len = p[3](nextX, lv), gap = speed * A.rand(0.78 - lv * 0.1, 1.2 - lv * 0.25) + 130;
    // 가끔 쉬어 가는 곳에 방패
    if (sinceItem > 9 && !shield && Math.random() < 0.35) { sinceItem = 0; gap += 160; items.push({ t: 'shield', x: nextX + len + gap * 0.5, y: G - 120 }); }
    nextX += len + gap;
  }
  function overPit(x) { for (var i = 0; i < obs.length; i++) { var o = obs[i]; if (o.t === 'pit' && x > o.x + 10 && x < o.x + o.w - 10) return true; } return false; }

  function smash(o, how) {
    o.dead = true; smashN++; bonus += 30;
    var y = o.t === 'block' ? G - o.h / 2 : o.t === 'spike' ? G - o.y - 20 : o.y, x = o.x + (o.w || 0) / 2;
    ev.push({ t: 'smash', k: o.t, x: x, y: y, w: o.w || 50, h: o.h || 50, kind: o.k });
    puff(x, y, '#ffb866', 22, 380, 0.6, 4); fx.shake(how ? 9 : 6, 0.2); A.sfx('boom', A.rand(0.9, 1.2)); fx.text(P.x + 60, P.y - 90, '+30', '#ffd166', 20);
  }
  function hurt(o) {
    if (dyingT > 0 || safeT > 0) return;
    if (rushT > 0) { if (o) smash(o); return; }
    if (shield) { shield = false; safeT = 1.4; if (o) smash(o, 1); fx.flashIt('#ffffff', 0.35); A.sfx('steel'); A.vibrate(60); ev.push({ t: 'shieldOff' }); if (P.vy > -300) { P.vy = -700; P.ground = false; P.jumps = 1; } return; }
    dyingT = 1.15; ev.push({ t: 'die', x: P.x, y: P.y, fall: P.y > G + 40 }); puff(P.x, P.y - 20, '#ff8a5c', 40, 420, 0.8, 4);
    fx.shake(14, 0.45); fx.flashIt('#ff5a3c', 0.4); A.sfx('hurt'); A.vibrate(160);
  }
  function addGauge(n) {
    if (rushT > 0) return; gauge = Math.min(FULL, gauge + n);
    if (gauge >= FULL) { gauge = 0; rushT = RUSH; ev.push({ t: 'rush' }); S.banner('질주!', '부딪혀도 다 부서져요'); A.sfx('power'); A.vibrate([20, 40, 60]); fx.shake(8, 0.3); if (A.music) A.music.intensity(2); }
  }

  function update(dt) {
    fx.update(dt); zoneT += dt;
    if (dyingT > 0) {
      dyingT -= dt; P.vy += 2600 * dt; P.y += P.vy * dt; if (P.y > G && !overPit(P.x)) { P.y = G; P.vy = 0; } speed *= Math.exp(-4 * dt); move(speed * dt);
      if (dyingT <= 0) { if(delivery){routeFailure='장애물·낙하';routeFinish(false);return;}var m = Math.floor(dist / 10); if (m > bestM) { bestM = m; A.set('neowa_runner_bestm', m); } if (A.music) A.music.intensity(null); S.gameOver(score, [['거리', A.fmt(m) + 'm'], ['코인', String(coinN)], goalDone ? ['목표 달성', goalDone + '개'] : ['다음 목표', goalNow()[2]]]); }
      return;
    }
    runT += dt;
    var base = delivery ? 340+routeLeg*48+Math.min(48,runT*.75) : 340 + 430 * (1 - Math.exp(-runT / 78));
    speed += ((rushT > 0 ? base * 1.45 : base) - speed) * Math.min(1, dt * 4);
    var dx = speed * dt, i, o; dist += dx; move(dx);
    if (rushT > 0) { rushT -= dt; if (rushT <= 0) { safeT = 1; ev.push({ t: 'rushEnd' }); if (A.music) A.music.intensity(null); } }
    else if (safeT > 0) safeT -= dt;
    while (nextX < 1500) gen();

    // 물리
    var g = (holding || P.boing) && P.vy < 0 ? 2300 : 3400, wasGround = P.ground;
    P.vy += g * dt; if (P.vy >= 0) P.boing = false; var py = P.y; P.y += P.vy * dt; P.ground = false;
    var bridge = rushT > 0 || safeT > 0.55;                 // 질주 중에는 틈 위도 달림
    var floor = (bridge || !overPit(P.x)) && py <= G + 2 ? G : 99999, onB = false;
    for (i = 0; i < obs.length; i++) {
      o = obs[i]; if (o.dead) continue;
      if (o.t === 'block' && P.x + 18 > o.x && P.x - 18 < o.x + o.w) {
        var top = G - o.h;
        if (py <= top + 2 && P.y >= top) { if (top < floor) { floor = top; onB = true; } }
        else if (P.y > top + 8) {
          // 모서리에 발끝이 걸린 정도면 올려 줌 (억울한 충돌 줄이기)
          if (P.y < top + 22 && P.vy > -200 && rushT <= 0) { floor = Math.min(floor, top); P.y = top + 1; onB = true; } else hurt(o);
        }
      }
    }
    if (dyingT > 0) return;
    if (P.y >= floor) {
      if (!wasGround && P.vy > 350) { P.squash = 0.14; A.sfx('land'); ev.push({ t: 'land', y: floor, v: P.vy }); puff(P.x, floor, '#e8dcc8', 6, 120, 0.25, 2); }
      P.y = floor; P.vy = 0; P.ground = true; P.jumps = 0; airStomp = 0; P.flip = 0;
    }
    P.onBlock = onB && P.ground;
    // 발판 끝에서 살짝 늦게 눌러도 점프되게(코요테 타임), 착지 직전 입력은 기억(점프 버퍼)
    if (P.ground) coyote = 0.09; else if (wasGround && P.vy >= 0) coyote = Math.max(coyote, 0.09); else coyote -= dt;
    if (buffer > 0) { buffer -= dt; if (P.ground && tryJump()) buffer = 0; }
    if (P.y > G + 90) { if (shield) { shield = false; safeT = 1.6; P.y = G - 10; P.vy = -1000; P.jumps = 1; P.boing = true; A.sfx('power'); ev.push({ t: 'shieldOff' }); fx.text(P.x + 40, G - 120, '방패가 구했어요!', '#ffffff', 20); } else { safeT = 0; hurt(null); } }
    if (P.squash > 0) P.squash -= dt; P.rot = P.ground ? 0 : P.rot + dt * 9;

    // 부딪히는 것들
    for (i = 0; i < obs.length; i++) {
      o = obs[i]; if (o.dead) continue;
      if (o.t === 'drone') {
        var dX = Math.abs(P.x - o.x);
        if (dX < 44 && P.y > o.y - 34 && P.y - 50 < o.y + 14) {
          if (rushT > 0) { smash(o); continue; }
          if (P.vy > 0 && P.y < o.y + 16) { // 위에서 밟음
            o.dead = true; airStomp++; stompN++; bestChain = Math.max(bestChain, airStomp); var pt = 50 * airStomp; bonus += pt;
            P.vy = -900; P.boing = true; P.jumps = 1; P.flip = 1; addGauge(3);
            ev.push({ t: 'stomp', x: o.x, y: o.y, n: airStomp }); puff(o.x, o.y, '#ffcf87', 16, 300, 0.45, 3); fx.shake(5, 0.15); if (S.slow) S.slow(0.35, 0.05);
            fx.text(o.x + 20, o.y - 60, airStomp > 1 ? airStomp + '연속 +' + pt : '+' + pt, airStomp > 1 ? '#ffd166' : '#ffffff', 20 + Math.min(4, airStomp) * 3); A.sfx('bounce', 0.9 + airStomp * 0.12);
          } else if (dX < 34) hurt(o);
        }
        continue;
      }
      var base2 = G - (o.y0 == null ? o.y : 0);
      if (o.t === 'spike' && P.x + 14 > o.x + 6 && P.x - 14 < o.x + o.w - 6 && P.y > base2 - o.h + 12 && P.y < base2 + 30) { hurt(o); continue; }
      if (o.t === 'saw' && Math.hypot(P.x - o.x, P.y - 22 - o.y) < o.r + 15) { hurt(o); continue; }
      // 아슬아슬 보너스: 가시·톱날을 스치듯 넘으면 추가 점수
      if ((o.t === 'spike' || o.t === 'saw') && !o.near) {
        var gapY = o.t === 'spike' ? (base2 - o.h) - P.y : Math.hypot(P.x - o.x, P.y - 22 - o.y) - (o.r + 16);
        if (Math.abs(P.x - (o.x + (o.w || 0) / 2)) < 34) o.minGap = Math.min(o.minGap == null ? 999 : o.minGap, gapY);
        if (o.x + (o.w || o.r) < P.x - 20) {
          o.near = true;
          if (o.minGap != null && o.minGap < 26 && rushT <= 0 && safeT <= 0) { nearN++; bonus += 20; addGauge(2); ev.push({ t: 'near' }); fx.text(P.x + 30, P.y - 90, '아슬아슬 +20', '#a8f0d0', 19); A.sfx('tick', 1.5); }
        }
      }
    }
    // 코인: 질주 중에는 자석처럼 끌려옴
    for (i = coins.length - 1; i >= 0; i--) {
      var c = coins[i];
      if (rushT > 0 && Math.abs(c.x - P.x) < 260) { c.x += (P.x - c.x) * Math.min(1, dt * 11); c.y += (P.y - 22 - c.y) * Math.min(1, dt * 11); }
      if (Math.abs(c.x - P.x) < 32 && Math.abs(c.y - (P.y - 24)) < 38) {
        coins.splice(i, 1); coinN++;if(delivery)routeCollect(c);
        chainN = chainT > 0 ? chainN + 1 : 1; chainT = 0.8;
        var cm = Math.min(5, 1 + Math.floor(chainN / 5)); coinPts += 10 * cm; addGauge(1);
        if (cm > 1 && chainN % 5 === 0) fx.text(P.x + 50, P.y - 100, '코인 ×' + cm, '#ffd166', 20);
        ev.push({ t: 'coin', x: c.x, y: c.y }); puff(c.x, c.y, '#ffd166', 8, 160, 0.35, 2.4); A.sfx('coin', 1 + Math.min(chainN, 14) * 0.03);
      }
    }
    for (i = items.length - 1; i >= 0; i--) if (Math.abs(items[i].x - P.x) < 40 && Math.abs(items[i].y - (P.y - 24)) < 60) { items.splice(i, 1); shield = true; A.sfx('power'); ev.push({ t: 'shield' }); fx.text(P.x + 40, P.y - 90, '방패!', '#ffffff', 22); }
    if (chainT > 0) { chainT -= dt; if (chainT <= 0) chainN = 0; }
    score = Math.floor(dist / 10) + coinPts + bonus;
    if(delivery){if(!dyingT)routeCheck();hud();return;}
    if (bestM > 100 && !flagSeen && dist / 10 > bestM) { flagSeen = true; S.banner('최고 거리 돌파!', A.fmt(bestM) + 'm를 넘었어요'); A.sfx('record'); ev.push({ t: 'goal' }); }
    if (dist >= nextMile) { zone++; zoneT = 0; nextMile += ZLEN; var z = ZONES[zone % ZONES.length]; S.banner(z[0], z[1]); A.sfx('level'); ev.push({ t: 'zone' }); nextX += 200; }
    checkGoal(); hud();
  }
  function move(dx) {
    var i, o;
    for (i = obs.length - 1; i >= 0; i--) {
      o = obs[i]; o.x -= dx;
      if (o.amp) o.y = o.y0 + Math.sin(runT * o.sp + o.ph) * o.amp; else if (o.bob) o.y = o.y0 + Math.sin(runT * 3 + o.ph) * o.bob;
      if (o.dead || o.x + (o.w || 60) < -420) obs.splice(i, 1);
    }
    for (i = coins.length - 1; i >= 0; i--) { coins[i].x -= dx; if (coins[i].x < -200) coins.splice(i, 1); }
    for (i = items.length - 1; i >= 0; i--) { items[i].x -= dx; if (items[i].x < -200) items.splice(i, 1); }
    nextX -= dx;
  }

  /* ---------- 2D 그림 (3D를 못 쓰는 기기) ---------- */
  var SKY = [['#6fb7e8', '#dff1fa'], ['#7cc0dc', '#f4ecd2'], ['#e98a5a', '#ffe0a8'], ['#22315e', '#6a7fb0'], ['#8f9fd6', '#ffd9c9']];
  function skyline(seed, col, win, minH, maxH, wmin, wmax) {
    return A.sprite('rsky' + seed, 1080, 400, function (x) {
      var px = 0, r = seed; function rnd() { r = (r * 9301 + 49297) % 233280; return r / 233280; }
      while (px < 1080) { var w = Math.min(1080 - px, wmin + rnd() * (wmax - wmin)), h = minH + rnd() * (maxH - minH); x.fillStyle = col; x.fillRect(px, 400 - h, w - 4, h); x.fillStyle = win; for (var yy = 400 - h + 12; yy < 390; yy += 18) for (var xx = px + 8; xx < px + w - 12; xx += 14) if (rnd() < 0.7) x.fillRect(xx, yy, 7, 9); px += w; }
    });
  }
  var SKY1 = skyline(7, '#8c97a8', 'rgba(255,255,255,.35)', 120, 300, 50, 110), SKY2 = skyline(3, '#b9c6d4', 'rgba(255,255,255,.4)', 160, 360, 40, 90);
  var BLK = [['#d9793f', '#f0a56e'], ['#7f8c99', '#b8c4cf'], ['#4f8f86', '#86c2b8']];
  function draw2D(c) {
    var o = fx.offset(), t = S.time, i, b, z = SKY[zone % 5]; c.save(); c.translate(o[0], o[1]);
    var g = c.createLinearGradient(0, 0, 0, G); g.addColorStop(0, z[0]); g.addColorStop(1, z[1]); c.fillStyle = g; c.fillRect(-10, -10, W + 20, H + 20);
    var d = S.state === 'ready' ? t * 120 : dist;
    c.drawImage(SKY2, -((d * 0.1) % W), G - 380, W * 2, 400); c.drawImage(SKY1, -((d * 0.25) % W), G - 330, W * 2, 400);
    c.fillStyle = '#a9927c'; c.fillRect(0, G, W, H - G); c.fillStyle = '#c9b49c'; c.fillRect(0, G, W, 14); c.fillStyle = 'rgba(0,0,0,.10)';
    for (var x = -(d % 60); x < W; x += 60) { c.fillRect(x, G + 14, 2, H - G); } for (var y = G + 44; y < H; y += 30) c.fillRect(0, y, W, 2);
    if (obs) {
      for (i = 0; i < obs.length; i++) if (obs[i].t === 'pit') { b = obs[i]; c.fillStyle = z[1]; c.fillRect(b.x, G - 1, b.w, H); c.fillStyle = 'rgba(30,40,60,.35)'; c.fillRect(b.x, G - 1, b.w, H); if (rushT > 0) { c.fillStyle = '#ffd166'; c.fillRect(b.x, G, b.w, 6); } }
      for (i = 0; i < obs.length; i++) {
        b = obs[i];
        if (b.t === 'block') { var k = BLK[b.k % 3]; c.fillStyle = k[0]; A.rr(c, b.x, G - b.h, b.w, b.h, 6); c.fill(); c.fillStyle = k[1]; c.fillRect(b.x + 3, G - b.h, b.w - 6, 9); c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 2; c.strokeRect(b.x + 12, G - b.h + 20, b.w - 24, b.h - 32); }
        else if (b.t === 'spike') { c.fillStyle = '#e2483d'; c.fillRect(b.x, G - b.y - 9, b.w, 9); c.fillStyle = '#5b6470'; for (var s = 0; s < b.n; s++) for (var q = 0; q < 2; q++) { var sx = b.x + s * 38 + q * 19; c.beginPath(); c.moveTo(sx + 2, G - b.y - 8); c.lineTo(sx + 9.5, G - b.y - b.h); c.lineTo(sx + 17, G - b.y - 8); c.fill(); } }
        else if (b.t === 'saw') { c.strokeStyle = '#6b7480'; c.lineWidth = 6; c.beginPath(); c.moveTo(b.x, G); c.lineTo(b.x, Math.min(b.y, b.y0 - (b.amp || 0))); c.stroke(); c.save(); c.translate(b.x, b.y); c.rotate(t * 10); c.fillStyle = '#e9edf2'; c.strokeStyle = '#59636f'; c.lineWidth = 2; c.beginPath(); for (s = 0; s < 20; s++) { var a = s / 20 * 6.2832, rr = s % 2 ? b.r * 0.76 : b.r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#e2483d'; c.beginPath(); c.arc(0, 0, 9, 0, 7); c.fill(); c.restore(); }
        else if (b.t === 'drone') { c.fillStyle = '#f2f4f7'; A.rr(c, b.x - 20, b.y - 12, 40, 22, 10); c.fill(); c.fillStyle = '#ff8a3c'; c.fillRect(b.x - 20, b.y - 4, 40, 5); c.fillStyle = '#2b3440'; c.beginPath(); c.arc(b.x - 8, b.y + 3, 5, 0, 7); c.fill(); c.fillStyle = 'rgba(60,70,84,.55)'; c.fillRect(b.x - 34, b.y - 18, 26, 4); c.fillRect(b.x + 8, b.y - 18, 26, 4); }
      }
      for (i = 0; i < coins.length; i++) { var cc = coins[i], cw = Math.abs(Math.cos(t * 4 + i * 0.4)) * 10 + 2; c.fillStyle = '#c98a10'; c.beginPath(); c.ellipse(cc.x, cc.y, cw, 12, 0, 0, 7); c.fill(); c.fillStyle = '#ffd34d'; c.beginPath(); c.ellipse(cc.x, cc.y, cw * 0.78, 9.5, 0, 0, 7); c.fill(); }
      for (i = 0; i < items.length; i++) { c.fillStyle = '#3f8fe0'; c.beginPath(); c.arc(items[i].x, items[i].y, 20, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = '700 13px "Pretendard Variable"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('방패', items[i].x, items[i].y); }
    }
    var py = P ? P.y : G, a2 = Math.sin((P ? dist : t * 120) * 0.045), air = P && !P.ground, blink = safeT > 0 && Math.floor(t * 14) % 2;
    if (!blink) { // 달리는 사람
      c.save(); c.translate(PX, py - 30); if (P && P.flip && air) c.rotate(P.rot); if (dyingT > 0) c.rotate(-1.3); c.lineCap = 'round'; c.lineWidth = 8;
      c.strokeStyle = '#2f4a6d'; c.beginPath(); c.moveTo(0, 8); c.lineTo(air ? 12 : a2 * 13, 28); c.moveTo(0, 8); c.lineTo(air ? -10 : -a2 * 13, 28); c.stroke();
      c.fillStyle = rushT > 0 ? '#ffb02e' : '#e2583d'; A.rr(c, -10, -16, 20, 28, 8); c.fill(); c.strokeStyle = '#f0c9a4'; c.lineWidth = 6; c.beginPath(); c.moveTo(0, -8); c.lineTo(-a2 * 14, 4); c.moveTo(0, -8); c.lineTo(a2 * 14, 2); c.stroke();
      c.fillStyle = '#f0c9a4'; c.beginPath(); c.arc(2, -25, 10, 0, 7); c.fill(); c.fillStyle = '#26364d'; c.beginPath(); c.arc(1, -28, 10, Math.PI, 0); c.fill(); c.fillRect(6, -30, 12, 4);
      if (shield) { c.strokeStyle = 'rgba(80,160,240,.9)'; c.lineWidth = 3; c.beginPath(); c.arc(0, -2, 40, 0, 7); c.stroke(); } c.restore();
    }
    fx.draw(c); c.restore(); fx.drawFlash(c, W, H);
  }
  /* 3D·2D 모두 위에 겹치는 것: 질주 막대, 첫 판 안내 */
  var shade = null;
  function over(c) {
    if (S.state !== 'playing' && S.state !== 'paused') return;
    var w = Math.min(300, S.W * 0.52), x = S.W / 2 - w / 2, y = S.land ? 26 : 78, k = rushT > 0 ? rushT / RUSH : gauge / FULL;
    if (!S.land) { if (!shade) { shade = c.createLinearGradient(0, 0, 0, 130); shade.addColorStop(0, 'rgba(18,28,48,.55)'); shade.addColorStop(1, 'rgba(18,28,48,0)'); } c.fillStyle = shade; c.fillRect(0, 0, S.W, 130); }
    c.save(); c.fillStyle = 'rgba(20,26,38,.42)'; A.rr(c, x - 3, y - 3, w + 6, 16, 8); c.fill();
    if (k > 0.02) { c.fillStyle = rushT > 0 ? '#ff7a2e' : '#ffc53d'; A.rr(c, x, y, Math.max(10, w * k), 10, 5); c.fill(); c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(x + 5, y + 2, Math.max(0, w * k - 10), 2.5); }
    c.font = '700 13px "Pretendard Variable",system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 3; c.strokeStyle = 'rgba(20,26,38,.55)'; var m = rushT > 0 ? '질주!' : '질주까지 ' + (FULL - gauge); c.strokeText(m, S.W / 2, y + 23); c.fillStyle = '#fff'; c.fillText(m, S.W / 2, y + 23); c.restore();
    if(delivery){
      var r=mission(),cx=S.W/2,yy=y+48; c.save();
      c.font='700 16px "Pretendard Variable",system-ui';c.textAlign='center';c.textBaseline='middle';
      var msg=(Math.min(routeLeg+1,4))+'/4 '+r.name+' · '+Math.max(0,Math.ceil((r.to-dist)/10))+'m';
      var lower=routeTarget();var pw=Math.max(c.measureText(msg).width,c.measureText(lower).width)+20;
      c.fillStyle='rgba(20,30,43,.84)';A.rr(c,cx-pw/2,yy-12,pw,50,9);c.fill();c.fillStyle='#ffffff';c.fillText(msg,cx,yy+1);c.fillStyle='#ffe4a0';c.fillText(lower,cx,yy+23);c.restore();
    }
    if (!delivery && tut && S.state === 'playing' && dyingT <= 0) pill(c, S.W / 2, S.H * 0.36, document.body.classList.contains('touch') ? '화면을 탭하면 점프! 공중에서 한 번 더' : 'Space·↑ 점프! 공중에서 한 번 더');
  }
  function render(c) {
    if (A.G3D && A.G3D.wide) A.G3D.wide(S, G3.on, 760); // 3D는 가로 화면을 넓게 씀
    if (G3.draw(c, fx)) { over(c); return; }
    draw2D(c); over(c); ev.length = 0;
  }
  var lastHud = '', eA = document.getElementById('hA'), eB = document.getElementById('hB'), eC = document.getElementById('hC'), eM = document.getElementById('hMult');
  function hud() {
    var cm = chainN >= 5 ? Math.min(5, 1 + Math.floor(chainN / 5)) : 1, k = score + '|' + coinN + '|' + cm; if (k === lastHud) return; lastHud = k;
    eM.textContent = cm > 1 ? '코인 ×' + cm : ''; eA.textContent = A.fmt(score); eB.textContent = A.fmt(dist / 10) + 'm'; eC.textContent = coinN;
  }

  var stage = document.getElementById('stage');
  stage.addEventListener('pointerdown', function (e) { if (S.state === 'playing') { e.preventDefault(); jump(); } });
  window.addEventListener('pointerup', release); window.addEventListener('pointercancel', release);
  function isJump(e) { return e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W'; }

  var S = new A.Shell({
    id: 'runner', W: W, H: H, bloom: 0,
    reset: reset, update: update, idle: function (dt) { fx.update(dt); }, render: render,
    keydown: function (e) { if (isJump(e) && !e.repeat) jump(); },
    keyup: function (e) { if (isJump(e)) release(); }
  });
  installDelivery();
  boot3D();
})();
