import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import init from 'sql.js'
import {
  parseA2L,
  physical,
  formulaRaw,
  serializeA2L,
  decode,
  encode,
  readImage,
  serializeImage,
  packValue,
  coordinates,
} from '../src/formats'
import { compileFormula, evaluateFormula, formulaLock } from '../src/formula'
import {
  canWrite,
  empty,
  head,
  inspect,
  replay,
  schema,
  tip,
  prepareIncludes,
  values,
  diff,
} from '../src/core'
import { fromJSON, toJSON, fromDB, toDB } from '../src/database'
import { buildComparison } from '../src/differences'
import { cdfDocument, readCDF } from '../src/cdf'
import { patchImage } from '../src/patch'
import { createSession } from '../src/session'
import type { Request, Replies } from '../src/protocol'
import { send, write, seed } from './fixture'

const sample = (name: string) => readFileSync('examples/a2l-formula/' + name, 'utf8')
const source = sample('pump.a2l')

describe('A2L.05 · explicit inverse and independent engineering values', () => {
  it('converts an offset in both directions and preserves the exact description', () => {
    const s = parseA2L(source),
      temp = s.params.Coolant!
    expect(serializeA2L(s)).toBe(source)
    expect(temp.unit).toBe('°C')
    for (const [code, c] of [
      [0, -40],
      [1, -39.75],
      [160, 0],
      [320, 40],
      [760, 150],
    ] as const) {
      expect(physical(temp, code)).toBe(c)
      expect(formulaRaw(temp, c)).toBe(code)
    }
    expect(physical(temp, 65535)).toBe(16343.75)
    expect(() => formulaRaw(temp, 16343.75)).toThrow('FORMULA_DOMAIN')
  })
  it('checks a nonlinear conversion without silently rounding a setpoint', () => {
    const p = parseA2L(source).params.PumpFlow!
    expect(p.unit).toBe('l/h')
    for (const [code, flow] of [
      [0, 0],
      [1, 0.01],
      [120, 144],
      [150, 225],
      [255, 650.25],
    ] as const) {
      expect(physical(p, code)).toBe(flow)
      expect(formulaRaw(p, flow)).toBe(code)
    }
    for (const flow of [-1, 0.005, 144.001, 651, Infinity, NaN])
      expect(() => formulaRaw(p, flow)).toThrow()
  })
})

const monitor = sample('monitor.a2l')
const input = sample('pump.hex')
const raw = { PumpFlow: 120, Coolant: 320 }
const v = 'Base'
const pair = (root: string) =>
  [root, 'pump.hex'].map((path) => ({ path, file: new File([sample(path)], path) }))
const expression = (forward: string, inverse: string, type = 'UBYTE') =>
  source
    .replace('X1 * X1 / 100', forward)
    .replace('sqrt(X1 * 100)', inverse)
    .replace('1 UBYTE', '1 ' + type)
