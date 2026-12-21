import { it, expect, vi } from 'vitest'
import * as projection from '../src/projection'
import * as formats from '../src/formats'
import { createSession } from '../src/session'
import { seed, send, source, write } from './fixture'
import { encode, parseA2L } from '../src/formats'
import { empty, sha, head, tip, type Project } from '../src/core'
import { demo } from '../src/reports'
import { toJSON, fromJSON } from '../src/database'
import type { Request, Replies } from '../src/protocol'
function harness(p: Project, persist: (p: Project) => Promise<void> = async () => {}) {
  const run = createSession(p, {
    storage: 'test',
    save: persist,
    encode: () => new Uint8Array(),
    load: async (f) => fromJSON(await f.text()),
  })
  return <R extends Request>(r: R) => run(r) as Promise<Replies[R['op']]>
}
const auth = { user: 'pilot', note: 'Test' } as const
const v = 'Base'
it('limits pages, preserves stable order, resolves filtering and returns no hidden dictionary', async () => {
  const p = await demo(),
    run = harness(p),
    view = await run({ op: 'open' })
  const state = { v: 'Basis', expected: tip(p) }
  expect(view.first.rows).toHaveLength(8)
  expect(view.first.detail).toMatchObject({
    key: 'IdleSpeed',
    raw: 800,
    history: [780, 760],
    last: { note: 'Leerlauf stabilisiert' },
  })
  expect(view.total).toBe(14)
  expect(view.pending).toBe(true)
  expect(JSON.stringify(view)).not.toContain('ASAP2_VERSION')
  const last = await run({ op: 'catalogue', ...state, offset: 8 })
  expect(last.rows).toHaveLength(6)
  expect(last.detail?.key).toBe('FanStart')
  const protectedRows = await run({ op: 'catalogue', ...state, filter: '*' })
  expect(protectedRows.rows.map((r) => r.key)).toEqual(['EgrLimit'])
  expect(protectedRows.detail?.meta?.attributes.RXSWIN).toBe('OR-GT-001')
  const empty = await run({ op: 'catalogue', ...state, search: 'unknown' })
  expect(empty.rows).toEqual([])
  expect(empty.detail).toBeUndefined()
  const changed = await run({ op: 'select', v: 'Winter' })
  expect(changed.first.detail?.raw).toBe(900)
  await expect(run({ op: 'catalogue', ...state })).rejects.toThrow('STALE')
})
it('only returns requested audit details and a bounded history for the selected key', async () => {
  let p = await seed()
  for (let n = 3; n < 68; n++) p = await write(p, { X: n })
  const run = harness(p),
    state = { expected: tip(p), v }
  const history = await run({ op: 'history', ...state, key: 'X', offset: 0 })
  expect(history.items.length).toBeLessThanOrEqual(40)
  expect(history.total).toBe(66)
  expect(history.items[0]?.value).toBe(67)
  const events = await run({ op: 'audit', ...state, search: '', offset: 0 })
  expect(events.items).toHaveLength(40)
  expect(JSON.stringify(events)).not.toContain('patch')
  const evidence = await run({ op: 'evidence', ...state, hash: head(p, v).hash })
  expect(JSON.parse(evidence)).toMatchObject({ patch: { X: 67 } })
  await expect(run({ op: 'history', ...state, key: '__proto__', offset: 0 })).rejects.toThrow(
    'UNKNOWN',
  )
})
it('stages files once, rejects superseded or discarded imports, and validates rights on confirm', async () => {
  const p = await seed(),
    run = harness(p),
    state = { expected: tip(p), v }
  const preview = () =>
    run({ op: 'import', ...state, file: new File([':0100100003EC\n:00000001FF'], 'new.hex') })
  const first = await preview(),
    second = await preview()
  expect(JSON.stringify(first)).not.toContain('patch')
  const confirm = (ticket: number, user: 'pilot' | 'engineer' = 'pilot') =>
    run({ op: 'confirm', ...state, ...auth, user, ticket, action: 'write' })
  await expect(confirm(first.ticket)).rejects.toThrow('STALE')
  await expect(confirm(second.ticket, 'engineer')).rejects.toThrow('FORBIDDEN')
  await run({ op: 'discard', ticket: second.ticket })
  await expect(confirm(second.ticket)).rejects.toThrow('STALE')
  const third = await preview()
  await run({ op: 'discard', ticket: first.ticket })
  const updated = await confirm(third.ticket)
  expect(updated.first.detail?.raw).toBe(3)
  await expect(confirm(third.ticket)).rejects.toThrow('STALE')
  await expect(run({ op: 'catalogue', ...state })).rejects.toThrow('STALE')
})
it('switching a variant invalidates tickets even when the project hash is unchanged', async () => {
  const p = await demo(),
    run = harness(p),
    state = { v: 'Basis', expected: tip(p) }
  const { ticket } = await run({ op: 'import', ...state, file: new File([source()], 'new.a2l') })
  await run({ op: 'select', v: 'Winter' })
  await run({ op: 'select', v: 'Basis' })
  await expect(
    run({ op: 'confirm', ...state, ...auth, ticket, action: 'migrate' }),
  ).rejects.toThrow('STALE')
})
it('failed persistence leaves current projection and revision untouched', async () => {
  const p = await seed(),
    run = harness(p, async () => {
      throw Error('QUOTA')
    })
  await expect(
    run({ op: 'apply', ...auth, expected: tip(p), cmd: { kind: 'write', v, patch: { X: 4 } } }),
  ).rejects.toThrow('QUOTA')
  const data = await run({ op: 'open' })
  expect(data.first.detail?.raw).toEqual(1)
  expect(data.tip).toEqual(tip(p))
})
it('snapshot preview requires explicit confirmation and may only be used as a restore', async () => {
  const p = await seed(),
    snapshot = await demo(),
    run = harness(p),
    state = { v, expected: tip(p) }
  const { ticket } = await run({
    op: 'import',
    ...state,
    file: new File([toJSON(snapshot)], 'saved.json'),
  })
  await expect(
    run({ op: 'confirm', ticket, ...auth, ...state, action: 'migrate' }),
  ).rejects.toThrow('VALIDATION')
  await expect(
    run({ op: 'confirm', ticket, ...auth, ...state, action: 'restore', replace: false }),
  ).rejects.toThrow('CONFIRM')
  const copy = await run({
    op: 'confirm',
    ticket,
    ...auth,
    ...state,
    action: 'restore',
    replace: true,
  })
  expect(copy.name).toBe('Orion GT')
  expect(copy.tip).toBe(tip(snapshot))
})
it('a single merge reply contains only conflict choices and counts, while the actual commit is rechecked', async () => {
  let p = await send(await seed(), { kind: 'branch', v, id: 'B' })
  p = await write(await write(p, { X: 5 }), { X: 3, Y: 7 }, 'pilot', 'B')
  const run = harness(p),
    state = { v, expected: tip(p) }
  const result = await run({ op: 'merge', ...state, other: 'B', offset: 0 })
  expect(result).toMatchObject({ automatic: 1, total: 1, items: [['X', [1, 5, 3]]] })
  expect(result).not.toHaveProperty('patch')
  await expect(
    run({
      op: 'apply',
      ...auth,
      expected: tip(p),
      cmd: { kind: 'merge', v, other: 'B', choices: {} },
    }),
  ).rejects.toThrow('CONFLICT')
})

