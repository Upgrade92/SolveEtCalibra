import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { inspect, tip } from '../src/core'
import { parseA2L, readImage } from '../src/formats'
import { decode, serializeImage, type Format } from '../src/image'
import { partialImage, type ImageMap } from '../src/partial-image'
import { patchImage } from '../src/patch'
import type { Request, Replies } from '../src/protocol'
import { createSession } from '../src/session'
import { seed } from './fixture'

const example = (name: string) => readFileSync('examples/partial-image/orion.' + name, 'utf8')
const sha = (s: string) => createHash('sha256').update(s).digest('hex')
const a2l = example('a2l'),
  plan = example('map.json')
const pin = { target: 'ORION-W2', base: '0xFF00', mapSha256: sha(plan) }
const file = (s: string, name: string) => new File([s], name)
const inputs = (fmt: Format = 'hex', text = example(fmt), map = plan, source = a2l) => ({
  a2l: file(source, 'orion.a2l'),
  map: file(map, 'orion.map.json'),
  image: file(text, 'flash.' + fmt),
  confirmation: { ...pin, mapSha256: sha(map) },
})
const run = (fmt: Format = 'hex', text = example(fmt)) => partialImage(inputs(fmt, text))
const changed = (fmt: Format, edit: (bytes: Map<number, number>) => void) => {
  const original = decode(example(fmt), fmt)
  edit(original.bytes)
  return serializeImage(original, fmt)
}
const modify = (
  edit: (map: ImageMap) => void,
  source = a2l,
  fmt: Format = 'hex',
  text = example(fmt),
) => {
  const map: ImageMap = JSON.parse(plan)
  map.a2lSha256 = sha(source)
  edit(map)
  const data = inputs(fmt, text, JSON.stringify(map), source)
  data.confirmation.base = String(map.base)
  return partialImage(data)
}
const fields = [
  ['IdleSpeed', 0xfff2, 824, 824, 'rpm'],
  ...[10, 20, 30, 40, 300, 60].map((n, i) => ['Torque[' + i + ']', 0x10000 + 2 * i, n, n, 'Nm']),
  ...[100, 150, 200].map((n, i) => ['Torque.X[' + i + ']', 0xfff8 + 2 * i, n, n * 10, 'rpm']),
  ['Torque.Y[0]', 0xfffe, -20, -20, '°C'],
  ['Torque.Y[1]', 0xffff, 30, 30, '°C'],
  ['FanDuty', 0x10010, 3, 30, '%'],
  ['HeatLevel', 0x10010, 6, 6, ''],
]
const addresses = [
  0xfff2,
  0xfff3,
  ...Array.from({ length: 20 }, (_, i) => 0xfff8 + i),
  0x10010,
  0x10011,
]

