import { check } from './image'

export const widths = {
  UBYTE: 1,
  SBYTE: 1,
  UWORD: 2,
  SWORD: 2,
  ULONG: 4,
  SLONG: 4,
  FLOAT32_IEEE: 4,
  FLOAT64_IEEE: 8,
  A_UINT64: 8,
  A_INT64: 8,
}
export type Kind = keyof typeof widths

const alignment = {
  UBYTE: 'BYTE',
  SBYTE: 'BYTE',
  UWORD: 'WORD',
  SWORD: 'WORD',
  ULONG: 'LONG',
  SLONG: 'LONG',
  FLOAT32_IEEE: 'FLOAT32_IEEE',
  FLOAT64_IEEE: 'FLOAT64_IEEE',
  A_UINT64: 'INT64',
  A_INT64: 'INT64',
}
const labels = new Set(Object.values(alignment).map((name) => 'ALIGNMENT_' + name))
const axes = ['AXIS_PTS_X', 'AXIS_PTS_Y']
const failure = 'STD_LAYOUT'
const pointers = { PWORD: 'UWORD', PLONG: 'ULONG' } as const
const reserves = { BYTE: 'UBYTE', WORD: 'UWORD', LONG: 'ULONG' } as const
export type Field = {
  name: string
  type: Kind
  direction: string
  position: number
  address: number
  pointer?: 'UWORD' | 'ULONG'
}

