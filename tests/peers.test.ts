import { describe, expect, it } from 'vitest'
import { tip, type Project } from '../src/core'
import { toJSON } from '../src/database'
import { source, seed, send, write } from './fixture'
import { harness } from './readonly'
const v = 'Base'
const peers = ['V1', 'V2', 'V3', 'V4']
async function group() {
  let p = await seed()
  for (const [i, id] of peers.entries()) {
    p = await send(p, { kind: 'branch', v, id })
    p = await write(p, { X: 10 + i }, 'pilot', id)
  }
  return p
}
const query = (p: Project) => ({ op: 'peers', v, expected: tip(p), peers, offset: 0 }) as const
describe('advisory cross-variant checks', () => {
  it('excludes the active variant and compares against independently resolved reference heads', async () => {
    const p = await group(),
      before = toJSON(p),
      run = harness(p),
      q = query(p)
    const result = await run(q)
    expect(result.counts).toEqual({ all: 2, outlier: 1, inside: 1, unrated: 0 })
    expect(result.items[0]).toMatchObject({
      key: 'X',
      status: 'outlier',
      value: 1,
      n: 4,
      q1: 10.75,
      median: 11.5,
      q3: 12.25,
      lower: 8.5,
      upper: 14.5,
    })
    expect(result.items[1]).toMatchObject({
      key: 'Y',
      status: 'inside',
      value: 2,
      n: 4,
      lower: 2,
      upper: 2,
    })
    expect(await run({ ...q, peers: [...peers].reverse() })).toEqual(result)
    expect((await run({ ...q, filter: 'outlier' })).total).toBe(1)
    expect((await run({ ...q, search: 'offset' })).items.map((x) => x.key)).toEqual(['Y'])
    expect(toJSON(p)).toEqual(before)
  })
  it('explains skipped values and prevents aliases and duplicate heads from inflating the sample', async () => {
    let p = await group()
    p = await send(p, { kind: 'branch', v, id: 'TargetCopy' })
    p = await send(p, { kind: 'branch', v: 'V1', id: 'V1Copy' })
    p = await send(p, { kind: 'create', v: 'NoData', xcu: 'ECM', source: source() })
    p = await send(p, {
      kind: 'create',
      v: 'OtherUnit',
      xcu: 'ECM',
      source: source().replace('0 250 /end', '0 250 PHYS_UNIT "ms" /end'),
    })
    p = await write(p, { X: 10 }, 'pilot', 'OtherUnit')
    p = await send(p, { kind: 'branch', v, id: 'Bad' })
    p = await write(p, { X: 255 }, 'pilot', 'Bad')
    const run = harness(p),
      q = {
        ...query(p),
        peers: ['TargetCopy', 'V1', 'V1Copy', 'NoData', 'OtherUnit', 'Bad', 'V2', 'V3'],
      }
    const page = await run(q)
    expect(page.items.find((x) => x.key === 'X')).toMatchObject({
      status: 'unrated',
      n: 3,
      reason: 'small',
    })
    expect(page.items.find((x) => x.key === 'X')?.lower).toBeUndefined()
    const evidence = await run({ ...q, op: 'peerValues', key: 'X' })
    expect(evidence.items.map((x) => [x.variant, x.reason ?? x.value])).toEqual([
      ['Bad', 'limit'],
      ['NoData', 'missing'],
      ['OtherUnit', 'incompatible'],
      ['TargetCopy', 'shared'],
      ['V1', 10],
      ['V1Copy', 'shared'],
      ['V2', 11],
      ['V3', 12],
    ])
  })
  it('does not rate an absent target, accepts zero and clears results after a save', async () => {
    let p = await group()
    p = await send(p, { kind: 'create', v: 'New', xcu: 'ECM', source: source() })
    p = await write(p, { X: 0 }, 'pilot', 'New')
    const run = harness(p)
    const result = await run({ ...query(p), v: 'Base', peers: ['New', 'V1', 'V2', 'V3'] })
    expect(result.items.find((x) => x.key === 'X')?.n).toBe(4)
    const { createSession } = await import('../src/session')
    const r = createSession(p, {
      storage: 'test',
      save: async () => {},
      load: async () => p,
      encode: () => new Uint8Array(),
    })
    await r({ op: 'select', v: 'New' })
    const q = { ...query(p), v: 'New' }
    expect(await r(q)).toMatchObject({ counts: { unrated: 1 } })
    const next = await r({
      op: 'apply',
      cmd: { kind: 'write', v: 'New', patch: { Y: 2 } },
      user: 'pilot',
      expected: q.expected,
      note: 'Test',
    })
    if (typeof next !== 'object' || !next || !('tip' in next)) throw Error('Missing updated view')
    await expect(r(q)).rejects.toThrow('STALE')
    expect(await r({ ...q, expected: next.tip })).toMatchObject({ counts: { unrated: 0 } })
  })
  it('rejects invalid groups, other xCUs, unknown keys and stale requests', async () => {
    const p = await send(await group(), { kind: 'create', v: 'TCM', xcu: 'TCM', source: source() })
    const run = harness(p),
      q = query(p)
    for (const invalid of [[], [v], ['V1', 'V1']])
      await expect(run({ ...q, peers: invalid })).rejects.toThrow('VALIDATION')
    await expect(run({ ...q, peers: ['TCM'] })).rejects.toThrow('XCU')
    await expect(run({ ...q, op: 'peerValues', key: 'absent' })).rejects.toThrow('UNKNOWN')
    await expect(run({ ...q, offset: -1 })).rejects.toThrow('VALIDATION')
    await expect(run({ ...q, expected: 'obsolete' })).rejects.toThrow('STALE')
  })
})
