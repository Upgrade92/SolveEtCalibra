import { z } from 'zod'
import { benchDocument } from '../../src/bench'
import { canonical, sha } from '../../src/digest'
import {
  coordinates,
  parseA2L,
  physical,
  verbalText,
  type Param,
  type Raw,
} from '../../src/formats'
import { readCDF } from '../../src/cdf'
import { decodeDocument } from '../json'
import plan from './change-plan.json'
import a2l from '../../examples/e7/cold/engine.a2l?raw'
import software from '../../examples/e7/cold/controller.txt?raw'
import handoff from '../../examples/e7/cold/winter.cdfx?raw'
import returned from '../../examples/e7/cold/return.cdfx?raw'

export { maxBytes } from '../json'
export const originals = {
  'engine.a2l': a2l,
  'controller.txt': software,
  'winter.cdfx': handoff,
  'return.cdfx': returned,
}

const id = z
  .string()
  .min(1)
  .max(96)
  .regex(/^[A-Za-z0-9][A-Za-z0-9_.\[\]/-]*$/)
const label = z.string().min(1).max(180)
const hash = z.string().regex(/^[a-f0-9]{64}$/)
const version = z.int().positive()
const unit = z.string().max(16)
const project = { tenantId: id, projectId: id }
const hardware = { xcu: id, hardware: id, software: id, rxswin: id }
const point = z.array(z.strictObject({ input: id, value: z.int(), unit })).max(2)
const order = z.strictObject({
  id,
  version,
  reason: label,
  owner: id,
  from: id,
  to: id,
  parameters: z.array(id).max(16),
  point,
  min: z.int(),
  max: z.int(),
  unit,
  criterion: id,
})
const build = z.strictObject({
  id,
  commit: z.string().regex(/^[a-f0-9]{40}$/),
  ...hardware,
  softwareSha256: hash,
  a2lSha256: hash,
})
const vehicle = z.strictObject({
  id,
  previous: hash,
  stand: id,
  ...hardware,
  revision: hash,
  companion: id,
  companionRevision: hash,
})
const plm = z.strictObject({
  id,
  market: id,
  rules: id,
  validFrom: z.iso.date(),
  validUntil: z.iso.date(),
  vehicles: z.array(vehicle).max(64),
})
const stand = z.strictObject({
  id,
  buildId: id,
  revision: hash,
  datasetSha256: hash,
  values: z.record(id, z.int()),
})
const cell = z.strictObject({
  key: id,
  raw: z.int(),
  value: z.union([z.number(), label]),
  unit,
  axes: point,
  maturity: id.nullable(),
})
const source = { importId: id, importVersion: version }
const exchange = z.strictObject({
  ...project,
  orderId: id,
  tool: label,
  version: id,
  configuration: id,
  ...source,
  xcu: id,
  revision: hash,
  handoffSha256: hash,
  returnSha256: hash,
  cells: z.array(cell).max(64),
})
const receipt = z.strictObject({
  runId: id,
  datasetSha256: hash,
  report: benchDocument,
  sha256: hash,
})
const decision = z.strictObject({
  id,
  proofId: id,
  reviewer: id,
  at: z.iso.datetime(),
  plan: id,
  orderId: id,
  orderVersion: version,
  ...source,
  revision: hash,
  reportId: id,
  reportSha256: hash,
  result: z.enum(['approve', 'reject']),
  archiveSha256: hash,
})
export const changeSchema = z.strictObject({
  format: z.literal('solve-et-calibra/change-trace/1'),
  ...project,
  order,
  build,
  plm,
  states: z.array(stand).max(2),
  exchange,
  reports: z.array(receipt).max(8),
  decision,
})
export type ChangeTrace = z.infer<typeof changeSchema>
export type Checkpoint = 'release' | 'revoked'
type IssueCode =
  | 'INPUT'
  | 'CONTEXT'
  | 'ORDER'
  | 'BUILD'
  | 'STATES'
  | 'CELLS'
  | 'SCOPE'
  | 'RANGE'
  | 'REVISION'
  | 'IMPORT'
  | 'CDFX'
  | 'AXES'
  | 'RAW'
  | 'MEANING'
  | 'METADATA'
  | 'PLM'
  | 'BENCH'
  | 'DECISION'
  | 'REVOKED'
