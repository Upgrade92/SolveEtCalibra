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
import type {
  ImageCheck,
  ImageTrial,
  ImageCapture,
  ImagePlan,
} from '../contracts/e7/image-readback'
import { LanguageSwitch, useI18n } from './i18n'
import { imageCopy, type ImageCopy, type ImageScenario } from './i18n/image-readback'
import { readbackCopy } from './i18n/readback'
import { exampleTrial, localTrial } from './image-readback-files'
import { CasePicker } from './CasePicker'
import { SourceLinks } from './SourceLinks'
import { address } from './protocol'
import { save } from './workspace'
import logo from './mark.svg'
import './contract.css'
import './sequence.css'
import './readback.css'
import './image-readback.css'

type Selection = { scenario: ImageScenario; pin?: File; set?: File[] }
type Demo = { files: ImageTrial; plan: ImagePlan; capture?: ImageCapture }
type Output = { input: Selection; demo?: Demo; report?: ImageCheck; error?: 'invalid' | 'failure' }

// Only public fixtures are shown side by side. Local originals stay with
// the file picker and the worker returns an aggregate, even on failure.
function Example({ demo, t }: { demo: Demo; t: ImageCopy }) {
  const { plan, capture, files } = demo
  const key = 'Torque[4]'
  const expected = plan.cells.find((c) => c.key === key)!
  const actual = capture?.values.find((c) => c.key === key)
  const axes = (c: typeof expected) => c.axes.map((a) => a.value + ' ' + a.unit).join(' · ')
  const rows = [
    ['Revision', plan.revision, capture?.revision],
    [
      t.fields.address,
      address({ addr: expected.address }),
      actual && address({ addr: actual.address }),
    ],
    [t.axisLabel, axes(expected), actual && axes(actual)],
  ]
  return (
    <>
      <div className="imr-caption">
        <h2>{key} · 300 Nm</h2>
        <span>
          {plan.run} · {plan.target} · {plan.imageFormat.toUpperCase()}
        </span>
      </div>
      {capture && (
        <table className="rb-table" aria-label={t.comparison}>
          <thead>
            <tr>
              <th scope="col">{t.fieldLabel}</th>
              <th scope="col">{t.plan}</th>
              <th scope="col">{t.observed}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, original, observation]) => (
              <tr key={label} className={original === observation ? '' : 'rb-diff'}>
                <th scope="row">{label}</th>
                <td>{original}</td>
                <td>{observation ?? t.missing}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <details className="rb-files">
        <summary>{t.sampleFiles} · 7</summary>
        <div className="imr-files">
          {Object.values(files).map((file) => (
            <button
              key={file.name}
              onClick={async () => save(file.name, new Uint8Array(await file.arrayBuffer()))}
            >
              <Download />
              {file.name}
            </button>
          ))}
        </div>
      </details>
    </>
  )
}

function Findings({ report: r, t, demo }: { report: ImageCheck; t: ImageCopy; demo?: Demo }) {
  const issue = r.issue
  const compared = r.ok || r.differences.length > 0
  return (
    <>
      <div role="status" className={'trace-result' + (r.ok ? '' : ' issue')}>
        <h2>
          {r.ok ? <CircleCheck /> : <TriangleAlert />}
          {r.ok ? t.match : t.stop}
        </h2>
        <strong>{compared ? r.checked + ' / ' + r.total + ' ' + t.count : t.none}</strong>
        {issue && (
          <div className="rb-reason">
            <code>
              {issue.code} · {issue.field}
            </code>
            {t.codes[issue.code]}
          </div>
        )}
      </div>
      {r.differences.length > 0 && (
        <dl className="imr-fields">
          {r.differences.map(({ field, count }) => (
            <div key={field}>
              <dt>
                {t.field} · <strong>{t.fields[field]}</strong>
              </dt>
              <dd>
                {t.cells} · {count}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {demo && <Example demo={demo} t={t} />}
      <p className="imr-privacy">{t.privacy}</p>
      <button
        className="rb-download"
        onClick={() =>
          save(
            'SolveEtCalibra-E7.1b.json',
            new TextEncoder().encode(JSON.stringify({ version: 1, ...r }, null, 2) + '\n'),
          )
        }
      >
        <Download />
        {t.report}
      </button>
    </>
  )
}

export default function ImageReadbackGuide() {
  const { language, tr, linkTo } = useI18n(),
    t = imageCopy[language],
    common = readbackCopy[language]
  const [input, choose] = useState<Selection>(() => ({
    scenario: new URLSearchParams(location.search).get('sample') === 'point' ? 'point' : 'clean',
  }))
  const [output, publish] = useState<Output>()
  const current = output?.input === input ? output : undefined
  const { scenario, pin, set } = input
  const local = scenario === 'local'
  const pending = local && (!pin || !set)
  useEffect(() => {
    if (pending) return
    let active = true,
      worker: Worker | undefined
    function fail() {
      if (active) publish({ input, error: 'failure' })
    }
    async function load() {
      const files = scenario === 'local' ? localTrial(pin!, set!) : await exampleTrial(scenario)
      if (!active) return
      if (!files) {
        publish({ input, error: 'invalid' })
        return
      }
      const demo = local
        ? undefined
        : {
            files,
            plan: JSON.parse(await files.plan.text()),
            capture: scenario === 'echo' ? undefined : JSON.parse(await files.capture.text()),
          }
      if (!active) return
      worker = new Worker(new URL('./image-readback.worker.ts', import.meta.url), {
        type: 'module',
      })
      worker.onmessage = ({ data }: MessageEvent<ImageCheck>) => {
        if (active) publish({ input, report: data, demo })
        worker?.terminate()
      }
      worker.onerror = worker.onmessageerror = fail
      worker.postMessage(files)
    }
    void load().catch(fail)
    return () => {
      active = false
      worker?.terminate()
    }
  }, [input, scenario, pin, set, local, pending])
  return (
    <main className="contract-guide trace-guide rb-guide imr-guide">
      <div className="demo-mast">
        <img src={logo} alt="" /> SolveEtCalibra <LanguageSwitch />
        <a href={linkTo('./?contract=e7&readback=1')}>
          {tr('Gegenimport prüfen')} <ArrowRight />
        </a>
      </div>
      <div className="contract-intro">
        <div>
          <span>
            {local ? <FileCheck2 /> : <FlaskConical />} E7.1b ·{' '}
            {local ? common.local : common.sample}
          </span>
          <h1>{tr('Vollabbild abgleichen')}</h1>
          <p>{t.intro}</p>
        </div>
        <span className="rb-open">
          <ShieldCheck />
          {common.open}
        </span>
      </div>
      <div className="contract-layout">
        <div className="rb-side">
          <CasePicker
            options={t.cases}
            label={t.examples}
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
                  aria-describedby="ir-pin"
                  onChange={(e) => choose({ ...input, pin: e.target.files?.[0] })}
                />
              </label>
              <p id="ir-pin">{t.pinNote}</p>
              <label>
                {t.set}
                <input
                  type="file"
                  multiple
                  accept=".json,.a2l,.hex,.s19,.s28,.s37,.srec,.mot,.bin"
                  aria-describedby="ir-set"
                  onChange={(e) =>
                    choose({
                      ...input,
                      set: e.target.files?.length ? Array.from(e.target.files) : undefined,
                    })
                  }
                />
              </label>
              <p id="ir-set">{t.setNote}</p>
            </div>
          )}
          {pending ? (
            <p role="status">{t.waiting}</p>
          ) : current?.error ? (
            <p role="alert">{t[current.error]}</p>
          ) : current?.report ? (
            <Findings report={current.report} demo={current.demo} t={t} />
          ) : (
            <p role="status">{t.busy}</p>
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
