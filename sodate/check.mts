// node sodate/check.mts  きまりのテストと、育て方ごとの進化先・称号の試算
import assert from 'node:assert';
import fs from 'node:fs';
import * as Chat from './core/chat.ts';
import * as D from './core/data.ts';
import * as Granny from './core/granny.ts';
import * as Life from './core/life.ts';
import * as Mutter from './core/mutter.ts';
import * as Odd from './core/odd.ts';
import * as Self from './core/self.ts';
import * as S from './core/sim.ts';
import type { ActId, JobId, MajorId, NatureId, PastId, PlaceId, SkillId, State, TurnId } from './core/types.ts';
import * as Voices from './core/voices.ts';

const M = S.MONTH;
/** 前の版の記録を作るために、項目を消す */
const drop = (a: object, ...ks: string[]) => ks.forEach((k) => delete (a as Record<string, unknown>)[k]);
/** キーの名前を型つきで取り出す */
const keys = <T extends object>(o: T | undefined) => Object.keys(o ?? {}) as (keyof T & string)[];
// 面接で選べる専攻
const MAJORS = keys(D.MAJORS).filter((m) => !D.MAJORS[m].old);
const who = (major: MajorId = 'info', past: PastId = 'game') => ({ name: 'A', hair: 0, major, past });
assert.equal(MAJORS.length, 8);
for (const m of MAJORS) {
  const { start, say, eg } = D.MAJORS[m];
  assert.equal(
    keys(start).reduce((a, k) => a + start[k]!, 0),
    8,
    m + ' は、最初の能力の合計がほかと同じ',
  );
  assert(say && eg, m);
}
{
  const a = S.fix(JSON.parse(JSON.stringify(S.fresh(who('arts'), 0, 1)))); // 前の版の「文系」の記録
  assert.equal(D.MAJORS[a.major].name, '文系');
  S.add(a, 'code', 'js');
  assert(S.gains(a, a.plan[0]).impl! > 0);
}
assert.equal(keys(D.SKILLS).length, 57);
assert.equal(D.TALKS.length, 44);
assert.equal(new Set(D.TALKS.map((t) => t.id)).size, 44);
const BASE = keys(D.JOBS).filter((k) => !D.JOBS[k].from);
for (const b of BASE) {
  const l = keys(D.JOBS).filter((k) => D.JOBS[k].from === b);
  assert.equal(l.length, 2, b);
  const [x, y] = l.map((k) => D.JOBS[k].by!);
  assert(x.length === 2 && y.length === 2 && x.concat(y).every((c) => D.CATS[c]) && !x.some((c) => y.includes(c)), b);
}
for (const s of Object.values(D.SKILLS)) {
  assert(!s.by || D.SKILLS[s.by]);
  for (const k of keys(s.s)) assert(D.STATS[k]);
}
for (const t of D.TALKS) {
  for (const k of keys(t.d)) assert(D.STATS[k], t.id);
  for (const o of t.on || []) assert(D.SKILLS[o as SkillId] || D.ACTS[o as ActId], o);
}
{
  const a = S.fresh(who(), 0, 1);
  for (let i = 0; i < 6; i++) assert(S.add(a, 'code', 'js'));
  assert(!S.add(a, 'code', 'js'), '7つ目は入らない');
  assert(!S.cut(a, 0));
  assert(S.cut(a, 5));
  assert(!S.add(a, 'code', 'react'), '先の題材は選べない');
  const b = JSON.parse(JSON.stringify(a));
  S.advance(a, 5 * M);
  for (let i = 1; i <= 50; i++) S.advance(b, (i * M) / 10);
  assert.equal(a.month, 5);
  assert.equal(b.month, 5);
  assert(Math.abs(a.stats.impl - b.stats.impl) < 1e-9, 'まとめて進めても、こまめでも同じ');
  assert(S.mastered(a, 'js'));
  assert(S.open(a, 'react'));
}
{
  const a = S.fresh(who(), 0, 1);
  S.advance(a, 500 * M);
  assert.equal(a.month, 36);
  assert.equal(a.wait, 'evolve');
  assert(S.evolve(a));
  assert.equal(a.wait, 'turn');
  S.advance(a, 600 * M);
  assert.equal(a.month, 36, '選ぶまで進まない');
  assert(S.turn(a, 'stay', 600 * M));
  S.advance(a, 700 * M);
  assert.equal(a.month, 72);
  S.evolve(a);
  assert.equal(a.wait, 'mid');
  assert(D.TITLES[a.title!] && !D.TITLES[a.title!].late);
  const j = a.job;
  S.advance(a, 750 * M);
  assert.equal(a.month, 72);
  assert(S.go(a));
  assert(!S.turn(a, 'stay', 750 * M), '25歳の道は選べない');
  const w = a.salary;
  assert(S.turn(a, 'big', 750 * M));
  assert.equal(a.salary, w + 6);
  const b = S.branches(a);
  assert(b.length === 2 && b.every((x) => x.n === 0));
  S.advance(a, 900 * M);
  assert.equal(a.month, 108);
  S.evolve(a);
  assert.equal(D.JOBS[a.job!].from, j);
  assert.equal(a.wait, 'turn');
  assert(S.turn(a, 'expert', 900 * M));
  S.advance(a, 999 * M);
  assert.equal(a.month, 144);
  assert.equal(a.wait, 'end');
  assert(D.TITLES[a.title2!].late);
  assert.equal(a.path.length, 3);
}
{
  const a = S.fresh(who(), 0, 3);
  S.advance(a, 99 * M);
  S.evolve(a);
  S.turn(a, 'stay', 99 * M);
  S.advance(a, 199 * M);
  S.evolve(a);
  for (const k of ['path', 'title2', 'base', 'late']) drop(a, k);
  a.wait = 'end';
  S.fix(a);
  assert.equal(a.wait, 'mid', '28歳で終わった記録も続けられる');
  S.go(a);
  S.turn(a, 'promote', 199 * M);
  a.job = 'infra';
  const [x, y] = S.branches(a),
    t = { sre: 'java', cloud: 'linux' } as const;
  for (const id of ['sre', 'cloud'] as const) {
    const c = JSON.parse(JSON.stringify(a));
    let now = 199 * M;
    while (c.month < 108) {
      S.add(c, c.stress > 45 ? 'rest' : 'code', t[id]);
      S.advance(c, (now += M));
    }
    S.evolve(c);
    assert.equal(c.job, id, '学んだ分野で分かれる');
  }
}
{
  const a = S.fresh(who(), 0, 1);
  for (let k = 0; k < 2; k++) for (let i = 0; i < 6; i++) S.add(a, 'project', 'js');
  S.advance(a, 6 * M);
  assert(a.burn === 1 && a.off > 0, '無理をすると休む');
}
{
  const a = S.fresh(who(), 0, 1),
    n = a.stats.infra;
  const t = S.listen(a)!;
  assert.equal(t.id, 'env');
  assert.equal(a.stats.infra, n + 2);
  assert(a.heard.includes('env'));
}
{
  const a = S.fresh(who(), 0, 1),
    b = S.gains(a, { a: 'code', s: 'js' }).impl!;
  a.boost = 2;
  assert(S.gains(a, { a: 'code', s: 'js' }).impl! > b);
  a.boost = 0;
  a.stress = 85;
  assert(S.gains(a, { a: 'code', s: 'js' }).impl! < b);
}
{
  const a = S.fresh(who(), 0, 1);
  for (const s of ['js', 'java', 'php', 'git'] as const) S.add(a, 'code', s);
  const o = () => a.plan.map((p) => p.s).join();
  assert(!S.move(a, 0, 2));
  assert(!S.move(a, 2, 0), '進行中の前には入らない');
  assert(S.move(a, 3, 1));
  assert.equal(o(), 'js,git,java,php');
  assert(S.move(a, 1, 3));
  assert.equal(o(), 'js,java,php,git');
}
{
  const a = S.fresh(who(), 0, 1);
  let t = 0;
  while (!a.offer) S.advance(a, (t += M));
  assert(a.offer.need.length >= 2 && a.offer.need.every((s) => S.open(a, s)));
  a.offer.need.forEach((s) => (a.xp[s] = 3));
  assert.equal(S.chanceRate(a), 1);
  const p = a.salary,
    r = S.take(a)!;
  assert(r.ok && a.salary > p && !a.offer);
  while (!a.offer) S.advance(a, (t += M));
  const q = a.salary,
    m = a.month;
  S.advance(a, (t += 7 * M));
  assert(a.offer);
  const e = S.advance(a, (t += M));
  assert(e.missed && !a.offer && a.salary === q, '期限を過ぎると消える');
}
{
  const a = S.fresh(who(), 0, 1);
  drop(a, 'salary');
  drop(a, 'offer');
  drop(a, 'rest');
  drop(a, 'jobs');
  S.fix(a);
  assert.equal(a.salary, 22);
  S.advance(a, 30 * M);
}
{
  const a = S.fresh(who(), 0, 1),
    w = { a: 'code', s: 'js' } as const,
    b = S.gains(a, w).impl!,
    z = S.strain(a, 'code'),
    r = S.strain(a, 'rest');
  assert(!S.buy(a, 'monitor'), 'お金が足りない');
  a.money = 99;
  assert(S.buy(a, 'monitor'));
  assert(!S.buy(a, 'monitor'), '2つは買えない');
  assert.equal(a.money, 85);
  assert(S.gains(a, w).impl! > b);
  S.buy(a, 'chair');
  S.buy(a, 'bed');
  assert(S.strain(a, 'code') < z && S.strain(a, 'rest') < r);
  const m = a.money;
  S.advance(a, M);
  assert.equal(a.money, Math.round((m + 2.2) * 10) / 10);
}
{
  const a = S.fresh(who(), 0, 1);
  drop(a, 'furn');
  drop(a, 'money');
  a.month = 10;
  S.fix(a);
  assert.equal(a.money, 22);
}
{
  const a = S.fresh(who(), 0, 1);
  S.add(a, 'code', 'js', 1);
  S.add(a, 'review', 'js', 1);
  S.add(a, 'code', 'js');
  assert(a.plan[0].o && !a.plan[1].o && !a.plan[2].o);
  assert(S.gains(a, a.plan[0]).impl! > S.gains(a, a.plan[2]).impl!);
  assert(S.strain(a, 'code', 1) > S.strain(a, 'code'));
  const z = a.stress;
  S.advance(a, M);
  assert(Math.abs(a.stress - z - S.strain(a, 'code', 1)) < 1e-9, '出社の疲れが入る');
}
assert.equal(new Set(D.MEETS.map((m) => m.id)).size, 20);
{
  const made = new Set(D.MEETS.flatMap((m) => m.pick.map((x) => x.f)).filter(Boolean));
  for (const m of D.MEETS) {
    assert(D.PEOPLE[m.who]);
    assert(!m.near || m.to, m.id);
    for (const f of [...(m.any || []), ...keys(m.alt || {})]) assert(made.has(f), f);
    assert(m.pick.filter((x) => !x.if && !x.no).length >= 1 && m.pick.length >= 2, m.id);
    for (const x of m.pick) {
      for (const k of keys(x.d)) assert(D.STATS[k], m.id);
      for (const f of [x.if, x.no, ...keys(x.alt || {})]) assert(!f || made.has(f), f);
    }
  }
  for (const t of Object.values(D.TURNS)) assert(!t.need || made.has(t.need));
}
{
  const a = S.fresh(who(), 0, 1);
  S.advance(a, 9 * M);
  assert(a.meet, '出来事が起きる');
  assert.equal(a.month, 9, '返事を待つ間も時間は進む');
  const id = a.meet;
  assert.equal(S.reply(a, 9), null);
  const r = S.reply(a, 0)!;
  assert(r.out && a.met[id] === 0 && !a.meet && a.exps.length === 1);
  assert.equal(S.reply(a, 0), null);
  a.exps.push('invM');
  a.wait = 'turn';
  a.month = 72;
  a.job = 'back';
  assert(S.turns(a).includes('withM'));
  S.turn(a, 'withM', 9 * M);
  assert(S.near(a, 'miura') && !S.near(a, 'haya'));
}
{
  const a = S.fresh(who(), 0, 1);
  a.path = ['move'];
  a.month = 40;
  for (const k of ['bond', 'met', 'exps', 'far', 'meet', 'gap']) drop(a, k);
  S.fix(a);
  assert(!S.near(a, 'haya'));
  S.advance(a, 60 * M);
}
{
  const src = fs.readFileSync(import.meta.dirname + '/art.ts', 'utf8'),
    body = src.slice(src.indexOf('const HABIT: '), src.indexOf('function habit('));
  for (const k of keys(D.JOBS)) assert(body.includes('\n  ' + k + '({'), k + ' の動きがある');
}
{
  const C = Chat;
  let n = 0,
    long = ''; // 立ち話。どんな様子でも、三択と返事に欠けがない
  for (const kind of keys(D.NATURES))
    for (const job of [null, ...keys(D.JOBS)])
      for (const month of job === 'front' ? [0, 14, 40, 120, 144] : [80])
        for (const stress of [5, 60, 90])
          for (const a of ['code', 'book', 'ask', 'review', 'project', 'rest', 'off'])
            for (const furn of [[], keys(D.FURN)])
              for (const h of [3, 8, 13, 20]) {
                const s = S.fresh(who(), 0, 1);
                Object.assign(s, { kind, job, month, stress, furn, plan: [{ a, s: a === 'rest' ? '' : 'js' }], off: a === 'off' ? 2 : 0 });
                if (month > 80) {
                  s.far = { miura: 1 };
                  s.bond.haya = 70;
                  s.offer = {} as State['offer'];
                }
                for (const k of keys(C.TOPICS))
                  for (const doing of k === 'now' ? [...keys(C.NOW), 'job', 'walk', a] : ['walk']) {
                    const o = { act: a, skill: a === 'rest' ? '' : 'JavaScript', doing, h },
                      l = C.fill(C.LINES[k](s, o), o);
                    assert(l && l.length, k);
                    for (const t of l) {
                      assert(typeof t === 'string' && t && !/undefined|null|NaN|[{}]/.test(t), k + ':' + t);
                      if (kind === 'serious') assert(/(です|ます|した|せん|さい|すか)(か|。|$)/.test(t), 'まじめは敬語で話す: ' + t);
                      if (t.length > long.length) long = t;
                      n++;
                    }
                  }
                let asked: Parameters<typeof C.picks>[1] = [];
                for (let i = 0; i < 6; i++) {
                  const p = C.picks(s, asked);
                  assert.equal(new Set(p).size, 3);
                  assert(p.every((x) => C.TOPICS[x]));
                  if (!i) assert.equal(p[0], 'how');
                  assert(C.answer(s, p[2], { doing: 'walk', h }, ''));
                  asked.push(p[2]);
                }
              }
  for (const k of keys(D.JOBS)) assert(C.JOB[k] && C.POLITE.JOB[k], k);
  for (const k of keys(D.NATURES)) {
    const v = C.VOICE[k];
    assert(
      v.hello.length &&
        v.change &&
        v.how.length === 4 &&
        v.tired.length === 3 &&
        v.dream.length === 4 &&
        v.food.length === 4 &&
        v.praise.length === 2,
      k,
    );
  }
  const s = S.fresh(who(), 0, 1);
  s.stress = 20;
  assert(S.chat(s, ''));
  assert.equal(s.stress, 17);
  assert(!S.chat(s, ''));
  console.log('立ち話', n, '通り。いちばん長い返事', long.length, '文字:', long);
}
console.log('きまり: OK');
{
  const a = S.fresh({ ...who(), nature: 'sweet' }, 0, 1);
  assert.equal(a.kind, 'sweet');
  const b = S.fresh({ ...who(), nature: 'rival' }, 0, 1);
  S.advance(a, 30 * M);
  S.advance(b, 30 * M);
  assert.deepEqual(a.stats, b.stats, '性格は伸びに影響しない');
  assert.equal(a.stress, b.stress);
  const c = S.fresh(who(), 0, 1);
  c.count.ask = 9;
  for (const k of ['mind', 'kind', 'nature']) drop(c, k);
  S.fix(c);
  assert.equal(c.kind, 'sweet', '前の記録は、過ごし方から性格を決める');
}
for (const [id, who_, at] of [
  ['invM', 'miura', 72],
  ['invH', 'haya', 108],
] as const) {
  const a = S.fresh(who(), 0, 1);
  a.month = at - 6;
  a.job = 'infra';
  a.path = ['stay'];
  a.meet = id;
  S.reply(a, 0);
  assert(S.near(a, who_), '誘いのあとも春まではいる');
  a.far[who_] = 1;
  S.fix(a);
  assert(S.near(a, who_), '前の版の記録は席に戻る');
  S.advance(a, 5 * M);
  assert(S.near(a, who_));
  S.advance(a, 6 * M);
  assert.equal(a.month, at);
  assert(!S.near(a, who_), '春に離れる');
  S.fix(a);
  assert(!S.near(a, who_));
  S.evolve(a);
  if (at === 72) S.go(a);
  assert(S.turn(a, at === 72 ? 'withM' : 'withH', 6 * M));
  assert(S.near(a, who_), 'ついていけば、また一緒');
  const b = S.fresh(who(), 0, 1);
  b.month = at;
  b.meet = id;
  S.reply(b, 1);
  assert(!S.near(b, who_), '春を過ぎて返事をしたら、もういない');
}
{
  const U = Mutter,
    all: string[] = [];
  assert.deepEqual(U.KINDS, keys(D.NATURES));
  assert.equal(keys(U.SAY).length, D.TALKS.length);
  for (const t of D.TALKS) {
    const l = U.SAY[t.id];
    assert(l && l.length === 5 && l.every((x) => x && x.length <= 26), t.id + ' ' + (l || []).filter((x) => x.length > 26));
    assert(/(です|ます|した|せん)(。|$)/.test(l[0]), 'まじめは敬語: ' + l[0]);
    all.push(...l);
    assert.equal(U.text(t, undefined), t.text);
  }
  assert.equal(new Set(all).size, all.length, '同じ文がない');
}
{
  const V = Voices,
    F = Life,
    want = { ...Object.fromEntries(Object.entries(F.LOVERS).map(([k, l]) => [k, l.ev])), ...F.EVENTS };
  let n = 0;
  assert.deepEqual(keys(V.LIFE).sort(), keys(want).sort());
  for (const k of keys(want)) {
    assert.equal(V.LIFE[k].length, want[k].pick.length, k);
    for (const s of V.LIFE[k]) {
      assert.equal(s.length, 5);
      assert.equal(new Set(s).size, 5);
      for (const t of s) {
        n++;
        assert(t.length <= 26, t);
      }
    }
  }
  assert.equal(V.life('love', { k: 'it', s: 'm' }, 1, 'easy', ''), V.LIFE.it[1][2]);
  console.log('暮らしの返事', n, '通り');
}
{
  const V = Voices,
    all: string[] = [];
  assert.deepEqual(V.KINDS, keys(D.NATURES));
  assert.equal(keys(V.SAY).length, D.MEETS.length);
  for (const m of D.MEETS) {
    const l = V.SAY[m.id];
    assert.equal(l.length, m.pick.length, m.id);
    l.forEach((x, i) => {
      assert.equal(x.length, 5, m.id);
      x.forEach((t) => {
        assert.equal(/「[^「」]*「/.test(t.replace(/『[^』]*』/g, '')), false, t);
        assert(t.length <= 34, t.length + t);
      });
      assert.equal(new Set(x).size, 5);
      if (/^「[^」]*」$/.test(x[0]))
        assert(
          /(です|ます|した|せん|さい|せんか|しょう)」$|(です|ます|ました|ません)。/.test(x[0]) || /(ですか|と)」$/.test(x[0]),
          'まじめは敬語: ' + x[0],
        );
      all.push(...x);
      assert.equal(
        V.say(m, i, undefined!), // 性格がない前の記録
        m.pick[i].t,
      );
    });
  }
  for (const i of [0, 1, 2, 3, 4]) {
    assert(V.SAY.sumi[0][i].includes('11回'));
    assert(V.SAY.sumi2[0][i].includes('3回'));
    assert(V.SAY.teach[0][i].includes('15分'));
    assert(V.SAY.why[2][i].includes('2時間'));
    assert(/何もしないで.*順番に教えて/.test(V.SAY.down[1][i]));
  }
  for (const w of keys(D.PEOPLE)) for (const k of keys(D.NATURES)) assert.equal(V.ASIDE[w]![k]!.length, 3);
  const a = S.fresh(who(), 0, 1),
    m = D.MEETS.find((x) => x.id === 'q15')!;
  assert(V.aside(a, m));
  assert.equal(V.aside(a, m), '', '同じ一言は1回だけ');
  a.kind = 'funny';
  assert(V.aside(a, m));
  assert.equal(
    V.aside(
      a,
      D.MEETS.find((x) => x.id === 'gone')!,
    ),
    '',
  );
  console.log('2人への返事', all.length, '通り');
}
{
  const F = Self;
  assert.deepEqual(F.KINDS, keys(D.NATURES));
  for (const w of Object.values(F.WORK)) {
    assert.equal(w[1].length, 5);
    assert(/(です|ます|した)$/.test(w[1][0].replace(/。.*$/, (m) => m.slice(1) || '')) || /(です|ます)$/.test(w[1][0]), w[1][0]);
  }
  for (const nature of keys(D.NATURES)) {
    const a = S.fresh({ ...who(), nature }, 0, 4);
    for (let i = 1; i < 36; i++) {
      const v = F.sheet(a);
      assert(
        !/undefined|[{}]/.test(JSON.stringify(Object.values(v).map((x) => x && x.say + ('name' in x ? x.name : '')))),
        JSON.stringify(v),
      );
      assert(v.mark.n >= 1 && v.mark.n <= 5);
      assert(!S.mastered(a, v.want!.id) && S.open(a, v.want!.id));
      S.advance(a, i * M);
    }
  }
  const b = S.fresh(who(), 0, 1);
  for (const s of keys(D.SKILLS)) b.xp[s] = 3;
  assert.equal(F.sheet(b).want, null, '全部習得したら、興味の欄は出ない');
  b.month = 9;
  b.stress = 90;
  assert.equal(F.sheet(b).work.id, 'hard');
  b.off = 2;
  assert.equal(F.sheet(b).work.id, 'off');
}
{
  const src = fs.readFileSync(import.meta.dirname + '/art.ts', 'utf8');
  for (const k of keys(D.TURNS))
    if (D.TURNS[k].leave || D.TURNS[k].join) assert(new RegExp('\\n  ' + k + ": \\{\\s*name: '").test(src), '移った先の職場がある: ' + k);
}
{
  const G = Granny,
    a = S.fresh(who(), 0, 1);
  assert.equal(new Set(G.LINES.map((l) => l.id)).size, G.LINES.length);
  G.LINES.forEach((l) => assert(l.t.length <= 34, l.t));
  a.month = 120;
  const seen: string[] = [],
    h: string[] = [];
  for (let i = 0; i < 40; i++) {
    const n = h.length,
      t = G.say(a, 13, h);
    assert(t);
    assert.notEqual(t, seen[i - 1], '同じ文は続かない');
    seen.push(t);
  }
  assert.equal(seen[0], G.LINES[0].t);
  assert(!seen.some((t) => /あんたたちのアプリ|第1号/.test(t)), 'アプリを作っていない人には言わない');
  a.exps = ['side'];
  a.met = { forty: 1 };
  const b: string[] = [],
    g: string[] = [];
  for (let i = 0; i < 40; i++) b.push(G.say(a, 20, g));
  assert(b.some((t) => /字を大きく/.test(t)));
  assert(!b.some((t) => /隣町|便利だよ/.test(t)));
}
{
  // 暮らし: 合コン → 交際 → 連絡 → 失恋、ねこ、仲間、34歳の春
  const F = Life;
  for (const e of [...Object.values(F.EVENTS), ...Object.values(F.LOVERS).map((l) => l.ev)]) {
    for (const t of e.text) assert(t.length <= 44, t);
    for (const x of e.pick) for (const k of keys(x.d)) assert(D.STATS[k]);
  }
  let a = S.fresh(who(), 0, 5),
    t = 0;
  const go = (n = 1) => S.advance(a, (t += n * M)),
    date = (n: number) => {
      for (let i = 0; i < n; i++) {
        a.money = 50;
        assert(S.add(a, 'rest', '', 0, 'date'));
        go();
        while (F.first(a)) S.lifeReply(a, 0);
      }
    };
  a.plan = [];
  assert(!S.add(a, 'rest', '', 0, 'gokon'), 'お金がないと行けない');
  assert(!S.add(a, 'rest', '', 0, 'date'), '恋人がいない');
  a.money = 9;
  a.life.like = 'both';
  assert(S.add(a, 'rest', '', 0, 'gokon'));
  const q = a.count.rest;
  go();
  assert.equal(a.count.rest, q);
  assert.equal(F.first(a), 'gokon');
  assert.equal(a.life.cand!.length, 3);
  assert.equal(new Set(a.life.cand!.map((c) => c.k)).size, 3);
  assert(F.start(a, 1)!.love);
  a.stress = 0;
  for (let i = 0; i < 5; i++) S.add(a, 'code', 'js');
  go(5);
  assert.equal(F.first(a), 'warn', '会わないと連絡が来る');
  a.stress = 0;
  for (let i = 0; i < 6; i++) S.add(a, 'code', 'js');
  go(6);
  assert(a.life.love && F.first(a) === 'warn', '返事をする前には別れない');
  assert(S.lifeReply(a, 1));
  a.stress = 0;
  for (let i = 0; i < 3; i++) S.add(a, 'code', 'js');
  go(3);
  assert.equal(F.first(a), 'bye');
  const b = S.gains(a, { a: 'code', s: 'java' }).impl!,
    r = S.lifeReply(a, 0)!;
  assert(!a.life.love && a.life.blue >= 1 && r.help);
  assert(S.gains(a, { a: 'code', s: 'java' }).impl! < b);
  assert(!S.add(a, 'rest', '', 0, 'gokon'));
  a.stress = 0;
  go(4);
  assert.equal(a.life.blue, 0);
  assert(a.log.some((l) => /立ち直った/.test(l.text)));
  a = S.fresh(who(), 0, 9);
  t = 0;
  a.money = 50;
  a.life.like = 'w';
  S.add(a, 'rest', '', 0, 'gokon');
  go();
  F.start(a, 0);
  date(26);
  assert(a.life.lived, 'デートを重ねると一緒に暮らせる');
  assert.equal(F.ending(a).end, 'pair');
  for (const id of ['warn', 'bye'] as const) {
    const b: State = JSON.parse(JSON.stringify(a)); // 一緒に暮らしていたら、会っていないとは言わない
    b.life.evs = [id];
    const all = (x: State) => [...F.view(x)!.text!, ...F.view(x)!.pick!.map((p) => p.t + p.out)].join();
    assert(!/会って|会お|駅前|呼び出/.test(all(b)) && /一緒に暮らしてる/.test(all(b)), all(b));
    b.life.lived = 0;
    assert(!/一緒に暮らしてる/.test(all(b)));
  }
  a.jobs.ok = 8;
  a.life.goal = 'work';
  assert.equal(F.ending(a).end, 'work');
  assert(F.ending(a).dream && F.ending(a).also.length === 1);
  a = S.fresh(who(), 0, 9);
  t = 0;
  for (let i = 0; i < 10; i++) {
    a.money = 50;
    S.add(a, 'rest', '', 0, 'live');
    go();
    while (F.first(a)) S.lifeReply(a, 0);
  }
  assert(a.life.crew);
  for (let i = 0; i < 8; i++) {
    S.add(a, 'rest', '', 0, 'walk');
    go();
    while (F.first(a)) S.lifeReply(a, 0);
  }
  assert(a.life.cat);
  assert.equal(F.ending(a).end, 'crew');
  a.life.goal = 'cat';
  assert.equal(F.ending(a).end, 'cat');
  for (const [sex, set] of [
    ['w', 'shobo,it,interior'],
    ['m', 'hoiku,it,biyou'],
  ] as const) {
    a = S.fresh({ ...who(), sex }, 0, 3);
    assert.equal(
      F.cands(a)
        .map((c) => c.k)
        .join(),
      set,
    );
    a.money = 9;
    a.life.like = 'm';
    const c = F.cands(a);
    S.add(a, 'rest', '', 0, 'gokon');
    S.advance(a, M);
    assert.deepEqual(a.life.cand, c, '見に行ったときの3人が、そのまま声をかけてくる');
    assert(c.every((x) => x.s === 'm'));
  }
  {
    const all = new Set(),
      g = new Set();
    for (let i = 0; i < 60; i++) {
      a = S.fresh({ ...who(), name: 'あ' + i, sex: 'x' as const }, 0, 3);
      a.life.like = 'both';
      const c = F.cands(a);
      assert.equal(new Set(c.map((x) => x.k)).size, 3);
      c.forEach((x) => (all.add(x.k), g.add(x.s)));
    }
    assert.equal(all.size, 5);
    assert.equal(g.size, 2);
  }
  a = S.fresh(who(), 0, 1);
  drop(a, 'life');
  S.fix(a);
  assert(a.life.evs);
  a.life.love = { k: 'it', s: 'm', near: 20, miss: 0, at: 0, sorry: 0 };
  a.money = 30;
  for (let i = 1; i <= 30; i++) S.advance(a, i * M);
  assert(a.life.love && !a.life.evs.includes('warn'), '放っておいても、自分から会いに行く');
}
{
  // 変な夢: ねこのごはん機とペアプロ
  const O = Odd;
  assert(O.QUIZ.every((q) => q.a.length === 3 && new Set(q.a).size === 3));
  const start = (seed: number) => {
    const a = S.fresh(who(), 0, seed);
    a.money = 50;
    a.odd.had = ['glitch', 'many', 'monday'];
    assert(!S.buyFeeder(a), 'ねこがいないと買えない');
    a.life.cat = 1;
    assert(S.buyFeeder(a));
    assert.equal(a.money, 46);
    assert.equal(O.first(a), 'feed');
    return a;
  };
  let a = start(1);
  O.feed(a, 1);
  S.advance(a, 6 * M);
  assert.equal(a.odd.size, 0);
  assert(!O.first(a), '適量なら何も起きない');
  a = start(2);
  O.feed(a, 2);
  for (let i = 1; i <= 3; i++) {
    S.advance(a, i * M);
    assert.equal(a.odd.size, i);
    assert.equal(O.first(a), i === 3 ? 'giant' : undefined);
  }
  S.advance(a, 9 * M);
  assert.deepEqual(a.odd.evs, ['giant'], '答えるまで1回だけ');
  assert.equal(O.feed(a, 1), '');
  const z = O.quiz(a)!,
    c = JSON.parse(JSON.stringify(a));
  assert(O.answer(a, z.a.indexOf(z.right))!.ok);
  const r = O.answer(c, (z.a.indexOf(z.right) + 1) % 3)!;
  assert(!r.ok && r.right === z.right);
  for (const x of [a, c]) {
    assert.equal(x.odd.size, 0);
    assert.equal(x.odd.feed, 1);
    assert(!O.first(x));
  }
  for (let i = 0; i < 9; i++) {
    O.feed(a, 2);
    S.advance(a, (12 + i * 3) * M + 1);
    if (a.wait) break;
    assert.equal(O.first(a), 'giant');
    O.answer(a, 0);
  }
  for (const pick of [0, 1]) {
    a = S.fresh(who(), 0, 3);
    a.odd.had = ['glitch', 'many', 'monday'];
    a.month = 10;
    a.meet = 'pair';
    S.reply(a, pick);
    assert(!O.first(a));
    S.advance(a, M);
    assert.equal(O.first(a), 'pair', '次の日に夢を見る');
    assert(O.hit(a));
    S.advance(a, 5 * M);
    assert(!O.first(a));
  }
  assert(O.BUGS.every((b) => b.a.length === 3 && !b.bad[b.ok] && b.bad.filter(Boolean).length === 2));
  assert(O.ROUNDS.every((b) => b.a.length === 3 && !b.bad[b.ok] && b.bad.filter(Boolean).length === 2));
  assert(O.MONDAYS.every((m, i) => m.a.filter((x) => !x[1]).length === (i ? 1 : 0)));
  let seen = 0,
    crowd = 0,
    mon = 0,
    both = 0;
  for (let seed = 0; seed < 200; seed++) {
    a = S.fresh(who(), 0, seed);
    let t = 0,
      m = 0,
      w = 0,
      d = 0,
      at = -9;
    while (a.month < 144 && t < 400) {
      S.advance(a, ++t * M);
      if (a.wait === 'evolve') {
        S.evolve(a);
        S.turn(a, 'stay', t * M);
      } else if (a.wait) break;
      if (O.first(a) === 'monday') {
        assert(a.month >= 14 && a.month - at >= 6);
        at = a.month;
        d++;
        const c = JSON.parse(JSON.stringify(a)),
          n = O.MONDAYS.length;
        for (let i = 1; i < n; i++) assert(!O.spend(a, 0)!.done);
        assert(O.spend(a, 0)!.last, '5回目に必ず終わる');
        O.spend(c, 0);
        const r = O.spend(c, 2)!;
        assert(r.done && !r.last);
        assert(!O.first(a) && !O.first(c));
      } else if (O.first(a) === 'many') {
        assert(a.month >= 14 && a.month - at >= 6);
        at = a.month;
        w++;
        for (const b of O.ROUNDS) {
          assert.equal(O.round(a), b);
          assert(!O.pickReal(a, (b.ok + 1) % 3)!.ok);
          assert(O.pickReal(a, b.ok)!.ok);
        }
        assert(!O.first(a));
      } else if (O.first(a) === 'glitch') {
        assert(a.month - at >= 6);
        at = a.month;
        assert(a.month >= 14);
        m++;
        const pay = a.salary,
          money = a.money;
        for (const b of O.BUGS) {
          assert(O.broken(a, b.id));
          assert(!O.repair(a, (b.ok + 1) % 3)!.ok);
          assert(O.broken(a, b.id));
          assert(O.repair(a, b.ok)!.ok);
          assert(!O.broken(a, b.id));
        }
        assert(!O.first(a));
        assert.equal(a.salary, pay);
        assert.equal(a.money, money);
      }
    }
    assert(m <= 1 && w <= 1 && d <= 1, '1人に1回だけ');
    seen += m;
    crowd += w;
    mon += d;
    both += m && w;
  }
  console.log('壊れる夢', seen, '三浦さんの夢', crowd, '月曜日の夢', mon, '両方', both, '/ 200');
  assert(seen > 100);
  a = S.fresh(who(), 0, 3);
  drop(a, 'odd');
  S.fix(a);
  assert(a.odd.evs);
}
{
  // 早川さんの結婚式: 招待状、3か月後に式、ご祝儀は1回だけ
  const F = Life;
  for (const i of [0, 1])
    for (const money of [50, 1]) {
      const a = S.fresh(who(), 0, 5);
      a.month = 75;
      a.money = money;
      a.salary = 0;
      a.path = ['stay', 'stay'];
      a.odd.had = ['glitch', 'many', 'monday', 'pair'];
      S.advance(a, M);
      assert.equal(F.first(a), 'wed1');
      S.lifeReply(a, i);
      S.advance(a, 3 * M);
      assert(!F.first(a));
      S.advance(a, 4 * M);
      assert.equal(F.first(a), i ? 'wed3' : 'wed2');
      const m0 = a.money,
        r = S.lifeReply(a, 0)!;
      assert.equal(r.gift, Math.min(money, 3));
      assert.equal(a.money, Math.max(0, m0 - 3));
      assert(r.help!.some((t) => t.includes('共同制作')));
      assert.equal(
        r.help!.some((t) => t.includes('おにぎり')),
        money < 3,
      );
      S.advance(a, 12 * M);
      assert(!a.life.evs.some((e) => e.startsWith('wed')));
      assert(F.ending(a).also.some((t) => t.includes('パン')));
    }
}
// 時間がかかるので分けて走らせられる: node sodate/check.mts want|free|title|major|job（省略すると全部、rules はきまりだけ）
const part = (s: string) => !process.argv[2] || process.argv[2] === s;

