import { describe, it, expect } from 'vitest'
import { head, tip, type Project, type User } from '../src/core'
import { send, seed, write } from './fixture'
import { harness } from './readonly'
import { createSession } from '../src/session'

const v = 'Base',
  id = 'A-001'
async function open() {
  const p = await send(await seed(), { kind: 'grant', keys: [], groups: ['Drive'] }, 'admin')
  return send(p, {
    kind: 'createTask',
    v,
    id,
    title: 'Drehzahl prüfen',
    owner: 'engineer',
    group: 'Drive',
  })
}
const list = (p: Project, user: User = 'pilot') =>
  ({ op: 'tasks', expected: tip(p), v, user, offset: 0 }) as const
const detail = (p: Project, user: User = 'engineer') =>
  ({ op: 'taskDetail', expected: tip(p), v, user, id, offset: 0 }) as const
const action = (p: Project) => ({ kind: 'taskAction', id, v, task: p.tasks[id]!.hash }) as const
async function submitted() {
  const q = await open()
  const a = await send(q, { ...action(q), action: 'start' }, 'engineer')
  return send(a, { ...action(a), action: 'submit' }, 'engineer')
}
describe('task workspace', () => {
  it('filters by responsibility, active variant, status and text in bounded pages', async () => {
    let p = await send(await open(), { kind: 'branch', v, id: 'Fork' })
    for (let i = 1; i <= 13; i++)
      p = await send(p, {
        kind: 'createTask',
        v: 'Fork',
        id: 'Test' + i,
        title: 'Zweig ' + i,
        group: 'Drive',
        owner: 'pilot',
      })
    p = await send(p, { ...action(p), action: 'escalate' }, 'engineer')
    const run = harness(p),
      q = list(p)
    expect(await run(q)).toMatchObject({ total: 1, items: [{ id, status: 'escalated' }] })
    const all = await run({ ...q, project: true })
    expect(all.counts).toMatchObject({ all: 14, open: 13, escalated: 1 })
    expect(all.items).toHaveLength(12)
    const focused = await run({ ...q, project: true, focus: 'Test1' })
    expect(focused.offset).toBe(12)
    expect(focused.items.map((t) => t.id)).toEqual(['Test2', 'Test1'])
    expect((await run({ ...q, focus: 'Test1' })).offset).toBe(0)
    expect(JSON.stringify(all)).not.toMatch(/ASAP2_VERSION|"note"|"parent"|"patch"/)
    expect((await run({ ...q, project: true, offset: 12 })).items).toHaveLength(2)
    expect((await run({ ...q, project: true, search: 'zWeIg 1', status: 'open' })).total).toBe(5)
    expect(
      (await run({ ...q, project: true, mine: true, user: 'admin' })).items.map((t) => t.id),
    ).toEqual([id])
    expect((await run({ ...q, mine: true, user: 'engineer' })).total).toBe(0)
    await expect(run({ ...q, offset: -1 })).rejects.toThrow('VALIDATION')
    await expect(run({ ...q, expected: 'old' })).rejects.toThrow('STALE')
    const audit = await run({ op: 'audit', expected: tip(p), v, search: id, offset: 0 })
    expect(audit.total).toBe(2)
  })
  it('isolates task history and disables acceptance on a newer target or another variant', async () => {
    let p = await submitted()
    const before = head(p, v).hash
    const base = await harness(p)(detail(p, 'authority'))
    expect(base.actions).toContain('accept')
    expect(base.history.items.map((e) => e.action)).toEqual(['submit', 'start', 'create'])
    expect(base.history.items[0]?.rev).toBe(before)
    p = await write(p, { X: 11 })
    p = await send(p, { kind: 'branch', v, id: 'Fork' })
    const run = harness(p)
    const stale = await run(detail(p, 'authority'))
    expect(stale.stale).toBe(true)
    expect(stale.actions).not.toContain('accept')
    expect(stale.actions).toContain('return')
    expect((await run({ ...list(p, 'authority'), mine: true })).total).toBe(1)
    await run({ op: 'select', v: 'Fork' })
    expect((await run({ ...detail(p, 'authority'), v: 'Fork' })).actions).toEqual([])
    await expect(run({ ...detail(p), v: 'Fork', id: 'absent' })).rejects.toThrow('UNKNOWN')
  })
  it('retains the old state and history on storage failure, then rejects a repeated request on the old head', async () => {
    let p = await open(),
      fail = true
    const run = createSession(p, {
      storage: 'test',
      save: async (next) => {
        if (fail) throw Error('QUOTA')
        p = next
      },
      load: async () => p,
      encode: () => new Uint8Array(),
    })
    const cmd = {
      op: 'apply',
      cmd: { ...action(p), action: 'start' },
      expected: tip(p),
      user: 'engineer',
      note: 'Übernommen',
    } as const
    await expect(run(cmd)).rejects.toThrow('QUOTA')
    expect(await run(detail(p))).toMatchObject({ history: { total: 1 }, task: { status: 'open' } })
    fail = false
    await run(cmd)
    expect(await run(detail(p))).toMatchObject({
      history: { total: 2 },
      task: { status: 'doing', note: 'Übernommen' },
    })
    await expect(run(cmd)).rejects.toThrow('STALE')
    const opts = { op: 'taskOptions', v, expected: tip(p), group: 'Drive' } as const
    expect(await run(opts)).toMatchObject({ engineer: true, count: 1, nextId: 'A-002' })
    expect(await run({ ...opts, group: 'Allgemein' })).toMatchObject({ engineer: false, count: 1 })
  })
})
