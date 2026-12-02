/*
  Firebase backend (free Spark plan, no Cloud Functions). Same exports as api.mock.js.

  Reads are live snapshots kept in a local cache; the screens read the cache synchronously and
  re-render through subscribe(). Every write is checked by firestore.rules, which decide what
  each person may see:
    junior → users/{self}, reveals/{self} (no senior name until reveal day), directory, state
    senior → users/{self}, matches/{self}, and users + reveals of their own juniors
    admin  → everything (Gmail addresses listed as admins/{email}, created by hand in the Firebase Console)
*/
import { auth, db } from './firebase.js'
import { parseOld, checkYear } from './oldImport.js'
import { SUPERVISOR } from './supervisor.js'
import { onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, signOut as fbSignOut } from 'firebase/auth'
import { doc, collection, getDoc, setDoc, updateDoc, onSnapshot, runTransaction, writeBatch, deleteField, serverTimestamp } from 'firebase/firestore'

const fail = msg => { const e = new Error(msg); e.ui = true; throw e; }
const ms = v => (typeof v === 'number' ? v : v?.toMillis?.() ?? null)
export const MAX_HINTS = 30

/* ── change notification ── */
const listeners = new Set()
const emit = () => listeners.forEach(f => f())
export const subscribe = f => { listeners.add(f); return () => listeners.delete(f) }

/* ── sign-in is Google; the nickname is only for display and the unique-name check ── */
const SCHOOL = (import.meta.env.VITE_SCHOOL_DOMAIN || '').trim().toLowerCase()   // e.g. wk.ac.th: only school accounts
const norm = n => n.normalize('NFC').trim().toLowerCase()
async function nameKey(name) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(norm(name)))
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 40)
}

/* ── public state ── */
let state = { locked: false, matched: false, matchedAt: null, revealed: false, year: 2569, archived: false, counts: { seniors: 0, juniors: 0 } }
let stateLoaded = false
const stateReady = new Promise(r => { const iv = setInterval(() => { if (stateLoaded) { clearInterval(iv); r() } }, 50) })
onSnapshot(doc(db, 'state', 'main'), s => { if (s.exists()) state = { ...state, ...s.data() }; stateLoaded = true; emit() }, e => { stateLoaded = true; console.warn('state', e.code) })

export const getStatus = () => ({
  total: (state.counts?.seniors || 0) + (state.counts?.juniors || 0),
  seniors: state.counts?.seniors || 0,
  juniors: state.counts?.juniors || 0,
  matched: !!state.matched, matchedAt: ms(state.matchedAt), locked: !!state.locked, revealed: !!state.revealed,
  year: state.year || 2569, archived: !!state.archived, revealAt: state.revealAt || null,
})

/* ── signed-in cache ── */
let user = null, admin = false, authKnown = false
let juniorWatch = false, seniorWatch = false, histWatch = false
let meDoc, meLoaded = false
let myReveal = null, revealLoaded = false            // junior
let myJuniors = [], matchLoaded = false               // senior: junior uids
const jUsers = {}, jReveals = {}                      // senior: per junior
let seniorList = []
let history = []
let aAdmins = []
let aUsers = [], aMatches = [], aReveals = []         // admin
let subs = [], jSubs = {}

const reset = () => {
  subs.forEach(u => u()); subs = []
  Object.values(jSubs).forEach(u => u()); jSubs = {}
  admin = false; meDoc = undefined; meLoaded = false; juniorWatch = false; seniorWatch = false; histWatch = false
  aAdmins = []
  myReveal = null; revealLoaded = false; myJuniors = []; matchLoaded = false
  for (const k in jUsers) delete jUsers[k]
  for (const k in jReveals) delete jReveals[k]
  seniorList = []; history = []; aUsers = []; aMatches = []; aReveals = []
}
const watch = (ref, next) => subs.push(onSnapshot(ref, next, e => console.warn(ref.path ?? 'query', e.code)))

