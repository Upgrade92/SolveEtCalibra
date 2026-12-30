import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import {
  parseA2L,
  decode,
  readImage,
  encode,
  physical,
  packValue,
  serializeA2L,
  readParameterImage,
  serializeImage,
} from '../src/formats'
import { patchImage } from '../src/patch'
import { cdfDocument, readCDF } from '../src/cdf'
import { empty, head, inspect, replay, diff, values, tip, schema } from '../src/core'
import { send, write } from './fixture'
import { fromJSON, toJSON, toDB, fromDB } from '../src/database'
import init from 'sql.js'
import { createSession } from '../src/session'
import type { Request, Replies } from '../src/protocol'
import { buildComparison } from '../src/differences'
const example = (name: string) => readFileSync('examples/a2l-mask/' + name, 'utf8')
const source = example('flags.a2l')
const raw = { FanDuty: 3, HeatLevel: 6 }
const next = { FanDuty: 5, HeatLevel: 2 }
const address = 0x1234
function image(...bytes: number[]) {
  return { bytes: new Map(bytes.map((v, i) => [address + i, v])) }
}
const bytesOf = (text: string, fmt: 'hex' | 's19') => [...decode(text, fmt).bytes.values()]
const v = 'Base'

describe('A2L.03 · independent fields in one shared word', () => {
  it.each(['MSB_FIRST', 'MSB_LAST'])(
    'uses %s before the mask and shifts before conversion',
    (order) => {
      const text = source.replace('MSB_FIRST', order)
      const s = parseA2L(text)
      const ordered = (h: number, l: number) => (order === 'MSB_FIRST' ? [h, l] : [l, h])
      const input = image(...ordered(0xa6, 0x5b))
      expect(serializeA2L(s)).toBe(text)
      expect(s.params.FanDuty).toMatchObject({ addr: address, bitMask: '0x0038' })
      expect(s.params.HeatLevel).toMatchObject({ addr: address, bitMask: '0x0700' })
      expect(readImage(s, input)).toEqual(raw)
      const { patch, reserved } = readParameterImage(s, input)
      expect(patch).toEqual(raw)
      expect(reserved).toEqual({ FanDuty: '0xA043' })
      expect(physical(s.params.FanDuty!, patch.FanDuty!)).toBe(30)
      expect(() => encode(s, next, 'hex')).toThrow('MASK_SOURCE')
      expect(bytesOf(encode(s, next, 'hex', reserved), 'hex')).toEqual(ordered(0xa2, 0x6b))
      expect(bytesOf(encode(s, { HeatLevel: 2, FanDuty: 5 }, 's19', reserved), 's19')).toEqual(
        ordered(0xa2, 0x6b),
      )
      const original = serializeImage(input, 'hex')
      expect(bytesOf(patchImage(original, 'hex', s, next, ['FanDuty'], true).text, 'hex')).toEqual(
        ordered(0xa6, 0x6b),
      )
      expect(
        bytesOf(patchImage(original, 'hex', s, next, ['HeatLevel'], true).text, 'hex'),
      ).toEqual(ordered(0xa2, 0x5b))
    },
  )
  it.each(['hex', 's19'] as const)(
    'preserves %s target bits, even when the import had different neighbours',
    (fmt) => {
      const s = parseA2L(source)
      const incoming = readParameterImage(s, decode(example('flags.' + fmt), fmt))
      expect(incoming.patch).toEqual(raw)
      expect(bytesOf(encode(s, raw, fmt, incoming.reserved), fmt)).toEqual([0xa6, 0x5b])
      const original = example('original.' + fmt)
      const patch = (keys: string[]) => patchImage(original, fmt, s, next, keys, true)
      expect(patchImage(original, fmt, s, raw, Object.keys(raw), true).text).toBe(original)
      expect(bytesOf(patch(['FanDuty']).text, fmt)).toEqual([0xab, 0xc6, 0x6a, 0xcd])
      expect(bytesOf(patch(['HeatLevel']).text, fmt)).toEqual([0xab, 0xc2, 0x5a, 0xcd])
      const combined = patch(['HeatLevel', 'FanDuty'])
      expect(combined).toEqual(patch(['FanDuty', 'HeatLevel']))
      expect(combined).toMatchObject({ changed: 2, records: 1 })
      expect(bytesOf(combined.text, fmt)).toEqual([0xab, 0xc2, 0x6a, 0xcd])
      expect(() => patchImage(original, fmt, s, next, ['FanDuty'], false)).toThrow('PATCH_SCOPE')
      expect(() => patchImage(original, fmt, s, { FanDuty: 8 }, ['FanDuty'], true)).toThrow('TYPE')
      expect(() =>
        patchImage(serializeImage(image(0x55), fmt), fmt, s, next, ['HeatLevel'], true),
      ).toThrow('ADDRESS')
    },
  )
  it('combines two fields in one byte without an original only when all bits are accounted for', () => {
    const s = parseA2L(
      source.replace('UWORD', 'UBYTE').replace('0x0038', '15').replace('0x0700', '0xf0'),
    )
    const x = encode(s, raw, 'hex')
    expect(bytesOf(x, 'hex')).toEqual([0x63])
    expect(readParameterImage(s, decode(x, 'hex'))).toEqual({ patch: raw })
    expect(() => encode(s, { HeatLevel: 2 }, 'hex')).toThrow('INCOMPLETE')
    expect(
      bytesOf(patchImage(x, 'hex', s, next, ['HeatLevel', 'FanDuty'], true).text, 'hex'),
    ).toEqual([0x25])
  })
  it('round trips the physical fields through CDFX without inventing reserved bits', async () => {
    const s = parseA2L(source)
    const xml = await cdfDocument(s, 'ECU', raw, {})
    expect(xml).toContain('<V>30</V>')
    const { patch } = await readCDF(xml, s, 'ECU', {})
    expect(patch).toEqual(raw)
    expect(() => encode(s, patch, 's19')).toThrow('MASK_SOURCE')
    await expect(readCDF(xml, parseA2L(source.replace('0x0038', '7')), 'ECU', {})).rejects.toThrow(
      'CDF_SCOPE',
    )
  })
})

