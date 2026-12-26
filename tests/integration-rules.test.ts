import init from 'sql.js'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'
import { fromDB, toDB } from '../src/database'
import { describe, expect, it } from 'vitest'
import { apply, canonical, sha, tip, type Project } from '../src/core'
import { fromJSON, toJSON } from '../src/database'
import { manifest, vehicleFile } from '../src/vehicleEvidence'
import { checkVehicle } from '../src/checkProject'
import { type IntegrationModel, type Observations } from '../src/integrationRules'
import { fleet } from './fleet'
import { send, write } from './fixture'
import { harness } from './readonly'

const variants = ['Winter', 'Box']
const target = { family: 'Orion', vehicleType: 'GT', market: 'EU' }
const engine = { hardware: 'H1', software: 'E1', sha256: '1'.repeat(64), rxswin: 'R1' }
const box = { hardware: 'H2', software: 'B1', sha256: '2'.repeat(64), rxswin: 'R2' }
const newer = { ...box, software: 'B2', sha256: '3'.repeat(64), rxswin: 'R3' }
const brake = { hardware: 'H3', software: 'A1', sha256: '4'.repeat(64), rxswin: 'R4' }
const model: IntegrationModel = {
  ...target,
  id: 'Road',
  version: 1,
  validFrom: '2026-01-01',
  validUntil: '2099-12-31',
  slots: [
    {
      xcu: 'ECM',
      required: true,
      choices: [engine, { ...engine, software: 'E2', sha256: '5'.repeat(64), rxswin: 'R5' }],
    },
    { xcu: 'Box', required: true, choices: [box, newer] },
    { xcu: 'Brake', required: false, choices: [brake] },
  ],
  rules: [
    {
      id: 'R_NO_PAIR',
      kind: 'excludes',
      when: { xcu: 'ECM', software: 'E1' },
      target: { xcu: 'Box', software: 'B2' },
    },
    {
      id: 'R_BRAKE',
      kind: 'requires',
      when: { xcu: 'Box', software: 'B2' },
      target: { xcu: 'Brake', software: 'A1' },
    },
  ],
}

async function binding(value = model) {
  return { model: value, sha256: await sha(canonical(value)) }
}
async function setup() {
  const first = await fleet()
  const policy = await binding()
  const p = await send(first, { kind: 'integration', policy }, 'authority')
  const observed: Observations = {
    ...target,
    modelSha256: policy.sha256,
    units: [
      { xcu: 'ECM', revision: p.variants.Winter!.head, ...engine },
      { xcu: 'Box', revision: p.variants.Box!.head, ...box },
    ],
  }
  return { p, observed, first, policy }
}
const vehicle = (observed?: Observations, chosen = variants) => ({
  kind: 'vehicle' as const,
  id: 'Next',
  variants: chosen,
  ...(observed ? { observed } : {}),
})
const preview = (p: Project, observed?: Observations, chosen = variants) =>
  harness(p)({ op: 'vehiclePlan', v: 'Base', expected: tip(p), variants: chosen, observed })

