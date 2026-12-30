import type { EvidenceFiles, Sources } from '../contracts/e7/evidence-plan'
import type { Scenario } from './i18n/evidence-plan'
import northPin from '../examples/e7/plans/boreal/plan.sha256?raw'
import northPlan from '../examples/e7/plans/boreal/plan.json?raw'
import northSources from '../examples/e7/plans/boreal/sources.json?raw'
import southPin from '../examples/e7/plans/solstice/plan.sha256?raw'
import southPlan from '../examples/e7/plans/solstice/plan.json?raw'
import southSources from '../examples/e7/plans/solstice/sources.json?raw'

const bytes = (text: string) => new TextEncoder().encode(text)
export function evidenceExample(scenario: Exclude<Scenario, 'local'>): EvidenceFiles {
  if (scenario === 'solstice') return [bytes(southPin), bytes(southPlan), bytes(southSources)]
  let input = northSources
  if (scenario !== 'boreal') {
    const data: Sources = JSON.parse(input)
    if (scenario === 'swapped') {
      const foreign: Sources = JSON.parse(southSources)
      data.records[data.records.findIndex((r) => r.kind === 'bench')] = foreign.records.find(
        (r) => r.kind === 'bench',
      )!
    } else if (scenario === 'missing')
      data.records = data.records.filter((r) => r.kind !== 'readback')
    else data.records.push(data.records.find((r) => r.kind === 'vehicle')!)
    input = JSON.stringify(data, null, 2) + '\n'
  }
  return [bytes(northPin), bytes(northPlan), bytes(input)]
}
