// 押したときにすること。計算は core、描くのは screens。
// どれも「計算 → 保存 → 描き直す → 必要なら画面を重ねるか、お知らせを出す」の順
import * as Chat from '../core/chat.ts';
import * as D from '../core/data.ts';
import * as Granny from '../core/granny.ts';
import * as Life from '../core/life.ts';
import * as Odd from '../core/odd.ts';
import * as S from '../core/sim.ts';
import * as Voices from '../core/voices.ts';
import type { TopicId } from '../core/chat.ts';
import type { ActId, CatId, DreamId, EndId, FurnId, JobId, Look, PlaceId, Report, SexId, SkillId, TurnId, Who } from '../core/types.ts';
import { Fragment, type ReactNode } from 'react';
import Art from '../art.js';
import { calls, lifeTitle, meetOf, planName, wentText, when } from '../screens/format.ts';
import { inJob, type ColorKey, type Part } from '../screens/looks.ts';
import { Chip, Gains, Stress } from '../screens/parts.tsx';
import type { Dream, Sheet } from '../screens/sheets/types.ts';
import * as store from './store.ts';
import { book, draw, erase, g, isOut, me, save, sheet, toast, whereNow, won, type Spot, type Tab } from './store.ts';

const $ = (css: string) => document.querySelector<HTMLElement>(css);
const seeTop = () => scrollTo({ top: 0, behavior: 'smooth' }); // 下の方で選んだとき、変わった姿を見せる

// ---- 重ねる画面と、お知らせ ----
let toastT = 0;
export function say(body: ReactNode) {
  toast.set({ on: true, body });
  clearTimeout(toastT);
  toastT = window.setTimeout(() => toast.set({ ...toast.value, on: false }), 3200);
}
let sheetId = 0;
function show(body: Sheet) {
  clearTimeout(toastT);
  toast.set({ ...toast.value, on: false });
  sheet.set({ id: ++sheetId, body });
  const over = $('#over');
  if (!over) return;
  over.scrollTop = 0;
  over.focus({ preventScroll: true });
}
const hide = () => sheet.set(null);

/** 画面を閉じて、次に待っていることへ進む */
export function next(): void {
  hide();
  draw();
  const st = me();
  if ((st.wait === 'evolve' || st.wait === 'end') && !st.kept) {
    // 節目の前に、残っている出来事を先に見せる
    if (st.meet) return show({ k: 'meet' });
    if (Life.first(st)) return openLife();
    if (Odd.first(st)) return openOdd();
  }
  if (st.wait === 'evolve') evolve();
  else if (st.wait === 'turn') show({ k: 'turn' });
  else if (st.wait) openEnd();
}
/** あとで返事する */
export function later() {
  hide();
  draw();
}

// ---- 時間 ----
/** 時間が進んだあと */
export function after(r: Report) {
  const st = me();
  if (g.place === 'out' && whereNow() !== 'out') g.place = 'home';
  save();
  draw();
  if (!r.months) return;
  if (r.months > 1 || r.burn) return show({ k: 'report', r });
  if (st.wait) return next();
  const news: ReactNode[] = [`${when(st.month)}になった`];
  if (r.went.length) news.push(wentText(r.went[0]));
  if (r.healed) news.push(<b>失恋から立ち直った</b>);
  if (r.odd.length) news.push(<b>{Odd.TITLES[r.odd[0]]}</b>);
  if (r.life.length) news.push(<b>{lifeTitle(st)}</b>);
  news.push(<Gains up={r.up} n={3} />);
  if (r.skills.length) news.push(<b>{D.SKILLS[r.skills[0]].name}を習得！</b>);
  if (r.opened.length)
    news.push(
      <>
        新しい題材：<b>{r.opened.map((s) => D.SKILLS[s].name).join('、')}</b>
      </>,
    );
  if (r.kind) news.push(<b>「{D.NATURES[r.kind].name}」になってきた</b>);
  if (r.meet) news.push(<b>{calls(st, meetOf(r.meet))}</b>);
  if (r.offer) news.push(<b>依頼が届いた！</b>);
  else if (r.missed) news.push('依頼の期限が過ぎた');
  say(<Lines of={news} />);
}
const Lines = ({ of }: { of: ReactNode[] }) =>
  of.map((line, i) => (
    <Fragment key={i}>
      {i > 0 && <br />}
      {line}
    </Fragment>
  ));

