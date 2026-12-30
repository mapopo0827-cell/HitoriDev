// 「画面が壊れる夢」の間、ホームの文字だけを化けさせる。直す入口は読めるまま
import { createContext, useContext } from 'react';

/** UTF-8 の文を、Shift_JIS のつもりで読む */
function mojibake(text: string) {
  const wrong = new TextDecoder('shift_jis').decode(new TextEncoder().encode(text));
  return wrong.replace(/[\ufffd\u0000-\u001f\u007f-\u009f\ue000-\uf8ff]/g, '').slice(0, text.length);
}
export const Garbled = createContext(false);
/** 夢の間は化ける文字 */
export function T({ children }: { children: string }) {
  return useContext(Garbled) ? mojibake(children) : children;
}
