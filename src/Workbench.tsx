import { useState, useMemo, useDeferredValue } from 'react'
import {
  ArrowDownUp,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleDashed,
  FileClock,
  Filter,
  GitCommitHorizontal,
  Layers,
  LockKeyhole,
  Minus,
  Plus,
  Search,
  ShieldAlert,
  TriangleAlert,
} from 'lucide-react'
import { canWrite, head, regulated, schema } from './core'
import { physical, type Param } from './formats'
import { address, format, Note, short, stamp, useWorkspace } from './workspace'

function Metrics() {
  const { p, v, analysis, go } = useWorkspace(),
    r = head(p, v)
  const total = useMemo(() => Object.keys(schema(p, r).params).length, [p, r])
  const bad = useMemo(() => Object.keys(analysis.findings).length, [analysis])
  const count = useMemo(() => Object.values(p.revs).filter((row) => row.v === v).length, [p, v])
  return (
    <section className="metrics card">
      <div>
        <i className="tint blue">
          <Layers />
        </i>
        <div>
          <small>Parameter</small>
          <strong>{total}</strong>
        </div>
      </div>
      <div>
        <i className="tint">
          <CircleCheck />
        </i>
        <div>
          <small>Im Bereich</small>
          <strong>{total - bad}</strong>
        </div>
      </div>
      <div>
        <i className="tint yellow">
          <TriangleAlert />
        </i>
        <div>
          <small>Prüfbefunde</small>
          <strong>{bad}</strong>
        </div>
      </div>
      <button onClick={() => go('Audit-Log')}>
        <i className="tint violet">
          <GitCommitHorizontal />
        </i>
        <div>
          <small>Revisionen</small>
          <strong>{count}</strong>
        </div>
        <ChevronRight />
      </button>
    </section>
  )
}
function Trend({ points }: { points: number[] }) {
  if (points.length < 2) return null
  const lo = Math.min(...points),
    range = Math.max(...points) - lo
  const xy = points.map(
    (y, i) =>
      [
        4 + (i * 124) / (points.length - 1),
        range === 0 ? 23 : 39 - (32 * (y - lo)) / range,
      ] as const,
  )
  const path = xy.map(([x, y]) => x + ',' + y).join(' ')
  return (
    <svg
      className="trend"
      viewBox="0 0 132 48"
      role="img"
      aria-label={'Bisherige Werte ' + points.map(format).join(', ')}
    >
      <defs>
        <linearGradient id="wash" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#10b7a0" stopOpacity=".25" />
          <stop offset="100%" stopColor="#10b7a0" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={'4,47 ' + path + ' 128,47'} fill="url(#wash)" />
      <polyline points={path} fill="none" stroke="#009887" strokeWidth="2" strokeLinejoin="round" />
      {xy.map(([x, y], i) => (
        <circle
          key={i}
          cx={x}
          cy={y}
          r={i === xy.length - 1 ? 3.5 : 2.5}
          fill={i === xy.length - 1 ? '#008575' : 'white'}
          stroke="#009887"
          strokeWidth="1.5"
        />
      ))}
    </svg>
  )
}
function Metadata({ def }: { def: Param }) {
  const { p, v, commit, user, busy } = useWorkspace(),
    meta = head(p, v).meta[def.key]
  const [attrs, setAttrs] = useState(
    Object.entries({ RXSWIN: '', 'Regulation Number': '', ...meta?.attributes }),
  )
  const [note, setNote] = useState(''),
    [label, setLabel] = useState(meta?.label ?? '')
  const can = user === 'pilot' || user === 'admin'
  return (
    <div className="stack">
      {attrs.map(([key, value], i) => (
        <label key={i}>
          {i < 2 ? (
            key
          ) : (
            <input
              placeholder="Attributname"
              value={key}
              onChange={(e) =>
                setAttrs(attrs.map((a, j) => (j === i ? [e.target.value, value] : a)))
              }
            />
          )}
          <input
            placeholder="Wert"
            value={value}
            disabled={!can}
            onChange={(e) => setAttrs(attrs.map((a, j) => (j === i ? [key, e.target.value] : a)))}
          />
        </label>
      ))}
      {can && (
        <button onClick={() => setAttrs([...attrs, ['', '']])}>
          <Plus />
          Attribut
        </button>
      )}
      <label>
        Status
        <select
          value={label}
          disabled={!can}
          onChange={(e) => setLabel(e.target.value as typeof label)}
        >
          <option value="">Ohne Label</option>
          <option value="critical">Kritisch</option>
          <option value="checked">Geprüft</option>
          <option value="draft">Entwurf</option>
        </select>
      </label>
      {can && (
        <>
          <Note value={note} change={setNote} />
          <button
            className="primary"
            disabled={!note.trim() || busy || new Set(attrs.map((a) => a[0])).size !== attrs.length}
            onClick={() =>
              commit(
                {
                  kind: 'metadata',
                  v,
                  key: def.key,
                  label,
                  attributes: Object.fromEntries(attrs.filter((a) => a[1].trim())),
                },
                note,
              )
            }
          >
            Attribute speichern
          </button>
        </>
      )}
    </div>
  )
}
function Inspector({ def }: { def: Param }) {
  const { p, v, user, analysis, commit, busy } = useWorkspace(),
    { raw, history, findings } = analysis
  const key = def.key,
    x = raw[key],
    value = x === undefined ? undefined : physical(def, x)
  const [edit, setEdit] = useState(x?.toString() ?? ''),
    [note, setNote] = useState(''),
    [tab, setTab] = useState('Wert')
  const can = canWrite(p, user, def),
    series = [...(history[key] ?? [])].reverse()
  if (value !== undefined) series.push(value)
  const edited = edit.trim() === '' ? undefined : Number(edit)
  let candidate: number | undefined
  if (edited !== undefined) {
    try {
      candidate = physical(def, edited)
    } catch {
      candidate = NaN
    }
  }
  const invalid =
    candidate !== undefined &&
    (!Number.isFinite(candidate) || candidate > def.max || candidate < def.min)
  const entries = p.log
    .filter(
      (e) =>
        p.revs[e.hash]?.patch[key] !== undefined &&
        p.revs[e.hash]?.schema === head(p, v).schema &&
        p.revs[e.hash]?.v === v,
    )
    .reverse()
  const protectedKey = regulated(def, head(p, v).meta[key])
  return (
    <section className="card detail">
      <div className="intro">
        <div className="flex items-center justify-between gap-2">
          <code className="code">{def.key}</code>
          <span className="pill">{def.type}</span>
        </div>
        <h2>{def.title || def.key}</h2>
      </div>
      <div className="tabs">
        {['Wert', 'Verlauf', 'Attribute'].map((t) => (
          <button key={t} aria-pressed={t === tab} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>
      <div className="pad">
        {tab === 'Attribute' ? (
          <Metadata def={def} />
        ) : tab === 'Verlauf' ? (
          <div className="stack">
            {!entries.length && <p>Noch keine Änderung in dieser Variante.</p>}
            {entries.map((e) => (
              <div className="history" key={e.hash}>
                <strong>
                  {format(physical(def, p.revs[e.hash]!.patch[key]!))} {def.unit}
                </strong>
                <small>
                  {stamp(e.at)} · {short(e.hash)}
                </small>
                <p>{e.note}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="stack">
            <div>
              <div className="readout">
                <div>
                  <small>Aktueller Wert</small>
                  <div className="value">
                    {value === undefined ? '–' : format(value)} <span>{def.unit}</span>
                  </div>
                </div>
                <Trend points={series.slice(-10)} />
              </div>
              <div className="limits">
                <span>
                  Min. <strong>{format(def.min)}</strong>
                </span>
                <span>
                  Max. <strong>{format(def.max)}</strong>
                </span>
              </div>
            </div>
            {findings[key] && <div className="notice">{findings[key].join(' · ')}</div>}
            {protectedKey && (
              <div className="notice">
                <ShieldAlert />
                Änderungen erfordern ein Review.
              </div>
            )}
            <div className="line" />
            <div>
              <label htmlFor="raw">Rohwert</label>
              <div className="stepper">
                <button
                  aria-label="Verringern"
                  disabled={!can}
                  onClick={() => setEdit(String(Number(edit) - 1))}
                >
                  <Minus />
                </button>
                <input
                  id="raw"
                  type="number"
                  step="any"
                  disabled={!can}
                  value={edit}
                  onChange={(e) => setEdit(e.target.value)}
                />
                <button
                  aria-label="Erhöhen"
                  disabled={!can}
                  onClick={() => setEdit(String(Number(edit) + 1))}
                >
                  <Plus />
                </button>
              </div>
              {candidate !== undefined && edited !== x && (
                <small className={invalid ? 'warn' : ''}>
                  Vorschau ·{' '}
                  {Number.isFinite(candidate)
                    ? format(candidate) + ' ' + def.unit
                    : 'Keine Umrechnung'}
                  {invalid && Number.isFinite(candidate) ? ' · Grenzwert verletzt' : ''}
                </small>
              )}
            </div>
            {can ? (
              <>
                <Note value={note} change={setNote} />
                <button
                  disabled={
                    busy ||
                    edited === undefined ||
                    !Number.isFinite(edited) ||
                    !Number.isFinite(candidate) ||
                    edited === x ||
                    !note.trim()
                  }
                  className="primary full"
                  onClick={() => commit({ kind: 'write', v, patch: { [key]: Number(edit) } }, note)}
                >
                  <Check />
                  Änderung speichern
                </button>
              </>
            ) : (
              <div className="info">
                <LockKeyhole />
                Nur Leserechte
              </div>
            )}
            {entries[0] && (
              <div className="last">
                <FileClock />
                <div>
                  <small>Letzte Änderung · {stamp(entries[0].at)}</small>
                  <p>{entries[0].note}</p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
export function Workbench() {
  const { v, p, analysis } = useWorkspace(),
    r = head(p, v),
    params = schema(p, r).params
  const [query, setQuery] = useState(''),
    [filter, setFilter] = useState(''),
    [selected, setSelected] = useState(() => Object.keys(params)[0]!)
  const [offset, setOffset] = useState(0),
    [sorted, setSorted] = useState(false)
  const q = useDeferredValue(query.trim().toLowerCase())
  const rows = useMemo(() => Object.values(params), [params])
  // Build once per schema and reuse the normalized representation for successive keystrokes.
  const index = useMemo(
    () => rows.map((d) => [d.title, d.key, d.group, address(d)].join(' ').toLowerCase()),
    [rows],
  )
  const groups = useMemo(() => [...new Set(rows.map((d) => d.group))], [rows])
  const visible = useMemo(() => {
    const arr =
      !q && !filter
        ? rows
        : rows.filter(
            (d, i) =>
              (!q || index[i]!.includes(q)) &&
              (!filter ||
                (filter === '!'
                  ? analysis.findings[d.key]
                  : filter === '*'
                    ? regulated(d, r.meta[d.key])
                    : filter === d.group)),
          )
    return sorted ? [...arr].sort((a, b) => a.key.localeCompare(b.key, 'de')) : arr
  }, [rows, index, analysis, q, filter, sorted, r])
  const current = (selected && visible.find((d) => d.key === selected)) || visible[0]
  const start = offset < visible.length ? offset : 0,
    size = 8
  const reset = () => {
    setOffset(0)
    setSelected('')
  }
  return (
    <>
      <Metrics />
      <div className="workgrid">
        <section className="card catalogue">
          <div className="tools">
            <h2>
              Parameter <span className="pill">{visible.length}</span>
            </h2>
            <div className="search">
              <Search />
              <input
                aria-label="Parameter suchen"
                placeholder="Suchen …"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  reset()
                }}
              />
            </div>
            <div className={'filter ' + (filter ? 'filtered' : '')}>
              <Filter />
              <select
                aria-label="Parameter filtern"
                value={filter}
                onChange={(e) => {
                  setFilter(e.target.value)
                  reset()
                }}
              >
                <option value="">Alle Parameter</option>
                <option value="!">Prüfbefunde</option>
                <option value="*">Homologation</option>
                {groups.map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </div>
          </div>
          {filter && (
            <button className="reset" onClick={() => setFilter('')}>
              Filter entfernen ·{' '}
              {filter === '!' ? 'Befunde' : filter === '*' ? 'Homologation' : filter} ×
            </button>
          )}
          <div className="paramrow cols">
            <button
              onClick={() => {
                setSorted(!sorted)
                reset()
              }}
            >
              Parameter
              <ArrowDownUp />
            </button>
            <span>Adresse</span>
            <span>Wert</span>
            <span>Einheit</span>
            <span>Status</span>
          </div>
          {visible.slice(start, start + size).map((d) => {
            const x = analysis.raw[d.key],
              flags = analysis.findings[d.key],
              m = r.meta[d.key]
            return (
              <button
                className={'paramrow item ' + (d === current ? 'selected' : '')}
                key={d.key}
                onClick={() => {
                  setSelected(d.key)
                  if (matchMedia('(max-width: 780px)').matches)
                    requestAnimationFrame(() =>
                      document.querySelector('.detail')?.scrollIntoView({ block: 'start' }),
                    )
                }}
                aria-pressed={d === current}
              >
                <div>
                  <strong>
                    {d.title || d.key}
                    {regulated(d, m) && <ShieldAlert className="warn" />}
                    {m?.label && <i className={'tag ' + m.label} />}
                  </strong>
                  <code>{d.key}</code>
                </div>
                <code>{address(d)}</code>
                <strong>{x === undefined ? '–' : format(physical(d, x))}</strong>
                <span>{d.unit || '–'}</span>
                <span title={flags?.join(', ') ?? 'Im Bereich'}>
                  {x === undefined ? (
                    <CircleDashed aria-label="Fehlt" />
                  ) : flags ? (
                    <TriangleAlert className="warn" aria-label="Auffällig" />
                  ) : (
                    <CircleCheck aria-label="Im Bereich" className="ok" />
                  )}
                </span>
              </button>
            )
          })}
          {!visible.length && (
            <div className="empty">
              Keine passenden Parameter.{' '}
              <button
                onClick={() => {
                  setQuery('')
                  setFilter('')
                  reset()
                }}
              >
                Alle zeigen
              </button>
            </div>
          )}
          <div className="pager">
            <small>
              {visible.length ? start + 1 : 0}–{Math.min(start + size, visible.length)} von{' '}
              {visible.length}
            </small>
            <div className="flex gap-2">
              <button
                aria-label="Zurück"
                disabled={!start}
                onClick={() => {
                  setOffset(start - size)
                  setSelected(visible[start - size]!.key)
                }}
              >
                <ChevronLeft />
              </button>
              <button
                aria-label="Weiter"
                disabled={start + size >= visible.length}
                onClick={() => {
                  setOffset(start + size)
                  setSelected(visible[start + size]!.key)
                }}
              >
                <ChevronRight />
              </button>
            </div>
          </div>
        </section>
        {current && <Inspector key={r.hash + current.key} def={current} />}
      </div>
    </>
  )
}