it('resolves tabular previews including zero without sending the lookup table', async () => {
  const knots = Array.from({ length: 4096 }, (_, i) => [i * 2, i].join(' ')).join(' ')
  const table = source()
    .replace('NO_COMPU_METHOD', 'Scale')
    .replace(
      '/end MODULE',
      '/begin COMPU_METHOD Scale "x" TAB_NOINTP "%6.1" "bar" COMPU_TAB_REF T /end COMPU_METHOD ' +
        '/begin COMPU_TAB T "table" TAB_NOINTP 4096 ' +
        knots +
        ' /end COMPU_TAB /end MODULE',
    )
  const p = await send(empty(), { kind: 'create', xcu: 'Unit', v, source: table })
  const run = harness(p),
    state = { expected: tip(p), v }
  const view = await run({ op: 'open' })
  expect(view.first.detail?.tabular).toBe(true)
  expect(JSON.stringify(view)).not.toContain('points')
  const convert = (raw: number) => run({ op: 'convert', ...state, key: 'X', raw })
  expect(await convert(0)).toEqual(0)
  expect(await convert(12)).toEqual(6)
  expect(await convert(13)).toBeNull()
})

const blockSource = (n: number) =>
  '/begin PROJECT P "" /begin MODULE Test "" ' +
  '/begin RECORD_LAYOUT L FNC_VALUES 1 UBYTE ROW_DIR DIRECT /end RECORD_LAYOUT ' +
  '/begin CHARACTERISTIC T "Probe" VAL_BLK 0 L 0 NO_COMPU_METHOD 0 255 MATRIX_DIM ' +
  n +
  ' /end CHARACTERISTIC /end MODULE /end PROJECT'
