import type { ImageInput, ImageReport } from './partial-image'
import type { compatibility } from './a2l-compatibility'
import type { layoutSummary } from './dynamic-layout'
import type { benchStatus, BenchReason } from './bench'
import type { SearchQuery, SearchGroup } from './workspace-search'
import type { SeriesPage } from './variantSeries'
import type { SeriesVersion } from './seriesPolicy'
import type { ProjectEntry } from './projects'
import type { Observations, Policy } from './integrationRules'
import type { vehicleEvidence } from './vehicleEvidence'
import type { vehicleIndex, vehiclePlan } from './vehicles'
import type { TaskQuery, TaskDetailQuery, taskList, taskDetail, taskOptions } from './tasks'
import type { UsageQuery, UsagePage } from './templateTrace'
import type { TemplateRef, TemplateQuery, TemplatePreview, templates } from './templates'
import type { PeerQuery, PeerPage, peerValues } from './peers'
import type { DiffQuery, DiffPage, revisions } from './differences'
import type { OverviewQuery, overview } from './overview'
import type { Command, User, MergeResult, Event } from './core'
import type { Param, coordinates, formulaPreview } from './formats'
import type { LocalSource, SourceSite, SourceTrace } from './a2l-includes'

export type Output = 'cdfx' | 'a2l' | 'hex' | 's19' | 'sqlite' | 'json' | 'audit' | 'csv' | 'md'
export type Transfer = { name: string; bytes: Uint8Array<ArrayBuffer>; hash: string }
export const pageSize = 8
export const address = (p: Pick<Param, 'addr'>) =>
  '0x' + p.addr.toString(16).padStart(8, '0').toUpperCase()
type Meta = Extract<Command, { kind: 'metadata' }>
type Change = Pick<Event, 'at' | 'hash' | 'note'> & { value: number; text?: string }
export type Row = Pick<Param, 'key' | 'title' | 'addr' | 'unit' | 'bitMask'> & {
  value?: number
  text?: string
  flags?: string[]
  regulated: boolean
  label?: Meta['label']
}
export type Detail = Row &
  Pick<Param, 'type' | 'min' | 'max' | 'factor' | 'offset'> & {
    origin?: SourceSite
    raw?: number
    tabular: boolean
    formula?: { forward: string; inverse: string }
    verbal?: boolean
    grid?: {
      layout: string
      dimensions: number[]
      capacity?: number[]
      axes: ReturnType<typeof coordinates>
      embedded?: { owner: string; axis: string }
    }
    meta?: Meta
    engineer: boolean
    history: number[]
    last?: Change
  }
export type CatalogueQuery = {
  search?: string
  filter?: string
  selected?: string
  offset?: number
  sorted?: boolean
}
export type CellPreview = {
  name: string
  unit: string
  axes: ReturnType<typeof coordinates>[]
  cells: { key: string; value?: number; position: number }[][]
}
export type Catalogue = {
  preview?: CellPreview
  rows: Row[]
  detail?: Detail
  offset: number
  total: number
}
export type View = {
  project?: ProjectEntry
  name: string
  v: string
  storage: string
  tip: string
  hash: string
  software: {
    name: string
    version: string
    example: boolean
    layout?: ReturnType<typeof layoutSummary>['layout']
    provenance?: SourceTrace
    emptyStdExample?: boolean
    emptyMaskExample?: boolean
    masked?: boolean
    missingBits?: boolean
  }
  variants: Record<
    string,
    {
      xcu: string
      head: string
      schema: string
      base: string | null
      baseVariant?: string
      released: boolean
    }
  >
  rejection?: Pick<Event, 'hash' | 'note' | 'at'>
  approved: boolean
  released: boolean
  benchBlocked?: Exclude<BenchReason, 'PASS'>
  pending: boolean
  total: number
  findingCount: number
  revisionCount: number
  groups: string[]
  first: Catalogue
}
export type PageData<T> = { items: T[]; total: number }
export type AuditRow = Omit<Event, 'cmd' | 'changes'> & { kind: Command['kind']; v?: string }
export type Comparison = PageData<[string, MergeResult['conflicts'][string]]> & {
  automatic: number
}
export type ImportResult =
  | { kind: 'modules'; ticket: number; modules: string[] }
  | {
      kind: 'schema' | 'values'
      ticket: number
      count: number
      metadata?: number
      reserved?: number
      formulas?: ReturnType<typeof formulaPreview>['formulas']
      layout?: ReturnType<typeof layoutSummary>['layout']
      provenance?: SourceTrace
    }
  | { kind: 'snapshot'; ticket: number; count: number; snapshot: string }
