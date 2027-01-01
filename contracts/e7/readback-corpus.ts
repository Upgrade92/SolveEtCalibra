import { z } from 'zod'
import { canonical, sha } from '../../src/digest'
import { decodeDocument, maxBytes } from '../json'
import { planSchema, receiptSchema, readToolReadback } from './tool-readback'
import { imagePlan, imageReceipt, checkImageReadback } from './image-readback'

const limit = 32
export const maxCorpusFiles = 1 + 6 * limit
const digest = planSchema.shape.a2lSha256
export const corpusSchema = z.strictObject({
  format: z.literal('solve-et-calibra/readback-corpus/1'),
  tool: planSchema.shape.tool,
  frozenAt: planSchema.shape.frozenAt,
  total: z
    .int()
    .min(1)
    .max(limit * 512),
  runs: z
    .array(
      z.strictObject({
        run: planSchema.shape.run,
        profile: z.enum(['E7.1a/1', 'E7.1b/1']),
        planSha256: digest,
        a2lSha256: digest,
        cells: z.int().min(1).max(512),
      }),
    )
    .min(3)
    .max(limit),
})
export type CorpusPlan = z.infer<typeof corpusSchema>
type Entry = CorpusPlan['runs'][number]
export type CorpusCode =
  | 'INPUT'
  | 'PIN'
  | 'SOURCE'
  | 'MISSING'
  | 'EXTRA'
  | 'DUPLICATE'
  | 'PLAN'
  | 'TOOL'
  | 'TIME'
  | 'COUNT'
  | 'READBACK'
type Issue = { code: CorpusCode; reason?: string; field?: string }
type Trial = {
  position: number
  profile: Entry['profile']
  ok: boolean
  total: number
  checked: number
  issue?: Issue
}
export type CorpusCheck = {
  profile: 'E7.1c/1'
  fieldAcceptance: 'open'
  ok: boolean
  required: number
  passed: number
  total: number
  checked: number
  runs: Trial[]
  issue?: Issue & { position?: number }
}

async function bytes(file: File, max = maxBytes) {
  if (!file.size || file.size > max) throw Error()
  const data = new Uint8Array(await file.arrayBuffer())
  if (data.length !== file.size) throw Error()
  return data
}

// Bind each file to exactly one position and role. Never pair by selection order.
function collect(files: Map<string, File>, c: CorpusPlan) {
  const slots = c.runs.map(() => new Map<string, File>())
  for (const [name, file] of files) {
    if (name === 'corpus.json') continue
    const match =
      /^(\d{2})\.(plan\.json|a2l|hex|s19|s28|s37|mot|srec|bin|map\.json|cdfx|receipt\.json|capture\.json)$/.exec(
        name,
      )
    if (!match) return
    const i = Number(match[1]) - 1,
      slot = slots[i]
    if (!slot) return
    const suffix = match[2]!
    const full = c.runs[i]!.profile === 'E7.1b/1'
    if (full ? suffix === 'cdfx' : suffix === 'map.json' || suffix === 'bin') return
    const role = /^(hex|s19|s28|s37|mot|srec|bin)$/.test(suffix) ? 'image' : suffix
    if (slot.has(role)) return
    slot.set(role, file)
  }
  return slots
}

