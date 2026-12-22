import { describe, it, expect } from 'vitest'
import init from 'sql.js'
import { head, tip, type Project, type Command, type User } from '../src/core'
import { fromDB, fromJSON, toDB, toJSON } from '../src/database'
import { send, seed, write, source } from './fixture'

const v = 'Base',
  id = 'A-001'
const create = {
  kind: 'createTask',
  v,
  id,
  title: 'Drehzahl prüfen',
  group: 'Drive',
  owner: 'engineer',
} as const
const grant = (p: Project, groups: string[] = ['Drive'], keys: string[] = []) =>
  send(p, { kind: 'grant', groups, keys }, 'admin')
async function opened() {
  return send(await grant(await seed()), create)
}
function step(
  p: Project,
  action: Extract<Command, { kind: 'taskAction' }>['action'],
  user: User = 'engineer',
) {
  return send(p, { kind: 'taskAction', action, v, id, task: p.tasks[id]!.hash }, user)
}
function assign(p: Project, owner: 'pilot' | 'engineer', user: User = 'pilot') {
  return send(p, { kind: 'assignTask', v, id, task: p.tasks[id]!.hash, owner }, user)
}
describe('function assignments and task decisions', () => {
  it('only managers can assign a real group and assignments never expand grants', async () => {
    const initial = await seed()
    await expect(send(initial, create)).rejects.toThrow('TASK_OWNER')
    const p = await grant(initial, [], ['X'])
    await expect(send(p, create, 'engineer')).rejects.toThrow('FORBIDDEN')
    await expect(send(p, create, 'authority')).rejects.toThrow('FORBIDDEN')
    await expect(send(p, { ...create, group: 'Other' })).rejects.toThrow('TASK_GROUP')
    await expect(send(p, { ...create, title: ' ' })).rejects.toThrow('VALIDATION')
    await expect(send(p, create, 'admin', '   ')).rejects.toThrow('COMMENT')
    const q = await send(p, create, 'admin')
    expect(q.tasks[id]).toMatchObject({
      v,
      id,
      owner: 'engineer',
      status: 'open',
      origin: head(p, v).hash,
      hash: tip(q),
    })
    expect(q.grants).toEqual(p.grants)
    expect(q.revs).toEqual(p.revs)
    expect(p.tasks).toEqual({})
    expect(Object.isFrozen(q.tasks[id])).toBe(true)
    await expect(send(q, create)).rejects.toThrow('DUPLICATE')
    await expect(write(q, { Y: 42 }, 'engineer')).rejects.toThrow('FORBIDDEN')
  })
  it('checks individual rights for every group member again at handoff and review', async () => {
    const grouped = await send(await seed(), {
      kind: 'migrate',
      v,
      source: source().replace('DEF_CHARACTERISTIC X ', 'DEF_CHARACTERISTIC X Y '),
    })
    const partial = await grant(grouped, [], ['X'])
    await expect(send(partial, create)).rejects.toThrow('TASK_OWNER')
    const p = await send(await grant(partial, [], ['X', 'Y']), create)
    const submitted = await step(await step(p, 'start'), 'submit')
    const narrowed = await grant(submitted, [], ['X'])
    expect(head(narrowed, v).hash).toBe(submitted.tasks[id]?.submitted)
    await expect(step(narrowed, 'accept', 'authority')).rejects.toThrow('FORBIDDEN')
    const back = await step(narrowed, 'escalate', 'authority')
    const reassigned = await assign(back, 'pilot')
    expect(reassigned.tasks[id]?.status).toBe('open')
    expect(reassigned.tasks[id]?.submitted).toBeUndefined()
    expect(reassigned.grants).toEqual(narrowed.grants)
  })
  it('requires owner, legal order, correct variant and latest task hash', async () => {
    const p = await opened()
    await expect(step(p, 'start', 'pilot')).rejects.toThrow('FORBIDDEN')
    await expect(step(p, 'submit')).rejects.toThrow('FORBIDDEN')
    await expect(step(p, 'accept', 'authority')).rejects.toThrow('FORBIDDEN')
    const q = await step(p, 'start')
    await expect(
      send(q, { kind: 'taskAction', id, v, task: tip(p), action: 'submit' }, 'engineer'),
    ).rejects.toThrow('STALE')
    const copy = await send(q, { kind: 'branch', v, id: 'Fork' })
    await expect(
      send(copy, { kind: 'taskAction', id, v: 'Fork', task: tip(q), action: 'submit' }, 'engineer'),
    ).rejects.toThrow('UNKNOWN')
    const revoked = await grant(q, [])
    await expect(step(revoked, 'submit')).rejects.toThrow('FORBIDDEN')
    await expect(assign(revoked, 'pilot', 'engineer')).rejects.toThrow('FORBIDDEN')
    expect(q.tasks[id]?.status).toBe('doing')
  })
  it('requires an independent decision on the submitted revision, including after a return', async () => {
    let p = await step(await step(await opened(), 'start'), 'submit')
    const submitted = head(p, v).hash
    expect(p.tasks[id]).toMatchObject({ status: 'review', submitted })
    await expect(step(p, 'accept', 'engineer')).rejects.toThrow('FORBIDDEN')
    await expect(step(p, 'accept', 'pilot')).rejects.toThrow('FORBIDDEN')
    p = await write(p, { X: 5 })
    await expect(step(p, 'accept', 'authority')).rejects.toThrow('TASK_STALE')
    p = await step(p, 'return', 'authority')
    expect(p.tasks[id]?.submitted).toBeUndefined()
    const done = await step(await step(p, 'submit'), 'accept', 'authority')
    expect(done.tasks[id]).toMatchObject({ status: 'done', submitted: head(done, v).hash })
    await expect(step(done, 'cancel', 'admin')).rejects.toThrow('FORBIDDEN')
    await expect(assign(done, 'pilot')).rejects.toThrow('FORBIDDEN')
    expect(done.released).toEqual([])
    expect(done.approved).toEqual([])
  })
  it('resolves escalations by explicit reassignment and preserves an exit for deleted groups', async () => {
    const start = await step(await opened(), 'start')
    const escalated = await step(start, 'escalate')
    expect(escalated.tasks[id]?.status).toBe('escalated')
    await expect(step(escalated, 'submit')).rejects.toThrow('FORBIDDEN')
    const q = await assign(escalated, 'pilot', 'admin')
    expect(q.tasks[id]).toMatchObject({ status: 'open', owner: 'pilot' })
    const doing = await step(q, 'start', 'pilot')
    const migrated = await send(doing, {
      kind: 'migrate',
      v,
      source: source().replace('FUNCTION Drive', 'FUNCTION Other'),
    })
    await expect(step(migrated, 'submit', 'pilot')).rejects.toThrow('FORBIDDEN')
    const back = await step(migrated, 'escalate', 'pilot')
    await expect(assign(back, 'pilot')).rejects.toThrow('TASK_GROUP')
    const closed = await step(back, 'cancel', 'admin')
    expect(closed.tasks[id]?.status).toBe('cancelled')
    await expect(step(closed, 'start', 'pilot')).rejects.toThrow('FORBIDDEN')
  })
  it('replays the complete history without clearing protected reviews or fabricating approvals', async () => {
    let p = await step(await opened(), 'start')
    p = await send(p, {
      kind: 'metadata',
      v,
      key: 'X',
      label: 'critical',
      attributes: { RXSWIN: 'scope' },
    })
    const bound = head(p, v)
    const review = await step(p, 'submit')
    const done = await step(review, 'accept', 'authority')
    expect(head(done, v)).toEqual(bound)
    expect(bound.pending).toBe(true)
    await expect(send(done, { kind: 'release', v })).rejects.toThrow('REVIEW_REQUIRED')
    const released = await send(await send(done, { kind: 'approve', v }, 'authority'), {
      kind: 'release',
      v,
    })
    expect(released.released).toEqual([bound.hash])
    expect(await fromJSON(toJSON(released))).toEqual(released)
    const SQL = await init()
    expect(await fromDB(SQL, toDB(SQL, released))).toEqual(released)
    const edited = JSON.parse(toJSON(released))
    edited.events.find((e: { cmd: Command }) => e.cmd.kind === 'createTask').cmd.owner = 'pilot'
    await expect(fromJSON(JSON.stringify(edited))).rejects.toThrow('HASH')
  })
})