export type SchemaAction = 'add' | 'new' | 'migrate'
type Context = { v: string; expected: string }
type Actor = { user: User; note: string }
export type StateRequest =
  | { op: 'open'; example?: boolean; projectId?: string }
  | ({
      op: 'reviseTemplate'
      template: string
      scope: Extract<Command, { kind: 'template' }>['scope']
    } & TemplateRef &
      Context &
      Actor)
  | ({ op: 'attachBench'; file: File; digest: string } & Context & Actor)
  | ({ op: 'confirmSeries'; ticket: number } & Context & Actor)
  | ({ op: 'confirmTemplate'; ticket: number; template: string } & Context & Actor)
  | { op: 'select'; v: string }
  | ({ op: 'apply'; cmd: Command; expected: string } & Actor)
  | ({
      op: 'confirm'
      ticket: number
      action: SchemaAction | 'restore' | 'write'
      replace?: boolean
      id?: string
      xcu?: string
      name?: string
    } & Context &
      Actor)
export const diffSize = 20
export const peerSize = 12
export const templateSize = 12
export const taskSize = 12
export type Read =
  | ({ op: 'workspaceSearch' } & SearchQuery)
  | { op: 'seriesExample' }
  | { op: 'seriesField'; id: string; version: number; key: string }
  | { op: 'benchStatus' }
  | { op: 'seriesRules' }
  | { op: 'seriesPreview'; id: string; user: User; offset: number }
  | { op: 'projects' }
  | { op: 'exampleProject' }
  | { op: 'verifyVehicle'; example?: boolean; id: string; file: File }
  | { op: 'integrationPolicy' }
  | { op: 'vehicles'; example?: boolean }
  | { op: 'vehicleEvidence' | 'vehicleFile'; id: string; example?: boolean }
  | {
      op: 'vehiclePlan'
      variants: string[]
      baseline?: string
      example?: boolean
      observed?: Observations
    }
  | ({ op: 'tasks' } & TaskQuery)
  | ({ op: 'taskDetail' } & TaskDetailQuery)
  | { op: 'taskOptions'; group: string }
  | ({ op: 'templateUsage' } & UsageQuery)
  | ({ op: 'templateReport' } & TemplateRef)
  | { op: 'templates'; offset: number; search?: string }
  | ({ op: 'templatePreview' } & TemplateQuery)
  | ({ op: 'peers' } & PeerQuery)
  | { op: 'peerValues'; peers: string[]; key: string; offset: number }
  | ({ op: 'compare'; example?: boolean } & DiffQuery)
  | ({ op: 'compareExport' } & Omit<DiffQuery, 'offset'>)
  | { op: 'revisions'; variant: string; offset: number }
  | ({ op: 'overview' } & OverviewQuery)
  | ({ op: 'catalogue' } & CatalogueQuery)
  | { op: 'verbal'; key: string; input: number | string }
  | { op: 'convert'; key: string; raw: number }
  | { op: 'inverse'; key: string; value: number }
  | { op: 'history'; key: string; offset: number }
  | { op: 'audit'; search: string; offset: number; exact?: boolean }
  | { op: 'print'; search: string; exact?: boolean }
  | { op: 'evidence'; hash: string }
  | { op: 'review' | 'warnings'; offset: number }
  | { op: 'merge'; other: string; offset: number }
  | { op: 'keys'; source: 'assigned' | 'all'; search: string; offset: number }
  | { op: 'components' | 'permissions' }
  | { op: 'changes'; ticket: number; offset: number }
