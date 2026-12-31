// Independent address check for the public calibration fixtures. Never reads a customer file.
import { deepStrictEqual, throws } from 'node:assert'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runnerImport } from 'vite'

const fixture = (name) => readFileSync(new URL('../examples/e4/' + name, import.meta.url), 'utf8')
const options = { configFile: false, envFile: false, logLevel: 'silent' }
const {
  module: {
    parseA2L,
    readImage,
    readParameterImage,
    encode,
    decode,
    serializeImage,
    physical,
    formulaRaw,
  },
} = await runnerImport('./src/formats.ts', options)
const {
  module: { patchImage },
} = await runnerImport('./src/patch.ts', options)
const {
  module: { cdfDocument },
} = await runnerImport('./src/cdf.ts', options)
const {
  module: { openA2LSet },
} = await runnerImport('./src/a2l-includes.ts', options)
const plain = parseA2L(fixture('bench.a2l'))
// Fixed allowlist. No filename from a directive ever becomes a filesystem read.
const entries = ['workshop.a2l', 'module.inc', 'scales.inc', 'parameters.inc'].map((path) => {
  const original = readFileSync(new URL('../examples/a2l/' + path, import.meta.url))
  return { path, original, file: new File([original], path) }
})
const bundle = await openA2LSet('workshop.a2l', [...entries].reverse())
deepStrictEqual(bundle.kind, 'schema')
deepStrictEqual(bundle.data.params, plain.params)
deepStrictEqual(
  bundle.data.provenance.files,
  entries.map(({ path, original }) => ({
    path,
    bytes: original.length,
    sha256: createHash('sha256').update(original).digest('hex'),
  })),
)
deepStrictEqual(
  bundle.data.provenance.uses.map(({ from, line, to }) => [from, line, to]),
  [
    [0, 3, 1],
    [1, 3, 2],
    [1, 4, 3],
  ],
)
deepStrictEqual(bundle.data.locations.Torque, { path: 'parameters.inc', line: 1, column: 1 })
const dir = mkdtempSync(join(tmpdir(), 'sec-e4-'))
const read = (fmt, input) =>
  JSON.parse(
    execFileSync('python3', ['scripts/read-exchange.py', fmt], { input, encoding: 'utf8' }),
  )
