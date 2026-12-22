import { useState, useEffect, useRef } from 'react'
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
import { address, pageSize, type Detail } from './protocol'
import { format, Note, short, stamp, useWorkspace, useQuery, useRead, usePages } from './workspace'

function Metrics() {
  const { total, findingCount: bad, revisionCount: count, go } = useWorkspace()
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
function Metadata({ def }: { def: Detail }) {
  const { v, commit, user, busy } = useWorkspace(),
    meta = def.meta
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
function History({ def }: { def: Detail }) {
  const { items, more, total } = usePages({ op: 'history', key: def.key }, 'Weitere Änderungen')
  return (
    <div className="stack">
      {total === 0 && <p>Noch keine Änderung in dieser Variante.</p>}
      {items.map((e) => (
        <div className="history" key={e.hash}>
          <strong>
            {format(e.value)} {def.unit}
          </strong>
          <small>
            {stamp(e.at)} · {short(e.hash)}
          </small>
          <p>{e.note}</p>
        </div>
      ))}
      {more}
    </div>
  )
}
function Inspector({ def, waiting }: { def: Detail; waiting: boolean }) {
  const { v, user, commit, busy } = useWorkspace()
  const { key, raw: x, value, flags, last } = def
  const [edit, setEdit] = useState(x?.toString() ?? ''),
    [note, setNote] = useState(''),
    [tab, setTab] = useState('Wert')
  const can = user === 'pilot' || user === 'admin' || (user === 'engineer' && def.engineer)
  const series = [...def.history].reverse()
  if (value !== undefined) series.push(value)
  const edited = edit.trim() === '' ? undefined : Number(edit)
  const converted = useRead(
    def.tabular && edited !== undefined && edited !== x && Number.isFinite(edited)
      ? { op: 'convert', key, raw: edited }
      : undefined,
  )
  const candidate =
    edited === undefined
      ? undefined
      : edited === x
        ? value
        : def.tabular
          ? converted === null
            ? NaN
            : converted
          : def.factor * edited + def.offset
  const invalid =
    candidate !== undefined &&
    (!Number.isFinite(candidate) || candidate > def.max || candidate < def.min)
  return (
    <section className="card detail" inert={waiting}>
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
          <History def={def} />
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
            {flags && <div className="notice">{flags.join(' · ')}</div>}
            {def.regulated && (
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
            {last && (
              <div className="last">
                <FileClock />
                <div>
                  <small>Letzte Änderung · {stamp(last.at)}</small>
                  <p>{last.note}</p>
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
  const { hash, first, groups, taskLink, go } = useWorkspace()
  const [query, setQuery] = useState(''),
    [filter, setFilter] = useState(taskLink?.group ?? ''),
    [selected, setSelected] = useState('')
  const [offset, setOffset] = useState(0),
    [sorted, setSorted] = useState(false)
  const search = query.trim().toLowerCase()
  const initial = !search && !filter && !sorted && !offset && !selected
  const { value: loaded, previous } = useQuery(
    initial ? undefined : { op: 'catalogue', search, filter, selected, offset, sorted },
  )
  // Keep the last page in place while waiting, but never edit a row from an old query.
  const waiting = !initial && !loaded
  const data = initial ? first : (loaded ?? previous ?? first)
  const { rows: visible, detail: current, total, offset: start } = data
  const size = pageSize
  const scroll = useRef(false)
  useEffect(() => {
    if (!waiting && current && scroll.current && current.key === selected) {
      scroll.current = false
      document.querySelector('.detail')?.scrollIntoView({ block: 'start' })
    }
  }, [current, selected, waiting])
  const reset = () => {
    setOffset(0)
    setSelected('')
  }
  return (
    <>
      {taskLink && (
        <button className="back-task" onClick={() => go('Aufgaben', taskLink)}>
          <ChevronLeft />
          Zurück zu {taskLink.id}
        </button>
      )}
      <Metrics />
      <div className="workgrid">
        <section className="card catalogue" aria-busy={waiting}>
          <div className="tools">
            <h2>
              Parameter <span className="pill">{waiting ? '…' : total}</span>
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
            <button
              className="reset"
              onClick={() => {
                setFilter('')
                reset()
              }}
            >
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
          {visible.map((d) => {
            const { value, flags } = d
            return (
              <button
                className={'paramrow item ' + (d.key === current?.key ? 'selected' : '')}
                key={d.key}
                inert={waiting}
                onClick={() => {
                  setSelected(d.key)
                  scroll.current = matchMedia('(max-width: 780px)').matches
                }}
                aria-pressed={d.key === current?.key}
              >
                <div>
                  <strong>
                    {d.title || d.key}
                    {d.regulated && <ShieldAlert className="warn" />}
                    {d.label && <i className={'tag ' + d.label} />}
                  </strong>
                  <code>{d.key}</code>
                </div>
                <code>{address(d)}</code>
                <strong>{value === undefined ? '–' : format(value)}</strong>
                <span>{d.unit || '–'}</span>
                <span title={flags?.join(', ') ?? 'Im Bereich'}>
                  {value === undefined ? (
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
          {!waiting && !total && (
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
              {total ? start + 1 : 0}–{Math.min(start + size, total)} von {total}
            </small>
            <div className="flex gap-2">
              <button
                aria-label="Zurück"
                disabled={waiting || !start}
                onClick={() => {
                  setOffset(start - size)
                  setSelected('')
                }}
              >
                <ChevronLeft />
              </button>
              <button
                aria-label="Weiter"
                disabled={waiting || start + size >= total}
                onClick={() => {
                  setOffset(start + size)
                  setSelected('')
                }}
              >
                <ChevronRight />
              </button>
            </div>
          </div>
        </section>
        {current && <Inspector key={hash + current.key} def={current} waiting={waiting} />}
      </div>
    </>
  )
}
