// 育成。何を、どこで、どの題材でするかを選んで、予定に入れる
import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import * as D from '../core/data.ts';
import * as Life from '../core/life.ts';
import * as S from '../core/sim.ts';
import { entries, keys } from '../core/util.ts';
import type { CatId, Plan, SkillId, State } from '../core/types.ts';
import Art, { type IconId } from '../art.ts';
import * as act from '../game/actions.tsx';
import { book, draw, g } from '../game/store.ts';
import { planName, stressWord, yen } from './format.ts';
import { Bar, Btn, Icon, Sec } from './parts.tsx';

export function Grow({ st }: { st: State }) {
  const full = st.plan.length >= S.PLAN;
  const stop = full || !!st.wait; // 予定に入れられない
  return (
    <>
      <header className="top">
        <h1>育成</h1>
        <p className="age">1つにつき1か月（2時間）</p>
      </header>
      <Schedule st={st} />
      <h2 className="sec">何をする？</h2>
      <div className="acts">
        {entries(D.ACTS).map(([k, a]) => (
          <Btn key={k} look="act" pressed={g.act === k} onClick={() => act.pickAct(k)}>
            <Icon id={k} />
            <span>
              <b>{a.name}</b>
              <small>{a.up}</small>
            </span>
          </Btn>
        ))}
      </div>
      {g.act === 'rest' ? <Rest st={st} stop={stop} full={full} /> : <Study st={st} stop={stop} full={full} />}
    </>
  );
}

// ---- 予定 ----
/** 予定どおり進んだときのストレス。終わるころと、いちばん高いとき */
function forecast(st: State) {
  let x = st.stress;
  let max = x;
  for (const p of st.plan) {
    x = Math.max(0, x + S.strain(st, p.a, p.o, p.go));
    max = Math.max(max, x);
  }
  return { x, max };
}

function Schedule({ st }: { st: State }) {
  const { x, max } = forecast(st);
  const free = S.PLAN - st.plan.length;
  const lock = S.locked(st); // いま進めている予定は、動かせない
  const list = useRef<HTMLOListElement>(null);
  const drag = useDrag(lock);
  return (
    <section className="plan">
      <h2>
        予定 <small>上から順に進みます{st.plan.length > 2 && '。つかんで入れ替えられます'}</small>
      </h2>
      <ol ref={list}>
        {st.plan.map((p, i) => (
          // 入れ替えたあとは作り直す。動かした位置から滑って戻って見えるのを防ぐ
          <li key={`${drag.round}-${i}`} className={i < lock ? 'on' : 'mv'} {...(i >= lock && drag.on)}>
            <time>{i < lock ? 'いま' : `${((st.month + st.off + i + 3) % 12) + 1}月`}</time>
            <Icon id={p.go ? 'go' : p.a} />
            <Item p={p} />
            {i >= lock && (
              <>
                <Btn look="x" label={`${planName(p)}を予定から外す`} onClick={() => act.cut(i)}>
                  ×
                </Btn>
                <Grip p={p} onMove={(by) => act.move(i, i + by) && gripAt(list.current, i + by - lock)?.focus()} />
              </>
            )}
          </li>
        ))}
        {free > 0 && (
          <li className="empty">{st.plan.length ? `あと${free}か月分、入れられます` : '下から選ぶと、ここに上から順に並びます'}</li>
        )}
      </ol>
      <p className={max >= 100 ? 'warn' : 'sub'}>
        {max >= 100
          ? 'このままだと途中で限界を迎え、2か月休むことになります。休憩を入れてください。'
          : `予定が終わるころのストレス：${stressWord(x)}（${Math.round(x)}）`}
      </p>
    </section>
  );
}
function Item({ p }: { p: Plan }) {
  return (
    <span>
      <b>
        {p.go ? Life.PLACES[p.go].name : D.ACTS[p.a].name}
        {!!p.o && <em className="off">出社</em>}
      </b>
      {p.s && <small>{D.SKILLS[p.s].name}</small>}
    </span>
  );
}
const gripAt = (list: HTMLElement | null, i: number) => list?.querySelectorAll<HTMLElement>('.grip')[i];
/** つまみ。つかむほかに、上下の矢印キーでも動かせる */
function Grip({ p, onMove }: { p: Plan; onMove: (by: number) => void }) {
  const onKeyDown = (e: KeyboardEvent) => {
    const by = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (!by) return;
    e.preventDefault();
    onMove(by);
  };
  return (
    <button type="button" className="grip" aria-label={`${planName(p)}を動かす。上下の矢印キーでも動かせます`} onKeyDown={onKeyDown}>
      <Icon id="grip" />
    </button>
  );
}

