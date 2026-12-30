// node tools/check.js [職業]  きまりのテストと、遊び方ごとのテンポの試算。職業（web など）か rules（きまり）、loop（周回）、base（上位職と比べる基準）を付けるとその分だけ。同時に走らせると速い
const only = process.argv[2];
const S = require('../js/sim.js'), assert = require('assert'), H = 3600000;
// きまり
for (let v = 0; v <= 100; v += 5) for (const k of ['feat', 'learn']) {
  const a = S.share({ feat: 40, debt: 20, infra: 25, learn: 15 }, k, v);
  assert.equal(Object.values(a).reduce((x, y) => x + y), 100); assert.equal(a[k], v); assert(Object.values(a).every(x => x >= 0));
}
assert.deepEqual(S.share({ feat: 100, debt: 0, infra: 0, learn: 0 }, 'feat', 40), { feat: 40, debt: 20, infra: 20, learn: 20 });
for (const [j, cap] of [['web', 8], ['infra', 12]]) {
  const s = S.fresh(j, 0, 1), r = S.advance(s, 30 * H, true); assert(Math.abs(r.hours - cap) < 1e-9); assert.equal(s.t, 30 * H);
}
{ const s = S.fresh('web', 10 * H, 1), before = s.funds; S.advance(s, 5 * H, true); assert.equal(s.funds, before); }
{ const s = S.fresh('web', 0, 5); const f0 = s.funds, r = S.advance(s, 8 * H, true);
  assert(Math.abs(s.funds - f0 - (r.gross - r.loss - r.cost - r.pay)) < 1, 'レポートの合計と資金の増減が一致'); }
{ const s = S.fresh('web', 0, 1); assert.equal(S.change(s, 'infra', 0), null); s.lv = 20; const n = S.change(s, 'infra', 0);
  assert.equal(n.lv, 1); assert.equal(n.job, 'infra'); assert.equal(n.carry.web, 1); assert(Math.abs(n.carry.exp - 1) < 1e-9); }
{ const s = S.fresh('web', 0, 2); s.funds = 0; s.alloc = { feat: 0, debt: 0, infra: 0, learn: 100 }; S.advance(s, 8 * H, true); assert(s.funds >= 0); assert.equal(S.left(s), Infinity); }
{ const s = S.fresh('web', 0, 2); s.lv = 10; s.funds = 9e6; s.trust = 60; assert(S.hire(s, 0)); assert(S.open(s, 'chat')); assert(S.open(s, 'photo')); assert(!S.fire(s, 0), '3つ運用中は最後の1人を外せない'); }
{ const s = S.fresh('web', 0, 1); s.lv = 20; const n = S.change(s, 'mobile', 0); assert.equal(n.job, 'mobile');
  const m = S.get(n, 'calendar'); S.advance(n, H / 2, false); assert.equal(m.ver, 1, '最初の公開は審査なし');
  m.stock = 3; assert(S.submit(n, 'calendar')); assert(!S.submit(n, 'calendar')); S.advance(n, 2 * H, false); assert.equal(m.ver, 1);
  const r = S.advance(n, 4 * H, false); assert.equal(m.ver, 4); assert(m.buzz > 0.3); assert.equal(r.releases[0].n, 3);
  m.stock = S.STOCK; m.prog = 0; assert.equal(S.left(n), Infinity); S.advance(n, 9 * H, true); assert.equal(m.stock, S.STOCK, '上限を超えてためない'); }
{ const mk = t => { const s = S.fresh('qa', 0, 4); s.test = t; S.advance(s, H, false); return S.chance(s, s.services[0], 8); }; assert(mk(0) > mk(1) && mk(1) > mk(2)); }
{ const mk = c => { const s = S.fresh('data', 0, 4); s.collect = c; s.alloc = { feat: 0, debt: 0, infra: 0, learn: 100 }; s.services[0].ver = 1; s.services[0].users = 200; S.advance(s, 4 * H, false); return s; };
  const a = mk(false), b = mk(true); assert(S.hitRate(b.services[0]) > S.hitRate(a.services[0])); assert(b.funds < a.funds); }
{ const s = S.fresh('mobile', 0, 1), c = s.services[0]; c.ver = 3; c.users = 300; c.risk = 1.5; s.pending = [{ n: 9, id: 'calendar', kind: 3, hours: 1 }];
  const f = S.after(s, 9, 'fix', 8); assert(f < S.after(s, 9, 'wait', 8) && f > S.after(s, 9, 'pay', 8), '審査待ちの分だけ修正が遅れて効く'); }
{ const s = S.fresh('web', 0, 1); delete s.test; delete s.collect; s.carry = { web: 1, infra: 0, exp: 1, runs: 1 }; for (const x of s.services) for (const k of ['stock', 'rev', 'revT', 'buzz', 'patch', 'data', 'hit']) delete x[k];
  S.migrate(s); S.advance(s, 8 * H, true); assert(isFinite(s.funds) && isFinite(S.totals(s).rev), '前の版の記録で遊べる'); assert.equal(s.carry.web, 1); }