function watchJuniors(ids) {
  for (const id of Object.keys(jSubs)) if (!ids.includes(id)) { jSubs[id](); delete jSubs[id]; delete jUsers[id]; delete jReveals[id] }
  for (const id of ids) {
    if (jSubs[id]) continue
    const u1 = onSnapshot(doc(db, 'users', id), s => { jUsers[id] = s.exists() ? s.data() : null; emit() }, () => {})
    const u2 = onSnapshot(doc(db, 'reveals', id), s => { jReveals[id] = s.exists() ? s.data() : null; emit() }, () => {})
    jSubs[id] = () => { u1(); u2() }
  }
}

function watchAdmin() {
  subs.push(onSnapshot(collection(db, 'users'), q => { aUsers = q.docs.map(d => ({ id: d.id, ...d.data() })); emit() }, e => console.warn('admin users', e.code)))
  subs.push(onSnapshot(collection(db, 'matches'), q => { aMatches = q.docs.map(d => ({ id: d.id, ...d.data() })); emit() }, e => console.warn('admin matches', e.code)))
  subs.push(onSnapshot(collection(db, 'admins'), q => { aAdmins = q.docs.map(d => ({ id: d.id, ...d.data() })); emit() }, e => console.warn('admin admins', e.code)))
  subs.push(onSnapshot(collection(db, 'reveals'), q => { aReveals = q.docs.map(d => ({ id: d.id, ...d.data() })); emit() }, e => console.warn('admin reveals', e.code)))
}

onAuthStateChanged(auth, async u => {
  reset(); user = u; authKnown = true
  if (!u) { emit(); return }

  if (auth.currentUser?.uid !== u.uid) return   // already signed out again (an unlisted admin)
  const em = (u.email || '').toLowerCase()
  try { admin = !!em && (em === SUPERVISOR || (await getDoc(doc(db, 'admins', em))).exists()) } catch { admin = em === SUPERVISOR }
  if (user !== u) return   // signed out meanwhile
  if (admin) { await ensureBaseDocs(); watchAdmin() }

  watch(doc(db, 'users', u.uid), s => {
    meDoc = s.exists() ? s.data() : null
    meLoaded = true
    if (meDoc?.role === 'junior' && !juniorWatch) {
      juniorWatch = true
      watch(doc(db, 'reveals', u.uid), r => { myReveal = r.exists() ? r.data() : null; revealLoaded = true; emit() })
    }
    if (meDoc?.role === 'senior' && !seniorWatch) {
      seniorWatch = true
      watch(doc(db, 'matches', u.uid), m => { myJuniors = m.exists() ? m.data().juniors || [] : []; matchLoaded = true; watchJuniors(myJuniors); emit() })
    }
    emit()
  })
  watch(doc(db, 'directory', 'seniors'), s => { seniorList = s.exists() ? s.data().names || [] : []; emit() })
  emit()
})

/* the session is known once the profile and the role's own docs have arrived, so screens never flash */
function roleReady() {
  if (meDoc.role === 'junior') return revealLoaded
  return matchLoaded && myJuniors.every(id => id in jUsers && id in jReveals)
}
export function getSession() {
  if (!authKnown) return undefined
  if (!user) return null
  if (!meLoaded) return undefined
  if (!meDoc) return null
  if (!roleReady()) return undefined
  return { id: user.uid, name: meDoc.name, role: meDoc.role, message: meDoc.message || '', song: meDoc.song || null }
}
export function onSession(cb) {
  let last = 'init'
  const check = () => {
    const s = getSession()
    if (s === undefined) return
    const k = s ? JSON.stringify(s) : 'null'
    if (k !== last) { last = k; cb(s) }
  }
  const off = subscribe(check)
  const t = setTimeout(check, 0)
  return () => { off(); clearTimeout(t) }
}
const waitForProfile = (ms = 12000) => new Promise((resolve, reject) => {
  const t = setTimeout(() => { off(); reject(Object.assign(new Error('เชื่อมต่อนานเกินไป ลองใหม่'), { ui: true })) }, ms)
  const check = () => { const s = getSession(); if (s) { clearTimeout(t); off(); resolve(s) } }
  const off = subscribe(check)
  check()
})

