// React の画面を、これまでの画面（文字列で描く ui.js）の中に置く。全部移し終えたら、いらなくなる
import type { ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { flushSync } from 'react-dom';

let root: Root | null = null;

/** el の中を React の画面にする。同じ画面のままなら、変わった所だけ描き直す */
export function mount(el: HTMLElement, node: ReactNode) {
  if (!root) {
    el.textContent = '';
    root = createRoot(el);
  }
  const r = root;
  flushSync(() => r.render(node)); // 描き終わるまで待つ。このあと ui.js が、位置や選択を元に戻すため
}

/** ほかの画面を文字列で描く前に、必ず呼ぶ */
export function unmount() {
  root?.unmount();
  root = null;
}
