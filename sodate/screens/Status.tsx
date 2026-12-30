// ステータス。能力、自己評価、性格、人との仲、成長履歴
// st は sim.ts が中身を直接書き換えるので、memo などで描き直しを省かないこと
import { useState, type ReactNode } from 'react';
import * as D from '../core/data.ts';
import * as Life from '../core/life.ts';
import * as S from '../core/sim.ts';
import * as Self from '../core/self.ts';
import { entries, keys } from '../core/util.ts';
import type { CatId, PersonId, SkillId, State } from '../core/types.ts';
import Art from '../art.js';
import { when, yen } from './format.ts';
import { Bar, Btn, Sec, Who } from './parts.tsx';

interface Props {
  st: State;
  /** 職場の人の絵 */
  face: (who: PersonId) => string;
  /** 育成画面を開いて、その題材を見せる */
  onLearn: (skill: SkillId) => void;
  /** 記録を消して、面接から始める */
  onWipe: () => void;
}

export function Status({ st, face, onLearn, onWipe }: Props) {
  const cats = S.cats(st);
  return (
    <>
      <header className="top">
        <div>
          <h1>ステータス</h1>
          <p>{`${st.name}・${D.MAJORS[st.major].name}・${st.job ? D.JOBS[st.job].name : '新人エンジニア'}`}</p>
        </div>
        <p className="age">{when(st.month)}</p>
      </header>
      <section className="card">
        <Radar now={cats} old={st.snaps[0].cats} />
        <p className="sub mid">点線は入社したとき</p>
      </section>
      <Stats st={st} cats={cats} />
      <SelfView st={st} onLearn={onLearn} />
      <Nature st={st} />
      <LifeView st={st} />
      <People st={st} face={face} />
      <Skills st={st} />
      <Log st={st} />
      <Restart name={st.name} onWipe={onWipe} />
    </>
  );
}

const CAT_IDS = keys(D.CATS);

function Radar({ now, old }: { now: Record<CatId, number>; old: Record<CatId, number> }) {
  const max = Math.max(...Object.values(now)) > 50 ? 100 : 50;
  const R = 112; // 文字を置く円の半径
  return (
    <svg
      className="radar"
      viewBox="-160 -128 320 250"
      role="img"
      aria-label={CAT_IDS.map((k) => D.CATS[k][0] + Math.round(now[k])).join('、')}
    >
      <image
        href={Art.radar(
          CAT_IDS.map((k) => now[k]),
          CAT_IDS.map((k) => old[k]),
          max,
        )}
        x="-160"
        y="-128"
        width="320"
        height="250"
      />
      {CAT_IDS.map((k, i) => {
        const angle = -Math.PI / 2 + (i * 2 * Math.PI) / CAT_IDS.length;
        const x = Math.cos(angle) * R;
        const side = Math.abs(x) < 12 ? 'middle' : x > 0 ? 'start' : 'end';
        return (
          <text
            key={k}
            x={x.toFixed(1)}
            y={(Math.sin(angle) * R).toFixed(1)}
            textAnchor={side}
            dx={{ middle: 0, start: -8, end: 8 }[side]}
            dy="5"
            fontSize="15"
            fill="#352a48"
          >
            {D.CATS[k][0]}
          </text>
        );
      })}
    </svg>
  );
}

function Stats({ st, cats }: { st: State; cats: Record<CatId, number> }) {
  return (
    <section className="card">
      {entries(D.CATS).map(([k, [name, ids]]) => (
        <details key={k}>
          <summary>
            <i style={{ background: Art.CATC[k] }} />
            <b>{name}</b>
            <Bar value={cats[k]} />
            <span>{Math.round(cats[k])}</span>
          </summary>
          {ids.map((id) => (
            <p key={id} className="stat">
              <span>{D.STATS[id]}</span>
              <Bar value={st.stats[id]} />
              <span>{Math.round(st.stats[id])}</span>
            </p>
          ))}
        </details>
      ))}
    </section>
  );
}

/** 本人が書いた自己評価 */
function SelfView({ st, onLearn }: { st: State; onLearn: Props['onLearn'] }) {
  const { work, want, good, weak, mark } = Self.sheet(st);
  return (
    <>
      <Sec title="自己評価" note={`${st.name}が書きました`} />
      <section className="card self">
        <dl>
          <SelfRow title="最近の仕事" name={work.name} say={work.say} />
          {want && <SelfRow title="興味があること" name={want.name} say={want.say} />}
          <SelfRow title="得意なこと" name={good.name} say={good.say} />
          <SelfRow title="苦手なこと" name={weak.name} say={weak.say} />
          <SelfRow title="自己採点" name={<Stars n={mark.n} />} say={mark.say} />
        </dl>
        {want && !st.wait && (
          <Btn look="plain wide" onClick={() => onLearn(want.id)}>
            {want.name}を学ばせる
          </Btn>
        )}
      </section>
    </>
  );
}
function SelfRow({ title, name, say }: { title: string; name: ReactNode; say: string }) {
  return (
    <div>
      <dt>{title}</dt>
      <dd>
        <b>{name}</b>
        <p>「{say}」</p>
      </dd>
    </div>
  );
}
function Stars({ n }: { n: number }) {
  return (
    <span className="stars" role="img" aria-label={`5点中${n}点`}>
      {'★'.repeat(n)}
      <i>{'★'.repeat(5 - n)}</i>
    </span>
  );
}

