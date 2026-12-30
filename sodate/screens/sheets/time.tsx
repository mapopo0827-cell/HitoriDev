// 時間が進んだときの画面。不在レポート、進化、次の3年、28歳と34歳の結果
import { useState } from 'react';
import * as D from '../../core/data.ts';
import * as Life from '../../core/life.ts';
import * as Odd from '../../core/odd.ts';
import * as S from '../../core/sim.ts';
import { entries, keys } from '../../core/util.ts';
import type { Report as Rep, State } from '../../core/types.ts';
import Art from '../../art.js';
import * as act from '../../game/actions.tsx';
import { book } from '../../game/store.ts';
import { ageOf, calls, jobName, lifeTitle, meetOf, planName, wentText, when, yen } from '../format.ts';
import { hairOf, inJob, meIn } from '../looks.ts';
import { Bar, Btn, Gains, Px, Tag } from '../parts.tsx';
import { Face } from '../people.tsx';
import { Radar } from '../Radar.tsx';
import { Done, Opt, Opts, Paras } from './parts.tsx';
import type { Sheet } from './types.ts';

/** 見ていない間にあったこと */
export function Report({ st, r }: { st: State; r: Rep }) {
  const did = new Map<string, number>();
  for (const p of r.did) did.set(planName(p), (did.get(planName(p)) ?? 0) + 1);
  const odd = Odd.first(st);
  return (
    <>
      <p className="sub">{`${when(st.month - r.months)}から${when(st.month)}まで`}</p>
      <h2>{r.months}か月たちました</h2>
      <ul className="did">
        {[...did].map(([name, n]) => (
          <li key={name}>
            {name}
            {n > 1 && <span>{n}か月</span>}
          </li>
        ))}
      </ul>
      {r.auto > 0 && <p className="sub">うち{r.auto}か月は予定がなく、自分で考えて動いていました。</p>}
      {!!r.burn && <p className="warn">無理がたたって、休んだ時期がありました。</p>}
      <h3>伸びた力</h3>
      <p className="chips">{Object.values(r.up).some((v) => Math.abs(v) >= 0.05) ? <Gains up={r.up} /> : '今回はありません'}</p>
      {r.went.length > 0 && (
        <>
          <h3>おでかけ</h3>
          <ul className="list">
            {r.went.map((w, i) => (
              <li key={i}>{wentText(w)}</li>
            ))}
          </ul>
        </>
      )}
      {!!r.healed && <p className="got">失恋から、立ち直りました。</p>}
      {odd && <p className="got">{Odd.TITLES[odd]}。</p>}
      {Life.first(st) && <p className="got">{lifeTitle(st)}。</p>}
      {r.skills.length > 0 && (
        <>
          <h3>習得したスキル</h3>
          <p className="tags">
            {r.skills.map((s) => (
              <Tag key={s} id={s} />
            ))}
          </p>
        </>
      )}
      {r.opened.length > 0 && (
        <p className="sub">新しく選べる題材：{r.opened.map((s) => `${D.SKILLS[s].name}（${D.CATS[D.SKILLS[s].cat][0]}）`).join('、')}</p>
      )}
      {r.kind && <p className="got">最近、「{D.NATURES[st.kind].name}」になってきたようです。</p>}
      {r.missed && <p className="warn">{D.CLIENTS[r.missed.client].name}からの依頼は、期限が過ぎました。</p>}
      {st.meet && <p className="got">{calls(st, meetOf(st.meet))}。</p>}
      {st.offer && !st.wait && <p className="got">{D.CLIENTS[st.offer.client].name}から、依頼が届いています。</p>}
      <Done st={st} />
    </>
  );
}

