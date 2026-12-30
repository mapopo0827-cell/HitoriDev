// 変な夢の画面。目が覚めるまで、夢だとは書かない
import * as Odd from '../../core/odd.ts';
import * as S from '../../core/sim.ts';
import type { State } from '../../core/types.ts';
import * as act from '../../game/actions.tsx';
import { yen } from '../format.ts';
import { Btn, Stress } from '../parts.tsx';
import { Answers, Done, Later, NoteLine, Opt, Opts, Paras, Picture } from './parts.tsx';
import type { Dream, Note } from './types.ts';

interface Props {
  st: State;
  note?: Note;
}

/** ねこのごはんの量 */
export function Feed({ st }: Props) {
  return (
    <>
      <h2>ごはんの量を決める</h2>
      <p>{Odd.FEEDER.name}を、部屋に置いた。1日の量は？</p>
      <Opts>
        {Odd.FEEDS.map(([t], i) => (
          <Opt key={t} pressed={st.odd.feed === i + 1} onClick={() => act.feed(i + 1)}>
            {t}
          </Opt>
        ))}
      </Opts>
      {!!st.odd.feed && <Later>このままにする</Later>}
    </>
  );
}

/** 大きすぎるねこのクイズ */
export function Giant({ st }: Props) {
  const quiz = Odd.quiz(st);
  if (!quiz) return null;
  return (
    <>
      <Picture id="giant" st={st} title={Odd.TITLES.giant} />
      <p>部屋が、ねこでいっぱいになっている。ドアも、窓も、開かない。</p>
      <p>ねこが、低い声で言った。「{quiz.theme}のクイズだ。当てたら、どいてやろう」</p>
      <p className="quiz">{quiz.q}</p>
      <Answers of={quiz.a} onPick={act.guess} />
    </>
  );
}

/** 壊れた画面を直す */
export function Fix({ st, note }: Props) {
  const left = Odd.bugs(st);
  const bug = left[0];
  if (!bug) return null;
  return (
    <>
      <h2>{Odd.TITLES.glitch}</h2>
      <ul className="list bugs">
        {Odd.BUGS.map((b) => (
          <li key={b.id}>
            {b.name}
            <b>{left.includes(b) ? 'まだ' : '直った'}</b>
          </li>
        ))}
      </ul>
      <NoteLine note={note} />
      <p>
        <b>{bug.name}</b>
      </p>
      <p>{bug.text}</p>
      <p>どう直す？</p>
      <Answers of={bug.a} onPick={act.repair} />
      <Later>あとで直す</Later>
    </>
  );
}

/** 三浦さんが38人。本物を探す */
export function Many({ st, note }: Props) {
  const round = Odd.round(st);
  if (!round) return null;
  return (
    <>
      <Picture id="many" st={st} big={round.n} title={Odd.TITLES.many} />
      <NoteLine note={note} />
      <p>{round.text}</p>
      <p className="quiz">{round.ask}</p>
      <Answers of={round.a} onPick={act.findReal} />
      <Later>あとで探す</Later>
    </>
  );
}

/** 終わらない月曜日 */
export function Monday({ st, note }: Props) {
  const day = Odd.monday(st);
  if (!day) return null;
  return (
    <>
      <Picture id="monday" st={st} big={(st.odd.loop ?? 0) + 1} title={Odd.TITLES.monday} />
      <NoteLine note={note} />
      <Paras of={day.text} />
      <Answers of={day.a.map(([t]) => t)} onPick={act.spend} />
      <Later>いったん閉じる</Later>
    </>
  );
}

/** 早川さんの、大事な話 */
export function Pair({ st }: Props) {
  return (
    <>
      <Picture id="love" st={st} title={Odd.TITLES.pair} />
      <p>早川さんが、2人で書いたコードを、やさしい目で見つめている。</p>
      <p>「これは、ふたりの愛の共同制作さ」</p>
      <p>「君さえよければ、これから死ぬまで毎週、この僕たちの子どもを育てていかないか」</p>
      <Answers of={['……']} onPick={act.hit} />
    </>
  );
}
export function Hit({ st }: Props) {
  return (
    <>
      <Picture id="hit" st={st} />
      <p>「しまった。うっかり殴ってしまった」</p>
      <Btn look="go" onClick={act.wake}>
        ……あれ？
      </Btn>
    </>
  );
}

const HUH = '「あれ…？ 夢…？」';
/** 目が覚めたあとの文。転職して離れた人からは、連絡が来る */
function wokeText(st: State, r: Dream): string[] {
  if (r.id === 'monday')
    return [
      'last' in r && r.last
        ? '三浦さんは、ふとんをかけ直して帰っていった。'
        : '「今日は、休みます」。そう言ったとたん、目覚ましの音が止まった。',
      HUH,
      'スマホを見ると、日曜日の朝だった。休まずに働いていたから、月曜日が終わらなかったらしい。安心して、もう一度眠った。',
    ];
  if (r.id === 'many')
    return [
      '「当たり」。本物の三浦さんは、飴を1つくれた。',
      HUH,
      S.near(st, 'miura')
        ? '職場に行くと、三浦さんは1人だけだった。ただ、昨日出したコードには、コメントが38件ついていた。'
        : '三浦さんから、連絡が来ていた。「変な夢を見た。あなたが38人いた」',
    ];
  if (r.id === 'glitch')
    return [
      '部屋が、元の向きに戻った。全部直った。そう思ったところで、目覚ましが鳴った。',
      HUH,
      `急いで月給を確かめた。ちゃんと${yen(st.salary)}ある。枕もとのメモには、自分の字で「理由も書くこと」とあった。`,
    ];
  if (r.id === 'pair')
    return [
      HUH,
      S.near(st, 'haya')
        ? '職場に行くと、早川さんが左のほおをさすっていた。「朝から、なぜか痛いんだよね」'
        : '早川さんから連絡が来た。「朝から、なぜか左のほおが痛いんだけど」',
    ];
  if ('right' in r && !r.ok)
    return [
      `「はずれだ。正解は、${r.right}」。ねこが、のしかかってくる。`,
      '「……おい、聞いているのか！」',
      '目の前で、部長が怒っていた。会議中に眠っていたらしい。寝言で「ねこが大きい」と言ったそうだ。',
    ];
  return [
    '「正解だ」。ねこの声が、遠くなっていく。',
    HUH,
    'ねこは、いつもの大きさで眠っている。ごはん機の設定は、なぜか「適量」になっていた。',
  ];
}
export function Woke({ st, r }: { st: State; r: Dream }) {
  const scolded = 'right' in r && !r.ok; // クイズを外すと、部長に怒られて目が覚める
  return (
    <>
      <Picture id={scolded ? 'boss' : 'wake'} st={st} />
      <Paras of={wokeText(st, r)} />
      <p className="chips">
        <Stress by={r.st} />
      </p>
      <Done st={st} />
    </>
  );
}