describe.each(['hex', 's19'] as const)('A2L.07 · %s', (fmt) => {
  it('reads agreed values across banks and counts shared words once, including empty spans', async () => {
    const r = await run(fmt)
    expect(r).toMatchObject({
      profile: 'A2L.07/1',
      format: fmt,
      module: 'ECM_01',
      target: pin.target,
      base: 0xff00,
      a2lSha256: sha(a2l),
      mapSha256: sha(plan),
    })
    expect(r.cells.map((c) => [c.key, c.addr, c.raw, c.value, c.unit])).toEqual(fields)
    expect(
      r.segments.map((s) => [s.name, s.start, s.length, s.parameter, s.foreign, s.gap]),
    ).toEqual([
      ['Boot', 0xff00, 64, 0, 16, 48],
      ['Cal', 0xfff0, 48, 24, 8, 16],
    ])
    const original = JSON.parse(
      execFileSync('python3', ['scripts/read-exchange.py', fmt], {
        input: example(fmt),
        encoding: 'utf8',
      }),
    )
    for (const s of r.segments) {
      let cursor = s.start
      for (const range of s.ranges) {
        expect(range.start).toBe(cursor)
        expect(range.length).toBeGreaterThan(0)
        for (let i = 0; i < range.length; i++, cursor++)
          expect(range.kind).toBe(
            addresses.includes(cursor) ? 'parameter' : cursor in original ? 'foreign' : 'gap',
          )
      }
      expect(cursor).toBe(s.start + s.length)
    }
    expect(Object.keys(original)).toHaveLength(48)
    expect(r).not.toHaveProperty('ticket')
    expect(r).not.toHaveProperty('bytes')
    expect(JSON.stringify(r)).not.toContain('DEADBEEF')
  })
  it('does not expose foreign bytes, header, entry point or unused bits', async () => {
    const other = changed(fmt, (b) => {
      b.set(0xff00, 255)
      b.set(0x1000c, 1)
      b.set(0x10010, 6)
      b.set(0x10011, 24)
    })
    expect(await run(fmt, other)).toEqual(await run(fmt))
  })
  it('rejects every missing parameter byte, including zero and the start of a word', async () => {
    for (const addr of addresses)
      await expect(
        run(
          fmt,
          changed(fmt, (b) => b.delete(addr)),
        ),
      ).rejects.toThrow('IMAGE_MISSING')
  })
  it('requires the complete agreed identity and terminator, even when parameters match', async () => {
    for (const addr of [0xff08, 0xff0f, 0xff10]) {
      await expect(
        run(
          fmt,
          changed(fmt, (b) => b.delete(addr)),
        ),
      ).rejects.toThrow('IMAGE_TARGET')
      await expect(
        run(
          fmt,
          changed(fmt, (b) => b.set(addr, 65)),
        ),
      ).rejects.toThrow('IMAGE_TARGET')
    }
  })
  it('rejects addresses outside the map, including a hole between segments', async () => {
    for (const a of [0xfeff, 0xff40, 0xffef, 0x10020])
      await expect(
        run(
          fmt,
          changed(fmt, (b) => b.set(a, 0)),
        ),
      ).rejects.toThrow('IMAGE_OUTSIDE')
    await expect(
      run(
        fmt,
        changed(fmt, (b) => b.delete(0xff00)),
      ),
    ).rejects.toThrow('IMAGE_BASE')
  })
  it('rejects even identical duplicate records in foreign code, corruption and missing termination', async () => {
    const text = example(fmt)
    const record = text
      .split('\n')
      .find((l) => (fmt === 'hex' ? l.slice(7, 9) === '00' : /^S[123]/.test(l)))!
    await expect(run(fmt, text.replace(record, record + '\n' + record))).rejects.toThrow('ADDRESS')
    await expect(
      run(fmt, text.replace(record, record.slice(0, -2) + (record.endsWith('00') ? '01' : '00'))),
    ).rejects.toThrow('CHECKSUM')
    await expect(run(fmt, text.trim().split('\n').slice(0, -1).join('\n'))).rejects.toThrow(
      'FORMAT',
    )
  })
  it('does not relax value imports, patch permissions, axis or physical limits', async () => {
    const s = parseA2L(a2l)
    expect(() => readImage(s, decode(example(fmt), fmt))).toThrow('ADDRESS')
    expect(() =>
      patchImage(example(fmt), fmt, s, { IdleSpeed: 900 }, ['IdleSpeed'], false),
    ).toThrow('PATCH_SCOPE')
    await expect(
      run(
        fmt,
        changed(fmt, (b) => b.set(0xfffb, 90)),
      ),
    ).rejects.toThrow('STD_AXIS')
    await expect(
      run(
        fmt,
        changed(fmt, (b) => b.set(0xfff3, 255)),
      ),
    ).rejects.toThrow('IMAGE_LIMIT')
  })
})

