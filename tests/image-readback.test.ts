import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { z } from 'zod'
import {
  checkImageReadback,
  imagePlan,
  imageCapture,
  imageReceipt,
  type ImageTrial,
  type ImagePlan,
  type ImageCapture,
  type ImageReceipt,
} from '../contracts/e7/image-readback'
import { partialImage } from '../src/partial-image'

const folder = 'examples/e7/image-readback/'
const fixture = 'examples/partial-image/orion.'
const hash = (v: string | Uint8Array) => createHash('sha256').update(v).digest('hex')
const read = (name: string) => readFileSync(folder + name, 'utf8')
const decode = (name: string) => JSON.parse(read(name + '.json'))
const doc = (obj: unknown) => JSON.stringify(obj, null, 2) + '\n'
function sample(): ImageTrial {
  const file = (path: string) => new File([readFileSync(path)], path.split('/').pop()!)
  return {
    pin: file(folder + 'plan.sha256'),
    plan: file(folder + 'plan.json'),
    a2l: file(fixture + 'a2l'),
    map: file(fixture + 'bin.map.json'),
    image: file(fixture + 'bin'),
    receipt: file(folder + 'receipt.json'),
    capture: file(folder + 'capture.json'),
  }
}
type Docs = { p: ImagePlan; c: ImageCapture; r: ImageReceipt }
// Update only synthetic links so a failed outer checksum cannot hide a semantic mistake.
function changed(edit: (v: Docs) => void, format: 'bin' | 'hex' | 's19' = 'bin') {
  const input = sample()
  const d: Docs = { p: decode('plan'), c: decode('capture'), r: decode('receipt') }
  const { p, c, r } = d
  if (format !== 'bin') {
    const image = readFileSync(fixture + format),
      map = readFileSync(fixture + 'map.json')
    input.image = new File([image], 'full.' + format)
    input.map = new File([map], 'orion.map.json')
    for (const ctx of [p, c])
      Object.assign(ctx, {
        imageFormat: format,
        imageBytes: image.length,
        imageBlocks: [hash(image)],
        mapSha256: hash(map),
      })
  }
  edit(d)
  const plan = doc(p)
  r.planSha256 = c.planSha256 = hash(plan)
  const capture = doc(c)
  r.captureSha256 = hash(capture)
  return {
    ...input,
    pin: new File([r.planSha256], 'plan.sha256'),
    plan: new File([plan], 'plan.json'),
    capture: new File([capture], 'capture.json'),
    receipt: new File([doc(r)], 'receipt.json'),
  }
}
const torque = (c: ImageCapture) => c.values.find((v) => v.key === 'Torque[4]')!
const ok = {
  profile: 'E7.1b/1',
  fieldAcceptance: 'open',
  ok: true,
  total: 14,
  checked: 14,
  differences: [],
}
const run = checkImageReadback

