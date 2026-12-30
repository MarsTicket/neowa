/* 색칠 롤링 레벨 도구
   - node docs/tools/colorroll_levels.js            지금 게임(docs/tools/games/colorroll.js)의 레벨을 모두 검사
     (모든 칸을 칠할 수 있는지, 최소 이동수 best가 맞는지, 풀이 sol이 맞는지, 막다른 곳이 없는지)
   - node docs/tools/colorroll_levels.js gen <레벨번호> [초]   새 레벨 후보 만들기
   지도 글자: . 바닥  # 장애물  o 멈춤판  ^ v < > 방향판  P 분홍 물감  B 하늘 물감  S 시작 칸(바닥)
   두 색 레벨은 want(칸마다 p/b)가 있고, 모든 칸이 그 색이어야 끝난다. */
'use strict';
var D = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] }, AR = { '^': [0, -1], 'v': [0, 1], '<': [-1, 0], '>': [1, 0] };

// 레벨 → 빠른 계산용 표: 칸마다·방향마다 멈추는 곳과 칠해지는 칸
function compile(L) {
  var g = L.map.map(function (r) { return r.split(''); }), H = g.length, W = g[0].length, start = 0, n = W * H, floor = 0;
  g.forEach(function (r, y) { r.forEach(function (c, x) { if (c === 'S') { start = y * W + x; r[x] = '.'; } if (c !== '#') floor++; }); });
  function wall(x, y) { return x < 0 || y < 0 || x >= W || y >= H || g[y][x] === '#'; }
  // 한 번 굴리기: 지나는 칸과 칠 순서를 돌려준다 (게임 코드와 같은 규칙)
  function roll(p, d, col) {
    var x = p % W, y = (p / W) | 0, dx = d[0], dy = d[1], out = [], len = 0, guard = 0;
    while (!wall(x + dx, y + dy)) {
      x += dx; y += dy; len++;
      var c = g[y][x];
      if (c === 'P') col = 1; else if (c === 'B') col = 2;
      [[0, 0], [dy, dx], [-dy, -dx]].forEach(function (s) { if (!wall(x + s[0], y + s[1])) out.push([(y + s[1]) * W + x + s[0], col]); });
      if (c === 'o') break;
      if (AR[c]) { dx = AR[c][0]; dy = AR[c][1]; }
      if (++guard > 60) return null; // 방향판끼리 끝없이 도는 레벨은 못 쓴다
    }
    return { p: y * W + x, col: col, out: out, len: len };
  }
  return { L: L, g: g, W: W, H: H, n: n, floor: floor, start: start, roll: roll, wall: wall };
}
function goal(C, paint) {
  for (var i = 0; i < C.n; i++) {
    var x = i % C.W, y = (i / C.W) | 0; if (C.wall(x, y)) continue;
    if (C.L.want ? paint[i] !== (C.L.want[y][x] === 'b' ? 2 : 1) : !paint[i]) return false;
  }
  return true;
}
// 멈추는 곳끼리 서로 오갈 수 있는지 (막다른 곳이 없는지)
function graph(C) {
  var seen = {}, q = [C.start], E = {};
  while (q.length) {
    var p = q.pop(); if (seen[p]) continue; seen[p] = 1; E[p] = [];
    for (var k in D) { var r = C.roll(p, D[k], 1); if (!r) return null; if (r.len) { E[p].push(r.p); q.push(r.p); } }
  }
  var keys = Object.keys(seen).map(Number), rev = {}, ok = {}, st = [C.start];
  keys.forEach(function (p) { E[p].forEach(function (t) { (rev[t] = rev[t] || []).push(p); }); });
  while (st.length) { var a = st.pop(); if (ok[a]) continue; ok[a] = 1; (rev[a] || []).forEach(function (b) { st.push(b); }); }
  // 시작 칸으로는 못 돌아와도, 시작 칸을 뺀 나머지끼리 이어져 있으면 괜찮다
  if (keys.every(function (p) { return ok[p]; })) return keys;
  var ends = keys.filter(function (p) { return p !== C.start; });
  for (var i = 0; i < ends.length; i++) {
    ok = {}; st = [ends[i]];
    while (st.length) { a = st.pop(); if (ok[a]) continue; ok[a] = 1; (rev[a] || []).forEach(function (b) { st.push(b); }); }
    if (!ends.every(function (p) { return ok[p]; })) return null;
  }
  return keys;
}
// 최소 이동수 찾기 (너비 우선). cap: 살펴볼 상태 수 한도, max: 이보다 깊으면 포기
function solve(C, max, cap) {
  var p0 = new Uint8Array(C.n); p0[C.start] = 1;
  var cur = [{ p: C.start, col: 1, a: p0, s: '' }], seen = new Set(), depth = 0, cache = {};
  function go(p, k, col) { var key = p + k + col; return cache[key] || (cache[key] = C.roll(p, D[k], col)); }
  while (cur.length && depth < max) {
    var next = [], sols = [];
    for (var i = 0; i < cur.length; i++) for (var k in D) {
      var s = cur[i], r = go(s.p, k, s.col); if (!r || !r.len) continue;
      var a = s.a.slice(); for (var j = 0; j < r.out.length; j++) a[r.out[j][0]] = r.out[j][1];
      var key = String.fromCharCode(r.p, r.col) + String.fromCharCode.apply(null, a);
      if (seen.has(key)) continue; seen.add(key);
      var t = { p: r.p, col: r.col, a: a, s: s.s + k };
      if (goal(C, a)) sols.push(t.s); else next.push(t);
    }
    depth++;
    if (sols.length) return { best: depth, sols: sols, states: seen.size };
    if (seen.size > cap) return null;
    cur = next;
  }
  return null;
}
// 눈앞에 가장 많이 칠하는 쪽만 고르는 사람이 몇 번에 끝내는지 (클수록 생각이 필요한 레벨)
function greedy(C, tries) {
  var tot = 0, T = tries || 30;
  for (var t = 0; t < T; t++) {
    var p = C.start, col = 1, a = new Uint8Array(C.n), m = 0, lastK = ''; a[p] = 1;
    while (!goal(C, a) && m < 60) {
      var bestV = -1, bests = [];
      for (var k in D) {
        var r = C.roll(p, D[k], col); if (!r || !r.len) continue;
        var b = a.slice(), v = 0; r.out.forEach(function (o) { b[o[0]] = o[1]; });
        for (var i = 0; i < C.n; i++) { var w = C.L.want ? (C.L.want[(i / C.W) | 0][i % C.W] === 'b' ? 2 : 1) : 1; v += (b[i] === w) - (a[i] === w); }
        if (v > bestV) { bestV = v; bests = [r]; } else if (v === bestV) bests.push(r);
      }
      // 더 칠할 곳이 안 보이면 아무 데나 가 본다
      var all = Object.keys(D).map(function (q) { return C.roll(p, D[q], col); }).filter(function (q) { return q && q.len; });
      var pick = bestV > 0 ? bests[(Math.random() * bests.length) | 0] : all[(Math.random() * all.length) | 0];
      pick.out.forEach(function (o) { a[o[0]] = o[1]; }); p = pick.p; col = pick.col; m++;
    }
    tot += m;
  }
  return tot / T;
}
module.exports = { compile: compile, solve: solve, graph: graph, greedy: greedy, goal: goal, D: D };