interface Way {
  major?: MajorId;
  past?: PastId;
  nature?: NatureId;
  long?: number; // 34歳まで
  turn?: TurnId; // 25歳で選ぶ道
  limit?: number; // 休み始めるストレス
  out?: string; // 出社のしかた
  meet?: number;
  shop?: (keyof typeof D.FURN)[] | null; // 買う順番
  job?: string; // 依頼の受け方
}
/** 育てた結果。試算のために控えた値つき */
interface Played extends State {
  at28: State['stats'];
  first: JobId | null;
  when?: number[];
  seen?: number;
  last_?: number;
}
// 遊び方: 題材の好みと行動の好みを決めて6年間育てる
function play(seed: number, themes: SkillId[], acts: ActId[], o: Way = {}): Played {
  const a = S.fresh(
    { ...who(o.major || MAJORS[seed % MAJORS.length], o.past || keys(D.PASTS)[seed % 4]), nature: o.nature },
    0,
    seed * 7919 + 1,
  ) as Played;
  let t = 0,
    x = seed + 1;
  const r = () => (x = (x * 16807) % 2147483647) / 2147483647;
  while (a.wait !== 'end') {
    if (a.wait === 'mid') {
      if (!o.long) break;
      a.at28 = { ...a.stats };
      S.go(a);
    }
    if (a.wait === 'evolve') {
      S.evolve(a);
      a.first = a.first || a.job;
      continue;
    }
    if (a.wait === 'turn') {
      const ts = S.turns(a);
      S.turn(a, (a.month === 36 && o.turn) || ts[(a.month === 36 ? seed : (r() * 3) | 0) % 3], t);
      continue;
    }
    let e = a.stress + a.plan.reduce((v, p) => v + S.strain(a, p.a, p.o), 0);
    while (a.plan.length < 6) {
      let ok = themes.filter((s) => S.open(a, s));
      const un = ok.filter((s) => !S.mastered(a, s));
      if (un.length) ok = un;
      const act = e > (o.limit || 45) ? 'rest' : acts[Math.floor(r() * acts.length)];
      const go = S.canGo(act) && (o.out === 'all' || (o.out === 'calm' && e < 20));
      e = Math.max(0, e + S.strain(a, act, +go));
      S.add(a, act, ok[Math.floor(r() * ok.length)] || 'js', +go);
    }
    while (a.talks.length) S.listen(a);
    if (a.meet && o.meet !== 0) {
      const l = S.picks(a);
      S.reply(a, l[(r() * l.length) | 0].i);
    }
    if (o.shop)
      for (const k of o.shop) {
        if (S.own(a, k)) continue;
        if (!S.buy(a, k)) break;
        (a.when = a.when || []).push(a.month);
      }
    if (a.offer) {
      a.seen = (a.seen || 0) + (a.last_ !== a.offer.due ? 1 : 0);
      a.last_ = a.offer.due;
      const miss = a.offer.need.filter((s) => !S.mastered(a, s));
      if (o.job === 'chase' && miss.length && a.offer.due - a.month > 3) {
        a.plan.length = Math.min(a.plan.length, 1);
        if (a.stress > 50) S.add(a, 'rest');
        for (const s of miss) for (let x = a.xp[s] || 0; x < 3; x += 1.5) S.add(a, 'project', s);
        S.add(a, 'rest');
      } else if (o.job) S.take(a);
    }
    t += (o.job === 'chase' ? 3 : 6) * M;
    S.advance(a, t);
  }
  return a;
}
const mix: ActId[] = ['code', 'code', 'book', 'book', 'ask', 'review', 'project'],
  T = keys(D.SKILLS),
  tally = (n: number, f: (i: number) => string | null) => {
    const o: Record<string, number> = {};
    for (let i = 0; i < n; i++) {
      const k = f(i)!;
      o[k] = (o[k] || 0) + 1;
    }
    return Object.entries(o)
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => k + Math.round((v / n) * 100))
      .join(' ');
  };
