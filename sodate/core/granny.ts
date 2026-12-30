// 番台のおばあさんのひとこと。早川さんとの会社だけ。見た目と会話だけで、計算には影響しない
// when がある文は、あてはまるときだけ出る。c: 主人公の記録、h: 実際の時刻
import type { ExpId, State } from './types.ts';
const did = (c: State, k: ExpId) => (c.exps || []).includes(k),
  forty = (c: State) => (c.met || {}).forty;
interface Line {
  id: string;
  t: string;
  first?: number;
  when?: (c: State, h: number) => boolean;
}
const LINES: readonly Line[] = [
  { id: 'hello', first: 1, t: 'ここは、うちの古い風呂場だよ。お風呂は隣で沸かしてるからね' },
  { id: 'app', when: (c) => did(c, 'side'), t: 'あんたたちのアプリ、毎日見てるよ。今日もよく混んでる' },
  { id: 'one', when: (c) => did(c, 'side'), t: '最初に使ったのは、このわたしだよ。お客さん第1号さ' },
  { id: 'big', when: (c) => did(c, 'side') && forty(c) === 1, t: '字を大きくしてくれただろ。あれから眼鏡なしで見えるんだ' },
  { id: 'wide', when: (c) => did(c, 'side') && forty(c) === 0, t: '隣町の銭湯の人も、あのアプリは便利だって言ってたよ' },
  { id: 'know', when: (c) => !did(c, 'side'), t: '早川ちゃんが作ったアプリ、便利だよ。あんたも見てごらん' },
  { id: 'haya', t: '早川ちゃんは元気だねえ。朝から番台で3回もしゃべっていったよ' },
  { id: 'milk', t: '冷蔵庫の牛乳、1本飲んでいきな。腰に手を当ててね' },
  { id: 'tub', t: '湯船で本を読む人は、50年番台にいて初めて見たよ' },
  { id: 'duck', t: 'あのアヒルは、うちの孫が置いていったんだ。もう20年になるね' },
  { id: 'fuji', t: '壁の富士山は、12年に1度描き直すんだよ。次は来年さ' },
  { id: 'bug', t: '「バグ」って虫のことかい？ 虫なら、ほうきで追い出してあげるよ' },
  { id: 'cloud', t: '大事な物を雲に置いてるって聞いたよ。雨の日は平気なのかい？' },
  { id: 'tired', when: (c) => c.stress >= 50, first: 2, t: '疲れた顔してるね。今日は早く帰って、お風呂に入りな' },
  { id: 'fine', when: (c) => c.stress < 25, t: 'いい顔してるね。よく眠れてるんだろ' },
  { id: 'morning', when: (c, h) => h >= 6 && h < 10, t: 'おはよう。一番風呂みたいに早いねえ' },
  { id: 'evening', when: (c, h) => h >= 16 && h < 19, t: '夕方は隣が混むんだ。アプリを見てから来るといいよ' },
  { id: 'night', when: (c, h) => h >= 19, t: 'まだ働いてるのかい。お湯は11時までだからね' },
  { id: 'winter', when: (c) => [8, 9, 10].includes(c.month % 12), t: '寒い日は、上がる前にもう1回肩までつかるんだよ' },
  { id: 'summer', when: (c) => [3, 4].includes(c.month % 12), t: '暑いねえ。こういう日の水風呂は最高だよ' },
];
function say(st: State, h: number, heard: string[]) {
  // heard: 今回もう聞いた id。ひととおり聞いたら、また最初から
  const can = LINES.filter((l) => !l.when || l.when(st, h));
  let left = can.filter((l) => !heard.includes(l.id));
  if (!left.length) {
    const last = heard[heard.length - 1];
    heard.length = 0;
    left = can.filter((l) => !l.first && l.id !== last);
    heard.push('hello');
  }
  const top = left.filter((l) => l.first).sort((a, b) => a.first! - b.first!)[0],
    l = top || left[Math.floor(Math.random() * left.length)];
  heard.push(l.id);
  return l.t;
}
export { LINES, say };
