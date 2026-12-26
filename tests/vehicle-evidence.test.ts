import init from 'sql.js'
import { it, expect } from 'vitest'
import { canonical, head, sha, tip, values } from '../src/core'
import { toJSON, fromJSON, fromDB, toDB } from '../src/database'
import { manifest, vehicleFile } from '../src/vehicleEvidence'
import { send, write } from './fixture'
import { harness } from './readonly'
import { changedFleet, fleet } from './fleet'
it('separates the selected branch, the author of the revision and the releasing branch', async () => {
  const p = await fleet(),
    m = await manifest(p, 'R1')
  expect(m.baseline).toBeNull()
  expect(m.vehicle).toMatchObject({ id: 'R1', hash: tip(p), user: 'pilot' })
  expect(m.units.map((u) => u.xcu)).toEqual(['Box', 'Brake', 'ECM'])
  const motor = m.units[2]!
  expect(motor.before).toBeNull()
  expect(motor.changes).toBeNull()
  expect(motor.current).toMatchObject({
    variant: 'Winter',
    origin: 'Base',
    release: { variant: 'Base' },
    approval: null,
    attributes: [],
  })
  await expect(manifest(p, 'Ghost')).rejects.toThrow('UNKNOWN_VEHICLE')
})
it('binds evidence to the exact approved revision, its structure, effective data and changed metadata', async () => {
  const p = await changedFleet(),
    m = await manifest(p, 'R2'),
    r = head(p, 'Winter')
  expect(m.baseline?.id).toBe('R1')
  expect(m.units[0]?.changes?.changed).toBe(0)
  expect(m.units[2]).toMatchObject({
    before: { variant: 'Winter', revision: head(p, 'Base').hash, release: { variant: 'Base' } },
    current: {
      revision: r.hash,
      schema: r.schema,
      sourceSha256: await sha(p.schemas[r.schema]!.source),
      valuesSha256: await sha(canonical(values(p, r.hash))),
      parameters: 2,
      approval: { hash: p.log.at(-3)?.hash, user: 'authority' },
      release: { hash: p.log.at(-2)?.hash, user: 'pilot' },
      attributes: [
        { key: 'X', name: 'Regulation Number', value: 'R83' },
        { key: 'X', name: 'rxswin', value: 'Example-1' },
      ],
    },
    changes: { changed: 1, values: 1, metadata: 1, regulated: 1 },
  })
  const file = await vehicleFile(p, 'R2')
  expect(new TextDecoder().decode(file.bytes)).toBe(canonical(m))
  expect(canonical(m)).not.toMatch(/do not export|ASAP2_VERSION|"patch"|"note"/)
  expect(file.hash).toBe(await sha(file.bytes))
})
it('retains the original proof and value delta after a rename, new review, new release and both recovery formats', async () => {
  const p = await changedFleet(),
    file = await vehicleFile(p, 'R2')
  let q = await send(p, { kind: 'rename', name: 'Later' }, 'admin')
  q = await write(q, { X: 8 }, 'pilot', 'Winter')
  q = await send(q, { kind: 'approve', v: 'Winter' }, 'authority')
  q = await send(q, { kind: 'release', v: 'Winter' })
  const SQL = await init()
  for (const restored of [q, await fromJSON(toJSON(q)), await fromDB(SQL, toDB(SQL, q))]) {
    const run = harness(restored)
    const context = { expected: tip(restored), v: 'Base', id: 'R2' }
    expect(await run({ op: 'vehicleFile', ...context })).toEqual(file)
    const info = await run({ op: 'vehicleEvidence', ...context })
    expect(info.project).toBe('Projekt')
    const { before, current } = info.units[2]!
    const changes = await run({
      ...context,
      op: 'compare',
      a: { variant: before!.variant, hash: before!.revision },
      b: { variant: current.variant, hash: current.revision },
    })
    expect(changes.items).toMatchObject([{ key: 'X', a: { value: 1 }, b: { value: 7 }, delta: 6 }])
    expect(current.release.hash).toBe(p.log.at(-2)?.hash)
    await expect(run({ ...context, op: 'vehicleFile', expected: tip(p) })).rejects.toThrow('STALE')
  }
})
it('rejects missing decisions', async () => {
  const p = await changedFleet()
  for (const kind of ['approve', 'release']) {
    const q = { ...p, log: p.log.filter((e) => e.cmd.kind !== kind) }
    await expect(manifest(q, 'R2')).rejects.toThrow('VEHICLE')
  }
})
