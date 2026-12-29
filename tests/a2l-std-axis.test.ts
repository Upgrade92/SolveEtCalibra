import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import {
  coordinates,
  decode,
  encode,
  invalidAxisPoints,
  parseA2L,
  readImage,
  serializeA2L,
  serializeImage,
  type Raw,
} from '../src/formats'
import { cdfDocument, readCDF } from '../src/cdf'
import { patchImage } from '../src/patch'
import { openA2LSet } from '../src/a2l-includes'
import { empty, head, inspect, replay, schema } from '../src/core'
import { send, write } from './fixture'
import { projectView } from '../src/projection'

const example = (name: string) => readFileSync('examples/a2l-std/' + name, 'utf8')
const source = example('torque.a2l')
const raw: Raw = {
  'Torque.X[0]': 100,
  'Torque.X[1]': 150,
  'Torque.X[2]': 200,
  'Torque.Y[0]': -20,
  'Torque.Y[1]': 30,
  'Torque[0]': 10,
  'Torque[1]': 20,
  'Torque[2]': 30,
  'Torque[3]': 40,
  'Torque[4]': 300,
  'Torque[5]': 60,
}
const addresses = [
  0xfff8, 0xfffa, 0xfffc, 0xfffe, 0xffff, 0x10000, 0x10002, 0x10004, 0x10006, 0x10008, 0x1000a,
]
const bytes = [0, 100, 0, 150, 0, 200, 236, 30, 0, 10, 0, 20, 0, 30, 0, 40, 1, 44, 0, 60]
function change(a: string, b: string) {
  expect(source).toContain(a)
  return source.replace(a, b)
}
const curve = `/begin PROJECT P ""
/begin MODULE ECU ""
/begin RECORD_LAYOUT L FNC_VALUES 2 UWORD ROW_DIR DIRECT
AXIS_PTS_X 1 UBYTE INDEX_INCR DIRECT FIX_NO_AXIS_PTS_X 2 /end RECORD_LAYOUT
/begin CHARACTERISTIC Limit "Speed" CURVE 0x40 L 0 NO_COMPU_METHOD 0 65535
/begin AXIS_DESCR STD_AXIS Pedal NO_COMPU_METHOD 2 0 100 /end AXIS_DESCR
/end CHARACTERISTIC /end MODULE /end PROJECT`

