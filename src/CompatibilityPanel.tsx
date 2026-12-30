import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Download, FileSearch, FolderOpen } from 'lucide-react'
import { useI18n, type Message } from './i18n'
import { describe, request, save, useWorkspace } from './workspace'
import { localFiles, type Selection } from './A2LFiles'
import type { Classification, CompatibilityReport, CompatibilityRow } from './a2l-compatibility'
import { address, pageSize } from './protocol'
import mixed from '../examples/a2l-compatibility/mixed.a2l?raw'
import mixedRef from '../examples/a2l-compatibility/mixed.reference.json?raw'
import torque from '../examples/a2l-std/torque.a2l?raw'
import torqueRef from '../examples/a2l-compatibility/torque.reference.json?raw'
import indirect from '../examples/a2l-dynamic/indirect.a2l?raw'
import indirectImage from '../examples/a2l-dynamic/indirect.s19?raw'
import indirectRef from '../examples/a2l-compatibility/indirect.reference.json?raw'
import './compatibility.css'

const samples = [
  ['Drei Einstufungen', 'mixed', mixed, mixedRef],
  ['Kennfeld', 'torque', torque, torqueRef],
  ['Indirekte Kennlinie', 'indirect', indirect, indirectRef],
] as const
const labels = {
  writable: 'Schreibbar',
  readOnly: 'Nur lesbar',
  rejected: 'Abgewiesen',
} as const satisfies Record<Classification, Message>
const reasons = {
  SUPPORTED: 'Speicherlayout und Umrechnung unterstützt.',
  FORMULA_MISSING: 'FORMULA_INV fehlt',
  FORMULA_WIDTH: 'Vollprüfung nur für ganze Zahlen mit 8 oder 16 Bit',
  FORMULA_INVERSE: 'Rückrechnung liefert einen falschen oder mehrdeutigen Rohwert.',
  FORMULA_DOMAIN: 'Ungültiger Rechenschritt im Rohwertbereich.',
  MODULE_STOP: 'Modulprüfung abgebrochen. Keine Einzelbewertung möglich.',
} as const satisfies Record<CompatibilityRow['reason'], Message>

function Pages({
  offset,
  n,
  move,
  cells = false,
}: {
  offset: number
  n: number
  move: (x: number) => void
  cells?: boolean
}) {
  const { tr } = useI18n()
  if (n <= pageSize) return null
  return (
    <div className="compat-pages">
      <button type="button" disabled={!offset} onClick={() => move(offset - pageSize)}>
        {tr(cells ? 'Vorherige Zellen' : 'Vorherige Objekte')}
      </button>
      <span aria-live="polite">
        {offset + 1}–{Math.min(n, offset + pageSize)} / {n}
      </span>
      <button
        type="button"
        disabled={offset + pageSize >= n}
        onClick={() => move(offset + pageSize)}
      >
        {tr(cells ? 'Nächste Zellen' : 'Nächste Objekte')}
      </button>
    </div>
  )
}
function ObjectRow({ row, filter }: { row: CompatibilityRow; filter: string }) {
  const { tr } = useI18n()
  const [offset, move] = useState(0)
  const cells =
    filter && !row.name.toLowerCase().includes(filter)
      ? row.cells.filter((c) => c.key.toLowerCase().includes(filter))
      : row.cells
  return (
    <li className="compat-finding">
      <div>
        <strong>{row.name}</strong>{' '}
        <span className={'compat-tag ' + row.status}>{tr(labels[row.status])}</span>
      </div>
      <small>
        {row.kind} · {row.path} · {tr('Zeile')} {row.line}
      </small>
      <p>{tr(reasons[row.reason])}</p>
      {cells.length > 0 && (
        <details>
          <summary>
            {tr('Zellen anzeigen')} · {cells.length}
          </summary>
          {cells.slice(offset, offset + pageSize).map((c) => (
            <div className="compat-cell" key={c.key}>
              <code>
                {c.key} · {address(c)}
              </code>
              <small>
                {c.path} · {tr('Zeile')} {c.line} · {tr(labels[c.status])}
              </small>
              {c.reason !== row.reason && <small>{tr(reasons[c.reason])}</small>}
            </div>
          ))}
          <Pages cells offset={offset} n={cells.length} move={move} />
        </details>
      )}
    </li>
  )
}

