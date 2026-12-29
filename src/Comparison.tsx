import { ActionButton } from './ActionButton'
import { useI18n, type Message } from './i18n'
import { useState } from 'react'
import { ArrowLeftRight, Download, Search, ShieldCheck } from 'lucide-react'
import type { DiffPage, DiffFilter, Reference } from './differences'
import { address, diffSize, type Transfer } from './protocol'
import {
  describe,
  request,
  save,
  short,
  usePages,
  useRead,
  useWorkspace,
  useSampleLabels,
} from './workspace'
import { Pager } from './Overview'
import { Checksum } from './TransferPanel'
import './comparison.css'
import { PeerBoard } from './PeerBoard'

const filters: Record<DiffFilter, Message> = {
  changed: 'Änderungen',
  values: 'Werte',
  schema: 'A2L',
  metadata: 'Metadaten',
  regulated: 'Homologation',
  all: 'Alle',
}
const changes = {
  ADDED: 'Neu',
  REMOVED: 'Entfernt',
  TYPE_CHANGED: 'Typ / Umrechnung',
  MODIFIED: 'Definition',
} as const
const fields: Record<string, Message> = {
  type: 'Datentyp',
  addr: 'Adresse',
  little: 'Little Endian',
  unit: 'Einheit',
  factor: 'Faktor',
  offset: 'Offset',
  min: 'Minimum',
  max: 'Maximum',
  title: 'Beschreibung',
  group: 'Gruppe',
  protected: 'Geschützt',
  table: 'Umrechnungstabelle',
  grid: 'Achsen und Layout',
}
type Item = DiffPage['items'][number]
function useHistory(variant: string) {
  const { tr } = useI18n()

  return usePages({ op: 'revisions', variant }, tr('Ältere Stände laden'))
}
function Picker({
  side,
  value,
  options,
  history,
  info,
  choose,
}: {
  side: 'A' | 'B'
  value: Reference
  options: string[]
  history: ReturnType<typeof useHistory>
  info?: DiffPage['a']
  choose: (value: Reference) => void
}) {
  const { tr, stamp, displayNote } = useI18n()

  const { variants } = useWorkspace()
  const { items, more, loading } = history
  const hash = value.hash ?? items[0]?.hash
  const selected = items.find((r) => r.hash === hash)
  return (
    <section className="card diff-pick">
      <h2>
        <b>{side}</b>
        {side === 'A' ? tr('Referenz') : tr('Vergleichsstand')}
        <small>{variants[value.variant]!.xcu}</small>
      </h2>
      <div className="pick-fields">
        <label>
          {tr('Variante')}
          <select
            aria-label={tr('Variante ') + side}
            value={value.variant}
            onChange={(e) => choose({ variant: e.target.value })}
          >
            {options.map((name) => (
              <option key={name} value={name}>
                {name} · {variants[name]!.xcu}
              </option>
            ))}
          </select>
        </label>
        <label>
          {tr('Stand')}
          <select
            aria-label={tr('Stand ') + side}
            value={value.hash ?? ''}
            disabled={loading}
            onChange={(e) => choose({ variant: value.variant, hash: e.target.value || undefined })}
          >
            <option value="">
              {tr('Aktuell')}
              {items[0] ? ' · ' + short(items[0].hash) : ''}
            </option>
            {value.hash && !selected && <option value={value.hash}>{short(value.hash)}</option>}
            {items.slice(1).map((r) => (
              <option key={r.hash} value={r.hash}>
                {short(r.hash)} · {stamp(r.at)} · {r.variant} · {displayNote(r)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {more}
      <small className="diff-caption" title={hash}>
        {info && (
          <strong>
            {info.software}
            {info.version ? ' v' + info.version : ''} ·{' '}
          </strong>
        )}
        {selected ? stamp(selected.at) + ' · ' + displayNote(selected) : hash ? short(hash) : '…'}
      </small>
    </section>
  )
}

function Reading({ data, side }: { data: Item['a']; side: string }) {
  const { tr, format } = useI18n()

  return (
    <div className="diff-reading">
      <small className="diff-hint">{side}</small>
      {!data ? (
        <small>{tr('Nicht definiert')}</small>
      ) : (
        <>
          <strong>
            {data.value === undefined
              ? tr('Wert fehlt')
              : (data.text ?? format(data.value) + ' ' + data.unit)}
          </strong>
          <small title={address(data) + ' · ' + data.type}>
            {tr('Roh')} {data.raw ?? '–'} · {data.type}
          </small>
        </>
      )}
    </div>
  )
}
export function DiffRow({
  row: x,
  vehicle = false,
  trial = false,
}: {
  row: Item
  vehicle?: boolean
  trial?: boolean
}) {
  const { tr, format } = useI18n()
  const { parameterTitle } = useSampleLabels(trial)

  const unit = x.b?.unit === '%' ? tr('Prozentpunkte') : (x.b?.unit ?? '')
  const details = [
    ...x.fields.map((c) => ({
      ...c,
      name: Object.hasOwn(fields, c.name) ? tr(fields[c.name]!) : c.name,
    })),
    ...x.metadata,
  ]
  return (
    <article className="diff-row">
      <div className="diff-key">
        <strong>{x.key}</strong>
        {x.regulated && <ShieldCheck aria-label={tr('Homologation')} />}
        <small>{parameterTitle(x.key, x.b?.title ?? x.a?.title)}</small>
      </div>
      <Reading side={vehicle ? tr('Referenz') : 'A'} data={x.a} />
      <Reading side={vehicle ? tr('Stand') : 'B'} data={x.b} />
      <div className="diff-delta">
        <small className="diff-hint">{vehicle ? tr('Differenz') : 'B − A'}</small>
        <strong className={x.delta ? 'nonzero' : ''}>
          {x.delta === undefined ? '–' : (x.delta > 0 ? '+' : '') + format(x.delta) + ' ' + unit}
        </strong>
      </div>
      <div className="diff-tags">
        {x.values && <span className="pill">{tr('Wert')}</span>}
        {x.schema && <span className="pill">{tr(changes[x.schema])}</span>}
        {!!x.metadata.length && <span className="pill">{tr('Metadaten')}</span>}
        {!x.values && !x.schema && !x.metadata.length && <small>{tr('Unverändert')}</small>}
      </div>
      {details.length > 0 && (
        <details>
          <summary>{details.map((c) => c.name).join(' · ')}</summary>
          {details.map((change, i) => (
            <div key={i}>
              <strong>{change.name}</strong>
              <span>{change.a ?? '–'}</span>
              <span>{change.b ?? '–'}</span>
            </div>
          ))}
        </details>
      )}
    </article>
  )
}
export function Comparison() {
  const { tr } = useI18n()

  const [group, toggle] = useState(false)
  return (
    <div className="project-desk">
      <div className="compare-modes" role="group" aria-label={tr('Vergleichsart')}>
        <button aria-pressed={!group} onClick={() => toggle(false)}>
          {tr('Zwei Stände')}
        </button>
        <button aria-pressed={group} onClick={() => toggle(true)}>
          {tr('Variantenprüfung')}
        </button>
      </div>
      {group ? <PeerBoard /> : <Pair />}
    </div>
  )
}
function Pair() {
  const { tr } = useI18n()

  const { variants, v, tip, report } = useWorkspace()
  const names = Object.keys(variants)
  const sameUnit = (x: string, y: string) => variants[x]!.xcu === variants[y]!.xcu
  const partner = (x: string) => names.find((y) => x !== y && sameUnit(x, y))
  const [left, setLeft] = useState<Reference>(),
    [b, setRight] = useState<Reference>({ variant: partner(v) ?? v })
  const first = useHistory(left?.variant ?? v),
    second = useHistory(b.variant)
  // With a single branch, start with the previous revision as reference.
  const a = left ?? { variant: v, hash: partner(v) ? undefined : first.items[1]?.hash }
  const [filter, setFilter] = useState<DiffFilter>('changed'),
    [search, setSearch] = useState(''),
    [offset, move] = useState(0)
  const [exported, setExported] = useState<Pick<Transfer, 'name' | 'hash'>>(),
    [saving, setSaving] = useState(false)
  const query = { a, b, search, filter }
  const result = useRead(
    first.items.length && second.items.length ? { op: 'compare', ...query, offset } : undefined,
  )
  function reset() {
    move(0)
    setExported(undefined)
  }
  function choose(x: Reference, y: Reference) {
    reset()
    setLeft(x)
    setRight(sameUnit(x.variant, y.variant) ? y : { variant: partner(x.variant) ?? x.variant })
  }
  async function download() {
    setSaving(true)
    try {
      const { name, hash, bytes } = await request({
        op: 'compareExport',
        ...query,
        expected: tip,
        v,
      })
      save(name, bytes)
      setExported({ name, hash })
    } catch (e) {
      report(describe(e))
    } finally {
      setSaving(false)
    }
  }
  return (
    <div className="project-desk diff-board" inert={saving}>
      <div className="diff-picks">
        <Picker
          side="A"
          options={names}
          value={a}
          info={result?.a}
          history={first}
          choose={(x) => choose(x, b)}
        />
        <button
          className="diff-swap"
          title={tr('Stände tauschen')}
          aria-label={tr('Stände tauschen')}
          onClick={() => choose(b, a)}
        >
          <ArrowLeftRight />
        </button>
        <Picker
          side="B"
          options={names.filter((y) => sameUnit(a.variant, y))}
          value={b}
          info={result?.b}
          history={second}
          choose={(y) => choose(a, y)}
        />
      </div>
      <section className="card" aria-busy={!result}>
        <div className="diff-tools">
          <h2>{tr('Parametervergleich')}</h2>
          <div className="search">
            <Search />
            <input
              aria-label={tr('Parameter suchen')}
              placeholder={tr('Name oder Beschreibung …')}
              value={search}
              onChange={(e) => {
                reset()
                setSearch(e.target.value)
              }}
            />
          </div>
          <ActionButton
            why={saving ? 'busy' : 'empty'}
            className="primary"
            onClick={download}
            disabled={!result?.total || saving}
          >
            <Download />
            {tr('Vergleich als CSV')}
          </ActionButton>
        </div>
        <div className="diff-filters" aria-label={tr('Vergleich filtern')}>
          {(Object.keys(filters) as DiffFilter[]).map((k) => (
            <button
              key={k}
              aria-label={tr(filters[k])}
              aria-pressed={filter === k}
              onClick={() => {
                reset()
                setFilter(k)
              }}
            >
              {tr(filters[k])} <b>{result?.counts[k] ?? '…'}</b>
            </button>
          ))}
        </div>
        {exported && <Checksum exported={exported} />}
        <div className="diff-head" aria-hidden="true">
          <span>{tr('Parameter')}</span>
          <span>{tr('A · Referenz')}</span>
          <span>{tr('B · Vergleich')}</span>
          <span>Δ B − A</span>
          <span>{tr('Änderung')}</span>
        </div>
        {!result ? (
          <div className="empty" role="status">
            {tr('Vergleich läuft …')}
          </div>
        ) : (
          <>
            {!result.total && (
              <div className="empty">
                {result.a.hash === result.b.hash
                  ? tr('Beide Seiten zeigen dieselbe Revision.')
                  : result.counts.all === 0
                    ? tr('Keine passenden Parameter.')
                    : result.counts.changed === 0
                      ? tr('Keine Unterschiede bei diesen Parametern.')
                      : tr('Keine Treffer für diesen Filter.')}
              </div>
            )}
            {result.items.map((x) => (
              <DiffRow key={x.key} row={x} />
            ))}
            <Pager offset={offset} total={result.total} size={diffSize} change={move} />
          </>
        )}
      </section>
      <p className="board-note">
        {tr(
          'Die Differenz zeigt den physikalischen Wert von B abzüglich A. Bei fehlenden Werten oder inkompatiblen Definitionen bleibt sie leer. Der CSV-Export enthält alle Treffer des Filters.',
        )}
      </p>
    </div>
  )
}
