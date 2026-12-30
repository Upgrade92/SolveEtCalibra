import { z } from 'zod'
import { canonical, sha } from '../../src/digest'
import { decodeDocument, maxBytes } from '../json'
import { inspectEvidencePlan, sourcesSchema } from './evidence-plan'
import { receiptSchema } from './tool-readback'

export { maxBytes }
const id = z
  .string()
  .max(128)
  .regex(/^[A-Za-z0-9][A-Za-z0-9_.-]*$/)
const hash = z.string().regex(/^[0-9a-f]{64}$/)
const version = z.int().positive()
const timestamp = z.iso.datetime({ precision: 0 })
const context = { tenantId: id, projectId: id }
const scope = z.strictObject({
  ...context,
  packageId: id,
  version,
  recipient: id,
  purpose: z.literal('evidence-review'),
  closedAt: timestamp,
})
const planRef = z.strictObject({
  planId: id,
  planVersion: version,
  planSha256: hash,
  sourcesSha256: hash,
})
export const agreementSchema = z.strictObject({
  format: z.literal('solve-et-calibra/evidence-agreement/1'),
  scope,
  plans: z.array(planRef).min(1).max(8),
  decisionsSha256: hash,
})
const check = z.strictObject({
  id,
  version,
  planSha256: hash,
  orderSha256: hash,
  reportSha256: hash,
  revision: hash,
  reviewer: id,
  checkedAt: timestamp,
  verdict: z.literal('pass'),
})
const release = z.strictObject({
  id,
  version,
  checkSha256: hash,
  vehicleSha256: hash,
  authority: id,
  releasedAt: timestamp,
  decision: z.literal('released'),
})
export const decisionsSchema = z.strictObject({
  format: z.literal('solve-et-calibra/evidence-decisions/1'),
  scope,
  checks: z.array(check).min(1).max(8),
  releases: z.array(release).min(1).max(256),
})
export const revocationSchema = z.strictObject({
  format: z.literal('solve-et-calibra/evidence-revocation/1'),
  ...context,
  id,
  reportId: id,
  reportVersion: version,
  reportSha256: hash,
  revision: hash,
  revokedAt: timestamp,
  reason: z.enum(['bench-drift', 'wrong-setup', 'invalid-data', 'withdrawn']),
})
const format = 'solve-et-calibra/evidence-package/1'
const name = z.string().max(64)
const descriptor = z.strictObject({
  name,
  version,
  size: z.int().positive().max(maxBytes),
  sha256: hash,
})
const entry = z.strictObject({
  name,
  text: z
    .string()
    .min(1)
    .regex(/^[^\uD800-\uDFFF]*$/u),
})
export const packageSchema = z.strictObject({
  format: z.literal(format),
  scope,
  manifest: z.array(descriptor).max(18),
  manifestSha256: hash,
  files: z.array(entry).max(18),
})
export type EvidencePackage = z.infer<typeof packageSchema>
export type Agreement = z.infer<typeof agreementSchema>
export type Decisions = z.infer<typeof decisionsSchema>
export type Revocation = z.infer<typeof revocationSchema>
type RecordLine = {
  planSha256: string
  orderSha256: string
  vehicleSha256: string
  checkSha256: string
  releaseSha256: string
  plan: string
  planVersion: number
  order: string
  orderVersion: number
  vehicle: string
  vehicleVersion: number
  revision: string
  report: string
  reportVersion: number
  reportSha256: string
  check: string
  checkVersion: number
  checkedAt: string
  reviewer: string
  release: string
  releaseVersion: number
  releasedAt: string
  authority: string
  decision: 'released'
}
type Group = { vehicles: string[]; orders: string[]; checks: string[]; releases: string[] }
type Code =
  | 'INPUT'
  | 'AGREEMENT'
  | 'INVENTORY'
  | 'SCOPE'
  | 'MANIFEST'
  | 'DIGEST'
  | 'CHAIN'
  | 'CHECK'
  | 'RELEASE'
  | 'NOTICE'
  | 'REVOKED'
