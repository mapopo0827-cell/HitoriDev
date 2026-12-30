// 自己評価。いまの育ち方から、本人がどう思っているかを決める。順番は まじめ、お調子者、のんびり、負けずぎらい、甘えんぼう
import * as D from './data.ts';
import * as S from './sim.ts';
import { keys } from './util.ts';
import type { Five, NatureId, SkillId, State } from './types.ts';
const KINDS: Five<NatureId> = ['serious', 'funny', 'easy', 'rival', 'sweet'];
type Mood = 'off' | 'fresh' | 'hard' | 'tired' | 'bored' | 'grow' | 'fun';
const WORK: Record<Mood, readonly [string, Five]> = {
  off: [
    'お休み中',
    [
      '休んで、体調を整えています',
      '充電中！コンセントはどこ！',
      '寝るのが仕事になってる〜',
      '休むのも勝負のうち。早く戻りたい',
      '早くみんなに会いたいな',
    ],
  ],
  fresh: [
    '始まったばかり',
    [
      'まず、仕事の流れを覚えています',
      '全部が新しい！名前も覚えられない！',
      '毎日、知らないことだらけだね〜',
      '最初から飛ばしていく',
      '緊張してるけど、みんな優しいよ',
    ],
  ],
  hard: [
    'しんどい',
    [
      '正直に書きます。働きすぎです',
      '笑う元気が、売り切れました…',
      'もう動けない〜。休ませて〜',
      'くやしいけど、体がついてこない',
      'つらいよ。気づいてほしいな',
    ],
  ],
  tired: [
    '少し疲れてきた',
    [
      '疲れがたまっています。休む日を決めます',
      'ちょっとお疲れ！でもまだ踊れる！',
      'そろそろ、ごろごろしたいな〜',
      '疲れた。でも、弱音はここにだけ書く',
      '疲れたから、少し甘えたいな',
    ],
  ],
  bored: [
    '少し飽きてきた',
    [
      '同じ作業が続いています。変化が必要です',
      'また同じやつ！？ネタ切れだよ！',
      '同じ毎日も悪くないけど、ちょっと眠い〜',
      '同じことばかりだ。もっと手ごわいのがいい',
      '同じことばっかりで、ちょっとさみしい',
    ],
  ],
  grow: [
    '楽しくなってきた',
    [
      'できることが増えて、楽しくなってきました',
      'なんか、分かってきた！楽しい！',
      'だんだん楽しくなってきたよ〜',
      '前はできなかったことができる。楽しくなってきた',
      'できたって言えるの、楽しくなってきた',
    ],
  ],
  fun: [
    '楽しい',
    [
      '落ち着いて働けています。楽しいです',
      '毎日が文化祭みたい！',
      'いい調子〜。このくらいがちょうどいい',
      '楽しい。でも、まだ上がある',
      '仕事も楽しいし、みんなもいるし、幸せ',
    ],
  ],
};
const WANT: Five<readonly string[]> = [
  ['次は{x}を、きちんと学びたいです', '{x}の本を、もう予約しました'],
  ['{x}って名前、もう強そう！やりたい！', '{x}ができたら、絶対に自慢する！'],
  ['{x}、ちょっと気になってるんだ〜', '{x}を、お茶でも飲みながらやりたいな'],
  ['次に倒す相手は、{x}', '{x}を、誰より早く身につけたい'],
  ['{x}、誰か一緒にやってくれないかな', '{x}ができたら、ほめてもらえるかな'],
];
const GOOD: Five<readonly string[]> = [
  ['{x}は、自信を持って引き受けられます', '{x}は、毎日の積み重ねの成果です'],
  ['{x}なら任せて！たぶん社内で3位！', '{x}の話なら、3時間できる！'],
  ['{x}は、いつの間にか得意になってた〜', '{x}は、あわてなくてもできるよ'],
  ['{x}なら、誰にも負けない', '{x}は得意。でも、まだ満足してない'],
  ['{x}なら、頼ってもらえるんだ', '{x}をほめられて、うれしかった'],
];
const WEAK: Five<readonly string[]> = [
  ['{x}は勉強不足です。計画に入れます', '{x}は、基礎からやり直します'],
  ['{x}は…聞かないで！笑ってごまかす！', '{x}は、伸びしろの塊！'],
  ['{x}は、そのうちね〜', '{x}は苦手かも。まあ、ゆっくりやろう'],
  ['{x}で負けたままなのは、くやしい', '{x}が弱い。次に会うときは見てて'],
  ['{x}は苦手…。誰か教えて', '{x}は、得意な人の隣でやりたいな'],
];
// 自己採点のひとこと。低い、ふつう、高い
const MARK: Five<readonly [string, string, string]> = [
  ['まだ足りません。次の計画を立てます', 'できたことと課題が、半分ずつです', '目標を上回りました。記録しておきます'],
  ['今日は控えめに言っておく！', 'ほぼ満点！もっとくれてもいい！', '満点！異議は受け付けません！'],
  ['のんびりしすぎたかも〜', 'このくらいで、ちょうどいいよ〜', 'なんだか、うまくいってるね〜'],
  ['こんな点で満足したら終わり', 'まだまだ。次は超える', 'いい点だ。でも、満点はまだ早い'],
  ['点数、低くても嫌わないでね', 'がんばったから、もう1点ほしいな', 'いい点でしょ？ほめて'],
];
const BIAS: Partial<Record<NatureId, number>> = { funny: 1, rival: -1 }; // お調子者は甘め、負けずぎらいは辛めに採点する

