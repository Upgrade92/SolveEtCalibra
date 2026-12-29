import { ActionButton } from './ActionButton'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ArrowRightLeft,
  CarFront,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  Cpu,
  Download,
  FileText,
  FolderCheck,
  History,
  Paperclip,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react'
import source from '../examples/e8/pilot-archive.json?raw'
import receipt from '../examples/e8/pilot-archive.sha256?raw'
import logo from './mark.svg'
import vehicle from './project-vehicle.svg'
import { useI18n, LanguageSwitch } from './i18n'
import { guidedCopy, type TourCopy } from './i18n/guided-trace'
import { handoffCopy, type ItemID } from './i18n/handoff'
import { save, useDialog } from './workspace'
import { destinations } from './workspace-home'
import { SourceLinks } from './SourceLinks'
import {
  steps,
  evidenceNames,
  openTour,
  readPosition,
  positionUrl,
  returnMatches,
  type Position,
  type Step,
  type Tour,
  type EvidenceName,
} from './guided-trace'
import './guided-trace.css'

type Panel = { data: Tour; t: TourCopy; pos: Position; move: (next: Position) => void }
const stepNumber = (n: number) => String(n + 1).padStart(2, '0')
const day = (stamp: string) => stamp.slice(0, 10)
const point = (axes: { value: number; unit: string }[]) =>
  axes.map((a) => a.value + ' ' + a.unit).join(' · ')
const external = 'noopener noreferrer'

