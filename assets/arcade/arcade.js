/* 너와 아케이드: 게임 공통 엔진 (저장, 사운드, 이펙트, 화면 상태, 무대 크기) */
(function () {
  'use strict';
  var A = window.Arcade = {};

  /* ---------- 저장 ---------- */
  A.get = function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } };
  A.set = function (k, v) { try { localStorage.setItem(k, String(v)); } catch (e) {} };
  A.getInt = function (k) { return parseInt(A.get(k, '0'), 10) || 0; };
  A.fmt = function (n) { return Math.floor(n).toLocaleString('ko-KR'); };

  /* ---------- 사운드 ----------
     효과음·배경음악 엔진은 assets/arcade/sound.js 에 있고, 이 파일 맨 아래에서 불러옵니다.
     불러오기 전(또는 실패했을 때)에도 게임이 멈추지 않도록 빈 함수를 먼저 둡니다. */
  var muted = A.get('neowa_mute', '0') === '1';
  A._audioRegistrations = []; A._audioMusic = {}; A._audioActivated = false;
  function earlyGesture(e) { if (e.isTrusted !== false) A._audioActivated = true; }
  ['pointerdown','touchend','keydown'].forEach(function (ev) { window.addEventListener(ev, earlyGesture, { capture:true, passive:true }); });
  A.sfx = function () {};
  A.sfx.add = function (n, notes) { if (A._audioRegistrations.length < 32) A._audioRegistrations.push([n,notes]); };
  A.sfx.list = function () { return []; };
  A.music = { play: function () {}, stop: function () {}, paused: function () {}, prepareRound: function () {}, startRound: function () {}, levelUp: function () {},
    intensity: function (x) { A._audioMusic.intensity=x; }, tempo: function (x) { A._audioMusic.tempo=x; }, style: function (x) { A._audioMusic.style=x; }, mood: function (x) { A._audioMusic.mood=x; }, isOn: function () { return false; } };
  A.isMuted = function () { return muted; };
  A.setMuted = function (m) { muted = !!m; A.set('neowa_mute', muted ? '1' : '0'); document.body.classList.toggle('muted', muted); };
  A.unlockAudio = function () {};
  A.vibrate = function (p) { try { if (navigator.vibrate && A.get('neowa_haptic', '1') === '1') navigator.vibrate(p); } catch (e) {} };

  /* ---------- 수학 ---------- */
  A.rand = function (a, b) { return a + Math.random() * (b - a); };
  A.irand = function (a, b) { return Math.floor(A.rand(a, b + 1)); };
  A.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  A.lerp = function (a, b, t) { return a + (b - a) * t; };
  A.pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };

  /* ---------- 한 화면 2인 모드 ----------
     시작 화면의 [data-mode] 버튼(0=혼자, 1=둘이서)을 연결합니다. 둘이서면 body에 'duo' 클래스.
     labels: { solo: [hA, hB, hC 이름], duo: [...] } → 점수판 이름표를 모드에 맞게 바꿈
     반환값: 지금 둘이서 모드인지 알려 주는 함수 */
  A.duo = function (id, labels, onChange) {
    var key = 'neowa_' + id + '_mode', on = A.get(key, '0') === '1', btns = document.querySelectorAll('[data-mode]');
    function paint() {
      for (var i = 0; i < btns.length; i++) btns[i].classList.toggle('on', (btns[i].getAttribute('data-mode') === '1') === on);
      document.body.classList.toggle('duo', on);
      if (labels) ['hA', 'hB', 'hC'].forEach(function (hid, k) {
        var v = document.getElementById(hid), lb = v && v.parentNode.querySelector('.h-lb'), txt = (on ? labels.duo : labels.solo)[k];
        if (lb && txt != null) lb.textContent = txt;
      });
    }
    for (var i = 0; i < btns.length; i++) btns[i].addEventListener('click', function (e) {
      e.stopPropagation(); on = this.getAttribute('data-mode') === '1'; A.set(key, on ? '1' : '0'); A.sfx('click'); paint(); if (onChange) onChange(on);
    });
    paint();
    return function () { return on; };
  };

  /* ---------- 세로 화면(540x960) 공통 자리 ----------
     판이 있는 퍼즐·보드 게임이 같은 자리에 같은 크기로 그리도록 쓰는 값입니다. (기준: docs/GAME_GUIDE.md 7-3)
     INFO 안내 한 줄의 가운데 높이 / MID 판의 가운데 높이 / WIDE 판의 최대 폭 / row(n) 아래 버튼 n개의 [x, y, w, h] */
  A.ui = {
    INFO: 118, MID: 498, WIDE: 512,
    row: function (n) {
      var gap = 10, w = n === 1 ? 240 : (512 - gap * (n - 1)) / n, x0 = n === 1 ? 150 : 14, out = [];
      for (var i = 0; i < n; i++) out.push([x0 + i * (w + gap), 872, w, 60]);
      return out;
    },
    hit: function (p, b) { return p.x >= b[0] && p.x <= b[0] + b[2] && p.y >= b[1] && p.y <= b[1] + b[3]; }
  };

  /* ---------- 스프라이트 캐시: 빛 번짐(shadowBlur)은 한 번만 그려 둡니다 ---------- */
  var sprites = {};
  A.sprite = function (key, w, h, draw) {
    if (sprites[key]) return sprites[key];
    var s = 2, c = document.createElement('canvas');
    c.width = Math.ceil(w * s); c.height = Math.ceil(h * s);
    var x = c.getContext('2d'); x.scale(s, s); draw(x, w, h);
    c.w = w; c.h = h; sprites[key] = c; return c;
  };
  /* ---------- 그림 파일 스프라이트 ----------
     A.art(키, 주소, w, h, 대체그리기, 색덮기): 게임 그림 파일(webp/png)을 불러와
     A.sprite 와 똑같이 쓸 수 있는 캔버스로 돌려줍니다. 그림이 도착하기 전(또는 실패하면)
     대체그리기가 그린 그림이 그대로 남으므로 게임은 예전 모습으로 계속 돌아갑니다. */
  var arts = {};
  A.art = function (key, src, w, h, fallback, tint) {
    if (arts[key]) return arts[key];
    var s = 2, c = document.createElement('canvas');
    c.width = Math.ceil(w * s); c.height = Math.ceil(h * s);
    var x = c.getContext('2d'); x.scale(s, s);
    if (fallback) { try { fallback(x, w, h); } catch (e) {} }
    c.w = w; c.h = h; c.ready = false;
    var img = new Image();
    img.onload = function () {
      var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
      if (!iw || !ih) return;
      var k = Math.min(c.width / iw, c.height / ih), dw = iw * k, dh = ih * k;
      try {
        x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height);
        x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
        x.drawImage(img, (c.width - dw) / 2, (c.height - dh) / 2, dw, dh);
        if (tint) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = tint; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'source-over'; }
        c.ready = true;
        if (A.onArt) A.onArt(key);
      } catch (e) {}
    };
    img.src = src;
    arts[key] = c; return c;
  };
  A.draw = function (ctx, spr, x, y, scale, rot) {
    var w = spr.w * (scale || 1), h = spr.h * (scale || 1);
    if (rot) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.drawImage(spr, -w / 2, -h / 2, w, h); ctx.restore(); }
    else ctx.drawImage(spr, x - w / 2, y - h / 2, w, h);
  };
  A.glowDot = function (color, r) {
    return A.sprite('dot' + color + r, r * 6, r * 6, function (x, w) {
      var g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      g.addColorStop(0, '#fff'); g.addColorStop(0.18, color); g.addColorStop(0.45, hexA(color, 0.35)); g.addColorStop(1, hexA(color, 0));
      x.fillStyle = g; x.fillRect(0, 0, w, w);
    });
  };
  function hexA(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  A.hexA = hexA;
  A.rr = function (x, px, py, w, h, r) {
    x.beginPath(); x.moveTo(px + r, py); x.arcTo(px + w, py, px + w, py + h, r); x.arcTo(px + w, py + h, px, py + h, r);
    x.arcTo(px, py + h, px, py, r); x.arcTo(px, py, px + w, py, r); x.closePath();
  };

  /* ---------- 이펙트: 파티클, 충격파, 점수 글자, 화면 흔들림 ---------- */
  A.FX = function () { this.p = []; this.rings = []; this.texts = []; this.sk = 0; this.skA = 0; this.flash = 0; this.flashC = '#fff'; };
  A.FX.prototype = {
    burst: function (x, y, color, n, spd, life, size) {
      for (var i = 0; i < n; i++) {
        var a = Math.random() * Math.PI * 2, s = spd * (0.25 + Math.random() * 0.75);
        this.p.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: life * (0.5 + Math.random() * 0.5), max: life, c: color, r: (size || 3) * (0.6 + Math.random() * 0.8) });
      }
      if (this.p.length > 700) this.p.splice(0, this.p.length - 700);
    },
    spark: function (x, y, color, vx, vy, life, size) {
      this.p.push({ x: x, y: y, vx: vx, vy: vy, life: life, max: life, c: color, r: size || 2 });
    },
    ring: function (x, y, color, r, life) { this.rings.push({ x: x, y: y, c: color, r: r, life: life, max: life }); },
    text: function (x, y, str, color, size) { this.texts.push({ x: x, y: y, s: str, c: color || '#fff', z: size || 20, life: 0.9, max: 0.9 }); },
    shake: function (a, t) { this.skA = Math.max(this.skA, a); this.sk = Math.max(this.sk, t || 0.25); },
    flashIt: function (c, a) { this.flashC = c; this.flash = Math.max(this.flash, a || 0.5); },
    clear: function () { this.p.length = 0; this.rings.length = 0; this.texts.length = 0; this.sk = 0; this.flash = 0; },
    update: function (dt) {
      var i, q;
      for (i = this.p.length - 1; i >= 0; i--) {
        q = this.p[i]; q.life -= dt;
        if (q.life <= 0) { this.p.splice(i, 1); continue; }
        q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 1 - 2.2 * dt; q.vy *= 1 - 2.2 * dt;
      }
      for (i = this.rings.length - 1; i >= 0; i--) { q = this.rings[i]; q.life -= dt; if (q.life <= 0) this.rings.splice(i, 1); }
      for (i = this.texts.length - 1; i >= 0; i--) { q = this.texts[i]; q.life -= dt; q.y -= 40 * dt; if (q.life <= 0) this.texts.splice(i, 1); }
      if (this.sk > 0) { this.sk -= dt; if (this.sk <= 0) this.skA = 0; }
      if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 2.5);
    },
    offset: function () {
      if (this.sk <= 0) return [0, 0];
      var a = this.skA * Math.min(1, this.sk * 4);
      return [(Math.random() * 2 - 1) * a, (Math.random() * 2 - 1) * a];
    },
    draw: function (ctx) {
      var i, q, t;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      var hot = this.p.length < 320;
      for (i = 0; i < this.p.length; i++) {
        q = this.p[i]; t = q.life / q.max;
        ctx.globalAlpha = t;
        A.draw(ctx, A.glowDot(q.c, 4), q.x, q.y, (q.r / 4) * (0.5 + t * 0.5));
        // 막 튄 불티는 하얀 심지를 더해 더 뜨겁게 보이게 (입자가 많을 땐 생략)
        if (hot && t > 0.6) { ctx.globalAlpha = (t - 0.6) * 2; A.draw(ctx, A.glowDot('#ffffff', 4), q.x, q.y, q.r / 8); }
      }
      for (i = 0; i < this.rings.length; i++) {
        q = this.rings[i]; t = 1 - q.life / q.max;
        var rr = q.r * (0.2 + (1 - (1 - t) * (1 - t)) * 0.8); // 처음엔 빠르게, 끝에선 느리게 퍼짐
        ctx.strokeStyle = q.c;
        ctx.globalAlpha = (1 - t) * 0.22; ctx.lineWidth = 12 * (1 - t) + 2; ctx.beginPath(); ctx.arc(q.x, q.y, rr, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = (1 - t) * 0.85; ctx.lineWidth = 2.5 * (1 - t) + 0.8; ctx.beginPath(); ctx.arc(q.x, q.y, rr, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
      ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (i = 0; i < this.texts.length; i++) {
        q = this.texts[i]; t = q.life / q.max;
        var age = q.max - q.life, pop = age < 0.12 ? 1.35 - age / 0.12 * 0.35 : 1; // 튀어나왔다 자리 잡는 글자
        ctx.globalAlpha = Math.min(1, t * 2.5);
        ctx.save(); ctx.translate(q.x, q.y); if (pop !== 1) ctx.scale(pop, pop);
        ctx.font = '700 ' + q.z + 'px "Chakra Petch", system-ui, sans-serif'; ctx.lineJoin = 'round';
        ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.strokeText(q.s, 0, 1);
        ctx.fillStyle = q.c; ctx.fillText(q.s, 0, 0);
        ctx.restore();
      }
      ctx.restore();
    },
    drawFlash: function (ctx, W, H) {
      if (this.flash <= 0) return;
      ctx.save(); ctx.globalAlpha = this.flash * 0.6; ctx.fillStyle = this.flashC; ctx.fillRect(0, 0, W, H); ctx.restore();
    }
  };

  /* ---------- 게임오버 결과 카드: 저장·공유 ----------
     게임마다 HTML을 고치지 않고, 게임오버 화면(#ovOver) 안에 버튼 하나를 넣습니다.
     누르면 1080×1350 PNG 카드(게임명·점수·등급·주소)를 그려 저장하거나 공유합니다. */
  var Share = A.Share = (function () {
    var F_DISPLAY = '"Black Han Sans","Pretendard Variable",Pretendard,system-ui,sans-serif';
    var F_NUM = '"Chakra Petch","Pretendard Variable",system-ui,sans-serif';
    var F_BODY = '"Pretendard Variable",Pretendard,system-ui,-apple-system,"Noto Sans KR",sans-serif';
    var cur = null, imgs = {}, toastTimer = 0;

    function cssVar(name, fb) {
      try { var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); if (v) return v; } catch (e) {}
      return fb;
    }
    function accent() {
      var v = cssVar('--accent', '#5ee7ff');
      if (/^#[0-9a-f]{3}$/i.test(v)) v = '#' + v[1] + v[1] + v[2] + v[2] + v[3] + v[3];
      return /^#[0-9a-f]{6}$/i.test(v) ? v : '#5ee7ff';
    }
    function rgba(hex, a) {
      var n = parseInt(hex.replace('#', ''), 16);
      return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')';
    }
    function rr(x, px, py, w, h, r) {
      x.beginPath(); x.moveTo(px + r, py); x.arcTo(px + w, py, px + w, py + h, r); x.arcTo(px + w, py + h, px, py + h, r);
      x.arcTo(px, py + h, px, py, r); x.arcTo(px, py, px + w, py, r); x.closePath();
    }
    // 글자 사이를 벌려 그리기 (canvas letterSpacing 을 모르는 브라우저에서도 같게)
    function spaced(x, txt, px, py, sp, align) {
      var i, ch, w = 0, ws = [];
      for (i = 0; i < txt.length; i++) { ws[i] = x.measureText(txt[i]).width; w += ws[i] + (i ? sp : 0); }
      var cx = align === 'right' ? px - w : align === 'center' ? px - w / 2 : px;
      var prev = x.textAlign; x.textAlign = 'left';
      for (i = 0; i < txt.length; i++) { ch = txt[i]; x.fillText(ch, cx, py); cx += ws[i] + sp; }
      x.textAlign = prev;
      return w;
    }
    function loadImg(src) {
      if (imgs[src] !== undefined) return Promise.resolve(imgs[src]);
      return new Promise(function (res) {
        var i = new Image();
        i.onload = function () { imgs[src] = i; res(i); };
        i.onerror = function () { imgs[src] = null; res(null); };
        i.src = src;
      });
    }
    function fontsReady() {
      try { if (document.fonts && document.fonts.ready) return document.fonts.ready.catch(function () {}); } catch (e) {}
      return Promise.resolve();
    }
    function dateStr() { var d = new Date(); return d.getFullYear() + '. ' + (d.getMonth() + 1) + '. ' + d.getDate() + '.'; }

    // 점수에 따라 등급과 한마디를 정합니다.
    function grade(d) {
      if (d.titleText) return ['CLEAR', '퍼즐을 풀었어요!'];
      if (d.score <= 0) return ['—', '다음 판을 노려봐요'];
      if (d.isNew) return ['S', '새 최고 기록!'];
      var r = d.best > 0 ? d.score / d.best : 1;
      if (r >= 0.9) return ['A', '최고 기록에 근접!'];
      if (r >= 0.7) return ['B', '한 번 더 가면 넘어요'];
      if (r >= 0.4) return ['C', '감을 잡았어요'];
      return ['D', '다음엔 더 잘할 수 있어요'];
    }

    function build(S, score, opts) {
      var nameEl = document.querySelector('.g-name'), title = '', stage = '';
      if (nameEl) {
        var c = nameEl.cloneNode(true), sm = c.querySelector('small');
        if (sm) { stage = (sm.textContent || '').trim(); sm.parentNode.removeChild(sm); }
        title = (c.textContent || '').replace(/\s+/g, ' ').trim();
      }
      if (!title) title = (document.title || '').split('·')[0].replace(/\s+/g, ' ').trim();
      var root = (typeof BASE === 'string' && BASE) ? BASE.replace(/assets\/arcade\/$/, '') : '../';
      var sc = Math.max(0, Math.floor(score || 0));
      var acc = accent();
      var d = {
        id: S.id, title: title || S.id, stage: stage, accent: acc,
        score: sc, best: Math.max(S.best || 0, sc),
        isNew: !!opts.isNew, win: !!opts.win, titleText: opts.title || '',
        thumb: root + 'assets/' + S.id + '-card.jpg'
      };
      d.file = 'neowa-' + d.id + '-' + (d.titleText ? 'clear' : d.score) + '.png';
      d.text = d.titleText
        ? d.title + ' ' + d.titleText + ' · neowa.kr/' + d.id
        : d.title + ' ' + A.fmt(d.score) + '점' + (d.isNew ? ' (새 최고 기록)' : '') + '. 너는 이길 수 있어? neowa.kr/' + d.id;
      return d;
    }

    // 1080×1350 카드 그리기
    function paint(d, img) {
      var W = 1080, H = 1350, m = 72, acc = d.accent;
      var c = document.createElement('canvas'); c.width = W; c.height = H;
      var x = c.getContext('2d');

      // 바탕
      var bg = x.createLinearGradient(0, 0, W * 0.35, H);
      bg.addColorStop(0, '#0b1020'); bg.addColorStop(0.55, '#070a14'); bg.addColorStop(1, '#04050a');
      x.fillStyle = bg; x.fillRect(0, 0, W, H);
      var rg = x.createRadialGradient(W * 0.5, 290, 30, W * 0.5, 290, 860);
      rg.addColorStop(0, rgba(acc, 0.34)); rg.addColorStop(0.5, rgba(acc, 0.09)); rg.addColorStop(1, rgba(acc, 0));
      x.fillStyle = rg; x.fillRect(0, 0, W, H);
      x.save(); x.strokeStyle = 'rgba(255,255,255,.035)'; x.lineWidth = 2;
      for (var gi = 0; gi <= 12; gi++) { var gx = Math.round(gi * W / 12); x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, H); x.stroke(); }
      x.restore();

      // 위 브랜드 줄
      x.textBaseline = 'alphabetic';
      x.font = '700 26px ' + F_NUM; x.fillStyle = acc; spaced(x, 'NEOWA ARCADE', m, 118, 9, 'left');
      x.font = '600 26px ' + F_NUM; x.fillStyle = 'rgba(255,255,255,.45)'; spaced(x, d.stage || 'NEOWA.KR', W - m, 118, 4, 'right');

      // 게임 이름 (길면 줄임)
      var ts = 90; x.font = '400 ' + ts + 'px ' + F_DISPLAY;
      while (x.measureText(d.title).width > W - m * 2 && ts > 46) { ts -= 4; x.font = '400 ' + ts + 'px ' + F_DISPLAY; }
      x.fillStyle = '#ffffff'; x.textAlign = 'left';
      x.shadowColor = rgba(acc, 0.55); x.shadowBlur = 34; x.fillText(d.title, m, 232); x.shadowBlur = 0;

      // 대표 이미지
      var iy = 292, ih = 452, iw = W - m * 2;
      x.save(); rr(x, m, iy, iw, ih, 34); x.clip();
      if (img && img.naturalWidth) {
        var k = Math.max(iw / img.naturalWidth, ih / img.naturalHeight);
        var dw = img.naturalWidth * k, dh = img.naturalHeight * k;
        x.drawImage(img, m + (iw - dw) / 2, iy + (ih - dh) / 2, dw, dh);
      } else {
        var fg = x.createLinearGradient(m, iy, m + iw, iy + ih);
        fg.addColorStop(0, rgba(acc, 0.38)); fg.addColorStop(1, 'rgba(10,12,24,.92)');
        x.fillStyle = fg; x.fillRect(m, iy, iw, ih);
        x.fillStyle = 'rgba(255,255,255,.14)'; x.font = '400 200px ' + F_DISPLAY; x.textAlign = 'center';
        x.fillText(d.title.slice(0, 1), W / 2, iy + ih / 2 + 70);
      }
      var sh = x.createLinearGradient(0, iy + ih * 0.45, 0, iy + ih);
      sh.addColorStop(0, 'rgba(5,6,12,0)'); sh.addColorStop(1, 'rgba(5,6,12,.72)');
      x.fillStyle = sh; x.fillRect(m, iy, iw, ih);
      x.restore();
      x.strokeStyle = rgba(acc, 0.45); x.lineWidth = 3; rr(x, m, iy, iw, ih, 34); x.stroke();

      // 점수
      x.textAlign = 'center';
      x.font = '700 26px ' + F_NUM; x.fillStyle = 'rgba(255,255,255,.55)';
      spaced(x, d.titleText ? 'RESULT' : 'SCORE', W / 2, 836, 10, 'center');
      var big = d.titleText || (d.win ? 'CLEAR' : A.fmt(d.score));
      var bs = d.titleText ? 118 : 150;
      x.font = '700 ' + bs + 'px ' + (d.titleText ? F_DISPLAY : F_NUM);
      while (x.measureText(big).width > W - m * 2 && bs > 60) { bs -= 6; x.font = '700 ' + bs + 'px ' + (d.titleText ? F_DISPLAY : F_NUM); }
      x.fillStyle = '#ffffff'; x.shadowColor = rgba(acc, 0.85); x.shadowBlur = 46;
      x.fillText(big, W / 2, 998); x.shadowBlur = 0;

      // 등급 + 한마디
      var gl = grade(d), pill = gl[0] + '  ·  ' + gl[1];
      x.font = '800 34px ' + F_BODY;
      var pw = Math.min(x.measureText(pill).width + 84, W - m * 2), ph = 74, py = 1048;
      x.fillStyle = rgba(acc, 0.16); rr(x, (W - pw) / 2, py, pw, ph, ph / 2); x.fill();
      x.strokeStyle = rgba(acc, 0.55); x.lineWidth = 2; x.stroke();
      x.save(); rr(x, (W - pw) / 2, py, pw, ph, ph / 2); x.clip();
      x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(pill, W / 2, py + ph / 2 + 2); x.restore();
      x.textBaseline = 'alphabetic';

      // 기록 줄
      x.font = '600 27px ' + F_BODY; x.fillStyle = 'rgba(255,255,255,.5)'; x.textAlign = 'center';
      x.fillText((d.best > 0 ? '최고 기록 ' + A.fmt(d.best) + '  ·  ' : '') + dateStr(), W / 2, 1188);

      // 아래 브랜드 줄
      x.strokeStyle = 'rgba(255,255,255,.12)'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(m, 1238); x.lineTo(W - m, 1238); x.stroke();
      x.textAlign = 'left'; x.font = '700 46px ' + F_NUM; x.fillStyle = '#ffffff'; x.fillText('neowa.kr', m, 1310);
      x.textAlign = 'right'; x.font = '700 27px ' + F_BODY; x.fillStyle = acc; x.fillText('너와 아케이드', W - m, 1306);

      return c;
    }

    function render(d) {
      return Promise.all([fontsReady(), loadImg(d.thumb)]).then(function (r) {
        var canvas = paint(d, r[1]);
        return new Promise(function (res) {
          if (canvas.toBlob) canvas.toBlob(function (b) { res(b); }, 'image/png');
          else {
            try {
              var s = canvas.toDataURL('image/png'), bin = atob(s.split(',')[1]), u8 = new Uint8Array(bin.length);
              for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
              res(new Blob([u8], { type: 'image/png' }));
            } catch (e) { res(null); }
          }
        });
      });
    }

    function canShareFiles() {
      try {
        if (!navigator.share || !navigator.canShare || typeof File !== 'function') return false;
        var f = new File([new Blob(['x'], { type: 'image/png' })], 'x.png', { type: 'image/png' });
        return navigator.canShare({ files: [f] });
      } catch (e) { return false; }
    }
    function save(blob, name) {
      try {
        var u = URL.createObjectURL(blob), a = document.createElement('a');
        a.href = u; a.download = name; a.rel = 'noopener';
        document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(u); if (a.parentNode) a.parentNode.removeChild(a); }, 4000);
      } catch (e) {}
    }
    function showToast(el, msg) {
      if (!el) return;
      el.textContent = msg; el.classList.toggle('show', !!msg);
      clearTimeout(toastTimer);
      if (msg) toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2800);
    }
    function track(method) {
      if (window.gtag) try { gtag('event', 'share_card', { game_name: cur.data.id, method: method }); } catch (e) {}
    }

    function send(btn, toast) {
      if (!cur || btn.disabled) return;
      btn.disabled = true;
      var d = cur.data;
      cur.promise.then(function (blob) {
        btn.disabled = false;
        if (!blob) { showToast(toast, '카드를 만들지 못했어요. 다시 시도해 주세요.'); return; }
        var file = null;
        try { file = new File([blob], d.file, { type: 'image/png' }); } catch (e) {}
        if (file && canShareFiles()) {
          navigator.share({ files: [file], text: d.text }).then(function () {
            showToast(toast, '공유했어요'); track('share');
          }).catch(function (err) {
            if (err && err.name === 'AbortError') return;
            save(blob, d.file); showToast(toast, '이미지로 저장했어요'); track('save');
          });
        } else {
          save(blob, d.file); showToast(toast, '이미지로 저장했어요'); track('save');
        }
      }).catch(function () { btn.disabled = false; showToast(toast, '카드를 만들지 못했어요.'); });
    }

    return {
      // 게임오버 화면에 버튼을 넣습니다 (게임 틀을 만들 때 한 번).
      mount: function (S) {
        var over = document.getElementById('ovOver');
        if (!over || over.querySelector('.ov-share')) return;
        var col = over.querySelector('.ov-col'); if (!col) return;
        var btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'ov-share'; btn.setAttribute('data-nostart', '');
        btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg><span>' +
          (canShareFiles() ? '결과 카드 공유' : '결과 카드 저장') + '</span>';
        var next = col.querySelector('.ov-next');
        if (next) col.insertBefore(btn, next); else col.appendChild(btn);
        var toast = document.createElement('p');
        toast.className = 'ov-share-toast'; toast.setAttribute('role', 'status'); toast.setAttribute('aria-live', 'polite');
        over.appendChild(toast);
        btn.addEventListener('click', function (e) {
          e.preventDefault(); e.stopPropagation();
          send(btn, toast);
        });
        S.shareBtn = btn;
      },
      // 게임이 끝났을 때 카드를 미리 만들어 둡니다 (버튼을 누르면 바로 저장·공유).
      arm: function (S, score, opts) {
        var d = build(S, score, opts || {});
        cur = { data: d, promise: null };
        cur.promise = render(d).catch(function () { return null; });
      }
    };
  })();

  /* ---------- 게임 틀: 상태(대기/플레이/일시정지/종료), 무대 크기, 키·버튼 ---------- */
  A.Shell = function (cfg) {
    var S = this;
    A.cur = S; S.cfg = cfg; S.W = cfg.W; S.H = cfg.H; S.id = cfg.id;
    A.shell = S; // 그래픽 보강(gfx.js)이 지금 게임 틀을 찾을 때 씀
    S.state = 'ready'; S.time = 0;
    S.bestKey = 'neowa_hub_' + cfg.id + '_high';
    S.best = A.getInt(S.bestKey);
    S.stage = document.getElementById('stage');
    S.wrap = document.getElementById('wrap');
    S.canvas = document.getElementById('cv');
    S.ctx = S.canvas.getContext('2d');
    S.scale = 1;
    var body = document.body;
    var overlays = [['ready', document.getElementById('ovStart')], ['paused', document.getElementById('ovPause')], ['over', document.getElementById('ovOver')]];
    // 터치 화면 판별: 휴대폰·태블릿·테슬라 차량 화면 (마우스가 없는 기기)
    var mm = function (q) { return window.matchMedia && matchMedia(q).matches; };
    var isTouch = mm('(pointer:coarse)') || mm('(any-pointer:coarse)') || (navigator.maxTouchPoints > 0 && !mm('(pointer:fine)')) || /Tesla\//.test(navigator.userAgent);
    if (isTouch) body.classList.add('touch');
    window.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch' && !body.classList.contains('touch')) { body.classList.add('touch'); S.fit(); }
    }, true);
    // 전체 화면 버튼 (지원하는 브라우저에서만 보임)
    var de = document.documentElement;
    var fsReq = de.requestFullscreen || de.webkitRequestFullscreen;
    var fsExit = document.exitFullscreen || document.webkitExitFullscreen;
    var fsEl = function () { return document.fullscreenElement || document.webkitFullscreenElement; };
    if (fsReq && (document.fullscreenEnabled || document.webkitFullscreenEnabled)) body.classList.add('can-fs');
    S.toggleFs = function () {
      try {
        if (fsEl()) fsExit.call(document);
        else { var r = fsReq.call(de); if (r && r.catch) r.catch(function () {}); }
      } catch (e) {}
    };
    ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (ev) {
      document.addEventListener(ev, function () { body.classList.toggle('is-fs', !!fsEl()); setTimeout(S.fit, 60); });
    });
    A.setMuted(muted);
    setState('ready');

    /* 가로 화면 패널: 가로 화면(테슬라·PC·태블릿 가로)에서는 위 메뉴줄·큰 버튼·설명 카드를
       게임판 오른쪽 패널로 모으고, 게임판은 세로를 꽉 채웁니다. */
    var topBar = document.querySelector('.g-top'), shellEl = document.querySelector('.g-shell');
    var padEl = document.querySelector('.g-pad'), padHome = padEl ? [padEl.parentNode, padEl.nextSibling] : null;
    // 점수판: 가로 화면에서는 오른쪽 패널로 옮김. 보스 체력·생명 막대를 판 위에서 바로 봐야 하는 게임은 그대로 둠
    var hudEl = document.querySelector('.g-hud'), hudHome = hudEl ? [hudEl.parentNode, hudEl.nextSibling] : null;
    if (cfg.id === 'shooting') hudEl = null;
    var panel = document.createElement('aside');
    panel.className = 'g-panel'; panel.id = 'panel';
    panel.innerHTML = '<div class="gp-slot" id="panelSlot"></div><div class="gp-padbox"></div>' +
      '<button class="gp-btn" data-act="pause"><svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/></svg>일시정지</button>' +
      '<p class="gp-tip"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M3 9a9 9 0 0 1 3-5M21 15a9 9 0 0 1-3 5"/></svg><span>휴대폰을 세로로 돌리면 게임 화면이 더 커져요.</span></p>' +
      '<div class="gp-cards"></div>';
    var cardsBox = panel.querySelector('.gp-cards'), padBox = panel.querySelector('.gp-padbox');
    document.querySelectorAll('.g-side .g-card').forEach(function (c) { cardsBox.appendChild(c.cloneNode(true)); });
    S.wrap.appendChild(panel);
    S.panel = panel; S.panelSlot = panel.querySelector('#panelSlot');
    // 마우스로 누른 패널 버튼이 포커스를 잡으면 스페이스 키가 그 버튼을 또 누르게 되므로 막음
    panel.addEventListener('mousedown', function (e) { if (e.target.closest('button')) e.preventDefault(); });

    S.fit = function () {
      var land = window.innerWidth > window.innerHeight * 1.15 && !!topBar;
      body.classList.toggle('land', land);
      S.land = land;
      // 메뉴줄 옮기기
      if (topBar) {
        if (land && topBar.parentNode !== panel) panel.insertBefore(topBar, panel.firstChild);
        else if (!land && topBar.parentNode !== shellEl) shellEl.insertBefore(topBar, shellEl.firstChild);
      }
      // 방향 패드: 가로 + 터치면 패널 안으로
      var padIn = land && padEl && body.classList.contains('touch');
      if (padEl) {
        if (padIn && padEl.parentNode !== padBox) padBox.appendChild(padEl);
        else if (!padIn && padEl.parentNode === padBox) padHome[0].insertBefore(padEl, padHome[1]);
      }
      body.classList.toggle('pad-in', !!padIn);
      if (hudEl) {
        if (land && hudEl.parentNode !== panel) panel.insertBefore(hudEl, S.panelSlot);
        else if (!land && hudEl.parentNode === panel) hudHome[0].insertBefore(hudEl, hudHome[1]);
      }
      // 세로 화면: 위 메뉴줄을 게임판 위에 겹쳐서 판이 화면 높이를 다 쓰게 함. 게임 중에는 일시정지 버튼만 보임 (arcade.css 의 .slim)
      body.classList.toggle('slim', !land && !!topBar);
      // 가로 전용 크기(cfg.land = [W, H])가 있는 게임은 가로에서 그 크기로 그립니다 (예: 오목 정사각형 판)
      var useLand = land && cfg.land;
      S.W = useLand ? cfg.land[0] : cfg.W; S.H = useLand ? cfg.land[1] : cfg.H;
      var ar = S.W / S.H, wide = false, aw, ah;
      if (land) {
        var pw = Math.max(260, Math.min(360, Math.round(window.innerWidth * 0.28)));
        body.style.setProperty('--pw', pw + 'px');
        if (padIn) body.style.setProperty('--pb', Math.max(56, Math.min(96, Math.floor((pw - 20) / 3), Math.floor(window.innerHeight * 0.14))) + 'px');
        aw = S.wrap.clientWidth - pw - 16; ah = S.wrap.clientHeight;
      } else {
        aw = S.wrap.clientWidth; ah = S.wrap.clientHeight;
        // 넓은 화면: 오른쪽 레일(기록·다른 게임, 264px) 하나만 두고 왼쪽 조작법·규칙 패널은 시작 화면 접는 칸으로 옮김
        wide = aw > 900 && aw - ah * ar > 340;
        if (wide) aw -= (264 + 16);
      }
      S.wrap.classList.toggle('wide', wide);
      // 휴대폰 가로 + 세로형 게임: 세로로 돌리라는 안내
      body.classList.toggle('rot-tip', land && body.classList.contains('touch') && window.innerHeight < 500 && ar < 0.8);
      var w = Math.min(aw, ah * ar), h = w / ar;
      w = Math.floor(w); h = Math.floor(h);
      S.stage.style.setProperty('--sw', w + 'px'); S.stage.style.setProperty('--sh', h + 'px');
      var dpr = Math.min(window.devicePixelRatio || 1, A.dprCap || 2.5); // 저사양 기기는 gfx.js가 낮춤
      S.canvas.width = Math.round(w * dpr); S.canvas.height = Math.round(h * dpr);
      S.scale = (w * dpr) / S.W; S.cssScale = w / S.W;
      if (cfg.onResize) cfg.onResize(S);
      seat(land);
    };
    /* 세로 화면에서 게임판 자리 잡기 (판 크기는 게임이 onResize 에서 바꿀 수 있어 그 뒤에 잼)
       --st 판 위 여백 / --ovt 메뉴줄이 판을 덮는 높이 / --hr 점수판 오른쪽 여백(일시정지 버튼 자리) */
    function seat(land) {
      var st = S.stage.style, h = parseFloat(st.getPropertyValue('--sh')) || 0, w = parseFloat(st.getPropertyValue('--sw')) || 0;
      var free = Math.max(0, S.wrap.clientHeight - h), bar = 52, top = land ? 0 : Math.round(Math.max(free / 2, Math.min(free, bar)));
      var over = land || !topBar ? 0 : Math.max(0, bar - top), aw = S.wrap.clientWidth;
      var gap = over > 12 ? Math.round((aw + w) / 2 - (aw - 58)) + 4 : 0; // 58 = 버튼 48 + 화면 끝 여백 10
      body.style.setProperty('--st', top + 'px');
      body.style.setProperty('--ovt', over + 'px');
      body.style.setProperty('--hr', Math.max(14, gap) + 'px');
    }
    window.addEventListener('resize', S.fit);
    window.addEventListener('orientationchange', function () { setTimeout(S.fit, 200); });
    S.fit();
    A.current = S;
    // 길게 누르면 뜨는 메뉴(이미지 저장 등) 막기: 게임판을 오래 누르는 조작이 많음
    S.stage.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    // 게임 중 '뒤로'를 실수로 누르면 바로 나가지 않고 일시정지 (일시정지 화면에 '아케이드 홈'이 있음)
    document.querySelectorAll('.g-back').forEach(function (a) {
      a.addEventListener('click', function (e) { if (S.state === 'playing') { e.preventDefault(); S.pause(); } });
    });
    // 종료 화면에 '다른 게임 고르기' 링크 (없을 때만)
    (function () {
      var col = document.querySelector('#ovOver .ov-col'), back = document.querySelector('.g-back');
      if (!col || col.querySelector('.ov-home') || !back) return;
      var h = document.createElement('a');
      h.className = 'ov-home'; h.href = back.getAttribute('href') || '../';
      h.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>다른 게임 고르기';
      col.appendChild(h);
    })();
    // 종료 화면에 '결과 카드 저장/공유' 버튼 (모든 게임 공통)
    Share.mount(S);

    function setState(st) {
      S.state = st; body.setAttribute('data-state', st);
      // 사라지는 화면은 0.25초 동안 보이더라도 입력과 키보드 초점을 즉시 넘깁니다.
      overlays.forEach(function (q) {
        var el = q[1], active = q[0] === st; if (!el) return;
        if (!active && el.contains(document.activeElement)) document.activeElement.blur();
        if (active) { el.removeAttribute('inert'); el.removeAttribute('aria-hidden'); }
        else { el.setAttribute('inert', ''); el.setAttribute('aria-hidden', 'true'); }
      });
    }
    S.setState = setState;

    S.toLocal = function (e) {
      var r = S.canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) / r.width * S.W, y: (e.clientY - r.top) / r.height * S.H };
    };

    var bestEls = document.querySelectorAll('[data-best]');
    var playEls = document.querySelectorAll('[data-plays]');
    S.playsKey = 'neowa_plays_' + cfg.id;
    function paintBest() {
      for (var i = 0; i < bestEls.length; i++) bestEls[i].textContent = A.fmt(S.best);
      for (i = 0; i < playEls.length; i++) playEls[i].textContent = A.fmt(A.getInt(S.playsKey));
    }
    paintBest();

    S.start = function () {
      A.unlockAudio();
      S.overAt = 0;
      A.music.prepareRound(cfg.id);
      cfg.reset();
      setState('playing');
      A.music.startRound(cfg.id);
      A.sfx('start');
      A.set(S.playsKey, A.getInt(S.playsKey) + 1);
      A.set('neowa_last', cfg.id);
      paintBest();
      if (window.gtag) try { gtag('event', 'game_start', { game_name: cfg.id }); } catch (e) {}
    };
    S.pause = function () { if (S.state !== 'playing') return; setState('paused'); A.music.paused(true); A.sfx('click'); };
    S.resume = function () { if (S.state !== 'paused') return; setState('playing'); A.music.paused(false); A.sfx('click'); last = performance.now(); };
    S.togglePause = function () { if (S.state === 'playing') S.pause(); else if (S.state === 'paused') S.resume(); };

    // opts: { kick: 'CLEAR!', win: true }  → 퍼즐을 풀었을 때처럼 '승리' 종료 화면
    var kickEl = document.querySelector('#ovOver .ov-kick'), kickDefault = kickEl ? kickEl.textContent : '';
    S.gameOver = function (score, meta, opts) {
      if (S.state !== 'playing') return;
      opts = opts || {};
      if (kickEl) kickEl.textContent = opts.kick || kickDefault;
      body.classList.toggle('won', !!opts.win);
      setState('over');
      S.overAt = performance.now();
      var isNew = !opts.noRecord && score > S.best && score > 0; // 2인 대결 등은 기록에 남기지 않음
      if (isNew) { S.best = score; A.set(S.bestKey, score); }
      paintBest();
      // 결과 카드(게임명·점수·등급·주소)를 미리 만들어 둡니다
      Share.arm(S, score, { isNew: isNew, win: !!opts.win, title: opts.title || '' });
      var el = document.getElementById('ovScore');
      var newEl = document.getElementById('ovNew');
      newEl.hidden = !isNew;
      var metaEl = document.getElementById('ovMeta');
      if (metaEl) {
        metaEl.innerHTML = '';
        (meta || []).forEach(function (m) {
          var d = document.createElement('div');
          var b = document.createElement('b'); b.textContent = m[1];
          d.appendChild(b); d.appendChild(document.createTextNode(m[0]));
          metaEl.appendChild(d);
        });
      }
      A.sfx(isNew ? 'record' : opts.win ? 'win' : 'over');
      el.classList.toggle('txt', !!opts.title);
      var t0 = performance.now(), dur = Math.min(1200, 300 + score / 20);
      if (opts.title) el.textContent = opts.title; // 점수 대신 '흑 승리!' 같은 결과 글자
      else (function count() {
        var k = Math.min(1, (performance.now() - t0) / dur);
        el.textContent = A.fmt(score * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(count);
      })();
      if (window.gtag) try { gtag('event', 'game_over', { game_name: cfg.id, score: score }); } catch (e) {}
      if (A.Rank && !opts.noRecord) A.Rank.onOver(cfg.id, score);
      if (!body.classList.contains('touch')) setTimeout(function () { if (S.state !== 'over') return; var b = document.querySelector('#ovOver .btn-p'); if (b) b.focus({ preventScroll: true }); }, 400);
    };

    S.banner = function (big, small) {
      var b = document.getElementById('banner'); if (!b) return;
      b.innerHTML = '';
      var s = document.createElement('span'); s.textContent = small || '';
      var t = document.createElement('b'); t.textContent = big;
      b.appendChild(s); b.appendChild(t);
      b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
    };

    // 버튼
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-act]'); if (!t) return;
      var act = t.getAttribute('data-act');
      if (act === 'start' || act === 'restart') {
        e.stopPropagation();
        // 이미 플레이 중인 판은 사라지는 시작/재시작 버튼에서 다시 시작하지 않습니다.
        if ((act === 'start' && S.state === 'ready') || (act === 'restart' && (S.state === 'paused' || S.state === 'over'))) S.start();
      }
      else if (act === 'resume') S.resume();
      else if (act === 'pause') S.pause();
      else if (act === 'mute') { A.setMuted(!A.isMuted()); if (!A.isMuted()) A.sfx('click'); }
      else if (act === 'fs') S.toggleFs();
    });
    // 빈 곳은 바로 시작하고, 버튼·링크·규칙은 각자의 클릭 처리에 맡깁니다.
    // 시작 버튼 속 아이콘을 눌러도 위 data-act 처리와 겹치지 않습니다.
    var startControl = 'a,button,input,select,textarea,summary,[data-act],[data-nostart]';
    var ovStart = document.getElementById('ovStart');
    ovStart.addEventListener('click', function (e) {
      if (S.state === 'ready' && !e.target.closest(startControl)) S.start();
    });

    // 키보드
    window.addEventListener('keydown', function (e) {
      var k = e.key;
      if (e.target && e.target.tagName === 'INPUT') return; // 닉네임 입력 중에는 단축키 끔
      if (k === ' ' || k === 'Enter') {
        // 시작 전에는 키보드로도 규칙을 펴고 난이도·모드를 고를 수 있어야 합니다.
        if (S.state === 'ready' && e.target.closest && e.target.closest(startControl)) return;
        if (e.target.closest && e.target.closest('a,button') && k === 'Enter') return;
        if (e.target.closest && e.target.closest('.ov-share')) return; // 결과 카드 버튼은 Space 로도 눌리게
        if (S.state === 'ready') { e.preventDefault(); S.start(); return; }
        if (S.state === 'paused') { e.preventDefault(); S.resume(); return; }
        if (S.state === 'over') { e.preventDefault(); if (performance.now() - S.overAt > 700) S.start(); return; }
      }
      if (k === 'p' || k === 'P' || k === 'Escape') { e.preventDefault(); S.togglePause(); return; }
      if (k === 'm' || k === 'M') { A.setMuted(!A.isMuted()); return; }
      if (k === 'f' || k === 'F') { S.toggleFs(); return; }
      if ((k === 'r' || k === 'R') && S.state === 'over') { S.start(); return; }
      if (S.state === 'playing' && cfg.keydown) cfg.keydown(e);
      if (/^Arrow/.test(k) || k === ' ') e.preventDefault();
    });
    window.addEventListener('keyup', function (e) { if (cfg.keyup) cfg.keyup(e); });

    // 화면을 벗어나면 일시정지
    document.addEventListener('visibilitychange', function () { if (document.hidden) S.pause(); });
    window.addEventListener('blur', function () { S.pause(); });

    // 루프
    var last = performance.now();
    // 짧은 슬로모션(타격감): S.slow(0.3, 0.1) → 0.1초 동안 30% 속도
    var slowS = 1, slowT = 0;
    S.slow = function (s, t) { if (S.state === 'playing') { slowS = s; slowT = Math.max(slowT, t); } };
    function frame(now) {
      var dt = Math.max(0, Math.min(0.033, (now - last) / 1000)); last = now;
      if (slowT > 0) { slowT -= dt; dt *= slowS; }
      S.time += dt;
      if (S.state === 'playing') cfg.update(dt);
      else if (cfg.idle) cfg.idle(dt);
      var c = S.ctx;
      c.setTransform(S.scale, 0, 0, S.scale, 0, 0);
      cfg.render(c, dt);
      if (A.post) A.post(c, S, dt); // 화면 후처리(빛 번짐 등, gfx.js)
      requestAnimationFrame(frame);
    }
    if (cfg.init) cfg.init();
    requestAnimationFrame(frame);
  };

  /* ---------- 온라인 랭킹 (assets/arcade/config.js 에 Supabase 주소가 있을 때만 켜짐) ---------- */
  var BASE = (function () {
    var sc = document.currentScript || document.querySelector('script[src*="arcade/arcade.js"]');
    return sc ? sc.src.replace(/arcade\.js.*$/, '') : '../assets/arcade/';
  })();
  A.Rank = {
    cfg: null, ready: false, queue: [],
    enabled: function () { return !!(this.cfg && this.cfg.url && this.cfg.key); },
    call: function (fn, body) {
      var c = this.cfg;
      return fetch(c.url.replace(/\/$/, '') + '/rest/v1/rpc/' + fn, {
        method: 'POST',
        headers: { 'apikey': c.key, 'Authorization': 'Bearer ' + c.key, 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      }).then(function (r) {
        return r.json().then(function (j) { if (!r.ok) throw new Error((j && (j.message || j.hint)) || ('HTTP ' + r.status)); return j; });
      });
    },
    top: function (game, period, limit) { return this.call('top_scores', { p_game: game, p_period: period || 'all', p_limit: limit || 10 }); },
    submit: function (game, name, score) { return this.call('submit_score', { p_game: game, p_name: name, p_score: Math.floor(score) }); },
    nick: function (v) { if (v != null) A.set('neowa_nick', v); return A.get('neowa_nick', ''); },
    cleanNick: function (v) { return String(v || '').replace(/[<>"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12); },
    onOver: function (game, score) {
      var self = this;
      if (!this.ready) { this.queue.push([game, score]); return; }
      if (!this.enabled()) return;
      var box = document.getElementById('rk');
      if (!box) {
        box = document.createElement('div'); box.id = 'rk'; box.className = 'rk';
        box.innerHTML = '<form class="rk-form" data-nostart><input id="rkName" maxlength="12" autocomplete="nickname" placeholder="닉네임 (12자)" aria-label="닉네임"><button class="btn btn-g" type="submit">랭킹 등록</button></form>' +
          '<p class="rk-msg" id="rkMsg" role="status"></p><ol class="rk-list" id="rkList"></ol>' +
          '<a class="rk-more" id="rkMore" href="#">전체 랭킹 보기 →</a>';
        var col = document.querySelector('#ovOver .ov-col');
        col.parentNode.insertBefore(box, col);
        box.querySelector('form').addEventListener('submit', function (e) {
          e.preventDefault();
          var n = self.cleanNick(document.getElementById('rkName').value);
          if (!n) { msg('닉네임을 적어 주세요.'); return; }
          self.nick(n);
          var btn = box.querySelector('button'); btn.disabled = true; msg('등록 중…');
          self.submit(self.game, n, self.score).then(function (r) {
            box.classList.add('sent');
            msg(r && r.rank ? '전체 ' + A.fmt(r.total) + '명 중 ' + A.fmt(r.rank) + '위!' : '등록했어요!');
            A.sfx('coin'); load(n);
          }).catch(function (err) {
            btn.disabled = false;
            var m = String(err.message || '');
            msg(/too fast/.test(m) ? '잠시 후 다시 등록해 주세요.' : /bad score/.test(m) ? '이 점수는 등록할 수 없어요.' : /bad name/.test(m) ? '닉네임을 바꿔 주세요.' : '연결이 안 돼요. 잠시 후 다시 시도해 주세요.');
          });
        });
      }
      function msg(t) { document.getElementById('rkMsg').textContent = t; }
      function load(me) {
        self.top(self.game, 'all', 5).then(function (rows) {
          var ol = document.getElementById('rkList'); ol.innerHTML = '';
          (rows || []).forEach(function (r, i) {
            var li = document.createElement('li'); if (me && r.name === me) li.className = 'me';
            var a = document.createElement('span'); a.textContent = (i + 1) + '. ' + r.name;
            var b = document.createElement('b'); b.textContent = A.fmt(r.score);
            li.appendChild(a); li.appendChild(b); ol.appendChild(li);
          });
          if (!rows || !rows.length) { var li = document.createElement('li'); li.textContent = '아직 기록이 없어요. 첫 번째 주인공이 되어 보세요!'; ol.appendChild(li); }
        }).catch(function () {});
      }
      this.game = game; this.score = score;
      box.classList.remove('sent'); box.hidden = false;
      var btn = box.querySelector('button'); btn.disabled = score <= 0;
      document.getElementById('rkName').value = this.nick();
      document.getElementById('rkMore').href = BASE.replace(/assets\/arcade\/$/, '') + 'ranking/?g=' + game;
      msg(score > 0 ? '내 점수를 랭킹에 올려 보세요.' : '');
      load(this.nick());
    }
  };
  // 자체 합성 음색·음악 → 단일 믹서 → 설정 UI → 게임 이벤트 순서로 읽습니다.
  (function () {
    ['studio-music.js?v=2','studio-sfx.js?v=1','studio-mixer.js?v=1','radio.js?v=3','sound.js?v=4'].forEach(function (file) {
      var s=document.createElement('script'); s.src=BASE+file; s.async=false; document.head.appendChild(s);
    });
  })();
  // 그래픽 보강(파티클·빛 번짐·화면 연출) 따로 불러오기. 없어도 게임은 그대로 돌아감
  (function () {
    var s = document.createElement('script');
    s.src = BASE + 'gfx.js?v=1';
    document.head.appendChild(s);
  })();
  // 설정 파일 읽기
  (function () {
    var s = document.createElement('script');
    s.src = BASE + 'config.js?v=1';
    s.onload = s.onerror = function () {
      A.Rank.cfg = window.NEOWA_RANK || null; A.Rank.ready = true;
      A.Rank.queue.splice(0).forEach(function (q) { A.Rank.onOver(q[0], q[1]); });
    };
    document.head.appendChild(s);
  })();
})();

/* 홈 화면에 설치(PWA) + 한 번 열어 본 게임은 오프라인에서도 열리게 (sw.js) */
(function () {
  try {
    if (!document.querySelector('link[rel="manifest"]')) {
      var l = document.createElement('link'); l.rel = 'manifest'; l.href = '/manifest.webmanifest'; document.head.appendChild(l);
    }
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); });
    }
  } catch (e) {}
})();