const want: Record<'front' | 'designer' | 'deseng' | 'back' | 'infra' | 'qa' | 'ai' | 'lead', SkillId[]> = {
  front: ['html', 'css', 'js', 'react'],
  designer: ['html', 'css', 'svg', 'figma', 'palette', 'type', 'motion', 'research', 'a11y'],
  deseng: ['html', 'css', 'figma', 'svg', 'java', 'api', 'java'],
  back: ['java', 'sql', 'api', 'pg', 'go', 'model'],
  infra: ['linux', 'docker', 'net', 'watch', 'aws', 'shell', 'backup', 'k8s', 'iac'],
  qa: ['unit', 'e2e', 'ts', 'js', 'refactor', 'ci', 'load', 'sec'],
  ai: ['python', 'ml', 'prompt', 'genai', 'rag', 'agent', 'vision', 'stat', 'sql'],
  lead: ['java', 'api', 'unit', 'doc', 'english', 'estimate', 'req', 'present', 'mentor'],
};
if (part('want')) console.log('ねらった進化になる割合（25歳 → 28歳）');
if (part('want'))
  for (const [j, th] of Object.entries(want) as [keyof typeof want, SkillId[]][]) {
    const ac =
        j === 'designer'
          ? (['book', 'book', 'ask', 'review', 'project', 'code'] as ActId[])
          : j === 'lead'
            ? (['ask', 'ask', 'book', 'project', 'code'] as ActId[])
            : mix,
      o: Way = j === 'lead' ? { turn: 'lead' } : {};
    const rs = Array.from({ length: 200 }, (_, i) => play(i, th, ac, o));
    const s = rs.map((r) => S.scores(r)[j]);
    console.log(
      ' ',
      j,
      '|',
      tally(200, (i) => rs[i].first),
      '→',
      tally(200, (i) => rs[i].job),
      '| 得点',
      Math.round(s.reduce((a, b) => a + b) / 200),
      '習得',
      (rs.reduce((a, r) => a + T.filter((k) => S.mastered(r, k)).length, 0) / 200).toFixed(1),
      '独り言',
      (rs.reduce((a, r) => a + r.heard.length, 0) / 200).toFixed(1),
    );
  }
