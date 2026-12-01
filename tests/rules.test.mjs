// Real tests of firestore.rules on the Firestore emulator. Run on your own computer (needs Java):
//   npm run test:rules
// Each test signs in as someone (or no one) and tries a read or write the way a script would.
import { test, before, after, beforeEach } from 'node:test'
import { readFileSync } from 'node:fs'
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing'
import { doc, getDoc, getDocs, collection, setDoc, updateDoc, deleteDoc, writeBatch, runTransaction, serverTimestamp } from 'firebase/firestore'

let env
const K = n => n.padEnd(40, '0')   // a 40-char nameKey

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-rahat',
    firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8080 },
  })
})
after(() => env.cleanup())

// s1 → j1, j2 · s2 → j3 · a1 is the admin
beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore()
    await setDoc(doc(db, 'state/main'), { locked: false, matched: true, matchedAt: null, revealed: false, counts: { seniors: 2, juniors: 3 } })
    await setDoc(doc(db, 'directory/seniors'), { names: ['พี่หนึ่ง', 'พี่สอง'] })
    for (const [id, name, role] of [['s1', 'พี่หนึ่ง', 'senior'], ['s2', 'พี่สอง', 'senior'], ['j1', 'น้องหนึ่ง', 'junior'], ['j2', 'น้องสอง', 'junior'], ['j3', 'น้องสาม', 'junior']]) {
      await setDoc(doc(db, `users/${id}`), { name, nameKey: K(id), role, message: '', song: null, createdAt: 0 })
      await setDoc(doc(db, `names/${K(id)}`), { uid: id })
    }
    await setDoc(doc(db, 'matches/s1'), { juniors: ['j1', 'j2'] })
    await setDoc(doc(db, 'matches/s2'), { juniors: ['j3'] })
    for (const j of ['j1', 'j2', 'j3']) await setDoc(doc(db, `reveals/${j}`), { seniorMessage: 'hi', seniorSong: null, hints: [], guesses: [] })
    await setDoc(doc(db, 'admins/a1@gmail.com'), {})
  })
})

const as = (uid, email = `${uid}@gmail.com`, verified = true) => (uid ? env.authenticatedContext(uid, { email, email_verified: verified }) : env.unauthenticatedContext()).firestore()

/* ── someone with only the copied config ── */
test('anonymous: can read state, nothing else', async () => {
  const db = as(null)
  await assertSucceeds(getDoc(doc(db, 'state/main')))
  await assertFails(getDoc(doc(db, 'matches/s1')))
  await assertFails(getDocs(collection(db, 'matches')))
  await assertFails(getDocs(collection(db, 'users')))
  await assertFails(getDoc(doc(db, 'reveals/j1')))
  await assertFails(getDoc(doc(db, 'directory/seniors')))
})

/* ── a junior trying to find their senior ── */
test('junior: reads only their own reveal', async () => {
  const db = as('j1')
  await assertSucceeds(getDoc(doc(db, 'reveals/j1')))
  await assertSucceeds(getDoc(doc(db, 'users/j1')))
  await assertFails(getDoc(doc(db, 'reveals/j3')))
  await assertFails(getDoc(doc(db, 'matches/s1')))
  await assertFails(getDoc(doc(db, 'users/s1')))
  await assertFails(getDocs(collection(db, 'matches')))
  await assertFails(getDocs(collection(db, 'reveals')))
})

test('junior: guesses append-only, max 3, real senior names, before reveal', async () => {
  const db = as('j1')
  await assertSucceeds(updateDoc(doc(db, 'reveals/j1'), { guesses: ['พี่สอง'] }))
  await assertFails(updateDoc(doc(db, 'reveals/j1'), { guesses: [] }))                                   // can't remove
  await assertFails(updateDoc(doc(db, 'reveals/j1'), { guesses: ['พี่สอง', 'ใครก็ไม่รู้'] }))             // not a senior
  await assertFails(updateDoc(doc(db, 'reveals/j1'), { guesses: ['พี่สอง', 'พี่หนึ่ง', 'พี่สอง', 'พี่หนึ่ง'] })) // > 3
  await assertFails(updateDoc(doc(db, 'reveals/j1'), { seniorName: 'พี่หนึ่ง' }))                        // can't write the answer
  await assertFails(updateDoc(doc(db, 'reveals/j1'), { hints: ['fake'] }))                                // can't write hints
})

