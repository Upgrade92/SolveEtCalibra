import { expect, it } from 'vitest'
import { head, inspect } from '../src/core'
import { parseA2L, physical, decode, serializeImage, encode, readImage } from '../src/formats'
import { seed, send, write, source } from './fixture'
it('caller mutation cannot change a committed journal or patch', async () => {
  const p = await seed()
  expect(Object.isFrozen(head(p, 'Base').patch)).toBe(true)
  expect(Object.isFrozen(p.log[1]?.cmd)).toBe(true)
  expect(Object.isFrozen(p.log)).toBe(true)
})
it('I07 release remains blocked for outliers after a valid review', async () => {
  let p = await send(await seed(), {
    kind: 'metadata',
    v: 'Base',
    key: 'X',
    attributes: { RXSWIN: 'R' },
    label: 'critical',
  })
  p = await write(p, { X: 251 })
  p = await send(p, { kind: 'approve', v: 'Base' }, 'authority')
  await expect(send(p, { kind: 'release', v: 'Base' })).rejects.toThrow('OUTLIER')
})
it('I06 history counts earlier changes only, never the active value twice', async () => {
  const p = await send(await seed(), {
    kind: 'metadata',
    v: 'Base',
    key: 'X',
    attributes: {},
    label: 'checked',
  })
  expect(inspect(p, 'Base').history.X ?? []).toEqual([])
})
it('I02 rejects junk outside blocks and unsupported structural directives', () => {
  for (const a of [
    'junk ' + source(),
    source() + ' invalid',
    source().replace('L 0', 'L -0.5').replace('0 250', '0 250 BIT_MASK 0x7f'),
    source().replace('Test "Synthetic"', 'Test "Synthetic" /include "external.a2l"'),
    source().replace('X "Speed"', 'X Speed'),
  ])
    expect(() => parseA2L(a)).toThrow()
})
it('I02 interpolates COMPU_TAB and maps exact TAB_NOINTP knots', () => {
  const make = (spec: string) =>
    source()
      .replace('NO_COMPU_METHOD', 'Scale')
      .replace(
        '/end MODULE',
        `
 /begin COMPU_METHOD Scale "x" ${spec} "%6.1" "bar" COMPU_TAB_REF T /end COMPU_METHOD
 /begin COMPU_TAB T "table" ${spec} 3 0 0 10 5 20 25 /end COMPU_TAB
 /end MODULE`,
      )
  const s = parseA2L(make('TAB_INTP'))
  expect(physical(s.params.X!, 15)).toBe(15)
  const d = parseA2L(make('TAB_NOINTP'))
  expect(physical(d.params.X!, 20)).toBe(25)
  expect(() => physical(d.params.X!, 15)).toThrow()
})
it('I05 conversion table changes invalidate inherited raw values', async () => {
  const withTable = (x: number) =>
    source()
      .replace('NO_COMPU_METHOD', 'Scale')
      .replace(
        '/end MODULE',
        `
 /begin COMPU_METHOD Scale "x" TAB_INTP "%6.1" "bar" COMPU_TAB_REF T /end COMPU_METHOD
 /begin COMPU_TAB T "table" TAB_INTP 2 0 0 255 ${x} /end COMPU_TAB
 /end MODULE`,
      )
  let p = await send(await seed(), { kind: 'migrate', v: 'Base', source: withTable(12) })
  p = await write(p, { X: 10 })
  p = await send(p, { kind: 'migrate', v: 'Base', source: withTable(20) })
  expect(p.log.at(-1)?.changes?.TYPE_CHANGED).toEqual(['X'])
  expect(inspect(p, 'Base').raw.X).toBeUndefined()
})
it('I02 rejects 64-bit values outside JavaScript safe integer range without rounding on import', () => {
  const src = source('X', 'Y', 16, 'A_UINT64').replace('20 L', '24 L')
  const s = parseA2L(src)
  const bytes = new Map(Array.from({ length: 8 }, (_, i) => [16 + i, 255]))
  expect(() => readImage(s, { bytes })).toThrow('TYPE')
})
it('I02 reads signed values and finite floats without changing bits', () => {
  for (const [type, x] of [
    ['SWORD', -32768],
    ['FLOAT32_IEEE', 1.125],
    ['FLOAT64_IEEE', 0.1],
  ] as const) {
    const a = parseA2L(source('X', 'Y', 16, type).replace('20 L', '24 L'))
    expect(readImage(a, decode(encode(a, { X: x }, 'hex'), 'hex')).X).toBe(x)
  }
})
it('I02 S2 S3, S6 and HEX start addresses survive canonical output', () => {
  for (const addr of [0x10000, 0x1000000]) {
    const data = { bytes: new Map([[addr, 5]]), start: addr }
    const s = serializeImage(data, 's19').replace('S5030001FB', 'S604000001FA')
    expect(decode(s, 's19')).toEqual(data)
    expect(decode(serializeImage(data, 'hex'), 'hex')).toEqual(data)
  }
})
it('I04 keeping all target values still records a pilot conflict resolution', async () => {
  let p = await send(await seed(), { kind: 'branch', v: 'Base', id: 'Winter' })
  p = await write(await write(p, { X: 5 }), { X: 9 }, 'pilot', 'Winter')
  const q = await send(p, { kind: 'merge', v: 'Base', other: 'Winter', choices: { X: 'A' } })
  expect(head(q, 'Base').patch).toEqual({})
  expect(inspect(q, 'Base').raw.X).toBe(5)
  expect(q.log.at(-1)?.cmd.kind).toBe('merge')
})
it('I07 a removed regulation flag cannot silently bypass pending review', async () => {
  let p = await send(await seed(), {
    kind: 'metadata',
    v: 'Base',
    key: 'Y',
    attributes: { 'Regulation Number': 'Test' },
    label: '',
  })
  p = await send(p, { kind: 'metadata', v: 'Base', key: 'Y', attributes: {}, label: '' })
  expect(p.log.at(-1)?.warning).toBe(true)
  await expect(send(p, { kind: 'release', v: 'Base' })).rejects.toThrow('REVIEW_REQUIRED')
})
it('I02 rejects unsupported axis and indirect layouts even for valid-looking numeric slots', () => {
  for (const bad of [
    source().replace('ROW_DIR DIRECT', 'ROW_DIR PWORD'),
    source().replace('ROW_DIR DIRECT', 'Invalid DIRECT'),
    source()
      .replace('X "Speed" VALUE', 'X "Speed" CURVE')
      .replace(
        '0 250',
        '0 250 MATRIX_DIM 2 /begin AXIS_DESCR STD_AXIS X NO_COMPU_METHOD 2 0 2 /end AXIS_DESCR',
      ),
  ])
    expect(() => parseA2L(bad)).toThrow()
})