/* ---------- 만들기 ---------- */
// hard 눈앞만 보는 사람이 평균 몇 번에 끝내는지 목표 / w,h 크기 / obs 장애물 수 / pads 멈춤판 / arr 방향판 / col 두 색 / par 최소 이동수 범위
var SPEC = {
  1: { w: 5, h: 7, hard: 7, obs: [3, 5], par: [4, 5] },
  2: { w: 6, h: 8, hard: 11, obs: [4, 7], par: [6, 6] },
  3: { w: 6, h: 9, hard: 15, obs: [6, 9], par: [8, 8], sym: 1 },
  4: { w: 6, h: 8, hard: 13, obs: [3, 6], pads: [1, 2], par: [6, 7], use: 1 },
  5: { w: 7, h: 9, hard: 18, obs: [5, 8], pads: [2, 2], par: [8, 9], use: 1, sym: 1 },
  6: { w: 7, h: 10, hard: 23, obs: [8, 12], pads: [2, 3], par: [10, 11], use: 1 },
  7: { w: 6, h: 8, hard: 13, obs: [3, 6], arr: [1, 2], par: [6, 7], use: 1 },
  8: { w: 7, h: 9, hard: 19, obs: [6, 9], arr: [2, 3], par: [9, 10], use: 1 },
  9: { w: 7, h: 10, hard: 25, obs: [7, 11], arr: [2, 3], pads: [1, 2], par: [10, 11], use: 1 },
  10: { w: 5, h: 7, hard: 12, obs: [2, 4], col: 1, par: [5, 6] },
  11: { w: 6, h: 8, hard: 17, obs: [4, 6], col: 1, par: [7, 8] },
  12: { w: 7, h: 9, hard: 22, obs: [5, 8], col: 1, pads: [1, 1], arr: [1, 2], par: [8, 9], use: 1 }
};
function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
function make(sp) {
  var W = sp.w, H = sp.h, g = [], x, y, t;
  for (y = 0; y < H; y++) { g.push([]); for (x = 0; x < W; x++) g[y].push('.'); }
  function put(c) { for (t = 0; t < 40; t++) { x = ri(0, W - 1); y = ri(0, H - 1); if (g[y][x] === '.') { g[y][x] = c; return [x, y]; } } }
  put('S');
  var n = ri(sp.obs[0], sp.obs[1]);
  while (n > 0) { var q = put('#'); n--; if (q && sp.sym && n > 0) { var mx = W - 1 - q[0]; if (g[q[1]][mx] === '.') { g[q[1]][mx] = '#'; n--; } } }
  if (sp.pads) for (n = ri(sp.pads[0], sp.pads[1]); n > 0; n--) put('o');
  if (sp.arr) for (n = ri(sp.arr[0], sp.arr[1]); n > 0; n--) put('^v<>'[ri(0, 3)]);
  if (sp.col) { put('P'); put('B'); }
  return { map: g.map(function (r) { return r.join(''); }) };
}
function gen(no, secs) {
  var sp = SPEC[no], end = Date.now() + secs * 1000, best = [], tried = 0;
  while (Date.now() < end) {
    var L = make(sp), C = compile(L); tried++;
    // 가장자리에 붙은 외딴칸, 고립된 칸이 없는지: 네 이웃 중 바닥이 2개 이상
    var bad = false;
    for (var i = 0; i < C.n && !bad; i++) { var x = i % C.W, y = (i / C.W) | 0; if (C.wall(x, y)) continue; var nb = 0; for (var k in D) if (!C.wall(x + D[k][0], y + D[k][1])) nb++; if (nb < 2) bad = true; }
    if (bad) continue;
    var st = graph(C); if (!st || st.length < 5) continue;
    // 칠할 수 있는 칸을 다 모아 100%가 되는지 먼저 본다
    var can = new Uint8Array(C.n); can[C.start] = 1;
    st.forEach(function (p) { for (var k in D) C.roll(p, D[k], 1).out.forEach(function (o) { can[o[0]] = 1; }); });
    var c = 0; for (i = 0; i < C.n; i++) c += can[i]; if (c !== C.floor) continue;
    if (sp.col) { // 두 색: 무작위로 굴려 본 마지막 모습을 정답 무늬로 삼는다 (반드시 풀 수 있음)
      var a = new Uint8Array(C.n), p = C.start, col = 1, m = 0; a[p] = 1;
      while (m < 40) { var ks = Object.keys(D).map(function (k) { return C.roll(p, D[k], col); }).filter(function (r) { return r.len; }), r = ks[ri(0, ks.length - 1)]; r.out.forEach(function (o) { a[o[0]] = o[1]; }); p = r.p; col = r.col; m++; var full = true; for (i = 0; i < C.n; i++) if (!a[i] && !C.wall(i % C.W, (i / C.W) | 0)) full = false; if (full && m >= sp.par[0]) break; }
      if (!full) continue;
      var blue = 0; for (i = 0; i < C.n; i++) blue += a[i] === 2; if (blue < C.floor * 0.3 || blue > C.floor * 0.7) continue;
      L.want = L.map.map(function (row, y) { return row.split('').map(function (ch, x) { return ch === '#' ? '#' : a[y * C.W + x] === 2 ? 'b' : 'p'; }).join(''); });
    }
    var s = solve(C, sp.par[1], sp.col ? 150000 : 250000); if (!s || s.best < sp.par[0]) continue;
    if (sp.use) { // 멈춤판·방향판을 모두 실제로 쓰는 풀이여야 한다
      var need = 0, used = {}; C.g.forEach(function (r) { r.forEach(function (ch) { if ('o^v<>'.indexOf(ch) >= 0) need++; }); });
      var pp = C.start, cc = 1; s.sols[0].split('').forEach(function (k) { var r = C.roll(pp, D[k], cc); r.out.forEach(function (o, i) { if (i % 1 === 0) { var ch = C.g[(o[0] / C.W) | 0][o[0] % C.W]; } }); var qx = pp % C.W, qy = (pp / C.W) | 0, d = D[k], dx = d[0], dy = d[1]; while (!C.wall(qx + dx, qy + dy)) { qx += dx; qy += dy; var ch = C.g[qy][qx]; if ('o^v<>'.indexOf(ch) >= 0) used[qy * C.W + qx] = 1; if (ch === 'o') break; if (AR[ch]) { dx = AR[ch][0]; dy = AR[ch][1]; } } pp = r.p; cc = r.col; });
      if (Object.keys(used).length < need) continue;
    }
    var gr = greedy(C, 40), score = -Math.abs(gr - sp.hard) + Math.min(6, s.sols.length) * 0.1;
    best.push({ score: score, L: L, best: s.best, sols: s.sols.length, sol: s.sols[0], greedy: gr });
    best.sort(function (a, b) { return b.score - a.score; }); if (best.length > 8) best.pop();
  }
  return { tried: tried, best: best };
}
if (require.main === module) {
  if (process.argv[2] === 'gen') {
    var R = gen(+process.argv[3], +process.argv[4] || 20);
    console.log(JSON.stringify(R));
  } else {
    var src = require('fs').readFileSync(require('path').join(__dirname, 'games', 'colorroll.js'), 'utf8');
    var LEVELS = new Function('return ' + src.match(/var LEVELS = (\[[\s\S]*?\n  \]);/)[1])(), fail = 0;
    LEVELS.forEach(function (L, i) {
      var C = compile(L), s = solve(C, L.best, 3000000), st = graph(C), msg = [];
      if (!s) msg.push(L.best + '번 안에 못 풂'); else if (s.best !== L.best) msg.push('최소 ' + s.best + '번인데 best=' + L.best);
      if (!st) msg.push('막다른 곳 있음');
      var p = C.start, col = 1, a = new Uint8Array(C.n); a[p] = 1;
      L.sol.split('').forEach(function (k) { var r = C.roll(p, D[k], col); r.out.forEach(function (o) { a[o[0]] = o[1]; }); p = r.p; col = r.col; });
      if (!goal(C, a) || L.sol.length !== L.best) msg.push('풀이(sol)가 틀림');
      if (msg.length) fail++;
      console.log((msg.length ? '✗' : '✓') + ' 레벨 ' + (i + 1) + ' (' + C.W + 'x' + C.H + ', ' + C.floor + '칸) 최소 ' + L.best + '번, 눈앞만 보면 평균 ' + greedy(C, 200).toFixed(1) + '번 ' + msg.join(', '));
    });
    process.exit(fail ? 1 : 0);
  }
}
