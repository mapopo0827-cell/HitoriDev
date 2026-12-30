// もようがえ。部屋と背景は次の人にも残り、顔・髪・服はその人のもの
import { createContext, useContext, useEffect, useReducer, useRef, useState, type ReactNode } from 'react';
import * as D from '../core/data.ts';
import { entries, keys } from '../core/util.ts';
import type { Book, JobId, Look, State } from '../core/types.ts';
import Art from '../art.ts';
import * as L from './looks.ts';
import type { ColorKey, Part, RoomLook, Trial } from './looks.ts';
import { Btn, Px, Room, Sec } from './parts.tsx';

interface Actions {
  back(): void;
  part(k: Part): void;
  pat(k: string): void;
  floor(k: string): void;
  eye(i: number): void;
  glass(k: string): void;
  style(k: number): void;
  /** '' は職業の服 */
  wear(k: string | number): void;
  /** 色を決める */
  color(k: ColorKey, color: string): void;
  /** 色を選んでいる途中。色は変えるが、画面は描き直さない */
  mix(k: ColorKey, color: string): void;
}
interface Props {
  st: State;
  book: Book;
  part: Part;
  room: RoomLook;
  tint: string;
  trial: Trial;
  roomHtml: string;
  /** ごほうびを持っているか */
  won: (reward: string) => boolean;
  on: Actions;
}

export function Deco(props: Props) {
  const { st, part, trial, roomHtml, on } = props;
  const sample = L.ofMe(part) ? trial.wear : trial.room;
  const Panel = PANELS[part];
  return (
    <>
      <header className="top">
        <h1>もようがえ</h1>
        <Btn look="plain" onClick={on.back}>
          部屋へ戻る
        </Btn>
      </header>
      <Preview view={() => (L.ofMe(part) ? <Me st={st} trial={trial} /> : <Room html={roomHtml} />)}>
        {sample && <Sample id={sample} />}
        <div className="parts">
          {entries(L.PARTS).map(([k, name]) => (
            <Btn key={k} pressed={part === k} onClick={() => on.part(k)}>
              {name}
            </Btn>
          ))}
        </div>
        <Panel {...props} />
      </Preview>
    </>
  );
}

// 色を選んでいる間は、上の見本だけを描き直す。下の一覧まで描き直すと、動かすたびに何十枚も絵を作ることになる
const Redraw = createContext(() => {});
function Preview({ view, children }: { view: () => ReactNode; children: ReactNode }) {
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  return (
    <Redraw value={redraw}>
      {view()}
      {children}
    </Redraw>
  );
}

function Me({ st, trial }: { st: State; trial: Trial }) {
  const look = trial.wear ? { look: { ...st.look, ...L.hairOf(st), wear: trial.wear } } : {};
  return (
    <div className="room dress">
      <Px html={Art.solo(L.meIn(st, st.job, look), 'いまの姿')} />
      <Px html={Art.solo(L.meIn(st, st.job, { ...look, back: true }), 'うしろ姿')} />
    </div>
  );
}

function Sample({ id }: { id: string }) {
  const r = D.REWARDS[id];
  const title = D.TITLES[r.title];
  return (
    <p className="trial">
      {`${r.kind === 'room' ? '部屋' : '服'}「${r.name}」は見本です。この画面を出ると元に戻ります。称号「${title.name}」（${title.note}）で手に入ります。`}
    </p>
  );
}

// ---- 選ぶところ ----
const PANELS: Record<Part, (p: Props) => ReactNode> = {
  wall: WallPanel,
  floor: FloorPanel,
  rug: RugPanel,
  bg: BgPanel,
  face: FacePanel,
  hair: HairPanel,
  wear: WearPanel,
};

function WallPanel({ room, trial, won, on }: Props) {
  const now = trial.room || room.pat;
  return (
    <>
      <Sec title="柄" />
      <Tiles>
        {entries(L.PATS).map(([k, name]) => (
          <Tile key={k} on={now === k} pic={<Px html={Art.paper(k, room.wall)} />} name={name} onClick={() => on.pat(k)} />
        ))}
      </Tiles>
      {now in Art.WALLS && (
        <>
          <Sec title="色" />
          <Swatches k="wall" list={L.WALL_C} now={room.wall} on={on} />
        </>
      )}
      <Gifts title="特別な部屋" kind="room" now={now} won={won} pic={Art.scene} onPick={on.pat} />
    </>
  );
}

function FloorPanel({ room, on }: Props) {
  return (
    <>
      <Sec title="床" />
      <Tiles>
        {entries(Art.FLOORS).map(([k, { name, floor }]) => {
          const pic = <i style={{ background: `linear-gradient(90deg,${floor[0]} 50%,${floor[1]} 50%)` }} />;
          return <Tile key={k} on={room.floor === k} pic={pic} name={name} onClick={() => on.floor(k)} />;
        })}
      </Tiles>
    </>
  );
}

