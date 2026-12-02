// Reveal day's one moment: the junior taps the envelope, the ??? seal cracks in two, the flap lifts, the letter
// rises out and grows into a page, the senior's name comes up letter by letter, and a stamp says how the guessing went.
// About 2.6 s; a tap anywhere skips to the end. Reduced motion shows the end at once. Works the same in both themes:
// the envelope and the letter are paper, as on the hero. In the beach world the seal is a sun burst carrying the
// junior's pair sign (the senior's stand-in all year); it falls away as the seal cracks, a sun bursts behind the
// letter, and the real name takes the sign's place.
import { useEffect, useRef, useState } from 'react';
import { confetti, buzz } from './fun.jsx';
import { Sign, PairMark } from './beach.jsx';
import './reveal.css';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// Thai marks stack on their base letter: split by grapheme so no vowel or tone mark is ever cut off its consonant
const graphemes = s => (typeof Intl !== 'undefined' && Intl.Segmenter ? [...new Intl.Segmenter('th', { granularity: 'grapheme' }).segment(s)].map(x => x.segment) : Array.from(s));
const STAGES = ['sealed', 'crack', 'open', 'rise', 'name', 'stamp', 'done'];
const AT = { crack: 0, open: 380, rise: 760, name: 1320, stamp: 2150, done: 2650 };   // ms after the tap

export function RevealMoment({ name, guesses, title, line, seed, onDone }) {
  const [stage, setStage] = useState('sealed');
  const timers = useRef([]);
  const k = guesses.indexOf(name);
  const stamp = k === 0 ? 'เดาถูกตั้งแต่ครั้งแรก' : k > 0 ? `เดาถูกครั้งที่ ${k + 1}` : guesses.length ? 'พี่หลบเก่ง' : '';
  const letters = graphemes(name);
  const past = s => STAGES.indexOf(stage) >= STAGES.indexOf(s);

  const finish = () => {
    timers.current.forEach(clearTimeout); timers.current = [];
    setStage('done');
  };
  const open = () => {
    if (stage !== 'sealed') { if (stage !== 'done') finish(); return; }
    buzz(14);
    if (reduced()) { setStage('done'); return; }
    timers.current = Object.entries(AT).map(([s, ms]) => setTimeout(() => {
      setStage(s);
      if (s === 'name') { confetti(90); buzz(20); }
    }, ms));
  };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  // once the letter is up, focus moves to it so the name is read next
  const letterRef = useRef(null);
  useEffect(() => { if (stage === 'done') letterRef.current?.focus(); }, [stage]);

  return (
    <div className="rm" data-stage={stage} onClick={past('crack') && !past('done') ? finish : undefined}>
      <div className="rm__stage">
        <span className="rm__burst world-only" aria-hidden="true"><Sign name="burst" /></span>
        <button type="button" className="rm__env" onClick={e => { e.stopPropagation(); open(); }} disabled={past('rise')}
          aria-label={`${title} แตะเพื่อเปิด`} aria-hidden={past('rise') || undefined} tabIndex={past('rise') ? -1 : 0}>
          <span className="rm__back" />
          <span className="rm__paper"><span /><span className="short" /><span /></span>
          <span className="rm__front" />
          <span className="rm__flap" />
          <span className="rm__seal rm__seal--l" aria-hidden="true"><b>?</b></span>
          <span className="rm__seal rm__seal--r" aria-hidden="true"><b>?</b></span>
          {seed && <span className="rm__mark world-only" aria-hidden="true"><PairMark seed={seed} /></span>}
        </button>
        <div className="rm__letter" ref={letterRef} tabIndex={-1} aria-hidden={!past('rise') || undefined}>
          <p className="rm__label">พี่รหัสของคุณคือ</p>
          <p className="rm__name" aria-hidden="true">{letters.map((g, i) => <span key={i} style={{ '--i': i }}>{g}</span>)}</p>
          <p className="sr-only" role="status">{past('name') ? `พี่รหัสของคุณคือ ${name}` : ''}</p>
          {stamp && <p className="rm__stamp">{stamp}</p>}
          <p className="rm__line">{line}</p>
          <button type="button" className="btn btn--primary rm__go" onClick={e => { e.stopPropagation(); onDone(); }}>อ่านข้อความและคำใบ้ของพี่</button>
        </div>
      </div>
      <p className="rm__title" aria-hidden={past('rise') || undefined}>{title}</p>
      <p className="muted rm__hint" aria-hidden="true">{stage === 'sealed' ? 'แตะซองเพื่อเปิด' : past('done') ? '' : 'แตะเพื่อข้าม'}</p>
    </div>
  );
}
