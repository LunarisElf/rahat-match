import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as api from './api.js';
import { ShuffleBoard, Count, confetti, tabKeys, thaiDate } from './fun.jsx';
import { SplitText } from './motion.jsx';
import './admin.css';
import { LineArt } from './lines.jsx';
import { parseOld } from './oldImport.js';
import { HideProvider, HideSwitch, Mask, Peek, useHide } from './hide.jsx';

const PHASES = [
  { id: 'open', label: 'เปิดรับลงทะเบียน' },
  { id: 'locked', label: 'ปิดรับ' },
  { id: 'matched', label: 'สุ่มคู่แล้ว' },
  { id: 'revealed', label: 'วันเฉลย' },
];
const initial = n => [...(n.replace(/^[เแโใไ]/, '') || n)][0];   // spread: an emoji is two UTF-16 units
const phaseOf = s => (s.revealed ? 'revealed' : s.matched ? 'matched' : s.locked ? 'locked' : 'open');

/* ── a real dialog: focus moves in, Esc and the backdrop close it, focus returns ── */
export function Confirm({ ask, onClose }) {
  const box = useRef(null);
  const back = useRef(document.activeElement);
  useEffect(() => {
    box.current?.querySelector('[data-cancel]')?.focus();
    const key = e => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab') {   // keep focus inside
        const f = [...box.current.querySelectorAll('button')];
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); }
        else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
      }
    };
    addEventListener('keydown', key);
    const el = back.current;
    return () => { removeEventListener('keydown', key); el?.focus?.(); };
  }, [onClose]);
  // portal: a transformed ancestor (tilted card) would otherwise trap the fixed backdrop inside it
  return createPortal(
    <div className="dlg" onPointerDown={e => e.target === e.currentTarget && onClose()}>
      <div className={'dlg__box' + (ask.danger ? ' is-danger' : '')} ref={box} role="dialog" aria-modal="true" aria-labelledby="dlg-q" aria-describedby="dlg-d">
        <p id="dlg-q" className="dlg__q">{ask.q}</p>
        <p id="dlg-d" className="dlg__d">{ask.d}</p>
        <div className="btn-row">
          <button className="btn btn--primary" onClick={ask.go}>{ask.ok || 'ยืนยัน'}</button>
          <button className="btn btn--secondary" data-cancel onClick={onClose}>ยกเลิก</button>
        </div>
      </div>
    </div>
  , document.body);
}

function Stepper({ phase }) {
  const at = PHASES.findIndex(p => p.id === phase);
  return (
    <ol className="stepper" aria-label="ขั้นของกิจกรรม">
      {PHASES.map((p, i) => (
        <li key={p.id} className={i < at ? 'is-done' : i === at ? 'is-now' : ''} aria-current={i === at ? 'step' : undefined}>
          <span className="stepper__dot" aria-hidden="true">{i < at ? '✓' : i + 1}</span>
          <span className="stepper__label">{p.label}</span>
        </li>
      ))}
    </ol>
  );
}

/* พี่ one each, two at most: how many juniors the seniors can take */
function Balance({ seniors, juniors }) {
  const max = seniors * 2;
  const top = Math.max(max, juniors, 1);
  const state = !seniors || !juniors ? 'empty' : juniors < seniors ? 'few' : juniors > max ? 'many' : 'ok';
  const msg = {
    empty: 'ต้องมีทั้งพี่และน้องก่อนสุ่ม',
    few: `น้องน้อยกว่าพี่ พี่ ${seniors - juniors} คนจะยังไม่มีน้อง`,
    many: `น้องเกินที่พี่รับได้ ${juniors - max} คนจะยังไม่มีพี่`,
    ok: juniors === seniors ? 'พอดีกัน พี่ได้น้องคนละหนึ่งคน' : `พี่ ${juniors - seniors} คนจะได้น้องสองคน`,
  }[state];
  return (
    <div className={'card balance is-' + state}>
      <p className="t-label">ความพอดีของพี่กับน้อง</p>
      <div className="balance__bar" aria-hidden="true">
        <span className="balance__range" style={{ left: `${(seniors / top) * 100}%`, width: `${((max - seniors) / top) * 100}%` }} />
        <span className="balance__mark" style={{ left: `${Math.min(100, (juniors / top) * 100)}%` }} />
      </div>
      <p className="balance__legend t-small muted">พี่รับน้องได้ {seniors}–{max} คน · ตอนนี้น้อง {juniors} คน</p>
      <p className="balance__msg">{msg}</p>
    </div>
  );
}

