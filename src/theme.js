// Light / dark. The page follows the device setting until the visitor picks one with the toggle;
// picking the same as the device clears the choice again, so "follow my phone" stays reachable.
// index.html sets <html data-theme> before first paint; this keeps it in sync afterwards.
import { useEffect, useState } from 'react';

const KEY = 'rm-theme';
const html = document.documentElement;
const mq = matchMedia('(prefers-color-scheme: dark)');
const device = () => (mq.matches ? 'dark' : 'light');
const saved = () => { try { const t = localStorage.getItem(KEY); return t === 'dark' || t === 'light' ? t : null; } catch { return null; } };
const subs = new Set();

function apply(t) {
  html.dataset.theme = t;
  html.dataset.tone = t;   // the kit runtime reads data-tone (dark footers, lit frames)
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', t === 'dark' ? '#070f26' : '#0b1f4b');
  subs.forEach(f => f(t));
}

mq.addEventListener('change', () => { if (!saved()) apply(device()); });

export function setTheme(t) {
  try { if (t === device()) localStorage.removeItem(KEY); else localStorage.setItem(KEY, t); } catch { /* private mode: this visit only */ }
  const swap = () => apply(t);
  // a short cross-fade where the browser has one; an instant swap otherwise or with reduced motion
  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(swap);
  else swap();
}

export function useTheme() {
  const [t, set] = useState(() => html.dataset.theme || saved() || device());
  useEffect(() => { subs.add(set); return () => subs.delete(set); }, []);
  return [t, () => setTheme(t === 'dark' ? 'light' : 'dark')];
}
