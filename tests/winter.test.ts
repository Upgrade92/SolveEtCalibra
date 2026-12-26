import { it, expect } from 'vitest'
import { tip, sha } from '../src/core'
import { toJSON } from '../src/database'
import { checkVehicle } from '../src/checkProject'
import { seed } from './fixture'
import { harness } from './readonly'
it('runs a five-unit simulation in an isolated project and reproduces the download in CI', async () => {
  const p = await seed(),
    run = harness(p),
    ctx = { v: 'Base', expected: tip(p) },
    sim = { ...ctx, example: true }
  const before = toJSON(p)
  const [winter, base] = await run({ op: 'vehicles', ...sim })
  expect(winter).toMatchObject({ id: 'Winter_02', baseline: 'Serie_01' })
  expect(winter?.units).toHaveLength(5)
  const variants = base!.units.map((u) => u.v)
  const plan = { op: 'vehiclePlan', ...sim, baseline: base!.id, variants } as const
  expect(await run({ ...plan, variants: variants.filter((v) => v !== 'Thermik') })).toMatchObject({
    ready: false,
    missing: ['THM_01'],
  })
  expect((await run(plan)).ready).toBe(true)
  const id = winter!.id
  const proof = await run({ op: 'vehicleEvidence', ...sim, id })
  expect(proof.units.filter((u) => u.changes?.changed)).toHaveLength(2)
  expect(proof.units.filter((u) => u.changes?.regulated)).toHaveLength(1)
  const { before: original, current } = proof.units.find((u) => u.xcu === 'ECM_01')!
  const query = {
    op: 'compare',
    a: { variant: original!.variant, hash: original!.revision },
    b: { variant: current.variant, hash: current.revision },
    ...sim,
  } as const
  expect((await run(query)).items).toMatchObject([
    { key: 'EgrLimit', a: { value: 28 }, b: { value: 26 }, delta: -2 },
  ])
  await expect(run({ ...query, example: false })).rejects.toThrow('UNKNOWN')
  const file = await run({ op: 'vehicleFile', ...sim, id })
  const snapshot = await run({ op: 'exampleProject', ...ctx })
  const text = new TextDecoder().decode(snapshot.bytes)
  expect(snapshot.hash).toBe(await sha(text))
  expect(await checkVehicle(text, id, file.bytes, base!.id)).toMatchObject({
    ok: true,
    manifestSha256: file.hash,
    units: 5,
  })
  expect(await run({ op: 'vehicles', ...ctx })).toEqual([])
  await expect(run({ op: 'vehicleFile', ...ctx, id })).rejects.toThrow('UNKNOWN_VEHICLE')
  expect(
    new TextDecoder().decode((await run({ op: 'export', format: 'json', ...ctx })).bytes),
  ).toBe(before)
})
it('verifies a selected file locally and rejects altered and cross-release proofs', async () => {
  const p = await seed(),
    run = harness(p),
    ctx = { v: 'Base', expected: tip(p), example: true, id: 'Winter_02' }
  const { bytes, hash } = await run({ op: 'vehicleFile', ...ctx })
  const proof = new File([bytes], 'manifest.json')
  const q = { op: 'verifyVehicle', ...ctx, file: proof } as const
  expect(await run(q)).toEqual({ matches: true, hash })
  expect((await run({ ...q, id: 'Serie_01' })).matches).toBe(false)
  expect((await run({ ...q, file: new File([bytes, ' '], 'other.json') })).matches).toBe(false)
  await expect(run({ ...q, expected: 'stale' })).rejects.toThrow('STALE')
})
