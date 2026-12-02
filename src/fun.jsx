import { Mask } from './hide.jsx';
import { useEffect, useRef, useState } from 'react';
import './fun.css';
import { errText } from './api.js';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// the admin's reveal date (YYYY-MM-DD) in Thai: "วันพฤหัสบดีที่ 12 กุมภาพันธ์"
export const thaiDate = iso => {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
  const d = new Date(iso + 'T00:00:00');
  return isNaN(d) ? '' : d.toLocaleDateString('th-TH', { weekday: 'long', day: 'numeric', month: 'long' });
};
// arrow keys, Home and End move between tabs (WAI-ARIA tabs pattern); the selected tab is the only tab stop
export function tabKeys(e, i, n, select) {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  const to = step ? (i + step + n) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : null;
  if (to === null) return;
  e.preventDefault();
  select(to);
  e.currentTarget.parentElement.querySelectorAll('[role=tab]')[to]?.focus();
}
export const buzz = (ms = 8) => { try { navigator.vibrate?.(ms); } catch { /* not allowed here */ } };

/* ── confetti: one burst, DOM only, nothing under reduced motion ── */
const COLORS = ['#0b1f4b', '#f9dd8f', '#1f3a7a', '#fcebb8', '#ffffff'];
// the beach world throws its own palette: sun, coral, sea, turquoise, sand
const BEACH = ['#ffcf2e', '#ff5468', '#1d3fd6', '#6fd6e8', '#fffaf0'];
export function confetti(n = 70) {
  if (reduced()) return;
  const pal = document.documentElement.classList.contains('beach') ? BEACH : COLORS;
  const host = document.createElement('div');
  host.className = 'confetti';
  host.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i');
    const x = (Math.random() - 0.5) * 2;
    p.style.cssText = `--x:${x};--d:${(Math.random() * 0.25).toFixed(2)}s;--r:${Math.round(Math.random() * 720 - 360)}deg;--s:${(0.7 + Math.random() * 0.7).toFixed(2)};left:${50 + x * 8}%;background:${pal[i % pal.length]}`;
    host.appendChild(p);
  }
  document.body.appendChild(host);
  setTimeout(() => host.remove(), 2200);
}

/* ── the envelope: shown once per pairing, tap to open ── */
export function Envelope({ title, from, onOpen }) {
  const [opening, setOpening] = useState(false);
  const open = () => {
    if (opening) return;
    setOpening(true);
    buzz(12);
    setTimeout(() => { confetti(); onOpen(); }, reduced() ? 0 : 650);
  };
  return (
    <div className="env-wrap">
      <button type="button" className={'env tilt' + (opening ? ' is-open' : '')} onClick={open} aria-label={`${title} แตะเพื่อเปิด`}>
        <span className="env__back" aria-hidden="true" />
        <span className="env__letter" aria-hidden="true"><span className="env__line" /><span className="env__line short" /><span className="env__line" /></span>
        <span className="env__front" aria-hidden="true" />
        <span className="env__flap" aria-hidden="true" />
        <span className="env__seal" aria-hidden="true">{from}</span>
      </button>
      <p className="env__title">{title}</p>
      <p className="muted env__hint">แตะซองเพื่อเปิด</p>
    </div>
  );
}

/* ── hints that arrive one by one; the unseen ones carry a badge ── */
export function HintList({ hints, seen = hints.length, dark }) {
  return (
    <ol className={'hintlist' + (dark ? ' hintlist--dark' : '')}>
      {hints.map((h, i) => (
        <li key={i} style={{ '--i': i }} className={i >= seen ? 'is-new' : ''}>
          <span className="mono">{String(i + 1).padStart(2, '0')}</span>
          <span>{h}</span>
          {i >= seen && <span className="pill hint-new">ใหม่</span>}
        </li>
      ))}
    </ol>
  );
}

/* ── tap-through hints for the home demo ── */
export function DemoHints({ hints }) {
  const [n, setN] = useState(1);
  const done = n >= hints.length;
  return (
    <div className="demo-hints">
      <HintList hints={hints.slice(0, n)} seen={n - 1} dark />
      <button type="button" className="demo-hints__btn" onClick={() => { buzz(); setN(done ? 1 : n + 1); }}>
        {done ? 'เริ่มใหม่' : `เปิดคำใบ้ถัดไป (${n}/${hints.length})`}
      </button>
    </div>
  );
}

