import { ActionButton } from './ActionButton'
import { useI18n, type Message } from './i18n'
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
import { manager, taskStates, type Action, type Owner, type TaskStatus } from './taskPolicy'
import { taskSize, type Replies } from './protocol'
import { Pager } from './Overview'
import { Note, short, useRead, useQuery, useWorkspace, useSampleLabels } from './workspace'
import { openTasks } from './workspace-home'
import './tasks.css'

const filters = { all: 'Alle', active: 'Nicht abgeschlossen', ...taskStates } as const
const verbs: Record<Action, Message> = {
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
} as const
const hints: Record<Action, Message> = {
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
  const { tr } = useI18n()

  return <span className={'task-badge ' + status}>{tr(taskStates[status])}</span>
}
function Create({ close }: { close: (id?: string) => void }) {
  const { tr, roles } = useI18n()
  const { groupName } = useSampleLabels()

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
        <h2>{tr('Neue Aufgabe')}</h2>
        <code>{options?.nextId}</code>
      </div>
      <p className="task-inline">
        <GitBranch />
        {v} <code title={hash}>{short(hash)}</code>
      </p>
      <label>
        {tr('Titel')}
        <input
          maxLength={140}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={tr('z. B. Startdrehzahl prüfen')}
        />
      </label>
      <div className="columns">
        <label>
          {tr('Funktionsgruppe')}
          <select
            aria-label={tr('Funktionsgruppe')}
            value={group}
            onChange={(e) => {
              choose(e.target.value)
              assign('pilot')
            }}
          >
            {groups.map((name) => (
              <option key={name} value={name}>
                {groupName(name)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {tr('Zuständig')}
          <select
            aria-label={tr('Zuständig')}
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
            ? tr('Der Engineer hat Schreibrechte für alle ') +
              options.count +
              tr(' Parameter dieser Gruppe.')
            : tr(
                'Der Engineer benötigt Schreibrechte für die gesamte Funktionsgruppe. Die Zuweisung ändert keine Rechte.',
              )}
        </p>
      )}
      <Note value={note} change={edit} />
      <div className="task-buttons">
        <button disabled={busy} onClick={() => close()}>
          {tr('Verwerfen')}
        </button>
        <ActionButton
          why={
            busy
              ? 'busy'
              : !options?.count
                ? 'group'
                : !title.trim()
                  ? 'title'
                  : owner === 'engineer' && !options.engineer
                    ? 'owner'
                    : 'note'
          }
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
          {tr('Aufgabe anlegen')}
        </ActionButton>
      </div>
    </section>
  )
}

