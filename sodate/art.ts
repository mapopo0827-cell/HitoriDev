// 絵。部屋は斜め上から見たドット絵。人物と多角形は pix.ts、ここは部屋・家具・場面。
import * as Data from './core/data.ts';
import * as Life from './core/life.ts';
import * as Sim from './core/sim.ts';
import type { ActId, Cand, CatId, EndId, FurnId, JobId, NatureId, PersonId, PlaceId, SkillId, State, TurnId } from './core/types.ts';
import type { RoomLook } from './screens/looks.ts';
import { iso, poly, flat, onY, onX, box, mix, dark, light, rng, layer, outlined, HATS, move, person, piece, JOB } from './pix.ts';
import type { Body, Canvas, Flag, G, Look, Pose, Pt, Pt3 } from './pix.ts';

export type IconId = ActId | 'off' | 'go' | 'home' | 'grow' | 'status' | 'zukan' | 'paint' | 'grip';
/** 重ねて出す画面の1枚絵 */
export type StillId = EndId | 'wedding' | 'many' | 'monday' | 'love' | 'giant' | 'hit' | 'boss' | 'wake';
type Big = boolean | number; // 絵ごとに意味が違う（人数、回数、式で話しているか）
/** 人物の絵の注文 */
export interface Figure {
  job: string;
  hair: number;
  look?: Look;
  face?: string;
  back?: boolean;
}
type Season = 'spring' | 'summer' | 'autumn' | 'winter';
type TimeId = 'day' | 'eve' | 'night';
/** 時間帯の色 */
interface Light {
  town: string;
  near: string;
  pane: string[];
  mul: string | null;
  sun: string | null;
}
/** 壁を塗る。左、右、下、上、色 */
type Face = (a: number, b: number, z: number, y: number, c: string) => void;
/** 壁一面の絵。P は壁そのもの、V は窓の外 */
interface Scene {
  at?: number; // 見本に出す所
  win?: boolean; // ふつうの窓もつける
  draw(P: Face, V: Face, T: Light, time: TimeId, season: Season): void;
}
/** 部屋の壁と床 */
interface Skin {
  N: number; // 広さ
  k: string[];
  base: string[];
  floor: string[];
  slab: string[];
  kind?: string;
  win: number[];
  scene?: Scene;
  dim?: number; // 日が差さない
}
/** 転職先の職場 */
interface Office {
  id: TurnId | 'first';
  name: string;
  skin?: Partial<Skin>;
  desk?: number;
  board?: boolean;
  jar?: number;
  sit?: number;
  granny?: number;
  glow?: number;
  scene?: Scene;
  items: [depth: number, k: PieceId, x: number, y: number, z?: number, v?: number][];
  staff: Body[];
  work: Skin;
  meet: Skin;
}
/** 家具や小物 */
type PieceId =
  | FurnId
  | 'laptop'
  | 'mug'
  | 'cushion'
  | 'vend'
  | 'copier'
  | 'sofa'
  | 'shelf'
  | 'low'
  | 'board'
  | 'screen'
  | 'papers'
  | 'kit'
  | 'table'
  | 'fridge'
  | 'boxes'
  | 'bike'
  | 'jar'
  | 'rack'
  | 'tubs'
  | 'gym'
  | 'tub'
  | 'bandai'
  | 'feeder'
  | 'food'
  | 'beer'
  | 'stage'
  | 'amp'
  | 'bench'
  | 'tree'
  | 'round';
type Variant = number | string | SkillId[];
type Piece = { draw(v?: Variant): Canvas }['draw']; // v は色違い、長さ、並べる本など
/** 奥から順に描くための予約。大きいほど手前 */
type Add = (depth: number, draw: () => void) => void;
type PlaceName =
  | 'desk'
  | 'me'
  | 'shelf'
  | 'low'
  | 'aqua'
  | 'server'
  | 'bed'
  | 'coffee'
  | 'plant'
  | 'sit'
  | 'ask'
  | 'senior'
  | 'kit'
  | 'play'
  | 'brew'
  | 'water'
  | 'fish'
  | 'habit'; // 部屋の中の居場所
type RestId = 'sleep' | 'dance' | 'stretch' | 'lift' | 'guitar' | 'game' | 'coffee' | 'water' | 'fish' | 'job';
/** いま部屋に出している人と場所 */
interface Now {
  st: State;
  act: string;
  place: string;
  go?: PlaceId | '';
  gone?: boolean; // 主人公がいない
  late?: boolean; // 職場にだれもいない時間
  still?: boolean; // 1枚絵を描いている
}
/** 部屋にいる主人公の様子 */
interface Me {
  st: State;
  look: string;
  p: Body;
  joy: Body; // 笑顔
  act: string;
  place?: string;
  pos: Pt;
  walk: Pt[] | null; // これから歩く道
  dir: number[]; // うしろ向きか、左右を返すか
  rest: string;
  brk: boolean; // 仕事の合間
  next: number;
  until: number;
  from: number;
  tap: number;
}
/** 職業ごとの動きの1コマ */
interface Frame {
  t: number;
  f: number;
  E: Dab;
  K: Dab;
  B: (pose: Pose, f: number, ok?: boolean, back?: boolean) => void;
}
type Dab = (x: number, y: number, w: number, h: number, c: string) => void;

const CATC: Record<CatId, string> = {
  dev: '#2c8078',
  data: '#3f8fb0',
  infra: '#5a6b8c',
  quality: '#5aa876',
  ai: '#8a74cf',
  design: '#e8705f',
  human: '#e9b23c',
};
const HAIRS: [color: string, style: number][] = [
  ['#2f2838', 0],
  ['#6b4030', 1],
  ['#23384a', 3],
]; // 面接で選ぶ見た目
// look: もようがえで選んだ髪と服。{ style, color, wear, top }。wear が無ければ職業の服、文字なら JOB にあるごほうびの服
const human = (job: string, h: number, face?: string, name?: string, look: Look = {}): Body => {
  const [hair, style] = HAIRS[h] || ['#8b8790', 0],
    own = typeof look.wear === 'number';
  if (typeof look.wear === 'string' && JOB[look.wear]) job = look.wear;
  return {
    name: name || 'a',
    hair: look.color || hair,
    style: look.style ?? style,
    pants: '#3a3f5e',
    job: own ? 'own' : job,
    face,
    cache: {},
    ...(own ? { wear: look.wear as number, top: look.top || '#e2663f' } : JOB[job]),
    skin: look.skin || '#f7c9a2',
    eye: look.eye || 0,
    glasses: look.glass ?? (!own && JOB[job].glasses ? glassOf(job) : ''),
    rim: look.rim || (job === 'sec' && look.glass == null ? '#23213a' : '#4877a8'),
  };
};
const glassOf = (job: string) => {
  const g = JOB[job] && JOB[job].glasses;
  return g ? (g === 1 ? 'round' : (g as string)) : '';
};
const L = (g: G, x: number, y: number, w: number, h: number, c: string) => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
};
const DK = ['#5a5c78', '#3d3f5a', '#2f3048'],
  WD = ['#e6b67c', '#b97f52', '#9a6443'],
  WT = ['#fbf6e8', '#d9d3cf', '#b9b4bb'];
const F = {
  desk: (up) =>
    piece((g) => {
      const T = up ? WT : WD,
        K = up ? ['#aeb8c4', '#8893a5', '#6c7688'] : DK;
      for (const [x, y] of [
        [0.06, 0.62],
        [1.8, 0.62],
        [1.8, 0.08],
      ] as const)
        box(g, x, y, 0, 0.13, 0.13, 11, K);
      if (!up) (onY(g, 0.7, 1.25, 1.8, 3, 11, '#8a5b41'), onY(g, 0.7, 1.46, 1.6, 7, 8, '#ffe0a8'));
      box(g, 0, 0, 11, 2, 0.8, 2, T);
      if (up) onY(g, 0.8, 1.3, 1.6, 11, 12, '#ffcf5c');
    }),
  laptop: () =>
    piece((g) => {
      box(g, 0, 0.14, 0, 0.6, 0.34, 1, ['#c9ced8', '#9aa1b2', '#858ca0']);
      box(g, 0, 0.46, 1, 0.6, 0.05, 7, ['#c9ced8', '#69708a', '#555b74']);
      L(g, ...(iso(0.3, 0.51, 5).map(Math.round) as Pt), 2, 2, '#e9f3f5');
    }),
  monitor: () =>
    piece((g) => {
      box(g, 0.3, 0.1, 0, 0.3, 0.2, 3, DK);
      box(g, 0, 0.14, 3, 0.86, 0.1, 12, DK);
      onY(g, 0.24, 0.36, 0.5, 8, 10, '#fbf6e8');
    }),
  keyboard: () =>
    piece((g) => {
      box(g, 0, 0, 0, 0.56, 0.22, 1, ['#ff9f7d', '#d5694f', '#b2503d']);
      for (let i = 0; i < 4; i++) L(g, ...(iso(0.08 + i * 0.13, 0.1, 1).map(Math.round) as Pt), 1, 1, '#fff6dc');
    }),
  lamp: () =>
    piece((g) => {
      L(g, -3, -1, 7, 2, '#3d3f5a');
      L(g, 0, -10, 1, 9, '#3d3f5a');
      L(g, -5, -13, 8, 1, '#f7c948');
      L(g, -6, -12, 10, 3, '#f0b52f');
      L(g, -5, -9, 8, 1, '#fff6c8');
    }),
  mug: () =>
    piece((g) => {
      L(g, -2, -4, 4, 4, '#e8705f');
      L(g, 2, -3, 1, 2, '#e8705f');
      L(g, -2, -4, 4, 1, '#6d3b2c');
    }),
  chair: (lux) =>
    piece((g) => {
      const C = lux ? ['#f7936a', '#d8663f', '#ae4a30'] : ['#c69a68', '#9c6f48', '#80573a'];
      box(g, -0.05, -0.05, 0, 0.1, 0.1, 6, DK);
      box(g, -0.27, -0.04, 0, 0.54, 0.08, 1, DK);
      box(g, -0.04, -0.27, 0, 0.08, 0.54, 1, DK);
      box(g, -0.32, -0.38, 7, 0.64, 0.1, lux ? 17 : 9, C);
      box(g, -0.3, -0.3, 5, 0.6, 0.6, 2, C);
    }),
  bed: (lux) =>
    piece((g) => {
      const W = lux ? ['#8a5a45', '#6d4433', '#55342a'] : WD,
        B = lux ? ['#5a86cf', '#3f64a8', '#345389'] : ['#f0a868', '#cf7f48', '#ad6438'];
      box(g, 0, 0, 0, 1.5, 0.14, lux ? 21 : 14, W);
      box(g, 0, 0.14, 2, 1.5, 2.4, 4, W);
      box(g, 0.06, 0.16, 6, 1.38, 2.32, 3, WT);
      box(g, 0.3, 0.26, 9, 0.9, 0.5, 2, ['#ffffff', '#e4dfe0', '#c9c4cf']);
      box(g, 0.02, 0.95, 6, 1.46, 1.6, 5, B);
      flat(g, 0.02, 0.95, 1.48, 1.22, 11, light(B[0], 0.6));
      if (lux)
        for (const [x, y] of [
          [0.4, 1.5],
          [1, 1.75],
          [0.5, 2.15],
          [1.15, 2.3],
        ] as const) {
          const [a, b] = iso(x, y, 11).map(Math.round);
          L(g, a - 1, b, 3, 1, '#ffe08a');
          L(g, a, b - 1, 1, 3, '#ffe08a');
        }
    }),
  plant: () =>
    piece((g) => {
      box(g, -0.22, -0.22, 0, 0.44, 0.44, 8, ['#8a5a45', '#e27a55', '#bf5a3d']);
      L(g, -1, -20, 2, 12, '#6b7a45');
      for (const [x, y, w, c] of [
        [-9, -19, 9, '#3f8a63'],
        [1, -23, 9, '#4f9f70'],
        [-7, -28, 8, '#5cb07c'],
        [-1, -32, 7, '#79c68c'],
        [2, -16, 7, '#3f8a63'],
      ] as const) {
        L(g, x, y, w, 4, c);
        L(g, x + 1, y - 1, w - 2, 1, light(c, 0.3));
        L(g, x + 1, y + 4, w - 3, 1, dark(c));
      }
    }),
  coffee: () =>
    piece((g) => {
      box(g, 0, 0, 0, 0.7, 0.6, 13, ['#f4e3c1', '#4f8f8c', '#3b7073']);
      onY(g, 0.6, 0.1, 0.6, 2, 11, '#5da19c');
      box(g, 0.1, 0.08, 13, 0.45, 0.36, 12, ['#ef8372', '#d5594c', '#b2443f']);
      onY(g, 0.44, 0.18, 0.46, 15, 20, '#4a2530');
      box(g, 0.24, 0.4, 13, 0.14, 0.1, 3, WT);
    }),
  server: () =>
    piece((g) => {
      box(g, 0, 0, 0, 0.75, 0.7, 30, DK);
      onY(g, 0.7, 0.07, 0.68, 2, 28, '#1f2036');
      for (let i = 0; i < 4; i++) onY(g, 0.7, 0.12, 0.63, 4 + i * 6, 8 + i * 6, i % 2 ? '#4b4d6b' : '#565977');
    }),
  aqua: () =>
    piece((g) => {
      box(g, 0, 0, 0, 1, 0.5, 12, WD);
      onY(g, 0.5, 0.08, 0.46, 2, 10, '#c98f60');
      onY(g, 0.5, 0.54, 0.92, 2, 10, '#c98f60');
      box(g, 0, 0, 12, 1, 0.5, 14, ['#c5f0f2', '#6cc7d6', '#4aa6bd']);
      onY(g, 0.5, 0, 1, 12, 14, '#e8cf94');
      onX(g, 1, 0, 0.5, 12, 14, '#cdb27a');
      onY(g, 0.5, 0.12, 0.18, 14, 21, '#4f9f70');
      onY(g, 0.5, 0.78, 0.84, 14, 23, '#4f9f70');
    }),
  cushion: () =>
    piece((g) => {
      box(g, -0.36, -0.36, 0, 0.72, 0.72, 3, ['#ffd98a', '#e2a94b', '#c08a36']);
    }),
} as Record<PieceId, Piece>;

F.vend = () =>
  piece((g) => {
    box(g, 0, 0, 0, 0.8, 0.7, 34, ['#f08a7a', '#d5594c', '#a83f3c']);
    onY(g, 0.7, 0.08, 0.72, 15, 31, '#fff6e2');
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 4; i++)
        onY(g, 0.7, 0.12 + i * 0.15, 0.22 + i * 0.15, 16 + r * 5, 19 + r * 5, ['#4f9f70', '#4a7fb5', '#e9b23c', '#8a5a45'][(i + r) % 4]);
    onY(g, 0.7, 0.12, 0.68, 4, 9, '#4a2530');
  });
F.copier = () =>
  piece((g) => {
    box(g, 0, 0, 0, 0.7, 0.9, 12, WT);
    onX(g, 0.7, 0.1, 0.8, 2, 5, '#b9b4bb');
    onX(g, 0.7, 0.1, 0.8, 7, 10, '#b9b4bb');
    box(g, 0.05, 0.08, 12, 0.6, 0.74, 4, DK);
    onX(g, 0.65, 0.3, 0.6, 13, 15, '#7fe0a5');
  });
F.sofa = (v: number) =>
  piece((g) => {
    const C = [
      ['#7fb3a8', '#5c948a', '#46786f'],
      ['#6d7a9c', '#525d7d', '#3f4865'],
      ['#7fa9d6', '#5a86b8', '#456c98'],
      ['#f2a65a', '#d5813c', '#b0662b'],
      ['#f3a0ad', '#d67d8d', '#b36171'],
    ][v || 0];
    box(g, 0, 0, 0, 1.7, 0.24, 14, C);
    box(g, 0, 0.24, 0, 1.7, 0.6, 6, C);
    box(g, 0, 0.24, 6, 0.2, 0.6, 4, C);
    box(g, 1.5, 0.24, 6, 0.2, 0.6, 4, C);
  });
const cacheF: Record<string, Canvas> = {},
  fur = (k: PieceId, v: number | string = 0) => cacheF[k + v] || (cacheF[k + v] = F[k](v));
// 習得したスキルが1冊ずつ並ぶ。背の高い棚に30冊、低い棚に28冊
const spine = (i: number, r: number, w: number, s: SkillId, face: (a: number, b: number, c: string, h: number) => void) =>
  face(0.1 + i * w, 0.1 + (i + 0.82) * w, s ? CATC[Data.SKILLS[s].cat] : null!, 5 + ((i * 5 + r) % 3));
F.shelf = (ids: SkillId[]) =>
  piece((g) => {
    box(g, 0, 0, 0, 1.55, 0.34, 32, WD);
    for (let r = 0; r < 3; r++) {
      const z = 2 + r * 10;
      onY(g, 0.34, 0.07, 1.48, z, z + 8, '#5b3a2c');
      for (let i = 0; i < 10; i++) {
        const s = ids[(2 - r) * 10 + i];
        if (s) spine(i, r, 0.136, s, (a, b, c, h) => onY(g, 0.34, a, b, z, z + h, c));
      }
    }
  });
F.low = (ids: SkillId[]) =>
  piece((g) => {
    box(g, 0, 0, 0, 0.34, 2.1, 17, WD);
    for (let r = 0; r < 2; r++) {
      const z = 1 + r * 8;
      onX(g, 0.34, 0.07, 2.03, z, z + 7, '#5b3a2c');
      for (let i = 0; i < 14; i++) {
        const s = ids[(1 - r) * 14 + i];
        if (s) spine(i, r, 0.137, s, (a, b, c, h) => onX(g, 0.34, a, b, z, z + h - 1, c));
      }
    }
  });
F.board = () =>
  piece((g) => {
    onY(g, 0, 0, 1.8, 0, 22, '#a9b3bd');
    onY(g, 0, 0.08, 1.72, 1, 21, '#fff');
    onY(g, 0, 0.3, 0.7, 12, 17, '#ffcf5c');
    onY(g, 0, 1, 1.45, 10, 15, '#6fc7b4');
    onY(g, 0, 0.3, 1.2, 6, 7, '#e8705f');
    onY(g, 0, 0.3, 0.9, 3, 4, '#8893a5');
  });
F.screen = () =>
  piece((g) => {
    box(g, 0.3, 0.1, 0, 0.3, 0.2, 3, DK);
    box(g, 0, 0.14, 3, 0.95, 0.1, 13, DK);
    onY(g, 0.24, 0.07, 0.88, 4, 15, '#173f4d');
    onY(g, 0.24, 0.15, 0.5, 11, 12, '#7fe0a5');
    onY(g, 0.24, 0.15, 0.7, 8, 9, '#ffcf5c');
  });
F.papers = () =>
  piece((g) => {
    box(g, 0, 0, 0, 0.5, 0.4, 2, WT);
    L(g, -2, -15, 9, 12, '#5a5c78');
    L(g, -1, -14, 7, 10, '#fffaf0');
    L(g, 0, -12, 5, 1, '#a9a3b4');
    L(g, 0, -10, 4, 1, '#a9a3b4');
    for (const [x, y] of [
      [0, -7],
      [1, -6],
      [2, -7],
      [3, -8],
      [4, -9],
    ] as const)
      L(g, x, y, 1, 2, '#dd5237');
  });
F.kit = () =>
  piece((g) => {
    box(g, 0, 0, 0, 0.6, 0.4, 7, ['#ffffff', '#ece6e2', '#cfc8cc']);
    onY(g, 0.4, 0.22, 0.38, 1, 6, '#dd5237');
    onY(g, 0.4, 0.12, 0.48, 3, 4, '#dd5237');
  });
F.table = (w: number) =>
  piece((g) => {
    for (const [x, y] of [
      [0.1, 0.8],
      [w - 0.25, 0.8],
      [w - 0.25, 0.1],
    ] as const)
      box(g, x, y, 0, 0.15, 0.15, 10, DK);
    box(g, 0, 0, 10, w, 1.1, 2, WD);
    box(g, 0.5, 0.3, 12, 0.4, 0.3, 1, WT);
    box(g, w - 1, 0.5, 12, 0.4, 0.3, 1, WT);
  });

// 時間帯。mul: 部屋全体にかける色
const TIME: Record<TimeId, Light> = {
  day: { town: '#93cfdf', near: '#6fb3c9', pane: ['#8ad4ee', '#d5f3f4'], mul: null, sun: '#fff3b8' },
  eve: { town: '#b9718f', near: '#83557f', pane: ['#f08f73', '#ffd08a'], mul: '#ffdcc4', sun: '#ffd08a' },
  night: { town: '#2b2b5c', near: '#201f47', pane: ['#1f2250', '#43478c'], mul: '#7c80c0', sun: null },
};
const timeNow = (): TimeId => {
  const h = new Date().getHours();
  return h >= 19 || h < 5 ? 'night' : h >= 16 ? 'eve' : 'day';
};
const seasonOf = (m: number) => ['winter', 'spring', 'summer', 'autumn'][Math.floor(((((m + 3) % 12) + 1) % 12) / 3)] as Season;
const LEAF: Record<Season, string> = { spring: '#f4aebd', summer: '#4f9f70', autumn: '#e08a3c', winter: '#e9eef4' };
const H = 196,
  OY = 88,
  WALL = 50; // 絵の高さ、部屋の奥の角の高さ、壁の高さ
