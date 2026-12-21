import { useState, type ReactNode } from 'react'
import {
  Check,
  CircleCheck,
  GitBranch,
  GitMerge,
  Printer,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react'
import { head, roles, schema, type Command, type MergeResult } from './core'
import { actions } from './reports'
import { describe, Note, request, short, stamp, useWorkspace, type Page } from './workspace'

function Multi({
  options,
  selected,
  set,
  title,
}: {
  options: string[]
  selected: string[]
  set: (v: string[]) => void
  title: string
}) {
  const [query, change] = useState('')
  const show = options.filter((k) => k.toLowerCase().includes(query.toLowerCase()))
  return (
    <div className="multi">
      <h3>
        {title} · {selected.length}
      </h3>
      {options.length > 12 && (
        <input
          type="search"
          placeholder="Filtern …"
          aria-label={title + ' filtern'}
          value={query}
          onChange={(e) => change(e.target.value)}
        />
      )}
      <div>
        {show.slice(0, 200).map((k) => (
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
        {show.length > 200 && (
          <small>Die ersten 200 Treffer sind sichtbar. Suche eingrenzen.</small>
        )}
      </div>
    </div>
  )
}
export function Audit() {
  const { p } = useWorkspace()
  const [q, setQ] = useState(''),
    [limit, setLimit] = useState(40)
  const rows = p.log
    .filter((e) =>
      [
        e.note,
        e.user,
        e.hash,
        actions[e.cmd.kind],
        e.warning ? 'CB Warning' : '',
        'v' in e.cmd ? e.cmd.v : '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(q.toLowerCase()),
    )
    .reverse()
  return (
    <div className="card audit">
      <div className="cardhead">
        <h2>
          {p.name} · {rows.length} Ereignisse
        </h2>
        <button
          onClick={() => {
            setLimit(rows.length)
            setTimeout(() => window.print(), 120)
          }}
        >
          <Printer />
          Druck / PDF
        </button>
      </div>
      <div className="pad">
        <input
          type="search"
          placeholder="Historie durchsuchen …"
          aria-label="Historie durchsuchen"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      {rows.slice(0, limit).map((e) => {
        const cmd = e.cmd
        return (
          <details key={e.hash}>
            <summary>
              <div>
                <small>
                  {stamp(e.at)} · {roles[e.user]}
                </small>
                <h3>
                  {actions[cmd.kind]}
                  {'v' in cmd ? ' · ' + cmd.v : ''}{' '}
                  {e.warning && <span className="state amber">CB Warning</span>}
                </h3>
                <p>{e.note}</p>
              </div>
              <code>{short(e.hash)}</code>
            </summary>
            <div className="evidence">
              <small>SHA-256 · {e.hash}</small>
              <small>Vorgänger · {e.prev}</small>
              <small>Datenbasis · {e.parent ?? '–'}</small>
              <pre>
                {JSON.stringify(
                  {
                    ...cmd,
                    ...('source' in cmd
                      ? { source: undefined, software: p.schemas[e.hash]?.name }
                      : {}),
                    ...(e.changes ?? {}),
                  },
                  null,
                  2,
                )}
              </pre>
            </div>
          </details>
        )
      })}
      {limit < rows.length && (
        <button onClick={() => setLimit(limit + 40)}>Weitere Ereignisse</button>
      )}
    </div>
  )
}
function Merger() {
  const { p, v, commit, user, busy } = useWorkspace(),
    r = head(p, v)
  const options = Object.keys(p.variants).filter((k) => k !== v && head(p, k).schema === r.schema)
  const [other, select] = useState(options[0] ?? ''),
    [result, setResult] = useState<MergeResult>(),
    [info, setInfo] = useState('')
  const [note, setNote] = useState(''),
    [choices, setChoices] = useState<Record<string, 'A' | 'B'>>({})
  const load = async () => {
    setInfo('')
    setChoices({})
    try {
      setResult(await request<MergeResult>({ op: 'merge', v, other }))
    } catch (e) {
      setInfo(describe(e))
    }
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
                setResult(undefined)
              }}
            >
              {options.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <button onClick={load}>Vergleichen</button>
          {info && <p role="alert">{info}</p>}
          {result && (
            <>
              <p>
                {Object.keys(result.conflicts).length}{' '}
                {Object.keys(result.conflicts).length === 1 ? 'Konflikt' : 'Konflikte'} ·{' '}
                {Object.keys(result.patch).length} eindeutige Werte
              </p>
              {Object.entries(result.conflicts).map(([k, [base, a, b]]) => (
                <label key={k}>
                  {k} · Basis {base ?? '–'}
                  <select
                    value={choices[k] ?? ''}
                    onChange={(e) => setChoices({ ...choices, [k]: e.target.value as 'A' | 'B' })}
                  >
                    <option value="">Entscheidung wählen</option>
                    <option value="A">
                      {v} · {a}
                    </option>
                    <option value="B">
                      {other} · {b}
                    </option>
                  </select>
                </label>
              ))}
              <Note value={note} change={setNote} />
              <button
                className="primary"
                disabled={
                  busy ||
                  !note.trim() ||
                  !(
                    user === 'pilot' ||
                    (user === 'admin' && !Object.keys(result.conflicts).length)
                  ) ||
                  Object.keys(result.conflicts).some((k) => !choices[k])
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
export function Workflow({ page }: { page: Page }) {
  const { p, v, commit, switchTo, analysis, busy, user } = useWorkspace(),
    r = head(p, v),
    s = schema(p, r)
  const [id, setId] = useState(''),
    [note, setNote] = useState(''),
    [keys, setKeys] = useState<string[]>(page === 'Zugriffsrechte' ? p.grants.keys : []),
    [groups, setGroups] = useState(p.grants.groups)
  const [name, setName] = useState(p.name)
  const sup = user === 'admin' || user === 'pilot',
    released = p.released.includes(r.hash),
    pending = r.pending && !p.approved.includes(r.hash)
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
  const variants = Object.keys(p.variants)
  let left: ReactNode, right: ReactNode
  if (page === 'Varianten') {
    left = (
      <>
        {form(
          'Varianten im Projekt',
          <>
            {variants.map((k) => {
              const a = p.variants[k]!,
                b = a.base && p.revs[a.base]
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
                      {a.xcu} · {b ? 'Basis ' + b.v + ' / ' + short(b.hash) : 'Wurzel'}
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
    right = <Merger key={r.hash} />
  } else if (page === 'Prüfung') {
    const findings = Object.entries(analysis.findings)
    left = form(
      'Grenzwerte',
      <>
        <div className={findings.length ? 'notice' : 'info'}>
          {findings.length ? <TriangleAlert /> : <CircleCheck />}
          {Object.keys(s.params).length} Parameter · {findings.length} Befunde
        </div>
        <p>
          Physikalische Grenzen gelten immer. Ab vier früheren Werten prüft die Engine zusätzlich
          Z-Score und Interquartilsabstand.
        </p>
        {findings.map(([k, a]) => (
          <div key={k} className="pair">
            <code>{k}</code>
            <strong className="warn">{a.join(' · ')}</strong>
          </div>
        ))}
        {!!findings.length && (
          <p>
            MISSING bedeutet fehlender Wert, LIMIT eine Grenzverletzung. Z und IQR kennzeichnen
            statistische Auffälligkeiten.
          </p>
        )}
        <div className="line" />
        <h3>CB Warnings</h3>
        {p.log
          .filter((e) => e.warning && 'v' in e.cmd && e.cmd.v === v)
          .reverse()
          .map((e) => (
            <div key={e.hash} className="history">
              <small>
                {stamp(e.at)} · {short(e.hash)}
              </small>
              <p>
                {e.cmd.kind === 'metadata' ? e.cmd.key + ' · ' : ''}
                {e.note}
              </p>
            </div>
          ))}
        {!p.log.some((e) => e.warning && 'v' in e.cmd && e.cmd.v === v) && (
          <p>Keine direkten Warnungen im Zweig. Geerbte Prüfpflichten gelten ebenfalls.</p>
        )}
      </>,
    )
    right = form(
      'Freigabe',
      <>
        <div className="pair">
          <strong>{v}</strong>
          <code>{short(r.hash)}</code>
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
                {r.pending ? 'Review bestätigt' : 'Kein offenes Review'}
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
              user === 'pilot' && !pending && !findings.length,
            )}
          </>
        )}
      </>,
    )
  } else if (page === 'Komponenten') {
    left = form(
      'Komponentenbibliothek',
      <>
        {!Object.keys(p.components).length && <p>Keine gespeicherten Komponenten.</p>}
        {Object.entries(p.components).map(([id, versions]) =>
          versions.map(({ rev, keys }, i) => (
            <div className="history" key={rev + id + i}>
              <h3>
                {id} · v{i + 1}
              </h3>
              <small>
                {p.revs[rev]?.v} · {short(rev)}
              </small>
              <p>{keys.join(', ')}</p>
              {button(
                'Auf ' + v + ' anwenden',
                { kind: 'use', v, id, version: i + 1 },
                user !== 'authority',
              )}
            </div>
          )),
        )}
        <p>Für Übernahme und neue Version gilt der gemeinsame Kommentar.</p>
        {reason}
      </>,
    )
    right = form(
      'Version erstellen',
      <>
        {input('Komponentenname')}
        <p>Ein bestehender Name erzeugt eine weitere Version.</p>
        <Multi
          title="Parameter"
          options={Object.keys(analysis.raw)}
          selected={keys}
          set={setKeys}
        />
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
        {!Object.keys(p.vehicles).length && <p>Noch kein Fahrzeugstand angelegt.</p>}
        {Object.entries(p.vehicles).map(([id, units]) => (
          <section className="history" key={id}>
            <h3>{id}</h3>
            {Object.entries(units).map(([x, h]) => (
              <div key={x} className="pair">
                {x} · {p.revs[h]?.v}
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
          options={variants.filter((k) => p.released.includes(head(p, k).hash))}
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
          user === 'admin' && name !== p.name,
        )}
      </>,
    )
    right = form(
      'Calibration Engineer',
      <>
        <p>
          Schreibrechte gelten projektweit für genau diese Kennungen oder Funktionsgruppen. Nur
          Administratoren dürfen die Zuweisung ändern.
        </p>
        <Multi
          title="Funktionsgruppen"
          options={[...new Set([...groups, ...Object.values(s.params).map((d) => d.group)])]}
          selected={groups}
          set={setGroups}
        />
        <Multi
          title="Parameter"
          options={[...new Set([...keys, ...Object.keys(s.params)])]}
          selected={keys}
          set={setKeys}
        />
        {reason}
        {button('Rechte speichern', { kind: 'grant', keys, groups }, user === 'admin')}
      </>,
    )
  }
  return (
    <div className="columns">
      <div className="stack">{left}</div>
      <div className="stack">{right}</div>
    </div>
  )
}
