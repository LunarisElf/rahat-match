import { useEffect, useState, useCallback, useRef } from 'react';
import * as api from './api.js';
import './App.css';
import { SplitText, Scramble, Stagger, Marquee, StickySteps, useInteractions } from './motion.jsx';
import { LetterFlight } from './flight.jsx';
import AdminDashboard, { Confirm } from './admin.jsx';
import History from './history.jsx';
import { LineArt } from './lines.jsx';
import { WaveText } from './interact.jsx';
import { Envelope, HintList, DemoHints, GuessBox, HintIdeas, ShuffleBoard, Count, confetti, buzz, thaiDate, tabKeys } from './fun.jsx';
import { useTheme } from './theme.js';
import { RevealMoment } from './reveal.jsx';
import './dark.css';   // dark-mode overrides sit on top of every component's styles
import { useWorld, syncWorld } from './world.js';
import { BeachScene, PairSign } from './beach.jsx';
import './beach.css';   // last: the beach world (day and night) sits on top of both modes

const useDb = () => {
  const [, force] = useState(0);
  useEffect(() => api.subscribe(() => force(n => n + 1)), []);
};
const clip = (t, n = 28) => (t.length > n ? t.slice(0, n - 1) + '…' : t);
const roleName = r => (r === 'senior' ? 'พี่รหัส' : 'น้องรหัส');
const SONG_RE = /^https:\/\/(open\.spotify\.com|(www\.|m\.|music\.)?youtube\.com|youtu\.be|soundcloud\.com|music\.apple\.com)\//;
const SONG_NOTE = 'วางลิงก์จาก Spotify, YouTube, SoundCloud หรือ Apple Music';
const songError = u => (u && u.trim() && !SONG_RE.test(u.trim()) ? 'ใช้ลิงก์จาก Spotify, YouTube, SoundCloud หรือ Apple Music' : '');

/* ── small parts ── */

// the school emblem (โรงเรียนวังไกลกังวล ในพระบรมราชูปถัมภ์) as the logo
function Mark() { return <img className="emblem" src="./school-96.png" srcSet="./school-96.png 1x, ./school-192.png 2x" width="36" height="36" alt="" />; }

// Google's own four-colour G
function GoogleG() {
  return (
    <svg className="g-mark" width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}
function GoogleButton({ onClick, busy, children = 'เข้าสู่ระบบด้วย Google' }) {
  return <button type="button" className="btn btn-google" onClick={onClick} disabled={busy}><GoogleG />{busy ? 'กำลังเชื่อมต่อ…' : children}</button>;
}
// runs a Google sign-in and reports its error in Thai
function useGoogle(after) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const run = async () => {
    setBusy(true); setErr('');
    try { await after(await api.signInGoogle()); }
    catch (e) { setErr(api.errText(e, 'เข้าสู่ระบบไม่สำเร็จ ลองใหม่')); }
    finally { setBusy(false); }
  };
  return { run, busy, err };
}

// switch Google account: asks first, then signs out and opens the account picker
function SwitchAccount({ email, go, link }) {
  const [ask, setAsk] = useState(false);
  const g = useGoogle(me => go?.(me ? 'me' : 'register'));
  return (
    <>
      <button type="button" className={link ? 'btn-switch btn-switch--link' : 'btn btn-switch'} onClick={() => setAsk(true)}>
        <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M4 7h11l-3-3M16 13H5l3 3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
        เปลี่ยนบัญชี
      </button>
      {g.err && <p className="field__error" role="alert">{g.err}</p>}
      {ask && <Confirm onClose={() => setAsk(false)} ask={{
        q: 'เปลี่ยนบัญชี Google?',
        d: `จะออกจาก ${email} แล้วให้เลือกบัญชีใหม่ ข้อมูลที่ลงทะเบียนไว้กับบัญชีนี้ยังอยู่ครบ`,
        ok: 'เปลี่ยนบัญชี',
        go: async () => { setAsk(false); await api.signOut(); g.run(); },
      }} />}
    </>
  );
}

function Footer() {
  useDb();
  const s = api.getStatus();
  return (
      <footer className="app-foot">
      <div className="wrap app-foot__row">
        <span className="nav__logo"><Mark />คู่รหัส</span>
        <span className="t-small muted">Sci-Math WK · {s.year}</span>
        <a className="link t-small" href="#admin">แอดมิน</a>
      </div>
      {api.IS_DEMO && <div className="wrap app-foot__demo t-small muted">
        <span>ตัวอย่างหลังสุ่ม (ต้นแบบ):</span>
        {[['demo-senior', 'หน้าพี่'], ['demo-junior', 'หน้าน้อง'], ['demo-alone', 'พี่ที่ไม่มีน้อง'], ['demo-admin', 'แอดมิน']].map(([h, t]) => (
          <button key={h} type="button" className="text-btn" onClick={() => { location.hash = h; location.reload(); }}>{t}</button>
        ))}
      </div>}
    </footer>
  );
}

/* ── nav ── */

