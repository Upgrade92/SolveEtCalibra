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
import type { CorpusCheck } from '../contracts/e7/readback-corpus'
import { LanguageSwitch, useI18n } from './i18n'
import { corpusCopy, type CorpusScenario } from './i18n/readback-corpus'
import { imageCopy } from './i18n/image-readback'
import { readbackCopy } from './i18n/readback'
import { exampleCorpus, type CorpusSelection } from './readback-corpus-files'
import { CasePicker } from './CasePicker'
import { SourceLinks } from './SourceLinks'
import { save } from './workspace'
import logo from './mark.svg'
import './contract.css'
import './sequence.css'
import './readback.css'
import './image-readback.css'
import './readback-corpus.css'

type Selection = { scenario: CorpusScenario } & Partial<CorpusSelection>
type Output = { input: Selection; demo?: CorpusSelection; report?: CorpusCheck }

function Findings({ report: r, demo }: { report: CorpusCheck; demo?: CorpusSelection }) {
  const { language, tr, linkTo } = useI18n()
  const t = corpusCopy[language],
    common = imageCopy[language]
  const issue = r.issue
  return (
    <>
      <div role="status" className={'trace-result' + (r.ok ? '' : ' issue')}>
        <h2>
          {r.ok ? <CircleCheck /> : <TriangleAlert />}
          {r.ok ? t.success : t.stop}
        </h2>
        {r.required > 0 && (
          <strong>
            {r.passed} / {r.required} {t.runs} · {r.checked} / {r.total} {t.cells}
          </strong>
        )}
        {issue && (
          <div className="rb-reason">
            <code>
              {[
                issue.position && t.slot + ' ' + issue.position,
                issue.code,
                issue.reason,
                issue.field,
              ]
                .filter(Boolean)
                .join(' · ')}
            </code>
            {t.codes[issue.code]}
          </div>
        )}
      </div>
      {r.runs.length > 0 && (
        <>
          <div className="imr-caption">
            <h2>{t.details}</h2>
            {demo && <span>RC-31 · LAB 2.0.0 · Unified-1</span>}
          </div>
          <ol className="corpus-runs" aria-label={t.details}>
            {r.runs.map((row) => (
              <li key={row.position} className={row.ok ? '' : 'failed'}>
                <div className="corpus-line">
                  <strong>
                    {String(row.position).padStart(2, '0')} ·{' '}
                    {demo ? t.headings[row.position - 1] : row.profile}
                  </strong>
                  <span>
                    {row.ok ? <CircleCheck /> : <TriangleAlert />}
                    {row.checked} / {row.total}
                  </span>
                </div>
                <div className="corpus-meter" aria-hidden="true">
                  <div style={{ width: (100 * row.checked) / row.total + '%' }} />
                </div>
                <div className="corpus-line">
                  {demo && <span>{row.profile}</span>}
                  {row.issue ? (
                    <span>
                      <code>
                        {[row.issue.code, row.issue.reason, row.issue.field]
                          .filter(Boolean)
                          .join(' · ')}
                      </code>
                      {row.issue.code !== issue?.code && ' · ' + t.codes[row.issue.code]}
                    </span>
                  ) : (
                    <span>{t.agreement}</span>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </>
      )}
      {demo && (
        <details className="rb-files">
          <summary>{common.sampleFiles}</summary>
          <p>{t.filesNote}</p>
          <div className="imr-files">
            {[demo.pin, ...demo.files].map((f) => (
              <button
                key={f.name}
                onClick={async () => save(f.name, new Uint8Array(await f.arrayBuffer()))}
              >
                <Download />
                {f.name}
              </button>
            ))}
          </div>
        </details>
      )}
      <p className="imr-privacy">{t.privacy}</p>
      <button
        className="rb-download"
        onClick={() =>
          save(
            'SolveEtCalibra-E7.1c.json',
            new TextEncoder().encode(JSON.stringify({ version: 1, ...r }, null, 2) + '\n'),
          )
        }
      >
        <Download />
        {common.report}
      </button>
      <div className="corpus-links">
        <a href={linkTo('./?contract=e7&readback=1')}>
          {tr('Gegenimport prüfen')} <ArrowRight />
        </a>
        <a href={linkTo('./?contract=e7&imageReadback=1')}>
          {tr('Vollabbild abgleichen')} <ArrowRight />
        </a>
      </div>
    </>
  )
}

export default function ReadbackCorpusGuide() {
  const { language, tr, linkTo } = useI18n()
  const t = corpusCopy[language],
    common = imageCopy[language],
    context = readbackCopy[language]
  const [input, choose] = useState<Selection>({ scenario: 'clean' })
  const [output, publish] = useState<Output>()
  const current = output?.input === input ? output : undefined
  const { scenario, pin, files } = input
  const local = scenario === 'local'
  const pending = local && (!pin || !files)
  useEffect(() => {
    if (pending) return
    let active = true,
      worker: Worker | undefined
    function fail() {
      if (active) publish({ input })
      worker?.terminate()
    }
    async function load() {
      const selection =
        scenario === 'local' ? { pin: pin!, files: files! } : await exampleCorpus(scenario)
      if (!active) return
      worker = new Worker(new URL('./readback-corpus.worker.ts', import.meta.url), {
        type: 'module',
      })
      worker.onmessage = ({ data }: MessageEvent<CorpusCheck>) => {
        if (active) publish({ input, report: data, demo: local ? undefined : selection })
        worker?.terminate()
      }
      worker.onerror = worker.onmessageerror = fail
      worker.postMessage(selection)
    }
    void load().catch(fail)
    return () => {
      active = false
      worker?.terminate()
    }
  }, [input, pending, pin, files, local, scenario])
  return (
    <main className="contract-guide trace-guide rb-guide imr-guide">
      <div className="demo-mast">
        <img src={logo} alt="" /> SolveEtCalibra <LanguageSwitch />
        <a href={linkTo('./')}>
          {tr('Arbeitsplatz')} <ArrowRight />
        </a>
      </div>
      <div className="contract-intro">
        <div>
          <span>
            {local ? <FileCheck2 /> : <FlaskConical />} E7.1c ·{' '}
            {local ? context.local : context.sample}
          </span>
          <h1>{tr('Rücklesungen bündeln')}</h1>
          <p>{t.intro}</p>
        </div>
        <span className="rb-open">
          <ShieldCheck />
          {context.open}
        </span>
      </div>
      <div className="contract-layout">
        <div className="rb-side">
          <CasePicker
            options={t.cases}
            label={common.examples}
            scenario={scenario}
            pick={(next) => {
              if (next !== scenario) choose({ scenario: next })
            }}
          />
          <div className="card rb-note">
            <h2>{t.cases[scenario][0]}</h2>
            <p>{t.cases[scenario][1]}</p>
          </div>
        </div>
        <section className="card contract-case trace-panel">
          {local && (
            <div className="rb-input">
              <label>
                {t.pin}
                <input
                  type="file"
                  accept=".sha256,.txt"
                  aria-describedby="rc-pin"
                  onChange={(e) => choose({ ...input, pin: e.target.files?.[0] })}
                />
              </label>
              <p id="rc-pin">{t.pinNote}</p>
              <label>
                {t.files}
                <input
                  type="file"
                  multiple
                  accept=".json,.cdfx,.a2l,.hex,.s19,.s28,.s37,.srec,.mot,.bin"
                  aria-describedby="rc-files"
                  onChange={(e) =>
                    choose({
                      ...input,
                      files: e.target.files?.length ? Array.from(e.target.files) : undefined,
                    })
                  }
                />
              </label>
              <p id="rc-files">
                {t.filesNote} {t.sources}
              </p>
            </div>
          )}
          {pending ? (
            <p role="status">{common.waiting}</p>
          ) : !current ? (
            <p role="status">{common.busy}</p>
          ) : current.report ? (
            <Findings report={current.report} demo={current.demo} />
          ) : (
            <p role="alert">{common.failure}</p>
          )}
        </section>
      </div>
      <p className="contract-note">
        <ShieldCheck />
        {context.hint}
      </p>
      <SourceLinks />
    </main>
  )
}