/* ── guess the senior: three tries, the answer waits for reveal day ── */
export function GuessBox({ names, guesses, revealed, answer, onGuess, revealAt }) {
  const [q, setQ] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [sel, setSel] = useState('');   // a tap only picks a name; the confirm button spends the guess
  const [said, setSaid] = useState('');   // the moment a guess is spent: said out loud, in text, until the next one starts
  const left = 3 - guesses.length;
  const typed = q.trim();
  // nothing typed shows no names: six arbitrary seniors read as suggestions. Names that start with what was typed come
  // first, then names that contain it; when more than six match, the list says how many are left out
  const t = typed.toLowerCase();
  const matches = typed ? names.filter(n => !guesses.includes(n) && n.toLowerCase().includes(t))
    .sort((a, b) => (b.toLowerCase().startsWith(t) - a.toLowerCase().startsWith(t)) || a.localeCompare(b, 'th')) : [];
  const pool = matches.slice(0, 6);
  const more = matches.length - pool.length;
  const send = async name => {
    if (busy) return;
    setBusy(true); setErr('');
    try { await onGuess(name); setQ(''); setSel(''); buzz(10); setSaid(left > 1 ? `เดาแล้ว: ${name} เหลืออีก ${left - 1} ครั้ง` : `เดาแล้ว: ${name} ใช้สิทธิ์ครบสามครั้งแล้ว รอวันเฉลย`); } catch (e) { setErr(errText(e)); } finally { setBusy(false); }
  };

  return (
    <div className="card guess">
      <div className="guess__head">
        <h2 className="signin__title">{revealed ? 'คุณเดาไว้ว่า' : 'เดาว่าพี่คือใคร'}</h2>
        {!revealed && <span key={left} className="pill guess__left">
          <span className="guess__pips" aria-hidden="true">{[0, 1, 2].map(i => <i key={i} className={i < left ? 'is-on' : i === left ? 'is-spent' : ''} />)}</span>
          เหลือ {left} ครั้ง</span>}
      </div>
      <div className="guess__said-wrap" role="status">{said && !revealed && <p key={said} className="guess__said">{said}</p>}</div>
      {guesses.length > 0 && !revealed && <p className="t-label">เดาไปแล้ว</p>}
      {guesses.length > 0 && (
        <ol className="guess__list">
          {guesses.map((g, i) => (
            <li key={g} className={revealed ? (g === answer ? 'is-right' : 'is-wrong') : ''}>
              <span className="guess__n" aria-hidden="true">{i + 1}</span><span className="guess__name">{g}</span>{revealed && (g === answer ? <span className="guess__mark">ถูก</span> : <span className="guess__mark">ไม่ใช่</span>)}
            </li>
          ))}
        </ol>
      )}
      {!revealed && left > 0 && (
        <>
          <p className="t-small muted">พี่เห็นว่าคุณเดาใคร เดาแล้วเปลี่ยนไม่ได้</p>
          {/* Enter picks the top match (it never spends a guess: the confirm button still does) */}
          <form className="field" onSubmit={e => { e.preventDefault(); if (sel) document.querySelector('.guess__send')?.focus(); else if (pool[0]) { setSel(pool[0]); setErr(''); } }}>
            <label htmlFor="g-q">พิมพ์ชื่อพี่ที่คิดว่าใช่</label>
            <input id="g-q" value={q} onChange={e => { setQ(e.target.value); setSaid(''); }} autoComplete="off" enterKeyHint="go" aria-describedby="g-err" /></form>
          {pool.length > 0 && <div className="guess__chips" role="group" aria-label="ชื่อพี่ที่ตรงกัน">
            {pool.map(n => <button key={n} type="button" className={'chip' + (n === sel ? ' is-on' : '')} aria-pressed={n === sel} disabled={busy} onClick={() => { setSel(s => (s === n ? '' : n)); setErr(''); }}>
              {n === sel && <svg className="chip__check" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}{n}</button>)}
          </div>}
          {more > 0 && <p className="muted t-small" role="status">และอีก {more} คน พิมพ์ต่ออีกตัวเพื่อดูชื่อที่เหลือ</p>}
          {!typed && <p className="muted t-small">พิมพ์ชื่อหรือตัวอักษรแรกของชื่อพี่ เพื่อดูรายชื่อ (ในรายชื่อมีพี่ {names.length} คน)</p>}
          {typed && pool.length === 0 && <p className="muted t-small" role="status">ไม่พบ “{typed}” ในรายชื่อพี่ ลองพิมพ์แค่ตัวอักษรแรกของชื่อ</p>}
          {sel && <div className="guess__confirm">
            <button type="button" className="btn btn--primary btn--stay guess__send" disabled={busy} onClick={() => send(sel)}>ยืนยัน: {sel}</button>
            <p className="t-small muted">{left > 1 ? `หลังจากนี้เหลือ ${left - 1} ครั้ง` : 'นี่คือครั้งสุดท้าย'}</p>
          </div>}
          {err && <p className="field__error" id="g-err" role="alert">{err}</p>}
        </>
      )}
      {!revealed && <p className="t-small muted">{revealAt ? `คำตอบจะเปิด${thaiDate(revealAt)}` : 'คำตอบจะเปิดในวันเฉลย'}</p>}
      {revealed && guesses.length === 0 && <p className="muted">คุณไม่ได้เดาไว้</p>}
    </div>
  );
}