describe('P4.20 · integration gates', () => {
  it('permits a released pair, omits the optional unit and pins the model across JSON replay and CLI', async () => {
    const { p, observed, first, policy } = await setup()
    const plan = await preview(p, observed)
    expect(plan).toMatchObject({
      ready: true,
      integration: { passed: true, modelSha256: policy.sha256, version: 1 },
    })
    const next = await send(p, vehicle(observed))
    const file = await vehicleFile(next, 'Next')
    const proof = await manifest(next, 'Next')
    expect(proof.integration).toEqual({ ...plan.integration, day: '2026-01-01' })
    expect(proof.integration?.checks).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ rule: 'R_NO_PAIR', reason: 'OK' }),
        expect.objectContaining({ rule: 'R_BRAKE', reason: 'OK' }),
      ]),
    )
    expect(
      await checkVehicle(toJSON(next), 'Next', file.bytes, undefined, policy.sha256),
    ).toMatchObject({ ok: true, integration: proof.integration })
    expect(
      (await checkVehicle(toJSON(next), 'Next', file.bytes, undefined, '0'.repeat(64))).ok,
    ).toBe(false)
    const old = await vehicleFile(first, 'R1')
    expect((await checkVehicle(toJSON(next), 'R1', old.bytes, undefined, policy.sha256)).ok).toBe(
      false,
    )
    const second = await binding({ ...model, version: 2, rules: [] })
    const later = await send(next, { kind: 'integration', policy: second }, 'authority')
    expect((await preview(later, observed)).ready).toBe(false)
    expect((await vehicleFile(await fromJSON(toJSON(later)), 'Next')).bytes).toEqual(file.bytes)
    expect((await vehicleFile(later, 'R1')).bytes).toEqual(old.bytes)
    expect((await manifest(later, 'R1')).format).toBe('solve-et-calibra/vehicle/1')
  })
  it('evaluates every exclusion and prerequisite even if the other rule blocks', async () => {
    const { p, observed } = await setup()
    Object.assign(observed.units[1]!, newer)
    const both = await preview(p, observed)
    expect(both.integration?.checks).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ rule: 'R_NO_PAIR', reason: 'EXCLUDED' }),
        expect.objectContaining({ rule: 'R_BRAKE', reason: 'DEPENDENCY' }),
      ]),
    )
    await expect(send(p, vehicle(observed))).rejects.toThrow('INTEGRATION')
    const trio = [...variants, 'Brake']
    observed.units.push({ xcu: 'Brake', revision: p.variants.Brake!.head, ...brake })
    expect((await preview(p, observed, trio)).ready).toBe(false)
    await expect(send(p, vehicle(observed, trio))).rejects.toThrow('INTEGRATION')
    Object.assign(observed.units[0]!, model.slots[0]!.choices[1])
    expect((await preview(p, observed, trio)).ready).toBe(true)
    observed.units.pop()
    await expect(send(p, vehicle(observed))).rejects.toThrow('INTEGRATION')
    const policy = await binding({ ...model, version: 2, rules: [] })
    const later = await send(p, { kind: 'integration', policy }, 'authority')
    Object.assign(observed.units[0]!, engine)
    expect((await preview(later, { ...observed, modelSha256: policy.sha256 })).ready).toBe(true)
  })
  it.each([
    ['family', 'Other', 'FAMILY'],
    ['vehicleType', 'Other', 'VEHICLE_TYPE'],
    ['market', 'US', 'MARKET'],
    ['market', 'JP', 'MARKET'],
    ['modelSha256', '0'.repeat(64), 'MODEL'],
  ] as const)('rejects %s=%s at both boundaries', async (field, value, reason) => {
    const { p, observed } = await setup()
    observed[field] = value
    expect((await preview(p, observed)).integration?.checks).toContainEqual(
      expect.objectContaining({ reason }),
    )
    await expect(send(p, vehicle(observed))).rejects.toThrow('INTEGRATION')
  })
  it.each([
    ['hardware', undefined, 'HARDWARE'],
    ['hardware', 'H9', 'HARDWARE'],
    ['software', undefined, 'SOFTWARE'],
    ['software', 'E9', 'SOFTWARE'],
    ['sha256', undefined, 'ARTIFACT'],
    ['sha256', '0'.repeat(64), 'ARTIFACT'],
    ['rxswin', undefined, 'RXSWIN'],
    ['rxswin', 'OTHER', 'RXSWIN'],
    ['revision', undefined, 'REVISION'],
    ['revision', 'a'.repeat(64), 'REVISION'],
  ] as const)('blocks absent or wrong %s (%s)', async (field, value, reason) => {
    const { p, observed } = await setup()
    const row = observed.units[0]!
    if (value === undefined) delete row[field]
    else row[field] = value
    const plan = await preview(p, observed)
    expect(plan.ready).toBe(false)
    expect(plan.integration?.checks).toContainEqual(expect.objectContaining({ xcu: 'ECM', reason }))
    await expect(send(p, vehicle(observed))).rejects.toThrow('INTEGRATION')
  })
  it('requires an exact one-to-one assignment, complete target and released revisions even without a baseline', async () => {
    const { p, observed, first } = await setup()
    const snapshot = toJSON(p)
    const [a, b] = observed.units
    await expect(send(first, vehicle(observed))).rejects.toThrow('INTEGRATION')
    await expect(send(p, vehicle())).rejects.toThrow('INTEGRATION')
    expect((await preview(p)).ready).toBe(false)
    for (const units of [[a!], [b!], [a!, b!, a!], [a!, b!, { ...a!, xcu: 'Light' }]]) {
      await expect(send(p, vehicle({ ...observed, units }))).rejects.toThrow('INTEGRATION')
    }
    for (const chosen of [
      ['Winter', 'Brake'],
      ['Box', 'Brake'],
      ['Winter', 'Box', 'Light'],
    ]) {
      const units = chosen.map((v) => ({
        ...engine,
        xcu: p.variants[v]!.xcu,
        revision: p.variants[v]!.head,
      }))
      const plan = await preview(p, { ...observed, units }, chosen)
      expect(
        plan.integration?.checks.some((c) => c.reason === 'REQUIRED' || c.reason === 'UNKNOWN_XCU'),
      ).toBe(true)
      await expect(send(p, vehicle({ ...observed, units }, chosen))).rejects.toThrow('INTEGRATION')
    }
    expect(toJSON(p)).toBe(snapshot)
    const changed = await write(p, { X: 7 }, 'pilot', 'Winter')
    observed.units[0]!.revision = changed.variants.Winter!.head
    expect((await preview(changed, observed)).ready).toBe(false)
    await expect(send(changed, vehicle(observed))).rejects.toThrow('VEHICLE')
  })
  it('cross-checks RXSWIN attributes at the selected revision, including case aliases', async () => {
    for (const attributes of [
      { RXSWIN: 'R1' },
      { rxswin: 'R9' },
      { RXSWIN: 'R1', rxswin: 'R2' },
    ] as Record<string, string>[]) {
      const { p, observed } = await setup()
      let next = await send(p, {
        kind: 'metadata',
        key: 'X',
        v: 'Winter',
        label: 'critical',
        attributes,
      })
      next = await send(next, { kind: 'approve', v: 'Winter' }, 'authority')
      next = await send(next, { kind: 'release', v: 'Winter' })
      observed.units[0]!.revision = next.variants.Winter!.head
      expect((await preview(next, observed)).ready).toBe(!('rxswin' in attributes))
      if ('rxswin' in attributes)
        await expect(send(next, vehicle(observed))).rejects.toThrow('INTEGRATION')
    }
  })
  it('uses the UTC event day, including both boundaries, and never accepts a pilot-supplied override', async () => {
    const { p, observed } = await setup()
    const save = (day: string) =>
      apply(p, vehicle(observed), 'pilot', 'Trial', day + 'T00:00:00.000Z')
    await expect(save('2025-12-31')).rejects.toThrow('INTEGRATION')
    await expect(save('2100-01-01')).rejects.toThrow('INTEGRATION')
    expect((await save('2099-12-31')).vehicles.Next).toBeDefined()
    await expect(send(p, { ...vehicle(observed), day: '2026-01-01' } as never)).rejects.toThrow(
      'VALIDATION',
    )
  })
  it('rejects damaged, duplicate, contradictory and unknown rules before activation', async () => {
    const { p, policy, first } = await setup()
    const activate = (m: IntegrationModel) =>
      binding(m).then((policy) => send(first, { kind: 'integration', policy }, 'authority'))
    await expect(send(first, { kind: 'integration', policy })).rejects.toThrow('FORBIDDEN')
    await expect(send(p, { kind: 'integration', policy }, 'authority')).rejects.toThrow(
      'INTEGRATION',
    )
    await expect(
      send(
        first,
        { kind: 'integration', policy: { ...policy, sha256: '0'.repeat(64) } },
        'authority',
      ),
    ).rejects.toThrow('INTEGRATION')
    const pair = model.rules[0]!
    for (const invalid of [
      { ...model, validUntil: '2025-01-01' },
      { ...model, slots: [...model.slots, model.slots[0]!] },
      { ...model, slots: [{ ...model.slots[0]!, choices: [engine, engine] }, model.slots[1]!] },
      { ...model, rules: [pair, pair] },
      { ...model, rules: [{ ...pair, when: { xcu: 'Ghost', software: 'E1' } }] },
      { ...model, rules: [pair, { ...pair, id: 'Conflict', kind: 'requires' as const }] },
    ])
      await expect(activate(invalid)).rejects.toThrow('INTEGRATION')
  })
})

