import { createContext, useContext, type ReactNode, useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import type { Request, Result, Response, View } from './protocol'
import type { User, Command } from './core'
import type { Param } from './formats'
let seq = 0,
  worker: Worker | undefined
const pending = new Map<number, { ok: (x: Result) => void; fail: (e: Error) => void }>()
export function request<T extends Result>(request: Request): Promise<T> {
  if (!worker) {
    worker = new Worker(new URL('./engine.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }: MessageEvent<Response>) => {
      const job = pending.get(data.id)
      if (!job) return
      pending.delete(data.id)
      if (data.result) job.ok(data.result)
      else job.fail(Error(data.error ?? 'WORKER'))
    }
    worker.onerror = (e) => {
      for (const job of pending.values()) job.fail(Error(e.message || 'WORKER'))
      pending.clear()
    }
  }
  const id = ++seq
  return new Promise<T>((resolve, fail) => {
    pending.set(id, { ok: (x) => resolve(x as T), fail })
    worker!.postMessage({ id, request })
  })
}
export type Page =
  | 'Kalibrierdaten'
  | 'Varianten'
  | 'Komponenten'
  | 'Fahrzeug'
  | 'Prüfung'
  | 'Audit-Log'
  | 'Zugriffsrechte'
export type Modal = 'Import' | 'Export' | 'Datenschutz' | null
type Workspace = View & {
  user: User
  busy: boolean
  commit: (cmd: Command, note: string) => Promise<boolean>
  switchTo: (v: string) => void
  go: (page: Page) => void
  modal: (m: Modal) => void
  run: (req: Request) => Promise<boolean>
}
export const Context = createContext<Workspace | null>(null)
export const useWorkspace = () => useContext(Context)!
export const format = (x: number) =>
  x.toLocaleString('de-AT', { maximumSignificantDigits: 9, useGrouping: false })
export const stamp = (at: string) =>
  new Date(at).toLocaleString('de-AT', { dateStyle: 'short', timeStyle: 'short' })
export const address = (p: Param) => '0x' + p.addr.toString(16).padStart(8, '0').toUpperCase()
export const short = (hash: string) => hash.slice(0, 8)
export const messages: Record<string, string> = {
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
export function Dialog({ title, children }: { title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null),
    { modal } = useWorkspace()
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog ref={ref} onCancel={() => modal(null)} aria-label={title}>
      <div className="cardhead">
        <h2>{title}</h2>
        <button className="icon" aria-label="Schließen" onClick={() => modal(null)}>
          <X />
        </button>
      </div>
      <div className="pad stack">{children}</div>
    </dialog>
  )
}
