import { getTemplate, sha, tip, type Event, type Project } from './core'
import { MAX_BYTES } from './database'
import { check } from './image'
import { page } from './projection'
import { templateSize, type Transfer } from './protocol'
import { templateInfo, type TemplateRef } from './templates'

type Origins = Map<string, string>
type Link = { application: string; keys: string[] }
type RecordRow = Pick<Event, 'hash' | 'at' | 'user'> & {
  v: string
  rev: string
  vehicle?: string
  count: number
  sample: string[]
  first: string
  applications: number
  origins?: Link[]
}
export type UsageFilter = 'applications' | 'variants' | 'vehicles'
export type UsageQuery = TemplateRef & { filter: UsageFilter; offset: number }

// Follow the last actual writer of each selected key. Equal numeric values alone are
// never proof of origin. A vehicle is observed at its journal position, not at today's head.
function collect(p: Project, ref: TemplateRef, full: boolean) {
  const t = getTemplate(p, ref.id, ref.version)
  const rows: Record<UsageFilter, RecordRow[]> = { applications: [], variants: [], vehicles: [] }
  const active = new Map<string, Origins>()
  const shared = new WeakSet<Origins>()
  const events = new Map(p.log.map((e) => [e.hash, e]))
  const encoder = new TextEncoder()
  let size = 0
  function record(
    kind: UsageFilter,
    v: string,
    rev: string,
    e: Event,
    origins: Origins,
    vehicle?: string,
  ) {
    const links = new Map<string, string[]>(),
      sample: string[] = []
    for (const [key, application] of origins) {
      if (sample.length < 3) sample.push(key)
      let keys = links.get(application)
      if (!keys) {
        keys = []
        links.set(application, keys)
      }
      if (full) keys.push(key)
    }
    const row: RecordRow = {
      v,
      rev,
      at: e.at,
      user: e.user,
      hash: e.hash,
      vehicle,
      count: origins.size,
      sample,
      first: links.keys().next().value!,
      applications: links.size,
    }
    if (full) {
      row.origins = Array.from(links, ([application, keys]) => ({ application, keys }))
      size += encoder.encode(JSON.stringify(row)).length
      check(size <= MAX_BYTES, 'SIZE')
    }
    rows[kind].push(row)
  }
  for (const e of p.log) {
    const c = e.cmd
    if (c.kind === 'branch') {
      const parent = active.get(c.v)
      if (parent) {
        active.set(c.id, parent)
        shared.add(parent)
      }
      continue
    }
    if (c.kind === 'vehicle') {
      for (const v of c.variants) {
        const origins = active.get(v)
        if (!origins?.size) continue
        const rev = p.vehicles[c.id]![p.variants[v]!.xcu]!
        record('vehicles', v, rev, e, origins, c.id)
      }
      continue
    }
    const r = p.revs[e.hash]
    if (!r) continue
    const applied = c.kind === 'applyTemplate' && c.template === t.hash
    const other = c.kind === 'merge' ? active.get(c.other) : undefined
    let origins = active.get(r.v)
    if (!applied && !origins && !other) continue
    const changed = Object.keys(r.patch)
    if (!changed.length && !e.changes) continue
    // Branches share the map until the first edit.
    if (!origins || shared.has(origins)) origins = new Map(origins)
    if (e.changes) {
      for (const k of e.changes.REMOVED) origins.delete(k)
      for (const k of e.changes.TYPE_CHANGED) origins.delete(k)
    }
    for (const key of changed) {
      const writer = applied ? e.hash : other?.get(key)
      if (writer) origins.set(key, writer)
      else origins.delete(key)
    }
    if (applied) record('applications', r.v, r.hash, e, new Map(changed.map((k) => [k, e.hash])))
    if (origins.size) active.set(r.v, origins)
    else active.delete(r.v)
  }
  for (const [v, origins] of active) {
    const rev = p.variants[v]!.head
    record('variants', v, rev, events.get(rev)!, origins)
  }
  rows.applications.reverse()
  rows.vehicles.reverse()
  return rows
}
export function templateUsage(p: Project, ref: TemplateRef) {
  const rows = collect(p, ref, false)
  const counts = {
    applications: rows.applications.length,
    variants: rows.variants.length,
    vehicles: rows.vehicles.length,
  }
  return ({ filter, offset }: UsageQuery) => {
    check(Object.hasOwn(rows, filter), 'VALIDATION')
    return { ...page(rows[filter], offset, templateSize), counts }
  }
}
export type UsagePage = ReturnType<ReturnType<typeof templateUsage>>
export async function templateReport(p: Project, ref: TemplateRef): Promise<Transfer> {
  const t = getTemplate(p, ref.id, ref.version)
  const data = {
    version: 1,
    project: p.name,
    head: tip(p),
    template: templateInfo(p, t),
    keys: t.keys,
    ...collect(p, ref, true),
  }
  const bytes = new TextEncoder().encode(JSON.stringify(data))
  check(bytes.length <= MAX_BYTES, 'SIZE')
  return {
    name: 'Vorlage-' + t.id + '-v' + t.version + '-' + tip(p).slice(0, 8) + '.json',
    bytes,
    hash: await sha(bytes),
  }
}