// light / dark: an icon in the bar, a labelled row in the phone menu. It shows where it will take you.
function ThemeToggle() {
  const [theme, toggle] = useTheme();
  const label = theme === 'dark' ? 'โหมดสว่าง' : 'โหมดมืด';
  return (
    <button type="button" className="theme-btn" onClick={toggle} aria-label={`เปลี่ยนเป็น${label}`} title={`เปลี่ยนเป็น${label}`}>
      {theme === 'dark'
        ? <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" /></svg>
        : <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" /></svg>}
      <span className="theme-btn__label" aria-hidden="true">{label}</span>
    </button>
  );
}

// the world switch: the default navy world or "ทะเล". Like the light/dark switch it names where it takes you, and it
// carries a label on wide screens too; a dot marks it as new until the visitor has tried it once.
const WORLD_SEEN = 'rm-world-seen';
function WorldToggle() {
  const [world, toggle] = useWorld();
  const label = world === 'beach' ? 'ธีมกรมท่า' : 'ธีมทะเล';
  const [fresh, setFresh] = useState(() => { try { return !localStorage.getItem(WORLD_SEEN) && world !== 'beach'; } catch { return false; } });
  const click = () => { try { localStorage.setItem(WORLD_SEEN, '1'); } catch { /* private mode */ } setFresh(false); toggle(); };
  return (
    <button type="button" className={'world-btn' + (fresh ? ' is-fresh' : '')} onClick={click} aria-label={`เปลี่ยนเป็น${label}`} title={`เปลี่ยนเป็น${label}`}>
      {world === 'beach'
        ? <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="6" width="18" height="13" rx="2" /><path d="m3.5 7 8.5 6.5L20.5 7" /></svg>
        : <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M2 18c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2" /><circle cx="12" cy="10" r="3.2" /><path d="M12 3v1.5M5.6 5.6l1 1M18.4 5.6l-1 1M4 11h1.5M18.5 11H20" /></svg>}
      <span className="world-btn__label" aria-hidden="true">{label}</span>
    </button>
  );
}

function Nav({ view, go, me, begin, starting }) {
  useDb();
  const st = api.getStatus();
  const closed = st.matched || st.locked;   // after the draw a visitor can only sign in, not register
  const phase = st.revealed ? 'เฉลยแล้ว' : st.matched ? 'สุ่มคู่แล้ว' : st.locked ? 'ปิดรับ' : 'เปิดรับ';
  // a junior away from their page sees how many hints arrived since they last looked
  const rev = me && view !== 'me' && st.matched ? api.getMyReveal(me.id) : null;
  const fresh = rev?.role === 'junior' && !rev.revealed ? Math.max(0, (rev.senior?.hints.length ?? 0) - api.seenHints(`${me.id}-${st.matchedAt}`)) : 0;
  const cur = v => (view === v ? 'page' : undefined);
  // the kit opens the phone sheet (system.js); keyboard users land in it and Tab stays inside it until it closes
  const navRef = useRef(null);
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const items = () => [...nav.querySelectorAll('.nav__links a, .nav__links button, .nav__actions button, .nav__toggle')].filter(el => el.getClientRects().length && !el.disabled);
    let open = nav.classList.contains('is-open');
    const mo = new MutationObserver(() => {
      const now = nav.classList.contains('is-open');
      if (now && !open) requestAnimationFrame(() => nav.querySelector('.nav__links .nav__link')?.focus());
      open = now;
    });
    mo.observe(nav, { attributes: true, attributeFilter: ['class'] });
    const onKey = e => {
      if (e.key !== 'Tab' || !nav.classList.contains('is-open')) return;
      const list = items();
      if (!list.length) return;
      const i = list.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); list[list.length - 1].focus(); }
      else if (!e.shiftKey && (i === -1 || i === list.length - 1)) { e.preventDefault(); list[0].focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => { mo.disconnect(); document.removeEventListener('keydown', onKey); };
  }, []);
  return (
    <header className="nav" ref={navRef}>
      <div className="wrap nav__bar">
        <a className="skip-link" href="#main" onClick={e => { e.preventDefault(); document.getElementById('main')?.focus(); }}>ข้ามไปที่เนื้อหา</a>
        <a className="nav__logo" href="#main" onClick={e => { e.preventDefault(); go('home'); }}><Mark />คู่รหัส<span className="nav__year">{st.year}</span></a>
        <span className={'nav__phase is-' + (st.revealed ? 'rev' : st.matched ? 'drawn' : st.locked ? 'locked' : 'open')}><span className="sr-only">สถานะรอบนี้: </span>{phase}</span>
        <nav className="nav__links" aria-label="เมนูหลัก">
          <div className="nav__item"><a className="nav__link" href="#how" onClick={() => view !== 'home' && go('home', 'how')}>วิธีจับคู่</a></div>
          <div className="nav__item"><a className="nav__link" href="#secret" onClick={() => view !== 'home' && go('home', 'secret')}>ลองเปิดคำใบ้</a></div>
          <div className="nav__item"><a className="nav__link" href="#history" aria-current={cur('history')}>ประวัติ</a></div>
          <div className="nav__item nav__item--theme"><WorldToggle /><ThemeToggle /></div>
        </nav>
        <div className="nav__actions">
          {view === 'register' || view === 'admin' ? null
            : me && view === 'me'
            ? <button className="btn btn--secondary" onClick={() => { api.signOut(); go('home'); }}>ออกจากระบบ</button>
            : me
            ? <button className="btn btn--primary nav__me" onClick={() => go('me')}>ดูหน้าของฉัน{fresh > 0 && <span className="nav__new" aria-label={`คำใบ้ใหม่ ${fresh} อัน`}>{fresh}</span>}</button>
            : closed && api.getAccount()
            ? null   // signed in but not in this round: the home card says why, no button to press
            : closed
            ? <button className="btn btn--primary" disabled={starting} onClick={begin}>{starting ? 'กำลังเชื่อมต่อ…' : 'เข้าสู่ระบบ'}</button>
            : <button className="btn btn--primary" disabled={starting} onClick={begin}>{starting ? 'กำลังเชื่อมต่อ…' : 'ลงทะเบียน'}</button>}
        </div>
        <button className="nav__toggle" type="button" aria-expanded="false" aria-label="เมนู">
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
        </button>
      </div>
    </header>
  );
}

/* ── home ── */

function SignIn({ go }) {
  useDb();
  const acct = api.getAccount();
  const st = api.getStatus();
  const g = useGoogle(me => go(me ? 'me' : 'register'));

  if (acct) {
    const closed = st.matched || st.locked;
    return (
      <div className="card signin">
        <p className="t-label">เข้าสู่ระบบอยู่</p>
        <p className="signin__title signin__mail">{acct.email}</p>
        <p className="muted">{closed ? 'บัญชีนี้ไม่ได้ลงทะเบียนในรอบนี้ และตอนนี้ปิดรับแล้ว ติดต่อแอดมินถ้าตกหล่น' : 'บัญชีนี้ยังไม่ได้ลงทะเบียนปีนี้'}</p>
        <div className="btn-row">
          {!closed && <button className="btn btn--primary" onClick={() => go('register')}>ลงทะเบียนต่อ</button>}
          <SwitchAccount email={acct.email} go={go} />
        </div>
      </div>
    );
  }
  return (
    <div className="card signin">
      <h2 className="signin__title">เข้าสู่ระบบ</h2>
      <p className="muted">{st.matched || st.locked ? 'ใช้บัญชี Google ที่ลงทะเบียนไว้ ซองของคุณรออยู่ ชื่อและอีเมลใน Google ไม่ถูกแสดงให้ใครเห็น' : 'ใช้บัญชี Google ครั้งแรกจะพาไปลงทะเบียนต่อ ชื่อและอีเมลใน Google ไม่ถูกแสดงให้ใครเห็น'}</p>
      <div className="btn-row"><GoogleButton onClick={g.run} busy={g.busy} /></div>
      {g.err && <p className="field__error" role="alert">{g.err}</p>}
    </div>
  );
}

/* "สามขั้น": the hero's sealed letter, carried through the steps on navy.
   1 the letter is written (open, letter up), 2 the draw seals it (???), 3 hints arrive while it stays sealed. */
function HowScene({ step }) {
  return (
    <div className="hs" data-step={step}>
      <div className="env hs__env">
        <span className="env__back" />
        <span className="env__letter"><span className="env__line" /><span className="env__line short" /><span className="env__line" /></span>
        <span className="env__front" />
        <span className="env__flap" />
        <span className="env__seal">???</span>
      </div>
      <div className="hs__items">
        <ol className="hs__form"><li>เข้าสู่ระบบด้วย Google</li><li>ชื่อเล่น: ฟอร์ด</li><li className="ghost">พี่รหัส</li></ol>
        <div className="hs__pair"><span className="hs__s">พี่</span><i /><span>น้อง</span><i /><span>น้อง</span></div>
        <ol className="hs__hints"><li>พี่นั่งแถวหน้าคาบเคมี</li><li>พี่ใส่นาฬิกาสีดำ</li><li className="ghost">น้องเดา: ฟอร์ด?</li></ol>
      </div>
    </div>
  );
}

