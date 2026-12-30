// 能力のグラフ。点線は old（入社したとき）
import * as D from '../core/data.ts';
import { keys } from '../core/util.ts';
import type { CatId } from '../core/types.ts';
import Art from '../art.ts';

const CAT_IDS = keys(D.CATS);

export function Radar({ now, old }: { now: Record<CatId, number>; old: Record<CatId, number> }) {
  const max = Math.max(...Object.values(now)) > 50 ? 100 : 50;
  const R = 112; // 文字を置く円の半径
  return (
    <svg
      className="radar"
      viewBox="-160 -128 320 250"
      role="img"
      aria-label={CAT_IDS.map((k) => D.CATS[k][0] + Math.round(now[k])).join('、')}
    >
      <image
        href={Art.radar(
          CAT_IDS.map((k) => now[k]),
          CAT_IDS.map((k) => old[k]),
          max,
        )}
        x="-160"
        y="-128"
        width="320"
        height="250"
      />
      {CAT_IDS.map((k, i) => {
        const angle = -Math.PI / 2 + (i * 2 * Math.PI) / CAT_IDS.length;
        const x = Math.cos(angle) * R;
        const side = Math.abs(x) < 12 ? 'middle' : x > 0 ? 'start' : 'end';
        return (
          <text
            key={k}
            x={x.toFixed(1)}
            y={(Math.sin(angle) * R).toFixed(1)}
            textAnchor={side}
            dx={{ middle: 0, start: -8, end: 8 }[side]}
            dy="5"
            fontSize="15"
            fill="#352a48"
          >
            {D.CATS[k][0]}
          </text>
        );
      })}
    </svg>
  );
}