const evalAt = (src: string, x: number) => evaluateFormula(compileFormula(src), x)
describe('A2L.05 · bounded arithmetic', () => {
  it.each([
    ['2 + X1 * 4 - 9 / 3', 3, 11],
    ['(2 + X) * (4 - 9 / 3)', 3, 5],
    ['-X1/2/3', 12, -2],
    ['X - 2 - 3', 10, 5],
    ['2*-(-X1 + .5)', 2, 3],
    ['1.25e+1 * X1 + 1E-2', 4, 50.01],
    ['sqrt(abs(X))', -9, 3],
    ['pow(X1, 2) / 4', 6, 9],
    ['pow(2, X1)', 3, 8],
    ['log10(X1)', 100, 2],
    ['log(exp(X1))', 2, 2],
    ['sin(X) + cos(X)', 0, 1],
    ['atan(tan(X))', 0, 0],
    ['acos(X1)+asin(X1)', 1, Math.PI / 2],
  ] as const)('evaluates %s separately from raw packing', (s, x, result) =>
    expect(evalAt(s, x)).toBeCloseTo(result, 12),
  )
  it.each([
    '',
    '42',
    'X2',
    'X1 X1',
    '2X1',
    'X1+',
    'X1,2',
    '1.2.3*X1',
    '1e*X',
    'X1 % 10',
    'X1 ^ 2',
    'X1 ** 2',
    'sqrt()',
    'sqrt(X1, 1)',
    'pow(X1)',
    'pow(X1,X1)',
    '(X1',
    'X1)',
    'X1[0]',
    'X1.foo',
    'X1=2',
    'X1?1:0',
    'this.X',
    'constructor(X)',
    'Math.sqrt(X1)',
    'sysc(PI) + X1',
    'X1; alert(1)',
    'X1/*hi*/+1',
    'globalThis',
    'fetch(X1)',
    'Infinity+X',
    'NaN*X',
    'X1\u0000',
  ])('rejects unsupported syntax %s', (expr) => {
    expect(() => compileFormula(expr)).toThrow('FORMULA_SYNTAX')
  })
  it.each([
    '1/ (X - 2)',
    'sqrt(X-3)',
    'log(2-X)',
    'acos(X)',
    'asin(X)',
    'pow(-2,X/4)',
    'exp(X*500)',
    '1e308 * X / 2',
    'X+1e999',
    'X * 1e-999',
    'X * 1.000000000000000000000001',
    'pow(X-2,0)',
  ])('rejects invalid intermediate values in %s', (expr) => {
    expect(() => evalAt(expr, 2)).toThrow('FORMULA_DOMAIN')
  })
  it('limits text, instructions, tokens and nesting before executing a formula', () => {
    for (const src of [
      ' '.repeat(256) + 'X',
      'X' + '+1'.repeat(32),
      'X' + '+1'.repeat(48),
      '('.repeat(17) + 'X' + ')'.repeat(17),
      '-'.repeat(17) + 'X',
      'abs('.repeat(17) + 'X' + ')'.repeat(17),
    ])
      expect(() => compileFormula(src)).toThrow('FORMULA_LIMIT')
    expect(evalAt('('.repeat(16) + 'X' + ')'.repeat(16), 1)).toBe(1)
  })
  it('caps module work and shares proofs per method and storage type', () => {
    const generate = (n: number, same: boolean) => {
      const blocks = Array.from(
        { length: n },
        (_, i) => `
       ${same ? '' : '/begin COMPU_METHOD T' + i + ' "" FORM "%3.1" "°C" /begin FORMULA "X * 0.25 - 40" FORMULA_INV "(X+40)*4" /end FORMULA /end COMPU_METHOD'}
       /begin CHARACTERISTIC T${i} "" VALUE ${0x4000 + i * 2} TempWord 0 ${same ? 'Celsius' : 'T' + i} -40 150 /end CHARACTERISTIC`,
      )
      return source.replace('/end MODULE', blocks.join('\n') + '\n/end MODULE')
    }
    expect(parseA2L(generate(32, true)).formulas?.total).toBe(34)
    expect(() => parseA2L(generate(20, false))).toThrow('FORMULA_LIMIT')
    expect(() => parseA2L(generate(255, false))).toThrow('FORMULA_LIMIT')
  })
})
describe('A2L.05 · reject ambiguous schemas before any revision', () => {
  it.each([
    ['FORM "%7.2"', 'LINEAR "%7.2"'],
    ['FORM "%7.2"', 'FORM COEFFS_LINEAR 1 0 "%7.2"'],
    ['FORMULA_INV "sqrt(X1 * 100)"', 'FORMULA_INV "X" FORMULA_INV "X"'],
    ['FORMULA_INV "sqrt(X1 * 100)"', '/begin FORMULA_INV "X" /end FORMULA_INV'],
    ['/end FORMULA', '/end FORMULA /begin FORMULA "X" /end FORMULA'],
    ['FORMULA_INV "sqrt(X1 * 100)"', 'FORMULA_INV X1'],
    ['"X1 * X1 / 100"', '"X1" "X1"'],
    ['"X1 * X1 / 100"', '"sqrt(X2)"'],
    ['/end MODULE', '/begin FORMULA "X" /end FORMULA /end MODULE'],
  ] as const)('checks the complete COMPU_METHOD block for %s → %s', (a, b) => {
    expect(source).toContain(a)
    expect(() => parseA2L(source.replace(a, b))).toThrow()
  })
  it('checks unused formula text too', () => {
    expect(() =>
      parseA2L(
        source.replace(
          '/end MODULE',
          '/begin COMPU_METHOD Hidden "" FORM "%1" "" /begin FORMULA "bad(X)" /end FORMULA /end COMPU_METHOD /end MODULE',
        ),
      ),
    ).toThrow('FORMULA_SYNTAX')
  })
  it.each([
    ['X1 * 0', 'X1'],
    ['X1', 'X1+1'],
    ['X1', 'X1+X1*(X1-127)*(X1-255)'],
    ['abs(X1-20)', 'X1+20'],
    ['X1+1e20', 'X1-1e20'],
    ['X1', 'X1+0.001'],
    ['X1', 'X1 + 0.01*abs(abs(X1-87)-1)-0.01*abs(X1-87)+0.01'],
  ] as const)('rejects collisions or incorrect inverse %s / %s', (a, b) => {
    expect(() => parseA2L(expression(a, b))).toThrow('FORMULA_INVERSE')
  })
  it('locates a single singularity away from endpoints in both directions', () => {
    expect(() => parseA2L(expression('X+(0/(X-87))', 'X'))).toThrow('FORMULA_DOMAIN')
    expect(() => parseA2L(expression('X', 'X+0/(X-172)'))).toThrow('FORMULA_DOMAIN')
    expect(() => parseA2L(expression('X1 * X1', 'sqrt(X1)', 'SBYTE'))).toThrow('FORMULA_INVERSE')
  })
  it('accepts a decreasing calibration and decimal roundoff, keeps small nonzero values distinct', () => {
    const p = parseA2L(expression('40-X1 * 0.1', '(40-X)*10')).params.PumpFlow!
    expect(formulaRaw(p, 39.9)).toBe(1)
    expect(formulaRaw(p, 14.5)).toBe(255)
    expect(() => formulaRaw(p, 39.9000001)).toThrow('FORMULA_INVERSE')
    const zero = parseA2L(expression('X1', 'X1')).params.PumpFlow!
    expect(() => formulaRaw(zero, 1e-100)).toThrow('FORMULA_INVERSE')
    expect(() => formulaRaw(zero, 256)).toThrow('TYPE')
  })
})

