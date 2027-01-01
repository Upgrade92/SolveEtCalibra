import { WorkshopLink } from './WorkshopLink'
import { useEffect, useState } from 'react'
import {
  ArrowRight,
  CircleCheck,
  Download,
  FileCheck2,
  FlaskConical,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react'
import { inspectReadback, type Inspection, type Inputs } from '../contracts/e7/tool-readback'
import { canonical } from './digest'
import { LanguageSwitch, useI18n } from './i18n'
import { readbackCopy, type ReadbackCopy, type Scenario } from './i18n/readback'
import { example, localReadback, sampleNames } from './readback-files'
import { CasePicker } from './CasePicker'
import { SourceLinks } from './SourceLinks'
import { save } from './workspace'
import logo from './mark.svg'
import './contract.css'
import './sequence.css'
import './readback.css'

type Cell = Inspection['rows'][number]['expected']
const fields = [
  'physical',
  'unit',
  'raw',
  'address',
  'axes',
  'indices',
  'target',
  'quality',
  'attributes',
] as const
function display(c: Cell, field: (typeof fields)[number]) {
  switch (field) {
    case 'axes':
      return c.axes.length
        ? c.axes.map((a, i) => (
            <div key={i}>
              <strong>
                {['X', 'Y', 'Z', '4', '5'][i]} · {a.input}
              </strong>{' '}
              {a.value} {a.unit}
              {a.ref && <small>{a.ref}</small>}
            </div>
          ))
        : '—'
    case 'address':
      return <code>0x{c.address.toString(16).padStart(8, '0').toUpperCase()}</code>
    case 'indices':
      return c.indices.length ? '[' + c.indices.join(', ') + ']' : '—'
    case 'attributes':
      return Object.keys(c.attributes).length
        ? Object.entries(c.attributes).map(([k, v]) => (
            <div key={k}>
              {k} · {v}
            </div>
          ))
        : '—'
    default:
      return c[field] || '—'
  }
}
function CellComparison({ rows, t }: { rows: Inspection['rows']; t: ReadbackCopy }) {
  const initial =
    rows.find((r) => r.issue) ??
    rows.find((r) => r.expected.axes.length > 1 && r.expected.quality === 'critical') ??
    rows[0]!
  const [key, select] = useState(initial.key)
  const row = rows.find((r) => r.key === key) ?? initial
  return (
    <>
      <div className="rb-pick">
        <h2>{t.compare}</h2>
        <select aria-label={t.select} value={row.key} onChange={(e) => select(e.target.value)}>
          {rows.map((r) => (
            <option key={r.key} value={r.key}>
              {r.key}
              {r.issue ? ' · ' + r.issue.code : ''}
            </option>
          ))}
        </select>
      </div>
      <table className="rb-table" aria-label={t.compare}>
        <thead>
          <tr>
            <th scope="col">{row.key}</th>
            <th scope="col">{t.reference}</th>
            <th scope="col">{t.evidence}</th>
          </tr>
        </thead>
        <tbody>
          {fields.map((field) => {
            const same =
              !!row.observed && canonical(row.expected[field]) === canonical(row.observed[field])
            return (
              <tr key={field} className={same ? '' : 'rb-diff'}>
                <th scope="row">{t[field === 'physical' ? 'value' : field]}</th>
                <td>{display(row.expected, field)}</td>
                <td>
                  {!same && <TriangleAlert aria-label={t.stop} />}
                  {row.observed ? display(row.observed, field) : t.absent}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </>
  )
}

type Request = { scenario: Scenario; pin?: File; set?: File[] }
type Selection = {
  input: Request
  files?: Inputs
  result?: Inspection
  error?: 'invalid' | 'failure'
}
function Results({
  result,
  files,
  t,
  local,
}: {
  result: Inspection
  files: Inputs
  t: ReadbackCopy
  local: boolean
}) {
  const { plan, report, rows } = result
  const { issue } = report
  return (
    <>
      <div role="status" className={'trace-result' + (issue ? ' issue' : '')}>
        <h2>
          {issue ? <TriangleAlert /> : <CircleCheck />}
          {issue ? t.stop : t.match}
        </h2>
        <strong>
          {rows.length ? report.checked + ' / ' + report.total + ' ' + t.matched : t.none}
        </strong>
        {issue && (
          <div className="rb-reason">
            <code>
              {issue.code} · {issue.field}
              {issue.position ? ' · #' + issue.position : ''}
            </code>{' '}
            {t.codes[issue.code]}
          </div>
        )}
      </div>
      {plan && (
        <dl className="rb-context">
          <div>
            <dt>{t.tool}</dt>
            <dd>
              {plan.tool.name} {plan.tool.version}
            </dd>
          </div>
          <div>
            <dt>{t.module} · xCU</dt>
            <dd>
              {plan.module} · {plan.xcu}
            </dd>
          </div>
          <div>
            <dt>{t.scope}</dt>
            <dd>{plan.scope}</dd>
          </div>
        </dl>
      )}
      {rows.length > 0 && <CellComparison rows={rows} t={t} />}
      <details className="rb-files">
        <summary>{t.files} · SHA-256</summary>
        {plan && (
          <p>
            {t.project} · {plan.project} · {t.run} · {plan.run}
            <br />
            {t.config} · {plan.tool.configuration}
          </p>
        )}
        {!local && (
          <button onClick={() => save(sampleNames[0]!, Uint8Array.from(files[0]))}>
            <Download />
            {sampleNames[0]}
          </button>
        )}
        {Object.entries(report.hashes).map(([k, hash], i) => (
          <div key={k}>
            {local ? (
              <strong>{k}</strong>
            ) : (
              <button onClick={() => save(sampleNames[i + 1]!, Uint8Array.from(files[i + 1]!))}>
                <Download />
                {sampleNames[i + 1]}
              </button>
            )}
            <code>{hash}</code>
          </div>
        ))}
      </details>
      <button
        className="rb-download"
        onClick={() =>
          save(
            'SolveEtCalibra-E7.1a.json',
            new TextEncoder().encode(JSON.stringify({ version: 1, ...report }, null, 2) + '\n'),
          )
        }
      >
        <Download />
        {t.download}
      </button>
    </>
  )
}

export default function ReadbackGuide() {
  const { language, tr, linkTo } = useI18n(),
    t = readbackCopy[language]
  const [input, update] = useState<Request>({ scenario: 'clean' })
  const [output, publish] = useState<Selection>()
  const { scenario, pin, set } = input,
    local = scenario === 'local'
  const pending = local && (!pin || !set)
  const current = output?.input === input ? output : undefined
  useEffect(() => {
    let active = true
    async function load() {
      if (scenario === 'local' && (!pin || !set)) return
      const files = scenario === 'local' ? await localReadback(pin!, set!) : await example(scenario)
      if (!active) return
      if (!files) {
        publish({ input, error: 'invalid' })
        return
      }
      const result = await inspectReadback(...files)
      if (active) publish({ input, files, result })
    }
    void load().catch(() => {
      if (active) publish({ input, error: 'failure' })
    })
    return () => {
      active = false
    }
  }, [input, scenario, pin, set])
  return (
    <main className="contract-guide trace-guide rb-guide">
      <div className="demo-mast">
        <img src={logo} alt="" /> SolveEtCalibra
        <LanguageSwitch />
        <WorkshopLink />
        <a href={linkTo('./?contract=e7&roundtrip=1')}>
          {tr('Kalibrierdaten im Rundlauf')} <ArrowRight />
        </a>
      </div>
      <div className="contract-intro">
        <div>
          <span>
            {local ? <FileCheck2 /> : <FlaskConical />} E7.1a · {local ? t.local : t.sample}
          </span>
          <h1>{tr('Gegenimport prüfen')}</h1>
          <p>{t.intro}</p>
        </div>
        <span className="rb-open">
          <ShieldCheck /> {t.open}
        </span>
      </div>
      <div className="contract-layout">
        <div className="rb-side">
          <CasePicker
            options={t.cases}
            label={t.examples}
            scenario={scenario}
            pick={(choice) => {
              if (choice !== scenario) update({ scenario: choice })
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
              <label>
                {t.pin}
                <input
                  type="file"
                  accept=".sha256,.txt"
                  aria-describedby="rb-pin"
                  onChange={(e) => update({ ...input, pin: e.target.files?.[0] })}
                />
              </label>
              <p id="rb-pin">{t.pinNote}</p>
              <label>
                {t.set}
                <input
                  type="file"
                  multiple
                  accept=".json,.cdfx,.a2l,.hex,.s19,.s28,.s37,.mot,.srec"
                  aria-describedby="rb-set"
                  onChange={(e) =>
                    update({
                      ...input,
                      set: e.target.files?.length ? Array.from(e.target.files) : undefined,
                    })
                  }
                />
              </label>
              <p id="rb-set">{t.setNote}</p>
            </div>
          )}
          {pending ? (
            <p role="status">{t.wait}</p>
          ) : current?.error ? (
            <p role="alert">{t[current.error]}</p>
          ) : current?.result && current.files ? (
            <Results result={current.result} files={current.files} t={t} local={local} />
          ) : (
            <p role="status">{t.checking}</p>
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
