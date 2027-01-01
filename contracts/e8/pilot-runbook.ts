import { z } from 'zod'
import { canonical, sha } from '../../src/digest'
import { decodeDocument, maxBytes } from '../json'
import { readPilotArchive, type ArchiveCode } from './pilot-archive'
import { handoffSchema } from './pilot-handoff'
import records from '../../examples/e8/handoff-records.json'
import plan from './runbook-plan.json'

export { maxBytes }
const text = z.string().max(96)
const time = z.int().nonnegative()
const hash = z.string().regex(/^[0-9a-f]{64}$/)
const kind = z.enum(['BASELINE', 'UPDATE_FAILED', 'STOP', 'ESCALATE', 'ROLLBACK', 'VERIFY'])
const evidence = z.strictObject({
  when: z.enum(['BASELINE', 'VERIFY']),
  at: time,
  incidentId: text,
  orderId: text,
  orderVersion: time,
  version: text,
  archiveSha256: hash,
  traceSha256: hash,
  kitSha256: hash,
})
const event = z.strictObject({
  kind,
  owner: text.nullable(),
  target: text.nullable(),
  version: text,
  at: time,
  evidence: evidence.nullable(),
})
export const runbookSchema = z.strictObject({
  format: z.literal('solve-et-calibra/pilot-runbook/1'),
  profile: text,
  planSha256: hash,
  incidentId: text,
  context: handoffSchema.shape.context,
  events: z.array(event).max(12),
  // Preserve the actual UTF-8 archive, including its final newline.
  archive: z
    .string()
    .max(maxBytes)
    .regex(/^[^\uD800-\uDFFF]*$/u),
})
export type PilotRunbook = z.infer<typeof runbookSchema>
export type RunbookCode =
  | 'INPUT'
  | 'PLAN'
  | 'CONTEXT'
  | 'ARCHIVE'
  | 'BLOCKED'
  | 'RECEIPT'
  | 'ORDER'
  | 'OWNER'
  | 'TIME'
  | 'VERSION'
  | 'STOP_LATE'
  | 'ESCALATION_LATE'
  | 'RTO'
  | 'RPO'
  | 'DRILL'
  | 'EVIDENCE'
  | 'REPLAY'
const pin = '08f141de63715cbd7f5c25dc844a050d4ed6775693c31491a3b24cf6e181b322'
const boundary = {
  purpose: 'rehearsal-only',
  operatingApproval: null,
  license: null,
  independentSignature: null,
} as const
const same = (a: unknown, b: unknown) => canonical(a) === canonical(b)
export function parseRunbook(bytes: Uint8Array) {
  const raw = decodeDocument(bytes)
  if (raw.error) return null
  const parsed = runbookSchema.safeParse(raw.value)
  return parsed.success ? parsed.data : null
}

export function elapsedTimes(events: PilotRunbook['events']) {
  const start = events[1]!.at
  return {
    stopSeconds: events[2]!.at - start,
    escalateSeconds: events[3]!.at - start,
    rtoSeconds: events[5]!.at - start,
    rpoSeconds: start - events[0]!.at,
  }
}

export async function readPilotRunbook(bytes: Uint8Array) {
  const d = parseRunbook(bytes)
  const inputSha256 = d ? await sha(bytes) : null
  const stop = (code: RunbookCode, step?: number, archiveIssue?: ArchiveCode) => ({
    ...boundary,
    ok: false as const,
    inputSha256,
    issue: { code, ...(step ? { step } : {}) },
    ...(archiveIssue ? { archiveIssue } : {}),
  })
  if (!d) return stop('INPUT')
  try {
    if (d.profile !== plan.profile || d.planSha256 !== pin || (await sha(canonical(plan))) !== pin)
      return stop('PLAN')
    if (d.incidentId !== plan.incidentId || !same(d.context, plan.context)) return stop('CONTEXT')

    const { events } = d
    if (events.length !== plan.steps.length) return stop('ORDER')
    for (const [i, e] of events.entries()) {
      const expected = plan.steps[i]!
      if (e.kind !== expected.kind) return stop('ORDER', i + 1)
      if (e.owner !== expected.owner || e.target !== expected.target) return stop('OWNER', i + 1)
      if (e.version !== expected.version) return stop('VERSION', i + 1)
    }
    for (let i = 1; i < events.length; i++) {
      if (events[i]!.at <= events[i - 1]!.at) return stop('TIME', i + 1)
    }

    // A valid inventory alone does not clear a blocked handoff. Replay its actual bytes.
    const archive = await readPilotArchive(new TextEncoder().encode(d.archive))
    if (!archive.ok || !('handoff' in archive)) {
      const code = archive.issue?.code
      return stop(code === 'BLOCKED' ? 'BLOCKED' : 'ARCHIVE', undefined, code)
    }
    if (archive.inputSha256 !== plan.archiveSha256) return stop('RECEIPT')
    const drill = records.drills.find((r) => r.id === plan.drillId)
    const { recovery, targets } = archive.handoff
    const elapsed = elapsedTimes(events)
    const limits = plan.limits
    if (elapsed.stopSeconds > limits.stopSeconds) return stop('STOP_LATE', 3)
    if (elapsed.escalateSeconds > limits.escalateSeconds) return stop('ESCALATION_LATE', 4)
    if (elapsed.rtoSeconds > limits.rtoSeconds) return stop('RTO', 6)
    if (elapsed.rpoSeconds > limits.rpoSeconds) return stop('RPO', 1)
    // Shorter invented times must fail too. Four clocks come from the pinned DR-01 record.
    if (
      !drill?.external ||
      !recovery?.imageMatches ||
      recovery.drillId !== drill.id ||
      !same(records.context, d.context) ||
      targets.rtoSeconds !== limits.rtoSeconds ||
      targets.rpoSeconds !== limits.rpoSeconds
    )
      return stop('DRILL')
    for (const [i, at] of [
      [0, drill.point],
      [1, drill.outage],
      [4, drill.restored],
      [5, drill.verified],
    ] as const) {
      if (events[i]!.at !== at) return stop('DRILL', i + 1)
    }
    if (elapsed.rtoSeconds !== recovery.rtoSeconds || elapsed.rpoSeconds !== recovery.rpoSeconds)
      return stop('DRILL')
    const digest = (name: string) => archive.files.find((f) => f.name === name)!.sha256
    for (const [i, e] of events.entries()) {
      const restored = e.kind === 'VERIFY'
      const expected =
        e.kind === 'BASELINE' || restored
          ? {
              when: e.kind,
              at: e.at,
              incidentId: d.incidentId,
              orderId: d.context.orderId,
              orderVersion: d.context.orderVersion,
              version: plan.context.toolVersion,
              archiveSha256: archive.inputSha256,
              traceSha256: restored ? drill.restoredTraceSha256 : digest('trace.json'),
              kitSha256: restored ? drill.restoredKitSha256 : digest('qualification-kit.json'),
            }
          : null
      if (!same(e.evidence, expected)) return stop('EVIDENCE', i + 1)
    }
    return {
      ...boundary,
      ok: true as const,
      inputSha256,
      planSha256: pin,
      incidentId: d.incidentId,
      orderId: d.context.orderId,
      orderVersion: d.context.orderVersion,
      drillId: drill.id,
      archiveSha256: archive.inputSha256,
      completed: events.length,
      elapsed,
      restoredVersion: events[5]!.version,
    }
  } catch {
    return stop('REPLAY')
  }
}
export type RunbookReport = Awaited<ReturnType<typeof readPilotRunbook>>
