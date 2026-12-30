import { checkRecords } from './dynamic-layout'
import { wordBytes } from './bit-mask'
import { check, decode, type Format } from './image'
import {
  embeddedPoints,
  invalidAxisPoints,
  packValue,
  safe,
  type Schema,
  type Raw,
} from './formats'

// The original is immutable. A validated data record may differ only at the two
// hex digits of an allowed byte and its checksum. Never regenerate the file.
export function patchImage(
  input: string,
  format: Format,
  s: Schema,
  raw: Raw,
  keys: string[],
  unsigned: boolean,
) {
  check(unsigned === true, 'PATCH_SCOPE')
  check(!s.formulas?.blocked, 'FORMULA_READ_ONLY')
  check(
    Array.isArray(keys) &&
      keys.length > 0 &&
      keys.length <= 100000 &&
      new Set(keys).size === keys.length,
    'VALIDATION',
  )
  check((format === 'hex' || format === 's19') && /^[\r\n\t\x20-\x7e]+$/.test(input), 'FORMAT')
  const original = decode(input, format)
  checkRecords(s, original.bytes, true)
  const target = new Map<number, number>()
  const claimed = new Map<number, number>()
  for (const key of keys) {
    const p = s.params[key],
      x = raw[key]
    check(typeof key === 'string' && safe(key) && p && x !== undefined, 'UNKNOWN')
    const mask = p.bitMask ? wordBytes(p, BigInt(p.bitMask)) : undefined
    packValue(p, x).forEach((value, i) => {
      const address = p.addr + i,
        originalByte = original.bytes.get(address)
      const bits = mask?.[i] ?? 255,
        used = claimed.get(address) ?? 0
      check(originalByte !== undefined && !(bits & used), 'ADDRESS')
      if (!bits) return
      claimed.set(address, used | bits)
      const before = target.get(address) ?? originalByte
      target.set(address, (before & ~bits) | (value & bits))
    })
  }
  // Never apply a cell at an unverified operating point. The resulting axis
  // must exactly match the released values, including all unselected points.
  const points = embeddedPoints(s, keys)
  if (points.length) {
    const invalid = invalidAxisPoints(s, raw)
    for (const p of points) {
      check(!invalid.has(p.key), 'PATCH_AXIS')
      const expected = packValue(p, raw[p.key]!)
      for (const [i, byte] of expected.entries()) {
        const addr = p.addr + i
        check((target.get(addr) ?? original.bytes.get(addr)) === byte, 'PATCH_AXIS')
      }
    }
  }
  let base = 0,
    changed = 0,
    records = 0
  const hex = format === 'hex'
  const text = input.replace(/[^\r\n\t ]+/g, (line) => {
    const type = parseInt(hex ? line.slice(7, 9) : line[1]!, 16)
    if (hex && (type === 2 || type === 4))
      base = parseInt(line.slice(9, 13), 16) * (type === 2 ? 16 : 65536)
    if (hex ? type !== 0 : type < 1 || type > 3) return line
    const start = hex ? 9 : 4 + 2 * (type + 1)
    const address = base + parseInt(hex ? line.slice(3, 7) : line.slice(4, start), 16)
    const lower = /[a-f]/.test(line) && !/[A-F]/.test(line)
    const write = (offset: number, value: number) => {
      const pair = value.toString(16).padStart(2, '0')
      const previous = line.slice(offset, offset + 2)
      const next = lower || /[a-f]/.test(previous) ? pair : pair.toUpperCase()
      // Preserve mixed-case nibbles whose value did not change.
      return [...next]
        .map((c, i) => (c.toLowerCase() === previous[i]!.toLowerCase() ? previous[i] : c))
        .join('')
    }
    let parts = '',
      cursor = 0,
      delta = 0
    for (let i = start; i < line.length - 2; i += 2) {
      const offset = address + (i - start) / 2,
        replacement = target.get(offset)
      if (replacement === undefined) continue
      const old = parseInt(line.slice(i, i + 2), 16)
      check(original.bytes.get(offset) === old, 'ADDRESS')
      if (replacement === old) continue
      parts += line.slice(cursor, i) + write(i, replacement)
      cursor = i + 2
      delta += replacement - old
      changed++
    }
    if (!cursor) return line
    records++
    const checksum = (parseInt(line.slice(-2), 16) - delta) & 255
    return parts + line.slice(cursor, -2) + write(line.length - 2, checksum)
  })
  // Decode the completed copy independently of the text rewrite. No result on error.
  const result = decode(text, format)
  check(
    result.bytes.size === original.bytes.size &&
      result.start === original.start &&
      result.segment === original.segment &&
      JSON.stringify(result.header) === JSON.stringify(original.header) &&
      text.length === input.length,
    'PATCH_VERIFY',
  )
  for (const [address, value] of original.bytes) {
    const after = result.bytes.get(address)
    check(
      after === (target.get(address) ?? value) && !((after ^ value) & ~(claimed.get(address) ?? 0)),
      'PATCH_VERIFY',
    )
  }
  return { text, changed, records }
}
