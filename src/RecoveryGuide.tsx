import { WorkshopLink } from './WorkshopLink'
import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  CircleCheck,
  DatabaseBackup,
  Download,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react'
import {
  checkRecovery,
  cuts,
  type RecoveryDocument,
  type RecoveryReport,
} from '../contracts/e6/recovery'
import replies from '../examples/e6/orion-responses.json'
import reference from '../examples/e6/orion-recovery.json'
import { LanguageSwitch, useI18n } from './i18n'
import { recoveryCopy, type RecoveryCase } from './i18n/recovery'
import { CasePicker } from './CasePicker'
import { SourceLinks } from './SourceLinks'
import { save } from './workspace'
import logo from './mark.svg'
import './contract.css'
import './sequence.css'
import './recovery.css'

// All cases use the same valid API transcript. Only one checkpoint changes.
function observe(scenario: RecoveryCase): RecoveryDocument {
  const states: RecoveryDocument = structuredClone(reference)
  const at = (phase: (typeof cuts)[number]['phase'], tenantId = 'tenant-orion') =>
    states.checkpoints
      .find((c) => c.phase === phase)!
      .projects.find((p) => p.tenantId === tenantId)!
  const orion = at('restored')
  const repeat = at('retried')
  switch (scenario) {
    case 'missing':
      orion.imports = []
      break
    case 'duplicate':
      repeat.decisions.push({ ...repeat.decisions[0]! })
      break
    case 'reuse':
      repeat.consumed.push({ ...repeat.consumed[0]!, decisionId: 'release-043' })
      break
    case 'rollback':
      at('restored', 'tenant-lyra').version = 2
      break
    case 'proof':
      orion.decisions[0]!.proofId = 'proof-099'
      break
    case 'conflict':
      at('final').conflicts[0]!.currentVersion = 9
      break
  }
  return states
}

function download(name: string, data: unknown) {
  save(name, new TextEncoder().encode(JSON.stringify(data, null, 2) + '\n'))
}
type Point = RecoveryDocument['checkpoints'][number]

function StateComparison({ index, observed }: { index: number; observed: Point }) {
  const { language } = useI18n()
  const t = recoveryCopy[language]
  const original = reference.checkpoints[index]!
  const metrics: [string, (p: Point['projects'][number]) => string | number][] = [
    ['Version', (p) => p.version],
    [t.imports, (p) => p.imports.length],
    [t.decisions, (p) => p.decisions.length],
    [t.consumed, (p) => p.consumed.length],
    [t.proof, (p) => p.decisions[0]!.proofId],
    [t.conflict, (p) => p.conflicts[0]!.currentVersion],
  ]
  return (
    <table className="recovery-compare">
      <thead>
        <tr>
          <th scope="col">{t.metric}</th>
          <th scope="col">{t.reference}</th>
          <th scope="col">{t.actual}</th>
        </tr>
      </thead>
      <tbody>
        {original.projects.map((scope) => {
          const current = observed.projects.find((p) => p.tenantId === scope.tenantId)!
          const orion = scope.tenantId === 'tenant-orion'
          const name = orion ? 'Orion' : 'Lyra'
          return metrics.slice(0, orion ? metrics.length : 2).map(([label, read]) => {
            const expected = read(scope)
            const actual = read(current)
            return (
              <tr key={name + label}>
                <th scope="row">
                  {name} · {label}
                </th>
                <td>{expected}</td>
                <td className={expected === actual ? '' : 'issue'}>{actual}</td>
              </tr>
            )
          })
        })}
      </tbody>
    </table>
  )
}

function Results({ states, scenario }: { states: RecoveryDocument; scenario: RecoveryCase }) {
  const { language } = useI18n()
  const t = recoveryCopy[language]
  const [report, setReport] = useState<RecoveryReport | null>()
  const [selected, select] = useState<number>()
  useEffect(() => {
    let active = true
    checkRecovery(replies, states).then(
      (result) => {
        if (active) setReport(result)
      },
      () => {
        if (active) setReport(null)
      },
    )
    return () => {
      active = false
    }
  }, [states])
  if (report === null) return <p role="alert">{t.error}</p>
  if (!report) return <p role="status">{t.progress}</p>
  const { checked, total, issue } = report
  const index = selected ?? (issue ? checked : total - 1)
  const point = states.checkpoints[index]!
  const outcome = (n: number) => (n < checked ? t.good : n === checked ? t.stop : t.skipped)
  return (
    <>
      <div className={'trace-result' + (issue ? ' issue' : '')} role="status">
        <h2>
          {issue ? <TriangleAlert /> : <CircleCheck />}
          {issue ? t.stop : t.pass} · {issue ? checked + 1 : checked}/{total}
        </h2>
        <span>
          {report.responsesChecked}/{replies.responses.length} {t.responses}
        </span>
      </div>
      <p>{t.cases[scenario][1]}</p>
      {issue && (
        <code className="recovery-issue">
          {issue.code} · {issue.tenantId} · {issue.field}
        </code>
      )}
      <div className="recovery-stages" role="group" aria-label={t.points}>
        {cuts.map(({ phase }, n) => (
          <button
            key={phase}
            aria-pressed={index === n}
            onClick={() => select(n)}
            className={n < checked ? 'good' : n === checked ? 'issue' : 'skipped'}
          >
            <strong>
              {n + 1} · {t.phases[phase]}
            </strong>
            <small>{outcome(n)}</small>
          </button>
        ))}
      </div>
      <div className="trace-detail">
        <h2>
          {t.phases[cuts[index]!.phase]} · {t.step} {point.afterStep}
        </h2>
        <StateComparison index={index} observed={point} />
        <details key={index}>
          <summary>{t.json}</summary>
          <pre tabIndex={0}>{JSON.stringify(point, null, 2)}</pre>
        </details>
      </div>
    </>
  )
}

export default function RecoveryGuide() {
  const { language, tr, linkTo } = useI18n()
  const t = recoveryCopy[language]
  const [scenario, choose] = useState<RecoveryCase>('clean')
  const states = useMemo(() => observe(scenario), [scenario])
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
            <DatabaseBackup /> E6 · Orion GT · {t.sample}
          </span>
          <h1>{tr('Wiederanlauf prüfen')}</h1>
          <p>{t.intro}</p>
        </div>
        <div className="contract-links">
          <button onClick={() => download('orion-responses.json', replies)}>
            <Download />
            {t.replies}
          </button>
          <button
            className="primary"
            onClick={() => download('orion-recovery-' + scenario + '.json', states)}
          >
            <Download />
            {t.states}
          </button>
        </div>
      </div>
      <div className="contract-layout">
        <CasePicker label={t.scenario} options={t.cases} scenario={scenario} pick={choose} />
        <div className="card contract-case trace-panel recovery-panel">
          <Results key={scenario} states={states} scenario={scenario} />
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
