// Test stand-in for firebase/firestore: an in-memory database (kept across reloads in localStorage)
// that enforces a JavaScript copy of firestore.rules on every read and write. If the app ever
// reads or writes something the rules would refuse, it fails here with permission-denied and a
// console.error, so the browser tests catch it.
import { currentUid, currentEmail } from './auth.js'

const K = '__fakefb_db'
let S = (() => { try { return JSON.parse(localStorage.getItem(K)) || { 'admins/admin@test.example': {} } } catch { return { 'admins/admin@test.example': {} } } })()   // first admin, like the Console step
const persist = () => localStorage.setItem(K, JSON.stringify(S))
persist()

const clone = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)))
const denied = (op, path) => {
  console.error(`[fakefb] permission-denied: ${op} ${path} as ${currentUid() || 'anonymous'}`)
  return Object.assign(new Error('Missing or insufficient permissions.'), { code: 'permission-denied' })
}

/* ── the rules, mirrored ── */
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const SUP = 'tampapaya2@gmail.com'
const isAdmin = uid => !!uid && !!currentEmail() && (currentEmail() === SUP || !!S[`admins/${currentEmail()}`])
const isSeniorOf = (uid, j) => !!uid && (S[`matches/${uid}`]?.juniors || []).includes(j)
const changedKeys = (b = {}, a = {}) => [...new Set([...Object.keys(b), ...Object.keys(a)])].filter(k => !same(b[k], a[k]))
const onlyChanged = (b, a, keys) => changedKeys(b, a).every(k => keys.includes(k))

function canRead(path, op) {
  const uid = currentUid()
  const [col, id] = path.split('/')
  if (op === 'list') return col === 'history' ? !!uid : ['users', 'matches', 'reveals', 'admins'].includes(col) && isAdmin(uid)
  switch (col) {
    case 'state': return id === 'main'
    case 'users': return (!!uid && (uid === id || isSeniorOf(uid, id))) || isAdmin(uid)
    case 'names': return true
    case 'directory': return id === 'seniors' && !!uid
    case 'matches': return (!!uid && uid === id) || isAdmin(uid)
    case 'reveals': return (!!uid && (uid === id || isSeniorOf(uid, id))) || isAdmin(uid)
    case 'admins': return (!!uid && currentEmail() === id) || isAdmin(uid)
    case 'history': return !!uid
    default: return false
  }
}

function canWrite({ path, before, after }, POST) {
  const uid = currentUid()
  const admin = isAdmin(uid)
  const [col, id] = path.split('/')
  const op = before === undefined ? 'create' : after === undefined ? 'delete' : 'update'
  const registering = !!uid && S[`users/${uid}`] === undefined && POST[`users/${uid}`] !== undefined
  const prof = POST[`users/${uid}`]
  const st = S['state/main'] || {}

  switch (col) {
    case 'state':
      if (id !== 'main') return false
      if (op !== 'update') return admin
      if (admin) return true
      if (!registering || !onlyChanged(before, after, ['counts'])) return false
      return (prof.role === 'senior' && after.counts.seniors === before.counts.seniors + 1 && after.counts.juniors === before.counts.juniors)
          || (prof.role === 'junior' && after.counts.juniors === before.counts.juniors + 1 && after.counts.seniors === before.counts.seniors)
    case 'users':
      if (op === 'delete') return admin
      if (op === 'create') {
        const d = after
        return !!uid && uid === id
          && Object.keys(d).every(k => ['name', 'nameKey', 'role', 'message', 'song', 'createdAt'].includes(k))
          && ['senior', 'junior'].includes(d.role)
          && typeof d.name === 'string' && d.name.length > 0 && d.name.length <= 30
          && typeof d.message === 'string' && d.message.length <= 280
          && typeof d.nameKey === 'string' && d.nameKey.length === 40
          && POST[`names/${d.nameKey}`]?.uid === id
          && st.locked === false && st.matched === false
      }
      // mirror of the users update rule: message and song only, before the draw; a song is null or {url, title} with an https url
      const songOk = !('song' in after) || after.song == null || (typeof after.song === 'object' && Object.keys(after.song).every(k => ['url', 'title'].includes(k))
        && typeof after.song.url === 'string' && after.song.url.length <= 300 && /^https:\/\/.*$/s.test(after.song.url)
        && typeof after.song.title === 'string' && after.song.title.length <= 100)
      return (!!uid && uid === id && onlyChanged(before, after, ['message', 'song']) && typeof after.message === 'string' && after.message.length <= 280 && songOk && st.matched === false) || admin
    case 'names':
      if (op !== 'create') return admin
      return !!uid && Object.keys(after).every(k => k === 'uid') && after.uid === uid && POST[`users/${uid}`]?.nameKey === id
    case 'directory':
      if (id !== 'seniors') return false
      if (admin) return true
      if (op === 'delete' || !registering || prof.role !== 'senior') return false
      if (op === 'create') return same(after.names, [prof.name])
      return onlyChanged(before, after, ['names']) && same(after.names, [...before.names, prof.name])
    case 'matches':
      return admin
    case 'history':
      return admin
    case 'admins':
      if (op === 'create') return admin && id === id.toLowerCase() && id.length <= 100 && /^[^@ ]+@[^@ ]+[.][^@ ]+$/.test(id) && Object.keys(after).every(k => ['addedBy', 'addedAt'].includes(k))
      if (op === 'delete') return admin && id !== currentEmail() && id !== SUP
      return false
    case 'reveals':
      if (op !== 'update') return admin
      if (admin) return true
      if (isSeniorOf(uid, id) && onlyChanged(before, after, ['hints']) && Array.isArray(after.hints) && after.hints.length <= 30) return true
      return !!uid && uid === id && onlyChanged(before, after, ['guesses'])
        && Array.isArray(after.guesses) && after.guesses.length <= 3
        && after.guesses.length >= (before.guesses || []).length
        && (before.guesses || []).every(g => after.guesses.includes(g))
        && after.guesses.every(g => (S['directory/seniors']?.names || []).includes(g))
        && st.revealed === false
    default:
      return false
  }
}