const AT = {
  desk: [2.45, 1.45],
  me: [3.05, 1.05],
  shelf: [0.25, 0.04],
  low: [0.04, 0.55],
  aqua: [4, 0.08],
  server: [5.15, 0.1],
  bed: [0.1, 3.1],
  coffee: [5.2, 1.7],
  plant: [5.5, 3.35],
  sit: [3.7, 4],
  ask: [2.75, 4.4],
  senior: [4.05, 3],
  kit: [1.75, 3.2],
  play: [4.5, 5],
  brew: [3.65, 3.1],
  water: [4.8, 4.2],
  fish: [4.65, 2],
  habit: [2.9, 4.9],
} satisfies Record<string, Pt> as Record<PlaceName, Pt>;
const WORK: Record<string, Pt> = { me: [3.8, 0.9], ask: [4.6, 2.9], sofa: [4.85, 5.15], habit: [3.5, 3.4] }; // 職場での居場所

const SKIN: Record<'home' | 'office' | 'work', Skin> = {
  home: {
    N: 6,
    k: ['#f6e6c6', '#e6cdb0'],
    base: ['#8fc2b2', '#6fa596'],
    floor: ['#ecc592', '#e2b47e'],
    slab: ['#a8704a', '#8a583c'],
    win: [2.05, 3.75],
  },
  office: {
    N: 5.6,
    k: ['#e8eef0', '#cfdadf'],
    base: ['#8fb0c4', '#7597ad'],
    floor: ['#b9c6c9', '#adbbc0'],
    slab: ['#6f8494', '#586c7c'],
    win: [3, 5],
  },
  work: {
    N: 6,
    k: ['#eef0ea', '#d6dcd9'],
    base: ['#8fb0c4', '#7597ad'],
    floor: ['#b7c3cb', '#a9b7c1'],
    kind: 'tile',
    slab: ['#6f8494', '#586c7c'],
    win: [1.5, 4.5],
  },
};
// 壁紙の柄。face(左, 右, 下, 上, 色) で塗るので、部屋の壁にも見本にも使う
const WALLS: Record<string, (f: Face, n: number, a: number, b: number, c: string) => void> = {
  plain() {},
  stripe(f, n, a, b, c) {
    for (let i = 0; i < n; i += 0.5) f(i, Math.min(n, i + 0.24), a, b, c);
  },
  dot(f, n, a, b, c) {
    for (let r = 0, z = a + 3; z < b - 2; z += 6, r++) for (let i = r % 2 ? 0.5 : 0.15; i < n - 0.15; i += 0.7) f(i, i + 0.15, z, z + 2, c);
  },
  check(f, n, a, b, c) {
    for (let z = a; z < b; z += 7)
      for (let i = 0, j = ((z - a) / 7) % 2; i < n; i += 0.5, j++) if (j % 2) f(i, Math.min(n, i + 0.5), z, Math.min(b, z + 7), c);
  },
  brick(f, n, a, b, c) {
    for (let r = 0, z = a; z < b; z += 5, r++) {
      f(0, n, z, z + 1, c);
      for (let i = r % 2 ? 0.4 : 0.8; i < n; i += 0.8) f(i, i + 0.08, z, Math.min(b, z + 5), c);
    }
  },
  flower(f, n, a, b, c) {
    for (let r = 0, z = a + 4; z < b - 4; z += 9, r++)
      for (let i = r % 2 ? 0.8 : 0.3; i < n - 0.3; i += 1) {
        f(i - 0.08, i + 0.16, z, z + 1, c);
        f(i, i + 0.08, z - 1, z + 2, c);
      }
  },
};
const lum = (c: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
    return r * 0.3 + g * 0.59 + b * 0.11;
  },
  ink = (c: string) => (lum(c) > 150 ? dark(c, 0.12) : light(c, 0.2));
const FLOORS: Record<string, { name: string; kind?: string; floor: string[]; slab: string[] }> = {
  wood: { name: '明るい木', floor: ['#ecc592', '#e2b47e'], slab: ['#a8704a', '#8a583c'] },
  walnut: { name: 'こげ茶の木', floor: ['#a9714d', '#9b6443'], slab: ['#6d4433', '#55342a'] },
  white: { name: '白い木', floor: ['#f1ebe0', '#e4dccf'], slab: ['#b5a797', '#988a7d'] },
  tile: { name: 'タイル', kind: 'tile', floor: ['#eef2f0', '#a9c6cb'], slab: ['#7d98a3', '#647d89'] },
  tatami: { name: 'たたみ', kind: 'tatami', floor: ['#cdd19a', '#c3c88d'], slab: ['#9a7a4f', '#7f633f'] },
  carpet: { name: 'じゅうたん', kind: 'flat', floor: ['#c98f94', '#c98f94'], slab: ['#95626b', '#7a4f59'] },
};
// ごほうびの部屋。u は左の壁の手前(0)から奥の角(6)を通って右の壁の手前(12)まで。P は壁そのもの、V は窓の外（夜も部屋と一緒には暗くしない）
const TOWN: Record<TimeId, string[]> = {
  day: ['#a5cfe2', '#7eb0cb', '#5b8cae', '#d9f0f7'],
  eve: ['#d88a86', '#9b5f82', '#653f6c', '#ffd98a'],
  night: ['#383b78', '#292a5c', '#1a1a42', '#ffe08a'],
};
const sky = (V: Face, T: Light, a: number, b: number) => {
  for (let i = 0; i < 8; i++) V(0, 12, a + ((b - a) * i) / 8, a + ((b - a) * (i + 1)) / 8, mix(T.pane[1], T.pane[0], i / 7));
};
const disc = (V: Face, u: number, z: number, r: number, c: string) => {
  for (let j = -r; j < r; j++) {
    const w = Math.sqrt(r * r - (j + 0.5) ** 2) / 14;
    V(u - w, u + w, z + j, z + j + 1, c);
  }
};
const dots = (V: Face, n: number, a: number, b: number, r: () => number) => {
  for (let i = 0; i < n; i++) {
    const u = r() * 11.8,
      z = (a + r() * (b - a)) | 0;
    V(u, u + 0.08, z, z + 1, i % 4 ? '#b9c2ef' : '#ffffff');
  }
};
const SCENES: Record<string, Scene> = {
  tower: {
    at: 1,
    draw(P, V, T, time) {
      // 床から天井までのガラスと、足もとに広がる街
      const r = rng(11),
        C = TOWN[time],
        Z = WALL,
        town = (z0: number, z1: number, w0: number, w1: number, gap: number, c: string, p: number) => {
          for (let u = -r() * 0.5; u < 12;) {
            const w = w0 + r() * (w1 - w0),
              h = (z0 + r() * (z1 - z0)) | 0;
            V(Math.max(0, u), Math.min(12, u + w), 2, h, c);
            if (p)
              for (let x = u + 0.12; x < u + w - 0.1; x += 0.21)
                for (let z = 4; z < h - 2; z += 4)
                  if (x > 0 && x < 11.9 && r() < p) V(x, x + 0.09, z, z + 2, r() < 0.2 && time === 'night' ? '#9fd8ff' : C[3]);
            u += w + r() * gap;
          }
        };
      sky(V, T, 2, Z - 2);
      if (time === 'night') {
        dots(V, 26, 34, Z - 3, r);
        disc(V, 9.6, 41, 3, '#fff3c4');
      } else
        for (const [u, z] of [
          [0.6, 40],
          [3.4, 44],
          [8.6, 42],
          [10.6, 38],
        ] as const) {
          V(u, u + 0.9, z, z + 2, time === 'day' ? '#ffffff' : '#ffc9a0');
          V(u + 0.2, u + 0.65, z + 2, z + 3, time === 'day' ? '#ffffff' : '#ffc9a0');
        }
      town(17, 26, 0.4, 0.9, 0, C[0], 0);
      town(14, 33, 0.5, 0.9, 0.5, C[1], time === 'day' ? 0.45 : 0.5);
      const red = time === 'night' ? '#ff7a4d' : '#e2553f';
      for (let z = 4; z < 40; z++) {
        const w = z > 31 ? 0.04 : 0.06 + ((31 - z) / 27) ** 2 * 0.42;
        V(2.5 - w, 2.5 + w, z, z + 1, z % 7 === 5 ? '#fff0d8' : red);
      }
      V(2.36, 2.64, 22, 25, '#fff0d8');
      V(2.4, 2.6, 31, 33, '#fff0d8');
      town(6, 18, 0.7, 1.3, 0.3, C[2], time === 'day' ? 0.3 : 0.55);
      P(0, 12, 0, 2, '#dfe3ea');
      P(0, 12, Z - 2, Z, '#f4f5f8');
      for (const u of [0, 2, 4, 5.93, 8, 10, 11.93]) P(u, u + 0.07, 2, Z - 2, '#dfe3ea');
    },
  },
  sea: {
    at: 1.2,
    draw(P, V, T, time) {
      const Z = WALL,
        S = {
          day: ['#2f8fbf', '#4fb3d3', '#8fdbe3', '#f3dfb0'],
          eve: ['#8a5a8c', '#c0707f', '#f0a07a', '#dba683'],
          night: ['#1d2350', '#2a3570', '#3f4f92', '#5a5674'],
        }[time],
        r = rng(5);
      sky(V, T, 24, Z - 3);
      if (time === 'night') dots(V, 30, 28, Z - 4, r);
      disc(V, 2.25, time === 'eve' ? 27 : 38, 4, time === 'night' ? '#fff3c4' : '#ffe9a0');
      V(7.6, 9.6, 24, 27, mix(S[0], '#4f9f70', 0.4));
      V(8.1, 9, 27, 30, mix(S[0], '#4f9f70', 0.4));
      V(0, 12, 17, 24, S[0]);
      V(0, 12, 12, 17, S[1]);
      V(0, 12, 10, 12, S[2]);
      V(0, 12, 6, 10, S[3]);
      for (let i = 0; i < 34; i++) {
        const u = r() * 11.5,
          z = (12 + r() * 11) | 0;
        V(u, u + 0.3, z, z + 1, S[2]);
      }
      for (let z = 13; z < 24; z += 2) V(2 + (z % 3) * 0.06, 2.45 - (z % 4) * 0.05, z, z + 1, '#ffe9a0');
      V(4.9, 5.5, 22, 24, '#fffaf0');
      V(5.15, 5.2, 24, 32, '#7d5a48');
      for (let i = 0; i < 6; i++) V(5.2, 5.2 + (6 - i) * 0.07, 25 + i, 26 + i, '#fffaf0');
      for (const u of [1.4, 10.7]) {
        for (let i = 0; i < 24; i++) V(u + i * 0.012, u + 0.13 + i * 0.012, 8 + i, 9 + i, '#8a6244');
        for (const [a, z, w] of [
          [-0.6, 30, 0.6],
          [-0.45, 33, 0.6],
          [0.2, 34, 0.65],
          [0.35, 31, 0.7],
          [-0.05, 35, 0.5],
        ] as const) {
          V(u + a + 0.25, u + a + 0.25 + w, z, z + 2, time === 'night' ? '#2c5a5c' : '#4f9f70');
        }
      }
      P(0, 12, 0, 6, '#f3f1ec');
      P(0, 12, 5, 6, '#cfd8da');
      P(0, 12, Z - 3, Z, '#fbfaf6');
      for (const u of [0, 2.9, 5.85, 9, 11.85]) P(u, u + 0.15, 6, Z - 3, '#fbfaf6');
    },
  },
  garden: {
    at: 1,
    draw(P, V, T, time, season) {
      // 左は庭、右は障子
      const Z = WALL,
        n = time === 'night',
        q = (c: string) => (n ? dark(c, 0.5) : c),
        leaf = q(LEAF[season]),
        G = q(season === 'winter' ? '#e4ebef' : '#7fae6b'),
        r = rng(3);
      for (let i = 0; i < 6; i++) V(0, 6, 18 + i * 5, 23 + i * 5, mix(T.pane[1], T.pane[0], i / 5));
      if (n) disc(V, 1, 41, 3, '#fff3c4');
      V(0, 6, 5, 21, q('#5b8a5c'));
      for (let u = 0; u < 6; u += 0.5) V(u, u + 0.3, 21, 23, q('#5b8a5c'));
      V(0, 6, 5, 13, G);
      V(0.5, 1.9, 6, 10, q('#6fb6cf'));
      V(0.7, 1.3, 8, 9, q('#c5e8f0'));
      V(2.75, 2.95, 9, 27, q('#6b4a3a'));
      V(2.4, 3.3, 24, 26, q('#6b4a3a'));
      for (const [u, z, w, h] of [
        [1.9, 26, 0.9, 7],
        [2.5, 31, 1, 7],
        [3, 26, 0.8, 6],
        [2.2, 36, 0.8, 4],
      ] as const) {
        V(u, u + w, z, z + h, leaf);
        V(u + 0.1, u + w - 0.2, z + h - 2, z + h, light(leaf, 0.3));
      }
      for (let i = 0; i < 12; i++) {
        const u = 1.8 + r() * 2.2;
        V(u, u + 0.1, (7 + r() * 5) | 0, 13, G);
      }
      for (let i = 0; i < 10; i++) {
        const u = 1.8 + r() * 2.2,
          z = (6 + r() * 6) | 0;
        V(u, u + 0.1, z, z + 1, leaf);
      }
      V(4.85, 5.2, 8, 10, q('#a3a5a8'));
      V(4.95, 5.1, 10, 15, q('#a3a5a8'));
      V(4.8, 5.25, 15, 20, q('#a3a5a8'));
      V(4.93, 5.12, 16, 19, time === 'day' ? '#6c6f75' : '#ffd977');
      V(4.7, 5.35, 20, 22, q('#85888d'));
      P(0, 6, 0, 5, '#a9714d');
      P(0, 6, 4, 5, '#d9a673');
      P(0, 6, Z - 5, Z, '#a9714d');
      for (const u of [0, 3.9, 5.8]) P(u, u + 0.2, 5, Z - 5, '#8a5a3c');
      P(6, 12, 0, Z, '#8a5a3c');
      for (let u = 6.12; u < 11.9; u += 1.47) {
        P(u, u + 1.35, 3, 11, '#c89a68');
        P(u, u + 1.35, 13, Z - 5, time === 'eve' ? '#ffe9cf' : '#fbf6e6');
        for (let k = 1; k < 3; k++) P(u + k * 0.45, u + k * 0.45 + 0.07, 13, Z - 5, '#c89a68');
        for (const z of [21, 29, 37]) P(u, u + 1.35, z, z + 1, '#c89a68');
      }
    },
  },
  space: {
    at: 0.7,
    draw(P, V) {
      // 外はいつでも夜
      const Z = WALL,
        r = rng(9);
      V(0, 12, 8, Z - 6, '#0f1130');
      for (const [u, z, w] of [
        [4, 34, 1.6],
        [4.6, 36, 1.8],
        [8.4, 30, 2.2],
        [9, 33, 1.8],
      ] as const)
        V(u, u + w, z, z + 3, '#25225a');
      dots(V, 90, 9, Z - 7, r);
      disc(V, 2.4, 25, 14, '#3f8fd0');
      disc(V, 2.33, 26, 12, '#58aee2');
      for (const [u, z, w, h] of [
        [1.75, 27, 0.7, 5],
        [2, 32, 0.5, 3],
        [2.6, 20, 0.5, 6],
        [2.9, 26, 0.3, 4],
        [2, 17, 0.4, 3],
      ] as const)
        V(u, u + w, z, z + h, '#6fc08a');
      for (const [u, z, w] of [
        [1.7, 24, 0.9],
        [2.3, 30, 1],
        [2.1, 35, 0.6],
        [2, 15, 0.7],
      ] as const)
        V(u, u + w, z, z + 1, '#ffffff');
      disc(V, 10.2, 34, 3, '#e4b27a');
      V(9.75, 10.65, 34, 35, '#fff0c4');
      P(0, 12, 0, 8, '#aeb8c8');
      P(0, 12, 7, 8, '#e4e9f1');
      P(0, 12, Z - 6, Z, '#c6cedb');
      for (let u = 0; u < 12; u += 1) {
        P(u, u + 0.06, 0, 7, '#8793a8');
        P(u + 0.4, u + 0.6, 3, 5, u % 3 ? '#63d3c5' : '#ff9a5c');
      }
      for (const u of [0, 3.9, 5.7, 7.9, 11.7]) {
        P(u, u + 0.3, 8, Z - 6, '#c6cedb');
        P(u + 0.24, u + 0.3, 8, Z - 6, '#8793a8');
      }
    },
  },
  library: {
    at: 1,
    win: true,
    draw(P) {
      const Z = WALL,
        r = rng(21),
        B = ['#c9574c', '#3f8fb0', '#e9b23c', '#5aa876', '#8a74cf', '#e0d3b8', '#5a6b8c', '#a8643a'];
      P(0, 12, 0, Z, '#7d4f38');
      for (let row = 0; row < 5; row++) {
        const z = (2 + row * 9.6) | 0;
        P(0.1, 11.9, z, z + 8, '#4a2e26');
        for (let u = 0.15; u < 11.8;) {
          const w = r() < 0.3 ? 0.15 : 0.1;
          if (r() < 0.9) P(u, u + w, z, z + 5 + ((r() * 3) | 0), B[(r() * 8) | 0]);
          u += w + 0.04;
        }
      }
      for (let u = 0; u < 12; u += 1.5) P(u, u + 0.1, 0, Z, '#94614a');
    },
  },
  blue: {
    at: 1,
    win: true,
    draw(P) {
      const Z = WALL,
        W = '#dcebfa',
        l = '#4377b0';
      P(0, 12, 0, Z, '#2d5c94');
      for (let z = 4; z < Z; z += 6) P(0, 12, z, z + 1, l);
      for (let u = 0.4; u < 12; u += 0.5) P(u, u + 0.07, 0, Z, l);
      const sq = (a: number, b: number, z: number, y: number) => {
        P(a, b, z, z + 1, W);
        P(a, b, y, y + 1, W);
        P(a, a + 0.07, z, y, W);
        P(b - 0.07, b, z, y + 1, W);
      };
      sq(1.3, 2.6, 18, 34);
      sq(1.5, 1.95, 22, 30);
      sq(2.1, 2.4, 22, 30);
      P(1.3, 2.6, 38, 39, W);
      P(1.3, 1.37, 36, 41, W);
      P(2.53, 2.6, 36, 41, W);
      sq(0.4, 0.95, 26, 34);
      P(0.95, 1.3, 30, 31, W);
      sq(10.2, 11.2, 34, 42);
      P(10.4, 11, 38, 39, W);
      P(0, 12, 0, 4, '#1f4270');
      P(0, 12, 4, 5, W);
    },
  },
};
const deco: RoomLook = { pat: 'plain', wall: '', floor: 'wood', rug: '#5aa9a2' }; // いまの部屋。画面の側から setRoom で変える
function shell(g: G, S0: Skin, T: Light, season: Season, board: boolean, time: TimeId, vg: G) {
  const home = S0 === SKIN.home,
    X = home ? SCENES[deco.pat] : S0.scene,
    open = X && !X.win,
    W = home && !X && deco.wall,
    S: Skin = home ? { ...S0, ...FLOORS[deco.floor], ...(W ? { k: [W, dark(W, 0.1)], base: [dark(W, 0.24), dark(W, 0.34)] } : {}) } : S0;
  const {
      N,
      k,
      base,
      slab,
      floor,
      kind,
      win: [w0, w1],
    } = S,
    Z = WALL,
    m = (w0 + w1) / 2;
  onY(g, N, -0.2, N, -10, 0, slab[0]);
  onX(g, N, -0.2, N, -10, 0, slab[1]);
  onY(g, N, -0.2, N, -2, 0, light(slab[0], 0.35));
  onX(g, N, -0.2, N, -2, 0, light(slab[1], 0.25));
  if (kind === 'flat') flat(g, 0, 0, N, N, 0, floor[0]);
  else if (kind === 'tile') for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) flat(g, i, j, i + 1, j + 1, 0, floor[(i + j) % 2]);
  else if (kind === 'tatami')
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 2; j++) {
        const x = i * 2,
          y = j * 3;
        flat(g, x, y, x + 2, y + 3, 0, floor[(i + j) % 2]);
        flat(g, x, y, x + 0.13, y + 3, 0, '#5d7a56');
        flat(g, x + 1.87, y, x + 2, y + 3, 0, '#5d7a56');
        flat(g, x, y, x + 2, y + 0.05, 0, '#9ea56c');
      }
  else
    for (let i = 0; i * 0.5 < N; i++) {
      const x = i * 0.5,
        X = Math.min(N, x + 0.5);
      flat(g, x, 0, X, N, 0, floor[i % 2]);
      for (let j = (i % 3) * 0.7 + 0.6; j < N; j += 2.1) flat(g, x, j, X, j + 0.07, 0, dark(floor[1], 0.14));
    }
  onY(g, 0, 0, N, 0, Z, k[0]);
  onX(g, 0, 0, N, 0, Z, k[1]);
  if (home && !X) {
    WALLS[deco.pat]((a, b, c, d, e) => onY(g, 0, a, b, c, d, e), N, 14, Z, ink(k[0]));
    WALLS[deco.pat]((a, b, c, d, e) => onX(g, 0, a, b, c, d, e), N, 14, Z, ink(k[1]));
  }
  onY(g, 0, 0, N, 0, 13, base[0]);
  onX(g, 0, 0, N, 0, 13, base[1]);
  onY(g, 0, 0, N, 13, 14, '#fff6e2');
  onX(g, 0, 0, N, 13, 14, '#f3e3cd');
  flat(g, -0.2, -0.2, N, 0, Z, '#fffaf0');
  flat(g, -0.2, 0, 0, N, Z, '#fffaf0');
  onX(g, N, -0.2, 0, 0, Z, dark(k[1], 0.12));
  onY(g, N, -0.2, 0, 0, Z, k[0]);
  if (X) {
    const face = (q: G, u: number, v: number, a: number, b: number, c: string) => {
      if (u < N) onX(q, 0, N - Math.min(N, v), N - u, a, b, c);
      if (v > N) onY(q, 0, Math.max(0, u - N), v - N, a, b, c);
    };
    X.draw(
      (...a) => {
        face(g, ...a);
        vg.globalCompositeOperation = 'destination-out';
        face(vg, ...a);
        vg.globalCompositeOperation = 'source-over';
      },
      (...a) => {
        face(g, ...a);
        face(vg, ...a);
      },
      T,
      time,
      season,
    );
  }
  if (!open) {
    onY(g, 0, w0 - 0.1, w1 + 0.1, 17, Z - 5, '#fffdf5');
    for (let i = 0; i < 6; i++) {
      const z = (Z - 26) / 6;
      onY(g, 0, w0, w1, 19 + i * z, 19 + (i + 1) * z, mix(T.pane[1], T.pane[0], i / 5));
    }
    // 窓の外の木で季節が分かる
    const leaf = T === TIME.night ? dark(LEAF[season], 0.45) : LEAF[season];
    onY(g, 0, w0, w0 + 0.35, 19, 27, T.town);
    onY(g, 0, m + 0.42, m + 0.5, 19, 26, '#6b4a3a');
    onY(g, 0, m + 0.16, w1 - 0.05, 25, 34, leaf);
    onY(g, 0, m + 0.28, w1 - 0.18, 34, 37, light(leaf, 0.3));
    if (season === 'winter') onY(g, 0, w0, w1, 19, 21, '#f4f7fa');
    onY(g, 0, m - 0.04, m + 0.04, 17, Z - 5, '#fffdf5');
    if (home) {
      onY(g, 0, w0 - 0.22, w0 + 0.06, 16, Z - 4, '#f0937a');
      onY(g, 0, w1 - 0.06, w1 + 0.22, 16, Z - 4, '#f0937a');
    }
  }
  if (board) {
    const y0 = 0.7,
      y1 = 2.5,
      q = 0.3;
    if (open) {
      vg.globalCompositeOperation = 'destination-out';
      onX(vg, 0, y0, y1, 20, Z - 5, '#000');
      vg.globalCompositeOperation = 'source-over';
    }
    onX(g, 0, y0, y1, 20, Z - 5, '#a9b3bd');
    onX(g, 0, y0 + 0.07, y1 - 0.07, 21, Z - 6, '#fff');
    onX(g, 0, y0 + q, y0 + 2 * q, 34, 39, '#ffcf5c');
    onX(g, 0, y0 + 3 * q, y0 + 4.4 * q, 34, 39, '#6fc7b4');
    onX(g, 0, y0 + q, y0 + 4 * q, 29, 30, '#e8705f');
    onX(g, 0, y0 + q, y0 + 3 * q, 25, 26, '#8893a5');
  }
  if (home) {
    if (!X) {
      onX(g, 0, 4, 4.7, 23, Z - 8, '#3f8fb0');
      onX(g, 0, 4.15, 4.55, 26, 31, '#ffcf5c');
    }
    if (deco.rug)
      for (const [d, c] of [
        [0, deco.rug],
        [0.15, light(deco.rug, 0.4)],
        [0.27, deco.rug],
      ] as const)
        flat(g, 2.4 + d, 2.9 + d, 5 - d, 5.1 - d, 0, c);
  }
  if (T.sun && !S0.dim && !(home && deco.pat === 'space')) {
    g.globalAlpha = 0.28;
    for (const [a, b] of [
      [w0 + 0.1, m - 0.1],
      [m + 0.1, w1 - 0.1],
    ] as const)
      poly(g, [iso(a, 0.5), iso(b, 0.5), iso(Math.min(N, b + 1.1), 2.6), iso(Math.min(N, a + 1.1), 2.6)], T.sun);
    g.globalAlpha = 1;
  }
}
function put(g: G, s: Canvas, x: number, y: number, z = 0) {
  const [X, Y] = iso(x, y, z).map(Math.round);
  g.drawImage(s, X - 60, Y - 80);
}
function body(g: G, p: Body, pose: Pose, back: Flag, f: number, flip: Flag, x: number, y: number, z = 0) {
  const s = person(p, pose, back, f),
    [X, Y] = iso(x, y, z).map(Math.round);
  g.save();
  g.translate(X, Y);
  if (flip) g.scale(-1, 1);
  g.drawImage(s, -12, -31);
  g.restore();
}
// 夜の明かり。照らされた所だけ、暗くする前の絵を戻す
function glow(g: G, src: Canvas, ox: number, x: number, y: number, z: number, r: number, a: number) {
  const [X, Y] = iso(x, y, z).map(Math.round);
  g.globalAlpha = a;
  for (const k of [1, 0.74, 0.46]) {
    const R = (r * k) | 0;
    for (let j = -R; j <= R; j++) {
      const w = (Math.sqrt(R * R - j * j) * 1.5) | 0,
        l = Math.max(0, X - w + ox),
        e = Math.min(src.width, X + w + ox),
        yy = Y + j;
      if (e > l) g.drawImage(src, l, yy + OY, e - l, 1, l - ox, yy, e - l, 1);
    }
  }
  g.globalAlpha = 1;
}