describe('A2L.07 · independent confirmation and complete map', () => {
  it('requires separate target, explicit base and the exact map pin', async () => {
    for (const [key, value, reason] of [
      ['target', 'ORION-W1', 'IMAGE_TARGET'],
      ['base', '', 'IMAGE_BASE'],
      ['base', '0xFF01', 'IMAGE_BASE'],
      ['base', '65280.0', 'IMAGE_BASE'],
      ['mapSha256', '0'.repeat(64), 'IMAGE_PIN'],
    ] as const)
      await expect(
        partialImage({ ...inputs(), confirmation: { ...pin, [key]: value } }),
      ).rejects.toThrow(reason)
    await expect(partialImage({ ...inputs(), a2l: file(a2l + ' ', 'x.a2l') })).rejects.toThrow(
      'IMAGE_A2L',
    )
    await expect(
      partialImage({ ...inputs(), image: file(example('hex'), 'app.bin') }),
    ).rejects.toThrow('IMAGE_FILES')
    expect(await partialImage({ ...inputs(), confirmation: { ...pin, base: '65280' } })).toEqual(
      await run(),
    )
  })
  it('rejects malformed, ambiguous or unknown map data even with a new digest', async () => {
    for (const bad of [
      '{',
      plan.replace('{', '{"base":0,'),
      plan.replace('{', '{"write":true,'),
      plan.replace('65280', '65280.000000000001'),
    ])
      await expect(partialImage(inputs('hex', example('hex'), bad))).rejects.toThrow('IMAGE_MAP')
  })
  it('rejects overlap, aliasing, wraparound, missing or mismatched segments', async () => {
    await expect(modify((m) => (m.segments[0]!.length = 241))).rejects.toThrow('IMAGE_MAP')
    await expect(modify((m) => (m.segments[1]!.name = 'Boot'))).rejects.toThrow('IMAGE_MAP')
    await expect(
      modify((m) =>
        m.segments.push({ name: 'High', role: 'firmware', start: 0xffffffff, length: 2 }),
      ),
    ).rejects.toThrow('IMAGE_MAP')
    await expect(modify((m) => m.segments[1]!.length++)).rejects.toThrow('IMAGE_MAP')
    await expect(modify((m) => (m.segments[1]!.role = 'firmware'))).rejects.toThrow('IMAGE_MAP')
    await expect(modify((m) => (m.segments = []))).rejects.toThrow('IMAGE_MAP')
    await expect(modify((m) => (m.epkAddress = 0xfff0))).rejects.toThrow('IMAGE_TARGET')
  })
  it('does not silently add an unlisted characteristic, lose a field or relocate a cell', async () => {
    await expect(modify((m) => m.cells.pop())).rejects.toThrow('IMAGE_CELLS')
    await expect(modify((m) => (m.cells[2]!.addr += 2))).rejects.toThrow('IMAGE_CELLS')
    await expect(modify((m) => (m.cells[0] = m.cells[1]!))).rejects.toThrow('IMAGE_CELLS')
    await expect(modify((m) => (m.module = 'TCM_01'))).rejects.toThrow('IMAGE_TARGET')
    await expect(modify(() => {}, a2l.replace('0xFFF2', '0xFF00'))).rejects.toThrow('IMAGE_CELLS')
  })
  it('checks A2L identity against the actual marker, refusing ambiguous metadata', async () => {
    for (const altered of [
      a2l.replace('ORION-W2', 'ORION-W1'),
      a2l.replace('0xFF08', '0xFF09'),
      a2l.replace('ADDR_EPK', 'EPK "ORION-W2" ADDR_EPK'),
      a2l.replace('ADDR_EPK', 'ADDR_EPK 0xFF08 ADDR_EPK'),
    ])
      await expect(modify(() => {}, altered)).rejects.toThrow('IMAGE_TARGET')
  })
  it('accepts a pinned indirect curve and stops when the pointer targets other data', async () => {
    const source = readFileSync('examples/a2l-dynamic/indirect.a2l', 'utf8').replace(
      'MOD_PAR ""',
      'MOD_PAR "" EPK "ORION-W2" ADDR_EPK 0xFF08',
    )
    const image = decode(readFileSync('examples/a2l-dynamic/indirect.s19', 'utf8'), 's19')
    for (const [a, b] of decode(example('hex'), 'hex').bytes) if (a < 0xff40) image.bytes.set(a, b)
    const check = () =>
      modify(
        (m) => {
          m.module = 'ECU'
          m.base = 0x2000
          m.segments[1] = { role: 'calibration', name: 'Cal', start: 0x2000, length: 256 }
          m.segments.reverse()
          m.cells = Array.from({ length: 6 }, (_, i) => ({
            key: (i < 3 ? 'Torque' : 'Torque.X') + '[' + (i % 3) + ']',
            addr: (i < 3 ? 0x2080 : 0x2040) + 2 * (i % 3),
          }))
        },
        source,
        's19',
        serializeImage(image, 's19'),
      )
    expect((await check()).segments[0]).toMatchObject({ parameter: 12, foreign: 12, gap: 232 })
    image.bytes.set(0x2008, 0x90)
    for (let i = 0; i < 6; i++) image.bytes.set(0x2090 + i, image.bytes.get(0x2080 + i)!)
    await expect(check()).rejects.toThrow('IMAGE_CELLS')
  })
})

it('bounds large sparse and fragmented inputs before returning any report', async () => {
  await expect(
    modify((m) =>
      m.segments.push({ role: 'firmware', name: 'Huge', start: 0x20000, length: 33554432 }),
    ),
  ).rejects.toThrow('IMAGE_BUDGET')
  const huge = new File(['x'], 'large.hex')
  Object.defineProperty(huge, 'size', { value: 97 * 1024 * 1024 })
  await expect(partialImage({ ...inputs(), image: huge })).rejects.toThrow('IMAGE_BUDGET')
  await expect(run('hex', ' '.repeat(540) + example('hex'))).rejects.toThrow('FORMAT')
  const text = changed('hex', (b) => {
    for (let i = 0; i < 17000; i++) b.set(0x20000 + i * 2, 0)
  })
  await expect(
    modify(
      (m) => m.segments.push({ role: 'firmware', name: 'Split', start: 0x20000, length: 34000 }),
      a2l,
      'hex',
      text,
    ),
  ).rejects.toThrow('IMAGE_BUDGET')
})
it('streams more than two million foreign bytes across short, split and out-of-order lines', async () => {
  const head = example('hex').trim().split('\n').slice(0, -1)
  const payload = '00'.repeat(128)
  const parts: string[] = []
  const hex = (n: number, size: number) => n.toString(16).padStart(size, '0')
  for (let bank = 33; bank >= 2; bank--) {
    parts.push(':02000004' + hex(bank, 4) + hex((-6 - bank) & 255, 2))
    for (let i = 0; i < 65536; i += 128)
      parts.push(':80' + hex(i, 4) + '00' + payload + hex((-128 - (i >> 8) - i) & 255, 2))
  }
  const text = [...head, ...parts, ':00000001FF'].join('\r\n')
  expect(() => decode(text, 'hex')).toThrow('SIZE')
  const r = await modify(
    (m) => m.segments.push({ role: 'firmware', name: 'Code', start: 0x20000, length: 2097152 }),
    a2l,
    'hex',
    text,
  )
  expect(r.segments[2]).toMatchObject({
    parameter: 0,
    foreign: 2097152,
    gap: 0,
    ranges: [{ kind: 'foreign', start: 0x20000, length: 2097152 }],
  })
  expect(JSON.stringify(r).length).toBeLessThan(5000)
}, 15000)

