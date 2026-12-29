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
type Field = { name: string; type: Kind; direction: string; position: number; address: number }

function positive(token: string | undefined) {
  check(token && /^\d+$/.test(token) && Number.isSafeInteger(+token) && +token > 0, failure)
  return +token
}
function boundary(map: Map<string, number>, key: string, token: string | undefined) {
  const n = positive(token)
  check(labels.has(key) && !map.has(key) && [1, 2, 4, 8].includes(n), failure)
  map.set(key, n)
}
// Only an explicitly fixed, direct record with no implicit padding. Positions
// order the fields, they are neither byte offsets nor source-line numbers.
export function embeddedLayout(
  words: string[],
  common: string[],
  start: number,
  descriptors: readonly { words: string[] }[],
  segments: readonly { start: number; length: number }[],
) {
  check(descriptors.length >= 1 && descriptors.length <= 2 && words.length <= 40, failure)
  const defaults = new Map<string, number>(),
    local = new Map<string, number>()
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
  const fields = new Map<string, Field>(),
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
      check((name === 'FNC_VALUES' || axes.includes(name)) && !fields.has(name), failure)
      const position = positive(words[i++]),
        type = words[i++] as Kind,
        direction = words[i++]!
      check(Object.hasOwn(widths, type) && words[i++] === 'DIRECT', failure)
      check(
        (name === 'FNC_VALUES' ? ['ROW_DIR', 'COLUMN_DIR'] : ['INDEX_INCR', 'INDEX_DECR']).includes(
          direction,
        ),
        failure,
      )
      fields.set(name, { name, type, direction, position, address: 0 })
    }
  }
  const values = fields.get('FNC_VALUES')
  check(values, failure)
  const counts = descriptors.map((d) => positive(d.words[3]))
  const dimensions = counts.reduce((x, y) => x * y, 1)
  check(dimensions <= 100000, 'SIZE')
  const points = axes.map((name, i) => {
    const f = fields.get(name)
    if (descriptors[i]?.words[0] === 'STD_AXIS') {
      check(f && fixed.get(name) === counts[i], failure)
      return f
    }
    check(!f && !fixed.has(name), failure)
    return undefined
  })
  let end = start,
    cells = dimensions
  const ordered = [...fields.values()].sort((a, b) => a.position - b.position)
  for (const [i, f] of ordered.entries()) {
    check(f.position === i + 1, failure)
    const size = widths[f.type],
      key = 'ALIGNMENT_' + alignment[f.type]
    const align = local.get(key) ?? defaults.get(key) ?? size
    check(end % align === 0 && size % align === 0, failure)
    f.address = end
    const n = f === values ? dimensions : fixed.get(f.name)!
    if (f !== values) cells += n
    end += n * size
    check(end <= 2 ** 32, 'ADDRESS')
  }
  check(cells <= 100000, 'SIZE')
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