type Issue = { code: IssueCode; field: string }
type Delta = {
  key: string
  fromRaw: number
  toRaw: number
  from: number
  to: number
  unit: string
  axes: z.infer<typeof point>
}
type Binding = { reportId: string; reportSha256: string; revision: string }
export type VehiclePath = Binding & {
  id: string
  stand: string
  companion: string
  runId: string
  orderId: string | null
  owner: string | null
  status: 'unaffected' | 'covered' | 'recheck'
}
const profile = parseA2L(a2l)
const params = Object.values(profile.params)
const digest = (v: unknown) => sha(canonical(v))
const equal = (a: unknown, b: unknown) => canonical(a) === canonical(b)
const hasKeys = (keys: string[]) =>
  keys.length === params.length &&
  new Set(keys).size === keys.length &&
  keys.every((k) => Object.hasOwn(profile.params, k))
const axes = (p: Param, values: Raw) =>
  coordinates(p, values).map(({ input, value, unit }) => ({ input: input!, value: value!, unit }))

// Never consume a declared delta. Compare every A2L cell, including unchanged
// functions and neighbouring points, against the independently fixed scope.
export function changes(d: ChangeTrace): { delta: Delta[] } | { issue: Issue } {
  const [base, next] = d.states
  if (!base || !next || base.id !== plan.order.from || next.id !== plan.order.to)
    return { issue: { code: 'STATES', field: 'states' } }
  if (!hasKeys(Object.keys(base.values)) || !hasKeys(Object.keys(next.values)))
    return { issue: { code: 'CELLS', field: 'states' } }
  const delta: Delta[] = []
  for (const p of params) {
    const { key, unit } = p,
      fromRaw = base.values[key]!,
      toRaw = next.values[key]!
    if (fromRaw === toRaw) continue
    const name = p.grid?.name ?? key
    const location = axes(p, next.values)
    if (
      !plan.order.parameters.includes(name) ||
      unit !== plan.order.unit ||
      (p.grid && !equal(location, plan.order.point))
    )
      return { issue: { code: 'SCOPE', field: key } }
    const from = physical(p, fromRaw),
      to = physical(p, toRaw)
    if (to < plan.order.min || to > plan.order.max) return { issue: { code: 'RANGE', field: key } }
    delta.push({ key, fromRaw, toRaw, from, to, unit, axes: location })
  }
  return { delta }
}

export function vehiclesForReport(paths: readonly VehiclePath[], receipt: Binding) {
  return paths
    .filter(
      (p) =>
        p.reportId === receipt.reportId &&
        p.reportSha256 === receipt.reportSha256 &&
        p.revision === receipt.revision,
    )
    .map((p) => p.id)
}

