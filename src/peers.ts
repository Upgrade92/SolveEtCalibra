import { compatible, head, iqrBand, schema, values, type Project } from './core'
import { physical, type Param, type Raw } from './formats'
import { check } from './image'
import { peerSize } from './protocol'

type Status = 'outlier' | 'inside' | 'unrated'
export type PeerFilter = 'all' | Status
export type PeerQuery = { peers: string[]; search?: string; filter?: PeerFilter; offset: number }
type Row = {
  key: string
  unit: string
  value?: number
  n: number
  status: Status
  reason?: 'missing' | 'small' | 'overflow' | 'verbal'
} & Partial<ReturnType<typeof iqrBand>>
type Omitted = 'shared' | 'incompatible' | 'missing' | 'limit'

function references(p: Project, v: string, peers: string[]) {
  const target = head(p, v)
  check(
    Array.isArray(peers) &&
      peers.length > 0 &&
      new Set(peers).size === peers.length &&
      !peers.includes(v),
    'VALIDATION',
  )
  const seen = new Set([target.hash])
  return [...peers].sort().map((variant) => {
    const r = head(p, variant)
    check(p.variants[variant]!.xcu === p.variants[v]!.xcu, 'XCU')
    const shared = seen.has(r.hash)
    seen.add(r.hash)
    return { variant, hash: r.hash, params: schema(p, r).params, shared }
  })
}
function measure(target: Param, def: Param | undefined, x: number | undefined): number | Omitted {
  if (target.table?.mode === 'TAB_VERB' || !def || (target !== def && !compatible(target, def)))
    return 'incompatible'
  if (x === undefined) return 'missing'
  const value = physical(def, x)
  return value < def.min || value > def.max ? 'limit' : value
}

export function peerValues(p: Project, v: string, peers: string[], key: string, offset: number) {
  const params = schema(p, head(p, v)).params
  check(Object.hasOwn(params, key), 'UNKNOWN')
  check(Number.isSafeInteger(offset) && offset >= 0, 'VALIDATION')
  const group = references(p, v, peers)
  const items = group
    .slice(offset, offset + peerSize)
    .map(({ variant, hash, params: other, shared }) => {
      const result = shared ? 'shared' : measure(params[key]!, other[key], values(p, hash)[key])
      return {
        variant,
        hash,
        value: typeof result === 'number' ? result : undefined,
        reason: typeof result === 'string' ? result : undefined,
      }
    })
  return { items, total: group.length }
}
function assess(param: Param, x: number | undefined, sample: number[]): Row {
  const { key, unit } = param
  const value = x === undefined ? undefined : physical(param, x)
  const base = { key, unit, value, n: sample.length }
  if (value === undefined) return { ...base, status: 'unrated', reason: 'missing' }
  if (param.table?.mode === 'TAB_VERB') return { ...base, status: 'unrated', reason: 'verbal' }
  if (sample.length < 4) return { ...base, status: 'unrated', reason: 'small' }
  const stats = iqrBand(sample)
  if (!Object.values(stats).every(Number.isFinite))
    return { ...base, status: 'unrated', reason: 'overflow' }
  return {
    ...base,
    ...stats,
    status: value < stats.lower || value > stats.upper ? 'outlier' : 'inside',
  }
}
export function buildPeerCheck(p: Project, v: string, peers: string[], raw: Raw) {
  const group = references(p, v, peers).filter((x) => !x.shared)
  const defs = Object.values(schema(p, head(p, v)).params)
  const rows: Row[] = []
  // At most 32 MiB for numeric samples. Only one additional resolved variant at a time.
  const width = group.length
  const batchSize = Math.max(1, Math.floor(4194304 / Math.max(1, width)))
  const numbers = new Float64Array(Math.min(batchSize, defs.length) * width)
  for (let start = 0; start < defs.length; start += batchSize) {
    const batch = defs.slice(start, start + batchSize)
    for (let j = 0; j < width; j++) {
      const { hash, params } = group[j]!
      const data = values(p, hash)
      for (let i = 0; i < batch.length; i++) {
        const def = batch[i]!,
          key = def.key
        const x = measure(def, params[key], data[key])
        numbers[i * width + j] = typeof x === 'number' ? x : NaN
      }
    }
    for (let i = 0; i < batch.length; i++) {
      const sample: number[] = []
      for (let j = 0; j < width; j++) {
        const value = numbers[i * width + j]!
        if (Number.isFinite(value)) sample.push(value)
      }
      const def = batch[i]!
      rows.push(assess(def, raw[def.key], sample))
    }
  }
  const rank = { outlier: 0, unrated: 1, inside: 2 }
  rows.sort((a, b) => rank[a.status] - rank[b.status] || (a.key < b.key ? -1 : 1))
  return ({ search = '', filter = 'all', offset }: PeerQuery) => {
    const counts: Record<PeerFilter, number> = { all: 0, outlier: 0, inside: 0, unrated: 0 }
    check(
      Number.isSafeInteger(offset) && offset >= 0 && Object.hasOwn(counts, filter),
      'VALIDATION',
    )
    const query = search.trim().toLowerCase()
    const items: Row[] = []
    const params = schema(p, head(p, v)).params
    for (const row of rows) {
      if (query && !(row.key + ' ' + params[row.key]!.title).toLowerCase().includes(query)) continue
      counts.all++
      counts[row.status]++
      if (
        (filter === 'all' || filter === row.status) &&
        counts[filter] > offset &&
        items.length < peerSize
      )
        items.push(row)
    }
    return { counts, total: counts[filter], items, unique: width }
  }
}
export type PeerPage = ReturnType<ReturnType<typeof buildPeerCheck>>
