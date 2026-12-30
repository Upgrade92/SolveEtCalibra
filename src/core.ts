import {
  createTask,
  assignTask,
  taskAction,
  transition,
  type Task,
  type GroupRights,
} from './taskPolicy'
import { z } from 'zod'
import { maxFiles, openA2LSet, sourceSet, type LocalSource, type SourceSet } from './a2l-includes'
import {
  benchPolicy,
  benchReport,
  revokeBench,
  register,
  benchStatus,
  benchAllows,
  type Registry,
  type Receipt,
} from './bench'
import { seriesRule, seriesCommand, type SeriesVersion } from './seriesPolicy'
import { origin, seriesPlan } from './variantSeries'
import {
  policySchema,
  observationsSchema,
  validateModel,
  evaluateIntegration,
  type Policy,
  type IntegrationDecision,
} from './integrationRules'
import {
  type Param,
  type Raw,
  type Schema,
  invalidAxisPoints,
  packValue,
  parseA2L,
  readParameterImage,
  formulaPreview,
  physical,
  safe,
} from './formats'
import { composeFields, type ReservedBits } from './bit-mask'
import { check, decode, type ImageData } from './image'
import { formulaLock } from './formula'
import { layoutSummary } from './dynamic-layout'
import { canonical, sha } from './digest'
export { canonical, sha } from './digest'
import { cdfDocument, ensureMetadata, annotationSchema } from './cdf'

export const roles = {
  admin: 'Administrator',
  pilot: 'Calibration Pilot',
  engineer: 'Calibration Engineer',
  authority: 'Type Approval Authority',
} as const
export type User = keyof typeof roles
const id = z.string().refine(safe),
  keys = z.array(id).max(100000),
  source = z.union([z.string().max(8000000), sourceSet])
const { attributes, label } = annotationSchema.shape
const layoutImage = z
  .strictObject({ format: z.enum(['hex', 's19']), text: z.string().min(1).max(16_000_000) })
  .optional()
type LayoutImage = z.infer<typeof layoutImage>
const command = z.discriminatedUnion('kind', [
  createTask,
  assignTask,
  taskAction,
  seriesRule,
  seriesCommand,
  benchPolicy,
  benchReport,
  revokeBench,
  z.strictObject({ kind: z.literal('create'), v: id, xcu: id, source, layoutImage }),
  z.strictObject({
    kind: z.literal('write'),
    v: id,
    patch: z.record(id, z.number()),
    reserved: z.record(id, z.string().regex(/^0x[0-9A-F]{2,16}$/)).optional(),
  }),
  z.strictObject({
    kind: z.literal('cdf'),
    v: id,
    patch: z.record(id, z.number()),
    annotations: z.record(id, annotationSchema),
    fileSha256: z.string().regex(/^[a-f0-9]{64}$/),
  }),
  z.strictObject({
    kind: z.literal('metadata'),
    v: id,
    key: id,
    attributes,
    label,
  }),
  z.strictObject({ kind: z.literal('branch'), v: id, id }),
  z.strictObject({ kind: z.literal('migrate'), v: id, source, layoutImage }),
  z.strictObject({ kind: z.literal('grant'), keys, groups: keys }),
  z.strictObject({
    kind: z.literal('merge'),
    v: id,
    other: id,
    choices: z.record(id, z.enum(['A', 'B'])),
  }),
  z.strictObject({
    kind: z.literal('template'),
    v: id,
    id,
    keys,
    scope: z.enum(['schema', 'xcu']),
  }),
  z.strictObject({
    kind: z.literal('applyTemplate'),
    v: id,
    id,
    version: z.number().int().positive(),
    template: z.string().regex(/^[0-9a-f]{64}$/),
  }),
  z.strictObject({ kind: z.literal('capture'), v: id, id, keys }),
  z.strictObject({
    kind: z.literal('use'),
    v: id,
    id,
    version: z.number().int().positive(),
    series: z
      .string()
      .regex(/^[a-f0-9]{64}$/)
      .optional(),
  }),
  z.strictObject({ kind: z.literal('approve'), v: id }),
  z.strictObject({ kind: z.literal('reject'), v: id }),
  z.strictObject({ kind: z.literal('release'), v: id }),
  z.strictObject({ kind: z.literal('integration'), policy: policySchema }),
  z.strictObject({
    kind: z.literal('vehicle'),
    id,
    variants: keys,
    baseline: id.optional(),
    observed: observationsSchema.optional(),
  }),
  z.strictObject({ kind: z.literal('rename'), name: z.string().trim().min(1).max(80) }),
])
export type Command = z.infer<typeof command>
type Metadata = Extract<Command, { kind: 'metadata' }>
export type SchemaDelta = { ADDED: string[]; REMOVED: string[]; TYPE_CHANGED: string[] }
export type Event = {
  hash: string
  prev: string
  parent: string | null
  user: User
  note: string
  at: string
  cmd: Command
  warning: boolean
  changes: SchemaDelta | null
}
type Revision = {
  hash: string
  parent: string | null
  v: string
  schema: string
  patch: Raw
  reserved?: ReservedBits
  pending: boolean
  meta: Record<string, Metadata>
}
interface Variant {
  xcu: string
  head: string
  base: string | null
}
export type TemplateVersion = Pick<Event, 'hash' | 'at' | 'note' | 'user'> &
  Omit<Extract<Command, { kind: 'template' }>, 'kind'> & { rev: string; version: number }
