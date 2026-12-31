import type { ImageTrial } from '../contracts/e7/image-readback'
import type { ImageScenario } from './i18n/image-readback'
import { sha } from './digest'
import a2l from '../examples/partial-image/orion.a2l?raw'
import map from '../examples/partial-image/orion.bin.map.json?raw'
import bin from '../examples/partial-image/orion.bin?url&inline'
import echo from '../examples/e7/image-readback/echo.json?raw'
import pin from '../examples/e7/image-readback/plan.sha256?raw'
import plan from '../examples/e7/image-readback/plan.json?raw'
import receipt from '../examples/e7/image-readback/receipt.json?raw'
import capture from '../examples/e7/image-readback/capture.json?raw'
import shifted from '../examples/e7/image-readback/shift.capture.json?raw'
import shiftedReceipt from '../examples/e7/image-readback/shift.receipt.json?raw'

// Match each role once. Never mix a local selection with demo originals.
export function localTrial(pin: File, files: File[]): ImageTrial | undefined {
  if (files.length !== 6) return
  const one = (pattern: RegExp) => {
    const matches = files.filter((f) => pattern.test(f.name))
    return matches.length === 1 ? matches[0] : undefined
  }
  const plan = one(/(^|\.)plan\.json$/i)
  const map = one(/(^|\.)map\.json$/i)
  const a2l = one(/\.a2l$/i)
  const image = one(/\.(hex|s19|s28|s37|mot|srec|bin)$/i)
  const capture = one(/(^|\.)capture\.json$/i)
  const receipt = one(/(^|\.)receipt\.json$/i)
  if (plan && map && a2l && image && receipt && capture)
    return { pin, plan, a2l, map, image, receipt, capture }
}

export async function exampleTrial(scenario: Exclude<ImageScenario, 'local'>): Promise<ImageTrial> {
  const bytes = Uint8Array.from(atob(bin.split(',')[1]!), (c) => c.charCodeAt(0))
  let observation = capture,
    proof = receipt
  if (scenario === 'point') {
    observation = shifted
    proof = shiftedReceipt
  } else if (scenario !== 'clean') {
    // Rebind only these deliberate synthetic errors. Never sign or modify a local receipt.
    const data = JSON.parse(capture)
    const index = data.values.findIndex((v: { key: string }) => v.key === 'Torque[4]')
    if (scenario === 'address') data.values[index].address += 2
    if (scenario === 'missing') data.values.splice(index, 1)
    if (scenario === 'revision') data.revision = 'SERIES-01'
    observation = scenario === 'echo' ? echo : JSON.stringify(data)
    proof = JSON.stringify({ ...JSON.parse(receipt), captureSha256: await sha(observation) })
  }
  return {
    pin: new File([pin], 'plan.sha256'),
    plan: new File([plan], 'plan.json'),
    a2l: new File([a2l], 'orion.a2l'),
    map: new File([map], 'orion.bin.map.json'),
    image: new File([bytes], 'orion.bin'),
    receipt: new File([proof], 'receipt.json'),
    capture: new File([observation], 'capture.json'),
  }
}