function Home({ go, me, begin, starting, startErr }) {
  const s = api.getStatus();
  const acct = api.getAccount();
  const closed = s.matched || s.locked;
  const phase = s.revealed ? 'เฉลยแล้ว' : s.matched ? 'สุ่มคู่แล้ว' : s.locked ? 'ปิดรับลงทะเบียน' : 'เปิดรับลงทะเบียน';
  const day = !s.revealed && thaiDate(s.revealAt);
  // after the draw the only thing a visitor can do is sign in and open their envelope: every home button says so
  const signInLabel = s.matched ? 'เข้าสู่ระบบเพื่อเปิดซอง' : 'เข้าสู่ระบบ';
  const fact = s.matched ? (day ? `เข้าสู่ระบบเพื่อเปิดซอง · เฉลย${day}` : 'เข้าสู่ระบบเพื่อเปิดซอง')
    : <>พี่ <Count value={s.seniors} /> คน น้อง <Count value={s.juniors} /> คน</>;

  const steps = [
    { title: 'เข้าด้วย Google แล้วลงชื่อ', text: 'ไม่ต้องตั้งรหัส เลือกว่าเป็นพี่หรือน้อง เขียนข้อความถึงคู่ ฝากเพลงได้หนึ่งเพลง ใช้เวลาไม่ถึงนาที' },
    { title: 'แอดมินสุ่มคู่', text: 'พี่หนึ่งคนได้น้องหนึ่งหรือสองคน ขึ้นกับจำนวนที่ลงทะเบียน ทุกคนเปิดซองพร้อมกัน' },
    { title: 'พี่ส่งคำใบ้ น้องเดา', text: 'พี่เพิ่มคำใบ้ได้ทุกเมื่อ น้องมีสิทธิ์เดาสามครั้ง แล้วรอเฉลยวันเดียวกัน' },
  ];
  const stepVisual = i => <HowScene step={i} />;

  return (
    <>
      <section className="section--hero hero-app ground-inverse">
        <LineArt variant="hero" />
        <BeachScene variant="hero" />
        <div className="wrap grid grid--middle">
          <div className="span-6 hero-copy">
            <p className="hero-school"><img src="./school-96.png" srcSet="./school-96.png 1x, ./school-192.png 2x" width="44" height="44" alt="ตราโรงเรียนวังไกลกังวล" /><span>โรงเรียนวังไกลกังวล<br /><span className="hero-school__sub">ในพระบรมราชูปถัมภ์</span></span></p>
            <p className="hero-status"><strong>{phase}</strong><span>{fact}</span></p>
            <h1>
              <SplitText text="จับคู่พี่รหัสกับน้องรหัส" className="t-line t-solid" />
              {' '}<WaveText key={s.year} text={`Sci-Math WK ${s.year}`} className="hero-year nowrap" delay={360} />
            </h1>
            <p className="t-lead measure hero-lead">น้องได้ข้อความ คำใบ้ และเพลงจากพี่ ส่วนชื่อพี่เก็บไว้จนถึงวันเฉลย</p>
            <div className="btn-row hero-actions">
              {!me && !(closed && acct) && <button className="btn btn--primary" disabled={starting} onClick={begin}>{starting ? 'กำลังเชื่อมต่อ…' : closed ? signInLabel : 'ลงทะเบียนเป็นพี่หรือน้อง'}</button>}
              <a className="btn btn--secondary" href="#how">ดูวิธีจับคู่</a>
            </div>
            {!me && !closed && <p className="hero-note">ใช้บัญชี Google ไม่ต้องตั้งรหัส ลงทะเบียนไว้แล้วก็กดปุ่มนี้ ระบบจะพาไปหน้าของคุณ</p>}
            {!me && closed && startErr && <p className="hero-note is-error" role="alert">{startErr}</p>}
            {!me && closed && !acct && <p className="hero-closed" role="status">{s.matched ? 'สุ่มคู่แล้ว ลงทะเบียนเพิ่มไม่ได้ ใครลงทะเบียนไว้ กดปุ่มนี้ด้วยบัญชี Google เดิมเพื่อเปิดซอง ถ้าตกหล่นติดต่อแอดมิน' : 'แอดมินปิดรับลงทะเบียนไว้ชั่วคราว ใครลงทะเบียนไว้แล้วเข้าสู่ระบบดูหน้าของตัวเองได้'}</p>}
          </div>
          {(me || acct)
            ? <div id="signin" className="span-5 start-8 hero-side ground-base">{me ? <MeCard me={me} go={go} /> : <SignIn go={go} />}</div>
            : <div className="span-5 start-8 hero-side hero-letter" aria-hidden="true">
                <div className="env env--hero">
                  <span className="env__back" />
                  <span className="env__letter"><span className="env__line" /><span className="env__line short" /><span className="env__line" /></span>
                  <span className="env__front" />
                  <span className="env__flap" />
                  <span className="env__seal">???</span>
                </div>
                <p className="hero-letter__cap">จดหมายจากคู่ของคุณ เปิดได้หลังวันสุ่มคู่</p>
              </div>}
          {!(me || acct) && <LetterFlight />}
        </div>
      </section>

      <Marquee className="marquee--band" label="ตัวอย่างคำใบ้" items={['พี่ชอบชาเย็นหวานน้อย', 'พี่นั่งแถวหน้าคาบเคมี', 'ชื่อพี่มีสามพยางค์', 'พี่อยู่ชมรมดนตรี', 'พี่ใส่นาฬิกาสีดำทุกวัน', 'พี่ชอบแมวมากกว่าหมา', 'พี่เล่นบาสทุกเย็น', 'พี่สูงกว่า 175']} />

      <section id="how" className="how-sec" aria-labelledby="how-h">
        <BeachScene variant="sea-0" />
        <div className="wrap how-head"><SplitText as="h2" onView text="สามขั้น จากลงชื่อถึงวันเฉลย" className="" /><span id="how-h" className="sr-only">วิธีจับคู่</span></div>
        <StickySteps steps={steps} renderVisual={stepVisual} renderStage={stepVisual} />
      </section>

      <section className="statement" aria-label="ความลับ">
        <BeachScene variant="sea-a" />
        <div className="wrap"><p className="word-hl statement__text">น้องเห็นข้อความ เห็นคำใบ้ เห็นเพลงที่พี่ฝากไว้ <mark>แต่ไม่เห็นชื่อพี่</mark> จนกว่าจะถึงวันเฉลย</p></div>
      </section>

      <section id="secret" className="ground-surface">
        <BeachScene variant="sea-b" />
        <div className="wrap grid grid--middle">
          <div className="span-5 stack-5">
            <SplitText as="h2" onView text="ลองเปิดคำใบ้ดู" />
            <p className="t-lead">แตะปุ่มในการ์ดเพื่อเปิดคำใบ้ทีละอัน แบบที่น้องจะเห็นจริง</p>
            <Stagger as="ul" className="checks">
              <li>เข้าด้วย Google ไม่มีรหัสให้ใครแอบดู</li>
              <li>แต่ละคนแก้ได้แค่ข้อมูลของตัวเอง</li>
              <li>สุ่มคู่และเฉลยได้เฉพาะแอดมิน</li>
              <li>ชื่อพี่ไม่ได้ส่งมาที่เครื่องน้องเลย จะเปิดดูโค้ดก็ไม่เจอ</li>
            </Stagger>
          </div>
          <div className="span-6 start-7">
            <RevealCard name={null} message="ยินดีต้อนรับสู่สายวิทย์-คณิตนะ เหนื่อยเมื่อไหร่ทักมาได้" label="พี่รหัสของคุณ (ตัวอย่าง)" demo>
              <DemoHints hints={['พี่นั่งแถวหน้าในคาบเคมี', 'พี่ใส่นาฬิกาสีดำทุกวัน', 'ชื่อพี่ขึ้นต้นด้วย ฟ']} />
            </RevealCard>
          </div>
        </div>
      </section>

      <section className="closer ground-inverse">
        <LineArt variant="band" />
        <BeachScene variant="deep" />
        <div className="wrap">
          <p className="closer__line">ใครคือพี่รหัสของคุณ?</p>
          <div className="btn-row">
            {me ? <button className="btn btn--primary" onClick={() => go('me')}>ไปหน้าของฉัน</button>
              : closed && acct ? null : <button className="btn btn--primary" disabled={starting} onClick={begin}>{closed ? signInLabel : 'ลงทะเบียนเลย'}</button>}
          </div>
        </div>
      </section>

    </>
  );
}

/* ── the reveal: the page's one moment ── */

