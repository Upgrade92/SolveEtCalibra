import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { decode, encode, parseA2L, readImage, serializeImage, type Format } from '../src/formats'
import init from 'sql.js'
import { cdfDocument, readCDF } from '../src/cdf'
import {
  head,
  inspect,
  replay,
  schema,
  tip,
  prepareIncludes,
  values,
  empty,
  compatible,
} from '../src/core'
import { fromJSON, toJSON, fromDB, toDB } from '../src/database'
import { createSession } from '../src/session'
import type { Request, Replies } from '../src/protocol'
import { send, write, seed } from './fixture'
import { patchImage } from '../src/patch'

const file = (name: string) => readFileSync('examples/a2l-dynamic/' + name, 'utf8')
const source = file('curve.a2l')
const image = (name: string, fmt: Format = 'hex') => decode(file(name + '.' + fmt), fmt)

describe('A2L.04 · same description, different record lengths', () => {
  it.each([
    ['short', 2, [0x2002, 0x2004], [0x2008, 0x200a]],
    ['long', 3, [0x2002, 0x2004, 0x2006], [0x200a, 0x200c, 0x200e]],
  ] as const)('resolves %s from the actual count and keeps capacity separate', (name, n, x, y) => {
    const data = image(name),
      s = parseA2L(source, data)
    expect(s.records?.[0]?.plan).toMatchObject({ name: 'Torque', counts: [n], capacity: [4] })
    expect(x.map((_, i) => s.params['Torque.X[' + i + ']']?.addr)).toEqual(x)
    expect(y.map((_, i) => s.params['Torque[' + i + ']']?.addr)).toEqual(y)
    expect(Object.keys(s.params)).toHaveLength(2 * n)
    expect(readImage(s, data)['Torque[' + (n - 1) + ']']).toBe(100 * n)
    expect(decode(encode(s, readImage(s, data), 's19'), 's19').bytes).toEqual(data.bytes)
  })
})

