import { ActionButton } from './ActionButton'
import { useI18n, LanguageSwitch } from './i18n'
import { useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CirclePlay,
  Download,
  GitMerge,
  History,
  ShieldCheck,
  Snowflake,
} from 'lucide-react'
import { SourceLinks } from './SourceLinks'
import logo from './mark.svg'

const icons = [Snowflake, GitMerge, ShieldCheck, History]
const clock = (seconds: number) =>
  Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')

export function DemoLink() {
  const { tr, linkTo } = useI18n()

  return (
    <a className="demo-link" href={linkTo('./?film=01')} target="_blank" rel="noopener noreferrer">
      <CirclePlay /> {tr('4 Kurzvideos')}
    </a>
  )
}

export function DemoIndex({ active }: { active?: string }) {
  const { tr, linkTo, demos } = useI18n()

  return (
    <section className="demo-index" aria-label={tr('Videoanleitungen')}>
      {!active && (
        <h2>
          <CirclePlay /> {tr('Kurzvideos zur Werkstatt')}
        </h2>
      )}
      <div className="demo-grid">
        {demos.map(({ id, title, summary, duration }, i) => {
          const Icon = icons[i]!
          return (
            <a
              key={id}
              href={linkTo('./?film=' + id)}
              target={active ? undefined : '_blank'}
              rel="noopener noreferrer"
              aria-current={active === id ? 'page' : undefined}
            >
              <span>
                <Icon />
                {id}
                <small>{clock(duration)} min</small>
              </span>
              <strong>{title}</strong>
              <p>{summary}</p>
            </a>
          )
        })}
      </div>
    </section>
  )
}

// This route mounts without App, so no project or database worker is opened.
export function DemoGuide({ id }: { id: string }) {
  const { tr, linkTo, demos } = useI18n()

  const film = demos.find((demo) => demo.id === id) ?? demos[0]!
  const [chapter, setChapter] = useState(0)
  const [failed, setFailed] = useState(false)
  const player = useRef<HTMLVideoElement>(null)
  const step = film.chapters[chapter]!
  const file = (import.meta.env.DEV ? './docs/demos/' : './demos/') + film.file
  function seek(index: number) {
    setChapter(index)
    const video = player.current
    if (video && !failed) {
      video.pause()
      video.currentTime = film.chapters[index]!.start
    }
  }

  return (
    <main className="demo-guide">
      <div className="demo-mast">
        <img src={logo} alt="" /> SolveEtCalibra
        <LanguageSwitch />
        <a href={linkTo('./')}>
          {tr('Zur Werkstatt')} <ArrowRight />
        </a>
      </div>
      <a href={linkTo('./?learn=01')} className="demo-link">
        <CirclePlay />
        {tr('Lernzentrum öffnen')}
      </a>
      <h1>{tr('In einer Minute durch die Werkstatt')}</h1>
      <p>
        {tr(
          'Wähle einen Ablauf und spiele ihn ab oder gehe die Schritte einzeln durch. Alle Beispiele verwenden synthetische Daten.',
        )}
      </p>
      <DemoIndex active={film.id} />
      <div className="demo-body">
        <div>
          <video
            ref={player}
            src={file}
            aria-label={film.title}
            controls
            playsInline
            preload="metadata"
            onError={() => setFailed(true)}
            onTimeUpdate={({ currentTarget }) => {
              const index = film.chapters.findLastIndex(
                ({ start }) => start <= currentTarget.currentTime,
              )
              if (index >= 0) setChapter(index)
            }}
          />
          {failed && (
            <p role="alert">
              {tr(
                'Video nicht verfügbar. Zum Abspielen eine Verbindung herstellen und neu laden. Die Textanleitung bleibt nutzbar.',
              )}
            </p>
          )}
          <div className="demo-actions">
            <a href={file} download>
              <Download /> {tr('WebM speichern')}
            </a>
            {film.id === '01' && (
              <a href={linkTo('./?demo=winter')} target="_blank" rel="noopener noreferrer">
                {tr('Winterversuch starten')} <ArrowRight />
              </a>
            )}
          </div>
        </div>
        <section className="demo-steps">
          <h2>{tr('Schritt für Schritt')}</h2>
          <div className="demo-controls">
            <ActionButton
              why={'firstStep'}
              disabled={!chapter}
              onClick={() => seek(chapter - 1)}
              aria-label={tr('Vorheriger Schritt')}
            >
              <ArrowLeft />
            </ActionButton>
            {chapter + 1} {tr('von')} {film.chapters.length}
            <ActionButton
              why={'lastStep'}
              disabled={chapter === film.chapters.length - 1}
              onClick={() => seek(chapter + 1)}
              aria-label={tr('Nächster Schritt')}
            >
              <ArrowRight />
            </ActionButton>
          </div>
          <div aria-live="polite">
            <strong>{step.label}</strong>
            <p>{step.instruction}</p>
          </div>
          <ol aria-label={tr('Kapitel')}>
            {film.chapters.map(({ label, start }, i) => (
              <li key={start}>
                <button aria-current={chapter === i ? 'step' : undefined} onClick={() => seek(i)}>
                  <span>{clock(start)}</span>
                  {label}
                </button>
              </li>
            ))}
          </ol>
        </section>
      </div>
      <SourceLinks />
    </main>
  )
}
