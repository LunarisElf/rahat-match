import '@fontsource/mitr/400.css'
import '@fontsource/mitr/500.css'
import '@fontsource/anuphan/400.css'
import '@fontsource/anuphan/500.css'
import '@fontsource/anuphan/600.css'
import '@fontsource/ibm-plex-mono/400.css'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { armTraps } from './trap.js'

armTraps()   // honeypot กวนคนเปิด DevTools — กัน config-to-AI ไม่ได้ (ดู firestore.rules)
createRoot(document.getElementById('root')).render(<App />)

// the taste kit's runtime (nav sheet, focus, hero entrance, hover layer) runs once React has painted
requestAnimationFrame(() => {
  for (const src of ['./assets/system.js', './assets/motion/motion.js']) {
    const s = document.createElement('script'); s.type = 'module'; s.src = src; document.body.appendChild(s);
  }
})