export function tick() {
  if (!g.st || g.dragging || sheet.value) return;
  const r = S.advance(g.st, Date.now());
  if (r.months) return after(r);
  if (g.tab === 'home' && whereNow() !== g.wasOut) {
    if (g.place === 'out' && whereNow() !== 'out') g.place = 'home';
    return draw();
  }
  store.clock.set(store.clock.value + 1);
}
/** お試し用。待たずに進める */
export function skip(months: number) {
  const st = me();
  S.advance(st, Date.now());
  const r = S.advance(st, st.t + months * S.MONTH);
  st.t = Date.now();
  after(r);
}

// ---- 節目 ----
function evolve() {
  const st = me();
  const before = inJob(st, st.job);
  const had = [...book.titles];
  const r = S.evolve(st);
  if (!r) return;
  const found = !book.jobs.includes(r.to);
  if (st.wait === 'mid') st.gift = !!st.title && !had.includes(st.title);
  save();
  show({ k: 'evolve', before, ...r, found });
}
export function turn(id: TurnId) {
  const st = me();
  S.turn(st, id, Date.now());
  const moved = Art.OFFICES[id];
  const out = isOut();
  save();
  hide();
  g.tab = 'home';
  if (moved) g.place = out ? 'work' : 'home';
  draw(true);
  say(
    <>
      {st.log[st.log.length - 1].text}
      {!!moved && (
        <>
          <br />
          {out ? '今日から、新しい職場です' : '「職場」も新しくなりました'}
        </>
      )}
    </>,
  );
  if (!st.life.goal) show({ k: 'goal' });
}
/** 卒業。図鑑に1回だけ残す */
function graduate() {
  const st = me();
  if (st.kept || !st.title || !st.job) return;
  st.kept = true;
  const end = st.wait === 'end' ? Life.ending(st).end : null;
  book.grads.push({ name: st.name, title: st.title, title2: st.title2, job: st.job, salary: st.salary, end });
  if (end && !book.ends.includes(end)) book.ends.push(end);
  save();
}
/** 28歳の節目と、34歳の結果 */
export function openEnd() {
  if (me().wait === 'end') graduate();
  show({ k: 'end' });
}
/** 28歳で終えるか、もう一度聞く */
export const leave = () => show({ k: 'leave' });
export function retire() {
  graduate();
  again();
}
export function goOn() {
  const st = me();
  if (st.kept) {
    const i = book.grads.map((x) => x.name).lastIndexOf(st.name);
    if (i >= 0) book.grads.splice(i, 1);
    st.kept = false;
  }
  S.go(st);
  save();
  next();
}
export function again() {
  hide();
  wipe();
}
export function toBook() {
  hide();
  g.tab = 'zukan';
  draw(true);
}
/** ごほうびの部屋に引っ越す */
export const live = (reward: string) => store.setRoom({ pat: reward });

// ---- 入社とやり直し ----
export function hire(who: Who) {
  g.st = S.fresh(who, Date.now(), Math.random() * 2 ** 31);
  g.tab = 'home';
  g.act = 'code';
  g.place = isOut() ? 'work' : 'home';
  save();
  draw(true);
}
export function wipe() {
  erase();
  draw(true);
}

// ---- 移動 ----
export function open(tab: Tab) {
  g.chat = null;
  const sample = g.tab === 'deco' && tab !== 'deco' && store.endTrial();
  g.tab = tab;
  draw(true);
  if (sample) say('見本を元に戻しました');
}
export function look(place: Spot) {
  g.chat = null;
  g.place = place;
  draw();
}

