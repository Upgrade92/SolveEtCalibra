import {
  getTemplate,
  head,
  roles,
  schema,
  templatePlan,
  type Project,
  type TemplateVersion,
  type User,
} from './core'
import type { Raw } from './formats'
import { check } from './image'
import { templateSize } from './protocol'
import { page } from './projection'

export type TemplateRef = { id: string; version: number }
export type TemplateFilter = 'all' | 'changed' | 'same' | 'blocked' | 'regulated'
export type TemplateQuery = TemplateRef & {
  user: User
  offset: number
  filter?: TemplateFilter
  search?: string
}

export function templateInfo(p: Project, t: TemplateVersion) {
  const { keys, ...entry } = t
  const source = schema(p, p.revs[t.rev]!)
  return {
    ...entry,
    count: keys.length,
    xcu: p.variants[t.v]!.xcu,
    software: source.name,
    softwareVersion: source.version,
    schema: p.revs[t.rev]!.schema,
    released: p.released.includes(t.rev),
  }
}
export function templates(p: Project, offset: number, search = '') {
  const query = search.trim().toLowerCase()
  const order = new Map(p.log.map((e, i) => [e.hash, i]))
  const entries = Object.values(p.templates)
    .flat()
    .filter(
      (t) =>
        !query ||
        [t.id, t.v, t.note, t.rev, t.hash, p.variants[t.v]!.xcu]
          .join(' ')
          .toLowerCase()
          .includes(query),
    )
  entries.sort((a, b) => order.get(b.hash)! - order.get(a.hash)!)
  const batch = page(entries, offset, templateSize)
  return { total: batch.total, items: batch.items.map((t) => templateInfo(p, t)) }
}

export function prepareTemplate(p: Project, v: string, raw: Raw, q: TemplateQuery, ticket: number) {
  check(Object.hasOwn(roles, q.user), 'VALIDATION')
  const t = getTemplate(p, q.id, q.version)
  const plan = templatePlan(p, v, t, q.user, raw)
  const source = templateInfo(p, t),
    current = head(p, v)
  const rows = Array.from(plan.rows())
  const counts: Record<TemplateFilter, number> = {
    all: rows.length,
    changed: 0,
    same: 0,
    blocked: 0,
    regulated: 0,
  }
  function status(row: (typeof rows)[number]) {
    return row.error ? 'blocked' : row.changed ? 'changed' : 'same'
  }
  const highlighted = (row: (typeof rows)[number]) => !row.error && row.changed && row.regulated
  for (const row of rows) {
    counts[status(row)]++
    if (highlighted(row)) counts.regulated++
  }
  const review = counts.regulated > 0 || (current.pending && !p.released.includes(current.hash))
  const eligible = !plan.scopeError && counts.blocked === 0 && counts.changed > 0
  function read({ offset, filter = 'all', search = '' }: TemplateQuery) {
    check(
      Object.hasOwn(counts, filter) && Number.isSafeInteger(offset) && offset >= 0,
      'VALIDATION',
    )
    const query = search.trim().toLowerCase()
    let total = 0
    const items: typeof rows = []
    for (const row of rows) {
      if (filter !== 'all' && (filter === 'regulated' ? !highlighted(row) : status(row) !== filter))
        continue
      if (query && !row.key.toLowerCase().includes(query)) continue
      if (total++ >= offset && items.length < templateSize) items.push(row)
    }
    return {
      items,
      total,
      source,
      counts,
      eligible,
      scopeError: plan.scopeError,
      review,
      ticket,
      target: current.hash,
    }
  }
  return { source, user: q.user, ticket, read }
}
export type TemplatePreview = ReturnType<ReturnType<typeof prepareTemplate>['read']>
