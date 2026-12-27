import {
  canWrite,
  compatible,
  head,
  iqrBand,
  regulated,
  schema,
  tip,
  values,
  type Project,
  type User,
} from './core'
import { physical, invalidAxisPoints, type Raw } from './formats'
import { check } from './image'
import type { SeriesRule } from './seriesPolicy'
export type { SeriesRule } from './seriesPolicy'

export function origin(p: Project, rule: SeriesRule) {
  const c = p.components[rule.component]?.[rule.componentVersion - 1]
  check(c && c.keys.includes(rule.key), 'SERIES_RULE')
  const from = p.revs[c.rev]!,
    source = schema(p, from),
    def = source.params[rule.key]!
  const xcu = p.variants[from.v]!.xcu
  check(
    rule.min <= rule.max && def.unit === rule.unit && def.table?.mode !== 'TAB_VERB',
    'SERIES_RULE',
  )
  for (const v of Object.keys(rule.exceptions))
    check(p.variants[v]?.xcu === xcu && v.startsWith(rule.prefix), 'SERIES_RULE')
  return { from, source, xcu, c }
}
// A conservative lineage includes the other parent of a merge. Later manual
// edits do not erase a component dependency. A direct use records its version.
function dependencies(p: Project, id: string) {
  const links = new Map<string, number>()
  for (const e of p.log) {
    const cmd = e.cmd
    if (cmd.kind === 'use' && cmd.id === id) links.set(cmd.v, cmd.version)
    if (cmd.kind === 'branch' && links.has(cmd.v)) links.set(cmd.id, links.get(cmd.v)!)
    if (cmd.kind === 'merge' && links.has(cmd.other))
      links.set(cmd.v, Math.max(links.get(cmd.v) ?? 0, links.get(cmd.other)!))
  }
  return links
}

type Blocker = 'TYPE' | 'LIMIT' | 'FORBIDDEN' | 'SERIES_LIMIT' | 'SERIES_EXPIRED' | 'AXIS_ORDER'
type Exclusion = 'XCU' | 'PREFIX' | 'UNLINKED' | 'EXCEPTION'
type Cell = {
  key: string
  before?: number
  after: number
  unit: string
  regulated: boolean
  error?: Blocker
}
type Row = {
  v: string
  rev: string
  schema: string
  xcu: string
  linked?: number
  excluded?: Exclusion
  reason?: string
  error?: Blocker
  cells: Cell[]
  observed?: number
  violation?: boolean
  alarm?: boolean
  changed: boolean
}

