import { ActionButton } from './ActionButton'
import { useI18n } from './i18n'
import { useState } from 'react'
import {
  ArrowRight,
  Check,
  Copy,
  Download,
  ExternalLink,
  Folder,
  FolderOpen,
  Upload,
} from 'lucide-react'
import { describe, Dialog, request, short, useRead, useWorkspace } from './workspace'
import { primary, type ProjectEntry } from './projects'
import './projects.css'

export const projectAddress = (id: string) =>
  id === primary.id ? './?view=editor' : './#project=' + encodeURIComponent(id)

export function switchProject(id: string) {
  // A fresh worker and React tree prevent drafts or tickets crossing identical journal heads.
  history.replaceState(null, '', projectAddress(id))
  location.reload()
}

export function LocalLabel({ label, change }: { label: string; change: (value: string) => void }) {
  const { tr } = useI18n()

  return (
    <label>
      {tr('Lokaler Projektname')}
      <input
        value={label}
        placeholder={tr('z. B. Wintererprobung')}
        maxLength={80}
        onChange={(event) => change(event.target.value)}
      />
    </label>
  )
}

export function Destination({
  entry,
  created = false,
}: {
  entry: ProjectEntry
  created?: boolean
}) {
  const { tr, linkTo, projectName } = useI18n()

  const { project, modal } = useWorkspace()
  return (
    <>
      <div className="project-target">
        {created ? <Check /> : <FolderOpen />}
        <div>
          <small>{created ? tr('Als eigenes Projekt gespeichert') : tr('Projekt öffnen')}</small>
          <strong>{projectName(entry)}</strong>
        </div>
      </div>
      <p>
        {tr('Aktiv bleibt')} <strong>{projectName(project)}</strong>
        {tr(
          '. In einem neuen Tab bleiben auch deine offenen Eingaben hier erhalten. Beim Wechsel in diesem Tab gehen ungespeicherte Eingaben verloren.',
        )}
      </p>
      <div className="project-actions">
        <a href={linkTo(projectAddress(entry.id))} rel="noopener noreferrer" target="_blank">
          <ExternalLink />
          {tr('In neuem Tab öffnen')}
        </a>
        <button onClick={() => switchProject(entry.id)}>
          {tr('Hier wechseln')} <ArrowRight />
        </button>
      </div>
      <button onClick={() => modal(null)}>{tr('Im aktuellen Projekt bleiben')}</button>
    </>
  )
}

export function ProjectPanel({ error }: { error: string }) {
  const { tr, errorText, named, projectName } = useI18n()

  const { project, name, storage, modal, tip, v, busy } = useWorkspace()
  const entries = useRead({ op: 'projects' })
  const [copy, setCopy] = useState<'copy' | 'sample'>(),
    [label, setLabel] = useState('')
  const [selected, select] = useState<ProjectEntry>(),
    [saving, setSaving] = useState(false)
  const [warning, warn] = useState(''),
    [search, find] = useState('')
  const other = entries?.filter((row) => row.id !== project?.id)
  const rows = other?.filter((row) => row.label.toLowerCase().includes(search.trim().toLowerCase()))
  async function duplicate() {
    if (!copy) return
    setSaving(true)
    warn('')
    try {
      select(await request({ op: 'createProject', source: copy, label, v, expected: tip }))
    } catch (e) {
      warn(describe(e))
    } finally {
      setSaving(false)
    }
  }
  return (
    <Dialog title={tr('Lokale Projekte')} locked={saving}>
      {selected ? (
        <Destination entry={selected} created={!!copy} />
      ) : (
        <>
          <div className="project-current">
            <div className="project-target">
              <FolderOpen />
              <div>
                <small>{tr('Aktiv in diesem Tab')}</small>
                <strong>{projectName(project)}</strong>
              </div>
            </div>
            <div className="project-meta">
              {name} · {storage} {tr('· Stand')} <code>{short(tip)}</code>
            </div>
            <small>
              {tr('Projekt-ID ·')} <code>{project?.id}</code>
            </small>
          </div>
          {copy ? (
            <>
              <p>
                {copy === 'sample'
                  ? tr(
                      'Neues Orion-GT-Beispiel mit Kennlinie, Kennfeld und vier Aufgaben. Das aktive Projekt bleibt unverändert.',
                    )
                  : tr(
                      'Die Kopie enthält den gespeicherten Stand mit allen Varianten und dem vollständigen Verlauf. Offene Eingaben bleiben hier. Der lokale Name gilt nur in diesem Browserprofil.',
                    )}
              </p>
              <LocalLabel label={label} change={setLabel} />
              <div className="project-actions">
                <button
                  onClick={() => {
                    warn('')
                    setCopy(undefined)
                    setLabel('')
                  }}
                  disabled={saving}
                >
                  {tr('Zurück')}
                </button>
                <ActionButton
                  why={busy || saving ? 'busy' : 'name'}
                  className="primary"
                  onClick={duplicate}
                  disabled={busy || saving || !label.trim()}
                >
                  <Copy />
                  {copy === 'sample' ? tr('Beispiel speichern') : tr('Kopie speichern')}
                </ActionButton>
              </div>
            </>
          ) : (
            <>
              <div className="project-actions">
                <button className="primary" onClick={() => setCopy('copy')}>
                  <Copy />
                  {tr('Kopie anlegen')}
                </button>
                <button
                  onClick={() => {
                    setCopy('sample')
                    setLabel('Orion GT · Demo')
                  }}
                >
                  <Folder />
                  {tr('Orion GT als Beispiel anlegen')}
                </button>
                <button onClick={() => modal('Export')}>
                  <Download />
                  {tr('Sicherung erstellen')}
                </button>
              </div>
              <div className="project-list">
                <h3>
                  {tr('Weitere Projekte')} {other && '· ' + other.length}
                </h3>
                {other && other.length > 5 && (
                  <input
                    type="search"
                    aria-label={tr('Projekte suchen')}
                    placeholder={tr('Projekt suchen …')}
                    value={search}
                    onChange={(e) => find(e.target.value)}
                  />
                )}
                {!rows && !error && <p>{tr('Projektliste wird geladen …')}</p>}
                {rows?.length === 0 && (
                  <p>
                    {other?.length
                      ? tr('Kein Treffer.')
                      : tr('Noch kein weiteres Projekt in diesem Browserprofil.')}
                  </p>
                )}
                {rows?.map((row) => (
                  <button
                    key={row.id}
                    aria-label={named('{name} öffnen', projectName(row))}
                    onClick={() => select(row)}
                  >
                    <Folder />
                    <strong>{projectName(row)}</strong>
                    <code>{short(row.id)}</code>
                    <ArrowRight />
                  </button>
                ))}
              </div>
              <button onClick={() => modal('Projektimport')}>
                <Upload />
                {tr('Projekt importieren')}
              </button>
              <small>
                {tr(
                  'JSON- und SQLite-Sicherungen enthalten das gesamte Projekt. Für ein neues Projekt aus A2L wähle die Rolle Administrator. Lege Sicherungen außerhalb des Browsers ab.',
                )}
              </small>
            </>
          )}
          {(warning || error) && (
            <div role="alert" className="notice">
              {errorText(warning || error)}
            </div>
          )}
        </>
      )}
    </Dialog>
  )
}