/** 進化。古い姿から新しい姿へ変わる */
export function Evolve({ st, before, from, to, age, found }: { st: State } & Omit<Extract<Sheet, { k: 'evolve' }>, 'k'>) {
  const job = D.JOBS[to];
  const how = st.month === S.THIRD ? '2段階目の進化' : from === to ? 'この道で、一人前になった' : from ? '別の道が開けた' : '進化した';
  return (
    <>
      <p className="before">{`${st.name}、${age}歳の春。`}</p>
      <div className="stage">
        <div className="old">
          <Px html={Art.solo(before)} />
        </div>
        <div className="new">
          <Px html={Art.solo(inJob(st, to, { face: 'happy' }), job.name)} />
        </div>
      </div>
      <div className="after">
        <p>{how}</p>
        <h2>{job.name}</h2>
        <p className="say">「{job.line}」</p>
        <p>{job.note}</p>
        {found ? (
          <p className="sub">ごほうび：この服を、「もようがえ」でいつでも着られるようになりました。</p>
        ) : (
          st.look?.wear != null && <p className="sub">この服は、「もようがえ」で着られます。</p>
        )}
        <Btn look="go" onClick={act.next}>
          {st.wait === 'turn' ? '次の3年を決める' : '28歳までの結果を見る'}
        </Btn>
      </div>
    </>
  );
}

/** 次の3年の過ごし方。転職や昇進もここ */
export function Turn({ st }: { st: State }) {
  const age = ageOf(st.month);
  const field = st.job ? D.CATS[D.JOBS[st.job].cat][0] : '';
  return (
    <>
      <p className="sub">{`${age}歳、4月・${jobName(st)}`}</p>
      <h2>次の3年を、どう過ごす？</h2>
      <p>
        選ぶと、{age + 3}歳まで続きます。{st.path.length > 0 && '前の3年の効果は、ここで終わります。'}
      </p>
      <Opts>
        {S.turns(st).map((k) => (
          <Opt key={k} note={D.TURNS[k].note + (D.TURNS[k].special ? `（${field}）` : '')} onClick={() => act.turn(k)}>
            {D.TURNS[k].name}
          </Opt>
        ))}
      </Opts>
    </>
  );
}

export function Leave({ st }: { st: State }) {
  return (
    <>
      <h2>28歳で終えますか？</h2>
      <p>{st.name}の記録はここまでになり、続きは遊べません。図鑑は残ります。</p>
      <Btn look="go" onClick={act.openEnd}>
        やめる
      </Btn>
      <Btn look="plain wide" onClick={act.retire}>
        終えて、もう1人育てる
      </Btn>
    </>
  );
}

/** 28歳の節目と、34歳の結果 */
export function End({ st }: { st: State }) {
  const last = st.wait === 'end';
  const id = last ? st.title2 : st.title;
  if (!id) return null;
  const title = D.TITLES[id];
  const prize = !last && st.gift ? keys(D.REWARDS).find((k) => D.REWARDS[k].title === st.title) : undefined;
  const got = keys(st.xp).filter((s) => S.mastered(st, s));
  return (
    <>
      {last && <Spring st={st} />}
      <div className="endhead">
        <p>{`${last ? 34 : 28}歳の${st.name}は、こう呼ばれている`}</p>
        <h2>{title.name}</h2>
        <Px html={Art.solo(meIn(st, st.job, { face: 'happy' }), jobName(st))} />
        <p>
          <b>{jobName(st)}</b>
        </p>
      </div>
      <p className="mid">{title.note}</p>
      {last && <Path st={st} />}
      {prize && <Gift st={st} id={prize} />}
      <p className="pay">
        月給 <b>{yen(st.salary)}</b>
      </p>
      <p className="mid sub">{`依頼の成功 ${st.jobs.ok}回、失敗 ${st.jobs.ng}回`}</p>
      <h3>{last ? 12 : 6}年間の過ごし方</h3>
      <Months st={st} />
      <Radar now={S.cats(st)} old={st.snaps[0].cats} />
      <h3>習得したスキル {got.length}個</h3>
      <p className="tags">{got.length ? got.map((s) => <Tag key={s} id={s} />) : 'なし'}</p>
      {last && <Words st={st} />}
      <p className="sub">
        {`図鑑：進化先 ${book.jobs.length}/${keys(D.JOBS).length}、称号 ${book.titles.length}/${keys(D.TITLES).length}、独り言 ${book.talks.length}/${D.TALKS.length}`}
      </p>
      {last ? (
        <>
          <Btn look="go" onClick={act.again}>
            もう1人育てる
          </Btn>
          <Btn look="plain wide" onClick={act.toBook}>
            図鑑を見る
          </Btn>
        </>
      ) : (
        <>
          <p className="mid sub">31歳には、2段階目の進化が待っています。</p>
          <Btn look="go" onClick={act.goOn}>
            34歳まで続ける
          </Btn>
          <Btn look="plain wide" onClick={act.leave}>
            28歳で終える
          </Btn>
        </>
      )}
    </>
  );
}

