import { describe, expect, it } from 'vitest'
import {
  coordinates,
  decode,
  encode,
  packValue,
  parseA2L,
  readImage,
  serializeA2L,
  verbalRaw,
  verbalText,
} from '../src/formats'
import { empty, inspect } from '../src/core'
import { send, source, write } from './fixture'
import { grid, measurement } from './exchange-fixture'

describe('P4.21 · exchange profile · axes', () => {
  it('resolves a later common axis, scaled fixed axis, physical positions and big-endian addresses', () => {
    const s = parseA2L(grid)
    expect(serializeA2L(s)).toBe(grid)
    expect(s.params['Torque[4]']).toMatchObject({
      addr: 0x10006,
      little: false,
      unit: 'Nm',
      grid: { dimensions: [3, 2], layout: 'ROW_DIR' },
    })
    expect(coordinates(s.params['Torque[4]']!, measurement)).toMatchObject([
      { ref: 'Speed', index: 1, value: 1500, unit: 'rpm' },
      { index: 1, value: 30, unit: '°C' },
    ])
    const image = decode(encode(s, measurement, 'hex'), 'hex')
    expect([...image.bytes.values()]).toEqual([
      0, 10, 0, 20, 0, 30, 0, 40, 1, 44, 0, 60, 0x64, 0, 0x96, 0, 0xc8, 0, 1, 22,
    ])
    expect(readImage(s, image)).toEqual(measurement)
    expect(coordinates(s.params['Torque[0]']!, {}).map((a) => a.value)).toEqual([undefined, 10])
  })
  it('maps column-major memory and descending axis storage independently of the flat keys', () => {
    const s = parseA2L(grid.replace('ROW_DIR', 'COLUMN_DIR').replace('INDEX_INCR', 'INDEX_DECR'))
    expect(coordinates(s.params['Torque[1]']!, measurement).map((a) => a.value)).toEqual([2000, 30])
    expect(coordinates(s.params['Torque[4]']!, measurement).map((a) => a.value)).toEqual([1000, 10])
    expect(s.params['Torque[1]']!.addr).toBe(0x10000)
  })
  it.each([
    'FIX_AXIS_PAR 10 2 2',
    'FIX_AXIS_PAR_DIST 10 4 2',
    '/begin FIX_AXIS_PAR_LIST 10 14 /end FIX_AXIS_PAR_LIST',
  ])('supports curve points from %s', (definition) => {
    const a = source()
      .replace('VALUE 16', 'CURVE 16')
      .replace(
        '0 250',
        '0 250 /begin AXIS_DESCR FIX_AXIS NO_INPUT_QUANTITY NO_COMPU_METHOD 2 0 40 ' +
          definition +
          ' /end AXIS_DESCR',
      )
    expect(coordinates(parseA2L(a).params['X[1]']!, {})).toMatchObject([{ index: 1, value: 14 }])
  })
  it.each([
    ['AXIS_PTS_REF Speed', 'AXIS_PTS_REF Unknown'],
    ['AXIS_PTS_REF Speed', 'AXIS_PTS_REF Mode'],
    ['AXIS_PTS_REF Speed', ''],
    ['3 0 3000 AXIS', '4 0 3000 AXIS'],
    ['MATRIX_DIM 3 2', 'MATRIX_DIM 2 3'],
    ['MATRIX_DIM 3 2', 'MATRIX_DIM 3 2 NUMBER 6'],
    ['MATRIX_DIM 3 2', 'MATRIX_DIM 3 2 MAPPING 1'],
    ['MAP 0x', 'CURVE 0x'],
    ['FIX_AXIS_PAR_DIST 5 10 2', 'FIX_AXIS_PAR_DIST 5 10 1'],
    ['FIX_AXIS_PAR_DIST 5 10 2', 'FIX_AXIS_PAR_DIST 5 0 2'],
    ['FIX_AXIS_PAR_DIST 5 10 2', ''],
    ['FIX_AXIS_PAR_DIST 5 10 2', '/begin FIX_AXIS_PAR_LIST 1 1 /end FIX_AXIS_PAR_LIST'],
    ['FIX_AXIS_PAR_DIST 5 10 2', '/begin FIX_AXIS_PAR_LIST 10 /end FIX_AXIS_PAR_LIST'],
    ['FIX_AXIS_PAR_DIST 5 10 2', 'FIX_AXIS_PAR 0 80 2'],
    ['FIX_AXIS_PAR_DIST 5 10 2', 'FIX_AXIS_PAR 0 1 3'],
    ['COM_AXIS Engine', 'STD_AXIS Engine'],
    ['AXIS_PTS Speed', 'AXIS_PTS Mode'],
    ['INDEX_INCR DIRECT', 'INDEX_INCR PWORD'],
    ['0 RPM 3', '0 Temp 3'],
  ])('refuses inconsistent %s → %s', (a, b) => {
    expect(() => parseA2L(grid.replace(a, b))).toThrow()
  })
  it('drops inherited values when either a grid or a text assignment changes', async () => {
    let p = await send(empty(), { kind: 'create', v: 'Base', xcu: 'Unit', source: grid })
    p = await write(p, measurement)
    const next = grid.replace('5 10 2', '5 11 2').replace('"Drive"', '"Run"')
    p = await send(p, { kind: 'migrate', v: 'Base', source: next })
    expect(inspect(p, 'Base').raw).toEqual({
      'Speed[0]': 100,
      'Speed[1]': 150,
      'Speed[2]': 200,
      Band: 22,
    })
  })
})
describe('P4.21 · TAB_VERB', () => {
  it('keeps literal text, signed raw values, interval endpoints, defaults and gaps', () => {
    const { Mode: m, Band: b } = parseA2L(grid).params
    expect([-1, 0, 1].map((x) => verbalText(m!, x))).toEqual(['Cold', 'Off & idle', 'Drive'])
    expect(verbalRaw(m!, 'Drive')).toBe(1)
    expect(verbalRaw(b!, 'Stop')).toBe(0)
    expect([0, 1, 10, 19, 20, 21, 30, 31].map((x) => verbalText(b!, x))).toEqual([
      'Stop',
      'Other',
      'Warm',
      'Warm',
      'Other',
      'Hot',
      'Hot',
      'Other',
    ])
    for (const text of ['Other', 'Hot', 'missing']) expect(() => verbalRaw(b!, text)).toThrow()
    expect(() => packValue(m!, 2)).toThrow()
    expect(() => verbalText(b!, 10.1)).toThrow()
    expect(() =>
      verbalRaw(parseA2L(grid.replace('"Cold"', '"Drive"')).params.Mode!, 'Drive'),
    ).toThrow()
  })
  it.each([
    ['-1 "Cold"', '0 "Cold"'],
    ['-1 "Cold"', '-129 "Cold"'],
    ['TAB_VERB 3', 'TAB_VERB 4'],
    ['21 30 "Hot"', '19 30 "Hot"'],
    ['21 30 "Hot"', '25 22 "Hot"'],
    ['21 30 "Hot"', '21 30 Hot'],
    ['10 19 "Warm"', '10.5 19 "Warm"'],
    ['DEFAULT_VALUE "Other"', 'DEFAULT_VALUE_NUMERIC 2'],
    ['COMPU_TAB_REF Modes', 'COMPU_TAB_REF Missing'],
    ['Rng "" 3', 'Modes "" 3'],
  ])('refuses malformed %s → %s', (a, b) => {
    expect(() => parseA2L(grid.replace(a, b))).toThrow()
  })
})
it('blocks release of folded shared axes and keeps source order on a forward reference', async () => {
  const p = await send(empty(), { kind: 'create', xcu: 'Unit', v: 'Base', source: grid })
  expect(Object.keys(parseA2L(grid).params)).toEqual(Object.keys(measurement))
  for (const x of [100, 90]) {
    const q = await write(p, { ...measurement, 'Speed[1]': x })
    expect(inspect(q, 'Base').findings['Speed[1]']).toContain('AXIS_ORDER')
    await expect(send(q, { kind: 'release', v: 'Base' })).rejects.toThrow('OUTLIER')
  }
})
it('refuses undeclared value-changing directives and misplaced or contradictory conversion rules', () => {
  for (const bad of [
    grid.replace('MSB_FIRST', 'MSB_FIRST BYTE_ORDER MSB_LAST'),
    grid.replace('COEFFS_LINEAR 10 0', 'COEFFS_LINEAR 10 0 COEFFS_LINEAR 3 2'),
    grid.replace('TAB_VERB 3', 'TAB_VERB 2'),
    grid.replace('TAB_VERB 3', 'TAB_VERB 3 /begin EXTENSION /end EXTENSION'),
    grid.replace('0x10020', '0x10010'),
  ])
    expect(() => parseA2L(bad)).toThrow()
})
