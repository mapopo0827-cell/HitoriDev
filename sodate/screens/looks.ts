// もようがえで選べる色と形の一覧と、いまの主人公の姿
import type { JobId, Look, State } from '../core/types.ts';
import Art, { type Figure } from '../art.js';

type Colors = Record<string, string>; // 名前 → 色
/** 部屋のまわりの色 */
export const TINTS = {
  みずいろ: '#a8dcec',
  ミント: '#a9dccb',
  クリーム: '#f3dfb2',
  さくら: '#f6c6c8',
  ふじ: '#cbbdea',
  きいろ: '#ffd977',
  グレー: '#c9ccd6',
  よぞら: '#2f3050',
} satisfies Colors;
/** 壁の色。'' は元のまま */
export const WALL_C: Colors = {
  クリーム: '',
  しろ: '#f3f1ec',
  さくら: '#f3cdd0',
  ミント: '#c3e2d2',
  そら: '#bcdcec',
  ふじ: '#d3c7ea',
  からし: '#e6c36a',
  こん: '#3f4a70',
};
export const RUG_C: Colors = {
  みどり: '#5aa9a2',
  あか: '#c9574c',
  あお: '#4a7fb5',
  きいろ: '#dda93a',
  むらさき: '#8a74b8',
  こげ茶: '#7d5a48',
  しろ: '#e4ddd0',
};
export const HAIR_C: Colors = {
  くろ: '#2f2838',
  ちゃ: '#6b4030',
  くり: '#a8643a',
  きん: '#e3b04b',
  あか: '#b5433c',
  ピンク: '#e58aa5',
  あお: '#3f78b5',
  みどり: '#3f8a63',
  むらさき: '#7c5fae',
  ぎん: '#b9bcc9',
  こん: '#23384a',
};
export const TOP_C = {
  だいだい: '#e2663f',
  あか: '#c43f45',
  きいろ: '#e8b73c',
  みどり: '#4f9a6b',
  みずいろ: '#6fb3d1',
  あお: '#3d5a8c',
  むらさき: '#8a74cf',
  ピンク: '#e58aa5',
  しろ: '#eee9dc',
  くろ: '#3b3a48',
} satisfies Colors;
export const SKIN_C = {
  色白: '#fde0ca',
  明るめ: '#f7c9a2',
  小麦: '#e6ab80',
  日焼け: '#c98a60',
  褐色: '#a36a49',
  こげ茶: '#7c4f39',
} satisfies Colors;
export const RIM_C = {
  あお: '#4877a8',
  あか: '#c93f45',
  みどり: '#2f8a63',
  むらさき: '#7c56b3',
  きん: '#d9a441',
  くろ: '#3b3a48',
} satisfies Colors;

export const PATS: Record<string, string> = {
  plain: '無地',
  stripe: 'しましま',
  dot: '水玉',
  check: 'チェック',
  brick: 'レンガ',
  flower: '小花',
};
export const STYLES: [style: number, name: string][] = [
  [0, '短い'],
  [7, 'ボブ'],
  [1, '長い'],
  [3, '結ぶ'],
  [8, 'ふたつ結び'],
  [4, 'おだんご'],
  [2, 'ツンツン'],
  [6, 'もこもこ'],
];
export const WEARS: [wear: number, name: string][] = [
  [-1, 'Tシャツ'],
  [0, 'パーカー'],
  [3, 'シャツ'],
  [2, 'しましま'],
  [5, 'カーデ'],
  [4, 'サロペット'],
  [6, 'ワンピース'],
];
export const EYES = ['ふつう', 'ぱっちり', 'にっこり', 'ほそめ', 'つり目', 'たれ目'];
export const GLASSES: Record<string, string> = { '': 'なし', round: '丸', square: '四角', sun: 'サングラス' };

export const PARTS = { wall: '壁紙', floor: '床', rug: '敷物', bg: '背景', face: '顔', hair: '髪', wear: '服' };
export type Part = keyof typeof PARTS;
/** 色を変えられる所 */
export type ColorKey = 'wall' | 'rug' | 'bg' | 'hair' | 'wear' | 'skin' | 'rim';
export interface RoomLook {
  pat: string;
  wall: string;
  floor: string;
  rug: string; // '' は敷かない
}
/** まだ持っていないごほうびの見本 */
export interface Trial {
  room: string | null;
  wear: string | null;
}

/** 主人公が変わる所（部屋ではなく） */
export const ofMe = (k: Part) => k === 'face' || k === 'hair' || k === 'wear';

export function hairOf(st: State) {
  const [color, style] = Art.HAIRS[st.hair] || Art.HAIRS[0];
  return { style: st.look?.style ?? style, color: st.look?.color || color };
}
/** いまの姿 */
export const meIn = (st: State, job: JobId | null, more?: Partial<Figure>): Figure => ({
  job: job || 'none',
  hair: st.hair,
  look: st.look,
  ...more,
});
/** 必ず職業の服を着た姿 */
export const inJob = (st: State, job: JobId | null, more?: Partial<Figure>): Figure =>
  meIn(st, job, { look: st.look && { ...st.look, wear: null }, ...more });
