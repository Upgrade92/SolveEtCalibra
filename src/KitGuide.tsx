import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  Check,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  Download,
  FileCheck2,
  FilePenLine,
  FileUp,
  FileJson,
  ListChecks,
  RotateCcw,
  Target,
} from 'lucide-react'
import { canonical } from './digest'
import {
  kitSchema,
  maxBytes,
  parseKit,
  readKit,
  type Kit,
  type KitReport,
  type Note,
} from '../contracts/e7/qualification-kit'
import plan from '../contracts/e7/qualification-plan.json'
import schema from '../contracts/e7/qualification-kit.schema.json'
import example from '../examples/e7/qualification-kit.json'
import blank from '../examples/e7/qualification-template.json'
import { LanguageSwitch, useI18n } from './i18n'
import { kitCopy, type KitCopy, type KitSample } from './i18n/kit'
import { KitEditor } from './KitEditor'
import { save } from './workspace'
import { SourceLinks } from './SourceLinks'
import logo from './mark.svg'
import './contract.css'
import './kit.css'

type Report = Extract<KitReport, { rows: unknown }>
type DataSet = KitSample | 'uploaded' | 'draft'
type Input = { source: DataSet; bytes: Uint8Array<ArrayBuffer> }
const encode = (value: unknown) => new TextEncoder().encode(JSON.stringify(value, null, 2) + '\n')
const sample = kitSchema.parse(example)
function preset(source: KitSample): Input {
  const doc = structuredClone(sample)
  switch (source) {
    case 'blank':
      return { source, bytes: encode(blank) }
    case 'link':
      doc.analysis[0]!.challenge = ''
      break
    case 'stale':
      doc.evidence[5]!.version = 0
      break
    case 'wrong':
      doc.evidence[6]!.challenge.field = 'BENCH-01'
      break
    case 'reuse':
      doc.change.action = 'reuse'
      doc.change.reason = { de: '', en: '' }
      break
  }
  return { source, bytes: encode(source === 'sample' ? example : doc) }
}
const filenames = {
  sample: 'kit',
  blank: 'template',
  link: 'link',
  stale: 'stale',
  wrong: 'wrong',
  reuse: 'reuse',
  uploaded: 'input',
  draft: 'draft',
}
function Status({ r, t }: { r: Report; t: KitCopy }) {
  const issue = r.findings[0]
  return (
    <>
      <section className={'kit-status' + (r.ok ? '' : ' kit-warn')} role="status">
        <div>
          {r.ok ? <CircleCheck /> : <CircleAlert />}
          <div>
            <strong>{r.ok ? t.statusOK : t.statusBad}</strong>
            <p>
              {t.linked} · {r.complete}/{r.required}
              {issue && ' · ' + issue.code}
            </p>
          </div>
        </div>
        {[t.review, 'TCL', t.approval].map((x) => (
          <div key={x}>
            <span>{x}</span>
            <b>{t.pending}</b>
          </div>
        ))}
      </section>
      {issue && (
        <details className="kit-issues">
          <summary>
            {t.findings} ({r.findings.length}) · {t.issues[issue.code]}
          </summary>
          <ul>
            {r.findings.map((v, i) => (
              <li key={i}>
                <code>
                  {v.requirement} {v.field} · {v.code}
                </code>{' '}
                {t.issues[v.code]}
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  )
}
function Pair({
  t,
  row,
  doc,
  index,
}: {
  t: KitCopy
  row: Report['rows'][number]
  doc: Kit
  index: number
}) {
  const { language } = useI18n()
  const spec = plan.cases[index]!
  const analysis = doc.analysis.find((x) => x.requirement === spec.requirement)
  const proof = doc.evidence.find((x) => x.id === spec.evidence)
  const content = (n?: Note) => n?.[language].trim() || n?.de.trim() || n?.en.trim() || t.missing
  const kinds = ['control', 'challenge'] as const
  return (
    <section className="card kit-pair" aria-label={t.testPair}>
      <div className="kit-line">
        <span className="kit-id">
          {spec.requirement} <ChevronRight />
          {spec.effect} <ChevronRight />
          {spec.evidence} · v{plan.version}
        </span>
        <span className={'kit-match' + (row.ok ? '' : ' kit-problem')}>
          {row.ok ? <Check /> : <CircleAlert />}
          {row.ok ? t.matches : t.mismatch}
        </span>
      </div>
      <h2>{content(analysis?.title)}</h2>
      <dl className="kit-description">
        <dt>{t.failure}</dt>
        <dd>{content(analysis?.failure)}</dd>
        <dt>{t.detection}</dt>
        <dd>{content(analysis?.detection)}</dd>
      </dl>
      <div className="kit-observations">
        {kinds.map((k) => {
          const actual = row.observed[k]
          const recorded = proof?.[k]
          const ok = !!recorded && canonical(actual) === canonical(recorded)
          return (
            <article key={k} className={ok ? '' : 'kit-diff'}>
              <h3>
                {k === 'control' ? <Target /> : <RotateCcw />}
                {t[k]}
                <code>{actual.test}</code>
              </h3>
              <div>
                <span>{t.replay}</span>
                <b>
                  {actual.code} · {actual.field}
                </b>
              </div>
              <div>
                <span>{t.recorded}</span>
                <b>{recorded ? recorded.code + ' · ' + recorded.field : t.missing}</b>
              </div>
            </article>
          )
        })}
      </div>
      {row.findings.map((f) => (
        <p className="kit-finding" key={f.code + f.field}>
          <b>
            {f.code} · {f.field}
          </b>{' '}
          {t.issues[f.code]}
        </p>
      ))}
      <details>
        <summary>{t.details}</summary>
        <dl className="kit-meta">
          <dt>{t.evidence}</dt>
          <dd>
            {proof ? proof.id + ' · v' + proof.version + ' · ' + proof.toolVersion : t.missing}
          </dd>
          {kinds.map((k) => (
            <div key={k}>
              <dt>
                {t[k]} · {t.input} · SHA-256
              </dt>
              <dd>
                <code>{row.observed[k].inputSha256}</code>
              </dd>
              <dt>
                {t[k]} · {t.outcome} · SHA-256
              </dt>
              <dd>
                <code>{row.observed[k].reportSha256}</code>
              </dd>
            </div>
          ))}
        </dl>
        <details>
          <summary>{t.recorded} · JSON</summary>
          <pre>{JSON.stringify({ analysis, proof }, null, 2)}</pre>
        </details>
      </details>
    </section>
  )
}
function Review({
  input,
  report,
  select,
  index,
}: {
  input: Input
  report: Report
  select: (n: number) => void
  index: number
}) {
  const { language } = useI18n()
  const t = kitCopy[language]
  const doc = parseKit(input.bytes)!
  const file = 'qualification-' + filenames[input.source] + '.json'
  const row = report.rows[index]!
  const content = (n: Note) => n[language].trim() || n.de.trim() || n.en.trim() || t.missing
  return (
    <>
      <Status t={t} r={report} />
      <div className="kit-layout">
        <section className="card kit-list" aria-label={t.risks}>
          <h2>
            <ListChecks />
            {t.risks}
          </h2>
          {report.rows.map((r, i) => (
            <button
              key={r.requirement}
              aria-current={index === i ? 'true' : undefined}
              onClick={() => select(i)}
            >
              {r.ok ? <CircleCheck /> : <CircleAlert className="kit-alert-icon" />}
              <span>{r.requirement}</span>
              {t.topics[i]}
              <ChevronRight />
            </button>
          ))}
          <select
            aria-label={t.req}
            value={row.requirement}
            onChange={(e) => select(report.rows.findIndex((r) => r.requirement === e.target.value))}
          >
            {report.rows.map((r, i) => (
              <option key={r.requirement} value={r.requirement}>
                {r.requirement} · {t.topics[i]}
              </option>
            ))}
          </select>
        </section>
        <Pair t={t} index={index} row={row} doc={doc} />
      </div>
      <div className="kit-actions kit-downloads">
        <button onClick={() => save(file, input.bytes)}>
          <Download />
          {t.save}
        </button>
        <button
          className="primary"
          onClick={() => save('qualification-report.json', encode({ version: 1, ...report }))}
        >
          <FileCheck2 />
          {t.report}
        </button>
      </div>
      <section className="card kit-more">
        <details>
          <summary>{t.assessment}</summary>
          <dl className="kit-meta">
            {(Object.keys(t.labels) as (keyof Kit['assessment'])[]).map((k) => (
              <div key={k}>
                <dt>{t.labels[k]}</dt>
                <dd>{content(doc.assessment[k])}</dd>
              </div>
            ))}
          </dl>
        </details>
        <details>
          <summary>{t.change}</summary>
          <dl className="kit-meta">
            <dt>{t.summary}</dt>
            <dd>{content(doc.change.summary)}</dd>
            <dt>{t.action}</dt>
            <dd>{doc.change.action ? t[doc.change.action] : t.missing}</dd>
            <dt>{t.reason}</dt>
            <dd>{content(doc.change.reason)}</dd>
            <dt>{t.affected}</dt>
            <dd>{doc.change.affected.join(', ') || t.missing}</dd>
            {doc.change.previousBasisSha256 && (
              <>
                <dt>{t.prior}</dt>
                <dd>
                  <code>{doc.change.previousBasisSha256}</code>
                </dd>
              </>
            )}
          </dl>
        </details>
        <details>
          <summary>{t.files}</summary>
          <div className="kit-actions">
            <button onClick={() => save('qualification-template.json', encode(blank))}>
              <Download />
              {t.template}
            </button>
            <button onClick={() => save('qualification-plan.json', encode(plan))}>
              <FileJson />
              {t.plan}
            </button>
            <button onClick={() => save('qualification-kit.schema.json', encode(schema))}>
              <FileJson />
              {t.schema}
            </button>
          </div>
          <dl className="kit-meta">
            <dt>{t.inputFile} · SHA-256</dt>
            <dd>
              <code>{report.inputSha256}</code>
            </dd>
            <dt>{t.basis} · SHA-256</dt>
            <dd>
              <code>{report.basisSha256}</code>
            </dd>
            <dt>{t.plan} · SHA-256</dt>
            <dd>
              <code>{report.planSha256}</code>
            </dd>
          </dl>
          <pre>npm run --silent check:kit -- {file}</pre>
        </details>
      </section>
      <p className="kit-advice">{t.advice}</p>
    </>
  )
}

function Checked({ input }: { input: Input }) {
  const { language } = useI18n()
  const t = kitCopy[language]
  const [result, set] = useState<{ input: Input; report: KitReport }>()
  const [selected, select] = useState<number>()
  useEffect(() => {
    let active = true
    void readKit(input.bytes).then((report) => {
      if (active) set({ input, report })
    })
    return () => {
      active = false
    }
  }, [input])
  if (!result || result.input !== input) return <p>{t.running}</p>
  const r = result.report
  if (!('rows' in r)) return <p role="alert">{r.issue.code === 'INPUT' ? t.invalid : t.error}</p>
  const first = r.rows.findIndex((x) => !x.ok)
  return <Review input={input} report={r} select={select} index={selected ?? Math.max(0, first)} />
}

export default function KitGuide() {
  const { language, tr, linkTo } = useI18n()
  const t = kitCopy[language]
  const [draft, setDraft] = useState(() => kitSchema.parse(blank))
  const [editing, edit] = useState(false)
  const [input, show] = useState(() => preset('sample'))
  const [reading, busy] = useState(false)
  const upload = useRef<HTMLInputElement>(null)
  async function load(file: File) {
    busy(true)
    let bytes = new Uint8Array()
    try {
      if (file.size > 0 && file.size <= maxBytes) bytes = new Uint8Array(await file.arrayBuffer())
    } catch {
      bytes = new Uint8Array()
    }
    show({ source: 'uploaded', bytes })
    busy(false)
  }
  function display(next: Input) {
    show(next)
    edit(false)
    window.scrollTo(0, 0)
  }
  return (
    <main className="contract-guide kit-guide">
      <div className="demo-mast">
        <img src={logo} alt="" />
        SolveEtCalibra
        <LanguageSwitch />
        <a href={linkTo('./?contract=e7&pilot=1')} target="_blank" rel="noopener noreferrer">
          <ArrowLeft />
          {tr('Pilotversuch')}
        </a>
      </div>
      <div className="kit-hero">
        <span>
          <BookOpenCheck /> E7 · {t.badge}
        </span>
        <h1>{tr('Qualifizierungsvorlagen')}</h1>
        <p>{t.intro}</p>
      </div>
      {!editing ? (
        <>
          <div className="kit-toolbar">
            <label>
              {t.data}
              <select
                value={input.source}
                disabled={reading}
                onChange={(e) => show(preset(e.target.value as KitSample))}
              >
                {(Object.keys(t.choices) as KitSample[]).map((k) => (
                  <option key={k} value={k}>
                    {t.choices[k]}
                  </option>
                ))}
                {(input.source === 'uploaded' || input.source === 'draft') && (
                  <option value={input.source}>{t[input.source]}</option>
                )}
              </select>
            </label>
            <input
              ref={upload}
              type="file"
              hidden
              accept=".json,application/json"
              aria-label={t.open}
              onChange={(e) => {
                const f = e.currentTarget.files?.[0]
                e.currentTarget.value = ''
                if (f) void load(f)
              }}
            />
            <button disabled={reading} onClick={() => upload.current?.click()}>
              <FileUp />
              {t.open}
            </button>
            <button disabled={reading} onClick={() => edit(true)}>
              <FilePenLine />
              {t.edit}
            </button>
            <code>
              {plan.tool.name} {plan.tool.version} · {plan.tool.orderId} · {plan.profile}
            </code>
          </div>
          {reading ? <p>{t.running}</p> : <Checked key={input.source} input={input} />}
        </>
      ) : (
        <KitEditor
          draft={draft}
          update={setDraft}
          sample={sample}
          cancel={() => edit(false)}
          review={(doc) => display({ source: 'draft', bytes: encode(doc) })}
        />
      )}
      <div className="kit-footer">
        <span>{t.privacy}</span>
        <a href={linkTo('./?contract=e8')} target="_blank" rel="noopener noreferrer">
          {tr('Pilotübergabe')} <ArrowRight />
        </a>
        <a href={linkTo('./?contract=e7&trace=1')} target="_blank" rel="noopener noreferrer">
          {tr('Ein Auftrag, zwei Fahrzeugstände')} <ArrowRight />
        </a>
      </div>
      <SourceLinks contract={false} />
    </main>
  )
}
