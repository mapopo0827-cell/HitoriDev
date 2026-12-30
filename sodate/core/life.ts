// 仕事以外の暮らし。おでかけ、恋人、失恋、友人、ねこ、34歳の春。計算は sim.js から呼ぶ
// 行き先。pay: 貯金から出す万円、stress: ストレス、note: 育成画面の説明
import { keys } from './util.ts';
import type {
  Cand,
  Doing,
  EndId,
  EventId,
  Helpers,
  LifeEvent,
  LifeEventId,
  LifePick,
  LifeState,
  Love,
  Lover,
  LoverId,
  Partner,
  Place,
  PlaceId,
  Report,
  SexId,
  State,
} from './types.ts';
export const PLACES_RAW = {
  gokon: { name: '合コン', pay: 3, stress: -15, note: '恋人ができるかも' },
  live: { name: '推しのライブ', pay: 5, stress: -45, note: 'よく発散できる。友人ができるかも' },
  walk: { name: '川沿いの散歩', pay: 0, stress: -30, note: '無料。だれかに会えるかも' },
  date: { name: 'デート', pay: 3, stress: -32, note: '恋人と仲が深まる' },
} as const;
const PLACES: Record<PlaceId, Place> = PLACES_RAW;
const LIKES = { w: '女性', m: '男性', both: 'どちらも' };
// 恋人の候補。month: 付き合っている間、毎月変わるもの
const LOVERS_A = {
  hoiku: {
    job: '保育士',
    line: '今日、4歳の子に求婚されました。返事は、まだです',
    month: { st: -3 },
    good: '一緒にいると、ストレスが毎月3減る',
    bad: '朝が早くて、夜はあまり会えない',
    w: { name: 'ひより', hair: 1, look: { wear: 6, top: '#f2a65a', color: '#6b4030', style: 7 } },
    m: { name: 'そうた', hair: 0, look: { wear: 6, top: '#6fb3a0', color: '#4a3530', style: 2 } },
    date: [
      '動物園に行った。{n}さんは、どの動物の鳴きまねも本気だった',
      '公園でお弁当を食べた。どんぐりを12個もらった',
      '夕方に解散した。明日も朝6時に起きるらしい',
    ],
    ev: {
      title: '折り紙の山',
      text: ['{n}さんの家に行くと、机に折り紙が山になっていた。', '「明日の誕生日会で使うんだ。あと60個、終わらない」'],
      pick: [
        {
          t: '「手伝うよ」',
          near: 14,
          st: 4,
          d: { focus: 2 },
          out: '夜11時までかかった。あなたの折ったかぶとは、「かにだね」と園児にほめられたらしい。',
        },
        {
          t: '「折り紙を折る機械、作ろうか」',
          near: 6,
          d: { impl: 3 },
          out: '「気持ちだけもらうね」と笑われた。手で折るのが大事なのだという。',
        },
      ],
    },
  },
  it: {
    job: 'ITエンジニア',
    line: 'その障害、先週うちの会社でも起きました',
    month: { st: 1, d: { arch: 0.35, logic: 0.35 } },
    good: '設計力と論理的思考が、毎月少し伸びる',
    bad: '仕事の話が止まらず、ストレスが毎月1増える',
    w: { name: 'みお', hair: 0, look: { wear: 0, top: '#4a7fb5', color: '#23384a', style: 1, glass: 'round' } },
    m: { name: 'はると', hair: 0, look: { wear: 0, top: '#5d6b8c', color: '#2f2838', style: 0, glass: 'square' } },
    date: [
      '映画を見た。帰り道は、字幕の出し方の話で1時間たった',
      '水族館に行った。2人とも、水温の監視画面の前から動かなかった',
      '喫茶店で、おたがいの失敗談を言い合った。引き分けだった',
    ],
    ev: {
      title: '休日の電話',
      text: ['デートの途中で、{n}さんの電話が鳴った。会社のサービスが止まったらしい。', '「ごめん、30分だけ待ってて」'],
      pick: [
        {
          t: '「一緒に原因を探そう」',
          near: 14,
          st: 5,
          d: { trouble: 3 },
          out: '喫茶店で2人並んで画面を見た。原因は、期限の切れた証明書だった。',
        },
        {
          t: '「待ってるよ。ゆっくりでいい」',
          near: 9,
          st: -4,
          out: '30分は2時間になった。{n}さんは、おわびにケーキを2つおごってくれた。',
        },
      ],
    },
  },
  biyou: {
    job: '美容師',
    line: 'その寝ぐせ、ずっと気になってました',
    month: { d: { color: 0.35, ui: 0.35 } },
    good: '色彩感覚とUIデザインが、毎月少し伸びる',
    bad: '土日が仕事で、休みが合いにくい',
    w: { name: 'れな', hair: 0, look: { wear: 2, top: '#34343f', color: '#d9738f', style: 0 } },
    m: { name: 'れん', hair: 0, look: { wear: 2, top: '#34343f', color: '#d9a05a', style: 3 } },
    date: [
      '服を見に行った。1着買うつもりが、3着になった',
      '月曜の夜に会った。{n}さんの休みは、火曜だけらしい',
      '花火を見た。{n}さんは、花火より通る人の髪型を見ていた',
    ],
    ev: {
      title: '練習台',
      text: ['「新しい切り方を練習したいんだけど」。{n}さんが、はさみを持って言った。', '「頭、貸してくれない？」'],
      pick: [
        {
          t: '「いいよ、好きに切って」',
          near: 14,
          d: { color: 3 },
          out: '次の日、職場で5人に髪をほめられた。1人には、新しく入った人だと思われた。',
        },
        { t: '「前髪だけなら」', near: 7, st: -3, out: '前髪だけで40分かかった。まっすぐさは、定規でも測れるくらいだった。' },
      ],
    },
  },
} as const;
const LOVERS_B = {
  shobo: {
    job: '消防士',
    line: '休みの日も、つい非常口を確かめてしまいます',
    month: { d: { trouble: 0.35, focus: 0.35 } },
    good: '障害対応と集中力が、毎月少し伸びる',
    bad: '丸1日の勤務があり、急に会えなくなることもある',
    w: { name: 'あかり', hair: 0, look: { wear: 2, top: '#e8702a', color: '#2f2838', style: 3 } },
    m: { name: 'だいち', hair: 0, look: { wear: 2, top: '#e8702a', color: '#2f2838', style: 0 } },
    date: [
      '山に登った。{n}さんは、息も切らさず2人分の荷物を持っていた',
      '焼肉に行った。{n}さんは、火加減にとてもきびしかった',
      '夜勤明けに会った。{n}さんは、映画の最初の5分で眠った',
    ],
    ev: {
      title: '部屋の点検',
      text: ['部屋に来た{n}さんが、机の下を見て真顔になった。', '「このコンセント、つなぎすぎ。火事になるよ」'],
      pick: [
        {
          t: '「今すぐ、全部片づけよう」',
          near: 14,
          st: 3,
          d: { trouble: 3 },
          out: '2人で半日かけて配線をやり直した。最後に、消火器の使い方も教わった。',
        },
        {
          t: '「どれから抜けばいい？」',
          near: 8,
          d: { infra: 2 },
          out: '{n}さんは、1本ずつ指さして教えてくれた。半分は、何にもつながっていなかった。',
        },
      ],
    },
  },
  interior: {
    job: 'インテリアデザイナー',
    line: 'このお店、照明がいいですね。つい見ちゃいます',
    month: { d: { ux: 0.35, color: 0.35 } },
    good: 'UX設計と色彩感覚が、毎月少し伸びる',
    bad: '工事の完成が近づくと、連絡がおそくなる',
    w: { name: 'ゆい', hair: 0, look: { wear: 5, top: '#7d9b76', color: '#8a5a3c', style: 7 } },
    m: { name: 'いつき', hair: 0, look: { wear: 5, top: '#5b7f95', color: '#5b4036', style: 6 } },
    date: [
      '家具屋に行った。いすに27脚座って、1脚も買わなかった',
      '古い喫茶店に行った。{n}さんは、壁の高さを手で測っていた',
      '美術館に行った。{n}さんがいちばん長く見たのは、階段だった',
    ],
    ev: {
      title: '部屋の模様がえ',
      text: ['部屋に来た{n}さんが、巻き尺を取り出した。', '「机の向き、変えてみない？ もっと集中できると思う」'],
      pick: [
        {
          t: '「まかせる。好きに動かして」',
          near: 14,
          st: -4,
          d: { ux: 3 },
          out: '1日中、2人で家具を動かした。次の朝、机に朝日が当たって、いつもより早く目が覚めた。',
        },
        { t: '「まず、図面で見せて」', near: 8, d: { arch: 3 }, out: '{n}さんは10分で図面をかいた。家具の寸法は、全部覚えていた。' },
      ],
    },
  },
} as const;
export const LOVERS_RAW = { ...LOVERS_A, ...LOVERS_B };
const LOVERS: Record<LoverId, Lover> = LOVERS_RAW;
// 主人公の性別で、合コンで出会う3人が変わる。決めていなければ、5つの職業から3人
const SEXES = { w: '女性', m: '男性', x: '決めない' },
  SETS: Record<SexId, readonly LoverId[]> = { w: ['shobo', 'it', 'interior'], m: ['hoiku', 'it', 'biyou'] };
