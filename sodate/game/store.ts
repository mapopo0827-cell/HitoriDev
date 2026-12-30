// いま育てている人、図鑑、部屋と、画面の状態。保存と読み込みもここ。
// st は sim.ts が中身を直接書き換えるので、変えたあとは draw() を呼ぶ
import * as D from '../core/data.ts';
import * as S from '../core/sim.ts';
import { keys } from '../core/util.ts';
import type { ActId, Book, CatId, PlaceId, State } from '../core/types.ts';
import type { TopicId } from '../core/chat.ts';
import Art from '../art.ts';
import { TINTS, type Part, type RoomLook, type Trial } from '../screens/looks.ts';
import type { Sheet } from '../screens/sheets/types.ts';
import { cell } from './cell.ts';
import type { ReactNode } from 'react';

const KEY = 'shinjin.v1';
const BOOK = 'shinjin.book.v1';
const TINT = 'shinjin.bg.v1';
const ROOM = 'shinjin.room.v1';

function load(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}
function put(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* 保存できない環境でも遊べる */
  }
}

export type Tab = 'home' | 'grow' | 'status' | 'zukan' | 'shop' | 'deco';
export type Spot = 'home' | 'work' | 'out';
/** 立ち話の最中。now は次に聞けること、say は本人の返事 */
export interface Talking {
  asked: TopicId[];
  now: TopicId[];
  say: string;
}

export const g = {
  st: null as State | null, // null の間は面接
  tab: 'home' as Tab,
  visit: 0, // 画面を開き直すたびに増やし、開いた欄や確認の途中を元に戻す
  // ホーム
  place: 'home' as Spot, // 見ている場所
  wasOut: 'home' as Spot, // 主人公がいる場所
  view: '', // 部屋の絵
  chat: null as Talking | null,
  heard: [] as string[], // 番台のおばあさんから聞いたこと
  // 育成
  act: 'code' as ActId,
  cat: 'dev' as CatId,
  office: false, // 出社して進めるか
  dragging: false, // 予定を動かしている間は、時間を進めない
  // もようがえ
  part: 'wall' as Part,
};

// ---- 図鑑。次の人にも引き継ぐ ----
export const book: Book = Object.assign(
  { said: {}, jobs: [], titles: [], talks: [], skills: [], meets: [], grads: [], ends: [], loves: [], dreams: [] },
  load(BOOK),
);
function add<T>(list: T[], v: T | null | undefined) {
  if (v && !list.includes(v)) list.push(v);
}
/** ごほうびを持っているか。称号は図鑑に残るので、一度もらえばずっと使える */
export const won = (reward: string) => book.titles.includes(D.REWARDS[reward].title);

export function save() {
  const { st } = g;
  if (!st) return;
  put(KEY, st);
  add(book.jobs, st.job);
  if (st.life.love) add(book.loves, st.life.love.k + st.life.love.s);
  add(book.titles, st.title);
  add(book.titles, st.title2);
  st.heard.forEach((t) => add(book.talks, t));
  keys(st.met).forEach((m) => add(book.meets, m));
  keys(st.xp)
    .filter((s) => S.mastered(st, s))
    .forEach((s) => add(book.skills, s));
  put(BOOK, book);
}
export function loadGame() {
  const st = load(KEY) as State | null;
  g.st = st?.v === 1 ? S.fix(st) : null;
}
export function erase() {
  g.st = null;
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* なし */
  }
}
/** 育てている人。面接の間は呼ばない */
export function me(): State {
  if (!g.st) throw new Error('まだ、だれも入社していない');
  return g.st;
}

// ---- 部屋。育てる人が変わっても残る ----
const isColor = (x: unknown): x is string => typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x);
const paintBg = () => document.documentElement.style.setProperty('--room', tint);
let tint = ((t) => (isColor(t) ? t : TINTS.ミント))(load(TINT));
export const getTint = () => tint;
export function setTint(color: string) {
  tint = color;
  put(TINT, color);
  paintBg();
}
export const room: RoomLook = { pat: 'plain', wall: '', floor: 'wood', rug: '#5aa9a2' };
{
  const r = (load(ROOM) ?? {}) as Partial<RoomLook>;
  if (r.pat != null && (r.pat in Art.WALLS || (r.pat in D.REWARDS && won(r.pat)))) room.pat = r.pat;
  if (r.floor != null && r.floor in Art.FLOORS) room.floor = r.floor;
  if (r.wall === '' || isColor(r.wall)) room.wall = r.wall;
  if (r.rug === '' || isColor(r.rug)) room.rug = r.rug;
}
/** まだ持っていないごほうびの見本。保存しない。「もようがえ」を出るまでは、床や髪を変えても続く */
export const trial: Trial = { room: null, wear: null };
const showRoom = () => Art.setRoom(trial.room ? { ...room, pat: trial.room } : room);
export function setRoom(change: Partial<RoomLook>) {
  if (change.pat) trial.room = null;
  Object.assign(room, change);
  put(ROOM, room);
  showRoom();
}
export function tryOut(reward: string) {
  trial[D.REWARDS[reward].kind] = reward;
  showRoom();
}
export function endTrial() {
  const on = !!(trial.room || trial.wear);
  trial.room = trial.wear = null;
  if (on) showRoom();
  return on;
}
paintBg();
showRoom();

// ---- 主人公の居場所 ----
// 質問・レビュー・案件の月は出社、休憩と休職は家、練習と読書は予定を入れるときに選ぶ（o）。夜22時から朝6時は、いつでも家にいる
export function lateNow() {
  const h = new Date().getHours();
  return h >= 22 || h < 6;
}
/** おでかけ先。出かけていなければ '' */
export const goNow = (): PlaceId | '' => (!lateNow() && S.doing(me()).go) || '';
export function isOut() {
  const st = me();
  const p = S.doing(st);
  return !lateNow() && !st.life.blue && (!!p.o || ['ask', 'review', 'project'].includes(p.a));
}
export const whereNow = (): Spot => (goNow() ? 'out' : isOut() ? 'work' : 'home');

function roomView(at: Spot) {
  const st = me();
  const { a } = S.doing(st);
  const gone = g.wasOut !== at;
  if (at === 'out') return Art.room(st, 'away', { place: 'out', go: goNow() });
  if (st.life.blue && at === 'home' && a !== 'off') return Art.room(st, 'blue', { place: at, gone });
  return Art.room(st, at === 'home' && (a === 'project' || a === 'ask') ? 'code' : a, { place: at, gone, late: lateNow() });
}

// ---- 描く ----
export const version = cell(0); // 下の画面
export const sheet = cell<{ id: number; body: Sheet } | null>(null); // 重ねて出す画面
export const toast = cell<{ on: boolean; body: ReactNode }>({ on: false, body: null }); // 短いお知らせ
export const clock = cell(0); // 1秒ごと。残り時間と棒だけを動かす
export const granny = cell<string | null>(null); // 番台のおばあさんのひとこと

/** 下の画面を描き直す。top は、画面を開き直して上から見せるとき */
export function draw(top = false) {
  if (top) g.visit++;
  if (g.tab !== 'deco') endTrial();
  const { st } = g;
  granny.value = null;
  if (st) {
    g.wasOut = whereNow();
    if (g.tab === 'home' && (g.wasOut !== g.place || st.wait)) g.chat = null; // 目の前にいなければ、話は終わる
    if (g.tab === 'home' || g.tab === 'shop' || g.tab === 'deco') g.view = roomView(g.tab === 'home' ? g.place : 'home');
  }
  version.set(version.value + 1);
  Art.paint();
  if (top) scrollTo(0, 0);
}
