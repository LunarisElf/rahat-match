import { useEffect, useRef, useState, Children } from 'react';
import './motion.css';

export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = () => matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ── in view, once ── */
export function useInView(opts = { threshold: 0.2 }) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    if (reduced() || !('IntersectionObserver' in window)) { setSeen(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, opts);
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);   // eslint-disable-line react-hooks/exhaustive-deps
  return [ref, seen];
}

/* ── Thai-aware word split: Intl.Segmenter knows where Thai words end ── */
const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('th', { granularity: 'word' }) : null;
const words = t => (seg ? [...seg.segment(t)].map(s => s.segment) : t.split(/(\s+)/));

/* ── text that rises word by word, on load or when scrolled to ── */
export function SplitText({ text, as: Tag = 'span', className = '', delay = 0, step = 45, onView = false }) {
  const [ref, seen] = useInView({ threshold: 0.4 });
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { const t = requestAnimationFrame(() => setLoaded(true)); return () => cancelAnimationFrame(t); }, []);
  const go = onView ? seen : loaded;
  let i = 0;
  return (
    <Tag ref={ref} className={'split ' + className + (go ? ' is-in' : '')} >
      <span className="sr-only">{text}</span>
      {words(text).map((w, k) => /^\s+$/.test(w)
        ? <span key={k} aria-hidden="true"> </span>
        : <span key={k} className="split__w" aria-hidden="true"><span style={{ transitionDelay: `${delay + (i++) * step}ms` }}>{w}</span></span>)}
    </Tag>
  );
}

/* ── a word that swaps every few seconds ── */
export function Rotator({ items, every = 2400 }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduced()) return;
    const id = setInterval(() => setI(n => (n + 1) % items.length), every);
    return () => clearInterval(id);
  }, [items.length, every]);
  return (
    <span className="rotator" aria-live="off">
      {items.map((t, k) => <span key={t} className={'rotator__item' + (k === i ? ' is-on' : '')} aria-hidden={k !== i}>{t}</span>)}
      <span className="rotator__sizer" aria-hidden="true">{items[i]}</span>
    </span>
  );
}

/* ── letters that scramble before they settle (hover or when seen) ── */
const GLYPHS = 'กขคงจฉชซดตถทนบปผพฟมยรลวสหอฮ';
export function Scramble({ text, trigger = 'view', className = '' }) {
  const [out, setOut] = useState(text);
  const [ref, seen] = useInView({ threshold: 0.6 });
  const run = () => {
    if (reduced()) return;
    let f = 0;
    const id = setInterval(() => {
      f++;
      setOut([...text].map((c, k) => (k < f / 2 || /[\s?\u0E31\u0E33-\u0E3A\u0E47-\u0E4E]/.test(c) ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join(''));
      if (f / 2 >= text.length) { clearInterval(id); setOut(text); }
    }, 40);
  };
  useEffect(() => { if (trigger === 'view' && seen) run(); }, [seen]);   // eslint-disable-line react-hooks/exhaustive-deps
  return <span ref={ref} className={className} onPointerEnter={trigger === 'hover' ? run : undefined}><span className="sr-only">{text}</span><span aria-hidden="true">{out}</span></span>;
}

/* ── children that rise in one after another when the group is seen ── */
export function Stagger({ children, className = '', step = 90, as: Tag = 'div' }) {
  const [ref, seen] = useInView({ threshold: 0.15 });
  return (
    <Tag ref={ref} className={'stagger ' + className + (seen ? ' is-in' : '')}>
      {Children.map(children, (c, i) => c && <div className="stagger__i" style={{ transitionDelay: `${i * step}ms` }}>{c}</div>)}
    </Tag>
  );
}

/* ── a strip that drifts sideways, pauses on hover ── */

/* ── how far through an element the page has scrolled, 0..1 ── */
export function useScrollProgress(ref) {
  const [p, setP] = useState(0);
  useEffect(() => {
    let raf = 0;
    const calc = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const total = r.height - innerHeight;
      setP(total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : (r.top < innerHeight / 2 ? 1 : 0));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(calc); };
    calc();
    addEventListener('scroll', on, { passive: true });
    addEventListener('resize', on);
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on); cancelAnimationFrame(raf); };
  }, [ref]);
  return p;
}