const NAO: Partner = { name: 'ナオ', hair: 0, look: { wear: 4, top: '#e2574c', color: '#7c5fae', style: 8 } };
const FANS: readonly Omit<Partner, 'name'>[] = [
  { hair: 0, look: { wear: 0, top: '#5aa876', color: '#6b4030', style: 6 } },
  { hair: 0, look: { wear: 2, top: '#ffcf5c', color: '#2f2838', style: 3 } },
  { hair: 0, look: { wear: 5, top: '#8a74cf', color: '#a8643a', style: 1 } },
];
// 出来事。who: love / nao / cat。go と n: その行き先に n 回行ったら起きる。again: もう一度聞くまでの月数
const EVENTS_A = {
  warn: {
    who: 'love',
    title: '「最近、忙しい？」',
    text: ['{n}さんから連絡が来た。「最近、忙しい？ しばらく会ってないよね」'],
    more: ['', '', '「次は、もう言わないと思う」'],
    pick: [
      {
        t: '「今週末は、2人で過ごそう」',
        near: 8,
        st: -6,
        pay: 2,
        meet: 1,
        out: '駅前で待ち合わせた。会ってすぐ、2人とも同じ店の話をした。',
      },
      { t: '「ごめん、今は仕事が大変で」', near: -12, sorry: 1, out: '「わかった。体に気をつけて」。返事は、いつもより短かった。' },
    ],
  },
  bye: {
    who: 'love',
    title: '別れ',
    text: ['{n}さんに呼び出された。', '「ずっと、待っている側だった。もう、終わりにしたい」'],
    pick: [{ t: '「……わかった」', out: '帰り道のことを、よく覚えていない。しばらく、仕事も手につきそうにない。' }],
  },
  home: {
    who: 'love',
    title: '一緒に暮らす話',
    again: 6,
    text: ['「部屋、もうほとんど2人で使ってるよね」。{n}さんが言った。', '「いっそ、一緒に暮らさない？」'],
    pick: [
      {
        t: '「暮らそう」',
        near: 10,
        st: -8,
        pay: 40,
        lived: 1,
        out: '2人用の食器と棚をそろえた。週末、{n}さんの荷物が届いて、歯ブラシが2本になった。',
      },
      { t: '「もう少し、今のままがいい」', near: -4, no: 1, out: '「わかった。急がなくていいよ」。半年くらいしたら、また話すことにした。' },
    ],
  },
  live1: {
    who: 'nao',
    go: 'live',
    n: 1,
    title: 'となりの席の人',
    text: ['ライブで、となりの席の人が泣いていた。', '「すみません。この曲、10年待ってたので」'],
    pick: [
      {
        t: '「タオル、使いますか」',
        fr: 18,
        d: { comm: 2 },
        out: 'その人はナオさんといった。次のライブで、洗ったタオルを返してくれるらしい。',
      },
      { t: '「わかります。私も泣きそうです」', fr: 18, st: -5, out: '2人で泣いた。名前はナオさん。同じ推しを、同じ年から応援していた。' },
    ],
  },
  live2: {
    who: 'nao',
    go: 'live',
    n: 4,
    title: '終電の時間',
    text: ['ライブのあと、ナオさんとファン仲間のご飯に行った。', '話が終わらない。もう終電の時間だ。'],
    pick: [
      { t: '「朝まで話そう」', fr: 20, st: 6, d: { comm: 3 }, out: '始発を待つ駅で、全員が同じ曲を口ずさんでいた。' },
      { t: '「今日は終電で帰るね」', fr: 12, st: -5, out: '電車の中で、写真が23枚送られてきた。全部に自分が写っていた。' },
    ],
  },
  live3: {
    who: 'nao',
    go: 'live',
    n: 7,
    title: 'ライブと仕事が同じ日',
    text: ['推しの10周年ライブと、仕事の大事なリリースが同じ日になった。', 'ナオさんから「席、となりだよ」と連絡が来た。'],
    pick: [
      {
        t: '「ライブに行く」',
        fr: 20,
        st: -14,
        out: '準備を前の日に終わらせ、当日は職場の人に任せた。アンコールのころ、「無事に終わった」と連絡が来た。',
      },
      {
        t: '「今回は仕事を選ぶ」',
        fr: 6,
        up: 1.5,
        d: { trouble: 2 },
        out: 'リリースは成功し、月給が上がった。夜、ナオさんから会場の音が30秒だけ送られてきた。',
      },
    ],
  },
  live4: {
    who: 'nao',
    go: 'live',
    n: 10,
    again: 6,
    title: 'みんなで集まる場所',
    text: ['「次のライブの応援うちわ、みんなで作ろうよ」。ナオさんが言った。', '「部屋、借りてもいい？」'],
    pick: [
      {
        t: '「うちでやろう」',
        fr: 20,
        crew: 1,
        out: '6畳に6人。床は色紙だらけになり、カレーは全員がおかわりした。それから、ときどき部屋に集まるようになった。',
      },
      { t: '「今回は、外の店にしよう」', fr: 6, no: 1, out: '店でも楽しかった。ナオさんは「次は部屋で」と、まだあきらめていない。' },
    ],
  },
  walk1: {
    who: 'cat',
    go: 'walk',
    n: 1,
    title: '草むらの声',
    text: ['川沿いの草むらから、小さな鳴き声がした。', '茶色いねこが、こちらを見ている。'],
    pick: [
      { t: 'しゃがんで、待ってみる', st: -4, out: '5分後、ねこはくつのにおいをかいで帰っていった。合格かどうかは、分からない。' },
      { t: '手をふって、通りすぎる', d: { curio: 2 }, out: '10歩歩いてふり返ると、ねこもまだこちらを見ていた。' },
    ],
  },
  walk2: {
    who: 'cat',
    go: 'walk',
    n: 4,
    title: 'また会ったねこ',
    text: ['同じ場所に、あの茶色いねこがいた。前より少しやせている。'],
    pick: [
      { t: 'ねこ用のごはんを買ってくる', pay: 1, st: -4, out: '全部食べた。帰ろうとすると、橋のところまでついてきた。' },
      { t: '飼い主がいないか、町の人に聞く', d: { comm: 2 }, out: '迷子の届けは出ていなかった。飼い主は、いないようだ。' },
    ],
  },
  walk3: {
    who: 'cat',
    go: 'walk',
    n: 8,
    again: 6,
    title: '雨の日のねこ',
    text: ['急に雨が降ってきた。', 'あの茶色いねこが、あなたの傘の下に入ってきて、動かない。'],
    pick: [
      { t: '「うちに来る？」', cat: 1, st: -10, out: '家でふいてあげると、ひざの上で眠った。今日から、この部屋にはねこがいる。' },
      { t: '雨がやむまで、一緒にいる', no: 1, st: -5, out: '30分で雨はやんだ。ねこは一度だけ鳴いて、草むらへ帰っていった。' },
    ],
  },
} as const;
// 早川さんの結婚式。wed1 は招待状、wed2 はスピーチを引き受けた人の当日、wed3 は引き受けなかった人の当日
const WED = { from: 76, after: 3, gift: 3 };
const EVENTS_B = {
  wed1: {
    who: 'haya',
    title: '結婚式の招待状',
    text: [
      '早川さんから、結婚式の招待状が届いた。式は3か月後だ。',
      '結婚する相手は、近所のパン屋で働く、かえでさん。',
      '「友人代表のスピーチ、お願いしてもいい？」',
    ],
    pick: [
      { t: '「よろこんで」', st: 4, bond: 6, speech: 1, out: '「助かる！ 5分でお願い」。その日から、メモ帳に「スピーチ案」が7つできた。' },
      {
        t: '「スピーチは苦手。でも、必ず行くよ」',
        st: -2,
        bond: 4,
        out: '「来てくれるのが、いちばんうれしい」。早川さんは、もう次の人に電話をかけていた。',
      },
    ],
  },
  wed2: {
    who: 'haya',
    scene: 1,
    title: '早川さんの結婚式',
    text: ['受付で、ご祝儀を渡した。早川さんは、朝からずっと緊張している。', '司会の人に名前を呼ばれた。スピーチの番だ。何から話す？'],
    pick: [
      {
        t: '「早川さんは、エレベーターにも謝る人です」',
        st: -10,
        bond: 10,
        d: { comm: 3 },
        out: '会場がいちばん笑った。早川さんは、笑いながら「すみません」と言った。',
      },
      {
        t: '「困ったとき、いつも先に来てくれました」',
        st: -8,
        bond: 12,
        d: { comm: 3 },
        out: '会場が静かになった。早川さんは泣かないように、ずっと天井を見ていた。となりの席の三浦さんが、先に泣いていた。',
      },
      {
        t: '「お2人の門出に、不具合はありません」',
        st: -8,
        bond: 8,
        d: { comm: 1, curio: 2 },
        out: '会社の人の席だけが、大笑いした。かえでさんには、早川さんがあとで10分かけて説明したらしい。',
      },
    ],
  },
  wed3: {
    who: 'haya',
    scene: 1,
    title: '早川さんの結婚式',
    text: ['受付で、ご祝儀を渡した。早川さんは、朝からずっと緊張している。', '2人が入ってきた。早川さんが、こちらに気づいて手をふった。'],
    pick: [
      {
        t: '「おめでとう！」と、大きく手をふる',
        st: -10,
        bond: 8,
        out: '早川さんは、手をふり返そうとしてつまずいた。かえでさんが、片手で支えた。いい2人だと思った。',
      },
      {
        t: '「写真は、まかせて」',
        st: -6,
        bond: 8,
        d: { color: 2 },
        out: '312枚撮った。いちばんよく撮れたのは、ケーキを見つめる三浦さんだった。',
      },
    ],
  },
} as const;
export const EVENTS_RAW = { ...EVENTS_A, ...EVENTS_B };
const EVENTS: Record<EventId, LifeEvent> = EVENTS_RAW;
// 34歳の春。how: ホームに出す近づき方
const ENDS: Record<EndId, { name: string; how: string; text: string; small?: string }> = {
  pair: {
    name: '2人で暮らす',
    how: '合コンで出会い、デートを重ねて、一緒に暮らす',
    text: '朝、台所から{n}さんの鼻歌が聞こえる。今日は2人とも休みだ。どこへ行くかは、まだ決めていない。',
  },
  crew: {
    name: '仲間に囲まれる',
    how: 'ライブに通って友人を作り、部屋に集まる仲になる',
    text: '部屋に、また6人が集まっている。ナオさんがコップを上げた。「34歳、おめでとう！」',
  },
  cat: {
    name: 'ねこと静かに暮らす',
    how: '川沿いを散歩して、ねこを家にむかえる',
    text: '窓ぎわで、ねこが丸くなっている。コーヒーをいれて、となりに座る。急ぐ用事は、何もない。',
  },
  work: {
    name: '仕事ひとすじ',
    how: '依頼を8回成功させて、名前を知られる',
    text: '大きな会場で、自分の名前が呼ばれた。今日は、これまで作ってきたものの話をする。客席は、後ろまでいっぱいだ。',
    small: '机の上に、12年分のノートが積んである。最初の1冊には「環境構築、難しい」と書いてあった。今なら、5分でできる。',
  },
};
// 一緒に暮らしているときの文。選択肢と効果は EVENTS と同じ
const LIVED: Partial<Record<LifeEventId, { text: string[]; outs: string[] }>> = {
  warn: {
    text: ['夜遅くに帰ると、{n}さんが起きて待っていた。「最近、忙しい？ 一緒に暮らしてるのに、全然話せてないよね」'],
    outs: [
      '近所の店で、ゆっくり夕ごはんを食べた。帰り道は、2人とも少し遠回りをした。',
      '「わかった。先に寝るね」。返事は、いつもより短かった。',
    ],
  },
  bye: {
    text: ['家に帰ると、{n}さんがテーブルで待っていた。', '「一緒に暮らしてるのに、ずっと、待っている側だった。もう、終わりにしたい」'],
    outs: ['週末、{n}さんの荷物が運ばれていって、歯ブラシが1本になった。しばらく、仕事も手につきそうにない。'],
  },
};
const OK = 8,
  WARN = 5,
  BYE = 8,
  MISS = { home: 2 }; // 会わない月が WARN で連絡が来て、BYE で別れる
