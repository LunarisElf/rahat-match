import '@fontsource/mitr/400.css'
import '@fontsource/mitr/500.css'
import '@fontsource/anuphan/400.css'
import '@fontsource/anuphan/500.css'
import '@fontsource/anuphan/600.css'
import '@fontsource/ibm-plex-mono/400.css'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { armTraps } from './trap.js'

armTraps()   // honeypot กวนคนเปิด DevTools — กัน config-to-AI ไม่ได้ (ดู firestore.rules)
const root = createRoot(document.getElementById('root'))

// firebase build with no config: say so instead of a blank page (firebase.js would throw on load)
if (import.meta.env.MODE === 'firebase' && !import.meta.env.VITE_FB_API_KEY) {
  root.render(
    <main style={{ padding: '3rem 1.5rem', maxWidth: 560, margin: '0 auto', fontFamily: 'Anuphan, sans-serif' }}>
      <h1>ยังไม่ได้ตั้งค่า Firebase</h1>
      <p>เว็บนี้ build มาโดยไม่มีค่า <code>VITE_FB_*</code> — เพิ่มที่ GitHub → Settings → Secrets and variables → Actions → Variables แล้วรัน deploy ใหม่</p>
    </main>
  )
} else {
  import('./App.jsx').then(({ default: App }) => {
    flushSync(() => root.render(<App />))   // commit now: system.js binds the nav toggle once, and bails if .nav is missing
    // the taste kit's runtime (nav sheet, focus, hero entrance, hover layer) runs once App is in the DOM
    for (const src of ['./assets/system.js', './assets/motion/motion.js']) {
      const s = document.createElement('script'); s.type = 'module'; s.src = src; document.body.appendChild(s);
    }
  })
}
