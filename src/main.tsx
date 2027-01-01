import { Activity, lazy, Suspense, useState, useEffect, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { Navigation, Destination } from './navigation'
import '@fontsource-variable/inter/index.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './style.css'
import './demos.css'
import './i18n/language.css'

const FirstUse = lazy(() => import('./first-use/FirstUse'))
const LearningCentre = lazy(() => import('./learning/LearningCentre'))
const App = lazy(() => import('./App'))
const HandoffGuide = lazy(() => import('./HandoffGuide'))
const RunbookGuide = lazy(() => import('./RunbookGuide'))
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
function screen(params: URLSearchParams) {
  return params.has('first-use') ? (
    <FirstUse />
  ) : params.has('learn') || params.has('film') ? (
    <LearningCentre />
  ) : params.has('guide') ? (
    <GuidedTrace />
  ) : params.get('contract') === 'e8' ? (
    params.get('runbook') === '1' ? (
      <RunbookGuide />
    ) : params.get('archive') === '1' ? (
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
    <App exampleOnly />
  )
}

const pending = (
  <main className="splash" role="status">
    SolveEtCalibra …
  </main>
)
// E7/E8 forms have unsaved drafts of their own. Retain only forms that
// were visited on this excursion and pause their effects when hidden.
function DraftPage({ active, children }: { active: boolean; children: ReactNode }) {
  const [visited, remember] = useState(false)
  useEffect(() => {
    if (active) remember(true)
  }, [active])
  if (!active && !visited) return null
  return (
    <Activity mode={active ? 'visible' : 'hidden'}>
      <Destination>{children}</Destination>
    </Activity>
  )
}

function pages(params: URLSearchParams) {
  const page = screen(params)
  const kit = page.type === KitGuide,
    handoff = page.type === HandoffGuide,
    runbook = page.type === RunbookGuide
  return (
    <Suspense fallback={pending}>
      <DraftPage active={kit}>
        <KitGuide />
      </DraftPage>
      <DraftPage active={handoff}>
        <HandoffGuide />
      </DraftPage>
      <DraftPage active={runbook}>
        <RunbookGuide />
      </DraftPage>
      {!kit && !handoff && !runbook && (
        <Destination key={params.has('guide') ? 'guide' : params.toString()}>{page}</Destination>
      )}
    </Suspense>
  )
}
createRoot(document.getElementById('root')!).render(
  <Navigation
    workshop={
      <Suspense fallback={pending}>
        <App />
      </Suspense>
    }
    view={pages}
  />,
)
if (import.meta.env.PROD && 'serviceWorker' in navigator)
  navigator.serviceWorker
    .register('./sw.js', { scope: './' })
    .catch(() => window.dispatchEvent(new Event('offline-error')))
