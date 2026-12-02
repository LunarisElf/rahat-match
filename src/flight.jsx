// The home page's one big moment: the hero's sealed letter follows the visitor down the page and lands as the
// first picture of the "สามขั้น" stage, opening on the way (seal off, flap up, letter out).
// Wide screens with the hero letter only. Phones, a closed round and signed-in visitors get the CSS version in
// flight.css (each envelope opens in place as it scrolls). Reduced motion: nothing moves.
// Both real envelopes stay in the page; while the copy is in the air, html.flight-on fades them out (opacity only,
// so their text still reads for tests and assistive tech).
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import './flight.css';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const smooth = t => t * t * (3 - 2 * t);

export function LetterFlight() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    const html = document.documentElement;
    const wide = matchMedia('(min-width: 1024px)');
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const q = s => document.querySelector(s);
    let raf = 0;

    const land = () => { html.classList.remove('flight-on'); el.style.visibility = 'hidden'; };
    const frame = () => {
      raf = 0;
      const hero = q('.hero-letter .env'), stage = q('.how-sec .sticky-steps__frame .hs__env');
      const steps = q('.how-sec .sticky-steps'), pin = q('.how-sec .sticky-steps__pin');
      if (!wide.matches || still.matches || !hero || !stage || !steps || !pin) { land(); return; }
      // the flight ends where the stage pins: from then on the real stage envelope takes over, already open
      const endY = steps.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(pin).top) || 0);
      const t = endY > 0 ? clamp(scrollY / endY) : 1;
      if (t <= 0 || t >= 1) { land(); return; }
      const a = hero.getBoundingClientRect(), b = stage.getBoundingClientRect();
      const w0 = hero.offsetWidth, w1 = stage.offsetWidth, e = smooth(t);
      const s = 1 + (w1 / w0 - 1) * e;
      const st = el.style;
      st.setProperty('--w0', `${w0}px`);
      // position is linear in scroll: the letter holds still on screen while the page moves under it
      st.setProperty('--x', `${a.left + a.width / 2 + (b.left + b.width / 2 - a.left - a.width / 2) * t}px`);
      st.setProperty('--y', `${a.top + a.height / 2 + (b.top + b.height / 2 - a.top - a.height / 2) * t}px`);
      st.setProperty('--s', s.toFixed(4));
      st.setProperty('--r', `${(-4 * (1 - e)).toFixed(3)}deg`);
      const seal = seg(t, .12, .32), flap = seg(t, .28, .6), lift = seg(t, .5, .86);
      st.setProperty('--seal', seal.toFixed(3));
      st.setProperty('--flap', smooth(flap).toFixed(3));
      st.setProperty('--lift', smooth(lift).toFixed(3));
      // the shadow ends where the stage envelope's own shadow is (it is drawn in the scaled-down box)
      st.setProperty('--sh-y', `${(28 + (20 / (w1 / w0) - 28) * e).toFixed(1)}px`);
      st.setProperty('--sh-b', `${(44 + (32 / (w1 / w0) - 44) * e).toFixed(1)}px`);
      // the copy flies above the stage's rows, the real envelope sits under them: thin the shadow just before landing
      st.setProperty('--sh-a', (.45 - .3 * seg(t, .86, 1)).toFixed(3));
      el.toggleAttribute('data-open', flap > .5);
      html.classList.add('flight-on');
      st.visibility = 'visible';
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(frame); };
    on();
    addEventListener('scroll', on, { passive: true });
    addEventListener('resize', on);
    wide.addEventListener('change', on);
    still.addEventListener('change', on);
    return () => {
      removeEventListener('scroll', on); removeEventListener('resize', on);
      wide.removeEventListener('change', on); still.removeEventListener('change', on);
      cancelAnimationFrame(raf); html.classList.remove('flight-on');
    };
  }, []);
  // portal to <body>: the hero has transformed ancestors, which would pin a fixed element to them instead of the screen
  return createPortal(
    <div ref={ref} className="flight" aria-hidden="true">
      <span className="env">
        <span className="env__back" />
        <span className="env__letter"><span className="env__line" /><span className="env__line short" /><span className="env__line" /></span>
        <span className="env__front" />
        <span className="env__flap" />
        <span className="env__seal">???</span>
      </span>
    </div>,
    document.body
  );
}