async function replay(c: CorpusPlan, index: number, files: Map<string, File>): Promise<Trial> {
  const entry = c.runs[index]!
  const row: Trial = {
    position: index + 1,
    profile: entry.profile,
    ok: false,
    total: entry.cells,
    checked: 0,
  }
  const stop = (code: CorpusCode): Trial => ({ ...row, issue: { code } })
  const full = entry.profile === 'E7.1b/1'
  const plan = files.get('plan.json'),
    a2l = files.get('a2l'),
    image = files.get('image')
  const transfer = files.get(full ? 'map.json' : 'cdfx'),
    receipt = files.get('receipt.json'),
    capture = files.get('capture.json')
  if (!plan || !a2l || !image || !transfer || !receipt || !capture) return stop('MISSING')
  try {
    const definition = await bytes(plan)
    if ((await sha(definition)) !== entry.planSha256) return stop('PLAN')
    const p = (full ? imagePlan : planSchema).parse(decodeDocument(definition).value)
    if (p.run !== entry.run) return stop('PLAN')
    if (canonical(p.tool) !== canonical(c.tool)) return stop('TOOL')
    if (p.cells.length !== entry.cells) return stop('COUNT')
    const record = await bytes(receipt)
    const r = (full ? imageReceipt : receiptSchema).parse(decodeDocument(record).value)
    if (p.frozenAt > c.frozenAt || c.frozenAt >= r.readAt) return stop('TIME')
    const description = await bytes(a2l, full ? 8_000_000 : maxBytes)
    if (p.a2lSha256 !== entry.a2lSha256 || (await sha(description)) !== entry.a2lSha256)
      return stop('SOURCE')
    if (!full && !image.name.toLowerCase().endsWith('.' + p.imageFormat)) return stop('PLAN')

    // The independently pinned corpus supplies the individual pins. No imported
    // summary can stand in for replay against the original data.
    const result = full
      ? await checkImageReadback({
          pin: new File([entry.planSha256], 'plan.sha256'),
          plan,
          a2l,
          map: transfer,
          image,
          receipt,
          capture,
        })
      : await readToolReadback(
          new TextEncoder().encode(entry.planSha256),
          definition,
          description,
          await bytes(image),
          await bytes(transfer),
          record,
          await bytes(capture),
        )
    if (
      result.profile !== entry.profile ||
      result.total !== entry.cells ||
      !Number.isSafeInteger(result.checked) ||
      result.checked < 0 ||
      result.checked > entry.cells ||
      result.ok !== (!result.issue && result.checked === entry.cells)
    )
      return stop('COUNT')
    row.checked = result.checked
    if (result.issue) {
      const { code, field } = result.issue
      row.issue = { code: code === 'INPUT' ? 'INPUT' : 'READBACK', reason: code, field }
    } else if (!result.ok) return stop('COUNT')
    row.ok = result.ok
    return row
  } catch {
    return stop('INPUT')
  }
}

export async function checkReadbackCorpus(pin: File, files: readonly File[]): Promise<CorpusCheck> {
  const report: CorpusCheck = {
    profile: 'E7.1c/1',
    fieldAcceptance: 'open',
    ok: false,
    required: 0,
    passed: 0,
    total: 0,
    checked: 0,
    runs: [],
  }
  const stop = (code: CorpusCode): CorpusCheck => ({ ...report, issue: { code } })
  try {
    if (!(pin instanceof File) || !Array.isArray(files) || files.length > maxCorpusFiles)
      return stop('INPUT')
    const selected = new Map<string, File>()
    for (const file of files) {
      if (!(file instanceof File)) return stop('INPUT')
      const key = file.name.toLowerCase()
      if (selected.has(key)) return stop('DUPLICATE')
      selected.set(key, file)
    }
    const manifest = selected.get('corpus.json')
    if (!manifest) return stop('MISSING')
    const frozen = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })
      .decode(await bytes(pin, 66))
      .replace(/\r?\n$/, '')
    const data = await bytes(manifest)
    if ((await sha(data)) !== frozen) return stop('PIN')
    const c = corpusSchema.parse(decodeDocument(data).value)
    if (c.runs.reduce((sum, e) => sum + e.cells, 0) !== c.total) return stop('COUNT')
    report.required = c.runs.length
    report.total = c.total
    if (new Set(c.runs.map((e) => e.a2lSha256)).size !== report.required) return stop('SOURCE')
    if (
      new Set(c.runs.map((e) => e.run.toLowerCase())).size !== report.required ||
      new Set(c.runs.map((e) => e.planSha256)).size !== report.required
    )
      return stop('DUPLICATE')
    const slots = collect(selected, c)
    if (!slots) return stop('EXTRA')

    // Keep at most one full image inspection alive and show every failed slot.
    for (const [index, slot] of slots.entries()) {
      const row = await replay(c, index, slot)
      report.runs.push(row)
      if (row.issue) report.issue ??= { ...row.issue, position: row.position }
      if (row.ok) report.passed++
      report.checked += row.checked
    }
    if (!report.issue && (report.checked !== report.total || report.passed !== report.required))
      return stop('COUNT')
    report.ok = !report.issue
    return report
  } catch {
    return stop('INPUT')
  }
}
