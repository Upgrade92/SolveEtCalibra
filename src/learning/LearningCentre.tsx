import { WorkshopLink } from '../WorkshopLink'
import { useNavigate } from '../navigation'
import { shorts } from './shorts'
import shortRecords from './short-recordings.json'
import { ActionButton } from '../ActionButton'
import { useEffect, useRef, useState, type RefObject } from 'react'
import {
  ArrowLeft,
  Snowflake,
  GitMerge,
  History,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CircleAlert,
  Clapperboard,
  CloudDownload,
  Download,
  FileCheck2,
  Gauge,
  GitBranch,
  ListVideo,
  MonitorPlay,
  Play,
  Route,
  ShieldCheck,
  Subtitles,
  Trash2,
  X,
} from 'lucide-react'
import { useI18n, LanguageSwitch } from '../i18n'
import { SourceLinks } from '../SourceLinks'
import { save } from '../workspace'
import logo from '../mark.svg'
import car from '../project-vehicle.svg'
import { episodes, type Episode } from './episodes'
import { clock, readLesson, recordingFor, webVtt, type Recording } from './format'
import { readMovie, removeMovie, saved, storeMovie } from './media'
import { copy } from './copy'
import records from './recordings.json'
import './learning.css'

declare const __LEARNING_PROOFS__: Record<string, string>
const symbols = [MonitorPlay, GitBranch, Gauge, ShieldCheck, Route, FileCheck2]
const shortIcons = [Snowflake, GitMerge, ShieldCheck, History]
const languages = ['de', 'en'] as const
const subtitles = (episode: Episode, lang: 'de' | 'en') =>
  episode.file.replace('.webm', '.' + lang + '.vtt')
type Issue = 'storage' | 'unavailable' | 'mismatch' | 'unsupported'