type Component = { rev: string; keys: string[] }
export interface Project {
  name: string
  log: Event[]
  schemas: Record<string, Schema>
  variants: Record<string, Variant>
  revs: Record<string, Revision>
  grants: { keys: string[]; groups: string[] }
  rejections?: Record<string, Pick<Event, 'hash' | 'note' | 'at'>>
  approved: string[]
  released: string[]
  tasks: Record<string, Task>
  templates: Record<string, TemplateVersion[]>
  components: Record<string, Component[]>
  series?: Record<string, SeriesVersion>
  bench?: Registry
  vehicleBench?: Record<string, Record<string, Receipt>>
  integration?: Policy
  vehicleIntegrations?: Record<string, IntegrationDecision>
  vehicles: Record<string, Record<string, string>>
}
export const empty = (): Project => ({
  name: 'Projekt',
  log: [],
  schemas: {},
  variants: {},
  revs: {},
  grants: { keys: [], groups: [] },
  approved: [],
  released: [],
  tasks: {},
  templates: {},
  components: {},
  vehicles: {},
})
export function validateInput(x: unknown, depth = 0) {
  check(depth < 20, 'VALIDATION')
  if (x && typeof x === 'object') {
    check(
      Array.isArray(x) || [null, Object.prototype].includes(Object.getPrototypeOf(x)),
      'VALIDATION',
    )
    for (const [k, v] of Object.entries(x)) {
      check(k !== 'prototype' && !(k in Object.prototype), 'VALIDATION')
      validateInput(v, depth + 1)
    }
  }
}
export function head(p: Project, v: string) {
  const key = safe(v) && p.variants[v]?.head
  check(key && p.revs[key], 'UNKNOWN')
  return p.revs[key]!
}
export function schema(p: Project, r: Revision) {
  const s = p.schemas[r.schema]
  check(s, 'SCHEMA')
  return s
}
// All cells share their axis and conversion descriptors. Compare each pair only once.
const descriptors = new WeakMap<object, WeakMap<object, boolean>>()
export function sameDescriptor(a?: object, b?: object) {
  if (a === b) return true
  if (!a || !b) return false
  let row = descriptors.get(a)
  if (!row) descriptors.set(a, (row = new WeakMap()))
  if (!row.has(b)) row.set(b, canonical(a) === canonical(b))
  return row.get(b)!
}
export function compatible(a?: Param, b?: Param) {
  return !!(
    a &&
    b &&
    a.type === b.type &&
    a.bitMask === b.bitMask &&
    (!a.bitMask || (a.addr === b.addr && a.little === b.little)) &&
    a.unit === b.unit &&
    a.offset === b.offset &&
    a.factor === b.factor &&
    sameDescriptor(a.formula, b.formula) &&
    sameDescriptor(a.table, b.table) &&
    sameDescriptor(a.grid, b.grid)
  )
}
export function diff(a: Schema, b: Schema): SchemaDelta {
  const x = Object.keys(a.params).sort(),
    y = Object.keys(b.params).sort()
  return {
    ADDED: y.filter((k) => !a.params[k]),
    REMOVED: x.filter((k) => !b.params[k]),
    TYPE_CHANGED: x.filter((k) => b.params[k] && !compatible(a.params[k], b.params[k])),
  }
}
export function lineage(p: Project, hash: string) {
  const seen = new Set<string>(),
    path: Revision[] = []
  let h: string | null = hash
  while (h !== null) {
    const r: Revision | undefined = p.revs[h]
    check(r && !seen.has(h), 'BASE')
    seen.add(h)
    path.push(r)
    h = r.parent
  }
  return path
}
export function values(p: Project, hash: string): Raw {
  const out: Raw = {}
  let prev: Schema | undefined
  for (const r of lineage(p, hash).reverse()) {
    const s = schema(p, r)
    if (prev && prev !== s)
      for (const k of Object.keys(out)) if (!compatible(prev.params[k], s.params[k])) delete out[k]
    Object.assign(out, r.patch)
    prev = s
  }
  return out
}
// The caller chooses the comparison population. Both screens use the same quartiles.
export function iqrBand(sample: number[]) {
  check(sample.length >= 4, 'VALIDATION')
  const a = [...sample].sort((a, b) => a - b)
  const quant = (q: number) => {
    const t = q * (a.length - 1),
      i = Math.floor(t)
    return a[i]! + (a[i + 1]! - a[i]!) * (t - i)
  }
  const q1 = quant(0.25),
    q3 = quant(0.75),
    margin = (q3 - q1) * 1.5
  return { q1, q3, median: quant(0.5), lower: q1 - margin, upper: q3 + margin }
}
export function issues(x: number, min: number, max: number, sample: number[]) {
  const flags: string[] = []
  if (x < min || x > max) flags.push('LIMIT')
  const n = sample.length
  if (n >= 4) {
    const mean = sample.reduce((s, v) => s + v / n, 0)
    const sd = Math.sqrt(sample.reduce((s, v) => s + (v - mean) ** 2 / n, 0))
    if (sd > 0 && Math.abs(x - mean) > 3 * sd) flags.push('Z')
    const { lower, upper } = iqrBand(sample)
    if (x < lower || x > upper) flags.push('IQR')
  }
  return flags
}
export function inspect(p: Project, v: string) {
  const r = head(p, v),
    s = schema(p, r),
    raw = values(p, r.hash)
  const history: Record<string, number[]> = {},
    findings: Record<string, string[]> = {}
  const currentSeen = new Set<string>()
  for (const a of lineage(p, r.hash)) {
    if (a.schema !== r.schema) break
    for (const [k, x] of Object.entries(a.patch)) {
      if (!currentSeen.has(k)) {
        currentSeen.add(k)
        continue
      }
      const series = (history[k] ??= [])
      if (series.length < 32) series.push(physical(s.params[k]!, x))
    }
  }
  for (const def of Object.values(s.params)) {
    const k = def.key,
      x = raw[k],
      flags =
        x === undefined
          ? ['MISSING']
          : issues(
              physical(def, x),
              def.min,
              def.max,
              def.table?.mode === 'TAB_VERB' ? [] : (history[k] ?? []),
            )
    if (flags.length) findings[k] = flags
  }
  for (const key of invalidAxisPoints(s, raw))
    if (raw[key] !== undefined) (findings[key] ??= []).push('AXIS_ORDER')
  return { raw, history, findings }
}
// A reference constrains the xCU set, never the current branch name or its revision.
// Preflight, writes and replay all use this predicate.
export function composition(
  p: Project,
  variants: string[],
  baseline?: string,
  day = new Date().toISOString().slice(0, 10),
) {
  check(Array.isArray(variants) && variants.length <= 100000, 'VEHICLE')
  check(
    baseline === undefined || (typeof baseline === 'string' && Object.hasOwn(p.vehicles, baseline)),
    'VEHICLE',
  )
  const target = baseline === undefined ? undefined : p.vehicles[baseline]
  const members: Record<string, string> = {}
  const duplicates = new Set<string>()
  const released = new Set(p.released)
  let open = 0
  for (const name of variants) {
    check(typeof name === 'string' && Object.hasOwn(p.variants, name), 'VEHICLE')
    const { head, xcu } = p.variants[name]!
    if (Object.hasOwn(members, xcu)) duplicates.add(xcu)
    members[xcu] = head
    if (!released.has(head) || !benchAllows(p, name, day)) open++
  }
  const slots = Object.keys(members)
  const missing = target
    ? Object.keys(target)
        .filter((x) => !Object.hasOwn(members, x))
        .sort()
    : []
  const extra = target ? slots.filter((x) => !Object.hasOwn(target, x)).sort() : []
  return {
    members,
    missing,
    extra,
    duplicates: [...duplicates].sort(),
    ready: slots.length >= 2 && !duplicates.size && !open && !missing.length && !extra.length,
  }
}

