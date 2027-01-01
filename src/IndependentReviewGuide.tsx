import { WorkshopLink } from './WorkshopLink'
import { useEffect, useState } from 'react'
import {
  ArrowRight,
  CircleCheck,
  Download,
  FileCheck2,
  FlaskConical,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react'
import type { Difference, ReviewReport } from '../contracts/e7/independent-review'
import { inspectReview, type Selection } from './independent-review-files'
import { reviewCopy, type ReviewScenario } from './i18n/independent-review'
import { readbackCopy } from './i18n/readback'
import { packageCopy } from './i18n/evidence-package'
import { LanguageSwitch, useI18n } from './i18n'
import { CasePicker } from './CasePicker'
import { SourceLinks } from './SourceLinks'
import { save } from './workspace'
import logo from './mark.svg'
import './contract.css'
import './sequence.css'
import './readback.css'
import './evidence-package.css'
import './independent-review.css'

type Findings = NonNullable<ReviewReport['findings']>
type Cell = Findings['plans'][number]['cells'][number]
const bytes = (text: string) => new TextEncoder().encode(text)
const address = (v: number) => '0x' + v.toString(16).toUpperCase()
const point = (axes: Cell['axes']) =>
  axes.map((a) => a.input + ' ' + a.value + ' ' + a.unit + ' · ' + a.ref).join(' / ')
const list = (v: string[]) => v.join(' · ') || '—'
function useCopy() {
  const { language, tr } = useI18n()
  return {
    t: reviewCopy[language],
    r: readbackCopy[language],
    p: packageCopy[language],
    title: tr('Unabhängige Gegenprüfung'),
    language,
  }
}
function describe(d: Difference, { t, p, r }: ReturnType<typeof useCopy>) {
  const labels: Record<string, string> = {
    presence: t.presence,
    before: t.before,
    raw: r.raw,
    physical: r.value,
    address: r.address,
    unit: r.unit,
    indices: r.indices,
    axes: t.point,
    vehicles: p.vehicles,
    orders: p.orders,
    checks: p.checks,
    releases: p.releases,
    order: p.order,
    report: p.report,
    revision: p.revision,
    release: p.release,
    check: p.check,
    authority: p.authority,
    reviewer: p.reviewer,
    checkedAt: p.check,
    releasedAt: p.released,
    reportVersion: p.report + ' · Version',
    decision: p.released,
    affected: p.blocked,
    excluded: p.excluded,
  }
  const render = (v: unknown) => {
    if (typeof v === 'boolean') return v ? t.yes : t.no
    if (d.field === 'address') return address(Number(v))
    if (d.field === 'axes') return point(v as Cell['axes']) || '—'
    return Array.isArray(v) ? list(v) : String(v)
  }
  return {
    label:
      d.subject +
      ' · ' +
      d.field
        .split('.')
        .map((k) => labels[k] ?? k)
        .join(' · '),
    values: [d.expected, d.primary, d.independent].map(render),
  }
}
function Agreed({ data }: { data: Findings }) {
  const { t, p, r } = useCopy()
  const cells = data.plans.flatMap((plan) => plan.cells)
  const keys = [...new Set(cells.map((c) => c.key))]
  const [key, select] = useState(cells.find((c) => c.before !== c.raw)?.key ?? keys[0]!)
  return (
    <>
      <div className="rb-pick">
        <h2>{r.compare}</h2>
        <select value={key} aria-label={r.select} onChange={(e) => select(e.target.value)}>
          {keys.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </div>
      <div className="pkg-groups ir-plans">
        {data.plans.map((plan) => {
          const c = plan.cells.find((c) => c.key === key)
          return (
            <section key={plan.id + '@' + plan.version}>
              <h3>
                {plan.id} · v{plan.version}
              </h3>
              {c ? (
                <>
                  <code>{address(c.address)}</code>
                  <dl>
                    <div>
                      <dt>{t.change}</dt>
                      <dd>
                        {c.before} → {c.raw}
                      </dd>
                    </div>
                    <div>
                      <dt>{r.value}</dt>
                      <dd>
                        {c.physical} {c.unit}
                      </dd>
                    </div>
                    {c.axes.length > 0 && (
                      <div>
                        <dt>{t.point}</dt>
                        <dd>
                          {c.axes.map((a) => (
                            <span key={a.ref}>
                              {a.value} {a.unit} · {a.input}
                            </span>
                          ))}
                        </dd>
                      </div>
                    )}
                  </dl>
                </>
              ) : (
                <span>{r.absent}</span>
              )}
            </section>
          )
        })}
      </div>
      <div className="ir-section">
        <h2>{p.impact}</h2>
        <p>{t.alternatives}</p>
      </div>
      <div className="pkg-groups ir-impacts">
        {data.impacts.map((i) => (
          <section key={i.notice}>
            <h3>
              {i.notice} · {i.report}
            </h3>
            <div>
              <span>{p.blocked}</span>
              <strong>{list(i.affected.vehicles)}</strong>
            </div>
            <div>
              <span>{p.excluded}</span>
              <strong>{list(i.excluded.vehicles)}</strong>
            </div>
            <details>
              <summary>
                {p.orders} · {p.checks} · {p.releases}
              </summary>
              {(['affected', 'excluded'] as const).map((s) => (
                <div key={s}>
                  <b>{s === 'affected' ? p.blocked : p.excluded}</b>
                  {(['orders', 'checks', 'releases'] as const).map((k) => (
                    <span key={k}>
                      {p[k]} · {list(i[s][k])}
                    </span>
                  ))}
                </div>
              ))}
            </details>
          </section>
        ))}
      </div>
      <details className="rb-files">
        <summary>
          {p.history} · {data.history.length}
        </summary>
        {data.history.map((h) => (
          <div key={h.vehicle}>
            <strong>
              {h.vehicle} · {h.order} · {h.report} v{h.reportVersion}
            </strong>
            <span>
              {h.check} · {h.reviewer} · {h.checkedAt}
            </span>
            <span>
              {h.release} · {h.authority} · {h.releasedAt}
            </span>
            <code>
              {p.revision} · {h.revision}
            </code>
          </div>
        ))}
      </details>
    </>
  )
}
function Results({ result, sample }: { result: ReviewReport; sample: boolean }) {
  const copy = useCopy()
  const { r, p, t, language, title } = copy
  const { issue, findings: data, provenance: v, hashes } = result
  const heading = issue ? r.stop : t.match
  const reason = issue
    ? [
        issue.code,
        issue.field === 'reference' ? t.reference : issue.field === 'reading' ? t.reading : '',
        t.codes[issue.code],
      ]
        .filter(Boolean)
        .join(' · ')
    : result.cells +
      ' ' +
      (language === 'de' ? p.cells : p.cells.toLowerCase()) +
      ' · ' +
      data!.history.length +
      ' ' +
      (language === 'de' ? p.releases : p.releases.toLowerCase()) +
      ' · ' +
      data!.impacts.length +
      ' ' +
      t.scenarios
  const columns = [t.ref, t.primary, t.second]
  const differences = result.differences.map((d) => describe(d, copy))
  const origin = [
    ...(v
      ? [
          t.author + ' · ' + v.author + ' · ' + v.frozenAt,
          t.reviewer + ' · ' + v.reviewer + ' · ' + v.observedAt,
          t.reader + ' · ' + v.method + ' · ' + v.readerSha256,
        ]
      : []),
    ...(result.historySha256 ? [p.pastHash + ' · ' + result.historySha256] : []),
    ...(hashes
      ? [
          t.reference + ' · ' + hashes.reference,
          t.reading + ' · ' + hashes.reading,
          t.agreement + ' · ' + hashes.agreement,
          t.package + ' · ' + hashes.package,
          ...hashes.notices.map((h, i) => t.notice + ' ' + (i + 1) + ' · ' + h),
        ]
      : []),
  ]
  function textReport() {
    const lines = [
      title + ' · E7.2c/1',
      sample ? r.sample : r.local,
      r.open,
      heading,
      reason,
      t.hint,
      '',
    ]
    for (const diff of differences)
      lines.push(diff.label, ...columns.map((col, i) => col + ' · ' + diff.values[i]), '')
    if (data) {
      for (const plan of data.plans) {
        lines.push(
          plan.id + ' · v' + plan.version,
          [t.cell, r.address, t.change, r.value, t.point].join(' | '),
        )
        for (const c of plan.cells)
          lines.push(
            c.key +
              ' | ' +
              address(c.address) +
              ' | ' +
              c.before +
              ' → ' +
              c.raw +
              ' | ' +
              c.physical +
              ' ' +
              c.unit +
              ' | ' +
              point(c.axes),
          )
      }
      lines.push('', p.history)
      for (const h of data.history)
        lines.push(
          [
            h.vehicle,
            h.order,
            h.report + ' v' + h.reportVersion,
            h.check,
            h.reviewer,
            h.checkedAt,
            h.release,
            h.authority,
            h.releasedAt,
            h.revision,
          ].join(' · '),
        )
      lines.push('', t.alternatives)
      for (const impact of data.impacts) {
        lines.push(impact.notice + ' · ' + impact.report)
        for (const s of ['affected', 'excluded'] as const) {
          lines.push(s === 'affected' ? p.blocked : p.excluded)
          for (const k of ['vehicles', 'orders', 'checks', 'releases'] as const)
            lines.push(p[k] + ' · ' + list(impact[s][k]))
        }
      }
    }
    save(
      'SolveEtCalibra-E7.2c-' + language + '.txt',
      bytes([...lines, '', ...origin, ''].join('\n')),
    )
  }
  return (
    <>
      <div role="status" className={'trace-result' + (issue ? ' issue' : '')}>
        <h2>
          {issue ? <TriangleAlert /> : <CircleCheck />}
          {heading}
        </h2>
        <strong>{reason}</strong>
      </div>
      {data && <Agreed data={data} />}
      {differences.length > 0 && (
        <section className="ir-differences">
          <h2>
            {t.findings} · {differences.length}
          </h2>
          {differences.map(({ label, values }, i) => (
            <article key={i}>
              <h3>{label}</h3>
              <dl>
                {columns.map((col, j) => (
                  <div key={col} className={j > 0 && values[j] !== values[0] ? 'ir-diff' : ''}>
                    <dt>{col}</dt>
                    <dd>{values[j]}</dd>
                  </div>
                ))}
              </dl>
            </article>
          ))}
        </section>
      )}
      {origin.length > 0 && (
        <details className="rb-files">
          <summary>{t.origin}</summary>
          {origin.map((line) => (
            <code key={line}>{line}</code>
          ))}
        </details>
      )}
      <div className="pkg-actions">
        <button
          className="primary"
          onClick={() =>
            save(
              'SolveEtCalibra-E7.2c.json',
              bytes(JSON.stringify({ version: 1, ...result }, null, 2) + '\n'),
            )
          }
        >
          <Download />
          {r.download}
        </button>
        <button onClick={textReport}>
          <Download />
          {t.download}
        </button>
      </div>
    </>
  )
}
const empty = (scenario: ReviewScenario): Selection => ({
  scenario,
  files: Array.from({ length: 8 }),
})
export default function IndependentReviewGuide() {
  const { linkTo, tr } = useI18n()
  const { r, p, t, title } = useCopy()
  const [input, update] = useState(() => empty('reference'))
  const [done, publish] = useState<{ input: Selection; result?: ReviewReport }>()
  const { scenario, files } = input,
    local = scenario === 'local',
    count = files.filter(Boolean).length
  const ready = !local || count === files.length
  const current = done?.input === input ? done : undefined
  useEffect(() => {
    if (!ready) return
    let active = true
    void inspectReview(input).then(
      (result) => {
        if (active) publish({ input, result })
      },
      () => {
        if (active) publish({ input })
      },
    )
    return () => {
      active = false
    }
  }, [input, ready])
  const labels = [
    t.pin + ' · ' + t.reference,
    t.reference,
    p.agreement,
    p.packet,
    p.notice + ' 1',
    p.notice + ' 2',
    t.pin + ' · ' + t.reading,
    t.reading,
  ]
  return (
    <main className="contract-guide trace-guide rb-guide pkg-guide ir-guide">
      <div className="demo-mast">
        <img src={logo} alt="" />
        SolveEtCalibra <LanguageSwitch />
        <WorkshopLink />
        <a href={linkTo('./?contract=e7&package=1')}>
          {tr('Nachweispaket & Widerruf')} <ArrowRight />
        </a>
      </div>
      <div className="contract-intro">
        <div>
          <span>
            {local ? <FileCheck2 /> : <FlaskConical />} E7.2c · {local ? r.local : r.sample}
          </span>
          <h1>{title}</h1>
          <p>{t.intro}</p>
        </div>
        <span className="rb-open">
          <ShieldCheck />
          {r.open}
        </span>
      </div>
      <div className="contract-layout">
        <div className="rb-side">
          <CasePicker
            options={t.cases}
            label={r.examples}
            scenario={scenario}
            pick={(next) => {
              if (next !== scenario) update(empty(next))
            }}
          />
          <div className="card rb-note">
            <h2>{t.cases[scenario][0]}</h2>
            <p>{t.cases[scenario][1]}</p>
            {!local && <p>{t.sample}</p>}
            <a
              href="https://github.com/Upgrade92/SolveEtCalibra/blob/main/docs/INDEPENDENT_REVIEW.md"
              target="_blank"
              rel="noopener noreferrer"
            >
              {t.examples} <ArrowRight />
            </a>
          </div>
        </div>
        <section className="card contract-case trace-panel">
          {local && (
            <div className="rb-input">
              <p>{t.select}</p>
              <div className="ir-fields">
                {labels.map((label, i) => (
                  <label key={i}>
                    {i + 1} · {label}
                    <input
                      type="file"
                      accept={i === 0 || i === 6 ? '.sha256,.txt' : '.json'}
                      onChange={(e) =>
                        update({ scenario, files: files.with(i, e.target.files?.[0]) })
                      }
                    />
                  </label>
                ))}
              </div>
            </div>
          )}
          {!ready ? (
            <p role="status">
              {count} / 8 {t.inputs}
            </p>
          ) : !current ? (
            <p role="status">{r.checking}</p>
          ) : current.result ? (
            <Results result={current.result} sample={!local} />
          ) : (
            <p role="alert">{local ? p.invalid : r.failure}</p>
          )}
        </section>
      </div>
      <p className="contract-note">
        <ShieldCheck />
        {t.hint}
      </p>
      <SourceLinks />
    </main>
  )
}
