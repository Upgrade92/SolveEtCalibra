import type { Event, Project } from './core'
import type { Param } from './formats'
import { check } from './image'
import { primary, type ProjectEntry } from './projects'
import { address, pageSize } from './protocol'
import { translatedTask } from './i18n/samples'
import type { TaskStatus } from './taskPolicy'

export type SearchHit =
  | { kind: 'parameter'; id: string; title: string; address: string; offset: number }
  | ({ kind: 'project'; active: boolean } & ProjectEntry)
  | { kind: 'task'; id: string; created: string; title: string; v: string; status: TaskStatus }
  | {
      kind: 'evidence'
      id: string
      event: Event['cmd']['kind']
      at: string
      v?: string
      reference?: string
    }

export type SearchKind = SearchHit['kind']
export type SearchQuery = { term: string; group?: SearchKind; offset?: number }
export type SearchGroup = { kind: SearchKind; total: number; items: SearchHit[] }
export const searchPageSize = 4
export const searchLimit = 160
const kinds: SearchKind[] = ['parameter', 'project', 'task', 'evidence']

// Use the same immutable catalogue and event filters as the destination views.
// The project directory provides labels and IDs only, never another project image.
export async function searchWorkspace(
  p: Project,
  index: { rows: Param[]; query: (q: { search: string }) => Param[] },
  events: (term: string) => Event[],
  projects: { entry: ProjectEntry; list: () => Promise<ProjectEntry[]> },
  { term, group, offset = 0 }: SearchQuery,
): Promise<SearchGroup[]> {
  check(
    typeof term === 'string' &&
      term.length <= searchLimit &&
      term.trim().length > 0 &&
      (group === undefined || kinds.includes(group)) &&
      Number.isSafeInteger(offset) &&
      offset >= 0 &&
      (offset === 0 || group !== undefined),
    'VALIDATION',
  )
  const q = term.trim().toLowerCase()
  const result: SearchGroup[] = []
  const wants = (kind: SearchKind) => !group || group === kind
  const contains = (s: string) => s.toLowerCase().includes(q)
  // Rank before slicing. Only materialise the visible DTOs, even for broad matches.
  function collect<T>(
    kind: SearchKind,
    rows: T[],
    id: (row: T) => string,
    render: (row: T) => SearchHit,
  ) {
    if (!rows.length) return
    const exact: T[] = [],
      prefix: T[] = [],
      partial: T[] = []
    for (const row of rows) {
      const key = id(row).toLowerCase()
      if (key === q) exact.push(row)
      else if (key.startsWith(q)) prefix.push(row)
      else partial.push(row)
    }
    const items = exact
      .concat(prefix, partial)
      .slice(offset, offset + searchPageSize)
      .map(render)
    result.push({ kind, total: rows.length, items })
  }
  if (wants('parameter')) {
    collect(
      'parameter',
      index.query({ search: q }),
      (d) => d.key,
      (d) => ({
        kind: 'parameter',
        id: d.key,
        title: d.title,
        address: address(d),
        offset: Math.floor(index.rows.indexOf(d) / pageSize) * pageSize,
      }),
    )
  }
  if (wants('project')) {
    const active = projects.entry.id
    const rows = (await projects.list()).filter(
      (e) =>
        contains(e.id) ||
        contains(e.label) ||
        (e.id === primary.id && contains('Main project')) ||
        (e.id === active && contains(p.name)),
    )
    collect(
      'project',
      rows,
      (e) => e.id,
      (e) => ({ kind: 'project', id: e.id, label: e.label, active: e.id === active }),
    )
  }
  if (wants('task')) {
    const rows = Object.values(p.tasks)
      .reverse()
      .filter((t) => [t.id, t.title, translatedTask(t), t.group, t.v].some(contains))
    collect(
      'task',
      rows,
      (t) => t.id,
      (t) => ({
        kind: 'task',
        id: t.id,
        created: t.created,
        title: t.title,
        v: t.v,
        status: t.status,
      }),
    )
  }
  if (wants('evidence')) {
    const reports = new Map(Object.values(p.bench?.reports ?? {}).map((r) => [r.event, r]))
    const ref = (e: Event) => ('id' in e.cmd ? e.cmd.id : reports.get(e.hash)?.id)
    collect(
      'evidence',
      events(q),
      (e) => (e.hash === q ? e.hash : (ref(e) ?? e.hash)),
      (e) => ({
        kind: 'evidence',
        id: e.hash,
        event: e.cmd.kind,
        at: e.at,
        v: 'v' in e.cmd ? e.cmd.v : undefined,
        reference: ref(e),
      }),
    )
  }
  return result
}
