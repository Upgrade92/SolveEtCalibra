import { describe, it, expect } from 'vitest'
import init from 'sql.js'
import { apply, head, tip, values, type Project } from '../src/core'
import { seriesPlan, type SeriesRule } from '../src/variantSeries'
import { createSession } from '../src/session'
import type { Request, Replies } from '../src/protocol'
import { toJSON, fromJSON, toDB, fromDB } from '../src/database'
import { send, seed, source, write } from './fixture'

const rule: SeriesRule = {
  id: 'Cold',
  version: 1,
  component: 'Drive',
  componentVersion: 1,
  owner: 'Team A',
  scope: 'xcu',
  prefix: 'Car',
  key: 'X',
  unit: '',
  min: 10,
  max: 55,
  until: '2099-12-31',
  exceptions: {},
}
const day = '2026-01-01'
const names = Array.from({ length: 200 }, (_, i) => 'Car' + String(i + 1).padStart(3, '0'))
const plan = (p: Project) => seriesPlan(p, 'Cold', 'pilot', day)
const activate = (p: Project, config = rule) =>
  send(p, { kind: 'seriesRule', rule: config }, 'authority', 'Test criterion')
async function series(n = 200) {
  let p = await seed()
  for (const id of names.slice(0, n)) p = await send(p, { kind: 'branch', v: 'Base', id })
  p = await write(p, { X: 12 })
  p = await send(p, { kind: 'capture', v: 'Base', id: 'Drive', keys: ['X'] })
  return activate(p)
}
function worker(p: Project, save: (next: Project) => Promise<void>) {
  const run = createSession(p, {
    storage: 'test',
    save,
    encode: () => new Uint8Array(),
    load: async () => p,
  })
  return <R extends Request>(r: R) => run(r) as Promise<Replies[R['op']]>
}
const preview = (p: Project) =>
  ({
    op: 'seriesPreview',
    v: 'Base',
    expected: tip(p),
    id: rule.id,
    user: 'pilot',
    offset: 0,
  }) as const
const confirm = (p: Project, ticket: number) =>
  ({
    op: 'confirmSeries',
    v: 'Base',
    expected: tip(p),
    user: 'pilot',
    ticket,
    note: '200 targets',
  }) as const
