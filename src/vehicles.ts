import { composition, type Project } from './core'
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
) {
  const { missing, extra, duplicates, ready } = composition(p, variants, baseline)
  const rows = new Map(summaries.map((row) => [row.variant, row]))
  return { missing, extra, duplicates, ready, selected: variants.map((v) => rows.get(v)!) }
}
