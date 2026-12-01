// pointer-driven motion: the cursor ring and the waving year
import { useEffect, useRef } from 'react'
import './interact.css'

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const fine = () => matchMedia('(hover: hover) and (pointer: fine)').matches

/* ── a ring that trails the mouse and grows over things you can press (mouse only) ── */
export function Cursor() {
  useEffect(() => {
    if (!fine() || reduced()) return
    const ring = document.createElement('div')
    ring.className = 'cursor-ring'
    ring.setAttribute('aria-hidden', 'true')
    document.body.appendChild(ring)
    let x = -100, y = -100, rx = x, ry = y, raf = 0
    const move = e => {
      x = e.clientX; y = e.clientY
      ring.classList.add('is-on')
      ring.classList.toggle('is-over', !!e.target.closest?.('a, button, [role=tab], label.role, .chip, summary'))
      ring.classList.toggle('is-text', !!e.target.closest?.('input, textarea'))
    }
    const down = () => ring.classList.add('is-down')
    const up = () => ring.classList.remove('is-down')
    const out = e => { if (!e.relatedTarget) ring.classList.remove('is-on') }
    const tick = () => { rx += (x - rx) * 0.22; ry += (y - ry) * 0.22; ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`; raf = requestAnimationFrame(tick) }
    addEventListener('pointermove', move, { passive: true })
    addEventListener('pointerdown', down); addEventListener('pointerup', up)
    document.addEventListener('mouseout', out)
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf); ring.remove()
      removeEventListener('pointermove', move); removeEventListener('pointerdown', down); removeEventListener('pointerup', up)
      document.removeEventListener('mouseout', out)
    }
  }, [])
  return null
}

/* ── Latin text whose letters rise in, then wave when hovered or tapped ── */
export function WaveText({ text, className = '', delay = 0 }) {
  const ref = useRef(null)
  const replay = () => { const el = ref.current; if (!el || reduced()) return; el.classList.remove('is-waving'); void el.offsetWidth; el.classList.add('is-waving') }
  return (
    <span ref={ref} className={'wave ' + className} aria-label={text} onPointerEnter={replay} onClick={replay}>
      {[...text].map((c, i) => (
        <span key={i} aria-hidden="true" className="wave__c" style={{ '--i': i, '--d': `${delay + i * 28}ms` }}>{c === ' ' ? ' ' : c}</span>
      ))}
    </span>
  )
}
