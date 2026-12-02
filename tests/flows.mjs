// browser checks: npm i -D puppeteer-core, run `npx vite preview --port 4173`, then node tests/flows.mjs
import puppeteer from 'puppeteer-core';
// attacker ถอดรหัสเดียวกับที่โค้ดใช้ (พิสูจน์ว่า obfuscation ไม่ใช่ encryption) — คีย์อยู่ใน source อยู่แล้ว
const XK = 'rahat-match-2569';
const xored = str => { let o = ''; for (let i = 0; i < str.length; i++) o += String.fromCharCode(str.charCodeAt(i) ^ XK.charCodeAt(i % XK.length)); return o; };
const encv = v => btoa(unescape(encodeURIComponent(xored(String(v)))));
const decv = b => xored(decodeURIComponent(escape(atob(b))));

const B = 'http://localhost:4173/';
// WORLD=beach runs every check in the beach world (each new document starts with the world saved);
// SCHEME=dark runs them on a dark device
if (process.env.WORLD === 'beach' || process.env.SCHEME === 'dark') {
  const launch = puppeteer.launch.bind(puppeteer);
  puppeteer.launch = async o => { const br = await launch(o); const np = br.newPage.bind(br);
    br.newPage = async () => { const pg = await np();
      if (process.env.WORLD === 'beach') await pg.evaluateOnNewDocument(() => { try { localStorage.setItem('rm-world', 'beach'); } catch {} });
      if (process.env.SCHEME === 'dark') await pg.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]);
      return pg; }; return br; };
}
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--user-data-dir=/tmp/flows-chrome'] });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const text = () => page.evaluate(() => document.querySelector('main').innerText);
const ok = (name, cond) => console.log((cond ? 'PASS ' : 'FAIL ') + name);
const SHOTS = process.env.SHOTS || '/home/claude/rahat-v2/app/shots';
(await import('node:fs')).mkdirSync(SHOTS, { recursive: true });
const shot = n => page.screenshot({ path: `${SHOTS}/fix-${n}.png` });
await page.setViewport({ width: 1440, height: 900 });

// F2: the pinned "สามขั้น" section is no longer almost three screens of scrolling around a half-empty pin
await page.goto(B); await page.evaluate(() => localStorage.clear()); await page.goto(B); await sleep(900);
{
  const m = await page.evaluate(() => ({ vh: innerHeight, steps: document.querySelector('.sticky-steps').getBoundingClientRect().height, pin: document.querySelector('.sticky-steps__pin').getBoundingClientRect().height, vis: document.querySelector('.sticky-steps__visual').getBoundingClientRect().height }));
  ok('pinned steps scroll under 2 screens (was 2.8)', m.steps < m.vh * 2);
  ok('the pin fits its panel instead of the whole screen', m.pin <= 640 && m.pin - m.vis < 220);
}
// F4: logged out with registration open, the hero has one sign-in entry (its button), not a second Google card beside it
ok('logged-out home has no second Google card', !(await page.$('#signin')) && !(await page.$('.btn-google')));
// F8: the empty half is the sealed letter (decorative, desktop only)
ok('logged-out desktop hero shows the sealed letter', await page.$eval('.hero-letter', e => e.getAttribute('aria-hidden') === 'true' && e.getBoundingClientRect().width > 300 && e.innerText.includes('???')));
// F2: the nav register button takes the same one-tap path as the hero
await page.click('.nav__actions .btn--primary'); await sleep(900);
ok('nav register button also reaches the form in one tap', page.url().endsWith('#register') && !!(await page.$('#r-name')));
await page.evaluate(() => { localStorage.clear(); }); await page.goto(B); await page.reload(); await sleep(900);
// F6: one tap on the hero button signs in and lands on the form (step 2), not on a page whose only job is another Google button
ok('hero button explains it signs in', (await text()).includes('ลงทะเบียนไว้แล้วก็กดปุ่มนี้'));
await page.click('.hero-actions .btn--primary'); await sleep(900);
ok('one tap on the hero button reaches the form', page.url().endsWith('#register') && !!(await page.$('#r-name')));
await page.evaluate(() => { localStorage.clear(); });

// C1: senior with no juniors
await page.goto(B + '?demo=alone#me'); await sleep(700);
ok('senior without juniors shows empty state', (await text()).includes('รอบนี้ยังไม่มีน้อง'));
ok('the no-junior page is neutral, shows their own message and a way onward', !(await text()).includes('ถูกลบ') && (await text()).includes('ข้อความที่คุณฝากไว้') && (await page.$$eval('button', bs => bs.some(b => b.textContent.includes('ดูสายรหัสรุ่นก่อนๆ')))));
await shot('alone');

// envelope first, then the senior page
await page.goto(B + '?demo=senior#me'); await sleep(600);
ok('senior sees the envelope first', !!(await page.$('.env')));
await shot('envelope');
await page.click('.env'); await sleep(1100);
ok('envelope opens to the junior card', (await text()).includes('น้องรหัสของคุณ'));
ok('hints card names the junior it belongs to', (await text()).includes('คำใบ้ที่ส่งให้ปอนด์') && (await text()).includes('เลือกดูทีละคน'));
ok('senior sees what the junior guessed', (await text()).includes('ปอนด์เดาว่าเป็นใคร') && (await text()).includes('มายด์'));
ok('hint ideas wait behind a disclosure', !(await page.$eval('.hint-ideas', d => d.open)));
await page.click('.hint-ideas summary'); await page.click('.ideas .chip'); await sleep(100);
ok('idea chip fills the hint box', (await page.$eval('#h-new', i => i.value)).startsWith('พี่ชอบกิน'));
await page.$eval('#h-new', i => { i.value = ''; });
await page.evaluate(() => { const i = document.getElementById('h-new'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, ''); i.dispatchEvent(new Event('input', { bubbles: true })); });
await shot('senior');
// C3: reload on #me keeps the user there (envelope already opened)
await page.goto(B + '#me'); await sleep(700);
ok('reload on #me stays on my page', page.url().endsWith('#me') && (await text()).includes('น้องรหัสของคุณ'));