it('reconstructs both historical registers after SQLite replay and rejects a rehashed invalid measurement', async () => {
  const { p, observed } = await setup()
  const first = await send(p, vehicle(observed))
  const v2 = await binding({ ...model, version: 2, rules: [] })
  const current = await send(first, { kind: 'integration', policy: v2 }, 'authority')
  const updated = {
    ...observed,
    modelSha256: v2.sha256,
    units: [observed.units[0]!, { ...observed.units[1]!, ...newer }],
  }
  const final = await send(current, { ...vehicle(updated), id: 'Latest', baseline: 'Next' })
  const sql = await init()
  const loaded = await fromDB(sql, toDB(sql, final))
  expect(await vehicleFile(loaded, 'Next')).toEqual(await vehicleFile(first, 'Next'))
  const data = await manifest(loaded, 'Latest')
  expect(data.integration?.version).toBe(2)
  expect(data.baselineIntegration?.version).toBe(1)
  expect(data.integration?.units.find((u) => u.xcu === 'Box')?.actual?.rxswin).toBe('R3')
  expect(data.baselineIntegration?.units.find((u) => u.xcu === 'Box')?.actual?.rxswin).toBe('R2')
  const forged = JSON.parse(toJSON(final))
  const event = forged.events.at(-1)
  event.cmd.observed.units[1].hardware = 'Wrong'
  delete event.hash
  event.hash = forged.head = await sha(canonical(event))
  await expect(fromJSON(JSON.stringify(forged))).rejects.toThrow('INTEGRATION:HARDWARE')
  const broken = JSON.parse(toJSON(p))
  const activation = broken.events.at(-1)
  activation.cmd.policy.model.market = 'US'
  delete activation.hash
  activation.hash = broken.head = await sha(canonical(activation))
  await expect(fromJSON(JSON.stringify(broken))).rejects.toThrow('INTEGRATION_HASH')
})

