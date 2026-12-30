// どの画面でも使う小さな部品
import type { ReactNode } from 'react';

/** 見出しと、右に添える数 */
export function Sec({ title, note }: { title: string; note?: ReactNode }) {
  return (
    <h2 className="sec">
      {title}
      {note != null && (
        <>
          {' '}
          <small>{note}</small>
        </>
      )}
    </h2>
  );
}

/** art.js の絵。<img> の文字列で返ってくるので、中身を取り出して使う */
export function Px({ html }: { html: string }) {
  const [, src] = /src="([^"]*)"/.exec(html) ?? [];
  const [, alt] = /alt="([^"]*)"/.exec(html) ?? [];
  const [, width] = /style="width:([^"]*)"/.exec(html) ?? [];
  return <img className="px" src={src} alt={alt ?? ''} style={width ? { width } : undefined} draggable={false} />;
}

/** 部屋。中の canvas は art.js が描き続けるので、React は触らない */
export const Room = ({ html }: { html: string }) => <div className="room" dangerouslySetInnerHTML={{ __html: html }} />;

/** まだ見つけていないもの */
export const Unknown = ({ children }: { children?: ReactNode }) => <li className="un">？？？{children}</li>;

/** 0から100の棒 */
export function Bar({ value }: { value: number }) {
  return (
    <span className="bar ">
      <i style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </span>
  );
}

interface BtnProps {
  look?: string;
  /** 選ぶボタンのとき、いま選ばれているか */
  pressed?: boolean;
  /** 読み上げ用の名前。見えている文字だけでは足りないとき */
  label?: string;
  onClick: () => void;
  children: ReactNode;
}
/** ボタン。押したときにすることを onClick で渡す */
export function Btn({ look = '', pressed, label, onClick, children }: BtnProps) {
  return (
    <button type="button" className={look} aria-pressed={pressed} aria-label={label} onClick={onClick}>
      {children}
    </button>
  );
}

/** 絵と、名前・説明・棒を並べた人物の欄 */
export function Who({ pic, name, sub, value, note }: { pic: string; name: string; sub: string; value?: number; note: string }) {
  return (
    <section className="card who">
      <Px html={pic} />
      <div>
        <b>{name}</b>
        <small>{sub}</small>
        {value != null && <Bar value={value} />}
        <small>{note}</small>
      </div>
    </section>
  );
}
