import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import {
  ArrowUpRight,
  BookOpen,
  Check,
  ClipboardList,
  Download,
  FileText,
  Flag,
  Footprints,
  MessageSquare,
  Play,
  Printer,
  Square,
  Timer,
  Upload,
  UserRound,
  X,
} from 'lucide-react'
import { LanguageSwitch, useI18n } from '../i18n'
import { SourceLinks } from '../SourceLinks'
import { save } from '../workspace'
import mark from '../mark.svg'
import { text, type Copy } from './copy'
import { readRoute } from './route'
import {
  assessment,
  bookSchema,
  browsers,
  decisions,
  decodeBook,
  emptyBook,
  markers,
  maxBytes,
  maxEvents,
  methods,
  report,
  scopes,
  type Book,
  type Mark,
  type Session,
} from './study'
import './first-use.css'

const revision = import.meta.env.VITE_SOURCE_URL?.match(/\/tree\/([0-9a-f]{40})$/)?.[1] ?? 'local'
const external = { target: '_blank', rel: 'noopener noreferrer' }
function clock(ms: number) {
  const s = Math.floor(ms / 1000)
  return [Math.floor(s / 60), s % 60].map((n) => String(n).padStart(2, '0')).join(':')
}
const icons = { evidence: Flag, detour: Footprints, product: BookOpen, prompt: MessageSquare }
const labels = {
  evidence: 'first',
  detour: 'detour',
  product: 'product',
  prompt: 'assisted',
} as const
const useCopy = () => text[useI18n().language]

function Brief() {
  const { language, tr } = useI18n()
  const t = text[language]
  return (
    <article className="fu-card fu-task">
      <p className="fu-kicker">
        <FileText />
        CR-291
      </p>
      <h1>{t.task}</h1>
      <p className="fu-prompt">{t.prompt}</p>
      <div className="fu-actions">
        <a className="fu-start" href={'./?lang=' + language} {...external}>
          {t.workspace}
          <ArrowUpRight />
          <span className="sr-only">{tr('Öffnet in einem neuen Tab')}</span>
        </a>
        <button onClick={() => window.print()}>
          <Printer />
          {t.print}
        </button>
      </div>
    </article>
  )
}

type Setup = Pick<Session, 'id' | 'revision' | 'confirmed' | 'language' | 'browser' | 'input'>
type Running = {
  setup: Setup
  start: number
  events: Mark[]
  end?: { elapsed: number; outcome: Session['outcome'] }
}

function Timeline({ events }: { events: Mark[] }) {
  const t = useCopy()
  return (
    <ol className="fu-list" aria-label={t.events}>
      {events.map((event, i) => (
        <li key={i}>
          <time>{clock(event.ms)}</time>
          {t[labels[event.kind]]}
        </li>
      ))}
    </ol>
  )
}

function Recording({ session, onChange }: { session: Running; onChange: (s: Running) => void }) {
  const t = useCopy()
  const [now, setNow] = useState(0)
  const { start, events } = session
  const elapsed = () => Math.floor(performance.now() - start)
  useEffect(() => {
    const id = setInterval(() => setNow(Math.floor(performance.now() - start)), 250)
    return () => clearInterval(id)
  }, [start])
  const finish = (outcome: Session['outcome']) =>
    onChange({ ...session, end: { elapsed: elapsed(), outcome } })
  const last = events.at(-1)
  return (
    <>
      <div className="fu-clock">
        <span>
          <Timer />
          {t.clock}
        </span>
        <strong role="timer">{clock(now)}</strong>
      </div>
      <p>{t.markHelp}</p>
      <div className="fu-fields">
        {markers.map((kind) => {
          const Icon = icons[kind]
          return (
            <button
              key={kind}
              disabled={
                events.length >= maxEvents ||
                (kind === 'evidence' && events.some((e) => e.kind === 'evidence'))
              }
              onClick={() => onChange({ ...session, events: [...events, { kind, ms: elapsed() }] })}
            >
              <Icon />
              {t[labels[kind]]}
            </button>
          )
        })}
      </div>
      <div className="fu-actions">
        <button className="primary" onClick={() => finish('answer')}>
          <Square />
          {t.answer}
        </button>
        <button onClick={() => finish('abort')}>
          <X />
          {t.abort}
        </button>
      </div>
      <p role="status">
        {last ? events.length + ' · ' + t[labels[last.kind]] + ' · ' + clock(last.ms) : t.empty}
      </p>
      {events.length >= maxEvents && <p role="alert">{t.markersFull}</p>}
      <Timeline events={events} />
    </>
  )
}

