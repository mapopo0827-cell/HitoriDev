// 図鑑。見つけたものだけ名前が出る。記録（book）は次の人にも引き継ぐ
import type { ReactNode } from 'react';
import * as D from '../core/data.ts';
import * as Life from '../core/life.ts';
import * as Mutter from '../core/mutter.ts';
import * as Odd from '../core/odd.ts';
import { entries, keys } from '../core/util.ts';
import type { Book, JobId, PersonId, TitleId } from '../core/types.ts';
import Art from '../art.ts';
import { yen } from './format.ts';
import { Px, Sec, Unknown } from './parts.tsx';

interface Props {
  book: Book;
  /** その職業の服を着た主人公の絵 */
  me: (job: JobId, label: string) => string;
  /** 職場の人の絵 */
  face: (who: PersonId) => string;
}

const JOB_IDS = keys(D.JOBS);
const BASE = JOB_IDS.filter((k) => !D.JOBS[k].from);
const NEXT = JOB_IDS.filter((k) => D.JOBS[k].from);
const count = (found: number, all: number) => `${found} / ${all}`;

export function Zukan({ book, me, face }: Props) {
  return (
    <>
      <header className="top">
        <h1>図鑑</h1>
        <p className="age">次の人にも引き継ぐ</p>
      </header>
      <Jobs title="進化先" ids={BASE} book={book} me={me} />
      <Jobs title="2段階目の進化先" ids={NEXT} book={book} me={me} />
      <Titles title="28歳の称号" late={false} book={book} />
      <Titles title="34歳の称号" late={true} book={book} />

      <Sec title="34歳の春" note={count(book.ends.length, keys(Life.ENDS).length)} />
      <ul className="list">
        {entries(Life.ENDS).map(([k, e]) => (book.ends.includes(k) ? <Named key={k} name={e.name} note={e.how} /> : <Unknown key={k} />))}
      </ul>

      <Lovers book={book} />
      <People book={book} face={face} />
      {book.dreams.length > 0 && (
        <>
          <Sec title="変な夢" note={count(book.dreams.length, keys(Odd.DREAMS).length)} />
          <ul className="list">
            {entries(Odd.DREAMS).map(([k, name]) => (book.dreams.includes(k) ? <li key={k}>{name}</li> : <Unknown key={k} />))}
          </ul>
        </>
      )}

      <Sec title="独り言" note={count(book.talks.length, D.TALKS.length)} />
      <ul className="list">
        {D.TALKS.map((t) =>
          book.talks.includes(t.id) ? (
            <li key={t.id}>「{Mutter.text(t, book.said[t.id])}」</li>
          ) : (
            <Unknown key={t.id}>{t.rare && '（めずらしい）'}</Unknown>
          ),
        )}
      </ul>

      <Skills book={book} />
      {book.grads.length > 0 && <Grads book={book} />}
    </>
  );
}

function Named({ name, note }: { name: string; note: ReactNode }) {
  return (
    <li>
      <b>{name}</b>
      <small>{note}</small>
    </li>
  );
}

function Jobs({ title, ids, book, me }: { title: string; ids: JobId[]; book: Book; me: Props['me'] }) {
  return (
    <>
      <Sec title={title} note={count(ids.filter((k) => book.jobs.includes(k)).length, ids.length)} />
      <div className="jobs">
        {ids.map((k) => {
          const job = D.JOBS[k];
          const found = book.jobs.includes(k);
          return (
            <div key={k} className={found ? '' : 'un'}>
              <Px html={me(k, found ? job.name : 'まだ見つけていない進化先')} />
              <b>{found ? job.name : '？？？'}</b>
              {found ? (
                <small>{job.note}</small>
              ) : (
                // 元の職業を見つけていれば、進み方だけ教える
                job.from && book.jobs.includes(job.from) && <small>{`${D.JOBS[job.from].name}から、${cats(k)}を多く学ぶ`}</small>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
const cats = (k: JobId) => D.JOBS[k].by!.map((c) => D.CATS[c][0]).join('・');

function Titles({ title, late, book }: { title: string; late: boolean; book: Book }) {
  const list = entries(D.TITLES).filter(([, t]) => !!t.late === late);
  return (
    <>
      <Sec title={title} note={count(list.filter(([k]) => book.titles.includes(k)).length, list.length)} />
      <ul className="list">
        {list.map(([k, t]) => (book.titles.includes(k) ? <Named key={k} name={t.name} note={t.note + gift(k)} /> : <Unknown key={k} />))}
      </ul>
    </>
  );
}
function gift(title: TitleId) {
  const r = Object.values(D.REWARDS).find((r) => r.title === title);
  return r ? `。ごほうびは${r.kind === 'room' ? '部屋' : '服'}「${r.name}」` : '';
}

function Lovers({ book }: { book: Book }) {
  const all = keys(Life.LOVERS).flatMap((k) => (['w', 'm'] as const).map((s) => ({ k, s, id: k + s })));
  return (
    <>
      <Sec title="付き合った人" note={count(book.loves.length, all.length)} />
      <ul className="list">
        {all.map(({ k, s, id }) =>
          book.loves.includes(id) ? <li key={id}>{`${Life.LOVERS[k][s].name}さん（${Life.LOVERS[k].job}）`}</li> : <Unknown key={id} />,
        )}
      </ul>
    </>
  );
}

function People({ book, face }: { book: Book; face: Props['face'] }) {
  return (
    <>
      <Sec title="職場の人との出来事" note={count(book.meets.length, D.MEETS.length)} />
      {entries(D.PEOPLE).flatMap(([k, p]) => [
        <section key={k} className="card who">
          <Px html={face(k)} />
          <div>
            <b>{p.name}さん</b>
            <small>{`${p.role}。${p.note}`}</small>
          </div>
        </section>,
        <ul key={k + '-list'} className="list">
          {D.MEETS.filter((m) => m.who === k).map((m) =>
            book.meets.includes(m.id) ? <li key={m.id}>{m.title}</li> : <Unknown key={m.id} />,
          )}
        </ul>,
      ])}
    </>
  );
}

function Skills({ book }: { book: Book }) {
  return (
    <>
      <Sec title="スキル" note={count(book.skills.length, keys(D.SKILLS).length)} />
      <p className="tags">
        {entries(D.SKILLS).map(([k, s]) =>
          book.skills.includes(k) ? (
            <span key={k} style={{ borderColor: Art.CATC[s.cat] }}>
              {s.name}
            </span>
          ) : (
            <span key={k} className="un">
              ？？？
            </span>
          ),
        )}
      </p>
    </>
  );
}

function Grads({ book }: { book: Book }) {
  return (
    <>
      <Sec title="育てた人" note={`${book.grads.length}人`} />
      <ul className="list">
        {book.grads.toReversed().map((g, i) => {
          const about = [
            g.end && Life.ENDS[g.end].name,
            g.title2 ? '34歳' : '28歳',
            g.title2 && D.TITLES[g.title2].name,
            D.TITLES[g.title].name,
            D.JOBS[g.job].name,
            g.salary && `月給${yen(g.salary)}`,
          ];
          return <Named key={i} name={g.name} note={about.filter(Boolean).join('・')} />;
        })}
      </ul>
    </>
  );
}
