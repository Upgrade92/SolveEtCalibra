import init from 'sql.js'
import url from 'sql.js/dist/sql-wasm-browser.wasm?url'
import { merge, type MergeResult } from './core'
import { fromDB, fromJSON, toDB } from './database'
import type { Raw } from './formats'
import { demo, winterExample } from './reports'
import { connect } from './storage'
import { createSession } from './session'
import type { Request, Response } from './protocol'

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
async function initialize(exampleOnly: boolean) {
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
  const db = await connect(async () => toDB(SQL, await demo()))
  const p = await fromDB(SQL, db.initial)
  return createSession(
    p,
    {
      storage: db.storage,
      save: async (next) => {
        await db.save(toDB(SQL, next))
      },
      encode: (next) => toDB(SQL, next),
      load: async (file) =>
        file.name.toLowerCase().endsWith('.sqlite')
          ? fromDB(SQL, new Uint8Array(await file.arrayBuffer()))
          : fromJSON(await file.text()),
    },
    parallel,
  )
}
const scope = self as unknown as DedicatedWorkerGlobalScope
let engine: ReturnType<typeof initialize> | undefined
let queue = Promise.resolve()
self.onmessage = ({ data: { id, request } }: MessageEvent<{ id: number; request: Request }>) => {
  queue = queue.then(async () => {
    try {
      engine ??= initialize(request.op === 'open' && request.example === true)
      const result = await (await engine)(request)
      const transfer =
        typeof result === 'object' && result !== null && 'bytes' in result
          ? [result.bytes.buffer]
          : []
      scope.postMessage({ id, result } satisfies Response, transfer)
    } catch (e) {
      scope.postMessage({ id, error: e instanceof Error ? e.message : 'WORKER' } satisfies Response)
    }
  })
}