test('junior: no guessing after reveal day', async () => {
  await env.withSecurityRulesDisabled(ctx => updateDoc(doc(ctx.firestore(), 'state/main'), { revealed: true }))
  await assertFails(updateDoc(doc(as('j1'), 'reveals/j1'), { guesses: ['พี่หนึ่ง'] }))
})

/* ── a senior ── */
test('senior: sees own juniors only, writes hints only', async () => {
  const db = as('s1')
  await assertSucceeds(getDoc(doc(db, 'matches/s1')))
  await assertSucceeds(getDoc(doc(db, 'users/j1')))
  await assertSucceeds(getDoc(doc(db, 'reveals/j2')))
  await assertFails(getDoc(doc(db, 'matches/s2')))
  await assertFails(getDoc(doc(db, 'reveals/j3')))
  await assertFails(getDoc(doc(db, 'users/j3')))
  await assertSucceeds(updateDoc(doc(db, 'reveals/j1'), { hints: ['พี่ชอบชาเย็น'] }))
  await assertFails(updateDoc(doc(db, 'reveals/j1'), { guesses: ['พี่หนึ่ง'] }))
  await assertFails(updateDoc(doc(db, 'reveals/j3'), { hints: ['x'] }))
  await assertFails(updateDoc(doc(db, 'users/j1'), { message: 'hacked' }))
})

/* ── registering ── */
async function openRegistration() {
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore()
    await updateDoc(doc(db, 'state/main'), { matched: false })
  })
}
const registerBatch = (db, uid, name, role, counts) => {
  const b = writeBatch(db)
  b.set(doc(db, `users/${uid}`), { name, nameKey: K(uid), role, message: '', song: null, createdAt: 0 })
  b.set(doc(db, `names/${K(uid)}`), { uid })
  b.update(doc(db, 'state/main'), { counts })
  if (role === 'senior') b.update(doc(db, 'directory/seniors'), { names: ['พี่หนึ่ง', 'พี่สอง', name] })
  return b.commit()
}

test('register: a new junior and a new senior can sign up', async () => {
  await openRegistration()
  await assertSucceeds(registerBatch(as('n1'), 'n1', 'น้องใหม่', 'junior', { seniors: 2, juniors: 4 }))
  const db = as('n2')
  await assertSucceeds(runTransaction(db, async tx => {
    const st = (await tx.get(doc(db, 'state/main'))).data()
    tx.set(doc(db, 'users/n2'), { name: 'พี่ใหม่', nameKey: K('n2'), role: 'senior', message: '', song: null, createdAt: 0 })
    tx.set(doc(db, `names/${K('n2')}`), { uid: 'n2' })
    tx.update(doc(db, 'state/main'), { counts: { seniors: st.counts.seniors + 1, juniors: st.counts.juniors } })
    tx.set(doc(db, 'directory/seniors'), { names: ['พี่หนึ่ง', 'พี่สอง', 'พี่ใหม่'] })
  }))
})

test('register: cannot inflate counts, steal a name, or sign up when closed', async () => {
  await openRegistration()
  await assertFails(registerBatch(as('n1'), 'n1', 'น้องใหม่', 'junior', { seniors: 2, juniors: 9 }))  // +6
  await assertFails(setDoc(doc(as('n3'), `names/${K('s1')}`), { uid: 'n3' }))                          // taken name
  await assertFails(updateDoc(doc(as('j1'), 'state/main'), { counts: { seniors: 2, juniors: 4 } }))    // existing user
  await env.withSecurityRulesDisabled(ctx => updateDoc(doc(ctx.firestore(), 'state/main'), { locked: true }))
  await assertFails(registerBatch(as('n4'), 'n4', 'มาสาย', 'junior', { seniors: 2, juniors: 4 }))
})