/* ── accounts ── */
export async function nameExists(name) {
  return (await getDoc(doc(db, 'names', await nameKey(name)))).exists()
}

const authError = e => {
  const c = e?.code || ''
  if (/popup-closed-by-user|cancelled-popup-request|user-cancelled/.test(c)) fail('ยกเลิกการเข้าสู่ระบบ')
  if (c === 'auth/network-request-failed') fail('เชื่อมต่อไม่ได้ ลองใหม่')
  if (c === 'auth/unauthorized-domain') fail('โดเมนนี้ยังไม่ได้เพิ่มใน Firebase (Authentication → Settings → Authorized domains)')
  if (e?.ui) throw e
  fail('เข้าสู่ระบบไม่สำเร็จ ลองใหม่')
}
const provider = () => {
  const p = new GoogleAuthProvider()
  p.setCustomParameters({ prompt: 'select_account', ...(SCHOOL ? { hd: SCHOOL } : {}) })
  return p
}
// errors from a redirect sign-in (used when a phone blocks the popup) surface on the next load
getRedirectResult(auth).catch(e => console.warn('redirect sign-in', e.code))

// the signed-in Google account, whether or not it has registered this year
export const getAccount = () => (user ? { uid: user.uid, email: user.email || '', name: user.displayName || '' } : null)

// waits until the profile read has settled: the session, or null when this account has not registered
const settled = (ms = 12000) => new Promise((resolve, reject) => {
  const t = setTimeout(() => { off(); reject(Object.assign(new Error('เชื่อมต่อนานเกินไป ลองใหม่'), { ui: true })) }, ms)
  const check = () => { if (user && meLoaded && (!meDoc || roleReady())) { clearTimeout(t); off(); resolve(getSession()) } }
  const off = subscribe(check)
  check()
})

async function googleIn() {
  try { await signInWithPopup(auth, provider()) }
  catch (e) {
    if (e?.code === 'auth/popup-blocked' || e?.code === 'auth/operation-not-supported-in-this-environment') { await signInWithRedirect(auth, provider()); return new Promise(() => {}) }
    authError(e)
  }
  if (SCHOOL && !(auth.currentUser?.email || '').toLowerCase().endsWith('@' + SCHOOL)) {
    await fbSignOut(auth); fail(`ใช้บัญชี Google ของโรงเรียน (@${SCHOOL})`)
  }
}

// resolves with the session, or null when this Google account still has to register
export async function signInGoogle() {
  await googleIn()
  await stateReady
  return settled()
}

export const signOut = () => fbSignOut(auth)

const SONG = /^https:\/\/(open\.spotify\.com|(www\.|m\.|music\.)?youtube\.com|youtu\.be|soundcloud\.com|music\.apple\.com)\//

