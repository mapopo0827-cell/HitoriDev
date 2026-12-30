// art.js のうち、React の画面から使うものの型。絵は <img> の文字列で返る（parts.tsx の Px で表示する）
import type { CatId, FurnId, Look, Love } from './core/types.ts';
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
  pal(who: 'love' | 'nao', love: Love | null, face?: string): string;
  radar(now: number[], old: number[] | null, max: number): string; // 7角形のグラフ。画像のURL
};
export default Art;