// 転職2回で解放される3職
const third = (job, seed) => { const s = S.fresh('web', 0, seed); s.lv = 20; assert.equal(S.change(s, job, 0), null, '1回目の転職では選べない'); s.carry.runs = 1; const n = S.change(s, job, 0); assert.equal(n.job, job); S.advance(n, H, false); return n; };
const sum = r => r.gross - r.loss - r.cost - r.pay - r.guard - r.recall;
{ const mk = g => { const s = third('security', 3); s.guard = g; return s; }; const c = [0, 1, 2].map(g => { const s = mk(g); return [S.chance(s, s.services[0], 8), S.totals(s).cost]; });
  assert(c[0][0] > c[1][0] && c[1][0] > c[2][0] && c[0][1] < c[1][1] && c[1][1] < c[2][1]);
  const s = mk(1); s.funds = 1e7; const f = s.funds, r = S.advance(s, 9 * H, true); assert(r.guard > 0); assert(Math.abs(s.funds - f - sum(r)) < 1); }
{ const s = third('game', 3), c = s.services[0]; const h0 = c.heat; S.advance(s, 9 * H, true); assert(c.heat < h0);
  s.funds = 1e6; c.heat = 1.9; assert(!S.event(s, 'calendar'), '人気が十分な間は開けない'); c.heat = 1; const h1 = c.heat, g = S.eventGain(c); assert(S.event(s, 'calendar')); assert(c.heat > h1); assert(!S.event(s, 'calendar'), '続けては開けない'); assert(S.eventGain(c) < g);
  const p = c.prog; S.toggleSeq(s, 'calendar'); assert.equal(c.prog, 0); S.toggleSeq(s, 'calendar'); assert.equal(c.prog, p); S.toggleSeq(s, 'calendar');
  c.heat = 0.5; const v = c.ver; for (let i = 1; i < 5 && c.title === 1; i++) S.advance(s, (9 + 8 * i) * H, true); assert.equal(c.title, 2); assert(c.ver >= v); assert.equal(c.ev, 0); }
{ const s = third('embed', 3), c = s.services[0]; assert.equal(c.ver, 1); c.stock = 0; assert.equal(S.ship(s, 'calendar'), 0); S.advance(s, 9 * H, true); assert(c.stock > 0);
  const q = S.recallRate(c); s.alloc = { feat: 0, debt: 100, infra: 0, learn: 0 }; S.advance(s, 14 * H, true); assert(S.recallRate(c) < q, '待つと不具合が減る');
  c.bug = 99; const f = s.funds, y = S.saleOf(s, c); assert.equal(S.ship(s, 'calendar'), y); assert.equal(s.funds, f + y); assert(c.recT > 0); assert.equal(S.ship(s, 'calendar'), 0);
  const g = s.funds, r = S.advance(s, 27 * H, true); assert.equal(r.recall, Math.round(y * S.RECALL)); assert(Math.abs(s.funds - g - sum(r)) < 1); }
{ const s = S.fresh('mobile', 0, 1); delete s.guard; delete s.carry.game; for (const k of ['heat', 'bug', 'dem', 'recT', 'alt', 'seq']) delete s.services[0][k]; S.migrate(s); S.advance(s, 8 * H, true); assert(isFinite(s.funds) && isFinite(S.totals(s).cost), '5職の版の記録で遊べる'); }
// 上位職の条件
const CARRY = { full: { web: 1, infra: 1 }, sre: { infra: 1, qa: 1 }, pm: { data: 1, mobile: 1 }, iot: { embed: 1, infra: 1 }, consult: { web: 1, infra: 1 }, cto: { full: 1, led: 1 } };
const upper = (job, seed, now = 0) => { const s = S.fresh(job, now, seed); Object.assign(s.carry, CARRY[job]); return s; };
{ const s = S.fresh('infra', 0, 1); s.lv = 20; assert(!S.unlocked(s, 'full')); s.carry.web = 1; assert(S.unlocked(s, 'full'), '今の職業の経験も数える'); assert(!S.unlocked(s, 'sre'));
  assert(!S.unlocked(s, 'consult')); s.trust = 50; assert(S.unlocked(s, 'consult')); s.carry.embed = 1; assert(S.unlocked(s, 'iot')); s.carry.security = 1; assert(S.unlocked(s, 'sre'));
  assert(!S.unlocked(s, 'cto')); s.carry.full = 1; assert(!S.unlocked(s, 'cto')); s.carry.led = 1; assert(S.unlocked(s, 'cto')); const n = S.change(s, 'cto', 0); assert.equal(n.job, 'cto'); assert.equal(n.carry.infra, 1); assert.equal(n.carry.led, 1); }
{ const s = upper('full', 2); s.funds = 9e6; s.trust = 60; S.advance(s, H, false); assert(S.open(s, 'chat')); assert(S.open(s, 'photo'), '1人で3つ運用できる'); s.par = true; const p = s.services.map(x => x.prog + x.ver); S.advance(s, 1.5 * H, false); assert(s.services.every((x, i) => x.prog + x.ver > p[i]), '並行開発では全部が進む'); }
{ const s = upper('sre', 2), c = s.services[0]; S.advance(s, H, false); c.bad = 0; s.slo = 2; const hi = S.revenue(s, c); c.bad = 0.3; assert(S.revenue(s, c) < hi); s.slo = 1; assert(S.met(s, c)); let a = 0, p = 0; for (let i = 0; i < 60; i++) { const r = S.advance(s, s.t + 8 * H, true); a += r.auto; p += r.troubles.length; s.pending = []; } assert(a > 0 && a < p, '軽い障害だけ自動で直る'); }
{ const s = upper('pm', 2), c = s.services[0]; S.advance(s, H / 2, false); s.aim = 'earn'; c.req.earn = 100; const u = c.unit, v = c.ver; for (let i = 0; i < 90 && c.ver === v; i++) S.advance(s, s.t + H / 60, false); assert(Math.abs(c.unit / u - 1.025) < 1e-9); }
{ const s = upper('iot', 2), c = s.services[0]; S.advance(s, 9 * H, true); const f = s.funds, sale = S.saleOf(s, c), r0 = S.revenue(s, c) / c.users; assert(c.stock > 0 && sale > 0); assert.equal(S.ship(s, 'calendar', true), 0); assert.equal(s.funds, f); assert(c.sub > 0 && S.revenue(s, c) / c.users > r0, '月額は毎時の収益が増える');
  c.stock = 1; c.dem = 10; const y = S.saleOf(s, c); assert.equal(S.ship(s, 'calendar'), y); assert.equal(s.funds, f + y); }
{ const s = upper('consult', 2); S.advance(s, H, false); const l = S.left(s), g = S.gigYen(s, s.gigs[0]); assert(S.takeGig(s, 0)); assert(!S.takeGig(s, 1)); assert(S.left(s) > l); s.gig.ok = 1; s.funds = 1e6; const f = s.funds, r = S.advance(s, s.t + 8 * H, true); assert.equal(r.gig, g); assert(Math.abs(s.funds - f - sum(r) - r.gig) < 1); assert.equal(s.gig, null); assert.equal(s.gigs.length, 3); }
{ const s = upper('cto', 2); s.funds = 9e6; for (let i = 0; i < 5; i++) { if (!s.cands.length) S.advance(s, s.t + 7 * H, true); assert(S.hire(s, 0), 'Lv1から5人まで雇える'); } if (!s.cands.length) S.advance(s, s.t + 7 * H, true); assert(!S.hire(s, 0)); }
// 事業売却
{ const s = S.fresh('web', 0, 2); assert.equal(S.sell(s, 0), null); const c = s.services[0]; c.ver = 12; c.users = 30000; s.trust = 60; s.carry.web = 2; s.carry.exp = 1.5; const v = S.value(s).yen; assert(v > S.SELL);
  c.debt = 0.5; assert(S.value(s).yen < v); c.debt = 0; c.bad = 5; assert(S.value(s).yen < v); c.bad = 0; c.users /= 2; assert(S.value(s).yen < v); c.users *= 2;
  const n = S.sell(s, 5); assert.equal(n.lv, 1); assert.equal(n.job, 'web'); assert.equal(n.funds, 50000 + Math.round(v * S.KEEP / 1000) * 1000); assert.equal(n.trust, 30); assert.equal(n.carry.web, 2); assert.equal(n.carry.exp, 1.5); assert.equal(n.carry.sales, 1); assert.equal(n.services.length, 1); }
{ const mk = j => { const s = S.fresh(j, 0, 2), c = s.services[0]; c.ver = 12; c.users = 30000; return S.value(s).base; }; assert(Math.abs(mk('embed') / mk('web') - 1) < 0.01, '組み込みは出荷の売上も評価額に入る'); }
{ const s = S.fresh('embed', 0, 1); s.carry = { web: 1, infra: 1, mobile: 0, data: 0, qa: 0, security: 0, game: 0, embed: 0, exp: 2, runs: 2 }; for (const k of ['par', 'slo', 'aim', 'gigs', 'gig', 'gigT', 'org']) delete s[k]; for (const k of ['sub', 'unit', 'req']) delete s.services[0][k];
  S.migrate(s); S.advance(s, 8 * H, true); assert(isFinite(s.funds) && isFinite(S.value(s).yen) && isFinite(S.totals(s).cost), '8職の版の記録で遊べる'); assert(S.unlocked(s, 'full')); }
