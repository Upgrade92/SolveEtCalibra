import { ActionButton } from './ActionButton'
import { useState } from 'react'
import { Download, ClipboardCheck } from 'lucide-react'
import { useWorkspace, useRead, save, short } from './workspace'
import { useI18n } from './i18n'
import './series.css'

import { benchReasons } from './i18n/series'
export default function BenchPanel() {
  const { tr } = useI18n()
  const { v, tip: expected, user, busy, run, commit, hash, variants } = useWorkspace()
  const state = useRead({ op: 'benchStatus' })
  const [bench, setBench] = useState(''),
    [setup, setSetup] = useState(''),
    [note, setNote] = useState('')
  const [file, setFile] = useState<File>(),
    [digest, setDigest] = useState('')
  if (state === undefined) return null
  const version = (state?.policy.version ?? 0) + 1
  const evidence = state?.receipt
  const xcu = variants[v]!.xcu
  function template() {
    if (!state) return
    const p = state.policy
    const doc = {
      format: 'solve-et-calibra/bench/1',
      id: '',
      xcu,
      revision: hash,
      policy: p.hash,
      bench: p.bench,
      setup: p.setup,
      date: '',
      until: '',
      result: '',
      summary: '',
    }
    save(
      'Bench-' + v + '-' + short(hash) + '.json',
      new TextEncoder().encode(JSON.stringify(doc, null, 2) + '\n'),
    )
  }
  return (
    <div className="bench-box stack">
      <h3>
        <ClipboardCheck />
        {tr('Prüfstandsberichte')}
      </h3>
      {state ? (
        <>
          <div className={state.reason === 'PASS' ? 'info' : 'notice'}>
            {tr(benchReasons[state.reason])}
          </div>
          <small>
            {xcu} · v{state.policy.version} · {state.policy.bench} / {state.policy.setup}
          </small>
          {evidence && (
            <details>
              <summary>
                {evidence.id} · {evidence.result} · {evidence.until}
              </summary>
              <p>{evidence.summary}</p>
              <small>
                {evidence.bench} / {evidence.setup} · {evidence.date} – {evidence.until} UTC
              </small>
              <code>
                {tr('Revision')} · {evidence.revision}
              </code>
              <code>SHA-256 · {evidence.digest}</code>
            </details>
          )}
          <button onClick={template}>
            <Download />
            {tr('Berichtsvorlage speichern')}
          </button>
        </>
      ) : (
        <p>{tr('Für diese xCU besteht keine Berichtspflicht.')}</p>
      )}
      {user === 'authority' && (
        <details className="bench-edit">
          <summary>
            {state ? tr('Berichte und Vorgaben verwalten') : tr('Berichtspflicht einrichten')}
          </summary>
          <div className="stack">
            <label>
              {tr('Begründung der Prüfstelle')}
              <textarea value={note} onChange={(e) => setNote(e.target.value)} />
            </label>
            {state && (
              <>
                <p>
                  {tr(
                    'Ausgefüllte JSON-Vorlage mit Lauf-ID, Datum, Gültigkeit, Ergebnis (pass oder fail) und Zusammenfassung laden. Die Sollprüfsumme separat beziehen.',
                  )}
                </p>
                <label>
                  {tr('Prüfbericht laden')}
                  <input
                    type="file"
                    accept=".json"
                    onChange={(e) => {
                      setFile(e.target.files?.[0])
                      setDigest('')
                    }}
                  />
                </label>
                <label>
                  {tr('Sollprüfsumme (SHA-256)')}
                  <input
                    value={digest}
                    onChange={(e) => setDigest(e.target.value.trim().toLowerCase())}
                  />
                </label>
                <ActionButton
                  why={
                    busy
                      ? 'busy'
                      : !file
                        ? 'file'
                        : !/^[a-f0-9]{64}$/.test(digest)
                          ? 'digest'
                          : 'note'
                  }
                  className="primary"
                  disabled={!file || !note.trim() || busy || !/^[a-f0-9]{64}$/.test(digest)}
                  onClick={() =>
                    file && run({ op: 'attachBench', v, expected, note, user, file, digest })
                  }
                >
                  {tr('Bericht binden')}
                </ActionButton>
                {evidence && !evidence.revoked && (
                  <ActionButton
                    why={busy ? 'busy' : 'note'}
                    disabled={busy || !note.trim()}
                    onClick={() => commit({ kind: 'revokeBench', id: evidence.id, v }, note)}
                  >
                    {tr('Bericht widerrufen')} · {evidence.id}
                  </ActionButton>
                )}
              </>
            )}
            <div className="line" />
            <strong>
              {tr('Prüfvorgabe')} · {xcu} · v{version}
            </strong>
            <p>
              {tr(
                'Gilt sofort für alle Varianten dieser xCU. Neue Freigaben und Bündelungen benötigen einen gültigen Bericht für die aktuelle Vorgabe.',
              )}
            </p>
            <label>
              {tr('Prüfstand-ID')}
              <input
                value={bench}
                placeholder={state?.policy.bench}
                onChange={(e) => setBench(e.target.value)}
              />
            </label>
            <label>
              {tr('Messkonfiguration')}
              <input
                value={setup}
                placeholder={state?.policy.setup}
                onChange={(e) => setSetup(e.target.value)}
              />
            </label>
            <ActionButton
              why={busy ? 'busy' : !bench || !setup ? 'setup' : 'note'}
              disabled={busy || !bench || !setup || !note.trim()}
              onClick={() => commit({ kind: 'benchPolicy', v, version, bench, setup }, note)}
            >
              {tr('Prüfvorgabe aktivieren')}
            </ActionButton>
          </div>
        </details>
      )}
    </div>
  )
}
