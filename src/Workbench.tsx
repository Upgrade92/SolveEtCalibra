import { formulaNumber } from './formula'
import { fitsMask, rawMask } from './bit-mask'
import { ActionButton } from './ActionButton'
import { useI18n } from './i18n'
import { useId, useState, useEffect, useRef, useLayoutEffect } from 'react'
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
import {
  Note,
  short,
  useWorkspace,
  useSampleLabels,
  useQuery,
  useRead,
  usePages,
} from './workspace'

function Metrics() {
  const { tr, parameters } = useI18n()

  const { total, findingCount: bad, revisionCount: count, go } = useWorkspace()
  return (
    <section className="metrics card">
      <div>
        <i className="tint blue">
          <Layers />
        </i>
        <div>
          <small>{parameters()}</small>
          <strong>{total}</strong>
        </div>
      </div>
      <div>
        <i className="tint">
          <CircleCheck />
        </i>
        <div>
          <small>{tr('Im Bereich')}</small>
          <strong>{total - bad}</strong>
        </div>
      </div>
      <div>
        <i className="tint yellow">
          <TriangleAlert />
        </i>
        <div>
          <small>{tr('Prüfbefunde')}</small>
          <strong>{bad}</strong>
        </div>
      </div>
      <button onClick={() => go('Audit-Log')}>
        <i className="tint violet">
          <GitCommitHorizontal />
        </i>
        <div>
          <small>{tr('Revisionen')}</small>
          <strong>{count}</strong>
        </div>
        <ChevronRight />
      </button>
    </section>
  )
}
function Trend({ points }: { points: number[] }) {
  const { tr, format } = useI18n()

  const wash = useId()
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
      aria-label={tr('Bisherige Werte ') + points.map(format).join(', ')}
    >
      <defs>
        <linearGradient id={wash} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#10b7a0" stopOpacity=".25" />
          <stop offset="100%" stopColor="#10b7a0" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={'4,47 ' + path + ' 128,47'} fill={`url(#${wash})`} />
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
// Only the active variant and revision may restore these fields. The parent
// replaces the buffer when that context changes. Never send it to the worker.
export type EditorDraft = {
  catalogue?: { query: string; filter: string; selected: string; offset: number; sorted: boolean }
  value?: { key: string; label: string; edit: string; note: string; tab: string }
  attributes?: { key: string; attrs: [string, string][]; note: string; label: Detail['label'] | '' }
}

function Metadata({ def, draft }: { def: Detail; draft: EditorDraft }) {
  const { tr } = useI18n()

  const { v, commit, user, busy } = useWorkspace(),
    meta = def.meta
  const saved = draft.attributes?.key === def.key ? draft.attributes : undefined
  const [attrs, setAttrs] = useState(
    saved?.attrs ?? Object.entries({ RXSWIN: '', 'Regulation Number': '', ...meta?.attributes }),
  )
  const [note, setNote] = useState(saved?.note ?? ''),
    [label, setLabel] = useState(saved?.label ?? meta?.label ?? '')
  useLayoutEffect(() => {
    draft.attributes = { key: def.key, attrs, note, label }
  }, [draft, def.key, attrs, note, label])
  const can = user === 'pilot' || user === 'admin'
  return (
    <div className="stack">
      {attrs.map(([key, value], i) => (
        <label key={i}>
          {i < 2 ? (
            key
          ) : (
            <input
              placeholder={tr('Attributname')}
              value={key}
              onChange={(e) =>
                setAttrs(attrs.map((a, j) => (j === i ? [e.target.value, value] : a)))
              }
            />
          )}
          <input
            placeholder={tr('Wert')}
            value={value}
            disabled={!can}
            onChange={(e) => setAttrs(attrs.map((a, j) => (j === i ? [key, e.target.value] : a)))}
          />
        </label>
      ))}
      {can && (
        <button onClick={() => setAttrs([...attrs, ['', '']])}>
          <Plus />
          {tr('Attribut')}
        </button>
      )}
      <label>
        {tr('Status')}
        <select
          value={label}
          disabled={!can}
          onChange={(e) => setLabel(e.target.value as typeof label)}
        >
          <option value="">{tr('Ohne Label')}</option>
          <option value="critical">{tr('Kritisch')}</option>
          <option value="checked">{tr('Geprüft')}</option>
          <option value="draft">{tr('Entwurf')}</option>
        </select>
      </label>
      {can && (
        <>
          <Note value={note} change={setNote} />
          <ActionButton
            why={busy ? 'busy' : !note.trim() ? 'note' : 'attr'}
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
            {tr('Attribute speichern')}
          </ActionButton>
        </>
      )}
    </div>
  )
}
function History({ def }: { def: Detail }) {
  const { tr, format, stamp, displayNote } = useI18n()

  const { items, more, total } = usePages({ op: 'history', key: def.key }, tr('Weitere Änderungen'))
  return (
    <div className="stack">
      {total === 0 && <p>{tr('Noch keine Änderung in dieser Variante.')}</p>}
      {items.map((e) => (
        <div className="history" key={e.hash}>
          <strong>
            {e.text ? e.text + ' · ' + format(e.value) : format(e.value)} {def.unit}
          </strong>
          <small>
            {stamp(e.at)} · {short(e.hash)}
          </small>
          <p>{displayNote(e)}</p>
        </div>
      ))}
      {more}
    </div>
  )
}
function Inspector({ def, waiting, draft }: { def: Detail; waiting: boolean; draft: EditorDraft }) {
  const { tr, format, stamp, displayNote } = useI18n()
  const { parameterTitle } = useSampleLabels()

  const { v, user, commit, busy } = useWorkspace()
  const id = useId()
  const { key, raw: x, value, flags, last } = def
  const saved = draft.value?.key === key ? draft.value : undefined
  const [label, setLabel] = useState(saved?.label ?? '')
  const [edit, setEdit] = useState(saved?.edit ?? x?.toString() ?? ''),
    [note, setNote] = useState(saved?.note ?? ''),
    [tab, setTab] = useState(saved?.tab ?? 'Wert')
  useLayoutEffect(() => {
    if (!waiting) draft.value = { key, label, edit, note, tab }
  }, [draft, key, label, edit, note, tab, waiting])
  const can = user === 'pilot' || user === 'admin' || (user === 'engineer' && def.engineer)
  function changeRaw(next: string) {
    setLabel('')
    setEdit(next)
  }
  const series = [...def.history].reverse()
  if (value !== undefined) series.push(value)
  const edited = edit.trim() === '' ? undefined : Number(edit)
  const textResult = useRead(def.verbal && label ? { op: 'verbal', key, input: label } : undefined)
  // Formula and verbal methods are mutually exclusive. Both keep the
  // uncommitted entry in the same locale-independent draft.
  const input = label.trim().replace(',', '.')
  const setpoint = def.formula ? formulaNumber(input) : NaN
  const proposed = useRead(
    def.formula && Number.isFinite(setpoint) ? { op: 'inverse', key, value: setpoint } : undefined,
  )
  const badSetpoint = !!label && (!Number.isFinite(setpoint) || proposed === null)
  const mapped = useRead(
    def.verbal && edited !== undefined && edited !== x && Number.isFinite(edited)
      ? { op: 'verbal', key, input: edited }
      : undefined,
  )
  const numeric = useRead(
    !def.verbal &&
      (def.tabular || def.formula) &&
      edited !== undefined &&
      edited !== x &&
      Number.isFinite(edited)
      ? { op: 'convert', key, raw: edited }
      : undefined,
  )
  const converted = def.verbal ? (mapped === null ? null : mapped?.raw) : numeric
  const candidate =
    edited === undefined
      ? undefined
      : edited === x
        ? value
        : def.tabular || def.formula
          ? converted === null
            ? NaN
            : converted
          : def.factor * edited + def.offset
  const outsideMask = !!def.bitMask && edited !== undefined && !fitsMask(def.bitMask, edited)
  const invalid =
    outsideMask ||
    (candidate !== undefined &&
      (!Number.isFinite(candidate) || candidate > def.max || candidate < def.min))
  const missing = edited === undefined && x !== undefined
  const preview = outsideMask
    ? tr('Der Rohwert passt nicht in die Bitmaske.')
    : missing
      ? tr('Bitte eine Zahl eingeben.')
      : candidate === undefined || edited === x
        ? ''
        : !Number.isFinite(candidate)
          ? def.formula
            ? tr('Rohwert außerhalb des gültigen Formelbereichs.')
            : tr('Vorschau ·') + ' ' + tr('Keine Umrechnung')
          : tr('Vorschau ·') +
            ' ' +
            (mapped?.text ?? format(candidate) + ' ' + def.unit) +
            (invalid ? tr(' · Grenzwert verletzt') : '')
  // Keep the visual preview and field description immediate. Speak only after a typing pause.
  const [announcement, announce] = useState('')
  useEffect(() => {
    const timer = setTimeout(() => announce(preview), 350)
    return () => clearTimeout(timer)
  }, [preview])
  return (
    <section className="card detail" inert={waiting}>
      <button
        className="ws-skip"
        onClick={() => document.querySelector<HTMLElement>('.body h1')?.focus()}
      >
        {tr('Zurück zum Seitenanfang')}
      </button>
      <div className="intro">
        <div className="flex items-center justify-between gap-2">
          <code className="code">{def.key}</code>
          <span className="pill">{def.type}</span>
        </div>
        <h2>{parameterTitle(def.key, def.title) || def.key}</h2>
        {def.bitMask && (
          <small className="source-origin" id={id + '-mask'}>
            <code>BIT_MASK {def.bitMask}</code> · {tr('Rohwertmaske')}{' '}
            <code>0x{rawMask(def.bitMask).toString(16).toUpperCase()}</code>
          </small>
        )}
        {def.origin && (
          <small className="source-origin">
            {tr('A2L-Quelle')} · <code>{def.origin.path}</code> · {tr('Zeile')} {def.origin.line} ·{' '}
            {tr('Spalte')} {def.origin.column}
          </small>
        )}
      </div>
      <div className="tabs">
        {(['Wert', 'Verlauf', 'Attribute'] as const).map((t) => (
          <button
            key={t}
            data-parameter-target={t === tab && (!can || tab !== 'Wert') ? '' : undefined}
            aria-pressed={t === tab}
            onClick={() => setTab(t)}
          >
            {tr(t)}
          </button>
        ))}
      </div>
      <div className="pad">
        {tab === 'Attribute' ? (
          <Metadata def={def} draft={draft} />
        ) : tab === 'Verlauf' ? (
          <History def={def} />
        ) : (
          <div className="stack">
            <div>
              <div className="readout">
                <div>
                  <small>{tr('Aktueller Wert')}</small>
                  <div className="value">
                    {value === undefined ? '–' : (def.text ?? format(value))}{' '}
                    <span>{def.unit}</span>
                  </div>
                </div>
                {!def.verbal && <Trend points={series.slice(-10)} />}
              </div>
              <div className="limits" id={id + '-range'}>
                <span className="sr-only">
                  {key} · {tr('Physikalischer Bereich')}
                </span>
                <span>
                  Min. <strong>{format(def.min)}</strong>
                </span>
                <span>
                  Max. <strong>{format(def.max)}</strong>
                  <span className="sr-only"> {def.unit}</span>
                </span>
              </div>
            </div>
            {def.formula && (
              <div className="axis-info">
                <strong>{tr('Formelumrechnung')}</strong>
                <code>FORMULA · {def.formula.forward}</code>
                <code>FORMULA_INV · {def.formula.inverse}</code>
              </div>
            )}
            {def.grid && (
              <div className="axis-info">
                <strong>
                  {tr('Achsen und Layout')} · {def.grid.dimensions.join(' × ')}
                </strong>
                <code>{def.grid.layout}</code>
                {def.grid.capacity && (
                  <>
                    <div>
                      <span>{tr('Stützstellen / Kapazität')}</span>
                      <b>
                        {def.grid.dimensions.join(' × ')} / {def.grid.capacity.join(' × ')}
                      </b>
                    </div>
                    <div>
                      <code>{def.key}</code>
                      <code>{address(def)}</code>
                    </div>
                  </>
                )}
                {def.grid.embedded && (
                  <div>
                    <span>{tr('Eingebettete Achse')}</span>
                    <code>
                      STD_AXIS · {def.grid.embedded.owner}.{def.grid.embedded.axis}
                    </code>
                  </div>
                )}
                {def.grid.axes.map((a, i) => (
                  <div key={i}>
                    <code>
                      {a.embedded ? 'STD_AXIS · ' : ''}
                      {['X', 'Y', 'Z', 'Z4', 'Z5'][i]}[{a.index}] {a.ref ?? a.input}
                    </code>
                    {a.input && (
                      <b>
                        {a.value === undefined ? '–' : format(a.value)} {a.unit}
                      </b>
                    )}
                  </div>
                ))}
              </div>
            )}
            {flags && (
              <div className="notice">
                {flags.join(' · ')}
                {flags.includes('AXIS_ORDER') && (
                  <p>
                    {tr(
                      'Die Achse ist unvollständig, außerhalb der Grenzen oder nicht streng steigend.',
                    )}
                  </p>
                )}
              </div>
            )}
            {def.regulated && (
              <div className="notice">
                <ShieldAlert />
                {tr('Änderungen erfordern ein Review.')}
              </div>
            )}
            <div className="line" />
            <div>
              {def.formula && can && (
                <div className="verbal-edit">
                  <label htmlFor={id + '-physical'}>
                    {tr('Physikalischer Sollwert')}
                    {def.unit && ' · ' + def.unit}
                  </label>
                  <input
                    id={id + '-physical'}
                    inputMode="decimal"
                    maxLength={40}
                    value={label}
                    aria-invalid={badSetpoint}
                    aria-describedby={id + '-range ' + id + '-inverse'}
                    onChange={(e) => setLabel(e.target.value)}
                  />
                  <small className={badSetpoint ? 'warn' : ''} id={id + '-inverse'} role="status">
                    {badSetpoint
                      ? tr(
                          'Kein passender Rohwert innerhalb der Grenzen. Der Sollwert wird nicht gerundet.',
                        )
                      : typeof proposed === 'number'
                        ? tr('Rohwert') + ' · ' + proposed
                        : ''}
                  </small>
                  {typeof proposed === 'number' && (
                    <button type="button" onClick={() => changeRaw(String(proposed))}>
                      {tr('Rohwert übernehmen')} · {proposed}
                    </button>
                  )}
                </div>
              )}
              {def.verbal && can && (
                <div className="verbal-edit">
                  <label htmlFor={id + '-verbal'}>{tr('Tabellentext')}</label>
                  <input
                    id={id + '-verbal'}
                    maxLength={512}
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                  />
                  {label &&
                    (textResult === null ? (
                      <small className="warn">
                        {tr('Kein eindeutiger Rohwert. Bitte direkt eingeben.')}
                      </small>
                    ) : (
                      textResult && (
                        <button type="button" onClick={() => changeRaw(String(textResult.raw))}>
                          {tr('Rohwert übernehmen')} · {textResult.raw}
                        </button>
                      )
                    ))}
                </div>
              )}
              <label htmlFor={id + '-raw'}>{tr('Rohwert')}</label>
              <div className="stepper">
                <button
                  aria-label={tr('Verringern')}
                  disabled={!can}
                  onClick={() => changeRaw(String(Number(edit) - 1))}
                >
                  <Minus />
                </button>
                <input
                  id={id + '-raw'}
                  data-parameter-target={can ? '' : undefined}
                  aria-describedby={
                    id + '-range ' + id + '-preview' + (def.bitMask ? ' ' + id + '-mask' : '')
                  }
                  aria-invalid={can && (invalid || missing)}
                  type="number"
                  step="any"
                  disabled={!can}
                  value={edit}
                  onChange={(e) => changeRaw(e.target.value)}
                />
                <button
                  aria-label={tr('Erhöhen')}
                  disabled={!can}
                  onClick={() => changeRaw(String(Number(edit) + 1))}
                >
                  <Plus />
                </button>
              </div>
              <small id={id + '-preview'} className={invalid || missing ? 'warn' : ''}>
                {preview}
              </small>
              <span className="sr-only" role="status" aria-atomic="true">
                {announcement}
              </span>
            </div>
            {can ? (
              <>
                <Note value={note} change={setNote} />
                <ActionButton
                  why={
                    busy
                      ? 'busy'
                      : outsideMask
                        ? 'bitMask'
                        : def.formula && (badSetpoint || invalid)
                          ? 'formula'
                          : label
                            ? 'verbal'
                            : edited === undefined ||
                                !Number.isFinite(edited) ||
                                !Number.isFinite(candidate)
                              ? 'numeric'
                              : edited === x
                                ? 'changed'
                                : 'note'
                  }
                  disabled={
                    busy ||
                    !!label ||
                    (!!def.formula && invalid) ||
                    outsideMask ||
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
                  {tr('Änderung speichern')}
                </ActionButton>
              </>
            ) : (
              <div className="info">
                <LockKeyhole />
                {tr('Nur Leserechte')}
              </div>
            )}
            {last && (
              <div className="last">
                <FileClock />
                <div>
                  <small>
                    {tr('Letzte Änderung ·')} {stamp(last.at)}
                  </small>
                  <p>{displayNote(last)}</p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
export function Workbench({ draft }: { draft: EditorDraft }) {
  const { tr, format, parameters } = useI18n()
  const { parameterTitle, groupName } = useSampleLabels()

  const { hash, first, groups, software, taskLink, go } = useWorkspace()
  const saved = draft.catalogue
  const [query, setQuery] = useState(saved?.query ?? ''),
    [filter, setFilter] = useState(saved?.filter ?? taskLink?.group ?? ''),
    [selected, setSelected] = useState(saved?.selected ?? '')
  const [offset, setOffset] = useState(saved?.offset ?? 0),
    [sorted, setSorted] = useState(saved?.sorted ?? false)
  useLayoutEffect(() => {
    draft.catalogue = { query, filter, selected, offset, sorted }
  }, [draft, query, filter, selected, offset, sorted])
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
  // A search navigation focuses the page heading. Do not scroll it away when the worker replies.
  const scroll = useRef(false)
  useEffect(() => {
    if (!waiting && current && scroll.current && current.key === selected) {
      scroll.current = false
      document.querySelector('.ws-tool:not([hidden]) .detail')?.scrollIntoView({ block: 'start' })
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
          {tr('Zurück zu')} {taskLink.id}
        </button>
      )}
      <Metrics />
      <div className="workgrid">
        <section className="card catalogue" aria-busy={waiting}>
          <div className="tools">
            <h2>
              {parameters()} <span className="pill">{waiting ? '…' : total}</span>
            </h2>
            <div className="search">
              <Search />
              <input
                aria-label={tr('Parameter suchen')}
                placeholder={tr('Suchen …')}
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
                aria-label={tr('Parameter filtern')}
                value={filter}
                onChange={(e) => {
                  setFilter(e.target.value)
                  reset()
                }}
              >
                <option value="">{tr('Alle Parameter')}</option>
                <option value="!">{tr('Prüfbefunde')}</option>
                <option value="*">{tr('Homologation')}</option>
                {groups.map((g) => (
                  <option key={g} value={g}>
                    {groupName(g)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {software.example && !taskLink && groups.includes('Kuehlkurve') && (
            <div className="grid-shortcuts">
              {(
                [
                  ['Kuehlkurve', tr('Kennlinie'), 'FanDuty'],
                  ['Fahrpedal', tr('Kennfeld'), 'TorqueMap'],
                ] as const
              ).map(([group, type, id]) => (
                <button
                  key={group}
                  aria-pressed={filter === group && !search}
                  onClick={() => {
                    setFilter(filter === group && !search ? '' : group)
                    setQuery('')
                    reset()
                  }}
                >
                  {type} · {id}
                </button>
              ))}
            </div>
          )}
          {data.preview && (
            <div className="cell-preview">
              <table>
                <caption>
                  {data.preview.name} · {data.preview.unit} ·{' '}
                  {data.preview.axes
                    .map((axis) => axis[0]?.input + ' (' + axis[0]?.unit + ')')
                    .join(' × ')}
                </caption>
                <thead>
                  <tr>
                    {data.preview.axes[1] && <td />}
                    {data.preview.axes[0]!.map((a) => (
                      <th key={a.index} scope="col">
                        {a.value === undefined ? '–' : format(a.value)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.preview.cells.map((row, y) => {
                    const axis = data.preview!.axes[1]?.[y]
                    return (
                      <tr key={y}>
                        {axis && (
                          <th scope="row">{axis.value === undefined ? '–' : format(axis.value)}</th>
                        )}
                        {row.map((cell) => (
                          <td key={cell.key}>
                            <button
                              aria-pressed={current?.key === cell.key}
                              title={cell.key}
                              disabled={waiting}
                              onClick={() => {
                                setSelected(cell.key)
                                setOffset(Math.floor(cell.position / size) * size)
                              }}
                            >
                              <span className="sr-only">{cell.key} · </span>
                              {cell.value === undefined ? '–' : format(cell.value)}
                            </button>
                          </td>
                        ))}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
          {filter && (
            <button
              className="reset"
              onClick={() => {
                setFilter('')
                reset()
              }}
            >
              {tr('Filter entfernen ·')}{' '}
              {filter === '!'
                ? tr('Befunde')
                : filter === '*'
                  ? tr('Homologation')
                  : groupName(filter)}{' '}
              ×
            </button>
          )}
          <div className="paramrow cols">
            <button
              onClick={() => {
                setSorted(!sorted)
                reset()
              }}
            >
              {tr('Parameter')}
              <ArrowDownUp />
            </button>
            <span>{tr('Adresse')}</span>
            <span>{tr('Wert')}</span>
            <span>{tr('Einheit')}</span>
            <span>{tr('Status')}</span>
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
                    {parameterTitle(d.key, d.title) || d.key}
                    {d.regulated && <ShieldAlert className="warn" />}
                    {d.label && <i className={'tag ' + d.label} />}
                  </strong>
                  <code>{d.key}</code>
                </div>
                <code>{address(d)}</code>
                <strong title={d.text}>
                  {value === undefined ? '–' : (d.text ?? format(value))}
                </strong>
                <span>{d.unit || '–'}</span>
                <span title={flags?.join(', ') ?? tr('Im Bereich')}>
                  {value === undefined ? (
                    <CircleDashed aria-label={tr('Fehlt')} />
                  ) : flags ? (
                    <TriangleAlert className="warn" aria-label={tr('Auffällig')} />
                  ) : (
                    <CircleCheck aria-label={tr('Im Bereich')} className="ok" />
                  )}
                </span>
              </button>
            )
          })}
          {!waiting && !total && (
            <div className="empty">
              {tr('Keine passenden Parameter.')}{' '}
              <button
                onClick={() => {
                  setQuery('')
                  setFilter('')
                  reset()
                }}
              >
                {tr('Alle zeigen')}
              </button>
            </div>
          )}
          <div className="pager">
            <small>
              {total ? start + 1 : 0}–{Math.min(start + size, total)} {tr('von')} {total}
            </small>
            <div className="flex gap-2">
              <ActionButton
                why={waiting ? 'busy' : 'first'}
                aria-label={tr('Zurück')}
                disabled={waiting || !start}
                onClick={() => {
                  setOffset(start - size)
                  setSelected('')
                }}
              >
                <ChevronLeft />
              </ActionButton>
              <ActionButton
                why={waiting ? 'busy' : 'last'}
                aria-label={tr('Weiter')}
                disabled={waiting || start + size >= total}
                onClick={() => {
                  setOffset(start + size)
                  setSelected('')
                }}
              >
                <ChevronRight />
              </ActionButton>
            </div>
          </div>
        </section>
        {current && (
          <Inspector key={hash + current.key} def={current} waiting={waiting} draft={draft} />
        )}
      </div>
    </>
  )
}
