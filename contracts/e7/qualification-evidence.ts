import { z } from 'zod'
import { canonical, sha } from '../../src/digest'
import { policySchema, violates } from '../../src/integrationRules'
import { decodeDocument } from '../json'
import plan from './orion-evidence-plan.json'
import model from '../../examples/e3/orion-model.json'
import unitsFile from '../../examples/e3/orion-pass.json?raw'
import manifestFile from '../../examples/e7/orion-vehicle.json?raw'
import repliesFile from '../../examples/e6/orion-responses.json?raw'
import almFile from '../../examples/e7/orion-events.json?raw'
import returnFile from '../../examples/e7/bench-return.json?raw'
export { maxBytes } from '../json'

const id = z
  .string()
  .min(1)
  .max(96)
  .regex(/^[A-Za-z0-9][A-Za-z0-9._/-]*$/)
const hash = z.string().regex(/^[0-9a-f]{64}$/)
const unit = z.strictObject({
  xcu: id,
  revision: hash,
  hardware: id,
  software: id,
  sha256: hash,
  rxswin: id,
})
const subject = z.strictObject({
  tenantId: id,
  projectId: id,
  vehicleId: id,
  revision: hash,
  modelSha256: hash,
  projectSha256: hash,
  buildId: id,
  importId: id,
  version: z.int().min(1).max(2147483647),
  decisionId: id,
  proofId: id,
  evidenceSha256: hash,
})
const link = z.strictObject({
  requirement: id,
  scope: id,
  failure: id,
  detection: id,
  test: id,
  artifact: id,
  sha256: hash,
  result: z.enum(['pass', 'fail']),
})
export const evidenceSchema = z.strictObject({
  format: z.literal('solve-et-calibra/qualification-evidence/1'),
  profile: id,
  useCase: id,
  subject,
  units: z.array(unit).max(64),
  links: z.array(link).max(64),
})
export type EvidenceIndex = z.infer<typeof evidenceSchema>
export type Checkpoint = 'recorded' | 'revoked'
type Code =
  | 'INPUT'
  | 'PROFILE'
  | 'SCOPE'
  | 'BINDING'
  | 'IMPORT'
  | 'STALE'
  | 'HASH'
  | 'RXSWIN'
  | 'SOFTWARE'
  | 'DEPENDENCY'
  | 'EXTRA'
  | 'MISSING'
  | 'DUPLICATE'
  | 'REVOKED'
  | 'FAILED'
  | 'SOURCE'
type Finding = { code: Code; field: string; requirement: string }
export type EvidenceReport = {
  indexSha256?: string
  ok: boolean
  purpose: 'completeness-only'
  checkpoint: Checkpoint
  total: number
  matched: number
  affected: string[]
  findings: Finding[]
  issue?: Finding
}

