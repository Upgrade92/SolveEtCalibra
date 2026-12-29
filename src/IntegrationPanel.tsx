import { ActionButton } from './ActionButton'
import { useState } from 'react'
import { CheckCircle2, CircleAlert, Download, FileUp, ListChecks } from 'lucide-react'
import { canonical, sha } from './core'
import { check } from './image'
import {
  observationsSchema,
  policySchema,
  validateModel,
  type Policy,
  type Observations,
  type IntegrationDecision,
} from './integrationRules'
import { useI18n } from './i18n'
import { reasons } from './i18n/integration'
import { save, short, useWorkspace } from './workspace'
import sample from '../examples/e3/orion-model.json'
import legacyBlocked from '../examples/e3/orion-blocked.json'
import legacyAllowed from '../examples/e3/orion-pass.json'
import workshopBlocked from '../examples/e3/workshop-blocked.json'
import workshopAllowed from '../examples/e3/workshop-pass.json'

function download(name: string, data: unknown) {
  save(name + '.json', new TextEncoder().encode(JSON.stringify(data, null, 2) + '\n'))
}

function LocalFile<T>({
  title,
  read,
  accept,
}: {
  title: string
  read: (value: unknown) => Promise<T>
  accept: (data: T | undefined) => void
}) {
  const { tr, errorText } = useI18n()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { busy } = useWorkspace()
  async function load(file: File) {
    accept(undefined)
    setLoading(true)
    setError('')
    try {
      check(file.size <= 1024 * 1024, 'SIZE')
      const text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
      accept(await read(JSON.parse(text)))
    } catch (e) {
      const code = e instanceof Error ? e.message : ''
      setError(code.startsWith('INTEGRATION_') || code === 'SIZE' ? code : 'FORMAT')
    } finally {
      setLoading(false)
    }
  }
  return (
    <div>
      <label className="vh-upload">
        <FileUp />
        {loading ? tr('Datei wird geprüft …') : title}
        <input
          type="file"
          accept=".json"
          aria-label={title}
          disabled={loading || busy}
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) void load(file)
          }}
        />
      </label>
      {error && (
        <p role="alert" className="vh-error">
          {errorText(error)}
        </p>
      )}
    </div>
  )
}

function Model({ policy }: { policy: Policy }) {
  const { tr } = useI18n()
  const { model, sha256 } = policy
  return (
    <div className="integration-model">
      <strong>
        {model.id} · v{model.version}
      </strong>
      <small>{tr('Familie · Typ · Markt')}</small>
      <p>
        {model.family} · {model.vehicleType} · {model.market}
      </p>
      <small>
        {model.validFrom} – {model.validUntil} UTC
      </small>
      <code>SHA-256 · {sha256}</code>
      {model.slots.map((slot) => (
        <details key={slot.xcu}>
          <summary>
            {slot.xcu} · {slot.required ? tr('Pflicht') : tr('Optional')}
          </summary>
          {slot.choices.map((c) => (
            <div key={c.software}>
              <strong>
                {c.hardware} · {c.software}
              </strong>{' '}
              · RXSWIN {c.rxswin}
              <code>{c.sha256}</code>
            </div>
          ))}
        </details>
      ))}
      {model.rules.map((rule) => (
        <p key={rule.id}>
          <strong>{rule.id}</strong> · {rule.when.xcu} / {rule.when.software}{' '}
          {rule.kind === 'requires' ? tr('setzt voraus') : tr('schließt aus')} {rule.target.xcu} /{' '}
          {rule.target.software}
        </p>
      ))}
      <button onClick={() => download(model.id + '-v' + model.version, policy)}>
        <Download />
        {tr('Modell herunterladen')}
      </button>
    </div>
  )
}

function Activation({ current }: { current: Policy | null }) {
  const { tr } = useI18n()
  const { commit, busy } = useWorkspace()
  const [policy, setPolicy] = useState<Policy>()
  const [note, setNote] = useState('')
  return (
    <div className="stack">
      <LocalFile
        title={tr('Modell laden')}
        read={async (value) => {
          const candidate = policySchema.parse(value)
          check((await sha(canonical(candidate.model))) === candidate.sha256, 'INTEGRATION_HASH')
          validateModel(candidate.model, current?.model)
          return candidate
        }}
        accept={setPolicy}
      />
      {policy && (
        <>
          <Model policy={policy} />
          <p>
            {tr(
              'Dieses Modell gilt für alle künftigen Bündelungen im Projekt. Ein Wechsel erfordert eine höhere Version für dasselbe Ziel. Frühere Nachweise bleiben erhalten.',
            )}
          </p>
          <label>
            {tr('Modellwechsel begründen')}
            <textarea
              value={note}
              rows={2}
              maxLength={2000}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
          <ActionButton
            why={busy ? 'busy' : 'note'}
            className="primary"
            disabled={busy || !note.trim()}
            onClick={() => commit({ kind: 'integration', policy }, note)}
          >
            {tr('Modell aktivieren')}
          </ActionButton>
        </>
      )}
    </div>
  )
}

