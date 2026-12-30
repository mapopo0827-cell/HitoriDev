// 画面。物語は story.js に任せる。
{
const S = Story, KEY = 'engineer22.v1', app = document.getElementById('app');
let st = null;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} };
function read() { try { const d = JSON.parse(localStorage.getItem(KEY)); return d && d.v === 1 && d.at <= S.SCENES.length ? d : null; } catch { return null; } }

// ---- 絵: 背景（時間と場所）と、話している人 ----
const SKY = { morning: ['#f7cf8a', '#fff1cf', '#d98f56', '#a9603f', 70], day: ['#a9d9e6', '#fff8dc', '#7fb0b8', '#4f7f86', 48], dusk: ['#ee9a62', '#ffe0a3', '#b95f48', '#7a3d3c', 82], night: ['#16304a', '#f3ecd2', '#27475f', '#0f2336', 46], meeting: ['#a9d9e6', '#fff8dc', '#7fb0b8', '#4f7f86', 48], bed: ['#f7cf8a', '#fff1cf', '#d98f56', '#a9603f', 84], phone: ['#16304a', '#f3ecd2', '#27475f', '#0f2336', 46] };
const LOOK = { // 服、髪、髪型、めがね
  miura: ['#5fa07a', '#2b1d1a', 'bob', 1], haya: ['#df5a35', '#5b3a26', 'mess', 0], onishi: ['#33505a', '#6a6a66', 'short', 1], shira: ['#e8b04b', '#23303a', 'tie', 0], mother: ['#a56a5c', '#54443d', 'bun', 0],
};
const FLAT = new Set(['retro', 'fire', 'hayaTired', 'leave', 'echo', 'family', 'pStart', 'pMiura', 'pLead']); // 笑っていない場面
function person(id, x, flat) {
  const [top, hair, cut, glass] = LOOK[id];
  const back = { bob: 'M-44 -6q-4-56 44-56t44 56v34h-88z', mess: '', short: '', tie: 'M30 -30q34 4 26 58l-14 10q2-34-14-40z', bun: 'M-16 -62a18 16 0 1 1 32 0z' }[cut];
  const front = { bob: 'M-37 4q-6-56 37-56t37 56q-6-26-20-34-24 14-46 8-6 10-8 26z', mess: 'M-38 0q-10-44 14-50l4-10 12 6 12-8 8 9 14-2-1 11q18 8 12 44-6-20-14-26-10 6-20 0-12 8-24 2-12 6-17 24z', short: 'M-36-4q-4-46 36-46t36 46q-5-20-12-26-24 6-48 0-8 8-12 26z', tie: 'M-37 2q-6-54 37-54t37 54q-8-22-18-32-20 18-44 14-8 6-12 18z', bun: 'M-37 2q-6-54 37-54t37 54q-8-26-37-32-29 6-37 32z' }[cut];
  return `<g transform="translate(${x} 128)"><path d="${back}" fill="${hair}"/><path d="M-84 112q2-54 50-60h68q48 6 50 60z" fill="${top}"/><path d="M-14 30h28v26q-14 12-28 0z" fill="#cf9270"/><ellipse rx="36" ry="42" fill="#e9b792"/><path d="${front}" fill="${hair}"/><path d="M-14 3v7M14 3v7" stroke="#2b1d1a" stroke-width="5" stroke-linecap="round"/><path d="${flat ? 'M-7 26h14' : 'M-8 24q8 5 16 0'}" fill="none" stroke="#8a4f33" stroke-width="3" stroke-linecap="round"/>${glass ? '<path d="M-25-2h20v17h-20zM5-2h20v17H5zM-5 4H5" fill="none" stroke="#17211f" stroke-width="2.500"/>' : ''}</g>`;
}
function art(bg, who, flat) {
  const [sky, sun, far, near, y] = SKY[bg], dark = bg === 'night' || bg === 'phone';
  const win = (x, w) => `<path d="M${x - 6} 20h${w + 12}v130h-${w + 12}z" fill="#0a3a3e"/><path d="M${x} 26h${w}v118h-${w}z" fill="${sky}"/><circle cx="${x + w * .72}" cy="${y}" r="13" fill="${sun}"/><path d="M${x} 144v-28h${w * .2}v-16h${w * .2}v22h${w * .16}v-34h${w * .2}v28h${w * .24}v28z" fill="${far}"/><path d="M${x} 144v-12h${w * .3}v-10h${w * .25}v14h${w * .45}v8z" fill="${near}"/>${dark ? `<path d="M${x + w * .08} 122h5v5h-5zM${x + w * .27} 108h5v5h-5zM${x + w * .62} 98h5v5h-5zM${x + w * .85} 124h5v5h-5z" fill="#e8b04b"/>` : ''}<path d="M${x + w / 2 - 2} 26h4v118h-4z" fill="#0a3a3e"/>`;
  let scene;
  if (bg === 'bed') scene = win(236, 118) + '<path d="M0 176h390v64H0z" fill="#8a4f33"/><path d="M0 150h44v90H0z" fill="#6d3c26"/><path d="M36 172h330q24 0 24 26v42H36z" fill="#dfe9e4"/><path d="M40 156q0-14 16-14h54q16 0 16 14v18H40z" fill="#f5f6f3"/><path d="M58 150q0-26 28-26t28 26q0 20-28 20t-28-20z" fill="#2b1d1a"/><path d="M108 172q30-34 96-26 70 6 104 26 60 8 82 10v58H96z" fill="#5fa07a"/><path d="M108 172q30-34 96-26-46 8-66 94H96z" fill="#78b591"/>';
  else if (bg === 'phone' && !who) scene = win(30, 118) + '<path d="M0 190h390v50H0z" fill="#5a3222"/><path d="M196 60l176 150H150z" fill="#1d6a6f" opacity=".55"/><path d="M196 96h72q8 0 8 8v104h-88V104q0-8 8-8z" fill="#072c2f"/><path d="M194 106h76v92h-76z" fill="#f6dfa8"/><text x="232" y="146" text-anchor="middle" font-size="25" font-weight="700" fill="#17211f">3:12</text><path d="M206 162h52v18h-52z" fill="#df5a35"/><path d="M180 82l-14-12M172 104h-18M284 82l14-12M292 104h18" stroke="#e8b04b" stroke-width="5" stroke-linecap="round"/>';
  else {
    scene = bg === 'meeting' ? win(24, 104) + '<path d="M262 24h106v76H262z" fill="#f5f6f3"/><path d="M274 42h50M274 56h72M274 70h36" stroke="#0f5257" stroke-width="5"/><path d="M320 84l12-14 12 8 14-20" fill="none" stroke="#df5a35" stroke-width="4"/>' : win(who ? 24 : 236, 118) + `<path d="M${who ? 278 : 24} 86h88v5h-88z" fill="#0a3a3e"/><path d="M${who ? 286 : 32} 52h10v34h-10zM${who ? 299 : 45} 46h12v40h-12zM${who ? 314 : 60} 56h9v30h-9z" fill="#e8b04b"/><path d="M${who ? 330 : 76} 50h10v36h-10z" fill="#df5a35"/>`;
    scene += who ? person(who, 200, flat) + '<path d="M0 212h390v28H0z" fill="#8a4f33"/><path d="M0 212h390v6H0z" fill="#c07a4d"/>' : '<path d="M0 204h390v36H0z" fill="#8a4f33"/><path d="M0 204h390v6H0z" fill="#c07a4d"/><path d="M86 196h36v10H86zM196 196h36v10h-36z" fill="#072c2f"/><path d="M52 122h104v76H52zM162 122h104v76H162z" fill="#072c2f"/><path d="M57 127h94v66H57z" fill="#12363a"/><path d="M167 127h94v66h-94z" fill="#eef3ee"/><path d="M66 138h36M66 148h52M66 158h28M66 168h44M66 178h24" stroke="#8fd0c4" stroke-width="4"/><path d="M176 182l16-14 14 6 18-22 14 8 14-18" fill="none" stroke="#0f5257" stroke-width="4"/><path d="M106 240q0-42 34-48h40q34 6 34 48z" fill="#e8b04b"/><path d="M130 158q0-30 30-30t30 30q0 32-30 38-30-6-30-38z" fill="#2b1d1a"/>';
  }
  const label = { morning: '朝', day: '昼', dusk: '夕方', night: '夜', meeting: '会議室', bed: '朝の寝室', phone: '夜中の部屋で鳴る電話' }[bg];
  return `<div class="art"><svg viewBox="0 0 390 240" role="img" aria-label="${who ? S.WHO[who].name + '、' : ''}${who && bg === 'phone' ? '電話' : label}"><path d="M0 0h390v240H0z" fill="${dark ? '#0c4348' : '#196469'}"/>${scene}</svg></div>`;
}

