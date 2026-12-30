// どの画面でも使う小さな部品
import type { ReactNode } from 'react';
import * as D from '../core/data.ts';
import { entries } from '../core/util.ts';
import type { Deltas, SkillId } from '../core/types.ts';
import Art, { type IconId } from '../art.ts';
import { plus } from './format.ts';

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

/** art.ts の絵。<img> の文字列で返ってくるので、中身を取り出して使う */
export function Px({ html }: { html: string }) {
  const [, src] = /src="([^"]*)"/.exec(html) ?? [];
  const [, alt] = /alt="([^"]*)"/.exec(html) ?? [];
  const [, look] = /class="([^"]*)"/.exec(html) ?? []; // 1枚絵には、大きさの指定が付いている
  const [, width] = /style="width:([^"]*)"/.exec(html) ?? [];
  return <img className={look ?? 'px'} src={src} alt={alt ?? ''} style={width ? { width } : undefined} draggable={false} />;
}

/** 部屋の canvas。大きさも中身も art.ts が決めて、描き続ける */
export function Scene({ html }: { html: string }) {
  const [, scene] = /data-scene="([^"]*)"/.exec(html) ?? [];
  const [, label] = /aria-label="([^"]*)"/.exec(html) ?? [];
  return <canvas className="scene" data-scene={scene} role="img" aria-label={label} />;
}
export const Room = ({ html }: { html: string }) => (
  <div className="room">
    <Scene html={html} />
  </div>
);

/** 小さな記号 */
export function Icon({ id }: { id: IconId }) {
  const [, d] = / d="([^"]*)"/.exec(Art.icon(id)) ?? [];
  return (
    <svg className="ic" viewBox="0 0 10 9" shapeRendering="crispEdges" aria-hidden="true">
      <path fill="currentColor" d={d} />
    </svg>
  );
}

/** まだ見つけていないもの */
export const Unknown = ({ children }: { children?: ReactNode }) => <li className="un">？？？{children}</li>;

/** 0から100の棒 */
export function Bar({ value, look = '' }: { value: number; look?: string }) {
  return (
    <span className={`bar ${look}`}>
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
  disabled?: boolean;
  onClick: () => void;
  children?: ReactNode;
}
/** ボタン。押したときにすることを onClick で渡す */
export function Btn({ look = '', pressed, label, disabled, onClick, children }: BtnProps) {
  return (
    <button type="button" className={look} aria-pressed={pressed} aria-label={label} disabled={disabled} onClick={onClick}>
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

// ---- 増えたもの、減ったもの ----
export const Chip = ({ down, children }: { down?: boolean; children: ReactNode }) => (
  <span className={down ? 'chip down' : 'chip'}>{children}</span>
);

/** 能力の伸び。大きい順に n 個まで */
export function Gains({ up, n = 6 }: { up?: Deltas; n?: number }) {
  return entries(up ?? {})
    .filter(([, v]) => Math.abs(v) >= 0.05)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([k, v]) => <Chip key={k} down={v < 0}>{`${D.STATS[k]} ${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(1).replace('.0', '')}`}</Chip>);
}
export const Stress = ({ by }: { by?: number }) => !!by && <Chip down={by > 0}>{`ストレス ${plus(by)}`}</Chip>;

/** スキルの札。色は分野 */
export const Tag = ({ id }: { id: SkillId }) => <span style={{ borderColor: Art.CATC[D.SKILLS[id].cat] }}>{D.SKILLS[id].name}</span>;
