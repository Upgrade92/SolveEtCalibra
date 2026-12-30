import type { Selection } from './A2LFiles'
import type { formulaPreview } from './formats'
import { useI18n } from './i18n'
import pump from '../examples/a2l-formula/pump.a2l?raw'
import monitor from '../examples/a2l-formula/monitor.a2l?raw'
import data from '../examples/a2l-formula/pump.hex?raw'

const entry = (path: string, text: string) => ({ path, file: new File([text], path) })
export function FormulaExamples({ pick }: { pick: (f: Selection) => void }) {
  const { tr } = useI18n()
  function select(root: string, source: string) {
    pick({ root, files: [entry(root, source), entry('pump.hex', data)] })
  }
  return (
    <details className="patch-open a2l-options">
      <summary>{tr('Formelumrechnung')} · FORMULA</summary>
      <p>
        {tr(
          'Die Pumpe liefert bei Rohwert 120 genau 144 l/h. Vergleiche beide Beispiele oder wähle eine A2L und ein vollständiges HEX- oder S19-Parameterabbild zusammen aus.',
        )}
      </p>
      <div className="a2l-actions">
        <button type="button" onClick={() => select('pump.a2l', pump)}>
          {tr('Mit Rückformel')} · pump.a2l
        </button>
        <button type="button" onClick={() => select('monitor.a2l', monitor)}>
          {tr('Ohne Rückformel')} · monitor.a2l
        </button>
      </div>
    </details>
  )
}
type Summary = NonNullable<ReturnType<typeof formulaPreview>['formulas']>
export function FormulaPreview({ info }: { info: Summary }) {
  const { tr, format } = useI18n()
  return (
    <section className="a2l-trace" aria-label={tr('Formelumrechnung')}>
      <strong>
        {tr('Formelwerte')} · {info.total}
      </strong>
      {info.blocked > 0 && (
        <p className="warn" role="status">
          {tr('Nur Lesevorschau. Der gesamte Import bleibt gesperrt.')}
        </p>
      )}
      {!info.paired && (
        <p>{tr('Für eine Wertvorschau die A2L und das Parameterabbild gemeinsam auswählen.')}</p>
      )}
      {info.rows.map((r, i) => (
        <details key={r.key} open={i === 0}>
          <summary>
            {r.key} · {r.type}
            {r.value !== undefined && ' · ' + r.raw + ' → ' + format(r.value) + ' ' + r.unit}
          </summary>
          <code>FORMULA · {r.forward}</code>
          {r.inverse && <code>FORMULA_INV · {r.inverse}</code>}
          <p>
            {r.lock === 'missing'
              ? tr('FORMULA_INV fehlt')
              : r.lock === 'width'
                ? tr('Vollprüfung nur für ganze Zahlen mit 8 oder 16 Bit')
                : tr('Rückrechnung für alle Rohwerte geprüft')}
          </p>
        </details>
      ))}
      {info.total > info.rows.length && (
        <p>{tr('Die Vorschau zeigt acht Einträge. Gesperrte Werte stehen zuerst.')}</p>
      )}
    </section>
  )
}