console.log('きまり: OK');
if (only === 'rules') process.exit();

// 1日の開く時刻(7,12,18,23時)で遊ぶ人
function play(job, alloc, seed, opt = {}) {
  let st = opt.st || (CARRY[job] || opt.up ? S.fresh(job, 0, seed) : S.fresh(job, 0, seed)); if (!opt.st) Object.assign(st.carry, CARRY[job], opt.up); const t0 = st.t; st.alloc = { ...alloc }; if (opt.test != null) st.test = opt.test; if (opt.collect != null) st.collect = opt.collect; if (opt.guard != null) st.guard = opt.guard; for (const k of ['par', 'slo', 'org']) if (opt[k] != null) st[k] = opt[k];
  const m = {}; let inc = 0, h = 0, best = 0; const day = {};
  const gaps = [5, 6, 5, 8]; // 7→12→18→23→7時
  for (let i = 0; st.lv < 20 && i < 400; i++) {
    // 開いて10分触る
    for (let k = 0; k < 2; k++) {
      for (const e of [...st.pending]) if (!S.decide(st, e.n, opt.fix || 'fix')) S.decide(st, e.n, 'wait');
      for (const s of st.services) {
        if (s.stock >= (opt.batch || 3)) S.submit(st, s.id);
        if (s.stock && S.recallRate(s) <= (opt.recall ?? 0.3)) S.ship(st, s.id, s.sub < (opt.sub ?? 0));
        if (job === 'game' && S.live(s)) { if (s.ev < (opt.ev ?? 3) && s.heat < 1.3) S.event(st, s.id); if (!s.seq && s.heat < (opt.seq ?? 0.7)) S.toggleSeq(st, s.id); }
      }
      if (job === 'pm') { const r = S.get(st, st.focus).req; st.aim = opt.aim || Object.keys(r).reduce((a, b) => (r[b] > r[a] ? b : a)); }
      if (opt.gig != null && st.lv >= (opt.from || 1)) S.takeGig(st, opt.gig);
      if (!m.sell && S.canSell(st)) m.sell = h;
      for (const s of st.services) if (S.live(s) && S.load(st, s) > 0.85) S.upgrade(st, s.id);
      if (st.lv >= 10 && !m.leader) m.leader = h;
      if (S.leads(st) && st.staff.length < S.staffMax(st)) { const j = S.hire(st, 0); if (j && !m.hire) m.hire = h; }
      for (const id of ['chat', 'photo']) if (S.open(st, id)) m[id] = h;
      const low = st.services.reduce((a, b) => (S.effort(st, a) + (S.full(st, a) ? 1e9 : 0) <= S.effort(st, b) + (S.full(st, b) ? 1e9 : 0) ? a : b)); st.focus = (st.services.find(s => s.seq) || low).id;
      inc += S.advance(st, st.t + H / 12, false).troubles.length; h += 1 / 12;
    }
    const g = gaps[i % 4] - 1 / 6, r = S.advance(st, st.t + g * H, true); inc += r.troubles.length; h += g;
    if (i % 4 === 3 && [1, 2, 4, 6].includes((i + 1) / 4)) { const t = S.totals(st); day[(i + 1) / 4] = `Lv${st.lv} ¥${Math.round(st.funds / 1000)}k 収益${Math.round(t.rev)} 費用${Math.round(t.cost + t.pay)} 負債${Math.round(S.avgDebt(st) * 100)}% 稼働${S.avgUp(st).toFixed(1)} 信頼${Math.round(st.trust)} 負荷${st.services.map(s => Math.round(S.load(st, s) * 100)).join('/')}`; }
  }
  return { st, m, h, inc, day };
}
const plans = { 標準: { feat: 40, debt: 20, infra: 25, learn: 15 }, 機能だけ: { feat: 85, debt: 0, infra: 0, learn: 15 }, 堅実: { feat: 25, debt: 30, infra: 30, learn: 15 }, 学習重視: { feat: 25, debt: 15, infra: 20, learn: 40 } };
const f = x => x == null ? '-' : x.toFixed(0) + 'h';
const cases = [...['web', 'infra'].flatMap(j => Object.entries(plans).map(([n, a]) => [j, n, a, {}])),
  ...[1, 2, 3, 5].map(b => ['mobile', '標準・' + b + '件ずつ公開', plans.標準, { batch: b }]), ['mobile', '機能だけ', plans.機能だけ, {}],
  ...[false, true].map(c => ['data', '標準・計測優先' + (c ? 'あり' : 'なし'), plans.標準, { collect: c }]), ['data', '機能だけ', plans.機能だけ, {}],
  ...[0, 1, 2].map(t => ['qa', '標準・検査' + S.TESTS[t].name, plans.標準, { test: t }]), ...[0, 1, 2].map(t => ['qa', '機能だけ・検査' + S.TESTS[t].name, plans.機能だけ, { test: t }]),
  ...[0, 1, 2].map(t => ['security', '標準・守り' + S.GUARDS[t].name, plans.標準, { guard: t }]), ['security', '機能だけ', plans.機能だけ, {}],
  ['game', '標準・続編を早めに', plans.標準, { ev: 0, seq: 1 }], ['game', '標準・イベントと早めの続編', plans.標準, { seq: 1 }],
  ['game', '標準・何もしない', plans.標準, { ev: 0, seq: 0 }], ['game', '標準・イベントだけ', plans.標準, { ev: 99, seq: 0 }], ['game', '標準・続編だけ', plans.標準, { ev: 0 }], ['game', '標準・両方', plans.標準, {}], ['game', '機能だけ・両方', plans.機能だけ, {}],
  ...[1, 0.45, 0.3, 0.15].map(q => ['embed', '標準・回収' + q * 100 + '%以下で出荷', plans.標準, { recall: q }]), ['embed', '機能だけ', plans.機能だけ, { recall: 1 }], ['embed', '堅実', plans.堅実, {}],
  ...Object.entries(CARRY).map(([j, c]) => ['base', j + 'と同じ経験のWEB', plans.標準, { up: c, as: 'web' }]),
  ['full', '標準・集中', plans.標準, { par: false }], ['full', '標準・並行', plans.標準, { par: true }],
  ...[0, 1, 2].map(t => ['sre', '標準・目標' + S.SLOS[t].goal, plans.標準, { slo: t }]), ['sre', '堅実・目標99.9', plans.堅実, { slo: 2 }],
  ['pm', '標準・支持が最多', plans.標準, {}], ...['grow', 'earn', 'calm'].map(a => ['pm', '標準・' + S.AIMS[a].name + 'だけ', plans.標準, { aim: a }]),
  ...[0, 0.5, 0.9].map(q => ['iot', '標準・月額' + q * 100 + '%まで', plans.標準, { sub: q }]),
  ['consult', '標準・受託なし', plans.標準, {}], ...[0, 1, 2].map(g => ['consult', '標準・受託' + g + 'をずっと', plans.標準, { gig: g }]),
  ...[0, 1, 2].map(o => ['cto', '標準・' + S.ORGS[o].name, plans.標準, { org: o }])];
