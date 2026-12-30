(function () {
  'use strict';
  var A = Arcade;
  var W = 540, H = 960, land = false;
  var COLS = 3, ROWS = 6, SLOTS = 18;
  var RANK_M = [1, 2.35, 5.6, 13.5, 30];
  var RANK_N = ['일반', '희귀', '영웅', '전설', '신화'];
  var RANK_C = ['#b7b2a8', '#d09a62', '#c4a0dc', '#e6c98a', '#e09860'];
  var FRAME = [
    { a: '#c8c3b8', b: '#6e6a64', g: 'rgba(176,172,164,.38)', ink: '#f0ebe3' },
    { a: '#c99558', b: '#6e4828', g: 'rgba(180,116,58,.40)', ink: '#f3d7b4' },
    { a: '#b08cc8', b: '#4c3464', g: 'rgba(150,100,186,.40)', ink: '#ead8f6' },
    { a: '#e6c98a', b: '#8a6230', g: 'rgba(220,180,96,.42)', ink: '#f8edd4' },
    { a: '#e09a58', b: '#7a2c1c', g: 'rgba(168,52,36,.42)', ink: '#f3d4b0' }
  ];
  var CLSN = { warrior: '전사', archer: '궁수', mage: '마법사', assassin: '암살자', priest: '성직자', summoner: '소환사', engineer: '기계공' };

  var HEROES = [
    { id: 'swordsman', name: '성벽의 검객', cls: 'warrior', kind: 'slash', cd: 0.72, dmg: 11, rng: 1.45, aoe: 34, melee: 1, cape: '#4a2420', metal: '#8d8478', hi: '#cfc6b8', lo: '#4e493f', trim: '#c6a15a', skin: '#cbb59a', helm: 'sallet', weapon: 'sword' },
    { id: 'lancer', name: '창기사', cls: 'warrior', kind: 'lance', cd: 1.05, dmg: 16, rng: 2.15, pierce: 1, melee: 1, cape: '#3e2a22', metal: '#9a8f84', hi: '#ddd4c6', lo: '#5a5148', trim: '#b08968', skin: '#d2b89a', helm: 'nasal', weapon: 'spear' },
    { id: 'berserk', name: '광전사', cls: 'warrior', kind: 'slash', cd: 0.55, dmg: 8, rng: 1.32, rage: 1, melee: 1, cape: '#5a1e18', metal: '#6e6258', hi: '#a89888', lo: '#3a322c', trim: '#a33b32', skin: '#b08968', helm: 'horns', weapon: 'axe' },
    { id: 'captain', name: '수호대장', cls: 'warrior', kind: 'slash', cd: 0.95, dmg: 9, rng: 1.5, buff: 0.08, near: 1, melee: 1, cape: '#2c2420', metal: '#b3a48a', hi: '#e6dcc8', lo: '#6a5c48', trim: '#e6d3a1', skin: '#e0c8a8', helm: 'crest', weapon: 'banner' },
    { id: 'longbow', name: '장궁수', cls: 'archer', kind: 'arrow', cd: 0.48, dmg: 7, rng: 3.8, cape: '#3d4632', metal: '#7d6a52', hi: '#cbb89a', lo: '#3e3428', trim: '#c6a15a', skin: '#d2b48c', helm: 'hood', weapon: 'bow' },
    { id: 'crossbow', name: '석궁병', cls: 'archer', kind: 'bolt', cd: 1.15, dmg: 20, rng: 3.4, armor: 1.45, cape: '#2e3228', metal: '#8a8175', hi: '#d5d0c6', lo: '#4a463e', trim: '#8a8070', skin: '#c4b09a', helm: 'kettle', weapon: 'crossbow' },
    { id: 'volley', name: '화살비', cls: 'archer', kind: 'arrow', cd: 1.25, dmg: 6, rng: 3.2, shots: 3, shotMul: 0.62, cape: '#4a3b2a', metal: '#a08c6a', hi: '#e6d3b0', lo: '#5a4630', trim: '#c6a15a', skin: '#e0c4a0', helm: 'none', weapon: 'bow' },
    { id: 'poisonbow', name: '독화살', cls: 'archer', kind: 'poison', cd: 0.7, dmg: 4, rng: 3.3, poison: 1, cape: '#2a3324', metal: '#5c6a48', hi: '#a8b48a', lo: '#2e3824', trim: '#6b8f4e', skin: '#cbb89a', helm: 'mask', weapon: 'bow' },
    { id: 'flame', name: '화염술사', cls: 'mage', kind: 'fire', cd: 1.2, dmg: 12, rng: 2.8, aoe: 48, magic: 1, cape: '#4a2218', metal: '#6a4030', hi: '#c48a62', lo: '#3a2218', trim: '#e07a3a', skin: '#d2b09a', helm: 'circlet', weapon: 'staff' },
    { id: 'frost', name: '서리마법', cls: 'mage', kind: 'frost', cd: 0.9, dmg: 6, rng: 2.7, slow: 0.35, magic: 1, cape: '#2a333c', metal: '#8a97a2', hi: '#d5dde4', lo: '#3a444c', trim: '#b7c4ce', skin: '#e6d3c4', helm: 'circlet', weapon: 'staff' },
    { id: 'lightning', name: '번개술사', cls: 'mage', kind: 'chain', cd: 1.15, dmg: 11, rng: 2.9, chain: 3, magic: 1, cape: '#3a3428', metal: '#c6a15a', hi: '#f0e2c0', lo: '#6a5430', trim: '#e6d3a1', skin: '#e0c8a8', helm: 'horns', weapon: 'staff' },
    { id: 'curse', name: '저주술사', cls: 'mage', kind: 'curse', cd: 1.0, dmg: 5, rng: 2.8, curse: 1, magic: 1, cape: '#2a1c28', metal: '#6a4a58', hi: '#c4a0aa', lo: '#3a2430', trim: '#a36a78', skin: '#c4a898', helm: 'hood', weapon: 'book' },
    { id: 'shadow', name: '그림자칼', cls: 'assassin', kind: 'slash', cd: 0.62, dmg: 13, rng: 1.7, execute: 0.07, melee: 1, cape: '#1a1a1e', metal: '#4a4a52', hi: '#9a9aa2', lo: '#222228', trim: '#8a3040', skin: '#b89a88', helm: 'mask', weapon: 'dagger' },
    { id: 'dagger', name: '암살표', cls: 'assassin', kind: 'dagger', cd: 0.58, dmg: 8, rng: 2.6, gold: 2, cape: '#2a2224', metal: '#8a8078', hi: '#d2c8c0', lo: '#4a403c', trim: '#c6a15a', skin: '#d2b49a', helm: 'hood', weapon: 'dagger' },
    { id: 'venom', name: '맹독객', cls: 'assassin', kind: 'venom', cd: 0.8, dmg: 5, rng: 2.2, poison: 2, cape: '#1e281c', metal: '#3e4a34', hi: '#8a9a72', lo: '#1e2818', trim: '#5a7a3a', skin: '#c4b09a', helm: 'mask', weapon: 'dagger' },
    { id: 'cleric', name: '성직자', cls: 'priest', kind: 'smite', cd: 1.1, dmg: 8, rng: 2.6, heal: 0.035, magic: 1, cape: '#d9d0c0', metal: '#c6a15a', hi: '#f4efe4', lo: '#8a7a58', trim: '#e6d3a1', skin: '#e6d3c4', helm: 'circlet', weapon: 'mace' },
    { id: 'chant', name: '성가대', cls: 'priest', kind: 'smite', cd: 1.4, dmg: 4, rng: 2.4, buff: 0.1, magic: 1, cape: '#cfc6b4', metal: '#8a8070', hi: '#e6e0d4', lo: '#5a5348', trim: '#c6a15a', skin: '#e0c8b0', helm: 'none', weapon: 'banner' },
    { id: 'bless', name: '축복사', cls: 'priest', kind: 'smite', cd: 0.95, dmg: 7, rng: 2.5, crit: 0.15, magic: 1, cape: '#e6dcc8', metal: '#b7a27a', hi: '#f4ecdc', lo: '#6a5c40', trim: '#e6d3a1', skin: '#f0ddc4', helm: 'circlet', weapon: 'book' },
    { id: 'skull', name: '해골소환사', cls: 'summoner', kind: 'bone', cd: 0.85, dmg: 6, rng: 2.7, shots: 2, shotMul: 0.75, magic: 1, cape: '#2a2622', metal: '#cfc6b4', hi: '#f0ebe2', lo: '#6a645c', trim: '#e6d3a1', skin: '#cbb8a4', helm: 'skull', weapon: 'staff' },
    { id: 'wolf', name: '늑대사제', cls: 'summoner', kind: 'wolf', cd: 0.7, dmg: 9, rng: 2.05, cape: '#3a2e24', metal: '#6a5344', hi: '#c4a48a', lo: '#3a2c22', trim: '#a36a3a', skin: '#c4a080', helm: 'horns', weapon: 'claw' },
    { id: 'plague', name: '역병술사', cls: 'summoner', kind: 'cloud', cd: 1.35, dmg: 7, rng: 2.5, aoe: 54, poison: 1, magic: 1, cape: '#2e3328', metal: '#6a7058', hi: '#b4baa4', lo: '#32382c', trim: '#6b8f4e', skin: '#c4b89a', helm: 'hood', weapon: 'staff' },
    { id: 'ballista', name: '쇠뇌공', cls: 'engineer', kind: 'ballista', cd: 1.35, dmg: 22, rng: 3.9, armor: 1.3, cape: '#3a342c', metal: '#8a7358', hi: '#d2c0a4', lo: '#4a3c2c', trim: '#c6a15a', skin: '#d2b89a', helm: 'kettle', weapon: 'crossbow' },
    { id: 'gear', name: '톱니공', cls: 'engineer', kind: 'gear', cd: 0.8, dmg: 6, rng: 2.2, slow: 0.28, cape: '#2c2824', metal: '#a07a48', hi: '#e0c090', lo: '#5a4028', trim: '#c68a48', skin: '#c4a888', helm: 'goggles', weapon: 'hammer' },
    { id: 'powder', name: '화약공', cls: 'engineer', kind: 'bomb', cd: 1.55, dmg: 15, rng: 2.6, aoe: 60, cape: '#3a2a22', metal: '#6a5040', hi: '#c4a090', lo: '#3a2820', trim: '#a33b32', skin: '#d2b09a', helm: 'none', weapon: 'bomb' }
  ];
  var HERO = {};
  for (var hi = 0; hi < HEROES.length; hi++) HERO[HEROES[hi].id] = HEROES[hi];

  var BASE = {
    n: { name: '보병', hp: 22, spd: 1, leak: 1, gold: 3, sc: 10, phys: 1, mag: 1 },
    f: { name: '질주', hp: 12, spd: 1.62, leak: 1, gold: 2, sc: 12, phys: 1, mag: 1 },
    a: { name: '장갑', hp: 48, spd: 0.7, leak: 2, gold: 5, sc: 18, phys: 0.55, mag: 1.28 },
    y: { name: '비행', hp: 16, spd: 1.38, leak: 1, gold: 4, sc: 14, phys: 1, mag: 1, fly: 1 },
    s: { name: '분열', hp: 26, spd: 0.88, leak: 1, gold: 3, sc: 8, phys: 1, mag: 1, split: 1 },
    h: { name: '치유', hp: 32, spd: 0.82, leak: 2, gold: 6, sc: 22, phys: 1, mag: 0.9, heal: 1 }
  };
  var BOSSES = [
    { name: '성문 파쇄자', hp: 520, spd: 0.58, leak: 4, sc: 500, pat: 'charge' },
    { name: '역병 군주', hp: 680, spd: 0.5, leak: 4, sc: 700, pat: 'spawn' },
    { name: '흑염룡', hp: 860, spd: 0.55, leak: 5, sc: 900, pat: 'breath', fly: 1 },
    { name: '흑왕', hp: 1100, spd: 0.46, leak: 6, sc: 1200, pat: 'enrage' }
  ];
  var CARDS = [
    { id: 'dmg', name: '피의 각인', desc: '모든 영웅 공격력 +12%', rar: 1 },
    { id: 'rate', name: '전투의 북', desc: '공격 속도 +10%', rar: 1 },
    { id: 'gold', name: '약탈', desc: '획득 골드 +20%', rar: 1 },
    { id: 'cost', name: '소환 계약', desc: '소환 비용 -12%', rar: 1 },
    { id: 'gate', name: '성문 수리', desc: '성문 내구 +4', rar: 1 },
    { id: 'purse', name: '금고', desc: '골드 +90', rar: 1 },
    { id: 'hunter', name: '사냥꾼의 눈', desc: '궁수·기계공 사거리 +14%', rar: 1 },
    { id: 'slow', name: '늪의 숨', desc: '감속 +12%', rar: 2 },
    { id: 'poison', name: '맹독 항아리', desc: '독 피해 +25%', rar: 2 },
    { id: 'boss', name: '용살', desc: '보스 피해 +20%', rar: 2 },
    { id: 'bulwark', name: '철벽', desc: '전사 공격력 +20%', rar: 2 },
    { id: 'arcane', name: '마력 순환', desc: '마법사 공격력 +20%', rar: 2 },
    { id: 'surge', name: '연격의 맥', desc: '연격 유지 +1.5초', rar: 2 },
    { id: 'frenzy', name: '광란', desc: '공격 속도 +30%, 성문 내구 -1', rar: 2 },
    { id: 'rank', name: '강제 승급', desc: '무작위 영웅 등급 +1', rar: 2 },
    { id: 'free', name: '공짜 소환', desc: '희귀 이상 영웅 1명', rar: 2 },
    { id: 'luck', name: '운명의 눈', desc: '신화 확률 +0.4%', rar: 3 },
    { id: 'pierce', name: '균열', desc: '적 방어 40% 무시', rar: 3 }
  ];
  var RAR_C = ['#b08a58', '#b48cd0', '#e8c478'];
  var RAR_N = ['보통', '특별', '전설'];

  var SELL = [8, 22, 55, 140, 340];
  /* 성수(액티브 스킬). 처치로 모으는 기운을 써서 전황을 직접 바꾼다. */
  var SKILLS = {
    bolt: { cost: 5, name: '운명의 낙뢰', hint: '지점을 탭해 광역 낙뢰' },
    ward: { cost: 3, name: '성문의 방벽', hint: '6초 방벽 + 공격 속도' }
  };
  var EN_MAX = 10;
  var fx = new A.FX();

  var board, foes = [], shots = [], gold = 40, summons = 0, wave = 1, life = 10, maxLife = 10, score = 0, kills = 0, bossKills = 0;
  var phase = 'wait', queue = [], qi = 0, spawnT = 0, clearT = 0, cleared = 0, speed = 1, cur = 0, sel = -1, hold = 0, holdKind = '', choosing = false, choices = [];
  var mod = { dmg: 0, rate: 0, gold: 0, cost: 0, slow: 0, poison: 0, boss: 0, myth: 0, rng: 0, warrior: 0, mage: 0, pierce: 0, comboT: 0 }, diceUses = 0, diceFace = -1, mythSlot = -1, bossName = '', dyingT = 0, dead = false, finished = false, stoneGain = 0;
  var playT = 0, tutStep = 9, tutT = 0, hitSnd = 0, uid = 1, mood = '', warnCap = false, dust = [], introT, introDone, introLen, introSeen;
  var cells, laneX, yTop, yBot, laneLen, connLen, pathLen, pathGap, laneW = 40, gate, bg, btnRects = [], skillRects = [], enBar = null, panelBuilt;
  var chapter = 0, paths = [], field = null, mapScale = 1, decor = [], lavas = [], amb = [], crosses = [];
  var drag = null, keys = {};
  var energy = 0, wardT = 0, aim = null, silence = 0, aimT = 0;
  var combo = 0, comboT = 0, comboBest = 0, waveLeft = 0, waveTotal = 0, wardPulse = 0;
  var peekId = null, synTier = {}, waveTag = '';
  var dmgs = [], boltFx = [], seal = null, skillFlash = 0, tracers = [];
  var viewScale = 1, uiLineY = 0, bossIx = 0;
  var ART = {}, artLeft = 0, artReady = false;
  var DETAIL = {}, detailsReady = false;
  var cellCache = {}, tokenCache = {}, cellStamp = '';
  var reveal = null, embers = [], torches = [], pops = [];
  var META_KEY = 'neowa_summon_meta';
  var meta = loadMeta();

  function loadMeta() {
    var d = { stones: 0, atk: 0, gold: 0, gate: 0, luck: 0, codex: {} };
    try {
      var o = JSON.parse(A.get(META_KEY, '') || 'null');
      if (o) {
        d.stones = o.stones || 0; d.atk = o.atk || 0; d.gold = o.gold || 0; d.gate = o.gate || 0; d.luck = o.luck || 0;
        if (o.codex) d.codex = o.codex;
      }
    } catch (e) {}
    return d;
  }
  function saveMeta() { A.set(META_KEY, JSON.stringify(meta)); }
  function unlock(id, rank) {
    var prev = meta.codex[id];
    if (prev == null || rank > prev) { meta.codex[id] = rank; saveMeta(); }
  }

  function rng01(seed) {
    var a = seed || 1;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function geo(sh) {
    growBoard(sh);
    W = sh.W; H = sh.H; land = !!sh.land;
    viewScale = sh.cssScale > 0.05 ? sh.cssScale : 1;
    layout();
    bakeBG();
    buildPanel(sh);
  }
  function px(n) { return Math.max(1, Math.round(n / viewScale)); }
  function growBoard(sh) {
    var wrap = sh.wrap;
    if (!wrap) return;
    var landNow = !!sh.land;
    var pw = 0;
    if (landNow) {
      var iw = window.innerWidth || 800;
      var ih = window.innerHeight || 600;
      pw = Math.round(Math.max(168, Math.min(220, iw * 0.18)));
      if (ih < 520) pw = Math.round(Math.max(148, Math.min(186, iw * 0.24)));
      document.body.style.setProperty('--pw', pw + 'px');
    }
    var aw, ah;
    if (landNow) {
      aw = wrap.clientWidth - 32 - pw - 20;
      ah = wrap.clientHeight - 24;
    } else {
      aw = wrap.clientWidth;
      ah = wrap.clientHeight;
      if (wrap.classList.contains('wide')) aw -= 2 * (220 + 28);
    }
    aw = Math.floor(aw); ah = Math.floor(ah);
    if (aw < 120 || ah < 160) return;
    var lh = 960;
    var lw = Math.round(lh * aw / ah);
    sh.W = lw; sh.H = lh;
    var dpr = Math.min(window.devicePixelRatio || 1, (A.dprCap || 2));
    sh.stage.style.setProperty('--sw', aw + 'px');
    sh.stage.style.setProperty('--sh', ah + 'px');
    sh.canvas.width = Math.max(1, Math.round(aw * dpr));
    sh.canvas.height = Math.max(1, Math.round(ah * dpr));
    sh.scale = (ah * dpr) / lh;
    sh.cssScale = ah / lh;
  }
  /* 네 장. 좌표는 0~1. 길은 골목 중심을 타고, 칸은 그 사이 마당에 둔다.
     길 길이(기준 520x760, 테두리 보정 전): 1장 22.6/15.1초, 2장 20.4/14.6초, 3장 23.1/13.2초, 4장 22.9/15초 안팎.
     실제 이동은 맵 배율과 같은 비율로 빨라져 화면 크기와 상관없이 이 시간이 유지된다. */
  function gridCells(xs, ys, cw, chh, skip, buffs) {
    var out = [], r, c, k, cell;
    skip = skip || {};
    buffs = buffs || {};
    for (r = 0; r < ys.length; r++) {
      for (c = 0; c < xs.length; c++) {
        k = c + ',' + r;
        if (skip[k]) continue;
        cell = [xs[c], ys[r], cw, chh];
        if (buffs[k]) cell.push(buffs[k]);
        out.push(cell);
      }
    }
    return out;
  }
  var MAP_XS = [0.08, 0.31, 0.54, 0.77], MAP_YS = [0.06, 0.30, 0.54, 0.78];
  var MAP_XS3 = [0.07, 0.29, 0.51, 0.73], MAP_YS3 = [0.07, 0.24, 0.41, 0.58, 0.75];
  var THEME = [
    { a: '#14110e', b: '#261c16', c: '#0c0a08', stone: '46,34,26', path: '#2a221c', pathIn: '#4a3b2e', edge: 'rgba(198,161,90,.38)' },
    { a: '#101610', b: '#1c2a1c', c: '#0c120e', stone: '32,46,30', path: '#243028', pathIn: '#3c4e38', edge: 'rgba(150,180,100,.34)' },
    { a: '#1c100c', b: '#321810', c: '#120806', stone: '56,30,20', path: '#3a2418', pathIn: '#5c3a28', edge: 'rgba(220,110,40,.4)' },
    { a: '#100e16', b: '#1c1824', c: '#08070c', stone: '36,32,48', path: '#221e2a', pathIn: '#3a3448', edge: 'rgba(210,180,110,.36)' }
  ];
  var MAPS = [
    {
      name: '무너진 성문 앞 광장', sub: '성문 파쇄자의 돌격',
      routes: [
        { pts: [[0.03, 0.02], [0.03, 0.71], [0.72, 0.71], [0.72, 0.23], [0.26, 0.23], [0.26, 0.96], [0.50, 0.97]], br: [1] },
        { pts: [[0.49, 0.02], [0.49, 0.23], [0.26, 0.23], [0.26, 0.47], [0.96, 0.47], [0.96, 0.71], [0.49, 0.71], [0.49, 0.96], [0.50, 0.97]], br: [4] }
      ],
      cells: gridCells(MAP_XS, MAP_YS, 0.13, 0.10, {}, { '1,0': 'high', '3,1': 'high', '2,1': 'altar', '0,3': 'banner' }),
      lava: [[[0.02, 0.71], [0.78, 0.71]], [[0.20, 0.47], [0.98, 0.47]]],
      decor: [
        ['pillar', 0.02, 0.16], ['pillar', 0.98, 0.14], ['pillar', 0.02, 0.84], ['pillar', 0.97, 0.84],
        ['torch', 0.16, 0.02], ['torch', 0.62, 0.02], ['torch', 0.50, 0.985], ['torch', 0.98, 0.34],
        ['banner', 0.98, 0.08], ['banner', 0.02, 0.62],
        ['rubble', 0.40, 0.02], ['rubble', 0.84, 0.02], ['rubble', 0.08, 0.98], ['rubble', 0.02, 0.42]
      ]
    },
    {
      name: '역병 도는 습지 마을', sub: '역병 군주의 숨결',
      routes: [
        { pts: [[0.03, 0.02], [0.03, 0.23], [0.96, 0.23], [0.96, 0.47], [0.26, 0.47], [0.26, 0.71], [0.72, 0.71], [0.72, 0.96], [0.42, 0.97]], br: [1, 5] },
        { pts: [[0.96, 0.02], [0.96, 0.23], [0.49, 0.23], [0.49, 0.47], [0.72, 0.47], [0.72, 0.71], [0.26, 0.71], [0.26, 0.96], [0.42, 0.97]], br: [4] }
      ],
      cells: gridCells(MAP_XS, MAP_YS, 0.13, 0.10, { '2,1': 1 }, { '1,0': 'high', '0,1': 'high', '1,2': 'altar', '3,2': 'banner' }),
      lava: [[[0.08, 0.23], [0.90, 0.23]], [[0.30, 0.71], [0.78, 0.71]]],
      decor: [
        ['cage', 0.02, 0.12], ['cage', 0.98, 0.36], ['cage', 0.02, 0.58],
        ['lantern', 0.40, 0.02], ['lantern', 0.42, 0.985], ['lantern', 0.98, 0.12], ['lantern', 0.02, 0.90],
        ['puddle', 0.18, 0.02], ['puddle', 0.70, 0.02], ['puddle', 0.08, 0.98], ['puddle', 0.98, 0.62],
        ['tree', 0.98, 0.80], ['tree', 0.02, 0.36], ['tree', 0.55, 0.98]
      ]
    },
    {
      name: '불타는 협곡', sub: '흑염룡의 둥지',
      routes: [
        { pts: [[0.03, 0.02], [0.03, 0.47], [0.72, 0.47], [0.72, 0.23], [0.26, 0.23], [0.26, 0.71], [0.96, 0.71], [0.96, 0.96], [0.62, 0.97]], br: [1, 5] },
        { pts: [[0.49, 0.02], [0.49, 0.23], [0.96, 0.23], [0.96, 0.71], [0.49, 0.71], [0.49, 0.96], [0.62, 0.97]], br: [3] }
      ],
      cells: gridCells(MAP_XS, MAP_YS, 0.13, 0.10, { '1,0': 1, '2,0': 1 }, { '0,0': 'high', '3,0': 'high', '1,2': 'altar', '0,3': 'banner' }),
      lava: [[[0.02, 0.47], [0.80, 0.47]], [[0.20, 0.71], [0.98, 0.71]], [[0.40, 0.10], [0.70, 0.16]]],
      decor: [
        ['lavarock', 0.10, 0.02], ['lavarock', 0.36, 0.02], ['lavarock', 0.62, 0.985], ['lavarock', 0.98, 0.40],
        ['spike', 0.20, 0.02], ['spike', 0.80, 0.02], ['spike', 0.98, 0.50], ['spike', 0.02, 0.62],
        ['vent', 0.98, 0.16], ['vent', 0.02, 0.14], ['vent', 0.15, 0.98],
        ['wreck', 0.02, 0.86], ['wreck', 0.98, 0.08]
      ]
    },
    {
      name: '흑왕의 옥좌 성채', sub: '흑왕의 옥좌',
      routes: [
        { pts: [[0.02, 0.02], [0.02, 0.712], [0.682, 0.712], [0.682, 0.202], [0.242, 0.202], [0.242, 0.96], [0.50, 0.98]], br: [1] },
        { pts: [[0.97, 0.02], [0.97, 0.202], [0.682, 0.202], [0.682, 0.372], [0.462, 0.372], [0.462, 0.712], [0.242, 0.712], [0.242, 0.96], [0.50, 0.98]], br: [5] }
      ],
      cells: gridCells(MAP_XS3, MAP_YS3, 0.125, 0.095, { '1,4': 1, '2,4': 1 }, { '0,0': 'high', '3,0': 'high', '1,2': 'altar', '0,3': 'banner', '3,2': 'banner' }),
      lava: [[[0.02, 0.712], [0.72, 0.712]]],
      decor: [
        ['obelisk', 0.16, 0.02], ['obelisk', 0.40, 0.02], ['obelisk', 0.62, 0.02], ['obelisk', 0.84, 0.02],
        ['obelisk', 0.02, 0.40], ['obelisk', 0.98, 0.40],
        ['banner', 0.02, 0.18], ['banner', 0.98, 0.18], ['banner', 0.02, 0.70], ['banner', 0.98, 0.70],
        ['candelabra', 0.30, 0.02], ['candelabra', 0.70, 0.02], ['candelabra', 0.50, 0.985],
        ['candelabra', 0.02, 0.55], ['candelabra', 0.98, 0.55],
        ['throne', 0.02, 0.88], ['throne', 0.98, 0.88]
      ]
    }
  ];

  function mapPt(nx, ny) {
    var rim = 28 * mapScale;
    var x0 = field.x + rim, y0 = field.y + rim;
    var ww = Math.max(40, field.w - rim * 2), hh = Math.max(40, field.h - rim * 2);
    return { x: x0 + nx * ww, y: y0 + ny * hh };
  }
  function buildRoute(spec) {
    var pts = [], seg = [], br = {}, i, a, b, d, len = 0;
    for (i = 0; i < spec.pts.length; i++) pts.push(mapPt(spec.pts[i][0], spec.pts[i][1]));
    for (i = 0; i < pts.length - 1; i++) {
      a = pts[i]; b = pts[i + 1];
      d = Math.hypot(b.x - a.x, b.y - a.y);
      seg.push(d); len += d;
    }
    if (spec.br) for (i = 0; i < spec.br.length; i++) br[spec.br[i]] = 1;
    return { pts: pts, seg: seg, len: Math.max(1, len), br: br };
  }
  function pointAlong(path, dist) {
    if (!path || !path.pts.length) return { x: field ? field.x : 0, y: field ? field.y : 0 };
    var d = Math.max(0, dist), i, t, a, b;
    for (i = 0; i < path.seg.length; i++) {
      if (d <= path.seg[i] || i === path.seg.length - 1) {
        t = path.seg[i] > 0 ? d / path.seg[i] : 0;
        if (t > 1) t = 1;
        a = path.pts[i]; b = path.pts[i + 1];
        return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      }
      d -= path.seg[i];
    }
    return path.pts[path.pts.length - 1];
  }
  function pathOf(f) {
    var i = f && f.path ? f.path : 0;
    if (!paths.length) return null;
    if (i < 0 || i >= paths.length) i = 0;
    return paths[i];
  }
  function pathLenOf(f) {
    var p = pathOf(f);
    return p && p.len ? p.len : (pathLen || 1);
  }
  function posOf(f) { return pointAlong(pathOf(f), f ? f.dist : 0); }
  function segCross(a, b, c, d) {
    var rpx = b.x - a.x, rpy = b.y - a.y, spx = d.x - c.x, spy = d.y - c.y;
    var den = rpx * spy - rpy * spx;
    if (Math.abs(den) < 0.01) return null;
    var t = ((c.x - a.x) * spy - (c.y - a.y) * spx) / den;
    var u = ((c.x - a.x) * rpy - (c.y - a.y) * rpx) / den;
    if (t > 0.12 && t < 0.88 && u > 0.12 && u < 0.88) return { x: a.x + rpx * t, y: a.y + rpy * t };
    return null;
  }
  function findCrosses() {
    crosses = [];
    var a, b, i, j, hit;
    if (paths.length < 2) return;
    for (i = 0; i < paths[0].pts.length - 1; i++) {
      for (j = 0; j < paths[1].pts.length - 1; j++) {
        hit = segCross(paths[0].pts[i], paths[0].pts[i + 1], paths[1].pts[j], paths[1].pts[j + 1]);
        if (hit) crosses.push(hit);
      }
    }
  }
  function placeDecor(list) {
    decor = [];
    torches = [];
    if (!list) return;
    var i, p, x, y, bad, j, s, pt, n;
    for (i = 0; i < list.length; i++) {
      p = list[i];
      x = field.x + p[1] * field.w;
      y = field.y + p[2] * field.h;
      bad = false;
      for (j = 0; j < paths.length && !bad; j++) {
        n = 28;
        for (s = 0; s <= n; s++) {
          pt = pointAlong(paths[j], paths[j].len * s / n);
          if (Math.hypot(pt.x - x, pt.y - y) < laneW * 0.95) { bad = true; break; }
        }
      }
      if (bad && !glowKind(p[0])) continue;
      if (bad) {
        x += laneW * 0.9;
        if (x > field.x + field.w - 8) x -= laneW * 1.8;
      }
      decor.push({ k: p[0], x: x, y: y });
      if (glowKind(p[0])) torches.push([x, y, p[0]]);
    }
  }
  function buildAmb() {
    amb = [];
    if (!field) return;
    var n = chapter === 1 ? 16 : 22, i;
    for (i = 0; i < n; i++) {
      amb.push({
        x: field.x + Math.random() * field.w,
        y: field.y + Math.random() * field.h,
        v: 10 + Math.random() * 26,
        s: 1 + Math.random() * 2.2,
        a: 0.14 + Math.random() * 0.3,
        w: Math.random() * 6.28
      });
    }
  }
  function fitChapter() {
    var spec = MAPS[chapter] || MAPS[0];
    var i, c, p, q;
    paths = [];
    for (i = 0; i < spec.routes.length; i++) paths.push(buildRoute(spec.routes[i]));
    pathLen = 1;
    for (i = 0; i < paths.length; i++) if (paths[i].len > pathLen) pathLen = paths[i].len;
    cells = [];
    for (i = 0; i < spec.cells.length; i++) {
      c = spec.cells[i];
      p = mapPt(c[0], c[1]);
      q = mapPt(c[0] + c[2], c[1] + c[3]);
      cells.push({ x: p.x, y: p.y, w: Math.max(8, q.x - p.x), h: Math.max(8, q.y - p.y), buff: c[4] || '' });
    }
    SLOTS = cells.length;
    laneW = Math.max(16, 34 * mapScale);
    pathGap = 86 * mapScale;
    gate = paths[0].pts[paths[0].pts.length - 1];
    lavas = [];
    if (spec.lava) {
      for (i = 0; i < spec.lava.length; i++) {
        var lp = [], j;
        for (j = 0; j < spec.lava[i].length; j++) lp.push(mapPt(spec.lava[i][j][0], spec.lava[i][j][1]));
        lavas.push(lp);
      }
    }
    findCrosses();
    placeDecor(spec.decor);
    buildAmb();
    laneX = [];
    for (i = 0; i < paths[0].pts.length; i++) laneX.push(paths[0].pts[i].x);
    yTop = field.y;
    yBot = field.y + field.h;
    if (cells[0]) {
      var stamp = chapter + ':' + Math.round(cells[0].w) + 'x' + Math.round(cells[0].h);
      if (stamp !== cellStamp) { cellStamp = stamp; cellCache = {}; }
    }
    ensureStages();
  }
  function reachOf(id, slot) {
    var h = HERO[id];
    if (!h) return 80 * mapScale;
    var reach = 86 * h.rng * mapScale;
    if (mod.rng && (h.cls === 'archer' || h.cls === 'engineer')) reach *= 1 + mod.rng;
    if (cells[slot] && cells[slot].buff === 'high') reach *= 1.2;
    return reach;
  }
  function migrateBoard(sell) {
    if (!board) {
      board = [];
      var n; for (n = 0; n < SLOTS; n++) board.push(null);
      return;
    }
    var kept = [], i, g = 0, next = [];
    for (i = 0; i < board.length; i++) if (board[i]) kept.push(board[i]);
    kept.sort(function (a, b) { return b.rank - a.rank; });
    for (i = 0; i < SLOTS; i++) next.push(kept[i] || null);
    if (sell) {
      for (i = SLOTS; i < kept.length; i++) g += SELL[kept[i].rank] || 0;
      if (g) gold += g;
    }
    board = next;
    if (cur >= SLOTS) cur = 0;
    if (sel >= SLOTS) sel = -1;
  }


  function layout() {
    var top, bot, h1 = 0, h2 = 0, gap = 0, y1 = 0, y2 = 0;
    btnRects = []; skillRects = []; enBar = null;
    if (!land) {
      h1 = px(44);
      h2 = px(36);
      gap = Math.max(3, px(3));
      var padB = px(6);
      y1 = H - padB - h1;
      y2 = y1 - gap - h2;
      uiLineY = y2 - px(4);
      bot = H - uiLineY + px(14);
      top = px(48) + px(2);
    } else {
      uiLineY = H - px(6);
      bot = px(10);
      top = px(50) + px(2);
    }
    var pad = 10;
    var innerW = W - pad * 2;
    var innerH = Math.max(160, H - top - bot);
    var canW = 520, canH = 760;
    mapScale = Math.min(innerW / canW, innerH / canH);
    if (mapScale < 0.35) mapScale = 0.35;
    var mw = canW * mapScale, mh = canH * mapScale;
    field = { x: pad + (innerW - mw) / 2, y: top + (innerH - mh) / 2, w: mw, h: mh };
    fitChapter();
    if (!land) {
      var x0 = 8;
      var inner = W - 16 - gap * 3;
      var w1 = Math.floor(inner * 0.28);
      var w2 = Math.floor(inner * 0.22);
      var w3 = Math.floor(inner * 0.28);
      var w4 = inner - w1 - w2 - w3;
      btnRects.push({ id: 'summon', x: x0, y: y1, w: w1, h: h1 });
      btnRects.push({ id: 'sell', x: x0 + w1 + gap, y: y1, w: w2, h: h1 });
      btnRects.push({ id: 'dice', x: x0 + w1 + w2 + gap * 2, y: y1, w: w3, h: h1 });
      btnRects.push({ id: 'speed', x: x0 + w1 + w2 + w3 + gap * 3, y: y1, w: w4, h: h1 });
      /* 성수 줄: 낙뢰 · 기운 · 방벽 */
      var sw = Math.floor((W - 16 - gap * 2) * 0.5);
      enBar = { x: x0, y: y2, w: W - 16, h: h2 };
      skillRects.push({ id: 'bolt', x: x0, y: y2, w: sw - 30, h: h2 });
      skillRects.push({ id: 'ward', x: W - x0 - (sw - 30), y: y2, w: sw - 30, h: h2 });
    } else {
      /* 가로 화면: 스킬 버튼은 오른쪽 패널(DOM)에 둔다 */
      enBar = { x: 0, y: 0, w: 0, h: 0 };
    }
  }

  function bakeBG() {
    if (!W || !H) return;
    bg = document.createElement('canvas');
    bg.width = W; bg.height = H;
    var g = bg.getContext('2d');
    var th = THEME[chapter] || THEME[0];
    var rnd = rng01(700 + chapter * 19);
    var bgIm = stageIm('bg');
    if (bgIm) {
      var cr = coverFill(bgIm.width, bgIm.height, W, H, 0.5, 0.5);
      g.drawImage(bgIm, cr.sx, cr.sy, cr.sw, cr.sh, 0, 0, W, H);
      g.fillStyle = 'rgba(6,4,3,.12)';
      g.fillRect(0, 0, W, H);
    } else {
      var grd = g.createLinearGradient(0, 0, 0, H);
      grd.addColorStop(0, th.a);
      grd.addColorStop(0.5, th.b);
      grd.addColorStop(1, th.c);
      g.fillStyle = grd; g.fillRect(0, 0, W, H);
      paintGround(g, rnd, th);
    }
    paintFlows(g, th, 0);
    if (paths && paths.length) {
      g.lineCap = 'round'; g.lineJoin = 'round';
      var pathIm = stageIm('path');
      var lw = Math.max(14, laneW * 0.72);
      strokeRoutes(g, th.path, lw);
      if (pathIm) stampRoutes(g, pathIm);
      else {
        g.strokeStyle = th.pathIn; g.lineWidth = lw * 0.55;
        strokeRoutes(g);
        g.strokeStyle = th.edge; g.lineWidth = 1.6;
        strokeRoutes(g);
      }
      paintBridges(g);
      paintMouths(g);
      paintCrosses(g);
    }
    paintPedestals(g, th);
    paintDecorBaked(g);
    paintTorchGlow(g);
    if (gate) {
      var gateIm = stageIm('gate');
      if (!gateIm && chapter === 3) gateIm = stageIm('throne');
      if (gateIm) {
        var gw = Math.max(78, laneW * 2.6);
        var gh = gw * (gateIm.height / Math.max(1, gateIm.width));
        g.drawImage(gateIm, gate.x - gw / 2, gate.y - gh * 0.78, gw, gh);
      } else drawGate(g, gate.x, gate.y, Math.max(0.8, mapScale));
    }
    var vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.2, W / 2, H / 2, Math.max(W, H) * 0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, bgIm ? 'rgba(0,0,0,.28)' : 'rgba(0,0,0,.5)');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
  }
  function paintGround(g, rnd, th) {
    var i, x, y, sw, sh, parts;
    parts = th.stone.split(',');
    for (i = 0; i < 90; i++) {
      x = rnd() * W; y = rnd() * H;
      sw = 18 + rnd() * 70; sh = 10 + rnd() * 32;
      g.fillStyle = 'rgba(' + parts[0] + ',' + parts[1] + ',' + parts[2] + ',' + (0.18 + rnd() * 0.28) + ')';
      A.rr(g, x, y, sw, sh, 2); g.fill();
    }
    g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 1;
    for (i = 0; i < 22; i++) {
      x = rnd() * W; y = rnd() * H;
      g.beginPath(); g.moveTo(x, y);
      g.lineTo(x + (rnd() - 0.5) * 80, y + (rnd() - 0.5) * 28);
      g.stroke();
    }
    if (chapter === 1) {
      for (i = 0; i < 16; i++) {
        x = rnd() * W; y = rnd() * H;
        g.fillStyle = 'rgba(30,60,36,' + (0.25 + rnd() * 0.25) + ')';
        g.beginPath(); g.ellipse(x, y, 18 + rnd() * 40, 8 + rnd() * 14, rnd(), 0, 6.3); g.fill();
      }
    }
    if (chapter === 2) {
      g.strokeStyle = 'rgba(180,50,16,.45)'; g.lineWidth = 2;
      for (i = 0; i < 14; i++) {
        x = rnd() * W; y = rnd() * H;
        g.beginPath(); g.moveTo(x, y);
        g.lineTo(x + (rnd() - 0.3) * 120, y + (rnd() - 0.5) * 30);
        g.stroke();
      }
    }
    if (chapter === 3) {
      g.strokeStyle = 'rgba(180,150,80,.18)'; g.lineWidth = 1;
      var step = 64;
      for (x = field ? field.x : 0; x < (field ? field.x + field.w : W); x += step) {
        g.beginPath(); g.moveTo(x, field ? field.y : 0); g.lineTo(x, field ? field.y + field.h : H); g.stroke();
      }
    }
  }
  function paintFlows(g, th, phase) {
    if (!lavas || !lavas.length) return;
    var i, j, col;
    if (chapter === 2) col = 'rgba(190,60,16,.8)';
    else if (chapter === 1) col = 'rgba(36,72,40,.6)';
    else if (chapter === 0) col = 'rgba(28,48,58,.55)';
    else col = 'rgba(12,10,18,.72)';
    g.lineCap = 'butt';
    g.strokeStyle = chapter === 2 ? 'rgba(12,8,6,.9)' : col;
    g.lineWidth = Math.max(chapter === 2 ? 14 : 18, laneW * (chapter === 2 ? 1.15 : 1.45));
    for (i = 0; i < lavas.length; i++) {
      g.beginPath();
      g.moveTo(lavas[i][0].x, lavas[i][0].y + phase);
      for (j = 1; j < lavas[i].length; j++) g.lineTo(lavas[i][j].x, lavas[i][j].y + phase);
      g.stroke();
    }
    if (chapter === 2) {
      g.strokeStyle = 'rgba(120,36,12,.8)';
      g.lineWidth = Math.max(4, laneW * 0.28);
      for (i = 0; i < lavas.length; i++) {
        g.beginPath();
        g.moveTo(lavas[i][0].x, lavas[i][0].y);
        for (j = 1; j < lavas[i].length; j++) g.lineTo(lavas[i][j].x, lavas[i][j].y);
        g.stroke();
      }
    }
  }
  function strokeRoutes(g, color, width) {
    if (color) g.strokeStyle = color;
    if (width) g.lineWidth = width;
    var p, i;
    g.beginPath();
    for (p = 0; p < paths.length; p++) {
      g.moveTo(paths[p].pts[0].x, paths[p].pts[0].y);
      for (i = 1; i < paths[p].pts.length; i++) g.lineTo(paths[p].pts[i].x, paths[p].pts[i].y);
    }
    g.stroke();
  }
  function bridgeLook() {
    if (chapter === 2) return { deck: '#1c1816', alt: '#26201c', band: '#2a2420', rail: '#3a3028', post: '#0e0c0a', cap: '#4a3c34', kind: 'stone' };
    if (chapter === 3) return { deck: '#100e14', alt: '#18161e', band: '#5a4c32', rail: '#221e18', post: '#07060a', cap: '#6a5a38', kind: 'marble' };
    if (chapter === 1) return { deck: '#1a1612', alt: '#221c16', band: '#34302c', rail: '#3a4030', post: '#0e0c0a', cap: '#4a443c', kind: 'wood' };
    return { deck: '#1c1612', alt: '#261e16', band: '#3a3632', rail: '#4a3a2c', post: '#100c0a', cap: '#5a5048', kind: 'wood' };
  }
  function bridgeQuad(g, a, b, nx, ny, hw, ox, oy) {
    g.beginPath();
    g.moveTo(a.x + nx * hw + ox, a.y + ny * hw + oy);
    g.lineTo(b.x + nx * hw + ox, b.y + ny * hw + oy);
    g.lineTo(b.x - nx * hw + ox, b.y - ny * hw + oy);
    g.lineTo(a.x - nx * hw + ox, a.y - ny * hw + oy);
    g.closePath();
  }
  function spanQuad(g, a, ux, uy, nx, ny, len, t0, t1, hw) {
    var x0 = a.x + ux * len * t0, y0 = a.y + uy * len * t0;
    var x1 = a.x + ux * len * t1, y1 = a.y + uy * len * t1;
    g.beginPath();
    g.moveTo(x0 + nx * hw, y0 + ny * hw);
    g.lineTo(x1 + nx * hw, y1 + ny * hw);
    g.lineTo(x1 - nx * hw, y1 - ny * hw);
    g.lineTo(x0 - nx * hw, y0 - ny * hw);
    g.closePath();
  }
  function bridgePeg(g, x, y, s, look) {
    g.fillStyle = 'rgba(0,0,0,.45)';
    g.fillRect(x - s * 0.5 + 1, y - s * 0.2, s, s * 1.15);
    g.fillStyle = look.post;
    g.fillRect(x - s * 0.5, y - s * 1.15, s, s * 1.7);
    g.fillStyle = look.cap;
    g.fillRect(x - s * 0.62, y - s * 1.28, s * 1.24, Math.max(1.6, s * 0.28));
  }
  function paintBridges(g) {
    var look = bridgeLook();
    var p, i, a, b, dx, dy, len, ux, uy, nx, ny, hw, idx, cursor, plank, gap, t0, t1, inset, x, y;
    g.save();
    g.lineCap = 'butt';
    for (p = 0; p < paths.length; p++) {
      for (i = 0; i < paths[p].pts.length - 1; i++) {
        if (!paths[p].br[i]) continue;
        a = paths[p].pts[i]; b = paths[p].pts[i + 1];
        dx = b.x - a.x; dy = b.y - a.y; len = Math.hypot(dx, dy) || 1;
        ux = dx / len; uy = dy / len;
        nx = -uy; ny = ux;
        hw = Math.max(8, laneW * 0.58);
        g.fillStyle = 'rgba(0,0,0,.5)';
        bridgeQuad(g, a, b, nx, ny, hw + 2, 3, 5);
        g.fill();
        g.fillStyle = '#0a0806';
        bridgeQuad(g, a, b, nx, ny, hw, 0, 0);
        g.fill();
        plank = look.kind === 'wood' ? Math.max(4, laneW * 0.2) : Math.max(7, laneW * 0.36);
        gap = Math.max(1.4, laneW * 0.07);
        cursor = gap;
        idx = 0;
        while (cursor < len - gap) {
          t0 = cursor / len;
          t1 = Math.min(len - gap, cursor + plank) / len;
          if (t1 <= t0) break;
          inset = (look.kind !== 'wood' && idx % 2) ? hw * 0.82 : hw * 0.94;
          g.fillStyle = idx % 2 ? look.alt : look.deck;
          spanQuad(g, a, ux, uy, nx, ny, len, t0, t1, inset);
          g.fill();
          if (look.kind === 'wood' && idx % 4 === 3) {
            g.fillStyle = look.band;
            spanQuad(g, a, ux, uy, nx, ny, len, t0, Math.min(t1, t0 + 2.2 / len), hw * 0.94);
            g.fill();
          }
          if (look.kind === 'marble' && idx % 3 === 1) {
            g.strokeStyle = look.band;
            g.lineWidth = 1;
            x = a.x + ux * len * ((t0 + t1) / 2);
            y = a.y + uy * len * ((t0 + t1) / 2);
            g.beginPath();
            g.moveTo(x - nx * inset, y - ny * inset);
            g.lineTo(x + nx * inset, y + ny * inset);
            g.stroke();
          }
          cursor += plank + gap;
          idx++;
        }
        g.strokeStyle = look.rail;
        g.lineWidth = look.kind === 'wood' ? 1.3 : 2;
        g.beginPath();
        g.moveTo(a.x + nx * (hw + 1.5), a.y + ny * (hw + 1.5));
        g.lineTo(b.x + nx * (hw + 1.5), b.y + ny * (hw + 1.5));
        g.moveTo(a.x - nx * (hw + 1.5), a.y - ny * (hw + 1.5));
        g.lineTo(b.x - nx * (hw + 1.5), b.y - ny * (hw + 1.5));
        g.stroke();
        var peg = Math.max(3.2, laneW * 0.16);
        bridgePeg(g, a.x + nx * hw, a.y + ny * hw, peg, look);
        bridgePeg(g, a.x - nx * hw, a.y - ny * hw, peg, look);
        bridgePeg(g, b.x + nx * hw, b.y + ny * hw, peg, look);
        bridgePeg(g, b.x - nx * hw, b.y - ny * hw, peg, look);
      }
    }
    g.restore();
  }
  function paintMouths(g) {
    var p, a, r;
    for (p = 0; p < paths.length; p++) {
      a = paths[p].pts[0];
      r = laneW * 0.62;
      g.fillStyle = 'rgba(0,0,0,.4)';
      g.beginPath(); g.arc(a.x, a.y, r, 0, 6.2832); g.fill();
      g.strokeStyle = (THEME[chapter] || THEME[0]).edge; g.lineWidth = 1.5; g.stroke();
    }
  }
  function paintCrosses(g) {
    var i, r = Math.max(10, laneW * 0.55);
    for (i = 0; i < crosses.length; i++) {
      g.fillStyle = 'rgba(20,16,12,.55)';
      g.beginPath(); g.arc(crosses[i].x, crosses[i].y, r, 0, 6.2832); g.fill();
      g.strokeStyle = 'rgba(198,161,90,.45)'; g.lineWidth = 1.5; g.stroke();
    }
  }
  function paintPedestals(g, th) {
    var i, cl, rim, slotIm = stageIm('slot');
    for (i = 0; i < cells.length; i++) {
      cl = cells[i];
      if (slotIm) paintSlotTile(g, cl, slotIm, i);
      else {
        g.fillStyle = chapter === 1 ? '#141c14' : chapter === 2 ? '#1c120e' : chapter === 3 ? '#14121a' : '#1a1512';
        A.rr(g, cl.x, cl.y, cl.w, cl.h, 8); g.fill();
      }
      rim = 'rgba(198,161,90,.28)';
      if (cl.buff === 'high') rim = 'rgba(160,186,206,.7)';
      else if (cl.buff === 'altar') rim = 'rgba(220,180,90,.8)';
      else if (cl.buff === 'banner') rim = 'rgba(176,64,48,.75)';
      g.strokeStyle = rim; g.lineWidth = cl.buff ? 2 : 1.4; g.stroke();
      if (cl.buff === 'altar') {
        g.strokeStyle = 'rgba(230,200,120,.45)';
        g.beginPath(); g.arc(cl.x + cl.w / 2, cl.y + cl.h / 2, Math.min(cl.w, cl.h) * 0.28, 0, 6.2832); g.stroke();
      }
      if (cl.buff === 'high') {
        g.fillStyle = 'rgba(140,170,190,.16)';
        g.fillRect(cl.x + 3, cl.y + 3, cl.w - 6, 5);
      }
    }
  }
  function paintDecorBaked(g) {
    var i, d, im, s;
    for (i = 0; i < decor.length; i++) {
      d = decor[i];
      if (glowKind(d.k) || d.k === 'flag') continue;
      im = stageIm(d.k);
      s = decoSize(d.k);
      if (im) { g.drawImage(im, d.x - s / 2, d.y - s * 0.92, s, s); continue; }
      paintProp(g, d.k, d.x, d.y, s * 0.45);
    }
  }
  function paintProp(g, k, x, y, s) {
    g.save(); g.translate(x, y);
    if (k === 'pillar') {
      g.fillStyle = '#3a342c';
      g.fillRect(-s * 0.22, -s, s * 0.44, s);
      g.fillStyle = '#6a604e';
      g.fillRect(-s * 0.32, -s, s * 0.64, s * 0.16);
      g.fillStyle = '#2a241c';
      g.fillRect(-s * 0.1, -s * 0.7, s * 0.08, s * 0.4);
    } else if (k === 'skull') {
      g.fillStyle = '#cfc6b4';
      g.beginPath(); g.arc(0, -s * 0.35, s * 0.32, 0, 6.3); g.fill();
      g.fillStyle = '#1a120e';
      g.beginPath(); g.arc(-s * 0.1, -s * 0.4, s * 0.07, 0, 6.3); g.arc(s * 0.1, -s * 0.4, s * 0.07, 0, 6.3); g.fill();
    } else if (k === 'vat') {
      g.fillStyle = '#2a3324';
      g.beginPath(); g.ellipse(0, -s * 0.2, s * 0.38, s * 0.22, 0, 0, 6.3); g.fill();
      g.fillStyle = 'rgba(90,140,50,.7)';
      g.beginPath(); g.ellipse(0, -s * 0.28, s * 0.22, s * 0.1, 0, 0, 6.3); g.fill();
    } else if (k === 'reed') {
      g.strokeStyle = '#3e5a32'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(-4, 0); g.lineTo(-2, -s); g.moveTo(2, 0); g.lineTo(5, -s * 0.8); g.stroke();
    } else if (k === 'rubble') {
      g.fillStyle = '#4a4036';
      g.beginPath(); g.moveTo(-s * 0.4, 0); g.lineTo(-s * 0.1, -s * 0.45); g.lineTo(s * 0.2, 0); g.fill();
      g.fillStyle = '#6a5c4c';
      g.fillRect(s * 0.05, -s * 0.28, s * 0.28, s * 0.16);
    } else if (k === 'torch') {
      g.fillStyle = '#3a2a1c';
      g.fillRect(-2, -s * 0.7, 4, s * 0.7);
    }
    g.restore();
  }
  function paintTorchGlow(g) {
    var i, x, y, tg;
    for (i = 0; i < torches.length; i++) {
      x = torches[i][0]; y = torches[i][1];
      tg = g.createRadialGradient(x, y, 2, x, y, 90);
      if (chapter === 1) {
        tg.addColorStop(0, 'rgba(140,180,80,.22)');
        tg.addColorStop(1, 'rgba(80,120,40,0)');
      } else if (chapter === 2) {
        tg.addColorStop(0, 'rgba(255,90,30,.34)');
        tg.addColorStop(1, 'rgba(160,40,10,0)');
      } else if (chapter === 3) {
        tg.addColorStop(0, 'rgba(180,150,80,.22)');
        tg.addColorStop(1, 'rgba(80,60,30,0)');
      } else {
        tg.addColorStop(0, 'rgba(255,160,60,.30)');
        tg.addColorStop(1, 'rgba(170,70,24,0)');
      }
      g.fillStyle = tg; g.beginPath(); g.arc(x, y, 90, 0, 6.3); g.fill();
    }
  }
  function tracePath(g) { strokeRoutes(g); }
  function drawGate(g, x, y, sc) {
    g.save(); g.translate(x, y); g.scale(sc, sc);
    if (chapter === 3) {
      g.fillStyle = '#141018';
      A.rr(g, -30, -46, 60, 50, 4); g.fill();
      g.strokeStyle = '#c6a15a'; g.lineWidth = 2;
      g.strokeRect(-22, -40, 18, 40); g.strokeRect(4, -40, 18, 40);
      g.fillStyle = '#e6c98a';
      g.beginPath(); g.moveTo(0, -52); g.lineTo(-8, -40); g.lineTo(8, -40); g.fill();
    } else if (chapter === 2) {
      g.fillStyle = '#3a140c';
      A.rr(g, -28, -30, 56, 36, 3); g.fill();
      g.fillStyle = '#e07a3a';
      g.fillRect(-6, -22, 12, 22);
    } else if (chapter === 1) {
      g.fillStyle = '#1c2818';
      A.rr(g, -24, -28, 48, 32, 3); g.fill();
      g.strokeStyle = '#6b8f4e'; g.lineWidth = 2; g.strokeRect(-16, -22, 12, 22); g.strokeRect(4, -22, 12, 22);
    } else {
      g.fillStyle = '#1a120e';
      A.rr(g, -26, -34, 52, 40, 4); g.fill();
      g.fillStyle = '#3a2418';
      g.fillRect(-20, -28, 16, 30); g.fillRect(4, -28, 16, 30);
      g.strokeStyle = '#c6a15a'; g.lineWidth = 2;
      g.strokeRect(-20.5, -28.5, 17, 31); g.strokeRect(3.5, -28.5, 17, 31);
      g.fillStyle = '#8a6230';
      g.beginPath(); g.arc(-12, -14, 2, 0, 6.3); g.arc(12, -14, 2, 0, 6.3); g.fill();
      g.fillStyle = '#a33b32';
      g.fillRect(-2, -30, 4, 8);
    }
    g.restore();
  }

  function sprHero(h) {
    return A.sprite('sumH_' + h.id, 160, 200, function (x) {
      var robe = h.cls === 'mage' || h.cls === 'priest' || h.cls === 'summoner';
      x.translate(80, 176);
      x.fillStyle = 'rgba(0,0,0,.5)';
      x.beginPath(); x.ellipse(0, 12, 40, 10, 0, 0, 6.3); x.fill();
      x.fillStyle = h.cape;
      x.beginPath();
      x.moveTo(-10, -122);
      x.quadraticCurveTo(-62, -48, -38, 10);
      x.lineTo(38, 10);
      x.quadraticCurveTo(60, -44, 12, -122);
      x.closePath(); x.fill();
      x.fillStyle = 'rgba(0,0,0,.3)';
      x.beginPath();
      x.moveTo(0, -114); x.quadraticCurveTo(-18, -40, -10, 8);
      x.lineTo(10, 8); x.quadraticCurveTo(16, -40, 0, -114); x.fill();
      if (!robe) {
        x.fillStyle = '#14110e';
        x.beginPath(); x.moveTo(-18, -44); x.lineTo(-20, 6); x.lineTo(-4, 6); x.lineTo(-6, -42); x.fill();
        x.beginPath(); x.moveTo(18, -44); x.lineTo(20, 6); x.lineTo(4, 6); x.lineTo(6, -42); x.fill();
        x.fillStyle = h.metal;
        x.fillRect(-22, 0, 18, 9); x.fillRect(4, 0, 18, 9);
        x.fillStyle = h.lo;
        x.fillRect(-20, 3, 14, 3); x.fillRect(6, 3, 14, 3);
      } else {
        x.fillStyle = h.lo;
        x.beginPath(); x.moveTo(-24, -78); x.lineTo(-30, 8); x.lineTo(30, 8); x.lineTo(24, -78); x.closePath(); x.fill();
        x.fillStyle = h.trim; x.globalAlpha = 0.85;
        x.fillRect(-3, -78, 6, 86); x.globalAlpha = 1;
      }
      var g = x.createLinearGradient(-26, -128, 24, -36);
      g.addColorStop(0, h.hi); g.addColorStop(0.42, h.metal); g.addColorStop(1, h.lo);
      x.fillStyle = g;
      x.beginPath();
      x.moveTo(-20, -116); x.lineTo(-28, -52); x.lineTo(-14, -32); x.lineTo(14, -32); x.lineTo(28, -52); x.lineTo(20, -116);
      x.closePath(); x.fill();
      x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(0, -112); x.lineTo(0, -36); x.stroke();
      x.fillStyle = h.lo;
      x.beginPath(); x.ellipse(-30, -108, 16, 11, -0.45, 0, 6.3); x.fill();
      x.beginPath(); x.ellipse(30, -108, 16, 11, 0.45, 0, 6.3); x.fill();
      x.fillStyle = h.metal;
      x.beginPath(); x.ellipse(-30, -110, 12, 7, -0.45, 0, 6.3); x.fill();
      x.beginPath(); x.ellipse(30, -110, 12, 7, 0.45, 0, 6.3); x.fill();
      x.strokeStyle = h.trim; x.lineWidth = 1.4;
      x.beginPath(); x.ellipse(-30, -110, 12, 7, -0.45, 0, 6.3); x.stroke();
      x.beginPath(); x.ellipse(30, -110, 12, 7, 0.45, 0, 6.3); x.stroke();
      x.fillStyle = h.trim; x.fillRect(-16, -44, 32, 7);
      x.fillStyle = '#1a120c'; x.beginPath(); x.arc(0, -40, 3.4, 0, 6.3); x.fill();
      x.fillStyle = h.trim; x.beginPath(); x.arc(0, -40, 1.7, 0, 6.3); x.fill();
      x.fillStyle = h.skin;
      x.beginPath(); x.ellipse(0, -136, 8, 10, 0, 0, 6.3); x.fill();
      x.fillStyle = 'rgba(40,24,16,.45)';
      x.beginPath(); x.ellipse(0, -130, 7, 4, 0, 0, Math.PI); x.fill();
      drawHelm(x, h);
      x.save(); x.translate(26, -78); x.scale(1.35, 1.35); drawWeapon(x, h); x.restore();
    });
  }
  function drawHelm(x, h) {
    var helm = h.helm;
    x.fillStyle = h.metal;
    x.beginPath();
    x.moveTo(-12, -138); x.quadraticCurveTo(0, -156, 12, -138); x.lineTo(11, -126); x.lineTo(-11, -126); x.closePath(); x.fill();
    x.fillStyle = '#120e0c';
    x.fillRect(-8, -134, 16, 3);
    if (helm === 'sallet' || helm === 'kettle' || helm === 'nasal' || helm === 'crest') {
      x.fillStyle = h.lo;
      x.fillRect(-12, -126, 24, 8);
      if (helm === 'nasal') { x.fillStyle = h.metal; x.fillRect(-1.5, -132, 3, 14); }
      if (helm === 'crest') { x.fillStyle = h.trim; x.beginPath(); x.moveTo(0, -156); x.lineTo(4, -142); x.lineTo(-4, -142); x.fill(); }
      if (helm === 'kettle') { x.strokeStyle = h.lo; x.lineWidth = 3; x.beginPath(); x.moveTo(-16, -130); x.lineTo(16, -130); x.stroke(); }
    } else if (helm === 'horns') {
      x.strokeStyle = h.trim; x.lineWidth = 4; x.lineCap = 'round';
      x.beginPath(); x.moveTo(-8, -148); x.quadraticCurveTo(-22, -168, -28, -150); x.stroke();
      x.beginPath(); x.moveTo(8, -148); x.quadraticCurveTo(22, -168, 28, -150); x.stroke();
    } else if (helm === 'hood' || helm === 'skull') {
      x.fillStyle = helm === 'skull' ? '#d9d0c0' : h.cape;
      x.beginPath(); x.moveTo(-14, -124); x.quadraticCurveTo(-16, -158, 0, -160); x.quadraticCurveTo(16, -158, 14, -124); x.closePath(); x.fill();
      if (helm === 'skull') {
        x.fillStyle = '#1a120c';
        x.fillRect(-6, -142, 4, 4); x.fillRect(2, -142, 4, 4);
      }
    } else if (helm === 'mask' || helm === 'goggles') {
      x.fillStyle = '#14110e';
      if (helm === 'goggles') {
        x.strokeStyle = h.trim; x.lineWidth = 2;
        x.strokeRect(-9, -136, 7, 6); x.strokeRect(2, -136, 7, 6);
        x.beginPath(); x.moveTo(-2, -133); x.lineTo(2, -133); x.stroke();
      } else {
        x.fillRect(-9, -134, 18, 7);
      }
    } else if (helm === 'circlet') {
      x.strokeStyle = h.trim; x.lineWidth = 2;
      x.beginPath(); x.arc(0, -140, 12, Math.PI * 1.15, Math.PI * 1.85); x.stroke();
      x.fillStyle = h.trim; x.beginPath(); x.arc(0, -152, 2.6, 0, 6.3); x.fill();
    } else {
      x.fillStyle = h.cape;
      x.beginPath(); x.moveTo(-13, -128); x.quadraticCurveTo(0, -156, 13, -128); x.fill();
    }
  }
  function drawWeapon(x, h) {
    var wpn = h.weapon;
    x.strokeStyle = h.trim; x.fillStyle = h.hi; x.lineWidth = 3; x.lineCap = 'round';
    if (wpn === 'sword') {
      x.strokeStyle = '#d9d4cc'; x.beginPath(); x.moveTo(0, 8); x.lineTo(4, -42); x.stroke();
      x.strokeStyle = h.trim; x.beginPath(); x.moveTo(-6, 4); x.lineTo(8, 4); x.stroke();
    } else if (wpn === 'spear') {
      x.strokeStyle = '#6a5344'; x.beginPath(); x.moveTo(0, 16); x.lineTo(0, -48); x.stroke();
      x.fillStyle = '#d9d4cc'; x.beginPath(); x.moveTo(0, -58); x.lineTo(5, -44); x.lineTo(-5, -44); x.fill();
    } else if (wpn === 'axe') {
      x.strokeStyle = '#6a5344'; x.beginPath(); x.moveTo(0, 14); x.lineTo(0, -36); x.stroke();
      x.fillStyle = '#b7b1a8'; x.beginPath(); x.moveTo(0, -36); x.quadraticCurveTo(18, -28, 0, -12); x.fill();
    } else if (wpn === 'bow') {
      x.strokeStyle = '#6a3a22'; x.lineWidth = 2.5;
      x.beginPath(); x.arc(6, -16, 26, Math.PI * 0.7, Math.PI * 1.3); x.stroke();
      x.strokeStyle = '#e6d3a1'; x.lineWidth = 1;
      x.beginPath(); x.moveTo(-2, -38); x.lineTo(2, 8); x.stroke();
    } else if (wpn === 'crossbow') {
      x.strokeStyle = '#6a5344'; x.beginPath(); x.moveTo(-4, 6); x.lineTo(10, -28); x.stroke();
      x.strokeStyle = '#cfc6b8'; x.lineWidth = 3;
      x.beginPath(); x.moveTo(-8, -22); x.lineTo(16, -34); x.stroke();
    } else if (wpn === 'staff') {
      x.strokeStyle = '#5a3a28'; x.beginPath(); x.moveTo(2, 18); x.lineTo(-2, -46); x.stroke();
      x.fillStyle = h.trim; x.beginPath(); x.arc(-2, -50, 5, 0, 6.3); x.fill();
    } else if (wpn === 'book') {
      x.fillStyle = '#4a2218'; A.rr(x, -8, -16, 18, 22, 2); x.fill();
      x.strokeStyle = h.trim; x.stroke();
    } else if (wpn === 'dagger') {
      x.strokeStyle = '#e6e2dc'; x.beginPath(); x.moveTo(0, 4); x.lineTo(2, -28); x.stroke();
      x.strokeStyle = h.trim; x.beginPath(); x.moveTo(-5, 2); x.lineTo(6, 2); x.stroke();
    } else if (wpn === 'mace') {
      x.strokeStyle = '#6a5344'; x.beginPath(); x.moveTo(0, 12); x.lineTo(0, -24); x.stroke();
      x.fillStyle = '#d9d4cc'; x.beginPath(); x.arc(0, -30, 7, 0, 6.3); x.fill();
    } else if (wpn === 'banner') {
      x.strokeStyle = '#6a5344'; x.beginPath(); x.moveTo(0, 16); x.lineTo(0, -46); x.stroke();
      x.fillStyle = h.trim; x.fillRect(0, -46, 16, 20);
      x.fillStyle = '#a33b32'; x.fillRect(3, -42, 10, 4);
    } else if (wpn === 'claw') {
      x.strokeStyle = '#e6e2dc'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(-4, 0); x.lineTo(-8, -22); x.moveTo(0, 2); x.lineTo(0, -26); x.moveTo(4, 0); x.lineTo(8, -20); x.stroke();
    } else if (wpn === 'hammer') {
      x.strokeStyle = '#6a5344'; x.beginPath(); x.moveTo(0, 14); x.lineTo(0, -28); x.stroke();
      x.fillStyle = '#8a8172'; x.fillRect(-12, -36, 24, 10);
    } else if (wpn === 'bomb') {
      x.fillStyle = '#2a241e'; x.beginPath(); x.arc(0, -8, 9, 0, 6.3); x.fill();
      x.strokeStyle = '#e07a3a'; x.beginPath(); x.moveTo(4, -16); x.lineTo(10, -26); x.stroke();
    }
  }

  function sprFoe(kind) {
    return A.sprite('sumF_' + kind, 140, 150, function (x) {
      x.translate(70, 126);
      x.fillStyle = 'rgba(0,0,0,.45)';
      x.beginPath(); x.ellipse(0, 8, 32, 8, 0, 0, 6.3); x.fill();
      var boss = kind.charAt(0) === 'b';
      if (kind === 'n') brute(x, '#5a4638', '#2a2018', '#c6a15a', 0, 0, boss);
      else if (kind === 'f') brute(x, '#6a4030', '#2a1814', '#e6d3a1', 1, 0, boss);
      else if (kind === 'a') brute(x, '#4a4e54', '#1e2228', '#8a8172', 0, 1, boss);
      else if (kind === 'y') wings(x, 0);
      else if (kind === 's') blob(x);
      else if (kind === 'h') cult(x, 0);
      else if (kind === 'b0') brute(x, '#6a2a22', '#1a0c0a', '#e6d3a1', 0, 1, 1);
      else if (kind === 'b1') cult(x, 1);
      else if (kind === 'b2') wings(x, 1);
      else brute(x, '#2a2428', '#0e0c10', '#c6a15a', 0, 1, 1);
    });
  }
  function brute(x, body, dark, trim, lean, heavy, boss) {
    var g = x.createLinearGradient(-28, -70, 24, 8);
    g.addColorStop(0, body); g.addColorStop(1, dark);
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(lean ? -16 : -26, 6);
    x.lineTo(lean ? -14 : -22, -28);
    x.lineTo(-10, -58);
    x.lineTo(0, heavy ? -78 : -70);
    x.lineTo(10, -58);
    x.lineTo(lean ? 14 : 22, -28);
    x.lineTo(lean ? 16 : 26, 6);
    x.closePath(); x.fill();
    if (heavy) {
      x.strokeStyle = trim; x.lineWidth = 3;
      x.strokeRect(-20, -48, 40, 28);
      x.beginPath(); x.moveTo(-20, -34); x.lineTo(20, -34); x.stroke();
    }
    x.fillStyle = trim; x.fillRect(-12, -24, 24, 4);
    x.fillStyle = '#3a100c';
    x.fillRect(-8, -48, 5, 2); x.fillRect(3, -48, 5, 2);
    x.strokeStyle = trim; x.lineWidth = 3; x.lineCap = 'round';
    x.beginPath(); x.moveTo(16, -10); x.lineTo(28, -46); x.stroke();
    x.fillStyle = '#cfc6b8';
    x.beginPath(); x.moveTo(28, -52); x.lineTo(34, -40); x.lineTo(22, -40); x.fill();
    if (boss) {
      x.fillStyle = trim;
      x.beginPath(); x.moveTo(-8, -72); x.lineTo(0, -96); x.lineTo(8, -72); x.fill();
      x.beginPath(); x.moveTo(-22, -60); x.lineTo(-30, -84); x.lineTo(-12, -64); x.fill();
      x.beginPath(); x.moveTo(22, -60); x.lineTo(30, -84); x.lineTo(12, -64); x.fill();
    }
  }
  function wings(x, big) {
    x.fillStyle = '#241c16';
    x.beginPath(); x.moveTo(-6, 2); x.quadraticCurveTo(-52, -16, -40, -62); x.quadraticCurveTo(-12, -28, -2, -6); x.fill();
    x.beginPath(); x.moveTo(6, 2); x.quadraticCurveTo(52, -16, 40, -62); x.quadraticCurveTo(12, -28, 2, -6); x.fill();
    x.fillStyle = big ? '#4a2018' : '#3a2a24';
    x.beginPath(); x.moveTo(-12, 4); x.lineTo(-8, -36); x.lineTo(0, -52); x.lineTo(8, -36); x.lineTo(12, 4); x.closePath(); x.fill();
    x.fillStyle = '#3a100c';
    x.fillRect(-6, -28, 4, 2); x.fillRect(2, -28, 4, 2);
    if (big) {
      x.fillStyle = '#e6d3a1';
      x.beginPath(); x.moveTo(0, -52); x.lineTo(6, -36); x.lineTo(-6, -36); x.fill();
    }
  }
  function blob(x) {
    var g = x.createRadialGradient(-6, -20, 4, 0, -10, 28);
    g.addColorStop(0, '#6a8f4e'); g.addColorStop(1, '#24301c');
    x.fillStyle = g;
    x.beginPath(); x.ellipse(0, -12, 20, 16, 0, 0, 6.3); x.fill();
    x.fillStyle = 'rgba(0,0,0,.35)';
    x.beginPath(); x.ellipse(6, -8, 6, 8, 0.4, 0, 6.3); x.fill();
    x.fillStyle = '#1a120c';
    x.beginPath(); x.arc(-6, -16, 2, 0, 6.3); x.arc(4, -18, 2, 0, 6.3); x.fill();
  }
  function cult(x, big) {
    x.fillStyle = big ? '#3a1830' : '#2a2030';
    x.beginPath(); x.moveTo(-18, 4); x.lineTo(-8, -40); x.lineTo(0, -52); x.lineTo(8, -40); x.lineTo(18, 4); x.closePath(); x.fill();
    x.fillStyle = '#cfc6b4';
    x.beginPath(); x.arc(0, -36, big ? 8 : 6, 0, 6.3); x.fill();
    x.strokeStyle = '#6b8f4e'; x.lineWidth = 2;
    x.beginPath(); x.moveTo(8, -20); x.lineTo(8, -46); x.stroke();
    x.fillStyle = '#6b8f4e'; x.beginPath(); x.arc(8, -48, 3, 0, 6.3); x.fill();
  }

  var heroSpr = {}, foeSpr = {};
  function buildSprites() {
    var i;
    for (i = 0; i < HEROES.length; i++) heroSpr[HEROES[i].id] = sprHero(HEROES[i]);
    ['n', 'f', 'a', 'y', 's', 'h', 'b0', 'b1', 'b2', 'b3'].forEach(function (k) { foeSpr[k] = sprFoe(k); });
  }

  /* 그림 불러오기.
     art/<id>.webp : 영웅·마물·보스·title_bg.
     art/details/ : 단계 배경·타일·장식, 투사체, 이펙트, 아이콘, 등급 프레임.
     지금 단계와 공용 그림이 끝나야 로딩 문구가 사라지고, 다음 단계는 그 뒤에 백그라운드로 받는다.
     실패한 파일은 코드 그림으로 대체한다. */
  var FRAME_IDS = ['frame_common', 'frame_rare', 'frame_hero', 'frame_legend', 'frame_myth'];
  var SHARED_FILES = [
    'frame_common', 'frame_rare', 'frame_hero', 'frame_legend', 'frame_myth',
    'fx_explode', 'fx_hit', 'fx_slash', 'fx_poison', 'fx_ice', 'fx_summon',
    'fx_rune_circle', 'deco_portal', 'icon_bolt', 'icon_ward',
    'icon_gold', 'icon_soul', 'icon_card', 'icon_dice',
    'proj_arrow', 'proj_bolt', 'proj_poison_arrow', 'proj_ballista', 'proj_lance', 'proj_dagger',
    'proj_venom', 'proj_fire', 'proj_ice', 'proj_lightning', 'proj_curse', 'proj_smite',
    'proj_bone', 'proj_wolf', 'proj_gear', 'proj_bomb'
  ];
  var STAGE_DECO = [
    ['banner', 'pillar', 'rubble', 'torch', 'gate'],
    ['cage', 'lantern', 'puddle', 'tree'],
    ['lavarock', 'spike', 'vent', 'wreck'],
    ['banner', 'candelabra', 'obelisk', 'throne']
  ];
  var stageAsk = [0, 0, 0, 0], stageGot = [0, 0, 0, 0], stageWant = [0, 0, 0, 0], seenFile = {};
  var stampBank = {};
  function detail(id) {
    var im = DETAIL[id];
    return im && im.width ? im : null;
  }
  function stageIm(slot) {
    var n = chapter + 1;
    if (slot === 'bg') {
      var orient = W > H ? 'landscape' : 'portrait';
      return detail('stage' + n + '_bg_' + orient) || detail('stage' + n + '_bg_portrait') || detail('stage' + n + '_bg_landscape');
    }
    if (slot === 'path') return detail('stage' + n + '_tile_path');
    if (slot === 'slot') return detail('stage' + n + '_tile_slot');
    if (slot === 'gate') return detail('stage' + n + '_gate');
    return detail('stage' + n + '_deco_' + slot);
  }
  function glowKind(k) {
    return k === 'torch' || k === 'lantern' || k === 'candelabra' || k === 'lavarock';
  }
  function decoSize(k) {
    var base = 46;
    if (k === 'pillar' || k === 'obelisk' || k === 'tree') base = 68;
    else if (k === 'throne' || k === 'wreck') base = 74;
    else if (k === 'banner' || k === 'cage' || k === 'vent') base = 56;
    else if (k === 'rubble' || k === 'puddle' || k === 'spike') base = 44;
    return base * Math.max(0.8, mapScale);
  }
  function frameIm(rank) { return detail(FRAME_IDS[rank] || FRAME_IDS[0]); }
  function noteArt() {
    artLeft--;
    cellCache = {}; tokenCache = {};
    if (artLeft <= 0) artReady = true;
  }
  function loadOne(map, name, src) {
    var im = new Image();
    im.onload = function () {
      if (im.width) map[name] = im;
      noteArt();
    };
    im.onerror = function () { map[name] = null; noteArt(); };
    im.src = src;
  }
  function preloadArt() {
    var names = [], i;
    for (i = 0; i < HEROES.length; i++) names.push(HEROES[i].id);
    names.push('m_n', 'm_f', 'm_a', 'm_y', 'm_s', 'm_h', 'boss0', 'boss1', 'boss2', 'boss3', 'title_bg');
    artLeft += names.length;
    artReady = false;
    for (i = 0; i < names.length; i++) loadOne(ART, names[i], 'art/' + names[i] + '.webp');
  }
  function loadDetail(id, stageN, block) {
    if (seenFile[id]) return;
    seenFile[id] = 1;
    if (stageN) stageWant[stageN - 1]++;
    if (block) { artLeft++; artReady = false; }
    var im = new Image();
    im.onload = function () {
      if (im.width) DETAIL[id] = im;
      if (block) noteArt();
      if (stageN) {
        stageGot[stageN - 1]++;
        if (stageGot[stageN - 1] >= stageWant[stageN - 1] && stageN < 4) loadStage(stageN + 1);
      }
      if (W && field && id.indexOf('stage' + (chapter + 1) + '_') === 0) bakeBG();
    };
    im.onerror = function () {
      if (block) noteArt();
      if (stageN) {
        stageGot[stageN - 1]++;
        if (stageGot[stageN - 1] >= stageWant[stageN - 1] && stageN < 4) loadStage(stageN + 1);
      }
    };
    im.src = 'art/details/' + id + '.webp';
  }
  function loadStage(n) {
    if (n < 1 || n > 4 || stageAsk[n - 1]) return;
    stageAsk[n - 1] = 1;
    var block = n === 1;
    var wide = W > H;
    loadDetail('stage' + n + '_bg_' + (wide ? 'landscape' : 'portrait'), n, block);
    loadDetail('stage' + n + '_bg_' + (wide ? 'portrait' : 'landscape'), n, false);
    loadDetail('stage' + n + '_tile_path', n, block);
    loadDetail('stage' + n + '_tile_slot', n, block);
    var d = STAGE_DECO[n - 1], i, part;
    for (i = 0; i < d.length; i++) {
      part = d[i] === 'gate' ? ('stage' + n + '_gate') : ('stage' + n + '_deco_' + d[i]);
      loadDetail(part, n, block);
    }
  }
  function ensureStages() { loadStage(chapter + 1); }
  function loadDetails() {
    var i;
    for (i = 0; i < SHARED_FILES.length; i++) loadDetail(SHARED_FILES[i], 0, true);
    loadStage(1);
    detailsReady = true;
  }
  function makeStamp(im, rot, flip, ox, oy, frac) {
    var s = 96;
    var cnv = document.createElement('canvas');
    cnv.width = s; cnv.height = s;
    var g = cnv.getContext('2d');
    g.translate(s / 2, s / 2);
    g.rotate(rot);
    if (flip) g.scale(-1, 1);
    g.drawImage(im, ox * im.width, oy * im.height, im.width * frac, im.height * frac, -s / 2, -s / 2, s, s);
    g.globalCompositeOperation = 'destination-in';
    var rg = g.createRadialGradient(0, 0, s * 0.28, 0, 0, s * 0.5);
    rg.addColorStop(0, 'rgba(0,0,0,1)');
    rg.addColorStop(0.7, 'rgba(0,0,0,.95)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg;
    g.beginPath(); g.arc(0, 0, s * 0.5, 0, 6.2832); g.fill();
    return cnv;
  }
  function pathStamps(im) {
    var careful = chapter === 3;
    var key = (im.src || '') + (careful ? ':4' : '');
    if (stampBank[key]) return stampBank[key];
    var out = [], i, slot, frac = careful ? 0.46 : 0.84;
    var seeds = [[0, 0, 0], [1, 1, 1], [2, 0, 2], [3, 1, 3], [0, 1, 4], [2, 1, 5], [1, 0, 6], [3, 0, 7]];
    for (i = 0; i < seeds.length; i++) {
      slot = seeds[i][2];
      var ox = (slot % 3) * (1 - frac) * 0.5;
      var oy = Math.floor(slot / 3) * (1 - frac) * 0.5;
      if (ox > 1 - frac) ox = 1 - frac;
      if (oy > 1 - frac) oy = 1 - frac;
      out.push(makeStamp(im, seeds[i][0] * Math.PI / 2, seeds[i][1], ox, oy, frac));
    }
    stampBank[key] = out;
    return out;
  }
  function stampRoutes(g, im) {
    var bank = pathStamps(im);
    var careful = chapter === 3;
    var size = Math.max(careful ? 30 : 26, laneW * (careful ? 1.65 : 2.15));
    var step = size * (careful ? 0.38 : 0.46);
    var p, d, pt, n = 0, sp;
    for (p = 0; p < paths.length; p++) {
      for (d = 0; d <= paths[p].len; d += step) {
        pt = pointAlong(paths[p], d);
        sp = bank[n % bank.length];
        n++;
        g.save();
        g.translate(pt.x, pt.y);
        g.rotate(((n * 17) % 4) * 0.15);
        g.drawImage(sp, -size / 2, -size / 2, size, size);
        g.restore();
      }
    }
  }
  function paintSlotTile(g, cl, im, i) {
    g.save();
    A.rr(g, cl.x, cl.y, cl.w, cl.h, 8);
    g.clip();
    var cx = cl.x + cl.w / 2, cy = cl.y + cl.h / 2;
    g.translate(cx, cy);
    g.rotate((i % 4) * Math.PI / 2);
    if (i % 2) g.scale(-1, 1);
    var side = Math.max(cl.w, cl.h) * 1.35;
    var ox = ((i * 17) % 7 - 3) * 2;
    var oy = ((i * 13) % 5 - 2) * 2;
    g.drawImage(im, -side / 2 + ox, -side / 2 + oy, side, side);
    g.globalCompositeOperation = 'destination-in';
    var rg = g.createRadialGradient(0, 0, side * 0.15, 0, 0, side * 0.62);
    rg.addColorStop(0, 'rgba(0,0,0,1)');
    rg.addColorStop(0.72, 'rgba(0,0,0,.88)');
    rg.addColorStop(1, 'rgba(0,0,0,.2)');
    g.fillStyle = rg;
    g.fillRect(-side, -side, side * 2, side * 2);
    g.restore();
  }
  function topTorchY() { return land ? 28 : 86; }
  function coverFill(iw, ih, dw, dh, fx, fy) {
    var sw = iw, sh = ih;
    if (dw > 0 && dh > 0 && iw > 0 && ih > 0) {
      if (iw / ih > dw / dh) { sw = ih * dw / dh; sh = ih; }
      else { sw = iw; sh = iw * dh / dw; }
    }
    var sx = fx * iw - sw / 2, sy = fy * ih - sh / 2;
    if (sx < 0) sx = 0;
    if (sy < 0) sy = 0;
    if (sx + sw > iw) sx = iw - sw;
    if (sy + sh > ih) sy = ih - sh;
    return { sx: sx, sy: sy, sw: sw, sh: sh };
  }
  function coverCrop(iw, ih, dw, dh, fx, fy, zoom) {
    var z = zoom || 0.66;
    var destR = dw / Math.max(1, dh);
    var prefH = ih * z;
    var prefW = prefH * destR;
    if (prefW > iw * 0.98) { prefW = iw * 0.98; prefH = prefW / destR; }
    if (prefH > ih * 0.98) { prefH = ih * 0.98; prefW = prefH * destR; }
    var sx = fx * iw - prefW * 0.5;
    var sy = fy * ih - prefH * 0.34;
    if (sx < 0) sx = 0;
    if (sy < 0) sy = 0;
    if (sx + prefW > iw) sx = iw - prefW;
    if (sy + prefH > ih) sy = ih - prefH;
    return { sx: sx, sy: sy, sw: prefW, sh: prefH };
  }
  function pix() { return Math.min(window.devicePixelRatio || 1, (A.dprCap || 2)); }
  function clipRound(g, x, y, w, h, r) {
    A.rr(g, x, y, w, h, r);
    g.clip();
  }
  function paintVignette(g, w, h) {
    var vg = g.createRadialGradient(w / 2, h * 0.4, Math.min(w, h) * 0.2, w / 2, h * 0.46, Math.max(w, h) * 0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,.58)');
    g.fillStyle = vg; g.fillRect(0, 0, w, h);
    var bot = g.createLinearGradient(0, h * 0.68, 0, h);
    bot.addColorStop(0, 'rgba(0,0,0,0)');
    bot.addColorStop(1, 'rgba(0,0,0,.62)');
    g.fillStyle = bot; g.fillRect(0, h * 0.66, w, h * 0.34);
  }
  function paintFrame(g, w, h, rank) {
    var fim = frameIm(rank);
    if (fim) {
      g.drawImage(fim, -w * 0.04, -h * 0.04, w * 1.08, h * 1.08);
      return;
    }
    var fr = FRAME[rank] || FRAME[0];
    var glow = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.28, w / 2, h / 2, Math.max(w, h) * 0.72);
    glow.addColorStop(0, 'rgba(0,0,0,0)');
    glow.addColorStop(1, fr.g);
    g.fillStyle = glow; g.fillRect(0, 0, w, h);
    g.strokeStyle = fr.b; g.lineWidth = Math.max(2, Math.min(4, h * 0.035));
    A.rr(g, 1.5, 1.5, w - 3, h - 3, 8); g.stroke();
    g.strokeStyle = fr.a; g.lineWidth = Math.max(1, h * 0.016);
    A.rr(g, 4, 4, w - 8, h - 8, 6); g.stroke();
    var cs = Math.max(7, Math.min(15, h * 0.13));
    g.save(); g.translate(w / 2, cs * 0.15);
    g.fillStyle = '#140e0a';
    g.beginPath(); g.moveTo(0, -cs * 0.15); g.lineTo(cs * 0.7, cs * 0.35); g.lineTo(0, cs * 1.15); g.lineTo(-cs * 0.7, cs * 0.35); g.closePath(); g.fill();
    g.fillStyle = fr.a;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(cs * 0.48, cs * 0.4); g.lineTo(0, cs); g.lineTo(-cs * 0.48, cs * 0.4); g.closePath(); g.fill();
    if (rank >= 4) { g.fillStyle = '#f0d8a0'; g.fillRect(-1, cs * 0.28, 2, cs * 0.4); }
    g.restore();
    if (h >= 52) {
      g.fillStyle = fr.ink;
      g.font = '700 ' + Math.max(9, Math.min(12, Math.round(h * 0.09))) + 'px "Pretendard Variable",system-ui';
      g.textAlign = 'center'; g.textBaseline = 'bottom';
      g.fillText(RANK_N[rank] || '', w / 2, h - 3);
    }
  }
  function heroCell(id, rank, w, h) {
    w = Math.max(8, Math.round(w)); h = Math.max(8, Math.round(h));
    var key = id + '|' + rank + '|' + w + '|' + h + '|' + (ART[id] ? 1 : 0) + '|' + (frameIm(rank) ? 1 : 0);
    if (cellCache[key]) return cellCache[key];
    var dpr = pix();
    var cnv = document.createElement('canvas');
    cnv.width = Math.max(1, Math.round(w * dpr));
    cnv.height = Math.max(1, Math.round(h * dpr));
    var g = cnv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.save();
    clipRound(g, 0, 0, w, h, 8);
    g.fillStyle = '#120e0c'; g.fillRect(0, 0, w, h);
    var im = ART[id];
    if (im && im.width) {
      var cr = coverCrop(im.width, im.height, w, h, 0.5, 0.28, 0.7);
      g.drawImage(im, cr.sx, cr.sy, cr.sw, cr.sh, 0, 0, w, h);
    } else if (heroSpr[id]) {
      var sc = Math.min(w, h) / 168;
      A.draw(g, heroSpr[id], w / 2, h * 0.58, sc);
    }
    paintVignette(g, w, h);
    g.restore();
    paintFrame(g, w, h, rank);
    cellCache[key] = cnv;
    return cnv;
  }
  function foeArtName(kind) {
    if (kind && kind.charAt(0) === 'b') return 'boss' + kind.charAt(1);
    return 'm_' + (kind || 'n');
  }
  function shieldPath(g, d) {
    var x = d * 0.06, y = d * 0.02, w = d * 0.88, h = d * 0.96;
    g.moveTo(x + w * 0.5, y + h);
    g.quadraticCurveTo(x, y + h * 0.72, x, y + h * 0.28);
    g.quadraticCurveTo(x, y, x + w * 0.5, y);
    g.quadraticCurveTo(x + w, y, x + w, y + h * 0.28);
    g.quadraticCurveTo(x + w, y + h * 0.72, x + w * 0.5, y + h);
    g.closePath();
  }
  function foeToken(kind, diam, shield) {
    diam = Math.max(12, Math.round(diam));
    var key = kind + '|' + diam + '|' + (shield ? 1 : 0) + '|' + (ART[foeArtName(kind)] ? 1 : 0);
    if (tokenCache[key]) return tokenCache[key];
    var pad = 3;
    var dpr = pix();
    var cnv = document.createElement('canvas');
    cnv.width = Math.max(1, Math.round((diam + pad * 2) * dpr));
    cnv.height = cnv.width;
    cnv.pad = pad; cnv.d = diam;
    var g = cnv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.translate(pad, pad);
    g.save();
    g.beginPath();
    if (shield) shieldPath(g, diam);
    else g.arc(diam / 2, diam / 2, diam / 2 - 0.5, 0, 6.2832);
    g.clip();
    g.fillStyle = '#100c0a'; g.fillRect(0, 0, diam, diam);
    var im = ART[foeArtName(kind)];
    if (im && im.width) {
      var cr = coverCrop(im.width, im.height, diam, diam, 0.5, kind.charAt(0) === 'b' ? 0.36 : 0.32, 0.72);
      g.drawImage(im, cr.sx, cr.sy, cr.sw, cr.sh, 0, 0, diam, diam);
    } else if (foeSpr[kind] || foeSpr.n) {
      A.draw(g, foeSpr[kind] || foeSpr.n, diam / 2, diam * 0.62, diam / 140);
    }
    var vg = g.createRadialGradient(diam / 2, diam / 2, diam * 0.2, diam / 2, diam / 2, diam * 0.55);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,.55)');
    g.fillStyle = vg; g.fillRect(0, 0, diam, diam);
    g.restore();
    g.beginPath();
    if (shield) shieldPath(g, diam);
    else g.arc(diam / 2, diam / 2, diam / 2 - 1.2, 0, 6.2832);
    g.strokeStyle = '#140e0a'; g.lineWidth = 3; g.stroke();
    g.strokeStyle = 'rgba(198,161,90,.55)'; g.lineWidth = 1.2; g.stroke();
    tokenCache[key] = cnv;
    return cnv;
  }
  function drawPortrait(c, id, x, y, w, h, rank) {
    var fr = FRAME[rank] || FRAME[0];
    c.save();
    clipRound(c, x, y, w, h, 12);
    c.fillStyle = '#100c0a'; c.fillRect(x, y, w, h);
    var im = ART[id];
    if (im && im.width) {
      var cr = coverCrop(im.width, im.height, w, h, 0.5, 0.3, 0.78);
      c.drawImage(im, cr.sx, cr.sy, cr.sw, cr.sh, x, y, w, h);
    } else if (heroSpr[id]) {
      A.draw(c, heroSpr[id], x + w / 2, y + h * 0.62, Math.min(w, h) / 150);
    }
    c.restore();
    c.save();
    clipRound(c, x, y, w, h, 12);
    var vg = c.createRadialGradient(x + w / 2, y + h * 0.4, w * 0.15, x + w / 2, y + h * 0.45, Math.max(w, h) * 0.7);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,.55)');
    c.fillStyle = vg; c.fillRect(x, y, w, h);
    c.restore();
    var fim = frameIm(rank);
    if (fim) c.drawImage(fim, x - w * 0.04, y - h * 0.04, w * 1.08, h * 1.08);
    else {
      c.strokeStyle = fr.b; c.lineWidth = 5;
      A.rr(c, x, y, w, h, 12); c.stroke();
      c.strokeStyle = fr.a; c.lineWidth = 1.6;
      A.rr(c, x + 4, y + 4, w - 8, h - 8, 10); c.stroke();
    }
  }
  function drawTitleBg(c, t, zoom) {
    var im = ART.title_bg;
    if (!im || !im.width) { c.fillStyle = '#070605'; c.fillRect(0, 0, W, H); return; }
    var z = zoom || 1.06;
    var dw = W * z, dh = H * z;
    var ox = (W - dw) / 2 + Math.sin(t * 0.13) * 14;
    var oy = (H - dh) / 2 + Math.cos(t * 0.09) * 8;
    var cr = coverFill(im.width, im.height, dw, dh, 0.5, 0.48);
    c.drawImage(im, cr.sx, cr.sy, cr.sw, cr.sh, ox, oy, dw, dh);
  }
  function ensureEmbers() {
    if (embers.length) return;
    var i;
    for (i = 0; i < 28; i++) embers.push({ x: Math.random() * (W || 540), y: Math.random() * (H || 960), v: 14 + Math.random() * 32, s: 1.1 + Math.random() * 2.2, a: 0.25 + Math.random() * 0.5, w: Math.random() * 6.28 });
  }
  function stepEmbers(dt) {
    ensureEmbers();
    var i, e;
    for (i = 0; i < embers.length; i++) {
      e = embers[i];
      e.y -= e.v * dt;
      e.x += Math.sin(e.y * 0.02 + e.w) * 16 * dt;
      if (e.y < -8) { e.y = H + 8; e.x = Math.random() * W; }
    }
  }
  function drawEmbers(c) {
    ensureEmbers();
    var i, e;
    for (i = 0; i < embers.length; i++) {
      e = embers[i];
      c.globalAlpha = e.a;
      c.fillStyle = e.s > 2.1 ? '#e6c07a' : '#c4622a';
      c.fillRect(e.x, e.y, e.s, e.s);
    }
    c.globalAlpha = 1;
  }
  function drawLoading(c) {
    if (artReady || artLeft <= 0) return;
    var msg = '일러스트를 불러오는 중';
    c.font = '700 13px "Pretendard Variable",system-ui';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    var w = Math.min(W - 24, c.measureText(msg).width + 28);
    var y = land ? 36 : px(78);
    c.fillStyle = 'rgba(8,6,4,.78)';
    A.rr(c, (W - w) / 2, y - 14, w, 28, 14); c.fill();
    c.fillStyle = '#e6d3a1';
    c.fillText(msg, W / 2, y);
  }
  function decayAnims(dt) {
    if (!board) return;
    var i, u;
    for (i = 0; i < SLOTS; i++) {
      u = board[i]; if (!u) continue;
      if (u.hop > 0) u.hop -= dt;
      if (u.born > 0) u.born -= dt;
    }
    if (reveal) {
      reveal.life -= dt;
      if (reveal.life <= 0) reveal = null;
    }
  }
  function mythShimmer(c, cl) {
    var t = S ? S.time : 0;
    var a = 0.28 + Math.sin(t * 2.2) * 0.16;
    c.save();
    c.strokeStyle = 'rgba(176,48,36,' + a + ')';
    c.lineWidth = 2.2;
    A.rr(c, cl.x + 2, cl.y + 2, cl.w - 4, cl.h - 4, 8); c.stroke();
    c.strokeStyle = 'rgba(236,196,120,' + (0.22 + Math.sin(t * 2.2 + 1) * 0.12) + ')';
    c.lineWidth = 1;
    A.rr(c, cl.x + 5, cl.y + 5, cl.w - 10, cl.h - 10, 6); c.stroke();
    clipRound(c, cl.x + 3, cl.y + 3, cl.w - 6, cl.h - 6, 7);
    var gy = cl.y + ((t * 36) % (cl.h + 24)) - 12;
    var gg = c.createLinearGradient(0, gy - 10, 0, gy + 10);
    gg.addColorStop(0, 'rgba(240,210,140,0)');
    gg.addColorStop(0.5, 'rgba(220,150,70,.20)');
    gg.addColorStop(1, 'rgba(140,36,24,0)');
    c.fillStyle = gg; c.fillRect(cl.x, gy - 10, cl.w, 20);
    c.restore();
  }

  function scaleOf(w) { return Math.pow(1.14, Math.max(0, w - 1)); }
  function summonCost() {
    if (summons <= 0) return 0;
    var c = Math.min(480, Math.round(16 * Math.pow(1.12, summons - 1)));
    return Math.max(8, Math.round(c * (1 - Math.min(0.4, mod.cost))));
  }
  function diceCost() { return Math.round(28 * Math.pow(1.5, diceUses)); }
  function weights() {
    var L = meta.luck || 0;
    var w = [
      Math.max(6, 62 - L * 3.2),
      24 + L * 1.2,
      10 + L * 1.1,
      3.2 + L * 0.55,
      0.8 + L * 0.15 + mod.myth * 100
    ];
    return w;
  }
  function rollRank(minR) {
    var w = weights(), s = 0, i, tot = 0, r;
    for (i = 0; i < 5; i++) tot += w[i];
    r = Math.random() * tot;
    for (i = 0; i < 5; i++) { s += w[i]; if (r <= s) return Math.max(minR || 0, i); }
    return minR || 0;
  }
  function rollId() { return HEROES[Math.floor(Math.random() * HEROES.length)].id; }
  /* 다음 소환: 절반은 판 위에 있는 영웅을 노려 준다(합성 루프가 막히지 않게) */
  function rollNextId() {
    var pool = [], i, u;
    for (i = 0; i < SLOTS; i++) { u = board && board[i]; if (u && u.rank < 3) pool.push(u.id); }
    if (pool.length && Math.random() < 0.5) return pool[Math.floor(Math.random() * pool.length)];
    return rollId();
  }
  function pickType(w) {
    var r = Math.random();
    if (w >= 12 && r < 0.12) return 'h';
    if (w >= 9 && r < 0.22) return 's';
    if (w >= 7 && r < 0.36) return 'y';
    if (w >= 5 && r < 0.52) return 'a';
    if (w >= 3 && r < 0.7) return 'f';
    return 'n';
  }
  function posAt(dist) { return pointAlong(paths[0], dist); }
  function cellAt(x, y) {
    var i;
    for (i = 0; i < SLOTS; i++) {
      var c = cells[i];
      if (x >= c.x && y >= c.y && x <= c.x + c.w && y <= c.y + c.h) return i;
    }
    return -1;
  }
  function emptySlot(prefer) {
    if (prefer >= 0 && prefer < SLOTS && !board[prefer]) return prefer;
    var i;
    for (i = 0; i < SLOTS; i++) if (!board[i]) return i;
    return -1;
  }
  function makeUnit(id, rank) {
    return { id: id, rank: rank, cd: 0.25 + Math.random() * 0.35, stun: 0, hop: 0, born: 0.36 };
  }

  function reset() {
    board = [];
    var i; for (i = 0; i < SLOTS; i++) board.push(null);
    foes = []; shots = [];
    gold = 40; summons = 0; wave = 0; score = 0; kills = 0; bossKills = 0;
    maxLife = 10 + (meta.gate || 0) * 2; life = maxLife;
    phase = 'wait'; queue = []; qi = 0; spawnT = 0.4; clearT = 0; cleared = 0;
    speed = 1; cur = 0; sel = -1; hold = 0; holdKind = ''; choosing = false; choices = [];
    mod = { dmg: 0, rate: 0, gold: 0, cost: 0, slow: 0, poison: 0, boss: 0, myth: 0, rng: 0, warrior: 0, mage: 0, pierce: 0, comboT: 0 };
    diceUses = 0; diceFace = -1; mythSlot = -1; bossName = ''; dyingT = 0; dead = false; finished = false; stoneGain = 0;
    playT = 0; tutT = 0; hitSnd = 0; uid = 1; mood = ''; warnCap = false;
    energy = 2; wardT = 0; aim = null; silence = 0;
    combo = 0; comboT = 0; comboBest = 0; waveLeft = 0; waveTotal = 0; wardPulse = 0; seal = null;
    dmgs = []; boltFx = []; skillFlash = 0; tracers = []; peekId = rollNextId(); synTier = {}; waveTag = '';
    tutStep = A.get('neowa_summon_tut', '') === '1' ? 9 : 0;
    dust = [];
    for (i = 0; i < 26; i++) dust.push({ x: Math.random() * W, y: Math.random() * H, v: 6 + Math.random() * 10, s: 0.6 + Math.random() * 1.4, a: 0.15 + Math.random() * 0.35 });
    fx.clear(); A.music.mood(null);
    startWave();
    hud();
  }
  function startWave() {
    wave++;
    var next = Math.floor((wave - 1) / 10) % 4;
    var changed = next !== chapter;
    if (changed) {
      chapter = next;
      if (field) fitChapter();
      migrateBoard(true);
      if (W) bakeBG();
    }
    queue = [];
    var boss = wave % 10 === 0;
    var n = boss ? 5 + Math.floor(wave / 12) : 6 + Math.floor(wave * 1.45);
    var i;
    var tag = '';
    if (!boss && wave > 2) {
      if (wave % 4 === 2) { tag = '질주의 물결'; for (i = 0; i < n; i++) queue.push('f'); }
      else if (wave % 6 === 3) { tag = '철갑 부대'; for (i = 0; i < Math.max(3, Math.floor(n * 0.6)); i++) queue.push('a'); }
      else if (wave % 7 === 0) { tag = '비행 떼'; for (i = 0; i < Math.max(3, Math.floor(n * 0.55)); i++) queue.push('y'); }
      else if (wave % 9 === 0) { tag = '치유 사제대'; for (i = 0; i < Math.max(2, Math.floor(n * 0.4)); i++) queue.push('h'); }
    }
    while (queue.length < n) queue.push(pickType(wave));
    /* 순서을 섞어 한 종류가 몰려 나오지 않게 */
    for (i = queue.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), tmp = queue[i]; queue[i] = queue[j]; queue[j] = tmp; }
    if (boss) { queue.push('boss'); queue.push(pickType(wave)); queue.push(pickType(wave)); }
    waveTag = tag;
    qi = 0; spawnT = 0.45; phase = 'fight'; cleared = 0;
    if (changed && wave > 1) {
      hold = 1.85; holdKind = 'chap';
      A.sfx('level'); A.sfx('drum');
      fx.flashIt('#1a120c', 0.4);
    } else if (S && S.banner) {
      S.banner(boss ? '보스 웨이브' : 'WAVE ' + wave, boss ? '성문이 흔들린다' : (tag || '마물이 다가온다'));
      if (wave > 1) A.sfx('level');
    }
    setMood(boss ? 'danger' : (life <= 3 ? 'danger' : ''));
  }
  function setMood(m) { if (mood === m) return; mood = m; A.music.mood(m ? m : null); }
  function checkSyn(info) {
    var k, n, t, tiers = [3, 5, 7], eff = ['공격력 +12%', '공격력 +28%', '공격력 +48%'];
    for (k in info.cnt) {
      n = info.cnt[k] || 0;
      t = n >= 7 ? 3 : n >= 5 ? 2 : n >= 3 ? 1 : 0;
      if ((synTier[k] || 0) < t) {
        synTier[k] = t;
        if (S && S.banner) S.banner(CLSN[k] + ' 시너지 ' + tiers[t - 1], eff[t - 1]);
        A.sfx('power', 1);
      }
    }
  }

  function spawnOne(kind) {
    var sc = scaleOf(wave);
    var e;
    if (kind === 'boss') {
      var bi = ((Math.floor(wave / 10) - 1) % 4 + 4) % 4;
      var cyc = Math.floor((Math.floor(wave / 10) - 1) / 4);
      var b = BOSSES[bi];
      e = {
        kind: 'b' + bi, boss: 1, name: b.name, pat: b.pat, fly: b.fly || 0,
        hp: b.hp * sc * Math.pow(1.55, cyc), mhp: 0, spd: b.spd, leak: b.leak,
        gold: 40 + wave * 3, sc: b.sc + wave * 20, dist: 0, phys: 1, mag: 1,
        slow: 0, slowT: 0, poison: 0, poisonT: 0, curse: 0, ht: 0, child: 0, hit: 0, patT: 0, enraged: 0
      };
      e.mhp = e.hp;
      bossName = b.name;
      bossIx = bi;
      hold = 1.6; holdKind = 'boss';
      setMood('boss');
      A.sfx('bigboom'); A.vibrate([24, 40, 50]);
      fx.shake(12, 0.45); fx.flashIt('#3a1010', 0.35);
      if (S && S.banner) S.banner(b.name, '보스 출현');
    } else {
      var t = BASE[kind];
      e = {
        kind: kind, boss: 0, name: t.name, fly: t.fly || 0, split: t.split || 0, heal: t.heal || 0,
        hp: t.hp * sc, mhp: t.hp * sc, spd: t.spd, leak: t.leak, gold: t.gold + Math.floor(wave * 0.35),
        sc: t.sc, dist: 0, phys: t.phys, mag: t.mag, slow: 0, slowT: 0, poison: 0, poisonT: 0,
        curse: 0, ht: 0, child: 0, hit: 0, patT: 0
      };
    }
    e.id = uid++;
    e.path = 0;
    if (kind !== 'boss' && paths.length > 1 && Math.random() < 0.34) e.path = 1;
    if (kind === 'boss') e.dist = 30 * mapScale;
    foes.push(e);
  }

  function classInfo() {
    var cnt = {}, auraG = 0, heal = 0, i, u, h;
    for (i = 0; i < SLOTS; i++) {
      u = board[i]; if (!u || u.stun > 0) continue;
      h = HERO[u.id];
      cnt[h.cls] = (cnt[h.cls] || 0) + 1;
      if (h.buff && !h.near) auraG += h.buff * (1 + u.rank * 0.35);
      if (h.heal) heal += h.heal * (1 + u.rank * 0.45);
    }
    auraG = Math.min(0.45, auraG);
    var near = [];
    for (i = 0; i < SLOTS; i++) near.push(auraG);
    for (i = 0; i < SLOTS; i++) {
      u = board[i]; if (!u) continue;
      h = HERO[u.id];
      if (h.buff && h.near) {
        var ns = neighbors(i), k, add = h.buff * (1 + u.rank * 0.35);
        for (k = 0; k < ns.length; k++) near[ns[k]] = Math.min(0.5, near[ns[k]] + add);
      }
    }
    return { cnt: cnt, near: near, heal: Math.min(0.35, heal) };
  }
  function neighbors(i) {
    var out = [], k, a = cells[i], ax, ay, b, d, scored = [];
    if (!a) return out;
    ax = a.x + a.w / 2; ay = a.y + a.h / 2;
    var lim = 170 * mapScale;
    for (k = 0; k < SLOTS; k++) {
      if (k === i || !cells[k]) continue;
      b = cells[k];
      d = Math.hypot(b.x + b.w / 2 - ax, b.y + b.h / 2 - ay);
      if (d <= lim) scored.push([k, d]);
    }
    scored.sort(function (p, q) { return p[1] - q[1]; });
    for (k = 0; k < scored.length && k < 4; k++) out.push(scored[k][0]);
    return out;
  }
  function synOf(cnt, cls) {
    var n = cnt[cls] || 0;
    return n >= 7 ? 0.48 : n >= 5 ? 0.28 : n >= 3 ? 0.12 : 0;
  }
  function findTarget(unit) {
    var reach = reachOf(unit.id, unit.slot);
    var i, best = null, bestD = -1, cc = cells[unit.slot];
    if (!cc) return null;
    var ox = cc.x + cc.w / 2, oy = cc.y + cc.h / 2;
    for (i = 0; i < foes.length; i++) {
      var f = foes[i];
      var p = posOf(f);
      var dd = Math.hypot(p.x - ox, p.y - oy);
      if (dd > reach) continue;
      var prog = f.dist / Math.max(1, pathLenOf(f));
      if (prog > bestD) { bestD = prog; best = f; }
    }
    return best;
  }
  function fire(unit, foe, info) {
    var h = HERO[unit.id];
    var dmg = strikeDmg(unit, foe, info);
    var shotsN = h.shots || 1;
    var mul = h.shotMul || 1;
    var cc = cells[unit.slot];
    var ox = cc.x + cc.w / 2, oy = cc.y + cc.h * 0.42;
    var p = posOf(foe);
    var k, ang = Math.atan2(p.y - oy, p.x - ox);
    unit.hop = 0.2;
    if (h.melee) {
      /* 근접은 바로 때린다: 참격·퇴격이 눈에 보이고 손맛이 생긴다 */
      var crit = lastCrit;
      tracers.push({ x1: ox, y1: oy, x2: p.x, y2: p.y, c: crit ? '#ffe6a8' : '#e9dcc2', life: 0.15, max: 0.15 });
      popHit(p.x, p.y, 'slash');
      fx.burst(p.x, p.y, crit ? '#ffe6a8' : '#efd9a8', A.gfx ? A.gfx.n(crit ? 7 : 4) : 4, 140, 0.26, 1.7);
      hurtFoe(foe, dmg, { crit: crit, rank: unit.rank, execute: h.execute || 0, gold: h.gold || 0 });
      if (hitSnd <= 0) { hitSnd = 0.05; A.sfx('hit', 0.85 + unit.rank * 0.06); }
      return;
    }
    tracers.push({ x1: ox, y1: oy, x2: p.x, y2: p.y, c: 'rgba(232,214,170,.5)', life: 0.1, max: 0.1 });
    for (k = 0; k < shotsN; k++) {
      if (shots.length > 96) shots.shift();
      var spread = (k - (shotsN - 1) / 2) * 0.18;
      var sp = h.kind === 'ballista' || h.kind === 'bolt' ? 340 : 460;
      shots.push({
        x: ox, y: oy, vx: Math.cos(ang + spread) * sp, vy: Math.sin(ang + spread) * sp,
        dmg: dmg * mul, life: 1.25, kind: h.kind, aoe: h.aoe || 0, slow: h.slow || 0,
        poison: h.poison || 0, chain: h.chain || 0, execute: h.execute || 0, curse: h.curse || 0,
        gold: h.gold || 0, tid: foe.id, rank: unit.rank, hid: unit.id, slot: unit.slot, crit: lastCrit
      });
    }
    if (hitSnd <= 0) { hitSnd = 0.06; A.sfx(h.magic ? 'laser' : 'shoot', 0.72 + unit.rank * 0.05); }
  }
  var lastCrit = 0;
  function strikeDmg(unit, foe, info) {
    var h = HERO[unit.id];
    lastCrit = 0;
    var base = h.dmg * RANK_M[unit.rank];
    base *= (1 + synOf(info.cnt, h.cls));
    base *= (1 + (info.near[unit.slot] || 0));
    base *= (1 + mod.dmg) * (1 + (meta.atk || 0) * 0.04);
    if (h.rage) base *= 1 + 0.45 * Math.min(1, foe.dist / Math.max(1, pathLenOf(foe)));
    if (cells[unit.slot] && cells[unit.slot].buff === 'banner') base *= 1.08;
    if (foe.boss) base *= 1 + mod.boss;
    if (h.magic) base *= foe.mag == null ? 1 : foe.mag;
    else {
      var phys = foe.phys == null ? 1 : foe.phys;
      if (h.armor && phys < 1) phys = Math.min(1.15, phys * h.armor);
      if (mod.pierce && phys < 1) phys += (1 - phys) * mod.pierce;
      base *= phys;
    }
    if (mod.warrior && h.cls === 'warrior') base *= 1 + mod.warrior;
    if (mod.mage && h.cls === 'mage') base *= 1 + mod.mage;
    if (foe.fly && h.melee) base *= 0.42;
    if (foe.curse) base *= 1 + foe.curse;
    if (h.crit && Math.random() < Math.min(0.35, h.crit * (1 + unit.rank * 0.08))) { base *= 2; lastCrit = 1; }
    if (wardT > 0) base *= 1.12;
    return base;
  }
  function hurtFoe(f, dmg, src) {
    if (!f || dmg <= 0) return;
    f.hp -= dmg; f.hit = 0.08;
    addDmg(posOf(f), dmg, src && src.crit, src && src.bolt ? '#dbe4ff' : null);
    if (src && src.execute && !f.boss && !f.child && f.hp > 0 && f.hp / f.mhp < 0.16 && Math.random() < src.execute) f.hp = 0;
    if (src && src.slow) { f.slow = Math.min(0.55, Math.max(f.slow, src.slow + mod.slow)); f.slowT = 1.5; }
    if (src && src.poison) {
      f.poison = Math.min(8, f.poison + src.poison);
      f.poisonT = 3; f.prank = Math.max(f.prank || 0, src.rank || 0);
    }
    if (src && src.curse) f.curse = Math.min(0.4, Math.max(f.curse, 0.12 + (src.rank || 0) * 0.03));
    if (f.hp <= 0) killFoe(f, src);
  }
  function killFoe(f, src) {
    var i = foes.indexOf(f);
    if (i < 0) return;
    foes.splice(i, 1);
    kills++;
    addCombo();
    var mul = comboMul();
    score += Math.round(f.sc * mul);
    addEnergy(f.boss ? 4 : 0.55);
    var g = f.gold * (1 + mod.gold) * (1 + (meta.gold || 0) * 0.06);
    if (src && src.gold) g += src.gold * (1 + (src.rank || 0) * 0.25) * (1 + mod.gold);
    gold += g;
    var p = posOf(f);
    var col = f.boss ? '#e6d3a1' : '#c6a15a';
    fx.burst(p.x, p.y, col, A.gfx ? A.gfx.n(f.boss ? 22 : 10) : 8, f.boss ? 260 : 190, 0.45, f.boss ? 3.4 : 2.5);
    if (!f.boss) fx.text(p.x, p.y - 16, '+' + f.sc, '#e6d3a1', 13);
    A.sfx(f.boss ? 'bigboom' : 'boom', f.boss ? 0.8 : 1.1);
    if (f.split && !f.child) {
      var c;
      for (c = 0; c < 2; c++) {
        foes.push({
          id: uid++, kind: 's', boss: 0, name: '분열', fly: 0, split: 0, heal: 0, child: 1,
          hp: f.mhp * 0.42, mhp: f.mhp * 0.42, spd: f.spd * 1.08, leak: 1, gold: 1, sc: 4,
          dist: Math.max(0, f.dist - 24 - c * 16), path: f.path || 0, phys: 1, mag: 1, slow: 0, slowT: 0,
          poison: 0, poisonT: 0, curse: 0, ht: 0, hit: 0, patT: 0
        });
      }
    }
    if (f.boss) {
      bossKills++;
      score += 800;
      fx.shake(10, 0.4);
      if (!dead) offerCards();
      setMood(life <= 3 ? 'danger' : '');
    }
  }
  function offerCards() {
    var pool = CARDS.filter(function (c) {
      if (c.id === 'dmg') return mod.dmg < 1.5;
      if (c.id === 'rate') return mod.rate < 0.8;
      if (c.id === 'gold') return mod.gold < 1;
      if (c.id === 'cost') return mod.cost < 0.4;
      if (c.id === 'slow') return mod.slow < 0.2;
      if (c.id === 'poison') return mod.poison < 1.5;
      if (c.id === 'boss') return mod.boss < 1;
      if (c.id === 'luck') return mod.myth < 0.02;
      if (c.id === 'gate') return life < maxLife + 8;
      if (c.id === 'hunter') return mod.rng < 0.4;
      if (c.id === 'bulwark') return mod.warrior < 0.6;
      if (c.id === 'arcane') return mod.mage < 0.6;
      if (c.id === 'surge') return mod.comboT < 2;
      if (c.id === 'frenzy') return mod.rate < 0.6;
      if (c.id === 'pierce') return mod.pierce < 0.8;
      return true;
    });
    choices = [];
    var guard = 0;
    while (choices.length < 3 && pool.length && guard++ < 12) {
      var i = Math.floor(Math.random() * pool.length);
      choices.push(pool.splice(i, 1)[0]);
    }
    if (choices.length) { choosing = true; A.sfx('power'); }
  }
  function applyCard(i) {
    if (!choosing || !choices[i]) return;
    var c = choices[i];
    if (c.id === 'dmg') mod.dmg = Math.min(1.5, mod.dmg + 0.12);
    else if (c.id === 'rate') mod.rate = Math.min(0.8, mod.rate + 0.1);
    else if (c.id === 'gold') mod.gold = Math.min(1, mod.gold + 0.2);
    else if (c.id === 'cost') mod.cost = Math.min(0.4, mod.cost + 0.12);
    else if (c.id === 'gate') life = Math.min(maxLife + 8, life + 4);
    else if (c.id === 'purse') gold += 90;
    else if (c.id === 'slow') mod.slow = Math.min(0.2, mod.slow + 0.12);
    else if (c.id === 'poison') mod.poison = Math.min(1.5, mod.poison + 0.25);
    else if (c.id === 'boss') mod.boss = Math.min(1, mod.boss + 0.2);
    else if (c.id === 'luck') mod.myth = Math.min(0.02, mod.myth + 0.004);
    else if (c.id === 'rank') upgradeRandom(false);
    else if (c.id === 'free') placeSummon(rollId(), Math.max(1, rollRank(0)), true);
    else if (c.id === 'hunter') mod.rng = Math.min(0.4, mod.rng + 0.14);
    else if (c.id === 'bulwark') mod.warrior = Math.min(0.6, mod.warrior + 0.2);
    else if (c.id === 'arcane') mod.mage = Math.min(0.6, mod.mage + 0.2);
    else if (c.id === 'surge') mod.comboT = Math.min(2, mod.comboT + 1.5);
    else if (c.id === 'pierce') mod.pierce = Math.min(0.8, mod.pierce + 0.4);
    else if (c.id === 'frenzy') { mod.rate = Math.min(0.9, mod.rate + 0.3); life = Math.max(1, life - 1); }
    choosing = false; choices = [];
    A.sfx('gold'); fx.ring(W / 2, H / 2, '#c6a15a', 80, 0.45);
    hud();
  }
  function upgradeRandom(toMythOk) {
    var list = [], i;
    for (i = 0; i < SLOTS; i++) if (board[i] && board[i].rank < (toMythOk ? 4 : 4) && board[i].rank < 4) list.push(i);
    if (!list.length) { gold += 70; return false; }
    var s = list[Math.floor(Math.random() * list.length)];
    board[s].rank += 1;
    unlock(board[s].id, board[s].rank);
    summonFx(s, board[s].rank);
    if (board[s].rank >= 4) beginMyth(s);
    return true;
  }

  function placeSummon(id, rank, free, pref) {
    var slot = (pref != null && pref >= 0 && pref < SLOTS && !board[pref]) ? pref : emptySlot(sel >= 0 ? sel : cur);
    if (slot < 0) return false;
    board[slot] = makeUnit(id, rank);
    unlock(id, rank);
    summonFx(slot, rank);
    if (!free) summons++;
    if (rank >= 4) beginMyth(slot);
    else rankSfx(rank);
    cur = slot;
    return true;
  }
  /* 판이 가득 찼을 때 정리할 가장 약한 칸(신화는 제외) */
  function weakestSlot() {
    var i, u, h, best = -1, bs = 1e9, sc;
    for (i = 0; i < SLOTS; i++) {
      u = board[i];
      if (!u) continue;
      h = HERO[u.id];
      sc = u.rank * 120 + h.dmg * RANK_M[u.rank] + (h.rng > 3 ? 12 : 0);
      if (u.rank >= 4) sc += 1e6;
      if (sc < bs) { bs = sc; best = i; }
    }
    return best;
  }
  function doSummon() {
    if (!isPlay() || busy()) return;
    var cost = summonCost();
    if (gold < cost) { A.sfx('wrong'); fx.text(W / 2, H * 0.42, '골드가 부족합니다', '#e6d3a1', 18); return; }
    var id, rank, freed = -1;
    if (emptySlot(-1) < 0) {
      /* 가득 차면 가장 약한 영웅을 정리하고 새 영웅을 들인다 */
      var w = weakestSlot();
      if (w < 0) { A.sfx('wrong'); return; }
      var wu = board[w];
      gold += SELL[wu.rank];
      board[w] = null;
      if (sel === w) sel = -1;
      fx.text(cells[w].x + cells[w].w / 2, cells[w].y + 10, '정리 +' + SELL[wu.rank], '#c9b48a', 13);
      A.sfx('coin', 0.9);
      freed = w;
    }
    if (tutStep === 0) { id = 'swordsman'; rank = 0; }
    else if (tutStep === 1) { id = 'swordsman'; rank = 0; }
    else { id = peekId || rollId(); rank = rollRank(0); }
    gold -= cost;
    placeSummon(id, rank, false, freed);
    peekId = rollNextId();
    if (tutStep === 0) tutStep = 1;
    else if (tutStep === 1) tutStep = 2;
    hud();
  }
  function doSell() {
    if (!isPlay() || busy()) return;
    var i = sel >= 0 ? sel : cur;
    var u = board[i];
    if (!u) { A.sfx('wrong'); return; }
    gold += SELL[u.rank];
    board[i] = null; sel = -1;
    A.sfx('coin');
    fx.text(cells[i].x + cells[i].w / 2, cells[i].y + 10, '+' + SELL[u.rank], '#e6d3a1', 16);
    hud();
  }
  function doDice() {
    if (!isPlay() || busy()) return;
    var cost = diceCost();
    if (gold < cost) { A.sfx('wrong'); fx.text(W / 2, H * 0.42, '골드가 부족합니다', '#e6d3a1', 18); return; }
    gold -= cost; diceUses++;
    var f = Math.floor(Math.random() * 6);
    diceFace = f; hold = 1.05; holdKind = 'dice';
    if (f === 0) {
      life -= 2; A.sfx('hurt'); fx.shake(8, 0.3); fx.flashIt('#3a1010', 0.4);
      if (life <= 0) die('dice');
    } else if (f === 1) { gold += 12; A.sfx('tick'); }
    else if (f === 2) { gold += 55; A.sfx('coin'); }
    else if (f === 3) { if (!placeSummon(rollId(), rollRank(0), true)) gold += 40; A.sfx('power'); }
    else if (f === 4) { upgradeRandom(true); A.sfx('match'); }
    else {
      gold += 120;
      if (!placeSummon(rollId(), Math.max(1, rollRank(1)), true)) gold += 40;
      A.sfx('gold');
    }
    hud();
  }
  /* ---------- 성수(액티브 스킬)와 연격 ---------- */
  function addEnergy(n) { energy = Math.min(EN_MAX, energy + n); }
  function comboMul() { return 1 + Math.min(1.5, combo * 0.03); }
  function addCombo() { combo++; comboT = 2.6 + mod.comboT + Math.min(1.4, combo * 0.02); if (combo > comboBest) comboBest = combo; }
  function breakCombo() { combo = 0; comboT = 0; }
  function addDmg(p, amount, crit, col) {
    if (!(amount > 0)) return;
    if (dmgs.length > 24) dmgs.shift();
    dmgs.push({
      x: p.x + (Math.random() * 18 - 9), y: p.y - 8 - Math.random() * 8, v: Math.round(amount),
      col: col || (crit ? '#ffe6a0' : '#efe6d6'), z: crit ? 17 : 12, crit: crit ? 1 : 0,
      life: crit ? 0.8 : 0.5, max: crit ? 0.8 : 0.5
    });
  }
  function stepDmg(dt) {
    var i, d;
    for (i = dmgs.length - 1; i >= 0; i--) {
      d = dmgs[i]; d.life -= dt; d.y -= 46 * dt;
      if (d.life <= 0) dmgs.splice(i, 1);
    }
    for (i = tracers.length - 1; i >= 0; i--) { tracers[i].life -= dt; if (tracers[i].life <= 0) tracers.splice(i, 1); }
    if (tracers.length > 40) tracers.splice(0, tracers.length - 40);
    for (i = boltFx.length - 1; i >= 0; i--) { boltFx[i].t += dt; if (boltFx[i].t >= boltFx[i].life) boltFx.splice(i, 1); }
    if (wardT > 0) wardT = Math.max(0, wardT - dt);
    if (wardPulse > 0) wardPulse = Math.max(0, wardPulse - dt * 1.6);
    if (silence > 0) silence -= dt;
    if (aim) { aimT += dt; if (aimT > 5) { aim = null; aimT = 0; } } else aimT = 0;
    if (skillFlash > 0) skillFlash = Math.max(0, skillFlash - dt * 2.4);
  }
  function drawDmg(c) {
    var i, d, k;
    c.save();
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (i = 0; i < dmgs.length; i++) {
      d = dmgs[i]; k = d.life / d.max;
      c.globalAlpha = Math.min(1, k * 2);
      c.font = '700 ' + d.z + 'px "Chakra Petch",system-ui';
      c.lineWidth = 3; c.strokeStyle = 'rgba(6,4,3,.72)';
      c.strokeText(d.v, d.x, d.y);
      c.fillStyle = d.col; c.fillText(d.v, d.x, d.y);
    }
    c.restore();
  }
  function foesNear(x, y, r) {
    var out = [], i, p, d;
    for (i = 0; i < foes.length; i++) {
      p = posOf(foes[i]); d = Math.hypot(p.x - x, p.y - y);
      if (d <= r) out.push([foes[i], Math.max(0, 1 - d / r)]);
    }
    return out;
  }
  function bestBoltPoint() {
    var i, n, p, q, d, sc, best = null, bs = -1, r = 120 * mapScale;
    for (i = 0; i < foes.length; i++) {
      p = posOf(foes[i]); sc = 0;
      for (n = 0; n < foes.length; n++) {
        q = posOf(foes[n]); d = Math.hypot(q.x - p.x, q.y - p.y);
        if (d <= r) sc += (1 - (d / r) * 0.55) * (foes[n].boss ? 2.2 : 1);
      }
      if (sc > bs) { bs = sc; best = p; }
    }
    if (best) return best;
    if (gate) return { x: gate.x, y: gate.y - laneW };
    return { x: W / 2, y: H / 2 };
  }
  function castBolt(x, y) {
    var r = 120 * mapScale, i, list, f, fall, d, p;
    var base = (24 + wave * 3.4) * (1 + mod.dmg) * (1 + (meta.atk || 0) * 0.04);
    list = foesNear(x, y, r);
    for (i = 0; i < list.length; i++) {
      f = list[i][0]; fall = list[i][1];
      d = base * (0.62 + fall * 0.58);
      p = posOf(f);
      f.hp -= d; f.hit = 0.12;
      addDmg(p, d, 0, '#dbe4ff');
      f.stun = Math.max(f.stun || 0, 1.3);
      if (f.hp <= 0) killFoe(f, { magic: 1, rank: 2 });
    }
    boltFx.push({ x: x, y: y, r: r, t: 0, life: 0.55, seed: Math.random() * 100 });
    fx.ring(x, y, '#cfd8ff', r * 0.95, 0.4);
    fx.ring(x, y, '#ffffff', r * 0.5, 0.26);
    fx.burst(x, y, '#ffe9b0', A.gfx ? A.gfx.n(24) : 18, 340, 0.5, 3);
    fx.shake(9, 0.3); fx.flashIt('#e8f0ff', 0.3);
    skillFlash = 1;
    A.sfx('bigboom', 0.85);
    if (tutStep === 3) { tutStep = 4; A.set('neowa_summon_tut', '1'); }
    if (S && S.slow) S.slow(0.26, 0.1);
  }
  function castWard() {
    var i, c;
    wardT = 7; wardPulse = 1; skillFlash = 1;
    for (i = 0; i < SLOTS; i++) {
      if (!board[i]) continue;
      c = cells[i];
      fx.ring(c.x + c.w / 2, c.y + c.h / 2, '#9fd6ff', 26, 0.4);
    }
    fx.flashIt('#bcd8ff', 0.26);
    fx.shake(4, 0.2);
    A.sfx('power', 1);
    if (S && S.banner) S.banner('성문의 방벽', '7초 동안 성문이 버팁니다');
  }
  function skillReady(k) { return energy >= SKILLS[k].cost; }
  function useSkill(k) {
    if (!isPlay() || busy() || !SKILLS[k]) return;
    if (aim === k) { aim = null; hud(); return; }
    if (!skillReady(k)) { A.sfx('wrong'); fx.text(W / 2, H * 0.42, '기운이 부족합니다', '#e6d3a1', 16); return; }
    if (k === 'ward') { energy -= SKILLS.ward.cost; castWard(); hud(); }
    else { aim = 'bolt'; aimT = 0; A.sfx('tick'); }
  }
  function fireAim(x, y) {
    if (aim !== 'bolt') return false;
    aim = null;
    if (!skillReady('bolt')) { A.sfx('wrong'); return true; }
    energy -= SKILLS.bolt.cost;
    castBolt(x, y);
    hud();
    return true;
  }
  function combine(a, b) {
    if (a === b || a < 0 || b < 0) return;
    var A0 = board[a], B0 = board[b];
    if (A0 && !B0) {
      board[b] = A0; board[a] = null; A0.born = 0.32; sel = b; cur = b;
      A.sfx('place'); landFx(b); return;
    }
    if (!A0 && B0) { sel = b; return; }
    if (!A0 || !B0) return;
    if (A0.id === B0.id && A0.rank === B0.rank && A0.rank < 4) {
      var rk = A0.rank + 1;
      var id = rollId();
      board[a] = null;
      board[b] = makeUnit(id, rk);
      unlock(id, rk);
      sel = b; cur = b;
      A.sfx('match');
      fx.ring(cells[b].x + cells[b].w / 2, cells[b].y + cells[b].h / 2, RANK_C[rk], 36, 0.4);
      if (tutStep === 2) { tutStep = 3; energy = Math.max(energy, SKILLS.bolt.cost); S.banner('합성', '윗 등급의 영웅이 나왔습니다'); }
      else if (tutStep < 9) { tutStep = 9; }
      A.set('neowa_summon_tut', '1');
      if (rk >= 4) beginMyth(b); else rankSfx(rk);
      hud();
      return;
    }
    if (A0.rank >= 4 && B0.rank >= 4 && A0.id === B0.id) {
      fx.text(W / 2, H * 0.4, '신화는 더 합칠 수 없습니다', '#e6d3a1', 16);
    }
    board[a] = B0; board[b] = A0; A0.born = 0.22; B0.born = 0.22; sel = b; cur = b;
    A.sfx('place'); landFx(b);
  }
  function landFx(slot) {
    var c = cells[slot];
    if (!c) return;
    fx.ring(c.x + c.w / 2, c.y + c.h / 2, '#c6a15a', 16, 0.22);
    fx.burst(c.x + c.w / 2, c.y + c.h * 0.82, '#e6d3a1', 5, 70, 0.25, 1.4);
  }
  function beginMyth(slot) {
    mythSlot = slot; hold = 1.7; holdKind = 'myth';
    wow();
    fx.shake(12, 0.5); fx.flashIt('#e6d3a1', 0.4);
    if (S && S.banner) S.banner('신화', HERO[board[slot].id].name);
  }
  function rankSfx(rank) {
    A.sfx(rank >= 3 ? 'gold' : rank >= 2 ? 'power' : rank >= 1 ? 'coin' : 'place', 1);
    if (rank >= 3) fx.shake(4, 0.15);
  }
  function summonFx(slot, rank) {
    var c = cells[slot];
    popFx(c.x + c.w / 2, c.y + c.h / 2, 'summon', 0.75);
    fx.ring(c.x + c.w / 2, c.y + c.h / 2, RANK_C[rank], 20 + rank * 10, 0.35 + rank * 0.05);
    fx.burst(c.x + c.w / 2, c.y + c.h / 2, RANK_C[rank], 6 + rank * 3, 120, 0.4, 2);
    var u = board[slot];
    if (u && rank === 3) reveal = { id: u.id, rank: 3, life: 0.75, max: 0.75 };
  }
  function wow() {
    ensureSfx();
    A.sfx('mythwa');
    A.vibrate([30, 50, 40, 70]);
    if (A.get('neowa_mute', '0') === '1') return;
    try {
      if (!window.speechSynthesis) return;
      var u = new SpeechSynthesisUtterance('와');
      u.lang = 'ko-KR'; u.rate = 0.82; u.pitch = 0.62; u.volume = 1;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }
  function sfxReady() { return A.sfx && A.sfx.add; }
  var sfxOk = false;
  function ensureSfx() {
    if (sfxOk || !sfxReady()) return;
    sfxOk = true;
    A.sfx.add('drum', [{ w: 'sine', f: 78, f2: 36, d: 0.42, v: 0.42, r: 0.2 }, { n: 1, ft: 'lowpass', f: 240, f2: 80, d: 0.18, v: 0.16 }]);
    A.sfx.add('choir', [
      { w: 'sawtooth', f: 196, d: 1.1, v: 0.035, a: 0.25, r: 0.45 },
      { w: 'sawtooth', f: 247, d: 1.1, v: 0.028, a: 0.3, r: 0.45 },
      { w: 'triangle', f: 294, d: 1.2, v: 0.04, a: 0.2, r: 0.5 },
      { w: 'sine', f: 98, d: 1.3, v: 0.06, a: 0.2, r: 0.3 }
    ]);
    A.sfx.add('mythwa', [
      { w: 'sawtooth', f: 140, f2: 220, d: 0.55, v: 0.08, a: 0.05, r: 0.4 },
      { w: 'sawtooth', f: 180, f2: 280, d: 0.7, v: 0.07, a: 0.08, r: 0.45 },
      { w: 'triangle', f: 280, f2: 420, d: 0.8, v: 0.08, a: 0.04, r: 0.5 },
      { w: 'sine', f: 90, f2: 70, d: 0.9, v: 0.16, r: 0.25 },
      { n: 1, ft: 'bandpass', f: 800, f2: 400, d: 0.4, v: 0.08, r: 0.2 }
    ]);
  }

  function die(why) {
    if (dead) return;
    dead = true; dyingT = 1.15; choosing = false; hold = 0;
    life = 0;
    A.sfx('hurt'); fx.shake(12, 0.5); fx.flashIt('#3a1010', 0.5);
    setMood('');
  }
  function finish() {
    if (finished) return;
    finished = true;
    stoneGain = Math.max(1, Math.floor(wave * 2 + bossKills * 8 + score / 700));
    meta.stones += stoneGain;
    saveMeta();
    paintShop();
    S.gameOver(Math.floor(score), [['웨이브', String(wave)], ['처치', String(kills)], ['영혼석', '+' + stoneGain]]);
  }
  function isPlay() {
    return document.body.getAttribute('data-state') === 'playing' && !dead;
  }
  function busy() { return hold > 0 || choosing || dyingT > 0 || dead; }

  function tick(dt) {
    if (phase === 'fight' && qi < queue.length) {
      spawnT -= dt;
      if (spawnT <= 0) {
        spawnOne(queue[qi]); qi++;
        spawnT = Math.max(0.34, 0.78 - wave * 0.012);
        if (hold > 0) return;
      }
    }
    var info = classInfo();
    checkSyn(info);
    life = Math.min(maxLife + 8, life + info.heal * dt);
    gold += (1.15 + wave * 0.08) * dt * (1 + mod.gold) * (1 + (meta.gold || 0) * 0.06);
    var i, u, f;
    for (i = 0; i < SLOTS; i++) {
      u = board[i]; if (!u) continue;
      if (u.stun > 0) { u.stun -= dt; continue; }
      u.cd -= dt;
      if (u.cd <= 0) {
        u.slot = i;
        var tgt = findTarget(u);
        if (tgt) {
          fire(u, tgt, info);
          var cd = HERO[u.id].cd / (1 + Math.min(0.8, mod.rate));
          if (cells[i] && cells[i].buff === 'altar') cd *= 0.86;
          if (wardT > 0) cd *= 0.78;
          u.cd = cd;
        }
      }
    }
    for (i = shots.length - 1; i >= 0; i--) {
      var s = shots[i];
      var tgt = null, j;
      for (j = 0; j < foes.length; j++) if (foes[j].id === s.tid) tgt = foes[j];
      if (tgt) {
        var tp = posOf(tgt);
        var ang = Math.atan2(tp.y - s.y, tp.x - s.x);
        var sp = Math.hypot(s.vx, s.vy) || 400;
        s.vx = Math.cos(ang) * sp; s.vy = Math.sin(ang) * sp;
      }
      s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
      var hit = null;
      if (tgt) {
        var pp = posOf(tgt);
        if (Math.hypot(pp.x - s.x, pp.y - s.y) < 16) hit = tgt;
      }
      if (!hit && s.life <= 0) { shots.splice(i, 1); continue; }
      if (hit) {
        shots.splice(i, 1);
        popHit(s.x, s.y, s.kind);
        hurtFoe(hit, s.dmg, s);
        if (s.aoe) {
          for (j = foes.length - 1; j >= 0; j--) {
            var o = foes[j]; if (!o || o === hit) continue;
            var op = posOf(o);
            if (Math.hypot(op.x - s.x, op.y - s.y) < s.aoe) hurtFoe(o, s.dmg * 0.55, s);
          }
          fx.burst(s.x, s.y, s.kind === 'fire' || s.kind === 'bomb' ? '#e07a3a' : '#c6a15a', 8, 140, 0.35, 2);
        }
        if (s.chain) {
          var jumps = 0, from = hit, prev = {};
          prev[hit.id] = 1;
          while (jumps < s.chain - 1) {
            var best = null, bd = 100 * mapScale;
            for (j = 0; j < foes.length; j++) {
              var fj = foes[j]; if (!fj || prev[fj.id] || fj.hp <= 0) continue;
              var dp = Math.hypot(posOf(fj).x - posOf(from).x, posOf(fj).y - posOf(from).y);
              if (dp < bd) { bd = dp; best = fj; }
            }
            if (!best) break;
            prev[best.id] = 1; jumps++;
            hurtFoe(best, s.dmg * Math.pow(0.72, jumps), s);
            from = best;
          }
        }
      }
    }
    var cap = 24 + Math.floor(wave / 4);
    for (i = foes.length - 1; i >= 0; i--) {
      f = foes[i]; if (!f) continue;
      if (f.slowT > 0) f.slowT -= dt; else f.slow = 0;
      if (f.poisonT > 0 && f.poison > 0) {
        f.poisonT -= dt;
        var pd = Math.min(f.poison * 3.2 * RANK_M[f.prank || 0] * (1 + mod.poison), f.mhp * 0.045) * dt;
        f.hp -= pd;
        if (f.hp <= 0) { killFoe(f, null); continue; }
      }
      if (f.heal) {
        f.ht += dt;
        if (f.ht > 1.8) {
          f.ht = 0;
          var ally = null, ad = 110 * mapScale, fp = posOf(f);
          for (j = 0; j < foes.length; j++) {
            if (foes[j] === f) continue;
            var opx = posOf(foes[j]);
            var dd = Math.hypot(opx.x - fp.x, opx.y - fp.y);
            if (dd < ad) { ad = dd; ally = foes[j]; }
          }
          if (ally) ally.hp = Math.min(ally.mhp, ally.hp + ally.mhp * 0.07);
        }
      }
      if (f.stun > 0) { f.stun -= dt; if (f.hit > 0) f.hit -= dt; continue; }
      if (f.boss) bossPattern(f, dt);
      var spd = 88 * mapScale * f.spd * (1 - Math.min(0.55, f.slow));
      f.dist += spd * dt;
      if (f.hit > 0) f.hit -= dt;
      var plen = pathLenOf(f);
      if (f.dist >= plen && wardT > 0) {
        /* 방벽: 성문 앞에서 튕겨 나간다 */
        f.dist = Math.max(0, plen - 96 * mapScale);
        f.stun = Math.max(f.stun || 0, 1.4);
        var wq = posOf(f);
        fx.ring(wq.x, wq.y, '#9fd6ff', 30, 0.35);
        fx.burst(wq.x, wq.y, '#9fd6ff', A.gfx ? A.gfx.n(10) : 6, 160, 0.4, 2.2);
        f.hp -= f.mhp * 0.1;
        A.sfx('power', 0.9);
        if (f.hp <= 0) killFoe(f, null);
        continue;
      }
      if (f.dist >= plen) {
        foes.splice(i, 1);
        breakCombo();
        life -= f.leak;
        fx.shake(f.boss ? 10 : 4, 0.2);
        fx.flashIt('#3a1010', f.boss ? 0.45 : 0.25);
        A.sfx('hurt');
        var gp = pointAlong(pathOf(f), Math.max(0, plen - 2));
        fx.text(gp.x, gp.y - 20, '-' + f.leak, '#a33b32', 18);
        if (life <= 0) die('gate');
      }
    }
    if (!dead && foes.length >= cap) {
      if (!warnCap) { warnCap = true; if (S && S.banner) S.banner('포화', '마물이 너무 많습니다'); A.sfx('warn'); }
      die('cap');
    } else if (foes.length < cap - 4) warnCap = false;
    if (!dead && phase === 'fight' && qi >= queue.length && foes.length === 0 && hold <= 0 && !choosing) {
      if (!cleared) {
        cleared = 1; clearT = 1.15;
        score += 50 * wave;
        gold += 8 + wave * 3;
        addEnergy(1.4);
        A.sfx('coin');
        if (S && S.banner) S.banner('WAVE ' + wave, '정리 완료  +' + (50 * wave));
        if (wave % 5 === 0 && wave % 10 !== 0 && !dead) offerCards();
      } else {
        clearT -= dt;
        if (clearT <= 0) startWave();
      }
    }
  }
  function bossPattern(f, dt) {
    if (f.sealT > 0) {
      f.sealT -= dt;
      if (f.sealT <= 0 && f.sealSlot >= 0 && board[f.sealSlot]) {
        board[f.sealSlot].stun = 2.6;
        var sc0 = cells[f.sealSlot];
        fx.text(sc0.x + sc0.w / 2, sc0.y + 6, '봉인!', '#e07a3a', 15);
        fx.ring(sc0.x + sc0.w / 2, sc0.y + sc0.h / 2, '#e07a3a', 30, 0.35);
        A.sfx('hurt', 0.9);
      }
      f.sealSlot = -1;
    }
    f.patT += dt;
    if (f.pat === 'charge') {
      if (f.patT > 3.1 && !f.warned) { f.warned = 1; A.sfx('warn', 0.9); }
      if (f.patT > 4.2) { f.patT = 0; f.warned = 0; f.spd = Math.min(1.6, f.spd * 1.15); f.boost = 0.7; }
    }
    if (f.boost > 0) { f.boost -= dt; f.spd = 1.35; }
    if (f.pat === 'spawn' && f.patT > 6) {
      f.patT = 0;
      if (foes.length < 30) {
        spawnOne('s'); foes[foes.length - 1].dist = Math.max(0, f.dist - 20); foes[foes.length - 1].path = f.path || 0;
        spawnOne('s'); foes[foes.length - 1].dist = Math.max(0, f.dist - 40); foes[foes.length - 1].path = f.path || 0;
        A.sfx('warn', 0.8);
      }
    }
    if (f.pat === 'breath' && f.patT > 5) {
      f.patT = 0;
      var list = [], i;
      for (i = 0; i < SLOTS; i++) if (board[i]) list.push(i);
      if (list.length) {
        f.sealSlot = list[Math.floor(Math.random() * list.length)];
        f.sealT = 1.0;
        A.sfx('charge', 0.85);
      }
    }
    if (f.pat === 'enrage' && !f.enraged && f.hp < f.mhp * 0.5) {
      f.enraged = 1; f.spd *= 1.35;
      if (S && S.banner) S.banner('흑왕', '분노');
      A.sfx('warn');
      if (foes.length < 30) { spawnOne('a'); foes[foes.length - 1].dist = Math.max(0, f.dist - 30); foes[foes.length - 1].path = f.path || 0; }
    }
  }

  function update(dt) {
    fx.update(dt); ensureSfx(); stepDust(dt); stepEmbers(dt); stepAmb(dt); stepPops(dt); stepDmg(dt); decayAnims(dt); if (hitSnd > 0) hitSnd -= dt;
    if (comboT > 0) { comboT -= dt; if (comboT <= 0) breakCombo(); }
    if (dyingT > 0) { dyingT -= dt; if (dyingT <= 0) finish(); return; }
    playT += dt;
    if (tutStep < 9) { tutT += dt; if (tutStep >= 4 && tutT > 14) { tutStep = 9; A.set('neowa_summon_tut', '1'); } }
    if (tutStep < 9 && playT > 100) { tutStep = 9; A.set('neowa_summon_tut', '1'); }
    if (hold > 0) { hold -= dt; if (hold <= 0 && holdKind === 'dice') diceFace = -1; hud(); return; }
    if (choosing) return;
    var steps = speed, s;
    for (s = 0; s < steps; s++) {
      tick(dt);
      if (hold > 0 || choosing || dead) break;
    }
    if (life <= 3 && mood !== 'boss') setMood('danger');
    hud();
  }
  function stepDust(dt) {
    var i;
    for (i = 0; i < dust.length; i++) {
      dust[i].y -= dust[i].v * dt;
      dust[i].x += Math.sin(dust[i].y * 0.02) * 6 * dt;
      if (dust[i].y < -4) { dust[i].y = H + 4; dust[i].x = Math.random() * W; }
    }
  }

  function stepAmb(dt) {
    if (!field || !amb.length) return;
    var i, e, top = field.y - 8;
    for (i = 0; i < amb.length; i++) {
      e = amb[i];
      e.y -= e.v * dt;
      e.x += Math.sin(e.y * 0.02 + e.w) * 14 * dt;
      if (e.y < top) { e.y = field.y + field.h + 6; e.x = field.x + Math.random() * field.w; }
    }
  }
  function placementFocus() {
    if (!isPlay() || hold > 0 || choosing || !board) return null;
    if (drag && drag.unit) {
      var over = cellAt(drag.x, drag.y);
      return { unit: drag.unit, from: drag.from, slot: over >= 0 ? over : drag.from };
    }
    if (sel >= 0 && board[sel]) {
      var slot = (cur >= 0 && cur < SLOTS) ? cur : sel;
      return { unit: board[sel], from: sel, slot: slot };
    }
    return null;
  }
  function drawRange(c, unit, slot) {
    var cell = cells[slot];
    if (!cell || !unit) return;
    var ox = cell.x + cell.w / 2, oy = cell.y + cell.h / 2;
    var reach = reachOf(unit.id, slot);
    c.save();
    c.fillStyle = 'rgba(198,161,90,.055)';
    c.beginPath(); c.arc(ox, oy, reach, 0, 6.2832); c.fill();
    c.strokeStyle = 'rgba(230,201,138,.42)';
    c.lineWidth = 1.2;
    c.stroke();
    c.strokeStyle = 'rgba(224,122,58,.5)';
    c.lineCap = 'round';
    c.lineWidth = Math.max(2, laneW * 0.2);
    var p, i, steps = 40, prev, q, inside;
    for (p = 0; p < paths.length; p++) {
      prev = null;
      for (i = 0; i <= steps; i++) {
        q = pointAlong(paths[p], paths[p].len * i / steps);
        inside = Math.hypot(q.x - ox, q.y - oy) <= reach;
        if (inside && prev) { c.beginPath(); c.moveTo(prev.x, prev.y); c.lineTo(q.x, q.y); c.stroke(); }
        prev = inside ? q : null;
      }
    }
    c.restore();
  }
  function drawHints(c, from, unit) {
    var i, cl, mode;
    for (i = 0; i < SLOTS; i++) {
      if (i === from) continue;
      cl = cells[i];
      if (!board[i]) mode = 'move';
      else if (unit && board[i].id === unit.id && board[i].rank === unit.rank && unit.rank < 4) mode = 'merge';
      else mode = 'swap';
      c.strokeStyle = mode === 'merge' ? 'rgba(224,186,96,.95)' : mode === 'move' ? 'rgba(150,190,130,.85)' : 'rgba(200,180,150,.4)';
      c.lineWidth = mode === 'merge' ? 2.6 : 1.6;
      A.rr(c, cl.x - 1, cl.y - 1, cl.w + 2, cl.h + 2, 8); c.stroke();
    }
  }
  function drawBuffs(c) {
    var i, cl, label;
    c.font = '700 10px "Pretendard Variable",system-ui';
    c.textAlign = 'left'; c.textBaseline = 'top';
    for (i = 0; i < cells.length; i++) {
      cl = cells[i]; if (!cl.buff) continue;
      label = cl.buff === 'high' ? '고지' : cl.buff === 'altar' ? '제단' : '깃발';
      c.fillStyle = 'rgba(8,6,4,.75)';
      c.fillRect(cl.x + 3, cl.y + 3, 26, 13);
      c.fillStyle = cl.buff === 'banner' ? '#e7a090' : cl.buff === 'altar' ? '#f0d7a0' : '#d5e4ee';
      c.fillText(label, cl.x + 5, cl.y + 4);
    }
  }
  function drawPlaceTag(c) {
    if (!field || hold > 0) return;
    var spec = MAPS[chapter];
    if (!spec) return;
    c.globalAlpha = 0.82;
    c.font = '700 12px "Pretendard Variable",system-ui';
    c.textAlign = 'left'; c.textBaseline = 'top';
    c.fillStyle = 'rgba(8,6,4,.55)';
    var w = Math.min(field.w - 16, c.measureText(spec.name).width + 16);
    c.fillRect(field.x + 6, field.y + field.h - 22, w, 18);
    c.fillStyle = '#e6d3a1';
    c.fillText(spec.name, field.x + 12, field.y + field.h - 20);
    c.globalAlpha = 1;
  }
  function drawAmbient(c) {
    var i, e;
    for (i = 0; i < amb.length; i++) {
      e = amb[i];
      c.globalAlpha = e.a;
      if (chapter === 1) {
        c.fillStyle = 'rgba(176,200,150,.95)';
        c.fillRect(e.x, e.y, e.s, e.s);
      } else if (chapter === 3) {
        c.fillStyle = e.s > 2 ? '#c8c2d4' : '#8a8498';
        c.fillRect(e.x, e.y, e.s, e.s);
      } else if (chapter === 2) {
        c.fillStyle = e.s > 2 ? '#e07a3a' : '#6a6a68';
        c.fillRect(e.x, e.y, e.s, e.s);
      } else {
        c.fillStyle = e.s > 2 ? '#d8d0c4' : '#a89880';
        c.fillRect(e.x, e.y, e.s, e.s);
      }
    }
    c.globalAlpha = 1;
  }
  function drawFlowLive(c) {
    if (chapter !== 2 || !lavas || !lavas.length) return;
    var t = S ? S.time : 0, i, a, b, dx, dy, len, u, x, y;
    c.strokeStyle = 'rgba(170,64,22,.5)';
    c.lineWidth = Math.max(1.5, laneW * 0.1);
    c.lineCap = 'butt';
    for (i = 0; i < lavas.length; i++) {
      if (lavas[i].length < 2) continue;
      a = lavas[i][0]; b = lavas[i][lavas[i].length - 1];
      dx = b.x - a.x; dy = b.y - a.y; len = Math.hypot(dx, dy) || 1;
      u = (t * 0.22 + i * 0.31) % 1;
      x = a.x + dx * u; y = a.y + dy * u;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + dx / len * 8, y + dy / len * 8);
      c.stroke();
    }
  }
  function drawFlags(c) {
    var i, d, t = S ? S.time : 0, sway, im, s;
    for (i = 0; i < decor.length; i++) {
      d = decor[i];
      if (d.k !== 'flag') continue;
      sway = Math.sin(t * 2.2 + i) * 5;
      s = 16 * Math.max(0.8, mapScale);
      im = stageIm('banner');
      c.fillStyle = '#3a3024';
      c.fillRect(d.x - 1, d.y - s * 1.5, 2, s * 1.5);
      if (im) c.drawImage(im, d.x, d.y - s * 1.35, s + sway, s * 0.7);
      else {
        c.fillStyle = chapter === 3 ? '#6a2030' : chapter === 1 ? '#3a5a28' : chapter === 2 ? '#8a3018' : '#7a3030';
        c.beginPath();
        c.moveTo(d.x, d.y - s * 1.35);
        c.lineTo(d.x + s + sway, d.y - s * 1.05);
        c.lineTo(d.x, d.y - s * 0.72);
        c.fill();
      }
    }
  }
  function drawChap(c) {
    var spec = MAPS[chapter] || MAPS[0];
    var t = Math.max(0, 1.85 - hold);
    var k = Math.min(1, t / 0.4);
    c.fillStyle = 'rgba(4,3,2,' + (0.78 - Math.min(0.15, t * 0.05)) + ')';
    c.fillRect(0, 0, W, H);
    var y = H * 0.42;
    var span = Math.min(W * 0.78, 520) * Math.max(0.2, k);
    c.globalAlpha = k;
    c.strokeStyle = '#c6a15a'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(W / 2 - span / 2, y - 52); c.lineTo(W / 2 + span / 2, y - 52); c.stroke();
    c.beginPath(); c.moveTo(W / 2 - span / 2, y + 58); c.lineTo(W / 2 + span / 2, y + 58); c.stroke();
    c.fillStyle = 'rgba(198,161,90,.9)';
    c.font = '700 14px "Pretendard Variable",system-ui';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('제 ' + (chapter + 1) + ' 장', W / 2, y - 30);
    c.fillStyle = '#f4ead8';
    var fs = spec.name.length > 8 ? Math.min(34, W * 0.055) : Math.min(42, W * 0.07);
    c.font = '400 ' + Math.round(fs) + 'px "Black Han Sans",system-ui';
    c.fillText(spec.name, W / 2, y + 8);
    c.fillStyle = 'rgba(230,211,161,.88)';
    c.font = '700 15px "Pretendard Variable",system-ui';
    c.fillText(spec.sub, W / 2, y + 40);
    c.globalAlpha = 1;
  }
  function render(c) {
    if (!bg) return;
    var o = fx.offset();
    c.save(); c.translate(o[0], o[1]);
    var st = document.body.getAttribute('data-state');
    if (!introDone && st === 'ready') {
      drawIntro(c);
      drawLoading(c);
      c.restore(); fx.drawFlash(c, W, H); return;
    }
    if (st === 'ready') {
      drawTitleStill(c);
      drawLoading(c);
      c.restore();
      return;
    }
    if (!board || !foes || !shots) {
      c.drawImage(bg, 0, 0);
      c.restore();
      return;
    }
    c.drawImage(bg, 0, 0);
    drawDust(c);
    if (chapter === 0 || chapter === 2) drawEmbers(c);
    drawAmbient(c);
    drawFlowLive(c);
    drawPathFlow(c);
    drawTorches(c);
    drawFlags(c);
    if (gate) runeRing(c, gate.x, gate.y - laneW * 0.2, Math.max(22, laneW * 0.9), (S ? S.time : 0) * 0.15, 'rgba(198,161,90,.28)', 0.4);
    drawPortal(c);
    drawRunes(c);
    drawFoes(c);
    drawTelegraphs(c);
    var focus = placementFocus();
    if (focus) drawRange(c, focus.unit, focus.slot);
    drawHeroes(c);
    drawMergeHints(c);
    drawBuffs(c);
    if (focus) drawHints(c, focus.from, focus.unit);
    drawPlaceTag(c);
    drawTracers(c);
    drawShots(c);
    drawPops(c);
    drawDmg(c);
    if (drag && drag.unit) {
      var pw = Math.min(150, W * 0.28), ph = pw * 1.22;
      c.globalAlpha = 0.94;
      drawPortrait(c, drag.unit.id, drag.x - pw / 2, drag.y - ph * 0.72, pw, ph, drag.unit.rank);
      c.globalAlpha = 1;
      var over = cellAt(drag.x, drag.y);
      if (over >= 0 && board[over] && over !== drag.from && board[over].id === drag.unit.id && board[over].rank === drag.unit.rank && drag.unit.rank < 4) drawMergePreview(c, drag.unit, over);
    } else if (sel >= 0 && board && board[sel] && cur !== sel && board[cur] && board[cur].id === board[sel].id && board[cur].rank === board[sel].rank && board[sel].rank < 4 && isPlay()) {
      drawMergePreview(c, board[sel], cur);
    }
    fx.draw(c);
    drawBolts(c);
    drawWardDome(c);
    drawAim(c);
    drawUi(c);
    if (reveal && reveal.life > 0 && !(holdKind === 'myth' && hold > 0)) drawReveal(c);
    if (holdKind === 'myth' && hold > 0 && !choosing) drawMyth(c);
    if (holdKind === 'boss' && hold > 0 && !choosing) drawBossIn(c);
    if (holdKind === 'dice' && hold > 0 && !choosing) drawDice(c);
    if (holdKind === 'chap' && hold > 0 && !choosing) drawChap(c);
    if (tutStep < 9 && isPlay() && !choosing && hold <= 0) drawTut(c);
    if (choosing) drawCards(c);
    c.restore();
    fx.drawFlash(c, W, H);
  }
  function drawDust(c) {
    var i;
    c.fillStyle = 'rgba(230,211,161,.45)';
    for (i = 0; i < dust.length; i++) {
      c.globalAlpha = dust[i].a;
      c.fillRect(dust[i].x, dust[i].y, dust[i].s, dust[i].s);
    }
    c.globalAlpha = 1;
  }
  function runeRing(c, x, y, r, rot, col, alpha) {
    c.save(); c.translate(x, y); c.rotate(rot);
    c.strokeStyle = col; c.globalAlpha = alpha; c.lineWidth = 1.6;
    c.beginPath(); c.arc(0, 0, r, 0, 6.2832); c.stroke();
    c.beginPath(); c.arc(0, 0, r * 0.78, 0, 6.2832); c.stroke();
    var i;
    c.beginPath();
    for (i = 0; i < 6; i++) {
      var a = -1.5708 + i / 6 * 6.2832;
      var rr = i % 2 ? r * 0.34 : r * 0.62;
      var px = Math.cos(a) * rr, py = Math.sin(a) * rr;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath(); c.stroke();
    for (i = 0; i < 10; i++) {
      var a2 = i / 10 * 6.2832;
      c.beginPath();
      c.moveTo(Math.cos(a2) * (r - 7), Math.sin(a2) * (r - 7));
      c.lineTo(Math.cos(a2) * (r + 5), Math.sin(a2) * (r + 5));
      c.stroke();
    }
    c.restore();
  }
  function tokenSpec(f) {
    var base = Math.max(34, Math.min(68, laneW * 0.95));
    if (f.boss) return { d: Math.max(96, base * 2.25), shield: 1 };
    if (f.child) return { d: base * 0.62, shield: 0 };
    if (f.kind === 'a') return { d: base * 1.12, shield: 1 };
    if (f.kind === 'h') return { d: base, shield: 1 };
    if (f.kind === 'f') return { d: base * 0.9, shield: 0 };
    return { d: base, shield: 0 };
  }
  var FOE_RING = { n: '#c9bfa8', f: '#f0c860', a: '#93a8c4', y: '#c79be0', s: '#9ac874', h: '#e09090', b0: '#e09060', b1: '#a0c070', b2: '#e07050', b3: '#d0a0ff' };
  function drawMergeHints(c) {
    var i, j, t = S ? S.time : 0, seen = {}, cl, u, v, k;
    if (!isPlay() || choosing || hold > 0 || !board) return;
    for (i = 0; i < SLOTS; i++) {
      u = board[i];
      if (!u || u.rank >= 4) continue;
      for (j = i + 1; j < SLOTS; j++) {
        v = board[j];
        if (!v || v.id !== u.id || v.rank !== u.rank) continue;
        seen[i] = 1; seen[j] = 1;
      }
    }
    var a = 0.5 + Math.sin(t * 4.5) * 0.3, first = 1;
    for (k in seen) {
      cl = cells[k];
      c.strokeStyle = 'rgba(240,206,120,' + a + ')'; c.lineWidth = 2.2;
      A.rr(c, cl.x - 2, cl.y - 2, cl.w + 4, cl.h + 4, 9); c.stroke();
      if (first) {
        c.fillStyle = 'rgba(240,206,120,' + (a * 0.95) + ')'; c.textAlign = 'center'; c.textBaseline = 'bottom';
        c.font = '700 10px "Pretendard Variable",system-ui';
        c.fillText('합성 가능', cl.x + cl.w / 2, cl.y - 4);
        first = 0;
      }
    }
  }
  function drawPathFlow(c) {
    if (!paths || !paths.length) return;
    var t = S ? S.time : 0, p, i, k, pos, len, a;
    c.save(); c.globalCompositeOperation = 'lighter';
    for (p = 0; p < paths.length; p++) {
      len = paths[p].len || 1;
      for (k = 0; k < 3; k++) {
        pos = (t * 34 + k * len / 3 + p * 40) % len;
        var pt = pointAlong(paths[p], pos);
        a = 0.16 + Math.sin(t * 2 + k) * 0.05;
        var rg = c.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, laneW * 0.55);
        rg.addColorStop(0, 'rgba(240,214,150,' + a + ')');
        rg.addColorStop(1, 'rgba(240,214,150,0)');
        c.fillStyle = rg;
        c.beginPath(); c.arc(pt.x, pt.y, laneW * 0.55, 0, 6.2832); c.fill();
      }
    }
    c.restore();
  }
  function drawTelegraphs(c) {
    var i, f, cl, p, p2, t = S ? S.time : 0, flash;
    for (i = 0; i < foes.length; i++) {
      f = foes[i];
      if (!f.boss) continue;
      if (f.sealT > 0 && cells[f.sealSlot]) {
        cl = cells[f.sealSlot];
        flash = 0.45 + Math.sin(t * 16) * 0.35;
        c.save();
        c.fillStyle = 'rgba(224,122,58,' + (0.14 + flash * 0.1) + ')';
        A.rr(c, cl.x, cl.y, cl.w, cl.h, 8); c.fill();
        c.strokeStyle = 'rgba(240,140,70,' + flash + ')'; c.lineWidth = 3;
        A.rr(c, cl.x - 2, cl.y - 2, cl.w + 4, cl.h + 4, 9); c.stroke();
        c.restore();
      }
      if (f.boost > 0) {
        p = posOf(f);
        p2 = pointAlong(pathOf(f), Math.min(pathLenOf(f), f.dist + 130 * mapScale));
        c.save(); c.lineCap = 'round';
        c.strokeStyle = 'rgba(240,80,50,' + (0.22 + Math.sin(t * 18) * 0.1) + ')'; c.lineWidth = laneW * 1.5;
        c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p2.x, p2.y); c.stroke();
        c.restore();
      }
    }
  }
  function drawRunes(c) {
    var im = detail('fx_rune_circle'), t = S ? S.time : 0, i, cl, occ, sz;
    if (!im || !cells) return;
    c.save(); c.globalCompositeOperation = 'lighter';
    for (i = 0; i < SLOTS; i++) {
      cl = cells[i];
      if (!cl) continue;
      occ = board && board[i];
      sz = cl.w * 1.02;
      c.globalAlpha = occ ? 0.1 : 0.17 + Math.sin(t * 1.5 + i * 0.7) * 0.05;
      c.save();
      c.translate(cl.x + cl.w / 2, cl.y + cl.h / 2);
      c.rotate(t * (occ ? 0.1 : 0.04) * (i % 2 ? 1 : -1));
      c.drawImage(im, -sz / 2, -sz / 2, sz, sz);
      c.restore();
    }
    c.restore();
  }
  function drawPortal(c) {
    var im = detail('deco_portal'), t = S ? S.time : 0, i, p, sz, a;
    if (!im || !paths || !paths.length) return;
    c.save(); c.globalCompositeOperation = 'lighter';
    for (i = 0; i < paths.length; i++) {
      p = pointAlong(paths[i], 0);
      sz = laneW * (paths.length > 1 ? 1.9 : 2.3);
      a = 0.5 + Math.sin(t * 2 + i) * 0.07;
      c.globalAlpha = a * 0.55;
      c.drawImage(im, p.x - sz / 2, p.y - sz * 0.62, sz, sz);
      c.globalAlpha = a * 0.3;
      c.drawImage(im, p.x - sz * 0.42, p.y - sz * 0.52, sz * 0.84, sz * 0.84);
    }
    c.restore();
  }
  function drawFoes(c) {
    var i, boss = null, t = S ? S.time : 0;
    for (i = 0; i < foes.length; i++) {
      var f = foes[i];
      var p = posOf(f);
      var spec = tokenSpec(f);
      var bob = Math.sin(t * (f.kind === 'f' ? 14 : 6) + f.id) * (f.fly ? 3 : 1.6);
      var py = p.y + bob;
      var flying = f.fly || f.kind === 'y' || f.kind === 'b2';
      /* 발밑 그림자(공중은 더 멀게) */
      c.fillStyle = flying ? 'rgba(0,0,0,.42)' : 'rgba(0,0,0,.34)';
      c.beginPath();
      c.ellipse(p.x, p.y + spec.d * 0.46, spec.d * (flying ? 0.36 : 0.3), spec.d * 0.1, 0, 0, 6.2832);
      c.fill();
      if (flying) py -= spec.d * 0.28;
      /* 마물 종류를 색 고리로 바로 알아보게 */
      var ringC = FOE_RING[f.kind] || '#c6a15a';
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = (f.boss ? 0.5 : 0.26) + Math.sin(t * 3 + f.id) * 0.05;
      c.strokeStyle = ringC; c.lineWidth = f.boss ? 3 : 1.5;
      c.beginPath(); c.arc(p.x, py, spec.d * 0.54, 0, 6.2832); c.stroke();
      if (f.stun > 0) {
        c.globalAlpha = 0.7; c.strokeStyle = '#cfe0ff'; c.lineWidth = 2;
        c.beginPath(); c.arc(p.x, py, spec.d * 0.62 + Math.sin(t * 14) * 2, 0, 6.2832); c.stroke();
      }
      c.restore();
      var tok = foeToken(f.kind, spec.d, spec.shield);
      var pad = tok.pad || 0;
      c.save();
      c.drawImage(tok, p.x - spec.d / 2 - pad, py - spec.d / 2 - pad, spec.d + pad * 2, spec.d + pad * 2);
      if (f.hit > 0) {
        c.globalAlpha = 0.55 * Math.min(1, f.hit / 0.08);
        c.fillStyle = '#fff4e0';
        c.beginPath();
        if (spec.shield) { c.save(); c.translate(p.x - spec.d / 2, py - spec.d / 2); shieldPath(c, spec.d); c.fill(); c.restore(); }
        else { c.arc(p.x, py, spec.d / 2, 0, 6.2832); c.fill(); }
      }
      c.restore();
      if (f.poison > 0) {
        c.fillStyle = 'rgba(120,180,70,.95)';
        c.beginPath(); c.arc(p.x + spec.d * 0.3, py - spec.d * 0.3, 2.6, 0, 6.3); c.fill();
      }
      if (f.slow > 0.05) {
        c.strokeStyle = 'rgba(150,200,255,.55)'; c.lineWidth = 1;
        c.beginPath(); c.arc(p.x, py, spec.d * 0.46, 0, 6.2832); c.stroke();
      }
      if (!f.boss) {
        var bw = Math.max(18, spec.d * 0.78), hp = Math.max(0, f.hp / f.mhp);
        var by = py + spec.d * 0.5 + 2;
        c.fillStyle = 'rgba(6,4,3,.75)'; c.fillRect(p.x - bw / 2 - 1, by - 1, bw + 2, 5);
        c.fillStyle = '#2a0e0c'; c.fillRect(p.x - bw / 2, by, bw, 3);
        c.fillStyle = hp > 0.55 ? '#c8873a' : hp > 0.28 ? '#d06a3a' : '#c04040';
        c.fillRect(p.x - bw / 2, by, bw * hp, 3);
        c.fillStyle = 'rgba(255,240,210,.55)'; c.fillRect(p.x - bw / 2, by, bw * hp, 1);
      } else boss = f;
    }
    if (boss) {
      var fw = field ? field.w : W, fx0 = field ? field.x : 12;
      var bw2 = Math.min(fw * 0.72, 330), bx = fx0 + (fw - bw2) / 2, by2 = (field ? field.y : 40) + 40;
      var hpk = Math.max(0, boss.hp / boss.mhp);
      c.save();
      c.fillStyle = 'rgba(10,6,4,.86)'; A.rr(c, bx, by2, bw2, 15, 4); c.fill();
      c.fillStyle = '#38100c'; c.fillRect(bx + 2, by2 + 2, bw2 - 4, 11);
      var gg = c.createLinearGradient(bx, 0, bx + bw2, 0);
      gg.addColorStop(0, '#a83a28'); gg.addColorStop(0.6, '#e09050'); gg.addColorStop(1, '#f0d090');
      c.fillStyle = gg; c.fillRect(bx + 2, by2 + 2, (bw2 - 4) * hpk, 11);
      c.fillStyle = 'rgba(255,245,220,.35)'; c.fillRect(bx + 2, by2 + 3, (bw2 - 4) * hpk, 2.5);
      c.strokeStyle = 'rgba(240,226,192,.5)'; c.lineWidth = 1; A.rr(c, bx, by2, bw2, 15, 4); c.stroke();
      c.fillStyle = '#f8ecd2'; c.font = '700 11px "Pretendard Variable",system-ui';
      c.textAlign = 'left'; c.textBaseline = 'middle';
      c.fillText('BOSS · ' + (boss.name || ''), bx + 6, by2 + 8);
      c.textAlign = 'right';
      c.fillText(Math.ceil(hpk * 100) + '%', bx + bw2 - 6, by2 + 8);
      c.restore();
    }
  }
  function drawHeroes(c) {
    var i;
    for (i = 0; i < SLOTS; i++) {
      var cl = cells[i];
      if (i === cur && isPlay()) {
        c.strokeStyle = 'rgba(240,226,192,.9)'; c.lineWidth = 2;
        A.rr(c, cl.x - 1, cl.y - 1, cl.w + 2, cl.h + 2, 8); c.stroke();
      }
      var u = board[i];
      if (!u || (drag && drag.from === i)) continue;
      /* 등급빛 은은한 빛무리 */
      if (u.rank >= 1) {
        var gx = cl.x + cl.w / 2, gy = cl.y + cl.h / 2, gr = cl.w * 0.66;
        var gld = c.createRadialGradient(gx, gy, 2, gx, gy, gr);
        gld.addColorStop(0, A.hexA(RANK_C[u.rank], 0.1 + u.rank * 0.045));
        gld.addColorStop(0.65, A.hexA(RANK_C[u.rank], 0.03));
        gld.addColorStop(1, A.hexA(RANK_C[u.rank], 0));
        c.fillStyle = gld;
        c.beginPath(); c.arc(gx, gy, gr, 0, 6.2832); c.fill();
      }
      var hop = u.hop > 0 ? u.hop : 0;
      var born = u.born > 0 ? u.born : 0;
      var k = hop > 0 ? Math.sin((1 - hop / 0.2) * Math.PI) : 0;
      var lift = k * 7;
      var sc = 1 + k * 0.045 + (born / 0.36) * 0.1;
      var dw = cl.w * sc, dh = cl.h * sc;
      var dx = cl.x + (cl.w - dw) / 2;
      var dy = cl.y + (cl.h - dh) / 2 - lift;
      if (u.stun > 0) c.globalAlpha = 0.45;
      var img = heroCell(u.id, u.rank, cl.w, cl.h);
      c.drawImage(img, dx, dy, dw, dh);
      if (hop > 0.02) {
        c.save();
        clipRound(c, dx, dy, dw, dh, 8);
        c.fillStyle = 'rgba(255,236,210,' + (0.32 * (hop / 0.2)) + ')';
        c.fillRect(dx, dy, dw, dh);
        c.restore();
      }
      c.globalAlpha = 1;
      if (u.rank >= 4) mythShimmer(c, cl);
      if (i === sel) {
        c.strokeStyle = '#f0e2c0'; c.lineWidth = 2;
        c.strokeRect(cl.x + 6, cl.y + 6, cl.w - 12, 3);
      }
    }
  }
  function drawTorches(c) {
    var i, t = S ? S.time : 0;
    for (i = 0; i < torches.length; i++) {
      var x = torches[i][0], y = torches[i][1], k = torches[i][2] || 'torch';
      var flick = 0.78 + Math.sin(t * (k === 'lavarock' ? 5.5 : 11) + i * 1.7) * 0.22;
      var im = stageIm(k);
      var s = (k === 'lavarock' ? 52 : k === 'candelabra' ? 48 : 40) * Math.max(0.8, mapScale);
      var rad = k === 'lavarock' ? 78 : 46;
      var hot = k === 'lantern' ? 'rgba(170,200,90,' : k === 'lavarock' ? 'rgba(255,80,24,' : k === 'candelabra' ? 'rgba(255,196,110,' : 'rgba(255,150,50,';
      var tg = c.createRadialGradient(x, y - s * 0.55, 2, x, y - s * 0.35, rad);
      tg.addColorStop(0, hot + (0.34 * flick) + ')');
      tg.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = tg;
      c.beginPath(); c.arc(x, y - s * 0.4, rad, 0, 6.3); c.fill();
      if (im) {
        c.save();
        c.globalAlpha = 0.82 + flick * 0.18;
        var ds = s * (0.94 + flick * 0.08);
        c.drawImage(im, x - ds / 2, y - ds, ds, ds);
        c.restore();
      } else {
        c.fillStyle = 'rgba(255,170,70,' + (0.85 * flick) + ')';
        c.beginPath(); c.ellipse(x, y - 4, 3.2, 7 * flick, 0, 0, 6.3); c.fill();
      }
    }
  }
  function drawMergePreview(c, unit, slot) {
    var cl = cells[slot];
    var pw = Math.min(168, W * 0.32), ph = pw * 1.22;
    var x = cl.x + cl.w / 2 - pw / 2;
    var y = cl.y - ph - 28;
    if (y < 8) y = cl.y + cl.h + 8;
    if (x < 8) x = 8;
    if (x + pw > W - 8) x = W - 8 - pw;
    c.fillStyle = 'rgba(8,6,4,.78)';
    A.rr(c, x - 6, y - 6, pw + 12, ph + 28, 12); c.fill();
    drawPortrait(c, unit.id, x, y, pw, ph, Math.min(4, unit.rank + 1));
    c.fillStyle = '#f0e2c0';
    c.font = '700 13px "Pretendard Variable",system-ui';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('합성  ·  ' + RANK_N[unit.rank] + ' → ' + RANK_N[Math.min(4, unit.rank + 1)], x + pw / 2, y + ph + 14);
  }
  function drawReveal(c) {
    var k = reveal.life / reveal.max;
    var a = k > 0.75 ? (1 - k) / 0.25 : (k < 0.25 ? k / 0.25 : 1);
    var pw = Math.min(W * 0.62, 340), ph = Math.min(H * 0.46, 420);
    var x = (W - pw) / 2, y = H * 0.22;
    c.save();
    c.globalAlpha = a;
    c.fillStyle = 'rgba(6,4,3,.45)'; c.fillRect(0, 0, W, H);
    drawSummonMark(c, W / 2, y + ph * 0.5, pw * 0.38, (S ? S.time : 0) * 0.9, a);
    runeRing(c, W / 2, y + ph * 0.5, pw * 0.62, (S ? S.time : 0) * 0.8, 'rgba(230,201,138,.8)', 1);
    drawPortrait(c, reveal.id, x, y, pw, ph, reveal.rank);
    c.fillStyle = '#f0e2c0'; c.textAlign = 'center';
    c.font = '400 32px "Black Han Sans",system-ui';
    c.fillText(RANK_N[reveal.rank], W / 2, y - 16);
    c.restore();
  }
  function shotArt(kind) {
    if (kind === 'arrow') return ['proj_arrow', 135];
    if (kind === 'bolt') return ['proj_bolt', 135];
    if (kind === 'poison') return ['proj_poison_arrow', 135];
    if (kind === 'ballista') return ['proj_ballista', -135];
    if (kind === 'lance') return ['proj_lance', -45];
    if (kind === 'dagger') return ['proj_dagger', -135];
    if (kind === 'venom') return ['proj_venom', 0];
    if (kind === 'fire') return ['proj_fire', 135];
    if (kind === 'frost') return ['proj_ice', 135];
    if (kind === 'chain') return ['proj_lightning', 90];
    if (kind === 'curse') return ['proj_curse', 0];
    if (kind === 'smite') return ['proj_smite', 90];
    if (kind === 'bone') return ['proj_bone', 135];
    if (kind === 'wolf') return ['proj_wolf', 0];
    if (kind === 'gear') return ['proj_gear', 0];
    if (kind === 'bomb') return ['proj_bomb', -90];
    if (kind === 'cloud') return ['fx_poison', 0];
    return null;
  }
  function popFx(x, y, kind, life) {
    if (pops.length > 32) pops.shift();
    pops.push({ x: x, y: y, k: kind, life: life, max: life });
  }
  function popHit(x, y, kind) {
    var pk = 'hit', dur = 0.15;
    if (kind === 'slash') pk = 'slash';
    else if (kind === 'frost') { pk = 'ice'; dur = 0.28; }
    else if (kind === 'poison' || kind === 'venom' || kind === 'cloud') { pk = 'poison'; dur = 0.28; }
    else if (kind === 'bomb' || kind === 'fire') { pk = 'explode'; dur = 0.34; }
    popFx(x, y, pk, dur);
  }
  function stepPops(dt) {
    var i;
    for (i = pops.length - 1; i >= 0; i--) {
      pops[i].life -= dt;
      if (pops[i].life <= 0) pops.splice(i, 1);
    }
  }
  function drawSummonMark(c, x, y, r, rot, alpha) {
    var im = detail('fx_summon');
    if (!im || alpha <= 0) return;
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.globalAlpha = alpha;
    c.drawImage(im, -r, -r, r * 2, r * 2);
    c.restore();
  }
  function drawPops(c) {
    var i, p, im, name, k, sc;
    for (i = 0; i < pops.length; i++) {
      p = pops[i];
      k = p.life / p.max;
      if (p.k === 'summon') name = 'fx_summon';
      else if (p.k === 'slash') name = 'fx_slash';
      else if (p.k === 'hit') name = 'fx_hit';
      else if (p.k === 'ice') name = 'fx_ice';
      else if (p.k === 'poison') name = 'fx_poison';
      else name = 'fx_explode';
      im = detail(name);
      if (!im) continue;
      c.save();
      c.translate(p.x, p.y);
      if (p.k === 'slash' || p.k === 'hit') {
        sc = (p.k === 'slash' ? 34 : 26) * (0.72 + (1 - k) * 0.5);
        c.globalAlpha = Math.max(0, k);
        c.drawImage(im, -sc / 2, -sc / 2, sc, sc);
      } else if (p.k === 'summon') {
        c.rotate((S ? S.time : 0) * 1.6);
        sc = 52 * (0.82 + (1 - k) * 0.28);
        c.globalAlpha = Math.min(0.92, 0.35 + k);
        c.drawImage(im, -sc / 2, -sc / 2, sc, sc);
      } else {
        sc = (p.k === 'explode' ? 58 : 36) * (0.55 + (1 - k) * 0.7);
        c.globalAlpha = Math.min(1, k * 1.25);
        c.drawImage(im, -sc / 2, -sc / 2, sc, sc);
      }
      c.restore();
    }
  }
  function drawShots(c) {
    var i;
    for (i = 0; i < shots.length; i++) {
      var s = shots[i];
      if (s.kind === 'slash') continue;
      var spec = shotArt(s.kind);
      var sim = spec ? detail(spec[0]) : null;
      if (sim) {
        var ang = Math.atan2(s.vy, s.vx) - spec[1] * Math.PI / 180;
        var long = s.kind === 'arrow' || s.kind === 'bolt' || s.kind === 'poison' || s.kind === 'ballista' || s.kind === 'lance' || s.kind === 'dagger';
        var sz = long ? 28 : 18;
        c.save(); c.translate(s.x, s.y); c.rotate(ang);
        c.drawImage(sim, -sz / 2, -sz / 2, sz, sz);
        c.restore();
        continue;
      }
      var col = '#e6d3a1';
      if (s.kind === 'fire' || s.kind === 'bomb') col = '#e07a3a';
      else if (s.kind === 'frost') col = '#c5d0d8';
      else if (s.kind === 'poison' || s.kind === 'venom' || s.kind === 'cloud') col = '#6b8f4e';
      else if (s.kind === 'chain') col = '#f0e2c0';
      else if (s.kind === 'curse') col = '#a36a78';
      else if (s.kind === 'bone') col = '#e6e0d4';
      else if (s.kind === 'wolf' || s.kind === 'claw') col = '#c4a484';
      else if (s.kind === 'smite') col = '#f4efe4';
      c.strokeStyle = col; c.lineWidth = s.kind === 'ballista' || s.kind === 'bolt' ? 3 : 2;
      c.beginPath();
      c.moveTo(s.x - s.vx * 0.02, s.y - s.vy * 0.02);
      c.lineTo(s.x, s.y); c.stroke();
      c.fillStyle = col;
      c.beginPath(); c.arc(s.x, s.y, s.kind === 'bomb' || s.kind === 'fire' ? 4 : 2.2, 0, 6.3); c.fill();
    }
  }
  function drawTracers(c) {
    var i, t, k;
    if (!tracers.length) return;
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (i = 0; i < tracers.length; i++) {
      t = tracers[i]; k = Math.max(0, t.life / t.max);
      c.globalAlpha = k * 0.7;
      c.strokeStyle = t.c; c.lineWidth = 0.8 + k * 2.2;
      c.beginPath(); c.moveTo(t.x1, t.y1);
      c.lineTo(t.x1 + (t.x2 - t.x1) * (1 - k * 0.55), t.y1 + (t.y2 - t.y1) * (1 - k * 0.55));
      c.stroke();
    }
    c.restore();
  }
  function drawBolts(c) {
    var i, n, s, b, k, x0, y0, x1, y1, seg, jx, jy, r;
    if (!boltFx.length) return;
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.lineJoin = 'round';
    for (i = 0; i < boltFx.length; i++) {
      b = boltFx[i]; k = b.t / b.life;
      y0 = field ? field.y - 6 : 0;
      for (s = 0; s < 3; s++) {
        c.globalAlpha = Math.max(0, 1 - k) * (s === 0 ? 0.95 : 0.45);
        c.strokeStyle = s === 0 ? '#fdfbff' : '#bcd0ff';
        c.lineWidth = s === 0 ? 3.2 : 1.5;
        c.beginPath();
        seg = 6; x1 = b.x + (s - 1) * 4; y1 = y0;
        c.moveTo(x1, y1);
        for (n = 1; n <= seg; n++) {
          jx = b.x + Math.sin(b.seed + s * 2 + n * 1.7) * 16 * (1 - n / seg) + (s - 1) * 3;
          jy = y0 + (b.y - y0) * n / seg;
          c.lineTo(jx, jy);
        }
        c.stroke();
      }
      /* 바닥 충격퍼짐 */
      r = b.r * (0.3 + k * 1.05);
      c.globalAlpha = Math.max(0, 0.55 * (1 - k));
      c.strokeStyle = '#e6ecff'; c.lineWidth = 3 * (1 - k) + 1;
      c.beginPath(); c.ellipse(b.x, b.y, r, r * 0.4, 0, 0, 6.2832); c.stroke();
      c.globalAlpha = Math.max(0, 0.16 * (1 - k));
      c.fillStyle = '#aec4ff'; c.beginPath(); c.ellipse(b.x, b.y, r, r * 0.4, 0, 0, 6.2832); c.fill();
    }
    c.restore();
  }
  function drawWardDome(c) {
    if (wardT <= 0 || !gate) return;
    var k = Math.min(1, wardT / 1.1), r = Math.max(34, laneW * 1.9), t = S ? S.time : 0;
    c.save(); c.globalCompositeOperation = 'lighter';
    var g = c.createRadialGradient(gate.x, gate.y - r * 0.2, r * 0.15, gate.x, gate.y - r * 0.2, r);
    g.addColorStop(0, 'rgba(150,210,255,' + 0.012 * k + ')');
    g.addColorStop(0.72, 'rgba(120,190,255,' + 0.085 * k + ')');
    g.addColorStop(1, 'rgba(180,225,255,' + 0.26 * k + ')');
    c.fillStyle = g;
    c.beginPath(); c.arc(gate.x, gate.y - r * 0.2, r, Math.PI, 0); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(200,232,255,' + (0.5 + Math.sin(t * 7) * 0.12) * k + ')';
    c.lineWidth = 2; c.beginPath(); c.arc(gate.x, gate.y - r * 0.2, r, Math.PI, 0); c.stroke();
    c.strokeStyle = 'rgba(150,200,255,' + 0.28 * k + ')';
    c.lineWidth = 1; c.beginPath(); c.arc(gate.x, gate.y - r * 0.2, r * 0.82, Math.PI, 0); c.stroke();
    c.restore();
    c.save();
    c.fillStyle = 'rgba(10,20,34,.72)';
    A.rr(c, gate.x - 30, gate.y - r - 20, 60, 16, 8); c.fill();
    c.fillStyle = '#cfe6ff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '700 11px "Pretendard Variable",system-ui';
    c.fillText('방벽 ' + Math.ceil(wardT), gate.x, gate.y - r - 12);
    c.restore();
  }
  function drawAim(c) {
    if (aim !== 'bolt' || !field) return;
    var p = bestBoltPoint(), r = 120 * mapScale, t = S ? S.time : 0;
    c.save();
    c.globalAlpha = 0.5 + Math.sin(t * 7) * 0.2;
    c.strokeStyle = '#cfdcff'; c.lineWidth = 2;
    c.beginPath(); c.arc(p.x, p.y, r, 0, 6.2832); c.stroke();
    c.setLineDash([5, 7]); c.globalAlpha *= 0.8;
    c.beginPath(); c.arc(p.x, p.y, r * 0.62, 0, 6.2832); c.stroke();
    c.setLineDash([]);
    c.globalAlpha = 0.9;
    c.beginPath(); c.moveTo(p.x - 8, p.y); c.lineTo(p.x + 8, p.y); c.moveTo(p.x, p.y - 8); c.lineTo(p.x, p.y + 8); c.stroke();
    c.restore();
    var msg = '낙뢰 지점을 탭하세요', w = 190;
    c.save();
    c.fillStyle = 'rgba(10,16,30,.82)';
    A.rr(c, W / 2 - w / 2, field.y + 62, w, 28, 14); c.fill();
    c.strokeStyle = 'rgba(190,215,255,.7)'; c.lineWidth = 1; c.stroke();
    c.fillStyle = '#dbe4ff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '700 13px "Pretendard Variable",system-ui';
    c.fillText(msg, W / 2, field.y + 76);
    c.restore();
  }
  function drawWaveInfo(c) {
    if (!field || !isPlay()) return;
    var left = Math.max(0, (queue.length - qi) + foes.length), t = S ? S.time : 0;
    var txt = cleared && clearT > 0 ? '다음 웨이브 ' + Math.max(1, Math.ceil(clearT)) : '남은 마물 ' + left;
    c.save();
    c.font = '700 11px "Pretendard Variable",system-ui';
    c.textAlign = 'right'; c.textBaseline = 'top';
    var w = c.measureText(txt).width + 14;
    c.fillStyle = 'rgba(8,6,4,.58)';
    A.rr(c, field.x + field.w - 6 - w, field.y + 4, w, 16, 8); c.fill();
    c.fillStyle = cleared ? '#e8d6a8' : 'rgba(240,226,192,.82)';
    c.fillText(txt, field.x + field.w - 13, field.y + 7);
    if (seal && seal.t > 0) {
      c.textAlign = 'left';
      c.fillStyle = 'rgba(224,122,58,' + (0.5 + Math.sin(t * 12) * 0.3) + ')';
      c.fillText('봉인 마법!', field.x + 8, field.y + field.h - 26);
    }
    c.restore();
  }
  function drawCombo(c) {
    if (combo < 2 || !field) return;
    var dur = 2.6 + mod.comboT + Math.min(1.4, combo * 0.02), k = Math.max(0, comboT / dur);
    var col = combo >= 20 ? '#ff8a4c' : combo >= 10 ? '#ffd166' : '#f0e2c0';
    var sc = 1 + Math.min(0.45, combo * 0.018) + (k > 0.85 ? (k - 0.85) * 2.2 : 0);
    var x = W / 2, y = field.y + 26;
    c.save();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.globalAlpha = 0.55 + k * 0.45;
    c.font = '800 ' + Math.round(13 * sc) + 'px "Chakra Petch",system-ui';
    c.lineWidth = 3; c.strokeStyle = 'rgba(6,4,3,.8)';
    c.strokeText(combo + ' 연격', x, y);
    c.fillStyle = col; c.fillText(combo > 99 ? '99+ 연격' : combo + ' 연격', x, y);
    c.globalAlpha = 0.5;
    c.fillStyle = 'rgba(8,6,4,.6)'; c.fillRect(x - 26, y + 11, 52, 3);
    c.fillStyle = col; c.fillRect(x - 26, y + 11, 52 * k, 3);
    c.restore();
  }
  function drawSkillRow(c) {
    var i, b, ic;
    if (land) return;
    for (i = 0; i < skillRects.length; i++) {
      b = skillRects[i];
      var sk = SKILLS[b.id], on = skillReady(b.id), act = (aim === b.id) || (b.id === 'ward' && wardT > 0);
      var rad = Math.min(11, b.h * 0.28);
      c.fillStyle = on ? '#c6a15a' : 'rgba(34,28,22,.92)';
      A.rr(c, b.x, b.y, b.w, b.h, rad); c.fill();
      c.strokeStyle = act ? '#dbe4ff' : on ? 'rgba(255,240,210,.55)' : 'rgba(240,226,192,.32)';
      c.lineWidth = act ? 2.6 : 1.4; c.stroke();
      /* 아이콘 */
      ic = detail('icon_' + (b.id === 'bolt' ? 'bolt' : 'ward'));
      var isz = Math.min(b.h - 8, 30), ix = b.x + 5, iy = b.y + (b.h - isz) / 2;
      if (ic) {
        c.save();
        c.beginPath(); c.arc(ix + isz / 2, iy + isz / 2, isz / 2, 0, 6.2832); c.clip();
        c.globalAlpha = on ? 1 : 0.72;
        c.drawImage(ic, ix, iy, isz, isz);
        c.restore();
      }
      c.globalAlpha = on ? 1 : 0.72; /* c8 */
      var tx = ix + isz + 6;
      c.fillStyle = on ? '#1a1206' : 'rgba(240,226,192,.72)';
      c.textAlign = 'left'; c.textBaseline = 'middle';
      var fs = Math.max(10, Math.min(14, Math.floor(b.h * 0.34)));
      c.font = '800 ' + fs + 'px "Pretendard Variable",system-ui';
      c.fillText(sk.name, tx, b.y + b.h * (land ? 0.36 : 0.34));
      c.font = '700 ' + Math.max(9, fs - 2) + 'px "Chakra Petch",system-ui';
      c.fillStyle = on ? 'rgba(26,18,6,.8)' : 'rgba(159,214,255,.85)';
      c.fillText('기운 ' + sk.cost, tx, b.y + b.h * (land ? 0.7 : 0.69));
      c.globalAlpha = 1;
      if (act && b.id === 'ward') {
        c.fillStyle = '#dbe4ff'; c.textAlign = 'right';
        c.font = '800 11px "Chakra Petch",system-ui';
        c.fillText(Math.ceil(wardT) + '초', b.x + b.w - 7, b.y + b.h * 0.5);
      }
    }
    if (enBar && !land && skillRects.length >= 2) {
      /* 두 버튼 사이의 기운 게이지 */
      var a0 = skillRects[0], a1 = skillRects[1];
      var gx2 = a0.x + a0.w + 4, gw2 = a1.x - gx2 - 4;
      if (gw2 < 24) return;
      var kk = energy / EN_MAX;
      c.save();
      c.fillStyle = 'rgba(28,22,16,.92)';
      A.rr(c, gx2, enBar.y, gw2, enBar.h, 9); c.fill();
      c.strokeStyle = 'rgba(159,214,255,.4)'; c.lineWidth = 1; c.stroke();
      c.save();
      A.rr(c, gx2 + 2, enBar.y + enBar.h * 0.62, gw2 - 4, enBar.h * 0.26, 4); c.clip();
      c.fillStyle = 'rgba(159,214,255,.16)'; c.fillRect(gx2, enBar.y, gw2, enBar.h);
      c.fillStyle = kk >= 0.5 ? '#9fd6ff' : '#6f9ec4';
      c.fillRect(gx2 + 2, enBar.y + enBar.h * 0.62, (gw2 - 4) * kk, enBar.h * 0.26);
      c.restore();
      c.fillStyle = '#e6f2ff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '800 ' + Math.max(9, Math.min(13, Math.floor(enBar.h * 0.33))) + 'px "Chakra Petch",system-ui';
      c.fillText('기운 ' + Math.floor(energy) + '/' + EN_MAX, gx2 + gw2 / 2, enBar.y + enBar.h * 0.34);
      c.restore();
    }
  }
  function drawUi(c) {
    if (!isPlay() && document.body.getAttribute('data-state') !== 'paused') return;
    drawWaveInfo(c);
    drawCombo(c);
    var info = classInfo();
    var bits = [], k;
    for (k in info.cnt) if (info.cnt[k]) bits.push(CLSN[k] + ' ' + info.cnt[k] + synMark(info.cnt[k]));
    var u = sel >= 0 ? board[sel] : null;
    var line = '';
    if (u) {
      var h = HERO[u.id];
      line = h.name + ' · ' + RANK_N[u.rank];
    }
    if (bits.length) line = (line ? line + '   ' : '') + bits.join('  ');
    var both = line;
    if (!land) {
      var wts = weights(), tot = 0, n, odds = '', shortN = ['일', '희', '영', '전', '신'];
      for (n = 0; n < 5; n++) tot += wts[n];
      for (n = 0; n < 5; n++) odds += (n ? ' ' : '') + shortN[n] + (wts[n] / tot * 100).toFixed(n === 4 ? 1 : 0);
      if (odds) both = both ? both + '  ·  ' + odds : odds;
    }
    if (both) {
      c.textAlign = 'center'; c.textBaseline = 'bottom';
      var fs = land ? 12 : Math.max(9, Math.min(11, px(10)));
      c.font = (land ? '700 ' : '600 ') + fs + 'px "Pretendard Variable",system-ui';
      if (!land) {
        while (fs > 8 && c.measureText(both).width > W - 12) {
          fs--;
          c.font = '600 ' + fs + 'px "Pretendard Variable",system-ui';
        }
      }
      c.fillStyle = 'rgba(240,226,192,.82)';
      c.fillText(both, W / 2, uiLineY || (H - 8));
    }
    if (land) { drawSkillRow(c); return; }
    var i;
    for (i = 0; i < btnRects.length; i++) drawBtn(c, btnRects[i]);
    drawSkillRow(c);
  }
  function synMark(n) { return n >= 7 ? '★' : n >= 5 ? '◆' : n >= 3 ? '·' : ''; }
  function drawBtn(c, b) {
    var on = b.id === 'speed' ? speed > 1 : (b.sp && b.sp === speed);
    c.fillStyle = on || b.id === 'summon' ? 'rgba(198,161,90,.92)' : 'rgba(28,22,16,.88)';
    A.rr(c, b.x, b.y, b.w, b.h, 10); c.fill();
    c.strokeStyle = 'rgba(240,226,192,.45)'; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = on || b.id === 'summon' ? '#1a1206' : '#f0e2c0';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    var fs = Math.max(11, Math.min(15, Math.floor(Math.min(b.h * 0.38, b.w / 7))));
    c.font = '800 ' + fs + 'px "Pretendard Variable",system-ui';
    var label = '소환', sub = '';
    if (b.id === 'summon') { label = '소환'; sub = summons <= 0 ? '무료' : String(summonCost()); }
    else if (b.id === 'sell') label = '판매';
    else if (b.id === 'dice') { label = '주사위'; sub = String(diceCost()); }
    else if (b.id === 'speed') label = '×' + speed;
    else if (b.sp) label = '×' + b.sp;
    var ic = (b.id !== 'speed' && b.w >= 118) ? detail('icon_' + b.id) : null;
    if (sub) {
      c.fillText(label, b.x + b.w / 2, b.y + b.h * 0.36);
      c.font = '700 ' + Math.max(10, fs - 1) + 'px "Chakra Petch",system-ui';
      c.fillText(sub, b.x + b.w / 2, b.y + b.h * 0.74);
    } else c.fillText(label, b.x + b.w / 2 + (ic ? 8 : 0), b.y + b.h / 2);
    if (ic) {
      var isz = Math.min(b.h - 8, 18);
      c.drawImage(ic, b.x + 8, b.y + (b.h - isz) / 2, isz, isz);
    }
    /* 다음 소환 미리보기 */
    if (b.id === 'summon' && peekId && ART[peekId]) {
      var im2 = ART[peekId], ps = Math.min(b.h - 12, 30);
      var px0 = b.x + b.w - ps - 6, py0 = b.y + (b.h - ps) / 2;
      c.save();
      c.fillStyle = 'rgba(60,44,24,.95)';
      c.beginPath(); c.arc(px0 + ps / 2, py0 + ps / 2, ps / 2 + 1.5, 0, 6.2832); c.fill();
      c.beginPath(); c.arc(px0 + ps / 2, py0 + ps / 2, ps / 2, 0, 6.2832); c.clip();
      var cr = coverCrop(im2.width, im2.height, ps, ps, 0.5, 0.28, 0.8);
      c.globalAlpha = 1;
      c.drawImage(im2, cr.sx, cr.sy, cr.sw, cr.sh, px0, py0, ps, ps);
      c.restore();
      c.strokeStyle = 'rgba(26,18,6,.85)'; c.lineWidth = 1.6;
      c.beginPath(); c.arc(px0 + ps / 2, py0 + ps / 2, ps / 2, 0, 6.2832); c.stroke();
      c.strokeStyle = 'rgba(255,240,200,.85)'; c.lineWidth = 1.2;
      c.beginPath(); c.arc(px0 + ps / 2, py0 + ps / 2, ps / 2 - 1.4, -2.2, 0.5); c.stroke();
    }
  }
  function drawCards(c) {
    var t = S ? S.time : 0, i, y, ch, rc, rar;
    c.save();
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    c.fillStyle = 'rgba(6,5,4,.94)'; c.fillRect(0, 0, W, H);
    var cardIc = detail('icon_card');
    c.fillStyle = '#f2e2b6'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '400 30px "Black Han Sans",system-ui';
    if (cardIc) c.drawImage(cardIc, W / 2 - 88, (land ? 74 : 116) - 13, 26, 26);
    c.fillText('운명의 카드', W / 2 + (cardIc ? 12 : 0), land ? 74 : 116);
    c.font = '600 13px "Pretendard Variable",system-ui';
    c.fillStyle = 'rgba(240,226,192,.7)';
    c.fillText('한 장을 고르세요 · ' + choices.length + '지선다', W / 2, land ? 100 : 152);
    for (i = 0; i < choices.length; i++) {
      y = cardY(i); ch = land ? 92 : 108;
      rar = choices[i].rar || 1; rc = RAR_C[rar - 1];
      var pulse = 0.5 + Math.sin(t * 2.4 + i * 1.3) * 0.5;
      c.fillStyle = 'rgba(22,17,12,.97)';
      A.rr(c, 28, y, W - 56, ch, 12); c.fill();
      /* 등급 빛깔 띠 */
      var gg = c.createLinearGradient(28, y, 28 + (W - 56), y);
      gg.addColorStop(0, A.hexA(rc, 0.04));
      gg.addColorStop(0.55, A.hexA(rc, 0.18 + pulse * 0.06));
      gg.addColorStop(1, A.hexA(rc, 0.03));
      c.fillStyle = gg; A.rr(c, 28, y, W - 56, ch, 12); c.fill();
      c.strokeStyle = rc; c.lineWidth = 2; A.rr(c, 28, y, W - 56, ch, 12); c.stroke();
      c.fillStyle = rc; A.rr(c, 28, y, 5, ch, 3); c.fill();
      /* 번호 배지 */
      c.fillStyle = 'rgba(240,226,192,.12)';
      c.beginPath(); c.arc(62, y + ch / 2, 17, 0, 6.2832); c.fill();
      c.strokeStyle = A.hexA(rc, 0.8); c.lineWidth = 1.5; c.stroke();
      c.fillStyle = '#f4e9cc'; c.font = '800 18px "Chakra Petch",system-ui';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(String(i + 1), 62, y + ch / 2 + 1);
      /* 이름·설명 */
      c.fillStyle = '#fff6e4'; c.font = '800 20px "Pretendard Variable",system-ui';
      c.textAlign = 'left';
      c.fillText(choices[i].name, 92, y + (land ? 34 : 40));
      c.fillStyle = 'rgba(248,238,214,.92)'; c.font = '600 14px "Pretendard Variable",system-ui';
      c.fillText(choices[i].desc, 92, y + (land ? 62 : 74));
      /* 등급 라벨 */
      c.textAlign = 'right'; c.font = '700 12px "Pretendard Variable",system-ui';
      c.fillStyle = A.hexA(rc, 0.92);
      c.fillText(RAR_N[rar - 1], W - 40, y + (land ? 26 : 30));
    }
    c.textAlign = 'center'; c.textBaseline = 'bottom';
    c.font = '600 11px "Pretendard Variable",system-ui';
    c.fillStyle = 'rgba(240,226,192,.42)';
    c.fillText('웨이브 5마다 · 보스 처치 후에도 나옵니다', W / 2, H - 10);
    c.restore();
  }
  function cardY(i) { return land ? 132 + i * 112 : 200 + i * 128; }
  function cardAt(y) {
    var i;
    for (i = 0; i < choices.length; i++) {
      var cy = cardY(i), h = land ? 92 : 108;
      if (y >= cy && y <= cy + h) return i;
    }
    return -1;
  }
  function drawMyth(c) {
    c.fillStyle = 'rgba(6,4,3,.78)'; c.fillRect(0, 0, W, H);
    var t = Math.max(0, 1.7 - hold);
    var u = board[mythSlot];
    var pw = land ? Math.min(W * 0.34, 300) : Math.min(W * 0.74, 400);
    var ph = land ? Math.min(H * 0.62, 420) : Math.min(H * 0.5, 500);
    var x = (W - pw) / 2, y = land ? H * 0.12 : H * 0.16;
    drawSummonMark(c, W / 2, y + ph * 0.5, pw * 0.42, t * 1.2, 0.85);
    runeRing(c, W / 2, y + ph * 0.5, pw * 0.62, t * 1.4, 'rgba(224,154,88,.85)', 1);
    runeRing(c, W / 2, y + ph * 0.5, pw * 0.78, -t * 0.9, 'rgba(198,161,90,.55)', 0.8);
    var g = c.createLinearGradient(W / 2, 0, W / 2, H);
    g.addColorStop(0, 'rgba(240,210,150,0)');
    g.addColorStop(0.45, 'rgba(180,60,36,.16)');
    g.addColorStop(1, 'rgba(240,210,150,0)');
    c.fillStyle = g; c.fillRect(W / 2 - 36, 0, 72, H);
    if (u) drawPortrait(c, u.id, x, y, pw, ph * (1 + Math.sin(t * 5) * 0.01), 4);
    c.fillStyle = '#f0e2c0'; c.textAlign = 'center';
    c.font = '400 40px "Black Han Sans",system-ui';
    c.fillText('신화', W / 2, land ? 104 : y - 8);
    if (u) {
      c.font = '700 18px "Pretendard Variable",system-ui';
      c.fillText(HERO[u.id].name, W / 2, y + ph + 28);
    }
  }
  function drawBossIn(c) {
    var t = Math.max(0, 1.6 - hold);
    var k = Math.min(1, t / 1.6);
    var im = ART['boss' + bossIx];
    c.fillStyle = '#070403'; c.fillRect(0, 0, W, H);
    var z = 1.02 + k * 0.06;
    if (im && im.width) {
      c.save();
      c.translate(W / 2, H * 0.46); c.scale(z, z);
      var cr = coverFill(im.width, im.height, W, H, 0.5, 0.42);
      c.drawImage(im, cr.sx, cr.sy, cr.sw, cr.sh, -W / 2, -H * 0.46, W, H);
      c.restore();
    } else {
      A.draw(c, foeSpr['b' + bossIx] || foeSpr.b0, W / 2, H * 0.46, 2.2);
    }
    var vg = c.createRadialGradient(W / 2, H * 0.42, H * 0.18, W / 2, H * 0.46, H * 0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,.72)');
    c.fillStyle = vg; c.fillRect(0, 0, W, H);
    var cw = Math.min(W - 40, 440), ch = 74;
    var cx = (W - cw) / 2, cy = land ? H - 110 : H * 0.74;
    c.globalAlpha = Math.min(1, k * 2.4);
    c.fillStyle = 'rgba(12,8,6,.9)';
    A.rr(c, cx, cy, cw, ch, 12); c.fill();
    c.strokeStyle = '#c6a15a'; c.lineWidth = 2; c.stroke();
    c.fillStyle = 'rgba(198,161,90,.85)';
    c.font = '700 12px "Pretendard Variable",system-ui';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('보스가 성문 앞에 섰습니다', W / 2, cy + 22);
    c.fillStyle = '#f0e2c0';
    c.font = '400 32px "Black Han Sans",system-ui';
    c.fillText(bossName || '보스', W / 2, cy + 50);
    c.globalAlpha = 1;
  }
  function drawDice(c) {
    c.fillStyle = 'rgba(8,6,4,.55)'; c.fillRect(0, 0, W, H);
    var names = ['재앙', '공허', '금화', '소환', '승급', '대박'];
    var desc = ['성문 -2', '골드 +12', '골드 +55', '무료 소환', '등급 +1', '대박'];
    c.fillStyle = '#1a120c';
    A.rr(c, W / 2 - 120, H * 0.38, 240, 150, 16); c.fill();
    c.strokeStyle = diceFace === 0 ? '#a33b32' : '#c6a15a'; c.lineWidth = 3; c.stroke();
    var diceIc = detail('icon_dice');
    if (diceIc) c.drawImage(diceIc, W / 2 - 108, H * 0.38 + 10, 18, 18);
    c.fillStyle = '#f0e2c0'; c.textAlign = 'center';
    c.font = '400 28px "Black Han Sans",system-ui';
    c.fillText('운명의 주사위', W / 2, H * 0.38 + 40);
    c.font = '800 26px "Pretendard Variable",system-ui';
    c.fillStyle = diceFace === 0 ? '#e07a6a' : '#e6d3a1';
    c.fillText(names[diceFace] || '', W / 2, H * 0.38 + 86);
    c.font = '600 15px "Pretendard Variable",system-ui';
    c.fillStyle = 'rgba(240,226,192,.8)';
    c.fillText(desc[diceFace] || '', W / 2, H * 0.38 + 118);
  }
  function drawTut(c) {
    var msg = tutStep === 0 ? '첫 소환은 무료예요 — 소환을 누르세요'
      : tutStep === 1 ? '한 번 더 소환해 보세요'
      : tutStep === 2 ? '같은 영웅 두 명을 겹치면 합성'
      : tutStep === 3 ? '기운이 차면 낙뢰를 써 보세요'
      : tutStep === 4 ? '카드가 나오면 한 장을 고르세요' : '';
    if (!msg) return;
    var y = land ? px(70) : (uiLineY ? uiLineY - px(46) : 96);
    c.font = '700 16px "Pretendard Variable",system-ui';
    var w = Math.min(W - 24, c.measureText(msg).width + 36);
    c.fillStyle = 'rgba(12,8,6,.78)';
    A.rr(c, (W - w) / 2, y, w, 36, 18); c.fill();
    c.strokeStyle = 'rgba(198,161,90,.8)'; c.stroke();
    c.fillStyle = '#f0e2c0'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(msg, W / 2, y + 18);
    /* 가리켜 주기 */
    var tg = null;
    if (tutStep <= 1) { for (var i = 0; i < btnRects.length; i++) if (btnRects[i].id === 'summon') tg = btnRects[i]; }
    else if (tutStep === 3) { for (var j = 0; j < skillRects.length; j++) if (skillRects[j].id === 'bolt') tg = skillRects[j]; }
    if (tg) {
      var k = 0.55 + Math.sin((S ? S.time : 0) * 6) * 0.35;
      c.save();
      c.strokeStyle = 'rgba(240,226,192,' + k + ')'; c.lineWidth = 3;
      A.rr(c, tg.x - 4, tg.y - 4, tg.w + 8, tg.h + 8, 14); c.stroke();
      c.restore();
    }
  }

  function drawTitleStill(c) {
    var t = S ? S.time : 0;
    drawTitleBg(c, t, 1.05 + (t % 30) * 0.002);
    var vg = c.createRadialGradient(W / 2, H * 0.45, H * 0.15, W / 2, H * 0.5, H * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,.15)');
    vg.addColorStop(1, 'rgba(0,0,0,.55)');
    c.fillStyle = vg; c.fillRect(0, 0, W, H);
    drawEmbers(c);
    drawSummonMark(c, W / 2, H * 0.58, Math.min(W, H) * 0.13, t * 0.12, 0.8);
    runeRing(c, W / 2, H * 0.58, Math.min(W, H) * 0.16, t * 0.12, 'rgba(198,161,90,.35)', 0.7);
  }
  function drawIntro(c) {
    var t = introT;
    var full = introLen > 3;
    var zoom = 1.02 + Math.min(0.12, t * 0.012);
    drawTitleBg(c, t, zoom);
    var dim = c.createLinearGradient(0, 0, 0, H);
    dim.addColorStop(0, 'rgba(0,0,0,.25)');
    dim.addColorStop(0.5, 'rgba(0,0,0,.15)');
    dim.addColorStop(1, 'rgba(0,0,0,.45)');
    c.fillStyle = dim; c.fillRect(0, 0, W, H);
    drawEmbers(c);
    var p1 = full ? Math.min(1, t / 1.7) : 1;
    drawSummonMark(c, W / 2, H * 0.5, 70, t * 0.35, 0.35 + p1 * 0.55);
    runeRing(c, W / 2, H * 0.5, 78, t * 0.4, 'rgba(198,161,90,' + (0.25 + p1 * 0.7) + ')', p1);
    if (!full || t > 1.5) {
      var a = full ? Math.min(1, (t - 1.5) / 1.4) : 0.8;
      runeRing(c, W / 2, H * 0.5, 120, -t * 0.25, 'rgba(224,122,58,' + a + ')', a);
      var g = c.createRadialGradient(W / 2, H * 0.5, 10, W / 2, H * 0.5, 160);
      g.addColorStop(0, 'rgba(255,150,50,' + (0.16 * a) + ')');
      g.addColorStop(1, 'rgba(255,150,50,0)');
      c.fillStyle = g; c.beginPath(); c.arc(W / 2, H * 0.5, 160, 0, 6.3); c.fill();
    }
    if (full && t > 3.1) {
      var ids = ['swordsman', 'longbow', 'flame', 'shadow'];
      var ranks = [2, 1, 3, 2];
      var k, cw = Math.min(132, W * 0.2), ch = cw * 1.28;
      for (k = 0; k < 4; k++) {
        var at = Math.min(1, Math.max(0, (t - 3.1 - k * 0.35) / 0.45));
        if (at <= 0) continue;
        var hx = W * (0.04 + k * 0.24);
        if (hx + cw > W - 6) hx = W - 6 - cw;
        c.globalAlpha = at;
        drawPortrait(c, ids[k], hx, H * 0.52 + (1 - at) * 28, cw, ch, ranks[k]);
        c.globalAlpha = 1;
      }
    }
    if (full && t > 5.3) {
      var kinds = ['n', 'f', 'a', 'y', 's'];
      var m;
      for (m = 0; m < 5; m++) {
        var mt = (t - 5.3) * 70 + m * 18;
        var yy = H * 0.9 - (mt % 80);
        var specd = 36 + (m % 3) * 4;
        var tok = foeToken(kinds[m], specd, kinds[m] === 'a');
        var pad = tok.pad || 0;
        c.globalAlpha = 0.9;
        c.drawImage(tok, W * (0.12 + m * 0.16) - specd / 2 - pad, yy - specd / 2 - pad, specd + pad * 2, specd + pad * 2);
        c.globalAlpha = 1;
      }
    }
    var showTitle = !full || t > 7.05;
    if (showTitle) {
      var tt = full ? Math.min(1, (t - 7.05) / 0.8) : Math.min(1, t / 0.6);
      c.save(); c.translate(W / 2, H * 0.2); c.scale(0.92 + tt * 0.08, 0.92 + tt * 0.08);
      c.globalAlpha = tt;
      c.font = '400 ' + Math.min(54, W * 0.1) + 'px "Black Han Sans",system-ui';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = '#1a1008'; c.fillText('운명의 소환진', 2, 3);
      var lg = c.createLinearGradient(0, -30, 0, 30);
      lg.addColorStop(0, '#f4ead4'); lg.addColorStop(0.45, '#e6d3a1'); lg.addColorStop(0.55, '#8a6230'); lg.addColorStop(1, '#f0e2c0');
      c.fillStyle = lg; c.fillText('운명의 소환진', 0, 0);
      c.restore();
      c.globalAlpha = tt; c.fillStyle = 'rgba(240,226,192,.9)';
      c.font = '600 14px "Pretendard Variable",system-ui'; c.textAlign = 'center';
      c.fillText('뽑고, 합치고, 성문을 지켜라', W / 2, H * 0.2 + 46);
      c.globalAlpha = 1;
    }
    var pulse = 0.45 + Math.sin(t * 3) * 0.25;
    c.fillStyle = 'rgba(240,226,192,' + pulse + ')';
    c.font = '600 13px "Pretendard Variable",system-ui'; c.textAlign = 'center';
    c.fillText('탭하거나 아무 키나  ·  건너뛰기', W / 2, H - 22);
    if (!introDrum) introDrum = 0;
  }
  var introDrum = 0;
  function idle(dt) {
    fx.update(dt); ensureSfx();
    if (!introDone) {
      introT += dt;
      introDrum -= dt;
      if (introDrum <= 0) {
        introDrum = introLen > 3 ? 0.85 : 1.4;
        A.sfx('drum');
        if (introLen > 3 && Math.random() < 0.65) A.sfx('choir');
      }
      if (introT >= introLen) endIntro();
    } else { stepDust(dt); stepEmbers(dt); }
  }
  function endIntro() {
    if (introDone) return;
    introDone = true;
    document.body.classList.remove('sum-intro');
    var b = document.getElementById('sumBlock');
    if (b && b.parentNode) b.parentNode.removeChild(b);
    if (!navigator.webdriver) A.set('neowa_summon_seen', '1');
  }

  function act(name) {
    if (name === 'summon') doSummon();
    else if (name === 'sell') doSell();
    else if (name === 'dice') doDice();
    else if (name === 'bolt' || name === 'ward') useSkill(name);
    else if (name === 'sp1') speed = 1;
    else if (name === 'sp2') speed = 2;
    else if (name === 'sp3') speed = 3;
    else if (name === 'speed') speed = speed >= 3 ? 1 : speed + 1;
    hud(); refreshPanel();
  }
  function hitBtn(x, y) {
    var i;
    for (i = 0; i < btnRects.length; i++) {
      var b = btnRects[i];
      if (x >= b.x && y >= b.y && x <= b.x + b.w && y <= b.y + b.h) return b;
    }
    return null;
  }
  function hitSkill(x, y) {
    var i, b;
    for (i = 0; i < skillRects.length; i++) {
      b = skillRects[i];
      if (x >= b.x && y >= b.y && x <= b.x + b.w && y <= b.y + b.h) return b;
    }
    return null;
  }

  var lastHud = '';
  function hud() {
    var g = Math.floor(gold), lv = Math.max(0, Math.ceil(life));
    var key = Math.floor(score) + '|' + wave + '|' + lv + '|' + g + '|' + speed + '|' + Math.floor(energy) + '|' + (aim || '');
    if (key === lastHud) return;
    lastHud = key;
    var a = document.getElementById('hA'), b = document.getElementById('hB'), cc = document.getElementById('hC'), m = document.getElementById('hMult');
    if (a) a.textContent = A.fmt(Math.floor(score));
    if (b) b.textContent = String(wave);
    if (cc) { cc.textContent = String(lv); cc.style.color = lv <= 3 ? '#ff4d6d' : ''; }
    if (m) m.innerHTML = '<img src="art/details/icon_gold.webp" alt="" width="16" height="16" style="vertical-align:-3px;margin-right:3px">금 ' + A.fmt(g);
    refreshPanel();
  }
  function refreshPanel() {
    var b = document.getElementById('pSummon');
    if (b) b.innerHTML = '소환 <span class="cnt">' + (summons <= 0 ? '무료' : summonCost()) + '</span>';
    var d = document.getElementById('pDice');
    if (d) d.innerHTML = '주사위 <span class="cnt">' + diceCost() + '</span>';
    var i, sk, on, el;
    for (i = 0; i < 2; i++) {
      sk = i ? 'ward' : 'bolt';
      el = document.getElementById('pSk' + sk);
      if (!el) continue;
      on = energy >= SKILLS[sk].cost;
      el.className = 'gp-btn' + (on ? ' main' : '') + (aim === sk ? ' on' : '');
      el.innerHTML = (sk === 'bolt' ? '낙뢰' : '방벽') + ' <span class="cnt">' + Math.floor(energy) + '/' + SKILLS[sk].cost + '</span>';
    }
    var e2 = document.getElementById('pEnergy');
    if (e2) e2.textContent = '기운 ' + Math.floor(energy) + '/' + EN_MAX;
    for (i = 1; i <= 3; i++) {
      var s = document.getElementById('pSp' + i);
      if (s) s.className = 'gp-btn' + (speed === i ? ' main' : '');
    }
  }
  function buildPanel(sh) {
    if (!sh.panelSlot) return;
    if (!sh.land) { sh.panelSlot.innerHTML = ''; panelBuilt = false; return; }
    if (panelBuilt) { refreshPanel(); return; }
    sh.panelSlot.innerHTML =
      '<button type="button" class="gp-btn main" id="pSummon" data-sum="summon">소환</button>' +
      '<div style="display:flex;gap:6px">' +
      '<button type="button" class="gp-btn" data-sum="sell" style="flex:1">판매</button>' +
      '<button type="button" class="gp-btn" id="pDice" data-sum="dice" style="flex:1">주사위</button></div>' +
      '<div style="display:flex;gap:6px">' +
      '<button type="button" class="gp-btn" id="pSkbolt" data-sum="bolt" style="flex:1">낙뢰</button>' +
      '<button type="button" class="gp-btn" id="pSkward" data-sum="ward" style="flex:1">방벽</button></div>' +
      '<div style="display:flex;gap:6px">' +
      '<button type="button" class="gp-btn" id="pSp1" data-sum="sp1">×1</button>' +
      '<button type="button" class="gp-btn" id="pSp2" data-sum="sp2">×2</button>' +
      '<button type="button" class="gp-btn" id="pSp3" data-sum="sp3">×3</button></div>';
    panelBuilt = true;
    refreshPanel();
  }
  function onPanel(e) {
    var t = e.target.closest ? e.target.closest('[data-sum]') : null;
    if (!t || !isPlay()) return;
    e.preventDefault();
    act(t.getAttribute('data-sum'));
  }

  function injectCss() {
    var st = document.createElement('style');
    st.textContent = 'body.sum-intro #ovStart,body.sum-intro .g-top{opacity:0!important;visibility:hidden!important;pointer-events:none!important}' +
      '#sumBlock{position:absolute;top:0;right:0;bottom:0;left:0;z-index:28}' +
      '#sumShop{position:absolute;top:0;right:0;bottom:0;left:0;z-index:40;display:none;background:rgba(8,6,4,.92);overflow:auto;padding:calc(16px + var(--ovt,0px)) 14px 24px}' +
      '#sumShop h2{font-family:"Black Han Sans",system-ui;font-weight:400;color:#f0e2c0;margin:0 0 6px;font-size:28px}' +
      '#sumShop p{color:rgba(240,226,192,.78);font-size:13px;margin:0 0 10px}' +
      '#sumShop .row{display:flex;justify-content:space-between;gap:8px;align-items:center;background:rgba(28,22,16,.9);border:1px solid rgba(198,161,90,.35);border-radius:12px;padding:8px 10px;margin:0 0 8px}' +
      '#sumShop button{min-height:44px;border-radius:12px;background:#c6a15a;color:#1a1206;font-weight:800;padding:0 12px}' +
      '#sumShop button.ghost{background:transparent;color:#f0e2c0;border:1px solid rgba(240,226,192,.4)}' +
      '#sumShop .codex{display:grid;grid-template-columns:1fr 1fr;gap:8px}' +
      '#sumShop .cd{padding:8px;border-radius:10px;background:rgba(20,16,12,.9);border:1px solid rgba(198,161,90,.25);font-size:12px;color:#f0e2c0;text-align:left}' +
      '#sumShop .cd .face{position:relative;height:132px;margin:0 0 6px}' +
      '#sumShop .cd .face .port{width:100%;height:132px;object-fit:cover;object-position:center 18%;border-radius:8px;display:block;background:#120e0c}' +
      '#sumShop .cd .face .fr{position:absolute;left:-4%;top:-4%;width:108%;height:108%;object-fit:fill;pointer-events:none}' +
      '#sumShop .cd .ph{height:132px;border-radius:8px;margin:0 0 6px;background:#120e0c}' +
      '#sumShop .cd.lock{opacity:.55}' +
      'body.land .g-panel{gap:6px}' +
      'body.land .gp-slot{gap:6px}' +
      'body.land .g-panel .gp-btn,body.land .gp-slot .gp-btn{min-height:42px;height:42px;font-size:14px;border-radius:12px;padding:0 8px}' +
      'body.land .g-panel .gp-btn.main,body.land .gp-slot .gp-btn.main{min-height:44px;height:44px;font-size:15px}' +
      '.g-keys div{display:block;line-height:1.85;word-break:keep-all}' +
      '.gp-btn.on{outline:2px solid #dbe4ff;outline-offset:1px}' +
      'body.land .g-panel .gp-btn,body.land .gp-slot .gp-btn{white-space:nowrap;font-size:14px;padding:0 6px}' +
      'body.land .g-panel .gp-btn .cnt,body.land .gp-slot .gp-btn .cnt{font-size:12px;margin-left:4px;opacity:.85}' +
      'body.land .g-panel .g-name{font-size:22px}' +
      'body.land .g-panel .g-card{padding:10px 12px}' +
      'body[data-state="ready"] #ovStart{background:radial-gradient(72% 50% at 50% 40%,rgba(6,4,3,.72),rgba(6,4,3,.38) 62%,rgba(6,4,3,.18))}' +
      '#ovStart .ov-title,#ovStart .ov-desc,#ovStart .ov-kick{text-shadow:0 2px 12px rgba(0,0,0,.85)}';
    document.head.appendChild(st);
  }
  function injectUi() {
    var start = document.getElementById('ovStart');
    if (start && !document.getElementById('sumOpenShop')) {
      var bar = document.createElement('div');
      bar.className = 'ov-diff'; bar.setAttribute('data-nostart', '');
      bar.innerHTML = '<button type="button" id="sumOpenShop">영혼석 강화</button><button type="button" id="sumOpenCodex">영웅 도감</button>';
      var anchor = start.querySelector('.ov-start-btn');
      if (anchor) start.insertBefore(bar, anchor);
      document.getElementById('sumOpenShop').addEventListener('click', function () { openShop('up'); });
      document.getElementById('sumOpenCodex').addEventListener('click', function () { openShop('codex'); });
    }
    var shop = document.createElement('div');
    shop.id = 'sumShop'; shop.setAttribute('data-nostart', '');
    document.getElementById('stage').appendChild(shop);
    shop.addEventListener('click', function (e) { e.stopPropagation(); });
    if (!introDone) {
      document.body.classList.add('sum-intro');
      var block = document.createElement('div');
      block.id = 'sumBlock';
      block.addEventListener('pointerdown', function (e) {
        if (introDone) return;
        e.preventDefault(); e.stopPropagation(); endIntro();
      });
      document.getElementById('stage').appendChild(block);
    }
    var slot = document.getElementById('panelSlot');
    if (slot) slot.addEventListener('click', onPanel);
  }
  var shopMode = 'up';
  function openShop(mode) { shopMode = mode || 'up'; paintShop(); var s = document.getElementById('sumShop'); if (s) s.style.display = 'block'; }
  function closeShop() { var s = document.getElementById('sumShop'); if (s) s.style.display = 'none'; }
  function upCost(key, lv) {
    var base = key === 'luck' ? 12 : key === 'gate' ? 10 : 8;
    var grow = key === 'luck' ? 1.62 : key === 'gate' ? 1.6 : 1.55;
    return Math.round(base * Math.pow(grow, lv));
  }
  function paintShop() {
    var s = document.getElementById('sumShop'); if (!s) return;
    var html = '<div style="display:flex;justify-content:space-between;align-items:center"><h2>' + (shopMode === 'codex' ? '영웅 도감' : '영혼석 강화') + '</h2><button type="button" class="ghost" id="sumShopX">닫기</button></div>';
    html += '<p><img src="art/details/icon_soul.webp" alt="" width="16" height="16" style="vertical-align:-3px;margin-right:4px">영혼석 <b style="color:#e6d3a1">' + (meta.stones || 0) + '</b> · 판이 끝나면 쌓입니다. 실제 결제는 없습니다.</p>';
    if (shopMode === 'codex') {
      html += '<div class="codex">';
      var i;
      for (i = 0; i < HEROES.length; i++) {
        var h = HEROES[i], seen = meta.codex[h.id];
        html += '<div class="cd' + (seen == null ? ' lock' : '') + '">';
        if (seen == null) html += '<div class="ph"></div>';
        else {
          var frn = ['common', 'rare', 'hero', 'legend', 'myth'][seen] || 'common';
          html += '<div class="face"><img class="port" src="art/' + h.id + '.webp" alt="" onerror="this.style.display=\'none\'">';
          html += '<img class="fr" src="art/details/frame_' + frn + '.webp" alt=""></div>';
        }
        html += '<b>' + (seen == null ? '???' : h.name) + '</b><br>' + CLSN[h.cls] + (seen == null ? '' : ' · ' + RANK_N[seen]) + '</div>';
      }
      html += '</div>';
    } else {
      var ups = [
        { k: 'atk', name: '칼날 각인', desc: '영웅 공격력 +4%', max: 10 },
        { k: 'gold', name: '약탈의 눈', desc: '획득 골드 +6%', max: 8 },
        { k: 'gate', name: '성문 보강', desc: '성문 내구 +2', max: 6 },
        { k: 'luck', name: '운명의 기운', desc: '높은 등급이 더 잘 나옵니다', max: 8 }
      ];
      for (i = 0; i < ups.length; i++) {
        var u = ups[i], lv = meta[u.k] || 0;
        var cost = lv >= u.max ? 0 : upCost(u.k, lv);
        html += '<div class="row"><div><b>' + u.name + '</b> ' + lv + '/' + u.max + '<br><span style="opacity:.75">' + u.desc + '</span></div>';
        html += lv >= u.max ? '<button type="button" disabled>최대</button>' : '<button type="button" data-up="' + u.k + '">' + cost + '</button>';
        html += '</div>';
      }
    }
    s.innerHTML = html;
    var x = document.getElementById('sumShopX');
    if (x) x.addEventListener('click', closeShop);
    var btns = s.querySelectorAll('[data-up]');
    for (i = 0; i < btns.length; i++) btns[i].addEventListener('click', function (ev) {
      var key = ev.currentTarget.getAttribute('data-up');
      buy(key);
    });
  }
  function buy(key) {
    var max = key === 'atk' ? 10 : key === 'gold' || key === 'luck' ? 8 : 6;
    var lv = meta[key] || 0;
    if (lv >= max) return;
    var cost = upCost(key, lv);
    if (meta.stones < cost) { A.sfx('wrong'); return; }
    meta.stones -= cost; meta[key] = lv + 1; saveMeta();
    A.sfx('power'); paintShop();
  }

  var stage = document.getElementById('stage');
  stage.addEventListener('pointerdown', function (e) {
    if (!isPlay() || hold > 0) return;
    var p = S.toLocal(e);
    if (choosing) { var ci = cardAt(p.y); if (ci >= 0) applyCard(ci); return; }
    var skb = hitSkill(p.x, p.y);
    if (skb) { useSkill(skb.id); return; }
    if (aim) { fireAim(p.x, p.y); return; }
    var b = hitBtn(p.x, p.y);
    if (b) { act(b.id === 'summon' ? 'summon' : b.sp ? 'sp' + b.sp : b.id); return; }
    var idx = cellAt(p.x, p.y);
    if (idx < 0) return;
    cur = idx;
    if (board[idx]) {
      drag = { id: e.pointerId, from: idx, unit: board[idx], x: p.x, y: p.y, sx: p.x, sy: p.y, moved: false };
      try { stage.setPointerCapture(e.pointerId); } catch (err) {}
    } else if (sel >= 0 && board[sel]) { combine(sel, idx); }
    else sel = -1;
  });
  stage.addEventListener('pointermove', function (e) {
    if (!drag || drag.id !== e.pointerId) return;
    var p = S.toLocal(e);
    if (Math.hypot(p.x - drag.sx, p.y - drag.sy) > 10) drag.moved = true;
    drag.x = p.x; drag.y = p.y;
  });
  function endPointer(e) {
    if (!drag || drag.id !== e.pointerId) return;
    var p = S.toLocal(e);
    var from = drag.from;
    var moved = drag.moved;
    drag = null;
    if (!moved) {
      if (sel < 0) sel = from;
      else if (sel === from) sel = -1;
      else combine(sel, from);
      return;
    }
    var idx = cellAt(p.x, p.y);
    if (idx >= 0 && idx !== from) combine(from, idx);
  }
  stage.addEventListener('pointerup', endPointer);
  stage.addEventListener('pointercancel', endPointer);

  function moveCur(dc, dr) {
    if (!cells || !cells.length) return;
    if (cur < 0 || cur >= SLOTS) { cur = 0; return; }
    var a = cells[cur];
    var ax = a.x + a.w / 2, ay = a.y + a.h / 2;
    var best = -1, bestS = 1e9, i, b, dx, dy, along, side;
    for (i = 0; i < SLOTS; i++) {
      if (i === cur) continue;
      b = cells[i];
      dx = b.x + b.w / 2 - ax;
      dy = b.y + b.h / 2 - ay;
      along = dx * dc + dy * dr;
      if (along < 10) continue;
      side = Math.abs(dx * dr - dy * dc);
      if (side > along * 1.35) continue;
      if (along + side * 0.45 < bestS) { bestS = along + side * 0.45; best = i; }
    }
    if (best >= 0) cur = best;
  }
  function onKey(e) {
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    keys[k] = true;
    if (!board) return;
    if (choosing && (k === '1' || k === '2' || k === '3')) { applyCard(+k - 1); return; }
    if (k === 'Escape' && aim) { aim = null; return; }
    if (k === 'q') {
      if (!skillReady('bolt')) { useSkill('bolt'); return; }
      var bp = bestBoltPoint();
      energy -= SKILLS.bolt.cost; aim = null; castBolt(bp.x, bp.y); hud(); return;
    }
    if (k === 'e') { useSkill('ward'); return; }
    if (k === 'ArrowLeft' || k === 'a') moveCur(-1, 0);
    else if (k === 'ArrowRight') moveCur(1, 0);
    else if (k === 'ArrowUp' || k === 'w') moveCur(0, -1);
    else if (k === 'ArrowDown') moveCur(0, 1);
    else if (k === 's') doSell();
    else if (k === ' ') doSummon();
    else if (k === 'Enter') {
      if (sel < 0) { if (board[cur]) sel = cur; }
      else if (sel === cur) sel = -1;
      else combine(sel, cur);
    } else if (k === 'd') doDice();
    else if (k === '1' || k === '2' || k === '3') { speed = +k; refreshPanel(); }
    hud();
  }

  introSeen = A.get('neowa_summon_seen', '') === '1';
  var forceIntro = /intro=1/.test(location.search);
  introLen = (!introSeen || forceIntro) ? 8.6 : 1.7;
  introT = 0;
  introDone = !forceIntro && !!navigator.webdriver;
  if (!introDone) document.body.classList.add('sum-intro');
  window.addEventListener('keydown', function (e) {
    if (introDone) return;
    endIntro();
    e.preventDefault();
    e.stopPropagation();
  }, true);

  var S = new A.Shell({
    id: 'summon',
    W: 540, H: 960,
    land: [960, 600],
    bloom: 0.16,
    init: function () {
      buildSprites(); preloadArt(); loadDetails(); injectCss(); injectUi();
      if (!board) {
        board = [];
        var i; for (i = 0; i < SLOTS; i++) board.push(null);
        foes = []; shots = []; dust = [];
        gold = 40; wave = 1; life = 10; maxLife = 10; speed = 1; cur = 0; sel = -1;
        mod = { dmg: 0, rate: 0, gold: 0, cost: 0, slow: 0, poison: 0, boss: 0, myth: 0 };
      }
    },
    onResize: geo,
    reset: reset,
    update: update,
    idle: idle,
    render: render,
    keydown: onKey,
    keyup: function (e) { keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false; }
  });

  function shotReady() {
    tutStep = 9; summons = Math.max(summons, 6);
    var b = document.getElementById('banner');
    if (b) { b.classList.remove('show'); b.innerHTML = ''; }
  }
  if (/shot=1|debug=1/.test(location.search)) {
    window.__SUM = {
      endIntro: endIntro,
      summon: doSummon,
      myth: function () {
        if (!isPlay()) S.start();
        var s = emptySlot(0); if (s < 0) s = 0;
        board[s] = makeUnit('flame', 4); unlock('flame', 4); beginMyth(s);
        shotReady();
      },
      boss: function () {
        if (!isPlay()) S.start();
        chapter = 0; wave = 10;
        if (field) fitChapter();
        board = [];
        var i; for (i = 0; i < SLOTS; i++) board.push(null);
        board[0] = makeUnit('swordsman', 2);
        board[1] = makeUnit('flame', 2);
        if (SLOTS > 3) board[3] = makeUnit('longbow', 3);
        foes = []; queue = []; qi = 0; phase = 'fight'; hold = 1.6; holdKind = '';
        spawnOne('boss');
        bakeBG();
        shotReady();
      },
      late: function () {
        if (!isPlay()) S.start();
        chapter = 2; wave = 27;
        if (field) fitChapter();
        board = [];
        var i; for (i = 0; i < SLOTS; i++) board.push(makeUnit(HEROES[i % HEROES.length].id, i % 5 === 0 ? 4 : 3));
        gold = 420; life = maxLife; foes = []; hold = 0; holdKind = '';
        var n, f;
        for (n = 0; n < 10; n++) {
          spawnOne(n % 5 === 0 ? 'a' : n % 3 === 0 ? 'y' : n % 2 ? 'f' : 'n');
          f = foes[foes.length - 1];
          f.path = paths.length ? n % paths.length : 0;
          f.dist = pathLenOf(f) * (0.12 + (n % 5) * 0.14);
        }
        bakeBG();
        shotReady();
      },
      chap: function (n) {
        if (!isPlay()) S.start();
        n = ((n || 0) % 4 + 4) % 4;
        chapter = n;
        wave = n * 10 + 4;
        if (field) fitChapter();
        board = [];
        var i, ids = ['swordsman', 'longbow', 'flame', 'cleric', 'ballista', 'captain'];
        for (i = 0; i < SLOTS; i++) board.push(null);
        for (i = 0; i < Math.min(6, SLOTS); i++) board[i] = makeUnit(ids[i], i % 3 === 2 ? 3 : 2);
        foes = []; shots = []; hold = 0; holdKind = ''; phase = 'fight'; queue = []; qi = 99; choosing = false;
        var p, f;
        for (p = 0; p < paths.length; p++) {
          spawnOne(p === 0 ? 'a' : 'n');
          f = foes[foes.length - 1]; f.path = p; f.dist = paths[p].len * 0.34;
          spawnOne('y');
          f = foes[foes.length - 1]; f.path = p; f.dist = paths[p].len * 0.68;
        }
        sel = -1; cur = 0;
        bakeBG();
        shotReady();
      },
      card: function () {
        if (!isPlay()) S.start();
        hold = 1.85; holdKind = 'chap';
      },
      showCards: function () {
        if (!isPlay()) S.start();
        offerCards();
      },
      bolt: function () {
        if (!isPlay()) S.start();
        aim = null;
        energy = Math.max(energy, SKILLS.bolt.cost);
        energy -= SKILLS.bolt.cost;
        var bp = bestBoltPoint();
        castBolt(bp.x, bp.y);
      },
      ward: function () {
        if (!isPlay()) S.start();
        energy = Math.max(energy, SKILLS.ward.cost);
        energy -= SKILLS.ward.cost;
        castWard();
      },
      energy: function (n) { energy = Math.min(EN_MAX, n); },
      kill: function () { if (!isPlay()) S.start(); die('debug'); },
      rects: function () { return { skill: skillRects, btn: btnRects, aim: aim, W: W, H: H }; },
      toPage: function (x, y) { var r = S.canvas.getBoundingClientRect(); return { x: r.left + x * (r.width / W), y: r.top + y * (r.height / H) }; },
      cellPage: function (i) { var c = cells[i]; if (!c) return null; return this.toPage(c.x + c.w / 2, c.y + c.h / 2); },
      aim: function () { if (!isPlay()) S.start(); useSkill('bolt'); },
      pickCard: function (i) { if (choosing) applyCard(i || 0); },
      setSpeed: function (n) { speed = Math.max(1, Math.min(3, n || 1)); refreshPanel(); },
      autoMerge: function () {
        var i, j;
        for (i = 0; i < SLOTS; i++) for (j = i + 1; j < SLOTS; j++) {
          if (board[i] && board[j] && board[i].id === board[j].id && board[i].rank === board[j].rank && board[i].rank < 4) { combine(i, j); return 1; }
        }
        return 0;
      },
      pick: function () {
        if (!isPlay()) S.start();
        var i;
        for (i = 0; i < SLOTS; i++) if (board[i]) { sel = i; cur = i; break; }
      },
      cell: function (i) {
        var c = cells[i];
        if (!c) return null;
        return { x: c.x + c.w / 2, y: c.y + c.h / 2, W: W, H: H };
      },
      ready: function () {
        return !!(artReady && stageIm('bg') && stageIm('path') && stageIm('slot'));
      },
      fly: function () {
        if (!isPlay()) S.start();
        function put(kind, x, y, vx, vy) {
          shots.push({
            x: x, y: y, vx: vx, vy: vy, dmg: 0, life: 30, kind: kind,
            aoe: 0, slow: 0, poison: 0, chain: 0, execute: 0, curse: 0, gold: 0,
            tid: -1, rank: 2, hid: 'longbow', slot: 0
          });
        }
        put('arrow', W * 0.42, H * 0.42, 40, 0);
        put('lance', W * 0.58, H * 0.42, 40, 0);
        put('bolt', W * 0.42, H * 0.55, 0, -40);
        put('fire', W * 0.58, H * 0.55, 40, 0);
      },
      snap: function () {
        var units = [], i;
        for (i = 0; i < SLOTS; i++) units.push(board[i] ? board[i].id + ':' + board[i].rank : '');
        return { wave: wave, chapter: chapter, slots: SLOTS, life: Math.floor(life * 10) / 10, gold: Math.floor(gold), score: Math.floor(score), foes: foes.length, cost: Math.floor(summonCost()), choosing: choosing, dead: dead, speed: speed, cur: cur, sel: sel, units: units.join(','), energy: Math.floor(energy * 10) / 10, combo: combo, wardT: Math.floor(wardT * 10) / 10, tut: tutStep };
      }
    };
  }
})();