if (part('free'))
  console.log(
    '何も決めずに遊ぶと:',
    tally(600, (i) => play(i, T, mix).job),
  );
if (part('free'))
  console.log(
    '予定を入れず放置だけ:',
    tally(300, (i) => {
      const a = S.fresh(who(MAJORS[i % MAJORS.length], keys(D.PASTS)[i % 3]), 0, i * 31 + 7);
      S.advance(a, 99 * M);
      S.evolve(a);
      S.turn(a, 'stay', 99 * M);
      S.advance(a, 199 * M);
      S.evolve(a);
      return a.job;
    }),
  );
const ways: Record<string, ActId[]> = {
  ふつう: mix,
  練習: ['code', 'code', 'code', 'book'],
  読書: ['book', 'book', 'book', 'code'],
  質問とレビュー: ['ask', 'review', 'review', 'code'],
  案件: ['project', 'project', 'code'],
};
if (part('title'))
  for (const [n, ac] of Object.entries(ways))
    console.log(
      '称号',
      n,
      '|',
      tally(300, (i) => D.TITLES[play(i, want[keys(want)[i % 8]], ac).title!].name),
    );
if (part('title'))
  console.log(
    '称号 休みがち |',
    tally(200, (i) => D.TITLES[play(i, want.front, mix, { limit: 12 }).title!].name),
    '\n称号 広く浅く |',
    tally(200, (i) => D.TITLES[play(i, T, mix).title!].name),
  );
