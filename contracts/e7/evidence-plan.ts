import { z } from 'zod'
import { decodeDocument, maxBytes } from '../json'
import { benchDocument } from '../../src/bench'
import { canonical, sha } from '../../src/digest'
import {
  decode,
  encode,
  expandedModule,
  invalidAxisPoints,
  parseA2L,
  physical,
  readParameterImage,
  safe,
} from '../../src/formats'
import { inspectReadback, receiptSchema, type Plan } from './tool-readback'

export { maxBytes }
export const stages = ['order', 'build', 'a2l', 'delta', 'readback', 'bench', 'vehicle'] as const
export type Stage = (typeof stages)[number]
const id = z
  .string()
  .max(128)
  .regex(/^[A-Za-z0-9][A-Za-z0-9_.-]*$/)
const hash = z.string().regex(/^[0-9a-f]{64}$/)
const version = z.int().positive()
const project = { tenantId: id, projectId: id }
const context = { ...project, planId: id, planVersion: version }
const identity = { id, version }
const requirement = z.strictObject({ ...identity, kind: z.enum(stages), sha256: hash })
export const evidencePlanSchema = z.strictObject({
  format: z.literal('solve-et-calibra/evidence-plan/1'),
  ...context,
  asOf: z.iso.date(),
  run: id,
  policy: z.strictObject({ bench: id, setup: id, version }),
  requirements: z.array(requirement).max(38),
})
const base = { ...project, ...identity }
const linked = { ...base, parentSha256: hash }
const configuration = { xcu: id, hardware: id, softwareId: id, rxswin: id }
const transition = { from: id, to: id }
const point = { key: z.string().refine(safe), unit: z.string().max(64) }
const change = z.strictObject({ ...point, fromRaw: z.number(), toRaw: z.number() })
const evidence = z.discriminatedUnion('kind', [
  z.strictObject({
    ...base,
    kind: z.literal('order'),
    ...transition,
    owner: id,
    reason: z.string().max(500).regex(/\S/),
    allowed: z
      .array(z.strictObject({ ...point, min: z.number(), max: z.number() }))
      .min(1)
      .max(512),
  }),
  z.strictObject({
    ...linked,
    kind: z.literal('build'),
    ...configuration,
    module: id,
    softwareSha256: hash,
    a2lSha256: hash,
  }),
  z.strictObject({ ...linked, kind: z.literal('a2l'), module: id, a2lSha256: hash }),
  z.strictObject({
    ...linked,
    kind: z.literal('delta'),
    ...transition,
    baselineSha256: hash,
    imageSha256: hash,
    revision: hash,
    changes: z.array(change).min(1).max(512),
  }),
  z.strictObject({
    ...linked,
    kind: z.literal('readback'),
    planSha256: hash,
    receiptSha256: hash,
    captureSha256: hash,
  }),
  z.strictObject({ ...linked, kind: z.literal('bench'), document: benchDocument }),
  z.strictObject({
    ...linked,
    kind: z.literal('vehicle'),
    ...configuration,
    stand: id,
    revision: hash,
  }),
])
// Original UTF-8 bytes are carried as strings, never as paths or URLs.
const original = z
  .string()
  .min(1)
  .refine((s) => !/[\uD800-\uDFFF]/u.test(s))