function RugPanel({ room, on }: Props) {
  return (
    <>
      <Sec title="敷物の色" />
      <Swatches k="rug" list={L.RUG_C} now={room.rug} none="敷かない" on={on} />
    </>
  );
}

function BgPanel({ tint, on }: Props) {
  return (
    <>
      <Sec title="部屋のまわりの色" />
      <Swatches k="bg" list={L.TINTS} now={tint} on={on} />
    </>
  );
}

/** いま着ている服。null は職業の服 */
const wornBy = ({ st, trial }: Props) => trial.wear || (st.look?.wear ?? null);

function FacePanel(props: Props) {
  const { st, on } = props;
  const worn = wornBy(props);
  const suit = typeof worn === 'string' ? worn : worn === null ? st.job || 'none' : ''; // 顔まわりが決まっている服
  const glass = st.look?.glass ?? Art.glassOf(suit);
  const me = (look: Look) => <Px html={Art.solo(L.meIn(st, st.job, { look: { ...st.look, wear: worn, ...look } }))} />;
  return (
    <>
      {suit === 'ai' && <Lead>いまはAIエンジニアのゴーグルで、目もとが隠れています。「服」でほかの服を選ぶと見えます。</Lead>}
      <Sec title="目の形" />
      <Tiles look="face">
        {L.EYES.map((name, i) => (
          <Tile key={i} on={(st.look?.eye || 0) === i} pic={me({ eye: i, glass: '' })} name={name} onClick={() => on.eye(i)} />
        ))}
      </Tiles>
      <Sec title="眼鏡" />
      <Tiles look="four face">
        {entries(L.GLASSES).map(([k, name]) => (
          <Tile key={k} on={glass === k} pic={me({ glass: k })} name={name} onClick={() => on.glass(k)} />
        ))}
      </Tiles>
      {glass && (
        <>
          <Sec title="眼鏡の縁の色" />
          <Swatches k="rim" list={L.RIM_C} now={st.look?.rim || L.RIM_C.あお} on={on} />
        </>
      )}
      <Sec title="肌の色" />
      <Swatches k="skin" list={L.SKIN_C} now={st.look?.skin || L.SKIN_C.明るめ} on={on} />
    </>
  );
}

function HairPanel(props: Props) {
  const { st, on } = props;
  const { style, color } = L.hairOf(st);
  return (
    <>
      <Sec title="髪型" />
      <Tiles look="four">
        {L.STYLES.map(([k, name]) => {
          const pic = <Px html={Art.solo(L.meIn(st, st.job, { look: { ...st.look, style: k, color } }))} />;
          return <Tile key={k} on={style === k} pic={pic} name={name} onClick={() => on.style(k)} />;
        })}
      </Tiles>
      {Art.HATS.includes(wornBy(props) ?? (st.job || 'none')) && (
        <Lead>いまは帽子をかぶっています。「服」でほかの服を選ぶと、髪型がよく見えます。</Lead>
      )}
      <Sec title="髪の色" />
      <Swatches k="hair" list={L.HAIR_C} now={color} on={on} />
    </>
  );
}

const JOB_IDS = keys(D.JOBS);

function WearPanel(props: Props) {
  const { st, book, won, on } = props;
  const worn = wornBy(props);
  const top = st.look?.top || L.TOP_C.だいだい;
  const me = (look: Look) => Art.solo(L.meIn(st, st.job, { look: { ...st.look, ...L.hairOf(st), ...look } }));
  const uniforms = (ids: JobId[]) => (
    <Tiles look="four">
      {ids.map((k) => (
        <Uniform key={k} st={st} job={k} found={book.jobs.includes(k)} on={worn === k} onClick={() => on.wear(k)} />
      ))}
    </Tiles>
  );
  return (
    <>
      <Sec title="服" />
      <Tiles look="four">
        <Tile
          on={worn === null}
          pic={<Px html={Art.solo(L.inJob(st, st.job))} />}
          name={st.job ? '職業の服' : '新人の服'}
          onClick={() => on.wear('')}
        />
        {L.WEARS.map(([k, name]) => (
          <Tile key={k} on={worn === k} pic={<Px html={me({ wear: k, top })} />} name={name} onClick={() => on.wear(k)} />
        ))}
      </Tiles>
      {worn === null && (
        <Lead>{`${st.job ? '' : '25歳で進化すると、その職業の服に変わります。'}ほかの服を選ぶと、色も変えられます。`}</Lead>
      )}
      {typeof worn === 'number' && (
        <>
          <Sec title="服の色" />
          <Swatches k="wear" list={L.TOP_C} now={top} on={on} />
        </>
      )}
      <Gifts title="称号の服" kind="wear" now={worn} won={won} pic={(k) => me({ wear: k })} onPick={on.wear} />
      <Sec title="進化先の服" note={`${book.jobs.length} / ${JOB_IDS.length}`} />
      <p className="sub pad0">進化先を見つけると、その服をいつでも着られます。</p>
      {uniforms(JOB_IDS.filter((k) => !D.JOBS[k].from))}
      <Sec title="2段階目の服" />
      {uniforms(JOB_IDS.filter((k) => D.JOBS[k].from))}
    </>
  );
}

