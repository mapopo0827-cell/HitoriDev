// 画面。計算は sim.js、絵は art.js、中身は data.js。
{
const D = Data, S = Sim, KEY = 'shinjin.v1', BOOK = 'shinjin.book.v1';
const $ = s => document.querySelector(s), main = $('#main'), nav = $('#nav'), over = $('#over'), toastEl = $('#toast');
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const load = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 保存できない環境でも遊べる */ } };
const book = Object.assign({ jobs: [], titles: [], talks: [], skills: [], grads: [] }, load(BOOK));
let look = 'code', drag = null, st = load(KEY), tab = 'home', act = 'code', cat = 'dev', iv = null, rep = null, sure = false, toastT = 0;
if (st && st.v !== 1) st = null;
if (st) S.fix(st);
function save() {
  if (!st) return; put(KEY, st);
  const add = (k, v) => { if (v && !book[k].includes(v)) book[k].push(v); };
  add('jobs', st.job); add('titles', st.title); st.heard.forEach(t => add('talks', t)); Object.keys(st.xp).filter(s => S.mastered(st, s)).forEach(s => add('skills', s)); put(BOOK, book);
}
const btn = (d, html, cls = '', more = '') => `<button type="button" class="${cls}" data-do="${d}" ${more}>${html}</button>`;
const ageOf = m => 22 + Math.floor(m / 12), when = m => `${ageOf(m)}歳 ${(m + 3) % 12 + 1}月`;
const jobName = () => st.job ? D.JOBS[st.job].name : '新人エンジニア';
const stressWord = x => x < 30 ? '元気' : x < 50 ? 'ふつう' : x < 80 ? '疲れぎみ' : '限界に近い';
const planName = p => p.a === 'off' ? '休職中' : D.ACTS[p.a].name + (p.s ? `（${D.SKILLS[p.s].name}）` : '');
const chips = (up, n = 6) => Object.entries(up).filter(([, v]) => Math.abs(v) >= 0.05).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `<span class="chip ${v < 0 ? 'down' : ''}">${D.STATS[k]} ${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(1).replace('.0', '')}</span>`).join('');
const bar = (v, cls = '') => `<span class="bar ${cls}"><i style="width:${Math.max(0, Math.min(100, v))}%"></i></span>`;
function toast(html) { toastEl.innerHTML = html; toastEl.className = 'on'; clearTimeout(toastT); toastT = setTimeout(() => toastEl.className = '', 3200); }

// ---- 面接 ----
function interview() {
  nav.hidden = true; const s = iv.step, pick = (list, key) => Object.entries(list).map(([k, v]) => btn(`${key}:${k}`, `<b>${v.name}</b><small>${v.note}</small>`, 'opt')).join('');
  const page = [
    () => `<p class="big">新人、育成中。</p><p>新人エンジニアを1人、28歳まで育てます。何をさせたかで、進化先も称号も変わります。</p><div class="foot">${btn('iv', '面接を始める', 'go')}</div>`,
    () => `<p>「本日はありがとうございます。まず、お名前を教えてください」</p><label class="field">名前（8文字まで）<input id="name" maxlength="8" autocomplete="off" value="${esc(iv.name)}" placeholder="例：あおい"></label><fieldset class="hairs"><legend>見た目</legend>${[0, 1, 2].map(h => btn('hair:' + h, Art.solo({ hair: h }, ['短い髪', '長い髪', '結んだ髪'][h]), 'hair', `aria-pressed="${iv.hair === h}"`)).join('')}</fieldset><div class="foot">${btn('named', '名乗る', 'go')}</div>`,
    () => `<p>「${esc(iv.name)}さんですね。学生時代は、何を専攻していましたか」</p><div class="opts">${pick(D.MAJORS, 'major')}</div>`,
    () => `<p>${D.MAJORS[iv.major].say}</p><p>「では、学生時代に力を入れたことは何ですか」</p><div class="opts">${pick(D.PASTS, 'past')}</div>`,
    () => `<p>${D.PASTS[iv.past].say}</p><p>面接官は顔を見合わせて、少し笑った。</p><p>「4月から、よろしくお願いします」</p><div class="foot">${btn('hired', '入社する', 'go')}</div>`,
  ][s]();
  main.innerHTML = `<section class="iv">${Art.interview()}<div class="talk">${page}</div></section>`;
}