export function canWrite(p: Project, user: User, def: Param) {
  if (formulaLock(def)) return false
  return (
    user === 'pilot' ||
    user === 'admin' ||
    (user === 'engineer' &&
      (p.grants.keys.includes(def.key) || p.grants.groups.includes(def.group)))
  )
}
// Assigning work must never grant additional parameter rights.
export function taskGroup(p: Project, v: string, group: string): GroupRights {
  let count = 0
  let engineer = true
  const granted = new Set(p.grants.keys)
  const whole = p.grants.groups.includes(group)
  for (const param of Object.values(schema(p, head(p, v)).params)) {
    if (param.group !== group) continue
    count++
    if (!whole && !granted.has(param.key)) engineer = false
  }
  return { count, engineer: count > 0 && engineer }
}
export function regulated(def?: Param, meta?: Metadata) {
  return (
    !!def?.protected ||
    (!!meta &&
      Object.keys(meta.attributes).some(
        (k) => /^(RXSWIN|Regulation Number|homologation)$/i.test(k) && meta.attributes[k]?.trim(),
      ))
  )
}
export function getTemplate(p: Project, id: string, version: number) {
  check(safe(id) && Number.isSafeInteger(version) && version > 0, 'UNKNOWN')
  const template = p.templates[id]?.[version - 1]
  check(template, 'UNKNOWN')
  return template
}
// Preview and replay must classify each key against exactly the same rules.
// No values, warnings or authorizations are accepted from the UI.
export function templatePlan(p: Project, v: string, t: TemplateVersion, user: User, base: Raw) {
  const target = head(p, v),
    from = p.revs[t.rev]!
  const origin = schema(p, from),
    dest = schema(p, target)
  const scopeError =
    p.variants[t.v]!.xcu !== p.variants[v]!.xcu
      ? 'XCU'
      : t.scope === 'schema' &&
          (origin.source !== dest.source || !sameDescriptor(origin.records, dest.records))
        ? 'TEMPLATE_SCOPE'
        : undefined
  const data = values(p, t.rev)
  function* rows() {
    for (const key of t.keys) {
      const def = origin.params[key]!,
        d = dest.params[key]
      const raw = data[key]!,
        value = physical(def, raw),
        before = base[key]
      const error: 'UNKNOWN' | 'TYPE' | 'FORBIDDEN' | 'LIMIT' | undefined = !d
        ? 'UNKNOWN'
        : !compatible(def, d)
          ? 'TYPE'
          : !canWrite(p, user, d)
            ? 'FORBIDDEN'
            : value < d.min || value > d.max
              ? 'LIMIT'
              : undefined
      yield {
        key,
        raw,
        value,
        unit: def.unit,
        type: def.type,
        before:
          before !== undefined && d
            ? { raw: before, value: physical(d, before), unit: d.unit, type: d.type }
            : undefined,
        target: d ? { min: d.min, max: d.max, unit: d.unit, type: d.type } : undefined,
        error,
        changed: raw !== before,
        regulated: regulated(def, from.meta[key]) || regulated(d, target.meta[key]),
      }
    }
  }
  return { scopeError, rows }
}
export type MergeResult = {
  patch: Raw
  conflicts: Record<string, [number | null, number | null, number | null]>
}
export function merge(base: Raw, a: Raw, b: Raw): MergeResult {
  const result: MergeResult = { patch: {}, conflicts: {} }
  for (const k of [
    ...new Set([...Object.keys(base), ...Object.keys(a), ...Object.keys(b)]),
  ].sort()) {
    const x = base[k],
      y = a[k],
      z = b[k]
    if (y !== z && y !== x && z !== x) {
      result.conflicts[k] = [x ?? null, y ?? null, z ?? null]
      continue
    }
    const value = y === x ? z : y
    if (value !== undefined) result.patch[k] = value
  }
  return result
}
export function inputs(p: Project, v: string, other: string): [Raw, Raw, Raw] {
  const a = head(p, v),
    b = head(p, other)
  const path = new Set(lineage(p, a.hash).map((r) => r.hash))
  const base = lineage(p, b.hash).find((r) => path.has(r.hash))
  check(base && v !== other && a.schema === b.schema && base.schema === a.schema, 'BASE')
  return [values(p, base.hash), values(p, a.hash), values(p, b.hash)]
}
export function preview(p: Project, v: string, other: string) {
  return merge(...inputs(p, v, other))
}
export const tip = (p: Project) => p.log.at(-1)?.hash ?? '0'.repeat(64)