/* ── a strip that drifts sideways, pauses on hover ── */
export function Marquee({ items, label, className = '' }) {
  const box = useRef(null), track = useRef(null);
  useEffect(() => {
    const el = track.current;
    if (!el || reduced()) return;
    let x = 0, dir = -1, boost = 0, lastY = scrollY, raf = 0, hover = false, visible = true;
    // scrolling down pushes it left and faster, scrolling up sends it back the other way
    const onScroll = () => { const dy = scrollY - lastY; lastY = scrollY; if (dy) dir = dy > 0 ? -1 : 1; boost = Math.min(16, boost + Math.abs(dy) * 0.12); };
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (!visible) return;   // off screen: no transform writes, so phones don't pay for a strip nobody sees
      const half = el.scrollWidth / 2;
      x += hover ? 0 : (0.5 + boost) * dir;
      boost *= 0.92;
      if (x <= -half) x += half;
      if (x > 0) x -= half;
      el.style.transform = `translate3d(${x}px,0,0) skewX(${(-dir * Math.min(boost, 10) * 0.7).toFixed(2)}deg)`;
    };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(box.current);
    const enter = () => { hover = true; }, leave = () => { hover = false; };
    box.current.addEventListener('pointerenter', enter);
    box.current.addEventListener('pointerleave', leave);
    addEventListener('scroll', onScroll, { passive: true });
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); io.disconnect(); removeEventListener('scroll', onScroll); };
  }, []);
  // two identical rows: nth-child colours restart in each, so the loop seam never swaps a chip's colour
  const row = <span className="marquee__row">{items.map(t => <span key={t} className="marquee__item">{t}</span>)}</span>;
  return (
    <div ref={box} className={'marquee ' + className}>
      <p className="sr-only">{label}: {items.join(' · ')}</p>
      <div ref={track} className="marquee__track" aria-hidden="true">{row}{row}</div>
    </div>
  );
}

/* ── the page's progress bar, under the nav ── */
export function ScrollBar() {
  const [p, setP] = useState(0);
  useEffect(() => {
    const on = () => { const h = document.documentElement.scrollHeight - innerHeight; setP(h > 0 ? scrollY / h : 0); };
    on();
    addEventListener('scroll', on, { passive: true });
    return () => removeEventListener('scroll', on);
  }, []);
  return <div className="scrollbar" aria-hidden="true" style={{ transform: `scaleX(${p})` }} />;
}