// ---- 画面 ----
const P = a => a.map(x => `<p>${x}</p>`).join('');
const cond = () => st.en >= 65 ? '元気' : st.en >= 40 ? 'ふつう' : st.en >= 20 ? '疲れている' : '限界に近い';
const place = sc => sc.y === 5 && st.f.path ? S.PATHS[st.f.path].co : 'ハルニレシステム';
const WORD = { skill: ['腕が上がった', '腕が落ちた'], trust: ['信頼が増えた', '信頼が減った'], en: ['元気が戻った', '元気が減った'] };
const diff = d => Object.entries(d).map(([k, v]) => { const big = Math.abs(v) >= (k in S.WHO ? 3 : 14) ? (v > 0 ? 'とても' : '大きく') : ''; return `<li class="${v < 0 ? 'down' : ''}">${k in S.WHO ? `${S.WHO[k].name}との距離が${v > 0 ? '近づいた' : '離れた'}` : big && k === 'en' ? (v > 0 ? '元気がすっかり戻った' : '元気が大きく減った') : big && v > 0 ? (k === 'skill' ? '腕が大きく上がった' : '信頼が大きく増えた') : WORD[k][v > 0 ? 0 : 1]}</li>`; }).join('');
function show(html) { app.innerHTML = html; scrollTo(0, 0); app.focus({ preventScroll: true }); }
function title() {
  show(`${art('morning', null)}<div class="title"><h1>22歳、エンジニア。</h1><p>はじめての職場から、27歳の春まで。</p></div><div class="body"><p>5年間に起きる16の出来事で、どうするかを選びます。正解はありません。選んだことは、忘れたころに返ってきます。</p></div>
<div class="picks">${st ? `<button class="go" data-do="resume">続きから</button><button data-do="begin">最初から始める</button>` : '<button class="go" data-do="begin">入社する</button>'}</div>`);
}
function draw() {
  if (st.at >= S.SCENES.length) return end();
  const sc = S.scene(st), r = st.shown, head = `${art(sc.bg, sc.who, FLAT.has(sc.id))}<div class="when"><b>${S.age(sc)}歳　${sc.m}月</b><span>${place(sc)}<br>体調：${cond()}</span></div>`;
  if (r) { const last = sc.id === 'last'; show(`${head}<div class="body new"><p class="did">${r.t}</p>${P(r.out)}<ul class="diff" aria-label="変わったこと">${diff(r.diff)}</ul></div><div class="picks"><button class="go" data-do="next">${last ? '5年間を振り返る' : gap()}</button></div>`); return; }
  const w = sc.who && S.WHO[sc.who];
  show(`${head}<div class="body new">${sc.from ? `<div class="from">${sc.from(st)}</div>` : ''}${w ? `<div class="who"><b>${w.name}</b>${w.role}</div>` : ''}${P(sc.text(st))}</div>
<div class="picks">${S.opts(st).map((o, i) => S.open(o) ? `<button data-do="pick:${i}">${o.t}${o.from ? `<small>${o.from}</small>` : ''}</button>` : `<button disabled>${o.t}<small>${o.lock || '今は、その元気がない'}</small></button>`).join('')}</div>`);
}
function gap() { // 次の場面までの月日
  const c = JSON.parse(JSON.stringify(st)), m = S.month(S.scene(c)); S.next(c); const d = S.month(S.scene(c)) - m;
  return d >= 12 ? '1年後へ' : `${d}か月後へ`;
}
function end() {
  const R = S.resume(st);
  show(`<article class="cv"><h1>職務経歴書</h1><p class="sum">${R.sum}</p>${R.jobs.map(j => `<section><p class="t">${j.when}</p><h2>${j.co}</h2>${j.role ? `<p class="t">${j.role}</p>` : ''}<ul>${j.list.map(x => `<li>${x}</li>`).join('')}</ul></section>`).join('')}
${R.quotes.length ? `<section><h2>一緒に働いた人から</h2>${R.quotes.map(q => `<blockquote>「${q.text.replace(/「/g, '『').replace(/」/g, '』')}」<cite>${q.who}</cite></blockquote>`).join('')}</section>` : ''}<section><h2>これから</h2><p>次の5年に欲しいもの：${R.want}</p></section></article>
<section class="unsaid"><h2>経歴書には書かなかったこと</h2><ul>${R.unsaid.map(x => `<li>${x}</li>`).join('')}</ul></section>
<section class="tease"><h2>次の年</h2>${P(R.tease)}</section><div class="picks" style="padding-top:20px"><p style="font-size:14px;line-height:1.7;color:var(--sub)">試作はここまでです。この続きが気になったかどうかを、教えてください。</p><button class="go" data-do="begin">別の5年間を生きる</button><button class="text" data-do="title">最初の画面に戻る</button></div>`);
}
const ACT = {
  begin: () => { st = S.fresh(); save(); draw(); }, resume: draw, title,
  pick: i => { if (S.choose(st, +i)) { save(); draw(); } }, next: () => { S.next(st); save(); draw(); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (!b || b.disabled) return; const [a, x] = b.dataset.do.split(':'); ACT[a](x); });
app.tabIndex = -1; st = read(); title();
}
