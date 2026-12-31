import { z } from 'zod'
import { decodeDocument, maxBytes } from '../contracts/json'
import { address } from './protocol'
import { sha } from './digest'
import {
  axisKey,
  axisValue,
  indices,
  invalidAxisPoints,
  parseFullImageA2L,
  physical,
  readImage,
  safe,
  verbalText,
} from './formats'
import { check, recordDecoder, type Format } from './image'

const MiB = 1024 * 1024
const addr = z.int().min(0).max(0xffffffff)
const name = z.string().refine(safe)
const hash = z.string().regex(/^[a-f0-9]{64}$/)
const recordMap = z.strictObject({
  profile: z.literal('A2L.07/1'),
  module: name,
  target: z.string().regex(/^[A-Za-z0-9._-]{1,64}$/),
  epkAddress: addr,
  base: addr,
  a2lSha256: hash,
  segments: z
    .array(
      z.strictObject({
        name,
        role: z.enum(['calibration', 'firmware']),
        start: addr,
        length: z.int().positive(),
      }),
    )
    .min(1)
    .max(128),
  cells: z
    .array(z.strictObject({ key: name, addr }))
    .min(1)
    .max(4096),
})
const binaryMap = recordMap.extend({
  profile: z.literal('A2L.07b/1'),
  ranges: z
    .array(z.strictObject({ offset: addr, start: addr, length: z.int().positive(), sha256: hash }))
    .min(1)
    .max(1024),
})
const imageMap = z.discriminatedUnion('profile', [recordMap, binaryMap])
export type ImageMap = z.infer<typeof imageMap>
export type ImageInput = {
  a2l: File
  image: File
  map: File
  confirmation: { target: string; base: string; mapSha256: string }
}
export type ImageReport = Awaited<ReturnType<typeof partialImage>>
type Segment = ImageMap['segments'][number]
const kinds = ['gap', 'foreign', 'parameter'] as const
type Range = { kind: (typeof kinds)[number]; start: number; length: number }

async function bounded(file: File, max: number) {
  check(file.size > 0 && file.size <= max, 'IMAGE_BUDGET')
  const bytes = new Uint8Array(await file.arrayBuffer())
  check(bytes.length === file.size, 'IMAGE_FILES')
  return bytes
}

// The confirmation comes from a separate input, never from defaults in the map.
async function approved({ map, a2l, confirmation }: ImageInput) {
  const bytes = await bounded(map, maxBytes)
  const mapSha256 = await sha(bytes)
  check(confirmation?.mapSha256 === mapSha256, 'IMAGE_PIN')
  const decoded = decodeDocument(bytes)
  check('value' in decoded, 'IMAGE_MAP')
  const parsed = imageMap.safeParse(decoded.value)
  check(parsed.success, 'IMAGE_MAP')
  const plan = parsed.data
  check(plan.target === confirmation.target, 'IMAGE_TARGET')
  check(
    typeof confirmation.base === 'string' &&
      /^(?:0x[0-9a-f]{1,8}|0|[1-9]\d{0,9})$/i.test(confirmation.base) &&
      Number(confirmation.base) === plan.base &&
      plan.segments[0]!.start === plan.base,
    'IMAGE_BASE',
  )
  let end = 0,
    total = 0
  const names = new Set<string>()
  for (const s of plan.segments) {
    check(!names.has(s.name) && s.start >= end && s.start + s.length <= 2 ** 32, 'IMAGE_MAP')
    names.add(s.name)
    end = s.start + s.length
    total += s.length
  }
  check(total <= 32 * MiB, 'IMAGE_BUDGET')
  check(
    plan.segments.some((s) => s.role === 'calibration'),
    'IMAGE_MAP',
  )
  const marker = new TextEncoder().encode(plan.target + '\0')
  check(
    plan.segments.some(
      (s) =>
        s.role === 'firmware' &&
        plan.epkAddress >= s.start &&
        plan.epkAddress + marker.length <= s.start + s.length,
    ),
    'IMAGE_TARGET',
  )
  const source = await bounded(a2l, 8_000_000)
  check((await sha(source)) === plan.a2lSha256, 'IMAGE_A2L')
  try {
    return {
      plan,
      marker,
      mapSha256,
      text: new TextDecoder('utf-8', { fatal: true }).decode(source),
    }
  } catch {
    throw Error('A2L_ENCODING')
  }
}