/* ── a pinned story: the visual stays while the steps scroll past ── */
// renderVisual(i) draws step i's picture for the phone minis. With renderStage, the pinned column is one stage that
// changes with the active step (one object carried through), instead of a cross-fade between separate pictures.
export function StickySteps({ steps, renderVisual, renderStage }) {
  const ref = useRef(null);
  const p = useScrollProgress(ref);
  const n = steps.length;
  const active = Math.min(n - 1, Math.floor(p * n * 0.999));
  return (
    <div ref={ref} className="sticky-steps" style={{ '--n': n }}>
      <div className="sticky-steps__pin">
        <div className="wrap grid grid--middle sticky-steps__grid">
          <div className="span-5 sticky-steps__copy">
            <div className="sticky-steps__rail" aria-hidden="true"><span style={{ transform: `scaleY(${p})` }} /></div>
            <ol className="sticky-steps__list">
              {steps.map((s, i) => (
                <li key={i} className={i === active ? 'is-on' : i < active ? 'is-done' : ''}>
                  <span className="sticky-steps__num">{String(i + 1).padStart(2, '0')}</span>
                  <div><h3>{s.title}</h3><p>{s.text}</p></div>
                  {/* phones have no pinned picture column: each step shows its own small picture */}
                  <div className="sticky-steps__mini" aria-hidden="true">{renderVisual(i, true)}</div>
                </li>
              ))}
            </ol>
          </div>
          <div className="span-6 start-7 sticky-steps__visual">
            {renderStage
              ? <div className="sticky-steps__frame is-on" aria-hidden="true">{renderStage(active)}</div>
              : steps.map((s, i) => <div key={i} className={'sticky-steps__frame' + (i === active ? ' is-on' : '')} aria-hidden={i !== active}>{renderVisual(i, i === active)}</div>)}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── a statement whose words light up as it scrolls through the screen ── */
export function WordHighlight({ text, className = '' }) {
  const ref = useRef(null);
  const [p, setP] = useState(reduced() ? 1 : 0);
  useEffect(() => {
    if (reduced()) return;
    let raf = 0;
    const calc = () => { raf = 0; const r = ref.current?.getBoundingClientRect(); if (r) setP(Math.min(1, Math.max(0, (innerHeight * 0.85 - r.top) / (innerHeight * 0.6)))); };
    const on = () => { if (!raf) raf = requestAnimationFrame(calc); };
    calc();
    addEventListener('scroll', on, { passive: true });
    return () => { removeEventListener('scroll', on); cancelAnimationFrame(raf); };
  }, []);
  const ws = words(text);
  const solid = ws.filter(w => !/^\s+$/.test(w)).length;
  let i = 0;
  return (
    <p ref={ref} className={'word-hl ' + className}>
      <span className="sr-only">{text}</span>
      {ws.map((w, k) => /^\s+$/.test(w) ? <span key={k} aria-hidden="true"> </span>
        : <span key={k} aria-hidden="true" className={(i++) / solid < p ? 'is-lit' : ''}>{w}</span>)}
    </p>
  );
}

/* ── page-wide: ripple on every button press, magnetic primary buttons, card spotlight ── */
export function useInteractions() {
  useEffect(() => {
    // every clickable thing squashes on press and springs back on release
    const PRESS = '.btn, .chip, .demo-hints__btn, .nav__link, .link, [role=tab], .adm__tab, .role, .hist__name, .plist__main, .seg__b, .env, .nav__toggle';   // not .stepper li: it shows progress, it is not a control
    let pressed = null;
    const release = () => {
      if (!pressed) return;
      const el = pressed; pressed = null;
      el.classList.remove('is-pressed');
      el.classList.remove('is-popping'); void el.offsetWidth; el.classList.add('is-popping');
      setTimeout(() => el.classList.remove('is-popping'), 460);
    };
    const down = e => {
      if (reduced()) return;
      const p = e.target.closest?.(PRESS);
      if (p && !p.disabled) { pressed = p; p.classList.remove('is-popping'); p.classList.add('is-pressed'); }
      const b = e.target.closest?.('.btn, .chip, .demo-hints__btn, [role=tab], .adm__tab, .role');
      if (!b || b.disabled) return;
      const r = b.getBoundingClientRect();
      const s = document.createElement('span');
      s.className = 'ripple';
      const d = Math.max(r.width, r.height) * 2;
      s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
      b.appendChild(s);
      setTimeout(() => s.remove(), 600);
    };
    let tilted = null;
    const untilt = el => { el.classList.remove('is-tilting'); el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); };
    const move = e => {
      if (!fine() || reduced()) return;
      const t = e.target.closest?.('.tilt');
      if (tilted && tilted !== t) untilt(tilted);
      if (t) {
        const r = t.getBoundingClientRect();
        t.classList.add('is-tilting');
        t.style.setProperty('--rx', `${(-((e.clientY - r.top) / r.height - 0.5) * 7).toFixed(2)}deg`);
        t.style.setProperty('--ry', `${(((e.clientX - r.left) / r.width - 0.5) * 9).toFixed(2)}deg`);
      }
      tilted = t;
      const c = e.target.closest?.('.card, .reveal');
      if (c) { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', `${e.clientX - r.left}px`); c.style.setProperty('--my', `${e.clientY - r.top}px`); }
      const b = e.target.closest?.('.btn--primary, .btn--magnet');
      document.querySelectorAll('.is-magnet').forEach(x => { if (x !== b) { x.classList.remove('is-magnet'); x.style.translate = ''; } });
      if (b && !b.disabled) {
        const r = b.getBoundingClientRect();
        b.classList.add('is-magnet');
        b.style.translate = `${((e.clientX - r.left) / r.width - 0.5) * 8}px ${((e.clientY - r.top) / r.height - 0.5) * 6}px`;
      }
    };
    addEventListener('pointerdown', down);
    addEventListener('pointerup', release);
    addEventListener('pointercancel', release);
    addEventListener('pointermove', move, { passive: true });
    return () => { removeEventListener('pointerdown', down); removeEventListener('pointerup', release); removeEventListener('pointercancel', release); removeEventListener('pointermove', move); };
  }, []);
}
