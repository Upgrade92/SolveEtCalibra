import { useEffect, useState, type ReactNode } from 'react'
import {
  Check,
  CircleCheck,
  GitBranch,
  GitMerge,
  Printer,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react'
import { roles, type Command } from './core'
import { actions } from './reports'
import type { AuditRow, Replies } from './protocol'
import { Note, short, stamp, useWorkspace, useRead, usePages, type Page } from './workspace'

type Selection = { selected: string[]; set: (v: string[]) => void; title: string }
function Options({
  options,
  selected,
  set,
  title,
  query,
  change,
  search,
  more,
}: Selection & {
  options: string[]
  query: string
  change: (q: string) => void
  search: boolean
  more?: ReactNode
}) {
  return (
    <div className="multi">
      <h3>
        {title} · {selected.length}
      </h3>
      {search && (
        <input
          type="search"
          placeholder="Filtern …"
          aria-label={title + ' filtern'}
          value={query}
          onChange={(e) => change(e.target.value)}
        />
      )}
      <div>
        {options.map((k) => (
          <label key={k}>
            <input
              type="checkbox"
              checked={selected.includes(k)}
              onChange={(e) =>
                set(e.target.checked ? [...selected, k] : selected.filter((s) => s !== k))
              }
            />
            {k}
          </label>
        ))}
        {more}
      </div>
    </div>
  )
}
function Multi({ options, ...props }: Selection & { options: string[] }) {
  const [query, change] = useState('')
  const show = options.filter((k) => k.toLowerCase().includes(query.toLowerCase()))
  return (
    <Options {...props} options={show} query={query} change={change} search={options.length > 12} />
  )
}
export function Keys({ source, ...props }: Selection & { source: 'assigned' | 'all' }) {
  const [query, change] = useState('')
  const { items, more } = usePages({ op: 'keys', source, search: query }, 'Weitere Parameter')
  return <Options {...props} options={items} query={query} change={change} search more={more} />
}
function EventRow({ row: e, printed }: { row: AuditRow; printed?: string }) {
  const [open, setOpen] = useState(false)
  const evidence = useRead(
    open && printed === undefined ? { op: 'evidence', hash: e.hash } : undefined,
  )
  return (
    <details
      open={printed !== undefined || open}
      onToggle={(event) => {
        if (printed === undefined) setOpen(event.currentTarget.open)
      }}
    >
      <summary>
        <div>
          <small>
            {stamp(e.at)} · {roles[e.user]}
          </small>
          <h3>
            {actions[e.kind]}
            {e.v ? ' · ' + e.v : ''} {e.warning && <span className="state amber">CB Warning</span>}
          </h3>
          <p>{e.note}</p>
        </div>
        <code>{short(e.hash)}</code>
      </summary>
      <div className="evidence">
        <small>SHA-256 · {e.hash}</small>
        <small>Vorgänger · {e.prev}</small>
        <small>Datenbasis · {e.parent ?? '–'}</small>
        <pre>{printed ?? evidence}</pre>
      </div>
    </details>
  )
}
export function Audit() {
  const { name } = useWorkspace()
  const [search, setSearch] = useState(''),
    [printing, setPrinting] = useState(false)
  const { items, total, more } = usePages({ op: 'audit', search }, 'Weitere Ereignisse')
  const all = useRead(printing ? { op: 'print', search } : undefined)
  useEffect(() => {
    if (!all) return
    const frame = requestAnimationFrame(() => {
      window.print()
      setPrinting(false)
    })
    return () => cancelAnimationFrame(frame)
  }, [all])
  return (
    <div className="card audit">
      <div className="cardhead">
        <h2>
          {name} · {all?.length ?? total ?? '…'} Ereignisse
        </h2>
        <button onClick={() => setPrinting(true)} disabled={printing}>
          <Printer />
          Druck / PDF
        </button>
      </div>
      <div className="pad">
        <input
          type="search"
          placeholder="Historie durchsuchen …"
          aria-label="Historie durchsuchen"
          value={search}
          disabled={printing}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {all
        ? all.map((e) => <EventRow key={'print' + e.hash} row={e} printed={e.evidence} />)
        : items.map((e) => <EventRow key={e.hash} row={e} />)}
      {!printing && more}
    </div>
  )
}
function Merger() {
  const { variants, v, commit, user, busy } = useWorkspace()
  const options = Object.keys(variants).filter(
    (k) => k !== v && variants[k]!.schema === variants[v]!.schema,
  )
  const [other, select] = useState(options[0] ?? ''),
    [offset, setOffset] = useState<number>()
  const [note, setNote] = useState(''),
    [choices, setChoices] = useState<Record<string, 'A' | 'B'>>({})
  const result = useRead(offset === undefined ? undefined : { op: 'merge', other, offset })
  const load = () => {
    setChoices({})
    setOffset(0)
  }
  return (
    <div className="card pad stack">
      <h2>
        <GitMerge />
        Dreiwege-Merge
      </h2>
      {options.length ? (
        <>
          <p>Änderungen aus einer zweiten Variante in {v} übernehmen.</p>
          <label>
            Quellvariante
            <select
              value={other}
              onChange={(e) => {
                select(e.target.value)
                setOffset(undefined)
                setChoices({})
              }}
            >
              {options.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <button onClick={load}>Vergleichen</button>
          {result && offset !== undefined && (
            <>
              <p>
                {result.total} {result.total === 1 ? 'Konflikt' : 'Konflikte'} · {result.automatic}{' '}
                eindeutige Werte
              </p>
              {result.items.map(([k, [base, a, b]]) => (
                <label key={k}>
                  {k} · Basis {base ?? '–'}
                  <select
                    value={choices[k] ?? ''}
                    onChange={(e) => {
                      const next = { ...choices }
                      if (e.target.value) next[k] = e.target.value as 'A' | 'B'
                      else delete next[k]
                      setChoices(next)
                    }}
                  >
                    <option value="">Entscheidung wählen</option>
                    <option value="A">
                      {v} · {a ?? '–'}
                    </option>
                    <option value="B">
                      {other} · {b ?? '–'}
                    </option>
                  </select>
                </label>
              ))}
              {offset > 0 && (
                <button onClick={() => setOffset(Math.max(0, offset - 40))}>
                  Vorherige Konflikte
                </button>
              )}
              {offset + result.items.length < result.total && (
                <button onClick={() => setOffset(offset + result.items.length)}>
                  Weitere Konflikte
                </button>
              )}
              <Note value={note} change={setNote} />
              <button
                className="primary"
                disabled={
                  busy ||
                  !note.trim() ||
                  !(user === 'pilot' || (user === 'admin' && !result.total)) ||
                  Object.keys(choices).length !== result.total
                }
                onClick={() => commit({ kind: 'merge', v, other, choices }, note)}
              >
                Zusammenführen
              </button>
            </>
          )}
        </>
      ) : (
        <p>Lege zuerst eine zweite Variante auf Basis dieses Schemas an.</p>
      )}
    </div>
  )
}
function Findings() {
  const { total, findingCount } = useWorkspace()
  const findings = usePages({ op: 'review' }, 'Weitere Befunde')
  const warnings = usePages({ op: 'warnings' }, 'Weitere Warnungen')
  return (
    <>
      <div className={findingCount ? 'notice' : 'info'}>
        {findingCount ? <TriangleAlert /> : <CircleCheck />}
        {total} Parameter · {findingCount} Befunde
      </div>
      <p>
        Physikalische Grenzen gelten immer. Ab vier früheren Werten prüft die Engine zusätzlich
        Z-Score und Interquartilsabstand.
      </p>
      {findings.items.map(([k, a]) => (
        <div key={k} className="pair">
          <code>{k}</code>
          <strong className="warn">{a.join(' · ')}</strong>
        </div>
      ))}
      {findings.more}
      {!!findingCount && (
        <p>
          MISSING bedeutet fehlender Wert, LIMIT eine Grenzverletzung. Z und IQR kennzeichnen
          statistische Auffälligkeiten.
        </p>
      )}
      <div className="line" />
      <h3>CB Warnings</h3>
      {warnings.items.map((e) => (
        <div key={e.hash} className="history">
          <small>
            {stamp(e.at)} · {short(e.hash)}
          </small>
          <p>
            {e.key ? e.key + ' · ' : ''}
            {e.note}
          </p>
        </div>
      ))}
      {warnings.more}
      {warnings.total === 0 && (
        <p>Keine direkten Warnungen im Zweig. Geerbte Prüfpflichten gelten ebenfalls.</p>
      )}
    </>
  )
}
function Permissions({ grants }: { grants: Replies['permissions'] }) {
  const { groups: available, user, commit, busy } = useWorkspace()
  const [keys, setKeys] = useState(grants.keys),
    [groups, setGroups] = useState(grants.groups),
    [note, setNote] = useState('')
  return (
    <>
      <p>
        Schreibrechte gelten projektweit für genau diese Kennungen oder Funktionsgruppen. Nur
        Administratoren dürfen die Zuweisung ändern.
      </p>
      <Multi
        title="Funktionsgruppen"
        options={[...new Set([...grants.groups, ...available])]}
        selected={groups}
        set={setGroups}
      />
      <Keys title="Parameter" source="all" selected={keys} set={setKeys} />
      <Note value={note} change={setNote} />
      <button
        className="primary"
        disabled={busy || user !== 'admin' || !note.trim()}
        onClick={() => commit({ kind: 'grant', keys, groups }, note)}
      >
        Rechte speichern
      </button>
    </>
  )
}
export function Workflow({ page }: { page: Page }) {
  const {
    v,
    commit,
    switchTo,
    busy,
    user,
    variants: byName,
    hash,
    pending: requiresReview,
    approved,
    released,
    findingCount,
    name: projectName,
  } = useWorkspace()
  const components = useRead(page === 'Komponenten' ? { op: 'components' } : undefined)
  const vehicles = useRead(page === 'Fahrzeug' ? { op: 'vehicles' } : undefined)
  const grants = useRead(page === 'Zugriffsrechte' ? { op: 'permissions' } : undefined)
  const [id, setId] = useState(''),
    [note, setNote] = useState(''),
    [keys, setKeys] = useState<string[]>([]),
    [name, setName] = useState(projectName)
  const sup = user === 'admin' || user === 'pilot',
    pending = requiresReview && !approved
  const button = (text: string, cmd: Command, allow = true) => (
    <button
      className="primary"
      disabled={busy || !allow || !note.trim()}
      onClick={async () => {
        if (await commit(cmd, note)) {
          setNote('')
          setId('')
        }
      }}
    >
      {text}
    </button>
  )
  const reason = <Note value={note} change={setNote} />
  const form = (title: string, body: ReactNode) => (
    <section className="card pad stack">
      <h2>{title}</h2>
      {body}
    </section>
  )
  const input = (title: string) => (
    <label>
      {title}
      <input
        value={id}
        placeholder="Eindeutige ID ohne Leerzeichen"
        onChange={(e) => setId(e.target.value)}
      />
    </label>
  )
  const variants = Object.keys(byName)
  let left: ReactNode, right: ReactNode
  if (page === 'Varianten') {
    left = (
      <>
        {form(
          'Varianten im Projekt',
          <>
            {variants.map((k) => {
              const a = byName[k]!
              return (
                <button
                  key={k}
                  className={'rowbutton ' + (k === v ? 'active' : '')}
                  onClick={() => switchTo(k)}
                >
                  <GitBranch />
                  <div>
                    <strong>{k}</strong>
                    <small>
                      {a.xcu} ·{' '}
                      {a.base ? 'Basis ' + a.baseVariant + ' / ' + short(a.base) : 'Wurzel'}
                    </small>
                  </div>
                  <code>{short(a.head)}</code>
                </button>
              )
            })}
          </>,
        )}
        {form(
          'Delta-Variante',
          <>
            <p>
              Übernimmt den aktuellen Stand von {v}. Weitere Änderungen betreffen nur den neuen
              Zweig.
            </p>
            {input('Variantenname')}
            {reason}
            {button('Variante anlegen', { kind: 'branch', v, id }, sup && !!id)}
          </>,
        )}
      </>
    )
    right = <Merger key={hash} />
  } else if (page === 'Prüfung') {
    left = form('Grenzwerte', <Findings />)
    right = form(
      'Freigabe',
      <>
        <div className="pair">
          <strong>{v}</strong>
          <code>{short(hash)}</code>
        </div>
        {released ? (
          <div className="info">
            <Check />
            Stand freigegeben
          </div>
        ) : (
          <>
            {pending ? (
              <div className="notice">
                <ShieldCheck />
                Review durch Type Approval Authority erforderlich
              </div>
            ) : (
              <div className="info">
                <CircleCheck />
                {requiresReview ? 'Review bestätigt' : 'Kein offenes Review'}
              </div>
            )}
            <p>
              Nur der Calibration Pilot kann einen vollständigen Stand ohne Befunde freigeben. Die
              Rollen sind lokal simuliert.
            </p>
            {reason}
            {pending && button('Review bestätigen', { kind: 'approve', v }, user === 'authority')}
            {button(
              'Stand freigeben',
              { kind: 'release', v },
              user === 'pilot' && !pending && !findingCount,
            )}
          </>
        )}
      </>,
    )
  } else if (page === 'Komponenten') {
    left = form(
      'Komponentenbibliothek',
      <>
        {components?.length === 0 && <p>Keine gespeicherten Komponenten.</p>}
        {components?.map(({ id, rev, keys, version, v: source }) => (
          <div className="history" key={rev + id + version}>
            <h3>
              {id} · v{version}
            </h3>
            <small>
              {source} · {short(rev)}
            </small>
            <p>{keys.join(', ')}</p>
            {button(
              'Auf ' + v + ' anwenden',
              { kind: 'use', v, id, version },
              user !== 'authority',
            )}
          </div>
        ))}
        <p>Für Übernahme und neue Version gilt der gemeinsame Kommentar.</p>
        {reason}
      </>,
    )
    right = form(
      'Version erstellen',
      <>
        {input('Komponentenname')}
        <p>Ein bestehender Name erzeugt eine weitere Version.</p>
        <Keys title="Parameter" source="assigned" selected={keys} set={setKeys} />
        {button(
          'Version speichern',
          { kind: 'capture', v, id, keys },
          sup && !!id && !!keys.length,
        )}
      </>,
    )
  } else if (page === 'Fahrzeug') {
    left = form(
      'Fahrzeugstände',
      <>
        {vehicles?.length === 0 && <p>Noch kein Fahrzeugstand angelegt.</p>}
        {vehicles?.map(({ id, units }) => (
          <section className="history" key={id}>
            <h3>{id}</h3>
            {units.map(({ xcu: x, rev: h, v: source }) => (
              <div key={x} className="pair">
                {x} · {source}
                <code>{short(h)}</code>
              </div>
            ))}
          </section>
        ))}
      </>,
    )
    right = form(
      'Neuer Fahrzeugstand',
      <>
        {input('Fahrzeug-ID')}
        <p>Mindestens zwei freigegebene Varianten verschiedener xCUs wählen.</p>
        <Multi
          title="Freigegebene Varianten"
          options={variants.filter((k) => byName[k]!.released)}
          selected={keys}
          set={setKeys}
        />
        {reason}
        {button(
          'Fahrzeug bündeln',
          { kind: 'vehicle', id, variants: keys },
          user === 'pilot' && !!id && keys.length >= 2,
        )}
      </>,
    )
  } else {
    left = form(
      'Lokale Rollen',
      <>
        <p>
          Das Rollenmenü simuliert vier lokale Nutzer. Für unabhängige Freigaben müssen Identitäten
          extern bestätigt werden.
        </p>
        {Object.entries(roles).map(([k, t], i) => (
          <div key={k} className="history">
            <h3>
              {t}
              {k === user ? ' · aktiv' : ''}
            </h3>
            <p>
              {
                [
                  'Projekt und Zuständigkeiten verwalten',
                  'Kalibrieren, Konflikte lösen und freigeben',
                  'Zugewiesene Werte ändern',
                  'Homologationsrelevante Änderungen prüfen',
                ][i]
              }
            </p>
          </div>
        ))}
        <label>
          Projektname
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        {button(
          'Projekt umbenennen',
          { kind: 'rename', name },
          user === 'admin' && name !== projectName,
        )}
      </>,
    )
    right = form('Calibration Engineer', grants && <Permissions grants={grants} />)
  }
  return (
    <div className="columns">
      <div className="stack">{left}</div>
      <div className="stack">{right}</div>
    </div>
  )
}