async function checkExchange(
  d: ChangeTrace,
  target: ChangeTrace['states'][number],
): Promise<Issue | undefined> {
  const e = d.exchange
  if (
    e.orderId !== d.order.id ||
    e.xcu !== d.build.xcu ||
    e.revision !== target.revision ||
    Object.entries(plan.tool).some(([k, v]) => e[k as keyof typeof plan.tool] !== v)
  )
    return { code: 'IMPORT', field: 'exchange' }
  if (!hasKeys(e.cells.map((c) => c.key))) return { code: 'CELLS', field: 'exchange.cells' }
  // Check both complete XML documents against the A2L, then check every
  // independently recorded observation, including unchanged calibration cells.
  try {
    for (const [text, role, expected] of [
      [handoff, 'handoff', e.handoffSha256],
      [returned, e.importId, e.returnSha256],
    ] as const) {
      const imported = await readCDF(text, profile, e.xcu, {})
      if (imported.fileSha256 !== expected || !equal(imported.patch, target.values))
        return { code: 'CDFX', field: role }
      for (const c of e.cells) {
        const meta = imported.annotations[c.key]
        if (
          !meta ||
          meta.label !== 'checked' ||
          c.maturity !== meta.label ||
          !equal(meta.attributes, {
            role,
            order: d.order.id,
            project: d.projectId,
            revision: e.revision,
          })
        )
          return { code: 'METADATA', field: c.key }
      }
    }
  } catch {
    return { code: 'CDFX', field: 'document' }
  }
  for (const c of e.cells) {
    const p = profile.params[c.key]!
    if (c.raw !== target.values[c.key]) return { code: 'RAW', field: c.key }
    if (!equal(c.axes, axes(p, target.values))) return { code: 'AXES', field: c.key }
    const value = p.table?.mode === 'TAB_VERB' ? verbalText(p, c.raw) : physical(p, c.raw)
    if (c.unit !== p.unit || c.value !== value) return { code: 'MEANING', field: c.key }
  }
}

async function routes(d: ChangeTrace, checkpoint: Checkpoint): Promise<VehiclePath[] | Issue> {
  const { plm, order, build, reports, states } = d
  const day = d.decision.at.slice(0, 10)
  const validThrough = checkpoint === 'release' ? day : plan.withdrawal.at.slice(0, 10)
  if (
    plm.validFrom > day ||
    validThrough > plm.validUntil ||
    (await digest(plm)) !== plan.plmSha256
  )
    return { code: 'PLM', field: 'plm' }
  const byRevision = new Map<string, ChangeTrace['reports'][number]>()
  const policy = await digest(plan.bench)
  if (
    reports.length !== states.length ||
    new Set(reports.map((r) => r.report.id)).size !== reports.length ||
    new Set(reports.map((r) => r.runId)).size !== reports.length
  )
    return { code: 'BENCH', field: 'reports' }
  for (const row of reports) {
    const r = row.report
    const state = states.find((s) => s.revision === r.revision)
    if (
      !state ||
      byRevision.has(r.revision) ||
      state.datasetSha256 !== row.datasetSha256 ||
      r.xcu !== build.xcu ||
      r.policy !== policy ||
      r.bench !== plan.bench.bench ||
      r.setup !== order.criterion ||
      r.setup !== plan.bench.setup ||
      r.date > day ||
      r.until < validThrough ||
      r.result !== 'pass' ||
      (await digest(r)) !== row.sha256
    )
      return { code: 'BENCH', field: 'report' }
    byRevision.set(r.revision, row)
  }
  const paths: VehiclePath[] = []
  for (const v of plm.vehicles) {
    const state = states.find((s) => s.id === v.stand)
    if (
      !state ||
      state.revision !== v.revision ||
      v.previous !== states[0]!.revision ||
      v.xcu !== build.xcu ||
      v.hardware !== build.hardware ||
      v.software !== build.software ||
      v.rxswin !== build.rxswin
    )
      return { code: 'PLM', field: 'revision' }
    const receipt = byRevision.get(v.revision)
    if (!receipt) return { code: 'BENCH', field: 'revision' }
    const changed = v.previous !== v.revision
    paths.push({
      id: v.id,
      stand: v.stand,
      revision: v.revision,
      companion: v.companion,
      reportId: receipt.report.id,
      reportSha256: receipt.sha256,
      runId: receipt.runId,
      orderId: changed ? order.id : null,
      owner: changed ? order.owner : null,
      status: changed ? 'covered' : 'unaffected',
    })
  }
  return paths
}

function stop(checkpoint: Checkpoint, code: IssueCode, field: string) {
  return { ok: false as const, checkpoint, issue: { code, field } }
}

