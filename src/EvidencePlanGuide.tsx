import { WorkshopLink } from './WorkshopLink'
import { useEffect, useState } from 'react'
import {
  ArrowRight,
  ArrowRightLeft,
  CircleCheck,
  Download,
  FileCheck2,
  FlaskConical,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react'
import {
  inspectEvidencePlan,
  maxBytes,
  type EvidenceFiles,
  type EvidenceInspection,
} from '../contracts/e7/evidence-plan'
import { evidenceExample } from './evidence-files'
import { LanguageSwitch, useI18n } from './i18n'
import { planCopy, type Scenario } from './i18n/evidence-plan'
import { readbackCopy } from './i18n/readback'
import { CasePicker } from './CasePicker'
import { SourceLinks } from './SourceLinks'
import { save } from './workspace'
import logo from './mark.svg'
import './contract.css'
import './sequence.css'
import './readback.css'
import './evidence-plan.css'

const filenames = ['plan.sha256', 'plan.json', 'sources.json'] as const
type Name = (typeof filenames)[number]
type Selection = { scenario: Scenario } & Partial<Record<Name, File>>
type Check =
  | { selection: Selection; files: EvidenceFiles; result: EvidenceInspection }
  | { selection: Selection; error: 'failure' | 'invalid' }

function Path({ trace }: { trace: NonNullable<EvidenceInspection['trace']> }) {
  const { language } = useI18n(),
    t = planCopy[language]
  const [vehicle, choose] = useState(trace.vehicles[0]!)
  const [reverse, flip] = useState(false)
  const path = trace.paths.find((r) => r.vehicle === vehicle)!
  const nodes = reverse ? path.reverse : path.forward
  return (
    <>
      <dl className="rb-context">
        <div>
          <dt>{readbackCopy[language].project}</dt>
          <dd>
            {trace.tenantId} · {trace.projectId}
          </dd>
        </div>
        <div>
          <dt>{t.stages.plan}</dt>
          <dd>
            {trace.planId} · v{trace.planVersion}
          </dd>
        </div>
        <div>
          <dt>{t.asOf}</dt>
          <dd>{trace.asOf}</dd>
        </div>
      </dl>
      <div className="rb-pick">
        <h2>{t.route}</h2>
        <select
          aria-label={t.select}
          value={vehicle}
          onChange={(event) => choose(event.target.value)}
        >
          {trace.vehicles.map((id) => (
            <option key={id}>{id}</option>
          ))}
        </select>
        <button onClick={() => flip(!reverse)}>
          <ArrowRightLeft />
          {reverse ? t.forward : t.back}
        </button>
      </div>
      <ol className="ep-route" aria-label={t.route} aria-live="polite">
        {nodes.map((node) => (
          <li key={node.kind}>
            <details>
              <summary>
                <span>{t.stages[node.kind]}</span>
                <strong>{node.id}</strong>
                <small>
                  {t.version} {node.version}
                </small>
              </summary>
              <code>SHA-256 · {node.sha256}</code>
              {node.kind === 'delta' && (
                <code>
                  {t.revision} · {trace.revision}
                </code>
              )}
            </details>
            {node.kind === 'delta' && (
              <ul className="ep-delta" aria-label={t.value}>
                {trace.changes.map((c) => (
                  <li key={c.key}>
                    <code>{c.key}</code>{' '}
                    <strong>
                      {c.from} → {c.to} {c.unit}
                    </strong>{' '}
                    <span>
                      {readbackCopy[language].raw} {c.fromRaw} → {c.toRaw}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
    </>
  )
}
function Results({
  result,
  files,
  local,
}: {
  result: EvidenceInspection
  files: EvidenceFiles
  local: boolean
}) {
  const { language } = useI18n(),
    t = planCopy[language],
    r = readbackCopy[language]
  const { trace, report } = result,
    { issue } = report
  return (
    <>
      <div role="status" className={'trace-result' + (issue ? ' issue' : '')}>
        {issue ? (
          <>
            <h2>
              <TriangleAlert />
              {r.stop} · {t.stages[issue.stage]}
            </h2>
            <div className="rb-reason">
              <code>
                {issue.code} · {issue.field}
              </code>
              {t.codes[issue.code]}
            </div>
          </>
        ) : (
          <>
            <h2>
              <CircleCheck />
              {t.match}
            </h2>
            <strong>
              {t.records} {report.checked} · {t.cells} {report.cells} · {t.vehicles}{' '}
              {report.vehicles}
            </strong>
          </>
        )}
      </div>
      {trace && <Path trace={trace} />}
      <details className="rb-files">
        <summary>{r.files} · SHA-256</summary>
        {filenames.map((name, i) => (
          <div key={name}>
            {local ? (
              <strong>{name}</strong>
            ) : (
              <button onClick={() => save(name, Uint8Array.from(files[i]!))}>
                <Download />
                {name}
              </button>
            )}
            {i !== 0 && <code>{i === 1 ? report.hashes.plan : report.hashes.sources}</code>}
          </div>
        ))}
      </details>
      <button
        className="rb-download"
        onClick={() =>
          save(
            'SolveEtCalibra-E7.2a.json',
            new TextEncoder().encode(JSON.stringify({ version: 1, ...report }, null, 2) + '\n'),
          )
        }
      >
        <Download />
        {r.download}
      </button>
    </>
  )
}
export default function EvidencePlanGuide() {
  const { language, tr, linkTo } = useI18n(),
    t = planCopy[language],
    r = readbackCopy[language]
  const [selection, set] = useState<Selection>({ scenario: 'boreal' })
  const [completed, publish] = useState<Check>()
  const current = completed?.selection === selection ? completed : undefined
  const { scenario } = selection,
    local = scenario === 'local'
  const pending = local && filenames.some((name) => !selection[name])
  useEffect(() => {
    if (pending) return
    let active = true
    async function load() {
      let files: EvidenceFiles
      if (scenario === 'local') {
        const picked = filenames.map((name) => selection[name]!)
        if (picked.some((f) => !f.size || f.size > maxBytes)) {
          publish({ selection, error: 'invalid' })
          return
        }
        files = (await Promise.all(
          picked.map(async (f) => new Uint8Array(await f.arrayBuffer())),
        )) as EvidenceFiles
      } else files = evidenceExample(scenario)
      if (!active) return
      const result = await inspectEvidencePlan(...files)
      if (active) publish({ selection, files, result })
    }
    void load().catch(() => {
      if (active) publish({ selection, error: 'failure' })
    })
    return () => {
      active = false
    }
  }, [pending, scenario, selection])
  return (
    <main className="contract-guide trace-guide rb-guide ep-guide">
      <div className="demo-mast">
        <img src={logo} alt="" /> SolveEtCalibra <LanguageSwitch />
        <WorkshopLink />
        <a href={linkTo('./?contract=e7&readback=1')}>
          {tr('Gegenimport prüfen')} <ArrowRight />
        </a>
      </div>
      <div className="contract-intro">
        <div>
          <span>
            {local ? <FileCheck2 /> : <FlaskConical />} E7.2a · {local ? r.local : r.sample}
          </span>
          <h1>{tr('Nachweiskette prüfen')}</h1>
          <p>{t.intro}</p>
        </div>
        <span className="rb-open">
          <ShieldCheck />
          {r.open}
        </span>
      </div>
      <div className="contract-layout">
        <div className="rb-side">
          <CasePicker
            options={t.cases}
            label={r.examples}
            scenario={scenario}
            pick={(choice) => {
              if (choice !== scenario) set({ scenario: choice })
            }}
          />
          <div className="card rb-note">
            <h2>{t.cases[scenario][0]}</h2>
            <p>{t.cases[scenario][1]}</p>
          </div>
        </div>
        <section className="card contract-case trace-panel">
          {local && (
            <div className="rb-input">
              {filenames.map((name, i) => (
                <label key={name}>
                  {[r.pin, '2 · ' + t.stages.plan, '3 · ' + t.stages.sources][i]} ({name})
                  <input
                    type="file"
                    accept={i === 0 ? '.sha256,.txt' : '.json'}
                    onChange={(e) => set({ ...selection, [name]: e.target.files?.[0] })}
                  />
                </label>
              ))}
            </div>
          )}
          {pending ? (
            <p role="status">{t.wait}</p>
          ) : !current ? (
            <p role="status">{r.checking}</p>
          ) : 'error' in current ? (
            <p role="alert">{current.error === 'invalid' ? t.invalid : r.failure}</p>
          ) : (
            <Results files={current.files} result={current.result} local={local} />
          )}
        </section>
      </div>
      <p className="contract-note">
        <ShieldCheck />
        {t.hint}
      </p>
      <SourceLinks />
    </main>
  )
}