it('pins the model in the external CLI without printing measured values', async () => {
  const { p, observed, policy } = await setup()
  const saved = await send(p, vehicle(observed))
  const file = await vehicleFile(saved, 'Next')
  const folder = await mkdtemp(join(tmpdir(), 'sec-integration-'))
  try {
    await writeFile(join(folder, 'p.json'), toJSON(saved))
    await writeFile(join(folder, 'm.json'), file.bytes)
    for (const [pin, code] of [
      [policy.sha256, 0],
      ['9'.repeat(64), 2],
      ['bad', 1],
    ] as const) {
      const run = spawnSync(
        process.execPath,
        [
          resolve('scripts/check-project.mjs'),
          'p.json',
          '--vehicle',
          'Next',
          '--manifest',
          'm.json',
          '--model-sha256',
          pin,
        ],
        { cwd: folder, timeout: 15000, encoding: 'utf8' },
      )
      expect(run.status, run.stderr).toBe(code)
      const result = JSON.parse(run.stdout)
      if (code === 1) expect(result.error).toBe('USAGE')
      else {
        expect(result).toMatchObject({
          ok: code === 0,
          modelMatches: code === 0,
          manifestMatches: true,
          integration: { version: 1, modelSha256: policy.sha256, passed: true },
        })
        expect(result.integration.checks).toEqual(saved.vehicleIntegrations!.Next!.checks)
        expect(result.integration.units).toEqual(
          saved.vehicleIntegrations!.Next!.units.map(({ xcu, revision }) => ({ xcu, revision })),
        )
        expect(run.stdout).not.toContain(engine.sha256)
      }
    }
  } finally {
    await rm(folder, { recursive: true, force: true })
  }
}, 30000)
