import { hints } from './i18n/hints'
import { ActionButton } from './ActionButton'
import { useI18n, type Message } from './i18n'
import { useEffect, useState } from 'react'
import {
  ArrowRight,
  Plus,
  Download,
  GitBranch,
  ShieldCheck,
  Search,
  Files,
  TriangleAlert,
  CheckCircle2,
  History,
} from 'lucide-react'
import { templateSize, type Replies, type Transfer } from './protocol'
import type { TemplateFilter } from './templates'
import type { UsageFilter } from './templateTrace'
import { Keys } from './Workflow'
import { Pager } from './Overview'
import { Checksum } from './TransferPanel'
import { useWorkspace, useRead, Note, short, save, request, describe } from './workspace'
import './templates.css'

type Entry = Replies['templates']['items'][number]
const scopes = { schema: 'Identischer A2L-Quelltext', xcu: 'Kompatible Parameter' } as const
const filters: Record<TemplateFilter, Message> = {
  all: 'Alle',
  changed: 'Änderungen',
  same: 'Identisch',
  blocked: 'Gesperrt',
  regulated: 'Prüfpflicht',
}
const categories: Record<UsageFilter, Message> = {
  applications: 'Übernahmen',
  variants: 'Aktive Varianten',
  vehicles: 'Fahrzeugstände',
}
const reasons = {
  FORBIDDEN: 'Schreibrecht fehlt',
  TYPE: 'Typ oder Umrechnung',
  UNKNOWN: 'Parameter fehlt',
  LIMIT: 'Grenzwert verletzt',
} as const

function Editor({ base, finish }: { base?: Entry; finish: (saved: boolean) => void }) {
  const { tr, templateCopy, parameters } = useI18n()

  const { v, variants, hash, tip, user, busy, run, commit } = useWorkspace()
  const [id, setId] = useState(base?.id ?? ''),
    [keys, setKeys] = useState<string[]>([]),
    [scope, setScope] = useState<Entry['scope']>(base?.scope ?? 'schema')
  const [copy, setCopy] = useState(!!base),
    [note, setNote] = useState('')
  const xcu = variants[v]!.xcu
  async function submit() {
    const ok =
      base && copy
        ? await run({
            op: 'reviseTemplate',
            v,
            expected: tip,
            id: base.id,
            version: base.version,
            template: base.hash,
            scope,
            user,
            note,
          })
        : await commit({ kind: 'template', v, id: id.trim(), keys, scope }, note)
    if (ok) finish(true)
  }
  return (
    <section className="card pad stack template-edit">
      <h2>{base ? tr('Neue Version von ') + base.id : tr('Vorlage erstellen')}</h2>
      <div className="template-origin">
        <GitBranch />
        <strong>
          {v} · {xcu}
        </strong>
        <code title={hash}>{short(hash)}</code>
      </div>
      <p>
        {tr(
          'Die Vorlage bindet die ausgewählten Werte an diese Revision. Spätere Änderungen am Quellstand bleiben getrennt.',
        )}
      </p>
      <div className="columns">
        <label>
          {tr('Vorlagenname')}
          <input
            value={id}
            disabled={!!base}
            onChange={(e) => setId(e.target.value)}
            maxLength={128}
            placeholder={tr('z. B. Thermik_Sommer')}
          />
        </label>
        <label>
          {tr('Gültigkeitsbereich')}
          <select value={scope} onChange={(e) => setScope(e.target.value as Entry['scope'])}>
            <option value="schema">{tr('Gleiche xCU · identische A2L')}</option>
            <option value="xcu">{tr('Gleiche xCU · kompatible Parameter')}</option>
          </select>
        </label>
      </div>
      {!base && (
        <small>
          {tr(
            'Ein vorhandener Name erzeugt eine weitere Version. Verwende eine ID ohne Leerzeichen.',
          )}
        </small>
      )}
      {base && (
        <label className="template-copy">
          <input type="checkbox" checked={copy} onChange={(e) => setCopy(e.target.checked)} />
          {templateCopy(base.count, base.version, v)}
        </label>
      )}
      {!copy && <Keys title={parameters()} source="assigned" selected={keys} set={setKeys} />}
      <Note value={note} change={setNote} />
      <div className="template-actions">
        <button disabled={busy} onClick={() => finish(false)}>
          {tr('Abbrechen')}
        </button>
        <ActionButton
          why={
            busy ? 'busy' : !id.trim() ? 'identifier' : !copy && !keys.length ? 'select' : 'note'
          }
          className="primary"
          onClick={submit}
          disabled={busy || !id.trim() || !note.trim() || (!copy && !keys.length)}
        >
          {base ? tr('Version speichern') : tr('Vorlage speichern')}
        </ActionButton>
      </div>
    </section>
  )
}

