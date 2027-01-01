import { WorkshopLink } from './WorkshopLink'
import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  CircleCheck,
  Download,
  FileJson,
  ListChecks,
  ShieldCheck,
  TriangleAlert,
  Link2,
  History,
} from 'lucide-react'
import {
  readEvidence,
  type Checkpoint,
  type EvidenceIndex,
  type EvidenceReport,
} from '../contracts/e7/qualification-evidence'
import plan from '../contracts/e7/orion-evidence-plan.json'
import schema from '../contracts/e7/qualification-evidence.schema.json'
import model from '../examples/e3/orion-model.json'
import reference from '../examples/e7/orion-evidence.json'
import { LanguageSwitch, useI18n } from './i18n'
import { qualificationCopy, type EvidenceCase, type QualificationCopy } from './i18n/qualification'
import { CasePicker } from './CasePicker'
import { SourceLinks } from './SourceLinks'
import { save } from './workspace'
import logo from './mark.svg'
import './contract.css'
import './sequence.css'
import './qualification.css'

const encode = (value: unknown) => new TextEncoder().encode(JSON.stringify(value, null, 2) + '\n')

function sample(scenario: EvidenceCase) {
  const doc: EvidenceIndex = structuredClone(reference) as EvidenceIndex
  const [tool, , vehicle, decision] = doc.links
  const [engine, box] = doc.units
  switch (scenario) {
    case 'scope':
      Object.assign(vehicle!, {
        scope: tool!.scope,
        artifact: tool!.artifact,
        sha256: tool!.sha256,
      })
      break
    case 'software':
      Object.assign(engine!, model.model.slots[0]!.choices[1])
      break
    case 'rxswin':
      engine!.rxswin = 'OR-GT-002'
      break
    case 'later':
      Object.assign(doc.subject, { importId: 'imp-043', version: 9 })
      break
    case 'hash':
      vehicle!.sha256 = tool!.sha256
      break
    case 'missing':
      doc.links.splice(2, 1)
      break
    case 'duplicate':
      doc.links.push(decision!)
      break
    case 'stale':
      box!.revision = engine!.revision
      break
    case 'failed':
      tool!.result = 'fail'
      break
  }
  return { doc, bytes: encode(doc) }
}

function difference(doc: EvidenceIndex, scenario: EvidenceCase, t: QualificationCopy) {
  const before = reference.units[0]!,
    now = doc.units[0]!
  switch (scenario) {
    case 'scope':
      return [reference.links[2]!.scope, doc.links[2]!.scope]
    case 'software':
      return [before.software + ' · ' + before.rxswin, now.software + ' · ' + now.rxswin]
    case 'rxswin':
      return [before.rxswin, now.rxswin]
    case 'later':
      return [reference.subject, doc.subject].map((s) => s.importId + ' · v' + s.version)
    case 'hash':
      return [reference.links[2]!.sha256, doc.links[2]!.sha256]
    case 'missing':
      return [reference.links[2]!.artifact, t.missing]
    case 'duplicate':
      return [reference.subject.proofId, t.duplicated]
    case 'stale':
      return [reference.units[1]!.revision, doc.units[1]!.revision]
    case 'failed':
      return [t.clear, t.failed]
  }
}