describe('A2L.02 · fixed embedded axes', () => {
  it('distinguishes the record start, storage of both axes and all six function values', () => {
    const s = parseA2L(source)
    expect(serializeA2L(s)).toBe(source)
    expect(Object.keys(s.params).sort()).toEqual(Object.keys(raw).sort())
    expect(Object.keys(raw).map((k) => s.params[k]!.addr)).toEqual(addresses)
    expect(s.params['Torque.X[1]']).toMatchObject({
      type: 'UWORD',
      unit: 'rpm',
      group: 'Drive',
      grid: { kind: 'AXIS_PTS' },
    })
    expect(s.params['Torque.Y[0]']).toMatchObject({ type: 'SBYTE', unit: '°C', group: 'Drive' })
    const at = (i: number) => coordinates(s.params['Torque[' + i + ']']!, raw).map((a) => a.value)
    expect(at(0)).toEqual([1000, -20])
    expect(at(4)).toEqual([1500, 30])
    expect(at(5)).toEqual([2000, 30])
  })
  it('uses field positions instead of source order and defaults to little endian', () => {
    const s = parseA2L(curve)
    expect(s.params['Limit[1]']!.addr).toBe(0x44)
    expect([
      ...decode(
        encode(
          s,
          { 'Limit.X[0]': 0, 'Limit.X[1]': 100, 'Limit[0]': 0x1234, 'Limit[1]': 0xabcd },
          'hex',
        ),
        'hex',
      ).bytes.values(),
    ]).toEqual([0, 100, 52, 18, 205, 171])
  })
  it('handles column-major cells and decreasing axis storage in separate index spaces', async () => {
    const s = parseA2L(change('ROW_DIR', 'COLUMN_DIR').replace('INDEX_INCR', 'INDEX_DECR'))
    const reversed = { ...raw, 'Torque.X[0]': 200, 'Torque.X[2]': 100 }
    expect(coordinates(s.params['Torque[1]']!, reversed).map((a) => a.value)).toEqual([1000, 30])
    expect(coordinates(s.params['Torque[4]']!, reversed).map((a) => a.value)).toEqual([2000, -20])
    const doc = await cdfDocument(s, 'ECU', reversed, {})
    const independent = JSON.parse(
      execFileSync('python3', ['scripts/read-exchange.py', 'cdfx'], {
        input: doc,
        encoding: 'utf8',
      }),
    )
    expect(Object.keys(independent.objects)).toEqual(['Torque'])
    expect(independent.objects.Torque).toMatchObject({
      dimensions: [3, 2],
      axes: [
        [1000, 1500, 2000],
        [-20, 30],
      ],
      values: [
        [10, 30, 300],
        [20, 40, 60],
      ],
    })
    expect(independent.raw).toEqual(reversed)
  })
  it('round-trips point metadata and refuses a forged inline axis with unchanged raw data', async () => {
    const s = parseA2L(source)
    const meta = { 'Torque.X[1]': { label: 'checked' as const, attributes: { source: 'Bench' } } }
    const doc = await cdfDocument(s, 'ECU', raw, meta)
    expect(doc).not.toContain('SW-INSTANCE-REF')
    expect(doc).toContain('<V>1500</V>')
    expect(await readCDF(doc, s, 'ECU', {})).toMatchObject({ patch: raw, annotations: meta })
    await expect(readCDF(doc.replace('<V>1500</V>', '<V>1600</V>'), s, 'ECU', {})).rejects.toThrow(
      'CDF',
    )
  })
  it.each(['hex', 's19'] as const)(
    'reads, writes and patches only selected bytes across 64 KiB in %s',
    (fmt) => {
      const s = parseA2L(source),
        img = decode(example('torque.' + fmt), fmt)
      expect([...img.bytes.values()]).toEqual(bytes)
      expect(readImage(s, img)).toEqual(raw)
      expect(decode(encode(s, raw, fmt), fmt).bytes).toEqual(img.bytes)
      const file = example('original.' + fmt),
        old = decode(file, fmt)
      const next = { ...raw, 'Torque.X[1]': 165, 'Torque[4]': 520 }
      const result = patchImage(file, fmt, s, next, ['Torque.X[1]', 'Torque[4]'], true)
      const patched = decode(result.text, fmt)
      const expected = new Map(old.bytes)
      expected.set(0xfffb, 165).set(0x10008, 2).set(0x10009, 8)
      expect(patched.bytes).toEqual(expected)
      expect(result.changed).toBe(3)
      expect(patched.header).toEqual(old.header)
      expect(patched.start).toBe(old.start)
      expect(patched.bytes.get(0xfff7)).toBe(0xab)
      expect(patched.bytes.get(0x1000c)).toBe(0xcd)
      expect(() => patchImage(file, fmt, s, next, ['Torque[4]'], true)).toThrow('PATCH_AXIS')
      expect(() => patchImage(file, fmt, s, next, ['Torque.X[1]'], false)).toThrow('PATCH_SCOPE')
      img.bytes.delete(0xfffe)
      expect(() => readImage(s, img)).toThrow('STD_AXIS')
      expect(() => patchImage(serializeImage(img, fmt), fmt, s, raw, ['Torque[1]'], true)).toThrow(
        'PATCH_AXIS',
      )
    },
  )
  it('reports the original AXIS_DESCR line in an included fragment', async () => {
    const i = source.indexOf('/begin CHARACTERISTIC'),
      j = source.indexOf('/end CHARACTERISTIC') + '/end CHARACTERISTIC'.length
    const entries = [
      ['root.a2l', source.slice(0, i) + '/include "map.inc"' + source.slice(j)],
      ['map.inc', source.slice(i, j)],
    ].map(([path, text]) => ({ path: path!, file: new File([text!], path!) }))
    const result = await openA2LSet('root.a2l', entries)
    if (result.kind !== 'schema') throw Error('Missing schema')
    expect(result.data.locations?.Torque).toEqual({ path: 'map.inc', line: 1, column: 1 })
    expect(result.data.locations?.['Torque.Y']).toEqual({ path: 'map.inc', line: 3, column: 1 })
  })
})

