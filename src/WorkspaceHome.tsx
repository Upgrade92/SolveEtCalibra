import { useState, type ReactNode } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Boxes,
  CarFront,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  CirclePlay,
  Cpu,
  FileArchive,
  FolderOpen,
  GitBranch,
  GitPullRequest,
  History,
  LayoutDashboard,
  ListChecks,
  PanelsTopLeft,
  Plug,
  Route,
  ShieldCheck,
  SlidersHorizontal,
  Snowflake,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { useI18n, type Message } from './i18n'
import { useRead, useWorkspace, type Page } from './workspace'
import { actions } from './reports'
import { primary } from './projects'
import {
  areas,
  destinations,
  integrationLinks,
  openTasks,
  pilotLinks,
  type Destination,
} from './workspace-home'
import type { VariantStatus } from './overview'
import { DemoIndex } from './DemoGuide'
import vehicle from './project-vehicle.svg'
import './workspace-home.css'

type Area = (typeof areas)[number] | 'Integration & API' | 'Lernzentrum'

const sections: Partial<Record<Page, Area>> = {
  Kalibrierdaten: areas[1],
  Projektübersicht: areas[1],
  Vergleich: areas[2],
  Varianten: areas[2],
  Variantenserien: areas[2],
  Vorlagen: areas[2],
  Fahrzeug: areas[3],
  Komponenten: areas[3],
  Aufgaben: areas[4],
  Prüfung: areas[4],
  'Audit-Log': areas[4],
}
export function WorkspaceNav({
  current,
  issues,
  focusHome,
  closeMenu,
}: {
  current?: Page
  issues: number
  focusHome: () => void
  closeMenu: () => void
}) {
  const { tr, linkTo, demos } = useI18n()
  const { go } = useWorkspace()
  const active = current && sections[current]
  const [expanded, expand] = useState<Area | undefined>(active)
  const section = (name: Area, Icon: LucideIcon, children: ReactNode) => {
    const shown = expanded === name
    const id = 'nav-' + name.replaceAll(' ', '-').replace('&', 'and')
    return (
      <div key={name}>
        <button
          aria-expanded={shown}
          data-active={active === name || undefined}
          aria-describedby={name === areas[4] && issues ? 'issue-count' : undefined}
          aria-controls={id}
          onClick={() => expand(shown ? undefined : name)}
        >
          <Icon />
          {tr(name)}
          {name === areas[4] && issues > 0 && (
            <span id="issue-count" aria-hidden="true">
              {issues}
              <span className="sr-only"> {tr('Prüfbefunde')}</span>
            </span>
          )}
          <ChevronDown className="ws-caret" />
        </button>
        <div hidden={!shown} id={id} className="ws-subnav">
          {children}
        </div>
      </div>
    )
  }
  function external(name: Destination) {
    return (
      <a
        key={name}
        href={linkTo(destinations[name])}
        target="_blank"
        rel="noopener noreferrer"
        onClick={closeMenu}
      >
        {tr(name)} <ArrowUpRight />
        <span className="sr-only">{tr('Öffnet in einem neuen Tab')}</span>
      </a>
    )
  }
  const local = (page: Page, title: Message = page) => (
    <button aria-current={page === current ? 'page' : undefined} onClick={() => go(page)}>
      {tr(title)}
    </button>
  )
  return (
    <nav className="ws-nav" aria-label={tr('Arbeitsbereiche')}>
      <div className="eyebrow">{tr('Arbeitsbereiche')}</div>
      <button aria-current={current ? undefined : 'page'} onClick={focusHome}>
        <LayoutDashboard />
        {tr(areas[0])}
      </button>
      {section(
        areas[1],
        SlidersHorizontal,
        <>
          {local('Kalibrierdaten')}
          {local('Projektübersicht')}
        </>,
      )}
      {section(
        areas[2],
        GitBranch,
        <>
          {local('Vergleich')}
          {local('Varianten', 'Verzweigen & zusammenführen')}
          {local('Variantenserien')}
          {local('Vorlagen')}
        </>,
      )}
      {section(
        areas[3],
        CarFront,
        <>
          {local('Fahrzeug', 'Fahrzeug konfigurieren')}
          {local('Komponenten')}
        </>,
      )}
      {section(
        areas[4],
        ShieldCheck,
        <>
          {local('Aufgaben')}
          {local('Prüfung')}
          {local('Audit-Log')}
        </>,
      )}
      {section(areas[5], FileArchive, pilotLinks.map(external))}
      <div className="eyebrow">{tr('Weitere Bereiche')}</div>
      {section('Integration & API', Plug, integrationLinks.map(external))}
      {section(
        'Lernzentrum',
        CirclePlay,
        <>
          {external('Lernzentrum öffnen')}
          {external('Winterversuch')}
          {demos.map((f) => (
            <a
              key={f.id}
              href={linkTo('./?film=' + f.id)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={closeMenu}
            >
              {f.id} · {f.title}
              <ArrowUpRight />
              <span className="sr-only">{tr('Öffnet in einem neuen Tab')}</span>
            </a>
          ))}
        </>,
      )}
      <button
        aria-current={current === 'Zugriffsrechte' ? 'page' : undefined}
        onClick={() => go('Zugriffsrechte')}
      >
        <Users />
        {tr('Zugriffsrechte')}
      </button>
    </nav>
  )
}

const stages = [
  ['blocked', 'Gesperrte Varianten'],
  ['ready', 'Freigabebereite Varianten'],
  ['released', 'Freigegebene Varianten'],
] as const

type HomeActions = {
  resume?: Page
  resumeArea: () => void
  openArea: (page: Page, status?: VariantStatus) => void
}

function Status({ openArea }: Pick<HomeActions, 'openArea'>) {
  const { tr, format } = useI18n()
  const { user } = useWorkspace()
  const counts = useRead({ op: 'overview' })?.counts
  const tasks = useRead({ op: 'tasks', offset: 0, user, project: true })?.counts
  let angle = 0
  return (
    <section className="ws-panel" aria-labelledby="ws-status">
      <div className="ws-panel-head">
        <h2 id="ws-status">{tr('Gespeicherte Varianten')}</h2>
        <button onClick={() => openArea('Projektübersicht')}>
          {tr('Projektübersicht')}
          <ArrowRight />
        </button>
      </div>
      <div className="ws-summary">
        <div className="ws-ring">
          <svg viewBox="0 0 110 110" aria-hidden="true">
            <circle cx="55" cy="55" r="48" stroke="#edf1f5" />
            {counts &&
              counts.all > 0 &&
              stages.map(([id]) => {
                const arc = (counts[id] * 100) / counts.all
                const start = angle
                angle += arc
                const size = arc === 100 ? arc : arc - Math.min(1.35, arc / 3)
                return (
                  arc > 0 && (
                    <circle
                      key={id}
                      cx="55"
                      cy="55"
                      r="48"
                      className={'ws-' + id}
                      stroke="currentColor"
                      pathLength="100"
                      strokeDasharray={size + ' ' + (100 - size)}
                      strokeDashoffset={-start}
                    />
                  )
                )
              })}
          </svg>
          <div>
            <strong>{counts ? format(counts.all) : '…'}</strong>
            {tr('Varianten')}
          </div>
        </div>
        <div className="ws-stages">
          {stages.map(([id, label]) => (
            <button key={id} disabled={!counts} onClick={() => openArea('Projektübersicht', id)}>
              <i className={'ws-' + id} />
              <span>{tr(label)}</span>
              <strong>{counts ? format(counts[id]) : '…'}</strong>
              <ChevronRight />
            </button>
          ))}
        </div>
      </div>
      <button className="ws-tasks" onClick={() => openArea('Aufgaben')}>
        <ListChecks />
        {tr('Offene Aufgaben')}
        <strong>{tasks ? format(openTasks(tasks)) : '…'}</strong>
        <ChevronRight />
      </button>
    </section>
  )
}

function Recent() {
  const { tr, stamp, displayNote } = useI18n()
  const { go } = useWorkspace()
  const log = useRead({ op: 'audit', search: '', offset: 0 })
  return (
    <section className="ws-panel" aria-labelledby="ws-last">
      <div className="ws-panel-head">
        <h2 id="ws-last">{tr('Letzte Aktivitäten')}</h2>
        <button aria-label={tr('Audit-Log öffnen')} onClick={() => go('Audit-Log')}>
          {tr('Audit-Log')}
          <ArrowRight />
        </button>
      </div>
      <ol className="ws-events">
        {log?.items.slice(0, 3).map((e) => {
          const Icon =
            e.kind === 'release'
              ? CircleCheck
              : e.kind === 'write'
                ? SlidersHorizontal
                : e.kind === 'branch'
                  ? GitPullRequest
                  : e.kind === 'create'
                    ? Boxes
                    : History
          return (
            <li key={e.hash}>
              <span>
                <Icon />
              </span>
              <div>
                <strong>
                  {tr(actions[e.kind])}
                  {e.v ? ' · ' + e.v : ''}
                </strong>
                <p title={displayNote(e)}>{displayNote(e)}</p>
              </div>
              <time dateTime={e.at}>{stamp(e.at)}</time>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

const paths = [
  [
    'Winterversuch',
    'Winterversuch starten',
    'Fünf Steuergeräte zu einem Fahrzeug verbinden.',
    Snowflake,
    'winter',
  ],
  [
    'Geführte Änderung',
    'Änderung verfolgen',
    'In acht Schritten von CR-291 bis zum Pilotarchiv.',
    Route,
    'trace',
  ],
  [
    'Pilotarchiv',
    'Pilotarchiv prüfen',
    'Belege abgleichen und die Übergabe wiederholen.',
    FileArchive,
    'archive',
  ],
] as const

export function WorkspaceHome({ resume, openArea, resumeArea }: HomeActions) {
  const { tr, format, parameters, linkTo, named, projectName } = useI18n()
  const { name, v, variants, software, total, modal, busy, project } = useWorkspace()
  return (
    <div className="ws-content">
      <section className="ws-project" aria-labelledby="ws-name">
        <img src={vehicle} alt="" draggable="false" />
        <div className="ws-copy">
          <div className="ws-kicker">
            <span />
            {tr('Aktives Projekt')}
            {software.example && <span className="ws-badge">{tr('Synthetische Daten')}</span>}
          </div>
          <h2 id="ws-name">{project && project.id !== primary.id ? projectName(project) : name}</h2>
          <div className="ws-context">
            <span>
              <GitBranch />
              {v}
            </span>
            <span>
              <Cpu />
              {variants[v]!.xcu}
            </span>
            <span>
              <PanelsTopLeft />
              {format(total)} {parameters(total)}
            </span>
          </div>
          <div className="ws-actions">
            <button onClick={resumeArea}>
              {resume ? named('Fortsetzen · {name}', tr(resume)) : tr('Kalibrierung öffnen')}
              <ArrowRight />
            </button>
            <button disabled={busy} aria-haspopup="dialog" onClick={() => modal('Projekte')}>
              <FolderOpen />
              {tr('Projekte')}
            </button>
          </div>
        </div>
      </section>
      <section className="ws-examples" aria-labelledby="ws-examples">
        <h2 id="ws-examples">{tr('Synthetische Beispiele')}</h2>
        <div className="ws-paths">
          {paths.map(([to, title, description, Icon, tone]) => (
            <div className="ws-path" key={to}>
              <span className={'ws-symbol ws-' + tone}>
                <Icon />
              </span>
              <div>
                <a
                  href={linkTo(destinations[to])}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-describedby={'ws-' + tone}
                >
                  <strong>{tr(title)}</strong>
                </a>
                <p id={'ws-' + tone}>
                  {tr(description)}
                  <span className="sr-only"> {tr('Öffnet in einem neuen Tab')}</span>
                </p>
              </div>
              <ArrowUpRight />
            </div>
          ))}
        </div>
      </section>
      <div className="ws-panels">
        <Status openArea={openArea} />
        <Recent />
      </div>
      <a
        className="ws-learn"
        href={linkTo(destinations['Lernzentrum öffnen'])}
        target="_blank"
        rel="noopener noreferrer"
      >
        <CirclePlay />
        <span>
          <strong>{tr('Lernzentrum öffnen')}</strong>
          <small>{tr('6 Folgen · Englische Oberfläche · Untertitel in DE und EN')}</small>
          <span className="sr-only">{tr('Öffnet in einem neuen Tab')}</span>
        </span>
        <ArrowUpRight />
      </a>
      <DemoIndex />
    </div>
  )
}
