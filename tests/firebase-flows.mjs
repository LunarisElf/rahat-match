// End-to-end run of the Firebase build against in-memory fakes that enforce a JS copy of firestore.rules.
// npm run build:fbtest && npx vite preview --mode fbtest --outDir dist-fbtest --port 4174 && node tests/firebase-flows.mjs
import puppeteer from 'puppeteer-core'

const B = process.env.BASE || 'http://localhost:4174/'
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--user-data-dir=/tmp/fbflows-chrome'] })
const page = await browser.newPage()
// WORLD=beach runs it in the beach world, SCHEME=dark on a dark device
if (process.env.WORLD === 'beach') await page.evaluateOnNewDocument(() => { try { localStorage.setItem('rm-world', 'beach') } catch {} })
if (process.env.SCHEME === 'dark') await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }])
await page.setViewport({ width: 1280, height: 860 })
const appErrors = []
page.on('pageerror', e => appErrors.push(e.message))
page.on('console', m => { if (m.type() === 'error' && m.text().includes('permission-denied')) appErrors.push(m.text()) })
const sleep = ms => new Promise(r => setTimeout(r, ms))
let fails = 0
const ok = (name, cond) => { if (!cond) fails++; console.log((cond ? 'PASS ' : 'FAIL ') + name) }
const text = () => page.evaluate(() => document.querySelector('main')?.innerText || '')
async function waitFor(fn, ms = 6000) { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await sleep(100) } return false }
const go = async hash => { await page.goto(B + hash); await page.reload(); await sleep(500) }
// each person is a Google account; the test chooses which one the fake popup returns
const pick = email => page.evaluate(e => localStorage.setItem('__fake_google', e), email)
const mail = key => key.includes('@') ? key : `${key}@gmail.test`
const clickGoogle = () => page.evaluate(() => document.querySelector('.btn-google').click())

async function signOutStudent() {
  const out = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'ออกจากระบบ'); b?.click(); return !!b })
  if (!out && await page.$('.btn-switch')) {   // switch account, then close the Google picker = signed out
    await page.evaluate(() => localStorage.removeItem('__fake_google'))
    await page.click('.btn-switch'); await waitFor(async () => !!(await page.$('.dlg'))); await page.click('.dlg .btn--primary')
  }
  await waitFor(async () => !page.url().endsWith('#me'))
  await sleep(300)
}

async function register(name, role, key, message = '') {
  await go('#register')
  if (!(await page.$('#r-name'))) {
    await pick(mail(key)); await clickGoogle()
    await waitFor(async () => !!(await page.$('#r-name')))
  }
  await page.click(`.role input[value=${role}]`)
  await page.type('#r-name', name)
  if (message) await page.type('#r-msg', message)
  await page.click('form button[type=submit]')
  await waitFor(async () => !!(await page.$('#r-name-err, .field__error[role=alert]')) || page.url().endsWith('#me'), 4000)
  const err = await page.$eval('#r-name-err, .field__error[role=alert]', e => e.innerText).catch(() => null)
  if (err) return err
  await waitFor(async () => page.url().endsWith('#me') && (await text()).includes('รอวันสุ่มคู่'))
  return null
}

async function signIn(name, key) {
  await go('')
  // home has no Google card any more while the round is closed: the hero button signs in (before the draw it does too)
  await pick(mail(key)); await page.evaluate(() => (document.querySelector('.btn-google') || document.querySelector('.hero-actions .btn--primary')).click())
  await waitFor(async () => page.url().endsWith('#me') || page.url().endsWith('#register'))
}

async function adminIn() {
  await go('#admin')
  await pick('admin@test.example'); await clickGoogle()
  const ok = await waitFor(async () => !!(await page.$('.adm__next')))
  if (ok) await showAll()
  return ok
}
// hide mode starts on; the checks below read names, so switch it off
async function showAll() { if (await page.$eval('.hide-switch', b => b.getAttribute('aria-checked') === 'true').catch(() => false)) { await page.click('.hide-switch'); await sleep(150) } }
async function adminDo(label) {
  await page.evaluate(l => [...document.querySelectorAll('.adm__next button')].find(b => b.textContent.includes(l)).click(), label)
  await waitFor(async () => !!(await page.$('.dlg')))
  await page.click('.dlg .btn--primary')
  await sleep(700)
}
const adminOut = async () => { await page.evaluate(() => document.querySelector('.adm__out').click()); await sleep(500) }
const phase = () => page.$eval('.stepper .is-now', e => e.innerText).catch(() => '')
const tryGet = path => page.evaluate(p => window.__fakeDb.tryGet(p), path)
const tryList = col => page.evaluate(c => window.__fakeDb.tryList(c), col)

