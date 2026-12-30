// 計算とデータで使う型。題材や職業の名前（〇〇Id）は data.ts と life.ts の中身から決まるので、足すときにここは直さなくてよい
import type * as RAW from './data.ts';
import type { LOVERS_RAW, EVENTS_RAW, PLACES_RAW } from './life.ts';

type Keys<T> = Extract<keyof T, string>;
export type StatId = Keys<typeof RAW.STATS>;
export type CatId = Keys<typeof RAW.CATS>;
export type ActId = Keys<typeof RAW.ACTS_>;
export type SkillId = Keys<typeof RAW.SKILLS_>;
export type JobId = Keys<typeof RAW.JOBS_>;
export type MajorId = Keys<typeof RAW.MAJORS_>;
export type PastId = Keys<typeof RAW.PASTS_>;
export type TalkId = (typeof RAW.TALKS_)[number][0] | (typeof RAW.TALKS_LATE_)[number][0];
export type TitleId = Keys<typeof RAW.TITLES_>;
export type TurnId = Keys<typeof RAW.TURNS_>;
export type NatureId = Keys<typeof RAW.NATURES_>;
export type PersonId = Keys<typeof RAW.PEOPLE_>;
export type ClientId = Keys<typeof RAW.CLIENTS_>;
export type FurnId = Keys<typeof RAW.FURN_>;
export type MeetId = (typeof RAW.MEETS_)[number]['id'];
export type ExpId = Extract<(typeof RAW.MEETS_)[number]['pick'][number], { f: string }>['f']; // 出来事の選択で残る経験
export type LoverId = Keys<typeof LOVERS_RAW>;
export type EventId = Keys<typeof EVENTS_RAW>;
export type PlaceId = Keys<typeof PLACES_RAW>;
export type LifeEventId = EventId | 'love' | 'gokon';
export type EndId = 'pair' | 'crew' | 'cat' | 'work';
export type DreamId = 'giant' | 'pair' | 'glitch' | 'many' | 'monday';
export type BugId = 'pay' | 'text' | 'room';

export type Deltas = Partial<Record<StatId, number>>; // 能力ごとの変化
export type Five<T = string> = readonly [T, T, T, T, T]; // まじめ、お調子者、のんびり、負けずぎらい、甘えんぼう

