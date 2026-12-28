import { useState } from 'react'
import { ArrowLeft, FilePenLine, Play, TextQuote } from 'lucide-react'
import { replayKit, type Kit, type Note } from '../contracts/e7/qualification-kit'
import plan from '../contracts/e7/qualification-plan.json'
import { useI18n } from './i18n'
import { kitCopy } from './i18n/kit'

type Edit = (d: Kit) => Note
const fields = ['title', 'failure', 'detection'] as const
const assessment = ['use', 'limits', 'impact', 'detection', 'method', 'criteria'] as const
type Props = {
  draft: Kit
  sample: Kit
  update: (next: Kit) => void
  cancel: () => void
  review: (doc: Kit) => void
}

export function KitEditor({ draft, sample, update, cancel, review }: Props) {
  const { language } = useI18n()
  const t = kitCopy[language]
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  function field(label: string, get: Edit) {
    return (
      <label key={label}>
        {label}
        <textarea
          value={get(draft)[language]}
          rows={3}
          maxLength={600}
          onChange={(e) => {
            const next = structuredClone(draft)
            get(next)[language] = e.target.value
            update(next)
          }}
        />
      </label>
    )
  }
  function fill() {
    const next = structuredClone(draft)
    const add = (get: Edit) => {
      const n = get(next)
      if (!n.de.trim() && !n.en.trim()) Object.assign(n, get(sample))
    }
    for (const name of assessment) add((d) => d.assessment[name])
    for (const name of ['summary', 'reason'] as const) add((d) => d.change[name])
    for (const i of next.analysis.keys()) for (const k of fields) add((d) => d.analysis[i]![k])
    update(next)
  }
  async function run() {
    setBusy(true)
    setError(false)
    try {
      // A draft always comes from the fixed blank form. Imported documents are read-only.
      const evidence = await replayKit()
      review({
        ...draft,
        change: {
          ...draft.change,
          action: 'retest',
          affected: plan.cases.map((s) => s.requirement),
        },
        evidence,
      })
    } catch {
      setError(true)
      setBusy(false)
    }
  }
  return (
    <fieldset disabled={busy} className="card kit-editor">
      <div className="kit-line">
        <h2>
          <FilePenLine />
          {t.draft}
        </h2>
        <button onClick={cancel}>
          <ArrowLeft />
          {t.cancel}
        </button>
      </div>
      <p>{t.editIntro}</p>
      <div className="kit-actions">
        <button onClick={fill}>
          <TextQuote />
          {t.fill}
        </button>
        <small>{t.fillHint}</small>
      </div>
      <h3>{t.assessment}</h3>
      <div className="kit-fields">
        {assessment.map((k) => field(t.labels[k], (d) => d.assessment[k]))}
      </div>
      <h3>{t.change}</h3>
      <div className="kit-fields">
        {field(t.summary, (d) => d.change.summary)}
        {field(t.reason, (d) => d.change.reason)}
      </div>
      <h3>{t.risks}</h3>
      {plan.cases.map((s, i) => (
        <details key={s.requirement}>
          <summary>
            {s.requirement} · {t.topics[i]}
            <span>
              {
                fields.filter((k) => Object.values(draft.analysis[i]![k]).some((v) => v.trim()))
                  .length
              }
              /3
            </span>
          </summary>
          <div className="kit-edit-row">
            {fields.map((k) => field(t[k], (d) => d.analysis[i]![k]))}
          </div>
        </details>
      ))}
      <p>{t.draftTip}</p>
      {error && <p role="alert">{t.error}</p>}
      <button className="primary" onClick={() => void run()}>
        <Play />
        {busy ? t.running : t.run}
      </button>
    </fieldset>
  )
}