type Issue = { code: Code; field: string; position?: number }
export type PackageReport = {
  profile: 'E7.2b/1'
  ok: boolean
  fieldAcceptance: 'open'
  checkpoint: 'history' | 'revocation'
  hashes: { agreement?: string; package?: string; notice?: string }
  issue?: Issue
  scope?: Agreement['scope']
  files?: number
  cells?: number
  manifestSha256?: string
  history?: RecordLine[]
  historySha256?: string
  impact?: { notice: Revocation; affected: Group; excluded: Group }
}
const bytes = (text: string) => new TextEncoder().encode(text)
const serialize = (value: unknown) => bytes(JSON.stringify(value, null, 2) + '\n')
const digest = (value: unknown) => sha(canonical(value))
const distinct = (values: string[]) => new Set(values).size === values.length
const valid = (value: Uint8Array) =>
  value instanceof Uint8Array && value.length > 0 && value.length <= maxBytes
export class PackageError extends Error {
  constructor(readonly issue: Issue) {
    super(issue.code)
  }
}
function requireMatch(
  condition: unknown,
  code: Code,
  field: string,
  position?: number,
): asserts condition {
  if (!condition) throw new PackageError({ code, field, ...(position ? { position } : {}) })
}
function parse<T>(schema: z.ZodType<T>, file: Uint8Array, field: string) {
  const result = schema.safeParse(decodeDocument(file).value)
  requireMatch(result.success, 'INPUT', field)
  return result.data
}
function agreementFrom(input: Uint8Array) {
  const a = parse(agreementSchema, input, 'agreement')
  requireMatch(
    distinct(a.plans.map((p) => p.planId + ':' + p.planVersion)) &&
      distinct(a.plans.map((p) => p.planSha256)),
    'AGREEMENT',
    'plans',
  )
  return a
}
// Only logical slots exist inside the envelope. Neither caller paths nor the
// sender's file names are copied into the package or resolved by the reader.
function inventory(a: Agreement) {
  const files = a.plans.flatMap((p, i) => {
    const prefix = String(i + 1).padStart(2, '0')
    return [
      { name: prefix + '.plan.json', version: p.planVersion, sha256: p.planSha256 },
      { name: prefix + '.sources.json', version: p.planVersion, sha256: p.sourcesSha256 },
    ]
  })
  return [...files, { name: 'decisions.json', version: a.scope.version, sha256: a.decisionsSha256 }]
}
async function envelope(a: Agreement, inputs: Uint8Array[]): Promise<EvidencePackage> {
  const wanted = inventory(a)
  requireMatch(inputs.length === wanted.length, 'INVENTORY', 'count')
  const files: EvidencePackage['files'] = [],
    manifest: EvidencePackage['manifest'] = []
  const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })
  for (const [i, slot] of wanted.entries()) {
    const input = inputs[i]!
    requireMatch((await sha(input)) === slot.sha256, 'DIGEST', 'file', i + 1)
    let text: string
    try {
      text = decoder.decode(input)
    } catch {
      throw new PackageError({ code: 'INPUT', field: 'utf8', position: i + 1 })
    }
    files.push({ name: slot.name, text })
    manifest.push({ ...slot, size: input.length })
  }
  const body = { format, scope: a.scope, manifest } as const
  return { ...body, manifestSha256: await digest(body), files }
}