const base = () => send(empty(), { kind: 'create', v, xcu: 'ECU', source })
const fields = () => readParameterImage(parseA2L(source), image(0xa6, 0x5b))
const imported = async () => send(await base(), { kind: 'write', v, ...fields() })

describe('A2L.03 · limits, overlap and partial images', () => {
  it.each([
    ['zero', '0x0038', '0'],
    ['empty', '0x0038', ''],
    ['outside word', '0x0038', '0x10000'],
    ['negative', '0x0038', '-1'],
    ['fraction', '0x0038', '1.5'],
    ['exponent', '0x0038', '1e1'],
    ['bad digit', '0x0038', '0x1G'],
    ['duplicate', '0x0038', '0x38 BIT_MASK 0x38'],
    ['overlapping', '0x0038', '0x0138'],
    ['full word collision', 'BIT_MASK 0x0038', ''],
    ['unmasked alias last', 'BIT_MASK 0x0700', ''],
    ['different order', '0x0700', '0x0700 BYTE_ORDER MSB_LAST'],
    ['misaligned overlap', '0x1234', '0x1233'],
    ['overlap from right', '0x1234', '0x1235'],
    ['signed', 'UWORD', 'SWORD'],
    ['float', 'UWORD', 'FLOAT32_IEEE'],
    ['indirect', 'ROW_DIR DIRECT', 'ROW_DIR PWORD'],
    ['array', '0x0038', '0x0038 MATRIX_DIM 2'],
    ['array before mask', 'BIT_MASK 0x0038', 'NUMBER 1 BIT_MASK 0x0038'],
    [
      'other operation',
      'BIT_MASK 0x0038',
      'BIT_MASK 0x0038 /begin BIT_OPERATION RIGHT_SHIFT 2 /end BIT_OPERATION',
    ],
    ['incomplete byte order', 'BYTE_ORDER MSB_FIRST', 'BYTE_ORDER'],
    ['non-absolute deposit', 'MSB_FIRST', 'MSB_FIRST DEPOSIT DIFFERENCE'],
    ['conflicting defaults', 'MSB_FIRST', 'MSB_FIRST BYTE_ORDER MSB_LAST'],
    ['different size', 'Flags 0 Percent', 'Wide 0 Percent'],
  ])('stops %s', (_, from, to) => {
    const text = source
      .replace(from, to)
      .replace(
        '/begin CHARACTERISTIC',
        '/begin RECORD_LAYOUT Wide FNC_VALUES 1 ULONG ROW_DIR DIRECT /end RECORD_LAYOUT\n/begin CHARACTERISTIC',
      )
    expect(() => parseA2L(text)).toThrow()
  })
  it('rejects a third field that conflicts with the first even when disjoint from the second', () => {
    const third = (mask: string) =>
      source.replace(
        '/end MODULE',
        '/begin CHARACTERISTIC Aux "" VALUE 0x1234 Flags 0 NO_COMPU_METHOD 0 1 BIT_MASK ' +
          mask +
          ' /end CHARACTERISTIC /end MODULE',
      )
    expect(() => parseA2L(third('8'))).toThrow('MASK_OVERLAP')
    expect(readImage(parseA2L(third('1')), image(0xa6, 0x5b))).toEqual({ ...raw, Aux: 1 })
  })
  it('checks one enclosing segment for the entire word', () => {
    const def = (length: number) =>
      source.replace(
        '/begin MOD_COMMON',
        '/begin MOD_PAR "" /begin MEMORY_SEGMENT Cal "" DATA FLASH INTERN 0x1234 ' +
          length +
          ' -1 -1 -1 -1 -1 /end MEMORY_SEGMENT /end MOD_PAR /begin MOD_COMMON',
      )
    expect(() => parseA2L(def(1))).toThrow('ADDRESS')
    expect(readImage(parseA2L(def(2)), image(0xa6, 0x5b))).toEqual(raw)
  })
  it('counts shared bytes once and rejects gaps and extra bytes', () => {
    const s = parseA2L(source)
    for (const input of [
      image(0xa6),
      image(0xa6, 0x5b, 0),
      image(0xa6, 0x5b, 0, 0),
      { bytes: new Map([[address + 1, 0x5b]]) },
    ])
      expect(() => readImage(s, input)).toThrow('ADDRESS')
    const unrelated = parseA2L(
      source.replace(
        '/end MODULE',
        '/begin CHARACTERISTIC Other "" VALUE 0x20 Flags 0 NO_COMPU_METHOD 0 10 /end CHARACTERISTIC /end MODULE',
      ),
    )
    expect(
      readImage(unrelated, {
        bytes: new Map([
          [32, 0],
          [33, 7],
        ]),
      }),
    ).toEqual({ Other: 7 })
  })
  it.each([-1, 1.5, 8, 2 ** 32, NaN, Infinity])('refuses raw %s before writing', (x) => {
    const s = parseA2L(source)
    expect(() => packValue(s.params.FanDuty!, x)).toThrow('TYPE')
    expect(() => encode(s, { ...raw, FanDuty: x }, 'hex', fields().reserved)).toThrow('TYPE')
  })
  it('retains sparse bit positions and disallows values in the holes', () => {
    const s = parseA2L(source.replace('0x0038', '0x000A'))
    expect(readImage(s, image(0, 0xba)).FanDuty).toBe(5)
    expect(() => packValue(s.params.FanDuty!, 2)).toThrow('TYPE')
    expect([...packValue(s.params.FanDuty!, 4)]).toEqual([0, 8])
  })
  it.each(['ULONG', 'A_UINT64'])('never truncates the upper bit of %s', (type) => {
    const length = type === 'ULONG' ? 4 : 8
    const high = '0x8' + '0'.repeat(length * 2 - 1)
    const s = parseA2L(source.replace('UWORD', type).replace('0x0038', high))
    const data = [0xff, ...Array<number>(length - 3).fill(0xdd), 0xa6, 0x5b]
    const { patch, reserved } = readParameterImage(s, image(...data))
    expect(patch).toEqual({ ...raw, FanDuty: 1 })
    expect(bytesOf(encode(s, { ...patch, FanDuty: 0 }, 'hex', reserved), 'hex')).toEqual([
      0x7f,
      ...data.slice(1),
    ])
  })
  it('does not silently round an unsafe 64-bit field', () => {
    const s = parseA2L(source.replace('UWORD', 'A_UINT64').replace('0x0038', '0xFFFFFFFFFFFFF800'))
    expect(readImage(s, image(0xff, 255, 255, 255, 255, 255, 255, 255)).FanDuty).toBe(
      Number.MAX_SAFE_INTEGER,
    )
    const wider = parseA2L(
      source
        .replace('UWORD', 'A_UINT64')
        .replace('0x0038', '0xFFFFFFFFFFFFFC00')
        .replace('0x0700', '0x0300'),
    )
    expect(() => readImage(wider, image(0xff, 255, 255, 255, 255, 255, 255, 255))).toThrow('TYPE')
  })
  it('preserves every possible neighbour bit pattern for two sparse byte fields', () => {
    const s = parseA2L(
      source.replace('UWORD', 'UBYTE').replace('0x0038', '0x0A').replace('0x0700', '0x50'),
    )
    for (let b = 0; b <= 255; b++) {
      const { patch, reserved } = readParameterImage(s, image(b))
      expect(patch).toEqual({ FanDuty: (b & 10) >> 1, HeatLevel: (b & 80) >> 4 })
      expect(bytesOf(encode(s, patch, 'hex', reserved), 'hex')).toEqual([b])
      const text = serializeImage(image(b), 's19')
      for (const keys of [['FanDuty'], ['HeatLevel'], ['FanDuty', 'HeatLevel']]) {
        const copy = patchImage(text, 's19', s, { FanDuty: 1, HeatLevel: 4 }, keys, true)
        const expected =
          (keys.includes('FanDuty') ? 2 : b & 10) |
          (keys.includes('HeatLevel') ? 64 : b & 80) |
          (b & 0xa5)
        expect(bytesOf(copy.text, 's19')).toEqual([expected])
      }
    }
  })
})