const indirect = file('indirect.a2l')
function at(name: string, offset: number, value?: number) {
  const data = image(name)
  if (value === undefined) data.bytes.delete(0x2000 + offset)
  else data.bytes.set(0x2000 + offset, value)
  return data
}
describe('A2L.04 · layout guards', () => {
  it('requires an image and a complete unambiguous layout', () => {
    expect(() => parseA2L(source)).toThrow('LAYOUT_IMAGE')
    for (const [a, b] of [
      ['NO_AXIS_PTS_X 1 UBYTE', ''],
      ['NO_AXIS_PTS_X 1 UBYTE', 'NO_AXIS_PTS_X 1 SBYTE'],
      ['NO_AXIS_PTS_X 1 UBYTE', 'NO_AXIS_PTS_Y 1 UBYTE'],
      ['NO_AXIS_PTS_X 1 UBYTE', 'FIX_NO_AXIS_PTS_X 2 NO_AXIS_PTS_X 1 UBYTE'],
      ['RESERVED 3', 'RESERVED 2'],
      ['RESERVED 3', 'RESERVED 5'],
      ['ALIGNMENT_WORD 2', ''],
      ['ALIGNMENT_WORD 2', 'ALIGNMENT_WORD 4'],
      ['ALIGNMENT_WORD 2', 'ALIGNMENT_WORD 2 ALIGNMENT_WORD 1'],
      ['ROW_DIR DIRECT', 'ROW_DIR VENDOR'],
      ['RPM 4', 'RPM 256'],
      ['0x100', '0xB'],
      ['0x2000 0x100', '0x2001 0x100'],
      ['"Nm"', '"Nm" MATRIX_DIM 2'],
    ] as const)
      expect(() => parseA2L(source.replace(a, b), image('short')), a + ' → ' + b).toThrow()
    expect(() =>
      parseA2L(
        source
          .replace('NO_AXIS_PTS_X 1', 'NO_AXIS_PTS_X 2')
          .replace('AXIS_PTS_X 2 UWORD', 'AXIS_PTS_X 1 UWORD'),
        image('short'),
      ),
    ).toThrow('STD_LAYOUT')
    expect(() =>
      parseA2L(source.replace(/\/begin MOD_PAR[\s\S]*?\/end MOD_PAR/, ''), image('short')),
    ).toThrow('LAYOUT_SEGMENT')
    expect(() =>
      parseA2L(
        source.replace(
          '/end MOD_PAR',
          '/begin MEMORY_SEGMENT Other "" DATA RAM INTERN 0x2004 4 -1 -1 -1 -1 -1 /end MEMORY_SEGMENT /end MOD_PAR',
        ),
        image('short'),
      ),
    ).toThrow('LAYOUT_SEGMENT')
  })
  it.each([0, 5, 255])('blocks count %i at preview, values import and patch', (n) => {
    const data = image('short'),
      s = parseA2L(source, data),
      wrong = at('short', 0, n)
    expect(() => parseA2L(source, wrong)).toThrow('LAYOUT_COUNT')
    expect(() => readImage(s, wrong)).toThrow('LAYOUT_MISMATCH')
    expect(() =>
      patchImage(serializeImage(wrong, 'hex'), 'hex', s, readImage(s, data), ['Torque[1]'], true),
    ).toThrow('LAYOUT_MISMATCH')
  })
  it('supports a one-point boundary, capacity, counter endianness and explicit packed fields', () => {
    for (const [n, words] of [
      [1, [100, 50]],
      [4, [100, 200, 300, 400, 10, 20, 30, 40]],
    ] as const) {
      const data = {
        bytes: new Map(
          [0, n, ...words.flatMap((x) => [x >> 8, x & 255])].map((x, i) => [0x2000 + i, x]),
        ),
      }
      const s = parseA2L(
        source
          .replace('1 UBYTE', '1 UWORD')
          .replace('RESERVED 3 BYTE', '')
          .replace('VALUES 4', 'VALUES 3'),
        data,
      )
      expect(readImage(s, data)[n === 1 ? 'Torque' : 'Torque[3]']).toBe(n === 1 ? 50 : 40)
      expect(s.records![0]!.plan.counts).toEqual([n])
    }
    const data = {
      bytes: new Map([2, 0, 10, 0, 20, 123, 0, 30, 0, 40].map((x, i) => [0x2000 + i, x])),
    }
    const packed = parseA2L(source.replace('RESERVED 3', 'ALIGNMENT_WORD 1 RESERVED 3'), data)
    expect(packed.params['Torque.X[0]']!.addr).toBe(0x2001)
    expect(readImage(packed, data)['Torque[1]']).toBe(40)
  })
  it.each(['short', 'long', 'indirect'])(
    'rejects every single-byte hole in %s, including padding before any write',
    (name) => {
      const a2l = name === 'indirect' ? indirect : source
      const data = image(name),
        s = parseA2L(a2l, data),
        raw = readImage(s, data)
      for (const addr of data.bytes.keys()) {
        const broken = at(name, addr - 0x2000)
        expect(() => parseA2L(a2l, broken)).toThrow('LAYOUT_INCOMPLETE')
        expect(() => readImage(s, broken)).toThrow('LAYOUT_INCOMPLETE')
        expect(() =>
          patchImage(serializeImage(broken, 's19'), 's19', s, raw, ['Torque[0]'], true),
        ).toThrow('LAYOUT_INCOMPLETE')
      }
      const partial = { ...raw }
      delete partial['Torque[0]']
      expect(() => encode(s, partial, 'hex')).toThrow('LAYOUT_INCOMPLETE')
      expect(() => encode(s, { ...raw, 'Torque.X[0]': 2000 }, 's19')).toThrow('STD_AXIS')
      expect(() => readImage(s, at(name, 0xf0, 10))).toThrow('ADDRESS')
    },
  )
  it.each([0, 1, 6, 7])('blocks overlap with a foreign scalar at +%i', (offset) => {
    const mixed = source.replace(
      '/end MODULE',
      `/begin RECORD_LAYOUT B FNC_VALUES 1 UBYTE ROW_DIR DIRECT /end RECORD_LAYOUT
   /begin CHARACTERISTIC Other "" VALUE ${0x2000 + offset} B 0 NO_COMPU_METHOD 0 255 /end CHARACTERISTIC /end MODULE`,
    )
    expect(() => parseA2L(mixed, image('short'))).toThrow('ADDRESS')
  })
  it.each([
    [0, 'LAYOUT_POINTER'],
    [0x2041, 'LAYOUT_POINTER'],
    [0x2008, 'ADDRESS'],
    [0x2040, 'ADDRESS'],
    [0x20fc, 'LAYOUT_SEGMENT'],
    [0x2100, 'LAYOUT_SEGMENT'],
    [0x2070, 'LAYOUT_INCOMPLETE'],
  ])('rejects an invalid PLONG destination %i', (value, error) => {
    const data = image('indirect')
    data.bytes.set(0x2008, value & 255).set(0x2009, value >> 8)
    expect(() => parseA2L(indirect, data)).toThrow(error)
  })
  it('prevents relocation even if the second destination contains identical data', async () => {
    const data = image('indirect'),
      s = parseA2L(indirect, data),
      raw = readImage(s, data)
    const target = at('indirect', 8, 0x90)
    for (let i = 0; i < 6; i++) target.bytes.set(0x2090 + i, data.bytes.get(0x2080 + i)!)
    expect(() =>
      patchImage(serializeImage(target, 's19'), 's19', s, raw, ['Torque[1]'], true),
    ).toThrow('LAYOUT_MISMATCH')
    for (let i = 0; i < 6; i++) target.bytes.delete(0x2080 + i)
    const moved = parseA2L(indirect, target)
    expect(readImage(moved, target)).toEqual(raw)
    expect(compatible(s.params['Torque[1]'], moved.params['Torque[1]'])).toBe(false)
    const doc = await cdfDocument(s, 'ECU', raw, {})
    await expect(readCDF(doc, moved, 'ECU', {})).rejects.toThrow('CDF_SCOPE')
    expect((await readCDF(doc, s, 'ECU', {})).patch).toEqual(raw)
  })
})
describe.each(['hex', 's19'] as const)('A2L.04 · %s', (fmt) => {
  it.each([
    ['short', 0x200a, [2, 8]],
    ['long', 0x200c, [2, 8]],
    ['indirect', 0x2082, [8, 2]],
  ] as const)(
    'edits exactly two bytes of %s, using the target padding and no other data',
    (name, address, replacement) => {
      const data = image(name, fmt),
        s = parseA2L(name === 'indirect' ? indirect : source, data)
      const raw = readImage(s, data)
      expect(raw['Torque[1]']).toBe(200)
      expect(raw['Torque.X[1]']).toBe(2000)
      const edited = { ...raw, 'Torque[1]': 520 }
      const expected = new Map(data.bytes)
      expected.set(address, replacement[0]).set(address + 1, replacement[1])
      expect(decode(encode(s, edited, fmt), fmt).bytes).toEqual(expected)
      const target = at(name, 1, 0x56)
      target.bytes.set(0x1fff, 0xab).set(0x2105, 0xcd)
      const reserved = name === 'indirect' ? 0x2004 : address - 4
      target.bytes.set(reserved, 0x67)
      const copy = patchImage(serializeImage(target, fmt), fmt, s, edited, ['Torque[1]'], true)
      expect(copy.changed).toBe(2)
      expect(decode(copy.text, fmt).bytes).toEqual(
        new Map(target.bytes).set(address, replacement[0]).set(address + 1, replacement[1]),
      )
      expect(() => readImage(s, at(name, 1, 0x56))).toThrow('LAYOUT_MISMATCH')
      target.bytes.set(s.params['Torque.X[0]']!.addr, 0)
      expect(() =>
        patchImage(serializeImage(target, fmt), fmt, s, edited, ['Torque[1]'], true),
      ).toThrow('PATCH_AXIS')
    },
  )
})

