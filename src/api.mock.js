import { SUPERVISOR } from './supervisor.js';
/*
  Mock backend. Every screen talks only to the functions exported here, so the new backend
  (auth, per-user docs, server-side matching) replaces this file and nothing else.
  Data lives in localStorage for the prototype only; it is NOT a security model.
*/

// คีย์ของจริงตั้งชื่อให้จืด + ค่าถูกเข้ารหัสกลบ (obfuscation ไม่ใช่ encryption จริง — คนที่อ่าน source เจอ key นี้ก็ถอดได้)
const KEY = 'rm2-s';
import { parseOld, checkYear } from './oldImport.js';
const SESSION = 'rm2-k';
const XK = 'rahat-match-2569';
const xored = str => { let o = ''; for (let i = 0; i < str.length; i++) o += String.fromCharCode(str.charCodeAt(i) ^ XK.charCodeAt(i % XK.length)); return o; };
const pack = v => btoa(unescape(encodeURIComponent(xored(String(v)))));
const unpack = b => xored(decodeURIComponent(escape(atob(b))));
const listeners = new Set();

const seed = () => ({
  users: [
    { id: 'u1', name: 'ฟอร์ด', role: 'senior', message: 'ยินดีต้อนรับสู่สายวิทย์-คณิตนะ เหนื่อยเมื่อไหร่ทักมาได้', song: null, hints: { u4: ['พี่นั่งแถวหน้าในคาบเคมี', 'พี่ใส่นาฬิกาสีดำทุกวัน'] } },
    { id: 'u2', name: 'มายด์', role: 'senior', message: 'มีอะไรถามได้ตลอด เรื่องสอบเข้าก็ได้', song: { url: 'https://open.spotify.com/track/example', title: 'เพลงโปรดของพี่' }, hints: {} },
    { id: 'u3', name: 'ต้นน้ำ', role: 'senior', message: '', song: null, hints: {} },
    { id: 'u4', name: 'ปอนด์', role: 'junior', message: 'ig: pond.sci · ชอบช็อกโกแลต', song: null, hints: {} },
    { id: 'u5', name: 'ใบเตย', role: 'junior', message: 'ฝากตัวด้วยนะคะ', song: null, hints: {} },
    { id: 'u6', name: 'กัปตัน', role: 'junior', message: '', song: null, hints: {} },
    { id: 'u7', name: 'มีน', role: 'junior', message: 'ชอบแมว', song: null, hints: {} },
  ],
  pins: { u1: '123456', u2: '123456', u3: '123456', u4: '123456', u5: '123456', u6: '123456', u7: '123456' },
  matches: {},
  matchedAt: null,
  locked: false,
  revealed: false,
  guesses: {},
  year: 2569,
  archived: false,
  // past years (sample): ฟอร์ด and มายด์ were น้อง in 2568, so the สายรหัส chain has something to show
  history: {
    2568: { year: 2568, savedAt: 0, pairs: [{ senior: 'บีม', juniors: ['ฟอร์ด'] }, { senior: 'แพรว', juniors: ['มายด์', 'ต้นน้ำ'] }] },
    2567: { year: 2567, savedAt: 0, pairs: [{ senior: 'โอ๊ต', juniors: ['บีม'] }, { senior: 'ฝน', juniors: ['แพรว'] }] },
  },
});

// storage may be missing or throw (sandboxed frames, private mode): fall back to memory
const mem = {};
const store = {
  get: k => { try { const v = localStorage.getItem(k); return v == null ? (mem[k] ?? null) : unpack(v); } catch { return mem[k] ?? null; } },
  set: (k, v) => { try { localStorage.setItem(k, pack(v)); } catch { mem[k] = v; } },
  del: k => { try { localStorage.removeItem(k); } catch { delete mem[k]; } },
};
const MOCK_ADMIN = 'admin@gmail.example'
const load = () => { try { return JSON.parse(store.get(KEY)) || seed(); } catch { return seed(); } };
let db = load();

