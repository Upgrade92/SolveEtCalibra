import { z } from 'zod'
import { resolveA2LSources, splitA2LFiles, type LocalSource, type SourceSite } from './a2l-includes'
import { inspectA2LCells } from './formats'
import { check } from './image'
import { sha } from './digest'

export const compatibilityProfile = 'A2L.06/1'
const classification = z.enum(['writable', 'readOnly', 'rejected'])
export type Classification = z.infer<typeof classification>
const source = z.strictObject({
  path: z.string().min(1).max(160),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
})
const cell = z.strictObject({
  key: z.string().min(1).max(128),
  addr: z.int().min(0).max(0xffffffff),
  line: z.int().positive(),
  status: classification,
})
const object = z.strictObject({
  name: z.string().min(1).max(128),
  kind: z.string().min(1).max(32),
  path: z.string().min(1).max(160),
  line: z.int().positive(),
  status: classification,
  cells: z.array(cell).min(1).max(100000),
})
const inventory = z.strictObject({
  profile: z.literal(compatibilityProfile),
  module: z.string().min(1).max(128),
  sources: z.array(source).min(1).max(32),
  objects: z.array(object).min(1).max(100000),
})
type Reason = ReturnType<typeof inspectA2LCells>[number]['reason'] | 'MODULE_STOP'
type Finding = { status: Classification; reason: Reason } & SourceSite
export type CompatibilityCell = Finding & { key: string; addr: number }
export type CompatibilityRow = Finding & { name: string; kind: string; cells: CompatibilityCell[] }
type Counts = Record<Classification | 'total', number>
type Summary = {
  kind: 'report'
  profile: typeof compatibilityProfile
  root: string
  module?: string
  sources: z.infer<typeof source>[]
  referenceSha256?: string
  rows: CompatibilityRow[]
  objects: Counts
  cells: Counts
}
export type CompatibilityReport = Summary &
  (
    | { coverage: 'open'; problem: string; stopped: boolean; difference?: string }
    | { coverage: 'matched'; stopped: false; percentages: { objects: number; cells: number } }
  )
const rank = { writable: 0, readOnly: 1, rejected: 2 }
function status(reason: Reason): Classification {
  if (reason === 'SUPPORTED') return 'writable'
  if (reason === 'FORMULA_WIDTH' || reason === 'FORMULA_MISSING') return 'readOnly'
  return 'rejected'
}
function totals(rows: CompatibilityRow[]) {
  const counts = (): Counts => ({ total: 0, writable: 0, readOnly: 0, rejected: 0 })
  const objects = counts(),
    cells = counts()
  for (const row of rows) {
    objects.total++
    objects[row.status]++
    for (const c of row.cells) {
      cells.total++
      cells[c.status]++
    }
  }
  return { objects, cells }
}
// A matching total cannot compensate for a missing object or a change at a
// single address. Maps are consumed so duplicate entries cannot count twice.
function difference(expected: z.infer<typeof inventory>, actual: Summary) {
  if (expected.module !== actual.module) return 'MODULE'
  const files = new Map(actual.sources.map((s) => [s.path, s.sha256]))
  for (const f of expected.sources) {
    if (files.get(f.path) !== f.sha256) return 'SHA-256 · ' + f.path
    files.delete(f.path)
  }
  if (files.size) return 'SHA-256 · ' + files.keys().next().value
  const objects = new Map(actual.rows.map((r) => [r.name, r]))
  for (const want of expected.objects) {
    const found = objects.get(want.name)
    if (
      !found ||
      found.path !== want.path ||
      found.line !== want.line ||
      found.kind !== want.kind ||
      found.status !== want.status
    )
      return want.name
    objects.delete(want.name)
    const cells = new Map(found.cells.map((c) => [c.key, c]))
    for (const entry of want.cells) {
      const got = cells.get(entry.key)
      if (!got || got.addr !== entry.addr || got.status !== entry.status || got.line !== entry.line)
        return entry.key
      cells.delete(entry.key)
    }
    if (cells.size) return cells.keys().next().value
  }
  return objects.keys().next().value
}
async function compare(summary: Summary, reference?: LocalSource): Promise<CompatibilityReport> {
  const open = { ...summary, coverage: 'open', stopped: false } as const
  if (!reference) return { ...open, problem: 'REFERENCE_MISSING' }
  try {
    check(reference.file.size <= 16_000_000, 'SIZE')
    const bytes = new Uint8Array(await reference.file.arrayBuffer())
    check(bytes.length === reference.file.size, 'SIZE')
    const referenceSha256 = await sha(bytes)
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    const expected = inventory.parse(JSON.parse(text))
    const mismatch = difference(expected, summary)
    if (mismatch !== undefined)
      return { ...open, referenceSha256, problem: 'REFERENCE_MISMATCH', difference: mismatch }
    // Never round a non-perfect ratio up to 100%.
    const percent = (c: Counts) => Math.floor((1000 * c.writable) / c.total) / 10
    return {
      ...summary,
      referenceSha256,
      coverage: 'matched',
      stopped: false,
      percentages: { objects: percent(summary.objects), cells: percent(summary.cells) },
    }
  } catch {
    return { ...open, problem: 'REFERENCE_INVALID' }
  }
}

