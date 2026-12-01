// สายรหัส across the years: a navy hero with the name search and the lineage chain, then a timeline of every saved year
import { useEffect, useRef, useState } from 'react'
import * as api from './api.js'
import { LineArt } from './lines.jsx'
import './history.css'

const norm = s => (s || '').normalize('NFC').trim().toLowerCase()

// up: this person's senior, that senior's senior, ... (each in an earlier year)
// down: their juniors in later years, and theirs, ...
export function lineage(hist, name) {
  const years = [...hist].sort((a, b) => a.year - b.year)
  const me = norm(name)
  const up = []
  let cur = me, before = Infinity
  for (let k = 0; k < 10; k++) {
    let hit = null
    for (const y of [...years].reverse()) {
      if (y.year >= before) continue
      const p = (y.pairs || []).find(p => (p.juniors || []).some(j => norm(j) === cur))
      if (p) { hit = { year: y.year, name: p.senior }; break }
    }
    if (!hit) break
    up.unshift(hit); cur = norm(hit.name); before = hit.year
  }
  const down = (who, after, depth) => {
    if (depth > 5) return []
    for (const y of years) {
      if (y.year <= after) continue
      const p = (y.pairs || []).find(p => norm(p.senior) === who)
      if (p) return (p.juniors || []).map(j => ({ year: y.year, name: j, kids: down(norm(j), y.year, depth + 1) }))
    }
    return []
  }
  const joined = up.at(-1)?.year ?? -Infinity
  const known = up.length > 0 || years.some(y => (y.pairs || []).some(p => norm(p.senior) === me))
  return { up, down: down(me, joined, 0), known }
}

function Branch({ items, onPick }) {
  if (!items.length) return null
  return (
    <ul className="lin__kids">
      {items.map((k, i) => (
        <li key={i}>
          <button type="button" className="lin__node" onClick={() => onPick(k.name)}>
            <strong>{k.name}</strong><span>น้องปี {k.year}</span>
          </button>
          <Branch items={k.kids} onPick={onPick} />
        </li>
      ))}
    </ul>
  )
}

function Lineage({ name, hist, onPick }) {
  const { up, down, known } = lineage(hist, name)
  if (!known) return <p className="lin__none" role="status">ไม่พบ "{name}" ในประวัติ ลองสะกดแบบอื่น</p>
  return (
    <div className="lin" role="status" key={norm(name)}>
      <ol className="lin__up">
        {up.map((u, i) => (
          <li key={i} style={{ '--i': i }}>
            <button type="button" className="lin__node" onClick={() => onPick(u.name)}><strong>{u.name}</strong><span>พี่ปี {u.year}</span></button>
          </li>
        ))}
        <li className="lin__me" style={{ '--i': up.length }}>
          <span className="lin__node"><strong>{name}</strong><span>{up.length ? `น้องปี ${up.at(-1).year}` : 'ต้นสาย'}</span></span>
        </li>
      </ol>
      {down.length > 0 ? <Branch items={down} onPick={onPick} /> : <p className="lin__end">ยังไม่มีน้องรหัสในประวัติ</p>}
    </div>
  )
}

// the timeline's line fills as it scrolls past; each year fades in once
function useTimeline() {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const calc = () => {
      const r = el.getBoundingClientRect()
      el.style.setProperty('--fill', Math.min(1, Math.max(0, (innerHeight * 0.7 - r.top) / r.height)).toFixed(3))
    }
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target) } }), { rootMargin: '0px 0px -12% 0px' })
    el.querySelectorAll('.tl__year').forEach(y => io.observe(y))
    calc()
    addEventListener('scroll', calc, { passive: true })
    return () => { removeEventListener('scroll', calc); io.disconnect() }
  })
  return ref
}