if (part('title')) {
  const rs = Array.from({ length: 300 }, (_, i) => play(i, T, mix)),
    f = (g: (r: Played) => number) => (rs.reduce((a, r) => a + g(r), 0) / 300).toFixed(1);
  console.log(
    '広く遊んだとき: 習得',
    f((r) => T.filter((k) => S.mastered(r, k)).length),
    '独り言',
    f((r) => r.heard.length),
    '休職',
    f((r) => r.burn),
  );
}
if (part('title')) {
  const rs = Array.from({ length: 200 }, (_, i) => play(i, want.front, ['code'], { limit: 100 }));
  console.log(
    '休まず練習だけ: 休職',
    rs.reduce((a, r) => a + r.burn, 0) / 200,
    '得点',
    Math.round(rs.reduce((a, r) => a + S.scores(r).front, 0) / 200),
  );
}
if (part('major'))
  for (const m of MAJORS)
    console.log(
      '専攻',
      D.MAJORS[m].name,
      '| 広く遊ぶ',
      tally(300, (i) => play(i, T, mix, { major: m }).job),
      '| ねらって届いた数/50',
      keys(want)
        .map((w) => w + Array.from({ length: 50 }, (_, i) => +(play(i, want[w], mix, { major: m }).job === w)).reduce((a, b) => a + b))
        .join(' '),
      '| 能力の合計',
      Math.round(
        Array.from({ length: 100 }, (_, i) => Object.values(play(i, T, mix, { major: m }).stats).reduce((a, b) => a + b)).reduce(
          (a, b) => a + b,
        ) / 100,
      ),
      '| 画面をねらう 得点',
      Math.round(
        Array.from({ length: 100 }, (_, i) => S.scores(play(i, want.front, mix, { major: m })).front).reduce((a, b) => a + b) / 100,
      ),
    );