/** 予定の入れ替え。マウスは行のどこでも、指は右端のつまみをつかむ */
function useDrag(lock: number) {
  const now = useRef<{ id: number; li: HTMLElement; rows: HTMLElement[]; y: number; from: number; to: number; h: number } | null>(null);
  const round = useRef(0);
  const drop = (e: PointerEvent, ok: boolean) => {
    const d = now.current;
    if (!d || e.pointerId !== d.id) return;
    now.current = null;
    g.dragging = false;
    round.current++;
    if (!ok || !act.move(lock + d.from, lock + d.to)) draw();
  };
  const on = {
    onPointerDown(e: PointerEvent<HTMLElement>) {
      const li = e.currentTarget;
      const at = e.target as Element;
      if (now.current || e.button || at.closest('.x') || (e.pointerType !== 'mouse' && !at.closest('.grip'))) return;
      const rows = [...(li.parentElement?.querySelectorAll<HTMLElement>('li.mv') ?? [])];
      if (rows.length < 2) return;
      e.preventDefault();
      const from = rows.indexOf(li);
      now.current = { id: e.pointerId, li, rows, y: e.clientY, from, to: from, h: rows[1].offsetTop - rows[0].offsetTop };
      g.dragging = true;
      li.setPointerCapture(e.pointerId);
      li.classList.add('drag');
    },
    onPointerMove(e: PointerEvent) {
      const d = now.current;
      if (!d || e.pointerId !== d.id) return;
      const y = Math.max(-d.from * d.h, Math.min((d.rows.length - 1 - d.from) * d.h, e.clientY - d.y));
      d.to = d.from + Math.round(y / d.h);
      d.rows.forEach((row, k) => {
        const by = k > d.from && k <= d.to ? -d.h : k < d.from && k >= d.to ? d.h : 0; // 空いた所へ、1つずつ寄る
        row.style.transform = row === d.li ? `translateY(${y}px)` : by ? `translateY(${by}px)` : '';
      });
    },
    onPointerUp: (e: PointerEvent) => drop(e, true),
    onPointerCancel: (e: PointerEvent) => drop(e, false),
  };
  return { on, round: round.current };
}

// ---- 題材 ----
interface Pick {
  st: State;
  stop: boolean;
  full: boolean;
}
const FULL = '予定がいっぱいです。外すと入れられます。';
const skillsOf = (cat: CatId) => keys(D.SKILLS).filter((s) => D.SKILLS[s].cat === cat);

function Study({ st, stop, full }: Pick) {
  const need = st.offer ? st.offer.need.filter((s) => !S.mastered(st, s)) : []; // 依頼に足りない題材
  const go = S.canGo(g.act);
  const stress = Math.round(S.strain(st, g.act, go && g.office ? 1 : 0));
  const bored = st.prev === g.act && st.same >= 2;
  return (
    <>
      {go && <Ways />}
      <h2 className="sec">題材は？</h2>
      <p className="sub pad0">
        {full ? FULL : `押すと「${D.ACTS[g.act].name}」の予定に入ります。ストレスは${stress}増えます。`}
        {bored && ' 同じ行動が続いていて、伸びが鈍っています。'}
      </p>
      <div className="cats">
        {entries(D.CATS).map(([c, [name]]) => {
          const all = skillsOf(c);
          return (
            <Btn key={c} look="cat" pressed={g.cat === c} onClick={() => act.pickCat(c)}>
              <b>
                <i style={{ background: Art.CATC[c] }} />
                {name}
              </b>
              <small>
                {`${all.filter((s) => S.mastered(st, s)).length}/${all.length}`}
                {need.some((s) => D.SKILLS[s].cat === c) && <em className="want">依頼</em>}
              </small>
            </Btn>
          );
        })}
      </div>
      <div className="themes">
        {skillsOf(g.cat).map((s) =>
          S.open(st, s) ? <Theme key={s} st={st} id={s} want={need.includes(s)} stop={stop} /> : <Locked key={s} st={st} id={s} />,
        )}
      </div>
    </>
  );
}

