import { defineConfig } from 'vite'
import { episodes } from './src/learning/episodes.ts'
import { fingerprint } from './scripts/learning-proof.ts'
import { projectPages } from './scripts/portfolio.ts'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
export default defineConfig({
  base: './',
  plugins: [projectPages(), react(), tailwind()],
  define: {
    __LEARNING_PROOFS__: JSON.stringify(
      Object.fromEntries(episodes.map((e) => [e.id, fingerprint(e)])),
    ),
    'import.meta.env.VITE_SOURCE_URL': JSON.stringify(
      process.env.VITE_SOURCE_URL ??
        'https://github.com/Upgrade92/SolveEtCalibra/tree/' + (process.env.GITHUB_SHA || 'main'),
    ),
  },
  worker: { format: 'es' },
  build: {
    assetsInlineLimit: 0,
    rolldownOptions: { input: ['index.html', 'portfolio/index.html', 'portfolio/en/index.html'] },
  },
})
