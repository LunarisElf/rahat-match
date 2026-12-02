// The visual world: the default navy world, or "ทะเล" (beach). Independent of light / dark: each world has both.
// Students switch it from the top bar; the choice is kept on this device. Admin pages always use the default world.
// index.html sets <html class="beach"> before first paint; this keeps it in sync afterwards.
import { useEffect, useState } from 'react';

const KEY = 'rm-world';
const html = document.documentElement;
const subs = new Set();
const saved = () => { try { return localStorage.getItem(KEY) === 'beach' ? 'beach' : 'default'; } catch { return 'default'; } };
export const isAdminView = () => /^#(demo-)?admin/.test(location.hash) || /[?&]demo=admin/.test(location.search);

let world = saved();
// the class follows the chosen world, except on admin pages
export function syncWorld() { html.classList.toggle('beach', world === 'beach' && !isAdminView()); }

export function setWorld(w) {
  world = w === 'beach' ? 'beach' : 'default';
  try { if (world === 'beach') localStorage.setItem(KEY, 'beach'); else localStorage.removeItem(KEY); } catch { /* private mode: this visit only */ }
  const swap = () => { syncWorld(); subs.forEach(f => f(world)); };
  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(swap);
  else swap();
}

export function useWorld() {
  const [w, set] = useState(world);
  useEffect(() => { subs.add(set); return () => subs.delete(set); }, []);
  return [w, () => setWorld(w === 'beach' ? 'default' : 'beach')];
}