// ---- 画面 ----
const leftText = () => { const m = Math.max(1, Math.ceil((1 - st.prog) * 120)); return m >= 60 ? `あと${Math.floor(m / 60)}時間${m % 60 ? m % 60 + '分' : ''}` : `あと${m}分`; };
const yen = x => x + '万円';
function offerCard() {
  const o = st.offer; if (!o || st.wait) return ''; const c = D.CLIENTS[o.client], r = Math.round(S.chanceRate(st) * 100);
  return `<section class="offer"><p class="flag">チャンス</p><h2>${c.name}からの依頼</h2><p>「${c.say}」</p>
  <h3>必要な技術${r < 100 ? ' <small>押すと、育成で選べます</small>' : ''}</h3><div class="needs">${o.need.map(s => { const ok = S.mastered(st, s); return ok ? `<span class="need ok"><b>${D.SKILLS[s].name}</b><small>習得</small></span>` : btn('learn:' + s, `<b>${D.SKILLS[s].name}</b>${bar((st.xp[s] || 0) / D.MASTER * 100)}`, 'need'); }).join('')}</div>
  <p class="terms"><span>成功すると月給 <b>+${yen(o.up)}</b></span><span>期限 あと<b>${o.due - st.month}か月</b></span></p>
  ${btn('take', `引き受ける（成功率${r}%）`, 'go')}${r < 100 ? '<p class="sub">失敗するとストレスが20増えます。習得してから挑むほど、成功しやすくなります。</p>' : ''}${btn('pass', '今回は見送る', 'link')}</section>`;
}
function purse() { // 部屋のすぐ下。貯金と、買えるものがあるか
  const left = Object.keys(D.FURN).filter(k => !S.own(st, k)), can = left.some(k => D.FURN[k].price <= st.money);
  return `<div class="purse"><span>貯金 <b>${yen(st.money)}</b></span>${btn('tab:shop', left.length ? '家具を買う' + (can ? '<em>買えます</em>' : '') : '部屋を見る', 'plain')}</div>`;
}
function shop() {
  const n = st.furn.length, all = Object.keys(D.FURN);
  return `<header class="top"><div><h1>家具</h1><p>貯金 <b class="cash">${yen(st.money)}</b>・毎月 +${yen(Math.round(st.salary * S.SAVE * 10) / 10)}</p></div>${btn('tab:home', '部屋へ戻る', 'plain')}</header>
  <div class="room">${Art.room(st, look)}</div><div class="looks">${btn('look:code', '机のまわり', '', `aria-pressed="${look === 'code'}"`)}${btn('look:rest', 'ベッドのまわり', '', `aria-pressed="${look === 'rest'}"`)}</div>
  <p class="sub pad0">月給の1割が、毎月の貯金になります。買った家具はずっと使えます。（${n} / ${all.length}）</p>
  <ul class="furn">${all.map(k => { const f = D.FURN[k], own = S.own(st, k), wait = Math.ceil((f.price - st.money) / (st.salary * S.SAVE)); return `<li class="${own ? 'own' : ''}"><span class="pic">${Art.furn(k)}</span><span><b>${f.name}</b><small>${f.note}</small></span>${own ? '<em>あります</em>' : f.price <= st.money ? btn('buy:' + k, yen(f.price) + '<small>買う</small>', 'go', `aria-label="${f.name}を${yen(f.price)}で買う"`) : `<span class="far">${yen(f.price)}<small>あと${wait}か月</small></span>`}</li>`; }).join('')}</ul>`;
}
function home() {
  const p = S.doing(st), goal = st.month < S.FIRST ? S.FIRST : S.LAST, left = goal - st.month, t = st.talks[0] && D.TALKS.find(x => x.id === st.talks[0]), auto = !st.plan.length && p.a !== 'off';
  const next = st.plan.slice(S.locked(st));
  return `<header class="top"><div><h1>${esc(st.name)}</h1><p>${jobName()}・月給${yen(st.salary)}</p></div><p class="age">${when(st.month)}</p></header>
  <div class="room">${Art.room(st, p.a)}${t && !st.wait ? btn('listen', esc(t.text), 'bubble', 'aria-label="独り言を聞く：' + esc(t.text) + '"') : ''}${st.talks.length > 1 ? `<span class="more">ほかに${st.talks.length - 1}件</span>` : ''}</div>
  ${purse()}${offerCard()}<section class="now"><div class="row"><h2>${planName(p)}</h2><span id="left">${st.wait ? '' : leftText()}</span></div>${bar(st.prog * 100, 'prog')}
  ${auto ? '<p class="warn">予定がないので、自分で考えて動いています。伸びは6割です。</p>' : next.length ? `<p class="sub">次は${next.map(planName).slice(0, 2).join('、')}${next.length > 2 ? `、ほか${next.length - 2}つ` : ''}</p>` : '<p class="sub">この次の予定は、まだありません。</p>'}
  ${btn('tab:grow', st.plan.length >= S.PLAN ? '予定を見る' : '予定を入れる', 'go')}</section>
  <dl class="facts"><div><dt>ストレス</dt><dd>${stressWord(st.stress)}${bar(st.stress, st.stress >= 80 ? 'hot' : 'str')}</dd></div><div><dt>${goal === S.FIRST ? '25歳の進化' : '28歳の節目'}まで</dt><dd>${st.wait === 'end' ? '到達' : `あと${left}か月<small>実時間で約${left * 2 >= 48 ? Math.round(left / 12 * 10) / 10 + '日' : left * 2 + '時間'}</small>`}</dd></div></dl>
  ${st.month >= 6 && !st.wait ? `<p class="hint"><b>最近の様子</b>${D.JOBS[S.rank(st)[0]].hint}。</p>` : ''}
  ${st.wait ? `<div class="pad">${btn('next', st.wait === 'end' ? '6年間の結果を見る' : '続きへ進む', 'go')}</div>` : `<div class="test"><p>お試し用：待たずに時間を進める</p><div>${btn('skip:1', '1か月', 'plain')}${btn('skip:6', '6か月', 'plain')}</div></div>`}`;
}
function forecast() { // 予定どおり進んだときのストレス
  let x = st.stress, max = x; for (const p of st.plan) { x = Math.max(0, x + S.strain(st, p.a)); max = Math.max(max, x); } return { x, max };
}
function grow() {
  const f = forecast(), full = st.plan.length >= S.PLAN, stop = full || !!st.wait, A = D.ACTS[act];
  const lock = S.locked(st), row = (p, i) => `<li data-i="${i}" class="${i < lock ? 'on' : 'mv'}"><time>${i < lock ? 'いま' : `${(st.month + st.off + i + 3) % 12 + 1}月`}</time><span><b>${D.ACTS[p.a].name}</b>${p.s ? `<small>${D.SKILLS[p.s].name}</small>` : ''}</span>${i < lock ? '' : btn('cut:' + i, '×', 'x', `aria-label="${planName(p)}を予定から外す"`) + btn('grip:' + i, '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>', 'grip', `aria-label="${planName(p)}を動かす。上下の矢印キーでも動かせます"`)}</li>`;
  const free = S.PLAN - st.plan.length, slots = st.plan.map(row).join('') + (free ? `<li class="empty">${st.plan.length ? `あと${free}か月分、入れられます` : '下から選ぶと、ここに上から順に並びます'}</li>` : '');
  const need = st.offer ? st.offer.need.filter(s => !S.mastered(st, s)) : [], of = c => Object.keys(D.SKILLS).filter(s => D.SKILLS[s].cat === c), list = of(cat);
  const themes = `<div class="cats">${Object.entries(D.CATS).map(([c, [name]]) => btn('cat:' + c, `<b><i style="background:${Art.CATC[c]}"></i>${name}</b><small>${of(c).filter(s => S.mastered(st, s)).length}/${of(c).length}${need.some(s => D.SKILLS[s].cat === c) ? '<em class="want">依頼</em>' : ''}</small>`, 'cat', `aria-pressed="${cat === c}"`)).join('')}</div>`
    + `<div class="themes">${list.map(s => { const k = D.SKILLS[s], ok = S.open(st, s), xp = Math.min(1, (st.xp[s] || 0) / D.MASTER) * 100; return ok ? btn('add:' + s, `<b>${k.name}${S.mastered(st, s) ? '<em>習得</em>' : need.includes(s) ? '<em class="want">依頼</em>' : ''}</b><small>${Object.keys(k.s).map(x => D.STATS[x]).join('・')}</small>${bar(xp)}`, 'theme', stop ? 'disabled' : '') : `<div class="theme lock"><b>${k.name}</b><small>${D.SKILLS[k.by].name}を習得すると選べる</small></div>`; }).join('')}</div>`;
  return `<header class="top"><h1>育成</h1><p class="age">1つにつき1か月（2時間）</p></header>
  <section class="plan"><h2>予定 <small>上から順に進みます${st.plan.length > 2 ? '。つかんで入れ替えられます' : ''}</small></h2><ol>${slots}</ol><p class="${f.max >= 100 ? 'warn' : 'sub'}">${f.max >= 100 ? 'このままだと途中で限界を迎え、2か月休むことになります。休憩を入れてください。' : `予定が終わるころのストレス：${stressWord(f.x)}（${Math.round(f.x)}）`}</p></section>
  <h2 class="sec">何をする？</h2><div class="acts">${Object.entries(D.ACTS).map(([k, a]) => btn('act:' + k, `<b>${a.name}</b><small>${a.up}</small>`, 'act', `aria-pressed="${act === k}"`)).join('')}</div>
  ${act === 'rest' ? `<div class="pad">${btn('add:', full ? '予定がいっぱいです' : '休憩を予定に入れる', 'go', stop ? 'disabled' : '')}</div>` : `<h2 class="sec">題材は？</h2><p class="sub pad0">${full ? '予定がいっぱいです。外すと入れられます。' : `押すと「${A.name}」の予定に入ります。ストレスは${Math.round(S.strain(st, act))}増えます。`}${st.prev === act && st.same >= 2 ? ' 同じ行動が続いていて、伸びが鈍っています。' : ''}</p>${themes}`}`;
}
function radar(now, old) {
  const ks = Object.keys(D.CATS), max = Math.max(...Object.values(now)) > 50 ? 100 : 50, R = 92, pt = (i, v) => { const a = -Math.PI / 2 + i * 2 * Math.PI / ks.length; return [(Math.cos(a) * v).toFixed(1), (Math.sin(a) * v).toFixed(1)]; };
  const poly = f => ks.map((k, i) => pt(i, f(k)).join(' ')).join('L');
  return `<svg class="radar" viewBox="-160 -128 320 250" role="img" aria-label="${ks.map(k => D.CATS[k][0] + Math.round(now[k])).join('、')}">${[1, .75, .5, .25].map(r => `<path d="M${poly(() => R * r)}Z" fill="${r === 1 ? '#fff' : 'none'}" stroke="#cbd8d3"/>`).join('')}${old ? `<path d="M${poly(k => old[k] / max * R)}Z" fill="none" stroke="#8fa39d" stroke-width="2" stroke-dasharray="4 3"/>` : ''}<path d="M${poly(k => now[k] / max * R)}Z" fill="#e8b04b" fill-opacity=".55" stroke="#b87f1c" stroke-width="2.5" stroke-linejoin="round"/>${ks.map((k, i) => { const [x, y] = pt(i, R + 20); return `<text x="${x}" y="${y}" text-anchor="${Math.abs(x) < 12 ? 'middle' : x > 0 ? 'start' : 'end'}" dx="${Math.abs(x) < 12 ? 0 : x > 0 ? -8 : 8}" dy="5" font-size="14" font-weight="600" fill="#17302e">${D.CATS[k][0]}</text>`; }).join('')}</svg>`;
}
function status() {
  const c = S.cats(st), got = Object.keys(st.xp).filter(s => S.mastered(st, s));
  return `<header class="top"><div><h1>ステータス</h1><p>${esc(st.name)}・${D.MAJORS[st.major].name}・${jobName()}</p></div><p class="age">${when(st.month)}</p></header>
  <section class="card">${radar(c, st.snaps[0].cats)}<p class="sub mid">点線は入社したとき</p></section>
  <section class="card">${Object.entries(D.CATS).map(([k, [name, ks]]) => `<details><summary><i style="background:${Art.CATC[k]}"></i><b>${name}</b>${bar(c[k])}<span>${Math.round(c[k])}</span></summary>${ks.map(x => `<p class="stat"><span>${D.STATS[x]}</span>${bar(st.stats[x])}<span>${Math.round(st.stats[x])}</span></p>`).join('')}</details>`).join('')}</section>
  <h2 class="sec">習得したスキル <small>${got.length}個</small></h2><p class="tags">${got.length ? got.map(s => `<span style="border-color:${Art.CATC[D.SKILLS[s].cat]}">${D.SKILLS[s].name}</span>`).join('') : '同じ題材を3か月ほど続けると、習得できます。'}</p>
  <h2 class="sec">成長履歴 <small>月給${yen(st.salary)}・依頼の成功 ${st.jobs.ok}回</small></h2><ol class="log">${st.log.slice().reverse().map(l => `<li><time>${when(l.m)}</time>${l.text}</li>`).join('')}</ol>
  <div class="pad">${sure ? `<p class="warn">${esc(st.name)}の記録が消えます。図鑑は残ります。</p>${btn('wipe', '消して最初から始める', 'danger')}${btn('keep', 'やめる', 'plain wide')}` : btn('ask', '最初からやり直す', 'plain wide')}</div>`;
}
function zukan() {
  const sec = (name, list, k) => `<h2 class="sec">${name} <small>${book[k].length} / ${Object.keys(list).length}</small></h2>`;
  return `<header class="top"><h1>図鑑</h1><p class="age">次の人にも引き継ぐ</p></header>
  ${sec('進化先', D.JOBS, 'jobs')}<div class="jobs">${Object.entries(D.JOBS).map(([k, j]) => { const ok = book.jobs.includes(k); return `<div class="${ok ? '' : 'un'}">${Art.solo({ job: k, hair: st ? st.hair : 0 }, ok ? j.name : 'まだ見つけていない進化先')}<b>${ok ? j.name : '？？？'}</b>${ok ? `<small>${j.note}</small>` : ''}</div>`; }).join('')}</div>
  ${sec('称号', D.TITLES, 'titles')}<ul class="list">${Object.entries(D.TITLES).map(([k, t]) => book.titles.includes(k) ? `<li><b>${t.name}</b><small>${t.note}</small></li>` : '<li class="un">？？？</li>').join('')}</ul>
  ${sec('独り言', D.TALKS, 'talks')}<ul class="list">${D.TALKS.map(t => book.talks.includes(t.id) ? `<li>「${esc(t.text)}」</li>` : `<li class="un">？？？${t.rare ? '（めずらしい）' : ''}</li>`).join('')}</ul>
  ${sec('スキル', D.SKILLS, 'skills')}<p class="tags">${Object.entries(D.SKILLS).map(([k, s]) => book.skills.includes(k) ? `<span style="border-color:${Art.CATC[s.cat]}">${s.name}</span>` : '<span class="un">？？？</span>').join('')}</p>
  ${book.grads.length ? `<h2 class="sec">育てた人 <small>${book.grads.length}人</small></h2><ul class="list">${book.grads.slice().reverse().map(g => `<li><b>${esc(g.name)}</b><small>${D.TITLES[g.title].name}・${D.JOBS[g.job].name}${g.salary ? '・月給' + yen(g.salary) : ''}</small></li>`).join('')}</ul>` : ''}`;
}
const TABS = { home: ['ホーム', 'M3 11l9-8 9 8v10h-6v-6H9v6H3z'], grow: ['育成', 'M4 4h7v16H4zM13 4h7v16h-7zM6 8h3M15 8h3'], status: ['ステータス', 'M4 20V10h4v10zM10 20V4h4v16zM16 20v-7h4v7z'], zukan: ['図鑑', 'M5 3h14v18H5zM9 3v18M12 8h4'] };
function draw(top) {
  if (iv) return interview(); nav.hidden = false;
  const a = document.activeElement, key = a && a.dataset && main.contains(a) ? a.dataset.do : null, open = top ? [] : [...main.querySelectorAll('details')].map(d => d.open);
  main.innerHTML = { home, grow, status, zukan, shop }[tab]();
  main.querySelectorAll('details').forEach((d, i) => d.open = !!open[i]);
  nav.innerHTML = Object.entries(TABS).map(([k, [n, p]]) => btn('tab:' + k, `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>${n}`, '', tab === k || (tab === 'shop' && k === 'home') ? 'aria-current="page"' : '')).join('');
  if (top) scrollTo(0, 0); else if (key) { const e = main.querySelector(`[data-do="${key}"]`); if (e) e.focus({ preventScroll: true }); }
}