/* ── idea chips for a senior stuck on the next hint ── */
const IDEAS = ['พี่ชอบกิน', 'พี่นั่งตรง', 'พี่อยู่ชมรม', 'สีที่พี่ชอบคือ', 'ชื่อพี่ขึ้นต้นด้วย', 'พี่มักจะ'];
export function HintIdeas({ onPick }) {
  return (
    <div className="ideas" aria-label="ไอเดียคำใบ้">
      {IDEAS.map(t => <button key={t} type="button" className="chip chip--soft" onClick={() => onPick(t + ' ')}>{t}…</button>)}
    </div>
  );
}

/* ── the draw: names shuffle in every slot, then settle into the real pairs ── */
export function ShuffleBoard({ pairs, pool, onDone, mask }) {
  const [tick, setTick] = useState(0);
  const [settled, setSettled] = useState(reduced());
  const rows = pairs.length;
  useEffect(() => {
    if (settled) return;
    const id = setInterval(() => { setTick(t => t + 1); buzz(3); }, 70);
    const end = setTimeout(() => { clearInterval(id); setSettled(true); confetti(50); onDone?.(); }, 1700);
    return () => { clearInterval(id); clearTimeout(end); };
  }, [settled, onDone]);
  const rnd = (i, k) => pool[(i * 7 + k * 3 + tick) % pool.length];

  return (
    <div className="card shuffle">
      {/* only the label is announced: the rows change every 70ms while shuffling, so they stay out of the tree until they settle */}
      <p className="t-label" role="status">{settled ? 'ผลการสุ่ม' : 'กำลังสุ่ม…'}</p>
      <ol className="shuffle__rows" aria-hidden={!settled}>
        {Array.from({ length: rows }, (_, i) => (
          <li key={i} style={{ '--i': i }} className={settled ? 'is-set' : ''}>
            <span className="shuffle__s">{mask ? <Mask show={false} text={settled ? pairs[i].senior : rnd(i, 0)} /> : settled ? pairs[i].senior : rnd(i, 0)}</span>
            <span className="shuffle__line" aria-hidden="true" />
            <span className="shuffle__j">{mask ? <Mask show={false} text={settled ? pairs[i].juniors.join(', ') : rnd(i, 1)} /> : settled ? pairs[i].juniors.join(', ') : rnd(i, 1)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ── a number that counts up when it changes ── */
export function Count({ value }) {
  const [v, setV] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    if (reduced() || from.current === value) { setV(value); from.current = value; return; }
    const a = from.current, t0 = performance.now();
    let raf;
    const step = t => { const k = Math.min(1, (t - t0) / 600); setV(Math.round(a + (value - a) * (1 - (1 - k) ** 3))); if (k < 1) raf = requestAnimationFrame(step); else from.current = value; };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{v}</>;
}
