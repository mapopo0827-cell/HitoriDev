// node life/check.js  全部の分かれ方のうち2万通りを無作為に遊び、文の欠けや行き止まりがないか調べる
const S = require('./story.js'), assert = require('assert');
let seed = 1; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const seen = new Set(), paths = {}, count = [], chars = [], ends = [], alone = { n: 0, q0: 0 };
const ok = a => { assert(Array.isArray(a) && a.length); for (const x of a) assert(typeof x === 'string' && x && !/undefined|NaN|\[object/.test(x), JSON.stringify(a)); return a.join('').length; };
for (let i = 0; i < 20000; i++) {
  const s = S.fresh(); let n = 0, c = 0, m = -1;
  do {
    const sc = S.scene(s), o = S.opts(s), can = o.map((x, j) => j).filter(j => S.open(o[j]));
    assert(can.length >= 2, sc.id + ' の選択肢が2つない'); assert(S.month(sc) > m, sc.id + ' の時期が前後'); m = S.month(sc);
    c += ok(sc.text(s)); if (sc.from) ok([sc.from(s)]); c += o.map(x => x.t).join('').length;
    const j = can[Math.floor(rnd() * can.length)], r = S.choose(s, j); assert.equal(S.choose(s, j), null); c += ok(r.out);
    seen.add(sc.id + '|' + r.t); n++;
  } while (S.next(s));
  const R = S.resume(s); assert(s.f.path && R.jobs.length); for (const x of R.jobs) ok(x.list); ok(R.tease); ok(R.unsaid); ok([R.want]); if (R.quotes.length) ok(R.quotes.map(q => q.text)); else alone.q0++;
  alone.n++; paths[s.f.path] = (paths[s.f.path] || 0) + 1; count.push(n); chars.push(c); ends.push(s.en);
}
const all = new Set(); for (const sc of S.SCENES) for (const x of require('fs').readFileSync(__dirname + '/story.js', 'utf8').matchAll(/\{ t: '([^']+)'/g)) all.add(x[1]);
const miss = [...all].filter(t => ![...seen].some(x => x.endsWith('|' + t)));
const avg = a => Math.round(a.reduce((x, y) => x + y) / a.length);
console.log('分かれ方: OK', '一度も出ない選択肢:', miss.length ? miss : 'なし');
console.log('場面', Math.min(...count) + '-' + Math.max(...count), '文字数 平均', avg(chars), '最後の元気 平均', avg(ends), '最低', Math.min(...ends), '推薦なし', (alone.q0 / alone.n * 100).toFixed(1) + '%');
console.log('進路', paths);
