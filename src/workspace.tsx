import { WorkspaceActive } from './navigation'
import { useI18n, LanguageSwitch } from './i18n'
import {
  createContext,
  useContext,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { sampleLabels } from './i18n/samples'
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
export function createEngine() {
  let seq = 0,
    worker: Worker | undefined
  const pending = new Map<number, { ok: (x: Result) => void; fail: (e: Error) => void }>()
  function request<R extends WorkerRequest>(request: R): Promise<Replies[R['op']]> {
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

  return {
    request,
    dispose() {
      worker?.terminate()
      worker = undefined
      for (const job of pending.values()) job.fail(Error('WORKER'))
      pending.clear()
    },
  }
}
export const { request } = createEngine()
export type Page = import('./workspace-home').WorkPage
export type Modal =
  'Suche' | 'Projekte' | 'Projektimport' | 'Import' | 'Export' | 'Datenschutz' | null
export type TaskLink = { id: string; group: string; v: string }
type Workspace = View & {
  request: typeof request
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
export function useSampleLabels(trial = false) {
  const { language } = useI18n()
  const { software } = useWorkspace()
  return sampleLabels(language === 'en' && (trial || software.example))
}
// A late reply must never supply a row, edit preview or permission from another view.
export function useQuery<R extends Read>(query: R | undefined) {
  const { tip: expected, v, report, request } = useWorkspace()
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
  }, [key, v, expected, report, request])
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
  | { op: 'audit'; search: string; exact?: boolean }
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
export const short = (hash: string) => hash.slice(0, 8)
// Keep the code in state so an existing alert can change language.
export function describe(e: unknown) {
  return (e instanceof Error ? e.message : String(e)).slice(0, 200)
}
export function Note({ value, change }: { value: string; change: (n: string) => void }) {
  const { tr } = useI18n()

  return (
    <label>
      {tr('Kommentar')}
      <textarea
        rows={2}
        placeholder={tr('Änderung begründen …')}
        maxLength={2000}
        value={value}
        onChange={(e) => change(e.target.value)}
      />
    </label>
  )
}
// Set the initial target before showModal, so the language switch never receives
// transient focus. Close while the element is still mounted for native focus return.
export function useDialog<T extends HTMLElement>() {
  const active = useContext(WorkspaceActive)
  const dialog = useRef<HTMLDialogElement>(null)
  const initial = useRef<T>(null)
  const origin = useRef<HTMLElement | null>(null)
  useLayoutEffect(() => {
    if (!active) return
    const el = dialog.current!
    origin.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    if (initial.current) initial.current.autofocus = true
    el.showModal()
    return () => el.close()
  }, [active])
  return { dialog, initial, origin }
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
  const { tr } = useI18n()

  const { modal } = useWorkspace()
  const { dialog, initial } = useDialog<HTMLButtonElement>()
  return (
    <dialog
      ref={dialog}
      onCancel={(e) => (locked ? e.preventDefault() : modal(null))}
      aria-label={title}
    >
      <div className="cardhead">
        <h2>{title}</h2>
        <LanguageSwitch />
        <button
          className="icon"
          ref={initial}
          aria-label={tr('Schließen')}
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
