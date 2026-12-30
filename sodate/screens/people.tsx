// 職場の人や、暮らしで出会った人の絵
import * as D from '../core/data.ts';
import type { Love, PersonId } from '../core/types.ts';
import Art from '../art.js';
import { Px } from './parts.tsx';

export const faceOf = (who: PersonId, face?: string) => Art.solo({ ...D.PEOPLE[who].look, ...(face && { face }) }, D.PEOPLE[who].name);
export const Face = ({ who, face }: { who: PersonId; face?: string }) => <Px html={faceOf(who, face)} />;

/** 暮らしの出来事の相手 */
export function LifePic({ who, love, face }: { who: string; love: Love | null; face: string }) {
  if (who === 'haya') return <Face who="haya" face={face} />;
  if (who === 'cat') return <Px html={Art.catPic()} />;
  if (who === 'nao') return <Px html={Art.pal('nao', null, face)} />;
  return love && <Px html={Art.pal('love', love, face)} />;
}
