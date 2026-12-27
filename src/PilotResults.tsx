import { useState } from 'react'
import { ArrowLeft, Download, FileUp } from 'lucide-react'
import { maxBytes } from '../contracts/json'
import { parseSubmission } from '../contracts/e7/pilot-cases'
import type { PilotReport } from '../contracts/e7/pilot-review'
import { useI18n } from './i18n'
import type { PilotCopy } from './i18n/pilot'
import { save } from './workspace'

type Graded = Extract<PilotReport, { results: unknown }>
export function PilotResults({ t, back }: { t: PilotCopy; back: () => void }) {
  const { language } = useI18n()
  const [report, set] = useState<Graded>()
  const [error, fail] = useState(false)
  const [reading, busy] = useState(false)
  const number = new Intl.NumberFormat(language === 'de' ? 'de-AT' : 'en-GB', {
    maximumFractionDigits: 3,
  })
  async function review(files: File[]) {
    busy(true)
    fail(false)
    try {
      if (files.length !== 2 || files.some((f) => !f.size || f.size > maxBytes)) throw Error()
      const [a, b] = await Promise.all(
        files.map(async (f) => parseSubmission(new Uint8Array(await f.arrayBuffer()))),
      )
      if (!a || !b || a.team === b.team || a.trial !== b.trial) throw Error()
      const { evaluatePilot } = await import('../contracts/e7/pilot-review')
      const result = await evaluatePilot(a, b)
      if (!('results' in result)) throw Error()
      set(result)
    } catch {
      fail(true)
    } finally {
      busy(false)
    }
  }
  return (
    <div className="pt-summary">
      <div className="pt-running">
        <h1>{report ? t.summary + ' · ' + report.trial : t.review}</h1>
        <button onClick={back}>
          <ArrowLeft />
          {t.back}
        </button>
      </div>
      {!report ? (
        <section className="card pt-break">
          <h2>
            <FileUp />
            {t.pair}
          </h2>
          <p>{t.reviewHint}</p>
          <input
            aria-label={t.pair}
            type="file"
            accept=".json,application/json"
            multiple
            disabled={reading}
            onChange={(event) => {
              const files = Array.from(event.currentTarget.files ?? [])
              event.currentTarget.value = ''
              void review(files)
            }}
          />
          {error && <p role="alert">{t.wrong}</p>}
        </section>
      ) : (
        <section className="card pt-output">
          <div
            className={'pt-outcome' + (report.ok && report.comparison.meetsTarget ? '' : ' warn')}
            role="status"
          >
            <h2>{report.ok ? (report.comparison.meetsTarget ? t.goal : t.miss) : t.blocked}</h2>
            <p>
              {t.correct} · {report.correct}/24　{t.falseAccepts} · {report.falseAccepts}　
              {t.aborted} · {report.aborted}
            </p>
            {report.ok ? (
              <>
                <strong>
                  {report.comparison.savingPercent >= 0 ? t.saving : t.slower}{' '}
                  {number.format(Math.abs(report.comparison.savingPercent))} %
                </strong>
                <p>{t.target}</p>
              </>
            ) : (
              <p>{t.why}</p>
            )}
          </div>
          <p>{t.disclaimer}</p>
          <table>
            <thead>
              <tr>
                <th>{t.method}</th>
                <th>{t.baseline}</th>
                <th>{t.solve}</th>
              </tr>
            </thead>
            <tbody>
              {report.ok && (
                <tr>
                  <th>{t.median}</th>
                  <td>{number.format(report.comparison.baselineMedianMs / 1000)} s</td>
                  <td>{number.format(report.comparison.solveMedianMs / 1000)} s</td>
                </tr>
              )}
              {(
                [
                  'correct',
                  'falseAccepts',
                  'aborted',
                  'manual',
                  'questions',
                  'setupSeconds',
                  'waitSeconds',
                ] as const
              ).map((field) => (
                <tr key={field}>
                  <th>{t[field]}</th>
                  <td>{report.byMethod.baseline[field]}</td>
                  <td>{report.byMethod.solve[field]}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="pt-buttons">
            <button
              className="primary"
              onClick={() =>
                save(
                  'pilot-review-' + report.trial + '.json',
                  new TextEncoder().encode(
                    JSON.stringify({ version: 1, ...report }, null, 2) + '\n',
                  ),
                )
              }
            >
              <Download />
              {t.download}
            </button>
            <button onClick={() => set(undefined)}>{t.again}</button>
          </div>
          <h2>{t.details}</h2>
          {(['north', 'south'] as const).map((team) => (
            <details key={team}>
              <summary>
                {t[team]} · {report.byTeam[team].correct}/12
              </summary>
              <table>
                <thead>
                  <tr>
                    <th>{t.case}</th>
                    <th>{t.received}</th>
                    <th>{t.expected}</th>
                  </tr>
                </thead>
                <tbody>
                  {report.results
                    .filter((r) => r.team === team)
                    .map(({ entry, expected, correct }) => {
                      const r = entry.response
                      return (
                        <tr key={entry.id} className={correct ? '' : 'warn'}>
                          <th>
                            {entry.id}
                            {!correct && <small>{t.mismatch}</small>}
                            <small>
                              {t[entry.method]} · {number.format(entry.elapsedMs / 1000)} s
                            </small>
                          </th>
                          <td>
                            {r.kind === 'abort'
                              ? t.abort + ' · ' + t[r.cause]
                              : [r.stand, r.vehicles.join(', '), t[r.decision], t[r.reason]].join(
                                  ' · ',
                                )}
                          </td>
                          <td>
                            {[
                              expected.stand,
                              expected.vehicles.join(', '),
                              t[expected.decision],
                              t[expected.reason],
                            ].join(' · ')}
                          </td>
                        </tr>
                      )
                    })}
                </tbody>
              </table>
            </details>
          ))}
        </section>
      )}
    </div>
  )
}
