import { useI18n } from './i18n'
import { address, type View } from './protocol'
import type { Selection } from './A2LFiles'
import direct from '../examples/a2l-dynamic/curve.a2l?raw'
import indirect from '../examples/a2l-dynamic/indirect.a2l?raw'
import short from '../examples/a2l-dynamic/short.hex?raw'
import long from '../examples/a2l-dynamic/long.hex?raw'
import pointers from '../examples/a2l-dynamic/indirect.s19?raw'

const samples = [
  ['CurveShort', '2 Punkte', 'DIRECT', 'curve.a2l', direct, 'short.hex', short],
  ['CurveLong', '3 Punkte', 'DIRECT', 'curve.a2l', direct, 'long.hex', long],
  [
    'CurveIndirect',
    '3 Punkte',
    'PWORD / PLONG',
    'indirect.a2l',
    indirect,
    'indirect.s19',
    pointers,
  ],
] as const
const entry = (path: string, text: string) => ({ path, file: new File([text], path) })
export function CurveExamples({ pick }: { pick: (id: string, f: Selection) => void }) {
  const { tr } = useI18n()
  return (
    <details className="patch-open a2l-options">
      <summary>{tr('Dynamische Kennlinie')} · NO_AXIS_PTS_X</summary>
      <p>
        {tr(
          'A2L und ein HEX- oder S19-Parameterabbild zusammen auswählen. Die Beispiele zeigen, wie sich die Adressen mit der Länge und mit Zeigern ändern.',
        )}
      </p>
      <div className="a2l-actions">
        {samples.map(([id, n, mode, root, a2l, name, data]) => (
          <button
            key={id}
            type="button"
            onClick={() => pick(id, { root, files: [entry(root, a2l), entry(name, data)] })}
          >
            {tr(n)} · {mode}
          </button>
        ))}
      </div>
    </details>
  )
}
type Summary = NonNullable<View['software']['layout']>
export function LayoutPreview({ layout }: { layout: Summary }) {
  const { tr } = useI18n()
  return (
    <section className="a2l-trace" aria-label={tr('Speicherplan')}>
      <strong>
        {tr('Speicherplan')} · {layout.total}
      </strong>
      {layout.plans.map((plan, i) => (
        <details key={plan.name} open={i === 0}>
          <summary>
            {plan.name} · {tr('Stützstellen / Kapazität')} · {plan.counts.join(' × ')} /{' '}
            {plan.capacity.join(' × ')}
          </summary>
          <p>
            {address({ addr: plan.base })} ·{' '}
            {plan.staticLayout ? 'STATIC_RECORD_LAYOUT' : tr('Kompakt')} · {tr('Geschützte Bytes')}{' '}
            · {plan.protectedBytes}
          </p>
          {plan.counters.map((counter) => (
            <code key={counter.name}>
              {counter.name} · {counter.type} · {address({ addr: counter.address })}
            </code>
          ))}
          {plan.fields.map((field) => (
            <code key={field.name}>
              {field.name} ·{' '}
              {field.pointer !== undefined
                ? (field.width === 2 ? 'PWORD' : 'PLONG') +
                  ' ' +
                  address({ addr: field.pointer }) +
                  ' → '
                : 'DIRECT · '}
              {address({ addr: field.address })}
            </code>
          ))}
        </details>
      ))}
      {layout.total > layout.plans.length && (
        <p>{tr('Die Vorschau zeigt die ersten acht Datensätze.')}</p>
      )}
    </section>
  )
}
