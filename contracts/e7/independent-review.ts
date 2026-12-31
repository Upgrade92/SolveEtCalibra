import { z } from 'zod'
import { canonical, sha } from '../../src/digest'
import { decodeDocument, maxBytes } from '../json'
import { packageSchema, readEvidencePackage, type PackageReport } from './evidence-package'
import { sourcesSchema } from './evidence-plan'
import { captureSchema, planSchema, receiptSchema } from './tool-readback'

export { maxBytes }
// Identifies the reviewed source file. This is not a signature or proof of execution.
const readerSha256 = 'dbb0fcc3cf9441191c23104df7654168f4b9ecac63ea603c1599a0165b11973b'
const id = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$/)
const hash = z.string().regex(/^[0-9a-f]{64}$/)
const stamp = z.iso.datetime({ precision: 0 })
const numberText = z.string().regex(/^-?(?:0|[1-9]\d{0,15})$/)
const cell = captureSchema.shape.values.element
  .pick({
    key: true,
    address: true,
    unit: true,
    indices: true,
    axes: true,
  })
  .extend({ before: numberText, raw: numberText, physical: numberText })
const plan = z.strictObject({
  id,
  version: z.int().positive(),
  cells: z.array(cell).min(1).max(512),
})
const decision = z.strictObject({
  vehicle: id,
  order: id,
  report: id,
  reportVersion: z.int().positive(),
  check: id,
  release: id,
  reviewer: id,
  authority: id,
  checkedAt: stamp,
  releasedAt: stamp,
  decision: z.literal('released'),
  revision: hash,
})
const ids = z.array(id).max(256)
const group = z.strictObject({ vehicles: ids, orders: ids, checks: ids, releases: ids })
const impact = z.strictObject({ notice: id, report: id, affected: group, excluded: group })
const findings = z.strictObject({
  plans: z.array(plan).min(1).max(8),
  history: z.array(decision).min(1).max(256),
  impacts: z.array(impact).length(2),
})
const notices = z.tuple([hash, hash])
export const referenceSchema = z.strictObject({
  format: z.literal('solve-et-calibra/review-reference/1'),
  author: id,
  reviewer: id,
  frozenAt: stamp,
  agreementSha256: hash,
  noticeSha256: notices,
  expected: findings,
})
export const readingSchema = z.strictObject({
  format: z.literal('solve-et-calibra/independent-reading/1'),
  method: z.literal('python-stdlib/1'),
  readerSha256: hash,
  reviewer: id,
  observedAt: stamp,
  packageSha256: hash,
  noticeSha256: notices,
  historySha256: hash,
  findings,
})
export type Reference = z.infer<typeof referenceSchema>
export type Reading = z.infer<typeof readingSchema>
type Findings = Reading['findings']
type Section = 'cells' | 'history' | 'impacts'
export type Difference = {
  section: Section
  subject: string
  field: string
  expected: unknown
  primary: unknown
  independent: unknown
}
type Code =
  | 'INPUT'
  | 'PIN'
  | 'PACKAGE'
  | 'NOTICE'
  | 'HISTORY'
  | 'INDEPENDENCE'
  | 'TIME'
  | 'DUPLICATE'
  | 'MISMATCH'
  | 'PROFILE'
export type ReviewReport = {
  profile: 'E7.2c/1'
  ok: boolean
  fieldAcceptance: 'open'
  hashes?: {
    reference: string
    reading: string
    agreement: string
    package: string
    notices: string[]
  }
  issue?: { code: Code; field: string }
  provenance?: Pick<Reference, 'author' | 'reviewer' | 'frozenAt'> &
    Pick<Reading, 'method' | 'readerSha256' | 'observedAt'>
  cells?: number
  historySha256?: string
  findings?: Findings
  differences: Difference[]
}
const bytes = (text: string) => new TextEncoder().encode(text)
const pin = (file: Uint8Array) =>
  new TextDecoder('utf-8', { ignoreBOM: true }).decode(file).replace(/\r?\n$/, '')
const parse = <T>(schema: z.ZodType<T>, text: string) =>
  schema.parse(decodeDocument(bytes(text)).value)

