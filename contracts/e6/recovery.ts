import { z } from 'zod'
import { canonical, sha } from '../../src/digest'
import { decodeDocument, verifyResponses, type IssueCode } from './conformance'
import { plan, profile } from './orion-plan'
export { maxBytes } from './conformance'

// The cuts are fixed by the test plan. An observation cannot move the outage
// past a retry or omit the state immediately after recovery.
export const cuts = [
  { phase: 'before', afterStep: 9 },
  { phase: 'restored', afterStep: 9 },
  { phase: 'retried', afterStep: 11 },
  { phase: 'final', afterStep: plan.length },
] as const
const id = z.string().min(1).max(128)
const version = z.int().nonnegative()
const replySha256 = z.string().regex(/^[0-9a-f]{64}$/)
const project = z.strictObject({
  tenantId: id,
  projectId: id,
  version,
  imports: z.array(z.strictObject({ importId: id, version, replySha256 })),
  conflicts: z.array(
    z.strictObject({
      importId: id,
      expectedVersion: version,
      currentVersion: version,
      replySha256,
    }),
  ),
  decisions: z.array(
    z.strictObject({
      decisionId: id,
      importId: id,
      version,
      challengeId: id,
      proofId: id,
      replySha256,
    }),
  ),
  consumed: z.array(z.strictObject({ challengeId: id, decisionId: id })),
})
const checkpoint = z.strictObject({ phase: id, afterStep: version, projects: z.array(project) })
const envelope = z.strictObject({
  format: z.literal('solve-et-calibra/e6-recovery/1'),
  scenario: z.literal(profile.scenario),
  contractVersion: z.literal(profile.contractVersion),
  checkpoints: z.array(z.unknown()).max(2 * cuts.length),
})
type Project = z.infer<typeof project>
export type RecoveryDocument = {
  format: string
  scenario: string
  contractVersion: string
  checkpoints: z.infer<typeof checkpoint>[]
}
type Phase = (typeof cuts)[number]['phase'] | 'responses' | 'states' | 'end'
type Code =
  | IssueCode
  | 'SCOPE'
  | 'ROLLBACK'
  | 'ADVANCE'
  | 'DUPLICATE'
  | 'MISSING_ENTRY'
  | 'EXTRA_ENTRY'
  | 'CHALLENGE_REUSE'
  | 'BINDING'
type Issue = { phase: Phase; code: Code; field: string; tenantId?: string }
export type RecoveryReport = {
  ok: boolean
  checked: number
  total: number
  responsesChecked: number
  issue?: Issue
}
function failure(checked: number, responsesChecked: number, issue: Issue): RecoveryReport {
  return { ok: false, checked, total: cuts.length, responsesChecked, issue }
}
function wrong(code: Code, field: string) {
  return { code, field }
}
function repeated(values: string[]) {
  return new Set(values).size !== values.length
}

// Compare sets only after checking uniqueness. A map constructed first could
// silently discard a second booking under the same idempotency key.
function compare(expected: Project, observed: Project) {
  if (observed.version < expected.version) return wrong('ROLLBACK', 'version')
  if (observed.version > expected.version) return wrong('ADVANCE', 'version')
  if (repeated([...observed.imports, ...observed.conflicts].map((r) => r.importId)))
    return wrong('DUPLICATE', 'imports')
  if (repeated(observed.decisions.map((r) => r.decisionId))) return wrong('DUPLICATE', 'decisions')
  if (
    repeated(observed.decisions.map((r) => r.challengeId)) ||
    repeated(observed.consumed.map((r) => r.challengeId))
  )
    return wrong('CHALLENGE_REUSE', 'challengeId')

  const keys = {
    imports: 'importId',
    conflicts: 'importId',
    decisions: 'decisionId',
    consumed: 'challengeId',
  } as const
  type Row = Record<string, string | number>
  for (const name of Object.keys(keys) as (keyof typeof keys)[]) {
    const key = keys[name]
    const rows: Row[] = observed[name]
    const wanted: Row[] = expected[name]
    const index = new Map(rows.map((row) => [row[key], row]))
    for (const entry of wanted) {
      const row = index.get(entry[key])
      if (!row) return wrong('MISSING_ENTRY', name)
      for (const field of Object.keys(entry)) {
        if (row[field] !== entry[field]) return wrong('BINDING', field)
      }
    }
    if (index.size !== wanted.length) return wrong('EXTRA_ENTRY', name)
  }
}

