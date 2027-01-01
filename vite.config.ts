import { defineConfig } from 'vite'
import { shorts } from './src/learning/shorts.ts'
import { episodes } from './src/learning/episodes.ts'
import { fingerprint } from './scripts/learning-proof.ts'
import { appSeo } from './scripts/seo.ts'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
export default defineConfig({
  base: './',
  // Pages serves one document. Unknown paths must not fall back to the app.
  appType: 'mpa',
  plugins: [appSeo(), react(), tailwind()],
  define: {
    __LEARNING_PROOFS__: JSON.stringify(
      Object.fromEntries([...episodes, ...shorts].map((e) => [e.file, fingerprint(e)])),
    ),
    'import.meta.env.VITE_SOURCE_URL': JSON.stringify(
      process.env.VITE_SOURCE_URL ??
        'https://github.com/Upgrade92/SolveEtCalibra/tree/' + (process.env.GITHUB_SHA || 'main'),
    ),
  },
  worker: { format: 'es' },
  build: {
    assetsInlineLimit: 0,
  },
})