// hint drafts per junior + busy guard
await page.type('#h-new', 'ร่างของปอนด์');
ok('junior tabs sit right above the cards they switch', await page.evaluate(() => document.querySelector('.tabs-row').nextElementSibling.id === 'junior-panel'));
// one look: the senior page opens on the navy head with a name badge, and the junior's guesses live on the junior's card
ok('senior page has the navy head and a name badge', await page.evaluate(() => !!document.querySelector('.page-head h1') && document.querySelector('.name-badge').textContent === 'พี่รหัส · ฟอร์ด'));
ok('the junior\'s guesses sit on the junior\'s card', await page.evaluate(() => !!document.querySelector('.reveal .reveal__guessed') && !document.querySelector('.card.guessed')));
ok('in-place buttons carry no forward chevron', await page.$eval('.hint-add button[type=submit]', b => getComputedStyle(b, '::after').content === 'none'));
await page.focus('[role=tab][aria-selected=true]'); await page.keyboard.press('ArrowRight'); await sleep(150);
ok('arrow key moves to the next junior and focuses it', await page.evaluate(() => document.activeElement.getAttribute('role') === 'tab' && document.activeElement.getAttribute('aria-selected') === 'true' && document.activeElement.textContent === 'มีน'));
ok('the panel is labelled by its tab', await page.evaluate(() => document.querySelector('#junior-panel').getAttribute('aria-labelledby') === document.activeElement.id));
ok('hint draft does not leak to other junior', await page.$eval('#h-new', i => i.value) === '');
await page.type('#h-new', 'คำใบ้มีน');
await page.click('.hint-add button'); await page.click('.hint-add button').catch(() => {}); await sleep(500);
ok('double tap adds hint once', (await text()).split('คำใบ้มีน').length - 1 === 1);

// a delete can be undone, and only goes through after the undo window
const hintCount = () => page.$$eval('.hint-rows > li', l => l.length);
const before = await hintCount();
await page.click('.hint-rows > li:last-child .text-btn'); await sleep(150);
ok('delete hides the hint and offers undo', (await hintCount()) === before - 1 && !!(await page.$('.hint-undo__btn')));
await page.click('.hint-undo__btn'); await sleep(150);
ok('undo brings the hint back', (await hintCount()) === before && (await text()).includes('คำใบ้มีน'));
await sleep(5300);
ok('undone hint stays after the window', (await hintCount()) === before);
await page.click('.hint-rows > li:last-child .text-btn'); await sleep(5400);
ok('delete goes through after the window', (await hintCount()) === before - 1 && !(await text()).includes('คำใบ้มีน') && !(await page.$('.hint-undo__btn')));

// H6: sign-out on matched screen, mobile toggle
ok('matched senior has sign-out', await page.evaluate(() => document.body.innerText.includes('ออกจากระบบ')));
await page.setViewport({ width: 390, height: 844 }); await sleep(200);
ok('menu toggle visible on phone', await page.$eval('.nav__toggle', b => getComputedStyle(b).display !== 'none'));
// the kit's nav script loads after React paints; retry the tap until it is wired
ok('menu opens', await (async () => { for (let i = 0; i < 10; i++) { await page.click('.nav__toggle'); await sleep(250); if (await page.$eval('.nav', n => n.classList.contains('is-open'))) return true; } return false; })());
await shot('menu-390');
await page.click('.nav__toggle'); await sleep(200);
ok('sign-out on phones is a quiet text button, not a full-width bar', await page.$eval('.me-out__btn', b => b.classList.contains('text-btn') && b.getBoundingClientRect().width < 200));
// phones, logged out: the sealed letter fills the navy under the button, and each step shows its small picture
await page.evaluate(() => localStorage.clear()); await page.goto(B); await page.reload(); await sleep(900);
ok('phone hero shows a small sealed letter under the button', await page.$eval('.hero-letter', e => { const r = e.getBoundingClientRect(), b = document.querySelector('.hero-actions').getBoundingClientRect(); return r.width > 150 && r.top > b.bottom; }));
ok('phone steps show their pictures', (await page.$$eval('.sticky-steps__mini', m => m.filter(x => x.getBoundingClientRect().height > 40).length)) === 3);
ok('the statement is solid text with its key phrase marked', await page.$eval('.statement__text', p => !p.querySelector('span') && p.querySelector('mark').textContent === 'แต่ไม่เห็นชื่อพี่'));
await page.setViewport({ width: 1440, height: 900 });

