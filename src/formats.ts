import { check, serializeImage, type ImageData, type Format } from './image'
export { decode, serializeImage, type Format } from './image'
export type Raw = Record<string, number>
const widths = {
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
type Kind = keyof typeof widths
type NumericTable = {
  mode: 'TAB_INTP' | 'TAB_NOINTP'
  points: [number, number][]
  fallback?: number
}
type Scaling = { factor: number; offset: number; unit: string; table?: NumericTable }
export interface Param extends Scaling {
  key: string
  title: string
  addr: number
  type: Kind
  size: number
  little: boolean
  min: number
  max: number
  group: string
  protected: boolean
}
export interface Schema {
  source: string
  params: Record<string, Param>
  name: string
  version: string
  info: ReturnType<typeof moduleInfo>
}
export function safe(s: string) {
  return /^[a-zA-Z_][\w.[\]_-]{0,127}$/.test(s) && s !== 'prototype' && !(s in Object.prototype)
}
type Block = {
  start: number
  end: number
  offsets: number[]
  tag: string
  words: string[]
  children: Block[]
}
function tree(src: string) {
  check(src.length <= 8_000_000 && !src.includes('\0'), 'SIZE')
  const root: Block = { start: 0, end: src.length, offsets: [], tag: '', children: [], words: [] },
    stack = [root]
  // Token boundaries survive quoted comment delimiters and doubled ASAP2 quotes.
  const re = /\s+|\/\*[\s\S]*?\*\/|\/\/[^\n\r]*|"(?:[^"\\]|\\.|"")*"|\/begin\b|\/end\b|[^"\s/]+/gy
  let blockStart = 0,
    pending = '',
    i = 0,
    n = 0
  while (i < src.length) {
    const token = re.exec(src)?.[0]
    check(token, 'SCHEMA')
    i += token.length
    if (/^\s|^\/\*|^\/\//.test(token)) continue
    check(++n <= 900000 && stack.length <= 80, 'SIZE')
    const b = stack.at(-1)!
    if (pending) {
      check(/^[A-Za-z_]\w*$/.test(token), 'SCHEMA')
      if (pending === '/begin') {
        const child: Block = {
          start: blockStart,
          end: 0,
          offsets: [],
          tag: token,
          words: [],
          children: [],
        }
        b.children.push(child)
        stack.push(child)
      } else {
        check(stack.length > 1 && b.tag === token, 'SCHEMA')
        b.end = i
        stack.pop()
      }
      pending = ''
    } else if (token === '/begin' || token === '/end') {
      blockStart = i - token.length
      pending = token
    } else {
      b.offsets.push(i - token.length)
      b.words.push(token)
    }
  }
  check(!pending && stack.length === 1, 'SCHEMA')
  return root
}
const blocks = (b: Block, k: string) => b.children.filter((c) => c.tag === k)
function single(b: Block, k: string) {
  const arr = blocks(b, k)
  check(arr.length <= 1, 'SCHEMA')
  return arr[0]
}
function unquote(s: string | undefined) {
  check(s?.startsWith('"') && s.endsWith('"'), 'SCHEMA')
  return s!.slice(1, -1).replace(/""|\\"/g, '"')
}
function num(s: string | undefined) {
  check(
    s !== undefined &&
      /^(?:0x[\da-f]+|[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)$/i.test(s) &&
      Number.isFinite(Number(s)),
    'SCHEMA',
  )
  return Number(s)
}
function after(words: string[], key: string) {
  const i = words.indexOf(key)
  return i < 0 ? undefined : words[i + 1]
}
function index(b: Block, kind: string) {
  const map = new Map<string, string[]>()
  for (const { words: w } of blocks(b, kind)) {
    check(w[0] && safe(w[0]) && !map.has(w[0]), 'SCHEMA')
    map.set(w[0], w)
  }
  return map
}
function conversion(w: string[] | undefined, tables: Map<string, string[]>): Scaling {
  if (!w) return { factor: 1, offset: 0, unit: '' }
  const unit = unquote(w[4])
  if (w[2] === 'TAB_INTP' || w[2] === 'TAB_NOINTP') {
    const t = tables.get(after(w, 'COMPU_TAB_REF') ?? '')
    check(t && t[2] === w[2], 'SCHEMA')
    const count = num(t[3])
    check(Number.isInteger(count) && count > 0 && count <= 100000, 'SCHEMA')
    const points: [number, number][] = []
    for (let i = 0; i < count; i++) {
      const x = num(t[4 + 2 * i]),
        y = num(t[5 + 2 * i])
      check(i === 0 || x > points[i - 1]![0], 'SCHEMA')
      points.push([x, y])
    }
    const table: NumericTable = { mode: w[2], points }
    const fallback = after(t, 'DEFAULT_VALUE_NUMERIC')
    if (fallback !== undefined) table.fallback = num(fallback)
    return { factor: 1, offset: 0, unit, table }
  }
  if (w[2] === 'IDENTICAL') return { factor: 1, offset: 0, unit }
  if (w[2] === 'LINEAR') {
    const i = w.indexOf('COEFFS_LINEAR')
    check(i >= 5, 'SCHEMA')
    return { factor: num(w[i + 1]), offset: num(w[i + 2]), unit }
  }
  // RAT_FUNC specifies the inverse relation, internal = (b*p+c)/f.
  if (w[2] === 'RAT_FUNC') {
    const i = w.indexOf('COEFFS')
    check(i >= 5, 'SCHEMA')
    const a = num(w[i + 1]),
      b = num(w[i + 2]),
      c = num(w[i + 3]),
      d = num(w[i + 4]),
      e = num(w[i + 5]),
      f = num(w[i + 6])
    check(!a && !d && !e && b && f, 'SCHEMA')
    return { factor: f / b, offset: -c / b, unit }
  }
  throw Error('SCHEMA: COMPU_METHOD')
}
function modules(source: string) {
  const root = tree(source),
    project = single(root, 'PROJECT')
  check(project && root.children.length === 1, 'SCHEMA')
  const list = blocks(project, 'MODULE'),
    names = new Set<string>()
  check(list.length, 'SCHEMA')
  for (const m of list) {
    const id = m.words[0]
    check(id && safe(id) && !names.has(id), 'SCHEMA')
    names.add(id)
  }
  return list
}
export function moduleNames(source: string) {
  return modules(source).map((m) => m.words[0]!)
}
// A module defines its own address space. Keep the project header and all global comments.
export function selectModule(source: string, name: string) {
  const list = modules(source)
  check(
    list.some((m) => m.words[0] === name),
    'SCHEMA',
  )
  let start = 0
  const pieces: string[] = []
  for (const m of list) {
    if (m.words[0] === name) continue
    pieces.push(source.slice(start, m.start))
    start = m.end
  }
  return pieces.join('') + source.slice(start)
}
function moduleInfo(block?: Block) {
  const w = block?.words ?? [],
    epk = after(w, 'EPK')
  const addresses: number[] = [],
    constants: [string, string][] = []
  if (block) unquote(w[0])
  for (let i = 1; i < w.length; i++) {
    if (w[i] === 'ADDR_EPK') addresses.push(num(w[++i]))
    else if (w[i] === 'SYSTEM_CONSTANT') constants.push([unquote(w[++i]), unquote(w[++i])])
  }
  const segments = (block ? blocks(block, 'MEMORY_SEGMENT') : []).map(({ words }) => {
    const name = words[0],
      start = num(words[5]),
      length = num(words[6])
    check(
      name &&
        safe(name) &&
        Number.isSafeInteger(start) &&
        start >= 0 &&
        Number.isSafeInteger(length) &&
        length > 0,
      'SCHEMA',
    )
    return { name, title: unquote(words[1]), start, length }
  })
  return { epk: epk ? unquote(epk) : '', addresses, constants, segments }
}

export function parseA2L(source: string): Schema {
  const root = tree(source),
    project = single(root, 'PROJECT')
  check(
    project && root.children.length === 1 && project.words[0] && safe(project.words[0]),
    'SCHEMA',
  )
  unquote(project.words[1])
  for (let i = 0; i < root.words.length; i += 3) {
    check(
      ['ASAP2_VERSION', 'A2ML_VERSION'].includes(root.words[i]!) &&
        Number.isInteger(num(root.words[i + 1])) &&
        Number.isInteger(num(root.words[i + 2])),
      'SCHEMA',
    )
  }
  const m = single(project, 'MODULE')
  check(m?.words[0] && safe(m.words[0]), 'SCHEMA')
  unquote(m.words[1])
  const layouts = index(m, 'RECORD_LAYOUT'),
    methods = index(m, 'COMPU_METHOD'),
    tables = index(m, 'COMPU_TAB')
  const scales = new Map<string, Scaling>()
  const common = single(m, 'MOD_COMMON')?.words ?? [],
    mod = single(m, 'MOD_PAR')?.words ?? []
  const version = after(mod, 'VERSION')
  const params: Record<string, Param> = {},
    groups = new Map<string, string>()
  for (const f of blocks(m, 'FUNCTION')) {
    const name = f.words[0]
    check(name && safe(name), 'SCHEMA')
    for (const k of single(f, 'DEF_CHARACTERISTIC')?.words ?? []) {
      check(!groups.has(k), 'SCHEMA')
      groups.set(k, name)
    }
  }
  let count = 0
  for (const block of m.children) {
    const axis = block.tag === 'AXIS_PTS'
    if (!axis && block.tag !== 'CHARACTERISTIC') continue
    const w = block.words,
      k = w[0],
      kind = w[2]
    check(k && safe(k) && w.length >= (axis ? 10 : 9), 'SCHEMA')
    const title = unquote(w[1]),
      addr = num(w[axis ? 2 : 3]),
      layout = layouts.get(w[4]!)
    check(layout && Number.isInteger(addr) && addr >= 0, 'SCHEMA')
    const field = axis ? 'AXIS_PTS_X' : 'FNC_VALUES',
      i = layout.indexOf(field)
    check(
      i === 1 && layout[i + 1] === '1' && layout[i + 4] === 'DIRECT' && layout.length === 6,
      'SCHEMA: RECORD_LAYOUT',
    )
    const position = layout[i + 3]!
    check(
      (axis ? ['INDEX_INCR', 'INDEX_DECR'] : ['ROW_DIR', 'COLUMN_DIR']).includes(position),
      'SCHEMA: RECORD_LAYOUT',
    )
    for (const axisBlock of blocks(block, 'AXIS_DESCR'))
      check(['COM_AXIS', 'FIX_AXIS'].includes(axisBlock.words[0]!), 'SCHEMA: AXIS_DESCR')
    const type = layout[i + 2] as Kind
    check(Object.hasOwn(widths, type), 'SCHEMA')
    const size = widths[type],
      method = w[6]!,
      methodData = methods.get(method)
    check(method === 'NO_COMPU_METHOD' || methodData, 'SCHEMA')
    let scale = scales.get(method)
    if (!scale) {
      scale = conversion(methodData, tables)
      scales.set(method, scale)
    }
    check(Number.isFinite(scale.factor) && Number.isFinite(scale.offset), 'SCHEMA')
    const min = num(w.at(axis ? 8 : 7)),
      max = num(w.at(axis ? 9 : 8))
    check(min <= max, 'SCHEMA')
    const order = after(w, 'BYTE_ORDER') ?? after(common, 'BYTE_ORDER') ?? 'MSB_LAST'
    check(['MSB_FIRST', 'MSB_LAST', 'BIG_ENDIAN', 'LITTLE_ENDIAN'].includes(order), 'SCHEMA')
    check(
      !w.some((a) => ['BIT_MASK', 'ECU_ADDRESS_EXTENSION', 'BIT_OPERATION'].includes(a)),
      'SCHEMA',
    )
    let length = 1
    if (axis) length = num(w[7])
    else if (kind !== 'VALUE' || w.includes('MATRIX_DIM') || w.includes('NUMBER')) {
      check(
        ['VALUE', 'VAL_BLK', 'CURVE', 'MAP', 'CUBOID', 'CUBE_4', 'CUBE_5'].includes(kind!),
        'SCHEMA',
      )
      const dim = w.indexOf('MATRIX_DIM')
      if (dim >= 0) {
        let j = dim + 1
        while (j < w.length && /^\d+$/.test(w[j]!)) {
          const d = num(w[j++])
          check(d > 0, 'SCHEMA')
          length *= d
        }
        check(j > dim + 1, 'SCHEMA')
      } else if (w.includes('NUMBER')) length = num(after(w, 'NUMBER'))
      else {
        const axes = blocks(block, 'AXIS_DESCR')
        check(axes.length > 0, 'SCHEMA')
        for (const a of axes) {
          check(['FIX_AXIS', 'COM_AXIS'].includes(a.words[0]!), 'SCHEMA')
          length *= num(a.words[3])
        }
      }
    }
    check(Number.isInteger(length) && length >= 1 && (count += length) <= 100000, 'SIZE')
    check(addr + size * length <= 2 ** 32, 'ADDRESS')
    const unit = after(w, 'PHYS_UNIT'),
      group = groups.get(k) ?? (axis ? 'Achsen' : 'Allgemein')
    const guarded = /(?:^|[. _-])RXSWIN\b/i.test(k + ' ' + title) || w.includes('RXSWIN')
    for (let j = 0; j < length; j++) {
      const key = length === 1 ? k : k + '[' + j + ']'
      check(safe(key) && !Object.hasOwn(params, key), 'SCHEMA')
      params[key] = {
        ...scale,
        key,
        title,
        addr: addr + j * size,
        type,
        size,
        little: order === 'MSB_LAST' || order === 'LITTLE_ENDIAN',
        unit: unit ? unquote(unit) : scale.unit,
        min,
        max,
        group,
        protected: guarded,
      }
    }
  }
  check(count, 'SCHEMA')
  let end = 0
  for (const p of Object.values(params).sort((a, b) => a.addr - b.addr)) {
    check(p.addr >= end, 'ADDRESS')
    end = p.addr + p.size
  }
  return {
    source,
    params,
    name: m.words[0],
    info: moduleInfo(single(m, 'MOD_PAR')),
    version: version ? unquote(version) : '',
  }
}
export type A2LEdit = {
  tag: 'CHARACTERISTIC' | 'AXIS_PTS' | 'COMPU_METHOD' | 'RECORD_LAYOUT' | 'MOD_PAR'
  name?: string
  /** Zero-based direct field position. Nested blocks have their own scope. */
  index: number
  value: string | number
}
export function serializeA2L(s: Schema, edits: readonly A2LEdit[] = []) {
  if (!edits.length) return s.source
  const module = modules(s.source)[0]!
  const replacements = edits
    .map((edit) => {
      const matches = blocks(module, edit.tag).filter(
        (b) => edit.tag === 'MOD_PAR' || b.words[0] === edit.name,
      )
      check(matches.length === 1 && Number.isInteger(edit.index), 'SCHEMA')
      const b = matches[0]!,
        old = b.words[edit.index],
        start = b.offsets[edit.index]
      check(old !== undefined && start !== undefined, 'SCHEMA')
      let token: string
      if (old.startsWith('"')) {
        check(typeof edit.value === 'string' && !/[\x00-\x1f\\]/.test(edit.value), 'SCHEMA')
        token = '"' + edit.value.replaceAll('"', '""') + '"'
      } else if (typeof edit.value === 'number') {
        check(Number.isFinite(edit.value), 'SCHEMA')
        token = String(edit.value)
      } else {
        check(safe(edit.value), 'SCHEMA')
        token = edit.value
      }
      return { start, end: start + old.length, token }
    })
    .sort((a, b) => a.start - b.start)
  const output: string[] = []
  let pos = 0
  for (const { start, end, token } of replacements) {
    check(start >= pos, 'SCHEMA')
    output.push(s.source.slice(pos, start), token)
    pos = end
  }
  const result = output.join('') + s.source.slice(pos)
  parseA2L(result)
  return result
}

export function physical(p: Param, raw: number) {
  let x = p.factor * raw + p.offset
  if (p.table) {
    const { mode, points, fallback } = p.table
    let lo = 0,
      hi = points.length
    while (lo < hi) {
      const mid = (lo + hi) >>> 1
      if (points[mid]![0] < raw) lo = mid + 1
      else hi = mid
    }
    const b = points[lo],
      a = points[lo - 1]
    if (b && b[0] === raw) x = b[1]
    else if (a && b && mode === 'TAB_INTP')
      x = a[1] + ((raw - a[0]) / (b[0] - a[0])) * (b[1] - a[1])
    else {
      check(fallback !== undefined, 'TYPE')
      x = fallback
    }
  }
  check(Number.isFinite(x), 'TYPE')
  return x
}
function unpack(p: Param, v: DataView) {
  const l = p.little
  switch (p.type) {
    case 'FLOAT32_IEEE':
      return v.getFloat32(0, l)
    case 'FLOAT64_IEEE':
      return v.getFloat64(0, l)
    case 'A_INT64':
      return Number(v.getBigInt64(0, l))
    case 'A_UINT64':
      return Number(v.getBigUint64(0, l))
    case 'UBYTE':
      return v.getUint8(0)
    case 'SBYTE':
      return v.getInt8(0)
    case 'UWORD':
      return v.getUint16(0, l)
    case 'SWORD':
      return v.getInt16(0, l)
    case 'ULONG':
      return v.getUint32(0, l)
    case 'SLONG':
      return v.getInt32(0, l)
  }
}
export function packValue(p: Param, x: number) {
  check(Number.isFinite(x), 'TYPE')
  const buf = new ArrayBuffer(p.size),
    v = new DataView(buf),
    l = p.little
  if (p.type === 'FLOAT32_IEEE') v.setFloat32(0, x, l)
  else if (p.type === 'FLOAT64_IEEE') v.setFloat64(0, x, l)
  else {
    check(Number.isSafeInteger(x), 'TYPE')
    if (p.size === 8) v.setBigInt64(0, BigInt(x), l)
    else if (p.size === 4) v.setInt32(0, x, l)
    else if (p.size === 2) v.setInt16(0, x, l)
    else v.setInt8(0, x)
  }
  check(unpack(p, v) === x, 'TYPE')
  physical(p, x)
  return new Uint8Array(buf)
}
export function readImage(s: Schema | undefined, img: ImageData): Raw {
  check(s, 'SCHEMA')
  const raw: Raw = {}
  let used = 0
  for (const p of Object.values(s.params)) {
    if (!img.bytes.has(p.addr)) continue
    const buf = new Uint8Array(p.size)
    for (let i = 0; i < p.size; i++) {
      const byte = img.bytes.get(p.addr + i)
      check(byte !== undefined, 'ADDRESS')
      buf[i] = byte
      used++
    }
    const x = unpack(p, new DataView(buf.buffer))
    packValue(p, x)
    raw[p.key] = x
  }
  check(used > 0 && used === img.bytes.size, 'ADDRESS')
  return raw
}
export function encode(s: Schema, raw: Raw, fmt: Format) {
  const bytes = new Map<number, number>()
  for (const [k, x] of Object.entries(raw)) {
    const p = s.params[k]
    check(p && safe(k), 'SCHEMA')
    packValue(p, x).forEach((b, i) => bytes.set(p.addr + i, b))
  }
  return serializeImage({ bytes }, fmt)
}
