import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'

const here = p => fileURLToPath(new URL(p, import.meta.url))

// modes
//   (default)  npm run dev / build          → mock backend (localStorage), the demo you can share
//   firebase   npm run dev:fb / build:fb    → real Firebase (fill .env.firebase first)
//   fbtest     npm run build:fbtest         → Firebase client against in-memory fakes, for tests here
export default defineConfig(({ mode }) => {
  const firebase = mode === 'firebase' || mode === 'fbtest'
  const alias = { '@backend': here(firebase ? './src/api.firebase.js' : './src/api.mock.js') }
  if (mode === 'fbtest') {
    for (const m of ['app', 'auth', 'firestore', 'app-check']) alias[`firebase/${m}`] = here(`./tests/fakefb/${m}.js`)
  }
  return {
    base: './',
    plugins: [react()],
    resolve: { alias },
    build: { outDir: mode === 'fbtest' ? 'dist-fbtest' : 'dist' },
  }
})