type Selection = { kind: 'modules'; modules: string[] }
export async function compatibility(
  root: string,
  files: readonly LocalSource[],
  selected?: string,
): Promise<CompatibilityReport | Selection> {
  const rows: CompatibilityRow[] = []
  const summary: Summary = {
    kind: 'report',
    profile: compatibilityProfile,
    root,
    sources: [],
    rows,
    ...totals(rows),
  }
  try {
    check(files.length <= 33, 'A2L_LIMIT')
    const refs = files.filter((f) => /\.reference\.json$/i.test(f.path))
    check(refs.length <= 1, 'REFERENCE_INVALID')
    const { sources, input, image, imagePath } = await splitA2LFiles(
      files.filter((f) => f !== refs[0]),
    )
    const bundle = await resolveA2LSources(root, sources, selected)
    if (bundle.kind === 'modules') return bundle
    summary.module = bundle.trace.module
    summary.sources = bundle.trace.files.map(({ path, sha256 }) => ({ path, sha256 }))
    if (input && imagePath) {
      check(
        imagePath.length <= 160 && !/(^|\/)\.\.?(\/|$)|[\\:\x00-\x1f]|^\//.test(imagePath),
        'A2L_PATH',
      )
      summary.sources.push({ path: imagePath, sha256: await sha(input.text) })
    }
    // An embedded axis has its own source site but belongs to its curve/map.
    // Shared AXIS_PTS is a separate declaration and is counted once.
    const sites = new Map<string, SourceSite>()
    const byName = new Map<string, CompatibilityRow>()
    for (const { name, kind, site, role } of bundle.sites) {
      sites.set(name, site)
      if (role === 'embedded') continue
      const row: CompatibilityRow = {
        name,
        kind,
        ...site,
        status: 'rejected',
        reason: 'MODULE_STOP',
        cells: [],
      }
      rows.push(row)
      byName.set(name, row)
    }
    check(!bundle.sites.some((d) => d.role === 'unsupported'), 'COMPATIBILITY_SCOPE')
    const descriptors = inspectA2LCells(bundle.expanded, image)
    check(rows.length === byName.size && rows.length > 0, 'SCHEMA')
    for (const d of descriptors) {
      const row = byName.get(d.owner),
        site = sites.get(d.group)
      check(row && site, 'SCHEMA')
      const result = status(d.reason)
      if (!row.cells.length || rank[result] > rank[row.status]) {
        row.status = result
        row.reason = d.reason
      }
      row.cells.push({ ...site, key: d.key, addr: d.addr, status: result, reason: d.reason })
    }
    check(
      rows.every((r) => r.cells.length > 0),
      'SCHEMA',
    )
    return compare({ ...summary, ...totals(rows) }, refs[0])
  } catch (e) {
    // A stopped parser has no cell denominator, even with an attached inventory.
    const problem = e instanceof Error ? e.message.split(':')[0] : 'SCHEMA'
    for (const r of rows) {
      r.cells = []
      r.status = 'rejected'
      r.reason = 'MODULE_STOP'
    }
    return {
      ...summary,
      ...totals(rows),
      coverage: 'open',
      stopped: true,
      problem: problem && /^[A-Z_0-9]+$/.test(problem) ? problem : 'SCHEMA',
    }
  }
}