// Keep line framing bounded even when the file has no newline. Only the
// record decoder sees the header, start address or text of a firmware line.
async function streamRecords(
  image: File,
  format: Format,
  accept: (at: number, data: number[]) => void,
) {
  const reader = recordDecoder(format, accept)
  const decoder = new TextDecoder('ascii')
  const chunk = 64 * 1024
  let tail = ''
  for (let i = 0; i < image.size; i += chunk) {
    const bytes = await image.slice(i, i + chunk).arrayBuffer()
    check(bytes.byteLength === Math.min(chunk, image.size - i), 'IMAGE_FILES')
    const text = tail + decoder.decode(bytes)
    check(!/[^\r\n\t\x20-\x7e]/.test(text), 'FORMAT')
    const lines = text.split(/\r\n?|\n/)
    tail = lines.pop()!
    check(tail.length < 530, 'FORMAT')
    for (const line of lines) {
      check(line.length < 530, 'FORMAT')
      reader.push(line)
    }
  }
  if (tail) reader.push(tail)
  reader.finish()
}

// A BIN has no embedded addresses. Validate the entire routing before any
// image read. File bytes have exactly one destination, in ascending order.
function binaryRanges(plan: z.infer<typeof binaryMap>, size: number) {
  let end = 0,
    offset = 0,
    segment = 0
  check(plan.ranges[0]!.start === plan.base, 'IMAGE_BASE')
  for (const r of plan.ranges) {
    check(r.length <= MiB, 'IMAGE_BUDGET')
    check(r.offset === offset && r.start >= end, 'IMAGE_BIN_MAP')
    offset += r.length
    end = r.start + r.length
    let s = plan.segments[segment]
    while (s && r.start >= s.start + s.length) s = plan.segments[++segment]
    check(s && r.start >= s.start && end <= s.start + s.length, 'IMAGE_BIN_MAP')
  }
  check(offset === size, 'IMAGE_BIN_SIZE')
  return plan.ranges
}

// One classification byte per mapped address. Address gaps between segments
// require no allocation. Firmware values never enter the calibration map.
function coverage(plan: ImageMap, marker: Uint8Array) {
  const segments = plan.segments.map((s) => ({ ...s, flags: new Uint8Array(s.length) }))
  const bytes = new Map<number, number>()
  let targetCount = 0
  function locate(at: number) {
    let lo = 0,
      hi = segments.length
    while (lo < hi) {
      const mid = (lo + hi) >>> 1
      if (segments[mid]!.start <= at) lo = mid + 1
      else hi = mid
    }
    const s = segments[lo - 1]
    return s && at < s.start + s.length ? s : undefined
  }
  function accept(start: number, data: number[] | Uint8Array) {
    let s = locate(start)
    for (let i = 0; i < data.length; i++) {
      const at = start + i
      if (s && at === s.start + s.length) s = locate(at)
      check(s, 'IMAGE_OUTSIDE')
      const offset = at - s.start
      check(!s.flags[offset], 'ADDRESS')
      s.flags[offset] = 1
      if (s.role === 'calibration') {
        check(bytes.size < 512 * 1024, 'IMAGE_BUDGET')
        bytes.set(at, data[i]!)
      }
      const index = at - plan.epkAddress
      if (index >= 0 && index < marker.length) {
        check(data[i] === marker[index], 'IMAGE_TARGET')
        targetCount++
      }
    }
  }
  function verify() {
    check(segments[0]!.flags[0], 'IMAGE_BASE')
    check(targetCount === marker.length, 'IMAGE_TARGET')
  }
  function mark(key: string, at: number, size: number) {
    const s = locate(at)
    check(s?.role === 'calibration' && at + size <= s.start + s.length, 'IMAGE_CELLS')
    for (let i = at; i < at + size; i++) {
      if (!bytes.has(i)) throw Error('IMAGE_MISSING: ' + key + ' @ ' + address({ addr: i }))
      s.flags[i - s.start] = 2
    }
  }
  function report() {
    let count = 0
    return segments.map(({ flags, ...segment }) => {
      const ranges: Range[] = []
      const totals = { parameter: 0, foreign: 0, gap: 0 }
      for (let i = 0; i < flags.length;) {
        check(++count <= 32768, 'IMAGE_BUDGET')
        const start = i,
          code = flags[i++]!
        while (flags[i] === code) i++
        const kind = kinds[code]!,
          length = i - start
        totals[kind] += length
        ranges.push({ kind, start: segment.start + start, length })
      }
      return { ...segment, ...totals, ranges }
    })
  }
  return { bytes, accept, verify, mark, report }
}

export async function partialImage(input: ImageInput) {
  return (await inspectFullImage(input)).report
}

