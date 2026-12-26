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

const address = (id: string) => (id === primary.id ? './' : './#project=' + encodeURIComponent(id))

export function switchProject(id: string) {
  // A fresh worker and React tree prevent drafts or tickets crossing identical journal heads.
  history.replaceState(null, '', address(id))
  location.reload()
}

export function LocalLabel({ label, change }: { label: string; change: (value: string) => void }) {
  return (
    <label>
      Lokaler Projektname
      <input
        value={label}
        placeholder="z. B. Wintererprobung"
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
  const { project, modal } = useWorkspace()
  return (
    <>
      <div className="project-target">
        {created ? <Check /> : <FolderOpen />}
        <div>
          <small>{created ? 'Als eigenes Projekt gespeichert' : 'Projekt öffnen'}</small>
          <strong>{entry.label}</strong>
        </div>
      </div>
      <p>
        Aktiv bleibt <strong>{project?.label}</strong>. In einem neuen Tab bleiben auch deine
        offenen Eingaben hier erhalten. Beim Wechsel in diesem Tab gehen ungespeicherte Eingaben
        verloren.
      </p>
      <div className="project-actions">
        <a href={address(entry.id)} rel="noopener noreferrer" target="_blank">
          <ExternalLink />
          In neuem Tab öffnen
        </a>
        <button onClick={() => switchProject(entry.id)}>
          Hier wechseln <ArrowRight />
        </button>
      </div>
      <button onClick={() => modal(null)}>Im aktuellen Projekt bleiben</button>
    </>
  )
}

export function ProjectPanel({ error }: { error: string }) {
  const { project, name, storage, modal, tip, v, busy } = useWorkspace()
  const entries = useRead({ op: 'projects' })
  const [copy, setCopy] = useState(false),
    [label, setLabel] = useState('')
  const [selected, select] = useState<ProjectEntry>(),
    [saving, setSaving] = useState(false)
  const [warning, warn] = useState(''),
    [search, find] = useState('')
  const other = entries?.filter((row) => row.id !== project?.id)
  const rows = other?.filter((row) => row.label.toLowerCase().includes(search.trim().toLowerCase()))
  async function duplicate() {
    setSaving(true)
    warn('')
    try {
      select(await request({ op: 'createProject', source: 'copy', label, v, expected: tip }))
    } catch (e) {
      warn(describe(e))
    } finally {
      setSaving(false)
    }
  }
  return (
    <Dialog title="Lokale Projekte" locked={saving}>
      {selected ? (
        <Destination entry={selected} created={copy} />
      ) : (
        <>
          <div className="project-current">
            <div className="project-target">
              <FolderOpen />
              <div>
                <small>Aktiv in diesem Tab</small>
                <strong>{project?.label}</strong>
              </div>
            </div>
            <div className="project-meta">
              {name} · {storage} · Stand <code>{short(tip)}</code>
            </div>
            <small>
              Projekt-ID · <code>{project?.id}</code>
            </small>
          </div>
          {copy ? (
            <>
              <p>
                Die Kopie enthält den gespeicherten Stand mit allen Varianten und dem vollständigen
                Verlauf. Offene Eingaben bleiben hier. Der lokale Name gilt nur in diesem
                Browserprofil.
              </p>
              <LocalLabel label={label} change={setLabel} />
              <div className="project-actions">
                <button
                  onClick={() => {
                    warn('')
                    setCopy(false)
                  }}
                  disabled={saving}
                >
                  Zurück
                </button>
                <button
                  className="primary"
                  onClick={duplicate}
                  disabled={busy || saving || !label.trim()}
                >
                  <Copy />
                  Kopie speichern
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="project-actions">
                <button className="primary" onClick={() => setCopy(true)}>
                  <Copy />
                  Kopie anlegen
                </button>
                <button onClick={() => modal('Export')}>
                  <Download />
                  Sicherung erstellen
                </button>
              </div>
              <div className="project-list">
                <h3>Weitere Projekte {other && '· ' + other.length}</h3>
                {other && other.length > 5 && (
                  <input
                    type="search"
                    aria-label="Projekte suchen"
                    placeholder="Projekt suchen …"
                    value={search}
                    onChange={(e) => find(e.target.value)}
                  />
                )}
                {!rows && !error && <p>Projektliste wird geladen …</p>}
                {rows?.length === 0 && (
                  <p>
                    {other?.length
                      ? 'Kein Treffer.'
                      : 'Noch kein weiteres Projekt in diesem Browserprofil.'}
                  </p>
                )}
                {rows?.map((row) => (
                  <button
                    key={row.id}
                    aria-label={row.label + ' öffnen'}
                    onClick={() => select(row)}
                  >
                    <Folder />
                    <strong>{row.label}</strong>
                    <code>{short(row.id)}</code>
                    <ArrowRight />
                  </button>
                ))}
              </div>
              <button onClick={() => modal('Projektimport')}>
                <Upload />
                Projekt importieren
              </button>
              <small>
                JSON- und SQLite-Sicherungen enthalten das gesamte Projekt. Für ein neues Projekt
                aus A2L wähle die Rolle Administrator. Lege Sicherungen außerhalb des Browsers ab.
              </small>
            </>
          )}
          {(warning || error) && (
            <div role="alert" className="notice">
              {warning || error}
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
    <section className="project-recovery stack" aria-label="Wiederherstellung">
      {!active ? (
        <>
          {entries
            .filter((row) => row.id !== projectId)
            .map((row) => (
              <button key={row.id} onClick={() => switchProject(row.id)}>
                {row.label} öffnen
              </button>
            ))}
          <button
            onClick={() => {
              setLabel('')
              setActive('backup')
            }}
          >
            Aus Sicherung wiederherstellen
          </button>
          <button
            onClick={() => {
              setLabel('Orion GT')
              setActive('example')
            }}
          >
            Separates Beispiel anlegen
          </button>
          <a href="./?demo=winter">Winterversuch ohne Projektspeicher öffnen</a>
        </>
      ) : (
        <>
          {active === 'example' ? (
            <p>
              Das synthetische Beispiel Orion GT erhält eine eigene lokale Projekt-ID. Das bisherige
              Projekt bleibt unverändert. Dieses Beispiel stellt keine verlorenen Daten wieder her.
            </p>
          ) : (
            <p>
              Wähle die gesicherte Datei. Nach erfolgreicher Prüfung öffnet sich ein eigenes
              Projekt. Vorhandene Daten bleiben erhalten.
            </p>
          )}
          <fieldset disabled={busy} className="stack">
            {active === 'backup' && (
              <label>
                Sicherung als JSON oder SQLite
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
            <button
              className="primary"
              disabled={(active === 'backup' && !file) || !label.trim()}
              onClick={recover}
            >
              {active === 'example'
                ? 'Beispiel speichern und öffnen'
                : 'Prüfen und als neues Projekt öffnen'}
            </button>
            <button
              onClick={() => {
                setActive(undefined)
                setFile(undefined)
                report('')
              }}
            >
              Zurück
            </button>
          </fieldset>
          {busy && <p role="status">Projekt wird vorbereitet …</p>}
          {error && <p role="alert">{error}</p>}
        </>
      )}
    </section>
  )
}