/* ---------- 場面 ---------- */
let cur: Now = null!,
  drop: { k: string; t: number } | null = null,
  back: Canvas = null!,
  view: Canvas | null = null,
  backKey = '',
  lit: [Canvas, G] | null = null,
  last = 0; // cur: いま部屋にいる人
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const me = {
  st: null!,
  look: '',
  p: null!,
  act: 'code',
  pos: [0, 0],
  walk: null,
  dir: [0, 0],
  rest: 'sleep',
  brk: false,
  next: 0,
  until: 0,
  from: 0,
  tap: -9,
} as Omit<Me, 'joy'> as Me;
// 休憩中にすること。need の家具があるときだけ選ばれる
const RESTS: Record<string, { at: Pt; need?: FurnId }> = {
  sleep: { at: [1.95, 4.3] },
  dance: { at: AT.play },
  stretch: { at: AT.play },
  lift: { at: AT.play },
  guitar: { at: AT.play },
  game: { at: AT.sit },
  coffee: { at: AT.brew, need: 'coffee' },
  water: { at: AT.water, need: 'plant' },
  fish: { at: AT.fish, need: 'aqua' },
  job: { at: AT.habit },
};
const atWork = () => cur.place === 'work',
  meeting = () => atWork() && me.act === 'project';
const outing = () => (cur && cur.place === 'out' ? cur.go : ''); // おでかけ先
const doing = () => (me.brk ? 'job' : me.act === 'rest' ? me.rest : me.act === 'off' ? 'sleep' : me.act);
function pickRest(st: State, first?: boolean) {
  // 疲れているときと夜は、眠ることが多い
  if (calm.matches) return 'sleep';
  const worn = st.stress >= 70 || timeNow() === 'night',
    list = Object.keys(RESTS).filter(
      (k) => k !== me.rest && k !== 'sleep' && k !== 'job' && (!RESTS[k].need || st.furn.includes(RESTS[k].need)),
    );
  const like = (Data.NATURES[st.kind] || { rest: [] }).rest,
    liked = list.filter((k) => like.includes(k));
  return (first || me.rest !== 'sleep') && Math.random() < (worn ? 0.45 : like.includes('sleep') ? 0.4 : first ? 0 : 0.12)
    ? 'sleep'
    : HABIT[st.job!] && me.rest !== 'job' && Math.random() < 0.45
      ? 'job'
      : liked.length && Math.random() < 0.5
        ? liked[(Math.random() * liked.length) | 0]
        : list[(Math.random() * list.length) | 0]; // 性格で、選びやすいものが違う
}
const spot = (a: string): Pt =>
    atWork()
      ? a === 'job'
        ? WORK.habit
        : a === 'ask'
          ? WORK.ask
          : a === 'book'
            ? WORK.sofa
            : WORK.me
      : { code: AT.me, review: AT.me, book: AT.sit }[a] || (RESTS[a] || RESTS.sleep).at,
  seated = (a: string) => a === 'code' || a === 'review',
  sitting = () => !me.brk && seated(me.act),
  pausing = (a: string) => seated(a) || a === 'book',
  away = (a: string) => a === 'project' || a === 'away' || a === 'blue';
function route(was: string, to: string): Pt[] {
  if (atWork()) {
    const s = seated(was),
      t = seated(to);
    return [
      ...(s && !t
        ? ([
            [5.55, 1.05],
            [5.55, 2.7],
          ] as Pt[])
        : []),
      ...(was === 'book'
        ? ([
            [5.75, 5.3],
            [5.75, 3.4],
          ] as Pt[])
        : []),
      ...(to === 'book'
        ? ([
            [5.75, 3.4],
            [5.75, 5.3],
          ] as Pt[])
        : []),
      ...(t && !s
        ? ([
            [5.55, 2.7],
            [5.55, 1.05],
          ] as Pt[])
        : []),
      spot(to),
    ];
  }
  const side: Pt = [2.1, 1.05],
    out: Pt = [2.1, 2.7],
    gap: Pt = [4.8, 2.95],
    s = seated(was),
    t = seated(to);
  return [...(s && !t ? [side, out] : was === 'fish' ? [gap] : []), ...(t && !s ? [out, side] : to === 'fish' ? [gap] : []), spot(to)];
} // 机や家具をよけて歩く
function follow(now: number) {
  // 予定が変わったら、歩いて移る
  if (cur.gone) {
    me.st = null!;
    me.act = 'gone';
    me.walk = null;
    return;
  } // ここにはいない
  const { st, act } = cur,
    look = [st.job, st.hair, st.stress >= 70, act === 'ask', st.name, JSON.stringify(st.look)].join();
  if (me.look !== look) {
    me.look = look;
    const face = (x: string) => human(st.job || 'none', st.hair, x, st.name, st.look);
    me.p = face(st.stress >= 70 ? 'tired' : act === 'ask' ? 'happy' : 'ok');
    me.joy = st.stress >= 70 ? me.p : face('happy');
  }
  if (
    me.st === st &&
    me.act === act &&
    me.place === cur.place &&
    pausing(act) &&
    HABIT[st.job!] &&
    !me.walk &&
    now > me.next &&
    !calm.matches
  ) {
    const was = doing();
    me.brk = !me.brk;
    me.walk = route(was, doing());
    me.next = now + (me.brk ? 18 : 30 + Math.random() * 15);
    return;
  } // 仕事の合間に、職業らしいことをする
  if (me.st === st && me.act === act) {
    if (act === 'rest' && !me.walk && now > me.until && !calm.matches) {
      const was = me.rest;
      me.rest = pickRest(st);
      me.walk = route(was, me.rest);
      me.until = now + 16 + Math.random() * 6;
    }
    return;
  }
  const jump = me.st !== st || me.place !== cur.place || calm.matches || away(act) || away(me.act),
    was = me.st ? doing() : act;
  me.st = st;
  me.act = act;
  me.place = cur.place;
  me.brk = false;
  me.next = now + 9;
  if (act === 'rest') {
    me.rest = pickRest(st, true);
    me.until = now + 18;
  }
  const to = doing();
  if (jump) {
    me.pos = [...spot(to)];
    me.walk = null;
    return;
  }
  me.walk = route(was, to);
}
function stroll(dt: number) {
  let left = dt * 1.9;
  while (left > 0 && me.walk!.length) {
    const [x, y] = me.walk![0],
      dx = x - me.pos[0],
      dy = y - me.pos[1],
      d = Math.hypot(dx, dy);
    if (d > 0.01) me.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? [0, 0] : [1, 1]) : dy > 0 ? [0, 1] : [1, 0];
    if (d <= left) {
      me.pos = [x, y];
      me.walk!.shift();
      left -= d;
    } else {
      me.pos = [me.pos[0] + (dx / d) * left, me.pos[1] + (dy / d) * left];
      left = 0;
    }
  }
  if (!me.walk!.length) {
    me.walk = null;
    me.from = last;
  }
}
// 動きにそえる小さな絵
const note = (g: G, X: number, Y: number, c: string) => {
  L(g, X, Y + 3, 2, 2, c);
  L(g, X + 1, Y - 1, 1, 5, c);
  L(g, X + 2, Y - 1, 2, 1, c);
  L(g, X + 3, Y, 1, 1, c);
};
function notes(g: G, X: number, Y: number, now: number) {
  for (let i = 0; i < 3; i++) {
    const t = (now * 0.55 + i / 3) % 1;
    g.globalAlpha = t > 0.75 ? (1 - t) * 4 : 1;
    note(g, X + [-17, 13, -3][i] + Math.round(Math.sin(t * 9 + i) * 2), Math.round(Y - 24 - t * 16), ['#ffcf5c', '#ff8f7d', '#6fd0c0'][i]);
  }
  g.globalAlpha = 1;
}
function rest(g: G, k: string, now: number, f: number) {
  // 休憩中の1コマ
  const [x, y] = me.pos,
    [X, Y] = iso(x, y).map(Math.round),
    B = (p: Body, pose: Pose, fr: number, z = 0, back = false, flip = false) => body(g, p, pose, back, fr, flip, x, y, z);
  if (k === 'job') habit(g, me.st.job!, me.p, me.joy, x, y, now - me.from, f);
  else if (k === 'dance') {
    const s = (now * 3) | 0,
      turn = s % 16;
    B(me.joy, 'dance', s, s % 2 ? 2 : 0, turn === 7 || turn === 8, turn > 7);
    notes(g, X, Y, now);
  } else if (k === 'stretch') {
    const s = (now / 1.6) | 0;
    if (s % 4 === 3) B(me.p, 'cheer', 0, 1);
    else B(me.p, 'stretch', s);
  } else if (k === 'lift') {
    B(me.p, 'lift', (now / 0.7) | 0);
    if (f % 6 < 3) {
      L(g, X + 11, Y - 26 - (f % 3), 1, 2, '#6cc3e8');
      L(g, X - 12, Y - 24 - (f % 3), 1, 2, '#6cc3e8');
    }
  } else if (k === 'guitar') {
    B(me.joy, 'guitar', f >> 1);
    notes(g, X, Y, now * 0.8);
  } else if (k === 'game') {
    const win = now % 9 < 1.2;
    B(win ? me.joy : me.p, win ? 'sitcheer' : 'game', f, -1);
  } else if (k === 'coffee') {
    const s = now % 5 < 1.6;
    B(s ? me.joy : me.p, s ? 'sip' : 'pour', 0);
    if (!s) {
      g.globalAlpha = 0.7;
      L(g, X + 8, Y - 19 - (f % 3), 1, 2, '#fff');
      g.globalAlpha = 1;
    }
  } else if (k === 'water') {
    B(me.p, 'can', 0);
    if (now % 4 < 3)
      for (let i = 0; i < 4; i++) {
        const t = (now * 1.6 + i / 4) % 1;
        L(g, X + 12 + (i % 2) + Math.round(t * 2), Math.round(Y - 10 + t * 9), 1, 2, '#8fd6f0');
      }
  } else if (k === 'fish') {
    B(me.p, 'stand', 0, 0, true);
    const t = now % 5;
    if (t < 2) {
      const v = Y - 35 - ((t * 3) | 0),
        c = '#ff7f8e';
      L(g, X + 8, v, 2, 2, c);
      L(g, X + 11, v, 2, 2, c);
      L(g, X + 8, v + 2, 5, 1, c);
      L(g, X + 9, v + 3, 3, 1, c);
      L(g, X + 10, v + 4, 1, 1, c);
    }
  }
}
// 職業ごとの動き。t: 8秒でひとまわり、E: 足もとからの位置に四角、K: 縁つきの四角、B: 主人公（姿勢, コマ, 笑顔, 後ろ向き, 左向き）
const INK = '#2a2140',
  OK = '#4fb884',
  NG = '#e2574c',
  GOLD = '#ffcf5c',
  PAPER = '#fffaf0',
  CY = '#8fe3f0';