// ---- 中身 ----
export interface Act {
  name: string;
  short: string;
  up: string;
  add: Deltas;
  theme: number;
  xp: number;
  stress: number;
}
export interface Skill {
  name: string;
  cat: CatId;
  s: Deltas;
  by?: SkillId;
}
export interface Job {
  name: string;
  cat: CatId;
  line: string;
  note: string;
  hint?: string;
  from?: JobId;
  by?: readonly [CatId, CatId];
}
export interface Major {
  old?: 1; // 前の版の専攻。面接では選べない
  name: string;
  eg: string; // ふくまれる学部の例
  note: string;
  up: Deltas | null;
  start: Deltas;
  say: string;
}
export interface Past {
  name: string;
  note: string;
  start: Deltas;
  xp: Partial<Record<SkillId, number>>;
  say: string;
}
export type TalkOn = SkillId | ActId;
export type TalkRow = readonly [
  id: TalkId,
  text: string,
  d: Deltas,
  st: number,
  on?: readonly TalkOn[] | null,
  rare?: number,
  min?: number,
];
export interface Talk {
  id: TalkId;
  text: string;
  d: Deltas;
  st: number;
  on: readonly TalkOn[] | null;
  rare: boolean;
  min: number;
}
export type Habits = Record<ActId, number> & {
  s: Record<StatId, number>;
  aiTheme: number;
  kinds: number;
  path: TurnId[];
  ok: number;
  burn: number;
  got: number;
  top: number;
  human: number;
};
export interface Title {
  name: string;
  note: string;
  late?: number;
  rate: (c: Habits) => number;
}
export interface Reward {
  kind: 'room' | 'wear';
  title: TitleId;
  name: string;
}
export interface Look {
  wear?: number | string | null; // 数字は服の形、文字は職業かごほうび、null は職業の服
  skin?: string;
  eye?: number;
  rim?: string;
  top?: string;
  color?: string;
  style?: number;
  glass?: string;
}
export interface Person {
  name: string;
  role: string;
  note: string;
  look: { job: string; hair: number; look?: Look };
  up: string;
  last: readonly string[];
}
export interface MeetPick {
  t: string;
  if?: ExpId;
  no?: ExpId;
  d?: Deltas;
  st?: number;
  b?: number;
  f?: ExpId;
  pay?: number;
  boost?: number;
  out: string;
  alt?: Partial<Record<ExpId, string>>;
}
export interface Meet {
  id: MeetId;
  who: PersonId;
  title: string;
  from: number;
  to?: number;
  near?: number;
  bond?: number;
  any?: readonly ExpId[];
  must?: number;
  leave?: number;
  text: readonly string[];
  alt?: Partial<Record<ExpId, string>>;
  pick: readonly MeetPick[];
}
export interface Client {
  name: string;
  say: string;
}
export interface Furn {
  name: string;
  price: number;
  note: string;
}
export interface Turn {
  at: number;
  name: string;
  note: string;
  log: string;
  leave?: number;
  join?: PersonId;
  need?: ExpId;
  pay?: number;
  cats?: Partial<Record<CatId, number>>;
  special?: number;
  all?: number;
  stress?: number;
  xp?: number;
  offer?: number;
  up?: number;
}
export interface Nature {
  name: string;
  ans: string;
  note: string;
  up: string;
  rest: readonly string[];
  say: string;
}

// ---- 暮らし ----
export type SexId = 'w' | 'm';
export interface Place {
  name: string;
  pay: number;
  stress: number;
  note: string;
}
export interface LifePick {
  t: string;
  near?: number;
  st?: number;
  d?: Deltas;
  pay?: number;
  up?: number;
  fr?: number;
  bond?: number;
  meet?: number;
  lived?: number;
  cat?: number;
  crew?: number;
  speech?: number;
  no?: number;
  sorry?: number;
  out: string;
}
export interface LoverEvent {
  title: string;
  text: readonly string[];
  pick: readonly LifePick[];
}
export interface LifeEvent extends LoverEvent {
  who: 'love' | 'nao' | 'cat' | 'haya';
  go?: PlaceId;
  n?: number;
  again?: number;
  scene?: number;
  more?: readonly string[];
}
export interface Partner {
  name: string;
  hair: number;
  look: Look;
}
export interface Lover {
  job: string;
  line: string;
  month: { st?: number; d?: Deltas };
  good: string;
  bad: string;
  w: Partner;
  m: Partner;
  date: readonly string[];
  ev: LoverEvent;
}
export interface Cand {
  k: LoverId;
  s: SexId;
}
export interface Love extends Cand {
  near: number;
  miss: number;
  at: number;
  sorry: number;
  n?: number;
  ev?: number;
  told?: number;
}
export interface LifeState {
  like: SexId | 'both' | null;
  cand: Cand[] | null;
  love: Love | null;
  ex: string[];
  blue: number;
  fr: number;
  crew: number;
  cat: number;
  n: Partial<Record<PlaceId, number>>;
  seen: Partial<Record<LifeEventId, number>>;
  wait: Partial<Record<LifeEventId, number>>;
  evs: LifeEventId[];
  goal: EndId | null;
  out: number;
  lived?: number;
  wed?: number;
  speech?: number;
}

// ---- 変な夢 ----
export interface OddState {
  own: number;
  feed: number;
  size: number;
  at: number;
  pairAt: number;
  evs: DreamId[];
  quiz: { id: string; o: number[] } | null;
  asked: string[];
  had: DreamId[];
  last?: number;
  step?: number;
  loop?: number;
  fixed?: string[];
}

