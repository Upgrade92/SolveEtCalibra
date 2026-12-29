import { archiveSchema, readPilotArchive } from '../contracts/e8/pilot-archive'
import { changeSchema, readChangeTrace, vehiclesForReport } from '../contracts/e7/change-trace'
import { handoffSchema } from '../contracts/e8/pilot-handoff'
import { canonical, sha } from './digest'
import type { Language } from './i18n/locale'

export const steps = [
  'order',
  'build',
  'delta',
  'return',
  'vehicles',
  'withdrawal',
  'handoff',
  'archive',
] as const
export type Step = (typeof steps)[number]
export const evidenceNames = {
  order: ['trace.json', 'change-plan.json'],
  build: ['engine.a2l', 'controller.txt'],
  delta: ['trace.json', 'engine.a2l'],
  return: ['return.cdfx', 'winter.cdfx'],
  vehicles: ['trace.json', 'change-plan.json'],
  withdrawal: ['trace.json', 'change-plan.json'],
  handoff: ['pilot-handoff.json', 'pilot-handoff-report.json', 'handoff-records.json'],
  archive: ['pilot-archive.json', 'pilot-archive.sha256', 'qualification-kit.json'],
} as const satisfies Record<Step, readonly string[]>
export type EvidenceName = (typeof evidenceNames)[Step][number]
type ReturnFile = (typeof evidenceNames.return)[number]
export type Position = {
  step: Step
  vehicle: string
  file: ReturnFile
  back?: 'vehicles' | 'withdrawal'
}

// This is an isolated example. Never reinterpret a project URL or an unknown guide as CR-291.
export function readPosition(url: URL): Position | null {
  const p = url.searchParams
  if (url.hash || p.get('guide') !== 'CR-291') return null
  for (const key of p.keys()) {
    if (
      !['guide', 'lang', 'step', 'file', 'vehicle', 'back'].includes(key) ||
      p.getAll(key).length !== 1
    )
      return null
  }
  const step = steps.find((s) => s === (p.get('step') ?? 'order'))
  const vehicle = p.get('vehicle') ?? 'B'
  const file = evidenceNames.return.find((f) => f === (p.get('file') ?? 'return.cdfx'))
  const back = p.get('back')
  if (!step || !['A', 'B', 'C'].includes(vehicle) || !file) return null
  if (file === 'winter.cdfx' && steps.indexOf(step) > steps.indexOf('return')) return null
  if (back !== null) {
    if (
      step !== 'order' ||
      vehicle === 'A' ||
      file !== 'return.cdfx' ||
      (back !== 'vehicles' && back !== 'withdrawal')
    )
      return null
    return { step, vehicle, file, back }
  }
  return { step, vehicle, file }
}
export function positionUrl(pos: Position, language: Language) {
  const params = new URLSearchParams({
    guide: 'CR-291',
    step: pos.step,
    vehicle: pos.vehicle,
    lang: language,
  })
  if (pos.file !== 'return.cdfx') params.set('file', pos.file)
  if (pos.back) params.set('back', pos.back)
  return './?' + params.toString()
}

const fail = (code: string) => ({ ok: false as const, code })
const bytes = (text: string) => new TextEncoder().encode(text)

// Decode payloads only after the external receipt, inventory, pinned sources and replay passed.
// The historical decision, not a fictional current approval, is what the E8 report reproduces.
export async function openTour(source: string, receipt: string) {
  const archive = await readPilotArchive(bytes(source), bytes(receipt))
  if (!archive.ok || !('handoff' in archive)) return fail(archive.issue?.code ?? 'REPLAY')
  const { context, files: entries } = archiveSchema.parse(JSON.parse(source))
  const files: Record<string, { text: string; sha256: string }> = Object.fromEntries(
    entries.map((entry, i) => [entry.name, { text: entry.text, sha256: archive.files[i]!.sha256 }]),
  )
  files['pilot-archive.json'] = { text: source, sha256: archive.inputSha256 }
  files['pilot-archive.sha256'] = { text: receipt, sha256: await sha(receipt) }
  for (const names of Object.values(evidenceNames))
    if (names.some((name) => !files[name])) return fail('MISSING')
  const proof = files as Record<EvidenceName, { text: string; sha256: string }>
  const trace = bytes(proof['trace.json'].text)
  const [release, revoked] = await Promise.all([
    readChangeTrace(trace),
    readChangeTrace(trace, 'revoked'),
  ])
  if (
    !('paths' in release) ||
    !release.ok ||
    !('paths' in revoked) ||
    revoked.ok ||
    revoked.issue?.code !== 'REVOKED'
  )
    return fail('REPLAY')
  const { forward, history } = release
  const order = archive.handoff.rows.find((row) => row.id === 'ORDER')?.expected
  if (
    !archive.receiptMatched ||
    context.orderId !== 'CR-291' ||
    context.orderId !== forward.orderId ||
    context.orderVersion !== history.orderVersion ||
    context.build !== forward.buildId ||
    context.tenantId !== forward.tenantId ||
    context.projectId !== forward.projectId ||
    context.source !== forward.from ||
    context.target !== forward.to ||
    order?.id !== forward.orderId ||
    order.version !== history.orderVersion ||
    order.sha256 !== release.traceSha256 ||
    revoked.traceSha256 !== release.traceSha256 ||
    canonical(history) !== canonical(revoked.history) ||
    canonical(vehiclesForReport(revoked.paths, history)) !== canonical(revoked.recheck)
  )
    return fail('CONTEXT')
  const doc = changeSchema.parse(JSON.parse(proof['trace.json'].text))
  const form = handoffSchema.parse(JSON.parse(proof['pilot-handoff.json'].text))
  return { ok: true as const, release, revoked, archive, doc, form, files: proof }
}
export type Tour = Extract<Awaited<ReturnType<typeof openTour>>, { ok: true }>
// Both documents carry the same seven values. Only the exact checked return carries the import role.
export function returnMatches(data: Tour, file: ReturnFile) {
  return data.files[file].sha256 === data.release.forward.returnSha256
}
