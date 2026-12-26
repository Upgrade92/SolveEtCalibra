import init, { type SqlJsStatic } from 'sql.js'
import url from 'sql.js/dist/sql-wasm-browser.wasm?url'
import { merge, type MergeResult } from './core'
import { check } from './image'
import { fromDB, fromJSON, toDB, MAX_BYTES } from './database'
import type { Raw } from './formats'
import { demo, winterExample } from './reports'
import { connect, recoveryProjects, restoreSeparate } from './storage'
import { createSession } from './session'
import type { WorkerRequest, Response } from './protocol'

async function parallel(parts: [Raw, Raw, Raw]) {
  const keys = [...new Set(parts.flatMap((x) => Object.keys(x)))].sort()
  const count = Math.min(4, navigator.hardwareConcurrency || 2, Math.ceil(keys.length / 500))
  if (count < 2) return merge(...parts)
  const jobs = Array.from(
    { length: count },
    (_, i) =>
      new Promise<MergeResult>((ok, fail) => {
        const slice = keys.slice(
          Math.floor((keys.length * i) / count),
          Math.floor((keys.length * (i + 1)) / count),
        )
        const worker = new Worker(new URL('./merge.worker.ts', import.meta.url), { type: 'module' })
        worker.onmessage = (e) => {
          worker.terminate()
          ok(e.data)
        }
        worker.onerror = () => {
          worker.terminate()
          fail(Error('WORKER'))
        }
        worker.postMessage(
          parts.map((dict) =>
            Object.fromEntries(slice.filter((k) => dict[k] !== undefined).map((k) => [k, dict[k]])),
          ),
        )
      }),
  )
  const out: MergeResult = { patch: {}, conflicts: {} }
  for (const result of await Promise.all(jobs)) {
    Object.assign(out.patch, result.patch)
    Object.assign(out.conflicts, result.conflicts)
  }
  return out
}
async function snapshot(SQL: SqlJsStatic, file: File) {
  check(file.size <= MAX_BYTES, 'SIZE')
  check(/\.(sqlite|json)$/i.test(file.name), 'FORMAT')
  const project = file.name.toLowerCase().endsWith('.sqlite')
    ? await fromDB(SQL, new Uint8Array(await file.arrayBuffer()))
    : await fromJSON(await file.text())
  check(Object.keys(project.variants).length, 'SCHEMA')
  return project
}

async function initialize(exampleOnly: boolean, projectId?: string) {
  // A shared demo URL must never open the user's workspace or create a project store.
  if (exampleOnly) {
    const deny = (): never => {
      throw Error('FORBIDDEN')
    }
    return createSession(await winterExample(), {
      exampleOnly: true,
      storage: 'Arbeitsspeicher',
      save: deny,
      load: deny,
      encode: deny,
    })
  }
  const SQL = await init({ locateFile: () => url })
  const db = await connect(async () => toDB(SQL, await demo()), projectId)
  const p = await fromDB(SQL, db.initial)
  return createSession(
    p,
    {
      storage: db.storage,
      projects: {
        entry: db.entry,
        list: db.list,
        create: (label, next) => db.create(label, toDB(SQL, next)),
      },
      save: async (next) => {
        await db.save(toDB(SQL, next))
      },
      encode: (next) => toDB(SQL, next),
      load: (file) => snapshot(SQL, file),
    },
    parallel,
  )
}
const scope = self as unknown as DedicatedWorkerGlobalScope
let engine: ReturnType<typeof initialize> | undefined
let recoveryAvailable = false
let queue = Promise.resolve()
self.onmessage = ({
  data: { id, request },
}: MessageEvent<{ id: number; request: WorkerRequest }>) => {
  queue = queue.then(async () => {
    const opening = !engine && request.op === 'open' && !request.example
    try {
      if (request.op === 'recoverProject' || request.op === 'recoverExample') {
        check(recoveryAvailable, 'FORBIDDEN')
        const SQL = await init({ locateFile: () => url })
        const project =
          request.op === 'recoverExample' ? await demo() : await snapshot(SQL, request.file)
        const data = toDB(SQL, project)
        const result = await restoreSeparate(request.label, data)
        recoveryAvailable = false
        scope.postMessage({ id, result } satisfies Response)
        return
      }
      if (!engine) {
        if (request.op !== 'open') throw Error('STALE')
        engine = initialize(request.example === true, request.projectId)
      }
      const result = await (await engine)(request)
      const transfer =
        typeof result === 'object' && result !== null && 'bytes' in result
          ? [result.bytes.buffer]
          : []
      scope.postMessage({ id, result } satisfies Response, transfer)
    } catch (e) {
      const error =
        e instanceof DOMException && e.name === 'QuotaExceededError'
          ? 'QUOTA'
          : e instanceof Error
            ? e.message
            : 'WORKER'
      const alternatives = opening ? await recoveryProjects().catch(() => undefined) : undefined
      if (alternatives) recoveryAvailable = true
      scope.postMessage({ id, error, alternatives } satisfies Response)
    }
  })
}