export async function register({ name, role, message, song }) {
  name = name.trim()
  if (!name || name.length > 30) fail('ชื่อต้องยาว 1–30 ตัวอักษร')
  if (!['senior', 'junior'].includes(role)) fail('เลือกว่าเป็นพี่หรือน้อง')
  if ((message || '').length > 280) fail('ข้อความยาวเกิน 280 ตัวอักษร')
  if (song?.url && !SONG.test(song.url)) fail('ลิงก์เพลงไม่รองรับ')
  await stateReady
  if (state.matched) fail('สุ่มคู่ไปแล้ว ลงทะเบียนเพิ่มไม่ได้')
  if (state.locked) fail('ปิดรับลงทะเบียนอยู่')

  if (!user) fail('เข้าสู่ระบบด้วย Google ก่อน')
  if (meDoc) fail('บัญชีนี้ลงทะเบียนปีนี้แล้ว')
  const key = await nameKey(name)
  if (await nameExists(name)) fail('มีคนใช้ชื่อนี้แล้ว')

  const uid = user.uid
  await runTransaction(db, async tx => {
    const stRef = doc(db, 'state', 'main'), nmRef = doc(db, 'names', key), dirRef = doc(db, 'directory', 'seniors')
    const st = await tx.get(stRef)
    const nm = await tx.get(nmRef)
    const dir = role === 'senior' ? await tx.get(dirRef) : null
    const sd = st.exists() ? st.data() : null
    if (!sd) fail('ระบบยังไม่เปิด ให้แอดมินเข้าแผงแอดมินก่อนหนึ่งครั้ง')
    if (sd.matched) fail('สุ่มคู่ไปแล้ว ลงทะเบียนเพิ่มไม่ได้')
    if (sd.locked) fail('ปิดรับลงทะเบียนอยู่')
    if (nm.exists()) fail('มีคนใช้ชื่อนี้แล้ว')

    tx.set(doc(db, 'users', uid), { name, nameKey: key, role, message: message || '', song: song?.url ? { url: song.url, title: song.title || '' } : null, createdAt: serverTimestamp() })
    tx.set(nmRef, { uid })
    const c = sd.counts || { seniors: 0, juniors: 0 }
    tx.update(stRef, { counts: { seniors: c.seniors + (role === 'senior' ? 1 : 0), juniors: c.juniors + (role === 'junior' ? 1 : 0) } })
    if (role === 'senior') tx.set(dirRef, { names: [...(dir.exists() ? dir.data().names || [] : []), name] })
  })
  return waitForProfile()
}

export async function updateMe(id, patch) {
  if (state.matched) fail('สุ่มคู่ไปแล้ว แก้ข้อมูลไม่ได้')
  const data = { message: (patch.message || '').slice(0, 280) }
  if ('song' in patch) {   // the song link can be fixed until the draw too; the nickname cannot (it is the unique-name key)
    if (patch.song?.url && !SONG.test(patch.song.url)) fail('ลิงก์เพลงไม่รองรับ')
    data.song = patch.song?.url ? { url: patch.song.url, title: patch.song.title || '' } : null
  }
  await updateDoc(doc(db, 'users', user.uid), data)
  return getSession()
}

/* ── what the signed-in student sees after matching ── */
export function getMyReveal() {
  if (!state.matched || !meDoc) return null
  if (meDoc.role === 'senior') {
    return {
      role: 'senior', revealed: !!state.revealed,
      juniors: myJuniors.filter(id => jUsers[id]).map(id => ({
        id, name: jUsers[id].name, message: jUsers[id].message || '', song: jUsers[id].song || null,
        hints: jReveals[id]?.hints || [], guesses: jReveals[id]?.guesses || [],
      })),
    }
  }
  if (!myReveal) return { role: 'junior', revealed: !!state.revealed, guesses: [], senior: null }
  return {
    role: 'junior', revealed: !!state.revealed, guesses: myReveal.guesses || [],
    senior: { message: myReveal.seniorMessage || '', song: myReveal.seniorSong || null, hints: myReveal.hints || [], ...(myReveal.seniorName ? { name: myReveal.seniorName } : {}) },
  }
}

export const seniorNames = () => seniorList

export async function addGuess(juniorId, name) {
  if (state.revealed) fail('เฉลยแล้ว เดาเพิ่มไม่ได้')
  await runTransaction(db, async tx => {
    const ref = doc(db, 'reveals', user.uid)
    const r = await tx.get(ref)
    if (!r.exists()) fail('ยังไม่มีพี่รหัส')
    const g = r.data().guesses || []
    if (g.length >= 3) fail('เดาได้ 3 ครั้ง')
    if (g.includes(name)) fail('เดาชื่อนี้ไปแล้ว')
    if (!seniorList.includes(name)) fail('ไม่มีชื่อนี้ในรายชื่อพี่')
    tx.update(ref, { guesses: [...g, name] })
  })
}

