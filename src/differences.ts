import {
  sameDescriptor,
  compatible,
  head,
  lineage,
  regulated,
  schema,
  sha,
  values,
  type Project,
} from './core'
import { verbalText, physical, type Param } from './formats'
import { check } from './image'
import { csvLine } from './reports'
import { diffSize, type Transfer } from './protocol'

export type Reference = { variant: string; hash?: string }
export type DiffFilter = 'all' | 'changed' | 'values' | 'schema' | 'metadata' | 'regulated'
export type DiffQuery = {
  a: Reference
  b: Reference
  search?: string
  filter?: DiffFilter
  offset?: number
}
type Meta = Project['revs'][string]['meta'][string]
type FieldChange = { name: string; a?: string; b?: string }
type Difference = {
  key: string
  schema?: 'ADDED' | 'REMOVED' | 'TYPE_CHANGED' | 'MODIFIED'
  values: boolean
  metadata: FieldChange[]
  regulated: boolean
}
export function revisions(p: Project, variant: string, offset: number) {
  check(Number.isSafeInteger(offset) && offset >= 0, 'VALIDATION')
  const path = lineage(p, head(p, variant).hash)
  const recent = path.slice(offset, offset + 30)
  const wanted = new Set(recent.map((r) => r.hash))
  const times = new Map(p.log.filter((e) => wanted.has(e.hash)).map((e) => [e.hash, e]))
  return {
    total: path.length,
    items: recent.map(({ v, hash }) => {
      const { at, note } = times.get(hash)!
      return { variant: v, hash, at, note: note.slice(0, 100) }
    }),
  }
}
function resolve(p: Project, { variant, hash }: Reference) {
  const latest = head(p, variant)
  const r = hash === undefined ? latest : lineage(p, latest.hash).find((x) => x.hash === hash)
  check(r, 'REVISION')
  const s = schema(p, r)
  return {
    ref: {
      variant,
      hash: r.hash,
      xcu: p.variants[variant]!.xcu,
      software: s.name,
      version: s.version,
      schema: r.schema,
    },
    params: s.params,
    raw: values(p, r.hash),
    meta: r.meta,
  }
}
function metadata(a?: Meta, b?: Meta) {
  const result: FieldChange[] = []
  if (a === b) return result
  if ((a?.label ?? '') !== (b?.label ?? ''))
    result.push({ name: 'Label', a: a?.label, b: b?.label })
  const names = new Set([...Object.keys(a?.attributes ?? {}), ...Object.keys(b?.attributes ?? {})])
  for (const name of [...names].sort()) {
    const x = a?.attributes[name],
      y = b?.attributes[name]
    if (x !== y) result.push({ name, a: x, b: y })
  }
  return result
}
function classify(a?: Param, b?: Param): Difference['schema'] {
  if (a === b) return
  if (!a) return 'ADDED'
  if (!b) return 'REMOVED'
  if (!compatible(a, b)) return 'TYPE_CHANGED'
  if (
    a.addr !== b.addr ||
    a.min !== b.min ||
    a.max !== b.max ||
    a.title !== b.title ||
    a.little !== b.little ||
    a.group !== b.group ||
    a.protected !== b.protected
  )
    return 'MODIFIED'
}
function measurement(p: Param | undefined, raw?: number) {
  if (!p) return
  const { unit, addr, type, title } = p
  return {
    type,
    title,
    addr,
    ...(p.bitMask ? { bitMask: p.bitMask } : {}),
    unit,
    raw,
    text: raw !== undefined && p.table?.mode === 'TAB_VERB' ? verbalText(p, raw) : undefined,
    value: raw === undefined ? undefined : physical(p, raw),
  }
}
function layoutLabel(grid: Param['grid']) {
  const p = grid?.plan
  if (!p) return grid?.layout
  return grid.layout + ' · ' + p.counts.join(' × ') + ' / ' + p.capacity.join(' × ')
}
function attributes(a?: Param, b?: Param) {
  if (!a || !b) return []
  const changes: FieldChange[] = []
  if (a.bitMask !== b.bitMask) changes.push({ name: 'BIT_MASK', a: a.bitMask, b: b.bitMask })
  for (const name of [
    'type',
    'addr',
    'little',
    'unit',
    'factor',
    'offset',
    'min',
    'max',
    'group',
    'title',
    'protected',
  ] as const) {
    if (a[name] !== b[name]) changes.push({ name, a: String(a[name]), b: String(b[name]) })
  }
  // Tables can contain thousands of points. Identify a changed conversion without returning its data.
  if (!sameDescriptor(a.grid, b.grid))
    changes.push({ name: 'grid', a: layoutLabel(a.grid), b: layoutLabel(b.grid) })
  if (a.formula?.forward.source !== b.formula?.forward.source)
    changes.push({ name: 'FORMULA', a: a.formula?.forward.source, b: b.formula?.forward.source })
  if (a.formula?.inverse?.source !== b.formula?.inverse?.source)
    changes.push({
      name: 'FORMULA_INV',
      a: a.formula?.inverse?.source,
      b: b.formula?.inverse?.source,
    })
  if (!sameDescriptor(a.table, b.table))
    changes.push({ name: 'table', a: a.table?.mode, b: b.table?.mode })
  return changes
}
export function buildComparison(p: Project, first: Reference, second: Reference) {
  const a = resolve(p, first),
    b = resolve(p, second)
  check(a.ref.xcu === b.ref.xcu, 'XCU')
  const keys = Array.from(new Set([...Object.keys(a.params), ...Object.keys(b.params)])).sort()
  // Keep just the changed keys and their reasons. Compute physical values only for requested rows.
  const changes = new Map<string, Difference>()
  for (const key of keys) {
    const x = a.params[key],
      y = b.params[key],
      m = a.meta[key],
      n = b.meta[key]
    const schema = classify(x, y)
    const values = !!x && !!y && schema !== 'TYPE_CHANGED' && a.raw[key] !== b.raw[key]
    const fields = metadata(m, n)
    if (schema || values || fields.length)
      changes.set(key, {
        key,
        schema,
        values,
        metadata: fields,
        regulated: regulated(x, m) || regulated(y, n),
      })
  }
  function detail(key: string) {
    const x = a.params[key],
      y = b.params[key]
    const change = changes.get(key)
    const left = measurement(x, a.raw[key]),
      right = measurement(y, b.raw[key])
    const d =
      left?.value !== undefined &&
      right?.value !== undefined &&
      !left.text &&
      !right.text &&
      change?.schema !== 'TYPE_CHANGED'
        ? right.value - left.value
        : undefined
    return {
      key,
      values: !!change?.values,
      metadata: change?.metadata ?? [],
      schema: change?.schema,
      fields: change?.schema ? attributes(x, y) : [],
      regulated: change?.regulated ?? (regulated(x, a.meta[key]) || regulated(y, b.meta[key])),
      a: left,
      b: right,
      delta: Number.isFinite(d) ? d : undefined,
    }
  }
  function scan(
    { filter = 'changed', search = '' }: Partial<DiffQuery>,
    emit: (key: string, index: number) => void,
  ) {
    const counts: Record<DiffFilter, number> = {
      all: 0,
      changed: 0,
      values: 0,
      schema: 0,
      metadata: 0,
      regulated: 0,
    }
    check(Object.hasOwn(counts, filter), 'VALIDATION')
    const query = search.trim().toLowerCase()
    for (const key of keys) {
      if (
        query &&
        ![key, a.params[key]?.title, b.params[key]?.title].join(' ').toLowerCase().includes(query)
      )
        continue
      const change = changes.get(key)
      const before = counts[filter]
      counts.all++
      if (change) {
        counts.changed++
        if (change.values) counts.values++
        if (change.metadata.length) counts.metadata++
        if (change.schema) counts.schema++
        if (change.regulated) counts.regulated++
      }
      if (counts[filter] > before) emit(key, before)
    }
    return { counts, total: counts[filter] }
  }
  function page(q: DiffQuery) {
    const offset = q.offset ?? 0
    check(Number.isSafeInteger(offset) && offset >= 0, 'VALIDATION')
    const items: ReturnType<typeof detail>[] = []
    const stats = scan(q, (key, i) => {
      if (i >= offset && items.length < diffSize) items.push(detail(key))
    })
    return { items, ...stats, a: a.ref, b: b.ref }
  }
  async function download(q: Omit<DiffQuery, 'offset'>): Promise<Transfer> {
    const lines = [
      csvLine([
        'xCU',
        'Variante A',
        'Revision A',
        'Variante B',
        'Revision B',
        'Parameter',
        'Roh A',
        'Wert A',
        'Einheit A',
        'Roh B',
        'Wert B',
        'Einheit B',
        'Delta B-A',
        'Wertänderung',
        'Schema',
        'A2L-Felder',
        'Metadaten',
        'Homologation',
      ]),
    ]
    scan(q, (key) => {
      const row = detail(key)
      lines.push(
        csvLine([
          a.ref.xcu,
          a.ref.variant,
          a.ref.hash,
          b.ref.variant,
          b.ref.hash,
          key,
          row.a?.raw ?? '',
          row.a?.text ?? row.a?.value ?? '',
          row.a?.unit ?? '',
          row.b?.raw ?? '',
          row.b?.text ?? row.b?.value ?? '',
          row.b?.unit ?? '',
          row.delta ?? '',
          row.values ? 'ja' : 'nein',
          row.schema ?? '',
          JSON.stringify(row.fields),
          JSON.stringify(row.metadata),
          row.regulated ? 'ja' : 'nein',
        ]),
      )
    })
    const bytes = new TextEncoder().encode(lines.join('\r\n'))
    return {
      bytes,
      name: 'Vergleich-' + a.ref.hash.slice(0, 8) + '-' + b.ref.hash.slice(0, 8) + '.csv',
      hash: await sha(bytes),
    }
  }
  return { page, download }
}
export type DiffPage = ReturnType<ReturnType<typeof buildComparison>['page']>
