import { useState } from 'react'
import { ArrowLeftRight, Download, Search, ShieldCheck } from 'lucide-react'
import type { DiffPage, DiffFilter, Reference } from './differences'
import { address, diffSize, type Transfer } from './protocol'
import {
  describe,
  format,
  request,
  save,
  short,
  stamp,
  usePages,
  useRead,
  useWorkspace,
} from './workspace'
import { Pager } from './Overview'
import { Checksum } from './TransferPanel'
import './comparison.css'
import { PeerBoard } from './PeerBoard'

const filters: Record<DiffFilter, string> = {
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
}
const fields: Record<string, string> = {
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
}
type Item = DiffPage['items'][number]
function useHistory(variant: string) {
  return usePages({ op: 'revisions', variant }, 'Ältere Stände laden')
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
  const { variants } = useWorkspace()
  const { items, more, loading } = history
  const hash = value.hash ?? items[0]?.hash
  const selected = items.find((r) => r.hash === hash)
  return (
    <section className="card diff-pick">
      <h2>
        <b>{side}</b>
        {side === 'A' ? 'Referenz' : 'Vergleichsstand'}
        <small>{variants[value.variant]!.xcu}</small>
      </h2>
      <div className="pick-fields">
        <label>
          Variante
          <select
            aria-label={'Variante ' + side}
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
          Stand
          <select
            aria-label={'Stand ' + side}
            value={value.hash ?? ''}
            disabled={loading}
            onChange={(e) => choose({ variant: value.variant, hash: e.target.value || undefined })}
          >
            <option value="">Aktuell{items[0] ? ' · ' + short(items[0].hash) : ''}</option>
            {value.hash && !selected && <option value={value.hash}>{short(value.hash)}</option>}
            {items.slice(1).map((r) => (
              <option key={r.hash} value={r.hash}>
                {short(r.hash)} · {stamp(r.at)} · {r.variant} · {r.note}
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
        {selected ? stamp(selected.at) + ' · ' + selected.note : hash ? short(hash) : '…'}
      </small>
    </section>
  )
}

function Reading({ data, side }: { data: Item['a']; side: string }) {
  return (
    <div className="diff-reading">
      <small className="diff-hint">{side}</small>
      {!data ? (
        <small>Nicht definiert</small>
      ) : (
        <>
          <strong>
            {data.value === undefined ? 'Wert fehlt' : format(data.value) + ' ' + data.unit}
          </strong>
          <small title={address(data) + ' · ' + data.type}>
            Roh {data.raw ?? '–'} · {data.type}
          </small>
        </>
      )}
    </div>
  )
}
export function DiffRow({ row: x, vehicle = false }: { row: Item; vehicle?: boolean }) {
  const unit = x.b?.unit === '%' ? 'Prozentpunkte' : (x.b?.unit ?? '')
  const details = [
    ...x.fields.map((c) => ({ ...c, name: fields[c.name] ?? c.name })),
    ...x.metadata,
  ]
  return (
    <article className="diff-row">
      <div className="diff-key">
        <strong>{x.key}</strong>
        {x.regulated && <ShieldCheck aria-label="Homologation" />}
        <small>{x.b?.title ?? x.a?.title}</small>
      </div>
      <Reading side={vehicle ? 'Referenz' : 'A'} data={x.a} />
      <Reading side={vehicle ? 'Stand' : 'B'} data={x.b} />
      <div className="diff-delta">
        <small className="diff-hint">{vehicle ? 'Differenz' : 'B − A'}</small>
        <strong className={x.delta ? 'nonzero' : ''}>
          {x.delta === undefined ? '–' : (x.delta > 0 ? '+' : '') + format(x.delta) + ' ' + unit}
        </strong>
      </div>
      <div className="diff-tags">
        {x.values && <span className="pill">Wert</span>}
        {x.schema && <span className="pill">{changes[x.schema]}</span>}
        {!!x.metadata.length && <span className="pill">Metadaten</span>}
        {!x.values && !x.schema && !x.metadata.length && <small>Unverändert</small>}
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
  const [group, toggle] = useState(false)
  return (
    <div className="project-desk">
      <div className="compare-modes" role="group" aria-label="Vergleichsart">
        <button aria-pressed={!group} onClick={() => toggle(false)}>
          Zwei Stände
        </button>
        <button aria-pressed={group} onClick={() => toggle(true)}>
          Variantenprüfung
        </button>
      </div>
      {group ? <PeerBoard /> : <Pair />}
    </div>
  )
}
function Pair() {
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
          title="Stände tauschen"
          aria-label="Stände tauschen"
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
          <h2>Parametervergleich</h2>
          <div className="search">
            <Search />
            <input
              aria-label="Parameter suchen"
              placeholder="Name oder Beschreibung …"
              value={search}
              onChange={(e) => {
                reset()
                setSearch(e.target.value)
              }}
            />
          </div>
          <button className="primary" onClick={download} disabled={!result?.total || saving}>
            <Download />
            Vergleich als CSV
          </button>
        </div>
        <div className="diff-filters" aria-label="Vergleich filtern">
          {(Object.keys(filters) as DiffFilter[]).map((k) => (
            <button
              key={k}
              aria-label={filters[k]}
              aria-pressed={filter === k}
              onClick={() => {
                reset()
                setFilter(k)
              }}
            >
              {filters[k]} <b>{result?.counts[k] ?? '…'}</b>
            </button>
          ))}
        </div>
        {exported && <Checksum exported={exported} />}
        <div className="diff-head" aria-hidden="true">
          <span>Parameter</span>
          <span>A · Referenz</span>
          <span>B · Vergleich</span>
          <span>Δ B − A</span>
          <span>Änderung</span>
        </div>
        {!result ? (
          <div className="empty" role="status">
            Vergleich läuft …
          </div>
        ) : (
          <>
            {!result.total && (
              <div className="empty">
                {result.a.hash === result.b.hash
                  ? 'Beide Seiten zeigen dieselbe Revision.'
                  : result.counts.all === 0
                    ? 'Keine passenden Parameter.'
                    : result.counts.changed === 0
                      ? 'Keine Unterschiede bei diesen Parametern.'
                      : 'Keine Treffer für diesen Filter.'}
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
        Die Differenz zeigt den physikalischen Wert von B abzüglich A. Bei fehlenden Werten oder
        inkompatiblen Definitionen bleibt sie leer. Der CSV-Export enthält alle Treffer des Filters.
      </p>
    </div>
  )
}
