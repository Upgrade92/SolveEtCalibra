import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { z } from 'zod'
import {
  inspectReadback,
  readToolReadback,
  type Inputs,
  planSchema,
  receiptSchema,
  captureSchema,
  maxBytes,
} from '../contracts/e7/tool-readback'
import { parseA2L, decode, readImage, encode as encodeImage } from '../src/formats'
import { cdfDocument } from '../src/cdf'

const dir = 'examples/e7/readback/'
function files(swap = false): Inputs {
  const part = (name: string) => readFileSync(dir + name)
  return [
    part('plan.sha256'),
    part('plan.json'),
    readFileSync('examples/a2l-std/torque.a2l'),
    readFileSync('examples/a2l-std/torque.hex'),
    part('transfer.cdfx'),
    part(swap ? 'swapped.receipt.json' : 'receipt.json'),
    part(swap ? 'swapped.capture.json' : 'capture.json'),
  ]
}
const hash = (data: Uint8Array) => createHash('sha256').update(data).digest('hex')

describe('E7.1a · separate target readback, original transfer and a pinned test scope', () => {
  it('matches every map cell and both embedded axes without granting field acceptance', async () => {
    const input = files()
    const { report, rows } = await inspectReadback(...input)
    expect(report).toMatchObject({
      ok: true,
      fieldAcceptance: 'open',
      checked: 11,
      total: 11,
      hashes: {
        plan: hash(input[1]),
        a2l: hash(input[2]),
        image: hash(input[3]),
        handoff: hash(input[4]),
        receipt: hash(input[5]),
        capture: hash(input[6]),
      },
    })
    expect(rows.find((r) => r.key === 'Torque[4]')?.expected).toMatchObject({
      raw: '300',
      physical: '300',
      address: 0x10008,
      unit: 'Nm',
      axes: [
        { input: 'Engine', value: '1500', unit: 'rpm' },
        { input: 'Air', value: '30', unit: '°C' },
      ],
    })
    expect(await readToolReadback(...input)).toEqual(report)
  })
  it('rejects swapped axes even with the same 300 Nm and a matching new capture hash', async () => {
    const { report, rows } = await inspectReadback(...files(true))
    expect(report).toMatchObject({
      ok: false,
      fieldAcceptance: 'open',
      checked: 10,
      total: 11,
      issue: { code: 'AXES', field: 'axes' },
    })
    expect(rows.filter((r) => r.issue).map((r) => [r.key, r.observed?.raw])).toEqual([
      ['Torque[4]', '300'],
    ])
  })
})