it('pages schema changes, checks new project confirmation and stages a large image without exposing values', async () => {
  const size = 2048,
    source = blockSource(size)
  const p = await seed(),
    run = harness(p),
    state = { expected: tip(p), v }
  const preview = await run({ op: 'import', ...state, file: new File([source], 'new.a2l') })
  expect(preview).toEqual({ kind: 'schema', ticket: 1, count: size })
  const changes = (offset: number) =>
    run({ op: 'changes', ...state, ticket: preview.ticket, offset })
  const batch = await changes(0)
  expect(batch.total).toBe(size + 2)
  expect(batch.items).toHaveLength(50)
  const boundary = await changes(size - 1)
  expect(boundary.items.map(([kind]) => kind)).toEqual(['ADDED', 'REMOVED', 'REMOVED'])
  expect((await changes(size + 2)).items).toEqual([])
  await expect(changes(-1)).rejects.toThrow('VALIDATION')
  expect((await changes(size)).items).toEqual([
    ['REMOVED', 'X'],
    ['REMOVED', 'Y'],
  ])
  const reset = {
    op: 'confirm',
    action: 'new',
    ...state,
    ...auth,
    ticket: preview.ticket,
    name: 'Fresh',
    id: 'New',
    xcu: 'Unit',
  } as const
  await expect(run({ ...reset, replace: true })).rejects.toThrow('FORBIDDEN')
  await expect(run({ ...reset, user: 'admin' })).rejects.toThrow('CONFIRM')
  const fresh = await run({ ...reset, user: 'admin', replace: true })
  const next = { v: fresh.v, expected: fresh.tip }
  expect(fresh).toMatchObject({ name: 'Fresh', total: size, findingCount: size })
  const values = Object.fromEntries(
    Array.from({ length: size }, (_, i) => ['T[' + i + ']', i % 256]),
  )
  const hex = encode(parseA2L(source), values, 'hex')
  const image = await run({ op: 'import', ...next, file: new File([hex], 'new.hex') })
  expect(image).toEqual({ kind: 'values', ticket: 2, count: size })
  const updated = await run({
    op: 'confirm',
    ...auth,
    ...next,
    action: 'write',
    ticket: image.ticket,
  })
  expect(updated.findingCount).toBe(0)
  const out = await run({ op: 'export', v: updated.v, expected: updated.tip, format: 'hex' })
  expect(new TextDecoder().decode(out.bytes)).toBe(hex)
  expect(await sha(out.bytes)).toBe(out.hash)
})
it('keeps merge pages ordered and invalidates the comparison on edits', async () => {
  let p = await send(empty(), { kind: 'create', xcu: 'E', v, source: blockSource(61) })
  const patch = (n: number) =>
    Object.fromEntries(Array.from({ length: 61 }, (_, i) => ['T[' + i + ']', n]))
  p = await send(await write(p, patch(1)), { kind: 'branch', v, id: 'B' })
  p = await write(await write(p, patch(2)), patch(3), 'pilot', 'B')
  const run = harness(p),
    state = { expected: tip(p), v, other: 'B' }
  const a = await run({ op: 'merge', ...state, offset: 0 }),
    b = await run({ op: 'merge', ...state, offset: 40 })
  expect(a.items).toHaveLength(40)
  expect(b.items).toHaveLength(21)
  expect([...a.items, ...b.items].map(([key]) => key)).toEqual(Object.keys(patch(0)).sort())
  const next = await run({
    op: 'apply',
    ...auth,
    expected: tip(p),
    cmd: { kind: 'write', v, patch: { 'T[0]': 3 } },
  })
  await expect(run({ op: 'merge', ...state, offset: 0 })).rejects.toThrow('STALE')
  expect(await run({ op: 'merge', ...state, expected: next.tip, offset: 0 })).toMatchObject({
    total: 60,
    automatic: 1,
  })
})
it('keeps the filtered printout complete with unexpanded events past page 1', async () => {
  let p = await seed()
  for (let n = 3; n < 46; n++) p = await write(p, { X: n })
  const run = harness(p),
    state = { expected: tip(p), v }
  const search = 'pilot'
  const audit = await run({ op: 'audit', search, ...state, offset: 0 })
  const printed = await run({ op: 'print', search, ...state })
  expect(audit.total).toBeGreaterThan(audit.items.length)
  expect(printed).toHaveLength(audit.total)
  expect(printed.every((e) => e.evidence.length > 0)).toBe(true)
  expect(printed.at(-1)?.evidence).toContain('"software": "Unit"')
  expect(JSON.stringify(printed)).not.toContain('ASAP2_VERSION')
  expect(await run({ op: 'print', search: 'unknown', ...state })).toEqual([])
})

