import init from 'sql.js'
import url from 'sql.js/dist/sql-wasm-browser.wasm?url'
import {
  apply,
  diff,
  empty,
  head,
  inputs,
  inspect,
  merge,
  schema,
  sha,
  tip,
  type MergeResult,
  type Project,
} from './core'
import { fromDB, fromJSON, toDB, toJSON, MAX_BYTES } from './database'
import {
  decode,
  encode,
  moduleNames,
  selectModule,
  parseA2L,
  readImage,
  serializeA2L,
  type Raw,
} from './formats'
import { check } from './image'
import { audit, demo } from './reports'
import { connect } from './storage'
import type { Request, Result, Response, View } from './protocol'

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
async function initialize() {
  const SQL = await init({ locateFile: () => url })
  const db = await connect()
  let p = db.initial ? await fromDB(SQL, db.initial) : await demo()
  if (!db.initial) await db.save(toDB(SQL, p))
  let current = Object.keys(p.variants)[0]!
  const view = (v: string): View => ({ p, v, storage: db.storage, analysis: inspect(p, v) })
  async function save(next: Project, v: string) {
    check(next.variants[v], 'UNKNOWN')
    const bytes = toDB(SQL, next)
    await db.save(bytes)
    p = next
    current = v
    return view(v)
  }
  async function load(file: File) {
    check(file.size <= MAX_BYTES, 'SIZE')
    const data = file.name.toLowerCase().endsWith('.sqlite')
      ? await fromDB(SQL, new Uint8Array(await file.arrayBuffer()))
      : await fromJSON(await file.text())
    check(Object.keys(data.variants).length, 'SCHEMA')
    return data
  }
  return async (r: Request): Promise<Result> => {
    if ('expected' in r) check(r.expected === tip(p), 'STALE')
    switch (r.op) {
      case 'open':
        return view(current)
      case 'select': {
        const data = view(r.v)
        current = r.v
        return data
      }
      case 'apply': {
        const next = await apply(p, r.cmd, r.user, r.note, new Date().toISOString())
        return save(next, r.cmd.kind === 'branch' ? r.cmd.id : 'v' in r.cmd ? r.cmd.v : current)
      }
      case 'merge':
        return parallel(inputs(p, r.v, r.other))
      case 'reset': {
        check(r.user === 'admin', 'FORBIDDEN')
        const at = new Date().toISOString()
        const next = await apply(empty(), { kind: 'rename', name: r.name }, r.user, r.note, at)
        return save(
          await apply(
            next,
            { kind: 'create', v: r.v, xcu: r.xcu, source: r.source },
            r.user,
            r.note,
            at,
          ),
          r.v,
        )
      }
      case 'restore': {
        const next = await load(r.file)
        return save(next, Object.keys(next.variants)[0]!)
      }
      case 'import': {
        const f = r.file,
          ext = f.name.split('.').at(-1)?.toLowerCase()
        check(f.size <= MAX_BYTES, 'SIZE')
        if (ext === 'json' || ext === 'sqlite') {
          const data = await load(f)
          return { snapshot: data.name, count: data.log.length }
        }
        const s = schema(p, head(p, r.v))
        check(f.size <= 16000000, 'SIZE')
        const text = new TextDecoder('utf-8', { fatal: true }).decode(await f.arrayBuffer())
        if (ext === 'a2l') {
          const names = moduleNames(text)
          if (names.length > 1 && !r.module) return { modules: names, count: 0 }
          const source = r.module ? selectModule(text, r.module) : text
          const next = parseA2L(source)
          return { source, count: Object.keys(next.params).length, changes: diff(s, next) }
        }
        check(ext && ['hex', 's19', 'mot', 's28', 's37', 'srec'].includes(ext), 'FORMAT')
        const patch = readImage(s, decode(text, ext === 'hex' ? 'hex' : 's19'))
        return { patch, count: Object.keys(patch).length }
      }
      case 'export': {
        const v = r.v,
          f = r.format,
          s = schema(p, head(p, v))
        let data: string | Uint8Array
        if (f === 'hex' || f === 's19') {
          const { raw, findings } = inspect(p, v)
          check(Object.keys(raw).length === Object.keys(s.params).length, 'INCOMPLETE')
          check(!Object.keys(findings).length, 'OUTLIER')
          data = encode(s, raw, f)
        } else if (f === 'a2l') data = serializeA2L(s)
        else if (f === 'sqlite') data = toDB(SQL, p)
        else if (f === 'json') data = toJSON(p)
        else data = audit(p, f)
        const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data
        return {
          name:
            'SolveEtCalibra-' +
            v +
            '-' +
            tip(p).slice(0, 8) +
            '.' +
            (f === 'audit' ? 'audit.json' : f),
          bytes,
          hash: await sha(bytes),
        }
      }
    }
  }
}
let engine: ReturnType<typeof initialize> | undefined
let queue = Promise.resolve()
self.onmessage = ({ data: { id, request } }: MessageEvent<{ id: number; request: Request }>) => {
  queue = queue.then(async () => {
    const response: Response = { id }
    try {
      engine ??= initialize()
      response.result = await (await engine)(request)
    } catch (e) {
      response.error = e instanceof Error ? e.message : 'WORKER'
    }
    self.postMessage(response)
  })
}
