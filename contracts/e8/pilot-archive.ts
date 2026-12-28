import { z } from 'zod'
import { canonical, sha } from '../../src/digest'
import { decodeDocument, maxBytes } from '../json'
import { readChangeTrace } from '../e7/change-trace'
import { readKit } from '../e7/qualification-kit'
import { handoffSchema, parseHandoff, readHandoff, type Handoff } from './pilot-handoff'
import rules from './handoff-plan.json'
import plan from './archive-plan.json'
import trace from '../../examples/e7/cold/trace.json?raw'
import software from '../../examples/e7/cold/controller.txt?raw'
import a2l from '../../examples/e7/cold/engine.a2l?raw'
import winter from '../../examples/e7/cold/winter.cdfx?raw'
import returned from '../../examples/e7/cold/return.cdfx?raw'
import changePlan from '../../contracts/e7/change-plan.json?raw'
import kit from '../../examples/e7/qualification-kit.json?raw'
import kitPlan from '../../contracts/e7/qualification-plan.json?raw'
import policy from '../../contracts/e8/handoff-plan.json?raw'
import records from '../../examples/e8/handoff-records.json?raw'

export { maxBytes }
const utf8 = new TextEncoder()
const json = (value: unknown) => JSON.stringify(value, null, 2) + '\n'
const hash = z.string().regex(/^[0-9a-f]{64}$/)
const name = z.string().max(96)
const descriptor = z.strictObject({ name, size: z.int().nonnegative().max(maxBytes), sha256: hash })
// A lone surrogate would silently become a replacement character on UTF-8 encoding.
const file = z.strictObject({ name, text: z.string().regex(/^[^\uD800-\uDFFF]*$/u) })
export const archiveSchema = z.strictObject({
  format: z.literal('solve-et-calibra/pilot-archive/1'),
  profile: name,
  planSha256: hash,
  context: handoffSchema.shape.context,
  manifestSha256: hash,
  manifest: z.array(descriptor).max(24),
  files: z.array(file).max(24),
})
export type PilotArchive = z.infer<typeof archiveSchema>
type Entry = z.infer<typeof file>
export type ArchiveCode =
  | 'INPUT'
  | 'RECEIPT'
  | 'PLAN'
  | 'CONTEXT'
  | 'MISSING'
  | 'DUPLICATE'
  | 'EXTRA'
  | 'ORDER'
  | 'MANIFEST'
  | 'SIZE'
  | 'DIGEST'
  | 'SOURCE'
  | 'FORM'
  | 'REPORT'
  | 'REPLAY'
  | 'BLOCKED'
type Issue = { code: ArchiveCode; file?: string }
const boundary = {
  purpose: 'rehearsal-only',
  operatingApproval: null,
  license: null,
  independentSignature: null,
} as const
const planSha256 = 'f3e30dea8e54aeb732f8d9ec32b7220d45c930e7ba8c7e557c1342594127e4a0'
const originals = [
  trace,
  software,
  a2l,
  winter,
  returned,
  changePlan,
  kit,
  kitPlan,
  policy,
  records,
]
const fixed = plan.pinned.length
const names = [...plan.pinned.map((p) => p.name), ...plan.generated]
const same = (a: unknown, b: unknown) => canonical(a) === canonical(b)
const digest = (a: unknown) => sha(canonical(a))
const describe = async ({ name, text }: Entry) => {
  const bytes = utf8.encode(text)
  return { name, size: bytes.length, sha256: await sha(bytes) }
}
const stop = (issue: Issue) => ({ ...boundary, ok: false as const, issue })

// Never use received filenames for file access. Check both inventories before indexing.
function inventory(entries: { name: string }[]): Issue | undefined {
  const seen = new Set<string>()
  for (const { name } of entries) {
    if (!names.includes(name)) return { code: 'EXTRA' }
    if (seen.has(name)) return { code: 'DUPLICATE', file: name }
    seen.add(name)
  }
  const missing = names.find((n) => !seen.has(n))
  if (missing) return { code: 'MISSING', file: missing }
  if (entries.some((x, i) => x.name !== names[i])) return { code: 'ORDER' }
}

// The two variable files are restricted to the vocabulary of this exercise.
// Incomplete and stale records are valid evidence of a *blocked* handoff.
function synthetic(d: Handoff) {
  const known = (ref: Handoff['items'][number]['evidence']) =>
    !ref ||
    rules.proofs.some((p) => p.id === ref.id && p.sha256 === ref.sha256 && ref.version <= p.version)
  return (
    same(d.context, plan.context) &&
    d.profile === rules.profile &&
    same(d.targets, rules.targets) &&
    (d.drillId === null ||
      rules.proofs.some((p) => p.id === d.drillId && p.id.startsWith('DR-'))) &&
    d.items.every(
      (i) =>
        rules.items.some(
          (s) =>
            s.id === i.id && s.owner === i.owner && s.scope === i.scope && i.version === s.version,
        ) && known(i.evidence),
    ) &&
    d.deviations.every(
      (v) => v.id === rules.deviation.id && v.item === rules.deviation.item && known(v.resolution),
    )
  )
}

