import { hints as reasons } from './i18n/hints'
import { ActionButton } from './ActionButton'
import { useEffect, useState } from 'react'
import { FileUp, Download } from 'lucide-react'
import { useI18n } from './i18n'
import { describe, request, save, useRead, useWorkspace } from './workspace'
import type { Replies } from './protocol'

export default function PatchPanel({ locked }: { locked: (busy: boolean) => void }) {
  const { tr, errorText, language } = useI18n()
  const { v, user, tip: expected, busy } = useWorkspace()
  const [file, setFile] = useState<File>(),
    [ids, setIds] = useState(''),
    [unsigned, confirm] = useState(false)
  const [loading, setLoading] = useState(false),
    [error, setError] = useState('')
  const [plan, preview] = useState<Replies['preparePatch']>()
  const [saved, setSaved] = useState('')
  const keys = ids.split(/[\s,]+/).filter(Boolean)
  const hints = useRead({ op: 'keys', source: 'assigned', offset: 0, search: keys.at(-1) ?? '' })
  useEffect(
    () => () => {
      if (plan) void request({ op: 'discard', ticket: plan.ticket }).catch(() => {})
    },
    [plan],
  )
  function reset() {
    preview(undefined)
    setSaved('')
    setError('')
    confirm(false)
  }
  async function handle() {
    if (!file || !unsigned || !keys.length) return
    setLoading(true)
    locked(true)
    setError('')
    try {
      if (!plan) {
        preview(await request({ op: 'preparePatch', v, expected, user, file, keys, unsigned }))
      } else {
        const result = await request({
          op: 'patchFile',
          v,
          expected,
          user,
          ticket: plan.ticket,
          source: plan.source,
        })
        save(result.name, result.bytes)
        setSaved(result.name)
      }
    } catch (e) {
      preview(undefined)
      setError(describe(e))
    } finally {
      setLoading(false)
      locked(false)
    }
  }
  return (
    <div className="patch-box stack">
      <p>
        {tr(
          'Nur die gewählten Parameter und betroffenen Satzprüfsummen ändern sich. Das Original bleibt erhalten.',
        )}
      </p>
      <label className="file">
        <FileUp />
        {tr('Originaldatei auswählen')}
        <input
          type="file"
          accept=".hex,.s19,.mot,.s28,.s37,.srec"
          disabled={loading || busy}
          onChange={(e) => {
            reset()
            setFile(e.target.files?.[0])
          }}
        />
      </label>
      <label>
        {tr('Parameter-IDs, durch Komma getrennt')}
        <input
          value={ids}
          disabled={loading || busy}
          onChange={(e) => {
            reset()
            setIds(e.target.value)
          }}
        />
      </label>
      <div className="patch-keys">
        {hints?.items
          .filter((key) => !keys.includes(key))
          .slice(0, 5)
          .map((key) => (
            <button
              key={key}
              disabled={loading || busy}
              onClick={() => {
                const next = [...keys]
                if (ids && !/[\s,]$/.test(ids) && !hints.items.includes(keys.at(-1)!)) next.pop()
                setIds([...next, key].join(', ') + ', ')
                reset()
              }}
            >
              + {key}
            </button>
          ))}
      </div>
      <label
        className="patch-confirm"
        title={
          !file || !keys.length
            ? reasons[!file ? 'file' : 'select'][language === 'de' ? 0 : 1]
            : undefined
        }
      >
        <input
          type="checkbox"
          checked={unsigned}
          disabled={!file || !keys.length || loading || busy}
          onChange={(e) => {
            reset()
            confirm(e.target.checked)
          }}
        />
        {tr(
          'Ich habe geprüft, dass keine Signatur oder zusätzliche Integritätsprüfung den geänderten Bereich abdeckt. Bei Unklarheit abbrechen.',
        )}
      </label>
      {plan && (
        <div className="axis-info" role="status">
          <strong>
            {plan.changed} {tr(plan.changed === 1 ? 'Byte geändert' : 'Bytes geändert')} ·{' '}
            {plan.records} {tr(plan.records === 1 ? 'Datensatz' : 'Datensätze')}
          </strong>
          <small>{tr('Original')} · SHA-256</small>
          <code>{plan.source}</code>
          <small>{tr('Kopie')} · SHA-256</small>
          <code>{plan.hash}</code>
        </div>
      )}
      {error && (
        <div className="notice" role="alert">
          {errorText(error)}
        </div>
      )}
      {saved ? (
        <strong className="ok">{saved}</strong>
      ) : (
        <ActionButton
          why={loading || busy ? 'busy' : !file ? 'file' : !keys.length ? 'select' : 'unsigned'}
          className="primary full"
          disabled={!file || !keys.length || !unsigned || busy || loading}
          onClick={handle}
        >
          {plan && <Download />}
          {loading
            ? tr('Prüfung läuft …')
            : plan
              ? tr('Geprüfte Kopie speichern')
              : tr('Änderungen prüfen')}
        </ActionButton>
      )}
    </div>
  )
}