/** 34歳の春の1枚 */
function Spring({ st }: { st: State }) {
  const e = Life.ending(st);
  return (
    <>
      <div className="endhead">
        <p>34歳の春</p>
        <h2>{e.name}</h2>
        <Px html={Art.still(e.end, st, e.big)} />
      </div>
      <p>{e.text}</p>
      <Paras of={e.also} />
      {e.dream && <p className="got">思い描いていた夢が、かなった。</p>}
    </>
  );
}

/** 歩いてきた道。進化、称号、3年ごとの選択だけを抜き出す */
function Path({ st }: { st: State }) {
  const turns = Object.values(D.TURNS).map((t) => t.log);
  const big = st.log.filter(({ text }) => (/になった$|と呼ばれるように/.test(text) && !/月給/.test(text)) || turns.includes(text));
  return (
    <>
      <h3>歩いてきた道</h3>
      <ol className="log">
        {big.map((l, i) => (
          <li key={i}>
            <time>{ageOf(l.m)}歳</time>
            {l.text}
          </li>
        ))}
      </ol>
    </>
  );
}

function Months({ st }: { st: State }) {
  const all = Object.values(st.count).reduce((a, b) => a + b, 0);
  const rows: [name: string, n: number][] = entries(st.count)
    .sort((a, b) => b[1] - a[1])
    .map(([k, n]) => [D.ACTS[k].short, n]);
  if (st.life.out) rows.push(['おでかけ', st.life.out]);
  return rows.map(([name, n]) => (
    <p key={name} className="stat">
      <span>{name}</span>
      <Bar value={(n / all) * 100} />
      <span>{n}か月</span>
    </p>
  ));
}

/** 初めての称号のごほうび */
function Gift({ st, id }: { st: State; id: string }) {
  const [moved, setMoved] = useState(false);
  const { kind, name } = D.REWARDS[id];
  if (moved)
    return (
      <div className="gift">
        <p>
          <b>{name}</b>に引っ越しました
        </p>
      </div>
    );
  const isRoom = kind === 'room';
  return (
    <div className="gift">
      <p>ごほうび</p>
      <Px html={isRoom ? Art.scene(id) : Art.solo(inJob(st, st.job, { look: { ...st.look, ...hairOf(st), wear: id } }))} />
      <p>
        {`${isRoom ? '部屋' : '服'}「${name}」`}
        <br />
        を手に入れた
      </p>
      {isRoom ? (
        <Btn
          look="plain"
          onClick={() => {
            act.live(id);
            setMoved(true);
          }}
        >
          この部屋に引っ越す
        </Btn>
      ) : (
        <p className="sub">「もようがえ」で着られます。</p>
      )}
    </div>
  );
}

function Words({ st }: { st: State }) {
  return (
    <>
      <h3>一緒に働いた人の言葉</h3>
      {entries(D.PEOPLE).map(([k, p]) => (
        <div key={k} className="who">
          <Face who={k} />
          <div>
            <b>{p.name}さん</b>
            <small>{S.bondOf(st, k)}</small>
            <p>{p.last[st.bond[k] >= 60 ? 1 : 0]}</p>
          </div>
        </div>
      ))}
    </>
  );
}
