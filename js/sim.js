// ゲームの計算だけを置く。画面には触らない。時間の単位は「時間」。
(function (root) {
  const JOBS = {
    web: { name: 'WEBエンジニア', dev: 1.3, risk: 1.25, cap: 1, away: 8, debt: 1.15,
      note: '開発が速く、収益が伸びやすい。障害は多め。放置で進むのは8時間まで。' },
    infra: { name: 'インフラエンジニア', dev: 0.95, risk: 0.6, cap: 1.3, away: 12, debt: 1,
      note: '障害が少なく、同じサーバーで多くのユーザーを支えられる。放置で進むのは12時間まで。' },
    // runs: 解放に必要な転職の回数（その転職自体も数える）
    mobile: { name: 'モバイルエンジニア', dev: 1.1, risk: 1, cap: 1, away: 8, debt: 1, runs: 1,
      note: '作った機能をためて、まとめて公開する。多くためるほど話題になるが、不具合も出やすい。審査に3時間かかる。放置で進むのは8時間まで。' },
    data: { name: 'データサイエンティスト', dev: 0.85, risk: 1, cap: 1, away: 10, debt: 1, runs: 1,
      note: '利用データをためて、当たる機能を予測する。計測を優先すると早くたまるが、その間は収益が減る。放置で進むのは10時間まで。' },
    qa: { name: 'QAエンジニア', dev: 1.05, risk: 0.9, cap: 1, away: 10, debt: 1, runs: 1,
      note: '障害を起きる前に見つける。検査を深くするほど安全だが、公開は遅くなる。放置で進むのは10時間まで。' },
    security: { name: 'セキュリティエンジニア', dev: 0.95, risk: 0.9, cap: 1, away: 10, debt: 1, runs: 2,
      note: '攻撃を防ぐたびに信頼が上がり、信頼が高いほど単価も上がる。守りには毎時お金がかかる。放置で進むのは10時間まで。' },
    game: { name: 'ゲームエンジニア', dev: 1.05, risk: 1, cap: 1, away: 8, debt: 1, runs: 2,
      note: '発売直後に大きく稼ぎ、だんだん人気が落ちる。イベントで盛り返すか、続編を作るかを選ぶ。放置で進むのは8時間まで。' },
    embed: { name: '組み込みエンジニア', dev: 1, risk: 0.5, cap: 1, away: 12, debt: 1, runs: 2,
      note: '製品を出荷して、一度に大きく稼ぐ。不具合を残したまま出すと、回収で大きな損をする。放置で進むのは12時間まで。' },
    // 上位職。need: 必要な経験（組ごとに、どれか1つ）
    full: { name: 'フルスタックエンジニア', upper: 1, dev: 1.2, risk: 0.9, cap: 1.2, away: 10, debt: 1, need: [['web'], ['infra']],
      note: '人を雇わなくても3つのサービスを運用できる。1つに集中するか、すべてを並行して開発するかを選ぶ。放置で進むのは10時間まで。' },
    sre: { name: 'SRE', upper: 1, dev: 0.95, risk: 0.65, cap: 1.3, away: 14, debt: 1, need: [['infra'], ['qa', 'security']],
      note: '軽い障害は、放置中でも自動で直る。稼働率の目標を決め、守れれば単価が上がる。放置で進むのは14時間まで。' },
    pm: { name: 'プロダクトマネージャー', upper: 1, dev: 1.05, risk: 1, cap: 1.05, away: 10, debt: 1, need: [['data'], ['mobile', 'game']],
      note: 'ユーザーの要望を見て、次の機能のねらいを決める。支持が多いほどよく効く。放置で進むのは10時間まで。' },
    iot: { name: 'IoTアーキテクト', upper: 1, dev: 1.05, risk: 0.55, cap: 1.4, away: 12, debt: 1, need: [['embed'], ['infra']],
      note: '機器とサーバーをまとめて作る。売り切りで今稼ぐか、月額にして長く稼ぐかを選ぶ。不具合は遠隔の更新で安く直せる。放置で進むのは12時間まで。' },
    consult: { name: 'コンサルタント', upper: 1, dev: 0.9, risk: 0.9, cap: 1, away: 10, debt: 1, any: 2, trust: 50,
      note: '受託の案件で、短期に大きく稼ぐ。案件の間は、自分のサービスの開発が遅くなる。放置で進むのは10時間まで。' },
    cto: { name: 'CTO', upper: 1, dev: 0.95, risk: 0.9, cap: 1.1, away: 14, debt: 1, led: 1,
      note: '最初から人を雇え、5人まで増やせる。速さ、品質、育成のどれを組織の方針にするかを決める。放置で進むのは14時間まで。' },
  };
  const SERVICES = {
    calendar: { name: '予約カレンダー', note: 'お店の予約を受け付ける。手堅く伸びる。',
      users: 300, arpu: 4, cap: 700, cost: 300, up: 15000, price: 0, trust: 0, first: 0.05, trustHit: 1 },
    chat: { name: '社内チャット', note: '会社向け。ユーザーは少ないが単価が高い。止まると信頼を大きく失う。',
      users: 170, arpu: 16, cap: 420, cost: 900, up: 50000, price: 100000, trust: 18, first: 1, trustHit: 2 },
    photo: { name: '写真共有', note: '一般向け。ユーザーは一気に増えるが、サーバー代も重い。',
      users: 2600, arpu: 1.7, cap: 5200, cost: 2200, up: 120000, price: 500000, trust: 30, first: 3, trustHit: 1 },
  };
  // 職業によって作るものの呼び名が変わる。数値は同じ
  const ALIAS = {
    game: { calendar: ['落ちものパズル', '気軽に遊べる。手堅く伸びる。'], chat: ['対戦カードゲーム', '遊ぶ人は少ないが単価が高い。止まると信頼を大きく失う。'], photo: ['みんなの村づくり', '一般向け。遊ぶ人は一気に増えるが、サーバー代も重い。'] },
    embed: { calendar: ['温湿度センサー', 'お店や倉庫向け。手堅く売れる。'], chat: ['工場の制御装置', '台数は少ないが単価が高い。止まると信頼を大きく失う。'], photo: ['スマート照明', '家庭向け。台数は一気に増えるが、通信サーバーの費用も重い。'] },
    iot: { calendar: ['冷蔵庫の見守り', 'お店や倉庫向け。手堅く売れる。'], chat: ['工場の遠隔監視', '台数は少ないが単価が高い。止まると信頼を大きく失う。'], photo: ['スマートホーム', '家庭向け。台数は一気に増えるが、通信サーバーの費用も重い。'] },
  };
  const info = (st, id) => { const a = (ALIAS[st.job] || {})[id], s = get(st, id); return a ? { ...SERVICES[id], name: a[0] + (s && s.title > 1 ? s.title : ''), note: a[1] } : SERVICES[id]; };
  const DUTIES = {
    feat: { name: '新機能', role: 'フロントエンド' },
    debt: { name: '負債の返済', role: 'バックエンド' },
    infra: { name: 'インフラ増強', role: 'SRE' },
    qa: { name: '品質確認', role: 'QA' },
  };
  const NAMES = ['青木', '石田', '上原', '江口', '大西', '片桐', '木村', '黒田', '小松', '坂本', '柴田', '高木', '戸田', '中野', '早川', '藤井', '松尾', '水野', '森', '吉田'];
  // why: 起きやすくなる原因。fix: 開発時間で直す、pay: お金で直す
  const TROUBLES = [
    { why: 'load', title: 'DBの接続数が上限に達しました', fix: '接続プールを見直す', pay: 'DBを増強する' },
    { why: 'load', title: 'アクセス集中で応答が止まりました', fix: 'キャッシュを入れる', pay: 'サーバーを追加する' },
    { why: 'load', title: 'メモリ不足でプロセスが落ちました', fix: 'メモリリークを直す', pay: 'メモリを増やす' },
    { why: 'debt', not: ['embed', 'iot'], title: 'リリースした機能に不具合がありました', fix: '原因を直してテストを足す', pay: '外部に検証を頼む' },
    { why: 'debt', title: '夜間バッチが朝まで終わりませんでした', fix: '処理を分割する', pay: '処理用サーバーを借りる' },
    { why: 'debt', title: '古いライブラリが原因で停止しました', fix: 'まとめて更新する', pay: '移行を外注する' },
    { why: 'ops', title: 'TLS証明書の期限が切れました', fix: '更新を自動化する', pay: '監視サービスを契約する' },
    { why: 'ops', title: 'ログでディスクがいっぱいになりました', fix: 'ローテーションを設定する', pay: 'ログ基盤を契約する' },
    { why: 'sec', title: '不正ログインでアカウントが乗っ取られました', fix: '多要素認証を入れる', pay: '監視センターに依頼する' },
    { why: 'sec', title: '脆弱性を突かれ、情報が漏れました', fix: '入力の検証を見直す', pay: '脆弱性診断を頼む' },
    { why: 'sec', title: '大量の通信を送りつけられ停止しました', fix: '通信量の制限を入れる', pay: '防御サービスを契約する' },
  ];
  // work: 開発の手間、debt: 増える負債、find: 障害を事前に見つける割合
  const TESTS = [{ name: 'さっと', work: 1, debt: 1, find: 0.1 }, { name: '標準', work: 1.15, debt: 0.75, find: 0.35 }, { name: '徹底', work: 1.5, debt: 0.6, find: 0.65 }];
  const STOCK = 5, REVIEW = 3, COLLECT = 0.85; // モバイル: ためられる機能の数、審査の時間。COLLECT: 計測優先中の収益
  // block: 攻撃を防ぐ割合、rate: 収益に対する費用、base: サービスごとの毎時の費用
  const GUARDS = [{ name: '最低限', block: 0.4, rate: 0.01, base: 30 }, { name: '標準', block: 0.75, rate: 0.05, base: 80 }, { name: '厳重', block: 0.95, rate: 0.12, base: 200 }];
  const EVENT = 24, SALE = 0.6, DEMAND = 48, RECALL = 1.2; // イベントの間隔。組み込み: 出荷時に入る割合、たまる需要の上限（時間）、回収費用の割合
  const PAR = 0.55; // フルスタック: 並行開発での、1サービスあたりの速さ
  const SLOS = [{ goal: 99, up: 0.05 }, { goal: 99.5, up: 0.15 }, { goal: 99.9, up: 0.3 }], MISS = 0.1; // SRE: 稼働率の目標と単価の上乗せ、守れないときの値引き
  const AIMS = { grow: { name: 'ユーザー増' }, earn: { name: '単価アップ' }, calm: { name: '安心・安定' } }; // プロダクトマネージャー: 機能のねらい
  const GIGS = [{ name: '短期の技術支援', h: [3, 5], pay: 1, ok: 1, trust: 1 }, { name: 'システムの設計', h: [7, 11], pay: 1.4, ok: 0.9, trust: 3 }, { name: '炎上案件の立て直し', h: [9, 14], pay: 2, ok: 0.6, trust: 5 }];
  const ORGS = [{ name: '速さ' }, { name: '品質' }, { name: '育成' }]; // CTO
  const SELL = 2000000, KEEP = 0.1; // 売却できる評価額、次に持っていける割合
  const LEADER = 10, CHANGE = 20, SLOTS = 2, STAFF_MAX = 2;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  function rnd(st) { // 結果を読み込み直しで変えられないよう、乱数の状態も保存する
    st.seed = (st.seed + 0x6d2b79f5) | 0;
    let t = Math.imul(st.seed ^ (st.seed >>> 15), 1 | st.seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const need = lv => Math.round(100 * Math.pow(1.15, lv - 1));

  function fresh(job, now, seed) {
    const st = { v: 1, t: now, seed: seed | 0, job, lv: 1, exp: 0, funds: 50000, trust: 10,
      alloc: { feat: 40, debt: 20, infra: 25, learn: 15 }, services: [], focus: 'calendar',
      busy: 0, staff: [], cands: [], candT: 0, pending: [], nid: 1,
      carry: { web: 0, infra: 0, mobile: 0, data: 0, qa: 0, security: 0, game: 0, embed: 0, full: 0, sre: 0, pm: 0, iot: 0, consult: 0, cto: 0, exp: 0, runs: 0, sales: 0, led: 0, free: 0 }, hours: 0, collect: false, test: 1, guard: 1,
      par: false, slo: 1, aim: 'grow', gigs: [], gig: null, gigT: 0, org: 0 };
    st.services.push(service('calendar'));
    newCands(st);
    if (job === 'consult') newGigs(st);
    return st;
  }
  const service = id => ({ id, ver: 0, prog: 0, users: 0, debt: 0, tune: 0, server: 1, down: 0, risk: 1, bad: 0,
    stock: 0, rev: 0, revT: 0, buzz: 0, patch: 0, data: 0, hit: 1, // モバイル: stock〜patch、データ: data・hit
    heat: 2, ev: 0, evT: 0, seq: false, alt: 0, title: 1, // ゲーム: 人気、イベントの回数と待ち、続編を開発中か、中断中の進み、何作目か
    bug: 0, dem: 0, recT: 0, recYen: 0, sub: 0,
    unit: 1, req: { grow: 60, earn: 60, calm: 60 } }); // 組み込み: 残る不具合、たまった需要、回収までの時間と費用
  function migrate(st) { // 前の版の記録に、足りない項目を補う
    const d = fresh(st.job, st.t, 1);
    st.carry = { ...d.carry, ...st.carry }; for (const k in d) if (st[k] === undefined) st[k] = d[k];
    if (st.staff.length) st.carry.led = 1;
    st.services = st.services.map(s => ({ ...service(s.id), ...s }));
    return st;
  }
  const built = s => s.ver + s.stock + s.rev; // 公開待ちも含めて作り終えた版
  const live = s => s.ver > 0;
  const get = (st, id) => st.services.find(s => s.id === id);

  // ---- 計算式 ----
  const power = st => 1 + 0.05 * (st.lv - 1);
  const staffPay = st => st.staff.reduce((a, m) => a + m.pay, 0);
  function help(st, duty) { // サポートキャラの働き。資金が尽きている間は止まる
    if (st.funds <= 0) return 0;
    return st.staff.filter(m => m.duty === duty)
      .reduce((a, m) => a + 0.25 * m.skill * (1 + 0.1 * (m.lv - 1)) * (m.role === duty ? 1 : 0.5), 0) * (1 + 0.15 * st.carry.cto)
      * (st.job !== 'cto' ? 1 : st.org === 2 ? 1.2 : (st.org === 0) === (duty === 'feat') ? 1.9 : 1.2);
  }
  const own = st => power(st) * (1 - (st.job === 'cto' ? 0.05 : 0.1) * st.staff.length); // 部下のレビューで自分の時間が減る
  const work = (id, ver) => ver === 0 ? SERVICES[id].first
    : ver < 6 ? [0, 0.15, 0.4, 0.8, 1.3, 2][ver] : 2 * Math.pow(1.18, ver - 5);
  const effort = (st, s) => s.seq ? Math.max(2.5, 2 * work(s.id, built(s))) : work(s.id, built(s)) * (st.job === 'qa' && live(s) ? TESTS[st.test].work : 1);
  const hitRate = s => 0.1 + 0.85 * s.data / 100;
  const buzzOf = n => 0.09 * Math.pow(n, 1.5);
  const heavy = s => 1 - 0.5 * clamp((s.debt - 0.35) / 0.65, 0, 1); // 負債が重いサービスは使いにくく、ユーザーが離れる
  const target = (st, s) => live(s)
    ? SERVICES[s.id].users * Math.pow(1.2, s.ver - 1) * s.hit * (1 + s.buzz) * (st.job === 'game' ? s.heat : 1) * (1 + 0.08 * st.carry.mobile) * (1 + 0.05 * st.carry.pm) * heavy(s) * (0.8 + st.trust / 250) * (uptime(s) < 98 ? 0.85 : 1) : 0;
  const capacity = (st, s) => SERVICES[s.id].cap * Math.pow(1.6, s.server - 1) * (1 + s.tune)
    * JOBS[st.job].cap * (1 + 0.2 * st.carry.infra) * (1 + 0.1 * st.carry.full);
  const load = (st, s) => live(s) ? s.users / capacity(st, s) : 0;
  const ships = st => st.job === 'embed' || st.job === 'iot'; // 製品を出荷する職業
  const met = (st, s) => uptime(s) >= SLOS[st.slo].goal;
  const revenue = (st, s) => s.users * SERVICES[s.id].arpu * s.unit * (1 + 0.05 * st.carry.pm) * (st.job === 'sre' ? (met(st, s) ? 1 + SLOS[st.slo].up : 1 - MISS) : 1) * (st.job === 'iot' ? 0.4 + 0.85 * s.sub : 1) * (1 + 0.08 * st.carry.data) * (st.job === 'data' && st.collect ? COLLECT : 1) * (st.job === 'embed' ? 1 - SALE : 1)
    * (st.job === 'security' ? 1 + st.trust / 450 : 1); // 信頼が高いほど単価が上がる
  const guardCost = (st, s) => st.job === 'security' && live(s) ? GUARDS[st.guard].base + revenue(st, s) * GUARDS[st.guard].rate : 0;
  const cost = (st, s) => live(s) ? SERVICES[s.id].cost * Math.pow(1.6, s.server - 1) * Math.pow(0.85, st.carry.embed) * Math.pow(0.9, st.carry.iot) : 0;
  const price = (st, id) => Math.round(SERVICES[id].price * Math.pow(0.85, st.carry.game) / 1000) * 1000;
  const upPrice = (st, s) => Math.round(SERVICES[s.id].up * Math.pow(1.75, s.server - 1) * Math.pow(0.85, st.carry.consult) / 1000) * 1000;
  const uptime = s => 100 - s.bad;
  const attack = (st, s) => st.job === 'security' && live(s) ? 0.02 * Math.log10(10 + s.users) * s.risk : 0; // 1時間あたりに攻撃を受ける割合
  const leak = st => 1 - GUARDS[st.guard].block;
  const finds = st => st.job === 'qa' ? TESTS[st.test].find : 0;
  function hazard(st, s) { // 1時間あたりの障害の起きやすさ
    if (!live(s)) return 0;
    const l = load(st, s);
    return 0.02 * (1 + 3 * s.debt) * (1 + 5 * clamp(l - 0.7, 0, 1)) * s.risk
      * JOBS[st.job].risk * Math.pow(0.85, st.carry.infra) * Math.pow(0.9, st.carry.iot);
  }
  function chance(st, s, h) { // h時間以内に、防げずに障害が起きる見込み
    const p = Math.min(h, s.patch), z = hazard(st, s) + attack(st, s) * leak(st); // 審査待ちの修正は、通ってから効く
    return 1 - Math.exp(-(z * p + (s.patch ? z * PATCHED / s.risk : z) * (h - p)) * (1 - finds(st)));
  }
  const PATCHED = 0.7, AUTO = 0.5;
  const stocks = st => st.job === 'mobile' || ships(st); // 作った機能をためる職業
  const room = st => ships(st) ? 8 : STOCK;
  const full = (st, s) => stocks(st) && s.stock >= room(st);
  const wide = st => st.job === 'full' && st.par && st.services.length > 1; // 並行開発中か
  const making = st => wide(st) ? st.services : [get(st, st.focus)];
  function devRate(st, s, busy) { // busy: 自分が障害の対策にかかりきりか
    if (full(st, s)) return 0;
    const f = own(st) * JOBS[st.job].dev * (1 + 0.2 * st.carry.web) * (1 + 0.1 * st.carry.full) * st.alloc.feat / 40 * (st.gig ? 0.3 : 1) * (wide(st) ? PAR : 1);
    return ((busy ? 0 : f) + help(st, 'feat') / making(st).length) * (1 - 0.6 * s.debt);
  }
  const left = (st, s = get(st, st.focus)) => { // 今の開発が終わるまでの見込み
    const r = devRate(st, s, false), h = devRate(st, s, true), n = effort(st, s) - s.prog;
    if (full(st, s)) return Infinity;
    if (st.busy > 0) {
      const done = h * st.busy;
      if (done >= n) return n / h;
      return r > 0 ? st.busy + (n - done) / r : Infinity;
    }
    return r > 0 ? n / r : Infinity;
  };
  const expRate = st => 60 * (0.7 + 2 * st.alloc.learn / 100) * (1 + st.carry.exp);
  const totals = st => ({
    rev: st.services.reduce((a, s) => a + (s.down > 0 ? 0 : revenue(st, s)), 0),
    cost: st.services.reduce((a, s) => a + cost(st, s) + guardCost(st, s), 0), pay: staffPay(st),
    users: st.services.reduce((a, s) => a + s.users, 0),
  });

  // ---- 時間を進める ----
  const report = () => ({ hours: 0, gross: 0, loss: 0, cost: 0, pay: 0, exp: 0, lv: 0, users: 0,
    releases: [], troubles: [], built: 0, found: 0, guard: 0, blocked: 0, recall: 0, sequels: [], auto: 0, gigs: [], gig: 0, debt: [0, 0], series: [] });

  const trustUp = (st, x) => { st.trust += x * (1 - st.trust / 100) * (1 + 0.2 * st.carry.security) * (st.job === 'security' ? 1.6 : 1); };
  function step(st, dt, rep) {
    const p = own(st), a = st.alloc;
    st.hours += dt;
    let net = 0, gross = 0, lost = 0;
    for (const s of st.services) {
      if (!live(s)) continue;
      if (s.rev) { s.revT -= dt; if (s.revT <= 0) { const n = s.rev; s.rev = 0; s.revT = 0; release(st, s, rep, n); } }
      if (s.patch) { s.patch = Math.max(0, s.patch - dt); if (!s.patch) s.risk = PATCHED; }
      s.buzz *= Math.exp(-dt / 14);
      if (st.job === 'data') s.data = Math.min(100, s.data + 0.4 * Math.log10(10 + s.users) * (st.collect ? 4 : 1) * dt);
      const all = revenue(st, s) * dt, stop = Math.min(s.down, dt);
      gross += all; lost += all * stop / dt; net -= (cost(st, s) + guardCost(st, s)) * dt;
      rep.cost += cost(st, s) * dt; rep.guard += guardCost(st, s) * dt;
      if (st.job === 'game') { s.heat = 0.25 + (s.heat - 0.25) * Math.exp(-dt / 45); s.evT = Math.max(0, s.evT - dt); }
      if (ships(st)) {
        s.dem = Math.min(DEMAND, s.dem + dt);
        s.bug *= Math.exp(-0.25 * (Math.sqrt(p) * a.debt / 20 + help(st, 'debt') + help(st, 'qa')) * dt);
        if (s.recT) { s.recT -= dt; if (s.recT <= 0) { s.recT = 0; net -= s.recYen; rep.recall += s.recYen; st.trust = Math.max(0, st.trust - (st.job === 'iot' ? 2 : 4) * SERVICES[s.id].trustHit); s.recYen = 0; } }
      }
      s.down = Math.max(0, s.down - dt);
      s.bad = Math.min(20, s.bad * Math.exp(-dt / 72) + stop / 72 * 100);
      const goal = target(st, s);
      s.users += (goal - s.users) * (1 - Math.exp(-dt * (s.ver < 5 ? 3 : 0.25)));
      if (stop) s.users *= Math.exp(-0.03 * stop);
      if (uptime(s) >= 99.5) trustUp(st, 0.12 * dt);
      s.risk = 1 + (s.risk - 1) * Math.exp(-dt / 48);
      if (s.down <= 0 && rnd(st) < 1 - Math.exp(-hazard(st, s) * dt)) { if (finds(st) && rnd(st) < finds(st)) { rep.found++; gain(st, 10, rep); } else trouble(st, s, rep); }
      if (s.down <= 0 && attack(st, s) && rnd(st) < 1 - Math.exp(-attack(st, s) * dt)) {
        if (rnd(st) < leak(st)) trouble(st, s, rep, 'sec'); else { rep.blocked++; trustUp(st, 2); }
      }
    }
    if (st.gig) { // コンサルタント: 受託の案件
      st.gig.left -= dt;
      if (st.gig.left <= 0) {
        const g = st.gig, ok = rnd(st) < g.ok, yen = ok ? g.yen : Math.round(g.yen * 0.3);
        net += yen; rep.gig += yen; if (ok) { trustUp(st, g.trust); gain(st, 10 * g.hours, rep); } else st.trust = Math.max(0, st.trust - g.trust);
        rep.gigs.push({ name: g.name, ok, yen }); st.gig = null; newGigs(st);
      }
    } else if (st.job === 'consult') { st.gigT -= dt; if (st.gigT <= 0) newGigs(st); }
    net += gross - lost - staffPay(st) * dt;
    rep.gross += gross; rep.loss += lost; rep.pay += staffPay(st) * dt;
    st.funds = Math.max(0, st.funds + net); // 倒産はしない

    // 負債の返済とインフラ増強は、いちばん困っているサービスに回る
    const on = st.services.filter(live);
    if (on.length) {
      const d = on.reduce((x, y) => y.debt > x.debt ? y : x);
      d.debt = Math.max(0, d.debt - 0.013 * (Math.sqrt(p) * a.debt / 20 + help(st, 'debt')) * dt);
      const l = on.reduce((x, y) => load(st, y) > load(st, x) ? y : x);
      l.tune = Math.min(1.5, l.tune + 0.012 * (Math.sqrt(p) * a.infra / 25 + help(st, 'infra')) * dt);
    }
    const list = making(st), rate = list.map(s => devRate(st, s, st.busy > 0));
    st.busy = Math.max(0, st.busy - dt);
    for (const [i, f] of list.entries()) {
      f.prog += rate[i] * dt;
      if (f.prog < effort(st, f)) continue;
      f.prog = 0;
      if (stocks(st) && live(f)) { f.stock++; f.bug++; rep.built++; }
      else if (f.seq) sequel(st, f, rep);
      else release(st, f, rep, 1);
    }

    gain(st, expRate(st) * dt, rep);
    for (const m of st.staff) { m.exp += dt * (st.job === 'cto' && st.org === 2 ? 3 : 1); if (m.exp >= 24 * m.lv) { m.exp -= 24 * m.lv; m.lv++; } }
    st.candT -= dt; if (st.candT <= 0) newCands(st);
  }
  function gain(st, x, rep) {
    st.exp += x; rep.exp += x;
    while (st.exp >= need(st.lv)) { st.exp -= need(st.lv); st.lv++; rep.lv++; }
  }
  function sequel(st, s, rep) { // ゲーム: 続編を発売し、人気を最初に戻す
    s.seq = false; s.prog = s.alt; s.alt = 0; s.title++; s.hit *= 1.12; s.heat = 2; s.ev = 0; s.evT = 0; s.debt *= 0.4;
    trustUp(st, 1.2); gain(st, 30, rep); rep.sequels.push({ id: s.id, title: s.title });
  }
  function release(st, s, rep, n) { // n: まとめて公開する機能の数
    s.ver += n;
    if (s.ver === 1) s.users = SERVICES[s.id].users * 0.25;
    const add = 0.055 * JOBS[st.job].debt * n / (1 + help(st, 'qa')) * Math.pow(0.85, st.carry.qa) * (st.job === 'qa' ? TESTS[st.test].debt : 1) * (wide(st) || (st.job === 'cto' && st.org === 0) ? 1.25 : 1);
    if (st.job === 'pm' && s.ver > 1) { // 選んだねらいが、支持の多さに応じて効く。要望は毎回変わる
      const x = s.req[st.aim] / 100;
      if (st.aim === 'grow') s.hit *= 1 + 0.03 * x; if (st.aim === 'earn') s.unit *= 1 + 0.025 * x; if (st.aim === 'calm') { s.debt *= 1 - 0.12 * x; trustUp(st, 4 * x); }
      for (const k in AIMS) s.req[k] = 20 + Math.floor(rnd(st) * 17) * 5;
    }
    let hit;
    if (st.job === 'mobile' && s.ver > 1) { s.buzz += buzzOf(n); s.risk = Math.min(3, s.risk * (1 + 0.15 * (n - 1))); }
    if (st.job === 'data' && s.ver > 1) { hit = rnd(st) < hitRate(s); if (hit) s.hit *= 1.13; s.data = 0; }
    s.debt = Math.min(1, s.debt + (s.ver === 1 ? 0.03 : add));
    s.tune = Math.max(0, s.tune - 0.02 * n);
    for (let i = 0; i < n; i++) trustUp(st, 1.2);
    if (st.job === 'game' && s.ver > 1) s.heat = Math.min(2, s.heat + 0.03);
    gain(st, 15 * n, rep);
    rep.releases.push({ id: s.id, ver: s.ver, n, hit });
  }
  function trouble(st, s, rep, cause) {
    const w = { load: 0.3 + 4 * clamp(load(st, s) - 0.6, 0, 1), debt: 0.3 + 3 * s.debt, ops: 0.35 };
    const total = w.load + w.debt + w.ops; let r = rnd(st) * total, why = 'ops';
    if (r < w.load) why = 'load'; else if (r < w.load + w.debt) why = 'debt';
    if (cause) why = cause;
    const list = TROUBLES.map((t, i) => i).filter(i => TROUBLES[i].why === why && !(TROUBLES[i].not || []).includes(st.job));
    const kind = list[Math.floor(rnd(st) * list.length)];
    const care = Math.min(0.6, st.alloc.infra / 100 + 0.15 * help(st, 'infra'));
    let hours = (0.35 + 0.75 * rnd(st)) * (1 - care) * Math.pow(0.8, st.carry.sre);
    const auto = st.job === 'sre' && hours < AUTO; if (auto) hours *= 0.4; // SRE: 軽い障害は自動で直る
    s.down = hours;
    st.trust = Math.max(0, st.trust - (0.8 + 1.5 * hours) * SERVICES[s.id].trustHit * (why === 'sec' ? 1.6 : 1));
    const e = { n: st.nid++, id: s.id, kind, hours, at: st.now || st.t, loss: revenue(st, s) * hours };
    if (auto) { rep.auto++; rep.troubles.push(e); return; }
    s.risk = Math.min(3, s.risk * 1.5); // 手を打つまで再発しやすい
    // 同じサービスの未対応は最新の1件にまとめる
    st.pending = st.pending.filter(x => x.id !== s.id); st.pending.push(e);
    rep.troubles.push(e);
  }
  const fixCost = (st, e) => {
    const s = get(st, e.id);
    return { hours: 0.5 + Math.min(2.5, 0.12 * s.ver), yen: Math.max(5000, Math.round(revenue(st, s) * 5 / 1000) * 1000) };
  };
  function decide(st, n, how) { // how: fix / pay / wait
    const e = st.pending.find(x => x.n === n); if (!e) return false;
    const s = get(st, e.id), c = fixCost(st, e), why = TROUBLES[e.kind].why;
    if (how === 'pay') { if (st.funds < c.yen) return false; st.funds -= c.yen; s.risk = 0.8; s.patch = 0; if (why === 'load') s.tune = Math.min(1.5, s.tune + 0.35); }
    if (how === 'fix') { st.busy += c.hours; if (st.job === 'mobile') s.patch = REVIEW; else s.risk = PATCHED; if (why === 'debt') s.debt = Math.max(0, s.debt - 0.06); if (why === 'load') s.tune = Math.min(1.5, s.tune + 0.08); gain(st, 20, report()); }
    st.pending = st.pending.filter(x => x.n !== n);
    return true;
  }
  function after(st, n, how, h) { // その対策を選んだ場合の、h時間以内の障害率
    const c = JSON.parse(JSON.stringify(st)), id = c.pending.find(x => x.n === n).id;
    c.funds += 1e12; decide(c, n, how); return chance(c, get(c, id), h);
  }
  const avgDebt = st => { const on = st.services.filter(live), u = on.reduce((a, s) => a + s.users, 0); return u ? on.reduce((a, s) => a + s.debt * s.users, 0) / u : 0; };
  const avgUp = st => { const on = st.services.filter(live), u = on.reduce((a, s) => a + s.users, 0); return u ? on.reduce((a, s) => a + uptime(s) * s.users, 0) / u : 100; };

  // now まで進める。離れていた時間は職業ごとの上限で切る
  function advance(st, now, away) {
    const rep = report(), real = Math.max(0, now - st.t) / 3600000;
    const h = away ? Math.min(real, JOBS[st.job].away) : real;
    rep.real = real; rep.debt[0] = avgDebt(st); rep.from = st.t;
    const u0 = totals(st).users, n = Math.max(1, Math.ceil(h * 60));
    const every = Math.max(1, Math.ceil(n / 60));
    if (h > 0) for (let i = 0; i < n; i++) {
      st.now = st.t + (i + 1) * h / n * 3600000; step(st, h / n, rep);
      if (away && i % every === 0) rep.series.push(totals(st).rev);
    }
    delete st.now;
    rep.to = st.t + h * 3600000; rep.hours = h; rep.debt[1] = avgDebt(st); rep.users = totals(st).users - u0;
    st.t = Math.max(st.t, now); // 時計を戻しても得をしない
    if (now < st.t - 60000) st.t = now;
    return rep;
  }

  // ---- 操作 ----
  const eventPrice = (st, s) => Math.max(5000, Math.round(revenue(st, s) * 4 / 1000) * 1000);
  const eventGain = s => Math.min(2 - s.heat, 0.45 * Math.pow(0.8, s.ev)); // 人気の上限は2
  const popular = s => s.heat >= 1.8; // 人気が十分な間は開けない
  function event(st, id) { // ゲーム: お金で人気を戻す。同じ作品では効きが弱くなっていく
    const s = get(st, id), p = eventPrice(st, s); if (st.job !== 'game' || !live(s) || s.evT > 0 || popular(s) || st.funds < p) return false;
    st.funds -= p; s.heat += eventGain(s); s.ev++; s.evT = EVENT; return true;
  }
  function toggleSeq(st, id) { // 新機能と続編を切り替える。途中の進みはそれぞれ残る
    const s = get(st, id); if (st.job !== 'game' || !live(s)) return false;
    [s.prog, s.alt] = [s.alt, s.prog]; s.seq = !s.seq; return true;
  }
  const recallRate = s => 1 - Math.exp(-0.35 * s.bug);
  function saleOf(st, s, month) { // 組み込み・IoT: 今出荷すると入る額。month: 月額にする場合の元の価値
    const c = { ...s, ver: s.ver + s.stock };
    return Math.round(target(st, c) * SERVICES[s.id].arpu * (1 + 0.08 * st.carry.data) * SALE * s.dem * (1 + 0.05 * (s.stock - 1)) * (st.job === 'iot' && !month ? 1 - s.sub : 1));
  }
  const recallYen = (st, s, month) => Math.round(saleOf(st, s, month) * (st.job === 'iot' ? (month ? 0.25 : 0.5) : RECALL)); // 不具合が出たときの費用
  const subAfter = s => s.sub + (1 - s.sub) * Math.min(0.6, 0.08 * s.stock); // 月額で出荷した後の、月額の割合
  function ship(st, id, month) { // 入った金額を返す。月額なら0
    const s = get(st, id); if (!ships(st) || !s.stock) return 0;
    month = !!month && st.job === 'iot';
    const yen = month ? 0 : saleOf(st, s), fee = recallYen(st, s, month), n = s.stock, bad = rnd(st) < recallRate(s);
    if (month) s.sub = subAfter(s);
    s.stock = 0; s.bug = 0; s.dem = 0; st.funds += yen; release(st, s, report(), n);
    if (bad) { s.recT = s.recT || 3 + 9 * rnd(st); s.recYen += fee; }
    return yen;
  }
  function submit(st, id) { // モバイル: ためた機能をまとめて審査に出す
    const s = get(st, id); if (st.job !== 'mobile' || !s.stock || s.rev) return false;
    s.rev = s.stock; s.stock = 0; s.revT = REVIEW; return true;
  }
  const slots = st => SLOTS + (st.staff.length || st.job === 'full' ? 1 : 0);
  const staffMax = st => st.job === 'cto' ? 5 : STAFF_MAX;
  const leads = st => st.job === 'cto' || st.lv >= LEADER; // 人を雇えるか
  // コンサルタント: 案件の候補。報酬は自分のサービスの規模と信頼で決まる
  function newGigs(st) {
    st.gigs = GIGS.map(g => ({ name: g.name, hours: Math.round((g.h[0] + (g.h[1] - g.h[0]) * rnd(st)) * 2) / 2, pay: g.pay * (0.85 + 0.3 * rnd(st)), ok: g.ok, trust: g.trust }));
    st.gigT = 12;
  }
  const gigYen = (st, g) => Math.round(g.hours * g.pay * (2500 + 0.5 * totals(st).rev) * (1 + st.trust / 100) / 1000) * 1000;
  function takeGig(st, i) {
    const g = st.gigs[i]; if (st.job !== 'consult' || st.gig || !g) return false;
    st.gig = { ...g, left: g.hours, yen: gigYen(st, g) }; return true;
  }
  function canOpen(st, id) {
    const d = SERVICES[id];
    if (get(st, id)) return 'もう始めています';
    if (st.services.length >= slots(st)) return 'サポートキャラを雇うと、3つ目を始められます';
    if (st.trust < d.trust) return '信頼が' + d.trust + '必要です';
    if (st.funds < price(st, id)) return '資金が足りません';
    return '';
  }
  function open(st, id) { if (canOpen(st, id)) return false; st.funds -= price(st, id); st.services.push(service(id)); st.focus = id; return true; }
  function upgrade(st, id) { const s = get(st, id), p = upPrice(st, s); if (!live(s) || st.funds < p) return false; st.funds -= p; s.server++; return true; }
  function newCands(st) {
    const used = st.staff.map(m => m.name), roles = Object.keys(DUTIES);
    st.cands = [];
    for (let i = 0; i < 3; i++) {
      let name; do name = NAMES[Math.floor(rnd(st) * NAMES.length)]; while (used.includes(name)); used.push(name);
      const skill = clamp(1 + Math.floor(rnd(st) * 3 + st.trust / 35), 1, 5);
      const role = roles.splice(Math.floor(rnd(st) * roles.length), 1)[0];
      const pay = Math.round(500 * Math.pow(skill, 1.4) * (0.85 + 0.3 * rnd(st)) / 50) * 50;
      st.cands.push({ name, role, duty: role, skill, pay, lv: 1, exp: 0, look: Math.floor(rnd(st) * 4) });
    }
    st.candT = st.job === 'cto' ? 6 : 12;
  }
  const hirePrice = (st, m) => Math.round(m.pay * 30 * Math.pow(0.85, st.carry.consult));
  function hire(st, i) {
    const m = st.cands[i];
    if (!m || !leads(st) || st.staff.length >= staffMax(st) || st.funds < hirePrice(st, m)) return false;
    st.funds -= hirePrice(st, m); st.carry.led = 1; st.cands.splice(i, 1); st.staff.push(m); return true;
  }
  const canFire = st => !(st.staff.length === 1 && st.job !== 'full' && st.services.length > SLOTS); // 3つ運用中は最後の1人を外せない
  function fire(st, i) { if (!canFire(st)) return false; st.staff.splice(i, 1); return true; }
  const carryAfter = st => 1 + st.carry.exp + (st.lv - 10) * 0.1;
  // 職業の条件。今の職業の経験も、転職すれば残るので数える
  const done = (st, j) => st.carry[j] > 0 || st.job === j;
  function needs(st, job) {
    const x = JOBS[job], out = [];
    if (x.runs) out.push({ text: '転職' + x.runs + '回目から', ok: x.runs <= st.carry.runs + 1 });
    for (const g of x.need || []) out.push({ text: g.map(j => JOBS[j].name).join('か') + 'の経験', ok: g.some(j => done(st, j)) });
    if (x.any) out.push({ text: '基本職' + x.any + 'つの経験', ok: Object.keys(JOBS).filter(j => !JOBS[j].upper && done(st, j)).length >= x.any });
    if (x.trust) out.push({ text: '信頼' + x.trust + '以上', ok: st.trust >= x.trust });
    if (x.led) out.push({ text: '上位職1つの経験', ok: Object.keys(JOBS).some(j => JOBS[j].upper && j !== 'cto' && done(st, j)) }, { text: '人を雇った経験', ok: !!st.carry.led });
    return out;
  }
  const unlocked = (st, job) => !!st.carry.free || needs(st, job).every(x => x.ok); // 次の転職で選べるか
  // 事業売却。評価額は、収益と伸びと稼働率で上がり、負債で下がる
  const shipping = (st, s) => ships(st) ? s.users * SERVICES[s.id].arpu * (1 + 0.08 * st.carry.data) * SALE * (st.job === 'iot' ? 1 - s.sub : 1) : 0; // 出荷の売上を1時間あたりにならした額
  function value(st) {
    let base = 0, all = 0;
    const w = { growth: 0, up: 0, debt: 0 };
    for (const s of st.services.filter(live)) {
      const r = Math.max(0, revenue(st, s) + shipping(st, s) - cost(st, s) - guardCost(st, s)) * 60;
      const g = clamp(target(st, s) / Math.max(1, s.users), 0.8, 1.3), u = clamp(1 - 0.06 * s.bad, 0.6, 1), d = 1 - 0.6 * s.debt;
      base += r; all += r * g * u * d - s.recYen; w.growth += r * g; w.up += r * u; w.debt += r * d;
    }
    for (const k in w) w[k] = base ? w[k] / base : 1;
    return { yen: Math.max(0, Math.round(all / 1000) * 1000), base, ...w };
  }
  const canSell = st => value(st).yen >= (st.carry.free ? 1 : SELL);
  const sellKeep = st => ({ funds: Math.round(value(st).yen * KEEP / 1000) * 1000, trust: 10 + Math.max(0, st.trust - 10) * 0.4 });
  function sell(st, now) { // 職業と経験はそのまま、Lv1から次の事業を始める
    if (!canSell(st)) return null;
    const k = sellKeep(st), n = fresh(st.job, now, st.seed);
    n.carry = { ...st.carry, sales: st.carry.sales + 1 }; n.funds += k.funds; n.trust = k.trust;
    return n;
  }
  function change(st, job, now) {
    if (st.lv < CHANGE || !unlocked(st, job)) return null;
    const n = fresh(job, now, st.seed);
    n.carry = { ...st.carry, exp: carryAfter(st) - 1, runs: st.carry.runs + 1 };
    n.carry[st.job]++;
    return n;
  }
  // 1つ動かしたとき、残りは動かし始めた時点の比率を保って合計100にする
  function share(base, key, val) {
    val = clamp(Math.round(val / 5) * 5, 0, 100);
    const ks = Object.keys(base).filter(k => k !== key), rest = (100 - val) / 5;
    let sum = ks.reduce((a, k) => a + base[k], 0);
    const raw = ks.map(k => sum ? rest * base[k] / sum : rest / ks.length), out = { ...base, [key]: val };
    const fl = raw.map(Math.floor); let r = rest - fl.reduce((a, b) => a + b, 0);
    raw.map((x, i) => [x - fl[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (r-- > 0) fl[i]++; });
    ks.forEach((k, i) => out[k] = fl[i] * 5);
    return out;
  }

  const api = { PAR, SLOS, MISS, AIMS, ORGS, SELL, KEEP, AUTO, ships, met, wide, making, recallYen, subAfter, staffMax, leads, gigYen, takeGig, needs, value, canSell, sellKeep, sell, info, GUARDS, EVENT, RECALL, guardCost, price, stocks, room, event, eventPrice, eventGain, popular, toggleSeq, recallRate, saleOf, ship, TESTS, STOCK, REVIEW, COLLECT, migrate, built, effort, hitRate, buzzOf, full, submit, unlocked, JOBS, SERVICES, DUTIES, TROUBLES, LEADER, CHANGE, STAFF_MAX, need, fresh, get, live, load, capacity, revenue, cost, upPrice,
    uptime, chance, work, left, expRate, totals, report, advance, decide, after, fixCost, avgDebt, avgUp, slots, canOpen, open, upgrade,
    hirePrice, hire, canFire, fire, carryAfter, change, share, staffPay };
  if (typeof module !== 'undefined') module.exports = api; else root.Sim = api;
})(typeof window !== 'undefined' ? window : globalThis);