function Preview({ entry: t }: { entry: Entry }) {
  const { tr, format } = useI18n()

  const { v, tip, user, busy, run } = useWorkspace()
  const [search, find] = useState(''),
    [filter, choose] = useState<TemplateFilter>('all'),
    [offset, move] = useState(0),
    [note, setNote] = useState('')
  const result = useRead({
    op: 'templatePreview',
    id: t.id,
    version: t.version,
    user,
    filter,
    offset,
    search,
  })
  const c = result?.counts
  const message =
    result?.scopeError === 'XCU'
      ? tr('Die Vorlage ist für eine andere xCU bestimmt. Wähle eine Variante von ') + t.xcu + '.'
      : result?.scopeError === 'TEMPLATE_SCOPE'
        ? tr('Diese Version erfordert denselben A2L-Quelltext wie die Quelle.')
        : c?.blocked
          ? tr('Mindestens ein Parameter ist gesperrt. Die gesamte Übernahme ist blockiert.')
          : c?.changed === 0
            ? tr('Alle Werte stimmen bereits überein.')
            : result?.review
              ? c?.regulated
                ? tr('Die Änderungen an geschützten Parametern erfordern ein Review.')
                : tr(
                    'Für das Ziel steht eine Freigabe mit Review aus. Die Prüfpflicht bleibt bestehen.',
                  )
              : ''
  const blocked = !!result?.scopeError || !!c?.blocked
  return (
    <div aria-busy={!result}>
      <div className="template-query">
        <div className="search">
          <Search />
          <input
            aria-label={tr('Vorlagenparameter suchen')}
            placeholder={tr('Parameter suchen …')}
            value={search}
            onChange={(e) => {
              find(e.target.value)
              move(0)
            }}
          />
        </div>
        <div className="diff-filters">
          {(Object.keys(filters) as TemplateFilter[]).map((k) => (
            <button
              key={k}
              aria-label={tr(filters[k])}
              aria-pressed={filter === k}
              onClick={() => {
                choose(k)
                move(0)
              }}
            >
              {tr(filters[k])} <b>{c?.[k] ?? '…'}</b>
            </button>
          ))}
        </div>
      </div>
      {message && (
        <div
          className={
            'template-message ' + (blocked || (result?.review && c?.changed) ? 'notice' : 'info')
          }
        >
          {blocked ? (
            <TriangleAlert />
          ) : result?.review && c?.changed ? (
            <ShieldCheck />
          ) : (
            <CheckCircle2 />
          )}
          {message}
        </div>
      )}
      <div className="template-labels" aria-hidden="true">
        <span>{tr('Parameter')}</span>
        <span>{tr('Aktuell')}</span>
        <span>{tr('Vorlage')}</span>
        <span>{tr('Prüfung')}</span>
      </div>
      {result?.items.map((r) => (
        <article key={r.key} className="template-value">
          <div>
            <strong>{r.key}</strong>
            {r.regulated && <ShieldCheck aria-label={tr('Homologationsrelevant')} />}
            <small>
              {r.target
                ? r.target.min + ' … ' + r.target.max + ' ' + r.target.unit
                : tr('Nicht im Ziel')}
            </small>
          </div>
          <div>
            <small className="mobile-only">{tr('Aktuell')}</small>
            <strong>{r.before ? format(r.before.value) + ' ' + r.before.unit : '–'}</strong>
            <small>
              {r.before
                ? tr('Roh ') + r.before.raw + ' · ' + r.before.type
                : r.target
                  ? tr('Wert fehlt')
                  : tr('Nicht definiert')}
            </small>
          </div>
          <div>
            <small className="mobile-only">{tr('Vorlage')}</small>
            <strong>
              {format(r.value)} {r.unit}
            </strong>
            <small>
              {tr('Roh')} {r.raw} · {r.type}
            </small>
          </div>
          <span
            className={
              r.error || result.scopeError ? 'state blocked' : r.changed ? 'state ready' : 'pill'
            }
          >
            {r.error
              ? tr(reasons[r.error])
              : result.scopeError
                ? tr('Außerhalb des Bereichs')
                : r.changed
                  ? tr('Änderung')
                  : tr('Identisch')}
          </span>
        </article>
      ))}
      {!result ? (
        <div className="empty" role="status">
          {tr('Prüfung läuft …')}
        </div>
      ) : (
        <>
          {!result.total && <div className="empty">{tr('Keine passenden Parameter.')}</div>}
          {result.total > templateSize && (
            <Pager offset={offset} total={result.total} size={templateSize} change={move} />
          )}
          {result.total <= templateSize && (
            <small className="template-total">
              {result.total ? 1 : 0}–{result.total} {tr('von')} {result.total}
            </small>
          )}
        </>
      )}
      <div className="template-confirm">
        {result?.eligible && (
          <>
            <p>
              {result.counts.changed === 1
                ? tr('Eine Änderung wird')
                : tr('Alle ') + result.counts.changed + tr(' Änderungen werden')}{' '}
              {tr('auf')} <strong>{v}</strong>
              {tr(' übernommen. Filter ändern nur die Anzeige.')}
            </p>
            <Note value={note} change={setNote} />
          </>
        )}
        <ActionButton
          why={busy ? 'busy' : !result?.eligible ? 'template' : 'note'}
          className="primary"
          disabled={!result?.eligible || busy || !note.trim()}
          onClick={() =>
            result &&
            run({
              op: 'confirmTemplate',
              v,
              template: t.hash,
              ticket: result.ticket,
              user,
              expected: tip,
              note,
            })
          }
        >
          {tr('Vorlage übernehmen')} <ArrowRight />
        </ActionButton>
      </div>
    </div>
  )
}

