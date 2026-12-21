import type { Command, User, Project, inspect, MergeResult, Event } from './core'
import type { Raw } from './formats'
export type Output = 'a2l' | 'hex' | 's19' | 'sqlite' | 'json' | 'audit' | 'csv' | 'md'
export type Request =
  | { op: 'open' }
  | { op: 'select'; v: string }
  | { op: 'apply'; cmd: Command; user: User; note: string; expected: string }
  | { op: 'import'; v: string; file: File; module?: string }
  | { op: 'merge'; v: string; other: string }
  | { op: 'export'; v: string; format: Output }
  | { op: 'restore'; file: File; expected: string }
  | {
      op: 'reset'
      name: string
      source: string
      v: string
      xcu: string
      expected: string
      user: User
      note: string
    }
export type View = { p: Project; v: string; storage: string; analysis: ReturnType<typeof inspect> }
export type Transfer = { name: string; bytes: Uint8Array; hash: string }
export type ImportResult = {
  modules?: string[]
  source?: string
  patch?: Raw
  snapshot?: string
  changes?: Event['changes']
  count: number
}
export type Result = View | Transfer | ImportResult | MergeResult
export type Response = { id: number; result?: Result; error?: string }