/* ── 0. clean start ── */
await page.goto(B); await page.evaluate(() => { localStorage.clear() }); await page.reload(); await sleep(400)

/* ── 0b. a Gmail that is not on the admin list is turned away ── */
await go('#admin')
await pick('notadmin@gmail.test'); await clickGoogle()
ok('an unlisted Gmail cannot open the dashboard', await waitFor(async () => (await page.$eval('.a-err', e => e.innerText).catch(() => '')).includes('ไม่อยู่ในรายชื่อแอดมิน')) && !(await page.$('.adm__next')))

/* ── 1. admin opens the event (creates state + directory) ── */
ok('admin signs in', await adminIn())
ok('event starts open', (await phase()).includes('เปิดรับลงทะเบียน'))
// bring in a finished year from the old site (names only); registered people exist later, the open year stays 2569
await page.evaluate(() => [...document.querySelectorAll('.adm__import .link')].find(b => b.textContent.includes('นำเข้า')).click()); await sleep(200)
const oldDoc = { users: [{ id: 's1', name: 'พี่เก่า', role: 'senior', pinHash: 'zzz' }, { id: 'j1', name: 'น้องเก่า', role: 'junior' }], matches: { s1: 'j1', j1: 's1' } }
await page.$eval('#imp-text', (el, v) => { const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set; set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })) }, JSON.stringify(oldDoc))
await page.$eval('#imp-year', el => { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(el, '2566'); el.dispatchEvent(new Event('input', { bubbles: true })) })
await sleep(200)
await page.evaluate(() => document.querySelector('.adm__import .btn--primary').click()); await sleep(250)
await page.click('.dlg .btn--primary'); await sleep(900)
const dumpImp = await page.evaluate(() => window.__fakeDb.dump())
ok('old data lands in history/2566 as names only', JSON.stringify(dumpImp['history/2566']?.pairs) === JSON.stringify([{ senior: 'พี่เก่า', juniors: ['น้องเก่า'] }]) && !JSON.stringify(dumpImp['history/2566']).includes('zzz'))
ok('open year is unchanged for an older import', (await page.$eval('.adm__title', e => e.querySelector('.sr-only').textContent)).includes('2569'))
ok('history is not read until the history page opens', !(await page.evaluate(() => window.__fakeDb.watching('history'))))
// the same year again is refused, even though the admin page never loaded history
await page.evaluate(() => document.querySelector('.adm__import .link').click()); await sleep(200)
await page.$eval('#imp-text', (el, v) => { const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set; set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })) }, JSON.stringify(oldDoc))
await page.$eval('#imp-year', el => { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(el, '2566'); el.dispatchEvent(new Event('input', { bubbles: true })) })
await sleep(200)
await page.evaluate(() => document.querySelector('.adm__import .btn--primary').click()); await sleep(250)
await page.click('.dlg .btn--primary'); await sleep(900)
ok('importing a year that is already saved is refused', (await text()).includes('ปี 2566 มีในประวัติแล้ว'))
await adminOut()

/* ── 2. people register ── */
ok('senior ฟอร์ด registers', (await register('ฟอร์ด', 'senior', '111111', 'ยินดีต้อนรับนะ')) === null)
await signOutStudent()
ok('senior มายด์ registers', (await register('มายด์', 'senior', '222222')) === null)
await signOutStudent()
ok('junior ปอนด์ registers', (await register('ปอนด์', 'junior', '333333', 'ig ของน้อง')) === null)
// the song link can be fixed before the draw: the client, the fake rules (mirror of firestore.rules) and the stored doc all agree
await page.click('.edit-box summary'); await sleep(200)
await page.type('#m-song', 'http://bad.example'); await page.click('form button[type=submit]'); await sleep(300)
ok('a bad song link is refused with a visible error', !!(await page.$('#m-song-err')))
await page.click('#m-song', { clickCount: 3 }); await page.type('#m-song', 'https://open.spotify.com/track/abc123')
await page.click('form button[type=submit]'); await sleep(900)
ok('the song link is saved before the draw', (await text()).includes('บันทึกแล้ว') && JSON.stringify(await page.evaluate(() => window.__fakeDb.dump())).includes('open.spotify.com/track/abc123'))
await signOutStudent()
ok('junior มีน registers', (await register('มีน', 'junior', '444444')) === null)
await signOutStudent()
ok('junior ใบเตย registers', (await register('ใบเตย', 'junior', '555555')) === null)
await signOutStudent()
ok('duplicate name is refused', ((await register('ฟอร์ด', 'junior', '999999')) || '').includes('มีคนใช้ชื่อนี้แล้ว'))
await go('')
ok('home shows live counts', (await text()).includes('พี่ 2 คน น้อง 3 คน'))

