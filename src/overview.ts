import { head, inspect, schema, type Project } from './core'
import { benchStatus, type BenchReason } from './bench'
import { check } from './image'

export type VariantStatus = 'blocked' | 'ready' | 'released'
export type StatusFilter = 'all' | VariantStatus | 'review' | 'findings'
export interface OverviewQuery {
  status?: StatusFilter
  xcu?: string
  search?: string
  offset?: number
}
export interface VariantSummary {
  variant: string
  xcu: string
  head: string
  at: string
  software: string
  version: string
  status: VariantStatus
  review: boolean
  rejected?: boolean
  bench?: BenchReason
  total: number
  missing: number
  flagged: number
}
export type SummaryCounts = Record<StatusFilter, number>
export const overviewSize = 12
export function summarize(p: Project): VariantSummary[] {
  const day = new Date().toISOString().slice(0, 10)
  const byHash = new Map<string, VariantSummary>()
  const times = new Map(p.log.map((e) => [e.hash, e.at]))
  const released = new Set(p.released),
    approved = new Set(p.approved)
  const rows = Object.entries(p.variants).map(([variant, { xcu }]) => {
    const r = head(p, variant)
    const saved = byHash.get(r.hash)
    if (saved) return { ...saved, variant, xcu }
    const s = schema(p, r),
      { findings } = inspect(p, variant)
    let missing = 0,
      flagged = 0
    for (const flags of Object.values(findings)) {
      if (flags.includes('MISSING')) missing++
      else flagged++
    }
    const rejected = !!p.rejections?.[r.hash]
    const review = r.pending && !approved.has(r.hash) && !rejected
    const bench = benchStatus(p, variant, day)?.reason
    const row: VariantSummary = {
      ...(bench ? { bench } : {}),
      ...(rejected ? { rejected: true } : {}),
      variant,
      xcu,
      head: r.hash,
      at: times.get(r.hash)!,
      software: s.name,
      version: s.version,
      total: Object.keys(s.params).length,
      missing,
      flagged,
      review,
      status:
        missing || flagged || review || rejected || (bench && bench !== 'PASS')
          ? 'blocked'
          : released.has(r.hash)
            ? 'released'
            : 'ready',
    }
    byHash.set(r.hash, row)
    return row
  })
  const rank = { blocked: 0, ready: 1, released: 2 }
  return rows.sort(
    (a, b) =>
      rank[a.status] - rank[b.status] ||
      b.missing + b.flagged - a.missing - a.flagged ||
      (a.variant < b.variant ? -1 : 1),
  )
}
export function overview(
  rows: VariantSummary[],
  { search = '', xcu = '', status = 'all', offset = 0 }: OverviewQuery,
) {
  check(Number.isSafeInteger(offset) && offset >= 0, 'VALIDATION')
  const counts: SummaryCounts = {
    all: 0,
    blocked: 0,
    ready: 0,
    released: 0,
    review: 0,
    findings: 0,
  }
  check(Object.hasOwn(counts, status), 'VALIDATION')
  const q = search.trim().toLowerCase()
  const items: VariantSummary[] = []
  for (const row of rows) {
    if (xcu && row.xcu !== xcu) continue
    if (
      q &&
      ![row.variant, row.xcu, row.software, row.version, row.head]
        .join(' ')
        .toLowerCase()
        .includes(q)
    )
      continue
    const findings = row.flagged + row.missing > 0
    counts.all++
    counts[row.status]++
    if (row.review) counts.review++
    if (findings) counts.findings++
    if (
      (status === 'all' ||
        status === row.status ||
        (status === 'review' && row.review) ||
        (status === 'findings' && findings)) &&
      counts[status] > offset &&
      items.length < overviewSize
    )
      items.push(row)
  }
  return { items, total: counts[status], counts }
}