type DetailData = Replies['taskDetail']
function Decision({ data, select }: { data: DetailData; select: (id: string) => void }) {
  const { tr, roles } = useI18n()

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
    // A status change can reorder the list. Keep the decision attached to the same task.
    select(t.id)
    if (next === 'assign') return commit({ kind: 'assignTask', ...ref, owner }, note)
    return commit({ kind: 'taskAction', ...ref, action: next }, note)
  }
  return (
    <div className="stack task-decision">
      <div className={next === 'assign' ? 'columns' : ''}>
        <label>
          {tr('Nächster Schritt')}
          <select
            aria-label={tr('Nächster Schritt')}
            value={next}
            onChange={(e) => {
              setNext(e.target.value as Action)
              edit('')
            }}
          >
            {actions.map((a) => (
              <option key={a} value={a}>
                {tr(verbs[a])}
              </option>
            ))}
          </select>
        </label>
        {next === 'assign' && (
          <label>
            {tr('Zuständig')}
            <select
              aria-label={tr('Zuständig')}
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
      <p>{tr(hints[next])}</p>
      <Note value={note} change={edit} />
      <ActionButton
        why={busy ? 'busy' : 'note'}
        className={next === 'cancel' ? 'task-cancel' : 'primary'}
        disabled={busy || !note.trim()}
        onClick={submit}
      >
        {tr(verbs[next])}
        <ArrowRight />
      </ActionButton>
    </div>
  )
}
function Detail({ id, select }: { id: string; select: (id: string) => void }) {
  const { tr, stamp, roles, named, taskTitle, displayNote } = useI18n()
  const { groupName } = useSampleLabels()

  const { user, v, switchTo, busy, tip, go } = useWorkspace()
  const [offset, move] = useState(0)
  // Only the history page can change within this keyed detail. Retain the comment while paging.
  const { value, previous } = useQuery({ op: 'taskDetail', id, user, offset })
  const data = value ?? previous
  if (!data)
    return (
      <div className="card empty" role="status">
        {tr('Aufgabe wird geladen …')}
      </div>
    )
  const { task: t, group, history, actions } = data
  const ended = t.status === 'done' || t.status === 'cancelled'
  return (
    <section className="card task-detail" aria-label={tr('Aufgabendetails')}>
      <div className="pad stack">
        <div className="task-line">
          <code>
            {t.id} · {groupName(t.group)}
          </code>
          <Badge status={t.status} />
        </div>
        <div>
          <h2>{taskTitle(t)}</h2>
          <p className="task-description">
            {displayNote({ hash: t.created, note: data.description })}
          </p>
        </div>
        <div className="task-facts">
          <div>
            <small>
              <GitBranch />
              {tr('Variante')}
            </small>
            <strong>{t.v}</strong>
          </div>
          <div>
            <small>
              <UserRound />
              {tr('Zuständig')}
            </small>
            <strong>{roles[t.owner]}</strong>
          </div>
          <div>
            <small>{tr('Ausgangsstand')}</small>
            <code title={t.origin}>{short(t.origin)}</code>
          </div>
          <div>
            <small>{t.submitted ? tr('Eingereicht') : tr('Aktueller Stand')}</small>
            <code title={t.submitted ?? data.current}>{short(t.submitted ?? data.current)}</code>
          </div>
        </div>
        {v === t.v && group.count > 0 && (
          <button
            className="task-jump"
            disabled={busy}
            onClick={() => go('Kalibrierdaten', { v, id, group: t.group })}
          >
            {named('Parameter der Gruppe {name} öffnen', groupName(t.group))} <ArrowRight />
          </button>
        )}
        {data.stale && (
          <div className="notice">
            <TriangleAlert />
            {tr(
              'Der Stand hat sich seit der Einreichung geändert. Bitte zur Bearbeitung zurückgeben und erneut einreichen.',
            )}
          </div>
        )}
        {!ended && (!group.count || (!group.engineer && t.owner === 'engineer')) && (
          <div className="notice">
            <TriangleAlert />
            {!group.count
              ? tr('Die Funktionsgruppe fehlt im aktuellen Stand.')
              : tr('Dem Engineer fehlen Schreibrechte für die vollständige Gruppe.')}
          </div>
        )}
        {v !== t.v ? (
          <button disabled={busy} onClick={() => switchTo(t.v)}>
            {named('{name} aktivieren', t.v)}
          </button>
        ) : actions.length ? (
          <Decision key={JSON.stringify([tip, user, id])} data={data} select={select} />
        ) : !ended ? (
          <p>
            {t.status === 'review'
              ? tr('Die Aufgabe wartet auf die Prüfstelle.')
              : t.status === 'escalated'
                ? tr('Pilot oder Administrator müssen die Eskalation bearbeiten.')
                : tr('Die Aufgabe wartet auf ') + roles[t.owner] + '.'}
          </p>
        ) : (
          <div className="info">
            <ListChecks />
            {tr(
              'Der Aufgabenverlauf ist abgeschlossen. Die Freigabe des Kalibrierstands bleibt getrennt.',
            )}
          </div>
        )}
      </div>
      <div className="task-history" aria-busy={!value}>
        <h3 className="task-inline">
          <History /> {tr('Verlauf ·')} {history.total}
        </h3>
        {history.items.map((e) => (
          <article key={e.hash}>
            <div className="task-line">
              <strong>
                {tr(events[e.action])}
                {e.owner ? tr(' · Zuständig ist ') + roles[e.owner] : ''}
              </strong>
              <small>{stamp(e.at)}</small>
            </div>
            {e.action !== 'create' && <p>{displayNote(e)}</p>}
            <small>
              {roles[e.user]} {tr('· Stand')} <code title={e.rev}>{short(e.rev)}</code>{' '}
              {tr('· Ereignis')} <code title={e.hash}>{short(e.hash)}</code>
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

export function Tasks({ projectWide = false, focus }: { projectWide?: boolean; focus?: string }) {
  const { tr, roles, taskTitle } = useI18n()
  const { groupName } = useSampleLabels()

  const { v, user, tip, busy, taskLink } = useWorkspace()
  const [creating, begin] = useState(false),
    [selected, pick] = useState(focus ?? taskLink?.id ?? '')
  const [project, scope] = useState(projectWide || !!focus),
    [mine, limit] = useState(false)
  const [status, filter] = useState<keyof typeof filters>(projectWide ? 'active' : 'all'),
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
              aria-label={tr('Aufgaben suchen')}
              placeholder={tr('Titel, ID, Gruppe …')}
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
              {tr('Gesamtes Projekt')}
            </button>
            <button
              aria-pressed={mine}
              onClick={() => {
                reset()
                limit(!mine)
              }}
            >
              <UserRound />
              {tr('Bei mir')}
            </button>
          </div>
          <ActionButton
            why={busy ? 'busy' : 'role'}
            className="primary"
            disabled={!canCreate || busy}
            onClick={() => begin(true)}
          >
            <Plus />
            {tr('Neue Aufgabe')}
          </ActionButton>
        </div>
        <div className="diff-filters">
          {(Object.keys(filters) as (keyof typeof filters)[]).map((k) => (
            <button
              key={k}
              aria-pressed={status === k}
              onClick={() => {
                reset()
                filter(k)
              }}
            >
              {tr(filters[k])}{' '}
              <b>{data ? (k === 'active' ? openTasks(data.counts) : data.counts[k]) : '…'}</b>
            </button>
          ))}
        </div>
      </section>
      {!data ? (
        <div className="card empty" role="status">
          {tr('Aufgaben werden geladen …')}
        </div>
      ) : active ? (
        <div className="task-grid">
          <section className="card task-list" aria-label={tr('Aufgabenliste')}>
            <div className="task-line">
              <h2>{project ? tr('Alle Varianten') : v}</h2>
              <small>
                {data.total} {data.total === 1 ? tr('Aufgabe') : tr('Aufgaben')}
              </small>
            </div>
            <div key={data.offset} className="task-choices">
              {data.items.map((t) => (
                <button key={t.id} aria-pressed={t.id === active.id} onClick={() => pick(t.id)}>
                  <span className="task-line">
                    <code>{t.id}</code>
                    <Badge status={t.status} />
                  </span>
                  <strong>{taskTitle(t)}</strong>
                  <small>
                    {t.v} · {groupName(t.group)} · {roles[t.owner]}
                  </small>
                  {t.stale && <small className="task-warning">{tr('Stand geändert')}</small>}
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
          <Detail key={JSON.stringify([active.id, tip, user, v])} id={active.id} select={pick} />
        </div>
      ) : (
        <section className="card task-empty">
          <div>
            <ClipboardList />
          </div>
          {search || mine || status !== 'all' ? (
            <>
              <h2>{tr('Keine passenden Aufgaben')}</h2>
              <p>{tr('Für diese Auswahl gibt es keine Treffer.')}</p>
              <button onClick={clear}>{tr('Filter zurücksetzen')}</button>
            </>
          ) : (
            <>
              <h2>{tr('Noch keine Aufgaben.')}</h2>
              <p>
                {canCreate
                  ? tr('Lege für ') +
                    v +
                    tr(' eine Aufgabe an und wähle die zuständige Rolle für eine Funktionsgruppe.')
                  : tr('Pilot und Administrator legen Aufgaben für deine Variante an.')}
              </p>
              {canCreate && (
                <button disabled={busy} onClick={() => begin(true)}>
                  {tr('Erste Aufgabe anlegen')}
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
