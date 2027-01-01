import { WorkshopLink } from './WorkshopLink'
import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeftRight,
  ArrowRight,
  CircleCheck,
  Download,
  FileJson,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react'
import profile from '../contracts/e7/bench-map.json'
import {
  inspectRoundtrip,
  observationSchema,
  type Cell,
  type Comparison,
} from '../contracts/e7/exchange-roundtrip'
import cdf from '../examples/e7/bench.cdfx?raw'
import example from '../examples/e7/bench-return.json'
import { LanguageSwitch, useI18n } from './i18n'
import { tripCopy, type TripCopy, type RoundtripCase } from './i18n/roundtrip'
import { CasePicker } from './CasePicker'
import { SourceLinks } from './SourceLinks'
import { save } from './workspace'
import logo from './mark.svg'
import './contract.css'
import './sequence.css'
import './roundtrip.css'

const handoff = new TextEncoder().encode(cdf)
const encode = (value: unknown) => new TextEncoder().encode(JSON.stringify(value, null, 2) + '\n')

function sample(scenario: RoundtripCase) {
  const doc = observationSchema.parse(example)
  const rows = doc.elements
  const get = (key: string) => rows.find((e) => e.key === key)!
  switch (scenario) {
    case 'raw':
      get('Band').raw = 23
      break
    case 'axes':
      get('Torque[4]').axes.reverse()
      break
    case 'unit':
      get('Torque[4]').unit = 'Nmm'
      break
    case 'type':
      get('Speed[1]').type = 'SWORD'
      break
    case 'verbal':
      get('Mode').table!.ranges[1]![2] = 'Off'
      break
    case 'target':
      get('Torque[4]').target = 'TQ[3,1]'
      break
    case 'missing':
      doc.elements = rows.filter((e) => e.key !== 'Speed[1]')
      break
    case 'duplicate':
      rows.push(get('Mode'))
      break
    case 'extra':
      rows.push({ ...get('Mode'), key: 'ModeCopy', target: 'MODE_2' })
      break
    case 'version':
      doc.mapping = 'bench-ecu/2'
      break
  }
  return { doc, bytes: encode(doc) }
}

function properties(cell: Cell, t: TripCopy) {
  const rows: [string, string][] = [
    [t.key, cell.key + ' → ' + cell.target],
    [t.raw, String(cell.raw)],
    [t.value, [cell.physical, cell.unit].join(' ').trim()],
    [t.type, cell.kind + ' · ' + cell.type + ' · ' + cell.byteOrder],
    [t.address, '0x' + cell.address.toString(16).toUpperCase()],
    [t.scale, cell.factor + ' / ' + cell.offset],
  ]
  if (cell.dimensions.length)
    rows.push([
      t.order,
      cell.layout + ' · ' + cell.dimensions.join(' × ') + ' · [' + cell.indices.join(',') + ']',
    ])
  if (cell.axes.length)
    rows.push([
      t.axis,
      cell.axes.map((a) => (a.ref ?? a.input) + ' ' + a.value + ' ' + a.unit).join(' → '),
    ])
  if (cell.table) {
    const labels = cell.table.ranges.map(
      ([lo, hi, label]) => (lo === hi ? lo : lo + '–' + hi) + ' ' + label,
    )
    if (cell.table.fallback) labels.push(t.fallback + ' ' + cell.table.fallback)
    rows.push([t.table, labels.join(' · ')])
  }
  return rows
}

function CellDetails({ source, matches, t }: { source: Cell; matches: Cell[]; t: TripCopy }) {
  const rows = properties(source, t)
  const actual = matches.length === 1 ? new Map(properties(matches[0]!, t)) : null
  return (
    <section className="trace-detail">
      <h2>
        {source.key} <ArrowRight /> {source.target}
      </h2>
      <table className="trip-properties">
        <thead>
          <tr>
            <th>{t.field}</th>
            <th>{t.handoff}</th>
            <th>{t.returned}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([field, value], i) => {
            const returned =
              actual?.get(field) ?? (matches.length ? matches.length + ' ' + t.copies : t.absent)
            return (
              <tr key={field}>
                <th scope="row">{field}</th>
                <td>{value}</td>
                {(actual || i === 0) && (
                  <td
                    rowSpan={actual ? 1 : rows.length}
                    className={returned !== value ? 'issue' : ''}
                  >
                    {returned}
                  </td>
                )}
              </tr>
            )
          })}
        </tbody>
      </table>
      <details key={source.key}>
        <summary>{t.details}</summary>
        <pre tabIndex={0}>
          {JSON.stringify(matches.length === 1 ? matches[0] : matches, null, 2)}
        </pre>
      </details>
    </section>
  )
}

