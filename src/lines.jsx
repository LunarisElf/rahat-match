// thin white lines on the navy areas: they flow on their own, lean toward the pointer, and a spark runs along the main one
import { useEffect, useRef, useState } from 'react'
import './lines.css'

const W = 1440, H = 900

// each line is a wave: y = start + slope·(x − from) + two slow sines; nearer lines (depth) drift more with the pointer
const SETS = {
  hero: [
    { from: -40, to: 1480, start: 770, slope: -0.06, amp: 50, len: 980, speed: 0.32, phase: 0, depth: 3, strong: true },
    { from: -40, to: 1480, start: 842, slope: -0.045, amp: 36, len: 1180, speed: 0.24, phase: 1.7, depth: 2 },
    { from: 720, to: 1480, start: -40, slope: 0.44, amp: 22, len: 700, speed: 0.2, phase: 0.6, depth: 1 },
  ],
  band: [
    { from: -40, to: 1480, start: 260, slope: -0.02, amp: 70, len: 1040, speed: 0.3, phase: 0.4, depth: 3, strong: true },
    { from: -40, to: 1480, start: 650, slope: -0.012, amp: 48, len: 1240, speed: 0.22, phase: 2.2, depth: 2 },
  ],
  admin: [
    { from: 760, to: 1480, start: -40, slope: 0.55, amp: 26, len: 760, speed: 0.26, phase: 0, depth: 2, strong: true },
    { from: 980, to: 1480, start: -40, slope: 0.5, amp: 18, len: 620, speed: 0.2, phase: 1.3, depth: 1 },
  ],
}

// sample the wave, bend it toward the pointer, then smooth it through the points (Catmull-Rom → cubic)
function pathFor(l, t, p) {
  const pts = []
  const n = Math.max(6, Math.round((l.to - l.from) / 110))
  for (let i = 0; i <= n; i++) {
    const x = l.from + ((l.to - l.from) * i) / n
    let y = l.start + l.slope * (x - l.from)
      + l.amp * Math.sin((2 * Math.PI * x) / l.len + t * l.speed + l.phase)
      + l.amp * 0.35 * Math.sin((2 * Math.PI * x) / (l.len * 1.7) - t * l.speed * 0.6)
    if (p.k > 0.001) {
      const fall = Math.exp(-((x - p.x) ** 2) / (2 * 220 ** 2))
      y += (p.y - y) * 0.22 * fall * p.k
    }
    pts.push([x, y])
  }
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i - 1] || pts[i], b = pts[i], c = pts[i + 1], e = pts[i + 2] || c
    d += `C${(b[0] + (c[0] - a[0]) / 6).toFixed(1)} ${(b[1] + (c[1] - a[1]) / 6).toFixed(1)} ${(c[0] - (e[0] - b[0]) / 6).toFixed(1)} ${(c[1] - (e[1] - b[1]) / 6).toFixed(1)} ${c[0].toFixed(1)} ${c[1].toFixed(1)}`
  }
  return d
}

export function LineArt({ variant = 'hero' }) {
  const ref = useRef(null)
  const lines = SETS[variant]
  // the hero draws on load; the others wait until they scroll into view
  const [waiting, setWaiting] = useState(variant !== 'hero')

  useEffect(() => {
    if (!waiting || !ref.current) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setWaiting(false); io.disconnect() } }, { threshold: 0.3 })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [waiting])

  useEffect(() => {
    const svg = ref.current
    const host = svg?.closest('section')
    if (!svg || !host) return
    const paths = [...svg.querySelectorAll('[data-line]')]
    const p = { x: 0, y: 0, k: 0, on: false }            // pointer in svg units, and how strongly it pulls
    let tx = 0, ty = 0, dx = 0, dy = 0, raf = 0, visible = true
    const t0 = performance.now()

    const render = t => paths.forEach(el => { el.setAttribute('d', pathFor(lines[+el.dataset.line], t, p)) })
    render(0)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const move = e => {
      const b = host.getBoundingClientRect()
      tx = (e.clientX - b.left) / b.width - 0.5; ty = (e.clientY - b.top) / b.height - 0.5
      const m = svg.getScreenCTM()
      if (m) { const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); p.x = q.x; p.y = q.y; p.on = true }
    }
    const leave = () => { tx = 0; ty = 0; p.on = false }
    const frame = now => {
      raf = requestAnimationFrame(frame)
      if (!visible || document.hidden) return
      dx += (tx - dx) * 0.06; dy += (ty - dy) * 0.06
      p.k += ((p.on ? 1 : 0) - p.k) * 0.05
      svg.style.setProperty('--px', dx.toFixed(4)); svg.style.setProperty('--py', dy.toFixed(4))
      render((now - t0) / 1000)
    }
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting }); io.observe(host)
    host.addEventListener('pointermove', move, { passive: true })
    host.addEventListener('pointerleave', leave)
    raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); io.disconnect(); host.removeEventListener('pointermove', move); host.removeEventListener('pointerleave', leave) }
  }, [lines])

  return (
    <svg ref={ref} className={`lines lines--${variant}${waiting ? ' is-waiting' : ''}`} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <g className="lines__ink">
        {lines.map((l, i) => (
          <path key={i} data-line={i} className={'draw' + (l.strong ? ' strong' : '')} pathLength="1" style={{ '--d': `${i * 180}ms`, '--depth': l.depth }} />
        ))}
        {/* a short bright spark that keeps running along the main line */}
        {lines.map((l, i) => l.strong && (
          <path key={`s${i}`} data-line={i} className="spark" pathLength="1" style={{ '--depth': l.depth }} />
        ))}
      </g>
    </svg>
  )
}