// No path supplied by the index is ever opened. Each requirement is pinned
// independently of the submitted list and even of the hash printed in it.
const sources = new Map([
  ['examples/e7/bench-return.json', returnFile],
  ['examples/e3/orion-pass.json', unitsFile],
  ['examples/e7/orion-vehicle.json', manifestFile],
  ['examples/e6/orion-responses.json', repliesFile],
  ['examples/e7/orion-events.json', almFile],
])
const expectedUnits = z.array(unit).parse(JSON.parse(unitsFile).units)
const policy = policySchema.parse(model)
const expectedIds = plan.requirements.map((r) => r.id)
const globalIssue = 'index'
function report(checkpoint: Checkpoint, findings: Finding[]): EvidenceReport {
  findings.sort((a, b) => expectedIds.indexOf(a.requirement) - expectedIds.indexOf(b.requirement))
  const blocked = new Set(findings.map((f) => f.requirement))
  // Propagate to every dependent claim, even when the file rows were shuffled.
  if (blocked.has(globalIssue)) expectedIds.forEach((id) => blocked.add(id))
  for (const id of blocked) {
    for (const r of plan.requirements) {
      if (r.dependsOn.includes(id)) blocked.add(r.id)
    }
  }
  const ordered = expectedIds.filter((id) => blocked.has(id))
  return {
    ok: findings.length === 0,
    purpose: 'completeness-only',
    checkpoint,
    total: expectedIds.length,
    matched: expectedIds.length - ordered.length,
    affected: ordered,
    findings,
    ...(findings[0] ? { issue: findings[0] } : {}),
  }
}
function invalid(checkpoint: Checkpoint, field: string) {
  return report(checkpoint, [{ code: 'INPUT', field, requirement: globalIssue }])
}
export async function inspectEvidence(
  input: unknown,
  checkpoint: Checkpoint = 'recorded',
): Promise<EvidenceReport> {
  const parsed = evidenceSchema.safeParse(input)
  if (!parsed.success) return invalid(checkpoint, 'schema')
  const doc = parsed.data
  const findings: Finding[] = []
  function flag(requirement: string, code: Code, field: string) {
    findings.push({ requirement, code, field })
  }
  if (doc.profile !== plan.profile) flag(globalIssue, 'PROFILE', 'profile')
  if (doc.useCase !== plan.useCase) flag(globalIssue, 'SCOPE', 'useCase')
  if (doc.links.some((r) => !expectedIds.includes(r.requirement)))
    flag(globalIssue, 'EXTRA', 'links')
  if (doc.units.some((u) => !expectedUnits.some((e) => e.xcu === u.xcu)))
    flag('SUMS-01', 'EXTRA', 'units')
  if ((await sha(canonical(policy.model))) !== plan.subject.modelSha256)
    flag('SUMS-01', 'SOURCE', 'model')
  // These are the roots of the affected subgraphs, not a match by hash alone.
  const bindings: Record<keyof EvidenceIndex['subject'], [string, Code]> = {
    tenantId: [globalIssue, 'BINDING'],
    projectId: [globalIssue, 'BINDING'],
    vehicleId: ['SUMS-01', 'SCOPE'],
    revision: ['SUMS-01', 'STALE'],
    modelSha256: ['SUMS-01', 'STALE'],
    projectSha256: ['SUMS-01', 'HASH'],
    buildId: ['SUMS-01', 'BINDING'],
    importId: ['SUMS-03', 'IMPORT'],
    version: ['SUMS-03', 'IMPORT'],
    decisionId: ['SUMS-03', 'BINDING'],
    proofId: ['SUMS-03', 'BINDING'],
    evidenceSha256: ['SUMS-02', 'HASH'],
  }
  for (const field of Object.keys(bindings) as (keyof typeof bindings)[]) {
    const [root, code] = bindings[field]
    if (doc.subject[field] !== plan.subject[field]) flag(root, code, field)
  }

  const selection = new Map<string, string | null>(
    policy.model.slots.map((slot) => [slot.xcu, null]),
  )
  const unitCodes = {
    hardware: 'BINDING',
    revision: 'STALE',
    software: 'SOFTWARE',
    sha256: 'HASH',
    rxswin: 'RXSWIN',
  } as const
  for (const expected of expectedUnits) {
    const rows = doc.units.filter((u) => u.xcu === expected.xcu)
    if (rows.length !== 1) {
      flag('SUMS-01', rows.length ? 'DUPLICATE' : 'MISSING', expected.xcu)
      continue
    }
    const observed = rows[0]!
    selection.set(expected.xcu, observed.software)
    for (const field of Object.keys(unitCodes) as (keyof typeof unitCodes)[]) {
      if (observed[field] !== expected[field])
        flag('SUMS-01', unitCodes[field], expected.xcu + '.' + field)
    }
  }
  for (const rule of policy.model.rules) {
    if (violates(rule, selection)) flag('SUMS-01', 'DEPENDENCY', rule.id)
  }

  const linkCodes = {
    scope: 'SCOPE',
    failure: 'BINDING',
    detection: 'BINDING',
    test: 'BINDING',
    artifact: 'BINDING',
    sha256: 'HASH',
  } as const
  for (const r of plan.requirements) {
    const original = sources.get(r.artifact)
    if (!original || (await sha(original)) !== r.sha256) flag(r.id, 'SOURCE', 'artifact')
    const rows = doc.links.filter((l) => l.requirement === r.id)
    if (rows.length !== 1) {
      flag(r.id, rows.length ? 'DUPLICATE' : 'MISSING', 'requirement')
      continue
    }
    const row = rows[0]!
    for (const field of Object.keys(linkCodes) as (keyof typeof linkCodes)[]) {
      if (row[field] !== r[field]) flag(r.id, linkCodes[field], field)
    }
    if (row.result !== 'pass') flag(r.id, 'FAILED', 'result')
  }
  // A withdrawn proof never rewrites the earlier snapshot. The caller selects
  // the independent observation time, never an attribute of the uploaded file.
  if (checkpoint === 'revoked') {
    const { requirement, proofId } = plan.withdrawal
    flag(requirement, proofId === plan.subject.proofId ? 'REVOKED' : 'SOURCE', 'proofId')
  }
  return report(checkpoint, findings)
}
export async function readEvidence(bytes: Uint8Array, checkpoint: Checkpoint = 'recorded') {
  const decoded = decodeDocument(bytes)
  if (decoded.error) return invalid(checkpoint, decoded.error)
  return { ...(await inspectEvidence(decoded.value, checkpoint)), indexSha256: await sha(bytes) }
}
export function readAfterRevocation(bytes: Uint8Array) {
  return readEvidence(bytes, 'revoked')
}