describe('A2L.03 · origin and history', () => {
  it('keeps the input bits on the right branch and replays journal, JSON and SQLite', async () => {
    let p = await imported()
    const first = head(p, v)
    p = await send(p, { kind: 'branch', v, id: 'Cold' })
    p = await write(p, { FanDuty: 5 }, 'pilot', 'Cold')
    p = await write(p, { HeatLevel: 2 })
    expect(values(p, first.hash)).toEqual(raw)
    const sql = await init()
    for (const copy of [
      p,
      await replay(p.log),
      await fromJSON(toJSON(p)),
      await fromDB(sql, toDB(sql, p)),
    ]) {
      expect(copy).toEqual(p)
      for (const [name, bytes] of [
        [v, [0xa2, 0x5b]],
        ['Cold', [0xa6, 0x6b]],
      ] as const) {
        const r = head(copy, name)
        expect(
          bytesOf(encode(schema(copy, r), inspect(copy, name).raw, 'hex', r.reserved), 'hex'),
        ).toEqual(bytes)
      }
    }
  })
  it('never applies one variant’s neighbour bits to another on merge', async () => {
    let p = await send(await base(), { kind: 'branch', v, id: 'Cold' })
    p = await send(p, { kind: 'write', v, ...fields() })
    p = await send(p, {
      kind: 'write',
      v: 'Cold',
      ...readParameterImage(parseA2L(source), image(0xc6, 0x5a)),
    })
    p = await write(p, { HeatLevel: 2 }, 'pilot', 'Cold')
    p = await send(p, { kind: 'merge', v, other: 'Cold', choices: { HeatLevel: 'B' } })
    expect(head(p, v).reserved).toEqual({ FanDuty: '0xA043' })
    expect(inspect(p, v).raw).toEqual({ ...raw, HeatLevel: 2 })
  })
  it('rejects changed neighbour bits, incomplete input, wrong width or claimed bits', async () => {
    const p = await imported()
    for (const reserved of [
      { FanDuty: '0xA05B' },
      { FanDuty: '0x43' },
      { HeatLevel: '0xA043' },
      {},
    ] as Record<string, string>[])
      await expect(send(p, { kind: 'write', v, patch: next, reserved })).rejects.toThrow(
        'MASK_SOURCE',
      )
    await expect(
      send(p, { kind: 'write', v, patch: { FanDuty: 2 }, reserved: fields().reserved }),
    ).rejects.toThrow('INCOMPLETE')
    await expect(
      send(p, { kind: 'write', v, patch: next, reserved: { FanDuty: '0xC042' } }),
    ).rejects.toThrow('MASK_MISMATCH')
    await expect(send(p, { kind: 'write', v, ...fields() })).rejects.toThrow('NO_CHANGE')
    await expect(write(p, { HeatLevel: 8 })).rejects.toThrow('TYPE')
    await expect(write(p, { FanDuty: 1 }, 'engineer')).rejects.toThrow('FORBIDDEN')
  })
  it('can confirm the original after a manual edit even when no field changed', async () => {
    const manual = await write(await base(), raw)
    expect(head(manual, v).reserved).toBeUndefined()
    const p = await send(manual, { kind: 'write', v, ...fields() })
    expect(head(p, v).patch).toEqual({})
    expect(head(p, v).reserved).toEqual({ FanDuty: '0xA043' })
    expect(await replay(p.log)).toEqual(p)
  })
  it('invalidates changed fields and clears original bits on A2L migration', async () => {
    const previous = await imported(),
      old = head(previous, v)
    const changed = source.replace('0x0038', '7')
    const p = await send(previous, { kind: 'migrate', v, source: changed })
    expect(inspect(p, v).raw).toEqual({ HeatLevel: 6 })
    expect(head(p, v).reserved).toBeUndefined()
    expect(diff(parseA2L(source), parseA2L(changed)).TYPE_CHANGED).toEqual(['FanDuty'])
    expect(
      diff(parseA2L(source), parseA2L(source.replace('MSB_FIRST', 'MSB_LAST'))).TYPE_CHANGED,
    ).toEqual(['FanDuty', 'HeatLevel'])
    expect(diff(parseA2L(source), parseA2L(source.replace('0x0038', '56'))).TYPE_CHANGED).toEqual(
      [],
    )
    const a = { variant: v, hash: old.hash },
      b = { variant: v }
    const result = buildComparison(p, a, b).page({ a, b, offset: 0 })
    expect(result.items[0]).toMatchObject({
      key: 'FanDuty',
      schema: 'TYPE_CHANGED',
      fields: [{ name: 'BIT_MASK', a: '0x0038', b: '0x0007' }],
    })
  })
  it('only accepts preserved bits from the staged image, not a direct editing request', async () => {
    let p = await base()
    const exec = createSession(p, {
      storage: 'test',
      save: async (q) => {
        p = q
      },
      encode: () => new Uint8Array(),
      load: async () => p,
    })
    const run = <R extends Request>(r: R) => exec(r) as Promise<Replies[R['op']]>
    const context = () => ({ v, expected: tip(p), user: 'pilot', note: 'Mask' }) as const
    await expect(
      run({ ...context(), op: 'apply', cmd: { kind: 'write', v, ...fields() } }),
    ).rejects.toThrow('CONFIRM')
    const preview = await run({
      ...context(),
      op: 'import',
      file: new File([example('flags.hex')], 'flags.hex'),
    })
    expect(preview).toMatchObject({ kind: 'values', reserved: 1, count: 2 })
    expect(head(p, v).reserved).toBeUndefined()
    await run({ ...context(), op: 'confirm', action: 'write', ticket: preview.ticket })
    await run({ ...context(), op: 'apply', cmd: { kind: 'write', v, patch: { FanDuty: 5 } } })
    const output = await run({ ...context(), op: 'export', format: 's19' })
    expect(bytesOf(new TextDecoder().decode(output.bytes), 's19')).toEqual([0xa6, 0x6b])
  })
})

