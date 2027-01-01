import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  CircleCheck,
  Download,
  FileUp,
  FlaskConical,
  History,
  ShieldCheck,
  TriangleAlert,
  Timer,
} from 'lucide-react'
import plan from '../contracts/e8/runbook-plan.json'
import { elapsedTimes } from '../contracts/e8/pilot-runbook'
import { CasePicker } from './CasePicker'
import { WorkshopLink } from './WorkshopLink'
import { SourceLinks } from './SourceLinks'
import { LanguageSwitch, useI18n } from './i18n'
import { runbookCopy } from './i18n/runbook'
import {
  delayCase,
  delayRange,
  encodeRunbook,
  rehearse,
  selection,
  type RunbookCase,
  type Rehearsal,
  type RunbookInput,
} from './runbook-examples'
import { save } from './workspace'
import logo from './mark.svg'
import './contract.css'
import './runbook.css'

function Results({ result }: { result: Rehearsal }) {
  const { language } = useI18n()
  const t = runbookCopy[language]
  const { doc, report: r } = result
  const elapsed = elapsedTimes(doc.events)
  const issue = r.ok ? null : r.issue
  const at = doc.events[1]!.at
  return (
    <>
      <div className={'rbk-verdict ' + (r.ok ? 'success' : 'blocked')} role="status">
        {r.ok ? <CircleCheck /> : <TriangleAlert />}
        <div>
          <h2>{r.ok ? t.ok : t.blocked}</h2>
          {issue ? (
            <p>
              {issue.step && t.step + ' ' + issue.step + ' · '}
              <code>{issue.code}</code> · {t.codes[issue.code]}
            </p>
          ) : (
            <p>
              {r.ok && r.completed}/6 {t.verified} · {t.match}
            </p>
          )}
        </div>
      </div>
      <dl className="rbk-metrics">
        {(Object.keys(elapsed) as (keyof typeof elapsed)[]).map((key) => {
          const limit = plan.limits[key],
            n = elapsed[key]
          return (
            <div key={key} className={n > limit ? 'exceeded' : ''}>
              <dt>{t.elapsed[key]}</dt>
              <dd>
                {n > limit && <TriangleAlert />}
                <b>{n} s</b> <span>/ {limit} s</span>
              </dd>
              <div aria-hidden="true">
                <i style={{ width: Math.min(100, (n * 100) / limit) + '%' }} />
              </div>
            </div>
          )
        })}
      </dl>
      <div className="rbk-heading">
        <h2>
          <History />
          {t.timeline}
        </h2>
        <span>{t.time}</span>
      </div>
      <ol aria-label={t.timeline} className="rbk-timeline">
        {doc.events.map((row, i) => {
          const failed = issue?.step === i + 1
          const delta = row.at - at
          return (
            <li key={row.kind} className={failed ? 'rbk-failure' : ''}>
              <span className="rbk-number">{failed ? <TriangleAlert /> : i + 1}</span>
              <code className="rbk-when">
                {delta > 0 ? '+' : ''}
                {delta} s
              </code>
              <strong>{t.steps[row.kind]}</strong>
              <span className="rbk-owner">
                {row.owner ?? t.missing}
                {row.target && ' → ' + row.target}
              </span>
              <code className="rbk-version">{row.version}</code>
            </li>
          )
        })}
      </ol>
      <p className="rbk-roles">{t.roles}</p>
      <details className="rbk-proof">
        <summary>{t.proof}</summary>
        <div>
          {[0, 5].map((i) => {
            const proof = doc.events[i]!.evidence!
            return (
              <section key={i}>
                <h3>
                  {i === 0 ? t.before : t.after} · {proof.when}
                </h3>
                <p>
                  {proof.incidentId} · {proof.orderId} v{proof.orderVersion} · {proof.version} ·{' '}
                  {proof.at} s
                </p>
                <dl>
                  {[
                    ['trace.json', proof.traceSha256],
                    ['qualification-kit.json', proof.kitSha256],
                    ['pilot-archive.json', proof.archiveSha256],
                  ].map(([label, hash]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{hash}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )
          })}
        </div>
        <dl>
          <dt>{t.plan} · SHA-256</dt>
          <dd>{doc.planSha256}</dd>
          <dt>{t.protocol} · SHA-256</dt>
          <dd>{r.inputSha256}</dd>
        </dl>
      </details>
      <div className="rbk-actions">
        <button className="primary" onClick={() => save('pilot-runbook.json', result.bytes)}>
          <Download />
          {t.download}
        </button>
        <button
          onClick={() => save('pilot-runbook-report.json', encodeRunbook({ version: 1, ...r }))}
        >
          <Download />
          {t.report}
        </button>
      </div>
    </>
  )
}

type Output = { input: RunbookInput; result: Rehearsal | null; error?: boolean }
export default function RunbookGuide() {
  const { language, linkTo, tr } = useI18n()
  const t = runbookCopy[language]
  const [input, choose] = useState<RunbookInput>(() => selection('reference'))
  const [output, setOutput] = useState<Output>()
  const picker = useRef<HTMLInputElement>(null)
  // Keep delayed file reads and checks from replacing a newer scenario or clock value.
  useEffect(() => {
    let active = true
    rehearse(input).then(
      (result) => {
        if (active) setOutput({ input, result })
      },
      () => {
        if (active) setOutput({ input, result: null, error: true })
      },
    )
    return () => {
      active = false
    }
  }, [input])
  const current = output?.input === input ? output : undefined
  const provided = !('scenario' in input)
  const chosen = provided ? current?.result : input
  const scenario = chosen?.scenario
  const adjustable = chosen && !provided && (scenario === 'late' || scenario === 'reference')
  const pick = (key: RunbookCase) => choose(selection(key))
  return (
    <main className="contract-guide rbk">
      <div className="demo-mast">
        <img src={logo} alt="" />
        SolveEtCalibra
        <LanguageSwitch />
        <WorkshopLink />
      </div>
      <div className="contract-intro">
        <div>
          <span>
            <FlaskConical />
            E8 · {t.badge}
          </span>
          <h1>{tr('Störung und Rücknahme')}</h1>
          <p>{t.intro}</p>
        </div>
        <a className="trace-link" href={linkTo('./?contract=e8&archive=1')}>
          {t.archive}
          <ArrowRight />
        </a>
      </div>
      <div className="rbk-strip">
        <strong>{plan.incidentId}</strong>
        <span>
          {plan.context.projectId} · {plan.context.orderId} v{plan.context.orderVersion}
        </span>
        <code>
          {plan.context.toolVersion} → {plan.candidateVersion}
        </code>
        <span>
          {plan.drillId} · {plan.context.build}
        </span>
      </div>
      <div className="contract-layout">
        <div className="rbk-side">
          {provided ? (
            <CasePicker<RunbookCase | 'received'>
              options={{ ...t.cases, received: [t.received, t.shareHint] }}
              label={t.choices}
              scenario="received"
              pick={(key) => (key === 'received' ? picker.current?.click() : pick(key))}
            />
          ) : (
            <CasePicker options={t.cases} label={t.choices} scenario={input.scenario} pick={pick} />
          )}
          <section className="card rbk-import">
            <h2>{t.share}</h2>
            <p>{t.shareHint}</p>
            <input
              type="file"
              hidden
              ref={picker}
              accept="application/json,.json"
              aria-label={t.open}
              onChange={(e) => {
                const f = e.currentTarget.files?.[0]
                e.currentTarget.value = ''
                if (f) choose(f)
              }}
            />
            <button onClick={() => picker.current?.click()}>
              <FileUp />
              {t.open}
            </button>
          </section>
        </div>
        <section className="card rbk-main">
          {provided && (
            <div className="rbk-heading">
              <strong>{t.received}</strong>
              <button onClick={() => pick('reference')}>{t.reset}</button>
            </div>
          )}
          {scenario && (
            <div className="rbk-case">
              <h2>{t.cases[scenario][0]}</h2>
              <p>{t.cases[scenario][1]}</p>
            </div>
          )}
          {adjustable && (
            <div className="rbk-slider">
              <label htmlFor="rbk-delay">
                <Timer />
                {t.clock}
                <b>{chosen.seconds} s</b>
              </label>
              <input
                type="range"
                id="rbk-delay"
                min={delayRange.min}
                max={delayRange.max}
                step={1}
                value={chosen.seconds}
                aria-valuetext={chosen.seconds + ' s'}
                aria-describedby="rbk-help"
                onChange={(e) => {
                  const seconds = e.currentTarget.valueAsNumber
                  choose({ scenario: delayCase(seconds), seconds })
                }}
              />
              <small id="rbk-help">{t.hint}</small>
            </div>
          )}
          {!current ? (
            <div className="rbk-pending" role="status">
              {t.opening}
            </div>
          ) : current.result ? (
            <Results result={current.result} />
          ) : (
            <p role="alert">{current.error ? t.failed : t.invalid}</p>
          )}
        </section>
      </div>
      <p className="contract-note">
        <ShieldCheck />
        {t.boundary}
      </p>
      <SourceLinks />
    </main>
  )
}
