import { canonical, schema, sha, values, type Event, type Project } from './core'
import { buildComparison } from './differences'
import { check } from './image'
import { vehicleIndex } from './vehicles'
import type { Transfer } from './protocol'
import { MAX_BYTES } from './database'

type Unit = ReturnType<typeof vehicleIndex>[number]['units'][number]
const eventRef = ({ hash, prev, at, user }: Event) => ({ hash, prev, at, user })
function decision(e: Event) {
  check(e.cmd.kind === 'approve' || e.cmd.kind === 'release', 'VEHICLE')
  return { ...eventRef(e), variant: e.cmd.v }
}

// Input is an already validated project. Never resolve a historical member via today's head.
// A hash may be released under a different name from the selected branch.
export async function manifest(p: Project, id: string) {
  const index = vehicleIndex(p)
  const chosen = index.find((row) => row.id === id)
  check(chosen, 'UNKNOWN_VEHICLE')
  const reference = index.find((row) => row.id === chosen.baseline)
  check(!chosen.baseline || reference, 'VEHICLE')
  const previous = new Map(reference?.units.map((unit) => [unit.xcu, unit]))
  const approvals = new Map<string, Event>(),
    releases = new Map<string, Event>()
  let project = 'Projekt',
    baseline = null,
    vehicle = null
  for (const e of p.log) {
    if (e.cmd.kind === 'rename') project = e.cmd.name
    if (e.cmd.kind === 'approve' && e.parent) approvals.set(e.parent, e)
    if (e.cmd.kind === 'release' && e.parent) releases.set(e.parent, e)
    if (e.cmd.kind !== 'vehicle') continue
    if (e.hash === reference?.hash) baseline = { ...eventRef(e), id: e.cmd.id }
    if (e.hash === chosen.hash) {
      vehicle = { ...eventRef(e), id }
      break
    }
  }
  check(vehicle && (!reference || baseline), 'VEHICLE')
  async function member({ rev, v }: Unit) {
    const r = p.revs[rev],
      release = releases.get(rev),
      approval = approvals.get(rev)
    check(r && release && (!r.pending || approval), 'VEHICLE')
    const s = schema(p, r)
    const attributes: { key: string; name: string; value: string }[] = []
    for (const key of Object.keys(r.meta).sort()) {
      if (!Object.hasOwn(s.params, key)) continue
      const data = r.meta[key]!.attributes
      for (const name of Object.keys(data).sort()) {
        const value = data[name]!
        if (/^(rxswin|regulation number|homologation)$/i.test(name) && value.trim())
          attributes.push({ key, name, value })
      }
    }
    return {
      variant: v,
      origin: r.v,
      revision: rev,
      schema: r.schema,
      software: s.name,
      version: s.version,
      parameters: Object.keys(s.params).length,
      sourceSha256: await sha(s.source),
      valuesSha256: await sha(canonical(values(p, rev))),
      approval: approval ? decision(approval) : null,
      release: decision(release),
      attributes,
    }
  }
  const units = []
  // Serial work limits the number of large value maps and A2L byte buffers alive at once.
  for (const unit of [...chosen.units].sort((a, b) => (a.xcu < b.xcu ? -1 : 1))) {
    const current = await member(unit)
    const prev = previous.get(unit.xcu)
    check(!reference || prev, 'VEHICLE')
    const before = prev
      ? prev.rev === unit.rev
        ? { ...current, variant: prev.v }
        : await member(prev)
      : null
    const a = { variant: before?.variant ?? '', hash: before?.revision },
      b = { variant: current.variant, hash: current.revision }
    const changes = !before
      ? null
      : before.revision === current.revision
        ? { all: current.parameters, changed: 0, values: 0, schema: 0, metadata: 0, regulated: 0 }
        : buildComparison(p, a, b).page({ a, b }).counts
    units.push({ xcu: unit.xcu, before, current, changes })
  }
  // Replay derives this snapshot at the vehicle event, before any later policy change.
  const integration = p.vehicleIntegrations?.[id]
  const before = reference ? p.vehicleIntegrations?.[reference.id] : undefined
  const bench = p.vehicleBench?.[id],
    baselineBench = reference ? p.vehicleBench?.[reference.id] : undefined
  return {
    format:
      bench || baselineBench
        ? 'solve-et-calibra/vehicle/3'
        : integration
          ? 'solve-et-calibra/vehicle/2'
          : 'solve-et-calibra/vehicle/1',
    ...(bench || baselineBench ? { bench: bench ?? {}, baselineBench: baselineBench ?? {} } : {}),
    project,
    vehicle,
    baseline,
    units,
    ...(integration ? { integration, baselineIntegration: before ?? null } : {}),
  }
}

export type Manifest = Awaited<ReturnType<typeof manifest>>
export async function vehicleEvidence(p: Project, id: string) {
  const m = await manifest(p, id)
  const compact = ({ attributes, ...data }: Manifest['units'][number]['current']) => ({
    ...data,
    attributes: attributes.slice(0, 6),
    attributeCount: attributes.length,
  })
  return {
    ...m,
    units: m.units.map((u) => ({
      ...u,
      current: compact(u.current),
      before: u.before && compact(u.before),
    })),
  }
}

export function equalBytes(expected: Uint8Array, input: Uint8Array) {
  return expected.length === input.length && expected.every((b, i) => b === input[i])
}
export function encodeManifest(data: Manifest) {
  const bytes = new TextEncoder().encode(canonical(data))
  check(bytes.length <= MAX_BYTES, 'SIZE')
  return bytes
}
export async function vehicleFile(p: Project, id: string): Promise<Transfer> {
  const bytes = encodeManifest(await manifest(p, id))
  return { name: 'Fahrzeug-' + id + '.json', bytes, hash: await sha(bytes) }
}