function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="gt-facts">
      {rows.map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function excerpt(data: Tour, name: EvidenceName, step: Step) {
  if (name === 'trace.json') {
    const { order, states, plm, decision, reports } = data.doc
    if (step === 'order') return { order }
    if (step === 'delta') return { states }
    if (step === 'vehicles') return { plm, decision }
    if (step === 'withdrawal') return { decision, reports }
  }
  if (name === 'change-plan.json' && step === 'withdrawal') {
    const { withdrawal } = JSON.parse(data.files[name].text)
    return { withdrawal }
  }
  if (name === 'pilot-archive.json') {
    const { manifest, manifestSha256 } = JSON.parse(data.files[name].text)
    return { manifestSha256, manifest }
  }
}

function Evidence({
  data,
  t,
  name,
  step,
  close,
}: {
  data: Tour
  t: TourCopy
  name: EvidenceName
  step: Step
  close: () => void
}) {
  const { dialog, initial } = useDialog<HTMLButtonElement>()
  const file = data.files[name]
  const preview = excerpt(data, name, step)
  return (
    <dialog ref={dialog} className="gt-proof" aria-labelledby="gt-filename" onCancel={close}>
      <div>
        <h2 id="gt-filename">
          <FileText />
          {name}
        </h2>
        <button className="icon" aria-label={t.close} ref={initial} onClick={close}>
          <X />
        </button>
      </div>
      <p>{t.full}</p>
      <code>{file.sha256}</code>
      <button onClick={() => save(name, new TextEncoder().encode(file.text))}>
        <Download />
        {t.download}
      </button>
      {preview && <p>{t.excerpt}</p>}
      <pre tabIndex={0} aria-label={preview ? t.excerpt : name}>
        {preview ? JSON.stringify(preview, null, 2) : file.text}
      </pre>
    </dialog>
  )
}

function vehicleStatus(t: TourCopy, status: Tour['release']['paths'][number]['status']) {
  return status === 'unaffected' ? t.unchanged : status === 'covered' ? t.covered : t.recheck
}

function Fleet({ data, t, pos, move }: Panel) {
  const { release, revoked } = data
  const later = pos.step === 'withdrawal'
  const report = later ? revoked : release
  const path = report.paths.find((v) => v.id === pos.vehicle)!
  const h = report.history
  return (
    <>
      <div className="gt-caption">
        <span>
          {later ? t.after : t.approved} · <bdi>{h.reportId}</bdi> · <time>{day(report.asOf)}</time>
        </span>
        <code>{report.forward.plmId}</code>
      </div>
      <div className="gt-fleet" role="group" aria-label={t.fleet}>
        {report.paths.map((v) => (
          <button
            key={v.id}
            aria-pressed={path.id === v.id}
            onClick={() => move({ ...pos, vehicle: v.id })}
          >
            <strong>
              <CarFront />
              {t.vehicle} {v.id}
            </strong>
            <span>
              {data.doc.build.xcu} · {v.companion}
            </span>
            <span>
              {v.stand} · {v.reportId}
            </span>
            <b className={v.status === 'recheck' ? 'gt-risk' : ''}>{vehicleStatus(t, v.status)}</b>
          </button>
        ))}
      </div>
      <section className="gt-reverse" aria-label={t.reverse}>
        <h3>
          <ArrowRightLeft />
          {t.reverse}
        </h3>
        <div>
          {[
            t.vehicle + ' ' + path.id,
            path.stand,
            path.reportId,
            ...(path.orderId ? [h.importId, path.orderId + ' v' + h.orderVersion, path.owner] : []),
          ].map((s, i) => (
            <span key={i}>
              {i > 0 && <ChevronRight aria-hidden="true" />}
              {s}
            </span>
          ))}
        </div>
        {path.orderId ? (
          <button
            onClick={() => move({ ...pos, step: 'order', back: later ? 'withdrawal' : 'vehicles' })}
          >
            {t.openOrder} {path.orderId}
            <ArrowRight />
          </button>
        ) : (
          <p>{t.baseline}</p>
        )}
      </section>
      <section className="gt-history" aria-label={t.history}>
        <h3>
          <History />
          {t.history}
        </h3>
        <div>
          {h.id} · {h.proofId} · {h.reviewer} · <time>{day(h.at)}</time> · {t.ago}
        </div>
      </section>
    </>
  )
}

function Content(props: Panel) {
  const { data, t, pos, move } = props
  const { language, format } = useI18n()
  const { release, archive, doc, form } = data
  const { order, build, exchange } = doc
  const { forward, history } = release
  const { handoff } = archive
  const drill = handoff.recovery!
  const observation = form.deviations[0]!
  switch (pos.step) {
    case 'order':
      return (
        <>
          {pos.back && (
            <button
              className="gt-jump"
              onClick={() => move({ step: pos.back!, vehicle: pos.vehicle, file: pos.file })}
            >
              <ArrowLeft />
              {t.returnTo} {pos.vehicle}
            </button>
          )}
          <div className="gt-spec">
            <Cpu />
            {build.xcu}
            <span>{order.parameters.join(' · ')}</span>
          </div>
          <Facts
            rows={[
              [t.scope, order.min + '–' + order.max + ' ' + order.unit],
              [t.point, point(order.point)],
              [t.owner, order.owner],
              [t.criterion, order.criterion],
            ]}
          />
        </>
      )
    case 'build':
      return (
        <>
          <div className="gt-spec">
            <Cpu />
            {forward.buildId}
            <span>
              {build.xcu} · {build.software}
            </span>
          </div>
          <Facts
            rows={[
              [t.hardware, build.hardware],
              ['RXSWIN', build.rxswin],
              ['controller.txt', <code>{build.softwareSha256}</code>],
              ['engine.a2l', <code>{build.a2lSha256}</code>],
            ]}
          />
        </>
      )
    case 'delta':
      return (
        <>
          <div className="gt-caption">
            <span>
              {release.delta.length}/{exchange.cells.length} {t.cells}
            </span>
            <code>{forward.buildId}</code>
          </div>
          <div className="gt-delta">
            {release.delta.map((cell) => (
              <div key={cell.key}>
                <div>
                  <strong>{cell.key}</strong>
                  <p>{point(cell.axes) || t.scalar}</p>
                </div>
                <div>
                  <strong>
                    {format(cell.from)} → {format(cell.to)} {cell.unit}
                  </strong>
                  <p>
                    {t.raw} · {cell.fromRaw} → {cell.toRaw}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </>
      )
    case 'return':
      return (
        <>
          <div className="gt-caption">
            <span>
              {exchange.importId} · v{exchange.importVersion}
            </span>
            <code>{exchange.configuration}</code>
          </div>
          <div className="gt-files" role="group" aria-label={t.compare}>
            <button
              aria-pressed={pos.file === 'return.cdfx'}
              onClick={() => move({ ...pos, file: 'return.cdfx' })}
            >
              {t.correct}
            </button>
            <button
              aria-pressed={pos.file === 'winter.cdfx'}
              onClick={() => move({ ...pos, file: 'winter.cdfx' })}
            >
              {t.wrong}
            </button>
          </div>
          <Facts
            rows={[
              [t.expected, <code>{forward.returnSha256}</code>],
              [t.selected + ' · ' + pos.file, <code>{data.files[pos.file].sha256}</code>],
            ]}
          />
        </>
      )
    case 'vehicles':
    case 'withdrawal':
      return <Fleet {...props} />
    case 'handoff':
      return (
        <>
          <div className="gt-caption">
            <span>
              {handoff.complete}/{handoff.required} {t.required}
            </span>
            <code>
              {observation.id} → {observation.resolution!.id}
            </code>
          </div>
          <ul className="gt-checks">
            {handoff.rows.map((row) => (
              <li key={row.id}>
                <CheckCircle2 />
                {handoffCopy[language].title[row.id as ItemID]}
                <code>{row.expected?.id}</code>
              </li>
            ))}
          </ul>
          <p>
            {t.recovery} · {drill.drillId} · RTO {drill.rtoSeconds} / {handoff.targets.rtoSeconds} s
            · RPO {drill.rpoSeconds} / {handoff.targets.rpoSeconds} s
          </p>
        </>
      )
    case 'archive':
      return (
        <>
          <div className="gt-spec">
            <FolderCheck />
            {t.verified}
            <span>
              {history.id} · {history.proofId}
            </span>
          </div>
          <div className="gt-counts">
            {[
              [archive.complete + '/' + archive.required, t.files],
              [String(handoff.kitPairs), t.pairs],
              [handoff.complete + '/' + handoff.required, t.required],
            ].map(([n, label]) => (
              <div key={label}>
                <strong>{n}</strong>
                {label}
              </div>
            ))}
          </div>
          <p>{t.receipt}</p>
          <code className="gt-digest">{archive.inputSha256}</code>
        </>
      )
  }
}

function Lesson(props: Panel) {
  const { data, t, pos, move } = props
  const { tr, linkTo } = useI18n()
  const [file, inspect] = useState<{ name: EvidenceName; step: Step }>()
  const { step } = pos
  const index = steps.indexOf(step)
  const lesson = t.lessons[step]
  const blocked = !returnMatches(data, pos.file)
  const canVisit = (target: Step) => !blocked || steps.indexOf(target) <= steps.indexOf('return')
  const visit = (target: Step) => {
    if (canVisit(target)) move({ step: target, vehicle: pos.vehicle, file: pos.file })
  }
  const before = steps[index - 1],
    after = steps[index + 1]
  const later = index >= steps.indexOf('withdrawal')
  const target =
    step === 'archive'
      ? 'Pilotarchiv'
      : step === 'handoff'
        ? 'Pilotübergabe'
        : 'Ein Auftrag, zwei Fahrzeugstände'
  const count = data.doc.exchange.cells.length
  const verdict = blocked
    ? t.mismatch + ' · CDFX · ' + data.release.forward.importId
    : later
      ? t.recheck + ' · ' + data.revoked.recheck.join(', ')
      : step === 'return'
        ? count + '/' + count + ' ' + t.match
        : t.decision
  const selected = (later ? data.revoked : data.release).paths.find((v) => v.id === pos.vehicle)
  const current =
    (step === 'vehicles' || step === 'withdrawal') && selected
      ? [
          t.vehicle + ' ' + selected.id,
          selected.reportId,
          selected.status === 'recheck' ? '' : vehicleStatus(t, selected.status),
        ]
          .filter(Boolean)
          .join(' · ')
      : ''
  const title = useRef<HTMLHeadingElement>(null)
  const last = useRef(step)
  useLayoutEffect(() => {
    if (last.current !== step) {
      last.current = step
      inspect(undefined)
      title.current?.focus({ preventScroll: true })
      title.current?.scrollIntoView({ block: 'nearest' })
    }
  }, [step])
  return (
    <div className="gt-layout">
      <nav className="gt-rail" aria-label={t.route}>
        {steps.map((s, i) => (
          <ActionButton
            why={'evidence'}
            key={s}
            onClick={() => visit(s)}
            aria-current={step === s ? 'step' : undefined}
            disabled={!canVisit(s)}
          >
            <span>{stepNumber(i)}</span> {t.lessons[s].label}
          </ActionButton>
        ))}
      </nav>
      <article className="gt-card" aria-labelledby="gt-heading">
        <select
          aria-label={t.route}
          className="gt-compact"
          value={step}
          onChange={(e) => visit(e.target.value as Step)}
        >
          {steps.map((s, i) => (
            <option key={s} value={s} disabled={!canVisit(s)}>
              {stepNumber(i)} · {t.lessons[s].label}
            </option>
          ))}
        </select>
        <div className="gt-progress">
          <span>
            {t.step} {index + 1} {t.of} {steps.length}
          </span>
          <div aria-hidden="true">
            {steps.map((s, i) => (
              <i key={s} data-active={i <= index} />
            ))}
          </div>
        </div>
        <h2 id="gt-heading" ref={title} tabIndex={-1}>
          {lesson.question}
        </h2>
        <p className="gt-hint">{lesson.hint}</p>
        <div className="sr-only" role="status" aria-atomic="true">
          {/* Keep one text node so a step change emits a single live-region update. */}
          {[
            t.step + ' ' + (index + 1),
            lesson.question,
            current,
            verdict === t.decision ? '' : verdict,
          ]
            .filter(Boolean)
            .join(' · ')}
        </div>
        <Content {...props} />
        <div className={'gt-verdict' + (blocked || later ? ' gt-attention' : '')}>
          {blocked || later ? <CircleAlert /> : <ShieldCheck />}
          <div>
            <strong>{verdict}</strong>
            <p>{blocked ? t.repair : lesson.decision}</p>
            {blocked && step !== 'return' && (
              <button onClick={() => visit('return')}>{t.checkReturn}</button>
            )}
          </div>
        </div>
        {later && step !== 'withdrawal' && (
          <p className="gt-limit">
            <strong>{t.limit}.</strong> {t.boundary}
          </p>
        )}
        <div className="gt-evidence">
          <h3>
            <Paperclip />
            {t.proof}
          </h3>
          {evidenceNames[step].map((name) => (
            <button key={name} aria-haspopup="dialog" onClick={() => inspect({ name, step })}>
              {name}
            </button>
          ))}
        </div>
        <div className="gt-bottom">
          {before && (
            <button onClick={() => visit(before)}>
              <ArrowLeft />
              {t.prev} · {t.lessons[before].label}
            </button>
          )}
          {after ? (
            <ActionButton
              why={'evidence'}
              className="primary"
              disabled={!canVisit(after)}
              onClick={() => visit(after)}
            >
              {t.next} · {t.lessons[after].label}
              <ArrowRight />
            </ActionButton>
          ) : (
            <button
              className="primary"
              onClick={() => move({ step: 'order', file: 'return.cdfx', vehicle: 'B' })}
            >
              <RotateCcw />
              {t.restart}
            </button>
          )}
        </div>
        <a
          className="gt-external"
          target="_blank"
          rel={external}
          href={linkTo(destinations[target])}
        >
          {tr(target)}
          <span className="sr-only"> {t.external}</span>
          <ArrowUpRight />
        </a>
        {file?.step === step && (
          <Evidence
            t={t}
            data={data}
            name={file.name}
            step={step}
            close={() => inspect(undefined)}
          />
        )}
      </article>
    </div>
  )
}

export default function GuidedTrace() {
  const { language, linkTo, tr } = useI18n()
  const t = guidedCopy[language]
  const [pos, position] = useState(() => readPosition(new URL(location.href)))
  const [result, set] = useState<Awaited<ReturnType<typeof openTour>>>()
  useEffect(() => {
    let active = true
    openTour(source, receipt).then(
      (value) => {
        if (active) set(value)
      },
      () => {
        if (active) set({ ok: false, code: 'REPLAY' })
      },
    )
    return () => {
      active = false
    }
  }, [])
  useEffect(() => {
    const restore = () => {
      const url = new URL(location.href)
      const restored = readPosition(url)
      if (restored && url.searchParams.get('lang') !== language)
        history.replaceState(null, '', positionUrl(restored, language))
      position(restored)
    }
    window.addEventListener('popstate', restore)
    window.addEventListener('hashchange', restore)
    return () => {
      window.removeEventListener('popstate', restore)
      window.removeEventListener('hashchange', restore)
    }
  }, [language])
  function move(next: Position) {
    const url = positionUrl(next, language)
    if (next.step === pos?.step) history.replaceState(null, '', url)
    else history.pushState(null, '', url)
    position(next)
  }
  return (
    <main className="gt">
      <div className="gt-top">
        <img src={logo} alt="" />
        SolveEtCalibra
        <LanguageSwitch />
        <a href={linkTo('./')}>
          <ArrowLeft />
          {tr('Arbeitsplatz')}
        </a>
      </div>
      {!pos || result?.ok === false ? (
        <div className="gt-stop" role="alert">
          <h1>
            {t.loadingError} · {pos && result?.ok === false ? result.code : 'CONTEXT'}
          </h1>
          <p>{pos ? t.error : t.invalid}</p>
          <a href={linkTo(destinations['Geführte Änderung'])}>{t.start}</a>
        </div>
      ) : !result ? (
        <p role="status">{t.opening}</p>
      ) : (
        <>
          <div className="gt-hero">
            <img src={vehicle} alt="" />
            <div>
              <span>
                {t.example} · {t.readOnly}
              </span>
              <h1>{t.title}</h1>
              <p>
                <strong>
                  {result.doc.order.id} v{result.doc.order.version}
                </strong>{' '}
                · {result.doc.tenantId} / {result.doc.projectId} · {result.doc.order.from} →{' '}
                {result.doc.order.to}
              </p>
            </div>
          </div>
          <Lesson data={result} pos={pos} t={t} move={move} />
        </>
      )}
      <SourceLinks />
    </main>
  )
}