/* ── 3. anonymous attacker with the config ── */
ok('anonymous: cannot read matches', (await tryList('matches')) === 'denied')
ok('anonymous: cannot list users', (await tryList('users')) === 'denied')
ok('anonymous: state is public', (await tryGet('state/main')) !== 'denied')

/* ── 4. admin locks and draws ── */
await adminIn()
await adminDo('ปิดรับลงทะเบียน')
ok('admin locks registration', (await phase()).includes('ปิดรับ'))
await adminDo('สุ่มคู่')
await sleep(2000)
ok('admin draws pairs', (await page.$$('.pairs .pair')).length === 2)
// the reveal date is written to state/main by the admin, through the rules mirror
await page.$eval('#adm-date', el => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, '2027-02-12'); el.dispatchEvent(new Event('input', { bubbles: true })) }); await sleep(100)
await page.evaluate(() => document.querySelector('.adm__date button[type=submit]').click()); await sleep(700)
ok('admin sets the reveal date', (await tryGet('state/main'))?.revealAt === '2027-02-12')
await adminOut()

const db = await page.evaluate(() => window.__fakeDb.dump())
const uidOf = n => Object.entries(db).find(([p, d]) => p.startsWith('users/') && d.name === n)[0].split('/')[1]
const pond = uidOf('ปอนด์')
const seniorUid = Object.entries(db).find(([p, d]) => p.startsWith('matches/') && d.juniors.includes(pond))[0].split('/')[1]
const seniorName = db[`users/${seniorUid}`].name
const seniorPin = seniorName === 'ฟอร์ด' ? '111111' : '222222'
const otherJunior = [uidOf('มีน'), uidOf('ใบเตย')].find(j => !db[`matches/${seniorUid}`].juniors.includes(j))
console.log(`      (ปอนด์'s senior is ${seniorName})`)

await go('#register')
ok('registration closed after the draw', (await text()).includes('สุ่มคู่ไปแล้ว'))

/* ── 5. junior ── */
await signIn('ปอนด์', '333333')
ok('junior sees the envelope', await waitFor(async () => !!(await page.$('.env'))))
await page.click('.env'); await sleep(1100)
const card = await page.$eval('.reveal', e => e.innerText).catch(() => '')
ok('junior card hides the senior', card.includes('???') && !card.includes(seniorName))
const myRev = await tryGet(`reveals/${pond}`)
ok('junior own reveal has no senior name or id', myRev !== 'denied' && !JSON.stringify(myRev).includes(seniorName) && !JSON.stringify(myRev).includes(seniorUid))
ok('junior: cannot read the senior\'s match', (await tryGet(`matches/${seniorUid}`)) === 'denied')
ok('junior: cannot read the senior\'s profile', (await tryGet(`users/${seniorUid}`)) === 'denied')
ok('junior: cannot read another junior\'s reveal', (await tryGet(`reveals/${otherJunior}`)) === 'denied')
ok('junior: cannot list matches', (await tryList('matches')) === 'denied')
const wrong = seniorName === 'ฟอร์ด' ? 'มายด์' : 'ฟอร์ด'
await page.type('#g-q', wrong.slice(0, 2)); await sleep(150)
await page.click('.guess__chips .chip'); await sleep(100); await page.click('.guess__send'); await sleep(600)
ok('junior guess is saved', (await text()).includes('เหลือ 2 ครั้ง'))
ok('the guess card says the reveal date', (await text()).includes('คำตอบจะเปิดวัน') && (await text()).includes('12 กุมภาพันธ์'))
ok('a spent guess is said in text', (await text()).includes('เดาแล้ว: ' + wrong))
await signOutStudent()

