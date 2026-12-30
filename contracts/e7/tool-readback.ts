import { z } from 'zod'
import { decodeDocument, maxBytes } from '../json'
import { canonical, sha } from '../../src/digest'
import { cdfDocument } from '../../src/cdf'
import {
  axisKey,
  axisValue,
  decode,
  expandedModule,
  indices,
  parseA2L,
  physical,
  readImage,
  safe,
  verbalText,
} from '../../src/formats'

export { maxBytes }
const id = z
  .string()
  .max(128)
  .regex(/^[A-Za-z0-9][A-Za-z0-9_.-]*$/)
const label = z
  .string()
  .min(1)
  .max(128)
  .regex(/^[^\x00-\x1f\x7f]+$/u)
  .refine((v) => v === v.trim())
const digest = z.string().regex(/^[0-9a-f]{64}$/)
const time = z.iso.datetime({ precision: 0 })
const context = {
  run: id,
  project: id,
  scope: id,
  module: id,
  xcu: id.refine(safe),
  tool: z.strictObject({
    name: z.enum(['LAB', 'INCA', 'CANape']),
    version: z
      .string()
      .max(64)
      .regex(/^\d+(?:\.\d+){1,3}(?:[-+ ][A-Za-z0-9._-]+)?$/),
    configuration: id,
  }),
}
const mapping = z.strictObject({
  key: z.string().refine(safe),
  target: label,
  quality: z.enum(['checked', 'critical', 'draft']),
  attributes: z.record(z.string().max(64).refine(safe), z.string().max(250)),
})
const limit = 512
export const planSchema = z.strictObject({
  format: z.literal('solve-et-calibra/readback-plan/1'),
  ...context,
  preparedBy: id,
  frozenAt: time,
  imageFormat: z.enum(['hex', 's19']),
  a2lSha256: digest,
  imageSha256: digest,
  handoffSha256: digest,
  cells: z.array(mapping).min(1).max(limit),
})
export const receiptSchema = z.strictObject({
  format: z.literal('solve-et-calibra/readback-receipt/1'),
  ...context,
  readBy: id,
  readAt: time,
  method: z.literal('separate-export'),
  planSha256: digest,
  handoffSha256: digest,
  captureSha256: digest,
})
// Numeric readings are exact strings. A decimal that rounds to the same
// JavaScript number must never hide an actual difference in the capture.
const value = z.string().min(1).max(256)
const unit = z.string().max(64)
const cell = mapping.extend({
  address: z.int().min(0).max(0xffffffff),
  raw: value,
  physical: value,
  unit,
  indices: z.array(z.int().nonnegative()).max(5),
  axes: z.array(z.strictObject({ input: label, ref: label.nullable(), unit, value })).max(5),
})
export const captureSchema = z.strictObject({
  format: z.literal('solve-et-calibra/readback-values/1'),
  run: id,
  planSha256: digest,
  values: z.array(cell).min(1).max(limit),
})
export type Plan = z.infer<typeof planSchema>
type Cell = z.infer<typeof cell>
export type Inputs = [
  pin: Uint8Array,
  plan: Uint8Array,
  a2l: Uint8Array,
  image: Uint8Array,
  handoff: Uint8Array,
  receipt: Uint8Array,
  capture: Uint8Array,
]
const checks = {
  key: 'MAPPING',
  target: 'MAPPING',
  address: 'ADDRESS',
  raw: 'RAW',
  indices: 'AXES',
  axes: 'AXES',
  unit: 'UNIT',
  physical: 'PHYSICAL',
  quality: 'QUALITY',
  attributes: 'METADATA',
} as const satisfies Record<keyof Cell, string>
type Code =
  | (typeof checks)[keyof Cell]
  | 'INPUT'
  | 'PIN'
  | 'ORIGINAL'
  | 'RECEIPT'
  | 'BINDING'
  | 'SOURCE'
  | 'SCOPE'
  | 'HANDOFF'
  | 'ECHO'
  | 'MISSING'
  | 'DUPLICATE'
  | 'EXTRA'
type Issue = { code: Code; field: string; position?: number }
type Row = { key: string; expected: Cell; observed?: Cell; issue?: Issue }
const parts = ['plan', 'a2l', 'image', 'handoff', 'receipt', 'capture'] as const
type Report = {
  profile: 'E7.1a/1'
  ok: boolean
  fieldAcceptance: 'open'
  checked: number
  total: number
  hashes: Partial<Record<(typeof parts)[number], string>>
  issue?: Issue
}
export type Inspection = { report: Report; rows: Row[]; plan?: Plan }

// The handoff is never used to fill in observations. Rebuild it on the
// sending side from a complete, separate parameter image and the frozen plan.
async function reconstruct(plan: Plan, a2l: string, image: string, handoff: string) {
  const mod = expandedModule(a2l, plan.module)
  if (mod.kind !== 'selected' || mod.parameters.some((p) => p.role === 'unsupported'))
    return 'SOURCE'
  const data = decode(image, plan.imageFormat)
  const schema = parseA2L(mod.source, data)
  const raw = readImage(schema, data)
  if (
    schema.name !== plan.module ||
    Object.keys(schema.params).length !== plan.cells.length ||
    Object.keys(raw).length !== plan.cells.length
  )
    return 'SCOPE'
  const keys = new Set<string>(),
    targets = new Set<string>()
  const rows: Row[] = []
  for (const m of plan.cells) {
    if (keys.has(m.key) || targets.has(m.target) || !Object.hasOwn(raw, m.key)) return 'SCOPE'
    keys.add(m.key)
    targets.add(m.target)
    const p = schema.params[m.key]!,
      x = raw[m.key]!
    const pos = p.grid ? indices(p.grid, p.index!) : []
    const axes =
      p.grid?.axes.map((a, i) => ({
        input: a.input,
        ref: a.kind === 'FIX_AXIS' ? null : axisKey(a, pos[i]!),
        unit: a.unit,
        value: String(axisValue(a, pos[i]!, raw)),
      })) ?? []
    const display = p.table?.mode === 'TAB_VERB' ? verbalText(p, x) : String(physical(p, x))
    rows.push({
      key: m.key,
      expected: {
        ...m,
        address: p.addr,
        raw: String(x),
        physical: display,
        unit: p.unit,
        indices: pos,
        axes,
      },
    })
  }
  const meta = Object.fromEntries(
    plan.cells.map((m) => [m.key, { label: m.quality, attributes: m.attributes }]),
  )
  if ((await cdfDocument(schema, plan.xcu, raw, meta)) !== handoff) return 'HANDOFF'
  return rows
}

