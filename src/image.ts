export type Format = 'hex' | 's19'
export interface ImageData {
  bytes: Map<number, number>
  start?: number
  segment?: number
  header?: number[]
}
export function check(value: unknown, code = 'FORMAT'): asserts value {
  if (!value) throw new Error(code)
}
const sum = (a: number[]) => a.reduce((n, x) => n + x, 0) & 255
const numberOf = (a: number[]) => a.reduce((n, x) => 256 * n + x, 0)
const pack = (n: number, size: number) =>
  Array.from({ length: size }, (_, i) => Math.floor(n / 256 ** (size - 1 - i)) & 255)
const text = (a: number[]) =>
  a
    .map((n) => n.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()
function insert(img: ImageData, at: number, data: number[]) {
  check(at >= 0 && at + data.length <= 2 ** 32, 'ADDRESS')
  data.forEach((b, i) => {
    check(!img.bytes.has(at + i), 'ADDRESS')
    img.bytes.set(at + i, b)
  })
  check(img.bytes.size <= 2_000_000, 'SIZE')
}
// A single record grammar for strict value files and streaming inspection.
// The caller owns storage, address coverage and the applicable byte budget.
export function recordDecoder(fmt: Format, accept: (addr: number, data: number[]) => void) {
  const image: Omit<ImageData, 'bytes'> = {}
  let base = 0,
    ended = false,
    count = 0,
    counted = false,
    widest = 0
  const sizes = [2, 2, 3, 4, 0, 2, 3, 4, 3, 2]
  function push(raw: string) {
    const line = raw.trim()
    if (!line) return
    check(!ended && line.length < 530)
    const hex = fmt === 'hex'
    check(
      hex
        ? /^:([\da-fA-F]{2}){5,260}$/.test(line)
        : /^S[0-35-9]([\da-fA-F]{2}){4,256}$/i.test(line),
    )
    const bytes = line
      .slice(hex ? 1 : 2)
      .match(/../g)!
      .map((x) => parseInt(x, 16))
    check(bytes.length === bytes[0]! + (hex ? 5 : 1))
    check(sum(bytes) === (hex ? 0 : 255), 'CHECKSUM')
    if (hex) {
      const off = numberOf(bytes.slice(1, 3)),
        type = bytes[3]!,
        data = bytes.slice(4, -1)
      if (type === 0) {
        check(off + data.length <= 65536, 'ADDRESS')
        accept(base + off, data)
        return
      }
      check(off === 0)
      switch (type) {
        case 1:
          check(!data.length)
          ended = true
          break
        case 2:
        case 4:
          check(data.length === 2)
          base = numberOf(data) * (type === 2 ? 16 : 65536)
          break
        case 3:
        case 5:
          check(data.length === 4 && image.start === undefined && image.segment === undefined)
          if (type === 3) image.segment = numberOf(data)
          else image.start = numberOf(data)
          break
        default:
          throw Error('FORMAT')
      }
    } else {
      const t = Number(line[1]),
        size = sizes[t]!
      check(bytes.length >= size + 2)
      const addr = numberOf(bytes.slice(1, 1 + size)),
        data = bytes.slice(1 + size, -1)
      if (t === 0) {
        check(!image.header && !count && addr === 0)
        image.header = data
      } else if (t <= 3) {
        check(!counted && addr + data.length <= 256 ** size)
        widest = Math.max(widest, t)
        accept(addr, data)
        count++
      } else if (t === 5 || t === 6) {
        check(!counted && count === addr && !data.length)
        counted = true
      } else {
        check(!data.length && widest === 10 - t)
        image.start = addr
        ended = true
      }
    }
  }
  function finish() {
    check(ended)
    return image
  }
  return { push, finish }
}
export function decode(input: string, fmt: Format): ImageData {
  check(input.length > 0 && input.length <= 16_000_000, 'SIZE')
  const image: ImageData = { bytes: new Map() }
  const records = recordDecoder(fmt, (at, data) => insert(image, at, data))
  for (const line of input.trim().split(/\r\n?|\n/)) records.push(line)
  const metadata = records.finish()
  check(image.bytes.size)
  return Object.assign(image, metadata)
}
export function serializeImage(image: ImageData, fmt: Format): string {
  const keys = [...image.bytes.keys()].sort((a, b) => a - b),
    lines: string[] = []
  check(keys.length > 0 && keys[0]! >= 0 && keys.at(-1)! < 2 ** 32, 'ADDRESS')
  const hex = (addr: number, type: number, data: number[]) => {
    const record = [data.length, ...pack(addr, 2), type, ...data]
    lines.push(':' + text([...record, -sum(record) & 255]))
  }
  const s = (type: number, addr: number, width: number, data: number[]) => {
    const record = [1 + width + data.length, ...pack(addr, width), ...data]
    lines.push('S' + type + text([...record, 255 - sum(record)]))
  }
  const hi = Math.max(image.start ?? 0, keys.at(-1)!)
  const width = hi < 65536 ? 2 : hi < 16777216 ? 3 : 4
  if (fmt === 's19' && image.header) s(0, 0, 2, image.header)
  let upper = 0,
    count = 0
  for (let i = 0; i < keys.length;) {
    const addr = keys[i]!,
      block = Math.floor(addr / 65536)
    const data: number[] = []
    while (
      i < keys.length &&
      keys[i] === addr + data.length &&
      data.length < 32 &&
      Math.floor(keys[i]! / 65536) === block
    )
      data.push(image.bytes.get(keys[i++]!)!)
    if (fmt === 'hex') {
      if (upper !== block) {
        hex(0, 4, pack(block, 2))
        upper = block
      }
      hex(addr & 65535, 0, data)
    } else s(width - 1, addr, width, data)
    count++
  }
  if (fmt === 'hex') {
    if (image.segment !== undefined) hex(0, 3, pack(image.segment, 4))
    if (image.start !== undefined) hex(0, 5, pack(image.start, 4))
    hex(0, 1, [])
  } else {
    if (count < 65536) s(5, count, 2, [])
    else s(6, count, 3, [])
    s(11 - width, image.start ?? 0, width, [])
  }
  return lines.join('\n') + '\n'
}
