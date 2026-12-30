// 仕事以外の暮らしの画面。出会い、交際、結婚式、34歳の夢
import * as Life from '../../core/life.ts';
import * as Voices from '../../core/voices.ts';
import { entries } from '../../core/util.ts';
import type { State } from '../../core/types.ts';
import Art from '../../art.ts';
import * as act from '../../game/actions.tsx';
import { lifeName, loverName, yen } from '../format.ts';
import { Btn, Chip, Gains, Px, Stress } from '../parts.tsx';
import { LifePic } from '../people.tsx';
import { Done, Later, Opt, Opts, Paras, Picture, ReplyLater, Talker } from './parts.tsx';
import type { LifeResult, LoveResult } from './types.ts';

type View = NonNullable<ReturnType<typeof Life.view>>;

export function LifeSheet({ st }: { st: State }) {
  const v = Life.view(st);
  if (!v) return null;
  return v.id === 'gokon' ? <Gokon st={st} cand={v.cand ?? []} /> : <Event st={st} v={v} />;
}

/** 合コンのあと。見えるのは職業とひとことだけで、効果は付き合ってから分かる */
function Gokon({ st, cand }: { st: State; cand: NonNullable<View['cand']> }) {
  return (
    <>
      <h2>{cand.length}人から声をかけられた</h2>
      <p>「また会いませんか」と、連絡先をもらった。だれに連絡する？</p>
      <Opts>
        {cand.map((c, i) => (
          <Btn key={i} look="opt cand" onClick={() => act.date(i)}>
            <span className="who">
              <Px html={Art.pal('love', c)} />
              <span>
                <b>{loverName(c)}</b>
                <small className="jobname">{Life.LOVERS[c.k].job}</small>
                <small>「{st.life.ex.includes(c.k + c.s) ? 'ひさしぶり。元気だった？' : Life.LOVERS[c.k].line}」</small>
              </span>
            </span>
          </Btn>
        ))}
      </Opts>
      <Btn look="link" onClick={() => act.date(-1)}>
        今回は、だれにも連絡しない
      </Btn>
    </>
  );
}

function Event({ st, v }: { st: State; v: Exclude<View, { id: 'gokon' }> }) {
  const { love } = st.life;
  const sad = v.id === 'bye' || v.id === 'warn';
  return (
    <>
      {v.scene ? (
        <Picture id="wedding" st={st} big={v.id === 'wed2'} title={v.title} />
      ) : (
        <Talker pic={<LifePic who={v.who} love={love} face={sad ? 'tired' : 'ok'} />}>
          <p>{lifeName(v.who, love)}</p>
          <h2>{v.title}</h2>
        </Talker>
      )}
      <Paras of={v.text} />
      <Opts>
        {v.pick.map((x) => (
          <Opt
            key={x.i}
            disabled={x.poor}
            note={x.pay ? (x.poor ? `お金が足りない（${yen(x.pay)}必要）` : `貯金から${yen(x.pay)}`) : null}
            onClick={() => act.answer(x.i)}
          >
            {Voices.life(v.id, love, x.i, st.kind, x.t)}
          </Opt>
        ))}
      </Opts>
      <ReplyLater st={st} />
    </>
  );
}

/** 付き合いはじめた */
export function LoveStart({ st, r }: { st: State; r: LoveResult }) {
  const lover = Life.LOVERS[r.love.k];
  const name = loverName(r.love);
  return (
    <>
      <div className="endhead">
        <p>{r.again ? 'もう一度、会うことにした' : '何度か会って'}</p>
        <h2>{name}と付き合いはじめた</h2>
        <Px html={Art.pal('love', r.love, 'happy')} />
      </div>
      <ul className="list">
        <li>
          <b>いいところ</b>
          <small>{lover.good}</small>
        </li>
        <li>
          <b>大変なところ</b>
          <small>{lover.bad}</small>
        </li>
      </ul>
      <p className="sub">
        {`5か月ほど会わないと、${name}から連絡が来ます。「休憩」で「デート」を選ぶか、家で休むと会えます。予定が空いている月は、本人が自分から会いに行きます。`}
      </p>
      <Done st={st} />
    </>
  );
}

/** 返事のあと */
export function Answer({ st, r }: { st: State; r: LifeResult }) {
  const bye = r.id === 'bye';
  const help = r.help ?? [];
  return (
    <>
      <Talker pic={r.cat ? <Px html={Art.catPic()} /> : <LifePic who={r.who} love={r.love} face={bye || r.sorry ? 'tired' : 'happy'} />}>
        <p>{r.say}</p>
      </Talker>
      <p>{r.out}</p>
      <Paras of={help} />
      {bye && (
        <p className="warn">
          {r.blue}か月、伸びが半分になります。
          {help.length ? '気にかけてくれる人がいて、立ち直りが早くなりました。' : '仲のいい人が多いほど、早く立ち直れます。'}
        </p>
      )}
      <p className="chips">
        <Gains up={r.d} />
        <Stress by={r.st} />
        {!!r.up && <Chip>月給 +{yen(r.up)}</Chip>}
        {!!r.pay && <Chip down>貯金 −{yen(r.pay)}</Chip>}
        {!!r.gift && <Chip down>ご祝儀 −{yen(r.gift)}</Chip>}
      </p>
      {!!r.cat && <p className="sub">ごはん代に毎月1万円かかります。ストレスは毎月1減ります。</p>}
      <Done st={st} />
    </>
  );
}

export function Goal({ st }: { st: State }) {
  return (
    <>
      <h2>34歳の春、どんな暮らしをしていたい？</h2>
      <p>あとから、いつでも変えられます。ちがう暮らしになっても、失敗ではありません。</p>
      <Opts>
        {entries(Life.ENDS).map(([k, e]) => (
          <Opt key={k} note={e.how} pressed={st.life.goal === k} onClick={() => act.setGoal(k)}>
            {e.name}
          </Opt>
        ))}
      </Opts>
      <Later>まだ決めない</Later>
    </>
  );
}

export function Sex({ st }: { st: State }) {
  return (
    <>
      <h2>{st.name}の性別は？</h2>
      <p>合コンで出会う人の職業が変わります。</p>
      <Opts>
        {entries(Life.SEXES).map(([k, name]) => (
          <Opt key={k} note={k === 'x' && 'いろいろな職業の人に出会う'} pressed={st.sex === k} onClick={() => act.setSex(k)}>
            {name}
          </Opt>
        ))}
      </Opts>
      <Later>やめる</Later>
    </>
  );
}

export function Like({ st }: { st: State }) {
  return (
    <>
      <h2>どんな人と出会いたい？</h2>
      <p>合コンで会う人が決まります。</p>
      <Opts>
        {entries(Life.LIKES).map(([k, name]) => (
          <Opt key={k} pressed={st.life.like === k} onClick={() => act.setLike(k)}>
            {name}
          </Opt>
        ))}
      </Opts>
      <Later>やめる</Later>
    </>
  );
}
