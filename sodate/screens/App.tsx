// 全体。下の画面と、重ねて出す画面と、短いお知らせ
import { memo, type ReactNode } from 'react';
import * as Odd from '../core/odd.ts';
import type { State } from '../core/types.ts';
import Art from '../art.ts';
import * as act from '../game/actions.tsx';
import { book, g, getTint, me, room, sheet, toast, trial, version, won, type Tab } from '../game/store.ts';
import { Deco } from './Deco.tsx';
import { Garbled, T } from './garble.tsx';
import { Grow } from './Grow.tsx';
import { Home } from './Home.tsx';
import { Interview } from './Interview.tsx';
import { inJob, ofMe } from './looks.ts';
import { Icon } from './parts.tsx';
import { faceOf } from './people.tsx';
import * as Lives from './sheets/life.tsx';
import * as Odds from './sheets/odd.tsx';
import * as Times from './sheets/time.tsx';
import type { Sheet } from './sheets/types.ts';
import * as Works from './sheets/work.tsx';
import { Shop } from './Shop.tsx';
import { Status } from './Status.tsx';
import { Zukan } from './Zukan.tsx';

export const App = () => (
  <>
    <Under />
    <Over />
    <Toast />
  </>
);

/** 下の画面。重ねている間は触れない */
function Under() {
  const covered = sheet.use() != null;
  return (
    <div id="app" inert={covered}>
      <Page />
    </div>
  );
}
// 重ねる画面の開け閉めでは描き直さない
const Page = memo(function Page() {
  version.use();
  const { st, tab } = g;
  return (
    <>
      <main id="main">{st ? SCREENS[tab](st) : <Interview key={g.visit} />}</main>
      <nav id="nav" aria-label="メイン" hidden={!st}>
        {st && <Tabs broken={tab === 'home' && Odd.broken(st, 'text')} />}
      </nav>
    </>
  );
});

const SCREENS: Record<Tab, (st: State) => ReactNode> = {
  home: (st) => <Home st={st} />,
  grow: (st) => <Grow st={st} />,
  status: (st) => <Status key={g.visit} st={st} face={faceOf} onLearn={act.learn} onWipe={act.wipe} />,
  zukan: (st) => <Zukan book={book} me={(job, label) => Art.solo(inJob(st, job), label)} face={faceOf} />,
  shop: (st) => (
    <Shop st={st} roomHtml={g.view} onBack={() => act.open('home')} onBuy={act.buy} onFeeder={act.buyFeeder} onFeed={act.openFeed} />
  ),
  deco: (st) => (
    <Deco
      st={st}
      book={book}
      part={g.part}
      room={room}
      tint={getTint()}
      trial={trial}
      roomHtml={ofMe(g.part) ? '' : g.view}
      won={won}
      on={act.deco}
    />
  ),
};

const TABS = [
  ['home', 'ホーム'],
  ['grow', '育成'],
  ['status', 'ステータス'],
  ['zukan', '図鑑'],
] as const;
function Tabs({ broken }: { broken: boolean }) {
  const now = g.tab === 'shop' || g.tab === 'deco' ? 'home' : g.tab; // 店ともようがえは、ホームの中
  return (
    <Garbled value={broken}>
      {TABS.map(([k, name]) => (
        <button key={k} type="button" aria-current={now === k ? 'page' : undefined} onClick={() => act.open(k)}>
          <Icon id={k} />
          <T>{name}</T>
        </button>
      ))}
    </Garbled>
  );
}

// ---- 重ねて出す画面。開いたときの st で1回だけ描く ----
function Over() {
  const now = sheet.use();
  return (
    <div
      id="over"
      role="dialog"
      aria-modal="true"
      aria-label="お知らせ"
      tabIndex={-1}
      className={now?.body.k === 'evolve' ? 'evolve' : ''}
      hidden={!now}
    >
      {now && (
        <div key={now.id} className="sheet">
          {sheetOf(me(), now.body)}
        </div>
      )}
    </div>
  );
}
function sheetOf(st: State, s: Sheet): ReactNode {
  switch (s.k) {
    case 'report':
      return <Times.Report st={st} r={s.r} />;
    case 'evolve':
      return <Times.Evolve st={st} {...s} />;
    case 'turn':
      return <Times.Turn st={st} />;
    case 'end':
      return <Times.End st={st} />;
    case 'leave':
      return <Times.Leave st={st} />;
    case 'job':
      return <Works.Job st={st} r={s.r} />;
    case 'meet':
      return <Works.Meet st={st} />;
    case 'reply':
      return <Works.Reply st={st} r={s.r} />;
    case 'life':
      return <Lives.LifeSheet st={st} />;
    case 'love':
      return <Lives.LoveStart st={st} r={s.r} />;
    case 'answer':
      return <Lives.Answer st={st} r={s.r} />;
    case 'goal':
      return <Lives.Goal st={st} />;
    case 'sex':
      return <Lives.Sex st={st} />;
    case 'like':
      return <Lives.Like st={st} />;
    case 'feed':
      return <Odds.Feed st={st} />;
    case 'giant':
      return <Odds.Giant st={st} />;
    case 'fix':
      return <Odds.Fix st={st} note={s.note} />;
    case 'many':
      return <Odds.Many st={st} note={s.note} />;
    case 'monday':
      return <Odds.Monday st={st} note={s.note} />;
    case 'pair':
      return <Odds.Pair st={st} />;
    case 'hit':
      return <Odds.Hit st={st} />;
    case 'woke':
      return <Odds.Woke st={st} r={s.r} />;
  }
}

function Toast() {
  const { on, body } = toast.use();
  return (
    <div id="toast" role="status" className={on ? 'on' : ''}>
      {body}
    </div>
  );
}
