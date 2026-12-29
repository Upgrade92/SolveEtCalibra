import { z } from 'zod'
import type { User } from './core'
import { safe } from './formats'
import { check } from './image'

const id = z.string().refine(safe)
const owner = z.enum(['pilot', 'engineer'])
const reference = { v: id, id, task: z.string().regex(/^[0-9a-f]{64}$/) }
export const createTask = z.strictObject({
  kind: z.literal('createTask'),
  v: id,
  id,
  title: z.string().trim().min(1).max(140),
  group: id,
  owner,
})
export const assignTask = z.strictObject({ kind: z.literal('assignTask'), ...reference, owner })
export const taskAction = z.strictObject({
  kind: z.literal('taskAction'),
  ...reference,
  action: z.enum(['start', 'submit', 'return', 'accept', 'escalate', 'cancel']),
})

export const taskStates = {
  open: 'Offen',
  doing: 'In Arbeit',
  review: 'Zur Prüfung',
  escalated: 'Eskaliert',
  done: 'Erledigt',
  cancelled: 'Abgebrochen',
} as const
export type TaskStatus = keyof typeof taskStates
export type Owner = z.infer<typeof owner>
export type TaskCommand = z.infer<typeof createTask | typeof assignTask | typeof taskAction>
export type Action = z.infer<typeof taskAction>['action'] | 'assign'
export type Task = Omit<z.infer<typeof createTask>, 'kind'> & {
  created: string
  origin: string
  submitted?: string
  status: TaskStatus
  hash: string
  at: string
  user: User
  note: string
}
export type GroupRights = { count: number; engineer: boolean }
export function manager(user: User) {
  return user === 'pilot' || user === 'admin'
}
function eligible(group: GroupRights, user: Owner) {
  return group.count > 0 && (user === 'pilot' || group.engineer)
}
// Used by both the worker's action menu and the authoritative transition.
export function taskActions(t: Task, user: User, current: string, group: GroupRights) {
  const actions: Action[] = []
  const owner = user === t.owner,
    manage = manager(user)
  if (t.status === 'done' || t.status === 'cancelled') return actions
  if (owner && eligible(group, t.owner)) {
    if (t.status === 'open') actions.push('start')
    if (t.status === 'doing') actions.push('submit')
  }
  if (t.status === 'review' && user === 'authority') {
    if (t.submitted === current && eligible(group, t.owner)) actions.push('accept')
    actions.push('return')
  }
  if (
    manage &&
    group.count &&
    t.status !== 'review' &&
    (t.status === 'escalated' || t.owner === 'engineer' || group.engineer)
  )
    actions.push('assign')
  if (
    t.status !== 'escalated' &&
    (manage || owner || (user === 'authority' && t.status === 'review'))
  )
    actions.push('escalate')
  if (manage) actions.push('cancel')
  return actions
}
const destinations = {
  start: 'doing',
  submit: 'review',
  return: 'doing',
  accept: 'done',
  escalate: 'escalated',
  cancel: 'cancelled',
} as const
export function transition(
  previous: Task | undefined,
  cmd: TaskCommand,
  user: User,
  rev: string,
  group: GroupRights,
): Omit<Task, 'created' | 'hash' | 'at' | 'user' | 'note'> {
  if (cmd.kind === 'createTask') {
    check(manager(user), 'FORBIDDEN')
    check(!previous, 'DUPLICATE')
    check(group.count, 'TASK_GROUP')
    check(eligible(group, cmd.owner), 'TASK_OWNER')
    const { id, v, owner, title, group: name } = cmd
    return { id, v, owner, title, group: name, status: 'open', origin: rev }
  }
  check(previous && previous.v === cmd.v, 'UNKNOWN')
  check(previous.hash === cmd.task, 'STALE')
  const actions = taskActions(previous, user, rev, group)
  if (cmd.kind === 'assignTask') {
    check(manager(user), 'FORBIDDEN')
    check(group.count, 'TASK_GROUP')
    check(eligible(group, cmd.owner), 'TASK_OWNER')
    check(actions.includes('assign'), 'FORBIDDEN')
    check(cmd.owner !== previous.owner || previous.status === 'escalated', 'NO_CHANGE')
    return { ...previous, owner: cmd.owner, status: 'open', submitted: undefined }
  }
  if (cmd.action === 'accept' && previous.status === 'review' && user === 'authority')
    check(rev === previous.submitted, 'TASK_STALE')
  check(actions.includes(cmd.action), 'FORBIDDEN')
  return {
    ...previous,
    status: destinations[cmd.action],
    submitted:
      cmd.action === 'submit' ? rev : cmd.action === 'accept' ? previous.submitted : undefined,
  }
}