function immutable<T>(x: T): T {
  if (x && typeof x === 'object' && !Object.isFrozen(x)) {
    for (const value of Object.values(x)) immutable(value)
    Object.freeze(x)
  }
  return x
}
type SchemaTarget = { kind: 'create'; v: string; xcu: string } | { kind: 'migrate'; v: string }
type ParsedImport = {
  input: string | SourceSet
  fields?: ReturnType<typeof readParameterImage>
  data: Schema
  changes: (previous: Schema) => SchemaDelta
}

// The only route for a pre-parsed schema is this closure. Neither a message nor
// a journal entry may supply its own parameter dictionary or classification.
export function prepareSchema(source: string) {
  return prepare(source, parseA2L(source))
}
export async function prepareIncludes(root: string, files: LocalSource[], module?: string) {
  check(files.length <= maxFiles, 'A2L_LIMIT')
  const images = files.filter((f) => /\.(hex|s19|s28|s37|mot|srec)$/i.test(f.path))
  check(images.length <= 1, 'LAYOUT_IMAGE')
  const entry = images[0]
  let input: LayoutImage
  if (entry) {
    check(entry.file.size <= 16_000_000, 'SIZE')
    const bytes = await entry.file.arrayBuffer()
    check(bytes.byteLength === entry.file.size, 'SIZE')
    let text: string
    try {
      text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
    } catch {
      throw Error('FORMAT')
    }
    input = { format: /\.hex$/i.test(entry.path) ? 'hex' : 's19', text }
  }
  const image = input && decode(input.text, input.format)
  const result = await openA2LSet(
    root,
    files.filter((f) => f !== entry),
    module,
    image,
  )
  if (result.kind === 'modules') return result
  return { kind: 'schema' as const, prepared: prepare(result.source, result.data, input, image) }
}
function boundFields(data: Schema, image?: ImageData) {
  if (!image) return
  check(data.records || data.formulas, 'LAYOUT_UNEXPECTED')
  const fields = readParameterImage(data, image)
  check(Object.keys(fields.patch).length === Object.keys(data.params).length, 'LAYOUT_INCOMPLETE')
  return fields
}
async function readSchema(input: string | SourceSet, layout?: LayoutImage) {
  const image = layout && decode(layout.text, layout.format)
  const resolved =
    typeof input === 'string'
      ? { kind: 'schema' as const, data: parseA2L(input, image) }
      : await openA2LSet(input.files[0]!.path, input.files, input.module, image)
  check(resolved.kind === 'schema', 'SCHEMA')
  return { data: resolved.data, fields: boundFields(resolved.data, image) }
}
function prepare(source: string | SourceSet, data: Schema, input?: LayoutImage, image?: ImageData) {
  const fields = boundFields(data, image)
  let cached: { previous: Schema; delta: SchemaDelta } | undefined
  function changes(previous: Schema) {
    if (cached?.previous === previous) return cached.delta
    const delta = immutable(diff(previous, data))
    if (Object.isFrozen(previous)) cached = { previous, delta }
    return delta
  }
  return {
    count: Object.keys(data.params).length,
    ...immutable(layoutSummary(data)),
    ...immutable(formulaPreview(data, fields?.patch)),
    provenance: data.provenance && immutable(data.provenance),
    changes,
    commit: (p: Project, target: SchemaTarget, user: User, note: string, at: string) =>
      execute(p, { ...target, source, ...(input ? { layoutImage: input } : {}) }, user, note, at, {
        input: source,
        data,
        fields,
        changes,
      }),
  }
}

