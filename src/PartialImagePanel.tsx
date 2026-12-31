import { useRef, useState } from 'react'
import { ArrowLeft, Download, FileSearch } from 'lucide-react'
import { useI18n } from './i18n'
import { ActionButton } from './ActionButton'
import { ReportPages } from './ReportPages'
import { address, pageSize } from './protocol'
import { describe, request, save, useWorkspace } from './workspace'
import type { ImageInput, ImageReport } from './partial-image'
import a2l from '../examples/partial-image/orion.a2l?raw'
import map from '../examples/partial-image/orion.map.json?raw'
import hex from '../examples/partial-image/orion.hex?raw'
import s19 from '../examples/partial-image/orion.s19?raw'
import binMap from '../examples/partial-image/orion.bin.map.json?raw'
import binUrl from '../examples/partial-image/orion.bin?url&inline'
import './partial-image.css'

const sample = {
  target: 'ORION-W2',
  base: '0xFF00',
  mapSha256: 'a710e633378794bb79b4f590b6cb298348dfc364250038afe69b24368920be77',
}
const binPin = '485c5e13ab3ab0b9d87cc0515210526f31eb2aa2246b18507c3dcd5892d55db4'
const kinds = ['parameter', 'foreign', 'gap'] as const
const labels = { parameter: 'Parameterbytes', foreign: 'Fremdbytes', gap: 'Lücken' } as const
const span = (start: number, length: number) =>
  address({ addr: start }) + ' – ' + address({ addr: start + length - 1 })

function Balance({ segment: s }: { segment: ImageReport['segments'][number] }) {
  const { tr } = useI18n()
  const [offset, move] = useState(0)
  return (
    <section className="image-segment" aria-label={s.name}>
      <h3>
        {s.name} · {s.length} B
      </h3>
      <code>{span(s.start, s.length)}</code>
      <div className="image-totals" aria-hidden="true">
        {kinds.map((k) => (
          <span key={k} className={'image-' + k} style={{ flexGrow: s[k] }} />
        ))}
      </div>
      <dl>
        {kinds.map((k) => (
          <div key={k}>
            <dt>
              <i className={'image-' + k} />
              {tr(labels[k])}
            </dt>
            <dd>{s[k]} B</dd>
          </div>
        ))}
      </dl>
      <details>
        <summary>{tr('Adressbereiche')}</summary>
        {s.ranges.slice(offset, offset + pageSize).map((r) => (
          <div key={r.start} className="image-line">
            <code>{span(r.start, r.length)}</code>
            <small>
              {tr(labels[r.kind])} · {r.length} B
            </small>
          </div>
        ))}
        <ReportPages kind="ranges" offset={offset} n={s.ranges.length} move={move} />
      </details>
    </section>
  )
}

function reveal(node: HTMLElement | null) {
  node?.scrollIntoView({ block: 'nearest' })
}

type Routing = NonNullable<ImageReport['fileRanges']>

function FileRanges({ ranges }: { ranges: Routing }) {
  const { tr } = useI18n()
  const [offset, move] = useState(0)
  return (
    <details>
      <summary>
        {tr('Dateibereiche und Zieladressen')} · {ranges.length}
      </summary>
      <p>
        {tr(
          'Die Dateiposition zählt ab 0. Die Prüfsumme jedes Bereichs stimmt mit der Karte überein.',
        )}
      </p>
      {ranges.slice(offset, offset + pageSize).map((r) => (
        <div key={r.offset} className="image-line">
          <div>
            <small>
              {tr('Dateiposition')} · {r.length} B
            </small>
            <code>
              {r.offset} – {r.offset + r.length - 1}
            </code>
          </div>
          <div>
            <small>{tr('Zieladresse')}</small>
            <code>{span(r.start, r.length)}</code>
          </div>
        </div>
      ))}
      <ReportPages kind="ranges" n={ranges.length} offset={offset} move={move} />
    </details>
  )
}

function FilePosition({ ranges, at, size }: { ranges: Routing; at: number; size: number }) {
  const { tr } = useI18n()
  const block = ranges.find((r) => at >= r.start && at < r.start + r.length)!
  // Consecutive occupied addresses are consecutive in this profile, even across blocks.
  const first = block.offset + (at - block.start)
  return (
    <small>
      {tr('Dateiposition')} {first}
      {size > 1 && ' – ' + (first + size - 1)}
    </small>
  )
}