if (part('job'))
  for (const [n, j] of [
    ['来たらすぐ挑む', 'now'],
    ['足りない題材を学んでから挑む', 'chase'],
  ])
    for (const [w, th] of [
      ['しぼる', want.back],
      ['広く', T],
    ] as [string, SkillId[]][]) {
      const rs = Array.from({ length: 200 }, (_, i) => play(i, th, mix, { job: j })),
        f = (g: (r: Played) => number) => (rs.reduce((a, r) => a + g(r), 0) / 200).toFixed(1);
      console.log(
        '依頼',
        n,
        w,
        '| 成功',
        f((r) => r.jobs.ok),
        '失敗',
        f((r) => r.jobs.ng),
        '月給',
        f((r) => r.salary),
        '最高',
        Math.max(...rs.map((r) => r.salary)),
        '| 休職',
        f((r) => r.burn),
        '|',
        tally(200, (i) => rs[i].job),
      );
    }
if (part('long')) {
  const sum = (r: State['stats']) => Object.values(r).reduce((a, b) => a + b, 0) / 16,
    line = (n: string, rs: Played[]) => {
      const f = (g: (r: Played) => number) => (rs.reduce((a, r) => a + g(r), 0) / rs.length).toFixed(1);
      console.log(
        '34歳',
        n,
        '| 能力の平均 28歳',
        f((r) => sum(r.at28)),
        '→',
        f((r) => sum(r.stats)),
        '習得',
        f((r) => T.filter((k) => S.mastered(r, k)).length),
        '独り言',
        f((r) => r.heard.length),
        '月給',
        f((r) => r.salary),
        '依頼',
        f((r) => r.jobs.ok),
        '休職',
        f((r) => r.burn),
        '休憩',
        f((r) => r.count.rest / 1.44) + '%',
      );
      console.log(
        '   ',
        tally(rs.length, (i) => D.JOBS[rs[i].job!].name),
        '\n   ',
        tally(rs.length, (i) => D.TITLES[rs[i].title2!].name),
      );
    };
  line(
    '広く',
    Array.from({ length: 400 }, (_, i) => play(i, T, mix, { long: 1, job: 'now' })),
  );
  for (const [j, th] of Object.entries(want) as [keyof typeof want, SkillId[]][])
    line(
      j,
      Array.from({ length: 100 }, (_, i) => play(i, th, mix, { long: 1, job: 'now', turn: j === 'lead' ? 'lead' : undefined })),
    );
  line(
    '質問とレビュー',
    Array.from({ length: 100 }, (_, i) => play(i, T, ways.質問とレビュー, { long: 1 })),
  );
  line(
    '無理をする',
    Array.from({ length: 100 }, (_, i) => play(i, T, mix, { long: 1, limit: 95 })),
  );
  line(
    '休みがち',
    Array.from({ length: 100 }, (_, i) => play(i, T, mix, { long: 1, limit: 12 })),
  );
}
if (part('meet'))
  for (const [n, th, ac, o] of [
    ['広く', T, mix, {}],
    ['質問とレビュー', T, ways.質問とレビュー, {}],
    ['案件', T, ways.案件, {}],
    ['在宅の練習だけ', want.back, ['code', 'book'], {}],
    ['25歳で転職', T, mix, { turn: 'move' }],
    ['返事しない', T, mix, { meet: 0 }],
  ] as [string, SkillId[], ActId[], Way][]) {
    const rs = Array.from({ length: 200 }, (_, i) => play(i, th, ac, { long: 1, job: 'now', ...o })),
      f = (g: (r: Played) => number) => (rs.reduce((a, r) => a + g(r), 0) / 200).toFixed(1);
    console.log(
      n,
      '| 出来事',
      f((r) => keys(r.met).length),
      '三浦',
      f((r) => r.bond.miura),
      '早川',
      f((r) => r.bond.haya),
      '| 誘い 三浦',
      f((r) => +r.exps.includes('invM') * 100) + '% 早川',
      f((r) => +r.exps.includes('invH') * 100) + '% | 能力',
      f((r) => Object.values(r.stats).reduce((a, b) => a + b, 0) / 16),
      '月給',
      f((r) => r.salary),
      '休職',
      f((r) => r.burn),
    );
    if (n === '広く') console.log('   ', D.MEETS.map((m) => m.id + rs.filter((r) => m.id in r.met).length / 2).join(' '));
  }
