import { z } from 'zod'
import { canonical } from '../../src/digest'
import { plan, profile, type Step } from './orion-plan'
import { responseSchema } from './schema'

export const maxBytes = 256 * 1024
const envelope = z.strictObject({
  format: z.literal(profile.format),
  contractVersion: z.literal(profile.contractVersion),
  scenario: z.literal(profile.scenario),
  responses: z.array(z.unknown()).max(2 * plan.length),
})
const reply = z.strictObject({
  step: z.string(),
  status: z.number().int(),
  body: z.record(z.string(), z.unknown()),
})
type Reply = z.infer<typeof reply>
type Body = Reply['body']
export type IssueCode =
  | 'INPUT'
  | 'ORDER'
  | 'MISSING'
  | 'EXTRA'
  | 'SCHEMA'
  | 'STATUS'
  | 'TENANT'
  | 'PROJECT'
  | 'REPLAY'
  | 'COLLISION'
  | 'CONFLICT'
  | 'OFFLINE_WRITE'
  | 'VERSION'
  | 'ARTIFACT'
  | 'ACCESS'
  | 'RULES'
  | 'CHALLENGE'
  | 'EXPIRED'
  | 'DECISION'
  | 'REUSE'
  | 'EXPORT'
type Issue = { code: IssueCode; field: string; step: string; index: number }
export type Report = { ok: boolean; checked: number; total: number; issue?: Issue }

function mismatch(code: IssueCode, field: string) {
  return { code, field }
}
function compare(actual: Reply, status: number, expected: Body, code: IssueCode) {
  if (actual.status !== status) return mismatch(code, 'status')
  for (const [field, value] of Object.entries(expected)) {
    if (!Object.hasOwn(actual.body, field) || canonical(actual.body[field]) !== canonical(value))
      return mismatch(code, field)
  }
}

// History contains only validated observations. Comparing against it catches
// a valid-looking replacement of an earlier result after the head advances.
function inspect(
  step: Step,
  actual: Reply,
  history: Map<string, Reply>,
  heads: Map<string, number>,
) {
  const { scope, operation, input } = step
  const { tenantId, projectId } = scope
  const body = actual.body
  const schema = responseSchema(operation, actual.status)
  if (!schema) return mismatch('STATUS', 'status')
  if (!schema.safeParse(body).success) return mismatch('SCHEMA', 'body')
  if ('access' in step) return compare(actual, 403, { code: 'FORBIDDEN' }, 'ACCESS')
  if ('tenantId' in body && body.tenantId !== tenantId) return mismatch('TENANT', 'tenantId')
  if ('projectId' in body && body.projectId !== projectId) return mismatch('PROJECT', 'projectId')
  if ('repeat' in step) {
    const first = history.get(step.repeat)!
    return compare(actual, first.status, first.body, 'REPLAY')
  }
  const key = JSON.stringify([tenantId, projectId])
  const version = heads.get(key) ?? scope.initial
  if (operation === 'importProject') {
    if (step.step === 'collision') return compare(actual, 409, { code: 'ID_REUSE' }, 'COLLISION')
    const { expectedVersion, ...content } = input
    if (expectedVersion !== version) {
      if (actual.status === 201) return mismatch('OFFLINE_WRITE', 'status')
      return compare(
        actual,
        409,
        { code: 'VERSION_CONFLICT', expectedVersion, currentVersion: version },
        'CONFLICT',
      )
    }
    if (actual.status !== 201 || body.version !== version + 1)
      return mismatch('VERSION', actual.status === 201 ? 'version' : 'status')
    const issue = compare(actual, 201, content, 'ARTIFACT')
    if (!issue) heads.set(key, version + 1)
    return issue
  }

  const source = history.get(step.step === 'current' ? 'reconciled' : 'graz')!.body
  const binding = {
    importId: source.importId,
    version: source.version,
    revision: source.revision,
    modelSha256: source.modelSha256,
    evidenceSha256: source.evidenceSha256,
  }
  if (operation === 'checkImport') {
    if (actual.status !== 200) return mismatch('STATUS', 'status')
    if (body.version !== version) return mismatch('VERSION', 'version')
    const issue = compare(actual, 200, binding, 'ARTIFACT')
    if (issue) return issue
    const rules = body.rules as { ruleId: string; status: string }[]
    const ids = rules.map((r) => r.ruleId).sort()
    if (!body.passed || rules.some((r) => r.status !== 'pass') || ids.join(',') !== 'GT-01,GT-02')
      return mismatch('RULES', 'rules')
    return
  }
  if (operation === 'requestChallenge') {
    const issue = compare(
      actual,
      201,
      {
        ...binding,
        decisionId: input.decisionId,
        profile: input.profile,
        decision: input.decision,
        signerSiteId: step.actor.siteId,
        actorId: step.actor.actorId,
        role: 'calibration-pilot',
      },
      'CHALLENGE',
    )
    if (issue) return issue
    const until = Date.parse(String(body.expiresAt))
    if (!Number.isFinite(until) || until <= Date.parse('2026-03-01T10:01:00Z'))
      return mismatch('EXPIRED', 'expiresAt')
    return
  }
  if (operation === 'decideRelease') {
    if (step.step === 'spent') return compare(actual, 422, { code: 'CHALLENGE_INVALID' }, 'REUSE')
    const { expiresAt: _, ...bound } = history.get('challenge')!.body
    return compare(actual, 201, { ...bound, proofId: input.proofId }, 'DECISION')
  }
  // An export is historical, even if a newer import has already been checked.
  return compare(
    actual,
    200,
    {
      ...history.get('release')!.body,
      siteId: source.siteId,
      buildId: source.buildId,
      projectSha256: source.projectSha256,
      vehicleId: source.vehicleId,
    },
    'EXPORT',
  )
}

