import { useState } from 'react'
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
import { roles } from './core'
import { Pager } from './Overview'
import { Checksum } from './TransferPanel'
import { DiffRow } from './Comparison'
import { diffSize, type Replies, type Transfer } from './protocol'
import { describe, Note, request, save, short, stamp, useRead, useWorkspace } from './workspace'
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
  const plan = useRead({
    op: 'vehiclePlan',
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
        ...plan.missing.map((x) => 'Fehlt · ' + x),
        ...plan.extra.map((x) => 'Zusätzlich · ' + x),
        ...plan.duplicates.map((x) => 'Doppelt · ' + x),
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
        { kind: 'vehicle', id, variants: selection, ...(base ? { baseline: base } : {}) },
        note,
      )
    )
      onDone(id)
  }
  return (
    <div className="vh-grid">
      <section className="card">
        <div className="pad stack">
          <div className="vh-line">
            <h2>
              <Cpu />
              {example ? 'Winter_02' : 'Varianten auswählen'}
            </h2>
            <span className="pill">{selection.length} gewählt</span>
          </div>
          {example ? (
            <p>
              Zum Folgestand gehören dieselben fünf Steuergeräte wie zu Serie_01. Ergänze die
              fehlende Variante und prüfe anschließend die Änderungen.
            </p>
          ) : (
            <>
              <label>
                Referenzfahrzeug
                <select value={base} onChange={(e) => reference(e.target.value)}>
                  <option value="">Eigenständiger Stand</option>
                  {fleet.map((row) => (
                    <option key={row.id} value={row.id}>
                      {row.id} · {row.units.length} xCUs
                    </option>
                  ))}
                </select>
              </label>
              <p>
                {ref
                  ? 'Die Auswahl startet mit den heutigen Revisionen der damaligen Varianten. Die xCU-Menge muss gleich bleiben.'
                  : 'Ohne Referenz entsteht eine eigene Fahrzeuglinie. Es wird keine Sollmenge aus einem früheren Stand geprüft.'}
              </p>
              <input
                type="search"
                aria-label="Varianten suchen"
                placeholder="Variante, xCU oder Revision suchen"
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
                  aria-label={row.variant}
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
                  <strong>{row.variant}</strong>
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
                    ? 'Offen'
                    : example
                      ? 'Freigegeben'
                      : previous
                        ? previous.rev === row.head
                          ? 'Identisch'
                          : 'Geändert'
                        : 'Freigegeben'}
                </span>
              </label>
            )
          })}
          {!matches.length && <p className="pad">Keine Treffer. Die Auswahl bleibt erhalten.</p>}
        </div>
        {matches.length > 12 && (
          <Pager offset={offset} total={matches.length} size={12} change={move} />
        )}
      </section>
      <section className="card pad stack">
        <div className="vh-line">
          <h2>
            <ListChecks />
            Vorprüfung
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
                ? 'Prüfung läuft …'
                : plan.ready
                  ? 'Zusammenstellung vollständig'
                  : !selection.length
                    ? 'Noch keine Auswahl'
                    : 'Bündelung gesperrt'}
            </strong>
            {issues.map((value) => (
              <div key={value}>{value}</div>
            ))}
            {!ref && assigned.size < 2 && <div>Mindestens zwei verschiedene xCUs auswählen.</div>}
            {plan?.ready && <div>Alle ausgewählten Revisionen sind freigegeben.</div>}
          </div>
        </div>
        {pending.map((row) => (
          <div key={row.variant} className="vh-line vh-problem">
            <div>
              <strong>{row.variant}</strong>
              <small>
                {[
                  row.review ? 'Review offen' : '',
                  row.missing ? row.missing + ' fehlend' : '',
                  row.flagged ? row.flagged + ' auffällig' : '',
                  row.status === 'ready' ? 'Freigabe fehlt' : '',
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </small>
            </div>
            <button
              disabled={busy}
              aria-label={row.variant + ' prüfen'}
              onClick={async () => {
                if (await run({ op: 'select', v: row.variant })) go('Prüfung')
              }}
            >
              Prüfen <ArrowRight />
            </button>
          </div>
        ))}
        {!example && (
          <>
            <label>
              Fahrzeug-ID
              <input
                placeholder="z. B. Versuch_02"
                maxLength={128}
                value={id}
                onChange={(e) => setId(e.target.value)}
              />
            </label>
            {id && (!safe(id) || conflict) && (
              <small className="vh-error">
                {conflict
                  ? 'ID bereits vergeben.'
                  : 'Mit einem Buchstaben oder Unterstrich beginnen. Keine Leerzeichen verwenden.'}
              </small>
            )}
            <Note value={note} change={setNote} />
            {user !== 'pilot' && <p>Nur der Calibration Pilot kann bündeln.</p>}
          </>
        )}
        <button className="primary" disabled={example ? !plan?.ready : !allowed} onClick={submit}>
          {example ? (
            <>
              <FileCheck2 />
              Nachweis ansehen
            </>
          ) : (
            <>
              <CarFront />
              Fahrzeug bündeln
            </>
          )}
        </button>
        <small>
          Geprüft werden xCU-Zuordnung und lokale Freigaben. Hardware und Softwarekompatibilität
          sind nicht geprüft.
        </small>
      </section>
    </div>
  )
}

