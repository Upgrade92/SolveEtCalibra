import { head, roles, taskGroup, type Project, type User } from './core'
import { translatedTask } from './i18n/samples'
import { safe } from './formats'
import { check } from './image'
import { page } from './projection'
import { taskSize } from './protocol'
import {
  manager,
  taskActions,
  taskStates,
  type Action,
  type Task,
  type TaskStatus,
  type Owner,
} from './taskPolicy'

export type TaskQuery = {
  offset: number
  user: User
  project?: boolean
  focus?: string
  mine?: boolean
  search?: string
  status?: TaskStatus | 'all' | 'active'
}
export type TaskDetailQuery = { offset: number; user: User; id: string }
const rank: Record<TaskStatus, number> = {
  escalated: 0,
  review: 1,
  doing: 2,
  open: 3,
  done: 4,
  cancelled: 5,
}
function responsibility(t: Task, user: User) {
  switch (t.status) {
    case 'review':
      return user === 'authority'
    case 'escalated':
      return manager(user)
    case 'done':
    case 'cancelled':
      return false
    default:
      return t.owner === user
  }
}
function changed(t: Task, current: string) {
  return t.status === 'review' && t.submitted !== current
}
export function taskList(p: Project, v: string, q: TaskQuery) {
  const { status = 'all', offset, user, project, mine, search = '' } = q
  check(
    Object.hasOwn(roles, user) &&
      (status === 'all' || status === 'active' || Object.hasOwn(taskStates, status)),
    'VALIDATION',
  )
  const query = search.trim().toLowerCase()
  const counts = { all: 0, open: 0, doing: 0, review: 0, escalated: 0, done: 0, cancelled: 0 }
  const filtered = Object.values(p.tasks)
    .reverse()
    .filter((t) => {
      if ((!project && t.v !== v) || (mine && !responsibility(t, user))) return false
      if (
        query &&
        ![t.id, t.v, t.group, t.title, translatedTask(t), roles[t.owner]]
          .join(' ')
          .toLowerCase()
          .includes(query)
      )
        return false
      counts.all++
      counts[t.status]++
      return status === 'active'
        ? t.status !== 'done' && t.status !== 'cancelled'
        : status === 'all' || status === t.status
    })
  filtered.sort((a, b) => rank[a.status] - rank[b.status])
  check(Number.isSafeInteger(offset) && offset >= 0, 'VALIDATION')
  const index = q.focus ? filtered.findIndex((t) => t.id === q.focus) : -1
  const start = index < 0 ? offset : Math.floor(index / taskSize) * taskSize
  const batch = page(filtered, start, taskSize)
  return {
    offset: start,
    counts,
    total: batch.total,
    items: batch.items.map((t) => ({
      id: t.id,
      title: t.title,
      created: t.created,
      owner: t.owner,
      v: t.v,
      status: t.status,
      group: t.group,
      stale: changed(t, head(p, t.v).hash),
    })),
  }
}
export function taskOptions(p: Project, v: string, group: string) {
  let n = Object.keys(p.tasks).length + 1
  const next = () => 'A-' + String(n).padStart(3, '0')
  while (p.tasks[next()]) n++
  return { ...taskGroup(p, v, group), nextId: next() }
}
type Entry = {
  hash: string
  rev: string
  user: User
  at: string
  action: Action | 'create'
  note: string
  owner?: Owner
}
export function taskDetail(p: Project, v: string, { id, user, offset }: TaskDetailQuery) {
  check(Object.hasOwn(roles, user) && Number.isSafeInteger(offset) && offset >= 0, 'VALIDATION')
  const t = safe(id) && p.tasks[id]
  check(t, 'UNKNOWN')
  const current = head(p, t.v).hash,
    group = taskGroup(p, t.v, t.group)
  const items: Entry[] = []
  let total = 0,
    description = ''
  for (let i = p.log.length - 1; i >= 0; i--) {
    const { hash, parent, at, user: actor, note, cmd } = p.log[i]!
    if (
      (cmd.kind !== 'createTask' && cmd.kind !== 'assignTask' && cmd.kind !== 'taskAction') ||
      cmd.id !== id
    )
      continue
    if (cmd.kind === 'createTask') description = note
    if (total++ < offset || items.length >= taskSize) continue
    items.push({
      hash,
      rev: parent!,
      user: actor,
      at,
      note,
      action:
        cmd.kind === 'taskAction' ? cmd.action : cmd.kind === 'assignTask' ? 'assign' : 'create',
      owner: 'owner' in cmd ? cmd.owner : undefined,
    })
  }
  return {
    task: t,
    description,
    group,
    current,
    stale: changed(t, current),
    actions: v === t.v ? taskActions(t, user, current, group) : [],
    history: { items, total, offset },
  }
}
