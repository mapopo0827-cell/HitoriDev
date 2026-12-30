// 部屋の絵。3つの案は「広さ・寄り・外の見え方」だけが違い、家具は同じ部品を使う。
const L = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const DK = ['#5a5c78', '#3d3f5a', '#2f3048'], WD = ['#e6b67c', '#b97f52', '#9a6443'], WT = ['#fbf6e8', '#d9d3cf', '#b9b4bb'];
const BOOKS = ['#e8705f', '#3f8fb0', '#f0c04f', '#5aa876', '#fbf6e8', '#7a68c0'];
const F = {
  desk: up => piece(g => { const T = up ? WT : WD, K = up ? ['#aeb8c4', '#8893a5', '#6c7688'] : DK; for (const [x, y] of [[.06, .62], [1.8, .62], [1.8, .08]]) box(g, x, y, 0, .13, .13, 11, K); if (!up) onY(g, .7, 1.25, 1.8, 3, 11, '#8a5b41'), onY(g, .7, 1.46, 1.6, 7, 8, '#ffe0a8'); box(g, 0, 0, 11, 2, .8, 2, T); if (up) onY(g, .8, 1.3, 1.6, 11, 12, '#ffcf5c'); }),
  laptop: () => piece(g => { box(g, 0, .14, 0, .6, .34, 1, ['#c9ced8', '#9aa1b2', '#858ca0']); box(g, 0, .46, 1, .6, .05, 7, ['#c9ced8', '#69708a', '#555b74']); L(g, ...iso(.3, .51, 5).map(Math.round), 2, 2, '#e9f3f5'); }),
  monitor: () => piece(g => { box(g, .3, .1, 0, .3, .2, 3, DK); box(g, 0, .14, 3, .86, .1, 12, DK); onY(g, .24, .36, .5, 8, 10, '#fbf6e8'); }),
  keyboard: () => piece(g => { box(g, 0, 0, 0, .56, .22, 1, ['#ff9f7d', '#d5694f', '#b2503d']); for (let i = 0; i < 4; i++) L(g, ...iso(.08 + i * .13, .1, 1).map(Math.round), 1, 1, '#fff6dc'); }),
  lamp: () => piece(g => { L(g, -3, -1, 7, 2, '#3d3f5a'); L(g, 0, -10, 1, 9, '#3d3f5a'); L(g, -5, -13, 8, 1, '#f7c948'); L(g, -6, -12, 10, 3, '#f0b52f'); L(g, -5, -9, 8, 1, '#fff6c8'); }),
  mug: () => piece(g => { L(g, -2, -4, 4, 4, '#e8705f'); L(g, 2, -3, 1, 2, '#e8705f'); L(g, -2, -4, 4, 1, '#6d3b2c'); }),
  chair: lux => piece(g => { const C = lux ? ['#f7936a', '#d8663f', '#ae4a30'] : ['#c69a68', '#9c6f48', '#80573a']; box(g, -.05, -.05, 0, .1, .1, 6, DK); box(g, -.27, -.04, 0, .54, .08, 1, DK); box(g, -.04, -.27, 0, .08, .54, 1, DK); box(g, -.32, -.38, 7, .64, .1, lux ? 17 : 9, C); box(g, -.3, -.3, 5, .6, .6, 2, C); }),
  bed: lux => piece(g => { const W = lux ? ['#8a5a45', '#6d4433', '#55342a'] : WD, B = lux ? ['#5a86cf', '#3f64a8', '#345389'] : ['#f0a868', '#cf7f48', '#ad6438']; box(g, 0, 0, 0, 1.5, .14, lux ? 21 : 14, W); box(g, 0, .14, 2, 1.5, 2.4, 4, W); box(g, .06, .16, 6, 1.38, 2.32, 3, WT); box(g, .3, .26, 9, .9, .5, 2, ['#ffffff', '#e4dfe0', '#c9c4cf']); box(g, .02, .95, 6, 1.46, 1.6, 5, B); flat(g, .02, .95, 1.48, 1.22, 11, light(B[0], .6)); if (lux) for (const [x, y] of [[.4, 1.5], [1, 1.75], [.5, 2.15], [1.15, 2.3]]) { const [a, b] = iso(x, y, 11).map(Math.round); L(g, a - 1, b, 3, 1, '#ffe08a'); L(g, a, b - 1, 1, 3, '#ffe08a'); } }),
  tuck: () => piece(g => { box(g, .06, .9, 9, 1.38, 1.3, 4, ['#f4b679', '#cf7f48', '#ad6438']); }),
  shelf: n => piece(g => { box(g, 0, 0, 0, 1.5, .34, 32, WD); for (let r = 0; r < 3; r++) { const z = 2 + r * 10; onY(g, .34, .08, 1.42, z, z + 8, '#5b3a2c'); for (let i = 0; i < 9; i++) if (r * 9 + i < n) onY(g, .34, .12 + i * .142, .24 + i * .142, z, z + 5 + (i * 5 + r) % 3, BOOKS[(i * 5 + r * 2) % 6]); } }),
  plant: () => piece(g => { box(g, -.22, -.22, 0, .44, .44, 8, ['#8a5a45', '#e27a55', '#bf5a3d']); L(g, -1, -20, 2, 12, '#6b7a45'); for (const [x, y, w, c] of [[-9, -19, 9, '#3f8a63'], [1, -23, 9, '#4f9f70'], [-7, -28, 8, '#5cb07c'], [-1, -32, 7, '#79c68c'], [2, -16, 7, '#3f8a63']]) { L(g, x, y, w, 4, c); L(g, x + 1, y - 1, w - 2, 1, light(c, .3)); L(g, x + 1, y + 4, w - 3, 1, dark(c)); } }),
  coffee: () => piece(g => { box(g, 0, 0, 0, .7, .6, 13, ['#f4e3c1', '#4f8f8c', '#3b7073']); onY(g, .6, .1, .6, 2, 11, '#5da19c'); box(g, .1, .08, 13, .45, .36, 12, ['#ef8372', '#d5594c', '#b2443f']); onY(g, .44, .18, .46, 15, 20, '#4a2530'); box(g, .24, .4, 13, .14, .1, 3, WT); }),
  server: () => piece(g => { box(g, 0, 0, 0, .75, .7, 30, DK); onY(g, .7, .07, .68, 2, 28, '#1f2036'); for (let i = 0; i < 4; i++) onY(g, .7, .12, .63, 4 + i * 6, 8 + i * 6, i % 2 ? '#4b4d6b' : '#565977'); }),
  aqua: () => piece(g => { box(g, 0, 0, 0, 1, .5, 12, WD); onY(g, .5, .08, .46, 2, 10, '#c98f60'); onY(g, .5, .54, .92, 2, 10, '#c98f60'); box(g, 0, 0, 12, 1, .5, 14, ['#c5f0f2', '#6cc7d6', '#4aa6bd']); onY(g, .5, 0, 1, 12, 14, '#e8cf94'); onX(g, 1, 0, .5, 12, 14, '#cdb27a'); onY(g, .5, .12, .18, 14, 21, '#4f9f70'); onY(g, .5, .78, .84, 14, 23, '#4f9f70'); }),
  cushion: () => piece(g => { box(g, -.36, -.36, 0, .72, .72, 3, ['#ffd98a', '#e2a94b', '#c08a36']); }),
  tree: c => piece(g => { box(g, -.35, -.35, 0, .7, .7, 8, ['#7b5542', '#c96f4b', '#a5553a']); L(g, -1, -24, 3, 19, '#7a5138'); for (const [x, y, w, h] of [[-13, -34, 27, 10], [-10, -41, 21, 9], [-6, -46, 13, 6], [-9, -25, 19, 4]]) L(g, x, y, w, h, c); for (const [x, y] of [[-9, -37], [-3, -43], [4, -38], [-6, -31], [7, -32], [0, -35]]) L(g, x, y, 4, 2, light(c, .4)); for (const [x, y] of [[-11, -27], [5, -27], [-2, -28], [9, -30]]) L(g, x, y, 4, 2, dark(c, .2)); }),
  bench: () => piece(g => { box(g, .05, .1, 0, .1, .3, 5, DK); box(g, .05, 1.2, 0, .1, .3, 5, DK); box(g, 0, 0, 5, .5, 1.6, 2, ['#8fd0c4', '#5aa79b', '#458a82']); }),
};
const cacheF = {}, fur = (k, v = 0) => cacheF[k + v] || (cacheF[k + v] = F[k](v));