describe('P4.22 · pinned series', () => {
  it('exposes all 200 targets before a single durable save, retains every parent and replays both formats', async () => {
    const p = await series(),
      before = toJSON(p),
      saves: Project[] = []
    const plan0 = plan(p)
    expect(plan0.cmd.targets.map((t) => t.v)).toEqual(names)
    expect(plan0.summary).toMatchObject({
      changed: 200,
      excluded: 1,
      blocked: 0,
      sample: 1,
      unrated: 200,
    })
    const run = worker(p, async (q) => {
      saves.push(q)
    })
    const first = await run(preview(p))
    expect(first.complete).toBe(false)
    await expect(run(confirm(p, first.ticket))).rejects.toThrow('SERIES_PREVIEW')
    await expect(
      run({ op: 'apply', cmd: plan0.cmd, expected: tip(p), user: 'pilot', note: 'bypass' }),
    ).rejects.toThrow('CONFIRM')
    expect(saves).toHaveLength(0)
    let page = first
    for (let offset = first.items.length; offset < first.total; offset += first.items.length)
      page = await run({ ...preview(p), offset })
    expect(page.complete).toBe(true)
    await expect(run({ ...confirm(p, page.ticket), user: 'admin' })).rejects.toThrow('STALE')
    await run(confirm(p, page.ticket))
    expect(saves).toHaveLength(1)
    const saved = saves[0]!
    expect(toJSON(p)).toBe(before)
    expect(saved.log.length - p.log.length).toBe(201)
    const SQL = await init()
    for (const q of [saved, await fromJSON(toJSON(saved)), await fromDB(SQL, toDB(SQL, saved))]) {
      expect(tip(q)).toBe(tip(saved))
      for (const v of names) {
        expect(head(q, v).parent).toBe(head(p, v).hash)
        expect(values(q, head(q, v).hash)).toEqual({ X: 12, Y: 2 })
      }
      expect(head(q, 'Base').hash).toBe(head(p, 'Base').hash)
    }
    const damaged = JSON.parse(toJSON(saved))
    damaged.events.at(-1).cmd.v = 'Base'
    await expect(fromJSON(JSON.stringify(damaged))).rejects.toThrow('SERIES_INCOMPLETE')
    const orphan = saved.log.at(-1)!.cmd
    await expect(send(p, orphan)).rejects.toThrow('SERIES_INCOMPLETE')
    const partial = JSON.parse(toJSON(saved))
    partial.events.pop()
    partial.head = partial.events.at(-1).hash
    await expect(fromJSON(JSON.stringify(partial))).rejects.toThrow('SERIES')
  }, 20000)
  it('refuses every target when only the last variant has the wrong unit or a lower ceiling', async () => {
    const p = await series()
    for (const [suffix, issue] of [
      ['0 250 PHYS_UNIT "Pa"', 'TYPE'],
      ['0 5', 'LIMIT'],
    ] as const) {
      const q = await send(p, {
        kind: 'migrate',
        v: 'Car200',
        source: source().replace('0 250', suffix),
      })
      const preview = plan(q)
      expect(preview.summary.blocked).toBe(1)
      expect(preview.rows.at(-1)).toMatchObject({ v: 'Car200', error: issue })
      await expect(send(q, preview.cmd)).rejects.toThrow('SERIES_BLOCKED')
      expect(values(q, head(q, 'Car001').hash).X).toBe(1)
    }
  })
  it('blocks the whole group if only target 200 falls outside the engineer grant', async () => {
    let p = await series()
    p = await send(p, { kind: 'grant', groups: ['Drive'], keys: [] }, 'admin')
    p = await send(p, {
      kind: 'migrate',
      v: 'Car200',
      source: source().replace('FUNCTION Drive', 'FUNCTION Cooling'),
    })
    const before = tip(p)
    const result = seriesPlan(p, 'Cold', 'engineer', day)
    expect(result.summary).toMatchObject({ changed: 199, blocked: 1 })
    expect(result.rows.at(-1)?.error).toBe('FORBIDDEN')
    await expect(send(p, result.cmd, 'engineer')).rejects.toThrow('SERIES_BLOCKED')
    expect(tip(p)).toBe(before)
  })
  it('follows a merge after a manual edit and keeps the regulatory review on the new revision', async () => {
    let p = await series(2)
    p = await send(p, { kind: 'use', v: 'Car001', id: 'Drive', version: 1 })
    p = await send(p, { kind: 'merge', v: 'Car002', other: 'Car001', choices: {} })
    p = await write(p, { X: 24 }, 'pilot', 'Car002')
    p = await send(p, {
      kind: 'metadata',
      v: 'Base',
      key: 'X',
      attributes: { RXSWIN: 'AA' },
      label: '',
    })
    p = await send(p, { kind: 'capture', v: 'Base', id: 'Drive', keys: ['X'] })
    p = await activate(p, { ...rule, version: 2, scope: 'linked', componentVersion: 2 })
    const result = plan(p)
    expect(result.summary).toMatchObject({ unchanged: 1, changed: 1, blocked: 0 })
    expect(result.rows.at(-1)).toMatchObject({ linked: 1, cells: [{ regulated: true }] })
    const q = await send(p, result.cmd)
    expect(head(q, 'Car001').hash).toBe(head(p, 'Car001').hash)
    expect(head(q, 'Car002').pending).toBe(true)
    await expect(send(q, { kind: 'release', v: 'Car002' })).rejects.toThrow('REVIEW_REQUIRED')
  })
  it('recomputes membership and rejects edited lists, role loss, elapsed validity or another writer', async () => {
    let p = await series(3)
    p = await send(p, { kind: 'grant', keys: ['X'], groups: [] }, 'admin')
    const cmd = plan(p).cmd
    await expect(send(p, { ...cmd, targets: cmd.targets.slice(1) })).rejects.toThrow('STALE')
    await expect(send(p, { ...cmd, targets: [...cmd.targets].reverse() })).rejects.toThrow('STALE')
    await expect(send(await write(p, { Y: 8 }, 'pilot', 'Car002'), cmd)).rejects.toThrow('STALE')
    const denied = await send(p, { kind: 'grant', keys: [], groups: [] }, 'admin')
    await expect(send(denied, cmd, 'engineer')).rejects.toThrow('STALE')
    await expect(send(denied, plan(denied).cmd, 'engineer')).rejects.toThrow('SERIES_BLOCKED')
    await expect(apply(p, cmd, 'pilot', 'expired', '2100-01-01T00:00:00.000Z')).rejects.toThrow(
      'SERIES_BLOCKED',
    )
    const run = worker(p, async () => {
      throw Error('STALE')
    })
    const page = await run(preview(p))
    await expect(run(confirm(p, page.ticket))).rejects.toThrow('STALE')
    expect((await run({ op: 'open' })).tip).toBe(tip(p))
  })
  it('follows component dependencies through branch inheritance, isolates foreign xCUs and explicit exceptions', async () => {
    let p = await series(3)
    p = await send(p, { kind: 'use', v: 'Car001', id: 'Drive', version: 1 })
    p = await send(p, { kind: 'branch', v: 'Car001', id: 'CarChild' })
    p = await send(p, { kind: 'create', xcu: 'TCM', v: 'CarOther', source: source() })
    p = await write(p, { X: 22 })
    p = await send(p, { kind: 'capture', v: 'Base', id: 'Drive', keys: ['X'] })
    const next = {
      ...rule,
      version: 2,
      scope: 'linked' as const,
      componentVersion: 2,
      exceptions: { Car001: 'Frozen' },
    }
    await expect(send(p, { kind: 'seriesRule', rule: next })).rejects.toThrow('FORBIDDEN')
    await expect(activate(p)).rejects.toThrow('SERIES_VERSION')
    p = await activate(p, next)
    const result = plan(p)
    expect(result.cmd.targets.map((t) => t.v)).toEqual(['CarChild'])
    expect(result.rows.find((r) => r.v === 'Car001')).toMatchObject({
      excluded: 'EXCEPTION',
      reason: 'Frozen',
    })
    expect(result.rows.find((r) => r.v === 'CarOther')?.excluded).toBe('XCU')
    expect(result.rows.find((r) => r.v === 'Car003')?.excluded).toBe('UNLINKED')
    const saved = await send(p, result.cmd)
    expect(values(saved, head(saved, 'CarChild').hash).X).toBe(22)
    expect(values(saved, head(saved, 'Car001').hash).X).toBe(12)
  })
  it('counts seeded mandatory violations independently of IQR false positives and misses', async () => {
    let p = await series(7)
    for (const [i, x] of [9, 10, 10, 11, 12, 16, 50].entries())
      p = await write(p, { X: x }, 'pilot', names[i])
    expect(plan(p).summary).toMatchObject({
      sample: 7,
      violations: 1,
      missed: 1,
      falseAlarms: 1,
      unrated: 0,
    })
    const strict = await activate(p, { ...rule, version: 2, min: 15 })
    await expect(send(strict, plan(strict).cmd)).rejects.toThrow('SERIES_BLOCKED')
  })
})
