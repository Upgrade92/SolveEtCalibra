import { z } from 'zod'
import { decodeDocument, maxBytes } from '../json'
import { canonical, sha } from '../../src/digest'
import { safe } from '../../src/formats'
import { inspectFullImage } from '../../src/partial-image'
import { planSchema } from './tool-readback'

const MiB = 1024 * 1024
const id = planSchema.shape.run
const hash = planSchema.shape.a2lSha256
const address = z.int().min(0).max(0xffffffff)
const key = z.string().max(128).refine(safe)
const value = z.string().min(1).max(512)
const unit = z.string().max(128)
const context = {
  run: id,
  project: id,
  scope: id,
  xcu: id,
  module: id,
  target: id,
  revision: id,
  tool: planSchema.shape.tool,
  a2lSha256: hash,
  mapSha256: hash,
  base: address,
  imageFormat: z.enum(['hex', 's19', 'bin']),
  imageBytes: z
    .int()
    .min(1)
    .max(96 * MiB),
  imageBlocks: z.array(hash).min(1).max(96),
}
const point = z.strictObject({
  key,
  address,
  size: z.union([z.literal(1), z.literal(2), z.literal(4), z.literal(8)]),
  bitMask: z
    .string()
    .regex(/^0x[0-9A-F]{2,16}$/)
    .nullable(),
  unit,
  indices: z.array(z.int().nonnegative()).max(5),
  axes: z
    .array(z.strictObject({ input: z.string().min(1).max(128), ref: key.nullable(), value, unit }))
    .max(5),
})
const observed = point.extend({ raw: value, physical: value })
const collected = { readBy: id, readAt: planSchema.shape.frozenAt, planSha256: hash }
export const imagePlan = z.strictObject({
  format: z.literal('solve-et-calibra/image-plan/1'),
  ...context,
  preparedBy: id,
  frozenAt: planSchema.shape.frozenAt,
  cells: z.array(point).min(1).max(512),
})
export const imageCapture = z.strictObject({
  format: z.literal('solve-et-calibra/image-capture/1'),
  ...context,
  ...collected,
  values: z.array(observed).min(1).max(512),
})
export const imageReceipt = z.strictObject({
  format: z.literal('solve-et-calibra/image-receipt/1'),
  run: id,
  ...collected,
  method: z.literal('separate-export'),
  captureSha256: hash,
})
export type ImagePlan = z.infer<typeof imagePlan>
export type ImageCapture = z.infer<typeof imageCapture>
export type ImageReceipt = z.infer<typeof imageReceipt>
export type ImageTrial = Record<
  'pin' | 'plan' | 'a2l' | 'map' | 'image' | 'receipt' | 'capture',
  File
>
type Reading = z.infer<typeof observed>
type Field = Exclude<keyof Reading, 'key'> | 'missing'
type Code =
  | 'INPUT'
  | 'PIN'
  | 'BINDING'
  | 'RECEIPT'
  | 'ECHO'
  | 'SOURCE'
  | 'SCOPE'
  | 'ORIGINAL'
  | 'DUPLICATE'
  | 'EXTRA'
  | 'DIFFERENCE'
type Issue = {
  code: Code
  field:
    | Field
    | keyof typeof context
    | keyof typeof collected
    | 'plan'
    | 'capture'
    | 'receipt'
    | 'key'
    | 'image'
    | 'captureSha256'
    | 'files'
}
export type ImageCheck = {
  profile: 'E7.1b/1'
  ok: boolean
  fieldAcceptance: 'open'
  total: number
  checked: number
  differences: { field: Field; count: number }[]
  issue?: Issue
}

// Fixed-size blocks bind the exact source file, including header, gaps in
// record numbering, foreign bytes and line endings, with bounded memory.
async function matchesFile(plan: ImagePlan, file: File) {
  const count = Math.ceil(file.size / MiB)
  if (
    file.size !== plan.imageBytes ||
    plan.imageBlocks.length !== count ||
    (plan.imageFormat === 'bin' && file.size > 32 * MiB)
  )
    return false
  for (let i = 0; i < count; i++) {
    const bytes = new Uint8Array(await file.slice(i * MiB, (i + 1) * MiB).arrayBuffer())
    if (
      bytes.length !== Math.min(MiB, file.size - i * MiB) ||
      (await sha(bytes)) !== plan.imageBlocks[i]
    )
      return false
  }
  return true
}

async function small(file: File, max = maxBytes) {
  if (!(file instanceof File) || file.size < 1 || file.size > max) throw Error()
  const data = new Uint8Array(await file.arrayBuffer())
  if (data.length !== file.size) throw Error()
  return data
}

const fields = Object.keys(observed.shape).filter((k) => k !== 'key') as Exclude<
  keyof Reading,
  'key'
>[]
const keys = <T extends object>(obj: T) => Object.keys(obj) as (keyof T)[]
const equal = (a: unknown, b: unknown) => canonical(a) === canonical(b)