// ---- 主人公の記録。このまま localStorage に残るので、項目の名前を変えると前の記録が読めなくなる ----
export interface Plan {
  a: ActId;
  s?: SkillId;
  o?: number;
  go?: PlaceId;
}
export type Doing = Omit<Plan, 'a'> & { a: ActId | 'off' };
export interface Offer {
  client: ClientId;
  need: SkillId[];
  due: number;
  up: number;
}
export interface Who {
  name: string;
  hair: number;
  look?: Look;
  major: MajorId;
  past: PastId;
  nature?: NatureId;
  sex?: SexId | 'x';
}
export interface State {
  v: number;
  t: number;
  seed: number;
  name: string;
  hair: number;
  look?: Look;
  major: MajorId;
  past: PastId;
  sex?: SexId | 'x';
  month: number;
  prog: number;
  plan: Plan[];
  auto: Plan | null;
  stats: Record<StatId, number>;
  xp: Partial<Record<SkillId, number>>;
  stress: number;
  boost: number;
  exp: number;
  same: number;
  prev: ActId | '';
  count: Record<ActId, number>;
  aiTheme: number;
  burn: number;
  off: number;
  talks: TalkId[];
  heard: TalkId[];
  job: JobId | null;
  title: TitleId | null;
  title2: TitleId | null;
  turn: TurnId | null;
  path: TurnId[];
  base: JobId | null;
  late: Partial<Record<CatId, number>>;
  wait: 'evolve' | 'turn' | 'mid' | 'end' | null;
  salary: number;
  money: number;
  furn: FurnId[];
  offer: Offer | null;
  rest: number;
  bond: Record<PersonId, number>;
  met: Partial<Record<MeetId, number>>;
  exps: ExpId[];
  far: Partial<Record<PersonId, number>>;
  meet: MeetId | null;
  gap: number;
  jobs: { ok: number; ng: number };
  life: LifeState;
  odd: OddState;
  log: { m: number; text: string }[];
  snaps: { m: number; cats: Record<CatId, number> }[];
  nature: NatureId;
  kind: NatureId;
  mind: Record<NatureId, number>;
  changed?: number;
  last?: SkillId;
  client?: ClientId;
  special?: CatId;
  chatM?: number;
  praiseM?: number;
  asides?: string[];
  /** 28歳の称号が初めてで、ごほうびがある */
  gift?: boolean;
  /** 卒業の記録を図鑑に残した */
  kept?: boolean;
}
export interface Report {
  // 時間を進めたあとの、不在レポートの中身
  life: LifeEventId[];
  went: { go: PlaceId | 'poor'; say?: string }[];
  healed: number;
  odd: DreamId[];
  meet: MeetId | null;
  offer: Offer | null;
  missed: Offer | null;
  months: number;
  up: Deltas;
  skills: SkillId[];
  opened: SkillId[];
  did: (Doing & { auto?: boolean })[];
  burn: number;
  stress: number;
  auto: number;
  kind?: NatureId;
  before?: Record<CatId, number>;
  after?: Record<CatId, number>;
}
export interface Helpers {
  // life.ts に渡す、sim.ts の計算
  rnd: (st: State) => number;
  raise: (st: State, k: StatId, x: number, rep?: Report) => void;
  cut1: (x: number) => number;
  near: (st: State, k: PersonId) => boolean;
}
export interface Book {
  // 図鑑。育てる人が変わっても残る
  said: Partial<Record<TalkId, NatureId>>;
  jobs: JobId[];
  titles: TitleId[];
  talks: TalkId[];
  skills: SkillId[];
  meets: MeetId[];
  ends: EndId[];
  loves: string[];
  dreams: DreamId[];
  grads: { name: string; title: TitleId; title2?: TitleId | null; job: JobId; salary?: number; end?: EndId | null }[];
}
