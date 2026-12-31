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
import './partial-image.css'

const sample = {
  target: 'ORION-W2',
  base: '0xFF00',
  mapSha256: 'a710e633378794bb79b4f590b6cb298348dfc364250038afe69b24368920be77',
}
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

function Findings({ report: r, example }: { report: ImageReport; example: boolean }) {
  const { tr, language } = useI18n()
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
            'SolveEtCalibra-A2L.07.json',
            new TextEncoder().encode(JSON.stringify(r, null, 2) + '\n'),
          )
        }
      >
        <Download />
        {tr('Bericht als JSON speichern')}
      </button>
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
  function demo(fmt: 'hex' | 's19') {
    if (details.current) details.current.open = false
    void inspect(
      {
        a2l: new File([a2l], 'orion.a2l'),
        map: new File([map], 'orion.map.json'),
        image: new File([fmt === 'hex' ? hex : s19], 'orion.' + fmt),
        confirmation: sample,
      },
      true,
    )
  }
  function local() {
    const source = files.find((f) => /\.a2l$/i.test(f.name))
    const plan = files.find((f) => /\.json$/i.test(f.name))
    const image = files.find((f) => /\.(hex|s19|s28|s37|mot|srec)$/i.test(f.name))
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
          'HEX oder S19 lokal lesen. Nur die vereinbarten Werte und Adressbereiche erscheinen im Bericht. Das Projekt bleibt unverändert.',
        )}
      </p>
      <div role="group" aria-label={tr('Synthetische Beispiele')} className="a2l-actions">
        <ActionButton why="busy" disabled={busy} onClick={() => demo('hex')}>
          {tr('Beispiel HEX')}
        </ActionButton>
        <ActionButton why="busy" disabled={busy} onClick={() => demo('s19')}>
          {tr('Beispiel S19')}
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
        <small>A2L.07/1 · A2L ≤ 8 MB · JSON ≤ 256 KiB · HEX / S19 ≤ 96 MiB</small>
        <label>
          {tr('A2L, Segmentkarte (JSON) und Vollabbild')}
          <input
            type="file"
            multiple
            accept=".a2l,.json,.hex,.s19,.s28,.s37,.srec,.mot"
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
