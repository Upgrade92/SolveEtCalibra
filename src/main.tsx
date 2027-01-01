import { lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { LanguageProvider } from './i18n'
import { DemoGuide } from './DemoGuide'
import '@fontsource-variable/inter/index.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './style.css'
import './demos.css'
import './i18n/language.css'

const FirstUse = lazy(() => import('./first-use/FirstUse'))
const LearningCentre = lazy(() => import('./learning/LearningCentre'))
const App = lazy(() => import('./App'))
const HandoffGuide = lazy(() => import('./HandoffGuide'))
const ArchiveGuide = lazy(() => import('./ArchiveGuide'))
const KitGuide = lazy(() => import('./KitGuide'))
const PilotGuide = lazy(() => import('./PilotGuide'))
const GuidedTrace = lazy(() => import('./GuidedTrace'))
const ChangeGuide = lazy(() => import('./ChangeGuide'))
const QualificationGuide = lazy(() => import('./QualificationGuide'))
const IndependentReviewGuide = lazy(() => import('./IndependentReviewGuide'))
const EvidencePackageGuide = lazy(() => import('./EvidencePackageGuide'))
const EvidencePlanGuide = lazy(() => import('./EvidencePlanGuide'))
const ReadbackGuide = lazy(() => import('./ReadbackGuide'))
const ImageReadbackGuide = lazy(() => import('./ImageReadbackGuide'))
const ReadbackCorpusGuide = lazy(() => import('./ReadbackCorpusGuide'))
const RoundtripGuide = lazy(() => import('./RoundtripGuide'))
const AlmGuide = lazy(() => import('./AlmGuide'))
const RecoveryGuide = lazy(() => import('./RecoveryGuide'))
const SequenceGuide = lazy(() => import('./SequenceGuide'))
const ContractGuide = lazy(() => import('./ContractGuide'))
const params = new URLSearchParams(location.search)
const film = params.get('film')
createRoot(document.getElementById('root')!).render(
  <LanguageProvider>
    <Suspense
      fallback={
        <main className="splash" role="status">
          SolveEtCalibra …
        </main>
      }
    >
      {params.has('first-use') ? (
        <FirstUse />
      ) : params.has('learn') ? (
        <LearningCentre />
      ) : params.has('guide') ? (
        <GuidedTrace />
      ) : film !== null ? (
        <DemoGuide id={film} />
      ) : params.get('contract') === 'e8' ? (
        params.get('archive') === '1' ? (
          <ArchiveGuide />
        ) : (
          <HandoffGuide />
        )
      ) : params.get('contract') === 'e7' ? (
        params.get('kit') === '1' ? (
          <KitGuide />
        ) : params.get('pilot') === '1' ? (
          <PilotGuide />
        ) : params.get('trace') === '1' ? (
          <ChangeGuide />
        ) : params.get('evidence') === '1' ? (
          <QualificationGuide />
        ) : params.get('review') === '1' ? (
          <IndependentReviewGuide />
        ) : params.get('package') === '1' ? (
          <EvidencePackageGuide />
        ) : params.get('plan') === '1' ? (
          <EvidencePlanGuide />
        ) : params.get('readback') === '1' ? (
          <ReadbackGuide />
        ) : params.get('imageReadback') === '1' ? (
          <ImageReadbackGuide />
        ) : params.get('corpus') === '1' ? (
          <ReadbackCorpusGuide />
        ) : params.get('roundtrip') === '1' ? (
          <RoundtripGuide />
        ) : (
          <AlmGuide />
        )
      ) : params.get('contract') === 'e6' ? (
        params.get('recovery') === '1' ? (
          <RecoveryGuide />
        ) : params.get('trace') === '1' ? (
          <SequenceGuide />
        ) : (
          <ContractGuide />
        )
      ) : (
        <App />
      )}
    </Suspense>
  </LanguageProvider>,
)
if (import.meta.env.PROD && 'serviceWorker' in navigator)
  navigator.serviceWorker
    .register('./sw.js', { scope: './' })
    .catch(() => window.dispatchEvent(new Event('offline-error')))