// ---- 重ねて出す画面 ----
function show(html, cls = '') { clearTimeout(toastT); toastEl.className = ''; over.className = cls; over.innerHTML = `<div class="sheet">${html}</div>`; over.hidden = false; $('#app').inert = true; over.scrollTop = 0; over.focus({ preventScroll: true }); }
function hide() { over.hidden = true; over.innerHTML = ''; $('#app').inert = false; }
function reportView(r) {
  const did = {}; r.did.forEach(p => { const n = planName(p); did[n] = (did[n] || 0) + 1; });
  show(`<p class="sub">${when(st.month - r.months)}から${when(st.month)}まで</p><h2>${r.months}か月たちました</h2>
  <ul class="did">${Object.entries(did).map(([n, c]) => `<li>${n}${c > 1 ? `<span>${c}か月</span>` : ''}</li>`).join('')}</ul>
  ${r.auto ? `<p class="sub">うち${r.auto}か月は予定がなく、自分で考えて動いていました。</p>` : ''}${r.burn ? '<p class="warn">無理がたたって、休んだ時期がありました。</p>' : ''}
  <h3>伸びた力</h3><p class="chips">${chips(r.up) || '今回はありません'}</p>
  ${r.skills.length ? `<h3>習得したスキル</h3><p class="tags">${r.skills.map(s => `<span style="border-color:${Art.CATC[D.SKILLS[s].cat]}">${D.SKILLS[s].name}</span>`).join('')}</p>` : ''}${r.opened.length ? `<p class="sub">新しく選べる題材：${r.opened.map(s => `${D.SKILLS[s].name}（${D.CATS[D.SKILLS[s].cat][0]}）`).join('、')}</p>` : ''}
  ${r.missed ? `<p class="warn">${D.CLIENTS[r.missed.client].name}からの依頼は、期限が過ぎました。</p>` : ''}${st.offer && !st.wait ? `<p class="got">${D.CLIENTS[st.offer.client].name}から、依頼が届いています。</p>` : ''}
  ${btn('next', st.wait ? '続きへ進む' : '部屋へ戻る', 'go')}`);
}
function jobView(r) {
  const c = D.CLIENTS[r.client].name;
  show(`<div class="endhead${r.ok ? '' : ' ng'}"><p>${c}からの依頼</p><h2>${r.ok ? '成功！' : 'うまくいかなかった'}</h2>${Art.solo({ job: st.job || 'none', hair: st.hair, face: r.ok ? 'happy' : 'tired' }, jobName())}</div>
  ${r.ok ? `<p class="pay">月給 <span>${yen(r.from)}</span><b>${yen(r.to)}</b></p><p class="mid">「またお願いしますね」と、${c}の人が笑った。</p>` : '<p class="mid">最後まで形にできなかった。ストレスが20増えた。</p><p class="mid sub">足りない題材を習得してから挑むと、成功しやすくなります。</p>'}${btn('next', '部屋へ戻る', 'go')}`);
}
function evolveView() {
  const o = { job: st.job || 'none', hair: st.hair }, r = S.evolve(st); save(); const j = D.JOBS[r.to], same = r.from === r.to, n = { job: r.to, hair: st.hair, face: 'happy' };
  show(`<p class="before">${esc(st.name)}、${r.age}歳の春。</p><div class="stage"><div class="old">${Art.solo(o)}</div><div class="new">${Art.solo(n, j.name)}</div></div>
  <div class="after"><p>${same ? 'この道で、一人前になった' : r.from ? '別の道が開けた' : '進化した'}</p><h2>${j.name}</h2><p class="say">「${j.line}」</p><p>${j.note}</p>${btn('next', st.wait === 'turn' ? '次の3年を決める' : '6年間の結果を見る', 'go')}</div>`, 'evolve');
}
function turnView() {
  const b = D.CATS[D.JOBS[st.job].cat][0];
  show(`<p class="sub">25歳、4月</p><h2>次の3年を、どう過ごす？</h2><p>選ぶと、28歳まで続きます。</p><div class="opts">${Object.entries(D.TURNS).map(([k, t]) => btn('turn:' + k, `<b>${t.name}</b><small>${t.note}${k === 'move' ? `（${b}）` : ''}</small>`, 'opt')).join('')}</div>`);
}
function endView() {
  const t = D.TITLES[st.title], c = S.cats(st), n = Object.values(st.count).reduce((a, b) => a + b, 0), got = Object.keys(st.xp).filter(s => S.mastered(st, s)), top = Object.entries(st.count).sort((a, b) => b[1] - a[1]);
  if (!st.kept) { st.kept = true; book.grads.push({ name: st.name, title: st.title, job: st.job, salary: st.salary }); save(); }
  show(`<div class="endhead"><p>28歳の${esc(st.name)}は、こう呼ばれている</p><h2>${t.name}</h2>${Art.solo({ job: st.job, hair: st.hair, face: 'happy' }, jobName())}<p><b>${jobName()}</b></p></div>
  <p class="mid">${t.note}</p><p class="pay">月給 <b>${yen(st.salary)}</b></p><p class="mid sub">依頼の成功 ${st.jobs.ok}回、失敗 ${st.jobs.ng}回</p><h3>6年間の過ごし方</h3>${top.map(([k, v]) => `<p class="stat"><span>${D.ACTS[k].short}</span>${bar(v / n * 100)}<span>${v}か月</span></p>`).join('')}
  ${radar(c, st.snaps[0].cats)}<h3>習得したスキル ${got.length}個</h3><p class="tags">${got.map(s => `<span style="border-color:${Art.CATC[D.SKILLS[s].cat]}">${D.SKILLS[s].name}</span>`).join('') || 'なし'}</p>
  <p class="sub">図鑑：進化先 ${book.jobs.length}/${Object.keys(D.JOBS).length}、称号 ${book.titles.length}/${Object.keys(D.TITLES).length}、独り言 ${book.talks.length}/${D.TALKS.length}</p>${btn('again', 'もう1人育てる', 'go')}${btn('toBook', '図鑑を見る', 'plain wide')}`);
}
function next() { hide(); draw(); if (st.wait === 'evolve') evolveView(); else if (st.wait === 'turn') turnView(); else if (st.wait === 'end') endView(); }
function after(r) { // 時間が進んだあと
  save(); draw(); if (!r.months) return; if (r.months > 1 || r.burn) return reportView(r);
  if (st.wait) return next(); toast(`${when(st.month)}になった<br>${chips(r.up, 3)}${r.skills.length ? `<br><b>${D.SKILLS[r.skills[0]].name}を習得！</b>` : ''}${r.offer ? '<br><b>依頼が届いた！</b>' : r.missed ? '<br>依頼の期限が過ぎた' : ''}`);
}
function tick() {
  if (!st || iv || drag || !over.hidden) return; const r = S.advance(st, Date.now());
  if (r.months) return after(r); const l = $('#left'), b = $('.prog i'); if (l && !st.wait) l.textContent = leftText(); if (b) b.style.width = st.prog * 100 + '%';
}
const start = () => { iv = { step: 0, name: '', hair: 0 }; draw(true); };
const DO = {
  iv() { iv.step = 1; draw(true); }, hair(h) { iv.name = $('#name').value; iv.hair = +h; draw(); $(`[data-do="hair:${h}"]`).focus(); },
  named() { const v = $('#name').value.trim(); if (!v) { toast('名前を入れてください'); $('#name').focus(); return; } iv.name = v; iv.step = 2; draw(true); },
  major(k) { iv.major = k; iv.step = 3; draw(true); }, past(k) { iv.past = k; iv.step = 4; draw(true); },
  hired() { st = S.fresh({ name: iv.name, hair: iv.hair, major: iv.major, past: iv.past }, Date.now(), Math.random() * 2 ** 31); iv = null; tab = 'home'; act = 'code'; save(); draw(true); },
  tab(k) { tab = k; sure = false; draw(true); }, act(k) { act = k; draw(); }, cat(k) { cat = k; draw(); },
  add(s) { if (S.add(st, act, s)) { save(); draw(); toast(`${planName({ a: act, s: act === 'rest' ? '' : s })}を予定に入れた`); } }, cut(i) { S.cut(st, +i); save(); draw(); },
  learn(s) { tab = 'grow'; cat = D.SKILLS[s].cat; if (act === 'rest') act = 'code'; draw(true); const e = $(`[data-do="add:${s}"]`); if (e) { e.scrollIntoView({ block: 'center' }); e.focus({ preventScroll: true }); } },
  look(k) { look = k; draw(); }, buy(k) { if (!S.buy(st, k)) return; look = k === 'bed' ? 'rest' : 'code'; save(); draw(); scrollTo({ top: 0, behavior: 'smooth' }); toast(`<b>${D.FURN[k].name}</b>が部屋に届いた<br>${D.FURN[k].note}`); },
  grip() {}, take() { const r = S.take(st); if (!r) return; save(); draw(); jobView(r); }, pass() { S.pass(st); save(); draw(); toast('依頼を見送った'); },
  listen() { const t = S.listen(st); if (!t) return; save(); draw(); toast(`${chips(t.d)}${t.st ? `<span class="chip ${t.st > 0 ? 'down' : ''}">ストレス ${t.st > 0 ? '+' : '−'}${Math.abs(t.st)}</span>` : ''}`); },
  skip(n) { S.advance(st, Date.now()); const r = S.advance(st, st.t + n * S.MONTH); st.t = Date.now(); after(r); },
  next, turn(k) { S.turn(st, k, Date.now()); save(); hide(); tab = 'home'; draw(true); toast(st.log[st.log.length - 1].text); },
  ask() { sure = true; draw(); }, keep() { sure = false; draw(); }, wipe() { sure = false; st = null; try { localStorage.removeItem(KEY); } catch { /* なし */ } start(); },
  again() { hide(); DO.wipe(); }, toBook() { hide(); tab = 'zukan'; draw(true); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (!b || b.disabled) return; const [k, ...v] = b.dataset.do.split(':'); DO[k](v.join(':')); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && e.target.id === 'name') DO.named(); });
