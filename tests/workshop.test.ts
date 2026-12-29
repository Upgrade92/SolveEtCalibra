import { it, expect } from 'vitest'
import init from 'sql.js'
import { grid, measurement } from './exchange-fixture'
import { empty, head, tip, inspect, replay, schema } from '../src/core'
import { fromDB, fromJSON, toDB, toJSON } from '../src/database'
import { summarize } from '../src/overview'
import { checkProject } from '../src/checkProject'
import { projectView } from '../src/projection'
import { seed, send, write } from './fixture'
import { createSession } from '../src/session'
import type { View } from '../src/protocol'
import { demo, audit } from '../src/reports'

const v = 'Base'
const review = () =>
  seed().then((p) =>
    send(p, { kind: 'metadata', v, key: 'X', label: 'critical', attributes: { RXSWIN: '123' } }),
  )
const reject = { kind: 'reject', v } as const
const reason = 'Prüfbericht stimmt nicht mit der Revision überein.'
it('requires an open review, an authority and a non-blank reason, including in the worker', async () => {
  const p = await review()
  await expect(send(await seed(), reject, 'authority')).rejects.toThrow('REVIEW_REQUIRED')
  for (const role of ['engineer', 'pilot', 'admin'] as const)
    await expect(send(p, reject, role)).rejects.toThrow('FORBIDDEN')
  await expect(send(p, reject, 'authority', '  ')).rejects.toThrow('COMMENT')
  const ok = await send(p, { kind: 'approve', v }, 'authority')
  await expect(send(ok, reject, 'authority')).rejects.toThrow('REVIEW_REQUIRED')
  await expect(send(await send(ok, { kind: 'release', v }), reject, 'authority')).rejects.toThrow(
    'REVIEW_REQUIRED',
  )
  const run = createSession(p, {
    storage: 'memory',
    load: async () => p,
    save: async () => {},
    encode: () => new Uint8Array(),
  })
  const request = {
    op: 'apply',
    v,
    expected: tip(p),
    cmd: reject,
    user: 'authority',
    note: reason,
  } as const
  expect(((await run(request)) as View).rejection).toMatchObject({ note: reason })
  await expect(run({ ...request, cmd: { kind: 'approve', v } })).rejects.toThrow('STALE')
})
it('blocks all branches sharing a rejected revision until a correction is reviewed', async () => {
  const p = await send(await review(), { kind: 'branch', v, id: 'Twin' })
  const h = head(p, v).hash
  const blocked = await send(p, reject, 'authority', reason)
  expect(head(blocked, v).hash).toBe(h)
  expect(summarize(blocked).every((x) => x.status === 'blocked' && x.rejected && !x.review)).toBe(
    true,
  )
  const check = await checkProject(toJSON(blocked), v, false)
  expect(check).toMatchObject({ ok: false, variants: [{ rejected: true, passed: false }] })
  expect(JSON.stringify(check)).not.toContain(reason)
  for (const name of [v, 'Twin']) {
    for (const kind of ['approve', 'reject', 'release'] as const)
      await expect(
        send(blocked, { kind, v: name }, kind === 'release' ? 'pilot' : 'authority'),
      ).rejects.toThrow('REVIEW_REJECTED')
  }
  const fixed = await write(blocked, { X: 12 })
  expect(projectView(fixed, v, 'memory').view().rejection).toBeUndefined()
  await expect(send(fixed, { kind: 'release', v })).rejects.toThrow('REVIEW_REQUIRED')
  const ok = await send(await send(fixed, { kind: 'approve', v }, 'authority'), {
    kind: 'release',
    v,
  })
  expect(ok.released).toEqual([head(ok, v).hash])
  expect(projectView(ok, 'Twin', 'memory').view().rejection?.note).toBe(reason)
  expect(await replay(ok.log)).toEqual(ok)
})
it('preserves the signed-off history and reason through both export formats and detects changes', async () => {
  const p = await review()
  const sql = await init()
  const before = toDB(sql, p)
  const legacy = new sql.Database(before)
  expect(legacy.exec('pragma user_version')[0]!.values).toEqual([[1]])
  legacy.close()
  expect(await fromDB(sql, before)).toEqual(p)
  const q = await send(p, reject, 'authority', reason)
  expect(q.log.at(-1)).toMatchObject({
    parent: head(p, v).hash,
    note: reason,
    user: 'authority',
    cmd: reject,
  })
  const bytes = toDB(sql, q)
  for (const copy of [await fromDB(sql, bytes), await fromJSON(toJSON(q))]) {
    expect(copy).toEqual(q)
    expect(projectView(copy, v, 'memory').audit('Review rejected', 0).total).toBe(1)
    expect(audit(copy, 'csv')).toContain('Review abgelehnt')
  }
  const db = new sql.Database(bytes)
  expect(db.exec('pragma user_version')[0]!.values).toEqual([[2]])
  expect(db.exec('select kind,rev from decision')[0]?.values).toEqual([['reject', head(p, v).hash]])
  db.run("UPDATE decision SET kind='approve'")
  await expect(fromDB(sql, db.export())).rejects.toThrow('HASH')
  db.close()
  await expect(fromJSON(toJSON(q).replace(reason, 'Andere Begründung'))).rejects.toThrow('HASH')
})
it('ships an editable Orion project with curve, map, task history and no missing values', async () => {
  const p = await demo()
  const engine = head(p, 'Basis')
  const params = schema(p, engine).params
  expect(Object.keys(params)).toHaveLength(32)
  expect(params['FanDuty[5]']?.grid?.kind).toBe('CURVE')
  expect(params['TorqueMap[11]']?.grid?.dimensions).toEqual([4, 3])
  expect(inspect(p, 'Basis').findings).toEqual({})
  expect(
    Object.values(p.tasks)
      .map((t) => t.status)
      .sort(),
  ).toEqual(['doing', 'done', 'open', 'review'])
  expect(p.tasks['GT-103']?.submitted).toBe(engine.hash)
  expect(await replay(p.log)).toEqual(p)
})

it('places column-major cells using their physical axes, including after a search', async () => {
  const project = await send(empty(), {
    kind: 'create',
    xcu: 'Unit',
    v: 'Base',
    source: grid.replace('ROW_DIR', 'COLUMN_DIR').replace('INDEX_INCR', 'INDEX_DECR'),
  })
  const { catalogue } = projectView(await write(project, measurement), 'Base', 'memory')
  const { preview } = catalogue({ search: 'Torque[', sorted: true })
  expect(preview?.axes.map((axis) => axis.map((a) => a.value))).toEqual([
    [2000, 1500, 1000],
    [10, 30],
  ])
  expect(preview?.cells.map((row) => row.map((c) => c.value))).toEqual([
    [10, 30, 300],
    [20, 40, 60],
  ])
  expect(preview?.cells[0]?.[2]).toMatchObject({ key: 'Torque[4]', position: 4 })
  expect(catalogue({ search: 'Torque[4]' }).preview).toBeUndefined()
  expect(catalogue({}).preview).toBeUndefined()
})
it('keeps new and original Orion integration examples bound to their own revision hashes', async () => {
  const pairs = [
    [await demo(false), (await import('../examples/e3/orion-pass.json')).default],
    [await demo(), (await import('../examples/e3/workshop-pass.json')).default],
  ] as const
  for (const [p, receipt] of pairs)
    expect(receipt.units.map((u) => u.revision)).toEqual([
      p.variants.Basis!.head,
      p.variants.Getriebe!.head,
    ])
  expect(pairs[0][1].units[0]!.revision).not.toEqual(pairs[1][1].units[0]!.revision)
})
