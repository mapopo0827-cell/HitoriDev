// 画面。計算は sim.js に任せ、ここでは表示と操作だけを扱う。
{
const S = Sim, KEY = 'hitoridev.v1', HOUR = 3600000, AWAY = 5 / 60;
const $ = id => document.getElementById(id);
const main = $('main'), over = $('over');
let st = null, tab = 'home', queue = [], rep = null, canSave = true, lastSave = 0, base = null;

// ---- 保存 ----
function save() { if (!st) return; lastSave = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { if (canSave) { canSave = false; toast('このブラウザでは記録を残せません。閉じると最初に戻ります'); } } }
function read() { try { const d = JSON.parse(localStorage.getItem(KEY)); return d && d.v === 1 && S.JOBS[d.job] && d.services.length ? S.migrate(d) : null; } catch { return null; } }

// ---- 表記 ----
const n0 = x => Math.round(x).toLocaleString('ja-JP');
const yen = x => { const a = Math.abs(Math.round(x)), s = Math.round(x) < 0 ? '−' : ''; return s + '¥' + (a >= 1e8 ? (a / 1e8).toFixed(2) + '億' : n0(a)); };
const time = h => { if (!isFinite(h)) return '止まっています'; const m = Math.max(1, Math.ceil(h * 60 - 0.5)); return m < 60 ? m + '分' : Math.floor(m / 60) + '時間' + (m % 60 ? m % 60 + '分' : ''); };
const clock = t => { const d = new Date(t); return d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0'); };
const pct = x => Math.round(x * 100) + '%';
const ver = s => s.ver ? 'v1.' + (s.ver - 1) : '公開前';
const next = s => 'v1.' + S.built(s);
const D = id => S.info(st, id);
let tt; function toast(m) { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3500); }
function ask(text, yes, fn) { $('askText').textContent = text; $('askYes').textContent = yes; $('askYes').onclick = () => { $('ask').close(); fn(); }; $('askNo').onclick = () => $('ask').close(); $('ask').showModal(); }

// ---- 絵 ----
function room() {
  const h = new Date().getHours(); // 窓の外は実際の時刻に合わせる
  const [sky, sun, far, near, y] = h >= 5 && h < 10 ? ['#f7cf8a', '#fff1cf', '#d98f56', '#a9603f', 132] : h >= 10 && h < 16 ? ['#a9d9e6', '#fff8dc', '#7fb0b8', '#4f7f86', 96]
    : h >= 16 && h < 19 ? ['#ee9a62', '#ffe0a3', '#b95f48', '#7a3d3c', 138] : ['#16304a', '#f3ecd2', '#27475f', '#0f2336', 94];
  return `<svg viewBox="0 0 390 304" role="img" aria-label="部屋で2枚のモニターに向かうエンジニアの後ろ姿"><path d="M238 118 374 118 300 304H90Z" fill="#196469"/>
<path d="M246 66h128v120H246z" fill="#0a3a3e"/><path d="M252 72h116v108H252z" fill="${sky}"/><circle cx="336" cy="${y}" r="15" fill="${sun}"/>
<path d="M252 150h18v-16h20v22h16v-30h22v24h18v-10h22v40H252Z" fill="${far}"/><path d="M252 166h26v-10h24v12h30v-14h36v26H252Z" fill="${near}"/>
${h >= 19 || h < 5 ? '<path d="M274 140h4v4h-4zM312 134h4v4h-4zM320 146h4v4h-4zM352 146h4v4h-4zM284 162h4v4h-4zM340 160h4v4h-4z" fill="#e8b04b"/>' : ''}
<path d="M308 72h4v108h-4zM252 122h116v4H252zM16 150h66v5H16z" fill="#0a3a3e"/><path d="M22 122h8v28h-8zM32 116h9v34h-9zM43 126h7v24h-7z" fill="#e8b04b"/><path d="M53 120h9v30h-9zM36 224h30l-4 24H40z" fill="#dfe9e4"/><path d="M64 128l8-2 5 23-8 2z" fill="#df5a35"/>
<path d="M0 246h390v58H0z" fill="#8a4f33"/><path d="M0 246h390v7H0z" fill="#c07a4d"/><path d="M136 236h34v12h-34zM234 236h34v12h-34z" fill="#072c2f"/>
<rect x="94" y="160" width="106" height="78" rx="5" fill="#072c2f"/><path d="M99 165h96v67H99z" fill="#12363a"/><path d="M106 174h34M112 183h48M112 192h28M118 201h42M112 210h22M106 219h30" stroke="#8fd0c4" stroke-width="3.5"/><path d="M146 174h18M146 192h32" stroke="#e8b04b" stroke-width="3.5"/>
<rect x="206" y="160" width="106" height="78" rx="5" fill="#072c2f"/><path d="M211 165h96v67h-96z" fill="#eef3ee"/><path d="M219 222l16-14 14 6 18-22 14 8 18-24" fill="none" stroke="#0f5257" stroke-width="4"/>
<path d="M330 230h24v18h-24z" fill="#f5f6f3"/><path d="M354 234q10 0 10 6t-10 5" fill="none" stroke="#f5f6f3" stroke-width="4"/><path d="M50 226q-26-10-24-34 22 6 24 34zM52 226q-2-30 20-40 8 24-20 40z" fill="#5fa07a"/>
<path d="M142 304q-2-54 34-62h52q36 8 34 62z" fill="#e8b04b"/><path d="M228 242q36 8 34 62h-26q4-40-20-62z" fill="#f6cd7c"/><path d="M190 226h24v20q-12 10-24 0z" fill="#d79a74"/><path d="M172 204q0-32 30-32t30 32q0 32-30 32t-30-32z" fill="#2b1d1a"/><path d="M214 176q18 6 18 28 0 24-16 30 8-26-2-58z" fill="#4a322b"/><path d="M170 204q0-40 32-40t32 40" fill="none" stroke="#df5a35" stroke-width="5"/><rect x="164" y="198" width="12" height="24" rx="5" fill="#df5a35"/><rect x="228" y="198" width="12" height="24" rx="5" fill="#df5a35"/><path d="M156 304v-22q0-12 12-12h68q12 0 12 12v22z" fill="#123235"/></svg>`;
}
function face(m) {
  const top = { feat: '#df5a35', debt: '#0f5257', infra: '#e8b04b', qa: '#5fa07a' }[m.role], hair = ['#2b1d1a', '#5b3a26', '#23303a', '#7a5a3a'][m.look];
  const cut = ['M13 27q-2-19 13-19t13 19q-4-9-13-9t-13 9z', 'M11 34q-4-27 15-27t15 27l-4 2q2-12-3-16-10 2-15-2-6 6-4 18z', 'M13 25q0-17 13-17t13 17l-5-7-16 1z', 'M12 28q-4-20 14-21 18 1 14 21-3-3-4-9-10 3-19-1z'][m.look];
  return `<svg viewBox="0 0 52 52" aria-hidden="true"><path d="M0 0h52v52H0z" fill="#d5e6e1"/><path d="M7 52q2-13 19-13t19 13z" fill="${top}"/><path d="M21 34h10v8q-5 4-10 0z" fill="#c98b66"/><ellipse cx="26" cy="27" rx="11.500" ry="13" fill="#e7b18c"/><path d="${cut}" fill="${hair}"/><path d="M21 27v3M31 27v3" stroke="#2b1d1a" stroke-width="2.200" stroke-linecap="round"/><path d="M23 35q3 2 6 0" fill="none" stroke="#8a4f33" stroke-width="1.600" stroke-linecap="round"/></svg>`;
}
const ICONS = { home: ['ホーム', 'M4 11l8-7 8 7v9H4zM10 20v-6h4v6'], service: ['サービス', 'M4 4h16v7H4zM4 13h16v7H4zM8 7.5h.1M8 16.5h.1'], team: ['チーム', 'M5.500 8a3.500 3.500 0 1 0 7 0a3.500 3.500 0 1 0-7 0M2.500 20q0-6 6.500-6t6.500 6M16 5q3 .5 3 3.500t-3 3.500M18 14.500q3.500 1 3.500 5.500'], career: ['キャリア', 'M3 20h5v-5h5v-5h5V4M14 7l4-4 4 4'] };

// ---- 刻々と変わる値。data-k の付いた要素だけを書き換える ----
function values() {
  const t = S.totals(st), f = S.get(st, st.focus), v = {
    funds: yen(st.funds), net: '収支 ' + yen(t.rev - t.cost - t.pay) + '／時', lv: `Lv${st.lv}　${n0(Math.floor(st.exp))}／${n0(S.need(st.lv))}`,
    users: n0(t.users), up: S.avgUp(st).toFixed(1) + '%', debt: pct(S.avgDebt(st)), trust: Math.floor(st.trust),
    dev: f.seq ? `${D(f.id).name}の続編` : `${D(f.id).name} ${next(f)}`, left: 'あと' + time(S.left(st)), leftNote: st.busy > 0 ? `障害の対策中（残り${time(st.busy)}）。その間、自分の開発は止まります` : f.ver ? '完成すると公開され、ユーザーが増えます' : '最初の公開に向けて開発中です',
    prog: f.prog / S.effort(st, f), exp: st.exp / S.need(st.lv), cand: '候補の入れ替えまで' + time(st.candT) };
  if (!isFinite(S.left(st))) v.left = S.full(st, f) ? S.ships(st) ? '停止中（機能が上限）' : '停止中（公開待ちが満杯）' : '停止中（新機能が0%）';
  if (st.job === 'mobile' && f.ver && !st.busy) v.leftNote = '完成した機能は公開待ちに入ります。公開するまでユーザーは増えません';
  if (st.job === 'data' && f.ver) { v.data = f.data / 100; v.hit = '当たる見込み ' + pct(S.hitRate(f)); }
  if (S.ships(st) && f.ver && !st.busy) v.leftNote = '完成した機能は次の製品に入ります。出荷するまで台数は増えません';
  if (f.seq && !st.busy) v.leftNote = '発売すると人気が最初に戻り、負債も軽くなります';
  if (st.job === 'game') for (const s of st.services) if (s.ver) { v['heat.' + s.id] = s.heat / 2; v['heatN.' + s.id] = '人気 ' + pct(s.heat / 2); v['gain.' + s.id] = pct(S.eventGain(s) / 2); v['ev.' + s.id] = s.evT > 0 ? `次のイベントまで${time(s.evT)}` : S.popular(s) ? '人気が90%を切ると開けます' : `イベントを開く　${yen(S.eventPrice(st, s))}`; }
  if (S.ships(st)) for (const s of st.services) if (s.stock) { v['sale.' + s.id] = yen(S.saleOf(st, s)); v['rec.' + s.id] = pct(S.recallRate(s)); v['recY.' + s.id] = yen(S.recallYen(st, s)); }
  if (st.job === 'full') for (const s of st.services) { v['par.' + s.id] = s.prog / S.effort(st, s); v['parL.' + s.id] = S.wide(st) || s === f ? 'あと' + time(S.left(st, s)) : '止めています'; }
  if (st.job === 'sre') for (const s of st.services) if (s.ver) v['slo.' + s.id] = S.uptime(s).toFixed(2) + '%　' + (S.met(st, s) ? `単価+${pct(S.SLOS[st.slo].up)}` : `未達で単価−${pct(S.MISS)}`);
  if (st.gig) { v.gig = 'あと' + time(st.gig.left); v.gigBar = 1 - st.gig.left / st.gig.hours; }
  if (st.job === 'consult') { st.gigs.forEach((g, i) => v['gigY.' + i] = yen(S.gigYen(st, g))); v.gigT = '入れ替えまで' + time(st.gigT); if (st.gig && !st.busy) v.leftNote = '受託の案件中は、自分の開発が3割の速さになります'; }
  if (st.job === 'iot') for (const s of st.services) if (s.stock) { v['recM.' + s.id] = yen(S.recallYen(st, s, true)); v['subA.' + s.id] = pct(S.subAfter(s)); }
  const val = S.value(st); v.val = yen(val.yen); v.valG = '×' + val.growth.toFixed(2); v.valU = '×' + val.up.toFixed(2); v.valD = '×' + val.debt.toFixed(2); v.valB = yen(val.base); v.keepF = yen(S.sellKeep(st).funds); v.keepT = Math.floor(S.sellKeep(st).trust); v.valBar = val.yen / S.SELL;
  if (st.job === 'security') v.guard = '費用 ' + yen(st.services.reduce((a, s) => a + S.guardCost(st, s), 0)) + '／時';
  if (st.job === 'mobile') for (const s of st.services) if (s.rev) v['rev.' + s.id] = `${s.rev}件を審査中　あと${time(s.revT)}`;
  for (const s of st.services) { const p = 's.' + s.id + '.', l = S.load(st, s);
    v[p + 'users'] = n0(s.users); v[p + 'rev'] = yen(s.down > 0 ? 0 : S.revenue(st, s)); v[p + 'cost'] = yen(S.cost(st, s)); v[p + 'up'] = S.uptime(s).toFixed(1) + '%'; v[p + 'debt'] = pct(s.debt); v[p + 'load'] = pct(l); v[p + 'loadBar'] = l; v[p + 'risk'] = pct(S.chance(st, s, 8)); }
  return v;
}
function paint() {
  const v = values();
  for (const e of main.querySelectorAll('[data-k]')) { const x = v[e.dataset.k]; if (e.tagName === 'I') { e.style.width = Math.min(100, x * 100) + '%'; if (e.dataset.k.endsWith('loadBar')) e.classList.toggle('bad', x > 0.85); } else if (e.textContent !== String(x)) e.textContent = x; }
  for (const e of main.querySelectorAll('[data-warn]')) e.classList.toggle('bad', e.dataset.warn === 'debt' ? S.avgDebt(st) >= 0.3 : S.avgUp(st) < 98.5);
  // 押せるかどうかが変わったら、その画面だけ作り直す
  const k = gate(); if (k !== lastGate && !base && document.activeElement?.tagName !== 'SELECT') draw();
}
let lastGate = '';
const gate = () => [tab, st.lv, st.gig?.name, st.gigs.map(g => g.name + g.hours), S.wide(st), S.canSell(st), st.services.map(s => Object.values(s.req)), st.carry.free, st.trust >= 50, st.pending.length, st.focus, st.services.map(s => [s.ver, s.server, s.down > 0, s.stock, s.rev, s.seq, s.title, s.ev, s.evT > 0, S.popular(s), st.job === 'game' && st.funds >= S.eventPrice(st, s), st.funds >= S.upPrice(st, s), S.load(st, s) > 0.85]), Object.keys(S.SERVICES).map(i => S.canOpen(st, i)), st.staff.length, st.cands.map(m => m.name + (st.funds >= S.hirePrice(st, m)))].join();
const k = (key, extra = '') => `<span data-k="${key}" ${extra}></span>`;
const bar = key => `<div class="bar"><i data-k="${key}"></i></div>`;

function hint() { // いま一番気にすることを1つだけ出す
  const card = (go, title, text, btn, cls = '') => `<button class="tip ${cls}" data-do="${go}"><span><b>${title}</b><small style="color:inherit">${text}</small></span><em>${btn}</em></button>`;
  if (st.pending.length) return card('trouble', '障害の対策が決まっていません', D(st.pending[0].id).name + '：放っておくと再発しやすくなります', '対応する', 'alert');
  const hot = st.services.find(s => S.load(st, s) > 0.85);
  if (hot) return card('tab:service', D(hot.id).name + 'の負荷が高すぎます', 'サーバーを増強すると障害を防げます', '見る');
  const wait = st.services.find(s => S.full(st, s));
  if (wait) return card('focus:' + wait.id, D(wait.id).name + (S.ships(st) ? 'の次の製品は、機能が上限です' : 'の公開待ちが満杯です'), S.ships(st) ? '出荷するまで、この製品の開発は止まります' : wait.rev ? '審査が終わったら、次をまとめて申請できます' : '申請するまで、このサービスの開発は止まります', '確認');
  if (st.lv >= S.CHANGE) return card('tab:career', '転職できるようになりました', '経験を引き継いで、次の周回を始められます', '見る');
  if (S.leads(st) && !st.staff.length) return card('tab:team', 'リーダーに昇格しました', `サポートキャラを${S.staffMax(st)}人まで雇えます`, '採用する');
  const id = Object.keys(D0).find(i => !S.canOpen(st, i));
  if (id) return card('tab:service', '新しいサービスを始められます', D(id).name, '見る');
  const goal = !S.leads(st) ? [S.LEADER, 'リーダーに昇格し、人を雇えます'] : [S.CHANGE, '転職して、経験を引き継げます'];
  return `<div class="tip" style="border-radius:8px;padding:10px 14px"><span><b>次の目標：Lv${goal[0]}</b><small>${goal[1]}</small></span></div>`;
}
const D0 = S.SERVICES, ALLOC = { feat: '新機能', debt: '負債の返済', infra: 'インフラ増強', learn: '学習' };
function special() { // 職業ごとの判断。ホームの開発状況の下に出す
  const f = S.get(st, st.focus), box = (h, side, body) => `<section class="pad"><div class="row"><h2>${h}</h2><span class="sub">${side}</span></div>${body}</section>`;
  const radio = (name, list, now) => `<div class="seg">${list.map(([v, t, n]) => `<label><input type="radio" name="${name}" value="${v}" ${v === now ? 'checked' : ''}><b>${t}</b><small>${n}</small></label>`).join('')}</div>`;
  if (st.job === 'mobile') return st.services.filter(S.live).map(s => box(`${D(s.id).name}の公開待ち`, `${s.stock}／${S.STOCK}件`,
    (s.rev ? `<p class="sub" data-k="rev.${s.id}"></p>` : '') + (s.stock ? `<p class="sub">${s.stock}件まとめると、話題でユーザーが一時的に最大${pct(S.buzzOf(s.stock))}増えます${s.stock > 1 ? `。障害は${pct(0.15 * (s.stock - 1))}起きやすくなります` : ''}</p>` : s.rev ? '' : '<p class="sub">機能が完成すると、ここにたまります</p>')
    + `<button class="main wide" data-do="submit:${s.id}" ${!s.stock || s.rev ? 'disabled' : ''}>${s.rev ? '審査が終わるまで申請できません' : s.stock ? `${s.stock}件を申請する（審査${S.REVIEW}時間）` : '申請できる機能がありません'}</button>`)).join('');
  if (st.job === 'game') return st.services.filter(S.live).map(s => box(`${D(s.id).name}の人気`, k('heatN.' + s.id), bar('heat.' + s.id)
    + `<p class="sub">人気が高いほど遊ぶ人が増えます。イベントで${k('gain.' + s.id)}戻せますが、開くたびに効きが弱くなります</p><div class="two"><button data-do="event:${s.id}" data-k="ev.${s.id}" ${s.evT > 0 || S.popular(s) || st.funds < S.eventPrice(st, s) ? 'disabled' : ''}></button><button class="${s.seq ? '' : 'main'}" data-do="seq:${s.id}">${s.seq ? '新機能の開発に戻す' : '続編を作る'}</button></div>`)).join('');
  if (S.ships(st)) return st.services.filter(S.live).map(s => box(`${D(s.id).name}の次の製品`, `機能 ${s.stock}／${S.room(st)}件`, s.stock
    ? `<dl class="ship"><div><dt>出荷の売上</dt><dd data-k="sale.${s.id}"></dd></div><div><dt>${st.job === 'iot' ? '不具合の見込み' : '回収になる見込み'}</dt><dd data-k="rec.${s.id}"></dd></div><div><dt>${st.job === 'iot' ? '更新の費用' : '回収の費用'}</dt><dd data-k="recY.${s.id}"></dd></div></dl><p class="sub">待つと売上が最大2日分までたまり、不具合も直っていきます。「負債の返済」を増やすと早く直ります</p>${st.job === 'iot' ? `<div class="two"><button data-do="ship:${s.id}">売り切りで出荷</button><button class="main" data-do="month:${s.id}">月額で出荷</button></div><p class="sub" style="margin-top:6px">月額にすると今の売上は入りませんが、毎時の収益が増えます。月額の割合は${pct(s.sub)}から<span data-k="subA.${s.id}"></span>になり、不具合の費用は<span data-k="recM.${s.id}"></span>で済みます</p>` : `<button class="main wide" data-do="ship:${s.id}">出荷する</button>`}`
    : '<p class="sub">機能が完成すると、出荷できます</p>')).join('');
  if (st.job === 'security') return box('攻撃への守り', k('guard'), radio('guard', S.GUARDS.map((g, i) => [String(i), g.name, `攻撃を${pct(g.block)}防ぐ<br>収益の${pct(g.rate)}＋基本料`]), String(st.guard)) + '<p class="sub" style="margin-top:6px">防ぐたびに信頼が上がり、信頼が高いほど単価も上がります。防げないと、信頼を大きく失います</p>');
  if (st.job === 'full') return box('開発の進め方', '', radio('par', [['0', '集中', '選んだ1つに全力'], ['1', '並行', `すべてを${pct(S.PAR)}の速さで。負債は25%多く増える`]], st.par ? '1' : '0')
    + (st.services.length > 1 ? st.services.map(s => `<div class="row" style="margin-top:10px"><span>${D(s.id).name}</span><span class="sub" data-k="parL.${s.id}"></span></div>${bar('par.' + s.id)}`).join('') : '<p class="sub" style="margin-top:6px">並行は、2つ目のサービスを始めてから効きます</p>'));
  if (st.job === 'sre') return box('稼働率の目標', '守れると単価が上がる', radio('slo', S.SLOS.map((x, i) => [String(i), x.goal + '%', `単価+${pct(x.up)}`]), String(st.slo))
    + st.services.filter(S.live).map(s => `<div class="row" style="margin-top:8px"><span>${D(s.id).name}</span><span class="sub" data-k="slo.${s.id}"></span></div>`).join('') + `<p class="sub" style="margin-top:6px">目標を下回ると、戻るまで単価が${pct(S.MISS)}下がります。${Math.round(S.AUTO * 60)}分未満の障害は自動で直ります</p>`);
  if (st.job === 'pm') { const q = f.req, note = { grow: 'ユーザーの上限', earn: 'ユーザーの単価', calm: '負債と信頼' };
    return box('次の機能のねらい', f.ver ? 'ユーザーの要望' : '公開後に始まります', radio('aim', Object.entries(S.AIMS).map(([a, x]) => [a, x.name, `支持 ${q[a]}%<br>${note[a]}`]), st.aim) + '<p class="sub" style="margin-top:6px">支持が多いほどよく効きます。要望は公開のたびに変わります</p>'); }
  if (st.job === 'consult') return st.gig ? box(st.gig.name, k('gig'), bar('gigBar') + `<p class="sub">報酬 ${yen(st.gig.yen)}。成功率${pct(st.gig.ok)}、失敗すると報酬は3割になり、信頼も下がります</p>`)
    : box('受託の案件', k('gigT'), st.gigs.map((g, i) => `<button class="job gig" data-do="gig:${i}"><b>${g.name}</b><span class="row"><span>${time(g.hours)}　成功率${pct(g.ok)}</span><b data-k="gigY.${i}"></b></span></button>`).join('') + '<p class="sub" style="margin-top:8px">案件の間、自分の開発は3割の速さになります。報酬は、信頼と自分のサービスの収益が高いほど増えます</p>');
  if (st.job === 'cto') return box('組織の方針', `チーム ${st.staff.length}／${S.staffMax(st)}人`, radio('org', S.ORGS.map((o, i) => [String(i), o.name, ['新機能が速く進む。負債は25%多く増える', '返済、インフラ、品質の働きが上がる', '部下が3倍の速さで育つ'][i]]), String(st.org)) + (st.staff.length ? '' : '<p class="sub" style="margin-top:6px">人を雇うと効きます</p>'));
  if (st.job === 'data') return box('次の機能の予測', f.ver ? k('hit') : '公開後に始まります', (f.ver ? bar('data') + '<p class="sub">当たると、ユーザーの上限がずっと13%増えます。データは公開のたびに使い切ります</p>' : '')
    + radio('collect', [['0', '収益を優先', '今稼ぐ'], ['1', '計測を優先', `データ4倍、収益${pct(1 - S.COLLECT)}減`]], st.collect ? '1' : '0'));
  if (st.job === 'qa') return box('公開前の検査', '選ぶとすぐ反映', radio('test', S.TESTS.map((t, i) => [String(i), t.name, `障害を${pct(t.find)}防ぐ<br>手間 ${t.work}倍`]), String(st.test)));
  return '';
}
const CARRY = { web: ['WEB', '開発が20%速くなる'], infra: ['インフラ', '支えられるユーザーが20%増え、障害が15%減る'], mobile: ['モバイル', 'ユーザーが8%増える'], data: ['データ', '収益が8%増える'], qa: ['QA', '公開で増える負債が15%減る'], security: ['セキュリティ', '信頼が20%上がりやすくなる'], game: ['ゲーム', '新しいサービスを始める費用が15%減る'], embed: ['組み込み', 'サーバー代が15%減る'],
  full: ['フルスタック', '開発が10%速くなり、支えられるユーザーが10%増える'], sre: ['SRE', '障害で止まる時間が20%短くなる'], pm: ['プロダクトマネージャー', 'ユーザーと収益が5%ずつ増える'], iot: ['IoTアーキテクト', 'サーバー代と障害が10%ずつ減る'], consult: ['コンサルタント', '採用とサーバー増強の費用が15%減る'], cto: ['CTO', 'サポートキャラの働きが15%上がる'] };
const VIEWS = {
  home: () => `<section class="hero">${room()}<div class="top"><div><h1>資金</h1><b class="big num" data-k="funds"></b><div>${k('net')}</div></div><div class="r"><b>${S.JOBS[st.job].name}</b><div>${k('lv')}</div></div></div></section>
<div class="four"><div><small>ユーザー</small><b data-k="users"></b></div><div><small>稼働率</small><b data-k="up" data-warn="up"></b></div><div><small>技術的負債</small><b data-k="debt" data-warn="debt"></b></div><div><small>信頼</small><b data-k="trust"></b></div></div>
<section class="pad">${hint()}</section>
<section class="pad"><div class="row"><h2 data-k="dev"></h2><span class="sub" data-k="left"></span></div>${bar('prog')}<small data-k="leftNote"></small></section>
${special()}
<section class="pad"><h2>時間の使い方</h2><div class="alloc">${Object.entries(ALLOC).map(([a, n]) => `<label for="a-${a}">${n}</label><input id="a-${a}" data-a="${a}" type="range" min="0" max="100" step="5" value="${st.alloc[a]}"><output for="a-${a}" id="o-${a}">${st.alloc[a]}%</output>`).join('')}</div></section>`,
  service: () => `<header class="head"><h1>サービス</h1><p>資金 ${k('funds')}　${k('net')}</p></header><section class="pad">${st.services.map(s => {
      const p = 's.' + s.id + '.', price = S.upPrice(st, s), on = st.focus === s.id;
      return `<article class="card"><div class="row"><h2>${D(s.id).name} ${ver(s)}</h2>${s.down > 0 ? '<b class="bad">停止中</b>' : on ? '<small>開発中</small>' : ''}</div>${s.ver ? `<dl><div><dt>ユーザー</dt><dd data-k="${p}users"></dd></div><div><dt>収益／時</dt><dd data-k="${p}rev"></dd></div><div><dt>サーバー代／時</dt><dd data-k="${p}cost"></dd></div><div><dt>稼働率</dt><dd data-k="${p}up"></dd></div><div><dt>技術的負債</dt><dd data-k="${p}debt"></dd></div><div><dt>8時間の障害率</dt><dd data-k="${p}risk"></dd></div></dl>
<div class="row"><small>サーバーの負荷</small><b data-k="${p}load"></b></div>${bar(p + 'loadBar')}` : `<p class="sub">${D(s.id).note}</p>`}
<div class="two"><button data-do="focus:${s.id}" ${on ? 'disabled' : ''}>${on ? '開発中です' : '開発を進める'}</button>${s.ver ? `<button data-do="up:${s.id}" ${st.funds < price ? 'disabled' : ''}>サーバー増強<br>${yen(price)}</button>` : ''}</div></article>`; }).join('')}
${Object.keys(D0).filter(i => !S.get(st, i)).map(i => { const no = S.canOpen(st, i); return `<article class="card"><h2>${D(i).name}</h2><p class="sub">${D(i).note}</p><p class="sub" style="margin-top:6px">必要な信頼 ${D(i).trust}（今は${Math.floor(st.trust)}）</p><button class="main" style="width:100%;margin-top:10px" data-do="open:${i}" ${no ? 'disabled' : ''}>${no || '始める'}　${yen(S.price(st, i))}</button></article>`; }).join('')}</section>`,
  team: () => `<header class="head"><h1>チーム</h1><p>${!S.leads(st) ? `Lv${S.LEADER}でリーダーに昇格すると、人を雇えます` : `サポートキャラ ${st.staff.length}／${S.staffMax(st)}人　資金 ${k('funds')}`}</p></header><section class="pad">
${st.staff.map((m, i) => `<article class="card"><div class="who">${face(m)}<div><h2>${m.name}</h2><small>${S.DUTIES[m.role].role}　能力${m.skill}　Lv${m.lv}<br>給与 ${yen(m.pay)}／時</small></div></div><label for="d${i}" class="sub" style="display:block;margin-top:10px">担当</label><select id="d${i}" data-duty="${i}">${Object.entries(S.DUTIES).map(([d, x]) => `<option value="${d}" ${m.duty === d ? 'selected' : ''}>${x.name}${m.role === d ? '（得意）' : ''}</option>`).join('')}</select><button style="width:100%;margin-top:10px" data-do="fire:${i}" ${S.canFire(st) ? '' : 'disabled'}>${S.canFire(st) ? '契約を終える' : '3つのサービスを運用中は外せません'}</button></article>`).join('')}
${S.leads(st) && st.staff.length ? `<p class="sub" style="margin-bottom:12px">得意でない担当では、働きが半分になります。また、1人につき自分の作業は${st.job === 'cto' ? 5 : 10}%遅くなります。</p>` : ''}
${st.staff.length < S.staffMax(st) ? `<div class="row" style="margin-bottom:8px"><h2>採用の候補</h2><small data-k="cand"></small></div>${st.cands.map((m, i) => `<article class="card"><div class="who">${face(m)}<div><h2>${m.name}</h2><small>${S.DUTIES[m.role].role}　能力${m.skill}<br>給与 ${yen(m.pay)}／時</small></div></div><button class="main" style="width:100%;margin-top:10px" data-do="hire:${i}" ${!S.leads(st) || st.funds < S.hirePrice(st, m) ? 'disabled' : ''}>採用する　${yen(S.hirePrice(st, m))}</button></article>`).join('')}` : ''}</section>`,
  career: () => { const c = st.carry, ok = st.lv >= S.CHANGE;
    return `<header class="head"><h1>${S.JOBS[st.job].name}</h1><p>${k('lv')}　${c.runs + 1}社目${c.sales ? `　売却${c.sales}回` : ''}</p></header><section class="pad"><article class="card"><h2>これまでの経験</h2><div class="row" style="margin-top:8px"><span>成長の速さ</span><b>${(1 + c.exp).toFixed(1)}倍</b></div>${Object.entries(CARRY).filter(([j]) => c[j]).map(([j, [n, t]]) => `<div class="row" style="margin-top:6px"><span>${n}　${c[j]}社<br><small>1社ごとに${t}</small></span></div>`).join('')}<small style="display:block;margin-top:8px">${c.runs ? 'どの職業に就いても効きます。' : '転職すると、前の職業の経験がここに残り、どの職業でも効きます。'}</small></article>
<article class="card"><h2>転職</h2><p class="sub">Lv1からやり直し、経験だけを次に持っていきます。サービス、資金、信頼、サポートキャラは手放します。</p>${ok ? `<p style="margin-top:8px">次の会社での成長の速さは<b>${S.carryAfter(st).toFixed(1)}倍</b>になります。レベルが高いほど上がります。</p>${Object.entries(S.JOBS).filter(([j]) => S.unlocked(st, j)).sort((a, b) => (b[1].upper || 0) - (a[1].upper || 0)).map(([j, x]) => `<button class="job" data-do="change:${j}"><b>${x.name}${x.upper ? '<i>上位職</i>' : ''}</b>${x.note}<small>経験の効果：1社ごとに${CARRY[j][1]}</small></button>`).join('')}${c.runs ? '' : '<small style="display:block;margin-top:8px">もう1回転職すると、セキュリティ、ゲーム、組み込みも選べます。</small>'}` : `<p style="margin-top:8px"><b>Lv${S.CHANGE}で解放</b></p><p class="sub">${c.runs ? '次の転職では、すべての基本職から選べます。' : '最初の転職からモバイル、データサイエンティスト、QA、2回目の転職からセキュリティ、ゲーム、組み込みも選べます。'}</p>${bar('exp')}<small>次のレベルまでの経験値</small>`}</article>
<article class="card"><h2>事業売却</h2><p class="sub">サービスとサポートキャラを売り、同じ職業のままLv1から次の事業を始めます。職業の経験と成長の速さは変わりません。</p><div class="row" style="margin-top:8px"><span>今の評価額</span><b data-k="val"></b></div>${S.canSell(st) ? '' : bar('valBar') + `<small>${yen(S.SELL)}以上で売却できます</small>`}
<dl><div><dt>収益の伸び</dt><dd data-k="valG"></dd></div><div><dt>稼働率</dt><dd data-k="valU"></dd></div><div><dt>負債</dt><dd data-k="valD"></dd></div></dl><small>60時間分の利益${k('valB')}に、上の3つをかけた額です。負債を返してから売ると高くなります。</small>
<div class="row" style="margin-top:8px"><span>次の事業に上乗せされる資金</span><b data-k="keepF"></b></div><div class="row"><span>次の事業の信頼</span><b data-k="keepT"></b></div>${S.canSell(st) ? '<button class="main wide" data-do="sell">事業を売却する</button>' : ''}</article>
<article class="card"><h2>上位職の条件</h2><p class="sub">転職したときに条件を満たしていれば選べます。今の職業の経験も数えます。</p>${Object.entries(S.JOBS).filter(([, x]) => x.upper).map(([j, x]) => `<div class="need"><b>${x.name}</b>${S.needs(st, j).map(n => `<small class="${n.ok ? 'ok' : ''}">${n.ok ? '済' : '未'}　${n.text}</small>`).join('')}</div>`).join('')}</article>
<article class="card"><h2>試作の確認用</h2><p class="sub">時間を進めて、放置したときの動きを確かめられます。進むのは、今の職業で放置できる${S.JOBS[st.job].away}時間までです。</p><div class="two"><button data-do="skip:1">1時間進める</button><button data-do="skip:8">8時間進める</button></div>${ok ? '' : `<button class="wide" data-do="boost">Lv${S.CHANGE}にして転職を試す</button>`}${c.free ? '' : '<button class="wide" data-do="free">上位職と売却を条件なしで試す</button>'}<button class="wide" data-do="reset">最初からやり直す</button></article></section>`; },
};
function draw() {
  if (!st) return;
  lastGate = gate(); const y = main.dataset.tab === tab ? main.scrollTop : 0, act = document.activeElement?.closest?.('#main [data-do]')?.dataset.do;
  main.innerHTML = VIEWS[tab](); main.dataset.tab = tab; main.scrollTop = y;
  if (act) main.querySelector(`[data-do="${act}"]`)?.focus({ preventScroll: true });
  $('nav').innerHTML = Object.entries(ICONS).map(([i, [n, d]]) => `<button data-do="tab:${i}" ${i === tab ? 'aria-current="page"' : ''} class="${(i === 'home' && st.pending.length) || (i === 'team' && S.leads(st) && !st.staff.length) || (i === 'career' && st.lv >= S.CHANGE) ? 'dot' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>${n}</button>`).join('');
  paint();
}

// ---- 不在レポートと障害の対応 ----
function chart(r) {
  const W = 350, H = 74, top = 46, mx = Math.max(1, ...r.series), w = W / r.series.length, X = t => (t - r.from) / Math.max(1, r.to - r.from) * W;
  const big = r.troubles.length ? r.troubles.reduce((a, b) => b.loss > a.loss ? b : a) : null, bx = big && Math.max(82, Math.min(W - 82, X(big.at)));
  return `<svg class="chart" viewBox="0 0 ${W} 146" role="img" aria-label="不在中の収益の推移。障害は${r.troubles.length}件"><path d="M0 ${top + H}h${W}" stroke="#fff" stroke-opacity=".5"/>${r.series.map((v, i) => { const h = v / mx * H; return `<path d="M${(i * w).toFixed(1)} ${(top + H - h).toFixed(1)}h${(w + .3).toFixed(1)}v${h.toFixed(1)}h-${(w + .3).toFixed(1)}z" fill="#e8b04b" shape-rendering="crispEdges"/>`; }).join('')}
${r.troubles.map(e => `<circle cx="${X(e.at).toFixed(1)}" cy="${top}" r="6" fill="#ff8a63" stroke="#0f5257" stroke-width="2"/>`).join('')}${big ? `<text x="${bx}" y="16" text-anchor="middle" fill="#fff" font-size="14" font-weight="600">${clock(big.at)}　障害で${time(big.hours)}停止</text><text x="${bx}" y="33" text-anchor="middle" fill="#fff" font-size="13">損失 ${yen(big.loss)}</text>` : `<text x="0" y="28" fill="#fff" font-size="14">障害はありませんでした</text>`}
<text x="0" y="140" fill="#fff" font-size="13">${clock(r.from)}</text><text x="${W}" y="140" text-anchor="end" fill="#fff" font-size="13">${clock(r.to)}</text></svg>`;
}
function choices(e) {
  const c = S.fixCost(st, e), t = S.TROUBLES[e.kind], s = S.get(st, e.id), poor = st.funds < c.yen;
  const opt = (v, name, note, on, off) => `<label class="opt"><input type="radio" name="how" value="${v}" ${on ? 'checked' : ''} ${off ? 'disabled' : ''}><span><b>${name}</b><small>${note}</small></span><small class="${v === 'wait' ? 'bad' : ''}">障害率<b>${pct(S.after(st, e.n, v, 8))}</b></small></label>`;
  return `<section class="pad"><h2 id="${rep ? '' : 'overTitle'}">${t.title}</h2><p class="sub">${D(e.id).name}は${s.down > 0 ? '復旧作業中' : '復旧済み'}。再発をどう防ぎますか？</p>
${opt('fix', t.fix, `自分の開発が${time(c.hours)}止まります${st.job === 'mobile' ? `。審査があり、効くのは${S.REVIEW}時間後です` : ''}`, true)}${opt('pay', t.pay, yen(c.yen) + (poor ? '（資金が足りません）' : 'を使います'), false, poor)}${opt('wait', '様子を見る', '何も使いません')}<p class="sub" style="margin-top:6px">障害率は、これから8時間以内に障害が起きる見込みです。</p></section>`;
}
function showOver() {
  const e = queue[0], r = rep;
  if (!r && !e) { over.hidden = true; $('app').inert = false; draw(); return; }
  const net = r && r.gross - r.loss - r.cost - r.pay - r.guard - r.recall + r.gig, last = r && r.releases[r.releases.length - 1], hits = r ? r.releases.filter(x => x.hit != null) : [];
  const list = r ? [...(r.releases.length ? [[`${D(last.id).name} v1.${last.ver - 1}を公開${last.n > 1 ? `（${last.n}件まとめて）` : ''}`, `ユーザー ${r.users >= 0 ? '+' : '−'}${n0(Math.abs(r.users))}`]] : []), ...(r.built ? [[S.ships(st) ? '次の製品に追加' : '公開待ちに追加', r.built + '件']] : []), ...(hits.length ? [['当たった機能', `${hits.filter(x => x.hit).length}／${hits.length}件`]] : []), ...r.sequels.map(x => ['続編を発売', D(x.id).name]), ...r.gigs.map(g => [g.name + (g.ok ? 'に成功' : 'に失敗'), '+' + yen(g.yen), !g.ok]), ...(r.auto ? [['自動で直した障害', r.auto + '件']] : []), ...(r.blocked ? [['防いだ攻撃', r.blocked + '件']] : []), ...(r.found ? [['事前に防いだ障害', r.found + '件']] : []), ['経験値', '+' + n0(r.exp) + (r.lv ? `（Lv${st.lv}に上昇）` : '')],
    [r.debt[1] > r.debt[0] ? '技術的負債が増加' : '技術的負債', `${pct(r.debt[0])} → ${pct(r.debt[1])}`, r.debt[1] > r.debt[0] + 0.005], ...(r.troubles.length > 1 ? [['障害の合計', r.troubles.length + '件', 1]] : [])] : [];
  over.innerHTML = (r ? `<header class="head"><h1 id="overTitle" style="font-size:16px">不在だった${time(r.real)}</h1><b class="num" style="font-size:38px;line-height:1.2">${net >= 0 ? '+' : ''}${yen(net)}</b>${r.real > r.hours + 0.02 ? `<p style="font-size:13px">進んだのは最初の${time(r.hours)}分です（${S.JOBS[st.job].name}の上限）</p>` : ''}${chart(r)}</header>
<div class="sum"><div><small>収益</small><b>${yen(r.gross)}</b></div><div><small>障害の損失</small><b class="${r.loss ? 'bad' : ''}">${yen(-r.loss)}</b></div><div><small>サーバー代</small><b>${yen(-r.cost)}</b></div>${r.guard ? `<div><small>守りの費用</small><b>${yen(-r.guard)}</b></div>` : ''}${r.recall ? `<div><small>${st.job === 'iot' ? '不具合の更新' : '製品の回収'}</small><b class="bad">${yen(-r.recall)}</b></div>` : ''}${r.pay ? `<div><small>給与</small><b>${yen(-r.pay)}</b></div>` : ''}</div>
<section class="pad">${list.map(([a, b, c]) => `<div class="row ${c ? 'bad' : ''}"><span>${a}</span><b>${b}</b></div>`).join('')}</section>` : '') + (e ? choices(e) : '')
    + `<div class="go"><button class="main" data-do="decide">${e ? (queue.length > 1 ? `決めて次の障害へ（残り${queue.length - 1}件）` : '決めて仕事に戻る') : '仕事に戻る'}</button></div>`;
  over.hidden = false; $('app').inert = true; over.scrollTop = 0; over.querySelector('.go button').focus({ preventScroll: true });
}
function start() { // 職業を選ぶ最初の画面
  $('app').inert = true; over.hidden = false;
  over.innerHTML = `<div class="hero">${room()}<div class="top"><div><h1 id="overTitle" style="font-size:30px;font-weight:700;line-height:1.2">ひとり開発室</h1></div></div></div><section class="pad"><p>自分のサービスを作り、寝ている間も稼がせましょう。まず職業を選びます。転職すると、選べる職業が増えます。</p>${Object.entries(S.JOBS).filter(([, x]) => !x.runs && !x.upper).map(([j, x]) => `<button class="job" data-do="begin:${j}"><b>${x.name}</b>${x.note}</button>`).join('')}</section>`;
}

// ---- 操作 ----
const ACT = {
  tab: x => { tab = x; draw(); main.scrollTop = 0; },
  begin: j => { st = S.fresh(j, Date.now(), Math.floor(Math.random() * 2 ** 31)); tab = 'home'; over.hidden = true; $('app').inert = false; draw(); toast(D('calendar').name + 'の開発を始めました。3分ほどで公開できます'); },
  trouble: () => { queue = [...st.pending]; showOver(); },
  decide: () => { const e = queue.shift(); rep = null; if (e) S.decide(st, e.n, over.querySelector('[name=how]:checked')?.value || 'wait'); showOver(); },
  focus: x => { st.focus = x; draw(); if (tab === 'home') main.querySelector(`[data-do="${S.ships(st) ? 'ship' : 'submit'}:${x}"]`)?.scrollIntoView({ block: 'center' }); },
  submit: x => { const n = S.get(st, x).stock; if (S.submit(st, x)) { draw(); toast(`${n}件を申請しました`); } },
  event: x => { if (S.event(st, x)) { draw(); toast('イベントを開き、人気が戻りました'); } },
  seq: x => { S.toggleSeq(st, x); st.focus = x; draw(); toast(S.get(st, x).seq ? '続編の開発を始めました' : '新機能の開発に戻しました'); },
  ship: x => { const y = S.ship(st, x); if (y) { draw(); toast(`出荷して${yen(y)}を売り上げました`); } },
  month: x => { const s = S.get(st, x); if (s.stock) { S.ship(st, x, true); draw(); toast('月額で出荷しました。毎時の収益が増えます'); } },
  gig: i => { if (S.takeGig(st, +i)) { draw(); toast(st.gig.name + 'を始めました'); } },
  sell: () => { const y = S.value(st).yen, q = S.sellKeep(st); ask(`事業を${yen(y)}で売却しますか？サービス、サポートキャラ、残りの資金${yen(st.funds)}を手放し、Lv1に戻ります。次に持っていけるのは、資金${yen(q.funds)}と信頼${Math.floor(q.trust)}です。`, '売却する', () => { const n = S.sell(st, Date.now()); if (n) { st = n; tab = 'home'; draw(); save(); toast('事業を売却し、次の事業を始めました'); } }); },
  free: () => ask('確認用に、上位職と事業売却の条件をなくしますか？この記録では元に戻せません。', '条件をなくす', () => { st.carry.free = 1; draw(); save(); }),
  boost: () => ask(`確認用に、今の記録をLv${S.CHANGE}まで上げますか？元のレベルには戻せません。`, '上げる', () => { st.lv = S.CHANGE; st.exp = 0; draw(); save(); }),
  up: x => { if (S.upgrade(st, x)) { draw(); toast(D(x).name + 'のサーバーを増強しました'); } },
  open: x => ask(`${yen(S.price(st, x))}を使って${D(x).name}を始めますか？公開するまで収益は出ません。`, '始める', () => { if (S.open(st, x)) { draw(); toast(D(x).name + 'の開発を始めました'); } save(); }),
  hire: i => { const m = st.cands[i]; ask(`${m.name}（${S.DUTIES[m.role].role}）を${yen(S.hirePrice(st, m))}で採用しますか？給与が1時間に${yen(m.pay)}かかります。`, '採用する', () => { const j = st.cands.indexOf(m); if (j >= 0 && S.hire(st, j)) toast(m.name + 'がチームに加わりました'); else toast('採用できませんでした。候補か資金が変わっています'); draw(); save(); }); },
  fire: i => { const m = st.staff[i]; ask(`${m.name}との契約を終えますか？育ったレベルは戻りません。`, '契約を終える', () => { S.fire(st, st.staff.indexOf(m)); draw(); save(); }); },
  change: j => ask(`${S.JOBS[j].name}に転職しますか？サービス、資金、信頼、サポートキャラを手放し、Lv1に戻ります。`, '転職する', () => { const n = S.change(st, j, Date.now()); if (n) { st = n; tab = 'home'; draw(); save(); toast(`${S.JOBS[j].name}として再出発しました`); } }),
  skip: h => { st.t -= h * HOUR; tick(); },
  reset: () => ask('最初からやり直しますか？今の記録はすべて消え、元に戻せません。', '消してやり直す', () => { st = null; queue = []; rep = null; try { localStorage.removeItem(KEY); } catch {} start(); }),
};
document.addEventListener('click', ev => { const b = ev.target.closest('[data-do]'); if (!b || b.disabled) return; const [a, x] = b.dataset.do.split(':'); ACT[a](x); save(); });
main.addEventListener('input', ev => { const a = ev.target.dataset.a; if (!a) return; base = base || { ...st.alloc }; st.alloc = S.share(base, a, +ev.target.value);
  for (const n in st.alloc) { $('a-' + n).value = st.alloc[n]; $('o-' + n).textContent = st.alloc[n] + '%'; } paint(); });
main.addEventListener('change', ev => { const t = ev.target; if (t.dataset.a) { base = null; save(); } if (t.name === 'collect') { st.collect = t.value === '1'; save(); paint(); } if (['slo', 'org'].includes(t.name)) { st[t.name] = +t.value; save(); paint(); } if (t.name === 'par') { st.par = t.value === '1'; save(); paint(); } if (t.name === 'aim') { st.aim = t.value; save(); paint(); } if (t.name === 'guard') { st.guard = +t.value; save(); paint(); } if (t.name === 'test') { st.test = +t.value; save(); paint(); } if (t.dataset.duty) { st.staff[t.dataset.duty].duty = t.value; save(); t.blur(); toast('担当を変えました'); } });

// ---- 時計 ----
function tick() {
  if (!st) return;
  const now = Date.now(), away = (now - st.t) / HOUR >= AWAY;
  const r = S.advance(st, now, away);
  if (away) { $('ask').close(); rep = r; queue = [...st.pending]; draw(); showOver(); save(); return; }
  if (r.releases.length) { const x = r.releases[0]; toast(`${D(x.id).name} v1.${x.ver - 1} を公開しました${x.hit == null ? '' : x.hit ? '。当たりです' : '。反応はいまひとつです'}`); }
  if (r.built) toast(S.ships(st) ? '機能が完成し、次の製品に入りました' : '機能が完成し、公開待ちに入りました');
  if (r.sequels.length) toast(D(r.sequels[0].id).name + 'を発売しました');
  if (r.blocked) toast('攻撃を1件防ぎました');
  if (r.gigs.length) toast(r.gigs[0].name + (r.gigs[0].ok ? 'に成功しました。' : 'に失敗しました。') + '報酬 ' + yen(r.gigs[0].yen));
  if (r.auto) toast('軽い障害が自動で直りました');
  if (r.recall) toast(st.job === 'iot' ? '不具合を遠隔更新で直しました。費用 ' + yen(r.recall) : '不具合で製品を回収しました。費用 ' + yen(r.recall));
  if (r.found) toast('検査で障害を1件防ぎました');
  if (r.lv) toast(st.lv === S.LEADER && st.job !== 'cto' ? 'リーダーに昇格しました。チームで人を雇えます' : `Lv${st.lv}に上がりました`);
  if (r.troubles.length > r.auto) toast(D(r.troubles[0].id).name + 'で障害が発生しました');
  if (over.hidden) paint();
  if (now - lastSave > 5000) save();
}
st = read();
if (st) { draw(); tick(); } else start();
setInterval(tick, 1000);
document.addEventListener('visibilitychange', () => document.hidden ? save() : tick());
addEventListener('pagehide', save);
}
