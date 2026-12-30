// ドット絵の部品。すべてコードで描く（外部素材なし）。
// 座標: x は右下へ、y は左下へ、z は上へ。1マス = 横28 x 縦14 ドット。
import type { Look } from './core/types.ts';

export type G = CanvasRenderingContext2D;
export type Canvas = HTMLCanvasElement;
export type Pt = [x: number, y: number];
export type Pt3 = [x: number, y: number, z: number];
/** 箱の色。上、左の面、右の面 */
export type Faces = readonly string[];
export type Flag = boolean | number; // 0 と 1 でもよい
/** 四角を塗る。左、上、幅、高さ、色 */
export type Rect = (x: number, y: number, w: number, h: number, c: string) => void;
/** 休憩や気分転換の動き */
export type MoveId = 'cheer' | 'sitcheer' | 'stretch' | 'dance' | 'lift' | 'guitar' | 'sip' | 'sitsip' | 'can' | 'game';
export type Pose = MoveId | 'stand' | 'walk' | 'sit' | 'type' | 'read' | 'shock' | 'fix' | 'write' | 'talk' | 'carry' | 'pour';
/** 職業の服 */
export interface Uniform {
  top: string;
  wear: number;
  pants?: string;
  phones?: number;
  glasses?: number | 'sun';
}
/** 絵にする人物 */
export interface Body {
  name: string;
  hair: string;
  style: number;
  pants: string;
  job: string;
  face?: string;
  cache: Record<string, Canvas>; // 描いた絵の控え。姿勢ごと
  wear: number;
  top: string;
  skin: string;
  eye: number;
  glasses: string;
  rim: string;
  phones?: number;
}
export type { Look };

const iso = (x: number, y: number, z = 0): Pt => [14 * (x - y), 7 * (x + y) - z];

function poly(g: G, pts: Pt[], c: string) {
  // ふちをぼかさない多角形
  g.fillStyle = c;
  const ys = pts.map((p) => p[1]),
    a = Math.ceil(Math.min(...ys) - 0.5),
    b = Math.floor(Math.max(...ys) - 0.5);
  for (let y = a; y <= b; y++) {
    const m = y + 0.5,
      xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [x1, y1] = pts[i],
        [x2, y2] = pts[(i + 1) % pts.length];
      if (y1 <= m !== y2 <= m) xs.push(x1 + ((m - y1) / (y2 - y1)) * (x2 - x1));
    }
    xs.sort((p, q) => p - q);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const l = Math.round(xs[i]),
        r = Math.round(xs[i + 1]);
      if (r > l) g.fillRect(l, y, r - l, 1);
    }
  }
}
const flat = (g: G, x0: number, y0: number, x1: number, y1: number, z: number, c: string) =>
  poly(g, [iso(x0, y0, z), iso(x1, y0, z), iso(x1, y1, z), iso(x0, y1, z)], c);
// onY: y が一定の面（右奥の壁・左手前の面） / onX: x が一定の面
const onY = (g: G, y: number, x0: number, x1: number, z0: number, z1: number, c: string) =>
  poly(g, [iso(x0, y, z1), iso(x1, y, z1), iso(x1, y, z0), iso(x0, y, z0)], c);
const onX = (g: G, x: number, y0: number, y1: number, z0: number, z1: number, c: string) =>
  poly(g, [iso(x, y0, z1), iso(x, y1, z1), iso(x, y1, z0), iso(x, y0, z0)], c);