function RevealCard({ name, message, song, hints = [], seen, label, demo, revealed, sign, children }) {
  const signed = sign && !revealed;
  return (
    <div className={'reveal tilt' + (demo ? ' reveal--demo' : '') + (signed ? ' has-sign' : '')}>
      {signed && <PairSign seed={sign.seed} mine={sign.mine} />}
      <p className="t-label reveal__label">{label}</p>
      <p className={'reveal__name' + (name ? '' : ' is-secret') + (revealed ? ' is-revealed' : '')}>{name || (demo ? <Scramble text="???" trigger="hover" /> : '???')}</p>
      {/* the sign is a stand-in, not a clue: say so, in the beach world where the sign shows */}
      {signed && <p className="pair-sign__note world-only">{sign.mine ? 'สัญลักษณ์ที่มุมการ์ดคือสิ่งที่น้องเห็นแทนชื่อคุณจนถึงวันเฉลย' : 'สัญลักษณ์ที่มุมการ์ดใช้แทนชื่อพี่จนถึงวันเฉลย ไม่ใช่คำใบ้'}</p>}
      <p className="reveal__msg">{message || <span className="muted">ไม่ได้เขียนข้อความ</span>}</p>
      {song?.url && <a className="link reveal__song" href={song.url} target="_blank" rel="noopener noreferrer">{song.title || 'เปิดเพลงที่ฝากไว้'}</a>}
      {hints.length > 0 && <div className="reveal__hints"><HintList hints={hints} seen={seen ?? hints.length} dark /></div>}
      {children}
    </div>
  );
}

/* ── the frame every task page shares with home, history and admin: a compact navy head with the line art, then the work on white ── */
function Page({ title, badge, lead, note, actions, children }) {
  return (
    <>
      <section className="page-head ground-inverse" data-enter>
        <LineArt variant="band" />
        <BeachScene variant="band" />
        <div className="wrap">
          <h1>{title}</h1>
          {badge && <p className="name-badge">{badge}</p>}
          {lead && <p className="t-lead page-head__lead">{lead}</p>}
          {note && <p className="page-head__note">{note}</p>}
          {actions && <div className="btn-row page-head__actions">{actions}</div>}
        </div>
      </section>
      {children && <section className="page-body"><div className="wrap">{children}</div></section>}
    </>
  );
}

/* ── register ── */

function Register({ go, startErr }) {
  useDb();
  const acct = api.getAccount();
  const [f, setF] = useState({ role: '', name: '', message: '', songUrl: '' })   // no default role: a junior who skims must not land as a senior;
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const g = useGoogle(me => { if (me) go('me'); });
  const set = k => e => setF({ ...f, [k]: e.target.value });
  // cancel with something written asks first: a message is easy to lose and slow to write again
  const [leave, setLeave] = useState(false);
  const cancel = () => (f.name.trim() || f.message.trim() || f.songUrl.trim() ? setLeave(true) : go('home'));

  const submit = async e => {
    e.preventDefault();
    const x = {};
    if (!f.role) x.role = 'เลือกก่อนว่าเป็นพี่รหัสหรือน้องรหัส';
    if (!f.name.trim()) x.name = 'เขียนชื่อเล่นที่เพื่อนเรียก';
    else if (f.name.trim().length > 30) x.name = 'ชื่อยาวได้ไม่เกิน 30 ตัวอักษร';
    if (songError(f.songUrl)) x.songUrl = songError(f.songUrl);
    setErrs(x);
    if (x.role) document.querySelector('.role input')?.focus();
    else if (x.name) document.getElementById('r-name')?.focus();
    if (Object.keys(x).length) return;
    setBusy(true);
    try {
      if (await api.nameExists(f.name)) { setErrs({ name: 'มีคนใช้ชื่อนี้แล้ว เติมอักษรย่อนามสกุลต่อท้ายได้' }); return; }
      await api.register({ name: f.name, role: f.role, message: f.message.trim(), song: f.songUrl ? { url: f.songUrl, title: '' } : null });
      confetti();
      go('me');
    } catch (e2) { setErrs({ form: api.errText(e2, 'บันทึกไม่สำเร็จ ลองใหม่') }); }
    finally { setBusy(false); }
  };

  const st = api.getStatus();
  const me = api.getSession();
  if (me) {
    return <Page title="ลงทะเบียนแล้ว" badge={`${roleName(me.role)} · ${me.name}`} lead="บัญชีนี้ลงทะเบียนปีนี้แล้ว ไปดูหน้าของคุณได้เลย"
      actions={<button className="btn btn--primary" onClick={() => go('me')}>ไปหน้าของฉัน</button>} />;
  }
  if (st.matched || st.locked) {
    return (
      <Page title={st.matched ? 'สุ่มคู่ไปแล้ว' : 'ปิดรับลงทะเบียนชั่วคราว'}
        lead={st.matched ? 'รอบนี้ลงทะเบียนเพิ่มไม่ได้แล้ว ถ้าตกหล่น ติดต่อแอดมินให้เพิ่มชื่อ' : 'แอดมินปิดรับไว้ก่อน ลองกลับมาใหม่ภายหลัง'}
        note={acct && <>เข้าสู่ระบบด้วย <strong>{acct.email}</strong></>}
        actions={<><button className="btn btn--secondary" onClick={() => go('home')}>กลับหน้าแรก</button>{acct && <SwitchAccount email={acct.email} go={go} />}</>} />
    );
  }

  return (
    <Page title={acct ? 'บอกเราว่าคุณเป็นใคร' : 'เข้าสู่ระบบด้วย Google'} badge={`ขั้น ${acct ? 2 : 1} จาก 2`}
      lead={!acct
        ? 'ใช้บัญชีไหนก็ได้ ไม่ต้องจำรหัสเพิ่ม เว็บนี้ใช้แค่บัญชีไว้ยืนยันว่าเป็นคุณ ไม่โชว์ชื่อหรืออีเมลใน Google ให้ใครเห็น'
        : f.role === 'senior'
        ? 'น้องจะได้อ่านข้อความนี้หลังสุ่ม แต่จะไม่รู้ว่าใครเขียน อย่าใส่ชื่อ ไอจี หรืออะไรที่บอกตัวตน'
        : f.role === 'junior'
        ? 'พี่จะได้อ่านข้อความนี้หลังสุ่ม ใส่ไอจีหรือช่องทางติดต่อไว้ด้วยก็ได้ พี่จะทักไปเอง'
        : 'เลือกก่อนว่าเป็นพี่รหัสหรือน้องรหัส แล้วเขียนข้อความถึงคู่ คู่จะได้อ่านหลังสุ่ม'}>
      <div className={acct ? 'reg-wrap' : 'page-narrow'}>
        {!acct ? (
          <div className="card stack-5">
            <div className="btn-row"><GoogleButton onClick={g.run} busy={g.busy} /></div>
            {(g.err || startErr) && <p className="field__error" role="alert">{g.err || startErr}</p>}
            <p className="t-small muted">ลงทะเบียนไว้แล้ว? กดปุ่มเดียวกันนี้ ระบบจะพาไปหน้าของคุณ</p>
          </div>
        ) : (
          <div className="reg-layout">
          <form className="card stack-5" onSubmit={submit} noValidate>
              <div className="reg-acct t-small"><span>ลงทะเบียนด้วย <strong>{acct.email}</strong></span> <SwitchAccount email={acct.email} go={go} link /></div>
              <fieldset className="roles" aria-invalid={!!errs.role} aria-describedby={errs.role ? 'r-role-err' : undefined}>
                <legend className="t-label">คุณคือ</legend>
                {['senior', 'junior'].map(r => (
                  <label key={r} className={'role' + (f.role === r ? ' is-on' : '')}>
                    <input type="radio" name="role" value={r} checked={f.role === r} onChange={e => { set('role')(e); setErrs(x => ({ ...x, role: undefined })); }} />
                    <span className="role__name">{roleName(r)}</span>
                    <span className="t-small muted">{r === 'senior' ? 'ส่งคำใบ้ให้น้อง' : 'รอคำใบ้จากพี่'}</span>
                  </label>
                ))}
                {errs.role && <p className="field__error roles__err" id="r-role-err">{errs.role}</p>}
              </fieldset>
              <div className="field"><label htmlFor="r-name">ชื่อเล่น</label>
                <input id="r-name" value={f.name} onChange={set('name')} autoComplete="nickname" aria-invalid={!!errs.name} aria-describedby="r-name-note r-name-err" />
                <p className="t-small muted" id="r-name-note">{f.role === 'senior' ? 'ชื่อที่เพื่อนในโรงเรียนเรียก น้องจะค้นหาและเดาจากชื่อนี้' : f.role === 'junior' ? 'ชื่อที่เพื่อนในโรงเรียนเรียก พี่จะเห็นชื่อนี้' : 'ชื่อที่เพื่อนในโรงเรียนเรียก คู่จะเห็นหรือเดาจากชื่อนี้'}</p>
                {errs.name && <p className="field__error" id="r-name-err">{errs.name}</p>}</div>
              <div className="field"><label htmlFor="r-msg">{f.role === 'senior' ? 'ข้อความถึงน้อง (ไม่ใส่ชื่อหรือไอจี)' : f.role === 'junior' ? 'ข้อความถึงพี่' : 'ข้อความถึงคู่'}</label>
                <textarea id="r-msg" value={f.message} onChange={set('message')} maxLength={280} aria-describedby="r-msg-note" />
                <p className="t-small muted" id="r-msg-note">{f.message.length}/280</p></div>
              <div className="field"><label htmlFor="r-song">ลิงก์เพลงที่ฝากให้คู่ (ไม่ใส่ก็ได้)</label>
                <input id="r-song" type="url" inputMode="url" value={f.songUrl} onChange={set('songUrl')} aria-invalid={!!errs.songUrl} aria-describedby="r-song-note r-song-err" />
                <p className="t-small muted" id="r-song-note">{SONG_NOTE}</p>
                {errs.songUrl && <p className="field__error" id="r-song-err">{errs.songUrl}</p>}</div>
              {errs.form && <p className="field__error" role="alert">{errs.form}</p>}
              <p className="t-small muted reg-final">ชื่อเล่นและบทบาทแก้เองไม่ได้หลังลงทะเบียน ตรวจให้ถูกก่อนกด</p>
              <div className="btn-row">
                <button className="btn btn--primary" type="submit" disabled={busy}>{busy ? 'กำลังบันทึก…' : f.role ? `ลงทะเบียนเป็น${roleName(f.role)}` : 'ลงทะเบียน'}</button>
                <button className="btn btn--secondary" type="button" onClick={cancel}>ยกเลิก</button>
              </div>
              {leave && <Confirm onClose={() => setLeave(false)} ask={{
                q: 'ทิ้งสิ่งที่เขียนไว้?',
                d: 'ยังไม่ได้ลงทะเบียน ถ้ากลับหน้าแรกตอนนี้ ชื่อเล่นและข้อความที่เขียนไว้จะหายไป',
                ok: 'ทิ้งแล้วกลับหน้าแรก',
                go: () => { setLeave(false); go('home'); },
              }} />}
            </form>
            {/* wide screens: what the partner will read, updated as you type (decorative: the form says it all) */}
            <aside className="reg-preview" aria-hidden="true" inert>
              <p className="t-label reg-preview__label">{f.role === 'senior' ? 'น้องจะเห็นแบบนี้หลังสุ่มคู่' : f.role === 'junior' ? 'พี่จะเห็นแบบนี้หลังสุ่มคู่' : 'คู่ของคุณจะเห็นแบบนี้หลังสุ่มคู่'}</p>
              <RevealCard label={f.role === 'junior' ? 'น้องรหัสของคุณ' : f.role === 'senior' ? 'พี่รหัสของคุณ' : 'คู่ของคุณ'} name={f.role === 'junior' ? (f.name.trim() || 'ชื่อเล่นของคุณ') : null}
                message={f.message.trim()} song={f.songUrl.trim() && !songError(f.songUrl) ? { url: f.songUrl.trim(), title: 'เพลงที่คุณฝากไว้' } : null} />
            </aside>
          </div>
        )}
      </div>
    </Page>
  );
}

