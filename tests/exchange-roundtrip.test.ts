import { describe, it, expect } from 'vitest'
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { cdfDocument, readCDF } from '../src/cdf'
import { parseA2L, decode, readImage } from '../src/formats'
import { grid, measurement } from './exchange-fixture'
import {
  inspectRoundtrip,
  readRoundtrip,
  observationSchema,
} from '../contracts/e7/exchange-roundtrip'
import { z } from 'zod'
import document from '../contracts/e7/bench-return.schema.json'
import profile from '../contracts/e7/bench-map.json'
import observed from '../examples/e7/bench-return.json'

const bytes = (text: string) => new TextEncoder().encode(text)
const hash = (data: Uint8Array) => createHash('sha256').update(data).digest('hex')
const handoff = readFileSync('examples/e7/bench.cdfx')
const returned = readFileSync('examples/e7/bench-return.json')
const encode = (obj: unknown) => bytes(JSON.stringify(obj))
function sample() {
  return observationSchema.parse(observed)
}
function changed(key: string, patch: Record<string, unknown>) {
  const copy = sample()
  Object.assign(
    copy.elements.find((e) => e.key === key)!,
    patch,
  )
  return copy
}
const check = (data: unknown) => readRoundtrip(handoff, encode(data))

describe('P4.27 · versioned calibration handoff and independent observation', () => {
  it('publishes the return format actually used by the checker', () => {
    expect(z.toJSONSchema(observationSchema)).toEqual(document)
    expect(sample()).toEqual(observed)
  })
  it('reproduces the exact E4 handoff from both the original HEX and the returned raw values', async () => {
    const definition = parseA2L(grid)
    expect(definition.name).toBe('ECU')
    expect(profile.xcu).toBe('ECU_02')
    const raw = readImage(definition, decode(readFileSync('examples/e4/values.hex', 'utf8'), 'hex'))
    expect(raw).toEqual(measurement)
    expect(profile.a2lSha256).toBe(hash(bytes(grid)))
    expect(profile.handoffSha256).toBe(hash(handoff))
    expect(await cdfDocument(definition, profile.xcu, raw, {})).toBe(handoff.toString())
    const restored = Object.fromEntries(observed.elements.map((e) => [e.key, e.raw]))
    const result = await readCDF(
      await cdfDocument(definition, profile.xcu, restored, {}),
      definition,
      profile.xcu,
      {},
    )
    expect(result).toEqual({ patch: raw, annotations: {}, fileSha256: profile.handoffSha256 })
  })
  it('reports both original byte digests, a complete bijection and all eleven cells in address order', async () => {
    const { report, expected } = await inspectRoundtrip(handoff, returned)
    expect(report).toEqual({
      ok: true,
      mapping: 'bench-ecu/1',
      checked: 11,
      total: 11,
      handoffSha256: hash(handoff),
      returnSha256: hash(returned),
    })
    expect(expected.map((e) => e.key)).toEqual(Object.keys(measurement))
    expect(new Set(expected.map((e) => e.target)).size).toBe(11)
    expect(expected[4]).toMatchObject({
      key: 'Torque[4]',
      target: 'TQ[1,1]',
      type: 'UWORD',
      byteOrder: 'BE',
      address: 0x10006,
      unit: 'Nm',
      raw: 300,
      physical: 300,
      dimensions: [3, 2],
      indices: [1, 1],
      axes: [
        { input: 'Engine', value: 1500, unit: 'rpm', ref: 'Speed' },
        { input: 'Air', value: 30, unit: '°C', ref: null },
      ],
    })
    expect(expected[10]).toMatchObject({ key: 'Band', raw: 22, physical: 'Hot' })
  })
  it('permits reordered rows, properties and JSON whitespace but records the new file hash', async () => {
    const copy = sample()
    copy.elements.reverse()
    const content = bytes(
      JSON.stringify(Object.fromEntries(Object.entries(copy).reverse()), null, 4),
    )
    const result = await readRoundtrip(handoff, content)
    expect(result).toMatchObject({ ok: true, checked: 11, returnSha256: hash(content) })
    expect(result.returnSha256).not.toBe(hash(returned))
  })
  it('rejects a different valid CDFX even if the return document claims the matching hash and raw value', async () => {
    const changedFile = bytes(
      await cdfDocument(parseA2L(grid), profile.xcu, { ...measurement, Band: 23 }, {}),
    )
    const copy = changed('Band', { raw: 23 })
    copy.handoffSha256 = hash(changedFile)
    expect(await readRoundtrip(changedFile, encode(copy))).toMatchObject({
      ok: false,
      checked: 0,
      handoffSha256: hash(changedFile),
      issue: { code: 'HANDOFF' },
    })
  })
  it.each([
    ['mapping', 'bench-ecu/2', 'VERSION'],
    ['format', 'other', 'VERSION'],
    ['xcu', 'TCM', 'BINDING'],
    ['a2lSha256', 'a'.repeat(64), 'BINDING'],
    ['handoffSha256', 'b'.repeat(64), 'BINDING'],
  ] as const)('rejects a different %s', async (field, value, code) => {
    expect(await check({ ...sample(), [field]: value })).toMatchObject({
      ok: false,
      checked: 0,
      issue: { code, field },
    })
  })
  it.each([
    ['Torque[4]', { target: 'TQ[0,3]' }, 'MAPPING'],
    ['Torque[4]', { type: 'SWORD' }, 'TYPE'],
    ['Torque[4]', { byteOrder: 'LE' }, 'TYPE'],
    ['Speed[2]', { address: 65559 }, 'ADDRESS'],
    ['Torque[2]', { unit: 'Nmm' }, 'UNIT'],
    ['Band', { raw: 23 }, 'RAW'],
    ['Speed[1]', { physical: 150 }, 'PHYSICAL'],
    ['Speed[1]', { factor: 1 }, 'SCALE'],
    ['Speed[0]', { offset: 1 }, 'SCALE'],
    ['Torque[1]', { layout: 'COLUMN_DIR' }, 'AXES'],
    ['Torque[4]', { dimensions: [2, 3] }, 'AXES'],
    ['Torque[1]', { indices: [0, 1] }, 'AXES'],
    ['Torque[4]', { axes: [] }, 'AXES'],
    ['Mode', { physical: 'Cold' }, 'VERBAL'],
    ['Band', { table: null }, 'VERBAL'],
  ] as const)('checks %s against %j', async (key, patch, code) => {
    const result = await check(changed(key, patch))
    expect(result).toMatchObject({
      ok: false,
      checked: Object.keys(measurement).indexOf(key),
      issue: { key, code },
    })
  })
  it('checks both axes even at identical indices and unused conversion entries and defaults', async () => {
    const torque = observed.elements.find((e) => e.key === 'Torque[4]')!
    for (const axes of [
      torque.axes.slice().reverse(),
      torque.axes.map((a) => ({ ...a, value: 0 })),
      torque.axes.map((a) => ({ ...a, unit: 'K' })),
      torque.axes.map((a) => ({ ...a, ref: null })),
    ]) {
      expect((await check(changed(torque.key, { axes }))).issue?.code).toBe('AXES')
    }
    const band = sample().elements.find((e) => e.key === 'Band')!
    band.table!.ranges[1]![1] = 20
    expect((await check(changed('Band', band))).issue?.code).toBe('VERBAL')
    expect(
      (await check(changed('Band', { table: { ...band.table, fallback: 'Cold' } }))).issue?.code,
    ).toBe('VERBAL')
  })
  it('stops on every omission, duplicate or wrong raw value, even beyond an otherwise complete set', async () => {
    for (const e of observed.elements) {
      const rows = observed.elements
      expect(
        (await check({ ...observed, elements: rows.filter((r) => r !== e) })).issue,
      ).toMatchObject({ code: 'MISSING', key: e.key })
      expect((await check({ ...observed, elements: [...rows, e] })).issue?.code).toBe('DUPLICATE')
      expect((await check(changed(e.key, { raw: e.raw + 1 }))).issue).toMatchObject({
        code: 'RAW',
        key: e.key,
      })
    }
  })
  it('detects an isolated edit to every scalar field of all eleven returned cells', async () => {
    // Includes all axis components, table bounds, unused labels and explicit nulls.
    function* variants(obj: unknown): Generator<unknown> {
      if (obj === null || typeof obj !== 'object') {
        yield typeof obj === 'number' ? obj + 1 : typeof obj === 'string' ? obj + 'X' : 'unexpected'
        return
      }
      for (const [key, value] of Object.entries(obj)) {
        for (const mutated of variants(value)) {
          const copy = Array.isArray(obj) ? obj.slice() : { ...obj }
          yield Object.assign(copy, { [key]: mutated })
        }
      }
    }
    let count = 0
    for (const elements of variants(observed.elements)) {
      const report = await check({ ...observed, elements })
      expect(report.ok, 'field ' + count).toBe(false)
      count++
    }
    expect(count).toBe(251)
  }, 20000)
  it('distinguishes an extra element, duplicate target and bijective but incorrect reassignment', async () => {
    const copy = sample(),
      [a, b] = copy.elements
    expect(
      (
        await check({
          ...copy,
          elements: [...copy.elements, { ...a, key: 'Alien', target: 'EXT' }],
        })
      ).issue?.code,
    ).toBe('EXTRA')
    expect((await check(changed(a!.key, { target: b!.target }))).issue?.code).toBe('DUPLICATE')
    ;[a!.target, b!.target] = [b!.target, a!.target]
    expect((await check(copy)).issue?.code).toBe('MAPPING')
  })
  it('rejects malformed entries, unknown extensions, invalid raw text and unbounded input', async () => {
    for (const patch of [{ raw: '22' }, { unit: undefined }, { physical: null }, { extra: 1 }]) {
      expect((await check(changed('Band', patch))).issue?.code).toBe('SCHEMA')
    }
    const text = returned.toString()
    for (const file of [
      bytes(text.replace('"mapping":', '"mapp\\u0069ng":"other","mapping":')),
      bytes(text.replace(/"raw":\s*22\b/, '"raw":22.00000000000000001')),
      new Uint8Array([0xff]),
      new Uint8Array(262145),
    ]) {
      expect((await readRoundtrip(handoff, file)).issue?.code).toBe('INPUT')
    }
    expect((await readRoundtrip(new Uint8Array(262145), returned)).issue?.code).toBe('INPUT')
    expect((await check({ ...observed, trusted: true })).issue?.code).toBe('INPUT')
  })
  it('reports one fixed JSON line without local paths or submitted data on exits 0, 1 and 2', () => {
    const dir = mkdtempSync(join(tmpdir(), 'sec-trip-'))
    try {
      const path = join(dir, 'private-return.json')
      for (const [file, status] of [
        [returned, 0],
        [bytes('{'), 1],
        [encode(changed('Mode', { unit: 'private-unit' })), 2],
      ] as const) {
        writeFileSync(path, file)
        const cli = spawnSync(
          process.execPath,
          ['scripts/check-roundtrip.mjs', 'examples/e7/bench.cdfx', path],
          { encoding: 'utf8' },
        )
        expect(cli.status, cli.stderr).toBe(status)
        expect(cli.stdout + cli.stderr).not.toMatch(/private-unit|private-return/)
        expect(JSON.parse(cli.stdout)).toMatchObject({
          version: 1,
          ok: status === 0,
          returnSha256: hash(file),
        })
      }
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  }, 20000)
})
