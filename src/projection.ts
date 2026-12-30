import { canWrite, head, inspect, regulated, schema, tip, type Event, type Project } from './core'
import { coordinates, verbalText, physical, packValue, type Param, type Schema } from './formats'
import { layoutSummary } from './dynamic-layout'
import { missingBits } from './bit-mask'
import maskExample from '../examples/a2l-mask/flags.a2l?raw'
import stdExample from '../examples/a2l-std/torque.a2l?raw'
import { benchAllows, benchStatus } from './bench'
import { check } from './image'
import { searchWorkspace, type SearchQuery } from './workspace-search'
import type { ProjectEntry } from './projects'
import { actions, isExampleSource } from './reports'
import { sampleLabels, translatedNote } from './i18n/samples'
import { englishActions } from './i18n/actions'
import {
  address,
  pageSize,
  type AuditRow,
  type Catalogue,
  type CatalogueQuery,
  type PageData,
  type Row,
  type View,
} from './protocol'

export function page<T>(items: readonly T[], offset: number, size = 40): PageData<T> {
  check(Number.isSafeInteger(offset) && offset >= 0, 'VALIDATION')
  return { total: items.length, items: items.slice(offset, offset + size) }
}

// Schemas are immutable. Retain the index across edits, but never pin an old project.
class Index {
  readonly rows: Param[]
  readonly groups: string[]
  private search?: Map<Param, string>
  private sorted?: Param[]
  readonly example: boolean
  constructor(s: Schema) {
    this.example = isExampleSource(s.source)
    this.rows = Object.values(s.params)
    this.groups = [...new Set(this.rows.map((d) => d.group))]
  }
  query({ sorted, search }: CatalogueQuery) {
    const rows = sorted
      ? (this.sorted ??= [...this.rows].sort((a, b) => a.key.localeCompare(b.key, 'de')))
      : this.rows
    const q = search?.trim().toLowerCase()
    if (!q) return rows
    const labels = sampleLabels(this.example)
    const index = (this.search ??= new Map(
      this.rows.map((d) => [
        d,
        [
          d.title,
          d.key,
          d.group,
          address(d),
          ...(d.bitMask ? [d.bitMask] : []),
          this.example ? labels.parameterTitle(d.key, d.title) : '',
          this.example ? labels.groupName(d.group) : '',
        ]
          .join(' ')
          .toLowerCase(),
      ]),
    ))
    return rows.filter((d) => index.get(d)!.includes(q))
  }
}
const indexes = new WeakMap<Schema, Index>()
function summary(e: Event): AuditRow {
  const { hash, prev, parent, user, note, at, cmd, warning } = e
  return {
    hash,
    prev,
    parent,
    user,
    note,
    at,
    warning,
    kind: cmd.kind,
    v: 'v' in cmd ? cmd.v : undefined,
  }
}
export function projectView(p: Project, v: string, storage: string) {
  const r = head(p, v),
    s = schema(p, r),
    analysis = inspect(p, v)
  const { findings, raw, history } = analysis
  const index = indexes.get(s) ?? new Index(s)
  indexes.set(s, index)
  const flagged = Object.keys(findings)
  function param(key: string) {
    check(Object.hasOwn(s.params, key), 'UNKNOWN')
    return s.params[key]!
  }
  function* updates(d: Param) {
    for (let i = p.log.length - 1; i >= 0; i--) {
      const { at, note, hash } = p.log[i]!,
        rev = p.revs[hash]
      if (rev?.v !== v || rev.schema !== r.schema) continue
      const x = rev.patch[d.key]
      if (x !== undefined)
        yield {
          at,
          note,
          hash,
          value: physical(d, x),
          text: d.table?.mode === 'TAB_VERB' ? verbalText(d, x) : undefined,
        }
    }
  }
  function row(d: Param): Row {
    const { key, title, unit, addr } = d,
      x = raw[key],
      meta = r.meta[key]
    return {
      key,
      title,
      unit,
      addr,
      ...(d.bitMask ? { bitMask: d.bitMask } : {}),
      value: x === undefined ? undefined : physical(d, x),
      text: x !== undefined && d.table?.mode === 'TAB_VERB' ? verbalText(d, x) : undefined,
      flags: findings[key],
      label: meta?.label,
      regulated: regulated(d, meta),
    }
  }
  function catalogue(query: CatalogueQuery): Catalogue {
    const { filter, offset = 0, selected } = query
    check(Number.isSafeInteger(offset) && offset >= 0, 'VALIDATION')
    const hits = index.query(query)
    const matching = !filter
      ? hits
      : hits.filter((d) =>
          filter === '!'
            ? !!findings[d.key]
            : filter === '*'
              ? regulated(d, r.meta[d.key])
              : filter === d.group,
        )
    const start = offset < matching.length ? offset : 0,
      visible = matching.slice(start, start + pageSize)
    const d = visible.find((def) => def.key === selected) ?? visible[0]
    const data: Catalogue = { offset: start, total: matching.length, rows: visible.map(row) }
    if (d) {
      const { key, min, max, type, factor, offset } = d
      // Only a complete, small, numeric curve or map fits the interactive preview.
      // A search for the record name also returns its owned axis points.
      // Keep table positions in the unfiltered catalogue for keyboard navigation.
      const maxSide = 6,
        maxCells = maxSide * maxSide + 2 * maxSide
      const owner = matching.length <= maxCells ? d.grid?.embedded?.owner : undefined
      const display = owner ? matching.find((p) => p.grid?.name === owner) : d
      const grid = display?.grid
      const hasEmbedded = grid?.axes.some((a) => a.kind === 'STD_AXIS')
      if (
        grid &&
        ['MAP', 'CURVE'].includes(grid.kind) &&
        grid.axes.length === grid.dimensions.length &&
        grid.dimensions.every((n) => n > 0 && n <= maxSide) &&
        matching.length <= maxCells &&
        matching.every(
          (m) =>
            (m.grid?.name === grid.name && !m.table) ||
            (hasEmbedded && m.grid?.embedded?.owner === grid.name),
        ) &&
        matching.filter((m) => m.grid?.name === grid.name).length ===
          grid.dimensions.reduce((a, b) => a * b, 1)
      ) {
        const axes = grid.dimensions.map(() => [] as ReturnType<typeof coordinates>)
        const cells = Array.from(
          { length: grid.dimensions[1] ?? 1 },
          () => [] as { key: string; value?: number; position: number }[],
        )
        matching.forEach((m, position) => {
          if (m.grid?.embedded) return
          const coords = coordinates(m, raw)
          coords.forEach((axis, i) => {
            axes[i]![axis.index] = axis
          })
          cells[coords[1]?.index ?? 0]![coords[0]!.index] = {
            key: m.key,
            value: row(m).value,
            position,
          }
        })
        data.preview = { name: grid.name, unit: display.unit, axes, cells }
      }
      data.detail = {
        ...row(d),
        ...(s.locations
          ? { origin: s.locations[d.grid?.embedded?.owner ?? d.grid?.name ?? d.key] }
          : {}),
        min,
        max,
        type,
        factor,
        offset,
        tabular: !!d.table,
        ...(d.formula
          ? { formula: { forward: d.formula.forward.source, inverse: d.formula.inverse!.source } }
          : {}),
        verbal: d.table?.mode === 'TAB_VERB' || undefined,
        grid: d.grid
          ? {
              layout: d.grid.layout,
              dimensions: d.grid.dimensions,
              ...(d.grid.plan
                ? {
                    capacity: d.grid.embedded
                      ? [d.grid.plan.capacity[d.grid.embedded.axis === 'X' ? 0 : 1]!]
                      : d.grid.plan.capacity,
                  }
                : {}),
              axes: coordinates(d, raw),
              ...(d.grid.embedded
                ? { embedded: { axis: d.grid.embedded.axis, owner: d.grid.embedded.owner } }
                : {}),
            }
          : undefined,
        engineer: canWrite(p, 'engineer', d),
        raw: raw[key],
        meta: r.meta[key],
        history: history[key] ?? [],
        last: updates(d).next().value ?? undefined,
      }
    }
    return data
  }
  function view(): View {
    const day = new Date().toISOString().slice(0, 10)
    const bench = benchStatus(p, v, day)?.reason
    const released = new Set(p.released)
    return {
      name: p.name,
      tip: tip(p),
      v,
      storage,
      hash: r.hash,
      software: {
        name: s.name,
        version: s.version,
        ...layoutSummary(s),
        example: index.example,
        ...(s.maskWords ? { masked: true, missingBits: missingBits(s, r.reserved) } : {}),
        ...(s.source === maskExample && !s.provenance && !Object.keys(raw).length
          ? { emptyMaskExample: true }
          : {}),
        ...(s.source === stdExample && !s.provenance && !Object.keys(raw).length
          ? { emptyStdExample: true }
          : {}),
        ...(s.provenance ? { provenance: s.provenance } : {}),
      },
      variants: Object.fromEntries(
        Object.entries(p.variants).map(([k, a]) => [
          k,
          {
            ...a,
            schema: head(p, k).schema,
            baseVariant: a.base ? p.revs[a.base]?.v : undefined,
            released: released.has(a.head) && benchAllows(p, k, day),
          },
        ]),
      ),
      rejection: p.rejections?.[r.hash],
      approved: p.approved.includes(r.hash),
      released: released.has(r.hash) && benchAllows(p, v, day),
      ...(bench && bench !== 'PASS' ? { benchBlocked: bench } : {}),
      pending: r.pending,
      total: index.rows.length,
      groups: index.groups,
      findingCount: flagged.length,
      revisionCount: Object.values(p.revs).filter((row) => row.v === v).length,
      first: catalogue({}),
    }
  }
  function events(search: string, exact = false) {
    const q = search.toLowerCase()
    if (exact) return p.log.filter((e) => e.hash === q)
    const reports = new Map(Object.values(p.bench?.reports ?? {}).map((r) => [r.event, r]))
    return p.log
      .filter(
        (e) =>
          !q ||
          [
            e.note,
            translatedNote(e),
            e.user,
            e.hash,
            reports.get(e.hash)?.id,
            reports.get(e.hash)?.digest,
            actions[e.cmd.kind],
            englishActions[actions[e.cmd.kind]],
            'id' in e.cmd ? e.cmd.id : '',
            e.cmd.kind === 'createTask' ? e.cmd.title + ' ' + e.cmd.group : '',
            e.cmd.kind === 'taskAction' ? e.cmd.action : '',
            e.warning ? 'CB Warning' : '',
            'v' in e.cmd ? e.cmd.v : '',
          ]
            .join(' ')
            .toLowerCase()
            .includes(q),
      )
      .reverse()
  }
  function evidence(e: Event) {
    const cmd = e.cmd
    return JSON.stringify(
      {
        ...cmd,
        ...('source' in cmd
          ? {
              source: undefined,
              software: p.schemas[e.hash]?.name,
              provenance: p.schemas[e.hash]?.provenance,
            }
          : {}),
        ...e.changes,
      },
      null,
      2,
    )
  }
  return {
    view,
    workspaceSearch: (
      q: SearchQuery,
      projects: { entry: ProjectEntry; list: () => Promise<ProjectEntry[]> },
    ) => searchWorkspace(p, index, events, projects, q),
    catalogue,
    analysis,
    s,
    convert(key: string, x: number) {
      const d = param(key)
      try {
        if (d.formula) packValue(d, x)
        return physical(d, x)
      } catch {
        return null
      }
    },
    history(key: string, offset: number) {
      return page(Array.from(updates(param(key))), offset)
    },
    audit(search: string, offset: number, exact = false) {
      const batch = page(events(search, exact), offset)
      return { ...batch, items: batch.items.map(summary) }
    },
    print(search: string, exact = false) {
      return events(search, exact).map((e) => ({ ...summary(e), evidence: evidence(e) }))
    },
    evidence(hash: string) {
      const e = p.log.find((e) => e.hash === hash)
      check(e, 'UNKNOWN')
      return evidence(e)
    },
    review(offset: number) {
      const batch = page(flagged, offset, 50)
      return { ...batch, items: batch.items.map((k): [string, string[]] => [k, findings[k]!]) }
    },
    warnings(offset: number) {
      const batch = page(
        p.log.filter((e) => e.warning && 'v' in e.cmd && e.cmd.v === v).reverse(),
        offset,
      )
      return {
        ...batch,
        items: batch.items.map(({ at, note, hash, cmd }) => ({
          at,
          note,
          hash,
          key: cmd.kind === 'metadata' ? cmd.key : undefined,
        })),
      }
    },
    keys(source: 'assigned' | 'all', search: string, offset: number) {
      const keys =
        source === 'assigned'
          ? Object.keys(raw)
          : [...new Set([...p.grants.keys, ...Object.keys(s.params)])]
      const q = search.toLowerCase()
      return page(q ? keys.filter((k) => k.toLowerCase().includes(q)) : keys, offset, 100)
    },
    components() {
      return Object.entries(p.components).flatMap(([id, versions]) =>
        versions.map(({ rev, keys }, i) => ({ id, version: i + 1, v: p.revs[rev]!.v, rev, keys })),
      )
    },
  }
}