function Decision({ member, title }: { member: Member; title: string }) {
  const { release, approval } = member
  return (
    <section className="vh-member">
      <h3>
        {title} · {member.variant}
      </h3>
      <p>
        {member.software} · Version {member.version || 'unbekannt'} · {member.parameters} Parameter
      </p>
      <p>
        Revision <code title={member.revision}>{short(member.revision)}</code> aus {member.origin}
      </p>
      <p>
        Review{' '}
        {approval ? (
          <>
            {roles[approval.user]} · {approval.variant} · {stamp(approval.at)} ·{' '}
            <code title={approval.hash}>{short(approval.hash)}</code>
          </>
        ) : (
          'nicht erforderlich'
        )}
      </p>
      <p>
        Freigabe {roles[release.user]} · {release.variant} · {stamp(release.at)} ·{' '}
        <code title={release.hash}>{short(release.hash)}</code>
      </p>
      {member.attributes.map((a) => (
        <p key={JSON.stringify([a.key, a.name])}>
          {a.key} · {a.name} · <strong>{a.value}</strong>
        </p>
      ))}
      {!member.attributeCount && <small>Keine Prüfattribute hinterlegt.</small>}
      {member.attributeCount > member.attributes.length && (
        <small>Alle {member.attributeCount} Attribute stehen im Manifest.</small>
      )}
      <details>
        <summary>SHA-256 anzeigen</summary>
        <small>A2L-Quelltext</small>
        <code>{member.sourceSha256}</code>
        <small>Effektive Rohwerte</small>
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
  const [offset, move] = useState(0)
  const page = useRead({
    op: 'compare',
    example,
    offset,
    filter: 'changed',
    a: { variant: before.variant, hash: before.revision },
    b: { variant: current.variant, hash: current.revision },
  })
  if (!page) return <small>Werte werden geladen …</small>
  return (
    <div className="card">
      {page.items.map((row) => (
        <DiffRow key={row.key} row={row} vehicle />
      ))}
      {page.total > diffSize && (
        <Pager offset={offset} total={page.total} size={diffSize} change={move} />
      )}
    </div>
  )
}
function Unit({ row, example }: { row: Proof['units'][number]; example: boolean }) {
  const { xcu, before, current, changes } = row
  const [open, toggle] = useState(false)
  const changed = before && before.revision !== current.revision
  return (
    <div className="vh-unit">
      <button
        className="vh-expand"
        aria-label={'Details zu ' + xcu}
        aria-expanded={open}
        onClick={() => toggle(!open)}
      >
        <span>
          <strong>{xcu}</strong>
          <small>
            {before && before.variant !== current.variant ? before.variant + ' → ' : ''}
            {current.variant}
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
            ? 'Freigegeben'
            : changed
              ? 'Geändert'
              : before.variant === current.variant
                ? 'Identisch'
                : 'Zweigwechsel'}
        </span>
        <ChevronDown />
      </button>
      {open && (
        <div className="vh-details">
          {changes && (
            <p>
              {changes.changed} Parameter geändert · {changes.values} mit Wertänderung ·{' '}
              {changes.schema} mit Schemaänderung · {changes.metadata} mit Metadatenänderung ·{' '}
              {changes.regulated} mit Prüfbezug
            </p>
          )}
          {before && !!changes?.changed && (
            <Values before={before} current={current} example={example} />
          )}
          <div className="vh-members">
            {before && <Decision title="Referenz" member={before} />}
            <Decision title="Stand" member={current} />
          </div>
        </div>
      )}
    </div>
  )
}
function EvidenceFiles({ id, example }: { id: string; example: boolean }) {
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
        Nachweisdatei
      </h2>
      <p>
        Das JSON-Manifest enthält Kennungen, Prüfattribute und Prüfsummen. Behandle es wie die
        Projektdaten.
      </p>
      <button className="primary" disabled={busy} onClick={() => download()}>
        <Download />
        Manifest speichern
      </button>
      {example && (
        <button disabled={busy} onClick={() => download(true)}>
          <Download />
          Beispielprojekt speichern
        </button>
      )}
      {output && <Checksum exported={output} />}
      <label className="vh-upload">
        <Upload />
        Manifest prüfen
        <input
          aria-label="Manifest prüfen"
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
            <strong>{result.matches ? 'Manifest stimmt überein' : 'Manifest weicht ab'}</strong>
            <small>SHA-256 der geprüften Datei</small>
            <code>{result.hash}</code>
          </div>
        </div>
      )}
      <small>
        Die Datei wird lokal mit dem Nachweis zu {id} verglichen. Ein Treffer belegt die gleichen
        Bytes. Identität und Echtheit benötigen eine unabhängige Bestätigung.
      </small>
    </section>
  )
}

