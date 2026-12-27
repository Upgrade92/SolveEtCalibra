import { z } from 'zod'
import type { Project } from './core'
import { safe } from './formats'
import { check } from './image'

const xcu = z.string().refine(safe)
const code = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._-]{0,95}$/)
const digest = z.string().regex(/^[a-f0-9]{64}$/)
const target = { family: code, vehicleType: code, market: code }
const release = z.strictObject({ hardware: code, software: code, sha256: digest, rxswin: code })
const selector = z.strictObject({ xcu, software: code })
const modelSchema = z.strictObject({
  ...target,
  id: code,
  version: z.number().int().positive(),
  validFrom: z.iso.date(),
  validUntil: z.iso.date(),
  slots: z
    .array(z.strictObject({ xcu, required: z.boolean(), choices: z.array(release).min(1).max(16) }))
    .min(2)
    .max(64),
  rules: z
    .array(
      z.strictObject({
        id: code,
        kind: z.enum(['requires', 'excludes']),
        when: selector,
        target: selector,
      }),
    )
    .max(128),
})
export const policySchema = z.strictObject({ model: modelSchema, sha256: digest })
// Missing measurements must also be representable in a blocked preview.
export const observationsSchema = z.strictObject({
  ...target,
  modelSha256: digest,
  units: z.array(release.partial().extend({ xcu, revision: digest.optional() })).max(64),
})
export type Policy = z.infer<typeof policySchema>
export type IntegrationModel = Policy['model']
export type Observations = z.infer<typeof observationsSchema>
type Rule = IntegrationModel['rules'][number]
type Slot = IntegrationModel['slots'][number]
type Software = Map<string, string | null>

export function violates(rule: Rule, selection: Software) {
  const { when, target, kind } = rule
  if (selection.get(when.xcu) !== when.software || !selection.has(target.xcu)) return false
  const matches = selection.get(target.xcu) === target.software
  return kind === 'requires' ? !matches : matches
}

// Prove each registered alternative can participate in at least one permitted vehicle.
// A bounded search also rejects contradictions through chains of prerequisites.
function verifyCombinations({ slots, rules }: IntegrationModel) {
  const related = new Map(
    slots.map((s) => [s.xcu, rules.filter((r) => r.when.xcu === s.xcu || r.target.xcu === s.xcu)]),
  )
  const ordered = [...slots].sort((a, b) => related.get(b.xcu)!.length - related.get(a.xcu)!.length)
  let budget = 250000
  const selection: Software = new Map()
  function possible(i: number, count: number): boolean {
    if (i === ordered.length) return count >= 2
    const slot = ordered[i]!
    if (selection.has(slot.xcu)) return possible(i + 1, count)
    const tryChoice = (software: string | null) => {
      check(--budget >= 0, 'INTEGRATION_COMPLEXITY')
      selection.set(slot.xcu, software)
      const ok =
        !related.get(slot.xcu)!.some((rule) => violates(rule, selection)) &&
        possible(i + 1, count + Number(software !== null))
      selection.delete(slot.xcu)
      return ok
    }
    return slot.choices.some((c) => tryChoice(c.software)) || (!slot.required && tryChoice(null))
  }
  for (const slot of slots)
    for (const choice of slot.choices) {
      selection.set(slot.xcu, choice.software)
      check(possible(0, 1), 'INTEGRATION_CONFLICT')
      selection.clear()
    }
}

export function validateModel(model: IntegrationModel, previous?: IntegrationModel) {
  if (previous)
    check(
      model.id === previous.id &&
        model.family === previous.family &&
        model.vehicleType === previous.vehicleType &&
        model.market === previous.market &&
        model.version > previous.version,
      'INTEGRATION_VERSION',
    )
  check(model.validFrom <= model.validUntil, 'INTEGRATION_WINDOW')
  const slots = new Map<string, Slot>()
  for (const slot of model.slots) {
    check(!slots.has(slot.xcu), 'INTEGRATION_AMBIGUOUS')
    for (const key of ['software', 'sha256'] as const)
      check(
        new Set(slot.choices.map((c) => c[key])).size === slot.choices.length,
        'INTEGRATION_AMBIGUOUS',
      )
    slots.set(slot.xcu, slot)
  }
  const ids = new Set<string>()
  for (const { id, when, target } of model.rules) {
    check(!ids.has(id) && when.xcu !== target.xcu, 'INTEGRATION_CONFLICT')
    ids.add(id)
    for (const ref of [when, target])
      check(
        slots.get(ref.xcu)?.choices.some((c) => c.software === ref.software),
        'INTEGRATION_REFERENCE',
      )
  }
  verifyCombinations(model)
}