const create = () =>
  send(empty(), {
    kind: 'create',
    source,
    v,
    xcu: 'ECU',
    layoutImage: { format: 'hex', text: input },
  })
describe('A2L.05 · read and write boundaries', () => {
  it('decodes monitor data but refuses even partial export and bypass via create or migrate', async () => {
    const s = parseA2L(monitor),
      d = s.params.PumpFlow!
    expect(readImage(s, decode(input, 'hex'))).toEqual(raw)
    expect(physical(d, 120)).toBe(144)
    expect(formulaLock(d)).toBe('missing')
    expect(canWrite(empty(), 'pilot', d)).toBe(false)
    for (const action of [
      () => formulaRaw(d, 144),
      () => packValue(d, 120),
      () => encode(s, raw, 's19'),
      () => patchImage(input, 'hex', s, raw, ['Coolant'], true),
    ])
      expect(action).toThrow('FORMULA_READ_ONLY')
    await expect(cdfDocument(s, 'ECU', raw, {})).rejects.toThrow('FORMULA_READ_ONLY')
    await expect(send(empty(), { kind: 'create', source: monitor, v, xcu: 'ECU' })).rejects.toThrow(
      'FORMULA_READ_ONLY',
    )
    const p = await create(),
      before = tip(p)
    await expect(send(p, { kind: 'migrate', v, source: monitor })).rejects.toThrow(
      'FORMULA_READ_ONLY',
    )
    expect(tip(p)).toBe(before)
    const result = await prepareIncludes('monitor.a2l', pair('monitor.a2l'))
    if (result.kind !== 'schema') throw Error('preview')
    expect(result.prepared.formulas).toMatchObject({ total: 2, blocked: 1, paired: true })
    expect(result.prepared.formulas!.rows[0]).toMatchObject({
      key: 'PumpFlow',
      lock: 'missing',
      value: 144,
    })
    await expect(
      result.prepared.commit(
        empty(),
        { kind: 'create', v, xcu: 'ECU' },
        'pilot',
        'Test',
        '2026-01-01T00:00:00.000Z',
      ),
    ).rejects.toThrow('FORMULA_READ_ONLY')
  })
  it.each(['ULONG', 'SLONG', 'A_UINT64', 'FLOAT32_IEEE', 'FLOAT64_IEEE'])(
    'does not extrapolate a proof to %s',
    (type) => {
      const data = parseA2L(source.replace('1 UWORD', '1 ' + type))
      const d = data.params.Coolant!
      expect(physical(d, 320)).toBe(40)
      expect(formulaLock(d)).toBe('width')
      expect(() => formulaRaw(d, 40)).toThrow('FORMULA_READ_ONLY')
    },
  )
  it('supports negative integer representations and enforces the declared physical range', async () => {
    const s = parseA2L(source.replace('1 UWORD', '1 SWORD').replace('-40 150', '-80 150'))
    expect(formulaRaw(s.params.Coolant!, -41)).toBe(-4)
    expect([...packValue(s.params.Coolant!, -4)]).toEqual([255, 252])
    expect(() => packValue(s.params.Coolant!, 761)).toThrow('FORMULA_DOMAIN')
    const p = await create()
    await expect(write(p, { PumpFlow: 150, Coolant: 761 })).rejects.toThrow('FORMULA_DOMAIN')
    expect(inspect(p, v).raw).toEqual(raw)
  })
  it('rejects a singular one-way reading even in a preview', async () => {
    const changed = monitor.replace('X1 * X1 / 100', 'X1 / (X1 - 120)')
    expect(() => readImage(parseA2L(changed), decode(input, 'hex'))).toThrow('FORMULA_DOMAIN')
  })
  it('invalidates an earlier ticket when previewing read-only data and resolves setpoints in the worker', async () => {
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
    const preview = (root: string) => run({ ...ctx(), op: 'importSet', root, files: pair(root) })
    const accept = { ...ctx(), op: 'confirm', action: 'add', id: 'PumpBench', xcu: 'ECU' } as const
    const a = await preview('pump.a2l')
    const blocked = await preview('monitor.a2l')
    for (const { ticket } of [a, blocked])
      await expect(run({ ...accept, ticket })).rejects.toThrow('STALE')
    expect(saved).toBe(0)
    const b = await preview('pump.a2l')
    expect(b).toMatchObject({ kind: 'schema', count: 2, formulas: { blocked: 0, paired: true } })
    await run({ ...accept, ticket: b.ticket })
    const inverse = (value: number) =>
      run({ ...ctx(), op: 'inverse', v: 'PumpBench', key: 'PumpFlow', value })
    expect(await inverse(225)).toBe(150)
    expect(await inverse(144.001)).toBeNull()
    expect(inspect(p, 'PumpBench').raw).toEqual(raw)
    expect(saved).toBe(1)
  })
})
describe('A2L.05 · persistence, migration and exchange', () => {
  it('replays paired source and image through JSON and SQLite with the same raw codes', async () => {
    let p = await create()
    const first = head(p, v)
    p = await write(p, { PumpFlow: 150 })
    expect(values(p, first.hash)).toEqual(raw)
    const sql = await init()
    for (const copy of [
      await replay(p.log),
      await fromJSON(toJSON(p)),
      await fromDB(sql, toDB(sql, p)),
    ]) {
      expect(copy).toEqual(p)
      expect(inspect(copy, v).raw).toEqual({ ...raw, PumpFlow: 150 })
      expect(formulaRaw(schema(copy, head(copy, v)).params.PumpFlow!, 225)).toBe(150)
    }
  })
  it.each([
    ['FORMULA', 'X1 * X1 / 100', 'pow(X1, 2) / 100'],
    ['FORMULA_INV', 'sqrt(X1 * 100)', 'sqrt(X1*100)'],
  ])('reports a change to %s, even for an equivalent expression', async (name, from, to) => {
    const changed = source.replace(from, to)
    expect(diff(parseA2L(source), parseA2L(changed)).TYPE_CHANGED).toEqual(['PumpFlow'])
    let p = await create()
    const a = { variant: v, hash: head(p, v).hash },
      b = { variant: v }
    p = await send(p, { kind: 'migrate', v, source: changed })
    const result = buildComparison(p, a, b).page({ a, b, offset: 0 })
    expect(result.items[0]).toMatchObject({
      key: 'PumpFlow',
      schema: 'TYPE_CHANGED',
      fields: [{ name, a: from, b: to }],
    })
    const xml = await cdfDocument(parseA2L(source), 'ECU', raw, {})
    await expect(readCDF(xml, parseA2L(changed), 'ECU', {})).rejects.toThrow('CDF_SCOPE')
  })
  it('applies the same conversion at embedded axis points', () => {
    const read = (file: string) => readFileSync('examples/a2l-dynamic/' + file, 'utf8')
    const src = read('curve.a2l').replace(
      'LINEAR "%4.1" "rpm" COEFFS_LINEAR 1 0',
      'FORM "%4.1" "rpm" /begin FORMULA "X * 0.5" FORMULA_INV "2*X" /end FORMULA',
    )
    const image = decode(read('long.hex'), 'hex'),
      s = parseA2L(src, image)
    const data = readImage(s, image)
    expect(coordinates(s.params['Torque[1]']!, data)[0]).toMatchObject({ value: 1000, unit: 'rpm' })
    expect(formulaRaw(s.params['Torque.X[1]']!, 1000)).toBe(2000)
    expect(parseA2L(src.replace('FORMULA_INV "2*X"', ''), image).formulas?.blocked).toBe(3)
  })
  it.each(['hex', 's19'] as const)(
    'keeps raw bytes separate from CDFX physical values in %s',
    async (fmt) => {
      const s = parseA2L(source)
      const image = decode(sample('pump.' + fmt), fmt)
      expect(readImage(s, image)).toEqual(raw)
      expect(decode(encode(s, raw, fmt), fmt).bytes).toEqual(image.bytes)
      const edited = { ...raw, PumpFlow: formulaRaw(s.params.PumpFlow!, 225) }
      const xml = await cdfDocument(s, 'ECU', edited, {})
      expect(xml).toContain('<V>225</V>')
      expect((await readCDF(xml, s, 'ECU', {})).patch).toEqual(edited)
      await expect(readCDF(xml.replace('<V>225</V>', '<V>224</V>'), s, 'ECU', {})).rejects.toThrow()
      image.bytes.set(0x2fff, 171).set(0x3002, 45).set(0x3003, 205)
      const patch = patchImage(serializeImage(image, fmt), fmt, s, edited, ['PumpFlow'], true)
      expect(patch.changed).toBe(1)
      expect(decode(patch.text, fmt).bytes).toEqual(new Map(image.bytes).set(0x3000, 150))
    },
  )
})

