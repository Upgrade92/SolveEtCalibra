import { createRoot } from 'react-dom/client'
import App from './App'
import '@fontsource-variable/inter/index.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './style.css'

createRoot(document.getElementById('root')!).render(<App />)
if (import.meta.env.PROD && 'serviceWorker' in navigator)
  navigator.serviceWorker
    .register('./sw.js', { scope: './' })
    .catch(() => window.dispatchEvent(new Event('offline-error')))
