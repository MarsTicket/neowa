(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960, LX = [150, 270, 390], PY = 780, FAR = -3000; // FAR = 차가 처음 나타나는 곳(멀리)
  var fx = new A.FX(), ev = [];
  // 3D 그래픽(assets/arcade/3d/lanes.js). 못 쓰는 기기에서는 아래 2D 그림 그대로
  var G3 = { draw: function () { return false; }, on: false };
  // 밝은 배경에서도 가운데 큰 글자가 잘 보이게
  (function () { var s = document.createElement('style'); s.textContent = '.g-banner b{color:#fff;text-shadow:0 3px 0 rgba(24,28,40,.45),0 0 16px rgba(24,28,40,.6)}.g-banner span{color:#fff;letter-spacing:1px;font-size:14px;font-weight:700;text-shadow:0 1px 5px rgba(24,28,40,.95)}'; document.head.appendChild(s); })();
  function put(src, ok) { var s = document.createElement('script'); s.src = '../assets/arcade/' + src; s.onload = ok; document.head.appendChild(s); }
  function boot3D() { put('g3d.js?v=2', function () { put('3d/realkit.js?v=2', function () { G3 = A.G3D.boot('lanes', state, { ver: 2 }); }); }); }
  function state() { return { lane: lane, px: px, cars: cars, coins: coins, items: items, ramps: ramps, speed: speed, spd: spdNow, dist: dist, dying: dyingT, boost: boostT, shield: shield, inv: invT, air: airH, airT: airT, tilt: LX[lane == null ? 1 : lane] - (px == null ? 270 : px), ev: ev, state: S.state, zlen: ZLEN, tun: TUN }; }

  var lane, px, cars, coins, items, ramps, speed, spdNow = 0, dist = 0, score, coinN, nearN, rowY, dyingT = 0, prevFree, leftAt, clock, chain, lastNear, nitro, boostT = 0, shield, invT = 0, combo, comboT, topK, zone, airT = 0, airH = 0, smashN, rampIn;
  var TRAFFIC = 0.6;                                      // 차들은 모두 내 속도의 60%로 다가옴 → 줄끼리 겹쳐 벽이 되는 일이 없음
  var NITRO_MAX = 100, BOOST_T = 3.8, SHIELD_MAX = 2, AIR_T = 1.25, ZLEN = 20000, TUN = 2600; // 한 코스 20km, 끝에 터널
  var ZN = [['해안 도로', '차를 피하고 코인을 모아요'], ['단풍 산길', '깜빡이를 켠 차는 차선을 바꿔요'], ['노을 사막', '경사 트럭을 타면 날아올라요'], ['밤 도심', '이제부터 정말 빨라요'], ['눈 덮인 고개', '끝까지 달려 봐요']];
  var tut = A.get('neowa_lanes_tut', '') !== '1';

  /* ---------- 화면 아래 니트로 막대·방패 ---------- */
  var gWrap, gBar, gShield = [];
  (function () {
    var stage = document.getElementById('stage'), st = document.createElement('style');
    st.textContent = '.ln-hud2{position:absolute;left:14px;right:14px;bottom:16px;pointer-events:none;z-index:3;max-width:420px;margin:0 auto;opacity:0;transition:opacity .2s}body[data-state="playing"] .ln-hud2,body[data-state="paused"] .ln-hud2{opacity:1}' +
      '.ln-nit{display:flex;align-items:center;gap:9px;padding:7px 13px;border-radius:999px;background:rgba(24,32,44,.62)}' +
      '.ln-nit span.ln-lb{font-size:12px;font-weight:800;color:#fff;white-space:nowrap}' +
      '.ln-nit i.ln-bar{flex:1;height:9px;border-radius:9px;background:rgba(255,255,255,.22);overflow:hidden;display:block;min-width:40px}' +
      '.ln-nit i.ln-bar b{display:block;height:100%;width:0;border-radius:9px;background:linear-gradient(90deg,#ffc93d,#ff7a2e);transition:width .1s linear}' +
      '.ln-hud2.hot .ln-nit{background:rgba(196,72,20,.78)}' +
      '.ln-shl{display:flex;gap:4px}.ln-shl i{width:16px;height:18px;background:#fff;opacity:.25;display:block;clip-path:polygon(50% 0,96% 14%,90% 62%,50% 100%,10% 62%,4% 14%);transition:opacity .2s}.ln-shl i.on{opacity:1;background:#6db7ff}';
    document.head.appendChild(st);
    gWrap = document.createElement('div'); gWrap.className = 'ln-hud2';
    gWrap.innerHTML = '<div class="ln-nit"><span class="ln-shl"><i></i><i></i></span><span class="ln-lb">니트로</span><i class="ln-bar"><b></b></i></div>';
    stage.appendChild(gWrap); gBar = gWrap.querySelector('.ln-bar b'); gShield = gWrap.querySelectorAll('.ln-shl i');
  })();

  function pan(x) { return A.clamp(x / W * 2 - 1, -1, 1); }
  function puff(x, y, c, n, s, l, r) { if (!G3.on) fx.burst(x, y, c, n, s, l, r); }
  function move(d) {
    if (S.state !== 'playing' || dyingT > 0) return;
    var n = A.clamp(lane + d, 0, 2);
    if (n !== lane) { leftAt[lane] = clock; lane = n; A.sfx('whoosh', 1.3, pan(LX[lane])); ev.push({ t: 'turn', d: d }); if (!tour && tut) { tut = false; A.set('neowa_lanes_tut', '1'); } }
    else ev.push({ t: 'edge', d: d });
  }

  // 자유 주행과 별도인 거리표: 통과 구간과 구간별 개인 시간만 이 기기에 저장.
  var tour=false, leg=0, retryLeg=0, legStart=0, legClock=0, seq=0, jumps=0, pads=0, stampKey='neowa_lanes_route_v1';
  var tourLine, choices, startDesc, startCopy, endBtn, basePlayKey, tourMark, legSelect;
  function logbook(){
    var t=[]; try { t=JSON.parse(A.get(stampKey,'[]')); } catch(e){} if(!Array.isArray(t))t=[];
    var good=[]; for(var i=0;i<STOPS.length;i++){var n=t[i]; if(typeof n!=='number'||!isFinite(n)||n<1||n>3600000)break; good.push(Math.floor(n));}return good;
  }
  function stamp(){var b=logbook(),ms=Math.max(1,Math.round(legClock*1000));if(leg===b.length||leg<b.length&&ms<b[leg]){b[leg]=ms;A.set(stampKey,JSON.stringify(b));}return ms;}
  function showTime(ms){return (ms/1000).toFixed(1)+'초';}
  function promptLeg(){var b=logbook(),n=+legSelect.value;startDesc.textContent=STOPS[n][0]+' · '+goalText(n)+(b[n]?' · 최고 '+showTime(b[n]):'');}
  function choose(t){
    tour=t;document.body.classList.toggle('road-tour',t);
    choices.forEach(function(btn,i){btn.classList.toggle('on',!!i===t);btn.setAttribute('aria-pressed',String(!!i===t));});
    S.playsKey=t?stampKey+'_plays':basePlayKey;
    if(!t){startDesc.textContent=startCopy;return;}
    var b=logbook(),hi=Math.min(b.length,STOPS.length-1);legSelect.textContent='';
    for(var i=0;i<=hi;i++){var o=document.createElement('option');o.value=i;o.textContent=(i+1)+'구간 · '+STOPS[i][0];legSelect.appendChild(o);}
    retryLeg=b.length===STOPS.length?0:hi;legSelect.value=retryLeg;tourMark.hidden=hi===0;promptLeg();
  }
  function menu(){
    basePlayKey=S.playsKey;choices=Array.from(document.querySelectorAll('#ovStart [data-mode]'));startDesc=document.querySelector('#ovStart .ov-desc');startCopy=startDesc.textContent;
    tourMark=document.createElement('label');tourMark.className='tour-select';tourMark.setAttribute('data-nostart','');tourMark.textContent='출발점 ';legSelect=document.createElement('select');legSelect.setAttribute('aria-label','이어 갈 구간');tourMark.appendChild(legSelect);
    document.querySelector('#ovStart .ov-mode').after(tourMark);legSelect.onchange=function(){retryLeg=+legSelect.value;promptLeg();};
    choices.forEach(function(btn,i){btn.onclick=function(e){e.stopPropagation();choose(i===1);};});
    Array.from(document.querySelectorAll('[data-best],[data-plays]')).forEach(function(el){el.parentNode.classList.add('classic-drive-record');});
    endBtn=document.querySelector('#ovOver [data-act="restart"]');
    var a=document.createElement('a');a.href='./';a.className='btn btn-g road-menu';a.textContent='구간·모드 선택';endBtn.after(a);
    var st=document.createElement('style');st.textContent='.road-menu,.tour-select,.tour-line{display:none}body.road-tour .road-menu{display:inline-flex}body.road-tour .tour-select:not([hidden]){display:block;font-size:12px;margin:2px 0 6px} .tour-select select{color:#fff;background:#202a35;border:1px solid #8198a0;border-radius:6px;padding:4px}body.road-tour .classic-drive-record,body.road-tour #rk,body.road-tour .ov-share,body.road-tour .ov-share-toast{display:none!important}body.road-tour .tour-line{display:block;text-align:center;background:#132328ed;color:#e2ffdc;border-radius:9px;padding:4px;font:700 12px/1.25 system-ui;white-space:normal;letter-spacing:0;order:-1}';document.head.appendChild(st);
    tourLine=document.createElement('div');tourLine.className='tour-line';gWrap.insertBefore(tourLine,gWrap.firstChild);choose(false);
  }
  function beginLeg(n){
    leg=retryLeg=n;legClock=0;seq=0;jumps=0;pads=0;legStart=n*ZLEN;dist=legStart;zone=n;last='';startLegRoad();trackHud();
    S.banner((n+1)+'/5 · '+STOPS[n][0],goalText(n));
  }
  function trackHud(){
    if(!tour||!tourLine)return;
    var v=(leg+1)+'/5 '+STOPS[leg][0]+' · '+(Math.max(0,STOPS[leg][1]-(dist-legStart))/1000).toFixed(1)+'km 남음 · '+statusText();
    if(tourLine.textContent!==v)tourLine.textContent=v;
  }
  function endTour(won,reason){
    var b=logbook(),n=leg,k=won?0:n;retryLeg=k;
    endBtn.lastChild.nodeValue=won?'첫 구간부터 다시':'이 구간 재도전';
    S.gameOver(0,[['이번 구간',String(n+1)+'/5'],['판정',reason],['이 기기 통과',b.length+'/5'],['구간 최고',b[n]?showTime(b[n]):'기록 없음']],{noRecord:true,win:won,title:won?'전 구간 완주':'구간 종료',kick:'특송 체크포인트'});
  }
  function checkpoint(dt){legClock+=dt;trackHud();if(dist-legStart<STOPS[leg][1])return;
    if(!goalMet()){endTour(false,statusText());return;} stamp();A.sfx('level');
    if(leg===STOPS.length-1){endTour(true,'목표 달성');return;}beginLeg(leg+1);
  }

  // 안전한 길은 한 줄 사이 최대 한 칸만 옮겨진다. 경사 트럭의 앞뒤에는 충돌 줄이 없다.
  // [이름, 거리, 코인, 점프, 허용 방패, 줄 간격]. 후반에는 두 갈래에서 보상을 고른다.
  var STOPS=[['우편 항구',7800,6,0,1,535],['S자 요금소',9200,10,0,1,500],['고가 도로',10200,0,2,1,505],['야간 분기',11700,13,1,1,490],['설원 특송',13500,15,2,1,490]];
  var paths=[[1,1,0,1,2,1],[0,1,2,1,0,1,2,1],[1,0,1,2,1,0],[2,1,0,1,2,1],[0,1,2,1,2,1,0,1]];
  function goalText(n){var c=STOPS[n];return [c[2]?'코인 '+c[2]+'개':'',c[3]?'램프 점프 '+c[3]+'번':''].filter(Boolean).join(' · ');}
  function statusText(){var c=STOPS[leg];return [c[2]?'코인 '+Math.min(coinN,c[2])+'/'+c[2]:'',c[3]?'점프 '+Math.min(jumps,c[3])+'/'+c[3]:''].filter(Boolean).join(' · ');}
  function goalMet(){return coinN>=STOPS[leg][2]&&jumps>=STOPS[leg][3];}
  function startLegRoad(){cars=[];coins=[];items=[];ramps=[];coinN=0;lane=1;px=LX[1];sw=null;speed=spdNow=480+leg*90;shield=STOPS[leg][4];invT=1;airH=airT=boostT=0;if(A.music)A.music.intensity(null);nitro=combo=comboT=chain=0;leftAt=[-9,-9,-9];rowY=30;while(rowY>FAR)row();hud();}
  function waypointRow(){var c=STOPS[leg],p=paths[leg],i=seq++,free=p[i%p.length],y=rowY,k;
    if(c[3]&&i%3===1){ // 점프를 놓쳐도 평평한 우회로가 열려 있다.
      ramps.push({l:free,y:y});for(k=0;k<3;k++)coins.push({l:free,y:y-110-k*65,h:0.5,ph:k});
    }else{
      var tight=leg>0&&i%3!==0;
      for(k=0;k<3;k++)if(k!==free&&(tight||k===(free+(i%2?1:2))%3))cars.push({l:k,x:LX[k],y:y,k:(i+k)%4,c:(i*3+k)%8,big:(i+k)%4===3,near:false});
      for(k=0;k<4;k++)coins.push({l:free,y:y+40-k*58,h:0,ph:k});
    }
    rowY-=c[5]+(i%3)*19;
  }

  function reset() {
    lane = 1; px = LX[1]; cars = []; coins = []; items = []; ramps = []; speed = 430; spdNow = 430; dist = 0; score = 0; coinN = 0; nearN = 0; smashN = 0;
    dyingT = 0; prevFree = [0, 1, 2]; leftAt = [-9, -9, -9]; clock = 0; chain = 0; lastNear = -9; zone = 0; topK = 0; rampIn = 6;
    nitro = 0; boostT = 0; shield = 0; invT = 0; combo = 0; comboT = 0; airT = 0; airH = 0; fx.clear(); ev.length = 0; ev.push({ t: 'reset' });
    if(tour){beginLeg(retryLeg);return;}
    rowY = 120; while (rowY > FAR) row();
    hud(); setTimeout(function () { if (S.state === 'playing' && clock < 3) S.banner(ZN[0][0], ZN[0][1]); }, 350);
  }
  /* 한 줄 만들기: 차 1~2대 + 남는 칸에 코인·아이템. rowY는 다음 줄이 놓일 자리(멀수록 작은 값) */
  function row() {
    if(tour){waypointRow();return;}
    var lv = Math.min(1, (dist - rowY / TRAFFIC) / 42000), free = [0, 1, 2], i, y = rowY, km = (dist - rowY / TRAFFIC) / 1000; if (lv < 0) lv = 0;
    if (--rampIn <= 0 && km > 6) { // 경사 트럭: 올라타면 날아올라 뒤의 차들을 넘음
      rampIn = A.irand(9, 14); var r = A.pick(prevFree); ramps.push({ l: r, y: y }); for (i = 0; i < 7; i++) coins.push({ l: r, y: y - 190 - i * 92, ph: i * 0.6, h: Math.sin((i + 1) / 8 * Math.PI) }); prevFree = [0, 1, 2]; rowY -= 250; return;
    }
    if (Math.random() < 0.25 + lv * 0.38) {
      // 두 차선 막기: 남는 한 칸은 바로 앞 줄의 빈 차선 어디서든 한 칸 안에 있어야 함 (항상 피할 길 보장)
      var ok = free.filter(function (f) { return prevFree.every(function (p) { return Math.abs(p - f) <= 1; }); });
      free = [A.pick(ok.length ? ok : [1])];
    } else free.splice(A.irand(0, 2), 1);
    for (i = 0; i < 3; i++) if (free.indexOf(i) < 0) {
      var k = Math.random(), c = { l: i, x: LX[i], y: y, k: k < 0.2 ? 3 : k < 0.36 ? 2 : k < 0.68 ? 1 : 0, c: A.irand(0, 7), near: false }; c.big = c.k === 3;
      // 깜빡이를 켜고 옆 칸으로 옮기는 차 (그 줄에 차가 한 대뿐일 때만)
      if (km > 14 && free.length === 2 && !c.big && Math.random() < 0.34) { var to = free.filter(function (f) { return Math.abs(f - i) === 1; }); if (to.length) { c.to = A.pick(to); free = free.filter(function (f) { return f !== c.to; }); } }
      cars.push(c);
    }
    prevFree = free;
    var q = Math.random(), fl = A.pick(free);
    if (q < 0.13) items.push({ l: fl, y: y - 90, k: 'n' }); else if (q < 0.20) items.push({ l: fl, y: y - 90, k: 's' });
    else if (q < 0.78) for (var j = 0; j < 5; j++) coins.push({ l: fl, y: y + 70 - j * 62, ph: j * 0.6, h: 0 });
    rowY -= A.lerp(440, 315, lv) * A.rand(0.95, 1.25);
  }
  function mult() { return 1 + Math.min(4, Math.floor(combo / 5)); }
  function addNitro(n) { if (boostT > 0) return; nitro = Math.min(NITRO_MAX, nitro + n); if (nitro >= NITRO_MAX) boost(); }
  function boost() {
    if (boostT > 0 || S.state !== 'playing' || dyingT > 0) return;
    boostT = BOOST_T; nitro = 0; fx.shake(8, 0.3); ev.push({ t: 'boost' }); if (!G3.on) fx.flashIt('#fff0c0', 0.4);
    A.sfx('power'); A.sfx('whoosh', 0.7); A.vibrate(40); S.banner('니트로!', '차를 부수며 달려요'); if (A.music) A.music.intensity(2);
  }
  function blast(c, pts) {
    ev.push({ t: 'blast', x: c.x, y: c.y, k: c.k, c: c.c, dir: c.x < px ? -1 : c.x > px ? 1 : (Math.random() < 0.5 ? -1 : 1) }); smashN++;
    puff(c.x, c.y, '#ffb25c', 34, 480, 0.7, 4); A.sfx('boom', A.rand(0.95, 1.2), pan(c.x)); A.vibrate(50); fx.shake(9, 0.22);
    if (pts) { score += pts; fx.text(px, PY - 90, '+' + pts, '#ffd166', 24); }
  }
  function crash(c) {
    if (dyingT > 0 || invT > 0) return;
    dyingT = 1.5; ev.push({ t: 'crash', x: px, k: c.k, c: c.c, cx: c.x, y: c.y }); c.hit = true; puff(px, PY, '#ff8a4c', 54, 470, 0.9, 4);
    fx.shake(16, 0.55); fx.flashIt('#ff6a3c', 0.45); A.sfx('bigboom'); A.vibrate(220); if (A.music) A.music.intensity(null);
  }
  function update(dt) {
    fx.update(dt); px += (LX[lane] - px) * Math.min(1, dt * 15);
    if (dyingT > 0) {
      dyingT -= dt; spdNow *= Math.exp(-3.4 * dt); dist += spdNow * dt; flow(spdNow * TRAFFIC * dt);
      if(dyingT<=0&&tour){endTour(false,"차량 충돌");return;}
      if (dyingT <= 0) S.gameOver(Math.floor(score), [['거리', (dist / 1000).toFixed(1) + 'km'], ['최고 속도', topK + 'km/h'], ['코인', String(coinN)]]);
      return;
    }
    clock += dt; if (invT > 0) invT -= dt;
    if (boostT > 0) { boostT -= dt; if (boostT <= 0) { invT = Math.max(invT, 0.8); ev.push({ t: 'boostEnd' }); if (A.music) A.music.intensity(null); } }
    if (comboT > 0) { comboT -= dt; if (comboT <= 0) combo = 0; }
    var boosting = boostT > 0, i, c;
    if (airT > 0) { airT -= dt; var t = 1 - Math.max(0, airT) / AIR_T; airH = Math.sin(t * Math.PI); if (airT <= 0) { airH = 0; invT = Math.max(invT, 0.45); A.sfx('land'); A.sfx('drop'); fx.shake(9, 0.25); A.vibrate(50); ev.push({ t: 'land' }); } }
    speed = tour ? 480+leg*90 : Math.min(1320, 430 + dist / 62);
    spdNow += (speed * (boosting ? 1.55 : 1) - spdNow) * Math.min(1, dt * 5); var spd = spdNow;
    topK = Math.max(topK, Math.round(spd / 5)); dist += spd * dt; var rel = spd * TRAFFIC * dt;
    if (dist >= (zone + 1) * ZLEN) { zone++; var z = ZN[zone % ZN.length]; score += 500; if (shield < SHIELD_MAX) shield++; S.banner(z[0], '코스 통과 +500 · 방패 +1'); A.sfx('level'); ev.push({ t: 'zone' }); }
    flow(rel);
    for (i = cars.length - 1; i >= 0; i--) {
      c = cars[i];
      if (c.to != null && c.y > PY - 900) { c.sig = 1; if (c.y > PY - 560) { c.mv = Math.min(1, (c.mv || 0) + dt * (0.9 + speed / 900)); var e = c.mv * c.mv * (3 - 2 * c.mv); c.x = LX[c.l] + (LX[c.to] - LX[c.l]) * e; if (c.mv >= 1) { c.l = c.to; c.to = null; c.sig = 0; } } }
      if (Math.abs(c.y - PY) < (c.big ? 116 : 98) && Math.abs(c.x - px) < 52) {
        if (airT > 0 && airH > 0.18) { if (!c.over) { c.over = true; score += 60; fx.text(px, PY - 170, '넘었다! +60', '#ffffff', 20); A.sfx('tick', 1.4); } continue; }
        if (boosting || invT > 0) { blast(c, boosting ? 150 : 0); cars.splice(i, 1); continue; }
        if (shield > 0) { shield--; invT = 1.6; blast(c); cars.splice(i, 1); ev.push({ t: 'shieldOff' }); fx.text(px, PY - 110, '방패가 막았어요!', '#cfe8ff', 22); A.sfx('steel'); continue; }
        crash(c); return;
      }
      // 아슬아슬: 그 차 차선에 있다가 0.6초 안에 옆으로 피했을 때만. 4초 안에 이어지면 배율 ↑
      if (!c.near && c.y >= PY) {
        c.near = true;
        if (c.l !== lane && Math.abs(c.l - lane) === 1 && clock - leftAt[c.l] < 0.6 && !boosting && airT <= 0) {
          nearN++; chain = clock - lastNear < 4 ? Math.min(5, chain + 1) : 1; lastNear = clock; var pts = 30 * chain; score += pts; addNitro(6); ev.push({ t: 'near', d: c.x < px ? -1 : 1 });
          fx.text(LX[lane], PY - 110, (chain > 1 ? '아슬아슬 ×' + chain + ' +' : '아슬아슬 +') + pts, '#a8f0d0', 18 + chain * 2); A.sfx('whoosh', 1.6, pan(c.x)); A.sfx('tick', 1 + chain * 0.1);
        }
      }
    }
    for (i = ramps.length - 1; i >= 0; i--) if (!ramps[i].used && ramps[i].l === lane && Math.abs(LX[lane] - px) < 40 && ramps[i].y > PY - 20 && ramps[i].y < PY + 90 && airT <= 0) {
      ramps[i].used = true; if(tour) jumps++; airT = AIR_T; score += 100; A.sfx('jump', 0.8); A.sfx('whoosh', 0.9); A.vibrate(30); ev.push({ t: 'fly' }); fx.text(px, PY - 120, '점프! +100', '#ffffff', 24);
    }
    for (i = coins.length - 1; i >= 0; i--) {
      var o = coins[i]; o.ph += dt * 5; if (o.l !== lane || Math.abs(o.y - PY) > 62 || (o.h > 0 && airH < 0.15)) continue;
      coins.splice(i, 1); coinN++; combo++; comboT = 3; var m = mult(), gp = 50 * m; score += gp; addNitro(1.5); ev.push({ t: 'coin', x: LX[o.l], h: o.h });
      puff(LX[o.l], o.y, '#ffd166', 10, 190, 0.35, 2.5); if (m > 1 && combo % 5 === 0) fx.text(LX[o.l], PY - 110, '코인 ×' + m, '#ffd166', 22); A.sfx('coin', 1 + Math.min(7, combo % 10) * 0.045 + (m - 1) * 0.06, pan(LX[o.l]));
    }
    for (i = items.length - 1; i >= 0; i--) {
      var it = items[i]; if (it.l !== lane || Math.abs(it.y - PY) > 70 || airH > 0.3) continue; items.splice(i, 1); ev.push({ t: 'item', k: it.k, x: LX[it.l] });
      if (it.k === 'n') { A.sfx('charge', 1.2); fx.text(LX[it.l], PY - 110, '니트로 +40', '#ffc93d', 20); addNitro(40); }
      else { A.sfx('gold'); if (shield < SHIELD_MAX) { shield++; fx.text(LX[it.l], PY - 110, '방패 +1', '#cfe8ff', 20); } else { score += 200; fx.text(LX[it.l], PY - 110, '+200', '#cfe8ff', 20); } }
    }
    score += spd * dt / (boosting ? 20 : 40); hud(); if(tour)checkpoint(dt);
  }
  function flow(rel) {
    var i; rowY += rel; while (rowY > FAR) row();
    [cars, coins, items, ramps].forEach(function (a) { for (i = a.length - 1; i >= 0; i--) { a[i].y += rel; if (a[i].y > H + 420) a.splice(i, 1); } });
  }

  /* ---------- 2D 그림(3D를 못 쓰는 기기) ---------- */
  var COL = ['#d8433a', '#f2efe8', '#3f7fc4', '#f0b63c', '#4f9a68', '#8a939c', '#2f3a48', '#e58a4a'], GND = ['#5fae7e', '#b9853c', '#d99a5c', '#39455a', '#e6eef4'], ROAD = ['#5b6068', '#565a60', '#6a605a', '#3a4150', '#6d7680'];
  function car2(k, col, me) {
    return A.sprite('lnc' + k + col + (me ? 'm' : ''), 84, k === 3 ? 180 : 144, function (x, w, h) {
      x.translate(42, h / 2); var L = k === 3 ? 150 : 108, b = k === 3 ? 27 : 23; x.fillStyle = 'rgba(0,0,0,.28)'; A.rr(x, -b + 3, -L / 2 + 6, b * 2 + 2, L, 12); x.fill(); x.fillStyle = '#23272d'; [[-b - 3, -L / 2 + 14], [b - 4, -L / 2 + 14], [-b - 3, L / 2 - 36], [b - 4, L / 2 - 36]].forEach(function (p) { x.fillRect(p[0], p[1], 7, 22); });
      x.fillStyle = col; A.rr(x, -b, -L / 2, b * 2, L, 12); x.fill();
      if (k === 3) { x.fillStyle = '#f4f1ea'; A.rr(x, -b, -L / 2 + 38, b * 2, L - 38, 5); x.fill(); x.fillStyle = '#26313d'; x.fillRect(-b + 5, -L / 2 + 14, b * 2 - 10, 14); }
      else { x.fillStyle = '#26313d'; A.rr(x, -b + 5, -30, b * 2 - 10, 66, 9); x.fill(); x.fillStyle = col; A.rr(x, -b + 7, -10, b * 2 - 14, 30, 6); x.fill(); }
      x.fillStyle = '#fff3c4'; x.fillRect(-b + 4, -L / 2 + 1, 10, 4); x.fillRect(b - 14, -L / 2 + 1, 10, 4); x.fillStyle = '#ff4a3a'; x.fillRect(-b + 4, L / 2 - 5, 11, 4); x.fillRect(b - 15, L / 2 - 5, 11, 4);
      if (me) { x.fillStyle = 'rgba(255,255,255,.85)'; x.fillRect(-7, -L / 2 + 6, 5, L - 12); x.fillRect(2, -L / 2 + 6, 5, L - 12); }
    });
  }
  function hash(i) { var s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  function draw2D(c) {
    var o = fx.offset(), t = S.time, z = (zone || 0) % 5, d = S.state === 'ready' ? t * 420 : dist, i, y; c.save(); c.translate(o[0], o[1]);
    c.fillStyle = GND[z]; c.fillRect(-20, -20, W + 40, H + 40);
    for (i = -1; i < 9; i++) { var id = Math.floor(d / 130) + i, yy = H - ((id * 130) - d) - 60; for (var s = 0; s < 2; s++) { var r = 16 + hash(id * 2 + s) * 18, x = s ? 510 + hash(id) * 20 : 26 - hash(id) * 16; c.fillStyle = 'rgba(0,0,0,.16)'; c.beginPath(); c.arc(x + 6, yy + 8, r, 0, 7); c.fill(); c.fillStyle = ['#3c8a4e', '#c9622c', '#7a9a4a', '#56657e', '#ffffff'][z]; c.beginPath(); c.arc(x, yy, r, 0, 7); c.fill(); } }
    c.fillStyle = '#cfcac0'; c.fillRect(78, -20, 384, H + 40); c.fillStyle = ROAD[z]; c.fillRect(90, -20, 360, H + 40); c.fillStyle = '#f4f1e6'; c.fillRect(98, -20, 5, H + 40); c.fillRect(437, -20, 5, H + 40);
    for (y = -80 + d % 80; y < H; y += 80) { c.fillRect(208, y, 5, 42); c.fillRect(328, y, 5, 42); }
    (ramps || []).forEach(function (q) { if (q.y < -200) return; c.fillStyle = '#3f7fc4'; A.rr(c, LX[q.l] - 28, q.y - 120, 56, 190, 6); c.fill(); c.fillStyle = '#ffc93d'; for (var k = 0; k < 4; k++) { c.beginPath(); c.moveTo(LX[q.l] - 20, q.y + 54 - k * 42); c.lineTo(LX[q.l], q.y + 32 - k * 42); c.lineTo(LX[q.l] + 20, q.y + 54 - k * 42); c.lineTo(LX[q.l] + 20, q.y + 64 - k * 42); c.lineTo(LX[q.l], q.y + 42 - k * 42); c.lineTo(LX[q.l] - 20, q.y + 64 - k * 42); c.fill(); } });
    (coins || []).forEach(function (q) { if (q.y < -30) return; var w = Math.abs(Math.cos(q.ph)) * 9 + 3, yy = q.y - q.h * 30; c.fillStyle = '#b87a10'; c.beginPath(); c.ellipse(LX[q.l], yy, w, 12, 0, 0, 7); c.fill(); c.fillStyle = '#ffd34d'; c.beginPath(); c.ellipse(LX[q.l], yy, w * 0.75, 9, 0, 0, 7); c.fill(); });
    (items || []).forEach(function (q) { if (q.y < -40) return; c.fillStyle = q.k === 'n' ? '#ff7a2e' : '#3f8fe0'; A.rr(c, LX[q.l] - 20, q.y - 24, 40, 48, 10); c.fill(); c.fillStyle = '#fff'; c.font = '800 15px "Pretendard Variable",system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(q.k === 'n' ? 'N₂O' : '방패', LX[q.l], q.y); });
    (cars || []).forEach(function (q) { if (q.y < -140) return; A.draw(c, car2(q.k, COL[q.c % 8]), q.x, q.y, 1); if (q.sig && Math.floor(t * 6) % 2) { c.fillStyle = '#ffb020'; var sx = q.x + (q.to > q.l ? 18 : -30); c.fillRect(sx, q.y + 48, 12, 8); c.fillRect(sx, q.y - 56, 12, 8); } });
    if (!(dyingT > 0)) {
      var X = px == null ? 270 : px, sc = 1.05 + airH * 0.35; if (airH > 0) { c.fillStyle = 'rgba(0,0,0,.22)'; A.rr(c, X - 22, PY - 40 + airH * 60, 44, 100, 12); c.fill(); }
      if (boostT > 0) { c.fillStyle = '#ffb02e'; c.beginPath(); c.moveTo(X - 14, PY + 52); c.lineTo(X, PY + 110 + Math.sin(t * 40) * 14); c.lineTo(X + 14, PY + 52); c.fill(); }
      if (!(invT > 0 && Math.floor(t * 14) % 2)) A.draw(c, car2(0, '#ff7a2e', true), X, PY - airH * 40, sc, (LX[lane == null ? 1 : lane] - X) * 0.004);
      if (shield > 0) { c.strokeStyle = 'rgba(109,183,255,.9)'; c.lineWidth = 4; c.beginPath(); c.arc(X, PY, 66, 0, 7); c.stroke(); }
    }
    fx.draw(c); c.restore(); fx.drawFlash(c, W, H);
  }
  var shade = null;
  function over(c) {
    if (S.state !== 'playing' && S.state !== 'paused') return;
    if (!S.land) { if (!shade) { shade = c.createLinearGradient(0, 0, 0, 120); shade.addColorStop(0, 'rgba(18,28,48,.5)'); shade.addColorStop(1, 'rgba(18,28,48,0)'); } c.fillStyle = shade; c.fillRect(0, 0, S.W, 120); }
    if (!tour && tut && S.state === 'playing' && !(dyingT > 0)) { var m = document.body.classList.contains('touch') ? '왼쪽·오른쪽을 누르거나 밀어서 차선 바꾸기' : '← → 로 차선 바꾸기'; c.save(); c.font = '700 19px "Pretendard Variable",system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; var w = c.measureText(m).width + 40; c.fillStyle = 'rgba(28,34,48,.86)'; A.rr(c, S.W / 2 - w / 2, S.H * 0.3 - 23, w, 46, 23); c.fill(); c.fillStyle = '#fff'; c.fillText(m, S.W / 2, S.H * 0.3 + 1); c.restore(); }
  }
  function render(c) {
    if (A.G3D && A.G3D.wide) A.G3D.wide(S, G3.on, 760);
    if (!G3.draw(c, fx)) { draw2D(c); ev.length = 0; }
    over(c);
  }

  /* ---------- 점수판 ---------- */
  var last = '', hA = document.getElementById('hA'), hB = document.getElementById('hB'), hC = document.getElementById('hC'), hM = document.getElementById('hMult');
  function hud() {
    var hot = boostT > 0, bar = Math.round(hot ? boostT / BOOST_T * 100 : nitro), ch = chain > 1 && clock - lastNear < 4 ? chain : 0;
    var k = Math.floor(score) + '|' + Math.round(spdNow / 5) + '|' + coinN + '|' + mult() + '|' + bar + '|' + shield + '|' + ch; if (k === last) return; last = k;
    hA.textContent = A.fmt(score); hB.textContent = Math.round(spdNow / 5); hC.textContent = coinN; hM.textContent = hot ? '점수 ×2' : mult() > 1 ? '코인 ×' + mult() : ch ? '아슬아슬 ×' + ch : '';
    gBar.style.width = bar + '%'; for (var i = 0; i < gShield.length; i++) gShield[i].className = i < shield ? 'on' : ''; gWrap.className = 'ln-hud2' + (hot ? ' hot' : '');
  }

  /* ---------- 조작: 스와이프·탭·키 ---------- */
  var stage = document.getElementById('stage'), sw = null;
  stage.addEventListener('pointerdown', function (e) { if (S.state !== 'playing') return; e.preventDefault(); var p = S.toLocal(e); sw = { id: e.pointerId, x: e.clientX, moved: false, left: p.x < S.W / 2 }; });
  stage.addEventListener('pointermove', function (e) { // 밀면 바로 바뀌고, 손을 떼지 않고 이어서 밀 수 있음
    if (!sw || sw.id !== e.pointerId) return; var dx = e.clientX - sw.x; if (Math.abs(dx) > (sw.moved ? 46 : 20)) { move(dx > 0 ? 1 : -1); sw.moved = true; sw.x = e.clientX; }
  });
  stage.addEventListener('pointerup', function (e) { if (sw && sw.id === e.pointerId) { if (!sw.moved) move(sw.left ? -1 : 1); sw = null; } });
  stage.addEventListener('pointercancel', function () { sw = null; });

  var S = new A.Shell({ id: 'lanes', W: W, H: H, bloom: 0, reset: reset, update: update, idle: function (dt) { fx.update(dt); }, render: render,
    keydown: function (e) { if (e.repeat) return; var k = e.key; if (k === 'ArrowLeft' || k === 'a' || k === 'A') move(-1); if (k === 'ArrowRight' || k === 'd' || k === 'D') move(1); } });
  // 점검 스크립트가 상태를 읽을 수 있게 (읽기 전용)
  A.lanesState = function () { return { lane: lane, px: px, cars: cars, coins: coins, items: items, speed: speed, nitro: nitro, boost: boostT, shield: shield, score: score, dying: dyingT, state: S.state }; };
  menu();
  boot3D();
})();