function Review({
  session,
  book,
  onSave,
}: {
  session: Running
  book: Book
  onSave: (book: Book) => void
}) {
  const t = useCopy()
  const { setup, events, end } = session
  const [error, setError] = useState(false)
  const [decision, setDecision] = useState('')
  if (!end) return null
  const help = events.some((m) => m.kind === 'product' || m.kind === 'prompt')
  function finish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const answers = Object.fromEntries(new FormData(event.currentTarget))
    const row = { ...setup, events, ...end, help: '', reason: '', ...answers }
    const result = bookSchema.safeParse({ ...book, sessions: [...book.sessions, row] })
    if (!result.success) return setError(true)
    onSave(result.data)
  }
  const note = (name: 'path' | 'finding' | 'help' | 'reason') => (
    <label>
      {t[name]}
      <textarea name={name} maxLength={600} required rows={2} />
    </label>
  )
  return (
    <form className="fu-stack" onSubmit={finish}>
      <div className="fu-note">
        <strong>
          {end.outcome === 'abort' ? t.aborted : t.answer} · {clock(end.elapsed)}
        </strong>
        <Timeline events={events} />
        {!events.some((e) => e.kind === 'evidence') && <p>{t.noEvidence}</p>}
      </div>
      <p>{t.guidance}</p>
      <div className="fu-fields">
        <label>
          {t.scope}
          <select name="scope" required defaultValue="">
            <option value="" disabled>
              {t.select}
            </option>
            {scopes.map((s) => (
              <option key={s} value={s}>
                {s === 'none' ? t.none : s.split('').join(' + ')}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t.reverse}
          <select name="reverse" required defaultValue="">
            <option value="" disabled>
              {t.select}
            </option>
            <option value="B">B</option>
            <option value="C">C</option>
            <option value="missing">{t.missing}</option>
          </select>
        </label>
      </div>
      <label>
        {t.history}
        <select
          name="decision"
          required
          value={decision}
          onChange={(event) => setDecision(event.target.value)}
        >
          <option value="" disabled>
            {t.select}
          </option>
          {decisions.map((s) => (
            <option key={s} value={s}>
              {t[s]}
            </option>
          ))}
        </select>
      </label>
      {decision.startsWith('release') && <p role="alert">{t.stopHelp}</p>}
      {note('path')}
      {note('finding')}
      {help && note('help')}
      {end.outcome === 'abort' && note('reason')}
      <p>{t.immutable}</p>
      {error && <p role="alert">{t.error}</p>}
      <button className="primary">
        <Check />
        {t.record}
      </button>
    </form>
  )
}

function Row({ row }: { row: Session }) {
  const t = useCopy()
  const a = assessment(row)
  return (
    <details>
      <summary>
        {row.id} · {clock(row.elapsed)} ·{' '}
        {a.falseRelease ? t.stop : a.aborted ? t.aborted : a.independent ? t.independent : t.failed}
      </summary>
      <p>
        {row.language.toUpperCase()} · {row.browser === 'other' ? t.other : row.browser} ·{' '}
        {t[row.input]}
      </p>
      <Timeline events={row.events} />
      <dl>
        {[
          [t.scope, row.scope === 'none' ? t.none : row.scope],
          [t.reverse, row.reverse === 'missing' ? t.missing : row.reverse],
          [t.history, t[row.decision]],
          [t.path, row.path],
          [t.finding, row.finding],
          [t.help, row.help],
          [t.reason, row.reason],
        ].map(
          ([label, value]) =>
            value && (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ),
        )}
      </dl>
    </details>
  )
}

function Summary({ book }: { book: Book }) {
  const t = useCopy()
  const result = report(book)
  const stats = [
    [t.independent, result.independent],
    [t.product, result.product],
    [t.assisted, result.moderated],
    [t.detours, result.detours],
    [t.withdrawals, result.aborted],
    [t.errors, result.falseReleases],
  ] as const
  return (
    <section className="fu-card fu-stats">
      <h2>
        <ClipboardList />
        {t.study}
      </h2>
      <div className="fu-progress">
        <strong>{t.progress}</strong>
        <b>{result.count} / 5</b>
      </div>
      <div className="fu-bars" aria-hidden="true">
        {Array.from({ length: 5 }, (_, i) => (
          <span key={i} data-filled={i < result.count} />
        ))}
      </div>
      <dl>
        {stats.map(([label, n]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{n}</dd>
          </div>
        ))}
      </dl>
      <div role="status" className={'fu-result ' + result.status}>
        {t[result.status]}
      </div>
      <p>
        {t.rule} {t.stopHelp}
      </p>
      {result.count > 0 && <p>{t.indication}</p>}
    </section>
  )
}

function Observer() {
  const { language, tr } = useI18n()
  const t = text[language]
  const [book, setBook] = useState<Book>(() => emptyBook(revision))
  const [running, setRunning] = useState<Running>()
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<keyof Pick<Copy, 'loaded' | 'readError' | 'resaved'>>()
  const [brief, setBrief] = useState(language)
  const chooser = useRef<HTMLInputElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const last = book.sessions.length
  const next = 'P' + (last + 1)
  const field = book.mode === 'field'
  useEffect(() => {
    if (!running && !dirty) return
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [!!running, dirty])
  const stage = running?.end ? 'review' : running ? 'live' : 'setup'
  useLayoutEffect(() => {
    if (stage !== 'setup' || last) heading.current?.focus()
  }, [stage, last])
  function begin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy || running || last >= 5) return
    const input = new FormData(e.currentTarget)
    const setup: Setup = {
      id: next,
      revision,
      language: brief,
      confirmed: input.has('confirmed'),
      browser: input.get('browser') as Session['browser'],
      input: input.get('input') as Session['input'],
    }
    setMessage(undefined)
    setRunning({ setup, events: [], start: performance.now() })
  }
  function complete(updated: Book) {
    setBook(updated)
    setRunning(undefined)
    setDirty(true)
  }
  async function load(file: File) {
    if (busy || running || last) return
    setBusy(true)
    setMessage(undefined)
    try {
      if (file.size > maxBytes) throw Error()
      const restored = decodeBook(new Uint8Array(await file.arrayBuffer()), revision)
      if (!restored || !restored.sessions.length) throw Error()
      setBook(restored)
      setMessage('loaded')
    } catch {
      setMessage('readError')
    } finally {
      setBusy(false)
    }
  }
  function download(summary: boolean) {
    const name = [
      'SolveEtCalibra-first-use',
      book.mode,
      summary ? 'summary' : 'record',
      revision.slice(0, 8),
      last,
    ].join('-')
    save(
      name + '.json',
      new TextEncoder().encode(JSON.stringify(summary ? report(book) : book, null, 2) + '\n'),
    )
    if (!summary) {
      setDirty(false)
      setMessage('resaved')
    }
  }
  return (
    <>
      <div className="fu-intro">
        <div>
          <p className="fu-kicker">{t.moderator} · UX.06</p>
          <h1>{t.heading}</h1>
          <p>{t.intro}</p>
        </div>
        <a className="fu-open" {...external} href={'./?first-use=task&lang=' + brief}>
          <FileText />
          {t.openTask}
          <ArrowUpRight />
          <span className="sr-only">{tr('Öffnet in einem neuen Tab')}</span>
        </a>
      </div>
      <div className="fu-grid">
        <div className="fu-stack">
          <section className="fu-card fu-stack">
            <div className="fu-section">
              <h2 ref={heading} tabIndex={-1}>
                <UserRound />
                {last === 5 ? t.done : t.stage + ' ' + next + ' · ' + t[stage]}
              </h2>
              <span>{field ? t.field : t.trial}</span>
            </div>
            {running ? (
              running.end ? (
                <Review session={running} book={book} onSave={complete} />
              ) : (
                <Recording session={running} onChange={setRunning} />
              )
            ) : last < 5 ? (
              <form className="fu-stack" key={last} onSubmit={begin}>
                <div className="fu-fields">
                  <label>
                    {t.mode}
                    <select
                      value={book.mode}
                      disabled={last > 0 || busy}
                      onChange={(e) =>
                        setBook({
                          ...book,
                          mode: e.target.value === 'field' ? 'field' : 'practice',
                        })
                      }
                    >
                      <option value="practice">{t.trial}</option>
                      <option value="field" disabled={revision === 'local'}>
                        {t.field}
                      </option>
                    </select>
                  </label>
                  <label>
                    {t.participant}
                    <select
                      value={brief}
                      onChange={(e) => setBrief(e.target.value === 'en' ? 'en' : 'de')}
                    >
                      <option value="de">{t.de}</option>
                      <option value="en">{t.en}</option>
                    </select>
                  </label>
                  <label>
                    {t.client}
                    <select name="browser" required defaultValue="">
                      <option disabled value="">
                        {t.select}
                      </option>
                      {browsers.map((b) => (
                        <option value={b} key={b}>
                          {b === 'other' ? t.other : b}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {t.input}
                    <select name="input" required defaultValue="">
                      <option disabled value="">
                        {t.select}
                      </option>
                      {methods.map((m) => (
                        <option value={m} key={m}>
                          {t[m]}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                {revision === 'local' && <p>{t.local}</p>}
                {field && (
                  <label className="fu-confirm">
                    <input name="confirmed" type="checkbox" required />
                    {t.consent}
                  </label>
                )}
                <div className="fu-note">
                  <strong>CR-291 · BENCH-02</strong>
                  <p lang={brief}>{text[brief].prompt}</p>
                </div>
                <p>{t.runHelp}</p>
                <button className="primary" disabled={busy}>
                  <Play />
                  {t.run}
                </button>
              </form>
            ) : null}
          </section>
          {last > 0 && (
            <section className="fu-card fu-history">
              <h2>
                <Footprints />
                {t.protocol}
              </h2>
              {book.sessions.map((s) => (
                <Row key={s.id} row={s} />
              ))}
            </section>
          )}
        </div>
        <div className="fu-stack">
          <Summary book={book} />
          <section className="fu-card fu-stack">
            <h2>
              <Download />
              {t.transfer}
            </h2>
            <p>{t.privacy}</p>
            {!last && !running && (
              <>
                <input
                  hidden
                  ref={chooser}
                  type="file"
                  accept=".json,application/json"
                  aria-label={t.restore}
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    e.target.value = ''
                    if (file) void load(file)
                  }}
                />
                <button disabled={busy} onClick={() => chooser.current?.click()}>
                  <Upload />
                  {t.restore}
                </button>
              </>
            )}
            {last > 0 && !running && (
              <>
                <button className={dirty ? 'primary' : ''} onClick={() => download(false)}>
                  <Download />
                  {t.backup}
                </button>
                <button onClick={() => download(true)}>
                  <FileText />
                  {t.summary}
                </button>
              </>
            )}
            {dirty && !running && <p role="status">{t.pending}</p>}
            {message && <p role={message === 'readError' ? 'alert' : 'status'}>{t[message]}</p>}
            <small>
              {t.version} · <code>{revision}</code>
            </small>
          </section>
        </div>
      </div>
    </>
  )
}

export default function FirstUse() {
  const screen = readRoute(new URL(location.href))
  const t = useCopy()
  return (
    <main className="fu">
      <header>
        <img src={mark} alt="" />
        SolveEtCalibra
        <LanguageSwitch />
      </header>
      {screen === 'task' ? (
        <Brief />
      ) : screen === 'observe' ? (
        <Observer />
      ) : (
        <div role="alert">
          <h1>{t.invalid}</h1>
        </div>
      )}
      <SourceLinks contract={false} />
    </main>
  )
}
