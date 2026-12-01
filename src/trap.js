/*
  กับดักกวนคนขี้สงสัย (honeypot) — ไม่ใช่ security จริง
  ----------------------------------------------------------------
  สิ่งที่ทำได้:  กันน้องที่เปิด DevTools เล่นๆ แล้วลองพิมพ์ชื่อตัวแปรเดาๆ
  สิ่งที่ทำไม่ได้: กันคนที่ตั้งใจ reverse engineer จริง — อะไรที่ส่งมาที่เครื่อง
                   ก็อ่านได้เสมอ ของจริงต้องอยู่ที่ backend (ไม่ส่งชื่อพี่มาก่อนเฉลย)
*/

const RICK = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
let sprung = false;

export function springTrap() {
  if (sprung) return;
  sprung = true;

  const o = document.createElement('div');
  o.setAttribute('role', 'alertdialog');
  o.style.cssText = 'position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;text-align:center;padding:24px;background:#0b1f4b;color:#fff;font-family:"Mitr",system-ui,sans-serif;animation:trap-in .25s ease both';
  o.innerHTML = `
    <style>@keyframes trap-in{from{opacity:0}}@keyframes trap-bob{50%{transform:translateY(-10px)}}</style>
    <div style="max-width:30rem;display:grid;gap:16px;justify-items:center">
      <div style="font-size:72px;animation:trap-bob 1.4s ease-in-out infinite" aria-hidden="true">🕵️</div>
      <h2 style="margin:0;font-size:28px;line-height:1.2">โอ๊ะ โดนจับได้แล้ว</h2>
      <p style="margin:0;font:400 16px/1.6 'Anuphan',system-ui,sans-serif;color:#cdd6ef">
        พยายามแอบดูว่าใครเป็นพี่รหัสสินะ 😏 ชื่อพี่ไม่ได้อยู่ในเครื่องหรอก รอวันเฉลยเถอะน้า
      </p>
      <a href="${RICK}" style="padding:12px 26px;border-radius:999px;background:#f9dd8f;color:#0b1f4b;font:500 16px/1 'Mitr',sans-serif;text-decoration:none">ดูของขวัญปลอบใจ →</a>
      <button type="button" style="background:none;border:0;color:#8a97c2;font:400 14px/1 'Anuphan',sans-serif;cursor:pointer;padding:8px">ปิดแล้วเล่นต่อดีๆ</button>
    </div>`;
  o.querySelector('button').addEventListener('click', () => { o.remove(); sprung = false; });
  document.body.appendChild(o);

  // บน hosting จริง (GitHub Pages) จะเด้งไป rickroll เอง; ในบางที่ปุ่มด้านบนคือทางออก
  setTimeout(() => { try { location.assign(RICK); } catch { /* บล็อกไว้ก็ช่างมัน ยังมีปุ่มให้กด */ } }, 1800);
}

// ชื่อที่คนขี้สงสัยชอบลองพิมพ์ใน console — แตะเมื่อไหร่ กับดักทำงาน แถมคืนข้อมูลมั่วๆ
const DECOY_NAMES = ['pairings', 'allPairs', 'getSenior', 'getPartner', 'revealAll', 'adminUnlock', 'whoIsMySenior', 'พี่รหัส', 'ใครคือพี่'];

// only a person typing in the console springs the trap: code from the page, the host or an extension
// always carries a script URL in its call stack, console input does not
const fromConsole = () => {
  const stack = (new Error().stack || '').split('\n').slice(3).join('\n');   // skip: Error, fromConsole, the getter
  return !/(https?|chrome-extension|moz-extension|safari-web-extension|blob|file):\/\//.test(stack);
};
const DECOY_PAIRS = { 'ปอนด์': 'ต้นน้ำ', 'ใบเตย': 'ฟอร์ด', 'กัปตัน': 'มายด์', 'มีน': 'ต้นน้ำ' };   // มั่วทั้งหมด

export function armTraps() {
  if (import.meta.env?.DEV) return;   // ตอน dev ไม่ต้องกวนเรา

  for (const key of DECOY_NAMES) {
    try {
      Object.defineProperty(window, key, {
        configurable: false,
        get() { if (fromConsole()) springTrap(); return { ...DECOY_PAIRS }; },
      });
    } catch { /* ชื่อซ้ำก็ข้าม */ }
  }

  // ข้อมูลหลอกใน localStorage ให้คนเปิดดูเจอก่อน (ของจริงถูกเข้ารหัสกลบไว้อีกคีย์)
  try {
    localStorage.setItem('matches', JSON.stringify(DECOY_PAIRS));
    localStorage.setItem('pairings', JSON.stringify(Object.entries(DECOY_PAIRS).map(([j, s]) => ({ junior: j, senior: s }))));
  } catch { /* โหมดส่วนตัวก็ข้าม */ }

  // คำเตือนกวนๆ ใน console
  setTimeout(() => {
    const big = 'font:600 20px/1.4 Mitr,sans-serif;color:#0b1f4b;background:#f9dd8f;padding:6px 12px;border-radius:6px';
    console.log('%cเดี๋ยวก่อน 🖐️', big);
    console.log('%cชื่อพี่รหัสไม่ได้อยู่ตรงนี้นะ อยากรู้ก็รอวันเฉลย การแอบดูไม่สนุกหรอก', 'font:400 14px/1.6 sans-serif;color:#5b6480');
  }, 400);
}
