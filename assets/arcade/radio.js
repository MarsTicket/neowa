/* 배경음악 설정/표시. 라디오라는 기존 이름은 호환용이며, 지금은 모든 곡을
   기본 테마는 로컬 전자 음색, 선택형 실내악은 같은 사이트의 CC0 단음을 사용합니다. 외부 음원 스트리밍·HTMLAudio는 사용하지 않습니다. */
(function (global) {
  'use strict';
  if (global.NeowaRadio || !global.NeowaAudio) return;
  var M = global.NeowaAudio, KEY_THEME = 'neowa_bgm_theme', CREDIT = '너와 아케이드 · 오리지널 편곡 / 실내악 단음: CC0';
  var THEMES = [
    { id: 'original', name: '게임별 테마', short: '게임별', note: '게임별 일렉트로닉 그루브' },
    { id: 'retro', name: '레트로', short: '레트로', note: '옛날 오락실 음색' },
    { id: 'modern', name: '실내악', short: '실내악', note: '현악 중심 리듬' },
    { id: 'chill', name: '피아노·칠', short: '피아노', note: '잔잔한 클래식 건반' }
  ];
  function themeInfo(id) { for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) return THEMES[i]; return THEMES[0]; }
  function validTheme(id) { return THEMES.some(function (t) { return id === t.id; }) ? id : null; }
  function get(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) {} }
  function gameId() { return global.Arcade && global.Arcade.cur && global.Arcade.cur.id || (location.pathname.split('/').filter(Boolean)[0] || 'hub').replace(/index\.html$/, 'hub'); }
  var S = {theme:validTheme(get(KEY_THEME,'original')) || 'original', game:gameId(), scene:document.body && document.body.getAttribute('data-state') || 'ready',
    style:null, mood:null, intensity:null, tempo:1, levels:0, key:null, preview:false, manualOff:false, uis:[], syncing:false};
  function emit() { S.uis.slice().forEach(function (ui) { try { ui.update(); } catch (e) {} }); }
  function key() { return [S.game, S.theme, S.style || ''].join('|'); }
  function track() {
    var sc = M.peekScore();
    if (sc && S.key === key() && sc.info) {
      var t = sc.info(); return {t:t.title,s:t.style,d:t.description,theme:S.theme};
    }
    var q=global.NeowaScore, style=S.theme === 'original' ? (S.style || q && q.games[S.game] || 'chill') : S.theme;
    var p=q && q.profiles[style]; return p ? {t:p.title,s:style,d:themeInfo(S.theme).note,theme:S.theme} : null;
  }
  function wanted() { return !S.manualOff && (S.scene === 'playing' || S.scene === 'paused' || S.scene === 'hub' || S.preview); }
  function shouldHear() { return wanted() && (S.scene !== 'paused' || S.preview) && M.canMusic(); }
  function applySettings(sc) {
    sc.setMood(S.mood); sc.setIntensity(S.intensity); sc.setTempo(S.tempo);
    for (var i=0; i<Math.min(3,S.levels); i++) sc.levelUp();
  }
  function reconcile(restart) {
    if (S.syncing) return;
    S.syncing = true;
    try {
      var sc = M.peekScore();
      if (!wanted()) { if (sc && sc.playing()) sc.stop(.16); S.key = null; return; }
      if (!shouldHear()) { if (sc && sc.playing()) sc.pause(true); return; }
      sc = M.getScore(); if (!sc) return;
      if (restart || !sc.playing() || S.key !== key()) {
        sc.play(S.game, S.theme, {style:S.style, restart:!!restart});
        if(sc.inspect().error){M.failScore(sc.inspect().error);S.key=null;return;}
        S.key = key(); applySettings(sc);
      } else sc.pause(false);
    } catch(e) { M.failScore(e); S.key=null; } finally { S.syncing = false; emit(); }
  }
  function safeScore(fn){try{return fn();}catch(e){M.failScore(e);S.key=null;return null;}}
  function setMusic(name, value) {
    S[name] = value;
    var sc = M.peekScore(); if (!sc || !sc.playing() || S.key !== key()) return;
    safeScore(function(){if (name === 'mood') sc.setMood(value); else if (name === 'intensity') sc.setIntensity(value); else if (name === 'tempo') sc.setTempo(value);});
  }
  var API = {
    themes:THEMES, credit:CREDIT,
    theme: function () { return S.theme; },
    track: function () { var t = track(); return t && {title:t.t,style:t.s,note:t.d,theme:t.theme}; },
    active: function () { return true; },
    playing: function () { var sc=M.peekScore(); return !!(shouldHear() && M.isRunning() && sc && sc.playing() && !sc.inspect().paused); },
    wantPlay: wanted,
    setTheme: function (id) {
      var v=validTheme(id); if (!v || v === S.theme) return;
      S.theme=v; set(KEY_THEME, v); reconcile(false);
    },
    // 사용자가 명시적으로 재생을 누르면 일시정지/시작 화면에서도 음악만 미리 들어볼 수 있습니다.
    play: function () { S.manualOff=false; S.preview=S.scene!=='playing' && S.scene!=='hub'; M.unlock(); reconcile(false); },
    pause: function () { S.manualOff=true; S.preview=false; reconcile(false); },
    stop: function (fade) { S.manualOff=true; S.preview=false; var sc=M.peekScore(); if (sc && sc.playing()) safeScore(function(){sc.stop(fade);}); S.key=null; emit(); },
    toggle: function () { if (API.playing()) API.pause(); else API.play(); },
    next: function () { API.play(); var sc=M.peekScore(); if (shouldHear() && sc && sc.playing()) safeScore(function(){sc.next();}); emit(); },
    prev: function () { API.play(); var sc=M.peekScore(); if (shouldHear() && sc && sc.playing() && sc.prev) safeScore(function(){sc.prev();}); emit(); },
    // 게임 시작/재시작은 reset() 직전과 직후에 한 번씩 연결합니다.
    prepareRound: function (id) {
      S.game=id || gameId(); S.mood=null; S.intensity=null; S.tempo=1; S.levels=0; S.preview=false;
      var sc=M.peekScore(); if(sc && sc.playing()) safeScore(function(){sc.stop(.08);}); S.key=null;
    },
    startRound: function (id, style) { if(id) S.game=id; if(style) S.style=style; S.scene='playing'; S.preview=false; closePop(); reconcile(true); },
    scene: function (id, state) {
      if(id) S.game=id; if (state !== S.scene) { S.preview=false; closePop(); }
      S.scene=state || 'ready'; reconcile(false);
    },
    mood: function (m) { setMusic('mood',m === 'danger' || m === 'boss' ? m : null); },
    intensity: function (n) { setMusic('intensity',n == null ? null : Math.max(0,Math.min(2,n|0))); },
    tempo: function (x) { setMusic('tempo',Math.max(.7,Math.min(1.45,Number(x)||1))); },
    style: function (sn) { S.style=sn || null; var sc=M.peekScore(); if (sc && sc.playing()) {safeScore(function(){sc.setStyle(S.style);S.key=key();});} emit(); },
    levelUp: function () { S.levels=Math.min(3,S.levels+1); var sc=M.peekScore(); if(sc && sc.playing() && S.key===key()) safeScore(function(){sc.levelUp();}); },
    duck: function (to,d) { var sc=M.peekScore(); if(sc && sc.playing()) safeScore(function(){sc.duck(to,d);}); },
    refresh: function () { M.refresh(); },
    inspect:function(){ var sc=M.peekScore(); return {scene:S.scene,theme:S.theme,game:S.game,manualOff:S.manualOff,preview:S.preview,playing:API.playing(),want:wanted(),score:sc?sc.inspect():null}; }
  };
  /* ---------- 화면(UI) ---------- */
  function css() {
    if (document.getElementById('nw-bgm-css')) return;
    var st = document.createElement('style'); st.id = 'nw-bgm-css';
    st.textContent =
      '.nw-bgm{display:inline-flex;align-items:center;gap:7px;height:44px;padding:0 10px;border-radius:14px;color:var(--sub,#aab0d4);font:inherit;font-size:13px;font-weight:700;background:none;border:0;cursor:pointer;max-width:190px}' +
      '.nw-bgm:hover{background:rgba(255,255,255,.06);color:var(--ink,#fff)}' +
      '.nw-bgm svg{width:20px;height:20px;flex:none}' +
      '.nw-bgm .nw-t{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:120px}' +
      '.nw-bgm .nw-eq{display:none;width:3px;height:12px;border-radius:2px;background:var(--accent,#5ee7ff)}' +
      '.nw-bgm.on .nw-eq{display:block;animation:nw-eq .9s ease-in-out infinite}' +
      '@keyframes nw-eq{0%,100%{transform:scaleY(.35)}50%{transform:scaleY(1)}}' +
      '.nw-bgm.solo{padding:0;width:44px;justify-content:center}' +
      '.nw-bgm.solo .nw-t{display:none}' +
      '.touch .nw-bgm.solo{width:52px}' +
      '.nw-pop{position:fixed;z-index:4000;width:284px;max-width:calc(100vw - 16px);max-height:calc(100vh - 16px);box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain;padding:12px;border-radius:16px;background:#111528;border:1px solid rgba(255,255,255,.14);box-shadow:0 18px 48px rgba(0,0,0,.6);color:#f4f5fb;font-size:13px;text-align:left}' +
      '.nw-pop[hidden]{display:none}' +
      '.nw-h{display:flex;align-items:center;justify-content:space-between;font-family:var(--f-num,system-ui);font-size:11px;letter-spacing:2px;color:#8b93bd;margin-bottom:8px}' +
      '.nw-x{border:0;background:none;color:#8b93bd;font-size:16px;line-height:1;padding:2px 4px;cursor:pointer}' +
      '.nw-themes{display:grid;grid-template-columns:1fr 1fr;gap:5px}' +
      '.nw-tb{border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);color:#c8cdea;border-radius:10px;padding:7px 4px;font:inherit;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap}' +
      '.nw-tb small{display:block;font-size:10px;font-weight:600;color:#8b93bd;margin-top:2px;letter-spacing:0}' +
      '.nw-tb.on{background:var(--accent,#5ee7ff);border-color:transparent;color:var(--accent-ink,#03161c)}' +
      '.nw-tb.on small{color:rgba(3,22,28,.7)}' +
      '.nw-now{display:flex;align-items:center;gap:8px;margin-top:10px;padding-top:10px;border-top:1px solid rgba(255,255,255,.1)}' +
      '.nw-now .nw-nt{flex:1;min-width:0}' +
      '.nw-now b{display:block;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '.nw-now span{display:block;font-size:11px;color:#8b93bd;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '.nw-btns{display:flex;gap:2px;flex:none}' +
      '.nw-sq{width:32px;height:32px;border-radius:9px;border:0;background:rgba(255,255,255,.08);color:#f4f5fb;display:grid;place-items:center;cursor:pointer;padding:0}' +
      '.nw-sq:hover{background:rgba(255,255,255,.16)}.nw-sq svg{width:16px;height:16px}' +
      '.nw-sq[hidden]{display:none}' +
      '.g-top .nw-bgm,.g-panel .nw-bgm{height:44px;border-radius:14px}' +
      '.g-top .nw-bgm.solo,.g-panel .nw-bgm.solo{width:44px;min-width:44px;padding:0}' +
      '.touch .g-top .nw-bgm,.touch .g-panel .nw-bgm{height:52px}' +
      '.touch .g-top .nw-bgm.solo,.touch .g-panel .nw-bgm.solo{width:52px;min-width:52px}' +
      '.nw-credit{margin-top:8px;font-size:10px;line-height:1.4;color:#6f7699}' +
      '.nw-credit a{color:#8b93bd;text-decoration:underline}' +
      '.nw-block{margin-top:10px;width:100%}' +
      '.nw-block .nw-themes{gap:4px}' +
      '.nw-block .nw-tb{font-size:11px;padding:6px 2px}' +
      '.nw-block .nw-tb small{display:none}' +
      '.nw-block .nw-now{margin-top:8px;padding-top:8px}' +
      '.nw-toast{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:4500;background:rgba(12,16,32,.94);border:1px solid rgba(255,255,255,.14);color:#f4f5fb;padding:9px 14px;border-radius:12px;font-size:12px;font-weight:700;pointer-events:none;opacity:0;transition:opacity .25s}' +
      '.nw-toast.on{opacity:1}' +
      '.nw-settings{display:grid;gap:7px;margin-top:10px;padding-top:10px;border-top:1px solid rgba(255,255,255,.1)}.nw-settings label{display:grid;grid-template-columns:64px minmax(0,1fr) 24px;gap:5px;align-items:center;font-size:12px;color:#c8cdea}.nw-settings input{width:100%;min-width:0;accent-color:var(--accent,#5ee7ff)}.nw-settings b{text-align:right}.nw-global-mute{width:100%;font-size:12px;font-weight:800}';
    document.head.appendChild(st);
  }

  var ICON_NOTE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l10-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="16" cy="16" r="3"/></svg>';
  var SVG_PREV = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h2v14H7zM20 5v14L9 12z"/></svg>';
  var SVG_NEXT = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M15 5h2v14h-2zM4 5v14l11-7z"/></svg>';
  var SVG_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4v16l13-8z"/></svg>';
  var SVG_STOP = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/></svg>';

  function gameState() { return document.body.getAttribute('data-state'); } // 게임 화면이 아니면 null
  function toast(msg) {
    if (gameState() === 'playing') return; // 하는 중에는 어떤 알림도 판을 가리지 않게
    css();
    var t = document.getElementById('nw-bgm-toast');
    if (!t) { t = document.createElement('div'); t.id = 'nw-bgm-toast'; t.className = 'nw-toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(t._h);
    t._h = setTimeout(function () { t.classList.remove('on'); }, 2600);
  }

  /* 테마 버튼 묶음 + 지금 곡 + 앞뒤 버튼을 담은 한 덩어리. where: 'pop' | 'block' */
  function body(where) {
    var box = document.createElement('div');
    var themes = document.createElement('div'); themes.className = 'nw-themes'; themes.setAttribute('role', 'group'); themes.setAttribute('aria-label', '배경음악 종류');
    THEMES.forEach(function (th) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'nw-tb'; b.setAttribute('data-nw-theme', th.id);
      b.innerHTML = th.name + (where === 'pop' ? '<small>' + th.note + '</small>' : '');
      b.addEventListener('click', function (e) { e.stopPropagation(); API.setTheme(th.id); });
      themes.appendChild(b);
    });
    box.appendChild(themes);

    var now = document.createElement('div'); now.className = 'nw-now';
    var txt = document.createElement('div'); txt.className = 'nw-nt';
    var b = document.createElement('b'); var s = document.createElement('span');
    txt.appendChild(b); txt.appendChild(s);
    var btns = document.createElement('div'); btns.className = 'nw-btns';
    var pv = document.createElement('button'); pv.type = 'button'; pv.className = 'nw-sq'; pv.setAttribute('aria-label', '이전 곡'); pv.innerHTML = SVG_PREV;
    var pp = document.createElement('button'); pp.type = 'button'; pp.className = 'nw-sq'; pp.setAttribute('aria-label', '재생/멈춤'); pp.innerHTML = SVG_PLAY;
    var nx = document.createElement('button'); nx.type = 'button'; nx.className = 'nw-sq'; nx.setAttribute('aria-label', '다음 곡'); nx.innerHTML = SVG_NEXT;
    pv.addEventListener('click', function (e) { e.stopPropagation(); API.prev(); });
    pp.addEventListener('click', function (e) { e.stopPropagation(); API.toggle(); });
    nx.addEventListener('click', function (e) { e.stopPropagation(); API.next(); });
    btns.appendChild(pv); btns.appendChild(pp); btns.appendChild(nx);
    now.appendChild(txt); now.appendChild(btns);
    box.appendChild(now);

    var credit = document.createElement('div'); credit.className = 'nw-credit';
    credit.textContent = CREDIT;
    box.appendChild(credit);

    // 홈에서도 볼륨과 음소거를 바꿀 수 있습니다. 게임의 설정 칸과 같은 저장 값을 사용합니다.
    var homeSettings = null, muteButton = null;
    if (where === 'pop' && gameState() == null) {
      homeSettings = document.createElement('div'); homeSettings.className = 'nw-settings';
      ['sfx', 'bgm'].forEach(function (kind) {
        var label = document.createElement('label');
        label.innerHTML = '<span>' + (kind === 'sfx' ? '효과음' : '배경음악') + '</span><input type="range" min="0" max="100" step="5" data-nw-volume="' + kind + '" aria-label="' + (kind === 'sfx' ? '효과음' : '배경음악') + ' 크기"><b></b>';
        var input = label.querySelector('input');
        input.addEventListener('input', function () { var v=+input.value; if (M.isMuted() && v > 0) M.setMuted(false); M.volume(kind, v); });
        input.addEventListener('change', function () { if (kind === 'sfx') M.playEffect('select', 1, 0, 'hub'); });
        homeSettings.appendChild(label);
      });
      muteButton = document.createElement('button'); muteButton.type = 'button'; muteButton.className = 'nw-sq nw-global-mute';
      muteButton.addEventListener('click', function () { M.setMuted(!M.isMuted()); if (!M.isMuted()) M.playEffect('click', 1, 0, 'hub'); });
      homeSettings.appendChild(muteButton); box.appendChild(homeSettings);
    }

    var ui = {
      update: function () {
        var cur = S.theme, tr = track(), info = themeInfo(cur), live = API.playing();
        var tbs = themes.querySelectorAll('[data-nw-theme]');
        for (var i = 0; i < tbs.length; i++) {
          var on = tbs[i].getAttribute('data-nw-theme') === cur;
          tbs[i].classList.toggle('on', on); tbs[i].setAttribute('aria-pressed', on ? 'true' : 'false');
        }
        b.textContent = tr ? (live ? '♪ ' : '') + tr.t : info.name;
        s.textContent = M.isMuted() || M.volume('bgm') === 0 ? '소리 설정 꺼짐' : (live ? '재생 중 · ' + info.name : S.scene === 'paused' && !S.preview ? '일시정지 · 눌러 들어 보기' : '눌러 재생 · ' + info.note);
        pp.innerHTML = live ? SVG_STOP : SVG_PLAY;
        pp.setAttribute('aria-label', live ? '배경음악 멈춤' : '배경음악 재생');
        pv.setAttribute('aria-label', '이전 편곡'); nx.setAttribute('aria-label', '다음 편곡');
        if (homeSettings) {
          homeSettings.querySelectorAll('input').forEach(function (input) { var v = M.volume(input.getAttribute('data-nw-volume')); input.value = v; input.nextSibling.textContent = v; });
          muteButton.textContent = M.isMuted() ? '모든 소리 켜기' : '모든 소리 끄기';
          muteButton.setAttribute('aria-pressed', M.isMuted() ? 'true' : 'false');
        }
      }
    };
    S.uis.push(ui);
    ui.update();
    return box;
  }

  var pop = null, popOwner = null;
  function closePop() {
    if (pop) pop.hidden = true;
    if (popOwner) { popOwner.setAttribute('aria-expanded', 'false'); popOwner.classList.remove('is-open'); }
    popOwner = null;
  }
  function openPop(btn) {
    css();
    if (!pop) {
      pop = document.createElement('div'); pop.className = 'nw-pop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', '배경음악 설정');
      pop.setAttribute('data-nostart', '');
      pop.innerHTML = '<div class="nw-h"><span>BGM · 배경음악</span></div>';
      pop.insertBefore(body('pop'), pop.firstChild.nextSibling);
      var x = document.createElement('button'); x.type = 'button'; x.className = 'nw-x'; x.setAttribute('aria-label', '닫기'); x.textContent = '✕';
      x.addEventListener('click', function (e) { e.stopPropagation(); closePop(); });
      pop.querySelector('.nw-h').appendChild(x);
      pop.addEventListener('click', function (e) { e.stopPropagation(); });
      pop.addEventListener('keydown', function (e) { e.stopPropagation(); });
      document.body.appendChild(pop);
      document.addEventListener('pointerdown', function (e) {
        if (!pop || pop.hidden) return;
        if (pop.contains(e.target) || (popOwner && popOwner.contains(e.target))) return;
        closePop();
      }, true);
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && pop && !pop.hidden) { var owner = popOwner; e.preventDefault(); e.stopPropagation(); closePop(); if (owner) owner.focus(); } }, true);
    }
    if (popOwner === btn && !pop.hidden) { closePop(); return; }
    closePop();
    pop.hidden = false;
    popOwner = btn;
    btn.setAttribute('aria-expanded', 'true');
    btn.classList.add('is-open');
    positionPop(btn);
  }
  function positionPop(btn) {
    if (!pop) return;
    var r = btn.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
    var left = Math.min(window.innerWidth - w - 8, Math.max(8, r.right - w));
    var top = r.bottom + 8;
    if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 8);
    pop.style.left = Math.round(left) + 'px';
    pop.style.top = Math.round(Math.max(8,Math.min(top,window.innerHeight-h-8))) + 'px';
  }
  window.addEventListener('resize', function () { if (pop && !pop.hidden && popOwner) positionPop(popOwner); });

  /* 게임 위 메뉴줄에 붙는 버튼. 좁은 화면에서는 아이콘만(solo) */
  API.chip = function (parent, opts) {
    if (!parent) return null;
    css();
    opts = opts || {};
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'nw-bgm' + (opts.solo ? ' solo' : '');
    btn.setAttribute('aria-label', '배경음악 설정'); btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = ICON_NOTE + '<i class="nw-eq"></i><span class="nw-t"></span>';
    btn.addEventListener('click', function (e) { e.stopPropagation(); openPop(btn); });
    parent.appendChild(btn);
    var ui = {
      update: function () {
        var tr = track(), on = API.playing(), info = themeInfo(S.theme);
        btn.classList.toggle('on', on);
        var t = btn.querySelector('.nw-t');
        t.textContent = tr ? tr.t : info.name;
        btn.title = '배경음악: ' + (tr ? tr.t : info.name) + (on ? ' · 재생 중' : ' · 설정');
      }
    };
    S.uis.push(ui); ui.update();
    return btn;
  };

  /* 일시정지 화면 '소리 설정' 칸에 붙는 덩어리 (테마 고르기 + 곡명) */
  API.block = function (parent) {
    if (!parent) return null;
    css();
    var box = document.createElement('div'); box.className = 'nw-block'; box.setAttribute('data-nostart', '');
    box.appendChild(body('block'));
    box.addEventListener('click', function (e) { e.stopPropagation(); });
    parent.appendChild(box);
    return box;
  };

  API.toast = toast;

  M.subscribe(function () { reconcile(false); });
  global.addEventListener('storage', function (e) {
    if (e.key !== KEY_THEME && e.key != null) return;
    var v = validTheme(get(KEY_THEME, 'original')) || 'original';
    if (S.theme !== v) { S.theme = v; reconcile(false); }
  });
  window.NeowaRadio = API;
})(window);
