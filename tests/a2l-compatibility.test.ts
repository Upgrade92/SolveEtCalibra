import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { expect, it, describe } from 'vitest'
import { compatibility, type CompatibilityReport } from '../src/a2l-compatibility'
import { parseA2L } from '../src/formats'
import { createSession } from '../src/session'
import { tip, inspect } from '../src/core'
import type { Request, Replies } from '../src/protocol'
import { seed } from './fixture'

const example = (name: string) => readFileSync('examples/' + name, 'utf8')
const fixture = (name: string) => example('a2l-compatibility/' + name)
const file = (path: string, body: string) => ({ path, file: new File([body], path) })
const digest = (body: string) => createHash('sha256').update(body).digest('hex')
const mixed = () => [file('mixed.a2l', fixture('mixed.a2l'))]
const oracle = () => file('mixed.reference.json', fixture('mixed.reference.json'))
async function report(
  files = [...mixed(), oracle()],
  root = 'mixed.a2l',
  module?: string,
): Promise<CompatibilityReport> {
  const result = await compatibility(root, files, module)
  if (result.kind !== 'report') throw Error('Choose a module')
  return result
}
describe('A2L.06 · compare with independently enumerated declarations and cells', () => {
  it('accounts for every object and storage cell, including the rejected conversion', async () => {
    const r = await report()
    expect(r.profile).toBe('A2L.06/1')
    expect(r.coverage).toBe('matched')
    expect(r.sources).toEqual([{ path: 'mixed.a2l', sha256: digest(fixture('mixed.a2l')) }])
    expect(r.objects).toEqual({ total: 3, writable: 1, readOnly: 1, rejected: 1 })
    expect(r.cells).toEqual({ total: 6, writable: 3, readOnly: 2, rejected: 1 })
    expect(r.rows.map((x) => [x.name, x.kind, x.path, x.line, x.status, x.reason])).toEqual([
      ['Trim', 'VAL_BLK', 'mixed.a2l', 8, 'writable', 'SUPPORTED'],
      ['Flow', 'VAL_BLK', 'mixed.a2l', 9, 'readOnly', 'FORMULA_MISSING'],
      ['Offset', 'VALUE', 'mixed.a2l', 10, 'rejected', 'FORMULA_INVERSE'],
    ])
    expect(r.rows.flatMap((x) => x.cells.map((c) => [c.key, c.addr]))).toEqual([
      ['Trim[0]', 0x100],
      ['Trim[1]', 0x101],
      ['Trim[2]', 0x102],
      ['Flow[0]', 0x103],
      ['Flow[1]', 0x104],
      ['Offset', 0x105],
    ])
    expect(() => parseA2L(fixture('mixed.a2l'))).toThrow('FORMULA_INVERSE')
    expect(r).not.toHaveProperty('ticket')
  })
  it('withholds ratios when the same findings have no independent denominator', async () => {
    const r = await report(mixed())
    expect(r.coverage).toBe('open')
    expect(r).toMatchObject({ problem: 'REFERENCE_MISSING' })
    expect(r.cells.total).toBe(6)
    expect(r).not.toHaveProperty('percentages')
  })
})