/* ── signed-in ── */

// reveal day: the card says who; this line says how the guessing went
const verdict = (guesses, name) => {
  const k = guesses.indexOf(name);
  if (k === 0) return 'เดาถูกตั้งแต่ครั้งแรก เก่งมาก ไปทักพี่ได้เลย';
  if (k > 0) return `เดาถูกในครั้งที่ ${k + 1} ไปทักพี่ได้เลย`;
  if (guesses.length) return `เดาไป ${guesses.length} ครั้ง พี่หลบเก่ง ไปทักพี่ได้เลย`;
  return 'ชื่อพี่อยู่ในการ์ดแล้ว ไปทักพี่ได้เลย';
};

function MeCard({ me, go }) {
  return (
    <div className="card signin">
      <p className="t-label">เข้าสู่ระบบอยู่</p>
      <p className="signin__title">{roleName(me.role)} {me.name}</p>
      <div className="btn-row">
        <button className="btn btn--primary" onClick={() => go('me')}>ไปหน้าของฉัน</button>
        <button className="btn btn--secondary" onClick={() => { api.signOut(); go('home'); }}>ออกจากระบบ</button>
      </div>
    </div>
  );
}

function Me({ me, go }) {
  useDb();
  const reveal = api.getMyReveal(me.id);
  const [tab, setTab] = useState(0);
  const [drafts, setDrafts] = useState({});
  const [hintErr, setHintErr] = useState('');
  const [added, setAdded] = useState('');   // '<juniorId>:<index>' of the hint just sent, for its landing
  const [busy, setBusy] = useState(false);
  const out = () => { api.signOut(); go('home'); };
  // delete waits a few seconds so a mis-tap can be undone; only one delete waits at a time
  const [pending, setPending] = useState(null);   // { jid, i } of the hint waiting to be deleted
  const pend = useRef({ p: null, timer: 0 });
  const commitRemove = async () => {
    const { p, timer } = pend.current;
    if (!p) return;
    clearTimeout(timer); pend.current = { p: null, timer: 0 }; setPending(null);
    try { await api.removeHint(me.id, p.jid, p.i); } catch (e) { setHintErr(api.errText(e)); }
  };
  const askRemove = async i => {
    const prev = pend.current.p;
    const jid = reveal.juniors[Math.min(tab, reveal.juniors.length - 1)].id;
    if (prev) { await commitRemove(); if (prev.jid === jid && i > prev.i) i -= 1; }   // the earlier delete shifted this one up
    const p = { jid, i };
    pend.current = { p, timer: setTimeout(commitRemove, 5000) };
    setPending(p); setHintErr('');
  };
  const undoRemove = () => { clearTimeout(pend.current.timer); pend.current = { p: null, timer: 0 }; setPending(null); };
  useEffect(() => () => { commitRemove(); }, []);   // eslint-disable-line react-hooks/exhaustive-deps -- leaving the page keeps the delete
  // phones only (the nav carries it on desktop): a quiet text button at the end, not a bar as heavy as the content
  const signOutRow = <div className="me-out"><button type="button" className="text-btn me-out__btn" onClick={out}>ออกจากระบบ</button></div>;
  const [msg, setMsg] = useState(me.message || '');
  const [song, setSong] = useState(me.song?.url || '');
  const [songErr, setSongErr] = useState('');
  const [note, setNote] = useState('');
  const st = api.getStatus();
  const pairKey = `${me.id}-${st.matchedAt}`;
  // senior with two juniors: one hint can go to both; each junior tab shows a dot when they guessed since you last looked
  const [toAll, setToAll] = useState(false);
  const seenKey = jid => `rm-seen-guesses-${pairKey}-${jid}`;
  const seenGuesses = jid => { try { return +localStorage.getItem(seenKey(jid)) || 0; } catch { return 0; } };
  const [opened, setOpened] = useState(() => api.envelopeOpened(pairKey));
  const [seenAtOpen] = useState(() => api.seenHints(pairKey));   // badge stays for this visit
  const myHints = reveal?.role === 'junior' ? reveal.senior?.hints.length ?? 0 : 0;
  useEffect(() => { if (opened && reveal?.role === 'junior') api.markHintsSeen(pairKey, myHints); }, [opened, myHints, pairKey, reveal?.role]);
  const revealKey = pairKey + '-rev';
  const [revOpened, setRevOpened] = useState(() => api.envelopeOpened(revealKey));
  useEffect(() => {
    if (!reveal || reveal.role === 'junior' || !reveal.juniors.length || !opened) return;
    const cur = reveal.juniors[Math.min(tab, reveal.juniors.length - 1)];
    try { localStorage.setItem(seenKey(cur.id), String(cur.guesses.length)); } catch { /* private mode: no dots */ }
  }, [tab, reveal, opened]);   // eslint-disable-line react-hooks/exhaustive-deps
  const openReveal = () => { api.openEnvelope(revealKey); setRevOpened(true); setTimeout(() => confetti(90), 400); };
  // seniors have nothing hidden to open on reveal day: they just get the confetti once
  useEffect(() => {
    if (opened && reveal?.revealed && reveal.role !== 'junior' && !api.envelopeOpened(revealKey)) openReveal();
  }, [opened, reveal?.revealed, reveal?.role, revealKey]);   // eslint-disable-line react-hooks/exhaustive-deps

  if (!reveal) {
    const day = thaiDate(st.revealAt);
    return (
      <Page title="รอวันสุ่มคู่" lead="หลังแอดมินสุ่มคู่ หน้านี้จะกลายเป็นซองจดหมายจากคู่ของคุณ ทุกคนเปิดพร้อมกัน">
        <div className="waiting">
          {/* the entry itself: who you are in this year's list, and what happens next */}
          <div className="ticket">
            <div className="ticket__head">
              <p className="ticket__ok"><svg viewBox="0 0 22 22" width="22" height="22" aria-hidden="true"><circle cx="11" cy="11" r="11" fill="currentColor" /><path d="M6.5 11.5l3 3 6-6.5" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>อยู่ในรายชื่อปี {st.year} แล้ว</p>
              <p className="ticket__who"><span>{roleName(me.role)}</span>{me.name}</p>
            </div>
            <dl className="ticket__facts">
              <div><dt>ตอนนี้มี</dt><dd>พี่ <Count value={st.seniors} /> คน · น้อง <Count value={st.juniors} /> คน</dd></div>
              <div><dt>ขั้นต่อไป</dt><dd>{st.locked ? 'ปิดรับลงทะเบียนแล้ว แอดมินจะสุ่มคู่เร็วๆ นี้' : 'แอดมินจะสุ่มคู่หลังปิดรับลงทะเบียน'}</dd></div>
              <div><dt>รู้ได้อย่างไร</dt><dd>เมื่อได้ยินว่าสุ่มแล้ว เปิดเว็บนี้ด้วยบัญชีเดิม ป้ายมุมบนจะเปลี่ยนเป็น “สุ่มคู่แล้ว” และหน้านี้จะกลายเป็นซองจดหมาย</dd></div>
              {day && <div><dt>วันเฉลย</dt><dd>{day}</dd></div>}
              <div><dt>ข้อความถึงคู่</dt><dd>{me.message || <span className="muted">ยังไม่ได้เขียน</span>}</dd></div>
              <div><dt>เพลง</dt><dd>{me.song?.url ? <a className="link" href={me.song.url} target="_blank" rel="noopener noreferrer">{me.song.title || 'เปิดเพลงที่ฝากไว้'}</a> : <span className="muted">ไม่ได้ฝาก</span>}</dd></div>
            </dl>
          </div>
          <details className="card edit-box">
            <summary>แก้ข้อความหรือลิงก์เพลง</summary>
            <form className="stack-5" noValidate onSubmit={async e => {
              e.preventDefault();
              const se = songError(song);
              setSongErr(se);
              if (se) { document.getElementById('m-song')?.focus(); return; }
              const url = song.trim();
              try { await api.updateMe(me.id, { message: msg.trim(), song: url ? { url, title: me.song?.url === url ? me.song.title || '' : '' } : null }); setNote('บันทึกแล้ว'); } catch (er) { setNote(api.errText(er, 'บันทึกไม่สำเร็จ ลองใหม่')); }
            }}>
              <div className="field"><label htmlFor="m-msg">ข้อความถึงคู่</label>
                <textarea id="m-msg" value={msg} onChange={e => { setMsg(e.target.value); setNote(''); }} maxLength={280} /></div>
              <div className="field"><label htmlFor="m-song">ลิงก์เพลงที่ฝากให้คู่ (ไม่ใส่ก็ได้)</label>
                <input id="m-song" type="url" inputMode="url" value={song} onChange={e => { setSong(e.target.value); setSongErr(''); setNote(''); }} aria-invalid={!!songErr} aria-describedby="m-song-note m-song-err" />
                <p className="t-small muted" id="m-song-note">{SONG_NOTE}</p>
                {songErr && <p className="field__error" id="m-song-err">{songErr}</p>}</div>
              <p className="t-small muted">ชื่อเล่นกับบทบาทแก้เองไม่ได้ ถ้าผิด ให้ติดต่อแอดมินลบรายชื่อ แล้วลงทะเบียนใหม่ก่อนวันสุ่มคู่</p>
              <div className="btn-row"><button className="btn btn--primary btn--stay" type="submit">บันทึก</button></div>
              <p className="form__status" role="status">{note}</p>
            </form>
          </details>
          {signOutRow}
        </div>
      </Page>
    );
  }

  const hasPartner = reveal.role === 'junior' ? !!reveal.senior : reveal.juniors.length > 0;
  // reveal day for a junior: the seal breaks and the name comes up, whether or not they opened the first envelope
  if (reveal.role === 'junior' && reveal.revealed && reveal.senior && !revOpened) {
    return (
      <section className="section--hero flow" data-enter>
        <BeachScene variant="band" />
        <div className="wrap">
          <RevealMoment name={reveal.senior.name} guesses={reveal.guesses} title="วันเฉลยมาแล้ว ชื่อพี่รหัสอยู่ในซองนี้" line={verdict(reveal.guesses, reveal.senior.name)} seed={me.id}
            onDone={() => { api.openEnvelope(pairKey); setOpened(true); api.openEnvelope(revealKey); setRevOpened(true); }} />
        </div>
      </section>
    );
  }
  if (hasPartner && !opened) {
    return (
      <section className="section--hero flow" data-enter>
        <BeachScene variant="band" />
        <div className="wrap">
          <Envelope
            title={reveal.role === 'junior' ? 'มีจดหมายจากพี่รหัสถึงคุณ' : reveal.revealed ? 'วันเฉลยมาแล้ว น้องเห็นชื่อคุณแล้ว' : reveal.juniors.length > 1 ? `น้องของคุณ ${reveal.juniors.length} คนมาแล้ว` : 'น้องรหัสของคุณมาแล้ว'}
            from={reveal.role === 'junior' ? '???' : 'น้อง'}
            onOpen={() => { api.openEnvelope(pairKey); setOpened(true); }}
          />
        </div>
      </section>
    );
  }

  if (reveal.role === 'junior') {
    const s = reveal.senior;
    const newCount = s ? Math.max(0, s.hints.length - seenAtOpen) : 0;
    return (
      <Page title={!s ? 'รอบนี้ยังไม่มีพี่' : reveal.revealed ? 'วันเฉลยมาแล้ว' : 'พี่รหัสของคุณฝากข้อความไว้'} badge={`น้องรหัส · ${me.name}`}
        lead={!s ? 'จำนวนพี่กับน้องไม่เท่ากัน ติดต่อแอดมินเพื่อจับคู่เพิ่ม'
          : reveal.revealed ? verdict(reveal.guesses, s.name)
          : newCount > 0 ? `พี่เพิ่มคำใบ้ใหม่ ${newCount} อันตั้งแต่ครั้งก่อน อ่านแล้วลองเดาดู` : 'ชื่อพี่ยังเป็นความลับ อ่านคำใบ้แล้วลองเดาดู พี่เพิ่มคำใบ้ได้เรื่อยๆ'}>
        {s && (
          <div className="grid page-grid">
            <div className="span-6"><RevealCard sign={{ seed: me.id }} label={reveal.revealed ? 'พี่รหัสของคุณคือ' : 'พี่รหัสของคุณ'} name={s.name} revealed={reveal.revealed} message={s.message} song={s.song} hints={s.hints} seen={seenAtOpen} /></div>
            <div className="span-6 start-7"><GuessBox names={api.seniorNames()} guesses={reveal.guesses} revealed={reveal.revealed} answer={s.name} revealAt={st.revealAt} onGuess={n => api.addGuess(me.id, n)} /></div>
          </div>
        )}
        {signOutRow}
      </Page>
    );
  }

  if (reveal.juniors.length === 0) {
    return (
      <Page title="รอบนี้ยังไม่มีน้อง" badge={`พี่รหัส · ${me.name}`} lead="รอบนี้พี่มีมากกว่าน้อง ระบบเลยยังไม่ได้จับคู่ให้คุณ ถ้าอยากรับน้อง ติดต่อแอดมินให้จับคู่เพิ่มได้">
        <div className="page-narrow stack-5">
          <div className="card stack-3">
            <h2 className="signin__title">ข้อความที่คุณฝากไว้</h2>
            <p className="own-note">{me.message || <span className="muted">ไม่ได้เขียนข้อความ</span>}</p>
            <p className="t-small muted">ถ้าแอดมินจับคู่เพิ่ม น้องจะได้อ่านข้อความนี้</p>
          </div>
          <div className="btn-row"><button className="btn btn--secondary" onClick={() => go('history')}>ดูสายรหัสรุ่นก่อนๆ</button></div>
          {signOutRow}
        </div>
      </Page>
    );
  }

  const j = reveal.juniors[Math.min(tab, reveal.juniors.length - 1)];
  const hint = drafts[j.id] || '';
  const setHint = v => setDrafts(d => ({ ...d, [j.id]: v }));
  const guard = fn => async () => { if (busy) return; setBusy(true); setHintErr(''); try { await fn(); } catch (e) { setHintErr(api.errText(e)); /* the draft stays in the box */ } finally { setBusy(false); } };
  const shown = j.hints.map((h, i) => ({ h, i })).filter(x => !(pending?.jid === j.id && pending.i === x.i));
  const multi = reveal.juniors.length > 1;
  return (
    <Page title={multi ? `คุณได้น้อง ${reveal.juniors.length} คน` : 'น้องรหัสของคุณ'} badge={`พี่รหัส · ${me.name}`}
      lead={reveal.revealed ? 'วันเฉลยมาแล้ว น้องเห็นชื่อคุณแล้ว ทักไปหาน้องได้เลย' : 'น้องไม่เห็นชื่อคุณ เห็นแค่ข้อความกับคำใบ้ เพิ่มคำใบ้ทีละอันให้น้องค่อยๆ เดา'}>
      {multi && (
        <div className="tabs-row">
          <span className="t-small muted" id="juniors-l">เลือกดูทีละคน</span>
          <div className="tabs" role="tablist" aria-labelledby="juniors-l">
            {reveal.juniors.map((x, i) => {
              const fresh = x.id !== j.id && x.guesses.length > seenGuesses(x.id);
              return <button key={x.id} id={`jt-${x.id}`} role="tab" className="tab" aria-selected={x.id === j.id} tabIndex={x.id === j.id ? 0 : -1} onClick={() => setTab(i)} onKeyDown={e => tabKeys(e, i, reveal.juniors.length, setTab)}>
                {x.name}{fresh && <><span className="tab__dot" aria-hidden="true" /><span className="sr-only"> (เดาใหม่)</span></>}</button>;
            })}
          </div>
        </div>
      )}
      <div className="grid page-grid" id="junior-panel" role={multi ? 'tabpanel' : undefined} aria-labelledby={multi ? `jt-${j.id}` : undefined}>
        <div className="span-6">
          {/* what the junior guessed lives on the junior's own card: one card fewer */}
          <RevealCard key={j.id} sign={reveal.revealed ? null : { seed: j.id, mine: true }} label="น้องรหัสของคุณ" name={j.name} message={j.message} song={j.song}>
            <div className="reveal__guessed">
              <h2 className="reveal__sub">{reveal.revealed ? `${j.name}เดาไว้ว่า` : `${j.name}เดาว่าเป็นใคร`}</h2>
              {j.guesses.length
                ? <div className="guessed__list">{j.guesses.map(g => <span key={g} className={'pill' + (g === me.name ? ' role-pill--senior' : '')}>{g}{g === me.name ? ' · ถูก!' : ''}</span>)}</div>
                : <p className="muted">ยังไม่ได้เดา ลองเพิ่มคำใบ้ให้ชัดขึ้นอีกนิด</p>}
            </div>
          </RevealCard>
        </div>
        <div className="span-6 start-7 stack-5">
          {/* reveal day: no more hints to write; the junior's card and guesses lead, the hints stay as a record */}
          {!reveal.revealed && <div className="card stack-4 hint-new-card">
            <h2 className="signin__title">เพิ่มคำใบ้ให้{j.name}</h2>
            <form className="hint-add" noValidate onSubmit={e => { e.preventDefault(); const t = hint.trim(); if (!t) return; guard(async () => {
              const at = j.hints.length;
              const targets = multi && toAll ? reveal.juniors : [j];
              const res = await Promise.allSettled(targets.map(x => api.addHint(me.id, x.id, t)));
              const failed = targets.filter((x, k) => res[k].status === 'rejected');
              if (failed.length === targets.length) throw res[0].reason;   // nothing went out: the draft stays and the error shows
              setHint(''); setAdded(`${j.id}:${at}`); setTimeout(() => setAdded(a => (a === `${j.id}:${at}` ? '' : a)), 1400);
              // some went out: retry only the ones that failed, never the ones that already have it
              if (failed.length) { const f0 = failed[0]; setToAll(false); setDrafts(d => ({ ...d, [f0.id]: t })); setTab(reveal.juniors.indexOf(f0)); setHintErr(`ส่งให้${failed.map(x => x.name).join(' ')}ไม่สำเร็จ กดเพิ่มคำใบ้อีกครั้งเพื่อส่งเฉพาะ${f0.name}`); }
            })(); }}>
              <div className="field"><label htmlFor="h-new">คำใบ้ใหม่</label>
                <input id="h-new" value={hint} maxLength={120} onChange={e => setHint(e.target.value)} /></div>
              {multi && <label className="check-row"><input type="checkbox" checked={toAll} onChange={e => setToAll(e.target.checked)} /> ส่งให้น้องทุกคน ({reveal.juniors.length} คน)</label>}
              <button className="btn btn--primary btn--stay" type="submit" disabled={busy}>{added.startsWith(j.id + ':') ? 'เพิ่มแล้ว' : multi && toAll ? 'เพิ่มให้ทุกคน' : 'เพิ่มคำใบ้'}</button>
            </form>
            <details className="hint-ideas">
              <summary>ไม่รู้จะเขียนอะไร? ดูไอเดีย</summary>
              <HintIdeas onPick={t => { setHint((hint.trim() ? hint.trimEnd() + ' ' + t : t).slice(0, 120)); document.getElementById('h-new')?.focus(); }} />
            </details>
            {hintErr && <p className="field__error" role="alert">{hintErr}</p>}
          </div>}
          <div className="card stack-4">
            <h2 className="signin__title">คำใบ้ที่ส่งให้{j.name}{shown.length > 0 && <span className="muted"> ({shown.length}/{api.MAX_HINTS})</span>}</h2>
            {shown.length ? (
              <ol className="rows hint-rows">{shown.map(({ h, i }, n) => (
                <li key={i} className={added === `${j.id}:${i}` ? 'is-added' : undefined}><p><span className="mono muted">{String(n + 1).padStart(2, '0')}</span> {h}</p>
                  {!reveal.revealed && <button className="text-btn" aria-label={`ลบคำใบ้ที่ ${n + 1}`} disabled={busy} onClick={() => askRemove(i)}>ลบ</button>}</li>
              ))}</ol>
            ) : <p className="muted">ยังไม่มีคำใบ้ เริ่มจากเรื่องง่ายๆ ก่อน</p>}
            <div className="hint-undo-slot" role="status">{pending?.jid === j.id && (
              <div className="hint-undo"><span>ลบ “{clip(j.hints[pending.i] || '')}” แล้ว</span><button type="button" className="text-btn hint-undo__btn" onClick={undoRemove}>เลิกทำ</button></div>
            )}</div>
          </div>
          <details className="card edit-box own-box">
            <summary>สิ่งที่น้องอ่านจากคุณ</summary>
            <p className="own-note">{me.message || <span className="muted">ไม่ได้เขียนข้อความ</span>}</p>
            {me.song?.url ? <a className="link" href={me.song.url} target="_blank" rel="noopener noreferrer">{me.song.title || 'เพลงที่คุณฝากไว้'}</a> : <p className="t-small muted">ไม่ได้ฝากเพลง</p>}
          </details>
        </div>
      </div>
      {signOutRow}
    </Page>
  );
}

