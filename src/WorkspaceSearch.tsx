import { ActionButton } from './ActionButton'
import { useEffect, useState, type KeyboardEvent } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Search,
  FileCheck2,
  Folder,
  ClipboardList,
  SlidersHorizontal,
  FlaskConical,
  X,
} from 'lucide-react'
import { useI18n, LanguageSwitch } from './i18n'
import { request, describe, useWorkspace, useSampleLabels, useDialog } from './workspace'
import {
  searchPageSize,
  searchLimit,
  type SearchGroup,
  type SearchHit,
  type SearchKind,
} from './workspace-search'
import { searchExamples, exampleTags } from './search-examples'
import { destinations, type Destination } from './workspace-home'
import { projectAddress } from './ProjectPanel'
import { taskStates } from './taskPolicy'
import { actions } from './reports'
import './workspace-search.css'

type Scope = SearchKind | 'example' | 'all'
const scopes: Scope[] = ['all', 'parameter', 'task', 'evidence', 'project', 'example']
const icons = {
  parameter: SlidersHorizontal,
  task: ClipboardList,
  evidence: FileCheck2,
  project: Folder,
  example: FlaskConical,
}

export function SearchButton({ blocked }: { blocked: boolean }) {
  const { tr } = useI18n()
  const { modal, busy } = useWorkspace()
  useEffect(() => {
    if (blocked || busy) return
    const shortcut = (e: globalThis.KeyboardEvent) => {
      if (
        e.defaultPrevented ||
        e.isComposing ||
        e.altKey ||
        e.shiftKey ||
        !(e.ctrlKey || e.metaKey) ||
        e.key.toLowerCase() !== 'k'
      )
        return
      e.preventDefault()
      if (!e.repeat && !document.querySelector('dialog[open]')) modal('Suche')
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [blocked, busy, modal])
  const label = tr('Werkstatt durchsuchen')
  return (
    <button
      className="finder-toggle"
      disabled={busy}
      onClick={() => modal('Suche')}
      aria-label={label + ' ' + tr('Strg') + ' K'}
      aria-haspopup="dialog"
      aria-keyshortcuts="Control+k Meta+k"
      title={label + ' (' + tr('Strg') + ' K / ⌘ K)'}
    >
      <Search />
      <span>{label}</span> <kbd>{tr('Strg')} K</kbd>
    </button>
  )
}

type Open = (hit: SearchHit) => void

function Result({ hit, open }: { hit: SearchHit | Destination; open: Open }) {
  const { tr, linkTo, projectName, stamp, taskTitle } = useI18n()
  const { name, v, variants, modal } = useWorkspace()
  const { parameterTitle } = useSampleLabels()
  const kind = typeof hit === 'string' ? 'example' : hit.kind
  const Icon = icons[kind]
  let title: string, info: string, action: string, href: string | undefined
  if (typeof hit === 'string') {
    title = tr(hit)
    info = exampleTags[hit]
    action = tr('Beispiel öffnen')
    href = linkTo(destinations[hit])
  } else if (hit.kind === 'project') {
    title = projectName(hit)
    info =
      (hit.active ? tr('Aktives Projekt') + ' · ' + name : tr('Nur Katalogeintrag')) +
      ' · ' +
      hit.id
    action = hit.active ? tr('Projektübersicht') : tr('Im neuen Tab öffnen')
    if (!hit.active) href = linkTo(projectAddress(hit.id))
  } else if (hit.kind === 'parameter') {
    title = hit.id
    info = [parameterTitle(hit.id, hit.title), v, variants[v]!.xcu, hit.address]
      .filter(Boolean)
      .join(' · ')
    action = tr('Im Editor öffnen')
  } else if (hit.kind === 'task') {
    title = hit.id + ' · ' + taskTitle(hit)
    info = hit.v + ' · ' + tr(taskStates[hit.status])
    action = tr('Auftrag öffnen')
  } else {
    title = [tr(actions[hit.event]), hit.reference].filter(Boolean).join(' · ')
    info = [hit.v, stamp(hit.at), hit.id.slice(0, 12)].filter(Boolean).join(' · ')
    action = tr('Beleg ansehen')
  }
  const body = (
    <>
      <span className="finder-symbol">
        <Icon aria-hidden="true" />
      </span>
      <span className="finder-text">
        <strong>{title}</strong>
        <small>{info}</small>
      </span>
      <span className="finder-action">
        {action}
        {href && kind === 'project' ? <ArrowUpRight /> : <ArrowRight />}
      </span>
    </>
  )
  return href ? (
    <a
      className="finder-row"
      href={href}
      target={kind === 'project' ? '_blank' : undefined}
      rel="noopener noreferrer"
      onClick={() => modal(null)}
    >
      {body}
    </a>
  ) : (
    <button
      className="finder-row"
      onClick={() => {
        if (typeof hit !== 'string') open(hit)
      }}
    >
      {body}
    </button>
  )
}

export function WorkspaceSearch({
  open,
}: {
  open: (hit: SearchHit, origin: HTMLElement | null) => void
}) {
  const { dialog, initial: input, origin } = useDialog<HTMLInputElement>()
  const visit = (hit: SearchHit) => open(hit, origin.current)
  const { tr, parameters, errorText, projectName } = useI18n()
  const { modal, project, name, tip, v, variants, first } = useWorkspace()
  const [query, change] = useState('')
  const [scope, scopeTo] = useState<Scope>('all')
  const [offset, move] = useState(0)
  const term = query.trim()
  const group = scope === 'all' || scope === 'example' ? undefined : scope
  const examples = scope === 'example' || scope === 'all' ? searchExamples(term) : []
  const key = JSON.stringify([term, scope, offset, v, tip])
  const [reply, accept] = useState<{ key: string; groups: SearchGroup[]; error?: string }>()
  const current = reply?.key === key ? reply : undefined
  const loading = term && scope !== 'example' && !current
  const groups = current?.groups ?? []
  const total = groups.reduce((n, g) => n + g.total, 0) + examples.length
  const labels = {
    parameter: parameters(),
    task: tr('Aufträge'),
    evidence: tr('Nachweise'),
    project: tr('Lokale Projekte'),
    example: tr('Beispiele'),
    all: tr('Alle'),
  }
  const scopeName = projectName(project)
  const context = [name, scopeName === name ? null : scopeName, v, variants[v]!.xcu]
    .filter(Boolean)
    .join(' · ')
  useEffect(() => {
    if (!term || scope === 'example') return
    let active = true
    const timer = setTimeout(() => {
      request({ op: 'workspaceSearch', term, group, offset, v, expected: tip }).then(
        (groups) => {
          if (active) accept({ key, groups })
        },
        (error) => {
          if (active) accept({ key, groups: [], error: describe(error) })
        },
      )
    }, 110)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [key, term, scope, group, offset, v, tip])
  function reset(next: Scope, term: string, start = 0) {
    scopeTo(next)
    change(term)
    move(start)
    input.current?.focus()
  }
  function navigate(e: KeyboardEvent<HTMLDialogElement>) {
    if (e.nativeEvent.isComposing || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return
    // Native search inputs otherwise consume the first Escape to clear their value.
    if (e.key === 'Escape') {
      e.preventDefault()
      modal(null)
      return
    }
    const typing = e.target === input.current
    const enter = typing && e.key === 'Enter'
    if (!enter && e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    const items = Array.from(dialog.current!.querySelectorAll<HTMLElement>('.finder-row'))
    const cur = items.indexOf(e.target as HTMLElement)
    if (!typing && cur < 0) return
    e.preventDefault()
    if (!items.length || loading) return
    if (enter && total === 1) {
      items[0]!.click()
      return
    }
    const next = typing
      ? e.key === 'ArrowUp'
        ? items.length - 1
        : 0
      : cur + (e.key === 'ArrowUp' ? -1 : 1)
    ;(items[next] ?? input.current)?.focus()
  }
  return (
    <dialog
      className="finder"
      ref={dialog}
      onKeyDown={navigate}
      aria-label={tr('Werkstatt durchsuchen')}
      onCancel={() => modal(null)}
    >
      <div className="finder-top">
        <h2>{tr('Werkstatt durchsuchen')}</h2>
        <LanguageSwitch />
        <button className="icon" aria-label={tr('Suche schließen')} onClick={() => modal(null)}>
          <X />
        </button>
      </div>
      <div className="finder-input">
        <Search aria-hidden="true" />
        <input
          ref={input}
          type="search"
          autoComplete="off"
          spellCheck={false}
          aria-label={tr('Suchbegriff')}
          aria-describedby="finder-context finder-help"
          placeholder={tr('ID, Bezeichnung oder Prüfwert …')}
          maxLength={searchLimit}
          value={query}
          onChange={(e) => {
            change(e.target.value)
            move(0)
          }}
        />
      </div>
      <div className="finder-scope" role="group" aria-label={tr('Bereich auswählen')}>
        {scopes.map((s) => (
          <button key={s} aria-pressed={s === scope} onClick={() => reset(s, query)}>
            {labels[s]}
          </button>
        ))}
      </div>
      <div className="finder-context" id="finder-context">
        <Folder />
        {context}
      </div>
      <span className="sr-only" id="finder-help">
        {tr(
          'Mit den Pfeiltasten einen Treffer auswählen und mit Eingabe öffnen. Escape schließt die Suche.',
        )}
      </span>
      <span role="status" aria-atomic="true" className="sr-only">
        {!term
          ? ''
          : loading
            ? tr('Suche läuft …')
            : current?.error
              ? errorText(current.error)
              : total
                ? [
                    tr('Treffer insgesamt') + ' ' + total,
                    labels[scope],
                    offset ? tr('Ab Treffer') + ' ' + (offset + 1) : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')
                : tr('Keine Treffer.') + ' ' + tr('Andere ID oder Bezeichnung versuchen.')}
      </span>
      <div className="finder-body" key={key} aria-busy={!!loading}>
        {!term ? (
          <div className="finder-hints">
            <p>
              {tr(
                'Suche im aktiven Projekt. Weitere Projekte werden nur nach Name und ID gefunden.',
              )}
            </p>
            <h3>{tr('Suchvorschläge')}</h3>
            <div>
              {[
                ...new Set([
                  ...(scope !== 'example'
                    ? [name, ...first.rows.slice(0, 1).map((row) => row.key)]
                    : []),
                  'CR-291',
                  tr('Pilotarchiv'),
                ]),
              ].map((q) => (
                <button key={q} onClick={() => reset('all', q)}>
                  <Search />
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : loading ? (
          <div className="finder-hints">{tr('Suche läuft …')}</div>
        ) : current?.error ? (
          <div className="finder-hints">{errorText(current.error)}</div>
        ) : (
          <>
            {!total && (
              <div className="finder-hints">
                <h3>{tr('Keine Treffer.')}</h3>
                <p>{tr('Andere ID oder Bezeichnung versuchen.')}</p>
              </div>
            )}
            {groups.map((g) => (
              <section key={g.kind} aria-label={labels[g.kind]}>
                <h3>
                  {labels[g.kind]} <span>{g.total}</span>
                  {scope === 'all' && g.total > g.items.length && (
                    <button onClick={() => reset(g.kind, query)}>
                      {tr('Alle zeigen')}
                      <ChevronRight />
                    </button>
                  )}
                </h3>
                {g.items.map((hit) => (
                  <Result key={hit.id} hit={hit} open={visit} />
                ))}
                {scope !== 'all' && (g.total > searchPageSize || offset > 0) && (
                  <div className="finder-pages">
                    <ActionButton
                      why={'first'}
                      disabled={!offset}
                      onClick={() => reset(scope, query, Math.max(0, offset - searchPageSize))}
                    >
                      <ChevronLeft />
                      {tr('Zurück')}
                    </ActionButton>
                    <span>
                      {offset + 1}–{offset + g.items.length} / {g.total}
                    </span>
                    <ActionButton
                      why={'last'}
                      disabled={offset + g.items.length >= g.total}
                      onClick={() => reset(scope, query, offset + searchPageSize)}
                    >
                      {tr('Weiter')}
                      <ChevronRight />
                    </ActionButton>
                  </div>
                )}
              </section>
            ))}
            {examples.length > 0 && (
              <section aria-label={tr('Synthetische Beispiele')} className="finder-examples">
                <h3>
                  {tr('Synthetische Beispiele')} <span>{examples.length}</span>
                </h3>
                {examples.map((key) => (
                  <Result key={key} hit={key} open={visit} />
                ))}
              </section>
            )}
          </>
        )}
      </div>
      <div className="finder-foot">
        <kbd>↑ ↓</kbd>
        {tr('Treffer auswählen')}
        <kbd>{tr('Eingabe')}</kbd>
        {tr('Öffnen')}
        <kbd>Esc</kbd>
        {tr('Schließen')}
      </div>
    </dialog>
  )
}