const words = (st: State) => Math.max(0, KINDS.indexOf(st.kind)),
  turn = (st: State, l: readonly string[]) => l[Math.floor(st.month / 2) % l.length]; // 2か月ごとに言い方が変わる
function work(st: State): Mood {
  if (st.off > 0) return 'off';
  if (st.stress >= 80) return 'hard';
  if (st.month < 3) return 'fresh';
  if (st.stress >= 50) return 'tired';
  if (st.same >= 3) return 'bored';
  return st.boost > 0 || st.log.some((l) => /を習得した$/.test(l.text) && st.month - l.m <= 2) ? 'grow' : 'fun';
}
function want(st: State) {
  // いま気になっている題材。学びかけのもの、なければ最近学んだ分野の、まだ習得していないもの
  const ok = keys(D.SKILLS).filter((s) => S.open(st, s) && !S.mastered(st, s)),
    last = st.last && D.SKILLS[st.last],
    doing = S.doing(st).s;
  const pt = (s: SkillId) =>
    (st.xp[s] || 0) * 2 +
    (s === st.last || s === doing ? 3 : 0) +
    (last && D.SKILLS[s].cat === last.cat ? 2 : 0) +
    (D.SKILLS[s].cat === S.best(st) ? 1 : 0);
  return ok.length ? ok.reduce((a, b) => (pt(b) > pt(a) ? b : a)) : null;
}
const FEEL: Record<Mood, number> = { off: 2, fresh: 3, hard: 1, tired: 2, bored: 2, grow: 4, fun: 3 };
function marks(st: State) {
  // 最近の調子を、性格で甘くも辛くも採点する
  return Math.max(1, Math.min(5, FEEL[work(st)] + (st.stress < 20 && st.month >= 3 ? 1 : 0) + (BIAS[st.kind] || 0)));
}
function sheet(st: State) {
  const i = words(st),
    ks = keys(st.stats),
    top = ks.reduce((a, b) => (st.stats[b] > st.stats[a] ? b : a)),
    low = ks.reduce((a, b) => (st.stats[b] < st.stats[a] ? b : a)),
    w = work(st),
    s = want(st),
    n = marks(st),
    put = (l: Five<readonly string[]>, x: string) => turn(st, l[i]).replace('{x}', x);
  return {
    work: { id: w, name: WORK[w][0], say: WORK[w][1][i] },
    want: s && { id: s, name: D.SKILLS[s].name, say: put(WANT, D.SKILLS[s].name) },
    good: { name: D.STATS[top], say: put(GOOD, D.STATS[top]) },
    weak: { name: D.STATS[low], say: put(WEAK, D.STATS[low]) },
    mark: { n, say: MARK[i][n <= 2 ? 0 : n <= 3 ? 1 : 2] },
  };
}
const ALL = [...Object.values(WORK).map((x) => x[1]), ...WANT.map((_, j) => WANT[j]), ...GOOD, ...WEAK, ...MARK];
export { sheet, KINDS, ALL, WORK };
