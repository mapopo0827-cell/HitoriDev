// 画面が見張る値。set すると、use している部品だけがすぐ描き直される
import { useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';

export interface Cell<T> {
  value: T;
  set(value: T): void;
  use(): T;
}
export function cell<T>(first: T): Cell<T> {
  const watchers = new Set<() => void>();
  const watch = (fn: () => void) => {
    watchers.add(fn);
    return () => void watchers.delete(fn);
  };
  const self: Cell<T> = {
    value: first,
    set(value) {
      self.value = value;
      flushSync(() => watchers.forEach((fn) => fn())); // 描き終わるまで待つ。このあと、位置や選択を動かすことがあるため
    },
    use: () => useSyncExternalStore(watch, () => self.value),
  };
  return self;
}
