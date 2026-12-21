import { it, expect } from 'vitest'
import * as fc from 'fast-check'
import { values, head, replay, merge, issues, diff, canonical } from '../src/core'
import { parseA2L, decode, encode, readImage } from '../src/formats'

const opts = { numRuns: 60, seed: 1562026 }
const byte = fc.integer({ min: 0, max: 255 })
import { source, seed, create, send, write } from './fixture'
const v = 'Base'
const flagged = async () =>
  send(await seed(), {
    kind: 'metadata',
    v,
    key: 'X',
    attributes: { RXSWIN: 'RX-42' },
    label: 'critical',
  })
it('U01 binds parent, note and content without mutating prior data', async () => {
  const p = await seed(),
    snapshot = JSON.stringify(p),
    q = await write(p, { X: 5 })
  expect(JSON.stringify(p)).toBe(snapshot)
  expect(q.log.at(-1)?.prev).toBe(p.log.at(-1)?.hash)
  expect(q.log.at(-1)?.hash).toMatch(/^[a-f0-9]{64}$/)
  expect(head(q, v).parent).toBe(head(p, v).hash)
  await expect(send(p, { kind: 'release', v }, 'pilot', ' ')).rejects.toThrow('COMMENT')
  const bad = structuredClone(q.log)
  bad[0]!.note = 'rewrite'
  await expect(replay(bad)).rejects.toThrow('HASH')
  expect(canonical({ z: 1, a: { d: 4, b: 2 } })).toBe('{"a":{"b":2,"d":4},"z":1}')
})
it('P01 hash and state reproduce for arbitrary raw values', async () =>
  fc.assert(
    fc.asyncProperty(byte, async (x) => {
      const p = await write(await create(), { X: x })
      const copy = await replay(p.log)
      expect(copy).toEqual(p)
      expect(values(copy, head(copy, v).hash).X).toBe(x)
    }),
    opts,
  ))
it('U02 rejects missing schema, foreign bytes, partial words and bad checksums', () => {
  const img = decode(':0100100001EE\n:00000001FF', 'hex')
  expect(() => readImage(undefined, img)).toThrow('SCHEMA')
  expect(() => readImage(parseA2L(source('X', 'Y', 32)), img)).toThrow('ADDRESS')
  expect(() => readImage(parseA2L(source('X', 'Y', 16, 'UWORD')), img)).toThrow('ADDRESS')
  expect(() => decode(':0100100001EF\n:00000001FF', 'hex')).toThrow('CHECKSUM')
  expect(() => decode('S104001001EB\nS9030000FC', 's19')).toThrow('CHECKSUM')
  expect(readImage(parseA2L(source()), decode('S104001001EA\nS9030000FC', 's19'))).toEqual({ X: 1 })
})
it('P02 HEX and S-record roundtrip across address boundaries', () =>
  fc.assert(
    fc.property(byte, byte, fc.constantFrom(16, 65535, 0x1000000, 0xfffffffa), (x, y, addr) => {
      const schema = parseA2L(source('X', 'Y', addr))
      for (const fmt of ['hex', 's19'] as const) {
        const text = encode(schema, { X: x, Y: y }, fmt)
        expect(readImage(schema, decode(text, fmt))).toEqual({ X: x, Y: y })
      }
    }),
    opts,
  ))
it('U03 checks a whole patch against explicit parameter and group grants', async () => {
  const p = await send(await seed(), { kind: 'grant', keys: [], groups: ['Drive'] }, 'admin')
  await expect(write(p, { X: 4, Y: 7 }, 'engineer')).rejects.toThrow('FORBIDDEN')
  expect(values(p, head(p, v).hash)).toEqual({ X: 1, Y: 2 })
  expect(head(await write(p, { X: 4 }, 'engineer'), v).patch).toEqual({ X: 4 })
  await expect(write(p, { Y: 8 }, 'authority')).rejects.toThrow('FORBIDDEN')
})
it('P03 default deny for engineer', async () =>
  fc.assert(
    fc.asyncProperty(byte, async (y) => {
      await expect(write(await create(), { Y: y }, 'engineer')).rejects.toThrow('FORBIDDEN')
    }),
    opts,
  ))
