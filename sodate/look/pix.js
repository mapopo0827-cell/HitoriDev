// ドット絵の部品。すべてコードで描く（外部素材なし）。
// 座標: x は右下へ、y は左下へ、z は上へ。1マス = 横28 x 縦14 ドット。
const iso = (x, y, z = 0) => [14 * (x - y), 7 * (x + y) - z];

function poly(g, pts, c) { // ふちをぼかさない多角形
  g.fillStyle = c;
  const ys = pts.map(p => p[1]), a = Math.ceil(Math.min(...ys) - .5), b = Math.floor(Math.max(...ys) - .5);
  for (let y = a; y <= b; y++) {
    const m = y + .5, xs = [];
    for (let i = 0; i < pts.length; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
      if ((y1 <= m) !== (y2 <= m)) xs.push(x1 + (m - y1) / (y2 - y1) * (x2 - x1));
    }
    xs.sort((p, q) => p - q);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const l = Math.round(xs[i]), r = Math.round(xs[i + 1]);
      if (r > l) g.fillRect(l, y, r - l, 1);
    }
  }
}
const flat = (g, x0, y0, x1, y1, z, c) => poly(g, [iso(x0, y0, z), iso(x1, y0, z), iso(x1, y1, z), iso(x0, y1, z)], c);
// onY: y が一定の面（右奥の壁・左手前の面） / onX: x が一定の面
const onY = (g, y, x0, x1, z0, z1, c) => poly(g, [iso(x0, y, z1), iso(x1, y, z1), iso(x1, y, z0), iso(x0, y, z0)], c);
const onX = (g, x, y0, y1, z0, z1, c) => poly(g, [iso(x, y0, z1), iso(x, y1, z1), iso(x, y1, z0), iso(x, y0, z0)], c);
function box(g, x, y, z, w, d, h, [top, left, right]) {
  onY(g, y + d, x, x + w, z, z + h, left);
  onX(g, x + w, y, y + d, z, z + h, right);
  flat(g, x, y, x + w, y + d, z + h, top);
}

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const dark = (c, t = .25) => mix(c, '#1c1838', t);
const light = (c, t = .25) => mix(c, '#fff6dc', t);
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function layer(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }

function outlined(src, col = '#2a2140') { // 絵のまわりに1ドットの縁
  const [m, mg] = layer(src.width, src.height);
  mg.drawImage(src, 0, 0); mg.globalCompositeOperation = 'source-in'; mg.fillStyle = col; mg.fillRect(0, 0, m.width, m.height);
  const [o, g] = layer(src.width, src.height);
  for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.drawImage(m, x, y);
  g.drawImage(src, 0, 0);
  return o;
}