function Findings({ report: r, example }: { report: ImageReport; example: boolean }) {
  const { tr, language, linkTo } = useI18n()
  const [query, search] = useState(''),
    [offset, move] = useState(0)
  const term = query.trim().toLowerCase()
  const hits = r.cells.filter(
    (c) => c.key.toLowerCase().includes(term) || address(c).toLowerCase().includes(term),
  )
  return (
    <section className="compat-results" aria-label={tr('Bereichsbilanz')}>
      <div className="compat-ok" role="status" ref={reveal}>
        <strong>
          {r.target} · {r.cells.length} {tr('Zellen')} · {tr('Nur lesbar')}
        </strong>
        <small>
          {example && tr('Synthetische Daten') + ' · '}
          {r.module} · {r.format.toUpperCase()} · {address({ addr: r.base })}
        </small>
        <small>{tr('Zielkennung und Segmentkarte bestätigt')}</small>
      </div>
      {r.fileRanges && <FileRanges ranges={r.fileRanges} />}
      <h3>{tr('Bereichsbilanz')}</h3>
      {r.segments.map((s) => (
        <Balance key={s.name} segment={s} />
      ))}
      <small>
        {tr(
          'Gemeinsame Speicherwörter zählen einmal. Die Bereiche enthalten keine Firmwareinhalte.',
        )}
      </small>
      <details>
        <summary>{tr('Quellen und Prüfsummen')}</summary>
        <p>
          {tr('SHA-256 der Segmentkarte')}
          <code>{r.mapSha256}</code>
        </p>
        <p>
          A2L · SHA-256<code>{r.a2lSha256}</code>
        </p>
      </details>
      <button
        type="button"
        onClick={() =>
          save(
            r.fileRanges ? 'SolveEtCalibra-A2L.07b.json' : 'SolveEtCalibra-A2L.07.json',
            new TextEncoder().encode(JSON.stringify(r, null, 2) + '\n'),
          )
        }
      >
        <Download />
        {tr('Bericht als JSON speichern')}
      </button>
      <a
        className="image-readback-link"
        href={linkTo('./?contract=e7&imageReadback=1')}
        target="_blank"
        rel="noopener noreferrer"
      >
        {tr('Vollabbild abgleichen')} · {tr('Neuer Tab ohne Dateiübernahme')}
      </a>
      <label>
        {tr('Zelle suchen')}
        <input
          type="search"
          value={query}
          onChange={(e) => {
            search(e.target.value)
            move(0)
          }}
          placeholder="Torque[4] · 0x00010008"
        />
      </label>
      {!hits.length && <p role="status">{tr('Keine Treffer.')}</p>}
      <ul aria-label={tr('Kalibrierwerte')}>
        {hits.slice(offset, offset + pageSize).map((c) => (
          <li key={c.key} className="image-line">
            <div>
              <strong>{c.key}</strong>
              <code>{address(c)}</code>
              {r.fileRanges && <FilePosition ranges={r.fileRanges} at={c.addr} size={c.size} />}
            </div>
            <div>
              <strong>
                {typeof c.value === 'number' && language === 'de'
                  ? String(c.value).replace('.', ',')
                  : c.value}
                {c.unit && ' ' + c.unit}
              </strong>
              <small>
                {tr('Rohwert')} {c.raw} · {c.size} B
              </small>
            </div>
          </li>
        ))}
      </ul>
      <ReportPages kind="cells" n={hits.length} offset={offset} move={move} />
    </section>
  )
}

