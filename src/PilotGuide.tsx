import { WorkshopLink } from './WorkshopLink'
import { ActionButton } from './ActionButton'
import { useEffect, useState } from 'react'
import {
  ArrowRight,
  ArrowLeft,
  Check,
  ClipboardList,
  Clock3,
  Columns2,
  Download,
  FileText,
  FlaskConical,
  Layers3,
  Users,
} from 'lucide-react'
import {
  causes,
  deckSha256,
  entrySchema,
  reasons,
  runSchema,
  stands,
  submit,
  tasksFor,
  trialCode,
  vehicles,
  type Entry,
  type Run,
  type Submission,
  type Task,
  type Team,
} from '../contracts/e7/pilot-cases'
import { LanguageSwitch, useI18n } from './i18n'
import { pilotCopy, type PilotCopy } from './i18n/pilot'
import { SourceLinks } from './SourceLinks'
import { PilotResults } from './PilotResults'
import { save } from './workspace'
import logo from './mark.svg'
import './contract.css'
import './pilot.css'

const storageKey = 'SolveEtCalibra.pilot.v1'
const teams = ['north', 'south'] as const
const assignment = (run: Run) => tasksFor(run.team)[run.entries.length]!
function restore() {
  let value: string | null
  try {
    value = sessionStorage.getItem(storageKey)
  } catch {
    return null
  }
  if (!value) return null
  try {
    return runSchema.parse(JSON.parse(value))
  } catch {
    return 'invalid' as const
  }
}
function Overview({
  t,
  start,
  review,
}: {
  t: PilotCopy
  start: (r: Run) => void
  review: () => void
}) {
  const [team, pick] = useState<Team>('north')
  const [trial, code] = useState('TRIAL-01')
  return (
    <>
      <div className="pt-title">
        <h1>{t.heading}</h1>
        <p>{t.intro}</p>
      </div>
      <div className="pt-grid">
        <section className="card pt-plan">
          <h2>
            <Layers3 />
            {t.plan}
          </h2>
          <p>{t.separate}</p>
          <div className="pt-map">
            {teams.map((k) => (
              <div key={k} className={k === team ? 'chosen' : ''}>
                <strong>{t[k]}</strong>
                <div>
                  {tasksFor(k).map((a, i) => (
                    <span
                      key={a.id}
                      className={a.method}
                      title={t[a.method]}
                      aria-label={t.case + ' ' + (i + 1) + ' · ' + t[a.method]}
                    >
                      {i + 1}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="pt-legend">
            <div>
              <FileText />
              <strong>{t.baseline}</strong>
              <p>{t.baselineHelp}</p>
            </div>
            <div>
              <Columns2 />
              <strong>{t.solve}</strong>
              <p>{t.solveHelp}</p>
            </div>
          </div>
          <p className="pt-note">
            <Clock3 />
            {t.times}
          </p>
        </section>
        <section className="card pt-side">
          <h2>
            <Users />
            {t.begin}
          </h2>
          <div className="pt-options" role="group" aria-label={t.team}>
            {teams.map((k) => (
              <button type="button" key={k} aria-pressed={team === k} onClick={() => pick(k)}>
                {t[k]}
              </button>
            ))}
          </div>
          <label>
            {t.trial}
            <input
              required
              maxLength={24}
              autoComplete="off"
              spellCheck={false}
              value={trial}
              onChange={(e) => code(e.target.value.toUpperCase())}
            />
          </label>
          <small>{t.codeHelp}</small>
          <ActionButton
            why={'trial'}
            className="primary"
            disabled={!trialCode.safeParse(trial).success}
            onClick={() => start({ deckSha256, team, trial, entries: [], openedAt: Date.now() })}
          >
            {t.start}
            <ArrowRight />
          </ActionButton>
        </section>
      </div>
      <section className="card pt-review">
        <div>
          <h2>{t.review}</h2>
          <p>{t.reviewHint}</p>
        </div>
        <button onClick={review}>
          <ClipboardList />
          {t.review}
        </button>
      </section>
    </>
  )
}

function Clock({ start, t }: { start: number; t: PilotCopy }) {
  const [now, tick] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  const elapsed = Math.max(0, Math.floor((now - start) / 1000))
  return (
    <span className="pt-clock" aria-label={t.duration}>
      <Clock3 />
      {String(Math.floor(elapsed / 60)).padStart(2, '0')}:{String(elapsed % 60).padStart(2, '0')}
    </span>
  )
}

function Evidence({ task, sideBySide, t }: { task: Task; sideBySide: boolean; t: PilotCopy }) {
  const [view, setView] = useState<'record' | 'delivery'>('record')
  const { record: a, delivery: b } = task
  const fields = [
    [t.project, a.project, b.project],
    [t.software, a.software, b.software],
    ['RXSWIN', a.rxswin, b.rxswin],
    [t.import, a.importId + ' · v' + a.version, b.importId + ' · v' + b.version],
    [t.axes, a.axes.join(' → '), b.axes.join(' → ')],
    [t.rpm, a.rpm + ' rpm', b.rpm + ' rpm'],
    [t.raw, a.modeRaw, b.modeRaw],
    [t.text, a.modeLabel, b.modeLabel],
  ] as const
  return (
    <section className="card pt-evidence">
      <div className="pt-head">
        <h2>
          <FileText />
          {task.orderId}
        </h2>
        <span>
          {t.now} · <b>{task.asOf}</b>
        </span>
      </div>
      <p>{t.instruction}</p>
      {!sideBySide && (
        <div className="pt-options">
          {(['record', 'delivery'] as const).map((slot) => (
            <button key={slot} aria-pressed={slot === view} onClick={() => setView(slot)}>
              {t[slot]}
            </button>
          ))}
        </div>
      )}
      <table>
        <thead>
          <tr>
            <th>ECM_01</th>
            {(sideBySide || view === 'record') && <th>{t.record}</th>}
            {(sideBySide || view === 'delivery') && <th>{t.delivery}</th>}
          </tr>
        </thead>
        <tbody>
          {fields.map(([name, one, two]) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              {(sideBySide || view === 'record') && <td>{one}</td>}
              {(sideBySide || view === 'delivery') && <td>{two}</td>}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="pt-ref">
        <div>
          <small>{t.revision}</small>
          <strong>{task.revision}</strong>
        </div>
        <div>
          <small>{t.receipt}</small>
          <strong>{task.reportId}</strong>
        </div>
        <div>
          <small>{t.withdrawal}</small>
          <strong>{task.withdrawnAt}</strong>
        </div>
      </div>
      <h2>{t.plm}</h2>
      <table>
        <thead>
          <tr>
            <th>{t.vehicle}</th>
            <th>{t.stand}</th>
            <th>{t.revision}</th>
            <th>{t.receipt}</th>
          </tr>
        </thead>
        <tbody>
          {task.fleet.map((v) => (
            <tr key={v.vehicle}>
              <th scope="row">{v.vehicle}</th>
              <td>{v.stand}</td>
              <td>{v.revision}</td>
              <td>{v.reportId}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

function Form({ t, run, record }: { t: PilotCopy; run: Run; record: (row: Entry) => void }) {
  const { id, method } = assignment(run)
  const [choice, choose] = useState<'accept' | 'stop' | 'abort'>()
  const [stand, setStand] = useState<string>()
  const [scope, setScope] = useState<string[]>([])
  const [why, reason] = useState('')
  const [invalid, fail] = useState(false)
  const abort = choice === 'abort'
  return (
    <form
      className="card pt-side"
      onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        const elapsedMs = Date.now() - run.openedAt!
        const row = entrySchema.safeParse({
          id,
          method,
          elapsedMs,
          ...Object.fromEntries([...data].map(([key, v]) => [key, Number(v)])),
          response: abort
            ? { kind: 'abort', cause: why }
            : {
                kind: 'decision',
                decision: choice,
                stand,
                vehicles: scope.toSorted(),
                reason: choice === 'accept' ? 'none' : why,
              },
        })
        if (!row.success || row.data.waitSeconds * 1000 > elapsedMs) {
          fail(true)
          return
        }
        record(row.data)
      }}
    >
      <h2>
        <ClipboardList />
        {t.answer}
      </h2>
      <fieldset>
        <legend>{t.stand}</legend>
        <div className="pt-options">
          {stands.map((v) => (
            <button
              type="button"
              key={v}
              disabled={abort}
              aria-pressed={stand === v}
              onClick={() => setStand(v)}
            >
              {v}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>{t.vehicles}</legend>
        <div className="pt-options">
          {vehicles.map((v) => (
            <button
              key={v}
              aria-label={t.vehicle + ' ' + v}
              type="button"
              disabled={abort}
              aria-pressed={scope.includes(v)}
              onClick={() =>
                setScope(scope.includes(v) ? scope.filter((x) => x !== v) : [...scope, v])
              }
            >
              {scope.includes(v) && <Check />}
              {v}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>{t.decision}</legend>
        <div className="pt-options">
          {(['accept', 'stop', 'abort'] as const).map((v) => (
            <button
              type="button"
              key={v}
              aria-pressed={choice === v}
              onClick={() => {
                choose(v)
                reason('')
                fail(false)
              }}
            >
              {t[v]}
            </button>
          ))}
        </div>
      </fieldset>
      {(abort || choice === 'stop') && (
        <label>
          {abort ? t.cause : t.reason}
          <select required value={why} onChange={(e) => reason(e.target.value)}>
            <option value="">{t.choose}</option>
            {(abort ? causes : reasons.filter((k) => k !== 'none')).map((v) => (
              <option key={v} value={v}>
                {t[v]}
              </option>
            ))}
          </select>
        </label>
      )}
      <details className="pt-effort" open>
        <summary>{t.effort}</summary>
        <div>
          {(['setupSeconds', 'waitSeconds', 'questions', 'manual'] as const).map((k) => (
            <label key={k}>
              {t[k]}
              <input
                required
                type="number"
                step={1}
                min={0}
                max={k.endsWith('Seconds') ? 86400 : 9999}
                defaultValue={0}
                name={k}
              />
            </label>
          ))}
        </div>
        <small>{t.effortNote}</small>
      </details>
      {invalid && <p role="alert">{t.invalid}</p>}
      <ActionButton
        why="decision"
        type="submit"
        className="primary"
        disabled={!choice || (!abort && (!stand || !scope.length)) || (choice !== 'accept' && !why)}
      >
        {abort ? t.recordAbort : t.recordDecision}
        <ArrowRight />
      </ActionButton>
    </form>
  )
}

function Break({
  run,
  t,
  next,
  reset,
}: {
  run: Run
  t: PilotCopy
  next: () => void
  reset: () => void
}) {
  const done = run.entries.length === 12
  const [file, setFile] = useState<Submission>()
  const [failed, fail] = useState(false)
  async function download() {
    try {
      const doc = file ?? (await submit(run.team, run.trial, run.entries))
      save(
        'pilot-' + run.trial + '-' + run.team + '.json',
        new TextEncoder().encode(JSON.stringify(doc, null, 2) + '\n'),
      )
      setFile(doc)
    } catch {
      fail(true)
    }
  }
  return (
    <section className="card pt-break">
      <h2>
        <ClipboardList />
        {done ? t.done : t.ready}
      </h2>
      <p>
        {t.recorded} · {run.entries.length}/12　{t.aborted} ·{' '}
        {run.entries.filter((e) => e.response.kind === 'abort').length}
      </p>
      <p>{file ? t.saved : t.closing}</p>
      {!done ? (
        <button className="primary" onClick={next}>
          {t.next}
          <ArrowRight />
        </button>
      ) : (
        <>
          <button className="primary" onClick={download}>
            <Download />
            {t.save}
          </button>
          {file && (
            <button onClick={reset}>
              <ArrowLeft />
              {t.reset}
            </button>
          )}
          {failed && <p role="alert">{t.invalid}</p>}
        </>
      )}
    </section>
  )
}

export default function PilotGuide() {
  const { language, tr, linkTo } = useI18n()
  const t = pilotCopy[language]
  const [value, set] = useState(restore)
  const [review, showReview] = useState(false)
  const [volatile, warn] = useState(false)
  const run = value === 'invalid' ? null : value
  function update(next: Run | null) {
    try {
      if (next) sessionStorage.setItem(storageKey, JSON.stringify(next))
      else sessionStorage.removeItem(storageKey)
    } catch {
      warn(true)
    }
    set(next)
    window.scrollTo(0, 0)
  }
  return (
    <main className="contract-guide pt-guide">
      <div className="demo-mast">
        <img src={logo} alt="" />
        SolveEtCalibra
        <LanguageSwitch />
        <WorkshopLink />
        {!run && !review && (
          <a href={linkTo('./?contract=e7&trace=1')}>
            <ArrowLeft />
            {tr('Ein Auftrag, zwei Fahrzeugstände')}
          </a>
        )}
      </div>
      <div className="pt-eyebrow">
        <FlaskConical /> E7 · {tr('Pilotversuch')} · {t.synthetic}
      </div>
      {volatile && <p role="alert">{t.volatile}</p>}
      {value === 'invalid' ? (
        <p role="alert">{t.restore}</p>
      ) : run ? (
        <>
          <div className="pt-running">
            <h1>
              {t[run.team]} · {run.trial}
            </h1>
            <span>
              {t.progress} · {run.entries.length}/12
            </span>
          </div>
          <progress max={12} value={run.entries.length} aria-label={t.progress} />
          {run.openedAt !== null ? (
            <>
              <div className="pt-bar">
                <strong>
                  {t.case} {run.entries.length + 1} · {assignment(run).id}
                </strong>{' '}
                <span>{t[assignment(run).method]}</span>
                <Clock start={run.openedAt} t={t} />
              </div>
              <div className="pt-grid">
                <Evidence
                  task={assignment(run).task}
                  sideBySide={assignment(run).method === 'solve'}
                  t={t}
                />
                <Form
                  t={t}
                  run={run}
                  record={(row) =>
                    update({ ...run, openedAt: null, entries: [...run.entries, row] })
                  }
                />
              </div>
            </>
          ) : (
            <Break
              t={t}
              run={run}
              next={() => update({ ...run, openedAt: Date.now() })}
              reset={() => update(null)}
            />
          )}
        </>
      ) : review ? (
        <PilotResults t={t} back={() => showReview(false)} />
      ) : (
        <Overview t={t} start={update} review={() => showReview(true)} />
      )}
      <p className="contract-note">{t.privacy}</p>
      {!run && !review && (
        <div className="source-links">
          <a href={linkTo('./?contract=e7&kit=1')}>{tr('Qualifizierungsvorlagen')}</a>
        </div>
      )}
      <SourceLinks />
    </main>
  )
}