// 時間帯。mul: 部屋全体にかける色
const TIME = {
  day: { sky: ['#6cc3e8', '#c9eef2'], town: '#93cfdf', near: '#6fb3c9', pane: ['#8ad4ee', '#d5f3f4'], mul: null, sun: '#fff3b8' },
  eve: { sky: ['#6f6fb8', '#ffb07c'], town: '#b9718f', near: '#83557f', pane: ['#f08f73', '#ffd08a'], mul: '#ffdcc4', sun: '#ffd08a' },
  night: { sky: ['#17163a', '#3a3a78'], town: '#2b2b5c', near: '#201f47', pane: ['#1f2250', '#43478c'], mul: '#7c80c0', sun: null },
};
const PLANS = {
  A: { W: 180, H: 186, N: 6, wall: 50, ox: 90, oy: 69, k: ['#f6e6c6', '#e6cdb0'], base: ['#8fc2b2', '#6fa596'], floor: ['#ecc592', '#e2b47e'], slab: ['#a8704a', '#8a583c'], rug: ['#5aa9a2', '#8fd0c4'],
    at: { desk: [2.45, 1.45], me: [3.05, 1.05], shelf: [.25, .04], win: [2.05, 3.75], aqua: [4, .08], server: [5.15, .1], bed: [.1, 3.1], board: [.7, 2.5], coffee: [5.2, 1.7], plant: [5.5, 3.35], rug: [2.4, 2.9, 5, 5.1], sit: [3.7, 4], poster: 4 } },
  B: { W: 120, H: 142, N: 4.1, wall: 50, ox: 60, oy: 66, k: ['#8d84c9', '#7369b3'], base: ['#5f569f', '#51498c'], floor: ['#a98ac0', '#9b7bb4'], slab: ['#4b4287', '#3b3470'], rug: ['#3d8f9f', '#66c0c4'],
    at: { desk: [1.75, 1.3], me: [2.35, .9], shelf: [.1, .04], win: [1.75, 3.1], aqua: [3.05, 3.42], server: [3.25, .08], bed: [.05, 1.5], board: [1.75, 2.8], coffee: null, plant: [3.82, 1.45], rug: [1.7, 2.35, 3.2, 3.95], sit: [2, 3.1], poster: 3.1 } },
  C: { W: 180, H: 206, N: 6.2, house: 4.4, wall: 44, ox: 90, oy: 66, k: ['#fdf6e6', '#e9dccb'], base: ['#f2a65e', '#d98a48'], floor: ['#e7bd88', '#dcae76'], slab: ['#e08a68', '#bf6b52'], rug: ['#5a86cf', '#8fb1e8'],
    at: { desk: [1.95, 1.3], me: [2.55, .9], shelf: [.15, .04], win: [1.85, 3.3], aqua: [3.35, 2.9], server: [3.6, .08], bed: [.1, 1.75], board: [.45, 1.5], coffee: [3.65, 1.6], plant: [5.7, 5.7], rug: [1.75, 2.5, 3.2, 4.2], sit: [2.2, 3.5], poster: 3.1, tree: [5.4, .75], bench: [5.55, 2], line: 1 } },
};
const LEAF = '#e9eef4'; // 冬の木。季節で変わる
function backdrop(g, P, T, id) {
  const { W, H } = P; for (let y = 0; y < H; y += 6) L(g, 0, y, W, 6, mix(T.sky[0], T.sky[1], Math.min(1, y / (H * .72))));
  const r = rng(id.charCodeAt(0));
  if (T === TIME.night) for (let i = 0; i < 34; i++) L(g, r() * W | 0, r() * H * .5 | 0, 1, 1, i % 4 ? '#8f92d8' : '#fff6dc');
  else for (const [x, y, w] of [[8, 34, 22], [W - 34, 22, 26], [W - 22, 60, 18]]) { L(g, x, y, w, 4, '#ffffffb0'); L(g, x + 4, y - 3, w * .5 | 0, 3, '#ffffffb0'); }
  for (const [c, lo, hi, base] of [[T.town, 24, 50, H - 14], [T.near, 10, 30, H]]) for (let x = -4; x < W;) { const w = 9 + r() * 12 | 0, h = lo + r() * (hi - lo) | 0; L(g, x, base - h, w, H, c); if (T !== TIME.day) for (let k = 0; k < 5; k++) if (r() > .4) L(g, x + 2 + (r() * (w - 4) | 0), base - h + 3 + (r() * (h - 4) | 0), 1, 2, T === TIME.night ? '#ffd98a' : '#ffe6a8'); x += w + (r() * 3 | 0); }
}
function shell(g, P, T, st) {
  const { N, wall: Z, k, base } = P, h = P.house || N, a = P.at, S = [P.slab[0], P.slab[1]];
  // 土台
  if (P.house) { onY(g, N, 0, N, -70, 0, S[0]); onX(g, N, 0, N, -70, 0, S[1]); for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const u = .55 + i * 1.4, z = -14 - r * 20, lit = (i * 3 + r) % 4 < 2; onY(g, N, u, u + .75, z - 11, z, T === TIME.day ? '#a9dbe6' : lit ? '#ffd98a' : '#4a4a80'); onX(g, N, u, u + .75, z - 11, z, T === TIME.day ? '#85bfd2' : lit ? '#efb95f' : '#3c3c6c'); } onY(g, N, 0, N, -5, 0, '#fff2dc'); onX(g, N, 0, N, -5, 0, '#dccabb'); }
  else { onY(g, N, -.2, N, -10, 0, S[0]); onX(g, N, -.2, N, -10, 0, S[1]); onY(g, N, -.2, N, -2, 0, light(S[0], .35)); onX(g, N, -.2, N, -2, 0, light(S[1], .25)); }
  if (P.house) { flat(g, 0, 0, N, N, 0, '#9fb7c2'); for (let i = 0; i < N; i += .5) flat(g, 0, i, N, i + .06, 0, '#8ba5b3'); }
  // 床板
  for (let i = 0; i * .5 < h; i++) { const x = i * .5; flat(g, x, 0, Math.min(h, x + .5), h, 0, P.floor[i % 2]); for (let j = i % 3 * .7 + .6; j < h; j += 2.1) flat(g, x, j, Math.min(h, x + .5), j + .07, 0, dark(P.floor[1], .14)); }
  // 壁
  onY(g, 0, 0, h, 0, Z, k[0]); onX(g, 0, 0, h, 0, Z, k[1]); onY(g, 0, 0, h, 0, 13, base[0]); onX(g, 0, 0, h, 0, 13, base[1]); onY(g, 0, 0, h, 13, 14, '#fff6e2'); onX(g, 0, 0, h, 13, 14, '#f3e3cd');
  flat(g, -.2, -.2, h, 0, Z, '#fffaf0'); flat(g, -.2, 0, 0, h, Z, '#fffaf0'); onX(g, h, -.2, 0, 0, Z, dark(k[1], .12)); onY(g, h, -.2, 0, 0, Z, k[0]);
  // 窓
  const [w0, w1] = a.win; onY(g, 0, w0 - .1, w1 + .1, 17, Z - 5, '#fffdf5'); for (let i = 0; i < 6; i++) { const z = (Z - 26) / 6; onY(g, 0, w0, w1, 19 + i * z, 19 + (i + 1) * z, mix(T.pane[1], T.pane[0], i / 5)); }
  onY(g, 0, w0, w0 + .4, 19, 27, T.town); onY(g, 0, w0 + .5, w0 + .8, 19, 31, T.near); onY(g, 0, w1 - .5, w1 - .1, 19, 26, T.near);
  const m = (w0 + w1) / 2; onY(g, 0, m - .04, m + .04, 17, Z - 5, '#fffdf5'); onY(g, 0, w0 - .22, w0 + .06, 16, Z - 4, '#f0937a'); onY(g, 0, w1 - .06, w1 + .22, 16, Z - 4, '#f0937a');
  // 左の壁
  if (st.has('board')) { const [y0, y1] = a.board; onX(g, 0, y0, y1, 18, Z - 7, '#a9b3bd'); onX(g, 0, y0 + .07, y1 - .07, 19, Z - 8, '#ffffff'); const q = (y1 - y0) / 6; onX(g, 0, y0 + q, y0 + 2 * q, Z - 17, Z - 12, '#ffcf5c'); onX(g, 0, y0 + 3 * q, y0 + 4.4 * q, Z - 17, Z - 12, '#6fc7b4'); onX(g, 0, y0 + q, y0 + 4 * q, 24, 25, '#e8705f'); onX(g, 0, y0 + q, y0 + 3 * q, 21, 22, '#8893a5'); }
  { const y = a.poster; onX(g, 0, y, y + .7, 23, Z - 8, '#3f8fb0'); onX(g, 0, y + .15, y + .55, 26, 31, '#ffcf5c'); }
  // 敷物と日なた
  const [rx, ry, rX, rY] = a.rug; flat(g, rx, ry, rX, rY, 0, P.rug[0]); flat(g, rx + .15, ry + .15, rX - .15, rY - .15, 0, P.rug[1]); flat(g, rx + .27, ry + .27, rX - .27, rY - .27, 0, P.rug[0]);
  if (T.sun) { g.globalAlpha = .28; poly(g, [iso(w0 + .1, .5), iso(m - .1, .5), iso(m + 1, 2.6), iso(w0 + 1.2, 2.6)], T.sun); poly(g, [iso(m + .1, .5), iso(w1 - .1, .5), iso(w1 + 1, 2.6), iso(m + 1.2, 2.6)], T.sun); g.globalAlpha = 1; }
}
function put(g, s, x, y, z = 0) { const [X, Y] = iso(x, y, z).map(Math.round); g.drawImage(s, X - 60, Y - 80); }
function body(g, p, pose, back, f, flip, x, y, z = 0) { const s = person(p, pose, back, f), [X, Y] = iso(x, y, z).map(Math.round); g.save(); g.translate(X, Y); if (flip) g.scale(-1, 1); g.drawImage(s, -12, -31); g.restore(); }
// 夜の明かり。照らされた所だけ、暗くする前の絵を戻す
function glow(g, P, src, x, y, z, r, a) { const [X, Y] = iso(x, y, z).map(Math.round); g.globalAlpha = a; for (const k of [1, .74, .46]) { const R = r * k | 0; for (let j = -R; j <= R; j++) { const w = Math.sqrt(R * R - j * j) * 1.5 | 0, yy = Y + j; if (w) g.drawImage(src, X - w + P.ox, yy + P.oy, w * 2, 1, X - w, yy, w * 2, 1); } } g.globalAlpha = 1; }
const stat = {}, lit = layer(200, 220);
function render(cv, id, o, me, now) { // o: {time, furn:Set, books}  me: {p, act, pos, walk, dir}
  const P = PLANS[id], T = TIME[o.time], a = P.at, g = cv.getContext('2d'), f = now * 4 | 0, st = o.furn;
  if (cv.width !== P.W || cv.height !== P.H) { cv.width = P.W; cv.height = P.H; }
  const key = id + o.time + [...st]; let s0 = stat[key];
  if (!s0) { const [c, q] = layer(P.W, P.H); backdrop(q, P, T, id); q.translate(P.ox, P.oy); shell(q, P, T, st); s0 = stat[key] = c; }
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(s0, 0, 0); g.translate(P.ox, P.oy);
  const it = [], add = (d, fn) => it.push([d, fn]), [dx, dy] = a.desk, asleep = me.act === 'rest' && !me.walk;
  add(.4, () => put(g, fur('shelf', o.books), ...a.shelf));
  add(a.bed[0] + a.bed[1] + 1.6, () => { put(g, fur('bed', +st.has('bed')), ...a.bed); if (asleep) { const [X, Y] = iso(a.bed[0] + .75, a.bed[1] + .62, 12).map(Math.round), H = me.p.hair; L(g, X - 7, Y - 9, 15, 11, '#2a2140'); L(g, X - 5, Y - 10, 11, 1, '#2a2140'); L(g, X - 5, Y - 6, 11, 7, me.p.skin); L(g, X - 5, Y - 9, 12, 5, H); L(g, X + 4, Y - 6, 3, 7, H); L(g, X - 6, Y - 8, 1, 4, H); L(g, X - 4, Y - 3, 2, 1, '#2a2140'); L(g, X, Y - 3, 2, 1, '#2a2140'); if (f % 8 < 5) { const zy = Y - 16 - f % 8; L(g, X + 9, zy, 5, 1, '#fff'); L(g, X + 12, zy + 1, 1, 1, '#fff'); L(g, X + 11, zy + 2, 1, 1, '#fff'); L(g, X + 9, zy + 3, 5, 1, '#fff'); } } });
  add(a.me[0] + a.me[1] - .3, () => put(g, fur('chair', +st.has('chair')), ...a.me));
  add(dx + dy + .9, () => {
    put(g, fur('desk', +st.has('desk')), dx, dy); put(g, fur('laptop'), dx + .3, dy + .15, 13);
    if (st.has('monitor')) put(g, fur('monitor'), dx + 1.05, dy + .2, 13);
    if (st.has('keyboard')) put(g, fur('keyboard'), dx + 1.1, dy + .5, 13);
    if (st.has('lamp')) put(g, fur('lamp'), dx + .12, dy + .5, 13);
    put(g, fur('mug'), dx + 1.88, dy + .6, 13);
  });
  if (st.has('aqua')) add(a.aqua[0] + a.aqua[1] + .7, () => { const [x, y] = a.aqua; put(g, fur('aqua'), x, y); const t = Math.sin(now * .7) * .28, [X, Y] = iso(x + .5 + t, y + .5, 20).map(Math.round), d = Math.cos(now * .7) > 0; L(g, X - 2, Y, 4, 2, '#ff7a4d'); L(g, X + (d ? -3 : 2), Y, 1, 2, '#ffb27d'); });
  if (st.has('server')) add(a.server[0] + a.server[1] + .7, () => { const [x, y] = a.server; put(g, fur('server'), x, y); for (let i = 0; i < 4; i++) { const [X, Y] = iso(x + .55, y + .7, 7 + i * 6).map(Math.round); L(g, X, Y, 1, 1, (f + i * 3) % 7 < 5 ? '#7fe0a5' : '#2d5a48'); L(g, X - 3, Y - 1, 1, 1, (f + i) % 5 < 3 ? '#ffcf5c' : '#5a4a30'); } });
  if (st.has('coffee') && a.coffee) add(a.coffee[0] + a.coffee[1] + .6, () => { put(g, fur('coffee'), ...a.coffee); const [X, Y] = iso(a.coffee[0] + .3, a.coffee[1] + .3, 30).map(Math.round); g.globalAlpha = .7; for (let i = 0; i < 3; i++) L(g, X + ((f + i) % 3 - 1), Y - i * 3 - f % 3, 1, 2, '#fff'); g.globalAlpha = 1; });
  if (st.has('plant')) add(a.plant[0] + a.plant[1], () => put(g, fur('plant'), ...a.plant));
  add(a.sit[0] + a.sit[1] - .2, () => put(g, fur('cushion'), ...a.sit));
  if (a.tree) { // 屋上
    const N = P.N, h = P.house, post = (x, y) => box(g, x, y, 0, .08, .08, 11, WT);
    add(.1, () => { for (let x = h + .3; x < N; x += .5) post(x, .02); onY(g, .06, h, N, 10, 12, '#fffaf0'); });
    add(99, () => { for (let i = .1; i < N; i += .55) { post(i, N - .1); post(N - .1, i); } onY(g, N, 0, N, 10, 12, '#fffaf0'); onX(g, N, 0, N, 10, 12, '#ddd3cc'); });
    add(a.tree[0] + a.tree[1], () => put(g, fur('tree', LEAF), ...a.tree)); add(a.bench[0] + a.bench[1] + .9, () => put(g, fur('bench'), ...a.bench));
    add(1 + 5.6, () => { const y = 5.35, A = iso(.7, y, 27), B = iso(3.7, y, 27); L(g, A[0], A[1], 2, 27, '#5a5c78'); L(g, B[0], B[1], 2, 27, '#5a5c78'); for (let i = 0; i <= 42; i++) L(g, A[0] + i | 0, A[1] + i / 2 + 2 | 0, 1, 1, '#fffaf0'); ['#ff8a6b', '#fffaf0', '#5a86cf', '#ffcf5c'].forEach((c, i) => { const x = A[0] + 5 + i * 9 | 0, yy = A[1] + 5 + i * 4.5 + (f + i & 3 ? 0 : 1) | 0; L(g, x, yy, 7, 10, dark(c, .18)); L(g, x, yy, 6, 9, c); }); });
  }
  if (!asleep) add(me.pos[0] + me.pos[1] + (me.act === 'read' && !me.walk ? .1 : 0), () => { const [x, y] = me.pos; if (me.walk) body(g, me.p, 'walk', me.dir[0], f % 4, me.dir[1], x, y); else if (me.act === 'read') body(g, me.p, 'read', false, 0, false, x, y, -1); else body(g, me.p, 'type', false, f, true, x, y, 5); });
  it.sort((p, q) => p[0] - q[0]).forEach(x => x[1]());
  if (T.mul) {
    const [src, q] = lit; q.drawImage(cv, 0, 0); g.globalCompositeOperation = 'multiply'; L(g, -P.ox, -P.oy, P.W, P.H, T.mul); g.globalCompositeOperation = 'source-over';
    if (P.house && o.time === 'night') for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) if ((i * 3 + r) % 4 < 2) { const u = .55 + i * 1.4, z = -14 - r * 20; onY(g, P.N, u, u + .75, z - 11, z, '#ffd27a'); onX(g, P.N, u, u + .75, z - 11, z, '#e0a44e'); }
    const n = o.time === 'night' ? .42 : .25, G = (x, y, z, r) => glow(g, P, src, x, y, z, r, n);
    if (!asleep) G(dx + .7, dy - .3, 18, 19); if (!asleep && st.has('monitor')) G(dx + 1.5, dy - .1, 18, 16);
    if (st.has('lamp') && !asleep) G(dx + .2, dy + .8, 8, 27); if (st.has('aqua')) G(a.aqua[0] + .5, a.aqua[1] + .5, 17, 17);
    if (me.act === 'read' && !me.walk) G(...a.sit, 12, 26);
  }
  const [X, Y] = asleep ? iso(a.bed[0] + .75, a.bed[1] + .5, 22) : iso(me.pos[0], me.pos[1], me.act === 'code' && !me.walk ? 34 : 29);
  return [(X + P.ox) / P.W, (Y + P.oy) / P.H];
}