// C2: register copy per role + H4: Enter on focused submit registers once
await page.evaluate(() => { localStorage.clear(); });
await page.goto(B + '#register'); await page.reload(); await sleep(600);
ok('register starts with Google', !!(await page.$('.btn-google')) && !(await page.$('#r-name')));
await page.click('.btn-google'); await sleep(600);
ok('a new Google account gets the form', !!(await page.$('#r-name')) && (await text()).includes('gmail.example'));
ok('register has no role picked', await page.$$eval('.role input', r => r.every(x => !x.checked)));
await page.type('#r-name', 'ไม่เลือก'); await page.click('form button[type=submit]'); await sleep(300);
ok('register without a role asks for one', (await text()).includes('เลือกก่อนว่าเป็นพี่รหัสหรือน้องรหัส') && page.url().endsWith('#register'));
await page.evaluate(() => { const i = document.getElementById('r-name'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, ''); i.dispatchEvent(new Event('input', { bubbles: true })); });
const toRgb = `(c => { const x = document.createElement('canvas').getContext('2d'); x.fillStyle = '#000'; x.fillStyle = c; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3); })`;
const isRed = (sel, pseudo = null) => page.evaluate(([f, sel, pseudo]) => { const e = document.querySelector(sel); const c = (pseudo ? getComputedStyle(e, pseudo).backgroundColor : getComputedStyle(e).color); const [r, g, b] = eval(f)(c); return r > g + 60 && r > b + 60; }, [toRgb, sel, pseudo]);
ok('role error is red, not body text colour', await isRed('.roles__err'));
await page.click('.role input[value=senior]'); await sleep(100);
await page.click('form button[type=submit]'); await sleep(300);   // role chosen, name empty
ok('name error is red with a 2px border and a red badge', (await isRed('#r-name-err')) && (await isRed('#r-name-err', '::before')) && await page.$eval('#r-name', i => getComputedStyle(i).borderTopWidth === '2px'));
ok('register warns that nickname and role are permanent, and the button names the role', (await text()).includes('ชื่อเล่นและบทบาทแก้เองไม่ได้หลังลงทะเบียน') && (await page.$eval('form button[type=submit]', b => b.innerText)).includes('ลงทะเบียนเป็นพี่รหัส'));
const senCopy = await text();
ok('senior is told not to reveal identity', senCopy.includes('อย่าใส่ชื่อ'));
await shot('register-senior');
await page.type('#r-name', 'ทดสอบ');
await page.focus('form button[type=submit]'); await page.keyboard.press('Enter'); await page.keyboard.press('Enter'); await sleep(900);
const after = JSON.parse(decv(await page.evaluate(() => localStorage.getItem('rm2-s')))).users.filter(u => u.name === 'ทดสอบ').length;
ok('Enter on focused submit registers exactly once', after === 1);
ok('lands on my page after register', page.url().endsWith('#me'));
// the waiting page is a ticket: who you are, the counts, what happens next; editing waits behind a toggle
ok('waiting page shows the registration ticket', await page.evaluate(() => { const t = document.querySelector('.ticket')?.innerText || ''; return t.includes('อยู่ในรายชื่อปี') && t.includes('พี่รหัส') && t.includes('ทดสอบ') && t.includes('ขั้นต่อไป'); }));
ok('editing the message and song waits behind a toggle', await page.$eval('.edit-box', d => !d.open));
await page.click('.edit-box summary'); await sleep(200);
await page.type('#m-song', 'http://bad.example'); await page.click('form button[type=submit]'); await sleep(300);
ok('a bad song link shows an error and keeps focus on it', !!(await page.$('#m-song-err')) && await page.evaluate(() => document.activeElement.id === 'm-song'));
await page.click('#m-song', { clickCount: 3 }); await page.type('#m-song', 'https://open.spotify.com/track/abc123');
await page.click('form button[type=submit]'); await sleep(500);
ok('the song link is saved before the draw', (await text()).includes('บันทึกแล้ว') && JSON.parse(decv(await page.evaluate(() => localStorage.getItem('rm2-s')))).users.find(u => u.name === 'ทดสอบ')?.song?.url === 'https://open.spotify.com/track/abc123');
ok('the page says nickname and role are the admin\'s to fix', (await text()).includes('ชื่อเล่นกับบทบาทแก้เองไม่ได้'));

// back gesture goes to previous screen, not out of the app
await page.goBack(); await sleep(400);
ok('back goes to register, not out of app', page.url().includes('localhost:4173') && page.url().endsWith('#register'));

// signing out and back in with the same Google account lands on my page
ok('a registered account on #register is pointed to its page', (await text()).includes('ลงทะเบียนแล้ว'));
await page.goto(B + '#me'); await sleep(700);
await page.evaluate(() => [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'ออกจากระบบ').click()); await sleep(400);
await page.goto(B); await sleep(500);
await page.click('.hero-actions .btn--primary'); await sleep(900);   // F6: a returning student signs back in with the same hero button
ok('the same account signs back in to my page', page.url().endsWith('#me') && (await text()).includes('ทดสอบ'));
await page.goto(B); await sleep(900);
ok('sign-out on the home card is readable', await page.$eval('.hero-side .btn--secondary', b => { const c = getComputedStyle(b); return b.innerText.includes('ออกจากระบบ') && c.color !== 'rgb(255, 255, 255)'; }));


// H5: skip link focuses main without leaving the screen
await page.goto(B + '#register'); await page.reload(); await sleep(500);
await page.keyboard.press('Tab'); await page.keyboard.press('Enter'); await sleep(200);
ok('skip link keeps the screen', page.url().endsWith('#register') && await page.evaluate(() => document.activeElement.id === 'main'));

// junior: envelope, new-hint badge, guessing
await page.goto(B + '?demo=junior#me'); await page.reload(); await sleep(700);
await page.click('.env'); await sleep(1100);
ok('junior sees new hint badges on first open', (await page.$$('.hint-new')).length === 2);
ok('junior already guessed once', (await text()).includes('เหลือ 2 ครั้ง'));
ok('guess list shows no names until something is typed', !(await page.$('.guess__chips .chip')) && (await text()).includes('ตัวอักษรแรกของชื่อพี่'));
await page.type('#g-q', 'zzz'); await sleep(100);
ok('a name that is not there says what to try', (await text()).includes('ไม่พบ “zzz” ในรายชื่อพี่') && (await text()).includes('ลองพิมพ์แค่ตัวอักษรแรก') && !(await text()).includes('ยังไม่ได้ลงทะเบียน'));
await page.click('#g-q', { clickCount: 3 }); await page.type('#g-q', 'ฟอ'); await sleep(100);
ok('guess chips are plain buttons in a group', await page.$eval('.guess__chips', g => g.getAttribute('role') === 'group' && ![...g.querySelectorAll('[role=listitem]')].length));
await page.click('.guess__chips .chip'); await sleep(100);
ok('the picked name is an outline with a check, unlike the solid confirm', await page.evaluate(() => {
  const c = document.querySelector('.guess__chips .chip.is-on'), s = document.querySelector('.guess__send');
  return !!c.querySelector('.chip__check') && getComputedStyle(c).backgroundColor !== getComputedStyle(s).backgroundColor;
}));
await page.click('.guess__send'); await sleep(400);
ok('guess is recorded', (await text()).includes('เหลือ 1 ครั้ง'));
ok('a spent guess is said in text, in a live region', await page.$eval('.guess__said', e => e.innerText.includes('เดาแล้ว: ฟอร์ด เหลืออีก 1 ครั้ง') && !!e.closest('[role=status]')));
await shot('junior');
await page.goto(B + '#me'); await page.reload(); await sleep(700);
ok('badges gone on next visit', (await page.$$('.hint-new')).length === 0);

