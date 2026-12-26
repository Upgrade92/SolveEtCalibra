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
import demos from './demos.json'
import { SourceLinks } from './SourceLinks'
import logo from './mark.svg'

const icons = [Snowflake, GitMerge, ShieldCheck, History]
const clock = (seconds: number) =>
  Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')

export function DemoLink() {
  return (
    <a className="demo-link" href="./?film=01" target="_blank" rel="noopener noreferrer">
      <CirclePlay /> 4 Kurzvideos
    </a>
  )
}

export function DemoIndex({ active }: { active?: string }) {
  return (
    <section className="demo-index" aria-label="Videoanleitungen">
      {!active && (
        <h2>
          <CirclePlay /> Kurzvideos zur Werkstatt
        </h2>
      )}
      <div className="demo-grid">
        {demos.map(({ id, title, summary, duration }, i) => {
          const Icon = icons[i]!
          return (
            <a
              key={id}
              href={'./?film=' + id}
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
        <a href="./">
          Zur Werkstatt <ArrowRight />
        </a>
      </div>
      <h1>In einer Minute durch die Werkstatt</h1>
      <p>
        Wähle einen Ablauf und spiele ihn ab oder gehe die Schritte einzeln durch. Alle Beispiele
        verwenden synthetische Daten.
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
              Video nicht verfügbar. Zum Abspielen eine Verbindung herstellen und neu laden. Die
              Textanleitung bleibt nutzbar.
            </p>
          )}
          <div className="demo-actions">
            <a href={file} download>
              <Download /> WebM speichern
            </a>
            {film.id === '01' && (
              <a href="./?demo=winter" target="_blank" rel="noopener noreferrer">
                Winterversuch starten <ArrowRight />
              </a>
            )}
          </div>
        </div>
        <section className="demo-steps">
          <h2>Schritt für Schritt</h2>
          <div className="demo-controls">
            <button
              disabled={!chapter}
              onClick={() => seek(chapter - 1)}
              aria-label="Vorheriger Schritt"
            >
              <ArrowLeft />
            </button>
            {chapter + 1} von {film.chapters.length}
            <button
              disabled={chapter === film.chapters.length - 1}
              onClick={() => seek(chapter + 1)}
              aria-label="Nächster Schritt"
            >
              <ArrowRight />
            </button>
          </div>
          <div aria-live="polite">
            <strong>{step.label}</strong>
            <p>{step.instruction}</p>
          </div>
          <ol aria-label="Kapitel">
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