export const sourcesSchema = z.strictObject({
  format: z.literal('solve-et-calibra/evidence-sources/1'),
  ...context,
  records: z.array(evidence).max(38),
  originals: z.strictObject({
    software: original,
    a2l: original,
    baseline: original,
    image: original,
    readbackPlan: original,
    handoff: original,
    receipt: original,
    capture: original,
  }),
})
export type EvidencePlan = z.infer<typeof evidencePlanSchema>
export type Sources = z.infer<typeof sourcesSchema>
type Evidence = z.infer<typeof evidence>
type Part<K extends Stage> = Extract<Evidence, { kind: K }>
type Node = z.infer<typeof requirement>
type Change = z.infer<typeof change> & { from: number; to: number }
export type EvidenceFiles = [pin: Uint8Array, definition: Uint8Array, input: Uint8Array]
type Issue = {
  code:
    | 'INPUT'
    | 'PIN'
    | 'CONTEXT'
    | 'MISSING'
    | 'DUPLICATE'
    | 'EXTRA'
    | 'DIGEST'
    | 'LINK'
    | 'ORIGINAL'
    | 'SCOPE'
    | 'DELTA'
    | 'READBACK'
    | 'BENCH'
    | 'VEHICLE'
  stage: Stage | 'plan' | 'sources'
  field: string
}
export type EvidenceReport = {
  profile: 'E7.2a/1'
  fieldAcceptance: 'open'
  ok: boolean
  hashes: { plan?: string; sources?: string }
  checked: number
  vehicles: number
  cells: number
  routes?: string[][]
  issue?: Issue
}
type Trace = {
  tenantId: string
  projectId: string
  planId: string
  planVersion: number
  asOf: string
  orderId: string
  vehicles: string[]
  changes: Change[]
  revision: string
  paths: { vehicle: string; forward: Node[]; reverse: Node[] }[]
}
export type EvidenceInspection = { report: EvidenceReport; trace?: Trace }
const digest = (v: unknown) => sha(canonical(v))
const bytes = (text: string) => new TextEncoder().encode(text)
const key = (r: { kind: Stage; id: string }) => r.kind + ':' + r.id

// Read both full images under one layout. Reconstruct the target bytes from
// the baseline and the declared edits, retaining all unrelated bits.
function compareImages(
  originals: Sources['originals'],
  plan: Plan,
  order: Part<'order'>,
  delta: Part<'delta'>,
): Change[] | 'SCOPE' | 'DELTA' {
  if (order.from === order.to || order.from !== delta.from || order.to !== delta.to) return 'SCOPE'
  const mod = expandedModule(originals.a2l, plan.module)
  if (mod.kind !== 'selected') return 'DELTA'
  const before = decode(originals.baseline, plan.imageFormat),
    after = decode(originals.image, plan.imageFormat)
  const schema = parseA2L(mod.source, before)
  const { patch: raw, reserved } = readParameterImage(schema, before)
  const { patch: target } = readParameterImage(schema, after)
  const full = (data: typeof raw) =>
    Object.keys(data).length === plan.cells.length &&
    plan.cells.every((c) => Object.hasOwn(data, c.key))
  if (
    !full(raw) ||
    !full(target) ||
    Object.keys(schema.params).length !== plan.cells.length ||
    invalidAxisPoints(schema, raw).size
  )
    return 'DELTA'
  const scope = new Map(order.allowed.map((a) => [a.key, a]))
  if (
    scope.size !== order.allowed.length ||
    order.allowed.some((a) => a.min > a.max || schema.params[a.key]?.unit !== a.unit)
  )
    return 'SCOPE'
  const changes: Change[] = []
  const edits = new Map(delta.changes.map((c) => [c.key, c]))
  for (const [key, fromRaw] of Object.entries(raw)) {
    const toRaw = target[key]!
    if (fromRaw === toRaw) continue
    const rule = scope.get(key),
      p = schema.params[key]!
    if (!rule || p.table?.mode === 'TAB_VERB') return 'SCOPE'
    const from = physical(p, fromRaw),
      to = physical(p, toRaw)
    if (!Number.isFinite(from) || !Number.isFinite(to) || to < rule.min || to > rule.max)
      return 'SCOPE'
    const edit = edits.get(key)
    if (!edit || edit.unit !== p.unit || edit.fromRaw !== fromRaw || edit.toRaw !== toRaw)
      return 'DELTA'
    changes.push({ ...edit, from, to })
  }
  if (changes.length !== delta.changes.length) return 'DELTA'
  const rebuilt = decode(encode(schema, target, plan.imageFormat, reserved), plan.imageFormat)
  if (
    rebuilt.bytes.size !== after.bytes.size ||
    before.bytes.size !== after.bytes.size ||
    before.start !== after.start ||
    before.segment !== after.segment ||
    canonical(before.header ?? null) !== canonical(after.header ?? null)
  )
    return 'DELTA'
  for (const [address, value] of after.bytes)
    if (!before.bytes.has(address) || rebuilt.bytes.get(address) !== value) return 'DELTA'
  return changes
}