function Player({
  episode,
  record,
  chapter,
  media,
  select,
}: {
  episode: Episode
  record: Recording
  chapter: number
  media: RefObject<HTMLVideoElement | null>
  select: (i: number) => void
}) {
  const { language } = useI18n()
  const t = copy[language]
  const [stored, setStored] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<'ready' | 'removed' | null>(null)
  const [issue, setIssue] = useState<Issue>()
  const [movie, setMovie] = useState<Blob>()
  const [url, setUrl] = useState('')
  const controller = useRef<AbortController | null>(null)
  const playButton = useRef<HTMLButtonElement>(null)
  const [captions, setCaptions] = useState<Record<string, string>>({})
  useEffect(() => {
    let active = true
    saved(record).then((value) => {
      if (active && !controller.current) setStored(value)
    })
    return () => {
      active = false
      controller.current?.abort()
    }
  }, [record])
  useEffect(() => {
    if (!url) return
    const tracks = Object.fromEntries(
      languages.map((code) => [
        code,
        URL.createObjectURL(new Blob([webVtt(episode, code)], { type: 'text/vtt' })),
      ]),
    )
    setCaptions(tracks)
    return () => {
      for (const path of Object.values(tracks)) URL.revokeObjectURL(path)
      URL.revokeObjectURL(url)
    }
  }, [url, episode])
  useEffect(() => {
    const video = media.current
    if (!video) return
    for (const track of Array.from(video.textTracks)) {
      track.mode = track.language === language ? 'showing' : 'disabled'
    }
  }, [language, captions, media])
  function close() {
    setUrl('')
    setMessage(null)
    requestAnimationFrame(() => playButton.current?.focus())
  }
  async function action(kind: 'play' | 'save' | 'remove') {
    if (busy) return
    const task = new AbortController()
    controller.current = task
    setBusy(true)
    setIssue(undefined)
    setMessage(null)
    let failure: Issue = 'storage'
    try {
      if (kind === 'remove') {
        await removeMovie(record)
        setStored(false)
        setMessage('removed')
        if (!url) setMovie(undefined)
        return
      }
      failure = 'unavailable'
      const blob = movie ?? (await readMovie(record, task.signal))
      if (task.signal.aborted) return
      setMovie(blob)
      if (kind === 'save') {
        failure = 'storage'
        await storeMovie(record, blob)
        setStored(true)
      } else {
        setUrl(URL.createObjectURL(blob))
        setMessage('ready')
      }
    } catch (error) {
      if (!task.signal.aborted)
        setIssue(error instanceof Error && error.message === 'mismatch' ? 'mismatch' : failure)
    } finally {
      if (!task.signal.aborted) setBusy(false)
    }
  }
  const size =
    (record.bytes / 1e6).toFixed(1).replace('.', language === 'de' ? ',' : '.') + ' ' + t.sizeUnit
  return (
    <>
      {url ? (
        <div className="lc-playing">
          <div>
            <h2>{episode[language].title}</h2>
            <button aria-label={t.stop} onClick={close}>
              <X />
            </button>
          </div>
          <video
            ref={media}
            src={url}
            aria-label={episode[language].title}
            controls
            playsInline
            muted
            onLoadedMetadata={({ currentTarget: v }) => {
              if (!Number.isFinite(v.duration) || Math.abs(v.duration - episode.duration) > 0.1) {
                close()
                setIssue('mismatch')
                return
              }
              v.currentTime = episode.chapters[chapter]!.start
              v.focus({ preventScroll: true })
              void v.play().catch(() => {
                /* The native play control remains available. */
              })
            }}
            onTimeUpdate={({ currentTarget: v }) => {
              const i = episode.chapters.findLastIndex((c) => c.start <= v.currentTime)
              if (v.readyState > 0 && i >= 0 && i !== chapter) select(i)
            }}
            onError={() => {
              close()
              setIssue('unsupported')
            }}
          >
            {languages.map(
              (code) =>
                captions[code] && (
                  <track
                    key={code}
                    kind="subtitles"
                    label={code === 'de' ? 'Deutsch' : 'English'}
                    srcLang={code}
                    src={captions[code]}
                    default={language === code}
                  />
                ),
            )}
          </video>
        </div>
      ) : (
        <div className="lc-cover">
          <img src={car} alt="" />
          <div className="lc-kicker">
            {shorts.includes(episode) ? t.short : t.episode} {episode.id} ·{' '}
            {clock(episode.duration)} min
          </div>
          <h2>{episode[language].title}</h2>
          <p>{episode[language].summary}</p>
          <button ref={playButton} disabled={busy} onClick={() => action('play')}>
            <Play />
            {t.play}
          </button>
        </div>
      )}
      <div className="lc-tools">
        <div className="lc-options">
          <button disabled={busy} onClick={() => action(stored ? 'remove' : 'save')}>
            {stored ? <Trash2 /> : <CloudDownload />}
            {stored ? t.remove : t.offline} · {size}
          </button>
          <button
            onClick={() =>
              save(
                subtitles(episode, language),
                new TextEncoder().encode(webVtt(episode, language)),
              )
            }
          >
            <Subtitles />
            {t.captions} · {language.toUpperCase()} (.vtt)
          </button>
          {movie && (
            <button
              onClick={async () => save(record.file, new Uint8Array(await movie.arrayBuffer()))}
            >
              <Download />
              {t.download}
            </button>
          )}
        </div>
        <div className="lc-status" role="status" aria-atomic="true">
          {stored && <CheckCircle2 />}
          {busy ? t.busy : stored ? t.stored : message ? t[message] : t.fresh}
        </div>
        {issue && (
          <p className="lc-error" role="alert">
            {t[issue]}
          </p>
        )}
        <p>{stored ? t.help : shorts.includes(episode) ? t.old : t.silent}</p>
      </div>
    </>
  )
}