const fresh = (): LifeState => ({
  like: null,
  cand: null,
  love: null,
  ex: [],
  blue: 0,
  fr: 0,
  crew: 0,
  cat: 0,
  n: {},
  seen: {},
  wait: {},
  evs: [],
  goal: null,
  out: 0,
});
const who = (l: Cand) => LOVERS[l.k][l.s]; // 恋人や候補の、名前と見た目
const put = (s: string, l: Cand | null) => s.replace(/\{n\}/g, l ? who(l).name : '');
function why(st: State, go: PlaceId): string {
  // 行けない理由。行けるなら空
  const L = st.life;
  if (go === 'date') return L.love ? '' : '恋人がいない';
  if (go === 'gokon') return L.love ? '恋人がいるので行かない' : L.blue ? '今は、そんな気になれない' : '';
  return '';
}
const costOf = (st: State) => st.plan.reduce((a, p) => a + (p.go ? PLACES[p.go].pay : 0), 0); // 予定に入れたおでかけの合計
const push = (L: LifeState, id: LifeEventId, rep: Report) => {
  if (!L.evs.includes(id)) {
    L.evs.push(id);
    rep.life.push(id);
  }
};
function cands(st: State): Cand[] {
  // 合コンの3人。同じ回なら、いつ呼んでも同じ人。前に付き合った人は、ほかにいなければまた会う
  const L = st.life;
  let x = (((L.n.gokon || 0) + 1) * 7919 + [...(st.name || '')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)) >>> 0;
  const rnd = () => {
    x = (Math.imul(x ^ (x >>> 15), 2246822519) + 1013904223) >>> 0;
    return ((x ^ (x >>> 13)) % 1000) / 1000;
  };
  const ks =
    (st.sex && st.sex !== 'x' && SETS[st.sex]) ||
    keys(LOVERS)
      .map((k) => [rnd(), k] as const)
      .sort((a, b) => a[0] - b[0])
      .slice(0, 3)
      .map((a) => a[1]);
  const all = ks.map((k) => {
    const s = L.like === 'both' || !L.like ? (rnd() < 0.5 ? 'w' : 'm') : L.like,
      o = s === 'w' ? 'm' : 'w',
      ex = (x: SexId) => L.ex.includes(k + x);
    return { k, s: L.like === 'both' && ex(s) && !ex(o) ? o : s };
  });
  const no = all.filter((c) => !L.ex.includes(c.k + c.s));
  return no.length ? no : all;
}
function outing(st: State, go: PlaceId, rep: Report, h: Helpers) {
  // おでかけの1か月が終わった
  const L = st.life,
    x = PLACES[go];
  if (go === 'gokon') L.cand = cands(st);
  st.money = h.cut1(st.money - x.pay);
  L.out++;
  L.n[go] = (L.n[go] || 0) + 1;
  if (L.blue > 1) L.blue--;
  if (go === 'gokon') {
    push(L, 'gokon', rep);
    return;
  }
  if (go === 'date') {
    const l = L.love!,
      v = LOVERS[l.k].date;
    meet(l, 12);
    l.n = (l.n || 0) + 1;
    rep.went.push({ go, say: put(v[(l.n - 1) % v.length], l) });
    return;
  }
  if (go === 'live' && 'live1' in L.seen) L.fr = Math.min(100, L.fr + 4);
  rep.went.push({ go });
  for (const id of keys(EVENTS)) {
    const e = EVENTS[id];
    if (
      e.go === go &&
      !(id in L.seen) &&
      !L.evs.includes(id) &&
      (L.n[go] || 0) >= e.n! &&
      st.month >= (L.wait[id] || 0) &&
      !(e.who === 'cat' && L.cat)
    ) {
      const before = (id.slice(0, -1) + (+id.slice(-1) - 1)) as EventId;
      if (EVENTS[before] && !(before in L.seen)) break;
      push(L, id, rep);
      break;
    }
  }
}
const meet = (l: Love, n: number) => {
  l.miss = 0;
  l.near = Math.min(100, l.near + n);
};
function month(st: State, p: Doing, rep: Report, h: Helpers) {
  // 毎月のこと
  const L = st.life,
    l = L.love;
  if (L.blue > 0) {
    L.blue--;
    if (!L.blue) {
      h.raise(st, 'comm', 3, rep);
      st.log.push({ m: st.month, text: '失恋から立ち直った' });
      rep.healed = 1;
    }
  }
  if (L.cat) {
    st.money = Math.max(0, h.cut1(st.money - 1));
    st.stress = Math.max(0, st.stress - 1);
  }
  if (!L.blue && st.month < 143) {
    if (!('wed1' in L.seen)) {
      if (st.month >= WED.from) push(L, 'wed1', rep);
    } else if (L.wed && st.month >= L.wed) {
      L.wed = 0;
      push(L, L.speech ? 'wed2' : 'wed3', rep);
    }
  } // 早川さんの結婚式
  if (!l) return;
  const m = LOVERS[l.k].month;
  st.stress = Math.max(0, Math.min(99, st.stress + (m.st || 0)));
  for (const k of keys(m.d)) h.raise(st, k, m.d![k]! * (1 - st.stats[k] / 125), rep);
  if (p.go !== 'date') {
    if (p.a === 'off' || (p.a === 'rest' && !p.go)) {
      l.miss = Math.max(0, l.miss - MISS.home);
      l.near = Math.min(100, l.near + 3);
    } else l.miss += L.lived ? 0.5 : 1;
  } // 家で休む月は、家で会える
  if (L.evs.some((id) => ['warn', 'bye'].includes(id))) {
    l.miss = Math.min(l.miss, BYE - 1);
    return;
  } // 返事をするまでは、別れない
  if ((l.sorry && l.miss >= BYE) || l.sorry >= 3) return push(L, 'bye', rep);
  if (l.miss >= WARN && !l.told) {
    l.told = 1;
    return push(L, 'warn', rep);
  }
  if (l.miss < WARN) l.told = 0;
  if (l.near >= 30 && !l.ev) {
    l.ev = 1;
    return push(L, 'love', rep);
  }
  if (l.near >= 75 && st.month - l.at >= 24 && !L.lived && st.month >= (L.wait.home || 0) && l.miss < 3) push(L, 'home', rep);
}
const first = (st: State): LifeEventId | undefined => st.life.evs[0],
  evOf = (st: State, id: Exclude<LifeEventId, 'gokon'>): LifeEvent => {
    if (id === 'love') return { ...LOVERS[st.life.love!.k].ev, who: 'love' };
    const e = EVENTS[id],
      v = st.life.lived ? LIVED[id] : undefined;
    return v ? { ...e, text: v.text, pick: e.pick.map((x, i) => ({ ...x, out: v.outs[i] })) } : e;
  };