export async function inspectEvidencePlan(...files: EvidenceFiles): Promise<EvidenceInspection> {
  const report: EvidenceReport = {
    profile: 'E7.2a/1',
    fieldAcceptance: 'open',
    ok: false,
    hashes: {},
    checked: 0,
    vehicles: 0,
    cells: 0,
  }
  function fail(code: Issue['code'], stage: Issue['stage'], field: string): EvidenceInspection {
    return { report: { ...report, issue: { code, stage, field } } }
  }
  if (
    files.length !== 3 ||
    files.some((b) => !(b instanceof Uint8Array) || !b.length || b.length > maxBytes)
  )
    return fail('INPUT', 'sources', 'bytes')
  const [pin, definition, input] = files.map((b) => Uint8Array.from(b)) as EvidenceFiles
  report.hashes = { plan: await sha(definition), sources: await sha(input) }
  let expected: string
  try {
    expected = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })
      .decode(pin)
      .replace(/\r?\n$/, '')
  } catch {
    return fail('INPUT', 'plan', 'pin')
  }
  if (expected !== report.hashes.plan) return fail('PIN', 'plan', 'sha256')
  const parsed = evidencePlanSchema.safeParse(decodeDocument(definition).value)
  if (!parsed.success) return fail('INPUT', 'plan', 'schema')
  const plan = parsed.data
  const doc = sourcesSchema.safeParse(decodeDocument(input).value)
  if (!doc.success) return fail('INPUT', 'sources', 'schema')
  const { records, originals } = doc.data
  for (const field of Object.keys(context) as (keyof typeof context)[]) {
    if (doc.data[field] !== plan[field]) return fail('CONTEXT', 'sources', field)
  }
  const { tenantId, projectId, planId, planVersion, asOf, requirements } = plan
  const wanted = new Map<string, Node>()
  for (const item of requirements) {
    if (wanted.has(key(item))) return fail('DUPLICATE', item.kind, 'requirements')
    wanted.set(key(item), item)
  }
  for (const stage of stages) {
    const count = requirements.filter((r) => r.kind === stage).length
    if (count === 0) return fail('MISSING', stage, 'requirements')
    if (stage !== 'vehicle' && count !== 1) return fail('DUPLICATE', stage, 'requirements')
  }
  const actual = new Map<string, Evidence>()
  for (const record of records) {
    if (record.tenantId !== tenantId || record.projectId !== projectId)
      return fail('CONTEXT', record.kind, 'project')
    const address = key(record)
    if (actual.has(address)) return fail('DUPLICATE', record.kind, 'records')
    if (!wanted.has(address)) return fail('EXTRA', record.kind, 'id')
    actual.set(address, record)
  }
  const parents = new Map<string, Node>(),
    children = new Map<string, Node[]>()
  for (const item of requirements) {
    const record = actual.get(key(item))
    if (!record) return fail('MISSING', item.kind, 'records')
    if (record.version !== item.version) return fail('CONTEXT', item.kind, 'version')
    if ((await digest(record)) !== item.sha256) return fail('DIGEST', item.kind, 'sha256')
    parents.set(item.sha256, item)
    if ('parentSha256' in record) {
      const siblings = children.get(record.parentSha256) ?? []
      siblings.push(item)
      children.set(record.parentSha256, siblings)
    }
    report.checked++
  }
  // Resolve each incoming edge by its digest, irrespective of either array's order.
  const one = <K extends Stage>(kind: K) => records.find((r): r is Part<K> => r.kind === kind)!
  const order = one('order'),
    build = one('build'),
    a2l = one('a2l'),
    delta = one('delta'),
    readback = one('readback'),
    bench = one('bench')
  for (const record of records) {
    if (record.kind === 'order') continue
    if (parents.get(record.parentSha256)?.kind !== stages[stages.indexOf(record.kind) - 1])
      return fail('LINK', record.kind, 'parentSha256')
  }
  if ((await sha(originals.software)) !== build.softwareSha256)
    return fail('ORIGINAL', 'build', 'software')
  if (
    a2l.module !== build.module ||
    a2l.a2lSha256 !== build.a2lSha256 ||
    (await sha(originals.a2l)) !== a2l.a2lSha256
  )
    return fail('ORIGINAL', 'a2l', 'module')
  for (const field of ['baseline', 'image'] as const) {
    if ((await sha(originals[field])) !== delta[`${field}Sha256`])
      return fail('ORIGINAL', 'delta', field)
  }
  const revision = await digest({
    tenantId,
    projectId,
    buildSha256: a2l.parentSha256,
    imageSha256: delta.imageSha256,
  })
  if (revision !== delta.revision) return fail('DELTA', 'delta', 'revision')
  for (const field of ['receipt', 'capture'] as const) {
    if ((await sha(originals[field])) !== readback[`${field}Sha256`])
      return fail('ORIGINAL', 'readback', field)
  }
  const back = await inspectReadback(
    bytes(readback.planSha256),
    bytes(originals.readbackPlan),
    bytes(originals.a2l),
    bytes(originals.image),
    bytes(originals.handoff),
    bytes(originals.receipt),
    bytes(originals.capture),
  )
  if (!back.report.ok || !back.plan)
    return fail('READBACK', 'readback', back.report.issue?.code ?? 'plan')
  if (
    back.plan.project !== projectId ||
    back.plan.module !== build.module ||
    back.plan.xcu !== build.xcu ||
    back.plan.run !== plan.run ||
    readback.id !== plan.run
  )
    return fail('CONTEXT', 'readback', 'run')
  let changes
  try {
    changes = compareImages(originals, back.plan, order, delta)
  } catch {
    return fail('DELTA', 'delta', 'image')
  }
  if (typeof changes === 'string') return fail(changes, 'delta', 'changes')
  const d = bench.document
  const receipt = receiptSchema.parse(decodeDocument(bytes(originals.receipt)).value)
  if (
    d.id !== bench.id ||
    d.xcu !== build.xcu ||
    d.revision !== revision ||
    d.policy !== (await digest(plan.policy)) ||
    d.bench !== plan.policy.bench ||
    d.setup !== plan.policy.setup
  )
    return fail('BENCH', 'bench', 'binding')
  if (
    d.result !== 'pass' ||
    d.date < receipt.readAt.slice(0, 10) ||
    d.date > asOf ||
    d.until < asOf
  )
    return fail('BENCH', 'bench', 'validity')
  const paths: Trace['paths'] = []
  const forward = [wanted.get(key(order))!]
  for (const stage of stages.slice(1, -1)) {
    const next = children.get(forward.at(-1)!.sha256)
    if (next?.length !== 1 || next[0]!.kind !== stage) return fail('LINK', stage, 'forward')
    forward.push(next[0]!)
  }
  const endpoints = children.get(forward.at(-1)!.sha256) ?? []
  if (!endpoints.length || forward.length + endpoints.length !== requirements.length)
    return fail('LINK', 'vehicle', 'coverage')
  for (const end of endpoints) {
    const vehicle = actual.get(key(end))!
    if (
      vehicle.kind !== 'vehicle' ||
      vehicle.stand !== order.to ||
      vehicle.revision !== revision ||
      (Object.keys(configuration) as (keyof typeof configuration)[]).some(
        (k) => vehicle[k] !== build[k],
      )
    )
      return fail('VEHICLE', 'vehicle', 'configuration')
    const route = [...forward, end],
      reverse: Node[] = []
    let cursor: Node | undefined = end
    while (cursor && reverse.length < stages.length) {
      reverse.push(cursor)
      const source: Evidence = actual.get(key(cursor))!
      cursor = 'parentSha256' in source ? parents.get(source.parentSha256) : undefined
    }
    if (cursor || reverse.length !== route.length || reverse.some((r, i) => r !== route.at(-1 - i)))
      return fail('LINK', 'vehicle', 'reverse')
    paths.push({ vehicle: end.id, forward: route, reverse })
  }
  const vehicles = paths.map((p) => p.vehicle)
  return {
    report: {
      ...report,
      ok: true,
      routes: paths.map((p) => p.forward.map((n) => n.sha256)),
      cells: back.report.checked,
      vehicles: vehicles.length,
    },
    trace: {
      tenantId,
      projectId,
      planId,
      planVersion,
      asOf,
      orderId: order.id,
      vehicles,
      changes,
      revision,
      paths,
    },
  }
}

export async function readEvidencePlan(...files: EvidenceFiles) {
  return (await inspectEvidencePlan(...files)).report
}
