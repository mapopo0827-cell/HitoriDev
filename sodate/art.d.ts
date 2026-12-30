// art.js のうち、React の画面から使うものの型。絵は <img> の文字列で返る（parts.tsx の Px で表示する）
import type { ActId, Cand, CatId, EndId, FurnId, Look, PlaceId, State, TurnId } from './core/types.ts';
import type { RoomLook } from './screens/looks.ts';
export type IconId = ActId | 'off' | 'go' | 'home' | 'grow' | 'status' | 'zukan' | 'paint' | 'grip';
/** 重ねて出す画面の1枚絵 */
export type StillId = EndId | 'wedding' | 'many' | 'monday' | 'love' | 'giant' | 'hit' | 'boss' | 'wake';
/** 人物の絵の注文 */
export interface Figure {
  job: string;
  hair: number;
  look?: Look;
  face?: string;
  back?: boolean;
}
declare const Art: {
  CATC: Record<CatId, string>; // 分野の色
  WALLS: Record<string, unknown>; // 壁紙の柄。ごほうびの部屋は入っていない
  FLOORS: Record<string, { name: string; floor: string[] }>;
  HAIRS: [color: string, style: number][]; // 面接で選ぶ髪
  HATS: unknown[]; // 帽子をかぶる服
  glassOf(job: string): string; // その職業の眼鏡
  solo(o: Figure, label?: string): string;
  paper(pat: string, color: string): string; // 壁紙の見本
  scene(id: string): string; // ごほうびの部屋の見本
  furn(id: FurnId | 'feeder'): string;
  catPic(): string;
  pal(who: 'love' | 'nao', love: Cand | null, face?: string): string;
  icon(id: IconId): string;
  still(id: StillId, st: State, big?: boolean | number): string;
  /** 部屋の canvas。この先は、ここで渡した人を描き続ける */
  room(st: State, act: string, o: { place: string; go?: PlaceId | ''; gone?: boolean; late?: boolean }): string;
  interview(): string;
  setRoom(room: RoomLook): void;
  paint(): void; // すぐに1回描く
  arrive(id: FurnId | 'feeder'): void; // 買った家具が届く動き
  now(): string; // 主人公がいましていること
  OFFICES: Partial<Record<TurnId | 'first', unknown>>; // 移ると職場が変わる道
  granny(st: State, act: string, late: boolean): boolean; // 番台のおばあさんがいるか
  wave(): void; // おばあさんが手をふる
  radar(now: number[], old: number[] | null, max: number): string; // 7角形のグラフ。画像のURL
};
export default Art;