export function apply(
  p: Project,
  input: Command,
  user: User,
  note: string,
  at: string,
): Promise<Project> {
  return execute(p, input, user, note, at)
}
async function execute(
  p: Project,
  input: Command,
  user: User,
  note: string,
  at: string,
  prepared?: ParsedImport,
  seriesParent?: string,
): Promise<Project> {
  check(typeof note === 'string' && note.trim() && note.length <= 2000, 'COMMENT')
  check(
    typeof at === 'string' && z.iso.datetime().safeParse(at).success && Object.hasOwn(roles, user),
    'VALIDATION',
  )
  validateInput(input)
  const parsed = command.safeParse(input)
  check(parsed.success, 'VALIDATION')
  const cmd = parsed.data,
    supervisor = user === 'admin' || user === 'pilot'
  if (prepared)
    check(
      (input.kind === 'create' || input.kind === 'migrate') && input.source === prepared.input,
      'SCHEMA',
    )
  const q = {
    ...p,
    variants: { ...p.variants },
    schemas: { ...p.schemas },
    revs: { ...p.revs },
    vehicles: { ...p.vehicles },
    components: { ...p.components },
  }
  let warning = false,
    changes: SchemaDelta | null = null,
    patch: Raw = {},
    newSchema: Schema | undefined
  const current = 'v' in cmd && cmd.kind !== 'create' ? head(p, cmd.v) : undefined
  const parent = current?.hash ?? null,
    meta = { ...current?.meta }
  let reserved = current?.reserved
  let makeRevision = false,
    otherPending = false
  let batch: ReturnType<typeof seriesPlan> | undefined
  let nextTask: ReturnType<typeof transition> | undefined
  // Bind image and schema in one revision. Replay re-reads both inputs from
  // the journal, never a caller-provided address map or parameter dictionary.
  if (cmd.kind === 'create' || cmd.kind === 'migrate') {
    check(supervisor, 'FORBIDDEN')
    if (cmd.kind === 'create') check(!p.variants[cmd.v], 'DUPLICATE')
    const { data, fields } = prepared ?? (await readSchema(cmd.source, cmd.layoutImage))
    check(!data.formulas?.blocked, 'FORMULA_READ_ONLY')
    newSchema = data
    reserved = fields?.reserved
    if (fields) {
      patch = fields.patch
      warning = Object.values(data.params).some((d) => regulated(d, meta[d.key]))
    }
  }
  switch (cmd.kind) {
    case 'createTask':
    case 'taskAction':
    case 'assignTask': {
      const previous = p.tasks[cmd.id]
      const group = cmd.kind === 'createTask' ? cmd.group : previous?.group
      check(group, 'UNKNOWN')
      nextTask = transition(previous, cmd, user, current!.hash, taskGroup(p, cmd.v, group))
      break
    }
    case 'rename':
      check(user === 'admin', 'FORBIDDEN')
      q.name = cmd.name
      break
    case 'grant':
      check(user === 'admin', 'FORBIDDEN')
      q.grants = { keys: cmd.keys, groups: cmd.groups }
      break
    case 'create':
      check(newSchema, 'SCHEMA')
      makeRevision = true
      break
    case 'branch':
      check(supervisor, 'FORBIDDEN')
      check(!p.variants[cmd.id], 'DUPLICATE')
      q.variants[cmd.id] = { xcu: p.variants[cmd.v]!.xcu, base: current!.hash, head: current!.hash }
      break
    case 'template':
    case 'capture': {
      check(supervisor, 'FORBIDDEN')
      const data = values(p, current!.hash)
      check(
        cmd.keys.length &&
          new Set(cmd.keys).size === cmd.keys.length &&
          cmd.keys.every((k) => data[k] !== undefined),
        'UNKNOWN',
      )
      if (cmd.kind === 'template') break
      q.components[cmd.id] = [
        ...(p.components[cmd.id] ?? []),
        { rev: current!.hash, keys: cmd.keys },
      ]
      break
    }
    case 'benchPolicy':
    case 'benchReport':
    case 'revokeBench':
      break
    case 'seriesRule': {
      check(user === 'authority', 'FORBIDDEN')
      const old = p.series?.[cmd.rule.id]
      const { xcu } = origin(p, cmd.rule)
      check(
        cmd.rule.version === (old?.rule.version ?? 0) + 1 &&
          (!old || (old.rule.component === cmd.rule.component && old.xcu === xcu)),
        'SERIES_VERSION',
      )
      break
    }
    case 'series': {
      check(cmd.expected === tip(p) && p.series?.[cmd.id]?.hash === cmd.rule, 'STALE')
      batch = seriesPlan(p, cmd.id, user, at.slice(0, 10))
      check(canonical(batch.cmd) === canonical(cmd), 'STALE')
      check(batch.ready, 'SERIES_BLOCKED')
      check(p.log.length + 1 + batch.summary.changed <= 50000, 'SIZE')
      break
    }
    case 'integration': {
      check(user === 'authority', 'FORBIDDEN')
      const { model, sha256 } = cmd.policy
      check((await sha(canonical(model))) === sha256, 'INTEGRATION_HASH')
      validateModel(model, p.integration?.model)
      q.integration = cmd.policy
      break
    }
    case 'vehicle': {
      check(user === 'pilot', 'FORBIDDEN')
      const day = at.slice(0, 10)
      const { members, ready } = composition(p, cmd.variants, cmd.baseline, day)
      check(!p.vehicles[cmd.id] && ready, 'VEHICLE')
      const integration = evaluateIntegration(p, members, cmd.observed, at.slice(0, 10))
      if (integration) {
        const failure = integration.checks.find((c) => c.reason !== 'OK')
        check(!failure, 'INTEGRATION:' + failure?.reason + ':' + failure?.rule)
        q.vehicleIntegrations = { ...p.vehicleIntegrations, [cmd.id]: integration }
      }
      const receipts: Record<string, Receipt> = {}
      for (const v of cmd.variants) {
        const status = benchStatus(p, v, day)
        if (status?.receipt) receipts[status.xcu] = status.receipt
      }
      if (Object.keys(receipts).length) q.vehicleBench = { ...p.vehicleBench, [cmd.id]: receipts }
      q.vehicles[cmd.id] = members
      break
    }
    case 'approve':
    case 'reject':
      check(user === 'authority', 'FORBIDDEN')
      check(!p.rejections?.[current!.hash], 'REVIEW_REJECTED')
      check(
        current!.pending &&
          !p.approved.includes(current!.hash) &&
          !p.released.includes(current!.hash),
        'REVIEW_REQUIRED',
      )
      if (cmd.kind === 'approve') q.approved = [...p.approved, current!.hash]
      break
    case 'release': {
      check(user === 'pilot', 'FORBIDDEN')
      check(!p.rejections?.[current!.hash], 'REVIEW_REJECTED')
      check(benchAllows(p, cmd.v, at.slice(0, 10)), 'BENCH_REQUIRED')
      check(!p.released.includes(current!.hash), 'RELEASED')
      const flags = Object.values(inspect(p, cmd.v).findings)
      check(!flags.some((items) => items.includes('MISSING')), 'INCOMPLETE')
      check(!current!.pending || p.approved.includes(current!.hash), 'REVIEW_REQUIRED')
      check(!flags.length, 'OUTLIER')
      q.released = [...p.released, current!.hash]
      break
    }
    case 'migrate': {
      const s = schema(p, current!)
      check(newSchema, 'SCHEMA')
      check(
        s.source !== newSchema.source ||
          !sameDescriptor(s.records, newSchema.records) ||
          canonical(s.provenance ?? null) !== canonical(newSchema.provenance ?? null),
        'NO_CHANGE',
      )
      changes = prepared ? prepared.changes(s) : diff(s, newSchema)
      for (const k of new Set([...Object.keys(s.params), ...Object.keys(newSchema.params)])) {
        if (regulated(s.params[k], meta[k]) || regulated(newSchema.params[k], meta[k]))
          warning = true
        if (!newSchema.params[k]) delete meta[k]
      }
      makeRevision = true
      break
    }
    case 'metadata': {
      check(supervisor, 'FORBIDDEN')
      const param = schema(p, current!).params[cmd.key]
      check(param, 'UNKNOWN')
      check(!meta[cmd.key] || canonical(meta[cmd.key]) !== canonical(cmd), 'NO_CHANGE')
      warning = regulated(param, meta[cmd.key]) || regulated(param, cmd)
      meta[cmd.key] = cmd
      makeRevision = true
      break
    }
    case 'merge':
    case 'write':
    case 'cdf':
    case 'applyTemplate':
    case 'use': {
      const s = schema(p, current!),
        base = values(p, current!.hash)
      let proposed: Raw = {}
      let reservedChanged = false
      if (cmd.kind === 'write' && cmd.reserved) {
        // Only a confirmed word import can introduce bits outside calibration scope.
        // Never change such bits by editing a value or merging another branch.
        composeFields(s, cmd.patch, cmd.reserved)
        for (const [key, bits] of Object.entries(cmd.reserved)) {
          check(reserved?.[key] === undefined || reserved[key] === bits, 'MASK_MISMATCH')
          if (reserved?.[key] === undefined) reservedChanged = true
        }
        if (reservedChanged) reserved = { ...reserved, ...cmd.reserved }
      }
      let metadataChanged = false
      if (cmd.kind === 'cdf') {
        check(supervisor, 'FORBIDDEN')
        ensureMetadata(meta, cmd.annotations)
        const doc = await cdfDocument(s, p.variants[cmd.v]!.xcu, cmd.patch, cmd.annotations)
        check((await sha(doc)) === cmd.fileSha256, 'CDF')
        for (const [key, data] of Object.entries(cmd.annotations)) {
          const before = meta[key]
          if (
            before &&
            before.label === data.label &&
            canonical(before.attributes) === canonical(data.attributes)
          )
            continue
          const next: Metadata = { kind: 'metadata', key, v: cmd.v, ...data }
          warning ||= regulated(s.params[key], before) || regulated(s.params[key], next)
          meta[key] = next
          metadataChanged = true
        }
      }
      if (cmd.kind === 'merge') {
        const result = preview(p, cmd.v, cmd.other)
        const conflicts = Object.keys(result.conflicts)
        check(user === 'pilot' || (!conflicts.length && user === 'admin'), 'FORBIDDEN')
        check(
          canonical(conflicts.sort()) === canonical(Object.keys(cmd.choices).sort()),
          'CONFLICT',
        )
        proposed = result.patch
        for (const k of conflicts) {
          const x = result.conflicts[k]![cmd.choices[k] === 'A' ? 1 : 2]
          check(x !== null, 'CONFLICT')
          proposed[k] = x
        }
        const other = head(p, cmd.other)
        otherPending = other.pending && !p.released.includes(other.hash)
        for (const key of Object.keys(proposed))
          if (proposed[key] !== base[key] && regulated(s.params[key], other.meta[key]))
            warning = true
      } else if (cmd.kind === 'applyTemplate') {
        const t = getTemplate(p, cmd.id, cmd.version)
        check(t.hash === cmd.template, 'STALE')
        const plan = templatePlan(p, cmd.v, t, user, base)
        if (plan.scopeError) throw Error(plan.scopeError)
        for (const row of plan.rows()) {
          if (row.error) throw Error(row.error)
          if (!row.changed) continue
          proposed[row.key] = row.raw
          if (row.regulated) warning = true
        }
      } else if (cmd.kind === 'use') {
        check(cmd.series === seriesParent, 'SERIES_INCOMPLETE')
        const c = p.components[cmd.id]?.[cmd.version - 1]
        check(c, 'UNKNOWN')
        const from = p.revs[c.rev]!,
          data = values(p, c.rev)
        for (const k of c.keys) {
          const old = schema(p, from).params[k]
          check(compatible(old, s.params[k]), 'TYPE')
          if (regulated(old, from.meta[k]) && base[k] !== data[k]) warning = true
          proposed[k] = data[k]!
        }
      } else proposed = cmd.patch
      for (const k of Object.keys(proposed).sort()) {
        const def = s.params[k]
        check(def, 'UNKNOWN')
        check(canWrite(p, user, def), 'FORBIDDEN')
        const x = proposed[k]!
        packValue(def, x)
        if (x === base[k]) continue
        patch[k] = x === 0 ? 0 : x
        if (regulated(def, meta[k])) warning = true
      }
      check(
        metadataChanged ||
          reservedChanged ||
          Object.keys(patch).length ||
          (cmd.kind === 'merge' && Object.keys(cmd.choices).length),
        'NO_CHANGE',
      )
      // Keep complete input fields with the reserved bits for deterministic replay.
      if (cmd.kind === 'write' && !cmd.reserved) cmd.patch = patch
      makeRevision = true
      break
    }
  }
  const body = { prev: tip(p), parent, at, user, note: note.trim(), cmd, warning, changes }
  const hash = await sha(canonical(body))
  q.log = [...p.log, { ...body, hash }]
  if (cmd.kind === 'reject') {
    // All branches at this exact revision share the decision. A new revision inherits the review duty.
    q.rejections = { ...p.rejections, [current!.hash]: { hash, at, note: body.note } }
  }
  if (cmd.kind === 'benchPolicy' || cmd.kind === 'benchReport' || cmd.kind === 'revokeBench') {
    q.bench = await register(p, cmd, user, at.slice(0, 10), hash)
  }
  if (cmd.kind === 'seriesRule') {
    const { xcu, c } = origin(p, cmd.rule)
    q.series = {
      ...p.series,
      [cmd.rule.id]: { rule: cmd.rule, hash, note: body.note, source: c.rev, xcu },
    }
  }
  if (cmd.kind === 'series' && batch) {
    // One header and one standard revision per changed branch, exposed only together.
    const rule = p.series![cmd.id]!.rule
    let next = immutable(q)
    for (const row of batch.rows)
      if (row.changed) {
        next = await execute(
          next,
          {
            kind: 'use',
            v: row.v,
            id: rule.component,
            version: rule.componentVersion,
            series: hash,
          },
          user,
          note,
          at,
          undefined,
          hash,
        )
      }
    return next
  }
  if (nextTask) {
    q.tasks = {
      ...p.tasks,
      [nextTask.id]: {
        ...nextTask,
        created: p.tasks[nextTask.id]?.created ?? hash,
        hash,
        user,
        at,
        note: body.note,
      },
    }
  }
  if (cmd.kind === 'template') {
    const { id, v, scope, keys } = cmd,
      versions = p.templates[id] ?? []
    const entry: TemplateVersion = {
      id,
      v,
      scope,
      keys,
      version: versions.length + 1,
      rev: current!.hash,
      hash,
      at,
      user,
      note: body.note,
    }
    q.templates = { ...p.templates, [id]: [...versions, entry] }
  }
  if (makeRevision && 'v' in cmd) {
    const pending =
      warning || otherPending || (!!current?.pending && !p.released.includes(current.hash))
    if (newSchema) q.schemas[hash] = newSchema
    q.revs[hash] = {
      hash,
      parent,
      v: cmd.v,
      schema: newSchema ? hash : current!.schema,
      ...(reserved ? { reserved } : {}),
      patch,
      meta,
      pending,
    }
    q.variants[cmd.v] =
      cmd.kind === 'create'
        ? { xcu: cmd.xcu, base: null, head: hash }
        : { ...p.variants[cmd.v]!, head: hash }
  }
  return immutable(q)
}
export async function replay(events: Event[]) {
  check(Array.isArray(events) && events.length <= 50000, 'VALIDATION')
  let p = empty()
  for (let i = 0; i < events.length; i++) {
    const e = events[i]!
    validateInput(e)
    const { hash, ...body } = e
    check(e.prev === tip(p) && hash === (await sha(canonical(body))), 'HASH')
    p = await apply(p, e.cmd, e.user, e.note, e.at)
    check(hash === p.log[i]?.hash, 'HASH')
    // Regenerate the whole group. Never accept a cut or edited series prefix.
    while (i + 1 < p.log.length) {
      i++
      check(i < events.length, 'SERIES_INCOMPLETE')
      validateInput(events[i])
      check(canonical(events[i]) === canonical(p.log[i]), 'SERIES_INCOMPLETE')
    }
  }
  return p
}
