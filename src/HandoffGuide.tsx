import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  Check,
  CircleAlert,
  CircleCheck,
  ClipboardCheck,
  Clock3,
  Download,
  FilePenLine,
  FileUp,
  FolderCheck,
  ListChecks,
  RotateCcw,
} from 'lucide-react'
import {
  handoffSchema,
  maxBytes,
  parseHandoff,
  proof,
  readHandoff,
  type Handoff,
  type HandoffReport,
} from '../contracts/e8/pilot-handoff'
import plan from '../contracts/e8/handoff-plan.json'
import schema from '../contracts/e8/pilot-handoff.schema.json'
import records from '../examples/e8/handoff-records.json'
import sample from '../examples/e8/pilot-handoff.json'
import blank from '../examples/e8/pilot-handoff-template.json'
import { LanguageSwitch, useI18n } from './i18n'
import { handoffCopy, type HandoffChoice, type HandoffCopy, type ItemID } from './i18n/handoff'
import { save } from './workspace'
import { SourceLinks } from './SourceLinks'
import { ArchiveExport } from './ArchiveExport'
import logo from './mark.svg'
import './contract.css'
import './kit.css'
import './handoff.css'

type Report = Extract<HandoffReport, { rows: unknown }>
type DataSet = HandoffChoice | 'uploaded'
type Edit = (apply: (d: Handoff) => void) => void
type View = { t: HandoffCopy; doc: Handoff; report: Report; edit?: Edit }
const encode = (value: unknown) => new TextEncoder().encode(JSON.stringify(value, null, 2) + '\n')
const reference = handoffSchema.parse(sample)
const runs = { limit: 'DR-02', rto: 'DR-03', rpo: 'DR-04', image: 'DR-05' }

function selectRun(d: Handoff, id: string) {
  const row = d.items.find((x) => x.id === 'RESTORE')!
  d.drillId = id || null
  row.evidence = id ? proof(id) : null
  row.status = 'open'
}
function preset(choice: Exclude<HandoffChoice, 'draft'>) {
  if (choice === 'sample') return encode(sample)
  const doc = structuredClone(reference)
  switch (choice) {
    case 'deviation':
      doc.deviations[0]!.state = 'open'
      doc.deviations[0]!.resolution = null
      break
    case 'missing':
      doc.items.find((x) => x.id === 'DATA')!.evidence = null
      break
    case 'stale':
      doc.items.find((x) => x.id === 'KIT')!.evidence!.version--
      break
    default:
      selectRun(doc, runs[choice])
      doc.items.find((x) => x.id === 'RESTORE')!.status = 'checked'
  }
  return encode(doc)
}

