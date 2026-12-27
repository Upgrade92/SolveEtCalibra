import { it, expect, describe } from 'vitest'
import { execFileSync } from 'node:child_process'
import { type Format, parseA2L } from '../src/formats'
import { patchImage } from '../src/patch'
import { empty, sha, tip } from '../src/core'
import { send, write } from './fixture'
import { harness } from './readonly'
import { grid, measurement } from './exchange-fixture'
const hex =
  '  :03fffd00abffee69\r\n:020000040001F9\n\n:0100000011EE\n:0200010022CD0E  \r\n:0400000500010002F4\n:00000001FF'
const target =
  '  :03fffd00ab000a4c\r\n:020000040001F9\n\n:0100000000FF\n:0200010014CD1C  \r\n:0400000500010002F4\n:00000001FF'
const s19 =
  'S006000041424333\nS20700FFFDABFFEE64\nS20501000011E8\nS20601000122CD08\nS5030003F9\nS804010002F8\n'
const final =
  'S006000041424333\nS20700FFFDAB000A47\nS20501000000F9\nS20601000114CD16\nS5030003F9\nS804010002F8\n'
const s = parseA2L(grid),
  keys = ['Torque[0]', 'Torque[1]']
const run = (input: string, format: Format, scope = keys) =>
  patchImage(input, format, s, measurement, scope, true)
describe('P4.21 · in-place patches', () => {
  it.each([
    ['hex', hex, target],
    ['s19', s19, final],
  ] as const)(
    'preserves every other byte of %s including record order, case, whitespace and start',
    (format, input, output) => {
      const change = run(input, format)
      expect(change.text).toBe(output)
      expect(change.changed).toBe(4)
      expect(change.records).toBe(3)
      expect(run(change.text, format)).toMatchObject({ text: output, records: 0, changed: 0 })
      const read = (text: string) =>
        JSON.parse(
          execFileSync('python3', ['scripts/read-exchange.py', format], {
            input: text,
            encoding: 'utf8',
          }),
        )
      expect(read(input)).toEqual({
        65533: 171,
        65534: 255,
        65535: 238,
        65536: 17,
        65537: 34,
        65538: 205,
      })
      expect(read(change.text)).toEqual({
        65533: 171,
        65534: 0,
        65535: 10,
        65536: 0,
        65537: 20,
        65538: 205,
      })
      expect(read(run(input, format, [keys[1]!]).text)).toEqual({
        65533: 171,
        65534: 255,
        65535: 238,
        65536: 0,
        65537: 20,
        65538: 205,
      })
      expect(() => run(input, format, ['Torque[0]', 'Torque[4]'])).toThrow('ADDRESS')
      expect(() => run(input, format, [...keys, keys[0]!])).toThrow()
      expect(() => run(input, format, ['Unknown'])).toThrow()
      expect(() => patchImage(input, format, s, measurement, keys, false)).toThrow('PATCH_SCOPE')
    },
  )
  it('supports a segment address and keeps CS:IP', () => {
    const segmented = (t: string) =>
      t.replace('040001F9', '021000EC').replace('0500010002F4', '0300010002F6')
    expect(run(segmented(hex), 'hex').text).toBe(segmented(target))
  })
  it.each([
    ['hex', hex.replace('22CD0E', '23CD0E')],
    ['hex', hex.replace(':0100000011EE', '')],
    ['hex', hex.replace(':0200010022CD0E', ':0100000022DD')],
    ['hex', hex.replace('AB', 'XX').replace('ab', 'xx')],
    ['s19', s19.replace('22CD08', '23CD08')],
    ['s19', s19.replace('S20501000011E8\n', '').replace('0003F9', '0002FA')],
    ['s19', s19.replace('S20601000122CD08', 'S20601000022CD09')],
    ['s19', s19.replace('0003F9', '0002FA')],
  ] as const)('refuses corrupt, missing or overlapping %s data', (format, input) =>
    expect(() => run(input, format)).toThrow(),
  )
  it('gates preview and file by release, pilot, coverage and original hash, invalidates a previous ticket', async () => {
    const v = 'Base'
    const p = await write(
      await send(empty(), { kind: 'create', xcu: 'ECM', v, source: grid }),
      measurement,
    )
    const request = {
      op: 'preparePatch',
      v,
      expected: tip(p),
      file: new File([hex], 'input.hex'),
      keys,
      unsigned: true,
      user: 'pilot',
    } as const
    await expect(harness(p)(request)).rejects.toThrow('PATCH_RELEASE')
    const released = await send(p, { kind: 'release', v }),
      call = harness(released)
    const ctx = { ...request, expected: tip(released) }
    await expect(call({ ...ctx, unsigned: false })).rejects.toThrow('PATCH_SCOPE')
    await expect(call({ ...ctx, user: 'engineer' })).rejects.toThrow('FORBIDDEN')
    const preview = await call(ctx)
    expect(preview).toMatchObject({
      changed: 4,
      records: 3,
      source: await sha(hex),
      hash: await sha(target),
    })
    expect(preview).not.toHaveProperty('bytes')
    const confirm = {
      op: 'patchFile',
      user: 'pilot',
      v,
      expected: tip(released),
      ticket: preview.ticket,
      source: preview.source,
    } as const
    await expect(call({ ...confirm, source: '0'.repeat(64) })).rejects.toThrow('STALE')
    await expect(call({ ...confirm, user: 'admin' })).rejects.toThrow('FORBIDDEN')
    const response = await call(confirm)
    expect(new TextDecoder().decode(response.bytes)).toBe(target)
    await expect(call(confirm)).rejects.toThrow('STALE')
    const again = await call(ctx)
    await expect(call({ ...ctx, file: new File(['bad'], 'input.hex') })).rejects.toThrow()
    await expect(call({ ...confirm, ticket: again.ticket })).rejects.toThrow('STALE')
  })
})