function verify(fmt, text, expected) {
  const source = join(dir, 'in'),
    output = join(dir, 'out')
  writeFileSync(source, text)
  const hex = fmt === 'hex'
  // Convert to the other record family to preserve sparse addresses across the check.
  execFileSync('objcopy', [
    '-I',
    hex ? 'ihex' : 'srec',
    '-O',
    hex ? 'srec' : 'ihex',
    source,
    output,
  ])
  deepStrictEqual(read(hex ? 's19' : 'hex', readFileSync(output)), expected)
}
function span(address, values) {
  return Object.fromEntries(values.map((v, i) => [address + i, v]))
}
try {
  for (const [label, schema] of [
    ['E4', plain],
    ['A2L.01', bundle.data],
  ]) {
    const raw = readImage(schema, decode(fixture('values.hex'), 'hex'))
    const cdf = read('cdfx', await cdfDocument(schema, 'ECM', raw, {}))
    deepStrictEqual(cdf.objects.Torque.values, [
      [10, 20, 30],
      [40, 300, 60],
    ])
    deepStrictEqual(cdf.objects.Speed.values, [1000, 1500, 2000])
    deepStrictEqual(cdf.objects.Mode.values, ['Drive'])
    deepStrictEqual(cdf.objects.Band.values, ['Hot'])
    const expected = {
      ...span(65534, [0, 10, 0, 20, 0, 30, 0, 40, 1, 44, 0, 60]),
      ...span(65552, [100, 0, 150, 0, 200, 0]),
      ...span(65568, [1, 22]),
    }
    const addressed = {}
    for (const [key, value] of Object.entries(cdf.raw)) {
      const address = cdf.address[key]
      if (key.startsWith('Torque['))
        Object.assign(addressed, span(address, [value >> 8, value & 255]))
      else if (key.startsWith('Speed['))
        Object.assign(addressed, span(address, [value & 255, value >> 8]))
      else addressed[address] = value
    }
    deepStrictEqual(addressed, expected)
    for (const fmt of ['hex', 's19']) {
      verify(fmt, encode(schema, raw, fmt), expected)
      const source = fixture('bench.' + fmt)
      verify(fmt, source, span(65533, [171, 255, 238, 17, 34, 205]))
      const copy = patchImage(source, fmt, schema, raw, ['Torque[0]', 'Torque[1]'], true)
      verify(fmt, copy.text, span(65533, [171, 0, 10, 0, 20, 205]))
      console.log(
        label +
          ' ' +
          fmt +
          ' · 20 calibration bytes and 6 original/patched bytes match at their exact addresses',
      )
    }
  }

  // This storage plan is fixed independently of the TypeScript layout parser.
  // X starts at 0xFFF8, Y at 0xFFFE and FNC_VALUES at the next 64 KiB bank.
  const std = (file) =>
    readFileSync(new URL('../examples/a2l-std/' + file, import.meta.url), 'utf8')
  const s = parseA2L(std('torque.a2l'))
  const axes = [0, 100, 0, 150, 0, 200, 236, 30]
  const grid = [0, 10, 0, 20, 0, 30, 0, 40, 1, 44, 0, 60]
  const expected = span(0xfff8, [...axes, ...grid])
  const cells = [
    ['Torque.X[0]', 0xfff8, 100],
    ['Torque.X[1]', 0xfffa, 150],
    ['Torque.X[2]', 0xfffc, 200],
    ['Torque.Y[0]', 0xfffe, -20],
    ['Torque.Y[1]', 0xffff, 30],
    ['Torque[0]', 0x10000, 10],
    ['Torque[1]', 0x10002, 20],
    ['Torque[2]', 0x10004, 30],
    ['Torque[3]', 0x10006, 40],
    ['Torque[4]', 0x10008, 300],
    ['Torque[5]', 0x1000a, 60],
  ]
  for (const fmt of ['hex', 's19']) {
    const source = std('torque.' + fmt)
    verify(fmt, source, expected)
    const raw = readImage(s, decode(source, fmt))
    const result = read('cdfx', await cdfDocument(s, 'ECU', raw, {}))
    deepStrictEqual(result.address, Object.fromEntries(cells.map(([k, a]) => [k, a])))
    deepStrictEqual(result.raw, Object.fromEntries(cells.map(([k, , v]) => [k, v])))
    deepStrictEqual(result.objects, {
      Torque: {
        dimensions: [3, 2],
        unit: 'Nm',
        values: [
          [10, 20, 30],
          [40, 300, 60],
        ],
        axes: [
          [1000, 1500, 2000],
          [-20, 30],
        ],
      },
    })
    verify(fmt, encode(s, raw, fmt), expected)
    const original = std('original.' + fmt)
    const before = span(0xfff7, [0xab, ...axes, ...grid, 0xcd])
    verify(fmt, original, before)
    const next = { ...raw, 'Torque.X[1]': 165, 'Torque[4]': 520 }
    const copy = patchImage(original, fmt, s, next, ['Torque.X[1]', 'Torque[4]'], true)
    deepStrictEqual(copy.changed, 3)
    verify(fmt, copy.text, { ...before, [0xfffb]: 165, [0x10008]: 2, [0x10009]: 8 })
    console.log(
      'A2L.02 ' +
        fmt +
        ' · 11 addresses, inline CDFX axes, 20 calibration bytes, 3 changed and 19 preserved bytes match',
    )
  }

  // A2L.03. Distinct neighbour bits in the input and target catch an accidental
  // copy of the complete calibration word. Constants are hand-derived test vectors.
  const mask = (file) =>
    readFileSync(new URL('../examples/a2l-mask/' + file, import.meta.url), 'utf8')
  const flags = parseA2L(mask('flags.a2l'))
  for (const fmt of ['hex', 's19']) {
    const sample = mask('flags.' + fmt),
      target = mask('original.' + fmt)
    verify(fmt, sample, span(0x1234, [0xa6, 0x5b]))
    verify(fmt, target, span(0x1233, [0xab, 0xc6, 0x5a, 0xcd]))
    const { patch, reserved } = readParameterImage(flags, decode(sample, fmt))
    deepStrictEqual(patch, { FanDuty: 3, HeatLevel: 6 })
    deepStrictEqual(reserved, { FanDuty: '0xA043' })
    const physical = read('cdfx', await cdfDocument(flags, 'ECU', patch, {}))
    deepStrictEqual(physical.address, { FanDuty: 0x1234, HeatLevel: 0x1234 })
    deepStrictEqual(physical.raw, patch)
    deepStrictEqual(physical.objects, {
      FanDuty: { unit: '%', dimensions: [], values: [30], axes: [] },
      HeatLevel: { unit: '', dimensions: [], values: [6], axes: [] },
    })
    verify(fmt, encode(flags, patch, fmt, reserved), span(0x1234, [0xa6, 0x5b]))
    const changed = { FanDuty: 5, HeatLevel: 2 }
    verify(fmt, encode(flags, changed, fmt, reserved), span(0x1234, [0xa2, 0x6b]))
    deepStrictEqual(patchImage(target, fmt, flags, patch, Object.keys(patch), true).text, target)
    for (const [keys, hi, lo] of [
      [['FanDuty'], 0xc6, 0x6a],
      [['HeatLevel'], 0xc2, 0x5a],
      [['HeatLevel', 'FanDuty'], 0xc2, 0x6a],
    ]) {
      const copy = patchImage(target, fmt, flags, changed, keys, true)
      deepStrictEqual(copy.changed, keys.length)
      verify(fmt, copy.text, span(0x1233, [0xab, hi, lo, 0xcd]))
    }
    console.log(
      'A2L.03 ' +
        fmt +
        ' · shared address, two fields, CDFX, 10 reserved bits, individual and joint patch match',
    )
  }

  // Hand-derived A2L.04 addresses. Neither the layout nor its count is used
  // to generate these expectations. Read XML and transcode images externally.
  const layoutFile = (name) =>
    readFileSync(new URL('../examples/a2l-dynamic/' + name, import.meta.url), 'utf8')
  for (const [name, bytes, x, fn, count] of [
    ['short', span(0x2000, [2, 165, 3, 232, 7, 208, 182, 199, 0, 100, 0, 200]), 0x2002, 0x2008, 2],
    [
      'long',
      span(0x2000, [3, 165, 3, 232, 7, 208, 11, 184, 182, 199, 0, 100, 0, 200, 1, 44]),
      0x2002,
      0x200a,
      3,
    ],
    [
      'indirect',
      {
        ...span(0x2000, [3, 165, 64, 32, 182, 199, 216, 233, 128, 32, 0, 0]),
        ...span(0x2040, [232, 3, 208, 7, 184, 11]),
        ...span(0x2080, [100, 0, 200, 0, 44, 1]),
      },
      0x2040,
      0x2080,
      3,
    ],
  ]) {
    const pointer = name === 'indirect'
    const a2l = layoutFile(pointer ? 'indirect.a2l' : 'curve.a2l')
    for (const fmt of ['hex', 's19']) {
      const original = layoutFile(name + '.' + fmt)
      verify(fmt, original, bytes)
      const image = decode(original, fmt),
        schema = parseA2L(a2l, image)
      const raw = readImage(schema, image)
      const xml = read('cdfx', await cdfDocument(schema, 'ECU', raw, {}))
      const expected = {}
      for (let i = 0; i < count; i++) {
        expected['Torque.X[' + i + ']'] = x + 2 * i
        expected['Torque[' + i + ']'] = fn + 2 * i
      }
      deepStrictEqual(xml.address, expected)
      deepStrictEqual(xml.objects.Torque, {
        dimensions: [count],
        unit: 'Nm',
        values: [100, 200, 300].slice(0, count),
        axes: [[1000, 2000, 3000].slice(0, count)],
      })
      verify(fmt, encode(schema, raw, fmt), bytes)
      const edited = { ...raw, 'Torque[1]': 520 }
      const change = span(fn + 2, pointer ? [8, 2] : [2, 8])
      verify(fmt, encode(schema, edited, fmt), { ...bytes, ...change })
      const before = { ...bytes, 8191: 171, 8193: 86, 8448: 205 }
      const target = serializeImage(
        { bytes: new Map(Object.entries(before).map(([k, v]) => [Number(k), v])) },
        fmt,
      )
      verify(fmt, target, before)
      const copy = patchImage(target, fmt, schema, edited, ['Torque[1]'], true)
      deepStrictEqual(copy.changed, 2)
      verify(fmt, copy.text, { ...before, ...change })
      image.bytes.set(pointer ? 0x2008 : 0x2000, pointer ? 0x90 : 1)
      throws(
        () => patchImage(serializeImage(image, fmt), fmt, schema, edited, ['Torque[1]'], true),
        /LAYOUT_MISMATCH/,
      )
      console.log(
        'A2L.04 ' +
          fmt +
          ' ' +
          name +
          ' · CDFX, addresses, export and patch match, displaced target rejected',
      )
    }
  }

  // Independent decimal reference, with no expression text or inputs from the adapter.
  const oracle = JSON.parse(
    execFileSync(
      'python3',
      [
        '-c',
        `
from decimal import Decimal
import json
flow=[Decimal(i)**2/100 for i in range(256)]
coolant=[Decimal(i)/4-40 for i in range(761)]
assert all((q*100).sqrt()==i for i,q in enumerate(flow))
assert all((c+40)*4==i for i,c in enumerate(coolant))
print(json.dumps(dict(PumpFlow=flow,Coolant=coolant),default=float))
`,
      ],
      { encoding: 'utf8' },
    ),
  )
  const pumpFile = (name) =>
    readFileSync(new URL('../examples/a2l-formula/' + name, import.meta.url), 'utf8')
  const pump = parseA2L(pumpFile('pump.a2l'))
  for (const [key, expected] of Object.entries(oracle)) {
    const d = pump.params[key]
    expected.forEach((value, i) => {
      deepStrictEqual(physical(d, i), value)
      deepStrictEqual(formulaRaw(d, value), i)
    })
  }
  throws(() => formulaRaw(pump.params.PumpFlow, 144.001), /FORMULA_INVERSE/)
  for (const fmt of ['hex', 's19']) {
    const text = pumpFile('pump.' + fmt)
    verify(fmt, text, span(0x3000, [120, 1, 64]))
    const image = decode(text, fmt)
    const raw = readImage(pump, image)
    deepStrictEqual(raw, { PumpFlow: 120, Coolant: 320 })
    const xml = read('cdfx', await cdfDocument(pump, 'ECU', raw, {}))
    deepStrictEqual(xml.address, { PumpFlow: 0x3000, Coolant: 0x3001 })
    deepStrictEqual(xml.raw, raw)
    deepStrictEqual(xml.objects, {
      PumpFlow: { dimensions: [], unit: 'l/h', values: [144], axes: [] },
      Coolant: { dimensions: [], unit: '°C', values: [40], axes: [] },
    })
    const edited = { ...raw, PumpFlow: formulaRaw(pump.params.PumpFlow, 225) }
    verify(fmt, encode(pump, edited, fmt), span(0x3000, [150, 1, 64]))
    image.bytes.set(0x2fff, 171).set(0x3002, 45).set(0x3003, 205)
    const target = serializeImage(image, fmt)
    verify(fmt, target, span(0x2fff, [171, 120, 1, 45, 205]))
    const copy = patchImage(target, fmt, pump, edited, ['PumpFlow'], true)
    deepStrictEqual(copy.changed, 1)
    verify(fmt, copy.text, span(0x2fff, [171, 150, 1, 45, 205]))
    console.log(
      'A2L.05 ' +
        fmt +
        ' · 1017 Decimal reference values, CDFX, addresses, export and single-byte patch match',
    )
  }

  // The independent reader and GNU objcopy must preserve all 48 original
  // bytes. Read the expected cells from their fixed positions, without A2L.
  const {
    module: { partialImage },
  } = await runnerImport('./src/partial-image.ts', options)
  const full = (ext) =>
    readFileSync(new URL('../examples/partial-image/orion.' + ext, import.meta.url))
  const original = read('hex', full('hex'))
  const slice = (start, size) =>
    Buffer.from(Array.from({ length: size }, (_, i) => original[start + i]))
  const fullImageCells = [
    ['IdleSpeed', 0xfff2, slice(0xfff2, 2).readUInt16LE(), 1],
    ...Array.from({ length: 6 }, (_, i) => [
      'Torque[' + i + ']',
      0x10000 + i * 2,
      slice(0x10000 + i * 2, 2).readUInt16BE(),
      1,
    ]),
    ...Array.from({ length: 3 }, (_, i) => [
      'Torque.X[' + i + ']',
      0xfff8 + i * 2,
      slice(0xfff8 + i * 2, 2).readUInt16BE(),
      10,
    ]),
    ['Torque.Y[0]', 0xfffe, slice(0xfffe, 1).readInt8(), 1],
    ['Torque.Y[1]', 0xffff, slice(0xffff, 1).readInt8(), 1],
    ['FanDuty', 0x10010, (original[0x10011] >> 3) & 7, 10],
    ['HeatLevel', 0x10010, original[0x10010] & 7, 1],
  ].map(([key, at, raw, factor]) => [key, at, raw, raw * factor])
  deepStrictEqual(Object.keys(original).length, 48)
  deepStrictEqual(slice(0xff08, 9).toString('latin1'), 'ORION-W2\0')
  let reference
  for (const fmt of ['hex', 's19', 'bin']) {
    const binary = fmt === 'bin'
    deepStrictEqual(read(binary ? 'orion-bin' : fmt, full(fmt)), original)
    if (!binary) verify(fmt, full(fmt), original)
    const result = await partialImage({
      a2l: new File([full('a2l')], 'orion.a2l'),
      image: new File([full(fmt)], 'orion.' + fmt),
      map: new File([full(binary ? 'bin.map.json' : 'map.json')], 'orion.map.json'),
      confirmation: {
        target: 'ORION-W2',
        base: '0xFF00',
        mapSha256: binary
          ? '485c5e13ab3ab0b9d87cc0515210526f31eb2aa2246b18507c3dcd5892d55db4'
          : 'a710e633378794bb79b4f590b6cb298348dfc364250038afe69b24368920be77',
      },
    })
    deepStrictEqual(
      result.cells.map((c) => [c.key, c.addr, c.raw, c.value]),
      fullImageCells,
    )
    deepStrictEqual(
      result.segments.map((s) => [s.start, s.length, s.parameter, s.foreign, s.gap]),
      [
        [0xff00, 64, 0, 16, 48],
        [0xfff0, 48, 24, 8, 16],
      ],
    )
    reference ??= result
    deepStrictEqual(result.segments, reference.segments)
    deepStrictEqual(result.cells, reference.cells)
    if (binary) {
      const assigned = {}
      const file = full('bin')
      for (const { offset, start, length } of result.fileRanges)
        Object.assign(assigned, span(start, Array.from(file.subarray(offset, offset + length))))
      deepStrictEqual(assigned, original)
    }
    console.log(
      result.profile +
        ' ' +
        fmt +
        ' · 48 bytes, 14 cells, shared word, EPK and both segment balances match',
    )
  }
} finally {
  rmSync(dir, { recursive: true, force: true })
}