it('keeps two partial origins separate, including all-zero neighbours and ordinary scalars', async () => {
  const mixed = source.replace(
    '/end MODULE',
    `
 /begin CHARACTERISTIC Mode "" VALUE 0x1236 Flags 0 NO_COMPU_METHOD 0 15 BIT_MASK 0xF BYTE_ORDER MSB_LAST /end CHARACTERISTIC
 /begin CHARACTERISTIC Target "" VALUE 0x1238 Flags 0 NO_COMPU_METHOD 0 500 /end CHARACTERISTIC
 /end MODULE`,
  )
  const s = parseA2L(mixed)
  const initial = readParameterImage(s, image(0x06, 0x18))
  expect(initial.reserved).toEqual({ FanDuty: '0x0000' })
  let p = await send(empty(), { kind: 'create', source: mixed, xcu: 'ECU', v })
  p = await send(p, { kind: 'write', v, ...initial })
  const other = readParameterImage(s, {
    bytes: new Map([
      [address + 2, 0xb7],
      [address + 3, 0xa0],
      [address + 4, 0x01],
      [address + 5, 0x2c],
    ]),
  })
  expect(other).toEqual({ patch: { Mode: 7, Target: 300 }, reserved: { Mode: '0xA0B0' } })
  p = await send(p, { kind: 'write', v, ...other })
  const update = readParameterImage(s, image(0x02, 0x18))
  p = await send(p, { kind: 'write', v, ...update })
  expect(head(p, v).patch).toEqual({ HeatLevel: 2 })
  expect(bytesOf(encode(s, inspect(p, v).raw, 'hex', head(p, v).reserved), 'hex')).toEqual([
    2, 0x18, 0xb7, 0xa0, 1, 44,
  ])
  expect(await replay(p.log)).toEqual(p)
})
it('keeps permissions and approval per field even when the address is shared', async () => {
  const src = source.replace('0x0700', '0x0700 RXSWIN')
  const created = await send(empty(), { kind: 'create', v, xcu: 'ECU', source: src })
  let p = await send(created, { kind: 'write', v, ...fields() })
  expect(head(p, v).pending).toBe(true)
  p = await send(p, { kind: 'approve', v }, 'authority')
  p = await send(p, { kind: 'release', v })
  p = await send(p, { kind: 'branch', v, id: 'Fan' })
  p = await send(p, { kind: 'grant', keys: ['FanDuty'], groups: [] }, 'admin')
  await expect(write(p, { FanDuty: 5, HeatLevel: 2 }, 'engineer', 'Fan')).rejects.toThrow(
    'FORBIDDEN',
  )
  p = await write(p, { FanDuty: 5 }, 'engineer', 'Fan')
  expect(head(p, 'Fan').pending).toBe(false)
  expect(inspect(p, 'Fan').raw).toEqual({ FanDuty: 5, HeatLevel: 6 })
  p = await write(p, { HeatLevel: 2 }, 'pilot', 'Fan')
  await expect(send(p, { kind: 'release', v: 'Fan' })).rejects.toThrow('REVIEW_REQUIRED')
})