async function replayForm(bytes: Uint8Array) {
  const d = parseHandoff(bytes)
  if (!d || !synthetic(d) || d.planSha256 !== (await digest(rules))) return null
  const r = await readHandoff(bytes)
  if (!('rows' in r)) throw Error('REPLAY')
  return { version: 1, ...r }
}

export async function createPilotArchive(handoff: Uint8Array) {
  if (handoff.length > maxBytes) throw Error('SIZE')
  const bytes = Uint8Array.from(handoff)
  const result = await replayForm(bytes)
  if (!result) throw Error('FORM')
  const texts = [
    ...originals,
    new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes),
    json(result),
  ]
  const files = names.map((name, i) => ({ name, text: texts[i]! }))
  const manifest = await Promise.all(files.map(describe))
  if ((await digest(plan)) !== planSha256 || !same(manifest.slice(0, fixed), plan.pinned))
    throw Error('SOURCE')
  const doc: PilotArchive = {
    format: 'solve-et-calibra/pilot-archive/1',
    profile: plan.profile,
    planSha256,
    context: plan.context,
    manifestSha256: await digest(manifest),
    manifest,
    files,
  }
  const output = utf8.encode(json(doc))
  if (output.length > maxBytes) throw Error('SIZE')
  return output
}

export const maxReceiptBytes = 66
export async function readPilotArchive(bytes: Uint8Array, receipt?: Uint8Array) {
  const raw = decodeDocument(bytes)
  const parsed = raw.error ? null : archiveSchema.safeParse(raw.value)
  if (!parsed?.success) return stop({ code: 'INPUT' })
  const doc = parsed.data
  try {
    const expected =
      receipt && receipt.length <= maxReceiptBytes
        ? new TextDecoder('utf-8', { ignoreBOM: true }).decode(receipt)
        : ''
    if (receipt && !/^[0-9a-f]{64}(?:\r?\n)?$/.test(expected))
      return stop({ code: 'INPUT', file: 'pilot-archive.sha256' })
    const inputSha256 = await sha(bytes)
    if (receipt && expected.slice(0, 64) !== inputSha256) return stop({ code: 'RECEIPT' })
    if (
      doc.planSha256 !== planSha256 ||
      doc.profile !== plan.profile ||
      (await digest(plan)) !== planSha256
    )
      return stop({ code: 'PLAN' })
    if (!same(doc.context, plan.context)) return stop({ code: 'CONTEXT' })
    const problem = inventory(doc.manifest) ?? inventory(doc.files)
    if (problem) return stop(problem)
    if (doc.manifestSha256 !== (await digest(doc.manifest))) return stop({ code: 'MANIFEST' })
    const actual = await Promise.all(doc.files.map(describe))
    for (const [i, entry] of actual.entries()) {
      const declared = doc.manifest[i]!
      if (entry.size !== declared.size) return stop({ code: 'SIZE', file: entry.name })
      if (entry.sha256 !== declared.sha256) return stop({ code: 'DIGEST', file: entry.name })
      if (i < fixed && !same(entry, plan.pinned[i]))
        return stop({ code: 'SOURCE', file: entry.name })
    }
    // All ten original sources now match the independently fixed profile.
    // Replay the actual incoming documents, without trusting the included verdict.
    const text = (name: string) => doc.files[names.indexOf(name)]!.text
    const get = (name: string) => utf8.encode(text(name))
    const [history, qualification, handoff] = await Promise.all([
      readChangeTrace(get('trace.json')),
      readKit(get('qualification-kit.json')),
      replayForm(get('pilot-handoff.json')),
    ])
    if (!history.ok || !qualification.ok) return stop({ code: 'REPLAY' })
    if (!handoff) return stop({ code: 'FORM', file: 'pilot-handoff.json' })
    if (text('pilot-handoff-report.json') !== json(handoff))
      return stop({ code: 'REPORT', file: 'pilot-handoff-report.json' })
    const issue: Issue | undefined = handoff.ok
      ? undefined
      : { code: 'BLOCKED', file: 'pilot-handoff.json' }
    return {
      ...boundary,
      ok: handoff.ok,
      profile: plan.profile,
      planSha256,
      inputSha256,
      receiptMatched: receipt ? true : null,
      manifestSha256: doc.manifestSha256,
      complete: actual.length,
      required: names.length,
      files: actual,
      handoff,
      ...(issue ? { issue } : {}),
    }
  } catch {
    return stop({ code: 'REPLAY' })
  }
}
export type ArchiveReport = Awaited<ReturnType<typeof readPilotArchive>>