const bot = (K: Dab, E: Dab, x: number, y: number, f: number, c = '#dfe5ee') => {
  K(x, y, 10, 8, c);
  E(x + 2, y + 3, 2, 2, f % 9 ? '#2f8a63' : c);
  E(x + 6, y + 3, 2, 2, f % 9 ? '#2f8a63' : c);
  E(x + 4, y - 4, 2, 3, INK);
  E(x + 4, y - 5, 2, 2, f % 4 < 2 ? NG : GOLD);
  K(x + 1, y + 9, 8, 5, '#aeb8c4');
};
const tick = (E: Dab, x: number, y: number, c = OK) => {
  E(x, y + 2, 1, 2, c);
  E(x + 1, y + 3, 1, 2, c);
  E(x + 2, y + 2, 1, 2, c);
  E(x + 3, y + 1, 1, 2, c);
  E(x + 4, y, 1, 2, c);
};
const star = (E: Dab, x: number, y: number, c = GOLD) => {
  E(x, y + 1, 3, 1, c);
  E(x + 1, y, 1, 3, c);
};
const HABIT: Record<string, (a: Frame) => void> = {
  front({ t, f, E, K, B }) {
    const on = t % 2 > 1.2;
    B('write', on ? 1 : 0, t > 6);
    K(12, -33, 28, 22, PAPER);
    E(12, -33, 28, 4, '#e2663f');
    for (let i = 0; i < 3; i++) E(14 + i * 3, -32, 2, 2, PAPER);
    if (t > 1) E(14, -27, 9, 7, CY);
    if (t > 2) {
      E(25, -27, 12, 2, '#a99fb8');
      E(25, -24, 9, 2, '#a99fb8');
    }
    if (t > 3) E(14, -18, on ? 14 : 12, on ? 5 : 4, on ? GOLD : '#e2663f');
    if (t > 6) {
      star(E, 34, -20);
      star(E, 30, -16, NG);
    }
  },
  designer({ t, f, E, K, B }) {
    B('write', f, t > 6.6);
    E(16, -10, 2, 11, '#9a6443');
    E(32, -10, 2, 11, '#9a6443');
    E(24, -36, 2, 4, '#9a6443');
    K(13, -33, 24, 22, PAPER);
    const n = (t / 6) * 6;
    (
      [
        [15, -31, 20, 7, '#8fd0e8'],
        [15, -24, 20, 5, '#7cc08a'],
        [28, -30, 5, 5, GOLD],
        [17, -22, 7, 7, '#b5573c'],
        [16, -25, 9, 3, '#7a3a35'],
        [15, -17, 20, 4, '#4f9f70'],
      ] as const
    ).forEach(([x, y, w, h, c], i) => {
      const p = Math.max(0, Math.min(1, n - i));
      if (p) E(x, y, Math.ceil(w * p), h, c);
    });
  },
  deseng({ t, f, E, K, B }) {
    const out = t > 3.5,
      b = (Math.abs(Math.sin(t * 3)) * 13) | 0;
    B(out ? 'talk' : 'write', f, out);
    K(12, -30, 20, 18, PAPER);
    for (let i = 0; i < 4; i++) E(14, -27 + i * 4, 16, 1, '#cfe0ea');
    const c = '#e58aa5',
      d = (x: number, y: number) => {
        E(x + 1, y, 5, 7, c);
        E(x, y + 1, 7, 5, c);
        E(x + 2, y + 2, 1, 2, INK);
        E(x + 4, y + 2, 1, 2, INK);
      };
    if (!out) {
      if (t > 0.8) {
        E(18, -25, 7, 1, INK);
        E(18, -25, 1, 7, INK);
      }
      if (t > 1.7) {
        E(24, -25, 1, 7, INK);
        E(18, -19, 7, 1, INK);
      }
      if (t > 2.6) d(18, -25);
    } else d((17 + (t - 3.5) * 4) | 0, -7 - b);
  },
  back({ t, f, E, K, B }) {
    B('fix', f, t > 6.5);
    const db = (x: number, y: number, c: string, c2: string) => {
      K(x, y, 14, 17, c);
      for (let i = 0; i < 3; i++) E(x, y + i * 6, 14, 2, c2);
    };
    db(12, -19, '#2b8068', '#8fe0b0');
    db(34, -19, '#4a7fb5', '#bfe0f5');
    E(27, -14, 7, 3, INK);
    E(27, -7, 7, 3, INK);
    for (let i = 0; i < 2; i++) {
      E(27 + ((f + i * 3) % 6), -13, 2, 1, GOLD);
      E(32 - ((f + i * 3) % 6), -6, 2, 1, '#ff8f7d');
    }
    if (t > 6.5) tick(E, 28, -26);
  },
  infra({ t, f, E, K, B }) {
    const m = f % 4;
    B('fix', f, t > 6.2);
    K(11, -31, 16, 31, '#3a4258');
    for (let i = 0; i < 5; i++) {
      E(13, -29 + i * 6, 12, 4, '#5a6680');
      E(14, -28 + i * 6, 2, 2, (f + i) % 6 ? '#7fe0a5' : GOLD);
    }
    if (t < 6.2) {
      E(8 + m, -17 + (((t * 2) | 0) % 6), 5, 4, '#fff6dc');
      E(8 + m, -14 + (((t * 2) | 0) % 6), 5, 1, '#d9c9a4');
    } else {
      star(E, 13, -33, '#fff');
      star(E, 23, -20, '#fff');
      star(E, 17, -11, '#fff');
    }
  },
  qa({ t, f, E, K, B }) {
    const got = t > 5,
      x = got ? 22 : (38 - t * 3.2) | 0;
    B(got ? 'cheer' : 'fix', 0, got);
    const bug = (y: number) => {
      E(x + 1, y, 6, 4, '#8a3d6b');
      E(x, y + 1, 1, 2, INK);
      E(x + 3, y, 1, 4, INK);
      for (let i = 0; i < 3; i++) E(x + 1 + i * 2, y + 4, 1, 1 + (got ? 0 : (f + i) % 2), INK);
    };
    if (got) {
      K(18, -13, 16, 13, '#cdeef4');
      E(17, -15, 18, 2, '#9a6443');
      bug(-6);
      star(E, 24, -23);
    } else {
      bug(-4);
      E(6, -15, 7, 7, '#e9b23c');
      E(7, -14, 5, 5, '#cdeef4');
      E(7, -14, 2, 2, '#fff');
      E(6, -8, 1, 3, '#b97b32');
    }
  },
  ai({ t, f, E, K, B }) {
    const h = (Math.sin(t * 2.4) * 2) | 0,
      mine = t % 4 < 2;
    B(mine ? 'talk' : 'stand', f, !mine);
    bot(K, E, 20, -26 + h, f, '#cfc3f2');
    E(23, -8 + h, 4, 2, '#8a74cf');
    const x = mine ? 6 : 28;
    K(x, -42, 14, 7, PAPER);
    for (let i = 0; i < 3; i++) E(x + 2 + i * 4, -39, 2, 2, f % 4 > i ? '#8a74cf' : '#d8d0ec');
  },
  lead({ t, f, E, K, B }) {
    B(t < 5 ? 'write' : 'talk', f, t > 6);
    E(16, -10, 2, 11, '#8893a5');
    E(38, -10, 2, 11, '#8893a5');
    K(12, -35, 32, 24, '#fff');
    (
      [
        [15, -32, '#ff8f7d'],
        [15, -21, CY],
        [34, -27, GOLD],
      ] as const
    ).forEach(([x, y, c], i) => {
      if (t > i) {
        E(x, y, 8, 6, c);
      }
    });
    if (t > 3) {
      E(23, -29, 5, 1, INK);
      E(23, -18, 5, 1, INK);
      E(28, -29, 1, 12, INK);
    }
    if (t > 4) {
      E(29, -24, 5, 1, INK);
    }
    if (t > 5) tick(E, 35, -19);
  },
  fullstack({ t, f, E, K, B }) {
    B('cheer', 0, true);
    const D3 = [
      ['#e2663f', PAPER],
      ['#2b8068', '#8fe0b0'],
      ['#4a7fb5', GOLD],
    ];
    D3.forEach(([c, c2], i) => {
      const a = ((t * 0.75 + i / 3) % 1) * Math.PI * 2,
        x = (Math.cos(a) * 15 - 4) | 0,
        y = (-40 + Math.sin(a) * 9) | 0;
      K(x, y, 8, 8, c);
      E(x + 2, y + 2, 4, 1, c2);
      E(x + 2, y + 5, 4, 1, c2);
    });
  },
  mobile({ t, f, E, K, B }) {
    const p = t % 2,
      s = p > 1.4 ? (p - 1.4) / 0.6 : 0,
      n = (t / 2) | 0;
    B('write', p > 1.4 ? 1 : 0, t > 6);
    K(13, -36, 20, 34, '#2a2d40');
    E(15, -33, 16, 26, PAPER);
    E(21, -5, 4, 2, '#8893a5');
    for (let i = 0; i < 4; i++) {
      const y = (-32 + i * 8 - s * 8) | 0;
      if (y >= -33 && y < -12) {
        E(16, y, 14, 6, ['#2f9c95', '#ff8f7d', GOLD, '#8a74cf'][(i + n) % 4]);
        E(17, y + 1, 4, 4, '#fff');
      }
    }
  },
  artdir({ t, f, E, K, B }) {
    const off = t < 5 ? [3, -2, 1, -1, 0][t | 0] : 0;
    B(t < 5 ? 'write' : 'stretch', t < 5 ? f >> 1 : 0, t > 5);
    for (let i = 0; i < 4; i++) {
      const y = -36 + Math.round((off * (i - 1.5)) / 1.5),
        x = 12 + i * 7;
      E(x, y, 7, 24, '#b97f2f');
      E(x + (i ? 0 : 2), y + 2, i && i < 3 ? 7 : 5, 20, ['#2c2a38', '#d8433c', '#f3f1e6', '#d8433c'][i]);
    }
    E(25, -40, 2, 3, '#8893a5');
    if (t > 5) {
      star(E, 40, -38);
      star(E, 9, -17);
    }
  },
  pdm({ t, f, E, K, B }) {
    const bin = t > 5;
    B(bin ? 'talk' : 'write', f, t > 6.6);
    K(12, -37, 32, 25, '#e9dfc8');
    E(27, -36, 1, 23, '#b9a98a');
    (
      [
        [14, -34, GOLD],
        [20, -34, '#ff9fb0'],
        [14, -26, CY],
        [20, -26, '#8fe0b0'],
        [14, -19, '#cbbdea'],
      ] as const
    ).forEach(([x, y, c], i) => {
      const k = i === 3 ? 0 : Math.max(0, Math.min(1, t - i));
      if (i === 4 && bin) {
        const u = Math.min(1, (t - 5) * 1.2);
        if (u < 1) E(14 + u * 22, -19 + u * u * 14, 5, 5, c);
      } else E((x + (i < 3 ? k * 16 : 0)) | 0, y, 5, 5, c);
    });
    K(32, -7, 10, 7, '#8893a5');
  },
  creative({ t, f, E, K, B }) {
    B('dance', (t * 3) | 0, true, false);
    for (let i = 0; i < 8; i++) {
      const a = (t * Math.PI) / 2 + (i * Math.PI) / 4,
        r = 20 + Math.sin((t * Math.PI) / 2 + i) * 4,
        x = (Math.cos(a) * r) | 0,
        y = (-20 + Math.sin(a) * r * 0.8) | 0,
        c = [NG, GOLD, '#8fe0b0', CY, '#8a74cf', '#e58aa5', '#fff', '#ff9a4d'][i];
      E(x, y, 3, 3, c);
      E(x + 1, y - 1, 1, 5, c);
      E(x - 1, y + 1, 5, 1, c);
    }
  },
  dsys({ t, f, E, K, B }) {
    B(t > 6.4 ? 'cheer' : 'write', t > 6.4 ? 0 : f >> 1, t > 6.4);
    (
      [
        [12, -8, 14, 7, '#4a7fb5'],
        [28, -8, 14, 7, '#ff8f7d'],
        [12, -17, 8, 7, GOLD],
        [22, -17, 20, 7, '#8fe0b0'],
        [12, -26, 14, 7, '#cbbdea'],
        [28, -26, 14, 7, '#4a7fb5'],
      ] as const
    ).forEach(([x, y, w, h, c], i) => {
      const u = t - i;
      if (u < 0) return;
      const d = (Math.max(0, 1 - u * 1.8) * -18) | 0;
      K(x, y + d, w, h, c);
      E(x + 2, y + d + 2, w - 4, 1, '#fff');
    });
  },
  arch({ t, f, E, K, B }) {
    B(t < 6.4 ? 'talk' : 'stand', f, t > 6.4);
    const h = Math.min(26, t * 5) | 0;
    K(10, -2, 34, 3, '#3f74ad');
    for (let i = 0; i < 6; i++) E(12 + i * 6, -1, 3, 1, '#dbe9f5');
    if (h > 2) {
      K(20, -3 - h, 14, h, t > 6 ? '#e9dfc8' : '#5f97cc');
      for (let y = 3; y < h - 3; y += 6) for (let i = 0; i < 3; i++) E(22 + i * 4, -h - 1 + y, 2, 3, t > 6 ? GOLD : '#dbe9f5');
    }
    if (t > 1 && t < 6) {
      E(38, -34, 2, 33, '#e8b73c');
      E(24, -34, 16, 2, '#e8b73c');
      E(26, -32, 1, Math.max(1, 28 - h), INK);
    }
  },
  dataeng({ t, f, E, K, B }) {
    B('fix', f, false);
    K(10, -9, 36, 4, '#5a5c78');
    for (let i = 0; i < 6; i++) E(11 + ((i * 6 + f) % 36), -8, 2, 2, '#8893a5');
    E(13, -5, 2, 6, INK);
    E(42, -5, 2, 6, INK);
    K(24, -26, 9, 15, '#3f8fb0');
    E(26, -24, 5, 2, f % 4 < 2 ? GOLD : '#7fe0a5');
    for (let i = 0; i < 3; i++) {
      const x = (10 + ((t * 4.5 + i * 12) % 36)) | 0;
      if (x > 23 && x < 32) continue;
      if (x < 24) {
        E(x, -13, 3, 3, NG);
        E(x + 2, -15, 3, 3, '#cbbdea');
        E(x + 3, -12, 2, 2, GOLD);
      } else {
        K(x, -15, 5, 5, '#8fe0b0');
      }
    }
  },
  sre({ t, f, E, K, B }) {
    const bad = t > 3 && t < 5;
    B(bad ? 'fix' : t > 5 && t < 6.6 ? 'cheer' : 'sip', bad ? f : 0, !bad);
    E(26, -10, 3, 11, '#5a5c78');
    K(12, -34, 32, 23, bad && f % 2 ? '#6b2632' : '#1f2740');
    for (let i = 0; i < 14; i++) {
      const u = (i + f) % 14,
        y = bad ? [0, 9, 2, 11, 5][i % 5] : [6, 5, 6, 7][u % 4];
      E(14 + i * 2, -29 + y, 2, 2, bad ? '#ff8f7d' : '#7fe0a5');
    }
    E(14, -15, bad ? 9 : 26, 2, bad ? NG : OK);
    if (bad) {
      E(27, -42, 3, 4, NG);
      E(27, -37, 3, 2, NG);
    }
  },
  cloud({ t, f, E, K, B }) {
    B('stretch', 1, true);
    (
      [
        [14, -38, 0],
        [-34, -34, 1],
        [-6, -50, 2],
      ] as const
    ).forEach(([x, y, i]) => {
      const v = (y + Math.sin(((t * Math.PI) / 4) * 2 + i * 2) * 2) | 0;
      for (let k = 1; k < 8; k++)
        E((x + 9) * (1 - k / 8) + (6 * (i === 1 ? -1 : 1) * k) / 8, (v + 10) * (1 - k / 8) - (26 * k) / 8, 1, 1, '#6d8aa8');
      E(x + 3, v - 1, 13, 12, '#6d8aa8');
      E(x - 1, v + 3, 21, 8, '#6d8aa8');
      E(x + 4, v, 11, 5, '#fff');
      E(x, v + 4, 19, 6, '#fff');
      E(x, v + 8, 19, 2, '#bcd6ea');
      E(x + 5, v + 5, 2, 2, (f + i) % 4 ? OK : GOLD);
    });
  },
  sec({ t, f, E, K, B }) {
    B('talk', 1, t > 7);
    const p = t % 2,
      hit = p > 1;
    K(13, -28, 13, 18, '#f3c03f');
    E(15, -26, 9, 14, '#4a5672');
    E(16, -9, 7, 3, INK);
    E(18, -8, 3, 3, INK);
    E(18, -23, 3, 3, GOLD);
    E(19, -20, 1, 4, GOLD);
    const n = (t / 2) | 0,
      x = hit ? (28 + (p - 1) * 16) | 0 : (44 - p * 16) | 0,
      y = ([-22, -16, -25, -19][n] + (hit ? (p - 1) * 14 : 0)) | 0;
    E(x, y, 6, 2, NG);
    E(hit ? x + 5 : x - 1, y - 1, 2, 4, '#7a2c35');
    if (hit && p < 1.4) {
      star(E, 27, -23, '#fff');
      star(E, 28, -15);
    }
  },
  sdet({ t, f, E, K, B }) {
    B('sip', 0, true);
    const i = Math.min(3, (t / 2) | 0),
      p = t % 2,
      x = (9 + (i + Math.min(1, p)) * 7.5) | 0;
    K(11, -5, 38, 4, '#5a5c78');
    for (let k = 0; k < 4; k++) {
      const y = -36;
      K(13 + k * 9, y, 7, 7, PAPER);
      if (k < i || (k === i && p > 1.3)) tick(E, 14 + k * 9, y + 1);
    }
    bot(K, E, x, -20, f, '#8fe0b0');
    if (p > 1) E(x + 4, -28, 2, 3, GOLD);
  },
  research({ t, f, E, K, B }) {
    const eureka = t > 5.5;
    B(eureka ? 'cheer' : 'fix', eureka ? 0 : f >> 1, eureka);
    K(12, -9, 30, 4, '#b97f52');
    E(14, -5, 2, 6, '#9a6443');
    E(38, -5, 2, 6, '#9a6443');
    E(18, -23, 4, 6, INK);
    E(19, -23, 2, 6, '#dff1f5');
    K(15, -17, 10, 7, '#dff1f5');
    E(15, -14, 10, 4, eureka ? GOLD : ['#8a74cf', '#e58aa5', '#6fd0c0'][(t / 2) | 0]);
    for (let i = 0; i < 3; i++) {
      const u = (t * 0.8 + i / 3) % 1;
      E(18 + i * 2 - u * 3 + i, -24 - u * 14, 2, 2, eureka ? GOLD : '#cbbdea');
    }
    for (let i = 0; i < 4; i++) E(30, -11 - i * 2, 9, 2, i % 2 ? '#d9d0c4' : PAPER);
    if (eureka) {
      E(-1, -46, 3, 6, GOLD);
      E(-1, -39, 3, 2, GOLD);
    } else {
      E(8, -42, 5, 2, '#fff');
      E(11, -41, 2, 4, '#fff');
      E(9, -38, 3, 2, '#fff');
      E(9, -35, 2, 2, '#fff');
    }
  },
  aiprod({ t, f, E, K, B }) {
    const d = t < 4 ? 40 - t * 5 : 20,
      open = t > 5,
      x = d | 0;
    B(open ? 'cheer' : 'stand', 0, t > 3.6);
    bot(K, E, x, -20 - (t < 4 ? f % 2 : 0), f, '#8fe3f0');
    E(x + 1, -5, 3, 5, INK);
    E(x + 6, -5, 3, 5, INK);
    if (!open) {
      K(x - 7, -12, 7, 7, GOLD);
      E(x - 4, -12, 1, 7, NG);
    } else {
      const y = (-26 - Math.min(10, (t - 5) * 9)) | 0;
      K(12, y, 7, 9, '#6b55b3');
      E(13, y + 1, 5, 5, '#fff');
      E(15, y + 2, 1, 3, NG);
      E(14, y + 3, 3, 1, NG);
      star(E, 22, y - 3);
      star(E, 7, y - 4, '#fff');
    }
  },
  cto({ t, f, E, K, B }) {
    B(t > 5 ? 'cheer' : 'talk', f, t > 5);
    const H4 = [8, 13, 19, 27];
    H4.forEach((h, i) => {
      const v = (Math.max(0, Math.min(1, t - i)) * h) | 0;
      if (v > 1) {
        K(12 + i * 8, -v, 6, v, ['#4a7fb5', '#5aa9a2', '#dda93a', '#c9574c'][i]);
        E(14 + i * 8, -v + 2, 2, Math.max(0, Math.min(2, v - 3)), '#fff6dc');
      }
    });
    if (t > 5) {
      E(39, -39, 1, 12, INK);
      E(40, -39, 7, 5, NG);
      E(40, -39, f % 2 ? 6 : 8, 2, '#ff8f7d');
    }
  },
  em({ t, f, E, K, B }) {
    const g3 = Math.min(3, t / 1.8);
    B(t < 5.6 ? 'can' : 'stand', 0, true);
    for (let i = 0; i < 3; i++) {
      const x = 15 + i * 11,
        h = (Math.max(0, Math.min(1, g3 - i * 0.5)) * 11) | 0;
      K(x, -6, 7, 6, '#b5653c');
      if (h) {
        E(x + 3, -6 - h, 1, h, '#4f9f70');
        E(x + 1, -7 - (h >> 1), 2, 1, '#4f9f70');
        E(x + 4, -8 - (h >> 1), 2, 1, '#4f9f70');
      }
      if (h > 9) {
        const c = ['#ff8f7d', GOLD, '#cbbdea'][i],
          y = -20;
        E(x + 1, y, 5, 5, c);
        E(x, y + 1, 7, 3, c);
        E(x + 2, y + 1, 1, 1, INK);
        E(x + 4, y + 1, 1, 1, INK);
        E(x + 3, y + 3, 1, 1, NG);
      }
    }
    if (t < 5.6) for (let i = 0; i < 4; i++) E(12 + (i % 2) * 2 + ((f + i) % 3), -9 + ((f + i * 2) % 7), 1, 2, '#6cc3e8');
  },
};
function habit(g: G, job: string, p: Body, joy: Body, x: number, y: number, now: number, f: number) {
  const [X, Y] = iso(x, y).map(Math.round),
    E: Dab = (a, b, w, h, c) => L(g, Math.round(X + a), Math.round(Y + b), w, h, c),
    K: Dab = (a, b, w, h, c) => {
      E(a - 1, b - 1, w + 2, h + 2, INK);
      E(a, b, w, h, c);
    };
  HABIT[job]({ t: now % 8, f, E, K, B: (pose, fr, ok, back = false) => body(g, ok ? joy : p, pose, back, fr | 0, false, x, y) });
}
const BOSS = human('boss', 3, 'ok', 'c'),
  SENIOR = human('senior', 1, 'ok', 'b'),
  PEER = human('none', 0, 'ok', 'd', { wear: 3, top: '#6fb3d1', color: '#a8643a', style: 2 });
// 三浦さんや早川さんと別の会社になったら、席にいるのは別の人
const SENIOR2 = human('senior', 0, 'ok', 'e', { wear: 5, top: '#b5796a', color: '#5d6170' }),
  PEER2 = human('none', 1, 'ok', 'f', { wear: 0, top: '#8a9f5a', color: '#3b3140' });
/* ---------- 転職先ごとの職場 ---------- */
// 机と通り道はどこも同じ。skin: 壁と床、scene: 壁の絵（u は SCENES と同じ。0〜6が左、6〜12が右）、items: 置き物 [奥行き, 種類, x, y, z, 色]、staff: 三浦さん・早川さんがいないときの席の人
F.fridge = (v: number) =>
  piece((g) => {
    const C = v ? ['#e9f5f8', '#b9dbe4', '#93bccb'] : ['#fffaf0', '#dcd8d4', '#bdb8bd'];
    box(g, 0, 0, 0, 0.8, 0.7, v ? 26 : 32, C);
    if (v) {
      onY(g, 0.7, 0.08, 0.72, 4, 23, '#dff6fa');
      for (let r = 0; r < 3; r++) {
        onY(g, 0.7, 0.08, 0.72, 9 + r * 6, 10 + r * 6, '#93bccb');
        for (let i = 0; i < 4; i++) onY(g, 0.7, 0.13 + i * 0.15, 0.21 + i * 0.15, 4 + r * 6, 8 + r * 6, ['#a8703f', '#fff', '#f3a0ad'][r]);
      }
    } else {
      onY(g, 0.7, 0.04, 0.76, 21, 22, '#8f8b98');
      onY(g, 0.7, 0.62, 0.68, 11, 18, '#8f8b98');
      onY(g, 0.7, 0.62, 0.68, 24, 29, '#8f8b98');
      onY(g, 0.7, 0.15, 0.35, 25, 29, '#ffcf5c');
      onY(g, 0.7, 0.3, 0.45, 14, 18, '#ff8f7d');
    }
  });
