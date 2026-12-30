const INFO = {
  A: ['A ひと部屋', '部屋がまるごと見える、明るい木の部屋。家具が増えていくのを眺めるのに向きます。', 'day'],
  B: ['B 近い部屋', '1.5倍に寄った、夜型の作業部屋。人物の顔と手もとがよく見えます。置ける家具は少なめです。', 'night'],
  C: ['C 屋上の小屋', '部屋の外に、屋上の庭まで見えます。木や洗濯物で季節が分かります。人物は少し小さく感じます。', 'eve'],
};
const ALL = ['plant', 'lamp', 'keyboard', 'coffee', 'monitor', 'board', 'chair', 'aqua', 'bed', 'server', 'desk'], SET = { none: [], some: ALL.slice(0, 5), all: ALL };
const st = { id: 'A', time: 'day', furn: 'all', act: 'code' };
const human = (job, hair = '#6b4030', style = 1) => ({ name: 'あおい', hair, skin: '#f7c9a2', pants: '#3a3f5e', style: ['front', 'designer', 'infra'].includes(job) && style !== 1 ? 0 : style, job, cache: {}, ...JOB[job] });
const JN = { front: 'フロントエンド', designer: 'UI/UXデザイナー', deseng: 'デザインエンジニア', back: 'バックエンド', infra: 'インフラ', qa: 'QA', ai: 'AI', lead: 'テックリード' };
const G = {
  home: '....##....|...####...|..######..|.########.|##########|.########.|.##.##.##.|.##.##.##.|.##.#####.', grow: '..........|.###..###.|.####.###.|..######..|....##....|....##....|....##....|.########.|..######..', status: '.......##.|.......##.|....##.##.|....##.##.|.##.##.##.|.##.##.##.|.##.##.##.|..........|##########', zukan: '####..####|#...##...#|#...##...#|#...##...#|#...##...#|#...##...#|#...##...#|#####.####|....##....',
  code: '..........|..#....#..|.#...#..#.|#....#...#|#...#....#|#...#....#|.#..#...#.|..#....#..|..........', book: '####..####|#..####..#|#...##...#|#...##...#|#...##...#|#...##...#|##..##..##|..######..|..........', ask: '.########.|#........#|#...##...#|#.....#..#|#....#...#|#........#|#....#...#|.########.|..##......', review: '...####...|..#....#..|.#......#.|.#......#.|.#......#.|..#....#..|...####...|......##..|.......###', rest: '#.........|#..####...|#.######..|##########|##########|#........#|#........#|..........|..........', project: '...####...|...#..#...|##########|#........#|#...##...#|##########|#........#|#........#|##########', grip: '..........|.########.|..........|..........|.########.|..........|..........|.########.|..........',
};
const ic = k => `<svg class="ic" viewBox="0 0 10 9" shape-rendering="crispEdges" aria-hidden="true">${G[k].split('|').map((r, y) => [...r].map((c, x) => c === '#' ? `<path fill="currentColor" d="M${x} ${y}h1.02v1.02h-1.02z"/>` : '').join('')).join('')}</svg>`;
const nav = on => `<div class="nav">${[['home', 'ホーム'], ['grow', '育成'], ['status', 'ステータス'], ['zukan', '図鑑']].map(([k, n]) => `<span class="${k === on ? 'on' : ''}">${ic(k)}${n}</span>`).join('')}</div>`;
const bar = (n, c) => `<div class="b"><i style="width:${n}%${c ? `;--c:${c}` : ''}"></i></div>`;
const NOW = { code: ['コーディング練習（React）', '余白が1ドット、気になる'], read: ['技術書を読む（配色）', 'このグレーとこのグレー、違うんです'], rest: ['休憩する', 'すう……すう……'] };
const $ = s => document.querySelector(s);
const phone = (cap, h) => `<figure><figcaption>${cap}</figcaption><div class="ph">${h}</div></figure>`;
$('#phones').innerHTML = phone('ホーム', `<div class="hud"><div class="w">あおい<br>月給 25万円</div><div class="w">23歳 12月<br>貯金 6.5万円</div></div><div class="view"><canvas id="room" role="img" aria-label="斜め上から見た、主人公の部屋"></canvas><div class="say" id="talk"></div></div><div class="in"><div class="w"><div class="r"><b id="now" style="font-weight:400"></b><span>あと1時間</span></div>${bar(52)}<div class="r" style="margin-top:4px"><span>次：コードレビュー（Git）</span></div></div><div class="two"><div class="w"><span>ストレス 24</span>${bar(24, '#5cb07c')}</div><div class="w"><span>進化まで 16か月</span>${bar(56)}</div></div><div class="two"><div class="w go">予定を入れる</div><div class="w go">家具を買う</div></div></div>${nav('home')}`)
  + phone('育成', `<div class="in"><h2 class="t">これからの予定</h2><div class="pl">${[['いま', 'コーディング練習', 'React', 'code'], ['1月', 'コードレビュー', 'Git', 'review'], ['2月', '休憩する', '', 'rest'], ['3月', '技術書を読む', '配色', 'book']].map(([m, a, s, k], i) => `<div class="w ${i ? '' : 'on'}"><time>${m}</time>${ic(k)}<b>${a}${s ? `・${s}` : ''}</b>${i ? ic('grip') : ''}</div>`).join('')}</div><h2 class="t">何をする？</h2><div class="ac">${[['code', '練習'], ['book', '技術書'], ['ask', '質問'], ['review', 'レビュー'], ['rest', '休憩'], ['project', '案件']].map(([k, n], i) => `<div class="w ${i === 1 ? 'on' : ''}">${ic(k)}${n}</div>`).join('')}</div><h2 class="t">デザインの題材</h2><div class="pl">${[['配色', 70], ['文字組み', 30]].map(([n, v]) => `<div class="w" style="display:block"><div class="r"><b>${n}</b><span>${v}%</span></div>${bar(v)}</div>`).join('')}</div></div>${nav('grow')}`)
  + phone('進化', `<div class="ev"><div class="ray"></div><p>25歳、春。</p><canvas id="evo" role="img" aria-label="進化した主人公"></canvas><p class="nm">デザインエンジニアに<br>なった！</p><div class="w">「描いたものを、描いたとおりに動かしたい」</div><div class="w go">次の3年を決める</div></div>`)
  + phone('図鑑', `<div class="in"><div class="r"><h2 class="t">進化先</h2><span>3 / 8</span></div><div class="zk">${Object.keys(JN).map((k, i) => { const ok = [0, 2, 3].includes(i); return `<div class="w ${ok ? '' : 'no'}"><canvas data-job="${k}"></canvas>${ok ? JN[k] : '？？？'}</div>`; }).join('')}</div><div class="r"><h2 class="t">独り言</h2><span>12 / 30</span></div><div class="w">「3時間悩んで、原因は全角スペース」</div><div class="w">「動いた。なぜ動いたかは分からない」</div></div>${nav('zukan')}`);