function Details({
  row,
  t,
  doc,
  report,
}: {
  row: number
  t: QualificationCopy
  doc: EvidenceIndex
  report: EvidenceReport
}) {
  const r = plan.requirements[row]!
  const entries = doc.links.filter((l) => l.requirement === r.id)
  const [label, requirement, failure, detection] = t.rows[row]!
  const direct = report.findings.filter((f) => f.requirement === r.id)
  const blocked = r.dependsOn.filter((id) => report.affected.includes(id))
  const result =
    entries.length === 0
      ? t.missing
      : entries.length > 1
        ? t.duplicated
        : entries[0]!.result === 'pass'
          ? t.clear
          : t.failed
  return (
    <section className="qa-detail" aria-label={r.id}>
      <h2>
        {label}{' '}
        <code>
          {r.id} · {r.scope}
        </code>
      </h2>
      {direct.length > 0 && (
        <div className="qa-reasons">
          {direct.map((f) => (
            <code key={f.code + f.field}>
              {f.code} · {f.field}
            </code>
          ))}
        </div>
      )}
      <dl>
        {r.dependsOn.length > 0 && (
          <>
            <dt>{t.requires}</dt>
            <dd className={blocked.length ? 'qa-affected' : ''}>
              {r.dependsOn.join(', ')} {blocked.length > 0 ? ' · ' + t.indirect : ''}
            </dd>
          </>
        )}
        <dt>{t.scope}</dt>
        <dd>
          {r.scope === 'ECU_02' ? t.toolUse : t.vehicleUse} · {r.scope}
        </dd>
        <dt>{t.requirement}</dt>
        <dd>{requirement}</dd>
        <dt>{t.failure}</dt>
        <dd>{failure}</dd>
        <dt>{t.detection}</dt>
        <dd>{detection}</dd>
        <dt>{t.result}</dt>
        <dd>
          <code>{entries.length === 1 ? entries[0]!.test : r.test}</code> · {result}
        </dd>
      </dl>
      <details className="trace-detail">
        <summary>{t.read}</summary>
        <pre>{JSON.stringify(entries, null, 2)}</pre>
      </details>
    </section>
  )
}