// admin dashboard
await page.setViewport({ width: 1440, height: 900 });
await page.goto(B + '?demo=admin#admin'); await sleep(700);
ok('stepper shows the current phase', (await page.$eval('.stepper .is-now', e => e.innerText)).includes('สุ่มคู่แล้ว'));
ok('pairs tab opens first after a match', !!(await page.$('.pairs .pair')));
// F4: the admin sets the reveal date; it is stored and said back
await page.$eval('#adm-date', el => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, '2027-02-12'); el.dispatchEvent(new Event('input', { bubbles: true })); }); await sleep(100);
await page.click('.adm__date button[type=submit]'); await sleep(500);
ok('admin can set the reveal date', JSON.parse(decv(await page.evaluate(() => localStorage.getItem('rm2-s')))).revealAt === '2027-02-12' && (await page.$eval('#adm-date-note', e => e.innerText)).includes('12 กุมภาพันธ์'));
// the console: the reveal date sits in the next-step card; the numbers are one strip, the next step's button beside its words
ok('reveal date sits in the next-step card', await page.evaluate(() => !!document.querySelector('.adm__next .adm__date')));
ok('stats are one strip, not four tall tiles', await page.evaluate(() => { const cells = [...document.querySelectorAll('.adm__stats > .card')]; const tops = new Set(cells.map(c => Math.round(c.getBoundingClientRect().top))); return tops.size === 1 && cells.every(c => c.getBoundingClientRect().height < 140); }));
ok('next step: the primary button sits level with its words', await page.evaluate(() => { const t = document.querySelector('.adm__next-t').getBoundingClientRect(), b = document.querySelector('.adm__next .btn--primary').getBoundingClientRect(); return b.top < t.bottom + 40 && b.left > t.right; }));
// hide mode: on by default, no real names in the page until revealed
const pairsTxt = () => page.$eval('.pairs', e => e.innerText);
ok('hide mode is on by default', await page.$eval('.hide-switch', b => b.getAttribute('aria-checked') === 'true'));
ok('names and matches are masked', (await page.$$('.pairs .mask')).length > 0 && !(await pairsTxt()).includes('ฟอร์ด') && !(await page.content()).includes('ฟอร์ด'));
await shot('admin-hidden');
await page.click('.pairs .pair .peek'); await sleep(150);
ok('one pair can be revealed on its own', (await page.$$eval('.pairs .pair', ps => ps.map(p => !p.querySelector('.mask')))).filter(Boolean).length === 1);
await page.click('.pairs .pair .peek'); await sleep(150);
ok('and hidden again', (await page.$$eval('.pairs .pair', ps => ps.filter(p => !p.querySelector('.mask')).length)) === 0);
await page.click('.hide-switch'); await sleep(150);
ok('global switch shows everything', (await page.$$('.mask')).length === 0 && (await pairsTxt()).includes('ฟอร์ด'));
await page.click('.pairs .pair .peek'); await sleep(150);
ok('with hide off, one pair can still be hidden', (await page.$$('.pairs .pair .mask')).length > 0);
await page.click('.pairs .pair .peek'); await sleep(150);
await shot('admin-pairs');
await page.click('.adm__tab:nth-child(2)'); await sleep(200);
await page.type('#p-q', 'กัปตัน'); await sleep(150);
ok('search filters the list', (await page.$$('.plist > li')).length === 1);
await page.click('.plist__main'); await sleep(200);
await page.click('.plist__more .btn--danger'); await sleep(250);
const dlg = await page.$eval('.dlg__box', e => e.innerText);
ok('delete asks first and names who is left alone', dlg.includes('ลบ กัปตัน?') && dlg.includes('ต้นน้ำ จะไม่มีคู่'));
ok('dialog takes the focus', await page.evaluate(() => document.activeElement.hasAttribute('data-cancel')));
await page.keyboard.press('Escape'); await sleep(200);
ok('Esc closes and keeps the user', !(await page.$('.dlg')) && (await text()).includes('กัปตัน'));
await shot('admin-people');
// hide mode on: the delete dialog must not print the names the rows are hiding
await page.click('.hide-switch'); await sleep(150);
await page.click('.plist__more .btn--danger'); await sleep(250);
{ const d2 = await page.$eval('.dlg__box', e => e.innerText); ok('hidden delete dialog shows no names', !d2.includes('กัปตัน') && !d2.includes('ต้นน้ำ') && d2.includes('อีก 1 คน')); }
await page.keyboard.press('Escape'); await sleep(200);
await page.click('.hide-switch'); await sleep(150);
await page.setViewport({ width: 390, height: 844 }); await sleep(200);   // re-match on a phone: the draw must come on screen
await page.evaluate(() => scrollTo(0, 0)); await sleep(100);
await page.click('.adm__more > summary'); await sleep(100); await page.click('.adm__more .adm__danger'); await sleep(200);   // ตัวเลือกอื่น → สุ่มใหม่
await page.click('.dlg .btn--primary'); await sleep(650);
ok('shuffle board shuffles first', !!(await page.$('.shuffle li:not(.is-set)')));
await sleep(500);
ok('the draw scrolls on screen on a phone', await page.$eval('.adm__draw', e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight * 0.5; }));
ok('draw rows fit the phone width', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.shuffle__rows li')].every(l => l.getBoundingClientRect().right <= innerWidth)));
await shot('admin-draw-390');
await sleep(1400);
ok('shuffle board shows pairs', !!(await page.$('.shuffle .is-set')));
ok('re-match note reports result', (await text()).includes('สุ่มคู่แล้ว'));
const hints = JSON.parse(decv(await page.evaluate(() => localStorage.getItem('rm2-s')))).users.every(u => Object.keys(u.hints).length === 0);
ok('re-match clears hints', hints);
await page.setViewport({ width: 1440, height: 900 }); await sleep(200);
await page.evaluate(() => document.querySelector('.adm__next .btn--primary').click()); await sleep(300);   // เปิดวันเฉลย
await page.click('.dlg .btn--primary'); await sleep(500);
ok('reveal moves the stepper', (await page.$eval('.stepper .is-now', e => e.innerText)).includes('วันเฉลย'));
await page.setViewport({ width: 390, height: 844 }); await sleep(300);
await page.evaluate(() => scrollTo(0, 0)); await sleep(200);
await shot('admin-390');
await page.setViewport({ width: 1440, height: 900 });

// history: archive after reveal, see the year and the สายรหัส chain, then start the next year
await page.setViewport({ width: 1440, height: 900 });
await page.goto(B); await page.evaluate(() => localStorage.clear());
await page.goto(B + '?demo=admin#admin'); await sleep(700);
await page.evaluate(() => document.querySelector('.adm__next .btn--primary').click()); await sleep(250);   // เปิดวันเฉลย
await page.click('.dlg .btn--primary'); await sleep(700);
await page.evaluate(() => document.querySelector('.adm__next .btn--primary').click()); await sleep(250);   // บันทึกลงประวัติ
ok('archive asks first', (await page.$eval('.dlg__q', e => e.innerText)).includes('บันทึกคู่ปี 2569'));
await page.click('.dlg .btn--primary'); await sleep(700);
ok('admin offers the next year', (await page.$eval('.adm__next .btn--primary', e => e.innerText)).includes('เริ่มปี 2570'));
await page.evaluate(() => [...document.querySelectorAll('.adm__next button')].find(b => b.textContent.includes('ดูประวัติ')).click()); await sleep(600);
ok('history shows family trees across 2567–2569', (await page.$$('.ft')).length >= 2 && (await page.$eval('.hist-hero__facts', e => e.innerText)).includes('3 ปี'));
const tree = await page.$$eval('.ft', fs => fs.map(f => f.innerText));
ok('a line runs from its root down through later years', tree.some(t => t.includes('โอ๊ต') && t.includes('บีม') && t.includes('ฟอร์ด') && t.includes('ปอนด์')));
ok('root is marked as the start of the line', await page.$$eval('.ft__node--root', ns => ns.some(n => n.innerText.includes('โอ๊ต') && n.innerText.includes('ต้นสาย'))));
await shot('history-tree');
await page.evaluate(() => document.querySelectorAll('.tl__more').forEach(b => b.click())); await sleep(300);
const notesTxt = await page.$$eval('.tl__notes', n => n.map(x => x.innerText).join('\n'));
ok('history shows messages and songs left for each pair', notesTxt.includes('ยินดีต้อนรับสู่สายวิทย์-คณิต') && notesTxt.includes('เพลงโปรดของพี่') && notesTxt.includes('ฟอร์ด (พี่)'));
await page.type('#h-q', 'ฟอร์ด'); await sleep(300);
const line = await page.$eval('.lin', e => e.innerText).catch(() => '');
ok('lineage goes up two years and down to this year', line.includes('โอ๊ต') && line.includes('บีม') && line.includes('ปอนด์') && line.includes('มีน'));
ok('search keeps only the matching line and highlights the name', (await page.$$('.ft')).length === 1 && (await page.$$('.ft__node.is-me')).length === 1);
// F19: the matching tree is visible right after the search, without scrolling
ok('the matching tree is visible right after a search', await page.waitForFunction(() => getComputedStyle(document.querySelector('.ft')).opacity === '1', { timeout: 2000 }).then(() => true, () => false));
// F1: part of a name lists the matches as choices instead of "ไม่พบ"
await page.click('#h-q', { clickCount: 3 }); await page.type('#h-q', 'ฟอ'); await sleep(300);
ok('a partial name lists matching names', !(await text()).includes('ไม่พบ') && (await page.$$eval('.hist-picks .lin__node', b => b.map(x => x.innerText))).includes('ฟอร์ด'));
await page.click('.hist-picks .lin__node'); await sleep(300);
ok('picking a match opens its line', (await page.$eval('.lin', e => e.innerText).catch(() => '')).includes('ปอนด์'));
await page.$eval('#h-q', el => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, ''); el.dispatchEvent(new Event('input', { bubbles: true })); });
await page.type('#h-q', 'zzz'); await sleep(200);
ok('nothing matching still says so', (await text()).includes('ไม่พบ "zzz" ในประวัติ'));
await shot('history');
await page.goto(B + '#admin'); await page.reload(); await sleep(700);
await page.click('.btn-google'); await sleep(900);
await page.evaluate(() => document.querySelector('.adm__next .btn--primary').click()); await sleep(250);   // เริ่มปี 2570
await page.click('.dlg .btn--primary'); await sleep(800);
ok('new year starts empty at 2570', (await page.$eval('.adm__title', e => e.querySelector('.sr-only').textContent)).includes('2570') && (await page.$eval('.stepper .is-now', e => e.innerText)).includes('เปิดรับ'));
// import a finished year from the old site: raw old document → history; nothing registered yet, so the open year moves on
await page.goto(B + '#admin'); await page.reload(); await sleep(700);
await page.click('.btn-google').catch(() => {}); await sleep(600);
await page.evaluate(() => [...document.querySelectorAll('.adm__import .link')].find(b => b.textContent.includes('นำเข้า')).click()); await sleep(200);
const oldDoc = { users: [{ id: 's1', name: 'พี่เก่า', role: 'senior', pinHash: 'zzz' }, { id: 'j1', name: 'น้องเก่า', role: 'junior' }], matches: { s1: 'j1', j1: 's1' } };
await page.$eval('#imp-text', (el, v) => { const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set; set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); }, JSON.stringify(oldDoc));
await page.$eval('#imp-year', el => { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(el, '2570'); el.dispatchEvent(new Event('input', { bubbles: true })); });
await sleep(200);
ok('import previews what it found', (await text()).includes('พบ 1 สาย · 2 คน'));
await page.evaluate(() => [...document.querySelectorAll('.adm__import .btn--primary')][0].click()); await sleep(250);
await page.click('.dlg .btn--primary'); await sleep(800);
ok('import moves the open year on', (await page.$eval('.adm__title', e => e.querySelector('.sr-only').textContent)).includes('2571'));
ok('imported data has no PIN hash', !JSON.stringify(JSON.parse(decv(await page.evaluate(() => localStorage.getItem('rm2-s')))).history[2570]).includes('zzz'));
await page.goto(B + '#history'); await page.reload(); await sleep(600);
ok('imported year shows in history', (await text()).includes('พี่เก่า') && (await text()).includes('น้องเก่า'));
await page.goto(B + '#history'); await page.reload(); await sleep(600);
ok('history survives the new year', (await text()).includes('2569'));

