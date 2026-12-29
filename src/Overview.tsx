import { ActionButton } from './ActionButton'
import { benchReasons } from './i18n/series'
import { useI18n, type Message } from './i18n'
import { useState } from 'react'
import {
  Layers,
  ShieldCheck,
  TriangleAlert,
  CircleCheck,
  ChevronLeft,
  ChevronRight,
  Search,
  ArrowUpRight,
} from 'lucide-react'
import { overviewSize, type StatusFilter, type VariantStatus } from './overview'
import { useWorkspace, useQuery, short, type Page } from './workspace'
import './overview.css'

export function Pager({
  offset,
  total,
  size,
  change,
}: {
  offset: number
  total: number
  size: number
  change: (n: number) => void
}) {
  const { tr } = useI18n()

  return (
    <div className="pager">
      <small>
        {total ? offset + 1 : 0}–{Math.min(offset + size, total)} {tr('von')} {total}
      </small>
      <div className="flex gap-2">
        <ActionButton
          why={'first'}
          aria-label={tr('Zurück')}
          disabled={offset === 0}
          onClick={() => change(Math.max(0, offset - size))}
        >
          <ChevronLeft />
        </ActionButton>
        <ActionButton
          why={'last'}
          aria-label={tr('Weiter')}
          disabled={offset + size >= total}
          onClick={() => change(offset + size)}
        >
          <ChevronRight />
        </ActionButton>
      </div>
    </div>
  )
}
const states: Record<VariantStatus, Message> = {
  blocked: 'Gesperrt',
  ready: 'Freigabebereit',
  released: 'Freigegeben',
}
const filters: Record<StatusFilter, Message> = {
  all: 'Alle Varianten',
  findings: 'Mit Befunden',
  review: 'Review offen',
  ...states,
}
const indicators = [
  ['all', Layers, 'blue'],
  ['findings', TriangleAlert, 'yellow'],
  ['review', ShieldCheck, 'violet'],
  ['released', CircleCheck, ''],
] as const
export function Overview({ initialStatus = 'all' }: { initialStatus?: StatusFilter }) {
  const { tr, stamp, named } = useI18n()

  const { variants, v, run, go, busy } = useWorkspace()
  const [search, searchFor] = useState(''),
    [xcu, choose] = useState(''),
    [status, filter] = useState<StatusFilter>(initialStatus),
    [offset, move] = useState(0)
  const { value, previous } = useQuery({ op: 'overview', search, xcu, status, offset })
  const result = value ?? previous
  const units = [...new Set(Object.values(variants).map((x) => x.xcu))].sort()
  const setStatus = (s: StatusFilter) => {
    move(0)
    filter(s)
  }
  async function open(id: string, destination: Page) {
    if (id === v || (await run({ op: 'select', v: id }))) go(destination)
  }
  const counts = result?.counts
  return (
    <div className="project-desk">
      <section aria-label={tr('Statusfilter')} className="status-cards">
        {indicators.map(([s, Icon, color]) => (
          <button
            key={s}
            aria-label={tr('Status · ') + tr(filters[s])}
            aria-pressed={status === s}
            onClick={() => setStatus(status === s ? 'all' : s)}
          >
            <i className={'tint ' + color}>
              <Icon />
            </i>
            <span>
              <small>{tr(filters[s])}</small>
              <strong>{counts?.[s] ?? '…'}</strong>
            </span>
          </button>
        ))}
      </section>
      <section className="card progress-strip" aria-label={tr('Freigabestatus')}>
        <div>
          <h2>{tr('Freigabestatus')}</h2>
          <small>
            {counts?.all
              ? Math.round((counts.released * 100) / counts.all) + tr(' % freigegeben')
              : tr('Keine Freigaben')}
          </small>
        </div>
        <svg
          viewBox={'0 0 ' + (counts?.all || 1) + ' 10'}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {counts && (
            <>
              <rect x={0} width={counts.released} height={10} fill="#079383" />
              <rect x={counts.released} width={counts.ready} height={10} fill="#6486ce" />
              <rect
                x={counts.released + counts.ready}
                width={counts.blocked}
                height={10}
                fill="#e1a340"
              />
            </>
          )}
        </svg>
        <div className="legend">
          {(['released', 'ready', 'blocked'] as const).map((s) => (
            <button
              key={s}
              className={'legend-item ' + s}
              aria-pressed={status === s}
              aria-label={tr('Nur ') + tr(states[s])}
              onClick={() => setStatus(status === s ? 'all' : s)}
            >
              <b>{counts?.[s] ?? '–'}</b>
              {tr(states[s])}
            </button>
          ))}
        </div>
      </section>
      <section className="card" aria-busy={!value}>
        <div className="board-tools">
          <h2>{tr('Variantenstände')}</h2>
          <div className="search">
            <Search />
            <input
              aria-label={tr('Varianten suchen')}
              placeholder={tr('Variante, Software, Hash …')}
              value={search}
              onChange={(e) => {
                searchFor(e.target.value)
                move(0)
              }}
            />
          </div>
          <select
            aria-label={tr('xCU filtern')}
            value={xcu}
            onChange={(e) => {
              choose(e.target.value)
              move(0)
            }}
          >
            <option value="">{tr('Alle xCUs')}</option>
            {units.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <select
            aria-label={tr('Status filtern')}
            value={status}
            onChange={(e) => setStatus(e.target.value as StatusFilter)}
          >
            {Object.entries(filters).map(([k, label]) => (
              <option key={k} value={k}>
                {tr(label)}
              </option>
            ))}
          </select>
        </div>
        {!result ? (
          <div className="empty" role="status">
            {tr('Varianten werden geprüft …')}
          </div>
        ) : (
          <>
            <div className="portfolio-labels" aria-hidden="true">
              <span>{tr('Variante · xCU')}</span>
              <span>{tr('Software · Stand')}</span>
              <span>{tr('Werte vorhanden')}</span>
              <span>{tr('Befunde')}</span>
              <span>{tr('Status')}</span>
              <span>{tr('Aktion')}</span>
            </div>
            <div inert={!value || busy}>
              {result.items.map((row) => (
                <article key={row.variant} className="portfolio-row">
                  <div>
                    <button
                      className="name-link"
                      aria-label={named('{name} öffnen', row.variant)}
                      onClick={() => open(row.variant, 'Kalibrierdaten')}
                    >
                      {row.variant}
                      <ArrowUpRight />
                    </button>
                    <small>
                      {row.xcu}
                      {row.variant === v ? tr(' · aktiv') : ''}
                    </small>
                  </div>
                  <div>
                    <strong>
                      {row.software}
                      {row.version ? ' v' + row.version : ''}
                    </strong>
                    <small title={row.head}>
                      <code>{short(row.head)}</code> · {stamp(row.at)}
                    </small>
                  </div>
                  <div>
                    <strong>
                      {row.total - row.missing} / {row.total}
                    </strong>
                    <progress
                      aria-label={tr('Werte in ') + row.variant}
                      max={row.total}
                      value={row.total - row.missing}
                    />
                  </div>
                  <div>
                    <strong className={row.missing || row.flagged ? 'warn' : 'ok'}>
                      {row.flagged + row.missing}{' '}
                      <span className="mobile-count">{tr('Befunde')}</span>
                    </strong>
                    <small>
                      {row.missing
                        ? row.missing + tr(' fehlen')
                        : row.flagged
                          ? tr('Auffällig')
                          : tr('Vollständig')}
                    </small>
                  </div>
                  <div>
                    <span className={'state ' + row.status}>{tr(states[row.status])}</span>
                    {row.rejected && <small>{tr('Review abgelehnt')}</small>}
                    {row.review && <small>{tr('Review offen')}</small>}
                    {row.bench && row.bench !== 'PASS' && (
                      <small>{tr(benchReasons[row.bench])}</small>
                    )}
                  </div>
                  <div>
                    <button
                      aria-label={named('{name} prüfen', row.variant)}
                      onClick={() => open(row.variant, 'Prüfung')}
                    >
                      {tr('Prüfen')}
                      <ChevronRight />
                    </button>
                  </div>
                </article>
              ))}
            </div>
            {!result.total && (
              <div className="empty">
                {tr('Keine passenden Varianten.')}{' '}
                <button
                  onClick={() => {
                    choose('')
                    searchFor('')
                    setStatus('all')
                  }}
                >
                  {tr('Alle zeigen')}
                </button>
              </div>
            )}
            <Pager offset={offset} total={result.total} size={overviewSize} change={move} />
          </>
        )}
      </section>
      <p className="board-note">
        {tr(
          'Jede Variante zählt einmal. Offene und abgelehnte Reviews sowie Befunde sperren die Freigabe. Die Übersicht prüft die aktuellen Stände nach ihren eigenen Grenzen und Verläufen.',
        )}
      </p>
    </div>
  )
}