// Keep the A2L coordinates available to the local E7.1b comparison only.
// Neither the schema nor its retained record bytes enter a worker reply.
export async function inspectFullImage(input: ImageInput) {
  const { image, a2l, map } = input
  check(
    image instanceof File &&
      a2l instanceof File &&
      map instanceof File &&
      /\.a2l$/i.test(a2l.name) &&
      /\.json$/i.test(map.name) &&
      /\.(hex|s19|s28|s37|mot|srec|bin)$/i.test(image.name),
    'IMAGE_FILES',
  )
  const isBinary = /\.bin$/i.test(image.name)
  check(image.size > 0 && image.size <= (isBinary ? 32 : 96) * MiB, 'IMAGE_BUDGET')
  const { plan, marker, mapSha256, text } = await approved(input)
  check(isBinary === (plan.profile === 'A2L.07b/1'), 'IMAGE_FILES')
  const blocks = plan.profile === 'A2L.07b/1' ? binaryRanges(plan, image.size) : undefined
  const scope = coverage(plan, marker)
  let format: Format | 'bin'
  if (blocks) {
    format = 'bin'
    for (const r of blocks) {
      const data = new Uint8Array(await image.slice(r.offset, r.offset + r.length).arrayBuffer())
      check(data.byteLength === r.length, 'IMAGE_BIN_SIZE')
      check((await sha(data)) === r.sha256, 'IMAGE_BIN_DIGEST')
      scope.accept(r.start, data)
    }
  } else {
    format = /\.hex$/i.test(image.name) ? 'hex' : 's19'
    await streamRecords(image, format, scope.accept)
  }
  scope.verify()
  const s = parseFullImageA2L(text, { bytes: scope.bytes })
  check(
    s.name === plan.module &&
      s.info.epk === plan.target &&
      s.info.addresses.length === 1 &&
      s.info.addresses[0] === plan.epkAddress,
    'IMAGE_TARGET',
  )
  const calibration = plan.segments.filter((seg) => seg.role === 'calibration')
  const declarations = new Map(s.info.segments.map((seg) => [seg.name, seg]))
  check(
    calibration.length === declarations.size &&
      calibration.every((seg) => sameSpan(seg, declarations.get(seg.name))),
    'IMAGE_MAP',
  )

  const wanted = new Map(plan.cells.map((c) => [c.key, c.addr]))
  check(
    wanted.size === plan.cells.length && wanted.size === Object.keys(s.params).length,
    'IMAGE_CELLS',
  )
  const selected = new Map<number, number>()
  for (const p of Object.values(s.params)) {
    check(wanted.get(p.key) === p.addr, 'IMAGE_CELLS')
    scope.mark(p.key, p.addr, p.size)
    for (let i = 0; i < p.size; i++) selected.set(p.addr + i, scope.bytes.get(p.addr + i)!)
  }
  // Existing dynamic-layout checks also require pointers, padding and counters.
  // They remain non-parameter bytes in the balance and never leave the worker.
  for (const record of s.records ?? [])
    for (const part of record.kept)
      for (let i = 0; i < part.hex.length / 2; i++)
        selected.set(part.address + i, scope.bytes.get(part.address + i)!)
  const raw = readImage(s, { bytes: selected })
  check(!invalidAxisPoints(s, raw).size, 'STD_AXIS')
  const cells = plan.cells.map(({ key, addr }) => {
    const p = s.params[key]!,
      x = raw[key]
    check(x !== undefined, 'IMAGE_MISSING')
    const physicalValue = physical(p, x)
    check(physicalValue >= p.min && physicalValue <= p.max, 'IMAGE_LIMIT')
    const value = p.table?.mode === 'TAB_VERB' ? verbalText(p, x) : physicalValue
    check(
      p.unit.length <= 128 && (typeof value !== 'string' || value.length <= 512),
      'IMAGE_BUDGET',
    )
    return { key, addr, size: p.size, raw: x, value, unit: p.unit }
  })
  const { profile, module, target, base, a2lSha256 } = plan
  const report = {
    profile,
    format,
    module,
    target,
    base,
    mapSha256,
    a2lSha256,
    ...(blocks && {
      fileRanges: blocks.map(({ offset, start, length }) => ({ offset, start, length })),
    }),
    segments: scope.report(),
    cells,
  }
  function pointFor(key: string) {
    const p = s.params[key]!
    const pos = p.grid ? indices(p.grid, p.index!) : []
    const axes =
      p.grid?.axes.map((a, i) => {
        const value = axisValue(a, pos[i]!, raw)
        check(value !== undefined && Number.isFinite(value), 'STD_AXIS')
        return {
          input: a.input,
          ref: a.kind === 'FIX_AXIS' ? null : axisKey(a, pos[i]!),
          value: String(value),
          unit: a.unit,
        }
      }) ?? []
    return { bitMask: p.bitMask ?? null, indices: pos, axes }
  }
  return { report, pointFor }
}

function sameSpan(a: Segment, b?: Pick<Segment, 'start' | 'length'>) {
  return a.start === b?.start && a.length === b.length
}
