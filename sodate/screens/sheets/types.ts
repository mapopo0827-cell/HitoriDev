// 重ねて出す画面の種類と、それぞれに渡すもの
import type * as Life from '../../core/life.ts';
import type * as Odd from '../../core/odd.ts';
import type * as S from '../../core/sim.ts';
import type { JobId, Report } from '../../core/types.ts';
import type { Figure } from '../../art.ts';

type Got<F extends (...a: never[]) => unknown> = NonNullable<ReturnType<F>>;
export type JobResult = Got<typeof S.take>;
export type MeetResult = Got<typeof S.reply> & { aside: string };
export type LifeResult = Got<typeof S.lifeReply> & { say: string };
export type LoveResult = Extract<Got<typeof Life.start>, { again: boolean }>;
export type Dream =
  | Got<typeof Odd.answer>
  | Got<typeof Odd.hit>
  | Extract<Got<typeof Odd.repair> | Got<typeof Odd.pickReal> | Got<typeof Odd.spend>, { done: boolean }>;
/** 選んだあとの、うまくいったかのひとこと */
export interface Note {
  text: string;
  ok: boolean;
}

export type Sheet =
  // 時間が進んだとき
  | { k: 'report'; r: Report }
  | { k: 'evolve'; before: Figure; from: JobId | null; to: JobId; age: number; found: boolean }
  | { k: 'turn' }
  | { k: 'end' }
  | { k: 'leave' }
  // 仕事
  | { k: 'job'; r: JobResult }
  | { k: 'meet' }
  | { k: 'reply'; r: MeetResult }
  // 仕事以外の暮らし
  | { k: 'life' }
  | { k: 'love'; r: LoveResult }
  | { k: 'answer'; r: LifeResult }
  | { k: 'goal' }
  | { k: 'sex' }
  | { k: 'like' }
  // 変な夢
  | { k: 'feed' }
  | { k: 'fix'; note?: Note }
  | { k: 'many'; note?: Note }
  | { k: 'monday'; note?: Note }
  | { k: 'pair' }
  | { k: 'giant' }
  | { k: 'hit' }
  | { k: 'woke'; r: Dream };
