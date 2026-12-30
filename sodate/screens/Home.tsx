// ホーム。部屋と、いま起きていること
import type { ReactNode } from 'react';
import * as Chat from '../core/chat.ts';
import * as D from '../core/data.ts';
import * as Life from '../core/life.ts';
import * as Mutter from '../core/mutter.ts';
import * as Odd from '../core/odd.ts';
import * as S from '../core/sim.ts';
import { keys } from '../core/util.ts';
import type { DreamId, EndId, NatureId, State } from '../core/types.ts';
import Art from '../art.js';
import * as act from '../game/actions.tsx';
import { book, clock, g, goNow, granny, lateNow, type Spot } from '../game/store.ts';
import { calls, jobName, lifeName, lifeTitle, meetOf, planName, stressWord, when, yen } from './format.ts';
import { Garbled, T } from './garble.tsx';
import { Bar, Btn, Icon, Px, Scene } from './parts.tsx';
import { Face, LifePic } from './people.tsx';

export function Home({ st }: { st: State }) {
  const forking = st.month >= S.MID && st.month < S.THIRD && !st.wait;
  const early = st.month >= 6 && st.month < S.MID && !st.wait;
  return (
    <Garbled value={Odd.broken(st, 'text')}>
      <RoomView st={st} />
      <ChatBar st={st} />
      <Purse st={st} />
      {!st.wait && (
        <>
          <OddCard st={st} />
          <LifeCard st={st} />
          <MeetCard st={st} />
          <OfferCard st={st} />
        </>
      )}
      <Now st={st} />
      <Facts st={st} />
      {!st.wait && <Goal st={st} />}
      {forking && <Fork st={st} />}
      {early && (
        <p className="hint">
          <b>最近の様子</b>
          {D.JOBS[S.rank(st)[0]].hint}。
        </p>
      )}
      {st.wait ? (
        <div className="pad">
          <Btn look="go" onClick={act.next}>
            {st.wait === 'end' ? '12年間の結果を見る' : st.wait === 'mid' ? '28歳までの結果を見る' : '続きへ進む'}
          </Btn>
        </div>
      ) : (
        <div className="test">
          <p>お試し用：待たずに時間を進める</p>
          <div>
            <Btn look="plain" onClick={() => act.skip(1)}>
              1か月
            </Btn>
            <Btn look="plain" onClick={() => act.skip(6)}>
              6か月
            </Btn>
          </div>
        </div>
      )}
    </Garbled>
  );
}

// ---- 部屋 ----
const SPOTS: Record<Spot, string> = { home: '家', work: '職場', out: 'おでかけ先' };
/** 失恋した月の独り言 */
const BLUE: Record<NatureId, string> = {
  serious: '連絡先を、まだ消せていません',
  funny: '今日は、おもしろいことが浮かばない',
  easy: 'なにもしたくないなあ…',
  rival: 'くやしい。……さみしい',
  sweet: 'ひとりだと、部屋が広いね',
};
/** 吹き出しを出さないとき。合コンの顔や、夢のねこを隠さないため */
const quiet = (st: State) =>
  !!st.wait || goNow() === 'gokon' || st.odd.evs.includes('glitch') || (st.odd.size >= Odd.GROW && g.place === 'home');

function RoomView({ st }: { st: State }) {
  const { place, wasOut } = g;
  const here = wasOut === place;
  const talks = quiet(st) ? 0 : st.talks.length;
  return (
    <div className={Odd.broken(st, 'room') ? 'room flip' : 'room'}>
      <header className="hud">
        <div>
          <h1>
            <T>{st.name}</T>
          </h1>
          <p>
            <T>{jobName(st)}</T>
          </p>
        </div>
        <div>
          <p>{st.odd.evs.includes('monday') ? '月曜日の朝' : when(st.month)}</p>
          <p>月給 {Odd.broken(st, 'pay') ? '−1円' : yen(st.salary)}</p>
        </div>
      </header>
      <Scene html={g.view} />
      {place === 'work' && Art.granny(st, S.doing(st).a, lateNow()) && <GrannyBtn />}
      {!here && <Absent talks={talks} />}
      <div className="where" role="group" aria-label="見る場所">
        <Btn pressed={place === 'home'} onClick={() => act.look('home')}>
          <T>家</T>
        </Btn>
        <Btn pressed={place === 'work'} onClick={() => act.look('work')}>
          <T>職場</T>
        </Btn>
        {wasOut === 'out' && (
          <Btn label="おでかけ先" pressed={place === 'out'} onClick={() => act.look('out')}>
            <T>外</T>
          </Btn>
        )}
      </div>
      {here && <Bubble st={st} talks={talks} />}
      {place === 'home' && (
        <Btn look="tintb" onClick={() => act.open('deco')}>
          <Icon id="paint" />
          <T>もようがえ</T>
        </Btn>
      )}
      <GrannySays />
    </div>
  );
}

