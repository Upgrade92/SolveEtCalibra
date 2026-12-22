import { useState } from 'react'
import { ChevronDown, Search, ListChecks } from 'lucide-react'
import { Pager } from './Overview'
import { useRead, useWorkspace, format, short } from './workspace'
import { peerSize } from './protocol'
import type { PeerPage, PeerFilter } from './peers'

const names: Record<PeerFilter, string> = {
  all: 'Alle',
  outlier: 'Auffällig',
  inside: 'Im Vergleichsbereich',
  unrated: 'Ohne Wertung',
}
const skipped = {
  shared: 'Stand bereits gezählt oder identisch mit Ziel',
  incompatible: 'Definition fehlt oder ist inkompatibel',
  limit: 'Außerhalb der A2L-Grenzen',
  missing: 'Rohwert fehlt',
}
const reasons = {
  small: 'Weniger als 4 Werte',
  missing: 'Zielwert fehlt',
  overflow: 'Zahlenbereich überschritten',
}
type Row = PeerPage['items'][number]
function Band({ row }: { row: Row }) {
  const { q1, q3, median, lower, upper, value, unit } = row
  if (
    q1 === undefined ||
    q3 === undefined ||
    median === undefined ||
    lower === undefined ||
    upper === undefined ||
    value === undefined
  )
    return null
  const lo = Math.min(lower, value),
    hi = Math.max(upper, value)
  const x = (n: number) => (hi === lo ? 90 : 5 + 170 * ((n - lo) / (hi - lo)))
  if (!Number.isFinite(hi - lo)) return null
  return (
    <svg
      viewBox="0 0 180 19"
      className="peer-band"
      role="img"
      aria-label={
        'Ziel ' +
        format(value) +
        ' · Median ' +
        format(median) +
        ' · Quartile ' +
        format(q1) +
        ' und ' +
        format(q3) +
        ' ' +
        unit
      }
    >
      <line x1={x(lower)} x2={x(upper)} y1="10" y2="10" stroke="#92a6bd" strokeWidth="2" />
      <rect x={x(q1)} y="4" width={Math.max(1, x(q3) - x(q1))} height="12" rx="2" fill="#b9d1f6" />
      {[lower, median, upper].map((n, i) => (
        <line key={i} x1={x(n)} x2={x(n)} y1="4" y2="16" stroke="#405c84" strokeWidth="1.5" />
      ))}
      <circle
        cx={x(value)}
        cy="10"
        r="4.3"
        stroke="white"
        fill={row.status === 'inside' ? '#007f73' : '#bb6300'}
      />
    </svg>
  )
}
function Values({ peers, row }: { peers: string[]; row: Row }) {
  const [offset, move] = useState(0)
  const data = useRead({ op: 'peerValues', peers, key: row.key, offset })
  return (
    <div className="peer-evidence">
      {row.median !== undefined && (
        <p>
          Median {format(row.median)} {row.unit} · Unteres Quartil {format(row.q1!)} · Oberes
          Quartil {format(row.q3!)}
        </p>
      )}
      {data?.items.map((r) => (
        <div key={r.variant} className="peer-entry">
          <strong>{r.variant}</strong>
          <code title={r.hash}>{short(r.hash)}</code>
          {r.reason ? (
            <small>{skipped[r.reason]}</small>
          ) : (
            <strong>
              {format(r.value!)} {row.unit}
            </strong>
          )}
        </div>
      ))}
      {data && data.total > peerSize && (
        <Pager offset={offset} total={data.total} size={peerSize} change={move} />
      )}
    </div>
  )
}
function Results({ peers }: { peers: string[] }) {
  const [offset, move] = useState(0),
    [filter, setFilter] = useState<PeerFilter>('all'),
    [search, find] = useState(''),
    [key, expand] = useState('')
  const result = useRead({ op: 'peers', peers, offset, filter, search })
  const reset = () => {
    move(0)
    expand('')
  }
  return (
    <section className="card" aria-busy={!result}>
      <div className="diff-tools">
        <h2>Streuung je Parameter</h2>
        {result && <small>{result.unique} unterschiedliche Referenzstände</small>}
        <div className="search">
          <Search />
          <input
            aria-label="Parameter suchen"
            placeholder="Name oder Beschreibung …"
            value={search}
            onChange={(e) => {
              find(e.target.value)
              reset()
            }}
          />
        </div>
      </div>
      <div className="diff-filters">
        {(Object.keys(names) as PeerFilter[]).map((k) => (
          <button
            key={k}
            aria-label={names[k]}
            aria-pressed={filter === k}
            onClick={() => {
              setFilter(k)
              reset()
            }}
          >
            {names[k]} <b>{result?.counts[k] ?? '…'}</b>
          </button>
        ))}
      </div>
      {!result ? (
        <div role="status" className="empty">
          Referenzen werden ausgewertet …
        </div>
      ) : (
        <>
          <div className="peer-head" aria-hidden="true">
            <span>Parameter · Zielwert</span>
            <span>Nutzbare Werte</span>
            <span>Vergleichsbereich</span>
            <span>Ergebnis</span>
            <span>Referenzen</span>
          </div>
          {result.items.map((row) => (
            <article key={row.key} className="peer-row">
              <div>
                <strong>{row.key}</strong>
                <small>
                  {row.value === undefined ? 'Wert fehlt' : format(row.value) + ' ' + row.unit}
                </small>
              </div>
              <div>
                <strong>
                  {row.n} / {peers.length}
                </strong>
                <small>nutzbar</small>
              </div>
              <div>
                {row.reason ? (
                  <small>{reasons[row.reason]}</small>
                ) : (
                  <>
                    <strong>
                      {format(row.lower!)} … {format(row.upper!)} {row.unit}
                    </strong>
                    <Band row={row} />
                  </>
                )}
              </div>
              <span
                className={
                  'state ' +
                  (row.status === 'outlier' ? 'blocked' : row.status === 'inside' ? '' : 'ready')
                }
              >
                {names[row.status]}
              </span>
              <button
                aria-label={'Einzelwerte ' + row.key}
                aria-expanded={key === row.key}
                onClick={() => expand(row.key === key ? '' : row.key)}
              >
                Einzelwerte <ChevronDown />
              </button>
              {key === row.key && <Values row={row} peers={peers} />}
            </article>
          ))}
          {!result.total && <div className="empty">Keine passenden Parameter.</div>}
          <Pager
            offset={offset}
            total={result.total}
            size={peerSize}
            change={(n) => {
              expand('')
              move(n)
            }}
          />
        </>
      )}
    </section>
  )
}