// prototype only: ?demo=senior | junior signs in a seeded user after a match, for screenshots and review
const demo = new URLSearchParams(location.search).get('demo') || (location.hash.match(/^#demo-(senior|junior|admin|alone)$/) || [])[1];
if (['senior', 'junior', 'admin', 'alone'].includes(demo)) {
  db = seed();
  db.matches = demo === 'alone' ? { u1: ['u4', 'u7'], u2: ['u5', 'u6'] } : { u1: ['u4', 'u7'], u2: ['u5'], u3: ['u6'] };
  db.matchedAt = Date.now();
  db.guesses = { u4: ['มายด์'] };
  store.set(KEY, JSON.stringify(db));
  if (demo === 'admin') store.del(SESSION);
  else store.set(SESSION, demo === 'junior' ? 'u4' : demo === 'alone' ? 'u3' : 'u1');
}
const commit = () => { store.set(KEY, JSON.stringify(db)); listeners.forEach(f => f()); };
const wait = (ms = 220) => new Promise(r => setTimeout(r, ms));
const fail = (msg) => { const e = new Error(msg); e.ui = true; throw e; };

// public shape: never the PIN, never a junior's senior name
const pub = u => ({ id: u.id, name: u.name, role: u.role, message: u.message, song: u.song });

export const subscribe = (f) => { listeners.add(f); return () => listeners.delete(f); };

export const getStatus = () => {
  const s = db.users.filter(u => u.role === 'senior').length;
  return { total: db.users.length, seniors: s, juniors: db.users.length - s, matched: !!db.matchedAt, matchedAt: db.matchedAt, locked: db.locked, revealed: !!db.revealed, year: db.year || 2569, archived: !!db.archived, revealAt: db.revealAt || null };
};

export const getSession = () => {
  const id = store.get(SESSION);
  const u = db.users.find(x => x.id === id);
  return u ? pub(u) : null;
};

const hasName = (name) => db.users.some(u => u.name.toLowerCase() === name.trim().toLowerCase());
export const nameExists = async (name) => hasName(name);

// stand-in for Google: this device keeps one fake account; tests pick one with localStorage['rm2-as']
const DEVICE = 'rm2-dev';
export const getAccount = () => { const id = store.get(SESSION); return id ? { uid: id, email: `${id}@gmail.example`, name: '' } : null; };
export async function signInGoogle() {
  await wait();
  let id = localStorage.getItem('rm2-as') || store.get(DEVICE);
  if (!id) { id = 'g' + Date.now().toString(36); store.set(DEVICE, id); }
  store.set(SESSION, id);
  listeners.forEach(f => f());
  return getSession();
}

export const signOut = () => { store.del(SESSION); listeners.forEach(f => f()); };

// session arrives async, like Firebase onAuthStateChanged: cb(user | null), fires once on start and on every change
export const onSession = (cb) => {
  let last;
  const emit = () => { const u = getSession(); const k = u ? JSON.stringify(u) : null; if (k !== last) { last = k; cb(u); } };
  const t = setTimeout(emit, 150);
  listeners.add(emit);
  return () => { clearTimeout(t); listeners.delete(emit); };
};

export async function register({ name, role, message, song }) {
  await wait();
  const id = store.get(SESSION);
  if (!id) fail('เข้าสู่ระบบด้วย Google ก่อน');
  if (db.users.some(u => u.id === id)) fail('บัญชีนี้ลงทะเบียนปีนี้แล้ว');
  if (db.matchedAt) fail('สุ่มคู่ไปแล้ว ลงทะเบียนเพิ่มไม่ได้');
  if (db.locked) fail('ปิดรับลงทะเบียนอยู่');
  if (hasName(name)) fail('มีคนใช้ชื่อนี้แล้ว');
  db.users.push({ id, name: name.trim(), role, message, song, hints: {} });
  commit();
  return pub(db.users.at(-1));
}

export async function updateMe(id, patch) {
  await wait();
  if (db.matchedAt) fail('สุ่มคู่ไปแล้ว แก้ข้อมูลไม่ได้');
  const u = db.users.find(x => x.id === id);
  if (!u) fail('ไม่พบบัญชี');
  if (patch.name && db.users.some(x => x.id !== id && x.name.toLowerCase() === patch.name.toLowerCase())) fail('มีคนใช้ชื่อนี้แล้ว');
  Object.assign(u, patch);
  commit();
  return pub(u);
}

// what the signed-in user may see after matching
export function getMyReveal(id) {
  const me = db.users.find(x => x.id === id);
  if (!me || !db.matchedAt) return null;
  if (me.role === 'senior') {
    const ids = db.matches[id] || [];
    return { role: 'senior', revealed: !!db.revealed, juniors: ids.map(j => { const u = db.users.find(x => x.id === j); return { ...pub(u), hints: me.hints[j] || [], guesses: (db.guesses || {})[j] || [] }; }) };
  }
  const sid = Object.keys(db.matches).find(s => db.matches[s].includes(id));
  if (!sid) return { role: 'junior', senior: null };
  const s = db.users.find(x => x.id === sid);
  const guesses = (db.guesses || {})[id] || [];
  // the senior's name leaves the server only on reveal day
  return { role: 'junior', revealed: !!db.revealed, guesses, senior: { message: s.message, song: s.song, hints: s.hints[id] || [], ...(db.revealed ? { name: s.name } : {}) } };
}

// names a junior may guess from: every senior (who the seniors are is not the secret)
export const seniorNames = () => db.users.filter(u => u.role === 'senior').map(u => u.name);

export async function addGuess(juniorId, name) {
  await wait(160);
  if (db.revealed) fail('เฉลยแล้ว เดาเพิ่มไม่ได้');
  const g = (db.guesses ||= {})[juniorId] ||= [];
  if (g.length >= 3) fail('เดาได้ 3 ครั้ง');
  if (g.includes(name)) fail('เดาชื่อนี้ไปแล้ว');
  g.push(name);
  commit();
}

export const MAX_HINTS = 30;   // same limit as the Firebase backend
export async function addHint(seniorId, juniorId, text) {
  await wait(120);
  const s = db.users.find(x => x.id === seniorId);
  if (!(db.matches[seniorId] || []).includes(juniorId)) fail('ไม่ใช่คู่ของคุณ');
  if (db.revealed) fail('วันเฉลยแล้ว เพิ่มคำใบ้ไม่ได้');   // the junior already knows: no more hints to write
  if ((s.hints[juniorId] || []).length >= MAX_HINTS) fail(`ให้คำใบ้ได้ไม่เกิน ${MAX_HINTS} อัน`);
  s.hints[juniorId] = [...(s.hints[juniorId] || []), text];
  commit();
}

export async function removeHint(seniorId, juniorId, idx) {
  await wait(120);
  const s = db.users.find(x => x.id === seniorId);
  s.hints[juniorId] = (s.hints[juniorId] || []).filter((_, i) => i !== idx);
  commit();
}

/* ── admin (the new backend checks the admin claim server-side) ── */
export async function adminSignIn() {
  await wait();
  return { email: 'admin@gmail.example' };
}

export const adminList = () => db.users.map(u => {
  const partners = u.role === 'senior'
    ? (db.matches[u.id] || [])
    : Object.keys(db.matches).filter(s => db.matches[s].includes(u.id));
  return { ...pub(u), partners: partners.map(p => db.users.find(x => x.id === p)?.name).filter(Boolean) };
});

// one read for the dashboard: people with activity, pairs with progress, totals
export const adminOverview = () => {
  const by = id => db.users.find(u => u.id === id);
  const g = db.guesses || {};
  const seniorOf = jid => Object.keys(db.matches).find(s => db.matches[s].includes(jid));
  const people = db.users.map(u => {
    const partnerIds = u.role === 'senior' ? (db.matches[u.id] || []) : [seniorOf(u.id)].filter(Boolean);
    const hints = u.role === 'senior' ? Object.values(u.hints || {}).reduce((n, h) => n + h.length, 0) : (by(seniorOf(u.id))?.hints?.[u.id] || []).length;
    const guesses = u.role === 'junior' ? (g[u.id] || []) : [];
    const sName = u.role === 'junior' ? by(seniorOf(u.id))?.name : null;
    return { ...pub(u), partners: partnerIds.map(p => by(p)?.name).filter(Boolean), hints, guesses, correct: !!sName && guesses.includes(sName) };
  });
  const pairs = Object.entries(db.matches).map(([sid, js]) => {
    const s = by(sid);
    return { senior: s.name, juniors: js.map(j => { const ju = by(j); const gs = g[j] || []; return { name: ju?.name, hints: (s.hints?.[j] || []).length, guesses: gs.length, correct: gs.includes(s.name) }; }) };
  });
  const juniors = people.filter(p => p.role === 'junior');
  return {
    people, pairs,
    stats: {
      seniors: people.length - juniors.length, juniors: juniors.length,
      alone: people.filter(p => db.matchedAt && p.partners.length === 0).length,
      hints: people.filter(p => p.role === 'senior').reduce((n, p) => n + p.hints, 0),
      guessed: juniors.filter(p => p.guesses.length).length, correct: juniors.filter(p => p.correct).length,
    },
  };
};

const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export async function adminMatch() {
  await wait(400);
  const seniors = shuffle(db.users.filter(u => u.role === 'senior'));
  const juniors = shuffle(db.users.filter(u => u.role === 'junior'));
  if (!seniors.length || !juniors.length) fail('ต้องมีทั้งพี่และน้องอย่างน้อยฝั่งละ 1 คน');
  const m = {};
  juniors.slice(0, seniors.length * 2).forEach((j, i) => { const s = seniors[i % seniors.length].id; (m[s] ||= []).push(j.id); });
  db.matches = m;
  db.matchedAt = Date.now();
  db.users.forEach(u => { u.hints = {}; });   // hints belong to a pairing: a new draw starts clean
  db.guesses = {}; db.revealed = false;
  commit();
  const pairedJ = Object.values(m).flat().length;
  const pairs = Object.entries(m).map(([sid, js]) => ({ senior: db.users.find(u => u.id === sid).name, juniors: js.map(j => db.users.find(u => u.id === j).name) }));
  return { pairs, seniorsAlone: seniors.length - Object.keys(m).length, juniorsAlone: juniors.length - pairedJ };
}

export async function adminClearMatches() { await wait(); db.matches = {}; db.matchedAt = null; db.users.forEach(u => { u.hints = {}; }); db.guesses = {}; db.revealed = false; commit(); }
export async function adminToggleReveal() { await wait(); if (!db.matchedAt) fail('ยังไม่ได้สุ่มคู่'); db.revealed = !db.revealed; commit(); }
export async function adminToggleLock() { await wait(); db.locked = !db.locked; commit(); }
export async function adminSetRevealDate(d) { await wait(); if (d && !/^\d{4}-\d{2}-\d{2}$/.test(d)) fail('วันที่ไม่ถูกต้อง'); db.revealAt = d || null; commit(); }
// who is left without a partner if this user is removed
export const adminRemoveImpact = (id) => {
  const list = adminList(), me = list.find(u => u.id === id);
  if (!me) return [];
  return list.filter(u => u.id !== id && u.partners.length === 1 && u.partners[0] === me.name).map(u => u.name);
};

export async function adminRemove(id) { await wait(); db.users = db.users.filter(u => u.id !== id); delete db.pins[id]; delete db.matches[id]; for (const k in db.matches) db.matches[k] = db.matches[k].filter(x => x !== id); commit(); }
export async function adminResetDemo() { await wait(); db = seed(); commit(); }

/* ── history: each year's pairs, saved after reveal day, kept forever ── */
export const watchHistory = () => {};
export const getHistory = () => Object.values(db.history || {}).sort((a, b) => b.year - a.year)

export async function adminArchive() {
  await wait()
  if (!db.revealed) fail('บันทึกได้หลังวันเฉลยเท่านั้น')
  const by = id => db.users.find(u => u.id === id)?.name
  const note = id => { const u = db.users.find(x => x.id === id); const m = (u?.message || '').trim(), s = u?.song?.url ? { url: u.song.url, title: u.song.title || '' } : null; return m || s ? { message: m, song: s } : null; };
  const pairs = Object.entries(db.matches).filter(([s]) => by(s)).map(([s, js]) => {
    const ok = js.filter(by), notes = {};
    for (const id of [s, ...ok]) { const n = note(id); if (n) notes[by(id)] = n; }
    return { senior: by(s), juniors: ok.map(by), ...(Object.keys(notes).length ? { notes } : {}) };
  });
  db.history = { ...(db.history || {}), [db.year]: { year: db.year, savedAt: Date.now(), pairs } }
  db.archived = true
  commit()
}

export async function adminNewYear() {
  await wait()
  if (!db.archived) fail('บันทึกปีนี้ลงประวัติก่อน')
  const year = (db.year || 2569) + 1
  db = { ...seed(), users: [], pins: {}, history: db.history, year }
  store.del(SESSION)
  commit()
}

/* ── this device only: what the user has already seen (not synced, not secret) ── */
const pref = (k, d) => { try { return JSON.parse(store.get('rm2-pref-' + k)) ?? d; } catch { return d; } };
export const seenHints = (key) => pref('seen-' + key, 0);
export const markHintsSeen = (key, n) => store.set('rm2-pref-seen-' + key, JSON.stringify(n));
export const envelopeOpened = (key) => pref('env-' + key, false);
export const openEnvelope = (key) => store.set('rm2-pref-env-' + key, 'true');

/* ── same surface as api.firebase.js ── */
export const IS_DEMO = true;
export const isAdmin = () => false;
export const adminSignOut = async () => {};

// brings a finished year from the old site into history (names only); see api.firebase.js
export async function adminImportHistory(year, pairs) {
  await wait();
  checkYear(year);
  pairs = parseOld(JSON.stringify({ pairs })).pairs;
  db.history = db.history || {};
  if (db.history[year]) fail(`ปี ${year} มีในประวัติแล้ว`);
  db.history[year] = { year, savedAt: Date.now(), pairs };
  const bump = !db.users.length && !db.matchedAt && (db.year || 2569) <= year;
  if (bump) { db.year = year + 1; db.archived = false; }
  commit();
  return { bumped: bump ? year + 1 : null };
}

/* ── admins (demo) ── */
const mailOk = e => e.length <= 100 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);
const admins = () => (db.admins ||= [MOCK_ADMIN]);
export const adminSelfEmail = () => MOCK_ADMIN;
export const adminSupervisor = () => SUPERVISOR;
export const adminAdmins = () => [...new Set([SUPERVISOR, ...admins()])].sort((a, b) => (b === SUPERVISOR) - (a === SUPERVISOR) || a.localeCompare(b));
export async function adminAddAdmin(email) {
  await wait(120);
  const e = String(email || '').trim().toLowerCase();
  if (!mailOk(e)) fail('อีเมลไม่ถูกต้อง');
  if (e === SUPERVISOR || admins().includes(e)) fail(`${e} เป็นแอดมินอยู่แล้ว`);
  admins().push(e); commit(); return e;
}
export async function adminRemoveAdmin(email) {
  await wait(120);
  const e = String(email || '').trim().toLowerCase();
  if (e === SUPERVISOR) fail('ผู้ดูแลหลักลบไม่ได้');
  if (e === MOCK_ADMIN) fail('ลบตัวเองไม่ได้ ให้แอดมินคนอื่นลบให้');
  db.admins = admins().filter(x => x !== e); commit();
}
