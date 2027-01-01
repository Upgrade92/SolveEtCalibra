import { WorkshopLink } from './WorkshopLink'
import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  Check,
  CircleAlert,
  CircleCheck,
  ClipboardCheck,
  Download,
  FileArchive,
  FileText,
  FileUp,
  Fingerprint,
  ListChecks,
  ShieldCheck,
  X,
} from 'lucide-react'
import {
  archiveSchema,
  createPilotArchive,
  maxBytes,
  maxReceiptBytes,
  readPilotArchive,
  type ArchiveReport,
} from '../contracts/e8/pilot-archive'
import plan from '../contracts/e8/archive-plan.json'
import schema from '../contracts/e8/pilot-archive.schema.json'
import original from '../examples/e8/pilot-handoff.json?raw'
import { canonical, sha } from './digest'
import { LanguageSwitch, useI18n } from './i18n'
import { archiveCopy, type ArchiveChoice, type ArchiveCopy } from './i18n/archive'
import { handoffCopy } from './i18n/handoff'
import { save } from './workspace'
import { SourceLinks } from './SourceLinks'
import logo from './mark.svg'
import './contract.css'
import './kit.css'
import './archive.css'

const utf8 = new TextEncoder()
const encode = (value: unknown) => utf8.encode(JSON.stringify(value, null, 2) + '\n')
type Input = {
  source: ArchiveChoice | 'uploaded'
  bytes?: Uint8Array<ArrayBuffer>
  receipt?: Uint8Array
}
type Checked = Extract<ArchiveReport, { handoff: unknown }>
type Review = { input: Input; bytes: Uint8Array<ArrayBuffer>; report: ArchiveReport }

// Counterexamples deliberately rebuild a consistent manifest after a single change.
async function demo(source: ArchiveChoice) {
  if (source === 'blocked') {
    const doc = JSON.parse(original)
    doc.deviations[0].state = 'open'
    doc.deviations[0].resolution = null
    return createPilotArchive(encode(doc))
  }
  const bytes = await createPilotArchive(utf8.encode(original))
  if (source === 'sample') return bytes
  const doc = archiveSchema.parse(JSON.parse(new TextDecoder().decode(bytes)))
  const entry = (name: string) => doc.files.find((f) => f.name === name)!
  switch (source) {
    case 'missing':
      doc.files = doc.files.filter((f) => f.name !== 'engine.a2l')
      break
    case 'duplicate':
      doc.files.push(entry('winter.cdfx'))
      break
    case 'extra':
      doc.files.push({ name: 'other.txt', text: 'demo' })
      break
    case 'foreign': {
      const f = entry('handoff-records.json')
      f.text = f.text.replace('OrionCold', 'OrionElse')
      break
    }
    case 'report': {
      const f = entry('pilot-handoff-report.json')
      const altered = JSON.parse(f.text)
      altered.recovery.rtoSeconds++
      f.text = JSON.stringify(altered, null, 2) + '\n'
      break
    }
  }
  doc.manifest = await Promise.all(
    doc.files.map(async ({ name, text }) => ({
      name,
      size: utf8.encode(text).length,
      sha256: await sha(text),
    })),
  )
  doc.manifestSha256 = await sha(canonical(doc.manifest))
  return encode(doc)
}

async function review(input: Input): Promise<Review> {
  const bytes = input.source === 'uploaded' ? input.bytes! : await demo(input.source)
  return { input, bytes, report: await readPilotArchive(bytes, input.receipt) }
}

function Inventory({ t, r }: { t: ArchiveCopy; r: Checked }) {
  const groups = [
    [t.groups.order, 0, 6],
    [t.groups.kit, 6, 8],
    [t.groups.handoff, 8, 12],
  ] as const
  return (
    <section className="card arc-inventory" aria-label={t.inventory}>
      <h2>
        <ListChecks />
        {t.inventory}
        <code>{r.profile}</code>
      </h2>
      {groups.map(([label, from, to]) => (
        <div key={from}>
          <h3>
            {label}
            <span>{to - from}</span>
          </h3>
          {r.files.slice(from, to).map((f) => (
            <details key={f.name}>
              <summary>
                <FileText />
                <span>{f.name}</span>
                <code>{f.size} B</code>
                <Check />
              </summary>
              <p>
                SHA-256 · <code>{f.sha256}</code>
              </p>
            </details>
          ))}
        </div>
      ))}
    </section>
  )
}

