import { describe, it, expect } from 'vitest'
import init from 'sql.js'
import { empty, head, tip, values, type Project, type Command } from '../src/core'
import { fromDB, toDB, fromJSON, toJSON } from '../src/database'
import { source, seed, create, send, write } from './fixture'
const v = 'Base'
const publish = (p: Project, scope: 'schema' | 'xcu' = 'schema', keys = ['X', 'Y'], variant = v) =>
  send(p, { kind: 'template', id: 'Drive', v: variant, keys, scope }, 'pilot', 'Prüfstand 1')
function use(p: Project, target = v, version = 1) {
  return {
    kind: 'applyTemplate',
    id: 'Drive',
    v: target,
    version,
    template: p.templates.Drive![version - 1]!.hash,
  } as const
}
describe('immutable calibration templates', () => {
  it('pins the named branch even when it shares its head and supports independent versions', async () => {
    let p = await seed()
    const rev = head(p, v).hash
    p = await send(p, { kind: 'branch', v, id: 'Shared' })
    p = await publish(p, 'schema', ['X', 'Y'], 'Shared')
    const first = tip(p)
    expect(p.templates.Drive![0]).toMatchObject({
      hash: first,
      rev,
      v: 'Shared',
      keys: ['X', 'Y'],
      scope: 'schema',
    })
    expect(head(p, v).hash).toBe(rev)
    p = await write(p, { X: 0 }, 'pilot', 'Shared')
    p = await publish(p, 'xcu', ['X'], 'Shared')
    expect(p.templates.Drive).toHaveLength(2)
    expect(Object.isFrozen(p.templates.Drive![0]!.keys)).toBe(true)
    p = await write(p, { X: 17 }, 'pilot', 'Shared')
    const copy = await send(p, use(p, v, 2))
    expect(head(copy, v).patch).toEqual({ X: 0 })
    const restored = await send(copy, use(p))
    expect(head(restored, v).patch).toEqual({ X: 1 })
    expect(head(restored, v).parent).toBe(head(copy, v).hash)
    expect(values(restored, head(restored, 'Shared').hash)).toEqual({ X: 17, Y: 2 })
    expect(restored.log.at(-1)?.cmd).toMatchObject({ template: first, version: 1 })
    expect(await fromJSON(toJSON(restored))).toEqual(restored)
    const SQL = await init()
    expect(await fromDB(SQL, toDB(SQL, restored))).toEqual(restored)
  })
  it('restricts authors and requires a complete, unique selection with genuine references', async () => {
    const p = await seed()
    const cmd = { kind: 'template', v, id: 'Drive', scope: 'xcu', keys: ['X'] } as const
    for (const user of ['engineer', 'authority'] as const)
      await expect(send(p, { ...cmd, keys: ['X'] }, user)).rejects.toThrow('FORBIDDEN')
    for (const keys of [[], ['X', 'X'], ['absent']])
      await expect(publish(p, 'xcu', keys)).rejects.toThrow('UNKNOWN')
    await expect(publish(await create())).rejects.toThrow('UNKNOWN')
    await expect(
      send(p, { ...cmd, keys: ['X'], scope: 'global' } as unknown as Command),
    ).rejects.toThrow('VALIDATION')
    const q = await publish(p)
    await expect(send(q, use(q))).rejects.toThrow('NO_CHANGE')
    await expect(send(q, { ...use(q), version: 99 })).rejects.toThrow('UNKNOWN')
    await expect(send(q, { ...use(q), template: '0'.repeat(64) })).rejects.toThrow('STALE')
    await expect(send(q, { ...use(q), patch: { X: 77 } } as Command)).rejects.toThrow('VALIDATION')
  })
  it('enforces explicit xCU and A2L scope, compatible conversion and target limits atomically', async () => {
    let p = await publish(await publish(await seed()), 'xcu')
    for (const [name, xcu, s] of [
      ['Box', 'TCM', source()],
      ['Same', 'ECM', source()],
      ['Moved', 'ECM', source('X', 'Y', 30)],
      ['Unit', 'ECM', source().replace('0 250 /end', '0 250 PHYS_UNIT "ms" /end')],
      ['Missing', 'ECM', source('X', 'Z')],
      ['Limit', 'ECM', source().replaceAll('0 250', '0 1')],
    ] as const)
      p = await send(p, { kind: 'create', xcu, v: name, source: s })
    for (const version of [1, 2])
      await expect(send(p, use(p, 'Box', version))).rejects.toThrow('XCU')
    await expect(send(p, use(p, 'Moved'))).rejects.toThrow('TEMPLATE_SCOPE')
    expect(head(await send(p, use(p, 'Same')), 'Same').patch).toEqual({ X: 1, Y: 2 })
    expect(head(await send(p, use(p, 'Moved', 2)), 'Moved').patch).toEqual({ X: 1, Y: 2 })
    for (const [name, error] of [
      ['Unit', 'TYPE'],
      ['Missing', 'UNKNOWN'],
      ['Limit', 'LIMIT'],
    ] as const) {
      await expect(send(p, use(p, name, 2))).rejects.toThrow(error)
      expect(values(p, head(p, name).hash)).toEqual({})
    }
  })
  it('checks all assignments again and preserves CB warnings from source and target', async () => {
    let p = await send(await seed(), { kind: 'branch', v, id: 'Target' })
    p = await send(p, {
      kind: 'metadata',
      v,
      key: 'X',
      attributes: { RXSWIN: 'XX' },
      label: 'critical',
    })
    p = await publish(p)
    p = await write(p, { X: 30 }, 'pilot', 'Target')
    const cmd = use(p, 'Target')
    p = await send(p, { kind: 'grant', keys: ['X'], groups: [] }, 'admin')
    await expect(send(p, cmd, 'engineer')).rejects.toThrow('FORBIDDEN')
    await expect(send(p, cmd, 'authority')).rejects.toThrow('FORBIDDEN')
    p = await send(p, { kind: 'grant', keys: ['X', 'Y'], groups: [] }, 'admin')
    p = await send(p, cmd, 'engineer')
    expect(head(p, 'Target').patch).toEqual({ X: 1 })
    expect(p.log.at(-1)?.warning).toBe(true)
    await expect(send(p, { kind: 'release', v: 'Target' })).rejects.toThrow('REVIEW_REQUIRED')
    const ordinary = await publish(await seed())
    let marked = await write(ordinary, { Y: 4 })
    marked = await send(marked, {
      kind: 'metadata',
      v,
      key: 'Y',
      attributes: { homologation: 'yes' },
      label: '',
    })
    marked = await send(marked, { kind: 'approve', v }, 'authority')
    marked = await send(marked, { kind: 'release', v })
    expect(head(await send(marked, use(marked)), v).pending).toBe(true)
  })
  it('accepts old snapshots without templates without adding events or changing their bytes', async () => {
    const p = await send(await seed(), { kind: 'capture', v, id: 'Old', keys: ['Y'] })
    const data = toJSON(p),
      r = await fromJSON(data)
    expect(r.templates).toEqual({})
    expect(toJSON(r)).toBe(data)
    expect((await fromJSON(toJSON(empty()))).templates).toEqual({})
  })
})