F.boxes = () =>
  piece((g) => {
    const C = ['#dcae74', '#bd8c55', '#9d7042'];
    box(g, 0, 0, 0, 0.8, 0.9, 11, C);
    onX(g, 0.8, 0.38, 0.52, 0, 11, '#efd9a8');
    box(g, 0.08, 0.12, 11, 0.6, 0.62, 9, C);
    onX(g, 0.68, 0.36, 0.48, 11, 20, '#efd9a8');
  });
F.bike = () =>
  piece((g) => {
    for (const x of [-9, 7]) {
      for (let a = 0; a < 24; a++)
        L(g, Math.round(x + Math.cos(a * 0.262) * 6), Math.round(-6 + x / 6 + Math.sin(a * 0.262) * 6), 1, 1, '#2f3048');
      L(g, x, -6 + Math.round(x / 6), 1, 1, '#aeb8c4');
    }
    const l = (x: number, y: number, X: number, Y: number, c: string) => {
      const n = Math.max(Math.abs(X - x), Math.abs(Y - y));
      for (let i = 0; i <= n; i++) L(g, Math.round(x + ((X - x) * i) / n), Math.round(y + ((Y - y) * i) / n), 2, 1, c);
    };
    l(-9, -7, -4, -16, '#2f9c95');
    l(-4, -15, 5, -14, '#2f9c95');
    l(-4, -15, -1, -6, '#2f9c95');
    l(-1, -6, 5, -14, '#2f9c95');
    l(5, -18, 7, -5, '#2f9c95');
    L(g, -7, -18, 6, 2, '#3d3f5a');
    L(g, 3, -20, 6, 2, '#3d3f5a');
  });
F.jar = () =>
  piece((g) => {
    L(g, -3, -7, 6, 7, '#d9f0ee');
    for (const [x, y, c] of [
      [-2, -3, '#ff8f7d'],
      [0, -2, '#ffcf5c'],
      [1, -4, '#8fe0b0'],
      [-1, -5, '#cbbdea'],
      [-2, -1, '#ffcf5c'],
      [1, -1, '#ff8f7d'],
    ] as const)
      L(g, x, y, 1, 1, c);
    L(g, -3, -8, 6, 1, '#b97f52');
  });
F.rack = () =>
  piece((g) => {
    const B = ['#c9574c', '#3f8fb0', '#e9b23c', '#5aa876', '#8a74cf', '#e0d3b8'];
    box(g, 0, 0, 0, 0.4, 1.4, 30, WD);
    for (let r = 0; r < 3; r++) {
      const z = 2 + r * 9;
      onX(g, 0.4, 0.07, 1.33, z, z + 8, '#5b3a2c');
      for (let i = 0; i < 9; i++)
        if ((i * 7 + r * 3) % 8) onX(g, 0.4, 0.1 + i * 0.135, 0.21 + i * 0.135, z, z + 5 + ((i * 5 + r) % 3), B[(i + r * 2) % 6]);
    }
  });
F.tubs = () =>
  piece((g) => {
    const C = ['#ffe08a', '#f3c03f', '#cf9a2b'];
    for (const [x, y, z] of [
      [0, 0, 0],
      [0, 0, 5],
      [0, 0, 10],
      [0.05, 0.55, 0],
      [0.05, 0.55, 5],
    ] as const)
      box(g, x, y, z, 0.48, 0.46, 4, C);
    flat(g, 0.08, 0.08, 0.4, 0.38, 14, '#cf9a2b');
    flat(g, 0.13, 0.63, 0.45, 0.93, 9, '#cf9a2b');
  });
F.gym = () =>
  piece((g) => {
    box(g, 0, 0, 0, 0.8, 0.8, 16, DK);
    box(g, -0.02, 0.06, 16, 0.84, 0.1, 14, DK);
    onY(g, 0.16, 0.04, 0.76, 18, 28, '#173f4d');
    for (let i = 0; i < 6; i++) onY(g, 0.16, 0.08 + i * 0.11, 0.15 + i * 0.11, 19, 21 + ((i * 3) % 7), i % 2 ? '#7fe0a5' : '#8fe3f0');
  });
// 湯船は、手前のふちだけ別に描いて、中に座った人の足もとを隠す
const TUB = [1.75, 1.05, 9],
  TILE = ['#f4fbfc', '#a9d8e4', '#86bfd0'];
F.tub = (front: number) =>
  piece((g) => {
    const [w, d, h] = TUB,
      e = 0.16;
    if (!front) {
      flat(g, 0, 0, w, d, 1, '#5fa9c0');
      for (let i = 1; i < 6; i++) flat(g, i * 0.3, e, i * 0.3 + 0.04, d, 1, '#7fc0d3');
      box(g, 0, 0, 0, w, e, h, TILE);
      box(g, 0, e, 0, e, d - e, h, TILE);
      for (let u = 0.4; u < w; u += 0.3) onY(g, e, u, u + 0.04, 1, h - 1, '#d6eff5');
      L(g, ...(iso(0.95, 0.1, h + 5).map(Math.round) as Pt), 3, 5, '#e2b04a');
      L(g, ...(iso(1.05, 0.3, h + 5).map(Math.round) as Pt), 3, 2, '#c08f2f');
      return;
    }
    box(g, 0, d - e, 0, w, e, h, TILE);
    box(g, w - e, 0, 0, e, d, h, TILE);
    for (let u = 0.3; u < w; u += 0.3) onY(g, d, u, u + 0.04, 0, h - 1, '#86bfd0');
    for (let u = 0.3; u < d; u += 0.3) onX(g, w, u, u + 0.04, 0, h - 1, '#6fabbe');
    onY(g, d, 0, w, 4, 5, '#86bfd0');
    onX(g, w, 0, d, 4, 5, '#6fabbe');
    const [x, y] = iso(0.35, d - 0.08, h).map(Math.round);
    L(g, x - 2, y - 3, 5, 3, '#ffcf5c');
    L(g, x + 1, y - 6, 3, 3, '#ffcf5c');
    L(g, x + 4, y - 5, 2, 1, '#e2663f');
    L(g, x + 2, y - 5, 1, 1, '#2a2140');
  });
F.bandai = () =>
  piece((g) => {
    box(g, 0, 0, 0, 1.2, 0.4, 17, WD);
    box(g, -0.06, -0.04, 17, 1.32, 0.5, 2, ['#f2cd98', '#cf9a63', '#a9714d']);
    onY(g, 0.4, 0.12, 1.08, 3, 14, '#3f74ad');
    const [x, y] = iso(0.6, 0.41, 9).map(Math.round);
    for (const [a, b, w, h] of [
      [-3, -5, 1, 4],
      [0, -5, 1, 5],
      [3, -3, 1, 4],
      [-5, -1, 1, 3],
      [-4, 2, 3, 1],
      [-1, 3, 4, 1],
      [3, 3, 2, 1],
      [5, 1, 1, 2],
    ] as const)
      L(g, x + a, y + b, w, h, '#fff');
  });
const GRANNY = human('none', 0, 'happy', 'granny', { wear: 5, top: '#8a6fae', color: '#e4e1ea', style: 4, glass: 'round', rim: '#8a5a45' });
const worker2 = (job: string, h: number, name: string, look: Look) => human(job, h, 'ok', name, look);
const OFFICES = {
  first: {
    name: '最初の会社',
    items: [
      [5.6, 'vend', 5.1, 0.1],
      [4, 'copier', 0.1, 3.1],
      [5.95, 'plant', 0.6, 5.3],
      [9.3, 'sofa', 4, 4.7],
    ],
    glow: 1,
    staff: [SENIOR2, PEER2],
  },
  move: {
    name: '専門の会社',
    skin: {
      k: ['#46536f', '#3a4560'],
      base: ['#2c8078', '#1f655f'],
      floor: ['#a9714d', '#9b6443'],
      kind: 'wood',
      slab: ['#6d4433', '#55342a'],
    },
    desk: 0,
    board: false, // 濃い色の壁と、大きな画面
    scene: {
      win: true,
      draw(P) {
        P(0, 12, WALL - 3, WALL, '#2f3a54');
        P(3.1, 5.5, 19, 43, '#23283c');
        P(3.22, 5.38, 21, 41, '#17324a');
        for (let i = 0; i < 5; i++) P(3.22, 5.38, 23 + i * 4, 24 + i * 4, '#21466a');
        [3, 6, 5, 9, 8, 12, 15].forEach((h, i) => {
          P(3.32 + i * 0.29, 3.52 + i * 0.29, 22, 22 + h, i % 2 ? '#7fe0a5' : '#63d3c5');
        });
        P(6.4, 7.1, 24, 41, '#2c8078');
        P(6.5, 7, 26, 31, '#8fe3f0');
        P(6.5, 7, 33, 38, '#ffcf5c');
        P(10.9, 11.7, 28, 40, '#2c8078');
        P(11.05, 11.55, 30, 38, '#fff6dc');
      },
    },
    items: [
      [5.6, 'gym', 5.1, 0.1],
      [4, 'rack', 0.05, 2.95],
      [5.95, 'server', 0.3, 5.15],
      [9.3, 'sofa', 4, 4.7, 0, 1],
    ],
    staff: [
      worker2('none', 0, 'g', { wear: 2, top: '#34343f', color: '#8b8790', style: 0, glass: 'square' }),
      worker2('none', 1, 'h', { wear: 0, top: '#2c8078', color: '#23384a', style: 3, glass: 'round' }),
    ],
  },
  big: {
    name: '大きな会社',
    skin: { k: ['#eef2f6', '#dde5ec'], base: ['#4a7fb5', '#3a679a'], floor: ['#e9edf1', '#d6dde4'], slab: ['#8b9bb0', '#6f8096'] }, // 右は一面の窓。左は社章の壁
    scene: {
      draw(P, V, T, time) {
        const Z = WALL,
          C = TOWN[time],
          r = rng(31);
        P(0, 6, 0, Z, '#dde5ec');
        P(0, 6, 0, 10, '#4a7fb5');
        P(0, 6, 10, 11, '#fff');
        disc(P, 2.3, 35, 7, '#4a7fb5');
        disc(P, 2.3, 35, 4, '#eef2f6');
        P(2.22, 2.38, 31, 39, '#4a7fb5');
        for (let i = 0; i < 7; i++) V(6, 12, 5 + i * 6, 11 + i * 6, mix(T.pane[1], T.pane[0], i / 6));
        for (const [a, w, h, c] of [
          [6, 0.8, 24, 0],
          [6.9, 0.7, 35, 0],
          [7.8, 0.9, 28, 0],
          [9.1, 0.7, 38, 0],
          [10, 0.8, 26, 0],
          [11, 1, 33, 0],
          [6.3, 0.9, 19, 1],
          [7.5, 0.8, 24, 1],
          [8.6, 1, 17, 1],
          [9.8, 0.7, 21, 1],
          [10.7, 0.9, 25, 1],
        ] as const) {
          V(a, Math.min(12, a + w), 5, h, C[c]);
          for (let u = a + 0.12; u < Math.min(12, a + w) - 0.12; u += 0.24)
            for (let z = 8; z < h - 3; z += 5) if (r() < 0.55) V(u, u + 0.1, z, z + 2, C[3]);
        }
        P(6, 12, 0, 5, '#eef2f6');
        P(6, 12, 4, 5, '#4a7fb5');
        P(6, 12, Z - 4, Z, '#eef2f6');
        for (const u of [6, 7.93, 9.93, 11.88]) P(u, u + 0.1, 5, Z - 4, '#fff');
      },
    },
    items: [
      [5.6, 'vend', 5.1, 0.1],
      [4, 'copier', 0.1, 3.1],
      [5.95, 'plant', 0.6, 5.3],
      [9.3, 'sofa', 4, 4.7, 0, 2],
    ],
    glow: 1,
    staff: [
      worker2('none', 2, 'i', { wear: 3, top: '#2f3a5a', color: '#2f2838', style: 1 }),
      worker2('none', 0, 'j', { wear: 3, top: '#6d7a92', color: '#6b4030', style: 2 }),
    ],
  },
  startup: {
    name: 'できたばかりの会社',
    skin: {
      k: ['#c77d5e', '#b56d50'],
      base: ['#8f5340', '#7d4636'],
      floor: ['#c3bfb8', '#c3bfb8'],
      kind: 'flat',
      slab: ['#8d8983', '#74706c'],
    },
    desk: 0, // れんがの壁と、豆電球
    scene: {
      win: true,
      draw(P) {
        P(0, 6, 0, WALL, '#b56d50');
        P(6, 12, 0, WALL, '#c77d5e');
        WALLS.brick((a, b, c, d) => P(a, b, c, d, '#dda184'), 12, 0, WALL, '');
        P(0.7, 1.9, 21, 37, '#23263c');
        P(0.8, 1.8, 23, 35, '#ffcf5c');
        P(1.2, 1.4, 26, 33, '#e2574c');
        P(1.1, 1.5, 28, 31, '#e2574c');
        for (let i = 0; i < 24; i++) {
          const u = i * 0.5,
            z = WALL - 4 - Math.round(Math.abs(Math.sin(u * 0.785)) * 4);
          P(u, u + 0.5, z, z + 1, '#4a2e26');
          P(u + 0.18, u + 0.34, z - 2, z, ['#ffe08a', '#ff9f7d', '#8fe3c0', '#fff0c4'][i % 4]);
        }
      },
    },
    items: [
      [5.6, 'fridge', 5.1, 0.1],
      [4, 'boxes', 0.1, 3.1],
      [6.1, 'bike', 0.95, 5.3],
      [9.3, 'sofa', 4, 4.7, 0, 3],
    ],
    staff: [
      worker2('none', 0, 'k', { wear: 0, top: '#ff9a4d', color: '#2f2838', style: 3 }),
      worker2('none', 1, 'l', { wear: 2, top: '#8a74cf', color: '#d9a05a', style: 0 }),
    ],
  },
  withM: {
    name: '三浦さんのいる会社',
    skin: {
      k: ['#eef0dc', '#dfe4c8'],
      base: ['#a9714d', '#8a5a3c'],
      floor: ['#d9a673', '#cc9763'],
      kind: 'wood',
      slab: ['#8a5a3c', '#6d4433'],
    },
    desk: 0,
    jar: 1, // 木と緑。机に飴のびん
    scene: {
      win: true,
      draw(P) {
        P(0, 6, 0, 16, '#8a5a3c');
        P(6, 12, 0, 16, '#a9714d');
        for (let u = 0.3; u < 12; u += 0.6) P(u, u + 0.05, 0, 15, '#6d4433');
        P(0, 12, 15, 16, '#d9a673');
        P(0.5, 2.9, 27, 29, '#a9714d');
        for (const [u, c] of [
          [0.7, '#4f9f70'],
          [1.4, '#5cb07c'],
          [2.2, '#3f8a63'],
        ] as const) {
          P(u, u + 0.4, 29, 32, '#e27a55');
          P(u - 0.05, u + 0.45, 32, 37, c);
          P(u + 0.1, u + 0.3, 37, 40, light(c, 0.25));
          P(u + 0.3, u + 0.4, 23, 27, c);
        }
        P(11, 11.7, 28, 38, '#a9714d');
        P(11.1, 11.6, 30, 36, '#ff9f7d');
      },
    },
    items: [
      [5.6, 'fridge', 5.1, 0.1],
      [4, 'rack', 0.05, 2.95],
      [5.95, 'plant', 0.6, 5.3],
      [9.3, 'sofa', 4, 4.7],
    ],
    staff: [
      worker2('none', 0, 'm', { wear: 5, top: '#6b8f5a', color: '#6b4030', style: 1 }),
      worker2('none', 2, 'n', { wear: 5, top: '#c98f5a', color: '#3b3140', style: 2 }),
    ],
  },
  withH: {
    name: '早川さんとの会社',
    skin: { k: ['#eaf6f8', '#d4ebf0'], base: ['#4fa3bf', '#3d8aa6'], floor: ['#eef6f7', '#a9d3dd'], slab: ['#6fa5b5', '#578c9c'] },
    desk: 0,
    board: false, // もとは銭湯。富士山の壁画とタイル
    scene: {
      win: true,
      draw(P) {
        const Z = WALL;
        for (let i = 0; i < 6; i++) P(0, 6, 14 + i * 6, 20 + i * 6, mix('#d5f0f6', '#4aa6d6', i / 5));
        for (let z = 20; z < 44; z++) {
          const w = 0.22 + (44 - z) * 0.045 + ((44 - z) / 24) ** 2 * 0.9;
          P(Math.max(0, 3.4 - w), Math.min(6, 3.4 + w), z, z + 1, z > 36 - (z % 2 ? 1 : 0) ? '#fff' : '#3f74ad');
        }
        for (const [u, z] of [
          [2.95, 34],
          [3.3, 33],
          [3.65, 34],
        ] as const)
          P(u, u + 0.2, z, z + 4, '#fff');
        P(0.3, 1.3, 38, 40, '#fff');
        P(0.6, 1.1, 40, 41, '#fff');
        P(4.6, 5.6, 40, 42, '#fff');
        P(0, 6, 13, 21, '#2f7fae');
        for (let i = 0; i < 9; i++) P(0.2 + i * 0.66, 0.55 + i * 0.66, 15 + ((i * 2) % 5), 16 + ((i * 2) % 5), '#8fdbe3');
        for (const [u, z] of [
          [0.2, 19],
          [5, 18],
        ] as const) {
          P(u + 0.3, u + 0.42, z, z + 7, '#6b4a3a');
          P(u, u + 0.8, z + 6, z + 9, '#3f8a63');
          P(u + 0.15, u + 0.65, z + 9, z + 11, '#5cb07c');
        }
        for (let z = 14; z < Z; z += 6) P(6, 12, z, z + 1, '#bfe0e8');
        for (let u = 6.4; u < 12; u += 0.5) P(u, u + 0.05, 14, Z, '#bfe0e8');
        P(0, 12, 0, 13, '#4fa3bf');
        for (let u = 0.4; u < 12; u += 0.5) P(u, u + 0.05, 0, 13, '#7fc3d8');
        P(0, 12, 6, 7, '#7fc3d8');
        P(0, 12, 13, 14, '#fff');
      },
    },
    items: [
      [5.6, 'fridge', 5.1, 0.1, 0, 1],
      [4, 'tubs', 0.15, 3],
      [9.3, 'tub', 3.85, 4.6, 0, 0],
      [10.2, 'tub', 3.85, 4.6, 0, 1],
      [6.8, 'bandai', 0.2, 5.3],
    ],
    sit: 1,
    granny: 1,
    staff: [
      worker2('none', 1, 'o', { wear: 1, top: '#e58aa5', color: '#8b8790', style: 2 }),
      worker2('none', 0, 'q', { wear: 1, top: '#4a7fb5', color: '#2f2838', style: 0 }),
    ],
  },
  found: {
    name: '自分の会社',
    skin: {
      k: ['#fff3d6', '#f3e0b8'],
      base: ['#f0a868', '#d98b4e'],
      floor: ['#f1ebe0', '#e4dccf'],
      kind: 'wood',
      slab: ['#b5a797', '#988a7d'],
    },
    desk: 0,
    board: false, // 明るい小さな部屋。自分で作った看板
    scene: {
      win: true,
      draw(P) {
        P(0, 6, 28, 30, '#eccf96');
        P(6, 12, 28, 30, '#f9e4b4');
        P(3.1, 5.4, 19, 43, '#a9714d');
        P(3.22, 5.28, 21, 41, '#fff6dc');
        disc(P, 4.25, 33, 5, '#ff9a4d');
        for (const [u, z] of [
          [3.55, 32],
          [4.8, 32],
        ] as const)
          P(u, u + 0.15, z, z + 2, '#ffcf5c');
        P(4.18, 4.32, 39, 40, '#ffcf5c');
        P(3.6, 4.9, 23, 25, '#3d3f5a');
        P(6.4, 7.1, 27, 40, '#a9714d');
        P(6.5, 7, 29, 38, '#d5f3f4');
        P(11, 11.6, 26, 36, '#a9714d');
        P(11.1, 11.5, 28, 34, '#fff6dc');
      },
    },
    items: [
      [5.6, 'fridge', 5.1, 0.1],
      [4, 'rack', 0.05, 2.95],
      [5.95, 'plant', 0.6, 5.3],
      [9.3, 'sofa', 4, 4.7, 0, 1],
    ],
    staff: [
      worker2('none', 2, 'r', { wear: 0, top: '#5aa876', color: '#a8643a', style: 1 }),
      worker2('none', 0, 's', { wear: 6, top: '#4a7fb5', color: '#2f2838', style: 3 }),
    ],
  },
} as Record<string, Partial<Office>> as Record<string, Office>;
for (const k in OFFICES) {
  const o = OFFICES[k];
  o.id = k as TurnId;
  o.work = { ...SKIN.work, ...o.skin, scene: o.scene };
  o.meet = { ...SKIN.office, ...o.skin };
}
const officeId = (st?: State | null) => [...((st && st.path) || [])].reverse().find((k) => OFFICES[k]) || 'first',
  officeOf = () => OFFICES[officeId(cur && cur.st)]; // いちばん最近に移った先
