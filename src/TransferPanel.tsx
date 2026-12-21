import { useRef, useState, useEffect } from 'react'
import { Download, FileUp, ShieldCheck } from 'lucide-react'
import { Dialog, Note, describe, request, useWorkspace, usePages } from './workspace'
import type { ImportResult, Output, Transfer, SchemaAction } from './protocol'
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
function save(name: string, bytes: Uint8Array<ArrayBuffer>) {
  const a = document.createElement('a'),
    url = URL.createObjectURL(new Blob([bytes], { type: 'application/octet-stream' }))
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
function Changes({ ticket }: { ticket: number }) {
  const { items, total, more } = usePages({ op: 'changes', ticket }, 'Weitere Schemaänderungen')
  return (
    <>
      <p>{total ?? '…'} Schemaänderungen</p>
      <pre>{items.map(([kind, key]) => kind + ' · ' + key).join('\n')}</pre>
      {more}
    </>
  )
}
function discard(ticket: number | undefined) {
  if (ticket !== undefined) void request({ op: 'discard', ticket }).catch(() => {})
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
  const { tip: expected, released, v, run, busy, user, go } = useWorkspace()
  const [data, setData] = useState<Exclude<ImportResult, { kind: 'modules' }>>(),
    [file, setFile] = useState<File>(),
    [err, setErr] = useState(''),
    [note, setNote] = useState(''),
    [exported, setExport] = useState<Omit<Transfer, 'bytes'>>()
  const [action, setAction] = useState<SchemaAction>('add'),
    [xcu, setXcu] = useState('ECU_02'),
    [id, setId] = useState('Neu'),
    [name, setName] = useState('Mein Projekt'),
    [ok, setOk] = useState(false),
    [loading, setLoading] = useState(false)
  const [modules, setModules] = useState<string[]>([]),
    [selected, setSelected] = useState('')
  const seq = useRef(0),
    pendingTicket = useRef<number | undefined>(undefined)
  useEffect(
    () => () => {
      seq.current++
      discard(pendingTicket.current)
    },
    [],
  )
  const parse = async (f?: File, module = '') => {
    setSelected(module)
    if (!module) setModules([])
    const cur = ++seq.current
    discard(pendingTicket.current)
    pendingTicket.current = undefined
    clear()
    setErr('')
    setData(undefined)
    setOk(false)
    setFile(f)
    setLoading(!!f)
    if (!f) return
    try {
      const parsed = await request({ op: 'import', file: f, v, module, expected })
      if (cur === seq.current) {
        if (parsed.kind === 'modules') setModules(parsed.modules)
        else {
          pendingTicket.current = parsed.ticket
          setData(parsed)
        }
        if (module) setXcu(module)
      } else discard(parsed.ticket)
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
      const output = await request({ op: 'export', format, v, expected })
      save(output.name, output.bytes)
      setExport({ name: output.name, hash: output.hash })
    } catch (e) {
      setErr(describe(e))
    } finally {
      setLoading(false)
    }
  }
  const snapshot = data?.kind === 'snapshot'
  const replace = snapshot || (data?.kind === 'schema' && action === 'new')
  async function apply() {
    if (!data) return
    const done = await run({
      op: 'confirm',
      ticket: data.ticket,
      v,
      expected,
      user,
      note,
      xcu,
      id,
      name,
      replace: ok,
      action: snapshot ? 'restore' : data.kind === 'schema' ? action : 'write',
    })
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
          {!released && (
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
                {data.kind === 'snapshot'
                  ? data.snapshot + ' · ' + data.count + ' Ereignisse'
                  : data.count + ' Parameter eingelesen'}
              </div>
              {data.kind === 'schema' && (
                <>
                  <label>
                    Schema verwenden
                    <select
                      value={action}
                      onChange={(e) => {
                        setAction(e.target.value as SchemaAction)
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
                    <Changes key={data.ticket} ticket={data.ticket} />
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
              {!snapshot && <Note value={note} change={setNote} />}
              <button
                className="primary"
                onClick={apply}
                disabled={busy || (replace && !ok) || (!snapshot && !note.trim())}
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
