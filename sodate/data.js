// 中身だけを置く。題材や独り言は、ここに足せば増える。
(function (root) {
const STATS = { impl: '実装力', arch: '設計力', db: 'DB知識', data: 'データ分析', infra: 'インフラ知識', trouble: '障害対応', quality: '品質意識', test: 'テスト設計', ai: 'AI活用力', ui: 'UIデザイン', ux: 'UX設計', color: '色彩感覚', logic: '論理的思考', comm: 'コミュ力', curio: '好奇心', focus: '集中力' };
const CATS = { dev: ['開発', ['impl', 'arch']], data: ['データ', ['db', 'data']], infra: ['インフラ', ['infra', 'trouble']], quality: ['品質', ['quality', 'test']], ai: ['AI', ['ai']], design: ['デザイン', ['ui', 'ux', 'color']], human: ['人間力', ['logic', 'comm', 'curio', 'focus']] };
// add: 行動そのもので伸びる分、theme: 題材の能力が伸びる割合、xp: 題材の習得の進み
const ACTS = {
  code: { name: 'コーディング練習', short: '練習', up: '実装力', add: { impl: 1 }, theme: 1, xp: 1, stress: 9 },
  book: { name: '技術書を読む', short: '読書', up: '題材の知識', add: { logic: 0.4 }, theme: 1.35, xp: 1, stress: 7 },
  ask: { name: '先輩に質問', short: '質問', up: '2か月、伸びが1.5倍', add: { comm: 0.9 }, theme: 0.4, xp: 0.5, stress: 3 },
  review: { name: 'コードレビュー', short: 'レビュー', up: '品質意識', add: { quality: 0.9, arch: 0.5 }, theme: 0.6, xp: 0.7, stress: 8 },
  project: { name: '案件に参加', short: '案件', up: '実務経験', add: { comm: 0.5, trouble: 0.3, impl: 0.3 }, theme: 1.1, xp: 1.5, stress: 17 },
  rest: { name: '休憩する', short: '休憩', up: 'ストレスが減る', add: { curio: 0.3 }, theme: 0, xp: 0, stress: -40 },
};
// 題材。by: 先に習得する題材
const SKILLS = {
  html: { name: 'HTML', cat: 'design', s: { ui: 1, ux: 0.5 } }, css: { name: 'CSS', cat: 'design', s: { ui: 0.8, color: 0.9 } },
  svg: { name: 'SVG', cat: 'design', s: { color: 1.1, ui: 0.8 }, by: 'css' }, figma: { name: '画面設計', cat: 'design', s: { ux: 1.2, ui: 0.8 }, by: 'html' },
  palette: { name: '配色', cat: 'design', s: { color: 1.4, ui: 0.4 }, by: 'css' }, type: { name: '文字組み', cat: 'design', s: { ui: 1.2, focus: 0.5 }, by: 'html' }, motion: { name: 'アニメーション', cat: 'design', s: { ui: 0.8, color: 0.5, impl: 0.5 }, by: 'svg' },
  research: { name: 'ユーザー調査', cat: 'design', s: { ux: 1.2, comm: 0.6 }, by: 'figma' }, a11y: { name: 'アクセシビリティ', cat: 'design', s: { ux: 1, quality: 0.6 }, by: 'figma' },
  js: { name: 'JavaScript', cat: 'dev', s: { impl: 0.8, ux: 0.8 } }, react: { name: 'React', cat: 'dev', s: { impl: 0.8, ux: 0.8, ui: 0.5 }, by: 'js' },
  java: { name: 'Java', cat: 'dev', s: { arch: 1, impl: 0.6 } }, go: { name: 'Go', cat: 'dev', s: { impl: 0.9, infra: 0.5, arch: 0.4 }, by: 'java' }, api: { name: 'API設計', cat: 'dev', s: { arch: 1.4, logic: 0.5 }, by: 'java' },
  sql: { name: 'SQL', cat: 'data', s: { db: 1.2, logic: 0.4 } }, pg: { name: 'PostgreSQL', cat: 'data', s: { db: 1.4, trouble: 0.4 }, by: 'sql' }, stat: { name: '統計', cat: 'data', s: { data: 1.3, logic: 0.6 }, by: 'sql' },
  linux: { name: 'Linux', cat: 'infra', s: { infra: 1, trouble: 0.5 } }, docker: { name: 'Docker', cat: 'infra', s: { infra: 1.2, arch: 0.4 }, by: 'linux' }, net: { name: 'ネットワーク', cat: 'infra', s: { infra: 1.1, logic: 0.5 }, by: 'linux' },
  watch: { name: '監視', cat: 'infra', s: { trouble: 1.5, focus: 0.4 }, by: 'linux' }, aws: { name: 'AWS', cat: 'infra', s: { infra: 1.2, trouble: 0.6 }, by: 'docker' },
  unit: { name: '単体テスト', cat: 'quality', s: { test: 1.1, quality: 0.5 } }, e2e: { name: 'E2Eテスト', cat: 'quality', s: { test: 1.3, ux: 0.4 }, by: 'unit' }, ts: { name: 'TypeScript', cat: 'quality', s: { quality: 1, impl: 0.6 }, by: 'js' }, doc: { name: '技術文書', cat: 'human', s: { comm: 1.1, quality: 0.6 }, by: 'unit' },
  python: { name: 'Python', cat: 'data', s: { data: 0.9, ai: 0.6 } }, ml: { name: '機械学習', cat: 'ai', s: { ai: 1.1, data: 0.7 }, by: 'python' }, prompt: { name: 'プロンプト設計', cat: 'ai', s: { ai: 1.4, comm: 0.4 }, by: 'python' },
  git: { name: 'Git', cat: 'dev', s: { quality: 0.6, comm: 0.5, impl: 0.4 } }, php: { name: 'PHP', cat: 'dev', s: { impl: 0.9, db: 0.5 } }, ruby: { name: 'Ruby', cat: 'dev', s: { impl: 0.9, curio: 0.6 }, by: 'php' }, swift: { name: 'Swift', cat: 'dev', s: { impl: 0.9, ui: 0.6 }, by: 'js' },
  kotlin: { name: 'Kotlin', cat: 'dev', s: { impl: 0.8, arch: 0.4, ux: 0.4 }, by: 'java' }, cs: { name: 'C#', cat: 'dev', s: { arch: 0.8, impl: 0.7 }, by: 'java' }, rust: { name: 'Rust', cat: 'dev', s: { impl: 1, arch: 0.4, focus: 0.5 }, by: 'go' },
  shell: { name: 'シェルスクリプト', cat: 'infra', s: { infra: 0.9, impl: 0.5 } }, backup: { name: 'バックアップと復旧', cat: 'infra', s: { trouble: 1.2, infra: 0.5 }, by: 'linux' }, k8s: { name: 'Kubernetes', cat: 'infra', s: { infra: 1.3, trouble: 0.5 }, by: 'docker' }, iac: { name: '構成のコード化', cat: 'infra', s: { infra: 1.2, quality: 0.5 }, by: 'aws' },
  sheet: { name: '表計算', cat: 'data', s: { data: 1, logic: 0.4 } }, viz: { name: 'データの可視化', cat: 'data', s: { data: 1.1, color: 0.5 }, by: 'sheet' }, model: { name: 'データ設計', cat: 'data', s: { db: 1.1, arch: 0.6 }, by: 'sql' }, pipe: { name: 'データ基盤', cat: 'data', s: { data: 0.8, db: 0.8, infra: 0.3 }, by: 'python' },
  genai: { name: '生成AIの活用', cat: 'ai', s: { ai: 1, curio: 0.5 } }, rag: { name: '社内文書の検索AI', cat: 'ai', s: { ai: 1, db: 0.7 }, by: 'genai' }, agent: { name: 'AIエージェント', cat: 'ai', s: { ai: 1.1, arch: 0.5 }, by: 'prompt' }, vision: { name: '画像認識', cat: 'ai', s: { ai: 1, data: 0.6 }, by: 'ml' },
  refactor: { name: 'リファクタリング', cat: 'quality', s: { quality: 1.2, arch: 0.4 } }, ci: { name: 'テストの自動化', cat: 'quality', s: { test: 1, infra: 0.5 }, by: 'unit' }, load: { name: '負荷テスト', cat: 'quality', s: { test: 1, trouble: 0.6 }, by: 'ci' }, sec: { name: 'セキュリティ', cat: 'quality', s: { quality: 1.2, trouble: 0.5 }, by: 'refactor' },
  english: { name: '英語', cat: 'human', s: { comm: 0.8, curio: 0.8 } }, estimate: { name: '見積もり', cat: 'human', s: { logic: 1, focus: 0.6 } }, present: { name: '発表', cat: 'human', s: { comm: 1.2, focus: 0.4 }, by: 'english' }, req: { name: '要件定義', cat: 'human', s: { logic: 1, comm: 0.7 }, by: 'estimate' }, mentor: { name: '後輩の指導', cat: 'human', s: { comm: 1.1, quality: 0.5 }, by: 'doc' },
};
const MASTER = 3; // 習得に必要な量
const JOBS = {
  front: { name: 'フロントエンドエンジニア', cat: 'design', line: '触って気持ちいい画面を、作りたい', note: '画面と、それを使う人のあいだに立つ。', hint: '画面の余白が、気になり始めている' },
  designer: { name: 'UI/UXデザイナー', cat: 'design', line: '迷わせない。それがいちばんのデザイン', note: '使う人の気持ちから、画面の形を決める。', hint: '街の看板や駅の案内を、じっと見ている' },
  deseng: { name: 'デザインエンジニア', cat: 'design', line: '描いたものを、描いたとおりに動かしたい', note: 'デザインと開発の、両方の言葉を話す。', hint: '絵を描いては、すぐ動くものにしている' },
  back: { name: 'バックエンドエンジニア', cat: 'dev', line: '見えない所ほど、きれいにしておきたい', note: 'データと処理の流れを組み立てる。', hint: 'データの流れを、頭の中で追っている' },
  infra: { name: 'インフラエンジニア', cat: 'infra', line: '何も起きない日が、いちばんいい日', note: 'サービスが止まらない土台を守る。', hint: 'サーバーの調子を、つい見てしまう' },
  qa: { name: 'QAエンジニア', cat: 'quality', line: 'そこ、本当に大丈夫ですか', note: '壊れる前に、壊れ方を見つける。', hint: '「もし失敗したら」が口ぐせになってきた' },
  ai: { name: 'AIエンジニア', cat: 'ai', line: '機械と一緒に考えるのが、いちばん楽しい', note: 'データから、新しい答えを引き出す。', hint: 'AIとの会話が、日に日に増えている' },
  lead: { name: 'テックリード', cat: 'human', line: '自分より、チームが速くなるほうがうれしい', note: '技術と人の両方で、チームを前に進める。', hint: 'まわりの人の手元が、見えるようになってきた' },
  // 31歳の2段階目。from: 元の職業、by: 28歳からの3年で多く学ぶと、こちらに進む分野
  fullstack: { from: 'front', by: ['dev','infra'], name: 'フルスタックエンジニア', cat: 'dev', line: '端から端まで、自分で見届けたい', note: '画面から土台まで、ひとりでつなげられる。' },
  mobile: { from: 'front', by: ['design','quality'], name: 'モバイルエンジニア', cat: 'design', line: 'ポケットの中で、毎日会えるものを', note: '手のひらの上の心地よさを作り込む。' },
  artdir: { from: 'designer', by: ['design','quality'], name: 'アートディレクター', cat: 'design', line: 'いいものは、説明の前に伝わる', note: '見た目のすべてに、ひとつの筋を通す。' },
  pdm: { from: 'designer', by: ['human','data'], name: 'プロダクトマネージャー', cat: 'human', line: '作らないと決めるのも、仕事のうち', note: '何を作り、何を作らないかを決める。' },
  creative: { from: 'deseng', by: ['design','ai'], name: 'クリエイティブエンジニア', cat: 'design', line: '見たことがないものを、動かしてみたい', note: '技術で、人を驚かせる。' },
  dsys: { from: 'deseng', by: ['dev','quality'], name: 'デザインシステムエンジニア', cat: 'dev', line: 'ボタンひとつにも、理由と歴史がある', note: 'みんなが迷わず作れる部品を育てる。' },
  arch: { from: 'back', by: ['dev','infra'], name: 'システムアーキテクト', cat: 'dev', line: '10年後の誰かが、困らない形に', note: '大きな仕組みの、骨組みを描く。' },
  dataeng: { from: 'back', by: ['data','ai'], name: 'データエンジニア', cat: 'data', line: 'データは、流れてこそ役に立つ', note: '散らばったデータを、使える形で届ける。' },
  sre: { from: 'infra', by: ['dev','quality'], name: 'SRE', cat: 'infra', line: '夜中に起こされる仕組みのほうを、直したい', note: '止まらない仕組みを、コードで作る。' },
  cloud: { from: 'infra', by: ['infra','data'], name: 'クラウドアーキテクト', cat: 'infra', line: '雲の上にも、ちゃんと設計図がいる', note: '広い雲の上に、無駄のない土台を組む。' },
  sec: { from: 'qa', by: ['infra','dev'], name: 'セキュリティエンジニア', cat: 'infra', line: '攻める人の気持ちで、守っています', note: '見えない相手から、サービスを守る。' },
  sdet: { from: 'qa', by: ['quality','ai'], name: 'テスト自動化エンジニア', cat: 'quality', line: '同じ確認は、二度と人にさせない', note: '確かめる仕事を、機械に覚えさせる。' },
  research: { from: 'ai', by: ['ai','data'], name: 'AI研究者', cat: 'ai', line: '分からない、がいちばん面白い', note: 'まだ答えのない問いに向き合う。' },
  aiprod: { from: 'ai', by: ['dev','design'], name: 'AIプロダクトエンジニア', cat: 'ai', line: '賢さより、使ってもらえることを', note: 'AIを、人が使える道具に仕立てる。' },
  cto: { from: 'lead', by: ['dev','infra'], name: 'CTO', cat: 'dev', line: '技術の話を、会社の未来の話にする', note: '会社の技術を、まるごと背負う。' },
  em: { from: 'lead', by: ['human','quality'], name: '開発部長', cat: 'human', line: '人が育てば、ものは自然とよくなる', note: '人とチームが育つ場所を作る。' },
};
const MAJORS = {
  arts: { name: '文系', note: 'コミュ力が上がりやすい', up: { comm: 1.6, ux: 1.2, curio: 1.2 }, start: { comm: 8 }, say: '「文学部から。いいですね。仕様書は、結局のところ文章ですから」' },
  tech: { name: '専門学校', note: '技術が上がりやすい', up: { impl: 1.25, ui: 1.2, infra: 1.2, db: 1.2 }, start: { impl: 7 }, say: '「もう手が動くんですね。では、手が止まったときの話を聞かせてください」' },
  design: { name: 'デザイン系', note: '見た目や使いやすさの力が上がりやすい', up: { ui: 1.3, color: 1.5, ux: 1.3, curio: 1.1 }, start: { color: 5, ui: 3 }, say: '「作品、拝見しました。この余白、理由があって空けていますよね」' },
  math: { name: '数学', note: '論理的思考やデータに強い', up: { logic: 1.5, data: 1.3, ai: 1.25, arch: 1.15 }, start: { logic: 8 }, say: '「証明が得意な人は、不具合の原因を探すのも得意なんですよ」' },
  info: { name: '情報系', note: 'すべてが少しずつ上がりやすい', up: null, start: { impl: 3, logic: 3, infra: 2 }, say: '「基礎があるのは強いです。ただ、授業に出てこないことばかり起きますよ」' },
};
const PASTS = {
  app: { name: '自分のアプリを作っていた', note: 'JavaScriptが少し分かる', start: { impl: 3 }, xp: { js: 2 }, say: '「誰が使ってくれましたか。……お母さん。立派な利用者です」' },
  club: { name: '部活やサークルをまとめていた', note: 'コミュ力が高い', start: { comm: 6 }, xp: { doc: 1 }, say: '「30人の予定を合わせた？ それ、うちでいちばん難しい仕事ですよ」' },
  study: { name: '研究に打ち込んでいた', note: 'Pythonが少し分かる', start: { data: 3, logic: 2 }, xp: { python: 2 }, say: '「うまくいかなかった実験の話が、いちばん面白かったです」' },
  game: { name: 'ゲームばかりしていた', note: '集中力と好奇心が高い', start: { focus: 5, curio: 4 }, xp: { linux: 1 }, say: '「正直でいいですね。何時間でも座っていられるのは、才能です」' },
};
// 独り言。on: 出やすい題材や行動、d: 変化、st: ストレス、rare: めずらしい
const TALKS = [
  ['env', '環境構築難しい…', { infra: 2 }, 4], ['works', '動いた。なぜ動いたかは分からない', { impl: 2, quality: -1 }, 0, ['code']], ['zen', '3時間悩んで、原因は全角スペース', { focus: 2 }, 5, ['code']],
  ['fake', 'AIに聞いたら、存在しない関数を教わった', { ai: 2 }, 2], ['past', '昨日の自分のコードが読めない', { quality: 2 }, 1], ['fri', '金曜の夕方にリリースって、誰が決めたの', { trouble: 2 }, 4, ['project']],
  ['center', '真ん中に置きたいだけなのに', { ui: 2 }, 3, ['css', 'html']], ['name', '変数の名前で30分悩んでる', { arch: 2 }, 1], ['temp', '「temp2」って名前、明日直そう', { impl: 1, quality: -1 }, -2, ['code']],
  ['err', 'エラーが1つ減って、12個増えた', { impl: 2 }, 4, ['code', 'java', 'ts', 'rust', 'cs']], ['reply', 'レビューに「了解です」しか返せない', { comm: 2 }, 2, ['review']], ['meet', 'この会議、メールで済んだのでは', { logic: 2 }, 2, ['project', 'req', 'estimate']],
  ['duck', 'アヒルに説明してたら、原因が分かった', { logic: 3 }, -3], ['mine', '私のパソコンでは動くんです', { infra: 2 }, 2, ['docker', 'project']], ['where', 'WHEREをつけたか、10回見直した', { db: 2, focus: 1 }, 2, ['sql', 'pg']],
  ['index', '索引を張ったら100倍速い。気持ちいい', { db: 3 }, -4, ['sql', 'pg']], ['quit', 'エディタの終わり方が分からない', { infra: 1, curio: 1 }, 3, ['linux', 'shell']], ['cert', '証明書の期限、今日だった', { trouble: 3 }, 6, ['net', 'aws', 'watch', 'k8s']],
  ['calm', '通知が来ない日が、いちばん怖い', { trouble: 2 }, 1, ['watch', 'aws', 'linux', 'backup', 'k8s']], ['green', 'テストが全部通った。逆に不安', { test: 2 }, 1, ['unit', 'e2e', 'ci', 'load']], ['cheat', 'テストのほうを直したら、通った', { test: 1, quality: -1 }, -1, ['unit', 'e2e']],
  ['gray', 'このグレーとこのグレー、違うんです', { color: 3 }, 0, ['css', 'svg', 'figma', 'palette']], ['px', '1ピクセルずれてる。眠れない', { ui: 2 }, 3, ['css', 'svg', 'react', 'type', 'motion']], ['user', '使う人を後ろから見たら、全然違う所を押してた', { ux: 3 }, 1, ['figma', 'react', 'html', 'research', 'a11y']],
  ['polite', 'AIには、つい敬語を使ってしまう', { ai: 2, comm: 1 }, -1, ['prompt', 'ml', 'genai', 'agent']], ['learn', '学習が終わるまで、あと9時間', { ai: 2, data: 1 }, -2, ['ml', 'python', 'vision']], ['mean', '平均だけ見るな、と本に怒られた', { data: 2 }, 0, ['stat', 'python', 'sheet', 'viz']],
  ['del', '今日は200行消した。いい日だ', { quality: 3 }, -4, ['review', 'ts', 'refactor']], ['msg', '変更の説明が「修正」ばかり並んでいる', { quality: 1, comm: 1 }, 1, ['review', 'doc', 'mentor', 'git']], ['thx', 'はじめて「助かった」と言われた', { comm: 3 }, -10, null, 1],
  // 28歳から
  ...[['old', '「昔はね」と言いかけて、やめた', { comm: 2 }, 1], ['same', '後輩が、昔の私と同じ所でつまずいている', { comm: 2, logic: 1 }, -2, ['ask', 'review', 'mentor']], ['mine2', 'このひどいコードを書いたの、5年前の私だった', { quality: 3 }, 3, ['review', 'refactor']], ['cal', '予定表が会議で埋まって、床が見えない', { comm: 2 }, 5, ['project']],
    ['back', '腰にいい椅子の話で、30分もり上がった', { comm: 1 }, -3], ['simple', '結局、いちばん単純な案に戻ってきた', { arch: 3 }, -2, ['code', 'model', 'api']], ['no', '「作らない」と言うのに、10年かかった', { logic: 3 }, -2, ['req', 'estimate']], ['trend', '新しい技術の名前が、もう覚えられない', { curio: 2 }, 2, ['book']],
    ['est', '見積もりを2倍にしたら、ちょうどだった', { logic: 2 }, -2, ['estimate', 'project']], ['quiet', '障害の夜、いちばん落ち着いていたのが私だった', { trouble: 3 }, 1, ['watch', 'backup', 'sec']], ['ask2', '「分かりません」が、すぐ言えるようになった', { comm: 2, curio: 1 }, -4, ['ask']], ['type2', 'キーボードの音で、誰が怒っているか分かる', { focus: 2 }, 1, ['code']],
    ['sun', '日曜の夜が、こわくなくなった', { focus: 2 }, -8, ['rest']], ['kid', '昔作った画面を、知らない子どもが使っていた', { ux: 3 }, -10, null, 1]].map(x => { x[6] = 72; return x; }),
].map(([id, text, d, st, on, rare, min]) => ({ id, text, d, st, on: on || null, rare: !!rare, min: min || 0 }));
// 称号。rate(c): 行動の割合などから 0〜1超 の強さを返す
const TITLES = {
  genius: { name: '天才プログラマー', note: '誰よりもコードを書いた', rate: c => c.code / 0.42 * (c.s.impl >= 55 ? 1 : 0.6) },
  design: { name: '努力家の設計エンジニア', note: '休まず学び、設計を磨いた', rate: c => (c.book + c.code + c.review) / 0.75 * (c.s.arch / 60) * (c.rest < 0.2 ? 1 : 0.7) },
  support: { name: '縁の下の力持ち', note: '質問とレビューで、人とコードを支えた', rate: c => (c.review + c.ask) / 0.4 },
  nextai: { name: 'AIを使いこなす次世代エンジニア', note: 'AIの題材に打ち込んだ', rate: c => c.aiTheme / 0.3 },
  field: { name: '現場育ちの叩き上げ', note: '案件に出て覚えた', rate: c => c.project / 0.3 },
  books: { name: '歩く技術書', note: '本を読み続けた', rate: c => c.book / 0.42 },
  explorer: { name: '寄り道の達人', note: 'たくさんの題材に手を出した', rate: c => c.kinds / 31 },
  pace: { name: 'マイペースの達人', note: '休み方が上手だった', rate: c => c.rest / 0.33 },
  // 34歳でつく称号。path: 選んできた道、top: いちばん学んだ分野の割合、got: 習得の数
  hero: { late: 1, name: '困ったときの最後の砦', note: 'たくさんの依頼を成功させた', rate: c => c.ok / 12.5 },
  mentor: { late: 1, name: 'みんなの師匠', note: '人を育てることに力を注いだ', rate: c => (c.ask + c.review + c.human) / 0.62 },
  bird: { late: 1, name: '風まかせの渡り鳥', note: '新しい場所へ移り続けた', rate: c => c.path.filter(k => ['move', 'big', 'startup', 'found', 'withM', 'withH'].includes(k)).length / 3 },
  pillar: { late: 1, name: '会社の大黒柱', note: 'ひとつの会社で責任を重ねた', rate: c => c.path.filter(k => ['lead', 'stay', 'promote', 'boss'].includes(k)).length / 3 },
  craft: { late: 1, name: 'この道ひとすじの職人', note: 'ひとつの分野を深く掘った', rate: c => Math.min(1, c.top / 0.7) * 0.95 },
  store: { late: 1, name: '歩く百貨店', note: '数えきれない題材を身につけた', rate: c => c.got / 33 },
  zen: { late: 1, name: '定時の守り人', note: '一度も倒れず、よく休んだ', rate: c => c.burn ? 0 : c.rest / 0.27 },
  phoenix: { late: 1, name: '何度でも立ち上がる人', note: '倒れても、また机に戻ってきた', rate: c => c.burn / 6 },
};
// 称号のごほうび。一度もらえば、次の人を育てるときも使える。進化のごほうびは、その職業の服
const REWARDS = {
  tower: { kind: 'room', title: 'genius', name: 'タワマンの高層階' }, blue: { kind: 'room', title: 'design', name: '設計図の部屋' }, garden: { kind: 'room', title: 'support', name: '縁側と庭' },
  space: { kind: 'room', title: 'nextai', name: '宇宙ステーション' }, library: { kind: 'room', title: 'books', name: '壁一面の本棚' }, sea: { kind: 'room', title: 'pace', name: '海辺の家' },
  work: { kind: 'wear', title: 'field', name: '現場の作業着' }, safari: { kind: 'wear', title: 'explorer', name: '探検隊の服' },
};
// 職場の人。look は art.js の solo に渡す見た目
const PEOPLE = {
  miura: { name: '三浦', role: '隣の席の先輩', note: '言うことは厳しいが、聞けば必ず最後までつきあう。口数は少なく、机に飴を常備している。', look: { job: 'senior', hair: 1 }, up: '「質問」と「レビュー」で仲良くなる',
    last: ['「元気そうでよかった」と、短い返事が来た。', '「教えたことより、教わったことのほうが多かったかもしれない」'] },
  haya: { name: '早川', role: '同期', note: '思いつきで動く。落ち着きはないが、困っている人がいると真っ先に来る。', look: { job: 'none', hair: 0, look: { wear: 3, top: '#6fb3d1', color: '#a8643a', style: 2 } }, up: '「案件」と出社の日に仲良くなる',
    last: ['「また飯でも行こう」と、日付のない約束をした。', '「同じ年に入ったの、今でも運がよかったと思ってる」'] },
};
const BONDS = [[0, 'まだ距離がある'], [15, '話せる仲'], [35, '頼れる仲'], [60, '何でも話せる仲']];
// 職場の人との出来事。from〜to: 起きる月、near: 同じ会社にいる間だけ、bond: 必要な仲の良さ、any: どれかの経験が必要、must: ほかより先に出す、leave: このあと相手が会社を離れる
// alt: 前の選択で文が変わる。pick: { t: 言うこと, if / no: 経験の有無, d: 能力, st: ストレス, b: 仲の良さ, f: 残る経験, pay: 月給, boost: 伸びやすくなる月数, out: そのあと, alt }
const MEETS = [
  { id: 'q15', who: 'miura', title: '15分だけ、考えて', from: 2, to: 40, near: 1, text: ['画面が動かなくなって、1時間がたった。隣の席から声がした。', '「15分考えて分からなければ、聞いて。1時間は長い」'], pick: [
    { t: '「今、聞いてもいいですか」', d: { comm: 2 }, st: -4, b: 8, boost: 2, f: 'q15', out: '三浦さんは椅子ごと隣に来た。原因は3分で見つかった。「それでいい。明日も聞いて」' },
    { t: '「あと少しだけ、自分でやってみます」', d: { logic: 2, focus: 2 }, st: 4, b: 4, f: 'q15', out: '2時間後、やっと直った。三浦さんは「そう」とだけ言って、机に飴を1つ置いていった。' }] },
  { id: 'c38', who: 'miura', title: 'コメント38件', from: 8, to: 46, near: 1, text: ['はじめて一人で仕上げたコードを、レビューに出した。昼休みから戻ると、三浦さんのコメントが38件ついていた。'], pick: [
    { t: '全部直して、理由も聞きに行く', d: { quality: 3, arch: 2 }, st: 6, b: 8, f: 'all38', out: '3日かかった。「なぜ」を聞くたび、三浦さんは昔の失敗を1つずつ話してくれた。' },
    { t: '大事な所だけ直して、先に出す', d: { impl: 4 }, st: -2, b: 2, f: 'fast', out: '予定より2日早く出せた。残りの22件には「あとで直します」と返した。三浦さんは「了解」と書いた。' },
    { t: '納得できない1件に、言い返す', d: { logic: 3 }, st: 3, b: 7, f: 'argue', out: '送信して10分、返事がない。やがて三浦さんが隣に来た。「これ、そっちが正しい。直すのは私のほうだ」' }] },
  { id: 'gone', who: 'miura', title: '空になった一覧', from: 16, to: 54, near: 1, text: ['夕方6時。本番の画面を開くと、お客さんの一覧が空になっていた。', 'さっき流したのは、テスト用のつもりの命令だった。まだ、誰も気づいていない。'], pick: [
    { t: '「三浦さん、本番を壊しました」', d: { trouble: 3, comm: 1 }, st: 4, b: 10, f: 'told', out: '三浦さんは上着を脱いだ。「まず、何もしないで。何をしたか、順番に教えて」。9時に、全部戻った。' },
    { t: '30分だけ、自分で戻してみる', d: { trouble: 5 }, st: 14, b: -4, f: 'hid', out: '30分のつもりが、2時間になった。戻しきったあとで、お客さんからの電話が鳴った。三浦さんは、記録を黙って見ていた。' }] },
  { id: 'why', who: 'miura', title: '「気をつける」の次', from: 18, to: 60, near: 1, must: 1, any: ['told', 'hid'], text: ['同じことを起こさないための会議。三浦さんが、こちらを見た。「どうする？」'], alt: { hid: 'あの夜の2時間のことは、まだ誰にも言っていない。' }, pick: [
    { t: '「消す前に、確認が出るようにします」', d: { quality: 3, test: 2 }, st: 2, b: 6, out: '「それがいい。人は必ず、気をつけ忘れるから」。確認の画面は、その年に2回、誰かを助けた。' },
    { t: '「私の不注意です。気をつけます」', d: { focus: 2 }, st: -2, b: 1, out: '廊下で三浦さんが言った。「気をつける、は対策じゃないよ」。責める声ではなかった。' },
    { t: '「2時間、黙っていました」', if: 'hid', d: { comm: 4 }, st: -10, b: 14, out: '部屋が静かになった。三浦さんは「言ってくれて、助かる」と言った。帰りに、飴を2つもらった。' }] },
  { id: 'draft', who: 'miura', title: '夜11時の図面', from: 40, bond: 15, text: ['夜11時、三浦さんから図が1枚届いた。「この設計、どう思う。正直に」', '意見を聞かれたのは、はじめてだった。'], alt: { argue: '「言い返してくれた人に、聞きたかった」と続けて届いた。' }, pick: [
    { t: '弱い所を、2つ書いて送る', d: { arch: 4 }, st: 3, b: 10, out: '返事は1分で来た。「2つ目、気づいてなかった」。翌朝、図は半分ほど描き直されていた。' },
    { t: 'いい所から先に伝える', d: { comm: 3, arch: 1 }, st: -3, b: 6, out: '「褒められたのは久しぶりだ」と返ってきた。そのあとの話は、1時まで続いた。' }] },
  { id: 'karaage', who: 'miura', title: 'から揚げ定食', from: 50, bond: 28, text: ['三浦さんと、いつもの定食屋に入った。三浦さんは唐揚げを1つ、こちらの皿に移した。', '仕事の話が、めずらしく途切れた。'], pick: [
    { t: '「どうして、あんなに厳しいんですか」', d: { quality: 3, comm: 1 }, b: 8, out: '「昔、言わなかった1件で、後輩が3日帰れなくなった」。三浦さんはお茶を飲んだ。「だから、全部言うことにした」' },
    { t: '「最近、楽しいですか」', st: -12, b: 8, out: '三浦さんは箸を止めた。「聞かれたことがなかったな」。それから、庭のトマトの話を20分聞いた。' }] },
  { id: 'invM', who: 'miura', title: '新しい名刺', from: 60, to: 71, bond: 42, must: 1, leave: 72, text: ['三浦さんが、知らない会社の名刺をくれた。「次の春、この会社に転職する」', '「まだ人が足りない。よかったら、一緒に来ないか。返事は28歳の春でいい」'], pick: [
    { t: '「春まで、考えさせてください」', st: -4, b: 8, f: 'invM', out: '「分かった」。三浦さんは名刺の裏に、駅からの道を描いてくれた。28歳の選択に、三浦さんのいる会社が増えた。' },
    { t: '「今の道で、もう少しがんばります」', d: { focus: 3, logic: 2 }, b: 5, out: '「それを聞けてよかった」。三浦さんは名刺をしまい、代わりに飴を1袋くれた。' }] },
  { id: 'exam', who: 'miura', title: '例に出された話', from: 82, bond: 52, text: ['「後輩に、あなたの直し方を見せてる」。三浦さんから、そんな連絡が来た。'], alt: { all38: '添えられていたのは、あの38件を直したときの記録だった。' }, pick: [
    { t: '「三浦さんに教わったことです」', d: { comm: 3 }, b: 9, out: '少し間があって、返事が来た。「教えたのは半分くらいだよ」' },
    { t: '黙って、もう一度読み返す', d: { quality: 4 }, st: -4, b: 4, out: '昔の自分のコードは、思ったよりまっすぐだった。直したい所は、3つ見つかった。' }] },
  { id: 'teach', who: 'miura', title: '何を教えてる？', from: 114, bond: 60, text: ['久しぶりに、三浦さんとあの定食屋に入った。「後輩に、何を教えてる？」'], pick: [
    { t: '「15分考えて、分からなければ聞いて、と」', if: 'q15', d: { comm: 4 }, st: -10, b: 8, out: '三浦さんは笑わなかった。ただ、唐揚げを2つ、こちらの皿に移した。' },
    { t: '「困ったら早めに言ってね、と」', no: 'q15', d: { comm: 4 }, st: -8, b: 7, out: '「いちばん大事なやつだ」。三浦さんは、お茶のおかわりを2つ頼んだ。' },
    { t: '「まだ、教えられることがなくて」', d: { curio: 3, logic: 2 }, b: 6, out: '「それを言える人からは、みんな勝手に学ぶよ」。三浦さんは会計を先に済ませていた。' }] },
  { id: 'sumi', who: 'haya', title: '「すみません」の回数', from: 1, to: 38, near: 1, text: ['社員食堂で、同期の早川さんが向かいに座った。「今日、何回『すみません』って言った？」'], pick: [
    { t: '「11回」', st: -8, b: 8, f: 'sumi', out: '「少なっ」と早川さんは笑った。「こっちは24回。エレベーターにも言った」' },
    { t: '「そっちは？」', d: { comm: 2 }, st: -4, b: 6, f: 'sumi', out: '「24回。1回はエレベーターに」。笑ったら、午後の会議が少しだけ軽くなった。' }] },
  { id: 'sento', who: 'haya', title: '銭湯のアプリ', from: 6, to: 40, near: 1, text: ['「近所の銭湯、混み具合が分からなくてさ。アプリ作らない？ 土日で」', '早川さんは、もう画面の絵を描いてきていた。へただった。'], pick: [
    { t: '「やる」', d: { impl: 3, ux: 2 }, st: 7, b: 10, f: 'side', out: '日曜の夜、番台のおばあさんのスマホで、はじめて動いた。使う人は、まだ1人だった。' },
    { t: '「土日は、休みたい」', st: -12, b: 4, out: '「それも正しい」と早川さんは言った。土曜は昼まで眠った。月曜、画面の字がちゃんと頭に入ってきた。' }] },
  { id: 'jihan', who: 'haya', title: '自動販売機の前', from: 14, to: 52, near: 1, text: ['自動販売機の前に、早川さんがいた。大きな案件に入って3か月。「平気平気」と言う声が、かすれている。'], pick: [
    { t: '「半分、こっちに回して」', d: { impl: 2, comm: 2 }, st: 10, b: 13, f: 'saved', out: '2人で夜の会議室に並んで、テストを書いた。どちらかが「腹減った」と言う。それだけの1か月だった。' },
    { t: '温かいお茶を渡して、話を聞く', d: { comm: 3 }, st: 2, b: 8, f: 'tea', out: '20分、早川さんはしゃべり続けた。次の日、課長に「人を増やしてください」と言えたらしい。' }] },
  { id: 'forty', who: 'haya', title: '40人の常連', from: 22, any: ['side'], text: ['銭湯のアプリを使う人が、40人になった。隣町の銭湯からも、話が来た。', '「どうする？」。早川さんの目が、もう答えを言っている。'], pick: [
    { t: '「広げよう」', d: { infra: 3, data: 2 }, st: 7, b: 7, out: '3軒で動きはじめた。最初の夜に1回止まり、2人でこっそり直した。' },
    { t: '「この40人を、大事にしよう」', d: { ux: 4 }, st: -4, b: 7, out: '文字を大きくした。番台のおばあさんが、はじめて自分で更新ボタンを押した。' }] },
  { id: 'pair', who: 'haya', title: 'ペアプロの誘い', from: 9, bond: 10, text: ['「明日、ペアプロしない？」。早川さんが言った。1つの画面を見ながら、2人で1つのコードを書くやり方だ。'], pick: [
    { t: '「やろう」', d: { impl: 2, comm: 2 }, st: 2, b: 8, out: '2時間で、古いコードが半分の長さになった。「なんか、うちの子って感じがする」。早川さんは満足そうだった。' },
    { t: '「明日は、1人で集中したい」', d: { focus: 2 }, st: -3, b: 3, out: '「じゃあ、また今度」。早川さんは帰りぎわに、2人で作るコードの名前を、もう3つ考えていた。' }] },
  { id: 'pay', who: 'haya', title: '月給の話', from: 34, bond: 18, text: ['「なあ、月給いくら？」。早川さんは、店のメニューから目を上げずに言った。'], pick: [
    { t: '「2人とも、上げてもらおう」', st: 9, b: 6, pay: 1.5, out: 'やってきたことを紙に書いて、それぞれの上司に見せた。手は震えたが、月給は1万5千円上がった。' },
    { t: '「それより、何食べる？」', st: -7, b: 5, out: '「それもそうだ」。早川さんは、いちばん高い定食を2つ頼んだ。払ったのは、割り勘だった。' }] },
  { id: 'night', who: 'haya', title: '朝までゲーム', from: 46, bond: 30, text: ['金曜の夜、早川さんの部屋。「あと1面だけ」と言いはじめてから、もう3時間がたった。'], pick: [
    { t: '朝までつきあう', d: { focus: -1, curio: 2 }, st: -15, b: 10, out: '最後の敵を倒したとき、窓の外が明るかった。2人とも、エンディングは寝ていて見ていない。' },
    { t: '11時で帰る', d: { focus: 3 }, st: -3, b: 4, out: '「大人だなあ」と早川さんは言った。土曜の朝は、よく晴れていた。' }] },
  { id: 'down', who: 'haya', title: '「全部止めた」', from: 58, bond: 40, text: ['夜、早川さんから電話が来た。「やった。全部止めた。……どうしよう」'], pick: [
    { t: '画面をつないで、一緒に直す', d: { trouble: 4 }, st: 8, b: 10, out: '原因は、1文字だった。直ったのは2時。「今度おごる」と言われたが、まだおごられていない。' },
    { t: '「まず、何もしないで。順番に教えて」', d: { trouble: 2, comm: 3 }, st: 3, b: 9, alt: { told: '口から出たのは、あの日、三浦さんに言われた言葉だった。' }, out: '電話の向こうで、早川さんが深呼吸した。話しているうちに、自分で原因を見つけた。' }] },
  { id: 'move', who: 'haya', title: '引っ越しの日', from: 78, bond: 48, text: ['早川さんの引っ越しを手伝う。箱に「たぶん大事」と書いてある。'], pick: [
    { t: '箱の中身を、一緒に減らす', d: { logic: 3 }, st: -5, b: 8, out: '新人のころの名札が出てきた。捨てると言ったのに、早川さんはポケットに入れていた。' },
    { t: 'カレーを作って待つ', d: { curio: 3 }, st: -8, b: 8, out: '皿がまだ箱の中だったので、2人とも鍋のふたで食べた。意外と食べやすかった。' }] },
  { id: 'invH', who: 'haya', title: 'まだ名前のない会社', from: 94, to: 107, bond: 56, must: 1, leave: 108, text: ['「今の仕事を辞めて、会社を作ろうと思う」。早川さんが見せた書類は、社名の欄だけ空いていた。', '「一緒にやらない？ 返事は31歳の春でいい。断られても、友達はやめない」'], alt: { side: '「きっかけは、あの銭湯なんだ。まだ動いてるだろ、あれ」' }, pick: [
    { t: '「春まで、本気で考える」', st: -4, b: 8, f: 'invH', out: '「それ、ほぼ『やる』の顔だよ」。31歳の選択に、早川さんとの会社が増えた。' },
    { t: '「最初のお客さんになるよ」', d: { comm: 4 }, b: 7, out: '早川さんは少し黙って、「それ、いちばんうれしいかも」と言った。請求書の1枚目は、額に入れるらしい。' }] },
  { id: 'sumi2', who: 'haya', title: '今日の回数', from: 118, bond: 64, any: ['sumi'], text: ['「今日、何回『すみません』って言った？」。10年以上たっても、早川さんはまだ聞いてくる。'], pick: [
    { t: '「3回」', st: -12, b: 8, out: '「成長したなあ」。早川さんは5回だった。うち1回は、やっぱりエレベーターだった。' },
    { t: '「『ありがとう』のほうが多かった」', d: { comm: 4 }, st: -5, b: 8, out: '早川さんは、しばらく何も言わなかった。それから「それ、明日からまねする」と言った。' }] },
];
// 依頼主。必要な題材はそのつどランダムに決まる
const CLIENTS = {
  bath: { name: '駅前の銭湯', say: '番台から見えないことを、見えるようにしたくて' }, sweets: { name: '老舗の和菓子屋', say: '四代目になったので、そろそろ紙の台帳を卒業したい' },
  aqua: { name: '海沿いの水族館', say: 'ペンギンの名前を、全部覚えてもらいたいんです' }, factory: { name: '町のねじ工場', say: '社長の頭の中にしかない手順が、多すぎまして' },
  library: { name: '小さな図書館', say: '前に頼んだ人と、連絡がつかなくなってしまって' }, train: { name: '二両編成の鉄道会社', say: '遅れたとき、すぐ知らせたいんです。よく遅れるので' },
  farm: { name: '山あいのりんご農園', say: '霜が降りる前に、なんとかなりませんか' }, radio: { name: '深夜のラジオ局', say: '急ぎです。放送は、今夜なんですが' },
};
// 家具。price は万円。効果は sim.js の own(st, 名前) で使う
const FURN = {
  plant: { name: '観葉植物', price: 3, note: 'ストレスが毎月1減る' }, lamp: { name: 'デスクライト', price: 5, note: '「技術書を読む」の伸び +10%' },
  keyboard: { name: '静かなキーボード', price: 7, note: '「コーディング練習」の伸び +6%' }, coffee: { name: 'コーヒーメーカー', price: 10, note: '同じ行動が続いても、伸びが鈍りにくい' },
  monitor: { name: '大きなモニター', price: 14, note: '「コーディング練習」の伸び +12%' }, board: { name: 'ホワイトボード', price: 16, note: '「質問」と「レビュー」の伸び +12%' },
  chair: { name: 'いい椅子', price: 18, note: 'ストレスの増え方 −12%' }, aqua: { name: '水槽', price: 22, note: 'ストレスが毎月2減る' },
  bed: { name: 'いいベッド', price: 28, note: '休憩の回復 +35%' }, server: { name: '自宅サーバー', price: 34, note: 'インフラとデータの習得が1.3倍速い' },
  desk: { name: '昇降デスク', price: 45, note: 'すべての行動の伸び +6%' },
};
// 3年ごとの選択。at: 月、pay: 月給、cats と special: 伸びる分野、all: 全体の伸び、stress: ストレスの増え方、xp: 習得の速さ、offer と up: 依頼の届きやすさと昇給
const TURNS = {
  move: { at: 36, leave: 1, special: 1.4, stress: 1.15, log: '専門の会社へ転職した', name: '専門の会社へ転職する', note: '今の職業の分野が1.4倍伸びる。ストレスは増えやすい' },
  lead: { at: 36, cats: { dev: 1.4, human: 1.4 }, log: 'チームのまとめ役になった', name: 'チームのまとめ役を引き受ける', note: '開発と人間力が1.4倍伸びる。テックリードに近づく' },
  stay: { at: 36, xp: 1.4, stress: 0.85, log: '今の会社で幅を広げることにした', name: '今の会社で、幅を広げる', note: 'まだ習得していない題材が1.4倍速く身につく。ストレスは増えにくい' },
  withM: { at: 72, need: 'invM', join: 'miura', pay: 2, special: 1.3, xp: 1.2, log: '三浦さんのいる会社へ移った', name: '三浦さんのいる会社へ行く', note: '月給+2万円。今の職業の分野が1.3倍伸び、習得も1.2倍速い' },
  big: { at: 72, leave: 1, pay: 6, special: 1.2, log: '大きな会社へ転職した', name: '大きな会社へ転職する', note: '月給+6万円。今の職業の分野が1.2倍伸びる' },
  promote: { at: 72, pay: 3, cats: { human: 1.5, quality: 1.3 }, log: '昇進して、後輩を持った', name: '昇進して、後輩を持つ', note: '月給+3万円。人間力が1.5倍、品質が1.3倍伸びる' },
  startup: { at: 72, leave: 1, pay: -3, all: 1.25, xp: 1.25, stress: 1.2, log: 'できたばかりの会社へ移った', name: 'できたばかりの会社へ移る', note: '月給−3万円。すべての伸びと習得が1.25倍。ストレスは増えやすい' },
  boss: { at: 108, pay: 8, cats: { human: 1.5 }, stress: 1.1, log: '部長になった', name: '部長を引き受ける', note: '月給+8万円。人間力が1.5倍伸びる。ストレスは少し増えやすい' },
  expert: { at: 108, pay: 3, special: 1.5, stress: 0.85, log: '専門家として進むことにした', name: '専門家として、この道を進む', note: '月給+3万円。今の職業の分野が1.5倍伸びる。ストレスは増えにくい' },
  withH: { at: 108, need: 'invH', join: 'haya', offer: 1.6, up: 1.6, log: '早川さんと、会社を始めた', name: '早川さんと、会社を始める', note: '依頼が届きやすく、成功時の昇給が1.6倍。1人で独立するより、ストレスは増えにくい' },
  found: { at: 108, leave: 1, offer: 1.8, up: 1.8, stress: 1.2, log: '独立して、自分の会社を開いた', name: '独立して、自分の会社を開く', note: '依頼が届きやすく、成功時の昇給が1.8倍。ストレスは増えやすい' },
};
// 性格。面接の答えで始まり、過ごし方で少しずつ変わる。伸びには影響しない。rest: 休憩中に選びやすいこと
const NATURES = {
  serious: { name: 'まじめ', ans: 'エラー文を、最初から最後まで読みます', note: '約束と手順を大事にする', up: '読書、レビュー', rest: ['stretch', 'water'], say: '「最後まで読む人に、久しぶりに会いました」' },
  funny: { name: 'お調子者', ans: '「動きません！」と、元気よく報告します', note: '失敗も笑い話にする', up: '案件、出社', rest: ['dance', 'guitar'], say: '「報告が早いのは、いいことです。声も大きい」' },
  easy: { name: 'のんびり', ans: 'いったん、お茶を飲みます', note: '急がず、あわてない', up: '休憩', rest: ['sleep', 'fish', 'coffee'], say: '「戻ってきたら直っている。……あるんですよね、それ」' },
  rival: { name: '負けずぎらい', ans: '直るまで、席を立ちません', note: '昨日の自分にも負けたくない', up: 'コーディング練習、難しい依頼', rest: ['lift', 'game'], say: '「席は立ってください。でも、その気持ちは買います」' },
  sweet: { name: '甘えんぼう', ans: '近くの人に「助けて」と言います', note: '人に頼るのが上手', up: '質問、話しかける、ほめる', rest: ['guitar', 'water'], say: '「それが、いちばん難しいんです。言えるのは強いですよ」' },
};
const api = { NATURES, STATS, CATS, ACTS, SKILLS, MASTER, JOBS, MAJORS, PASTS, TALKS, TITLES, REWARDS, TURNS, PEOPLE, BONDS, MEETS, CLIENTS, FURN };
if (typeof module !== 'undefined') module.exports = api; else root.Data = api;
})(typeof window !== 'undefined' ? window : globalThis);
