import { ActionButton } from './ActionButton'
import { useI18n } from './i18n'
import { pageSize } from './protocol'

const labels = {
  objects: ['Vorherige Objekte', 'Nächste Objekte'],
  cells: ['Vorherige Zellen', 'Nächste Zellen'],
  ranges: ['Vorherige Bereiche', 'Nächste Bereiche'],
} as const

export function ReportPages({
  offset,
  n,
  move,
  kind,
}: {
  offset: number
  n: number
  move: (x: number) => void
  kind: keyof typeof labels
}) {
  const { tr } = useI18n()
  if (n <= pageSize) return null
  return (
    <div className="compat-pages">
      <ActionButton why="first" disabled={!offset} onClick={() => move(offset - pageSize)}>
        {tr(labels[kind][0])}
      </ActionButton>
      <span aria-live="polite">
        {offset + 1}–{Math.min(n, offset + pageSize)} / {n}
      </span>
      <ActionButton
        why="last"
        disabled={offset + pageSize >= n}
        onClick={() => move(offset + pageSize)}
      >
        {tr(labels[kind][1])}
      </ActionButton>
    </div>
  )
}