function Lesson({
  episode,
  start,
  record,
}: {
  episode: Episode
  start: number
  record: Recording
}) {
  const { language } = useI18n()
  const t = copy[language]
  const [chapter, setChapter] = useState(start)
  const current = episode.chapters[chapter]!
  const media = useRef<HTMLVideoElement>(null)
  function select(index: number, seek = false) {
    const c = episode.chapters[index]
    if (!c) return
    if (seek && media.current) {
      media.current.pause()
      media.current.currentTime = c.start
    }
    setChapter(index)
    const url = new URL(location.href)
    url.searchParams.set('chapter', c.key)
    history.replaceState(history.state, '', url)
  }
  return (
    <div className="lc-body">
      <section className="lc-panel" aria-label={episode[language].title}>
        <Player episode={episode} record={record} chapter={chapter} media={media} select={select} />
      </section>
      <section className="lc-panel lc-reader" aria-labelledby="reader-title">
        <div className="lc-row">
          <h2 id="reader-title">
            <BookOpen />
            {t.guide}
          </h2>
          <div className="lc-pager">
            <ActionButton
              why="firstStep"
              aria-label={t.prev}
              disabled={chapter === 0}
              onClick={() => select(chapter - 1, true)}
            >
              <ArrowLeft />
            </ActionButton>
            <span>
              {chapter + 1} / {episode.chapters.length}
            </span>
            <ActionButton
              why="lastStep"
              aria-label={t.next}
              disabled={chapter === episode.chapters.length - 1}
              onClick={() => select(chapter + 1, true)}
            >
              <ArrowRight />
            </ActionButton>
          </div>
        </div>
        <div className="lc-note" role="status" aria-atomic="true">
          <strong>{current[language].label}</strong>
          <p>{current[language].instruction}</p>
        </div>
        <ol aria-label={t.chapters}>
          {episode.chapters.map((c, i) => (
            <li key={c.key}>
              <button
                aria-current={i === chapter ? 'step' : undefined}
                onClick={() => select(i, true)}
              >
                <span>{clock(c.start)}</span>
                {c[language].label}
              </button>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}

export default function LearningCentre() {
  const { language, linkTo } = useI18n()
  const navigate = useNavigate()
  const t = copy[language]
  const [url] = useState(() => new URL(location.href))
  const short = url.searchParams.has('film')
  const route = readLesson(url, short ? shorts : episodes, short ? 'film' : 'learn')
  const episode = route?.episode
  const record = episode
    ? recordingFor(episode, short ? shortRecords : records, __LEARNING_PROOFS__[episode.file])
    : null
  const local = episode?.practice === './' || episode?.practice === './?view=editor'
  const groups = [
    { label: t.episodes, items: episodes, icons: symbols, kind: 'learn', Icon: ListVideo },
    { label: t.shorts, items: shorts, icons: shortIcons, kind: 'film', Icon: Clapperboard },
  ]
  const path = (kind: string, id: string) => linkTo('./?' + kind + '=' + id)
  return (
    <main className="lc">
      <header className="lc-top">
        <img src={logo} alt="" />
        SolveEtCalibra
        <LanguageSwitch />
        <WorkshopLink />
      </header>
      <div className="lc-heading">
        <h1>{t.title}</h1>
        <p>
          {episodes.length} {t.episodes} · {shorts.length} {t.shorts} · {t.captions} DE / EN
        </p>
      </div>
      <select
        className="lc-choose"
        aria-label={t.pick}
        value={episode ? path(short ? 'film' : 'learn', episode.id) : ''}
        onChange={(e) => navigate(e.currentTarget.value)}
      >
        {!episode && (
          <option value="" disabled>
            {t.pick}
          </option>
        )}
        {groups.map(({ label, items, kind }) => (
          <optgroup key={kind} label={label}>
            {items.map((e) => (
              <option key={e.id} value={path(kind, e.id)}>
                {e.id} · {e[language].title} · {clock(e.duration)}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <div className="lc-grid">
        {route && record ? (
          <Lesson episode={route.episode} record={record} start={route.chapter} />
        ) : (
          <section className="lc-panel lc-stop" role="alert">
            <h2>
              <CircleAlert />
              {t.stopped}
            </h2>
            <p>{route ? t.stale : t.invalid}</p>
          </section>
        )}
        <div className="lc-aside">
          <div className="lc-panel lc-series">
            {groups.map(({ label, items, icons, kind, Icon }) => (
              <nav aria-label={label} key={kind}>
                <h2>
                  <Icon />
                  {label}
                  <small>{items.length}</small>
                </h2>
                {items.map((e, i) => {
                  const Symbol = icons[i]!
                  return (
                    <a
                      key={e.id}
                      href={path(kind, e.id)}
                      aria-current={episode === e ? 'page' : undefined}
                    >
                      <Symbol />
                      <span>
                        <strong>
                          {e.id} · {e[language].title}
                        </strong>
                        <small>
                          {clock(e.duration)} min · {e.chapters.length} {t.chapters}
                        </small>
                      </span>
                    </a>
                  )
                })}
              </nav>
            ))}
          </div>
          {episode && record && (
            <section className="lc-panel lc-try">
              <h2>{t.try}</h2>
              <p>{local ? t.local : t.safe}</p>
              <a href={linkTo(episode.practice)}>
                {local ? t.workspace : t.open}
                <ArrowRight />
              </a>
            </section>
          )}
        </div>
      </div>
      <SourceLinks />
    </main>
  )
}
