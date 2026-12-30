import { z } from 'zod'
import { sha } from './digest'
import { check, decode, type ImageData, type Format } from './image'
import { expandedModule, parseA2L, scanA2LFile, safe } from './formats'

// Limits apply to the supplied set AND to traversal. Reusing the same small
// library in multiple modules must not bypass the expansion budget.
export const maxFiles = 32
const maxPath = 160,
  maxBytes = 8_000_000,
  maxUses = 64,
  maxDepth = 16
const storedFile = z.strictObject({
  path: z.string().max(maxPath),
  text: z.string().max(maxBytes),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
})
export const sourceSet = z.strictObject({
  profile: z.literal('A2L.01'),
  module: z.string().refine(safe),
  files: z.array(storedFile).min(1).max(maxFiles),
})
export type SourceSet = z.infer<typeof sourceSet>
type StoredFile = SourceSet['files'][number]
export type LocalSource = { path: string; file: File }
export type SourceSite = { path: string; line: number; column: number }
export type SourceTrace = {
  profile: 'A2L.01'
  module: string
  declaration: SourceSite
  expandedSha256: string
  files: { path: string; bytes: number; sha256: string }[]
  uses: { from: number; to: number; line: number; column: number; module?: string }[]
}
type Entry = LocalSource | StoredFile
const encoder = new TextEncoder()
const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })

// No filesystem, URL resolution, percent decoding, case folding or basename fallback.
function pathOf(raw: string, parent?: string) {
  check(raw.length > 0 && raw.length <= maxPath && !/(?:^|\/)\.{1,2}$/.test(raw), 'A2L_PATH')
  const parts = parent ? parent.split('/').slice(0, -1) : []
  for (const part of raw.split('/')) {
    if (parent && part === '.') continue
    if (parent && part === '..') {
      check(parts.length, 'A2L_PATH')
      parts.pop()
    } else {
      check(/^[A-Za-z0-9_+-][A-Za-z0-9_+. -]*$/.test(part) && !/[. ]$/.test(part), 'A2L_PATH')
      parts.push(part)
    }
  }
  const path = parts.join('/')
  check(path.length <= maxPath && /\.(a2l|a2li|inc|aml)$/i.test(path), 'A2L_PATH')
  return path
}
async function original(entry: Entry) {
  if ('text' in entry) {
    check(!/[\uD800-\uDFFF]/u.test(entry.text), 'A2L_ENCODING')
    return entry.text
  }
  const bytes = await entry.file.arrayBuffer()
  check(bytes.byteLength === entry.file.size, 'A2L_ENCODING')
  try {
    return decoder.decode(bytes)
  } catch {
    throw Error('A2L_ENCODING')
  }
}

// All offsets are visited in source order. Keep the line cursor per span so
// looking up 100,000 declarations does not rescan each preceding line.
function cursor(path: string, text: string, offset = 0, line = 1, column = 1) {
  return (target: number): SourceSite => {
    check(target >= offset && target <= text.length, 'A2L_SCOPE')
    while (offset < target) {
      const c = text[offset++]!
      if (c === '\r' || c === '\n') {
        if (c === '\r' || text[offset - 2] !== '\r') line++
        column = 1
      } else column++
    }
    return { path, line, column }
  }
}
export async function splitA2LFiles(files: readonly LocalSource[]) {
  check(files.length <= maxFiles, 'A2L_LIMIT')
  const images = files.filter((f) => /\.(hex|s19|s28|s37|mot|srec)$/i.test(f.path))
  check(images.length <= 1, 'LAYOUT_IMAGE')
  const entry = images[0]
  let input: { format: Format; text: string } | undefined
  if (entry) {
    check(entry.file.size <= 16_000_000, 'SIZE')
    const bytes = await entry.file.arrayBuffer()
    check(bytes.byteLength === entry.file.size, 'SIZE')
    let text: string
    try {
      text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
    } catch {
      throw Error('FORMAT')
    }
    input = { format: /\.hex$/i.test(entry.path) ? 'hex' : 's19', text }
  }
  const image = input && decode(input.text, input.format)
  return { input, image, imagePath: entry?.path, sources: files.filter((f) => f !== entry) }
}

export async function openA2LSet(
  root: string,
  entries: readonly Entry[],
  selected?: string,
  image?: ImageData,
) {
  check(image || entries.length >= 2, 'A2L_LIMIT')
  const resolved = await resolveA2LSources(root, entries, selected)
  if (resolved.kind === 'modules') return resolved
  const { source, trace, sites } = resolved
  const data = parseA2L(resolved.expanded, image)
  data.provenance = trace
  data.locations = Object.fromEntries(
    sites.filter((d) => d.role !== 'unsupported').map(({ name, site }) => [name, site]),
  )
  return { kind: 'schema' as const, data, source }
}

