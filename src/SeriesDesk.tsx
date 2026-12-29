import { ActionButton } from './ActionButton'
import { useState } from 'react'
import { Download, Layers, ShieldCheck } from 'lucide-react'
import { useI18n } from './i18n'
import { Note, describe, request, save, short, useRead, useWorkspace } from './workspace'
import { Pager } from './Overview'
import type { SeriesVersion, SeriesRule } from './seriesPolicy'
import type { SeriesPage } from './variantSeries'
import './series.css'

function RuleEditor({
  active,
  onSaved,
}: {
  active?: SeriesVersion
  onSaved: (id: string) => void
}) {
  const { tr } = useI18n()
  const { busy, commit } = useWorkspace()
  const components = useRead({ op: 'components' })
  const prev = active?.rule
  const [selection, setSelection] = useState(
    prev ? prev.component + '@' + prev.componentVersion : '',
  )
  const c =
    components?.find((item) => item.id + '@' + item.version === selection) ?? components?.[0]
  const [key, pick] = useState(prev?.key ?? '')
  const criterion = c?.keys.includes(key) ? key : c?.keys[0]
  const field = useRead(
    c && criterion
      ? { op: 'seriesField', id: c.id, version: c.version, key: criterion }
      : undefined,
  )
  const [id, setId] = useState(prev?.id ?? ''),
    [owner, setOwner] = useState(prev?.owner ?? '')
  const [prefix, setPrefix] = useState(prev?.prefix ?? ''),
    [scope, setScope] = useState<SeriesRule['scope']>(prev?.scope ?? 'xcu')
  const [min, setMin] = useState(prev?.min.toString() ?? ''),
    [max, setMax] = useState(prev?.max.toString() ?? '')
  const [until, setUntil] = useState(prev?.until ?? ''),
    [note, setNote] = useState('')
  const [skip, setSkip] = useState(
    Object.entries(prev?.exceptions ?? {})
      .map(([v, reason]) => v + ' = ' + reason)
      .join('\n'),
  )
  const entries = skip
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => [s.slice(0, s.indexOf('=')).trim(), s.slice(s.indexOf('=') + 1).trim()] as const)
  const valid =
    skip.split('\n').every((s) => !s.trim() || s.indexOf('=') > 0) &&
    entries.every(([v, r]) => v && r) &&
    new Set(entries.map(([v]) => v)).size === entries.length
  const version = (prev?.version ?? 0) + 1
  if (!components?.length) return <p>{tr('Zuerst eine Komponentenversion speichern.')}</p>
  return (
    <details className="card pad series-rule" open={!prev}>
      <summary>
        {prev ? tr('Regel fortschreiben') : tr('Serienregel anlegen')} · v{version}
      </summary>
      <div className="stack">
        <div className="series-fields">
          <label>
            {tr('Regel-ID')}
            <input value={id} disabled={!!prev} onChange={(e) => setId(e.target.value)} />
          </label>
          <label>
            {tr('Verantwortlich')}
            <input value={owner} onChange={(e) => setOwner(e.target.value)} />
          </label>
          <label>
            {tr('Komponentenversion')}
            <select
              value={c?.id + '@' + c?.version}
              onChange={(e) => {
                setSelection(e.target.value)
                pick('')
                setMin('')
                setMax('')
              }}
            >
              {components
                .filter((item) => !prev || prev.component === item.id)
                .map((item) => (
                  <option key={item.id + '@' + item.version} value={item.id + '@' + item.version}>
                    {item.id} · v{item.version} · {item.v}
                  </option>
                ))}
            </select>
          </label>
          <label>
            {tr('Einsatzbereich')}
            <select value={scope} onChange={(e) => setScope(e.target.value as SeriesRule['scope'])}>
              <option value="xcu">{tr('Alle Varianten derselben xCU')}</option>
              <option value="linked">{tr('Nur abhängige Zweige')}</option>
            </select>
          </label>
          <label>
            {tr('Namensanfang (optional)')}
            <input value={prefix} onChange={(e) => setPrefix(e.target.value)} />
          </label>
          <label>
            {tr('Gültig bis (UTC)')}
            <input type="date" value={until} onChange={(e) => setUntil(e.target.value)} />
          </label>
          <label>
            {tr('Prüfgröße')}
            <select
              value={criterion}
              onChange={(e) => {
                pick(e.target.value)
                setMin('')
                setMax('')
              }}
            >
              {c?.keys.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <label>
            {tr('Minimum')} · {field?.unit}
            <input
              type="number"
              step="any"
              value={min}
              placeholder={String(field?.min ?? '')}
              onChange={(e) => setMin(e.target.value)}
            />
          </label>
          <label>
            {tr('Maximum')} · {field?.unit}
            <input
              type="number"
              step="any"
              value={max}
              placeholder={String(field?.max ?? '')}
              onChange={(e) => setMax(e.target.value)}
            />
          </label>
        </div>
        {field === null && <div className="notice">{tr('Eine numerische Prüfgröße wählen.')}</div>}
        <label>
          {tr('Ausnahmen · je Zeile Variante = Grund')}
          <textarea value={skip} onChange={(e) => setSkip(e.target.value)} />
        </label>
        {!valid && (
          <small className="warn">
            {tr('Jede Ausnahme braucht eine eindeutige Variante und einen Grund.')}
          </small>
        )}
        <Note value={note} change={setNote} />
        <ActionButton
          why={busy ? 'busy' : !note.trim() ? 'note' : 'rule'}
          className="primary"
          disabled={
            busy ||
            !valid ||
            !note.trim() ||
            !owner.trim() ||
            !id ||
            !until ||
            !field ||
            !min ||
            !max ||
            Number(min) > Number(max)
          }
          onClick={async () => {
            if (!c || !criterion || !field) return
            const saved = await commit(
              {
                kind: 'seriesRule',
                rule: {
                  id,
                  version,
                  component: c.id,
                  componentVersion: c.version,
                  key: criterion,
                  unit: field.unit,
                  scope,
                  owner,
                  prefix,
                  until,
                  min: Number(min),
                  max: Number(max),
                  exceptions: Object.fromEntries(entries),
                },
              },
              note,
            )
            if (saved) onSaved(id)
          }}
        >
          <ShieldCheck />
          {tr('Regel aktivieren')}
        </ActionButton>
      </div>
    </details>
  )
}