/* ── 6. senior ── */
await signIn(seniorName, seniorPin)
ok('senior sees the envelope', await waitFor(async () => !!(await page.$('.env'))))
await page.click('.env'); await sleep(1100)
const tabs = await page.$$('[role=tab]')
for (const t of tabs) { if ((await t.evaluate(e => e.innerText)).includes('ปอนด์')) await t.click() }
await sleep(200)
ok('senior sees ปอนด์ and the guess', (await text()).includes('ปอนด์') && (await text()).includes(wrong))
await page.type('#h-new', 'พี่ชอบชาเย็น')
await page.click('.hint-add button'); await sleep(700)
ok('senior adds a hint', (await text()).includes('พี่ชอบชาเย็น'))
ok('senior: cannot read a junior who is not theirs', (await tryGet(`reveals/${otherJunior}`)) === 'denied')
await signOutStudent()

/* ── 7. junior sees the new hint ── */
await signIn('ปอนด์', '333333')
await waitFor(async () => (await text()).includes('พี่ชอบชาเย็น'))
ok('junior sees the new hint with a badge', (await page.$$('.hint-new')).length === 1)
await signOutStudent()

/* ── 8. reveal day ── */
await adminIn()
await adminDo('เปิดวันเฉลย')
ok('admin opens reveal day', (await phase()).includes('วันเฉลย'))
await adminOut()
await signIn('ปอนด์', '333333')
// reveal day opens with its own envelope before the name
ok('reveal-day envelope shows first', await waitFor(async () => (await text()).includes('ชื่อพี่รหัสอยู่ในซองนี้')))
// the seal breaks and the name comes up on the letter; its button leads to the junior's page
await page.click('.rm__env'); await sleep(3300)
ok('the reveal letter names the senior', (await page.$eval('.rm__letter', e => e.innerText).catch(() => '')).includes(seniorName))
await page.click('.rm__go'); await sleep(900)
ok('junior now sees the senior name', await waitFor(async () => (await page.$eval('.reveal__name', e => e.innerText).catch(() => '')) === seniorName))
ok('the reveal lead does not repeat the name', !(await page.$eval('.page-head__lead', e => e.innerText)).includes(seniorName))
await page.screenshot({ path: process.env.SHOT || '/tmp/fb-reveal.png' })
await signOutStudent()

/* ── 8b. history: archive the year, people can see it, outsiders can't ── */
await adminIn()
await adminDo('บันทึกลงประวัติ')
ok('admin archives the year', (await page.$eval('.adm__next .btn--primary', e => e.innerText)).includes('เริ่มปี 2570'))
await adminOut()
ok('anonymous: cannot read history', (await tryList('history')) === 'denied')
await signIn('ปอนด์', '333333')
await waitFor(async () => page.url().endsWith('#me'))
await go('#history')
await page.type('#h-q', 'ปอนด์'); await sleep(300)
ok('signed-in student sees their line in history', (await page.$eval('.lin', e => e.innerText).catch(() => '')).includes(seniorName))
await waitFor(async () => !!(await page.$('.tl__more')))
await page.evaluate(() => document.querySelectorAll('.tl__more').forEach(b => b.click()))
await waitFor(async () => !!(await page.$('.tl__notes')))
const notesTxt = await page.$$eval('.tl__notes', n => n.map(x => x.innerText).join('\n'))
// the draw is random: check ปอนด์'s own line, then every line for ฟอร์ด's message
await page.$eval('#h-q', el => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, ''); el.dispatchEvent(new Event('input', { bubbles: true })) }); await sleep(300)
await page.evaluate(() => document.querySelectorAll('.tl__more').forEach(b => b.getAttribute('aria-expanded') === 'false' && b.click())); await sleep(300)
const allNotes = await page.$$eval('.tl__notes', n => n.map(x => x.innerText).join('\n'))
ok('history shows the messages people left for their pair', notesTxt.includes('ig ของน้อง') && allNotes.includes('ยินดีต้อนรับนะ'))
await go('#me')
await signOutStudent()

