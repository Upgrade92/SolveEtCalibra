import { fromJSON } from './database'
import { manifest, encodeManifest, equalBytes } from './vehicleEvidence'
import { sha, tip } from './core'
import { summarize } from './overview'
import { check } from './image'

export { MAX_BYTES } from './database'
export async function checkProject(text: string, variant: string | undefined, released: boolean) {
  // Replay all events, including other branches and cross-variant dependencies.
  const p = await fromJSON(text)
  check(Object.keys(p.variants).length, 'EMPTY')
  check(variant === undefined || Object.hasOwn(p.variants, variant), 'UNKNOWN_VARIANT')
  const variants = summarize(p)
    .filter((row) => variant === undefined || row.variant === variant)
    .map(({ variant, xcu, head, status, review, rejected, total, missing, flagged, bench }) => ({
      variant,
      xcu,
      head,
      status,
      review,
      ...(rejected ? { rejected: true } : {}),
      total,
      missing,
      flagged,
      ...(bench ? { bench } : {}),
      passed: released ? status === 'released' : status !== 'blocked',
    }))
  return {
    version: 1,
    ok: variants.every((row) => row.passed),
    head: tip(p),
    policy: released ? 'released' : 'ready',
    variants,
  }
}

export async function checkVehicle(
  text: string,
  id: string,
  proof: Uint8Array,
  baseline?: string,
  modelSha256?: string,
) {
  const p = await fromJSON(text)
  const m = await manifest(p, id)
  const bytes = encodeManifest(m)
  const manifestMatches = equalBytes(bytes, proof)
  const modelMatches = modelSha256 === undefined || m.integration?.modelSha256 === modelSha256
  const baselineMatches = baseline === undefined || m.baseline?.id === baseline
  return {
    version: 1,
    policy: 'vehicle',
    ok: baselineMatches && manifestMatches && modelMatches,
    ...(m.integration ? { integration: m.integration } : {}),
    ...(modelSha256 !== undefined ? { modelMatches } : {}),
    vehicle: m.vehicle.hash,
    manifestSha256: await sha(bytes),
    units: m.units.length,
    baselineMatches,
    manifestMatches,
  }
}
