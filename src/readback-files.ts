import type { Inputs } from '../contracts/e7/tool-readback'
import { maxBytes } from '../contracts/e7/tool-readback'
import { sha } from './digest'
import type { Scenario } from './i18n/readback'
import pin from '../examples/e7/readback/plan.sha256?raw'
import plan from '../examples/e7/readback/plan.json?raw'
import a2l from '../examples/a2l-std/torque.a2l?raw'
import image from '../examples/a2l-std/torque.hex?raw'
import handoff from '../examples/e7/readback/transfer.cdfx?raw'
import receipt from '../examples/e7/readback/receipt.json?raw'
import capture from '../examples/e7/readback/capture.json?raw'
import swappedReceipt from '../examples/e7/readback/swapped.receipt.json?raw'
import swappedCapture from '../examples/e7/readback/swapped.capture.json?raw'

const bytes = (text: string) => new TextEncoder().encode(text)
export const sampleNames = [
  'plan.sha256',
  'plan.json',
  'torque.a2l',
  'torque.hex',
  'transfer.cdfx',
  'receipt.json',
  'capture.json',
]
export async function example(which: Exclude<Scenario, 'local'>): Promise<Inputs> {
  const files: Inputs = [
    bytes(pin),
    bytes(plan),
    bytes(a2l),
    bytes(image),
    bytes(handoff),
    bytes(receipt),
    bytes(capture),
  ]
  if (which === 'swapped') {
    files[5] = bytes(swappedReceipt)
    files[6] = bytes(swappedCapture)
  } else if (which !== 'clean') {
    // Re-seal only these synthetic negative controls, so that a stale
    // checksum cannot mask the semantic error being demonstrated.
    if (which === 'echo') files[6] = files[4]
    else {
      const data = JSON.parse(capture)
      const row = data.values.find((r: { key: string }) => r.key === 'Torque[4]')
      if (which === 'address') row.address += 2
      else delete row.raw
      files[6] = bytes(JSON.stringify(data))
    }
    files[5] = bytes(JSON.stringify({ ...JSON.parse(receipt), captureSha256: await sha(files[6]) }))
  }
  return files
}

export async function localReadback(digest: File, files: File[]): Promise<Inputs | undefined> {
  if (files.length !== 6) return
  const selected = [digest]
  for (const suffix of [
    /(^|\.)plan\.json$/i,
    /\.a2l$/i,
    /\.(hex|s19|s28|s37|mot|srec)$/i,
    /\.cdfx$/i,
    /(^|\.)receipt\.json$/i,
    /(^|\.)capture\.json$/i,
  ]) {
    const matches = files.filter((f) => suffix.test(f.name))
    if (matches.length !== 1) return
    selected.push(matches[0]!)
  }
  if (selected.some((f) => !f.size || f.size > maxBytes)) return
  return (await Promise.all(
    selected.map(async (f) => new Uint8Array(await f.arrayBuffer())),
  )) as Inputs
}