const text = (bytes: Uint8Array) =>
  new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
function echo(input: unknown) {
  return (
    !!input &&
    typeof input === 'object' &&
    (Object.hasOwn(input, 'sec-data') || Object.hasOwn(input, 'cells'))
  )
}

export async function inspectReadback(...files: Inputs): Promise<Inspection> {
  const report: Report = {
    profile: 'E7.1a/1',
    ok: false,
    fieldAcceptance: 'open',
    checked: 0,
    total: 0,
    hashes: {},
  }
  const result: Inspection = { report, rows: [] }
  function fail(code: Code, field: string) {
    report.issue = { code, field }
    return result
  }
  if (
    files.length !== 7 ||
    files.some((b) => !(b instanceof Uint8Array) || !b.length || b.length > maxBytes)
  )
    return fail('INPUT', 'bytes')
  const [pin, definition, a2l, image, handoff, record, capture] = files.map((b) =>
    Uint8Array.from(b),
  ) as Inputs
  const hashes = report.hashes
  const digests = await Promise.all([definition, a2l, image, handoff, record, capture].map(sha))
  parts.forEach((key, i) => {
    hashes[key] = digests[i]!
  })
  let frozen = ''
  try {
    frozen = text(pin).replace(/\r?\n$/, '')
  } catch {
    return fail('INPUT', 'pin')
  }
  if (frozen !== hashes.plan) return fail('PIN', 'planSha256')
  const parsed = planSchema.safeParse(decodeDocument(definition).value)
  if (!parsed.success) return fail('INPUT', 'plan')
  const plan = parsed.data
  result.plan = plan
  report.total = plan.cells.length
  for (const part of ['a2l', 'image', 'handoff'] as const) {
    if (hashes[part] !== plan[`${part}Sha256` as const]) return fail('ORIGINAL', part)
  }
  if (hashes.handoff === hashes.capture) return fail('ECHO', 'capture')
  const receipt = receiptSchema.safeParse(decodeDocument(record).value)
  if (!receipt.success) return fail('RECEIPT', 'receipt')
  const r = receipt.data
  for (const k of Object.keys(context) as (keyof typeof context)[]) {
    if (canonical(plan[k]) !== canonical(r[k])) return fail('BINDING', k)
  }
  for (const part of ['plan', 'handoff', 'capture'] as const) {
    if (hashes[part] !== r[`${part}Sha256` as const]) return fail('BINDING', part)
  }
  if (r.readBy.toLowerCase() === plan.preparedBy.toLowerCase()) return fail('RECEIPT', 'readBy')
  if (r.readAt <= plan.frozenAt) return fail('RECEIPT', 'readAt')
  let expected: Awaited<ReturnType<typeof reconstruct>>
  try {
    expected = await reconstruct(plan, text(a2l), text(image), text(handoff))
  } catch {
    return fail('SOURCE', 'module')
  }
  if (typeof expected === 'string')
    return fail(expected, expected === 'HANDOFF' ? 'handoff' : 'module')
  const doc = decodeDocument(capture)
  if (echo(doc.value)) return fail('ECHO', 'capture')
  if (doc.error) {
    try {
      if (text(capture).includes('<?sec-data')) return fail('ECHO', 'capture')
    } catch {
      /* invalid UTF-8 */
    }
    return fail('INPUT', 'capture')
  }
  const observed = captureSchema.safeParse(doc.value)
  if (!observed.success) {
    if (observed.error.issues.some((e) => e.path.at(-1) === 'raw')) return fail('RAW', 'raw')
    return fail('INPUT', 'capture')
  }
  // A fresh receipt alone cannot reassign an old capture to another trial.
  if (observed.data.run !== plan.run || observed.data.planSha256 !== hashes.plan)
    return fail('BINDING', 'capture')
  const keys = new Set(plan.cells.map((c) => c.key)),
    byKey = new Map<string, Cell>(),
    targets = new Set<string>()
  for (const item of observed.data.values) {
    if (!keys.has(item.key)) return fail('EXTRA', 'key')
    if (byKey.has(item.key)) return fail('DUPLICATE', 'key')
    if (targets.has(item.target)) return fail('DUPLICATE', 'target')
    byKey.set(item.key, item)
    targets.add(item.target)
  }
  result.rows = expected
  for (const [index, row] of expected.entries()) {
    const item = byKey.get(row.key)
    if (!item) row.issue = { code: 'MISSING', field: 'key', position: index + 1 }
    else {
      row.observed = item
      for (const field of Object.keys(checks) as (keyof Cell)[]) {
        if (canonical(row.expected[field]) !== canonical(item[field])) {
          row.issue = { code: checks[field], field, position: index + 1 }
          break
        }
      }
    }
    if (row.issue) report.issue ??= row.issue
    else report.checked++
  }
  report.ok = !report.issue && report.checked === report.total
  return result
}
export async function readToolReadback(...files: Inputs) {
  return (await inspectReadback(...files)).report
}