/** 主人公がここにいないとき、どこにいるか */
function Absent({ talks }: { talks: number }) {
  const { place, wasOut } = g;
  const go = goNow();
  const news =
    wasOut === 'out' && go
      ? `今日は、${Life.PLACES[go].name}に出かけているようです。`
      : wasOut === 'work'
        ? '今日は出社しているようです。'
        : lateNow() && place === 'work'
          ? 'もうみんな帰ったようです。'
          : '今日は家にいるようです。';
  return (
    <Btn look="absent" onClick={() => act.look(wasOut)}>
      <b>{news}</b>
      <span>
        {SPOTS[wasOut]}を見に行く
        {talks > 0 && <em>独り言 {talks}件</em>}
      </span>
    </Btn>
  );
}

/** 主人公の吹き出し。話の返事、失恋、独り言の順に優先する */
function Bubble({ st, talks }: { st: State; talks: number }) {
  if (g.chat)
    return (
      <p className="bubble say" role="status">
        {g.chat.say}
      </p>
    );
  if (g.place === 'home' && st.life.blue && !st.wait) return <p className="bubble mono">{BLUE[st.kind]}</p>;
  const talk = D.TALKS.find((t) => t.id === st.talks[0]);
  if (!talk || !talks) return null;
  const text = Mutter.text(talk, st.kind);
  return (
    <>
      <Btn look="bubble mono" label={`独り言を聞く：${text}`} onClick={act.listen}>
        {text}
      </Btn>
      {talks > 1 && <span className="more">ほかに{talks - 1}件</span>}
    </>
  );
}

function GrannyBtn() {
  granny.use(); // 話したら、最初の「…」を消す
  return <Btn look={g.heard.length ? 'granny' : 'granny hint1'} label="番台のおばあさんに話しかける" onClick={act.callGranny} />;
}
function GrannySays() {
  const words = granny.use();
  return (
    words && (
      <p className="gsay" role="status">
        {words}
      </p>
    )
  );
}

// ---- 部屋のすぐ下 ----
function ChatBar({ st }: { st: State }) {
  const { chat } = g;
  if (g.wasOut !== g.place || st.wait) return null;
  if (!chat)
    return (
      <div className="chatbar">
        <Btn look="plain wide" onClick={act.talk}>
          {st.name}に話しかける
        </Btn>
      </div>
    );
  return (
    <div className="chatbar on" role="group" aria-label="話しかける言葉">
      {chat.now.map((k) => (
        <Btn key={k} look="plain" onClick={() => act.ask(k)}>
          「{Chat.TOPICS[k]}」
        </Btn>
      ))}
      <Btn look="link" onClick={act.bye}>
        話を終える
      </Btn>
    </div>
  );
}

/** 貯金と、買えるものがあるか */
function Purse({ st }: { st: State }) {
  const left = keys(D.FURN).filter((k) => !S.own(st, k));
  const can = left.some((k) => D.FURN[k].price <= st.money);
  return (
    <div className="purse">
      <span>
        貯金 <b>{yen(st.money)}</b>
      </span>
      <Btn look="plain" onClick={() => act.open('shop')}>
        {left.length ? '家具を買う' : '部屋を見る'}
        {can && <em>買えます</em>}
      </Btn>
    </div>
  );
}

// ---- 起きていること。放っておいても消えない（依頼だけは期限がある） ----
interface CardProps {
  look?: string;
  pic?: ReactNode;
  small: string;
  title: string;
  go: string;
  onClick: () => void;
}
function Card({ look = '', pic, small, title, go, onClick }: CardProps) {
  return (
    <section className={`offer meet ${look}`}>
      <div className={pic ? 'who' : undefined}>
        {pic}
        <div>
          <p>{small}</p>
          <h2>{title}</h2>
        </div>
      </div>
      <Btn look="go" onClick={onClick}>
        {go}
      </Btn>
    </section>
  );
}