/* ── 9. Google accounts: nothing personal is stored, and a stranger's account sees nothing ── */
const dump2 = await page.evaluate(() => window.__fakeDb.dump())
ok('no email is stored in Firestore', !JSON.stringify(dump2).includes('@gmail.test'))
await signIn('', 'stranger')
// open round: off to register; closed round (here): it stays home and the card says the account is not in this round
ok('an unregistered Google account is sent to register or told it is not registered', page.url().endsWith('#register') || (await text()).includes('ไม่ได้ลงทะเบียน'))
// switching account asks first, and cancel keeps you signed in
await page.click('.btn-switch'); await waitFor(async () => !!(await page.$('.dlg')))
ok('switch account asks first and names the account', (await page.$eval('.dlg', d => d.innerText)).includes('stranger@gmail.test'))
await page.click('.dlg [data-cancel]'); await sleep(300)
ok('cancel keeps the same account', !(await page.$('.dlg')) && (await text()).includes('stranger@gmail.test'))
await pick(mail('stranger2'))
await page.click('.btn-switch'); await waitFor(async () => !!(await page.$('.dlg'))); await page.click('.dlg .btn--primary')
ok('confirm switches to the newly picked account', await waitFor(async () => (await text()).includes('stranger2@gmail.test')))
ok('stranger: cannot read matches', (await tryList('matches')) === 'denied')
ok('stranger: cannot read a junior\'s reveal', (await tryGet(`reveals/${pond}`)) === 'denied')
await go('')
await signOutStudent()

/* ── 10. a new year: the same nickname can register again ── */
await adminIn()
await adminDo('เริ่มปี')
ok('new year 2570 starts open', (await phase()).includes('เปิดรับลงทะเบียน'))
await adminOut()
ok('the same Google account registers again in the new year', (await register('ปอนด์', 'senior', '333333')) === null)
await signOutStudent()
await go('')
ok('home shows the new year', (await page.$eval('.hero-year', e => e.querySelector('.sr-only').textContent).catch(() => '')).includes('2570'))

/* ── 11. an admin adds another admin by Gmail; the supervisor can never be removed ── */
await adminIn()
const adminList = () => page.$$eval('.adm__admin-list li', ls => ls.map(l => ({ t: l.innerText, rm: !!l.querySelector('.link') })))
const row = (al, m) => al.find(a => a.t.includes(m))
const confirmDlg = async () => { await waitFor(async () => !!(await page.$('.dlg'))); await page.click('.dlg .btn--primary'); await sleep(800) }
let al = await adminList()
ok('admin list: supervisor first and marked, self without remove', al.length === 2 && al[0].t.includes('tampapaya2@gmail.com') && al[0].t.includes('ผู้ดูแลหลัก') && !al[0].rm && !row(al, 'admin@test.example').rm)
await page.type('#adm-mail', 'not-an-email')
ok('add button stays disabled for a bad email', await page.$eval('.adm__admin-add button[type=submit]', b => b.disabled))
await page.click('#adm-mail', { clickCount: 3 }); await page.type('#adm-mail', 'Second@gmail.test')
await page.click('.adm__admin-add button[type=submit]'); await confirmDlg()
al = await adminList()
ok('a second admin is added (stored lowercase)', al.length === 3 && row(al, 'second@gmail.test')?.rm)
ok('the stored admin doc has only who and when', JSON.stringify(Object.keys((await page.evaluate(() => window.__fakeDb.dump()))['admins/second@gmail.test'] || {}).sort()) === '["addedAt","addedBy"]')
ok('an admin cannot delete the supervisor even directly', (await page.evaluate(() => window.__fakeDb.quiet(() => window.__fakeDb.tryDelete('admins/tampapaya2@gmail.com')))) === 'denied')
await adminOut()
await go('#admin'); await pick('second@gmail.test'); await clickGoogle()
ok('the new admin can sign in', await waitFor(async () => !!(await page.$('.adm__next'))))
ok('admin emails are masked by default', (await page.$$('.adm__admin-list .mask')).length === 3)
await showAll()
await page.evaluate(() => [...document.querySelectorAll('.adm__admin-list li')].find(l => l.innerText.includes('admin@test.example')).querySelector('.link').click())
await confirmDlg()
al = await adminList()
ok('an admin can remove another admin', al.length === 2 && !row(al, 'admin@test.example') && !row(al, 'tampapaya2@gmail.com').rm)
await adminOut()
await go('#admin'); await pick('admin@test.example'); await clickGoogle(); await sleep(900)
ok('a removed admin is turned away', (await page.$eval('.a-err', e => e.innerText).catch(() => '')).includes('ไม่อยู่ในรายชื่อแอดมิน') && !(await page.$('.adm__next')))
await go('#admin'); await pick('tampapaya2@gmail.com'); await clickGoogle()
ok('the supervisor gets in without an admins doc', await waitFor(async () => !!(await page.$('.adm__next'))))
await adminOut()

ok('no permission errors or crashes in the app', appErrors.length === 0)
if (appErrors.length) console.log(appErrors.slice(0, 5))
await browser.close()
console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED')
process.exit(fails ? 1 : 0)
