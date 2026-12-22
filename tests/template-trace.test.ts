import { describe, it, expect } from 'vitest'
import { head, sha, tip, type Project } from '../src/core'
import { fromJSON, toJSON } from '../src/database'
import { seed, send, write, source } from './fixture'
import { harness } from './readonly'
const v = 'Base',
  id = 'Start'
async function example() {
  const p = await send(await seed(), { kind: 'template', v, id, scope: 'xcu', keys: ['X', 'Y'] })
  return write(p, { X: 11, Y: 22 })
}
function adopt(p: Project, target = v, version = 1) {
  return send(p, {
    kind: 'applyTemplate',
    id,
    version,
    template: p.templates[id]![version - 1]!.hash,
    v: target,
  })
}
function query(p: Project, filter: 'applications' | 'variants' | 'vehicles' = 'variants') {
  return { op: 'templateUsage', expected: tip(p), v, id, version: 1, filter, offset: 0 } as const
}
describe('trace pinned template contributions', () => {
  it('traces effective keys through forks to immutable vehicle members and retains original branch names', async () => {
    let p = await adopt(await example())
    const applied = head(p, v).hash
    p = await send(p, { kind: 'branch', v, id: 'Shared' })
    p = await send(p, { kind: 'release', v: 'Shared' })
    p = await send(p, { kind: 'create', xcu: 'TCM', v: 'Box', source: source() })
    p = await write(p, { X: 1, Y: 2 }, 'pilot', 'Box')
    p = await send(p, { kind: 'release', v: 'Box' })
    p = await send(p, { kind: 'vehicle', id: 'Car1', variants: ['Shared', 'Box'] })
    const car = tip(p)
    p = await write(p, { X: 20 }, 'pilot', 'Shared')
    p = await write(p, { X: 1 }, 'pilot', 'Shared')
    p = await write(p, { X: 100, Y: 100 })
    const before = toJSON(p),
      run = harness(p)
    const active = await run(query(p))
    expect(active.counts).toEqual({ applications: 1, variants: 1, vehicles: 1 })
    expect(active.items[0]).toMatchObject({ v: 'Shared', count: 1, sample: ['Y'] })
    const vehicles = await run(query(p, 'vehicles'))
    expect(vehicles.items[0]).toMatchObject({
      v: 'Shared',
      rev: applied,
      vehicle: 'Car1',
      hash: car,
      count: 2,
      sample: ['X', 'Y'],
    })
    const applications = await run(query(p, 'applications'))
    expect(applications.items[0]).toMatchObject({ v, rev: applied, count: 2 })
    expect(toJSON(p)).toEqual(before)
    const exportQuery = { ...query(p), op: 'templateReport' } as const
    const report = await run(exportQuery)
    expect(report.hash).toEqual(await sha(report.bytes))
    const text = new TextDecoder().decode(report.bytes)
    expect(text).not.toContain('ASAP2_VERSION')
    expect(JSON.parse(text)).toMatchObject({
      head: tip(p),
      template: { id, version: 1, rev: p.templates[id]![0]!.rev },
      vehicles: [{ vehicle: 'Car1', origins: [{ application: applied, keys: ['X', 'Y'] }] }],
    })
    expect((await harness(await fromJSON(before))(exportQuery)).hash).toBe(report.hash)
  })
  it('attributes only actual changes and joins multiple applications of the same version', async () => {
    let p = await example()
    p = await write(p, { X: 1 })
    p = await adopt(p)
    const first = head(p, v).hash
    p = await write(p, { X: 7 })
    p = await adopt(p)
    const second = head(p, v).hash
    const run = harness(p),
      q = query(p)
    expect((await run(q)).counts).toEqual({ applications: 2, variants: 1, vehicles: 0 })
    const data = await run({ ...q, op: 'templateReport' })
    const result = JSON.parse(new TextDecoder().decode(data.bytes))
    expect(result.variants[0].origins).toEqual(
      expect.arrayContaining([
        { application: first, keys: ['Y'] },
        { application: second, keys: ['X'] },
      ]),
    )
  })
  it('follows only the values actually merged and forgets keys lost during migration', async () => {
    let p = await send(await example(), { kind: 'branch', v, id: 'Donor' })
    p = await adopt(p, 'Donor')
    p = await write(p, { X: 70 })
    p = await send(p, { kind: 'merge', v, other: 'Donor', choices: { X: 'A' } })
    p = await write(p, { Y: 20 }, 'pilot', 'Donor')
    p = await send(p, { kind: 'migrate', v, source: source('X', 'Y', 30) })
    const rows = (await harness(p)(query(p))).items
    expect(rows.find((x) => x.v === v)).toMatchObject({ count: 1, sample: ['Y'] })
    expect(rows.find((x) => x.v === 'Donor')).toMatchObject({ count: 1, sample: ['X'] })
    p = await send(p, { kind: 'migrate', v, source: source('X', 'Y', 16, 'UWORD') })
    p = await send(p, { kind: 'migrate', v, source: source() })
    p = await write(p, { Y: 2 })
    expect((await harness(p)(query(p))).items.map((x) => x.v)).toEqual(['Donor'])
  })
  it('isolates versions and shows all active branches in bounded pages', async () => {
    let p = await adopt(await example())
    for (let i = 0; i < 15; i++) p = await send(p, { kind: 'branch', v, id: 'Copy' + i })
    p = await write(p, { X: 45 })
    p = await send(p, { kind: 'template', v, id, scope: 'schema', keys: ['X'] })
    p = await adopt(p, 'Copy1', 2)
    const run = harness(p),
      q = query(p)
    expect((await run(q)).items).toHaveLength(12)
    expect((await run({ ...q, offset: 12 })).items).toHaveLength(4)
    expect((await run({ ...q, version: 2 })).items.map((x) => x.v)).toEqual(['Copy1'])
    await expect(run({ ...q, version: 3 })).rejects.toThrow('UNKNOWN')
    await expect(run({ ...q, offset: -1 })).rejects.toThrow('VALIDATION')
  })
})