export async function addHint(seniorId, juniorId, text) {
  text = text.trim().slice(0, 120)
  if (!text) return
  if (getStatus().revealed) fail('วันเฉลยแล้ว เพิ่มคำใบ้ไม่ได้')   // the junior already knows: no more hints to write
  await runTransaction(db, async tx => {
    const ref = doc(db, 'reveals', juniorId)
    const r = await tx.get(ref)
    if (!r.exists()) fail('ไม่ใช่คู่ของคุณ')
    const h = r.data().hints || []
    if (h.length >= MAX_HINTS) fail(`ให้คำใบ้ได้ไม่เกิน ${MAX_HINTS} อัน`)
    tx.update(ref, { hints: [...h, text] })
  })
}

export async function removeHint(seniorId, juniorId, idx) {
  const expected = jReveals[juniorId]?.hints?.[idx]
  await runTransaction(db, async tx => {
    const ref = doc(db, 'reveals', juniorId)
    const r = await tx.get(ref)
    const h = r.exists() ? r.data().hints || [] : []
    if (h[idx] !== expected) fail('รายการคำใบ้เปลี่ยนไปแล้ว ลองใหม่')   // never delete the wrong one
    tx.update(ref, { hints: h.filter((_, i) => i !== idx) })
  })
}

/* ── admin: runs in the admin's browser; rules let only admins write these ── */
export const IS_DEMO = false
export const isAdmin = () => admin

// admins sign in with Google too; only Gmail addresses with an admins/{email} doc (made in the Console) get in
export async function adminSignIn() {
  await googleIn()
  const u = auth.currentUser
  const mail = (u.email || '').toLowerCase()
  const ok = mail && (mail === SUPERVISOR || (await getDoc(doc(db, 'admins', mail)).catch(() => null))?.exists())
  if (!ok) { await fbSignOut(auth); fail(`${mail || 'บัญชีนี้'} ไม่อยู่ในรายชื่อแอดมิน เจ้าของโปรเจกต์เพิ่มได้ที่ Firestore → admins → Document ID = อีเมลนี้`) }
  await new Promise((r, j) => {
    const t = setTimeout(() => { off(); j(Object.assign(new Error('เชื่อมต่อนานเกินไป ลองใหม่'), { ui: true })) }, 12000)
    const done = () => { if (admin) { clearTimeout(t); off(); r() } }
    const off = subscribe(done); done()
  })
  return { email: u.email }
}
export const adminSignOut = () => fbSignOut(auth)

async function ensureBaseDocs() {
  const st = doc(db, 'state', 'main'), dir = doc(db, 'directory', 'seniors')
  if (!(await getDoc(st)).exists()) await setDoc(st, { locked: false, matched: false, matchedAt: null, revealed: false, year: 2569, archived: false, counts: { seniors: 0, juniors: 0 } })
  if (!(await getDoc(dir)).exists()) await setDoc(dir, { names: [] })
}

function overview() {
  const byId = Object.fromEntries(aUsers.map(u => [u.id, u]))
  const rev = Object.fromEntries(aReveals.map(r => [r.id, r]))
  const seniorOf = {}
  for (const m of aMatches) for (const j of m.juniors || []) seniorOf[j] = m.id
  const people = aUsers.map(u => {
    const partnerIds = u.role === 'senior' ? (aMatches.find(m => m.id === u.id)?.juniors || []) : [seniorOf[u.id]].filter(Boolean)
    const hints = u.role === 'senior'
      ? partnerIds.reduce((n, j) => n + (rev[j]?.hints?.length || 0), 0)
      : rev[u.id]?.hints?.length || 0
    const guesses = u.role === 'junior' ? rev[u.id]?.guesses || [] : []
    const sName = byId[seniorOf[u.id]]?.name
    return { id: u.id, name: u.name, role: u.role, message: u.message || '', song: u.song || null,
      partners: partnerIds.map(p => byId[p]?.name).filter(Boolean), hints, guesses, correct: !!sName && guesses.includes(sName) }
  })
  const pairs = aMatches.filter(m => byId[m.id]).map(m => ({
    senior: byId[m.id].name,
    juniors: (m.juniors || []).filter(j => byId[j]).map(j => ({
      name: byId[j].name, hints: rev[j]?.hints?.length || 0, guesses: rev[j]?.guesses?.length || 0,
      correct: (rev[j]?.guesses || []).includes(byId[m.id].name),
    })),
  }))
  const juniors = people.filter(p => p.role === 'junior')
  return {
    people, pairs,
    stats: {
      seniors: people.length - juniors.length, juniors: juniors.length,
      alone: people.filter(p => state.matched && p.partners.length === 0).length,
      hints: people.filter(p => p.role === 'senior').reduce((n, p) => n + p.hints, 0),
      guessed: juniors.filter(p => p.guesses.length).length, correct: juniors.filter(p => p.correct).length,
    },
  }
}
export const adminOverview = overview
export const adminList = () => overview().people