type Facts = Map<string, Record<string, unknown>>
// Match identities, not array positions. Axes and indices within a cell are ordered.
function index(data: Findings) {
  const sets: Record<Section, Facts> = { cells: new Map(), history: new Map(), impacts: new Map() }
  const seen = new Set<string>()
  for (const p of data.plans) {
    const tag = p.id + '@' + p.version
    if (seen.has(tag)) return
    seen.add(tag)
    for (const { key, ...values } of p.cells) {
      const label = tag + ' / ' + key
      if (sets.cells.has(label)) return
      sets.cells.set(label, values)
    }
  }
  for (const { vehicle, ...line } of data.history) {
    if (sets.history.has(vehicle)) return
    sets.history.set(vehicle, line)
  }
  for (const item of data.impacts) {
    if (sets.impacts.has(item.notice)) return
    const values: Record<string, unknown> = { report: item.report }
    for (const side of ['affected', 'excluded'] as const) {
      for (const [key, list] of Object.entries(item[side])) {
        if (new Set(list).size !== list.length) return
        values[side + '.' + key] = [...list].sort()
      }
    }
    sets.impacts.set(item.notice, values)
  }
  return sets
}
function compare(ref: Findings, primary: Findings, other: Findings) {
  const a = index(ref),
    b = index(primary),
    c = index(other)
  if (!a || !b || !c) return
  const differences: Difference[] = []
  for (const section of ['cells', 'history', 'impacts'] as const) {
    const keys = new Set([...a[section].keys(), ...b[section].keys(), ...c[section].keys()])
    for (const subject of [...keys].sort()) {
      const x = a[section].get(subject),
        y = b[section].get(subject),
        z = c[section].get(subject)
      if (!x || !y || !z) {
        differences.push({
          section,
          subject,
          field: 'presence',
          expected: !!x,
          primary: !!y,
          independent: !!z,
        })
        continue
      }
      for (const field of Object.keys(x)) {
        const value = canonical(x[field])
        if (value !== canonical(y[field]) || value !== canonical(z[field]))
          differences.push({
            section,
            subject,
            field,
            expected: x[field],
            primary: y[field],
            independent: z[field],
          })
      }
    }
  }
  return differences
}

function historyRows(rows: NonNullable<PackageReport['history']>) {
  return rows.map(
    ({
      vehicle,
      order,
      report,
      reportVersion,
      check,
      release,
      reviewer,
      authority,
      checkedAt,
      releasedAt,
      decision,
      revision,
    }) => ({
      vehicle,
      order,
      report,
      reportVersion,
      check,
      release,
      reviewer,
      authority,
      checkedAt,
      releasedAt,
      decision,
      revision,
    }),
  )
}

// Only after E7.2b has reconstructed the images and checked every capture field
// against the A2L, image and CDFX. Baseline differences have passed E7.2a.
function primaryPlans(packet: Uint8Array, participants: string[]) {
  const pkg = packageSchema.parse(decodeDocument(packet).value)
  return pkg.files
    .filter((f) => f.name.endsWith('.sources.json'))
    .map((file) => {
      const { planId, planVersion, originals: o, records } = parse(sourcesSchema, file.text)
      const p = parse(planSchema, o.readbackPlan)
      const edits = records.find((r) => r.kind === 'delta')!.changes
      participants.push(
        p.preparedBy,
        parse(receiptSchema, o.receipt).readBy,
        records.find((r) => r.kind === 'order')!.owner,
      )
      const before = new Map(edits.map((e) => [e.key, String(e.fromRaw)]))
      const cells = parse(captureSchema, o.capture).values.map(
        ({ key, address, raw, physical, unit, indices, axes }) => ({
          key,
          address,
          before: before.get(key) ?? raw,
          raw,
          physical,
          unit,
          indices,
          axes,
        }),
      )
      return { id: planId, version: planVersion, cells }
    })
}

