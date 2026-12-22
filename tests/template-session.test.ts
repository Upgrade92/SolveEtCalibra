import { describe, expect, it } from 'vitest'
import { head, tip, type Project } from '../src/core'
import type { Request, Replies } from '../src/protocol'
import { createSession } from '../src/session'
import { toJSON } from '../src/database'
import { seed, send, write, source } from './fixture'
const v = 'Base',
  id = 'Drive'
const request = (p: Project) =>
  ({
    op: 'templatePreview',
    id,
    version: 1,
    v,
    expected: tip(p),
    user: 'pilot',
    offset: 0,
  }) as const
async function setup() {
  let p = await seed()
  p = await send(p, { kind: 'template', v, id, scope: 'schema', keys: ['X', 'Y'] })
  p = await send(p, { kind: 'branch', v, id: 'Fork' })
  return write(p, { X: 0 })
}
function session(p: Project, save: (next: Project) => Promise<void> = async () => {}) {
  const exec = createSession(p, {
    storage: 'test',
    save,
    encode: () => new Uint8Array(),
    load: async () => p,
  })
  return <R extends Request>(r: R) => exec(r) as Promise<Replies[R['op']]>
}
describe('template preview in the worker', () => {
  it('exposes pinned metadata and the physical change before a single atomic confirmation', async () => {
    let p = await setup()
    const q = request(p),
      before = toJSON(p),
      run = session(p, async (next) => {
        p = next
      })
    const list = await run({ op: 'templates', v, expected: q.expected, offset: 0, search: 'drIVe' })
    expect(list.items[0]).toMatchObject({
      id,
      version: 1,
      v,
      xcu: 'ECM',
      count: 2,
      scope: 'schema',
      user: 'pilot',
      note: 'Test',
      rev: head(p, 'Fork').hash,
    })
    expect(JSON.stringify(list)).not.toMatch(/"keys"|"patch"|ASAP2_VERSION/)
    const page = await run(q)
    expect(page).toMatchObject({
      eligible: true,
      review: false,
      total: 2,
      counts: { all: 2, changed: 1, same: 1, blocked: 0, regulated: 0 },
    })
    expect(page.items[0]).toMatchObject({
      key: 'X',
      before: { value: 0, raw: 0 },
      raw: 1,
      value: 1,
      changed: true,
    })
    const same = await run({ ...q, filter: 'same' })
    expect(same.items.map((x) => x.key)).toEqual(['Y'])
    expect(same.ticket).toBe(page.ticket)
    expect(toJSON(p)).toEqual(before)
    const confirm = {
      op: 'confirmTemplate',
      v,
      user: q.user,
      note: 'Übernehmen',
      expected: q.expected,
      template: page.source.hash,
      ticket: page.ticket,
    } as const
    await expect(run({ ...confirm, note: ' ' })).rejects.toThrow('COMMENT')
    await expect(run({ ...confirm, user: 'authority' })).rejects.toThrow('STALE')
    await expect(run({ ...confirm, template: '0'.repeat(64) })).rejects.toThrow('STALE')
    const result = await run(confirm)
    expect(head(p, v).patch).toEqual({ X: 1 })
    expect(p.log.at(-1)?.cmd).toEqual({
      kind: 'applyTemplate',
      id,
      version: 1,
      v,
      template: page.source.hash,
    })
    await expect(run(confirm)).rejects.toThrow('STALE')
    expect((await run({ ...q, expected: result.tip })).eligible).toBe(false)
    expect((await run({ op: 'audit', search: id, offset: 0, v, expected: result.tip })).total).toBe(
      2,
    )
  })
  it('prevents bypass, cross-role or superseded confirmation and preserves preview on storage failure', async () => {
    const p = await setup(),
      q = request(p)
    let fail = true
    const run = session(p, async () => {
      if (fail) throw Error('DISK')
    })
    const r = await run(q)
    const confirm = {
      op: 'confirmTemplate',
      ticket: r.ticket,
      template: r.source.hash,
      user: q.user,
      v,
      note: 'OK',
      expected: q.expected,
    } as const
    await expect(
      run({
        op: 'apply',
        cmd: { kind: 'applyTemplate', id, version: 1, v, template: r.source.hash },
        note: 'OK',
        user: q.user,
        expected: q.expected,
      }),
    ).rejects.toThrow('CONFIRM')
    await expect(run(confirm)).rejects.toThrow('DISK')
    expect((await run({ op: 'open' })).tip).toBe(q.expected)
    fail = false
    const denied = await run({ ...q, user: 'engineer' })
    expect(denied).toMatchObject({ eligible: false, counts: { blocked: 2 } })
    await expect(run(confirm)).rejects.toThrow('STALE')
    await expect(run({ ...confirm, user: 'engineer', ticket: denied.ticket })).rejects.toThrow(
      'FORBIDDEN',
    )
    const after = await run(q)
    await run({ op: 'select', v: 'Fork' })
    await run({ op: 'select', v })
    await expect(run({ ...confirm, ticket: after.ticket })).rejects.toThrow('STALE')
    await expect(run({ ...q, offset: -1 })).rejects.toThrow('VALIDATION')
  })
  it('shows review and incompatible, missing and out-of-scope targets', async () => {
    let p = await setup()
    p = await send(p, {
      kind: 'metadata',
      key: 'X',
      attributes: { RXSWIN: 'scope' },
      label: 'critical',
      v,
    })
    p = await send(p, { kind: 'create', xcu: 'TCM', v: 'Other', source: source() })
    p = await send(p, {
      kind: 'create',
      xcu: 'ECM',
      v: 'Moved',
      source: source('X', 'Z', 30, 'UWORD'),
    })
    const run = session(p),
      q = request(p)
    expect(await run(q)).toMatchObject({ eligible: true, review: true, counts: { regulated: 1 } })
    await run({ op: 'select', v: 'Other' })
    expect(await run({ ...q, v: 'Other' })).toMatchObject({ eligible: false, scopeError: 'XCU' })
    await run({ op: 'select', v: 'Moved' })
    const r = await run({ ...q, v: 'Moved' })
    expect(r.scopeError).toBe('TEMPLATE_SCOPE')
    expect(r.items.map((i) => i.error)).toEqual(['TYPE', 'UNKNOWN'])
  })
  it('blocks on nonvisible rows and never returns the full source or selection', async () => {
    const line = source()
      .split('\n')
      .find((x) => x.includes(' X "Speed"'))!
    const keys = Array.from({ length: 45 }, (_, i) => 'Probe' + i.toString().padStart(3, '0'))
    const text = source().replace(
      line,
      keys
        .map((k, i) => line.replace(' X ', ' ' + k + ' ').replace('VALUE 16', 'VALUE ' + (30 + i)))
        .join('\n'),
    )
    let p = await send(await seed(), { kind: 'migrate', v, source: text })
    p = await write(p, Object.fromEntries(keys.map((k, i) => [k, i])))
    p = await send(p, { kind: 'template', v, id, scope: 'xcu', keys })
    p = await send(p, { kind: 'grant', keys: keys.slice(0, -1), groups: [] }, 'admin')
    p = await write(p, { Probe000: 1 })
    const q = { ...request(p), user: 'engineer' } as const,
      run = session(p)
    const first = await run(q),
      blocked = await run({ ...q, filter: 'blocked' })
    expect(first).toMatchObject({
      eligible: false,
      counts: { blocked: 1, all: 45, changed: 1, same: 43 },
    })
    expect(first.items).toHaveLength(12)
    expect(JSON.stringify(first)).not.toMatch(/ASAP2_VERSION|Probe044|"patch"|"keys"/)
    expect(blocked.items.map((x) => x.key)).toEqual(['Probe044'])
    expect((await run({ ...q, offset: 36 })).items).toHaveLength(9)
  })
})

it('reuses a pinned selection for a new version while taking current values and permissions', async () => {
  let p = await setup()
  const run = session(p, async (next) => {
    p = next
  })
  const req = {
    op: 'reviseTemplate',
    v,
    expected: tip(p),
    id,
    version: 1,
    template: p.templates.Drive![0]!.hash,
    scope: 'xcu',
    user: 'pilot',
    note: 'Zweite Fassung',
  } as const
  await expect(run({ ...req, user: 'engineer' })).rejects.toThrow('FORBIDDEN')
  await expect(run({ ...req, template: '0'.repeat(64) })).rejects.toThrow('STALE')
  await run(req)
  expect(p.templates.Drive![1]).toMatchObject({
    keys: ['X', 'Y'],
    scope: 'xcu',
    rev: head(p, v).hash,
    version: 2,
  })
  const current = await run({ ...request(p), version: 2 })
  expect(current.items[0]?.value).toBe(0)
  expect((await run(request(p))).items[0]?.value).toBe(1)
})