// the messages and songs people left for their pair that year
function Notes({ pair }) {
  const [open, setOpen] = useState(false)
  const rows = Object.entries(pair.notes || {})
  if (!rows.length) return null
  return (
    <>
      <button type="button" className="tl__more link" aria-expanded={open} onClick={() => setOpen(o => !o)}>{open ? 'ซ่อนข้อความ' : 'ข้อความและเพลง'}</button>
      {open && (
        <dl className="tl__notes">
          {rows.map(([name, n]) => (
            <div key={name}>
              <dt>{name}{name === pair.senior ? ' (พี่)' : ''}</dt>
              <dd>
                {n.message && <p>{n.message}</p>}
                {n.song?.url && <a className="link" href={n.song.url} target="_blank" rel="noopener noreferrer">{n.song.title || 'เพลงที่ฝากไว้'}</a>}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </>
  )
}

export default function History({ go, me }) {
  const [, force] = useState(0)
  useEffect(() => api.subscribe(() => force(n => n + 1)), [])
  useEffect(() => { api.watchHistory() })   // no-op once watching; retries after sign-in
  const [q, setQ] = useState('')
  const hist = api.getHistory()
  const canSee = api.IS_DEMO || me || api.isAdmin()
  const tl = useTimeline()
  const query = q.trim()
  const hit = n => query && norm(n) === norm(query)
  const pick = n => { setQ(n); requestAnimationFrame(() => document.getElementById('h-q')?.scrollIntoView({ block: 'start', behavior: 'smooth' })) }
  const total = hist.reduce((n, y) => n + y.pairs.length, 0)

  return (
    <>
      <section className="hist-hero ground-inverse">
        <LineArt variant="band" />
        <div className="wrap">
          <p className="hist-hero__label">ประวัติ</p>
          <h1>สายรหัสทุกรุ่น</h1>
          {canSee && hist.length > 0 && <p className="hist-hero__facts">{hist.length} ปี · {total} สาย</p>}

          {!canSee ? (
            <div className="hist-gate">
              <p>ประวัติเปิดให้ดูเฉพาะคนที่ลงทะเบียนแล้ว</p>
              <button className="btn btn--primary" onClick={() => go('home')}>ไปเข้าสู่ระบบ</button>
            </div>
          ) : hist.length > 0 && (
            <>
              <div className="hist-search">
                <label htmlFor="h-q">ค้นชื่อเพื่อดูสายรหัส</label>
                <input id="h-q" type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="เช่น ฟอร์ด" autoComplete="off" />
              </div>
              {query && <Lineage name={query} hist={hist} onPick={pick} />}
            </>
          )}
        </div>
      </section>

      {canSee && (
        <section className="hist-list">
          <div className="wrap">
            {hist.length === 0 ? (
              <p className="muted hist-empty">ยังไม่มีประวัติ แอดมินบันทึกได้หลังวันเฉลยของแต่ละปี</p>
            ) : (
              <ol className="tl" ref={tl}>
                {hist.map(y => (
                  <li key={y.year} className="tl__year">
                    <h2 className="tl__head"><span className="tl__y">{y.year}</span><span className="tl__n">{y.pairs.length} สาย</span></h2>
                    <ul className="tl__pairs">
                      {y.pairs.map((p, i) => (
                        <li key={i} className={'tl__pair' + ([p.senior, ...p.juniors].some(hit) ? ' is-hit' : '')} style={{ '--i': i }}>
                          <button type="button" className={'tl__name tl__name--s' + (hit(p.senior) ? ' is-me' : '')} onClick={() => pick(p.senior)}>{p.senior}</button>
                          <span className="tl__arrow" aria-label="เป็นพี่ของ"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 9h12m-4.5-4.5L15 9l-4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
                          <span className="tl__jr">
                            {p.juniors.map(j => <button key={j} type="button" className={'tl__name' + (hit(j) ? ' is-me' : '')} onClick={() => pick(j)}>{j}</button>)}
                          </span>
                          <Notes pair={p} />
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </section>
      )}
    </>
  )
}