const scopeKey = (scope: { tenantId: string; projectId: string }) =>
  JSON.stringify([scope.tenantId, scope.projectId])

export async function checkRecovery(transcript: unknown, states: unknown): Promise<RecoveryReport> {
  const verified = verifyResponses(transcript)
  if (!verified.ok) {
    const { code, field } = verified.issue
    return failure(0, verified.checked, { phase: 'responses', code, field })
  }
  const { replies } = verified
  const input = envelope.safeParse(states)
  if (!input.success)
    return failure(0, replies.length, { phase: 'states', code: 'INPUT', field: 'envelope' })

  // Start from the trusted scopes, never from a submitted before-image.
  const scopes = new Map<string, Project>()
  for (const { scope } of plan) {
    const { tenantId, projectId, initial } = scope
    const key = scopeKey(scope)
    if (!scopes.has(key))
      scopes.set(key, {
        tenantId,
        projectId,
        version: initial,
        imports: [],
        conflicts: [],
        decisions: [],
        consumed: [],
      })
  }
  let cursor = 0
  for (const [index, { phase, afterStep }] of cuts.entries()) {
    const stop = (code: Code, field: string, tenantId?: string) =>
      failure(index, replies.length, { phase, code, field, ...(tenantId ? { tenantId } : {}) })
    const raw = input.data.checkpoints[index]
    if (raw === undefined) return stop('ORDER', 'checkpoints')
    const point = checkpoint.safeParse(raw)
    if (!point.success) return stop('SCHEMA', 'checkpoint')
    if (point.data.phase !== phase) return stop('ORDER', 'phase')
    if (point.data.afterStep !== afterStep) return stop('ORDER', 'afterStep')

    // Only validated first outcomes contribute to the expected state.
    // A replay, a denial or a consumed challenge cannot book another event.
    for (; cursor < afterStep; cursor++) {
      const step = plan[cursor]!
      if ('repeat' in step || 'access' in step) continue
      const { status, body } = replies[cursor]!
      const scope = scopes.get(scopeKey(step.scope))!
      const digest = () => sha(canonical({ status, body }))
      if (step.operation === 'importProject') {
        const { importId, expectedVersion } = step.input
        if (status === 201) {
          scope.version++
          scope.imports.push({ importId, version: scope.version, replySha256: await digest() })
        } else if (body.code === 'VERSION_CONFLICT') {
          scope.conflicts.push({
            importId,
            expectedVersion,
            currentVersion: scope.version,
            replySha256: await digest(),
          })
        }
      } else if (step.operation === 'decideRelease' && status === 201) {
        const { decisionId, importId, proofId } = step.input
        const challengeId = String(body.challengeId)
        scope.decisions.push({
          decisionId,
          importId,
          version: scope.version,
          challengeId,
          proofId,
          replySha256: await digest(),
        })
        scope.consumed.push({ challengeId, decisionId })
      }
    }
    const projects = point.data.projects
    const observed = new Map(projects.map((p) => [scopeKey(p), p]))
    if (projects.length !== scopes.size || observed.size !== scopes.size)
      return stop('SCOPE', 'projects')
    for (const [key, expected] of scopes) {
      const actual = observed.get(key)
      if (!actual) return stop('SCOPE', 'projects')
      const issue = compare(expected, actual)
      if (issue) return stop(issue.code, issue.field, expected.tenantId)
    }
  }
  if (input.data.checkpoints.length !== cuts.length)
    return failure(cuts.length, replies.length, {
      phase: 'end',
      code: 'ORDER',
      field: 'checkpoints',
    })
  return { ok: true, checked: cuts.length, total: cuts.length, responsesChecked: replies.length }
}

export async function readRecovery(
  transcript: Uint8Array,
  states: Uint8Array,
): Promise<RecoveryReport> {
  const a = decodeDocument(transcript)
  if (a.error) return failure(0, 0, { phase: 'responses', code: 'INPUT', field: a.error })
  const b = decodeDocument(states)
  if (b.error) return failure(0, 0, { phase: 'states', code: 'INPUT', field: b.error })
  return checkRecovery(a.value, b.value)
}
