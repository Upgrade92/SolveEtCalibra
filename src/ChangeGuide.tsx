import { useState, useMemo, useEffect } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CarFront,
  CheckCircle2,
  CircleAlert,
  Download,
  FileJson,
  History,
  Network,
  Search,
  ShieldCheck,
} from 'lucide-react'
import {
  originals,
  vehiclesForReport,
  readChangeTrace,
  changeSchema,
  type TraceReport,
  type Checkpoint,
} from '../contracts/e7/change-trace'
import reference from '../examples/e7/cold/trace.json'
import plan from '../contracts/e7/change-plan.json'
import schema from '../contracts/e7/change-trace.schema.json'
import { LanguageSwitch, useI18n } from './i18n'
import { changeCopy, type ChangeCase, type ChangeCopy } from './i18n/change'
import { CasePicker } from './CasePicker'
import { SourceLinks } from './SourceLinks'
import { save } from './workspace'
import logo from './mark.svg'
import './contract.css'
import './sequence.css'
import './change.css'

const encode = (value: unknown) => new TextEncoder().encode(JSON.stringify(value, null, 2) + '\n')
function sample(scenario: ChangeCase) {
  const doc = changeSchema.parse(reference)
  const target = doc.states[1]!.values
  const cells = doc.exchange.cells
  switch (scenario) {
    case 'scope':
      target.EgrLimit = 36
      break
    case 'range':
      target.IdleSpeed = 2201
      break
    case 'point':
      target['StartSpeed[1]'] = 1800
      break
    case 'axes':
      cells.find((c) => c.key === 'StartSpeed[0]')!.axes.reverse()
      break
    case 'raw':
      cells.find((c) => c.key === 'Mode')!.raw = 11
      break
    case 'build':
      doc.build.software = 'ECM-SW-8'
      break
    case 'later':
      doc.exchange.importVersion++
      break
    case 'foreign':
      doc.exchange.projectId = 'OrionOther'
      break
    case 'missing':
      cells[0]!.maturity = null
      break
    case 'bench':
      doc.reports[1]!.report.revision = doc.states[0]!.revision
      break
    case 'fleet':
      doc.plm.vehicles.pop()
      break
  }
  // Keep the published archive byte-for-byte, including its property order.
  return encode(scenario === 'clean' ? reference : doc)
}

