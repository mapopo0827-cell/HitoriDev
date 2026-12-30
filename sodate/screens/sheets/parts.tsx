// 重ねて出す画面で、くり返し使う部品
import type { ReactNode } from 'react';
import type { State } from '../../core/types.ts';
import Art, { type StillId } from '../../art.js';
import * as act from '../../game/actions.tsx';
import { Btn, Px } from '../parts.tsx';
import type { Note } from './types.ts';

export const Paras = ({ of }: { of: readonly string[] }) => of.map((t, i) => <p key={i}>{t}</p>);

/** 選ぶもの。上から並べる */
export const Opts = ({ children }: { children: ReactNode }) => <div className="opts">{children}</div>;
export function Opt({
  children,
  note,
  ...rest
}: {
  children: string;
  note?: ReactNode;
  pressed?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <Btn look="opt" {...rest}>
      <b>{children}</b>
      {note && <small>{note}</small>}
    </Btn>
  );
}
/** 文だけの選択肢 */
export const Answers = ({ of, onPick }: { of: readonly string[]; onPick: (i: number) => void }) => (
  <Opts>
    {of.map((t, i) => (
      <Opt key={i} onClick={() => onPick(i)}>
        {t}
      </Opt>
    ))}
  </Opts>
);

/** 話している人の絵と、その横の文 */
export const Talker = ({ pic, children }: { pic: ReactNode; children: ReactNode }) => (
  <div className="who chat">
    {pic}
    <div>{children}</div>
  </div>
);
/** 見出しと1枚絵 */
export const Picture = ({ id, st, big, title }: { id: StillId; st: State; big?: boolean | number; title?: string }) => (
  <div className="endhead">
    {title && <h2>{title}</h2>}
    <Px html={Art.still(id, st, big)} />
  </div>
);

/** 選んだあとのひとこと */
export const NoteLine = ({ note }: { note?: Note }) =>
  note && (
    <p className={note.ok ? 'got' : 'got miss'} role="status">
      {note.text}
    </p>
  );

export const Later = ({ children }: { children: string }) => (
  <Btn look="link" onClick={act.later}>
    {children}
  </Btn>
);
/** 節目の前に見せているときは、返事をするまで先へ進めない */
export const ReplyLater = ({ st }: { st: State }) => !st.wait && <Later>あとで返事する</Later>;
export const Done = ({ st }: { st: State }) => (
  <Btn look="go" onClick={act.next}>
    {st.wait ? '続きへ進む' : '部屋へ戻る'}
  </Btn>
);