function Usage({ entry: t }: { entry: Entry }) {
  const { tr, stamp, roles, parameters } = useI18n()

  const { v, tip, report } = useWorkspace()
  const [filter, choose] = useState<UsageFilter>('applications'),
    [offset, move] = useState(0)
  const [exported, setExported] = useState<Pick<Transfer, 'name' | 'hash'>>(),
    [working, setWorking] = useState(false)
  const ref = { id: t.id, version: t.version }
  const data = useRead({ op: 'templateUsage', ...ref, filter, offset })
  async function download() {
    setWorking(true)
    try {
      const { name, hash, bytes } = await request({
        op: 'templateReport',
        ...ref,
        v,
        expected: tip,
      })
      save(name, bytes)
      setExported({ name, hash })
    } catch (e) {
      report(describe(e))
    } finally {
      setWorking(false)
    }
  }
  return (
    <div>
      <div className="diff-filters">
        {(Object.keys(categories) as UsageFilter[]).map((k) => (
          <button
            key={k}
            aria-label={tr(categories[k])}
            aria-pressed={filter === k}
            onClick={() => {
              choose(k)
              move(0)
            }}
          >
            {tr(categories[k])} <b>{data?.counts[k] ?? '…'}</b>
          </button>
        ))}
      </div>
      {data?.items.map((row) => (
        <article key={row.hash + row.v} className="template-use">
          <div>
            <h3>{row.vehicle ?? row.v}</h3>
            <small>
              {row.vehicle ? row.v + ' · ' : ''}
              {stamp(row.at)} · {roles[row.user]}
            </small>
            <small>
              {tr('Revision')} <code title={row.rev}>{short(row.rev)}</code>
              {row.vehicle && (
                <>
                  {' '}
                  {tr('· Fahrzeug')} <code title={row.hash}>{short(row.hash)}</code>
                </>
              )}
            </small>
          </div>
          <div>
            <strong>
              {row.count} {parameters(row.count)}
            </strong>
            <p>
              {row.sample.join(', ')}
              {row.count > row.sample.length ? ' …' : ''}
            </p>
            <small>
              {row.applications === 1 ? (
                <>
                  {tr('Übernahme')} <code title={row.first}>{short(row.first)}</code>
                </>
              ) : (
                row.applications + tr(' Übernahmen')
              )}
            </small>
          </div>
        </article>
      ))}
      {data && !data.total && (
        <div className="empty">{tr('Keine Einträge für diese Version.')}</div>
      )}
      {data && data.total > templateSize && (
        <Pager offset={offset} total={data.total} size={templateSize} change={move} />
      )}
      <div className="pad stack template-proof">
        <p>
          {tr(
            'Die Historie behält alle Übernahmen. Bei Varianten und Fahrzeugständen zählen nur die dort noch wirksamen Werte. Der Nachweis enthält alle drei Listen mit vollständigen Hashes und Parameterschlüsseln.',
          )}
        </p>
        <button onClick={download} disabled={working}>
          <Download />
          {tr('Nachweis als JSON')}
        </button>
        {exported && <Checksum exported={exported} />}
      </div>
    </div>
  )
}