const reason = {
  XCU: 'Andere xCU',
  PREFIX: 'Außerhalb des Namensbereichs',
  EXCEPTION: 'Begründete Ausnahme',
  UNLINKED: 'Keine Abhängigkeit',
  FORBIDDEN: 'Schreibrecht fehlt',
  TYPE: 'Definition oder Einheit weicht ab',
  LIMIT: 'A2L-Grenze verletzt',
  SERIES_LIMIT: 'Zielwert verletzt die Serienregel',
  SERIES_EXPIRED: 'Regel abgelaufen',
  AXIS_ORDER: 'Ungültige Achsenfolge',
} as const
function Entry({ row }: { row: SeriesPage['items'][number] }) {
  const { tr, format } = useI18n()
  const code = row.error ?? row.excluded
  return (
    <details className="series-entry">
      <summary>
        <span>
          <b>{row.v}</b>
          <small>
            {row.xcu} · {short(row.rev)}
          </small>
        </span>
        <span>
          {row.observed === undefined ? '–' : format(row.observed)}{' '}
          {row.violation && <b className="warn">{tr('Regelverstoß')}</b>} {row.alarm && <b>IQR</b>}
        </span>
        <strong className={row.error ? 'warn' : row.changed ? 'ok' : ''}>
          {code ? tr(reason[code]) : row.changed ? tr('Änderung') : tr('Unverändert')}
        </strong>
      </summary>
      <div className="series-values">
        <code>
          {tr('Revision')} · {row.rev}
        </code>
        <code>A2L · {row.schema}</code>
        {row.linked && (
          <small>
            {tr('Abhängig von Version')} {row.linked}
          </small>
        )}
        {row.reason && <p>{row.reason}</p>}
        {row.cells.map((cell) => (
          <div key={cell.key}>
            <b>{cell.key}</b> · {tr('Rohwert')} {cell.before ?? '–'} → {cell.after}{' '}
            {cell.regulated && <b> · {tr('Review erforderlich')}</b>}{' '}
            {cell.error && <b className="warn">{tr(reason[cell.error])}</b>}
          </div>
        ))}
      </div>
    </details>
  )
}