it('reuses just the previous variant until the next successful commit, even for grant-only changes', async () => {
  const p = await demo()
  const build = vi.spyOn(projection, 'projectView')
  try {
    const run = harness(p)
    const first = await run({ op: 'open' })
    expect(first.first.detail?.engineer).toBe(true)
    const select = (v: string) => run({ op: 'select', v })
    await select('Winter')
    await expect(select('Unknown')).rejects.toThrow('UNKNOWN')
    const count = build.mock.calls.length
    expect(await select('Basis')).toEqual(first)
    await select('Basis')
    expect(build.mock.calls).toHaveLength(count)
    await select('Winter')
    const changed = await run({
      op: 'apply',
      expected: first.tip,
      user: 'admin',
      note: 'Clear',
      cmd: { kind: 'grant', keys: [], groups: [] },
    })
    const back = await select('Basis')
    expect(back.hash).toBe(first.hash)
    expect(back.tip).toBe(changed.tip)
    expect(back.first.detail?.engineer).toBe(false)
    const before = build.mock.calls.length
    await select('Getriebe')
    await select('Winter')
    expect(build.mock.calls.length - before).toBe(2)
  } finally {
    build.mockRestore()
  }
})
it('never revives a cached variant from an earlier project or a failed save', async () => {
  const p = await demo()
  let reject = true
  const run = harness(p, async () => {
    if (reject) throw Error('QUOTA')
  })
  await run({ op: 'select', v: 'Winter' })
  const expected = tip(p)
  await expect(
    run({
      op: 'apply',
      expected,
      ...auth,
      cmd: { kind: 'write', v: 'Winter', patch: { IdleSpeed: 920 } },
    }),
  ).rejects.toThrow('QUOTA')
  await run({ op: 'select', v: 'Basis' })
  expect((await run({ op: 'select', v: 'Winter' })).first.detail?.raw).toBe(900)
  reject = false
  const other = await write(p, { IdleSpeed: 835 }, 'pilot', 'Basis')
  const state = { expected, v: 'Winter' }
  const { ticket } = await run({
    op: 'import',
    ...state,
    file: new File([toJSON(other)], 'replacement.json'),
  })
  await run({ op: 'confirm', ...state, ...auth, ticket, action: 'restore', replace: true })
  await run({ op: 'select', v: 'Winter' })
  const restored = await run({ op: 'select', v: 'Basis' })
  expect(restored.first.detail?.raw).toBe(835)
  expect(restored.tip).toBe(tip(other))
})
it.each(['add', 'new', 'migrate'] as const)(
  'uses the exact parsed schema once for %s and reparses independent replay',
  async (action) => {
    const p = await seed()
    let stored: Project | undefined
    const run = harness(p, async (next) => {
      stored = next
    })
    const state = { v, expected: tip(p) }
    const parse = vi.spyOn(formats, 'parseA2L')
    try {
      const text = source('X', 'Next')
      const { ticket } = await run({ op: 'import', ...state, file: new File([text], 'next.a2l') })
      expect(parse).toHaveBeenCalledTimes(1)
      const confirm = {
        op: 'confirm',
        action,
        ...state,
        ticket,
        id: 'Target',
        xcu: 'Unit',
        name: 'Test',
        replace: true,
        note: 'Neue Software',
      } as const
      await expect(run({ ...confirm, user: 'engineer' })).rejects.toThrow('FORBIDDEN')
      expect(stored).toBeUndefined()
      if (action === 'migrate') {
        const changes = await run({ op: 'changes', ...state, ticket, offset: 0 })
        expect(changes.items).toEqual([
          ['ADDED', 'Next'],
          ['REMOVED', 'Y'],
        ])
      }
      const done = await run({ ...confirm, user: 'admin' })
      expect(parse).toHaveBeenCalledTimes(1)
      expect(done.v).toBe(action === 'migrate' ? v : 'Target')
      expect(done.first.detail?.raw).toBe(action === 'migrate' ? 1 : undefined)
      const event = stored!.log.at(-1)!
      expect(event.cmd).toMatchObject({
        kind: action === 'migrate' ? 'migrate' : 'create',
        source: text,
      })
      if (action === 'migrate')
        expect(event.changes).toEqual({ ADDED: ['Next'], REMOVED: ['Y'], TYPE_CHANGED: [] })
      const restored = await fromJSON(toJSON(stored!))
      expect(parse.mock.calls.length).toBeGreaterThan(1)
      expect(restored).toEqual(stored)
    } finally {
      parse.mockRestore()
    }
  },
)
it('a validated schema stays tied to its source and target after a rejected save', async () => {
  const p = await seed()
  let fail = true
  const run = harness(p, async () => {
    if (fail) throw Error('QUOTA')
  })
  const state = { v, expected: tip(p) }
  const first = await run({ op: 'import', ...state, file: new File([source('Old')], 'old.a2l') })
  const next = await run({ op: 'import', ...state, file: new File([source('New')], 'new.a2l') })
  const confirm = { op: 'confirm', ...state, ...auth, action: 'migrate' } as const
  await expect(run({ ...confirm, ticket: first.ticket })).rejects.toThrow('STALE')
  await expect(run({ ...confirm, ticket: next.ticket })).rejects.toThrow('QUOTA')
  expect((await run({ op: 'open' })).tip).toBe(state.expected)
  fail = false
  const done = await run({ ...confirm, ticket: next.ticket })
  expect(done.first.detail?.key).toBe('New')
  await expect(run({ op: 'changes', ...state, ticket: next.ticket, offset: 0 })).rejects.toThrow(
    'STALE',
  )
})
