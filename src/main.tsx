import { lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { LanguageProvider } from './i18n'
import { DemoGuide } from './DemoGuide'
import '@fontsource-variable/inter/index.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './style.css'
import './demos.css'
import './i18n/language.css'

const ContractGuide = lazy(() => import('./ContractGuide'))
const params = new URLSearchParams(location.search)
const film = params.get('film')
createRoot(document.getElementById('root')!).render(
  <LanguageProvider>
    {film !== null ? (
      <DemoGuide id={film} />
    ) : params.get('contract') === 'e6' ? (
      <Suspense
        fallback={
          <main className="splash" role="status">
            OpenAPI …
          </main>
        }
      >
        <ContractGuide />
      </Suspense>
    ) : (
      <App />
    )}
  </LanguageProvider>,
)
if (import.meta.env.PROD && 'serviceWorker' in navigator)
  navigator.serviceWorker
    .register('./sw.js', { scope: './' })
    .catch(() => window.dispatchEvent(new Event('offline-error')))