describe('E7.1b · compare a pinned full image with a separate observation', () => {
  it('returns only counters and fixed status fields for the original complete sample', async () => {
    expect(await run(sample())).toEqual(ok)
    const c: ImageCapture = decode('capture')
    expect(torque(c)).toMatchObject({
      address: 65544,
      raw: '300',
      physical: '300',
      unit: 'Nm',
      indices: [1, 1],
      axes: [
        { ref: 'Torque.X[1]', value: '1500' },
        { ref: 'Torque.Y[1]', value: '30' },
      ],
    })
  })
  it.each(['hex', 's19', 'bin'] as const)(
    'compares all %s cells by key, independent of order',
    async (fmt) => {
      expect(
        await run(
          changed(({ c, p }) => {
            c.values.reverse()
            p.cells.reverse()
          }, fmt),
        ),
      ).toEqual(ok)
    },
  )
  it.each<[string, (c: ImageCapture) => void]>([
    ['address', (c) => (torque(c).address += 2)],
    ['axes', (c) => (torque(c).axes[0]!.value = '2000')],
    ['axes', (c) => torque(c).axes.reverse()],
    ['axes', (c) => (torque(c).axes[0]!.ref = 'Torque.X[2]')],
    ['indices', (c) => (torque(c).indices[0] = 2)],
    ['raw', (c) => (torque(c).raw = '300.00000000000000001')],
    ['physical', (c) => (torque(c).physical = '301')],
    ['unit', (c) => (torque(c).unit = 'Nmm')],
    ['size', (c) => (torque(c).size = 1)],
    ['bitMask', (c) => (c.values.find((v) => v.key === 'HeatLevel')!.bitMask = '0x0038')],
    ['missing', (c) => c.values.splice(0, 1)],
  ])('stops on %s with all digests valid', async (field, edit) => {
    const r = await run(changed(({ c }) => edit(c)))
    expect(r).toEqual({
      ...ok,
      ok: false,
      checked: 13,
      differences: [{ field, count: 1 }],
      issue: { code: 'DIFFERENCE', field },
    })
  })
  it('counts each bad cell once, gives every affected field and leaks no original data', async () => {
    const r = await run(
      changed(({ c }) => {
        const t = torque(c)
        t.address++
        t.raw = '999'
        t.unit = 'SECRET'
        c.values.find((v) => v.key === 'IdleSpeed')!.address++
      }),
    )
    expect(r.checked).toBe(12)
    expect(r.differences).toEqual([
      { field: 'address', count: 2 },
      { field: 'unit', count: 1 },
      { field: 'raw', count: 1 },
    ])
    expect(JSON.stringify(r)).not.toMatch(
      /SECRET|Torque|IdleSpeed|ORION|0x00|300|999|6554|[0-9a-f]{64}/,
    )
  })
  it.each<[string, (d: Docs) => void, string]>([
    ['reader', ({ r, c, p }) => (r.readBy = c.readBy = p.preparedBy.toUpperCase()), 'RECEIPT'],
    ['early', ({ r, c, p }) => (r.readAt = c.readAt = p.frozenAt), 'RECEIPT'],
    ['different reader', ({ r }) => (r.readBy = 'Third'), 'BINDING'],
    ['different time', ({ r }) => (r.readAt = '2026-12-31T12:23:59Z'), 'BINDING'],
    ['tool', ({ c }) => (c.tool.version = '77.2'), 'BINDING'],
    ['configuration', ({ c }) => (c.tool.configuration = 'OTHER'), 'BINDING'],
    ['target', ({ c }) => (c.target = 'ORION-W1'), 'BINDING'],
    ['revision', ({ c }) => (c.revision = 'SERIES'), 'BINDING'],
    ['run', ({ c }) => (c.run = 'OLD'), 'BINDING'],
    ['project', ({ c }) => (c.project = 'OTHER'), 'BINDING'],
    ['wrong map', ({ p, c }) => (p.mapSha256 = c.mapSha256 = '0'.repeat(64)), 'SOURCE'],
    ['wrong A2L', ({ p, c }) => (p.a2lSha256 = c.a2lSha256 = '0'.repeat(64)), 'ORIGINAL'],
    ['wrong base', ({ p, c }) => (p.base = c.base = 0), 'SOURCE'],
    ['wrong module', ({ p, c }) => (p.module = c.module = 'TCM_01'), 'ORIGINAL'],
    ['wrong image', ({ p, c }) => (p.imageBlocks = c.imageBlocks = ['a'.repeat(64)]), 'ORIGINAL'],
    [
      'surplus block',
      ({ p, c }) => (p.imageBlocks = c.imageBlocks = [...p.imageBlocks, 'a'.repeat(64)]),
      'ORIGINAL',
    ],
    [
      'wrong address in both',
      ({ p, c }) => (torque(c).address = ++p.cells.find((x) => x.key === 'Torque[4]')!.address),
      'SCOPE',
    ],
    [
      'wrong operating point in both',
      ({ p, c }) =>
        (torque(c).axes[0]!.value = p.cells.find((x) => x.key === 'Torque[4]')!.axes[0]!.value =
          '2000'),
      'SCOPE',
    ],
    [
      'omitted cell in both',
      ({ p, c }) => {
        p.cells.pop()
        c.values.shift()
      },
      'SCOPE',
    ],
    ['duplicate plan', ({ p }) => (p.cells[0] = p.cells[1]!), 'SCOPE'],
    ['duplicate capture', ({ c }) => c.values.push(c.values[0]!), 'DUPLICATE'],
    ['extra cell', ({ c }) => (c.values[0]!.key = 'Extra'), 'EXTRA'],
  ])('fails closed without a single confirmed cell on %s', async (_, edit, code) => {
    const r = await run(changed(edit))
    expect(r).toMatchObject({
      ok: false,
      fieldAcceptance: 'open',
      checked: 0,
      issue: { code },
      differences: [],
    })
  })
  it('rejects a stale plan, stale receipt or relabelled observation', async () => {
    const x = changed(({ p }) => (p.revision = 'R-8'))
    expect((await run({ ...x, pin: sample().pin })).issue?.code).toBe('PIN')
    expect((await run({ ...x, receipt: sample().receipt })).issue?.code).toBe('BINDING')
    const old = decode('receipt')
    old.planSha256 = await x.pin.text()
    expect(
      (
        await run({
          ...x,
          receipt: new File([doc(old)], 'receipt.json'),
          capture: sample().capture,
        })
      ).issue?.code,
    ).toBe('BINDING')
  })
  it('checks original bytes including a harmless line ending change in the record image', async () => {
    const x = changed(() => {}, 'hex')
    x.image = new File([(await x.image.text()).replace('\n', '\r\n')], 'orion.hex')
    expect((await run(x)).issue?.code).toBe('ORIGINAL')
  })
  it('distinguishes two valid images with the same cells and different firmware bytes', async () => {
    const x = changed(() => {}, 'hex')
    const image = new File([(await x.image.text()).replace('DEADBEEFC5', 'DFADBEEFC4')], 'test.hex')
    const p: ImagePlan = JSON.parse(await x.plan.text())
    const confirmation = { target: p.target, base: String(p.base), mapSha256: p.mapSha256 }
    expect(await partialImage({ ...x, image, confirmation })).toEqual(
      await partialImage({ ...x, confirmation }),
    )
    expect((await run({ ...x, image })).issue).toEqual({ code: 'ORIGINAL', field: 'image' })
  })
  it('reconstructs the axis from actual bytes even when plan and capture agree on a stale point', async () => {
    const hex = readFileSync(fixture + 'hex', 'utf8').replace('009600C8EC1E35', '00A500C8EC1E26')
    const x = changed(({ p, c }) => (p.imageBlocks = c.imageBlocks = [hash(hex)]), 'hex')
    x.image = new File([hex], 'orion.hex')
    expect((await run(x)).issue).toEqual({ code: 'SCOPE', field: 'axes' })
  })
  it('checks block order and the exact unpadded tail beyond one MiB', async () => {
    const first = (' '.repeat(255) + '\n').repeat(4096)
    const tail = readFileSync(fixture + 'hex', 'utf8')
    const blocks = [hash(first), hash(tail)]
    const make = (digests: string[], last = tail) => {
      const x = changed(({ p, c }) => {
        p.imageBlocks = c.imageBlocks = digests
        p.imageBytes = c.imageBytes = first.length + tail.length
      }, 'hex')
      return { ...x, image: new File([first, last], 'orion.hex') }
    }
    expect(await run(make(blocks))).toEqual(ok)
    expect((await run(make(blocks.toReversed()))).issue?.code).toBe('ORIGINAL')
    expect((await run(make(blocks, tail.replace('DEADBEEFC5', 'DFADBEEFC4')))).issue?.code).toBe(
      'ORIGINAL',
    )
  })
  it('rejects a genuine full-image report returned as capture even with a matching receipt', async () => {
    const x = sample(),
      p = decode('plan')
    const echo = doc(
      await partialImage({
        ...x,
        confirmation: { target: p.target, base: String(p.base), mapSha256: p.mapSha256 },
      }),
    )
    expect(echo).toBe(read('echo.json'))
    const receipt = { ...decode('receipt'), captureSha256: hash(echo) }
    expect(
      (
        await run({
          ...x,
          capture: new File([echo], 'capture.json'),
          receipt: new File([doc(receipt)], 'receipt.json'),
        })
      ).issue?.code,
    ).toBe('ECHO')
  })
  it('rejects malformed, oversized, duplicate-key and non-canonical inputs without exception text', async () => {
    const x = sample()
    for (const plan of [
      '{',
      read('plan.json').replace('{', '{"run":"SECRET",'),
      read('plan.json').replace('65544', '65544.00000000000001'),
      'x'.repeat(262145),
    ]) {
      const r = await run({
        ...x,
        plan: new File([plan], 'plan.json'),
        pin: new File([hash(plan)], 'pin.sha256'),
      })
      expect(r.issue?.code).toBe('INPUT')
      expect(JSON.stringify(r)).not.toContain('SECRET')
    }
    expect(
      (await run(changed(({ c }) => Reflect.deleteProperty(torque(c), 'raw')))).issue?.code,
    ).toBe('INPUT')
  })
  it('ships matching strict JSON schemas', () => {
    for (const [name, schema] of Object.entries({
      plan: imagePlan,
      receipt: imageReceipt,
      capture: imageCapture,
    })) {
      expect(z.toJSONSchema(schema)).toEqual(
        JSON.parse(readFileSync('contracts/e7/image-' + name + '.schema.json', 'utf8')),
      )
    }
  })
})