const many = () => !!(cur && cur.st && cur.st.odd && cur.st.odd.evs.includes('many')); // 全員が三浦さんになっている
const mate = (k: PersonId) => {
  if (many()) return SENIOR;
  const far = cur && cur.st.far && cur.st.far[k],
    i = k === 'miura' ? 0 : 1;
  return far ? officeOf().staff[i] : i ? PEER : SENIOR;
};
function worker(g: G, now: number, f: number, sit: number) {
  // 働いている主人公の1コマ。sit は本を読むときの高さ
  const act = me.act,
    [x, y] = me.pos,
    tap = now - me.tap < 1.1;
  if (me.walk) body(g, me.p, 'walk', me.dir[0], f % 4, me.dir[1], x, y);
  else if (me.brk) habit(g, me.st.job!, me.p, me.joy, x, y, now - me.from, f);
  else if (tap)
    body(
      g,
      me.joy,
      seated(act) || act === 'book' ? 'sitcheer' : 'cheer',
      false,
      0,
      act !== 'book',
      x,
      y,
      (seated(act) ? 5 : act === 'book' ? sit : 0) + (f % 2 ? 2 : 0),
    );
  else if (act === 'book') {
    const t = now % 7;
    body(g, me.p, 'read', false, t < 0.2 ? 1 : t < 0.4 ? 2 : 0, false, x, y, sit);
  } else if (act === 'ask') body(g, me.p, f % 12 < 6 ? 'talk' : 'stand', false, f >> 1, true, x, y);
  else {
    const t = now % 26,
      pose = t > 12 && t < 14.4 ? 'sitcheer' : t > 23 && t < 25 ? 'sitsip' : act === 'review' ? 'sit' : 'type';
    body(g, me.p, pose, false, pose === 'type' ? f : 0, true, x, y, 5);
  }
}
/* ---------- おでかけの行き先と、恋人・友人・ねこ ---------- */
const FACES: Record<string, Body> = {},
  lover = (l: Cand, face = 'ok') => {
    const p = Life.LOVERS[l.k][l.s];
    return FACES[l.k + l.s + face] || (FACES[l.k + l.s + face] = human('none', p.hair, face, p.name, p.look));
  };
const nao = (face = 'ok') => FACES['nao' + face] || (FACES['nao' + face] = human('none', 0, face, 'ナオ', Life.NAO.look)),
  fan = (i: number) => FACES['fan' + i] || (FACES['fan' + i] = human('none', 0, 'happy', 'fan' + i, Life.FANS[i].look));
// ねこ。pose: sleep / sit / walk。足もとが (x, y)
function cat(g: G, X: number, Y: number, pose: 'sleep' | 'sit' | 'walk', f: number, flip?: boolean, k = 1) {
  const [c, q] = layer(26, 20),
    C = '#d58a4a',
    D = '#a8602c',
    W = '#fff1dc',
    R: Dab = (x, y, w, h, k) => L(q, x, y, w, h, k);
  if (pose === 'sleep') {
    const b = f % 12 < 6 ? 0 : 1;
    R(5, 10 + b, 14, 7 - b, C);
    R(7, 9 + b, 9, 1, C);
    for (const x of [9, 12, 15]) R(x, 9 + b, 1, 4, D);
    R(4, 12, 6, 5, C);
    R(4, 11, 2, 1, C);
    R(8, 11, 2, 1, C);
    R(5, 14, 2, 1, INK);
    R(8, 14, 1, 1, INK);
    R(10, 16, 9, 1, D);
    R(4, 16, 3, 1, W);
  } else {
    const w = pose === 'walk',
      s = f % 2;
    if (w) {
      R(6, 9, 12, 5, C);
      for (const x of [10, 13, 16]) R(x, 9, 1, 3, D);
      R(6 + s, 14, 2, 3, C);
      R(10 - s, 14, 2, 3, D);
      R(13 + s, 14, 2, 3, C);
      R(16 - s, 14, 2, 3, D);
      R(18, 5 + s, 2, 6, C);
      R(18, 4 + s, 2, 1, D);
    } else {
      R(7, 9, 8, 8, C);
      R(8, 10, 3, 6, W);
      R(13, 11, 2, 1, D);
      R(13, 13, 2, 1, D);
      R(15, 15, 4 + s, 2, D);
      R(18 + s, 13, 1, 2, D);
    }
    const x = 4,
      y = w ? 5 : 3;
    R(x, y, 8, 6, C);
    R(x, y - 2, 2, 2, C);
    R(x + 6, y - 2, 2, 2, C);
    R(x + 3, y, 2, 2, D);
    if (f % 17) {
      R(x + 1, y + 2, 1, 2, INK);
      R(x + 5, y + 2, 1, 2, INK);
    }
    R(x + 2, y + 4, 3, 2, W);
    R(x + 3, y + 4, 1, 1, NG);
  }
  g.save();
  g.imageSmoothingEnabled = false;
  g.translate(Math.round(X), Math.round(Y));
  g.scale(flip ? -k : k, k);
  g.drawImage(outlined(c), -12, -17);
  g.restore();
}
const CATS_AT = [
  [4.5, 3.4],
  [2.3, 2.75],
  [5.1, 4.7],
  [3.3, 5.3],
]; // 部屋の中で、ねこが行く所
F.feeder = () =>
  piece((g) => {
    box(g, 0, 0, 0, 0.55, 0.5, 13, WT);
    box(g, 0.05, 0.05, 13, 0.45, 0.4, 5, ['#8fd0e0', '#6fb3c6', '#5598ac']);
    onY(g, 0.5, 0.15, 0.4, 3, 7, '#5a4a3a');
    box(g, 0.05, 0.55, 0, 0.45, 0.35, 2, ['#e2574c', '#c9453b', '#a83730']);
    box(g, 0.13, 0.62, 2, 0.28, 0.2, 2, ['#a8703c', '#8d5a2e', '#734722']);
  });
const BIG = [1, 1.5, 2.2, 7.4],
  FRONT: Pt = [5.35, 5.35]; // ごはんをたくさんもらったねこの大きさ。最後は部屋に入りきらない
const giant = (st: State) => !!st.odd && st.odd.size >= 3;
F.food = () =>
  piece((g) => {
    box(g, 0, 0, 0, 0.7, 0.4, 1, WT);
    for (const [x, c] of [
      [0.1, '#d5853f'],
      [0.3, '#c9574c'],
      [0.5, '#5aa876'],
    ] as const)
      box(g, x, 0.1, 1, 0.14, 0.18, 3, [c, dark(c, 0.1), dark(c)]);
  });
F.beer = () =>
  piece((g) => {
    L(g, -2, -7, 5, 7, '#f3c03f');
    L(g, -2, -8, 5, 2, '#fffaf0');
    L(g, 3, -5, 1, 3, '#dff1f5');
  });
F.stage = () =>
  piece((g) => {
    box(g, -0.9, 0, 0, 5.6, 1.7, 8, ['#4b3f74', '#35295a', '#2a2048']);
    for (let i = 0; i < 9; i++) onY(g, 1.7, -0.7 + i * 0.6, -0.55 + i * 0.6, 3, 5, i % 2 ? '#ffcf5c' : '#ff8fb0');
  });
F.amp = () =>
  piece((g) => {
    box(g, 0, 0, 0, 0.6, 0.6, 20, DK);
    onY(g, 0.6, 0.1, 0.5, 3, 9, '#6d7086');
    onY(g, 0.6, 0.1, 0.5, 11, 17, '#6d7086');
  });
F.bench = () =>
  piece((g) => {
    for (const x of [0.1, 1.2]) box(g, x, 0.1, 0, 0.12, 0.4, 5, DK);
    box(g, 0, 0, 5, 1.5, 0.5, 2, WD);
    box(g, 0, 0, 9, 1.5, 0.1, 5, WD);
  });
F.tree = (s: Season) =>
  piece((g) => {
    L(g, -2, -18, 4, 18, '#6b4a3a');
    for (const [x, y, w, h] of [
      [-14, -32, 27, 12],
      [-10, -40, 20, 10],
      [-5, -44, 11, 5],
    ] as const) {
      const c = LEAF[s || 'summer'];
      L(g, x, y, w, h, c);
      L(g, x + 2, y, w - 5, 2, light(c, 0.3));
      L(g, x + 2, y + h - 2, w - 3, 2, dark(c, 0.15));
    }
  });
F.round = () =>
  piece((g) => {
    box(g, 0.35, 0.35, 0, 0.16, 0.16, 9, DK);
    box(g, 0, 0, 9, 0.9, 0.9, 2, WD);
  });
