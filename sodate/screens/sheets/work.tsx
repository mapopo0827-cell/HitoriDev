// 仕事の画面。依頼の結果と、職場の人との会話
import * as D from '../../core/data.ts';
import * as S from '../../core/sim.ts';
import * as Voices from '../../core/voices.ts';
import { keys } from '../../core/util.ts';
import type { State } from '../../core/types.ts';
import Art from '../../art.ts';
import * as act from '../../game/actions.tsx';
import { jobName, meetOf, yen } from '../format.ts';
import { meIn } from '../looks.ts';
import { Btn, Chip, Gains, Px, Stress } from '../parts.tsx';
import { Face } from '../people.tsx';
import { Done, Opt, Opts, Paras, ReplyLater, Talker } from './parts.tsx';
import type { JobResult, MeetResult } from './types.ts';

export function Job({ st, r }: { st: State; r: JobResult }) {
  const client = D.CLIENTS[r.client].name;
  return (
    <>
      <div className={r.ok ? 'endhead' : 'endhead ng'}>
        <p>{client}からの依頼</p>
        <h2>{r.ok ? '成功！' : 'うまくいかなかった'}</h2>
        <Px html={Art.solo(meIn(st, st.job, { face: r.ok ? 'happy' : 'tired' }), jobName(st))} />
      </div>
      {r.ok ? (
        <>
          <p className="pay">
            月給 <span>{yen(r.from)}</span>
            <b>{yen(r.to)}</b>
          </p>
          <p className="mid">「またお願いしますね」と、{client}の人が笑った。</p>
        </>
      ) : (
        <>
          <p className="mid">最後まで形にできなかった。ストレスが20増えた。</p>
          <p className="mid sub">足りない題材を習得してから挑むと、成功しやすくなります。</p>
        </>
      )}
      <Btn look="go" onClick={act.next}>
        部屋へ戻る
      </Btn>
    </>
  );
}

export function Meet({ st }: { st: State }) {
  if (!st.meet) return null;
  const m = meetOf(st.meet);
  const past = keys(m.alt).find((x) => st.exps.includes(x)); // 前にあったことで、ひとこと増える
  return (
    <>
      <Talker pic={<Face who={m.who} />}>
        <p>{`${D.PEOPLE[m.who].role}・${S.bondOf(st, m.who)}`}</p>
        <h2>{m.title}</h2>
      </Talker>
      <Paras of={m.text} />
      {past && <p>{m.alt?.[past]}</p>}
      <Opts>
        {S.picks(st).map((x) => (
          <Opt key={x.i} onClick={() => act.reply(x.i)}>
            {Voices.say(m, x.i, st.kind)}
          </Opt>
        ))}
      </Opts>
      <ReplyLater st={st} />
    </>
  );
}

export function Reply({ st, r }: { st: State; r: MeetResult }) {
  return (
    <>
      <Talker pic={<Face who={r.m.who} face={(r.b ?? 0) > 0 ? 'happy' : 'ok'} />}>
        <p>{Voices.say(r.m, r.i, st.kind)}</p>
      </Talker>
      {r.lead && <p>{r.lead}</p>}
      <p>{r.out}</p>
      {r.aside && <p>{r.aside}</p>}
      <p className="chips">
        <Gains up={r.d} />
        <Stress by={r.st} />
        {!!r.pay && <Chip>月給 +{yen(r.pay)}</Chip>}
        {!!r.boost && <Chip>{r.boost}か月、伸びやすくなる</Chip>}
      </p>
      {r.closer && <p className="got">{`${D.PEOPLE[r.m.who].name}さんとは、${r.bond}になった。`}</p>}
      <Done st={st} />
    </>
  );
}
