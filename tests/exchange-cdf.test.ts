import { it, expect, describe } from 'vitest'
import { execFileSync } from 'node:child_process'
import { empty, head, tip, inspect, type Project } from '../src/core'
import { fromJSON, toJSON } from '../src/database'
import { createSession } from '../src/session'
import { send, write } from './fixture'
import { grid, measurement } from './exchange-fixture'
import { harness } from './readonly'
const v = 'Base'
const state = (p: Project) => ({ v, expected: tip(p) })
const initial = (source = grid) => send(empty(), { kind: 'create', xcu: 'ECM', v, source })
async function marked(source = grid) {
  const p = await write(await initial(source), measurement)
  return send(p, {
    kind: 'metadata',
    key: 'Mode',
    v,
    attributes: { RXSWIN: 'GT<&?> 1', Test: '°C' },
    label: 'critical',
  })
}
const download = async (p: Project) =>
  new TextDecoder().decode((await harness(p)({ op: 'export', format: 'cdfx', ...state(p) })).bytes)
const read = (xml: string) =>
  JSON.parse(
    execFileSync('python3', ['scripts/read-exchange.py', 'cdfx'], { input: xml, encoding: 'utf8' }),
  )
describe('P4.21 · CDFX profile 1', () => {
  it('decodes the exported XML independently with fixed address, units, axis, raw and label oracles', async () => {
    const doc = await download(await marked())
    const data = read(doc)
    expect(data.raw).toEqual(measurement)
    expect(data.address).toEqual({
      'Torque[0]': 65534,
      'Torque[1]': 65536,
      'Torque[2]': 65538,
      'Torque[3]': 65540,
      'Torque[4]': 65542,
      'Torque[5]': 65544,
      'Speed[0]': 65552,
      'Speed[1]': 65554,
      'Speed[2]': 65556,
      Mode: 65568,
      Band: 65569,
    })
    expect(data.objects.Torque).toEqual({
      unit: 'Nm',
      dimensions: [3, 2],
      values: [
        [10, 20, 30],
        [40, 300, 60],
      ],
      axes: ['Speed', [10, 30]],
    })
    expect(data.objects.Speed.values).toEqual([1000, 1500, 2000])
    expect(data.objects.Mode.values).toEqual(['Drive'])
    expect(data.objects.Band.values).toEqual(['Hot'])
    expect(data.meta.Mode).toEqual({
      attributes: { RXSWIN: 'GT<&?> 1', Test: '°C' },
      label: 'critical',
    })
    expect(
      read(await download(await marked(grid.replace('ROW_DIR', 'COLUMN_DIR')))).objects.Torque
        .values,
    ).toEqual([
      [10, 30, 300],
      [20, 40, 60],
    ])
  })
  it('stages values and quality metadata together without bypassing role, comment, review or replay', async () => {
    const doc = await download(await marked()),
      p = await initial()
    let saved = p
    const run = createSession(p, {
      storage: 'test',
      save: async (q) => {
        saved = q
      },
      load: async () => p,
      encode: () => new Uint8Array(),
    })
    const result = await run({ op: 'import', ...state(p), file: new File([doc], 'data.cdfx') })
    expect(result).toMatchObject({ kind: 'values', count: 11, metadata: 1, ticket: 1 })
    const req = {
      op: 'confirm',
      action: 'write',
      ...state(p),
      user: 'pilot',
      note: 'exchange',
      ticket: 1,
    } as const
    await expect(run({ ...req, user: 'engineer' })).rejects.toThrow('FORBIDDEN')
    await expect(run({ ...req, note: '' })).rejects.toThrow('COMMENT')
    expect(saved).toBe(p)
    await run(req)
    expect(inspect(saved, v).raw).toEqual(measurement)
    expect(head(saved, v).pending).toBe(true)
    expect(await download(await fromJSON(toJSON(saved)))).toBe(doc)
    await expect(run(req)).rejects.toThrow('STALE')
    const cmd = saved.log.at(-1)!.cmd
    if (cmd.kind !== 'cdf') throw Error('missing import')
    await expect(send(p, { ...cmd, patch: { ...measurement, Mode: 0 } })).rejects.toThrow('CDF')
  })
  it('refuses another layout, stale metadata and unregistered XML instead of dropping data', async () => {
    const target = await marked(),
      doc = await download(target)
    const check = (p: Project, data: string) =>
      harness(p)({ op: 'import', ...state(p), file: new File([data], 'case.cdfx') })
    for (const [a, b] of [
      ['<V>300</V>', '<V>301</V>'],
      ['<VT>Hot</VT>', '<VT>Cold</VT>'],
      ['<V>1500</V>', '<V>1200</V>'],
      ['>Nm<', '>rpm<'],
      ['<MSRSW>', '<!DOCTYPE x><MSRSW>'],
      ['</MSRSW>', '<OTHER/></MSRSW>'],
      ['"profile":1', '"profile":2'],
      ['"address":65534', '"address":65535'],
    ] as const) {
      expect(doc).toContain(a)
      await expect(check(target, doc.replace(a, b))).rejects.toThrow()
    }
    await expect(check(await initial(grid.replace('ROW_DIR', 'COLUMN_DIR')), doc)).rejects.toThrow()
    await expect(
      check(target, await download(await write(await initial(), measurement))),
    ).rejects.toThrow()
    await expect(download(await initial())).rejects.toThrow('INCOMPLETE')
  })
})
it('preserves escaped table labels and the exact implementation value for a default text', async () => {
  const p = await write(await initial(), { ...measurement, Mode: 0, Band: 5 })
  const doc = await download(p),
    independent = read(doc)
  expect(doc).toContain('<VT>Off &amp; idle</VT>')
  expect(independent.objects.Mode.values).toEqual(['Off & idle'])
  expect(independent.objects.Band.values).toEqual(['Other'])
  expect(independent.raw.Band).toBe(5)
  expect(
    await harness(p)({ op: 'import', ...state(p), file: new File([doc], 'sample.cdfx') }),
  ).toMatchObject({ kind: 'values', metadata: 0 })
})