const OUT: Record<PlaceId, Skin & { id: PlaceId; me: Pt }> = {
  gokon: {
    id: 'gokon',
    me: [2.7, 3.55],
    N: 6,
    k: ['#c98a5c', '#b57748'],
    base: ['#7d4636', '#6b3a2e'],
    floor: ['#a9714d', '#9b6443'],
    slab: ['#6d4433', '#55342a'],
    win: [3, 5],
    dim: 1,
    scene: {
      draw(P) {
        P(0, 12, 0, WALL, '#b57748');
        P(6, 12, 0, WALL, '#c98a5c');
        P(0, 12, 0, 14, '#7d4636');
        P(0, 12, 14, 15, '#e6b67c');
        for (const [u, w, c] of [
          [1.2, 0.5, 0],
          [2.1, 0.45, 1],
          [3, 0.5, 0],
          [7.2, 0.5, 1],
          [8.1, 0.5, 0],
          [10, 0.5, 0],
        ] as const) {
          P(u, u + w, 21, 37, '#fff6dc');
          for (let z = 24; z < 35; z += 3) P(u + 0.15, u + w - 0.15, z, z + 1, c ? '#c9574c' : INK);
        }
        for (let i = 0; i < 6; i++) {
          const u = 0.7 + i * 1.95;
          P(u, u + 0.55, 39, 47, '#e2574c');
          P(u + 0.05, u + 0.5, 41, 45, '#ff8f7d');
          P(u + 0.12, u + 0.42, 47, 48, INK);
        }
      },
    },
  },
  live: {
    id: 'live',
    me: [2.5, 4.3],
    N: 6,
    k: ['#2c2350', '#241c43'],
    base: ['#1d1638', '#181230'],
    floor: ['#3b3360', '#352d57'],
    kind: 'flat',
    slab: ['#2a2140', '#1f1833'],
    win: [3, 5],
    dim: 1,
    scene: {
      draw(P) {
        P(0, 12, 0, WALL, '#241c43');
        P(6, 12, 0, WALL, '#2c2350');
        for (const [u, c] of [
          [7, '#7a4f8f'],
          [8.6, '#4f6fa8'],
          [10.2, '#a85f6f'],
          [4.6, '#4f6fa8'],
          [2.8, '#7a4f8f'],
        ] as const)
          for (let z = 8; z < 46; z++) {
            const w = (46 - z) * 0.016;
            P(Math.max(0, u - w), u + w, z, z + 1, mix(c, '#2c2350', (46 - z) / 48));
          }
        for (const u of [2.8, 4.6, 7, 8.6, 10.2]) P(u - 0.12, u + 0.12, 45, 48, '#fff3c4');
      },
    },
  },
  walk: {
    id: 'walk',
    me: [4.2, 3.6],
    N: 6,
    k: ['#cfeaf2', '#bfe0ea'],
    base: ['#7fae6b', '#6d9c5c'],
    floor: ['#93c27c', '#8aba74'],
    kind: 'flat',
    slab: ['#8a6a4a', '#73563b'],
    win: [3, 5],
    dim: 1,
    scene: {
      draw(P, V, T, time, season) {
        for (let i = 0; i < 8; i++)
          P(
            0,
            12,
            14 + i * 4.5,
            14 + (i + 1) * 4.5,
            mix(T === TIME.eve ? '#ffd08a' : '#e2f5f4', T === TIME.eve ? '#f08f73' : '#8ad4ee', i / 7),
          );
        const r = rng(8);
        for (let u = 0; u < 12;) {
          const w = 0.4 + r() * 0.7,
            h = (20 + r() * 10) | 0;
          P(u, Math.min(12, u + w), 14, h, r() < 0.5 ? '#b9cbd6' : '#a5bac8');
          u += w + r() * 0.5;
        }
        P(0, 12, 0, 16, '#6d9c5c');
        for (let u = 0; u < 12; u += 0.7) P(u, Math.min(12, u + 0.5), 16, 18 + (((u * 10) | 0) % 3), mix(LEAF[season], '#6d9c5c', 0.35));
        for (const [u, z] of [
          [1.6, 40],
          [8, 43],
          [10.2, 38],
        ] as const) {
          P(u, u + 1, z, z + 2, '#fff');
          P(u + 0.2, u + 0.7, z + 2, z + 3, '#fff');
        }
      },
    },
  },
  date: {
    id: 'date',
    me: [1.75, 3.5],
    N: 5.6,
    k: ['#f6e3d0', '#ead2bd'],
    base: ['#6d4433', '#5b382a'],
    floor: ['#c69a68', '#b98c5b'],
    slab: ['#7d5a42', '#684935'],
    win: [2.6, 4.9],
  },
};
function outItems(add: Add, g: G, now: number, f: number, k: PlaceId, st: State) {
  // 行き先の人と物
  const P = (n: PieceId, x: number, y: number, z = 0, v: number | string = 0) => put(g, fur(n, v), x, y, z),
    S = (p: Body, pose: Pose, fr: number, x: number, y: number, z = 0, back = false, flip = false) =>
      body(g, p, pose, back, fr | 0, flip, x, y, z),
    life = st.life,
    at = OUT[k].me;
  if (k === 'gokon') {
    const who = Life.cands(st);
    who.forEach((c, i) => {
      const x = 1.5 + i * 1.15;
      add(3 + i, () => P('chair', x, 1.35));
      add(3.2 + i, () => {
        const t = (f + i * 9) % 30;
        S(lover(c, t > 20 ? 'happy' : 'ok'), t < 8 ? 'sitsip' : t > 25 ? 'sitcheer' : 'sit', 0, x, 1.3, 5, false, i === 2);
      });
    });
    add(5.6, () => P('table', 1.1, 2.0, 0, 3.2));
    add(5.7, () => {
      P('food', 1.5, 2.3, 12);
      P('food', 2.7, 2.5, 12);
      for (const [x, y] of [
        [1.4, 2.95],
        [2.5, 2.2],
        [3.6, 2.8],
      ] as const)
        P('beer', x, y, 12);
    });
    add(at[0] + at[1], () => S(now % 9 < 6 ? me.p : me.joy, f % 12 < 7 ? 'talk' : 'stand', f >> 1, ...at, 0, true));
    add(1.2, () => P('plant', 0.6, 0.6));
  } else if (k === 'live') {
    add(1, () => P('stage', 1.2, 0.35));
    add(1.2, () => P('amp', 0.5, 0.55, 8));
    add(1.3, () => P('amp', 4.9, 0.55, 8));
    (
      [
        [1.5, '#ff8fb0', '#2f2838', 8],
        [2.9, '#ffcf5c', '#d9738f', 1],
        [4.2, '#8fe3f0', '#d9a05a', 3],
      ] as const
    ).forEach(([x, top, color, style], i) =>
      add(2 + i * 0.1, () =>
        S(
          FACES['band' + i] || (FACES['band' + i] = human('none', 0, 'happy', 'band' + i, { wear: 1, top, color, style })),
          i === 1 ? 'dance' : 'guitar',
          f + i,
          x,
          1.35,
          8 + (i === 1 ? f % 2 : 0),
        ),
      ),
    );
    const [X, Y] = iso(2.9, 1.3, 20).map(Math.round);
    add(3, () => notes(g, X, Y, now));
    const crowd: [number, number, Body][] = [
      [1, 3.4, fan(0)],
      [3.9, 3, fan(1)],
      [5.2, 3.6, fan(2)],
      [4.9, 5.1, fan(0)],
      [1.2, 5.2, fan(1)],
      [2.9, 5.6, fan(2)],
    ];
    crowd.forEach(([x, y, p], i) =>
      add(x + y, () => {
        const up = (f + i) % 4 < 2;
        S(p, up ? 'cheer' : 'stand', 0, x, y, up ? 2 : 0, true);
        stick(g, x, y, up, i);
      }),
    );
    add(at[0] + at[1], () => {
      S(me.joy, f % 4 < 2 ? 'cheer' : 'stand', 0, ...at, f % 4 < 2 ? 2 : 0, true);
      stick(g, ...at, f % 4 < 2, 1);
    });
    if ('live1' in life.seen)
      add(at[0] + at[1] + 0.9, () => {
        S(nao('happy'), f % 4 < 2 ? 'cheer' : 'stand', 0, at[0] + 1, at[1] - 0.1, f % 4 < 2 ? 3 : 0, true);
        stick(g, at[0] + 1, at[1] - 0.1, f % 4 < 2, 0);
      });
  } else if (k === 'walk') {
    add(-9, () => {
      flat(g, 0.02, 0.02, 1.7, 5.98, 0, '#5aa9c9');
      for (let i = 0; i < 12; i++) {
        const y = (i * 1.37 + now * 0.35) % 5.6;
        flat(g, 0.2 + (i % 3) * 0.5, y, 0.35 + (i % 3) * 0.5, y + 0.35, 0, '#a5dbe8');
      }
      flat(g, 1.7, 0.02, 1.9, 5.98, 0, '#c9b083');
      flat(g, 3.7, 0.02, 4.9, 5.98, 0, '#e2cfa0');
      for (let i = 0; i < 16; i++) {
        const [X, Y] = iso(i % 2 ? 5.2 + (i % 5) * 0.12 : 2.3 + (i % 4) * 0.3, i * 0.36 + 0.2).map(Math.round);
        L(g, X, Y - 2, 1, 2, '#5f9a57');
        L(g, X + 1, Y - 3, 1, 1, i % 3 ? '#fff6dc' : '#ffcf5c');
      }
    });
    add(3.3, () => P('tree', 2.6, 0.7, 0, seasonOf(st.month)));
    add(6.6, () => P('bench', 2.1, 3.9));
    const u = (now * 0.35) % 9,
      y = u < 4.5 ? 5.4 - u : 0.9 + (u - 4.5);
    add(4.2 + y, () => S(me.p, 'walk', f, 4.3, y, 0, u < 4.5, u < 4.5));
    if (life.n.walk && !life.cat)
      add(7.6, () => {
        const [X, Y] = iso(2.9, 5.3).map(Math.round);
        cat(g, X, Y, 'sit', f, u < 4.5);
        L(g, X - 9, Y - 4, 1, 5, '#4f8a4b');
        L(g, X + 8, Y - 5, 1, 6, '#4f8a4b');
      });
  } else {
    const l = life.love;
    add(5, () => P('chair', 1.8, 3.1));
    add(5.4, () => S(f % 40 < 25 ? me.p : me.joy, f % 24 < 8 ? 'sitsip' : 'sit', 0, 1.8, 3.1, 5, false, false));
    add(5.9, () => {
      P('round', 2.35, 2.95);
      P('mug', 2.6, 3.4, 11);
      P('mug', 3, 3.1, 11);
    });
    add(5.8, () => P('chair', 3.7, 2.4));
    if (l) add(6.15, () => S(lover(l, f % 32 < 16 ? 'happy' : 'ok'), f % 28 > 19 ? 'sitsip' : 'sit', 0, 3.7, 2.4, 5, false, true));
    add(1.1, () => P('rack', 0.05, 0.5));
    add(6.2, () => P('plant', 5, 0.7));
    add(8.9, () => {
      P('round', 4, 4.4);
      P('mug', 4.4, 4.8, 11);
    });
    if (l && now % 6 < 2.4)
      add(20, () => {
        const [X, Y] = iso(2.8, 2.9, 40).map(Math.round),
          v = Y - (((now % 6) * 3) | 0);
        heart(g, X, v);
      });
  }
}
const heart = (g: G, X: number, Y: number, c = '#ff7f8e') => {
  L(g, X - 3, Y, 2, 2, c);
  L(g, X, Y, 2, 2, c);
  L(g, X - 3, Y + 2, 5, 1, c);
  L(g, X - 2, Y + 3, 3, 1, c);
  L(g, X - 1, Y + 4, 1, 1, c);
};
const stick = (g: G, x: number, y: number, up: boolean, i: number) => {
  const [X, Y] = iso(x, y).map(Math.round);
  L(g, X + 7, Y - (up ? 32 : 18), 2, 6, ['#ff8fb0', '#8fe3f0', '#ffcf5c'][i % 3]);
};
function family(add: Add, g: G, now: number, f: number, st: State) {
  // 部屋にいる恋人とねこ
  const l = st.life.love,
    act = me.act;
  if (l && (st.life.lived || (act === 'rest' && !cur.gone)))
    add(7.9, () => {
      const t = ((now / 14) | 0) % 3;
      body(g, lover(l, t === 1 ? 'happy' : 'ok'), (['read', 'game', 'sitsip'] as const)[t], false, t === 1 ? f : 0, false, 2.2, 5.65, -1);
      if (now % 17 < 2) {
        const [X, Y] = iso(2.2, 5.65, 34).map(Math.round);
        heart(g, X, Y - (((now % 17) * 3) | 0));
      }
    });
  if (!st.life.cat) return;
  const size = st.odd ? st.odd.size : 0;
  if (size >= 3) {
    add(30, () => {
      const [X, Y] = iso(4.7, 4.7).map(Math.round);
      cat(g, X, Y + (f % 20 < 10 ? 0 : 1), 'sit', f, false, BIG[3]);
    });
    return;
  }
  const desk = !size && seated(act) && !me.walk && !me.brk && now % 90 < 45 && !cur.gone;
  if (desk) {
    add(5.2, () => {
      const [X, Y] = iso(AT.desk[0] + 0.75, AT.desk[1] + 0.72, 13).map(Math.round);
      cat(g, X, Y, 'sleep', f);
    });
    return;
  }
  const n = (now / 22) | 0,
    t = now % 22,
    a = CATS_AT[(n * 3 + 1) % 4],
    b = CATS_AT[(n * 3 + 4) % 4],
    go = Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.9,
    u = Math.min(1, t / go),
    x = a[0] + (b[0] - a[0]) * u,
    y = a[1] + (b[1] - a[1]) * u,
    [X, Y] = iso(x, y).map(Math.round);
  add(x + y + 0.05, () => cat(g, X, Y, u < 1 ? 'walk' : n % 3 === 1 ? 'sit' : 'sleep', f, b[0] - b[1] > a[0] - a[1], BIG[size]));
}
function blanket(g: G, f: number) {
  // 失恋した月。クッションの上で、毛布にくるまっている
  const [x, y] = AT.sit,
    [X, Y] = iso(x, y, 3).map(Math.round),
    b = f % 16 < 8 ? 0 : 1;
  body(g, me.p, 'sit', false, 0, false, x, y, -1);
  const C = '#8fa6cf',
    D = '#6c83b0',
    q: Dab = (a, c, w, h, k) => L(g, X + a, Y + c, w, h, k);
  q(-11, -11 + b, 22, 15 - b, INK);
  q(-10, -13 + b, 20, 2, INK);
  q(-10, -11 + b, 20, 14 - b, C);
  q(-9, -12 + b, 18, 1, light(C, 0.3));
  q(-4, -11 + b, 2, 12, D);
  q(5, -9 + b, 2, 10, D);
  q(-10, 1, 20, 2, D);
  for (const a of [-7, 0, 7]) q(a, -5 + b, 2, 2, '#dfe8f7');
  if (f % 14 < 7) {
    q(-3, -17, 1, 2, '#6cc3e8');
  }
}
const CHAPEL = {
  ...SKIN.home,
  k: ['#fffaf0', '#f1e6d8'],
  base: ['#efc3c0', '#dba9a6'],
  floor: ['#f3e6d2', '#ead9c1'],
  slab: ['#c9a98c', '#a98a70'],
}; // 結婚式の会場
function still(end: StillId, st: State, big?: Big) {
  // 34歳の春の1枚
  const keep: [Now, string, Pt[] | null, Body, Body, State] = [cur, me.act, me.walk, me.p, me.joy, me.st],
    [c, g] = layer(178, H),
    hall = end === 'work' && big,
    S = end === 'wedding' ? CHAPEL : hall ? OUT.live : ['boss', 'love', 'hit', 'many'].includes(end) ? SKIN.office : SKIN.home,
    [r, rg] = layer(178, H),
    [v, vg] = layer(178, H),
    it: [number, () => void][] = [],
    add: Add = (d, fn) => it.push([d, fn]),
    B = (p: Body, pose: Pose, x: number, y: number, z = 0, back = false, flip = false, fr = 0) =>
      add(x + y + 0.1, () => body(g, p, pose, back, fr, flip, x, y, z));
  cur = { st, act: 'rest', place: 'home', gone: true, still: true };
  me.act = 'gone';
  me.walk = null;
  me.st = st;
  const look = (x: string) => human(st.job || 'none', st.hair, x, st.name, st.look),
    joy = look('happy');
  me.p = look('ok');
  me.joy = joy;
  rg.translate(89, OY);
  vg.translate(89, OY);
  shell(rg, S, TIME.day, 'spring', !hall && st.furn.includes('board'), 'day', vg);
  g.translate(89, OY);
  const l = st.life.love,
    l0 = st.life,
    f = 1;
  if (hall) {
    add(1, () => put(g, fur('stage'), 1.2, 0.35));
    add(2.4, () => {
      onX(g, 0, 1.4, 3.6, 20, 40, '#fff6dc');
      onX(g, 0, 1.6, 2.4, 25, 34, CY);
      onX(g, 0, 2.6, 3.4, 34, 36, '#8a74cf');
      onX(g, 0, 2.6, 3.2, 29, 31, '#8a74cf');
    });
    add(2.5, () => body(g, joy, 'talk', false, 1, false, 2.9, 1.3, 8));
    const ps = [fan(0), fan(1), fan(2), PEER, SENIOR, nao()];
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 5; i++) {
        const x = 0.8 + i * 1.05,
          y = 3 + j * 1.15;
        B(ps[(i * 2 + j) % 6], 'stand', x, y, 0, true);
      }
  } else if (end === 'many') {
    // big は人数
    const at = (big as number) > 12 ? [7, 6, 0.78, 0.5, 0.45] : (big as number) > 3 ? [4, 3, 1.15, 0.8, 0.8] : [3, 1, 1.3, 1.3, 2.2],
      [nx, ny, s, x0, y0] = at;
    let n = 0;
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx && n < (big as number); i++, n++)
        B(SENIOR, (big as number) <= 3 && i === 1 ? 'talk' : 'stand', x0 + i * s, y0 + j * s, 0, false, (i + j) % 2 === 1, 1);
    B(look('tired'), 'stand', 5.1, 5.1);
  } else if (end === 'wedding') {
    // big: スピーチをしている
    const hd = human('none', 0, 'happy', '早川式', { wear: 3, top: '#f4f1ea', color: '#a8643a', style: 2 }),
      kd = human('none', 0, 'happy', 'かえで', { wear: 5, top: '#ffffff', color: '#5b4036', style: 7 });
    add(1.5, () => flat(g, 2.3, 0.6, 3.7, 5.8, 0, '#e7a3a0'));
    add(2.6, () => put(g, fur('table', 2), 2, 0.7));
    B(hd, 'stand', 2.5, 2.9);
    B(kd, 'stand', 3.4, 2.5, 0, false, true);
    add(20, () => {
      const [X, Y] = iso(2.95, 2.7, 40).map(Math.round);
      heart(g, X, Y);
    });
    add(2.7, () => {
      const [X, Y] = iso(3, 1.1, 13).map(Math.round);
      for (const [w, y] of [
        [13, 0],
        [9, 5],
        [5, 10],
      ] as const) {
        L(g, X - (w >> 1) - 1, Y - y - 6, w + 2, 7, '#2a2140');
        L(g, X - (w >> 1), Y - y - 5, w, 5, '#fffaf0');
        L(g, X - (w >> 1), Y - y - 2, w, 1, '#e7a3a0');
      }
      heart(g, X, Y - 20);
    });
    for (const [x, y] of [
      [0.4, 0.6],
      [5.4, 0.6],
    ] as const)
      add(x + y, () => put(g, fur('plant'), x, y));
    const ps = [SENIOR, fan(0), fan(1), GRANNY, fan(2), nao('happy')],
      at = [
        [0.7, 3.1],
        [0.7, 4.2],
        [0.9, 5.3],
        [5.4, 2.6],
        [5.4, 3.7],
        [5.3, 4.8],
      ];
    at.forEach(([x, y], i) => {
      const side = i === 3 && !st.exps.includes('side') ? fan(1) : i === 5 && !('live1' in l0.seen) ? fan(0) : ps[i];
      B(side, i % 2 ? 'cheer' : 'stand', x, y, 0, i === 2 || i === 4);
    });
    B(joy, big ? 'talk' : 'cheer', big ? 3.2 : 3, big ? 4.8 : 5.2, 0, !big, false, 1);
  } else if (end === 'monday') {
    // big は何回目か。月曜日のカレンダーが増えていく
    homeItems(add, g, 0, f);
    B(
      look((big as number) > 2 ? 'tired' : 'ok'),
      (big as number) > 4 ? 'sit' : 'stand',
      ...(((big as number) > 4 ? [AT.bed[0] + 0.95, AT.bed[1] + 0.75, 11] : [2.6, 4.3]) as Pt),
    );
    if ((big as number) > 4) B(SENIOR, 'talk', 3, 4.5, 0, false, false, 1);
    add(30, () =>
      [
        [0, 3.3, 47],
        [3.1, 0, 49],
        [0, 1.3, 50],
        [5, 0, 47],
        [0, 5.1, 47],
      ]
        .slice(0, big as number)
        .forEach((p) => {
          const [X, Y] = iso(...(p as Pt3)).map(Math.round),
            x = X - 8,
            y = Y - 4;
          L(g, x, y, 17, 18, '#2a2140');
          L(g, x + 1, y + 1, 15, 16, '#fffaf0');
          L(g, x + 1, y + 1, 15, 3, '#e2574c');
          for (const [a, b, w, h] of [
            [5, 5, 7, 1],
            [5, 5, 1, 8],
            [11, 5, 1, 10],
            [5, 8, 7, 1],
            [5, 11, 7, 1],
            [4, 13, 1, 2],
            [10, 14, 1, 1],
          ] as const)
            L(g, x + a, y + b, w, h, '#2a2140');
        }),
    );
  } else if (end === 'boss') {
    // 会議中に眠っていた
    const chief = human('none', 0, 'tired', '部長', { wear: 3, top: '#4a4a5c', color: '#8a8f98', style: 0, glass: 'square' });
    add(5.6, () => put(g, fur('table', 3.2), 1.1, 2));
    B(SENIOR, 'sit', 1.3, 1.3, 5);
    B(PEER, 'sit', 2.3, 1.3, 5);
    B(chief, 'talk', 4.6, 2.2, 0, false, true, 1);
    add(8, () => put(g, fur('chair'), 2.6, 3.9));
    B(look('tired'), 'sit', 2.6, 3.9, 5);
    add(20, () => {
      const [X, Y] = iso(4.6, 2.2, 40).map(Math.round);
      for (const [x, y, w, h] of [
        [-4, 0, 3, 1],
        [-2, -2, 1, 3],
        [1, 0, 3, 1],
        [1, -2, 1, 3],
        [-4, 3, 3, 1],
        [-2, 3, 1, 3],
        [1, 3, 3, 1],
        [1, 3, 1, 3],
      ] as const)
        L(g, X + 6 + x, Y + y, w, h, '#e2574c');
    });
  } else if (end === 'love' || end === 'hit') {
    const hd = human('none', 0, 'happy', '早川', { wear: 3, top: '#6fb3d1', color: '#a8643a', style: 2 });
    add(3.4, () => {
      put(g, fur('table', 2), 1.6, 1.2);
      put(g, fur('laptop'), 2.4, 1.5, 12);
    });
    if (end === 'love') {
      B(look('ok'), 'stand', 2.4, 4.2);
      B(hd, 'talk', 3.9, 3, 0, false, true, 1);
      add(20, () => {
        for (const [x, y, z] of [
          [3.2, 3.6, 40],
          [4.3, 2.6, 46],
          [2.9, 1.5, 34],
          [4.8, 3.2, 38],
        ] as const) {
          const [X, Y] = iso(x, y, z).map(Math.round);
          heart(g, X, Y);
        }
      });
    } else {
      B(look('tired'), 'cheer', 2.6, 4.1);
      add(12, () => {
        const s = person(hd, 'cheer', false, 0),
          [X, Y] = iso(4.9, 2.7, 26).map(Math.round);
        g.save();
        g.translate(X, Y);
        g.rotate(Math.PI / 2);
        g.drawImage(s, -12, -16);
        g.restore();
        const [a, b] = iso(3.7, 3.3, 26).map(Math.round);
        for (const [x, y, w, h] of [
          [-1, -9, 3, 19],
          [-9, -1, 19, 3],
          [-5, -5, 3, 3],
          [4, -5, 3, 3],
          [-5, 4, 3, 3],
          [4, 4, 3, 3],
        ] as const)
          L(g, a + x, b + y, w, h, '#ffcf5c');
        L(g, a - 2, b - 2, 5, 5, '#fff6dc');
      });
    }
  } else if (end === 'giant') {
    homeItems(add, g, 0, f);
    add(30, () => {
      const [X, Y] = iso(4.7, 4.7).map(Math.round);
      cat(g, X, Y, 'sit', 1, false, BIG[3]);
    });
    add(31, () => body(g, me.p, 'stand', false, 0, false, ...FRONT));
  } else if (end === 'wake') {
    homeItems(add, g, 0, f);
    add(5.5, () => body(g, look('tired'), 'sit', false, 0, false, AT.bed[0] + 0.95, AT.bed[1] + 0.75, 11));
    if (st.life.cat)
      add(9, () => {
        const [X, Y] = iso(3.6, 4).map(Math.round);
        cat(g, X, Y, 'sleep', 1);
      });
  } else {
    homeItems(add, g, 0, f);
    if (end === 'pair') {
      B(joy, 'sip', 2.4, 4.4);
      B(lover(l!, 'happy'), 'sip', 3.5, 3.4, 0, false, true);
      add(20, () => {
        const [X, Y] = iso(2.95, 3.9, 42).map(Math.round);
        heart(g, X, Y);
      });
    } else if (end === 'crew') {
      B(joy, 'cheer', 3.5, 3.5, 1);
      B(nao('happy'), 'cheer', 4.6, 3.1, 0);
      B(fan(0), 'cheer', 2.6, 4.2);
      B(fan(1), 'cheer', 3.4, 5.1);
      B(fan(2), 'cheer', 4.6, 4.6, 1);
      B(PEER, 'cheer', 5.4, 3.9);
    } else if (end === 'cat') {
      B(joy, 'sitsip', 3.7, 4, -1);
      add(8.5, () => {
        const [X, Y] = iso(4.5, 3.6).map(Math.round);
        cat(g, X, Y, 'sleep', 0);
      });
    } else B(joy, 'read', 3.7, 4, -1);
    if (st.life.cat && end !== 'cat')
      add(9.8, () => {
        const [X, Y] = iso(5.2, 4.9).map(Math.round);
        cat(g, X, Y, 'sit', 1);
      });
  }
  it.sort((p, q) => p[0] - q[0]).forEach((x) => x[1]());
  g.globalCompositeOperation = 'destination-over';
  g.drawImage(outlined(r, '#3a2c46'), -89, -OY);
  flat(g, 0.1, 0.1, S.N + 0.45, S.N + 0.45, -10, '#2a214033');
  [cur, me.act, me.walk, me.p, me.joy, me.st] = keep;
  const o = crop(c);
  return `<img class="px life" src="${o.toDataURL()}" alt="${Life.ENDS[end as EndId] ? Life.ENDS[end as EndId].name + 'の様子' : { giant: '部屋いっぱいのねこ', wake: 'ベッドで目を覚ましたところ', boss: '部長が怒っている会議室', love: '早川さんが話している', hit: '早川さんが飛んでいく', many: big + '人の三浦さんに囲まれている', wedding: '早川さんの結婚式。2人の前にケーキがある', monday: '月曜日のカレンダーが' + big + '枚ある部屋' }[end as Exclude<StillId, EndId>]}" draggable="false">`;
}
let greet = 0;
const granny = (st: State, act: string, late?: boolean) =>
  !!(OFFICES[officeId(st)].granny && !late && act !== 'project' && st.month % 3 !== 2); // 番台のおばあさんがいるか