/* ── admin ── */

function Admin({ go }) {
  useDb();
  const demoAdmin = api.IS_DEMO && (new URLSearchParams(location.search).get('demo') === 'admin' || location.hash === '#demo-admin');
  const [admin, setAdmin] = useState(() => (demoAdmin || api.isAdmin() ? { email: 'admin' } : null));
  useEffect(() => api.subscribe(() => { if (api.isAdmin()) setAdmin(a => a || { email: 'admin' }); }), []);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const s = api.getStatus();

  if (!admin) {
    return (
      <Page title="เข้าสู่ระบบแอดมิน" lead="สุ่มคู่ ปิดรับลงทะเบียน และลบรายชื่อได้จากที่นี่ สิทธิ์ตรวจที่เซิร์ฟเวอร์ทุกครั้ง">
        <div className="page-narrow">
          <div className="card stack-5">
            <p className="muted">ใช้บัญชี Google ที่เจ้าของโปรเจกต์เพิ่มเป็นแอดมินไว้</p>
            <div className="btn-row"><GoogleButton busy={busy} onClick={async () => {
              setBusy(true); setErr('');
              try { setAdmin(await api.adminSignIn()); } catch (x) { setErr(api.errText(x, 'เข้าสู่ระบบไม่สำเร็จ ลองใหม่')); }
              finally { setBusy(false); }
            }}>เข้าสู่ระบบแอดมินด้วย Google</GoogleButton></div>
            {err && <p className="field__error a-err" role="alert">{err}</p>}
          </div>
        </div>
      </Page>
    );
  }

  return <AdminDashboard go={go} onSignOut={async () => { await api.adminSignOut(); setAdmin(null); go('home'); }} />;
}

