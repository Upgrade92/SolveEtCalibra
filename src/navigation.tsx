import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from 'react'
import { LanguageProvider } from './i18n'

export function isWorkspace(url: URL) {
  const p = url.searchParams
  return (
    !['first-use', 'learn', 'film', 'guide'].some((k) => p.has(k)) &&
    !['e6', 'e7', 'e8'].includes(p.get('contract') ?? '') &&
    p.get('demo') !== 'winter'
  )
}

// Only follow application links. Keep modifiers, project copies, downloads and
// explicitly separate sessions under native browser control.
export function appDestination(anchor: HTMLAnchorElement, event: MouseEvent, current: URL) {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    event.altKey ||
    anchor.hasAttribute('download') ||
    anchor.target ||
    anchor.getAttribute('href')?.startsWith('#')
  )
    return
  const next = new URL(anchor.href)
  if (
    next.origin !== current.origin ||
    next.pathname !== new URL('./', current).pathname ||
    next.hash ||
    current.searchParams.has('first-use') ||
    next.searchParams.has('first-use')
  )
    return
  return next
}

export const WorkspaceActive = createContext(true)
const Navigate = createContext<(href: string) => void>(() => {})
export const useNavigate = () => useContext(Navigate)

// Count only entries created in this document. Never put project identifiers,
// form values, files or the return URL in an exercise link or in history.state.
export function pushVisit(url: string | URL) {
  const depth = history.state?.workshopDepth
  history.pushState({ workshopDepth: Number.isSafeInteger(depth) ? depth + 1 : 1 }, '', url)
}

export function Navigation({
  workshop,
  view,
}: {
  workshop: ReactNode
  view: (params: URLSearchParams) => ReactNode
}) {
  const [url, setUrl] = useState(() => new URL(location.href))
  const [hasWorkshop] = useState(() => isWorkspace(url))
  const active = isWorkspace(url)
  const origin = useRef<{ focus: HTMLElement | null; scroll: number } | undefined>(undefined)
  const panel = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const restore = () => setUrl(new URL(location.href))
    window.addEventListener('popstate', restore)
    return () => window.removeEventListener('popstate', restore)
  }, [])
  useLayoutEffect(() => {
    if (!active) return
    const saved = origin.current
    if (!saved) return
    const frame = requestAnimationFrame(() => {
      window.scrollTo(0, saved.scroll)
      saved.focus?.focus({ preventScroll: true })
      if (!saved.focus?.isConnected || document.activeElement !== saved.focus)
        panel.current
          ?.querySelector<HTMLElement>('dialog[open] button, .body h1')
          ?.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(frame)
  }, [active])
  function navigate(href: string) {
    const next = new URL(href, location.href)
    if (isWorkspace(next)) {
      const depth = history.state?.workshopDepth
      if (hasWorkshop && Number.isSafeInteger(depth) && depth > 0) history.go(-depth)
      else location.assign(href)
      return
    }
    if (next.href === location.href) return
    if (active)
      origin.current = {
        focus: document.activeElement instanceof HTMLElement ? document.activeElement : null,
        scroll: window.scrollY,
      }
    pushVisit(next)
    setUrl(next)
  }
  function follow(e: MouseEvent<HTMLDivElement>) {
    const anchor = e.target instanceof Element ? e.target.closest('a') : null
    if (!(anchor instanceof HTMLAnchorElement)) return
    const next = appDestination(anchor, e, new URL(location.href))
    if (!next) return
    e.preventDefault()
    navigate(next.href)
  }
  return (
    <LanguageProvider route={url.href}>
      <Navigate.Provider value={navigate}>
        <div onClick={follow}>
          {hasWorkshop && (
            <div ref={panel} hidden={!active} inert={!active}>
              <WorkspaceActive.Provider value={active}>{workshop}</WorkspaceActive.Provider>
            </div>
          )}
          {!active && view(url.searchParams)}
        </div>
      </Navigate.Provider>
    </LanguageProvider>
  )
}

// Mounted inside Suspense, after the destination and its heading exist.
export function Destination({ children }: { children: ReactNode }) {
  const frame = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (!history.state?.workshopDepth) return
    window.scrollTo(0, 0)
    const heading = frame.current?.querySelector('h1')
    if (heading) {
      heading.tabIndex = -1
      heading.focus({ preventScroll: true })
    }
  }, [])
  return <div ref={frame}>{children}</div>
}