async function replay(a: Agreement, inputs: Uint8Array[]) {
  const decisions = parse(decisionsSchema, inputs.at(-1)!, 'decisions')
  requireMatch(canonical(decisions.scope) === canonical(a.scope), 'SCOPE', 'decisions')
  const { checks, releases } = decisions
  requireMatch(
    checks.length === a.plans.length &&
      distinct(checks.map((c) => c.id)) &&
      distinct(checks.map((c) => c.planSha256)),
    'CHECK',
    'coverage',
  )
  requireMatch(
    distinct(releases.map((r) => r.id)) && distinct(releases.map((r) => r.vehicleSha256)),
    'RELEASE',
    'coverage',
  )
  const history: RecordLine[] = []
  const vehicles = new Set<string>(),
    reports = new Map<string, string>(),
    orders = new Map<string, string>()
  let cells = 0
  for (const [index, slot] of a.plans.entries()) {
    const source = inputs[index * 2 + 1]!
    const { trace, report } = await inspectEvidencePlan(
      bytes(slot.planSha256),
      inputs[index * 2]!,
      source,
    )
    requireMatch(trace && report.ok, 'CHAIN', report.issue?.code ?? 'plan', index + 1)
    requireMatch(
      trace.tenantId === a.scope.tenantId &&
        trace.projectId === a.scope.projectId &&
        trace.planId === slot.planId &&
        trace.planVersion === slot.planVersion,
      'SCOPE',
      'plan',
      index + 1,
    )
    // These bytes already passed E7.2a, including the nested readback receipt.
    const { originals } = parse(sourcesSchema, source, 'sources')
    requireMatch(
      !/^\s*(?:[\[{]|SQLite format 3)/.test(originals.software),
      'SCOPE',
      'software',
      index + 1,
    )
    const { readAt } = parse(receiptSchema, bytes(originals.receipt), 'receipt')
    const review = checks.find((c) => c.planSha256 === slot.planSha256)
    requireMatch(review && review.revision === trace.revision, 'CHECK', 'revision', index + 1)
    requireMatch(
      review.checkedAt.slice(0, 10) === trace.asOf && review.checkedAt >= readAt,
      'CHECK',
      'checkedAt',
      index + 1,
    )
    const checkSha256 = await digest(review)
    cells += report.cells
    for (const path of trace.paths) {
      const order = path.forward[0]!,
        bench = path.forward[5]!,
        vehicle = path.forward[6]!
      requireMatch(
        review.orderSha256 === order.sha256 && review.reportSha256 === bench.sha256,
        'CHECK',
        'binding',
        index + 1,
      )
      for (const [node, seen] of [
        [order, orders],
        [bench, reports],
      ] as const) {
        const key = node.id + ':' + node.version
        requireMatch(!seen.has(key) || seen.get(key) === node.sha256, 'SCOPE', node.kind, index + 1)
        seen.set(key, node.sha256)
      }
      requireMatch(!vehicles.has(vehicle.id), 'SCOPE', 'vehicle', index + 1)
      vehicles.add(vehicle.id)
      const approval = releases.find((r) => r.vehicleSha256 === vehicle.sha256)
      requireMatch(
        approval && approval.checkSha256 === checkSha256,
        'RELEASE',
        'binding',
        index + 1,
      )
      requireMatch(
        approval.authority.toLowerCase() !== review.reviewer.toLowerCase(),
        'RELEASE',
        'authority',
        index + 1,
      )
      requireMatch(
        approval.releasedAt > review.checkedAt &&
          approval.releasedAt.slice(0, 10) === trace.asOf &&
          approval.releasedAt <= a.scope.closedAt,
        'RELEASE',
        'releasedAt',
        index + 1,
      )
      history.push({
        planSha256: slot.planSha256,
        orderSha256: order.sha256,
        vehicleSha256: vehicle.sha256,
        checkSha256,
        releaseSha256: await digest(approval),
        plan: trace.planId,
        planVersion: trace.planVersion,
        order: order.id,
        orderVersion: order.version,
        vehicle: vehicle.id,
        vehicleVersion: vehicle.version,
        revision: trace.revision,
        report: bench.id,
        reportVersion: bench.version,
        reportSha256: bench.sha256,
        check: review.id,
        checkVersion: review.version,
        checkedAt: review.checkedAt,
        reviewer: review.reviewer,
        release: approval.id,
        releaseVersion: approval.version,
        releasedAt: approval.releasedAt,
        authority: approval.authority,
        decision: approval.decision,
      })
    }
  }
  requireMatch(history.length === releases.length, 'RELEASE', 'coverage')
  return { history, historySha256: await digest(history), cells }
}

function groups(rows: RecordLine[], affected?: Group): Group {
  function ids(key: 'vehicle' | 'check' | 'order' | 'release', skip: string[] = []) {
    return [...new Set(rows.map((r) => r[key]))].filter((id) => !skip.includes(id)).sort()
  }
  return {
    vehicles: ids('vehicle', affected?.vehicles),
    orders: ids('order', affected?.orders),
    checks: ids('check', affected?.checks),
    releases: ids('release', affected?.releases),
  }
}
function impact(a: Agreement, history: RecordLine[], notice: Revocation) {
  requireMatch(
    notice.tenantId === a.scope.tenantId && notice.projectId === a.scope.projectId,
    'NOTICE',
    'project',
  )
  requireMatch(notice.revokedAt > a.scope.closedAt, 'NOTICE', 'revokedAt')
  const hits = history.filter((h) => h.reportSha256 === notice.reportSha256)
  requireMatch(
    hits.length &&
      hits.every(
        (h) =>
          h.report === notice.reportId &&
          h.reportVersion === notice.reportVersion &&
          h.revision === notice.revision,
      ),
    'NOTICE',
    'report',
  )
  const affected = groups(hits)
  return {
    notice,
    affected,
    excluded: groups(
      history.filter((h) => h.reportSha256 !== notice.reportSha256),
      affected,
    ),
  }
}

export async function createEvidencePackage(agreement: Uint8Array, originals: Uint8Array[]) {
  requireMatch(valid(agreement), 'INPUT', 'agreement')
  const a = agreementFrom(agreement)
  requireMatch(originals.length === inventory(a).length, 'INVENTORY', 'count')
  requireMatch(
    originals.every(valid) && originals.reduce((n, f) => n + f.length, 0) <= maxBytes,
    'INPUT',
    'size',
  )
  const inputs = originals.map((b) => Uint8Array.from(b))
  const output = serialize(await envelope(a, inputs))
  requireMatch(output.length <= maxBytes, 'INPUT', 'size')
  await replay(a, inputs)
  return output
}

export async function readEvidencePackage(...files: Uint8Array[]): Promise<PackageReport> {
  const result: PackageReport = {
    profile: 'E7.2b/1',
    fieldAcceptance: 'open',
    ok: false,
    checkpoint: files.length === 2 ? 'history' : 'revocation',
    hashes: {},
  }
  try {
    requireMatch((files.length === 2 || files.length === 4) && files.every(valid), 'INPUT', 'files')
    const [agreement, packet, pin, event] = files.map((f) => Uint8Array.from(f)) as [
      Uint8Array,
      Uint8Array,
      Uint8Array?,
      Uint8Array?,
    ]
    result.hashes = { agreement: await sha(agreement), package: await sha(packet) }
    const a = agreementFrom(agreement)
    const p = parse(packageSchema, packet, 'package')
    requireMatch(canonical(p.scope) === canonical(a.scope), 'SCOPE', 'package')
    const wanted = inventory(a)
    for (const entries of [p.files, p.manifest]) {
      requireMatch(
        entries.length === wanted.length &&
          entries.every((item, i) => item.name === wanted[i]!.name),
        'INVENTORY',
        'names',
      )
    }
    const inputs = p.files.map((f) => bytes(f.text))
    const expected = await envelope(a, inputs)
    requireMatch(
      canonical(expected.manifest) === canonical(p.manifest) &&
        expected.manifestSha256 === p.manifestSha256,
      'MANIFEST',
      'manifest',
    )
    const past = await replay(a, inputs)
    const verified = {
      scope: a.scope,
      files: p.files.length,
      manifestSha256: p.manifestSha256,
      ...past,
    }
    if (!pin || !event) return { ...result, ...verified, ok: true }
    const actual = await sha(event)
    result.hashes.notice = actual
    requireMatch(
      new TextDecoder('utf-8', { ignoreBOM: true }).decode(pin).replace(/\r?\n$/, '') === actual,
      'NOTICE',
      'pin',
    )
    const notice = parse(revocationSchema, event, 'revocation')
    return {
      ...result,
      ...verified,
      impact: impact(a, past.history, notice),
      issue: { code: 'REVOKED', field: 'report' },
    }
  } catch (error) {
    if (!(error instanceof PackageError)) throw error
    return { ...result, issue: error.issue }
  }
}