const text = (data: Uint8Array) => new TextDecoder().decode(data)
const bytes = (s: string) => new TextEncoder().encode(s)
const encode = (value: unknown) => bytes(JSON.stringify(value))
const data = (input: Inputs) => ({
  plan: planSchema.parse(JSON.parse(text(input[1]))),
  receipt: receiptSchema.parse(JSON.parse(text(input[5]))),
  capture: captureSchema.parse(JSON.parse(text(input[6]))),
})
function replaceCapture(input: Inputs, capture: Uint8Array) {
  const receipt = data(input).receipt
  input[6] = capture
  input[5] = encode({ ...receipt, captureSha256: hash(capture) })
  return input
}
function observe(change: (doc: ReturnType<typeof data>['capture']['values']) => void) {
  const input = files(),
    { capture } = data(input)
  change(capture.values)
  return readToolReadback(...replaceCapture(input, encode(capture)))
}
// Simulate a different experiment, with an independent, newly fixed plan.
// Even then, bad originals and incoherent mappings must fail.
function bind(input: Inputs, { plan, receipt, capture } = data(input)) {
  input[1] = encode({
    ...plan,
    a2lSha256: hash(input[2]),
    imageSha256: hash(input[3]),
    handoffSha256: hash(input[4]),
  })
  input[0] = bytes(hash(input[1]))
  input[6] = encode({ ...capture, run: plan.run, planSha256: hash(input[1]) })
  input[5] = encode({
    ...receipt,
    planSha256: hash(input[1]),
    handoffSha256: hash(input[4]),
    captureSha256: hash(input[6]),
  })
  return input
}
describe('E7.1a · original files, receipt and approved scope', () => {
  it('publishes the three versioned envelopes used by the reader', () => {
    for (const [name, schema] of Object.entries({
      plan: planSchema,
      receipt: receiptSchema,
      capture: captureSchema,
    }))
      expect(z.toJSONSchema(schema)).toEqual(
        JSON.parse(readFileSync('contracts/e7/readback-' + name + '.schema.json', 'utf8')),
      )
  })
  it.each(['plan', 'a2l', 'image', 'handoff', 'capture'] as const)(
    'rejects byte changes to %s before inspecting a single cell',
    async (part) => {
      const input = files()
      const i = { plan: 1, a2l: 2, image: 3, handoff: 4, capture: 6 }[part]
      input[i] = bytes(text(input[i]!) + ' ')
      expect(await readToolReadback(...input)).toMatchObject({
        ok: false,
        checked: 0,
        issue: { code: part === 'plan' ? 'PIN' : part === 'capture' ? 'BINDING' : 'ORIGINAL' },
      })
    },
  )
  it.each([
    'module',
    'xcu',
    'scope',
    'run',
    'project',
    'planSha256',
    'handoffSha256',
    'captureSha256',
  ] as const)('pins %s in the receipt', async (k) => {
    const input = files(),
      { receipt } = data(input)
    input[5] = encode({ ...receipt, [k]: k.endsWith('Sha256') ? 'a'.repeat(64) : 'OTHER' })
    expect((await readToolReadback(...input)).issue?.code).toBe('BINDING')
  })
  it.each([{ version: '1.0.1' }, { configuration: 'BigEndian.2' }, { name: 'CANape' }])(
    'binds the tool release and configuration %o',
    async (change) => {
      const input = files(),
        { receipt } = data(input)
      input[5] = encode({ ...receipt, tool: { ...receipt.tool, ...change } })
      expect((await readToolReadback(...input)).issue).toEqual({ code: 'BINDING', field: 'tool' })
    },
  )
  it.each([
    { readBy: 'lab-a' },
    { readAt: '2026-12-29T08:00:00Z' },
    { readAt: '2026-12-28T07:00:00Z' },
    { readAt: '2026-02-29T08:00:00Z' },
    { method: 'sec-data' },
    { format: 'v2' },
    { readBy: undefined },
    { approved: true },
  ])('requires a separate, later observation and a strict receipt %o', async (change) => {
    const input = files(),
      { receipt } = data(input)
    input[5] = encode({ ...receipt, ...change })
    expect((await readToolReadback(...input)).issue?.code).toBe('RECEIPT')
  })
  it('does not trust changes to both the receipt and plan without the original pin', async () => {
    const input = files(),
      pin = input[0],
      docs = data(input)
    docs.plan.tool.version = docs.receipt.tool.version = '3.7'
    bind(input, docs)
    input[0] = pin
    expect((await readToolReadback(...input)).issue?.code).toBe('PIN')
  })
  it('requires a concrete release and a nonempty scope', async () => {
    for (const version of ['', 'latest', '*', '11.x', ' 1.0', '1.2\n']) {
      const input = files(),
        docs = data(input)
      docs.plan.tool.version = docs.receipt.tool.version = version
      expect((await readToolReadback(...bind(input, docs))).issue?.code).toBe('INPUT')
    }
    const input = files(),
      docs = data(input)
    docs.plan.cells = []
    expect((await readToolReadback(...bind(input, docs))).issue?.code).toBe('INPUT')
  })
  it.each(['short', 'alias', 'duplicate', 'extra', 'missingAxis'] as const)(
    'stops a %s plan even when the response cooperates',
    async (kind) => {
      const input = files(),
        docs = data(input),
        cells = docs.plan.cells
      if (kind === 'short') cells.pop()
      if (kind === 'alias') cells[0]!.target = cells[1]!.target
      if (kind === 'duplicate') cells[0] = cells[1]!
      if (kind === 'extra') cells.push({ ...cells[0]!, key: 'Alien' })
      if (kind === 'missingAxis') {
        cells.shift()
        docs.capture.values.pop()
      }
      expect((await readToolReadback(...bind(input, docs))).issue?.code).toBe('SCOPE')
    },
  )
  it('checks the actual CDFX XML and metadata even after changing every hash', async () => {
    for (const [from, to] of [
      ['<V>300</V>', '<V>301</V>'],
      ['Cold start', 'Other note'],
      ['critical', 'checked'],
      ['"raw":300', '"raw":301'],
    ]) {
      const input = files(),
        before = text(input[4])
      input[4] = bytes(before.replace(from!, to!))
      expect(text(input[4])).not.toBe(before)
      expect((await readToolReadback(...bind(input))).issue?.code).toBe('HANDOFF')
    }
  })
  it('does not let matching file hashes substitute for a valid module and parameter image', async () => {
    for (const i of [2, 3]) {
      const input = files()
      input[i] = bytes('Other input')
      expect((await readToolReadback(...bind(input))).issue?.code).toBe('SOURCE')
    }
    const input = files(),
      docs = data(input)
    docs.plan.module = docs.receipt.module = 'TCU'
    expect((await readToolReadback(...bind(input, docs))).issue?.code).toBe('SOURCE')
  })
  it('reads a different project and module in a second file set, independent of fixture names', async () => {
    const input = files(),
      docs = data(input)
    docs.plan.project = docs.receipt.project = 'Opal'
    docs.plan.module = docs.receipt.module = 'CTRL'
    docs.plan.xcu = docs.receipt.xcu = 'PWM_82'
    docs.plan.tool = docs.receipt.tool = { name: 'INCA', version: '8.1.2', configuration: 'Lab.2' }
    input[2] = bytes(text(input[2]).replace('MODULE ECU', 'MODULE CTRL'))
    const s = parseA2L(text(input[2])),
      raw = readImage(s, decode(text(input[3]), 'hex'))
    const meta = Object.fromEntries(
      docs.plan.cells.map((c) => [c.key, { label: c.quality, attributes: c.attributes }]),
    )
    input[4] = bytes(await cdfDocument(s, 'PWM_82', raw, meta))
    expect(await readToolReadback(...bind(input, docs))).toMatchObject({
      ok: true,
      checked: 11,
      fieldAcceptance: 'open',
    })
  })
})