const base = fixture('mixed.a2l')
const reference = fixture('mixed.reference.json')
const std = example('a2l-std/torque.a2l')
const indirect = example('a2l-dynamic/indirect.a2l')
const s19 = example('a2l-dynamic/indirect.s19')
const asSource = (text: string) => file('mixed.a2l', text)
const ref = (text: string) => file('mixed.reference.json', text)
const stock = (text: string) => report([...mixed(), ref(text)])
function expectOpen(r: CompatibilityReport, expected?: string) {
  expect(r.coverage).toBe('open')
  if (expected) expect(r).toMatchObject({ problem: expected })
  expect(r).not.toHaveProperty('percentages')
  expect(r).not.toHaveProperty('ticket')
}
describe('A2L.06 · independent sources and source lines', () => {
  it('pins the two distinct denominators and exports identifiers only', async () => {
    const r = await report()
    expect(r).toMatchObject({
      referenceSha256: digest(reference),
      module: 'ECU',
      percentages: { objects: 33.3, cells: 50 },
    })
    const text = JSON.stringify(r)
    for (const secret of [
      'X - 9',
      'X + 10',
      '/begin',
      'ticket',
      'Synthetic mixed module',
      'raw',
      '"params"',
    ])
      expect(text).not.toContain(secret)
    expect(await report([oracle(), ...mixed()])).toEqual(r)
  })
  it('counts six map values and five embedded points once, across the address boundary', async () => {
    const r = await report(
      [file('torque.a2l', std), file('torque.reference.json', fixture('torque.reference.json'))],
      'torque.a2l',
    )
    expect(r).toMatchObject({
      coverage: 'matched',
      objects: { total: 1, writable: 1 },
      cells: { total: 11, writable: 11 },
      percentages: { objects: 100, cells: 100 },
    })
    expect(r.rows[0]?.cells.map((c) => [c.key, c.addr, c.line])).toContainEqual([
      'Torque[4]',
      0x10008,
      14,
    ])
    expect(r.rows[0]?.cells.map((c) => [c.key, c.addr, c.line])).toContainEqual([
      'Torque.Y[1]',
      0xffff,
      16,
    ])
  })
  it('binds the image and counts only active points at indirect locations', async () => {
    const files = [
      file('indirect.a2l', indirect),
      file('indirect.reference.json', fixture('indirect.reference.json')),
    ]
    const r = await report([...files, file('indirect.s19', s19)], 'indirect.a2l')
    expect(r).toMatchObject({
      coverage: 'matched',
      objects: { total: 1 },
      cells: { total: 6, writable: 6 },
    })
    expect(r.rows[0]?.cells.map((c) => c.addr)).toEqual([
      0x2080, 0x2082, 0x2084, 0x2040, 0x2042, 0x2044,
    ])
    expectOpen(await report(files, 'indirect.a2l'), 'LAYOUT_IMAGE')
    expectOpen(
      await report([...files, file('indirect.s19', s19 + '\n')], 'indirect.a2l'),
      'REFERENCE_MISMATCH',
    )
    expectOpen(
      await report([...files, file('indirect.s19', s19), file('second.s19', s19)], 'indirect.a2l'),
      'LAYOUT_IMAGE',
    )
  })
  it('shares a COM_AXIS and locates declarations in nested original files', async () => {
    const files = ['workshop.a2l', 'module.inc', 'scales.inc', 'parameters.inc'].map((path) =>
      file(path, example('a2l/' + path).replaceAll('\n', '\r\n')),
    )
    const r = await report(files.reverse(), 'workshop.a2l')
    expectOpen(r, 'REFERENCE_MISSING')
    expect(r.objects).toMatchObject({ total: 4, writable: 4 })
    expect(r.cells.total).toBe(11)
    expect(r.rows.map((x) => [x.name, x.line, x.cells.length])).toEqual([
      ['Torque', 1, 6],
      ['Speed', 5, 3],
      ['Mode', 6, 1],
      ['Band', 7, 1],
    ])
    expect(r.rows[0]?.cells[2]?.path).toBe('parameters.inc')
    expect(r.rows[1]?.kind).toBe('AXIS_PTS')
  })
  it('keeps statuses of individual embedded points in a more restricted object', async () => {
    const text = std.replace(
      'LINEAR "%4.1" "rpm" COEFFS_LINEAR 10 0',
      'FORM "%4.1" "rpm" /begin FORMULA "X * 10" /end FORMULA',
    )
    const r = await report([asSource(text)])
    expect(r.objects).toMatchObject({ readOnly: 1, total: 1 })
    expect(r.cells).toEqual({ writable: 8, readOnly: 3, rejected: 0, total: 11 })
    expect(r.rows[0]?.reason).toBe('FORMULA_MISSING')
  })
  it('counts disjoint bit fields at the same address as distinct cells', async () => {
    const r = await report([asSource(example('a2l-mask/flags.a2l'))])
    expect(r.rows.map((x) => x.cells[0]?.addr)).toEqual([0x1234, 0x1234])
    expect(r.cells.writable).toBe(2)
  })
  it('distinguishes a one-way method, a wide type and an undefined arithmetic operation', async () => {
    const r = await report([
      asSource(example('a2l-formula/monitor.a2l').replace('1 UWORD', '1 ULONG')),
    ])
    expect(r.rows.map((x) => x.reason)).toEqual(['FORMULA_MISSING', 'FORMULA_WIDTH'])
    const singular = await report([asSource(base.replace('X + 10', 'X + 9 + 0 / (X-42)'))])
    expect(singular.rows[2]?.reason).toBe('FORMULA_DOMAIN')
  })
  it('uses the selected module only and keeps its original source site', async () => {
    const text = base.replace(
      '/end PROJECT',
      '/begin MODULE Other ""\n/begin RECORD_LAYOUT L FNC_VALUES 1 UBYTE ROW_DIR DIRECT /end RECORD_LAYOUT\n/begin CHARACTERISTIC Trim "" VALUE 0x100 L 0 NO_COMPU_METHOD 0 1 /end CHARACTERISTIC\n/end MODULE\n/end PROJECT',
    )
    const files = [asSource(text)]
    expect(await compatibility('mixed.a2l', files)).toEqual({
      kind: 'modules',
      modules: ['ECU', 'Other'],
    })
    const r = await report(files, 'mixed.a2l', 'Other')
    expect(r.rows).toHaveLength(1)
    expect(r.rows[0]).toMatchObject({ name: 'Trim', line: 14, status: 'writable' })
    expect((await report(files, 'mixed.a2l', 'ECU')).rows).toHaveLength(3)
    expectOpen(await report(files, 'mixed.a2l', 'Unknown'), 'SCHEMA')
  })
})
describe('A2L.06 · denominators must not be inferred', () => {
  it.each([
    ['module', '"ECU"', '"Other"'],
    ['wrong object', '"Trim"', '"Bias"'],
    ['wrong kind', '"VAL_BLK"', '"VALUE"'],
    ['wrong cell', '"Trim[1]"', '"Trim[7]"'],
    ['duplicate cell', '"Trim[1]"', '"Trim[0]"'],
    ['wrong address', '"addr": 257', '"addr": 258'],
    ['wrong line', '"line": 8', '"line": 7'],
    ['wrong status', '"writable"', '"rejected"'],
    ['wrong source', '"mixed.a2l"', '"other.a2l"'],
    ['wrong digest', digest(base), '0'.repeat(64)],
  ])('rejects a matching total with %s', async (_, before, after) => {
    expect(reference).toContain(before)
    const r = await stock(reference.replace(before!, after!))
    expectOpen(r, 'REFERENCE_MISMATCH')
    expect(r.cells.total).toBe(6)
  })
  it.each([
    '{}',
    '[',
    'null',
    '"x"',
    '[]',
    reference.replace('A2L.06/1', 'A2L.06/2'),
    reference.replace('writable', 'allow'),
    reference.replace('256', '-1'),
  ])('rejects invalid reference #%#', async (text) => {
    expectOpen(await stock(text), 'REFERENCE_INVALID')
  })
  it('rejects reference subsets, supersets, duplicate sources and duplicate objects even when individual rows match', async () => {
    for (const part of ['objects', 'sources', 'cells']) {
      for (const remove of [true, false]) {
        const data = JSON.parse(reference)
        const list = part === 'cells' ? data.objects[0].cells : data[part]
        if (remove && list.length === 1) continue
        if (remove) list.pop()
        else list.push(list[0])
        expectOpen(await stock(JSON.stringify(data)), 'REFERENCE_MISMATCH')
      }
    }
    expectOpen(await report([...mixed(), oracle(), oracle()]), 'REFERENCE_INVALID')
  })
  it('matches exact entries regardless of reference row order', async () => {
    const data = JSON.parse(reference)
    data.objects[0].cells.reverse()
    data.objects.reverse()
    expect((await stock(JSON.stringify(data))).coverage).toBe('matched')
  })
  it.each([
    ['open block', base.replace('/end MODULE', '')],
    ['unknown layout', base.replace('0x105 L', '0x105 Missing')],
    ['overlap', base.replace('0x105', '0x101')],
    ['duplicate', base.replace('CHARACTERISTIC Offset', 'CHARACTERISTIC Trim')],
    ['invalid formula', base.replace('X - 9', 'X.bad()')],
    ['too many cells', base.replace('NUMBER 3', 'NUMBER 100001')],
    ['truncated input', base.slice(0, 200)],
    ['missing include', base.replace('/end MODULE', '/include "x.inc"\n/end MODULE')],
    ['foreign path', base.replace('/end MODULE', '/include "../x.inc"\n/end MODULE')],
  ])('stops at %s without scoring a surviving subset', async (_, text) => {
    const r = await report([asSource(text!), oracle()])
    expectOpen(r)
    expect(r.stopped).toBe(true)
    expect(r.cells.total).toBe(0)
    expect(r.rows.every((x) => x.reason === 'MODULE_STOP' && x.status === 'rejected')).toBe(true)
  })
  it('does not silently consume an extra file or accept an invalid encoding', async () => {
    expectOpen(await report([...mixed(), file('unused.inc', '')]), 'A2L_UNUSED')
    expectOpen(
      await report([{ path: 'mixed.a2l', file: new File([new Uint8Array([0xff])], 'mixed.a2l') }]),
      'A2L_ENCODING',
    )
    expectOpen(await report(Array(34).fill(mixed()[0])), 'A2L_LIMIT')
  })
  it('preserves declaration sites when the module cannot resolve a layout', async () => {
    const r = await report([asSource(base.replace('0x105 L', '0x105 Missing'))])
    expect(r.rows.map((x) => x.line)).toEqual([8, 9, 10])
    expect(r.rows.every((r) => !r.cells.length)).toBe(true)
  })
  it('does not treat comments or quoted text as declarations', async () => {
    const r = await report([
      asSource(
        base
          .replace('Synthetic mixed module', '/begin CHARACTERISTIC Other')
          .replace('/end PROJECT', '/* /begin CHARACTERISTIC Fake */\n/end PROJECT'),
      ),
    ])
    expect(r.objects.total).toBe(3)
  })
})
it('A2L.06 · a diagnostic operation never saves, stages or reuses an import ticket', async () => {
  const p = await seed(),
    expected = tip(p)
  let saves = 0
  const exec = createSession(p, {
    storage: 'test',
    save: async () => {
      saves++
    },
    load: async () => p,
    encode: () => new Uint8Array(),
  })
  const run = <R extends Request>(r: R) => exec(r) as Promise<Replies[R['op']]>
  const ctx = { v: 'Base', expected }
  const previous = await run({ ...ctx, op: 'import', file: new File([std], 'torque.a2l') })
  const check = {
    ...ctx,
    op: 'compatibility',
    root: 'mixed.a2l',
    files: [...mixed(), oracle()],
  } as const
  const response = await run({ ...check, files: [...check.files] })
  expect(response).toMatchObject({ coverage: 'matched' })
  expect(response).not.toHaveProperty('ticket')
  await expect(
    run({
      ...ctx,
      op: 'confirm',
      action: 'add',
      ticket: previous.ticket,
      user: 'pilot',
      xcu: 'ECU',
      id: 'New',
      note: 'check',
    }),
  ).rejects.toThrow('STALE')
  await expect(run({ ...check, files: [...check.files], expected: 'changed' })).rejects.toThrow(
    'STALE',
  )
  expect(saves).toBe(0)
  expect(inspect(p, 'Base').raw).toEqual({ X: 1, Y: 2 })
  expect(tip(p)).toBe(expected)
})