/** いまの性格と、近づき方 */
function Nature({ st }: { st: State }) {
  const max = Math.max(...Object.values(st.mind), 1);
  const ids = keys(D.NATURES).sort((a, b) => st.mind[b] - st.mind[a]);
  return (
    <>
      <Sec title="性格" />
      <section className="card nature">
        <p>
          <b>{D.NATURES[st.kind].name}</b>
          {D.NATURES[st.kind].note}
        </p>
        <details>
          <summary>
            <b>変わり方を見る</b>
          </summary>
          {ids.map((k) => (
            <div key={k} className={k === st.kind ? 'on' : undefined}>
              <b>{D.NATURES[k].name}</b>
              <Bar value={(st.mind[k] / max) * 100} />
              <small>{D.NATURES[k].up}で近づく</small>
            </div>
          ))}
          <p className="sub">最近の過ごし方で、少しずつ変わります。能力の伸びには影響しません。</p>
        </details>
      </section>
    </>
  );
}

const CAT_NOTES = ['ストレスが毎月1減る', '少し、大きくなった？', '……大きくない？', '…………']; // ごはんをあげすぎると大きくなる

/** 仕事以外の暮らし。出会った人（とねこ）だけ出る */
function LifeView({ st }: { st: State }) {
  const life = st.life;
  const love = life.love;
  const metNao = 'live1' in life.seen;
  return (
    <>
      <Sec title="仕事以外の暮らし" note={`おでかけ ${life.out}回`} />
      {love && (
        <Who
          pic={Art.pal('love', love, 'happy')}
          name={`${Life.who(love).name}さん`}
          sub={`恋人・${Life.LOVERS[love.k].job}${life.lived ? '・一緒に暮らしている' : ''}`}
          value={love.near}
          note={`${Life.LOVERS[love.k].good}。${love.miss < 1 ? '最近会ったばかり' : `${Math.ceil(love.miss)}か月会っていない`}`}
        />
      )}
      {metNao && (
        <Who
          pic={Art.pal('nao', null, 'happy')}
          name="ナオさん"
          sub="ライブで会った友人"
          value={life.fr}
          note={life.crew ? 'ときどき部屋に集まる' : 'ライブに行くと仲良くなる'}
        />
      )}
      {!!life.cat && <Who pic={Art.catPic()} name="ねこ" sub="川沿いで出会った" note={CAT_NOTES[st.odd.size]} />}
      {!love && !metNao && !life.cat && <p className="sub pad0">「休憩」でおでかけを選ぶと、新しい出会いがあります。</p>}
    </>
  );
}

/** 職場の2人との仲。「三浦さんが38人」の夢の間は、全員が三浦さんになる */
function People({ st, face }: { st: State; face: Props['face'] }) {
  const dream = st.odd.evs.includes('many');
  return (
    <>
      <Sec title="職場の人" />
      {entries(D.PEOPLE).map(([k, p]) => {
        const here = S.near(st, k);
        return (
          <Who
            key={k}
            pic={face(dream ? 'miura' : k)}
            name={`${dream ? '三浦' : p.name}さん`}
            sub={p.role + (here ? '' : '・今は別の会社')}
            value={st.bond[k]}
            note={`${S.bondOf(st, k)}。${here ? p.up : '出来事の返事で、仲が深まる'}`}
          />
        );
      })}
    </>
  );
}

function Skills({ st }: { st: State }) {
  const got = keys(st.xp).filter((s) => S.mastered(st, s));
  return (
    <>
      <Sec title="習得したスキル" note={`${got.length}個`} />
      <p className="tags">
        {got.length
          ? got.map((s) => (
              <span key={s} style={{ borderColor: Art.CATC[D.SKILLS[s].cat] }}>
                {D.SKILLS[s].name}
              </span>
            ))
          : '同じ題材を3か月ほど続けると、習得できます。'}
      </p>
    </>
  );
}

function Log({ st }: { st: State }) {
  return (
    <>
      <Sec title="成長履歴" note={`月給${yen(st.salary)}・依頼の成功 ${st.jobs.ok}回`} />
      <ol className="log">
        {st.log.toReversed().map((l, i) => (
          <li key={st.log.length - i}>
            <time>{when(l.m)}</time>
            {l.text}
          </li>
        ))}
      </ol>
    </>
  );
}

/** やり直し。消す前に、もう一度確かめる */
function Restart({ name, onWipe }: { name: string; onWipe: () => void }) {
  const [sure, setSure] = useState(false);
  return (
    <div className="pad">
      {sure ? (
        <>
          <p className="warn">{name}の記録が消えます。図鑑は残ります。</p>
          <Btn look="danger" onClick={onWipe}>
            消して最初から始める
          </Btn>
          <Btn look="plain wide" onClick={() => setSure(false)}>
            やめる
          </Btn>
        </>
      ) : (
        <Btn look="plain wide" onClick={() => setSure(true)}>
          最初からやり直す
        </Btn>
      )}
    </div>
  );
}