export default function QualificationGuide() {
  const { language, tr, linkTo } = useI18n()
  const t = qualificationCopy[language]
  const [scenario, choose] = useState<EvidenceCase>('clean')
  const [checkpoint, setCheckpoint] = useState<Checkpoint>('recorded')
  const [selected, select] = useState<string>()
  const input = useMemo(() => sample(scenario), [scenario])
  const [state, setState] = useState<{
    input: typeof input
    reports?: Record<Checkpoint, EvidenceReport>
  }>()
  useEffect(() => {
    let active = true
    Promise.all([readEvidence(input.bytes), readEvidence(input.bytes, 'revoked')]).then(
      ([recorded, revoked]) => {
        if (active) setState({ input, reports: { recorded, revoked } })
      },
      () => {
        if (active) setState({ input })
      },
    )
    return () => {
      active = false
    }
  }, [input])
  const reports = state?.input === input ? state.reports : undefined
  const report = reports?.[checkpoint]
  const { doc, bytes } = input
  const pair = difference(doc, scenario, t)
  const focus =
    selected ??
    (checkpoint === 'revoked' ? plan.withdrawal.requirement : report?.issue?.requirement) ??
    'SUMS-02'
  const row = Math.max(
    0,
    plan.requirements.findIndex((r) => r.id === focus),
  )
  const name = 'orion-evidence-' + scenario + '.json'
  return (
    <main className="contract-guide trace-guide qa-guide">
      <div className="demo-mast">
        <img src={logo} alt="" /> SolveEtCalibra
        <LanguageSwitch />
        <WorkshopLink />
        <a href={linkTo('./?contract=e7&roundtrip=1')}>
          {tr('Kalibrierdaten im Rundlauf')}
          <ArrowRight />
        </a>
      </div>
      <div className="contract-intro">
        <div>
          <span>
            <ListChecks /> E7 · Orion GT · {t.sample}
          </span>
          <h1>{tr('Nachweisindex')}</h1>
          <p>{t.intro}</p>
        </div>
        <div className="contract-links">
          <a className="trace-link" href={linkTo('./?contract=e7&kit=1')}>
            {tr('Qualifizierungsvorlagen')} <ArrowRight />
          </a>
          <a className="trace-link" href={linkTo('./?contract=e7&trace=1')}>
            {tr('Ein Auftrag, zwei Fahrzeugstände')} <ArrowRight />
          </a>
          <button onClick={() => save('orion-evidence-plan.json', encode(plan))}>
            <FileJson />
            {t.plan}
          </button>
          <button onClick={() => save('qualification-evidence.schema.json', encode(schema))}>
            <FileJson />
            {t.schema}
          </button>
          <button className="primary" onClick={() => save(name, bytes)}>
            <Download />
            {t.download}
          </button>
        </div>
      </div>
      <div className="contract-layout">
        <CasePicker
          options={t.cases}
          label={t.scenario}
          scenario={scenario}
          pick={(value) => {
            choose(value)
            select(undefined)
            setCheckpoint('recorded')
          }}
        />
        <section className="card contract-case trace-panel qa-panel">
          {reports && report ? (
            <>
              <div className="qa-times" role="group" aria-label={t.checkpoint}>
                {(['recorded', 'revoked'] as const).map((at) => (
                  <button
                    key={at}
                    aria-pressed={checkpoint === at}
                    onClick={() => {
                      setCheckpoint(at)
                      select(undefined)
                    }}
                  >
                    {at === 'recorded' ? <History /> : <ShieldCheck />}
                    {t[at]}
                    <span>
                      {reports[at].matched}/{reports[at].total}
                    </span>
                  </button>
                ))}
              </div>
              <div className={'trace-result' + (report.ok ? '' : ' issue')} role="status">
                <h2>
                  {report.ok ? <CircleCheck /> : <TriangleAlert />}
                  {report.ok ? t.pass : t.stop}
                </h2>
                {report.issue && (
                  <code>
                    {report.issue.code} · {report.issue.requirement}
                  </code>
                )}
                <strong>
                  {report.matched}/{report.total} {t.count}
                </strong>
              </div>
              <p>{t.cases[scenario][1]}</p>
              {checkpoint === 'revoked' && <p className="qa-affected">{t.withdrawal}</p>}
              {pair && (
                <div className="trace-compare">
                  <div>
                    <small>{t.original}</small>
                    <code>{pair[0]}</code>
                  </div>
                  <div className="issue">
                    <small>{t.observed}</small>
                    <code>{pair[1]}</code>
                  </div>
                </div>
              )}
              <div className="qa-chain" role="group" aria-label={t.chain}>
                {plan.requirements.map((r, i) => {
                  const affected = report.affected.includes(r.id)
                  const direct = report.findings.some((f) => f.requirement === r.id)
                  return (
                    <button
                      key={r.id}
                      aria-pressed={row === i}
                      className={affected ? 'issue' : ''}
                      onClick={() => select(r.id)}
                    >
                      <code>{r.id}</code>
                      <b>{t.rows[i]![0]}</b>
                      <span>
                        {direct ? <TriangleAlert /> : affected ? <Link2 /> : <CircleCheck />}
                        {direct ? t.direct : affected ? t.indirect : t.valid}
                      </span>
                    </button>
                  )
                })}
              </div>
              <Details row={row} t={t} doc={doc} report={report} />
              <details className="trace-detail qa-files">
                <summary>{t.files} · SHA-256</summary>
                <small>
                  {t.artifact} · {plan.requirements[row]!.artifact}
                </small>
                <code>{plan.requirements[row]!.sha256}</code>
                <small>
                  {t.file} · {name}
                </small>
                <code>{report.indexSha256}</code>
                <small>{t.cli}</small>
                <code>
                  npm run --silent check:qualification --{' '}
                  {checkpoint === 'revoked' ? '--after-revocation ' : ''}
                  {name}
                </code>
                <button
                  onClick={() =>
                    save(
                      'orion-report-' + scenario + '-' + checkpoint + '.json',
                      encode({ version: 1, ...report }),
                    )
                  }
                >
                  <Download />
                  {t.report}
                </button>
              </details>
            </>
          ) : (
            <p role="status">{state?.input === input ? t.error : t.loading}</p>
          )}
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