/* ---------- 人物（DevOffice/play/art.js から。職業の持ち物と、読書の姿を足した） ---------- */
// 眼鏡の色は社員ごとにばらばら。名前と見た目から決めるので、開き直しても、前の保存でも変わらない
const RIMS = ['#4877a8', '#c93f45', '#2f8a63', '#7c56b3', '#d6568f'];
const rimOf = p => { let h = 7; for (const c of `${p.name}${p.hair}${p.top}${p.skin}`) h = Math.imul(h, 31) + c.codePointAt(0) | 0; return RIMS[((h ^ h >>> 15) >>> 3 & 0xffff) % RIMS.length]; };
const PW = 24, PH = 34; // 足もとは (12, 31)
function person(p, pose, back, f) {
  const key = pose + back + f;
  if (p.cache[key]) return p.cache[key];
  const [c, g] = layer(PW, PH), R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const sit = pose === 'type' || pose === 'sit' || pose === 'read' || pose === 'shock', walk = pose === 'walk' || pose === 'carry';
  const T = p.top, Td = dark(T), S = p.skin, Sd = mix(S, '#a5483f', .28), H = p.hair, Hd = dark(H, .35), Hl = light(H, .2);
  const by = walk && f % 2 ? 1 : 0; // 歩くときの上下
  // 足
  if (!sit) {
    const P = p.pants, L = walk ? [[0, 0], [-2, 1], [0, 0], [2, -1]][f] : [0, 0];
    const leg = (x, up, col) => { R(x, 25, 3, 5 - up, col); R(x, 29 - up, back ? 3 : 4, 2, '#f1ead8'); };
    leg(8 + L[0], f === 1 && walk ? 1 : 0, dark(P)); leg(13 - L[0], f === 3 && walk ? 1 : 0, P);
  } else R(8, 25, 8, 2, dark(p.pants));
  // 胴
  const b = 17 - by;
  R(8, b, 8, 9, T); R(8, b, 2, 9, Td); R(8, b + 8, 8, 1, Td);
  if (!back) {
    if (p.wear === 0) { R(11, b, 1, 3, light(T, .6)); R(14, b, 1, 3, light(T, .6)); R(11, b + 5, 4, 2, Td); }
    if (p.wear === 1) { R(12, b, 1, 4, '#fff6dc'); R(11, b + 4, 3, 3, '#fff6dc'); R(12, b + 5, 1, 1, '#e8705f'); }
    if (p.wear === 2) { R(8, b + 2, 8, 1, light(T, .5)); R(8, b + 5, 8, 1, light(T, .5)); }
    if (p.wear === 3) { R(11, b, 3, 8, '#f7f1e0'); R(12, b + 1, 1, 5, Td); }
  } else if (p.wear === 0) { R(9, b, 6, 3, Td); } else if (p.wear === 2) { R(8, b + 2, 8, 1, light(T, .5)); R(8, b + 5, 8, 1, light(T, .5)); }
  // 頭
  const h = 6 - by;
  if (p.style === 1 || p.style === 3) R(6, h + 3, 12, 9, Hd);             // うしろ髪
  if (p.style === 3) R(5, h + 5, 2, 9, H);                                // 結び髪
  R(8, h, 8, 11, S); R(7, h + 1, 10, 9, S); R(7, h + 2, 1, 7, Sd); R(8, h + 10, 8, 1, Sd);
  if (!back) {
    R(11, h + 6, 1, 2, '#2a2140'); R(15, h + 6, 1, 2, '#2a2140');
    R(10, h + 8, 1, 1, mix(S, '#ee6b66', .5)); R(16, h + 8, 1, 1, mix(S, '#ee6b66', .5));
    if (pose === 'shock') R(13, h + 8, 1, 2, '#7a2c35');
    R(7, h, 10, 3, H); R(6, h + 2, 3, 5, H); R(8, h - 1, 8, 1, Hl); R(9, h + 3, 3, 1, H); R(14, h + 3, 2, 1, H); R(7, h + 2, 1, 5, Hd);
    if (p.glasses) { // 丸眼鏡。縁は目より明るくして、目とつながって見えないようにする
      const F = rimOf(p), G = mix(S, '#ffffff', .4);
      for (const x of [10, 14]) { R(x, h + 6, 3, 2, G); R(x + 1, h + 6, 1, 2, '#2a2140'); R(x, h + 5, 3, 1, F); R(x, h + 8, 3, 1, F); R(x - 1, h + 6, 1, 2, F); }
    }
  } else { R(7, h, 10, 8, H); R(6, h + 2, 1, 5, H); R(8, h - 1, 8, 1, Hl); R(8, h + 8, 8, 1, Hd); R(7, h + 1, 1, 7, Hd); }
  if (p.style === 1) { R(6, h + 2, 2, 8, H); if (back) R(7, h + 7, 10, 4, H); }
  if (p.style === 2) for (const x of [7, 10, 13, 16]) { R(x, h - 2, 2, 3, H); R(x, h - 3, 1, 1, H); }
  if (p.style === 4) { R(10, h - 4, 5, 4, H); R(10, h - 4, 4, 1, Hl); }
  if (p.style === 5) { R(6, h - 1, 12, 4, T); R(7, h - 2, 10, 1, T); R(6, h + 2, 12, 1, Td); R(11, h - 4, 3, 2, light(T, .5)); }
  if (p.style === 6) { R(6, h - 3, 12, 6, H); R(5, h, 3, 6, H); R(8, h - 4, 8, 1, H); for (const [x, y] of [[7, -2], [11, -3], [15, -1], [9, 0], [13, 0]]) R(x, h + y, 1, 1, Hl); if (back) R(6, h, 12, 9, H); }
  if (p.phones) { R(8, h - 2, 8, 1, '#f4f1e4'); R(back ? 16 : 6, h + 4, 2, 4, '#ff6f5e'); if (back) R(6, h + 4, 2, 4, '#ff6f5e'); }
  // 腕
  const arm = (x, y, w, hh, hx, hy) => { R(x, y, w, hh, Td); R(hx, hy, 2, 2, S); };
  if (pose === 'type' || pose === 'fix') { const k = f % 2; if (back) { arm(6, b + 1, 2, 5, 6, b + 5 - k); arm(16, b + 1, 2, 5, 16, b + 4 + k); } else { R(9, b + 3, 3, 2, Td); R(15, b + 2, 2, 3, Td); R(11, b + 5 - k, 2, 2, S); R(16, b + 4 + k, 2, 2, S); } }
  else if (pose === 'shock') { arm(5, b - 3, 2, 5, 5, b - 5); arm(17, b - 3, 2, 5, 17, b - 5); }
  else if (pose === 'write') { arm(6, b + 1, 2, 6, 6, b + 7); const k = f % 2; arm(16, b - 3 - k, 2, 6, 17, b - 5 - k); R(18, b - 7 - k, 1, 3, '#e8705f'); }
  else if (pose === 'talk') { arm(6, b + 1, 2, 6, 6, b + 7); if (f % 2) { R(16, b + 1, 2, 2, Td); R(18, b - 1, 2, 2, S); } else arm(16, b + 1, 2, 5, 17, b + 5); }
  else if (pose === 'carry' || pose === 'pour') { arm(6, b + 1, 2, 6, 6, b + 7); R(15, b + 2, 3, 2, Td); R(18, b + 1, 1, 2, S); if (!back || pose === 'carry') { R(18, b - 1, 4, 4, '#fffaf0'); R(18, b - 1, 4, 1, '#7a4a35'); } }
  else { const s = walk ? [0, 1, 0, -1][f] : 0; arm(6, b + 1, 2, 5 + s, 6, b + 6 + s); arm(16, b + 1, 2, 5 - s, 16, b + 6 - s); }
  gear(R, p, h, b, back, pose, S);
  return p.cache[key] = outlined(c);
}