// No filenames, free-form errors, cell names, values, identities or digests
// cross the reporting boundary, even for an invalid or unreadable file.
export async function checkImageReadback(input: ImageTrial): Promise<ImageCheck> {
  const result: ImageCheck = {
    profile: 'E7.1b/1',
    fieldAcceptance: 'open',
    ok: false,
    total: 0,
    checked: 0,
    differences: [],
  }
  function stop(code: Code, field: Issue['field']) {
    result.issue = { code, field }
    return result
  }
  try {
    const { pin, plan, a2l, map, image, receipt, capture } = input
    if (
      Object.keys(input).length !== 7 ||
      ![pin, plan, a2l, map, image, receipt, capture].every((f) => f instanceof File)
    )
      return stop('INPUT', 'files')
    const frozen = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })
      .decode(await small(pin, 66))
      .replace(/\r?\n$/, '')
    const source = await small(plan)
    const planSha256 = await sha(source)
    if (frozen !== planSha256) return stop('PIN', 'planSha256')
    const parsed = imagePlan.safeParse(decodeDocument(source).value)
    if (!parsed.success) return stop('INPUT', 'plan')
    const p = parsed.data
    result.total = p.cells.length
    const receiptDoc = imageReceipt.safeParse(decodeDocument(await small(receipt)).value)
    if (!receiptDoc.success) return stop('INPUT', 'receipt')
    const r = receiptDoc.data
    if (r.run !== p.run) return stop('BINDING', 'run')
    if (r.planSha256 !== planSha256) return stop('BINDING', 'planSha256')
    if (r.readBy.toLowerCase() === p.preparedBy.toLowerCase()) return stop('RECEIPT', 'readBy')
    if (r.readAt <= p.frozenAt) return stop('RECEIPT', 'readAt')
    const data = await small(capture)
    if ((await sha(data)) !== r.captureSha256) return stop('BINDING', 'captureSha256')
    const doc = decodeDocument(data).value
    if (
      doc &&
      typeof doc === 'object' &&
      (Object.hasOwn(doc, 'cells') ||
        Object.hasOwn(doc, 'segments') ||
        Object.hasOwn(doc, 'sec-data'))
    )
      return stop('ECHO', 'capture')
    const read = imageCapture.safeParse(doc)
    if (!read.success) return stop('INPUT', 'capture')
    const c = read.data
    for (const k of keys(collected)) if (c[k] !== r[k]) return stop('BINDING', k)
    for (const k of keys(context)) if (!equal(c[k], p[k])) return stop('BINDING', k)
    if (!(await matchesFile(p, image))) return stop('ORIGINAL', 'image')
    const inspection = await inspectFullImage({
      image,
      map,
      a2l,
      confirmation: { target: p.target, base: String(p.base), mapSha256: p.mapSha256 },
    }).catch(() => undefined)
    if (!inspection) return stop('SOURCE', 'image')
    const { report, pointFor } = inspection
    if (report.format !== p.imageFormat) return stop('ORIGINAL', 'imageFormat')
    if (report.module !== p.module) return stop('ORIGINAL', 'module')
    if (report.a2lSha256 !== p.a2lSha256) return stop('ORIGINAL', 'a2lSha256')

    // Independently reconstruct every planned operating point from A2L and
    // image. Two matching documents alone cannot establish the reference.
    const scope = new Map(p.cells.map((row) => [row.key, row]))
    if (scope.size !== p.cells.length || scope.size !== report.cells.length)
      return stop('SCOPE', 'key')
    const reference = new Map<string, Reading>()
    for (const row of report.cells) {
      const agreed = scope.get(row.key)
      if (!agreed) return stop('SCOPE', 'key')
      const expected = {
        key: row.key,
        address: row.addr,
        size: row.size,
        unit: row.unit,
        ...pointFor(row.key),
      }
      for (const field of keys(expected))
        if (!equal(agreed[field], expected[field])) return stop('SCOPE', field)
      reference.set(row.key, { ...agreed, raw: String(row.raw), physical: String(row.value) })
    }
    const records = new Map<string, Reading>()
    for (const item of c.values) {
      if (!scope.has(item.key)) return stop('EXTRA', 'key')
      if (records.has(item.key)) return stop('DUPLICATE', 'key')
      records.set(item.key, item)
    }
    const counts = new Map<Field, number>()
    let checked = 0
    for (const [key, expected] of reference) {
      const item = records.get(key)
      const failures: Field[] = item
        ? fields.filter((field) => !equal(expected[field], item[field]))
        : ['missing']
      if (!failures.length) checked++
      for (const field of failures) counts.set(field, (counts.get(field) ?? 0) + 1)
    }
    result.checked = checked
    for (const field of [...fields, 'missing'] as const) {
      const count = counts.get(field)
      if (count) result.differences.push({ field, count })
    }
    if (result.differences.length) return stop('DIFFERENCE', result.differences[0]!.field)
    result.ok = true
    return result
  } catch {
    return stop('INPUT', 'files')
  }
}