export function IntegrationResult({
  decision,
  before,
}: {
  decision: IntegrationDecision
  before?: IntegrationDecision | null
}) {
  const { tr } = useI18n()
  const failures = decision.checks.filter((c) => c.reason !== 'OK')
  const previous = new Map(before?.units.map((unit) => [unit.xcu, unit.actual?.rxswin]))
  return (
    <div className="integration-result">
      <div className={'vh-status ' + (decision.passed ? 'ok' : 'warn')} role="status">
        {decision.passed ? <CheckCircle2 /> : <CircleAlert />}
        <div>
          <strong>
            {decision.passed
              ? tr('Integrationsprüfung bestanden')
              : tr('Integrationsprüfung gesperrt')}
          </strong>
          <small>
            {decision.id} · v{decision.version} · {decision.day} UTC
          </small>
          {failures.map((c, i) => (
            <p key={i}>
              <b>
                {c.rule} {c.xcu}
              </b>{' '}
              · {tr(reasons[c.reason])}
            </p>
          ))}
        </div>
      </div>
      <details>
        <summary>
          {tr('Prüfprotokoll')} · {decision.checks.length}
        </summary>
        {before && (
          <p>
            {tr('Referenz')} · {before.id} · v{before.version}
            <code>{before.modelSha256}</code>
          </p>
        )}
        <strong>
          {decision.family} · {decision.vehicleType} · {decision.market}
        </strong>
        <code>SHA-256 · {decision.modelSha256}</code>
        {decision.units.map(({ xcu, actual, revision }) => (
          <div key={xcu}>
            <strong>{xcu}</strong> · <code title={revision}>{short(revision)}</code>
            {actual && (
              <>
                <p>
                  {actual.hardware} · {actual.software} · RXSWIN{' '}
                  {previous.has(xcu) ? previous.get(xcu) + ' → ' : ''}
                  {actual.rxswin}
                </p>
                <code>{actual.sha256}</code>
              </>
            )}
          </div>
        ))}
        {decision.checks.map((c, i) => (
          <p key={i}>
            <b>
              {c.rule} {c.xcu}
            </b>{' '}
            · {tr(reasons[c.reason])}
          </p>
        ))}
      </details>
    </div>
  )
}

export function IntegrationPanel({
  policy,
  observed,
  observe,
  selection,
}: {
  policy: Policy | null
  observed?: Observations
  observe: (data?: Observations) => void
  selection: string[]
}) {
  const { tr } = useI18n()
  const { user, variants } = useWorkspace()
  // Both generations have fixed receipts. Never manufacture evidence for a modified revision.
  const legacy = variants.Basis?.head === legacyAllowed.units[0]!.revision
  const allowed = legacy ? legacyAllowed : workshopAllowed
  const blocked = legacy ? legacyBlocked : workshopBlocked
  function template() {
    if (!policy) return
    const { family, vehicleType, market } = policy.model
    const units = selection.map((v) => ({
      xcu: variants[v]!.xcu,
      revision: variants[v]!.head,
      hardware: '',
      software: '',
      sha256: '',
      rxswin: '',
    }))
    download('integration-' + policy.model.id, {
      family,
      vehicleType,
      market,
      modelSha256: policy.sha256,
      units,
    })
  }
  return (
    <details className="card integration-panel" open={!!policy}>
      <summary>
        <ListChecks />
        {tr('Integrationsregeln')}
        <span className="pill">
          {policy ? policy.model.id + ' · v' + policy.model.version : tr('Kein Modell aktiv')}
        </span>
      </summary>
      <div className="vh-grid">
        <div className="stack">
          {policy ? (
            <Model policy={policy} />
          ) : (
            <p>
              {tr(
                'Hier gelten die bisherigen Freigabe- und Referenzprüfungen. Für eine Prüfung von Hardware, Software und RXSWIN muss die Prüfstelle ein Modell aktivieren.',
              )}
            </p>
          )}
          <details>
            <summary>{tr('Synthetische Beispieldateien für Orion GT')}</summary>
            <p>
              {tr(
                'Nur an einer frischen Projektkopie ausprobieren. Zuerst Basis prüfen und freigeben. Als Prüfstelle das Modell aktivieren und als Kalibrierpilot Basis und Getriebe wählen. Vergleiche dann beide Istbelege.',
              )}
            </p>
            <div className="vh-line">
              <button onClick={() => download('orion-model', sample)}>
                {tr('Beispielmodell')}
              </button>
              <button onClick={() => download('orion-blocked', blocked)}>
                {tr('Unzulässiges Paar')}
              </button>
              <button onClick={() => download('orion-pass', allowed)}>
                {tr('Zulässiges Paar')}
              </button>
            </div>
          </details>
        </div>
        {user === 'authority' ? (
          <Activation current={policy} />
        ) : (
          policy && (
            <div className="stack">
              <strong>{tr('Istbeleg')}</strong>
              <p>
                {tr(
                  'Istbeleg für die gewählten Revisionen laden. Die SHA-256-Werte bezeichnen Softwareartefakte. Die Werkstatt liest keine Fahrzeughardware aus.',
                )}
              </p>
              <ActionButton why={'selection'} disabled={!selection.length} onClick={template}>
                <Download />
                {tr('Istvorlage für Auswahl')}
              </ActionButton>
              <LocalFile
                title={tr('Istbeleg laden')}
                read={async (value) => observationsSchema.parse(value)}
                accept={observe}
              />
              {observed && (
                <>
                  <p>
                    {observed.family} · {observed.vehicleType} · {observed.market} ·{' '}
                    {observed.units.length} xCUs
                  </p>
                  <button onClick={() => observe(undefined)}>{tr('Istbeleg entfernen')}</button>
                </>
              )}
            </div>
          )
        )}
      </div>
    </details>
  )
}
