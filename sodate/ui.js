// 画面。計算は core/sim.ts、絵は art.js、中身は core/data.ts。
import * as Data from './core/data.ts';
import * as Life from './core/life.ts';
import * as Sim from './core/sim.ts';
import * as Odd from './core/odd.ts';
import * as Chat from './core/chat.ts';
import * as Self from './core/self.ts';
import * as Granny from './core/granny.ts';
import * as Mutter from './core/mutter.ts';
import * as Voices from './core/voices.ts';
import Art from './art.js';
{
const D = Data, S = Sim, KEY = 'shinjin.v1', BOOK = 'shinjin.book.v1', TINT = 'shinjin.bg.v1', ROOM = 'shinjin.room.v1';
const $ = s => document.querySelector(s), main = $('#main'), nav = $('#nav'), over = $('#over'), toastEl = $('#toast');
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const load = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 保存できない環境でも遊べる */ } };
const book = Object.assign({ said: {}, jobs: [], titles: [], talks: [], skills: [], meets: [], grads: [], ends: [], loves: [], dreams: [] }, load(BOOK));
// 部屋の背景の色。育てる人が変わっても残る
const TINTS = { みずいろ: '#a8dcec', ミント: '#a9dccb', クリーム: '#f3dfb2', さくら: '#f6c6c8', ふじ: '#cbbdea', きいろ: '#ffd977', グレー: '#c9ccd6', よぞら: '#2f3050' };
let tint = load(TINT), part = 'wall'; if (!/^#[0-9a-f]{6}$/i.test(tint)) tint = TINTS.ミント;
const paintBg = () => document.documentElement.style.setProperty('--room', tint); paintBg();
// ごほうび。称号は図鑑に残るので、一度もらえばずっと使える
const won = k => book.titles.includes(D.REWARDS[k].title), giftOf = t => Object.keys(D.REWARDS).find(k => D.REWARDS[k].title === t), giftName = k => `${D.REWARDS[k].kind === 'room' ? '部屋' : '服'}「${D.REWARDS[k].name}」`;
// 壁紙・床・敷物。背景と同じく、育てる人が変わっても残る
const room = { pat: 'plain', wall: '', floor: 'wood', rug: '#5aa9a2' };
{ const r = load(ROOM) || {}, c = x => x === '' || /^#[0-9a-f]{6}$/i.test(x); if (r.pat in Art.WALLS || (D.REWARDS[r.pat] && won(r.pat))) room.pat = r.pat; if (r.floor in Art.FLOORS) room.floor = r.floor; if (c(r.wall)) room.wall = r.wall; if (c(r.rug)) room.rug = r.rug; }
const trial = { room: null, wear: null }; // まだ持っていないごほうびの見本。保存しない。「もようがえ」を出るまでは、床や髪を変えても続く
const showRoom = () => Art.setRoom(trial.room ? { ...room, pat: trial.room } : room); showRoom();
const setRoom = o => { if (o.pat) trial.room = null; Object.assign(room, o); put(ROOM, room); showRoom(); };
const tryOut = k => { trial[D.REWARDS[k].kind] = k; showRoom(); }, endTrial = () => { const on = trial.room || trial.wear; trial.room = trial.wear = null; if (on) showRoom(); return on; };
// 出社の決まり。質問・レビュー・案件の月は出社、休憩と休職は家、練習と読書は予定を入れるときに選ぶ（p.o）。夜22時から朝6時は、いつでも家にいる
let place = 'home', wasOut = 'home', office = false; const lateNow = () => { const h = new Date().getHours(); return h >= 22 || h < 6; };
const goNow = () => { const p = S.doing(st); return !lateNow() && p.go || ''; }, whereNow = () => goNow() ? 'out' : isOut() ? 'work' : 'home'; // おでかけ先
const isOut = () => { const p = S.doing(st); return !lateNow() && !st.life.blue && (!!p.o || ['ask', 'review', 'project'].includes(p.a)); };
const roomView = (at = 'home') => { const a = S.doing(st).a, out = wasOut = whereNow(), go = goNow(); if (at === 'out') return Art.room(st, 'away', { place: 'out', go }); if (st.life.blue && at === 'home' && a !== 'off') return Art.room(st, 'blue', { place: at, gone: out !== at }); return Art.room(st, at === 'home' && (a === 'project' || a === 'ask') ? 'code' : a, { place: at, gone: out !== at, late: lateNow() }); };
let drag = null, st = load(KEY), tab = 'home', act = 'code', cat = 'dev', iv = null, rep = null, sure = false, toastT = 0;
if (st && st.v !== 1) st = null;
if (st) S.fix(st);
function save() {
  if (!st) return; put(KEY, st);
  const add = (k, v) => { if (v && !book[k].includes(v)) book[k].push(v); };
  add('jobs', st.job); if (st.life.love) add('loves', st.life.love.k + st.life.love.s); add('titles', st.title); add('titles', st.title2); st.heard.forEach(t => add('talks', t)); Object.keys(st.met).forEach(m => add('meets', m)); Object.keys(st.xp).filter(s => S.mastered(st, s)).forEach(s => add('skills', s)); put(BOOK, book);
}
const btn = (d, html, cls = '', more = '') => `<button type="button" class="${cls}" data-do="${d}" ${more}>${html}</button>`;
const ageOf = m => 22 + Math.floor(m / 12), when = m => `${ageOf(m)}歳 ${(m + 3) % 12 + 1}月`;
const BASE = Object.keys(D.JOBS).filter(k => !D.JOBS[k].from), NEXT = Object.keys(D.JOBS).filter(k => D.JOBS[k].from), catNames = k => D.JOBS[k].by.map(c => D.CATS[c][0]).join('・');
const jobName = () => st.job ? D.JOBS[st.job].name : '新人エンジニア';
const stressWord = x => x < 30 ? '元気' : x < 50 ? 'ふつう' : x < 80 ? '疲れぎみ' : '限界に近い';
const planName = p => p.a === 'off' ? '休職中' : p.go ? Life.PLACES[p.go].name : D.ACTS[p.a].name + (p.s ? `（${D.SKILLS[p.s].name}）` : '');
const chips = (up, n = 6) => Object.entries(up).filter(([, v]) => Math.abs(v) >= 0.05).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `<span class="chip ${v < 0 ? 'down' : ''}">${D.STATS[k]} ${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(1).replace('.0', '')}</span>`).join('');
const bar = (v, cls = '') => `<span class="bar ${cls}"><i style="width:${Math.max(0, Math.min(100, v))}%"></i></span>`;
function toast(html) { toastEl.innerHTML = html; toastEl.className = 'on'; clearTimeout(toastT); toastT = setTimeout(() => toastEl.className = '', 3200); }

// ---- 面接 ----
function interview() {
  nav.hidden = true; const s = iv.step, pick = (list, key) => Object.entries(list).map(([k, v]) => btn(`${key}:${k}`, `<b>${v.name}</b><small>${v.note}</small>`, 'opt')).join('');
  const page = [
    () => `<p class="big">新人、育成中。</p><p>新人エンジニアを1人、34歳まで育てます。何をさせたかで、進化先も称号も変わります。</p><div class="foot">${btn('iv', '面接を始める', 'go')}</div>`,
    () => `<p>「本日はありがとうございます。まず、お名前を教えてください」</p><label class="field">名前（8文字まで）<input id="name" maxlength="8" autocomplete="off" value="${esc(iv.name)}" placeholder="例：あおい"></label><fieldset class="hairs"><legend>見た目</legend>${[0, 1, 2].map(h => btn('hair:' + h, Art.solo({ hair: h }, ['短い髪', '長い髪', '結んだ髪'][h]), 'hair', `aria-pressed="${iv.hair === h}"`)).join('')}</fieldset><fieldset class="hairs sexes"><legend>性別</legend>${Object.entries(Life.SEXES).map(([k, n]) => btn('sex:' + k, n, 'hair', `aria-pressed="${iv.sex === k}"`)).join('')}</fieldset><p class="sub">性別で、合コンで出会う人が変わります。顔や髪、服は、入社してからも変えられます。</p><div class="foot">${btn('named', '名乗る', 'go')}</div>`,
    () => `<p>「${esc(iv.name)}さんですね。学生時代は、何を専攻していましたか」</p><div class="opts">${pick(D.MAJORS, 'major')}</div>`,
    () => `<p>${D.MAJORS[iv.major].say}</p><p>「では、学生時代に力を入れたことは何ですか」</p><div class="opts">${pick(D.PASTS, 'past')}</div>`,
    () => `<p>${D.PASTS[iv.past].say}</p><p>「最後の質問です。書いたプログラムがエラーで動きません。まず、どうしますか」</p><div class="opts">${Object.entries(D.NATURES).map(([k, v]) => btn('nature:' + k, `<b>${v.ans}</b><small>${v.name}：${v.note}</small>`, 'opt')).join('')}</div><p class="sub">最初の性格が決まります。入社したあと、過ごし方で少しずつ変わります。</p>`,
    () => `<p>${D.NATURES[iv.nature].say}</p><p>面接官は顔を見合わせて、少し笑った。</p><p>「4月から、よろしくお願いします」</p><div class="foot">${btn('hired', '入社する', 'go')}</div>`,
  ][s]();
  main.innerHTML = `<section class="iv"><div class="room">${Art.interview()}</div><div class="talk">${page}</div></section>`; Art.paint();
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
const face = (k, o = {}) => Art.solo({ ...D.PEOPLE[k].look, ...o }, D.PEOPLE[k].name), meetOf = id => D.MEETS.find(m => m.id === id);
const calls = m => `${D.PEOPLE[m.who].name}さん${S.near(st, m.who) ? 'が話しかけてきた' : 'から連絡が来た'}`;
function meetCard() { // 職場の人との出来事。放っておいても消えない
  const m = st.meet && meetOf(st.meet); if (!m || st.wait) return '';
  return `<section class="offer meet"><div class="who">${face(m.who)}<div><p>${calls(m)}</p><h2>${m.title}</h2></div></div>${btn('meet', '話を聞く', 'go')}</section>`;
}
function meetView() {
  const m = meetOf(st.meet), p = D.PEOPLE[m.who], alt = m.alt && Object.keys(m.alt).find(f => st.exps.includes(f));
  show(`<div class="who chat">${face(m.who)}<div><p>${p.role}・${S.bondOf(st, m.who)}</p><h2>${m.title}</h2></div></div>${m.text.map(t => `<p>${t}</p>`).join('')}${alt ? `<p>${m.alt[alt]}</p>` : ''}
  <div class="opts">${S.picks(st).map(x => btn('reply:' + x.i, `<b>${Voices.say(m, x.i, st.kind)}</b>`, 'opt')).join('')}</div>${st.wait ? '' : btn('later', 'あとで返事する', 'link')}`);
}
function replyView(r) {
  const p = D.PEOPLE[r.m.who], s = r.st || 0;
  show(`<div class="who chat">${face(r.m.who, { face: r.b > 0 ? 'happy' : 'ok' })}<div><p>${Voices.say(r.m, r.i, st.kind)}</p></div></div>${r.lead ? `<p>${r.lead}</p>` : ''}<p>${r.out}</p>${r.aside ? `<p>${r.aside}</p>` : ''}
  <p class="chips">${chips(r.d || {})}${s ? `<span class="chip ${s > 0 ? 'down' : ''}">ストレス ${s > 0 ? '+' : '−'}${Math.abs(s)}</span>` : ''}${r.pay ? `<span class="chip">月給 +${yen(r.pay)}</span>` : ''}${r.boost ? `<span class="chip">${r.boost}か月、伸びやすくなる</span>` : ''}</p>
  ${r.closer ? `<p class="got">${p.name}さんとは、${r.bond}になった。</p>` : ''}${btn('next', st.wait ? '続きへ進む' : '部屋へ戻る', 'go')}`);
}
// ---- 仕事以外の暮らし ----
const lifeWho = (w, f, l = st.life.love) => w === 'haya' ? face('haya', { face: f }) : w === 'cat' ? Art.catPic() : w === 'nao' ? Art.pal('nao', null, f) : l ? Art.pal('love', l, f) : '';
const lifeName = (w, l = st.life.love) => w === 'haya' ? '早川さん' : w === 'cat' ? '川沿いで' : w === 'nao' ? 'ライブで' : l ? `恋人の${Life.who(l).name}さん` : '', lifeTitle = () => { const v = Life.view(st); return v.id === 'gokon' ? '合コンで、声をかけられた' : v.id === 'bye' ? `${Life.who(st.life.love).name}さんから、話があるらしい` : v.title; };
function lifeCard() { // ホームに出す。放っておいても消えない
  const v = Life.view(st); if (!v || st.wait) return '';
  return `<section class="offer meet love"><div class="who">${v.id === 'gokon' ? Art.pal('love', v.cand[0]) : lifeWho(v.who, v.id === 'bye' ? 'tired' : 'ok')}<div><p>${v.id === 'gokon' ? '合コンの帰り道' : lifeName(v.who)}</p><h2>${lifeTitle()}</h2></div></div>${btn('life', v.scene ? '式に行く' : '話を聞く', 'go')}</section>`;
}
function lifeView() {
  const v = Life.view(st); if (!v) return next();
  if (v.id === 'gokon') return show(`<h2>${v.cand.length}人から声をかけられた</h2><p>「また会いませんか」と、連絡先をもらった。だれに連絡する？</p><div class="opts">${v.cand.map((c, i) => btn('love:' + i, `<span class="who">${Art.pal('love', c)}<span><b>${Life.who(c).name}さん</b><small class="jobname">${Life.LOVERS[c.k].job}</small><small>${st.life.ex.includes(c.k + c.s) ? '「ひさしぶり。元気だった？」' : `「${Life.LOVERS[c.k].line}」`}</small></span></span>`, 'opt cand')).join('')}</div>${btn('love:-1', '今回は、だれにも連絡しない', 'link')}`);
  show(`${v.scene ? `<div class="endhead"><h2>${v.title}</h2>${Art.still('wedding', st, v.id === 'wed2')}</div>` : `<div class="who chat">${lifeWho(v.who, v.id === 'bye' || v.id === 'warn' ? 'tired' : 'ok')}<div><p>${lifeName(v.who)}</p><h2>${v.title}</h2></div></div>`}${v.text.map(t => `<p>${t}</p>`).join('')}<div class="opts">${v.pick.map(x => btn('answer:' + x.i, `<b>${Voices.life(v.id, st.life.love, x.i, st.kind, x.t)}</b>${x.pay ? `<small>${x.poor ? `お金が足りない（${yen(x.pay)}必要）` : `貯金から${yen(x.pay)}`}</small>` : ''}`, 'opt', x.poor ? 'disabled' : '')).join('')}</div>${st.wait ? '' : btn('later', 'あとで返事する', 'link')}`);
}
const lifeEnd = () => btn('next', st.wait ? '続きへ進む' : '部屋へ戻る', 'go');
function loveView(r) { // 付き合いはじめた
  const l = r.love, L = Life.LOVERS[l.k], n = Life.who(l).name; show(`<div class="endhead"><p>${r.again ? 'もう一度、会うことにした' : '何度か会って'}</p><h2>${n}さんと付き合いはじめた</h2>${Art.pal('love', l, 'happy')}</div><ul class="list"><li><b>いいところ</b><small>${L.good}</small></li><li><b>大変なところ</b><small>${L.bad}</small></li></ul><p class="sub">5か月ほど会わないと、${n}さんから連絡が来ます。「休憩」で「デート」を選ぶか、家で休むと会えます。予定が空いている月は、本人が自分から会いに行きます。</p>${lifeEnd()}`);
}
function answerView(r) {
  const s = r.st || 0, bye = r.id === 'bye'; show(`<div class="who chat">${r.cat ? Art.catPic() : lifeWho(r.who, bye || r.sorry ? 'tired' : 'happy', r.love)}<div><p>${r.say}</p></div></div><p>${r.out}</p>${(r.help || []).map(t => `<p>${t}</p>`).join('')}
  ${bye ? `<p class="warn">${r.blue}か月、伸びが半分になります。${r.help.length ? '気にかけてくれる人がいて、立ち直りが早くなりました。' : '仲のいい人が多いほど、早く立ち直れます。'}</p>` : ''}<p class="chips">${chips(r.d || {})}${s ? `<span class="chip ${s > 0 ? 'down' : ''}">ストレス ${s > 0 ? '+' : '−'}${Math.abs(s)}</span>` : ''}${r.up ? `<span class="chip">月給 +${yen(r.up)}</span>` : ''}${r.pay ? `<span class="chip down">貯金 −${yen(r.pay)}</span>` : ''}${r.gift ? `<span class="chip down">ご祝儀 −${yen(r.gift)}</span>` : ''}</p>${r.cat ? '<p class="sub">ごはん代に毎月1万円かかります。ストレスは毎月1減ります。</p>' : ''}${lifeEnd()}`);
}
const lifeNow = () => { const L = st.life; return { pair: L.lived ? '一緒に暮らしている' : L.love ? `${Life.who(L.love).name}さんと付き合っている` : '恋人はいない', crew: L.crew ? '部屋に集まる仲間がいる' : 'live1' in L.seen ? 'ナオさんと友人になった' : 'まだ、だれとも知り合っていない', cat: L.cat ? 'ねこと暮らしている' : L.n.walk ? `散歩 ${L.n.walk}回` : 'まだ、ねこに会っていない', work: `依頼の成功 ${st.jobs.ok}回` }; };
function goalCard() { // 34歳の春に、どんな暮らしをしていたいか
  const L = st.life; if (st.wait) return ''; const y = S.LAST - st.month; if (!L.goal) return st.month < S.FIRST ? '' : `<section class="hint goal"><b>34歳の春まで、あと${Math.floor(y / 12) ? Math.floor(y / 12) + '年' : ''}${y % 12 ? y % 12 + 'か月' : ''}</b><p>どんな暮らしをしていたい？</p>${btn('goal', '夢を決める', 'plain wide')}</section>`;
  const g = Life.ENDS[L.goal], v = Life.near(st)[L.goal]; return `<section class="hint goal"><b>34歳の春の夢・あと${Math.floor(y / 12) ? Math.floor(y / 12) + '年' : ''}${y % 12 ? y % 12 + 'か月' : ''}</b><p>${g.name}</p>${bar(v)}<small>${v >= 100 ? 'もう、かなっています。' : g.how}（${lifeNow()[L.goal]}）</small>${btn('goal', '夢を変える', 'link')}</section>`;
}
function goalView() { show(`<h2>34歳の春、どんな暮らしをしていたい？</h2><p>あとから、いつでも変えられます。ちがう暮らしになっても、失敗ではありません。</p><div class="opts">${Object.entries(Life.ENDS).map(([k, e]) => btn('dream:' + k, `<b>${e.name}</b><small>${e.how}</small>`, 'opt', `aria-pressed="${st.life.goal === k}"`)).join('')}</div>${btn('later', 'まだ決めない', 'link')}`); }
let toGokon = false; // 聞いたあと、合コンを予定に入れるか
function sexView() { show(`<h2>${esc(st.name)}の性別は？</h2><p>合コンで出会う人の職業が変わります。</p><div class="opts">${Object.entries(Life.SEXES).map(([k, n]) => btn('sex:' + k, `<b>${n}</b>${k === 'x' ? '<small>いろいろな職業の人に出会う</small>' : ''}`, 'opt', `aria-pressed="${st.sex === k}"`)).join('')}</div>${btn('later', 'やめる', 'link')}`); }
function likeView() { show(`<h2>どんな人と出会いたい？</h2><p>合コンで会う人が決まります。</p><div class="opts">${Object.entries(Life.LIKES).map(([k, n]) => btn('like:' + k, `<b>${n}</b>`, 'opt', `aria-pressed="${st.life.like === k}"`)).join('')}</div>${btn('later', 'やめる', 'link')}`); }
function lifeStatus() { // ステータスに出す、仕事以外の暮らし
  const L = st.life, l = L.love, card = (pic, name, sub, v, note) => `<section class="card who">${pic}<div><b>${name}</b><small>${sub}</small>${v == null ? '' : bar(v)}<small>${note}</small></div></section>`;
  const a = [l && card(lifeWho('love', 'happy'), Life.who(l).name + 'さん', `恋人・${Life.LOVERS[l.k].job}${L.lived ? '・一緒に暮らしている' : ''}`, l.near, `${Life.LOVERS[l.k].good}。${l.miss < 1 ? '最近会ったばかり' : `${Math.ceil(l.miss)}か月会っていない`}`), 'live1' in L.seen && card(lifeWho('nao', 'happy'), 'ナオさん', 'ライブで会った友人', L.fr, L.crew ? 'ときどき部屋に集まる' : 'ライブに行くと仲良くなる'), L.cat && card(Art.catPic(), 'ねこ', '川沿いで出会った', null, ['ストレスが毎月1減る', '少し、大きくなった？', '……大きくない？', '…………'][st.odd.size])].filter(Boolean);
  return `<h2 class="sec">仕事以外の暮らし <small>おでかけ ${L.out}回</small></h2>${a.join('') || '<p class="sub pad0">「休憩」でおでかけを選ぶと、新しい出会いがあります。</p>'}`;
}
const BLUE = { serious: '連絡先を、まだ消せていません', funny: '今日は、おもしろいことが浮かばない', easy: 'なにもしたくないなあ…', rival: 'くやしい。……さみしい', sweet: 'ひとりだと、部屋が広いね' };
// ---- 変な夢。起きるまで、夢だとは書かない ----
const mojibake = t => { const s = new TextDecoder('shift_jis').decode(new TextEncoder().encode(t)).replace(/[\ufffd\u0000-\u001f\u007f-\u009f\ue000-\uf8ff]/g, ''); return s.slice(0, t.length); }; // UTF-8 を Shift_JIS のつもりで読む
function garble() { // 見た目の文字だけを化けさせる。直す入口は読めるまま
  for (const e of document.querySelectorAll('.hud h1,.hud>div:first-child p,.now,.facts,.where,.tintb,nav')) { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), l = []; while (w.nextNode()) l.push(w.currentNode); for (const x of l) if (x.data.trim() && x.parentNode.id !== 'left') x.data = mojibake(x.data); }
}
function fixView(note, ok) {
  const b = Odd.bugs(st)[0], left = Odd.bugs(st).map(x => x.id); show(`<h2>${Odd.TITLES.glitch}</h2><ul class="list bugs">${Odd.BUGS.map(x => `<li>${x.name}<b>${left.includes(x.id) ? 'まだ' : '直った'}</b></li>`).join('')}</ul>${note ? `<p class="got ${ok ? '' : 'miss'}" role="status">${note}</p>` : ''}<p><b>${b.name}</b></p><p>${b.text}</p><p>どう直す？</p><div class="opts">${b.a.map((t, i) => btn('repair:' + i, `<b>${t}</b>`, 'opt')).join('')}</div>${btn('later', 'あとで直す', 'link')}`);
}
function manyView(note, ok) {
  const r = Odd.round(st); show(`<div class="endhead"><h2>${Odd.TITLES.many}</h2>${Art.still('many', st, r.n)}</div>${note ? `<p class="got ${ok ? '' : 'miss'}" role="status">${note}</p>` : ''}<p>${r.text}</p><p class="quiz">${r.ask}</p><div class="opts">${r.a.map((t, i) => btn('real:' + i, `<b>${t}</b>`, 'opt')).join('')}</div>${btn('later', 'あとで探す', 'link')}`);
}
function mondayView(note) {
  const m = Odd.monday(st); show(`<div class="endhead"><h2>${Odd.TITLES.monday}</h2>${Art.still('monday', st, (st.odd.loop || 0) + 1)}</div>${note ? `<p class="got" role="status">${note}</p>` : ''}${m.text.map(t => `<p>${t}</p>`).join('')}<div class="opts">${m.a.map(([t], i) => btn('spend:' + i, `<b>${t}</b>`, 'opt')).join('')}</div>${btn('later', 'いったん閉じる', 'link')}`);
}
function oddCard() {
  const id = Odd.first(st); if (!id || st.wait) return ''; return `<section class="offer meet"><div class="${id === 'glitch' || id === 'monday' ? '' : 'who'}">${id === 'pair' ? face('haya', { face: 'happy' }) : id === 'many' ? face('miura') : id === 'glitch' || id === 'monday' ? '' : Art.catPic()}<div><p>${{ feed: '家具', giant: '朝、目が覚めると', pair: '次の日', glitch: 'あれ…？', many: '職場', monday: '目覚ましが鳴っている' }[id]}</p><h2>${Odd.TITLES[id]}</h2></div></div>${btn('odd', id === 'feed' ? '量を決める' : id === 'giant' ? '……？' : id === 'glitch' ? '直す' : id === 'many' ? '本物を探す' : id === 'monday' ? '起きる' : '話を聞く', 'go')}</section>`;
}
function oddView() {
  const id = Odd.first(st); if (!id) return next();
  if (id === 'feed') return feedView(); if (id === 'glitch') return fixView(); if (id === 'many') return manyView(); if (id === 'monday') return mondayView();
  if (id === 'pair') return show(`<div class="endhead"><h2>${Odd.TITLES.pair}</h2>${Art.still('love', st)}</div><p>早川さんが、2人で書いたコードを、やさしい目で見つめている。</p><p>「これは、ふたりの愛の共同制作さ」</p><p>「君さえよければ、これから死ぬまで毎週、この僕たちの子どもを育てていかないか」</p><div class="opts">${btn('hit', '<b>……</b>', 'opt')}</div>`);
  const z = Odd.quiz(st); show(`<div class="endhead"><h2>${Odd.TITLES.giant}</h2>${Art.still('giant', st)}</div><p>部屋が、ねこでいっぱいになっている。ドアも、窓も、開かない。</p><p>ねこが、低い声で言った。「${z.theme}のクイズだ。当てたら、どいてやろう」</p><p class="quiz">${z.q}</p><div class="opts">${z.a.map((t, i) => btn('guess:' + i, `<b>${t}</b>`, 'opt')).join('')}</div>`);
}
function feedView() { show(`<h2>ごはんの量を決める</h2><p>${Odd.FEEDER.name}を、部屋に置いた。1日の量は？</p><div class="opts">${Odd.FEEDS.map(([t], i) => btn('feed:' + (i + 1), `<b>${t}</b>`, 'opt', `aria-pressed="${st.odd.feed === i + 1}"`)).join('')}</div>${st.odd.feed ? btn('later', 'このままにする', 'link') : ''}`); }
function hitView() { show(`<div class="endhead">${Art.still('hit', st)}</div><p>「しまった。うっかり殴ってしまった」</p>${btn('wake', '……あれ？', 'go')}`); }
const stressChip = n => `<p class="chips"><span class="chip ${n > 0 ? 'down' : ''}">ストレス ${n > 0 ? '+' : '−'}${Math.abs(n)}</span></p>`;
function wokeView(r) { // 目が覚めた
  const bad = r.id === 'giant' && !r.ok, say = r.id === 'monday' ? [r.last ? '三浦さんは、ふとんをかけ直して帰っていった。' : '「今日は、休みます」。そう言ったとたん、目覚ましの音が止まった。', '「あれ…？ 夢…？」', 'スマホを見ると、日曜日の朝だった。休まずに働いていたから、月曜日が終わらなかったらしい。安心して、もう一度眠った。'] : r.id === 'many' ? ['「当たり」。本物の三浦さんは、飴を1つくれた。', '「あれ…？ 夢…？」', S.near(st, 'miura') ? '職場に行くと、三浦さんは1人だけだった。ただ、昨日出したコードには、コメントが38件ついていた。' : '三浦さんから、連絡が来ていた。「変な夢を見た。あなたが38人いた」'] : r.id === 'glitch' ? ['部屋が、元の向きに戻った。全部直った。そう思ったところで、目覚ましが鳴った。', '「あれ…？ 夢…？」', `急いで月給を確かめた。ちゃんと${yen(st.salary)}ある。枕もとのメモには、自分の字で「理由も書くこと」とあった。`] : r.id === 'pair' ? ['「あれ…？ 夢…？」', S.near(st, 'haya') ? '職場に行くと、早川さんが左のほおをさすっていた。「朝から、なぜか痛いんだよね」' : '早川さんから連絡が来た。「朝から、なぜか左のほおが痛いんだけど」'] : r.ok ? ['「正解だ」。ねこの声が、遠くなっていく。', '「あれ…？ 夢…？」', 'ねこは、いつもの大きさで眠っている。ごはん機の設定は、なぜか「適量」になっていた。'] : [`「はずれだ。正解は、${r.right}」。ねこが、のしかかってくる。`, '「……おい、聞いているのか！」', '目の前で、部長が怒っていた。会議中に眠っていたらしい。寝言で「ねこが大きい」と言ったそうだ。'];
  show(`<div class="endhead">${Art.still(bad ? 'boss' : 'wake', st)}</div>${say.map(t => `<p>${t}</p>`).join('')}${stressChip(r.st)}${lifeEnd()}`);
}
const dreamt = id => { if (!book.dreams.includes(id)) book.dreams.push(id); };
let chat = null; // 立ち話の最中か。{ asked, now: 三択, say: 返事 }
function chatBar(here) { // 部屋のすぐ下。返事は吹き出しに出る
  if (!here || st.wait) { chat = null; return ''; }
  if (!chat) return `<div class="chatbar">${btn('chat', `${esc(st.name)}に話しかける`, 'plain wide')}</div>`;
  return `<div class="chatbar on" role="group" aria-label="話しかける言葉">${chat.now.map(k => btn('say:' + k, `「${Chat.TOPICS[k]}」`, 'plain')).join('')}${btn('bye', '話を終える', 'link')}</div>`;
}
function selfView() { // 本人が書いた自己評価
  const v = Self.sheet(st), row = (t, name, say) => `<div><dt>${t}</dt><dd><b>${name}</b><p>「${esc(say)}」</p></dd></div>`;
  return `<h2 class="sec">自己評価 <small>${esc(st.name)}が書きました</small></h2><section class="card self"><dl>${row('最近の仕事', v.work.name, v.work.say)}${v.want ? row('興味があること', v.want.name, v.want.say) : ''}${row('得意なこと', v.good.name, v.good.say)}${row('苦手なこと', v.weak.name, v.weak.say)}${row('自己採点', `<span class="stars" role="img" aria-label="5点中${v.mark.n}点">${'★'.repeat(v.mark.n)}<i>${'★'.repeat(5 - v.mark.n)}</i></span>`, v.mark.say)}</dl>${v.want && !st.wait ? btn('learn:' + v.want.id, `${v.want.name}を学ばせる`, 'plain wide') : ''}</section>`;
}
function nature() { // いまの性格と、近づき方
  const m = st.mind, max = Math.max(...Object.values(m), 1), ks = Object.keys(D.NATURES).sort((a, b) => m[b] - m[a]);
  return `<h2 class="sec">性格</h2><section class="card nature"><p><b>${D.NATURES[st.kind].name}</b>${D.NATURES[st.kind].note}</p><details><summary><b>変わり方を見る</b></summary>${ks.map(k => `<div${k === st.kind ? ' class="on"' : ''}><b>${D.NATURES[k].name}</b>${bar(m[k] / max * 100)}<small>${D.NATURES[k].up}で近づく</small></div>`).join('')}<p class="sub">最近の過ごし方で、少しずつ変わります。能力の伸びには影響しません。</p></details></section>`;
}
function people() { // ステータスに出す、2人との仲
  return `<h2 class="sec">職場の人</h2>${Object.entries(D.PEOPLE).map(([k, p]) => `<section class="card who">${face(st.odd.evs.includes('many') ? 'miura' : k)}<div><b>${st.odd.evs.includes('many') ? '三浦' : p.name}さん</b><small>${p.role}${S.near(st, k) ? '' : '・今は別の会社'}</small>${bar(st.bond[k])}<small>${S.bondOf(st, k)}。${S.near(st, k) ? p.up : '出来事の返事で、仲が深まる'}</small></div></section>`).join('')}`;
}
function purse() { // 部屋のすぐ下。貯金と、買えるものがあるか
  const left = Object.keys(D.FURN).filter(k => !S.own(st, k)), can = left.some(k => D.FURN[k].price <= st.money);
  return `<div class="purse"><span>貯金 <b>${yen(st.money)}</b></span>${btn('tab:shop', left.length ? '家具を買う' + (can ? '<em>買えます</em>' : '') : '部屋を見る', 'plain')}</div>`;
}
function shop() {
  const n = st.furn.length, all = Object.keys(D.FURN);
  return `<header class="top"><div><h1>家具</h1><p>貯金 <b class="cash">${yen(st.money)}</b>・毎月 +${yen(Math.round(st.salary * S.SAVE * 10) / 10)}</p></div>${btn('tab:home', '部屋へ戻る', 'plain')}</header>
  <div class="room">${roomView()}</div>
  <p class="sub pad0 lead">月給の1割が、毎月の貯金になります。買った家具はずっと使えます。（${n} / ${all.length}）</p>
  <ul class="furn">${st.life.cat ? `<li class="${st.odd.own ? 'own' : ''}"><span class="pic">${Art.furn('feeder')}</span><span><b>${Odd.FEEDER.name}</b><small>${Odd.FEEDER.note}</small></span>${st.odd.own ? st.odd.evs.includes('giant') ? '<em>……</em>' : btn('feedset', '量を変える', 'plain') : st.money >= Odd.FEEDER.price ? btn('feeder', yen(Odd.FEEDER.price) + '<small>買う</small>', 'go', `aria-label="${Odd.FEEDER.name}を${yen(Odd.FEEDER.price)}で買う"`) : `<span class="far">${yen(Odd.FEEDER.price)}</span>`}</li>` : ''}${all.map(k => { const f = D.FURN[k], own = S.own(st, k), wait = Math.ceil((f.price - st.money) / (st.salary * S.SAVE)); return `<li class="${own ? 'own' : ''}"><span class="pic">${Art.furn(k)}</span><span><b>${f.name}</b><small>${f.note}</small></span>${own ? '<em>あります</em>' : f.price <= st.money ? btn('buy:' + k, yen(f.price) + '<small>買う</small>', 'go', `aria-label="${f.name}を${yen(f.price)}で買う"`) : `<span class="far">${yen(f.price)}<small>あと${wait}か月</small></span>`}</li>`; }).join('')}</ul>`;
}
// もようがえ。部屋は次の人にも残り、髪と服はその人のもの
const HEX = /^#[0-9a-f]{6}$/i, WALL_C = { クリーム: '', しろ: '#f3f1ec', さくら: '#f3cdd0', ミント: '#c3e2d2', そら: '#bcdcec', ふじ: '#d3c7ea', からし: '#e6c36a', こん: '#3f4a70' }, RUG_C = { みどり: '#5aa9a2', あか: '#c9574c', あお: '#4a7fb5', きいろ: '#dda93a', むらさき: '#8a74b8', こげ茶: '#7d5a48', しろ: '#e4ddd0' };
const HAIR_C = { くろ: '#2f2838', ちゃ: '#6b4030', くり: '#a8643a', きん: '#e3b04b', あか: '#b5433c', ピンク: '#e58aa5', あお: '#3f78b5', みどり: '#3f8a63', むらさき: '#7c5fae', ぎん: '#b9bcc9', こん: '#23384a' }, TOP_C = { だいだい: '#e2663f', あか: '#c43f45', きいろ: '#e8b73c', みどり: '#4f9a6b', みずいろ: '#6fb3d1', あお: '#3d5a8c', むらさき: '#8a74cf', ピンク: '#e58aa5', しろ: '#eee9dc', くろ: '#3b3a48' };
const PATS = { plain: '無地', stripe: 'しましま', dot: '水玉', check: 'チェック', brick: 'レンガ', flower: '小花' }, STYLES = [[0, '短い'], [7, 'ボブ'], [1, '長い'], [3, '結ぶ'], [8, 'ふたつ結び'], [4, 'おだんご'], [2, 'ツンツン'], [6, 'もこもこ']], WEARS = [[-1, 'Tシャツ'], [0, 'パーカー'], [3, 'シャツ'], [2, 'しましま'], [5, 'カーデ'], [4, 'サロペット'], [6, 'ワンピース']];
const PARTS = { wall: '壁紙', floor: '床', rug: '敷物', bg: '背景', face: '顔', hair: '髪', wear: '服' }, ofMe = k => k === 'face' || k === 'hair' || k === 'wear';
const SKIN_C = { 色白: '#fde0ca', 明るめ: '#f7c9a2', 小麦: '#e6ab80', 日焼け: '#c98a60', 褐色: '#a36a49', こげ茶: '#7c4f39' }, RIM_C = { あお: '#4877a8', あか: '#c93f45', みどり: '#2f8a63', むらさき: '#7c56b3', きん: '#d9a441', くろ: '#3b3a48' };
const EYE_N = ['ふつう', 'ぱっちり', 'にっこり', 'ほそめ', 'つり目', 'たれ目'], GLASS = { '': 'なし', round: '丸', square: '四角', sun: 'サングラス' };
const myHair = () => { const [c, s] = Art.HAIRS[st.hair] || Art.HAIRS[0], l = st.look || {}; return { style: l.style ?? s, color: l.color || c }; };
const meIn = (job, more) => ({ job: job || 'none', hair: st.hair, look: st.look, ...more }), inJob = (job, more) => meIn(job, { look: st.look && { ...st.look, wear: null }, ...more }); // inJob: 必ず職業の服
const colorOf = { wall: () => room.wall, rug: () => room.rug, bg: () => tint, hair: () => myHair().color, wear: () => (st.look && st.look.top) || TOP_C.だいだい, skin: () => (st.look && st.look.skin) || SKIN_C.明るめ, rim: () => (st.look && st.look.rim) || RIM_C.あお };
function setColor(k, c) { // もようがえの色。壁の '' は元のまま、敷物の '' は敷かない
  if (k === 'bg') { tint = c; put(TINT, c); paintBg(); } else if (k === 'wall' || k === 'rug') setRoom({ [k]: c }); else { st.look = { ...st.look, [{ hair: 'color', wear: 'top' }[k] || k]: c }; save(); }
}
const stage = () => { const j = st.job || 'none', o = trial.wear ? { look: { ...st.look, ...myHair(), wear: trial.wear } } : {}; return Art.solo(meIn(j, o), 'いまの姿') + Art.solo(meIn(j, { ...o, back: true }), 'うしろ姿'); };
function deco() {
  const one = (d, on, pic, name) => btn(d, pic + '<span>' + name + '</span>', 'tile', `aria-pressed="${on}"`), grid = (cls, list) => `<div class="tiles ${cls}">${list.join('')}</div>`;
  const colors = (list, key = part) => { const now = colorOf[key](), own = !!now && !Object.values(list).includes(now); return `<div class="tints">${Object.entries(list).map(([n, c]) => btn(`color:${key}:${c}`, `<i style="background:${c || '#f6e6c6'}"></i>${n}`, '', `aria-pressed="${now === c}"`)).join('')}${part === 'rug' ? btn('color:rug:', '<i class="no"></i>敷かない', '', `aria-pressed="${!now}"`) : ''}<label class="${own ? 'on' : ''}"><input type="color" data-free="${key}" value="${now || '#f6e6c6'}"><span>ほかの色</span></label></div>`; };
  const h = myHair(), l = st.look || {}, worn = trial.wear || (l.wear ?? null), j = st.job || 'none', suit = typeof worn === 'string' ? worn : worn === null ? j : '', specs = l.glass ?? Art.glassOf(suit);
  const withMe = o => Art.solo(meIn(j, { look: { ...l, wear: worn, ...o } }));
  const soft = n => n.replace(/(の|宇宙|フロント|バック|テック|UI\/UX)(?=.)/, '$1<wbr>'); // 折り返してよい所
  const gifts = kind => Object.keys(D.REWARDS).filter(k => D.REWARDS[k].kind === kind), pat = trial.room || room.pat, scene = !(pat in Art.WALLS);
  const gift = (k, d, on, pic) => { const ok = won(k), t = D.TITLES[D.REWARDS[k].title]; return btn(d + k, `${pic}<span>${soft(D.REWARDS[k].name)}</span>${ok ? '' : `<small>称号「${t.name}」で手に入る</small>`}`, 'tile' + (ok ? '' : ' lock'), `aria-pressed="${on}"`); };
  const uniform = k => { const ok = book.jobs.includes(k); return btn('wear:' + k, Art.solo(inJob(k)) + `<span>${ok ? soft(D.JOBS[k].name.replace('エンジニア', '')) : '？？？'}</span>`, 'tile' + (ok ? '' : ' un'), `aria-pressed="${worn === k}" ${ok ? '' : 'aria-label="まだ見つけていない進化先の服"'}`); };
  const panel = {
    wall: () => '<h2 class="sec">柄</h2>' + grid('', Object.entries(PATS).map(([k, n]) => one('pat:' + k, pat === k, Art.paper(k, room.wall), n))) + (scene ? '' : '<h2 class="sec">色</h2>' + colors(WALL_C)) + `<h2 class="sec">特別な部屋 <small>${gifts('room').filter(won).length} / ${gifts('room').length}</small></h2>` + grid('', gifts('room').map(k => gift(k, 'pat:', pat === k, Art.scene(k)))),
    floor: () => '<h2 class="sec">床</h2>' + grid('', Object.entries(Art.FLOORS).map(([k, f]) => one('floor:' + k, room.floor === k, `<i style="background:linear-gradient(90deg,${f.floor[0]} 50%,${f.floor[1]} 50%)"></i>`, f.name))),
    rug: () => '<h2 class="sec">敷物の色</h2>' + colors(RUG_C), bg: () => '<h2 class="sec">部屋のまわりの色</h2>' + colors(TINTS),
    face: () => (suit === 'ai' ? '<p class="sub pad0 lead">いまはAIエンジニアのゴーグルで、目もとが隠れています。「服」でほかの服を選ぶと見えます。</p>' : '') + '<h2 class="sec">目の形</h2>' + grid('face', EYE_N.map((n, i) => one('eye:' + i, (l.eye || 0) === i, withMe({ eye: i, glass: '' }), n))) + '<h2 class="sec">眼鏡</h2>' + grid('four face', Object.entries(GLASS).map(([k, n]) => one('glass:' + k, specs === k, withMe({ glass: k }), n))) + (specs ? '<h2 class="sec">眼鏡の縁の色</h2>' + colors(RIM_C, 'rim') : '') + '<h2 class="sec">肌の色</h2>' + colors(SKIN_C, 'skin'),
    hair: () => '<h2 class="sec">髪型</h2>' + grid('four', STYLES.map(([k, n]) => one('style:' + k, h.style === k, Art.solo(meIn(j, { look: { ...l, style: k, color: h.color } })), n))) + (Art.HATS.includes(worn ?? j) ? '<p class="sub pad0 lead">いまは帽子をかぶっています。「服」でほかの服を選ぶと、髪型がよく見えます。</p>' : '') + '<h2 class="sec">髪の色</h2>' + colors(HAIR_C),
    wear: () => '<h2 class="sec">服</h2>' + grid('four', [one('wear:', worn === null, Art.solo(inJob(j)), st.job ? '職業の服' : '新人の服'), ...WEARS.map(([k, n]) => one('wear:' + k, worn === k, Art.solo(meIn(j, { look: { ...l, ...h, wear: k, top: colorOf.wear() } })), n))]) + (worn === null ? `<p class="sub pad0 lead">${st.job ? '' : '25歳で進化すると、その職業の服に変わります。'}ほかの服を選ぶと、色も変えられます。</p>` : typeof worn === 'string' ? '' : '<h2 class="sec">服の色</h2>' + colors(TOP_C)) + `<h2 class="sec">称号の服 <small>${gifts('wear').filter(won).length} / ${gifts('wear').length}</small></h2>` + grid('', gifts('wear').map(k => gift(k, 'wear:', worn === k, Art.solo(meIn(j, { look: { ...l, ...h, wear: k } }))))) + `<h2 class="sec">進化先の服 <small>${book.jobs.length} / ${Object.keys(D.JOBS).length}</small></h2><p class="sub pad0">進化先を見つけると、その服をいつでも着られます。</p>` + grid('four', BASE.map(uniform)) + '<h2 class="sec">2段階目の服</h2>' + grid('four', NEXT.map(uniform)),
  };
  return `<header class="top"><h1>もようがえ</h1>${btn('tab:home', '部屋へ戻る', 'plain')}</header>
  ${ofMe(part) ? `<div class="room dress">${stage()}</div>` : `<div class="room">${roomView()}</div>`}
  ${(k => k ? `<p class="trial">${giftName(k)}は見本です。この画面を出ると元に戻ります。称号「${D.TITLES[D.REWARDS[k].title].name}」（${D.TITLES[D.REWARDS[k].title].note}）で手に入ります。</p>` : '')(ofMe(part) ? trial.wear : trial.room)}<div class="parts">${Object.entries(PARTS).map(([k, n]) => btn('part:' + k, n, '', `aria-pressed="${part === k}"`)).join('')}</div>${panel[part]()}`;
}
let gran = [], granT = 0; // 番台のおばあさんから聞いたこと
function home() {
  const p = S.doing(st), goal = [S.FIRST, S.MID, S.THIRD, S.LAST].find(m => st.month < m) || S.LAST, left = goal - st.month, t = st.talks[0] && D.TALKS.find(x => x.id === st.talks[0]), auto = !st.plan.length && p.a !== 'off';
  const next = st.plan.slice(S.locked(st)), view = roomView(place), here = wasOut === place, blue = here && place === 'home' && st.life.blue && !st.wait, n = st.wait || goNow() === 'gokon' || st.odd.evs.includes('glitch') || (st.odd.size >= Odd.GROW && place === 'home') ? 0 : st.talks.length, to = wasOut, spotName = { home: '家', work: '職場', out: 'おでかけ先' };
  const absent = here ? '' : btn('go:' + to, `<b>${wasOut === 'out' ? `今日は、${Life.PLACES[goNow()].name}に出かけているようです。` : wasOut === 'work' ? '今日は出社しているようです。' : lateNow() && place === 'work' ? 'もうみんな帰ったようです。' : '今日は家にいるようです。'}</b><span>${spotName[wasOut]}を見に行く${n ? `<em>独り言 ${n}件</em>` : ''}</span>`, 'absent');
  const where = `<div class="where" role="group" aria-label="見る場所">${btn('go:home', '家', '', `aria-pressed="${place === 'home'}"`)}${btn('go:work', '職場', '', `aria-pressed="${place === 'work'}"`)}${wasOut === 'out' ? btn('go:out', '外', '', `aria-label="おでかけ先" aria-pressed="${place === 'out'}"`) : ''}</div>`;
  return `<div class="room${Odd.broken(st, 'room') ? ' flip' : ''}"><header class="hud"><div><h1>${esc(st.name)}</h1><p>${jobName()}</p></div><div><p>${st.odd.evs.includes('monday') ? '月曜日の朝' : when(st.month)}</p><p>月給 ${Odd.broken(st, 'pay') ? '−1円' : yen(st.salary)}</p></div></header>${view}${place === 'work' && Art.granny(st, p.a, lateNow()) ? btn('granny', '', 'granny' + (gran.length ? '' : ' hint1'), 'aria-label="番台のおばあさんに話しかける"') : ''}${absent}${where}${here && chat && !st.wait ? `<p class="bubble say" role="status">${esc(chat.say)}</p>` : blue ? `<p class="bubble mono">${BLUE[st.kind]}</p>` : here && t && n ? btn('listen', esc(Mutter.text(t, st.kind)), 'bubble mono', 'aria-label="独り言を聞く：' + esc(Mutter.text(t, st.kind)) + '"') : ''}${here && !blue && !chat && n > 1 ? `<span class="more">ほかに${st.talks.length - 1}件</span>` : ''}${place === 'home' ? btn('tab:deco', Art.icon('paint') + 'もようがえ', 'tintb') : ''}</div>
  ${chatBar(here)}${purse()}${oddCard()}${lifeCard()}${meetCard()}${offerCard()}<section class="now"><div class="row"><h2>${Art.icon(p.go ? 'go' : p.a)}${planName(p)}</h2><span id="left">${st.wait ? '' : leftText()}</span></div>${bar(st.prog * 100, 'prog')}
  ${st.life.blue ? `<p class="warn">失恋で、仕事が手につきません。あと${st.life.blue}か月、伸びが半分です。</p>` : ''}${auto ? '<p class="warn">予定がないので、自分で考えて動いています。伸びは6割です。</p>' : next.length ? `<p class="sub">次は${next.map(planName).slice(0, 2).join('、')}${next.length > 2 ? `、ほか${next.length - 2}つ` : ''}</p>` : '<p class="sub">この次の予定は、まだありません。</p>'}
  ${btn('tab:grow', st.plan.length >= S.PLAN ? '予定を見る' : '予定を入れる', 'go')}</section>
  <dl class="facts"><div><dt>ストレス</dt><dd>${stressWord(st.stress)}${bar(st.stress, st.stress >= 80 ? 'hot' : 'str')}</dd></div><div><dt>${{ [S.FIRST]: '25歳の進化', [S.MID]: '28歳の節目', [S.THIRD]: '31歳の進化', [S.LAST]: '34歳の結果' }[goal]}まで</dt><dd>${st.wait === 'end' ? '到達' : `あと${left}か月<small>実時間で約${left * 2 >= 48 ? Math.round(left / 12 * 10) / 10 + '日' : left * 2 + '時間'}</small>`}</dd></div></dl>
  ${goalCard()}${st.month >= S.MID && st.month < S.THIRD && !st.wait ? forkCard() : st.month >= 6 && st.month < S.MID && !st.wait ? `<p class="hint"><b>最近の様子</b>${D.JOBS[S.rank(st)[0]].hint}。</p>` : ''}
  ${st.wait ? `<div class="pad">${btn('next', { end: '12年間の結果を見る', mid: '28歳までの結果を見る' }[st.wait] || '続きへ進む', 'go')}</div>` : `<div class="test"><p>お試し用：待たずに時間を進める</p><div>${btn('skip:1', '1か月', 'plain')}${btn('skip:6', '6か月', 'plain')}</div></div>`}`;
}
function forkCard() { // 31歳の分かれ道。28歳から、どちらの分野を多く学んでいるか
  const l = S.branches(st), max = Math.max(12, ...l.map(x => x.n));
  return `<section class="hint fork"><b>31歳で、どちらかに進みます</b>${l.map(x => `<div><p>${book.jobs.includes(x.id) ? D.JOBS[x.id].name : '？？？'}<small>${catNames(x.id)}を多く学ぶ</small></p>${bar(x.n / max * 100)}<span>${x.n}か月</span></div>`).join('')}</section>`;
}
function forecast() { // 予定どおり進んだときのストレス
  let x = st.stress, max = x; for (const p of st.plan) { x = Math.max(0, x + S.strain(st, p.a, p.o, p.go)); max = Math.max(max, x); } return { x, max };
}
function grow() {
  const f = forecast(), full = st.plan.length >= S.PLAN, stop = full || !!st.wait, A = D.ACTS[act];
  const lock = S.locked(st), row = (p, i) => `<li data-i="${i}" class="${i < lock ? 'on' : 'mv'}"><time>${i < lock ? 'いま' : `${(st.month + st.off + i + 3) % 12 + 1}月`}</time>${Art.icon(p.go ? 'go' : p.a)}<span><b>${p.go ? Life.PLACES[p.go].name : D.ACTS[p.a].name}${p.o ? '<em class="off">出社</em>' : ''}</b>${p.s ? `<small>${D.SKILLS[p.s].name}</small>` : ''}</span>${i < lock ? '' : btn('cut:' + i, '×', 'x', `aria-label="${planName(p)}を予定から外す"`) + btn('grip:' + i, Art.icon('grip'), 'grip', `aria-label="${planName(p)}を動かす。上下の矢印キーでも動かせます"`)}</li>`;
  const go = S.canGo(act), way = go ? `<h2 class="sec">どこで？</h2><div class="acts ways">${[[0, '在宅', '自分のペースで進める'], [1, '出社', `伸び+${Math.round((S.OFFICE.up - 1) * 100)}%。ストレスも+${S.OFFICE.stress}`]].map(([k, n, s]) => btn('way:' + k, `<span><b>${n}</b><small>${s}</small></span>`, 'act', `aria-pressed="${office === !!k}"`)).join('')}</div>` : '';
  const free = S.PLAN - st.plan.length, slots = st.plan.map(row).join('') + (free ? `<li class="empty">${st.plan.length ? `あと${free}か月分、入れられます` : '下から選ぶと、ここに上から順に並びます'}</li>` : '');
  const need = st.offer ? st.offer.need.filter(s => !S.mastered(st, s)) : [], of = c => Object.keys(D.SKILLS).filter(s => D.SKILLS[s].cat === c), list = of(cat);
  const seen = s => S.open(st, s) || book.skills.includes(s); // 選べるものと、前に育てた人が習得したものだけ名前を見せる
  const themes = `<div class="cats">${Object.entries(D.CATS).map(([c, [name]]) => btn('cat:' + c, `<b><i style="background:${Art.CATC[c]}"></i>${name}</b><small>${of(c).filter(s => S.mastered(st, s)).length}/${of(c).length}${need.some(s => D.SKILLS[s].cat === c) ? '<em class="want">依頼</em>' : ''}</small>`, 'cat', `aria-pressed="${cat === c}"`)).join('')}</div>`
    + `<div class="themes">${list.map(s => { const k = D.SKILLS[s], ok = S.open(st, s), xp = Math.min(1, (st.xp[s] || 0) / D.MASTER) * 100; return ok ? btn('add:' + s, `<b>${k.name}${S.mastered(st, s) ? '<em>習得</em>' : need.includes(s) ? '<em class="want">依頼</em>' : ''}</b><small>${Object.keys(k.s).map(x => D.STATS[x]).join('・')}</small>${bar(xp)}`, 'theme', stop ? 'disabled' : '') : `<div class="theme lock"><b>${seen(s) ? k.name : '？？？'}</b><small>${seen(k.by) ? `${D.SKILLS[k.by].name}を習得すると選べる` : 'この分野のどれかの「？？？」を習得すると選べる'}</small></div>`; }).join('')}</div>`;
  return `<header class="top"><h1>育成</h1><p class="age">1つにつき1か月（2時間）</p></header>
  <section class="plan"><h2>予定 <small>上から順に進みます${st.plan.length > 2 ? '。つかんで入れ替えられます' : ''}</small></h2><ol>${slots}</ol><p class="${f.max >= 100 ? 'warn' : 'sub'}">${f.max >= 100 ? 'このままだと途中で限界を迎え、2か月休むことになります。休憩を入れてください。' : `予定が終わるころのストレス：${stressWord(f.x)}（${Math.round(f.x)}）`}</p></section>
  <h2 class="sec">何をする？</h2><div class="acts">${Object.entries(D.ACTS).map(([k, a]) => btn('act:' + k, `${Art.icon(k)}<span><b>${a.name}</b><small>${a.up}</small></span>`, 'act', `aria-pressed="${act === k}"`)).join('')}</div>
  ${act === 'rest' ? restView(stop, full) : `${way}<h2 class="sec">題材は？</h2><p class="sub pad0">${full ? '予定がいっぱいです。外すと入れられます。' : `押すと「${A.name}」の予定に入ります。ストレスは${Math.round(S.strain(st, act, go && office))}増えます。`}${st.prev === act && st.same >= 2 ? ' 同じ行動が続いていて、伸びが鈍っています。' : ''}</p>${themes}`}`;
}
function restView(stop, full) { // 休憩は、家で休むか、出かけるか
  const row = (d, icon, name, note, no, st_) => btn(d, `${icon}<span><b>${name}</b><small>${no || note}</small><small>${st_}</small></span>`, 'act', stop || no ? 'disabled' : ''), s = x => `ストレス −${Math.abs(Math.round(x))}`;
  return `<h2 class="sec">どう過ごす？ <small>貯金 ${yen(st.money)}</small></h2><p class="sub pad0">${full ? '予定がいっぱいです。外すと入れられます。' : '押すと、予定に入ります。お金は、その月が終わるときに貯金から出ます。'}</p><div class="acts rest">${row('add:', Art.icon('rest'), '家で休む', st.life.love ? '恋人が部屋に来る' : 'いちばん休まる', '', s(S.strain(st, 'rest')))}${Object.entries(Life.PLACES).filter(([k]) => k === 'date' ? st.life.love : k === 'gokon' ? !st.life.love : true).map(([k, p]) => row('out:' + k, Art.icon('go'), p.name, p.note, S.canOut(st, k), `${p.pay ? yen(p.pay) : '無料'}・${s(p.stress)}`)).join('')}</div>${st.life.like && !st.life.love ? `<div class="pad">${btn('meetset', '合コンで出会う人を変える', 'link')}</div>` : ''}`;
}
function radar(now, old) {
  const ks = Object.keys(D.CATS), max = Math.max(...Object.values(now)) > 50 ? 100 : 50, R = 92, pt = (i, v) => { const a = -Math.PI / 2 + i * 2 * Math.PI / ks.length; return [(Math.cos(a) * v).toFixed(1), (Math.sin(a) * v).toFixed(1)]; };
  return `<svg class="radar" viewBox="-160 -128 320 250" role="img" aria-label="${ks.map(k => D.CATS[k][0] + Math.round(now[k])).join('、')}"><image href="${Art.radar(ks.map(k => now[k]), old && ks.map(k => old[k]), max)}" x="-160" y="-128" width="320" height="250"/>${ks.map((k, i) => { const [x, y] = pt(i, R + 20); return `<text x="${x}" y="${y}" text-anchor="${Math.abs(x) < 12 ? 'middle' : x > 0 ? 'start' : 'end'}" dx="${Math.abs(x) < 12 ? 0 : x > 0 ? -8 : 8}" dy="5" font-size="15" fill="#352a48">${D.CATS[k][0]}</text>`; }).join('')}</svg>`;
}
function status() {
  const c = S.cats(st), got = Object.keys(st.xp).filter(s => S.mastered(st, s));
  return `<header class="top"><div><h1>ステータス</h1><p>${esc(st.name)}・${D.MAJORS[st.major].name}・${jobName()}</p></div><p class="age">${when(st.month)}</p></header>
  <section class="card">${radar(c, st.snaps[0].cats)}<p class="sub mid">点線は入社したとき</p></section>
  <section class="card">${Object.entries(D.CATS).map(([k, [name, ks]]) => `<details><summary><i style="background:${Art.CATC[k]}"></i><b>${name}</b>${bar(c[k])}<span>${Math.round(c[k])}</span></summary>${ks.map(x => `<p class="stat"><span>${D.STATS[x]}</span>${bar(st.stats[x])}<span>${Math.round(st.stats[x])}</span></p>`).join('')}</details>`).join('')}</section>
  ${selfView()}${nature()}${lifeStatus()}${people()}
  <h2 class="sec">習得したスキル <small>${got.length}個</small></h2><p class="tags">${got.length ? got.map(s => `<span style="border-color:${Art.CATC[D.SKILLS[s].cat]}">${D.SKILLS[s].name}</span>`).join('') : '同じ題材を3か月ほど続けると、習得できます。'}</p>
  <h2 class="sec">成長履歴 <small>月給${yen(st.salary)}・依頼の成功 ${st.jobs.ok}回</small></h2><ol class="log">${st.log.slice().reverse().map(l => `<li><time>${when(l.m)}</time>${l.text}</li>`).join('')}</ol>
  <div class="pad">${sure ? `<p class="warn">${esc(st.name)}の記録が消えます。図鑑は残ります。</p>${btn('wipe', '消して最初から始める', 'danger')}${btn('keep', 'やめる', 'plain wide')}` : btn('ask', '最初からやり直す', 'plain wide')}</div>`;
}
function zukan() {
  const sec = (name, list, k) => `<h2 class="sec">${name} <small>${book[k].length} / ${Object.keys(list).length}</small></h2>`;
  return `<header class="top"><h1>図鑑</h1><p class="age">次の人にも引き継ぐ</p></header>
  ${[['進化先', BASE], ['2段階目の進化先', NEXT]].map(([h, ks]) => `<h2 class="sec">${h} <small>${ks.filter(k => book.jobs.includes(k)).length} / ${ks.length}</small></h2><div class="jobs">${ks.map(k => { const j = D.JOBS[k], ok = book.jobs.includes(k); return `<div class="${ok ? '' : 'un'}">${Art.solo(st ? inJob(k) : { job: k, hair: 0 }, ok ? j.name : 'まだ見つけていない進化先')}<b>${ok ? j.name : '？？？'}</b>${ok ? `<small>${j.note}</small>` : j.from && book.jobs.includes(j.from) ? `<small>${D.JOBS[j.from].name}から、${catNames(k)}を多く学ぶ</small>` : ''}</div>`; }).join('')}</div>`).join('')}
  ${[['28歳の称号', false], ['34歳の称号', true]].map(([h, late]) => { const l = Object.entries(D.TITLES).filter(([, t]) => !!t.late === late); return `<h2 class="sec">${h} <small>${l.filter(([k]) => book.titles.includes(k)).length} / ${l.length}</small></h2><ul class="list">${l.map(([k, t]) => book.titles.includes(k) ? `<li><b>${t.name}</b><small>${t.note}${giftOf(k) ? '。ごほうびは' + giftName(giftOf(k)) : ''}</small></li>` : '<li class="un">？？？</li>').join('')}</ul>`; }).join('')}
  <h2 class="sec">34歳の春 <small>${book.ends.length} / ${Object.keys(Life.ENDS).length}</small></h2><ul class="list">${Object.entries(Life.ENDS).map(([k, e]) => book.ends.includes(k) ? `<li><b>${e.name}</b><small>${e.how}</small></li>` : '<li class="un">？？？</li>').join('')}</ul>
  <h2 class="sec">付き合った人 <small>${book.loves.length} / ${Object.keys(Life.LOVERS).length * 2}</small></h2><ul class="list">${Object.keys(Life.LOVERS).flatMap(k => ['w', 'm'].map(s => book.loves.includes(k + s) ? `<li>${Life.LOVERS[k][s].name}さん（${Life.LOVERS[k].job}）</li>` : '<li class="un">？？？</li>')).join('')}</ul>
  <h2 class="sec">職場の人との出来事 <small>${book.meets.length} / ${D.MEETS.length}</small></h2>${Object.entries(D.PEOPLE).map(([k, p]) => `<section class="card who">${face(k)}<div><b>${p.name}さん</b><small>${p.role}。${p.note}</small></div></section><ul class="list">${D.MEETS.filter(m => m.who === k).map(m => book.meets.includes(m.id) ? `<li>${m.title}</li>` : '<li class="un">？？？</li>').join('')}</ul>`).join('')}
  ${book.dreams.length ? `<h2 class="sec">変な夢 <small>${book.dreams.length} / ${Object.keys(Odd.DREAMS).length}</small></h2><ul class="list">${Object.entries(Odd.DREAMS).map(([k, n]) => book.dreams.includes(k) ? `<li>${n}</li>` : '<li class="un">？？？</li>').join('')}</ul>` : ''}
  ${sec('独り言', D.TALKS, 'talks')}<ul class="list">${D.TALKS.map(t => book.talks.includes(t.id) ? `<li>「${esc(Mutter.text(t, book.said[t.id]))}」</li>` : `<li class="un">？？？${t.rare ? '（めずらしい）' : ''}</li>`).join('')}</ul>
  ${sec('スキル', D.SKILLS, 'skills')}<p class="tags">${Object.entries(D.SKILLS).map(([k, s]) => book.skills.includes(k) ? `<span style="border-color:${Art.CATC[s.cat]}">${s.name}</span>` : '<span class="un">？？？</span>').join('')}</p>
  ${book.grads.length ? `<h2 class="sec">育てた人 <small>${book.grads.length}人</small></h2><ul class="list">${book.grads.slice().reverse().map(g => `<li><b>${esc(g.name)}</b><small>${g.end ? Life.ENDS[g.end].name + '・' : ''}${g.title2 ? '34歳・' + D.TITLES[g.title2].name + '・' : '28歳・'}${D.TITLES[g.title].name}・${D.JOBS[g.job].name}${g.salary ? '・月給' + yen(g.salary) : ''}</small></li>`).join('')}</ul>` : ''}`;
}
const TABS = { home: 'ホーム', grow: '育成', status: 'ステータス', zukan: '図鑑' };
function draw(top) {
  if (tab !== 'deco') endTrial();
  if (iv) return interview(); nav.hidden = false;
  const a = document.activeElement, key = a && a.dataset && main.contains(a) ? a.dataset.do : null, open = top ? [] : [...main.querySelectorAll('details')].map(d => d.open);
  main.innerHTML = { home, grow, status, zukan, shop, deco }[tab](); Art.paint();
  main.querySelectorAll('details').forEach((d, i) => d.open = !!open[i]);
  nav.innerHTML = Object.entries(TABS).map(([k, n]) => btn('tab:' + k, Art.icon(k) + n, '', tab === k || ((tab === 'shop' || tab === 'deco') && k === 'home') ? 'aria-current="page"' : '')).join('');
  if (tab === 'home' && Odd.broken(st, 'text')) garble();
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
  ${r.went.length ? `<h3>おでかけ</h3><ul class="list">${r.went.map(w => `<li>${wentText(w)}</li>`).join('')}</ul>` : ''}${r.healed ? '<p class="got">失恋から、立ち直りました。</p>' : ''}${Odd.first(st) ? `<p class="got">${Odd.TITLES[Odd.first(st)]}。</p>` : ''}${Life.first(st) ? `<p class="got">${lifeTitle()}。</p>` : ''}
  ${r.skills.length ? `<h3>習得したスキル</h3><p class="tags">${r.skills.map(s => `<span style="border-color:${Art.CATC[D.SKILLS[s].cat]}">${D.SKILLS[s].name}</span>`).join('')}</p>` : ''}${r.opened.length ? `<p class="sub">新しく選べる題材：${r.opened.map(s => `${D.SKILLS[s].name}（${D.CATS[D.SKILLS[s].cat][0]}）`).join('、')}</p>` : ''}
  ${r.kind ? `<p class="got">最近、「${D.NATURES[st.kind].name}」になってきたようです。</p>` : ''}${r.missed ? `<p class="warn">${D.CLIENTS[r.missed.client].name}からの依頼は、期限が過ぎました。</p>` : ''}${st.meet ? `<p class="got">${calls(meetOf(st.meet))}。</p>` : ''}${st.offer && !st.wait ? `<p class="got">${D.CLIENTS[st.offer.client].name}から、依頼が届いています。</p>` : ''}
  ${btn('next', st.wait ? '続きへ進む' : '部屋へ戻る', 'go')}`);
}
const wentText = w => w.say || { poor: 'お金が足りず、出かけるのをやめて家で休んだ', live: 'ライブに行った。声がかれるまで歌った', walk: '川沿いを散歩した。風が気持ちよかった' }[w.go];
function jobView(r) {
  const c = D.CLIENTS[r.client].name;
  show(`<div class="endhead${r.ok ? '' : ' ng'}"><p>${c}からの依頼</p><h2>${r.ok ? '成功！' : 'うまくいかなかった'}</h2>${Art.solo(meIn(st.job, { face: r.ok ? 'happy' : 'tired' }), jobName())}</div>
  ${r.ok ? `<p class="pay">月給 <span>${yen(r.from)}</span><b>${yen(r.to)}</b></p><p class="mid">「またお願いしますね」と、${c}の人が笑った。</p>` : '<p class="mid">最後まで形にできなかった。ストレスが20増えた。</p><p class="mid sub">足りない題材を習得してから挑むと、成功しやすくなります。</p>'}${btn('next', '部屋へ戻る', 'go')}`);
}
function evolveView() {
  const o = inJob(st.job), had = [...book.titles], r = S.evolve(st), found = !book.jobs.includes(r.to), third = st.month === S.THIRD; if (st.wait === 'mid') st.gift = !had.includes(st.title); save(); const j = D.JOBS[r.to], same = r.from === r.to, n = inJob(r.to, { face: 'happy' });
  show(`<p class="before">${esc(st.name)}、${r.age}歳の春。</p><div class="stage"><div class="old">${Art.solo(o)}</div><div class="new">${Art.solo(n, j.name)}</div></div>
  <div class="after"><p>${third ? '2段階目の進化' : same ? 'この道で、一人前になった' : r.from ? '別の道が開けた' : '進化した'}</p><h2>${j.name}</h2><p class="say">「${j.line}」</p><p>${j.note}</p>${found ? '<p class="sub">ごほうび：この服を、「もようがえ」でいつでも着られるようになりました。</p>' : st.look && st.look.wear != null ? '<p class="sub">この服は、「もようがえ」で着られます。</p>' : ''}${btn('next', st.wait === 'turn' ? '次の3年を決める' : '28歳までの結果を見る', 'go')}</div>`, 'evolve');
}
function turnView() {
  const b = D.CATS[D.JOBS[st.job].cat][0];
  show(`<p class="sub">${ageOf(st.month)}歳、4月・${jobName()}</p><h2>次の3年を、どう過ごす？</h2><p>選ぶと、${ageOf(st.month) + 3}歳まで続きます。${st.path.length ? '前の3年の効果は、ここで終わります。' : ''}</p><div class="opts">${S.turns(st).map(k => [k, D.TURNS[k]]).map(([k, t]) => btn('turn:' + k, `<b>${t.name}</b><small>${t.note}${t.special ? `（${b}）` : ''}</small>`, 'opt')).join('')}</div>`);
}
const grad = () => { if (st.kept) return; st.kept = true; book.grads.push({ name: st.name, title: st.title, title2: st.title2, job: st.job, salary: st.salary, end: st.wait === 'end' ? Life.ending(st).end : null }); if (st.wait === 'end') { const e = Life.ending(st).end; if (!book.ends.includes(e)) book.ends.push(e); } save(); };
function endView(leaving) { // 28歳の節目（mid）と、34歳の結果（end）
  const last = st.wait === 'end', gk = !last && st.gift && giftOf(st.title), t = D.TITLES[last ? st.title2 : st.title], c = S.cats(st), n = Object.values(st.count).reduce((a, b) => a + b, 0), got = Object.keys(st.xp).filter(s => S.mastered(st, s)), top = Object.entries(st.count).sort((a, b) => b[1] - a[1]);
  if (last) grad(); const spring = last && Life.ending(st); if (leaving) return show(`<h2>28歳で終えますか？</h2><p>${esc(st.name)}の記録はここまでになり、続きは遊べません。図鑑は残ります。</p>${btn('stayHere', 'やめる', 'go')}${btn('retire', '終えて、もう1人育てる', 'plain wide')}`);
  show(`${spring ? `<div class="endhead"><p>34歳の春</p><h2>${spring.name}</h2>${Art.still(spring.end, st, spring.big)}</div><p>${spring.text}</p>${spring.also.map(t => `<p>${t}</p>`).join('')}${spring.dream ? '<p class="got">思い描いていた夢が、かなった。</p>' : ''}` : ''}<div class="endhead"><p>${last ? 34 : 28}歳の${esc(st.name)}は、こう呼ばれている</p><h2>${t.name}</h2>${Art.solo(meIn(st.job, { face: 'happy' }), jobName())}<p><b>${jobName()}</b></p></div>
  <p class="mid">${t.note}</p>${last ? `<h3>歩いてきた道</h3><ol class="log">${st.log.filter(l => /になった$|と呼ばれるように/.test(l.text) && !/月給/.test(l.text) || Object.values(D.TURNS).some(x => x.log === l.text)).map(l => `<li><time>${ageOf(l.m)}歳</time>${l.text}</li>`).join('')}</ol>` : ''}${gk ? `<div class="gift"><p>ごほうび</p>${D.REWARDS[gk].kind === 'room' ? Art.scene(gk) : Art.solo(inJob(st.job, { look: { ...st.look, ...myHair(), wear: gk } }))}<p>${giftName(gk)}<br>を手に入れた</p>${D.REWARDS[gk].kind === 'room' ? btn('live:' + gk, 'この部屋に引っ越す', 'plain') : '<p class="sub">「もようがえ」で着られます。</p>'}</div>` : ''}<p class="pay">月給 <b>${yen(st.salary)}</b></p><p class="mid sub">依頼の成功 ${st.jobs.ok}回、失敗 ${st.jobs.ng}回</p><h3>${last ? 12 : 6}年間の過ごし方</h3>${top.map(([k, v]) => `<p class="stat"><span>${D.ACTS[k].short}</span>${bar(v / n * 100)}<span>${v}か月</span></p>`).join('')}${st.life.out ? `<p class="stat"><span>おでかけ</span>${bar(st.life.out / n * 100)}<span>${st.life.out}か月</span></p>` : ''}
  ${radar(c, st.snaps[0].cats)}<h3>習得したスキル ${got.length}個</h3><p class="tags">${got.map(s => `<span style="border-color:${Art.CATC[D.SKILLS[s].cat]}">${D.SKILLS[s].name}</span>`).join('') || 'なし'}</p>
  ${last ? `<h3>一緒に働いた人の言葉</h3>${Object.entries(D.PEOPLE).map(([k, p]) => `<div class="who">${face(k)}<div><b>${p.name}さん</b><small>${S.bondOf(st, k)}</small><p>${p.last[st.bond[k] >= 60 ? 1 : 0]}</p></div></div>`).join('')}` : ''}
  <p class="sub">図鑑：進化先 ${book.jobs.length}/${Object.keys(D.JOBS).length}、称号 ${book.titles.length}/${Object.keys(D.TITLES).length}、独り言 ${book.talks.length}/${D.TALKS.length}</p>${last ? btn('again', 'もう1人育てる', 'go') + btn('toBook', '図鑑を見る', 'plain wide') : '<p class="mid sub">31歳には、2段階目の進化が待っています。</p>' + btn('goOn', '34歳まで続ける', 'go') + btn('quit', '28歳で終える', 'plain wide')}`);
}
function next() { hide(); draw(); if ((st.wait === 'evolve' || st.wait === 'end') && !st.kept) { if (st.meet) return meetView(); if (Life.first(st)) return lifeView(); if (Odd.first(st)) return oddView(); } if (st.wait === 'evolve') evolveView(); else if (st.wait === 'turn') turnView(); else if (st.wait) endView(); }
function after(r) { // 時間が進んだあと
  if (place === 'out' && whereNow() !== 'out') place = 'home'; save(); draw(); if (!r.months) return; if (r.months > 1 || r.burn) return reportView(r);
  if (st.wait) return next(); toast(`${when(st.month)}になった<br>${r.went.length ? wentText(r.went[0]) + '<br>' : ''}${r.healed ? '<b>失恋から立ち直った</b><br>' : ''}${r.odd.length ? `<b>${Odd.TITLES[r.odd[0]]}</b><br>` : ''}${r.life.length ? `<b>${lifeTitle()}</b><br>` : ''}${chips(r.up, 3)}${r.skills.length ? `<br><b>${D.SKILLS[r.skills[0]].name}を習得！</b>` : ''}${r.opened.length ? `<br>新しい題材：<b>${r.opened.map(s => D.SKILLS[s].name).join('、')}</b>` : ''}${r.kind ? `<br><b>「${D.NATURES[r.kind].name}」になってきた</b>` : ''}${r.meet ? `<br><b>${calls(meetOf(r.meet))}</b>` : ''}${r.offer ? '<br><b>依頼が届いた！</b>' : r.missed ? '<br>依頼の期限が過ぎた' : ''}`);
}
function tick() {
  if (!st || iv || drag || !over.hidden) return; const r = S.advance(st, Date.now());
  if (r.months) return after(r); if (tab === 'home' && whereNow() !== wasOut) return follow(); const l = $('#left'), b = $('.prog i'); if (l && !st.wait) l.textContent = leftText(); if (b) b.style.width = st.prog * 100 + '%';
}
const follow = () => { if (place === 'out' && whereNow() !== 'out') place = 'home'; draw(); };
const start = () => { iv = { step: 0, name: '', hair: 0 }; draw(true); };
const seeTop = () => scrollTo({ top: 0, behavior: 'smooth' }); // 下の方で選んだとき、変わった姿を見せる
const DO = {
  granny() { const r = $('.room'), t = Granny.say(st, new Date().getHours(), gran); r.querySelector('.gsay')?.remove(); r.insertAdjacentHTML('beforeend', `<p class="gsay" role="status">${esc(t)}</p>`); r.querySelector('.granny').classList.remove('hint1'); Art.wave(); Art.paint(); clearTimeout(granT); granT = setTimeout(() => $('.gsay')?.remove(), 6000); },
  iv() { iv.step = 1; draw(true); }, hair(h) { iv.name = $('#name').value; iv.hair = +h; draw(); $(`[data-do="hair:${h}"]`).focus(); },
  named() { const v = $('#name').value.trim(); if (!v) { toast('名前を入れてください'); $('#name').focus(); return; } if (!iv.sex) { toast('性別を選んでください'); $('[data-do="sex:w"]').focus(); return; } iv.name = v; iv.step = 2; draw(true); },
  major(k) { iv.major = k; iv.step = 3; draw(true); }, past(k) { iv.past = k; iv.step = 4; draw(true); }, nature(k) { iv.nature = k; iv.step = 5; draw(true); },
  hired() { st = S.fresh({ name: iv.name, sex: iv.sex, hair: iv.hair, major: iv.major, past: iv.past, nature: iv.nature }, Date.now(), Math.random() * 2 ** 31); iv = null; tab = 'home'; act = 'code'; place = isOut() ? 'work' : 'home'; save(); draw(true); },
  chat() { chat = { asked: [], now: Chat.picks(st), say: Chat.hello(st) }; if (st.changed) { delete st.changed; save(); } draw(); main.querySelector('.chatbar button').focus({ preventScroll: true }); }, bye() { chat = null; draw(); main.querySelector('.chatbar button').focus({ preventScroll: true }); },
  say(k) { chat.say = Chat.answer(st, k, { doing: Art.now(), h: new Date().getHours() }, chat.say); chat.asked.push(k); chat.now = Chat.picks(st, chat.asked); draw(); main.querySelector('.chatbar button').focus({ preventScroll: true }); const eased = S.chat(st, k); save(); if (eased) { toast('<span class="chip">話せてほっとした　ストレス −3</span>'); } },
  tab(k) { chat = null; const t = tab === 'deco' && k !== 'deco' && endTrial(); tab = k; sure = false; draw(true); if (t) toast('見本を元に戻しました'); }, act(k) { act = k; draw(); }, cat(k) { cat = k; draw(); },
  add(s) { if (S.add(st, act, s, office)) { save(); draw(); toast(`${planName({ a: act, s: act === 'rest' ? '' : s })}${office && S.canGo(act) ? 'を、出社して進める' : 'を'}予定に入れた`); } }, cut(i) { S.cut(st, +i); save(); draw(); },
  learn(s) { tab = 'grow'; cat = D.SKILLS[s].cat; if (act === 'rest') act = 'code'; draw(true); const e = $(`[data-do="add:${s}"]`); if (e) { e.scrollIntoView({ block: 'center' }); e.focus({ preventScroll: true }); } },
  buy(k) { if (!S.buy(st, k)) return; save(); Art.arrive(k); draw(); scrollTo({ top: 0, behavior: 'smooth' }); toast(`<b>${D.FURN[k].name}</b>が部屋に届いた<br>${D.FURN[k].note}`); },
  part(k) { part = k; draw(); }, color(v) { const [k, c] = v.split(':'); setColor(k, c); draw(); }, eye(i) { st.look = { ...st.look, eye: +i }; save(); draw(); }, glass(k) { st.look = { ...st.look, glass: k }; save(); draw(); }, pat(k) { if (D.REWARDS[k] && !won(k)) { tryOut(k); draw(); seeTop(); return; } setRoom({ pat: k }); draw(); if (D.REWARDS[k]) seeTop(); }, floor(k) { setRoom({ floor: k }); draw(); },
  style(k) { st.look = { ...st.look, style: +k }; save(); draw(); }, wear(k) {
    if (D.JOBS[k] && !book.jobs.includes(k)) { toast('まだ見つけていない進化先の服です'); return; } if (D.REWARDS[k] && !won(k)) { tryOut(k); draw(); seeTop(); return; }
    trial.wear = null; st.look = { ...st.look, wear: k === '' ? null : D.JOBS[k] || D.REWARDS[k] ? k : +k }; save(); draw(); if (D.JOBS[k] || D.REWARDS[k]) seeTop();
  },
  live(k) { setRoom({ pat: k }); $('.gift').innerHTML = `<p><b>${D.REWARDS[k].name}</b>に引っ越しました</p>`; },
  way(k) { office = k === '1'; draw(); }, go(k) { chat = null; place = k; draw(); }, grip() {}, take() { const r = S.take(st); if (!r) return; save(); draw(); jobView(r); }, pass() { S.pass(st); save(); draw(); toast('依頼を見送った'); },
  listen() { const t = S.listen(st); if (!t) return; book.said[t.id] = st.kind; save(); // 図鑑には、最後に聞いた言い方で載る
    draw(); toast(`${chips(t.d)}${t.st ? `<span class="chip ${t.st > 0 ? 'down' : ''}">ストレス ${t.st > 0 ? '+' : '−'}${Math.abs(t.st)}</span>` : ''}`); },
  skip(n) { S.advance(st, Date.now()); const r = S.advance(st, st.t + n * S.MONTH); st.t = Date.now(); after(r); },
  feeder() { if (!S.buyFeeder(st)) return; save(); Art.arrive('feeder'); draw(); feedView(); }, feedset() { feedView(); }, feed(n) { const t = Odd.feed(st, +n); if (!t) return; save(); hide(); draw(); toast(t); if (st.wait) next(); },
  odd() { if (Odd.first(st)) oddView(); }, guess(i) { const r = Odd.answer(st, +i); if (!r) return; dreamt('giant'); save(); draw(); wokeView(r); }, hit() { hitView(); }, spend(i) { const r = Odd.spend(st, +i); if (!r) return; if (r.done) dreamt('monday'); save(); draw(); r.done ? wokeView(r) : mondayView(r.say); }, real(i) { const r = Odd.pickReal(st, +i); if (!r) return; if (r.done) dreamt('many'); save(); draw(); r.done ? wokeView(r) : manyView(r.say, r.ok); }, repair(i) { const r = Odd.repair(st, +i); if (!r) return; if (r.done) dreamt('glitch'); save(); draw(); r.done ? wokeView(r) : fixView(r.say, r.ok); }, wake() { const r = Odd.hit(st); if (!r) return; dreamt('pair'); save(); draw(); wokeView(r); },
  life() { if (Life.first(st)) lifeView(); }, love(i) { const r = Life.start(st, +i); if (!r) return; save(); draw(); if (r.none) { hide(); if (st.wait) next(); return; } loveView(r); }, answer(i) { const r = S.lifeReply(st, +i); if (!r) return; r.say = Voices.life(r.id, r.love, +i, st.kind, r.t); save(); draw(); answerView(r); },
  goal() { goalView(); }, dream(k) { st.life.goal = k; save(); hide(); draw(); toast(`34歳の春の夢：<b>${Life.ENDS[k].name}</b>`); }, like(k) { st.life.like = k; save(); hide(); if (toGokon) DO.out('gokon'); else { draw(); toast('次の合コンから変わります'); } },
  sex(k) { if (iv) { iv.name = $('#name').value; iv.sex = k; draw(); $(`[data-do="sex:${k}"]`).focus(); return; } st.sex = k; save(); likeView(); }, meetset() { toGokon = false; sexView(); },
  out(k) { if (k === 'gokon' && (!st.sex || !st.life.like)) { toGokon = true; return st.sex ? likeView() : sexView(); } if (S.add(st, 'rest', '', 0, k)) { save(); draw(); toast(`${Life.PLACES[k].name}を予定に入れた`); } },
  meet() { if (st.meet) meetView(); }, later() { hide(); draw(); }, reply(i) { const r = S.reply(st, +i); if (!r) return; r.aside = Voices.aside(st, r.m); save(); draw(); replyView(r); },
  next, turn(k) { S.turn(st, k, Date.now()); const moved = Art.OFFICES[k], out = isOut(); save(); hide(); tab = 'home'; if (moved) place = out ? 'work' : 'home'; draw(true); toast(st.log[st.log.length - 1].text + (moved ? out ? '<br>今日から、新しい職場です' : '<br>「職場」も新しくなりました' : '')); if (!st.life.goal) goalView(); },
  ask() { sure = true; draw(); }, keep() { sure = false; draw(); }, wipe() { sure = false; st = null; try { localStorage.removeItem(KEY); } catch { /* なし */ } start(); },
  goOn() { if (st.kept) { const i = book.grads.map(g => g.name).lastIndexOf(st.name); if (i >= 0) book.grads.splice(i, 1); st.kept = false; } S.go(st); save(); next(); }, quit() { endView(true); }, stayHere() { endView(); }, retire() { grad(); DO.again(); },
  again() { hide(); DO.wipe(); }, toBook() { hide(); tab = 'zukan'; draw(true); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (!b || b.disabled) return; const [k, ...v] = b.dataset.do.split(':'); DO[k](v.join(':')); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && e.target.id === 'name') DO.named(); });
main.addEventListener('input', e => { const k = e.target.dataset.free; if (!k) return; setColor(k, e.target.value); if (ofMe(part)) $('.dress').innerHTML = stage(); e.target.closest('.tints').querySelectorAll('[aria-pressed]').forEach(b => b.setAttribute('aria-pressed', 'false')); e.target.parentNode.className = 'on'; });
main.addEventListener('change', e => { if (e.target.dataset.free) draw(); }); // 色を選び終えたら、見本の絵も同じ色にする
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