describe('A2L.05 · input and address limits', () => {
  it('refuses an out-of-range engineering value already when reading a writable image', async () => {
    const s = parseA2L(source),
      image = decode(input, 'hex')
    image.bytes.set(0x3001, 2).set(0x3002, 249)
    expect(() => readImage(s, image)).toThrow('FORMULA_DOMAIN')
    await expect(
      send(empty(), {
        kind: 'create',
        source,
        v,
        xcu: 'ECU',
        layoutImage: { format: 'hex', text: serializeImage(image, 'hex') },
      }),
    ).rejects.toThrow('FORMULA_DOMAIN')
  })
  it('does not infer a storage domain for a fixed virtual axis', () => {
    const src = readFileSync('examples/a2l-dynamic/curve.a2l', 'utf8')
      .replace(/NO_AXIS_PTS_X 1 UBYTE[\s\S]*?FNC_VALUES 4/, 'FNC_VALUES 1')
      .replace(
        'LINEAR "%4.1" "rpm" COEFFS_LINEAR 1 0',
        'FORM "%4.1" "rpm" /begin FORMULA "X * 0.5" FORMULA_INV "2*X" /end FORMULA',
      )
      .replace(
        'STD_AXIS Engine RPM 4 0 5000',
        'FIX_AXIS Engine RPM 4 0 5000 FIX_AXIS_PAR_DIST 0 1000 4',
      )
    expect(() => parseA2L(src)).toThrow('FIX_AXIS')
  })
  it('uses the extracted bit field and preserves unrelated target bits', () => {
    const src = readFileSync('examples/a2l-mask/flags.a2l', 'utf8').replace(
      'LINEAR "%4.1" "%" COEFFS_LINEAR 10 0',
      'FORM "%4.1" "%" /begin FORMULA "X*10" FORMULA_INV "X/10" /end FORMULA',
    )
    const s = parseA2L(src)
    const d = s.params.FanDuty!
    const target = serializeImage(
      {
        bytes: new Map([
          [0x1234, 0xc6],
          [0x1235, 0x5a],
        ]),
      },
      'hex',
    )
    const values = readImage(s, decode(target, 'hex'))
    expect(physical(d, values.FanDuty!)).toBe(30)
    const edited = { ...values, FanDuty: formulaRaw(d, 50) }
    const patch = patchImage(target, 'hex', s, edited, ['FanDuty'], true)
    expect(decode(patch.text, 'hex').bytes).toEqual(
      new Map([
        [0x1234, 0xc6],
        [0x1235, 0x6a],
      ]),
    )
  })
})
