import { WorkshopLink } from './WorkshopLink'
import { useEffect, useState } from 'react'
import {
  ArrowRight,
  CircleCheck,
  Download,
  FileCheck2,
  FlaskConical,
  History,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react'
import { PackageError, type PackageReport } from '../contracts/e7/evidence-package'
import {
  examples,
  inspectSelection,
  pending,
  type Checked,
  type Selection,
} from './evidence-package-files'
import { packageCopy, type PackageCopy, type Scenario } from './i18n/evidence-package'
import { readbackCopy } from './i18n/readback'
import { LanguageSwitch, useI18n } from './i18n'
import { CasePicker } from './CasePicker'
import { SourceLinks } from './SourceLinks'
import { save } from './workspace'
import logo from './mark.svg'
import './contract.css'
import './sequence.css'
import './readback.css'
import './evidence-package.css'

type State = { input: Selection; value?: Checked; error?: 'invalid' | 'failure' | PackageError }
const time = (stamp: string) => stamp.replace('T', ' ').replace('Z', ' UTC')
const bytes = (text: string) => new TextEncoder().encode(text)
function Impact({ impact, t }: { impact: NonNullable<PackageReport['impact']>; t: PackageCopy }) {
  const { notice } = impact
  return (
    <>
      <div className="pkg-notice">
        <strong>
          {notice.id} · {notice.reportId} · v{notice.reportVersion}
        </strong>
        <span>
          {t.issued} · {time(notice.revokedAt)}
        </span>
        <span>
          {t.reason} · {t.reasons[notice.reason]}
        </span>
      </div>
      <div className="pkg-groups">
        {(['affected', 'excluded'] as const).map((key) => (
          <section key={key} className={'pkg-' + key}>
            <h3>
              {key === 'affected' ? <TriangleAlert /> : <ShieldCheck />}
              {key === 'affected' ? t.blocked : t.excluded}
            </h3>
            <dl>
              {(['vehicles', 'orders', 'checks', 'releases'] as const).map((kind) => (
                <div key={kind}>
                  <dt>{t[kind]}</dt>
                  <dd>{impact[key][kind].join(' · ') || '—'}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </>
  )
}
function Results({
  value,
  scenario,
  pick,
}: {
  value: Checked
  scenario: Scenario
  pick: (s: Scenario) => void
}) {
  const { language } = useI18n(),
    t = packageCopy[language],
    r = readbackCopy[language]
  const { report, packet, manifest } = value
  const { scope, history, impact, issue } = report
  const sample = scenario === 'history' || scenario === 'revoked'
  return (
    <>
      <div role="status" className={'trace-result' + (issue ? ' issue' : '')}>
        <h2>
          {issue ? <TriangleAlert /> : <CircleCheck />}
          {impact ? t.impact + ' · ' + impact.notice.reportId : issue ? r.stop : t.match}
        </h2>
        {issue ? (
          <div className="rb-reason">
            <code>
              {issue.code}
              {!impact && ' · ' + issue.field}
              {issue.position ? ' · #' + issue.position : ''}
            </code>
            {t.codes[issue.code]}
          </div>
        ) : (
          <strong>
            {t.files} {report.files} · {t.cells} {report.cells} · {t.vehicles} {history?.length}
          </strong>
        )}
      </div>
      {history && scope && manifest && (
        <>
          <dl className="rb-context">
            <div>
              <dt>{r.project}</dt>
              <dd>
                {scope.tenantId} · {scope.projectId}
              </dd>
            </div>
            <div>
              <dt>{t.packet}</dt>
              <dd>
                {scope.packageId} · v{scope.version}
              </dd>
            </div>
            <div>
              <dt>{t.recipient}</dt>
              <dd>{scope.recipient}</dd>
            </div>
            <div>
              <dt>{t.date}</dt>
              <dd>{time(scope.closedAt)}</dd>
            </div>
          </dl>
          {impact ? <Impact impact={impact} t={t} /> : <p className="pkg-hint">{t.historyHint}</p>}
          <div className="rb-pick">
            <h2>
              <History />
              {t.history}
            </h2>
            {sample && (
              <button onClick={() => pick(impact ? 'history' : 'revoked')}>
                {impact ? t.viewPast : t.viewNow}
                <ArrowRight />
              </button>
            )}
          </div>
          <div className="pkg-lines">
            {history.map((h) => (
              <details key={h.vehicle}>
                <summary>
                  <strong>{h.vehicle}</strong>
                  <span>{h.order}</span>
                  <span>{h.report}</span>
                  <span>{h.release}</span>
                </summary>
                <dl>
                  <div>
                    <dt>
                      {t.release} · {h.release} v{h.releaseVersion}
                    </dt>
                    <dd>
                      {t.released} · {time(h.releasedAt)}
                    </dd>
                  </div>
                  <div>
                    <dt>{t.authority}</dt>
                    <dd>{h.authority}</dd>
                  </div>
                  <div>
                    <dt>
                      {t.check} · {h.check} v{h.checkVersion}
                    </dt>
                    <dd>
                      {t.reviewer} {h.reviewer} · {time(h.checkedAt)}
                    </dd>
                  </div>
                  <div>
                    <dt>{t.revision}</dt>
                    <dd>
                      <code>{h.revision}</code>
                    </dd>
                  </div>
                  <div>
                    <dt>
                      {t.report} · {h.report} v{h.reportVersion}
                    </dt>
                    <dd>
                      <code>{h.reportSha256}</code>
                    </dd>
                  </div>
                </dl>
              </details>
            ))}
          </div>
          <details className="rb-files">
            <summary>
              {t.manifest} · {manifest.length} · SHA-256
            </summary>
            {manifest.map((entry) => (
              <div key={entry.name}>
                <strong>
                  {entry.name} · v{entry.version} · {entry.size} B
                </strong>
                <code>{entry.sha256}</code>
              </div>
            ))}
            <div>
              <strong>{t.pastHash}</strong>
              <code>{report.historySha256}</code>
            </div>
            <div>
              <strong>{t.packet}</strong>
              <code>{report.hashes.package}</code>
            </div>
          </details>
        </>
      )}
      {impact && <p className="pkg-hint">{t.separate}</p>}
      <div className="pkg-actions">
        {history && scenario !== 'receive' && (
          <button
            className="primary"
            onClick={() => save('evidence-package.json', Uint8Array.from(packet))}
          >
            <Download />
            {t.download}
          </button>
        )}
        <button
          onClick={() =>
            save(
              'SolveEtCalibra-E7.2b.json',
              bytes(JSON.stringify({ version: 1, ...report }, null, 2) + '\n'),
            )
          }
        >
          <Download />
          {r.download}
        </button>
      </div>
      {sample && (
        <details className="rb-files">
          <summary>{t.inputs}</summary>
          <div className="pkg-actions">
            {Object.entries(examples).map(([name, value]) => (
              <button key={name} onClick={() => save(name, bytes(value))}>
                <Download />
                {name}
              </button>
            ))}
          </div>
        </details>
      )}
    </>
  )
}
export default function EvidencePackageGuide() {
  const { language, tr, linkTo } = useI18n(),
    t = packageCopy[language],
    r = readbackCopy[language]
  const [input, update] = useState<Selection>({ scenario: 'history' })
  const [complete, publish] = useState<State>()
  const { scenario } = input,
    local = scenario === 'receive' || scenario === 'send'
  const result = complete?.input === input ? complete : undefined
  function pick(next: Scenario) {
    if (scenario !== next) update({ scenario: next })
  }
  useEffect(() => {
    if (pending(input)) return
    let active = true
    void inspectSelection(input)
      .then((value) => {
        if (active) publish({ input, value })
      })
      .catch((error: unknown) => {
        if (active)
          publish({
            input,
            error: error instanceof PackageError ? error : local ? 'invalid' : 'failure',
          })
      })
    return () => {
      active = false
    }
  }, [input, local])
  function field(name: 'agreement' | 'packet' | 'notice' | 'pin') {
    return (
      <label>
        {t[name]}
        <input
          type="file"
          accept={name === 'pin' ? '.sha256,.txt' : '.json'}
          onChange={(event) => update({ ...input, [name]: event.target.files?.[0] })}
        />
      </label>
    )
  }
  return (
    <main className="contract-guide trace-guide rb-guide pkg-guide">
      <div className="demo-mast">
        <img src={logo} alt="" /> SolveEtCalibra <LanguageSwitch />
        <WorkshopLink />
        <a href={linkTo('./?contract=e7&plan=1')}>
          {tr('Nachweiskette prüfen')} <ArrowRight />
        </a>
      </div>
      <div className="contract-intro">
        <div>
          <span>
            {local ? <FileCheck2 /> : <FlaskConical />} E7.2b · {local ? r.local : r.sample}
          </span>
          <h1>{tr('Nachweispaket & Widerruf')}</h1>
          <p>{t.intro}</p>
        </div>
        <span className="rb-open">
          <ShieldCheck />
          {r.open}
        </span>
      </div>
      <div className="contract-layout">
        <div className="rb-side">
          <CasePicker options={t.cases} label={r.examples} scenario={scenario} pick={pick} />
          <div className="card rb-note">
            <h2>{t.cases[scenario][0]}</h2>
            <p>{t.cases[scenario][1]}</p>
          </div>
        </div>
        <section className="card contract-case trace-panel">
          {local && (
            <div className="rb-input" key={scenario}>
              <p>{t.local}</p>
              {field('agreement')}
              {scenario === 'receive' ? (
                <>
                  {field('packet')}
                  <fieldset>
                    <legend>{t.optional}</legend>
                    {field('pin')}
                    {field('notice')}
                  </fieldset>
                </>
              ) : (
                <label>
                  {t.sources}
                  <input
                    multiple
                    type="file"
                    accept=".json"
                    onChange={(event) =>
                      update({ ...input, sources: Array.from(event.target.files ?? []) })
                    }
                  />
                </label>
              )}
            </div>
          )}
          {pending(input) ? (
            <p role="status">{t.wait}</p>
          ) : !result ? (
            <p role="status">{r.checking}</p>
          ) : result.error ? (
            <p role="alert">
              {result.error instanceof PackageError
                ? result.error.issue.code + ' · ' + t.codes[result.error.issue.code]
                : result.error === 'invalid'
                  ? t.invalid
                  : r.failure}
            </p>
          ) : (
            result.value && <Results value={result.value} scenario={scenario} pick={pick} />
          )}
        </section>
      </div>
      <div className="contract-note">
        <a href={linkTo('./?contract=e7&review=1')}>
          {tr('Unabhängige Gegenprüfung')} <ArrowRight />
        </a>
      </div>
      <p className="contract-note">
        <ShieldCheck />
        {t.hint}
      </p>
      <SourceLinks />
    </main>
  )
}