// ---- 部品 ----
const Lead = ({ children }: { children: ReactNode }) => <p className="sub pad0 lead">{children}</p>;
const Tiles = ({ look = '', children }: { look?: string; children: ReactNode }) => <div className={`tiles ${look}`}>{children}</div>;

function Tile({ on, pic, name, onClick }: { on: boolean; pic: ReactNode; name: string; onClick: () => void }) {
  return (
    <Btn look="tile" pressed={on} onClick={onClick}>
      {pic}
      <span>{name}</span>
    </Btn>
  );
}

/** 進化先の服。見つけるまでは影だけ */
function Uniform({ st, job, found, on, onClick }: { st: State; job: JobId; found: boolean; on: boolean; onClick: () => void }) {
  return (
    <Btn look={found ? 'tile' : 'tile un'} pressed={on} label={found ? undefined : 'まだ見つけていない進化先の服'} onClick={onClick}>
      <Px html={Art.solo(L.inJob(st, job))} />
      <span>{found ? <Soft text={D.JOBS[job].name.replace('エンジニア', '')} /> : '？？？'}</span>
    </Btn>
  );
}

interface GiftsProps {
  title: string;
  kind: 'room' | 'wear';
  now: string | number | null;
  won: Props['won'];
  pic: (reward: string) => string;
  onPick: (reward: string) => void;
}
/** 称号のごほうび。持っていなくても、押すと見本を見られる */
function Gifts({ title, kind, now, won, pic, onPick }: GiftsProps) {
  const ids = keys(D.REWARDS).filter((k) => D.REWARDS[k].kind === kind);
  return (
    <>
      <Sec title={title} note={`${ids.filter(won).length} / ${ids.length}`} />
      <Tiles>
        {ids.map((k) => (
          <Btn key={k} look={won(k) ? 'tile' : 'tile lock'} pressed={now === k} onClick={() => onPick(k)}>
            <Px html={pic(k)} />
            <span>
              <Soft text={D.REWARDS[k].name} />
            </span>
            {!won(k) && <small>{`称号「${D.TITLES[D.REWARDS[k].title].name}」で手に入る`}</small>}
          </Btn>
        ))}
      </Tiles>
    </>
  );
}

/** 長い名前を、区切りのよい所で折り返せるようにする */
function Soft({ text }: { text: string }) {
  const [, head, rest] = /^(.*?(?:の|宇宙|フロント|バック|テック|UI\/UX))(.+)$/.exec(text) ?? [];
  if (!head) return text;
  return (
    <>
      {head}
      <wbr />
      {rest}
    </>
  );
}

interface SwatchesProps {
  k: ColorKey;
  list: Record<string, string>;
  now: string;
  /** 「色なし」を選べるときの名前 */
  none?: string;
  on: Actions;
}
/** 色の一覧と、自由に選べる「ほかの色」 */
function Swatches({ k, list, now, none, on }: SwatchesProps) {
  const redraw = useContext(Redraw);
  const [mixing, setMixing] = useState<string | null>(null); // 「ほかの色」で選んでいる途中の色
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    // 選び終えたとき。React の onChange は動かすたびに呼ばれるので、ブラウザの change を直接聞く
    const el = input.current!;
    const done = () => {
      setMixing(null);
      on.color(k, el.value);
    };
    el.addEventListener('change', done);
    return () => el.removeEventListener('change', done);
  });
  const free = mixing !== null || (!!now && !Object.values(list).includes(now));
  return (
    <div className="tints">
      {entries(list).map(([name, c]) => (
        <Btn key={name} pressed={mixing === null && now === c} onClick={() => on.color(k, c)}>
          <i style={{ background: c || '#f6e6c6' }} />
          {name}
        </Btn>
      ))}
      {none && (
        <Btn pressed={mixing === null && !now} onClick={() => on.color(k, '')}>
          <i className="no" />
          {none}
        </Btn>
      )}
      <label className={free ? 'on' : ''}>
        <input
          ref={input}
          type="color"
          value={mixing ?? (now || '#f6e6c6')}
          onChange={(e) => {
            setMixing(e.target.value);
            on.mix(k, e.target.value);
            redraw();
          }}
        />
        <span>ほかの色</span>
      </label>
    </div>
  );
}
