import type { Param, Raw, Schema } from './formats'
import type { Kind } from './direct-layout'
import { check } from './image'

// A field and its neighbours always share ONE storage type and byte order.
// Fixed-width hex strings keep all 64 bits intact in JSON and worker replies.
export type MaskWord = { keys: string[]; used: string }
export type ReservedBits = Record<string, string>
const full = (size: number) => (1n << BigInt(size * 8)) - 1n
function hex(x: bigint, size: number) {
  return (
    '0x' +
    x
      .toString(16)
      .toUpperCase()
      .padStart(size * 2, '0')
  )
}
export function parseMask(value: string | undefined, type: Kind, size: number) {
  check(
    ['UBYTE', 'UWORD', 'ULONG', 'A_UINT64'].includes(type) &&
      value &&
      /^(?:0[xX][0-9a-fA-F]{1,16}|[0-9]{1,20})$/.test(value),
    'BIT_MASK',
  )
  const mask = BigInt(value)
  check(mask > 0n && mask <= full(size), 'BIT_MASK')
  return hex(mask, size)
}

export function memoryLayout(params: Record<string, Param>, segments: Schema['info']['segments']) {
  const words: MaskWord[] = []
  let prev: Param | undefined
  let used = 0n
  for (const p of Object.values(params).sort((a, b) => a.addr - b.addr)) {
    if (prev && p.addr < prev.addr + prev.size) {
      check(
        p.bitMask &&
          prev.bitMask &&
          p.addr === prev.addr &&
          p.type === prev.type &&
          p.little === prev.little,
        'ADDRESS',
      )
      const mask = BigInt(p.bitMask)
      check((used & mask) === 0n, 'MASK_OVERLAP')
      used |= mask
      const w = words.at(-1)!
      w.keys.push(p.key)
      w.used = hex(used, p.size)
    } else if (p.bitMask) {
      used = BigInt(p.bitMask)
      words.push({ keys: [p.key], used: p.bitMask })
    }
    prev = p
  }
  if (words.length && segments.length) {
    // Sweep once. A word must fit a single declared segment without aliasing.
    const sorted = [...segments].sort((a, b) => a.start - b.start)
    let i = 0,
      end = 0,
      precedingEnd = 0
    for (const word of words) {
      const p = params[word.keys[0]!]!
      while (i < sorted.length && sorted[i]!.start <= p.addr) {
        const s = sorted[i++]!
        const stop = s.start + s.length
        precedingEnd = Math.max(precedingEnd, Math.min(end, stop))
        end = Math.max(end, stop)
      }
      check(
        precedingEnd <= p.addr &&
          end >= p.addr + p.size &&
          end <= 2 ** 32 &&
          (sorted[i]?.start ?? Infinity) >= p.addr + p.size,
        'ADDRESS',
      )
    }
  }
  return words
}

// Shift by the lowest set bit. Sparse masks retain holes in the logical raw value.
export function rawMask(mask: string) {
  const m = BigInt(mask)
  return m / (m & -m)
}
export function fitsMask(mask: string, x: number) {
  return Number.isSafeInteger(x) && x >= 0 && (BigInt(x) & ~rawMask(mask)) === 0n
}
export function positionBits(mask: string, x: number) {
  check(fitsMask(mask, x), 'TYPE')
  const m = BigInt(mask)
  return BigInt(x) * (m & -m)
}
export function missingBits(s: Schema, reserved: ReservedBits | undefined) {
  return s.maskWords?.some(
    (w) =>
      BigInt(w.used) !== full(s.params[w.keys[0]!]!.size) && reserved?.[w.keys[0]!] === undefined,
  )
}
export function wordBytes(p: Param, word: bigint) {
  const bytes = new Uint8Array(p.size)
  for (let i = 0; i < p.size; i++) {
    bytes[p.little ? i : p.size - 1 - i] = Number(word & 255n)
    word >>= 8n
  }
  check(word === 0n, 'TYPE')
  return bytes
}
export function readFields(s: Schema, bytes: Map<number, number>, patch: Raw) {
  const reserved: ReservedBits = {}
  let used = 0
  for (const word of s.maskWords ?? []) {
    const key = word.keys[0]!,
      p = s.params[key]!
    if (!bytes.has(p.addr)) continue
    let x = 0n
    for (let i = 0; i < p.size; i++) {
      const b = bytes.get(p.addr + (p.little ? p.size - 1 - i : i))
      check(b !== undefined, 'ADDRESS')
      x = (x << 8n) | BigInt(b)
      used++
    }
    for (const k of word.keys) {
      const m = BigInt(s.params[k]!.bitMask!)
      const value = Number((x & m) / (m & -m))
      check(Number.isSafeInteger(value), 'TYPE')
      patch[k] = value
    }
    const mask = BigInt(word.used)
    if (mask !== full(p.size)) reserved[key] = hex(x & ~mask, p.size)
  }
  return { used, reserved }
}

// An ordinary export must account for every bit. CDFX and manual edits
// supply field values only. A patch always uses its own target as the source.
export function composeFields(
  s: Schema,
  raw: Raw,
  reserved: ReservedBits | undefined,
  bytes?: Map<number, number>,
) {
  let seen = 0
  for (const w of s.maskWords ?? []) {
    if (!w.keys.some((k) => Object.hasOwn(raw, k))) continue
    const key = w.keys[0]!,
      p = s.params[key]!,
      mask = BigInt(w.used)
    let x = 0n
    for (const k of w.keys) {
      check(Object.hasOwn(raw, k), 'INCOMPLETE')
      x |= positionBits(s.params[k]!.bitMask!, raw[k]!)
    }
    if (mask !== full(p.size)) {
      const rest = reserved?.[key]
      check(
        rest &&
          /^0x[0-9A-F]{2,16}$/.test(rest) &&
          rest.length === 2 + 2 * p.size &&
          (BigInt(rest) & mask) === 0n,
        'MASK_SOURCE',
      )
      x |= BigInt(rest)
      seen++
    }
    if (bytes) wordBytes(p, x).forEach((value, i) => bytes.set(p.addr + i, value))
  }
  if (reserved) check(seen > 0 && seen === Object.keys(reserved).length, 'MASK_SOURCE')
}
