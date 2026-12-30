// 家具の店。買った家具は部屋に並び、伸びやストレスに効く
import type { ReactNode } from 'react';
import * as D from '../core/data.ts';
import * as Odd from '../core/odd.ts';
import * as S from '../core/sim.ts';
import { entries } from '../core/util.ts';
import type { FurnId, State } from '../core/types.ts';
import Art from '../art.js';
import { yen } from './format.ts';
import { Btn, Px, Room } from './parts.tsx';

interface Props {
  st: State;
  roomHtml: string;
  onBack: () => void;
  onBuy: (id: FurnId) => void;
  /** ねこのごはん機を買う */
  onFeeder: () => void;
  /** ごはんの量を決める */
  onFeed: () => void;
}

export function Shop({ st, roomHtml, onBack, onBuy, onFeeder, onFeed }: Props) {
  const monthly = st.salary * S.SAVE; // 毎月たまる額
  const all = entries(D.FURN);
  return (
    <>
      <header className="top">
        <div>
          <h1>家具</h1>
          <p>
            貯金 <b className="cash">{yen(st.money)}</b>・毎月 +{yen(Math.round(monthly * 10) / 10)}
          </p>
        </div>
        <Btn look="plain" onClick={onBack}>
          部屋へ戻る
        </Btn>
      </header>
      <Room html={roomHtml} />
      <p className="sub pad0 lead">{`月給の1割が、毎月の貯金になります。買った家具はずっと使えます。（${st.furn.length} / ${all.length}）`}</p>
      <ul className="furn">
        {!!st.life.cat && (
          <Item id="feeder" item={Odd.FEEDER} own={!!st.odd.own}>
            {!st.odd.own ? (
              <Price item={Odd.FEEDER} money={st.money} onBuy={onFeeder} />
            ) : st.odd.evs.includes('giant') ? (
              <em>……</em> // 夢が終わるまで、量は変えられない
            ) : (
              <Btn look="plain" onClick={onFeed}>
                量を変える
              </Btn>
            )}
          </Item>
        )}
        {all.map(([id, item]) => (
          <Item key={id} id={id} item={item} own={S.own(st, id)}>
            {S.own(st, id) ? <em>あります</em> : <Price item={item} money={st.money} monthly={monthly} onBuy={() => onBuy(id)} />}
          </Item>
        ))}
      </ul>
    </>
  );
}

function Item({
  id,
  item,
  own,
  children,
}: {
  id: FurnId | 'feeder';
  item: { name: string; note: string };
  own: boolean;
  children: ReactNode;
}) {
  return (
    <li className={own ? 'own' : ''}>
      <span className="pic">
        <Px html={Art.furn(id)} />
      </span>
      <span>
        <b>{item.name}</b>
        <small>{item.note}</small>
      </span>
      {children}
    </li>
  );
}

/** 買えるなら買うボタン、足りないなら値段。monthly があれば、あと何か月でたまるかも出す */
function Price({
  item,
  money,
  monthly,
  onBuy,
}: {
  item: { name: string; price: number };
  money: number;
  monthly?: number;
  onBuy: () => void;
}) {
  const price = yen(item.price);
  if (item.price <= money)
    return (
      <Btn look="go" label={`${item.name}を${price}で買う`} onClick={onBuy}>
        {price}
        <small>買う</small>
      </Btn>
    );
  return (
    <span className="far">
      {price}
      {monthly && <small>{`あと${Math.ceil((item.price - money) / monthly)}か月`}</small>}
    </span>
  );
}
