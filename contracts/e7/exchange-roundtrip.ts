import { z } from 'zod'
import definition from '../../examples/e4/bench.a2l?raw'
import { readCDF } from '../../src/cdf'
import { sha, canonical } from '../../src/digest'
import {
  parseA2L,
  indices,
  axisValue,
  physical,
  verbalText,
  type Raw,
  type Schema,
} from '../../src/formats'
import { decodeDocument, maxBytes } from '../json'
import profile from './bench-map.json'
export { maxBytes } from '../json'

const name = z.string().min(1).max(128)
const digest = z.string().regex(/^[0-9a-f]{64}$/)
const numbers = z.array(z.int().nonnegative()).max(5)
const axis = z.strictObject({
  kind: name,
  input: name,
  ref: name.nullable(),
  unit: z.string().max(64),
  value: z.number(),
})
const element = z.strictObject({
  key: name,
  target: name,
  kind: name,
  type: name,
  byteOrder: name,
  address: z.int().nonnegative(),
  raw: z.number(),
  unit: z.string().max(64),
  physical: z.union([z.number(), name]),
  factor: z.number(),
  offset: z.number(),
  layout: name,
  dimensions: numbers,
  indices: numbers,
  axes: z.array(axis).max(5),
  table: z
    .strictObject({
      ranges: z.array(z.tuple([z.int(), z.int(), name])).max(32),
      fallback: name.nullable(),
    })
    .nullable(),
})
const envelope = z.strictObject({
  format: name,
  mapping: name,
  xcu: name,
  a2lSha256: digest,
  handoffSha256: digest,
  elements: z.array(z.unknown()).max(128),
})
export type Cell = z.infer<typeof element>
export const observationSchema = envelope.extend({ elements: z.array(element).max(128) })
export type Observation = z.infer<typeof observationSchema>
type IssueCode =
  | 'INPUT'
  | 'HANDOFF'
  | 'VERSION'
  | 'BINDING'
  | 'SCHEMA'
  | 'MISSING'
  | 'EXTRA'
  | 'DUPLICATE'
  | 'MAPPING'
  | 'TYPE'
  | 'ADDRESS'
  | 'RAW'
  | 'UNIT'
  | 'AXES'
  | 'SCALE'
  | 'PHYSICAL'
  | 'VERBAL'
type Issue = { code: IssueCode; field: string; key?: string }
type Report = {
  ok: boolean
  mapping: string
  checked: number
  total: number
  handoffSha256: string
  returnSha256: string
  issue?: Issue
}
export type Comparison = { report: Report; expected: Cell[] }

// Reconstruct the expected meaning from the actual E4 handoff and its pinned
// A2L. The return file supplies neither the key set nor the mapping.
function expectedCells(schema: Schema, raw: Raw): Cell[] {
  const targets: Record<string, string> = profile.targets
  const params = Object.values(schema.params).sort((a, b) => a.addr - b.addr)
  if (
    params.length !== Object.keys(targets).length ||
    new Set(Object.values(targets)).size !== params.length
  )
    throw Error('mapping')
  return params.map((p) => {
    const target = targets[p.key],
      value = raw[p.key]
    if (!target || value === undefined) throw Error('mapping')
    const grid = p.grid
    const location = grid ? indices(grid, p.index!) : []
    const table = p.table?.mode === 'TAB_VERB' ? p.table : null
    return {
      key: p.key,
      target,
      kind: grid?.kind ?? 'VALUE',
      type: p.type,
      byteOrder: p.size === 1 ? 'BYTE' : p.little ? 'LE' : 'BE',
      address: p.addr,
      raw: value,
      unit: p.unit,
      physical: table ? verbalText(p, value) : physical(p, value),
      factor: p.factor,
      offset: p.offset,
      layout: grid?.layout ?? 'SCALAR',
      dimensions: grid?.dimensions ?? [],
      indices: location,
      axes:
        grid?.axes.map((a, i) => ({
          kind: a.kind,
          input: a.input,
          ref: a.kind === 'COM_AXIS' ? a.ref : null,
          unit: a.unit,
          value: axisValue(a, location[i]!, raw)!,
        })) ?? [],
      table: table ? { ranges: table.ranges, fallback: table.fallback ?? null } : null,
    }
  })
}