const map = source
  .replace('CURVE', 'MAP')
  .replace('RPM 4', 'RPM 3')
  .replace(
    '/end CHARACTERISTIC',
    '/begin AXIS_DESCR STD_AXIS Air NO_COMPU_METHOD 3 0 100 /end AXIS_DESCR /end CHARACTERISTIC',
  )
  .replace('AXIS_PTS_X 2', 'NO_AXIS_PTS_Y 2 UBYTE AXIS_PTS_X 3')
  .replace('RESERVED 3 BYTE', 'AXIS_PTS_Y 4 UWORD INDEX_INCR DIRECT')
  .replace('FNC_VALUES 4', 'FNC_VALUES 5')
describe('A2L.04 · static storage and changing dimensions', () => {
  it.each(['ROW_DIR', 'COLUMN_DIR'])(
    'keeps unused rows, columns and axis tails in %s',
    async (order) => {
      const a = map
        .replace('ROW_DIR', order)
        .replace('NO_AXIS_PTS_X', 'STATIC_RECORD_LAYOUT NO_AXIS_PTS_X')
      const data = {
        bytes: new Map(
          [
            2, 2, 0, 10, 0, 20, 255, 1, 0, 30, 0, 40, 255, 2, 0, 1, 0, 2, 255, 3, 0, 3, 0, 4, 255,
            4, 255, 5, 255, 6, 255, 7,
          ].map((x, i) => [0x2000 + i, x]),
        ),
      }
      const s = parseA2L(a, data),
        raw = readImage(s, data)
      expect(s.params['Torque[2]']!.addr).toBe(0x2014)
      expect(raw).toMatchObject({ 'Torque[2]': 3, 'Torque[3]': 4, 'Torque.Y[1]': 40 })
      expect(Object.keys(raw)).toHaveLength(8)
      const xml = await cdfDocument(s, 'ECU', raw, {})
      expect((await readCDF(xml, s, 'ECU', {})).patch).toEqual(raw)
      const edited = { ...raw, 'Torque[2]': 9 }
      expect(decode(encode(s, edited, 'hex'), 'hex').bytes).toEqual(
        new Map(data.bytes).set(0x2015, 9),
      )
      const target = { bytes: new Map(data.bytes).set(0x2012, 0xda) }
      const patch = patchImage(serializeImage(target, 's19'), 's19', s, edited, ['Torque[2]'], true)
      expect(decode(patch.text, 's19').bytes).toEqual(new Map(target.bytes).set(0x2015, 9))
      target.bytes.delete(0x2012)
      expect(() => parseA2L(a, target)).toThrow('LAYOUT_INCOMPLETE')
      expect(() =>
        patchImage(serializeImage(target, 's19'), 's19', s, edited, ['Torque[2]'], true),
      ).toThrow('LAYOUT_INCOMPLETE')
    },
  )
  it('resolves both compact dimensions and rejects Y overflow', () => {
    const data = {
      bytes: new Map([2, 1, 0, 10, 0, 20, 0, 30, 0, 80, 0, 90].map((x, i) => [0x2000 + i, x])),
    }
    const s = parseA2L(map, data)
    expect(s.params['Torque[0]']!.grid?.dimensions).toEqual([2, 1])
    expect(s.params['Torque[1]']!.addr).toBe(0x200a)
    expect(readImage(s, data)['Torque.Y']).toBe(30)
    data.bytes.set(0x2001, 4)
    expect(() => parseA2L(map, data)).toThrow('LAYOUT_COUNT')
  })
})
const v = 'Base'
const pair = (n: string) =>
  ['curve.a2l', n].map((path) => ({ path, file: new File([file(path)], path) }))