// 予定の入れ替え。マウスは行のどこでも、指は右端のつまみをつかむ
function reorder(i, to) { if (!S.move(st, i, to)) return false; save(); draw(); return true; }
main.addEventListener('pointerdown', e => {
  const li = e.target.closest('.plan li.mv'); if (!li || drag || e.button || e.target.closest('.x') || (e.pointerType !== 'mouse' && !e.target.closest('.grip'))) return;
  const list = [...li.parentNode.querySelectorAll('li.mv')]; if (list.length < 2) return; e.preventDefault();
  drag = { id: e.pointerId, li, list, y: e.clientY, from: list.indexOf(li), to: list.indexOf(li), h: list[1].offsetTop - list[0].offsetTop }; li.setPointerCapture(e.pointerId); li.classList.add('drag');
});
main.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return; const d = drag, n = d.list.length, y = Math.max(-d.from * d.h, Math.min((n - 1 - d.from) * d.h, e.clientY - d.y));
  d.to = d.from + Math.round(y / d.h); d.li.style.transform = `translateY(${y}px)`;
  d.list.forEach((x, k) => { if (x !== d.li) x.style.transform = k > d.from && k <= d.to ? `translateY(${-d.h}px)` : k < d.from && k >= d.to ? `translateY(${d.h}px)` : ''; });
});
const drop = e => { if (!drag || e.pointerId !== drag.id) return; const d = drag, a = +d.list[0].dataset.i; drag = null; if (e.type !== 'pointerup' || !reorder(a + d.from, a + d.to)) draw(); };
main.addEventListener('pointerup', drop); main.addEventListener('pointercancel', drop);
main.addEventListener('keydown', e => {
  const g = e.target.closest('.grip'), k = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!g || !k) return; e.preventDefault();
  const i = +g.dataset.do.split(':')[1]; if (reorder(i, i + k)) $(`[data-do="grip:${i + k}"]`).focus();
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
if (st) { const r = S.advance(st, Date.now()); draw(); if (r.months) after(r); else if (st.wait) next(); } else start();
setInterval(tick, 1000);
}
