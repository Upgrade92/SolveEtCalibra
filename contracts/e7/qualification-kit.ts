import { z } from 'zod'
import { canonical, sha } from '../../src/digest'
import { decodeDocument } from '../json'
import { changeCase } from './change-cases'
import { readChangeTrace } from './change-trace'
import rules from './change-plan.json?raw'
import plan from './qualification-plan.json'
import reference from '../../examples/e7/qualification-kit.json'

export { maxBytes } from '../json'
const text = z.string().max(96)
const hash = z.string().regex(/^[0-9a-f]{64}$/)
const note = z.strictObject({ de: z.string().max(1500), en: z.string().max(1500) })
const observation = z.strictObject({
  test: text,
  code: text,
  field: text,
  inputSha256: hash,
  reportSha256: hash,
})
const proof = z.strictObject({
  id: text,
  version: z.int().nonnegative(),
  requirement: text,
  toolVersion: text,
  planSha256: hash,
  control: observation,
  challenge: observation,
})
export const kitSchema = z.strictObject({
  format: z.literal('solve-et-calibra/qualification-kit/1'),
  profile: text,
  tool: z.strictObject({
    name: text,
    version: text,
    configuration: text,
    mode: text,
    orderId: text,
    orderVersion: z.int().positive(),
  }),
  planSha256: hash,
  assessment: z.strictObject({
    use: note,
    limits: note,
    impact: note,
    detection: note,
    method: note,
    criteria: note,
  }),
  change: z.strictObject({
    action: z.enum(['retest', 'reuse']).nullable(),
    summary: note,
    reason: note,
    affected: z.array(text).max(32),
    previousBasisSha256: hash.nullable(),
  }),
  analysis: z
    .array(
      z.strictObject({
        requirement: text,
        effect: text,
        control: text,
        challenge: text,
        evidence: text,
        title: note,
        failure: note,
        detection: note,
      }),
    )
    .max(32),
  evidence: z.array(proof).max(32),
  independentReview: z.null(),
  tcl: z.null(),
  approval: z.null(),
})
export type Kit = z.infer<typeof kitSchema>
export type Note = z.infer<typeof note>
type Proof = z.infer<typeof proof>
type Spec = (typeof plan.cases)[number]
const digest = (v: unknown) => sha(canonical(v))
const same = (a: unknown, b: unknown) => canonical(a) === canonical(b)
const planSha256 = '55eed1033c1c3f3cdd1888dcf2e0d6c3d27a8fa03b875fd2635d5d693442e066'
// Only this published synthetic example can serve as the previous assessment.
const priorBasis = 'b050c50db3d0a6559c7e5c03fdd6cc6107531f42a7c759bc991f1d4662c4d639'
const boundary = {
  purpose: 'completeness-only',
  independentReview: null,
  tcl: null,
  approval: null,
} as const
const mutations = {
  scope: 'scope',
  build: 'build',
  later: 'later',
  foreign: 'foreign',
  axes: 'axes',
  raw: 'raw',
  revoked: 'clean',
} as const

// One shared positive control, seven separately checked negative observations.
// A rejection for the wrong reason must fail, even if a submitted report agrees.
export async function replayKit() {
  const bytes = changeCase('clean')
  const baseline = await readChangeTrace(bytes)
  if (
    !('forward' in baseline) ||
    !baseline.ok ||
    baseline.traceSha256 !== plan.traceSha256 ||
    baseline.forward.orderId !== plan.tool.orderId ||
    baseline.history.orderVersion !== plan.tool.orderVersion ||
    !same(baseline.forward.targets, ['B', 'C']) ||
    !same(baseline.forward.excluded, ['A']) ||
    !same(baseline.delta.map((d) => d.key).sort(), ['IdleSpeed', 'StartSpeed[0]']) ||
    (await sha(rules)) !== plan.rulesSha256 ||
    (await digest(plan)) !== planSha256
  )
    throw Error('CONTROL')
  const control = {
    code: 'ACCEPT',
    field: baseline.forward.orderId,
    inputSha256: baseline.traceSha256,
    reportSha256: await digest(baseline),
  }
  return Promise.all(
    plan.cases.map(async (spec) => {
      const revoked = spec.scenario === 'revoked'
      const result = await readChangeTrace(
        changeCase(mutations[spec.scenario as keyof typeof mutations]),
        revoked ? 'revoked' : 'release',
      )
      if (
        !('traceSha256' in result) ||
        result.ok ||
        !result.issue ||
        !same(result.issue, spec.expected) ||
        (revoked
          ? !('history' in result) ||
            !same(result.history, baseline.history) ||
            !same(result.recheck, ['B', 'C']) ||
            !same(result.paths[0], baseline.paths[0])
          : 'history' in result)
      )
        throw Error(spec.requirement)
      return {
        id: spec.evidence,
        version: plan.version,
        requirement: spec.requirement,
        toolVersion: plan.tool.version,
        planSha256,
        control: { test: spec.control, ...control },
        challenge: {
          test: spec.challenge,
          ...result.issue,
          inputSha256: result.traceSha256,
          reportSha256: await digest(result),
        },
      } satisfies Proof
    }),
  )
}

