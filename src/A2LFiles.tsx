import { Download, FolderOpen, Files } from 'lucide-react'
import { useI18n } from './i18n'
import { maxFiles, type LocalSource, type SourceTrace } from './a2l-includes'
import master from '../examples/a2l/workshop.a2l?raw'
import moduleText from '../examples/a2l/module.inc?raw'
import scales from '../examples/a2l/scales.inc?raw'
import parameters from '../examples/a2l/parameters.inc?raw'
import './a2l-files.css'

export type Selection = File | { root: string; files: LocalSource[] }
export function localFiles(list: FileList, limit = maxFiles): Selection | undefined {
  if (list.length < 2) return list[0]
  // Keep the rejection path bounded even if an entire source tree was selected.
  const selection = Array.from({ length: Math.min(list.length, limit + 1) }, (_, i) => list[i]!)
  const files = selection.map((file) => ({
    file,
    // A selected folder is the boundary. Do not retain its name or search its parent.
    path: file.webkitRelativePath
      ? file.webkitRelativePath.split('/').slice(1).join('/')
      : file.name,
  }))
  const roots = files.filter((f) => /\.a2l$/i.test(f.path))
  return { root: roots.length === 1 ? roots[0]!.path : '', files }
}

export function IncludeOptions({
  folder,
  toggle,
  pick,
}: {
  folder: boolean
  toggle: () => void
  pick: (file: Selection) => void
}) {
  const { tr } = useI18n()
  function sample() {
    const files = Object.entries({
      'workshop.a2l': master,
      'module.inc': moduleText,
      'scales.inc': scales,
      'parameters.inc': parameters,
    }).map(([path, text]) => ({ path, file: new File([text], path) }))
    pick({ root: 'workshop.a2l', files })
  }
  return (
    <details className="patch-open a2l-options">
      <summary>{tr('Mehrere A2L-Dateien')} · /include</summary>
      <p>
        {tr(
          'Hauptdatei und alle /include-Dateien zusammen auswählen. Bei Unterordnern den gemeinsamen Ordner wählen.',
        )}
      </p>
      <div className="a2l-actions">
        {'webkitdirectory' in HTMLInputElement.prototype && (
          <button type="button" onClick={toggle}>
            <FolderOpen />
            {folder ? tr('Einzelne Dateien auswählen') : tr('Zur Ordnerauswahl wechseln')}
          </button>
        )}
        <button
          type="button"
          onClick={(event) => {
            const details = event.currentTarget.closest('details')!
            details.open = false
            details.querySelector('summary')?.focus()
            sample()
          }}
        >
          <Files />
          {tr('Beispiel mit vier Dateien prüfen')}
        </button>
      </div>
      <small>
        {tr(
          'Maximal 32 Dateien und 8 MB, 16 Ebenen und 64 Einbindungen. Nur lokale UTF-8-Dateien.',
        )}
      </small>
    </details>
  )
}

export function Sources({
  trace,
  download,
}: {
  trace: SourceTrace
  download?: (index: number) => void
}) {
  const { tr } = useI18n()
  return (
    <div className="a2l-trace">
      <strong>
        {tr('A2L-Dateisatz')} · {trace.module}
      </strong>
      <div>
        <code>{trace.declaration.path}</code> · {tr('Zeile')} {trace.declaration.line}
      </div>
      <p>
        {download
          ? tr(
              'ASAM A2L speichert das aufgelöste Modul als Einzeldatei. Die Originale lassen sich hier einzeln sichern.',
            )
          : tr(
              'Nur die Parameter des gewählten Moduls werden aktiv. Das Journal speichert alle eingebundenen Originaldateien einschließlich anderer Module.',
            )}
      </p>
      <details>
        <summary>
          {tr('Quellen und Prüfsummen')} ({trace.files.length})
        </summary>
        <ol>
          {trace.files.map((file, i) => (
            <li key={file.path}>
              <strong>{file.path}</strong> · {file.bytes} B<code>SHA-256 · {file.sha256}</code>
              {download && (
                <button
                  type="button"
                  aria-label={tr('Original speichern') + ' · ' + file.path}
                  onClick={() => download(i)}
                >
                  <Download />
                  {tr('Original speichern')}
                </button>
              )}
            </li>
          ))}
        </ol>
        <strong>{tr('Aufgelöste A2L')}</strong>
        <code>SHA-256 · {trace.expandedSha256}</code>
        <h3>{tr('Einbindungsfolge')}</h3>
        <ol>
          {trace.uses.map((use, i) => (
            <li key={i}>
              {use.module && <b>{use.module} · </b>}
              {trace.files[use.from]!.path}:{use.line}:{use.column} → {trace.files[use.to]!.path}
            </li>
          ))}
        </ol>
      </details>
    </div>
  )
}