describe('E7.1a · raw codes, coordinates and required metadata', () => {
  it.each([
    [{ raw: '301' }, 'RAW'],
    [{ raw: '300.00000000000000001' }, 'RAW'],
    [{ raw: undefined }, 'RAW'],
    [{ raw: null }, 'RAW'],
    [{ address: 0x10006 }, 'ADDRESS'],
    [{ target: 'SHIFTED' }, 'MAPPING'],
    [{ physical: '301' }, 'PHYSICAL'],
    [{ unit: 'Nmm' }, 'UNIT'],
    [{ quality: 'draft' }, 'QUALITY'],
    [{ attributes: { Comment: 'Cold start' } }, 'METADATA'],
    [{ attributes: { Comment: 'check', Process: 'RB-17' } }, 'METADATA'],
    [{ indices: [0, 1] }, 'AXES'],
    [{ axes: [] }, 'AXES'],
    [{ address: undefined }, 'INPUT'],
    [{ quality: undefined }, 'INPUT'],
    [{ axes: undefined }, 'INPUT'],
    [{ extra: true }, 'INPUT'],
  ] as const)('compares %o independently (%s)', async (patch, code) => {
    const report = await observe((rows) =>
      Object.assign(
        rows.find((r) => r.key === 'Torque[4]')!,
        patch,
      ),
    )
    expect(report).toMatchObject({ ok: false, issue: { code } })
  })
  it('counts multiple failed cells and distinguishes a missing, duplicated or additional reading', async () => {
    expect(
      await observe((v) => {
        v[0]!.unit = 'missing'
        v[1]!.raw = '400'
      }),
    ).toMatchObject({ ok: false, checked: 9, total: 11 })
    expect((await observe((v) => v.pop())).issue?.code).toBe('MISSING')
    expect((await observe((v) => v.push(v[1]!))).issue?.code).toBe('DUPLICATE')
    expect((await observe((v) => (v[1]!.target = v[0]!.target))).issue?.field).toBe('target')
    expect((await observe((v) => v.push({ ...v[1]!, key: 'Alien' }))).issue?.code).toBe('EXTRA')
    expect((await observe((v) => v.reverse())).ok).toBe(true)
  })
  it('detects an old operating point at 300 Nm after a change from 1500 to 1650 rpm in S19', async () => {
    const input = files(),
      docs = data(input),
      s = parseA2L(text(input[2]))
    const raw = readImage(s, decode(text(input[3]), 'hex'))
    raw['Torque.X[1]'] = 165
    input[3] = bytes(encodeImage(s, raw, 's19'))
    docs.plan.imageFormat = 's19'
    const meta = Object.fromEntries(
      docs.plan.cells.map((c) => [c.key, { label: c.quality, attributes: c.attributes }]),
    )
    input[4] = bytes(await cdfDocument(s, docs.plan.xcu, raw, meta))
    const { rows, report } = await inspectReadback(...bind(input, docs))
    expect(report.checked).toBe(8)
    expect(rows.filter((r) => r.issue).map((r) => [r.key, r.issue?.code])).toEqual([
      ['Torque.X[1]', 'RAW'],
      ['Torque[1]', 'AXES'],
      ['Torque[4]', 'AXES'],
    ])
    for (const c of docs.capture.values) {
      if (c.key === 'Torque.X[1]') {
        c.raw = '165'
        c.physical = '1650'
      }
      if (c.axes[0]?.ref === 'Torque.X[1]') c.axes[0].value = '1650'
    }
    expect((await readToolReadback(...bind(input, docs))).ok).toBe(true)
  })
  it('rejects original bytes, sec-data instructions, extracted payloads and a wrapped copy', async () => {
    const xml = text(files()[4]),
      line = xml.split('\n')[1]!,
      proof = JSON.parse(line.slice(11, -2))
    for (const echo of [bytes(xml), bytes(line), encode(proof), encode({ 'sec-data': proof })]) {
      expect((await readToolReadback(...replaceCapture(files(), echo))).issue?.code).toBe('ECHO')
    }
    const input = files(),
      capture = data(input).capture
    expect(
      (await readToolReadback(...replaceCapture(input, encode({ ...capture, 'sec-data': proof }))))
        .ok,
    ).toBe(false)
  })
  it('refuses duplicate JSON properties, fractional addresses, unknown versions and missing evidence', async () => {
    const body = text(files()[6])
    for (const alt of [
      body.replace('"raw":', '"r\\u0061w":"0","raw":'),
      body.replace('65544', '65544.00000000001'),
      body.replace('values/1', 'values/2'),
    ]) {
      expect(alt).not.toBe(body)
      expect((await readToolReadback(...replaceCapture(files(), bytes(alt)))).issue?.code).toBe(
        'INPUT',
      )
    }
    for (let i = 0; i < 7; i++)
      for (const invalid of [
        new Uint8Array(),
        new Uint8Array(maxBytes + 1),
        new Uint8Array([0xff]),
      ]) {
        const input = files()
        input[i] = invalid
        expect((await readToolReadback(...input)).ok).toBe(false)
      }
  })
  it('captures immutable input bytes before asynchronous work', async () => {
    const input = files()
    const first = readToolReadback(...input)
    input[6].fill(0)
    expect((await first).ok).toBe(true)
    expect((await readToolReadback(...input)).ok).toBe(false)
  })
  it('checks a file pair with the CLI and keeps the result free of contents and paths', async () => {
    const base = [
      dir + 'plan.sha256',
      dir + 'plan.json',
      'examples/a2l-std/torque.a2l',
      'examples/a2l-std/torque.hex',
      dir + 'transfer.cdfx',
    ]
    for (const [which, status] of [
      ['', 0],
      ['swapped.', 2],
      ['absent.', 1],
    ] as const) {
      const result = spawnSync(
        process.execPath,
        [
          'scripts/check-readback.mjs',
          ...base,
          dir + which + 'receipt.json',
          dir + which + 'capture.json',
        ],
        { encoding: 'utf8' },
      )
      expect(result.status, result.stderr).toBe(status)
      expect(result.stdout + result.stderr).not.toMatch(
        /RB-17|Torque|Boreal|Cold start|\.json|examples|LAB-B/,
      )
      const report = JSON.parse(result.stdout)
      expect(report.version).toBe(1)
      if (status !== 1)
        expect(report).toEqual({ version: 1, ...(await readToolReadback(...files(status === 2))) })
    }
  }, 20000)
})

