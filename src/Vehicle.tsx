import { ActionButton } from './ActionButton'
import { benchReasons } from './i18n/series'
import { useI18n } from './i18n'
import { useState } from 'react'
import { IntegrationPanel, IntegrationResult } from './IntegrationPanel'
import type { Observations } from './integrationRules'
import {
  ArrowRight,
  CarFront,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  Cpu,
  Download,
  FileCheck2,
  GitCompare,
  ListChecks,
  Snowflake,
  Upload,
} from 'lucide-react'
import { safe } from './formats'
import { Pager } from './Overview'
import { Checksum } from './TransferPanel'
import { DiffRow } from './Comparison'
import { diffSize, type Replies, type Transfer } from './protocol'
import { describe, Note, request, save, short, useRead, useWorkspace } from './workspace'
import './vehicle.css'

type Fleet = Replies['vehicles']
type Proof = Replies['vehicleEvidence']
type Member = Proof['units'][number]['current']

function Selection({
  fleet,
  example,
  onDone,
}: {
  fleet: Fleet
  example: boolean
  onDone: (id: string) => void
}) {
  const { tr, named, trialName } = useI18n()

  const { user, busy, commit, variants, run, go } = useWorkspace()
  const [id, setId] = useState(''),
    [note, setNote] = useState('')
  const [search, find] = useState(''),
    [offset, move] = useState(0)
  const [base, setBase] = useState(example ? 'Serie_01' : '')
  const ref = fleet.find((row) => row.id === base)
  const [selection, choose] = useState<string[]>(() =>
    example ? ref!.units.filter((u) => u.xcu !== 'THM_01').map((u) => u.v) : [],
  )
  const policy = useRead(example ? undefined : { op: 'integrationPolicy' })
  const [observed, observe] = useState<Observations>()
  const plan = useRead({
    op: 'vehiclePlan',
    observed,
    variants: selection,
    baseline: base || undefined,
    example,
  })
  const conflict = fleet.some((row) => row.id === id)
  const allowed = plan?.ready && user === 'pilot' && !busy && safe(id) && !conflict && !!note.trim()
  const matches = example
    ? fleet[0]!.units.map((u) => ({ variant: u.v, xcu: u.xcu, head: u.rev, released: true }))
    : Object.entries(variants)
        .map(([variant, data]) => ({ variant, ...data }))
        .filter((row) =>
          [row.variant, row.head, row.xcu]
            .join(' ')
            .toLowerCase()
            .includes(search.trim().toLowerCase()),
        )
  const slots = new Map(ref?.units.map((u) => [u.xcu, u]))
  const picked = new Set(selection)
  const assigned = new Set(plan?.selected.map((row) => row.xcu))
  const pending = plan?.selected.filter((row) => row.status !== 'released') ?? []
  const issues = plan
    ? [
        ...plan.missing.map((x) => tr('Fehlt · ') + x),
        ...plan.extra.map((x) => tr('Zusätzlich · ') + x),
        ...plan.duplicates.map((x) => tr('Doppelt · ') + x),
      ]
    : []
  const count = ref
    ? assigned.size - (plan?.extra.length ?? 0) + ' / ' + ref.units.length
    : String(assigned.size)
  function reference(id: string) {
    setBase(id)
    const next = fleet.find((row) => row.id === id)
    if (next) choose(next.units.map((u) => u.v))
    find('')
    move(0)
  }
  async function submit() {
    if (example) {
      if (plan?.ready) onDone('Winter_02')
      return
    }
    if (!allowed) return
    if (
      await commit(
        {
          kind: 'vehicle',
          id,
          variants: selection,
          ...(base ? { baseline: base } : {}),
          ...(observed ? { observed } : {}),
        },
        note,
      )
    )
      onDone(id)
  }
  return (
    <>
      {!example && policy !== undefined && (
        <IntegrationPanel
          policy={policy}
          selection={selection}
          observed={observed}
          observe={observe}
        />
      )}
      <div className="vh-grid">
        <section className="card">
          <div className="pad stack">
            <div className="vh-line">
              <h2>
                <Cpu />
                {example ? 'Winter_02' : tr('Varianten auswählen')}
              </h2>
              <span className="pill">
                {selection.length} {tr('gewählt')}
              </span>
            </div>
            {example ? (
              <p>
                {tr(
                  'Zum Folgestand gehören dieselben fünf Steuergeräte wie zu Serie_01. Ergänze die fehlende Variante und prüfe anschließend die Änderungen.',
                )}
              </p>
            ) : (
              <>
                <label>
                  {tr('Referenzfahrzeug')}
                  <select value={base} onChange={(e) => reference(e.target.value)}>
                    <option value="">{tr('Eigenständiger Stand')}</option>
                    {fleet.map((row) => (
                      <option key={row.id} value={row.id}>
                        {row.id} · {row.units.length} xCUs
                      </option>
                    ))}
                  </select>
                </label>
                <p>
                  {ref
                    ? tr(
                        'Die Auswahl startet mit den heutigen Revisionen der damaligen Varianten. Die xCU-Menge muss gleich bleiben.',
                      )
                    : tr(
                        'Ohne Referenz entsteht eine eigene Fahrzeuglinie. Es wird keine Sollmenge aus einem früheren Stand geprüft.',
                      )}
                </p>
                <input
                  type="search"
                  aria-label={tr('Varianten suchen')}
                  placeholder={tr('Variante, xCU oder Revision suchen')}
                  value={search}
                  onChange={(e) => {
                    find(e.target.value)
                    move(0)
                  }}
                />
              </>
            )}
          </div>
          <div className="vh-options">
            {matches.slice(offset, offset + 12).map((row) => {
              const previous = slots.get(row.xcu)
              const checked = picked.has(row.variant)
              return (
                <label className={checked ? 'vh-option selected' : 'vh-option'} key={row.variant}>
                  <input
                    type="checkbox"
                    aria-label={example ? trialName(row.variant) : row.variant}
                    checked={checked}
                    onChange={() =>
                      choose(
                        checked
                          ? selection.filter((k) => k !== row.variant)
                          : [...selection, row.variant],
                      )
                    }
                  />
                  <span>
                    <strong>{example ? trialName(row.variant) : row.variant}</strong>
                    <small>
                      {row.xcu}
                      {!example && (
                        <>
                          {' '}
                          · <code>{short(row.head)}</code>
                        </>
                      )}
                    </small>
                  </span>
                  <span className={'state' + (row.released ? '' : ' amber')}>
                    {!row.released
                      ? tr('Offen')
                      : example
                        ? tr('Freigegeben')
                        : previous
                          ? previous.rev === row.head
                            ? tr('Identisch')
                            : tr('Geändert')
                          : tr('Freigegeben')}
                  </span>
                </label>
              )
            })}
            {!matches.length && (
              <p className="pad">{tr('Keine Treffer. Die Auswahl bleibt erhalten.')}</p>
            )}
          </div>
          {matches.length > 12 && (
            <Pager offset={offset} total={matches.length} size={12} change={move} />
          )}
        </section>
        <section className="card pad stack">
          <div className="vh-line">
            <h2>
              <ListChecks />
              {tr('Vorprüfung')}
            </h2>
            <strong>{count} xCUs</strong>
          </div>
          {ref && (
            <div className="vh-strip" aria-hidden="true">
              {ref.units.map((unit) => (
                <span key={unit.xcu} className={assigned.has(unit.xcu) ? 'filled' : ''} />
              ))}
            </div>
          )}
          <div
            className={'vh-status ' + (plan?.ready ? 'ok' : selection.length ? 'warn' : '')}
            role="status"
          >
            {plan?.ready ? <CheckCircle2 /> : <CircleAlert />}
            <div>
              <strong>
                {!plan
                  ? tr('Prüfung läuft …')
                  : plan.ready
                    ? tr('Zusammenstellung vollständig')
                    : !selection.length
                      ? tr('Noch keine Auswahl')
                      : tr('Bündelung gesperrt')}
              </strong>
              {issues.map((value) => (
                <div key={value}>{value}</div>
              ))}
              {!ref && assigned.size < 2 && (
                <div>{tr('Mindestens zwei verschiedene xCUs auswählen.')}</div>
              )}
              {plan?.ready && <div>{tr('Alle ausgewählten Revisionen sind freigegeben.')}</div>}
            </div>
          </div>
          {plan?.integration && observed && <IntegrationResult decision={plan.integration} />}
          {plan?.integration && !observed && (
            <p className="notice">
              {tr(
                'Istbeleg für die gewählten Revisionen laden. Die SHA-256-Werte bezeichnen Softwareartefakte. Die Werkstatt liest keine Fahrzeughardware aus.',
              )}
            </p>
          )}
          {pending.map((row) => (
            <div key={row.variant} className="vh-line vh-problem">
              <div>
                <strong>{example ? trialName(row.variant) : row.variant}</strong>
                <small>
                  {[
                    row.review ? tr('Review offen') : '',
                    row.bench && row.bench !== 'PASS' ? tr(benchReasons[row.bench]) : '',
                    row.missing ? row.missing + tr(' fehlend') : '',
                    row.flagged ? row.flagged + tr(' auffällig') : '',
                    row.status === 'ready' ? tr('Freigabe fehlt') : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </small>
              </div>
              <button
                disabled={busy}
                aria-label={named('{name} prüfen', row.variant)}
                onClick={async () => {
                  if (await run({ op: 'select', v: row.variant })) go('Prüfung')
                }}
              >
                {tr('Prüfen')} <ArrowRight />
              </button>
            </div>
          ))}
          {!example && (
            <>
              <label>
                {tr('Fahrzeug-ID')}
                <input
                  placeholder={tr('z. B. Versuch_02')}
                  maxLength={128}
                  value={id}
                  onChange={(e) => setId(e.target.value)}
                />
              </label>
              {id && (!safe(id) || conflict) && (
                <small className="vh-error">
                  {conflict
                    ? tr('ID bereits vergeben.')
                    : tr(
                        'Mit einem Buchstaben oder Unterstrich beginnen. Keine Leerzeichen verwenden.',
                      )}
                </small>
              )}
              <Note value={note} change={setNote} />
              {user !== 'pilot' && <p>{tr('Nur der Calibration Pilot kann bündeln.')}</p>}
            </>
          )}
          <ActionButton
            why={
              example
                ? 'thermal'
                : busy
                  ? 'busy'
                  : user !== 'pilot'
                    ? 'vehicleRole'
                    : !plan?.ready
                      ? 'vehicle'
                      : !safe(id) || conflict
                        ? 'identifier'
                        : 'note'
            }
            className="primary"
            disabled={example ? !plan?.ready : !allowed}
            onClick={submit}
          >
            {example ? (
              <>
                <FileCheck2 />
                {tr('Nachweis ansehen')}
              </>
            ) : (
              <>
                <CarFront />
                {tr('Fahrzeug bündeln')}
              </>
            )}
          </ActionButton>
          {!plan?.integration && (
            <small>
              {tr(
                'Geprüft werden xCU-Zuordnung und lokale Freigaben. Hardware und Softwarekompatibilität sind nicht geprüft.',
              )}
            </small>
          )}
        </section>
      </div>
    </>
  )
}

function Decision({ member, title, example }: { member: Member; title: string; example: boolean }) {
  const { tr, stamp, roles, trialName, parameters } = useI18n()
  const variant = (name: string) => (example ? trialName(name) : name)

  const { release, approval } = member
  return (
    <section className="vh-member">
      <h3>
        {title} · {variant(member.variant)}
      </h3>
      <p>
        {member.software} {tr('· Version')} {member.version || tr('unbekannt')} ·{' '}
        {member.parameters} {parameters(member.parameters)}
      </p>
      <p>
        {tr('Revision')} <code title={member.revision}>{short(member.revision)}</code> {tr('aus')}{' '}
        {variant(member.origin)}
      </p>
      <p>
        {tr('Review')}{' '}
        {approval ? (
          <>
            {roles[approval.user]} · {variant(approval.variant)} · {stamp(approval.at)} ·{' '}
            <code title={approval.hash}>{short(approval.hash)}</code>
          </>
        ) : (
          tr('nicht erforderlich')
        )}
      </p>
      <p>
        {tr('Freigabe')} {roles[release.user]} · {variant(release.variant)} · {stamp(release.at)} ·{' '}
        <code title={release.hash}>{short(release.hash)}</code>
      </p>
      {member.attributes.map((a) => (
        <p key={JSON.stringify([a.key, a.name])}>
          {a.key} · {a.name} · <strong>{a.value}</strong>
        </p>
      ))}
      {!member.attributeCount && <small>{tr('Keine Prüfattribute hinterlegt.')}</small>}
      {member.attributeCount > member.attributes.length && (
        <small>
          {tr('Alle')} {member.attributeCount} {tr('Attribute stehen im Manifest.')}
        </small>
      )}
      <details>
        <summary>{tr('SHA-256 anzeigen')}</summary>
        <small>{tr('A2L-Quelltext')}</small>
        <code>{member.sourceSha256}</code>
        <small>{tr('Effektive Rohwerte')}</small>
        <code>{member.valuesSha256}</code>
      </details>
    </section>
  )
}

function Values({
  before,
  current,
  example,
}: {
  before: Member
  current: Member
  example: boolean
}) {
  const { tr } = useI18n()

  const [offset, move] = useState(0)
  const page = useRead({
    op: 'compare',
    example,
    offset,
    filter: 'changed',
    a: { variant: before.variant, hash: before.revision },
    b: { variant: current.variant, hash: current.revision },
  })
  if (!page) return <small>{tr('Werte werden geladen …')}</small>
  return (
    <div className="card">
      {page.items.map((row) => (
        <DiffRow key={row.key} row={row} vehicle trial={example} />
      ))}
      {page.total > diffSize && (
        <Pager offset={offset} total={page.total} size={diffSize} change={move} />
      )}
    </div>
  )
}
function Unit({ row, example }: { row: Proof['units'][number]; example: boolean }) {
  const { tr, trialName } = useI18n()

  const { xcu, before, current, changes } = row
  const [open, toggle] = useState(false)
  const changed = before && before.revision !== current.revision
  return (
    <div className="vh-unit">
      <button
        className="vh-expand"
        aria-label={tr('Details zu ') + xcu}
        aria-expanded={open}
        onClick={() => toggle(!open)}
      >
        <span>
          <strong>{xcu}</strong>
          <small>
            {before && before.variant !== current.variant
              ? (example ? trialName(before.variant) : before.variant) + ' → '
              : ''}
            {example ? trialName(current.variant) : current.variant}
          </small>
        </span>
        <span className="vh-rev">
          {before && (
            <>
              <code>{short(before.revision)}</code>
              <ArrowRight />
            </>
          )}
          <code>{short(current.revision)}</code>
        </span>
        <span className={changed ? 'vh-changed' : 'vh-same'}>
          {!before
            ? tr('Freigegeben')
            : changed
              ? tr('Geändert')
              : before.variant === current.variant
                ? tr('Identisch')
                : tr('Zweigwechsel')}
        </span>
        <ChevronDown />
      </button>
      {open && (
        <div className="vh-details">
          {changes && (
            <p>
              {changes.changed} {tr('Parameter geändert ·')} {changes.values}{' '}
              {tr('mit Wertänderung ·')} {changes.schema} {tr('mit Schemaänderung ·')}{' '}
              {changes.metadata} {tr('mit Metadatenänderung ·')} {changes.regulated}{' '}
              {tr('mit Prüfbezug')}
            </p>
          )}
          {before && !!changes?.changed && (
            <Values before={before} current={current} example={example} />
          )}
          <div className="vh-members">
            {before && <Decision example={example} title={tr('Referenz')} member={before} />}
            <Decision example={example} title={tr('Stand')} member={current} />
          </div>
        </div>
      )}
    </div>
  )
}
function EvidenceFiles({ id, example }: { id: string; example: boolean }) {
  const { tr, named } = useI18n()

  const { v, tip: expected, report } = useWorkspace()
  const [busy, wait] = useState(false)
  const [output, setOutput] = useState<Pick<Transfer, 'name' | 'hash'>>()
  const [result, verify] = useState<Replies['verifyVehicle']>()
  async function download(project = false) {
    wait(true)
    try {
      const { name, hash, bytes } = project
        ? await request({ op: 'exampleProject', v, expected })
        : await request({ op: 'vehicleFile', v, expected, id, example })
      save(name, bytes)
      setOutput({ name, hash })
    } catch (e) {
      report(describe(e))
    } finally {
      wait(false)
    }
  }
  async function compare(file: File) {
    wait(true)
    verify(undefined)
    try {
      verify(await request({ op: 'verifyVehicle', id, file, v, expected, example }))
    } catch (e) {
      report(describe(e))
    } finally {
      wait(false)
    }
  }
  return (
    <section className="card pad stack">
      <h2>
        <FileCheck2 />
        {tr('Nachweisdatei')}
      </h2>
      <p>
        {tr(
          'Das JSON-Manifest enthält Kennungen, Prüfattribute und Prüfsummen. Behandle es wie die Projektdaten.',
        )}
      </p>
      <button className="primary" disabled={busy} onClick={() => download()}>
        <Download />
        {tr('Manifest speichern')}
      </button>
      {example && (
        <button disabled={busy} onClick={() => download(true)}>
          <Download />
          {tr('Beispielprojekt speichern')}
        </button>
      )}
      {output && <Checksum exported={output} />}
      <label className="vh-upload">
        <Upload />
        {tr('Manifest prüfen')}
        <input
          aria-label={tr('Manifest prüfen')}
          disabled={busy}
          type="file"
          accept=".json,application/json"
          onChange={(e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (f) void compare(f)
          }}
        />
      </label>
      {result && (
        <div role="status" className={'vh-status ' + (result.matches ? 'ok' : 'warn')}>
          {result.matches ? <CheckCircle2 /> : <CircleAlert />}
          <div>
            <strong>
              {result.matches ? tr('Manifest stimmt überein') : tr('Manifest weicht ab')}
            </strong>
            <small>{tr('SHA-256 der geprüften Datei')}</small>
            <code>{result.hash}</code>
          </div>
        </div>
      )}
      <small>
        {named(
          'Die Datei wird lokal mit dem Nachweis zu {name} verglichen. Ein Treffer belegt die gleichen Bytes. Identität und Echtheit benötigen eine unabhängige Bestätigung.',
          id,
        )}
      </small>
    </section>
  )
}

function Evidence({ id, example }: { id: string; example: boolean }) {
  const { tr, stamp, roles } = useI18n()

  const data = useRead({ op: 'vehicleEvidence', id, example })
  if (!data) return <p role="status">{tr('Nachweis wird erstellt …')}</p>
  const { vehicle, baseline, units } = data
  const n = units.filter((u) => u.before && u.before.revision !== u.current.revision).length
  return (
    <div className="vh-grid vh-proof">
      <section className="card">
        <div className="pad stack">
          <div className="vh-line">
            <h2>{vehicle.id}</h2>
            <span className="state">{tr('Gebündelt')}</span>
          </div>
          <p>
            {example ? tr('Winterversuch') : data.project} · {stamp(vehicle.at)} ·{' '}
            {roles[vehicle.user]} · <code title={vehicle.hash}>{short(vehicle.hash)}</code>
          </p>
          {data.bench && Object.keys(data.bench).length > 0 && (
            <details className="vh-reports">
              <summary>
                {tr('Prüfstandsberichte')} · {vehicle.id}
              </summary>
              {Object.values(data.bench).map((report) => (
                <div key={report.id}>
                  <strong>
                    {report.xcu} · {report.id} · {report.result}
                  </strong>
                  <small>
                    {report.bench} / {report.setup} · {report.date} – {report.until} UTC
                  </small>
                  <code>SHA-256 · {report.digest}</code>
                </div>
              ))}
            </details>
          )}
          {data.integration && (
            <IntegrationResult decision={data.integration} before={data.baselineIntegration} />
          )}
          {baseline ? (
            <div className="vh-baseline">
              <GitCompare />
              <div>
                <strong>
                  {n} {tr('von')} {units.length} {tr('xCUs geändert')}
                </strong>
                <small>
                  {baseline.id} → {vehicle.id} {tr('· nach Revisionshash')}
                </small>
              </div>
            </div>
          ) : (
            <p>
              {units.length} {tr('xCUs · eigenständiger Fahrzeugstand')}
            </p>
          )}
        </div>
        {units.map((row) => (
          <Unit key={row.xcu} row={row} example={example} />
        ))}
        <p className="vh-foot">
          {tr(
            'Details pro xCU öffnen, um die damals gültigen Revisionen, Attribute und Entscheidungen zu sehen.',
          )}
        </p>
      </section>
      <EvidenceFiles id={id} example={example} />
    </div>
  )
}

export function Trial({ standalone = false }: { standalone?: boolean }) {
  const { tr, linkTo } = useI18n()

  const fleet = useRead({ op: 'vehicles', example: true })
  const [id, show] = useState('')
  return (
    <>
      <div className="vh-trial">
        <Snowflake />
        <div>
          {standalone ? (
            <>
              <h1>{tr('Winterversuch')}</h1>
              <p>
                {tr(
                  'Vergleiche fünf Steuergeräte und prüfe den Fahrzeugnachweis. Dieses Beispiel verwendet ausschließlich synthetische Daten.',
                )}
              </p>
            </>
          ) : (
            <>
              <strong>{tr('Winterversuch · 5 xCUs')}</strong>
              <p>
                {tr(
                  'Das Beispiel läuft im Arbeitsspeicher. Dein geöffnetes Projekt bleibt unverändert.',
                )}
              </p>
              <a
                className="vh-open"
                href={linkTo('?demo=winter')}
                target="_blank"
                rel="noopener noreferrer"
              >
                {tr('Separat vorführen')} <ArrowRight />
              </a>
            </>
          )}
        </div>
        {id && <button onClick={() => show('')}>{tr('Erneut versuchen')}</button>}
      </div>
      {id ? (
        <Evidence example id={id} />
      ) : (
        fleet && <Selection fleet={fleet} example onDone={show} />
      )}
    </>
  )
}
export function Vehicle() {
  const { tr, stamp } = useI18n()

  const { tip, user } = useWorkspace()
  const [mode, change] = useState<'new' | 'proof' | 'example'>('new')
  const [selected, pick] = useState('')
  const fleet = useRead({ op: 'vehicles' })
  const id = fleet?.find((r) => r.id === selected)?.id ?? fleet?.[0]?.id
  return (
    <div className="vh-desk">
      <div className="vh-nav">
        <button aria-pressed={mode === 'new'} onClick={() => change('new')}>
          <CarFront />
          {tr('Neuer Stand')}
        </button>
        <button aria-pressed={mode === 'proof'} onClick={() => change('proof')}>
          <FileCheck2 />
          {tr('Nachweise')}
        </button>
        <button aria-pressed={mode === 'example'} onClick={() => change('example')}>
          <Snowflake />
          {tr('Winterversuch')}
        </button>
      </div>
      <div hidden={mode !== 'new'}>
        {fleet && (
          <Selection
            key={tip + user}
            fleet={fleet}
            example={false}
            onDone={(value) => {
              pick(value)
              change('proof')
            }}
          />
        )}
      </div>
      {mode === 'example' && <Trial />}
      {mode === 'proof' &&
        fleet &&
        (id ? (
          <>
            <select
              aria-label={tr('Gespeicherter Fahrzeugstand')}
              value={id}
              onChange={(e) => pick(e.target.value)}
            >
              {fleet.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.id} · {row.units.length} {tr('xCUs ·')} {stamp(row.at)}
                </option>
              ))}
            </select>
            <Evidence key={tip + id} id={id} example={false} />
          </>
        ) : (
          <section className="card pad stack">
            <h2>{tr('Keine Fahrzeugstände')}</h2>
            <p>
              {tr(
                'Bündele zuerst zwei oder mehr freigegebene xCUs. Im Winterversuch kannst du einen Nachweis mit Beispieldaten prüfen.',
              )}
            </p>
          </section>
        ))}
    </div>
  )
}