it('a diagnostic request invalidates staged writes even on failure, never saving or changing a project', async () => {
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
  const request = <R extends Request>(r: R) => exec(r) as Promise<Replies[R['op']]>
  const ctx = { v: 'Base', expected }
  for (const valid of [true, false]) {
    const previous = await request({ ...ctx, op: 'import', file: file(a2l, 'orion.a2l') })
    const check = { ...ctx, op: 'partialImage', input: inputs() } as const
    if (valid) expect(await request(check)).toEqual(await run())
    else
      await expect(
        request({ ...check, input: { ...inputs(), confirmation: { ...pin, target: 'x' } } }),
      ).rejects.toThrow('IMAGE_TARGET')
    await expect(
      request({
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
    await expect(request({ ...check, expected: 'changed' })).rejects.toThrow('STALE')
  }
  expect(saves).toBe(0)
  expect(inspect(p, 'Base').raw).toEqual({ X: 1, Y: 2 })
  expect(tip(p)).toBe(expected)
})

it('points to the first missing byte in an agreed cell without returning a partial report', async () => {
  await expect(
    run(
      'hex',
      changed('hex', (b) => b.delete(0x10008)),
    ),
  ).rejects.toThrow('IMAGE_MISSING: Torque[4] @ 0x00010008')
})
it('refuses address translation, indirect vendor rules and unknown module blocks', async () => {
  for (const source of [
    a2l.replace('EPK "', 'OFFSET 8 EPK "'),
    a2l.replace(
      '/end MOD_PAR',
      '/begin MEMORY_LAYOUT DATA 0 1 -1 -1 -1 -1 -1 /end MEMORY_LAYOUT /end MOD_PAR',
    ),
    a2l.replace('/end MODULE', '/begin INSTANCE Z "" Hidden 0xFFF0 /end INSTANCE /end MODULE'),
    a2l.replace('/end MODULE', '/begin IF_DATA CustomOffset 4 /end IF_DATA /end MODULE'),
    a2l.replace('BYTE_ORDER MSB_FIRST', 'BYTE_ORDER MSB_FIRST BYTE_ORDER MSB_LAST'),
  ])
    await expect(modify(() => {}, source)).rejects.toThrow('IMAGE_A2L')
})
it.each(['hex', 's19'] as const)(
  'handles sparse %s data up to the last 32-bit address, without allocating the space between segments',
  async (fmt) => {
    const text = changed(fmt, (b) => b.set(0xffffffff, 99))
    const r = await modify(
      (m) => m.segments.push({ name: 'Last', start: 0xfffffffe, length: 2, role: 'firmware' }),
      a2l,
      fmt,
      text,
    )
    expect(r.segments[2]).toMatchObject({
      gap: 1,
      foreign: 1,
      parameter: 0,
      ranges: [
        { start: 0xfffffffe, length: 1, kind: 'gap' },
        { start: 0xffffffff, length: 1, kind: 'foreign' },
      ],
    })
  },
)
it('does not silently consume bytes in calibration through an undeclared segment, including within a single record', async () => {
  const text = changed('hex', (b) => {
    b.set(0xff3f, 1)
    b.set(0xff40, 2)
    b.set(0xff41, 3)
  })
  const r = await modify(
    (m) => m.segments.splice(1, 0, { name: 'Next', start: 0xff40, length: 2, role: 'firmware' }),
    a2l,
    'hex',
    text,
  )
  expect(r.segments[1]).toMatchObject({ gap: 0, foreign: 2, parameter: 0 })
  await expect(
    modify(
      (m) => m.segments.splice(1, 0, { name: 'Next', start: 0xff41, length: 1, role: 'firmware' }),
      a2l,
      'hex',
      text,
    ),
  ).rejects.toThrow('IMAGE_OUTSIDE')
})
