import { describe, it, expect } from 'vitest'
import { demo } from '../src/reports'
import { head, tip, empty } from '../src/core'
import { createSession } from '../src/session'
import { create, seed, send, write } from './fixture'
import { toJSON } from '../src/database'
import type { Replies } from '../src/protocol'
import { harness } from './readonly'
describe('project overview', () => {
  it('exposes actionable counts for the whole project, independent of status filtering', async () => {
    const p = await demo(),
      run = harness(p),
      query = { op: 'overview', v: 'Basis', expected: tip(p) } as const
    const result = await run(query)
    expect(result.counts).toEqual({
      all: 3,
      ready: 1,
      released: 1,
      blocked: 1,
      review: 1,
      findings: 0,
    })
    expect(result.items.map((x) => x.variant)).toEqual(['Basis', 'Winter', 'Getriebe'])
    expect(result.items[0]).toMatchObject({
      total: 14,
      missing: 0,
      flagged: 0,
      review: true,
      head: head(p, 'Basis').hash,
      version: '3.4',
    })
    expect(JSON.stringify(result)).not.toMatch(/ASAP2_VERSION|"patch"|"history"|"raw"/)
    const scoped = await run({ ...query, xcu: 'ECM_01', status: 'ready' })
    expect(scoped.counts.all).toBe(2)
    expect(scoped.items.map((x) => x.variant)).toEqual(['Winter'])
    expect((await run({ ...query, search: 'gEtRiEbE' })).total).toBe(1)
    await expect(run({ ...query, expected: 'obsolete' })).rejects.toThrow('STALE')
    expect((await run({ op: 'open' })).v).toBe('Basis')
  })
  it('separates missing and flagged values and preserves review when blocked twice', async () => {
    let p = await write(await create(), { X: 255 })
    p = await send(p, {
      kind: 'metadata',
      v: 'Base',
      key: 'X',
      label: 'critical',
      attributes: { RXSWIN: '123' },
    })
    const run = harness(p),
      q = { op: 'overview', v: 'Base', expected: tip(p) } as const
    const result = await run({ ...q, status: 'findings' })
    expect(result.counts).toMatchObject({ all: 1, blocked: 1, review: 1, findings: 1, ready: 0 })
    expect(result.items[0]).toMatchObject({
      total: 2,
      flagged: 1,
      missing: 1,
      review: true,
      status: 'blocked',
    })
    expect((await run({ ...q, status: 'review' })).total).toBe(1)
  })
  it('paginates 200 variants, including shared heads, with no project changes', async () => {
    let p = await seed()
    for (let i = 1; i < 200; i++) p = await send(p, { kind: 'branch', v: 'Base', id: 'V' + i })
    const before = toJSON(p),
      run = harness(p)
    const q = { op: 'overview', v: 'Base', expected: tip(p) } as const
    const first = await run(q),
      last = await run({ ...q, offset: 192 })
    expect(first.counts.ready).toBe(200)
    expect(first.items).toHaveLength(12)
    expect(last.items).toHaveLength(8)
    expect(new Set(first.items.map((i) => i.variant)).size).toBe(12)
    expect(JSON.stringify(first).length).toBeLessThan(16000)
    await expect(run({ ...q, offset: -1 })).rejects.toThrow('VALIDATION')
    expect(toJSON(p)).toEqual(before)
  })
  it('uses the entire current project state after review and release', async () => {
    const p = await demo(),
      run = createSession(p, {
        storage: 'test',
        save: async () => {},
        load: async () => empty(),
        encode: () => new Uint8Array(),
      })
    const q = { op: 'overview', v: 'Basis', expected: tip(p), search: 'Basis' } as const
    await run(q)
    const approved = (await run({
      op: 'apply',
      cmd: { kind: 'approve', v: 'Basis' },
      user: 'authority',
      note: 'OK',
      expected: q.expected,
    })) as Replies['apply']
    expect(
      ((await run({ ...q, expected: approved.tip })) as Replies['overview']).counts.ready,
    ).toBe(1)
    const released = (await run({
      op: 'apply',
      cmd: { kind: 'release', v: 'Basis' },
      user: 'pilot',
      note: 'OK',
      expected: approved.tip,
    })) as Replies['apply']
    expect(
      ((await run({ ...q, expected: released.tip })) as Replies['overview']).counts.released,
    ).toBe(1)
  })
})