const ODD_CARDS: Record<DreamId | 'feed', { small: string; go: string; pic?: () => ReactNode }> = {
  feed: { small: '家具', go: '量を決める', pic: () => <Px html={Art.catPic()} /> },
  giant: { small: '朝、目が覚めると', go: '……？', pic: () => <Px html={Art.catPic()} /> },
  pair: { small: '次の日', go: '話を聞く', pic: () => <Face who="haya" face="happy" /> },
  glitch: { small: 'あれ…？', go: '直す' },
  many: { small: '職場', go: '本物を探す', pic: () => <Face who="miura" /> },
  monday: { small: '目覚ましが鳴っている', go: '起きる' },
};
function OddCard({ st }: { st: State }) {
  const id = Odd.first(st);
  if (!id) return null;
  const c = ODD_CARDS[id];
  return <Card pic={c.pic?.()} small={c.small} title={Odd.TITLES[id]} go={c.go} onClick={act.openOdd} />;
}

function LifeCard({ st }: { st: State }) {
  const v = Life.view(st);
  if (!v) return null;
  const pic = v.cand ? (
    <Px html={Art.pal('love', v.cand[0])} />
  ) : (
    <LifePic who={v.who} love={st.life.love} face={v.id === 'bye' ? 'tired' : 'ok'} />
  );
  return (
    <Card
      look="love"
      pic={pic}
      small={v.id === 'gokon' ? '合コンの帰り道' : lifeName(v.who, st.life.love)}
      title={lifeTitle(st)}
      go={v.scene ? '式に行く' : '話を聞く'}
      onClick={act.openLife}
    />
  );
}

function MeetCard({ st }: { st: State }) {
  if (!st.meet) return null;
  const m = meetOf(st.meet);
  return <Card pic={<Face who={m.who} />} small={calls(st, m)} title={m.title} go="話を聞く" onClick={act.openMeet} />;
}

function OfferCard({ st }: { st: State }) {
  const o = st.offer;
  if (!o) return null;
  const client = D.CLIENTS[o.client];
  const rate = Math.round(S.chanceRate(st) * 100);
  return (
    <section className="offer">
      <p className="flag">チャンス</p>
      <h2>{client.name}からの依頼</h2>
      <p>「{client.say}」</p>
      <h3>
        必要な技術
        {rate < 100 && (
          <>
            {' '}
            <small>押すと、育成で選べます</small>
          </>
        )}
      </h3>
      <div className="needs">
        {o.need.map((s) =>
          S.mastered(st, s) ? (
            <span key={s} className="need ok">
              <b>{D.SKILLS[s].name}</b>
              <small>習得</small>
            </span>
          ) : (
            <Btn key={s} look="need" onClick={() => act.learn(s)}>
              <b>{D.SKILLS[s].name}</b>
              <Bar value={((st.xp[s] ?? 0) / D.MASTER) * 100} />
            </Btn>
          ),
        )}
      </div>
      <p className="terms">
        <span>
          成功すると月給 <b>+{yen(o.up)}</b>
        </span>
        <span>
          期限 あと<b>{o.due - st.month}か月</b>
        </span>
      </p>
      <Btn look="go" onClick={act.take}>
        引き受ける（成功率{rate}%）
      </Btn>
      {rate < 100 && <p className="sub">失敗するとストレスが20増えます。習得してから挑むほど、成功しやすくなります。</p>}
      <Btn look="link" onClick={act.pass}>
        今回は見送る
      </Btn>
    </section>
  );
}

// ---- いましていること ----
function Now({ st }: { st: State }) {
  const p = S.doing(st);
  const coming = st.plan.slice(S.locked(st));
  const auto = !st.plan.length && p.a !== 'off';
  const more = coming.length > 2 ? `、ほか${coming.length - 2}つ` : '';
  return (
    <section className="now">
      <div className="row">
        <h2>
          <Icon id={p.go ? 'go' : p.a} />
          <T>{planName(p)}</T>
        </h2>
        <Left st={st} />
      </div>
      <Progress st={st} />
      {!!st.life.blue && (
        <p className="warn">
          <T>{`失恋で、仕事が手につきません。あと${st.life.blue}か月、伸びが半分です。`}</T>
        </p>
      )}
      {auto ? (
        <p className="warn">
          <T>予定がないので、自分で考えて動いています。伸びは6割です。</T>
        </p>
      ) : (
        <p className="sub">
          <T>{coming.length ? `次は${coming.slice(0, 2).map(planName).join('、')}${more}` : 'この次の予定は、まだありません。'}</T>
        </p>
      )}
      <Btn look="go" onClick={() => act.open('grow')}>
        <T>{st.plan.length >= S.PLAN ? '予定を見る' : '予定を入れる'}</T>
      </Btn>
    </section>
  );
}
/** この月の残り時間。1秒ごとに動く */
function Left({ st }: { st: State }) {
  clock.use();
  const m = Math.max(1, Math.ceil((1 - st.prog) * 120));
  const text = m >= 60 ? `あと${Math.floor(m / 60)}時間${m % 60 ? `${m % 60}分` : ''}` : `あと${m}分`;
  return <span id="left">{st.wait ? '' : text}</span>;
}
function Progress({ st }: { st: State }) {
  clock.use();
  return <Bar value={st.prog * 100} look="prog" />;
}

