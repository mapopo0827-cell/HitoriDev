// 主人公との立ち話。三択の話題と、そのときの様子に合わせた返事
import * as D from './data.ts';
import * as S from './sim.ts';
import { entries, keys } from './util.ts';
import type { FurnId, JobId, NatureId, PersonId, PlaceId, State } from './types.ts';
const TOPICS = {
  how: '最近どう？',
  now: 'いま何してるの？',
  tired: '疲れてない？',
  work: '仕事は楽しい？',
  people: '職場の人とはどう？',
  dream: 'この先、どうしたい？',
  room: '部屋の居心地は？',
  food: 'ちゃんと食べてる？',
  praise: 'がんばってるね',
  first: '入社した日のこと、覚えてる？',
};
export type TopicId = keyof typeof TOPICS;
// c.doing は部屋での動き（art.ts の now）、c.h は時刻
type Lines = Record<string, string[]>;
interface Etc {
  far: string;
  work: string[];
  tiredWork: string;
  offWork: string;
  skill: string;
  offer: string;
  bare: string;
}
interface Words {
  NOW: Lines;
  ACT: Lines;
  JOB: Record<JobId, string>;
  ROOM: Partial<Record<FurnId, string>>;
  BOND: Record<PersonId, readonly string[]>;
  ETC: Etc;
}
interface Voice {
  hello: string[];
  change: string;
  how: string[][];
  tired: string[][];
  dream: string[][];
  food: string[][];
  praise: string[][];
  first: string[];
}
interface Ctx {
  doing: string;
  h: number;
  act?: string;
  skill?: string;
}
const NOW: Lines = {
  sleep: ['うとうとしてた…起きてるよ', '布団と打ち合わせ中'],
  dance: ['踊ってた。…見てた？', '新しいステップの検証中'],
  stretch: ['肩を伸ばしてた。ばきばき鳴る', '座りっぱなしだったから、体操'],
  lift: ['筋トレ。3日続いたら習慣って呼ぶ', '重いのは仕様です。このダンベル'],
  guitar: ['ギター。Fのコードがまだ鳴らない', '1曲だけ弾けるようになった'],
  game: ['ゲーム。あと1回だけ', 'ボスが強い。設計がいい'],
  coffee: ['コーヒーいれてた。飲む？', '豆を変えてみた。違いは勉強中'],
  water: ['水やり。新しい葉っぱが出てたよ', '植物は障害が起きる前に水をやる'],
  fish: ['魚を見てた。ずっと見ていられる', '右の魚、さっきからこっち見てる'],
};
const JOB: Words['JOB'] = {
  front: 'ボタンを1ピクセル動かして、満足してた',
  designer: '余白を足したら、急に息がしやすくなった',
  deseng: '描いた絵がそのまま動くの、何度見てもうれしい',
  back: '見えない所がきれいだと、よく眠れる',
  infra: '何も起きない日が、いちばんの成果',
  qa: '今日もいい虫がとれた',
  ai: '賢いのか適当なのか、まだ分からない相手と働いてる',
  lead: '自分で書くより、みんなが書けるほうがうれしくなってきた',
  fullstack: '端から端まで自分で作れるの、楽しいよ。忙しいけど',
  mobile: '電車で、作ったアプリを使ってる人を見かけた',
  artdir: '「なんか違う」を言葉にするのが仕事だと思う',
  pdm: '作らないと決めるのも、けっこう大事な仕事',
  creative: '「どうやったの？」って聞かれるのが好き',
  dsys: '部品がそろうと、みんなの手が速くなる',
  arch: '10年後の人に怒られない図を描いてる',
  dataeng: '汚れたデータがきれいになって流れていくの、気持ちいいよ',
  sre: '夜中に呼ばれない仕組みを、昼に作ってる',
  cloud: '雲の上に建物を建ててる感じ。請求書は地上に届く',
  sec: '守れた日は、誰にも気づかれない。それでいい',
  sdet: 'ロボットが代わりに100回押してくれる',
  research: '99回だめで、1回動いた。その1回がたまらない',
  aiprod: '賢い技術を、使いやすい形にしてる',
  cto: '技術の話より、人の話をする日が増えた',
  em: '後輩が自分より上手になった。いちばんうれしい',
};
const ACT: Lines = {
  code: ['{s}を書いてる。あと少しで動きそう', '{s}の練習。写すだけでも発見がある'],
  book: ['{s}の本。いま3回目の同じページ', '{s}の本を読んでる。付箋だらけになった'],
  ask: ['先輩に聞きに行くところ。質問をまとめてた', '15分悩んだから、聞いていいことにした'],
  review: ['レビュー中。人のコードは勉強になる', '「なぜ」を、やさしく書く練習をしてる'],
  project: ['打ち合わせ。「ざっくりでいい」の中身を聞いてる', 'お客さんと話してる。専門用語は禁止'],
  rest: ['休憩中。何もしないのも仕事のうち'],
  off: ['休んでる。何もしない練習中'],
  job: ['仕事の道具と遊んでた。半分は本気', '手を動かすと、考えがまとまるんだ'],
};
const ROOM: Words['ROOM'] = {
  aqua: '水槽を置いてから、早く帰りたくなった',
  bed: 'ベッドを替えたら、朝が来るのが早い',
  chair: 'いい椅子、もっと早く買えばよかった',
  server: '自宅サーバーの音で落ち着くようになった',
  plant: '植物に名前をつけた。教えないけど',
  coffee: 'コーヒーの匂いがする部屋になった',
  monitor: '画面が大きいと、エラーも大きい',
};
const BOND: Words['BOND'] = {
  miura: ['三浦さんから飴をもらった。無言で', '三浦さん、怖いけど最後まで聞いてくれる', '三浦さんに「任せた」って言われた。2回思い出した'],
  haya: ['同期の早川さん、いつも楽しそう', '早川さんがまた変なことを思いついてた', '早川さんとは、もう何でも話せる'],
};
const ETC: Etc = {
  far: '{p}さんとは、今もときどき連絡してる',
  work: ['分からないことが、昨日より1つ減った', '自分の書いたものが動くと、まだびっくりする'],
  tiredWork: '楽しい、と言いたいけど、今は眠い',
  offWork: '今は離れてる。…少しだけ恋しい',
  bare: 'まだ何もないけど、これから増やすんだ',
  offer: '依頼が来てるんだ。受けるか迷ってる',
  skill: '{s}が少し分かってきたところ',
};
// まじめな人は、いつも「です・ます」で話す
const POLITE: Words = {
  NOW: {
    sleep: ['少し横になっていました。起きています'],
    dance: ['踊っていました。…見なかったことにしてください'],
    stretch: ['体操です。1時間に1回と決めています'],
    lift: ['筋トレです。回数は記録しています'],
    guitar: ['ギターの練習です。教本の3ページ目です'],
    game: ['ゲームです。1日30分までと決めています'],
    coffee: ['コーヒーです。豆は15グラム量りました'],
    water: ['水やりです。曜日を決めています'],
    fish: ['魚の観察です。今日は2匹とも元気です'],
  },
  ACT: {
    code: ['{s}の練習です。計画どおりに進んでいます', '{s}を書いています。動作確認はこれからです'],
    book: ['{s}の本です。章ごとにまとめています', '{s}の本を読んでいます。いま2周目です'],
    ask: ['質問を3つにまとめました。聞いてきます'],
    review: ['レビュー中です。理由も必ず書きます'],
    project: ['打ち合わせです。議事録を取っています'],
    rest: ['休憩中です。これも予定のうちです'],
    off: ['休んでいます。休むのも仕事だと習いました'],
    job: ['道具の点検です。…少し楽しんでいました'],
  },
  JOB: {
    front: 'ボタンの位置がそろうと、落ち着きます',
    designer: '余白にも、すべて理由があります',
    deseng: '図面と画面が1ピクセルも違わない日が好きです',
    back: '見えない所こそ、きれいにしておきます',
    infra: '何も起きませんでした。いちばんの成果です',
    qa: '手順書どおりに、虫を1匹見つけました',
    ai: '賢い相手ですが、必ず答え合わせをします',
    lead: '全員が迷わない手順を作るのが楽しいです',
    fullstack: '端から端まで、責任を持って見ています',
    mobile: '電車で、作ったアプリを使う方を見かけました',
    artdir: '「なんか違う」を、言葉にする仕事です',
    pdm: '作らない理由も、必ず書いて残します',
    creative: '遊び心にも、設計書があります',
    dsys: '部品の名前を、全部そろえました',
    arch: '10年後の人が読める図を描いています',
    dataeng: 'データの欠けは、今日も0件でした',
    sre: '夜に呼ばれない仕組みを、昼に作っています',
    cloud: '構成図と請求書を、毎朝見比べています',
    sec: '守れた日は静かです。それでいいんです',
    sdet: '100回の確認を、ロボットに任せました',
    research: '99回の失敗も、すべて記録してあります',
    aiprod: '便利さと安全さを、両方確かめています',
    cto: '決めたことの理由を、みんなに話しています',
    em: '後輩が一人で発表しました。泣きそうでした',
  },
  ROOM: {
    aqua: '水槽の水温は、毎日記録しています',
    bed: 'ベッドを替えて、7時間眠れるようになりました',
    chair: 'いい椅子です。姿勢がよくなりました',
    server: '自宅サーバーの稼働率は99.9%です',
    plant: '植物の成長を、写真に残しています',
    coffee: 'コーヒーは1日3杯までにしています',
    monitor: '大きな画面で、見落としが減りました',
  },
  BOND: {
    miura: [
      '三浦さんに飴をいただきました。無言でした',
      '三浦さんは厳しいですが、最後まで聞いてくれます',
      '三浦さんに「任せた」と言われました。宝物です',
    ],
    haya: ['早川さんは、いつも楽しそうです', '早川さんの思いつきに、手順書をつけました', '早川さんには、弱音も言えます'],
  },
  ETC: {
    far: '{p}さんとは、今も連絡を取っています',
    work: ['分からないことが、昨日より1つ減りました', '自分のプログラムが動くと、まだ驚きます'],
    tiredWork: '楽しいです。ただ、今は少し眠いです',
    offWork: '今は離れています。…少し恋しいです',
    bare: '必要なものから、順番にそろえます',
    offer: '依頼が来ています。条件を整理中です',
    skill: '{s}が少し分かってきました',
  },
};
const PLAIN: Words = { NOW, ACT, JOB, ROOM, BOND, ETC };
// 口ぐせ。いましていることや仕事の話に、ときどき付く
const TAIL: Partial<Record<NatureId, string[]>> = {
  funny: ['すごくない？', 'ここ、笑う所ね'],
  easy: ['まあ、ゆっくりね', '急がない、急がない'],
  rival: ['次はもっとうまくやる', 'まだ上を目指せる'],
  sweet: ['…ねえ、見てて', 'ほめてもいいよ'],
};
// how・tired: 元気、疲れぎみ、限界（how の4つ目は休職中）／dream: 24歳まで、30歳まで、33歳まで、34歳／food: 夜中、朝、昼、夜／praise: ふつう、疲れているとき
const VOICE: Record<NatureId, Voice> = {
  serious: {
    hello: ['はい、何でしょう', 'お疲れさまです'],
    change: '最近、机の上がきれいです。気づきましたか',
    how: [
      ['順調です。予定より2日早いです', '問題ありません。報告書にもそう書きました'],
      ['少し疲れています。予定を見直します'],
      ['正直に言います。限界が近いです'],
      ['休んでいます。…落ち着きません', 'よく眠れました。8時間です'],
    ],
    tired: [
      ['大丈夫です。体調も記録しています'],
      ['少し疲れています。来月、休めると助かります'],
      ['休ませてください。予定に「休憩する」をお願いします'],
    ],
    dream: [
      ['{c}を、基礎から身につけたいです'],
      ['{c}なら任せて、と言えるようになりたいです'],
      ['学んだことを、次の人に残したいです'],
      ['計画表の最後の行に、やっと着きました'],
    ],
    food: [
      ['夜食は…少しだけです。内緒にしてください'],
      ['朝食は毎日、同じ時間です'],
      ['お昼はお弁当です。3日分、作り置きしました'],
      ['夕食は自炊です。野菜も入れました'],
    ],
    praise: [['ありがとうございます。励みになります', '当然のことです。…うれしいです'], ['…すみません、少し泣きそうです']],
    first: ['覚えています。議事録も残っています', '入社の日は、30分前に着いていました'],
  },
  funny: {
    hello: ['呼んだ？呼んだよね！', 'はいはーい！'],
    change: '最近、よく笑うねって言われる。照れるなあ',
    how: [
      ['絶好調！さっき本番で転んだけど！', '最高！理由は特にない！'],
      ['ちょい疲れ。でも冗談は言える！'],
      ['やばい、冗談が出てこない…'],
      ['休みを満喫中！逆に忙しい！'],
    ],
    tired: [['全然！あと3人分いける！'], ['疲れた！でも顔は元気でしょ？'], ['笑ってるけど、これ限界の顔。休憩ちょうだい！']],
    dream: [
      ['{c}で有名になって、サイン考える！'],
      ['{c}界の人気者になる！もう半分なってる！'],
      ['教科書に載りたい。写真は選ばせてね！'],
      ['見た？主役の最終回みたいでしょ！'],
    ],
    food: [
      ['夜中のラーメン！罪の味！'],
      ['朝からカツ丼！縁起がいい！'],
      ['お昼は大盛り！午後のことは知らない！'],
      ['夜は焼肉！…の動画を見てる'],
    ],
    praise: [['でしょ！？もう1回言って！', '知ってた！でも聞きたかった！'], ['…今それ言う？泣いちゃうって']],
    first: ['名刺を逆さまに渡した。伝説の始まりだね', '自己紹介でスベった。今でも夢に見る'],
  },
  easy: {
    hello: ['んー？なあに〜', 'あ、いらっしゃ〜い'],
    change: '最近、空を見る時間が増えたかも〜',
    how: [
      ['ぼちぼち〜。いい天気だねえ', 'ふつう〜。ふつうがいちばん〜'],
      ['ちょっと眠い〜。いつもか〜'],
      ['のんびりする元気もない…'],
      ['お休み最高〜。布団と仲良くなった〜'],
    ],
    tired: [['平気〜。さっき昼寝したし〜'], ['ちょっと休みたいかも〜。長めに〜'], ['もう動けない〜…「休憩する」入れて〜']],
    dream: [
      ['{c}が好きかも〜。まあ、そのうち〜'],
      ['{c}を、おじいさんみたいな速さでやりたい〜'],
      ['縁側で、のんびり人に教えたいなあ'],
      ['気づいたら着いてた〜。景色いいね〜'],
    ],
    food: [
      ['夜のお茶漬け、しみるねえ'],
      ['朝ごはん食べてたら、お昼になりそう〜'],
      ['お昼食べた〜。次は昼寝〜'],
      ['お鍋をことこと煮てるところ〜'],
    ],
    praise: [['えへへ〜。お茶でも飲む？', 'そう〜？ふつうにしてただけだよ〜'], ['ありがと〜…ちょっと元気出た']],
    first: ['電車を1本逃したけど、間に合った〜', '入社式で寝ちゃったのは内緒ね〜'],
  },
  rival: {
    hello: ['なに？今いいところなんだけど', '来たね。勝負する？'],
    change: '最近、負けると眠れない。…悪くない',
    how: [
      ['昨日の自分には勝った', '好調。でも、満足はしてない'],
      ['疲れてない。…って言いたかった'],
      ['くやしい。体がついてこない'],
      ['休むのも勝負のうち。…早く戻りたい'],
    ],
    tired: [['全然。まだ半分も出してない'], ['少しだけ。言っとくけど、少しだけだよ'], ['…負けた。「休憩する」を入れて。すぐ戻る']],
    dream: [
      ['{c}で、同期の誰にも負けたくない'],
      ['{c}でいちばんになる。もう決めた'],
      ['超えられる側になる。簡単には譲らない'],
      ['いい勝負だった。相手はずっと自分だったけど'],
    ],
    food: [
      ['夜食。あと1問解くための燃料'],
      ['朝から2杯食べた。先に動いた人が勝つ'],
      ['お昼は5分。…よくかめって怒られた'],
      ['夜は肉。明日も勝つから'],
    ],
    praise: [['当然。…もう少し言ってもいいけど', 'まだまだ。でも、ありがとう'], ['…今は優しくしないで。泣くから']],
    first: ['入社の日に、全員の顔を覚えた。ライバルだし', '最初のエラーは忘れない。もう勝ったけど'],
  },
  sweet: {
    hello: ['やっと来た。待ってたんだよ', 'あ！話しに来てくれたの？'],
    change: '最近、来てくれるのを待っちゃうんだよね',
    how: [
      ['元気だよ。来てくれたから、もっと元気', 'いい感じ。…もっと聞いてくれてもいいよ'],
      ['ちょっと疲れた。なぐさめて'],
      ['もうだめ。そばにいて…'],
      ['お休み中。ひまだから、話そうよ'],
    ],
    tired: [['大丈夫。でも、心配されるのは好き'], ['疲れたって言ったら、休ませてくれる？'], ['むり…「休憩する」入れてほしいな。お願い']],
    dream: [
      ['{c}ができたら、いちばんに見せるね'],
      ['{c}で、みんなに頼られたいな。たまに頼るけど'],
      ['後輩に甘えられる人になりたい。もう半分ずつ'],
      ['ここまで来たよ。ずっと見ててくれたよね'],
    ],
    food: [
      ['おなかすいて起きちゃった。一緒に食べよ'],
      ['朝ごはん、誰かと食べたいなあ'],
      ['お昼、早川さんの唐揚げを1個もらった'],
      ['今日の夕ごはん、何がいいと思う？'],
    ],
    praise: [['もっと。あと3回くらい', 'えへへ。今日はいい日だ'], ['…うん。もう少しだけ、ここにいて']],
    first: ['道に迷って、3人に助けてもらった', '隣の席に、すぐ話しかけちゃった'],
  },
};
const words = (st: State) => (st.kind === 'serious' ? POLITE : PLAIN),
  voice = (st: State) => VOICE[st.kind] || VOICE.easy,
  tone = (st: State) => (st.stress >= 80 ? 2 : st.stress >= 50 ? 1 : 0);