describe('A2L.02 · reject ambiguous records', () => {
  it.each([
    ['no fixed X count', 'FIX_NO_AXIS_PTS_X 3', ''],
    ['contradictory Y count', 'FIX_NO_AXIS_PTS_Y 2', 'FIX_NO_AXIS_PTS_Y 1'],
    ['duplicate count', 'FIX_NO_AXIS_PTS_X 3', 'FIX_NO_AXIS_PTS_X 3 FIX_NO_AXIS_PTS_X 3'],
    ['missing storage', 'AXIS_PTS_Y 2 SBYTE INDEX_INCR DIRECT', ''],
    ['extra field', 'AXIS_PTS_Y 2', 'AXIS_PTS_Z 2'],
    ['duplicate position', 'AXIS_PTS_Y 2', 'AXIS_PTS_Y 1'],
    ['ambiguous gap', 'FNC_VALUES 3', 'FNC_VALUES 4'],
    ['duplicate values', 'FNC_VALUES 3', 'FNC_VALUES 4 UWORD ROW_DIR DIRECT FNC_VALUES 3'],
    ['dynamic length', 'FIX_NO_AXIS_PTS_X 3', 'NO_AXIS_PTS_X 1 UBYTE'],
    ['indirection', 'INDEX_INCR DIRECT', 'INDEX_INCR PWORD'],
    ['invalid order', 'INDEX_INCR', 'ROW_DIR'],
    ['reserved bytes', 'FIX_NO_AXIS_PTS_X 3', 'RESERVED 1 UBYTE FIX_NO_AXIS_PTS_X 3'],
    ['unproven alignment', 'MSB_FIRST', 'MSB_FIRST ALIGNMENT_WORD 4'],
    ['differential storage', 'MSB_FIRST', 'MSB_FIRST DEPOSIT DIFFERENCE'],
    ['address overflow', '0xFFF8', '0xFFFFFFFA'],
    ['missing axis', '/begin AXIS_DESCR STD_AXIS Air Temp 2 -40 60 /end AXIS_DESCR', ''],
    ['inconsistent dimensions', '"Nm"', '"Nm" MATRIX_DIM 2 3'],
    ['invalid scale', 'Engine RPM', 'Engine Unknown'],
    ['foreign axis reference', '3000 /end', '3000 AXIS_PTS_REF External /end'],
    ['wrong kind', 'STD_AXIS Air', 'FIX_AXIS Air'],
    [
      'name collision',
      '/end MODULE',
      '/begin RECORD_LAYOUT L FNC_VALUES 1 UBYTE ROW_DIR DIRECT /end RECORD_LAYOUT /begin CHARACTERISTIC Torque.X "Name" VALUE 0 L 0 NO_COMPU_METHOD 0 25 /end CHARACTERISTIC /end MODULE',
    ],
    [
      'overlap at Y axis',
      '/end MODULE',
      '/begin RECORD_LAYOUT L FNC_VALUES 1 UBYTE ROW_DIR DIRECT /end RECORD_LAYOUT /begin CHARACTERISTIC Other "" VALUE 0xFFFF L 0 NO_COMPU_METHOD 0 25 /end CHARACTERISTIC /end MODULE',
    ],
  ])('blocks %s', (_, a, b) => {
    expect(() => parseA2L(change(a, b))).toThrow()
  })
  it('counts axis points against the cell budget before expanding the grid', () => {
    expect(() =>
      parseA2L(curve.replace('X 2 /end', 'X 50002 /end').replace('METHOD 2 0', 'METHOD 50002 0')),
    ).toThrow('SIZE')
  })
  it('checks one enclosing memory segment and rejects an overrun', () => {
    const bounded = change(
      '/begin RECORD_LAYOUT',
      '/begin MOD_PAR "" /begin MEMORY_SEGMENT Cal "" DATA RAM INTERN 0xFFF8 20 -1 -1 -1 -1 -1 /end MEMORY_SEGMENT /end MOD_PAR /begin RECORD_LAYOUT',
    )
    expect(parseA2L(bounded).params['Torque[5]']!.addr).toBe(0x1000a)
    expect(() => parseA2L(bounded.replace('0xFFF8 20', '0xFFF8 19'))).toThrow('ADDRESS')
  })
  it('keeps X and Y in distinct records and combines embedded and fixed coordinates', () => {
    const mixed = source
      .replace('FIX_NO_AXIS_PTS_Y 2', '')
      .replace('AXIS_PTS_Y 2 SBYTE INDEX_INCR DIRECT', '')
      .replace('FNC_VALUES 3', 'FNC_VALUES 2')
      .replace(
        'STD_AXIS Air Temp 2 -40 60',
        'FIX_AXIS Air Temp 2 -40 60 FIX_AXIS_PAR_DIST -20 50 2',
      )
    const s = parseA2L(mixed)
    expect(s.params['Torque[0]']!.addr).toBe(0xfffe)
    expect(coordinates(s.params['Torque[5]']!, raw).map((a) => a.value)).toEqual([2000, 30])
    expect(s.params['Torque.Y[0]']).toBeUndefined()
  })
  it('guards partial reads and blocks a bad axis in inspection, CDFX and release', async () => {
    const s = parseA2L(source)
    const broken = { ...raw, 'Torque.X[1]': 100 }
    expect(invalidAxisPoints(s, broken)).toEqual(new Set(['Torque.X[1]']))
    await expect(cdfDocument(s, 'ECU', broken, {})).rejects.toThrow('CDF_AXIS')
    const img = decode(example('torque.hex'), 'hex')
    img.bytes.set(0xfffb, 100)
    expect(() => readImage(s, img)).toThrow('STD_AXIS')
    const p = await write(
      await send(empty(), { kind: 'create', v: 'Base', xcu: 'ECU', source }),
      broken,
    )
    expect(inspect(p, 'Base').findings['Torque.X[1]']).toContain('AXIS_ORDER')
    await expect(send(p, { kind: 'release', v: 'Base' })).rejects.toThrow('OUTLIER')
  })
  it('binds embedded points to group, review scope and the schema of their owner', async () => {
    const guarded = change('600 PHYS_UNIT', '600 RXSWIN PHYS_UNIT')
    const p = await write(
      await send(empty(), { kind: 'create', v: 'Base', xcu: 'ECU', source: guarded }),
      raw,
    )
    expect(schema(p, head(p, 'Base')).params['Torque.X[1]']!.protected).toBe(true)
    expect(head(p, 'Base').pending).toBe(true)
    expect(await replay(p.log)).toEqual(p)
    const q = await send(p, {
      kind: 'migrate',
      v: 'Base',
      source: guarded.replace('Engine RPM', 'Other RPM'),
    })
    expect(inspect(q, 'Base').raw['Torque[4]']).toBeUndefined()
    expect(inspect(q, 'Base').raw['Torque.X[1]']).toBeUndefined()
  })
})

