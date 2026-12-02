// สายรหัส across the years: a navy hero with the name search and the lineage chain, then a family tree per สาย
import { useEffect, useRef, useState } from 'react'
import * as api from './api.js'
import { LineArt } from './lines.jsx'
import { BeachScene } from './beach.jsx'
import './history.css'

const norm = s => (s || '').normalize('NFC').trim().toLowerCase()
// imported names carry a student number ("น๊อต 13"): search ignores it, the result keeps it
const base = s => norm(s).replace(/\s*\d+$/, '')
const everyName = hist => [...new Set(hist.flatMap(y => (y.pairs || []).flatMap(p => [p.senior, ...(p.juniors || [])])).filter(Boolean))]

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

// family trees: each line (สาย) starts with a senior who was nobody's junior in an earlier year;
// their juniors hang below, and each junior's own juniors from a later year below them
export function forest(hist) {
  const years = [...hist].sort((a, b) => a.year - b.year)
  const wasJunior = (name, before) => years.some(y => y.year < before && (y.pairs || []).some(p => (p.juniors || []).some(j => norm(j) === name)))
  const child = (name, joined, depth) => {
    const n = norm(name)
    for (const y of years) {
      if (y.year <= joined || depth > 8) continue
      const p = (y.pairs || []).find(p => norm(p.senior) === n)
      if (p) return { name, joined, pairs: [{ year: y.year, pair: p }], kids: (p.juniors || []).map(j => child(j, y.year, depth + 1)) }
    }
    return { name, joined, pairs: [], kids: [] }
  }
  const roots = []
  for (const y of years) for (const p of y.pairs || []) {
    if (wasJunior(norm(p.senior), y.year)) continue
    roots.push({ name: p.senior, root: y.year, pairs: [{ year: y.year, pair: p }], kids: (p.juniors || []).map(j => child(j, y.year, 1)) })
  }
  return roots.sort((a, b) => b.root - a.root || a.name.localeCompare(b.name, 'th'))
}
const walk = (n, f) => { f(n); n.kids.forEach(k => walk(k, f)) }
const size = n => { let c = 0; walk(n, () => c++); return c }
const depthOf = n => 1 + Math.max(0, ...n.kids.map(depthOf))

function Node({ n, hit, onPick }) {
  return (
    <li>
      <button type="button" className={'ft__node' + (n.root ? ' ft__node--root' : '') + (hit(n.name) ? ' is-me' : '')} onClick={() => onPick(n.name)}>
        <strong>{n.name}</strong><span>{n.root ? `ต้นสาย ปี ${n.root}` : `น้องปี ${n.joined}`}</span>
      </button>
      {n.kids.length > 0 && <ul>{n.kids.map((k, i) => <Node key={i} n={k} hit={hit} onPick={onPick} />)}</ul>}
    </li>
  )
}

function Family({ f, hit, onPick, i, seen }) {
  const pairs = []
  walk(f, n => pairs.push(...n.pairs))
  const withNotes = pairs.filter(p => Object.keys(p.pair.notes || {}).length).sort((a, b) => a.year - b.year)
  let any = false
  walk(f, n => { if (hit(n.name)) any = true })
  return (
    <li className={'ft' + (any ? ' is-hit' : '') + (seen.has(f.root + f.name) ? ' is-in' : '')} data-key={f.root + f.name} style={{ '--i': i }}>
      <h2 className="ft__head"><span className="ft__name">สาย{f.name}</span><span className="ft__n">{depthOf(f)} รุ่น · {size(f)} คน</span></h2>
      <div className="ft__scroll"><ul className="ft__tree"><Node n={f} hit={hit} onPick={onPick} /></ul></div>
      {withNotes.length > 0 && (
        <ul className="ft__notes">
          {withNotes.map(({ year, pair }) => (
            <li key={year + pair.senior} className="tl__pair"><span className="ft__notes-t">ปี {year} · {pair.senior}</span><Notes pair={pair} /></li>
          ))}
        </ul>
      )}
    </li>
  )
}

// each family fades in once as it scrolls into view
function useReveal() {
  const ref = useRef(null)
  const [seen, setSeen] = useState(() => new Set())
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(es => {
      const keys = es.filter(e => e.isIntersecting).map(e => { io.unobserve(e.target); return e.target.dataset.key })
      if (keys.length) setSeen(s => new Set([...s, ...keys]))
    }, { rootMargin: '0px 0px -8% 0px' })
    el.querySelectorAll('.ft:not(.is-in)').forEach(y => io.observe(y))
    return () => io.disconnect()
  })
  return [ref, seen]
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
  const [tl, seen] = useReveal()
  const query = q.trim()
  // F1: part of a name finds it; an exact (or number-less) match opens its line, several matches become choices
  const names = everyName(hist)
  const qn = norm(query), qb = base(query)
  const matches = query ? names.filter(n => norm(n).includes(qn) || (qb && base(n).includes(qb))) : []
  const sameBase = matches.filter(n => base(n) === qb)
  const exact = matches.find(n => norm(n) === qn) || (sameBase.length === 1 ? sameBase[0] : null)
  const hit = n => !!query && (exact ? norm(n) === norm(exact) : matches.some(m => norm(m) === norm(n)))
  const pick = n => { setQ(n); requestAnimationFrame(() => document.getElementById('h-q')?.scrollIntoView({ block: 'start', behavior: 'smooth' })) }
  const trees = forest(hist)
  const shownTrees = query ? trees.filter(f => { let h = false; walk(f, n => { if (hit(n.name)) h = true }); return h }) : trees

  return (
    <>
      <section className="hist-hero ground-inverse">
        <LineArt variant="band" />
        <BeachScene variant="band" />
        <div className="wrap">
          <h1>สายรหัสทุกรุ่น</h1>
          {canSee && hist.length > 0 && <p className="hist-hero__facts">{hist.length} ปี · {trees.length} สาย</p>}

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
              {query && (exact ? <Lineage name={exact} hist={hist} onPick={pick} />
                : matches.length ? (
                  <div className="hist-picks" role="status">
                    <p>ชื่อที่ตรงกัน {matches.length} ชื่อ เลือกเพื่อดูสายรหัส</p>
                    <ul>{matches.slice(0, 12).map(n => <li key={n}><button type="button" className="lin__node" onClick={() => pick(n)}><strong>{n}</strong></button></li>)}</ul>
                    {matches.length > 12 && <p className="hist-picks__more">และอีก {matches.length - 12} ชื่อ พิมพ์เพิ่มให้แคบลง</p>}
                  </div>
                ) : <p className="lin__none" role="status">ไม่พบ "{query}" ในประวัติ ลองพิมพ์แค่บางส่วนของชื่อ</p>)}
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
              <>
                {query && shownTrees.length === 0 && <p className="muted hist-empty">ไม่มีสายที่มีชื่อนี้</p>}
                <ol className="ft-list" ref={tl}>
                  {shownTrees.map((f, i) => <Family key={f.root + f.name} f={f} hit={hit} onPick={pick} i={i} seen={seen} />)}
                </ol>
              </>
            )}
          </div>
        </section>
      )}
    </>
  )
}