function Stat({ label, value, sub }) {
  return (
    <div className="card stat">
      <p className="t-label">{label}</p>
      <p className="stat__v"><Count value={value} /></p>
      {sub && <p className="t-small muted">{sub}</p>}
    </div>
  );
}

function Pairs({ pairs, revealed }) {
  if (!pairs.length) return <p className="muted empty">ยังไม่ได้สุ่มคู่ กด "สุ่มคู่" ด้านบนเมื่อพร้อม</p>;
  return (
    <ul className="pairs">
      {pairs.map(p => <Pair key={p.senior} p={p} revealed={revealed} />)}
    </ul>
  );
}

function Pair({ p, revealed }) {
  const show = useHide().shown('p:' + p.senior);
  return (
        <li className="card pair tilt">
          <div className="pair__s"><span className="avatar avatar--s" aria-hidden="true">{show ? initial(p.senior) : '?'}</span><strong><Mask show={show} text={p.senior} /></strong><span className="pair__peek"><Peek k={'p:' + p.senior} /></span></div>
          <ul className="pair__js">
            {p.juniors.map(j => (
              <li key={j.name}>
                <span className="avatar" aria-hidden="true">{show ? initial(j.name) : '?'}</span>
                <span className="pair__jn"><Mask show={show} text={j.name} /></span>
                <span className="pair__meta">
                  <span className="hint-dots" aria-label={`คำใบ้ ${j.hints} อัน`}>{Array.from({ length: Math.min(j.hints, 6) }, (_, i) => <i key={i} />)}{j.hints === 0 && <em>ยังไม่มีคำใบ้</em>}</span>
                  <span className={'pill tag' + (j.correct && revealed ? ' tag--ok' : j.guesses ? ' tag--mid' : '')}>
                    {j.guesses === 0 ? 'ยังไม่เดา' : revealed ? (j.correct ? 'เดาถูก' : 'เดาผิด') : `เดาแล้ว ${j.guesses}/3`}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </li>
  );
}

function People({ people, matched, onDelete }) {
  const [q, setQ] = useState('');
  const [f, setF] = useState('all');
  const [open, setOpen] = useState(null);
  const { shown } = useHide();
  const counts = { all: people.length, senior: people.filter(p => p.role === 'senior').length, junior: people.filter(p => p.role === 'junior').length, alone: people.filter(p => !p.partners.length).length };
  const list = people
    .filter(p => f === 'all' || (f === 'alone' ? !p.partners.length : p.role === f))
    .filter(p => p.name.toLowerCase().includes(q.trim().toLowerCase()));
  const filters = [['all', 'ทั้งหมด'], ['senior', 'พี่'], ['junior', 'น้อง'], ...(matched ? [['alone', 'ยังไม่มีคู่']] : [])];

  return (
    <div className="people">
      <div className="people__bar">
        <div className="field people__search"><label htmlFor="p-q" className="sr-only">ค้นหาชื่อ</label>
          <input id="p-q" type="search" placeholder="ค้นหาชื่อ" value={q} onChange={e => setQ(e.target.value)} /></div>
        <div className="seg" role="group" aria-label="กรองรายชื่อ">
          {filters.map(([k, t]) => <button key={k} type="button" aria-pressed={f === k} className="seg__b" onClick={() => setF(k)}>{t} <span>{counts[k]}</span></button>)}
        </div>
      </div>
      {list.length === 0 ? <p className="muted empty">ไม่พบชื่อที่ค้นหา</p> : (
        <ul className="plist">
          {list.map(p => { const show = shown('u:' + p.id); return (
            <li key={p.id} className={open === p.id ? 'is-open' : ''}>
              <div className="plist__row">
              <button type="button" className="plist__main" aria-expanded={open === p.id} onClick={() => setOpen(open === p.id ? null : p.id)}>
                <span className={'avatar' + (p.role === 'senior' ? ' avatar--s' : '')} aria-hidden="true">{show ? initial(p.name) : '?'}</span>
                <span className="plist__who"><strong><Mask show={show} text={p.name} /></strong><span className="t-small muted">{p.role === 'senior' ? 'พี่รหัส' : 'น้องรหัส'}{p.partners.length ? <> · คู่กับ <Mask show={show} text={p.partners.join(', ')} /></> : matched ? ' · ยังไม่มีคู่' : ''}</span></span>
                <span className="plist__stats t-small muted">{p.role === 'senior' ? `คำใบ้ ${p.hints}` : `เดา ${p.guesses.length}/3`}</span>
                <svg className="plist__chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5l3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
              </button>
              <Peek k={'u:' + p.id} />
              </div>
              {open === p.id && (
                <div className="plist__more">
                  <p><span className="t-label">ข้อความ</span><br />{p.message ? <Mask show={show} text={p.message} block /> : <span className="muted">ไม่ได้เขียนข้อความ</span>}</p>
                  {p.role === 'junior' && p.guesses.length > 0 && <p><span className="t-label">เดาว่า</span><br /><Mask show={show} text={p.guesses.join(', ')} /></p>}
                  <button type="button" className="btn btn--secondary btn--danger" onClick={() => onDelete(p)}>{show ? `ลบ ${p.name}` : 'ลบคนนี้'}</button>
                </div>
              )}
            </li>
          ); })}
        </ul>
      )}
    </div>
  );
}

// the day students are told the answer opens; optional, shown on the home page and the junior's guess card
function RevealDate({ value, onSave }) {
  const [d, setD] = useState(value || '');
  return (
    <form className="adm__date" noValidate onSubmit={e => { e.preventDefault(); onSave(d || null); }}>
      <div className="field"><label htmlFor="adm-date">วันเฉลย (ไม่ใส่ก็ได้)</label>
        <input id="adm-date" type="date" value={d} onChange={e => setD(e.target.value)} aria-describedby="adm-date-note" /></div>
      <button className="btn btn--secondary" type="submit" disabled={d === (value || '')}>{d || !value ? 'บันทึกวัน' : 'ล้างวัน'}</button>
      <p className="t-small muted" id="adm-date-note">{value ? `ตอนนี้นักเรียนเห็นว่าเฉลย${thaiDate(value)}` : 'นักเรียนจะเห็นวันนี้ที่หน้าแรกและในช่องเดา'}</p>
    </form>
  );
}

function HiddenShuffle(props) { return <ShuffleBoard {...props} mask={useHide().on} />; }

// who can sign in as admin: add a Gmail, remove someone else (you can't remove yourself)
function Admins({ ask, onAdd, onRemove }) {
  const [mail, setMail] = useState('');
  const list = api.adminAdmins(), self = api.adminSelfEmail(), sup = api.adminSupervisor();
  const { shown } = useHide();
  const e = mail.trim().toLowerCase();
  const valid = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);
  return (
    <div className="adm__admins">
      <h2 className="t-h3">แอดมิน</h2>
      <ul className="adm__admin-list">
        {list.map(m => (
          <li key={m}>
            <span className="adm__admin-mail"><Mask show={shown('a:' + m)} text={m} /><Peek k={'a:' + m} /></span>
            {m === sup
              ? <span className="muted t-small">ผู้ดูแลหลัก{m === self ? ' · คุณ' : ''}</span>
              : m === self
              ? <span className="muted t-small">คุณ</span>
              : <button type="button" className="link" onClick={() => ask({ q: shown('a:' + m) ? `ลบ ${m} ออกจากแอดมิน?` : 'ลบแอดมินคนนี้?', d: 'คนนี้จะเข้าหน้าแอดมินไม่ได้อีก', ok: 'ลบ', danger: true, go: () => onRemove(m) })}>ลบ</button>}
          </li>
        ))}
      </ul>
      <form className="adm__admin-add" onSubmit={ev => { ev.preventDefault(); if (!valid) return; ask({ q: `เพิ่ม ${e} เป็นแอดมิน?`, d: 'แอดมินทำได้ทุกอย่าง รวมถึงจับคู่ ดูชื่อพี่น้อง และเพิ่มหรือลบแอดมินคนอื่น เพิ่มเฉพาะคนที่ไว้ใจ', ok: 'เพิ่ม', go: () => onAdd(e, () => setMail('')) }); }}>
        <div className="field"><label htmlFor="adm-mail">เพิ่มแอดมินด้วยอีเมล Google</label>
          <input id="adm-mail" type="email" inputMode="email" autoComplete="off" autoCapitalize="none" spellCheck="false" placeholder="name@gmail.com" value={mail} onChange={ev => setMail(ev.target.value)} /></div>
        <button type="submit" className="btn btn--primary btn--stay" disabled={!valid}>เพิ่มแอดมิน</button>
      </form>
    </div>
  );
}

// bring a finished year from the old site into history: paste what export-old.html produced
function ImportOld({ year, onDone, ask }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [yr, setYr] = useState(String(year));
  let found = null, err = '';
  if (text.trim()) { try { found = parseOld(text); } catch (e) { err = e.message; } }
  const n = found ? found.pairs.reduce((a, p) => a + 1 + p.juniors.length, 0) : 0;
  return (
    <div className="adm__import">
      <button type="button" className="link" aria-expanded={open} onClick={() => setOpen(o => !o)}>นำเข้าประวัติจากเว็บเก่า</button>
      {open && (
        <div className="adm__import-box">
          <p className="t-small muted">ใช้กับปีที่จบไปแล้ว เก็บแค่ชื่อพี่กับน้อง ไม่มี PIN หรือข้อความ เปิด<a className="link" href="./export-old.html" target="_blank" rel="noopener">หน้าคัดลอกข้อมูลเว็บเก่า</a> แล้ววางสิ่งที่ได้ในช่องด้านล่าง หน้านั้นอ่านข้อมูลเก่าได้เฉพาะก่อนเปลี่ยนสิทธิ์ฐานข้อมูล (rules) เป็นชุดใหม่</p>
          <div className="field"><label htmlFor="imp-year">ปีของข้อมูลเก่า (พ.ศ.)</label>
            <input id="imp-year" inputMode="numeric" value={yr} onChange={e => setYr(e.target.value.replace(/\D/g, '').slice(0, 4))} /></div>
          <div className="field"><label htmlFor="imp-text">ข้อมูลที่คัดลอกมา</label>
            <textarea id="imp-text" rows="5" value={text} onChange={e => setText(e.target.value)} spellCheck="false" /></div>
          {err && <p className="field__error" role="alert">{err}</p>}
          {found && <p className="t-small" role="status">พบ {found.pairs.length} สาย · {n} คน</p>}
          <div className="btn-row"><button type="button" className="btn btn--primary" disabled={!found}
            onClick={() => ask({ q: `นำเข้าเป็นปี ${yr}?`, d: `${found.pairs.length} สาย จะเข้าไปอยู่ในหน้าประวัติ ถ้ายังไม่มีใครลงทะเบียน ปีที่เปิดรับจะขยับเป็นปี ${Number(yr) + 1} ให้อัตโนมัติ`, ok: 'นำเข้า', go: () => onDone(Number(yr), found.pairs, () => { setText(''); setOpen(false); }) })}>นำเข้า</button></div>
        </div>
      )}
    </div>
  );
}

export default function AdminDashboard(props) { return <HideProvider><Dashboard {...props} /></HideProvider>; }

function Dashboard({ go, onSignOut }) {
  const hide = useHide();   // dialogs and notes are page text too: they follow hide mode like the rows do
  const [, force] = useState(0);
  useEffect(() => api.subscribe(() => force(n => n + 1)), []);
  const [ask, setAsk] = useState(null);
  const [note, setNote] = useState('');
  const [draw, setDraw] = useState(null);
  const drawRef = useRef(null);
  // the draw happens below the header and stats: bring it on screen (on phones it starts well below the fold)
  useEffect(() => {
    if (!draw?.key) return;
    drawRef.current?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }, [draw?.key]);
  const [tab, setTab] = useState(null);
  const s = api.getStatus();
  const { people, pairs, stats } = api.adminOverview();
  const phase = phaseOf(s);
  const view = tab || (s.matched ? 'pairs' : 'people');

  const run = async (fn, done) => { setAsk(null); try { const r = await fn(); setNote(typeof done === 'function' ? done(r) : done); } catch (e) { setNote(api.errText(e)); } };
  const match = () => run(async () => {
    const pool = people.map(p => p.name);
    const r = await api.adminMatch();
    setDraw({ pairs: r.pairs, pool, key: Date.now() });
    setTab('pairs');
    return r;
  }, r => ['สุ่มคู่แล้ว', r.seniorsAlone && `พี่ ${r.seniorsAlone} คนยังไม่มีน้อง`, r.juniorsAlone && `น้อง ${r.juniorsAlone} คนยังไม่มีพี่`].filter(Boolean).join(' · '));

  const asks = {
    lock: { q: 'ปิดรับลงทะเบียน?', d: 'คนใหม่จะลงทะเบียนไม่ได้จนกว่าจะเปิดอีกครั้ง คนที่ลงไว้แล้วยังแก้ข้อความได้', ok: 'ปิดรับ', go: () => run(api.adminToggleLock, 'ปิดรับลงทะเบียนแล้ว') },
    unlock: { q: 'เปิดรับลงทะเบียนอีกครั้ง?', d: 'คนใหม่จะลงทะเบียนได้ตามปกติ', ok: 'เปิดรับ', go: () => run(api.adminToggleLock, 'เปิดรับลงทะเบียนแล้ว') },
    match: { q: s.matched ? 'สุ่มคู่ใหม่ทั้งหมด?' : 'สุ่มคู่ตอนนี้?', d: s.matched ? 'สุ่มคู่ชุดใหม่ทันที คู่เดิม คำใบ้ และคำเดาทั้งหมดจะหายไป ย้อนกลับไม่ได้' : 'หลังสุ่ม ทุกคนจะเห็นซองจดหมายของตัวเอง และลงทะเบียนเพิ่มไม่ได้', ok: s.matched ? 'สุ่มใหม่' : 'สุ่มคู่', danger: s.matched, go: match },
    reveal: { q: 'เปิดวันเฉลย?', d: 'น้องทุกคนจะเห็นชื่อพี่รหัสทันที และเดาเพิ่มไม่ได้', ok: 'เปิดวันเฉลย', go: () => run(async () => { await api.adminToggleReveal(); confetti(); }, 'เปิดวันเฉลยแล้ว') },
    hide: { q: 'ซ่อนชื่อพี่อีกครั้ง?', d: 'น้องจะกลับไปเห็นเป็น ??? และเดาต่อได้', ok: 'ซ่อนชื่อ', go: () => run(api.adminToggleReveal, 'ซ่อนชื่อแล้ว') },
    archive: { q: `บันทึกคู่ปี ${s.year} ลงประวัติ?`, d: 'ทุกคนที่ล็อกอินจะเห็นคู่ของปีนี้ในหน้าประวัติ และดูสายรหัสข้ามปีได้', ok: 'บันทึก', go: () => run(async () => { await api.adminArchive(); confetti(); }, `บันทึกปี ${s.year} แล้ว`) },
    newyear: { q: `เริ่มปี ${s.year + 1}?`, d: 'รายชื่อ คู่ คำใบ้ และคำเดาของปีนี้จะถูกล้าง (ประวัติยังอยู่) นักเรียนต้องลงทะเบียนใหม่ ย้อนกลับไม่ได้', ok: `เริ่มปี ${s.year + 1}`, danger: true, go: () => run(api.adminNewYear, `เริ่มปี ${s.year + 1} แล้ว`) },
    clear: { q: 'ล้างผลการสุ่ม?', d: 'คู่ คำใบ้ และคำเดาทั้งหมดจะหายไป รายชื่อยังอยู่ครบ และยังไม่มีคู่จนกว่าจะกดสุ่มอีกครั้ง ย้อนกลับไม่ได้', ok: 'ล้างผล', danger: true, go: () => run(api.adminClearMatches, 'ล้างผลการสุ่มแล้ว') },
  };
  const askDelete = p => {
    const alone = api.adminRemoveImpact(p.id);
    const real = hide.shown('u:' + p.id);
    const who = hide.on ? `อีก ${alone.length} คน` : alone.join(', ');
    setAsk({ q: real ? `ลบ ${p.name}?` : 'ลบคนนี้?', d: alone.length ? `${who} จะไม่มีคู่ ต้องสุ่มใหม่หรือจับคู่เพิ่มเอง` : 'ข้อความ คำใบ้ และคำเดาของคนนี้จะหายไปด้วย', ok: 'ลบ', danger: true, go: () => run(() => api.adminRemove(p.id), real ? `ลบ ${p.name} แล้ว` : 'ลบแล้ว') });
  };

  const next = {
    open: { t: 'ลงทะเบียนอยู่', d: `ตอนนี้มี ${people.length} คน ปิดรับเมื่อทุกคนลงครบ แล้วค่อยสุ่ม`, main: ['ปิดรับลงทะเบียน', 'lock'], alt: [['สุ่มคู่เลย', 'match']] },
    locked: { t: 'พร้อมสุ่มคู่', d: 'ดูความพอดีของพี่กับน้องด้านล่างก่อนกดสุ่ม', main: ['สุ่มคู่', 'match'], alt: [['เปิดรับอีกครั้ง', 'unlock']] },
    matched: { t: 'กำลังเล่น', d: `พี่ส่งคำใบ้ไปแล้ว ${stats.hints} อัน น้องเดาแล้ว ${stats.guessed} จาก ${stats.juniors} คน`, main: ['เปิดวันเฉลย', 'reveal'], alt: [], risky: [['สุ่มใหม่', 'match'], ['ล้างผล', 'clear']] },
    revealed: s.archived
      ? { t: `บันทึกปี ${s.year} ลงประวัติแล้ว`, d: `พร้อมเริ่มปี ${s.year + 1} รายชื่อปีนี้จะถูกล้าง ประวัติยังอยู่ครบ`, main: [`เริ่มปี ${s.year + 1}`, 'newyear'], alt: [['ดูประวัติ', 'go:history']] }
      : { t: 'วันเฉลยแล้ว', d: `น้องเดาถูก ${stats.correct} จาก ${stats.juniors} คน บันทึกคู่ปีนี้ลงประวัติก่อน แล้วจึงเริ่มปีใหม่ได้`, main: ['บันทึกลงประวัติ', 'archive'], alt: [['ซ่อนชื่อพี่', 'hide']], risky: [['ล้างผล', 'clear']] },
  }[phase];

  return (
    <div className="adm">
      <section className="adm__head ground-inverse">
        <LineArt variant="admin" />
        <div className="wrap">
          <div className="adm__top">
            <div>
              <p className="t-label adm__kicker">แผงแอดมิน</p>
              <SplitText key={s.year} as="h1" text={`Sci-Math WK ${s.year}`} className="adm__title" />
            </div>
            <div className="adm__top-r">
              <HideSwitch />
              <button className="btn btn--secondary adm__out" onClick={onSignOut}>ออกจากแอดมิน</button>
            </div>
          </div>
          <Stepper phase={phase} />
          <div className="adm__next">
            <div>
              <p className="adm__next-t">{next.t}</p>
              <p className="adm__next-d">{next.d}</p>
            </div>
            <div className="btn-row">
              <button className="btn btn--primary" onClick={() => setAsk(asks[next.main[1]])}>{next.main[0]}</button>
              {next.alt.map(([t, k]) => <button key={k} className="btn btn--secondary" onClick={() => (k.startsWith('go:') ? go(k.slice(3)) : setAsk(asks[k]))}>{t}</button>)}
            </div>
            {next.risky && (
              <details className="adm__more">
                <summary>ตัวเลือกอื่น</summary>
                <p className="adm__more-d">ทั้งสองอย่างลบคู่ คำใบ้ และคำเดาของปีนี้ สุ่มใหม่จะได้คู่ชุดใหม่ทันที ล้างผลจะยังไม่มีคู่จนกว่าจะสุ่มอีกครั้ง</p>
                <div className="btn-row">{next.risky.map(([t, k]) => <button key={k} className="btn btn--secondary adm__danger" onClick={() => setAsk(asks[k])}>{t}</button>)}</div>
              </details>
            )}
            {/* the reveal date belongs to the round's plan, so it sits with the next step, not among the numbers */}
            {!s.revealed && <RevealDate key={s.revealAt || ''} value={s.revealAt} onSave={d => run(() => api.adminSetRevealDate(d), d ? `ตั้งวันเฉลยเป็น${thaiDate(d)}แล้ว` : 'ล้างวันเฉลยแล้ว')} />}
          </div>
        </div>
      </section>

      <section className="adm__body">
        <div className="wrap">
          <p className="form__status adm__note" role="status">{note}</p>
          <div className="adm__stats">
            <Stat label="พี่" value={stats.seniors} />
            <Stat label="น้อง" value={stats.juniors} />
            {s.matched
              ? <><Stat label="คำใบ้ทั้งหมด" value={stats.hints} sub={pairs.length ? `เฉลี่ย ${(stats.hints / Math.max(1, stats.juniors)).toFixed(1)} ต่อน้อง` : null} />
                  <Stat label={s.revealed ? 'น้องเดาถูก' : 'น้องที่เดาแล้ว'} value={s.revealed ? stats.correct : stats.guessed} sub={`จาก ${stats.juniors} คน`} /></>
              : <Balance seniors={stats.seniors} juniors={stats.juniors} />}
          </div>


          {draw && <div ref={drawRef} className="adm__draw"><HiddenShuffle key={draw.key} pairs={draw.pairs} pool={draw.pool} onDone={() => setDraw(d => d && { ...d, done: true })} /></div>}

          {/* no aria-controls: the kit runtime (system.js) hides every aria-controls panel but the selected tab's, and React renders one shared panel */}
          <div className="adm__tabs" role="tablist" aria-label="มุมมอง">
            {[['pairs', 'คู่', pairs.length], ['people', 'รายชื่อ', people.length]].map(([k, t, n], i, all) => (
              <button key={k} id={`adm-tab-${k}`} role="tab" aria-selected={view === k} tabIndex={view === k ? 0 : -1} className="adm__tab"
                onClick={() => setTab(k)} onKeyDown={e => tabKeys(e, i, all.length, to => setTab(all[to][0]))}>{t} <span>{n}</span></button>
            ))}
          </div>
          <div role="tabpanel" id="adm-panel" aria-labelledby={`adm-tab-${view}`} className="adm__panel">
            {view === 'pairs' ? <Pairs pairs={pairs} revealed={s.revealed} /> : <People people={people} matched={s.matched} onDelete={askDelete} />}
          </div>

          <Admins ask={setAsk} onAdd={(m, after) => run(async () => { const r = await api.adminAddAdmin(m); after(); return r; }, r => `เพิ่ม ${r} เป็นแอดมินแล้ว`)} onRemove={m => run(() => api.adminRemoveAdmin(m), hide.shown('a:' + m) ? `ลบ ${m} แล้ว` : 'ลบแอดมินแล้ว')} />

          <ImportOld year={s.year} ask={setAsk} onDone={(y, p, after) => run(async () => { const r = await api.adminImportHistory(y, p); after(); return r; }, r => `นำเข้าปี ${y} แล้ว` + (r.bumped ? ` · เปิดรับปี ${r.bumped}` : ''))} />

          {api.IS_DEMO && <p className="t-small muted adm__demo">ข้อมูลตัวอย่าง (ต้นแบบ) · <button className="link" onClick={() => run(api.adminResetDemo, 'รีเซ็ตข้อมูลตัวอย่างแล้ว')}>รีเซ็ตข้อมูลตัวอย่าง</button></p>}
        </div>
      </section>

      {ask && <Confirm ask={ask} onClose={() => setAsk(null)} />}
    </div>
  );
}