// ---- 話しかける ----
const toChat = () => $('#main .chatbar button')?.focus({ preventScroll: true });
export function talk() {
  const st = me();
  g.chat = { asked: [], now: Chat.picks(st), say: Chat.hello(st) };
  if (st.changed) {
    delete st.changed;
    save();
  }
  draw();
  toChat();
}
export function ask(id: TopicId) {
  const st = me();
  const { chat } = g;
  if (!chat) return;
  chat.say = Chat.answer(st, id, { doing: Art.now(), h: new Date().getHours() }, chat.say);
  chat.asked.push(id);
  chat.now = Chat.picks(st, chat.asked);
  draw();
  toChat();
  const eased = S.chat(st, id);
  save();
  if (eased) say(<Chip>話せてほっとした　ストレス −3</Chip>);
}
export function bye() {
  g.chat = null;
  draw();
  toChat();
}
/** 独り言を聞く */
export function listen() {
  const st = me();
  const t = S.listen(st);
  if (!t) return;
  book.said[t.id] = st.kind; // 図鑑には、最後に聞いた言い方で載る
  save();
  draw();
  say(
    <>
      <Gains up={t.d} />
      <Stress by={t.st} />
    </>,
  );
}
let grannyT = 0;
export function callGranny() {
  store.granny.set(Granny.say(me(), new Date().getHours(), g.heard));
  Art.wave();
  Art.paint();
  clearTimeout(grannyT);
  grannyT = window.setTimeout(() => store.granny.set(null), 6000);
}

// ---- 育成 ----
export function pickAct(act: ActId) {
  g.act = act;
  draw();
}
export function pickCat(cat: CatId) {
  g.cat = cat;
  draw();
}
export function pickWay(office: boolean) {
  g.office = office;
  draw();
}
/** 予定に入れる。題材は、休憩のときは '' */
export function plan(skill: SkillId | '') {
  const { act, office } = g;
  if (!S.add(me(), act, skill, office ? 1 : 0)) return;
  save();
  draw();
  const name = planName({ a: act, s: act === 'rest' || !skill ? undefined : skill });
  say(`${name}${office && S.canGo(act) ? 'を、出社して進める' : 'を'}予定に入れた`);
}
export function cut(i: number) {
  S.cut(me(), i);
  save();
  draw();
}
export function move(from: number, to: number) {
  if (!S.move(me(), from, to)) return false;
  save();
  draw();
  return true;
}
/** 育成を開いて、その題材を見せる */
export function learn(skill: SkillId) {
  g.tab = 'grow';
  g.cat = D.SKILLS[skill].cat;
  if (g.act === 'rest') g.act = 'code';
  draw(true);
  const e = $(`[data-skill="${skill}"]`);
  e?.scrollIntoView({ block: 'center' });
  e?.focus({ preventScroll: true });
}
let toGokon = false; // 出会う人を聞いたあと、合コンを予定に入れるか
export function goOut(place: PlaceId) {
  const st = me();
  if (place === 'gokon' && (!st.sex || !st.life.like)) {
    toGokon = true;
    return show({ k: st.sex ? 'like' : 'sex' });
  }
  if (!S.add(st, 'rest', '', 0, place)) return;
  save();
  draw();
  say(`${Life.PLACES[place].name}を予定に入れた`);
}
/** 合コンで出会う人を変える */
export function askSex() {
  toGokon = false;
  show({ k: 'sex' });
}
export function setSex(sex: SexId | 'x') {
  me().sex = sex;
  save();
  show({ k: 'like' });
}
export function setLike(like: keyof typeof Life.LIKES) {
  me().life.like = like;
  save();
  hide();
  if (toGokon) return goOut('gokon');
  draw();
  say('次の合コンから変わります');
}

// ---- 依頼 ----
export function take() {
  const r = S.take(me());
  if (!r) return;
  save();
  draw();
  show({ k: 'job', r });
}
export function pass() {
  S.pass(me());
  save();
  draw();
  say('依頼を見送った');
}

// ---- 職場の人との出来事 ----
export function openMeet() {
  if (me().meet) show({ k: 'meet' });
}
export function reply(i: number) {
  const st = me();
  const r = S.reply(st, i);
  if (!r) return;
  const aside = Voices.aside(st, r.m);
  save();
  draw();
  show({ k: 'reply', r: { ...r, aside } });
}

// ---- 仕事以外の暮らし ----
export function openLife(): void {
  if (Life.view(me())) show({ k: 'life' });
  else next();
}
/** 合コンのあと、だれに連絡するか。-1 はだれにもしない */
export function date(i: number) {
  const r = Life.start(me(), i);
  if (!r) return;
  save();
  draw();
  if (r.love) return show({ k: 'love', r });
  hide();
  if (me().wait) next();
}
export function answer(i: number) {
  const st = me();
  const r = S.lifeReply(st, i);
  if (!r) return;
  const words = Voices.life(r.id, r.love, i, st.kind, r.t);
  save();
  draw();
  show({ k: 'answer', r: { ...r, say: words } });
}
export const openGoal = () => show({ k: 'goal' });
export function setGoal(goal: EndId) {
  me().life.goal = goal;
  save();
  hide();
  draw();
  say(
    <>
      34歳の春の夢：<b>{Life.ENDS[goal].name}</b>
    </>,
  );
}