function Evidence({ id, example }: { id: string; example: boolean }) {
  const data = useRead({ op: 'vehicleEvidence', id, example })
  if (!data) return <p role="status">Nachweis wird erstellt …</p>
  const { vehicle, baseline, units } = data
  const n = units.filter((u) => u.before && u.before.revision !== u.current.revision).length
  return (
    <div className="vh-grid vh-proof">
      <section className="card">
        <div className="pad stack">
          <div className="vh-line">
            <h2>{vehicle.id}</h2>
            <span className="state">Gebündelt</span>
          </div>
          <p>
            {data.project} · {stamp(vehicle.at)} · {roles[vehicle.user]} ·{' '}
            <code title={vehicle.hash}>{short(vehicle.hash)}</code>
          </p>
          {baseline ? (
            <div className="vh-baseline">
              <GitCompare />
              <div>
                <strong>
                  {n} von {units.length} xCUs geändert
                </strong>
                <small>
                  {baseline.id} → {vehicle.id} · nach Revisionshash
                </small>
              </div>
            </div>
          ) : (
            <p>{units.length} xCUs · eigenständiger Fahrzeugstand</p>
          )}
        </div>
        {units.map((row) => (
          <Unit key={row.xcu} row={row} example={example} />
        ))}
        <p className="vh-foot">
          Details pro xCU öffnen, um die damals gültigen Revisionen, Attribute und Entscheidungen zu
          sehen.
        </p>
      </section>
      <EvidenceFiles id={id} example={example} />
    </div>
  )
}

export function Trial({ standalone = false }: { standalone?: boolean }) {
  const fleet = useRead({ op: 'vehicles', example: true })
  const [id, show] = useState('')
  return (
    <>
      <div className="vh-trial">
        <Snowflake />
        <div>
          {standalone ? (
            <>
              <h1>Winterversuch</h1>
              <p>
                Vergleiche fünf Steuergeräte und prüfe den Fahrzeugnachweis. Dieses Beispiel
                verwendet ausschließlich synthetische Daten.
              </p>
            </>
          ) : (
            <>
              <strong>Winterversuch · 5 xCUs</strong>
              <p>
                Das Beispiel läuft im Arbeitsspeicher. Dein geöffnetes Projekt bleibt unverändert.
              </p>
              <a className="vh-open" href="?demo=winter" target="_blank" rel="noopener noreferrer">
                Separat vorführen <ArrowRight />
              </a>
            </>
          )}
        </div>
        {id && <button onClick={() => show('')}>Erneut versuchen</button>}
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
          Neuer Stand
        </button>
        <button aria-pressed={mode === 'proof'} onClick={() => change('proof')}>
          <FileCheck2 />
          Nachweise
        </button>
        <button aria-pressed={mode === 'example'} onClick={() => change('example')}>
          <Snowflake />
          Winterversuch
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
              aria-label="Gespeicherter Fahrzeugstand"
              value={id}
              onChange={(e) => pick(e.target.value)}
            >
              {fleet.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.id} · {row.units.length} xCUs · {stamp(row.at)}
                </option>
              ))}
            </select>
            <Evidence key={tip + id} id={id} example={false} />
          </>
        ) : (
          <section className="card pad stack">
            <h2>Keine Fahrzeugstände</h2>
            <p>
              Bündele zuerst zwei oder mehr freigegebene xCUs. Im Winterversuch kannst du einen
              Nachweis mit Beispieldaten prüfen.
            </p>
          </section>
        ))}
    </div>
  )
}
