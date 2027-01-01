import { WorkshopLink } from './WorkshopLink'
import { useMemo, useState } from 'react'
import {
  ArrowRight,
  CircleCheck,
  Download,
  ListChecks,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react'
import { LanguageSwitch, useI18n } from './i18n'
import { sequenceCopy, type Scenario } from './i18n/sequence'
import { checkSequence } from '../contracts/e6/conformance'
import { plan, profile, type Step } from '../contracts/e6/orion-plan'
import reference from '../examples/e6/orion-responses.json'
import { save } from './workspace'
import { CasePicker } from './CasePicker'
import { SourceLinks } from './SourceLinks'
import logo from './mark.svg'
import './contract.css'
import './sequence.css'

type Entry = { step: string; status: number; body: Record<string, unknown> }

// Change only the selected observation. Always pass the resulting sequence
// through the same independent checker used by the local CLI.
function runCase(scenario: Scenario) {
  const rows: Entry[] = structuredClone(reference.responses)
  const row = (step: Step['step']) => rows.find((r) => r.step === step)!
  switch (scenario) {
    case 'tenant':
      row('lyra').body.tenantId = row('graz').body.tenantId
      break
    case 'retry':
      row('late-retry').body.version = row('reconciled').body.version
      break
    case 'offline':
      row('offline').status = 201
      row('offline').body = { ...row('reconciled').body, importId: 'imp-042' }
      break
    case 'proof':
      row('release').body.proofId = 'proof-099'
      break
    case 'revoked':
      row('revoked').status = 201
      row('revoked').body = { ...row('release').body }
      break
    case 'history':
      row('export').body.version = row('reconciled').body.version
      break
  }
  const trace = { ...reference, responses: rows }
  return { trace, report: checkSequence(trace) }
}

const display = (entry: Entry, key: string) =>
  key === 'status' ? 'HTTP ' + entry.status : String(entry.body[key])
export default function SequenceGuide() {
  const { language, tr, linkTo } = useI18n()
  const t = sequenceCopy[language]
  const [scenario, choose] = useState<Scenario>('clean')
  const [selected, select] = useState<number>()
  const { trace, report } = useMemo(() => runCase(scenario), [scenario])
  const { checked, total, issue } = report
  const index = selected ?? (issue ? checked : total - 1)
  const step = plan[index]!
  const observed = trace.responses[index]!
  const original = reference.responses[index]!
  const key =
    issue && index === checked
      ? issue.field
      : 'version' in original.body
        ? 'version'
        : 'code' in original.body
          ? 'code'
          : 'status'
  function pick(value: Scenario) {
    choose(value)
    select(undefined)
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
            <ListChecks /> E6 · {profile.scenario} · v{profile.contractVersion}
          </span>
          <h1>{tr('Antwortfolgen prüfen')}</h1>
          <p>{t.intro}</p>
        </div>
        <div className="contract-links">
          <a className="trace-link" href={linkTo('./?contract=e6&recovery=1')}>
            {tr('Wiederanlauf prüfen')}
            <ArrowRight />
          </a>
          <button
            className="primary"
            onClick={() =>
              save(
                'orion-' + scenario + '.json',
                new TextEncoder().encode(JSON.stringify(trace, null, 2) + '\n'),
              )
            }
          >
            <Download />
            {t.download}
          </button>
        </div>
      </div>
      <div className="contract-layout">
        <CasePicker label={t.scenario} options={t.cases} scenario={scenario} pick={pick} />
        <div className="card contract-case trace-panel">
          <div className={'trace-result' + (issue ? ' issue' : '')} role="status">
            <h2>
              {issue ? <TriangleAlert /> : <CircleCheck />}
              {issue ? t.stopped : t.pass} · {issue?.index ?? checked}/{total}
            </h2>
            {issue && <code>{issue.code}</code>}
          </div>
          <p>{t.cases[scenario][1]}</p>
          <div className="trace-strip" role="group" aria-label={t.steps}>
            {plan.map((item, i) => {
              const state = i < checked ? 'good' : i === checked ? 'stopped' : 'skipped'
              const caption = i + 1 + ' · ' + t.names[item.step] + ' · ' + t[state]
              return (
                <button
                  key={item.step}
                  title={caption}
                  aria-label={caption}
                  aria-pressed={i === index}
                  className={state}
                  onClick={() => select(i)}
                >
                  {i + 1}
                </button>
              )
            })}
          </div>
          <small>{t.hint}</small>
          <div className="trace-detail">
            <h2>
              {index + 1} · {t.names[step.step]}
            </h2>
            <small>
              {step.scope.tenantId} · {step.actor.siteId} · {step.operation} ·{' '}
              {index < checked ? t.good : index === checked ? t.stopped : t.skipped}
            </small>
            <div className="trace-compare">
              <div>
                <small>
                  {t.reference} · {key}
                </small>
                <code>{display(original, key)}</code>
              </div>
              <div className={index === checked ? 'issue' : ''}>
                <small>
                  {t.actual} · {key}
                </small>
                <code>{display(observed, key)}</code>
              </div>
            </div>
            <details key={scenario + step.step}>
              <summary>
                {t.body} · HTTP {observed.status}
              </summary>
              <pre tabIndex={0}>{JSON.stringify(observed.body, null, 2)}</pre>
            </details>
          </div>
        </div>
      </div>
      <p className="contract-note">
        <ShieldCheck />
        {t.notice}
      </p>
      <SourceLinks />
    </main>
  )
}