function BenchMap({
  cells,
  chosen,
  issue,
  select,
  t,
}: {
  cells: Cell[]
  chosen: string
  issue?: string
  select: (key: string) => void
  t: TripCopy
}) {
  const speed = cells.filter((c) => c.kind === 'AXIS_PTS')
  const torque = cells.filter((c) => c.kind === 'MAP')
  const heat = torque.filter((c) => c.indices[0] === 0)
  function pick(cell: Cell) {
    return (
      <button
        key={cell.key}
        aria-label={cell.key + ' · ' + cell.physical + ' ' + cell.unit}
        aria-pressed={cell.key === chosen}
        className={cell.key === issue ? 'issue' : ''}
        onClick={() => select(cell.key)}
      >
        {cell.kind === 'VALUE' && <strong>{cell.key}</strong>}
        {cell.physical}
        {cell.unit === 'rpm' ? ' rpm' : ''}
      </button>
    )
  }
  return (
    <section className="trip-map" aria-label={t.map}>
      <h2>
        {t.map} <code>Torque · Nm</code>
      </h2>
      <div className="trip-grid">
        <span>
          Air ↓<br />
          Speed →
        </span>
        {speed.map(pick)}
        {heat.map((row) => (
          <div className="trip-row" key={row.key}>
            <strong>{row.axes[1]!.value} °C</strong>
            {torque.filter((c) => c.indices[1] === row.indices[1]).map(pick)}
          </div>
        ))}
      </div>
      <div className="trip-values">{cells.filter((c) => c.kind === 'VALUE').map(pick)}</div>
      <small>{t.hint}</small>
    </section>
  )
}

export default function RoundtripGuide() {
  const { language, tr, linkTo } = useI18n()
  const t = tripCopy[language]
  const [scenario, choose] = useState<RoundtripCase>('clean')
  const [selected, select] = useState<string>()
  const sampleFile = useMemo(() => sample(scenario), [scenario])
  const [state, setState] = useState<{ file: typeof sampleFile; result?: Comparison }>()
  useEffect(() => {
    let active = true
    inspectRoundtrip(handoff, sampleFile.bytes).then(
      (result) => {
        if (active) setState({ file: sampleFile, result })
      },
      () => {
        if (active) setState({ file: sampleFile })
      },
    )
    return () => {
      active = false
    }
  }, [sampleFile])
  const result = state?.file === sampleFile ? state.result : undefined
  const report = result?.report
  const issue = report?.issue
  const key = selected ?? issue?.key ?? 'Torque[4]'
  const source = result?.expected.find((e) => e.key === key)
  const observed = sampleFile.doc
  return (
    <main className="contract-guide trace-guide">
      <div className="demo-mast">
        <img src={logo} alt="" /> SolveEtCalibra
        <LanguageSwitch />
        <WorkshopLink />
        <a href={linkTo('./?contract=e7')}>
          {tr('ALM-Ereignisse prüfen')} <ArrowRight />
        </a>
      </div>
      <div className="contract-intro">
        <div>
          <span>
            <ArrowLeftRight /> E7 · {profile.xcu} · {t.sample}
          </span>
          <h1>{tr('Kalibrierdaten im Rundlauf')}</h1>
          <p>{t.intro}</p>
        </div>
        <div className="contract-links">
          <a className="trace-link" href={linkTo('./?contract=e7&evidence=1')}>
            {tr('Nachweisindex')} <ArrowRight />
          </a>
          <button onClick={() => save('bench-map.json', encode(profile))}>
            <FileJson />
            {t.mapping}
          </button>
          <button onClick={() => save('bench.cdfx', handoff)}>
            <Download />
            {t.handoff} · CDFX
          </button>
          <button
            className="primary"
            onClick={() => save('bench-return-' + scenario + '.json', sampleFile.bytes)}
          >
            <Download />
            {t.returned} · JSON
          </button>
        </div>
      </div>
      <div className="contract-layout">
        <CasePicker
          options={t.cases}
          label={t.select}
          scenario={scenario}
          pick={(value) => {
            choose(value)
            select(undefined)
          }}
        />
        <section className="card contract-case trace-panel trip-panel">
          {report && result ? (
            <>
              <div className={'trace-result' + (issue ? ' issue' : '')} role="status">
                <h2>
                  {issue ? <TriangleAlert /> : <CircleCheck />}
                  {issue ? t.stop : t.pass}
                </h2>
                {issue && (
                  <code>
                    {issue.code}
                    {issue.key ? ' · ' + issue.key : ''}
                  </code>
                )}
                <span>
                  {report.checked}/{report.total} {t.count}
                </span>
              </div>
              <p>{t.cases[scenario][1]}</p>
              {(issue?.code === 'VERSION' || issue?.code === 'EXTRA') && (
                <div className="trace-compare">
                  <div>
                    <small>{t.handoff}</small>
                    <code>{issue.code === 'VERSION' ? profile.version : report.total}</code>
                  </div>
                  <div className="issue">
                    <small>{t.returned}</small>
                    <code>
                      {issue.code === 'VERSION' ? observed.mapping : observed.elements.length}
                    </code>
                  </div>
                </div>
              )}
              {source && issue?.code !== 'VERSION' && issue?.code !== 'EXTRA' && (
                <>
                  <BenchMap
                    cells={result.expected}
                    chosen={key}
                    issue={issue?.key}
                    select={select}
                    t={t}
                  />
                  <CellDetails
                    key={scenario}
                    source={source}
                    matches={observed.elements.filter((e) => e.key === key)}
                    t={t}
                  />
                </>
              )}
              <details className="trip-hashes">
                <summary>{t.files} · SHA-256</summary>
                <small>
                  {t.mapping} · {report.mapping}
                </small>
                <small>{t.handoff} · CDFX</small>
                <code>{report.handoffSha256}</code>
                <small>{t.returned} · JSON</small>
                <code>{report.returnSha256}</code>
              </details>
            </>
          ) : (
            <p role="status">{state?.file === sampleFile ? t.error : t.checking}</p>
          )}
        </section>
      </div>
      <p className="contract-note">
        <ShieldCheck />
        {t.notice}
      </p>
      <SourceLinks />
    </main>
  )
}
