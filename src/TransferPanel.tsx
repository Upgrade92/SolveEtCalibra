import { CompatibilityPanel } from './CompatibilityPanel'
import { ActionButton } from './ActionButton'
import { localFiles, IncludeOptions, Sources, type Selection } from './A2LFiles'
import { FormulaExamples, FormulaPreview } from './FormulaPreview'
import { LayoutPreview, CurveExamples } from './LayoutPreview'
import { maxFiles } from './a2l-includes'
import maskExample from '../examples/a2l-mask/flags.a2l?raw'
import maskValues from '../examples/a2l-mask/flags.hex?raw'
import stdExample from '../examples/a2l-std/torque.a2l?raw'
import stdValues from '../examples/a2l-std/torque.hex?raw'
import { useI18n, type Message } from './i18n'
import { lazy, Suspense, useRef, useState, useEffect } from 'react'
import { Download, FileUp, FileSearch, ShieldCheck } from 'lucide-react'
import { Dialog, Note, describe, request, useWorkspace, usePages, save } from './workspace'
import { Destination, LocalLabel } from './ProjectPanel'
import type { ProjectEntry } from './projects'
import type { ImportResult, Output, Transfer, SchemaAction } from './protocol'
const examples = [
  {
    id: 'DirectMap',
    kind: 'STD_AXIS',
    title: 'Eingebettete Achsen',
    hint: 'Erst die Struktur als neue Variante übernehmen, danach hier die Werte prüfen. Beide Schritte benötigen einen Kommentar.',
    base: 'torque',
    source: stdExample,
    values: stdValues,
  },
  {
    id: 'BitFields',
    kind: 'BIT_MASK',
    title: 'Gemeinsames Speicherwort',
    hint: 'Lüfter und Heizstufe teilen sich zwei Bytes. Erst die Struktur als neue Variante übernehmen, danach die Werte prüfen.',
    base: 'flags',
    source: maskExample,
    values: maskValues,
  },
] as const
const samples = [
  ['bench.a2l', new URL('../examples/e4/bench.a2l', import.meta.url).href],
  ['values.hex', new URL('../examples/e4/values.hex', import.meta.url).href],
  ['bench.hex', new URL('../examples/e4/bench.hex', import.meta.url).href],
  ['bench.s19', new URL('../examples/e4/bench.s19', import.meta.url).href],
] as const
const PartialImagePanel = lazy(() => import('./PartialImagePanel'))
const PatchPanel = lazy(() => import('./PatchPanel'))
const types: Record<Output, Message> = {
  json: 'Projekt als JSON',
  sqlite: 'Projekt als SQLite',
  a2l: 'ASAM A2L',
  hex: 'Intel HEX',
  s19: 'Motorola S19',
  audit: 'Audit als JSON',
  csv: 'Audit als CSV',
  md: 'Audit als Markdown',
  cdfx: 'CDFX · Profil 1',
}
function Changes({ ticket }: { ticket: number }) {
  const { tr } = useI18n()

  const { items, total, more } = usePages({ op: 'changes', ticket }, tr('Weitere Schemaänderungen'))
  return (
    <>
      <p>
        {total ?? '…'} {tr('Schemaänderungen')}
      </p>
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
  separate,
  error,
  clear,
}: {
  mode: 'Import' | 'Export'
  separate: boolean
  error: string
  clear: () => void
}) {
  const { tr, errorText, named, projectName } = useI18n()

  const {
    tip: expected,
    released,
    v,
    run,
    busy,
    user,
    go,
    project,
    name: journal,
    software,
  } = useWorkspace()
  const [data, setData] = useState<Exclude<ImportResult, { kind: 'modules' }>>(),
    [file, setFile] = useState<Selection>(),
    [folder, setFolder] = useState(false),
    [err, setErr] = useState(''),
    [note, setNote] = useState(''),
    [exported, setExport] = useState<Omit<Transfer, 'bytes'>>()
  const [created, setCreated] = useState<ProjectEntry>(),
    [saving, setSaving] = useState(false)
  const [action, setAction] = useState<SchemaAction>(separate ? 'new' : 'add'),
    [overwrite, setOverwrite] = useState(false),
    [xcu, setXcu] = useState('ECU_02'),
    [id, setId] = useState('Neu'),
    [name, setName] = useState(''),
    [ok, setOk] = useState(false),
    [loading, setLoading] = useState(false)
  const [diagnosis, setDiagnosis] = useState<'compatibility' | 'image'>()
  const [patchOpen, openPatch] = useState(false),
    [patchBusy, setPatchBusy] = useState(false)
  const [modules, setModules] = useState<string[]>([]),
    [selected, setSelected] = useState('')
  const picker = useRef<HTMLInputElement>(null)
  const seq = useRef(0),
    pendingTicket = useRef<number | undefined>(undefined)
  useEffect(
    () => () => {
      seq.current++
      discard(pendingTicket.current)
    },
    [],
  )
  const allowSet = !separate || user === 'admin'
  const set = file && !(file instanceof File) ? file : undefined
  const roots = set?.files.filter((f) => /\.a2l$/i.test(f.path)) ?? []
  const parse = async (f?: Selection, module = '') => {
    setSelected(module)
    if (!module) setModules([])
    const cur = ++seq.current
    discard(pendingTicket.current)
    pendingTicket.current = undefined
    clear()
    setErr('')
    setData(undefined)
    setOk(false)
    setOverwrite(false)
    setName('')
    setFile(f)
    setLoading(!!f)
    if (!f) return
    try {
      if (folder && f instanceof File && !/\.a2l$/i.test(f.name)) throw Error('A2L_MISSING')
      if (
        f instanceof File &&
        separate &&
        !/\.(json|sqlite)$/i.test(f.name) &&
        !(user === 'admin' && /\.a2l$/i.test(f.name))
      )
        throw Error('FORMAT')
      if (!(f instanceof File)) {
        if (!allowSet) throw Error('FORBIDDEN')
        if (f.files.length > maxFiles) throw Error('A2L_LIMIT')
        if (!f.root) return
      }
      const parsed =
        f instanceof File
          ? await request({ op: 'import', file: f, v, module, expected })
          : await request({ op: 'importSet', files: f.files, root: f.root, v, module, expected })
      if (cur === seq.current) {
        if (parsed.kind === 'modules') setModules(parsed.modules)
        else {
          pendingTicket.current = parsed.ticket
          setData(parsed)
        }
        if (module) setXcu(module)
        else if (parsed.kind === 'schema' && parsed.provenance) setXcu(parsed.provenance.module)
      } else discard(parsed.ticket)
    } catch (e) {
      if (cur === seq.current) setErr(describe(e))
    } finally {
      if (cur === seq.current) setLoading(false)
    }
  }
  async function download(format: Output | number) {
    setLoading(true)
    setErr('')
    clear()
    try {
      const output =
        typeof format === 'number'
          ? await request({ op: 'original', index: format, v, expected })
          : await request({ op: 'export', format, v, expected })
      save(output.name, output.bytes)
      setExport({ name: output.name, hash: output.hash })
    } catch (e) {
      setErr(describe(e))
    } finally {
      setLoading(false)
    }
  }
  const previewOnly = data?.kind === 'schema' && !!data.formulas?.blocked
  const snapshot = data?.kind === 'snapshot'
  const replace = snapshot && overwrite
  const creating = (snapshot && !overwrite) || (data?.kind === 'schema' && action === 'new')
  async function apply() {
    if (!data || previewOnly) return
    if (creating) {
      setSaving(true)
      setErr('')
      clear()
      try {
        const base = { op: 'createProject', label: name, ticket: data.ticket, v, expected } as const
        const result = await request(
          snapshot
            ? { ...base, source: 'snapshot' }
            : { ...base, source: 'schema', user, id, xcu, note },
        )
        pendingTicket.current = undefined
        setCreated(result)
      } catch (e) {
        setErr(describe(e))
      } finally {
        setSaving(false)
      }
      return
    }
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
  if (diagnosis === 'image')
    return (
      <Dialog key="image" title={tr('Vollabbild prüfen')}>
        <Suspense fallback={<p role="status">{tr('Prüfung läuft …')}</p>}>
          <PartialImagePanel back={() => setDiagnosis(undefined)} />
        </Suspense>
      </Dialog>
    )
  if (diagnosis)
    return (
      <Dialog key="compatibility" title={tr('A2L-Kompatibilität')}>
        <CompatibilityPanel
          initial={file}
          initialModule={selected}
          back={() => {
            void parse()
            setDiagnosis(undefined)
          }}
        />
      </Dialog>
    )
  return (
    <Dialog
      title={separate ? tr('Projekt importieren') : mode + ' · ' + v}
      locked={saving || busy || patchBusy}
    >
      {created ? (
        <Destination entry={created} created />
      ) : mode === 'Export' ? (
        <>
          <div className="info">
            <ShieldCheck />
            {projectName(project)} · {journal}
          </div>
          <p>
            {tr(
              'Projektdateien enthalten die gesamte Historie. HEX und S19 exportieren die aktuellen Parameterwerte ohne sonstige Firmwarebereiche.',
            )}
          </p>
          {!released && (
            <div className="notice">
              {tr('Arbeitsstand ohne Freigabe. Kein Einsatz am Fahrzeug.')}
            </div>
          )}
          {software.missingBits && (
            <div className="notice">
              {tr(
                'Für HEX und S19 fehlen Originalbits. Importiere ein passendes Parameterabbild. CDFX enthält nur die definierten Felder.',
              )}
            </div>
          )}
          <div className="formats">
            {(Object.keys(types) as Output[]).map((f) => {
              const blocked = software.missingBits && (f === 'hex' || f === 's19')
              return (
                <ActionButton
                  key={f}
                  onClick={() => download(f)}
                  disabled={loading || busy || blocked}
                  why={blocked ? 'originalBits' : 'busy'}
                >
                  <Download />
                  {tr(types[f])}
                </ActionButton>
              )
            })}
          </div>
          {software.layout && <LayoutPreview layout={software.layout} />}
          {software.provenance && <Sources trace={software.provenance} download={download} />}
          {exported && <Checksum exported={exported} />}
          {software.masked && (
            <p>{tr('Eine Patch-Kopie übernimmt alle nicht gewählten Bits aus der Zieldatei.')}</p>
          )}
          <details className="patch-open" onToggle={(e) => openPatch(e.currentTarget.open)}>
            <summary>{tr('HEX / S-Record · Bestehende Datei patchen')}</summary>
            {patchOpen &&
              (released && user === 'pilot' ? (
                <Suspense fallback={<p role="status">{tr('Prüfung läuft …')}</p>}>
                  <PatchPanel locked={setPatchBusy} />
                </Suspense>
              ) : (
                <p>
                  {tr(
                    'Für eine Patch-Kopie muss der Kalibrierpilot einen freigegebenen Stand wählen.',
                  )}
                </p>
              ))}
          </details>
          <small>
            {tr('PDF über Audit-Log und Druckansicht erstellen. Prüfsumme getrennt aufbewahren.')}
          </small>
        </>
      ) : (
        <>
          {separate ? (
            <p>
              {tr('Wähle eine JSON- oder SQLite-Sicherung')}
              {user === 'admin' ? tr(' oder eine A2L-Datei') : ''}
              {tr('. Das aktive Projekt bleibt erhalten.')}
            </p>
          ) : (
            <p>
              {tr(
                'A2L definiert die Struktur. CDFX (Profil 1), HEX, S19 und MOT werden gegen das aktive Schema geprüft. JSON und SQLite enthalten ein ganzes Projekt.',
              )}
            </p>
          )}
          {!separate &&
            !loading &&
            (!file || !!set || (file instanceof File && /\.a2l$/i.test(file.name))) && (
              <button
                type="button"
                className="compat-start"
                onClick={() => {
                  discard(pendingTicket.current)
                  pendingTicket.current = undefined
                  setData(undefined)
                  setDiagnosis('compatibility')
                }}
              >
                <ShieldCheck /> {tr('A2L-Kompatibilität prüfen')}
              </button>
            )}
          {!separate && !loading && !data && !modules.length && (
            <button
              type="button"
              className="compat-start"
              onClick={() => {
                void parse()
                setDiagnosis('image')
              }}
            >
              <FileSearch /> {tr('Vollabbild prüfen')}
            </button>
          )}
          <label className="file">
            <FileUp />
            {folder ? tr('A2L-Ordner auswählen') : tr('Lokale Datei auswählen')}
            <input
              ref={picker}
              key={folder ? 'folder' : 'files'}
              type="file"
              multiple={allowSet}
              {...(folder ? { webkitdirectory: '' } : {})}
              disabled={saving || busy}
              accept={
                separate
                  ? user === 'admin'
                    ? '.a2l,.inc,.a2li,.aml,.json,.sqlite,.hex,.s19,.mot,.s28,.s37,.srec'
                    : '.json,.sqlite'
                  : '.a2l,.inc,.a2li,.aml,.cdfx,.hex,.s19,.mot,.s28,.s37,.srec,.json,.sqlite'
              }
              onChange={(e) => parse(e.target.files ? localFiles(e.target.files) : undefined)}
            />
          </label>
          {allowSet && (
            <IncludeOptions
              folder={folder}
              toggle={() => {
                setFolder(!folder)
                void parse()
              }}
              pick={(sample) => {
                if (picker.current) picker.current.value = ''
                setFolder(false)
                setAction(separate ? 'new' : 'add')
                setNote('')
                void parse(sample)
              }}
            />
          )}
          {!separate && !loading && !modules.length && (!data || previewOnly) && (
            <FormulaExamples
              pick={(sample) => {
                if (picker.current) picker.current.value = ''
                setAction('add')
                setFolder(false)
                setNote('')
                setId('PumpBench')
                void parse(sample)
              }}
            />
          )}
          {!separate && !loading && !modules.length && !data && (
            <CurveExamples
              pick={(id, f) => {
                if (picker.current) picker.current.value = ''
                setAction('add')
                setFolder(false)
                setNote('')
                setId(id)
                void parse(f)
              }}
            />
          )}
          {set &&
            set.files.length <= maxFiles &&
            (roots.length ? (
              <label>
                {tr('A2L-Hauptdatei')}
                <select value={set.root} onChange={(e) => parse({ ...set, root: e.target.value })}>
                  <option value="">{tr('Hauptdatei auswählen')}</option>
                  {roots.map(({ path }, i) => (
                    <option value={path} key={i}>
                      {path}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <div role="alert" className="notice">
                {tr('Die Auswahl enthält keine A2L-Hauptdatei.')}
              </div>
            ))}
          {!separate &&
            !data &&
            !set &&
            !loading &&
            !modules.length &&
            examples.map((example) => {
              const empty =
                example.kind === 'STD_AXIS' ? software.emptyStdExample : software.emptyMaskExample
              const filename = example.base + (empty ? '.hex' : '.a2l')
              return (
                <details className="patch-open a2l-options" key={example.kind} open={empty}>
                  <summary>
                    {tr(example.title)} · {example.kind}
                  </summary>
                  <p>{tr(example.hint)}</p>
                  <div className="a2l-actions">
                    <button
                      type="button"
                      onClick={() => {
                        if (picker.current) picker.current.value = ''
                        setFolder(false)
                        setNote('')
                        if (!empty) {
                          setAction('add')
                          setXcu('ECU')
                          setId(example.id)
                        }
                        void parse(new File([empty ? example.values : example.source], filename))
                      }}
                    >
                      <FileUp />
                      {(empty ? tr('2 · Werte prüfen') : tr('1 · Struktur prüfen')) +
                        ' · ' +
                        filename}
                    </button>
                  </div>
                </details>
              )
            })}
          {!separate && !data && (
            <details className="patch-open">
              <summary>{tr('E4 · Beispieldateien')}</summary>
              <p>
                {tr(
                  'Zuerst bench.a2l, dann values.hex importieren. Die beiden bench-Abbilder dienen als Originale für eine Patch-Kopie.',
                )}
              </p>
              <div className="patch-keys">
                {samples.map(([name, url]) => (
                  <a key={name} href={url} download={name}>
                    {name}
                  </a>
                ))}
              </div>
            </details>
          )}
          {modules.length > 1 && (
            <>
              <label>
                {tr('A2L-Modul')}
                <select value={selected} onChange={(e) => parse(file, e.target.value)}>
                  <option value="">{tr('Modul auswählen')}</option>
                  {modules.map((name) => (
                    <option key={name}>{name}</option>
                  ))}
                </select>
              </label>
              {!set && (
                <small>
                  {tr('Nur das gewählte Modul und der Projektrahmen werden übernommen.')}
                </small>
              )}
            </>
          )}
          {loading && <p>{tr('Datei wird geprüft …')}</p>}
          {data && (
            <>
              <div className="info" role="status">
                <ShieldCheck />
                {data.kind === 'snapshot'
                  ? data.snapshot + ' · ' + data.count + tr(' Ereignisse')
                  : data.count + tr(' Parameter eingelesen')}
              </div>
              {data.kind === 'values' && data.reserved !== undefined && (
                <div className="info">
                  {tr('Speicherwörter mit unbelegten Bits')} · {data.reserved}.{' '}
                  {tr('Diese Bits bleiben mit dem Stand gespeichert.')}
                </div>
              )}
              {data.kind === 'values' && data.metadata !== undefined && (
                <div className="notice">
                  CDFX · {data.metadata}{' '}
                  {tr(
                    'Parameter mit Metadaten. Der Import übernimmt Werte, Attribute und Kennzeichnungen gemeinsam. Eine Freigabe wird nicht übertragen.',
                  )}
                </div>
              )}
              {snapshot && !separate && (
                <label>
                  {tr('Wiederherstellungsziel')}
                  <select
                    value={overwrite ? 'replace' : 'separate'}
                    onChange={(e) => {
                      setOverwrite(e.target.value === 'replace')
                      setOk(false)
                      setErr('')
                    }}
                  >
                    <option value="separate">{tr('Als eigenes Projekt anlegen')}</option>
                    <option value="replace">{tr('Aktuelles Projekt ersetzen')}</option>
                  </select>
                </label>
              )}
              {data.kind === 'schema' && (
                <>
                  {data.formulas && <FormulaPreview info={data.formulas} />}
                  {data.layout && <LayoutPreview layout={data.layout} />}
                  {!previewOnly && (data.layout || data.formulas?.paired) && (
                    <>
                      <div className={action === 'migrate' ? 'notice' : 'info'}>
                        {action === 'migrate'
                          ? tr(
                              'Bei gemeinsamer Auswahl werden alle Werte des Abbilds übernommen. Auch bestehende Werte werden ersetzt.',
                            )
                          : tr('Struktur und Werte werden gemeinsam übernommen.')}
                      </div>
                    </>
                  )}
                  {data.provenance && <Sources trace={data.provenance} />}
                  {!previewOnly && (
                    <>
                      {!separate && (
                        <label>
                          {tr('Schema verwenden')}
                          <select
                            value={action}
                            onChange={(e) => {
                              setAction(e.target.value as SchemaAction)
                              setOk(false)
                            }}
                          >
                            <option value="add">{tr('Neue xCU-Variante hinzufügen')}</option>
                            <option value="migrate">{tr('Aktive Variante migrieren')}</option>
                            <option value="new" disabled={user !== 'admin'}>
                              {tr('Eigenes Projekt anlegen (Administrator)')}
                            </option>
                          </select>
                        </label>
                      )}
                      {action !== 'migrate' ? (
                        <div className="columns">
                          <label>
                            xCU
                            <input value={xcu} onChange={(e) => setXcu(e.target.value)} />
                          </label>
                          <label>
                            {tr('Variante')}
                            <input value={id} onChange={(e) => setId(e.target.value)} />
                          </label>
                        </div>
                      ) : (
                        <Changes key={data.ticket} ticket={data.ticket} />
                      )}
                    </>
                  )}
                </>
              )}
              {creating && (
                <>
                  <LocalLabel label={name} change={setName} />
                  <small>
                    {snapshot
                      ? tr(
                          'Der Name im Journal bleibt erhalten. Der lokale Name gilt nur in diesem Browserprofil.',
                        )
                      : tr(
                          'Der lokale Name wird auch als Projektname im neuen Journal gespeichert.',
                        )}
                  </small>
                </>
              )}
              {replace && (
                <label className="notice">
                  <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} />
                  {named(
                    '„{name}“ einschließlich Verlauf ersetzen. Ich habe benötigte Daten gesichert.',
                    projectName(project),
                  )}
                </label>
              )}
              {!previewOnly && (
                <>
                  {!snapshot && <Note value={note} change={setNote} />}
                  <ActionButton
                    why={
                      saving || busy
                        ? 'busy'
                        : replace && !ok
                          ? 'backup'
                          : creating && !name.trim()
                            ? 'name'
                            : 'note'
                    }
                    className="primary"
                    onClick={apply}
                    disabled={
                      saving ||
                      busy ||
                      (replace && !ok) ||
                      (creating && !name.trim()) ||
                      (!snapshot && !note.trim())
                    }
                  >
                    {tr('Import übernehmen')}
                  </ActionButton>
                </>
              )}
            </>
          )}
        </>
      )}
      {(error || err) && (
        <div className="notice a2l-error" role="alert">
          {errorText(err || error)}
        </div>
      )}
    </Dialog>
  )
}

export function Checksum({ exported }: { exported: Pick<Transfer, 'name' | 'hash'> }) {
  const { tr } = useI18n()

  return (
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
        {tr('Prüfsumme speichern')}
      </button>
    </div>
  )
}