it('U04 automatic, convergent and divergent keys', () => {
  expect(merge({ A: 1, B: 2, C: 3 }, { A: 1, B: 5, C: 4 }, { A: 3, B: 5, C: 6 })).toEqual({
    patch: { A: 3, B: 5 },
    conflicts: { C: [3, 4, 6] },
  })
})
it('P04 swapping branches preserves unambiguous output', () =>
  fc.assert(
    fc.property(byte, byte, byte, (b, a, c) => {
      const m = merge({ X: b }, { X: a }, { X: c }),
        r = merge({ X: b }, { X: c }, { X: a })
      expect(m.patch).toEqual(r.patch)
      expect(Boolean(m.conflicts.X)).toBe(new Set([a, b, c]).size === 3)
    }),
    opts,
  ))
it('U05 classifies removed, changed and added keys without reuse', async () => {
  const p = await seed(),
    src = source('X', 'Z', 16, 'UWORD')
  expect(diff(parseA2L(source()), parseA2L(src))).toEqual({
    ADDED: ['Z'],
    REMOVED: ['Y'],
    TYPE_CHANGED: ['X'],
  })
  const q = await send(p, { kind: 'migrate', v, source: src })
  const r = await send(q, { kind: 'migrate', v, source: source() })
  expect(values(r, head(r, v).hash)).toEqual({})
  await expect(send(r, { kind: 'release', v })).rejects.toThrow('INCOMPLETE')
})
it('P05 relocation retains compatible values', async () =>
  fc.assert(
    fc.asyncProperty(byte, async (x) => {
      const p = await write(await create(), { X: x })
      const q = await send(p, { kind: 'migrate', v, source: source('X', 'Y', 48) })
      expect(values(q, head(q, v).hash)).toEqual({ X: x })
    }),
    opts,
  ))
it('U06 closed limits, quantiles, constant sample and release block', async () => {
  expect(issues(5, 0, 5, [])).toEqual([])
  expect(issues(20, 0, 25, [1, 2, 2, 3])).toEqual(['Z', 'IQR'])
  expect(issues(2, 0, 3, [1, 1, 1, 1])).toEqual(['IQR'])
  const p = await write(await seed(), { X: 255 })
  await expect(send(p, { kind: 'release', v })).rejects.toThrow('OUTLIER')
})
it('P06 upper violations always marked', () =>
  fc.assert(
    fc.property(fc.integer({ min: 251, max: 9999 }), (x) => {
      expect(issues(x, 0, 250, [])).toContain('LIMIT')
    }),
    opts,
  ))
it('U07 outstanding changes survive successors and review is hash-bound', async () => {
  const p = await flagged()
  expect(p.log.at(-1)?.warning).toBe(true)
  await expect(send(p, { kind: 'release', v })).rejects.toThrow('REVIEW_REQUIRED')
  await expect(send(p, { kind: 'approve', v })).rejects.toThrow('FORBIDDEN')
  const q = await send(p, { kind: 'approve', v }, 'authority')
  await expect(send(await write(q, { Y: 4 }), { kind: 'release', v })).rejects.toThrow(
    'REVIEW_REQUIRED',
  )
  const r = await send(q, { kind: 'release', v })
  expect(r.released).toContain(head(r, v).hash)
  expect(r.log.filter((e) => e.warning)).toHaveLength(1)
})
it('P07 protected parameter writes always log a warning', async () =>
  fc.assert(
    fc.asyncProperty(
      byte.filter((x) => x !== 1),
      async (x) => {
        const p = await write(await flagged(), { X: x })
        expect(p.log.at(-1)?.warning).toBe(true)
        await expect(send(p, { kind: 'release', v })).rejects.toThrow('REVIEW_REQUIRED')
      },
    ),
    opts,
  ))
it('U08 branches retain a fixed base and only different values', async () => {
  const p = await send(await seed(), { kind: 'branch', v, id: 'Snow' })
  const q = await write(await write(p, { Y: 9 }), { X: 7, Y: 2 }, 'pilot', 'Snow')
  expect(head(q, 'Snow').patch).toEqual({ X: 7 })
  expect(values(q, head(q, 'Snow').hash)).toEqual({ X: 7, Y: 2 })
  expect(await replay(q.log)).toEqual(q)
})
it('P08 last override wins along any chain', async () =>
  fc.assert(
    fc.asyncProperty(fc.uniqueArray(byte, { minLength: 1, maxLength: 12 }), async (xs) => {
      let p = await create()
      for (const x of xs) p = await write(p, { X: x })
      expect(values(p, head(p, v).hash)).toEqual({ X: xs.at(-1) })
    }),
    opts,
  ))
