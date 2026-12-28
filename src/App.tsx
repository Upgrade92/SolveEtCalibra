import { benchReasons } from './i18n/series'
import { useI18n, LanguageSwitch } from './i18n'
import { lazy, Suspense, useEffect, useState, useRef, useMemo } from 'react'
import { SearchButton, WorkspaceSearch } from './WorkspaceSearch'
import type { SearchHit } from './workspace-search'
import { WorkspaceHome, WorkspaceNav } from './WorkspaceHome'
import { lastAreaKey, resumePage, startsAtHome } from './workspace-home'
import type { VariantStatus } from './overview'
import {
  Activity,
  House,
  ArrowLeft,
  ListChecks,
  ArrowLeftRight,
  LayoutDashboard,
  Files,
  Archive,
  Layers,
  CarFront,
  Check,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  Cpu,
  Database,
  Download,
  FileClock,
  Folder,
  GitBranch,
  LockKeyhole,
  Menu,
  PanelLeftClose,
  ShieldCheck,
  SlidersHorizontal,
  Upload,
  Users,
  X,
} from 'lucide-react'
import { type User, type Command } from './core'
import {
  Context,
  ProjectOpenError,
  Dialog,
  describe,
  request,
  type Page,
  type TaskLink,
  type Modal,
} from './workspace'
import type { View, StateRequest } from './protocol'
import { Comparison } from './Comparison'
import { Overview } from './Overview'
import { Workbench, type EditorDraft } from './Workbench'
import { Workflow, Audit } from './Workflow'
import { ProjectPanel, ProjectRecovery } from './ProjectPanel'
import { primary, type ProjectEntry } from './projects'
import { TransferPanel } from './TransferPanel'
import logo from './mark.svg'
import { SourceLinks } from './SourceLinks'
import { DemoIndex, DemoLink } from './DemoGuide'

const Vehicle = lazy(() => import('./Vehicle').then((m) => ({ default: m.Vehicle })))
const Trial = lazy(() => import('./Vehicle').then((m) => ({ default: m.Trial })))

const SeriesDesk = lazy(() => import('./SeriesDesk'))
const Tasks = lazy(() => import('./TaskBoard').then((m) => ({ default: m.Tasks })))
const TemplateLibrary = lazy(() =>
  import('./TemplateLibrary').then((m) => ({ default: m.TemplateLibrary })),
)
const nav = {
  Projektübersicht: LayoutDashboard,
  Kalibrierdaten: SlidersHorizontal,
  Vergleich: ArrowLeftRight,
  Varianten: GitBranch,
  Komponenten: Archive,
  Variantenserien: Layers,
  Vorlagen: Files,
  Fahrzeug: CarFront,
  Aufgaben: ListChecks,
  Prüfung: ShieldCheck,
  'Audit-Log': FileClock,
  Zugriffsrechte: Users,
}
const resultPages = {
  parameter: 'Kalibrierdaten',
  task: 'Aufgaben',
  project: 'Projektübersicht',
  evidence: 'Audit-Log',
} as const satisfies Record<SearchHit['kind'], Page>
type Jump = {
  hit: SearchHit
  from: Page | 'Arbeitsplatz'
  draft: EditorDraft
  origin: HTMLElement | null
}