export async function readIndependentReview(...files: Uint8Array[]): Promise<ReviewReport> {
  const result: ReviewReport = {
    profile: 'E7.2c/1',
    fieldAcceptance: 'open',
    ok: false,
    differences: [],
  }
  function stop(code: Code, field: string): ReviewReport {
    return { ...result, issue: { code, field } }
  }
  if (
    files.length !== 8 ||
    files.some((b) => !(b instanceof Uint8Array) || !b.length || b.length > maxBytes)
  )
    return stop('INPUT', 'files')
  const [refPin, refBytes, agreement, packet, first, second, readPin, readBytes] = files.map((f) =>
    Uint8Array.from(f),
  ) as [
    Uint8Array,
    Uint8Array,
    Uint8Array,
    Uint8Array,
    Uint8Array,
    Uint8Array,
    Uint8Array,
    Uint8Array,
  ]
  const hashes = {
    reference: await sha(refBytes),
    reading: await sha(readBytes),
    agreement: await sha(agreement),
    package: await sha(packet),
    notices: [await sha(first), await sha(second)],
  }
  result.hashes = hashes
  if (pin(refPin) !== hashes.reference) return stop('PIN', 'reference')
  if (pin(readPin) !== hashes.reading) return stop('PIN', 'reading')
  const reference = referenceSchema.safeParse(decodeDocument(refBytes).value)
  if (!reference.success) return stop('INPUT', 'reference')
  const reading = readingSchema.safeParse(decodeDocument(readBytes).value)
  if (!reading.success) return stop('INPUT', 'reading')
  const ref = reference.data,
    obs = reading.data
  if (ref.agreementSha256 !== hashes.agreement || obs.packageSha256 !== hashes.package)
    return stop('PACKAGE', 'binding')
  if (
    ref.noticeSha256.some((h, i) => h !== hashes.notices[i] || h !== obs.noticeSha256[i]) ||
    hashes.notices[0] === hashes.notices[1]
  )
    return stop('NOTICE', 'binding')
  if (ref.reviewer !== obs.reviewer || obs.readerSha256 !== readerSha256)
    return stop('INDEPENDENCE', 'reader')
  const past = await readEvidencePackage(agreement, packet)
  if (!past.ok || !past.scope || !past.history || !past.historySha256)
    return stop('PACKAGE', past.issue?.code ?? 'history')
  if (obs.historySha256 !== past.historySha256) return stop('HISTORY', 'historySha256')
  const participants = [
    past.scope.recipient,
    ...past.history.flatMap((h) => [h.reviewer, h.authority]),
  ]
  const plans = primaryPlans(packet, participants)
  const { author, reviewer, frozenAt } = ref
  const { method, observedAt } = obs
  const reserved = new Set(participants.map((s) => s.toLowerCase()))
  if (
    author.toLowerCase() === reviewer.toLowerCase() ||
    [author, reviewer].some((s) => reserved.has(s.toLowerCase()))
  )
    return stop('INDEPENDENCE', 'participants')
  if (frozenAt <= past.scope.closedAt || observedAt <= frozenAt) return stop('TIME', 'frozenAt')
  const impacts: Findings['impacts'] = []
  const reports = new Set<string>()
  for (const [i, noticeFile] of [first, second].entries()) {
    const current = await readEvidencePackage(
      agreement,
      packet,
      bytes(ref.noticeSha256[i]!),
      noticeFile,
    )
    if (current.issue?.code !== 'REVOKED' || !current.impact)
      return stop('NOTICE', current.issue?.field ?? 'notice')
    if (current.historySha256 !== past.historySha256) return stop('HISTORY', 'replay')
    const { notice, affected, excluded } = current.impact
    if (notice.revokedAt >= frozenAt) return stop('TIME', 'revokedAt')
    if (reports.has(notice.reportSha256) || impacts.some((i) => i.notice === notice.id))
      return stop('NOTICE', 'duplicate')
    reports.add(notice.reportSha256)
    impacts.push({ notice: notice.id, report: notice.reportId, affected, excluded })
  }
  const main = findings.safeParse({ plans, history: historyRows(past.history), impacts })
  if (!main.success) return stop('PROFILE', 'sources')
  result.provenance = { author, reviewer, frozenAt, method, readerSha256, observedAt }
  const differences = compare(ref.expected, main.data, obs.findings)
  if (!differences) return stop('DUPLICATE', 'findings')
  if (differences.length) return { ...stop('MISMATCH', 'findings'), differences }
  return {
    ...result,
    ok: true,
    findings: ref.expected,
    historySha256: past.historySha256,
    cells: past.cells,
  }
}
