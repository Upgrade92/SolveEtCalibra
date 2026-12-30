import { decodeDocument } from '../contracts/json'
import {
  agreementSchema,
  createEvidencePackage,
  maxBytes,
  readEvidencePackage,
  type EvidencePackage,
  type PackageReport,
} from '../contracts/e7/evidence-package'
import { sha } from './digest'
import type { Scenario } from './i18n/evidence-package'
import spec from '../examples/e7/packages/boreal/agreement.json?raw'
import previousPlan from '../examples/e7/packages/boreal/previous.plan.json?raw'
import previousSources from '../examples/e7/packages/boreal/previous.sources.json?raw'
import plan from '../examples/e7/plans/boreal/plan.json?raw'
import sources from '../examples/e7/plans/boreal/sources.json?raw'
import decisions from '../examples/e7/packages/boreal/decisions.json?raw'
import notice from '../examples/e7/packages/boreal/revocation.json?raw'
import pin from '../examples/e7/packages/boreal/revocation.sha256?raw'

const bytes = (text: string) => new TextEncoder().encode(text)
export type Selection = {
  scenario: Scenario
  agreement?: File
  packet?: File
  notice?: File
  pin?: File
  sources?: File[]
}
export type Checked = {
  report: PackageReport
  packet: Uint8Array
  manifest?: EvidencePackage['manifest']
}
export function pending(s: Selection) {
  if (s.scenario === 'send') return !s.agreement || !s.sources?.length
  if (s.scenario === 'receive') return !s.agreement || !s.packet || !!s.notice !== !!s.pin
  return false
}
export const examples = {
  'agreement.json': spec,
  'revocation.sha256': pin,
  'revocation.json': notice,
}
async function load(file: File) {
  if (!file.size || file.size > maxBytes) throw Error('SIZE')
  return new Uint8Array(await file.arrayBuffer())
}
// Match local sender inputs by the agreed content, never by browser order or path.
async function pack(agreement: Uint8Array, files: File[]) {
  const a = agreementSchema.parse(decodeDocument(agreement).value)
  const wanted = [...a.plans.flatMap((p) => [p.planSha256, p.sourcesSha256]), a.decisionsSha256]
  if (files.length !== wanted.length || files.reduce((sum, f) => sum + f.size, 0) > maxBytes)
    throw Error('COUNT')
  const originals = await Promise.all(files.map(load))
  const hashes = await Promise.all(originals.map(sha))
  const ordered = wanted.map((hash) => {
    const index = hashes.indexOf(hash)
    if (index === -1) throw Error('DIGEST')
    hashes[index] = ''
    return originals[index]!
  })
  return createEvidencePackage(agreement, ordered)
}
export async function inspectSelection(s: Selection): Promise<Checked> {
  const { scenario } = s
  let agreement: Uint8Array, packet: Uint8Array
  let event: Uint8Array[] = []
  if (scenario === 'receive' || scenario === 'send') {
    agreement = await load(s.agreement!)
    packet = scenario === 'send' ? await pack(agreement, s.sources!) : await load(s.packet!)
    if (scenario === 'receive' && (s.pin || s.notice))
      event = [await load(s.pin!), await load(s.notice!)]
  } else {
    agreement = bytes(spec)
    packet = await createEvidencePackage(
      agreement,
      [previousPlan, previousSources, plan, sources, decisions].map(bytes),
    )
    if (scenario === 'revoked') event = [bytes(pin), bytes(notice)]
    if (scenario === 'extra' || scenario === 'missing') {
      const changed = decodeDocument(packet).value as EvidencePackage
      if (scenario === 'extra') changed.files.push({ name: 'audit.json', text: '{}' })
      else changed.files.splice(3, 1)
      packet = bytes(JSON.stringify(changed))
    }
  }
  const report = await readEvidencePackage(agreement, packet, ...event)
  const manifest = report.history
    ? (decodeDocument(packet).value as EvidencePackage).manifest
    : undefined
  return { packet, report, manifest }
}
