// 変な夢。ゲームの不具合かと思ったら夢だった、という小ネタ。計算は sim.js から呼ぶ
// 起きるまでは、画面のどこにも「夢」とは書かない
import type { BugId, DreamId, OddState, Report, State } from './types.ts';
type Rnd = (st: State) => number;
const FEEDER = { name: 'ねこの自動ごはん機', price: 4, note: '決まった時間に、ごはんが出る' };
const FEEDS: readonly (readonly [string, string])[] = [
  ['毎日、適量をあげる', 'ごはん機は、毎朝7時に静かに動く。ねこは6時55分から待っている。'],
  ['とりあえず、たくさんあげる', 'お皿に、ごはんの山ができた。ねこは、こちらを二度見した。'],
];
const GROW = 3; // たくさんあげてから、部屋がねこで埋まるまでの月数
// 大きすぎるもののクイズ。a の先頭が正解。画面に出すときに並べかえる
interface Quiz {
  id: string;
  theme: string;
  q: string;
  a: readonly [string, string, string];
}
const QUIZ: readonly Quiz[] = [
  { id: 'animal', theme: '大きすぎる動物', q: '地球でいちばん大きい動物は？', a: ['シロナガスクジラ', 'アフリカゾウ', 'ジンベエザメ'] },
  { id: 'planet', theme: '大きすぎる星', q: '太陽系でいちばん大きい惑星は？', a: ['木星', '土星', '地球'] },
  { id: 'sun', theme: '大きすぎる太陽', q: '太陽の直径は、地球のおよそ何倍？', a: ['109倍', '11倍', '1090倍'] },
  { id: 'file', theme: '大きすぎるファイル', q: '送ったデータが大きすぎるとき、サーバーが返す番号は？', a: ['413', '404', '301'] },
  {
    id: 'int',
    theme: '大きすぎる数',
    q: 'JavaScriptのNumberで、安全に扱える最大の整数は？',
    a: ['2の53乗 − 1', '2の31乗 − 1', '2の64乗 − 1'],
  },
  { id: 'tower', theme: '大きすぎる塔', q: '東京スカイツリーの高さは？', a: ['634m', '333m', '828m'] },
  { id: 'egg', theme: '大きすぎる卵', q: '今いる鳥で、いちばん大きい卵を産むのは？', a: ['ダチョウ', 'コウテイペンギン', 'ハクチョウ'] },
  { id: 'lake', theme: '大きすぎる湖', q: '日本でいちばん広い湖は？', a: ['琵琶湖', '霞ヶ浦', 'サロマ湖'] },
];
// 画面が壊れる夢。ok が正しい直し方の番号。壊れるのは見た目だけで、記録には触らない
interface Bug {
  id: BugId;
  name: string;
  text: string;
  a: readonly string[];
  ok: number;
  good: string;
  bad: readonly (string | null)[];
}
const BUGS: readonly Bug[] = [
  {
    id: 'pay',
    name: '月給が「−1円」',
    text: '名簿から月給を探すプログラムは、見つからないと「−1」を返す。それを、そのまま画面に出している。',
    a: ['1円を足して、0円にする', '「−1」が返ったら、金額として出さない', '−1円ぶん、働くのをやめる'],
    ok: 1,
    good: '月給が、元の金額に戻った。',
    bad: ['0円になった。よけいに悲しい。すぐに戻した。', '', '働くのをやめても、−1円のままだった。'],
  },
  {
    id: 'text',
    name: '文字が読めない',
    text: '「月給」が「譛育ｵｦ」のようになっている。UTF-8で書いた文を、Shift_JISのつもりで読んでいるらしい。',
    a: ['UTF-8として読み直す', '読めるようになるまで、見つめる', '文字を大きくする'],
    ok: 0,
    good: '文字が、読めるようになった。',
    bad: ['', '5分見つめた。少し読める気がしたが、気のせいだった。', '読めない文字が、大きくなった。すぐに戻した。'],
  },
  {
    id: 'room',
    name: '部屋が逆さま',
    text: '部屋の絵に「rotate(180deg)」という指定がついている。書いた人の名前は、自分だった。',
    a: ['スマホを逆さに持つ', 'もう一度「rotate(180deg)」を足して、理由は書かない', '「rotate(180deg)」を消す'],
    ok: 2,
    good: '部屋が、元の向きに戻った。',
    bad: ['部屋は直った。ほかの全部が逆さまになった。', '直ったように見えた。でも、来月の自分が困るのでやめた。', ''],
  },
];
// 三浦さんが38人いる夢。n はそのとき残っている人数、ok が本物の番号
interface Round {
  n: number;
  text: string;
  ask: string;
  a: readonly string[];
  ok: number;
  good?: string;
  bad: readonly (string | null)[];
}
const ROUNDS: readonly Round[] = [
  {
    n: 38,
    text: '職場に行くと、全員が三浦さんだった。数えると38人いる。本物は、1人だけらしい。',
    ask: '「1時間、同じ所で止まっています」と相談した。本物の答えは？',
    a: ['「3日考えて、分からなければ寝て」', '「15分考えて分からなければ、聞いて」', '「私も、何も分からない」'],
    ok: 1,
    good: '「それだ」。26人の三浦さんが、うなずいて帰っていった。',
    bad: ['その三浦さんは、立ったまま寝てしまった。本物ではなさそうだ。', '', 'その三浦さんは、こちらより困っていた。本物ではなさそうだ。'],
  },
  {
    n: 12,
    text: '残りは12人。全員が、こちらを見ている。',
    ask: '「本番を壊しました」と報告した。本物の答えは？',
    a: ['「まず、逃げよう」', '「大丈夫。前から壊れてた」', '「まず、何もしないで。順番に教えて」'],
    ok: 2,
    good: '9人の三浦さんが、定時で帰っていった。',
    bad: ['その三浦さんは、もう走りだしていた。本物ではなさそうだ。', 'その三浦さんは、目を合わせてくれない。本物ではなさそうだ。', ''],
  },
  {
    n: 3,
    text: '残りは3人。3人とも「私が本物」と言っている。',
    ask: 'ポケットの中を見せてもらった。本物は？',
    a: ['飴が1つ', '唐揚げが1つ。袋には入っていない', '小さい三浦さんが1人'],
    ok: 0,
    bad: [
      '',
      '「唐揚げは好きだけど、ポケットには入れない」と、別の三浦さんが言った。',
      '小さい三浦さんも「私が本物」と言った。話がややこしくなった。',
    ],
  },
];
// 終わらない月曜日。働くとまた月曜日。rest を選ぶと目が覚める。最後の朝は休むしかない
interface Monday {
  text: readonly string[];
  a: readonly (readonly [string, string?])[];
}
const MONDAYS: readonly Monday[] = [
  {
    text: ['月曜日の朝。目覚ましが鳴った。', '今日は何をする？'],
    a: [
      ['コードを書く', '夜までかけて、1つの機能ができあがった。'],
      ['会議に出る', '会議は3つあった。次の会議の日も決まった。'],
      ['メールを返す', '48件のメールに、全部返事をした。'],
    ],
  },
  {
    text: ['目覚ましが鳴った。また、月曜日だった。', '早川さんが「週末、カレー作りすぎた」と話している。昨日も聞いた話だ。'],
    a: [
      ['コードを書く', 'きのうと同じ機能が、もう一度できあがった。'],
      ['早川さんに「昨日も聞いた」と言う', '「昨日は日曜日だよ」と笑われた。'],
      ['休む'],
    ],
  },
  {
    text: ['目覚ましが鳴った。まだ、月曜日だった。', '書いたはずのコードが、全部消えている。返したはずのメールも、48件残っている。'],
    a: [
      ['もう一度、最初から書く', '前より速く書けた。でも、うれしくない。'],
      ['メールを、もう一度返す', '48件に返事をした。すぐに48件届いた。'],
      ['休む'],
    ],
  },
  {
    text: ['目覚ましが鳴った。やっぱり、月曜日だった。', '予定表が、会議で埋まっている。'],
    a: [
      ['会議に出る', '「月曜日を減らすには」という会議だった。答えは出なかった。'],
      ['別の会議に出る', 'さっきの会議の、感想を話す会議だった。'],
      ['休む'],
    ],
  },
  { text: ['目覚ましが鳴る前に、三浦さんが部屋に来た。', '「働きすぎ。今日は休んで」'], a: [['休む']] },
];
const DREAMS: Record<DreamId, string> = {
  giant: '大きすぎるねこ',
  pair: 'ふたりの共同制作',
  glitch: '−1円の朝',
  many: '三浦さんが38人',
  monday: '終わらない月曜日',
};
const TITLES: Record<DreamId | 'feed', string> = {
  feed: 'ごはん機の設定',
  giant: '部屋が、せまい',
  pair: '早川さんの、大事な話',
  glitch: '画面が、おかしい',
  many: '三浦さんが、多い',
  monday: '月曜日の朝',
};
const fresh = (): OddState => ({ own: 0, feed: 0, size: 0, at: 0, pairAt: 0, evs: [], quiz: null, asked: [], had: [] });
const first = (st: State): DreamId | 'feed' | undefined => (st.odd.own && !st.odd.feed ? 'feed' : st.odd.evs[0]);
function buy(st: State, cut1: (x: number) => number) {
  if (st.odd.own || !st.life.cat || st.money < FEEDER.price) return false;
  st.money = cut1(st.money - FEEDER.price);
  st.odd.own = 1;
  st.log.push({ m: st.month, text: FEEDER.name + 'を買った' });
  return true;
}
function feed(st: State, n: number) {
  const O = st.odd;
  if (!O.own || O.evs.includes('giant') || !FEEDS[n - 1]) return '';
  if (O.feed !== n) O.at = st.month;
  O.feed = n;
  if (n === 1) O.size = 0;
  return FEEDS[n - 1][1];
}
function ask(st: State, rnd: Rnd) {
  // まだ出ていない問題から1つ。答えの並びも決めておく
  const O = st.odd;
  let l: readonly Quiz[] = QUIZ.filter((q) => !O.asked.includes(q.id));
  if (!l.length) {
    O.asked = [];
    l = QUIZ;
  }
  const q = l[Math.floor(rnd(st) * l.length)],
    o = [0, 1, 2];
  for (let i = 2; i > 0; i--) {
    const j = Math.floor(rnd(st) * (i + 1));
    [o[i], o[j]] = [o[j], o[i]];
  }
  O.asked.push(q.id);
  O.quiz = { id: q.id, o };
}
function month(st: State, rep: Report, rnd: Rnd) {
  // 1か月が終わった
  const O = st.odd;
  if (O.feed === 1) st.stress = Math.max(0, st.stress - 1);
  if (O.feed === 2 && O.size < GROW) {
    O.size = Math.min(GROW, st.month - O.at);
    if (O.size === GROW) {
      ask(st, rnd);
      O.evs.push('giant');
      rep.odd.push('giant');
    }
  }
  const l = (['glitch', 'many', 'monday'] as const).filter((k) => !O.had.includes(k)); // いつか急に起きる夢。続けては起きない
  if (
    l.length &&
    !O.evs.length &&
    !O.size &&
    !O.pairAt &&
    st.month >= 14 &&
    st.month % 36 &&
    st.month - (O.last || 0) >= 6 &&
    rnd(st) < 0.1 + (st.stress >= 60 && l.includes('monday') ? 0.15 : 0)
  ) {
    const k = st.stress >= 60 && l.includes('monday') ? 'monday' : l[Math.floor(rnd(st) * l.length)];
    O.fixed = [];
    O.step = O.loop = 0; // 疲れていると、月曜日の夢を見やすい
    O.evs.push(k);
    rep.odd.push(k);
  }
  if (O.pairAt && st.month >= O.pairAt) {
    O.pairAt = 0;
    O.evs.push('pair');
    rep.odd.push('pair');
  }
}
function quiz(st: State) {
  const z = st.odd.quiz,
    q = z && QUIZ.find((x) => x.id === z.id);
  return z && q && { theme: q.theme, q: q.q, a: z.o.map((i) => q.a[i]), right: q.a[0] };
}
function wake(st: State, id: DreamId) {
  const O = st.odd;
  O.evs = O.evs.filter((e) => e !== id);
  if (!O.had.includes(id)) O.had.push(id);
  O.last = st.month;
  st.log.push({ m: st.month, text: '変な夢を見た' });
}
function answer(st: State, i: number) {
  // クイズに答えて、目が覚める
  if (first(st) !== 'giant') return null;
  const z = quiz(st);
  if (!z || !z.a[i]) return null;
  const ok = z.a[i] === z.right;
  st.odd.size = 0;
  st.odd.feed = 1;
  st.odd.quiz = null;
  wake(st, 'giant');
  st.stress = Math.max(0, Math.min(99, st.stress + (ok ? -8 : 5)));
  return { id: 'giant', ok, right: z.right, st: ok ? -8 : 5 };
}
function hit(st: State) {
  if (first(st) !== 'pair') return null;
  wake(st, 'pair');
  st.stress = Math.max(0, st.stress - 5);
  return { id: 'pair', st: -5 };
}
const bugs = (st: State) => BUGS.filter((b) => !(st.odd.fixed || []).includes(b.id)); // まだ直していない所
const broken = (st: State, id: BugId) => st.odd.evs.includes('glitch') && bugs(st).some((b) => b.id === id);
function repair(st: State, i: number) {
  // 直し方を選ぶ。間違えても、もう一度選べる
  if (first(st) !== 'glitch') return null;
  const b = bugs(st)[0];
  if (!b || !b.a[i]) return null;
  if (i !== b.ok) return { id: 'glitch', ok: false, say: b.bad[i] };
  st.odd.fixed = [...(st.odd.fixed || []), b.id];
  if (bugs(st).length) return { id: 'glitch', ok: true, say: b.good };
  wake(st, 'glitch');
  st.odd.fixed = [];
  st.stress = Math.max(0, st.stress - 6);
  return { id: 'glitch', ok: true, done: true, st: -6 };
}
const round = (st: State): Round | undefined => ROUNDS[st.odd.step || 0];
function pickReal(st: State, i: number) {
  // 本物を選ぶ。間違えても、もう一度選べる
  if (first(st) !== 'many') return null;
  const r = round(st);
  if (!r || !r.a[i]) return null;
  if (i !== r.ok) return { id: 'many', ok: false, say: r.bad[i] };
  st.odd.step = (st.odd.step || 0) + 1;
  if (round(st)) return { id: 'many', ok: true, say: r.good };
  wake(st, 'many');
  st.odd.step = 0;
  st.stress = Math.max(0, st.stress - 6);
  return { id: 'many', ok: true, done: true, st: -6 };
}
const monday = (st: State): Monday | undefined => MONDAYS[st.odd.loop || 0];
function spend(st: State, i: number) {
  // 月曜日をすごす。働くと、また月曜日になる
  if (first(st) !== 'monday') return null;
  const m = monday(st),
    x = m && m.a[i];
  if (!x) return null;
  const last = (st.odd.loop || 0) === MONDAYS.length - 1;
  if (x[1]) {
    st.odd.loop = (st.odd.loop || 0) + 1;
    return { id: 'monday', say: x[1] };
  }
  wake(st, 'monday');
  st.odd.loop = 0;
  st.stress = Math.max(0, st.stress - 10);
  return { id: 'monday', done: true, last, st: -10 };
}
export {
  MONDAYS,
  monday,
  spend,
  ROUNDS,
  round,
  pickReal,
  BUGS,
  bugs,
  broken,
  repair,
  FEEDER,
  FEEDS,
  GROW,
  QUIZ,
  DREAMS,
  TITLES,
  fresh,
  first,
  buy,
  feed,
  month,
  quiz,
  answer,
  hit,
};
