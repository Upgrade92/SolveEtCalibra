import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { partialImage, type ImageInput, type ImageMap } from '../src/partial-image'

const fixture = (ext: string) => readFileSync('examples/partial-image/orion.' + ext)
const digest = (data: string | Uint8Array) => createHash('sha256').update(data).digest('hex')
const bytes = fixture('bin')
const original = fixture('bin.map.json').toString()
const pin = '485c5e13ab3ab0b9d87cc0515210526f31eb2aa2246b18507c3dcd5892d55db4'
type Plan = Extract<ImageMap, { profile: 'A2L.07b/1' }>

function files(data = bytes, map = original, ext = 'bin'): ImageInput {
  return {
    a2l: new File([fixture('a2l')], 'ecm.a2l'),
    image: new File([data], 'flash.' + ext),
    map: new File([map], 'ecm.json'),
    confirmation: { base: '0xFF00', target: 'ORION-W2', mapSha256: digest(map) },
  }
}

// Reconfirm a modified synthetic plan to isolate structural checks from the pin check.
function edit(change: (p: Plan) => void, data = bytes) {
  const plan: Plan = JSON.parse(original)
  change(plan)
  return files(data, JSON.stringify(plan))
}

describe('A2L.07b · explicitly mapped binary images', () => {
  it('reproduces all cells, raw values, shared words and every range in both record formats', async () => {
    expect(digest(original)).toBe(pin)
    const result = await partialImage(files(bytes, original, 'BIN'))
    expect(result).toMatchObject({
      format: 'bin',
      profile: 'A2L.07b/1',
      base: 0xff00,
      target: 'ORION-W2',
      mapSha256: pin,
    })
    expect(result.cells).toHaveLength(14)
    expect(result.cells.find((c) => c.key === 'Torque[4]')).toMatchObject({
      addr: 0x10008,
      raw: 300,
      value: 300,
      unit: 'Nm',
    })
    // This word spans two independently verified file ranges.
    expect(bytes.readUInt16BE(37)).toBe(300)
    expect(result.fileRanges).toEqual([
      { offset: 0, start: 0xff00, length: 4 },
      { offset: 4, start: 0xff08, length: 9 },
      { offset: 13, start: 0xff3d, length: 3 },
      { offset: 16, start: 0xfff0, length: 5 },
      { offset: 21, start: 0xfff8, length: 8 },
      { offset: 29, start: 0x10000, length: 9 },
      { offset: 38, start: 0x10009, length: 10 },
    ])
    for (const fmt of ['hex', 's19']) {
      const other = await partialImage(files(fixture(fmt), fixture('map.json').toString(), fmt))
      expect(result.cells).toEqual(other.cells)
      expect(result.segments).toEqual(other.segments)
      expect(other).not.toHaveProperty('fileRanges')
    }
    const report = JSON.stringify(result)
    expect(report).not.toContain('flash.')
    expect(report).not.toContain('DEADBEEF')
    expect(report).not.toContain(JSON.parse(original).ranges[0].sha256)
    expect(result).not.toHaveProperty('ticket')
    expect(result).not.toHaveProperty('bytes')
  })

  it('requires the correct profile and never falls back to a flat binary at base zero', async () => {
    await expect(partialImage(files(bytes, fixture('map.json').toString()))).rejects.toThrow(
      'IMAGE_FILES',
    )
    await expect(partialImage(files(fixture('hex'), original, 'hex'))).rejects.toThrow(
      'IMAGE_FILES',
    )
    await expect(partialImage(files(bytes, original, 'raw'))).rejects.toThrow('IMAGE_FILES')
    await expect(
      partialImage(files(bytes, original.replace('"ranges"', '"blocks"'))),
    ).rejects.toThrow('IMAGE_MAP')
  })

  it.each([
    ['base', '', 'IMAGE_BASE'],
    ['base', '0xFF01', 'IMAGE_BASE'],
    ['base', '0', 'IMAGE_BASE'],
    ['mapSha256', '0'.repeat(64), 'IMAGE_PIN'],
    ['target', 'ORION-W1', 'IMAGE_TARGET'],
  ] as const)('rejects independent %s = %s', async (key, value, reason) => {
    const input = files()
    input.confirmation[key] = value
    await expect(partialImage(input)).rejects.toThrow(reason)
  })

  it('rejects changed routing with the old pin before reading a single file range', async () => {
    const input = edit((p) => p.ranges[1]!.start++)
    input.confirmation.mapSha256 = pin
    input.image.slice = () => {
      throw Error('unexpected read')
    }
    await expect(partialImage(input)).rejects.toThrow('IMAGE_PIN')
  })

  it.each<[string, (plan: Plan) => void, string]>([
    ['no ranges', (p) => p.ranges.splice(0), 'IMAGE_MAP'],
    ['too many ranges', (p) => (p.ranges = Array(1025).fill(p.ranges[0])), 'IMAGE_MAP'],
    ['oversized block', (p) => (p.ranges[0]!.length = 1024 * 1024 + 1), 'IMAGE_BUDGET'],
    ['zero length', (p) => (p.ranges[0]!.length = 0), 'IMAGE_MAP'],
    ['fractional offset', (p) => (p.ranges[0]!.offset = 0.25), 'IMAGE_MAP'],
    ['negative offset', (p) => (p.ranges[0]!.offset = -1), 'IMAGE_MAP'],
    ['missing checksum', (p) => Reflect.deleteProperty(p.ranges[0]!, 'sha256'), 'IMAGE_MAP'],
    ['extra field', (p) => Object.assign(p.ranges[0]!, { fill: 0 }), 'IMAGE_MAP'],
    ['unassigned prefix', (p) => (p.ranges[0]!.offset = 1), 'IMAGE_BIN_MAP'],
    ['skipped file byte', (p) => p.ranges[1]!.offset++, 'IMAGE_BIN_MAP'],
    ['overlap in file', (p) => p.ranges[1]!.offset--, 'IMAGE_BIN_MAP'],
    ['duplicate block', (p) => p.ranges.push(p.ranges[0]!), 'IMAGE_BIN_MAP'],
    [
      'swapped file blocks',
      (p) => p.ranges.splice(1, 2, p.ranges[2]!, p.ranges[1]!),
      'IMAGE_BIN_MAP',
    ],
    [
      'swapped destinations',
      (p) => {
        p.ranges[4]!.start = 0x10000
        p.ranges[5]!.start = 0xfff8
      },
      'IMAGE_BIN_MAP',
    ],
    ['overlap at destination', (p) => p.ranges[6]!.start--, 'IMAGE_BIN_MAP'],
    ['32-bit overflow', (p) => (p.ranges[6]!.start = 0xffffffff), 'IMAGE_BIN_MAP'],
    ['segment crossing', (p) => p.ranges[2]!.start++, 'IMAGE_BIN_MAP'],
    ['outside segments', (p) => (p.ranges[2]!.start = 0xff80), 'IMAGE_BIN_MAP'],
    ['missing base byte', (p) => p.ranges[0]!.start++, 'IMAGE_BASE'],
  ])('stops before reading for %s even with a fresh pin', async (_, change, reason) => {
    const input = edit(change)
    input.image.slice = () => {
      throw Error('unexpected read')
    }
    await expect(partialImage(input)).rejects.toThrow(reason)
  })

  it('rejects duplicate JSON routing keys and integers rounded during decoding', async () => {
    for (const bad of ['"offset":0,"off\\u0073et":0', '"offset":1e-400'])
      await expect(
        partialImage(files(bytes, original.replace('"offset": 0', bad))),
      ).rejects.toThrow('IMAGE_MAP')
  })

  it('rejects every truncation, trailing bytes and short reads', async () => {
    for (let i = 1; i < bytes.length; i++)
      await expect(partialImage(files(bytes.subarray(0, i)))).rejects.toThrow('IMAGE_BIN_SIZE')
    await expect(partialImage(files(Buffer.concat([bytes, Buffer.of(0)])))).rejects.toThrow(
      'IMAGE_BIN_SIZE',
    )
    const input = files()
    input.image.slice = () => new Blob([bytes.subarray(0, 3)])
    await expect(partialImage(input)).rejects.toThrow('IMAGE_BIN_SIZE')
  })

  it('rejects empty or oversized BIN files without a block read', async () => {
    for (const size of [0, 32 * 1024 * 1024 + 1]) {
      const input = files()
      Object.defineProperty(input.image, 'size', { value: size })
      input.image.slice = () => {
        throw Error('unexpected read')
      }
      await expect(partialImage(input)).rejects.toThrow('IMAGE_BUDGET')
    }
  })

  it('checks every byte including foreign data and a swap of two valid torque words', async () => {
    for (let i = 0; i < bytes.length; i++) {
      const changed = Buffer.from(bytes)
      changed[i] = changed[i]! ^ 1
      await expect(partialImage(files(changed))).rejects.toThrow('IMAGE_BIN_DIGEST')
    }
    const swapped = Buffer.from(bytes)
    swapped.writeUInt16BE(20, 29)
    swapped.writeUInt16BE(10, 31)
    await expect(partialImage(files(swapped))).rejects.toThrow('IMAGE_BIN_DIGEST')
  })

  it('keeps 00 and FF as occupied data even next to an unmapped gap', async () => {
    const data = Buffer.from(bytes)
    data.set([0, 255, 255, 0])
    const result = await partialImage(
      edit((p) => (p.ranges[0]!.sha256 = digest(data.subarray(0, 4))), data),
    )
    expect(result.segments[0]!.ranges.slice(0, 2)).toEqual([
      { kind: 'foreign', start: 0xff00, length: 4 },
      { kind: 'gap', start: 0xff04, length: 4 },
    ])
  })

  it('validates identity, calibration coverage and axes after a verified read', async () => {
    const changed = Buffer.from(bytes)
    changed[12] = 255
    await expect(
      partialImage(edit((p) => (p.ranges[1]!.sha256 = digest(changed.subarray(4, 13))), changed)),
    ).rejects.toThrow('IMAGE_TARGET')
    await expect(partialImage(edit((p) => p.ranges[6]!.start++))).rejects.toThrow(
      'IMAGE_MISSING: Torque[4] @ 0x00010009',
    )
    changed.set(bytes)
    changed[24] = 50
    await expect(
      partialImage(edit((p) => (p.ranges[4]!.sha256 = digest(changed.subarray(21, 29))), changed)),
    ).rejects.toThrow('STD_AXIS')
  })

  it('reads only the confirmed slices and accepts the last address in uint32 space', async () => {
    const input = edit(
      (p) => {
        p.segments.push({
          start: 0xffffffff,
          length: 1,
          name: 'Last',
          role: 'firmware',
        })
        p.ranges.push({ start: 0xffffffff, offset: 48, length: 1, sha256: digest(Buffer.of(0xff)) })
      },
      Buffer.concat([bytes, Buffer.of(0xff)]),
    )
    const slice = input.image.slice.bind(input.image)
    const reads: number[][] = []
    input.image.arrayBuffer = async () => {
      throw Error('unbounded read')
    }
    input.image.slice = (start, end) => {
      reads.push([start!, end!])
      return slice(start, end)
    }
    const report = await partialImage(input)
    expect(report.segments[2]).toMatchObject({ start: 0xffffffff, foreign: 1, gap: 0 })
    expect(reads).toEqual([
      [0, 4],
      [4, 13],
      [13, 16],
      [16, 21],
      [21, 29],
      [29, 38],
      [38, 48],
      [48, 49],
    ])
  })
})