export default function App() {
  const { tr, roles, errorText, linkTo, projectName, originalTitle } = useI18n()

  const [exampleOnly] = useState(
    () => new URLSearchParams(location.search).get('demo') === 'winter',
  )
  const [projectId] = useState(() =>
    exampleOnly
      ? undefined
      : (new URLSearchParams(location.hash.slice(1)).get('project') ?? primary.id),
  )
  const [home, setHome] = useState(() => startsAtHome(location.search, location.hash))
  const [visited, setVisited] = useState(!home)
  const [entry, setEntry] = useState<{
    visit: number
    filter?: VariantStatus
    projectTasks?: boolean
  }>({ visit: 0 })
  const menuButton = useRef<HTMLButtonElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const content = useRef<HTMLElement>(null)
  const [alternatives, setAlternatives] = useState<ProjectEntry[]>([])
  const [view, setView] = useState<View>(),
    [basePage, setPage] = useState<Page>(() =>
      home && projectId
        ? resumePage(projectId, (key) => localStorage.getItem(key))
        : 'Kalibrierdaten',
    ),
    [user, setUser] = useState<User>('pilot')
  const [modal, setModal] = useState<Modal>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [msg, setMsg] = useState('')
  const [offlineError, setOfflineError] = useState(false),
    [updateReady, showUpdate] = useState(false),
    [open, setOpen] = useState(false)
  const [taskLink, link] = useState<TaskLink>()
  const [jumps, setJumps] = useState<Jump[]>([])
  const lastJump = jumps.at(-1)
  const page = lastJump ? resultPages[lastJump.hit.kind] : basePage
  const draft = useMemo<EditorDraft>(() => ({}), [view?.v, view?.hash, taskLink?.id])
  function focusContent() {
    setOpen(false)
    window.scrollTo(0, 0)
    requestAnimationFrame(() =>
      document.querySelector<HTMLElement>('.body h1')?.focus({ preventScroll: true }),
    )
  }
  function closeMenu() {
    if (!open) return
    setOpen(false)
    requestAnimationFrame(() => menuButton.current?.focus())
  }
  // Search is a temporary visit. Keep the originating form mounted and its task binding intact.
  function visitResult(hit: SearchHit, origin: HTMLElement | null) {
    if (busy || (hit.kind === 'project' && !hit.active)) return
    const activeDraft = lastJump?.draft ?? draft
    if (
      page === 'Kalibrierdaten' &&
      hit.kind === 'parameter' &&
      activeDraft.value?.key === hit.id
    ) {
      setModal(null)
      setHome(false)
      focusContent()
      return
    }
    const resultDraft: EditorDraft =
      hit.kind === 'parameter'
        ? {
            catalogue: {
              selected: hit.id,
              offset: hit.offset,
              query: '',
              filter: '',
              sorted: false,
            },
          }
        : {}
    setJumps((previous) => [
      ...previous,
      { hit, from: home ? 'Arbeitsplatz' : page, draft: resultDraft, origin },
    ])
    setModal(null)
    setHome(false)
    focusContent()
  }
  function returnFromSearch() {
    setJumps((previous) => previous.slice(0, -1))
    setHome(lastJump?.from === 'Arbeitsplatz')
    // Restore the original control only if it still belongs to the revealed form.
    requestAnimationFrame(() => {
      const field = lastJump?.origin
      if (field && field !== document.body && field.isConnected) {
        field.focus()
        if (document.activeElement === field) return
      }
      document.querySelector<HTMLElement>('.body h1')?.focus()
    })
  }
  function enter(pg: Page, task?: TaskLink, filter?: VariantStatus, allTasks = false) {
    setJumps([])
    link(task)
    // A dashboard shortcut applies its filter again. Resume keeps the mounted selection.
    if (home || lastJump || pg !== page)
      setEntry((previous) => ({ visit: previous.visit + 1, filter, projectTasks: allTasks }))
    setPage(pg)
    setVisited(true)
    setHome(false)
    setError('')
    if (projectId) {
      try {
        localStorage.setItem(lastAreaKey(projectId), pg)
      } catch {
        /* Navigation still works in this tab. */
      }
    }
    focusContent()
  }
  const go = (pg: Page, task?: TaskLink) => enter(pg, task)
  const openArea = (pg: Page, filter?: VariantStatus) =>
    enter(pg, undefined, filter, pg === 'Aufgaben')
  const resumeArea = () => {
    if (!visited && !lastJump) go(page)
    else {
      setHome(false)
      focusContent()
    }
  }
  useEffect(() => {
    if (!open) return
    const media = matchMedia('(max-width: 990px)')
    const resize = () => {
      if (!media.matches) setOpen(false)
    }
    media.addEventListener('change', resize)
    closeButton.current?.focus()
    return () => media.removeEventListener('change', resize)
  }, [open])
  useEffect(() => {
    if (!exampleOnly)
      document.title = originalTitle.replace(/Kalibrierdaten$/, tr(home ? 'Arbeitsplatz' : page))
  }, [exampleOnly, home, page, tr, originalTitle])
  const run = async (req: StateRequest) => {
    setBusy(true)
    setError('')
    try {
      const next = await request(req)
      if (lastJump && (view?.tip !== next.tip || view?.v !== next.v)) {
        // Result positions and editing rights belong to the previous snapshot.
        setJumps([])
        setPage(page)
        setVisited(true)
        setEntry((e) => ({ visit: e.visit + 1 }))
        link(undefined)
      }
      if (req.op === 'select') link(undefined)
      setView(next)
      setModal(null)
      if (req.op !== 'open' && req.op !== 'select') setMsg(next.tip.slice(0, 8))
      return true
    } catch (e) {
      if (e instanceof ProjectOpenError) setAlternatives(e.alternatives)
      setError(describe(e))
      return false
    } finally {
      setBusy(false)
    }
  }
  useEffect(() => {
    void run({ op: 'open', example: exampleOnly, projectId })
    const original = location.hash
    const guard = () => {
      if (!exampleOnly && location.hash !== original) {
        history.replaceState(null, '', location.pathname + location.search + original)
        setError('PROJECT_SWITCH')
      }
    }
    window.addEventListener('hashchange', guard)
    const warn = () => setOfflineError(true)
    window.addEventListener('offline-error', warn)
    const sw = navigator.serviceWorker
    let controlled = !!sw?.controller
    const update = () => {
      if (controlled) showUpdate(true)
      controlled = true
    }
    sw?.addEventListener('controllerchange', update)
    return () => {
      window.removeEventListener('hashchange', guard)
      sw?.removeEventListener('controllerchange', update)
      window.removeEventListener('offline-error', warn)
    }
  }, [])
  useEffect(() => {
    if (!msg) return
    const t = setTimeout(() => setMsg(''), 3500)
    return () => clearTimeout(t)
  }, [msg])
  if (!view)
    return (
      <main className="splash">
        <LanguageSwitch />
        <img src={logo} alt="" />
        <h2>SolveEtCalibra</h2>
        {error ? (
          <>
            <p role="alert">{errorText(error)}</p>
            <DemoLink />
            <SourceLinks />
            <button onClick={() => location.reload()}>{tr('Erneut öffnen')}</button>
            {projectId !== undefined && alternatives.length > 0 && (
              <ProjectRecovery entries={alternatives} projectId={projectId} />
            )}
          </>
        ) : (
          <p>
            {exampleOnly
              ? tr('Winterversuch wird vorbereitet …')
              : tr('Lokales Projekt wird geprüft …')}
          </p>
        )}
      </main>
    )
  const { v, storage, variants, software: s } = view,
    a = variants[v]!
  const pending = view.pending && !view.approved,
    flags = view.findingCount + Number(pending) + Number(!!view.benchBlocked)
  const commit = (cmd: Command, note: string) =>
    run({ op: 'apply', cmd, note, user, expected: view.tip })
  const switchTo = (v: string) => {
    void run({ op: 'select', v })
  }
  const context = {
    ...view,
    user,
    busy,
    commit,
    switchTo,
    taskLink,
    go,
    modal: setModal,
    run,
    report: setError,
  }
  if (exampleOnly)
    return (
      <Context.Provider value={context}>
        <main className="vh-demo vh-desk">
          <div className="vh-brand">
            <img src={logo} alt="" />
            <strong>SolveEtCalibra</strong>
            <LanguageSwitch />
            <a href={linkTo('./')} target="_blank" rel="noopener noreferrer">
              {tr('Werkstatt öffnen')} <ChevronRight />
            </a>
          </div>
          {error && (
            <div role="alert" className="notice">
              {errorText(error)}
            </div>
          )}
          {offlineError && <p role="alert">{tr('Offline-Cache nicht verfügbar.')}</p>}
          {updateReady && (
            <p role="status">{tr('Neue Version verfügbar. Zum Aktualisieren neu laden.')}</p>
          )}
          <Suspense fallback={<p role="status">{tr('Winterversuch wird vorbereitet …')}</p>}>
            <Trial standalone />
          </Suspense>
          <SourceLinks />
        </main>
      </Context.Provider>
    )
  const titles: Record<Page, string> = {
    Projektübersicht: tr('Datenqualität und Freigaben für alle xCUs im Projekt'),
    Kalibrierdaten: tr('Parameter und Rohwerte des aktiven Steuergeräts'),
    Vergleich: tr('Varianten und frühere Revisionen derselben xCU vergleichen'),
    Varianten: tr('Basisstände verzweigen und Änderungen zusammenführen'),
    Vorlagen: tr('Kalibrierwerte versionieren und ihre Verwendung bis zum Fahrzeug verfolgen'),
    Variantenserien: tr('Auswirkungen prüfen und Komponenten gemeinsam übernehmen'),
    Komponenten: tr('Parametersätze als versionierte Teilmengen verwalten'),
    Fahrzeug: tr('Steuergeräte zusammenstellen und Freigaben nachvollziehen'),
    Aufgaben: tr('Arbeit je Funktionsgruppe zuweisen, prüfen und bei Bedarf eskalieren'),
    Prüfung: tr('Grenzwerte, Auffälligkeiten und Freigabeentscheidungen'),
    'Audit-Log': tr('Unveränderliche Ereignisfolge im lokalen Projekt'),
    Zugriffsrechte: tr('Lokale Rollen und Verantwortlichkeiten verwalten'),
  }
  return (
    <Context.Provider value={context}>
      <div className={'shell ' + (open ? 'open ' : '') + (home ? 'ws-home' : '')} aria-busy={busy}>
        <a
          href="#content"
          className="ws-skip"
          tabIndex={open ? -1 : 0}
          onClick={(e) => {
            e.preventDefault()
            content.current?.focus()
          }}
        >
          {tr('Zum Inhalt')}
        </a>
        {open && (
          <button
            className="scrim"
            tabIndex={-1}
            onClick={closeMenu}
            aria-label={tr('Menü schließen')}
          />
        )}
        <aside
          id="navigation"
          onKeyDown={(e) => {
            if (!open) return
            if (e.key === 'Escape') {
              e.preventDefault()
              closeMenu()
            }
            if (e.key === 'Tab') {
              const items = Array.from(
                e.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled),a[href]'),
              ).filter((el) => el.offsetWidth)
              const first = items[0],
                last = items.at(-1)
              if (e.shiftKey && e.target === first) {
                e.preventDefault()
                last?.focus()
              } else if (!e.shiftKey && e.target === last) {
                e.preventDefault()
                first?.focus()
              }
            }
          }}
        >
          <div className="brand">
            <img src={logo} alt="" />
            SolveEtCalibra
            <button
              aria-label={tr('Menü einklappen')}
              className="icon mobile"
              ref={closeButton}
              onClick={closeMenu}
            >
              <PanelLeftClose />
            </button>
          </div>
          {home ? (
            <WorkspaceNav focusHome={focusContent} closeMenu={closeMenu} />
          ) : (
            <nav aria-label={tr('Arbeitsbereiche')}>
              <button
                className="ws-back"
                onClick={() => {
                  setHome(true)
                  focusContent()
                }}
              >
                <House />
                {tr('Arbeitsplatz')}
              </button>
              {(Object.keys(nav) as Page[]).map((pg, i) => {
                const Icon = nav[pg]
                return (
                  <div key={pg}>
                    {(i === 0 || pg === 'Aufgaben') && (
                      <div className="eyebrow">
                        {i === 0 ? tr('Arbeitsbereich') : tr('Verwaltung')}
                      </div>
                    )}
                    <button
                      aria-describedby={pg === 'Prüfung' && flags > 0 ? 'issue-count' : undefined}
                      aria-current={page === pg ? 'page' : undefined}
                      onClick={() => go(pg)}
                    >
                      <Icon />
                      {tr(pg)}
                    </button>
                    {pg === 'Prüfung' && flags > 0 && <b id="issue-count">{flags}</b>}
                  </div>
                )
              })}
            </nav>
          )}
          <div className="sidefoot">
            <div className="storage">
              <Database />
              <div>
                <strong>{tr('Lokaler Speicher')}</strong>
                <small>{storage} · SQLite WASM</small>
              </div>
              <i />
            </div>
            <button onClick={() => setModal('Datenschutz')}>
              <LockKeyhole />
              {tr('Daten & Datenschutz')}
            </button>
          </div>
        </aside>
        <div className="body" inert={open}>
          <header>
            <div className="flex items-center gap-3 min-w-0">
              <button
                className="icon mobile"
                ref={menuButton}
                aria-controls="navigation"
                aria-expanded={open}
                onClick={() => setOpen(true)}
                aria-label={tr('Menü')}
              >
                <Menu />
              </button>
              {home ? (
                <h1 tabIndex={-1}>{tr('Arbeitsplatz')}</h1>
              ) : (
                <>
                  <button
                    className="project-picker"
                    aria-haspopup="dialog"
                    title={projectName(view.project) + ' · ' + view.name}
                    onClick={() => {
                      setError('')
                      setModal('Projekte')
                    }}
                    disabled={busy}
                  >
                    <Folder />
                    <span>
                      <small>
                        {tr('Projekte')}
                        {view.project && view.project.id !== primary.id
                          ? ' · ' + view.project.id.slice(0, 5)
                          : ''}
                      </small>
                      <strong>
                        {view.project?.id === primary.id ? view.name : view.project?.label}
                      </strong>
                    </span>
                    <ChevronDown />
                  </button>
                  <div className="selectbox">
                    <GitBranch />
                    <select
                      aria-label={tr('Aktive Variante')}
                      value={v}
                      disabled={busy}
                      onChange={(e) => switchTo(e.target.value)}
                    >
                      {Object.entries(variants).map(([k, a]) => (
                        <option key={k} value={k}>
                          {k} · {a.xcu}
                        </option>
                      ))}
                    </select>
                    <ChevronDown />
                  </div>
                </>
              )}
            </div>
            <SearchButton blocked={open || !!modal} />
            {home && (
              <button
                className="ws-import"
                aria-label="Import"
                aria-haspopup="dialog"
                disabled={busy}
                onClick={() => setModal('Import')}
              >
                <Upload />
                <span>Import</span>
              </button>
            )}
            <LanguageSwitch />
            <div className="role selectbox">
              <span className="avatar">
                {user === 'pilot'
                  ? 'CP'
                  : user === 'admin'
                    ? 'AD'
                    : user === 'engineer'
                      ? 'CE'
                      : 'TA'}
              </span>
              <select
                aria-label={tr('Rolle')}
                value={user}
                onChange={(e) => {
                  setError('')
                  setUser(e.target.value as User)
                }}
              >
                {Object.entries(roles).map(([k, name]) => (
                  <option value={k} key={k}>
                    {name}
                  </option>
                ))}
              </select>
              <ChevronDown />
            </div>
          </header>
          <main id="content" ref={content} tabIndex={-1}>
            {!home && lastJump && (
              <button className="finder-back" onClick={returnFromSearch} disabled={busy}>
                <ArrowLeft />
                {tr('Zurück zu')} {tr(lastJump.from)}
              </button>
            )}
            {!home && (
              <div className="titlebar">
                <div>
                  <h1 tabIndex={-1}>{tr(page)}</h1>
                  {page === 'Kalibrierdaten' && (
                    <button
                      className="ws-skip to-parameter"
                      onClick={() => {
                        content.current
                          ?.querySelector<HTMLElement>(
                            '.ws-tool:not([hidden]) [data-parameter-target]',
                          )
                          ?.focus()
                      }}
                    >
                      {tr('Zum ausgewählten Parameter')}
                    </button>
                  )}
                  {page === 'Kalibrierdaten' ? (
                    <div className="subline">
                      <Cpu />
                      {a.xcu}
                      <span>·</span>
                      {s.name}
                      {s.version && ' v' + s.version}.a2l<span>·</span>
                      <strong className={'state ' + (pending || view.benchBlocked ? 'amber' : '')}>
                        {view.benchBlocked
                          ? tr(benchReasons[view.benchBlocked])
                          : pending
                            ? tr('Review offen')
                            : view.released
                              ? tr('Freigegeben')
                              : view.approved
                                ? tr('Geprüft')
                                : tr('Festgeschrieben')}
                      </strong>
                    </div>
                  ) : (
                    <p>{titles[page]}</p>
                  )}
                </div>
                {page === 'Vergleich' ? (
                  <span className="state">
                    <LockKeyhole /> {tr('Schreibgeschützt')}
                  </span>
                ) : (
                  <div className="flex gap-2">
                    {page === 'Kalibrierdaten' && <DemoLink />}
                    <button onClick={() => setModal('Import')}>
                      <Upload />
                      Import
                    </button>
                    <button className="primary" onClick={() => setModal('Export')}>
                      <Download />
                      Export
                    </button>
                  </div>
                )}
              </div>
            )}
            {updateReady && (
              <div role="status" className="notice">
                {tr('Neue Version verfügbar. Speichere offene Änderungen und lade die Seite neu.')}
                <button
                  className="icon"
                  aria-label={tr('Updatehinweis schließen')}
                  onClick={() => showUpdate(false)}
                >
                  <X />
                </button>
              </div>
            )}
            {offlineError && (
              <div role="alert" className="notice">
                {tr('Offline-Cache nicht verfügbar. Vor dem Schließen sichern.')}
              </div>
            )}
            {error && !modal && (
              <div className="notice" role="alert">
                <CircleAlert />
                {errorText(error)}
                <button
                  className="icon"
                  onClick={() => setError('')}
                  aria-label={tr('Meldung schließen')}
                >
                  <X />
                </button>
              </div>
            )}
            {home && (
              <WorkspaceHome
                resume={visited || lastJump || page !== 'Kalibrierdaten' ? page : undefined}
                resumeArea={resumeArea}
                openArea={openArea}
              />
            )}
            {visited && (
              <div className="ws-tool" hidden={home || !!lastJump}>
                {basePage === 'Projektübersicht' ? (
                  <Overview key={entry.visit} initialStatus={entry.filter} />
                ) : basePage === 'Fahrzeug' ? (
                  <Suspense fallback={<p role="status">{tr('Prüfung läuft …')}</p>}>
                    <Vehicle />
                  </Suspense>
                ) : basePage === 'Variantenserien' ||
                  basePage === 'Aufgaben' ||
                  basePage === 'Vorlagen' ? (
                  <Suspense fallback={<p role="status">{tr('Prüfung läuft …')}</p>}>
                    {basePage === 'Variantenserien' ? (
                      <SeriesDesk key={v} />
                    ) : basePage === 'Aufgaben' ? (
                      <Tasks key={entry.visit} projectWide={entry.projectTasks} />
                    ) : (
                      <TemplateLibrary />
                    )}
                  </Suspense>
                ) : basePage === 'Vergleich' ? (
                  <Comparison key={v + view.tip} />
                ) : basePage === 'Kalibrierdaten' ? (
                  <>
                    <Workbench key={v + a.schema} draft={draft} />
                    <DemoIndex />
                  </>
                ) : basePage === 'Audit-Log' ? (
                  <Audit key={view.tip} />
                ) : (
                  <Workflow key={v + basePage + user + view.tip} page={basePage} />
                )}
              </div>
            )}
            {jumps.map(({ hit, draft }, i) => (
              <div key={i} className="ws-tool" hidden={home || i !== jumps.length - 1}>
                <Context.Provider value={{ ...context, taskLink: undefined }}>
                  <Suspense fallback={<p role="status">{tr('Prüfung läuft …')}</p>}>
                    {hit.kind === 'parameter' ? (
                      <Workbench draft={draft} />
                    ) : hit.kind === 'task' ? (
                      <Tasks focus={hit.id} />
                    ) : hit.kind === 'evidence' ? (
                      <Audit initialHash={hit.id} />
                    ) : (
                      <Overview />
                    )}
                  </Suspense>
                </Context.Provider>
              </div>
            ))}
            <SourceLinks contract={!home} />
          </main>
        </div>
        {modal === 'Suche' && <WorkspaceSearch open={visitResult} />}
        {modal === 'Datenschutz' && (
          <Dialog title={tr('Daten & Datenschutz')}>
            <div className="info">
              <Activity /> {tr('Lokale Verarbeitung ·')} {storage}
            </div>
            <p>
              {tr(
                'Kalibrierdaten bleiben in diesem Browserprofil. Die Anwendung setzt keine Cookies, nutzt keine Tracker und sendet keine Telemetrie. Beim Laden der Programmdateien erhält der Host Verbindungsdaten wie die IP-Adresse.',
              )}
            </p>
            <p>
              {tr(
                'Die vier Rollen simulieren die Zuständigkeiten lokal. Der Rollenwechsel prüft keine Identität. Für verbindliche Freigaben sind unabhängige Prüfung und Signaturen erforderlich.',
              )}
            </p>
            <p>
              {tr(
                'Browserdaten können gelöscht werden. Sichere das Projekt als JSON oder SQLite und verwahre den SHA-256-Wert getrennt. Zum Entfernen die Websitedaten dieses Ursprungs und die Exporte löschen. Andere Anwendungen derselben Origin können davon betroffen sein.',
              )}
            </p>
            <p>
              {tr(
                'Das Startprojekt Orion GT enthält synthetische Beispieldaten. Ein eigenes Projekt lässt sich als Administrator mit einer A2L-Datei im Import anlegen.',
              )}
            </p>
          </Dialog>
        )}
        {modal === 'Projekte' && <ProjectPanel error={error} />}
        {(modal === 'Import' || modal === 'Projektimport' || modal === 'Export') && (
          <TransferPanel
            mode={modal === 'Projektimport' ? 'Import' : modal}
            separate={modal === 'Projektimport'}
            error={error}
            clear={() => setError('')}
          />
        )}
        {msg && (
          <div role="status" className="toast">
            <Check />
            {tr('Lokal gespeichert · ')}
            {msg}
          </div>
        )}
      </div>
    </Context.Provider>
  )
}
