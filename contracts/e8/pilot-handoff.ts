import { z } from 'zod'
import { canonical, sha } from '../../src/digest'
import { decodeDocument } from '../json'
import { readKit } from '../e7/qualification-kit'
import trace from '../../examples/e7/cold/trace.json?raw'
import kit from '../../examples/e7/qualification-kit.json?raw'
import records from '../../examples/e8/handoff-records.json'
import plan from './handoff-plan.json'

export { maxBytes } from '../json'
const text = z.string().max(96)
const number = z.int().nonnegative()
const hash = z.string().regex(/^[0-9a-f]{64}$/)
const evidence = z.strictObject({ id: text, version: number, sha256: hash })
export const handoffSchema = z.strictObject({
  format: z.literal('solve-et-calibra/pilot-handoff/1'),
  profile: text,
  planSha256: hash,
  context: z.strictObject({
    tenantId: text,
    projectId: text,
    orderId: text,
    orderVersion: number,
    source: text,
    target: text,
    build: text,
    toolVersion: text,
    mode: text,
  }),
  targets: z.strictObject({ rtoSeconds: number, rpoSeconds: number }),
  drillId: text.nullable(),
  items: z
    .array(
      z.strictObject({
        id: text,
        owner: text,
        scope: text,
        version: number,
        status: z.enum(['open', 'checked']),
        evidence: evidence.nullable(),
      }),
    )
    .max(32),
  deviations: z
    .array(
      z.strictObject({
        id: text,
        item: text,
        state: z.enum(['open', 'resolved']),
        resolution: evidence.nullable(),
      }),
    )
    .max(32),
  operatingApproval: z.null(),
  license: z.null(),
  independentSignature: z.null(),
})
export type Handoff = z.infer<typeof handoffSchema>
type Evidence = z.infer<typeof evidence>
const boundary = {
  purpose: 'rehearsal-only',
  operatingApproval: null,
  license: null,
  independentSignature: null,
} as const
const planSha256 = 'b9737fdfbca7318b2d9d737e1dcfcbc1b5b8fab0d82bc8e3baf4dff639500fdb'
const same = (a: unknown, b: unknown) => canonical(a) === canonical(b)
export function proof(id: string) {
  const ref = plan.proofs.find((p) => p.id === id)
  if (!ref) throw Error('REFERENCE')
  return { ...ref }
}

// Only the bundled, immutable inputs are shared. Never cache a submitted document or its result.
async function verifySources() {
  if ((await sha(canonical(plan))) !== planSha256 || !same(records.context, plan.context))
    throw Error('PLAN')
  const report = await readKit(new TextEncoder().encode(kit))
  if (
    !('rows' in report) ||
    !report.ok ||
    report.complete !== 7 ||
    report.inputSha256 !== proof('KIT-291').sha256 ||
    (await sha(trace)) !== proof('CR-291').sha256 ||
    report.rows.some((r) => r.observed.control.inputSha256 !== proof('CR-291').sha256)
  )
    throw Error('E7')
  const inputs = [...records.records, ...records.drills]
  if (
    inputs.length + 2 !== plan.proofs.length ||
    new Set(inputs.map((r) => r.id)).size !== inputs.length
  )
    throw Error('CATALOG')
  for (const record of inputs) {
    const ref = proof(record.id)
    if (
      ref.version !== record.version ||
      ref.sha256 !== (await sha(canonical({ context: records.context, record })))
    )
      throw Error('PROOF')
  }
  return report.complete
}
let sources: Promise<number> | undefined

export type HandoffCode =
  | 'PLAN'
  | 'CONTEXT'
  | 'TARGET'
  | 'MISSING'
  | 'DUPLICATE'
  | 'EXTRA'
  | 'OWNER'
  | 'SCOPE'
  | 'VERSION'
  | 'OPEN'
  | 'EVIDENCE'
  | 'LINK'
  | 'STALE'
  | 'DIGEST'
  | 'DRILL'
  | 'RTO'
  | 'RPO'
  | 'IMAGE'
  | 'DEVIATION'
  | 'RESOLUTION'