function Findings({ report: r }: { report: CompatibilityReport }) {
  const { tr, errorText, format } = useI18n()
  const [query, search] = useState(''),
    [offset, move] = useState(0)
  const term = query.trim().toLowerCase()
  const hits = !term
    ? r.rows
    : r.rows.filter(
        (o) =>
          o.name.toLowerCase().includes(term) ||
          o.cells.some((c) => c.key.toLowerCase().includes(term)),
      )
  const matched = r.coverage === 'matched'
  const blocked = r.objects.readOnly + r.objects.rejected > 0
  const problem = matched
    ? ''
    : r.problem === 'REFERENCE_MISSING'
      ? tr('Unabhängiger Sollbestand fehlt.')
      : r.problem === 'REFERENCE_INVALID'
        ? tr('Bitte genau einen gültigen Sollbestand im Profil A2L.06/1 mitliefern.')
        : r.problem === 'REFERENCE_MISMATCH'
          ? tr('Sollbestand weicht ab. Erste Abweichung') + ' · ' + r.difference
          : errorText(r.problem)
  return (
    <section className="compat-results" aria-label={tr('Objekte und Zellen')}>
      <div className={matched && !blocked ? 'compat-ok' : 'compat-open'} role="status">
        <strong>{matched ? tr('Sollbestand abgeglichen') : tr('Abdeckung offen')}</strong>
        <small>
          {r.profile} · {r.root}
          {r.module && ' · ' + r.module}
        </small>
        {r.stopped && <p>{tr('Diagnose abgebrochen. Die Zellzahl ist unbekannt.')}</p>}
        {problem && <p>{problem}</p>}
        {blocked && !r.stopped && <p>{tr('Die Übernahme des gesamten Moduls bleibt gesperrt.')}</p>}
      </div>
      <table aria-label={tr('Erkannte Einträge')}>
        <thead>
          <tr>
            <th scope="col">{tr('Einstufung')}</th>
            <th scope="col">{tr('Objekte')}</th>
            <th scope="col">{tr('Zellen')}</th>
          </tr>
        </thead>
        <tbody>
          {(['writable', 'readOnly', 'rejected'] as const).map((s) => (
            <tr key={s}>
              <th scope="row">
                <span className={'compat-tag ' + s}>{tr(labels[s])}</span>
              </th>
              <td>{r.objects[s]}</td>
              <td>{r.stopped ? '–' : r.cells[s]}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">{tr('Erkannte Einträge')}</th>
            <td>{r.objects.total}</td>
            <td>{r.stopped ? '–' : r.cells.total}</td>
          </tr>
          {matched && (
            <tr>
              <th scope="row">{tr('Anteil schreibbar')}</th>
              <td>{format(r.percentages.objects)} %</td>
              <td>{format(r.percentages.cells)} %</td>
            </tr>
          )}
        </tfoot>
      </table>
      <button
        type="button"
        onClick={() =>
          save(
            'SolveEtCalibra-A2L.06.json',
            new TextEncoder().encode(JSON.stringify(r, null, 2) + '\n'),
          )
        }
      >
        <Download />
        {tr('Bericht als JSON speichern')}
      </button>
      {r.sources.length > 0 && (
        <details>
          <summary>{tr('Quellen und Prüfsummen')}</summary>
          {r.sources.map((f) => (
            <p key={f.path}>
              {f.path}
              <code>SHA-256 · {f.sha256}</code>
            </p>
          ))}
          {r.referenceSha256 && (
            <p>
              {tr('Sollbestand')}
              <code>SHA-256 · {r.referenceSha256}</code>
            </p>
          )}
        </details>
      )}
      {r.rows.length > 0 && (
        <>
          <label>
            {tr('Objekt oder Zelle suchen')}
            <input
              type="search"
              value={query}
              onChange={(e) => {
                search(e.target.value)
                move(0)
              }}
            />
          </label>
          {!hits.length && <p role="status">{tr('Keine Treffer.')}</p>}
          <ul>
            {hits.slice(offset, offset + pageSize).map((row, i) => (
              <ObjectRow
                key={JSON.stringify([term, offset + i, row.name])}
                row={row}
                filter={term}
              />
            ))}
          </ul>
          <Pages offset={offset} n={hits.length} move={move} />
        </>
      )}
    </section>
  )
}

export function CompatibilityPanel({
  initial,
  initialModule,
  back,
}: {
  initial?: Selection
  initialModule: string
  back: () => void
}) {
  const { tr, errorText } = useI18n()
  const { tip: expected, v } = useWorkspace()
  const [input, choose] = useState<Selection | undefined>(initial)
  const [folder, toggle] = useState(false),
    [module, select] = useState(initialModule)
  const [modules, setModules] = useState<string[]>([]),
    [result, setResult] = useState<CompatibilityReport>()
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  const picker = useRef<HTMLInputElement>(null)
  const set = input instanceof File ? undefined : input
  const roots = set?.files.filter((f) => /\.a2l$/i.test(f.path)) ?? []
  function change(next?: Selection) {
    choose(next)
    select('')
    setModules([])
    setResult(undefined)
    setError('')
  }
  useEffect(() => {
    setResult(undefined)
    setError('')
    setBusy(false)
    if (!input) return
    const { root, files } =
      input instanceof File
        ? { root: input.name, files: [{ path: input.name, file: input }] }
        : input
    if (!root && files.length <= 33 && files.filter((f) => /\.a2l$/i.test(f.path)).length > 1)
      return
    let active = true
    setBusy(true)
    void request({ op: 'compatibility', v, expected, root, files, module: module || undefined })
      .then((r) => {
        if (!active) return
        if (r.kind === 'modules') setModules(r.modules)
        else setResult(r)
      })
      .catch((e) => {
        if (active) setError(describe(e))
      })
      .finally(() => {
        if (active) setBusy(false)
      })
    return () => {
      active = false
    }
  }, [input, module, expected, v])
  return (
    <div className="compat">
      <button type="button" onClick={back}>
        <ArrowLeft />
        {tr('Zurück zum Import')}
      </button>
      <p>
        {tr('Nur Diagnose. Der Bericht ändert keine Projektdaten und erteilt keine Schreibrechte.')}
      </p>
      <div role="group" aria-label={tr('Beispiele mit Sollbestand')} className="a2l-actions">
        {samples.map(([label, name, text, ref]) => (
          <button
            type="button"
            key={name}
            onClick={() => {
              if (picker.current) picker.current.value = ''
              const root = name + '.a2l'
              const parts: Record<string, string> = {
                [root]: text,
                [name + '.reference.json']: ref,
              }
              if (name === 'indirect') parts['indirect.s19'] = indirectImage
              change({
                root,
                files: Object.entries(parts).map(([path, data]) => ({
                  path,
                  file: new File([data], path),
                })),
              })
            }}
          >
            {tr(label)}
          </button>
        ))}
      </div>
      <details className="compat-input" open={!!initial}>
        <summary>
          <FileSearch />
          {tr('Eigene Dateien prüfen')}
        </summary>
        <p>
          {tr(
            'A2L und alle Includes gemeinsam auswählen. Bei dynamischen Layouts das Parameterabbild ergänzen. Für Prozentwerte eine unabhängige *.reference.json mitliefern.',
          )}
        </p>
        {'webkitdirectory' in HTMLInputElement.prototype && (
          <button
            type="button"
            onClick={() => {
              toggle(!folder)
              change()
            }}
          >
            <FolderOpen />
            {folder ? tr('Einzelne Dateien auswählen') : tr('Zur Ordnerauswahl wechseln')}
          </button>
        )}
        <label>
          {tr('A2L-Dateien zur Diagnose')}
          <input
            key={String(folder)}
            ref={picker}
            type="file"
            multiple
            {...(folder ? { webkitdirectory: '' } : {})}
            accept=".a2l,.inc,.a2li,.aml,.hex,.s19,.mot,.s28,.s37,.srec,.json"
            onChange={(e) => change(e.target.files ? localFiles(e.target.files, 33) : undefined)}
          />
        </label>
      </details>
      {set && roots.length > 1 && (
        <label>
          {tr('A2L-Hauptdatei')}
          <select value={set.root} onChange={(e) => change({ ...set, root: e.target.value })}>
            <option value="">–</option>
            {roots.map((x, i) => (
              <option key={i}>{x.path}</option>
            ))}
          </select>
        </label>
      )}
      {!!modules.length && (
        <label>
          {tr('A2L-Modul')}
          <select value={module} onChange={(e) => select(e.target.value)}>
            <option value="">–</option>
            {modules.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
      )}
      {busy && <p role="status">{tr('Diagnose läuft …')}</p>}
      {error && <p role="alert">{errorText(error)}</p>}
      {result && <Findings report={result} />}
    </div>
  )
}
