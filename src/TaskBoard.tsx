import { useEffect, useState } from 'react'
import {
  ArrowRight,
  ClipboardList,
  GitBranch,
  ListChecks,
  Plus,
  Search,
  UserRound,
  History,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react'
import { roles } from './core'
import { manager, taskStates, type Action, type Owner, type TaskStatus } from './taskPolicy'
import { taskSize, type Replies } from './protocol'
import { Pager } from './Overview'
import { Note, short, stamp, useRead, useQuery, useWorkspace } from './workspace'
import './tasks.css'

const filters = { all: 'Alle', ...taskStates }
const verbs: Record<Action, string> = {
  start: 'Starten',
  submit: 'Zur Prüfung geben',
  accept: 'Aufgabe abschließen',
  return: 'Zurückgeben',
  escalate: 'Eskalieren',
  assign: 'Neu zuweisen',
  cancel: 'Aufgabe abbrechen',
}
const events = {
  create: 'Angelegt',
  start: 'Gestartet',
  submit: 'Eingereicht',
  accept: 'Abgeschlossen',
  return: 'Zurückgegeben',
  escalate: 'Eskaliert',
  assign: 'Neu zugewiesen',
  cancel: 'Abgebrochen',
}
const hints: Record<Action, string> = {
  start: 'Du übernimmst die Bearbeitung dieser Funktionsgruppe.',
  submit:
    'Die Prüfstelle erhält den aktuellen Stand. Spätere Änderungen erfordern eine neue Einreichung.',
  accept:
    'Dieser Abschluss gilt nur für die Aufgabe. Die separate Freigabe des Kalibrierstands bleibt erforderlich.',
  return: 'Die Aufgabe geht mit deinem Kommentar zurück in Bearbeitung.',
  escalate:
    'Pilot und Administrator sehen die Aufgabe unter „Bei mir“ und können sie neu zuweisen.',
  assign: 'Die Aufgabe wird wieder geöffnet. Schreibrechte bleiben unverändert.',
  cancel: 'Der Abbruch ist endgültig. Die Aufgabe bleibt im Verlauf erhalten.',
}
function Badge({ status }: { status: TaskStatus }) {
  return <span className={'task-badge ' + status}>{taskStates[status]}</span>
}
function Create({ close }: { close: (id?: string) => void }) {
  const { v, groups, hash, busy, commit } = useWorkspace()
  const [title, setTitle] = useState(''),
    [group, choose] = useState(groups[0] ?? ''),
    [owner, assign] = useState<Owner>('pilot'),
    [note, edit] = useState('')
  const options = useRead({ op: 'taskOptions', group })
  async function submit() {
    if (!options) return
    const id = options.nextId
    if (await commit({ kind: 'createTask', id, v, title, group, owner }, note)) close(id)
  }
  return (
    <section className="card pad stack task-create">
      <div className="task-line">
        <h2>Neue Aufgabe</h2>
        <code>{options?.nextId}</code>
      </div>
      <p className="task-inline">
        <GitBranch />
        {v} <code title={hash}>{short(hash)}</code>
      </p>
      <label>
        Titel
        <input
          maxLength={140}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="z. B. Startdrehzahl prüfen"
        />
      </label>
      <div className="columns">
        <label>
          Funktionsgruppe
          <select
            aria-label="Funktionsgruppe"
            value={group}
            onChange={(e) => {
              choose(e.target.value)
              assign('pilot')
            }}
          >
            {groups.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <label>
          Zuständig
          <select
            aria-label="Zuständig"
            value={owner}
            onChange={(e) => assign(e.target.value as Owner)}
          >
            <option value="pilot">{roles.pilot}</option>
            <option value="engineer" disabled={!options?.engineer}>
              {roles.engineer}
            </option>
          </select>
        </label>
      </div>
      {options && (
        <p className={options.engineer ? 'info' : 'notice'}>
          <ShieldCheck />
          {options.engineer
            ? 'Der Engineer hat Schreibrechte für alle ' +
              options.count +
              ' Parameter dieser Gruppe.'
            : 'Der Engineer benötigt Schreibrechte für die gesamte Funktionsgruppe. Die Zuweisung ändert keine Rechte.'}
        </p>
      )}
      <Note value={note} change={edit} />
      <div className="task-buttons">
        <button disabled={busy} onClick={() => close()}>
          Verwerfen
        </button>
        <button
          className="primary"
          onClick={submit}
          disabled={
            !options?.count ||
            !title.trim() ||
            !note.trim() ||
            busy ||
            (owner === 'engineer' && !options.engineer)
          }
        >
          Aufgabe anlegen
        </button>
      </div>
    </section>
  )
}

type DetailData = Replies['taskDetail']
function Decision({ data }: { data: DetailData }) {
  const { commit, busy } = useWorkspace()
  const { task: t, actions, group } = data
  const [next, setNext] = useState<Action>(actions[0]!),
    [note, edit] = useState('')
  const [owner, assign] = useState<Owner>(
    t.owner === 'pilot' && group.engineer ? 'engineer' : 'pilot',
  )
  const same = t.status === 'escalated'
  const ref = { id: t.id, v: t.v, task: t.hash }
  function submit() {
    if (next === 'assign') return commit({ kind: 'assignTask', ...ref, owner }, note)
    return commit({ kind: 'taskAction', ...ref, action: next }, note)
  }
  return (
    <div className="stack task-decision">
      <div className={next === 'assign' ? 'columns' : ''}>
        <label>
          Nächster Schritt
          <select
            aria-label="Nächster Schritt"
            value={next}
            onChange={(e) => {
              setNext(e.target.value as Action)
              edit('')
            }}
          >
            {actions.map((a) => (
              <option key={a} value={a}>
                {verbs[a]}
              </option>
            ))}
          </select>
        </label>
        {next === 'assign' && (
          <label>
            Zuständig
            <select
              aria-label="Zuständig"
              value={owner}
              onChange={(e) => assign(e.target.value as Owner)}
            >
              <option value="pilot" disabled={!same && t.owner === 'pilot'}>
                {roles.pilot}
              </option>
              <option
                value="engineer"
                disabled={!group.engineer || (!same && t.owner === 'engineer')}
              >
                {roles.engineer}
              </option>
            </select>
          </label>
        )}
      </div>
      <p>{hints[next]}</p>
      <Note value={note} change={edit} />
      <button
        className={next === 'cancel' ? 'task-cancel' : 'primary'}
        disabled={busy || !note.trim()}
        onClick={submit}
      >
        {verbs[next]}
        <ArrowRight />
      </button>
    </div>
  )
}
function Detail({ id }: { id: string }) {
  const { user, v, switchTo, busy, tip, go } = useWorkspace()
  const [offset, move] = useState(0)
  // Only the history page can change within this keyed detail. Retain the comment while paging.
  const { value, previous } = useQuery({ op: 'taskDetail', id, user, offset })
  const data = value ?? previous
  if (!data)
    return (
      <div className="card empty" role="status">
        Aufgabe wird geladen …
      </div>
    )
  const { task: t, group, history, actions } = data
  const ended = t.status === 'done' || t.status === 'cancelled'
  return (
    <section className="card task-detail" aria-label="Aufgabendetails">
      <div className="pad stack">
        <div className="task-line">
          <code>
            {t.id} · {t.group}
          </code>
          <Badge status={t.status} />
        </div>
        <div>
          <h2>{t.title}</h2>
          <p className="task-description">{data.description}</p>
        </div>
        <div className="task-facts">
          <div>
            <small>
              <GitBranch />
              Variante
            </small>
            <strong>{t.v}</strong>
          </div>
          <div>
            <small>
              <UserRound />
              Zuständig
            </small>
            <strong>{roles[t.owner]}</strong>
          </div>
          <div>
            <small>Ausgangsstand</small>
            <code title={t.origin}>{short(t.origin)}</code>
          </div>
          <div>
            <small>{t.submitted ? 'Eingereicht' : 'Aktueller Stand'}</small>
            <code title={t.submitted ?? data.current}>{short(t.submitted ?? data.current)}</code>
          </div>
        </div>
        {v === t.v && group.count > 0 && (
          <button
            className="task-jump"
            disabled={busy}
            onClick={() => go('Kalibrierdaten', { v, id, group: t.group })}
          >
            Parameter der Gruppe {t.group} öffnen <ArrowRight />
          </button>
        )}
        {data.stale && (
          <div className="notice">
            <TriangleAlert />
            Der Stand hat sich seit der Einreichung geändert. Bitte zur Bearbeitung zurückgeben und
            erneut einreichen.
          </div>
        )}
        {!ended && (!group.count || (!group.engineer && t.owner === 'engineer')) && (
          <div className="notice">
            <TriangleAlert />
            {!group.count
              ? 'Die Funktionsgruppe fehlt im aktuellen Stand.'
              : 'Dem Engineer fehlen Schreibrechte für die vollständige Gruppe.'}
          </div>
        )}
        {v !== t.v ? (
          <button disabled={busy} onClick={() => switchTo(t.v)}>
            {t.v} aktivieren
          </button>
        ) : actions.length ? (
          <Decision key={JSON.stringify([tip, user, id])} data={data} />
        ) : !ended ? (
          <p>
            {t.status === 'review'
              ? 'Die Aufgabe wartet auf die Prüfstelle.'
              : t.status === 'escalated'
                ? 'Pilot oder Administrator müssen die Eskalation bearbeiten.'
                : 'Die Aufgabe wartet auf ' + roles[t.owner] + '.'}
          </p>
        ) : (
          <div className="info">
            <ListChecks />
            Der Aufgabenverlauf ist abgeschlossen. Die Freigabe des Kalibrierstands bleibt getrennt.
          </div>
        )}
      </div>
      <div className="task-history" aria-busy={!value}>
        <h3 className="task-inline">
          <History /> Verlauf · {history.total}
        </h3>
        {history.items.map((e) => (
          <article key={e.hash}>
            <div className="task-line">
              <strong>
                {events[e.action]}
                {e.owner ? ' · Zuständig ist ' + roles[e.owner] : ''}
              </strong>
              <small>{stamp(e.at)}</small>
            </div>
            {e.action !== 'create' && <p>{e.note}</p>}
            <small>
              {roles[e.user]} · Stand <code title={e.rev}>{short(e.rev)}</code> · Ereignis{' '}
              <code title={e.hash}>{short(e.hash)}</code>
            </small>
          </article>
        ))}
        {history.total > taskSize && (
          <Pager offset={history.offset} total={history.total} size={taskSize} change={move} />
        )}
      </div>
    </section>
  )
}

export function Tasks() {
  const { v, user, tip, busy, taskLink } = useWorkspace()
  const [creating, begin] = useState(false),
    [selected, pick] = useState(taskLink?.id ?? '')
  const [project, scope] = useState(false),
    [mine, limit] = useState(false)
  const [status, filter] = useState<keyof typeof filters>('all'),
    [search, find] = useState(''),
    [offset, move] = useState(0)
  const data = useRead({
    op: 'tasks',
    project,
    mine,
    status,
    search,
    offset,
    user,
    focus: selected,
  })
  const active = data?.items.find((t) => t.id === selected) ?? data?.items[0]
  const canCreate = manager(user)
  function reset() {
    move(0)
    pick('')
  }
  function finish(id?: string) {
    begin(false)
    if (id) {
      clear()
      pick(id)
    }
  }
  function clear() {
    reset()
    find('')
    filter('all')
    limit(false)
    scope(false)
  }
  useEffect(() => {
    begin(false)
    if (!project) move(0)
  }, [user, v, project])
  useEffect(() => {
    if (data && offset && !data.items.length) move(0)
  }, [data, offset])
  if (creating && canCreate) return <Create key={v + tip} close={finish} />
  return (
    <div className="task-desk">
      <section className="card task-tools">
        <div className="task-line">
          <div className="search">
            <Search />
            <input
              aria-label="Aufgaben suchen"
              placeholder="Titel, ID, Gruppe …"
              value={search}
              onChange={(e) => {
                reset()
                find(e.target.value)
              }}
            />
          </div>
          <div className="task-toggles">
            <button
              aria-pressed={project}
              onClick={() => {
                reset()
                scope(!project)
              }}
            >
              <GitBranch />
              Gesamtes Projekt
            </button>
            <button
              aria-pressed={mine}
              onClick={() => {
                reset()
                limit(!mine)
              }}
            >
              <UserRound />
              Bei mir
            </button>
          </div>
          <button className="primary" disabled={!canCreate || busy} onClick={() => begin(true)}>
            <Plus />
            Neue Aufgabe
          </button>
        </div>
        <div className="diff-filters">
          {(Object.keys(filters) as (keyof typeof filters)[]).map((k) => (
            <button
              key={k}
              aria-label={filters[k]}
              aria-pressed={status === k}
              onClick={() => {
                reset()
                filter(k)
              }}
            >
              {filters[k]} <b>{data?.counts[k] ?? '…'}</b>
            </button>
          ))}
        </div>
      </section>
      {!data ? (
        <div className="card empty" role="status">
          Aufgaben werden geladen …
        </div>
      ) : active ? (
        <div className="task-grid">
          <section className="card task-list" aria-label="Aufgabenliste">
            <div className="task-line">
              <h2>{project ? 'Alle Varianten' : v}</h2>
              <small>
                {data.total} {data.total === 1 ? 'Aufgabe' : 'Aufgaben'}
              </small>
            </div>
            <div key={data.offset} className="task-choices">
              {data.items.map((t) => (
                <button key={t.id} aria-pressed={t.id === active.id} onClick={() => pick(t.id)}>
                  <span className="task-line">
                    <code>{t.id}</code>
                    <Badge status={t.status} />
                  </span>
                  <strong>{t.title}</strong>
                  <small>
                    {t.v} · {t.group} · {roles[t.owner]}
                  </small>
                  {t.stale && <small className="task-warning">Stand geändert</small>}
                </button>
              ))}
            </div>
            {data.total > taskSize && (
              <Pager
                offset={data.offset}
                size={taskSize}
                total={data.total}
                change={(n) => {
                  pick('')
                  move(n)
                }}
              />
            )}
          </section>
          <Detail key={JSON.stringify([active.id, tip, user, v])} id={active.id} />
        </div>
      ) : (
        <section className="card task-empty">
          <div>
            <ClipboardList />
          </div>
          {search || mine || status !== 'all' ? (
            <>
              <h2>Keine passenden Aufgaben</h2>
              <p>Für diese Auswahl gibt es keine Treffer.</p>
              <button onClick={clear}>Filter zurücksetzen</button>
            </>
          ) : (
            <>
              <h2>Noch keine Aufgaben.</h2>
              <p>
                {canCreate
                  ? 'Lege für ' +
                    v +
                    ' eine Aufgabe an und wähle die zuständige Rolle für eine Funktionsgruppe.'
                  : 'Pilot und Administrator legen Aufgaben für deine Variante an.'}
              </p>
              {canCreate && (
                <button disabled={busy} onClick={() => begin(true)}>
                  Erste Aufgabe anlegen
                  <ArrowRight />
                </button>
              )}
            </>
          )}
        </section>
      )}
    </div>
  )
}