function Detail({ entry: t, revise }: { entry: Entry; revise: () => void }) {
  const { tr, stamp, roles, parameters, displayNote } = useI18n()

  const { v, hash, variants, user, busy } = useWorkspace()
  const [history, open] = useState(false)
  return (
    <section className="card template-detail">
      <div className="template-head">
        <div>
          <h2>
            {t.id} · v{t.version}
          </h2>
          <p>{displayNote(t)}</p>
        </div>
        <ActionButton
          why={busy ? 'busy' : !['admin', 'pilot'].includes(user) ? 'role' : 'sameUnit'}
          disabled={busy || !['admin', 'pilot'].includes(user) || variants[v]!.xcu !== t.xcu}
          onClick={revise}
        >
          <Plus />
          {tr('Neue Version')}
        </ActionButton>
      </div>
      <div className="template-route">
        <div>
          <small>
            {tr('Quelle ·')} {t.xcu}
          </small>
          <strong>
            {t.v} <code title={t.rev}>{short(t.rev)}</code>
          </strong>
        </div>
        <ArrowRight />
        <div>
          <small>
            {tr('Ziel ·')} {variants[v]!.xcu}
          </small>
          <strong>
            {v} <code title={hash}>{short(hash)}</code>
          </strong>
        </div>
      </div>
      <details className="template-meta">
        <summary>
          {tr(scopes[t.scope])} · {t.xcu} · {t.count} {parameters(t.count)}
        </summary>
        <small>
          {t.software} {t.softwareVersion} {tr('· Quellstand')}{' '}
          {t.released ? 'freigegeben' : tr('ohne Freigabe')}
        </small>
        <small>
          {tr('Erstellt am')} {stamp(t.at)} · {roles[t.user]}
        </small>
        <small>
          {tr('Quellrevision')} <code>{t.rev}</code>
        </small>
        <small>
          {tr('A2L-Revision')} <code>{t.schema}</code>
        </small>
        <small>
          {tr('Vorlagenversion')} <code>{t.hash}</code>
        </small>
      </details>
      <div className="tabs">
        <button aria-pressed={!history} onClick={() => open(false)}>
          <Files />
          {tr('Vorschau')}
        </button>
        <button aria-pressed={history} onClick={() => open(true)}>
          <History />
          {tr('Verwendung')}
        </button>
      </div>
      {history ? <Usage entry={t} /> : <Preview entry={t} />}
    </section>
  )
}