ok('no page errors', errors.length === 0); if (errors.length) console.log(errors);
await browser.close();

// reveal day: admin opens it, junior sees the name and the verdict on guesses
{
  const b2 = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--user-data-dir=/tmp/flows-chrome2'] });
  const p = await b2.newPage(); await p.setViewport({ width: 390, height: 844 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(B + '?demo=junior#me'); await p.reload(); await sleep(600);
  { const db = JSON.parse(decv(await p.evaluate(() => localStorage.getItem('rm2-s')))); db.revealed = true; db.guesses = { u4: ['มายด์', 'ฟอร์ด'] }; await p.evaluate(v => localStorage.setItem('rm2-s', v), encv(JSON.stringify(db))); }
  await p.goto(B + '#me'); await p.reload(); await sleep(600);
  // reveal day's moment comes first, even for a junior who never opened the first envelope (critique F7)
  ok('reveal day opens on the sealed letter, not the ordinary gate', !!(await p.$('.rm__env')) && !(await p.$('.env')) && (await p.evaluate(() => document.querySelector('main').innerText)).includes('วันเฉลยมาแล้ว'));
  await p.click('.rm__env'); await sleep(3300);
  ok('the seal breaks and the letter names the senior with a stamp for the guess', await p.evaluate(() => { const l = document.querySelector('.rm__letter'); return getComputedStyle(l).visibility === 'visible' && l.innerText.includes('ฟอร์ด') && l.querySelector('.rm__stamp')?.innerText.includes('เดาถูกครั้งที่ 2'); }));
  ok('focus moves to the letter when the moment ends', await p.evaluate(() => document.activeElement?.classList.contains('rm__letter')));
  await p.click('.rm__go'); await sleep(700);
  const t = await p.evaluate(() => document.querySelector('main').innerText);
  // F5: the card gives the name; the lead says how the guessing went instead of spoiling the card
  const lead = await p.$eval('.page-head__lead', e => e.innerText);
  ok('reveal day shows the senior name in the card', (await p.$eval('.reveal__name', e => e.innerText)) === 'ฟอร์ด');
  ok('reveal lead does not spoil the name and says how the guessing went', !lead.includes('ฟอร์ด') && lead.includes('เดาถูกในครั้งที่ 2'));
  // F13: a wrong guess strikes only the name, not "ไม่ใช่"
  ok('a wrong guess strikes only the name', await p.$eval('.guess__list .is-wrong', li => getComputedStyle(li).textDecorationLine === 'none' && getComputedStyle(li.querySelector('.guess__name')).textDecorationLine === 'line-through' && li.innerText.includes('ไม่ใช่')));
  ok('right guess is marked', !!(await p.$('.guess__list .is-right')));
  await p.screenshot({ path: `${SHOTS}/fix-reveal-390.png`, fullPage: true });
  // the senior's reveal day: no more hints to write, the hints stay as a record (critique F4)
  await p.evaluate(v => localStorage.setItem('rm2-k', v), encv('u1'));
  await p.goto(B + '#me'); await p.reload(); await sleep(600);
  ok('the senior gate on reveal day says so', (await p.evaluate(() => document.querySelector('main').innerText)).includes('วันเฉลยมาแล้ว'));
  if (await p.$('.env')) { await p.click('.env'); await sleep(1200); }
  ok('reveal day: the senior page has no add-hint form or delete buttons', !(await p.$('#h-new')) && !(await p.$('.hint-rows .text-btn')) && (await p.$$('.hint-rows li')).length > 0);
  ok('no page errors (reveal)', errs.length === 0); if (errs.length) console.log(errs);
  await b2.close();
}

// light / dark: follows the device until the visitor picks; picking the device's own mode clears the choice;
// the theme is set before first paint; on phones the toggle is a labelled row in the menu
{
  const b3 = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--user-data-dir=/tmp/flows-chrome3'] });
  const p = await b3.newPage(); await p.setViewport({ width: 1440, height: 900 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.evaluateOnNewDocument(() => { new MutationObserver((m, o) => { if (document.body) { window.__atBody = document.documentElement.dataset.theme; o.disconnect(); } }).observe(document, { childList: true, subtree: true }); });
  const theme = () => p.evaluate(() => ({ t: document.documentElement.dataset.theme, tone: document.documentElement.dataset.tone, saved: localStorage.getItem('rm-theme'), meta: document.querySelector('meta[name=theme-color]').content, bg: getComputedStyle(document.body).backgroundColor }));
  await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]);
  await p.goto(B); await p.evaluate(() => localStorage.clear()); await p.reload(); await sleep(700);
  ok('light device: the page is light and nothing is saved', (await theme()).t === 'light' && (await theme()).saved === null);
  await p.click('.theme-btn'); await sleep(500);
  let s = await theme();
  ok('the toggle turns the page dark and remembers it', s.t === 'dark' && s.tone === 'dark' && s.saved === 'dark' && s.meta === '#070f26' && s.bg === (process.env.WORLD === 'beach' ? 'rgb(11, 31, 75)' : 'rgb(7, 15, 38)'));   // the beach night is the school navy
  await p.reload(); await sleep(700);
  ok('a reload keeps dark from the first paint', (await p.evaluate(() => window.__atBody)) === 'dark' && (await theme()).t === 'dark');
  await p.click('.theme-btn'); await sleep(500);
  s = await theme();
  ok('choosing the device mode again clears the choice', s.t === 'light' && s.saved === null && s.meta === '#0b1f4b');
  await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]); await sleep(200);
  ok('with no choice the page follows the device live', (await theme()).t === 'dark');
  await p.reload(); await sleep(700);
  ok('dark device: dark from the first paint', (await p.evaluate(() => window.__atBody)) === 'dark');
  await p.setViewport({ width: 390, height: 844 }); await sleep(300);
  for (let i = 0; i < 10 && !(await p.$eval('.nav', n => n.classList.contains('is-open'))); i++) { await p.click('.nav__toggle'); await sleep(250); }
  const row = await p.$eval('.theme-btn', b => ({ h: b.getBoundingClientRect().height, text: b.innerText.trim() }));
  ok('phone menu: the toggle is a labelled row', row.h >= 44 && row.text === 'โหมดสว่าง');
  ok('no page errors (theme)', errs.length === 0); if (errs.length) console.log(errs);
  await b3.close();
}

