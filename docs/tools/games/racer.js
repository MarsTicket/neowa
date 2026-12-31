(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960, PY = 740, RW = 280, AHEAD = 1900; // RW 길 너비, AHEAD 앞에 미리 놓아 두는 거리
  var fx = new A.FX(), ev = [];
  // 3D 그래픽(assets/arcade/3d/racer.js). 못 쓰는 기기에서는 아래 2D 그림 그대로
  var G3 = { draw: function () { return false; }, on: false };
  // 밝은 배경에서도 가운데 큰 글자가 잘 보이게
  (function () { var s = document.createElement('style'); s.textContent = '.g-banner b{color:#fff;text-shadow:0 3px 0 rgba(24,28,40,.45),0 0 16px rgba(24,28,40,.6)}.g-banner span{color:#fff;letter-spacing:1px;font-size:14px;font-weight:700;text-shadow:0 1px 5px rgba(24,28,40,.95)}'; document.head.appendChild(s); })();
  function put(src, ok) { var s = document.createElement('script'); s.src = '../assets/arcade/' + src; s.onload = ok; document.head.appendChild(s); }
  function boot3D() { put('g3d.js?v=2', function () { put('3d/realkit.js?v=3', function () { G3 = A.G3D.boot('racer', state, { ver: 2 }); }); }); }
  function state() { return { car: car, obs: obs, dist: dist, spd: speed, boost: boostT, pad: padT, airT: airT, air: airH, spin: spinT, dying: dyingT, fuel: fuel, drift: drifting, ev: ev, state: S.state, zlen: ZLEN, rw: RW, cx: cx, rel: relX() }; }

  var car, obs, dist = 0, speed, fuel, score, boostT = 0, padT = 0, gauge, dyingT = 0, airT = 0, airH = 0, spinT = 0, invT = 0, drifting = false, driftP, driftQ, keys = {}, drag = null, nextD, canD, passN, passT, chain, zone, maxSp = 0, lowMood = false, lowF, smashN, clock, coinN, lastPat;
  var ZLEN = 16000, BOOST_T = 3, AIR_T = 1.05;
  var ZN = [['꽃 피는 농장', '연료통을 먹으며 멀리 달려요'], ['바닷가 마을', '굽은 길을 돌면 부스터가 차요'], ['붉은 협곡', '굴러오는 바위를 조심해요'], ['불 켜진 도심', '트럭이 마주 달려와요'], ['눈 내린 마을', '길이 미끄러워요']];
  var tut = A.get('neowa_racer_tut', '') !== '1', tutT = 0;
  function vsBest(sc) { sc = Math.floor(sc); return !S.best ? '첫 기록' : sc > S.best ? '+' + A.fmt(sc - S.best) + ' 신기록' : sc === S.best ? '타이' : '-' + A.fmt(S.best - sc); }
  // 길 가운데: 거리 → x (부드러운 곡선. 장면 파일의 셰이더에도 같은 식이 있음)
  function cx(d) { var r = A.clamp(d / 2600, 0, 1), q = A.clamp(d / 24000, 0, 1); return W / 2 + r * (Math.sin(d * 0.0016) * 170 + Math.sin(d * 0.0007) * 110 + Math.sin(d * 0.0041) * 34 * q); }
  function relX() { return car ? car.x - cx(dist) : 0; }
  function pan(x) { return A.clamp(x / 200, -1, 1); }
  function puff(x, y, c, n, s, l, r) { if (!G3.on) fx.burst(x, y, c, n, s, l, r); }

  /* ---------- 화면 위 연료·부스터 막대 ---------- */
  var gWrap, gF, gB;
  (function () {
    var stage = document.getElementById('stage'), st = document.createElement('style');
    st.textContent = '.rc-hud{position:absolute;left:14px;right:14px;bottom:16px;pointer-events:none;z-index:3;max-width:420px;margin:0 auto;opacity:0;transition:opacity .2s;display:flex;flex-direction:column;gap:6px}body[data-state="playing"] .rc-hud,body[data-state="paused"] .rc-hud{opacity:1}' +
      '.rc-r{display:flex;align-items:center;gap:9px;padding:6px 13px;border-radius:999px;background:rgba(30,34,40,.62)}.rc-r span{font-size:12px;font-weight:800;color:#fff;white-space:nowrap;min-width:36px}.rc-r i{flex:1;height:9px;border-radius:9px;background:rgba(255,255,255,.22);overflow:hidden;display:block}.rc-r b{display:block;height:100%;width:0;border-radius:9px;background:#5fd07a;transition:width .12s linear}' +
      '.rc-r.bs b{background:linear-gradient(90deg,#ffd14a,#ff8a2e)}.rc-r.low{background:rgba(176,38,30,.82)}.rc-r.low b{background:#fff}.rc-r.hot{background:rgba(196,92,16,.8)}';
    document.head.appendChild(st); gWrap = document.createElement('div'); gWrap.className = 'rc-hud';
    gWrap.innerHTML = '<div class="rc-r bs"><span>부스터</span><i><b></b></i></div><div class="rc-r"><span>연료</span><i><b></b></i></div>'; stage.appendChild(gWrap); gB = gWrap.children[0]; gF = gWrap.children[1];
  })();


  // 자유 주행과 별도인 거리표: 통과 구간과 구간별 개인 시간만 이 기기에 저장.
  var tour=false, leg=0, retryLeg=0, legStart=0, legClock=0, seq=0, jumps=0, pads=0, stampKey='neowa_racer_rally_v1';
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
    S.gameOver(0,[['이번 구간',String(n+1)+'/5'],['판정',reason],['이 기기 통과',b.length+'/5'],['구간 최고',b[n]?showTime(b[n]):'기록 없음']],{noRecord:true,win:won,title:won?'전 구간 완주':'구간 종료',kick:'5구간 랠리'});
  }
  function checkpoint(dt){legClock+=dt;trackHud();if(dist-legStart<STOPS[leg][1])return;
    if(!goalMet()){endTour(false,statusText());return;} stamp();A.sfx('level');
    if(leg===STOPS.length-1){endTour(true,'목표 달성');return;}beginLeg(leg+1);
  }

  // 각 구간은 같은 코스를 다시 달릴 수 있게 표식·연료·추월차 배치를 고정한다.
  // [이름, 길이, 추월, 남길 연료, 가속판, 출발 연료]. 이전 구간 보상이 없어도 재도전 가능.
  var STOPS=[['농장 급유소',7600,0,30,0,90],['해안 추월선',8800,2,0,0,82],['협곡 절약전',9800,0,50,0,68],['도시 급행로',10800,2,0,2,78],['설원 결승선',12500,3,32,2,75]];
  function goalText(n){var c=STOPS[n];return [c[2]?'추월 '+c[2]+'대':'',c[3]?'연료 '+c[3]+' 이상':'',c[4]?'가속판 '+c[4]+'개':''].filter(Boolean).join(' · ');}
  function statusText(){var c=STOPS[leg];return [c[2]?'추월 '+Math.min(passN,c[2])+'/'+c[2]:'',c[3]?'연료 '+Math.max(0,Math.floor(fuel))+'/'+c[3]:'',c[4]?'가속판 '+Math.min(pads,c[4])+'/'+c[4]:''].filter(Boolean).join(' · ');}
  function goalMet(){var c=STOPS[leg];return passN>=c[2]&&fuel>=c[3]&&pads>=c[4];}
  function startLegRoad(){obs=[];car={x:cx(dist),vx:0,yaw:0};speed=base(dist);fuel=STOPS[leg][5];passN=coinN=0;gauge=padT=boostT=spinT=airT=airH=0;drifting=false;driftQ=driftP=0;drag=null;keys={};invT=0.8;lowMood=false;lowF=99;A.music.mood(null);A.music.intensity(null);chain=0;nextD=dist+800;fill();hud();}
  function rallyFill(){
    while(nextD<dist+AHEAD&&nextD-legStart<STOPS[leg][1]-200){
      var d=nextD,i=seq++,side=i%2?1:-1,safe=side*(leg>2?68:52),t=i%4;
      if(t===0||t===2){ // 노란 코인은 안전한 추월선, 바깥 파란 차는 움직이는 경쟁자.
        if(leg===1||leg>=3)add({t:'r',d:d,off:-safe,c:(i+leg)%6,ph:i,v:base(d)*0.48,vx:0});
        else heavy(d,-safe);
        coinsLine(d-60,5,function(){return safe;});
      }else if(t===1){ // 연료와 가속판을 같은 줄로 겹쳐 놓지 않는다.
        add({t:'f',d:d,off:safe});if(leg>1)add({t:'b',d:d-60,off:-safe});
        coinsLine(d-180,3,function(){return safe;});
      }else {
        add({t:leg>=3?'p':'f',d:d,off:safe});if(leg===2||leg===4)add({t:'l',d:d-100,off:-safe});
        coinsLine(d+60,3,function(){return safe;});
      }
      nextD+=760+(i%3)*55;
    }
  }

  function reset() {
    car = { x: cx(0), vx: 0, yaw: 0 }; obs = []; dist = 0; speed = 430; fuel = 100; score = 0; boostT = 0; padT = 0; gauge = 0; dyingT = 0; airT = 0; airH = 0; spinT = 0; invT = 0; drifting = false; driftP = 0; driftQ = 0; keys = {}; drag = null;
    nextD = 900; canD = 2300; passN = 0; passT = 0; chain = 0; zone = 0; maxSp = 0; lowMood = false; lowF = 99; smashN = 0; clock = 0; coinN = 0; lastPat = ''; tutT = 0; fx.clear(); ev.length = 0; ev.push({ t: 'reset' });
    if(tour){beginLeg(retryLeg);return;}
    fill(); hud(); setTimeout(function () { if (S.state === 'playing' && clock < 3) S.banner(ZN[0][0], ZN[0][1]); }, 350);
  }

  /* ---------- 코스 만들기: 토막을 이어 붙임 ---------- */
  function base(d) { return Math.min(1050, 430 + d / 85); }
  function add(o) { o.rx = o.off; obs.push(o); return o; }
  function coinsLine(d, n, f) { for (var i = 0; i < n; i++) add({ t: 'c', d: d + i * 62, off: f(i / (n - 1)), h: 0, ph: i * 0.5 }); }
  var E = RW / 2 - 34; // 길 안쪽 끝
  function heavy(d, off) { add({ t: 'w', d: d, off: off, k: A.irand(0, 2) }); }
  var PAT = {
    one: function (d) { var s = A.pick([-1, 1]); heavy(d, s * A.rand(30, E)); coinsLine(d - 120, 5, function () { return -s * 70; }); return 330; },
    gate: function (d) { var c = A.rand(-50, 50), i; for (i = 0; i < 4; i++) { add({ t: 'b', d: d + i * 80, off: c - 74 + i * 6 }); add({ t: 'b', d: d + i * 80, off: c + 74 - i * 6 }); } coinsLine(d - 20, 6, function () { return c; }); return 480; },
    slalom: function (d) { var s = A.pick([-1, 1]), g = 300 + base(d) * 0.12, i; for (i = 0; i < 4; i++) heavy(d + i * g, s * (i % 2 ? -1 : 1) * 62); coinsLine(d - 60, 14, function (u) { return -s * Math.cos(u * 3 * Math.PI) * 78; }); return g * 3 + 340; },
    rivals: function (d) { var n = d > 9000 ? A.irand(2, 3) : A.irand(1, 2), i; for (i = 0; i < n; i++) add({ t: 'r', d: d + i * 170, off: [-70, 40, -10][i] + A.rand(-20, 20), c: A.irand(0, 5), ph: A.rand(0, 6), v: base(d) * A.rand(0.56, 0.68), vx: 0 }); return 420 + n * 120; },
    ramp: function (d) { var c = A.rand(-60, 60), i; add({ t: 'j', d: d, off: c }); for (i = 0; i < 7; i++) add({ t: 'c', d: d + 130 + i * 105, off: c, h: Math.sin((i + 1) / 8 * Math.PI), ph: i * 0.5 }); for (i = 0; i < 3; i++) heavy(d + 470, -84 + i * 62 + (c > 0 ? 0 : 44)); return 1250; },
    oil: function (d) { var s = A.pick([-1, 1]); add({ t: 'l', d: d, off: s * 50 }); add({ t: 'l', d: d + 330, off: -s * 46 }); coinsLine(d - 60, 8, function (u) { return -s * Math.cos(u * Math.PI) * 74; }); return 660; },
    mover: function (d) { var n = d > 40000 ? 3 : 2, i, s = A.pick([-1, 1]); for (i = 0; i < n; i++) add({ t: 'm', d: d + i * 240, off: s * (i % 2 ? -1 : 1) * 230, vx: -s * (i % 2 ? -1 : 1) * A.rand(80, 120), ph: A.rand(0, 6) }); return 420 + n * 200; },
    pads: function (d) { var c = A.rand(-70, 70); add({ t: 'p', d: d, off: c }); add({ t: 'p', d: d + 520, off: -c }); coinsLine(d + 90, 6, function (u) { return c - 2 * c * u; }); return 900; },
    truck: function (d) { var s = A.pick([-1, 1]); add({ t: 'o', d: d + 700, off: s * 66, v: -260 }); coinsLine(d, 6, function () { return -s * 66; }); return 560; }
  };
  function fill() {
    if(tour){rallyFill();return;}
    while (nextD < dist + AHEAD) {
      var km = nextD / 1000, z = Math.floor(nextD / ZLEN) % 5, bag = ['one', 'one', 'gate', 'pads', 'rivals', 'rivals'], p;
      if (nextD % ZLEN < 700) { nextD += 700 - nextD % ZLEN; continue; } // 문 앞뒤는 비움
      if (km > 4) bag.push('ramp', 'slalom', 'rivals'); if (km > 8) bag.push('mover', 'oil', 'ramp'); if (km > 20) bag.push('slalom', 'mover'); if (z === 2) bag.push('mover', 'mover'); if (km > 44) bag.push('truck', 'truck'); if (z === 3) bag.push('truck'); if (z === 4) bag.push('oil');
      do p = A.pick(bag); while (p === lastPat && p !== 'rivals'); lastPat = p;
      nextD += PAT[p](nextD) + Math.max(90, base(nextD) * A.rand(0.16, 0.34));
      if (nextD > canD) { add({ t: 'f', d: nextD - 60, off: A.rand(-E, E) }); canD = nextD + base(nextD) * (5.4 + Math.min(2.4, nextD / 50000)); nextD += 120; }
    }
  }

  function boost() { boostT = BOOST_T; gauge = 0; ev.push({ t: 'boost' }); fx.shake(8, 0.3); if (!G3.on) fx.flashIt('#fff0c0', 0.35); A.sfx('power'); A.sfx('whoosh', 0.7); A.vibrate(40); S.banner('부스터!', '부딪혀도 모두 날려 버려요'); A.music.intensity(2); }
  function addGauge(n) { if (boostT > 0 || dyingT > 0) return; gauge = Math.min(100, gauge + n); if (gauge >= 100) boost(); }
  // 떠오르는 글자: 거의 동시에 뜨면 위로 벌려 겹치지 않게
  var sayT = -9, sayN = 0;
  function say(txt, col, size) { if (clock - sayT < 0.75) sayN = (sayN + 1) % 5; else sayN = 0; sayT = clock; fx.text(W / 2, PY - 110 - sayN * 36, txt, col, size || 22); }
  function gain(n, txt, col) { score += n; say(txt + ' +' + n, col || '#ffffff', 22); }
  function blast(o, pts) { o.gone = true; smashN++; ev.push({ t: 'blast', k: o.t, v: o.k, c: o.c, off: o.off, d: o.d, dir: o.off < relX() ? -1 : 1 }); A.sfx('boom', A.rand(1, 1.25), pan(o.off)); A.vibrate(40); fx.shake(8, 0.2); puff(PXx(), PY - 20, '#ffb25c', 26, 420, 0.6, 4); if (pts) gain(pts, '박살', '#ffd166'); }
  function hurt(o, f, slow, txt) {
    chain = 0; invT = 1.1; fuel -= f; speed *= slow; ev.push({ t: 'hit', k: o.t, v: o.k, c: o.c, off: o.off, d: o.d, dir: o.off < relX() ? -1 : 1 }); fx.shake(13, 0.35); if (!G3.on) fx.flashIt('#ff5a3c', 0.25); puff(PXx(), PY - 20, '#ff8a4c', 24, 340, 0.5, 3.5);
    A.sfx('hurt'); A.sfx('boom', 0.8); A.vibrate(120); say(txt || '연료 -' + f, '#ffb3a6', 22);
  }
  function PXx() { return S.land ? S.W / 2 : W / 2; }

  function update(dt) {
    fx.update(dt); clock += dt;
    var i, o;
    if (dyingT > 0) {
      dyingT -= dt; speed *= Math.exp(-1.9 * dt); dist += speed * dt; car.x += (cx(dist) - cx(dist - speed * dt)) * 0.9; car.vx *= Math.exp(-4 * dt); fill(); if(dyingT<=0&&tour){endTour(false,'연료 소진');return;} if (dyingT <= 0) S.gameOver(Math.floor(score), [['거리', (dist / 1000).toFixed(1) + 'km'], ['추월', passN + '대'], ['최고 대비', vsBest(score)]]);
      return;
    }
    if (invT > 0) invT -= dt; if (spinT > 0) spinT -= dt; if (padT > 0) padT -= dt; if (passT > 0) { passT -= dt; if (passT <= 0) chain = 0; }
    if (boostT > 0) { boostT -= dt; if (boostT <= 0) { invT = Math.max(invT, 0.7); A.music.intensity(null); ev.push({ t: 'boostEnd' }); } }
    if (airT > 0) { airT -= dt; airH = Math.sin((1 - Math.max(0, airT) / AIR_T) * Math.PI); if (airT <= 0) { airH = 0; invT = Math.max(invT, 0.3); ev.push({ t: 'land' }); A.sfx('land'); fx.shake(8, 0.22); A.vibrate(40); } }
    // 조종: 길이 휘는 만큼은 차가 반쯤 따라가 주고, 나머지는 직접
    var kx = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0), z = Math.floor(dist / ZLEN) % 5, grip = z === 4 ? 6 : 10, step = speed * dt, sl = cx(dist + step) - cx(dist), want;
    if (!tour && tut && (kx || (drag && Math.abs(drag.tx - relX()) > 15))) { tutT += dt; if (tutT > 0.7) { tut = false; A.set('neowa_racer_tut', '1'); } }
    if (drag) want = A.clamp((drag.tx - relX()) * 11, -720, 720); else want = kx * (390 + speed * 0.14);
    if (spinT > 0) want *= 0.25; if (airT > 0) want *= 0.6;
    car.vx += (want - car.vx) * Math.min(1, dt * (drag ? 16 : grip));
    car.x += car.vx * dt + sl * (drag ? 1 : 0.62); dist += step;
    var rel = relX(), lim = RW / 2 + 74; if (Math.abs(rel) > lim) { car.x = cx(dist) + (rel > 0 ? lim : -lim); rel = relX(); if (Math.abs(car.vx) > 200) A.sfx('wall'); car.vx = 0; }
    var on = Math.abs(rel) < RW / 2 + 4 || airT > 0, b = base(dist);
    var target = b * (boostT > 0 ? 1.55 : padT > 0 ? 1.3 : 1) * (on || boostT > 0 ? 1 : 0.55);
    speed += (target - speed) * Math.min(1, dt * (boostT > 0 || padT > 0 ? 4 : 1.8)); maxSp = Math.max(maxSp, speed);
    fuel -= dt * (on ? 3.1 : 6.5) * (boostT > 0 ? 0.4 : 1) * (1 + dist / 70000);
    // 드리프트: 옆으로 세게 미끄러지며 돌면 점수와 부스터
    var side = Math.abs(car.vx - (drag ? 0 : -sl / Math.max(dt, 0.001) * 0.38)) + Math.abs(sl) / Math.max(dt, 0.001) * 0.5;
    if (on && airT <= 0 && spinT <= 0 && side > 480) { driftQ = 0.22; if (!drifting) { drifting = true; A.sfx('slide', 0.7, pan(rel)); } driftP += dt * side * 0.22; addGauge(dt * 15); }
    else if (drifting) { driftQ -= dt; if (driftQ <= 0) { drifting = false; var dp = Math.round(driftP / 10) * 10; if (dp >= 40) { gain(dp, dp >= 200 ? '멋진 드리프트' : '드리프트', '#fff0b8', 150); A.sfx('ding', 1 + Math.min(0.6, dp / 500)); } driftP = 0; } }
    if (dist >= (zone + 1) * ZLEN) { zone++; var zn = ZN[zone % 5]; score += 500; fuel = Math.min(100, fuel + 35); S.banner(zn[0], '코스 통과 +500 · 연료 +35'); A.sfx('level'); ev.push({ t: 'zone' }); }
    fill();

    for (i = obs.length - 1; i >= 0; i--) {
      o = obs[i]; if (o.gone || o.d < dist - 500) { obs.splice(i, 1); continue; }
      var y = o.d - dist, near = y < 1500;
      if (o.t === 'r' && near) { // 경쟁 차: 앞에서 달리며 장애물을 피하고, 부딪히면 밀려남
        o.d += o.v * dt; o.ph += dt; o.vx *= Math.exp(-3 * dt); o.off += (o.vx + Math.cos(o.ph * 1.3) * 22) * dt;
        if (o.out) { o.off += o.vx * dt; if (Math.abs(o.off) > RW / 2 + 46) { blast(o, 200); continue; } }
        else { for (var j = 0; j < obs.length; j++) { var q = obs[j]; if (q.t === 'w' && q.d > o.d && q.d - o.d < 260 && Math.abs(q.off - o.off) < 58) { o.off += (o.off > q.off ? 1 : -1) * 150 * dt; break; } } o.off = A.clamp(o.off, -E, E); }
        if (!o.pass && y < -46) { o.pass = true; passN++; chain = Math.min(5, chain + 1); passT = 5; gain(60 * chain, chain > 1 ? '추월 ×' + chain : '추월', '#ffffff', 130); addGauge(10); A.sfx('coin', 1.1 + chain * 0.08); ev.push({ t: 'pass', dir: o.off < rel ? -1 : 1 }); }
      } else if (o.t === 'o' && near) o.d += o.v * dt;
      else if (o.t === 'm' && y < 760) { o.on = 1; o.ph += dt; o.off += o.vx * dt; }
      if (o.t === 'c') o.ph += dt * 5;
      if (y > 90 || y < -110) { // 스쳐 지나감
        if (y < -110 && !o.near && (o.t === 'w' || o.t === 'o' || o.t === 'm')) { o.near = true; } continue;
      }
      var dx = Math.abs(o.off - rel), up = airH > 0.2;
      if (o.t === 'c') { if (dx < 42 && Math.abs(y) < 52 && (o.h > 0 ? airH > 0.12 : !up)) { o.gone = true; coinN++; score += 20; addGauge(1.6); ev.push({ t: 'coin', off: o.off, h: o.h }); puff(PXx(), PY - 20, '#ffd166', 6, 150, 0.3, 2.5); A.sfx('coin', 1 + (coinN % 10) * 0.04, pan(o.off)); } continue; }
      if (o.t === 'f') { if (dx < 50 && Math.abs(y) < 56) { o.gone = true; fuel = Math.min(100, fuel + 24); score += 100; ev.push({ t: 'fuel', off: o.off }); puff(PXx(), PY - 20, '#7be08f', 14, 220, 0.4, 3); say('연료 +24', '#b8f2c4', 22); A.sfx('power'); } continue; }
      if (up) { if ((o.t === 'w' || o.t === 'r' || o.t === 'o' || o.t === 'm') && dx < 44 && Math.abs(y) < 50 && !o.over) { o.over = true; gain(80, '뛰어넘기', '#ffffff'); A.sfx('tick', 1.4); } continue; }
      if (o.t === 'p') { if (dx < 46 && Math.abs(y) < 40 && !o.used) { o.used = true; if(tour)pads++; padT = 1.3; score += 50; ev.push({ t: 'pad' }); A.sfx('charge', 1.2); A.sfx('whoosh'); } continue; }
      if (o.t === 'j') { if (dx < 48 && y < 26 && y > -40 && airT <= 0) { airT = AIR_T; airH = 0.01; score += 50; ev.push({ t: 'fly' }); A.sfx('jump', 0.8); A.sfx('whoosh', 0.9); say('점프!', '#ffffff', 26); } continue; }
      if (o.t === 'l') { if (dx < 40 && Math.abs(y) < 34 && !o.used && boostT <= 0) { o.used = true; spinT = 0.85; ev.push({ t: 'slip' }); A.sfx('slide', 0.6); say(z === 4 ? '빙판!' : '미끄덩!', '#ffffff', 22); A.vibrate(40); } continue; }
      if (o.t === 'b') { if (dx < 38 && Math.abs(y) < 44) { o.gone = true; ev.push({ t: 'cone', off: o.off, d: o.d, dir: o.off < rel ? -1 : 1 }); A.sfx('hit', 1.2, pan(o.off)); if (boostT <= 0) { speed *= 0.9; fuel -= 1.5; } else score += 30; } continue; }
      var big = o.t === 'o', hx = big ? 52 : 46, hy = big ? 96 : o.t === 'r' ? 80 : 50; if (o.out || dx > hx || Math.abs(y) > hy) continue;
      if (boostT > 0) { blast(o, 150); continue; }
      if (o.t === 'r') {
        if (dx > 20 && y > -70 && y < 62) { // 옆에서 밀기: 길 밖으로 나가면 박살
          var dir = o.off > rel ? 1 : -1; o.vx = dir * Math.max(210, Math.abs(car.vx) * 0.9); o.off = rel + dir * 47; car.vx = -dir * 130; ev.push({ t: 'bump', dir: dir }); A.sfx('steel', 1.1); A.vibrate(25); fx.shake(5, 0.14); o.pushed = (o.pushed || 0) + 1; if (Math.abs(o.off) > RW / 2 - 46 || o.pushed > 2) { o.out = 1; o.vx = dir * 330; }
        } else if (y > 0 && invT <= 0) { speed = Math.min(speed, o.v * 0.8); o.v *= 1.12; o.d += 24; hurt(o, 6, 0.9, '쿵! 연료 -6'); }
        continue;
      }
      if (invT > 0) { if (o.t !== 'o') { ev.push({ t: 'blast', k: o.t, v: o.k, c: o.c, off: o.off, d: o.d, dir: o.off < rel ? -1 : 1 }); o.gone = true; } continue; }
      o.gone = o.t !== 'o'; hurt(o, big ? 24 : 14, 0.35);
    }
    score += speed * dt / 30;
    var fl = Math.floor(fuel / 6); if (fuel < 24 && fl !== lowF && fuel > 0) { lowF = fl; A.sfx('warn'); say('연료 부족!', '#ffb3a6', 20); } if (fuel > 30) lowF = 99;
    var low = fuel < 24; if (low !== lowMood) { lowMood = low; A.music.mood(low ? 'danger' : null); }
    if (fuel <= 0) { fuel = 0; dyingT = 1.7; boostT = 0; drifting = false; A.music.mood(null); A.music.intensity(null); lowMood = false; A.sfx('drop'); ev.push({ t: 'empty' }); say('연료가 떨어졌어요', '#ffffff', 26); }
    hud(); if(tour&&dyingT<=0)checkpoint(dt);
  }

  /* ---------- 2D 그림(3D를 못 쓰는 기기) ---------- */
  var COL = ['#d8433a', '#3f7fc4', '#4f9a68', '#f2efe8', '#8a5fb0', '#2f3a48'], GND = ['#7fb867', '#e6cf9c', '#c9744a', '#4a525e', '#e8eef5'], ROAD = ['#6a6e74', '#73757a', '#7c6659', '#3f4651', '#7f8894'], EDGE = ['#d8433a', '#2f8fb8', '#e0a050', '#f0b63c', '#4a7fb8'];
  function car2(col, big, me) {
    return A.sprite('rcc' + col + (big ? 'b' : '') + (me ? 'm' : ''), 84, big ? 200 : 132, function (x, w, h) {
      x.translate(42, h / 2); var L = big ? 170 : 92, b = big ? 28 : 23; x.fillStyle = 'rgba(0,0,0,.25)'; A.rr(x, -b + 4, -L / 2 + 7, b * 2, L, 12); x.fill(); x.fillStyle = '#23272d'; [[-b - 3, -L / 2 + 10], [b - 4, -L / 2 + 10], [-b - 3, L / 2 - 30], [b - 4, L / 2 - 30]].forEach(function (p) { x.fillRect(p[0], p[1], 7, 20); });
      x.fillStyle = col; A.rr(x, -b, -L / 2, b * 2, L, 12); x.fill(); if (big) { x.fillStyle = '#f4f1ea'; A.rr(x, -b, -L / 2 + 40, b * 2, L - 40, 5); x.fill(); x.fillStyle = '#26313d'; x.fillRect(-b + 5, -L / 2 + 12, b * 2 - 10, 13); }
      else { x.fillStyle = '#26313d'; A.rr(x, -b + 5, -24, b * 2 - 10, 52, 9); x.fill(); x.fillStyle = col; A.rr(x, -b + 7, -7, b * 2 - 14, 24, 6); x.fill(); }
      if (me) { x.fillStyle = 'rgba(255,255,255,.9)'; x.fillRect(-5, -L / 2 + 4, 10, L - 8); x.fillStyle = col; x.beginPath(); x.arc(0, 4, 9, 0, 7); x.fill(); }
      x.fillStyle = '#fff3c4'; x.fillRect(-b + 4, -L / 2 + 1, 10, 4); x.fillRect(b - 14, -L / 2 + 1, 10, 4);
    });
  }
  function hash(i) { var s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  function draw2D(c) {
    var o = fx.offset(), t = S.time, idle = S.state === 'ready', D = idle ? t * 300 : dist, z = Math.floor(D / ZLEN) % 5, camX = cx(D) + (idle ? 0 : relX() * 0.6) - W / 2, y, i;
    c.save(); c.translate(o[0], o[1]); c.fillStyle = GND[z]; c.fillRect(-20, -20, W + 40, H + 40);
    function X(d, off) { return cx(d) + off - camX; } function Y(d) { return PY - (d - D); }
    for (i = -2; i < 9; i++) { var id = Math.floor(D / 150) + i, dd = id * 150; for (var s = -1; s < 2; s += 2) { var r = 18 + hash(id * 3 + s) * 20, xx = X(dd, s * (RW / 2 + 90 + hash(id * 5 + s) * 90)); c.fillStyle = 'rgba(0,0,0,.14)'; c.beginPath(); c.arc(xx + 7, Y(dd) + 9, r, 0, 7); c.fill(); c.fillStyle = ['#f0a8bd', '#4f9a68', '#a8552f', '#6a7688', '#ffffff'][z]; c.beginPath(); c.arc(xx, Y(dd), r, 0, 7); c.fill(); } }
    for (var ps = 0; ps < 2; ps++) for (y = -10; y < H + 10; y += 10) { var d = D + PY - y, x = X(d, 0); // 가장자리 먼저, 길은 그 위에 (이음새가 보이지 않게)
      if (!ps) { c.fillStyle = Math.floor(d / 60) % 2 ? EDGE[z] : '#f6f3ea'; c.fillRect(x - RW / 2 - 12, y, RW + 24, 11); }
      else { c.fillStyle = ROAD[z]; c.fillRect(x - RW / 2, y, RW, 11); if (Math.floor(d / 50) % 2) { c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(x - 3, y, 6, 10); } }
    }
    (idle ? [] : obs || []).slice().sort(function (a, b) { return b.d - a.d; }).forEach(function (q) {
      var yy = Y(q.d), xx = X(q.d, q.off); if (yy < -120 || yy > H + 120) return;
      if (q.t === 'c') { var w = Math.abs(Math.cos(q.ph)) * 9 + 3, k = 1 + q.h * 0.4; c.fillStyle = '#b87a10'; c.beginPath(); c.ellipse(xx, yy, w * k, 12 * k, 0, 0, 7); c.fill(); c.fillStyle = '#ffd34d'; c.beginPath(); c.ellipse(xx, yy, w * 0.75 * k, 9 * k, 0, 0, 7); c.fill(); }
      else if (q.t === 'f') { c.fillStyle = '#2f9a56'; A.rr(c, xx - 19, yy - 23, 38, 46, 7); c.fill(); c.fillStyle = '#fff'; c.font = '800 14px "Pretendard Variable",system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('연료', xx, yy + 2); c.fillStyle = '#1f6b3b'; c.fillRect(xx + 4, yy - 30, 10, 8); }
      else if (q.t === 'r') A.draw(c, car2(COL[q.c]), xx, yy, 1, q.out ? q.vx * 0.003 : 0);
      else if (q.t === 'o') A.draw(c, car2('#c23a30', true), xx, yy, 1, Math.PI);
      else if (q.t === 'b') { c.fillStyle = '#ff7a2e'; c.beginPath(); c.arc(xx, yy, 13, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(xx, yy, 8, 0, 7); c.fill(); c.fillStyle = '#ff7a2e'; c.beginPath(); c.arc(xx, yy, 4, 0, 7); c.fill(); }
      else if (q.t === 'w') { c.fillStyle = 'rgba(0,0,0,.2)'; A.rr(c, xx - 26, yy - 20, 60, 50, 10); c.fill(); c.fillStyle = ['#e0b84c', '#b9824c', '#8c4a30', '#e07a2e', '#ffffff'][z]; A.rr(c, xx - 30, yy - 26, 60, 50, 12); c.fill(); c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(xx - 30, yy - 6, 60, 6); }
      else if (q.t === 'm') { c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.arc(xx + 5, yy + 6, 24, 0, 7); c.fill(); c.fillStyle = ['#fffaf0', '#f07a5a', '#8c4a30', '#f0b63c', '#ffffff'][z]; c.beginPath(); c.arc(xx, yy, 24, 0, 7); c.fill(); if (z === 0) { c.fillStyle = '#3a3436'; c.beginPath(); c.arc(xx + (q.vx > 0 ? 24 : -24), yy, 9, 0, 7); c.fill(); } }
      else if (q.t === 'l') { c.fillStyle = z === 4 ? 'rgba(170,215,245,.9)' : 'rgba(24,26,34,.75)'; c.beginPath(); c.ellipse(xx, yy, 44, 30, 0.2, 0, 7); c.fill(); }
      else if (q.t === 'p') { c.fillStyle = '#ffb02e'; A.rr(c, xx - 38, yy - 36, 76, 72, 10); c.fill(); c.fillStyle = '#fff'; for (var k2 = 0; k2 < 2; k2++) { c.beginPath(); c.moveTo(xx - 22, yy + 24 - k2 * 30); c.lineTo(xx, yy + 2 - k2 * 30); c.lineTo(xx + 22, yy + 24 - k2 * 30); c.lineTo(xx, yy + 14 - k2 * 30); c.fill(); } }
      else if (q.t === 'j') { c.fillStyle = '#3f7fc4'; A.rr(c, xx - 46, yy - 40, 92, 80, 8); c.fill(); c.fillStyle = '#ffd34d'; for (var m = 0; m < 3; m++) c.fillRect(xx - 38, yy + 22 - m * 26, 76, 9); }
    });
    var px = (idle ? cx(D) : car.x) - camX, sc = 1 + airH * 0.4, yaw = idle ? 0 : car.yaw2 || 0; if (!idle) { car.yaw2 = A.lerp(yaw, spinT > 0 ? Math.sin((0.85 - spinT) * 7.4) * 1.6 : A.clamp(car.vx * 0.0011 + (cx(D + 40) - cx(D - 40)) * 0.008, -0.8, 0.8), 0.25); }
    if (airH > 0) { c.fillStyle = 'rgba(0,0,0,.2)'; A.rr(c, px - 18, PY - 30 + airH * 60, 40, 80, 12); c.fill(); }
    if (boostT > 0 || padT > 0) { c.fillStyle = '#ffb02e'; c.beginPath(); c.moveTo(px - 13, PY + 42); c.lineTo(px, PY + 92 + Math.sin(t * 40) * 14); c.lineTo(px + 13, PY + 42); c.fill(); }
    if (!(invT > 0 && boostT <= 0 && airT <= 0 && Math.floor(t * 14) % 2) || dyingT > 0) A.draw(c, car2('#ffb52e', false, true), px, PY - airH * 40, sc, yaw);
    fx.draw(c); c.restore(); fx.drawFlash(c, W, H);
  }
  var shade = null;
  function over(c) {
    if (S.state !== 'playing' && S.state !== 'paused') return;
    if (!S.land) { if (!shade) { shade = c.createLinearGradient(0, 0, 0, 120); shade.addColorStop(0, 'rgba(18,28,48,.5)'); shade.addColorStop(1, 'rgba(18,28,48,0)'); } c.fillStyle = shade; c.fillRect(0, 0, S.W, 120); }
    if (!tour && tut && S.state === 'playing' && !(dyingT > 0)) { var m = document.body.classList.contains('touch') ? '좌우로 끌어 운전 · 초록 연료통을 먹어요' : '← → 로 운전 · 초록 연료통을 먹어요'; c.save(); c.font = '700 19px "Pretendard Variable",system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; var w = c.measureText(m).width + 40; c.fillStyle = 'rgba(28,34,48,.86)'; A.rr(c, S.W / 2 - w / 2, S.H * 0.26 - 23, w, 46, 23); c.fill(); c.fillStyle = '#fff'; c.fillText(m, S.W / 2, S.H * 0.26 + 1); c.restore(); }
  }
  function render(c) {
    if (A.G3D && A.G3D.wide) A.G3D.wide(S, G3.on, 760);
    if (!G3.draw(c, fx)) { draw2D(c); ev.length = 0; }
    over(c);
  }

  /* ---------- 점수판 ---------- */
  var last = '', hA = document.getElementById('hA'), hB = document.getElementById('hB'), hC = document.getElementById('hC'), hM = document.getElementById('hMult');
  function hud() {
    var hot = boostT > 0, bar = Math.round(hot ? boostT / BOOST_T * 100 : gauge), f = Math.ceil(fuel), k = Math.floor(score) + '|' + f + '|' + Math.floor(dist / 100) + '|' + bar + '|' + chain + '|' + passN; if (k === last) return; last = k;
    hA.textContent = A.fmt(Math.floor(score)); hB.textContent = passN; hC.textContent = (dist / 1000).toFixed(1); if (hM) hM.textContent = chain > 1 ? '추월 ×' + chain : '';
    gB.lastChild.firstChild.style.width = bar + '%'; gF.lastChild.firstChild.style.width = Math.max(0, f) + '%'; gB.className = 'rc-r bs' + (hot ? ' hot' : ''); gF.className = 'rc-r' + (f < 24 ? ' low' : '');
  }

  /* ---------- 조작: 끌기·마우스·키 ---------- */
  var stage = document.getElementById('stage');
  function mouseX(e) { return A.clamp((S.toLocal(e).x - S.W / 2) * 1.1, -RW / 2 - 40, RW / 2 + 40); }
  stage.addEventListener('pointerdown', function (e) { if (S.state !== 'playing') return; var p = S.toLocal(e), r = relX(); drag = e.pointerType === 'mouse' ? { m: true, tx: mouseX(e) } : { id: e.pointerId, sx: p.x, cx: r, tx: r }; try { stage.setPointerCapture(e.pointerId); } catch (er) {} });
  stage.addEventListener('pointermove', function (e) {
    if (S.state !== 'playing') return; if (e.pointerType === 'mouse') { if (!drag) drag = { m: true }; drag.tx = mouseX(e); return; }
    if (drag && drag.id === e.pointerId) { var x = S.toLocal(e).x, lim = RW / 2 + 60; drag.tx = drag.cx + (x - drag.sx) * 1.35; if (Math.abs(drag.tx) > lim) { drag.tx = drag.tx > 0 ? lim : -lim; drag.cx = drag.tx; drag.sx = x; } }
  });
  stage.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') drag = null; });
  stage.addEventListener('pointercancel', function () { drag = null; });
  stage.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') drag = null; });
  function kn(e) { return e.key.length === 1 ? e.key.toLowerCase() : e.key; }
  var S = new A.Shell({ id: 'racer', W: W, H: H, bloom: 0, reset: reset, update: update, idle: function (dt) { fx.update(dt); }, render: render,
    keydown: function (e) { if (/^(Arrow(Left|Right)|[adAD])$/.test(e.key)) drag = null; keys[kn(e)] = true; }, keyup: function (e) { keys[kn(e)] = false; } });
  menu();
  boot3D();
})();