const tails = (st: State, l: string[]) =>
  TAIL[st.kind]
    ? [...l, ...l.filter((x) => !/[？）]$/.test(x)).map((x, i) => x + (/[。…！]$/.test(x) ? '' : '。') + TAIL[st.kind]![i % 2])]
    : l;
const OUTS: Record<PlaceId, string[]> = {
  gokon: ['合コン。自己紹介を3回かんだ', '料理を取り分ける係になってる'],
  live: ['ライブ！ごめん、よく聞こえない！', '次の曲が、いちばん好きなやつ！'],
  walk: ['散歩。川の音っていいね', '歩いてたら、ずっと直らなかったバグの原因が分かった'],
  date: ['デート中。…あとでね', 'いま、ちょっといいところ'],
};
const LINES: Record<TopicId, (st: State, c: Ctx) => string[]> = {
  how: (st, c) => {
    const E = words(st).ETC,
      v = voice(st).how;
    if (c.act === 'off') return v[3];
    const n = tone(st);
    return n ? v[n] : [...v[0], ...(c.skill ? [E.skill] : []), ...(st.offer ? [E.offer] : [])];
  },
  now: (st, c) => {
    const W = words(st),
      go = S.doing(st).go;
    if (c.doing === 'blue') return st.kind === 'serious' ? ['毛布の中にいます。もう少しだけ'] : ['毛布の中。もう少しだけ、このまま'];
    if (c.doing === 'away' && go) return OUTS[go];
    return tails(st, W.NOW[c.doing] || (c.doing === 'job' ? W.ACT.job : W.ACT[c.act!]));
  },
  tired: (st) => voice(st).tired[tone(st)],
  work: (st, c) => {
    const W = words(st);
    return c.act === 'off' ? [W.ETC.offWork] : st.stress >= 80 ? [W.ETC.tiredWork] : tails(st, st.job ? [W.JOB[st.job]] : W.ETC.work);
  },
  people: (st) => {
    const W = words(st);
    return entries(D.PEOPLE).map(([k, p]) =>
      S.near(st, k) ? W.BOND[k][st.bond[k] >= 60 ? 2 : st.bond[k] >= 25 ? 1 : 0] : W.ETC.far.replace('{p}', p.name),
    );
  },
  dream: (st) =>
    voice(st).dream[st.month >= 144 ? 3 : st.month >= 108 ? 2 : st.month >= 36 ? 1 : 0].map((x) => x.replace('{c}', D.CATS[S.best(st)][0])),
  room: (st) => {
    const W = words(st),
      l = keys(W.ROOM)
        .filter((k) => st.furn.includes(k))
        .map((k) => W.ROOM[k]!);
    return l.length ? l : [W.ETC.bare];
  },
  food: (st, c) => voice(st).food[c.h >= 22 || c.h < 5 ? 0 : c.h < 11 ? 1 : c.h < 16 ? 2 : 3],
  praise: (st) => voice(st).praise[st.stress >= 70 ? 1 : 0],
  first: (st) => voice(st).first,
};
const fill = (l: string[], c: { skill?: string }) => l.map((x) => x.replace('{s}', c.skill || 'プログラム'));
const hello = (st: State, r = Math.random) => {
  const v = voice(st);
  return st.changed ? v.change : v.hello[Math.floor(r() * v.hello.length)];
}; // 性格が変わったあとの1回目は、本人が気づいたことを言う
const ready = (st: State, k: TopicId) => (k === 'first' ? st.month >= 12 : k === 'people' ? st.month >= 2 : true);
function picks(st: State, asked: TopicId[] = [], r = Math.random) {
  // 三択。聞いたばかりの話題は出さない。はじめは必ず「最近どう？」
  const left = keys(TOPICS).filter((k) => ready(st, k) && !asked.slice(-4).includes(k)),
    out: TopicId[] = asked.length ? [] : ['how'];
  while (out.length < 3) {
    const l = left.filter((k) => !out.includes(k));
    out.push(l[Math.floor(r() * l.length)]);
  }
  return out;
}
function answer(st: State, k: TopicId, c: Ctx, last: string, r = Math.random) {
  const p = S.doing(st),
    o = { ...c, act: p.a, skill: p.s ? D.SKILLS[p.s].name : '' },
    all = fill(LINES[k](st, o), o),
    l = all.length > 1 ? all.filter((x) => x !== last) : all;
  return l[Math.floor(r() * l.length)];
}
export { TOPICS, LINES, NOW, JOB, POLITE, VOICE, fill, hello, picks, answer };