// Resolve once, keeping the original source coordinates even when a later
// layout check stops. Neither module selection nor source tracing grants rights.
export async function resolveA2LSources(
  root: string,
  entries: readonly Entry[],
  selected?: string,
) {
  check(entries.length >= 1 && entries.length <= maxFiles, 'A2L_LIMIT')
  const available = new Map<string, Entry>(),
    names = new Set<string>()
  let total = 0
  for (const entry of entries) {
    const path = pathOf(entry.path)
    check(!names.has(path.toLowerCase()), 'A2L_DUPLICATE: ' + path)
    names.add(path.toLowerCase())
    available.set(path, entry)
    total += 'file' in entry ? entry.file.size : encoder.encode(entry.text).length
    check(total <= maxBytes, 'A2L_LIMIT')
  }
  check(/\.a2l$/i.test(root) && available.has(root), 'A2L_MISSING: ' + root)
  const files: StoredFile[] = [],
    metadata: SourceTrace['files'] = [],
    uses: SourceTrace['uses'] = []
  const active = new Set<string>(),
    ids = new Map<string, number>(),
    pieces: string[] = []
  const spans: { start: number; end: number; site: ReturnType<typeof cursor> }[] = []
  let traversed = 0,
    length = 0
  function emit(text: string) {
    pieces.push(text)
    length += text.length
    check(length <= maxBytes, 'A2L_LIMIT')
  }
  async function visit(path: string, scope: string, module?: string) {
    check(!active.has(path), 'A2L_CYCLE: ' + path)
    check(active.size < maxDepth, 'A2L_LIMIT')
    active.add(path)
    let index = ids.get(path)
    if (index === undefined) {
      const entry = available.get(path)!
      const text = await original(entry)
      const bytes = encoder.encode(text)
      const sha256 = await sha(bytes)
      index = files.length
      if ('text' in entry) check(entry.sha256 === sha256 && entries[index]?.path === path, 'HASH')
      files.push({ path, text, sha256 })
      metadata.push({ path, sha256, bytes: bytes.length })
      ids.set(path, index)
    }
    // Preserve a BOM in the original bytes, never insert it into another file.
    const text = files[index]!.text.replace(/^\uFEFF/, '')
    traversed += metadata[index]!.bytes
    check(traversed <= maxBytes, 'A2L_LIMIT')
    const site = cursor(path, text)
    let start = 0
    function append(end: number) {
      if (end === start) return
      const { line, column } = site(start)
      const begin = length
      emit(text.slice(start, end))
      const position = cursor(path, text, start, line, column)
      const base = start
      spans.push({ start: begin, end: length, site: (offset) => position(base + offset - begin) })
    }
    const refs = scanA2LFile(text, scope)
    for (const ref of refs) {
      append(ref.start)
      const { line, column } = site(ref.start)
      const target = pathOf(ref.target, path)
      check(
        available.has(target),
        'A2L_MISSING: ' + path + ':' + line + ':' + column + ' → ' + target,
      )
      check(uses.length < maxUses, 'A2L_LIMIT')
      const owner = ref.module ?? module
      uses.push({
        from: index,
        to: ids.get(target) ?? files.length,
        line,
        column,
        ...(owner ? { module: owner } : {}),
      })
      // A final line comment in a fragment must never consume the caller.
      emit('\n')
      await visit(target, ref.scope, owner)
      emit('\n')
      start = ref.end
    }
    append(text.length)
    active.delete(path)
  }
  await visit(root, '')
  for (const path of available.keys()) check(ids.has(path), 'A2L_UNUSED: ' + path)
  const expanded = pieces.join('')
  const declarations = expandedModule(expanded, selected)
  if (declarations.kind === 'modules') return declarations
  const name = declarations.module
  let i = 0
  function locate(offset: number) {
    while (spans[i] && spans[i]!.end <= offset) i++
    const span = spans[i]
    check(span && span.start <= offset, 'A2L_SCOPE')
    return span.site(offset)
  }
  const trace: SourceTrace = {
    profile: 'A2L.01',
    module: name,
    declaration: locate(declarations.start),
    expandedSha256: await sha(declarations.source),
    files: metadata,
    uses,
  }
  const sites = declarations.parameters.map(({ name, kind, start, role }) => ({
    role,
    name,
    kind,
    site: locate(start),
  }))
  const source: SourceSet = { profile: 'A2L.01', module: name, files }
  return { kind: 'resolved' as const, source, trace, sites, expanded: declarations.source }
}