export function seriesPlan(p: Project, id: string, user: User, day: string) {
  const active = p.series?.[id]
  check(active && Object.hasOwn(p.series!, id), 'SERIES_RULE')
  const { rule } = active
  const { from, source, xcu, c } = origin(p, rule)
  const links = dependencies(p, rule.component)
  const proposal = values(p, c.rev)
  const seen = new Set<string>(),
    sample: number[] = []
  const rows: Row[] = [],
    targets: { v: string; rev: string }[] = []
  const summary = {
    changed: 0,
    unchanged: 0,
    excluded: 0,
    blocked: 0,
    sample: 0,
    violations: 0,
    missed: 0,
    falseAlarms: 0,
    unrated: 0,
  }
  for (const v of Object.keys(p.variants).sort()) {
    const variant = p.variants[v]!,
      rev = variant.head,
      linked = links.get(v)
    const r = head(p, v)
    const row: Row = {
      v,
      rev,
      schema: r.schema,
      xcu: variant.xcu,
      linked,
      changed: false,
      cells: [],
    }
    rows.push(row)
    const exception = rule.exceptions[v]
    row.excluded =
      variant.xcu !== xcu
        ? 'XCU'
        : !v.startsWith(rule.prefix)
          ? 'PREFIX'
          : exception
            ? 'EXCEPTION'
            : rule.scope === 'linked' && !linked
              ? 'UNLINKED'
              : undefined
    if (row.excluded) {
      summary.excluded++
      row.reason = exception
      continue
    }
    targets.push({ v, rev })
    const dest = schema(p, r),
      base = values(p, rev)
    if (day > rule.until) row.error = 'SERIES_EXPIRED'
    let axisPatch: Raw | undefined
    for (const key of c.keys) {
      const old = source.params[key]!,
        def = dest.params[key],
        before = base[key],
        after = proposal[key]!
      const cell: Cell = {
        key,
        before,
        after,
        unit: old.unit,
        regulated:
          before !== after && (regulated(old, from.meta[key]) || regulated(def, r.meta[key])),
      }
      row.cells.push(cell)
      row.changed ||= before !== after
      if (!def || !compatible(old, def)) cell.error = 'TYPE'
      else {
        const physicalAfter = physical(def, after)
        if (!canWrite(p, user, def)) cell.error = 'FORBIDDEN'
        else if (physicalAfter < def.min || physicalAfter > def.max) cell.error = 'LIMIT'
        if (def.grid?.kind === 'AXIS_PTS') (axisPatch ??= {})[key] = after
        if (key === rule.key) {
          if (physicalAfter < rule.min || physicalAfter > rule.max) cell.error ??= 'SERIES_LIMIT'
          if (before !== undefined) {
            const observed = physical(def, before)
            row.observed = observed
            row.violation = observed < rule.min || observed > rule.max
            if (!seen.has(rev) && observed >= def.min && observed <= def.max) {
              seen.add(rev)
              sample.push(observed)
            }
          }
        }
      }
      if (cell.error) row.error ??= cell.error
    }
    if (axisPatch && invalidAxisPoints(dest, { ...base, ...axisPatch }).size)
      row.error ??= 'AXIS_ORDER'
    if (row.error) summary.blocked++
    else if (row.changed) summary.changed++
    else summary.unchanged++
  }
  summary.sample = sample.length
  const band = sample.length >= 4 ? iqrBand(sample) : undefined
  const rated = band && Object.values(band).every(Number.isFinite) ? band : undefined
  for (const row of rows) {
    if (row.excluded) continue
    if (row.violation) summary.violations++
    if (!rated || row.observed === undefined) {
      summary.unrated++
      continue
    }
    row.alarm = row.observed < rated.lower || row.observed > rated.upper
    if (row.alarm && !row.violation) summary.falseAlarms++
    if (!row.alarm && row.violation) summary.missed++
  }
  const cmd = { kind: 'series' as const, id, rule: active.hash, expected: tip(p), targets }
  return { cmd, rows, summary, band: rated, ready: summary.changed > 0 && !summary.blocked }
}

export const seriesPageSize = 20
export function prepareSeries(p: Project, id: string, user: User, day: string, ticket: number) {
  const plan = seriesPlan(p, id, user, day)
  // Include the complete change set even for a very large component.
  const entries = plan.rows.flatMap((row) => {
    const chunks: Row[] = []
    for (let i = 0; i < row.cells.length || i === 0; i += 10)
      chunks.push({ ...row, cells: row.cells.slice(i, i + 10) })
    return chunks
  })
  const viewed = new Set<number>()
  function read(offset: number) {
    check(
      Number.isSafeInteger(offset) &&
        offset >= 0 &&
        offset % seriesPageSize === 0 &&
        offset < entries.length,
      'VALIDATION',
    )
    viewed.add(offset)
    return {
      items: entries.slice(offset, offset + seriesPageSize),
      offset,
      total: entries.length,
      ticket,
      summary: plan.summary,
      band: plan.band,
      ready: plan.ready,
      complete: viewed.size === Math.ceil(entries.length / seriesPageSize),
    }
  }
  function confirm() {
    check(viewed.size === Math.ceil(entries.length / seriesPageSize), 'SERIES_PREVIEW')
    check(plan.ready, 'SERIES_BLOCKED')
    return plan.cmd
  }
  return { id, user, day, ticket, read, confirm }
}
export type SeriesPage = ReturnType<ReturnType<typeof prepareSeries>['read']>
