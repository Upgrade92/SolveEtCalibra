import { WorkshopLink } from './WorkshopLink'
import { useMemo, useState } from 'react'
import {
  ArrowRight,
  CircleCheck,
  Download,
  FileJson,
  GitPullRequest,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react'
import { checkAlm, type AlmDocument, type AlmEvent } from '../contracts/e7/alm-events'
import schema from '../contracts/e7/alm-events.schema.json'
import reference from '../examples/e7/orion-events.json'
import { LanguageSwitch, useI18n } from './i18n'
import { almCopy, type AlmCase } from './i18n/alm'
import { CasePicker } from './CasePicker'
import { SourceLinks } from './SourceLinks'
import { save } from './workspace'
import logo from './mark.svg'
import './contract.css'
import './sequence.css'
import './alm.css'

// Change the submitted data only. The shared contract checker decides the outcome.
function runCase(scenario: AlmCase) {
  const input: AlmDocument = structuredClone(reference)
  const rows = input.events
  switch (scenario) {
    case 'collision':
      rows[1]!.to = 'verified'
      break
    case 'tenant':
      rows[2]!.tenantId = 'tenant-lyra'
      break
    case 'item':
      rows[2]!.itemId = 'CB-819'
      break
    case 'gap':
      rows[3]!.sourceVersion = 43
      break
    case 'stale':
      rows[4]!.eventId = 'jira-late'
      break
    case 'same':
      rows[1]!.eventId = 'jira-other'
      break
    case 'evidence':
      rows[5]!.evidence.version = 9
      break
    case 'transition':
      rows[0]!.to = 'verified'
      break
  }
  return { input, ...checkAlm(input) }
}

function download(name: string, data: unknown) {
  save(name, new TextEncoder().encode(JSON.stringify(data, null, 2) + '\n'))
}
const sourceName = (e: AlmEvent) => (e.source === 'jira' ? 'Jira' : 'Codebeamer')

export default function AlmGuide() {
  const { language, tr, linkTo } = useI18n()
  const t = almCopy[language]
  const [scenario, choose] = useState<AlmCase>('clean')
  const [selected, select] = useState<number>()
  const { input, steps, report } = useMemo(() => runCase(scenario), [scenario])
  const { issue, checked, total } = report
  const index = selected ?? (issue ? checked : 4)
  const event = input.events[index]!
  const original = reference.events[index]!
  const result = steps[index]
  const key = (Object.keys(original) as (keyof AlmEvent)[]).find(
    (k) => JSON.stringify(original[k]) !== JSON.stringify(event[k]),
  )
  const field = key === 'evidence' ? 'evidence.version' : key
  function state(text: string) {
    return t.state[text as keyof typeof t.state] ?? text
  }
  function display(row: AlmEvent) {
    if (key === 'evidence') return row.evidence.version
    if (key === 'to') return state(row.to)
    return key ? row[key] : ''
  }
  return (
    <main className="contract-guide trace-guide">
      <div className="demo-mast">
        <img src={logo} alt="" /> SolveEtCalibra
        <LanguageSwitch />
        <WorkshopLink />
        <a href={linkTo('./?contract=e6')}>
          {t.back}
          <ArrowRight />
        </a>
      </div>
      <div className="contract-intro">
        <div>
          <span>
            <GitPullRequest /> E7 · Orion GT · {t.sample}
          </span>
          <h1>{tr('ALM-Ereignisse prüfen')}</h1>
          <p>{t.intro}</p>
        </div>
        <div className="contract-links">
          <a className="trace-link" href={linkTo('./?contract=e7&roundtrip=1')}>
            {tr('Kalibrierdaten im Rundlauf')} <ArrowRight />
          </a>
          <button onClick={() => download('alm-events.schema.json', schema)}>
            <FileJson />
            {t.schema}
          </button>
          <button
            className="primary"
            onClick={() => download('orion-alm-' + scenario + '.json', input)}
          >
            <Download />
            {t.download}
          </button>
        </div>
      </div>
      <div className="contract-layout">
        <CasePicker
          label={t.scenario}
          options={t.cases}
          scenario={scenario}
          pick={(value) => {
            choose(value)
            select(undefined)
          }}
        />
        <section className="card contract-case trace-panel alm-panel">
          <div className={'trace-result' + (issue ? ' issue' : '')} role="status">
            <h2>
              {issue ? <TriangleAlert /> : <CircleCheck />}
              {issue ? t.stop : t.pass} · {issue?.index ?? checked}/{total}
            </h2>
            {issue ? (
              <code>{issue.code}</code>
            ) : (
              <span>
                {report.applied} {t.changes} · {report.replays} {t.repeats}
              </span>
            )}
          </div>
          <p>{t.cases[scenario][1]}</p>
          <div role="group" aria-label={t.events} className="alm-list">
            {input.events.map((row, i) => {
              const entry = steps[i]
              const tag = entry?.effect ?? (i === checked ? 'stop' : 'skipped')
              return (
                <button
                  key={i}
                  aria-pressed={i === index}
                  onClick={() => select(i)}
                  className={tag}
                >
                  <span className="alm-n">{i + 1}</span>
                  <strong>
                    {sourceName(row)} · {row.itemId}
                  </strong>
                  <code>v{row.sourceVersion}</code>
                  <span>{state(row.to)}</span>
                  <span className="alm-effect">{t[tag]}</span>
                </button>
              )
            })}
          </div>
          <div className="trace-detail">
            <h2>
              {index + 1} · {sourceName(event)} · {event.itemId}
            </h2>
            {result ? (
              <div className="trace-compare">
                <div>
                  <small>
                    {t.ack} · {t.original} {result.original}
                  </small>
                  <code>
                    v{result.ack.version} · {t.state[result.ack.status]}
                  </code>
                </div>
                <div>
                  <small>{t.current}</small>
                  <code>
                    v{result.current.version} · {t.state[result.current.status]}
                  </code>
                </div>
              </div>
            ) : field ? (
              <div className="trace-compare">
                <div>
                  <small>
                    {t.reference} · {field}
                  </small>
                  <code>{display(original)}</code>
                </div>
                <div className="issue">
                  <small>
                    {t.observed} · {field}
                  </small>
                  <code>{display(event)}</code>
                </div>
              </div>
            ) : (
              <p>{t.skipped}</p>
            )}
            <details key={scenario + index}>
              <summary>
                {t.json} · {event.eventId}
              </summary>
              <pre tabIndex={0}>{JSON.stringify(event, null, 2)}</pre>
            </details>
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
