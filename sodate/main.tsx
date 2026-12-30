// 始まり。記録を読んで、離れていた間の時間を進めてから画面を出す
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import * as S from './core/sim.ts';
import Art from './art.js';
import { after, next, tick } from './game/actions.tsx';
import { draw, g, loadGame } from './game/store.ts';
import { App } from './screens/App.tsx';

const root = document.getElementById('root');
if (!root) throw new Error('#root がない');

loadGame();
const away = g.st && S.advance(g.st, Date.now());
draw();
flushSync(() => createRoot(root).render(<App />));
Art.paint();
if (away?.months) after(away);
else if (g.st?.wait) next();

setInterval(tick, 1000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) tick();
});