const input = (name: string) => ({ format: 'hex' as const, text: file(name + '.hex') })
describe('A2L.04 · atomic import and replay', () => {
  it('migrates the same A2L to a different count without changing earlier revisions', async () => {
    let p = await send(empty(), {
      kind: 'create',
      source,
      v,
      xcu: 'ECU',
      layoutImage: input('long'),
    })
    p = await write(p, { 'Torque[1]': 520 })
    const first = head(p, v)
    p = await send(p, { kind: 'migrate', v, source, layoutImage: input('short') })
    expect(p.log.at(-1)?.changes?.REMOVED).toContain('Torque[2]')
    expect(p.log.at(-1)?.changes?.TYPE_CHANGED).toContain('Torque[0]')
    expect(inspect(p, v).raw).toEqual(readImage(parseA2L(source, image('short')), image('short')))
    expect(values(p, first.hash)['Torque[1]']).toBe(520)
    expect(schema(p, first).params['Torque[1]']!.addr).toBe(0x200c)
    const sql = await init()
    for (const copy of [
      await replay(p.log),
      await fromJSON(toJSON(p)),
      await fromDB(sql, toDB(sql, p)),
    ]) {
      expect(copy).toEqual(p)
      expect(
        decode(encode(schema(copy, head(copy, v)), inspect(copy, v).raw, 'hex'), 'hex').bytes,
      ).toEqual(image('short').bytes)
    }
    await expect(
      send(p, { kind: 'migrate', v, source, layoutImage: input('short') }),
    ).rejects.toThrow('NO_CHANGE')
  })
  it('rejects duplicate images, unrelated data, extra bytes and invalid axes', async () => {
    await expect(
      prepareIncludes('curve.a2l', [...pair('short.hex'), pair('long.s19')[1]!]),
    ).rejects.toThrow('LAYOUT_IMAGE')
    await expect(
      prepareIncludes('fixed.a2l', [
        {
          path: 'fixed.a2l',
          file: new File([readFileSync('examples/a2l-std/torque.a2l')], 'fixed.a2l'),
        },
        pair('long.s19')[1]!,
      ]),
    ).rejects.toThrow('LAYOUT_UNEXPECTED')
    const cmd = { kind: 'create' as const, v, xcu: 'ECU', source }
    for (const [bad, error] of [
      [at('short', 0xf0, 1), 'ADDRESS'],
      [at('short', 2, 9), 'STD_AXIS'],
    ] as const) {
      await expect(
        send(empty(), { ...cmd, layoutImage: { format: 'hex', text: serializeImage(bad, 'hex') } }),
      ).rejects.toThrow(error)
    }
    await expect(
      send(empty(), { ...cmd, layoutImage: input('short') }, 'engineer'),
    ).rejects.toThrow('FORBIDDEN')
  })
  it('stages an immutable image, rejects bypass and stale tickets, then saves once', async () => {
    let p = await seed(),
      saved = 0
    const exec = createSession(p, {
      storage: 'test',
      save: async (q) => {
        p = q
        saved++
      },
      encode: () => new Uint8Array(),
      load: async () => p,
    })
    const run = <R extends Request>(r: R) => exec(r) as Promise<Replies[R['op']]>
    const ctx = () => ({ v, expected: tip(p), user: 'pilot', note: 'Load' }) as const
    const req = { ...ctx(), op: 'importSet', root: 'curve.a2l' } as const
    await expect(
      run({
        ...ctx(),
        op: 'apply',
        cmd: { kind: 'migrate', v, source, layoutImage: input('short') },
      }),
    ).rejects.toThrow('CONFIRM')
    const stale = await run({ ...req, files: pair('short.hex') })
    const files = pair('long.s19'),
      preview = await run({ ...req, files })
    files[1] = pair('short.hex')[1]!
    const accept = { ...ctx(), op: 'confirm', action: 'add', id: 'Winter', xcu: 'ECU' } as const
    await expect(run({ ...accept, ticket: stale.ticket })).rejects.toThrow('STALE')
    expect(preview).toMatchObject({
      kind: 'schema',
      count: 6,
      layout: { plans: [{ counts: [3], capacity: [4], protectedBytes: 4 }] },
    })
    expect(saved).toBe(0)
    await run({ ...accept, ticket: preview.ticket })
    expect(saved).toBe(1)
    expect(inspect(p, 'Winter').raw['Torque[2]']).toBe(300)
    expect(await replay(p.log)).toEqual(p)
  })
})