for (const [job, n, a, opt] of cases) {
  if (only && only !== job) continue; // loop は周回だけ
  const rs = Array.from({ length: 60 }, (_, i) => play(opt.as || job, a, i * 77 + 3, opt)), av = g => { const x = rs.map(g).filter(v => v != null); return x.length ? x.reduce((p, q) => p + q) / x.length : null; };
  console.log(`\n${job} ${n}: リーダー${f(av(r => r.m.leader))} 採用${f(av(r => r.m.hire))} チャット${f(av(r => r.m.chat))} 写真${f(av(r => r.m.photo))} 売却可${f(av(r => r.m.sell))} Lv20 ${f(av(r => r.h))} 障害/日${(av(r => r.inc / r.h) * 24).toFixed(1)} 最終収益¥${Math.round(av(r => S.totals(r.st).rev))} 資金¥${Math.round(av(r => r.st.funds) / 1000)}k 信頼${Math.round(av(r => r.st.trust))}`);
  if (n === '標準') console.log(rs[0].day);
}
if (only && only !== 'loop') process.exit();
{ // 売却してから2周目を始めた場合
  const a = play('web', plans.標準, 3), k = S.sellKeep(a.st), b = S.sell(a.st, a.st.t); const c = play('web', plans.標準, 0, { st: b });
  console.log(`\n売却: 評価額¥${Math.round(S.value(a.st).yen / 1000)}k → 元手¥${k.funds / 1000}k 信頼${Math.round(k.trust)}で2周目: チャット${f(c.m.chat)} 写真${f(c.m.photo)} 売却可${f(c.m.sell)} Lv20 ${f(c.h)}`);
}
const one = play('web', plans.標準, 3), two = play('infra', plans.標準, 0, { st: S.change(one.st, 'infra', one.st.t) });
console.log(`\n1周目 ${f(one.h)} → 転職して2周目 ${f(two.h)}`);
