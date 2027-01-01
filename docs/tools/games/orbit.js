(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960, HOME = 690; // HOME 지금 행성이 놓이는 화면 높이
  var fx = new A.FX(), ev = [];
  // 3D 그래픽(assets/arcade/3d/orbit.js). 못 쓰는 기기에서는 아래 2D 그림 그대로
  var G3 = { draw: function () { return false; }, on: false };
  // 밝은 배경에서도 가운데 큰 글자가 잘 보이게
  (function () { var s = document.createElement('style'); s.textContent = '.g-banner b{color:#fff;text-shadow:0 3px 0 rgba(24,28,40,.45),0 0 16px rgba(24,28,40,.6)}.g-banner span{color:#fff;letter-spacing:1px;font-size:14px;font-weight:700;text-shadow:0 1px 5px rgba(24,28,40,.95)}' +
    '.ob-g{position:absolute;left:14px;right:14px;bottom:16px;pointer-events:none;z-index:3;max-width:420px;margin:0 auto;opacity:0;transition:opacity .2s;display:flex;align-items:center;gap:9px;padding:7px 13px;border-radius:999px;background:rgba(30,34,60,.6)}body[data-state="playing"] .ob-g,body[data-state="paused"] .ob-g{opacity:1}.ob-g span{font-size:12px;font-weight:800;color:#fff;white-space:nowrap}.ob-g i{flex:1;height:9px;border-radius:9px;background:rgba(255,255,255,.22);overflow:hidden;display:block}.ob-g b{display:block;height:100%;width:0;border-radius:9px;background:linear-gradient(90deg,#ffd14a,#ff8a5c);transition:width .15s}.ob-g.hot{background:rgba(206,92,40,.85)}.ob-g em{font-style:normal;font-size:12px;font-weight:800;color:#bfe3ff;opacity:.3}.ob-g em.on{opacity:1}'; document.head.appendChild(s); })();
  function put(src, ok) { var s = document.createElement('script'); s.src = '../assets/arcade/' + src; s.onload = ok; document.head.appendChild(s); }
  function boot3D() { put('g3d.js?v=2', function () { put('3d/realkit.js?v=3', function () { G3 = A.G3D.boot('orbit', state, { ver: 2 }); }); }); }
  function state() { return { planets: planets, ship: ship, stars: stars, items: items, comets: comets, holes: holes, cam: cam, dying: dyingT, path: aim, rush: rushT > 0, back: backT > 0, shield: shield, hops: hops, zone: zone, ready: gauge >= STAR_N, ev: ev, state: S.state }; }

  var planets = [], ship = null, stars = [], items = [], comets = [], holes = [], cam = 0, score = 0, hops = 0, starN = 0, gauge = 0, shield = 0, combo = 0, best = 0, dyingT = 0, flyT = 0, nextY = 0, made = 0, zone = 0, aim = null, rushT = 0, rushP = null, backT = 0, clock = 0, skipN = 0;
  var STAR_N = 8, ZN = [['새벽 하늘', '선이 노랗게 바뀔 때 누르세요'], ['구름 바다', '한 행성에 오래 있으면 부서져요'], ['푸른 별밭', '떠다니는 바위를 피해요'], ['노을 은하', '검은 구멍은 길을 휘게 해요'], ['깊은 별바다', '끝까지 가 봐요']], ZL = 12;
  var tut = A.get('neowa_orbit_tut', '') !== '1';
  function pan(x) { return A.clamp(x / W * 2 - 1, -1, 1); }
  function puff(x, y, c, n, s, l, r) { if (!G3.on) fx.burst(x, y, c, n, s, l, r); }
  function orbitR(p) { return p.r + 28; }
  function mult() { return 1 + Math.min(4, Math.floor(combo / 3)); }
  function flySpd() { return 640 + Math.min(260, hops * 5); }

  function addPlanet(y) {
    var n = made++, lv = Math.min(1, n / 50), first = n === 0, prev = planets[planets.length - 1];
    var r = first ? 50 : A.rand(42 - lv * 12, 56 - lv * 14), x = first ? W / 2 : A.rand(r + 56, W - r - 56); if (prev && Math.abs(prev.x - x) < 60 && Math.random() < 0.7) x = A.clamp(W - x, r + 56, W - r - 56);
    var kind = (Math.floor(n / ZL) * 2 + A.irand(0, 3)) % 8, p = { n: n, x: x, y: y, r: r, k: first ? 0 : kind, spin: (Math.random() < 0.5 ? -1 : 1) * A.rand(1.7, 2.2 + lv * 1.2), rocks: [], mv: 0, a0: A.rand(0, 6), life: 1, laps: n < 5 ? 0 : A.lerp(3.4, 2.1, lv), hit: 0 };
    if(expOn){chartBody(p);return;}
    if (n > 7 && Math.random() < 0.18 + lv * 0.32) { var c = A.irand(2, 3 + Math.floor(lv * 2)); for (var k = 0; k < c; k++) p.rocks.push({ a: k / c * 6.2832, d: r + 76, v: A.irand(0, 2) }); p.rs = (Math.random() < 0.5 ? -1 : 1) * A.rand(0.7, 1.3); }
    else if (n > 11 && Math.random() < 0.12 + 0.3 * lv) p.mv = A.rand(40, 90) * (Math.random() < 0.5 ? -1 : 1);
    planets.push(p);
    if (prev) { // 두 행성 사이: 별 세 개 줄, 가끔 구명 풍선, 혜성, 검은 구멍
      var q = Math.random(); if (q < 0.72) for (var i = 0; i < 3; i++) { var u = 0.36 + i * 0.14; stars.push({ x: A.lerp(prev.x, x, u) + Math.sin(u * 3.14) * A.rand(-10, 10), y: A.lerp(prev.y, y, u) }); }
      if (n > 4 && Math.random() < 0.09) items.push({ x: A.rand(70, W - 70), y: A.lerp(prev.y, y, 0.5) });
      if (n > 15 && Math.random() < 0.10 + lv * 0.16) comets.push({ y: A.lerp(prev.y, y, 0.5), d: Math.random() < 0.5 ? 1 : -1, t: A.rand(0, 3), per: A.rand(3.4, 4.6), x: -200 });
      else if (n > 22 && !p.rocks.length && Math.random() < 0.10 + lv * 0.12) { var hx = x < W / 2 ? W - 74 : 74; holes.push({ x: hx, y: A.lerp(prev.y, y, 0.5) }); }
    }
  }
  function grow(y) { if(expOn){while(made<=ROUTES[leg][1]){nextY-=222+(made%3)*17+leg*3;addPlanet(nextY);}return;} while (nextY > y - 2700) { nextY -= A.rand(236, 300 + Math.min(70, made * 1.5)); addPlanet(nextY); } }

  // 거리가 아닌 매 발사 결정을 시험하는 여섯 항로. 행성 번호는 항로 안에서만 쓰인다.
  // [항로 이름, 행성 수, 출발 연료, 보급 행성, 배치(너비 비율), 자전 속도]
  var ROUTES=[
    ['새벽 우체국',5,5,[2],[.50,.32,.65,.35,.58,.42],1.30],
    ['쌍둥이 나루',6,5,[3],[.50,.28,.65,.36,.66,.40,.58],1.45],
    ['호박빛 우회로',7,5,[2,5],[.50,.73,.32,.68,.31,.42,.70,.37],1.55],
    ['긴꼬리 여울',8,5,[3,6],[.50,.33,.70,.46,.30,.72,.48,.68,.34],1.62],
    ['푸른 이중성',9,5,[2,5,8],[.50,.72,.34,.52,.68,.32,.64,.43,.69,.37],1.72],
    ['자정 등대',10,5,[3,6,9],[.50,.32,.68,.45,.72,.30,.53,.69,.31,.65,.50],1.82]
  ], fuel=0, depots=0;
  function routeHint(i){var r=ROUTES[i];return '연료 '+r[2]+'칸으로 '+r[1]+'번 등대까지. 파란 보급소에 착륙하면 +2, 멀리 건너뛰면 한 번의 연료로 전진해요.';}
  function chartBody(p){
    var r=ROUTES[leg],n=p.n;p.x=W*r[4][n];p.r=n===0?52:n===r[1]?55:Math.max(32,49-leg*2-(n%3)*2);
    p.k=(n+leg)%8;p.spin=(n%2===0?1:-1)*(r[5]+(n%3)*.10);
    p.laps=n&&leg>=3?3.5-.22*(leg-3):0;p.mv=0;p.rocks=[];
    p.terminal=n===r[1];p.depot=r[3].indexOf(n)>=0;p.taken=false;
    if((leg===4||leg===5)&&n%3===1)p.mv=leg===4?18:-25;
    planets.push(p);
  }
  function chartMarkers(c) {
    if(!expOn || !ship || (S.state!=='playing'&&S.state!=='paused'))return;
    c.save();c.font='800 18px system-ui';c.textAlign='center';c.textBaseline='middle';
    for(var i=0;i<planets.length;i++){var p=planets[i];if(p.dead || (!p.terminal&&!p.depot))continue;
      var pos=G3.on&&fx.map?fx.map(p.x,p.y):[p.x,p.y+cam];if(!pos||pos[1]<-25||pos[1]>S.H+30)continue;
      var label=p.terminal?'◆ 등대':p.taken?'보급 완료':'＋2 보급';var w=c.measureText(label).width+16;
      c.fillStyle=p.terminal?'#633d1b':p.taken?'#243a47':'#143e5c';A.rr(c,pos[0]-w/2,pos[1]-14,w,28,10);c.fill();c.fillStyle=p.terminal?'#ffe0a1':'#c2f1ff';c.fillText(label,pos[0],pos[1]+1);}
    c.restore();
  }

  var expOn = false, selected = 0, leg = 0, bookKey = 'neowa_orbit_expedition_v1', retry, selector, brief, regularText, expPlayKey;
  function readChart() {
    var rows; try { rows = JSON.parse(A.get(bookKey, '[]')); } catch (_) { rows = []; }
    if (!Array.isArray(rows)) return [];
    var out = []; for (var i=0; i<ROUTES.length && i<rows.length; i++) {
      if (typeof rows[i] !== 'number' || !Number.isInteger(rows[i]) || rows[i]<0 || rows[i]>ROUTES[i][2]+2*ROUTES[i][3].length-1) break;
      out.push(Math.floor(rows[i]));
    } return out;
  }
  function remember(mark) {
    var rows=readChart(); if(leg>rows.length) return;
    if(leg===rows.length || mark>rows[leg]){ rows[leg]=mark; A.set(bookKey, JSON.stringify(rows)); }
  }
  function setupRoutes(){
    // 누르고 있던 키의 자동 반복으로 결과 창이 저절로 넘어가지 않게 한다.
    window.addEventListener('keydown', function(e){
      if(expOn && e.repeat && (S.state==='over'||S.state==='paused') && /^( |Enter|r|R|p|P|Escape)$/.test(e.key)){
        e.preventDefault(); e.stopImmediatePropagation(); return;
      }
      if(expOn && S.state==='ready' && e.target && (e.target===selector || (e.target.closest && e.target.closest('.ov-mode'))))e.stopImmediatePropagation();
      if(expOn && S.state==='over' && e.key===' ' && e.target && e.target.closest && e.target.closest('button.exp-return'))e.stopImmediatePropagation();
    },true);
    var start=document.getElementById('ovStart'), buttons=start.querySelectorAll('[data-mode]'), normalKey=S.playsKey;
    brief=start.querySelector('.ov-desc'); regularText=brief.textContent;
    retry=document.querySelector('#ovOver [data-act="restart"]');
    var label=document.createElement('label'); label.className='exp-route'; label.setAttribute('data-nostart','');label.textContent='출발지 ';
    selector=document.createElement('select');selector.setAttribute('aria-label','탐사 출발지');label.appendChild(selector);
    selector.addEventListener('keydown',function(e){e.stopPropagation();});
    start.querySelector('.ov-mode').after(label);
    var retryCopy=retry.innerHTML, a=document.createElement('button');a.type='button';a.textContent='항로·모드 선택';a.className='btn btn-g exp-return';retry.after(a);
    a.onclick=function(e){e.stopPropagation();if(S.state!=='over')return;S.setState('ready');choose(false);retry.innerHTML=retryCopy;document.body.classList.remove('won');S.overAt=0;
      fx.clear();if(A.music){A.music.stop();A.music.intensity(null);}
      ship=null;planets=[];stars=[];items=[];comets=[];holes=[];aim=null;dyingT=0;rushT=0;cam=0;zone=0;ev.length=0;last='';if(gBox){gBox.firstChild.textContent='풍선';gBox.querySelector('span').textContent='유성 발사';}
      buttons[1].focus({preventScroll:true});
    };
    var st=document.createElement('style');st.textContent='.exp-route,.exp-return{display:none}body.expedition .exp-route{display:block;margin:4px 0;font:700 12px system-ui}body.expedition .exp-return{display:inline-flex}body.expedition .exp-classic,body.expedition #rk,body.expedition .ov-share,body.expedition .ov-share-toast{display:none!important}.exp-route select{font:inherit;max-width:90%;color:white;background:#242e40;border:1px solid #758aa1;border-radius:6px;padding:4px 6px}';document.head.appendChild(st);
    document.querySelectorAll('[data-best],[data-plays]').forEach(function(e){e.parentNode.classList.add('exp-classic');var card=e.closest('.side-r .g-card');if(card)card.classList.add('exp-classic');});
    var oldChip=start.querySelector('.ov-ctrl span:last-child'),rules=start.querySelector('.ov-keys-body .g-keys:last-child'),extra=document.createElement('div');
    extra.className='exp-only';extra.textContent='발사 연료 −1 · 보급소에 착륙하면 +2. 탐사 기록은 이 기기에만 저장돼요.';rules.after(extra);
    oldChip.classList.add('exp-classic');rules.classList.add('exp-classic');st.textContent+='.exp-only{display:none}body.expedition .exp-only{display:block}';var chip=document.createElement('span');chip.className='exp-only';chip.textContent='발사 연료 −1 · 보급소에 착륙하면 +2';oldChip.after(chip);
    selector.onchange=function(){selected=+selector.value;brief.textContent=routeHint(selected);};
    function choose(b){
      document.querySelectorAll('.g-hud .h-lb,.gp-stats span').forEach(function(el,i){if(!el.dataset.expOrig)el.dataset.expOrig=el.textContent;el.textContent=b?["연료", "행성", "보급소"][i%3]:el.dataset.expOrig;});expOn=b;document.body.classList.toggle('expedition',b);S.playsKey=b?bookKey+'_plays':normalKey;
      for(var j=0;j<buttons.length;j++){var on=(j===1)===b;buttons[j].classList.toggle('on',on);buttons[j].setAttribute('aria-pressed',String(on));}
      if(!b){brief.textContent=regularText;return;}var rows=readChart();selected=Math.min(rows.length,ROUTES.length-1);if(rows.length===ROUTES.length)selected=0;selector.textContent='';
      for(var i=0;i<ROUTES.length && i<=rows.length;i++){var o=document.createElement('option');o.value=i;o.textContent=(i+1)+'. '+ROUTES[i][0]+ (i<rows.length?' ✓ 연료 '+rows[i]:'');selector.appendChild(o);}
      selector.value=selected;brief.textContent=routeHint(selected);
    }
    buttons.forEach(function(b,i){b.onclick=function(e){e.stopPropagation();choose(i===1);};});choose(false);
  }
  function finishRoute(won, mark, stats, message){
    if(S.state!=='playing')return;
    var last=leg===ROUTES.length-1;if(won){remember(mark);stats.push(['이 구간 최고','연료 '+readChart()[leg]]);} selected=won&&!last?leg+1:leg;
    S.gameOver(0,stats,{noRecord:true,win:won,kick:ROUTES[leg][0],title:won?(last?'탐사 완주!':'항로 개척!'):message});
    retry.textContent=won&&!last?'다음 구간으로':'이 구간 다시';
  }

  function reset() {
    leg=selected; if(expOn){fuel=ROUTES[leg][2];depots=0;}
    planets = []; stars = []; items = []; comets = []; holes = []; hops = 0; starN = 0; gauge = 0; shield = 0; combo = 0; best = 0; score = 0; dyingT = 0; flyT = 0; cam = 0; made = 0; zone = expOn ? leg : 0; rushT = 0; backT = 0; clock = 0; skipN = 0; aim = null; ev.length = 0; ev.push({ t: 'reset' }); fx.clear();
    addPlanet(HOME); nextY = HOME; grow(HOME); ship = { p: planets[0], a: -Math.PI / 2, x: 0, y: 0, vx: 0, vy: 0, fly: false, from: planets[0], turn: 0 }; place(); hud();
    if(expOn)return;
    setTimeout(function () { if (S.state === 'playing' && clock < 3) S.banner(ZN[0][0], ZN[0][1]); }, 350);
  }
  function place() { var p = ship.p, R = orbitR(p); ship.x = p.x + Math.cos(ship.a) * R; ship.y = p.y + Math.sin(ship.a) * R; }
  // 한 걸음 날기: 검은 구멍이 가까우면 길이 휨
  function glide(o, dt) { for (var i = 0; i < holes.length; i++) { var h = holes[i], dx = h.x - o.x, dy = h.y - o.y, d2 = dx * dx + dy * dy; if (d2 < 48400) { var d = Math.sqrt(d2) || 1, a = 1500000 / Math.max(d2, 1600); o.vx += dx / d * a * dt; o.vy += dy / d * a * dt; } } o.x += o.vx * dt; o.y += o.vy * dt; }
  function px(p, t) { if (!p.mv) return p.x; var lo = p.r + 34, w = W - 2 * lo, u = ((p.x - lo + p.mv * t) % (2 * w) + 2 * w) % (2 * w); return lo + (u > w ? 2 * w - u : u); }
  // 지금 쏘면 어디로 가는지 미리 날려 봄
  function predict() {
    var p = ship.p, dir = Math.sign(p.spin), sp = flySpd(), o = { x: ship.x, y: ship.y, vx: -Math.sin(ship.a) * dir * sp, vy: Math.cos(ship.a) * dir * sp }, pts = [], t = 0, i, q, dt = 1 / 60;
    while (t < 1.7) {
      glide(o, dt); t += dt; pts.push([o.x, o.y]);
      for (i = 0; i < planets.length; i++) { q = planets[i]; if (q === p || q.dead) continue; var dx = px(q, t) - o.x, dy = q.y - o.y, R = orbitR(q) + 6; if (dx * dx + dy * dy < R * R) return { pts: pts, q: q, t: t, up: q.y < p.y - 10 }; }
      for (i = 0; i < holes.length; i++) if (Math.hypot(holes[i].x - o.x, holes[i].y - o.y) < 26) return { pts: pts };
      for (i = 0; i < planets.length; i++) { q = planets[i]; if (q.dead || !q.rocks.length || Math.abs(q.y - o.y) > 170) continue; for (var k = 0; k < q.rocks.length; k++) { var ra = q.rocks[k].a + q.rs * t; if (Math.hypot(q.x + Math.cos(ra) * q.rocks[k].d - o.x, q.y + Math.sin(ra) * q.rocks[k].d - o.y) < 26) return { pts: pts, bad: true }; } } // 바위에 부딪히는 길은 빨간 선
      if (o.x < -40 || o.x > W + 40 || o.y > p.y + 330) break;
    }
    return { pts: pts };
  }
  function launch() {
    if (S.state !== 'playing' || dyingT > 0 || !ship || ship.fly || rushT > 0 || backT > 0) return;
    var p = ship.p, dir = Math.sign(p.spin), sp = flySpd();
    if(expOn){if(fuel<=0)return;fuel--;hud();}
    if (gauge >= STAR_N) { startRush(); return; }
    ship.vx = -Math.sin(ship.a) * dir * sp; ship.vy = Math.cos(ship.a) * dir * sp; ship.fly = true; ship.from = p; flyT = 0; p.hit = 0.6; A.sfx('whoosh', 1.1, pan(ship.x)); puff(ship.x, ship.y, '#ffffff', 10, 200, 0.3, 2.5); ev.push({ t: 'launch', x: ship.x, y: ship.y, vx: ship.vx, vy: ship.vy });
  }
  // 유성 발사: 별 여덟 개를 모으면 행성 다섯 개를 꿰뚫고 날아감
  function startRush() {
    var i = planets.indexOf(ship.p), to = planets[Math.min(planets.length - 1, i + 5)], pts = [[ship.x, ship.y]]; for (var k = i + 1; planets[k] && planets[k] !== to; k++) pts.push([planets[k].x, planets[k].y, planets[k]]); pts.push([to.x, to.y + orbitR(to), to]);
    gauge = 0; rushT = 0.001; rushP = { pts: pts, i: 0, u: 0, to: to }; ship.from = ship.p; ship.fly = true; ev.push({ t: 'rush', x: ship.x, y: ship.y }); fx.shake(10, 0.4); S.banner('유성 발사!', '행성을 꿰뚫고 날아가요'); A.sfx('power'); A.sfx('whoosh', 0.7); A.vibrate(60); if (A.music) A.music.intensity(2);
  }
  function spline(P, i, u, k) { var a = P[Math.max(0, i - 1)][k], b = P[i][k], c = P[i + 1][k], d = P[Math.min(P.length - 1, i + 2)][k]; return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u); }
  function rush(dt) {
    rushT += dt; var R = rushP, P = R.pts, i = R.i; R.u += dt * 3.1; var ox = ship.x, oy = ship.y;
    while (R.u >= 1 && R.i < P.length - 1) { R.u -= 1; R.i++; i = R.i; var pl = P[i][2]; if (R.i < P.length - 1) { pl.dead = true; pl.life = 0; hops++; var g = 150 * mult(); score += g; fx.text(pl.x, pl.y - pl.r - 20, '꿰뚫기 +' + g, '#ffe08a', 24); ev.push({ t: 'pierce', x: pl.x, y: pl.y, r: pl.r, k: pl.k }); puff(pl.x, pl.y, '#ffd08a', 30, 420, 0.7, 4); A.sfx('boom', 0.95 + R.i * 0.08, pan(pl.x)); fx.shake(9, 0.2); A.vibrate(30); } }
    if (R.i >= P.length - 1) { rushT = 0; ship.x = R.to.x; ship.y = R.to.y + orbitR(R.to); ship.vx = 0; ship.vy = -600; if (A.music) A.music.intensity(null); catchBy(R.to, true); return; }
    ship.x = spline(P, i, R.u, 0); ship.y = spline(P, i, R.u, 1); ship.vx = (ship.x - ox) / dt; ship.vy = (ship.y - oy) / dt;
  }
  function catchBy(p, rushed) {
    var a = Math.atan2(ship.y - p.y, ship.x - p.x), cross = (ship.x - p.x) * ship.vy - (ship.y - p.y) * ship.vx, from = ship.from, fresh = p.n > (ship.top || 0), aimed = Math.abs(cross) / (Math.hypot(ship.vx, ship.vy) || 1) < 13; // 행성 한가운데를 겨눴는지
    p.spin = Math.abs(p.spin) * (cross > 0 ? 1 : -1); p.hit = 1; var quick = ship.turn < 1.15; ship.p = p; ship.a = a; ship.fly = false; ship.turn = 0;
    ev.push({ t: 'land', x: p.x, y: p.y, r: p.r, k: p.k, sx: ship.x, sy: ship.y, good: fresh }); A.sfx('land', 1.3, pan(p.x)); A.vibrate(15); if (!G3.on) fx.ring(p.x, p.y, '#ffffff', p.r * 2.2, 0.45);
    if (fresh) {
      if (!expOn && tut) { tut = false; A.set('neowa_orbit_tut', '1'); }
      var skipped = rushed ? 0 : p.n - from.n - 1, was = hops; hops += 1 + skipped; skipN += skipped; ship.top = p.n; if (rushed || quick) combo++; else combo = 0; best = Math.max(best, combo);
      var m = mult(), g = (100 + (aimed ? 50 : 0) + skipped * 200) * m, tag = skipped ? skipped + '개 건너뛰기!' : aimed ? '한가운데!' : combo > 1 ? '연속 ' + combo : ''; score += g; fx.text(p.x, p.y - p.r - 44, '+' + g, '#ffffff', 24); if (tag) fx.text(p.x, p.y - p.r - 74, tag, '#ffe08a', 22);
      A.sfx('combo', 1 + Math.min(combo, 12) * 0.05, pan(p.x)); if (skipped) A.sfx('gold');
      var z = Math.floor(hops / ZL); if (z > zone) { zone = z; score += 500; S.banner(ZN[z % 5][0], hops + '번째 행성 +500 · ' + ZN[z % 5][1]); A.sfx('level'); ev.push({ t: 'zone' }); }
    } else combo = 0;
    if(expOn){
      if(p.depot&&!p.taken){p.taken=true;fuel+=2;depots++;A.sfx('power');}
      if(p.terminal||fuel===0){finishRoute(!!p.terminal,fuel,[['남은 연료',String(fuel)],['보급소 이용',String(depots)],['등대',p.n+' / '+ROUTES[leg][1]]], '연료 소진');return;}
    }
    grow(p.y); var cut = p.y + 1000; planets = planets.filter(function (q) { return q === p || (q.y < cut && !q.gone); }); [stars, items, comets, holes].forEach(function (L) { for (var i = L.length - 1; i >= 0; i--) if (L[i].y > cut) L.splice(i, 1); });
  }
  function die(why) {
    if (dyingT > 0 || backT > 0 || rushT > 0) return;
    if (shield > 0 && ship.from && !ship.from.dead) { shield--; backT = 0.6; ship.bx = ship.x; ship.by = ship.y; if (!ship.fly) { ship.from = ship.p; ship.fly = true; } ev.push({ t: 'saved', x: ship.x, y: ship.y }); fx.text(ship.x < 60 ? 100 : ship.x > W - 60 ? W - 100 : ship.x, ship.y - 40, '풍선이 살렸어요!', '#cfe8ff', 24); A.sfx('steel'); A.sfx('whoosh', 0.8); fx.shake(6, 0.2); combo = 0; return; }
    dyingT = 1.4; ev.push({ t: 'die', x: ship.x, y: ship.y, why: why }); puff(ship.x, ship.y, '#ffb08a', 40, 420, 0.8, 4); fx.shake(12, 0.45); if (!G3.on) fx.flashIt('#ff7a5a', 0.35); A.sfx(why === 'lost' ? 'drop' : 'bigboom', 1, pan(ship.x)); A.vibrate(160); if (A.music) A.music.intensity(null);
  }
  function collapse(p) { p.dead = true; ev.push({ t: 'break', x: p.x, y: p.y, r: p.r, k: p.k }); puff(p.x, p.y, '#d8b48a', 30, 340, 0.8, 4); A.sfx('boom', 0.8, pan(p.x)); fx.shake(9, 0.3); fx.text(p.x, p.y - p.r - 40, '행성이 부서졌어요!', '#ffd0b8', 22); }
  function update(dt) {
    fx.update(dt); clock += dt; var i, p, k, focus = rushT > 0 ? ship.y : ship.fly ? A.lerp(ship.from.y, Math.min(ship.y, ship.from.y), 0.55) : ship.p.y; cam = A.lerp(cam, HOME - focus, Math.min(1, dt * (rushT > 0 ? 9 : 3.4)));
    for (i = planets.length - 1; i >= 0; i--) { p = planets[i]; if (p.mv) { p.x += p.mv * dt; var lo = p.r + 34; if (p.x < lo || p.x > W - lo) { p.x = A.clamp(p.x, lo, W - lo); p.mv *= -1; } } p.hit = Math.max(0, p.hit - dt * 2.2); for (k = 0; k < p.rocks.length; k++) p.rocks[k].a += p.rs * dt; }
    for (i = 0; i < comets.length; i++) { var c = comets[i]; c.t = (c.t + dt) % c.per; c.x = c.d > 0 ? -220 + c.t * 330 : W + 220 - c.t * 330; }
    if (dyingT > 0) { dyingT -= dt; ship.x += ship.vx * dt * 0.4; ship.y += ship.vy * dt * 0.4; if (dyingT <= 0 && expOn){finishRoute(false,fuel,[['도착 행성',String(ship.top||0)],['남은 연료',String(fuel)]],'항로 이탈');return;} if (dyingT <= 0) S.gameOver(score, [['행성', String(hops)], ['최고 연속', String(best)], ['별', String(starN)]]); return; }
    if (backT > 0) { backT -= dt; var u = 1 - Math.max(0, backT) / 0.6, e = u * u * (3 - 2 * u), f = ship.from; ship.vx = (f.x - ship.bx) * 1.6; ship.vy = (f.y - ship.by) * 1.6; ship.x = A.lerp(ship.bx, f.x, e); ship.y = A.lerp(ship.by, f.y - orbitR(f), e); if (backT <= 0) { ship.p = f; ship.a = -Math.PI / 2; ship.fly = false; ship.turn = 0; f.life = Math.max(f.life, 0.7); place(); } aim = null; hud(); return; }
    if (rushT > 0) { rush(dt); aim = null; }
    else if (!ship.fly) {
      p = ship.p; var w = p.spin * (1 + Math.min(0.7, hops * 0.012)) * dt; ship.a += w; ship.turn += Math.abs(w) / 6.2832; place();
      if (p.laps) { p.life -= Math.abs(w) / 6.2832 / p.laps; if (p.life < 0.34 && !p.warn) { p.warn = true; A.sfx('warn', 1.1); } if (p.life <= 0) { collapse(p); var gg = gauge; gauge = 0; launch(); gauge = gg; } }
      aim = ship.fly ? null : predict();
    } else {
      flyT += dt; aim = null; var sub = 3; for (k = 0; k < sub && ship.fly; k++) { glide(ship, dt / sub); for (i = 0; i < planets.length; i++) { p = planets[i]; if (p === ship.from || p.dead) continue; if (Math.hypot(ship.x - p.x, ship.y - p.y) < orbitR(p) + 6) { catchBy(p); break; } } }
      if (ship.fly) { for (i = 0; i < holes.length; i++) if (Math.hypot(holes[i].x - ship.x, holes[i].y - ship.y) < 26) die('hole'); if (ship.x < -46 || ship.x > W + 46 || ship.y > ship.from.y + 320 || flyT > 2) die('lost'); }
    }
    if (rushT <= 0) {
      for (i = 0; i < planets.length; i++) { p = planets[i]; if (p.dead || Math.abs(p.y - ship.y) > 240) continue; for (k = 0; k < p.rocks.length; k++) { var rk = p.rocks[k]; if (Math.hypot(p.x + Math.cos(rk.a) * rk.d - ship.x, p.y + Math.sin(rk.a) * rk.d - ship.y) < 23) { ev.push({ t: 'rock', x: ship.x, y: ship.y }); die('rock'); } } }
      for (i = 0; i < comets.length; i++) if (Math.hypot(comets[i].x - ship.x, comets[i].y - ship.y) < 30) die('comet');
    }
    var reach = rushT > 0 ? 90 : 36;
    for (i = stars.length - 1; i >= 0; i--) { var s = stars[i]; if (Math.hypot(s.x - ship.x, s.y - ship.y) < reach) { stars.splice(i, 1); starN++; score += 50 * mult(); if (gauge < STAR_N && rushT <= 0) { gauge++; if (gauge === STAR_N) { fx.text(ship.x, ship.y - 40, '유성 발사 준비!', '#ffe08a', 24); A.sfx('charge', 1.2); ev.push({ t: 'full' }); } } ev.push({ t: 'star', x: s.x, y: s.y }); puff(s.x, s.y, '#ffd166', 10, 200, 0.4, 3); A.sfx('coin', 1 + (starN % 8) * 0.05, pan(s.x)); } }
    for (i = items.length - 1; i >= 0; i--) { var it = items[i]; if (Math.hypot(it.x - ship.x, it.y - ship.y) < reach + 10) { items.splice(i, 1); shield = 1; score += 100; ev.push({ t: 'item', x: it.x, y: it.y }); fx.text(it.x, it.y - 40, '구명 풍선!', '#cfe8ff', 24); A.sfx('power'); } }
    hud();
  }

  /* ---------- 2D 그림(3D를 못 쓰는 기기) ---------- */
  var BG = [['#6f9fd8', '#f6c8a8'], ['#8a86d0', '#f4b8cc'], ['#1f4a78', '#5fb0b0'], ['#4a3a78', '#f0986a'], ['#141c44', '#3a4a8a']], PC = [['#6fae52', '#3f7a3a'], ['#4a9fd0', '#e8d69a'], ['#dff0fa', '#9ac4de'], ['#e0a860', '#b06a3a'], ['#5a4048', '#f0703a'], ['#f0a0bc', '#7ab85a'], ['#a0a8b8', '#5c6a80'], ['#c890d8', '#e85a5a']];
  function rng(i) { var s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  function planet2(p) {
    return A.sprite('obp' + p.k + '_' + Math.round(p.r), p.r * 2 + 16, p.r * 2 + 16, function (x, w) {
      var c = w / 2, r = p.r, C = PC[p.k], i; x.save(); x.beginPath(); x.arc(c, c, r, 0, 7); x.clip(); x.fillStyle = C[0]; x.fillRect(0, 0, w, w); x.fillStyle = C[1]; for (i = 0; i < 7; i++) { x.beginPath(); x.ellipse(c + (rng(i + p.k * 9) - 0.5) * r * 1.8, c + (rng(i + p.k * 9 + 50) - 0.5) * r * 1.8, r * (0.16 + rng(i) * 0.26), r * (0.12 + rng(i + 7) * 0.16), rng(i) * 3, 0, 7); x.fill(); }
      var g = x.createRadialGradient(c - r * 0.4, c - r * 0.5, r * 0.2, c, c, r * 1.1); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(20,20,60,.45)'); x.fillStyle = g; x.fillRect(0, 0, w, w); x.restore();
    });
  }
  function draw2D(c) {
    var o = fx.offset(), t = S.time, i, z = zone % 5, g = c.createLinearGradient(0, 0, 0, H); c.save(); c.translate(o[0], o[1]); g.addColorStop(0, BG[z][0]); g.addColorStop(1, BG[z][1]); c.fillStyle = g; c.fillRect(-20, -20, W + 40, H + 40);
    for (i = 0; i < 9; i++) { var cy = ((rng(i) * 1200 + cam * (0.12 + rng(i + 9) * 0.2)) % 1200 + 1200) % 1200 - 120, cx = rng(i + 20) * W; c.fillStyle = 'rgba(255,255,255,.16)'; [[-38, 6, 24], [0, 0, 34], [36, 8, 22]].forEach(function (q) { c.beginPath(); c.arc(cx + q[0], cy + q[1], q[2], 0, 7); c.fill(); }); }
    for (i = 0; i < 40; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.25 + rng(i) * 0.5) + ')'; c.fillRect(rng(i + 60) * W, ((rng(i + 90) * H + cam * 0.08) % H + H) % H, 2, 2); }
    c.translate(0, ship ? cam : 0); var list = ship ? planets : [{ x: 270, y: HOME, r: 50, k: 0, a0: 0, rocks: [] }, { x: 150, y: 430, r: 44, k: 1, a0: 1, rocks: [] }, { x: 400, y: 180, r: 46, k: 5, a0: 2, rocks: [] }];
    holes.forEach(function (h) { for (i = 4; i >= 0; i--) { c.fillStyle = i ? 'rgba(60,40,110,' + (0.16 + (4 - i) * 0.1) + ')' : '#120c26'; c.beginPath(); c.arc(h.x, h.y, 22 + i * 13 + Math.sin(t * 3 + i) * 2, 0, 7); c.fill(); } });
    list.forEach(function (p) {
      if (p.dead) return; var R = p.r + 28, n = 24, k; for (k = 0; k < n; k++) { if (p.laps && k / n > p.life) continue; var a = -Math.PI / 2 + k / n * 6.2832; c.fillStyle = p.laps && p.life < 0.34 ? '#ff6a4a' : 'rgba(255,255,255,.65)'; c.beginPath(); c.arc(p.x + Math.cos(a) * R, p.y + Math.sin(a) * R, 2.2, 0, 7); c.fill(); }
      var sh = p.laps && p.life < 0.34 ? Math.sin(t * 60) * 2 : 0; A.draw(c, planet2(p), p.x + sh, p.y, 1 + (p.hit || 0) * 0.06, p.a0 + t * 0.15); p.rocks.forEach(function (r) { c.fillStyle = '#7d6a5c'; c.beginPath(); c.arc(p.x + Math.cos(r.a) * r.d, p.y + Math.sin(r.a) * r.d, 15, 0, 7); c.fill(); c.fillStyle = '#a08a78'; c.beginPath(); c.arc(p.x + Math.cos(r.a) * r.d - 4, p.y + Math.sin(r.a) * r.d - 4, 8, 0, 7); c.fill(); });
    });
    stars.forEach(function (s) { c.save(); c.translate(s.x, s.y); c.rotate(Math.sin(t * 2 + s.x) * 0.3); c.fillStyle = '#ffd23f'; c.beginPath(); for (var k = 0; k < 10; k++) { var a = k / 10 * 6.2832 - 1.571, r = k % 2 ? 5.5 : 13; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); c.restore(); });
    items.forEach(function (q) { c.fillStyle = 'rgba(120,190,255,.55)'; c.beginPath(); c.arc(q.x, q.y, 20, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); });
    comets.forEach(function (q) { c.fillStyle = 'rgba(255,170,90,.4)'; c.beginPath(); c.moveTo(q.x, q.y - 16); c.lineTo(q.x - q.d * 110, q.y); c.lineTo(q.x, q.y + 16); c.fill(); c.fillStyle = '#c8602f'; c.beginPath(); c.arc(q.x, q.y, 18, 0, 7); c.fill(); });
    if (aim && S.state === 'playing') { c.fillStyle = aim.up ? '#ffd23f' : aim.bad ? 'rgba(255,96,72,.9)' : 'rgba(255,255,255,.55)'; for (i = 3; i < aim.pts.length && (aim.up || i < 17); i += 3) { c.beginPath(); c.arc(aim.pts[i][0], aim.pts[i][1], aim.up ? 4 : 3, 0, 7); c.fill(); } if (aim.up) { c.strokeStyle = 'rgba(255,210,63,.9)'; c.lineWidth = 3; c.beginPath(); c.arc(aim.q.x, aim.q.y, orbitR(aim.q) + 4, 0, 7); c.stroke(); } }
    var sx = ship ? ship.x : 270 + Math.cos(t * 2) * 78, sy = ship ? ship.y : HOME + Math.sin(t * 2) * 78, an = ship ? (ship.fly ? Math.atan2(ship.vy, ship.vx) : ship.a + Math.PI / 2 * Math.sign(ship.p.spin)) : t * 2 + 1.571;
    if (!(dyingT > 0 && dyingT < 1.2)) { c.save(); c.translate(sx, sy); c.rotate(an); if (rushT > 0) { c.fillStyle = 'rgba(255,170,60,.5)'; c.beginPath(); c.moveTo(24, 0); c.lineTo(-90, -22); c.lineTo(-90, 22); c.fill(); } c.fillStyle = '#ff9a3a'; c.beginPath(); c.moveTo(-12, -5); c.lineTo(-24 - Math.random() * 8, 0); c.lineTo(-12, 5); c.fill(); c.fillStyle = '#d8432f'; c.beginPath(); c.moveTo(-2, 0); c.lineTo(-15, -13); c.lineTo(-11, 0); c.lineTo(-15, 13); c.fill(); c.fillStyle = '#fdf6e8'; c.beginPath(); c.ellipse(2, 0, 16, 7.5, 0, 0, 7); c.fill(); c.fillStyle = '#d8432f'; c.beginPath(); c.arc(11, 0, 6, -1.2, 1.2); c.fill(); c.fillStyle = '#3f7fc4'; c.beginPath(); c.arc(4, 0, 3.6, 0, 7); c.fill(); if (shield) { c.strokeStyle = 'rgba(160,215,255,.9)'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 25, 0, 7); c.stroke(); } c.restore(); }
    fx.draw(c); c.restore(); fx.drawFlash(c, W, H);
  }
  var shade = null;
  function over(c) {
    if (S.state !== 'playing' && S.state !== 'paused') return;
    if (!S.land) { if (!shade) { shade = c.createLinearGradient(0, 0, 0, 110); shade.addColorStop(0, 'rgba(18,24,58,.5)'); shade.addColorStop(1, 'rgba(18,24,58,0)'); } c.fillStyle = shade; c.fillRect(0, 0, S.W, 110); }
    if (!expOn && tut && ship && S.state === 'playing' && !(dyingT > 0) && clock > 2) { var m = document.body.classList.contains('touch') ? '선이 노랗게 바뀌면 화면을 눌러요!' : '선이 노랗게 바뀌면 Space를 눌러요!'; c.save(); c.font = '700 19px "Pretendard Variable",system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; var w = c.measureText(m).width + 40, y = S.H * 0.88; c.fillStyle = 'rgba(28,34,58,.86)'; A.rr(c, S.W / 2 - w / 2, y - 23, w, 46, 23); c.fill(); c.fillStyle = aim && aim.up ? '#ffd23f' : '#fff'; c.fillText(m, S.W / 2, y + 1); c.restore(); }
  }
  function render(c) {
    if (A.G3D && A.G3D.wide) A.G3D.wide(S, G3.on, 760);
    if (!G3.draw(c, fx)) { draw2D(c); ev.length = 0; } over(c); chartMarkers(c);
  }
  var gBox = document.createElement('div'), last = '', hA = document.getElementById('hA'), hB = document.getElementById('hB'), hC = document.getElementById('hC'), hM = document.getElementById('hMult'); gBox.className = 'ob-g'; gBox.innerHTML = '<em>풍선</em><span>유성 발사</span><i><b></b></i>'; document.getElementById('stage').appendChild(gBox);
  function hud() { if(expOn){var t=[leg,ship&&ship.top||0,fuel].join();if(t===last)return;last=t;hA.textContent=String(fuel);hB.textContent=(ship&&ship.top||0)+' / '+ROUTES[leg][1];hC.textContent=depots;
    gBox.className='ob-g';gBox.firstChild.textContent='항로 '+(leg+1);gBox.firstChild.className='on';gBox.querySelector('span').textContent=ROUTES[leg][0]+' · 연료 '+fuel;gBox.querySelector('b').style.width=(ship&&ship.top||0)/ROUTES[leg][1]*100+'%';return;} var k = [score, hops, starN, gauge, shield, combo].join(); if (k === last) return; last = k; hA.textContent = A.fmt(score); hB.textContent = hops; hC.textContent = starN; if (hM) hM.textContent = mult() > 1 ? '점수 ×' + mult() : ''; gBox.querySelector('b').style.width = gauge / STAR_N * 100 + '%'; gBox.className = 'ob-g' + (gauge >= STAR_N ? ' hot' : '');gBox.firstChild.textContent='풍선';gBox.querySelector('span').textContent='유성 발사'; gBox.firstChild.className = shield ? 'on' : ''; }
  document.getElementById('stage').addEventListener('pointerdown', function (e) { if (S.state === 'playing') { e.preventDefault(); launch(); } });
  var S = new A.Shell({ id: 'orbit', W: W, H: H, bloom: 0, reset: reset, update: update, idle: function (dt) { fx.update(dt); }, render: render, keydown: function (e) { if ((e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === 'Enter') && !e.repeat) launch(); } });
  setupRoutes();boot3D();
})();