const GOALS: [month: number, name: string][] = [
  [S.FIRST, '25歳の進化'],
  [S.MID, '28歳の節目'],
  [S.THIRD, '31歳の進化'],
  [S.LAST, '34歳の結果'],
];
function Facts({ st }: { st: State }) {
  const [month, name] = GOALS.find(([m]) => st.month < m) ?? GOALS[GOALS.length - 1];
  const left = month - st.month;
  const hours = left * 2;
  return (
    <dl className="facts">
      <div>
        <dt>
          <T>ストレス</T>
        </dt>
        <dd>
          <T>{stressWord(st.stress)}</T>
          <Bar value={st.stress} look={st.stress >= 80 ? 'hot' : 'str'} />
        </dd>
      </div>
      <div>
        <dt>
          <T>{`${name}まで`}</T>
        </dt>
        <dd>
          <T>{st.wait === 'end' ? '到達' : `あと${left}か月`}</T>
          {st.wait !== 'end' && (
            <small>
              <T>{`実時間で約${hours >= 48 ? `${Math.round((left / 12) * 10) / 10}日` : `${hours}時間`}`}</T>
            </small>
          )}
        </dd>
      </div>
    </dl>
  );
}

// ---- この先 ----
/** 夢ごとの、いまの様子 */
function lifeNow(st: State): Record<EndId, string> {
  const L = st.life;
  return {
    pair: L.lived ? '一緒に暮らしている' : L.love ? `${Life.who(L.love).name}さんと付き合っている` : '恋人はいない',
    crew: L.crew ? '部屋に集まる仲間がいる' : 'live1' in L.seen ? 'ナオさんと友人になった' : 'まだ、だれとも知り合っていない',
    cat: L.cat ? 'ねこと暮らしている' : L.n.walk ? `散歩 ${L.n.walk}回` : 'まだ、ねこに会っていない',
    work: `依頼の成功 ${st.jobs.ok}回`,
  };
}
/** 34歳の春に、どんな暮らしをしていたいか */
function Goal({ st }: { st: State }) {
  const { goal } = st.life;
  const m = S.LAST - st.month;
  const left = `${m >= 12 ? `${Math.floor(m / 12)}年` : ''}${m % 12 ? `${m % 12}か月` : ''}`;
  if (!goal)
    return (
      st.month >= S.FIRST && (
        <section className="hint goal">
          <b>34歳の春まで、あと{left}</b>
          <p>どんな暮らしをしていたい？</p>
          <Btn look="plain wide" onClick={act.openGoal}>
            夢を決める
          </Btn>
        </section>
      )
    );
  const near = Life.near(st)[goal];
  return (
    <section className="hint goal">
      <b>34歳の春の夢・あと{left}</b>
      <p>{Life.ENDS[goal].name}</p>
      <Bar value={near} />
      <small>
        {near >= 100 ? 'もう、かなっています。' : Life.ENDS[goal].how}（{lifeNow(st)[goal]}）
      </small>
      <Btn look="link" onClick={act.openGoal}>
        夢を変える
      </Btn>
    </section>
  );
}

/** 31歳の分かれ道。28歳から、どちらの分野を多く学んでいるか */
function Fork({ st }: { st: State }) {
  const ways = S.branches(st);
  const max = Math.max(12, ...ways.map((w) => w.n));
  return (
    <section className="hint fork">
      <b>31歳で、どちらかに進みます</b>
      {ways.map(({ id, n }) => (
        <div key={id}>
          <p>
            {book.jobs.includes(id) ? D.JOBS[id].name : '？？？'}
            <small>{(D.JOBS[id].by ?? []).map((c) => D.CATS[c][0]).join('・')}を多く学ぶ</small>
          </p>
          <Bar value={(n / max) * 100} />
          <span>{n}か月</span>
        </div>
      ))}
    </section>
  );
}