it('keeps the map unit and cell positions when the second page selects an axis point', async () => {
  const p = await write(await send(empty(), { kind: 'create', v: 'Base', xcu: 'ECU', source }), raw)
  const { catalogue } = projectView(p, 'Base', 'memory')
  const view = catalogue({ offset: 8, selected: 'Torque.Y[0]' })
  expect(view.detail).toMatchObject({
    key: 'Torque.Y[0]',
    unit: '°C',
    grid: { embedded: { owner: 'Torque', axis: 'Y' } },
  })
  expect(view.preview?.unit).toBe('Nm')
  expect(view.preview?.cells[1]?.[1]).toMatchObject({ key: 'Torque[4]', position: 4, value: 300 })
})
it('combines a shared X with an embedded Y and honours a per-object byte order', () => {
  const mixed = source
    .replace('FIX_NO_AXIS_PTS_X 3', '')
    .replace('AXIS_PTS_X 1 UWORD INDEX_INCR DIRECT', '')
    .replace('AXIS_PTS_Y 2 SBYTE', 'AXIS_PTS_Y 1 SBYTE')
    .replace('FNC_VALUES 3', 'FNC_VALUES 2')
    .replace('600 PHYS_UNIT', '600 BYTE_ORDER MSB_LAST PHYS_UNIT')
    .replace('STD_AXIS Engine RPM 3 0 3000', 'COM_AXIS Engine RPM 3 0 3000 AXIS_PTS_REF External')
    .replace(
      '/end MODULE',
      '/begin RECORD_LAYOUT A AXIS_PTS_X 1 UWORD INDEX_INCR DIRECT /end RECORD_LAYOUT /begin AXIS_PTS External "" 0x40 Engine A 0 RPM 3 0 3000 /end AXIS_PTS /end MODULE',
    )
  const s = parseA2L(mixed)
  expect(s.params['Torque[0]']).toMatchObject({ addr: 0xfffa, little: true })
  expect(s.params['External[0]']).toMatchObject({ addr: 0x40, little: false })
  expect(
    coordinates(s.params['Torque[4]']!, { ...raw, 'External[1]': 195 }).map((a) => a.value),
  ).toEqual([1950, 30])
})
it('supports explicit packed fields, rejects implied padding and resolves the order by slot', () => {
  const packed = curve.replace('0x40', '0x41')
  expect(() => parseA2L(packed)).toThrow('STD_LAYOUT')
  const s = parseA2L(packed.replace('L FNC_VALUES', 'L ALIGNMENT_WORD 1 FNC_VALUES'))
  expect(s.params['Limit[0]']!.addr).toBe(0x43)
  const inverted = parseA2L(
    curve.replace('FNC_VALUES 2', 'FNC_VALUES 1').replace('AXIS_PTS_X 1', 'AXIS_PTS_X 2'),
  )
  expect(inverted.params['Limit[0]']!.addr).toBe(0x40)
  expect(inverted.params['Limit.X[0]']!.addr).toBe(0x44)
})
it('does not silently promote a foreign direct record to embedded axis data', () => {
  const other = change(
    '/end MODULE',
    '/begin RECORD_LAYOUT B FNC_VALUES 1 UBYTE ROW_DIR DIRECT /end RECORD_LAYOUT /begin CHARACTERISTIC Mode "" VALUE 2 B 0 NO_COMPU_METHOD 0 25 /end CHARACTERISTIC /end MODULE',
  )
  const s = parseA2L(other)
  expect(readImage(s, { bytes: new Map([[2, 7]]) })).toEqual({ Mode: 7 })
  expect(() =>
    readImage(s, {
      bytes: new Map([
        [0x10000, 0],
        [0x10001, 42],
      ]),
    }),
  ).toThrow('STD_AXIS')
})