export const adminRemoveImpact = id => {
  const list = overview().people, me = list.find(u => u.id === id)
  if (!me) return []
  return list.filter(u => u.id !== id && u.partners.length === 1 && u.partners[0] === me.name).map(u => u.name)
}

// writes in chunks: one batch holds at most 500 operations
async function commitOps(ops) {
  for (let i = 0; i < ops.length; i += 450) {
    const b = writeBatch(db)
    for (const [op, ref, data] of ops.slice(i, i + 450)) {
      if (op === 'set') b.set(ref, data)
      else if (op === 'update') b.update(ref, data)
      else b.delete(ref)
    }
    await b.commit()
  }
}
const clearPairOps = () => [
  ...aMatches.map(m => ['delete', doc(db, 'matches', m.id)]),
  ...aReveals.map(r => ['delete', doc(db, 'reveals', r.id)]),
]
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }

export async function adminMatch() {
  if (!admin) fail('ต้องเข้าสู่ระบบแอดมินก่อน')
  const seniors = shuffle(aUsers.filter(u => u.role === 'senior'))
  const juniors = shuffle(aUsers.filter(u => u.role === 'junior'))
  if (!seniors.length || !juniors.length) fail('ต้องมีทั้งพี่และน้องอย่างน้อยฝั่งละ 1 คน')
  const m = {}
  juniors.slice(0, seniors.length * 2).forEach((j, i) => { (m[seniors[i % seniors.length].id] ||= []).push(j.id) })

  const byId = Object.fromEntries(aUsers.map(u => [u.id, u]))
  const ops = clearPairOps()
  for (const [sid, js] of Object.entries(m)) {
    ops.push(['set', doc(db, 'matches', sid), { juniors: js }])
    // the junior's view: what the senior wrote, never who they are
    for (const j of js) ops.push(['set', doc(db, 'reveals', j), { seniorMessage: byId[sid].message || '', seniorSong: byId[sid].song || null, hints: [], guesses: [] }])
  }
  ops.push(['update', doc(db, 'state', 'main'), { matched: true, matchedAt: serverTimestamp(), revealed: false }])
  await commitOps(ops)

  const pairs = Object.entries(m).map(([sid, js]) => ({ senior: byId[sid].name, juniors: js.map(j => byId[j].name) }))
  return { pairs, seniorsAlone: seniors.length - Object.keys(m).length, juniorsAlone: juniors.length - Object.values(m).flat().length }
}

export async function adminClearMatches() {
  if (!admin) fail('ต้องเข้าสู่ระบบแอดมินก่อน')
  await commitOps([...clearPairOps(), ['update', doc(db, 'state', 'main'), { matched: false, matchedAt: null, revealed: false }]])
}

export async function adminToggleLock() {
  if (!admin) fail('ต้องเข้าสู่ระบบแอดมินก่อน')
  await updateDoc(doc(db, 'state', 'main'), { locked: !state.locked })
}

export async function adminSetRevealDate(d) {
  if (!admin) fail('ต้องเข้าสู่ระบบแอดมินก่อน')
  if (d && !/^\d{4}-\d{2}-\d{2}$/.test(d)) fail('วันที่ไม่ถูกต้อง')
  await updateDoc(doc(db, 'state', 'main'), { revealAt: d || null })
}