/* ---------- 家具 ---------- */
// 家具の絵は原点 (60,80) に iso(0,0) が来る
function piece(draw) { const [c, g] = layer(130, 130); g.translate(60, 80); draw(g); return outlined(c, '#3a2c46'); }
const WOOD = ['#e6b67c', '#b97f52', '#9a6443'], WHITE = ['#fbf6e8', '#d9d3cf', '#b9b4bb'], INK = ['#5a5c78', '#3d3f5a', '#2f3048'];


// 職業ごとの帽子や持ち物。p.job で決まる
const JOB = {
  none: { top: '#3d5a8c', wear: 3 }, front: { top: '#e2663f', wear: 0 }, designer: { top: '#34343f', wear: 2 }, deseng: { top: '#f3f1e6', wear: -1 },
  back: { top: '#2b8068', wear: 0, phones: 1, glasses: 1 }, infra: { top: '#587f9b', wear: -1 }, qa: { top: '#5fa877', wear: 3, glasses: 1 }, ai: { top: '#f1f3f6', wear: -1 }, lead: { top: '#3a4152', wear: -1 },
};
function gear(R, p, h, b, back, pose, S) {
  const j = p.job;
  if (j === 'none' && !back) { R(12, b + 1, 1, 5, '#e0523e'); R(9, b + 5, 2, 2, '#fff'); }
  if (j === 'front') { R(6, h - 1, 12, 4, '#f3c03f'); R(7, h - 2, 10, 1, '#ffdc78'); R(back ? 7 : 11, h + 3, back ? 10 : 8, 1, '#c98f24'); }
  if (j === 'designer') { R(5, h - 2, 12, 4, '#d8433c'); R(7, h - 3, 9, 1, '#f0695c'); R(12, h - 4, 1, 1, '#d8433c'); R(5, h + 1, 10, 1, '#a32d33'); }
  if (j === 'deseng') { if (!back) { R(10, b + 3, 6, 6, '#3576a8'); R(10, b, 1, 3, '#3576a8'); R(15, b, 1, 3, '#3576a8'); R(12, b + 5, 2, 1, '#ffd87a'); } R(16, h + 1, 3, 1, '#ffcf4a'); R(19, h, 1, 1, '#f3b59a'); }
  if (j === 'infra') { R(6, h - 1, 12, 4, '#38566c'); R(7, h - 2, 10, 1, '#5b7f97'); if (!back) R(12, h, 3, 2, '#f3c03f'); R(8, b + 7, 8, 1, '#f3c03f'); }
  if (j === 'qa' && !back) { R(19, b + 1, 3, 1, '#e9b23c'); R(19, b + 5, 3, 1, '#e9b23c'); R(18, b + 2, 1, 3, '#e9b23c'); R(22, b + 2, 1, 3, '#e9b23c'); R(19, b + 2, 3, 3, '#cdeef4'); R(18, b + 6, 1, 2, '#b97b32'); }
  if (j === 'ai') { if (!back) { R(12, b, 1, 9, '#8a74cf'); R(9, b + 5, 2, 1, '#8a74cf'); R(10, h + 5, 7, 3, '#8a74cf'); R(11, h + 6, 5, 1, '#e4dcff'); } R(6, h + 4, 1, 4, '#5f4aa6'); }
  if (j === 'lead' && !back) { R(10, b, 5, 7, '#f0b93e'); R(10, b, 5, 1, '#ffdc86'); }
  if (pose === 'read') { R(8, b + 2, 11, 6, '#c9493f'); R(9, b + 1, 4, 6, '#fffaf0'); R(14, b + 1, 4, 6, '#fffaf0'); R(10, b + 3, 2, 1, '#a99'); R(15, b + 3, 2, 1, '#a99'); R(7, b + 4, 2, 2, S); R(18, b + 4, 2, 2, S); }
}