const HAIRS = [['#2f2838', 0], ['#6b4030', 1], ['#6b4030', 1], ['#2f2838', 2], ['#6b4030', 0], ['#2f2838', 4], ['#6b4030', 3], ['#2f2838', 0]];
const show = (cv, p) => { cv.width = PW; cv.height = PH; cv.getContext('2d').drawImage(person(p, 'stand', false, 0), 0, 0); };
document.querySelectorAll('[data-job]').forEach((c, i) => show(c, human(c.dataset.job, ...HAIRS[i]))); show($('#evo'), human('deseng'));

const me = { p: human('none'), act: 'code', pos: null, walk: null, dir: [0, 0] }, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const spot = act => { const a = PLANS[st.id].at; return act === 'code' ? a.me : act === 'read' ? a.sit : [a.bed[0] + 1.8, a.bed[1] + 1.2]; };
const place = () => { me.act = st.act; me.pos = [...spot(st.act)]; me.walk = null; };
function go(act) { // 机の横を回って歩く
  const a = PLANS[st.id].at, side = [a.desk[0] - .35, a.me[1]], out = [a.desk[0] - .35, a.desk[1] + 1.25], q = [];
  if (me.act === 'code' && act !== 'code') q.push(side, out); if (act === 'code' && me.act !== 'code') q.push(out, side);
  me.act = act; me.walk = [...q, spot(act)];
}
const CTL = [['id', Object.entries(INFO).map(([k, v]) => [k, v[0]])], ['time', [['day', '昼'], ['eve', '夕方'], ['night', '夜']]], ['furn', [['none', '入社した日'], ['some', '家具5つ'], ['all', '全部']]], ['act', [['code', '練習'], ['read', '読書'], ['rest', '休憩']]]];
function ui() {
  document.documentElement.dataset.id = st.id; $('#say').textContent = INFO[st.id][1];
  $('#ctl').innerHTML = CTL.map(([k, o]) => `<div role="group" aria-label="${{ id: '案', time: '時間', furn: '家具', act: '行動' }[k]}">${o.map(([v, n]) => `<button data-k="${k}" data-v="${v}" aria-pressed="${st[k] === v}">${n}</button>`).join('')}</div>`).join('');
  $('#now').textContent = NOW[st.act][0]; $('#talk').textContent = NOW[st.act][1];
}
$('#ctl').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || st[b.dataset.k] === b.dataset.v) return; const { k, v } = b.dataset; st[k] = v; if (k === 'id') { st.time = INFO[v][2]; place(); } if (k === 'act') calm ? place() : go(v); ui(); $(`[data-k=${k}][data-v=${v}]`).focus({ preventScroll: true }); paint(performance.now() / 1000); });
let last = 0;
function paint(now) {
  const dt = Math.min(.2, now - last); last = now;
  if (me.walk) { let left = dt * 1.9; while (left > 0 && me.walk.length) { const [x, y] = me.walk[0], dx = x - me.pos[0], dy = y - me.pos[1], d = Math.hypot(dx, dy); if (d > .01) me.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? [0, 0] : [1, 1]) : (dy > 0 ? [0, 1] : [1, 0]); if (d <= left) { me.pos = [x, y]; me.walk.shift(); left -= d; } else { me.pos = [me.pos[0] + dx / d * left, me.pos[1] + dy / d * left]; left = 0; } } if (!me.walk.length) me.walk = null; }
  const [x, y] = render($('#room'), st.id, { time: st.time, furn: new Set(SET[st.furn]), books: { none: 3, some: 11, all: 24 }[st.furn] }, me, now);
  const t = $('#talk'); t.hidden = !!me.walk; t.style.display = me.walk ? 'none' : ''; t.style.left = Math.max(28, Math.min(72, x * 100)) + '%'; t.style.top = y * 100 - 3 + '%';
}
place(); ui(); paint(0);
if (!calm) setInterval(() => document.hidden || paint(performance.now() / 1000), 90);