// home's flight: on wide screens the hero letter flies down while the page scrolls toward the steps stage,
// not at the top, not once the stage is pinned, never with reduced motion; the hero letter keeps its ??? text
{
  const b4 = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--user-data-dir=/tmp/flows-chrome4'] });
  const p = await b4.newPage(); await p.setViewport({ width: 1440, height: 900 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(B); await p.evaluate(() => localStorage.clear()); await p.reload(); await sleep(900);
  const state = () => p.evaluate(() => ({ on: document.documentElement.classList.contains('flight-on'), vis: getComputedStyle(document.querySelector('.flight')).visibility }));
  const endY = await p.evaluate(() => document.querySelector('.how-sec .sticky-steps').getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(document.querySelector('.how-sec .sticky-steps__pin')).top));
  ok('flight: resting at the top of the page', !(await state()).on);
  await p.evaluate(y => scrollTo(0, y), Math.round(endY / 2)); await sleep(300);
  ok('flight: the letter is in the air halfway down', (await state()).on && (await state()).vis === 'visible');
  ok('flight: the hero letter still reads ??? while it steps aside', await p.$eval('.hero-letter', e => e.innerText.includes('???')));
  await p.evaluate(y => scrollTo(0, y), Math.round(endY + 200)); await sleep(300);
  ok('flight: landed once the stage pins', !(await state()).on && (await state()).vis === 'hidden');
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await p.evaluate(y => scrollTo(0, y), Math.round(endY / 2)); await sleep(300);
  ok('flight: nothing flies with reduced motion', !(await state()).on);
  ok('no page errors (flight)', errs.length === 0); if (errs.length) console.log(errs);
  await b4.close();
}

// third critique: the new behaviour, driven with seeded data (the demo alone has too few people to show it)
{
  const b5 = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--user-data-dir=/tmp/flows-chrome5'] });
  const p = await b5.newPage(); await p.setViewport({ width: 1440, height: 900 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const getDb = async () => JSON.parse(decv(await p.evaluate(() => localStorage.getItem('rm2-s'))));
  const setDb = async db => p.evaluate(v => localStorage.setItem('rm2-s', v), encv(JSON.stringify(db)));

  // senior with two juniors: a dot on the tab of a junior who guessed; one hint can go to both (F11, F10)
  await p.goto(B + '?demo=senior#me'); await p.reload(); await sleep(600);
  { const db = await getDb(); db.guesses.u7 = ['ฟอร์ด']; await setDb(db); }
  await p.goto(B + '#me'); await p.reload(); await sleep(600);
  if (await p.$('.env')) { await p.click('.env'); await sleep(1200); }
  const dots = () => p.$$eval('.tab', ts => ts.map(t => !!t.querySelector('.tab__dot')));
  ok('a junior who guessed gets a dot on their tab', JSON.stringify(await dots()) === '[false,true]');
  await p.click('.tab:nth-child(2)'); await sleep(300); await p.click('.tab:nth-child(1)'); await sleep(300);
  ok('the dot goes once that junior has been looked at', JSON.stringify(await dots()) === '[false,false]');
  await p.click('.check-row input'); await p.type('#h-new', 'ส่งให้ทั้งสองคน'); await p.click('.hint-add button[type=submit]'); await sleep(700);
  { const db = await getDb(); const h = db.users.find(u => u.id === 'u1').hints; ok('one hint goes to every junior when asked', (h.u4 || []).includes('ส่งให้ทั้งสองคน') && (h.u7 || []).includes('ส่งให้ทั้งสองคน')); }

  // junior with many seniors: names that start with the letter first, and the cut list says how many are left (F3); Enter picks, never spends (F24)
  await p.goto(B + '?demo=junior#me'); await p.reload(); await sleep(600);
  { const db = await getDb(); ['ฟ้า', 'ฟาง', 'ฟลุ๊ค', 'ฟิล์ม', 'ฟักทอง', 'ฟีฟ่า', 'ฟ้าใส', 'ฟาร์ม', 'กอฟ'].forEach((n, i) => db.users.push({ id: 'x' + i, name: n, role: 'senior', message: '', song: null, hints: {} })); await setDb(db); }
  await p.goto(B + '#me'); await p.reload(); await sleep(600);
  if (await p.$('.env')) { await p.click('.env'); await sleep(1200); }
  await p.type('#g-q', 'ฟ'); await sleep(200);
  const chips = await p.$$eval('.guess__chips .chip', c => c.map(x => x.innerText.trim()));
  ok('six names show, the ones starting with the letter first', chips.length === 6 && chips.every(n => n.startsWith('ฟ')));
  ok('the cut list says how many are left out', (await p.evaluate(() => document.querySelector('main').innerText)).includes('และอีก 4 คน'));
  const before = (await getDb()).guesses.u4.length;
  await p.click('#g-q', { clickCount: 3 }); await p.type('#g-q', 'ฟอร์'); await p.keyboard.press('Enter'); await sleep(300);
  ok('Enter in the guess field picks the top name without spending a guess', (await p.$eval('.guess__chips .chip[aria-pressed=true]', c => c.innerText.trim()).catch(() => '')).includes('ฟอร์ด') && (await getDb()).guesses.u4.length === before);

  // reveal day with a name that has a space ("ฟอร์ด ก." is what the duplicate-name error suggests): the space survives
  { const db = await getDb(); db.revealed = true; db.users.find(u => u.id === 'u1').name = 'ฟอร์ด ก.'; await setDb(db); }
  await p.goto(B + '#me'); await p.reload(); await sleep(600);
  await p.click('.rm__env'); await sleep(3300);
  ok('a senior name with a space keeps it on the reveal letter', await p.evaluate(() => { const sp = [...document.querySelectorAll('.rm__name span')].find(s => s.textContent === ' '); return !!sp && sp.getBoundingClientRect().width > 4; }));

  // register: cancel with something written asks first (F17)
  await p.evaluate(() => localStorage.clear()); await p.goto(B + '#register'); await p.reload(); await sleep(600);
  await p.click('.btn-google'); await sleep(600);
  await p.type('#r-name', 'ยังไม่อยากทิ้ง');
  await p.evaluate(() => [...document.querySelectorAll('form button')].find(b => b.textContent.trim() === 'ยกเลิก').click()); await sleep(300);
  ok('cancel with text asks before throwing it away', !!(await p.$('.dlg')) && p.url().endsWith('#register'));
  await p.click('.dlg [data-cancel]'); await sleep(200);
  ok('keeping it leaves the text where it was', (await p.$eval('#r-name', i => i.value)) === 'ยังไม่อยากทิ้ง');
  ok('no page errors (third critique)', errs.length === 0); if (errs.length) console.log(errs);
  await b5.close();
}

// the beach world: a switch that remembers, admin stays in the default world, the scenery only exists in the beach
// world, and the pair sign comes from the junior alone (the senior's card for a junior shows the junior's own sign)
if (process.env.WORLD !== 'beach') {
  const b6 = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--user-data-dir=/tmp/flows-chrome6'] });
  const p = await b6.newPage(); await p.setViewport({ width: 1440, height: 900 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.evaluateOnNewDocument(() => { new MutationObserver((m, o) => { if (document.body) { window.__beachAtBody = document.documentElement.classList.contains('beach'); o.disconnect(); } }).observe(document, { childList: true, subtree: true }); });
  const w = () => p.evaluate(() => ({ on: document.documentElement.classList.contains('beach'), saved: localStorage.getItem('rm-world'), scenes: document.querySelectorAll('.beach-scene').length, fresh: !!document.querySelector('.world-btn.is-fresh'), label: document.querySelector('.world-btn')?.innerText.trim() }));
  await p.goto(B); await p.evaluate(() => localStorage.clear()); await p.reload(); await sleep(700);
  let s = await w();
  ok('default world: no beach class, no scenery mounted, the switch is marked new', !s.on && s.saved === null && s.scenes === 0 && s.fresh && s.label === 'ธีมทะเล');
  await p.click('.world-btn'); await sleep(700);
  s = await w();
  ok('the switch turns the beach world on and remembers it', s.on && s.saved === 'beach' && s.scenes > 0 && !s.fresh && s.label === 'ธีมกรมท่า');
  await p.reload(); await sleep(700);
  ok('a reload keeps the beach world from the first paint', (await p.evaluate(() => window.__beachAtBody)) === true);
  await p.goto(B + '#demo-admin'); await p.reload(); await sleep(700);
  ok('admin stays in the default world', !(await w()).on);
  await p.goto(B); await p.reload(); await sleep(700);
  // pair sign: the junior's own sign, read on the junior's page and on their senior's card
  await p.goto(B + '?demo=junior#me'); await p.reload(); await sleep(600);
  if (await p.$('button.env')) { await p.click('button.env'); await sleep(1300); }
  const mine = await p.$eval('.pair-sign', e => e.dataset.sign).catch(() => null);
  ok('the junior sees a pair sign and what it is for', !!mine && (await p.evaluate(() => document.querySelector('main').innerText)).includes('ไม่ใช่คำใบ้'));
  await p.goto(B + '?demo=senior#me'); await p.reload(); await sleep(600);
  if (await p.$('button.env')) { await p.click('button.env'); await sleep(1300); }
  const onSenior = await p.$eval('.reveal .pair-sign', e => e.dataset.sign).catch(() => null);
  ok('the senior sees the same sign on that junior\'s card, labelled as what the junior sees', onSenior === mine && (await p.evaluate(() => document.querySelector('main').innerText)).includes('ลายเซ็นที่น้องเห็น'));
  // reveal day: the seal carries the junior's sign
  await p.goto(B + '?demo=junior#me'); await p.reload(); await sleep(600);
  { const db = JSON.parse(decv(await p.evaluate(() => localStorage.getItem('rm2-s')))); db.revealed = true; await p.evaluate(v => localStorage.setItem('rm2-s', v), encv(JSON.stringify(db))); }
  await p.goto(B + '#me'); await p.reload(); await sleep(700);
  ok('reveal day: the seal carries the junior\'s sign', await p.$eval('.rm__mark .sign', (e, m) => e.classList.contains('sign--' + m), mine).catch(() => false));
  await p.click('.rm__env'); await sleep(3300);
  ok('reveal day: the name comes up in the beach world too', (await p.$$eval('.rm__name span', s => s.length)) > 0 && await p.$eval('.rm__burst', e => getComputedStyle(e).opacity === '1'));
  await p.goto(B); await p.reload(); await sleep(600);
  await p.click('.world-btn'); await sleep(700);
  s = await w();
  ok('switching back clears the choice and unmounts the scenery', !s.on && s.saved === null && s.scenes === 0);
  ok('no page errors (beach)', errs.length === 0); if (errs.length) console.log(errs);
  await b6.close();
}

