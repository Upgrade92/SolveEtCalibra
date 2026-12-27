import { z } from 'zod'
import { safe } from './formats'

const id = z.string().refine(safe)
const hash = z.string().regex(/^[a-f0-9]{64}$/)
const description = z.string().trim().min(1).max(240)
const version = z.number().int().positive()
export const ruleSchema = z.strictObject({
  id,
  version,
  component: id,
  componentVersion: version,
  scope: z.enum(['xcu', 'linked']),
  prefix: z.string().max(128),
  owner: description,
  key: id,
  unit: z.string(),
  min: z.number(),
  max: z.number(),
  exceptions: z.record(id, description),
  until: z.iso.date(),
})
export const seriesRule = z.strictObject({ kind: z.literal('seriesRule'), rule: ruleSchema })
export const seriesCommand = z.strictObject({
  kind: z.literal('series'),
  id,
  rule: hash,
  expected: hash,
  targets: z.array(z.strictObject({ v: id, rev: hash })).max(50000),
})
export type SeriesRule = z.infer<typeof ruleSchema>
export type SeriesVersion = {
  rule: SeriesRule
  hash: string
  note: string
  xcu: string
  source: string
}