/* ── API surface used by the app ── */
export const getFirestore = () => ({})
export const connectFirestoreEmulator = () => {}
export const doc = (db, ...segs) => { const path = segs.join('/'); return { type: 'doc', path, id: segs.at(-1) } }
export const collection = (db, name) => ({ type: 'coll', path: name })
export const serverTimestamp = () => ({ __op: 'ts' })
export const deleteField = () => ({ __op: 'delete' })

const docSnap = (path, data) => ({ id: path.split('/').at(-1), exists: () => data !== undefined, data: () => clone(data) })
const resolve = (base, patch) => {
  const out = { ...(base || {}) }
  for (const [k, v] of Object.entries(patch)) {
    if (v && v.__op === 'delete') delete out[k]
    else if (v && v.__op === 'ts') out[k] = Date.now()
    else out[k] = clone(v)
  }
  return out
}

function commit(writes) {
  const POST = { ...S }
  const changes = []
  for (const w of writes) {
    const before = POST[w.path]
    let after
    if (w.op === 'set') after = resolve({}, w.data)
    else if (w.op === 'update') {
      if (before === undefined) throw Object.assign(new Error(`No document to update: ${w.path}`), { code: 'not-found' })
      after = resolve(before, w.data)
    } else after = undefined
    if (after === undefined) delete POST[w.path]; else POST[w.path] = after
    changes.push({ path: w.path, before: S[w.path], after })
  }
  for (const ch of changes) {
    const after = POST[ch.path]
    if (!canWrite({ path: ch.path, before: ch.before, after }, POST)) throw denied('write', ch.path)
  }
  S = POST
  persist()
  notify()
}

export async function getDoc(ref) {
  if (!canRead(ref.path, 'get')) throw denied('get', ref.path)
  return docSnap(ref.path, S[ref.path])
}
export const setDoc = async (ref, data) => commit([{ op: 'set', path: ref.path, data }])
export const updateDoc = async (ref, data) => commit([{ op: 'update', path: ref.path, data }])

export function writeBatch() {
  const w = []
  return {
    set(ref, data) { w.push({ op: 'set', path: ref.path, data }) },
    update(ref, data) { w.push({ op: 'update', path: ref.path, data }) },
    delete(ref) { w.push({ op: 'delete', path: ref.path }) },
    async commit() { commit(w) },
  }
}

export async function runTransaction(db, fn) {
  const w = []
  const tx = {
    async get(ref) { if (!canRead(ref.path, 'get')) throw denied('get', ref.path); return docSnap(ref.path, S[ref.path]) },
    set(ref, data) { w.push({ op: 'set', path: ref.path, data }) },
    update(ref, data) { w.push({ op: 'update', path: ref.path, data }) },
    delete(ref) { w.push({ op: 'delete', path: ref.path }) },
  }
  const out = await fn(tx)
  commit(w)
  return out
}

/* live listeners: re-checked against the rules on every delivery, like the real thing */
const live = new Set()
function deliver(l) {
  const op = l.ref.type === 'coll' ? 'list' : 'get'
  if (!canRead(l.ref.path, op)) { live.delete(l); l.err?.(denied(op, l.ref.path)); return }
  if (l.ref.type === 'doc') {
    const k = JSON.stringify(S[l.ref.path] ?? null)
    if (k === l.last) return
    l.last = k
    l.next(docSnap(l.ref.path, S[l.ref.path]))
  } else {
    const prefix = l.ref.path + '/'
    const docs = Object.keys(S).filter(p => p.startsWith(prefix) && !p.slice(prefix.length).includes('/')).sort().map(p => docSnap(p, S[p]))
    const k = JSON.stringify(docs.map(d => [d.id, d.data()]))
    if (k === l.last) return
    l.last = k
    l.next({ docs })
  }
}
let pending = false
function notify() {
  if (pending) return
  pending = true
  setTimeout(() => { pending = false; [...live].forEach(deliver) }, 0)
}
export function onSnapshot(ref, next, err) {
  const l = { ref, next, err, last: undefined }
  live.add(l)
  setTimeout(() => live.has(l) && deliver(l), 0)
  return () => live.delete(l)
}

// test harness only: lets a test peek at the database the way an attacker with the console could NOT
if (typeof window !== 'undefined') window.__fakeDb = {
  dump: () => clone(S),
  quiet: fn => { const e = console.error; console.error = () => {}; try { return fn() } finally { console.error = e } },
  tryDelete: path => { if (S[path] === undefined) { S[path] = {}; persist() } try { commit([{ op: 'delete', path }]); return 'ok' } catch (e) { return e.code === 'permission-denied' ? 'denied' : e.message } },
  watching: path => [...live].some(l => l.ref.path === path),
  reset: () => { S = { 'admins/admin@test.example': {} }; persist() },
  // what the signed-in person could read if they typed it in the console (goes through the rules)
  tryGet: path => (canRead(path, 'get') ? clone(S[path] ?? null) : 'denied'),
  tryList: col => (canRead(col + '/x', 'list') ? Object.keys(S).filter(p => p.startsWith(col + '/')).length : 'denied'),
}