export type FindingCode =
  | 'INCOMPLETE'
  | 'TOOL'
  | 'PLAN'
  | 'MISSING'
  | 'DUPLICATE'
  | 'LINK'
  | 'EXTRA'
  | 'STALE'
  | 'RESULT'
  | 'CHANGE'
  | 'REUSE'
type Finding = { code: FindingCode; field: string; requirement?: string }
function filled(n: Note) {
  return Boolean(n.de.trim() || n.en.trim())
}
function checkRow(doc: Kit, s: Spec, observed: Proof) {
  const findings: Finding[] = []
  const add = (code: FindingCode, field: string) =>
    findings.push({ code, field, requirement: s.requirement })
  const links = doc.analysis.filter((a) => a.requirement === s.requirement)
  const proofs = doc.evidence.filter((p) => p.id === s.evidence)
  const link = links[0],
    record = proofs[0]
  if (!link || links.length !== 1) add(link ? 'DUPLICATE' : 'MISSING', 'analysis')
  if (link) {
    for (const k of ['effect', 'control', 'challenge', 'evidence'] as const)
      if (link[k] !== s[k]) add('LINK', k)
    for (const k of ['title', 'failure', 'detection'] as const)
      if (!filled(link[k])) add('INCOMPLETE', k)
  }
  if (!record || proofs.length !== 1) add(record ? 'DUPLICATE' : 'MISSING', 'evidence')
  if (record) {
    if (record.requirement !== s.requirement) add('LINK', 'requirement')
    for (const k of ['version', 'toolVersion', 'planSha256'] as const)
      if (record[k] !== observed[k]) add('STALE', k)
    for (const k of ['control', 'challenge'] as const) {
      const a = record[k],
        b = observed[k]
      if (a.test !== b.test) add('LINK', k + '.test')
      if (a.inputSha256 !== b.inputSha256) add('STALE', k + '.inputSha256')
      for (const f of ['code', 'field', 'reportSha256'] as const)
        if (a[f] !== b[f]) add('RESULT', k + '.' + f)
    }
  }
  return { requirement: s.requirement, ok: !findings.length, findings, observed }
}

// Bytes from outside the application must first pass parseKit.
export async function inspectKit(doc: Kit) {
  const findings: Finding[] = []
  const add = (code: FindingCode, field: string) => findings.push({ code, field })
  if (doc.planSha256 !== planSha256 || doc.profile !== plan.profile) add('PLAN', 'planSha256')
  if (!same(doc.tool, plan.tool)) add('TOOL', 'tool')
  for (const [k, v] of Object.entries(doc.assessment))
    if (!filled(v)) add('INCOMPLETE', 'assessment.' + k)
  const requirements = plan.cases.map((s) => s.requirement)
  if (doc.analysis.some((a) => !requirements.includes(a.requirement))) add('EXTRA', 'analysis')
  if (doc.evidence.some((p) => !plan.cases.some((s) => s.evidence === p.id)))
    add('EXTRA', 'evidence')
  const { change, ...basis } = doc
  const basisSha256 = await digest(basis)
  if (
    !filled(change.summary) ||
    !filled(change.reason) ||
    !change.action ||
    !same(change.affected.toSorted(), requirements.toSorted())
  )
    add('CHANGE', 'change')
  if (
    change.action === 'reuse'
      ? change.previousBasisSha256 !== priorBasis || basisSha256 !== priorBasis
      : change.previousBasisSha256 !== null
  )
    add('REUSE', 'change.previousBasisSha256')
  if (change.action === 'reuse') {
    // The sample explains why a retest is necessary. It cannot explain reuse.
    const normalize = (s: string) => s.trim().replace(/\s+/gu, ' ')
    const retest = Object.values(reference.change.reason).map(normalize)
    if (
      !Object.values(change.reason)
        .map(normalize)
        .some((s) => s && !retest.includes(s))
    )
      add('REUSE', 'change.reason')
  }
  const proofs = await replayKit()
  const rows = plan.cases.map((s, i) => checkRow(doc, s, proofs[i]!))
  findings.push(...rows.flatMap((r) => r.findings))
  return {
    ...boundary,
    ok: findings.length === 0,
    profile: plan.profile,
    planSha256,
    basisSha256,
    complete: rows.filter((r) => r.ok).length,
    required: rows.length,
    findings,
    rows,
    ...(findings.length ? { issue: findings[0]! } : {}),
  }
}

export function parseKit(bytes: Uint8Array) {
  const input = decodeDocument(bytes)
  if (input.error) return null
  const parsed = kitSchema.safeParse(input.value)
  return parsed.success ? parsed.data : null
}
export async function readKit(bytes: Uint8Array) {
  const doc = parseKit(bytes)
  if (!doc) return { ...boundary, ok: false as const, issue: { code: 'INPUT' as const } }
  try {
    const inputSha256 = await sha(bytes)
    return { ...(await inspectKit(doc)), inputSha256 }
  } catch {
    return { ...boundary, ok: false as const, issue: { code: 'REPLAY' as const } }
  }
}
export type KitReport = Awaited<ReturnType<typeof readKit>>
