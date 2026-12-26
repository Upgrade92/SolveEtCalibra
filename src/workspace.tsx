import { createContext, useContext, type ReactNode, useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import type {
  Request,
  WorkerRequest,
  Result,
  Response,
  View,
  StateRequest,
  Replies,
  Read,
  PageData,
} from './protocol'
import type { User, Command } from './core'
import type { ProjectEntry } from './projects'
export class ProjectOpenError extends Error {
  constructor(
    message: string,
    readonly alternatives: ProjectEntry[],
  ) {
    super(message)
  }
}
let seq = 0,
  worker: Worker | undefined
const pending = new Map<number, { ok: (x: Result) => void; fail: (e: Error) => void }>()
export function request<R extends WorkerRequest>(request: R): Promise<Replies[R['op']]> {
  if (!worker) {
    worker = new Worker(new URL('./engine.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }: MessageEvent<Response>) => {
      const job = pending.get(data.id)
      if (!job) return
      pending.delete(data.id)
      if ('result' in data) job.ok(data.result)
      else if (data.alternatives) job.fail(new ProjectOpenError(data.error, data.alternatives))
      else job.fail(Error(data.error ?? 'WORKER'))
    }
    worker.onerror = (e) => {
      for (const job of pending.values()) job.fail(Error(e.message || 'WORKER'))
      pending.clear()
    }
  }
  const id = ++seq
  return new Promise<Replies[R['op']]>((resolve, fail) => {
    pending.set(id, { ok: (x) => resolve(x as Replies[R['op']]), fail })
    try {
      worker!.postMessage({ id, request })
    } catch (e) {
      pending.delete(id)
      fail(e)
    }
  })
}
export type Page =
  | 'Projektübersicht'
  | 'Kalibrierdaten'
  | 'Vergleich'
  | 'Varianten'
  | 'Komponenten'
  | 'Vorlagen'
  | 'Fahrzeug'
  | 'Aufgaben'
  | 'Prüfung'
  | 'Audit-Log'
  | 'Zugriffsrechte'
export type Modal = 'Projekte' | 'Projektimport' | 'Import' | 'Export' | 'Datenschutz' | null
export type TaskLink = { id: string; group: string; v: string }
type Workspace = View & {
  user: User
  busy: boolean
  commit: (cmd: Command, note: string) => Promise<boolean>
  switchTo: (v: string) => void
  taskLink?: TaskLink
  go: (page: Page, task?: TaskLink) => void
  modal: (m: Modal) => void
  report: (error: string) => void
  run: (req: StateRequest) => Promise<boolean>
}
export const Context = createContext<Workspace | null>(null)
export const useWorkspace = () => useContext(Context)!
// A late reply must never supply a row, edit preview or permission from another view.
export function useQuery<R extends Read>(query: R | undefined) {
  const { tip: expected, v, report } = useWorkspace()
  const key = query && JSON.stringify({ ...query, v, expected })
  const [reply, setReply] = useState<{
    key: string
    v: string
    expected: string
    value: Replies[R['op']]
  }>()
  useEffect(() => {
    if (!key) {
      setReply(undefined)
      return
    }
    let active = true
    const message: Request & { op: R['op'] } = JSON.parse(key)
    request<typeof message>(message).then(
      (value) => {
        if (active) setReply({ key, v, expected, value })
      },
      (e) => {
        if (active) report(describe(e))
      },
    )
    return () => {
      active = false
    }
  }, [key, v, expected, report])
  return {
    value: key && key === reply?.key ? reply.value : undefined,
    previous: reply?.v === v && reply.expected === expected ? reply.value : undefined,
  }
}
export function useRead<R extends Read>(query: R | undefined) {
  return useQuery(query).value
}

type PageQuery =
  | { op: 'revisions'; variant: string }
  | { op: 'review' | 'warnings' }
  | { op: 'history'; key: string }
  | { op: 'audit'; search: string }
  | { op: 'changes'; ticket: number }
  | { op: 'keys'; source: 'assigned' | 'all'; search: string }
export function usePages<Q extends PageQuery>(query: Q, caption: string) {
  type Item = Replies[Q['op']]['items'][number]
  const { v, tip } = useWorkspace()
  const key = JSON.stringify({ v, tip, ...query })
  const [previous, setPrevious] = useState<{ key: string; items: Item[] }>()
  const before = previous?.key === key ? previous.items : []
  const result = useRead({ ...query, offset: before.length }) as PageData<Item> | undefined
  const items = result ? before.concat(result.items) : before
  const more = result && items.length < result.total && (
    <button onClick={() => setPrevious({ key, items })}>{caption}</button>
  )
  return { items, total: result?.total, more, loading: !result }
}
export const format = (x: number) =>
  x.toLocaleString('de-AT', { maximumSignificantDigits: 9, useGrouping: false })
export const stamp = (at: string) =>
  new Date(at).toLocaleString('de-AT', { dateStyle: 'short', timeStyle: 'short' })
export const short = (hash: string) => hash.slice(0, 8)
export const messages: Record<string, string> = {
  PROJECT_MISSING: 'Dieses lokale Projekt ist in diesem Browserprofil nicht verfügbar.',
  PROJECT_LABEL: 'Gib einen lokalen Namen mit 1 bis 80 Zeichen ohne Steuerzeichen ein.',
  PROJECT_DIRECTORY: 'Das lokale Projektverzeichnis ist beschädigt. Bitte die Daten sichern.',
  QUOTA: 'Zu wenig lokaler Speicher. Sichere das Projekt und schaffe freien Speicherplatz.',
  ABORT: 'Speichervorgang abgebrochen. Der bisherige Stand bleibt erhalten.',
  CONFIRM: 'Bitte das Ersetzen des Projekts bestätigen.',
  FORBIDDEN: 'Für diese Aktion fehlt die Berechtigung.',
  COMMENT: 'Bitte eine Begründung angeben.',
  CHECKSUM: 'Die Prüfsumme ist falsch.',
  HASH: 'Der Snapshot oder seine Hash-Kette wurde verändert.',
  STALE: 'Der Stand hat sich geändert. Seite neu laden.',
  UNKNOWN: 'Objekt oder Parameter unbekannt.',
  DUPLICATE: 'Dieser Name ist bereits vergeben.',
  ADDRESS: 'Unvollständige, überlappende oder fremde Adresse.',
  SCHEMA: 'Das A2L-Schema fehlt oder wird nicht unterstützt.',
  TYPE: 'Wert und Datentyp sind nicht kompatibel.',
  FORMAT: 'Dateiformat oder Aufbau ungültig.',
  VALIDATION:
    'Eingabe ungültig. IDs beginnen mit Buchstabe oder Unterstrich und enthalten keine Leerzeichen.',
  NO_CHANGE: 'Keine Änderung gegenüber dem aktuellen Stand.',
  XCU: 'Beide Varianten müssen zur selben xCU gehören.',
  LIMIT: 'Ein Vorlagenwert liegt außerhalb der A2L-Grenzen des Ziels.',
  TASK_GROUP: 'Die Funktionsgruppe ist in diesem Stand nicht vorhanden.',
  TASK_OWNER: 'Zum Bearbeiten sind Rechte für die ganze Funktionsgruppe erforderlich.',
  TASK_STALE: 'Der eingereichte Stand wurde geändert. Aufgabe zur Bearbeitung zurückgeben.',
  TEMPLATE_SCOPE: 'Diese Vorlage erfordert denselben A2L-Quelltext.',
  REVISION: 'Der Stand gehört nicht zur ausgewählten Variante.',
  BASE: 'Gemeinsame Basis oder identisches Schema fehlt.',
  CONFLICT: 'Bitte alle Konflikte auflösen.',
  REVIEW_REQUIRED: 'Diese Revision benötigt eine Freigabe der Prüfstelle.',
  OUTLIER: 'Offene Prüfbefunde verhindern die Freigabe.',
  INCOMPLETE: 'Bitte alle fehlenden Werte ergänzen.',
  VEHICLE: 'Mindestens zwei freigegebene Varianten verschiedener xCUs wählen.',
  SIZE: 'Die Datei überschreitet die Verarbeitungsgrenze.',
  RELEASED: 'Dieser Stand ist bereits freigegeben.',
}
export function describe(e: unknown) {
  const s = e instanceof Error ? e.message : String(e)
  return (
    (messages[s.split(':')[0]!] ?? 'Verarbeitung fehlgeschlagen.') + ' (' + s.slice(0, 200) + ')'
  )
}
export function Note({ value, change }: { value: string; change: (n: string) => void }) {
  return (
    <label>
      Kommentar
      <textarea
        rows={2}
        placeholder="Änderung begründen …"
        maxLength={2000}
        value={value}
        onChange={(e) => change(e.target.value)}
      />
    </label>
  )
}
export function Dialog({
  title,
  children,
  locked = false,
}: {
  title: string
  children: ReactNode
  locked?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null),
    { modal } = useWorkspace()
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={(e) => (locked ? e.preventDefault() : modal(null))}
      aria-label={title}
    >
      <div className="cardhead">
        <h2>{title}</h2>
        <button
          className="icon"
          aria-label="Schließen"
          disabled={locked}
          onClick={() => modal(null)}
        >
          <X />
        </button>
      </div>
      <div className="pad stack" inert={locked}>
        {children}
      </div>
    </dialog>
  )
}

export function save(name: string, bytes: Uint8Array<ArrayBuffer>) {
  const a = document.createElement('a'),
    url = URL.createObjectURL(new Blob([bytes], { type: 'application/octet-stream' }))
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
