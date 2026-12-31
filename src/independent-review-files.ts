import { maxBytes, readIndependentReview, type Reading } from '../contracts/e7/independent-review'
import { examples, inspectSelection } from './evidence-package-files'
import { sha } from './digest'
import type { ReviewScenario } from './i18n/independent-review'
import reference from '../examples/e7/review/boreal/reference.json?raw'
import referencePin from '../examples/e7/review/boreal/reference.sha256?raw'
import previous from '../examples/e7/review/boreal/previous.revocation.json?raw'
import reading from '../examples/e7/review/boreal/reading.json?raw'
import readingPin from '../examples/e7/review/boreal/reading.sha256?raw'

const bytes = (text: string) => new TextEncoder().encode(text)
export type Selection = { scenario: ReviewScenario; files: (File | undefined)[] }
export async function inspectReview({ scenario, files }: Selection) {
  if (scenario === 'local') {
    const data = await Promise.all(
      files.map(async (file) => {
        if (!file?.size || file.size > maxBytes) throw Error('SIZE')
        return new Uint8Array(await file.arrayBuffer())
      }),
    )
    return readIndependentReview(...data)
  }
  const { packet } = await inspectSelection({ scenario: 'history' })
  let readingFile = bytes(reading),
    pin = bytes(readingPin)
  if (scenario !== 'reference') {
    // Synthetic counterexamples only. Never recalculate the pins of imported files.
    const sample: Reading = JSON.parse(reading)
    const cell = sample.findings.plans[1]!.cells.find((c) => c.key === 'Torque[4]')!
    if (scenario === 'address') cell.address += 2
    if (scenario === 'axes') cell.axes.reverse()
    if (scenario === 'impact') sample.findings.impacts[0]!.affected.vehicles.pop()
    if (scenario === 'same') sample.reviewer = 'QA-A'
    readingFile = bytes(JSON.stringify(sample))
    pin = bytes(await sha(readingFile))
  }
  return readIndependentReview(
    bytes(referencePin),
    bytes(reference),
    bytes(examples['agreement.json']),
    packet,
    bytes(examples['revocation.json']),
    bytes(previous),
    pin,
    readingFile,
  )
}