// ---- 変な夢 ----
export function openOdd(): void {
  const id = Odd.first(me());
  if (!id) return next();
  show({ k: id === 'glitch' ? 'fix' : id });
}
function woke(id: DreamId, r: Dream) {
  if (!book.dreams.includes(id)) book.dreams.push(id);
  save();
  draw();
  show({ k: 'woke', r });
}
function retry(k: 'fix' | 'many' | 'monday', text: string | null | undefined, ok = true) {
  save();
  draw();
  show({ k, note: text ? { text, ok } : undefined });
}
export function guess(i: number) {
  const r = Odd.answer(me(), i);
  if (r) woke('giant', r);
}
export function repair(i: number) {
  const r = Odd.repair(me(), i);
  if (r?.done) woke('glitch', r);
  else if (r) retry('fix', r.say, r.ok);
}
export function findReal(i: number) {
  const r = Odd.pickReal(me(), i);
  if (r?.done) woke('many', r);
  else if (r) retry('many', r.say, r.ok);
}
export function spend(i: number) {
  const r = Odd.spend(me(), i);
  if (r?.done) woke('monday', r);
  else if (r) retry('monday', r.say);
}
export const hit = () => show({ k: 'hit' });
export function wake() {
  const r = Odd.hit(me());
  if (r) woke('pair', r);
}

// ---- 家具 ----
export function buy(id: FurnId) {
  if (!S.buy(me(), id)) return;
  save();
  Art.arrive(id);
  draw();
  seeTop();
  say(
    <>
      <b>{D.FURN[id].name}</b>が部屋に届いた
      <br />
      {D.FURN[id].note}
    </>,
  );
}
export const openFeed = () => show({ k: 'feed' });
export function buyFeeder() {
  if (!S.buyFeeder(me())) return;
  save();
  Art.arrive('feeder');
  draw();
  openFeed();
}
export function feed(n: number) {
  const words = Odd.feed(me(), n);
  if (!words) return;
  save();
  hide();
  draw();
  say(words);
  if (me().wait) next();
}

// ---- もようがえ ----
function setLook(change: Look) {
  const st = me();
  st.look = { ...st.look, ...change };
  save();
}
/** 色を変える。画面は描き直さない（色を選んでいる途中） */
function mix(k: ColorKey, color: string) {
  if (k === 'bg') store.setTint(color);
  else if (k === 'wall' || k === 'rug') store.setRoom({ [k]: color });
  else setLook({ [k === 'hair' ? 'color' : k === 'wear' ? 'top' : k]: color });
}
export const deco = {
  back: () => open('home'),
  mix,
  color(k: ColorKey, color: string) {
    mix(k, color);
    draw();
  },
  part(k: Part) {
    g.part = k;
    draw();
  },
  pat(k: string) {
    const prize = k in D.REWARDS;
    if (prize && !won(k)) store.tryOut(k);
    else store.setRoom({ pat: k });
    draw();
    if (prize) seeTop();
  },
  floor(k: string) {
    store.setRoom({ floor: k });
    draw();
  },
  eye(i: number) {
    setLook({ eye: i });
    draw();
  },
  glass(k: string) {
    setLook({ glass: k });
    draw();
  },
  style(k: number) {
    setLook({ style: k });
    draw();
  },
  /** '' は職業の服。数は普段着、ほかは進化先かごほうびの服 */
  wear(k: string | number) {
    const job = k in D.JOBS;
    const prize = k in D.REWARDS;
    if (job && !book.jobs.includes(k as JobId)) return say('まだ見つけていない進化先の服です');
    if (prize && !won(String(k))) store.tryOut(String(k));
    else {
      store.trial.wear = null;
      setLook({ wear: k === '' ? null : k });
    }
    draw();
    if (job || prize) seeTop();
  },
};
