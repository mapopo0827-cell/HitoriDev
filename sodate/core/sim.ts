// 計算だけを置く。1か月 = 2時間。3年ごとに止まって、大事な選択を待つ。
import * as D from './data.ts';
import * as F from './life.ts';
import * as O from './odd.ts';
import { entries, keys } from './util.ts';
import type {
  ActId,
  CatId,
  Deltas,
  Doing,
  FurnId,
  Habits,
  Helpers,
  NatureId,
  PersonId,
  PlaceId,
  Report,
  SkillId,
  StatId,
  State,
  TitleId,
  Turn,
  TurnId,
  Who,
} from './types.ts';
const MONTH = 2 * 3600000,
  PLAN = 6,
  FIRST = 36,
  MID = 72,
  THIRD = 108,
  LAST = 144,
  TALK_MAX = 3,
  DUE = 8,
  PAY = 22,
  SAVE = 0.1; // SAVE: 月給のうち貯金に回る割合
const clamp = (x: number) => Math.max(0, Math.min(100, x));
function rnd(st: State) {
  // 結果を読み込み直しで変えられないよう、乱数の状態も残す
  st.seed = (st.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(st.seed ^ (st.seed >>> 15), 1 | st.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function fresh(who: Who, now: number, seed: number): State {
  // who: { name, hair, major, past }
  const st = {
    v: 1,
    t: now,
    seed: seed | 0,
    ...who,
    month: 0,
    prog: 0,
    plan: [],
    auto: null,
    stats: {},
    xp: {},
    stress: 10,
    boost: 0,
    exp: 0,
    same: 0,
    prev: '',
    count: { code: 0, book: 0, ask: 0, review: 0, project: 0, rest: 0 },
    aiTheme: 0,
    burn: 0,
    off: 0,
    talks: ['env'],
    heard: [],
    job: null,
    title: null,
    title2: null,
    turn: null,
    path: [],
    base: null,
    late: {},
    wait: null,
    salary: PAY,
    money: 0,
    furn: [],
    offer: null,
    rest: 3,
    bond: { miura: 0, haya: 0 },
    met: {},
    exps: [],
    far: {},
    meet: null,
    gap: 1,
    jobs: { ok: 0, ng: 0 },
    life: F.fresh(),
    odd: O.fresh(),
    log: [],
    snaps: [],
  } as unknown as State; // stats と性格は、このあと入れる
  for (const k of keys(D.STATS)) st.stats[k] = 4 + (D.MAJORS[who.major].start[k] || 0) + (D.PASTS[who.past].start[k] || 0);
  Object.assign(st.xp, D.PASTS[who.past].xp);
  st.nature = st.nature || 'serious';
  st.kind = st.nature;
  st.mind = { serious: 0, funny: 0, easy: 0, rival: 0, sweet: 0, [st.nature]: 5 };
  st.log.push({ m: 0, text: '入社した' });
  st.snaps.push({ m: 0, cats: cats(st) });
  wander(st);
  return st;
}
const cats = (st: State) =>
  Object.fromEntries(
    entries(D.CATS).map(([c, [, ks]]) => [c, (ks as readonly StatId[]).reduce((a, k) => a + st.stats[k], 0) / ks.length]),
  ) as Record<CatId, number>;
const mastered = (st: State, s: SkillId) => (st.xp[s] || 0) >= D.MASTER;
const open = (st: State, s: SkillId) => !D.SKILLS[s].by || mastered(st, D.SKILLS[s].by) || !!st.xp[s];
const now_ = (st: State): Doing => (st.off > 0 ? { a: 'off' } : st.plan[0] || st.auto!); // いま何をしているか
function wander(st: State) {
  // 予定がないと、自分で考えて動く（伸びは6割）
  const all = keys(D.SKILLS).filter((s) => open(st, s) && !mastered(st, s)),
    cs = [...new Set(all.map((s) => D.SKILLS[s].cat))];
  const c = cs[Math.floor(rnd(st) * cs.length)],
    ok = all.filter((s) => D.SKILLS[s].cat === c); // 分野を先に選ぶ（題材の数で偏らないように）
  const l = st.life.love;
  if (l && l.miss >= 3 && st.money >= F.PLACES.date.pay) {
    st.auto = { a: 'rest', go: 'date' };
    return;
  } // 予定がなければ、自分から恋人に会いに行く
  st.auto =
    st.stress > 50 ? { a: 'rest' } : { a: rnd(st) < 0.5 ? 'code' : 'book', s: ok.length ? ok[Math.floor(rnd(st) * ok.length)] : 'js' };
}
const mood = (st: State) => (st.stress < 50 ? 1 : st.stress < 80 ? 0.8 : 0.55); // ストレスによる伸び
const bored = (n: number) => Math.max(0.6, 1 - 0.12 * Math.max(0, n - 2)); // 同じ行動が3か月以上続くと伸びが鈍る
function best(st: State) {
  const c = cats(st);
  return keys(c).reduce((a, b) => (c[b] > c[a] ? b : a));
}
const way = (st: State): Partial<Turn> => (st.turn && D.TURNS[st.turn]) || {}; // いま進んでいる道
function rate(st: State, k: StatId) {
  // 専攻と25歳の選択による、能力ごとの伸びやすさ
  const m = D.MAJORS[st.major],
    cat = keys(D.CATS).find((c) => (D.CATS[c][1] as readonly StatId[]).includes(k))!;
  let r = m.up ? m.up[k] || 1 : 1.1;
  const t = way(st);
  return r * (t.all || 1) * ((t.cats && t.cats[cat]) || 1) * (t.special && cat === st.special ? t.special : 1);
}
function raise(st: State, k: StatId, x: number, rep?: Report) {
  const b = st.stats[k];
  st.stats[k] = clamp(b + x);
  if (rep) rep.up[k] = (rep.up[k] || 0) + st.stats[k] - b;
}
// 練習と読書は、出社（o: 1）か在宅かを選べる。出社は伸びやすいが疲れる
const OFFICE = { up: 1.15, stress: 5 },
  canGo = (a: string) => a === 'code' || a === 'book';
function gains(st: State, p: Doing, auto?: boolean) {
  // この予定で伸びる量（表示にも使う）
  const A = D.ACTS[p.a as ActId],
    out: Deltas = {},
    same = st.prev === p.a ? st.same + 1 : 1;
  const tool =
    (own(st, 'desk') ? 1.06 : 1) *
    (p.a === 'code'
      ? (own(st, 'monitor') ? 1.12 : 1) * (own(st, 'keyboard') ? 1.06 : 1)
      : p.a === 'book' && own(st, 'lamp')
        ? 1.1
        : (p.a === 'ask' || p.a === 'review') && own(st, 'board')
          ? 1.12
          : 1);
  const m =
    3.4 *
    (st.life.blue ? 0.5 : 1) *
    (p.o ? OFFICE.up : 1) *
    tool *
    mood(st) *
    bored(own(st, 'coffee') ? same - 2 : same) *
    (st.boost > 0 && p.a !== 'ask' ? 1.5 : 1) *
    (1 + Math.min(0.4, 0.04 * st.exp)) *
    (auto ? 0.6 : 1);
  const add = (k: StatId, w: number) => (out[k] = (out[k] || 0) + w * m * rate(st, k) * (1 - st.stats[k] / 125));
  for (const k of keys(A.add)) add(k, A.add[k]!);
  if (p.s) {
    const done = mastered(st, p.s) ? 0.6 : 1;
    for (const k of keys(D.SKILLS[p.s].s)) add(k, D.SKILLS[p.s].s[k]! * A.theme * done);
    if (!st.xp[p.s]) add('curio', 0.8);
    if (st.last === p.s) add('focus', 0.5);
  }
  return out;
}
const strain = (st: State, a: ActId, o?: number, go?: PlaceId | '') => {
  if (go) return F.PLACES[go].stress;
  const x = D.ACTS[a].stress + (o ? OFFICE.stress : 0);
  return x > 0 ? x * (way(st).stress || 1) * (own(st, 'chair') ? 0.88 : 1) : own(st, 'bed') ? x * 1.35 : x;
};
// 前の版の記録にも、あとから足した項目を入れる
function fix(st: State) {
  if (!st.life) st.life = F.fresh();
  if (!st.odd) st.odd = O.fresh();
  if (st.salary == null) Object.assign(st, { salary: PAY, offer: null, rest: 1, jobs: { ok: 0, ng: 0 } });
  if (!st.furn) Object.assign(st, { furn: [], money: cut1(st.month * st.salary * SAVE) });
  if (!st.path) {
    Object.assign(st, { title2: null, path: st.turn ? [st.turn] : [], base: null, late: {} });
    if (st.wait === 'end') st.wait = 'mid';
  }
  if (!st.met) {
    const c = st.count,
      away = st.path.some((k) => D.TURNS[k].leave),
      cap = (x: number) => Math.min(45, Math.round(x));
    Object.assign(st, {
      bond: { miura: cap(c.ask * 2 + c.review), haya: cap(c.project * 2 + st.month / 4) },
      met: {},
      exps: [],
      far: away ? { miura: 1, haya: 1 } : {},
      meet: null,
      gap: 1,
    });
  } // これまでの過ごし方から、仲の良さを決める
  for (const m of D.MEETS)
    if (m.leave != null && m.leave > st.month && m.id in st.met && !st.path.some((k) => D.TURNS[k].leave || D.TURNS[k].join))
      delete st.far[m.who]; // 前の版で早くいなくなった人を、席に戻す
  if (!st.mind) {
    const c = st.count,
      n = Object.values(c).reduce((a, b) => a + b, 0) || 1;
    st.mind = { serious: 0, funny: 0, easy: 0, rival: 0, sweet: 0 };
    for (const a of keys(c)) for (const k of keys(PULL[a])) st.mind[k] += ((PULL[a][k]! * c[a]) / n) * 10;
    st.nature = st.kind = keys(st.mind).reduce((a, b) => (st.mind[b] > st.mind[a] ? b : a));
  } // 性格も、これまでの過ごし方から
  return st;
} // 28歳で終わる版の記録は、続きを選べるところへ
const cut1 = (x: number) => Math.round(x * 10) / 10,
  own = (st: State, k: FurnId) => st.furn.includes(k);
function buy(st: State, k: FurnId) {
  const f = D.FURN[k];
  if (!f || own(st, k) || st.money < f.price) return false;
  st.money = cut1(st.money - f.price);
  st.furn.push(k);
  st.log.push({ m: st.month, text: f.name + 'を買った' });
  return true;
}
const report = (): Report => ({
  life: [],
  went: [],
  healed: 0,
  odd: [],
  meet: null,
  offer: null,
  missed: null,
  months: 0,
  up: {},
  skills: [],
  opened: [],
  did: [],
  burn: 0,
  stress: 0,
  auto: 0,
});

function finish(st: State, rep: Report) {
  // 1か月が終わった
  const p = { ...now_(st) };
  if (p.go) {
    if (p.go === 'gokon' && st.life.love) p.go = 'date';
    if ((p.go === 'date' && !st.life.love) || F.why(st, p.go) || st.money < F.PLACES[p.go].pay) {
      if (!F.why(st, p.go)) rep.went.push({ go: 'poor' });
      delete p.go;
    }
  }
  st.month++;
  st.prog = 0;
  rep.months++;
  st.money = cut1(st.money + st.salary * SAVE);
  st.stress = clamp(st.stress - (own(st, 'plant') ? 1 : 0) - (own(st, 'aqua') ? 2 : 0));
  if (p.a === 'off') {
    st.off--;
    st.stress = clamp(st.stress - 30);
    rep.did.push(p);
  } else {
    const A = D.ACTS[p.a],
      auto = !st.plan.length,
      g = gains(st, p, auto);
    for (const k of keys(g)) raise(st, k, g[k]!, rep);
    st.same = st.prev === p.a ? st.same + 1 : 1;
    st.prev = p.a;
    if (!p.go) st.count[p.a]++;
    st.stress = clamp(st.stress + strain(st, p.a, p.o, p.go));
    if (st.boost > 0) st.boost--;
    if (p.a === 'ask') st.boost = 2;
    if (p.a === 'project') st.exp++;
    if (p.s) {
      const had = mastered(st, p.s),
        before = keys(D.SKILLS).filter((s) => open(st, s));
      st.xp[p.s] = Math.min(
        D.MASTER,
        (st.xp[p.s] || 0) +
          A.xp * (auto ? 0.6 : 1) * (way(st).xp || 1) * (own(st, 'server') && ['infra', 'data'].includes(D.SKILLS[p.s].cat) ? 1.3 : 1),
      );
      st.last = p.s;
      if (p.s === 'python' || D.SKILLS[p.s].cat === 'ai') st.aiTheme++;
      if (!had && mastered(st, p.s)) {
        for (const k of keys(D.SKILLS[p.s].s)) raise(st, k, 2, rep);
        rep.skills.push(p.s);
        st.log.push({ m: st.month, text: D.SKILLS[p.s].name + 'を習得した' });
        for (const s of keys(D.SKILLS)) if (open(st, s) && !before.includes(s)) rep.opened.push(s);
      }
    }
    if (st.month > MID && st.month <= THIRD && p.s) {
      const c = D.SKILLS[p.s].cat;
      st.late[c] = (st.late[c] || 0) + 1;
    }
    rep.did.push({ ...p, auto });
    if (auto) rep.auto++;
    if (st.plan.length) st.plan.shift();
    if (st.stress >= 100) {
      st.off = 2;
      st.burn++;
      rep.burn++;
      st.log.push({ m: st.month, text: '無理がたたり、2か月休んだ' });
    }
  }
  if (p.go) F.outing(st, p.go, rep, H);
  F.month(st, p, rep, H);
  O.month(st, rep, rnd);
  sway(st, p, rep.did.at(-1)?.auto, rep);
  if (st.talks.length < TALK_MAX && rnd(st) < 0.42) talk(st, p);
  chance(st, rep);
  if (p.a !== 'off') social(st, p, rep);
  for (const m of D.MEETS)
    if (m.leave === st.month && m.id in st.met && near(st, m.who)) {
      st.far[m.who] = 1;
      st.log.push({
        m: st.month,
        text: D.PEOPLE[m.who].name + (m.who === 'miura' ? 'さんが、別の会社へ転職した' : 'さんが、会社を作るために辞めた'),
      });
    } // 誘いの話をした人は、約束の春に職場を離れる
  if (st.month % 12 === 0) st.snaps.push({ m: st.month, cats: cats(st) });
  if (!st.plan.length) wander(st);
  if (st.month === FIRST || st.month === MID || st.month === THIRD) st.wait = 'evolve';
  if (st.month === LAST) {
    st.wait = 'end';
    st.title2 = title(st, true);
    st.log.push({ m: st.month, text: 'いつからか「' + D.TITLES[st.title2].name + '」とも呼ばれている' });
  }
}
// ---- 性格 ----
const PULL: Record<ActId | 'off', Partial<Record<NatureId, number>>> = {
    code: { rival: 0.9 },
    book: { serious: 0.8 },
    ask: { sweet: 1.6 },
    review: { serious: 1 },
    project: { funny: 1.5 },
    rest: { easy: 1.2 },
    off: { easy: 0.8 },
  },
  KEEP = 0.9,
  BORN = 0.25,
  GAP = 1.5;
function sway(st: State, p: Doing, auto: boolean | undefined, rep: Report) {
  // 最近の過ごし方ほど強く効く。もとの性格にも少し戻る
  const m = st.mind,
    w = auto ? 0.5 : 1;
  for (const k of keys(m)) m[k] *= KEEP;
  m[st.nature] += BORN;
  const pull: Partial<Record<NatureId, number>> = p.go ? { funny: 0.6, [p.go === 'date' ? 'sweet' : 'easy']: 0.5 } : PULL[p.a];
  for (const k of keys(pull)) m[k] += pull[k]! * w;
  if (p.o) m.funny += 0.7;
  const top = keys(m).reduce((a, b) => (m[b] > m[a] ? b : a));
  if (top === st.kind || m[top] < m[st.kind] + GAP) return;
  st.kind = top;
  st.changed = 1;
  rep.kind = top;
  st.log.push({ m: st.month, text: '「' + D.NATURES[top].name + '」になってきた' });
}
// ---- 職場の人 ----
const near = (st: State, k: PersonId) => !st.far[k],
  tie = (st: State, k: PersonId, n: number) => {
    st.bond[k] = clamp(st.bond[k] + n);
  };
const bondOf = (st: State, k: PersonId) => D.BONDS.filter(([n]) => st.bond[k] >= n).pop()![1];
function social(st: State, p: Doing, rep: Report) {
  // 同じ会社にいる間は、過ごし方で仲良くなる。出来事は1つずつ。放っておいても消えず、時間も止まらない
  if (near(st, 'miura')) tie(st, 'miura', p.a === 'ask' ? 2 : p.a === 'review' ? 1.5 : p.o ? 0.5 : 0);
  if (near(st, 'haya')) tie(st, 'haya', p.a === 'project' ? 2 : p.o ? 1.5 : p.a === 'ask' || p.a === 'review' ? 0.5 : 0);
  if (st.meet || st.month >= LAST) return;
  if (st.gap > 0) st.gap--;
  const l = D.MEETS.filter(
    (m) =>
      !(m.id in st.met) &&
      st.month >= m.from &&
      st.month <= (m.to || LAST) &&
      (!m.near || near(st, m.who)) &&
      st.bond[m.who] >= (m.bond || 0) &&
      (!m.any || m.any.some((f) => st.exps.includes(f))),
  );
  const m = l.find((x) => x.must) || (st.gap <= 0 && l.sort((a, b) => a.from - b.from)[0]);
  if (m) {
    st.meet = m.id;
    rep.meet = m.id;
  }
}
const picks = (st: State) =>
  D.MEETS.find((m) => m.id === st.meet)!
    .pick.map((x, i) => ({ ...x, i }))
    .filter((x) => (!x.if || st.exps.includes(x.if)) && (!x.no || !st.exps.includes(x.no)));
function reply(st: State, i: number) {
  // 返事をする
  const m = D.MEETS.find((x) => x.id === st.meet);
  if (!m) return null;
  const x = picks(st).find((x) => x.i === i);
  if (!x) return null;
  const was = bondOf(st, m.who);
  for (const k of keys(x.d)) st.stats[k] = clamp(st.stats[k] + x.d![k]!);
  st.stress = Math.min(99, clamp(st.stress + (x.st || 0)));
  tie(st, m.who, x.b || 0);
  if (x.pay) st.salary = cut1(st.salary + x.pay);
  if (x.boost) st.boost = Math.max(st.boost, x.boost);
  if (m.leave != null && st.month >= m.leave) st.far[m.who] = 1;
  const alt = x.alt && keys(x.alt).find((f) => st.exps.includes(f));
  if (x.f && !st.exps.includes(x.f)) st.exps.push(x.f);
  if (m.id === 'pair') st.odd.pairAt = st.month + 1; // 次の日に、夢を見る
  st.met[m.id] = i;
  st.meet = null;
  st.gap = 3 + Math.floor(rnd(st) * 4);
  st.log.push({ m: st.month, text: D.PEOPLE[m.who].name + 'さんと「' + m.title + '」' });
  return { ...x, m, lead: alt ? x.alt![alt] : '', bond: bondOf(st, m.who), closer: bondOf(st, m.who) !== was && (x.b || 0) > 0 };
}
// ---- 依頼（チャンス）----
function chance(st: State, rep: Report) {
  if (st.offer) {
    if (st.month >= st.offer.due) {
      rep.missed = st.offer;
      st.offer = null;
      st.rest = 2;
    }
    return;
  }
  if (st.rest > 0) {
    st.rest--;
    return;
  }
  if (st.month >= LAST || rnd(st) >= 0.25 * (way(st).offer || 1)) return;
  // 必要な題材は、いま選べる中からランダム。1つは、少しでも触ったことがあるもの
  const pick = <T>(l: readonly T[]) => l[Math.floor(rnd(st) * l.length)],
    ok = keys(D.SKILLS).filter((s) => open(st, s)),
    known = ok.filter((s) => st.xp[s]);
  const need = [pick(known.length ? known : ok)],
    n = st.month >= 24 && rnd(st) < 0.4 ? 3 : 2;
  while (need.length < n) {
    const s = pick(ok);
    if (!need.includes(s)) need.push(s);
  }
  const cs = keys(D.CLIENTS).filter((c) => c !== st.client);
  st.client = pick(cs);
  st.offer = { client: st.client, need, due: st.month + DUE, up: n - 0.5 + need.filter((s) => D.SKILLS[s].by).length * 0.5 };
  st.offer.up = cut1(st.offer.up * (way(st).up || 1));
  rep.offer = st.offer;
}
const chanceRate = (st: State) => {
  const n = st.offer!.need;
  return n.every((s) => mastered(st, s)) ? 1 : 0.1 + (0.75 * n.reduce((a, s) => a + Math.min(1, (st.xp[s] || 0) / D.MASTER), 0)) / n.length;
};
function take(st: State) {
  // 依頼に挑む
  const o = st.offer;
  if (!o) return null;
  if (chanceRate(st) < 1) st.mind.rival += 1.5;
  const ok = rnd(st) < chanceRate(st),
    from = st.salary,
    name = D.CLIENTS[o.client].name;
  st.offer = null;
  st.rest = 2;
  st.jobs[ok ? 'ok' : 'ng']++;
  if (ok) st.salary = cut1(st.salary + o.up);
  else st.stress = Math.min(99, st.stress + 20);
  st.log.push({
    m: st.month,
    text: ok ? name + 'の依頼に成功し、月給が' + st.salary + '万円になった' : name + 'の依頼は、うまくいかなかった',
  });
  return { ok, from, to: st.salary, ...o };
}
function pass(st: State) {
  if (!st.offer) return false;
  st.offer = null;
  st.rest = 2;
  return true;
}
function talk(st: State, p: Doing) {
  // いまの行動や題材に合う独り言が出やすい。聞いたものは後回し
  const ok = D.TALKS.filter((t) => !st.talks.includes(t.id) && st.month >= t.min),
    fresh = ok.filter((t) => !st.heard.includes(t.id)),
    list = fresh.length ? fresh : ok;
  if (!list.length) return; // ひととおり聞いたら、もう一度
  const w: number[] = list.map((t) =>
    t.rare ? 0.35 : t.on ? (t.on.includes(p.a as ActId) || t.on.includes(p.s!) ? 4 : t.on.some((x) => st.xp[x as SkillId]) ? 0.6 : 0) : 1,
  );
  if (!w.some((x) => x)) return;
  let r = rnd(st) * w.reduce((a, b) => a + b, 0),
    i = 0;
  while (i < w.length - 1 && (r -= w[i]) > 0) i++;
  st.talks.push(list[i].id);
}
function listen(st: State) {
  // 吹き出しを押した
  const id = st.talks.shift();
  if (!id) return null;
  const t = D.TALKS.find((x) => x.id === id)!,
    d: Deltas = {};
  for (const k of keys(t.d)) {
    const b = st.stats[k];
    st.stats[k] = clamp(b + t.d[k]!);
    d[k] = t.d[k];
  }
  st.stress = Math.min(99, clamp(st.stress + t.st));
  if (!st.heard.includes(id)) st.heard.push(id);
  return { ...t, d };
}
function chat(st: State, k: string) {
  // 話しかけると少し楽になる。月に1回だけ
  if (k === 'praise' && st.praiseM !== st.month) {
    st.praiseM = st.month;
    st.mind.sweet += 0.5;
  }
  if (st.chatM !== st.month) st.mind.sweet += 0.4;
  if (st.chatM === st.month) return false;
  st.chatM = st.month;
  if (st.stress < 3) return false;
  st.stress = clamp(st.stress - 3);
  return true;
}
function advance(st: State, now: number) {
  // now まで進める。選択を待つ間は時間が止まる
  const rep = report(),
    s0 = st.stress,
    before = cats(st);
  let left = Math.max(0, now - st.t) / MONTH;
  st.t = Math.max(st.t, now);
  if (now < st.t - 60000) st.t = now;
  while (left > 1e-9 && !st.wait) {
    const need = 1 - st.prog;
    if (left < need - 1e-9) {
      st.prog += left;
      break;
    }
    left = Math.max(0, left - need);
    finish(st, rep);
  }
  rep.stress = st.stress - s0;
  rep.before = before;
  rep.after = cats(st);
  return rep;
}
// ---- 予定 ----
const canOut = (st: State, go: PlaceId) =>
  F.PLACES[go] ? F.why(st, go) || (st.money < F.costOf(st) + F.PLACES[go].pay ? 'お金が足りない' : '') : 'x'; // 行けない理由
function add(st: State, a: ActId, s?: SkillId | '', o?: number, go?: PlaceId | ''): boolean {
  if (st.plan.length >= PLAN || st.wait || !D.ACTS[a] || (a !== 'rest' && (!s || !open(st, s)))) return false;
  if (go && (a !== 'rest' || canOut(st, go))) return false;
  st.plan.push(a === 'rest' ? (go ? { a, go } : { a }) : o && canGo(a) ? { a, s: s as SkillId, o: 1 } : { a, s: s as SkillId });
  return true;
}
const locked = (st: State) => (st.off > 0 ? 0 : 1); // 進行中の予定の数
function move(st: State, i: number, to: number) {
  const a = locked(st),
    n = st.plan.length;
  if (i < a || i >= n || to < a || to >= n || i === to) return false;
  st.plan.splice(to, 0, st.plan.splice(i, 1)[0]);
  return true;
}
function cut(st: State, i: number) {
  if (i < locked(st) || i >= st.plan.length) return false;
  st.plan.splice(i, 1);
  return true;
} // 進行中のものは外せない
// ---- 進化と称号 ----
function scores(st: State) {
  const s = st.stats,
    c = cats(st);
  // 画面の3職: デザインが主なら designer、実装も高ければ front、設計力まで届くと deseng
  return {
    front: c.design * 0.75 + s.impl * 0.25,
    designer: c.design,
    deseng: Math.min(c.design, s.impl * 0.3 + s.arch * 0.7) * 1.17,
    back: ((s.arch + s.db) / 2) * 0.81 + s.impl * 0.19,
    infra: s.infra * 0.6 + s.trouble * 0.4,
    qa: s.quality * 0.5 + s.test * 0.5,
    ai: s.ai * 0.65 + s.data * 0.35,
    lead: Math.min(c.dev, s.comm * 0.6 + s.logic * 0.4) * (st.turn === 'lead' ? 1.2 : 1) * 0.71,
  };
}
// 2段階目の分かれ道。28歳からの3年で、どちらの分野を多く学んだか
const branches = (st: State) =>
  keys(D.JOBS)
    .filter((k) => D.JOBS[k].from === (st.base || st.job))
    .map((k) => ({ id: k, n: D.JOBS[k].by!.reduce((a, c) => a + (st.late[c] || 0), 0) }));
const rank = (st: State) => {
  const s = scores(st);
  return keys(s).sort((a, b) => s[b] - s[a]);
};
function evolve(st: State) {
  // 25歳と28歳は8つの職業から（28歳で変わることもある）。31歳は2段階目
  if (st.wait !== 'evolve') return null;
  const from = st.job,
    third = st.month === THIRD;
  if (third) {
    const [a, b] = branches(st);
    st.base = from;
    st.job = b.n > a.n ? b.id : a.id;
  } else st.job = rank(st)[0];
  const age = 22 + st.month / 12;
  st.log.push({ m: st.month, text: from === st.job ? D.JOBS[st.job].name + 'として一人前になった' : D.JOBS[st.job].name + 'になった' });
  st.wait = st.month === MID ? 'mid' : 'turn';
  if (st.wait === 'mid') {
    st.title = title(st);
    st.log.push({ m: st.month, text: '「' + D.TITLES[st.title].name + '」と呼ばれるようになった' });
  }
  return { from, to: st.job, age };
}
const turns = (st: State) =>
  keys(D.TURNS).filter((k) => {
    const { at, need } = D.TURNS[k];
    return at === st.month && (!need || st.exps.includes(need));
  });
function go(st: State) {
  if (st.wait !== 'mid') return false;
  st.wait = 'turn';
  return true;
} // 28歳のあとも続ける
function turn(st: State, id: TurnId, now: number) {
  if (st.wait !== 'turn' || !turns(st).includes(id)) return false;
  st.turn = id;
  st.path.push(id);
  if (D.TURNS[id].leave || D.TURNS[id].join) st.far = { miura: 1, haya: 1 };
  const join = D.TURNS[id].join;
  if (join) delete st.far[join];
  st.salary = cut1(st.salary + (D.TURNS[id].pay || 0));
  st.special = D.JOBS[st.job!].cat;
  st.wait = null;
  st.t = now;
  st.log.push({ m: st.month, text: D.TURNS[id].log });
  return true;
}
function habits(st: State): Habits {
  const n = Object.values(st.count).reduce((a, b) => a + b, 0) || 1,
    c = {
      s: st.stats,
      aiTheme: st.aiTheme / n,
      kinds: keys(st.xp).length,
      path: st.path,
      ok: st.jobs.ok,
      burn: st.burn,
      got: keys(st.xp).filter((s) => mastered(st, s)).length,
    } as Habits; // 残りは、このあと入れる
  const by: Partial<Record<CatId, number>> = {};
  let all = 0;
  for (const s of keys(st.xp)) {
    const k = D.SKILLS[s].cat;
    by[k] = (by[k] || 0) + st.xp[s]!;
    all += st.xp[s]!;
  }
  c.top = Math.max(0, ...Object.values(by)) / (all || 1);
  c.human = (by.human || 0) / (all || 1);
  for (const k of keys(st.count)) c[k] = st.count[k] / n;
  return c;
}
function title(st: State, late?: boolean) {
  const c = habits(st),
    v = Object.fromEntries(
      entries(D.TITLES)
        .filter(([, t]) => !!t.late === !!late)
        .map(([k, t]) => [k, t.rate(c)]),
    ) as Partial<Record<TitleId, number>>;
  return keys(v).reduce((a, b) => (v[b]! > v[a]! ? b : a));
}
const H: Helpers = { rnd, raise, cut1, near },
  lifeReply = (st: State, i: number) => F.reply(st, i, H);
const buyFeeder = (st: State) => O.buy(st, cut1);
export {
  buyFeeder,
  canOut,
  lifeReply,
  OFFICE,
  canGo,
  MONTH,
  PLAN,
  FIRST,
  MID,
  THIRD,
  LAST,
  branches,
  turns,
  go,
  near,
  bondOf,
  picks,
  reply,
  chat,
  fresh,
  cats,
  mastered,
  open,
  now_ as doing,
  gains,
  strain,
  mood,
  bored,
  advance,
  listen,
  add,
  cut,
  move,
  locked,
  fix,
  chanceRate,
  take,
  pass,
  buy,
  own,
  SAVE,
  scores,
  rank,
  evolve,
  turn,
  title,
  habits,
  best,
  report,
};