function Decision({ t, r }: { t: ArchiveCopy; r: Checked }) {
  const { language } = useI18n()
  const h = r.handoff
  const c = plan.context
  const result = h.recovery
  return (
    <section className="card arc-decision" aria-label={t.summary}>
      <h2>
        <ClipboardCheck />
        {t.summary}
      </h2>
      <dl>
        {(
          [
            [t.project, c.projectId],
            [t.header, c.orderId + ' v' + c.orderVersion],
            [t.target, c.source + ' → ' + c.target],
            [t.run, result?.drillId ?? '—'],
            ['RTO', result ? result.rtoSeconds + ' s / ' + h.targets.rtoSeconds + ' s' : '—'],
            ['RPO', result ? result.rpoSeconds + ' s / ' + h.targets.rpoSeconds + ' s' : '—'],
          ] as const
        ).map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {h.findings.length > 0 && (
        <div className="kit-issues">
          <b>{t.issues.BLOCKED}</b>
          <ul>
            {h.findings.map((f) => (
              <li key={f.code + f.field + f.item}>
                <code>
                  {f.item} {f.code}
                </code>{' '}
                {handoffCopy[language].issues[f.code]}
              </li>
            ))}
          </ul>
        </div>
      )}
      <button onClick={() => save('pilot-handoff-report.json', encode(h))}>
        <Download />
        {t.replay}
      </button>
    </section>
  )
}

function Outcome({ t, value }: { t: ArchiveCopy; value: Review }) {
  const { report: r, input, bytes } = value
  const source = input.source
  if (!('handoff' in r)) {
    const { code, file } = r.issue
    return (
      <section className="arc-stop" role="alert">
        <CircleAlert />
        <div>
          <h2>{t.failed}</h2>
          <code>
            {code}
            {file && ' · ' + file}
          </code>
          <p>{file === 'pilot-archive.sha256' ? t.receiptInvalid : t.issues[code]}</p>
          {source === 'report' && code === 'REPORT' && <p>{t.report}</p>}
          {source === 'foreign' && code === 'SOURCE' && <p>{t.foreign}</p>}
        </div>
      </section>
    )
  }
  return (
    <>
      <section role="status" className={'kit-status' + (r.ok ? '' : ' kit-warn')}>
        <div>
          {r.ok ? <CircleCheck /> : <CircleAlert />}
          <div>
            <strong>{r.ok ? t.ok : t.blocked}</strong>
            <p>{t.subtitle}</p>
          </div>
        </div>
        <div>
          <span>{t.files}</span>
          <b>
            {r.complete}/{r.required}
          </b>
        </div>
        <div>
          <span>{t.pairs}</span>
          <b>{r.handoff.kitPairs}/7</b>
        </div>
        <div>
          <span>{t.items}</span>
          <b>
            {r.handoff.complete}/{r.handoff.required}
          </b>
        </div>
      </section>
      <div className="arc-layout">
        <Inventory t={t} r={r} />
        <div>
          <Decision t={t} r={r} />
          <section className="card arc-proofs">
            <h2>
              <ShieldCheck />
              {t.sha}
            </h2>
            <p className={r.receiptMatched ? 'arc-match' : ''}>
              {t.receipt} · <strong>{r.receiptMatched ? t.matched : t.unverified}</strong>
            </p>
            <p>{r.receiptMatched ? t.bound : t.optional}</p>
            <details>
              <summary>SHA-256</summary>
              <dl className="kit-meta">
                {(
                  [
                    [r.profile, r.inputSha256],
                    [t.manifest, r.manifestSha256],
                    [t.plan, r.planSha256],
                  ] as const
                ).map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>
                      <code>{v}</code>
                    </dd>
                  </div>
                ))}
              </dl>
            </details>
          </section>
        </div>
      </div>
      <div className="kit-actions kit-downloads">
        {source !== 'uploaded' && (
          <button
            onClick={() => save(r.ok ? 'pilot-archive.json' : 'pilot-archive-blocked.json', bytes)}
          >
            <FileArchive />
            {t.save}
          </button>
        )}
        <button
          className="primary"
          onClick={() => save('pilot-archive-report.json', encode({ version: 1, ...r }))}
        >
          <Download />
          {t.protocol}
        </button>
      </div>
    </>
  )
}

