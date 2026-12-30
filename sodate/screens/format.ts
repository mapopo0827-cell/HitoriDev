// 表示のための言い方
import * as D from '../core/data.ts';
import * as Life from '../core/life.ts';
import * as S from '../core/sim.ts';
import type { Cand, Doing, Love, Meet, MeetId, Report, State } from '../core/types.ts';

/** 入社からの月数を、年齢と月にする。22歳の4月に入社 */
export const ageOf = (month: number) => 22 + Math.floor(month / 12);
export const when = (month: number) => `${ageOf(month)}歳 ${((month + 3) % 12) + 1}月`;
export const yen = (man: number) => `${man}万円`;
/** +3 や −2 */
export const plus = (n: number) => `${n > 0 ? '+' : '−'}${Math.abs(n)}`;

export const jobName = (st: State) => (st.job ? D.JOBS[st.job].name : '新人エンジニア');
export const stressWord = (x: number) => (x < 30 ? '元気' : x < 50 ? 'ふつう' : x < 80 ? '疲れぎみ' : '限界に近い');
export function planName(p: Doing) {
  if (p.a === 'off') return '休職中';
  if (p.go) return Life.PLACES[p.go].name;
  return D.ACTS[p.a].name + (p.s ? `（${D.SKILLS[p.s].name}）` : '');
}

export function meetOf(id: MeetId): Meet {
  const m = D.MEETS.find((x) => x.id === id);
  if (!m) throw new Error(`出来事 ${id} がない`);
  return m;
}
/** だれから声がかかったか */
export const calls = (st: State, m: Meet) => `${D.PEOPLE[m.who].name}さん${S.near(st, m.who) ? 'が話しかけてきた' : 'から連絡が来た'}`;

export const loverName = (l: Cand) => `${Life.who(l).name}さん`;
/** 暮らしの出来事の、ホームやお知らせでの見出し */
export function lifeTitle(st: State) {
  const v = Life.view(st);
  if (!v) return '';
  if (v.id === 'gokon') return '合コンで、声をかけられた';
  return v.id === 'bye' && st.life.love ? `${loverName(st.life.love)}から、話があるらしい` : v.title;
}
/** だれの出来事か */
export function lifeName(who: string, love: Love | null) {
  if (who === 'haya') return '早川さん';
  if (who === 'cat') return '川沿いで';
  if (who === 'nao') return 'ライブで';
  return love ? `恋人の${loverName(love)}` : '';
}
/** おでかけした月に、何があったか */
export function wentText(w: Report['went'][number]) {
  if (w.say) return w.say;
  const plain: Record<string, string> = {
    poor: 'お金が足りず、出かけるのをやめて家で休んだ',
    live: 'ライブに行った。声がかれるまで歌った',
    walk: '川沿いを散歩した。風が気持ちよかった',
  };
  return plain[w.go];
}
