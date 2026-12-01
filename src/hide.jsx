// admin hide mode: personal info (names, matches, messages, guesses, emails) shows as a cartoon block
// until revealed. One global switch, on by default each visit; each row can be flipped on its own.
import { createContext, useContext, useState } from 'react';
import './hide.css';

const Ctx = createContext({ on: false, shown: () => true, flip: () => {} });

export function HideProvider({ children }) {
  const [on, setOn] = useState(true);
  const [flipped, setFlipped] = useState(() => new Set());
  const shown = k => (on ? flipped.has(k) : !flipped.has(k));
  const flip = k => setFlipped(s => { const n = new Set(s); n.has(k) ? n.delete(k) : n.add(k); return n; });
  const toggleAll = () => { setOn(o => !o); setFlipped(new Set()); };
  return <Ctx.Provider value={{ on, shown, flip, toggleAll, real: true }}>{children}</Ctx.Provider>;
}

export const useHide = () => useContext(Ctx);

// the block keeps no real text in the page, only a width that roughly matches it
export function Mask({ show, text = '', block }) {
  if (show) return <>{text}</>;
  const w = Math.max(3, Math.min(block ? 28 : 12, [...String(text)].length || 4));
  return <span className={'mask' + (block ? ' mask--block' : '')} style={{ '--w': `${w}ch` }} role="img" aria-label="ซ่อนอยู่" />;
}

// row-level eye: flips one person (and the match shown with them)
export function Peek({ k }) {
  const { shown, flip, real } = useHide();
  if (!real) return null;
  const s = shown(k);
  return (
    <button type="button" className={'peek' + (s ? ' is-shown' : '')} aria-pressed={s} aria-label={s ? 'ซ่อนข้อมูลแถวนี้' : 'แสดงข้อมูลแถวนี้'} onClick={() => flip(k)}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="12" cy="12" r="3" fill="currentColor" />
        {!s && <path d="M4 20L20 4" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />}
      </svg>
    </button>
  );
}

// global switch for the admin header
export function HideSwitch() {
  const { on, toggleAll } = useHide();
  return (
    <button type="button" className={'hide-switch' + (on ? ' is-on' : '')} role="switch" aria-checked={on} onClick={toggleAll}>
      <span className="hide-switch__track" aria-hidden="true"><span className="hide-switch__dot" /></span>
      {on ? 'ซ่อนข้อมูลส่วนตัว' : 'แสดงข้อมูลทั้งหมด'}
    </button>
  );
}
