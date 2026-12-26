import { composition, type Project } from './core'
import { evaluateIntegration, observationsSchema, type Observations } from './integrationRules'
import type { VariantSummary } from './overview'

export function vehicleIndex(p: Project) {
  return p.log
    .flatMap(({ cmd, at, hash }) => {
      if (cmd.kind !== 'vehicle') return []
      const { id, baseline } = cmd
      return [
        {
          id,
          baseline,
          at,
          hash,
          units: cmd.variants.map((v) => {
            const xcu = p.variants[v]!.xcu
            return { xcu, rev: p.vehicles[id]![xcu]!, v }
          }),
        },
      ]
    })
    .reverse()
}
export function vehiclePlan(
  p: Project,
  summaries: VariantSummary[],
  variants: string[],
  baseline?: string,
  observed?: Observations,
) {
  const { members, missing, extra, duplicates, ready } = composition(p, variants, baseline)
  const rows = new Map(summaries.map((row) => [row.variant, row]))
  const integration = evaluateIntegration(
    p,
    members,
    observationsSchema.optional().parse(observed),
    new Date().toISOString().slice(0, 10),
  )
  return {
    missing,
    extra,
    duplicates,
    ready: ready && (!integration || integration.passed),
    integration,
    selected: variants.map((v) => rows.get(v)!),
  }
}
