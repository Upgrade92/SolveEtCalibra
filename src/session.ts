import { partialImage } from './partial-image'
import { compatibility } from './a2l-compatibility'
import { benchStatus, benchAllows } from './bench'
import { seriesExample } from './seriesExample'
import { prepareSeries } from './variantSeries'
import { patchImage } from './patch'
import { cdfDocument, readCDF } from './cdf'
import { equalBytes, vehicleFile, vehicleEvidence } from './vehicleEvidence'
import { vehicleIndex, vehiclePlan } from './vehicles'
import { taskList, taskDetail, taskOptions } from './tasks'
import { templateUsage, templateReport } from './templateTrace'
import { templates, prepareTemplate } from './templates'
import { buildPeerCheck, peerValues } from './peers'
import { buildComparison, revisions } from './differences'
import { overview, summarize } from './overview'
import {
  head,
  apply,
  getTemplate,
  prepareSchema,
  prepareIncludes,
  empty,
  inputs,
  merge,
  sha,
  tip,
  type SchemaDelta,
  type Project,
  type User,
  type Command,
  type MergeResult,
} from './core'
import { MAX_BYTES, toJSON } from './database'
import {
  packValue,
  verbalRaw,
  formulaRaw,
  verbalText,
  decode,
  encode,
  moduleNames,
  selectModule,
  readParameterImage,
  serializeA2L,
  type Raw,
} from './formats'
import type { ProjectEntry } from './projects'
import { check } from './image'
import { audit, demo, winterExample } from './reports'
import { page, projectView } from './projection'
import type {
  Request,
  Replies,
  Result,
  Output,
  Transfer,
  ImportResult,
  Comparison,
} from './protocol'

interface Services {
  storage: string
  exampleOnly?: boolean
  projects?: {
    entry: ProjectEntry
    list: () => Promise<ProjectEntry[]>
    create: (label: string, project: Project) => Promise<ProjectEntry>
  }
  save: (p: Project) => Promise<void>
  encode: (p: Project) => Uint8Array
  load: (file: File) => Promise<Project>
}
type Staged =
  | { kind: 'snapshot'; project: Project; ticket: number }
  | { kind: 'patch'; source: string; file: Transfer; ticket: number }
  | { kind: 'cdf'; data: Awaited<ReturnType<typeof readCDF>>; ticket: number }
  | ({ kind: 'values'; ticket: number } & ReturnType<typeof readParameterImage>)
  | { kind: 'schema'; prepared: ReturnType<typeof prepareSchema>; ticket: number }
type Compare = (parts: [Raw, Raw, Raw]) => Promise<MergeResult>

// Page the three ordered categories without allocating tuples for every key.
function changePage(delta: SchemaDelta, offset: number): Replies['changes'] {
  check(Number.isSafeInteger(offset) && offset >= 0, 'VALIDATION')
  let total = 0
  const items: Replies['changes']['items'] = []
  for (const kind of ['ADDED', 'REMOVED', 'TYPE_CHANGED'] as const) {
    const keys = delta[kind],
      start = Math.max(0, offset - total)
    for (const key of keys.slice(start, start + 50 - items.length)) items.push([kind, key])
    total += keys.length
  }
  return { items, total }
}