export async function adminToggleReveal() {
  if (!admin) fail('ต้องเข้าสู่ระบบแอดมินก่อน')
  if (!state.matched) fail('ยังไม่ได้สุ่มคู่')
  const byId = Object.fromEntries(aUsers.map(u => [u.id, u]))
  const reveal = !state.revealed
  const ops = []
  for (const mt of aMatches) for (const j of mt.juniors || []) {
    if (!aReveals.some(r => r.id === j)) continue
    ops.push(['update', doc(db, 'reveals', j), { seniorName: reveal ? byId[mt.id]?.name || '' : deleteField() }])
  }
  ops.push(['update', doc(db, 'state', 'main'), { revealed: reveal }])
  await commitOps(ops)
}

export async function adminRemove(id) {
  if (!admin) fail('ต้องเข้าสู่ระบบแอดมินก่อน')
  const u = aUsers.find(x => x.id === id)
  if (!u) fail('ไม่พบบัญชี')
  const ops = [['delete', doc(db, 'users', id)]]
  if (u.nameKey) ops.push(['delete', doc(db, 'names', u.nameKey)])
  const c = state.counts || { seniors: 0, juniors: 0 }
  ops.push(['update', doc(db, 'state', 'main'), { counts: { seniors: c.seniors - (u.role === 'senior' ? 1 : 0), juniors: c.juniors - (u.role === 'junior' ? 1 : 0) } }])
  if (u.role === 'senior') {
    const names = [...seniorList]; const i = names.indexOf(u.name); if (i >= 0) names.splice(i, 1)
    ops.push(['set', doc(db, 'directory', 'seniors'), { names }])
    const mt = aMatches.find(m => m.id === id)
    if (mt) {
      ops.push(['delete', doc(db, 'matches', id)])
      for (const j of mt.juniors || []) if (aReveals.some(r => r.id === j)) ops.push(['delete', doc(db, 'reveals', j)])
    }
  } else {
    for (const mt of aMatches) if ((mt.juniors || []).includes(id)) ops.push(['update', doc(db, 'matches', mt.id), { juniors: mt.juniors.filter(x => x !== id) }])
    if (aReveals.some(r => r.id === id)) ops.push(['delete', doc(db, 'reveals', id)])
  }
  await commitOps(ops)
}

export async function adminResetDemo() { fail('ใช้ได้เฉพาะโหมดตัวอย่าง') }

/* ── history: each year's pairs, saved after reveal day, kept forever ── */
export const getHistory = () => [...history].sort((a, b) => b.year - a.year)
// read only when the history page opens: one read per saved year, so normal visits don't pay for it as years pile up
export function watchHistory() {
  if (histWatch || !user) return
  histWatch = true
  subs.push(onSnapshot(collection(db, 'history'), q => { history = q.docs.map(d => d.data()); emit() }, e => console.warn('history', e.code)))
}

export async function adminArchive() {
  if (!admin) fail('ต้องเข้าสู่ระบบแอดมินก่อน')
  if (!state.revealed) fail('บันทึกได้หลังวันเฉลยเท่านั้น')
  const byId = Object.fromEntries(aUsers.map(u => [u.id, u.name]))
  const full = Object.fromEntries(aUsers.map(u => [u.id, u]))
  // each person's message and song go with the pair, so the history page can show them
  const note = id => { const u = full[id]; const m = (u?.message || '').trim(), s = u?.song?.url ? { url: u.song.url, title: u.song.title || '' } : null; return m || s ? { message: m, song: s } : null }
  const pairs = aMatches.filter(m => byId[m.id]).map(m => {
    const js = (m.juniors || []).filter(j => byId[j])
    const notes = {}
    for (const id of [m.id, ...js]) { const n = note(id); if (n) notes[byId[id]] = n }
    return { senior: byId[m.id], juniors: js.map(j => byId[j]), ...(Object.keys(notes).length ? { notes } : {}) }
  })
  const year = state.year || 2569
  await commitOps([
    ['set', doc(db, 'history', String(year)), { year, savedAt: serverTimestamp(), pairs }],
    ['update', doc(db, 'state', 'main'), { archived: true }],
  ])
}