export type Reason =
  | 'OK'
  | 'MODEL'
  | 'FAMILY'
  | 'VEHICLE_TYPE'
  | 'MARKET'
  | 'WINDOW'
  | 'REQUIRED'
  | 'UNKNOWN_XCU'
  | 'EVIDENCE'
  | 'DUPLICATE'
  | 'REVISION'
  | 'HARDWARE'
  | 'SOFTWARE'
  | 'ARTIFACT'
  | 'RXSWIN'
  | 'DEPENDENCY'
  | 'EXCLUDED'
type Finding = { rule: string; xcu: string; reason: Reason }

// Only the authoritative event time and the selected project revisions count.
// The A2L module name and its hash are never used as evidence of installed firmware.
export function evaluateIntegration(
  p: Project,
  members: Record<string, string>,
  observed: Observations | undefined,
  day: string,
) {
  const policy = p.integration
  if (!policy) {
    check(!observed, 'INTEGRATION_REQUIRED')
    return undefined
  }
  const { model, sha256 } = policy
  const checks: Finding[] = []
  const test = (ok: boolean, reason: Reason, xcu = '', rule = '@' + reason) => {
    checks.push({ rule, xcu, reason: ok ? 'OK' : reason })
  }
  test(observed?.modelSha256 === sha256, 'MODEL')
  test(day >= model.validFrom && day <= model.validUntil, 'WINDOW')
  test(observed?.family === model.family, 'FAMILY')
  test(observed?.vehicleType === model.vehicleType, 'VEHICLE_TYPE')
  test(observed?.market === model.market, 'MARKET')
  const slots = new Map(model.slots.map((slot) => [slot.xcu, slot]))
  const measurements = new Map<string, Observations['units'][number]>()
  for (const unit of observed?.units ?? []) {
    if (measurements.has(unit.xcu)) test(false, 'DUPLICATE', unit.xcu)
    if (!Object.hasOwn(members, unit.xcu)) test(false, 'EVIDENCE', unit.xcu)
    measurements.set(unit.xcu, unit)
  }
  for (const slot of model.slots)
    if (slot.required) test(Object.hasOwn(members, slot.xcu), 'REQUIRED', slot.xcu)
  const selected: Software = new Map(model.slots.map((s) => [s.xcu, null]))
  const units = Object.keys(members)
    .sort()
    .map((xcu) => {
      const revision = members[xcu]!
      const unit = measurements.get(xcu)
      const slot = slots.get(xcu)
      const allowed = slot?.choices.find((c) => c.software === unit?.software)
      selected.set(xcu, unit?.software ?? null)
      if (!slot) test(false, 'UNKNOWN_XCU', xcu)
      if (!unit) test(false, 'EVIDENCE', xcu)
      if (unit && slot) {
        test(unit.revision === revision, 'REVISION', xcu)
        test(!!allowed, 'SOFTWARE', xcu)
        if (allowed) {
          test(unit.hardware === allowed.hardware, 'HARDWARE', xcu)
          test(unit.sha256 === allowed.sha256, 'ARTIFACT', xcu)
          const attributes = Object.values(p.revs[revision]!.meta).flatMap((m) =>
            Object.entries(m.attributes)
              .filter(([name, value]) => /^rxswin$/i.test(name) && value.trim())
              .map(([, value]) => value),
          )
          test(
            unit.rxswin === allowed.rxswin && attributes.every((v) => v === allowed.rxswin),
            'RXSWIN',
            xcu,
          )
        }
      }
      return { xcu, revision, actual: unit ?? null }
    })
  for (const rule of model.rules)
    test(
      !violates(rule, selected),
      rule.kind === 'requires' ? 'DEPENDENCY' : 'EXCLUDED',
      rule.when.xcu,
      rule.id,
    )
  return {
    id: model.id,
    version: model.version,
    modelSha256: sha256,
    day,
    family: model.family,
    vehicleType: model.vehicleType,
    market: model.market,
    validFrom: model.validFrom,
    validUntil: model.validUntil,
    slots: model.slots.map(({ xcu, required }) => ({ xcu, required })),
    units,
    checks,
    passed: checks.every((c) => c.reason === 'OK'),
  }
}
export type IntegrationDecision = NonNullable<ReturnType<typeof evaluateIntegration>>