if (part('out'))
  for (const [w, ac, th] of [
    ['いろいろ', mix, want.front],
    ['練習と読書だけ', ['code', 'book'], want.front],
    ['題材を広く', mix, T],
  ] as [string, ActId[], SkillId[]][])
    for (const [n, out] of [
      ['在宅だけ', ''],
      ['出社だけ', 'all'],
      ['余裕のある月だけ出社', 'calm'],
    ]) {
      const rs = Array.from({ length: 400 }, (_, i) => play(i, th, ac, { out })),
        f = (g: (r: Played) => number) => (rs.reduce((a, r) => a + g(r), 0) / 400).toFixed(1);
      console.log(
        '出社',
        w,
        n,
        '| 得点',
        f((r) => S.scores(r).front),
        '能力の合計',
        f((r) => Object.values(r.stats).reduce((a, b) => a + b)),
        '習得',
        f((r) => T.filter((k) => S.mastered(r, k)).length),
        '休憩',
        f((r) => r.count.rest),
        '休職',
        f((r) => r.burn),
      );
    }
if (part('furn'))
  for (const [n, shop] of [
    ['買わない', null],
    ['安い順', keys(D.FURN)],
    ['椅子とベッドから', ['chair', 'bed', 'aqua', 'plant', 'coffee', 'desk', 'monitor']],
  ] as [string, Way['shop']][])
    for (const j of ['now', 'chase']) {
      const rs = Array.from({ length: 200 }, (_, i) => play(i, want.front, mix, { job: j, shop })),
        f = (g: (r: Played) => number) => (rs.reduce((a, r) => a + g(r), 0) / 200).toFixed(1);
      console.log(
        '家具',
        n,
        j,
        '| 個数',
        f((r) => r.furn.length),
        '最初',
        f((r) => (r.when || [0])[0]),
        '残金',
        f((r) => r.money),
        '| 得点',
        f((r) => S.scores(r).front),
        '休憩',
        f((r) => r.count.rest),
        '休職',
        f((r) => r.burn),
        '習得',
        f((r) => T.filter((k) => S.mastered(r, k)).length),
      );
    }

