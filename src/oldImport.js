// Turns the old site's data into history pairs (names only, never PIN hashes).
// Accepts what public/export-old.html produces ({ pairs: [{ senior, juniors }] }),
// or the raw old document itself ({ users, matches }), pasted as JSON text.
const fail = msg => { const e = new Error(msg); e.ui = true; throw e }
const clean = v => (typeof v === 'string' ? v.normalize('NFC').trim() : '')

export function convertOld(d) {
  const byId = Object.fromEntries((d.users || []).map(u => [u.id, u]))
  const pairs = []
  for (const u of d.users || []) {
    if (u.role !== 'senior') continue
    const v = (d.matches || {})[u.id]
    const ids = v == null ? [] : Array.isArray(v) ? v : [v]
    const juniors = ids.map(id => byId[id]?.name).filter(Boolean)
    if (juniors.length) pairs.push({ senior: u.name, juniors })
  }
  return pairs
}

// returns { year?, pairs } with every name checked; throws a Thai message the admin can read
export function parseOld(text) {
  let d
  try { d = JSON.parse(text) } catch { fail('อ่านข้อมูลไม่ได้ ต้องเป็น JSON ที่คัดลอกมาครบทั้งก้อน') }
  const raw = Array.isArray(d?.pairs) ? d.pairs : Array.isArray(d?.users) ? convertOld(d) : null
  if (!raw) fail('ไม่พบคู่ในข้อมูลนี้ ใช้ข้อมูลจากหน้าส่งออก หรือเอกสารเก่าทั้งก้อน')
  if (!raw.length) fail('ไม่มีคู่ในข้อมูลนี้')
  if (raw.length > 500) fail('มากเกิน 500 สาย')
  const pairs = raw.map((p, i) => {
    const senior = clean(p?.senior)
    const juniors = (Array.isArray(p?.juniors) ? p.juniors : []).map(clean).filter(Boolean)
    if (!senior || senior.length > 30) fail(`สายที่ ${i + 1}: ชื่อพี่ว่างหรือยาวเกิน 30 ตัวอักษร`)
    if (!juniors.length || juniors.length > 10 || juniors.some(j => j.length > 30)) fail(`สายของ ${senior}: ชื่อน้องไม่ถูกต้อง`)
    return { senior, juniors }
  })
  const year = Number.isInteger(d.year) ? d.year : undefined
  return { year, pairs }
}

export const checkYear = y => { if (!Number.isInteger(y) || y < 2500 || y > 2700) fail('ปีต้องเป็นปี พ.ศ. เช่น 2569') }
