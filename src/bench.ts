import { z } from 'zod'
import type { Project, User } from './core'
import { sha } from './digest'
import { check } from './image'
import { safe } from './formats'
const id = z.string().refine(safe)
const hash = z.string().regex(/^[0-9a-f]{64}$/)
export const benchPolicy = z.strictObject({
  kind: z.literal('benchPolicy'),
  v: id,
  version: z.number().int().positive(),
  bench: id,
  setup: id,
})
export const benchReport = z.strictObject({
  kind: z.literal('benchReport'),
  v: id,
  text: z.string().min(1).max(65536),
  digest: hash,
})
export const revokeBench = z.strictObject({ kind: z.literal('revokeBench'), v: id, id })
export const benchDocument = z.strictObject({
  format: z.literal('solve-et-calibra/bench/1'),
  id,
  xcu: id,
  revision: hash,
  policy: hash,
  bench: id,
  setup: id,
  date: z.iso.date(),
  until: z.iso.date(),
  result: z.enum(['pass', 'fail']),
  summary: z.string().min(1).max(2000),
})
type BenchCommand =
  z.infer<typeof benchPolicy> | z.infer<typeof benchReport> | z.infer<typeof revokeBench>
type Policy = { bench: string; setup: string; version: number; hash: string }
export type Receipt = z.infer<typeof benchDocument> & {
  digest: string
  event: string
  revoked?: string
}
export type Registry = {
  policies: Record<string, Policy>
  reports: Record<string, Receipt>
  latest: Record<string, string>
}
export function benchStatus(p: Project, v: string, day: string) {
  const { xcu, head } = p.variants[v]!,
    policy = p.bench?.policies[xcu]
  if (!policy) return undefined
  const id = p.bench!.latest[head]
  const receipt = id ? p.bench!.reports[id] : undefined
  const reason = !receipt
    ? 'MISSING'
    : receipt.policy !== policy.hash
      ? 'POLICY'
      : receipt.revoked
        ? 'REVOKED'
        : receipt.result === 'fail'
          ? 'FAIL'
          : receipt.date > day || receipt.until < day
            ? 'EXPIRED'
            : 'PASS'
  return { policy, receipt, reason, xcu } as const
}
export function benchAllows(p: Project, v: string, day: string) {
  const status = benchStatus(p, v, day)
  return !status || status.reason === 'PASS'
}
export type BenchReason = NonNullable<ReturnType<typeof benchStatus>>['reason']
export async function register(
  p: Project,
  cmd: BenchCommand,
  user: User,
  day: string,
  event: string,
): Promise<Registry> {
  check(user === 'authority', 'FORBIDDEN')
  const state: Registry = p.bench ?? { policies: {}, reports: {}, latest: {} }
  const { xcu, head } = p.variants[cmd.v]!
  const policy = state.policies[xcu]
  if (cmd.kind === 'benchPolicy') {
    check(cmd.version === (policy?.version ?? 0) + 1, 'BENCH_VERSION')
    const { version, setup, bench } = cmd
    return {
      ...state,
      policies: { ...state.policies, [xcu]: { version, setup, bench, hash: event } },
    }
  }
  if (cmd.kind === 'revokeBench') {
    const old = state.reports[cmd.id]
    check(old && !old.revoked && old.xcu === xcu && old.revision === head, 'BENCH_SCOPE')
    return { ...state, reports: { ...state.reports, [cmd.id]: { ...old, revoked: event } } }
  }
  check(new TextEncoder().encode(cmd.text).length <= 65536, 'SIZE')
  check((await sha(cmd.text)) === cmd.digest, 'BENCH_HASH')
  let data: z.infer<typeof benchDocument>
  try {
    data = benchDocument.parse(JSON.parse(cmd.text))
    // The strict profile is flat and all values are strings. Each property
    // must account for exactly two string tokens. A duplicate (including an
    // escaped key) contributes at least one extra token before JSON.parse.
    const strings = cmd.text.match(/"(?:[^"\\]|\\.)*"/g)
    check(strings?.length === 2 * Object.keys(data).length && data.summary.trim(), 'BENCH_FORMAT')
  } catch {
    throw Error('BENCH_FORMAT')
  }
  check(
    policy &&
      data.policy === policy.hash &&
      data.xcu === xcu &&
      data.revision === head &&
      data.bench === policy.bench &&
      data.setup === policy.setup &&
      data.date <= day &&
      day <= data.until,
    'BENCH_SCOPE',
  )
  check(!state.reports[data.id], 'DUPLICATE')
  const receipt = { ...data, digest: cmd.digest, event }
  return {
    ...state,
    reports: { ...state.reports, [data.id]: receipt },
    latest: { ...state.latest, [head]: data.id },
  }
}