describe('E7.1a · independent controls', () => {
  it('does not reassign the same readings to a later trial with a new receipt', async () => {
    const input = files(),
      previous = input[6],
      docs = data(input)
    docs.plan.run = docs.receipt.run = 'RB-18'
    bind(input, docs)
    expect((await readToolReadback(...replaceCapture(input, previous))).issue).toEqual({
      code: 'BINDING',
      field: 'capture',
    })
    const next = files(),
      old = next[6],
      other = data(next)
    other.plan.tool.version = other.receipt.tool.version = '1.0.1'
    bind(next, other)
    expect((await readToolReadback(...replaceCapture(next, old))).issue?.code).toBe('BINDING')
  })
  it('checks the selected module in an original multi-module A2L and binds even the unselected bytes', async () => {
    const input = files()
    input[2] = bytes(
      text(input[2]).replace('/end PROJECT', '/begin MODULE AUX "" /end MODULE /end PROJECT'),
    )
    // Rebuild the CDFX for the selected module, including the whitespace between blocks.
    const expected = text(input[2]).replace('/begin MODULE AUX "" /end MODULE', '')
    const s = parseA2L(expected)
    const raw = readImage(s, decode(text(input[3]), 'hex'))
    const docs = data(input)
    const meta = Object.fromEntries(
      docs.plan.cells.map((c) => [c.key, { label: c.quality, attributes: c.attributes }]),
    )
    input[4] = bytes(await cdfDocument(s, 'ECM_01', raw, meta))
    expect(await readToolReadback(...bind(input, docs))).toMatchObject({ ok: true, checked: 11 })
    input[2] = bytes(text(input[2]).replace('MODULE AUX', 'MODULE AUX2'))
    expect((await readToolReadback(...input)).issue?.code).toBe('ORIGINAL')
  })
  it('keeps the code mandatory for a verbal range even if both readings say Hot', async () => {
    const input = files(),
      docs = data(input)
    const source = `/begin PROJECT Thermal ""
/begin MODULE ECU ""
/begin RECORD_LAYOUT Byte FNC_VALUES 1 SBYTE ROW_DIR DIRECT /end RECORD_LAYOUT
/begin COMPU_METHOD Range "" TAB_VERB "%4.0" "" COMPU_TAB_REF Rng /end COMPU_METHOD
/begin COMPU_VTAB_RANGE Rng "" 1 21 30 "Hot" DEFAULT_VALUE "Other" /end COMPU_VTAB_RANGE
/begin CHARACTERISTIC Band "Range" VALUE 0x100 Byte 0 Range 0 127 /end CHARACTERISTIC
/end MODULE /end PROJECT`
    const s = parseA2L(source),
      raw = { Band: 22 }
    input[2] = bytes(source)
    input[3] = bytes(encodeImage(s, raw, 'hex'))
    input[4] = bytes(
      await cdfDocument(s, 'ECM_01', raw, { Band: { label: 'checked', attributes: {} } }),
    )
    const m = { key: 'Band', target: 'BAND', quality: 'checked' as const, attributes: {} }
    docs.plan.scope = docs.receipt.scope = 'Band.1'
    docs.plan.cells = [m]
    const observed = {
      ...m,
      address: 256,
      unit: '',
      raw: '22',
      physical: 'Hot',
      indices: [],
      axes: [],
    }
    docs.capture.values = [observed]
    expect((await readToolReadback(...bind(input, docs))).ok).toBe(true)
    observed.raw = '23'
    expect((await readToolReadback(...bind(input, docs))).issue?.code).toBe('RAW')
    Reflect.deleteProperty(observed, 'raw')
    expect((await readToolReadback(...bind(input, docs))).issue?.code).toBe('RAW')
  })
  it('reconciles the reports with a Python reader of the HEX bytes and public XML values', async () => {
    const reports = await Promise.all([
      readToolReadback(...files()),
      readToolReadback(...files(true)),
    ])
    const check = spawnSync('python3', ['scripts/check-readback.py', '--stdin'], {
      input: JSON.stringify(reports),
      encoding: 'utf8',
    })
    expect(check.status, check.stderr).toBe(0)
    expect(check.stdout).toContain("10 of 11 match ['Torque[4]']")
  })
})