export function ProjectRecovery({
  entries,
  projectId,
}: {
  entries: ProjectEntry[]
  projectId: string
}) {
  const { tr, errorText, linkTo, named, projectName } = useI18n()

  const [active, setActive] = useState<'example' | 'backup'>(),
    [busy, setBusy] = useState(false)
  const [file, setFile] = useState<File>(),
    [label, setLabel] = useState(''),
    [error, report] = useState('')
  async function recover() {
    if (!label.trim() || (active !== 'example' && !file)) return
    setBusy(true)
    report('')
    try {
      const entry =
        active === 'example'
          ? await request({ op: 'recoverExample', label })
          : await request({ op: 'recoverProject', file: file!, label })
      switchProject(entry.id)
    } catch (e) {
      report(describe(e))
      setBusy(false)
    }
  }
  return (
    <section className="project-recovery stack" aria-label={tr('Wiederherstellung')}>
      {!active ? (
        <>
          {entries
            .filter((row) => row.id !== projectId)
            .map((row) => (
              <button key={row.id} onClick={() => switchProject(row.id)}>
                {named('{name} öffnen', projectName(row))}
              </button>
            ))}
          <button
            onClick={() => {
              setLabel('')
              setActive('backup')
            }}
          >
            {tr('Aus Sicherung wiederherstellen')}
          </button>
          <button
            onClick={() => {
              setLabel('Orion GT')
              setActive('example')
            }}
          >
            {tr('Separates Beispiel anlegen')}
          </button>
          <a href={linkTo('./?demo=winter')}>{tr('Winterversuch ohne Projektspeicher öffnen')}</a>
        </>
      ) : (
        <>
          {active === 'example' ? (
            <p>
              {tr(
                'Das synthetische Beispiel Orion GT erhält eine eigene lokale Projekt-ID. Das bisherige Projekt bleibt unverändert. Dieses Beispiel stellt keine verlorenen Daten wieder her.',
              )}
            </p>
          ) : (
            <p>
              {tr(
                'Wähle die gesicherte Datei. Nach erfolgreicher Prüfung öffnet sich ein eigenes Projekt. Vorhandene Daten bleiben erhalten.',
              )}
            </p>
          )}
          <fieldset disabled={busy} className="stack">
            {active === 'backup' && (
              <label>
                {tr('Sicherung als JSON oder SQLite')}
                <input
                  type="file"
                  accept=".json,.sqlite"
                  onChange={(e) => {
                    setFile(e.target.files?.[0])
                    report('')
                  }}
                />
              </label>
            )}
            <LocalLabel label={label} change={setLabel} />
            <ActionButton
              why={active === 'backup' && !file ? 'file' : 'name'}
              className="primary"
              disabled={(active === 'backup' && !file) || !label.trim()}
              onClick={recover}
            >
              {active === 'example'
                ? tr('Beispiel speichern und öffnen')
                : tr('Prüfen und als neues Projekt öffnen')}
            </ActionButton>
            <button
              onClick={() => {
                setActive(undefined)
                setFile(undefined)
                report('')
              }}
            >
              {tr('Zurück')}
            </button>
          </fieldset>
          {busy && <p role="status">{tr('Projekt wird vorbereitet …')}</p>}
          {error && <p role="alert">{errorText(error)}</p>}
        </>
      )}
    </section>
  )
}
