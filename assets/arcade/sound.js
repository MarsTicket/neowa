/* 너와 아케이드 게임 오디오 연결부. 음색·작곡·공통 믹서는 studio-*.js.
   게임 상태와 기존 A.sfx / A.music / A.volume API 및 저장 키를 유지합니다. */
(function () {
  'use strict';
  var A=window.Arcade, M=window.NeowaAudio, R=window.NeowaRadio; if(!A || !M || !R) return;
  function gameId(){return A.cur && A.cur.id || location.pathname.split('/').filter(Boolean)[0] || 'hub';}
  var earlyAdds=A._audioRegistrations || [], earlyMusic=A._audioMusic || {};
  var DUCK={bigboom:[.46,.42],bossin:[.40,.65],hurt:[.58,.32],boom:[.76,.22],level:[.64,.45],win:[.35,.8],record:[.38,.8],over:[.30,.75],gold:[.74,.28],line:[.73,.30]};
  /* ---------- 진동(햅틱): 지원하는 기기(주로 안드로이드)에서만. 소리를 꺼도 진동은 따로 켜고 끕니다 ---------- */
  var haptic = A.get('neowa_haptic', '1') === '1', canVib = !!(navigator.vibrate), lastVib = 0, gameVib = 0;
  var HAP = { hurt: 60, bigboom: [30, 40, 70], boom: 18, win: [20, 40, 20, 40, 50], record: [30, 50, 30, 50, 80], level: [20, 30, 20], over: 90, wrong: 25, combo: 14, match: 12, line: [15, 25, 15], gold: 16, power: 14, drop: 22, land: 8, place: 8, puck: 10, jump: 6, warn: 20, go: 30 };
  function vib(p) { try { if (canVib && haptic) { navigator.vibrate(p); lastVib = performance.now(); } } catch (e) {} }
  A.vibrate = function (p) { gameVib = performance.now(); vib(p); }; // 게임이 직접 부르는 진동
  A.haptic = function (on) { if (on == null) return haptic && canVib; haptic = !!on; A.set('neowa_haptic', haptic ? '1' : '0'); paintPanel(); };
  function autoVib(name) {
    name = ({error:"wrong",correct:"right",lose:"over",card:"flip",stone:"place"})[name] || name;
    var h = HAP[name]; if (!h || !canVib || !haptic || !document.body.classList.contains('touch')) return;
    var now = performance.now(); if (now - gameVib < 150) return; // 게임이 이미 진동을 줬으면 겹치지 않게
    if (now - lastVib < 80 && typeof h === 'number' && h < 25) return; // 작은 진동은 연달아 내지 않음
    vib(h);
  }


  A.sfx=function(name,pitch,pan){
    autoVib(name);
    // 음악의 진행은 소리 설정 때문에 게임 이벤트를 놓치지 않게 유지합니다.
    if(name==='level'||name==='win')R.levelUp();
    var ok=M.playEffect(name,pitch,pan,gameId());
    var d=DUCK[name];if(ok&&d)R.duck(d[0],d[1]);
    return ok;
  };
  A.sfx.add=function(name,notes){return M.register(name,notes);};
  A.sfx.list=function(){return M.listEffects();};
  earlyAdds.forEach(function(x){M.register(x[0],x[1]);});

  var lastState=null;
  A.music={
    play:function(id,style){R.prepareRound(id||gameId());if(style)R.style(style);R.startRound(id||gameId(),style);},
    stop:function(fade){R.stop(fade);},
    paused:function(p){lastState=p?'paused':'playing';if(p)M.stopEffects(.025);R.scene(gameId(),lastState);},
    intensity:R.intensity, tempo:R.tempo, mood:R.mood, style:R.style, levelUp:R.levelUp,
    isOn:R.playing, inspect:R.inspect,
    prepareRound:function(id){M.stopEffects(.025);R.prepareRound(id);if(M.prepareEffects)M.prepareEffects(id);},
    startRound:function(id){lastState='playing';R.startRound(id);}
  };
  A.isMuted=M.isMuted;
  A.setMuted=function(v){M.setMuted(v);document.body.classList.toggle('muted',M.isMuted());};
  A.unlockAudio=function(){var ok=M.unlock();if(ok&&M.prepareEffects)M.prepareEffects(gameId());return ok;};
  A.volume=M.volume;

  function onState(){
    var st=document.body.getAttribute('data-state');if(st===lastState)return;
    var prev=lastState;lastState=st;
    if(st==='playing'&&prev!=='paused'){
      R.prepareRound(gameId());if(earlyMusic.mood!=null)R.mood(earlyMusic.mood);
      if(earlyMusic.intensity!=null)R.intensity(earlyMusic.intensity);
      if(earlyMusic.tempo!=null)R.tempo(earlyMusic.tempo);
      if(earlyMusic.style)R.style(earlyMusic.style);
      earlyMusic={};R.startRound(gameId());if(M.prepareEffects)M.prepareEffects(gameId());
    }else R.scene(gameId(),st||'ready');
  }
  /* ---------- 소리 설정 칸 (일시정지 화면에 자동으로 붙습니다) ---------- */
  var css = '.snd{margin:14px auto 0;width:min(300px,100%);display:grid;gap:10px;padding:12px 14px;border-radius:16px;background:rgba(255,255,255,.05);border:1px solid var(--line,rgba(255,255,255,.1));text-align:left}' +
    '.snd-row{display:grid;grid-template-columns:clamp(38px,23%,72px) minmax(28px,1fr) clamp(20px,12%,36px);align-items:center;gap:clamp(4px,3%,10px);font-size:14px;font-weight:700;color:var(--sub,#aab0d4)}' +
    '.snd-row b{font-family:var(--f-num,system-ui);font-size:13px;color:var(--ink,#fff);text-align:right}' +
    '.snd input[type=range]{-webkit-appearance:none;appearance:none;width:100%;min-width:0;height:28px;background:transparent;margin:0;touch-action:none}' +
    '.snd input[type=range]::-webkit-slider-runnable-track{height:6px;border-radius:6px;background:linear-gradient(90deg,var(--accent,#5ee7ff) var(--p,50%),rgba(255,255,255,.14) var(--p,50%))}' +
    '.snd input[type=range]::-moz-range-track{height:6px;border-radius:6px;background:rgba(255,255,255,.14)}.snd input[type=range]::-moz-range-progress{height:6px;border-radius:6px;background:var(--accent,#5ee7ff)}' +
    '.snd input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:24px;height:24px;margin-top:-9px;border-radius:50%;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.4)}' +
    '.snd input[type=range]::-moz-range-thumb{width:24px;height:24px;border:0;border-radius:50%;background:#fff}' +
    '.snd-mute{justify-self:center;font-size:13px;font-weight:700;color:var(--sub,#aab0d4);padding:6px 12px;border-radius:10px}.snd-mute:hover{background:rgba(255,255,255,.06);color:var(--ink,#fff)}' +
    'body.muted .snd-row{opacity:.4}' +
    '.snd-btns{display:flex;justify-content:center;gap:6px;flex-wrap:wrap}' +
    '.land .g-ov .snd{margin-top:10px}' +
    '@container (max-width:320px){#ovPause .snd{grid-template-columns:minmax(0,1fr)}#ovPause .snd-row,#ovPause .nw-block{min-width:0;width:100%}#ovPause .snd-row{font-size:11px;line-height:1.15}#ovPause .snd-row b{font-size:11px}#ovPause .snd-row span{word-break:keep-all}#ovPause .nw-themes{grid-template-columns:repeat(2,minmax(0,1fr))}#ovPause .nw-now{gap:4px}#ovPause .nw-block .nw-sq{width:26px;height:26px}}';
  var panel = null;
  function row(kind, label) {
    var r = document.createElement('label'); r.className = 'snd-row';
    r.innerHTML = '<span>' + label + '</span><input type="range" min="0" max="100" step="5" data-snd="' + kind + '" aria-label="' + label + ' 크기"><b></b>';
    return r;
  }
  function paintPanel() {
    if (!panel) return;
    var ins = panel.querySelectorAll('input');
    for (var i = 0; i < ins.length; i++) {
      var k = ins[i].getAttribute('data-snd'), v = A.volume(k);
      ins[i].value = v; ins[i].style.setProperty('--p', v + '%');
      ins[i].nextSibling.textContent = v;
    }
    var mb = panel.querySelector('.snd-mute'); if (mb) mb.textContent = M.isMuted() ? '🔇 소리 꺼짐 · 켜기' : '🔊 모든 소리 끄기';
    var hb = panel.querySelector('.snd-hap'); if (hb) { hb.textContent = haptic ? '📳 진동 켜짐' : '📴 진동 꺼짐'; hb.setAttribute('aria-pressed', haptic ? 'true' : 'false'); }
  }
  function mountPanel() {
    var pause = document.getElementById('ovPause'); if (!pause || panel) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    panel = document.createElement('div'); panel.className = 'snd'; panel.setAttribute('data-nostart', '');
    panel.setAttribute('role', 'group'); panel.setAttribute('aria-label', '소리 설정');
    panel.appendChild(row('sfx', '효과음')); panel.appendChild(row('bgm', '배경음악'));
    if (R) { panel.style.width = 'min(340px,100%)'; R.block(panel); } // 배경음악 테마·곡명
    var mb = document.createElement('button'); mb.type = 'button'; mb.className = 'snd-mute'; panel.appendChild(mb);
    mb.addEventListener('click', function (e) { e.stopPropagation(); A.setMuted(!M.isMuted()); if (!M.isMuted()) A.sfx('click'); });
    if (canVib) { // 진동을 지원하는 기기에서만 버튼 표시
      var bb = document.createElement('div'); bb.className = 'snd-btns'; panel.removeChild(mb); bb.appendChild(mb);
      var hb = document.createElement('button'); hb.type = 'button'; hb.className = 'snd-mute snd-hap'; bb.appendChild(hb); panel.appendChild(bb);
      hb.addEventListener('click', function (e) { e.stopPropagation(); A.haptic(!haptic); if (haptic) vib(30); });
    }
    panel.addEventListener('input', function (e) {
      var k = e.target.getAttribute('data-snd'); if (!k) return;
      var v=+e.target.value;if (M.isMuted() && v > 0) A.setMuted(false);
      A.volume(k, v); paintPanel();
    });
    panel.addEventListener('change', function (e) { if (e.target.getAttribute('data-snd') === 'sfx') A.sfx('select'); });
    panel.addEventListener('click', function (e) { e.stopPropagation(); });
    panel.addEventListener('keydown', function (e) { if (e.key !== 'Escape' && e.key !== 'p' && e.key !== 'P') e.stopPropagation(); });
    var col = pause.querySelector('.ov-col');
    if (col) pause.insertBefore(panel, col); else pause.appendChild(panel);
    paintPanel();
  }

  /* 위 메뉴줄에 배경음악 버튼을 붙입니다(좁은 화면은 아이콘만). */
  function mountChip() {
    var r = R; if (!r) return;
    var box = document.querySelector('.g-top .g-icons'); if (!box) return;
    var mq = window.matchMedia && matchMedia('(max-width: 820px)');
    var chip = r.chip(box, { solo: !!(mq && mq.matches) });
    if (chip && box.firstChild !== chip) box.insertBefore(chip, box.firstChild);
    if (mq && mq.addEventListener) mq.addEventListener('change', function (e) { chip.classList.toggle('solo', e.matches); });
  }

  function init(){
    mountPanel();mountChip();
    M.subscribe(function(){document.body.classList.toggle('muted',M.isMuted());paintPanel();});
    document.body.classList.toggle('muted',M.isMuted());
    if(window.MutationObserver)new MutationObserver(onState).observe(document.body,{attributes:true,attributeFilter:['data-state']});
    onState();if(A._audioActivated)A.unlockAudio();
  }
  if(document.body)init();else document.addEventListener('DOMContentLoaded',init);
})();