it('does not score an unknown top-level block even when the approved subset matches', async () => {
  const source = base.replace(
    '/end MODULE',
    '/begin INSTANCE Z "Other" VendorType 0x210 /end INSTANCE\n/end MODULE',
  )
  const expected = reference.replace(digest(base), digest(source))
  const r = await report([asSource(source), ref(expected)])
  expectOpen(r, 'COMPATIBILITY_SCOPE')
  expect(r.rows.at(-1)).toMatchObject({ name: 'Z', path: 'mixed.a2l', line: 11, kind: 'INSTANCE' })
})

it('cross-checks the reports, source hashes and both totals with a second implementation', async () => {
  const reports = {
    mixed: await report(),
    torque: await report(
      [file('torque.a2l', std), file('torque.reference.json', fixture('torque.reference.json'))],
      'torque.a2l',
    ),
    indirect: await report(
      [
        file('indirect.a2l', indirect),
        file('indirect.s19', s19),
        file('indirect.reference.json', fixture('indirect.reference.json')),
      ],
      'indirect.a2l',
    ),
  }
  const result = execFileSync('python3', ['scripts/check-compatibility.py', '--stdin'], {
    input: JSON.stringify(reports),
    encoding: 'utf8',
  })
  expect(result.trim().split('\n')).toEqual([
    'mixed 3 objects 6 cells',
    'torque 1 objects 11 cells',
    'indirect 1 objects 6 cells',
  ])
})