function Preview({ active }: { active: SeriesVersion }) {
  const { v, user, tip: expected, run, busy } = useWorkspace()
  const { tr, format } = useI18n()
  const [offset, setOffset] = useState(0),
    [note, setNote] = useState(''),
    [ok, confirm] = useState(false)
  const { rule } = active
  const page = useRead({ op: 'seriesPreview', id: rule.id, user, offset })
  const n = page?.summary
  return (
    <>
      <section className="card pad stack">
        <div className="series-heading">
          <h2>
            <Layers />
            {rule.component} · v{rule.componentVersion}
          </h2>
          <span className="pill">
            {active.xcu} · {rule.prefix}*
          </span>
        </div>
        <p>
          {rule.owner} ·{' '}
          {rule.scope === 'linked'
            ? tr('Nur abhängige Zweige')
            : tr('Alle Varianten derselben xCU')}{' '}
          · {tr('Gültig bis (UTC)')} {rule.until}
        </p>
        <strong>
          {rule.key} · {format(rule.min)} – {format(rule.max)} {rule.unit}
        </strong>
        <p>{active.note}</p>
        <small>
          {tr('Regel-ID')} · {rule.id} · v{rule.version} · {short(active.hash)} &nbsp;{' '}
          {tr('Quelle ·')} {short(active.source)}
        </small>
      </section>
      {!page || !n ? (
        <p role="status">{tr('Prüfung läuft …')}</p>
      ) : (
        <>
          <section className="series-numbers" aria-label={tr('Wirkungsanalyse')}>
            {[
              [tr('Änderungen'), n.changed],
              [tr('Gesperrt'), n.blocked],
              [tr('Unverändert'), n.unchanged],
              [tr('Ausgeschlossen'), n.excluded],
            ].map(([label, count]) => (
              <div className="card" key={label}>
                <small>{label}</small>
                <strong>{count}</strong>
              </div>
            ))}
          </section>
          <section className="card pad stack">
            <h2>
              {tr('Stichprobe vor der Änderung')} · n = {n.sample}
            </h2>
            <p>
              {tr('Regelverstöße')} {n.violations} · {tr('Fehlalarme')} {n.falseAlarms} ·{' '}
              {tr('Übersehen')} {n.missed} · {tr('Ohne Wertung')} {n.unrated}
            </p>
            <small>
              {page.band
                ? 'IQR · ' +
                  format(page.band.lower) +
                  ' – ' +
                  format(page.band.upper) +
                  ' ' +
                  rule.unit
                : tr('Kein belastbares IQR-Band.')}{' '}
              {tr(
                'Jede Revision zählt einmal. IQR ist ein Hinweis. Verbindlich sind die Grenzen für den neuen Wert.',
              )}
            </small>
          </section>
          <section className="card">
            <div className="pad">
              <h2>
                {tr('Wirkungsanalyse')} · {rule.key} {rule.unit}
              </h2>
              <small>{tr('Zeile öffnen, um Revisionen und Rohwerte zu prüfen.')}</small>
            </div>
            {page.items.map((row, i) => (
              <Entry row={row} key={row.v + ':' + (offset + i)} />
            ))}
            <Pager offset={offset} total={page.total} size={20} change={setOffset} />
          </section>
          <section className="card pad stack">
            {user === 'authority' ? (
              <p>{tr('Für die Übernahme zu einer Rolle mit Schreibrechten wechseln.')}</p>
            ) : (
              <>
                {!page.ready ? (
                  <div className={n.blocked ? 'notice' : 'info'}>
                    {n.blocked
                      ? tr('Eine Sperre stoppt die gesamte Serie.')
                      : tr('Keine Werte zu ändern.')}
                  </div>
                ) : !page.complete ? (
                  <div className="info">
                    {tr('Vor der Buchung alle Seiten der Vorschau prüfen.')}
                  </div>
                ) : (
                  <>
                    <label className="series-confirm">
                      <input
                        type="checkbox"
                        checked={ok}
                        onChange={(e) => confirm(e.target.checked)}
                      />
                      {tr('Ich habe alle Ziele, Werte und Ausnahmen geprüft.')}
                    </label>
                    <Note value={note} change={setNote} />
                  </>
                )}
                <ActionButton
                  why={
                    busy
                      ? 'busy'
                      : !page.ready
                        ? 'batch'
                        : !page.complete
                          ? 'pages'
                          : !ok
                            ? 'confirm'
                            : 'note'
                  }
                  className="primary"
                  disabled={!page.ready || !page.complete || !ok || !note.trim() || busy}
                  onClick={() =>
                    run({ op: 'confirmSeries', v, expected, note, user, ticket: page.ticket })
                  }
                >
                  {tr('Serie gemeinsam buchen')} · {n.changed}
                </ActionButton>
              </>
            )}
          </section>
        </>
      )}
    </>
  )
}

export default function SeriesDesk() {
  const { tr } = useI18n(),
    { user, v, tip: expected, report, busy } = useWorkspace()
  const [id, select] = useState<string>(),
    [loading, setLoading] = useState(false)
  const rules = useRead({ op: 'seriesRules' })
  const active =
    id === '' && user === 'authority'
      ? undefined
      : (rules?.find((a) => a.rule.id === id) ?? rules?.[0])
  async function example() {
    setLoading(true)
    try {
      const file = await request({ op: 'seriesExample', v, expected })
      save(file.name, file.bytes)
    } catch (e) {
      report(describe(e))
    } finally {
      setLoading(false)
    }
  }
  return (
    <div className="stack series-desk">
      <section className="card pad stack">
        <div className="series-heading">
          <h2>{tr('Serienregel')}</h2>
          <button disabled={busy || loading} onClick={example}>
            <Download />
            {tr('Beispiel mit 200 Varianten')}
          </button>
        </div>
        <p>
          {tr(
            'GT-200.json als eigenes Projekt importieren. Die Vorschau zeigt alle Ziele vor der gemeinsamen Buchung.',
          )}
        </p>
        {!!rules?.length && (
          <label>
            {tr('Aktive Regel')}
            <select value={active?.rule.id ?? ''} onChange={(e) => select(e.target.value)}>
              {rules.map((a) => (
                <option key={a.hash} value={a.rule.id}>
                  {a.rule.id} · v{a.rule.version}
                </option>
              ))}
              {user === 'authority' && <option value="">{tr('Serienregel anlegen')}</option>}
            </select>
          </label>
        )}
        {rules && !rules.length && user !== 'authority' && (
          <div className="info">
            {tr('Die Prüfstelle legt eine Regel für eine gespeicherte Komponentenversion an.')}
          </div>
        )}
      </section>
      {user === 'authority' && rules && (
        <RuleEditor active={active} onSaved={select} key={active?.hash ?? 'new'} />
      )}
      {active && <Preview key={active.hash + user + expected} active={active} />}
    </div>
  )
}
