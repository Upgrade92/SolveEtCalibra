import { describe, it, expect, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { parseA2L, readImage, decode, serializeA2L, encode } from '../src/formats'
import { openA2LSet } from '../src/a2l-includes'
import { patchImage } from '../src/patch'
import { cdfDocument, readCDF } from '../src/cdf'
import { grid, measurement } from './exchange-fixture'

const root = 'workshop.a2l'
const read = (path: string) => readFileSync('examples/' + path, 'utf8')
const fixture = Object.fromEntries(
  [root, 'module.inc', 'scales.inc', 'parameters.inc'].map((p) => [p, read('a2l/' + p)]),
)
const input = (files: Record<string, string>) =>
  Object.entries(files).map(([path, text]) => ({
    path,
    file: new File([text], path.split('/').at(-1)!),
  }))
const load = async (files = fixture, name?: string) => {
  const out = await openA2LSet(root, input(files).reverse(), name)
  if (out.kind !== 'schema') throw Error('Choose a module')
  return out
}
describe('A2L.01 · explicitly supplied source sets', () => {
  it('binds original bytes and locations in reference order, independent of picker order', async () => {
    const { data, source } = await load()
    expect(data.params).toEqual(parseA2L(grid).params)
    expect(data.provenance?.module).toBe('ECU')
    expect(data.provenance?.declaration).toEqual({ path: 'module.inc', line: 1, column: 1 })
    expect(data.locations?.Torque).toEqual({ path: 'parameters.inc', line: 1, column: 1 })
    expect(data.locations?.Speed).toEqual({ path: 'parameters.inc', line: 5, column: 1 })
    expect(data.provenance?.uses.map((u) => [u.from, u.line, u.to])).toEqual([
      [0, 3, 1],
      [1, 3, 2],
      [1, 4, 3],
    ])
    expect(source.files.map((f) => f.path)).toEqual(Object.keys(fixture))
    for (const f of source.files) {
      expect(f.text).toBe(fixture[f.path])
      expect(f.sha256).toBe(createHash('sha256').update(f.text).digest('hex'))
    }
    expect(await openA2LSet(root, input(fixture))).toEqual(await load())
    expect(parseA2L(serializeA2L(data)).params).toEqual(data.params)
    expect(() => parseA2L(fixture[root]!)).toThrow()
  })
  it('pins CDFX to the exact selected expansion, not just its address table', async () => {
    const { data } = await load()
    const xml = await cdfDocument(data, 'ECU', measurement, {})
    const flat = parseA2L(serializeA2L(data))
    expect((await readCDF(xml, flat, 'ECU', {})).patch).toEqual(measurement)
    const changed = await load({
      ...fixture,
      'scales.inc': '// revised source\n' + fixture['scales.inc']!,
    })
    expect(changed.data.params).toEqual(data.params)
    await expect(readCDF(xml, changed.data, 'ECU', {})).rejects.toThrow('CDF_SCOPE')
    await expect(readCDF(xml, data, 'Other', {})).rejects.toThrow('CDF_SCOPE')
  })
  it('keeps the correct file offsets before and after nested includes in the second module', async () => {
    const files = {
      ...fixture,
      [root]: fixture[root]!.replace(
        '/end PROJECT',
        '/begin MODULE Other ""\r\n/include scales.inc\r\n/begin CHARACTERISTIC Before "" VALUE 10 Byte 0 NO_COMPU_METHOD 0 127 /end CHARACTERISTIC\r\n/include parameters.inc\r\n  /begin CHARACTERISTIC After "" VALUE 11 Byte 0 NO_COMPU_METHOD 0 127 /end CHARACTERISTIC\r\n/end MODULE /end PROJECT',
      ),
    }
    const { data } = await load(files, 'Other')
    expect(data.locations?.Before).toEqual({ path: root, line: 6, column: 1 })
    expect(data.locations?.After).toEqual({ path: root, line: 8, column: 3 })
    expect(data.locations?.Torque).toEqual({ path: 'parameters.inc', line: 1, column: 1 })
    expect(data.provenance?.declaration).toEqual({ path: root, line: 4, column: 1 })
  })
  it('does not open unreferenced files or silently use a fragment from another directory', async () => {
    const unused = { path: 'notes.inc', file: new File(['ignored'], 'notes.inc') }
    const spy = vi.spyOn(unused.file, 'arrayBuffer')
    await expect(openA2LSet(root, [...input(fixture), unused])).rejects.toThrow('A2L_UNUSED')
    expect(spy).not.toHaveBeenCalled()
    const files = input(fixture).map((f) =>
      f.path === 'scales.inc' ? { ...f, path: 'other/scales.inc' } : f,
    )
    await expect(openA2LSet(root, files)).rejects.toThrow('A2L_MISSING')
    await expect(openA2LSet(root, [...input(fixture), input(fixture)[0]!])).rejects.toThrow(
      'A2L_DUPLICATE',
    )
  })
  it.each(['hex', 's19'] as const)(
    'maps all 20 calibration bytes and preserves unrelated %s bytes',
    async (fmt) => {
      const { data } = await load()
      expect(readImage(data, decode(read('e4/values.hex'), 'hex'))).toEqual(measurement)
      expect(encode(data, measurement, fmt)).toEqual(encode(parseA2L(grid), measurement, fmt))
      const original = read('e4/bench.' + fmt),
        keys = ['Torque[0]', 'Torque[1]']
      const patched = patchImage(original, fmt, data, measurement, keys, true)
      expect(patched).toMatchObject({ changed: 4, records: 3 })
      const before = decode(original, fmt),
        after = decode(patched.text, fmt)
      expect([...after.bytes].filter(([a, b]) => before.bytes.get(a) !== b)).toEqual([
        [65534, 0],
        [65535, 10],
        [65536, 0],
        [65537, 20],
      ])
      expect(patchImage(patched.text, fmt, data, measurement, keys, true).text).toBe(patched.text)
    },
  )
  it('handles nested relative paths, BOM, CRLF, quoted delimiters and comment decoys', async () => {
    const files = {
      [root]: fixture[root]!.replace('module.inc', 'units/engine.inc'),
      'units/engine.inc': fixture['module.inc']!.replace(
        'scales.inc',
        '../shared/my scales.inc',
      ).replace('parameters.inc', './data.inc'),
      'shared/my scales.inc': fixture['scales.inc']!,
      'units/data.inc':
        '\ufeff// /include "absent"\r\n/* /include "x" */\r\n  ' +
        fixture['parameters.inc']!.replace('Target', 'Target ""/include"" // /* xyz').trimEnd() +
        ' // end',
    }
    const { data, source } = await load(files)
    expect(data.params['Torque[0]']!.title).toBe('Target "/include" // /* xyz')
    expect(data.locations?.Torque).toEqual({ path: 'units/data.inc', line: 3, column: 3 })
    expect(source.files.at(-1)?.text).toBe(files['units/data.inc'])
  })
  it('requires explicit module choice, including when both reuse one fragment and address space', async () => {
    const files = {
      ...fixture,
      [root]: fixture[root]!.replace(
        '/end PROJECT',
        '/begin MODULE Other ""\n/include scales.inc\n/include parameters.inc\n/end MODULE /end PROJECT',
      ),
    }
    expect(await openA2LSet(root, input(files))).toEqual({
      kind: 'modules',
      modules: ['ECU', 'Other'],
    })
    const { data } = await load(files, 'Other')
    expect(data.name).toBe('Other')
    expect(data.provenance?.uses.map((x) => x.module)).toEqual([
      undefined,
      'ECU',
      'ECU',
      'Other',
      'Other',
    ])
    expect(data.locations?.Band?.path).toBe('parameters.inc')
    expect(data.source).not.toContain('/begin MODULE ECU')
    await expect(load(files, 'Absent')).rejects.toThrow('SCHEMA')
  })
  it.each([
    '../escape.inc',
    '/tmp/x.inc',
    'C:\\bad.inc',
    'https://invalid.test/a',
    'a%2fb.inc',
    'a//b.inc',
    '..\\bad.inc',
    'bad.inc?x',
    'a/../../../x',
  ])('refuses non-local or ambiguous path %s', async (path) => {
    const fetch = vi.spyOn(globalThis, 'fetch')
    try {
      await expect(
        load({ ...fixture, [root]: fixture[root]!.replace('module.inc', path) }),
      ).rejects.toThrow('A2L_PATH')
      expect(fetch).not.toHaveBeenCalled()
    } finally {
      fetch.mockRestore()
    }
  })
  it.each([
    [
      'missing',
      { 'module.inc': fixture['module.inc']!.replace('scales.inc', 'missing.inc') },
      'A2L_MISSING: module.inc:3:1',
    ],
    ['cycle', { 'module.inc': '/include "workshop.a2l"' }, 'A2L_CYCLE'],
    ['alias', { 'Module.inc': 'x' }, 'A2L_DUPLICATE'],
    ['unused', { 'extra.inc': 'x' }, 'A2L_UNUSED'],
    ['dialect', { [root]: fixture[root]!.replace('/include', '#include') }, 'A2L_DIALECT'],
    ['malformed', { [root]: fixture[root]!.replace('"module.inc"', '"module.inc') }, 'A2L_INCLUDE'],
    ['split block', { 'parameters.inc': '/end MODULE' }, 'SCHEMA'],
    [
      'trailing directive data',
      { 'module.inc': fixture['module.inc']!.replace('parameters.inc', 'parameters.inc extra') },
      'A2L_SCOPE',
    ],
    [
      'non-primary block',
      { 'parameters.inc': '/begin AXIS_DESCR "x" /end AXIS_DESCR' },
      'A2L_SCOPE',
    ],
    ['wrong scope', { 'module.inc': fixture['parameters.inc']! }, 'A2L_SCOPE'],
    [
      'overlap',
      { 'parameters.inc': fixture['parameters.inc']!.replace('0x10021', '0x10020') },
      'ADDRESS',
    ],
    [
      'invalid scaling',
      { 'scales.inc': fixture['scales.inc']!.replace('10 19', '10 22') },
      'SCHEMA',
    ],
  ] as const)('stops on %s', async (_, patch, code) => {
    await expect(load({ ...fixture, ...patch })).rejects.toThrow(code)
  })
  it('limits depth, number of files, input size and repeated expansion before parsing values', async () => {
    const chain: Record<string, string> = {
      ...fixture,
      [root]: fixture[root]!.replace('module.inc', '0.inc'),
    }
    for (let i = 0; i < 17; i++)
      chain[i + '.inc'] = '/include ' + (i === 16 ? 'module.inc' : i + 1 + '.inc')
    await expect(load(chain)).rejects.toThrow('A2L_LIMIT')
    await expect(
      load({
        ...fixture,
        ...Object.fromEntries(Array.from({ length: 33 }, (_, i) => [i + '.inc', ''])),
      }),
    ).rejects.toThrow('A2L_LIMIT')
    await expect(load({ ...fixture, 'module.inc': ' '.repeat(8000001) })).rejects.toThrow(
      'A2L_LIMIT',
    )
    await expect(
      load({
        ...fixture,
        [root]: fixture[root]!.replace('/include "module.inc"', '/include module.inc\n'.repeat(65)),
      }),
    ).rejects.toThrow('A2L_LIMIT')
  })
  it('refuses malformed UTF-8 before hashing a substitute character', async () => {
    const items = input(fixture)
    items[2]!.file = new File([new Uint8Array([0xc3, 0x28])], 'scales.inc')
    await expect(openA2LSet(root, items)).rejects.toThrow('A2L_ENCODING')
  })
})