type Finding = { code: HandoffCode; field: string; item?: string }
type Recovery = { drillId: string; rtoSeconds: number; rpoSeconds: number; imageMatches: boolean }
function compare(doc: Handoff, kitPairs: number) {
  const findings: Finding[] = []
  const add = (code: HandoffCode, field: string) => findings.push({ code, field })
  if (doc.planSha256 !== planSha256 || doc.profile !== plan.profile) add('PLAN', 'planSha256')
  if (!same(doc.context, plan.context)) add('CONTEXT', 'context')
  if (!same(doc.targets, plan.targets)) add('TARGET', 'targets')
  if (doc.items.some((item) => !plan.items.some((spec) => spec.id === item.id)))
    add('EXTRA', 'items')
  const drill = records.drills.find((d) => d.id === doc.drillId)
  const rows = plan.items.map((spec) => {
    const { id, owner, scope, version, evidenceId } = spec
    const matches = doc.items.filter((i) => i.id === id)
    const errors: Finding[] = []
    const fail = (code: HandoffCode, field: string) => errors.push({ code, field, item: id })
    const expected: Evidence | null =
      evidenceId === 'drill' ? (drill ? proof(drill.id) : null) : proof(evidenceId)
    if (matches.length !== 1) fail(matches.length ? 'DUPLICATE' : 'MISSING', 'items')
    const item = matches.length === 1 ? matches[0] : undefined
    if (item) {
      if (item.owner !== owner) fail('OWNER', 'owner')
      if (item.scope !== scope) fail('SCOPE', 'scope')
      if (item.version !== version) fail('VERSION', 'version')
      if (item.status !== 'checked') fail('OPEN', 'status')
      const e = item.evidence
      if (!e) fail('EVIDENCE', 'evidence')
      else if (expected) {
        if (e.id !== expected.id) fail('LINK', 'evidence.id')
        else {
          if (e.version !== expected.version) fail('STALE', 'evidence.version')
          if (e.sha256 !== expected.sha256) fail('DIGEST', 'evidence.sha256')
        }
      }
    }
    let recovery: Recovery | null = null
    if (id === 'RESTORE') {
      if (!drill) fail('DRILL', 'drillId')
      else if (item && same(item.evidence, expected)) {
        const { point, outage, restored, verified } = drill
        if (!drill.external || !(point <= outage && outage <= restored && restored <= verified))
          fail('DRILL', 'timeline')
        else {
          const rtoSeconds = verified - outage,
            rpoSeconds = outage - point
          const traceMatches = drill.restoredTraceSha256 === proof('CR-291').sha256
          const kitMatches = drill.restoredKitSha256 === proof('KIT-291').sha256
          const imageMatches = traceMatches && kitMatches
          recovery = { drillId: drill.id, rtoSeconds, rpoSeconds, imageMatches }
          if (rtoSeconds > plan.targets.rtoSeconds) fail('RTO', 'verified')
          if (rpoSeconds > plan.targets.rpoSeconds) fail('RPO', 'point')
          if (!traceMatches) fail('IMAGE', 'restoredTraceSha256')
          if (!kitMatches) fail('IMAGE', 'restoredKitSha256')
        }
      }
    }
    findings.push(...errors)
    return { id, ok: !errors.length, expected, findings: errors, recovery }
  })
  // A receipt closes exactly one tracked deviation. Six correct rows alone are insufficient.
  const observation = doc.deviations[0]
  if (
    doc.deviations.length !== 1 ||
    !observation ||
    observation.id !== plan.deviation.id ||
    observation.item !== plan.deviation.item ||
    observation.state !== 'resolved'
  )
    add('DEVIATION', 'deviations')
  if (
    observation?.state === 'resolved' &&
    !same(observation.resolution, proof(plan.deviation.resolutionId))
  )
    add('RESOLUTION', 'resolution')
  return {
    ...boundary,
    ok: findings.length === 0,
    profile: plan.profile,
    planSha256,
    kitPairs,
    targets: { ...plan.targets },
    complete: rows.filter((r) => r.ok).length,
    required: rows.length,
    rows,
    recovery: rows.find((r) => r.id === 'RESTORE')!.recovery,
    findings,
    ...(findings.length ? { issue: findings[0]! } : {}),
  }
}
export function parseHandoff(bytes: Uint8Array) {
  const input = decodeDocument(bytes)
  if (input.error) return null
  const parsed = handoffSchema.safeParse(input.value)
  return parsed.success ? parsed.data : null
}
export async function readHandoff(bytes: Uint8Array) {
  const doc = parseHandoff(bytes)
  if (!doc) return { ...boundary, ok: false as const, issue: { code: 'INPUT' as const } }
  try {
    const inputSha256 = await sha(bytes)
    const pairs = await (sources ??= verifySources())
    return { ...compare(doc, pairs), inputSha256 }
  } catch {
    return { ...boundary, ok: false as const, issue: { code: 'REPLAY' as const } }
  }
}
export type HandoffReport = Awaited<ReturnType<typeof readHandoff>>
