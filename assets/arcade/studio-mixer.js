/* 너와 아케이드 공통 믹서: 게임·홈 모두 한 AudioContext, 별도 효과음/음악 버스.
   기존 저장 설정은 그대로 읽고, 실제 사용자 동작 전에는 오디오 장치를 만들지 않습니다. */
(function (global) {
  'use strict';
  if (global.NeowaAudio) return;
  var ctx = null, master, sfxBus, musicBus, compressor, limiter, ceiling, effects = null, score = null;
  var activated = !!(global.Arcade && global.Arcade._audioActivated), focusLost = false, closing = false, resumePending = false;
  var listeners = [], custom = [], primedGame = null, primeToken = 0, ctxFailed = false, fxFailed = false, musicFailed = false, lastError = '', played = 0, muted, vs, vm;
  function get(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) {} }
  function volume(v, d) { var n = Number(v); return isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : d; }
  function load() { muted = get('neowa_mute', '0') === '1'; vs = volume(get('neowa_vol_sfx', '80'), 80); vm = volume(get('neowa_vol_bgm', '50'), 50); }
  load();
  var refSfx = Math.pow(.8, 1.55), refMusic = Math.pow(.5, 1.55);
  function sfxLevel() { return Math.min(1.40, 1.05 * Math.pow(vs / 100, 1.55) / refSfx); }
  function musicLevel() { return Math.min(.93, .50 * Math.pow(vm / 100, 1.55) / refMusic); }
  function blocked() { return closing || document.hidden || focusLost; }
  function emit() { listeners.slice().forEach(function (fn) { try { fn(); } catch (e) {} }); }
  function ramp(p, v, t) {
    if (!ctx || !p) return;
    var now = ctx.currentTime;
    try {
      if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(now);
      else { p.cancelScheduledValues(now); p.setValueAtTime(p.value, now); }
      p.linearRampToValueAtTime(v, now + (t || .035));
    } catch (e) { p.value = v; }
  }
  function gainRefresh() {
    if (!ctx) return;
    ramp(master.gain, muted || blocked() ? 0 : 1, .035);
    ramp(sfxBus.gain, sfxLevel(), .045);
    ramp(musicBus.gain, musicLevel(), .08);
  }
  function ensure() {
    if (ctx) return ctx;
    if (ctxFailed || !activated || muted || (!vs && !vm) || blocked()) return null;
    var C = global.AudioContext || global.webkitAudioContext;
    if (!C) { ctxFailed=true; lastError='Web Audio 미지원';return null; }
    try {
      try { ctx = new C({ latencyHint: 'interactive' }); } catch (e) { ctx = new C(); }
      master = ctx.createGain(); sfxBus = ctx.createGain(); musicBus = ctx.createGain();
      compressor = ctx.createDynamicsCompressor(); limiter = ctx.createWaveShaper(); ceiling = ctx.createGain();
      master.gain.value = muted ? 0 : 1; sfxBus.gain.value = sfxLevel(); musicBus.gain.value = musicLevel();
      compressor.threshold.value = -13; compressor.knee.value = 8; compressor.ratio.value = 5;
      compressor.attack.value = .004; compressor.release.value = .15;
      // 평상시에는 선형, 순간 겹침의 가장 큰 피크만 부드럽게 눌러 디지털 클리핑 방지.
      var curve = new Float32Array(4097);
      for (var i = 0; i < curve.length; i++) {
        var x = i * 2 / (curve.length - 1) - 1, a = Math.abs(x);
        curve[i] = a <= .74 ? x : (x < 0 ? -1 : 1) * (.74 + .23 * (1 - Math.exp(-(a - .74) / .14)));
      }
      limiter.curve = curve; limiter.oversample = '2x'; ceiling.gain.value = .96;
      sfxBus.connect(master); musicBus.connect(master); master.connect(compressor); compressor.connect(limiter); limiter.connect(ceiling); ceiling.connect(ctx.destination);
      ctx.addEventListener ? ctx.addEventListener('statechange', emit) : (ctx.onstatechange = emit);
    } catch (error) {
      lastError = String(error && error.message || error);
      try { if (ctx && ctx.close) ctx.close(); } catch (e2) {}
      ctx = null;ctxFailed=true;return null;
    }
    return ctx;
  }
  function resume(trusted) {
    var c = ensure(); if (!c || blocked() || muted || (!vs && !vm) || c.state === 'running' || c.state === 'closed' || (resumePending&&!trusted)) return c;
    try {
      resumePending = true;
      var promise = c.resume();
      if (promise && promise.then) promise.then(function () { resumePending = false; if (ctx === c) { gainRefresh(); if (blocked()) suspend(); emit(); } }, function () { resumePending = false; emit(); });
      else resumePending = false;
    } catch (e) { resumePending = false; }
    return c;
  }
  function unlock(e) {
    if (e && e.isTrusted === false) return false;
    // Recover from a temporary allocation/audio error on the next real gesture,
    // never recreate a failed renderer every game frame.
    if(e&&e.isTrusted) { ctxFailed=false;fxFailed=false;musicFailed=false; }
    if (e || (global.navigator.userActivation && global.navigator.userActivation.isActive) || (global.Arcade && global.Arcade._audioActivated)) activated = true;
    if (!activated || blocked()) return false;
    var c=resume(!!(e&&e.isTrusted));emit();return !!c;
  }
  function failed(kind,error) {
    lastError=String(error && error.message || error || '오디오 재생 실패');
    if (kind==='score') {
      musicFailed=true; var old=score;score=null;
      try { if(old)old.destroy(); } catch(e) {}
    } else {
      fxFailed=true; primedGame=null;primeToken++;var fx=effects;effects=null;
      try {if(fx)fx.destroy();} catch(e) {}
    }
  }
  function getEffects() {
    if(fxFailed)return null;
    var c = ensure(); if (!c || !global.NeowaEffects) return null;
    if (!effects) {
      try {
        effects = global.NeowaEffects.create(c, sfxBus, { maxVoices: 8 });
        custom.forEach(function (item) { effects.register(item[0], item[1]); });
      } catch(e){failed('effects',e);return null;}
    }
    return effects;
  }
  function prepareEffects(id) {
    if (!activated || muted || !vs || blocked() || primedGame === id) return;
    primedGame = id;
    var token = ++primeToken, names = ['click','start','tap','place','hit','shoot','jump','drop','coin','over','win','select'];
    function schedule() {
      if (global.requestIdleCallback) global.requestIdleCallback(next, {timeout:300});
      else global.setTimeout(next, 90);
    }
    function next() {
      if (token !== primeToken || blocked() || muted || !vs || !names.length) { if (token===primeToken && names.length) primedGame=null; return; }
      var fx=getEffects(); try { if (fx) fx.prime(id,[names.shift()]); else { primedGame=null; return; } } catch(e){failed('effects',e);return;}
      if (names.length) schedule();
    }
    schedule();
  }
  function getScore() {
    if(musicFailed)return null;
    var c = ensure(); if (!c || !global.NeowaScore) return null;
    if (!score) { try {score = global.NeowaScore.create(c, musicBus); score.setLevel(1);}catch(e){failed('score',e);return null;} }
    return score;
  }
  function suspend() {
    if (!ctx) return;
    gainRefresh();
    if (effects) api.stopEffects(.02);
    if (score) try{score.pause(true);}catch(e){failed('score',e);}
    try { var p = ctx.suspend(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
    emit();
  }
  function visibility() { if (document.hidden) suspend(); else if (!focusLost) { resume(); gainRefresh(); emit(); } }
  function destroy() {
    closing = true; primeToken++; primedGame=null;
    if (score) try{score.destroy();}catch(e){} if (effects) try{effects.destroy();}catch(e){}
    var c = ctx; ctx = score = effects = null; resumePending = false;
    try { if (c && c.close) { var p = c.close(); if (p && p.catch) p.catch(function () {}); } } catch (e) {}
    activated=false;ctxFailed=false;fxFailed=false;musicFailed=false;if(global.Arcade)global.Arcade._audioActivated=false;
  }
  ['pointerdown', 'touchend', 'keydown'].forEach(function (ev) { global.addEventListener(ev, unlock, {capture:true,passive:true}); });
  document.addEventListener('visibilitychange', visibility);
  global.addEventListener('blur', function () { focusLost = true; suspend(); });
  global.addEventListener('focus', function () { focusLost = false; visibility(); });
  global.addEventListener('pagehide', destroy);
  global.addEventListener('pageshow', function (e) { if (e.persisted) { closing = false; focusLost = false; load(); emit(); } });
  global.addEventListener('storage', function (e) { if (!e.key || /^(neowa_mute|neowa_vol_sfx|neowa_vol_bgm)$/.test(e.key)) api.refresh(); });
  var api = {
    unlock: unlock, isMuted: function () { return muted; },
    setMuted: function (v) {
      muted = !!v; set('neowa_mute', muted ? '1' : '0'); gainRefresh();
      if (muted) { if (effects) api.stopEffects(.035); if(score)try{score.pause(true);}catch(e){failed('score',e);} }
      else resume();
      emit();
    },
    volume: function (kind, value) {
      var music = kind === 'bgm'; if (value == null) return music ? vm : vs;
      value = volume(value, music ? vm : vs);
      if (music) { vm = value; set('neowa_vol_bgm', value); if (!vm && score) try{score.pause(true);}catch(e){failed('score',e);} }
      else { vs = value; set('neowa_vol_sfx', value); if (!vs && effects) api.stopEffects(.03); }
      if (!muted) resume(); gainRefresh(); emit(); return value;
    },
    playEffect: function (name, pitch, pan, id) {
      if (!activated || muted || !vs || blocked()) return false;
      var fx = getEffects(); if (!fx) return false;
      try{var ok=fx.play(name,pitch,pan,id||'hub');if(ok)played++;return ok;}catch(e){failed('effects',e);return false;}
    },
    register: function (name, notes) {
      if (typeof name !== 'string' || custom.length >= 32) return false;
      if (!custom.some(function (item) { return item[0] === name; })) custom.push([name, notes]);
      try{return effects ? effects.register(name,notes):true;}catch(e){failed('effects',e);return false;}
    },
    listEffects: function () { return effects ? effects.list() : global.NeowaEffects && global.NeowaEffects.names ? global.NeowaEffects.names.slice() : custom.map(function (x) { return x[0]; }); },
    stopEffects:function(fade){if(effects)try{effects.stopAll(fade);}catch(e){failed('effects',e);}},
    failScore:function(e){failed('score',e);},
    prepareEffects:prepareEffects, getScore: getScore, peekScore: function () { return score; },
    canMusic: function () { return activated && !muted && vm > 0 && !blocked(); },
    isRunning: function () { return !!ctx && ctx.state === 'running' && !blocked(); },
    refresh: function () { load(); if (muted || !vs) { if (effects) api.stopEffects(.02); } if (muted || !vm) { if (score) try{score.pause(true);}catch(e){failed('score',e);} } if (!muted) resume(); gainRefresh(); emit(); },
    subscribe: function (fn) { if (typeof fn === 'function') listeners.push(fn); return fn; },
    inspect: function () { return { activated: activated, context: ctx ? ctx.state : 'none', contexts: ctx ? 1 : 0, muted: muted, sfx: vs, bgm: vm, sfxGain: sfxLevel(), bgmGain: musicLevel(), hidden: document.hidden, focusLost: focusLost, played: played, error: lastError, effects: effects ? effects.inspect() : null, score: score ? score.inspect() : null }; }
  };
  global.NeowaAudio = api;
})(window);
