// pointer-driven motion: the cursor ring and the waving year
import { useEffect, useRef } from 'react'
import './interact.css'

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const fine = () => matchMedia('(hover: hover) and (pointer: fine)').matches

/* ── a ring that trails the mouse and grows over things you can press (mouse only) ── */

/* ── Latin text whose letters rise in, then wave when hovered or tapped ── */
export function WaveText({ text, className = '', delay = 0 }) {
  const ref = useRef(null)
  const replay = () => { const el = ref.current; if (!el || reduced()) return; el.classList.remove('is-waving'); void el.offsetWidth; el.classList.add('is-waving') }
  return (
    <span ref={ref} className={'wave ' + className} onPointerEnter={replay} onClick={replay}>
      <span className="sr-only">{text}</span>
      {[...text].map((c, i) => (
        <span key={i} aria-hidden="true" className="wave__c" style={{ '--i': i, '--d': `${delay + i * 28}ms` }}>{c === ' ' ? ' ' : c}</span>
      ))}
    </span>
  )
}
