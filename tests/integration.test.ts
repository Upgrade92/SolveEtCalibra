import { it, expect } from 'vitest'
import init from 'sql.js'
import { fromDB, toDB, toJSON, fromJSON } from '../src/database'
import { head, values, preview, apply, empty, replay, merge } from '../src/core'
import {
  parseA2L,
  serializeA2L,
  encode,
  decode,
  readImage,
  physical,
  serializeImage,
} from '../src/formats'
import { source, seed, send, write } from './fixture'
const v = 'Base'
it('I01 deterministic SQLite roundtrip and tamper rejection', async () => {
  const SQL = await init(),
    p = await seed()
  const a = toDB(SQL, p),
    b = toDB(SQL, p)
  expect(Buffer.compare(a, b)).toBe(0)
  expect(await fromDB(SQL, a)).toEqual(p)
  expect(await fromJSON(toJSON(p))).toEqual(p)
  await expect(fromJSON(toJSON(p).replace('Speed', 'wrong'))).rejects.toThrow()
  const db = new SQL.Database(a)
  expect(() => db.run('DELETE FROM journal')).toThrow('IMMUTABLE')
  db.run('UPDATE patch SET raw=4')
  await expect(fromDB(SQL, db.export())).rejects.toThrow()
  db.close()
})
it('I02 handles quoted comments, linear conversion, axis points and big endian', () => {
  const src = source()
    .replace('MSB_LAST', 'MSB_FIRST')
    .replace('Speed', '/* title */')
    .replace('L 0 NO_COMPU_METHOD', 'L 0 Scale')
    .replace(
      '/end MODULE',
      `
 /begin COMPU_METHOD Scale "x" LINEAR "%4.1" "rpm" COEFFS_LINEAR 2 3 /end COMPU_METHOD
 /begin RECORD_LAYOUT Axis AXIS_PTS_X 1 UWORD INDEX_INCR DIRECT /end RECORD_LAYOUT
 /begin AXIS_PTS RPM "n" 0x30 Speed Axis 0 NO_COMPU_METHOD 3 0 65535 /end AXIS_PTS
 /begin MOD_PAR "module" VERSION "A" /end MOD_PAR
 /end MODULE`,
    )
  const s = parseA2L(src)
  expect(serializeA2L(s)).toBe(src)
  expect(physical(s.params.X!, 3)).toBe(9)
  const raw = { X: 4, Y: 1, 'RPM[0]': 4660, 'RPM[1]': 42, 'RPM[2]': 10 }
  const text = encode(s, raw, 'hex')
  expect(text).toContain('1234002A000A')
  expect(readImage(s, decode(text, 'hex'))).toEqual(raw)
})
it('I02 supports extended segment and start records, rejects duplicates, termination and length errors', () => {
  const txt = ':020000021000EC\n:0100100001EE\n:0400000300000000F9\n:00000001FF'
  const a = decode(txt, 'hex')
  expect(a.bytes.get(65552)).toBe(1)
  expect(decode(serializeImage(a, 'hex'), 'hex')).toEqual(a)
  for (const bad of [
    ':00000001FF\n:00000001FF',
    ':0100100001EE',
    ':0100100001EE\n:0100100001EE\n:00000001FF',
    'S104001001EA\nS5030002FA\nS9030000FC',
    'S104001001EA',
  ])
    expect(() => decode(bad, bad.startsWith('S') ? 's19' : 'hex')).toThrow()
})
it('I02 fails closed on malformed or ambiguous definitions', () => {
  for (const bad of [
    source('__proto__'),
    source('constructor'),
    source('X', 'X'),
    source().replace('20 L', '16 L'),
    source().replace('/end MODULE', ''),
    source('X', 'Y', 16, 'NO_TYPE'),
    source().replace('VALUE', 'MAP'),
    source().replace('NO_COMPU_METHOD', 'Unknown'),
  ])
    expect(() => parseA2L(bad)).toThrow()
})
it('I03 versioned component checks permissions and source revision', async () => {
  let p = await seed()
  p = await send(p, { kind: 'capture', v, id: 'Power', keys: ['X'] })
  p = await write(p, { X: 8 })
  await expect(send(p, { kind: 'use', v, id: 'Power', version: 1 }, 'engineer')).rejects.toThrow(
    'FORBIDDEN',
  )
  p = await send(p, { kind: 'grant', keys: ['X'], groups: [] }, 'admin')
  p = await send(p, { kind: 'use', v, id: 'Power', version: 1 }, 'engineer')
  expect(head(p, v).patch).toEqual({ X: 1 })
})
it('I04 pilot resolves only current conflicts', async () => {
  let p = await send(await seed(), { kind: 'branch', v, id: 'A' })
  p = await write(await write(p, { X: 5 }), { X: 3, Y: 7 }, 'pilot', 'A')
  expect(preview(p, v, 'A').conflicts.X).toEqual([1, 5, 3])
  const op = { kind: 'merge', v, other: 'A', choices: { X: 'B' } } as const
  await expect(send(p, { ...op, choices: {} })).rejects.toThrow('CONFLICT')
  await expect(send(p, op, 'admin')).rejects.toThrow('FORBIDDEN')
  const q = await send(p, op)
  expect(values(q, head(q, v).hash)).toEqual({ X: 3, Y: 7 })
  expect(await replay(q.log)).toEqual(q)
})
it('I04 disjoint partitions equal serial output', () => {
  const left = merge({ X: 1 }, { X: 2 }, { X: 4 }),
    right = merge({ Y: 2 }, { Y: 2 }, { Y: 5 })
  expect(merge({ X: 1, Y: 2 }, { X: 2, Y: 2 }, { X: 4, Y: 5 })).toEqual({
    patch: { ...left.patch, ...right.patch },
    conflicts: { ...left.conflicts, ...right.conflicts },
  })
})
it('I07 vehicle pins separate released units', async () => {
  let p = await seed()
  await expect(send(p, { kind: 'vehicle', id: 'Car', variants: [v] })).rejects.toThrow('VEHICLE')
  p = await send(p, { kind: 'release', v })
  p = await send(p, { kind: 'create', xcu: 'TCM', v: 'Box', source: source() })
  p = await send(p, { kind: 'write', v: 'Box', patch: { X: 1, Y: 2 } })
  p = await send(p, { kind: 'release', v: 'Box' })
  p = await send(p, { kind: 'vehicle', id: 'Car', variants: [v, 'Box'] })
  expect(p.vehicles.Car).toEqual({ ECM: head(p, v).hash, TCM: head(p, 'Box').hash })
  expect(await fromDB(await init(), toDB(await init(), p))).toEqual(p)
})
it('boundary rejects unknown commands and dangerous keys', async () => {
  await expect(
    apply(
      empty(),
      JSON.parse('{"kind":"grant","keys":[],"groups":[],"x":1}'),
      'admin',
      'note',
      '2026-01-01T00:00:00.000Z',
    ),
  ).rejects.toThrow()
  await expect(
    send(await seed(), { kind: 'write', v, patch: JSON.parse('{"__proto__":9}') }),
  ).rejects.toThrow()
})