function positive(token: string | undefined) {
  check(token && /^\d+$/.test(token) && Number.isSafeInteger(+token) && +token > 0, failure)
  return +token
}
function boundary(map: Map<string, number>, key: string, token: string | undefined) {
  const n = positive(token)
  check(labels.has(key) && !map.has(key) && [1, 2, 4, 8].includes(n), failure)
  map.set(key, n)
}
export function commonAlignment(common: string[]) {
  const defaults = new Map<string, number>()
  let byteOrder = false,
    deposit = false
  for (let i = 1; i < common.length;) {
    const token = common[i++]!
    if (token.startsWith('ALIGNMENT_')) boundary(defaults, token, common[i++])
    else if (token === 'DEPOSIT') {
      check(!deposit && common[i++] === 'ABSOLUTE', failure)
      deposit = true
    } else if (token === 'BYTE_ORDER') {
      check(!byteOrder && common[i++] !== undefined, failure)
      byteOrder = true
    } else check(false, failure)
  }
  return defaults
}
// Positions order fields, they are neither byte offsets nor source-line numbers.
// Both profiles use the same grammar, alignment overrides and field ordering.
export function recordLayout(
  words: string[],
  common: string[],
  descriptors: readonly { words: string[] }[],
  start: number,
) {
  check(descriptors.length >= 1 && descriptors.length <= 2 && words.length <= 96, failure)
  const defaults = commonAlignment(common),
    local = new Map<string, number>()
  const fields = new Map<string, Field>(),
    ordered: Field[] = [],
    fixed = new Map<string, number>()
  let staticLayout = false
  for (let i = 1; i < words.length;) {
    const name = words[i++]!
    if (name.startsWith('ALIGNMENT_')) {
      boundary(local, name, words[i++])
    } else if (name === 'STATIC_RECORD_LAYOUT') {
      check(!staticLayout, failure)
      staticLayout = true
    } else if (name === 'FIX_NO_AXIS_PTS_X' || name === 'FIX_NO_AXIS_PTS_Y') {
      const id = name.slice(7)
      check(!fixed.has(id), failure)
      fixed.set(id, positive(words[i++]))
    } else {
      const position = positive(words[i++]),
        storage = words[i++]!
      if (name === 'RESERVED') {
        check(Object.hasOwn(reserves, storage), failure)
        ordered.push({
          name,
          position,
          type: reserves[storage as keyof typeof reserves],
          direction: '',
          address: 0,
        })
        continue
      }
      check(!fields.has(name) && Object.hasOwn(widths, storage), failure)
      const field: Field = { name, position, type: storage as Kind, direction: '', address: 0 }
      if (name === 'NO_AXIS_PTS_X' || name === 'NO_AXIS_PTS_Y') {
        check(['UBYTE', 'UWORD', 'ULONG'].includes(storage), failure)
      } else {
        check(name === 'FNC_VALUES' || axes.includes(name), failure)
        field.direction = words[i++]!
        check(
          (name === 'FNC_VALUES'
            ? ['ROW_DIR', 'COLUMN_DIR']
            : ['INDEX_INCR', 'INDEX_DECR']
          ).includes(field.direction),
          failure,
        )
        const mode = words[i++]!
        if (mode !== 'DIRECT') {
          check(Object.hasOwn(pointers, mode), 'LAYOUT_POINTER')
          field.pointer = pointers[mode as keyof typeof pointers]
        }
      }
      fields.set(name, field)
      ordered.push(field)
    }
  }
  ordered.sort((a, b) => a.position - b.position)
  for (const [i, f] of ordered.entries()) check(f.position === i + 1, failure)
  const values = fields.get('FNC_VALUES')
  check(values, failure)
  const capacity = descriptors.map((d) => positive(d.words[3]))
  const dimensions = capacity.reduce((x, y) => x * y, 1)
  check(dimensions <= 100000, 'SIZE')
  let dynamic = ordered.some((f) => f.pointer || f.name === 'RESERVED' || f.name.startsWith('NO_'))
  const points = axes.map((name, i) => {
    const f = fields.get(name),
      counter = fields.get('NO_' + name)
    if (descriptors[i]?.words[0] === 'STD_AXIS') {
      check(f, failure)
      if (counter) {
        check(
          !fixed.has(name) &&
            (staticLayout || counter.position < Math.min(f.position, values.position)),
          failure,
        )
        check(capacity[i]! < 256 ** widths[counter.type], 'LAYOUT_COUNT')
      } else check(fixed.get(name) === capacity[i], failure)
      return f
    }
    check(!f && !counter && !fixed.has(name), failure)
    return undefined
  })
  check(dimensions + points.reduce((n, f, i) => n + (f ? capacity[i]! : 0), 0) <= 100000, 'SIZE')
  function align(type: Kind) {
    const key = 'ALIGNMENT_' + alignment[type]
    return local.get(key) ?? defaults.get(key)
  }
  // A fixed record only needs the original image when explicitly aligned
  // fields leave holes. Never invent filler for these or infer packing.
  if (!dynamic) {
    let cursor = start
    for (const f of ordered) {
      if (cursor % (align(f.type) ?? 1)) {
        dynamic = true
        break
      }
      cursor += (f === values ? dimensions : capacity[points.indexOf(f)]!) * widths[f.type]
    }
  }
  check(!dynamic || descriptors.every((d) => d.words[0] === 'STD_AXIS'), failure)
  return { ordered, capacity, dimensions, values, points, align, dynamic, staticLayout }
}
export type Layout = ReturnType<typeof recordLayout>

// An explicitly fixed, direct record with no implicit padding.
export function embeddedLayout(
  { ordered, values, points, align, dimensions, capacity }: Layout,
  start: number,
  segments: readonly { start: number; length: number }[],
) {
  let end = start
  for (const f of ordered) {
    const size = widths[f.type],
      boundary = align(f.type) ?? size
    check(end % boundary === 0 && size % boundary === 0, failure)
    f.address = end
    const n = f === values ? dimensions : capacity[points.indexOf(f)]!
    end += n * size
    check(end <= 2 ** 32, 'ADDRESS')
  }
  if (segments.length) {
    const hits = segments.filter((s) => s.start < end && start < s.start + s.length)
    const s = hits[0]
    check(
      hits.length === 1 &&
        s &&
        s.start <= start &&
        s.start + s.length >= end &&
        s.start + s.length <= 2 ** 32,
      'ADDRESS',
    )
  }
  return { values, points }
}