export default function ArchiveGuide() {
  const { language, tr, linkTo } = useI18n()
  const t = archiveCopy[language]
  const [input, show] = useState<Input>({ source: 'sample' })
  const [reading, busy] = useState(false)
  const [result, set] = useState<Review>()
  const archive = useRef<HTMLInputElement>(null)
  const receipt = useRef<HTMLInputElement>(null)
  useEffect(() => {
    let active = true
    void review(input).then(
      (r) => {
        if (active) set(r)
      },
      () => {
        if (active)
          set({
            input,
            bytes: new Uint8Array(),
            report: {
              ok: false,
              purpose: 'rehearsal-only',
              operatingApproval: null,
              license: null,
              independentSignature: null,
              issue: { code: 'REPLAY' },
            },
          })
      },
    )
    return () => {
      active = false
    }
  }, [input])
  async function open(file: File, isReceipt: boolean) {
    busy(true)
    let bytes = new Uint8Array()
    try {
      if (file.size > 0 && file.size <= (isReceipt ? maxReceiptBytes : maxBytes))
        bytes = new Uint8Array(await file.arrayBuffer())
    } catch {
      bytes = new Uint8Array()
    }
    show(
      isReceipt
        ? { ...input, receipt: bytes }
        : { source: 'uploaded', bytes, receipt: input.receipt },
    )
    busy(false)
  }
  return (
    <main className="contract-guide kit-guide arc-guide">
      <div className="demo-mast">
        <img src={logo} alt="" />
        SolveEtCalibra
        <LanguageSwitch />
        <WorkshopLink />
        <a href={linkTo('./?contract=e8')}>
          <ArrowLeft />
          {tr('Pilotübergabe')}
        </a>
      </div>
      <div className="kit-hero">
        <span>
          <FileArchive />
          E8 · {t.badge}
        </span>
        <h1>{tr('Pilotarchiv')}</h1>
        <p>{t.intro}</p>
      </div>
      <div className="kit-toolbar">
        <label>
          {t.data}
          <select
            value={input.source}
            disabled={reading}
            onChange={(e) =>
              show({ source: e.target.value as ArchiveChoice, receipt: input.receipt })
            }
          >
            {(Object.keys(t.choices) as ArchiveChoice[]).map((k) => (
              <option key={k} value={k}>
                {t.choices[k]}
              </option>
            ))}
            {input.source === 'uploaded' && <option value="uploaded">{t.uploaded}</option>}
          </select>
        </label>
        {(
          [
            [archive, t.open, '.json,application/json', false],
            [receipt, t.compare, '.sha256,text/plain', true],
          ] as const
        ).map(([ref, label, accept, isReceipt]) => (
          <div key={accept}>
            <input
              ref={ref}
              type="file"
              hidden
              disabled={reading}
              aria-label={label}
              accept={accept}
              onChange={(e) => {
                const f = e.currentTarget.files?.[0]
                e.currentTarget.value = ''
                if (f) void open(f, isReceipt)
              }}
            />
            <button
              disabled={reading}
              className={isReceipt ? '' : 'primary'}
              onClick={() => ref.current?.click()}
            >
              {isReceipt ? <Fingerprint /> : <FileUp />}
              {label}
            </button>
          </div>
        ))}
      </div>
      {input.receipt && (
        <div className="arc-bound">
          <span>{t.reloading}</span>
          <button disabled={reading} onClick={() => show({ ...input, receipt: undefined })}>
            <X />
            {t.remove}
          </button>
        </div>
      )}
      {reading || !result || result.input !== input ? (
        <p>{t.checking}</p>
      ) : (
        <Outcome t={t} value={result} />
      )}
      <section className="card kit-more">
        <details>
          <summary>{t.details}</summary>
          <div className="kit-actions">
            <button onClick={() => save('archive-plan.json', encode(plan))}>
              <Download />
              {t.plan}
            </button>
            <button onClick={() => save('pilot-archive.schema.json', encode(schema))}>
              <Download />
              {t.schema}
            </button>
          </div>
          <pre>
            npm run --silent check:archive -- pilot-archive.json
            {input.receipt ? ' pilot-archive.sha256' : ''}
          </pre>
        </details>
      </section>
      <div className="kit-footer">{t.privacy}</div>
      <SourceLinks />
    </main>
  )
}
