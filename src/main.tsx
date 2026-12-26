import { createRoot } from 'react-dom/client'
import App from './App'
import { LanguageProvider } from './i18n'
import { DemoGuide } from './DemoGuide'
import '@fontsource-variable/inter/index.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './style.css'
import './demos.css'
import './i18n/language.css'

const film = new URLSearchParams(location.search).get('film')
createRoot(document.getElementById('root')!).render(
  <LanguageProvider>{film === null ? <App /> : <DemoGuide id={film} />}</LanguageProvider>,
)
if (import.meta.env.PROD && 'serviceWorker' in navigator)
  navigator.serviceWorker
    .register('./sw.js', { scope: './' })
    .catch(() => window.dispatchEvent(new Event('offline-error')))