/* ── app ── */

export default function App() {
  useDb();
  useInteractions();
  const year = api.getStatus().year;
  useEffect(() => { document.title = `คู่รหัส Sci-Math WK ${year}: จับคู่พี่รหัสกับน้องรหัส`; }, [year]);   // the tab follows the open year
  const fromHash = () => {
    const h = location.hash.slice(1);
    if (h === 'demo-admin') return 'admin';
    if (h.startsWith('demo-')) return 'me';
    return ['register', 'me', 'admin', 'history'].includes(h) ? h : 'home';
  };
  const [view, setView] = useState(fromHash);
  useEffect(() => { syncWorld(); }, [view]);   // admin pages always show the default world
  const [me, setMe] = useState(undefined);   // undefined = still restoring the session
  useEffect(() => api.onSession(setMe), []);
  useEffect(() => { const f = () => setView(fromHash()); addEventListener('hashchange', f); addEventListener('popstate', f); return () => { removeEventListener('hashchange', f); removeEventListener('popstate', f); }; }, []);
  const go = useCallback((v, anchor) => {
    setView(v);
    history.pushState(null, '', v === 'home' ? (anchor ? '#' + anchor : location.pathname + location.search) : '#' + v);
    const nav = document.querySelector('.nav');
    if (nav?.classList.contains('is-open')) nav.querySelector('.nav__toggle')?.click();   // close the phone sheet
    requestAnimationFrame(() => anchor ? document.getElementById(anchor)?.scrollIntoView() : window.scrollTo(0, 0));
  }, []);
  useEffect(() => { if (view === 'me' && me === null) go('home'); }, [view, me, go]);
  // every "register" button (nav, hero, closing band) signs in with Google in one tap; if that fails,
  // the register page's own Google step opens with the reason, so the visitor can try again there
  const [starting, setStarting] = useState(false);
  const [startErr, setStartErr] = useState('');
  const begin = useCallback(async () => {
    const shut = () => { const st = api.getStatus(); return st.matched || st.locked; };   // closed: unregistered accounts stay home, where the card says why
    if (api.getAccount()) { shut() ? go('home', 'signin') : go('register'); return; }
    setStarting(true); setStartErr('');
    try { const m = await api.signInGoogle(); go(m ? 'me' : shut() ? 'home' : 'register', m || !shut() ? undefined : 'signin'); }
    catch (e) { go(shut() ? 'home' : 'register'); setStartErr(api.errText(e, 'เข้าสู่ระบบไม่สำเร็จ ลองใหม่')); }   // closed: the error shows under the hero button
    finally { setStarting(false); }
  }, [go]);

  return (
    <>
      <Nav view={view} go={go} me={me} begin={begin} starting={starting} />
      <main key={view} id="main" tabIndex={-1} data-view={view}>
        {me === undefined && view === 'me' && <section className="section--hero flow"><div className="wrap"><p className="t-lead muted" role="status">กำลังโหลด…</p></div></section>}
        {view === 'home' && <Home go={go} me={me} begin={begin} starting={starting} startErr={startErr} />}
        {view === 'register' && <Register go={go} startErr={startErr} />}
        {view === 'me' && me && <Me key={me.id} me={me} go={go} />}
        {view === 'admin' && <Admin go={go} />}
        {view === 'history' && <History go={go} me={me} />}
      </main>
      <Footer />
    </>
  );
}