function Overview({ report: r, t }: View) {
  return (
    <>
      <section className={'kit-status' + (r.ok ? '' : ' kit-warn')} role="status">
        <div>
          {r.ok ? <CircleCheck /> : <CircleAlert />}
          <div>
            <strong>{r.ok ? t.good : t.bad}</strong>
            <p>
              {t.count} · {r.complete}/{r.required}
              {r.issue && ' · ' + r.issue.code}
            </p>
          </div>
        </div>
        <div>
          <span>{t.project}</span>
          <b>{plan.context.projectId}</b>
        </div>
        <div>
          <span>{t.order}</span>
          <b>
            {plan.context.orderId} v{plan.context.orderVersion}
          </b>
        </div>
        <div>
          <span>{t.inspect}</span>
          <b>{r.findings.length}</b>
        </div>
      </section>
      {r.findings.length > 0 && (
        <details className="kit-issues">
          <summary>
            {t.inspect} ({r.findings.length}) · {t.issues[r.findings[0]!.code]}
          </summary>
          <ul>
            {r.findings.map((f) => (
              <li key={f.code + f.item + f.field}>
                <code>
                  {f.item} {f.field} · {f.code}
                </code>{' '}
                {t.issues[f.code]}
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  )
}

function Checklist({ doc, report, t, edit }: View) {
  return (
    <section className="card ho-checks" aria-label={t.view}>
      <h2>
        <ListChecks />
        {t.view}
        <code>
          {plan.context.source} → {plan.context.target}
        </code>
      </h2>
      {report.rows.map((row, index) => {
        const spec = plan.items[index]!
        const id = spec.id as ItemID
        const items = doc.items.filter((x) => x.id === id)
        const item = items.length === 1 ? items[0] : undefined
        return (
          <article key={id} aria-label={t.title[id]}>
            <details>
              <summary>
                <span className="ho-icon">{row.ok ? <CircleCheck /> : <CircleAlert />}</span>
                <span className="ho-label">
                  {t.title[id]}
                  <small>
                    {t.role[id]} ·{' '}
                    {item?.evidence ? item.evidence.id + ' v' + item.evidence.version : '—'}
                  </small>
                </span>
                <span className={'kit-match' + (row.ok ? '' : ' kit-problem')}>
                  {row.ok ? (
                    <>
                      <Check />
                      {t.checked}
                    </>
                  ) : row.findings[0]!.code === 'OPEN' ? (
                    t.pending
                  ) : (
                    row.findings[0]!.code
                  )}
                </span>
              </summary>
              <p>{t.note[id]}</p>
              <dl className="kit-meta">
                <dt>
                  {t.context} · {id}
                </dt>
                <dd>
                  <code>
                    {spec.owner} · {spec.scope} · v{spec.version}
                  </code>
                </dd>
                <dt>
                  {t.actual} · {t.owner} / {t.scope} / {t.version}
                </dt>
                <dd>
                  <code>
                    {item
                      ? item.owner +
                        ' · ' +
                        item.scope +
                        ' · v' +
                        item.version +
                        ' · ' +
                        (item.status === 'checked' ? t.checked : t.pending)
                      : t.missing}
                  </code>
                </dd>
                {(
                  [
                    [t.expected, row.expected],
                    [t.actual, item?.evidence],
                  ] as const
                ).map(([label, record]) => (
                  <div key={label}>
                    <dt>{label} · SHA-256</dt>
                    <dd>
                      <code>
                        {record
                          ? record.id + ' v' + record.version + ' · ' + record.sha256
                          : t.missing}
                      </code>
                    </dd>
                  </div>
                ))}
              </dl>
              {row.findings.map((f) => (
                <p className="ho-error" key={f.code}>
                  {f.code} · {t.issues[f.code]}
                </p>
              ))}
            </details>
            {edit && item && (
              <div className="ho-fields">
                {id === 'RESTORE' ? (
                  <select
                    aria-label={t.drill}
                    value={doc.drillId ?? ''}
                    onChange={(e) => edit((d) => selectRun(d, e.target.value))}
                  >
                    <option value="">{t.select}</option>
                    {records.drills.map((run) => (
                      <option key={run.id} value={run.id}>
                        {run.id} · RTO {run.verified - run.outage} s / RPO {run.outage - run.point}{' '}
                        s
                      </option>
                    ))}
                  </select>
                ) : (
                  <label>
                    <input
                      type="checkbox"
                      checked={!!item.evidence}
                      onChange={(e) =>
                        edit((d) => {
                          const v = d.items[index]!
                          v.evidence = e.target.checked ? row.expected : null
                          v.status = 'open'
                        })
                      }
                    />
                    {t.link}
                  </label>
                )}
                <label>
                  <input
                    type="checkbox"
                    disabled={!item.evidence}
                    checked={item.status === 'checked'}
                    onChange={(e) =>
                      edit((d) => {
                        d.items[index]!.status = e.target.checked ? 'checked' : 'open'
                      })
                    }
                  />
                  {t.checked}
                </label>
              </div>
            )}
          </article>
        )
      })}
    </section>
  )
}

function Recovery({ report: r, t }: View) {
  const result = r.recovery
  const drill = records.drills.find((d) => d.id === result?.drillId)
  return (
    <section className="card ho-info" aria-label={t.restore}>
      <h2>
        <Clock3 />
        {t.restore}
        <code>{drill?.id}</code>
      </h2>
      {(
        [
          ['RTO', 'rtoSeconds', t.rto],
          ['RPO', 'rpoSeconds', t.rpo],
        ] as const
      ).map(([key, k, label]) => {
        const value = result?.[k]
        const limit = r.targets[k]
        const over = value !== undefined && value > limit
        return (
          <div key={k} className={'ho-metric' + (over ? ' ho-over' : '')}>
            <div>
              <b>{key}</b> {label}
            </div>
            <div className="ho-track">
              <div style={{ width: Math.min(100, ((value ?? 0) / limit) * 100) + '%' }} />
            </div>
            <div>
              <strong>{value ?? '—'} s</strong> / {limit} s{' '}
              <span>
                {over
                  ? '+' + (value - limit) + ' s ' + t.over
                  : value === undefined
                    ? t.pending
                    : t.within}
              </span>
            </div>
          </div>
        )
      })}
      {result && drill ? (
        <>
          <p className={result.imageMatches ? '' : 'ho-error'}>
            {result.imageMatches ? t.match : t.mismatch}
          </p>
          <details>
            <summary>{t.timeline}</summary>
            {(['point', 'outage', 'restored', 'verified'] as const).map((k) => (
              <div className="kit-line" key={k}>
                <span>{t[k]}</span>
                <code>{drill[k]} s</code>
              </div>
            ))}
            {(
              [
                ['CR-291', drill.restoredTraceSha256],
                ['KIT-291', drill.restoredKitSha256],
              ] as const
            ).map(([id, restored]) => (
              <p key={id} className={restored === proof(id).sha256 ? '' : 'ho-error'}>
                <b>{id} · SHA-256</b>
                <br />
                {t.expected} · <code>{proof(id).sha256}</code>
                <br />
                {t.restored} · <code>{restored}</code>
              </p>
            ))}
          </details>
        </>
      ) : (
        <p>{t.noRun}</p>
      )}
    </section>
  )
}

function Deviation({ doc, report, t, edit }: View) {
  const blocked = report.findings.some((f) => f.code === 'DEVIATION' || f.code === 'RESOLUTION')
  const entry = doc.deviations[0]
  return (
    <section className="card ho-info" aria-label={t.delta}>
      <h2>
        <FolderCheck />
        {t.delta}
        <span className={'kit-match' + (blocked ? ' kit-problem' : '')}>
          {blocked ? t.block : t.closed}
        </span>
      </h2>
      <p>{t.obs}</p>
      <details>
        <summary>OBS-01 · EXIT</summary>
        <p>
          <code>
            {t.expected} · FIX-01 v1 · {proof(plan.deviation.resolutionId).sha256}
          </code>
        </p>
        {doc.deviations.map((v, i) => (
          <p key={i}>
            <code>
              {t.actual} · {v.id} · {v.item} · {v.state === 'open' ? t.pending : t.closed} ·{' '}
              {v.resolution
                ? v.resolution.id + ' v' + v.resolution.version + ' · ' + v.resolution.sha256
                : t.missing}
            </code>
          </p>
        ))}
      </details>
      {edit && (
        <label>
          <input
            type="checkbox"
            checked={entry?.state === 'resolved'}
            onChange={(e) =>
              edit((d) => {
                d.deviations[0]!.state = e.target.checked ? 'resolved' : 'open'
                d.deviations[0]!.resolution = e.target.checked
                  ? proof(plan.deviation.resolutionId)
                  : null
              })
            }
          />
          {t.resolve}
        </label>
      )}
    </section>
  )
}

type Input = { source: DataSet; bytes: Uint8Array<ArrayBuffer> }
function Form({ input, t, edit }: { input: Input; t: HandoffCopy; edit?: Edit }) {
  const [result, set] = useState<{ input: Input; report: HandoffReport }>()
  const doc = useMemo(() => parseHandoff(input.bytes), [input])
  useEffect(() => {
    let active = true
    void readHandoff(input.bytes).then((report) => {
      if (active) set({ input, report })
    })
    return () => {
      active = false
    }
  }, [input])
  if (!doc) return <p role="alert">{t.invalid}</p>
  if (!result) return <p>{t.run}</p>
  const r = result.report
  if (!('rows' in r)) return <p role="alert">{r.issue.code === 'INPUT' ? t.invalid : t.error}</p>
  const pending = result.input !== input
  const props = { doc, report: r, t, edit }
  const file = 'pilot-handoff-' + input.source + '.json'
  return (
    <div aria-busy={pending}>
      {pending ? <p role="status">{t.run}</p> : <Overview {...props} />}
      {edit && <p className="ho-help">{t.help}</p>}
      {input.source === 'uploaded' && <p className="ho-help">{t.readOnly}</p>}
      <div className="ho-layout">
        <Checklist {...props} />
        <div>
          <Recovery {...props} />
          <Deviation {...props} />
        </div>
      </div>
      <div className="kit-actions kit-downloads">
        <button disabled={pending} onClick={() => save(file, input.bytes)}>
          <Download />
          {t.save}
        </button>
        <button
          disabled={pending}
          className="primary"
          onClick={() => save('pilot-handoff-report.json', encode({ version: 1, ...r }))}
        >
          <Download />
          {t.report}
        </button>
      </div>
      {!pending && <ArchiveExport bytes={input.bytes} blocked={!r.ok} />}
      <section className="card kit-more">
        <details>
          <summary>{t.files}</summary>
          <div className="kit-actions">
            {(
              [
                [t.template, 'pilot-handoff-template', blank],
                [t.context, 'handoff-plan', plan],
                [t.evidence, 'handoff-records', records],
                [t.schema, 'pilot-handoff.schema', schema],
              ] as const
            ).map(([label, name, value]) => (
              <button key={name} onClick={() => save(name + '.json', encode(value))}>
                <Download />
                {label}
              </button>
            ))}
          </div>
          <dl className="kit-meta">
            <dt>{t.input} · SHA-256</dt>
            <dd>
              <code>{r.inputSha256}</code>
            </dd>
            <dt>{t.context} · SHA-256</dt>
            <dd>
              <code>{r.planSha256}</code>
            </dd>
            <dt>
              {t.context} · {r.profile}
            </dt>
            <dd>
              <code>
                {JSON.stringify(plan.context)} · {JSON.stringify(r.targets)}
              </code>
            </dd>
            <dt>
              {t.actual} · {doc.profile}
            </dt>
            <dd>
              <code>
                {JSON.stringify(doc.context)} · {JSON.stringify(doc.targets)}
              </code>
            </dd>
          </dl>
          <pre>npm run --silent check:handoff -- {file}</pre>
        </details>
      </section>
    </div>
  )
}

export default function HandoffGuide() {
  const { language, tr, linkTo } = useI18n()
  const t = handoffCopy[language]
  const [draft, setDraft] = useState(() => handoffSchema.parse(blank))
  const [selection, select] = useState<Input>(() => ({ source: 'sample', bytes: preset('sample') }))
  const input = useMemo(
    () =>
      selection.source === 'draft' ? { source: 'draft' as const, bytes: encode(draft) } : selection,
    [draft, selection],
  )
  const [busy, reading] = useState(false)
  const upload = useRef<HTMLInputElement>(null)
  const editing = input.source === 'draft'
  function choose(source: HandoffChoice) {
    select({ source, bytes: source === 'draft' ? encode(draft) : preset(source) })
  }
  function edit(apply: (d: Handoff) => void) {
    const next = structuredClone(draft)
    apply(next)
    setDraft(next)
  }
  async function load(file: File) {
    reading(true)
    let bytes = new Uint8Array()
    try {
      if (file.size > 0 && file.size <= maxBytes) bytes = new Uint8Array(await file.arrayBuffer())
    } catch {
      bytes = new Uint8Array()
    }
    select({ source: 'uploaded', bytes })
    reading(false)
  }
  return (
    <main className="contract-guide kit-guide ho-guide">
      <div className="demo-mast">
        <img src={logo} alt="" />
        SolveEtCalibra
        <LanguageSwitch />
        <a href={linkTo('./?contract=e7&kit=1')} target="_blank" rel="noopener noreferrer">
          <ArrowLeft />
          {tr('Qualifizierungsvorlagen')}
        </a>
      </div>
      <div className="kit-hero">
        <span>
          <ClipboardCheck /> E8 · {t.badge}
        </span>
        <h1>{tr('Pilotübergabe')}</h1>
        <p>{t.intro}</p>
      </div>
      <div className="kit-toolbar">
        <label>
          {t.data}
          <select
            value={input.source}
            disabled={busy}
            onChange={(e) => choose(e.target.value as HandoffChoice)}
          >
            {(Object.keys(t.choices) as HandoffChoice[]).map((k) => (
              <option key={k} value={k}>
                {t.choices[k]}
              </option>
            ))}
            {input.source === 'uploaded' && <option value="uploaded">{t.uploaded}</option>}
          </select>
        </label>
        <input
          ref={upload}
          hidden
          disabled={busy}
          type="file"
          aria-label={t.open}
          accept=".json,application/json"
          onChange={(e) => {
            const f = e.currentTarget.files?.[0]
            e.currentTarget.value = ''
            if (f) void load(f)
          }}
        />
        <button disabled={busy} onClick={() => upload.current?.click()}>
          <FileUp />
          {t.open}
        </button>
        <button disabled={busy} onClick={() => choose(editing ? 'sample' : 'draft')}>
          {editing ? <RotateCcw /> : <FilePenLine />}
          {editing ? t.back : t.edit}
        </button>
        <code>
          SolveEtCalibra {plan.context.toolVersion} · {plan.profile}
        </code>
      </div>
      {busy ? (
        <p>{t.run}</p>
      ) : (
        <Form key={input.source} t={t} input={input} edit={editing ? edit : undefined} />
      )}
      <div className="kit-footer">
        <span>{t.privacy}</span>
        <a href={linkTo('./?contract=e7&trace=1')} target="_blank" rel="noopener noreferrer">
          {tr('Ein Auftrag, zwei Fahrzeugstände')}
        </a>
      </div>
      <SourceLinks contract={false} />
    </main>
  )
}