export default function PartialImagePanel({ back }: { back: () => void }) {
  const { tr, errorText } = useI18n()
  const { tip: expected, v } = useWorkspace()
  const [files, choose] = useState<File[]>([])
  const [target, setTarget] = useState(''),
    [base, setBase] = useState(''),
    [pin, setPin] = useState('')
  const [outcome, setOutcome] = useState<{ report: ImageReport; example: boolean }>()
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('')
  const details = useRef<HTMLDetailsElement>(null)
  const sequence = useRef(0)
  function clear() {
    sequence.current++
    setOutcome(undefined)
    setError('')
  }
  async function inspect(input: ImageInput, example: boolean) {
    clear()
    const id = sequence.current
    setBusy(true)
    try {
      const report = await request({ op: 'partialImage', v, expected, input })
      if (id === sequence.current) setOutcome({ report, example })
    } catch (e) {
      if (id === sequence.current) setError(describe(e))
    } finally {
      setBusy(false)
    }
  }
  function demo(fmt: 'hex' | 's19' | 'bin') {
    if (details.current) details.current.open = false
    const binary = fmt === 'bin'
    const data = binary
      ? Uint8Array.from(atob(binUrl.split(',')[1]!), (c) => c.charCodeAt(0))
      : fmt === 'hex'
        ? hex
        : s19
    void inspect(
      {
        a2l: new File([a2l], 'orion.a2l'),
        map: new File([binary ? binMap : map], 'orion.map.json'),
        image: new File([data], 'orion.' + fmt),
        confirmation: binary ? { ...sample, mapSha256: binPin } : sample,
      },
      true,
    )
  }
  function local() {
    const source = files.find((f) => /\.a2l$/i.test(f.name))
    const plan = files.find((f) => /\.json$/i.test(f.name))
    const image = files.find((f) => /\.(hex|s19|s28|s37|mot|srec|bin)$/i.test(f.name))
    if (!source || !plan || !image || files.length !== 3) {
      clear()
      setError('IMAGE_FILES')
      return
    }
    void inspect(
      {
        a2l: source,
        map: plan,
        image,
        confirmation: {
          target: target.trim(),
          base: base.trim(),
          mapSha256: pin.trim().toLowerCase(),
        },
      },
      false,
    )
  }
  return (
    <div className="compat">
      <button type="button" onClick={back}>
        <ArrowLeft />
        {tr('Zurück zum Import')}
      </button>
      <p>
        {tr(
          'HEX, S19 oder BIN lokal lesen. Der Bericht zeigt die vereinbarten Werte und Adressbereiche. Das Projekt bleibt unverändert.',
        )}
      </p>
      <div role="group" aria-label={tr('Synthetische Beispiele')} className="a2l-actions">
        <ActionButton why="busy" disabled={busy} onClick={() => demo('hex')}>
          {tr('Beispiel HEX')}
        </ActionButton>
        <ActionButton why="busy" disabled={busy} onClick={() => demo('s19')}>
          {tr('Beispiel S19')}
        </ActionButton>
        <ActionButton why="busy" disabled={busy} onClick={() => demo('bin')}>
          {tr('Beispiel BIN')}
        </ActionButton>
      </div>
      <details
        className="compat-input"
        ref={details}
        onToggle={(e) => {
          if (e.currentTarget.open) clear()
        }}
      >
        <summary>
          <FileSearch />
          {tr('Eigene Dateien prüfen')}
        </summary>
        <p>
          {tr(
            'Die Zielkennung, die Basisadresse und die Prüfsumme müssen aus einer getrennt bestätigten Vorgabe stammen.',
          )}
        </p>
        <small>A2L ≤ 8 MB · JSON ≤ 256 KiB · HEX / S19 ≤ 96 MiB · BIN ≤ 32 MiB</small>
        <p>
          {tr(
            'HEX und S19 verwenden A2L.07/1. Für BIN ist eine Karte A2L.07b/1 mit Dateipositionen, Zieladressen und Prüfsummen erforderlich.',
          )}
        </p>
        <label>
          {tr('A2L, Segmentkarte (JSON) und Vollabbild')}
          <input
            type="file"
            multiple
            accept=".a2l,.json,.hex,.s19,.s28,.s37,.srec,.mot,.bin"
            onChange={(e) => {
              clear()
              const list = e.target.files
              if (list?.length !== 3) {
                choose([])
                if (list?.length) setError('IMAGE_FILES')
              } else choose(Array.from(list))
            }}
          />
        </label>
        <label>
          {tr('Zielkennung')}
          <input
            autoComplete="off"
            value={target}
            onChange={(e) => {
              clear()
              setTarget(e.target.value)
            }}
          />
        </label>
        <label>
          {tr('Basisadresse')}
          <input
            autoComplete="off"
            placeholder="0xFF00"
            value={base}
            onChange={(e) => {
              clear()
              setBase(e.target.value)
            }}
          />
        </label>
        <label>
          {tr('SHA-256 der Segmentkarte')}
          <input
            autoComplete="off"
            spellCheck={false}
            value={pin}
            onChange={(e) => {
              clear()
              setPin(e.target.value)
            }}
          />
        </label>
        <ActionButton
          className="primary full"
          disabled={busy || files.length !== 3 || !target.trim() || !base.trim() || !pin.trim()}
          why={busy ? 'busy' : 'imageInput'}
          onClick={local}
        >
          {tr('Dateisatz prüfen')}
        </ActionButton>
      </details>
      {busy && <p role="status">{tr('Prüfung läuft …')}</p>}
      {error && (
        <p role="alert" className="compat-open" ref={reveal}>
          {errorText(error)}
        </p>
      )}
      {outcome && <Findings {...outcome} />}
    </div>
  )
}