const checks = {
  key: 'MAPPING',
  target: 'MAPPING',
  kind: 'TYPE',
  type: 'TYPE',
  byteOrder: 'TYPE',
  address: 'ADDRESS',
  raw: 'RAW',
  unit: 'UNIT',
  factor: 'SCALE',
  offset: 'SCALE',
  layout: 'AXES',
  dimensions: 'AXES',
  indices: 'AXES',
  axes: 'AXES',
  table: 'VERBAL',
  physical: 'PHYSICAL',
} as const satisfies Record<keyof Cell, IssueCode>

export async function inspectRoundtrip(
  handoff: Uint8Array,
  returned: Uint8Array,
): Promise<Comparison> {
  const total = Object.keys(profile.targets).length
  const hash = (file: Uint8Array) => (file.length <= maxBytes ? sha(file) : '')
  const [handoffSha256, returnSha256] = await Promise.all([hash(handoff), hash(returned)])
  let expected: Cell[] = []
  let checked = 0
  function finish(issue?: Issue): Comparison {
    return {
      report: {
        ok: !issue,
        mapping: profile.version,
        total,
        checked,
        handoffSha256,
        returnSha256,
        ...(issue ? { issue } : {}),
      },
      expected,
    }
  }
  // Diagnostics only use fixed fields and keys from the trusted E4 schema.
  const fail = (code: IssueCode, field: string, key?: string) =>
    finish({ code, field, ...(key ? { key } : {}) })
  if (!handoff.length || !handoffSha256 || !returnSha256) return fail('INPUT', 'bytes')
  if (handoffSha256 !== profile.handoffSha256) return fail('HANDOFF', 'handoffSha256')
  const schema = parseA2L(definition)
  if ((await sha(definition)) !== profile.a2lSha256) return fail('HANDOFF', 'a2lSha256')
  const source = await readCDF(new TextDecoder().decode(handoff), schema, profile.xcu, {})
  expected = expectedCells(schema, source.patch)

  const decoded = decodeDocument(returned)
  if (decoded.error) return fail('INPUT', decoded.error)
  const parsed = envelope.safeParse(decoded.value)
  if (!parsed.success) return fail('INPUT', 'envelope')
  const doc = parsed.data
  if (doc.format !== 'solve-et-calibra/bench-return/1') return fail('VERSION', 'format')
  if (doc.mapping !== profile.version) return fail('VERSION', 'mapping')
  for (const field of ['xcu', 'a2lSha256', 'handoffSha256'] as const) {
    if (doc[field] !== profile[field]) return fail('BINDING', field)
  }
  const byKey = new Map<string, Cell>(),
    targets = new Set<string>()
  for (const entry of doc.elements) {
    const row = element.safeParse(entry)
    if (!row.success) return fail('SCHEMA', 'elements')
    const cell = row.data
    if (!Object.hasOwn(profile.targets, cell.key)) return fail('EXTRA', 'key')
    if (byKey.has(cell.key)) return fail('DUPLICATE', 'key', cell.key)
    if (targets.has(cell.target)) return fail('DUPLICATE', 'target', cell.key)
    byKey.set(cell.key, cell)
    targets.add(cell.target)
  }
  for (const cell of expected) if (!byKey.has(cell.key)) return fail('MISSING', 'key', cell.key)
  for (const cell of expected) {
    const actual = byKey.get(cell.key)!
    for (const field of Object.keys(checks) as (keyof Cell)[]) {
      if (canonical(cell[field]) === canonical(actual[field])) continue
      const code = field === 'physical' && cell.table ? 'VERBAL' : checks[field]
      return fail(code, field, cell.key)
    }
    checked++
  }
  return finish()
}
export async function readRoundtrip(handoff: Uint8Array, returned: Uint8Array) {
  return (await inspectRoundtrip(handoff, returned)).report
}