function workItems(add: Add, g: G, now: number, f: number) {
  // 職場。奥の列に同期と主人公、手前に先輩
  const act = me.act,
    late = cur.late,
    O = officeOf(),
    P = (k: PieceId, x: number, y: number, z = 0, v = 0) => put(g, fur(k, v), x, y, z),
    set = (x: number, y: number, d: number, more: (x: number, y: number) => void) => {
      add(d - 1, () => P('chair', x + 0.6, y - 0.4));
      add(d, () => {
        P('desk', x, y, 0, O.desk ?? 1);
        P('laptop', x + 0.3, y + 0.15, 13);
        more(x, y);
      });
    };
  set(1, 1.3, 3.2, (x, y) => {
    P('monitor', x + 1.05, y + 0.2, 13);
    P('mug', x + 1.85, y + 0.6, 13);
  });
  set(3.2, 1.3, 5.4, (x, y) => {
    P('monitor', x + 1.05, y + 0.2, 13);
    if (act === 'review' && !me.walk) P('papers', x + 1.65, y + 0.5, 13);
  });
  set(1, 3.5, 6.2, (x, y) => {
    P('papers', x + 1.6, y + 0.25, 13);
    P(O.jar ? 'jar' : 'mug', x + 0.15, y + 0.65, 13);
  });
  if (!late) {
    add(2.6, () => {
      const t = now % 19,
        p = t > 8 && t < 10 ? 'sitsip' : t > 15 && t < 16.4 ? 'sitcheer' : 'type';
      body(g, mate('haya'), p, false, p === 'type' ? f + 1 : 0, true, 1.6, 0.9, 5);
    });
    if (act === 'ask' && !me.walk) add(5.9, () => body(g, mate('miura'), f % 12 < 6 ? 'stand' : 'talk', false, f >> 1, false, 2.9, 3));
    else add(5.3, () => body(g, mate('miura'), now % 11 < 8 ? 'type' : 'sit', false, f >> 1, true, 1.6, 3.1, 5));
  }
  for (const [d, k, x, y, z, v] of O.items) add(d, () => P(k, x, y, z, v));
  if (many())
    (
      [
        [3.5, 4.5],
        [2.5, 5.3],
        [3.7, 5.6],
        [5.4, 2.6],
        [5.5, 4],
        [1.6, 5.6],
        [4.4, 3.8],
        [3.9, 2.7],
      ] as const
    ).forEach(([x, y], i) => {
      if (cur.gone || Math.hypot(x - me.pos[0], y - me.pos[1]) > 0.75)
        add(x + y + 0.1, () => body(g, SENIOR, (f + i * 7) % 40 < 8 ? 'talk' : 'stand', false, f >> 1, i % 2 === 1, x, y));
    });
  if (granny(cur.st, act, late))
    add(6.6, () => {
      const t = now % 23,
        p = now < greet ? 'sitcheer' : t > 9 && t < 12 ? 'sitsip' : t > 17 && t < 18.4 ? 'sitcheer' : t < 9 ? 'type' : 'sit';
      body(g, many() ? SENIOR : GRANNY, p, false, p === 'type' ? f >> 1 : 0, false, 0.8, 5.05, 11);
    }); // 番台のおばあさん。3か月に2か月いる
  if (!cur.gone) add(act === 'book' && !me.walk && !me.brk ? 10 : me.pos[0] + me.pos[1] + 0.1, () => worker(g, now, f, O.sit ?? 6));
}
function homeItems(add: Add, g: G, now: number, f: number) {
  const { st } = cur,
    act = me.act,
    has = (k: FurnId) => st.furn.includes(k),
    [dx, dy] = AT.desk,
    now_ = doing(),
    asleep = now_ === 'sleep' && !me.walk,
    ids = (Object.keys(st.xp) as SkillId[]).filter((s) => Sim.mastered(st, s));
  const fall = (k: PieceId) => {
    if (!drop || drop.k !== k) return 0;
    const t = (now - drop.t) / 0.5;
    return t >= 1 ? 0 : Math.round(26 * (1 - t * t));
  }; // 買った家具は上から届く
  const P = (k: PieceId, x: number, y: number, z = 0, v = 0) => put(g, fur(k, v), x, y, z + fall(k)),
    books = (k: 'shelf' | 'low', list: SkillId[], at: Pt) => {
      const key = k + list.join();
      put(g, cacheF[key] || (cacheF[key] = F[k](list)), ...at);
    };
  add(0.4, () => books('shelf', ids.slice(0, 30), AT.shelf));
  if (ids.length > 30) add(1.5, () => books('low', ids.slice(30), AT.low));
  add(4.8, () => {
    P('bed', ...AT.bed, 0, +has('bed'));
    if (!asleep) return;
    const [X, Y] = iso(AT.bed[0] + 0.75, AT.bed[1] + 0.62, 12).map(Math.round),
      h = me.p.hair,
      e = '#2a2140';
    L(g, X - 7, Y - 9, 15, 11, e);
    L(g, X - 5, Y - 10, 11, 1, e);
    L(g, X - 5, Y - 6, 11, 7, me.p.skin);
    L(g, X - 5, Y - 9, 12, 5, h);
    L(g, X + 4, Y - 6, 3, 7, h);
    L(g, X - 6, Y - 8, 1, 4, h);
    L(g, X - 4, Y - 3, 2, 1, e);
    L(g, X, Y - 3, 2, 1, e);
    if (f % 8 < 5) {
      const y = Y - 16 - (f % 8);
      L(g, X + 9, y, 5, 1, '#fff');
      L(g, X + 12, y + 1, 1, 1, '#fff');
      L(g, X + 11, y + 2, 1, 1, '#fff');
      L(g, X + 9, y + 3, 5, 1, '#fff');
    }
  });
  if (act === 'off') add(5.1, () => P('kit', ...AT.kit));
  add(3.8, () => P('chair', ...AT.me, 0, +has('chair')));
  add(4.8, () => {
    P('desk', dx, dy, 0, +has('desk'));
    P('laptop', dx + 0.3, dy + 0.15, 13);
    if (has('monitor')) P('monitor', dx + 1.05, dy + 0.2, 13);
    if (has('keyboard')) P('keyboard', dx + 1.1, dy + 0.5, 13);
    if (has('lamp')) P('lamp', dx + 0.12, dy + 0.5, 13);
    if (act === 'review' && !me.walk) P('papers', dx + 0.85, dy + 0.4, 13);
    P('mug', dx + 1.88, dy + 0.6, 13);
  });
  if (has('aqua'))
    add(4.78, () => {
      const [x, y] = AT.aqua,
        z = fall('aqua');
      P('aqua', x, y);
      (
        [
          [0.7, 0, '#ff7a4d', '#ffb27d', 20],
          [0.45, 2, '#ffcf5c', '#fff0b8', 23],
        ] as const
      ).forEach(([v, o, c, c2, h]) => {
        const a = now * v + o,
          [X, Y] = iso(x + 0.5 + Math.sin(a) * 0.28, y + 0.5, h + z).map(Math.round);
        L(g, X - 2, Y, 4, 2, c);
        L(g, X + (Math.cos(a) > 0 ? -3 : 2), Y, 1, 2, c2);
      });
    });
  if (has('server'))
    add(5.95, () => {
      const [x, y] = AT.server,
        z = fall('server');
      P('server', x, y);
      for (let i = 0; i < 4; i++) {
        const [X, Y] = iso(x + 0.55, y + 0.7, 7 + i * 6 + z).map(Math.round);
        L(g, X, Y, 1, 1, (f + i * 3) % 7 < 5 ? '#7fe0a5' : '#2d5a48');
        L(g, X - 3, Y - 1, 1, 1, (f + i) % 5 < 3 ? '#ffcf5c' : '#5a4a30');
      }
    });
  if (has('coffee'))
    add(7.5, () => {
      P('coffee', ...AT.coffee);
      if (fall('coffee')) return;
      const [X, Y] = iso(AT.coffee[0] + 0.3, AT.coffee[1] + 0.3, 30).map(Math.round);
      g.globalAlpha = 0.7;
      for (let i = 0; i < 3; i++) L(g, X + (((f + i) % 3) - 1), Y - i * 3 - (f % 3), 1, 2, '#fff');
      g.globalAlpha = 1;
    });
  if (has('plant')) add(8.85, () => P('plant', ...AT.plant));
  add(7.5, () => P('cushion', ...AT.sit));
  if (st.odd && st.odd.own) add(9.6, () => P('feeder', 4.7, 5));
  if (!cur.still) family(add, g, now, f, st);
  if (!cur.still && giant(st) && !cur.gone) {
    add(31, () => body(g, me.p, 'stand', false, 0, false, ...FRONT));
    return false;
  } // ねこに押されて、部屋のすみにいる
  if (act === 'blue' && !cur.gone) {
    add(AT.sit[0] + AT.sit[1] + 0.1, () => blanket(g, f));
    return false;
  }
  if (!asleep && !cur.gone)
    add(me.pos[0] + me.pos[1] + 0.1, () => (act === 'rest' && !me.walk ? rest(g, now_, now, f) : worker(g, now, f, -1)));
  return asleep;
}
function officeItems(add: Add, g: G, f: number, kind: string) {
  if (kind === 'interview') {
    // 面接官が2人、手前にあなたの椅子
    add(3, () => put(g, fur('chair'), 2, 1.4));
    add(4.4, () => put(g, fur('chair'), 3.6, 1.4));
    add(3.45, () => body(g, BOSS, 'sit', false, 0, false, 2, 1.4, 5));
    add(5.05, () => body(g, mate('miura'), f % 16 < 8 ? 'type' : 'sit', false, f >> 1, true, 3.6, 1.4, 5));
    add(5.6, () => put(g, fur('table', 3), 1.3, 1.9));
    add(8, () => put(g, fur('chair'), 3.6, 4.3));
    add(1.3, () => put(g, fur('plant'), 0.6, 0.6));
    return;
  }
  add(1, () => put(g, fur('board'), 0.7, 0.03, 18));
  add(6, () => put(g, fur('table', 2.4), 1.9, 2.1));
  add(9, () => put(g, fur('plant'), 5.1, 0.6));
  add(6.6, () => body(g, me.p, f % 12 < 7 ? 'talk' : 'stand', false, f >> 1, false, 1.6, 4.1));
  add(7.5, () => body(g, many() ? SENIOR : BOSS, f % 12 < 7 ? 'stand' : 'talk', false, f >> 1, true, 4.6, 2.3));
}
function paint(now = performance.now() / 1000) {
  const cv = document.querySelector<Canvas>('canvas.scene');
  if (!cv) return;
  const kind = cv.dataset.scene!,
    box0 = (cv.parentNode as HTMLElement).clientWidth;
  if (!box0) return;
  if (kind === 'home') {
    if (!cur) return;
    follow(now);
    if (me.walk) stroll(Math.min(0.2, now - last));
  }
  last = now;
  const trip = kind === 'home' && outing(),
    office = kind === 'interview' || meeting() || !!trip,
    work = !office && atWork(),
    house = !office && !work,
    O = kind === 'interview' ? OFFICES.first : officeOf(),
    S = trip ? OUT[trip] : office ? O.meet : work ? O.work : SKIN.home,
    dpr = devicePixelRatio || 1,
    fit = box0 / 178,
    snap = Math.floor(fit * dpr) / dpr,
    k = snap > fit * 0.85 ? snap : fit; // 1ドットの大きさ
  const W = Math.ceil(box0 / k),
    ox = W >> 1,
    time = timeNow(),
    T = TIME[time],
    season = seasonOf(kind === 'home' ? cur.st.month : 0),
    f = (now * 4) | 0,
    g = cv.getContext('2d')!;
  if (cv.width !== W || cv.height !== H) {
    cv.width = W;
    cv.height = H;
  }
  const w = W * k + 'px',
    h = H * k + 'px';
  if (cv.style.width !== w || cv.style.height !== h) {
    cv.style.width = w;
    cv.style.height = h;
  }
  const board = (work && O.board !== false) || (house && cur.st.furn.includes('board')),
    key = [W, time, season, office, work, trip || O.id, board, Object.values(deco)].join();
  if (key !== backKey) {
    const [c, q] = layer(W, H);
    const [r, rg] = layer(W, H),
      [v, vg] = layer(W, H);
    rg.translate(ox, OY);
    vg.translate(ox, OY);
    shell(rg, S, T, season, board, time, vg);
    view = (house && SCENES[deco.pat] && !SCENES[deco.pat].win) || (work && O.scene && !O.scene.win) ? v : null;
    q.drawImage(outlined(r, '#3a2c46'), 0, 0);
    back = c;
    /* 外は透明。色は画面の側で敷く */ backKey = key;
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, W, H);
  g.translate(ox, OY);
  const it: [number, () => void][] = [],
    add: Add = (d, fn) => it.push([d, fn]);
  let asleep = false;
  if (trip) outItems(add, g, now, f, trip, cur.st);
  else if (office) officeItems(add, g, f, kind);
  else if (work) workItems(add, g, now, f);
  else asleep = homeItems(add, g, now, f);
  it.sort((p, q) => p[0] - q[0]).forEach((x) => x[1]());
  let out: [Canvas, G] | null = null;
  if (view && T.mul) {
    const [c, q] = (out = layer(W, H));
    q.drawImage(view, 0, 0);
    q.globalCompositeOperation = 'destination-out';
    q.drawImage(cv, 0, 0);
  } // 窓の外から、家具と人に隠れた所を抜く
  g.globalCompositeOperation = 'destination-over';
  g.drawImage(back, -ox, -OY);
  g.globalCompositeOperation = 'source-over';
  if (T.mul) {
    if (!lit || lit[0].width !== W) lit = layer(W, H);
    const src = lit[0];
    lit[1].clearRect(0, 0, W, H);
    lit[1].drawImage(cv, 0, 0);
    g.globalCompositeOperation = 'multiply';
    L(g, -ox, -OY, W, H, T.mul);
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(src, -ox, -OY);
    g.globalCompositeOperation = 'source-over';
    const n = time === 'night' ? 0.42 : 0.25,
      G = (x: number, y: number, z: number, r: number) => glow(g, src, ox, x, y, z, r, n),
      has = (q: FurnId) => house && cur.st.furn.includes(q),
      [dx, dy] = AT.desk;
    if (office && time === 'night') {
      G(2.4, 2.4, 14, 52);
      G(3.6, 2.6, 10, 44);
    }
    if (work && time === 'night' && !cur.late) {
      G(2.2, 1.8, 14, 50);
      G(4.6, 2, 14, 44);
      G(2.4, 4, 14, 44);
      G(4.8, 4.8, 10, 38);
    }
    if (work && O.glow) G(5.5, 0.8, 20, 20);
    if (house) {
      if (!asleep && !cur.gone) {
        G(dx + 0.7, dy - 0.3, 18, 19);
        if (has('monitor')) G(dx + 1.5, dy - 0.1, 18, 16);
        if (has('lamp')) G(dx + 0.2, dy + 0.8, 8, 27);
        if (!sitting() && !me.walk) G(me.pos[0], me.pos[1], 12, 26);
      }
      if (has('aqua')) G(AT.aqua[0] + 0.5, AT.aqua[1] + 0.5, 17, 17);
    }
    if (out) g.drawImage(out[0], -ox, -OY);
  }
  g.globalCompositeOperation = 'destination-over';
  flat(g, 0.1, 0.1, S.N + 0.45, S.N + 0.45, -10, '#2a214033');
  g.globalCompositeOperation = 'source-over'; // 床の下の影
  const pin = (b: HTMLElement, x: number, y: number) => {
    const half = b.offsetWidth / 2 + 8,
      X = (x + ox) * k,
      c = Math.max(half, Math.min(box0 - half, X));
    b.style.left = c + 'px';
    b.style.top = Math.max(b.offsetHeight + 4, (y + OY) * k - 7) + 'px';
    b.style.setProperty('--t', Math.max(-half + 24, Math.min(half - 24, X - c)) + 'px');
  };
  const gb = document.querySelector<HTMLElement>('.granny'),
    gs = document.querySelector<HTMLElement>('.gsay'),
    [gx, gy] = iso(0.8, 5.05, 11);
  if (gb) {
    gb.style.left = (gx + ox) * k + 'px';
    gb.style.top = (gy + OY - 12) * k + 'px';
  }
  if (gs) pin(gs, gx, gy - 28);
  const b = document.querySelector<HTMLElement>('.bubble');
  if (b) {
    // 吹き出しは人について動く
    const [x, y] = outing()
      ? iso(...OUT[outing() as PlaceId].me, 36)
      : cur.place === 'home' && giant(cur.st)
        ? iso(...FRONT, 36)
        : me.act === 'blue'
          ? iso(...AT.sit, 24)
          : meeting()
            ? iso(1.6, 4.1, 36)
            : asleep
              ? iso(AT.bed[0] + 0.75, AT.bed[1] + 0.5, 24)
              : iso(
                  ...me.pos,
                  sitting() && !me.walk
                    ? 40
                    : atWork() && me.act === 'book' && !me.brk && !me.walk
                      ? 31 + (O.sit ?? 6)
                      : doing() === 'job' && !me.walk
                        ? 54
                        : 34,
                );
    pin(b, x, y);
  }
}
if (!calm.matches) setInterval(() => document.hidden || paint(), 90);
addEventListener('resize', () => paint());
addEventListener('click', (e) => {
  if (!(e.target as Element).matches || !(e.target as Element).matches('canvas.scene[data-scene=home]') || me.walk || me.act === 'gone')
    return;
  if (me.act === 'rest') me.until = 0;
  else if (pausing(me.act) && HABIT[me.st.job!] && !calm.matches) me.next = 0;
  else if (me.act !== 'off') me.tap = performance.now() / 1000;
  paint();
}); // 部屋を押すと、休憩中は次のことを始め、ほかのときは手をふり上げる

/* ---------- 画面に置く小さな絵 ---------- */
const pics: Record<string, [url: string, w: number, h: number]> = {};
function crop(c: Canvas) {
  const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
  let a = 999,
    b = 999,
    x1 = 0,
    y1 = 0;
  for (let y = 0; y < c.height; y++)
    for (let x = 0; x < c.width; x++)
      if (d[(y * c.width + x) * 4 + 3]) {
        a = Math.min(a, x);
        b = Math.min(b, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
      }
  const [o, g] = layer(x1 - a + 1, y1 - b + 1);
  g.drawImage(c, -a, -b);
  return o;
}
const img = (key: string, make: () => Canvas, alt?: string, size?: (w: number, h: number) => number) => {
  const p = pics[key] || (pics[key] = ((c: Canvas): [string, number, number] => [c.toDataURL(), c.width, c.height])(make()));
  return `<img class="px" src="${p[0]}" alt="${alt || ''}" ${size ? `style="width:${p[1] * size(p[1], p[2])}px"` : ''} draggable="false">`;
};
const solo = (o: Omit<Figure, 'job'> & { job?: string }, label?: string) =>
  img(
    ['p', o.job, o.hair, o.face, !!o.back, JSON.stringify(o.look)].join(),
    () => person(human(o.job || 'none', o.hair, o.face, 'あおい', o.look), 'stand', !!o.back, 0),
    label,
  );
const paper = (pat: string, c: string) =>
  img('w' + pat + c, () => {
    const [v, g] = layer(28, 22),
      w = c || SKIN.home.k[0];
    L(g, 0, 0, 28, 22, w);
    WALLS[pat]((a, b, z, y, e) => L(g, Math.round(a * 14), 22 - y, Math.max(1, Math.round((b - a) * 14)), y - z, e), 2, 0, 22, ink(w));
    return v;
  });
const scene = (k: string) => {
  const time = timeNow();
  return img('s' + k + time, () => {
    const [v, g] = layer(56, 44),
      X = SCENES[k],
      f: Face = (a, b, z, y, c) => {
        const l = Math.round((a - X.at!) * 14);
        L(g, l, 47 - y, Math.max(1, Math.round((b - a) * 14)), y - z, c);
      };
    X.draw(f, f, TIME[time], time, 'autumn');
    return v;
  });
};
const setRoom = (o: RoomLook) => {
  for (const k in deco) if (k in o) deco[k as keyof RoomLook] = o[k as keyof RoomLook];
  paint();
};
const furn = (k: FurnId | 'feeder') =>
  img(
    'f' + k,
    () => crop(fur(k === 'monitor' ? 'screen' : k, k === 'bed' || k === 'chair' || k === 'desk' ? 1 : 0)),
    '',
    (w, h) => Math.min(2, Math.max(1, Math.floor((58 / Math.max(w, h)) * 2) / 2)),
  );
// place: home か work。gone: 主人公がいない。late: 職場にだれもいない時間
const room = (st: State, act: string, o: Partial<Omit<Now, 'st' | 'act'>> = {}) => {
  cur = { st, act, place: 'home', ...o };
  return `<canvas class="scene" data-scene="home" role="img" aria-label="${cur.go && cur.place === 'out' ? Life.PLACES[cur.go].name + 'の様子' : cur.place === 'work' ? '職場（' + officeOf().name + '）' : '部屋'}${cur.gone ? '。主人公はいません' : 'で過ごす様子'}"></canvas>`;
};
const interview = () =>
  '<canvas class="scene" data-scene="interview" role="img" aria-label="面接の部屋。面接官が2人、机の向こうに座っている"></canvas>';
function radar(now: number[], old: number[] | null, max: number) {
  // 7角形のグラフ。文字は画面の側で重ねる
  const [c, g] = layer(160, 125),
    n = now.length,
    pt = (i: number, v: number): Pt => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
      return [80 + Math.cos(a) * v, 64 + Math.sin(a) * v];
    },
    R = 46;
  const line = (p: Pt, q: Pt, col: string, dot?: boolean) => {
    const d = Math.ceil(Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1])));
    g.fillStyle = col;
    for (let i = 0; i <= d; i++)
      if (!dot || i % 4 < 2) g.fillRect(Math.round(p[0] + ((q[0] - p[0]) * i) / d), Math.round(p[1] + ((q[1] - p[1]) * i) / d), 1, 1);
  };
  const ring = (fn: (i: number) => number, col: string, dot?: boolean) => {
    for (let i = 0; i < n; i++) line(pt(i, fn(i)), pt((i + 1) % n, fn((i + 1) % n)), col, dot);
  };
  poly(
    g,
    now.map((_, i) => pt(i, R)),
    '#fffdf5',
  );
  poly(
    g,
    now.map((v, i) => pt(i, (v / max) * R)),
    '#ffcb52',
  );
  for (const r of [0.25, 0.5, 0.75]) ring(() => R * r, '#d9c9a4');
  ring(() => R, '#352a48');
  if (old) ring((i) => (old[i] / max) * R, '#2c8078', true);
  ring((i) => (now[i] / max) * R, '#a8641c');
  return c.toDataURL();
}
const G: Record<IconId, string> = {
  home: '....##....|...####...|..######..|.########.|##########|.########.|.##.##.##.|.##.##.##.|.##.#####.',
  grow: '..........|.###..###.|.####.###.|..######..|....##....|....##....|....##....|.########.|..######..',
  status: '.......##.|.......##.|....##.##.|....##.##.|.##.##.##.|.##.##.##.|.##.##.##.|..........|##########',
  zukan: '####..####|#...##...#|#...##...#|#...##...#|#...##...#|#...##...#|#...##...#|#####.####|....##....',
  go: '.##....##.|####..####|##########|##########|.########.|..######..|...####...|....##....|..........',
  code: '..........|..#....#..|.#...#..#.|#....#...#|#...#....#|#...#....#|.#..#...#.|..#....#..|..........',
  book: '####..####|#..####..#|#...##...#|#...##...#|#...##...#|#...##...#|##..##..##|..######..|..........',
  ask: '.########.|#........#|#...##...#|#.....#..#|#....#...#|#........#|#....#...#|.########.|..##......',
  review: '...####...|..#....#..|.#......#.|.#......#.|.#......#.|..#....#..|...####...|......##..|.......###',
  rest: '#.........|#..####...|#.######..|##########|##########|#........#|#........#|..........|..........',
  project: '...####...|...#..#...|##########|#........#|#...##...#|##########|#........#|#........#|##########',
  paint: '...####...|.##....##.|#..##..#.#|#..##....#|#......##.|#.##..#...|#.##..#...|.#.....##.|..######..',
  grip: '..........|.########.|..........|..........|.########.|..........|..........|.########.|..........',
  off: '..........|....##....|....##....|....##....|.########.|.########.|....##....|....##....|....##....',
};
const icon = (k: IconId) =>
  `<svg class="ic" viewBox="0 0 10 9" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="${G[k]
    .split('|')
    .map((r, y) => [...r].map((c, x) => (c === '#' ? `M${x} ${y}h1v1h-1z` : '')).join(''))
    .join('')}"/></svg>`;
const pal = (who: 'love' | 'nao', l: Cand | null, face?: string) => {
    const p = who === 'nao' ? Life.NAO : Life.LOVERS[l!.k][l!.s];
    return solo({ hair: p.hair, face, look: p.look }, p.name);
  },
  catPic = () =>
    img(
      'cat',
      () => {
        const [c, g] = layer(26, 20);
        cat(g, 12, 17, 'sit', 1);
        return crop(c);
      },
      'ねこ',
    );
export default {
  still,
  pal,
  catPic,
  OUT,
  granny,
  wave: () => {
    greet = performance.now() / 1000 + 1.3;
  },
  OFFICES,
  officeId,
  now: () => (me.walk ? 'walk' : doing()),
  habit: (job: string, t: number) => {
    const [c, g] = layer(110, 70);
    g.translate(46, 62);
    const o = (x: string) => human(job, 0, x, 'あおい');
    habit(g, job, o('ok'), o('happy'), 0, 0, t, (t * 4) | 0);
    return c;
  },
  HABIT,
  glassOf,
  SCENES,
  HATS,
  scene,
  WALLS,
  FLOORS,
  HAIRS,
  setRoom,
  paper,
  room,
  solo,
  interview,
  furn,
  icon,
  radar,
  paint,
  RESTS,
  tryRest: (k: RestId) => {
    me.rest = k;
    me.until = 1e9;
    me.pos = [...RESTS[k].at];
    me.walk = null;
  },
  arrive: (k: string) => {
    drop = { k, t: performance.now() / 1000 };
  },
  CATC,
};