export async function inspectChangeTrace(input: unknown, checkpoint: Checkpoint = 'release') {
  const parsed = changeSchema.safeParse(input)
  if (!parsed.success || !['release', 'revoked'].includes(checkpoint))
    return stop(checkpoint, 'INPUT', 'schema')
  const d = parsed.data
  const { decision: history, ...archive } = d
  const { order, build, tenantId, projectId, exchange, states } = d
  if (
    tenantId !== plan.tenantId ||
    projectId !== plan.projectId ||
    exchange.tenantId !== tenantId ||
    exchange.projectId !== projectId
  )
    return stop(checkpoint, 'CONTEXT', 'project')
  if (!equal(order, plan.order)) return stop(checkpoint, 'ORDER', 'order')
  if (
    !equal(build, plan.build) ||
    profile.name !== build.xcu ||
    (await sha(a2l)) !== build.a2lSha256 ||
    (await sha(software)) !== build.softwareSha256
  )
    return stop(checkpoint, 'BUILD', 'build')
  const result = changes(d)
  if ('issue' in result) return stop(checkpoint, result.issue.code, result.issue.field)
  for (const s of states) {
    const pinned = s.id === order.from ? plan.baseRevision : plan.targetRevision
    const datasetSha256 = await digest(s.values)
    if (
      s.buildId !== build.id ||
      s.revision !== pinned ||
      datasetSha256 !== s.datasetSha256 ||
      (await digest({ tenantId, projectId, build, datasetSha256 })) !== s.revision
    )
      return stop(checkpoint, 'REVISION', s.id)
  }
  const target = states[1]!
  const mismatch = await checkExchange(d, target)
  if (mismatch) return stop(checkpoint, mismatch.code, mismatch.field)
  const paths = await routes(d, checkpoint)
  if (!Array.isArray(paths)) return stop(checkpoint, paths.code, paths.field)
  const targets = paths.filter((v) => v.orderId === order.id).map((v) => v.id)
  const excluded = paths.filter((v) => v.orderId === null).map((v) => v.id)
  // The archived decision must reproduce in full before evaluating a later event.
  if (
    !targets.length ||
    history.result !== 'approve' ||
    history.plan !== plan.profile ||
    history.reviewer === order.owner ||
    history.orderId !== order.id ||
    history.orderVersion !== order.version ||
    history.importId !== exchange.importId ||
    history.importVersion !== exchange.importVersion ||
    history.revision !== target.revision ||
    !equal(vehiclesForReport(paths, history), targets) ||
    (await digest(archive)) !== history.archiveSha256 ||
    (await digest(history)) !== plan.decisionSha256
  )
    return stop(checkpoint, 'DECISION', 'decision')
  const revoked = checkpoint === 'revoked'
  const event = plan.withdrawal
  const recheck = revoked ? vehiclesForReport(paths, event) : []
  if (revoked && (!recheck.length || event.at <= history.at))
    return stop(checkpoint, 'BENCH', 'withdrawal')
  for (const v of paths) if (recheck.includes(v.id)) v.status = 'recheck'
  return {
    ok: !revoked,
    checkpoint,
    asOf: revoked ? event.at : history.at,
    history,
    forward: {
      tenantId,
      projectId,
      orderId: order.id,
      owner: order.owner,
      from: order.from,
      to: order.to,
      buildId: build.id,
      a2lSha256: build.a2lSha256,
      plmId: d.plm.id,
      importId: exchange.importId,
      handoffSha256: exchange.handoffSha256,
      returnSha256: exchange.returnSha256,
      targets,
      excluded,
    },
    delta: result.delta,
    paths,
    recheck,
    ...(revoked ? { issue: { code: 'REVOKED' as const, field: event.reportId } } : {}),
  }
}

export async function readChangeTrace(bytes: Uint8Array, checkpoint: Checkpoint = 'release') {
  const input = decodeDocument(bytes)
  if (input.error) return stop(checkpoint, 'INPUT', input.error)
  return { ...(await inspectChangeTrace(input.value, checkpoint)), traceSha256: await sha(bytes) }
}
export type TraceReport = Awaited<ReturnType<typeof readChangeTrace>>
export function readAfterRevocation(bytes: Uint8Array) {
  return readChangeTrace(bytes, 'revoked')
}