export type CreateProject = { op: 'createProject'; label: string } & Context &
  (
    | { source: 'copy' }
    | { source: 'sample' }
    | { source: 'snapshot'; ticket: number }
    | ({ source: 'schema'; ticket: number; xcu: string; id: string } & Actor)
  )
export type Request =
  | StateRequest
  | CreateProject
  | ({ op: 'preparePatch'; file: File; keys: string[]; unsigned: boolean; user: User } & Context)
  | ({ op: 'patchFile'; ticket: number; source: string; user: User } & Context)
  | ({ op: 'partialImage'; input: ImageInput } & Context)
  | ({ op: 'compatibility'; root: string; files: LocalSource[]; module?: string } & Context)
  | ({ op: 'importSet'; root: string; files: LocalSource[]; module?: string } & Context)
  | ({ op: 'original'; index: number } & Context)
  | ((Read | { op: 'import'; file: File; module?: string } | { op: 'export'; format: Output }) &
      Context)
  | { op: 'discard'; ticket: number }
export type WorkerRequest =
  | Request
  | { op: 'recoverProject'; label: string; file: File }
  | { op: 'recoverExample'; label: string }
export type Replies = Record<StateRequest['op'], View> & {
  seriesExample: Transfer
  seriesField: Pick<Param, 'unit' | 'min' | 'max'> | null
  benchStatus: ReturnType<typeof benchStatus> | null
  seriesRules: SeriesVersion[]
  seriesPreview: SeriesPage
  workspaceSearch: SearchGroup[]
  projects: ProjectEntry[]
  createProject: ProjectEntry
  recoverProject: ProjectEntry
  recoverExample: ProjectEntry
  partialImage: ImageReport
  compatibility: Awaited<ReturnType<typeof compatibility>>
  importSet: ImportResult
  original: Transfer
  import: ImportResult
  discard: boolean
  export: Transfer
  preparePatch: { ticket: number; source: string; hash: string; changed: number; records: number }
  patchFile: Transfer
  tasks: ReturnType<typeof taskList>
  taskDetail: ReturnType<typeof taskDetail>
  taskOptions: ReturnType<typeof taskOptions>
  templateUsage: UsagePage
  templateReport: Transfer
  templates: ReturnType<typeof templates>
  templatePreview: TemplatePreview
  peers: PeerPage
  peerValues: ReturnType<typeof peerValues>
  compare: DiffPage
  compareExport: Transfer
  revisions: ReturnType<typeof revisions>
  overview: ReturnType<typeof overview>
  catalogue: Catalogue
  convert: number | null
  inverse: number | null
  verbal: { raw: number; text: string } | null
  history: PageData<Change>
  audit: PageData<AuditRow>
  print: (AuditRow & { evidence: string })[]
  evidence: string
  review: PageData<[string, string[]]>
  warnings: PageData<Pick<Event, 'at' | 'hash' | 'note'> & { key?: string }>
  merge: Comparison
  keys: PageData<string>
  components: { id: string; version: number; rev: string; v: string; keys: string[] }[]
  vehicleEvidence: Awaited<ReturnType<typeof vehicleEvidence>>
  vehicleFile: Transfer
  exampleProject: Transfer
  verifyVehicle: { matches: boolean; hash: string }
  integrationPolicy: Policy | null
  vehicles: ReturnType<typeof vehicleIndex>
  vehiclePlan: ReturnType<typeof vehiclePlan>
  permissions: { keys: string[]; groups: string[] }
  changes: PageData<[keyof NonNullable<Event['changes']>, string]>
}
export type Result = Replies[WorkerRequest['op']]
export type Response =
  { id: number; result: Result } | { id: number; error: string; alternatives?: ProjectEntry[] }