// brings a finished year from the old site into history (names only). If nobody has registered yet and
// the open year is not newer than the imported one, the open year moves on to the one after it.
export async function adminImportHistory(year, pairs) {
  if (!admin) fail('ต้องเข้าสู่ระบบแอดมินก่อน')
  checkYear(year)
  pairs = parseOld(JSON.stringify({ pairs })).pairs
  if ((await getDoc(doc(db, 'history', String(year)))).exists()) fail(`ปี ${year} มีในประวัติแล้ว`)
  const ops = [['set', doc(db, 'history', String(year)), { year, savedAt: serverTimestamp(), pairs, imported: true }]]
  const bump = !aUsers.length && !state.matched && (state.year || 2569) <= year
  if (bump) ops.push(['update', doc(db, 'state', 'main'), { year: year + 1, archived: false }])
  await commitOps(ops)
  return { bumped: bump ? year + 1 : null }
}

// clears this year's people and pairs (history stays); everyone signs in with the same Google account and registers again
export async function adminNewYear() {
  if (!admin) fail('ต้องเข้าสู่ระบบแอดมินก่อน')
  if (!state.archived) fail('บันทึกปีนี้ลงประวัติก่อน')
  await commitOps([
    ...clearPairOps(),
    ...aUsers.flatMap(u => [['delete', doc(db, 'users', u.id)], ...(u.nameKey ? [['delete', doc(db, 'names', u.nameKey)]] : [])]),
    ['set', doc(db, 'directory', 'seniors'), { names: [] }],
    ['update', doc(db, 'state', 'main'), { year: (state.year || 2569) + 1, archived: false, locked: false, matched: false, matchedAt: null, revealed: false, revealAt: null, counts: { seniors: 0, juniors: 0 } }],
  ])
}

/* ── this device only: what the user has already seen ── */
const pref = (k, d) => { try { return JSON.parse(localStorage.getItem('rm2-pref-' + k)) ?? d } catch { return d } }
const setPref = (k, v) => { try { localStorage.setItem('rm2-pref-' + k, JSON.stringify(v)) } catch { /* private mode */ } }
export const seenHints = key => pref('seen-' + key, 0)
export const markHintsSeen = (key, n) => setPref('seen-' + key, n)
export const envelopeOpened = key => pref('env-' + key, false)
export const openEnvelope = key => setPref('env-' + key, true)

/* ── admins: any admin can add or remove another admin (full trust); you cannot remove yourself ── */
const mailOk = e => e.length <= 100 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)
export const adminSelfEmail = () => (user?.email || '').toLowerCase()
export const adminSupervisor = () => SUPERVISOR
export const adminAdmins = () => [...new Set([SUPERVISOR, ...aAdmins.map(a => a.id)])].sort((a, b) => (b === SUPERVISOR) - (a === SUPERVISOR) || a.localeCompare(b))

export async function adminAddAdmin(email) {
  if (!admin) fail('ต้องเข้าสู่ระบบแอดมินก่อน')
  const e = String(email || '').trim().toLowerCase()
  if (!mailOk(e)) fail('อีเมลไม่ถูกต้อง')
  if (e === SUPERVISOR || aAdmins.some(a => a.id === e)) fail(`${e} เป็นแอดมินอยู่แล้ว`)
  await setDoc(doc(db, 'admins', e), { addedBy: adminSelfEmail(), addedAt: serverTimestamp() })
  return e
}

export async function adminRemoveAdmin(email) {
  if (!admin) fail('ต้องเข้าสู่ระบบแอดมินก่อน')
  const e = String(email || '').trim().toLowerCase()
  if (e === SUPERVISOR) fail('ผู้ดูแลหลักลบไม่ได้')
  if (e === adminSelfEmail()) fail('ลบตัวเองไม่ได้ ให้แอดมินคนอื่นลบให้')
  await commitOps([['delete', doc(db, 'admins', e)]])
}