export function TemplateLibrary() {
  const { tr, parameters, language } = useI18n()

  const { v, user, tip, busy } = useWorkspace()
  const [search, find] = useState(''),
    [selected, pick] = useState(''),
    [offset, move] = useState(0),
    [draft, edit] = useState<{ base?: Entry }>()
  const batch = useRead({ op: 'templates', search, offset })
  const { items = [], total } = batch ?? {}
  const loading = !batch
  const entry = items.find((t) => t.hash === selected) ?? items[0]
  const canCreate = user === 'admin' || user === 'pilot'
  const target = JSON.stringify([v, user, tip])
  // Keep the selected version across target changes, never an unfinished edit.
  useEffect(() => edit(undefined), [target])
  function showPage(offset: number) {
    pick('')
    move(offset)
  }
  function reset(saved: boolean) {
    edit(undefined)
    if (saved) {
      showPage(0)
      find('')
    }
  }
  return (
    <div className="template-grid">
      <section className="card template-list" aria-label={tr('Bibliothek')}>
        <div className="cardhead">
          <h2>{tr('Bibliothek')}</h2>
          <ActionButton
            why={busy ? 'busy' : !canCreate ? 'role' : 'draft'}
            className="primary"
            aria-label={tr('Neue Vorlage')}
            onClick={() => edit({})}
            disabled={!canCreate || busy || !!draft}
          >
            <Plus />
            {tr('Neu')}
          </ActionButton>
        </div>
        <div className="search">
          <Search />
          <input
            aria-label={tr('Vorlagen suchen')}
            placeholder={tr('Vorlagen suchen …')}
            value={search}
            title={draft ? hints.draft[language === 'de' ? 0 : 1] : undefined}
            disabled={!!draft}
            onChange={(e) => {
              showPage(0)
              find(e.target.value)
            }}
          />
        </div>
        <div className="template-choices" key={offset + search}>
          {items.map((t) => (
            <ActionButton
              why={'draft'}
              key={t.hash}
              aria-label={t.id + ' · v' + t.version}
              disabled={!!draft}
              aria-pressed={t.hash === entry?.hash && !draft}
              onClick={() => pick(t.hash)}
            >
              <span>
                <strong>{t.id}</strong>
                <b>v{t.version}</b>
              </span>
              <small>
                {t.v} · {t.xcu} · {t.count} {parameters(t.count)}
              </small>
            </ActionButton>
          ))}
          {total === 0 && (
            <p>{search ? tr('Keine passenden Versionen.') : tr('Noch keine Vorlagen.')}</p>
          )}
        </div>
        {total && total > templateSize && !draft ? (
          <Pager offset={offset} total={total} size={templateSize} change={showPage} />
        ) : (
          <small>
            {total ?? '…'} {total === 1 ? tr('Version') : tr('Versionen')} {tr('· Neueste zuerst')}
          </small>
        )}
      </section>
      {draft && canCreate ? (
        <Editor key={target} base={draft.base} finish={reset} />
      ) : entry ? (
        <Detail key={entry.hash + target} entry={entry} revise={() => edit({ base: entry })} />
      ) : (
        <section className="card empty template-empty">
          <Files />
          <h2>
            {loading
              ? tr('Bibliothek wird geladen …')
              : search
                ? tr('Keine Treffer')
                : tr('Eigene Vorlage anlegen')}
          </h2>
          {!loading && (
            <p>
              {search
                ? tr('Ändere die Suche oder zeige alle Vorlagen an.')
                : canCreate
                  ? tr(
                      'Wähle die aktive Variante als Quelle und speichere eine Auswahl ihrer Parameter.',
                    )
                  : tr('Vorlagen werden von Calibration Pilot und Administrator erstellt.')}
            </p>
          )}
          {!loading && search && <button onClick={() => find('')}>{tr('Alle anzeigen')}</button>}
          {!loading && !search && canCreate && (
            <button className="primary" onClick={() => edit({})}>
              {tr('Vorlage erstellen')}
            </button>
          )}
        </section>
      )}
    </div>
  )
}