function Ways() {
  const up = Math.round((S.OFFICE.up - 1) * 100);
  const ways: [office: boolean, name: string, note: string][] = [
    [false, '在宅', '自分のペースで進める'],
    [true, '出社', `伸び+${up}%。ストレスも+${S.OFFICE.stress}`],
  ];
  return (
    <>
      <h2 className="sec">どこで？</h2>
      <div className="acts ways">
        {ways.map(([office, name, note]) => (
          <Btn key={name} look="act" pressed={g.office === office} onClick={() => act.pickWay(office)}>
            <span>
              <b>{name}</b>
              <small>{note}</small>
            </span>
          </Btn>
        ))}
      </div>
    </>
  );
}

function Theme({ st, id, want, stop }: { st: State; id: SkillId; want: boolean; stop: boolean }) {
  const skill = D.SKILLS[id];
  return (
    <button type="button" className="theme" data-skill={id} disabled={stop} onClick={() => act.plan(id)}>
      <b>
        {skill.name}
        {S.mastered(st, id) ? <em>習得</em> : want && <em className="want">依頼</em>}
      </b>
      <small>
        {keys(skill.s)
          .map((x) => D.STATS[x])
          .join('・')}
      </small>
      <Bar value={Math.min(1, (st.xp[id] ?? 0) / D.MASTER) * 100} />
    </button>
  );
}
/** まだ選べない題材。前に育てた人が習得したものだけ、名前を見せる */
function Locked({ st, id }: { st: State; id: SkillId }) {
  const seen = (s: SkillId | undefined) => !!s && (S.open(st, s) || book.skills.includes(s));
  const { name, by } = D.SKILLS[id];
  return (
    <div className="theme lock">
      <b>{seen(id) ? name : '？？？'}</b>
      <small>{by && seen(by) ? `${D.SKILLS[by].name}を習得すると選べる` : 'この分野のどれかの「？？？」を習得すると選べる'}</small>
    </div>
  );
}

// ---- 休憩。家で休むか、出かけるか ----
function Rest({ st, stop, full }: Pick) {
  const { love, like } = st.life;
  const places = entries(Life.PLACES).filter(([k]) => (k === 'date' ? love : k === 'gokon' ? !love : true));
  const calm = (x: number) => `ストレス −${Math.abs(Math.round(x))}`;
  return (
    <>
      <Sec title="どう過ごす？" note={`貯金 ${yen(st.money)}`} />
      <p className="sub pad0">{full ? FULL : '押すと、予定に入ります。お金は、その月が終わるときに貯金から出ます。'}</p>
      <div className="acts rest">
        <RestBtn
          icon="rest"
          name="家で休む"
          note={love ? '恋人が部屋に来る' : 'いちばん休まる'}
          cost={calm(S.strain(st, 'rest'))}
          disabled={stop}
          onClick={() => act.plan('')}
        />
        {places.map(([k, p]) => {
          const no = S.canOut(st, k); // 行けない理由
          return (
            <RestBtn
              key={k}
              icon="go"
              name={p.name}
              note={no || p.note}
              cost={`${p.pay ? yen(p.pay) : '無料'}・${calm(p.stress)}`}
              disabled={stop || !!no}
              onClick={() => act.goOut(k)}
            />
          );
        })}
      </div>
      {like && !love && (
        <div className="pad">
          <Btn look="link" onClick={act.askSex}>
            合コンで出会う人を変える
          </Btn>
        </div>
      )}
    </>
  );
}
interface RestBtnProps {
  icon: IconId;
  name: string;
  note: string;
  cost: string;
  disabled: boolean;
  onClick: () => void;
}
const RestBtn = ({ icon, name, note, cost, disabled, onClick }: RestBtnProps) => (
  <Btn look="act" disabled={disabled} onClick={onClick}>
    <Icon id={icon} />
    <span>
      <b>{name}</b>
      <small>{note}</small>
      <small>{cost}</small>
    </span>
  </Btn>
);