test('register: a junior cannot add themselves to the senior list', async () => {
  await openRegistration()
  const db = as('n5')
  const b = writeBatch(db)
  b.set(doc(db, 'users/n5'), { name: 'แอบ', nameKey: K('n5'), role: 'junior', message: '', song: null, createdAt: 0 })
  b.set(doc(db, `names/${K('n5')}`), { uid: 'n5' })
  b.update(doc(db, 'state/main'), { counts: { seniors: 2, juniors: 4 } })
  b.update(doc(db, 'directory/seniors'), { names: ['พี่หนึ่ง', 'พี่สอง', 'แอบ'] })
  await assertFails(b.commit())
})

/* ── admin ── */
test('admin: reads everything and draws pairs; nobody can make themselves admin', async () => {
  const db = as('a1')
  await assertSucceeds(getDocs(collection(db, 'users')))
  await assertSucceeds(getDocs(collection(db, 'matches')))
  await assertSucceeds(setDoc(doc(db, 'matches/s2'), { juniors: ['j3', 'j2'] }))
  await assertSucceeds(updateDoc(doc(db, 'reveals/j1'), { seniorName: 'พี่หนึ่ง' }))
  await assertFails(setDoc(doc(as('j1'), 'admins/j1@gmail.com'), {}))
  await assertFails(getDoc(doc(as('j1'), 'admins/a1@gmail.com')))
  await assertSucceeds(getDoc(doc(as('j1'), 'admins/j1@gmail.com')))   // checking your own email is allowed
  // only the listed Gmail is admin: another account, or the same email unverified, gets nothing
  await assertFails(getDocs(collection(as('x9', 'someone@gmail.com'), 'matches')))
  await assertFails(getDocs(collection(as('a1', 'a1@gmail.com', false), 'matches')))
})


test('admins: only admins list, add and remove other admins; nobody removes themselves or adds a bad email', async () => {
  const a = as('a1')   // a1@gmail.com is an admin
  await assertSucceeds(getDocs(collection(a, 'admins')))
  await assertFails(getDocs(collection(as('j1'), 'admins')))
  await assertSucceeds(setDoc(doc(a, 'admins/new1@gmail.com'), { addedBy: 'a1@gmail.com', addedAt: serverTimestamp() }))
  await assertFails(setDoc(doc(a, 'admins/Upper@gmail.com'), {}))                   // must be lowercase
  await assertFails(setDoc(doc(a, 'admins/not-an-email'), {}))                      // must look like an email
  await assertFails(setDoc(doc(a, 'admins/new2@gmail.com'), { role: 'owner' }))     // only addedBy / addedAt
  await assertFails(setDoc(doc(as('j1'), 'admins/j1x@gmail.com'), {}))               // non-admin cannot add
  await assertFails(deleteDoc(doc(a, 'admins/a1@gmail.com')))                       // not yourself
  await assertSucceeds(deleteDoc(doc(a, 'admins/new1@gmail.com')))                  // someone else
  await assertFails(deleteDoc(doc(a, 'admins/tampapaya2@gmail.com')))               // never the supervisor
  await assertSucceeds(getDocs(collection(as('sup', 'tampapaya2@gmail.com'), 'matches')))   // supervisor is admin with no doc
  await assertFails(deleteDoc(doc(as('j1'), 'admins/a1@gmail.com')))                // non-admin cannot remove
})

test('history: signed-in people read it, only admins write it', async () => {
  await env.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), 'history/2568'), { year: 2568, pairs: [] }))
  await assertFails(getDocs(collection(as(null), 'history')))
  await assertSucceeds(getDocs(collection(as('j1'), 'history')))
  await assertFails(setDoc(doc(as('j1'), 'history/2569'), { year: 2569, pairs: [] }))
  await assertSucceeds(setDoc(doc(as('a1'), 'history/2569'), { year: 2569, pairs: [] }))
})

test('the old single document is closed', async () => {
  await assertFails(getDoc(doc(as(null), 'rahut-match/data')))
  await assertFails(getDoc(doc(as('j1'), 'rahut-match/data')))
})
