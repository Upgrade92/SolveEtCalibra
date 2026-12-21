import { useRef, useState } from 'react'
import { Download, FileUp, ShieldCheck } from 'lucide-react'
import { head, tip } from './core'
import { Dialog, Note, describe, request, useWorkspace } from './workspace'
import type { ImportResult, Output, Transfer } from './protocol'
const types: Record<Output, string> = {
  json: 'Projekt als JSON',
  sqlite: 'Projekt als SQLite',
  a2l: 'ASAM A2L',
  hex: 'Intel HEX',
  s19: 'Motorola S19',
  audit: 'Audit als JSON',
  csv: 'Audit als CSV',
  md: 'Audit als Markdown',
}
function save(name: string, bytes: Uint8Array) {
  const a = document.createElement('a'),
    url = URL.createObjectURL(
      new Blob([Uint8Array.from(bytes)], { type: 'application/octet-stream' }),
    )
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
export function TransferPanel({
  mode,
  error,
  clear,
}: {
  mode: 'Import' | 'Export'
  error: string
  clear: () => void
}) {
  const { p, v, run, commit, busy, user, go } = useWorkspace()
  const [data, setData] = useState<ImportResult>(),
    [file, setFile] = useState<File>(),
    [err, setErr] = useState(''),
    [note, setNote] = useState(''),
    [exported, setExport] = useState<Transfer>()
  const [action, setAction] = useState('add'),
    [xcu, setXcu] = useState('ECU_02'),
    [id, setId] = useState('Neu'),
    [name, setName] = useState('Mein Projekt'),
    [ok, setOk] = useState(false),
    [loading, setLoading] = useState(false)
  const [modules, setModules] = useState<string[]>([]),
    [selected, setSelected] = useState('')
  const seq = useRef(0)
  const parse = async (f?: File, module = '') => {
    setSelected(module)
    if (!module) setModules([])
    const cur = ++seq.current
    clear()
    setErr('')
    setData(undefined)
    setOk(false)
    setFile(f)
    if (!f) return
    setLoading(true)
    try {
      const parsed = await request<ImportResult>({ op: 'import', file: f, v, module })
      if (cur === seq.current) {
        if (parsed.modules) setModules(parsed.modules)
        else setData(parsed)
        if (module) setXcu(module)
      }
    } catch (e) {
      if (cur === seq.current) setErr(describe(e))
    } finally {
      if (cur === seq.current) setLoading(false)
    }
  }
  async function download(format: Output) {
    setLoading(true)
    setErr('')
    clear()
    try {
      const output = await request<Transfer>({ op: 'export', format, v })
      save(output.name, output.bytes)
      setExport(output)
    } catch (e) {
      setErr(describe(e))
    } finally {
      setLoading(false)
    }
  }
  const replace = !!data?.snapshot || (!!data?.source && action === 'new')
  async function apply() {
    if (!file || !data) return
    let done = false
    if (data.snapshot) done = await run({ op: 'restore', file, expected: tip(p) })
    else if (data.source) {
      if (action === 'new')
        done = await run({
          op: 'reset',
          source: data.source,
          name,
          xcu,
          v: id,
          user,
          note,
          expected: tip(p),
        })
      else
        done = await commit(
          action === 'add'
            ? { kind: 'create', source: data.source, xcu, v: id }
            : { kind: 'migrate', v, source: data.source },
          note,
        )
    } else if (data.patch) done = await commit({ kind: 'write', v, patch: data.patch }, note)
    if (done) go('Kalibrierdaten')
  }
  return (
    <Dialog title={mode + ' · ' + v}>
      {mode === 'Export' ? (
        <>
          <p>
            Projektdateien enthalten die gesamte Historie. HEX und S19 exportieren die aktuellen
            Parameterwerte ohne sonstige Firmwarebereiche.
          </p>
          {!p.released.includes(head(p, v).hash) && (
            <div className="notice">Arbeitsstand ohne Freigabe. Kein Einsatz am Fahrzeug.</div>
          )}
          <div className="formats">
            {(Object.keys(types) as Output[]).map((f) => (
              <button key={f} onClick={() => download(f)} disabled={loading || busy}>
                <Download />
                {types[f]}
              </button>
            ))}
          </div>
          {exported && (
            <div className="history">
              <h3>
                <ShieldCheck />
                SHA-256
              </h3>
              <small>{exported.name}</small>
              <code>{exported.hash}</code>
              <button
                onClick={() =>
                  save(
                    exported.name + '.sha256',
                    new TextEncoder().encode(exported.hash + '  ' + exported.name + '\n'),
                  )
                }
              >
                Prüfsumme speichern
              </button>
            </div>
          )}
          <small>
            PDF über Audit-Log und Druckansicht erstellen. Prüfsumme getrennt aufbewahren.
          </small>
        </>
      ) : (
        <>
          <p>
            A2L definiert die Struktur. HEX, S19 und MOT werden gegen das aktive Schema geprüft.
            JSON und SQLite stellen ein ganzes Projekt wieder her.
          </p>
          <label className="file">
            <FileUp />
            Lokale Datei auswählen
            <input
              type="file"
              accept=".a2l,.hex,.s19,.mot,.s28,.s37,.srec,.json,.sqlite"
              onChange={(e) => parse(e.target.files?.[0])}
            />
          </label>
          {modules.length > 1 && (
            <>
              <label>
                A2L-Modul
                <select value={selected} onChange={(e) => parse(file, e.target.value)}>
                  <option value="">Modul auswählen</option>
                  {modules.map((name) => (
                    <option key={name}>{name}</option>
                  ))}
                </select>
              </label>
              <small>Nur das gewählte Modul und der Projektrahmen werden übernommen.</small>
            </>
          )}
          {loading && <p>Datei wird geprüft …</p>}
          {data && (
            <>
              <div className="info">
                <ShieldCheck />
                {data.snapshot
                  ? data.snapshot + ' · ' + data.count + ' Ereignisse'
                  : data.count + ' Parameter eingelesen'}
              </div>
              {data.source && (
                <>
                  <label>
                    Schema verwenden
                    <select
                      value={action}
                      onChange={(e) => {
                        setAction(e.target.value)
                        setOk(false)
                      }}
                    >
                      <option value="add">Neue xCU-Variante hinzufügen</option>
                      <option value="migrate">Aktive Variante migrieren</option>
                      <option value="new" disabled={user !== 'admin'}>
                        Neues Projekt (Administrator)
                      </option>
                    </select>
                  </label>
                  {action === 'new' && (
                    <label>
                      Projektname
                      <input value={name} onChange={(e) => setName(e.target.value)} />
                    </label>
                  )}
                  {action !== 'migrate' ? (
                    <div className="columns">
                      <label>
                        xCU
                        <input value={xcu} onChange={(e) => setXcu(e.target.value)} />
                      </label>
                      <label>
                        Variante
                        <input value={id} onChange={(e) => setId(e.target.value)} />
                      </label>
                    </div>
                  ) : (
                    <pre>{JSON.stringify(data.changes, null, 2)}</pre>
                  )}
                </>
              )}
              {replace && (
                <label className="notice">
                  <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} />
                  Aktuelles Projekt einschließlich Verlauf ersetzen. Ich habe benötigte Daten
                  gesichert.
                </label>
              )}
              {!data.snapshot && <Note value={note} change={setNote} />}
              <button
                className="primary"
                onClick={apply}
                disabled={busy || (replace && !ok) || (!data.snapshot && !note.trim())}
              >
                Import übernehmen
              </button>
            </>
          )}
        </>
      )}
      {(error || err) && (
        <div className="notice" role="alert">
          {err || error}
        </div>
      )}
    </Dialog>
  )
}
