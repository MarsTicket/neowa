(function () {
  'use strict';
  var A = Arcade, W = 540, H = 960, BH = 44, RANGE = 245, MAXW = 210;
  var fx = new A.FX(), ev = [];
  // 3D 그래픽(assets/arcade/3d/tower.js). 못 쓰는 기기에서는 아래 2D 그림 그대로
  var G3 = { draw: function () { return false; }, on: false };
  (function () { var s = document.createElement('style'); s.textContent = '.g-banner b{color:#fff;text-shadow:0 3px 0 rgba(24,28,40,.45),0 0 16px rgba(24,28,40,.6)}.g-banner span{color:#fff;letter-spacing:1px;font-size:14px;font-weight:700;text-shadow:0 1px 5px rgba(24,28,40,.95)}' +
    '.tw-g{position:absolute;left:14px;right:14px;bottom:16px;pointer-events:none;z-index:3;max-width:420px;margin:0 auto;opacity:0;transition:opacity .2s;display:flex;align-items:center;gap:9px;padding:7px 13px;border-radius:999px;background:rgba(30,38,58,.62)}body[data-state="playing"] .tw-g,body[data-state="paused"] .tw-g{opacity:1}.tw-g span{font-size:12px;font-weight:800;color:#fff;white-space:nowrap}.tw-g i{flex:1;height:9px;display:flex;gap:4px}.tw-g b{flex:1;border-radius:9px;background:rgba(255,255,255,.22)}.tw-g b.on{background:#ffc93a}.tw-g.hot{background:rgba(200,120,20,.9)}.tw-g em{font-style:normal;font-size:12px;font-weight:800;color:#ffd9a8;opacity:.3}.tw-g em.on{opacity:1}'; document.head.appendChild(s); })();
  function put(src, ok) { var s = document.createElement('script'); s.src = '../assets/arcade/' + src; s.onload = ok; document.head.appendChild(s); }
  function boot3D() { put('g3d.js?v=2', function () { put('3d/realkit.js?v=3', function () { G3 = A.G3D.boot('tower', state, { ver: 2 }); }); }); }
  function state() { return { stack: stack, cur: cur, chips: chips, floors: floors, wind: windAmp(), lucky: lucky, end: endT, bestF: contractMode ? 0 : bestF, ev: ev, BH: BH, top: TOPY, state: S.state }; }

  var stack = null, cur = null, chips = [], cam = 0, perfects = 0, combo = 0, maxCombo = 0, floors = 0, score = 0, windT = 0, lucky = 0, rope = 0, endT = 0, clock = 0, over1 = false, bestF = +A.get('neowa_tower_bestf', '0') || 0, passed = false, says = 0, sayT = -9, TOPY = 0.60;
  var TH = ['벽돌집', '알록달록 아파트', '유리 빌딩', '바닷가 호텔', '황금 장식 탑', '우주 기지'];
  var tut = A.get('neowa_tower_tut', '') !== '1';
  // 항구의 네 건축 계약: 자재는 크레인이 끝에서 돌아설 때 바뀐다.
  // 기본 점수·최고 층수·순위에는 닿지 않고 이 기기의 완공 수만 따로 보관한다.
  var contracts = [
    ['부두 창고','벽돌',8,4,'벽돌을 담고 여덟 층 올려요'],
    ['항구 다리','강재',9,3,'가로와 세로에 강재를 세 번씩 놓아요'],
    ['바다 온실','유리',10,5,'유리 다섯 개, 폭 125 이상으로 온실을 마감해요'],
    ['야간 등대','등불',12,6,'등불 여섯 칸. 중앙에 놓으면 두 칸을 채워요']
  ];
  var contractMode=false, site=0, built=0, loadX=0, loadZ=0, charges=0, siteIntro=0;
  var medalKey='neowa_tower_harbor_v1';
  function medal(){return Math.max(0,Math.min(4,A.getInt(medalKey)));}
  function stamp(n){if(n>medal())A.set(medalKey,n);}
  function job(){return contracts[Math.min(site,3)];}
  function isWide(b){return Math.min(b.w,b.d)>=125;}
  function enough(b){var n=job()[3];return built>=job()[2] && (site===1 ? loadX>=n&&loadZ>=n : charges>=n) && (site!==2||isWide(b));}
  function targetState(b){var j=job(); if(site===1)return '가로'+loadX+'·세로'+loadZ+'/'+j[3]; if(site===2)return '유리'+charges+'/'+j[3]+'·폭'+Math.floor(Math.min(b.w,b.d))+'/125';return j[1]+charges+'/'+j[3];}
  function helpJob(){S.banner((site+1)+'/4 '+job()[0],job()[4]);}
  function startSite(){built=loadX=loadZ=charges=0;siteIntro=1.45;helpJob();}
  function finishSite(win){
    var n=win?4:site;stamp(n);over1=true;cur=null;
    S.gameOver(score,[['이번 점수',A.fmt(score)+'점'],['완공',n+'/4곳'],['쌓은 층',floors+'층'],['기기 최고',medal()+'/4곳']],{noRecord:true,win:win,kick:'항구 건축 계약',title:win?'등대 점등':'공사 종료'});
  }
  function applyCargo(block,perfect,axis,reinforce){
    var j=job();built++;
    if(reinforce){block.w=Math.min(MAXW,block.w+22);block.d=Math.min(MAXW,block.d+22);say('보강 +22','#bcffe0',19,29);}
    else{charges=Math.min(j[3],charges+(site===3&&perfect?2:1));if(axis==='x')loadX=Math.min(j[3],loadX+1);else loadZ=Math.min(j[3],loadZ+1);say(j[1]+' 납품','#ffe8af',19,29);}
    if(!enough(block))return false;
    stamp(site+1);
    if(site===3){finishSite(true);return true;}
    site++;startSite();return false;
  }
  function installContract(){
    var o=document.querySelector('#ovStart'),desc=o.querySelector('.ov-desc'),copy=desc.textContent,group=o.querySelector('.ov-mode');
    var chip=o.querySelector('.ov-ctrl span:last-child').lastChild,oldChip=chip.nodeValue,btns=group.querySelectorAll('button');
    document.querySelectorAll('[data-best]').forEach(function(b){b.parentElement.classList.add('towerClassicBest');});
    var style=document.createElement('style');style.textContent='body.harborContract #rk,body.harborContract .towerClassicBest,body.harborContract .ov-share,body.harborContract .ov-share-toast,body.harborContract .tw-g i,body.harborContract .tw-g em{display:none!important}body.harborContract .tw-g{justify-content:center;padding:7px 8px;background:#182a39e8;text-align:center}body.harborContract .tw-g span{font-size:clamp(10px,2.8vw,13px);white-space:normal}';document.head.appendChild(style);
    var basePlays=S.playsKey;
    function showPlays(active) {
      S.playsKey=active?'neowa_tower_harbor_plays_v1':basePlays;
      document.querySelectorAll('[data-plays]').forEach(function(el) {
        var label=el.parentElement.querySelector('span');if(label)label.textContent=active?'도전 횟수':'플레이 횟수';
        el.textContent=A.fmt(A.getInt(S.playsKey));
      });
    }
    function pick(n){contractMode=n===1; showPlays(contractMode);document.body.classList.toggle('harborContract',contractMode);chip.nodeValue=contractMode?'4개 현장 완공':oldChip;
      btns.forEach(function(b,k){b.setAttribute('aria-pressed',String(k===n));b.classList.toggle('on',k===n);});
      desc.textContent=contractMode?'부두 창고부터 등대까지 쌓아 올려요. 크레인이 돌아서면 자재가 바뀝니다. 납품할지, 보강할지 골라 보세요. 기기 최고 '+medal()+'/4곳':copy;}
    btns.forEach(function(b,k){b.addEventListener('click',function(e){e.stopPropagation();pick(k);});});pick(0);
    var back=document.createElement('a'),box=document.querySelector('#ovOver .ov-col');back.href='./';back.className='btn btn-g';back.textContent='모드 선택';box.insertBefore(back,box.querySelector('.ov-next'));
  }
  function theme(n) { return Math.floor(Math.max(0, n - 1) / 10) % 6; }
  function windAmp() { return floors < 20 ? 0 : Math.min(0.55, 0.22 + (floors - 20) * 0.01); }
  function cx() { return S.W / 2; }
  function ty() { return S.H * TOPY; } // 맨 위층이 화면에서 놓이는 높이
  function say(m, c, z, up) { if (clock - sayT < 0.5) says++; else says = 0; sayT = clock; fx.text(cx(), ty() - 232 - (up || 0) - says * 30, m, c || '#fff', z || 22); }
  function reset() {
    stack = [{ x: 0, z: 0, w: 200, d: 200, n: 0, f: 0 }]; chips = []; perfects = 0; combo = 0; maxCombo = 0; floors = 0; score = 0; windT = 0; lucky = 0; rope = 0; endT = 0; clock = 0; over1 = false; passed = false; cam = 0; sayT = -9; ev.length = 0; ev.push({ t: 'reset' }); fx.clear(); if(contractMode){site=0;startSite();}spawn(); hud();
    setTimeout(function () { if (!contractMode && S.state === 'playing' && clock < 3) S.banner('하늘까지 쌓아요', '아래층과 딱 겹칠 때 누르세요'); }, 350);
  }
  function spawn() {
    var l = stack[stack.length - 1], n = stack.length, ax = n % 2 ? 'x' : 'z'; cur = { w: l.w, d: l.d, n: n, ax: ax, p: -RANGE, dir: 1, gold: n > 6 && n % 7 === 0, x: l.x, z: l.z, f: 1 }; if (Math.floor(n / 2) % 2) { cur.p = RANGE; cur.dir = -1; } if(contractMode)cur.reinforce=(n%3===0);sync();
  }
  function sync() { var l = stack[stack.length - 1]; cur.x = l.x + (cur.ax === 'x' ? cur.p : 0); cur.z = l.z + (cur.ax === 'z' ? cur.p : 0); }
  function spd() { return Math.min(860, 205 + floors * 5.2); }
  function chip(x, z, w, d, n, vx, vz) { chips.push({ x: x, y: cur.n * BH, z: z, w: w, d: d, n: n, gold: cur.gold, vx: vx, vy: 30, vz: vz, a: 0, va: A.rand(1.2, 2.4), ax: cur.ax, s: Math.sign(vx + vz) || 1 }); if (chips.length > 14) chips.shift(); }
  function drop() {
    if (S.state !== 'playing' || !stack || (contractMode && siteIntro>0)) return; if (endT > 0) { if (endT < 2.4) endT = 0.01; return; } if (!cur || clock < 0.25) return;
    var l = stack[stack.length - 1], X = cur.ax === 'x', size = X ? cur.w : cur.d, off = cur.p, tol = (8 + Math.min(5, spd() / 110)) * (lucky > 0 ? 2.4 : 1) * (cur.gold && !lucky ? 0.85 : 1), ab = Math.abs(off), m = cur.gold ? 3 : 1;
    if (ab >= size - 3) { // 완전히 빗나감
      if (rope > 0) { rope--; cur.p = off > 0 ? RANGE : -RANGE; cur.dir = off > 0 ? -1 : 1; sync(); combo = 0; ev.push({ t: 'saved' }); say('밧줄이 붙잡았어요!', '#ffe0b0', 24); A.sfx('steel'); A.sfx('whoosh', 0.8); A.vibrate(60); hud(); return; }
      chip(cur.x, cur.z, cur.w, cur.d, cur.n, X ? cur.dir * 70 : 0, X ? 0 : cur.dir * 70); ev.push({ t: 'miss', x: cur.x, z: cur.z }); cur = null; combo = 0; endT = 3.6; A.sfx('drop'); A.sfx('hurt'); fx.shake(9, 0.4); A.vibrate(150); if (A.music) A.music.intensity(null); if (!contractMode && floors > bestF) { bestF = floors; A.set('neowa_tower_bestf', String(bestF)); } hud(); return;
    }
    var perfect = ab < tol, g; if (!contractMode && tut && floors > 1) { tut = false; A.set('neowa_tower_tut', '1'); }
    if (perfect) {
      cur.p = 0; sync(); combo++; perfects++; maxCombo = Math.max(maxCombo, combo); g = (10 + 5 * Math.min(combo, 10)) * m; score += g; if (combo >= 3) { cur.w = Math.min(MAXW, cur.w + 8); cur.d = Math.min(MAXW, cur.d + 8); }
      say((combo > 1 ? '완벽! 연속 ' + combo : '완벽!') + '  +' + g, cur.gold ? '#ffd23f' : '#ffffff', cur.gold ? 28 : 24); A.sfx('combo', 1 + Math.min(combo, 16) * 0.045); if (cur.gold) A.sfx('gold'); A.vibrate(18);
      if (combo % 5 === 0) { lucky = 4; say('행운의 크레인! 세 층은 잘 붙어요', '#ffe08a', 22); A.sfx('power'); ev.push({ t: 'lucky' }); }
    } else {
      combo = 0; var ns = size - ab, c = off / 2, cut = (off > 0 ? 1 : -1) * (size / 2 + 0) + off / 2; g = (10 + (ab < tol * 2 ? 5 : 0)) * m; score += g;
      if (X) { chip(l.x + cut, cur.z, ab, cur.d, cur.n, off > 0 ? 90 : -90, 0); cur.w = ns; cur.x = l.x + c; } else { chip(cur.x, l.z + cut, cur.w, ab, cur.n, 0, off > 0 ? 90 : -90); cur.d = ns; cur.z = l.z + c; }
      say(ab < tol * 2 ? '좋아요 +' + g : '+' + g, ab < tol * 2 ? '#cfeaff' : '#e8e8f0', 20); A.sfx('place', 0.85); A.sfx('whoosh', 1.4); if (Math.min(cur.w, cur.d) < 44) say('조심! 좁아졌어요', '#ffc0a0', 18);
    }
    var it = { x: cur.x, z: cur.z, w: cur.w, d: cur.d, n: cur.n, gold: cur.gold, f: 1 }; stack.push(it); floors++; if (lucky > 0) lucky--; fx.shake(perfect ? 3 : 2, 0.09); ev.push({ t: 'place', x: it.x, z: it.z, w: it.w, d: it.d, n: it.n, perfect: perfect, combo: combo, gold: it.gold, ax: cur.ax, off: off }); A.sfx('land', 0.9);
    if (floors % 10 === 0) { // 열 층마다 넓은 테라스: 다시 넓어질 기회
      var tw = Math.max(14, 40 - floors * 0.22); it.w = Math.min(MAXW, it.w + tw); it.d = Math.min(MAXW, it.d + tw); it.ter = true; score += 100; if (floors % 20 === 0 && !rope) { rope = 1; say('구조 밧줄을 얻었어요', '#ffe0b0', 20); } S.banner(floors + '층!', floors === 20 ? '이제 바람이 불어요 · 테라스로 넓어짐' : '테라스로 넓어짐 · 다음은 ' + TH[theme(floors + 1)]); A.sfx('level'); ev.push({ t: 'mile', x: it.x, z: it.z, n: it.n }); if (A.music) A.music.intensity(floors >= 40 ? 2 : floors >= 20 ? 1 : null);
    }
    if (!contractMode && !passed && bestF >= 5 && floors > bestF) { passed = true; say('최고 층을 넘었어요!', '#ffe08a', 26); A.sfx('win'); ev.push({ t: 'best', x: it.x, z: it.z, n: it.n }); }
    if(contractMode && applyCargo(it,perfect,cur.ax,cur.reinforce)){hud();return;}
    spawn(); hud();
  }
  function update(dt) {
    fx.update(dt); clock += dt; if(contractMode && siteIntro>0){siteIntro-=dt;return;} var i, c; cam = A.lerp(cam, (stack.length - 1) * BH, Math.min(1, dt * 5)); for (i = Math.max(0, stack.length - 3); i < stack.length; i++) stack[i].f = Math.max(0, stack[i].f - dt * 5);
    for (i = chips.length - 1; i >= 0; i--) { c = chips[i]; c.vy -= 1500 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.a += c.va * dt; if (c.y < cam - 1500 || c.y < -60) { if (c.y < 0 && cam < 900) ev.push({ t: 'crash', x: c.x, z: c.z }); chips.splice(i, 1); } }
    if (endT > 0) { endT -= dt; if (endT <= 0 && !over1) { over1 = true; if(contractMode){finishSite(false);return;}S.gameOver(score, [['층수', String(floors)], ['완벽', String(perfects)], ['최고 연속', String(maxCombo)]]); } return; }
    if (cur) { windT += dt; cur.p += cur.dir * spd() * (1 + Math.sin(windT * 2.3) * windAmp()) * dt; if (cur.p > RANGE) { cur.p = RANGE; cur.dir = -1; if(contractMode){cur.reinforce=!cur.reinforce;hud();} } if (cur.p < -RANGE) { cur.p = -RANGE; cur.dir = 1; if(contractMode){cur.reinforce=!cur.reinforce;hud();} } sync(); }
  }

  /* ---------- 2D 그림(3D를 못 쓰는 기기) ---------- */
  var SKY = [['#4f9fe0', '#cfe8f4'], ['#5a9ad8', '#f6e2c0'], ['#6a5aa8', '#ffb07a'], ['#1c2a5a', '#6a6ab0'], ['#0e1430', '#2c3a78']], WALL = [['#c8694a', '#f0e4cc'], ['#f2c078', '#ffffff'], ['#a8c8d8', '#f4f8fa'], ['#f4e6cc', '#d8a850'], ['#3a9a8e', '#e8c060'], ['#e8ecf2', '#f08a3a']], ALT = ['#c8694a', '#f0a890', '#a8d0b0', '#f2d078', '#98c0e0'];
  function rng(i) { var s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  function shade(hex, k) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255; return 'rgb(' + [r, g, b].map(function (v) { return Math.min(255, v * k) | 0; }).join() + ')'; }
  function block(c, b, y, a) {
    var t = theme(b.n), w0 = b.gold ? '#f4c030' : t === 1 ? ALT[b.n % 5] : WALL[t][0], tr = b.gold ? '#fff0b0' : WALL[t][1], hw = b.w / 2, hd = b.d / 2, h = BH; if (!b.n) { w0 = '#b8b0a4'; tr = '#e0dacc'; }
    function P(x, yy, z) { return [cx() + (x - z) * 0.62, (x + z) * 0.31 - yy * 0.84]; } function poly(L, col) { c.fillStyle = col; c.beginPath(); L.forEach(function (q, i) { c[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); c.closePath(); c.fill(); }
    var x0 = b.x - hw, x1 = b.x + hw, z0 = b.z - hd, z1 = b.z + hd, i, n, u, p; c.globalAlpha = a == null ? 1 : a;
    poly([P(x0, y, z1), P(x1, y, z1), P(x1, y + h, z1), P(x0, y + h, z1)], shade(w0, 0.96)); poly([P(x1, y, z1), P(x1, y, z0), P(x1, y + h, z0), P(x1, y + h, z1)], shade(w0, 0.72));
    if (b.n) { n = Math.floor((b.w - 8) / 32); for (i = 0; i < n; i++) { u = x0 + (i + 0.5) / n * b.w; poly([P(u - 9, y + 9, z1), P(u + 9, y + 9, z1), P(u + 9, y + 31, z1), P(u - 9, y + 31, z1)], rng(b.n * 9 + i) < 0.3 ? '#ffe6a8' : '#5f8fae'); } n = Math.floor((b.d - 8) / 32); for (i = 0; i < n; i++) { u = z0 + (i + 0.5) / n * b.d; poly([P(x1, y + 9, u + 9), P(x1, y + 9, u - 9), P(x1, y + 31, u - 9), P(x1, y + 31, u + 9)], rng(b.n * 7 + i + 40) < 0.3 ? '#f0d090' : '#4a7490'); } }
    poly([P(x0, y + h - 6, z1), P(x1, y + h - 6, z1), P(x1, y + h, z1), P(x0, y + h, z1)], tr); poly([P(x1, y + h - 6, z1), P(x1, y + h - 6, z0), P(x1, y + h, z0), P(x1, y + h, z1)], shade(tr, 0.8)); poly([P(x0, y + h, z1), P(x1, y + h, z1), P(x1, y + h, z0), P(x0, y + h, z0)], shade(tr, 1.02)); c.globalAlpha = 1; return P(b.x, y + h, b.z);
  }
  function draw2D(c) {
    var o = fx.offset(), t = S.time, i, y, z = Math.min(4, floors / 15), z0 = Math.min(3, Math.floor(z)), g = c.createLinearGradient(0, 0, 0, S.H), A1 = SKY[Math.round(z)]; g.addColorStop(0, A1[0]); g.addColorStop(0.8, A1[1]); c.save(); c.translate(o[0], o[1]); c.fillStyle = g; c.fillRect(-20, -20, S.W + 40, S.H + 40);
    if (z > 2.4) for (i = 0; i < 60; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.3 + rng(i) * 0.6) + ')'; c.fillRect(rng(i + 60) * S.W, rng(i + 90) * S.H * 0.8, 2, 2); }
    var zoom = endT > 0 && endT < 2.6 ? A.lerp(1, Math.min(1, 560 / (stack.length * BH * 0.9 + 200)), Math.min(1, (2.6 - endT) * 1.2)) : 1; c.translate(cx(), ty()); c.scale(zoom, zoom); c.translate(-cx(), 0); var base = (zoom < 1 ? cam * (1 - (1 - zoom) * 0.8) : cam) * 0.84;
    c.translate(0, base); // 여기부터 y = -(높이)
    for (i = 0; i < 16; i++) { var bw = 50 + rng(i) * 60, bh = 90 + rng(i + 9) * 230, bx = cx() - 420 + i * 54; c.fillStyle = ['#8fb0c8', '#a8c0d0', '#7f9fb8'][i % 3]; c.fillRect(bx, -bh - 40, bw, bh + 120); c.fillStyle = 'rgba(255,255,255,.35)'; for (y = 0; y < bh / 26 - 1; y++) for (var q = 0; q < 3; q++) c.fillRect(bx + 8 + q * (bw - 14) / 3, -bh - 28 + y * 26, 8, 11); }
    c.fillStyle = '#7fae6a'; c.fillRect(cx() - 1500, 40, 3000, 1400); c.fillStyle = '#d8ceb8'; c.beginPath(); c.ellipse(cx(), 44, 260, 126, 0, 0, 7); c.fill();
    for (i = 0; i < 26; i++) { var h = 420 + i * 170, X = cx() + (rng(i + 30) - 0.5) * 760 + Math.sin(t * 0.2 + i) * 20; if (Math.abs(-h + base) > 900 / zoom) continue; c.fillStyle = 'rgba(255,255,255,.6)'; [[-34, 6, 22], [0, 0, 32], [34, 7, 20]].forEach(function (r) { c.beginPath(); c.arc(X + r[0], -h + r[1], r[2], 0, 7); c.fill(); }); }
    var L = stack || [0, 1, 2, 3, 4, 5].map(function (n) { return { x: Math.sin(n) * 5 * (n % 2), z: Math.cos(n) * 5, w: 200 - n * 6, d: 200 - n * 6, n: n, f: 0 }; }), from = zoom < 1 ? 0 : Math.max(0, L.length - 16); for (i = from; i < L.length; i++) block(c, L[i], L[i].n * BH + L[i].f * 8);
    if (cur) { var p = block(c, cur, cur.n * BH + 14); c.strokeStyle = 'rgba(40,48,64,.8)'; c.lineWidth = 2; [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(p[0] + s * 40, p[1]); c.lineTo(p[0], p[1] - 90); c.stroke(); }); c.beginPath(); c.moveTo(p[0], p[1] - 90); c.lineTo(p[0], p[1] - 900); c.stroke(); c.fillStyle = lucky ? '#ffd23f' : '#f0a828'; A.rr(c, p[0] - 13, p[1] - 106, 26, 20, 5); c.fill(); }
    chips.forEach(function (q) { block(c, q, q.y, 0.9); }); c.restore(); c.save();
    if (windAmp() > 0 && cur) { c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; for (i = 0; i < 7; i++) { var wy = (i * 137) % S.H, wx = ((i * 211 + t * 420) % (S.W + 300)) - 150; c.beginPath(); c.moveTo(wx, wy); c.lineTo(wx + 60 + windAmp() * 120, wy); c.stroke(); } }
    fx.draw(c); c.restore(); fx.drawFlash(c, S.W, S.H);
  }
  var sh = null;
  function over(c) {
    if (S.state !== 'playing' && S.state !== 'paused') return; if (!S.land) { if (!sh) { sh = c.createLinearGradient(0, 0, 0, 110); sh.addColorStop(0, 'rgba(18,28,58,.55)'); sh.addColorStop(1, 'rgba(18,28,58,0)'); } c.fillStyle = sh; c.fillRect(0, 0, S.W, 110); }
    if (tut && cur && S.state === 'playing' && clock > 2.2) { var m = document.body.classList.contains('touch') ? '아래층과 딱 겹칠 때 화면을 눌러요!' : '아래층과 딱 겹칠 때 Space를 눌러요!'; c.save(); c.font = '700 19px "Pretendard Variable",system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; var w = c.measureText(m).width + 40, y = S.H * 0.88; c.fillStyle = 'rgba(28,34,58,.86)'; A.rr(c, cx() - w / 2, y - 23, w, 46, 23); c.fill(); c.fillStyle = Math.abs(cur.p) < 30 ? '#ffd23f' : '#fff'; c.fillText(m, cx(), y + 1); c.restore(); }
  }
  function render(c) { if (A.G3D && A.G3D.wide) A.G3D.wide(S, G3.on, 760); if (!G3.draw(c, fx)) { draw2D(c); ev.length = 0; } over(c); }
  var last = '', $ = function (i) { return document.getElementById(i); }, gBox = document.createElement('div'); gBox.className = 'tw-g'; gBox.innerHTML = '<em>밧줄</em><span></span><i><b></b><b></b><b></b><b></b><b></b></i>'; $('stage').appendChild(gBox); var gs = gBox.querySelectorAll('b'), gt = gBox.querySelector('span');
  function hud() { var k = [score, floors, combo, lucky, rope,contractMode?site+'-'+built+'-'+(cur?cur.reinforce:0):''].join(); if (k === last) return; last = k; $('hA').textContent = A.fmt(score); $('hB').textContent = floors; $('hC').textContent = combo; if ($('hMult')) $('hMult').textContent = ''; var n = lucky > 0 ? 5 : combo % 5; for (var i = 0; i < 5; i++) gs[i].className = i < n ? 'on' : ''; gt.textContent = lucky > 0 ? '행운의 크레인 ' + lucky + '층' : '완벽 다섯 번'; gBox.className = 'tw-g' + (lucky > 0 ? ' hot' : ''); gBox.firstChild.className = rope ? 'on' : '';if(contractMode&&stack){var j=job(),top=stack[stack.length-1],cargo=(cur&&cur.reinforce)?'보강':j[1]+(site===1&&cur?' '+(cur.ax==='x'?'가로':'세로'):'');gt.textContent=(site+1)+'/4 '+j[0]+' · '+Math.min(built,j[2])+'/'+j[2]+'층 · '+targetState(top)+' · ↓ '+cargo;} }
  $('stage').addEventListener('pointerdown', function (e) { if (S.state === 'playing') { e.preventDefault(); drop(); } });
  var S = new A.Shell({ id: 'tower', W: W, H: H, bloom: 0, reset: reset, update: update, idle: function (dt) { fx.update(dt); }, render: render, keydown: function (e) { if ((e.key === ' ' || e.key === 'ArrowDown' || e.key === 'Enter') && !e.repeat) drop(); } });
  installContract();
  boot3D();
})();
