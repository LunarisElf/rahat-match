// test stand-in for firebase/auth: accounts in localStorage, lockout after 5 wrong passwords
const A = '__fakefb_auth', C = '__fakefb_cur'
const load = () => { try { return JSON.parse(localStorage.getItem(A)) || {} } catch { return {} } }
let accounts = load()
if (!accounts['admin@test.example']) accounts['admin@test.example'] = { uid: 'admin1', pw: 'adminpass', fails: 0, lockedUntil: 0 }
const save = () => localStorage.setItem(A, JSON.stringify(accounts))
save()

let current = localStorage.getItem(C) || null
const cbs = new Set()
const emailOf = uid => Object.keys(accounts).find(e => accounts[e].uid === uid) || ''
const userObj = uid => uid && ({
  uid, email: emailOf(uid), displayName: '',
  delete: async () => { for (const e in accounts) if (accounts[e].uid === uid) delete accounts[e]; save(); setCurrent(null) },
})
export const currentUid = () => current
export const currentEmail = () => (current ? emailOf(current) : '')
function setCurrent(uid) {
  current = uid
  uid ? localStorage.setItem(C, uid) : localStorage.removeItem(C)
  const u = userObj(uid)
  setTimeout(() => cbs.forEach(cb => cb(u)), 0)
}
const err = code => Object.assign(new Error(code), { code })

export const getAuth = () => ({ get currentUser() { return userObj(current) } })
export const connectAuthEmulator = () => {}
export function onAuthStateChanged(auth, cb) { cbs.add(cb); setTimeout(() => cb(userObj(current)), 0); return () => cbs.delete(cb) }

export async function signInWithEmailAndPassword(auth, email, pw) {
  accounts = load()
  const a = accounts[email]
  if (a && a.lockedUntil > Date.now()) throw err('auth/too-many-requests')
  if (!a || a.pw !== pw) {
    if (a) { a.fails = (a.fails || 0) + 1; if (a.fails >= 5) { a.lockedUntil = Date.now() + 60000; a.fails = 0 } save() }
    throw err('auth/invalid-credential')
  }
  a.fails = 0; save()
  setCurrent(a.uid)
  return { user: userObj(a.uid) }
}

export async function createUserWithEmailAndPassword(auth, email, pw) {
  accounts = load()
  if (accounts[email]) throw err('auth/email-already-in-use')
  if (!pw || pw.length < 6) throw err('auth/weak-password')
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw err('auth/invalid-email')
  const uid = 'f' + Math.random().toString(36).slice(2, 10)
  accounts[email] = { uid, pw, fails: 0, lockedUntil: 0 }
  save()
  setCurrent(uid)
  return { user: userObj(uid) }
}

export async function signOut() { setCurrent(null) }

// Google: the test picks the account the "popup" returns with localStorage['__fake_google'] = email
export class GoogleAuthProvider { setCustomParameters(p) { this.params = p } }
export async function signInWithPopup() {
  const email = localStorage.getItem('__fake_google')
  if (!email) throw err('auth/popup-closed-by-user')
  accounts = load()
  if (!accounts[email]) { accounts[email] = { uid: 'g' + Math.random().toString(36).slice(2, 10), pw: null, fails: 0, lockedUntil: 0 }; save() }
  setCurrent(accounts[email].uid)
  return { user: userObj(accounts[email].uid) }
}
export const signInWithRedirect = signInWithPopup
export const getRedirectResult = async () => null

if (typeof window !== 'undefined') window.__fakeAuth = { accounts: () => load(), current: () => current }
