import { ActionButton } from './ActionButton'
import { useState } from 'react'
import {
  ArrowRight,
  ArrowLeft,
  ChevronRight,
  Download,
  FileJson,
  PanelLeft,
  ShieldCheck,
} from 'lucide-react'
import { LanguageSwitch, useI18n } from './i18n'
import { contractCopy } from './i18n/contract'
import { SourceLinks } from './SourceLinks'
import logo from './mark.svg'
import spec from '../contracts/e6/openapi.json'
import './contract.css'

// The captions are localized. URLs, field values and examples are taken from the public document.
const steps = [
  ['import', 'imported', 'importProject', 'Import', 201, 'Imported'],
  ['retry', 'repeated', 'importProject', 'Import', 201, 'Imported'],
  ['reuse', 'reused', 'importProject', 'Changed', 409, 'Reused'],
  ['offline', 'stale', 'importProject', 'Offline', 409, 'VersionConflict'],
  ['check', 'checked', 'checkImport', null, 200, 'Checked'],
  ['binding', 'bound', 'requestChallenge', 'ChallengeRequest', 201, 'Challenge'],
  ['release', 'released', 'decideRelease', 'Release', 201, 'Receipt'],
  ['export', 'exported', 'exportRelease', null, 200, 'Export'],
] as const
const endpoints = Object.entries(spec.paths).map(([pattern, item]) => ({
  id: 'post' in item ? item.post.operationId : item.get.operationId,
  method: 'post' in item ? 'POST' : 'GET',
  path: pattern.replace(
    /\{(\w+)\}/g,
    (_, name: keyof typeof spec.components.parameters) => spec.components.parameters[name].example,
  ),
}))

export default function ContractGuide() {
  const { language, tr, linkTo } = useI18n()
  const t = contractCopy[language]
  const [index, select] = useState(0)
  const [request, showRequest] = useState(false)
  const [name, description, id, input, status, output] = steps[index]!
  const endpoint = endpoints.find((e) => e.id === id)!
  const example = request ? input : output
  const body = example ? JSON.stringify(spec.components.examples[example].value, null, 2) : t.get
  const count = index + 1 + ' / ' + steps.length
  return (
    <main className="contract-guide">
      <div className="demo-mast">
        <img src={logo} alt="" /> SolveEtCalibra
        <LanguageSwitch />
        <a href={linkTo('./')}>
          {tr('Zur Werkstatt')} <ArrowRight />
        </a>
      </div>
      <div className="contract-intro">
        <div>
          <span>
            <FileJson /> OpenAPI {spec.openapi} · v{spec.info.version}
          </span>
          <h1>{t.title}</h1>
          <p>{t.intro}</p>
        </div>
        <div className="contract-links">
          <a href={linkTo('./?contract=e6&trace=1')} className="trace-link">
            {tr('Antwortfolgen prüfen')}
            <ArrowRight />
          </a>
          <a href={linkTo('./?contract=e6&recovery=1')} className="trace-link">
            {tr('Wiederanlauf prüfen')}
            <ArrowRight />
          </a>
          <a href={linkTo('./?contract=e7')} className="trace-link">
            {tr('ALM-Ereignisse prüfen')}
            <ArrowRight />
          </a>
          <a href="./contracts/e6/openapi.json" download="openapi.json">
            <Download />
            {t.download}
          </a>
        </div>
      </div>
      <div className="contract-layout">
        <section className="card contract-list" aria-label={t.steps}>
          <h2>
            <PanelLeft />
            {t.steps}
          </h2>
          <ol>
            {steps.map(([title], i) => (
              <li key={title}>
                <button onClick={() => select(i)} aria-current={i === index ? 'step' : undefined}>
                  <span>{String(i + 1).padStart(2, '0')}</span>
                  {t[title]}
                  <ChevronRight />
                </button>
              </li>
            ))}
          </ol>
          <select
            aria-label={t.steps}
            value={index}
            onChange={(e) => select(Number(e.target.value))}
          >
            {steps.map(([title], i) => (
              <option key={title} value={i}>
                {i + 1} · {t[title]}
              </option>
            ))}
          </select>
        </section>
        <section className="card contract-case" aria-labelledby="case-name">
          <div className="contract-head">
            <h2 id="case-name" aria-live="polite">
              {t[name]}
            </h2>
            <div>
              <ActionButton
                why={'firstStep'}
                className="icon"
                aria-label={tr('Zurück')}
                disabled={!index}
                onClick={() => select(index - 1)}
              >
                <ArrowLeft />
              </ActionButton>
              {count}
              <ActionButton
                why={'lastStep'}
                className="icon"
                aria-label={tr('Weiter')}
                disabled={index === steps.length - 1}
                onClick={() => select(index + 1)}
              >
                <ArrowRight />
              </ActionButton>
            </div>
          </div>
          <p>{t[description]}</p>
          <div className="contract-route">
            <b>{endpoint.method}</b>
            <code>{endpoint.path}</code>
            <strong className={status === 409 ? 'conflict' : ''}>HTTP {status}</strong>
          </div>
          <div className="contract-code">
            <div>
              <button aria-pressed={request} onClick={() => showRequest(true)}>
                {t.request}
              </button>
              <button aria-pressed={!request} onClick={() => showRequest(false)}>
                {t.response}
              </button>
              <span>JSON</span>
            </div>
            <pre
              key={index + String(request)}
              tabIndex={0}
              aria-label={request ? t.request : t.response}
            >
              {body}
            </pre>
          </div>
        </section>
      </div>
      <p className="contract-note">
        <ShieldCheck />
        {t.notice}
      </p>
      <SourceLinks />
    </main>
  )
}
