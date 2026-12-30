// 面接。名前と見た目、専攻、学生時代、性格を決めて入社する
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import * as D from '../core/data.ts';
import * as Life from '../core/life.ts';
import { entries } from '../core/util.ts';
import type { MajorId, NatureId, PastId, Who } from '../core/types.ts';
import Art from '../art.ts';
import { hire, say } from '../game/actions.tsx';
import { Btn, Px, Scene } from './parts.tsx';

type Sex = NonNullable<Who['sex']>;
type Step = 'title' | 'name' | 'major' | 'past' | 'nature' | 'hired';

export function Interview() {
  const [step, setStep] = useState<Step>('title');
  const [who, setWho] = useState<Partial<Who>>({});
  const [name, setName] = useState('');
  const [hair, setHair] = useState(0);
  const [sex, setSex] = useState<Sex>();
  const go = (to: Step, more: Partial<Who> = {}) => {
    setWho({ ...who, ...more });
    setStep(to);
  };
  useLayoutEffect(() => {
    Art.paint(); // 文の長さでページの幅が変わるので、部屋の大きさを合わせ直す
    scrollTo(0, 0);
  }, [step]);

  const pages: Record<Step, () => ReactNode> = {
    title: () => (
      <>
        <p className="big">新人、育成中。</p>
        <p>新人エンジニアを1人、34歳まで育てます。何をさせたかで、進化先も称号も変わります。</p>
        <Foot label="面接を始める" onClick={() => go('name')} />
      </>
    ),
    name: () => <NamePage {...{ name, setName, hair, setHair, sex, setSex }} onDone={(clean) => go('major', { name: clean, hair, sex })} />,
    major: () => (
      <>
        <p>「{who.name}さんですね。これまで、何を学んできましたか」</p>
        <Majors onPick={(major) => go('past', { major })} />
      </>
    ),
    past: () => (
      <>
        <p>{who.major && D.MAJORS[who.major].say}</p>
        <p>「では、学生時代に力を入れたことは何ですか」</p>
        <Choices of={D.PASTS} onPick={(past) => go('nature', { past })} />
      </>
    ),
    nature: () => (
      <>
        <p>{who.past && D.PASTS[who.past].say}</p>
        <p>「最後の質問です。書いたプログラムがエラーで動きません。まず、どうしますか」</p>
        <div className="opts">
          {entries(D.NATURES).map(([k, v]) => (
            <Btn key={k} look="opt" onClick={() => go('hired', { nature: k })}>
              <b>{v.ans}</b>
              <small>{`${v.name}：${v.note}`}</small>
            </Btn>
          ))}
        </div>
        <p className="sub">最初の性格が決まります。入社したあと、過ごし方で少しずつ変わります。</p>
      </>
    ),
    hired: () => (
      <>
        <p>{who.nature && D.NATURES[who.nature].say}</p>
        <p>面接官は顔を見合わせて、少し笑った。</p>
        <p>「4月から、よろしくお願いします」</p>
        <Foot label="入社する" onClick={() => isWho(who) && hire(who)} />
      </>
    ),
  };
  return (
    <section className={step === 'major' ? 'iv pick' : 'iv'}>
      <div className="room">
        <Scene html={Art.interview()} />
      </div>
      <div className="talk">{pages[step]()}</div>
    </section>
  );
}
/** 全部答えたか */
const isWho = (w: Partial<Who>): w is Who => !!(w.name && w.major && w.past);

const Foot = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <div className="foot">
    <Btn look="go" onClick={onClick}>
      {label}
    </Btn>
  </div>
);
/** 学んできたこと。自分に近いものを例から探せるように、2列で全部を1画面に出す */
const Majors = ({ onPick }: { onPick: (k: MajorId) => void }) => (
  <div className="opts majors">
    {entries(D.MAJORS)
      .filter(([, v]) => !v.old)
      .map(([k, v]) => (
        <Btn key={k} look="opt" onClick={() => onPick(k)}>
          <b>{v.name}</b>
          <small>{v.eg}</small>
          <small className="up">{v.note}</small>
        </Btn>
      ))}
  </div>
);
function Choices<K extends PastId | NatureId>({ of, onPick }: { of: Record<K, { name: string; note: string }>; onPick: (k: K) => void }) {
  return (
    <div className="opts">
      {(entries(of) as [K, { name: string; note: string }][]).map(([k, v]) => (
        <Btn key={k} look="opt" onClick={() => onPick(k)}>
          <b>{v.name}</b>
          <small>{v.note}</small>
        </Btn>
      ))}
    </div>
  );
}

interface NameProps {
  name: string;
  setName: (v: string) => void;
  hair: number;
  setHair: (v: number) => void;
  sex?: Sex;
  setSex: (v: Sex) => void;
  onDone: (name: string) => void;
}
function NamePage({ name, setName, hair, setHair, sex, setSex, onDone }: NameProps) {
  const input = useRef<HTMLInputElement>(null);
  const sexes = useRef<HTMLFieldSetElement>(null);
  const done = () => {
    const clean = name.trim();
    if (!clean) {
      say('名前を入れてください');
      input.current?.focus();
    } else if (!sex) {
      say('性別を選んでください');
      sexes.current?.querySelector('button')?.focus();
    } else onDone(clean);
  };
  return (
    <>
      <p>「本日はありがとうございます。まず、お名前を教えてください」</p>
      <label className="field">
        名前（8文字まで）
        <input
          id="name"
          ref={input}
          maxLength={8}
          autoComplete="off"
          placeholder="例：あおい"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && done()}
        />
      </label>
      <fieldset className="hairs">
        <legend>見た目</legend>
        {['短い髪', '長い髪', '結んだ髪'].map((label, i) => (
          <Btn key={label} look="hair" pressed={hair === i} onClick={() => setHair(i)}>
            <Px html={Art.solo({ job: '', hair: i }, label)} />
          </Btn>
        ))}
      </fieldset>
      <fieldset className="hairs sexes" ref={sexes}>
        <legend>性別</legend>
        {entries(Life.SEXES).map(([k, label]) => (
          <Btn key={k} look="hair" pressed={sex === k} onClick={() => setSex(k)}>
            {label}
          </Btn>
        ))}
      </fieldset>
      <p className="sub">性別で、合コンで出会う人が変わります。顔や髪、服は、入社してからも変えられます。</p>
      <Foot label="名乗る" onClick={done} />
    </>
  );
}