type Complete = Extract<TraceReport, { paths: unknown }>
function Trace({ report, t }: { report: Complete; t: ChangeCopy }) {
  const [start, choose] = useState('order')
  const { paths, history, forward, delta } = report
  const receipts = [...new Map(paths.map((p) => [p.reportId, p])).values()]
  const bench = receipts.find((r) => r.reportId === start)
  const matches = bench
    ? vehiclesForReport(paths, bench)
    : start === 'order'
      ? forward.targets
      : [start]
  const first = paths.find((p) => p.id === matches[0])!
  const reverse = start !== 'order'
  const same = vehiclesForReport(paths, first)
  const event = report.checkpoint === 'revoked'
  const chain = first.orderId
    ? [
        forward.orderId,
        forward.buildId,
        'A2L',
        'Δ ' + delta.length,
        'CDFX · ' + forward.importId,
        first.reportId,
      ]
    : [forward.buildId, first.reportId]
  if (!bench) chain.push(first.stand)
  const day = history.at.slice(0, 10)
  return (
    <>
      <div className={'ct-status' + (event ? ' ct-warn' : '')} role="status">
        {event ? <CircleAlert /> : <CheckCircle2 />}
        <h2>
          {event ? t.impact + ' · ' + report.recheck.join(', ') : t.ok + ' · ' + forward.orderId}
        </h2>
        <code>
          {event
            ? 'REVOKED · ' + report.issue!.field
            : forward.targets.join(', ') + ' · ' + forward.to}
        </code>
      </div>
      <p>{event ? t.why : t.instruction}</p>
      <div className="ct-head">
        <h2>
          <CarFront />
          {t.result}
        </h2>
        <label>
          <Search />
          {t.find}
          <select aria-label={t.find} value={start} onChange={(e) => choose(e.target.value)}>
            <option value="order">
              {t.forward} · {forward.orderId}
            </option>
            {paths.map((p) => (
              <option key={p.id} value={p.id}>
                {t.vehicle} {p.id}
              </option>
            ))}
            {receipts.map((p) => (
              <option key={p.reportId} value={p.reportId}>
                {p.reportId}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="ct-cars" role="group" aria-label={t.result}>
        {paths.map((p) => (
          <button
            type="button"
            key={p.id}
            data-state={p.status}
            aria-pressed={p.id === start}
            data-match={reverse && matches.includes(p.id)}
            onClick={() => choose(start === p.id ? 'order' : p.id)}
          >
            <span>
              <b>
                {t.vehicle} {p.id}
              </b>
              <CarFront />
            </span>
            <strong>{p.stand}</strong>
            <code>
              {plan.build.xcu} · {p.companion}
            </code>
            <code>
              {p.revision.slice(0, 10)} · {p.reportId}
            </code>
            <span className="ct-badge">
              {p.status === 'recheck' ? <CircleAlert /> : <CheckCircle2 />}
              {p.status === 'recheck'
                ? t.impact
                : p.status === 'covered'
                  ? t.covered
                  : t.unaffected}
            </span>
          </button>
        ))}
      </div>
      <section className="ct-chain" aria-label={t.links} aria-live="polite">
        <h3>
          {reverse ? t.reverse : t.links} · {reverse ? start : forward.orderId}
        </h3>
        <div>
          {(reverse ? chain.reverse() : chain).map((value, i) => (
            <span key={value}>
              {i > 0 && <ArrowRight />}
              {value}
            </span>
          ))}
        </div>
        <p>{first.orderId ? t.owner + ' · ' + first.owner : t.independent}</p>
        <p>
          {t.receipt}{' '}
          <button type="button" onClick={() => choose(first.reportId)}>
            {first.reportId}
          </button>{' '}
          · {first.runId} → {first.stand} · {same.join(', ')}
        </p>
      </section>
      <div className="ct-head">
        <h2>
          {t.scope} · {forward.orderId}
        </h2>
        <code>
          {plan.order.min}–{plan.order.max} {plan.order.unit}
        </code>
      </div>
      <table className="ct-delta">
        <thead>
          <tr>
            <th>ECM_01</th>
            <th>{forward.from}</th>
            <th>{forward.to}</th>
          </tr>
        </thead>
        <tbody>
          {delta.map((d) => (
            <tr key={d.key}>
              <th scope="row">
                {d.key}
                <small>{d.axes.map((a) => a.value + ' ' + a.unit).join(' · ')}</small>
              </th>
              <td>
                {d.from} {d.unit}
                <small>
                  {t.raw} {d.fromRaw}
                </small>
              </td>
              <td>
                {d.to} {d.unit}
                <small>
                  {t.raw} {d.toRaw}
                </small>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <details className="trace-detail ct-history">
        <summary>
          {t.history} · {history.id} · {day}
        </summary>
        <p>{event ? t.unchanged : t.same + ' ' + history.at + '.'}</p>
        <dl>
          <dt>{t.review}</dt>
          <dd>
            {history.reviewer} · {history.at}
          </dd>
          <dt>{t.proof}</dt>
          <dd>
            {history.proofId} · {history.plan}
          </dd>
          <dt>{t.receipt}</dt>
          <dd>
            {history.reportId} · {history.reportSha256}
          </dd>
          <dt>PLM</dt>
          <dd>
            {forward.plmId} · {plan.build.hardware} · {plan.build.software} · {plan.build.rxswin}
          </dd>
          <dt>Git</dt>
          <dd>{plan.build.commit}</dd>
          <dt>A2L</dt>
          <dd>{forward.a2lSha256}</dd>
          <dt>CDFX</dt>
          <dd>{forward.handoffSha256}</dd>
          <dt>
            {forward.importId} · v{history.importVersion}
          </dt>
          <dd>{forward.returnSha256}</dd>
          <dt>{t.archive}</dt>
          <dd>{history.archiveSha256}</dd>
        </dl>
        <pre>{JSON.stringify(history, null, 2)}</pre>
      </details>
    </>
  )
}

export default function ChangeGuide() {
  const { language, tr, linkTo } = useI18n()
  const t = changeCopy[language]
  const [scenario, pick] = useState<ChangeCase>('clean')
  const [checkpoint, setTime] = useState<Checkpoint>('release')
  const bytes = useMemo(() => sample(scenario), [scenario])
  const [state, set] = useState<{
    bytes: typeof bytes
    reports?: Record<Checkpoint, TraceReport>
  }>()
  useEffect(() => {
    let active = true
    Promise.all([readChangeTrace(bytes), readChangeTrace(bytes, 'revoked')]).then(
      ([release, revoked]) => {
        if (active) set({ bytes, reports: { release, revoked } })
      },
      () => {
        if (active) set({ bytes })
      },
    )
    return () => {
      active = false
    }
  }, [bytes])
  const report = state?.bytes === bytes ? state.reports?.[checkpoint] : undefined
  const name = 'cold-' + scenario + '.json'
  return (
    <main className="contract-guide trace-guide ct-guide">
      <div className="demo-mast">
        <img src={logo} alt="" />
        SolveEtCalibra
        <LanguageSwitch />
        <a href={linkTo('./?contract=e7&evidence=1')}>
          <ArrowLeft />
          {tr('Nachweisindex')}
        </a>
      </div>
      <div className="contract-intro">
        <div>
          <span>
            <Network />
            E7 · {plan.projectId} · {t.synthetic}
          </span>
          <h1>{tr('Ein Auftrag, zwei Fahrzeugstände')}</h1>
          <p>{t.intro}</p>
        </div>
        <div className="contract-links">
          <a className="trace-link" href={linkTo('./?contract=e7&pilot=1')}>
            {tr('Pilotversuch')} <ArrowRight />
          </a>
          <button onClick={() => save(name, bytes)}>
            <FileJson />
            {t.download}
          </button>
          <button
            className="primary"
            disabled={!report}
            onClick={() =>
              report &&
              save(
                'cold-report-' + scenario + '-' + checkpoint + '.json',
                encode({ version: 1, ...report }),
              )
            }
          >
            <Download />
            {t.report}
          </button>
        </div>
      </div>
      <div className="contract-layout">
        <CasePicker
          options={t.cases}
          label={t.scenario}
          scenario={scenario}
          pick={(key) => {
            pick(key)
            setTime('release')
          }}
        />
        <section className="card contract-case ct-panel">
          {report ? (
            <>
              {'paths' in report ? (
                <>
                  <div className="ct-clock" role="group" aria-label={t.clock}>
                    {(['release', 'revoked'] as const).map((time) => (
                      <button
                        key={time}
                        aria-pressed={time === checkpoint}
                        onClick={() => setTime(time)}
                      >
                        <History />
                        {t[time]}
                        <small>
                          {(time === 'release' ? report.history.at : plan.withdrawal.at).slice(
                            0,
                            10,
                          )}
                        </small>
                      </button>
                    ))}
                  </div>
                  <Trace report={report} t={t} />
                </>
              ) : (
                <>
                  <div role="status" className="ct-status ct-warn">
                    <CircleAlert />
                    <h2>{t.stop}</h2>
                    <code>
                      {report.issue.code} · {report.issue.field}
                    </code>
                  </div>
                  <h2>{t.cases[scenario][0]}</h2>
                  <p>{t.cases[scenario][1]}</p>
                  <div className="ct-chain">
                    <h3>
                      {t.scope} · {plan.order.id} · v{plan.order.version}
                    </h3>
                    <div>
                      {plan.order.parameters.join(' · ')} · {plan.order.min}–{plan.order.max} rpm
                    </div>
                    <p>
                      {t.axis} · {plan.order.point.map((a) => a.value + ' ' + a.unit).join(' · ')}
                    </p>
                  </div>
                </>
              )}
              <details className="trace-detail ct-files">
                <summary>{t.files} · SHA-256</summary>
                <p>{name}</p>
                <code>{'traceSha256' in report ? report.traceSha256 : '—'}</code>
                <pre>
                  npm run --silent check:trace --{' '}
                  {checkpoint === 'revoked' ? '--after-revocation ' : ''}
                  {name}
                </pre>
                <div className="contract-links">
                  {Object.entries(originals).map(([file, text]) => (
                    <button key={file} onClick={() => save(file, new TextEncoder().encode(text))}>
                      <Download />
                      {file}
                    </button>
                  ))}
                  <button onClick={() => save('change-plan.json', encode(plan))}>{t.plan}</button>
                  <button onClick={() => save('change-trace.schema.json', encode(schema))}>
                    {t.schema}
                  </button>
                </div>
              </details>
            </>
          ) : (
            <p role="status">{state?.bytes === bytes ? t.error : t.loading}</p>
          )}
        </section>
      </div>
      <p className="contract-note">
        <ShieldCheck />
        {t.notice}
      </p>
      <SourceLinks contract={false} />
    </main>
  )
}