function failure(checked: number, code: IssueCode, field: string) {
  return {
    ok: false as const,
    total: plan.length,
    checked,
    issue: { code, field, index: checked + 1, step: plan[checked]?.step ?? 'end' },
  }
}

// Recovery also needs the validated responses, without reparsing the input or
// exposing message bodies in either CLI report.
export function verifyResponses(value: unknown) {
  const input = envelope.safeParse(value)
  if (!input.success) return failure(0, 'INPUT', 'envelope')
  const history = new Map<string, Reply>()
  const heads = new Map<string, number>()
  const rows = input.data.responses
  for (const [index, step] of plan.entries()) {
    if (index >= rows.length) return failure(index, 'MISSING', 'step')
    const parsed = reply.safeParse(rows[index])
    if (!parsed.success) return failure(index, 'SCHEMA', 'response')
    if (parsed.data.step !== step.step) return failure(index, 'ORDER', 'step')
    const issue = inspect(step, parsed.data, history, heads)
    if (issue) return failure(index, issue.code, issue.field)
    history.set(step.step, parsed.data)
  }
  if (rows.length !== plan.length) return failure(plan.length, 'EXTRA', 'step')
  return { ok: true as const, replies: Array.from(history.values()) }
}

export function checkSequence(value: unknown): Report {
  const result = verifyResponses(value)
  if (!result.ok) return result
  return { ok: true, total: plan.length, checked: plan.length }
}

export function decodeDocument(bytes: Uint8Array) {
  if (!bytes.length || bytes.length > maxBytes) return { error: 'bytes' } as const
  let raw: unknown
  try {
    const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
    raw = JSON.parse(text)
    // Each colon outside a JSON string denotes one property. A duplicate,
    // even with escaped spelling, would disappear from the decoded key count.
    let keys = 0
    for (const token of text.matchAll(/"(?:[^"\\]|\\.)*"|:/g)) if (token[0] === ':') keys++
    function count(value: unknown, depth: number) {
      if (!value || typeof value !== 'object') return
      if (depth > 12) throw Error('depth')
      if (!Array.isArray(value)) {
        if (Object.hasOwn(value, '__proto__')) throw Error('field')
        keys -= Object.keys(value).length
      }
      for (const field of Object.values(value)) count(field, depth + 1)
    }
    count(raw, 0)
    if (keys !== 0) return { error: 'duplicate' } as const
  } catch {
    return { error: 'json' } as const
  }
  return { value: raw }
}

export function readSequence(bytes: Uint8Array): Report {
  const result = decodeDocument(bytes)
  return result.error ? failure(0, 'INPUT', result.error) : checkSequence(result.value)
}