it('confirms the published positive and negative pairs with a separate fixed-offset BIN reader', () => {
  const check = spawnSync('python3', ['scripts/check-image-readback.py'], { encoding: 'utf8' })
  expect(check.status, check.stderr).toBe(0)
  expect(check.stdout).toContain('14/14, 13/14 (axes)')
})

it('CLI is identical to the reader and distinguishes mismatches from input errors', async () => {
  const base = [
    folder + 'plan.sha256',
    folder + 'plan.json',
    fixture + 'a2l',
    fixture + 'bin.map.json',
    fixture + 'bin',
  ]
  const args = [...base, folder + 'receipt.json', folder + 'capture.json']
  function cli(paths: string[], status: number) {
    const r = spawnSync(process.execPath, ['scripts/check-image-readback.mjs', ...paths], {
      encoding: 'utf8',
    })
    expect(r.status, r.stderr).toBe(status)
    expect(r.stderr).toBe('')
    expect(r.stdout).not.toContain('orion')
    return JSON.parse(r.stdout)
  }
  expect(cli(args, 0)).toEqual({ version: 1, ...ok })
  expect(
    cli([...base, folder + 'shift.receipt.json', folder + 'shift.capture.json'], 2),
  ).toMatchObject({ checked: 13, issue: { field: 'axes' } })
  expect(cli(args.slice(1), 1)).toMatchObject({ error: 'USAGE' })
  expect(cli([...args.slice(0, 6), 'not-here'], 1)).toMatchObject({ error: 'FILE' })
}, 30000)
