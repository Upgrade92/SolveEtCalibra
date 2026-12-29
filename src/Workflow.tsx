import type { Hint } from './i18n/hints'
import { ActionButton } from './ActionButton'
import { useI18n } from './i18n'
import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import {
  Check,
  CircleCheck,
  GitBranch,
  GitMerge,
  Printer,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react'
import { roles as identifiers, type Command } from './core'
import { actions } from './reports'
import type { AuditRow, Replies } from './protocol'
import {
  Note,
  short,
  useSampleLabels,
  useWorkspace,
  useRead,
  usePages,
  type Page,
} from './workspace'

const BenchPanel = lazy(() => import('./BenchPanel'))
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
  display,
}: Selection & {
  display?: (id: string) => string
  options: string[]
  query: string
  change: (q: string) => void
  search: boolean
  more?: ReactNode
}) {
  const { tr, named } = useI18n()

  return (
    <div className="multi">
      <h3>
        {title} · {selected.length}
      </h3>
      {search && (
        <input
          type="search"
          placeholder={tr('Filtern …')}
          aria-label={named('{name} filtern', title)}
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
            {display ? display(k) : k}
          </label>
        ))}
        {more}
      </div>
    </div>
  )
}
function Multi({ options, ...props }: Selection & { options: string[] }) {
  const [query, change] = useState('')
  const { groupName } = useSampleLabels()
  const show = options.filter((k) =>
    [k, groupName(k)].some((label) => label.toLowerCase().includes(query.toLowerCase())),
  )
  return (
    <Options
      {...props}
      display={groupName}
      options={show}
      query={query}
      change={change}
      search={options.length > 12}
    />
  )
}
export function Keys({ source, ...props }: Selection & { source: 'assigned' | 'all' }) {
  const { tr } = useI18n()

  const [query, change] = useState('')
  const { items, more } = usePages({ op: 'keys', source, search: query }, tr('Weitere Parameter'))
  return <Options {...props} options={items} query={query} change={change} search more={more} />
}
function EventRow({
  row: e,
  printed,
  expand = false,
}: {
  row: AuditRow
  printed?: string
  expand?: boolean
}) {
  const { tr, stamp, roles, language, displayNote } = useI18n()

  const [open, setOpen] = useState(expand)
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
            {language === 'de' &&
              roles[e.user] !== identifiers[e.user] &&
              ' · ' + identifiers[e.user]}
          </small>
          <h3>
            {tr(actions[e.kind])}
            {e.v ? ' · ' + e.v : ''}{' '}
            {e.warning && <span className="state amber">{tr('CB Warning')}</span>}
          </h3>
          <p>{displayNote(e)}</p>
        </div>
        <code>{short(e.hash)}</code>
      </summary>
      <div className="evidence">
        <small>SHA-256 · {e.hash}</small>
        <small>
          {tr('Vorgänger ·')} {e.prev}
        </small>
        <small>
          {tr('Datenbasis ·')} {e.parent ?? '–'}
        </small>
        <pre>{printed ?? evidence}</pre>
      </div>
    </details>
  )
}
export function Audit({ initialHash = '' }: { initialHash?: string }) {
  const { tr } = useI18n()

  const { name } = useWorkspace()
  const [search, setSearch] = useState(initialHash),
    [printing, setPrinting] = useState(false)
  // A referenced hash in a later comment must not become a second receipt.
  const exact = !!initialHash && search === initialHash
  const { items, total, more } = usePages({ op: 'audit', search, exact }, tr('Weitere Ereignisse'))
  const all = useRead(printing ? { op: 'print', search, exact } : undefined)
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
          {name} · {all?.length ?? total ?? '…'} {tr('Ereignisse')}
        </h2>
        <button onClick={() => setPrinting(true)} disabled={printing}>
          <Printer />
          {tr('Druck / PDF')}
        </button>
      </div>
      <div className="pad">
        <h3>{tr('SUMS-Audit · Lokaler Prüfverlauf')}</h3>
        <p>
          {tr(
            'Öffne einen Eintrag für Revision und Prüfsumme. Die Rollen sind simuliert. Der Ausdruck enthält alle gefilterten Ereignisse.',
          )}
        </p>
        <input
          type="search"
          placeholder={tr('Historie durchsuchen …')}
          aria-label={tr('Historie durchsuchen')}
          value={search}
          disabled={printing}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {all
        ? all.map((e) => <EventRow key={'print' + e.hash} row={e} printed={e.evidence} />)
        : items.map((e) => <EventRow key={e.hash} row={e} expand={e.hash === initialHash} />)}
      {!printing && more}
    </div>
  )
}
function Merger() {
  const { tr, named } = useI18n()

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
        {tr('Dreiwege-Merge')}
      </h2>
      {options.length ? (
        <>
          <p>{named('Änderungen aus einer zweiten Variante in {name} übernehmen.', v)}</p>
          <label>
            {tr('Quellvariante')}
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
          <button onClick={load}>{tr('Vergleichen')}</button>
          {result && offset !== undefined && (
            <>
              <p>
                {result.total} {result.total === 1 ? tr('Konflikt') : tr('Konflikte')} ·{' '}
                {result.automatic} {tr('eindeutige Werte')}
              </p>
              {result.items.map(([k, [base, a, b]]) => (
                <label key={k}>
                  {k} {tr('· Basis')} {base ?? '–'}
                  <select
                    value={choices[k] ?? ''}
                    onChange={(e) => {
                      const next = { ...choices }
                      if (e.target.value) next[k] = e.target.value as 'A' | 'B'
                      else delete next[k]
                      setChoices(next)
                    }}
                  >
                    <option value="">{tr('Entscheidung wählen')}</option>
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
                  {tr('Vorherige Konflikte')}
                </button>
              )}
              {offset + result.items.length < result.total && (
                <button onClick={() => setOffset(offset + result.items.length)}>
                  {tr('Weitere Konflikte')}
                </button>
              )}
              <Note value={note} change={setNote} />
              <ActionButton
                why={
                  busy
                    ? 'busy'
                    : user !== 'pilot' && !(user === 'admin' && !result.total)
                      ? result.total
                        ? 'conflictRole'
                        : 'role'
                      : Object.keys(choices).length !== result.total
                        ? 'merge'
                        : 'note'
                }
                className="primary"
                disabled={
                  busy ||
                  !note.trim() ||
                  !(user === 'pilot' || (user === 'admin' && !result.total)) ||
                  Object.keys(choices).length !== result.total
                }
                onClick={() => commit({ kind: 'merge', v, other, choices }, note)}
              >
                {tr('Zusammenführen')}
              </ActionButton>
            </>
          )}
        </>
      ) : (
        <p>{tr('Lege zuerst eine zweite Variante auf Basis dieses Schemas an.')}</p>
      )}
    </div>
  )
}
function Findings() {
  const { tr, stamp, displayNote } = useI18n()

  const { total, findingCount } = useWorkspace()
  const findings = usePages({ op: 'review' }, tr('Weitere Befunde'))
  const warnings = usePages({ op: 'warnings' }, tr('Weitere Warnungen'))
  return (
    <>
      <div className={findingCount ? 'notice' : 'info'}>
        {findingCount ? <TriangleAlert /> : <CircleCheck />}
        {total} {tr('Parameter ·')} {findingCount} {tr('Befunde')}
      </div>
      <p>
        {tr(
          'Physikalische Grenzen gelten immer. Ab vier früheren Werten prüft die Engine zusätzlich Z-Score und Interquartilsabstand.',
        )}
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
          {tr(
            'MISSING bedeutet fehlender Wert, LIMIT eine Grenzverletzung. Z und IQR kennzeichnen statistische Auffälligkeiten.',
          )}
        </p>
      )}
      <div className="line" />
      <h3>{tr('CB Warnings')}</h3>
      {warnings.items.map((e) => (
        <div key={e.hash} className="history">
          <small>
            {stamp(e.at)} · {short(e.hash)}
          </small>
          <p>
            {e.key ? e.key + ' · ' : ''}
            {displayNote(e)}
          </p>
        </div>
      ))}
      {warnings.more}
      {warnings.total === 0 && (
        <p>{tr('Keine direkten Warnungen im Zweig. Geerbte Prüfpflichten gelten ebenfalls.')}</p>
      )}
    </>
  )
}
function Permissions({ grants }: { grants: Replies['permissions'] }) {
  const { tr, parameters } = useI18n()

  const { groups: available, user, commit, busy } = useWorkspace()
  const [keys, setKeys] = useState(grants.keys),
    [groups, setGroups] = useState(grants.groups),
    [note, setNote] = useState('')
  return (
    <>
      <p>
        {tr(
          'Schreibrechte gelten projektweit für genau diese Kennungen oder Funktionsgruppen. Nur Administratoren dürfen die Zuweisung ändern.',
        )}
      </p>
      <Multi
        title={tr('Funktionsgruppen')}
        options={[...new Set([...grants.groups, ...available])]}
        selected={groups}
        set={setGroups}
      />
      <Keys title={parameters()} source="all" selected={keys} set={setKeys} />
      <Note value={note} change={setNote} />
      <ActionButton
        why={busy ? 'busy' : user !== 'admin' ? 'admin' : 'note'}
        className="primary"
        disabled={busy || user !== 'admin' || !note.trim()}
        onClick={() => commit({ kind: 'grant', keys, groups }, note)}
      >
        {tr('Rechte speichern')}
      </ActionButton>
    </>
  )
}
export function Workflow({ page }: { page: Page }) {
  const { tr, roles, named, parameters, stamp } = useI18n()

  const {
    v,
    commit,
    switchTo,
    busy,
    user,
    variants: byName,
    hash,
    benchBlocked,
    go,
    rejection,
    pending: requiresReview,
    approved,
    released,
    findingCount,
    name: projectName,
  } = useWorkspace()
  const components = useRead(page === 'Komponenten' ? { op: 'components' } : undefined)
  const grants = useRead(page === 'Zugriffsrechte' ? { op: 'permissions' } : undefined)
  const [id, setId] = useState(''),
    [note, setNote] = useState(''),
    [keys, setKeys] = useState<string[]>([]),
    [name, setName] = useState(projectName)
  const sup = user === 'admin' || user === 'pilot',
    pending = requiresReview && !approved && !rejection
  const button = (text: string, cmd: Command, allow = true, why: Hint = 'role') => (
    <ActionButton
      why={busy ? 'busy' : !allow ? why : 'note'}
      className={cmd.kind === 'reject' ? 'reject' : 'primary'}
      disabled={busy || !allow || !note.trim()}
      onClick={async () => {
        if (await commit(cmd, note)) {
          setNote('')
          setId('')
        }
      }}
    >
      {text}
    </ActionButton>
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
        placeholder={tr('Eindeutige ID ohne Leerzeichen')}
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
          tr('Varianten im Projekt'),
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
                      {a.base ? tr('Basis ') + a.baseVariant + ' / ' + short(a.base) : tr('Wurzel')}
                    </small>
                  </div>
                  <code>{short(a.head)}</code>
                </button>
              )
            })}
          </>,
        )}
        {form(
          tr('Delta-Variante'),
          <>
            <p>
              {tr('Übernimmt den aktuellen Stand von')} {v}
              {tr('. Weitere Änderungen betreffen nur den neuen Zweig.')}
            </p>
            {input(tr('Variantenname'))}
            {reason}
            {button(
              tr('Variante anlegen'),
              { kind: 'branch', v, id },
              sup && !!id,
              sup ? 'identifier' : 'role',
            )}
          </>,
        )}
      </>
    )
    right = <Merger key={hash} />
  } else if (page === 'Prüfung') {
    left = form(tr('Grenzwerte'), <Findings />)
    right = form(
      tr('Freigabe'),
      <>
        <div className="pair">
          <strong>{v}</strong>
          <code>{short(hash)}</code>
        </div>
        {released ? (
          <div className="info">
            <Check />
            {tr('Stand freigegeben')}
          </div>
        ) : rejection ? (
          <>
            <div className="review-rejected" role="status">
              <strong>{tr('Review abgelehnt')}</strong>
              <small>
                {tr('Abgelehnt am')} {stamp(rejection.at)} · {roles.authority} ·{' '}
                <code>{short(rejection.hash)}</code>
              </small>
              <blockquote>{rejection.note}</blockquote>
              {tr(
                'Diese Revision wurde abgelehnt. Bitte eine Korrektur zur erneuten Prüfung einreichen.',
              )}
            </div>
            <button onClick={() => go('Kalibrierdaten')}>{tr('Korrektur bearbeiten')}</button>
            <ActionButton why="rejected" disabled>
              {tr('Stand freigeben')}
            </ActionButton>
          </>
        ) : (
          <>
            {pending ? (
              <div className="notice">
                <ShieldCheck />
                {tr('Review durch Type Approval Authority erforderlich')}
              </div>
            ) : (
              <div className="info">
                <CircleCheck />
                {requiresReview ? tr('Review bestätigt') : tr('Kein offenes Review')}
              </div>
            )}
            <p>
              {tr(
                'Nur der Calibration Pilot kann einen vollständigen Stand ohne Befunde freigeben. Die Rollen sind lokal simuliert.',
              )}
            </p>
            {reason}
            {pending && (
              <>
                {user === 'authority' && (
                  <small>
                    {tr(
                      'Die Ablehnung sperrt diese Revision in allen Varianten. Eine Änderung erfordert ein neues Review.',
                    )}
                  </small>
                )}
                <div className="review-decisions">
                  {button(
                    tr('Review bestätigen'),
                    { kind: 'approve', v },
                    user === 'authority',
                    'authority',
                  )}
                  {button(
                    tr('Review ablehnen'),
                    { kind: 'reject', v },
                    user === 'authority',
                    'authority',
                  )}
                </div>
              </>
            )}
            {button(
              tr('Stand freigeben'),
              { kind: 'release', v },
              user === 'pilot' && !pending && !findingCount && !benchBlocked,
              pending ? 'review' : findingCount ? 'findings' : benchBlocked ? 'bench' : 'pilot',
            )}
          </>
        )}
        <Suspense fallback={null}>
          <BenchPanel />
        </Suspense>
      </>,
    )
  } else if (page === 'Komponenten') {
    left = form(
      tr('Komponentenbibliothek'),
      <>
        {components?.length === 0 && <p>{tr('Keine gespeicherten Komponenten.')}</p>}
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
              named('Auf {name} anwenden', v),
              { kind: 'use', v, id, version },
              user !== 'authority',
              'grant',
            )}
          </div>
        ))}
        <p>{tr('Für Übernahme und neue Version gilt der gemeinsame Kommentar.')}</p>
        {reason}
      </>,
    )
    right = form(
      tr('Version erstellen'),
      <>
        {input(tr('Komponentenname'))}
        <p>{tr('Ein bestehender Name erzeugt eine weitere Version.')}</p>
        <Keys title={parameters()} source="assigned" selected={keys} set={setKeys} />
        {button(
          tr('Version speichern'),
          { kind: 'capture', v, id, keys },
          sup && !!id && !!keys.length,
          !sup ? 'role' : !id ? 'identifier' : 'select',
        )}
      </>,
    )
  } else {
    left = form(
      tr('Lokale Rollen'),
      <>
        <p>
          {tr(
            'Das Rollenmenü simuliert vier lokale Nutzer. Für unabhängige Freigaben müssen Identitäten extern bestätigt werden.',
          )}
        </p>
        {Object.entries(roles).map(([k, t], i) => (
          <div key={k} className="history">
            <h3>
              {t}
              {k === user ? tr(' · aktiv') : ''}
            </h3>
            <p>
              {
                [
                  tr('Projekt und Zuständigkeiten verwalten'),
                  tr('Kalibrieren, Konflikte lösen und freigeben'),
                  tr('Zugewiesene Werte ändern'),
                  tr('Homologationsrelevante Änderungen prüfen'),
                ][i]
              }
            </p>
          </div>
        ))}
        <label>
          {tr('Projektname')}
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        {button(
          tr('Projekt umbenennen'),
          { kind: 'rename', name },
          user === 'admin' && name !== projectName,
          user === 'admin' ? 'name' : 'admin',
        )}
      </>,
    )
    right = form(roles.engineer, grants && <Permissions grants={grants} />)
  }
  return (
    <div className="columns">
      <div className="stack">{left}</div>
      <div className="stack">{right}</div>
    </div>
  )
}