export function PeerBoard() {
  const { variants, v, hash } = useWorkspace()
  const [selected, select] = useState<string[]>([]),
    [checked, show] = useState(false),
    [search, setSearch] = useState('')
  const xcu = variants[v]!.xcu
  const candidates = Object.keys(variants)
    .filter((name) => name !== v && variants[name]!.xcu === xcu)
    .sort()
  const visible = candidates.filter((name) =>
    name.toLowerCase().includes(search.trim().toLowerCase()),
  )
  const chosen = new Set(selected)
  function update(names: string[]) {
    select(names)
    show(false)
  }
  return (
    <div className="project-desk">
      <section className="card peer-setup">
        <h2>
          <ListChecks /> Vergleichsgruppe
        </h2>
        <p>
          Prüfziel ist die aktive Variante{' '}
          <strong>
            {v} · {xcu}
          </strong>{' '}
          (<code>{short(hash)}</code>). Wähle nur Varianten mit vergleichbarem Einsatzzweck.
        </p>
        {!candidates.length ? (
          <div className="empty">Für diese xCU gibt es noch keine weitere Variante.</div>
        ) : (
          <>
            <div className="peer-tools">
              <div className="search">
                <Search />
                <input
                  aria-label="Referenzen suchen"
                  placeholder="Varianten suchen …"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <button
                disabled={!visible.length}
                onClick={() => update([...new Set([...selected, ...visible])])}
              >
                Alle Treffer wählen
              </button>
              <button disabled={!selected.length} onClick={() => update([])}>
                Auswahl leeren
              </button>
            </div>
            <div className="peer-choices">
              {visible.map((name) => (
                <label key={name}>
                  <input
                    type="checkbox"
                    aria-label={'Referenz ' + name}
                    checked={chosen.has(name)}
                    onChange={(e) =>
                      update(
                        e.target.checked ? [...selected, name] : selected.filter((s) => s !== name),
                      )
                    }
                  />
                  {name}
                  <code title={variants[name]!.head}>{short(variants[name]!.head)}</code>
                </label>
              ))}
              {!visible.length && <small>Keine Treffer.</small>}
            </div>
            <div className="peer-action">
              <small>
                {selected.length} von {candidates.length} Varianten ausgewählt
              </small>
              <button
                className="primary"
                disabled={!selected.length || checked}
                onClick={() => show(true)}
              >
                Gruppe prüfen
              </button>
            </div>
          </>
        )}
      </section>
      <div className="board-note">
        Ab vier nutzbaren Referenzständen liegt der Vergleichsbereich zwischen Q1 − 1,5 × IQR und Q3
        + 1,5 × IQR. Das blaue Feld zeigt die mittleren 50 % der Werte, der Punkt den Zielwert.
        Identische Revisionen zählen nur einmal. Die Prüfung gibt Hinweise und ändert den
        Freigabestatus nicht.
      </div>
      {checked && <Results peers={selected} />}
    </div>
  )
}