function box(g: G, x: number, y: number, z: number, w: number, d: number, h: number, [top, left, right]: Faces) {
  onY(g, y + d, x, x + w, z, z + h, left);
  onX(g, x + w, y, y + d, z, z + h, right);
  flat(g, x, y, x + w, y + d, z + h, top);
}

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a: string, b: string, t: number) => {
  const p = rgb(a),
    q = rgb(b);
  return (
    '#' +
    p
      .map((v, i) =>
        Math.round(v + (q[i] - v) * t)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
};
const dark = (c: string, t = 0.25) => mix(c, '#1c1838', t);
const light = (c: string, t = 0.25) => mix(c, '#fff6dc', t);
function rng(s: number) {
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function layer(w: number, h: number): [Canvas, G] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function outlined(src: Canvas, col = '#2a2140') {
  // 絵のまわりに1ドットの縁
  const [m, mg] = layer(src.width, src.height);
  mg.drawImage(src, 0, 0);
  mg.globalCompositeOperation = 'source-in';
  mg.fillStyle = col;
  mg.fillRect(0, 0, m.width, m.height);
  const [o, g] = layer(src.width, src.height);
  for (const [x, y] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ] as const)
    g.drawImage(m, x, y);
  g.drawImage(src, 0, 0);
  return o;
}

/* ---------- 人物（元は DevOffice/play/art.js。職業の持ち物と、読書の姿を足した） ---------- */
// 眼鏡の色は社員ごとにばらばら。名前と見た目から決めるので、開き直しても、前の保存でも変わらない
const RIMS = ['#4877a8', '#c93f45', '#2f8a63', '#7c56b3', '#d6568f'];
const rimOf = (p: Body) => {
  let h = 7;
  for (const c of `${p.name}${p.hair}${p.top}${p.skin}`) h = (Math.imul(h, 31) + c.codePointAt(0)!) | 0;
  return RIMS[(((h ^ (h >>> 15)) >>> 3) & 0xffff) % RIMS.length];
};
const HATS: (string | number)[] = ['front', 'designer', 'infra', 'work', 'safari', 'artdir'];
// 目の形。左右の目は x=11 と 15、高さ y から2ドット
const EYES: ((R: Rect, y: number, e: string) => void)[] = [
  (R, y, e) => {
    R(11, y, 1, 2, e);
    R(15, y, 1, 2, e);
  },
  (R, y, e) => {
    for (const x of [11, 15]) {
      R(x - 1, y - 1, 2, 3, e);
      R(x - 1, y - 1, 1, 1, '#fff');
    }
  },
  (R, y, e) => {
    for (const x of [11, 15]) {
      R(x, y, 1, 1, e);
      R(x - 1, y + 1, 1, 1, e);
      R(x + 1, y + 1, 1, 1, e);
    }
  },
  (R, y, e) => {
    R(10, y + 1, 2, 1, e);
    R(15, y + 1, 2, 1, e);
  },
  (R, y, e) => {
    EYES[0](R, y, e);
    R(10, y - 1, 1, 1, e);
    R(16, y - 1, 1, 1, e);
  },
  (R, y, e) => {
    EYES[0](R, y, e);
    R(10, y + 1, 1, 1, e);
    R(16, y + 1, 1, 1, e);
  },
];
const PW = 24,
  PH = 34; // 足もとは (12, 31)
// 休憩や気分転換の動き。服の飾りより手前に、腕と持ち物を描く
interface Arms {
  T: string; // そで
  S: string; // 手
  down: (k: number) => void; // k は 0 が左、1 が右
  hip: (k: number) => void;
  out: (k: number) => void;
}
type Move = (R: Rect, b: number, A: Arms, up: (k: number) => void, f: number) => void;
const MOVES: Partial<Record<Pose, Move>> = {
  cheer(R, b, A, up) {
    up(0);
    up(1);
  },
  sitcheer(R, b, A, up) {
    up(0);
    up(1);
  },
  stretch(R, b, A, up, f) {
    up(f % 2);
    A.hip(1 - (f % 2));
  },
  dance(R, b, A, up, f) {
    if (f === 0) {
      up(0);
      A.out(1);
    } else if (f === 1) {
      up(0);
      up(1);
    } else if (f === 2) {
      up(1);
      A.out(0);
    } else {
      A.hip(0);
      A.hip(1);
    }
  },
  lift(R, b, A, up, f) {
    const y = f % 2 ? b - 8 : b - 2;
    if (f % 2) {
      up(0);
      up(1);
    } else
      for (const x of [5, 17]) {
        R(x, b, 2, 4, A.T);
        R(x, b - 1, 2, 2, A.S);
      }
    for (const x of [3, 15]) {
      R(x, y, 6, 1, '#aeb8c4');
      R(x, y - 1, 2, 3, '#4b4d6b');
      R(x + 4, y - 1, 2, 3, '#4b4d6b');
    }
  },
  guitar(R, b, A, up, f) {
    R(6, b + 1, 2, 4, A.T);
    R(16, b + 1, 2, 2, A.T);
    R(7, b + 3, 8, 5, '#d5853f');
    R(8, b + 2, 3, 1, '#d5853f');
    R(12, b + 2, 2, 1, '#d5853f');
    R(7, b + 7, 8, 1, '#a8602c');
    R(10, b + 4, 2, 2, '#4a2e26');
    R(14, b + 3, 3, 1, '#6d4433');
    R(17, b + 2, 3, 1, '#6d4433');
    R(20, b + 1, 2, 2, '#4a2e26');
    R(17, b + 2, 2, 2, A.S);
    R(9, b + 3 + (f % 2) * 2, 2, 2, A.S);
  },
  sip(R, b, A) {
    A.down(0);
    R(16, b, 2, 3, A.T);
    R(14, b - 3, 4, 4, '#fffaf0');
    R(14, b - 3, 4, 1, '#7a4a35');
    R(17, b - 1, 2, 2, A.S);
  },
  sitsip(...a) {
    MOVES.sip!(...a);
  },
  can(R, b, A) {
    A.down(0);
    R(16, b + 1, 2, 2, A.T);
    R(17, b + 3, 4, 4, '#5b9fc0');
    R(17, b + 3, 4, 1, '#8fc9e0');
    R(21, b + 4, 1, 1, '#5b9fc0');
    R(22, b + 3, 1, 1, '#5b9fc0');
    R(17, b + 1, 2, 2, A.S);
  },
  game(R, b, A, up, f) {
    R(7, b + 2, 2, 3, A.T);
    R(16, b + 2, 2, 3, A.T);
    R(9, b + 3, 7, 4, '#e8705f');
    R(11, b + 4, 3, 2, f % 2 ? '#7fe0a5' : '#bfeaff');
    R(8, b + 4, 2, 2, A.S);
    R(15, b + 4, 2, 2, A.S);
  },
};
function move(R: Rect, pose: Pose, b: number, f: number, T: string, S: string) {
  const A: Arms = {
    T,
    S,
    down: (k) => {
      R(k ? 16 : 6, b + 1, 2, 5, T);
      R(k ? 16 : 6, b + 6, 2, 2, S);
    },
    hip: (k) => {
      R(k ? 17 : 5, b + 1, 2, 4, T);
      R(k ? 15 : 7, b + 5, 2, 2, S);
    },
    out: (k) => {
      R(k ? 16 : 4, b + 1, 4, 2, T);
      R(k ? 20 : 2, b, 2, 2, S);
    },
  };
  MOVES[pose]!(
    R,
    b,
    A,
    (k) => {
      R(k ? 16 : 6, b, 2, 2, T);
      R(k ? 18 : 4, b - 4, 2, 5, T);
      R(k ? 18 : 4, b - 6, 2, 2, S);
    },
    f,
  );
}
function person(p: Body, pose: Pose, back: Flag, f: number) {
  f %= 4; // どの姿勢も4コマまで。絵を使い回して、開きっぱなしでも増え続けないようにする
  const key = pose + back + f;
  if (p.cache[key]) return p.cache[key];
  const [c, g] = layer(PW, PH),
    R: Rect = (x, y, w, h, col) => {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    };
  const sit =
      pose === 'type' ||
      pose === 'sit' ||
      pose === 'read' ||
      pose === 'shock' ||
      pose === 'game' ||
      pose === 'sitcheer' ||
      pose === 'sitsip',
    walk = pose === 'walk' || pose === 'carry' || pose === 'dance';
  const T = p.top,
    Td = dark(T),
    S = p.skin,
    Sd = mix(S, '#a5483f', 0.28),
    H = p.hair,
    Hd = dark(H, 0.35),
    Hl = light(H, 0.2);
  const by = walk && f % 2 ? 1 : 0; // 歩くときの上下
  // 足
  if (!sit) {
    const P = p.pants,
      L = walk
        ? [
            [0, 0],
            [-2, 1],
            [0, 0],
            [2, -1],
          ][f]
        : [0, 0];
    const leg = (x: number, up: number, col: string) => {
      R(x, 25, 3, 5 - up, col);
      R(x, 29 - up, back ? 3 : 4, 2, '#f1ead8');
    };
    leg(8 + L[0], f === 1 && walk ? 1 : 0, dark(P));
    leg(13 - L[0], f === 3 && walk ? 1 : 0, P);
  } else R(8, 25, 8, 2, dark(p.pants));
  // 胴
  const b = 17 - by;
  R(8, b, 8, 9, T);
  R(8, b, 2, 9, Td);
  R(8, b + 8, 8, 1, Td);
  if (!back) {
    if (p.wear === 0) {
      R(11, b, 1, 3, light(T, 0.6));
      R(14, b, 1, 3, light(T, 0.6));
      R(11, b + 5, 4, 2, Td);
    }
    if (p.wear === 1) {
      R(12, b, 1, 4, '#fff6dc');
      R(11, b + 4, 3, 3, '#fff6dc');
      R(12, b + 5, 1, 1, '#e8705f');
    }
    if (p.wear === 2) {
      R(8, b + 2, 8, 1, light(T, 0.5));
      R(8, b + 5, 8, 1, light(T, 0.5));
    }
    if (p.wear === 3) {
      R(11, b, 3, 8, '#f7f1e0');
      R(12, b + 1, 1, 5, Td);
    }
    if (p.wear === 5) {
      R(11, b, 3, 9, '#fff6dc');
      R(10, b, 1, 9, Td);
      R(14, b + 3, 1, 1, light(T, 0.7));
      R(14, b + 6, 1, 1, light(T, 0.7));
    }
  } else if (p.wear === 0) {
    R(9, b, 6, 3, Td);
  } else if (p.wear === 2) {
    R(8, b + 2, 8, 1, light(T, 0.5));
    R(8, b + 5, 8, 1, light(T, 0.5));
  }
  if (p.wear === 4) {
    R(8, b, 8, 3, '#fff6dc');
    R(9, b, 1, 3, T);
    R(14, b, 1, 3, T);
    if (!back) {
      R(9, b + 3, 1, 1, '#ffd87a');
      R(14, b + 3, 1, 1, '#ffd87a');
      R(11, b + 5, 3, 2, Td);
    }
  }
  if (p.wear === 6) {
    R(7, b + 6, 10, sit ? 3 : 5, T);
    R(7, b + (sit ? 8 : 10), 10, 1, light(T, 0.5));
    R(7, b + 6, 2, sit ? 2 : 4, Td);
    if (!back) R(11, b, 3, 1, '#fff6dc');
  }
  // 頭
  const h = 6 - by;
  const hat = HATS.includes(p.job); // 帽子の上に髪が突き出ないようにする
  if (p.style === 8)
    for (const x of [4, 17]) {
      R(x, h + 4, 3, 9, H);
      R(x, h + 4, 3, 1, '#ff8f7d');
      R(x + 1, h + 13, 1, 1, H);
    }
  if (p.style === 1 || p.style === 3) R(6, h + 3, 12, 9, Hd); // うしろ髪
  if (p.style === 3) R(5, h + 5, 2, 9, H); // 結び髪
  R(8, h, 8, 11, S);
  R(7, h + 1, 10, 9, S);
  R(7, h + 2, 1, 7, Sd);
  R(8, h + 10, 8, 1, Sd);
  if (!back) {
    const eyes = () => EYES[p.eye || 0](R, h + 6, '#2a2140');
    eyes();
    R(10, h + 8, 1, 1, mix(S, '#ee6b66', 0.5));
    R(16, h + 8, 1, 1, mix(S, '#ee6b66', 0.5));
    if (pose === 'shock') R(13, h + 8, 1, 2, '#7a2c35');
    R(7, h, 10, 3, H);
    R(6, h + 2, 3, 5, H);
    R(8, h - 1, 8, 1, Hl);
    R(9, h + 3, 3, 1, H);
    R(14, h + 3, 2, 1, H);
    R(7, h + 2, 1, 5, Hd);
    if (p.glasses && p.job !== 'ai') {
      // 丸眼鏡。縁は目より明るくして、目とつながって見えないようにする
      const F = p.rim || rimOf(p),
        G = mix(S, '#ffffff', 0.4),
        k = p.glasses;
      if (k === 'sun') {
        R(9, h + 5, 9, 1, F);
        for (const x of [9, 14]) {
          R(x, h + 6, 4, 2, '#23213a');
          R(x + 1, h + 6, 1, 1, '#7d86b5');
          R(x + 1, h + 8, 2, 1, '#23213a');
        }
      } else {
        for (const x of [10, 14]) {
          R(x, h + 6, 3, 2, G);
          R(x, h + 5, 3, 1, F);
          R(x, h + 8, 3, 1, F);
          R(x - 1, h + 6, 1, 2, F);
        }
        if (k === 'square') {
          R(9, h + 5, 9, 1, F);
          R(9, h + 8, 4, 1, F);
          R(13, h + 8, 5, 1, F);
          R(17, h + 5, 1, 4, F);
        }
        eyes();
      }
    }
  } else {
    R(7, h, 10, 8, H);
    R(6, h + 2, 1, 5, H);
    R(8, h - 1, 8, 1, Hl);
    R(8, h + 8, 8, 1, Hd);
    R(7, h + 1, 1, 7, Hd);
  }
  if (p.style === 1) {
    R(6, h + 2, 2, 8, H);
    if (back) R(7, h + 7, 10, 4, H);
  }
  if (p.style === 7) {
    R(6, h + 2, 2, 8, H);
    R(16, h + 2, 2, 8, H);
    R(6, h + 9, 2, 1, Hd);
    R(16, h + 9, 2, 1, Hd);
    if (back) R(7, h + 7, 10, 3, H);
  }
  if (p.style === 2 && !hat)
    for (const x of [7, 10, 13, 16]) {
      R(x, h - 2, 2, 3, H);
      R(x, h - 3, 1, 1, H);
    }
  if (p.style === 4 && hat) R(4, h + 6, 3, 3, H);
  if (p.style === 4 && !hat) {
    R(10, h - 4, 5, 4, H);
    R(10, h - 4, 4, 1, Hl);
  }
  if (p.style === 5) {
    R(6, h - 1, 12, 4, T);
    R(7, h - 2, 10, 1, T);
    R(6, h + 2, 12, 1, Td);
    R(11, h - 4, 3, 2, light(T, 0.5));
  }
  if (p.style === 6 && hat) {
    R(4, h + 2, 3, 7, H);
    R(17, h + 2, 2, 7, H);
    R(5, h + 9, 2, 1, H);
    if (back) R(6, h, 12, 9, H);
  }
  if (p.style === 6 && !hat) {
    R(6, h - 3, 12, 6, H);
    R(5, h, 3, 6, H);
    R(8, h - 4, 8, 1, H);
    for (const [x, y] of [
      [7, -2],
      [11, -3],
      [15, -1],
      [9, 0],
      [13, 0],
    ] as const)
      R(x, h + y, 1, 1, Hl);
    if (back) R(6, h, 12, 9, H);
  }
  if (p.phones) {
    R(8, h - 2, 8, 1, '#f4f1e4');
    R(back ? 16 : 6, h + 4, 2, 4, '#ff6f5e');
    if (back) R(6, h + 4, 2, 4, '#ff6f5e');
  }
  // 腕
  const arm = (x: number, y: number, w: number, hh: number, hx: number, hy: number) => {
    R(x, y, w, hh, Td);
    R(hx, hy, 2, 2, S);
  };
  if (MOVES[pose]) {
  } else if (pose === 'type' || pose === 'fix') {
    const k = f % 2;
    if (back) {
      arm(6, b + 1, 2, 5, 6, b + 5 - k);
      arm(16, b + 1, 2, 5, 16, b + 4 + k);
    } else {
      R(9, b + 3, 3, 2, Td);
      R(15, b + 2, 2, 3, Td);
      R(11, b + 5 - k, 2, 2, S);
      R(16, b + 4 + k, 2, 2, S);
    }
  } else if (pose === 'shock') {
    arm(5, b - 3, 2, 5, 5, b - 5);
    arm(17, b - 3, 2, 5, 17, b - 5);
  } else if (pose === 'write') {
    arm(6, b + 1, 2, 6, 6, b + 7);
    const k = f % 2;
    arm(16, b - 3 - k, 2, 6, 17, b - 5 - k);
    R(18, b - 7 - k, 1, 3, '#e8705f');
  } else if (pose === 'talk') {
    arm(6, b + 1, 2, 6, 6, b + 7);
    if (f % 2) {
      R(16, b + 1, 2, 2, Td);
      R(18, b - 1, 2, 2, S);
    } else arm(16, b + 1, 2, 5, 17, b + 5);
  } else if (pose === 'carry' || pose === 'pour') {
    arm(6, b + 1, 2, 6, 6, b + 7);
    R(15, b + 2, 3, 2, Td);
    R(18, b + 1, 1, 2, S);
    if (!back || pose === 'carry') {
      R(18, b - 1, 4, 4, '#fffaf0');
      R(18, b - 1, 4, 1, '#7a4a35');
    }
  } else {
    const s = walk ? [0, 1, 0, -1][f] : 0;
    arm(6, b + 1, 2, 5 + s, 6, b + 6 + s);
    arm(16, b + 1, 2, 5 - s, 16, b + 6 - s);
  }
  gear(R, p, h, b, back, pose, S, f);
  if (MOVES[pose]) move(R, pose, b, f, Td, S);
  return (p.cache[key] = outlined(c));
}

/* ---------- 家具 ---------- */
// 家具の絵は原点 (60,80) に iso(0,0) が来る
function piece(draw: (g: G) => void) {
  const [c, g] = layer(130, 130);
  g.translate(60, 80);
  draw(g);
  return outlined(c, '#3a2c46');
}
const WOOD = ['#e6b67c', '#b97f52', '#9a6443'],
  WHITE = ['#fbf6e8', '#d9d3cf', '#b9b4bb'],
  INK = ['#5a5c78', '#3d3f5a', '#2f3048'];

// 職業ごとの帽子や持ち物。p.job で決まる
const JOB: Record<string, Uniform> = {
  none: { top: '#3d5a8c', wear: 3 },
  front: { top: '#e2663f', wear: 0 },
  designer: { top: '#34343f', wear: 2 },
  deseng: { top: '#f3f1e6', wear: -1 },
  back: { top: '#2b8068', wear: 0, phones: 1, glasses: 1 },
  infra: { top: '#587f9b', wear: -1 },
  qa: { top: '#5fa877', wear: 3, glasses: 1 },
  ai: { top: '#f1f3f6', wear: -1 },
  lead: { top: '#3a4152', wear: -1 },
  // 31歳の2段階目
  fullstack: { top: '#e2663f', wear: -1 },
  mobile: { top: '#2f9c95', wear: 0 },
  artdir: { top: '#2c2a38', wear: -1, pants: '#2c2a38' },
  pdm: { top: '#7c5fae', wear: 5 },
  creative: { top: '#e58aa5', wear: -1, pants: '#4a7fb5' },
  dsys: { top: '#4a7fb5', wear: 4, pants: '#4a7fb5' },
  arch: { top: '#6b5a48', wear: 3 },
  dataeng: { top: '#3f8fb0', wear: -1 },
  sre: { top: '#d9613c', wear: -1, phones: 1 },
  cloud: { top: '#a9cfe6', wear: 0 },
  sec: { top: '#2b2d3c', wear: 3, glasses: 'sun', pants: '#2b2d3c' },
  sdet: { top: '#5fa877', wear: 0 },
  research: { top: '#f1f3f6', wear: -1, glasses: 1 },
  aiprod: { top: '#6b55b3', wear: -1 },
  cto: { top: '#26324f', wear: 3, pants: '#26324f' },
  em: { top: '#a9714d', wear: 5 },
  work: { top: '#5d7f8c', wear: -1 },
  safari: { top: '#c9a468', wear: -1 }, // 称号のごほうびの服
  senior: { top: '#5aa876', wear: 3, glasses: 1 },
  boss: { top: '#4b5672', wear: 3, glasses: 1 },
};
// 2段階目の服の飾り
const GEAR: Record<string, (R: Rect, h: number, b: number, back: Flag) => void> = {
  fullstack(R, h, b, back) {
    R(12, b, 4, 9, '#2b8068');
    R(12, b, 1, 9, '#fff6dc');
    R(8, b + 7, 8, 2, '#7d5a48');
    if (!back) {
      R(9, b + 6, 1, 3, '#cfd6de');
      R(14, b + 6, 1, 3, '#f3c03f');
    }
  },
  mobile(R, h, b, back) {
    if (!back) {
      R(10, b, 1, 4, '#2a2140');
      R(15, b, 1, 4, '#2a2140');
      R(11, b + 3, 4, 5, '#2a2140');
      R(12, b + 4, 2, 3, '#8fe3f0');
    }
    R(6, h + 2, 12, 2, '#f3c03f');
    R(6, h + 2, 12, 1, '#ffdc78');
  },
  artdir(R, h, b, back) {
    R(5, h - 2, 12, 4, '#2c2a38');
    R(7, h - 3, 9, 1, '#4b4860');
    R(12, h - 4, 1, 1, '#2c2a38');
    R(8, b, 8, 2, '#d8433c');
    R(back ? 9 : 13, b + 2, 2, 5, '#d8433c');
    R(back ? 9 : 13, b + 6, 2, 1, '#f0695c');
  },
  pdm(R, h, b, back) {
    if (back) return;
    R(8, b + 2, 3, 3, '#ffd95c');
    R(14, b + 5, 3, 3, '#ff9fb0');
    R(8, b + 6, 2, 2, '#8fe0b0');
    R(9, b + 3, 1, 1, '#a8641c');
  },
  creative(R, h, b, back) {
    for (const [x, y, c] of [
      [8, 1, '#ffd95c'],
      [13, 0, '#6fd0c0'],
      [10, 4, '#fff6dc'],
      [14, 5, '#7c5fae'],
      [8, 7, '#4a7fb5'],
      [12, 7, '#ffd95c'],
    ] as const)
      R(x, b + y, 2, 2, c);
    R(16, h, 3, 1, '#ffd95c');
    R(17, h - 1, 1, 3, '#ffd95c');
  },
  dsys(R, h, b, back) {
    if (back) return;
    for (const [x, y, c] of [
      [10, 4, '#ffcf5c'],
      [13, 4, '#ff8f7d'],
      [10, 6, '#8fe0b0'],
      [13, 6, '#fff6dc'],
    ] as const)
      R(x, b + y, 2, 1, c);
    R(14, h + 3, 4, 1, '#ffcf5c');
  },
  arch(R, h, b, back) {
    for (let i = 0; i < 6; i++)
      R(18 - (back ? 2 * i : 0) + (back ? 0 : i % 2), b - 5 + i * (back ? 2 : 1), 3, 2, i % 5 ? '#4f86bd' : '#dbe9f5');
    R(7, b + 7, 2, 4, '#6b5a48');
    R(15, b + 7, 2, 4, '#6b5a48');
  },
  dataeng(R, h, b, back) {
    if (!back) {
      R(9, b + 5, 1, 3, '#ffcf5c');
      R(11, b + 3, 1, 5, '#8fe0b0');
      R(13, b + 4, 1, 4, '#ff8f7d');
      R(15, b + 1, 1, 7, '#fff6dc');
    }
    R(6, h + 2, 12, 1, '#26324f');
    if (!back) {
      R(12, h + 1, 3, 3, '#26324f');
      R(13, h + 2, 1, 1, '#fff2a8');
    }
  },
  sre(R, h, b, back) {
    R(8, b, 8, 1, '#2a2d40');
    R(8, b + 7, 8, 2, '#2a2d40');
    if (!back) {
      R(12, b, 1, 8, '#ffdc78');
      R(9, b + 3, 2, 2, '#2a2d40');
      R(9, b + 3, 1, 1, '#7fe0a5');
    }
  },
  cloud(R, h, b, back) {
    const y = h - 6;
    R(8, y + 1, 8, 2, '#fff');
    R(10, y, 4, 1, '#fff');
    R(8, y + 3, 8, 1, '#bcd6ea');
    if (!back) {
      R(10, b + 4, 4, 2, '#fff');
      R(11, b + 3, 2, 1, '#fff');
    }
  },
  sec(R, h, b, back) {
    if (!back) {
      R(12, b + 1, 1, 6, '#0f101a');
      R(14, b + 2, 2, 2, '#f3c03f');
      R(14, b + 4, 1, 1, '#f3c03f');
    }
    R(back ? 17 : 6, h + 5, 1, 4, '#f4f1e4');
  },
  sdet(R, h, b, back) {
    R(17, b - 5, 5, 4, '#cfd6de');
    R(19, b - 7, 1, 2, '#8893a5');
    R(19, b - 7, 1, 1, '#ff6f5e');
    if (!back) {
      R(18, b - 4, 1, 1, '#2f8a63');
      R(20, b - 4, 1, 1, '#2f8a63');
    }
    R(17, b - 1, 5, 1, '#8893a5');
  },
  research(R, h, b, back) {
    R(7, b + 7, 10, 4, '#f1f3f6');
    R(7, b + 7, 1, 4, '#c5c9d6');
    if (!back) {
      R(11, b, 3, 11, '#8a74cf');
      R(12, b, 1, 4, '#fff6dc');
      R(14, b + 3, 2, 1, '#c5c9d6');
      R(15, b + 1, 1, 3, '#7fe0a5');
    }
  },
  aiprod(R, h, b, back) {
    R(6, h, 12, 3, '#3a2f66');
    if (!back) {
      R(8, h, 9, 2, '#8fe3f0');
      R(8, h, 4, 1, '#e4fbff');
      R(11, b, 3, 9, '#fff6dc');
      R(9, b + 4, 1, 1, '#8fe3f0');
      R(15, b + 4, 1, 1, '#8fe3f0');
    }
  },
  cto(R, h, b, back) {
    R(5, b + 1, 2, 12, '#b5433c');
    R(17, b + 1, 2, 12, '#8f2f33');
    if (back) {
      R(7, b, 10, 13, '#b5433c');
      R(7, b + 12, 10, 1, '#f3c03f');
    } else {
      R(12, b + 1, 1, 6, '#f3c03f');
      R(9, b + 2, 1, 1, '#f3c03f');
    }
    R(8, b, 8, 1, '#f3c03f');
  },
  em(R, h, b, back) {
    if (back) return;
    R(8, b + 1, 3, 3, '#ff8f7d');
    R(9, b + 2, 1, 1, '#ffe9a0');
    R(8, b + 4, 1, 2, '#4f9f70');
    R(12, b + 1, 1, 4, '#4f8f8c');
  },
};
function gear(R: Rect, p: Body, h: number, b: number, back: Flag, pose: Pose, S: string, f: number) {
  const j = p.job;
  if (GEAR[j]) GEAR[j](R, h, b, back);
  if (j === 'none' && !back) {
    R(12, b + 1, 1, 5, '#e0523e');
    R(9, b + 5, 2, 2, '#fff');
  }
  if (j === 'front') {
    R(6, h - 1, 12, 4, '#f3c03f');
    R(7, h - 2, 10, 1, '#ffdc78');
    R(back ? 7 : 11, h + 3, back ? 10 : 8, 1, '#c98f24');
  }
  if (j === 'designer') {
    R(5, h - 2, 12, 4, '#d8433c');
    R(7, h - 3, 9, 1, '#f0695c');
    R(12, h - 4, 1, 1, '#d8433c');
    R(5, h + 1, 10, 1, '#a32d33');
  }
  if (j === 'deseng') {
    if (!back) {
      R(10, b + 3, 6, 6, '#3576a8');
      R(10, b, 1, 3, '#3576a8');
      R(15, b, 1, 3, '#3576a8');
      R(12, b + 5, 2, 1, '#ffd87a');
    }
    R(16, h + 1, 3, 1, '#ffcf4a');
    R(19, h, 1, 1, '#f3b59a');
  }
  if (j === 'infra') {
    R(6, h - 1, 12, 4, '#38566c');
    R(7, h - 2, 10, 1, '#5b7f97');
    if (!back) R(12, h, 3, 2, '#f3c03f');
    R(8, b + 7, 8, 1, '#f3c03f');
  }
  if (j === 'work') {
    R(6, h - 1, 12, 4, '#f3c03f');
    R(7, h - 3, 10, 2, '#ffd868');
    R(11, h - 3, 2, 5, '#fff2c4');
    R(5, h + 3, 14, 1, '#c98f24');
    R(8, b + 6, 8, 1, '#ff8a3d');
    if (back) {
      R(9, b, 1, 6, '#ff8a3d');
      R(14, b, 1, 6, '#ff8a3d');
    } else {
      R(10, b, 1, 6, '#ff8a3d');
      R(14, b, 1, 6, '#ff8a3d');
      R(12, b + 3, 2, 2, '#fff6dc');
    }
  }
  if (j === 'safari') {
    R(7, h - 3, 10, 4, '#d9b87a');
    R(7, h, 10, 1, '#7d5a48');
    R(4, h + 1, 16, 2, '#e6c98f');
    R(4, h + 3, 16, 1, '#a9844c');
    if (back) {
      R(8, b + 1, 8, 7, '#6b8a4f');
      R(9, b + 4, 6, 3, '#55703f');
    } else {
      R(10, b, 5, 2, '#d8433c');
      R(12, b + 2, 2, 2, '#d8433c');
      R(9, b + 4, 2, 2, '#a9844c');
      R(14, b + 5, 2, 2, '#a9844c');
      R(8, b + 7, 8, 1, '#7d5a48');
    }
  }
  if (j === 'qa' && !back && !MOVES[pose]) {
    R(19, b + 1, 3, 1, '#e9b23c');
    R(19, b + 5, 3, 1, '#e9b23c');
    R(18, b + 2, 1, 3, '#e9b23c');
    R(22, b + 2, 1, 3, '#e9b23c');
    R(19, b + 2, 3, 3, '#cdeef4');
    R(18, b + 6, 1, 2, '#b97b32');
  }
  if (j === 'ai') {
    if (!back) {
      R(12, b, 1, 9, '#8a74cf');
      R(9, b + 5, 2, 1, '#8a74cf');
      R(10, h + 5, 7, 3, '#8a74cf');
      R(11, h + 6, 5, 1, '#e4dcff');
    }
    R(6, h + 4, 1, 4, '#5f4aa6');
  }
  if (j === 'lead' && !back) {
    R(10, b, 5, 7, '#f0b93e');
    R(10, b, 5, 1, '#ffdc86');
  }
  if (!back && (p.face === 'happy' || p.face === 'tired')) {
    // 表情
    const e = '#2a2140',
      skip = p.glasses || j === 'ai';
    if (!skip && p.face === 'tired')
      for (const x of [11, 15]) {
        R(x - 1, h + 5, 3, 3, S);
        R(x - 1, h + 7, 2, 1, e);
      }
    if (p.face === 'happy') {
      R(12, h + 8, 3, 1, '#b5473d');
      R(13, h + 9, 1, 1, '#b5473d');
    } else {
      R(13, h + 9, 1, 1, '#9b5a4a');
      R(17, h + 3, 1, 2, '#6cc3e8');
    }
  }
  if (pose === 'read') {
    R(8, b + 2, 11, 6, '#c9493f');
    R(9, b + 1, 4, 6, '#fffaf0');
    R(14, b + 1, 4, 6, '#fffaf0');
    R(10, b + 3, 2, 1, '#a99');
    R(15, b + 3, 2, 1, '#a99');
    R(7, b + 4, 2, 2, S);
    R(18, b + 4, 2, 2, S);
    if (f) {
      R(f === 1 ? 14 : 12, b, 2, 6, '#fff');
      R(f === 1 ? 14 : 12, b, 1, 6, '#d9d0c4');
    }
  }
}
export { iso, poly, flat, onY, onX, box, mix, dark, light, rng, layer, outlined, HATS, move, person, piece, JOB };