function view(st: State) {
  // いちばん前の出来事。文に名前を入れて返す
  const L = st.life,
    id = first(st);
  if (!id) return null;
  if (id === 'gokon') return { id, title: '合コン', who: 'gokon', cand: L.cand };
  const e = evOf(st, id),
    f = (s: string) => put(s, L.love);
  return {
    id,
    title: e.title,
    who: e.who,
    scene: e.scene,
    text: [...e.text, ...(id === 'warn' && e.more![L.love!.sorry || 0] ? [e.more![L.love!.sorry]] : [])].map(f),
    pick: e.pick.map((x, i) => ({ ...x, i, poor: (x.pay || 0) > st.money })),
  };
}
// 返事をしたあとに、画面へ渡すもの
type Reply = LifePick & {
  id: LifeEventId;
  title: string;
  who: LifeEvent['who'];
  love: Love | null;
  help?: string[];
  blue?: number;
  gift?: number;
};
function start(st: State, i: number) {
  // 合コンで選ぶ。-1 は見送り
  const L = st.life;
  if (first(st) !== 'gokon') return null;
  const c = L.cand![i];
  L.evs.shift();
  L.cand = null;
  if (!c) return { none: 1 };
  const again = L.ex.includes(c.k + c.s);
  L.love = { ...c, near: again ? 20 : 12, miss: 0, at: st.month, sorry: 0 };
  L.lived = 0;
  delete L.wait.home;
  for (const p of [...st.plan, st.auto]) if (p && p.go === 'gokon') p.go = 'date';
  st.log.push({ m: st.month, text: `${LOVERS[c.k].job}の${who(c).name}さんと付き合いはじめた` });
  return { love: L.love, again };
}
function reply(st: State, i: number, h: Helpers): Reply | null {
  const L = st.life,
    id = first(st),
    v = view(st);
  if (!v || !v.pick || !id || id === 'gokon') return null;
  const x = v.pick[i],
    l = L.love;
  if (!x || x.poor) return null;
  L.evs.shift();
  for (const k of keys(x.d)) h.raise(st, k, x.d![k]!);
  st.stress = Math.max(0, Math.min(99, st.stress + (x.st || 0)));
  if (x.pay) st.money = h.cut1(st.money - x.pay);
  if (x.up) st.salary = h.cut1(st.salary + x.up);
  if (x.fr) L.fr = Math.min(100, L.fr + x.fr);
  const r: Reply = { ...x, id, title: v.title, who: v.who, love: l, out: put(x.out, l) },
    log = (t: string) => st.log.push({ m: st.month, text: t });
  if (l) {
    if (x.near) l.near = Math.max(0, Math.min(100, l.near + x.near));
    if (x.meet) {
      l.miss = 0;
      l.told = 0;
    }
    if (x.sorry) l.sorry++;
  }
  if (x.no) L.wait[id] = st.month + evOf(st, id).again!;
  else if (!['warn', 'love', 'bye'].includes(id)) L.seen[id] = i;
  if (x.lived && l) {
    L.lived = 1;
    log(`${who(l).name}さんと一緒に暮らしはじめた`);
  }
  if (x.cat) {
    L.cat = 1;
    log('川沿いのねこを、家にむかえた');
  }
  if (x.crew) {
    L.crew = 1;
    log('ナオさんたちが、部屋に集まるようになった');
  }
  if (id === 'live1') log('ライブで、ナオさんと友人になった');
  if (x.bond) st.bond.haya = Math.min(100, st.bond.haya + x.bond);
  if (id === 'wed1') {
    L.wed = st.month + WED.after;
    L.speech = x.speech ? 1 : 0;
    log('早川さんから、結婚式の招待状が届いた');
  }
  if (id === 'wed2' || id === 'wed3') {
    // これまでのことが、式に出てくる
    const poor = st.money < WED.gift;
    r.gift = h.cut1(Math.min(st.money, WED.gift));
    st.money = h.cut1(st.money - r.gift);
    log(id === 'wed2' ? '早川さんの結婚式で、スピーチをした' : '早川さんの結婚式に出た');
    r.help = [
      ...(st.exps.includes('side') ? ['銭湯のおばあさんも来ていた。あのアプリで、式場の混み具合を調べようとしていた。'] : []),
      ...(st.odd && st.odd.had.includes('pair') ? ['ケーキには「ふたりの共同制作」と書いてあった。どこかで聞いた言葉だ。'] : []),
      ...(l ? [put('帰り道、{n}さんに写真を送った。「いい式だね」と、すぐに返事が来た。', l)] : []),
      ...(poor ? ['ご祝儀で、貯金がなくなった。今月の昼ごはんは、おにぎりだ。'] : []),
    ];
    if (l) l.near = Math.min(100, l.near + 4);
  }
  if (id === 'bye' && l) {
    // 仲のいい人が多いほど、早く立ち直る
    r.help = [
      ...(h.near(st, 'miura') && st.bond.miura >= 25 ? ['次の朝、机に飴が3つ置いてあった。三浦さんは、何も聞かなかった。'] : []),
      ...(st.bond.haya >= 25 ? ['早川さんが銭湯に誘ってくれた。湯船で、2人ともずっと黙っていた。'] : []),
      ...(L.fr >= 30 ? ['ナオさんから、元気の出る曲が12曲送られてきた。'] : []),
    ];
    L.blue = 4 - r.help.length;
    r.blue = L.blue;
    st.stress = Math.min(95, st.stress + 20);
    if (!L.ex.includes(l.k + l.s)) L.ex.push(l.k + l.s);
    L.evs = L.evs.filter((e) => !['love', 'home', 'warn'].includes(e));
    L.love = null;
    L.lived = 0;
    for (const p of [...st.plan, st.auto]) if (p && p.go === 'date') delete p.go;
    log(`${who(l).name}さんと別れた`);
  }
  return r;
}
// ---- 34歳の春 ----
const near = (st: State): Record<EndId, number> => {
  const L = st.life,
    l = L.love;
  return {
    pair: L.lived ? 100 : l ? 15 + l.near * 0.75 : 0,
    crew: L.crew ? 100 : Math.min(90, L.fr),
    cat: L.cat ? 100 : Math.min(90, (L.n.walk || 0) * 11),
    work: Math.min(100, (st.jobs.ok / OK) * 100),
  };
};
function ending(st: State) {
  // 望んだ暮らしに届いていればそれ。届いていなければ、いちばん近くにあるもの
  const L = st.life,
    n = near(st),
    hit = (k: EndId) => n[k] >= 100,
    goal = L.goal,
    end = goal && hit(goal) ? goal : (['pair', 'crew', 'cat', 'work'] as const).find(hit) || 'work',
    e = ENDS[end],
    also: string[] = [];
  if (end !== 'pair' && L.love)
    also.push(put(L.lived ? '家に帰ると、{n}さんが「おかえり」と言った。' : '{n}さんから「お祝い、いつにする？」と連絡が来た。', L.love));
  if (end !== 'crew' && L.crew) also.push('ナオさんから、次のライブの日程が届いた。');
  if (end !== 'cat' && L.cat) also.push('足もとで、ねこが大きく伸びをした。');
  if ('wed2' in L.seen || 'wed3' in L.seen) also.push('早川さんとかえでさんから、焼きたてのパンが届いた。');
  return {
    end,
    name: e.name,
    text: put(end === 'work' && !hit('work') ? e.small! : e.text, L.love),
    also,
    dream: goal === end && hit(end),
    big: hit('work'),
  };
}
export {
  WED,
  cands,
  SEXES,
  SETS,
  PLACES,
  LIKES,
  LOVERS,
  NAO,
  FANS,
  EVENTS,
  ENDS,
  OK,
  WARN,
  BYE,
  fresh,
  who,
  put,
  why,
  costOf,
  outing,
  month,
  first,
  view,
  start,
  reply,
  near,
  ending,
};