describe('A2L.04 · independent boundaries and storage order', () => {
  it('requires an image for a fixed curve with explicit padding and no counter', () => {
    const a = source
      .replace('NO_AXIS_PTS_X 1 UBYTE', 'FIX_NO_AXIS_PTS_X 3')
      .replace('X 2 UWORD', 'X 1 UBYTE')
      .replace('RESERVED 3 BYTE', '')
      .replace('VALUES 4', 'VALUES 2')
      .replace('RPM 4', 'RPM 3')
    const data = {
      bytes: new Map([10, 20, 30, 0xf7, 0, 1, 0, 2, 0, 3].map((x, i) => [0x2000 + i, x])),
    }
    expect(() => parseA2L(a)).toThrow('LAYOUT_IMAGE')
    const s = parseA2L(a, data)
    expect(s.params['Torque[0]']!.addr).toBe(0x2004)
    expect(decode(encode(s, readImage(s, data), 'hex'), 'hex').bytes).toEqual(data.bytes)
  })
  it('rejects mirrored, incomplete, executable and ambiguous memory segments', () => {
    for (const [a, b] of [
      ['-1 -1', '0 -1'],
      ['-1 -1', '-1'],
      ['DATA RAM', 'CODE FLASH'],
      ['DATA RAM', 'DATA UNKNOWN'],
    ] as const) {
      expect(() => parseA2L(indirect.replace(a, b), image('indirect'))).toThrow('LAYOUT_SEGMENT')
    }
  })
  it('accepts a big-endian address before the record and a 32-bit counter', () => {
    const a = indirect
      .replace('0x2000 L', '0x2020 L')
      .replace('MSB_LAST', 'MSB_FIRST')
      .replace('1 UBYTE', '1 ULONG')
    const data = { bytes: new Map<number, number>() }
    for (const [addr, bytes] of [
      [0x2000, [0, 100, 0, 200]],
      [0x2020, [0, 0, 0, 2, 32, 0, 76, 45, 0, 0, 32, 64]],
      [0x2040, [0, 10, 0, 20]],
    ] as const)
      bytes.forEach((v, i) => data.bytes.set(addr + i, v))
    const s = parseA2L(a, data)
    expect(s.params['Torque.X[0]']!.addr).toBe(0x2000)
    expect(s.params['Torque[1]']!.addr).toBe(0x2042)
    expect(decode(encode(s, readImage(s, data), 's19'), 's19').bytes).toEqual(data.bytes)
    data.bytes.set(0x2020, 255)
    expect(() => parseA2L(a, data)).toThrow('LAYOUT_COUNT')
  })
  it('keeps X and Y strides distinct for all 24 legal shapes of a 4 × 3 static map', () => {
    for (const direction of ['ROW_DIR', 'COLUMN_DIR']) {
      const a = map
        .replace('ROW_DIR', direction)
        .replace('NO_AXIS_PTS_X', 'STATIC_RECORD_LAYOUT NO_AXIS_PTS_X')
        .replace('RPM 3', 'RPM 4')
      for (let nx = 1; nx <= 4; nx++)
        for (let ny = 1; ny <= 3; ny++) {
          const bytes = new Map(
            [nx, ny, 0, 10, 0, 20, 0, 30, 0, 40, 0, 1, 0, 2, 0, 3].map((x, i) => [0x2000 + i, x]),
          )
          for (let i = 0; i < 12; i++) bytes.set(0x2010 + 2 * i, 0).set(0x2011 + 2 * i, 100 + i)
          const s = parseA2L(a, { bytes }),
            raw = readImage(s, { bytes })
          for (let y = 0; y < ny; y++)
            for (let x = 0; x < nx; x++) {
              const row = direction === 'ROW_DIR',
                i = row ? y * nx + x : x * ny + y,
                slot = row ? y * 4 + x : x * 3 + y
              const key = nx * ny === 1 ? 'Torque' : 'Torque[' + i + ']'
              expect(s.params[key]!.addr).toBe(0x2010 + 2 * slot)
              expect(raw[key]).toBe(100 + slot)
            }
          expect(decode(encode(s, raw, 's19'), 's19').bytes).toEqual(bytes)
        }
    }
  })
  it('resolves an included layout and replays its source and image as one event', async () => {
    const block = source.match(/\/begin RECORD_LAYOUT[\s\S]*?\/end RECORD_LAYOUT/)![0]
    const files = pair('short.s19')
    files[0] = {
      path: 'curve.a2l',
      file: new File([source.replace(block, '/include "record.inc"')], 'curve.a2l'),
    }
    files.push({ path: 'record.inc', file: new File([block], 'record.inc') })
    const result = await prepareIncludes('curve.a2l', files)
    expect(result.kind).toBe('schema')
    if (result.kind !== 'schema') throw Error('missing schema')
    const p = await result.prepared.commit(
      empty(),
      { kind: 'create', xcu: 'ECU', v },
      'pilot',
      'Import',
      '2026-01-01T00:00:00.000Z',
    )
    expect(p.log).toHaveLength(1)
    expect(result.prepared.provenance?.files).toHaveLength(2)
    expect(Object.isFrozen(result.prepared.layout?.plans[0]?.counts)).toBe(true)
    expect(await replay(p.log)).toEqual(p)
  })
})