// The worker serializes all requests. Only a successful save may replace the active projection.
export function createSession(
  p: Project,
  services: Services,
  compare: Compare = async (parts) => merge(...parts),
) {
  let trace: { id: string; version: number; read: ReturnType<typeof templateUsage> } | undefined
  let preparedTemplate: ReturnType<typeof prepareTemplate> | undefined
  let group: { key: string; data: ReturnType<typeof buildPeerCheck> } | undefined
  let diff: { key: string; data: ReturnType<typeof buildComparison> } | undefined
  let summaries: ReturnType<typeof summarize> | undefined
  let example: Promise<Project> | undefined = services.exampleOnly ? Promise.resolve(p) : undefined
  const source = (simulation = false) => (simulation ? (example ??= winterExample()) : p)
  const projects = services.exampleOnly ? undefined : services.projects
  const viewOf = (projection: ReturnType<typeof projectView>) => ({
    ...projection.view(),
    project: projects?.entry,
  })
  let series: ReturnType<typeof prepareSeries> | undefined
  let current = Object.keys(p.variants)[0]!
  let active = projectView(p, current, services.storage)
  let serial = 0,
    staged: Staged | undefined
  let comparison: (Comparison & { other: string }) | undefined
  // Only keep the last pair of views. Grants and review decisions can change
  // without a new revision, so any persisted project invalidates both.
  let previous: { v: string; projection: typeof active } | undefined
  function select(v: string) {
    const projection =
      v === current
        ? active
        : previous?.v === v
          ? previous.projection
          : projectView(p, v, services.storage)
    const view = viewOf(projection)
    if (v !== current) previous = { v: current, projection: active }
    current = v
    active = projection
    staged = undefined
    preparedTemplate = undefined
    series = undefined
    comparison = undefined
    return view
  }
  async function save(next: Project, v: string) {
    const projection = projectView(next, v, services.storage)
    const view = viewOf(projection)
    await services.save(next)
    trace = undefined
    summaries = undefined
    diff = undefined
    group = undefined
    previous = undefined
    p = next
    current = v
    active = projection
    staged = undefined
    preparedTemplate = undefined
    series = undefined
    comparison = undefined
    return view
  }
  async function commit(cmd: Command, user: User, note: string) {
    const next = await apply(p, cmd, user, note, new Date().toISOString())
    return save(next, cmd.kind === 'branch' ? cmd.id : 'v' in cmd ? cmd.v : current)
  }
  async function previewSet(r: Extract<Request, { op: 'importSet' }>): Promise<ImportResult> {
    staged = undefined
    const ticket = ++serial
    const result = await prepareIncludes(r.root, r.files, r.module)
    if (result.kind === 'modules') return { ...result, ticket }
    const { prepared } = result
    if (!prepared.formulas?.blocked) staged = { kind: 'schema', ticket, prepared }
    return {
      kind: 'schema',
      ticket,
      count: prepared.count,
      provenance: prepared.provenance,
      ...(prepared.formulas ? { formulas: prepared.formulas } : {}),
      ...(prepared.layout ? { layout: prepared.layout } : {}),
    }
  }
  async function original(index: number): Promise<Transfer> {
    const schemaId = head(p, current).schema
    const cmd = p.log.find((e) => e.hash === schemaId)?.cmd
    check(
      cmd &&
        (cmd.kind === 'create' || cmd.kind === 'migrate') &&
        typeof cmd.source !== 'string' &&
        Number.isInteger(index),
      'UNKNOWN',
    )
    const entry = cmd.source.files[index]
    check(entry, 'UNKNOWN')
    const bytes = new TextEncoder().encode(entry.text)
    check((await sha(bytes)) === entry.sha256, 'HASH')
    return { name: entry.path.split('/').at(-1)!, bytes, hash: entry.sha256 }
  }
  async function preview(f: File, module?: string): Promise<ImportResult> {
    staged = undefined
    const ticket = ++serial,
      ext = f.name.split('.').at(-1)?.toLowerCase()
    check(f.size <= MAX_BYTES, 'SIZE')
    if (ext === 'json' || ext === 'sqlite') {
      const project = await services.load(f)
      check(Object.keys(project.variants).length, 'SCHEMA')
      staged = { kind: 'snapshot', project, ticket }
      return { kind: 'snapshot', ticket, snapshot: project.name, count: project.log.length }
    }
    check(f.size <= 16000000, 'SIZE')
    const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: ext === 'cdfx' }).decode(
      await f.arrayBuffer(),
    )
    if (ext === 'cdfx') {
      const data = await readCDF(text, active.s, p.variants[current]!.xcu, head(p, current).meta)
      staged = { kind: 'cdf', data, ticket }
      return {
        kind: 'values',
        ticket,
        count: Object.keys(data.patch).length,
        metadata: Object.keys(data.annotations).length,
      }
    }
    if (ext === 'a2l') {
      const names = moduleNames(text)
      if (names.length > 1 && !module) return { kind: 'modules', ticket, modules: names }
      const source = module ? selectModule(text, module) : text
      const prepared = prepareSchema(source)
      if (!prepared.formulas?.blocked) staged = { kind: 'schema', ticket, prepared }
      return {
        kind: 'schema',
        ticket,
        count: prepared.count,
        ...(prepared.formulas ? { formulas: prepared.formulas } : {}),
      }
    }
    const fields = readParameterImage(active.s, decode(text, imageFormat(ext)))
    staged = { kind: 'values', ticket, ...fields }
    return {
      kind: 'values',
      ticket,
      count: Object.keys(fields.patch).length,
      ...(fields.reserved ? { reserved: Object.keys(fields.reserved).length } : {}),
    }
  }
  function imageFormat(ext: string | undefined) {
    check(ext && ['hex', 's19', 'mot', 's28', 's37', 'srec'].includes(ext), 'FORMAT')
    return ext === 'hex' ? 'hex' : 's19'
  }
  async function preparePatch(r: Extract<Request, { op: 'preparePatch' }>) {
    staged = undefined
    const ticket = ++serial
    check(r.user === 'pilot', 'FORBIDDEN')
    const rev = head(p, current)
    check(p.released.includes(rev.hash), 'PATCH_RELEASE')
    check(benchAllows(p, current, new Date().toISOString().slice(0, 10)), 'BENCH_REQUIRED')
    check(r.unsigned === true, 'PATCH_SCOPE')
    check(r.file.size <= 16000000, 'SIZE')
    const ext = r.file.name.split('.').at(-1)?.toLowerCase()
    const fmt = imageFormat(ext)
    const input = new Uint8Array(await r.file.arrayBuffer())
    const original = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(input)
    const { text, changed, records } = patchImage(
      original,
      fmt,
      active.s,
      active.analysis.raw,
      r.keys,
      r.unsigned,
    )
    const bytes = new TextEncoder().encode(text),
      source = await sha(input),
      hash = await sha(bytes)
    const name = 'SolveEtCalibra-' + current + '-' + rev.hash.slice(0, 8) + '-patch.' + ext
    staged = { kind: 'patch', ticket, source, file: { bytes, hash, name } }
    return { ticket, source, hash, changed, records }
  }
  async function createProject(r: Extract<Request, { op: 'createProject' }>) {
    check(projects, 'FORBIDDEN')
    if (r.source === 'copy') return projects.create(r.label, p)
    if (r.source === 'sample') return projects.create(r.label, await demo())
    check(staged && staged.ticket === r.ticket, 'STALE')
    let next: Project
    if (r.source === 'snapshot') {
      check(staged.kind === 'snapshot', 'VALIDATION')
      next = staged.project
    } else {
      check(r.source === 'schema' && staged.kind === 'schema', 'VALIDATION')
      check(r.user === 'admin', 'FORBIDDEN')
      const at = new Date().toISOString()
      const target = await apply(empty(), { kind: 'rename', name: r.label }, r.user, r.note, at)
      next = await staged.prepared.commit(
        target,
        { kind: 'create', v: r.id, xcu: r.xcu },
        r.user,
        r.note,
        at,
      )
    }
    const result = await projects.create(r.label, next)
    staged = undefined
    return result
  }
  async function confirm(r: Extract<Request, { op: 'confirm' }>) {
    check(staged && staged.ticket === r.ticket, 'STALE')
    const { user, note, action, v, id = '', xcu = '', name = '' } = r
    check(staged.kind !== 'patch', 'VALIDATION')
    if (staged.kind === 'snapshot') {
      check(action === 'restore', 'VALIDATION')
      check(r.replace === true, 'CONFIRM')
      return save(staged.project, Object.keys(staged.project.variants)[0]!)
    }
    if (staged.kind === 'cdf') {
      check(action === 'write', 'VALIDATION')
      return commit({ kind: 'cdf', v, ...staged.data }, user, note)
    }
    if (staged.kind === 'values') {
      check(action === 'write', 'VALIDATION')
      return commit(
        {
          kind: 'write',
          v,
          patch: staged.patch,
          ...(staged.reserved ? { reserved: staged.reserved } : {}),
        },
        user,
        note,
      )
    }
    const { prepared } = staged,
      at = new Date().toISOString()
    if (action === 'migrate')
      return save(await prepared.commit(p, { kind: 'migrate', v }, user, note, at), v)
    check(action === 'new' || action === 'add', 'VALIDATION')
    let target = p
    if (action === 'new') {
      check(user === 'admin', 'FORBIDDEN')
      check(r.replace === true, 'CONFIRM')
      target = await apply(empty(), { kind: 'rename', name }, user, note, at)
    }
    return save(await prepared.commit(target, { kind: 'create', v: id, xcu }, user, note, at), id)
  }
  async function download(f: Output): Promise<Transfer> {
    const { s, analysis } = active
    let data: string | Uint8Array
    if (f === 'hex' || f === 's19' || f === 'cdfx') {
      const { raw, findings } = analysis
      check(Object.keys(raw).length === Object.keys(s.params).length, 'INCOMPLETE')
      check(!Object.keys(findings).length, 'OUTLIER')
      data =
        f === 'cdfx'
          ? await cdfDocument(s, p.variants[current]!.xcu, raw, head(p, current).meta)
          : encode(s, raw, f, head(p, current).reserved)
    } else if (f === 'a2l') data = serializeA2L(s)
    else if (f === 'sqlite') data = services.encode(p)
    else if (f === 'json') data = toJSON(p)
    else data = audit(p, f)
    const bytes =
      typeof data === 'string'
        ? new TextEncoder().encode(data)
        : data.buffer instanceof ArrayBuffer && data.byteLength === data.buffer.byteLength
          ? new Uint8Array(data.buffer)
          : Uint8Array.from(data)
    return {
      name:
        'SolveEtCalibra-' +
        current +
        '-' +
        tip(p).slice(0, 8) +
        '.' +
        (f === 'audit' ? 'audit.json' : f),
      bytes,
      hash: await sha(bytes),
    }
  }
  return async (r: Request): Promise<Result> => {
    if ('expected' in r) check(r.expected === tip(p) && (!('v' in r) || r.v === current), 'STALE')
    switch (r.op) {
      case 'open':
        check(r.projectId === undefined || r.projectId === projects?.entry.id, 'STALE')
        return viewOf(active)
      case 'workspaceSearch':
        check(projects, 'FORBIDDEN')
        return active.workspaceSearch(r, projects)
      case 'projects':
        check(projects, 'FORBIDDEN')
        return projects.list()
      case 'createProject':
        return createProject(r)
      case 'select':
        return select(r.v)
      case 'tasks':
        return taskList(p, current, r)
      case 'taskDetail':
        return taskDetail(p, current, r)
      case 'taskOptions':
        return taskOptions(p, current, r.group)
      case 'templateReport':
        return templateReport(p, r)
      case 'templateUsage':
        if (!trace || trace.id !== r.id || trace.version !== r.version)
          trace = { id: r.id, version: r.version, read: templateUsage(p, r) }
        return trace.read(r)
      case 'seriesExample': {
        const bytes = new TextEncoder().encode(toJSON(await seriesExample()))
        return { name: 'GT-200.json', bytes, hash: await sha(bytes) }
      }
      case 'seriesField': {
        const component = p.components[r.id]?.[r.version - 1]
        check(component && component.keys.includes(r.key), 'SERIES_RULE')
        const d = p.schemas[p.revs[component.rev]!.schema]!.params[r.key]!
        return d.table?.mode === 'TAB_VERB' ? null : { unit: d.unit, min: d.min, max: d.max }
      }
      case 'benchStatus':
        return benchStatus(p, current, new Date().toISOString().slice(0, 10)) ?? null
      case 'attachBench': {
        check(r.user === 'authority', 'FORBIDDEN')
        check(r.file.size > 0 && r.file.size <= 65536, 'SIZE')
        const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(
          await r.file.arrayBuffer(),
        )
        return commit({ kind: 'benchReport', v: current, text, digest: r.digest }, r.user, r.note)
      }
      case 'seriesRules':
        return Object.values(p.series ?? {})
      case 'seriesPreview': {
        const day = new Date().toISOString().slice(0, 10)
        if (!series || series.id !== r.id || series.user !== r.user || series.day !== day) {
          series = undefined
          series = prepareSeries(p, r.id, r.user, day, ++serial)
        }
        return series.read(r.offset)
      }
      case 'confirmSeries':
        check(
          series &&
            series.ticket === r.ticket &&
            series.user === r.user &&
            series.day === new Date().toISOString().slice(0, 10),
          'STALE',
        )
        return commit(series.confirm(), r.user, r.note)
      case 'templates':
        return templates(p, r.offset, r.search)
      case 'templatePreview': {
        const t = preparedTemplate
        if (!t || t.source.id !== r.id || t.source.version !== r.version || t.user !== r.user) {
          preparedTemplate = undefined
          preparedTemplate = prepareTemplate(p, current, active.analysis.raw, r, ++serial)
        }
        return preparedTemplate!.read(r)
      }
      case 'reviseTemplate': {
        const t = getTemplate(p, r.id, r.version)
        check(t.hash === r.template, 'STALE')
        check(p.variants[t.v]!.xcu === p.variants[current]!.xcu, 'XCU')
        check(
          t.keys.every((k) => active.analysis.raw[k] !== undefined),
          'INCOMPLETE',
        )
        return commit(
          { kind: 'template', v: current, id: t.id, keys: t.keys, scope: r.scope },
          r.user,
          r.note,
        )
      }
      case 'confirmTemplate': {
        const t = preparedTemplate
        check(
          t && t.ticket === r.ticket && t.source.hash === r.template && t.user === r.user,
          'STALE',
        )
        const { id, version, hash } = t.source
        return commit(
          { kind: 'applyTemplate', id, version, v: current, template: hash },
          r.user,
          r.note,
        )
      }
      case 'apply':
        check(
          !(r.cmd.kind === 'write' && r.cmd.reserved) &&
            !('layoutImage' in r.cmd) &&
            r.cmd.kind !== 'applyTemplate' &&
            r.cmd.kind !== 'cdf' &&
            r.cmd.kind !== 'series' &&
            r.cmd.kind !== 'benchReport',
          'CONFIRM',
        )
        if ('v' in r.cmd && r.cmd.kind !== 'create') check(r.cmd.v === current, 'STALE')
        return commit(r.cmd, r.user, r.note)
      case 'preparePatch':
        return preparePatch(r)
      case 'patchFile': {
        check(r.user === 'pilot', 'FORBIDDEN')
        check(benchAllows(p, current, new Date().toISOString().slice(0, 10)), 'BENCH_REQUIRED')
        check(
          staged?.kind === 'patch' && staged.ticket === r.ticket && staged.source === r.source,
          'STALE',
        )
        const result = staged.file
        staged = undefined
        return result
      }
      case 'partialImage':
        staged = undefined
        return partialImage(r.input)
      case 'compatibility':
        // Diagnostics never prepare a write. Invalidate any previous import.
        staged = undefined
        return compatibility(r.root, r.files, r.module)
      case 'importSet':
        return previewSet(r)
      case 'original':
        return original(r.index)
      case 'import':
        return preview(r.file, r.module)
      case 'confirm':
        return confirm(r)
      case 'discard':
        if (staged?.ticket !== r.ticket) return false
        staged = undefined
        return true
      case 'changes':
        check(staged?.kind === 'schema' && staged.ticket === r.ticket, 'STALE')
        return changePage(staged.prepared.changes(active.s), r.offset)
      case 'export':
        return download(r.format)
      case 'peerValues':
        return peerValues(p, r.v, r.peers, r.key, r.offset)
      case 'peers': {
        const key = JSON.stringify([r.v, r.peers])
        if (group?.key !== key)
          group = { key, data: buildPeerCheck(p, r.v, r.peers, active.analysis.raw) }
        return group.data(r)
      }
      case 'revisions':
        return revisions(p, r.variant, r.offset)
      case 'compare':
      case 'compareExport': {
        const simulation = r.op === 'compare' && r.example === true
        const key = JSON.stringify([simulation, r.a, r.b])
        if (diff?.key !== key)
          diff = { key, data: buildComparison(await source(simulation), r.a, r.b) }
        return r.op === 'compare' ? diff.data.page(r) : diff.data.download(r)
      }
      case 'overview':
        return overview(p.bench ? summarize(p) : (summaries ??= summarize(p)), r)
      case 'catalogue':
        return active.catalogue(r)
      case 'verbal': {
        const d = active.s.params[r.key]
        check(d?.table?.mode === 'TAB_VERB', 'UNKNOWN')
        try {
          const raw = typeof r.input === 'string' ? verbalRaw(d, r.input) : r.input
          packValue(d, raw)
          return { raw, text: verbalText(d, raw) }
        } catch {
          return null
        }
      }
      case 'inverse': {
        const d = active.s.params[r.key]
        check(d?.formula, 'UNKNOWN')
        try {
          return formulaRaw(d, r.value)
        } catch {
          return null
        }
      }
      case 'convert':
        return active.convert(r.key, r.raw)
      case 'history':
        return active.history(r.key, r.offset)
      case 'review':
        return active.review(r.offset)
      case 'warnings':
        return active.warnings(r.offset)
      case 'audit':
        return active.audit(r.search, r.offset, r.exact)
      case 'print':
        return active.print(r.search, r.exact)
      case 'evidence':
        return active.evidence(r.hash)
      case 'permissions':
        return p.grants
      case 'keys':
        return active.keys(r.source, r.search, r.offset)
      case 'components':
        return active.components()
      case 'exampleProject': {
        const bytes = new TextEncoder().encode(toJSON(await source(true)))
        return { name: 'Winterversuch.json', hash: await sha(bytes), bytes }
      }
      case 'verifyVehicle': {
        check(r.file.size <= MAX_BYTES, 'SIZE')
        const expected = await vehicleFile(await source(r.example), r.id)
        const actual = new Uint8Array(await r.file.arrayBuffer())
        return { matches: equalBytes(expected.bytes, actual), hash: await sha(actual) }
      }
      case 'vehicleEvidence':
        return vehicleEvidence(await source(r.example), r.id)
      case 'vehicleFile':
        return vehicleFile(await source(r.example), r.id)
      case 'integrationPolicy':
        return p.integration ?? null
      case 'vehicles':
        return vehicleIndex(await source(r.example))
      case 'vehiclePlan': {
        const project = await source(r.example)
        return vehiclePlan(
          project,
          r.example || p.bench ? summarize(project) : (summaries ??= summarize(p)),
          r.variants,
          r.baseline,
          r.observed,
        )
      }
      case 'merge': {
        if (comparison?.other !== r.other) {
          const { patch, conflicts } = await compare(inputs(p, current, r.other))
          const items = Object.entries(conflicts)
          comparison = {
            other: r.other,
            items,
            automatic: Object.keys(patch).length,
            total: items.length,
          }
        }
        return { ...page(comparison.items, r.offset), automatic: comparison.automatic }
      }
    }
  }
}
