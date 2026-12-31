import { check, serializeImage, type ImageData, type Format } from './image'
export { decode, serializeImage, type Format } from './image'
import type { SourceTrace, SourceSite } from './a2l-includes'
import {
  composeFields,
  memoryLayout,
  parseMask,
  positionBits,
  readFields,
  wordBytes,
  type MaskWord,
  type ReservedBits,
} from './bit-mask'
import {
  checkRecords,
  restoreRecords,
  recordReader,
  type RecordPlan,
  type ResolvedRecord,
} from './dynamic-layout'
import { commonAlignment, embeddedLayout, recordLayout, widths, type Kind } from './direct-layout'
import {
  compileFormula,
  evaluateFormula,
  formulaVerifier,
  invertFormula,
  formulaLock,
  type Formula,
} from './formula'
export type Raw = Record<string, number>
type NumericTable = {
  mode: 'TAB_INTP' | 'TAB_NOINTP'
  points: [number, number][]
  fallback?: number
}
type VerbalTable = { mode: 'TAB_VERB'; ranges: [number, number, string][]; fallback?: string }
type Scaling = {
  formula?: Formula
  factor: number
  offset: number
  unit: string
  table?: NumericTable | VerbalTable
}
type Axis = { input: string; count: number; min: number; max: number; unit: string } & (
  | { kind: 'FIX_AXIS'; values: number[] }
  | { kind: 'COM_AXIS'; ref: string; direction: string; type: Kind; scale: Scaling }
  | {
      kind: 'STD_AXIS'
      ref: string
      direction: string
      type: Kind
      scale: Scaling
      little: boolean
      offset: number
    }
)
export type Grid = {
  plan?: RecordPlan
  name: string
  kind: string
  dimensions: number[]
  layout: string
  axes: Axis[]
  embedded?: { owner: string; axis: 'X' | 'Y'; definition: Extract<Axis, { kind: 'STD_AXIS' }> }
}
export interface Param extends Scaling {
  bitMask?: string
  grid?: Grid
  index?: number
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
  formulas?: { total: number; blocked: number; sample: string[] }
  records?: ResolvedRecord[]
  maskWords?: MaskWord[]
  source: string
  provenance?: SourceTrace
  locations?: Record<string, SourceSite>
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
type Include = { start: number; end: number; target: string; scope: string; module?: string }
function tree(src: string, includes?: Include[]) {
  check(src.length <= 8_000_000 && !src.includes('\0'), 'SIZE')
  const root: Block = { start: 0, end: src.length, offsets: [], tag: '', children: [], words: [] },
    stack = [root]
  // Token boundaries survive quoted comment delimiters and doubled ASAP2 quotes.
  const re =
    /\s+|\/\*[\s\S]*?\*\/|\/\/[^\n\r]*|"(?:[^"\\]|\\.|"")*"|\/begin\b|\/end\b|\/include\b|[^"\s/]+/gy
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
    check(!/^#(?:include\b|$)/i.test(token), 'A2L_DIALECT')
    if (token === '/include') {
      // Only a supplied set may expand directives. Keep quoted text and comments opaque.
      check(includes, 'A2L_MISSING')
      check(
        !pending &&
          (b === root ||
            (b.words.length === 2 &&
              ((b.tag === 'PROJECT' && stack.length === 2) ||
                (b.tag === 'MODULE' &&
                  (stack.length === 2 || (stack.length === 3 && stack[1]!.tag === 'PROJECT')))))),
        'A2L_SCOPE',
      )
      const start = i - token.length
      check(!start || /\s/.test(src[start - 1]!), 'A2L_INCLUDE')
      const arg = /\s+(?:"([^"\r\n]+)"|([^\s"]+))(?=\s|$)/y
      arg.lastIndex = i
      const match = arg.exec(src)
      check(match, 'A2L_INCLUDE')
      i = re.lastIndex = arg.lastIndex
      check(includes.length < 64, 'A2L_LIMIT')
      includes.push({
        start,
        end: i,
        target: match[1] ?? match[2]!,
        scope: b.tag,
        module: b.tag === 'MODULE' ? b.words[0] : undefined,
      })
    } else if (pending) {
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
const moduleBlocks = new Set([
  'AXIS_PTS',
  'CHARACTERISTIC',
  'COMPU_METHOD',
  'COMPU_TAB',
  'COMPU_VTAB',
  'COMPU_VTAB_RANGE',
  'RECORD_LAYOUT',
  'FUNCTION',
  'MOD_COMMON',
  'MOD_PAR',
  'MEASUREMENT',
  'GROUP',
  'UNIT',
  'IF_DATA',
  'A2ML',
])
// Validate each fragment as a closed unit, before joining it to its parent.
// An included file cannot close its caller’s blocks or inject partial field lists.
export function scanA2LFile(source: string, scope: string) {
  const includes: Include[] = []
  const root = tree(source, includes)
  if (!scope) {
    check(root.children.length === 1 && root.children[0]?.tag === 'PROJECT', 'A2L_SCOPE')
    check(root.children[0].words.length === 2, 'A2L_SCOPE')
  } else {
    check(!root.words.length, 'A2L_SCOPE')
    for (const child of root.children) {
      check(
        scope === 'PROJECT'
          ? ['MODULE', 'HEADER'].includes(child.tag)
          : moduleBlocks.has(child.tag),
        'A2L_SCOPE',
      )
    }
  }
  const top = scope ? root : root.children[0]!
  if (scope !== 'MODULE') {
    for (const child of top.children) {
      check(child.tag === 'HEADER' || child.tag === 'MODULE', 'A2L_SCOPE')
      if (child.tag === 'MODULE') check(child.words.length === 2, 'A2L_SCOPE')
    }
  }
  for (const ref of includes) {
    if (!ref.scope) ref.scope = scope
    check(ref.scope === 'PROJECT' || ref.scope === 'MODULE', 'A2L_SCOPE')
  }
  return includes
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
function verbalTables(m: Block, numeric: Map<string, string[]>) {
  const result = new Map<string, VerbalTable>()
  for (const tag of ['COMPU_VTAB', 'COMPU_VTAB_RANGE']) {
    const range = tag === 'COMPU_VTAB_RANGE'
    for (const { words: w, children } of blocks(m, tag)) {
      const name = w[0]
      check(
        name && safe(name) && !result.has(name) && !numeric.has(name) && !children.length,
        'SCHEMA',
      )
      unquote(w[1])
      check(range || w[2] === 'TAB_VERB', 'SCHEMA')
      let i = range ? 2 : 3
      const n = num(w[i++])
      check(Number.isInteger(n) && n > 0 && n <= 100000, 'SCHEMA')
      const table: VerbalTable = { mode: 'TAB_VERB', ranges: [] }
      for (let j = 0; j < n; j++) {
        const min = num(w[i++]),
          max = range ? num(w[i++]) : min,
          text = unquote(w[i++])
        check(
          Number.isSafeInteger(min) &&
            Number.isSafeInteger(max) &&
            min <= max &&
            text.length > 0 &&
            text.length <= 512,
          'SCHEMA',
        )
        table.ranges.push([min, max, text])
      }
      table.ranges.sort((a, b) => a[0] - b[0])
      for (let j = 1; j < n; j++) check(table.ranges[j - 1]![1] < table.ranges[j]![0], 'SCHEMA')
      if (w[i] === 'DEFAULT_VALUE') {
        table.fallback = unquote(w[++i])
        check(table.fallback.length > 0 && table.fallback.length <= 512, 'SCHEMA')
        i++
      }
      check(i === w.length, 'SCHEMA')
      result.set(name, table)
    }
  }
  return result
}
function conversion(
  w: string[] | undefined,
  tables: Map<string, string[]>,
  verbal: Map<string, VerbalTable>,
): Scaling {
  if (!w) return { factor: 1, offset: 0, unit: '' }
  unquote(w[1])
  unquote(w[3])
  const unit = unquote(w[4])
  if (w[2] === 'TAB_VERB') {
    const table = verbal.get(w[6] ?? '')
    check(w.length === 7 && w[5] === 'COMPU_TAB_REF' && table, 'SCHEMA')
    return { factor: 1, offset: 0, unit, table }
  }
  if (w[2] === 'TAB_INTP' || w[2] === 'TAB_NOINTP') {
    const t = tables.get(after(w, 'COMPU_TAB_REF') ?? '')
    check(w.length === 7 && w[5] === 'COMPU_TAB_REF' && t && t[2] === w[2], 'SCHEMA')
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
    const end = 4 + 2 * count
    check(
      t.length === end || (t.length === end + 2 && t[end] === 'DEFAULT_VALUE_NUMERIC'),
      'SCHEMA',
    )
    if (t.length > end) table.fallback = num(t[end + 1])
    return { factor: 1, offset: 0, unit, table }
  }
  if (w[2] === 'IDENTICAL' && w.length === 5) return { factor: 1, offset: 0, unit }
  if (w[2] === 'LINEAR') {
    const i = w.indexOf('COEFFS_LINEAR')
    check(i === 5 && w.length === 8, 'SCHEMA')
    return { factor: num(w[i + 1]), offset: num(w[i + 2]), unit }
  }
  // RAT_FUNC specifies the inverse relation, internal = (b*p+c)/f.
  if (w[2] === 'RAT_FUNC') {
    const i = w.indexOf('COEFFS')
    check(i === 5 && w.length === 12, 'SCHEMA')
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
// Keep declaration offsets in the expanded input before removing other modules.
// Use the same parsed blocks for selection and the source map.
export function expandedModule(source: string, selected?: string) {
  const list = modules(source)
  if (!selected && list.length > 1)
    return { kind: 'modules' as const, modules: list.map((m) => m.words[0]!) }
  const m = selected ? list.find((b) => b.words[0] === selected) : list[0]
  check(m, 'SCHEMA')
  return {
    kind: 'selected' as const,
    module: m.words[0]!,
    source: withoutPeers(source, list, m.words[0]!),
    start: m.start,
    parameters: m.children
      .filter((b) => b.tag === 'CHARACTERISTIC' || b.tag === 'AXIS_PTS' || !moduleBlocks.has(b.tag))
      .flatMap((b) => [
        {
          name: b.words[0] ?? '',
          kind: b.tag === 'CHARACTERISTIC' ? (b.words[2] ?? '') : b.tag,
          role: moduleBlocks.has(b.tag) ? 'object' : 'unsupported',
          start: b.start,
        },
        ...blocks(b, 'AXIS_DESCR').flatMap((a, i) =>
          a.words[0] === 'STD_AXIS'
            ? [
                {
                  name: b.words[0]! + (i === 0 ? '.X' : '.Y'),
                  role: 'embedded',
                  kind: 'STD_AXIS',
                  start: a.start,
                },
              ]
            : [],
        ),
      ]),
  }
}
export function moduleNames(source: string) {
  return modules(source).map((m) => m.words[0]!)
}
// A module defines its own address space. Keep the project header and all global comments.
export function selectModule(source: string, name: string) {
  return withoutPeers(source, modules(source), name)
}
function withoutPeers(source: string, list: Block[], name: string) {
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
function moduleInfo(block?: Block, withImage = false) {
  const w = block?.words ?? [],
    epk = after(w, 'EPK')
  const addresses: number[] = [],
    constants: [string, string][] = []
  if (block) unquote(w[0])
  for (let i = 1; i < w.length; i++) {
    if (w[i] === 'ADDR_EPK') addresses.push(num(w[++i]))
    else if (w[i] === 'SYSTEM_CONSTANT') constants.push([unquote(w[++i]), unquote(w[++i])])
  }
  const ids = new Set<string>()
  const segments = (block ? blocks(block, 'MEMORY_SEGMENT') : []).map(({ words, children }) => {
    // The local image profile has no memory pages, mirrored segments or
    // ECU-specific address translation. Never guess what an offset means.
    if (withImage) {
      check(
        words.length === 12 &&
          !children.length &&
          words[2] === 'DATA' &&
          ['RAM', 'ROM', 'FLASH', 'EEPROM'].includes(words[3]!) &&
          ['INTERN', 'EXTERN'].includes(words[4]!) &&
          words.slice(7).every((x) => x === '-1') &&
          !ids.has(words[0]!),
        'LAYOUT_SEGMENT',
      )
      ids.add(words[0]!)
    }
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

export function parseA2L(source: string, image?: ImageData): Schema {
  return parseModule(source, image, formulaVerifier())
}

// Only this inspection path requires an unambiguous firmware identity.
// Regular parameter imports keep their existing MOD_PAR profile.
export function parseFullImageA2L(source: string, image: ImageData) {
  return parseModule(source, image, formulaVerifier(), true)
}

// Only data descriptors leave this diagnostic path. A failed inverse may
// still have a definite address. Never return the intermediate schema.
export function inspectA2LCells(source: string, image?: ImageData) {
  const verify = formulaVerifier()
  const failures = new Map<Formula, Map<Kind, 'FORMULA_INVERSE' | 'FORMULA_DOMAIN'>>()
  const s = parseModule(source, image, (field) => {
    const f = field.formula
    if (!f || failures.get(f)?.has(field.type)) return
    try {
      verify(field)
    } catch (e) {
      if (
        !(e instanceof Error) ||
        (e.message !== 'FORMULA_INVERSE' && e.message !== 'FORMULA_DOMAIN')
      )
        throw e
      if (!failures.has(f)) failures.set(f, new Map())
      failures.get(f)!.set(field.type, e.message)
    }
  })
  if (image)
    check(
      Object.keys(readImage(s, image)).length === Object.keys(s.params).length,
      'LAYOUT_INCOMPLETE',
    )
  return Object.values(s.params).map((p) => {
    const lock = formulaLock(p)
    const error = p.formula && failures.get(p.formula)?.get(p.type)
    const group = p.grid?.name ?? p.key
    const reason: 'FORMULA_MISSING' | 'FORMULA_WIDTH' | 'SUPPORTED' =
      lock === 'missing' ? 'FORMULA_MISSING' : lock === 'width' ? 'FORMULA_WIDTH' : 'SUPPORTED'
    return {
      owner: p.grid?.embedded?.owner ?? group,
      group,
      key: p.key,
      addr: p.addr,
      reason: error ?? reason,
    }
  })
}
function parseModule(
  source: string,
  image: ImageData | undefined,
  verify: ReturnType<typeof formulaVerifier>,
  fullImage = false,
): Schema {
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
  const verbal = verbalTables(m, tables)
  check(!methods.has('NO_COMPU_METHOD'), 'SCHEMA')
  const formulas = new Map<string, Formula>()
  for (const block of m.children) {
    const w = block.words
    if (block.tag === 'COMPU_METHOD' && w[2] === 'FORM') {
      const child = block.children[0]
      check(
        w.length === 5 &&
          block.children.length === 1 &&
          child?.tag === 'FORMULA' &&
          child.start > block.offsets[4]! &&
          !child.children.length,
        'FORMULA_SYNTAX',
      )
      const a = child.words
      check(a.length === 1 || (a.length === 3 && a[1] === 'FORMULA_INV'), 'FORMULA_SYNTAX')
      check(formulas.size < 256, 'FORMULA_LIMIT')
      unquote(w[1])
      unquote(w[3])
      unquote(w[4])
      formulas.set(w[0]!, {
        forward: compileFormula(unquote(a[0])),
        ...(a.length === 3 ? { inverse: compileFormula(unquote(a[2])) } : {}),
      })
    } else if (['RECORD_LAYOUT', 'COMPU_TAB', 'COMPU_METHOD'].includes(block.tag)) {
      check(!block.children.length, 'SCHEMA')
    } else check(block.tag !== 'FORMULA' && block.tag !== 'FORMULA_INV', 'FORMULA_SYNTAX')
  }
  const scales = new Map<string, Scaling>()
  function scaling(method: string) {
    const methodData = methods.get(method)
    check(method === 'NO_COMPU_METHOD' || methodData, 'SCHEMA')
    let scale = scales.get(method)
    if (!scale) {
      const formula = formulas.get(method)
      scale = formula
        ? { factor: 1, offset: 0, unit: unquote(methodData![4]), formula }
        : conversion(methodData, tables, verbal)
      check(Number.isFinite(scale.factor) && Number.isFinite(scale.offset), 'SCHEMA')
      scales.set(method, scale)
    }
    return scale
  }
  const common = single(m, 'MOD_COMMON')?.words ?? [],
    mod = single(m, 'MOD_PAR')?.words ?? []
  const version = after(mod, 'VERSION')
  const commonOrder = after(common, 'BYTE_ORDER')
  const orders = ['MSB_FIRST', 'MSB_LAST', 'BIG_ENDIAN', 'LITTLE_ENDIAN']
  const maskDefaults =
    (!common.includes('BYTE_ORDER') ||
      (commonOrder !== undefined &&
        orders.includes(commonOrder) &&
        common.indexOf('BYTE_ORDER') === common.lastIndexOf('BYTE_ORDER'))) &&
    (!common.includes('DEPOSIT') ||
      (after(common, 'DEPOSIT') === 'ABSOLUTE' &&
        common.indexOf('DEPOSIT') === common.lastIndexOf('DEPOSIT')))
  if (fullImage) {
    check(
      mod.filter((s) => s === 'EPK').length === 1 &&
        mod.filter((s) => s === 'ADDR_EPK').length === 1,
      'IMAGE_TARGET',
    )
    check(
      m.words.length === 2 &&
        project.words.length === 2 &&
        project.children.every((b) => b.tag === 'MODULE' || b.tag === 'HEADER') &&
        m.children.every(
          (b) => moduleBlocks.has(b.tag) && b.tag !== 'IF_DATA' && b.tag !== 'A2ML',
        ) &&
        !single(m, 'MOD_COMMON')?.children.length &&
        single(m, 'MOD_PAR')?.children.every((b) => b.tag === 'MEMORY_SEGMENT') &&
        maskDefaults,
      'IMAGE_A2L',
    )
    if (common.length) unquote(common[0])
    commonAlignment(common)
    // Reject offsets, paging or vendor-specific address rules in this profile.
    for (let i = 1; i < mod.length; i += 2) {
      check(
        ['VERSION', 'EPK', 'ADDR_EPK'].includes(mod[i]!) && mod[i + 1] !== undefined,
        'IMAGE_A2L',
      )
      if (mod[i] !== 'ADDR_EPK') unquote(mod[i + 1])
    }
  }
  const info = moduleInfo(single(m, 'MOD_PAR'), !!image)
  const reader = recordReader(info.segments, image)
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
  const names = new Set<string>()
  const definitions = m.children.filter((b) => b.tag === 'AXIS_PTS' || b.tag === 'CHARACTERISTIC')
  const byBlock = new Map<Block, Param[]>()
  const references = new Map<
    string,
    { param: Param; method: string; input: string; scale: Scaling }
  >()
  let count = 0
  // Resolve shared axes first, including declarations following their users.
  for (const block of [...blocks(m, 'AXIS_PTS'), ...blocks(m, 'CHARACTERISTIC')]) {
    const axis = block.tag === 'AXIS_PTS'
    const cells: Param[] = []
    byBlock.set(block, cells)
    const w = block.words,
      k = w[0],
      kind = w[2]
    check(k && safe(k) && w.length >= (axis ? 10 : 9), 'SCHEMA')
    check(!names.has(k), 'SCHEMA')
    names.add(k)
    const title = unquote(w[1]),
      addr = num(w[axis ? 2 : 3]),
      layout = layouts.get(w[4]!)
    check(layout && Number.isInteger(addr) && addr >= 0 && num(w[5]) >= 0, 'SCHEMA')
    const axisBlocks = blocks(block, 'AXIS_DESCR')
    const embedded = axisBlocks.some((a) => a.words[0] === 'STD_AXIS')
    if (embedded) check(!axis && (kind === 'CURVE' || kind === 'MAP'), 'STD_LAYOUT')
    const order = after(w, 'BYTE_ORDER') ?? commonOrder ?? 'MSB_LAST'
    check(orders.includes(order), 'SCHEMA')
    const spec = embedded ? recordLayout(layout, common, axisBlocks, addr) : undefined
    const resolved = spec?.dynamic
      ? reader.resolve(spec, k, addr, order === 'MSB_LAST' || order === 'LITTLE_ENDIAN')
      : undefined
    const record = resolved ?? (spec ? embeddedLayout(spec, addr, info.segments) : undefined)
    const runtime = resolved ? { plan: resolved.plan } : {}
    if (!record) {
      check(
        layout[1] === (axis ? 'AXIS_PTS_X' : 'FNC_VALUES') &&
          layout[2] === '1' &&
          layout[5] === 'DIRECT' &&
          layout.length === 6,
        'SCHEMA: RECORD_LAYOUT',
      )
    }
    const position = record?.values.direction ?? layout[4]!
    check(
      (axis ? ['INDEX_INCR', 'INDEX_DECR'] : ['ROW_DIR', 'COLUMN_DIR']).includes(position),
      'SCHEMA: RECORD_LAYOUT',
    )
    const type = (record?.values.type ?? layout[3]) as Kind
    check(Object.hasOwn(widths, type), 'SCHEMA')
    const size = widths[type],
      method = w[6]!,
      scale = scaling(method)
    if (scale.formula) verify({ formula: scale.formula, type })
    if (scale.table?.mode === 'TAB_VERB') {
      check(!axis && !type.startsWith('FLOAT'), 'SCHEMA')
      const lo = scale.table.ranges[0]![0],
        hi = scale.table.ranges.at(-1)![1]
      const signed = type.startsWith('S') || type === 'A_INT64',
        n = 2 ** (8 * size - Number(signed))
      check(lo >= (signed ? -n : 0) && hi < n, 'SCHEMA')
    }
    const min = num(w.at(axis ? 8 : 7)),
      max = num(w.at(axis ? 9 : 8))
    check(min <= max, 'SCHEMA')
    check(
      block.children.every(
        (b) => b.tag === 'AXIS_DESCR' || b.tag === 'ANNOTATION' || b.tag === 'FUNCTION_LIST',
      ),
      'SCHEMA',
    )
    const rank = ['VALUE', 'CURVE', 'MAP', 'CUBOID', 'CUBE_4', 'CUBE_5'].indexOf(kind!)
    check(axis || kind === 'VAL_BLK' || rank >= 0, 'SCHEMA')
    check(axisBlocks.length === (axis || rank < 0 ? 0 : rank), 'SCHEMA: AXIS_DESCR')
    let bitMask: string | undefined
    const dimensions: number[] = []
    const seen = new Set<string>()
    for (let n = axis ? 10 : 9; n < w.length;) {
      const keyword = w[n++]!
      check(!seen.has(keyword), 'SCHEMA')
      seen.add(keyword)
      if (keyword === 'BIT_MASK') {
        check(!axis && kind === 'VALUE', 'BIT_MASK')
        bitMask = parseMask(w[n++], type, size)
      } else if (keyword === 'MATRIX_DIM' || keyword === 'NUMBER') {
        check(
          !axis && !dimensions.length && (keyword === 'MATRIX_DIM' || !rank || kind === 'VAL_BLK'),
          'SCHEMA',
        )
        do {
          const d = num(w[n++])
          check(Number.isSafeInteger(d) && d > 0 && dimensions.length < 5, 'SCHEMA')
          dimensions.push(d)
        } while (keyword === 'MATRIX_DIM' && /^\d+$/.test(w[n] ?? ''))
      } else if (keyword === 'BYTE_ORDER') check(w[n++] !== undefined, 'SCHEMA')
      else if (
        keyword === 'PHYS_UNIT' ||
        keyword === 'FORMAT' ||
        keyword === 'DISPLAY_IDENTIFIER'
      ) {
        if (keyword === 'DISPLAY_IDENTIFIER') check(safe(w[n++] ?? ''), 'SCHEMA')
        else unquote(w[n++])
      } else check(keyword === 'RXSWIN' || keyword === 'GUARD_RAILS', 'SCHEMA')
    }
    if (bitMask) {
      check(!dimensions.length && maskDefaults, 'BIT_MASK')
    }
    if (axis) {
      check(safe(w[3]!), 'SCHEMA')
      dimensions.push(num(w[7]))
    }
    if (kind === 'VAL_BLK') check(dimensions.length, 'SCHEMA')
    const axes = axisBlocks.map((a, axisIndex): Axis => {
      const [tag, input, method] = a.words
      const count = resolved?.plan.counts[axisIndex] ?? num(a.words[3]),
        min = num(a.words[4]),
        max = num(a.words[5])
      check(
        input &&
          safe(input) &&
          method &&
          Number.isSafeInteger(count) &&
          count >= 1 &&
          count <= 100000 &&
          min <= max,
        'SCHEMA: AXIS_DESCR',
      )
      if (tag === 'STD_AXIS') {
        const field = record?.points[axisIndex]
        check(field && a.words.length === 6 && !a.children.length, 'STD_LAYOUT')
        const scale = scaling(method)
        check(scale.table?.mode !== 'TAB_VERB', 'STD_LAYOUT')
        if (scale.formula) verify({ formula: scale.formula, type: field.type })
        const ref = k + (axisIndex === 0 ? '.X' : '.Y')
        check(safe(ref) && !names.has(ref), 'SCHEMA')
        names.add(ref)
        return {
          kind: tag,
          ref,
          count,
          input,
          min,
          max,
          direction: field.direction,
          type: field.type,
          scale,
          unit: scale.unit,
          little: order === 'MSB_LAST' || order === 'LITTLE_ENDIAN',
          offset: field.address - addr,
        }
      }
      if (tag === 'COM_AXIS') {
        const ref = a.words[7],
          shared = ref && references.get(ref)
        check(
          a.words.length === 8 &&
            a.words[6] === 'AXIS_PTS_REF' &&
            !a.children.length &&
            ref &&
            shared,
          'SCHEMA: AXIS_PTS_REF',
        )
        const { param } = shared
        check(
          param.grid?.dimensions[0] === count &&
            param.min === min &&
            param.max === max &&
            shared.input === input &&
            shared.method === method,
          'SCHEMA: AXIS_PTS_REF',
        )
        return {
          kind: tag,
          ref,
          count,
          input,
          min,
          max,
          direction: param.grid.layout,
          type: param.type,
          scale: shared.scale,
          unit: param.unit,
        }
      }
      check(tag === 'FIX_AXIS', 'SCHEMA: AXIS_DESCR')
      const scale = scaling(method)
      check(!scale.table && !scale.formula, 'SCHEMA: FIX_AXIS')
      let values: number[]
      if (a.children.length) {
        const list = single(a, 'FIX_AXIS_PAR_LIST')
        check(
          a.words.length === 6 &&
            a.children.length === 1 &&
            list &&
            !list.children.length &&
            list.words.length === count,
          'SCHEMA: FIX_AXIS',
        )
        values = list.words.map(num)
      } else {
        const mode = a.words[6],
          start = num(a.words[7]),
          step = num(a.words[8])
        check(
          a.words.length === 10 &&
            num(a.words[9]) === count &&
            (mode === 'FIX_AXIS_PAR_DIST' ||
              (mode === 'FIX_AXIS_PAR' && Number.isInteger(step) && step >= 0 && step <= 31)),
          'SCHEMA: FIX_AXIS',
        )
        const delta = mode === 'FIX_AXIS_PAR' ? 2 ** step : step
        check(delta > 0, 'SCHEMA: FIX_AXIS')
        values = Array.from({ length: count }, (_, j) => start + delta * j)
      }
      values = values.map((v) => v * scale.factor + scale.offset)
      check(
        values.every((x, i) => x >= min && x <= max && (!i || x > values[i - 1]!)),
        'SCHEMA: FIX_AXIS',
      )
      return { kind: tag, count, input, min, max, unit: scale.unit, values }
    })
    if (resolved && dimensions.length) {
      check(
        dimensions.length === axes.length &&
          dimensions.every((n, i) => n === resolved.plan.capacity[i]),
        'SCHEMA: MATRIX_DIM',
      )
      dimensions.length = 0
    }
    if (axes.length) {
      if (!dimensions.length) dimensions.push(...axes.map((a) => a.count))
      check(
        dimensions.length === axes.length && axes.every((a, n) => a.count === dimensions[n]),
        'SCHEMA: MATRIX_DIM',
      )
    }
    const grid: Grid | undefined = dimensions.length
      ? { ...runtime, name: k, kind: axis ? 'AXIS_PTS' : kind!, dimensions, layout: position, axes }
      : undefined
    const length = dimensions.reduce((n, d) => n * d, 1)
    check(Number.isInteger(length) && length >= 1 && (count += length) <= 100000, 'SIZE')
    const valueStart = record?.values.address ?? addr
    check(valueStart + size * length <= 2 ** 32, 'ADDRESS')
    const unit = after(w, 'PHYS_UNIT'),
      group = groups.get(k) ?? (axis ? 'Achsen' : 'Allgemein')
    const guarded = /(?:^|[. _-])RXSWIN\b/i.test(k + ' ' + title) || w.includes('RXSWIN')
    for (let j = 0; j < length; j++) {
      const key = length === 1 ? k : k + '[' + j + ']'
      check(safe(key) && !Object.hasOwn(params, key), 'SCHEMA')
      params[key] = {
        ...(grid ? { grid, index: j } : {}),
        ...(bitMask ? { bitMask } : {}),
        ...scale,
        key,
        title,
        addr: resolved?.address(j) ?? valueStart + j * size,
        type,
        size,
        little: order === 'MSB_LAST' || order === 'LITTLE_ENDIAN',
        unit: unit ? unquote(unit) : scale.unit,
        min,
        max,
        group,
        protected: guarded,
      }
      cells.push(params[key]!)
      if (axis && !j) references.set(k, { param: params[key]!, method, input: w[3]!, scale })
    }
    // Point keys follow storage order, while axisKey maps a logical coordinate.
    // These are owned cells, never shared AXIS_PTS declarations.
    for (const [i, a] of axes.entries()) {
      if (a.kind !== 'STD_AXIS') continue
      check((count += a.count) <= 100000, 'SIZE')
      const axisGrid: Grid = {
        ...runtime,
        name: a.ref,
        kind: 'AXIS_PTS',
        layout: a.direction,
        dimensions: [a.count],
        axes: [],
        embedded: { owner: k, axis: i === 0 ? 'X' : 'Y', definition: a },
      }
      const size = widths[a.type]
      for (let j = 0; j < a.count; j++) {
        const key = a.count === 1 ? a.ref : a.ref + '[' + j + ']'
        check(safe(key) && !Object.hasOwn(params, key), 'SCHEMA')
        const p: Param = {
          ...a.scale,
          grid: axisGrid,
          index: j,
          key,
          title: a.input,
          addr: addr + a.offset + j * size,
          type: a.type,
          size,
          little: a.little,
          min: a.min,
          max: a.max,
          group,
          protected: guarded,
        }
        params[key] = p
        cells.push(p)
      }
    }
  }
  check(count, 'SCHEMA')
  const maskWords = memoryLayout(params, info.segments)
  const converted = formulas.size ? Object.values(params).filter((p) => p.formula) : []
  const blocked = converted.filter(formulaLock)
  const sample = blocked
    .slice(0, 8)
    .concat(converted.filter((p) => !formulaLock(p)).slice(0, 8))
    .slice(0, 8)
    .map((p) => p.key)
  return {
    ...(converted.length
      ? { formulas: { total: converted.length, blocked: blocked.length, sample } }
      : {}),
    ...reader.finish(params),
    ...(maskWords.length ? { maskWords } : {}),
    source,
    // UI and historical projections keep source order, even with forward references.
    params: references.size
      ? Object.fromEntries(definitions.flatMap((b) => byBlock.get(b)!.map((p) => [p.key, p])))
      : params,
    name: m.words[0],
    info,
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

export function verbalText(p: Scaling, raw: number) {
  const t = p.table
  check(t?.mode === 'TAB_VERB' && Number.isSafeInteger(raw), 'TYPE')
  let lo = 0,
    hi = t.ranges.length
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (t.ranges[mid]![1] < raw) lo = mid + 1
    else hi = mid
  }
  const r = t.ranges[lo]
  if (r && raw >= r[0]) return r[2]
  check(t.fallback !== undefined, 'TYPE')
  return t.fallback
}
export function verbalRaw(p: Param, text: string) {
  const t = p.table
  check(t?.mode === 'TAB_VERB' && t.fallback !== text, 'VERBAL')
  let match: number | undefined
  for (const [a, b, label] of t.ranges)
    if (label === text) {
      check(a === b && match === undefined, 'VERBAL')
      match = a
    }
  check(match !== undefined, 'VERBAL')
  packValue(p, match)
  return match
}
export function axisKey(a: Exclude<Axis, { kind: 'FIX_AXIS' }>, i: number) {
  const j = a.direction === 'INDEX_DECR' ? a.count - 1 - i : i
  return a.count === 1 ? a.ref : a.ref + '[' + j + ']'
}
export function axisValue(a: Axis, index: number, raw: Raw) {
  if (a.kind === 'FIX_AXIS') return a.values[index]!
  const x = raw[axisKey(a, index)]
  return x === undefined ? undefined : physical(a.scale, x)
}
// Preserve flat keys in memory order. Only X and Y swap for a column-major layout.
export function indices(grid: Grid, offset: number) {
  const result: number[] = []
  for (let n = 0; n < grid.dimensions.length; n++) {
    const i = grid.layout === 'COLUMN_DIR' && grid.dimensions.length > 1 && n < 2 ? 1 - n : n
    const count = grid.dimensions[i]!
    result[i] = grid.layout === 'INDEX_DECR' ? count - 1 - offset : offset % count
    offset = Math.floor(offset / count)
  }
  return result
}
export function invalidAxisPoints(s: Schema, raw: Raw) {
  const invalid = new Set<string>(),
    checked = new Set<string>()
  for (const p of Object.values(s.params)) {
    if (!p.grid || p.index !== 0) continue
    for (const a of p.grid.axes) {
      if (a.kind === 'FIX_AXIS' || checked.has(a.ref)) continue
      checked.add(a.ref)
      let last = -Infinity
      for (let i = 0; i < a.count; i++) {
        const key = axisKey(a, i),
          value = axisValue(a, i, raw)
        if (value === undefined || value <= last || value < a.min || value > a.max) invalid.add(key)
        if (value !== undefined) last = value
      }
    }
  }
  return invalid
}
export function coordinates(p: Param, raw: Raw) {
  if (!p.grid) return []
  const { grid } = p
  return indices(grid, p.index!).map((index, i) => {
    const a = grid.axes[i]
    return {
      index,
      ref: a && a.kind !== 'FIX_AXIS' ? a.ref : undefined,
      ...(a?.kind === 'STD_AXIS' ? { embedded: true } : {}),
      input: a?.input,
      unit: a?.unit ?? '',
      value: a ? axisValue(a, index, raw) : undefined,
    }
  })
}
export function physical(p: Scaling, raw: number) {
  if (p.formula) return evaluateFormula(p.formula.forward, raw)
  let x = p.factor * raw + p.offset
  if (p.table?.mode === 'TAB_VERB') {
    verbalText(p, raw)
    return raw
  }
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
export function formulaRaw(p: Param, value: number) {
  check(p.formula && !formulaLock(p), 'FORMULA_READ_ONLY')
  check(Number.isFinite(value) && value >= p.min && value <= p.max, 'FORMULA_DOMAIN')
  const x = invertFormula(p.formula, value)
  packValue(p, x)
  return x
}
export function packValue(p: Param, x: number) {
  if (p.formula) {
    check(!formulaLock(p), 'FORMULA_READ_ONLY')
    const y = physical(p, x)
    check(y >= p.min && y <= p.max, 'FORMULA_DOMAIN')
    check(invertFormula(p.formula, y) === x, 'FORMULA_INVERSE')
  }
  return checkedBytes(p, x)
}
// Reading evidence may evaluate a one-way formula. Writing must prove the inverse.
function checkedBytes(p: Param, x: number) {
  check(Number.isFinite(x), 'TYPE')
  if (p.bitMask) {
    const bits = positionBits(p.bitMask, x)
    physical(p, x)
    return wordBytes(p, bits)
  }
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
// A touched embedded record must carry its own axis evidence. Unrelated
// records can still be omitted from a partial parameter file.
export function embeddedPoints(s: Schema, keys: string[]) {
  const touched = new Set<string>()
  for (const key of keys) {
    const g = s.params[key]?.grid
    if (g?.embedded) touched.add(g.embedded.owner)
    else if (g?.axes.some((a) => a.kind === 'STD_AXIS')) touched.add(g.name)
  }
  return touched.size
    ? Object.values(s.params).filter((p) => p.grid?.embedded && touched.has(p.grid.embedded.owner))
    : []
}
export function readImage(s: Schema | undefined, img: ImageData): Raw {
  return readParameterImage(s, img).patch
}
function validateReading(p: Param, x: number) {
  if (formulaLock(p)) checkedBytes(p, x)
  else packValue(p, x)
}
export function readParameterImage(
  s: Schema | undefined,
  img: ImageData,
): { patch: Raw; reserved?: ReservedBits } {
  check(s, 'SCHEMA')
  const raw: Raw = {}
  const fields = readFields(s, img.bytes, raw)
  let used = fields.used + checkRecords(s, img.bytes)
  for (const p of Object.values(s.params)) {
    if (!img.bytes.has(p.addr)) continue
    if (p.bitMask) {
      validateReading(p, raw[p.key]!)
      continue
    }
    const buf = new Uint8Array(p.size)
    for (let i = 0; i < p.size; i++) {
      const byte = img.bytes.get(p.addr + i)
      check(byte !== undefined, 'ADDRESS')
      buf[i] = byte
      used++
    }
    const x = unpack(p, new DataView(buf.buffer))
    validateReading(p, x)
    raw[p.key] = x
  }
  check(used > 0 && used === img.bytes.size, 'ADDRESS')
  const points = embeddedPoints(s, Object.keys(raw))
  if (points.length) {
    const invalid = invalidAxisPoints(s, raw)
    check(
      points.every((p) => !invalid.has(p.key)),
      'STD_AXIS',
    )
  }
  return Object.keys(fields.reserved).length
    ? { patch: raw, reserved: fields.reserved }
    : { patch: raw }
}
export function encode(s: Schema, raw: Raw, fmt: Format, reserved?: ReservedBits) {
  check(!s.formulas?.blocked, 'FORMULA_READ_ONLY')
  const bytes = new Map<number, number>()
  for (const [k, x] of Object.entries(raw)) {
    const p = s.params[k]
    check(p && safe(k), 'SCHEMA')
    const data = packValue(p, x)
    if (!p.bitMask) data.forEach((b, i) => bytes.set(p.addr + i, b))
  }
  composeFields(s, raw, reserved, bytes)
  if (s.records) {
    check(!invalidAxisPoints(s, raw).size, 'STD_AXIS')
    restoreRecords(s, bytes)
  }
  return serializeImage({ bytes }, fmt)
}

export function formulaPreview(s: Schema, raw?: Raw) {
  if (!s.formulas) return {}
  const { total, blocked, sample } = s.formulas
  return {
    formulas: {
      total,
      blocked,
      paired: !!raw,
      rows: sample.map((key) => {
        const d = s.params[key]!,
          f = d.formula!,
          x = raw?.[key]
        return {
          key,
          type: d.type,
          unit: d.unit,
          forward: f.forward.source,
          inverse: f.inverse?.source,
          lock: formulaLock(d),
          ...(x === undefined ? {} : { raw: x, value: physical(d, x) }),
        }
      }),
    },
  }
}