if (part('nature'))
  for (const [n, ac, o] of [
    ['いろいろ', mix, {}],
    ['読書とレビュー', ['book', 'book', 'review'], {}],
    ['案件多め', ['project', 'project', 'code'], {}],
    ['練習多め', ['code', 'code', 'code', 'book'], {}],
    ['質問多め', ['ask', 'ask', 'code', 'book'], {}],
    ['休みがち', mix, { limit: 8 }],
    ['出社', ['code', 'book'], { out: 'all' }],
  ] as [string, ActId[], Way][])
    for (const long of [0, 1]) {
      const rs = keys(D.NATURES).flatMap((b) => Array.from({ length: 40 }, (_, i) => play(i, T, ac, { ...o, long, nature: b }))),
        ch = (r: Played) => r.log.filter((l) => /になってきた$/.test(l.text));
      console.log(
        '性格',
        n,
        long ? '34歳' : '28歳',
        '|',
        tally(rs.length, (i) => D.NATURES[rs[i].kind].name),
        '| もとのまま',
        Math.round((rs.filter((r) => r.kind === r.nature).length / rs.length) * 100) + '%',
        '変わった回数',
        (rs.reduce((a, r) => a + ch(r).length, 0) / rs.length).toFixed(1),
        '最初の変化',
        ((x: number[]) => (x.reduce((a, b) => a + b, 0) / x.length).toFixed(0))(rs.filter((r) => ch(r).length).map((r) => ch(r)[0].m)) +
          'か月',
      );
    }

if (part('self')) {
  const F = Self;
  for (const [n, ac] of [
    ['いろいろ', mix],
    ['練習ばかり', ['code']],
    ['質問多め', ['ask', 'code', 'book']],
  ] as [string, ActId[]][]) {
    const w: Record<string, number> = {},
      m: Record<string, number> = {};
    let c = 0;
    for (let i = 0; i < 100; i++) {
      const a = S.fresh({ ...who(MAJORS[i % MAJORS.length]), nature: keys(D.NATURES)[i % 5] }, 0, i * 97 + 1);
      let x = i + 1;
      const r = () => (x = (x * 16807) % 2147483647) / 2147483647;
      for (let t = 1; a.month < 72; t++) {
        if (a.wait === 'evolve') S.evolve(a);
        if (a.wait === 'mid') break;
        if (a.wait === 'turn') {
          S.turn(a, 'stay', t * M);
        }
        while (a.plan.length < 2) {
          const act = a.stress > 45 ? 'rest' : ac[(r() * ac.length) | 0],
            ok = keys(D.SKILLS).filter((s) => S.open(a, s) && !S.mastered(a, s));
          S.add(a, act, act === 'rest' ? '' : a.last && !S.mastered(a, a.last) ? a.last : ok[(r() * ok.length) | 0]);
        }
        S.advance(a, t * M);
        const v = F.sheet(a);
        w[v.work.name] = (w[v.work.name] || 0) + 1;
        const k = a.kind + v.mark.n;
        m[k] = (m[k] || 0) + 1;
        c++;
      }
    }
    console.log(
      '自己評価',
      n,
      Object.entries(w)
        .sort((a, b) => b[1] - a[1])
        .map(([k, v]) => k + Math.round((v / c) * 100) + '%')
        .join(' '),
      '| 採点',
      keys(m)
        .sort()
        .map((k) => k + ':' + Math.round((m[k] / c) * 100))
        .join(' '),
    );
  }
}

if (part('life')) {
  const F = Life,
    G = {
      ふつうに暮らす: [],
      恋人: ['pair'],
      仲間: ['crew'],
      ねこ: ['cat'],
      仕事だけ: null,
      ぜんぶ: ['pair', 'crew', 'cat'],
      会わない恋人: ['cold'],
    }; // 暮らし方ごとの結末と、お金と伸び
  for (const [n, g] of Object.entries(G)) {
    type Lived = { a: State; bye: number; e: ReturnType<typeof F.ending> };
    const rs: Lived[] = [];
    for (let i = 0; i < 200; i++) {
      const a = S.fresh(who(MAJORS[i % MAJORS.length]), 0, i * 131 + 3);
      let x = i + 1,
        t = 0,
        bye = 0;
      const r = () => (x = (x * 16807) % 2147483647) / 2147483647;
      a.life.like = 'both';
      const L = a.life;
      while (a.wait !== 'end') {
        if (a.wait === 'mid') S.go(a);
        if (a.wait === 'evolve') {
          S.evolve(a);
          continue;
        }
        if (a.wait === 'turn') {
          const ts = S.turns(a);
          S.turn(a, ts[(r() * ts.length) | 0], t);
          continue;
        }
        while (F.first(a)) {
          const id = F.first(a);
          if (id === 'gokon') {
            F.start(a, (r() * L.cand!.length) | 0);
            continue;
          }
          if (id === 'bye') bye++;
          const v = F.view(a)!,
            k = g && g[0] === 'cold' && id === 'warn' ? 1 : g && g.length ? 0 : (r() * v.pick!.length) | 0;
          S.lifeReply(a, v.pick![k].poor ? v.pick!.length - 1 : k);
        }
        while (a.talks.length) S.listen(a);
        if (a.meet) S.reply(a, S.picks(a)[0].i);
        if (a.offer) {
          if (S.chanceRate(a) > 0.55) S.take(a);
        }
        let e = a.stress + a.plan.reduce((v, p) => v + S.strain(a, p.a, p.o, p.go), 0);
        while (a.plan.length < 6) {
          const want: PlaceId[] = !g
              ? []
              : !g.length
                ? ['live', 'walk', L.love ? 'date' : 'gokon']
                : g.flatMap((k) =>
                    k === 'pair'
                      ? [L.love ? 'date' : 'gokon']
                      : k === 'cold'
                        ? L.love
                          ? []
                          : ['gokon']
                        : k === 'crew'
                          ? L.crew
                            ? []
                            : ['live']
                          : L.cat
                            ? []
                            : ['walk'],
                  ),
            ok = want.filter((w) => !S.canOut(a, w) && !(w === 'gokon' && a.plan.some((p) => p.go === 'gokon')));
          if (e > 40) {
            const w = ok.length && r() < 0.75 ? ok[(r() * ok.length) | 0] : '';
            S.add(a, 'rest', '', 0, w);
            e = Math.max(0, e + S.strain(a, 'rest', 0, w));
          } else {
            const s = keys(D.SKILLS).filter((s) => S.open(a, s) && !S.mastered(a, s)),
              act = mix[(r() * mix.length) | 0];
            S.add(a, act, s[(r() * s.length) | 0] || 'js');
            e += S.strain(a, act);
          }
        }
        for (const k of keys(D.FURN)) if (!S.own(a, k) && a.money > D.FURN[k].price + 4) S.buy(a, k);
        S.advance(a, (t += 3 * M));
      }
      rs.push({ a, bye, e: F.ending(a) });
    }
    const f = (h: (r: Lived) => number) => (rs.reduce((s, r) => s + h(r), 0) / rs.length).toFixed(1);
    console.log(
      '暮らし',
      n,
      '|',
      tally(200, (i) => rs[i].e.name + (rs[i].e.end === 'work' && !rs[i].e.big ? '（静か）' : '')),
      '| 休み',
      f((r) => r.a.count.rest),
      'おでかけ',
      f((r) => r.a.life.out),
      '別れ',
      f((r) => r.bye),
      '休職',
      f((r) => r.a.burn),
      '能力',
      f((r) => Object.values(r.a.stats).reduce((p, q) => p + q, 0) / 16),
      '家具',
      f((r) => r.a.furn.length),
      '貯金',
      f((r) => r.a.money),
      '依頼',
      f((r) => r.a.jobs.ok),
    );
  }
}
