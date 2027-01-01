import { sha } from './digest'
import type { CorpusPlan } from '../contracts/e7/readback-corpus'
import type { CorpusScenario } from './i18n/readback-corpus'
import reference from '../examples/e7/readback-corpus/corpus.sha256?raw'
import bin from '../examples/e7/readback-corpus/files/03.bin?url&inline'
import shifted from '../examples/e7/readback-corpus/shift/03.capture.json?raw'
import receipt from '../examples/e7/readback-corpus/shift/03.receipt.json?raw'

const originals = import.meta.glob<string>(
  ['../examples/e7/readback-corpus/files/*', '!../examples/e7/readback-corpus/files/*.bin'],
  { query: '?raw', import: 'default', eager: true },
)

export type CorpusSelection = { pin: File; files: File[] }

// Only the bundled fixtures can be altered for these teaching examples.
export async function exampleCorpus(
  scenario: Exclude<CorpusScenario, 'local'>,
): Promise<CorpusSelection> {
  const data = Object.fromEntries(
    Object.entries(originals).map(([key, text]) => [key.split('/').pop()!, text]),
  )
  let pin = reference
  if (scenario === 'point') {
    data['03.capture.json'] = shifted
    data['03.receipt.json'] = receipt
  } else if (scenario === 'copy') data['02.a2l'] = data['01.a2l']!
  else if (scenario === 'version' || scenario === 'count') {
    const c: CorpusPlan = JSON.parse(data['corpus.json']!)
    if (scenario === 'version') {
      const plan = JSON.parse(data['02.plan.json']!)
      plan.tool.version = '2.0.1'
      data['02.plan.json'] = JSON.stringify(plan)
      const planSha256 = await sha(data['02.plan.json'])
      c.runs[1]!.planSha256 = planSha256
      data['02.capture.json'] = JSON.stringify({
        ...JSON.parse(data['02.capture.json']!),
        planSha256,
      })
      data['02.receipt.json'] = JSON.stringify({
        ...JSON.parse(data['02.receipt.json']!),
        tool: plan.tool,
        planSha256,
        captureSha256: await sha(data['02.capture.json']),
      })
    } else {
      c.runs[0]!.cells++
      c.runs[1]!.cells--
    }
    data['corpus.json'] = JSON.stringify(c)
    pin = await sha(data['corpus.json'])
  }
  const files = Object.entries(data)
    .filter(([key]) => scenario !== 'missing' || !key.startsWith('02.'))
    .map(([name, text]) => new File([text], name))
  const bytes = Uint8Array.from(atob(bin.split(',')[1]!), (c) => c.charCodeAt(0))
  files.push(new File([bytes], '03.bin'))
  return {
    pin: new File([pin], 'corpus.sha256'),
    files: files.sort((a, b) => a.name.localeCompare(b.name)),
  }
}
