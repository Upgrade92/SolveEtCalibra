// Independent address check for the public E4 fixtures. Never reads a customer file.
import { deepStrictEqual } from 'node:assert'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runnerImport } from 'vite'

const fixture = (name) => readFileSync(new URL('../examples/e4/' + name, import.meta.url), 'utf8')
const options = { configFile: false, envFile: false, logLevel: 'silent' }
const {
  module: { parseA2L, readImage, encode, decode },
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
} finally {
  rmSync(dir, { recursive: true, force: true })
}
